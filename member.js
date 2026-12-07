document.addEventListener('DOMContentLoaded', async () => {
  // Enforce authentication route guard
  let currentUser = null;
  try {
    const me = await ApiClient.me();
    if (!me || !me.user) {
      window.location.href = 'index.html';
      return;
    }
    currentUser = me.user;
  } catch {
    window.location.href = 'index.html';
    return;
  }

  const memberEmail = currentUser.email;
  const memberName = currentUser.name;

  // Elements
  const activeTicketsList = document.getElementById('activeTicketsList');
  const olderTicketsTableBody = document.getElementById('olderTicketsTableBody');
  const olderSearchInput = document.getElementById('olderSearchInput');
  const olderCategoryFilter = document.getElementById('olderCategoryFilter');
  const olderPriorityFilter = document.getElementById('olderPriorityFilter');
  const activeSearchInput = document.getElementById('activeSearchInput');
  const activeCategoryFilter = document.getElementById('activeCategoryFilter');

  const memberActiveCount = document.getElementById('memberActiveCount');
  const memberResolvedCount = document.getElementById('memberResolvedCount');
  const memberTotalCount = document.getElementById('memberTotalCount');
  const memberActiveTabCount = document.getElementById('memberActiveTabCount');
  const memberOlderTabCount = document.getElementById('memberOlderTabCount');
  const brandTitle = document.getElementById('brandTitle');
  const logoutBtn = document.getElementById('logoutBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const toast = document.getElementById('toast');

  const memberNotifBtn = document.getElementById('memberNotifBtn');
  const memberNotifBadge = document.getElementById('memberNotifBadge');
  const memberNotifDropdown = document.getElementById('memberNotifDropdown');
  const memberNotifList = document.getElementById('memberNotifList');
  const memberMarkReadBtn = document.getElementById('memberMarkReadBtn');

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
  const ticketTitleInput = document.getElementById('ticketTitle');
  const ticketDescriptionInput = document.getElementById('ticketDescription');
  const descCharCount = document.getElementById('descCharCount');
  const ticketAttachmentInput = document.getElementById('ticketAttachment');
  const attachmentPreviewImg = document.getElementById('attachmentPreviewImg');
  const smartSuggestionsBox = document.getElementById('smartSuggestionsBox');
  const smartSuggestionsList = document.getElementById('smartSuggestionsList');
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

  // Knowledge Base Elements
  const kbSearchInput = document.getElementById('kbSearchInput');
  const kbCategoryFilters = document.getElementById('kbCategoryFilters');
  const kbArticlesGrid = document.getElementById('kbArticlesGrid');
  let currentKbCategory = 'ALL';

  let activeFeedbackTicketId = null;
  let activeReactivateTicketId = null;
  let cachedTickets = [];

  DataStore.applyTheme();
  DataStore.applySoundButtonState('soundToggleBtn');

  if (themeToggleBtn) themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      const enabled = DataStore.toggleSound();
      DataStore.applySoundButtonState('soundToggleBtn');
      showToast(enabled ? '🔊 Audio chime alerts enabled' : '🔇 Audio chime alerts muted');
    });
  }

  await initSettings();
  initKnowledgeBaseListeners();
  await renderDashboard();
  await renderMemberNotifications();
  initMemberNotifications();

  // Real-time SSE updates across users/devices
  const sse = ApiClient.subscribeEvents(async () => {
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains('member-reply-input')) {
      await renderMemberNotifications();
      return;
    }
    await renderDashboard();
    await renderMemberNotifications();
  });

  window.addEventListener('beforeunload', () => {
    if (sse) sse.close();
  });

  setInterval(async () => {
    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList && activeEl.classList.contains('member-reply-input')) return;
    await renderDashboard();
    await renderMemberNotifications();
  }, 30000);

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function switchTab(tabId) {
    tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    tabPanes.forEach(p => p.classList.toggle('active', p.id === tabId));
  }

  async function initSettings() {
    try {
      const { settings } = await ApiClient.getSettings();
      if (brandTitle) brandTitle.textContent = settings.systemName || 'Support Desk';
    } catch {
      // ignore
    }
  }

  logoutBtn.addEventListener('click', async () => {
    await ApiClient.logout().catch(() => {});
    window.location.href = 'index.html';
  });

  function initMemberNotifications() {
    if (!memberNotifBtn || !memberNotifDropdown) return;
    memberNotifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      memberNotifDropdown.classList.toggle('show');
    });
    document.addEventListener('click', (e) => {
      if (!memberNotifDropdown.contains(e.target) && e.target !== memberNotifBtn) {
        memberNotifDropdown.classList.remove('show');
      }
    });
    if (memberMarkReadBtn) {
      memberMarkReadBtn.addEventListener('click', async () => {
        await ApiClient.markNotificationsRead();
        await renderMemberNotifications();
        showToast('All notifications marked as read.');
      });
    }
  }

  async function renderMemberNotifications() {
    if (!memberNotifList || !memberNotifBadge) return;
    try {
      const { items: notifs } = await ApiClient.getNotifications();
      const unreadCount = notifs.filter(n => !n.read).length;

      if (unreadCount > 0) {
        memberNotifBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        memberNotifBadge.style.display = 'flex';
      } else {
        memberNotifBadge.style.display = 'none';
      }

      if (!notifs.length) {
        memberNotifList.innerHTML = '<div class="notif-empty">🔔 No notifications yet.</div>';
        return;
      }

      memberNotifList.innerHTML = notifs.map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}" data-ticket-id="${escapeHtml(n.ticketId || '')}">
          <div class="notif-item-title">${escapeHtml(n.title)}</div>
          <div class="notif-item-msg">${escapeHtml(n.message)}</div>
          <div class="notif-item-time">🕒 ${escapeHtml(n.time)}</div>
        </div>
      `).join('');

      memberNotifList.querySelectorAll('.notif-item').forEach(el => {
        el.addEventListener('click', async () => {
          const notifId = el.dataset.notifId;
          const ticketId = el.dataset.ticketId;
          await ApiClient.markNotificationsRead(notifId);
          await renderMemberNotifications();
          if (memberNotifDropdown) memberNotifDropdown.classList.remove('show');
          if (ticketId) {
            switchTab('activeTicketsPane');
            const ticketCard = document.getElementById(`ticketCard-${ticketId}`);
            if (ticketCard) {
              ticketCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
              ticketCard.style.outline = '2px solid var(--primary)';
              setTimeout(() => { ticketCard.style.outline = 'none'; }, 2000);
            }
          }
        });
      });
    } catch {
      // ignore
    }
  }

  if (ticketTitleInput && smartSuggestionsBox && smartSuggestionsList) {
    let suggestTimer = null;
    ticketTitleInput.addEventListener('input', () => {
      clearTimeout(suggestTimer);
      const query = ticketTitleInput.value.trim();
      if (query.length < 3) {
        smartSuggestionsBox.classList.remove('active');
        smartSuggestionsList.innerHTML = '';
        return;
      }
      suggestTimer = setTimeout(async () => {
        try {
          const { items: suggestions } = await ApiClient.getSmartSuggestions(query);
          if (suggestions.length > 0) {
            smartSuggestionsList.innerHTML = suggestions.map(sol => `
              <div class="smart-suggestion-item">
                <div class="smart-item-title">🔧 ${escapeHtml(sol.title)}</div>
                <div class="smart-item-steps">${escapeHtml(sol.steps)}</div>
              </div>
            `).join('');
            smartSuggestionsBox.classList.add('active');
          } else {
            smartSuggestionsBox.classList.remove('active');
            smartSuggestionsList.innerHTML = '';
          }
        } catch {
          // ignore
        }
      }, 150);
    });
  }

  if (activeSearchInput) activeSearchInput.addEventListener('input', () => renderActiveTicketsList());
  if (activeCategoryFilter) activeCategoryFilter.addEventListener('change', () => renderActiveTicketsList());
  if (olderSearchInput) olderSearchInput.addEventListener('input', () => renderOlderTickets());
  if (olderCategoryFilter) olderCategoryFilter.addEventListener('change', () => renderOlderTickets());
  if (olderPriorityFilter) olderPriorityFilter.addEventListener('change', () => renderOlderTickets());

  async function renderDashboard() {
    try {
      const data = await ApiClient.getTickets({ page: 1, limit: 200 });
      cachedTickets = data.items || [];
      renderStats();
      renderActiveTicketsList();
      renderOlderTickets();
      await renderKnowledgeBase();
    } catch (err) {
      if (err.status === 401) window.location.href = 'index.html';
    }
  }

  function initKnowledgeBaseListeners() {
    if (kbSearchInput) kbSearchInput.addEventListener('input', renderKnowledgeBase);
    if (kbCategoryFilters) {
      kbCategoryFilters.querySelectorAll('.kb-cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          kbCategoryFilters.querySelectorAll('.kb-cat-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentKbCategory = btn.dataset.cat || 'ALL';
          renderKnowledgeBase();
        });
      });
    }
  }

  async function renderKnowledgeBase() {
    if (!kbArticlesGrid) return;
    const query = kbSearchInput ? kbSearchInput.value.trim() : '';
    try {
      const { items: articles } = await ApiClient.getKb(query, currentKbCategory);
      if (!articles.length) {
        kbArticlesGrid.innerHTML = `
          <div style="grid-column: 1 / -1; text-align:center; padding: 40px 20px; color:#64748b;">
            <div style="font-size:32px; margin-bottom:8px;">🔍</div>
            <h4 style="margin:0 0 6px 0;">No matching articles found</h4>
            <p style="font-size:12.5px; margin:0; color:var(--text-muted);">Try searching with different keywords or select 'All'.</p>
          </div>
        `;
        return;
      }

      kbArticlesGrid.innerHTML = articles.map(art => `
        <div class="kb-card">
          <div class="kb-header">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="ticket-tag-pill" style="font-size:11px;">${escapeHtml(art.category)}</span>
              <span style="font-size:11px; color:#94a3b8;">Article #${escapeHtml(art.id)}</span>
            </div>
            <h4 style="font-size:15px; margin-top:8px; color:var(--text-dark);">${escapeHtml(art.title)}</h4>
          </div>
          <div class="kb-body" style="padding:14px 16px;">
            <p style="font-size:13px; color:var(--text-muted); line-height:1.5; white-space:pre-line; margin-bottom:10px;">
              ${escapeHtml(art.content)}
            </p>
            ${(art.tags && art.tags.length) ? `
              <div style="display:flex; flex-wrap:wrap; gap:4px;">
                ${art.tags.map(t => `<span class="ticket-tag-pill" style="font-size:10.5px;">#${escapeHtml(t)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `).join('');
    } catch {
      // ignore
    }
  }

  function renderStats() {
    const active = cachedTickets.filter(t => t.status === 'Pending' || t.status === 'In Progress');
    const resolved = cachedTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');
    if (memberActiveCount) memberActiveCount.textContent = active.length;
    if (memberResolvedCount) memberResolvedCount.textContent = resolved.length;
    if (memberTotalCount) memberTotalCount.textContent = cachedTickets.length;
    if (memberActiveTabCount) memberActiveTabCount.textContent = active.length;
    if (memberOlderTabCount) memberOlderTabCount.textContent = resolved.length;
  }

  function renderActiveTicketsList() {
    let active = cachedTickets.filter(t => t.status === 'Pending' || t.status === 'In Progress');
    const query = activeSearchInput ? activeSearchInput.value.trim().toLowerCase() : '';
    const cat = activeCategoryFilter ? activeCategoryFilter.value : 'ALL';

    if (cat !== 'ALL') active = active.filter(t => t.category === cat);
    if (query) {
      active = active.filter(t =>
        t.title.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query) ||
        (t.assignedTo && t.assignedTo.toLowerCase().includes(query))
      );
    }
    renderActiveTickets(active);
  }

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
      const comments = (Array.isArray(ticket.comments) ? ticket.comments : []).filter(c => !c.isPrivate);
      const auditTrail = (Array.isArray(ticket.auditTrail) ? ticket.auditTrail : []).filter(a => !a.isPrivate);
      const safeAttachment = ticket.attachment && (ticket.attachment.startsWith('/uploads/') || ticket.attachment.startsWith('data:image/'))
        ? ticket.attachment
        : null;

      const auditHtml = auditTrail.map(step => `
        <div class="timeline-step">
          <div class="timeline-dot ${step.role === 'admin' ? 'admin' : (step.role === 'member' ? 'member' : 'system')}"></div>
          <div class="timeline-body">
            <div class="timeline-meta">
              <span class="timeline-title">${escapeHtml(step.action)}</span>
              <span>🕒 ${escapeHtml(step.time)}</span>
            </div>
            ${step.detail ? `<div class="timeline-detail">${escapeHtml(step.detail)}</div>` : ''}
          </div>
        </div>
      `).join('');

      return `
        <div id="ticketCard-${escapeHtml(ticket.id)}" style="border: 1px solid var(--border); border-radius: 8px; padding: 18px; margin-bottom: 16px; background: var(--bg-card); color: var(--text-dark);">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
            <div>
              <div style="display:flex; align-items:center; gap:4px; margin-bottom:2px;">
                <span style="font-size:12px; font-weight:700; color:var(--primary);">${escapeHtml(ticket.id)}</span>
                <button type="button" class="copy-id-btn" data-copy-id="${escapeHtml(ticket.id)}" title="Copy Ticket ID">📋</button>
                <span class="badge ${ticket.status === 'In Progress' ? 'badge-progress' : 'badge-open'}" style="margin-left:4px;">${ticket.status === 'In Progress' ? 'In Process' : 'Pending'}</span>
              </div>
              <h3 style="font-size: 16px; margin-top: 6px;">${escapeHtml(ticket.title)}</h3>
              ${(Array.isArray(ticket.tags) && ticket.tags.length) ? `
                <div style="margin-top: 6px; display:flex; flex-wrap:wrap; gap:4px;">
                  ${ticket.tags.map(t => `<span class="ticket-tag-pill">${escapeHtml(t)}</span>`).join('')}
                </div>
              ` : ''}
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
              <span class="priority-${ticket.priority.toLowerCase()}">${escapeHtml(ticket.priority)} Priority</span>
              <button type="button" class="action-btn print-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}" title="Print ticket summary / PDF">🖨️ Print</button>
            </div>
          </div>

          <p style="font-size:13.5px; color:var(--text-muted); margin-bottom: 14px; line-height: 1.4; white-space: pre-line;">
            ${escapeHtml(ticket.description)}
          </p>

          ${safeAttachment ? `
            <div style="margin-bottom: 12px;">
              <img src="${escapeHtml(safeAttachment)}" class="attachment-preview member-attachment-img" data-img-url="${escapeHtml(safeAttachment)}" alt="Attached screenshot" title="Click to view full size">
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
            ${ticket.location ? `<strong>📍 Location:</strong> ${escapeHtml(ticket.location)} &bull; ` : ''}
            ${ticket.assetTag ? `<strong>💻 Device:</strong> ${escapeHtml(ticket.assetTag)} &bull; ` : ''}
            ${ticket.contactPhone ? `<strong>📞 Phone:</strong> ${escapeHtml(ticket.contactPhone)} &bull; ` : ''}
            <strong>Created:</strong> ${escapeHtml(ticket.createdAt)} &bull;
            <strong>Last Updated:</strong> ${escapeHtml(ticket.updatedAt)}
          </div>

          <div style="background:var(--bg-main); border-radius:6px; padding:12px 14px; border:1px solid var(--border); margin-bottom:12px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:8px;">
              Live Resolution Pipeline
            </div>
            <div class="ticket-timeline">
              <div class="timeline-step completed"><span>✔</span> Ticket Submitted</div>
              <div class="timeline-divider completed"></div>
              <div class="timeline-step ${ticket.status === 'Pending' ? 'current' : 'completed'}"><span>${ticket.status === 'Pending' ? '⏳' : '✔'}</span> Pending Review</div>
              <div class="timeline-divider ${isProgress || isResolved ? 'completed' : ''}"></div>
              <div class="timeline-step ${isProgress ? 'current' : (isResolved ? 'completed' : '')}"><span>${isProgress ? '⚙️' : (isResolved ? '✔' : '○')}</span> In Process</div>
              <div class="timeline-divider ${isResolved ? 'completed' : ''}"></div>
              <div class="timeline-step ${isResolved ? 'completed' : ''}"><span>${isResolved ? '✔' : '○'}</span> Resolved</div>
            </div>
          </div>

          <details style="margin-bottom: 12px; background:var(--bg-main); border:1px solid var(--border); border-radius:6px; padding:8px 12px; font-size:12px;">
            <summary style="font-weight:600; cursor:pointer; color:var(--text-dark);">
              ⏱️ View Activity History & Audit Trail (${auditTrail.length})
            </summary>
            <div class="audit-timeline" style="margin-top:10px;">
              ${auditHtml || '<div style="color:#64748b;">No audit records.</div>'}
            </div>
          </details>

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
              <input type="text" class="search-input member-reply-input" id="replyInput-${escapeHtml(ticket.id)}" data-ticket-id="${escapeHtml(ticket.id)}" placeholder="Reply to support technician..." style="flex:1;">
              <button type="button" class="btn-secondary send-reply-btn" data-ticket-id="${escapeHtml(ticket.id)}" style="padding: 6px 12px; font-size: 12.5px;">Send Reply</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    activeTicketsList.querySelectorAll('.copy-id-btn').forEach(btn => {
      btn.addEventListener('click', (e) => window.copyTicketId(btn.dataset.copyId, e));
    });
    activeTicketsList.querySelectorAll('.print-ticket-btn').forEach(btn => {
      btn.addEventListener('click', () => window.printTicketDocket(btn.dataset.ticketId));
    });
    activeTicketsList.querySelectorAll('.member-attachment-img').forEach(img => {
      img.addEventListener('click', () => window.open(img.dataset.imgUrl, '_blank', 'noopener'));
    });
    activeTicketsList.querySelectorAll('.send-reply-btn').forEach(btn => {
      btn.addEventListener('click', () => window.sendMemberReply(btn.dataset.ticketId));
    });
    activeTicketsList.querySelectorAll('.member-reply-input').forEach(inp => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          window.sendMemberReply(inp.dataset.ticketId);
        }
      });
    });
  }

  window.sendMemberReply = async function (ticketId) {
    const input = document.getElementById(`replyInput-${ticketId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    try {
      await ApiClient.addComment(ticketId, { text });
      DataStore.playSound('newTicket');
      await renderDashboard();
      await renderMemberNotifications();
      showToast('Reply sent to support team.');
    } catch (err) {
      showToast(err.message || 'Failed to send reply.');
    }
  };

  function renderOlderTickets() {
    const query = olderSearchInput ? olderSearchInput.value.trim().toLowerCase() : '';
    const cat = olderCategoryFilter ? olderCategoryFilter.value : 'ALL';
    const prio = olderPriorityFilter ? olderPriorityFilter.value : 'ALL';

    let older = cachedTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');
    if (cat !== 'ALL') older = older.filter(t => t.category === cat);
    if (prio !== 'ALL') older = older.filter(t => t.priority === prio);
    if (query) {
      older = older.filter(t =>
        t.title.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query)
      );
    }

    if (!older.length) {
      olderTicketsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 24px; color:#64748b;">No matching past tickets found.</td></tr>';
      return;
    }

    olderTicketsTableBody.innerHTML = older.map(ticket => {
      const isResolved = ticket.status === 'Resolved';
      const remainingTime = isResolved ? ticket.remainingAutoClose : null;
      const actionButtons = isResolved
        ? `
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="action-btn rate-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}">${ticket.feedback ? 'Update Rating' : '⭐ Rate Fix'}</button>
            <button class="action-btn reopen-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}" style="background:#fff7ed; color:#c2410c; border-color:#ffedd5;" title="Issue resurfaced? Reopen immediately">🔄 Reopen</button>
            <button class="action-btn print-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}" title="Print ticket">🖨️</button>
          </div>
        `
        : `
          <div style="display:flex; gap:6px;">
            ${ticket.feedback ? '<span style="font-size:12px; color:#10b981;">Rated</span>' : `<button class="action-btn rate-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}">⭐ Rate</button>`}
            <button class="action-btn print-ticket-btn" data-ticket-id="${escapeHtml(ticket.id)}" title="Print ticket">🖨️</button>
          </div>
        `;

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
            <div style="font-size:12px; color:#64748b;">${escapeHtml(ticket.category)} &bull; ${escapeHtml(ticket.description.substring(0, 48))}...</div>
            ${(Array.isArray(ticket.tags) && ticket.tags.length) ? `
              <div style="margin-top: 3px; display:flex; flex-wrap:wrap; gap:3px;">
                ${ticket.tags.map(t => `<span class="ticket-tag-pill" style="font-size:10.5px;">${escapeHtml(t)}</span>`).join('')}
              </div>
            ` : ''}
          </td>
          <td><span class="priority-${ticket.priority.toLowerCase()}">${escapeHtml(ticket.priority)}</span></td>
          <td>
            <span class="badge ${isResolved ? 'badge-resolved' : 'badge-closed'}">${escapeHtml(ticket.status)}</span>
            ${remainingTime ? `<div style="font-size:11px; color:#059669; font-weight:600; margin-top:2px;">⏳ ${escapeHtml(remainingTime)}</div>` : ''}
          </td>
          <td style="font-size:12px; color:#64748b;">${escapeHtml(ticket.resolvedAt ? ticket.resolvedAt.substring(0, 10) : ticket.updatedAt.substring(0, 10))}</td>
          <td>
            ${ticket.feedback ? `
              <div style="font-size:12px; color:#b45309; font-weight:600;">
                ${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)}
                <div style="font-size:11px; color:#475569; font-weight:400; font-style:italic;">"${escapeHtml(ticket.feedback.comment.substring(0, 20))}${ticket.feedback.comment.length > 20 ? '...' : ''}"</div>
              </div>
            ` : '<span style="color:#94a3b8; font-size:12px;">Not rated</span>'}
          </td>
          <td>${actionButtons}</td>
        </tr>
      `;
    }).join('');

    olderTicketsTableBody.querySelectorAll('.copy-id-btn').forEach(btn => {
      btn.addEventListener('click', (e) => window.copyTicketId(btn.dataset.copyId, e));
    });
    olderTicketsTableBody.querySelectorAll('.rate-ticket-btn').forEach(btn => {
      btn.addEventListener('click', () => window.openFeedbackModal(btn.dataset.ticketId));
    });
    olderTicketsTableBody.querySelectorAll('.reopen-ticket-btn').forEach(btn => {
      btn.addEventListener('click', () => window.openReactivateModal(btn.dataset.ticketId));
    });
    olderTicketsTableBody.querySelectorAll('.print-ticket-btn').forEach(btn => {
      btn.addEventListener('click', () => window.printTicketDocket(btn.dataset.ticketId));
    });
  }

  // Privacy-safe print docket (uses server RBAC-filtered /api/tickets/:id)
  window.printTicketDocket = async function (ticketId) {
    try {
      const { ticket } = await ApiClient.getTicket(ticketId);
      const printWin = window.open('', '_blank', 'width=800,height=750');
      if (!printWin) {
        alert('Please allow popups to print ticket summary.');
        return;
      }

      const publicAudit = (ticket.auditTrail || []).filter(step => !step.isPrivate);
      const publicComments = (ticket.comments || []).filter(c => !c.isPrivate);

      const auditHtml = publicAudit.map(step => `
        <li style="margin-bottom:8px; font-size:12px;">
          <strong>${escapeHtml(step.action)}</strong> (${escapeHtml(step.time)}) — By ${escapeHtml(step.by)}
          ${step.detail ? `<br><span style="color:#555;">${escapeHtml(step.detail)}</span>` : ''}
        </li>
      `).join('');

      const commentsHtml = publicComments.map(c => `
        <div style="background:#f8f9fa; border:1px solid #ddd; padding:8px 12px; margin-bottom:6px; border-radius:4px; font-size:12px;">
          <strong>${escapeHtml(c.sender)}</strong> (${escapeHtml(c.time)}):<br>${escapeHtml(c.text)}
        </div>
      `).join('');

      printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Ticket Dossier - ${escapeHtml(ticket.id)}</title>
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
              <h2>🎫 Support Desk - Ticket Summary</h2>
              <div style="font-size:12px; color:#64748b;">Member Official Copy</div>
            </div>
            <div style="text-align:right;">
              <div class="ticket-id">${escapeHtml(ticket.id)}</div>
              <div style="font-size:11px; color:#64748b;">Date: ${escapeHtml(DataStore.formatNow())}</div>
            </div>
          </div>
          <div class="grid">
            <div><strong>Title:</strong> ${escapeHtml(ticket.title)}</div>
            <div><strong>Status:</strong> <span class="badge">${escapeHtml(ticket.status)}</span></div>
            <div><strong>Category:</strong> ${escapeHtml(ticket.category)}</div>
            <div><strong>Priority:</strong> ${escapeHtml(ticket.priority)}</div>
            <div><strong>Member:</strong> ${escapeHtml(ticket.memberName)} (${escapeHtml(ticket.memberEmail)})</div>
            <div><strong>Assigned To:</strong> ${escapeHtml(ticket.assignedTo || 'Unassigned')}</div>
            <div><strong>Created At:</strong> ${escapeHtml(ticket.createdAt)}</div>
            <div><strong>Last Updated:</strong> ${escapeHtml(ticket.updatedAt)}</div>
          </div>
          <div class="section-title">Problem Description</div>
          <div class="box">${escapeHtml(ticket.description)}</div>
          ${ticket.adminNote ? `<div class="section-title">Technician Resolution Note</div><div class="box" style="background:#eff6ff; border-color:#bfdbfe;">${escapeHtml(ticket.adminNote)}</div>` : ''}
          ${commentsHtml ? `<div class="section-title">Conversation Thread</div>${commentsHtml}` : ''}
          <div class="section-title">Audit Trail & Timeline</div>
          <ul style="padding-left: 20px;">${auditHtml}</ul>
          ${ticket.feedback ? `<div class="section-title">My Feedback</div><div class="box" style="background:#fefce8; border-color:#fef08a;"><strong>Rating:</strong> ${'★'.repeat(ticket.feedback.rating)}${'☆'.repeat(5 - ticket.feedback.rating)} (${ticket.feedback.rating}/5)<br><em>"${escapeHtml(ticket.feedback.comment)}"</em></div>` : ''}
          <div style="margin-top: 30px; text-align: center;" class="no-print">
            <button onclick="window.print()" style="padding: 10px 20px; font-size: 14px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer;">🖨️ Print Ticket</button>
          </div>
        </body>
        </html>
      `);
      printWin.document.close();
      setTimeout(() => printWin.focus(), 250);
    } catch (err) {
      showToast(err.message || 'Unable to load ticket for printing.');
    }
  };

  function openCreateModal() {
    createTicketModal.classList.add('active');
    if (smartSuggestionsBox) smartSuggestionsBox.classList.remove('active');
    createTicketForm.reset();
    descCharCount.textContent = '0 / 1000';
    descCharCount.style.color = 'var(--text-light)';
    pendingAttachmentDataUrl = null;
    if (attachmentPreviewImg) {
      attachmentPreviewImg.src = '';
      attachmentPreviewImg.style.display = 'none';
    }
  }

  openCreateModalBtn.addEventListener('click', openCreateModal);

  const closeCreateModal = () => {
    createTicketModal.classList.remove('active');
    if (smartSuggestionsBox) smartSuggestionsBox.classList.remove('active');
    createTicketForm.reset();
  };

  closeCreateModalBtn.addEventListener('click', closeCreateModal);
  cancelCreateModalBtn.addEventListener('click', closeCreateModal);

  if (ticketDescriptionInput && descCharCount) {
    ticketDescriptionInput.addEventListener('input', () => {
      const len = ticketDescriptionInput.value.length;
      descCharCount.textContent = `${len} / 1000`;
      descCharCount.style.color = len >= 900 ? '#ef4444' : (len >= 750 ? '#f59e0b' : 'var(--text-light)');
    });
  }

  if (ticketAttachmentInput && attachmentPreviewImg) {
    ticketAttachmentInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) {
        pendingAttachmentDataUrl = null;
        attachmentPreviewImg.style.display = 'none';
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        alert('File size exceeds 2MB limit. Please attach a smaller screenshot.');
        ticketAttachmentInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        pendingAttachmentDataUrl = event.target.result;
        attachmentPreviewImg.src = pendingAttachmentDataUrl;
        attachmentPreviewImg.style.display = 'block';
      };
      reader.readAsDataURL(file);
    });
  }

  createTicketForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = ticketTitleInput.value.trim();
    const category = document.getElementById('ticketCategory').value;
    const priority = document.getElementById('ticketPriority').value;
    const description = ticketDescriptionInput.value.trim();
    const location = (document.getElementById('ticketLocationInput')?.value || '').trim();
    const assetTag = (document.getElementById('ticketAssetInput')?.value || '').trim();
    const contactPhone = (document.getElementById('ticketPhoneInput')?.value || '').trim();
    const ticketTagsInput = document.getElementById('ticketTagsInput');
    const tags = ticketTagsInput && ticketTagsInput.value
      ? ticketTagsInput.value.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    if (!title || !description) return;

    try {
      let attachmentUrl = null;
      if (pendingAttachmentDataUrl) {
        const uploadRes = await ApiClient.uploadImage(pendingAttachmentDataUrl);
        attachmentUrl = uploadRes.url;
      }

      const { ticket } = await ApiClient.createTicket({
        title,
        category,
        priority,
        description,
        location,
        assetTag,
        contactPhone,
        tags,
        attachmentUrl
      });

      DataStore.playSound('newTicket');
      closeCreateModal();
      await renderDashboard();
      await renderMemberNotifications();
      showToast(`Ticket ${ticket.id} submitted successfully!`);
    } catch (err) {
      showToast(err.message || 'Could not create ticket.');
    }
  });

  window.openFeedbackModal = function (ticketId) {
    const ticket = cachedTickets.find(t => t.id === ticketId);
    if (!ticket) return;
    activeFeedbackTicketId = ticketId;
    feedbackTicketSummary.textContent = `${ticket.id}: ${ticket.title}`;
    const currentRating = ticket.feedback ? ticket.feedback.rating : 5;
    selectedRatingInput.value = currentRating;
    feedbackComments.value = ticket.feedback ? ticket.feedback.comment : '';
    updateStarDisplay(currentRating);
    feedbackModal.classList.add('active');
  };

  const closeFeedbackModal = () => {
    feedbackModal.classList.remove('active');
    activeFeedbackTicketId = null;
  };
  closeFeedbackModalBtn.addEventListener('click', closeFeedbackModal);
  cancelFeedbackModalBtn.addEventListener('click', closeFeedbackModal);

  const stars = starRatingContainer.querySelectorAll('span');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = Number(star.dataset.value);
      selectedRatingInput.value = val;
      updateStarDisplay(val);
    });
  });

  function updateStarDisplay(rating) {
    stars.forEach(s => s.classList.toggle('active', Number(s.dataset.value) <= rating));
  }

  feedbackForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeFeedbackTicketId) return;
    try {
      await ApiClient.submitFeedback(activeFeedbackTicketId, selectedRatingInput.value, feedbackComments.value.trim());
      closeFeedbackModal();
      await renderDashboard();
      await renderMemberNotifications();
      showToast('Thank you for your feedback! ⭐');
    } catch (err) {
      showToast(err.message || 'Could not submit feedback.');
    }
  });

  window.openReactivateModal = function (ticketId) {
    const ticket = cachedTickets.find(t => t.id === ticketId);
    if (!ticket) return;
    activeReactivateTicketId = ticketId;
    reactivateTicketSummary.textContent = `Reopening ${ticket.id}: "${ticket.title}"`;
    reactivateReason.value = '';
    reactivateModal.classList.add('active');
  };

  const closeReactivateModal = () => {
    reactivateModal.classList.remove('active');
    activeReactivateTicketId = null;
  };
  closeReactivateModalBtn.addEventListener('click', closeReactivateModal);
  cancelReactivateModalBtn.addEventListener('click', closeReactivateModal);

  reactivateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeReactivateTicketId) return;
    try {
      const id = activeReactivateTicketId;
      await ApiClient.reactivateTicket(id, reactivateReason.value.trim());
      closeReactivateModal();
      await renderDashboard();
      await renderMemberNotifications();
      switchTab('activeTicketsPane');
      showToast(`Ticket ${id} reactivated to In Process.`);
    } catch (err) {
      showToast(err.message || 'Could not reactivate ticket.');
    }
  });

  window.copyTicketId = function (ticketId, event) {
    if (event) event.stopPropagation();
    DataStore.copyToClipboard(ticketId).then(() => {
      DataStore.playSound('copy');
      showToast(`📋 Copied Ticket ID ${ticketId} to clipboard!`);
    }).catch(() => showToast(`Copied ${ticketId}`));
  };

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

  document.addEventListener('keydown', (e) => {
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if (e.key === 'Escape') {
      closeCreateModal();
      closeFeedbackModal();
      closeReactivateModal();
      closeShortcutsModal();
      closeChangePassModal();
      if (memberNotifDropdown) memberNotifDropdown.classList.remove('show');
      return;
    }
    if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
      e.preventDefault();
      const currentSearch = (activeSearchInput && activeSearchInput.offsetParent !== null) ? activeSearchInput : olderSearchInput;
      if (currentSearch) {
        currentSearch.focus();
        currentSearch.select();
      }
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      DataStore.toggleTheme();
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
    if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      openCreateModal();
    }
  });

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
