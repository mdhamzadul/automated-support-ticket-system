document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const ticketsTableBody = document.getElementById('ticketsTableBody');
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

  // Settings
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

  // Backup & Recovery
  const exportBackupBtn = document.getElementById('exportBackupBtn');
  const importBackupFile = document.getElementById('importBackupFile');
  const factoryResetBtn = document.getElementById('factoryResetBtn');

  // Admin Profile Badges
  const adminUserAvatar = document.getElementById('adminUserAvatar');
  const adminUserName = document.getElementById('adminUserName');
  const adminUserRole = document.getElementById('adminUserRole');

  const currentAdmin = DataStore.getCurrentUser();
  const activeAdminName = (currentAdmin && currentAdmin.role === 'admin' && currentAdmin.name) ? currentAdmin.name : 'Md Hamzadul Islam';
  const activeAdminRole = (currentAdmin && currentAdmin.title) ? currentAdmin.title : 'Super Admin';
  const activeAdminAvatar = (currentAdmin && currentAdmin.avatar) ? currentAdmin.avatar : 'HI';
  const activeAdminBg = (currentAdmin && currentAdmin.bg) ? currentAdmin.bg : '#fee2e2';
  const activeAdminColor = (currentAdmin && currentAdmin.color) ? currentAdmin.color : '#991b1b';

  if (adminUserName) adminUserName.textContent = activeAdminName;
  if (adminUserRole) adminUserRole.textContent = activeAdminRole;
  if (adminUserAvatar) {
    adminUserAvatar.textContent = activeAdminAvatar;
    adminUserAvatar.style.backgroundColor = activeAdminBg;
    adminUserAvatar.style.color = activeAdminColor;
  }

  let activeTicketId = null;
  let categoryChartInstance = null;
  let technicianChartInstance = null;

  // Initialize
  DataStore.applyTheme();
  DataStore.applySoundButtonState('soundToggleBtn');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      DataStore.toggleTheme();
      renderCharts();
    });
  }

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      const enabled = DataStore.toggleSound();
      DataStore.applySoundButtonState('soundToggleBtn');
      showToast(enabled ? '🔊 Audio chime alerts enabled' : '🔇 Audio chime alerts muted');
    });
  }

  initCannedResponses();
  initBackupAndRecovery();
  initSettings();
  renderDashboard();
  initNotifications();

  // Instant cross-tab sync when member/admin changes data in another tab
  window.addEventListener('storage', () => {
    DataStore.applyTheme();
    initSettings();
    renderDashboard();
    renderNotifications();
  });

  // Auto-refresh countdown timers and auto-close check every 15s
  setInterval(() => {
    DataStore.checkAutoClose();
    renderStats();
    renderTickets();
    renderCharts();
    renderNotifications();
  }, 15000);

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  function switchTab(tabId) {
    tabButtons.forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    tabPanes.forEach(p => {
      p.classList.toggle('active', p.id === tabId);
    });
  }

  // Stat Card Click Filters
  if (cardPending) {
    cardPending.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'Pending';
      renderTickets();
    });
  }

  if (cardProcess) {
    cardProcess.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'In Progress';
      renderTickets();
    });
  }

  if (cardMyTickets) {
    cardMyTickets.addEventListener('click', () => {
      switchTab('ticketsTab');
      const searchKey = activeAdminName.split(' ')[0] || 'Admin';
      ticketSearch.value = searchKey;
      statusFilter.value = 'ALL';
      priorityFilter.value = 'ALL';
      renderTickets();
      showToast(`Showing tickets assigned to ${activeAdminName}`);
    });
  }

  if (cardResolved) {
    cardResolved.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'Resolved';
      renderTickets();
    });
  }

  if (cardClosed) {
    cardClosed.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'Closed';
      renderTickets();
    });
  }

  // Filter & Search events
  ticketSearch.addEventListener('input', renderTickets);
  if (memberSearch) memberSearch.addEventListener('input', renderMembers);
  statusFilter.addEventListener('change', renderTickets);
  priorityFilter.addEventListener('change', renderTickets);
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      ticketSearch.value = '';
      statusFilter.value = 'ALL';
      priorityFilter.value = 'ALL';
      renderTickets();
    });
  }

  // Notifications System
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
      adminMarkReadBtn.addEventListener('click', () => {
        DataStore.markNotificationsRead('admin');
        renderNotifications();
        showToast('All notifications marked as read.');
      });
    }

    renderNotifications();
  }

  function renderNotifications() {
    if (!adminNotifList || !adminNotifBadge) return;
    const notifs = DataStore.getNotifications('admin');
    const unreadCount = notifs.filter(n => !n.read).length;

    if (unreadCount > 0) {
      adminNotifBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
      adminNotifBadge.style.display = 'flex';
    } else {
      adminNotifBadge.style.display = 'none';
    }

    if (!notifs.length) {
      adminNotifList.innerHTML = `<div class="notif-empty">🔔 No system notifications yet.</div>`;
      return;
    }

    adminNotifList.innerHTML = notifs.map(n => `
      <div class="notif-item ${n.read ? '' : 'unread'}" onclick="handleNotifClick('${n.id}', '${n.ticketId || ''}')">
        <div class="notif-item-title">${escapeHtml(n.title)}</div>
        <div class="notif-item-msg">${escapeHtml(n.message)}</div>
        <div class="notif-item-time">🕒 ${escapeHtml(n.time)}</div>
      </div>
    `).join('');
  }

  window.handleNotifClick = function(notifId, ticketId) {
    const all = DataStore.getAllNotifications();
    const target = all.find(item => item.id === notifId);
    if (target) {
      target.read = true;
      DataStore.saveNotifications(all);
      renderNotifications();
    }
    if (adminNotifDropdown) adminNotifDropdown.classList.remove('show');
    if (ticketId) {
      switchTab('ticketsTab');
      window.openTicketModal(ticketId);
    }
  };

  // Add Member Modal events
  if (openAddMemberBtn && addMemberModal) {
    openAddMemberBtn.addEventListener('click', () => {
      addMemberModal.classList.add('active');
    });

    const closeAddMember = () => {
      addMemberModal.classList.remove('active');
      addMemberForm.reset();
    };

    closeAddMemberBtn.addEventListener('click', closeAddMember);
    cancelAddMemberBtn.addEventListener('click', closeAddMember);

    addMemberForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newMemberName').value.trim();
      const email = document.getElementById('newMemberEmail').value.trim();
      const department = document.getElementById('newMemberDepartment').value.trim();
      const role = document.getElementById('newMemberRole').value;

      const created = DataStore.addMember({ name, email, department, role });
      if (!created) {
        showToast('A member with this email already exists!');
        return;
      }
      closeAddMember();
      renderMembers();
      showToast(`Member ${created.name} added successfully!`);
    });
  }

  refreshBtn.addEventListener('click', () => {
    renderDashboard();
    renderNotifications();
    showToast('Dashboard data refreshed');
  });

  logoutBtn.addEventListener('click', () => {
    DataStore.logout();
  });

  // Load and populate settings
  function initSettings() {
    const settings = DataStore.getSettings();
    brandTitle.textContent = settings.systemName || 'Support Desk';
    settingSystemName.value = settings.systemName;
    settingSupportEmail.value = settings.supportEmail;
    settingAutoAssign.checked = settings.autoAssign;
    if (settingRoutingStrategy && settings.routingStrategy) {
      settingRoutingStrategy.value = settings.routingStrategy;
    }
    settingNotifications.checked = settings.emailNotifications;
    if (settingSound) settingSound.checked = (settings.soundEnabled !== false);
    if (settingAutoEscalate) settingAutoEscalate.checked = (settings.autoEscalate !== false);
    settingAllowReg.checked = settings.allowMemberRegistration;
    settingSlaHigh.value = settings.slaHoursHigh || 4;
    settingSlaMed.value = settings.slaHoursMedium || 24;
    settingSlaLow.value = settings.slaHoursLow || 48;
  }

  function saveAllSettings(message) {
    const updated = {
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
    };
    DataStore.saveSettings(updated);
    if (settingSound) {
      DataStore.setSoundEnabled(settingSound.checked);
      DataStore.applySoundButtonState('soundToggleBtn');
    }
    brandTitle.textContent = updated.systemName;
    renderTickets();
    showToast(message || 'System settings updated successfully!');
  }

  function initCannedResponses() {
    if (!cannedSelect) return;
    const canned = DataStore.getCannedResponses();
    cannedSelect.innerHTML = `<option value="">⚡ Insert Quick Canned Response...</option>` +
      canned.map(c => `<option value="${escapeHtml(c.text)}">${escapeHtml(c.title)}</option>`).join('');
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

  function initBackupAndRecovery() {
    if (exportBackupBtn) {
      exportBackupBtn.addEventListener('click', () => {
        const jsonStr = DataStore.exportBackup();
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `support-desk-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('System backup downloaded successfully!');
      });
    }

    if (importBackupFile) {
      importBackupFile.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!confirm('Are you sure you want to restore from this backup? Current data will be replaced.')) {
          importBackupFile.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const res = DataStore.importBackup(event.target.result);
            if (res.success) {
              showToast('Backup restored successfully!');
              setTimeout(() => {
                window.location.reload();
              }, 800);
            } else {
              alert('Failed to restore backup: ' + (res.error || 'Invalid file format'));
            }
          } catch (err) {
            alert('Error reading backup file: ' + err.message);
          }
        };
        reader.readAsText(file);
      });
    }

    if (factoryResetBtn) {
      factoryResetBtn.addEventListener('click', () => {
        if (confirm('⚠️ WARNING: This will reset all tickets, comments, and settings to factory default. Proceed?')) {
          DataStore.resetToFactory();
          showToast('System reset to factory defaults.');
          setTimeout(() => {
            window.location.reload();
          }, 800);
        }
      });
    }
  }

  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveAllSettings('System settings updated successfully!');
  });

  if (saveSlaBtn) {
    saveSlaBtn.addEventListener('click', () => {
      saveAllSettings('SLA targets saved and applied!');
    });
  }

  function renderDashboard() {
    renderStats();
    renderTickets();
    renderMembers();
    renderCharts();
  }

  function renderStats() {
    const tickets = DataStore.getTickets();
    const pendingCount = tickets.filter(t => t.status === 'Pending').length;
    const processCount = tickets.filter(t => t.status === 'In Progress').length;
    const resolvedCount = tickets.filter(t => t.status === 'Resolved').length;
    const closedCount = tickets.filter(t => t.status === 'Closed').length;

    const ratedTickets = tickets.filter(t => t.feedback && t.feedback.rating);
    const avgDisplay = ratedTickets.length 
      ? `${(ratedTickets.reduce((sum, t) => sum + t.feedback.rating, 0) / ratedTickets.length).toFixed(1)} ★`
      : 'No ratings yet';

    const myAssignedCount = tickets.filter(t =>
      (t.status === 'Pending' || t.status === 'In Progress') &&
      t.assignedTo && (t.assignedTo.includes(activeAdminName) || (activeAdminRole === 'Super Admin' && t.assignedTo.includes('Admin Support Team')))
    ).length;

    if (pendingCountEl) pendingCountEl.textContent = pendingCount;
    if (processTasksCountEl) processTasksCountEl.textContent = processCount;
    if (myAssignedTicketsCountEl) myAssignedTicketsCountEl.textContent = myAssignedCount;
    if (resolvedCountEl) resolvedCountEl.textContent = resolvedCount;
    if (closedCountEl) closedCountEl.textContent = closedCount;
    if (tabTicketCount) tabTicketCount.textContent = tickets.length;
    if (avgRatingEl) avgRatingEl.textContent = avgDisplay;
    if (reviewCountNotice) reviewCountNotice.textContent = `(${ratedTickets.length} verified review${ratedTickets.length === 1 ? '' : 's'})`;
  }

  // Visual Analytics Charts using Chart.js
  function renderCharts() {
    if (typeof Chart === 'undefined') return;

    const tickets = DataStore.getTickets();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    // 1. Category Distribution Chart (Doughnut)
    const catCounts = {
      'Network': 0,
      'Hardware': 0,
      'Software': 0,
      'Account & Access': 0,
      'Billing': 0
    };
    tickets.forEach(t => {
      const cat = t.category || 'Software';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });

    const catLabels = Object.keys(catCounts);
    const catData = Object.values(catCounts);

    const categoryCanvas = document.getElementById('categoryChart');
    if (categoryCanvas) {
      if (categoryChartInstance) {
        categoryChartInstance.destroy();
      }
      categoryChartInstance = new Chart(categoryCanvas, {
        type: 'doughnut',
        data: {
          labels: catLabels,
          datasets: [{
            data: catData,
            backgroundColor: [
              '#3b82f6', // Blue
              '#10b981', // Green
              '#8b5cf6', // Purple
              '#f59e0b', // Amber
              '#ec4899'  // Pink
            ],
            borderWidth: 2,
            borderColor: isDark ? '#1e293b' : '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: textColor,
                boxWidth: 12,
                font: { size: 11, family: 'Inter' }
              }
            }
          },
          cutout: '62%'
        }
      });
    }

    // 2. Technician Workload & Performance (Bar Chart)
    const techs = DataStore.getTechnicians();
    const activeByTech = {};
    const resolvedByTech = {};

    techs.forEach(t => {
      activeByTech[t] = 0;
      resolvedByTech[t] = 0;
    });

    tickets.forEach(t => {
      const assignee = t.assignedTo || 'Unassigned';
      if (!activeByTech.hasOwnProperty(assignee)) {
        activeByTech[assignee] = 0;
        resolvedByTech[assignee] = 0;
      }
      if (t.status === 'Pending' || t.status === 'In Progress') {
        activeByTech[assignee] += 1;
      } else if (t.status === 'Resolved' || t.status === 'Closed') {
        resolvedByTech[assignee] += 1;
      }
    });

    const techLabels = Object.keys(activeByTech).map(name => name.split(' (')[0]);
    const techActive = Object.values(activeByTech);
    const techResolved = Object.values(resolvedByTech);

    const techCanvas = document.getElementById('technicianChart');
    if (techCanvas) {
      if (technicianChartInstance) {
        technicianChartInstance.destroy();
      }
      technicianChartInstance = new Chart(techCanvas, {
        type: 'bar',
        data: {
          labels: techLabels,
          datasets: [
            {
              label: 'Active / In Progress',
              data: techActive,
              backgroundColor: '#3b82f6',
              borderRadius: 4
            },
            {
              label: 'Resolved / Closed',
              data: techResolved,
              backgroundColor: '#10b981',
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: textColor,
                boxWidth: 12,
                font: { size: 11, family: 'Inter' }
              }
            }
          },
          scales: {
            x: {
              ticks: { color: textColor, font: { size: 11 } },
              grid: { display: false }
            },
            y: {
              ticks: { color: textColor, precision: 0, font: { size: 11 } },
              grid: { color: gridColor }
            }
          }
        }
      });
    }
  }

  function getFilteredTickets() {
    const query = ticketSearch.value.trim().toLowerCase();
    const statusVal = statusFilter.value;
    const priorityVal = priorityFilter.value;

    let tickets = DataStore.getTickets();

    if (statusVal !== 'ALL') {
      tickets = tickets.filter(t => t.status === statusVal);
    }

    if (priorityVal !== 'ALL') {
      tickets = tickets.filter(t => t.priority === priorityVal);
    }

    if (query) {
      tickets = tickets.filter(t => 
        t.title.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        (t.memberName && t.memberName.toLowerCase().includes(query)) ||
        (t.memberEmail && t.memberEmail.toLowerCase().includes(query)) ||
        t.category.toLowerCase().includes(query)
      );
    }

    return tickets;
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const tickets = getFilteredTickets();
      if (!tickets.length) {
        showToast('No tickets to export.');
        return;
      }
      const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      const headers = ['Ticket ID', 'Title', 'Category', 'Priority', 'Status', 'Assigned To', 'Requester', 'Email', 'Created', 'Updated', 'Admin Note'];
      const rows = tickets.map(t => [
        t.id,
        t.title,
        t.category,
        t.priority,
        t.status === 'In Progress' ? 'In Process' : t.status,
        t.assignedTo || 'Unassigned',
        t.memberName,
        t.memberEmail,
        t.createdAt,
        t.updatedAt,
        t.adminNote || ''
      ].map(escapeCsv).join(','));

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `support-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Exported ${tickets.length} ticket(s) to CSV.`);
    });
  }

  function renderTickets() {
    const tickets = getFilteredTickets();

    if (tickets.length === 0) {
      ticketsTableBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:30px; color:#64748b;">No matching tickets found.</td></tr>`;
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
        const remaining = DataStore.getRemainingAutoCloseTime(ticket);
        statusHtml += `
          <div style="font-size:11px; color:#059669; font-weight:600; margin-top:4px;" title="Auto-closes in 48 hours unless reactivated">
            ⏳ ${remaining || 'Within 48h'}
          </div>
        `;
      } else {
        const sla = DataStore.getSlaStatus(ticket);
        if (sla) {
          statusHtml += `<div><span class="sla-badge ${sla.isOverdue ? 'overdue' : 'ontrack'}">${sla.isOverdue ? '⚠️ ' : ''}${sla.label}</span></div>`;
        }
      }

      const commentCount = Array.isArray(ticket.comments) ? ticket.comments.length : 0;
      const metaBadges = [
        ticket.attachment ? '📎 Image' : '',
        commentCount ? `💬 ${commentCount}` : ''
      ].filter(Boolean).join(' &bull; ');

      const tagsHtml = (Array.isArray(ticket.tags) ? ticket.tags : []).map(t => `<span class="ticket-tag-pill">${escapeHtml(t)}</span>`).join(' ');

      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:4px;">
              <strong style="color:var(--primary);">${ticket.id}</strong>
              <button type="button" class="copy-id-btn" onclick="copyTicketId('${ticket.id}', event)" title="Copy Ticket ID">📋</button>
            </div>
          </td>
          <td>
            <div style="font-weight:600;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)} &bull; ${escapeHtml(ticket.description.substring(0, 48))}...${metaBadges ? ` &bull; <span style="color:var(--primary); font-weight:600;">${metaBadges}</span>` : ''}</div>
            ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
          </td>
          <td>
            <div style="font-weight:500;">${escapeHtml(ticket.memberName || 'Member')}</div>
            <div style="font-size:11px; color:#64748b;">${escapeHtml(ticket.memberEmail)}</div>
          </td>
          <td style="font-size:12.5px;">${escapeHtml(ticket.assignedTo || 'Unassigned')}</td>
          <td><span class="${priorityClass}">${ticket.priority}</span></td>
          <td>${statusHtml}</td>
          <td style="font-size:12px; color:#64748b;">${ticket.createdAt}</td>
          <td>${feedbackHtml}</td>
          <td>
            <button class="action-btn" onclick="openTicketModal('${ticket.id}')">Manage</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderMembers() {
    const tickets = DataStore.getTickets();
    const registeredMembers = DataStore.getMembers();
    const ticketCounts = {};

    tickets.forEach(t => {
      const email = (t.memberEmail || '').toLowerCase();
      if (email) {
        ticketCounts[email] = (ticketCounts[email] || 0) + 1;
      }
    });

    // 1. Render Admin Engineering Team
    if (adminsTableBody) {
      const admins = DataStore.getAdmins();
      const adminWorkloads = {};
      admins.forEach(a => { adminWorkloads[a.name] = 0; });

      tickets.forEach(t => {
        if (t.status === 'Pending' || t.status === 'In Progress') {
          admins.forEach(a => {
            if (t.assignedTo && t.assignedTo.includes(a.name)) {
              adminWorkloads[a.name] = (adminWorkloads[a.name] || 0) + 1;
            }
          });
        }
      });

      adminsTableBody.innerHTML = admins.map(a => {
        const load = adminWorkloads[a.name] || 0;
        const isCurrent = a.email.toLowerCase() === (currentAdmin && currentAdmin.email ? currentAdmin.email.toLowerCase() : 'hamzadul@support.com');
        return `
          <tr style="${isCurrent ? 'background: rgba(37, 99, 235, 0.06);' : ''}">
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                <div class="user-avatar" style="width:34px; height:34px; font-size:12px; font-weight:700; border-radius:50%; display:flex; align-items:center; justify-content:center; background:${a.bg || '#fee2e2'}; color:${a.color || '#991b1b'};">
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
            <td>
              <span class="badge ${load === 0 ? 'badge-resolved' : 'badge-process'}">
                ${load} active task${load === 1 ? '' : 's'}
              </span>
            </td>
            <td><span class="brand-badge member" style="background:#ecfdf5; color:#065f46;">Full Access</span></td>
          </tr>
        `;
      }).join('');
    }

    if (membersCountBadge) {
      membersCountBadge.textContent = registeredMembers.length;
    }

    const query = memberSearch ? memberSearch.value.trim().toLowerCase() : '';
    let filtered = registeredMembers;
    if (query) {
      filtered = registeredMembers.filter(m =>
        m.name.toLowerCase().includes(query) ||
        m.email.toLowerCase().includes(query) ||
        (m.department && m.department.toLowerCase().includes(query)) ||
        (m.role && m.role.toLowerCase().includes(query))
      );
    }

    if (!filtered.length) {
      membersTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No matching members found.</td></tr>`;
      return;
    }

    membersTableBody.innerHTML = filtered.map(m => {
      const count = ticketCounts[m.email.toLowerCase()] || 0;
      const roleClass = m.role === 'Team Lead' ? 'admin' : 'member';
      return `
        <tr>
          <td><strong style="color:var(--primary);">${escapeHtml(m.id || 'MEM')}</strong></td>
          <td>
            <div style="font-weight:600; color:#0f172a;">${escapeHtml(m.name)}</div>
            <div style="font-size:11.5px; color:#64748b;">${escapeHtml(m.department || 'General')} &bull; Joined ${escapeHtml(m.joinedAt || '2026')}</div>
          </td>
          <td>${escapeHtml(m.email)}</td>
          <td><span class="brand-badge ${roleClass}">${escapeHtml(m.role || 'Standard Member')}</span></td>
          <td><strong>${count}</strong> ticket${count === 1 ? '' : 's'}</td>
          <td><span class="badge badge-resolved">${escapeHtml(m.status || 'Active')}</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderModalComments(ticket) {
    if (!modalCommentsThread) return;
    const comments = Array.isArray(ticket.comments) ? ticket.comments : [];
    if (!comments.length) {
      modalCommentsThread.innerHTML = `<div style="font-size:12px; color:#64748b; text-align:center; padding:8px;">No replies yet. Send a message below to update the member.</div>`;
      return;
    }
    modalCommentsThread.innerHTML = comments.map(c => {
      const isInternal = c.isPrivate === true;
      const internalClass = isInternal ? 'internal-note' : '';
      const badgeHtml = isInternal ? `<span class="internal-note-badge">🔒 Staff Internal Note</span>` : '';
      return `
        <div class="comment-item ${c.role === 'admin' ? 'admin' : 'member'} ${internalClass}">
          <div class="comment-meta">
            ${escapeHtml(c.sender)} &bull; ${escapeHtml(c.time)}
            ${badgeHtml}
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
      modalAuditTimeline.innerHTML = `<div style="font-size:12px; color:#94a3b8;">No audit trail recorded.</div>`;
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

  // Open Manage Modal
  window.openTicketModal = function(id) {
    const tickets = DataStore.getTickets();
    const ticket = tickets.find(t => t.id === id);
    if (!ticket) return;

    activeTicketId = id;
    modalTicketTitle.textContent = ticket.title;
    modalTicketId.textContent = ticket.id;
    modalTicketRequester.textContent = `${ticket.memberName} (${ticket.memberEmail})`;
    modalTicketDesc.textContent = ticket.description;
    if (modalAdminNote) modalAdminNote.value = ticket.adminNote || '';
    if (modalReplyInput) modalReplyInput.value = '';
    modalTicketPriority.innerHTML = `<span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span> &bull; Category: <strong>${ticket.category}</strong>`;

    // Tags
    if (modalTagsContainer) {
      const tags = Array.isArray(ticket.tags) && ticket.tags.length ? ticket.tags : ['General'];
      modalTagsContainer.innerHTML = tags.map(t => `<span class="ticket-tag-pill">🏷️ ${escapeHtml(t)}</span>`).join('');
    }

    // Reset reply mode to public
    replyMode = 'public';
    if (replyModePublic) replyModePublic.classList.add('active');
    if (replyModePrivate) replyModePrivate.classList.remove('active');
    if (modalReplyInput) modalReplyInput.placeholder = 'Write a reply to the member...';

    // Attachment preview
    if (modalAttachmentBox && modalAttachmentImg) {
      if (ticket.attachment) {
        modalAttachmentImg.src = ticket.attachment;
        modalAttachmentImg.onclick = () => window.open(ticket.attachment, '_blank');
        modalAttachmentBox.style.display = 'block';
      } else {
        modalAttachmentBox.style.display = 'none';
      }
    }

    // Populate technician assignment dropdown
    if (modalAssignSelect) {
      const techs = ['Unassigned', ...DataStore.getTechnicians()];
      const currentAssigned = ticket.assignedTo || 'Unassigned';
      if (!techs.includes(currentAssigned)) techs.push(currentAssigned);
      modalAssignSelect.innerHTML = techs.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      modalAssignSelect.value = currentAssigned;
    }

    // Status dropdown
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
      `;
      modalStatusSelect.value = ticket.status;
    }

    // Auto-close countdown notice
    if (ticket.status === 'Resolved') {
      modalTimerNotice.style.display = 'block';
      modalCountdownText.textContent = DataStore.getRemainingAutoCloseTime(ticket) || 'Within 48 hours';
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
    ticketModal.classList.add('active');
  };

  // Send Reply from Admin Modal
  function sendAdminReply() {
    if (!activeTicketId || !modalReplyInput) return;
    const text = modalReplyInput.value.trim();
    if (!text) return;

    const sender = `${activeAdminName} (${activeAdminRole})`;
    const isPrivate = (replyMode === 'private');
    const updated = DataStore.addComment(activeTicketId, {
      sender,
      role: 'admin',
      text,
      isPrivate
    });
    if (updated) {
      modalReplyInput.value = '';
      renderModalComments(updated);
      renderModalAuditTimeline(updated);
      renderTickets();
      showToast(isPrivate ? '🔒 Private internal note added.' : 'Reply sent to member.');
    }
  }

  if (modalSendReplyBtn) {
    modalSendReplyBtn.addEventListener('click', sendAdminReply);
  }
  if (modalReplyInput) {
    modalReplyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendAdminReply();
      }
    });
  }

  // Print Ticket Dossier / Export PDF
  function printActiveTicket() {
    if (!activeTicketId) return;
    const tickets = DataStore.getTickets();
    const ticket = tickets.find(t => t.id === activeTicketId);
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
        <title>Support Ticket Report - ${ticket.id}</title>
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
            <div class="ticket-id">${ticket.id}</div>
            <div style="font-size:11px; color:#64748b;">Printed: ${DataStore.formatNow()}</div>
          </div>
        </div>

        <div class="grid">
          <div><strong>Title:</strong> ${escapeHtml(ticket.title)}</div>
          <div><strong>Status:</strong> <span class="badge">${ticket.status}</span></div>
          <div><strong>Category:</strong> ${escapeHtml(ticket.category)}</div>
          <div><strong>Priority:</strong> ${escapeHtml(ticket.priority)}</div>
          <div><strong>Requester:</strong> ${escapeHtml(ticket.memberName)} (${escapeHtml(ticket.memberEmail)})</div>
          <div><strong>Assigned To:</strong> ${escapeHtml(ticket.assignedTo || 'Unassigned')}</div>
          <div><strong>Created At:</strong> ${escapeHtml(ticket.createdAt)}</div>
          <div><strong>Last Updated:</strong> ${escapeHtml(ticket.updatedAt)}</div>
        </div>

        <div class="section-title">Problem Description</div>
        <div class="box">${escapeHtml(ticket.description)}</div>

        ${ticket.adminNote ? `
          <div class="section-title">Resolution / Technician Note</div>
          <div class="box" style="background:#eff6ff; border-color:#bfdbfe;">${escapeHtml(ticket.adminNote)}</div>
        ` : ''}

        ${commentsHtml ? `
          <div class="section-title">Conversation History</div>
          ${commentsHtml}
        ` : ''}

        <div class="section-title">Audit Trail & Timeline</div>
        <ul style="padding-left: 20px;">${auditHtml}</ul>

        ${ticket.feedback ? `
          <div class="section-title">Verified Member Feedback</div>
          <div class="box" style="background:#fefce8; border-color:#fef08a;">
            <strong>Rating:</strong> ${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)} (${ticket.feedback.rating}/5)<br>
            <em>"${escapeHtml(ticket.feedback.comment)}"</em>
          </div>
        ` : ''}

        <div style="margin-top: 30px; text-align: center;" class="no-print">
          <button onclick="window.print()" style="padding: 10px 20px; font-size: 14px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer;">🖨️ Print Dossier</button>
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
    setTimeout(() => {
      printWin.focus();
    }, 250);
  }

  if (modalPrintBtn) {
    modalPrintBtn.addEventListener('click', printActiveTicket);
  }

  // Close Modal
  function closeModal() {
    ticketModal.classList.remove('active');
    activeTicketId = null;
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalCancelBtn.addEventListener('click', closeModal);

  // Update Status, Assignment & Note
  modalSaveBtn.addEventListener('click', () => {
    if (!activeTicketId) return;
    const newStatus = modalStatusSelect.value;
    const adminNote = modalAdminNote ? modalAdminNote.value : '';
    const assignedTo = modalAssignSelect ? modalAssignSelect.value : undefined;
    DataStore.updateTicketStatus(activeTicketId, newStatus, adminNote, assignedTo);
    const id = activeTicketId;
    closeModal();
    renderDashboard();
    renderNotifications();
    const displayStatus = newStatus === 'In Progress' ? 'In Process' : newStatus;
    showToast(`Ticket ${id} updated to ${displayStatus}`);
  });

  // Delete Ticket
  if (modalDeleteBtn) {
    modalDeleteBtn.addEventListener('click', () => {
      if (!activeTicketId) return;
      if (!confirm(`Are you sure you want to permanently delete ticket ${activeTicketId}?`)) return;
      const id = activeTicketId;
      DataStore.deleteTicket(id);
      closeModal();
      renderDashboard();
      renderNotifications();
      showToast(`Ticket ${id} deleted.`);
    });
  }

  // Copy Ticket ID helper
  window.copyTicketId = function(ticketId, event) {
    if (event) event.stopPropagation();
    DataStore.copyToClipboard(ticketId).then(() => {
      DataStore.playSound('copy');
      showToast(`📋 Copied Ticket ID ${ticketId} to clipboard!`);
    }).catch(() => {
      showToast(`Copied ${ticketId}`);
    });
  };

  const modalCopyIdBtn = document.getElementById('modalCopyIdBtn');
  if (modalCopyIdBtn) {
    modalCopyIdBtn.addEventListener('click', () => {
      if (activeTicketId) window.copyTicketId(activeTicketId);
    });
  }

  // Keyboard Shortcuts Modal Elements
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

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

    // Escape closes modals
    if (e.key === 'Escape') {
      closeModal();
      closeShortcutsModal();
      if (addMemberModal) addMemberModal.classList.remove('active');
      if (adminNotifDropdown) adminNotifDropdown.classList.remove('show');
      return;
    }

    // Ctrl + K or / to focus search
    if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
      e.preventDefault();
      if (ticketSearch) {
        ticketSearch.focus();
        ticketSearch.select();
      }
      return;
    }

    // Alt + T to toggle theme
    if (e.altKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      DataStore.toggleTheme();
      renderCharts();
      return;
    }

    // Alt + S to toggle sound
    if (e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      const enabled = DataStore.toggleSound();
      DataStore.applySoundButtonState('soundToggleBtn');
      showToast(enabled ? '🔊 Audio chime alerts enabled' : '🔇 Audio chime alerts muted');
      return;
    }

    // Don't trigger single-letter shortcuts when typing in inputs
    if (isTyping) return;

    // ? to open shortcuts modal
    if (e.key === '?' || (e.shiftKey && e.key === '/')) {
      e.preventDefault();
      if (shortcutsModal && shortcutsModal.classList.contains('active')) {
        closeShortcutsModal();
      } else {
        openShortcutsModal();
      }
      return;
    }

    // R to refresh
    if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      renderDashboard();
      renderNotifications();
      DataStore.playSound('chime');
      showToast('Dashboard data refreshed');
      return;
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
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[m]);
  }
});
