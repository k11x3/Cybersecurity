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

// علامة إضافة مرحلة التنفيذ لسجلات الامتثال
const WORKFLOW_FLAG = 'workflow_v1';

// إصدار حسابات العرض: تغييره يعيد ضبط كلمات المرور مرة أخرى
const ACCOUNTS_FLAG = 'demo_accounts_v1';

// الأسماء القديمة والجديدة:
// [المستخدم القديم، الجديد، الاسم القديم، الجديد، المسمى الوظيفي الجديد]
const RENAMES = [
  ['sara.q', 'haider.a', 'سارة القحطاني', 'حيدر العبادي', 'محلل أمن معلومات'],
  ['noura.s', 'jasim', 'نورة الشهري', 'جاسم', 'أخصائي موارد بشرية'],
  ['mohammed.g', 'abu.sarhan', 'محمد الغامدي', 'أبو سربحان', null],
  ['reem.d', 'saadoun.s', 'ريم الدوسري', 'سعدون الساعدي', 'منسق عمليات'],
  ['ali.h', 'ali.clay', 'علي الحربي', 'علي كلاي', null],
  ['layla.a', 'mohammed.ali', 'ليلى العنزي', 'محمد علي', 'مسؤول توظيف'],
  ['hind.b', 'mohammed.s', 'هند البقمي', 'محمد السالم', 'أخصائي مراقبة أمنية'],
  ['majed.r', 'majed.m', 'ماجد الرشيدي', 'ماجد المهندس', null]
];

// الإصدار الثاني من الأسماء (أسماء عراقية كاملة)
const RENAMES_V2 = [
  ['haider.a', 'mohammed.riyadh', 'حيدر العبادي', 'محمد رياض علي', null],
  ['jasim', 'ahmed.mohammed', 'جاسم', 'أحمد محمد حسين', null],
  ['abu.sarhan', 'hussein.ali', 'أبو سربحان', 'حسين علي كاظم', null],
  ['saadoun.s', 'mustafa.jawad', 'سعدون الساعدي', 'مصطفى عبد الأمير جواد', null],
  ['ali.clay', 'ali.hassan', 'علي كلاي', 'علي حسن عباس', null],
  ['mohammed.ali', 'zaid.khalid', 'محمد علي', 'زيد خالد إبراهيم', null],
  ['mohammed.s', 'karrar.haider', 'محمد السالم', 'كرار حيدر جبار', null],
  ['majed.m', 'sajjad.emad', 'ماجد المهندس', 'سجاد عماد مهدي', null],
  ['khalid.o', 'omar.fadhil', 'خالد العتيبي', 'عمر فاضل عبد الله', null],
  ['fahad.z', 'haider.salam', 'فهد الزهراني', 'حيدر سلام ناصر', null],
  ['omar.t', 'yaser.qasim', 'عمر التميمي', 'ياسر قاسم مجيد', null],
  ['yousef.m', 'abbas.kareem', 'يوسف المالكي', 'عباس كريم صالح', null]
];

// خطوات تغيير الأسماء بالترتيب، كل خطوة تُنفذ مرة واحدة
const RENAME_STEPS = [
  ['demo_names_v1', RENAMES],
  ['demo_names_v2', RENAMES_V2]
];

// تجزئات كلمات المرور الثابتة لحسابات العرض
const ACCOUNT_HASHES = {
  admin: 'pbkdf2$100000$3cf/fMM8GPcgwRnEr9qSWQ==$7C7rFOKzj6f9DexjLCsRPAWJE17/Ltc2wor1sBXncrM=',
  'mohammed.riyadh': 'pbkdf2$100000$TBV2N1TpMgp8FvD7+66LBA==$L19witnUelmKV4BNKGeCTUBZx8zeDCJDfGNSEEldjzY=',
  'omar.fadhil': 'pbkdf2$100000$YsXMgfoHBi7tJomhqTodyg==$7811NiYjIuBnLokbZXkAD0y5SxpHujRE4yXuO80ySyA=',
  'ahmed.mohammed': 'pbkdf2$100000$J2R+VoO+9j/e2Kqu2ghnQQ==$KLZMpsSZSJCa8HhyJd+IJzA39Gsqo3/syt8aP6gAg/c=',
  'hussein.ali': 'pbkdf2$100000$7MQb5PA1kChB6wdWYCGm/w==$u825VsClIlWWprOiU8BEekjRU6DRB8P3Wk2J7X7s0YQ=',
  'mustafa.jawad': 'pbkdf2$100000$oUCZsdSe2WaSqwJkEFohrQ==$xfno8vPSHwSb/eNFU0xYTCaQe9RTQ6io5talQO9ydjE=',
  'haider.salam': 'pbkdf2$100000$oQZu1xKcBLbbpXoDn75MSA==$iqLXXSfnSDP+NqW5GPVKnOcVcTkjwmCzR7Aqje0dZp8=',
  'abbas.kareem': 'pbkdf2$100000$zBXyXgmv3w4Ul7Kus6mv3g==$M7qwwS2cykAU7C/27doDyx2OiMdsVi97tcF2tyJs/Vk=',
  'ali.hassan': 'pbkdf2$100000$JWAp5eml8tvtpe6TUIhC4Q==$PAuEbGYMJ65em1RTeHzUyWHOu7CqpGN2uMQs2v+EP/0=',
  'zaid.khalid': 'pbkdf2$100000$Wu5wmfHczlb6dAD5zXXhZg==$EMb66J6IX7/Ox7etEvVtxFZoB5wo+W4OZQ1rgTLBTtA=',
  'yaser.qasim': 'pbkdf2$100000$zUMbjiDQNo6LHzM+JbyOZw==$8/Ve341urb1ZXY9t0Wa0UV3B6723aXp0heT0Bq9fzSg=',
  'sajjad.emad': 'pbkdf2$100000$s3UJBtlJAWZrhmyXPuzBuQ==$NMCV1bbrLhuMG7hmvBYoGaJef5+eEhQ1fYy1MyoSMgQ=',
  'karrar.haider': 'pbkdf2$100000$oQHLZizpl5Srzm7pumIQfQ==$14TozavxcDgdd845r6iYYXBQD2YIdeLG9RiTB3i7wYE='
};

// موظفون إضافيون لإثراء بيانات العرض
const EXTRA_USERS = [
  {
    username: 'ali.hassan',
    full_name: 'علي حسن عباس',
    email: 'ali.hassan@demo.local',
    department: 'تقنية المعلومات',
    job_title: 'مطور أنظمة'
  },
  {
    username: 'zaid.khalid',
    full_name: 'زيد خالد إبراهيم',
    email: 'zaid.khalid@demo.local',
    department: 'الموارد البشرية',
    job_title: 'مسؤول توظيف'
  },
  {
    username: 'yaser.qasim',
    full_name: 'ياسر قاسم مجيد',
    email: 'yaser.qasim@demo.local',
    department: 'المالية',
    job_title: 'محاسب'
  },
  {
    username: 'sajjad.emad',
    full_name: 'سجاد عماد مهدي',
    email: 'sajjad.emad@demo.local',
    department: 'العمليات',
    job_title: 'مشرف عمليات'
  },
  {
    username: 'karrar.haider',
    full_name: 'كرار حيدر جبار',
    email: 'karrar.haider@demo.local',
    department: 'الأمن السيبراني',
    job_title: 'أخصائي مراقبة أمنية'
  }
];

const EXTRA_PERMS = ['dashboard.view', 'policies.view', 'incidents.create'];

// سجلات امتثال الموظفين الإضافيين: [السياسة، المستخدم، الحالة، أقرّ؟]
// علي حسن عباس وزيد خالد إبراهيم وكرار حيدر جبار ملتزمون بالكامل، ياسر مخالف، سجاد لم يُنجز شيئاً بعد
const EXTRA_COMPLIANCE = [
  ['سياسة كلمات المرور', 'ali.hassan', 'compliant', 1],
  ['سياسة المصادقة متعددة العوامل', 'ali.hassan', 'compliant', 1],
  ['سياسة النسخ الاحتياطي', 'ali.hassan', 'compliant', 1],
  ['سياسة تثبيت البرامج', 'ali.hassan', 'compliant', 1],
  ['سياسة كلمات المرور', 'zaid.khalid', 'compliant', 1],
  ['سياسة حماية البيانات', 'zaid.khalid', 'compliant', 1],
  ['سياسة الاستخدام المقبول للبريد الإلكتروني', 'zaid.khalid', 'compliant', 1],
  ['سياسة كلمات المرور', 'karrar.haider', 'compliant', 1],
  ['سياسة حماية البيانات', 'karrar.haider', 'compliant', 1],
  ['سياسة المصادقة متعددة العوامل', 'karrar.haider', 'compliant', 1],
  ['سياسة كلمات المرور', 'yaser.qasim', 'non_compliant', 1],
  ['سياسة حماية البيانات', 'yaser.qasim', 'non_compliant', 0],
  ['سياسة المصادقة متعددة العوامل', 'yaser.qasim', 'review', 0],
  ['سياسة كلمات المرور', 'sajjad.emad', 'review', 0],
  ['سياسة تثبيت البرامج', 'sajjad.emad', 'review', 0],
  ['سياسة الاستخدام المقبول للبريد الإلكتروني', 'sajjad.emad', 'review', 0]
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

  // تحديث أسماء الحسابات القديمة قبل ضبط كلمات المرور
  for (const [flag, list] of RENAME_STEPS) {
    if (!settings.has(flag)) {
      await runOnce(db, flag, renameStatements(db, list));
    }
  }

  if (!settings.has(ACCOUNTS_FLAG)) {
    await setupAccounts(db, settings);
  }

  // خطوة تنفيذ السياسات وموافقة المسؤول
  if (!settings.has(WORKFLOW_FLAG)) {
    await runOnce(db, WORKFLOW_FLAG, await workflowStatements(db));
  }
}

// إضافة البيانات التجريبية وضبط كلمات مرور حسابات العرض
async function setupAccounts(db, settings) {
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

// تحديث جدول الامتثال لدعم مرحلة التنفيذ
// المراحل: بانتظار الإقرار ← قيد التنفيذ ← بانتظار موافقة المسؤول ← ملتزم
async function workflowStatements(db) {
  const list = [];
  const { results } = await db.prepare('PRAGMA table_info(compliance_records)').all();
  if (!results.some((c) => c.name === 'implemented_at')) {
    list.push(db.prepare('ALTER TABLE compliance_records ADD COLUMN implemented_at TEXT'));
  }
  list.push(
    // لا أحد يُلزم بتغيير كلمة المرور بعد الآن
    db.prepare('UPDATE users SET must_change_password = 0'),
    // السجلات الملتزمة تعتبر منفذة
    db.prepare(
      `UPDATE compliance_records
       SET implemented_at = COALESCE(reviewed_at, acknowledged_at)
       WHERE status = 'compliant' AND acknowledged_at IS NOT NULL
         AND implemented_at IS NULL`
    ),
    // سجل تجريبي ينتظر موافقة المسؤول
    db.prepare(
      `UPDATE compliance_records
       SET acknowledged_at = datetime('now', '-3 days'),
           implemented_at = datetime('now', '-1 days'),
           status = 'review'
       WHERE user_id = (SELECT id FROM users WHERE username = 'mustafa.jawad')
         AND policy_id = (SELECT id FROM policies WHERE title = 'سياسة كلمات المرور')`
    )
  );
  return list;
}

// تنفيذ مجموعة جمل مرة واحدة فقط، مع علامة تمنع تكرارها
async function runOnce(db, flag, statements) {
  try {
    await db.batch([
      db.prepare(
        "INSERT INTO system_settings (key, value) VALUES (?, datetime('now'))"
      ).bind(flag),
      ...statements
    ]);
  } catch (err) {
    const again = await readSettings(db);
    if (!again.has(flag)) {
      throw err;
    }
  }
}

// تغيير أسماء الحسابات القديمة إلى الأسماء الجديدة
// المعرفات لا تتغير، لذلك تبقى السياسات والامتثال والحوادث مرتبطة بأصحابها
function renameStatements(db, renames) {
  const list = [];
  for (const [oldUser, newUser, oldName, newName, jobTitle] of renames) {
    list.push(
      db.prepare(
        `UPDATE users SET username = ?, full_name = ?, email = ?,
           job_title = COALESCE(?, job_title)
         WHERE username = ?
           AND NOT EXISTS (SELECT 1 FROM users WHERE username = ?)`
      ).bind(
        newUser, newName, `${newUser}@demo.local`, jobTitle,
        oldUser, newUser
      ),
      db.prepare(
        `UPDATE audit_log SET user_name = REPLACE(user_name, ?, ?),
           details = REPLACE(details, ?, ?)`
      ).bind(oldName, newName, oldName, newName)
    );
  }
  return list;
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
             (SELECT id FROM users WHERE username = 'mohammed.riyadh') END,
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
