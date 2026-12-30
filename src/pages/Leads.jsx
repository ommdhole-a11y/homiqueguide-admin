import { useEffect, useMemo, useState } from 'react';
import {
  Search, Filter, Building2, MapPin, Phone, MessageCircle, Mail, ExternalLink, AlarmClock, CalendarCheck,
  Users, Inbox, Home, StickyNote, Eye, UserRound, Download, UserPlus, Check, Briefcase, MoreHorizontal, Loader2,
} from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { useRegion } from '../context/RegionContext';
import { api, request, thumbUrl } from '../lib/api';
import { LEAD_INTERESTS, LEAD_STATUSES } from '../data/constants';
import { priceText } from '../listing-form/options';
import { when } from './platform/shared';

const STATUS_STYLE = {
  New: 'bg-primary-light text-primary',
  Contacted: 'bg-amber-50 text-amber-700',
  Qualified: 'bg-secondary-light text-secondary',
  Closed: 'bg-emerald-50 text-emerald-700',
  Lost: 'bg-red-50 text-red-700',
};
const STAGE_STYLE = {
  new: 'bg-primary-light text-primary',
  contacted: 'bg-sky-50 text-sky-700',
  qualified: 'bg-sky-50 text-sky-700',
  visit_scheduled: 'bg-amber-50 text-amber-700',
  visit_done: 'bg-amber-50 text-amber-700',
  negotiation: 'bg-amber-50 text-amber-700',
  won: 'bg-emerald-50 text-emerald-700',
  lost: 'bg-red-50 text-red-700',
};
const SOURCE = {
  property_enquiry: 'Enquiry form',
  site_visit_request: 'Visit request',
  whatsapp_click: 'WhatsApp click',
  whatsapp_bot: 'WhatsApp bot',
  call_click: 'Call click',
  channel_partner: 'Channel partner',
  contact: 'Contact form',
  dealers: 'Dealer / builder form',
  packages_owner: 'Packages page: owner',
  packages_agent: 'Packages page: broker',
  packages_developer: 'Packages page: builder',
  packages_partner: 'Packages page: partner',
  dealer_page: 'Broker’s own page',
  builder_page: 'Builder’s own page',
  visit_booking: 'Visit booking',
  whatsapp: 'WhatsApp bot',
  walk_in: 'Walk-in',
  phone: 'Phone call',
  referral: 'Referral',
  social: 'Social media',
  voice: 'Voice listing',
};
const SOURCE_ICON = { whatsapp_click: MessageCircle, whatsapp_bot: MessageCircle, call_click: Phone, site_visit_request: CalendarCheck };
// Tabs. The server puts every lead in exactly one group.
const GROUPS = [
  { key: 'all', label: 'All leads', icon: Users, hint: 'Every enquiry from every place.' },
  { key: 'property', label: 'Property', icon: Home, hint: 'Enquiry form, visit request, or a Call / WhatsApp tap on a property page.' },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, hint: 'People who chatted with the WhatsApp bot.' },
  { key: 'contact', label: 'Contact form', icon: Mail, hint: 'Messages from the Contact us page.' },
  { key: 'dealers', label: 'Dealers / Builders', icon: Briefcase, hint: 'Messages from the For Dealers / Builders page.' },
  { key: 'packages', label: 'Package callbacks', icon: Briefcase, hint: 'People who asked for a call or quote about a package.' },
  { key: 'other', label: 'Other', icon: MoreHorizontal, hint: 'Channel partners, referrals and leads added by hand.' },
];

// A spreadsheet runs a cell that starts with = + - @, so those are made plain
// text. Phones get spaces, or Excel turns them into 9.18E+11.
const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const phoneText = (p) => String(p || '').replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2').replace(/^(\+\d{2})(\d{4})(\d+)$/, '$1 $2 $3');
function downloadLeads(rows, name) {
  const cols = [
    ['Name', (l) => l.name], ['Phone', (l) => phoneText(l.phone)], ['Email', (l) => l.email],
    ['Lead type', (l) => GROUPS.find((g) => g.key === l.group)?.label], ['Source', (l) => SOURCE[l.source] || l.source],
    ['Interest', (l) => INTEREST[l.interest] || l.interest], ['Status', (l) => l.status], ['Assigned to', (l) => l.assignedName],
    ['Property', (l) => l.property?.title || l.projectName], ['Property place', (l) => place(l.property)], ['Property price', (l) => (l.property ? priceText(l.property) : '')],
    ['Lister', (l) => l.listerName], ['Property link', (l) => (l.property?.status === 'Active' ? siteUrl(l.property) : '')],
    ['Budget', (l) => l.budget], ['Message', (l) => l.message], ['Next follow-up', (l) => (l.nextFollowUpAt ? when(l.nextFollowUpAt) : '')],
    ['Region', (l) => l.region], ['Received', (l) => when(l.createdAt)],
  ];
  const csv = [cols.map(([h]) => cell(h)).join(','), ...rows.map((l) => cols.map(([, f]) => cell(f(l))).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `leads-${name}-${new Date().toLocaleDateString('en-CA')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const INTEREST = { buying: 'Buying', selling: 'Selling', renting: 'Renting', investing: 'Investing' };
const KIND = {
  created: 'Lead created', note: 'Note', call: 'Call', whatsapp: 'WhatsApp', email: 'Email', meeting: 'Meeting',
  stage: 'Stage changed', assign: 'Assignment', visit: 'Site visit', followup: 'Follow-up', duplicate: 'Enquired again', deal: 'Deal',
};

const toDate = (s) => (s ? new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z') : null);
const place = (p) => [p?.locality, p?.city].filter(Boolean).join(', ');
const siteUrl = (p) => `https://homiqueguide.com/properties/${p.slug}`;
const waLink = (phone, text) => `https://wa.me/${String(phone).replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const isOverdue = (l) => l.nextFollowUpAt && toDate(l.nextFollowUpAt) < new Date();

function Thumb({ property, size = 'h-14 w-20' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/70`}>
      {property?.coverUrl ? (
        <img src={thumbUrl(property.coverUrl)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Building2 className="h-5 w-5 text-slate-300" />
      )}
    </span>
  );
}

function SourceBadge({ source }) {
  const Icon = SOURCE_ICON[source] || Inbox;
  const tone = source === 'whatsapp_click' || source === 'whatsapp_bot' ? 'bg-emerald-50 text-emerald-700' : source === 'call_click' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-body';
  return (
    <span className={`badge inline-flex items-center gap-1 ${tone}`}>
      <Icon className="h-3 w-3" /> {SOURCE[source] || source}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
      <div>
        <p className="text-2xl font-bold text-heading">{value}</p>
        <p className="text-sm text-muted">{label}</p>
      </div>
    </div>
  );
}

function AssignModal({ leads, onClose, onDone }) {
  const [q, setQ] = useState('');
  const [people, setPeople] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (leads) { setQ(''); setError(''); } }, [leads]);
  useEffect(() => {
    if (!leads) return undefined;
    let on = true;
    const t = setTimeout(() => api.getAssignees(q).then((r) => on && setPeople(r.data)).catch((e) => on && setError(e.message)), 200);
    return () => { on = false; clearTimeout(t); };
  }, [q, leads]);
  const give = async (userId) => {
    setBusy(userId || 'none'); setError('');
    try { const r = await api.assignLeads(leads.map((l) => l.id), userId); onDone(r.data); } catch (e) { setError(e.message); } finally { setBusy(''); }
  };
  const now = leads?.length === 1 ? leads[0].assignedTo : '';
  return (
    <Modal isOpen={Boolean(leads)} onClose={onClose} title={leads?.length === 1 ? `Assign lead: ${leads[0].name}` : `Assign ${leads?.length || 0} leads`}>
      <p className="mb-3 text-sm text-muted">The person gets a notification and sees the lead, with its phone number, in their own dashboard.</p>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input autoFocus className="input-field pl-10" placeholder="Search name, phone or email" aria-label="Search a person" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto">
        {people?.map((u) => (
          <li key={u.id}>
            <button type="button" disabled={Boolean(busy)} onClick={() => give(u.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-primary-light disabled:opacity-60">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">{(u.name || '?')[0].toUpperCase()}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-heading">{u.name}</span><span className="block truncate text-xs text-muted">{[u.phone, u.email].filter(Boolean).join(' · ')}</span></span>
              <span className="badge bg-slate-100 capitalize text-body">{u.staff ? 'Our team' : (u.activeRole || 'member').replace('_', ' ')}</span>
              {busy === u.id ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : now === u.id && <Check className="h-4 w-4 text-emerald-600" />}
            </button>
          </li>
        ))}
        {people && !people.length && <li className="py-6 text-center text-sm text-muted">No active account found.</li>}
      </ul>
      {leads?.some((l) => l.assignedTo) && <button type="button" disabled={Boolean(busy)} onClick={() => give('')} className="mt-3 text-sm font-semibold text-red-600 hover:underline">Remove the assigned person</button>}
    </Modal>
  );
}

function LeadDetail({ id, onClose }) {
  const [lead, setLead] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    setLead(null);
    request(`/leads/${id}`).then((r) => setLead(r.data)).catch((e) => setError(e.message));
  }, [id]);

  const p = lead?.property;
  return (
    <Modal isOpen={Boolean(id)} onClose={onClose} title={lead ? `Lead: ${lead.name}` : 'Lead'} size="lg">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!lead && !error && <p className="text-sm text-muted">Loading…</p>}
      {lead && (
        <div className="space-y-6">
          {p ? (
            <div className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:flex-row">
              <span className="block h-40 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-48">
                {p.coverUrl ? <img src={thumbUrl(p.coverUrl)} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center"><Building2 className="h-8 w-8 text-slate-300" /></span>}
              </span>
              <div className="min-w-0 flex-1 py-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Enquiry for</p>
                <p className="mt-1 font-semibold text-heading">{p.title}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" /> {place(p) || 'No location'}</p>
                <p className="mt-2 text-lg font-bold text-heading">{priceText(p)}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-sm">
                  {lead.listerName && <span className="inline-flex items-center gap-1 text-body"><UserRound className="h-3.5 w-3.5 text-muted" /> Listed by {lead.listerName}</span>}
                  {p.status === 'Active' && <a href={siteUrl(p)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline"><ExternalLink className="h-3.5 w-3.5" /> View on website</a>}
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted">{lead.projectName ? `Project: ${lead.projectName}` : 'Not linked to a property (came from the contact form or was added by hand).'}</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 text-sm">
              <p><span className="text-muted">Mobile:</span> <span className="font-medium text-heading">{lead.phone || '—'}</span></p>
              {lead.email && <p className="break-all"><span className="text-muted">Email:</span> <span className="font-medium text-heading">{lead.email}</span></p>}
              <p><span className="text-muted">Received:</span> <span className="text-heading">{when(lead.createdAt)}</span></p>
              <p className="flex flex-wrap items-center gap-2"><SourceBadge source={lead.source} /><span className={`badge ${STAGE_STYLE[lead.stage] || 'bg-slate-100 text-body'}`}>{lead.stageLabel}</span></p>
              {lead.assignedName && <p><span className="text-muted">Handled by:</span> <span className="text-heading">{lead.assignedName}</span></p>}
              {lead.budget && <p><span className="text-muted">Budget:</span> <span className="text-heading">{lead.budget}</span></p>}
            </div>
            <div className="flex flex-wrap content-start gap-2">
              {lead.phone && <a href={`tel:${lead.phone}`} className="btn-secondary inline-flex items-center gap-1.5 text-sm"><Phone className="h-4 w-4" /> Call</a>}
              {lead.phone && <a href={waLink(lead.phone, `Hi ${lead.name}, this is HomiqueGuide about your enquiry${p ? ` for ${p.title}` : ''}.`)} target="_blank" rel="noreferrer" className="btn-secondary inline-flex items-center gap-1.5 text-sm"><MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp</a>}
              {lead.email && <a href={`mailto:${lead.email}`} className="btn-secondary inline-flex items-center gap-1.5 text-sm"><Mail className="h-4 w-4" /> Email</a>}
            </div>
          </div>

          {lead.message && (
            <div>
              <h4 className="mb-1.5 text-sm font-semibold text-heading">Message</h4>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-body">{lead.message}</p>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-heading"><AlarmClock className="h-4 w-4 text-primary" /> Follow-ups</h4>
              {lead.followUps.length ? (
                <ul className="space-y-2 text-sm">
                  {lead.followUps.map((f) => {
                    const late = !f.doneAt && toDate(f.dueAt) < new Date();
                    return (
                      <li key={f.id} className={`rounded-xl border px-3 py-2 ${f.doneAt ? 'border-slate-100 text-muted line-through' : late ? 'border-red-200 bg-red-50/60' : 'border-slate-200'}`}>
                        <p className={late ? 'font-semibold text-red-700' : 'font-medium text-heading'}>{when(f.dueAt)}{late ? ' · overdue' : f.doneAt ? ' · done' : ''}</p>
                        {f.note && <p className="text-body">{f.note}</p>}
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="text-sm text-muted">The lister has not planned a follow-up yet.</p>}
              {lead.visits.length > 0 && (
                <>
                  <h4 className="mb-2 mt-4 flex items-center gap-1.5 text-sm font-semibold text-heading"><CalendarCheck className="h-4 w-4 text-primary" /> Site visits</h4>
                  <ul className="space-y-1.5 text-sm">
                    {lead.visits.map((v) => <li key={v.id} className="flex justify-between gap-2"><span>{when(v.scheduledAt)}</span><span className="capitalize text-muted">{v.status.replace('_', ' ')}</span></li>)}
                  </ul>
                </>
              )}
            </div>
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-heading"><StickyNote className="h-4 w-4 text-primary" /> Timeline</h4>
              <ol className="relative space-y-3 border-l border-slate-200 pl-4 text-sm">
                {lead.activities.map((a) => (
                  <li key={a.id}>
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                    <p className="font-medium text-heading">{KIND[a.kind] || a.kind}{a.actor && <span className="font-normal text-muted"> · {a.actor}</span>}</p>
                    {a.body && <p className="whitespace-pre-wrap break-words text-body">{a.body.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/, (m) => when(m))}</p>}
                    <p className="text-xs text-muted">{when(a.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Leads() {
  const { region, filterByRegion } = useRegion();
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [interestFilter, setInterestFilter] = useState('All');
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [group, setGroup] = useState('all');
  const [assignedFilter, setAssignedFilter] = useState('All');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [picked, setPicked] = useState(() => new Set());
  const [assigning, setAssigning] = useState(null);
  useEffect(() => { setPicked(new Set()); }, [group, region, statusFilter, interestFilter, assignedFilter, from, to, search]);

  const load = async () => {
    try {
      const res = await api.getLeads(region);
      setLeads(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const inRegion = useMemo(() => filterByRegion(leads), [leads, filterByRegion]);
  const inGroup = useMemo(() => (group === 'all' ? inRegion : inRegion.filter((l) => l.group === group)), [inRegion, group]);
  const assignees = useMemo(() => [...new Map(inRegion.filter((l) => l.assignedTo).map((l) => [l.assignedTo, l.assignedName])).entries()], [inRegion]);
  const filtered = useMemo(() => {
    let result = inGroup;
    if (assignedFilter === 'none') result = result.filter((l) => !l.assignedTo);
    else if (assignedFilter !== 'All') result = result.filter((l) => l.assignedTo === assignedFilter);
    if (from) result = result.filter((l) => toDate(l.createdAt) >= new Date(`${from}T00:00:00`));
    if (to) result = result.filter((l) => toDate(l.createdAt) <= new Date(`${to}T23:59:59`));
    if (statusFilter !== 'All') result = result.filter((l) => l.status === statusFilter);
    if (interestFilter !== 'All') result = result.filter((l) => l.interest === interestFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          (l.email || '').toLowerCase().includes(q) ||
          (l.phone || '').includes(q) ||
          (l.property?.title || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [inGroup, statusFilter, interestFilter, assignedFilter, from, to, search]);
  const chosen = filtered.filter((l) => picked.has(l.id));
  const toggle = (id) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const applyAssigned = (rows) => {
    const m = new Map(rows.map((r) => [r.id, r]));
    setLeads((ls) => ls.map((l) => m.get(l.id) || l));
    setAssigning(null); setPicked(new Set());
  };
  const Tab = GROUPS.find((g) => g.key === group);

  const stats = useMemo(() => ({
    total: inGroup.length,
    fresh: inGroup.filter((l) => l.status === 'New').length,
    unassigned: inGroup.filter((l) => !l.assignedTo).length,
    overdue: inGroup.filter(isOverdue).length,
  }), [inGroup]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.updateLead(id, { status });
      setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <Topbar title="Leads Management" subtitle="Property, WhatsApp, contact form and dealer leads, each in its own tab" />

      <main className="p-8">
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div role="tablist" aria-label="Lead type" className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {GROUPS.map(({ key, label, icon: Icon }) => {
            const n = key === 'all' ? inRegion.length : inRegion.filter((l) => l.group === key).length;
            const on = group === key;
            return (
              <button key={key} type="button" role="tab" aria-selected={on} onClick={() => setGroup(key)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-primary text-white shadow-md shadow-primary/25' : 'bg-white text-body ring-1 ring-slate-200 hover:text-primary hover:ring-primary/40'}`}>
                <Icon className="h-4 w-4" /> {label} <span className={`rounded-full px-2 py-0.5 text-xs ${on ? 'bg-white/20' : 'bg-slate-100 text-muted'}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <p className="mb-6 text-sm text-muted">{Tab.hint}</p>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Users} label={group === 'all' ? 'Total leads' : `${Tab.label} leads`} value={stats.total} tone="bg-primary-light text-primary" />
          <StatCard icon={Inbox} label="New, not contacted" value={stats.fresh} tone="bg-amber-50 text-amber-600" />
          <StatCard icon={UserPlus} label="Not assigned yet" value={stats.unassigned} tone="bg-emerald-50 text-emerald-600" />
          <StatCard icon={AlarmClock} label="Follow-up overdue" value={stats.overdue} tone="bg-red-50 text-red-600" />
        </div>

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input type="text" placeholder="Search name, phone, email or property..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted"><Filter className="h-4 w-4" /> Filters:</div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto py-2 text-sm">
              <option value="All">All Statuses</option>
              {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={interestFilter} onChange={(e) => setInterestFilter(e.target.value)} className="input-field w-auto py-2 text-sm">
              <option value="All">All Interests</option>
              {LEAD_INTERESTS.map((i) => <option key={i} value={i}>{INTEREST[i] || i}</option>)}
            </select>
            <select aria-label="Assigned to" value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)} className="input-field w-auto py-2 text-sm">
              <option value="All">Assigned: anyone</option>
              <option value="none">Not assigned</option>
              {assignees.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <input type="date" aria-label="From date" title="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="input-field w-auto py-2 text-sm" />
            <input type="date" aria-label="To date" title="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input-field w-auto py-2 text-sm" />
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {chosen.length > 0 && <strong className="text-primary">{chosen.length} selected · </strong>}Showing {filtered.length} lead{filtered.length !== 1 ? 's' : ''}
          {region !== 'All' ? ` in ${region}` : ''}
        </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!chosen.length} onClick={() => setAssigning(chosen)} title={chosen.length ? '' : 'Tick leads in the list first'} className="btn-secondary inline-flex items-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"><UserPlus className="h-4 w-4" /> Assign{chosen.length ? ` (${chosen.length})` : ''}</button>
            <button type="button" disabled={!filtered.length} onClick={() => downloadLeads(chosen.length ? chosen : filtered, group)} className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50"><Download className="h-4 w-4" /> Download {chosen.length ? `selected (${chosen.length})` : `(${filtered.length})`}</button>
          </div>
        </div>

        {!filtered.length ? (
          <div className="card p-10 text-center text-sm text-muted">No leads match your filters.</div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-10 py-3 pl-4"><input type="checkbox" aria-label="Select all" className="h-4 w-4 accent-primary" checked={chosen.length === filtered.length} onChange={() => setPicked(chosen.length === filtered.length ? new Set() : new Set(filtered.map((l) => l.id)))} /></th>
                  <th className="px-3 py-3">Lead</th>
                  <th className="px-3 py-3">{['contact', 'dealers', 'packages', 'whatsapp'].includes(group) ? 'Message' : 'Property'}</th>
                  <th className="px-3 py-3">Source</th>
                  <th className="px-3 py-3">Follow-up</th>
                  <th className="px-3 py-3">Assigned to</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Received</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => {
                  const p = l.property;
                  const late = isOverdue(l);
                  return (
                    <tr key={l.id} className="cursor-pointer transition-colors hover:bg-primary-light/30" onClick={() => setOpenId(l.id)}>
                      <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${l.name}`} className="h-4 w-4 accent-primary" checked={picked.has(l.id)} onChange={() => toggle(l.id)} /></td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-heading">{l.name}</p>
                        <p className="text-xs text-muted">{l.phone}</p>
                        <p className="mt-1 flex flex-wrap gap-1">
                          <span className="badge bg-slate-100 text-body">{INTEREST[l.interest] || l.interest}</span>
                          <span className="badge bg-secondary-light text-secondary">{l.region}</span>
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {p ? (
                          <div className="flex items-center gap-3">
                            <Thumb property={p} />
                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate font-medium text-heading">{p.title}</p>
                              <p className="flex items-center gap-1 text-xs text-muted"><MapPin className="h-3 w-3" /> {place(p) || 'No location'}</p>
                              <p className="text-xs font-semibold text-heading">{priceText(p)}</p>
                              {l.listerName && <p className="text-xs text-muted">By {l.listerName}</p>}
                            </div>
                          </div>
                        ) : (
                          <p className="line-clamp-3 max-w-[280px] whitespace-pre-wrap text-xs text-body">{l.projectName ? `Project: ${l.projectName}` : l.message || 'General enquiry'}</p>
                        )}
                      </td>
                      <td className="px-3 py-3"><SourceBadge source={l.source} /></td>
                      <td className="px-3 py-3">
                        {l.nextFollowUpAt ? (
                          <span className={`inline-flex items-center gap-1 text-xs ${late ? 'font-semibold text-red-600' : 'text-body'}`}>
                            <AlarmClock className="h-3.5 w-3.5" /> {when(l.nextFollowUpAt)}{late ? ' · overdue' : ''}
                          </span>
                        ) : (
                          <span className="text-xs text-muted">None planned</span>
                        )}
                        <p className="mt-1"><span className={`badge ${STAGE_STYLE[l.stage] || 'bg-slate-100 text-body'}`}>{l.stageLabel}</span></p>
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => setAssigning([l])} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${l.assignedName ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border border-dashed border-slate-300 text-muted hover:border-primary hover:text-primary'}`}>{l.assignedName ? <UserRound className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />} {l.assignedName || 'Assign'}</button>
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <select aria-label={`Status for ${l.name}`} className={`input-field w-auto py-1 text-xs font-medium ${STATUS_STYLE[l.status] || ''}`} value={l.status} onChange={(e) => handleStatusChange(l.id, e.target.value)}>
                          {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">{when(l.createdAt)}</td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          {l.phone && <a href={`tel:${l.phone}`} className="rounded-lg p-2 text-primary hover:bg-primary-light" title="Call"><Phone className="h-4 w-4" /></a>}
                          {l.phone && <a href={waLink(l.phone)} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50" title="WhatsApp"><MessageCircle className="h-4 w-4" /></a>}
                          <button onClick={() => setOpenId(l.id)} className="rounded-lg p-2 text-muted hover:bg-slate-100" title="View details"><Eye className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <AssignModal leads={assigning} onClose={() => setAssigning(null)} onDone={applyAssigned} />
      <LeadDetail id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
