import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Topbar from '../../components/Topbar';
import { admin, assetUrl } from '../../lib/api';
import { useAdminLoad, ErrorText, Tabs, Empty, when } from './shared';

const size = (n) => (n == null ? '—' : n >= 1073741824 ? `${(n / 1073741824).toFixed(2)} GB` : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);
const num = (n) => (n == null ? '—' : Number(n).toLocaleString('en-IN'));
const SCOPE = { properties: 'Property photos', banners: 'Banners', blog: 'Blog and news' };
const monthName = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

function Meter({ percent, label }) {
  const p = Math.min(100, Math.max(0, percent));
  return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${p >= 90 ? 'bg-red-500' : p >= 75 ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${Math.max(1, p)}%` }} /></div>;
}
const Big = ({ label, value, note }) => <div className="card p-5"><p className="text-sm text-muted">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-heading">{value}</p>{note && <p className="mt-1 text-xs text-muted">{note}</p>}</div>;

export default function Storage() {
  const [fresh, setFresh] = useState(0);
  const { data: d, error, loading } = useAdminLoad(() => admin.get('/storage', { fresh: fresh ? 1 : '' }), [fresh]);
  const [tab, setTab] = useState('biggest');
  const a = d?.account;
  const c = a?.credits;
  const disk = d && { used: d.server.disk.total - d.server.disk.free, pct: ((d.server.disk.total - d.server.disk.free) / d.server.disk.total) * 100 };
  return (
    <div><Topbar title="Image storage" subtitle="How much room pictures and data take." /><div className="space-y-6 p-4 sm:p-8">
      <ErrorText>{error}</ErrorText>
      {!d ? !error && <p className="text-sm text-muted">Loading…</p> : <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Big label="Pictures" value={num(d.total.images)} note="Uploaded on this website" />
          <Big label="Their size" value={size(d.total.bytes)} note="With the small copies made for phones" />
          <Big label="Average per picture" value={size(d.total.images ? d.total.bytes / d.total.images : 0)} note="All three sizes together" />
          <Big label="Used in the image store" value={size(a?.storage)} note={a?.files ? `${num(a.files)} files, also old or unlisted ones` : 'Figure not available'} />
        </div>

        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-3"><h2 className="flex-1 font-semibold text-heading">Image store plan{d.driver === 'cloudinary' ? ` (Cloudinary${a?.plan ? `, ${a.plan}` : ''})` : ''}</h2><button className="btn-secondary py-2" disabled={loading} onClick={() => setFresh(fresh + 1)}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button></div>
          {c ? <>
            <p className="mt-4 text-sm text-body"><b className="text-2xl tabular-nums text-heading">{c.percent.toFixed(1)}%</b> of the plan used: {c.used} of {c.limit} credits</p>
            <div className="mt-3"><Meter percent={c.percent} label="Image store plan used" /></div>
            {c.percent >= 75 && <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">The plan is filling up. When it is full, new pictures may be refused, so plan an upgrade or remove old pictures.</p>}
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">{[['Storage', size(a.storage), c.storage], ['Traffic', size(a.bandwidth), c.bandwidth], ['Picture conversions', num(a.transformations), c.transformations]].map(([k, v, x]) => <div key={k} className="rounded-lg bg-slate-50 p-4"><dt className="text-muted">{k}</dt><dd className="mt-1 font-semibold tabular-nums text-heading">{v}</dd><dd className="text-xs text-muted">{x} credits</dd></div>)}</dl>
            <p className="mt-3 text-xs text-muted">Figures come from Cloudinary, last updated {a.updated}. One credit is 1 GB of storage, 1 GB of traffic or 1,000 conversions.</p>
          </> : <p className="mt-3 text-sm text-body">{a?.error || (d.driver === 'local' ? 'Pictures are kept on this server, not in an image store.' : 'This image store does not report its usage here.')}</p>}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-6"><h2 className="font-semibold text-heading">Where pictures are used</h2>
            {d.scopes.length ? <ul className="mt-4 space-y-4">{d.scopes.map((s) => <li key={s.scope}><p className="mb-1.5 flex justify-between text-sm"><span className="font-medium text-heading">{SCOPE[s.scope] || s.scope}</span><span className="tabular-nums text-body">{size(s.bytes)} · {num(s.images)}</span></p><div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(1, (s.bytes / d.total.bytes) * 100)}%` }} /></div></li>)}</ul> : <p className="mt-3 text-sm text-muted">No pictures yet.</p>}
            <h3 className="mt-7 text-sm font-semibold text-heading">Added each month</h3>
            <table className="mt-2 w-full text-sm"><tbody className="divide-y divide-slate-100">{d.months.map((m) => <tr key={m.month}><td className="py-2 text-body">{monthName(m.month)}</td><td className="py-2 text-right tabular-nums text-body">{num(m.images)} pictures</td><td className="py-2 text-right font-medium tabular-nums text-heading">{size(m.bytes)}</td></tr>)}</tbody></table>
          </section>
          <section className="card p-6"><h2 className="font-semibold text-heading">Our server</h2>
            <p className="mt-4 text-sm text-body"><b className="text-2xl tabular-nums text-heading">{disk.pct.toFixed(0)}%</b> of the disk used: {size(disk.used)} of {size(d.server.disk.total)}</p>
            <div className="mt-3"><Meter percent={disk.pct} label="Server disk used" /></div>
            <table className="mt-5 w-full text-sm"><tbody className="divide-y divide-slate-100">{[['Private papers and local files', size(d.server.documents.bytes), `${num(d.server.documents.files)} files`], ['Database', size(d.server.database), ''], ['Daily copies of the database', size(d.server.backups.bytes), `${num(d.server.backups.files)} copies`]].map(([k, v, n]) => <tr key={k}><td className="py-2 text-body">{k}</td><td className="py-2 text-right text-muted">{n}</td><td className="py-2 text-right font-medium tabular-nums text-heading">{v}</td></tr>)}</tbody></table>
            <p className="mt-3 text-xs text-muted">The disk is shared with the other websites on this server.</p>
          </section>
        </div>

        <section className="card p-6">
          <Tabs tabs={[{ value: 'biggest', label: 'Biggest pictures' }, { value: 'latest', label: 'Latest uploads' }]} value={tab} onChange={setTab} />
          {!d[tab].length ? <Empty>No pictures yet.</Empty> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{d[tab].map((f) => (
            <a key={f.key} href={assetUrl(f.url)} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-xl border border-slate-200">
              <span className="block aspect-video bg-slate-100"><img src={assetUrl(f.thumb)} alt="" loading="lazy" className="h-full w-full object-contain" /></span>
              <span className="block p-3 text-xs"><b className="block truncate text-sm text-heading group-hover:text-primary" title={f.key}>{f.key.split('/').pop()}</b><span className="text-muted">{SCOPE[f.scope] || f.scope} · {size(f.bytes)}</span><span className="block text-muted">{when(f.created_at)}</span></span>
            </a>))}</div>}
        </section>
      </>}
    </div></div>
  );
}
