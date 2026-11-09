document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const ticketsTableBody = document.getElementById('ticketsTableBody');
  const finishedTableBody = document.getElementById('finishedTableBody');
  const membersTableBody = document.getElementById('membersTableBody');
  const ticketSearch = document.getElementById('ticketSearch');
  const finishedSearch = document.getElementById('finishedSearch');
  const statusFilter = document.getElementById('statusFilter');
  const priorityFilter = document.getElementById('priorityFilter');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');
  const brandTitle = document.getElementById('brandTitle');

  // Stat Card Elements
  const runningTasksCountEl = document.getElementById('runningTasksCount');
  const openCountEl = document.getElementById('openTicketsCount');
  const inProgressCountEl = document.getElementById('inProgressTicketsCount');
  const resolvedCountEl = document.getElementById('resolvedTicketsCount');
  const closedCountEl = document.getElementById('closedTicketsCount');
  const avgRatingEl = document.getElementById('avgRating');
  const reviewCountNotice = document.getElementById('reviewCountNotice');

  // Stat Cards (clickable shortcuts)
  const cardRunning = document.getElementById('cardRunning');
  const cardOpen = document.getElementById('cardOpen');
  const cardInProgress = document.getElementById('cardInProgress');
  const cardResolved = document.getElementById('cardResolved');
  const cardClosed = document.getElementById('cardClosed');

  // Modal Elements
  const ticketModal = document.getElementById('ticketModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  const modalSaveBtn = document.getElementById('modalSaveBtn');
  const modalTicketTitle = document.getElementById('modalTicketTitle');
  const modalTicketId = document.getElementById('modalTicketId');
  const modalTicketRequester = document.getElementById('modalTicketRequester');
  const modalTicketDesc = document.getElementById('modalTicketDesc');
  const modalStatusSelect = document.getElementById('modalStatusSelect');
  const modalTicketPriority = document.getElementById('modalTicketPriority');
  const modalFeedbackSection = document.getElementById('modalFeedbackSection');
  const modalFeedbackRating = document.getElementById('modalFeedbackRating');
  const modalFeedbackComment = document.getElementById('modalFeedbackComment');
  const modalTimerNotice = document.getElementById('modalTimerNotice');
  const modalCountdownText = document.getElementById('modalCountdownText');

  // Settings
  const settingsForm = document.getElementById('settingsForm');
  const settingSystemName = document.getElementById('settingSystemName');
  const settingSupportEmail = document.getElementById('settingSupportEmail');
  const settingAutoAssign = document.getElementById('settingAutoAssign');
  const settingNotifications = document.getElementById('settingNotifications');
  const settingAllowReg = document.getElementById('settingAllowReg');
  const settingSlaHigh = document.getElementById('settingSlaHigh');
  const settingSlaMed = document.getElementById('settingSlaMed');
  const settingSlaLow = document.getElementById('settingSlaLow');

  let activeTicketId = null;

  // Initialize
  initSettings();
  renderDashboard();

  // Auto-refresh countdown timers and auto-close check every 15s
  setInterval(() => {
    DataStore.checkAutoClose();
    renderStats();
    renderTickets();
    renderFinishedTickets();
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
  if (cardRunning) {
    cardRunning.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'RUNNING';
      renderTickets();
    });
  }

  if (cardOpen) {
    cardOpen.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'Open';
      renderTickets();
    });
  }

  if (cardInProgress) {
    cardInProgress.addEventListener('click', () => {
      switchTab('ticketsTab');
      statusFilter.value = 'In Progress';
      renderTickets();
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
      switchTab('finishedTab');
      renderFinishedTickets();
    });
  }

  // Filter & Search events
  ticketSearch.addEventListener('input', renderTickets);
  statusFilter.addEventListener('change', renderTickets);
  priorityFilter.addEventListener('change', renderTickets);
  if (finishedSearch) {
    finishedSearch.addEventListener('input', renderFinishedTickets);
  }

  refreshBtn.addEventListener('click', () => {
    renderDashboard();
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
    settingNotifications.checked = settings.emailNotifications;
    settingAllowReg.checked = settings.allowMemberRegistration;
    settingSlaHigh.value = settings.slaHoursHigh || 4;
    settingSlaMed.value = settings.slaHoursMedium || 24;
    settingSlaLow.value = settings.slaHoursLow || 48;
  }

  // Handle settings form save
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const updated = {
      systemName: settingSystemName.value.trim(),
      supportEmail: settingSupportEmail.value.trim(),
      autoAssign: settingAutoAssign.checked,
      emailNotifications: settingNotifications.checked,
      allowMemberRegistration: settingAllowReg.checked,
      slaHoursHigh: Number(settingSlaHigh.value),
      slaHoursMedium: Number(settingSlaMed.value),
      slaHoursLow: Number(settingSlaLow.value)
    };
    DataStore.saveSettings(updated);
    brandTitle.textContent = updated.systemName;
    showToast('System settings updated successfully!');
  });

  function renderDashboard() {
    renderStats();
    renderTickets();
    renderFinishedTickets();
    renderMembers();
  }

  function renderStats() {
    const tickets = DataStore.getTickets();
    
    // Only running / active tasks (Pending/Open + In Progress)
    const runningCount = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length;
    const openCount = tickets.filter(t => t.status === 'Open').length;
    const inProgCount = tickets.filter(t => t.status === 'In Progress').length;
    
    // SEPARATED: Resolved vs Closed
    const resolvedCount = tickets.filter(t => t.status === 'Resolved').length;
    const closedCount = tickets.filter(t => t.status === 'Closed').length;

    const ratedTickets = tickets.filter(t => t.feedback && t.feedback.rating);
    const avg = ratedTickets.length 
      ? (ratedTickets.reduce((sum, t) => sum + t.feedback.rating, 0) / ratedTickets.length).toFixed(1)
      : '5.0';

    if (runningTasksCountEl) runningTasksCountEl.textContent = runningCount;
    if (openCountEl) openCountEl.textContent = openCount;
    if (inProgressCountEl) inProgressCountEl.textContent = inProgCount;
    if (resolvedCountEl) resolvedCountEl.textContent = resolvedCount;
    if (closedCountEl) closedCountEl.textContent = closedCount;
    if (avgRatingEl) avgRatingEl.textContent = `${avg} ★`;
    if (reviewCountNotice) reviewCountNotice.textContent = `(${ratedTickets.length} verified review${ratedTickets.length === 1 ? '' : 's'})`;
  }

  function renderTickets() {
    const query = ticketSearch.value.trim().toLowerCase();
    const statusVal = statusFilter.value;
    const priorityVal = priorityFilter.value;

    let tickets = DataStore.getTickets();

    if (statusVal === 'RUNNING') {
      tickets = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress');
    } else if (statusVal !== 'ALL') {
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

    if (tickets.length === 0) {
      ticketsTableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:30px; color:#64748b;">No matching tickets found.</td></tr>`;
      return;
    }

    ticketsTableBody.innerHTML = tickets.map(ticket => {
      const statusClass = getStatusClass(ticket.status);
      const priorityClass = `priority-${ticket.priority.toLowerCase()}`;
      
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

      // If status is Resolved, show 48-hour countdown timer
      let statusHtml = `<span class="badge ${statusClass}">${ticket.status}</span>`;
      if (ticket.status === 'Resolved') {
        const remaining = DataStore.getRemainingAutoCloseTime(ticket);
        statusHtml += `
          <div style="font-size:11px; color:#059669; font-weight:600; margin-top:4px;" title="Auto-closes in 48 hours unless reactivated">
            ⏳ ${remaining || 'Within 48h'}
          </div>
        `;
      }

      return `
        <tr>
          <td><strong style="color:var(--primary);">${ticket.id}</strong></td>
          <td>
            <div style="font-weight:600; color:#0f172a;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)} &bull; ${escapeHtml(ticket.description.substring(0, 48))}...</div>
          </td>
          <td>
            <div style="font-weight:500;">${escapeHtml(ticket.memberName || 'Member')}</div>
            <div style="font-size:11px; color:#64748b;">${escapeHtml(ticket.memberEmail)}</div>
          </td>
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

  // Render All-Time Finished (Closed) Tickets tab
  function renderFinishedTickets() {
    if (!finishedTableBody) return;
    const query = finishedSearch ? finishedSearch.value.trim().toLowerCase() : '';
    let tickets = DataStore.getTickets().filter(t => t.status === 'Closed');

    if (query) {
      tickets = tickets.filter(t => 
        t.title.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        (t.memberName && t.memberName.toLowerCase().includes(query)) ||
        (t.memberEmail && t.memberEmail.toLowerCase().includes(query)) ||
        t.category.toLowerCase().includes(query)
      );
    }

    if (tickets.length === 0) {
      finishedTableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:35px; color:#64748b;">No closed/finished tickets archived yet.</td></tr>`;
      return;
    }

    finishedTableBody.innerHTML = tickets.map(ticket => {
      let feedbackHtml = '<span style="color:#94a3b8; font-size:12px;">No review</span>';
      if (ticket.feedback) {
        feedbackHtml = `
          <div>
            <span class="stars">${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)}</span>
            <div style="font-size:11px; color:#475569;" title="${escapeHtml(ticket.feedback.comment)}">
              "${escapeHtml(ticket.feedback.comment)}"
            </div>
          </div>
        `;
      }

      return `
        <tr>
          <td><strong style="color:var(--text-muted);">${ticket.id}</strong></td>
          <td>
            <div style="font-weight:600; color:#0f172a;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)}</div>
          </td>
          <td>
            <div style="font-weight:500;">${escapeHtml(ticket.memberName || 'Member')}</div>
            <div style="font-size:11px; color:#64748b;">${escapeHtml(ticket.memberEmail)}</div>
          </td>
          <td><span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span></td>
          <td><span class="badge badge-closed">🏁 Finished</span></td>
          <td style="font-size:12px; color:#64748b;">${ticket.updatedAt || ticket.createdAt}</td>
          <td>${feedbackHtml}</td>
          <td>
            <button class="action-btn" onclick="openTicketModal('${ticket.id}')">View / Reopen</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderMembers() {
    const tickets = DataStore.getTickets();
    const membersMap = {};

    tickets.forEach(t => {
      const email = t.memberEmail || 'unknown@company.com';
      if (!membersMap[email]) {
        membersMap[email] = {
          name: t.memberName || 'Member User',
          email: email,
          count: 0
        };
      }
      membersMap[email].count++;
    });

    const members = Object.values(membersMap);
    if (!members.length) {
      membersTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:20px; color:#64748b;">No registered members.</td></tr>`;
      return;
    }

    membersTableBody.innerHTML = members.map(m => `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td>${escapeHtml(m.email)}</td>
        <td><span class="brand-badge member">Standard Member</span></td>
        <td><strong>${m.count}</strong> tickets</td>
        <td><span class="badge badge-resolved">Active</span></td>
      </tr>
    `).join('');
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
    modalTicketPriority.innerHTML = `<span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span> &bull; Category: <strong>${ticket.category}</strong>`;

    // Status dropdown options: Admin can set up to Resolved
    if (ticket.status === 'Closed') {
      modalStatusSelect.innerHTML = `
        <option value="Closed" selected>Closed (Finished Archive)</option>
        <option value="In Progress">Reopen (In Progress)</option>
        <option value="Open">Reopen (Open)</option>
      `;
      modalStatusSelect.value = 'Closed';
    } else {
      modalStatusSelect.innerHTML = `
        <option value="Open">Pending / Open</option>
        <option value="In Progress">In Progress</option>
        <option value="Resolved">Resolved (Starts 48h Auto-Close Timer)</option>
      `;
      modalStatusSelect.value = ticket.status;
    }

    // Auto-close countdown notice in modal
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

    ticketModal.classList.add('active');
  };

  // Close Modal
  function closeModal() {
    ticketModal.classList.remove('active');
    activeTicketId = null;
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalCancelBtn.addEventListener('click', closeModal);

  // Update Status
  modalSaveBtn.addEventListener('click', () => {
    if (!activeTicketId) return;
    const newStatus = modalStatusSelect.value;
    DataStore.updateTicketStatus(activeTicketId, newStatus);
    closeModal();
    renderDashboard();
    showToast(`Ticket ${activeTicketId} updated to ${newStatus}`);
  });

  function getStatusClass(status) {
    switch (status) {
      case 'Open': return 'badge-open';
      case 'In Progress': return 'badge-progress';
      case 'Resolved': return 'badge-resolved';
      case 'Closed': return 'badge-closed';
      default: return 'badge-open';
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
