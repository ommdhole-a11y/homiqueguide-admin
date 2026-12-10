const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const AUTH_TOKEN_KEY = 'homique_admin_token';

function getToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

// Uploaded files come back as "/uploads/..." paths on the API server.
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');
export function assetUrl(url) {
  if (!url) return '';
  return url.startsWith('/') ? `${API_ORIGIN}${url}` : url;
}

export async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token && !options.skipAuth) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }

  return payload;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    }),

  me: () => request('/auth/me'),

  getDashboardStats: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/dashboard/stats${q}`);
  },

  getProperties: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/properties${q}`);
  },

  createProperty: (data) =>
    request('/properties', { method: 'POST', body: JSON.stringify(data) }),

  updateProperty: (id, data) =>
    request(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteProperty: (id) => request(`/properties/${id}`, { method: 'DELETE' }),

  getLeads: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/leads${q}`);
  },

  updateLead: (id, data) =>
    request(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  deleteLead: (id) => request(`/leads/${id}`, { method: 'DELETE' }),

  getFaqs: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/faqs${q}`);
  },

  createFaq: (data) => request('/faqs', { method: 'POST', body: JSON.stringify(data) }),

  updateFaq: (id, data) =>
    request(`/faqs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteFaq: (id) => request(`/faqs/${id}`, { method: 'DELETE' }),

  getSeoPages: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/seo-pages${q}`);
  },

  createSeoPage: (data) =>
    request('/seo-pages', { method: 'POST', body: JSON.stringify(data) }),

  updateSeoPage: (id, data) =>
    request(`/seo-pages/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteSeoPage: (id) => request(`/seo-pages/${id}`, { method: 'DELETE' }),

  getSettings: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/settings${q}`);
  },

  getBanners: (region) => {
    const q = region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : '';
    return request(`/banners${q}`);
  },

  createBanner: (data) => request('/banners', { method: 'POST', body: JSON.stringify(data) }),

  updateBanner: (id, data) =>
    request(`/banners/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteBanner: (id) => request(`/banners/${id}`, { method: 'DELETE' }),

  uploadImage: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/uploads', { method: 'POST', body: form });
  },

  updateSettings: (region, data) =>
    request(`/settings/${encodeURIComponent(region)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export { AUTH_TOKEN_KEY, API_BASE };

// Small 640 px WebP copy made for every upload; used for list thumbnails.
export function thumbUrl(url) {
  const m = /^\/uploads\/([A-Za-z0-9_-]+)\.webp$/.exec(url || '');
  return m ? `${API_ORIGIN}/uploads/${m[1]}-640.webp` : assetUrl(url);
}

// Platform moderation API (/api/admin/*, staff only).
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return s ? `?${s}` : '';
};
export const admin = {
  get: (path, params) => request(`/admin${path}${qs(params)}`),
  post: (path, body) => request(`/admin${path}`, { method: 'POST', body: JSON.stringify(body || {}) }),
  patch: (path, body) => request(`/admin${path}`, { method: 'PATCH', body: JSON.stringify(body || {}) }),
};

export const SITE_FOR_REGION = { India: 'https://homiqueguide.com', UK: 'https://uk.homiqueguide.com', US: 'https://us.homiqueguide.com' };
