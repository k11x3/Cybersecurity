// =====================================================
// التبديل السريع بين الحسابات (لمدير النظام فقط)
// GET  /api/auth/switch          قائمة الحسابات المتاحة للتبديل
// POST /api/auth/switch          { user_id } الدخول بحساب آخر
// POST /api/auth/switch?back=1   الرجوع لحساب المدير
// =====================================================

import { fail, readBody, getCookie, toId } from '../../../lib/http.js';
import {
  COOKIE_NAME,
  userFromToken,
  createSession,
  sessionCookie,
  adminCookie,
  clearAdminCookie,
  realAdmin,
  jsonWithCookies
} from '../../../lib/auth.js';
import { logAction } from '../../../lib/audit.js';

// المستخدم الحالي (المسار عام حتى يعمل الرجوع حتى لو انتهت الجلسة المؤقتة)
function currentUser(db, request) {
  return userFromToken(db, getCookie(request, COOKIE_NAME));
}

// تحديد المدير صاحب الصلاحية: إما الحساب الحالي أو الحساب المحفوظ
async function findAdmin(db, request, user) {
  const saved = await realAdmin(db, request, getCookie);
  if (saved) {
    return saved;
  }
  if (user && user.role === 'admin') {
    user.token = getCookie(request, COOKIE_NAME);
    return user;
  }
  return null;
}

// حذف جلسة الحساب المؤقت عند الانتقال منه
async function dropCurrent(db, user, admin) {
  if (user && user.id !== admin.id) {
    await db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(user.tokenHash)
      .run();
  }
}

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env.DB, request);
  const admin = await findAdmin(env.DB, request, user);
  if (!admin) {
    return fail('هذه الميزة لمدير النظام فقط', 403);
  }
  const { results } = await env.DB
    .prepare(
      `SELECT id, full_name, username, role, department
       FROM users WHERE is_active = 1
       ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'officer' THEN 1 ELSE 2 END,
                full_name`
    )
    .all();
  return jsonWithCookies({ users: results, admin_id: admin.id }, []);
}

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  const user = await currentUser(db, request);
  const admin = await findAdmin(db, request, user);
  if (!admin) {
    return fail('هذه الميزة لمدير النظام فقط', 403);
  }

  const url = new URL(request.url);
  const body = (await readBody(request)) || {};
  const targetId = url.searchParams.get('back') === '1'
    ? admin.id
    : toId(body.user_id);

  // الرجوع لحساب المدير نفسه
  if (targetId === admin.id) {
    await dropCurrent(db, user, admin);
    return jsonWithCookies({ ok: true }, [
      sessionCookie(admin.token),
      clearAdminCookie()
    ]);
  }

  const target = await db
    .prepare('SELECT id, full_name FROM users WHERE id = ? AND is_active = 1')
    .bind(targetId)
    .first();
  if (!target) {
    return fail('الحساب غير موجود أو معطل', 404);
  }

  await dropCurrent(db, user, admin);
  const token = await createSession(db, target.id);
  await logAction(db, admin, 'التبديل إلى حساب', target.full_name, request);

  return jsonWithCookies({ ok: true }, [
    sessionCookie(token),
    adminCookie(admin.token)
  ]);
}
