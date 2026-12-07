// =====================================================
// التهيئة التلقائية للنظام
// تعمل مع أول طلب يصل للخادم ولا تحتاج أي إعداد يدوي:
// 1. إنشاء الجداول إذا كانت قاعدة البيانات فارغة
// 2. إضافة حساب المدير والبيانات التجريبية إذا لم تُضف بعد
// 3. ضبط كلمات مرور ثابتة لحسابات العرض (مرة واحدة فقط)
//
// كلمات المرور نفسها غير موجودة في الكود، فقط تجزئاتها (PBKDF2 مع ملح)
// وإذا غيّر المستخدم كلمة مروره لاحقاً فلن تُستبدل مرة أخرى
// =====================================================

import { schemaStatements } from './schema.js';
import { seedStatements } from './seed.js';

// إصدار حسابات العرض: تغييره يعيد ضبط كلمات المرور مرة أخرى
const ACCOUNTS_FLAG = 'demo_accounts_v1';

// تجزئات كلمات المرور الثابتة لحسابات العرض
const ACCOUNT_HASHES = {
  admin: 'pbkdf2$100000$3cf/fMM8GPcgwRnEr9qSWQ==$7C7rFOKzj6f9DexjLCsRPAWJE17/Ltc2wor1sBXncrM=',
  'sara.q': 'pbkdf2$100000$TBV2N1TpMgp8FvD7+66LBA==$L19witnUelmKV4BNKGeCTUBZx8zeDCJDfGNSEEldjzY=',
  'khalid.o': 'pbkdf2$100000$YsXMgfoHBi7tJomhqTodyg==$7811NiYjIuBnLokbZXkAD0y5SxpHujRE4yXuO80ySyA=',
  'noura.s': 'pbkdf2$100000$J2R+VoO+9j/e2Kqu2ghnQQ==$KLZMpsSZSJCa8HhyJd+IJzA39Gsqo3/syt8aP6gAg/c=',
  'mohammed.g': 'pbkdf2$100000$7MQb5PA1kChB6wdWYCGm/w==$u825VsClIlWWprOiU8BEekjRU6DRB8P3Wk2J7X7s0YQ=',
  'reem.d': 'pbkdf2$100000$oUCZsdSe2WaSqwJkEFohrQ==$xfno8vPSHwSb/eNFU0xYTCaQe9RTQ6io5talQO9ydjE=',
  'fahad.z': 'pbkdf2$100000$oQZu1xKcBLbbpXoDn75MSA==$iqLXXSfnSDP+NqW5GPVKnOcVcTkjwmCzR7Aqje0dZp8=',
  'yousef.m': 'pbkdf2$100000$zBXyXgmv3w4Ul7Kus6mv3g==$M7qwwS2cykAU7C/27doDyx2OiMdsVi97tcF2tyJs/Vk=',
  'ali.h': 'pbkdf2$100000$JWAp5eml8tvtpe6TUIhC4Q==$PAuEbGYMJ65em1RTeHzUyWHOu7CqpGN2uMQs2v+EP/0=',
  'layla.a': 'pbkdf2$100000$Wu5wmfHczlb6dAD5zXXhZg==$EMb66J6IX7/Ox7etEvVtxFZoB5wo+W4OZQ1rgTLBTtA=',
  'omar.t': 'pbkdf2$100000$zUMbjiDQNo6LHzM+JbyOZw==$8/Ve341urb1ZXY9t0Wa0UV3B6723aXp0heT0Bq9fzSg=',
  'majed.r': 'pbkdf2$100000$s3UJBtlJAWZrhmyXPuzBuQ==$NMCV1bbrLhuMG7hmvBYoGaJef5+eEhQ1fYy1MyoSMgQ=',
  'hind.b': 'pbkdf2$100000$oQHLZizpl5Srzm7pumIQfQ==$14TozavxcDgdd845r6iYYXBQD2YIdeLG9RiTB3i7wYE='
};

// موظفون إضافيون لإثراء بيانات العرض
const EXTRA_USERS = [
  {
    username: 'ali.h',
    full_name: 'علي الحربي',
    email: 'ali.h@demo.local',
    department: 'تقنية المعلومات',
    job_title: 'مطور أنظمة'
  },
  {
    username: 'layla.a',
    full_name: 'ليلى العنزي',
    email: 'layla.a@demo.local',
    department: 'الموارد البشرية',
    job_title: 'مسؤولة توظيف'
  },
  {
    username: 'omar.t',
    full_name: 'عمر التميمي',
    email: 'omar.t@demo.local',
    department: 'المالية',
    job_title: 'محاسب'
  },
  {
    username: 'majed.r',
    full_name: 'ماجد الرشيدي',
    email: 'majed.r@demo.local',
    department: 'العمليات',
    job_title: 'مشرف عمليات'
  },
  {
    username: 'hind.b',
    full_name: 'هند البقمي',
    email: 'hind.b@demo.local',
    department: 'الأمن السيبراني',
    job_title: 'أخصائية مراقبة أمنية'
  }
];

const EXTRA_PERMS = ['dashboard.view', 'policies.view', 'incidents.create'];

// سجلات امتثال الموظفين الإضافيين: [السياسة، المستخدم، الحالة، أقرّ؟]
// علي وليلى وهند ملتزمون بالكامل، عمر مخالف، ماجد لم يُنجز شيئاً بعد
const EXTRA_COMPLIANCE = [
  ['سياسة كلمات المرور', 'ali.h', 'compliant', 1],
  ['سياسة المصادقة متعددة العوامل', 'ali.h', 'compliant', 1],
  ['سياسة النسخ الاحتياطي', 'ali.h', 'compliant', 1],
  ['سياسة تثبيت البرامج', 'ali.h', 'compliant', 1],
  ['سياسة كلمات المرور', 'layla.a', 'compliant', 1],
  ['سياسة حماية البيانات', 'layla.a', 'compliant', 1],
  ['سياسة الاستخدام المقبول للبريد الإلكتروني', 'layla.a', 'compliant', 1],
  ['سياسة كلمات المرور', 'hind.b', 'compliant', 1],
  ['سياسة حماية البيانات', 'hind.b', 'compliant', 1],
  ['سياسة المصادقة متعددة العوامل', 'hind.b', 'compliant', 1],
  ['سياسة كلمات المرور', 'omar.t', 'non_compliant', 1],
  ['سياسة حماية البيانات', 'omar.t', 'non_compliant', 0],
  ['سياسة المصادقة متعددة العوامل', 'omar.t', 'review', 0],
  ['سياسة كلمات المرور', 'majed.r', 'review', 0],
  ['سياسة تثبيت البرامج', 'majed.r', 'review', 0],
  ['سياسة الاستخدام المقبول للبريد الإلكتروني', 'majed.r', 'review', 0]
];

const USER_ID = '(SELECT id FROM users WHERE username = ?)';
const POLICY_ID = '(SELECT id FROM policies WHERE title = ?)';

// نتيجة التهيئة محفوظة في ذاكرة الخادم حتى لا تتكرر مع كل طلب
let readyPromise = null;

export function ensureReady(db) {
  if (!readyPromise) {
    readyPromise = prepare(db).catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

async function prepare(db) {
  // قراءة الإعدادات، وإنشاء الجداول إن لم تكن موجودة
  let settings;
  try {
    settings = await readSettings(db);
  } catch (err) {
    await db.batch(schemaStatements().map((sql) => db.prepare(sql)));
    settings = await readSettings(db);
  }

  if (settings.has(ACCOUNTS_FLAG)) {
    return;
  }

  const list = [
    db.prepare('INSERT INTO system_settings (key, value) VALUES (?, datetime(\'now\'))')
      .bind(ACCOUNTS_FLAG)
  ];

  // قاعدة جديدة: إضافة المدير والبيانات التجريبية
  if (!settings.has('setup_done')) {
    list.push(
      db.prepare(
        "INSERT INTO system_settings (key, value) VALUES ('setup_done', datetime('now'))"
      ),
      db.prepare(
        `INSERT INTO users (full_name, username, email, password_hash, role,
           department, job_title, must_change_password)
         VALUES ('مدير النظام', 'admin', 'admin@demo.local', '', 'admin',
           'الإدارة العليا', 'مدير النظام', 0)`
      ),
      ...seedStatements(db)
    );
  }

  list.push(...extraStatements(db), ...passwordStatements(db));

  try {
    await db.batch(list);
  } catch (err) {
    // ربما سبقنا طلب آخر وأنهى التهيئة في نفس اللحظة
    const again = await readSettings(db);
    if (!again.has(ACCOUNTS_FLAG)) {
      throw err;
    }
  }
}

async function readSettings(db) {
  const { results } = await db
    .prepare('SELECT key FROM system_settings')
    .all();
  return new Set(results.map((r) => r.key));
}

// الموظفون الإضافيون مع صلاحياتهم وسجلات امتثالهم
function extraStatements(db) {
  const list = [];
  for (const u of EXTRA_USERS) {
    list.push(
      db.prepare(
        `INSERT OR IGNORE INTO users (full_name, username, email,
           password_hash, role, department, job_title, created_at)
         VALUES (?, ?, ?, '', 'employee', ?, ?, datetime('now', '-120 days'))`
      ).bind(u.full_name, u.username, u.email, u.department, u.job_title)
    );
    for (const p of EXTRA_PERMS) {
      list.push(
        db.prepare(
          `INSERT OR IGNORE INTO user_permissions (user_id, permission)
           VALUES (${USER_ID}, ?)`
        ).bind(u.username, p)
      );
    }
  }

  EXTRA_COMPLIANCE.forEach(([policy, user, status, acked], i) => {
    list.push(
      db.prepare(
        `INSERT OR IGNORE INTO policy_assignments (policy_id, target_type,
           target_value, assigned_by, assigned_at)
         VALUES (${POLICY_ID}, 'user', CAST(${USER_ID} AS TEXT),
           (SELECT id FROM users WHERE role = 'admin' LIMIT 1),
           datetime('now', ?))`
      ).bind(policy, user, `-${20 - i} days`)
    );
    list.push(
      db.prepare(
        `INSERT OR IGNORE INTO compliance_records (policy_id, user_id, status,
           acknowledged_at, reviewed_by, reviewed_at, created_at)
         VALUES (${POLICY_ID}, ${USER_ID}, ?,
           CASE WHEN ? = 1 THEN datetime('now', ?) END,
           CASE WHEN ? <> 'review' THEN
             (SELECT id FROM users WHERE username = 'sara.q') END,
           CASE WHEN ? <> 'review' THEN datetime('now', ?) END,
           datetime('now', ?))`
      ).bind(
        policy, user, status, acked, `-${18 - i} days`,
        status, status, `-${16 - i} days`, `-${20 - i} days`
      )
    );
  });
  return list;
}

// ضبط كلمات المرور الثابتة وإلغاء إلزام تغييرها وفك أي قفل
function passwordStatements(db) {
  return Object.entries(ACCOUNT_HASHES).map(([username, hash]) =>
    db.prepare(
      `UPDATE users SET password_hash = ?, must_change_password = 0,
         failed_attempts = 0, locked_until = NULL
       WHERE username = ?`
    ).bind(hash, username)
  );
}
