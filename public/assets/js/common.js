// =====================================================
// الدوال المشتركة لجميع الصفحات الداخلية
// - الاتصال بالخادم
// - التحقق من الجلسة والصلاحيات
// - بناء القائمة الجانبية والشريط العلوي
// - الإشعارات والنوافذ المنبثقة والتنسيق
// =====================================================

// ---------- الأيقونات (SVG مرسومة يدوياً) ----------
// soft: شكل بتعبئة خفيفة خلف الخط، يعطي الأيقونات طابعها الخاص
const soft = (d) =>
  `<path d="${d}" fill="currentColor" fill-opacity=".13" stroke="none"/><path d="${d}"/>`;

const ICONS = {
  // أيقونات شريط التنقل (بدون تغيير)
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/>' +
    '<rect x="14" y="3" width="7" height="5" rx="1"/>' +
    '<rect x="14" y="12" width="7" height="9" rx="1"/>' +
    '<rect x="3" y="16" width="7" height="5" rx="1"/>',
  policy: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>' +
    '<path d="M14 3v5h5M9 13h6M9 17h6"/>',
  compliance: '<path d="M9 11l2 2 4-4"/><rect x="4" y="4" width="16" height="17" rx="2"/>' +
    '<path d="M9 2h6v4H9z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/>' +
    '<path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3 5.2"/>',
  incident: '<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
  reports: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  audit: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',

  // بطاقات الأرقام
  people: soft('M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z') +
    '<circle cx="9" cy="10.8" r="2.1"/><path d="M5.9 15.8c.5-1.5 1.6-2.3 3.1-2.3s2.6.8 3.1 2.3"/>' +
    '<path d="M14.5 10h3.5M14.5 13.4h2.4"/>',
  'person-ok': soft('M10 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z') +
    '<path d="M3.5 20c.7-3.4 3.3-5.5 6.5-5.5 1.3 0 2.5.3 3.5 1"/><path d="M15.5 18.2l1.9 1.9 3.6-4"/>',
  'person-off': soft('M10 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z') +
    '<path d="M3.5 20c.7-3.4 3.3-5.5 6.5-5.5 1.3 0 2.5.3 3.5 1"/><path d="M16.2 15.7l4 4M20.2 15.7l-4 4"/>',
  badge: soft('M12 3.8a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4z') +
    '<path d="M9.2 13.4L7.8 20.8l4.2-2.3 4.2 2.3-1.4-7.4"/><path d="M10 9.1l1.3 1.3 2.6-2.6"/>',
  ok: soft('M8.5 3.5h7a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5z') +
    '<path d="M8.2 12.3l2.5 2.5 5.1-5.4"/>',
  warn: soft('M10.3 4.3a2 2 0 0 1 3.4 0l7.3 12.6a2 2 0 0 1-1.7 3H4.7a2 2 0 0 1-1.7-3z') +
    '<path d="M12 9.3v4.1"/><circle cx="12" cy="16.4" r=".7" fill="currentColor"/>',
  hourglass: '<path d="M7 3.5h10M7 20.5h10"/>' +
    '<path d="M8 3.5c0 4.4 4 5.4 4 8.5s-4 4.1-4 8.5M16 3.5c0 4.4-4 5.4-4 8.5s4 4.1 4 8.5"/>' +
    '<path d="M9.6 18.6c.8-1.5 1.5-2.2 2.4-2.2s1.6.7 2.4 2.2z" fill="currentColor" fill-opacity=".35" stroke="none"/>',
  pie: '<path d="M11 4.1A8.5 8.5 0 1 0 19.9 13H11z"/>' +
    soft('M14 2.6a8.3 8.3 0 0 1 7.4 7.4H14z'),
  spark: soft('M12 3.5l1.7 4.8 4.8 1.7-4.8 1.7L12 16.5l-1.7-4.8L5.5 10l4.8-1.7z') +
    '<path d="M18 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  loop: '<path d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3M4.5 12a7.5 7.5 0 0 1 12.8-5.3"/>' +
    '<path d="M17.6 3.4v3.4h-3.4M6.4 20.6v-3.4h3.4"/>',
  done: soft('M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z') +
    '<path d="M7.9 12.3l2.6 2.6 5.6-5.8"/>',
  stack: soft('M12 3.8l8.5 4.3-8.5 4.3-8.5-4.3z') +
    '<path d="M3.5 12.2l8.5 4.3 8.5-4.3M3.5 16.2l8.5 4.3 8.5-4.3"/>',
  doc: soft('M7 3.5h6.5l4 4v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z') +
    '<path d="M13.5 3.5v4h4M8.5 12.5h6.5M8.5 16h4"/>',

  // أزرار وعناصر الواجهة
  bell: soft('M18 15.6V11a6 6 0 0 0-12 0v4.6L4.6 18h14.8z') +
    '<path d="M10 20.6a2.1 2.1 0 0 0 4 0M12 3v2"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  edit: soft('M15.5 4.5l4 4L9 19l-5 1 1-5z') + '<path d="M13.4 6.6l4 4"/>',
  trash: soft('M5.5 7.5h13l-1.1 11.7a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8z') +
    '<path d="M3.5 7.5h17M9.5 7.5V4.5h5v3M10.2 11.5v5.5M13.8 11.5v5.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/>' +
    soft('M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'),
  search: soft('M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z') + '<path d="M15.5 15.5l5 5"/>',
  print: soft('M5.5 9h13a2 2 0 0 1 2 2v6h-17v-6a2 2 0 0 1 2-2z') +
    '<path d="M7 9V3.5h10V9M7 14h10v6.5H7z"/>',
  download: '<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5"/>' +
    '<path d="M4 16.5v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  link: '<path d="M10 8.5H7a3.5 3.5 0 0 0 0 7h3M14 8.5h3a3.5 3.5 0 0 1 0 7h-3M8.5 12h7"/>',
  reset: '<path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.3"/><path d="M4 4.4v4.2h4.2"/>' +
    '<circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  power: '<path d="M12 3.5v8"/><path d="M7.2 6.6a7.4 7.4 0 1 0 9.6 0"/>',
  logout: '<path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/>' +
    '<path d="M16 8.5l3.5 3.5-3.5 3.5M19.5 12H10"/>',
  swap: '<path d="M7.5 4L4 7.5 7.5 11M4 7.5h13M16.5 13l3.5 3.5-3.5 3.5M20 16.5H7"/>',
  back: '<path d="M9 5.5L4.5 10 9 14.5"/><path d="M4.5 10H14a5.5 5.5 0 0 1 0 11h-2"/>',
  lock: soft('M7 10.5h10a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18v-5A2.5 2.5 0 0 1 7 10.5z') +
    '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.1" fill="currentColor"/>',
  activity: '<path d="M3 13h3.4l2.4-6 4 11 2.4-6.4 1.6 1.4H21"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  tick: '<path d="M5.5 12.5l4.2 4.2 8.8-9.2"/>'
};

// إنشاء عنصر SVG لأيقونة
function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ` +
    'fill="none" stroke="currentColor" stroke-width="1.8" ' +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `${ICONS[name] || ''}</svg>`;
}

// ---------- أيقونات شريط التنقل العائم ----------
// short: الاسم القصير تحت الأيقونة، label: الاسم الكامل عند تمرير المؤشر
// perm: الصلاحيات المطلوبة (يكفي امتلاك واحدة منها)
const NAV_ITEMS = [
  { page: 'dashboard', href: 'dashboard.html', short: 'الرئيسية',
    label: 'لوحة التحكم', icon: 'dashboard', perm: ['dashboard.view'] },
  { page: 'policies', href: 'policies.html', short: 'السياسات',
    label: 'السياسات الأمنية', icon: 'policy', perm: ['policies.view'] },
  { page: 'compliance', href: 'compliance.html', short: 'الامتثال',
    label: 'الامتثال وسياساتي', icon: 'compliance', perm: [] },
  { page: 'employees', href: 'employees.html', short: 'الموظفون',
    label: 'إدارة الموظفين', icon: 'users', perm: ['employees.view'] },
  { page: 'incidents', href: 'incidents.html', short: 'الحوادث',
    label: 'الحوادث الأمنية', icon: 'incident',
    perm: ['incidents.view', 'incidents.create'] },
  { page: 'reports', href: 'reports.html', short: 'التقارير',
    label: 'التقارير والإحصائيات', icon: 'reports', perm: ['reports.view'] },
  { page: 'audit', href: 'audit-log.html', short: 'السجل',
    label: 'سجل النشاطات', icon: 'audit', perm: ['audit.view'] }
];

// ---------- النصوص العربية للحالات والقيم ----------
const LABELS = {
  role: {
    admin: 'مدير النظام',
    officer: 'مسؤول الأمن السيبراني',
    employee: 'موظف'
  },
  policy: {
    draft: 'مسودة',
    active: 'فعالة',
    review: 'قيد المراجعة',
    archived: 'مؤرشفة'
  },
  compliance: {
    compliant: 'ملتزم',
    non_compliant: 'غير ملتزم',
    review: 'قيد المراجعة'
  },
  severity: {
    low: 'منخفض',
    medium: 'متوسط',
    high: 'مرتفع',
    critical: 'حرج'
  },
  incident: {
    new: 'جديد',
    in_progress: 'قيد المعالجة',
    resolved: 'تم الحل'
  }
};

// ألوان الشارات لكل قيمة
const BADGE_COLORS = {
  draft: 'gray',
  active: 'green',
  review: 'amber',
  archived: 'slate',
  compliant: 'green',
  non_compliant: 'red',
  low: 'slate',
  medium: 'amber',
  high: 'red',
  critical: 'red',
  new: 'slate',
  in_progress: 'amber',
  resolved: 'green'
};

// الأقسام والتصنيفات (مطابقة لما يقبله الخادم)
const DEPARTMENTS = [
  'الإدارة العليا',
  'الأمن السيبراني',
  'تقنية المعلومات',
  'الموارد البشرية',
  'المالية',
  'العمليات'
];

const CATEGORIES = [
  'إدارة الهوية والوصول',
  'حماية البيانات',
  'أمن الشبكات',
  'أمن الأجهزة',
  'أمن التطبيقات',
  'استمرارية الأعمال',
  'الاستخدام المقبول'
];

// الصلاحيات مجمعة حسب القسم (لواجهة اختيار الصلاحيات)
const PERMISSION_GROUPS = [
  { title: 'لوحة التحكم', items: [
    ['dashboard.view', 'عرض لوحة التحكم']
  ] },
  { title: 'السياسات', items: [
    ['policies.view', 'عرض السياسات'],
    ['policies.create', 'إنشاء السياسات'],
    ['policies.edit', 'تعديل وإسناد السياسات'],
    ['policies.delete', 'حذف السياسات']
  ] },
  { title: 'الامتثال', items: [
    ['compliance.view', 'عرض الامتثال'],
    ['compliance.update', 'تحديث الامتثال']
  ] },
  { title: 'الموظفون', items: [
    ['employees.view', 'عرض الموظفين'],
    ['employees.create', 'إنشاء الموظفين'],
    ['employees.edit', 'تعديل الموظفين']
  ] },
  { title: 'الحوادث', items: [
    ['incidents.view', 'عرض الحوادث'],
    ['incidents.create', 'الإبلاغ عن الحوادث'],
    ['incidents.manage', 'إدارة الحوادث']
  ] },
  { title: 'التقارير والسجل', items: [
    ['reports.view', 'عرض التقارير'],
    ['reports.export', 'تصدير التقارير'],
    ['audit.view', 'عرض سجل النشاطات']
  ] }
];

// ---------- الاتصال بالخادم ----------
// يرسل الطلب ويرجع البيانات، أو يرمي خطأ برسالة عربية
async function api(path, options = {}) {
  const settings = {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers: {}
  };
  if (options.body !== undefined) {
    settings.headers['Content-Type'] = 'application/json';
    settings.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(path, settings);
  } catch (e) {
    throw new Error('تعذر الاتصال بالخادم، تحقق من الاتصال بالشبكة');
  }

  // انتهاء الجلسة: العودة لصفحة الدخول
  if (response.status === 401 && !options.noRedirect) {
    window.location.href = 'index.html';
    throw new Error('انتهت الجلسة');
  }

  let data = {};
  try {
    data = await response.json();
  } catch (e) {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || 'حدث خطأ غير متوقع');
  }
  return data;
}

// ---------- الصلاحيات ----------
function hasPerm(user, perm) {
  return user.role === 'admin' || user.permissions.includes(perm);
}

function hasAny(user, list) {
  return list.length === 0 || list.some((p) => hasPerm(user, p));
}

// أول صفحة مسموحة للمستخدم بعد الدخول
function homePage(user) {
  return hasPerm(user, 'dashboard.view') ? 'dashboard.html' : 'compliance.html';
}

// ---------- تهيئة الصفحة الداخلية ----------
// تتحقق من الجلسة، تبني القائمة، وتتحقق من صلاحية الصفحة
// ترجع المستخدم الحالي أو null إذا لم يُسمح بالوصول
async function initPage() {
  const body = document.body;
  const page = body.dataset.page;
  const needed = body.dataset.perm ? body.dataset.perm.split(' ') : [];

  let me;
  try {
    me = await api('/api/auth/me');
  } catch (e) {
    return null;
  }

  const user = me.user;

  // إلزام تغيير كلمة المرور المؤقتة
  if (user.must_change_password && page !== 'password') {
    window.location.href = 'change-password.html';
    return null;
  }

  renderDock(user, me.pending_ack, page);
  renderTopbar(user, me);

  enhanceSelects();

  // منع الوصول للصفحة عند عدم امتلاك الصلاحية
  if (!hasAny(user, needed)) {
    showNoAccess(user);
    return null;
  }
  return user;
}

// بناء شريط التنقل العائم (أيقونة واسم قصير لكل قسم)
function renderDock(user, pending, page) {
  const dock = document.getElementById('dock');
  if (!dock) return;

  // أثناء الدخول الأول لا يظهر التنقل حتى تُغيَّر كلمة المرور المؤقتة
  if (user.must_change_password) {
    dock.remove();
    document.body.classList.add('no-dock');
    return;
  }

  const links = NAV_ITEMS
    .filter((item) => hasAny(user, item.perm))
    .map((item) => {
      const count = item.page === 'compliance' ? pending : 0;
      return dockLink(item, page, count);
    })
    .join('');

  dock.innerHTML = links;
}

// زر واحد داخل شريط التنقل
function dockLink(item, page, count) {
  const active = item.page === page;
  const badgeHtml = count ? `<span class="dock-badge">${count}</span>` : '';
  return `<a class="dock-item${active ? ' active' : ''}" href="${item.href}"
      title="${item.label}"${active ? ' aria-current="page"' : ''}>
      <span class="dock-icon">${icon(item.icon, 22)}${badgeHtml}</span>
      <span class="dock-label">${item.short}</span>
    </a>`;
}

// بناء الشريط العلوي: الإشعارات يميناً والحساب يساراً
function renderTopbar(user, me) {
  const pending = me.pending_ack;

  // جرس الإشعارات
  const bellBox = document.getElementById('topbarBell');
  if (bellBox) {
    const dot = pending ? `<span class="bell-dot">${pending}</span>` : '';
    const title = pending
      ? `لديك ${pending} سياسة بانتظار الإقرار`
      : 'لا توجد إشعارات جديدة';
    bellBox.innerHTML = `<a class="bell" href="compliance.html" title="${title}"
        aria-label="${title}">${icon('bell')}${dot}</a>`;
  }

  const box = document.getElementById('topbarUser');
  if (!box) return;

  const initial = escapeHtml(user.full_name.trim().charAt(0));
  const switchItem = me.can_switch
    ? `<button type="button" class="menu-item" id="menuSwitch">
         ${icon('swap', 18)}<span>التبديل إلى حساب آخر</span></button>`
    : '';
  const backItem = me.switched_from
    ? `<button type="button" class="menu-item" id="menuBack">
         ${icon('back', 18)}<span>الرجوع إلى حساب المدير</span></button>`
    : '';

  box.innerHTML = `
    ${me.switched_from ? `<span class="switch-tag">أنت داخل بحساب موظف</span>` : ''}
    <div class="account">
      <button type="button" class="account-btn" id="accountBtn"
              aria-haspopup="true" aria-expanded="false">
        <span class="avatar">${initial}</span>
        <span class="account-text">
          <strong>${escapeHtml(user.full_name)}</strong>
          <span>${LABELS.role[user.role]}</span>
        </span>
      </button>
      <div class="account-menu hidden" id="accountMenu">
        <div class="menu-head">
          <strong>${escapeHtml(user.full_name)}</strong>
          <span>${escapeHtml(user.job_title || LABELS.role[user.role])} · ${escapeHtml(user.department)}</span>
        </div>
        ${backItem}
        ${switchItem}
        <button type="button" class="menu-item danger" id="menuLogout">
          ${icon('logout', 18)}<span>تسجيل الخروج</span></button>
      </div>
    </div>`;

  const btn = document.getElementById('accountBtn');
  const menu = document.getElementById('accountMenu');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) {
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    }
  });

  document.getElementById('menuLogout').addEventListener('click', logout);
  if (me.can_switch) {
    document.getElementById('menuSwitch').addEventListener('click', openSwitcher);
  }
  if (me.switched_from) {
    document.getElementById('menuBack').addEventListener('click', switchBack);
  }
}

// ---------- التبديل السريع بين الحسابات (للمدير) ----------
async function openSwitcher() {
  document.getElementById('accountMenu').classList.add('hidden');

  let dialog = document.getElementById('switchModal');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'modal form-modal';
    dialog.id = 'switchModal';
    dialog.innerHTML = `
      <div class="modal-head">
        <h3>التبديل إلى حساب</h3>
        <button type="button" class="icon-btn" data-close aria-label="إغلاق">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <div class="field">
          <label for="switchSearch">بحث</label>
          <input type="text" id="switchSearch" placeholder="اكتب اسم الموظف">
        </div>
        <ul class="switch-list" id="switchList"><li class="empty">جارٍ التحميل...</li></ul>
      </div>`;
    document.body.appendChild(dialog);
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  }
  dialog.showModal();

  try {
    const data = await api('/api/auth/switch');
    const list = document.getElementById('switchList');
    const draw = (q) => {
      const rows = data.users.filter((u) => !q || u.full_name.includes(q) || u.username.includes(q));
      list.innerHTML = rows.map((u) => `<li>
          <button type="button" data-id="${u.id}">
            <span class="avatar">${escapeHtml(u.full_name.charAt(0))}</span>
            <span class="switch-text"><strong>${escapeHtml(u.full_name)}</strong>
              <span>${LABELS.role[u.role]} · ${escapeHtml(u.department)}</span></span>
          </button></li>`).join('') || '<li class="empty">لا توجد نتائج</li>';
    };
    draw('');
    document.getElementById('switchSearch').oninput = (e) => draw(e.target.value.trim());
    list.onclick = (e) => {
      const b = e.target.closest('button[data-id]');
      if (b) switchTo(Number(b.dataset.id));
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function switchTo(id) {
  try {
    await api('/api/auth/switch', { method: 'POST', body: { user_id: id } });
    const me = await api('/api/auth/me');
    window.location.href = homePage(me.user);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function switchBack() {
  try {
    await api('/api/auth/switch?back=1', { method: 'POST', body: {} });
    window.location.href = 'dashboard.html';
  } catch (err) {
    toast(err.message, 'error');
  }
}

// عرض رسالة عدم الصلاحية بدل محتوى الصفحة
function showNoAccess(user) {
  const content = document.querySelector('.page-content');
  content.innerHTML = `
    <div class="panel no-access">
      ${icon('lock', 32)}
      <h2>لا تملك صلاحية الوصول لهذه الصفحة</h2>
      <p>تواصل مع مدير النظام إذا كنت بحاجة إلى هذه الصلاحية.</p>
      <a class="btn btn-primary" href="${homePage(user)}">العودة للصفحة الرئيسية</a>
    </div>`;
}

// تسجيل الخروج
async function logout() {
  try {
    await api('/api/auth/logout', { method: 'POST', body: {} });
  } catch (e) {
    // حتى لو فشل الطلب ننتقل لصفحة الدخول
  }
  window.location.href = 'index.html';
}

// ---------- الإشعارات المنبثقة ----------
function toast(message, type = 'success') {
  let box = document.querySelector('.toast-box');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast-box';
    document.body.appendChild(box);
  }
  const item = document.createElement('div');
  item.className = 'toast' + (type === 'error' ? ' error' : '');
  item.setAttribute('role', 'status');
  item.textContent = message;
  box.appendChild(item);
  setTimeout(() => item.remove(), 4000);
}

// ---------- نافذة التأكيد ----------
// ترجع Promise بقيمة true عند الموافقة
function confirmDialog(message, okText = 'تأكيد', danger = true) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.innerHTML = `
      <div class="modal-head"><h3>تأكيد العملية</h3></div>
      <div class="modal-body"><p></p></div>
      <div class="modal-foot">
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}"
          data-ok>${okText}</button>
        <button type="button" class="btn btn-secondary" data-cancel>إلغاء</button>
      </div>`;
    dialog.querySelector('p').textContent = message;
    document.body.appendChild(dialog);

    const finish = (value) => {
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    dialog.querySelector('[data-ok]').addEventListener('click', () => finish(true));
    dialog.querySelector('[data-cancel]').addEventListener('click', () => finish(false));
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      finish(false);
    });
    dialog.showModal();
  });
}

// ---------- النوافذ المنبثقة ----------
function openModal(id) {
  const dialog = document.getElementById(id);
  const error = dialog.querySelector('.form-error');
  if (error) error.classList.add('hidden');
  if (!dialog.open) dialog.showModal();
}

function closeModal(id) {
  document.getElementById(id).close();
}

// أزرار الإغلاق داخل أي نافذة تحمل data-close
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-close]');
  if (btn) {
    btn.closest('dialog').close();
  }
});

// عرض خطأ داخل نموذج
function showFormError(form, message) {
  const box = form.querySelector('.form-error');
  if (box) {
    box.textContent = message;
    box.classList.remove('hidden');
  } else {
    toast(message, 'error');
  }
}

// تعطيل الزر أثناء الإرسال
function setBusy(button, busy, text) {
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.textContent = text || 'جارٍ الحفظ...';
    button.disabled = true;
  } else {
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    button.disabled = false;
  }
}

// ---------- التنسيق ----------
// حماية النصوص قبل إدراجها في HTML
function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// تحويل تاريخ قاعدة البيانات (UTC) إلى كائن تاريخ
function parseDate(value) {
  if (!value) return null;
  if (value.length === 10) return new Date(value + 'T00:00:00');
  return new Date(value.replace(' ', 'T') + 'Z');
}

const LOCALE = 'ar-SA-u-ca-gregory-nu-latn';

function formatDate(value) {
  const d = parseDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatTime(value) {
  const d = parseDate(value);
  if (!d) return '—';
  return d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(value) {
  if (!value) return '—';
  return formatDate(value) + ' - ' + formatTime(value);
}

// تاريخ اليوم بصيغة YYYY-MM-DD
function todayIso() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// شارة حالة ملونة
function badge(group, value) {
  const text = LABELS[group][value] || value;
  const color = BADGE_COLORS[value] || 'gray';
  return `<span class="badge badge-${color}">${text}</span>`;
}

// نسبة مئوية
function percent(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// شريط تقدم مع النسبة
function progressBar(value) {
  let level = '';
  if (value < 50) level = ' low';
  else if (value < 80) level = ' mid';
  return `<div class="progress-cell">
      <div class="bar-track"><div class="bar-fill${level}"
        style="width:${value}%"></div></div>
      <span>${value}%</span>
    </div>`;
}

// تعبئة قائمة منسدلة بخيارات
// items: مصفوفة من [القيمة، النص]
function fillSelect(select, items, placeholder) {
  select.innerHTML = '';
  if (placeholder !== undefined) {
    select.add(new Option(placeholder, ''));
  }
  for (const [value, label] of items) {
    select.add(new Option(label, value));
  }
}

// تحويل كائن نصوص إلى مصفوفة خيارات
function optionsFrom(map) {
  return Object.entries(map);
}

// خيارات من قائمة نصوص بسيطة
function optionsList(list) {
  return list.map((item) => [item, item]);
}

// مجموعة أزرار تصفية بضغطة واحدة (بدل القوائم المنسدلة)
// items: مصفوفة من [القيمة، النص]، والعنصر الأول هو الاختيار الافتراضي
// القيمة المختارة تُقرأ من box.value مثل القائمة المنسدلة
function chipFilter(box, items, onChange) {
  box.classList.add('chip-group');
  box.setAttribute('role', 'group');
  box.innerHTML = items.map(([value, label], i) =>
    `<button type="button" class="chip-btn${i === 0 ? ' active' : ''}"
      data-value="${value}" aria-pressed="${i === 0}">${label}</button>`
  ).join('');
  box.value = items[0][0];

  box.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip-btn');
    if (!chip) return;
    box.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.classList.toggle('active', btn === chip);
      btn.setAttribute('aria-pressed', btn === chip);
    });
    box.value = chip.dataset.value;
    onChange();
  });
}

// هل فُتحت الصفحة من اختصار "إضافة جديد"؟ (?new=1)
// تُزال العلامة من الرابط حتى لا تُفتح النافذة مرة أخرى عند التحديث
function wantsNew() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('new')) return false;
  history.replaceState(null, '', window.location.pathname);
  return true;
}

// وضع الأيقونات المعرفة بـ data-icon في HTML (data-size لتحديد الحجم)
function placeIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const size = Number(el.dataset.size) || 18;
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, size));
    el.removeAttribute('data-icon');
  });
}

placeIcons();

// ---------- القوائم المنسدلة بتصميم خاص ----------
// تبقى عناصر select الأصلية مخفية لحفظ القيمة، ونعرض بدلها زراً وقائمة خاصة
const selectDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

function enhanceSelect(select) {
  if (select.dataset.enhanced) return;
  select.dataset.enhanced = '1';
  select.classList.add('native-select');
  select.tabIndex = -1;

  const wrap = document.createElement('div');
  wrap.className = 'pick';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pick-btn';
  button.innerHTML = `<span class="pick-text"></span>${icon('chevron', 16)}`;
  wrap.appendChild(button);
  select.after(wrap);

  // ربط العنوان بالزر الجديد
  if (select.id) {
    const label = document.querySelector(`label[for="${select.id}"]`);
    if (label) {
      label.removeAttribute('for');
      label.addEventListener('click', () => button.focus());
    }
  }

  const list = document.createElement('ul');
  list.className = 'pick-list hidden';
  list.setAttribute('role', 'listbox');
  // داخل النوافذ نضع القائمة في النافذة نفسها حتى تظهر فوقها
  (select.closest('dialog') || document.body).appendChild(list);

  // تحديث النص الظاهر حسب الخيار المختار
  const refresh = () => {
    const option = select.options[select.selectedIndex];
    const text = button.querySelector('.pick-text');
    text.textContent = option ? option.textContent : '';
    button.classList.toggle('placeholder', !select.value);
    button.disabled = select.disabled;
  };

  // تغيير القيمة من الكود يحدّث الزر تلقائياً
  Object.defineProperty(select, 'value', {
    get() { return selectDescriptor.get.call(this); },
    set(v) { selectDescriptor.set.call(this, v); refresh(); }
  });
  new MutationObserver(refresh).observe(select, {
    childList: true, attributes: true, attributeFilter: ['disabled']
  });
  if (select.form) {
    select.form.addEventListener('reset', () => setTimeout(refresh));
  }

  let active = -1;
  const close = () => {
    list.classList.add('hidden');
    wrap.classList.remove('open');
    window.removeEventListener('scroll', close, true);
  };
  const choose = (index) => {
    selectDescriptor.set.call(select, select.options[index].value);
    refresh();
    select.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    button.focus();
  };
  const mark = (index) => {
    active = index;
    [...list.children].forEach((li, i) => li.classList.toggle('active', i === index));
    if (list.children[index]) list.children[index].scrollIntoView({ block: 'nearest' });
  };
  const open = () => {
    if (select.disabled) return;
    list.innerHTML = [...select.options].map((o, i) => `<li role="option"
        class="${i === select.selectedIndex ? 'chosen' : ''}${o.value ? '' : ' empty-opt'}"
        data-i="${i}">${escapeHtml(o.textContent)}${icon('tick', 16)}</li>`).join('');
    // داخل مربعات النماذج تُحاذى القائمة مع المربع كاملاً
    const anchor = select.closest(".form-modal .field") || button;
    const r = anchor.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    list.style.width = Math.max(r.width, 180) + 'px';
    list.style.right = (document.documentElement.clientWidth - r.right) + 'px';
    if (below < 240 && r.top > below) {
      list.style.top = '';
      list.style.bottom = (window.innerHeight - r.top + 6) + 'px';
    } else {
      list.style.bottom = '';
      list.style.top = (r.bottom + 6) + 'px';
    }
    list.classList.remove('hidden');
    wrap.classList.add('open');
    mark(select.selectedIndex);
    window.addEventListener('scroll', close, true);
  };

  button.addEventListener('click', () => {
    if (list.classList.contains('hidden')) open(); else close();
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) choose(Number(li.dataset.i));
  });
  button.addEventListener('keydown', (e) => {
    const isOpen = !list.classList.contains('hidden');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) { open(); return; }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      mark(Math.min(Math.max(active + step, 0), select.options.length - 1));
    } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
      e.preventDefault();
      if (active >= 0) choose(active);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  button.addEventListener('blur', close);

  refresh();
}

function enhanceSelects(root = document) {
  root.querySelectorAll('select').forEach(enhanceSelect);
}
