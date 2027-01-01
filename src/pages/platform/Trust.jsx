import { useState } from 'react';
import { FileText, ExternalLink } from 'lucide-react';
import Topbar from '../../components/Topbar';
import { admin, assetUrl, SITE_FOR_REGION } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, Pager, when } from './shared';

const LIMIT = 50;

function Verifications() {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [notes, setNotes] = useState({});
  const [err, setErr] = useState('');
  const list = useAdminLoad(() => admin.get('/verifications', { status, page, limit: LIMIT }), [status, page]);
  const act = async (v, action) => {
    setErr('');
    try {
      await admin.post(`/verifications/${v.id}`, { action, note: notes[v.id] || '' });
      list.reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  return (
    <>
      <Tabs tabs={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <ErrorText>{err || list.error}</ErrorText>
      {list.loading && !list.data ? <Empty>Loading…</Empty> : !list.data?.length ? <Empty>No requests.</Empty> : (
        <div className="space-y-3">
          {list.data.map((v) => (
            <div key={v.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-heading">{v.org_name || v.user_name} <span className="font-normal text-muted">{v.org_name ? `(company, requested by ${v.user_name})` : '(individual)'}</span></p>
                  <p className="text-sm text-muted">{v.user_email} · {when(v.created_at)}</p>
                  {v.kind === 'property' ? <p className="mt-2 text-sm"><strong>{v.details.document}</strong> for {v.details.title}</p> : <p className="mt-2 text-sm">RERA <strong>{v.details.reraNumber}</strong>{v.details.reraState ? ` · ${v.details.reraState}` : ''}</p>}
                  {v.document_url && <a href={assetUrl(v.viewUrl || v.document_url)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-primary"><FileText className="h-4 w-4" /> View file</a>}
                  {v.review_note && <p className="mt-1 text-sm text-muted">Note: {v.review_note}</p>}
                </div>
                <Pill tone={{ pending: 'amber', approved: 'green', rejected: 'red' }[v.status]}>{v.status}</Pill>
              </div>
              {v.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <input className="input-field min-w-[240px] flex-1" placeholder="Note (required to reject)" value={notes[v.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [v.id]: e.target.value }))} aria-label="Review note" />
                  <button className="btn-danger" onClick={() => act(v, 'reject')}>Reject</button>
                  <button className="btn-primary" onClick={() => act(v, 'approve')}>Approve</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <Pager page={page} limit={LIMIT} total={list.total} onPage={setPage} />
      <p className="mt-4 text-xs text-muted">Check a RERA number on the state portal before approving. For a property paper, match the owner's name and address with the listing, and reject it if an Aadhaar number is visible.</p>
    </>
  );
}

function Reports() {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [err, setErr] = useState('');
  const list = useAdminLoad(() => admin.get('/reports', { status, page, limit: LIMIT }), [status, page]);
  const act = async (r, next) => {
    setErr('');
    try {
      await admin.patch(`/reports/${r.id}`, { status: next });
      list.reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  return (
    <>
      <Tabs tabs={[{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }, { value: 'dismissed', label: 'Dismissed' }]} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <ErrorText>{err || list.error}</ErrorText>
      {list.loading && !list.data ? <Empty>Loading…</Empty> : !list.data?.length ? <Empty>No reports.</Empty> : (
        <div className="card divide-y divide-slate-100">
          {list.data.map((r) => (
            <div key={r.id} className="flex flex-wrap items-start gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-heading">{r.title} <a href={`${SITE_FOR_REGION[r.region]}/properties/${r.slug}`} target="_blank" rel="noreferrer" className="inline-flex text-primary" aria-label="Open listing"><ExternalLink className="h-4 w-4" /></a></p>
                <p className="text-muted">Reason: <span className="text-heading">{r.reason}</span>{r.details ? ` — ${r.details}` : ''}</p>
                <p className="text-xs text-muted">{when(r.created_at)} · {r.signed_in ? 'from a member' : 'from a visitor'} · listing is {r.property_status}</p>
              </div>
              {r.status === 'open' ? (
                <div className="flex gap-2"><button className="btn-secondary" onClick={() => act(r, 'dismissed')}>Dismiss</button><button className="btn-primary" onClick={() => act(r, 'resolved')}>Mark resolved</button></div>
              ) : <button className="text-sm text-primary" onClick={() => act(r, 'open')}>Reopen</button>}
            </div>
          ))}
        </div>
      )}
      <Pager page={page} limit={LIMIT} total={list.total} onPage={setPage} />
      <p className="mt-4 text-xs text-muted">To take a listing down, send it back from Listing moderation with a note, or suspend the owner from Members.</p>
    </>
  );
}

function Audit() {
  const [action, setAction] = useState('');
  const [applied, setApplied] = useState('');
  const list = useAdminLoad(() => admin.get('/audit', { action: applied, limit: 200 }), [applied]);
  return (
    <>
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(action); }}>
        <input className="input-field max-w-xs" placeholder="Action starts with… e.g. property." value={action} onChange={(e) => setAction(e.target.value)} aria-label="Filter by action" />
        <button className="btn-primary">Filter</button>
      </form>
      <ErrorText>{list.error}</ErrorText>
      {list.loading && !list.data ? <Empty>Loading…</Empty> : !list.data?.length ? <Empty>No entries.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">IP</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.data.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{when(a.created_at)}</td>
                  <td className="px-4 py-2.5">{a.actor_name || <span className="text-muted">system / guest</span>}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{a.action}</td>
                  <td className="px-4 py-2.5 text-xs text-muted">{a.entity ? `${a.entity} ${a.entity_id || ''}` : ''}</td>
                  <td className="px-4 py-2.5 text-xs text-muted">{a.ip || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const PAGES = {
  verifications: { title: 'Verification papers', subtitle: 'RERA badges for agents and companies, and ownership papers for listings.', C: Verifications },
  reports: { title: 'Reported listings', subtitle: 'Listings visitors flagged as wrong, sold or fraudulent.', C: Reports },
  audit: { title: 'Audit log', subtitle: 'Sign-ins, listing reviews, lead access and account changes.', C: Audit },
};

export default function Trust({ page }) {
  const { title, subtitle, C } = PAGES[page];
  return (
    <div>
      <Topbar title={title} subtitle={subtitle} />
      <div className="p-4 sm:p-8"><C /></div>
    </div>
  );
}
