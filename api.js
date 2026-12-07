'use strict';

(function (global) {
  async function request(path, options = {}) {
    const headers = { 'X-Requested-With': 'XMLHttpRequest', ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers,
      body: options.body && typeof options.body === 'object' && !(options.body instanceof FormData)
        ? JSON.stringify(options.body)
        : options.body
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  const ApiClient = {
    getBootstrap: () => request('/api/bootstrap'),
    me: () => request('/api/auth/me'),
    login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
    register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    forgotPassword: (email) => request('/api/auth/forgot-password', { method: 'POST', body: { email } }),
    resetPassword: (token, newPassword) => request('/api/auth/reset-password', { method: 'POST', body: { token, newPassword } }),
    changePassword: (currentPassword, newPassword) => request('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),

    getStats: (period = 'all') => request(`/api/stats?period=${encodeURIComponent(period)}`),
    getTickets: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      });
      return request(`/api/tickets?${qs.toString()}`);
    },
    getTicket: (id) => request(`/api/tickets/${encodeURIComponent(id)}`),
    createTicket: (payload) => request('/api/tickets', { method: 'POST', body: payload }),
    updateTicket: (id, payload) => request(`/api/tickets/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
    deleteTicket: (id) => request(`/api/tickets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    addComment: (id, payload) => request(`/api/tickets/${encodeURIComponent(id)}/comments`, { method: 'POST', body: payload }),
    reactivateTicket: (id, reason) => request(`/api/tickets/${encodeURIComponent(id)}/reactivate`, { method: 'POST', body: { reason } }),
    submitFeedback: (id, rating, comment) => request(`/api/tickets/${encodeURIComponent(id)}/feedback`, { method: 'POST', body: { rating, comment } }),

    uploadImage: (dataUrl) => request('/api/uploads', { method: 'POST', body: { dataUrl } }),

    getUsers: () => request('/api/users'),
    createMember: (payload) => request('/api/users', { method: 'POST', body: payload }),
    setUserStatus: (userId, status) => request(`/api/users/${encodeURIComponent(userId)}/status`, { method: 'PATCH', body: { status } }),

    getSettings: () => request('/api/settings'),
    updateSettings: (payload) => request('/api/settings', { method: 'PUT', body: payload }),

    getNotifications: () => request('/api/notifications'),
    markNotificationsRead: (notifId = null) => request('/api/notifications/read', { method: 'POST', body: { notifId } }),

    getKb: (q = '', category = 'ALL') => request(`/api/kb?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}`),
    getSmartSuggestions: (q = '') => request(`/api/smart-suggestions?q=${encodeURIComponent(q)}`),
    getCannedResponses: () => request('/api/canned-responses'),
    exportBackup: () => request('/api/backup'),

    subscribeEvents(onUpdate) {
      if (typeof EventSource === 'undefined') return null;
      const es = new EventSource('/api/events');
      const handler = (ev) => {
        try {
          const data = ev.data ? JSON.parse(ev.data) : {};
          onUpdate(ev.type, data);
        } catch {
          onUpdate(ev.type, {});
        }
      };
      es.addEventListener('tickets:updated', handler);
      es.addEventListener('settings:updated', handler);
      return es;
    }
  };

  global.ApiClient = ApiClient;
})(typeof window !== 'undefined' ? window : globalThis);
