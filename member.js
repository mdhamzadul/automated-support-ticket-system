document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const activeTicketsList = document.getElementById('activeTicketsList');
  const olderTicketsTableBody = document.getElementById('olderTicketsTableBody');
  const olderSearchInput = document.getElementById('olderSearchInput');
  const memberActiveCount = document.getElementById('memberActiveCount');
  const memberResolvedCount = document.getElementById('memberResolvedCount');
  const memberTotalCount = document.getElementById('memberTotalCount');
  const brandTitle = document.getElementById('brandTitle');
  const logoutBtn = document.getElementById('logoutBtn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');

  // Member user info
  const memberEmail = 'alex@company.com';
  const memberName = 'Alex Rivera';

  // Create Modal Elements
  const openCreateModalBtn = document.getElementById('openCreateModalBtn');
  const createTicketModal = document.getElementById('createTicketModal');
  const closeCreateModalBtn = document.getElementById('closeCreateModalBtn');
  const cancelCreateModalBtn = document.getElementById('cancelCreateModalBtn');
  const createTicketForm = document.getElementById('createTicketForm');

  // Feedback Modal Elements
  const feedbackModal = document.getElementById('feedbackModal');
  const closeFeedbackModalBtn = document.getElementById('closeFeedbackModalBtn');
  const cancelFeedbackModalBtn = document.getElementById('cancelFeedbackModalBtn');
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackTicketSummary = document.getElementById('feedbackTicketSummary');
  const starRatingContainer = document.getElementById('starRatingContainer');
  const selectedRatingInput = document.getElementById('selectedRating');
  const feedbackComments = document.getElementById('feedbackComments');

  let activeFeedbackTicketId = null;

  // Initialize
  initSettings();
  renderDashboard();

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });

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
    const activeTickets = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress');
    const resolvedTickets = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');

    memberActiveCount.textContent = activeTickets.length;
    memberResolvedCount.textContent = resolvedTickets.length;
    memberTotalCount.textContent = tickets.length;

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

      return `
        <div style="border: 1px solid var(--border); border-radius: 8px; padding: 18px; margin-bottom: 16px; background:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
            <div>
              <span style="font-size:12px; font-weight:700; color:var(--primary); margin-right:8px;">${ticket.id}</span>
              <span class="badge ${ticket.status === 'In Progress' ? 'badge-progress' : 'badge-open'}">${ticket.status}</span>
              <h3 style="font-size: 16px; margin-top: 6px; color:#0f172a;">${escapeHtml(ticket.title)}</h3>
            </div>
            <span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority} Priority</span>
          </div>

          <p style="font-size:13.5px; color:#475569; margin-bottom: 14px; line-height: 1.4;">
            ${escapeHtml(ticket.description)}
          </p>

          <div style="font-size:12px; color:#64748b; margin-bottom: 12px;">
            <strong>Category:</strong> ${escapeHtml(ticket.category)} &bull; 
            <strong>Created:</strong> ${ticket.createdAt} &bull; 
            <strong>Last Updated:</strong> ${ticket.updatedAt}
          </div>

          <!-- Real-Time Progress Timeline -->
          <div style="background:#f8fafc; border-radius:6px; padding:12px 14px; border:1px solid #edf2f7;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#64748b; margin-bottom:8px;">
              Live Resolution Status
            </div>
            <div class="ticket-timeline">
              <div class="timeline-step completed">
                <span>✔</span> Ticket Submitted
              </div>
              <div class="timeline-divider completed"></div>
              
              <div class="timeline-step ${ticket.status === 'Open' ? 'current' : 'completed'}">
                <span>${ticket.status === 'Open' ? '⏳' : '✔'}</span> In Review
              </div>
              <div class="timeline-divider ${isProgress || isResolved ? 'completed' : ''}"></div>

              <div class="timeline-step ${isProgress ? 'current' : (isResolved ? 'completed' : '')}">
                <span>${isProgress ? '⚙️' : (isResolved ? '✔' : '○')}</span> In Progress
              </div>
              <div class="timeline-divider ${isResolved ? 'completed' : ''}"></div>

              <div class="timeline-step ${isResolved ? 'completed' : ''}">
                <span>${isResolved ? '✔' : '○'}</span> Resolved
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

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
      let actionDisplay = '';

      if (ticket.feedback) {
        feedbackDisplay = `
          <div>
            <span class="stars">${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)}</span>
            <div style="font-size:11px; color:#64748b;">"${escapeHtml(ticket.feedback.comment)}"</div>
          </div>
        `;
        actionDisplay = `<span style="font-size:12px; color:#059669; font-weight:600;">✓ Reviewed</span>`;
      } else {
        feedbackDisplay = `<span style="color:#94a3b8; font-size:12px;">Not given yet</span>`;
        actionDisplay = `<button class="action-btn feedback-btn" onclick="openFeedbackModal('${ticket.id}')">⭐ Rate & Feedback</button>`;
      }

      return `
        <tr>
          <td><strong style="color:var(--primary);">${ticket.id}</strong></td>
          <td>
            <div style="font-weight:600;">${escapeHtml(ticket.title)}</div>
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)}</div>
          </td>
          <td><span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span></td>
          <td><span class="badge ${ticket.status === 'Closed' ? 'badge-closed' : 'badge-resolved'}">${ticket.status === 'Closed' ? '🏁 Closed (Finished)' : ticket.status}</span></td>
          <td style="font-size:12px; color:#64748b;">${ticket.updatedAt}</td>
          <td>${feedbackDisplay}</td>
          <td>${actionDisplay}</td>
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
      memberName
    });

    closeCreateModal();
    renderDashboard();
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

  // Star Rating Click Logic
  starRatingContainer.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
      const val = star.dataset.value;
      selectedRatingInput.value = val;
      updateStarSelection(val);
    });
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
