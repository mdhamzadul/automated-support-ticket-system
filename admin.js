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
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');
  const brandTitle = document.getElementById('brandTitle');

  // Add Member Modal Elements
  const openAddMemberBtn = document.getElementById('openAddMemberBtn');
  const addMemberModal = document.getElementById('addMemberModal');
  const closeAddMemberBtn = document.getElementById('closeAddMemberBtn');
  const cancelAddMemberBtn = document.getElementById('cancelAddMemberBtn');
  const addMemberForm = document.getElementById('addMemberForm');

  // Stat Card Elements
  const pendingCountEl = document.getElementById('pendingTicketsCount');
  const processTasksCountEl = document.getElementById('processTasksCount');
  const resolvedCountEl = document.getElementById('resolvedTicketsCount');
  const closedCountEl = document.getElementById('closedTicketsCount');
  const avgRatingEl = document.getElementById('avgRating');
  const reviewCountNotice = document.getElementById('reviewCountNotice');

  // Stat Cards (clickable shortcuts)
  const cardPending = document.getElementById('cardPending');
  const cardProcess = document.getElementById('cardProcess');
  const cardResolved = document.getElementById('cardResolved');
  const cardClosed = document.getElementById('cardClosed');

  // Modal Elements
  const ticketModal = document.getElementById('ticketModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  const modalSaveBtn = document.getElementById('modalSaveBtn');
  const modalDeleteBtn = document.getElementById('modalDeleteBtn');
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
  const saveSlaBtn = document.getElementById('saveSlaBtn');

  let activeTicketId = null;

  // Initialize
  DataStore.applyTheme();
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
  }
  initSettings();
  renderDashboard();

  // Instant cross-tab sync when member/admin changes data in another tab
  window.addEventListener('storage', () => {
    DataStore.applyTheme();
    initSettings();
    renderDashboard();
  });

  // Auto-refresh countdown timers and auto-close check every 15s
  setInterval(() => {
    DataStore.checkAutoClose();
    renderStats();
    renderTickets();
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

  // Shared helper to persist both general and SLA settings
  function saveAllSettings(message) {
    const updated = {
      systemName: settingSystemName.value.trim(),
      supportEmail: settingSupportEmail.value.trim(),
      autoAssign: settingAutoAssign.checked,
      emailNotifications: settingNotifications.checked,
      allowMemberRegistration: settingAllowReg.checked,
      slaHoursHigh: Math.max(1, Number(settingSlaHigh.value) || 4),
      slaHoursMedium: Math.max(1, Number(settingSlaMed.value) || 24),
      slaHoursLow: Math.max(1, Number(settingSlaLow.value) || 48)
    };
    DataStore.saveSettings(updated);
    brandTitle.textContent = updated.systemName;
    renderTickets();
    showToast(message || 'System settings updated successfully!');
  }

  // Handle settings form save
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
  }

  function renderStats() {
    const tickets = DataStore.getTickets();
    
    // Pending tasks (strictly Pending)
    const pendingCount = tickets.filter(t => t.status === 'Pending').length;
    // Process tasks (strictly In Progress / In Process tasks)
    const processCount = tickets.filter(t => t.status === 'In Progress').length;
    // Resolved tasks
    const resolvedCount = tickets.filter(t => t.status === 'Resolved').length;
    // Closed / Finished tasks
    const closedCount = tickets.filter(t => t.status === 'Closed').length;

    const ratedTickets = tickets.filter(t => t.feedback && t.feedback.rating);
    const avgDisplay = ratedTickets.length 
      ? `${(ratedTickets.reduce((sum, t) => sum + t.feedback.rating, 0) / ratedTickets.length).toFixed(1)} ★`
      : 'No ratings yet';

    if (pendingCountEl) pendingCountEl.textContent = pendingCount;
    if (processTasksCountEl) processTasksCountEl.textContent = processCount;
    if (resolvedCountEl) resolvedCountEl.textContent = resolvedCount;
    if (closedCountEl) closedCountEl.textContent = closedCount;
    if (tabTicketCount) tabTicketCount.textContent = tickets.length;
    if (avgRatingEl) avgRatingEl.textContent = avgDisplay;
    if (reviewCountNotice) reviewCountNotice.textContent = `(${ratedTickets.length} verified review${ratedTickets.length === 1 ? '' : 's'})`;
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

      // Status badge + 48h countdown (Resolved) or SLA indicator (Pending / In Process)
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

      return `
        <tr>
          <td><strong style="color:var(--primary);">${ticket.id}</strong></td>
          <td>
            <div style="font-weight:600;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)} &bull; ${escapeHtml(ticket.description.substring(0, 48))}...${metaBadges ? ` &bull; <span style="color:var(--primary); font-weight:600;">${metaBadges}</span>` : ''}</div>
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
    modalCommentsThread.innerHTML = comments.map(c => `
      <div class="comment-item ${c.role === 'admin' ? 'admin' : 'member'}">
        <div class="comment-meta">${escapeHtml(c.sender)} &bull; ${escapeHtml(c.time)}</div>
        <div>${escapeHtml(c.text)}</div>
      </div>
    `).join('');
    modalCommentsThread.scrollTop = modalCommentsThread.scrollHeight;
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

    // Status dropdown options: Admin can set up to Resolved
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

    renderModalComments(ticket);
    ticketModal.classList.add('active');
  };

  // Send Reply from Admin Modal
  function sendAdminReply() {
    if (!activeTicketId || !modalReplyInput) return;
    const text = modalReplyInput.value.trim();
    if (!text) return;

    const assignedTech = modalAssignSelect && modalAssignSelect.value !== 'Unassigned' ? modalAssignSelect.value : 'Support Team';
    const updated = DataStore.addComment(activeTicketId, {
      sender: assignedTech,
      role: 'admin',
      text
    });
    if (updated) {
      modalReplyInput.value = '';
      renderModalComments(updated);
      renderTickets();
      showToast('Reply sent to member.');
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
      showToast(`Ticket ${id} deleted.`);
    });
  }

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
