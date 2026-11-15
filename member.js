document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const activeTicketsList = document.getElementById('activeTicketsList');
  const olderTicketsTableBody = document.getElementById('olderTicketsTableBody');
  const olderSearchInput = document.getElementById('olderSearchInput');
  const memberActiveCount = document.getElementById('memberActiveCount');
  const memberResolvedCount = document.getElementById('memberResolvedCount');
  const memberTotalCount = document.getElementById('memberTotalCount');
  const memberActiveTabCount = document.getElementById('memberActiveTabCount');
  const memberOlderTabCount = document.getElementById('memberOlderTabCount');
  const brandTitle = document.getElementById('brandTitle');
  const logoutBtn = document.getElementById('logoutBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');

  // Member user info (loaded from logged-in session or fallback)
  const currentUser = DataStore.getCurrentUser();
  const memberEmail = (currentUser && currentUser.role !== 'admin' && currentUser.email) ? currentUser.email : 'alex@company.com';
  const matchedMember = DataStore.findMemberByEmail(memberEmail);
  const memberName = (matchedMember && matchedMember.name) || (currentUser && currentUser.name) || 'Alex Rivera';

  // Update header profile display
  const memberDisplayNameEl = document.getElementById('memberDisplayName');
  const memberEmailDisplayEl = document.getElementById('memberEmailDisplay');
  const avatarEl = document.querySelector('.user-avatar');
  if (memberDisplayNameEl) memberDisplayNameEl.textContent = memberName;
  if (memberEmailDisplayEl) memberEmailDisplayEl.textContent = memberEmail;
  if (avatarEl) {
    const initials = memberName.split(' ').map(part => part[0]).join('').substring(0, 2).toUpperCase();
    avatarEl.textContent = initials || 'MB';
  }

  // Create Modal Elements
  const openCreateModalBtn = document.getElementById('openCreateModalBtn');
  const createTicketModal = document.getElementById('createTicketModal');
  const closeCreateModalBtn = document.getElementById('closeCreateModalBtn');
  const cancelCreateModalBtn = document.getElementById('cancelCreateModalBtn');
  const createTicketForm = document.getElementById('createTicketForm');
  const ticketDescriptionInput = document.getElementById('ticketDescription');
  const descCharCount = document.getElementById('descCharCount');
  const ticketAttachmentInput = document.getElementById('ticketAttachment');
  const attachmentPreviewImg = document.getElementById('attachmentPreviewImg');
  let pendingAttachmentDataUrl = null;

  // Feedback Modal Elements
  const feedbackModal = document.getElementById('feedbackModal');
  const closeFeedbackModalBtn = document.getElementById('closeFeedbackModalBtn');
  const cancelFeedbackModalBtn = document.getElementById('cancelFeedbackModalBtn');
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackTicketSummary = document.getElementById('feedbackTicketSummary');
  const starRatingContainer = document.getElementById('starRatingContainer');
  const selectedRatingInput = document.getElementById('selectedRating');
  const feedbackComments = document.getElementById('feedbackComments');

  // Reactivate Modal Elements
  const reactivateModal = document.getElementById('reactivateModal');
  const closeReactivateModalBtn = document.getElementById('closeReactivateModalBtn');
  const cancelReactivateModalBtn = document.getElementById('cancelReactivateModalBtn');
  const reactivateForm = document.getElementById('reactivateForm');
  const reactivateTicketSummary = document.getElementById('reactivateTicketSummary');
  const reactivateReason = document.getElementById('reactivateReason');

  let activeFeedbackTicketId = null;
  let activeReactivateTicketId = null;

  // Initialize
  DataStore.applyTheme();
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
  }
  initSettings();
  renderDashboard();

  // Instant cross-tab sync when admin updates status or notes
  window.addEventListener('storage', () => {
    DataStore.applyTheme();
    initSettings();
    renderDashboard();
  });

  // Periodic check for auto-close updates (skip if user is typing a reply)
  setInterval(() => {
    DataStore.checkAutoClose();
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains('member-reply-input')) {
      return;
    }
    renderDashboard();
  }, 15000);

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  function switchTab(tabId) {
    tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    tabPanes.forEach(p => p.classList.toggle('active', p.id === tabId));
  }

  logoutBtn.addEventListener('click', () => {
    DataStore.logout();
  });

  olderSearchInput.addEventListener('input', renderOlderTickets);

  function initSettings() {
    const settings = DataStore.getSettings();
    if (settings && settings.systemName) {
      brandTitle.textContent = settings.systemName;
    }
  }

  function renderDashboard() {
    const tickets = DataStore.getMemberTickets(memberEmail);
    const activeTickets = tickets.filter(t => t.status === 'Pending' || t.status === 'In Progress');
    const resolvedTickets = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');

    memberActiveCount.textContent = activeTickets.length;
    memberResolvedCount.textContent = resolvedTickets.length;
    memberTotalCount.textContent = tickets.length;
    if (memberActiveTabCount) memberActiveTabCount.textContent = activeTickets.length;
    if (memberOlderTabCount) memberOlderTabCount.textContent = resolvedTickets.length;

    renderActiveTickets(activeTickets);
    renderOlderTickets();
  }

  // Render Active Tickets with visual progress status bar
  function renderActiveTickets(tickets) {
    if (!tickets.length) {
      activeTicketsList.innerHTML = `
        <div style="text-align:center; padding: 40px 20px; color:#64748b;">
          <div style="font-size: 36px; margin-bottom: 8px;">🎉</div>
          <h3>All caught up!</h3>
          <p style="font-size: 13px; margin-top: 4px;">You have no active unresolved support tickets right now.</p>
        </div>
      `;
      return;
    }

    activeTicketsList.innerHTML = tickets.map(ticket => {
      const isProgress = ticket.status === 'In Progress';
      const isResolved = ticket.status === 'Resolved' || ticket.status === 'Closed';
      const comments = Array.isArray(ticket.comments) ? ticket.comments : [];

      return `
        <div style="border: 1px solid var(--border); border-radius: 8px; padding: 18px; margin-bottom: 16px; background: var(--bg-card); color: var(--text-dark);">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
            <div>
              <span style="font-size:12px; font-weight:700; color:var(--primary); margin-right:8px;">${ticket.id}</span>
              <span class="badge ${ticket.status === 'In Progress' ? 'badge-progress' : 'badge-open'}">${ticket.status === 'In Progress' ? 'In Process' : 'Pending'}</span>
              <h3 style="font-size: 16px; margin-top: 6px;">${escapeHtml(ticket.title)}</h3>
            </div>
            <span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority} Priority</span>
          </div>

          <p style="font-size:13.5px; color:var(--text-muted); margin-bottom: 14px; line-height: 1.4; white-space: pre-line;">
            ${escapeHtml(ticket.description)}
          </p>

          ${ticket.attachment ? `
            <div style="margin-bottom: 12px;">
              <img src="${ticket.attachment}" class="attachment-preview" alt="Attached screenshot" onclick="window.open('${ticket.attachment}', '_blank')" title="Click to view full size">
            </div>
          ` : ''}

          ${ticket.adminNote ? `
            <div style="background:#eff6ff; border-left:3px solid #2563eb; padding:10px 12px; border-radius:6px; font-size:13px; color:#1e3a8a; margin-bottom:14px;">
              <strong>💬 Support Team Note:</strong> ${escapeHtml(ticket.adminNote)}
            </div>
          ` : ''}

          <div style="font-size:12px; color:var(--text-muted); margin-bottom: 12px;">
            <strong>Category:</strong> ${escapeHtml(ticket.category)} &bull; 
            <strong>Assigned To:</strong> ${escapeHtml(ticket.assignedTo || 'Pending Assignment')} &bull; 
            <strong>Created:</strong> ${ticket.createdAt} &bull; 
            <strong>Last Updated:</strong> ${ticket.updatedAt}
          </div>

          <!-- Real-Time Progress Timeline -->
          <div style="background:var(--bg-main); border-radius:6px; padding:12px 14px; border:1px solid var(--border); margin-bottom:12px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:8px;">
              Live Resolution Status
            </div>
            <div class="ticket-timeline">
              <div class="timeline-step completed">
                <span>✔</span> Ticket Submitted
              </div>
              <div class="timeline-divider completed"></div>
              
              <div class="timeline-step ${ticket.status === 'Pending' ? 'current' : 'completed'}">
                <span>${ticket.status === 'Pending' ? '⏳' : '✔'}</span> Pending Review
              </div>
              <div class="timeline-divider ${isProgress || isResolved ? 'completed' : ''}"></div>

              <div class="timeline-step ${isProgress ? 'current' : (isResolved ? 'completed' : '')}">
                <span>${isProgress ? '⚙️' : (isResolved ? '✔' : '○')}</span> In Process
              </div>
              <div class="timeline-divider ${isResolved ? 'completed' : ''}"></div>

              <div class="timeline-step ${isResolved ? 'completed' : ''}">
                <span>${isResolved ? '✔' : '○'}</span> Resolved
              </div>
            </div>
          </div>

          <!-- Conversation & Replies -->
          <div>
            ${comments.length ? `
              <div class="comment-thread">
                ${comments.map(c => `
                  <div class="comment-item ${c.role === 'admin' ? 'admin' : 'member'}">
                    <div class="comment-meta">${escapeHtml(c.sender)} &bull; ${escapeHtml(c.time)}</div>
                    <div>${escapeHtml(c.text)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <div style="display:flex; gap:8px;">
              <input type="text" class="search-input member-reply-input" id="replyInput-${ticket.id}" placeholder="Reply to support technician..." style="flex:1;" onkeydown="if(event.key==='Enter'){event.preventDefault(); sendMemberReply('${ticket.id}');}">
              <button type="button" class="btn-secondary" style="padding: 6px 12px; font-size: 12.5px;" onclick="sendMemberReply('${ticket.id}')">Send Reply</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  window.sendMemberReply = function(ticketId) {
    const input = document.getElementById(`replyInput-${ticketId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    DataStore.addComment(ticketId, {
      sender: memberName,
      role: 'member',
      text
    });
    renderDashboard();
    showToast('Reply sent to support team.');
  };

  // Render Older Tickets & Past History
  function renderOlderTickets() {
    const query = olderSearchInput ? olderSearchInput.value.trim().toLowerCase() : '';
    let tickets = DataStore.getMemberTickets(memberEmail);
    // Include resolved, closed, or all older tickets
    let older = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');

    if (query) {
      older = older.filter(t => 
        t.title.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query)
      );
    }

    if (!older.length) {
      olderTicketsTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">No older resolved tickets found.</td></tr>`;
      return;
    }

    olderTicketsTableBody.innerHTML = older.map(ticket => {
      let feedbackDisplay = '';
      let actionButtons = [];

      // Feedback display
      if (ticket.feedback) {
        feedbackDisplay = `
          <div>
            <span class="stars">${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)}</span>
            <div style="font-size:11px; color:#64748b;">"${escapeHtml(ticket.feedback.comment)}"</div>
          </div>
        `;
      } else {
        feedbackDisplay = `<span style="color:#94a3b8; font-size:12px;">Not given yet</span>`;
        actionButtons.push(`<button class="action-btn feedback-btn" onclick="openFeedbackModal('${ticket.id}')">⭐ Rate & Feedback</button>`);
      }

      // Status display with Countdown if Resolved
      let statusHtml = '';
      if (ticket.status === 'Resolved') {
        const remaining = DataStore.getRemainingAutoCloseTime(ticket);
        statusHtml = `
          <span class="badge badge-resolved">Resolved</span>
          <div style="font-size:11px; color:#059669; font-weight:600; margin-top:3px;" title="Auto-closes if no reactivation occurs">
            ⏳ ${remaining || 'Within 48h'}
          </div>
        `;
        // Member can reactivate if problem persists
        actionButtons.push(`
          <button class="action-btn" style="background:#fff7ed; border-color:#fed7aa; color:#c2410c; margin-top:4px;" onclick="openReactivateModal('${ticket.id}')" title="Reopen if issue persists">
            🔄 Reopen Issue
          </button>
        `);
      } else {
        statusHtml = `<span class="badge badge-closed">🏁 Closed (Finished)</span>`;
      }

      return `
        <tr>
          <td><strong style="color:var(--primary);">${ticket.id}</strong></td>
          <td>
            <div style="font-weight:600;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)}</div>
            ${ticket.adminNote ? `<div style="font-size:11.5px; color:#1e40af; margin-top:3px;">💬 ${escapeHtml(ticket.adminNote)}</div>` : ''}
          </td>
          <td><span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span></td>
          <td>${statusHtml}</td>
          <td style="font-size:12px; color:#64748b;">${ticket.updatedAt}</td>
          <td>${feedbackDisplay}</td>
          <td>
            <div style="display:flex; flex-direction:column; gap:4px;">
              ${actionButtons.length ? actionButtons.join('') : '<span style="font-size:12px; color:#059669; font-weight:600;">✓ Completed</span>'}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Create Ticket Modal open/close
  openCreateModalBtn.addEventListener('click', () => {
    createTicketModal.classList.add('active');
  });

  function closeCreateModal() {
    createTicketModal.classList.remove('active');
    createTicketForm.reset();
    if (descCharCount) descCharCount.textContent = '0 / 1000';
    pendingAttachmentDataUrl = null;
    if (attachmentPreviewImg) {
      attachmentPreviewImg.src = '';
      attachmentPreviewImg.style.display = 'none';
    }
  }

  if (ticketDescriptionInput && descCharCount) {
    ticketDescriptionInput.addEventListener('input', () => {
      descCharCount.textContent = `${ticketDescriptionInput.value.length} / 1000`;
    });
  }

  if (ticketAttachmentInput) {
    ticketAttachmentInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) {
        pendingAttachmentDataUrl = null;
        if (attachmentPreviewImg) attachmentPreviewImg.style.display = 'none';
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 800;
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          pendingAttachmentDataUrl = canvas.toDataURL('image/jpeg', 0.75);
          if (attachmentPreviewImg) {
            attachmentPreviewImg.src = pendingAttachmentDataUrl;
            attachmentPreviewImg.style.display = 'block';
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  closeCreateModalBtn.addEventListener('click', closeCreateModal);
  cancelCreateModalBtn.addEventListener('click', closeCreateModal);

  // Submit New Ticket
  createTicketForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('ticketTitle').value.trim();
    const category = document.getElementById('ticketCategory').value;
    const priority = document.getElementById('ticketPriority').value;
    const description = document.getElementById('ticketDescription').value.trim();

    if (!title || !description) return;

    const newTicket = DataStore.createTicket({
      title,
      category,
      priority,
      description,
      memberEmail,
      memberName,
      attachment: pendingAttachmentDataUrl
    });

    closeCreateModal();
    renderDashboard();
    switchTab('activeTicketsPane');
    showToast(`Ticket #${newTicket.id} created! Our team is on it.`);
  });

  // Feedback Modal Logic
  window.openFeedbackModal = function(ticketId) {
    const tickets = DataStore.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    activeFeedbackTicketId = ticketId;
    feedbackTicketSummary.textContent = `${ticket.id}: ${ticket.title}`;
    selectedRatingInput.value = '5';
    updateStarSelection(5);
    feedbackComments.value = '';
    feedbackModal.classList.add('active');
  };

  function closeFeedbackModal() {
    feedbackModal.classList.remove('active');
    activeFeedbackTicketId = null;
  }

  closeFeedbackModalBtn.addEventListener('click', closeFeedbackModal);
  cancelFeedbackModalBtn.addEventListener('click', closeFeedbackModal);

  // Star Rating Click & Hover Logic
  starRatingContainer.querySelectorAll('span').forEach(star => {
    star.addEventListener('mouseenter', () => {
      updateStarSelection(star.dataset.value);
    });
    star.addEventListener('click', () => {
      const val = star.dataset.value;
      selectedRatingInput.value = val;
      updateStarSelection(val);
    });
  });

  starRatingContainer.addEventListener('mouseleave', () => {
    updateStarSelection(selectedRatingInput.value);
  });

  function updateStarSelection(rating) {
    starRatingContainer.querySelectorAll('span').forEach(s => {
      const starVal = Number(s.dataset.value);
      if (starVal <= Number(rating)) {
        s.style.color = '#f59e0b';
      } else {
        s.style.color = '#cbd5e1';
      }
    });
  }

  // Submit Feedback
  feedbackForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeFeedbackTicketId) return;

    const rating = selectedRatingInput.value;
    const comment = feedbackComments.value.trim();

    DataStore.addFeedback(activeFeedbackTicketId, rating, comment);
    closeFeedbackModal();
    renderDashboard();
    showToast('Thank you! Your feedback has been recorded.');
  });

  // Reactivate Modal Logic
  window.openReactivateModal = function(ticketId) {
    const tickets = DataStore.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    activeReactivateTicketId = ticketId;
    reactivateTicketSummary.textContent = `${ticket.id}: ${ticket.title}`;
    reactivateReason.value = '';
    reactivateModal.classList.add('active');
  };

  function closeReactivateModal() {
    reactivateModal.classList.remove('active');
    activeReactivateTicketId = null;
  }

  closeReactivateModalBtn.addEventListener('click', closeReactivateModal);
  cancelReactivateModalBtn.addEventListener('click', closeReactivateModal);

  // Submit Reactivation
  reactivateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeReactivateTicketId) return;

    const reason = reactivateReason.value.trim();
    DataStore.reactivateTicket(activeReactivateTicketId, reason);

    closeReactivateModal();
    renderDashboard();
    switchTab('activeTicketsPane'); // Return to active tasks
    showToast(`Ticket #${activeReactivateTicketId} reactivated! Our team has resumed work.`);
  });

  function showToast(msg) {
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3500);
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
