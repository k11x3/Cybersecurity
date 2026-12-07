// =====================================================
// تحديث سجل امتثال
// PUT /api/compliance/:id   تغيير الحالة والملاحظات (compliance.update)
//                           أو decision: approve | reject لمراجعة تنفيذ الموظف
// =====================================================

import { json, fail, readBody, toId } from '../../../lib/http.js';
import { requirePerm } from '../../../lib/auth.js';
import { oneOf, COMPLIANCE_STATUSES } from '../../../lib/validate.js';
import { auditStatement } from '../../../lib/audit.js';

// أسماء الحالات بالعربية لسجل النشاطات
const LABELS = {
  compliant: 'ملتزم',
  non_compliant: 'غير ملتزم',
  review: 'قيد المراجعة'
};

export async function onRequestPut({ request, params, env, data }) {
  const db = env.DB;
  const user = data.user;

  const denied = requirePerm(user, 'compliance.update');
  if (denied) return denied;

  const id = toId(params.id);
  const record = id && await db
    .prepare(
      `SELECT c.id, c.implemented_at, c.status, p.title, u.full_name
       FROM compliance_records c
       JOIN policies p ON p.id = c.policy_id
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    )
    .bind(id)
    .first();
  if (!record) return fail('سجل الامتثال غير موجود', 404);

  const body = await readBody(request);
  if (!body) return fail('بيانات الطلب غير صالحة');

  // مراجعة تنفيذ الموظف: الموافقة تجعله ملتزماً، والرفض يعيده للتنفيذ
  if (body.decision === 'approve' || body.decision === 'reject') {
    if (!record.implemented_at) return fail('الموظف لم يُنفذ السياسة بعد');
    const approve = body.decision === 'approve';
    const reason = String(body.notes || '').trim().slice(0, 500);
    if (!approve && !reason) return fail('اكتب سبب الرفض ليعرفه الموظف');
    await db.batch([
      db.prepare(
        `UPDATE compliance_records
         SET status = ?, notes = ?, implemented_at = ?,
             reviewed_by = ?, reviewed_at = datetime('now')
         WHERE id = ?`
      ).bind(
        approve ? 'compliant' : 'non_compliant',
        approve ? '' : reason,
        approve ? record.implemented_at : null,
        user.id, record.id
      ),
      auditStatement(
        db, user, approve ? 'الموافقة على تنفيذ سياسة' : 'رفض تنفيذ سياسة',
        `${record.full_name} - ${record.title}`, request
      )
    ]);
    return json({ ok: true });
  }

  const status = oneOf(body.status, COMPLIANCE_STATUSES);
  if (!status) return fail('حالة الامتثال غير صالحة');

  const notes = String(body.notes || '').trim();
  if (notes.length > 500) return fail('الملاحظات طويلة جداً');

  await db.batch([
    db.prepare(
      `UPDATE compliance_records SET status = ?, notes = ?,
         reviewed_by = ?, reviewed_at = datetime('now')
       WHERE id = ?`
    ).bind(status, notes, user.id, record.id),
    auditStatement(
      db, user, 'تحديث امتثال',
      `${record.full_name} - ${record.title}: ${LABELS[status]}`, request
    )
  ]);

  return json({ ok: true });
}
