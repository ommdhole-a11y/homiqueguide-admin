import { useState } from 'react';
import { Check, X, MessageSquareWarning, ExternalLink, FileText } from 'lucide-react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { admin, assetUrl, SITE_FOR_REGION } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, Pager, when, money } from './shared';

const LIMIT = 50;
const TABS = [
  { value: 'pending', label: 'Waiting for review' },
  { value: 'changes_requested', label: 'Changes requested' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'approved', label: 'Approved' },
];

function Detail({ p }) {
  const rows = [
    ['Purpose', p.purpose], ['Type', `${p.category} · ${p.type}`], ['BHK', p.bhk], ['Furnishing', p.furnishing],
    ['Carpet area', p.carpetArea && `${p.carpetArea} ${p.areaUnit || 'sqft'}`], ['Floor', p.floorNo != null && `${p.floorNo} of ${p.totalFloors ?? '?'}`],
    ['Possession', p.purpose === 'sale' && p.possession?.replace('_', ' ')],
    ['Deposit', p.purpose === 'rent' && p.deposit && money(p.deposit, p.region)], ['Available from', p.purpose === 'rent' && p.availableFrom],
    ['Preferred tenants', p.purpose === 'rent' && p.preferredTenants], ['State', p.state], ['Approvals', p.approvals?.length && p.approvals.map((a) => a.short || a).join(', ')],
    ['Unit types', p.configurations?.length && p.configurations.join(', ')], ['Price range', p.priceMax && `${money(p.price, p.region)} – ${money(p.priceMax, p.region)}`],
    ['Project status', p.projectStatus?.replace('_', ' ')], ['Possession date', p.possessionDate], ['RERA', p.reraNumber], ['Builder', p.builderName],
    ['Unit sizes', p.areaMax && `${p.carpetArea ?? '?'}–${p.areaMax} ${p.areaUnit || 'sqft'}`], ['Total units', p.totalUnits],
    ['Address', [p.address, p.locality, p.city, p.pincode].filter(Boolean).join(', ')],
  ].filter(([, v]) => v);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-2">
        {p.images?.length ? (
          <div className="grid grid-cols-3 gap-2">
            {p.images.map((m) => <a key={m.url} href={assetUrl(m.url)} target="_blank" rel="noreferrer"><img src={assetUrl(m.url)} alt={m.caption || ''} className="aspect-square w-full rounded-lg bg-slate-100 object-contain" /></a>)}
          </div>
        ) : <p className="text-sm text-red-600">No photos.</p>}
        {[...(p.floorPlans || []), ...(p.documents || [])].map((d) => (
          <a key={d.url} href={assetUrl(d.viewUrl || d.url)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-primary"><FileText className="h-4 w-4" /> {d.caption || d.url.split('/').pop()}</a>
        ))}
        {p.videoUrl && <a href={p.videoUrl} target="_blank" rel="noreferrer" className="text-sm text-primary">Video link</a>}
      </div>
      <div className="space-y-3 text-sm">
        <dl className="grid grid-cols-3 gap-x-3 gap-y-1.5">
          {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="col-span-2 capitalize text-heading">{v}</dd></div>)}
        </dl>
        {p.amenities?.length > 0 && <p className="text-muted">Amenities: <span className="text-heading">{p.amenities.join(', ')}</span></p>}
        <p className="whitespace-pre-line text-body">{p.description || <em className="text-red-600">No description</em>}</p>
        {p.flags?.length > 0 && <div className="rounded-lg bg-amber-50 p-3 text-amber-800"><p className="font-semibold">Check these first</p><ul className="list-disc pl-5">{p.flags.map((f) => <li key={f.code}>{f.text}</li>)}</ul></div>}
        {p.trust && <p>Trust score <strong>{p.trust.score}/100</strong>: {p.trust.reasons.map((r) => r.text).join('; ') || 'nothing verified yet'}</p>}
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="font-medium text-heading">{p.ownerName}{p.organizationName ? ` · ${p.organizationName}` : ''}</p>
          <p className="text-muted">{[p.ownerEmail, p.ownerPhone].filter(Boolean).join(' · ')} · listed by {p.listedBy}</p>
        </div>
        {p.history?.length > 0 && (
          <div>
            <p className="mb-1 font-medium text-heading">History</p>
            <ul className="space-y-1 text-xs text-muted">{p.history.map((h, i) => <li key={i}>{when(h.created_at)} · {h.action.replace('_', ' ')}{h.note ? ` — ${h.note}` : ''}</li>)}</ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Moderation() {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const list = useAdminLoad(() => admin.get('/moderation', { status, page, limit: LIMIT }), [status, page]);

  const act = async (action) => {
    setBusy(true);
    setErr('');
    try {
      await admin.post(`/properties/${open.id}/moderate`, { action, note });
      setOpen(null);
      setNote('');
      list.reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Topbar title="Listing moderation" subtitle="Listings posted by owners, agents and builders go live only after approval." />
      <div className="p-4 sm:p-8">
        <Tabs tabs={TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
        <ErrorText>{list.error}</ErrorText>
        {list.loading && !list.data ? <Empty>Loading…</Empty> : !list.data?.length ? <Empty>Nothing here.</Empty> : (
          <div className="card divide-y divide-slate-100">
            {list.data.map((p) => (
              <button key={p.id} onClick={() => { setOpen(p); setNote(''); setErr(''); }} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-50">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.coverUrl && <img src={assetUrl(p.coverUrl)} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-heading">{p.title}</p>
                  <p className="text-sm text-muted">{[p.locality, p.city].filter(Boolean).join(', ')} · {p.region} · {money(p.price, p.region)} · {p.images?.length || 0} photos</p>
                  <p className="text-xs text-muted">{p.ownerName}{p.organizationName ? ` · ${p.organizationName}` : ''} · {when(p.submittedAt || p.updatedAt)}</p>
                </div>
                {p.flags?.length > 0 && <Pill tone="red">{p.flags.length} to check</Pill>}
                <Pill tone={{ pending: 'amber', approved: 'green', rejected: 'red', changes_requested: 'amber' }[p.moderationStatus]}>{p.moderationStatus.replace('_', ' ')}</Pill>
              </button>
            ))}
          </div>
        )}
        <Pager page={page} limit={LIMIT} total={list.total} onPage={setPage} />
      </div>
      <Modal isOpen={Boolean(open)} onClose={() => setOpen(null)} title={open?.title || ''} size="xl">
        {open && (
          <div className="space-y-5">
            <ErrorText>{err}</ErrorText>
            <Detail p={open} />
            {open.state === 'live' && <a className="inline-flex items-center gap-1 text-sm text-primary" href={`${SITE_FOR_REGION[open.region]}/properties/${open.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Open on website</a>}
            <div>
              <label className="label-field" htmlFor="mod-note">Note to the owner (required to reject or ask for changes)</label>
              <textarea id="mod-note" className="input-field min-h-[80px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please add photos of the kitchen and correct the carpet area." />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button className="btn-danger" disabled={busy} onClick={() => act('reject')}><X className="h-4 w-4" /> Reject</button>
              <button className="btn-secondary" disabled={busy} onClick={() => act('changes')}><MessageSquareWarning className="h-4 w-4" /> Ask for changes</button>
              {open.moderationStatus !== 'approved' && <button className="btn-primary" disabled={busy} onClick={() => act('approve')}><Check className="h-4 w-4" /> Approve and publish</button>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
