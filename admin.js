document.addEventListener('DOMContentLoaded', async () => {
  // Enforce authentication & staff RBAC before rendering anything
  let currentAdmin = null;
  try {
    const me = await ApiClient.me();
    if (!me || !me.user || me.user.role !== 'admin') {
      window.location.href = 'index.html';
      return;
    }
    currentAdmin = me.user;
  } catch {
    window.location.href = 'index.html';
    return;
  }

  // Elements
  const ticketsTableBody = document.getElementById('ticketsTableBody');
  const ticketsPaginationBar = document.getElementById('ticketsPaginationBar');
  const membersTableBody = document.getElementById('membersTableBody');
  const ticketSearch = document.getElementById('ticketSearch');
  const memberSearch = document.getElementById('memberSearch');
  const membersCountBadge = document.getElementById('membersCountBadge');
  const statusFilter = document.getElementById('statusFilter');
  const priorityFilter = document.getElementById('priorityFilter');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const tabTicketCount = document.getElementById('tabTicketCount');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');
  const brandTitle = document.getElementById('brandTitle');

  // Notification Elements
  const adminNotifBtn = document.getElementById('adminNotifBtn');
  const adminNotifBadge = document.getElementById('adminNotifBadge');
  const adminNotifDropdown = document.getElementById('adminNotifDropdown');
  const adminNotifList = document.getElementById('adminNotifList');
  const adminMarkReadBtn = document.getElementById('adminMarkReadBtn');

  // Add Member Modal Elements
  const openAddMemberBtn = document.getElementById('openAddMemberBtn');
  const addMemberModal = document.getElementById('addMemberModal');
  const closeAddMemberBtn = document.getElementById('closeAddMemberBtn');
  const cancelAddMemberBtn = document.getElementById('cancelAddMemberBtn');
  const addMemberForm = document.getElementById('addMemberForm');

  // Stat Card Elements
  const pendingCountEl = document.getElementById('pendingTicketsCount');
  const processTasksCountEl = document.getElementById('processTasksCount');
  const myAssignedTicketsCountEl = document.getElementById('myAssignedTicketsCount');
  const resolvedCountEl = document.getElementById('resolvedTicketsCount');
  const closedCountEl = document.getElementById('closedTicketsCount');
  const avgRatingEl = document.getElementById('avgRating');
  const reviewCountNotice = document.getElementById('reviewCountNotice');

  // Stat Cards (clickable shortcuts)
  const cardPending = document.getElementById('cardPending');
  const cardProcess = document.getElementById('cardProcess');
  const cardMyTickets = document.getElementById('cardMyTickets');
  const cardResolved = document.getElementById('cardResolved');
  const cardClosed = document.getElementById('cardClosed');
  const adminsTableBody = document.getElementById('adminsTableBody');

  // Modal Elements
  const ticketModal = document.getElementById('ticketModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  const modalSaveBtn = document.getElementById('modalSaveBtn');
  const modalDeleteBtn = document.getElementById('modalDeleteBtn');
  const modalPrintBtn = document.getElementById('modalPrintBtn');
  const modalTicketTitle = document.getElementById('modalTicketTitle');
  const modalTicketId = document.getElementById('modalTicketId');
  const modalTicketRequester = document.getElementById('modalTicketRequester');
  const modalTicketDesc = document.getElementById('modalTicketDesc');
  const modalStatusSelect = document.getElementById('modalStatusSelect');
  const modalAssignSelect = document.getElementById('modalAssignSelect');
  const modalAdminNote = document.getElementById('modalAdminNote');
  const modalResolutionSummary = document.getElementById('modalResolutionSummary');
  const modalInstantCloseBtn = document.getElementById('modalInstantCloseBtn');
  const modalFieldInfoGroup = document.getElementById('modalFieldInfoGroup');
  const modalTicketFieldInfo = document.getElementById('modalTicketFieldInfo');
  const modalTicketPriority = document.getElementById('modalTicketPriority');
  const modalAttachmentBox = document.getElementById('modalAttachmentBox');
  const modalAttachmentImg = document.getElementById('modalAttachmentImg');
  const modalCommentsThread = document.getElementById('modalCommentsThread');
  const modalReplyInput = document.getElementById('modalReplyInput');
  const modalSendReplyBtn = document.getElementById('modalSendReplyBtn');
  const modalFeedbackSection = document.getElementById('modalFeedbackSection');
  const modalFeedbackRating = document.getElementById('modalFeedbackRating');
  const modalFeedbackComment = document.getElementById('modalFeedbackComment');
  const modalTimerNotice = document.getElementById('modalTimerNotice');
  const modalCountdownText = document.getElementById('modalCountdownText');
  const modalAuditTimeline = document.getElementById('modalAuditTimeline');
  const modalTagsContainer = document.getElementById('modalTagsContainer');
  const cannedSelect = document.getElementById('cannedSelect');
  const replyModePublic = document.getElementById('replyModePublic');
  const replyModePrivate = document.getElementById('replyModePrivate');
  let replyMode = 'public';

  // Settings Elements
  const settingsForm = document.getElementById('settingsForm');
  const settingSystemName = document.getElementById('settingSystemName');
  const settingSupportEmail = document.getElementById('settingSupportEmail');
  const settingAutoAssign = document.getElementById('settingAutoAssign');
  const settingRoutingStrategy = document.getElementById('settingRoutingStrategy');
  const settingNotifications = document.getElementById('settingNotifications');
  const settingSound = document.getElementById('settingSound');
  const settingAutoEscalate = document.getElementById('settingAutoEscalate');
  const settingAllowReg = document.getElementById('settingAllowReg');
  const settingSlaHigh = document.getElementById('settingSlaHigh');
  const settingSlaMed = document.getElementById('settingSlaMed');
  const settingSlaLow = document.getElementById('settingSlaLow');
  const saveSlaBtn = document.getElementById('saveSlaBtn');
  const exportBackupBtn = document.getElementById('exportBackupBtn');

  const statsPeriodSelect = document.getElementById('statsPeriodSelect');
  const periodSummaryBadge = document.getElementById('periodSummaryBadge');

  // Quick Log Call Ticket Modal Elements
  const openLogCallBtn = document.getElementById('openLogCallBtn');
  const logCallModal = document.getElementById('logCallModal');
  const closeLogCallBtn = document.getElementById('closeLogCallBtn');
  const cancelLogCallBtn = document.getElementById('cancelLogCallBtn');
  const logCallForm = document.getElementById('logCallForm');
  const callMemberSelect = document.getElementById('callMemberSelect');
  const callPhoneInput = document.getElementById('callPhoneInput');

  // Admin Profile Badges
  const adminUserAvatar = document.getElementById('adminUserAvatar');
  const adminUserName = document.getElementById('adminUserName');
  const adminUserRole = document.getElementById('adminUserRole');

  if (adminUserName) adminUserName.textContent = currentAdmin.name;
  if (adminUserRole) adminUserRole.textContent = currentAdmin.title;
  if (adminUserAvatar) {
    adminUserAvatar.textContent = currentAdmin.avatar || 'AD';
    adminUserAvatar.style.backgroundColor = currentAdmin.bg || '#fee2e2';
    adminUserAvatar.style.color = currentAdmin.color || '#991b1b';
  }

  let activeTicketId = null;
  let activeTicketCache = null;
  let categoryChartInstance = null;
  let technicianChartInstance = null;
  let currentPage = 1;
  const PAGE_LIMIT = 15;
  let filterAssignedToMe = false;
  let cachedAdmins = [];
  let cachedMembers = [];
  let cachedStats = null;

  DataStore.applyTheme();
  DataStore.applySoundButtonState('soundToggleBtn');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', async () => {
      DataStore.toggleTheme();
      const stats = await ApiClient.getStats().catch(() => null);
      if (stats) renderCharts(stats);
    });
  }

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      const enabled = DataStore.toggleSound();
      DataStore.applySoundButtonState('soundToggleBtn');
      showToast(enabled ? '🔊 Audio chime alerts enabled' : '🔇 Audio chime alerts muted');
    });
  }

  await initCannedResponses();
  await initSettings();
  await renderDashboard();
  await renderNotifications();
  initNotifications();

  // Real-time SSE updates across users/devices
  const sse = ApiClient.subscribeEvents(async () => {
    await renderDashboard();
    await renderNotifications();
    if (activeTicketId) {
      await refreshActiveModal();
    }
  });

  window.addEventListener('beforeunload', () => {
    if (sse) sse.close();
  });

  // Periodic fallback refresh for countdown timers
  setInterval(async () => {
    await renderDashboard();
    await renderNotifications();
  }, 30000);

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function switchTab(tabId) {
    tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    tabPanes.forEach(p => p.classList.toggle('active', p.id === tabId));
  }

  // Stat Card Click Filters
  if (cardPending) {
    cardPending.addEventListener('click', () => {
      switchTab('ticketsTab');
      filterAssignedToMe = false;
      statusFilter.value = 'Pending';
      currentPage = 1;
      loadAndRenderTickets();
    });
  }

  if (cardProcess) {
    cardProcess.addEventListener('click', () => {
      switchTab('ticketsTab');
      filterAssignedToMe = false;
      statusFilter.value = 'In Progress';
      currentPage = 1;
      loadAndRenderTickets();
    });
  }

  if (cardMyTickets) {
    cardMyTickets.addEventListener('click', () => {
      switchTab('ticketsTab');
      filterAssignedToMe = true;
      ticketSearch.value = '';
      statusFilter.value = 'ALL';
      priorityFilter.value = 'ALL';
      currentPage = 1;
      loadAndRenderTickets();
      showToast(`Showing active tickets assigned to ${currentAdmin.name}`);
    });
  }

  if (cardResolved) {
    cardResolved.addEventListener('click', () => {
      switchTab('ticketsTab');
      filterAssignedToMe = false;
      statusFilter.value = 'Resolved';
      currentPage = 1;
      loadAndRenderTickets();
    });
  }

  if (cardClosed) {
    cardClosed.addEventListener('click', () => {
      switchTab('ticketsTab');
      filterAssignedToMe = false;
      statusFilter.value = 'Closed';
      currentPage = 1;
      loadAndRenderTickets();
    });
  }

  // Filter & Search events
  let searchTimer = null;
  ticketSearch.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      currentPage = 1;
      loadAndRenderTickets();
    }, 200);
  });

  if (memberSearch) memberSearch.addEventListener('input', renderMembers);

  statusFilter.addEventListener('change', () => {
    filterAssignedToMe = false;
    currentPage = 1;
    loadAndRenderTickets();
  });

  priorityFilter.addEventListener('change', () => {
    currentPage = 1;
    loadAndRenderTickets();
  });

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      ticketSearch.value = '';
      statusFilter.value = 'ALL';
      priorityFilter.value = 'ALL';
      filterAssignedToMe = false;
      currentPage = 1;
      loadAndRenderTickets();
    });
  }

  function initNotifications() {
    if (!adminNotifBtn || !adminNotifDropdown) return;
    adminNotifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      adminNotifDropdown.classList.toggle('show');
    });
    document.addEventListener('click', (e) => {
      if (!adminNotifDropdown.contains(e.target) && e.target !== adminNotifBtn) {
        adminNotifDropdown.classList.remove('show');
      }
    });
    if (adminMarkReadBtn) {
      adminMarkReadBtn.addEventListener('click', async () => {
        await ApiClient.markNotificationsRead();
        await renderNotifications();
        showToast('All notifications marked as read.');
      });
    }
  }

  async function renderNotifications() {
    if (!adminNotifList || !adminNotifBadge) return;
    try {
      const { items: notifs } = await ApiClient.getNotifications();
      const unreadCount = notifs.filter(n => !n.read).length;

      if (unreadCount > 0) {
        adminNotifBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        adminNotifBadge.style.display = 'flex';
      } else {
        adminNotifBadge.style.display = 'none';
      }

      if (!notifs.length) {
        adminNotifList.innerHTML = '<div class="notif-empty">🔔 No system notifications yet.</div>';
        return;
      }

      adminNotifList.innerHTML = notifs.map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}" data-ticket-id="${escapeHtml(n.ticketId || '')}">
          <div class="notif-item-title">${escapeHtml(n.title)}</div>
          <div class="notif-item-msg">${escapeHtml(n.message)}</div>
          <div class="notif-item-time">🕒 ${escapeHtml(n.time)}</div>
        </div>
      `).join('');

      adminNotifList.querySelectorAll('.notif-item').forEach(el => {
        el.addEventListener('click', async () => {
          const notifId = el.dataset.notifId;
          const ticketId = el.dataset.ticketId;
          await ApiClient.markNotificationsRead(notifId);
          await renderNotifications();
          if (adminNotifDropdown) adminNotifDropdown.classList.remove('show');
          if (ticketId) {
            switchTab('ticketsTab');
            window.openTicketModal(ticketId);
          }
        });
      });
    } catch {
      // ignore transient network errors
    }
  }

  // Add Member Modal
  if (openAddMemberBtn && addMemberModal) {
    openAddMemberBtn.addEventListener('click', () => addMemberModal.classList.add('active'));

    const closeAddMember = () => {
      addMemberModal.classList.remove('active');
      addMemberForm.reset();
    };

    closeAddMemberBtn.addEventListener('click', closeAddMember);
    cancelAddMemberBtn.addEventListener('click', closeAddMember);

    addMemberForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await ApiClient.createMember({
          name: document.getElementById('newMemberName').value.trim(),
          email: document.getElementById('newMemberEmail').value.trim(),
          department: document.getElementById('newMemberDepartment').value.trim(),
          role: document.getElementById('newMemberRole').value,
          password: document.getElementById('newMemberPassword').value
        });
        closeAddMember();
        await loadUsers();
        showToast(`Member ${res.member.name} added successfully!`);
      } catch (err) {
        showToast(err.message || 'Could not add member.');
      }
    });
  }

  refreshBtn.addEventListener('click', async () => {
    await renderDashboard();
    await renderNotifications();
    showToast('Dashboard data refreshed');
  });

  logoutBtn.addEventListener('click', async () => {
    await ApiClient.logout().catch(() => {});
    window.location.href = 'index.html';
  });

  async function initSettings() {
    try {
      const { settings } = await ApiClient.getSettings();
      if (brandTitle) brandTitle.textContent = settings.systemName || 'Support Desk';
      settingSystemName.value = settings.systemName;
      settingSupportEmail.value = settings.supportEmail;
      settingAutoAssign.checked = settings.autoAssign;
      if (settingRoutingStrategy) settingRoutingStrategy.value = settings.routingStrategy;
      settingNotifications.checked = settings.emailNotifications;
      if (settingSound) settingSound.checked = settings.soundEnabled !== false;
      if (settingAutoEscalate) settingAutoEscalate.checked = settings.autoEscalate !== false;
      settingAllowReg.checked = settings.allowMemberRegistration;
      settingSlaHigh.value = settings.slaHoursHigh || 4;
      settingSlaMed.value = settings.slaHoursMedium || 24;
      settingSlaLow.value = settings.slaHoursLow || 48;
    } catch {
      // handled on auth guard
    }
  }

  async function saveAllSettings(message) {
    try {
      const { settings } = await ApiClient.updateSettings({
        systemName: settingSystemName.value.trim(),
        supportEmail: settingSupportEmail.value.trim(),
        autoAssign: settingAutoAssign.checked,
        routingStrategy: settingRoutingStrategy ? settingRoutingStrategy.value : 'least-workload',
        emailNotifications: settingNotifications.checked,
        soundEnabled: settingSound ? settingSound.checked : true,
        autoEscalate: settingAutoEscalate ? settingAutoEscalate.checked : true,
        allowMemberRegistration: settingAllowReg.checked,
        slaHoursHigh: Math.max(1, Number(settingSlaHigh.value) || 4),
        slaHoursMedium: Math.max(1, Number(settingSlaMed.value) || 24),
        slaHoursLow: Math.max(1, Number(settingSlaLow.value) || 48)
      });
      if (settingSound) {
        DataStore.setSoundEnabled(settings.soundEnabled);
        DataStore.applySoundButtonState('soundToggleBtn');
      }
      if (brandTitle) brandTitle.textContent = settings.systemName;
      await loadAndRenderTickets();
      showToast(message || 'System settings updated successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to save settings.');
    }
  }

  async function initCannedResponses() {
    if (!cannedSelect) return;
    try {
      const { items } = await ApiClient.getCannedResponses();
      cannedSelect.innerHTML = '<option value="">⚡ Insert Quick Canned Response...</option>' +
        items.map(c => `<option value="${escapeHtml(c.text)}">${escapeHtml(c.title)}</option>`).join('');
    } catch {
      // ignore
    }
  }

  if (cannedSelect) {
    cannedSelect.addEventListener('change', () => {
      if (cannedSelect.value && modalReplyInput) {
        modalReplyInput.value = cannedSelect.value;
        cannedSelect.selectedIndex = 0;
        modalReplyInput.focus();
      }
    });
  }

  if (replyModePublic && replyModePrivate) {
    replyModePublic.addEventListener('click', () => {
      replyMode = 'public';
      replyModePublic.classList.add('active');
      replyModePrivate.classList.remove('active');
      if (modalReplyInput) modalReplyInput.placeholder = 'Write a reply to the member...';
    });
    replyModePrivate.addEventListener('click', () => {
      replyMode = 'private';
      replyModePrivate.classList.add('active');
      replyModePublic.classList.remove('active');
      if (modalReplyInput) modalReplyInput.placeholder = 'Write a private internal note (visible only to admins/technicians)...';
    });
  }

  if (exportBackupBtn) {
    exportBackupBtn.addEventListener('click', async () => {
      try {
        const data = await ApiClient.exportBackup();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `support-desk-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Database backup downloaded successfully!');
      } catch (err) {
        showToast(err.message || 'Backup export failed.');
      }
    });
  }

  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveAllSettings('System settings updated successfully!');
  });

  if (saveSlaBtn) {
    saveSlaBtn.addEventListener('click', () => saveAllSettings('SLA targets saved and applied!'));
  }

  async function renderDashboard() {
    const period = statsPeriodSelect ? statsPeriodSelect.value : 'all';
    const [stats] = await Promise.all([
      ApiClient.getStats(period).catch(() => null),
      loadAndRenderTickets(),
      loadUsers()
    ]);
    if (stats) {
      cachedStats = stats;
      renderStats(stats);
      renderCharts(stats);
      renderAdmins();
    }
  }

  if (statsPeriodSelect) {
    statsPeriodSelect.addEventListener('change', async () => {
      const period = statsPeriodSelect.value;
      const stats = await ApiClient.getStats(period).catch(() => null);
      if (stats) {
        cachedStats = stats;
        renderStats(stats);
        renderCharts(stats);
      }
    });
  }

  function renderStats(stats) {
    if (pendingCountEl) pendingCountEl.textContent = stats.pending;
    if (processTasksCountEl) processTasksCountEl.textContent = stats.inProgress;
    if (myAssignedTicketsCountEl) myAssignedTicketsCountEl.textContent = stats.assignedToMe;
    if (resolvedCountEl) resolvedCountEl.textContent = stats.resolved;
    if (closedCountEl) closedCountEl.textContent = stats.closed;
    if (tabTicketCount) tabTicketCount.textContent = stats.total;
    if (periodSummaryBadge) {
      const labels = { all: 'All Time', today: 'Today', week: 'Last 7 Days', month: 'Last 30 Days' };
      const label = labels[stats.period || 'all'] || 'All Time';
      const avgPart = stats.avgResolutionLabel && stats.avgResolutionLabel !== '—' ? ` • Avg Time: ${stats.avgResolutionLabel}` : '';
      periodSummaryBadge.textContent = `${label}: ${stats.periodCreated ?? stats.total} created • ${stats.periodResolved ?? (stats.resolved + stats.closed)} finished${avgPart}`;
    }
    if (avgRatingEl) {
      avgRatingEl.textContent = stats.reviewCount > 0 ? `${stats.avgRating.toFixed(1)} ★` : 'No ratings yet';
    }
    if (reviewCountNotice) {
      reviewCountNotice.textContent = `(${stats.reviewCount} verified review${stats.reviewCount === 1 ? '' : 's'})`;
    }
  }

  function renderCharts(stats) {
    if (typeof Chart === 'undefined' || !stats) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    const categoryCanvas = document.getElementById('categoryChart');
    if (categoryCanvas) {
      if (categoryChartInstance) categoryChartInstance.destroy();
      const catLabels = (stats.byCategory || []).map(c => c.category);
      const catData = (stats.byCategory || []).map(c => c.count);
      categoryChartInstance = new Chart(categoryCanvas, {
        type: 'doughnut',
        data: {
          labels: catLabels,
          datasets: [{
            data: catData,
            backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#64748b'],
            borderWidth: 2,
            borderColor: isDark ? '#1e293b' : '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12, font: { size: 11, family: 'Inter' } } }
          },
          cutout: '62%'
        }
      });
    }

    const techCanvas = document.getElementById('technicianChart');
    if (techCanvas) {
      if (technicianChartInstance) technicianChartInstance.destroy();
      const techLabels = (stats.techWorkload || []).map(t => t.name.split(' ')[0]);
      const techActive = (stats.techWorkload || []).map(t => t.active);
      const techResolved = (stats.techWorkload || []).map(t => t.resolved);
      technicianChartInstance = new Chart(techCanvas, {
        type: 'bar',
        data: {
          labels: techLabels,
          datasets: [
            { label: 'Active / In Progress', data: techActive, backgroundColor: '#3b82f6', borderRadius: 4 },
            { label: 'Resolved / Closed', data: techResolved, backgroundColor: '#10b981', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12, font: { size: 11, family: 'Inter' } } }
          },
          scales: {
            x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
            y: { ticks: { color: textColor, precision: 0, font: { size: 11 } }, grid: { color: gridColor } }
          }
        }
      });
    }
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const qs = new URLSearchParams({
        status: statusFilter.value,
        priority: priorityFilter.value,
        search: ticketSearch.value.trim()
      });
      window.location.href = `/api/tickets/export/csv?${qs.toString()}`;
      showToast('Downloading CSV report...');
    });
  }

  async function loadAndRenderTickets() {
    try {
      const data = await ApiClient.getTickets({
        status: statusFilter.value,
        priority: priorityFilter.value,
        search: ticketSearch.value.trim(),
        assignedToMe: filterAssignedToMe ? 'true' : '',
        page: currentPage,
        limit: PAGE_LIMIT
      });
      renderTickets(data.items || [], data.pagination);
    } catch (err) {
      if (err.status === 401) window.location.href = 'index.html';
    }
  }

  function renderTickets(tickets, pagination) {
    if (!tickets.length) {
      ticketsTableBody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:30px; color:#64748b;">No matching tickets found.</td></tr>';
      renderPagination(pagination);
      return;
    }

    ticketsTableBody.innerHTML = tickets.map(ticket => {
      const statusClass = getStatusClass(ticket.status);
      const priorityClass = `priority-${ticket.priority.toLowerCase()}`;
      const statusLabel = ticket.status === 'In Progress' ? 'In Process' : ticket.status;

      let feedbackHtml = '<span style="color:#94a3b8; font-size:12px;">None yet</span>';
      if (ticket.feedback) {
        feedbackHtml = `
          <div>
            <span class="stars">${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)}</span>
            <div style="font-size:11px; color:#475569;" title="${escapeHtml(ticket.feedback.comment)}">
              "${escapeHtml(ticket.feedback.comment.substring(0, 20))}${ticket.feedback.comment.length > 20 ? '...' : ''}"
            </div>
          </div>
        `;
      }

      let statusHtml = `<span class="badge ${statusClass}">${statusLabel}</span>`;
      if (ticket.status === 'Resolved') {
        statusHtml += `
          <div style="font-size:11px; color:#059669; font-weight:600; margin-top:4px;">
            ⏳ ${escapeHtml(ticket.remainingAutoClose || 'Within 48h')}
          </div>
        `;
      } else if (ticket.slaStatus) {
        statusHtml += `<div><span class="sla-badge ${ticket.slaStatus.isOverdue ? 'overdue' : 'ontrack'}">${ticket.slaStatus.isOverdue ? '⚠️ ' : ''}${escapeHtml(ticket.slaStatus.label)}</span></div>`;
      }

      const commentCount = Array.isArray(ticket.comments) ? ticket.comments.length : 0;
      const metaBadges = [
        ticket.attachment ? '📎 Image' : '',
        commentCount ? `💬 ${commentCount}` : ''
      ].filter(Boolean).join(' &bull; ');

      const tagsHtml = (Array.isArray(ticket.tags) ? ticket.tags : []).map(t => `<span class="ticket-tag-pill">${escapeHtml(t)}</span>`).join(' ');
      const fieldMeta = [
        ticket.location ? `📍 ${escapeHtml(ticket.location)}` : '',
        ticket.assetTag ? `💻 ${escapeHtml(ticket.assetTag)}` : ''
      ].filter(Boolean).join(' &bull; ');

      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:4px;">
              <strong style="color:var(--primary);">${escapeHtml(ticket.id)}</strong>
              <button type="button" class="copy-id-btn" data-copy-id="${escapeHtml(ticket.id)}" title="Copy Ticket ID">📋</button>
            </div>
          </td>
          <td>
            <div style="font-weight:600;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)} &bull; ${escapeHtml(ticket.description.substring(0, 48))}...${metaBadges ? ` &bull; <span style="color:var(--primary); font-weight:600;">${metaBadges}</span>` : ''}</div>
            ${fieldMeta ? `<div style="font-size:11.5px; color:#0f766e; margin-top:2px; font-weight:500;">${fieldMeta}</div>` : ''}
            ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
          </td>
          <td>
            <div style="font-weight:500;">${escapeHtml(ticket.memberName || 'Member')}</div>
            <div style="font-size:11px; color:#64748b;">${escapeHtml(ticket.memberEmail)}</div>
            ${ticket.contactPhone ? `<div style="font-size:11px;"><a href="tel:${escapeHtml(ticket.contactPhone)}" style="color:var(--primary); text-decoration:none;">📞 ${escapeHtml(ticket.contactPhone)}</a></div>` : ''}
          </td>
          <td style="font-size:12.5px;">${escapeHtml(ticket.assignedTo || 'Unassigned')}</td>
          <td><span class="${priorityClass}">${escapeHtml(ticket.priority)}</span></td>
          <td>${statusHtml}</td>
          <td style="font-size:12px; color:#64748b;">
            <div>${escapeHtml(ticket.createdAt)}</div>
            ${ticket.durationLabel ? `<div style="font-size:11px; color:${ticket.durationIsFinal ? '#059669' : '#d97706'}; font-weight:600; margin-top:2px;">⏱️ ${ticket.durationIsFinal ? 'Solved in' : 'Elapsed'}: ${escapeHtml(ticket.durationLabel)}</div>` : ''}
          </td>
          <td>${feedbackHtml}</td>
          <td>
            <button class="action-btn manage-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}">Manage</button>
          </td>
        </tr>
      `;
    }).join('');

    ticketsTableBody.querySelectorAll('.copy-id-btn').forEach(btn => {
      btn.addEventListener('click', (e) => window.copyTicketId(btn.dataset.copyId, e));
    });
    ticketsTableBody.querySelectorAll('.manage-ticket-btn').forEach(btn => {
      btn.addEventListener('click', () => window.openTicketModal(btn.dataset.ticketId));
    });

    renderPagination(pagination);
  }

  function renderPagination(pagination) {
    if (!ticketsPaginationBar || !pagination) return;
    ticketsPaginationBar.innerHTML = `
      <span style="color:var(--text-muted);">
        Page <strong>${pagination.page}</strong> of <strong>${pagination.totalPages}</strong> (${pagination.total} total tickets)
      </span>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn-secondary" id="prevPageBtn" style="padding:5px 12px; font-size:12px;" ${pagination.page <= 1 ? 'disabled' : ''}>← Prev</button>
        <button type="button" class="btn-secondary" id="nextPageBtn" style="padding:5px 12px; font-size:12px;" ${pagination.page >= pagination.totalPages ? 'disabled' : ''}>Next →</button>
      </div>
    `;
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
          currentPage--;
          loadAndRenderTickets();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (currentPage < pagination.totalPages) {
          currentPage++;
          loadAndRenderTickets();
        }
      });
    }
  }

  async function loadUsers() {
    try {
      const data = await ApiClient.getUsers();
      cachedAdmins = data.admins || [];
      cachedMembers = data.members || [];
      renderAdmins();
      renderMembers();
    } catch {
      // ignore
    }
  }

  function renderAdmins() {
    if (!adminsTableBody) return;
    const statsWork = {};
    if (cachedStats && Array.isArray(cachedStats.techWorkload)) {
      cachedStats.techWorkload.forEach(w => {
        statsWork[w.userId] = w.active || 0;
      });
    }

    adminsTableBody.innerHTML = cachedAdmins.map(a => {
      const load = statsWork[a.userId] || 0;
      const isCurrent = a.email.toLowerCase() === currentAdmin.email.toLowerCase();
      return `
        <tr style="${isCurrent ? 'background: rgba(37, 99, 235, 0.06);' : ''}">
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="user-avatar" style="width:34px; height:34px; font-size:12px; font-weight:700; border-radius:50%; display:flex; align-items:center; justify-content:center; background:${escapeHtml(a.bg || '#fee2e2')}; color:${escapeHtml(a.color || '#991b1b')};">
                ${escapeHtml(a.avatar || 'AD')}
              </div>
              <div>
                <strong style="color:var(--text-dark);">${escapeHtml(a.name)}</strong>
                ${isCurrent ? '<span class="brand-badge admin" style="margin-left:6px; font-size:10px;">You (Active)</span>' : ''}
              </div>
            </div>
          </td>
          <td><strong style="color:#2563eb;">${escapeHtml(a.role)}</strong></td>
          <td style="font-size:12.5px;">${escapeHtml(a.email)}</td>
          <td><span style="font-size:12px; color:var(--text-muted);">${escapeHtml(a.specialty)}</span></td>
          <td><span class="badge ${load === 0 ? 'badge-resolved' : 'badge-process'}">${load} active task${load === 1 ? '' : 's'}</span></td>
          <td><span class="brand-badge member" style="background:#ecfdf5; color:#065f46;">Full Access</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderMembers() {
    if (membersCountBadge) membersCountBadge.textContent = cachedMembers.length;
    const query = memberSearch ? memberSearch.value.trim().toLowerCase() : '';
    let filtered = cachedMembers;
    if (query) {
      filtered = cachedMembers.filter(m =>
        m.name.toLowerCase().includes(query) ||
        m.email.toLowerCase().includes(query) ||
        (m.department && m.department.toLowerCase().includes(query)) ||
        (m.role && m.role.toLowerCase().includes(query))
      );
    }

    if (!filtered.length) {
      membersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No matching members found.</td></tr>';
      return;
    }

    membersTableBody.innerHTML = filtered.map(m => {
      const roleClass = m.role === 'Team Lead' ? 'admin' : 'member';
      const isActive = (m.status || 'Active') === 'Active';
      const nextStatus = isActive ? 'Inactive' : 'Active';
      return `
        <tr>
          <td><strong style="color:var(--primary);">${escapeHtml(m.id || 'MEM')}</strong></td>
          <td>
            <div style="font-weight:600; color:var(--text-dark);">${escapeHtml(m.name)}</div>
            <div style="font-size:11.5px; color:#64748b;">${escapeHtml(m.department || 'General')} &bull; Joined ${escapeHtml(m.joinedAt || '')}</div>
          </td>
          <td>${escapeHtml(m.email)}</td>
          <td><span class="brand-badge ${roleClass}">${escapeHtml(m.role || 'Standard Member')}</span></td>
          <td><strong>${m.ticketCount || 0}</strong> ticket${m.ticketCount === 1 ? '' : 's'}</td>
          <td>
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="badge ${isActive ? 'badge-resolved' : 'badge-closed'}">${escapeHtml(m.status || 'Active')}</span>
              <button type="button" class="action-btn toggle-member-status-btn" data-user-id="${escapeHtml(m.userId)}" data-next-status="${nextStatus}" style="padding:3px 8px; font-size:11px;">
                ${isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    membersTableBody.querySelectorAll('.toggle-member-status-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const res = await ApiClient.setUserStatus(btn.dataset.userId, btn.dataset.nextStatus);
          await loadUsers();
          showToast(`${res.user.name} marked ${res.user.status}.`);
        } catch (err) {
          showToast(err.message || 'Could not update user status.');
        }
      });
    });
  }

  function renderModalComments(ticket) {
    if (!modalCommentsThread) return;
    const comments = Array.isArray(ticket.comments) ? ticket.comments : [];
    if (!comments.length) {
      modalCommentsThread.innerHTML = '<div style="font-size:12px; color:#64748b; text-align:center; padding:8px;">No replies yet. Send a message below to update the member.</div>';
      return;
    }
    modalCommentsThread.innerHTML = comments.map(c => {
      const isInternal = c.isPrivate === true;
      return `
        <div class="comment-item ${c.role === 'admin' ? 'admin' : 'member'} ${isInternal ? 'internal-note' : ''}">
          <div class="comment-meta">
            ${escapeHtml(c.sender)} &bull; ${escapeHtml(c.time)}
            ${isInternal ? '<span class="internal-note-badge">🔒 Staff Internal Note</span>' : ''}
          </div>
          <div>${escapeHtml(c.text)}</div>
        </div>
      `;
    }).join('');
    modalCommentsThread.scrollTop = modalCommentsThread.scrollHeight;
  }

  function renderModalAuditTimeline(ticket) {
    if (!modalAuditTimeline) return;
    const trail = Array.isArray(ticket.auditTrail) ? ticket.auditTrail : [];
    if (!trail.length) {
      modalAuditTimeline.innerHTML = '<div style="font-size:12px; color:#94a3b8;">No audit trail recorded.</div>';
      return;
    }
    modalAuditTimeline.innerHTML = trail.map(step => {
      const roleClass = step.role === 'admin' ? 'admin' : (step.role === 'member' ? 'member' : 'system');
      return `
        <div class="timeline-step">
          <div class="timeline-dot ${roleClass}"></div>
          <div class="timeline-body">
            <div class="timeline-meta">
              <span class="timeline-title">${escapeHtml(step.action)}</span>
              <span>🕒 ${escapeHtml(step.time)}</span>
            </div>
            <div style="font-size:11px; color:#64748b; margin-bottom:2px;">By: <strong>${escapeHtml(step.by)}</strong> (${escapeHtml(step.role)})</div>
            ${step.detail ? `<div class="timeline-detail">${escapeHtml(step.detail)}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  async function refreshActiveModal() {
    if (!activeTicketId) return;
    try {
      const { ticket } = await ApiClient.getTicket(activeTicketId);
      populateTicketModal(ticket);
    } catch {
      // ignore if deleted
    }
  }

  function populateTicketModal(ticket) {
    activeTicketCache = ticket;
    modalTicketTitle.textContent = ticket.title;
    modalTicketId.textContent = ticket.id;
    modalTicketRequester.textContent = `${ticket.memberName} (${ticket.memberEmail})`;
    if (modalFieldInfoGroup && modalTicketFieldInfo) {
      const parts = [];
      if (ticket.location) parts.push(`<span class="ticket-tag-pill">📍 ${escapeHtml(ticket.location)}</span>`);
      if (ticket.assetTag) parts.push(`<span class="ticket-tag-pill">💻 ${escapeHtml(ticket.assetTag)}</span>`);
      if (ticket.contactPhone) {
        parts.push(`<a href="tel:${escapeHtml(ticket.contactPhone)}" class="ticket-tag-pill" style="text-decoration:none; color:var(--primary); font-weight:600;">📞 ${escapeHtml(ticket.contactPhone)}</a>`);
      }
      if (ticket.durationLabel) {
        parts.push(`<span class="ticket-tag-pill" style="color:${ticket.durationIsFinal ? '#059669' : '#d97706'}; font-weight:600;">⏱️ ${ticket.durationIsFinal ? 'Solved in' : 'Elapsed'}: ${escapeHtml(ticket.durationLabel)}</span>`);
      }
      if (parts.length) {
        modalTicketFieldInfo.innerHTML = parts.join('');
        modalFieldInfoGroup.style.display = 'block';
      } else {
        modalFieldInfoGroup.style.display = 'none';
      }
    }
    modalTicketDesc.textContent = ticket.description;
    if (modalAdminNote) modalAdminNote.value = ticket.adminNote || '';
    if (modalResolutionSummary) modalResolutionSummary.value = ticket.resolutionSummary || '';
    modalTicketPriority.innerHTML = `<span class="priority-${ticket.priority.toLowerCase()}">${escapeHtml(ticket.priority)}</span> &bull; Category: <strong>${escapeHtml(ticket.category)}</strong>`;

    if (modalTagsContainer) {
      const tags = Array.isArray(ticket.tags) && ticket.tags.length ? ticket.tags : ['General'];
      modalTagsContainer.innerHTML = tags.map(t => `<span class="ticket-tag-pill">🏷️ ${escapeHtml(t)}</span>`).join('');
    }

    if (modalAttachmentBox && modalAttachmentImg) {
      if (ticket.attachment && (ticket.attachment.startsWith('/uploads/') || ticket.attachment.startsWith('data:image/'))) {
        modalAttachmentImg.src = ticket.attachment;
        modalAttachmentImg.onclick = () => window.open(ticket.attachment, '_blank', 'noopener');
        modalAttachmentBox.style.display = 'block';
      } else {
        modalAttachmentBox.style.display = 'none';
      }
    }

    if (modalAssignSelect) {
      const techs = ['Unassigned', ...cachedAdmins.map(a => `${a.name} (${a.role})`)];
      const currentAssigned = ticket.assignedTo || 'Unassigned';
      if (!techs.includes(currentAssigned)) techs.push(currentAssigned);
      modalAssignSelect.innerHTML = techs.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      modalAssignSelect.value = currentAssigned;
    }

    if (ticket.status === 'Closed') {
      modalStatusSelect.innerHTML = `
        <option value="Closed" selected>Closed (Finished Archive)</option>
        <option value="In Progress">Reopen (In Process)</option>
        <option value="Pending">Reopen (Pending)</option>
      `;
      modalStatusSelect.value = 'Closed';
    } else {
      modalStatusSelect.innerHTML = `
        <option value="Pending">Pending</option>
        <option value="In Progress">In Process</option>
        <option value="Resolved">Resolved (Starts 48h Auto-Close Timer)</option>
        <option value="Closed">Closed (Instant Close)</option>
      `;
      modalStatusSelect.value = ticket.status;
    }
    if (modalInstantCloseBtn) {
      modalInstantCloseBtn.style.display = ticket.status === 'Closed' ? 'none' : 'inline-flex';
    }

    if (ticket.status === 'Resolved') {
      modalTimerNotice.style.display = 'block';
      modalCountdownText.textContent = ticket.remainingAutoClose || 'Within 48 hours';
    } else {
      modalTimerNotice.style.display = 'none';
    }

    if (ticket.feedback) {
      modalFeedbackSection.style.display = 'block';
      modalFeedbackRating.textContent = '★'.repeat(ticket.feedback.rating) + '☆'.repeat(5 - ticket.feedback.rating) + ` (${ticket.feedback.rating}/5)`;
      modalFeedbackComment.textContent = `"${ticket.feedback.comment}"`;
    } else {
      modalFeedbackSection.style.display = 'none';
    }

    renderModalComments(ticket);
    renderModalAuditTimeline(ticket);
  }

  window.openTicketModal = async function (id) {
    try {
      const { ticket } = await ApiClient.getTicket(id);
      activeTicketId = id;
      if (modalReplyInput) modalReplyInput.value = '';
      replyMode = 'public';
      if (replyModePublic) replyModePublic.classList.add('active');
      if (replyModePrivate) replyModePrivate.classList.remove('active');
      if (modalReplyInput) modalReplyInput.placeholder = 'Write a reply to the member...';
      populateTicketModal(ticket);
      ticketModal.classList.add('active');
    } catch (err) {
      showToast(err.message || 'Could not load ticket details.');
    }
  };

  async function sendAdminReply() {
    if (!activeTicketId || !modalReplyInput) return;
    const text = modalReplyInput.value.trim();
    if (!text) return;

    try {
      const isPrivate = replyMode === 'private';
      const { ticket } = await ApiClient.addComment(activeTicketId, { text, isPrivate });
      modalReplyInput.value = '';
      populateTicketModal(ticket);
      DataStore.playSound(isPrivate ? 'alert' : 'newTicket');
      await loadAndRenderTickets();
      showToast(isPrivate ? '🔒 Private internal note added.' : 'Reply sent to member.');
    } catch (err) {
      showToast(err.message || 'Failed to send reply.');
    }
  }

  if (modalSendReplyBtn) modalSendReplyBtn.addEventListener('click', sendAdminReply);
  if (modalReplyInput) {
    modalReplyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendAdminReply();
      }
    });
  }

  function printActiveTicket() {
    const ticket = activeTicketCache;
    if (!ticket) return;
    const printWin = window.open('', '_blank', 'width=800,height=750');
    if (!printWin) {
      alert('Please allow popups to print ticket receipt.');
      return;
    }

    const auditHtml = (ticket.auditTrail || []).map(step => `
      <li style="margin-bottom:8px; font-size:12px;">
        <strong>${escapeHtml(step.action)}</strong> (${escapeHtml(step.time)}) — By ${escapeHtml(step.by)}
        ${step.detail ? `<br><span style="color:#555;">${escapeHtml(step.detail)}</span>` : ''}
      </li>
    `).join('');

    const commentsHtml = (ticket.comments || []).map(c => `
      <div style="background:#f8f9fa; border:1px solid #ddd; padding:8px 12px; margin-bottom:6px; border-radius:4px; font-size:12px;">
        <strong>${escapeHtml(c.sender)}</strong> (${escapeHtml(c.time)}):<br>${escapeHtml(c.text)}
      </div>
    `).join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Support Ticket Report - ${escapeHtml(ticket.id)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
          .ticket-id { font-size: 22px; font-weight: 700; color: #2563eb; }
          .badge { display: inline-block; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: 4px; background: #e2e8f0; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: 20px; font-size: 13px; }
          .section-title { font-size: 14px; font-weight: 700; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 18px 0 8px 0; color: #0f172a; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; font-size: 13px; line-height: 1.5; white-space: pre-line; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2>🎫 Support Desk - Official Ticket Dossier</h2>
            <div style="font-size:12px; color:#64748b;">Automated Support Ticket System</div>
          </div>
          <div style="text-align:right;">
            <div class="ticket-id">${escapeHtml(ticket.id)}</div>
            <div style="font-size:11px; color:#64748b;">Printed: ${escapeHtml(DataStore.formatNow())}</div>
          </div>
        </div>
        <div class="grid">
          <div><strong>Title:</strong> ${escapeHtml(ticket.title)}</div>
          <div><strong>Status:</strong> <span class="badge">${escapeHtml(ticket.status)}</span></div>
          <div><strong>Category:</strong> ${escapeHtml(ticket.category)}</div>
          <div><strong>Priority:</strong> ${escapeHtml(ticket.priority)}</div>
          <div><strong>Requester:</strong> ${escapeHtml(ticket.memberName)} (${escapeHtml(ticket.memberEmail)})</div>
          <div><strong>Assigned To:</strong> ${escapeHtml(ticket.assignedTo || 'Unassigned')}</div>
          ${ticket.location ? `<div><strong>Location:</strong> ${escapeHtml(ticket.location)}</div>` : ''}
          ${ticket.durationLabel ? `<div><strong>${ticket.durationIsFinal ? 'Time Taken' : 'Elapsed Time'}:</strong> ${escapeHtml(ticket.durationLabel)}</div>` : ''}
          ${ticket.assetTag ? `<div><strong>Device / Asset:</strong> ${escapeHtml(ticket.assetTag)}</div>` : ''}
          ${ticket.contactPhone ? `<div><strong>Contact Phone:</strong> ${escapeHtml(ticket.contactPhone)}</div>` : ''}
          <div><strong>Created At:</strong> ${escapeHtml(ticket.createdAt)}</div>
          <div><strong>Last Updated:</strong> ${escapeHtml(ticket.updatedAt)}</div>
        </div>
        <div class="section-title">Problem Description</div>
        <div class="box">${escapeHtml(ticket.description)}</div>
        ${ticket.resolutionSummary ? `<div class="section-title">Resolution Summary / Parts Used</div><div class="box" style="background:#ecfdf5; border-color:#a7f3d0;">${escapeHtml(ticket.resolutionSummary)}</div>` : ''}
        ${ticket.adminNote ? `<div class="section-title">Resolution / Technician Note</div><div class="box" style="background:#eff6ff; border-color:#bfdbfe;">${escapeHtml(ticket.adminNote)}</div>` : ''}
        ${commentsHtml ? `<div class="section-title">Conversation History</div>${commentsHtml}` : ''}
        <div class="section-title">Audit Trail & Timeline</div>
        <ul style="padding-left: 20px;">${auditHtml}</ul>
        ${ticket.feedback ? `<div class="section-title">Verified Member Feedback</div><div class="box" style="background:#fefce8; border-color:#fef08a;"><strong>Rating:</strong> ${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)} (${ticket.feedback.rating}/5)<br><em>"${escapeHtml(ticket.feedback.comment)}"</em></div>` : ''}
        <div style="margin-top: 30px; text-align: center;" class="no-print">
          <button onclick="window.print()" style="padding: 10px 20px; font-size: 14px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer;">🖨️ Print Dossier</button>
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
    setTimeout(() => printWin.focus(), 250);
  }

  if (modalPrintBtn) modalPrintBtn.addEventListener('click', printActiveTicket);

  function closeModal() {
    ticketModal.classList.remove('active');
    activeTicketId = null;
    activeTicketCache = null;
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalCancelBtn.addEventListener('click', closeModal);

  async function saveTicketUpdates(forcedStatus = null) {
    if (!activeTicketId) return;
    try {
      const newStatus = forcedStatus || modalStatusSelect.value;
      const adminNote = modalAdminNote ? modalAdminNote.value : '';
      const resolutionSummary = modalResolutionSummary ? modalResolutionSummary.value : '';
      const assignedTo = modalAssignSelect ? modalAssignSelect.value : undefined;
      await ApiClient.updateTicket(activeTicketId, {
        status: newStatus,
        adminNote,
        resolutionSummary,
        assignedTo
      });
      if (newStatus === 'Resolved' || newStatus === 'Closed') DataStore.playSound('resolve');
      const id = activeTicketId;
      closeModal();
      await renderDashboard();
      await renderNotifications();
      const displayStatus = newStatus === 'In Progress' ? 'In Process' : newStatus;
      showToast(`Ticket ${id} updated to ${displayStatus}`);
    } catch (err) {
      showToast(err.message || 'Failed to update ticket.');
    }
  }

  modalSaveBtn.addEventListener('click', () => saveTicketUpdates());
  if (modalInstantCloseBtn) {
    modalInstantCloseBtn.addEventListener('click', () => saveTicketUpdates('Closed'));
  }

  // Quick Log Walk-in / Phone Call Ticket Modal
  function openLogCallModal() {
    if (!logCallModal) return;
    if (callMemberSelect) {
      callMemberSelect.innerHTML = cachedMembers.length
        ? cachedMembers.map(m => `<option value="${escapeHtml(m.email)}" data-phone="${escapeHtml(m.phone || '')}">${escapeHtml(m.name)} (${escapeHtml(m.department || 'General')})</option>`).join('')
        : `<option value="${escapeHtml(currentAdmin.email)}">${escapeHtml(currentAdmin.name)}</option>`;
    }
    if (logCallForm) logCallForm.reset();
    logCallModal.classList.add('active');
  }

  function closeLogCallModal() {
    if (logCallModal) logCallModal.classList.remove('active');
  }

  if (openLogCallBtn) openLogCallBtn.addEventListener('click', openLogCallModal);
  if (closeLogCallBtn) closeLogCallBtn.addEventListener('click', closeLogCallModal);
  if (cancelLogCallBtn) cancelLogCallBtn.addEventListener('click', closeLogCallModal);
  if (logCallModal) {
    logCallModal.addEventListener('click', (e) => {
      if (e.target === logCallModal) closeLogCallModal();
    });
  }
  if (callMemberSelect && callPhoneInput) {
    callMemberSelect.addEventListener('change', () => {
      const opt = callMemberSelect.selectedOptions && callMemberSelect.selectedOptions[0];
      if (opt && opt.dataset.phone && !callPhoneInput.value) {
        callPhoneInput.value = opt.dataset.phone;
      }
    });
  }
  if (logCallForm) {
    logCallForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const memberEmail = callMemberSelect ? callMemberSelect.value : '';
        const contactPhone = callPhoneInput ? callPhoneInput.value.trim() : '';
        const title = document.getElementById('callTitleInput').value.trim();
        const location = document.getElementById('callLocationInput').value.trim();
        const assetTag = document.getElementById('callAssetInput').value.trim();
        const category = document.getElementById('callCategorySelect').value;
        const priority = document.getElementById('callPrioritySelect').value;
        const description = document.getElementById('callDescInput').value.trim();
        const { ticket } = await ApiClient.createTicket({
          memberEmail,
          contactPhone,
          title,
          location,
          assetTag,
          category,
          priority,
          description
        });
        DataStore.playSound('newTicket');
        closeLogCallModal();
        await renderDashboard();
        await renderNotifications();
        showToast(`📞 Call Ticket ${ticket.id} logged & assigned to ${ticket.assignedTo}!`);
      } catch (err) {
        showToast(err.message || 'Failed to log call ticket.');
      }
    });
  }

  if (modalDeleteBtn) {
    modalDeleteBtn.addEventListener('click', async () => {
      if (!activeTicketId) return;
      if (!confirm(`Are you sure you want to permanently delete ticket ${activeTicketId}?`)) return;
      try {
        const id = activeTicketId;
        await ApiClient.deleteTicket(id);
        closeModal();
        await renderDashboard();
        await renderNotifications();
        showToast(`Ticket ${id} deleted.`);
      } catch (err) {
        showToast(err.message || 'Failed to delete ticket.');
      }
    });
  }

  window.copyTicketId = function (ticketId, event) {
    if (event) event.stopPropagation();
    DataStore.copyToClipboard(ticketId).then(() => {
      DataStore.playSound('copy');
      showToast(`📋 Copied Ticket ID ${ticketId} to clipboard!`);
    }).catch(() => showToast(`Copied ${ticketId}`));
  };

  const modalCopyIdBtn = document.getElementById('modalCopyIdBtn');
  if (modalCopyIdBtn) {
    modalCopyIdBtn.addEventListener('click', () => {
      if (activeTicketId) window.copyTicketId(activeTicketId);
    });
  }

  const changePasswordModal = document.getElementById('changePasswordModal');
  const openChangePassBtn = document.getElementById('openChangePassBtn');
  const closeChangePassModalBtn = document.getElementById('closeChangePassModalBtn');
  const cancelChangePassBtn = document.getElementById('cancelChangePassBtn');
  const changePasswordForm = document.getElementById('changePasswordForm');

  function closeChangePassModal() {
    if (changePasswordModal) changePasswordModal.classList.remove('active');
    if (changePasswordForm) changePasswordForm.reset();
  }
  if (openChangePassBtn && changePasswordModal) {
    openChangePassBtn.addEventListener('click', () => changePasswordModal.classList.add('active'));
  }
  if (closeChangePassModalBtn) closeChangePassModalBtn.addEventListener('click', closeChangePassModal);
  if (cancelChangePassBtn) cancelChangePassBtn.addEventListener('click', closeChangePassModal);
  if (changePasswordForm) {
    changePasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await ApiClient.changePassword(
          document.getElementById('currentPasswordInput').value,
          document.getElementById('newPasswordInput').value
        );
        closeChangePassModal();
        showToast('Password updated successfully!');
      } catch (err) {
        showToast(err.message || 'Could not update password.');
      }
    });
  }

  const shortcutsModal = document.getElementById('shortcutsModal');
  const shortcutsToggleBtn = document.getElementById('shortcutsToggleBtn');
  const closeShortcutsModalBtn = document.getElementById('closeShortcutsModalBtn');

  function openShortcutsModal() {
    if (shortcutsModal) shortcutsModal.classList.add('active');
  }
  function closeShortcutsModal() {
    if (shortcutsModal) shortcutsModal.classList.remove('active');
  }
  if (shortcutsToggleBtn) shortcutsToggleBtn.addEventListener('click', openShortcutsModal);
  if (closeShortcutsModalBtn) closeShortcutsModalBtn.addEventListener('click', closeShortcutsModal);
  if (shortcutsModal) {
    shortcutsModal.addEventListener('click', (e) => {
      if (e.target === shortcutsModal) closeShortcutsModal();
    });
  }

  document.addEventListener('keydown', async (e) => {
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if (e.key === 'Escape') {
      closeModal();
      closeShortcutsModal();
      closeChangePassModal();
      if (addMemberModal) addMemberModal.classList.remove('active');
      if (adminNotifDropdown) adminNotifDropdown.classList.remove('show');
      return;
    }
    if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
      e.preventDefault();
      if (ticketSearch) {
        ticketSearch.focus();
        ticketSearch.select();
      }
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      DataStore.toggleTheme();
      const stats = await ApiClient.getStats().catch(() => null);
      if (stats) renderCharts(stats);
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      const enabled = DataStore.toggleSound();
      DataStore.applySoundButtonState('soundToggleBtn');
      showToast(enabled ? '🔊 Audio chime alerts enabled' : '🔇 Audio chime alerts muted');
      return;
    }
    if (isTyping) return;
    if (e.key === '?' || (e.shiftKey && e.key === '/')) {
      e.preventDefault();
      if (shortcutsModal && shortcutsModal.classList.contains('active')) closeShortcutsModal();
      else openShortcutsModal();
      return;
    }
    if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      await renderDashboard();
      await renderNotifications();
      DataStore.playSound('chime');
      showToast('Dashboard data refreshed');
    }
  });

  function getStatusClass(status) {
    switch (status) {
      case 'Pending':
      case 'Open': return 'badge-pending';
      case 'In Progress': return 'badge-progress';
      case 'Resolved': return 'badge-resolved';
      case 'Closed': return 'badge-closed';
      default: return 'badge-pending';
    }
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 3000);
  }

  function escapeHtml(str) {
    if (str === undefined || str === null) return '';
    return String(str).replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[m]);
  }
});
