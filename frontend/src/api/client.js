const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5044';
const AUTH_STORAGE_KEY = 'ups_employee_portal_auth';

export function isTokenExpired(token) {
  if (!token || typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || isTokenExpired(parsed.token)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth) {
  if (auth) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

async function request(path, { method = 'GET', body, isFormData = false, skipAuthRedirect = false } = {}) {
  const auth = getStoredAuth();
  const headers = {};

  if (auth?.token) {
    headers.Authorization = `Bearer ${auth.token}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) {
      setStoredAuth(null);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    const message = data?.message || data?.title || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  adminLogin: (username, password) =>
    request('/api/auth/admin/login', {
      method: 'POST',
      body: { username, password },
      skipAuthRedirect: true,
    }),

  employeeLogin: (email, password) =>
    request('/api/auth/employee/login', {
      method: 'POST',
      body: { email, password },
      skipAuthRedirect: true,
    }),

  getMe: () => request('/api/auth/me'),

  registerEmployee: (payload) =>
    request('/api/admin/employees', {
      method: 'POST',
      body: payload,
    }),

  getProfile: () => request('/api/employee/profile'),

  updateProfile: (payload) =>
    request('/api/employee/profile', {
      method: 'PUT',
      body: payload,
    }),

  changePassword: (payload) =>
    request('/api/employee/profile/password', {
      method: 'PUT',
      body: payload,
    }),

  uploadProfilePicture: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/employee/profile/picture', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },

  deleteProfilePicture: () =>
    request('/api/employee/profile/picture', {
      method: 'DELETE',
    }),

  getNotes: () => request('/api/employee/notes'),

  createNote: (payload) =>
    request('/api/employee/notes', {
      method: 'POST',
      body: payload,
    }),

  updateNote: (id, payload) =>
    request(`/api/employee/notes/${id}`, {
      method: 'PUT',
      body: payload,
    }),

  deleteNote: (id) =>
    request(`/api/employee/notes/${id}`, {
      method: 'DELETE',
    }),

  clearCompletedNotes: () =>
    request('/api/employee/notes/completed', {
      method: 'DELETE',
    }),

  getActivity: (limit = 15) => request(`/api/employee/activity?limit=${limit}`),
};
