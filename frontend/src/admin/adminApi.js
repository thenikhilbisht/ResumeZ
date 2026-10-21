/**
 * Dedicated API client for ResumeZ AI Admin Portal
 * Keeps admin tokens and requests completely isolated from normal user sessions.
 */

const rawBase =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL)) ||
  'http://localhost:8000';
const API_BASE = rawBase.replace(/\/+$/, '');
const ADMIN_TOKEN_KEY = 'resumez_admin_token';

let memoryAdminToken = null;

export const getStoredAdminToken = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(ADMIN_TOKEN_KEY) || memoryAdminToken;
    }
    return memoryAdminToken;
  } catch {
    return memoryAdminToken;
  }
};

export const setStoredAdminToken = (token) => {
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem(ADMIN_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
      }
    } else {
      memoryAdminToken = token;
    }
  } catch {
    memoryAdminToken = token;
  }
};

export const clearStoredAdminToken = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    memoryAdminToken = null;
  } catch {
    memoryAdminToken = null;
  }
};

async function adminRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getStoredAdminToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error(
      `Network connection to admin service failed. Please ensure the backend is running at ${API_BASE}.`,
      { cause: networkError }
    );
  }

  // Handle unauthorized or expired admin session
  if (response.status === 401 && !endpoint.includes('/admin/auth/login')) {
    clearStoredAdminToken();
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event('resumez:admin_unauthorized'));
    }
  }

  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await response.text();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    let errorMessage = 'An unexpected administrator error occurred.';
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        errorMessage = data.detail.map((err) => err.msg || JSON.stringify(err)).join(', ');
      }
    } else if (typeof data === 'string' && data.trim()) {
      errorMessage = data;
    } else if (response.statusText) {
      errorMessage = `Server returned ${response.status}: ${response.statusText}`;
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    if (response.headers.get('retry-after')) {
      error.retryAfter = parseInt(response.headers.get('retry-after'), 10);
    }
    throw error;
  }

  return data;
}

export const adminApi = {
  auth: {
    login: (email, password) =>
      adminRequest('/api/v1/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),

    logout: () =>
      adminRequest('/api/v1/admin/auth/logout', {
        method: 'POST',
      }),

    getMe: () =>
      adminRequest('/api/v1/admin/auth/me', {
        method: 'GET',
      }),
  },

  dashboard: {
    getOverviewStats: () =>
      adminRequest('/api/v1/admin/stats/overview', {
        method: 'GET',
      }),

    getSystemStatus: () =>
      adminRequest('/api/v1/admin/system/status', {
        method: 'GET',
      }),
  },

  users: {
    list: ({ page = 1, pageSize = 10, search = '' } = {}) => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('page_size', String(pageSize));
      if (search && search.trim()) {
        params.set('search', search.trim());
      }
      return adminRequest(`/api/v1/admin/users?${params.toString()}`, {
        method: 'GET',
      });
    },
  },

  ai: {
    getKeys: () =>
      adminRequest('/api/v1/admin/ai/keys', {
        method: 'GET',
      }),

    addKey: (key, setAsActive = false) =>
      adminRequest('/api/v1/admin/ai/keys', {
        method: 'POST',
        body: JSON.stringify({ key, set_as_active: setAsActive }),
      }),

    setActiveKey: (index) =>
      adminRequest('/api/v1/admin/ai/keys/active', {
        method: 'POST',
        body: JSON.stringify({ index }),
      }),

    setProvider: (provider) =>
      adminRequest('/api/v1/admin/ai/provider', {
        method: 'POST',
        body: JSON.stringify({ provider }),
      }),

    checkExhausted: (keyIndex = null) =>
      adminRequest('/api/v1/admin/ai/check-exhausted', {
        method: 'POST',
        body: JSON.stringify({ key_index: keyIndex }),
      }),
  },
};

