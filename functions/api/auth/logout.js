// =====================================================
// تسجيل الخروج وإنهاء الجلسة
// POST /api/auth/logout
// =====================================================

import { getCookie } from '../../../lib/http.js';
import {
  clearCookie,
  clearAdminCookie,
  realAdmin,
  jsonWithCookies
} from '../../../lib/auth.js';
import { logAction } from '../../../lib/audit.js';

export async function onRequestPost({ request, env, data }) {
  const user = data.user;

  // حذف الجلسة من قاعدة البيانات
  await env.DB
    .prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(user.tokenHash)
    .run();

  // إنهاء جلسة المدير الأصلية أيضاً إن كان داخلاً بحساب آخر
  const admin = await realAdmin(env.DB, request, getCookie);
  if (admin) {
    await env.DB
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(admin.tokenHash)
      .run();
  }

  await logAction(env.DB, user, 'تسجيل الخروج', '', request);

  return jsonWithCookies({ ok: true }, [clearCookie(), clearAdminCookie()]);
}
