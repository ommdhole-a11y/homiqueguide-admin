import { useState } from 'react';
import { Search, BadgeCheck } from 'lucide-react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { admin } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, Pager, when } from './shared';

const LIMIT = 50;
const ROLES = ['', 'buyer', 'tenant', 'owner', 'agent', 'broker', 'agency', 'developer'];

export default function Members() {
  const [tab, setTab] = useState('users');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const users = useAdminLoad(() => (tab === 'users' ? admin.get('/users', { q: search, role, status, page, limit: LIMIT }) : Promise.resolve({ data: null })), [tab, search, role, status, page]);
  const orgs = useAdminLoad(() => (tab === 'orgs' ? admin.get('/organizations', { page, limit: LIMIT }) : Promise.resolve({ data: null })), [tab, page]);

  const setUserStatus = async (u, next) => {
    setErr('');
    try {
      await admin.patch(`/users/${u.id}`, { status: next, reason });
      setTarget(null);
      setReason('');
      users.reload();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div>
      <Topbar title="Members" subtitle="Accounts created on my.homiqueguide.com and the companies they run." />
      <div className="p-4 sm:p-8">
        <Tabs tabs={[{ value: 'users', label: 'Users' }, { value: 'orgs', label: 'Companies' }]} value={tab} onChange={(v) => { setTab(v); setPage(1); }} />
        <ErrorText>{err || users.error || orgs.error}</ErrorText>
        {tab === 'users' && (
          <>
            <form className="mb-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(q); setPage(1); }}>
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input className="input-field pl-9" placeholder="Name, email or mobile" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
              </div>
              <select className="input-field w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role">{ROLES.map((r) => <option key={r} value={r}>{r ? r.replace('_', ' ') : 'All roles'}</option>)}</select>
              <select className="input-field w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status"><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
              <button className="btn-primary">Search</button>
            </form>
            {users.loading && !users.data ? <Empty>Loading…</Empty> : !users.data?.length ? <Empty>No users found.</Empty> : (
              <div className="card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Roles</th><th className="px-4 py-3">Listings</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.data.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3"><p className="font-medium text-heading">{u.name} {u.verified && <BadgeCheck className="inline h-4 w-4 text-emerald-600" />}</p><p className="text-xs text-muted">{u.email} · {u.phone || 'no mobile'}{u.phone_verified ? ' ✓' : ''}</p></td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{u.roles.map((r) => <Pill key={r}>{r.replace('_', ' ')}</Pill>)}</div></td>
                        <td className="px-4 py-3">{u.listings}</td>
                        <td className="px-4 py-3 text-muted">{when(u.created_at)}</td>
                        <td className="px-4 py-3"><Pill tone={u.status === 'active' ? 'green' : 'red'}>{u.status}</Pill></td>
                        <td className="px-4 py-3 text-right">
                          {u.status === 'active'
                            ? <button className="text-sm font-medium text-red-600 hover:underline" onClick={() => { setTarget(u); setReason(''); }}>Suspend</button>
                            : <button className="text-sm font-medium text-primary hover:underline" onClick={() => setUserStatus(u, 'active')}>Reactivate</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
        {tab === 'orgs' && (orgs.loading && !orgs.data ? <Empty>Loading…</Empty> : !orgs.data?.length ? <Empty>No companies yet.</Empty> : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr><th className="px-4 py-3">Company</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">RERA</th><th className="px-4 py-3">Members</th><th className="px-4 py-3">Listings</th><th className="px-4 py-3">Created</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {orgs.data.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-medium text-heading">{o.name} {o.verified_at && <BadgeCheck className="inline h-4 w-4 text-emerald-600" />}<p className="text-xs font-normal text-muted">{o.city}</p></td>
                    <td className="px-4 py-3 capitalize">{o.type}</td>
                    <td className="px-4 py-3">{o.rera_number || '—'}</td>
                    <td className="px-4 py-3">{o.members}</td>
                    <td className="px-4 py-3">{o.listings}</td>
                    <td className="px-4 py-3 text-muted">{when(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        <Pager page={page} limit={LIMIT} total={tab === 'users' ? users.total : orgs.total} onPage={setPage} />
      </div>
      <Modal isOpen={Boolean(target)} onClose={() => setTarget(null)} title={`Suspend ${target?.name || ''}?`} size="sm">
        <div className="space-y-4">
          <p className="text-sm text-body">They are signed out everywhere, cannot log in, and their live listings are hidden until you reactivate them.</p>
          <div><label className="label-field" htmlFor="reason">Reason (kept in the audit log)</label><input id="reason" className="input-field" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setTarget(null)}>Cancel</button><button className="btn-danger" onClick={() => setUserStatus(target, 'suspended')}>Suspend</button></div>
        </div>
      </Modal>
    </div>
  );
}
