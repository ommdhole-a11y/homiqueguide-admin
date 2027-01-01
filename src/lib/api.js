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
    // An employee touched something outside their access, or the login ended.
    if (res.status === 403 && options.method) window.dispatchEvent(new CustomEvent('hq-denied', { detail: payload?.error || 'Your account cannot do this.' }));
    if (res.status === 401 && token && !options.skipAuth) window.dispatchEvent(new Event('hq-signed-out'));
    const err = new Error(payload?.error || `Request failed (${res.status})`);
    // Field errors and missing details for forms (e.g. the listing form).
    err.status = res.status;
    err.payload = payload;
    err.fields = payload?.fields || {};
    throw err;
  }

  return payload;
}

// Saves a file that needs the login, under its own name.
export async function downloadFile(path, name) {
  const res = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || 'The file could not be opened.');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    }),

  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),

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

  // One page with the tab counts and totals: see GET /api/leads on the server.
  getLeadPage: (params) => request(`/leads${qs(params)}`),

  updateLead: (id, data) =>
    request(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  getAssignees: (q = '') => request(`/leads/assignees?q=${encodeURIComponent(q)}`),
  assignLeads: (ids, userId) => request('/leads/assign', { method: 'POST', body: JSON.stringify({ ids, userId }) }),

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

  // Blog
  getPosts: (region) => request(`/blog${region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : ''}`),
  getPost: (id) => request(`/blog/${id}`),
  createPost: (data) => request('/blog', { method: 'POST', body: JSON.stringify(data) }),
  updatePost: (id, data) => request(`/blog/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePost: (id) => request(`/blog/${id}`, { method: 'DELETE' }),
  // News & Insights
  getNewsList: (region) => request(`/news${region && region !== 'All' ? `?region=${encodeURIComponent(region)}` : ''}`),
  getNews: (id) => request(`/news/${id}`),
  createNews: (data) => request('/news', { method: 'POST', body: JSON.stringify(data) }),
  updateNews: (id, data) => request(`/news/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNews: (id) => request(`/news/${id}`, { method: 'DELETE' }),
  uploadBlogImage: (file, name) => {
    const form = new FormData();
    form.append('file', file);
    return request(`/uploads?scope=blog${name ? `&name=${encodeURIComponent(name)}` : ''}`, { method: 'POST', body: form });
  },

  // name: e.g. the banner title, used for a search-friendly file name.
  uploadImage: (file, name) => {
    const form = new FormData();
    form.append('file', file);
    return request(`/uploads${name ? `?scope=banners&name=${encodeURIComponent(name)}` : ''}`, { method: 'POST', body: form });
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
  return url && url.endsWith('.webp') ? assetUrl(url.replace(/\.webp$/, '-640.webp')) : assetUrl(url);
}

// Platform moderation API (/api/admin/*, staff only).
const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return s ? `?${s}` : '';
};
export const admin = {
  get: (path, params) => request(`/admin${path}${qs(params)}`),
  post: (path, body) => request(`/admin${path}`, { method: 'POST', body: JSON.stringify(body || {}) }),
  put: (path, body) => request(`/admin${path}`, { method: 'PUT', body: JSON.stringify(body || {}) }),
  patch: (path, body) => request(`/admin${path}`, { method: 'PATCH', body: JSON.stringify(body || {}) }),
};

export const SITE_FOR_REGION = { India: 'https://homiqueguide.com', UK: 'https://uk.homiqueguide.com', US: 'https://us.homiqueguide.com' };

// Listings (same form as the user dashboard). Returns what the shared
// listing form expects: see src/listing-form/ListingForm.jsx.
const json = (method, body) => ({ method, body: JSON.stringify(body || {}) });
export const listings = {
  list: (params) => request(`/admin/listings${qs(params)}`),
  remove: (id) => request(`/admin/listings/${id}`, { method: 'DELETE' }),
  adapter: {
    meta: () => request('/admin/listings/meta').then((r) => r.data),
    get: (id) => request(`/admin/listings/${id}`).then((r) => r.data),
    create: (body) => request('/admin/listings', json('POST', body)).then((r) => r.data),
    update: (id, body) => request(`/admin/listings/${id}`, json('PUT', body)),
    saveMedia: (id, items) => request(`/admin/listings/${id}/media`, json('PUT', { items })),
    publish: (id) => request(`/admin/listings/${id}/publish`, json('POST')).then((r) => r.data),
    unpublish: (id) => request(`/admin/listings/${id}/unpublish`, json('POST')).then((r) => r.data),
    upload: (file, use, listingId) => {
      const form = new FormData();
      form.append('file', file);
      const q = use === 'listing' ? `scope=properties${listingId ? `&property=${encodeURIComponent(listingId)}` : ''}` : 'scope=document';
      return request(`/uploads?${q}`, { method: 'POST', body: form }).then((r) => r.data);
    },
    fileUrl: assetUrl,
    publicUrl: (p) => `https://homiqueguide.com/properties/${p.slug}`,
  },
};
