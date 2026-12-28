const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'thicu_admin_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = false, isFormData = false } = options;
  const headers = {};
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Yêu cầu thất bại (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public / Catalog
  getSettings() {
    return request('/api/settings');
  },
  getSpecialties({ q = '', group = 'all' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (group && group !== 'all') params.set('group', group);
    const qs = params.toString();
    return request(`/api/specialties${qs ? `?${qs}` : ''}`);
  },
  getExams({ q = '', group = 'all' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (group && group !== 'all') params.set('group', group);
    const qs = params.toString();
    return request(`/api/exams${qs ? `?${qs}` : ''}`);
  },
  getZooms({ today, date = '', status = 'all' } = {}) {
    const params = new URLSearchParams();
    if (today) params.set('today', today);
    if (date) params.set('date', date);
    if (status && status !== 'all') params.set('status', status);
    const qs = params.toString();
    return request(`/api/zooms${qs ? `?${qs}` : ''}`);
  },
  getPriorityZoom(today) {
    const qs = today ? `?today=${encodeURIComponent(today)}` : '';
    return request(`/api/zooms/priority${qs}`);
  },
  getCandidates({ today, date = '', q = '', specialty = 'all', shift = 'all' } = {}) {
    const params = new URLSearchParams();
    if (today) params.set('today', today);
    if (date) params.set('date', date);
    if (q) params.set('q', q);
    if (specialty && specialty !== 'all') params.set('specialty', specialty);
    if (shift && shift !== 'all') params.set('shift', shift);
    const qs = params.toString();
    return request(`/api/candidates${qs ? `?${qs}` : ''}`);
  },

  // Auth
  login(username, password) {
    return request('/api/auth/login', { method: 'POST', body: { username, password } });
  },
  getMe() {
    return request('/api/auth/me', { auth: true });
  },
  changePassword(currentPassword, newPassword) {
    return request('/api/auth/password', {
      method: 'PUT',
      auth: true,
      body: { currentPassword, newPassword },
    });
  },

  // Admin Site Settings
  updateSettings(formData) {
    return request('/api/settings', { method: 'PUT', auth: true, body: formData, isFormData: true });
  },

  // Admin Specialties Catalog
  createSpecialty(payload) {
    return request('/api/specialties', { method: 'POST', auth: true, body: payload });
  },
  updateSpecialty(id, payload) {
    return request(`/api/specialties/${id}`, { method: 'PUT', auth: true, body: payload });
  },
  deleteSpecialty(id) {
    return request(`/api/specialties/${id}`, { method: 'DELETE', auth: true });
  },
  bulkImportSpecialties(items) {
    return request('/api/specialties/bulk', { method: 'POST', auth: true, body: { items } });
  },

  // Admin Exams
  createExam(formData) {
    return request('/api/exams', { method: 'POST', auth: true, body: formData, isFormData: true });
  },
  updateExam(id, formData) {
    return request(`/api/exams/${id}`, {
      method: 'PUT',
      auth: true,
      body: formData,
      isFormData: true,
    });
  },
  deleteExam(id) {
    return request(`/api/exams/${id}`, { method: 'DELETE', auth: true });
  },
  bulkImportExams(items) {
    return request('/api/exams/bulk', { method: 'POST', auth: true, body: { items } });
  },

  // Admin Zooms
  createZoom(payload) {
    return request('/api/zooms', { method: 'POST', auth: true, body: payload });
  },
  updateZoom(id, payload) {
    return request(`/api/zooms/${id}`, { method: 'PUT', auth: true, body: payload });
  },
  togglePinZoom(id) {
    return request(`/api/zooms/${id}/pin`, { method: 'PATCH', auth: true });
  },
  deleteZoom(id) {
    return request(`/api/zooms/${id}`, { method: 'DELETE', auth: true });
  },

  // Admin Candidates Roster
  createCandidate(payload) {
    return request('/api/candidates', { method: 'POST', auth: true, body: payload });
  },
  updateCandidate(id, payload) {
    return request(`/api/candidates/${id}`, { method: 'PUT', auth: true, body: payload });
  },
  deleteCandidate(id) {
    return request(`/api/candidates/${id}`, { method: 'DELETE', auth: true });
  },
  bulkImportCandidates(items, replaceDates = false) {
    return request('/api/candidates/bulk', {
      method: 'POST',
      auth: true,
      body: { items, replaceDates },
    });
  },
  deleteCandidatesByDate(date) {
    return request(`/api/candidates?date=${encodeURIComponent(date)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
