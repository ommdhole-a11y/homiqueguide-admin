// All India listings (admin, owners, agents, builders) with the same
// add/edit form the user dashboard uses.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, ExternalLink, Building2, Eye, Heart, Share2, MessageCircle, Phone, Users, QrCode } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import QrCard from '../components/QrCard';
import { listings, thumbUrl } from '../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, when } from './platform/shared';
import { PURPOSE_LABELS, STATE, TYPE_LABELS, priceText } from '../listing-form/options';

// Views, saves, shares, WhatsApp / call clicks and leads for one listing.
const STAT_ITEMS = [
  ['views', Eye, 'Views', 'text-primary'],
  ['saves', Heart, 'Saved (likes)', 'text-rose-500'],
  ['shares', Share2, 'Shares', 'text-sky-600'],
  ['whatsapp', MessageCircle, 'WhatsApp clicks', 'text-emerald-600'],
  ['calls', Phone, 'Call clicks', 'text-indigo-600'],
  ['leads', Users, 'Leads', 'text-amber-600'],
];
function Engagement({ stats }) {
  if (!stats) return <span className="text-xs text-muted">—</span>;
  return (
    <div className="grid w-[168px] grid-cols-3 gap-x-2 gap-y-1">
      {STAT_ITEMS.map(([k, Icon, label, tone]) => (
        <span key={k} title={label} className="inline-flex items-center gap-1 text-xs font-semibold text-heading">
          <Icon className={`h-3.5 w-3.5 ${tone}`} /> {stats[k] ?? 0}
        </span>
      ))}
    </div>
  );
}

const STATE_TABS = [
  { value: '', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'in_review', label: 'In review' },
  { value: 'draft', label: 'Drafts' },
  { value: 'sold', label: 'Sold / rented' },
];
const TONE = { green: 'green', amber: 'amber', gray: 'gray', red: 'red', blue: 'blue' };

export default function Properties() {
  const [state, setState] = useState('');
  const [purpose, setPurpose] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [card, setCard] = useState(null);
  const { data, error: loadError, loading, reload } = useAdminLoad(
    () => listings.list({ state, purpose, q: query, page, limit: 25 }).then((r) => ({ data: r })),
    [state, purpose, query, page]
  );
  const rows = data?.data || [];
  const pages = Math.max(1, Math.ceil((data?.total || 0) / 25));

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? It will be removed from the website. Leads stay in the CRM. You can bring it back from Deleted items for 90 days.`)) return;
    try {
      await listings.remove(p.id);
      reload();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <Topbar title="Properties" subtitle="Every India listing: yours, owners', agents' and builders'" />
      <div className="p-4 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <form
            className="relative min-w-[240px] flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(q.trim());
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className="input-field pl-9" placeholder="Search title, locality, city or builder" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <select className="input-field w-auto" value={purpose} onChange={(e) => { setPurpose(e.target.value); setPage(1); }}>
            <option value="">Sell, rent and new projects</option>
            {Object.entries(PURPOSE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Link to="/properties/new" className="btn-primary"><Plus className="h-4 w-4" /> Add property</Link>
        </div>

        <Tabs tabs={STATE_TABS} value={state} onChange={(v) => { setState(v); setPage(1); }} />
        <ErrorText>{error || loadError}</ErrorText>

        {loading && !data ? (
          <Empty>Loading…</Empty>
        ) : rows.length === 0 ? (
          <Empty>No listings here yet.</Empty>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Engagement</th>
                  <th className="px-4 py-3">Listed by</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((p) => {
                  const st = STATE[p.state] || { label: p.state, tone: 'gray' };
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <Link to={`/properties/${p.id}`} className="flex items-center gap-3">
                          <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                            {p.coverUrl ? <img src={thumbUrl(p.coverUrl)} alt="" loading="lazy" className="h-full w-full object-contain" /> : <Building2 className="h-5 w-5 text-slate-300" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[280px] truncate font-medium text-heading">{p.title}</span>
                            <span className="block text-xs text-muted">{[p.locality, p.city].filter(Boolean).join(', ') || 'No location'} · {p.images.length} photos</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-body">
                        <span className="block font-medium">{PURPOSE_LABELS[p.purpose] || p.purpose}</span>
                        <span className="text-xs text-muted">{TYPE_LABELS[p.type] || p.type}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-heading">{priceText(p)}</td>
                      <td className="px-4 py-3"><Engagement stats={p.stats} /></td>
                      <td className="px-4 py-3 text-body">
                        <span className="block">{p.ownerName}</span>
                        <span className="text-xs capitalize text-muted">{p.listedBy}</span>
                      </td>
                      <td className="px-4 py-3"><Pill tone={TONE[st.tone]}>{st.label}</Pill></td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{when(p.updatedAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {p.state === 'live' && (
                            <a href={`https://homiqueguide.com/properties/${p.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-muted hover:bg-slate-100" title="View on website"><ExternalLink className="h-4 w-4" /></a>
                          )}
                          {p.state === 'live' && <button onClick={() => setCard(p)} className="rounded-lg p-2 text-muted hover:bg-slate-100" title="QR card" aria-label={`QR card of ${p.title}`}><QrCode className="h-4 w-4" /></button>}
                          <Link to={`/properties/${p.id}`} className="rounded-lg p-2 text-muted hover:bg-slate-100" title="Edit"><Pencil className="h-4 w-4" /></Link>
                          <button onClick={() => remove(p)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2 text-sm">
            <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-muted">Page {page} of {pages}</span>
            <button className="btn-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      <Modal isOpen={Boolean(card)} onClose={() => setCard(null)} title="QR card" size="md">{card && <QrCard type="properties" slug={card.slug} name={card.title} stamp={card.updatedAt} note="Scanning opens all live properties of this lister, with photos and prices. It keeps working after this one is sold." />}</Modal>
    </>
  );
}
