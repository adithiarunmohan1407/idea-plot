'use strict';

(function () {
  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(path, { ...options, headers, credentials: 'same-origin', body: options.body === undefined ? undefined : JSON.stringify(options.body) });
    let payload = {};
    try { payload = await response.json(); } catch { /* A static host can return HTML for a missing API. */ }
    if (!response.ok) {
      const error = new Error(payload.error || (response.status === 404 ? 'The account API is unavailable. Deploy the full project to Vercel.' : 'The request failed. Please try again.'));
      error.code = payload.code || 'HTTP';
      error.status = response.status;
      throw error;
    }
    return payload;
  }
  window.IdeaApi = {
    request,
    auth: {
      me: () => request('/api/auth/me'),
      register: body => request('/api/auth/register', { method: 'POST', body }),
      login: body => request('/api/auth/login', { method: 'POST', body }),
      logout: () => request('/api/auth/logout', { method: 'POST', body: {} }),
      forgot: body => request('/api/auth/forgot-password', { method: 'POST', body }),
      reset: body => request('/api/auth/reset-password', { method: 'POST', body }),
    },
    data: { get: () => request('/api/data'), patch: body => request('/api/data', { method: 'PATCH', body }) },
    ai: { health: () => request('/api/chat'), send: body => request('/api/chat', { method: 'POST', body }) },
    health: () => request('/api/health'),
  };
})();
