// =====================================================
// الصفحة الرئيسية: أرقام مختصرة وآخر النشاطات
// =====================================================

// تعبئة الأرقام
function renderStats(s) {
  document.getElementById('sEmployees').textContent = s.employees;
  document.getElementById('sActive').textContent = s.active_policies;
  document.getElementById('sPercent').textContent = s.compliance_percent + '%';
  document.getElementById('sIncidents').textContent = s.open_incidents;
}

// آخر خمس نشاطات
function renderRecent(rows) {
  const list = document.getElementById('recentList');
  if (!rows.length) {
    list.innerHTML = '<li class="empty">لا توجد نشاطات مسجلة</li>';
    return;
  }
  list.innerHTML = rows.slice(0, 5).map((r) => `<li>
      <span class="feed-text">
        <b>${escapeHtml(r.user_name || 'النظام')}</b> - ${escapeHtml(r.action)}
        <span class="hbar-sub">${escapeHtml(r.details)}</span>
      </span>
      <span class="feed-time">${formatDateTime(r.created_at)}</span>
    </li>`).join('');
}

initPage().then(async (user) => {
  if (!user) return;
  try {
    const data = await api('/api/dashboard');
    renderStats(data.stats);
    renderRecent(data.recent);
  } catch (err) {
    toast(err.message, 'error');
  }
});
