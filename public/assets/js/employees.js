// =====================================================
// صفحة إدارة الموظفين
// =====================================================

let currentUser = null;
let users = [];
let editingUser = null;   // الموظف أثناء التعديل (null عند الإضافة)

const userRows = document.getElementById('userRows');
const searchInput = document.getElementById('searchInput');
const deptFilter = document.getElementById('deptFilter');
const roleFilter = document.getElementById('roleFilter');
const activeFilter = document.getElementById('activeFilter');
const userForm = document.getElementById('userForm');
const permGrid = document.getElementById('permGrid');
const roleSelect = document.getElementById('uRole');

fillSelect(deptFilter, optionsList(DEPARTMENTS), 'كل الأقسام');
chipFilter(roleFilter, [['', 'كل الأدوار'], ...optionsFrom(LABELS.role)], renderTable);
chipFilter(activeFilter, [['', 'الكل'], ['1', 'نشط'], ['0', 'معطل']], renderTable);
fillSelect(document.getElementById('uDept'), optionsList(DEPARTMENTS), 'اختر القسم');
fillSelect(roleSelect, optionsFrom(LABELS.role));

// بناء مربعات اختيار الصلاحيات
permGrid.innerHTML = PERMISSION_GROUPS.map((group) => `
  <div class="perm-group">
    <h5>${group.title}</h5>
    ${group.items.map(([key, label]) => `<label>
        <input type="checkbox" name="perm" value="${key}"> ${label}
      </label>`).join('')}
  </div>`).join('');

// ---------- تحميل الموظفين ----------
async function loadUsers() {
  try {
    const data = await api('/api/users');
    users = data.users;
    renderStats();
    renderTable();
  } catch (err) {
    userRows.innerHTML = `<tr><td colspan="7" class="empty">${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderStats() {
  const active = users.filter((u) => u.is_active).length;
  document.getElementById('sTotal').textContent = users.length;
  document.getElementById('sActive').textContent = active;
  document.getElementById('sInactive').textContent = users.length - active;
  document.getElementById('sAdmins').textContent =
    users.filter((u) => u.role !== 'employee').length;
}

// عرض الجدول بعد البحث والتصفية
function renderTable() {
  const term = searchInput.value.trim().toLowerCase();
  const list = users.filter((u) => {
    if (deptFilter.value && u.department !== deptFilter.value) return false;
    if (roleFilter.value && u.role !== roleFilter.value) return false;
    if (activeFilter.value && String(u.is_active) !== activeFilter.value) return false;
    const text = `${u.full_name} ${u.username} ${u.email}`.toLowerCase();
    return !term || text.includes(term);
  });

  if (!list.length) {
    userRows.innerHTML = '<tr><td colspan="7" class="empty">لا يوجد موظفون مطابقون</td></tr>';
    return;
  }

  const canEdit = hasPerm(currentUser, 'employees.edit');

  userRows.innerHTML = list.map((u) => {
    const status = u.is_active
      ? '<span class="badge badge-green">نشط</span>'
      : '<span class="badge badge-gray">معطل</span>';
    const roleColor = u.role === 'admin' ? 'red' : u.role === 'officer' ? 'amber' : 'slate';
    const compliance = u.records
      ? progressBar(percent(u.compliant, u.records))
      : '<span class="muted">لا توجد سياسات</span>';

    // حسابات المدراء لا يعدلها إلا مدير، ولا يعطّل المستخدم نفسه
    const isSelf = u.id === currentUser.id;
    const editable = canEdit && (u.role !== 'admin' || currentUser.role === 'admin');

    let actions = `<button class="icon-btn" data-activity="${u.id}" title="عرض النشاط">${icon('activity', 16)}</button>`;
    if (editable) {
      actions += `<button class="icon-btn" data-edit="${u.id}" title="تعديل">${icon('edit', 16)}</button>`;
      if (!isSelf) {
        actions += `<button class="icon-btn" data-reset="${u.id}" title="تغيير كلمة المرور">${icon('lock', 16)}</button>`;
        actions += `<button class="icon-btn danger" data-toggle="${u.id}" title="${u.is_active ? 'تعطيل الحساب' : 'تفعيل الحساب'}">${icon('power', 16)}</button>`;
        // الحذف لمدير النظام فقط
        if (currentUser.role === 'admin') {
          actions += `<button class="icon-btn danger" data-delete="${u.id}" title="حذف الموظف">${icon('trash', 16)}</button>`;
        }
      }
    }

    return `<tr>
        <td><div class="person${u.is_active ? '' : ' inactive'}">
          <span class="avatar">${escapeHtml(u.full_name.charAt(0))}</span>
          <div>
            <div class="cell-title">${escapeHtml(u.full_name)}${isSelf ? ' <span class="muted">(أنت)</span>' : ''}</div>
            <div class="cell-sub"><span class="ltr">${escapeHtml(u.username)} · ${escapeHtml(u.email)}</span></div>
          </div>
        </div></td>
        <td>${escapeHtml(u.department)}<div class="cell-sub">${escapeHtml(u.job_title || '—')}</div></td>
        <td><span class="badge badge-${roleColor}">${LABELS.role[u.role]}</span></td>
        <td>${status}</td>
        <td>${compliance}</td>
        <td>${u.last_login_at ? formatDateTime(u.last_login_at) : '<span class="muted">لم يسجل دخول</span>'}</td>
        <td><div class="actions">${actions}</div></td>
      </tr>`;
  }).join('');
}

searchInput.addEventListener('input', renderTable);
deptFilter.addEventListener('change', renderTable);

userRows.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.dataset.edit) openEdit(Number(btn.dataset.edit));
  if (btn.dataset.reset) resetPassword(Number(btn.dataset.reset));
  if (btn.dataset.toggle) toggleActive(Number(btn.dataset.toggle));
  if (btn.dataset.delete) deleteUser(Number(btn.dataset.delete));
  if (btn.dataset.activity) openActivity(Number(btn.dataset.activity));
});

// ---------- نموذج الموظف ----------
// ضبط واجهة الصلاحيات حسب الدور ومن يقوم بالتعديل
function updatePermBox() {
  const isAdmin = currentUser.role === 'admin';
  const isSelf = editingUser && editingUser.id === currentUser.id;
  const role = roleSelect.value;
  const note = document.getElementById('permNote');
  const locked = !isAdmin || isSelf || role === 'admin';

  permGrid.classList.toggle('locked', locked);
  permGrid.querySelectorAll('input').forEach((box) => {
    box.disabled = locked;
  });

  if (role === 'admin') {
    note.textContent = 'مدير النظام يملك جميع الصلاحيات تلقائياً.';
  } else if (isSelf) {
    note.textContent = 'لا يمكنك تعديل صلاحياتك بنفسك.';
  } else if (!isAdmin) {
    note.textContent = editingUser
      ? 'تعديل الصلاحيات متاح لمدير النظام فقط.'
      : 'سيحصل الموظف على الصلاحيات الأساسية، ويمكن لمدير النظام تعديلها لاحقاً.';
  } else {
    note.textContent = 'حدد العمليات المسموح بها لهذا المستخدم.';
  }
}

roleSelect.addEventListener('change', updatePermBox);

function setPermissions(list) {
  permGrid.querySelectorAll('input').forEach((box) => {
    box.checked = list.includes(box.value);
  });
}

function openAdd() {
  editingUser = null;
  userForm.reset();
  document.getElementById('userModalTitle').textContent = 'إضافة موظف جديد';
  document.getElementById('userSave').textContent = 'إضافة الموظف';
  document.getElementById('uUsername').disabled = false;
  document.getElementById('passField').classList.remove('hidden');
  roleSelect.value = 'employee';
  roleSelect.disabled = currentUser.role !== 'admin';
  setPermissions(['policies.view', 'incidents.create']);
  updatePermBox();
  openModal('userModal');
}

function openEdit(id) {
  editingUser = users.find((u) => u.id === id);
  if (!editingUser) return;
  userForm.reset();
  document.getElementById('userModalTitle').textContent = 'تعديل بيانات الموظف';
  document.getElementById('userSave').textContent = 'حفظ التعديلات';
  document.getElementById('uName').value = editingUser.full_name;
  document.getElementById('uUsername').value = editingUser.username;
  document.getElementById('uUsername').disabled = true;
  document.getElementById('passField').classList.add('hidden');
  document.getElementById('uEmail').value = editingUser.email;
  document.getElementById('uJob').value = editingUser.job_title || '';
  document.getElementById('uDept').value = editingUser.department;
  roleSelect.value = editingUser.role;
  roleSelect.disabled = currentUser.role !== 'admin' || editingUser.id === currentUser.id;
  setPermissions(editingUser.permissions);
  updatePermBox();
  openModal('userModal');
}

// قراءة النموذج والتحقق منه
function readUserForm() {
  const data = {
    full_name: document.getElementById('uName').value.trim(),
    username: document.getElementById('uUsername').value.trim(),
    email: document.getElementById('uEmail').value.trim(),
    job_title: document.getElementById('uJob').value.trim(),
    department: document.getElementById('uDept').value
  };
  if (data.full_name.length < 3) return { error: 'الاسم الكامل مطلوب (3 أحرف على الأقل)' };
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(data.username)) {
    return { error: 'اسم المستخدم يجب أن يكون بالأحرف الإنجليزية (3 أحرف على الأقل)' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { error: 'البريد الإلكتروني غير صالح' };
  }
  if (!data.department) return { error: 'يرجى اختيار القسم' };

  // كلمة المرور مطلوبة عند إضافة موظف جديد فقط
  if (!editingUser) {
    data.password = document.getElementById('uPass').value;
    const problem = passwordProblem(data.password);
    if (problem) return { error: problem };
  }

  // الدور والصلاحيات يرسلها مدير النظام فقط
  const isSelf = editingUser && editingUser.id === currentUser.id;
  if (currentUser.role === 'admin' && !isSelf) {
    data.role = roleSelect.value;
    data.permissions = [...permGrid.querySelectorAll('input:checked')]
      .map((box) => box.value);
  }
  return { data };
}

userForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { data, error } = readUserForm();
  if (error) return showFormError(userForm, error);

  const btn = document.getElementById('userSave');
  setBusy(btn, true);
  try {
    if (editingUser) {
      delete data.username;
      await api(`/api/users/${editingUser.id}`, { method: 'PUT', body: data });
      toast('تم حفظ بيانات الموظف');
      closeModal('userModal');
    } else {
      const res = await api('/api/users', { method: 'POST', body: data });
      closeModal('userModal');
      toast(`تم إنشاء حساب ${res.username}`);
    }
    loadUsers();
  } catch (err) {
    showFormError(userForm, err.message);
  } finally {
    setBusy(btn, false);
  }
});

// ---------- كلمة المرور يحددها المدير ----------
function passwordProblem(value) {
  if (value.length < 8) return 'كلمة المرور يجب ألا تقل عن 8 أحرف';
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return 'كلمة المرور يجب أن تحتوي على أحرف وأرقام';
  }
  return null;
}

const passForm = document.getElementById('passForm');
let passUserId = null;

function resetPassword(id) {
  const u = users.find((item) => item.id === id);
  passUserId = id;
  passForm.reset();
  passForm.querySelector('.form-error').classList.add('hidden');
  document.getElementById('passTitle').textContent = `كلمة مرور جديدة لـ ${u.full_name}`;
  openModal('passModal');
}

passForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('newPass').value;
  const problem = passwordProblem(password);
  if (problem) return showFormError(passForm, problem);

  const btn = document.getElementById('passSave');
  setBusy(btn, true);
  try {
    await api(`/api/users/${passUserId}`, { method: 'POST', body: { password } });
    closeModal('passModal');
    toast('تم حفظ كلمة المرور الجديدة');
  } catch (err) {
    showFormError(passForm, err.message);
  } finally {
    setBusy(btn, false);
  }
});

// حذف موظف نهائياً
async function deleteUser(id) {
  const u = users.find((item) => item.id === id);
  const ok = await confirmDialog(
    `سيتم حذف حساب «${u.full_name}» نهائياً مع سجلات امتثاله. لا يمكن التراجع عن ذلك.`,
    'حذف'
  );
  if (!ok) return;
  try {
    await api(`/api/users/${id}`, { method: 'DELETE' });
    toast('تم حذف الموظف');
    loadUsers();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// تفعيل أو تعطيل الحساب
async function toggleActive(id) {
  const u = users.find((item) => item.id === id);
  const activate = !u.is_active;
  const message = activate
    ? `هل تريد تفعيل حساب «${u.full_name}»؟`
    : `هل تريد تعطيل حساب «${u.full_name}»؟ لن يتمكن من الدخول وسيتم إنهاء جلساته.`;
  const ok = await confirmDialog(message, activate ? 'تفعيل' : 'تعطيل', !activate);
  if (!ok) return;
  try {
    await api(`/api/users/${id}`, { method: 'PUT', body: { is_active: activate } });
    toast(activate ? 'تم تفعيل الحساب' : 'تم تعطيل الحساب');
    loadUsers();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ---------- نشاط الموظف ----------
async function openActivity(id) {
  const body = document.getElementById('activityBody');
  body.innerHTML = '<p class="loading">جارٍ التحميل...</p>';
  openModal('activityModal');

  try {
    const data = await api(`/api/users/${id}`);
    const u = data.user;
    document.getElementById('activityTitle').textContent = `نشاط ${u.full_name}`;

    const perms = u.role === 'admin'
      ? 'جميع الصلاحيات'
      : `${u.permissions.length} صلاحية`;

    const compliance = data.compliance.length
      ? data.compliance.map((c) => `<li><span>${escapeHtml(c.title)}</span>
          <span>${badge('compliance', c.status)}</span></li>`).join('')
      : '<li><span class="muted">لا توجد سياسات مسندة</span></li>';

    const activity = data.activity.length
      ? data.activity.map((a) => `<li>
          <span><b>${escapeHtml(a.action)}</b> ${escapeHtml(a.details)}</span>
          <span>${formatDateTime(a.created_at)}</span></li>`).join('')
      : '<li><span class="muted">لا يوجد نشاط مسجل</span></li>';

    body.innerHTML = `
      <dl class="detail-list">
        <dt>اسم المستخدم</dt><dd><span class="ltr">${escapeHtml(u.username)}</span></dd>
        <dt>الدور</dt><dd>${LABELS.role[u.role]} (${perms})</dd>
        <dt>القسم</dt><dd>${escapeHtml(u.department)}</dd>
        <dt>تاريخ الإنشاء</dt><dd>${formatDate(u.created_at)}</dd>
        <dt>آخر دخول</dt><dd>${formatDateTime(u.last_login_at)}</dd>
      </dl>
      <h4 class="sub-title">السياسات المسندة</h4>
      <ul class="activity-list">${compliance}</ul>
      <h4 class="sub-title">آخر النشاطات</h4>
      <ul class="activity-list">${activity}</ul>`;
  } catch (err) {
    body.innerHTML = `<p class="empty">${escapeHtml(err.message)}</p>`;
  }
}

// ---------- بدء الصفحة ----------
document.getElementById('addBtn').addEventListener('click', openAdd);

initPage().then((user) => {
  if (!user) return;
  currentUser = user;
  if (hasPerm(user, 'employees.create')) {
    document.getElementById('addBtn').classList.remove('hidden');
    // فتح نموذج الإضافة مباشرة عند القدوم من اختصار لوحة التحكم
    if (wantsNew()) openAdd();
  }
  loadUsers();
});
