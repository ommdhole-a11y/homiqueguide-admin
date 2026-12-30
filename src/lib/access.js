// Which section each page belongs to. The server checks the same on every
// request (homiqueguide-server/src/lib/staff.js); this only keeps the menu tidy.
const PAGES = {
  '': 'dashboard', properties: 'properties', leads: 'leads', banners: 'banners', blog: 'blog', news: 'news', faqs: 'faqs', 'seo-pages': 'seo', settings: 'settings',
  mails: 'mails', whatsapp: 'whatsapp', moderation: 'moderation', members: 'members', verifications: 'verifications', reports: 'reports', flagged: 'flagged', rera: 'rera',
  'builder-pages': 'builders', 'package-prices': 'prices', packages: 'packages', rates: 'rates', storage: 'storage', usage: 'usage',
};
const pageOf = (path) => path.split('/')[1] || '';
export const isEmployee = (user) => user?.role === 'staff';
export function canOpen(user, path) {
  if (!isEmployee(user)) return true;
  const page = pageOf(path);
  if (page === 'my-password') return true;
  const s = PAGES[page];
  return s === 'mails' ? Boolean(user.mail) : Boolean(user.access?.[s]);
}
export const viewOnly = (user, path) => isEmployee(user) && user.access?.[PAGES[pageOf(path)]] === 'view';
export const firstPage = (user) => { const p = Object.keys(PAGES).find((k) => canOpen(user, `/${k}`)); return p === undefined ? '/my-password' : `/${p}`; };
