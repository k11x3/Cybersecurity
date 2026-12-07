// =====================================================
// بيانات المستخدم الحالي وصلاحياته
// GET /api/auth/me
// =====================================================

import { json, getCookie } from '../../../lib/http.js';
import { PERMISSIONS, realAdmin } from '../../../lib/auth.js';

export async function onRequestGet({ request, env, data }) {
  const user = data.user;

  // عدد السياسات التي تنتظر إقرار المستخدم (للإشعارات)
  const row = await env.DB
    .prepare(
      `SELECT COUNT(*) AS total FROM compliance_records c
       JOIN policies p ON p.id = c.policy_id
       WHERE c.user_id = ? AND c.acknowledged_at IS NULL
         AND p.status <> 'archived'`
    )
    .bind(user.id)
    .first();

  // مدير النظام يملك جميع الصلاحيات
  const permissions = user.role === 'admin' ? PERMISSIONS : user.permissions;

  // هل المدير داخل حالياً بحساب موظف آخر؟
  const admin = await realAdmin(env.DB, request, getCookie);
  const isAdmin = user.role === 'admin' || Boolean(admin);

  return json({
    can_switch: isAdmin,
    switched_from: admin && admin.id !== user.id ? admin.full_name : null,
    user: {
      id: user.id,
      full_name: user.full_name,
      username: user.username,
      email: user.email,
      role: user.role,
      department: user.department,
      job_title: user.job_title,
      must_change_password: user.must_change_password === 1,
      permissions
    },
    pending_ack: row.total
  });
}
