import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  HelpCircle,
  Newspaper,
  Radio,
  FileText,
  Settings,
  Images,
  ShieldCheck,
  UserCog,
  BadgeCheck,
  Flag,
  ScrollText,
  SearchCheck,
  HardHat, Tag, Wallet,
  UserX,
  Percent,
  Gauge,
  MessageCircle,
  Handshake,
} from 'lucide-react';
import { admin } from '../lib/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/properties', label: 'Properties', icon: Building2 },
  { to: '/leads', label: 'Leads', icon: Users },
  { to: '/banners', label: 'Banners', icon: Images },
  { to: '/blog', label: 'Blog', icon: Newspaper },
  { to: '/news', label: 'News & Insights', icon: Radio },
  { to: '/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/seo-pages', label: 'SEO Pages', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Marketplace (owner, agent and builder accounts). Counts come from /api/admin/overview.
const platformItems = [
  { to: '/whatsapp', label: 'WhatsApp messages', icon: MessageCircle },
  { to: '/moderation', label: 'Listing moderation', icon: ShieldCheck, count: 'pendingListings' },
  { to: '/members', label: 'Members', icon: UserCog },
  { to: '/verifications', label: 'Verification papers', icon: BadgeCheck, count: 'pendingVerifications' },
  { to: '/reports', label: 'Reported listings', icon: Flag, count: 'openReports' },
  { to: '/flagged', label: 'Flagged members', icon: UserX, count: 'flaggedUsers' },
  { to: '/rera', label: 'RERA numbers', icon: SearchCheck, count: 'reraToCheck' },
  { to: '/builder-pages', label: 'Builder pages', icon: HardHat },
  { to: '/package-prices', label: 'Package prices', icon: Tag },
  { to: '/packages', label: 'Packages & payments', icon: Wallet, count: 'pendingPayments' },
  { to: '/partner-programme', label: 'Partner programme', icon: Handshake, count: 'partnerApplications' },
  { to: '/rates', label: 'Rates & scores', icon: Percent },
  { to: '/usage', label: 'AI & WhatsApp usage', icon: Gauge },
  { to: '/audit', label: 'Audit log', icon: ScrollText },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-primary-light text-primary' : 'text-body hover:bg-slate-50 hover:text-heading'
  }`;

export default function Sidebar() {
  const location = useLocation();
  const [counts, setCounts] = useState({});

  useEffect(() => {
    admin.get('/overview').then((r) => setCounts(r.data || {})).catch(() => {});
  }, [location.pathname]);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
        <img src="/logo.svg" alt="Homique" className="h-10 w-auto" />
        <span className="rounded-md bg-primary-light px-1.5 py-0.5 text-[11px] font-semibold text-primary">Admin</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}
        <p className="px-3 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-muted">Marketplace</p>
        {platformItems.map(({ to, label, icon: Icon, count }) => (
          <NavLink key={to} to={to} className={linkClass}>
            <Icon className="h-5 w-5 shrink-0" />
            <span className="flex-1">{label}</span>
            {count && counts[count] > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{counts[count]}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <p className="text-xs text-muted">HomiqueGuide Admin v1.0</p>
        <p className="text-xs text-muted">India · UK · US</p>
      </div>
    </aside>
  );
}
