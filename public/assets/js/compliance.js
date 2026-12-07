// =====================================================
// صفحة الامتثال
// - الجزء الأول: سياسات المستخدم والإقرار بها (لكل المستخدمين)
// - الجزء الثاني: متابعة امتثال المنظمة (compliance.view)
// =====================================================

let currentUser = null;
let records = [];      // جميع سجلات الامتثال (للمشرفين)
let editingRecord = null;

const myList = document.getElementById('myList');
const recordRows = document.getElementById('recordRows');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const policyFilter = document.getElementById('policyFilter');
const ackFilter = document.getElementById('ackFilter');
const updateForm = document.getElementById('updateForm');

// مراحل السياسة عند الموظف
// ack: لم يقر بعد، doing: قيد التنفيذ، waiting: نفّذها وينتظر الموافقة، done: معتمدة
const STAGES = {
  ack: ['بانتظار الإقرار', 'gray'],
  doing: ['قيد التنفيذ', 'amber'],
  waiting: ['بانتظار الموافقة', 'slate'],
  done: ['تم التنفيذ', 'green']
};

function stageOf(r) {
  if (r.status === 'compliant') return 'done';
  if (!r.acknowledged_at) return 'ack';
  if (r.implemented_at) return 'waiting';
  return 'doing';
}

function stageBadge(r) {
  const [label, color] = STAGES[stageOf(r)];
  return `<span class="badge badge-${color}">${label}</span>`;
}

chipFilter(statusFilter, [['', 'كل الحالات'], ...optionsFrom(LABELS.compliance)], renderRecords);
chipFilter(ackFilter, [['', 'كل المراحل'], ...Object.entries(STAGES).map(([k, v]) => [k, v[0]])], renderRecords);
fillSelect(document.getElementById('uStatus'), optionsFrom(LABELS.compliance));

// ---------- سياساتي ----------
async function loadMine() {
  try {
    const data = await api('/api/compliance?scope=mine');
    renderMine(data.records);
  } catch (err) {
    myList.innerHTML = `<p class="empty">${escapeHtml(err.message)}</p>`;
  }
}

function renderMine(list) {
  const pending = list.filter((r) => ['ack', 'doing'].includes(stageOf(r))).length;
  const badgeEl = document.getElementById('myPendingBadge');
  badgeEl.textContent = `${pending} تحتاج إجراء`;
  badgeEl.classList.toggle('hidden', pending === 0);

  if (!list.length) {
    myList.innerHTML = '<p class="empty">لا توجد سياسات مسندة إليك حالياً</p>';
    // المدير ومسؤول الأمن لا يحتاجان هذا القسم إذا كان فارغاً
    if (hasPerm(currentUser, 'compliance.view')) {
      document.getElementById('mySection').classList.add('hidden');
    }
    return;
  }

  myList.innerHTML = list.map((r) => {
    const stage = stageOf(r);
    // الزر أو النص المناسب لكل مرحلة
    const action = {
      ack: `<button type="button" class="btn btn-primary btn-sm" data-ack="${r.id}">
             أقر بأنني قرأت السياسة</button>`,
      doing: `<button type="button" class="btn btn-primary btn-sm" data-done="${r.id}">
             تم التنفيذ</button>`,
      waiting: '<span class="ack-wait">أرسلت التنفيذ، بانتظار موافقة المسؤول</span>',
      done: `<span class="ack-done">${icon('tick', 16)} معتمدة من المسؤول</span>`
    }[stage];
    const mark = { ack: ['hourglass', 'amber'], doing: ['loop', 'amber'],
      waiting: ['hourglass', ''], done: ['done', 'green'] }[stage];
    const note = r.notes && r.status === 'non_compliant'
      ? `<p class="my-note">ملاحظة المسؤول: ${escapeHtml(r.notes)}</p>` : '';

    return `<div class="my-item${['ack', 'doing'].includes(stage) ? ' pending' : ''}">
        <div class="my-item-head">
          <span class="item-mark ${mark[1]}">${icon(mark[0], 22)}</span>
          <div>
            <h3>${escapeHtml(r.title)}</h3>
            <div class="my-item-meta">${escapeHtml(r.category)} · الإصدار v${r.version}
              · أُسندت في ${formatDate(r.created_at)}</div>
          </div>
          ${stageBadge(r)}
          <div class="my-item-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-read="${r.id}">
              قراءة السياسة</button>
            ${action}
          </div>
        </div>
        ${note}
        <div class="my-text hidden" id="text-${r.id}">${escapeHtml(r.description)}</div>
      </div>`;
  }).join('');
}

// قراءة السياسة والإقرار بها
myList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  if (btn.dataset.read) {
    const box = document.getElementById('text-' + btn.dataset.read);
    const open = box.classList.toggle('hidden') === false;
    btn.textContent = open ? 'إخفاء النص' : 'قراءة السياسة';
  }

  if (btn.dataset.done) {
    const ok = await confirmDialog(
      'هل نفّذت ما تطلبه هذه السياسة؟ سيتم إرسالها للمسؤول للموافقة.',
      'تم التنفيذ',
      false
    );
    if (!ok) return;
    try {
      await api('/api/compliance', {
        method: 'POST',
        body: { record_id: Number(btn.dataset.done), action: 'implement' }
      });
      toast('تم إرسال التنفيذ للمسؤول');
      loadMine();
      if (hasPerm(currentUser, 'compliance.view')) loadRecords();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  if (btn.dataset.ack) {
    const ok = await confirmDialog(
      'أقر بأنني اطلعت على هذه السياسة وفهمت ما ورد فيها وألتزم بتطبيقها.',
      'تأكيد الإقرار',
      false
    );
    if (!ok) return;
    try {
      await api('/api/compliance', {
        method: 'POST',
        body: { record_id: Number(btn.dataset.ack) }
      });
      toast('تم الإقرار، السياسة الآن قيد التنفيذ');
      loadMine();
      if (hasPerm(currentUser, 'compliance.view')) loadRecords();
    } catch (err) {
      toast(err.message, 'error');
    }
  }
});

// ---------- امتثال المنظمة ----------
async function loadRecords() {
  try {
    const data = await api('/api/compliance');
    records = data.records;
    fillPolicyFilter();
    renderStats();
    renderRecords();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// تعبئة قائمة السياسات في التصفية مع الحفاظ على الاختيار
function fillPolicyFilter() {
  const selected = policyFilter.value;
  const titles = [...new Set(records.map((r) => r.policy_title))].sort();
  fillSelect(policyFilter, optionsList(titles), 'كل السياسات');
  policyFilter.value = selected;
}

// حساب إحصائيات الموظفين
function renderStats() {
  const byUser = {};
  for (const r of records) {
    if (!byUser[r.user_id]) byUser[r.user_id] = [];
    byUser[r.user_id].push(r.status);
  }
  const users = Object.values(byUser);
  const allOk = users.filter((s) => s.every((x) => x === 'compliant')).length;
  const withBad = users.filter((s) => s.includes('non_compliant')).length;
  const okCount = records.filter((r) => r.status === 'compliant').length;
  const pct = percent(okCount, records.length);

  document.getElementById('sCompliant').textContent = allOk;
  document.getElementById('sNonCompliant').textContent = withBad;
  document.getElementById('sPending').textContent =
    records.filter((r) => !r.acknowledged_at).length;
  document.getElementById('sPercent').textContent = pct + '%';
  document.getElementById('sPercentNote').textContent =
    `${okCount} سجل ملتزم من أصل ${records.length}`;
}

// جدول السجلات بعد التصفية
function renderRecords() {
  const term = searchInput.value.trim();
  const status = statusFilter.value;
  const policy = policyFilter.value;
  const ack = ackFilter.value;
  const canUpdate = hasPerm(currentUser, 'compliance.update');

  const list = records.filter((r) => {
    if (status && r.status !== status) return false;
    if (policy && r.policy_title !== policy) return false;
    if (ack && stageOf(r) !== ack) return false;
    if (term && !(r.full_name + ' ' + r.department).includes(term)) return false;
    return true;
  });

  if (!list.length) {
    recordRows.innerHTML = '<tr><td colspan="7" class="empty">لا توجد سجلات مطابقة</td></tr>';
    return;
  }

  recordRows.innerHTML = list.map((r) => `<tr>
      <td>
        <div class="cell-title">${escapeHtml(r.full_name)}</div>
        <div class="cell-sub">${escapeHtml(r.department)}</div>
      </td>
      <td>${escapeHtml(r.policy_title)}</td>
      <td>${badge('compliance', r.status)}</td>
      <td>${stageBadge(r)}</td>
      <td>${r.reviewed_at ? formatDate(r.reviewed_at) : '—'}
        <div class="cell-sub">${escapeHtml(r.reviewed_by_name || '')}</div></td>
      <td class="notes-cell">${escapeHtml(r.notes || '—')}</td>
      <td>${!canUpdate ? '<span class="muted">عرض فقط</span>'
        : stageOf(r) === 'waiting'
          ? `<div class="actions">
              <button class="btn btn-primary btn-sm" data-approve="${r.id}">موافق</button>
              <button class="btn btn-secondary btn-sm" data-reject="${r.id}">رفض</button></div>`
          : `<button class="btn btn-secondary btn-sm" data-update="${r.id}">تحديث</button>`}</td>
    </tr>`).join('');
}

searchInput.addEventListener('input', renderRecords);
policyFilter.addEventListener('change', renderRecords);

// ---------- تحديث سجل امتثال ----------
recordRows.addEventListener('click', async (e) => {
  const approveBtn = e.target.closest('[data-approve]');
  if (approveBtn) {
    const r = records.find((x) => x.id === Number(approveBtn.dataset.approve));
    const ok = await confirmDialog(
      `الموافقة على تنفيذ «${r.full_name}» لسياسة «${r.policy_title}»؟ سيُحسب ملتزماً بها.`,
      'موافق',
      false
    );
    if (!ok) return;
    try {
      await api(`/api/compliance/${r.id}`, { method: 'PUT', body: { decision: 'approve' } });
      toast('تمت الموافقة وتحديث الامتثال');
      loadRecords();
    } catch (err) {
      toast(err.message, 'error');
    }
    return;
  }

  const rejectBtn = e.target.closest('[data-reject]');
  if (rejectBtn) {
    editingRecord = records.find((x) => x.id === Number(rejectBtn.dataset.reject));
    rejectForm.reset();
    rejectForm.querySelector('.form-error').classList.add('hidden');
    document.getElementById('rejectWho').textContent =
      `${editingRecord.full_name} - ${editingRecord.policy_title}`;
    openModal('rejectModal');
    return;
  }

  const btn = e.target.closest('[data-update]');
  if (!btn) return;
  editingRecord = records.find((r) => r.id === Number(btn.dataset.update));
  if (!editingRecord) return;

  document.getElementById('uEmployee').textContent = editingRecord.full_name;
  document.getElementById('uPolicy').textContent = editingRecord.policy_title;
  document.getElementById('uAck').textContent = editingRecord.acknowledged_at
    ? formatDate(editingRecord.acknowledged_at) : 'لم يقر بعد';
  document.getElementById('uStatus').value = editingRecord.status;
  document.getElementById('uNotes').value = editingRecord.notes || '';
  openModal('updateModal');
});

updateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('updateSave');
  setBusy(btn, true);
  try {
    await api(`/api/compliance/${editingRecord.id}`, {
      method: 'PUT',
      body: {
        status: document.getElementById('uStatus').value,
        notes: document.getElementById('uNotes').value.trim()
      }
    });
    toast('تم تحديث حالة الامتثال');
    closeModal('updateModal');
    loadRecords();
  } catch (err) {
    showFormError(updateForm, err.message);
  } finally {
    setBusy(btn, false);
  }
});

// رفض التنفيذ مع ذكر السبب: يعود للموظف كـ "قيد التنفيذ"
const rejectForm = document.getElementById('rejectForm');
rejectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const notes = document.getElementById('rejectNotes').value.trim();
  if (!notes) return showFormError(rejectForm, 'اكتب سبب الرفض ليعرفه الموظف');
  const btn = document.getElementById('rejectSave');
  setBusy(btn, true);
  try {
    await api(`/api/compliance/${editingRecord.id}`, {
      method: 'PUT',
      body: { decision: 'reject', notes }
    });
    toast('تم رفض التنفيذ وإعادته للموظف');
    closeModal('rejectModal');
    loadRecords();
  } catch (err) {
    showFormError(rejectForm, err.message);
  } finally {
    setBusy(btn, false);
  }
});

// ---------- بدء الصفحة ----------
initPage().then((user) => {
  if (!user) return;
  currentUser = user;
  loadMine();

  if (hasPerm(user, 'compliance.view')) {
    document.getElementById('orgSection').classList.remove('hidden');
    loadRecords();
  }
});
