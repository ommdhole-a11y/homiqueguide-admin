import { useEffect, useState } from 'react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { admin, API_BASE, AUTH_TOKEN_KEY } from '../../lib/api';
import { Empty, ErrorText, Pill, Tabs, useAdminLoad, when } from './shared';

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const words = (s) => String(s).replace(/_/g, ' ');
const TONE = { active: 'green', paid: 'green', approved: 'green', done: 'green', captured: 'green', completed: 'green', checking: 'amber', pending: 'amber', waiting: 'blue', submitted: 'amber', under_review: 'blue', partially_refunded: 'amber', refund_due: 'red', failed: 'red', rejected: 'red', mismatch: 'red', duplicate: 'red', suspended: 'red', disputed: 'amber' };
const State = ({ s }) => <Pill tone={TONE[s] || 'gray'}>{words(s)}</Pill>;

function useAct(...reloads) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (fn) => {
    setBusy(true);
    setErr('');
    try {
      const r = await fn();
      reloads.forEach((x) => x());
      return r || true;
    } catch (e) {
      setErr(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { err, busy, act };
}
const F = ({ label, children, wide }) => <label className={`block text-sm font-medium text-heading ${wide ? 'sm:col-span-2' : ''}`}>{label}<span className="mt-1 block">{children}</span></label>;

// ------------------------------------------------ orders

function Orders() {
  const [status, setStatus] = useState('attention');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState({ note: '', amount: '', reference: '' });
  const list = useAdminLoad(() => admin.get('/orders', { status, q }), [status, q]);
  const { err, busy, act } = useAct(list.reload);
  const o = list.data?.find((x) => x.id === open);
  const show = (x) => { setOpen(x.id); setForm({ note: '', amount: x.total - x.refunded, reference: '' }); };
  const go = (action) => act(() => admin.post(`/orders/${o.id}`, { action, ...form }));
  const pdf = () => act(async () => {
    const r = await fetch(`${API_BASE}/admin/orders/${o.id}/invoice.pdf`, { headers: { Authorization: `Bearer ${localStorage.getItem(AUTH_TOKEN_KEY)}` } });
    if (!r.ok) throw new Error('The receipt could not be opened.');
    window.open(URL.createObjectURL(await r.blob()), '_blank');
  });
  const left = o ? o.total - o.refunded : 0;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <select className="input-field w-56" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{[['attention', 'Needs attention'], ['', 'All orders'], ['paid', 'Paid'], ['checking', 'UPI to check'], ['created', 'Not paid'], ['failed', 'Failed'], ['refunded', 'Refunded'], ['expired', 'Expired']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <form onSubmit={(e) => { e.preventDefault(); setQ(new FormData(e.currentTarget).get('q')); if (status === 'attention') setStatus(''); }}><input name="q" className="input-field w-72" placeholder="Order, name, phone or payment ID, then Enter" aria-label="Search orders" /></form>
      </div>
      <ErrorText>{(!o && err) || list.error}</ErrorText>
      {!list.data?.length ? <Empty>{list.loading ? 'Loading…' : status === 'attention' ? 'Nothing needs your attention.' : 'No orders.'}</Empty> : <div className="card divide-y divide-slate-100">{list.data.map((x) => (
        <button key={x.id} onClick={() => show(x)} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left text-sm hover:bg-slate-50">
          <span className="min-w-0 flex-1"><span className="block font-semibold text-heading">{x.userName} · {x.plan.name}</span><span className="block text-muted">{x.number} · {x.provider} · {when(x.createdAt)}</span>{x.problem && <span className="block font-medium text-red-600">{x.problem}</span>}</span>
          <strong className="text-heading">{rupees(x.total)}</strong><State s={x.status} />
        </button>
      ))}</div>}
      <Modal isOpen={Boolean(o)} onClose={() => setOpen(null)} title={o ? `Order ${o.number}` : ''} size="lg">{o && (
        <div className="space-y-5 text-sm">
          <ErrorText>{err || o.problem}</ErrorText>
          <dl className="grid gap-3 sm:grid-cols-2">{[['Buyer', `${o.billing.name}, ${o.billing.phone}, ${o.billing.email}`], ['Billed to', `${o.billing.businessName ? `${o.billing.businessName}, ` : ''}${o.billing.address}, ${o.billing.city}, ${o.billing.state} ${o.billing.postalCode}${o.billing.gstin ? `, GSTIN ${o.billing.gstin}` : ''}`], ['Package', `${o.plan.name}, ${o.plan.durationDays} days${o.propertyTitle ? `, ${o.propertyTitle}` : ''}`], ['Amount', `${rupees(o.total)} (tax ${rupees(o.tax)}${o.discount ? `, coupon ${o.coupon} −${rupees(o.discount)}` : ''})`], ['Package status', o.package ? words(o.package.status) : 'Not started'], ['Refund rule', o.plan.refundPolicy || '—']].map(([t, d]) => <div key={t}><dt className="text-muted">{t}</dt><dd className="font-medium text-heading">{d}</dd></div>)}</dl>
          <div><h3 className="font-semibold text-heading">Payments</h3>{o.payments.length ? <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">{o.payments.map((p) => <li key={p.ref} className="flex flex-wrap items-center gap-3 px-4 py-2.5"><code className="select-all flex-1">{p.ref}</code><span>{rupees(p.amount)}</span><State s={p.status} />{p.note && <span className="w-full text-muted">{p.note}</span>}</li>)}</ul> : <p className="mt-1 text-muted">None yet.</p>}</div>
          {o.refunds.length > 0 && <div><h3 className="font-semibold text-heading">Refunds</h3><ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">{o.refunds.map((r) => <li key={r.createdAt + r.ref} className="flex flex-wrap items-center gap-3 px-4 py-2.5"><span className="flex-1">{r.reason} <span className="text-muted">{r.ref} · {when(r.createdAt)}</span></span><span>{rupees(r.amount)}</span><State s={r.status} /></li>)}</ul></div>}
          {o.status === 'checking' && <section className="rounded-lg border border-amber-200 bg-amber-50 p-4"><p className="font-medium text-heading">Find this reference and the exact amount in the bank account first.</p><input className="input-field mt-3" placeholder="Reason (only to reject)" aria-label="Reason" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /><div className="mt-3 flex gap-2"><button className="btn-primary" disabled={busy} onClick={() => go('approve')}>Money received, start package</button><button className="btn-danger" disabled={busy || form.note.trim().length < 5} onClick={() => go('reject')}>Reject</button></div></section>}
          {['paid', 'partially_refunded'].includes(o.status) && left > 0 && <details className="rounded-lg border border-slate-200 p-4"><summary className="cursor-pointer font-semibold text-heading">Refund</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><F label={`Amount (up to ${rupees(left)})`}><input type="number" min="1" max={left} step="0.01" className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></F>{o.provider === 'upi' && <F label="Bank reference of the refund you sent"><input className="input-field" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></F>}<F wide label="Reason (the buyer sees it)"><input className="input-field" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></F></div><p className="mt-3 text-muted">{o.provider === 'upi' ? 'Send the money from your bank first. This only records it.' : 'The payment company sends the money back.'} A full refund ends the package.</p><button className="btn-danger mt-3" disabled={busy || form.note.trim().length < 5 || !(form.amount > 0)} onClick={() => window.confirm(`Refund ${rupees(form.amount)} for order ${o.number}? This cannot be undone.`) && go('refund')}>Refund {rupees(form.amount)}</button></details>}
          <div className="flex gap-2">{o.invoice && <button className="btn-secondary" disabled={busy} onClick={pdf}>Open receipt {o.invoice}</button>}{o.problem && o.status !== 'failed' && <button className="btn-secondary" disabled={busy} onClick={() => go('clear_problem')}>Problem solved</button>}</div>
        </div>
      )}</Modal>
    </>
  );
}

// ------------------------------------------------ running packages and leads

function Running() {
  const subs = useAdminLoad(() => admin.get('/subscriptions'));
  const disputes = useAdminLoad(() => admin.get('/lead-disputes'));
  const { err, busy, act } = useAct(subs.reload, disputes.reload);
  const [notes, setNotes] = useState({});
  const [give, setGive] = useState(null);
  const go = (s, action) => act(() => admin.post(`/subscriptions/${s.id}`, { action, note: notes[s.id] || '' }));
  return (
    <>
      <ErrorText>{err || subs.error || disputes.error}</ErrorText>
      {disputes.data?.length > 0 && <section className="card mb-6 divide-y divide-slate-100"><h2 className="px-5 py-3 font-semibold text-heading">Leads reported as wrong</h2>{disputes.data.map((d) => <div key={d.lead_id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm"><span className="min-w-0 flex-1"><b className="text-heading">{d.name}</b> {d.phone}<span className="block text-muted">{d.broker} · {d.plan} · “{d.reason}”</span></span><button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.post(`/lead-disputes/${d.lead_id}`, { accept: false }))}>Lead is fine</button><button className="btn-primary" disabled={busy} onClick={() => act(() => admin.post(`/lead-disputes/${d.lead_id}`, { accept: true }))}>Agree, replace it</button></div>)}</section>}
      {!subs.data?.length ? <Empty>{subs.loading ? 'Loading…' : 'No packages sold yet.'}</Empty> : <div className="card divide-y divide-slate-100">{subs.data.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
          <div className="min-w-0 flex-1"><p className="font-semibold text-heading">{s.user_name} · {s.plan}</p><p className="text-muted">{[s.user_phone, s.property_title, s.ends_at && `until ${when(s.ends_at)}`, s.utr && `UTR ${s.utr}`, s.note].filter(Boolean).join(' · ')}</p></div>
          {s.lead_min && <span className="font-semibold text-heading">{s.delivered} of {s.lead_max ? `${s.lead_min}–${s.lead_max}` : `${s.lead_min}+`} leads</span>}
          <State s={s.status} />
          {s.lead_min && (s.status === 'active' || (s.status === 'expired' && s.delivered < s.lead_min)) && <button className="btn-primary" onClick={() => setGive(s)}>{s.status === 'expired' ? `Give the ${s.lead_min - s.delivered} still owed` : 'Give leads'}</button>}
          {['pending', 'refund_due'].includes(s.status) && !s.order_id && <input className="input-field w-56" placeholder="Note (needed to reject)" aria-label="Note" value={notes[s.id] || ''} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} />}
          {s.status === 'pending' && <><button className="btn-danger" disabled={busy} onClick={() => go(s, 'reject')}>Reject</button><button className="btn-primary" disabled={busy} onClick={() => go(s, 'approve')}>Money received, start</button></>}
          {s.status === 'refund_due' && (s.order_id ? <span className="text-muted">Refund it from the order</span> : <button className="btn-primary" disabled={busy} onClick={() => go(s, 'refunded')}>I sent the refund</button>)}
        </div>
      ))}</div>}
      <Modal isOpen={Boolean(give)} onClose={() => setGive(null)} title={give ? `Leads for ${give.user_name}` : ''} size="lg">{give && <GiveLeads sub={give} onDone={subs.reload} />}</Modal>
    </>
  );
}
function GiveLeads({ sub, onDone }) {
  const list = useAdminLoad(() => admin.get(`/subscriptions/${sub.id}/leads`), [sub.id]);
  const { err, busy, act } = useAct(list.reload, onDone);
  const [pick, setPick] = useState([]);
  const [consent, setConsent] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);
  const free = (list.data?.free || []).filter((l) => `${l.name} ${l.phone} ${l.message}`.toLowerCase().includes(q.toLowerCase()));
  const send = async () => {
    const r = await act(() => admin.post(`/subscriptions/${sub.id}/leads`, { ids: pick, consent }));
    if (r) { setMsg(r.data); setPick([]); setConsent(false); }
  };
  const wa = `https://wa.me/${String(sub.user_phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${sub.user_name}, new leads for your ${sub.plan} package are in your HomiqueGuide dashboard: https://my.homiqueguide.com/leads`)}`;
  return (
    <div className="space-y-4 text-sm">
      <ErrorText>{err || list.error}</ErrorText>
      {msg && <div role="status" className="rounded-lg bg-slate-100 px-4 py-3"><p className="font-medium text-heading">{msg.done} given.{msg.skipped.length > 0 && ` ${msg.skipped.length} skipped: ${[...new Set(msg.skipped.map((s) => s.reason))].join(', ')}.`}</p>{msg.done > 0 && sub.user_phone && <a className="mt-1 inline-block font-semibold text-primary underline" href={wa} target="_blank" rel="noreferrer">Tell the broker on WhatsApp</a>}</div>}
      <input className="input-field" placeholder="Search by name, phone, city or area" aria-label="Search leads" value={q} onChange={(e) => setQ(e.target.value)} />
      {!free.length ? <Empty>{list.loading ? 'Loading…' : 'No free lead. Only enquiries made to HomiqueGuide itself are listed, never those for a member’s own property.'}</Empty> : <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">{free.map((l) => <li key={l.id}><label className="flex cursor-pointer gap-3 px-4 py-3 hover:bg-slate-50"><input type="checkbox" className="mt-1" checked={pick.includes(l.id)} onChange={(e) => setPick(e.target.checked ? [...pick, l.id] : pick.filter((x) => x !== l.id))} /><span className="min-w-0"><b className="text-heading">{l.name}</b> {l.phone} <span className="text-muted">{l.interest} · {l.source || 'contact'} · {when(l.createdAt)}</span><span className="line-clamp-2 block text-body">{l.message}</span></span></label></li>)}</ul>}
      <label className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I checked that these people agreed to be contacted by a partner broker. The normal contact form does not ask for this, so call them first.</span></label>
      <button className="btn-primary" disabled={busy || !pick.length || !consent} onClick={send}>Give {pick.length || ''} {pick.length === 1 ? 'lead' : 'leads'}</button>
      {list.data?.given.length > 0 && <details><summary className="cursor-pointer font-semibold text-heading">Already given ({list.data.given.length})</summary><ul className="mt-2 space-y-1">{list.data.given.map((g) => <li key={g.id} className="flex items-center gap-2">{g.name} {g.phone} <State s={g.status} /> <span className="text-muted">{when(g.createdAt)}</span></li>)}</ul></details>}
    </div>
  );
}

// ------------------------------------------------ packages

const BLANK = { code: '', audience: 'owner', name: '', description: '', price: null, durationDays: 30, gstRate: 0, gstInclusive: true, leadMin: null, leadMax: null, features: [], entitlements: {}, refundPolicy: '', popular: false, active: false, sortOrder: 100 };
const WHO = { owner: 'Property owners', agent: 'Brokers and agents', developer: 'Builders', partner: 'Channel partners' };
const PROMOS = { featured: 'Featured place', badge: 'Featured badge', priority: 'Priority support (by your team)', campaign: 'Campaign (by your team)', social: 'Social media post (by your team)' };
const FLAGS = { landing_page: 'Own page on the website', ai_lead_score: 'Lead score', crm_export: 'Download leads', project_qa: 'Project answers' };

function Plans() {
  const [providers, setProviders] = useState([]);
  const list = useAdminLoad(() => admin.get('/plans').then((r) => { setProviders(r.providers); return r; }));
  const [edit, setEdit] = useState(null);
  return (
    <>
      <ErrorText>{list.error}</ErrorText>
      <div className="mb-4 flex flex-wrap items-center gap-3"><button className="btn-primary" onClick={() => setEdit(BLANK)}>New package</button><p className="text-sm text-muted">Change a price or the days and press Save. The website shows it in about 2 minutes. Payment ready: {providers.filter((p) => p.ready).map((p) => p.key).join(', ') || 'none'}</p></div>
      {Object.keys(WHO).map((k) => {
        const mine = (list.data || []).filter((p) => p.audience === k);
        const old = (p) => !p.active && p.price == null; // hidden and never priced: earlier versions
        const rows = (some) => some.map((p) => <PlanRow key={`${p.code}${p.price}${p.durationDays}${p.active}`} p={p} onSaved={list.reload} onDetails={() => setEdit(p)} />);
        const rest = mine.filter(old);
        return <section key={k} className="mb-8"><h2 className="mb-2 font-semibold text-heading">{WHO[k]}</h2><div className="card divide-y divide-slate-100">{rows(mine.filter((p) => !old(p)))}</div>
          {rest.length > 0 && <details className="mt-2 text-sm"><summary className="cursor-pointer text-muted">Hidden packages without a price ({rest.length})</summary><div className="card mt-2 divide-y divide-slate-100">{rows(rest)}</div></details>}</section>;
      })}
      <Modal isOpen={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.name || 'New package'} size="xl">{edit && <PlanForm key={edit.code} plan={edit} onClose={() => setEdit(null)} onSaved={list.reload} />}</Modal>
    </>
  );
}
// One package in the list: price, days and show/hide without opening the full form.
const priceText = (n) => (n == null ? 'On request' : n === 0 ? 'Free' : rupees(n));
const changeText = ({ before: a, after: b }) => [
  a.price !== b.price && `price ${priceText(a.price)} to ${priceText(b.price)}`,
  a.days !== b.days && `days ${a.days} to ${b.days}`,
  a.active !== b.active && (b.active ? 'shown on the website' : 'hidden from the website'),
].filter(Boolean).join(', ');
function PlanRow({ p, onSaved, onDetails }) {
  const [price, setPrice] = useState(p.price ?? '');
  const [days, setDays] = useState(p.durationDays);
  const [asking, setAsking] = useState(false);
  const { err, busy, act } = useAct(onSaved);
  const next = { price: price === '' ? null : Number(price), days: Number(days), active: p.active };
  const changed = next.price !== p.price || next.days !== p.durationDays;
  const free = p.price === 0;
  const save = () => act(() => admin.patch(`/plans/${p.code}`, { price: next.price, durationDays: next.days }));
  return (
    <div className="px-5 py-4 text-sm">
      <form className="flex flex-wrap items-end gap-x-4 gap-y-3" onSubmit={(e) => { e.preventDefault(); if (changed) setAsking(true); }}>
        <div className="min-w-[180px] flex-1 self-center"><p className="font-semibold text-heading">{p.name}</p><p className="text-muted">{p.leads ? `${p.leads} leads` : p.description}</p></div>
        <label className="block w-32"><span className="text-xs font-medium text-muted">Price (₹)</span><input className="input-field mt-1" type="number" min={free ? 0 : 1} step="1" placeholder="On request" disabled={free} value={price} onChange={(e) => { setPrice(e.target.value); setAsking(false); }} /></label>
        <label className="block w-24"><span className="text-xs font-medium text-muted">Days</span><input className="input-field mt-1" type="number" min="1" max="730" required value={days} onChange={(e) => { setDays(e.target.value); setAsking(false); }} /></label>
        <label className="flex h-10 w-40 items-center gap-2"><input type="checkbox" checked={p.active} disabled={busy} onChange={() => act(() => admin.patch(`/plans/${p.code}`, { active: !p.active }))} /> Show on website</label>
        <div className="flex gap-2"><button className="btn-primary" disabled={busy || !changed || asking}>Save</button><button type="button" className="btn-secondary" onClick={onDetails}>All details</button></div>
      </form>
      {asking && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3" role="alert">
          <p className="flex-1 text-heading">Change {p.name}: {changeText({ before: { price: p.price, days: p.durationDays, active: p.active }, after: next })}? New buyers get this. Old orders stay the same.</p>
          <button className="btn-primary" disabled={busy} onClick={save}>Yes, change it</button>
          <button className="btn-secondary" disabled={busy} onClick={() => { setPrice(p.price ?? ''); setDays(p.durationDays); setAsking(false); }}>Cancel</button>
        </div>
      )}
      <ErrorText>{err}</ErrorText>
      {p.active && p.blockers.length > 0 && <p className="mt-2 text-muted">Not on sale yet: {p.blockers.join(' ')}</p>}
      {p.history.length > 0 && <details className="mt-2 text-muted"><summary className="cursor-pointer">Earlier changes ({p.history.length})</summary><ul className="mt-1 space-y-0.5">{p.history.map((h, i) => <li key={i}>{when(h.at)}: {changeText(h)}{h.by && ` (${h.by})`}</li>)}</ul></details>}
    </div>
  );
}
function PlanForm({ plan, onClose, onSaved }) {
  const [v, setV] = useState({ ...plan, features: plan.features.join('\n') });
  const { err, busy, act } = useAct(onSaved);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ent = (k, x) => setV({ ...v, entitlements: { ...v.entitlements, [k]: x } });
  const promos = v.entitlements.promotions || [];
  const save = async (e) => {
    e.preventDefault();
    if (await act(() => admin.put(`/plans/${v.code}`, { ...v, price: v.price === '' ? null : v.price, durationDays: Number(v.durationDays), features: v.features.split('\n') }))) onClose();
  };
  const input = (k, props = {}) => <input className="input-field" value={v[k] ?? ''} onChange={set(k)} {...props} />;
  const box = (label, on, change) => <label key={label} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(on)} onChange={change} /> {label}</label>;
  return (
    <form onSubmit={save} className="space-y-5">
      <ErrorText>{err}</ErrorText>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Name">{input('name', { required: true })}</F>
        <F label="Code (never changes)">{input('code', { required: true, disabled: Boolean(plan.code), pattern: '[a-z0-9_]{3,40}' })}</F>
        <F label="For"><select className="input-field" value={v.audience} onChange={set('audience')}>{Object.keys(WHO).map((k) => <option key={k} value={k}>{WHO[k]}</option>)}</select></F>
        <F label="Days">{input('durationDays', { type: 'number', min: 1, max: 730 })}</F>
        <F label="Price in rupees (empty = on request)">{input('price', { type: 'number', min: 0, step: '0.01' })}</F>
        <F label="GST percent">{input('gstRate', { type: 'number', min: 0, max: 28, step: '0.01' })}</F>
        <F label="Leads, at least (empty = none)">{input('leadMin', { type: 'number', min: 0 })}</F>
        <F label="Leads, at most (empty = “+”)">{input('leadMax', { type: 'number', min: 0 })}</F>
        <F wide label="Short description">{input('description', { maxLength: 300 })}</F>
        <F wide label="Features, one per line"><textarea className="input-field min-h-[180px]" value={v.features} onChange={set('features')} /></F>
        <F wide label="Refund rule (shown before payment)"><textarea className="input-field min-h-[90px]" maxLength={1000} value={v.refundPolicy} onChange={set('refundPolicy')} /></F>
      </div>
      <fieldset><legend className="text-sm font-semibold text-heading">What the system gives</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">
        {Object.entries(PROMOS).map(([k, l]) => box(l, promos.includes(k), (e) => ent('promotions', e.target.checked ? [...promos, k] : promos.filter((x) => x !== k))))}
        {Object.entries(FLAGS).map(([k, l]) => box(l, v.entitlements[k], (e) => ent(k, e.target.checked)))}
      </div><div className="mt-3 grid gap-4 sm:grid-cols-2"><F label="Featured places to use on any listing"><input type="number" min="0" className="input-field" value={v.entitlements.featured_count || ''} onChange={(e) => ent('featured_count', e.target.value)} /></F><F label="Order in the list">{input('sortOrder', { type: 'number', min: 0 })}</F></div></fieldset>
      <div className="flex flex-wrap gap-5">{box('GST is included in the price', v.gstInclusive, set('gstInclusive'))}{box('Mark as recommended', v.popular, set('popular'))}{box('Show on the website', v.active, set('active'))}</div>
      <p className="text-sm text-muted">Changes count for new orders only. Paid orders keep what was bought.</p>
      <button className="btn-primary" disabled={busy}>Save package</button>
    </form>
  );
}

// ------------------------------------------------ promotions

function Promotions() {
  const list = useAdminLoad(() => admin.get('/promotions'));
  const { err, busy, act } = useAct(list.reload);
  const [notes, setNotes] = useState({});
  const go = (m, status) => act(async () => { await admin.post(`/promotions/${m.id}`, { status, note: notes[m.id] || '' }); setNotes({ ...notes, [m.id]: '' }); });
  return (
    <>
      <ErrorText>{err || list.error}</ErrorText>
      {!list.data?.length ? <Empty>{list.loading ? 'Loading…' : 'No promotions yet.'}</Empty> : <div className="card divide-y divide-slate-100">{list.data.map((m) => (
        <div key={m.id} className="px-5 py-4 text-sm">
          <div className="flex flex-wrap items-center gap-3"><span className="min-w-0 flex-1"><b className="text-heading">{PROMOS[m.type]}</b> · {m.title}<span className="block text-muted">{m.user_name}{m.ends_at && ` · until ${when(m.ends_at)}`}</span></span><State s={m.status} />
            {m.status === 'active' && <button className="btn-secondary" disabled={busy} onClick={() => go(m, 'paused')}>Pause</button>}{m.status === 'paused' && <button className="btn-secondary" disabled={busy} onClick={() => go(m, 'active')}>Start again</button>}{m.status === 'active' && ['campaign', 'social', 'priority'].includes(m.type) && <button className="btn-primary" disabled={busy} onClick={() => go(m, 'completed')}>Done</button>}</div>
          {['campaign', 'social', 'priority'].includes(m.type) && ['active', 'paused'].includes(m.status) && <div className="mt-3 flex gap-2"><input className="input-field" aria-label="What was done" placeholder="What was done, with the link or result" value={notes[m.id] || ''} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} /><button className="btn-secondary shrink-0" disabled={busy || !notes[m.id]} onClick={() => go(m, 'note')}>Add note</button></div>}
          <details className="mt-2 text-muted"><summary className="cursor-pointer">History</summary><ul className="mt-1 space-y-0.5">{m.events.map((e, i) => <li key={i}>{when(e.createdAt)}: {e.status}{e.note && `, ${e.note}`}</li>)}</ul></details>
        </div>
      ))}</div>}
    </>
  );
}

// ------------------------------------------------ coupons

function Coupons() {
  const list = useAdminLoad(() => admin.get('/coupons'));
  const plans = useAdminLoad(() => admin.get('/plans'));
  const { err, busy, act } = useAct(list.reload);
  const NEW = { code: '', kind: 'percent', value: '', planCodes: [], maxUses: '', perUser: 1, endsAt: '', active: true };
  const [v, setV] = useState(NEW);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  // The last day counts in full, in India time.
  const save = async (e) => { e.preventDefault(); if (await act(() => admin.put(`/coupons/${v.code}`, { ...v, value: Number(v.value), endsAt: v.endsAt ? `${v.endsAt}T23:59:59+05:30` : null }))) setV(NEW); };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <form onSubmit={save} className="card space-y-3 p-5"><h2 className="font-semibold text-heading">Add or change a coupon</h2><ErrorText>{err}</ErrorText>
        <F label="Code"><input required className="input-field uppercase" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} maxLength={20} /></F>
        <div className="grid grid-cols-2 gap-3"><F label="Type"><select className="input-field" value={v.kind} onChange={set('kind')}><option value="percent">Percent</option><option value="flat">Rupees</option></select></F><F label="Value"><input required type="number" min="1" className="input-field" value={v.value} onChange={set('value')} /></F><F label="Total uses"><input type="number" min="0" placeholder="No limit" className="input-field" value={v.maxUses ?? ''} onChange={set('maxUses')} /></F><F label="Per member"><input type="number" min="1" className="input-field" value={v.perUser} onChange={set('perUser')} /></F></div>
        <F label="Last day"><input type="date" className="input-field" value={v.endsAt} onChange={set('endsAt')} /></F>
        <fieldset><legend className="text-sm font-medium text-heading">Packages (none ticked = all)</legend><div className="mt-1 max-h-40 space-y-1 overflow-y-auto text-sm">{plans.data?.filter((p) => p.price > 0).map((p) => <label key={p.code} className="flex gap-2"><input type="checkbox" checked={v.planCodes.includes(p.code)} onChange={(e) => setV({ ...v, planCodes: e.target.checked ? [...v.planCodes, p.code] : v.planCodes.filter((x) => x !== p.code) })} /> {WHO[p.audience]}: {p.name}</label>)}</div></fieldset>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={v.active} onChange={set('active')} /> Can be used</label>
        <button className="btn-primary" disabled={busy}>Save coupon</button>
      </form>
      {!list.data?.length ? <Empty>No coupons yet.</Empty> : <div className="card divide-y divide-slate-100">{list.data.map((c) => <button key={c.code} onClick={() => setV({ ...c, maxUses: c.maxUses ?? '', endsAt: c.endsAt ? new Date(Date.parse(c.endsAt) + 5.5 * 3600_000).toISOString().slice(0, 10) : '' })} className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm hover:bg-slate-50"><span className="flex-1"><b className="text-heading">{c.code}</b> <span className="text-muted">used {c.used}{c.maxUses ? ` of ${c.maxUses}` : ''}{c.endsAt && ` · until ${when(c.endsAt)}`}</span></span><span>{c.kind === 'percent' ? `${c.value}%` : rupees(c.value)}</span><Pill tone={c.active ? 'green' : 'gray'}>{c.active ? 'on' : 'off'}</Pill></button>)}</div>}
    </div>
  );
}

// ------------------------------------------------ business settings

function Setup() {
  const [c, setC] = useState(null);
  const [l, setL] = useState(null);
  const [r, setR] = useState(null);
  const [msg, setMsg] = useState({});
  const plans = useAdminLoad(() => admin.get('/plans'));
  useEffect(() => { Promise.all(['commerce', 'lead_rules', 'recommend'].map((k) => admin.get(`/config/${k}`))).then(([a, b, d]) => { setC(a.data); setL(b.data); setR(d.data); }).catch((e) => setMsg({ load: e.message })); }, []);
  if (!c || !l || !r) return <Empty>{msg.load || 'Loading…'}</Empty>;
  const save = (key, value) => admin.put(`/config/${key}`, { value }).then(() => { setMsg({ [key]: 'Saved.' }); plans.reload(); }).catch((e) => setMsg({ [key]: e.message }));
  const Msg = ({ k }) => (msg[k] ? <p role="status" className={`text-sm font-medium ${msg[k] === 'Saved.' ? 'text-emerald-700' : 'text-red-600'}`}>{msg[k]}</p> : null);
  const t = (k, props = {}) => <input className="input-field" value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} {...props} />;
  const row = (i, k, x) => setR(r.map((y, j) => { if (j !== i) return y; const n = { ...y, [k]: x }; if (x === '' || x == null) delete n[k]; return n; }));
  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-5">
        <div><h2 className="font-semibold text-heading">Business details on receipts</h2><p className="mt-1 text-sm text-muted">Without a GSTIN, buyers get a plain payment receipt and no tax is shown. Ask your accountant for the SAC code.</p></div>
        <div className="grid gap-4 sm:grid-cols-2"><F label="Legal business name">{t('sellerName')}</F><F label="State">{t('state')}</F><F wide label="Address">{t('address')}</F><F label="GSTIN">{t('gstin', { maxLength: 15, onChange: (e) => setC({ ...c, gstin: e.target.value.toUpperCase() }) })}</F><F label="SAC code">{t('sac', { maxLength: 8 })}</F><F label="Receipt number starts with">{t('invoicePrefix', { maxLength: 3 })}</F></div>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={c.whatsappAlerts} onChange={(e) => setC({ ...c, whatsappAlerts: e.target.checked })} /> Our team sends brokers a WhatsApp message for each batch of leads (the packages promise this)</label>
        <label className="flex gap-2 text-sm font-semibold text-heading"><input type="checkbox" checked={c.salesOpen} onChange={(e) => setC({ ...c, salesOpen: e.target.checked })} /> Sales are open</label>
        <Msg k="commerce" /><button className="btn-primary" onClick={() => save('commerce', c)}>Save</button>
        {plans.data?.some((p) => p.active && p.blockers.length) && <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm"><p className="font-semibold text-heading">Still missing before packages can be sold</p><ul className="mt-1 list-disc pl-5">{[...new Set(plans.data.filter((p) => p.active).flatMap((p) => p.blockers))].map((b) => <li key={b}>{b}</li>)}</ul></div>}
      </section>
      <section className="card space-y-4 p-5">
        <div><h2 className="font-semibold text-heading">Lead rules</h2><p className="mt-1 text-sm text-muted">Shown to brokers before they pay and saved with each order.</p></div>
        {[['definition', 'What counts as a lead'], ['delivery', 'How and when leads are delivered'], ['unused', 'What happens if the number is not reached']].map(([k, label]) => <F key={k} label={label}><textarea className="input-field min-h-[80px]" maxLength={1000} value={l[k]} onChange={(e) => setL({ ...l, [k]: e.target.value })} /></F>)}
        <div className="grid gap-4 sm:grid-cols-2">{[['reportDays', 'Days to report a wrong lead'], ['duplicateDays', 'Same person counts again after (days)']].map(([k, label]) => <F key={k} label={label}><input type="number" min="1" className="input-field" value={l[k]} onChange={(e) => setL({ ...l, [k]: Number(e.target.value) })} /></F>)}</div>
        <Msg k="lead_rules" /><button className="btn-primary" onClick={() => save('lead_rules', l)}>Save rules</button>
      </section>
      <section className="card space-y-3 p-5">
        <div><h2 className="font-semibold text-heading">Which package to suggest</h2><p className="mt-1 text-sm text-muted">The first row that fits is used after a listing is posted. Hidden packages are skipped.</p></div>
        {r.map((x, i) => <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
          <select className="input-field w-40" aria-label="For" value={x.audience} onChange={(e) => row(i, 'audience', e.target.value)}>{Object.keys(WHO).map((k) => <option key={k} value={k}>{WHO[k]}</option>)}</select>
          <select className="input-field w-44" aria-label="Condition" value={x.urgency ? `urgency:${x.urgency}` : x.need ? `need:${x.need}` : ''} onChange={(e) => { const [k, val] = e.target.value.split(':'); setR(r.map((y, j) => { if (j !== i) return y; const { urgency, need, ...rest } = y; return k ? { ...rest, [k]: val } : rest; })); }}><option value="">Any answer</option><option value="urgency:more">Wants more views</option><option value="urgency:urgent">Wants to close soon</option><option value="need:low">Up to 25 leads</option><option value="need:medium">Around 40 leads</option><option value="need:high">Around 90 leads</option><option value="need:elite">180+ leads</option></select>
          <select className="input-field w-36" aria-label="Category" value={x.category || ''} onChange={(e) => row(i, 'category', e.target.value)}><option value="">Any type</option><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="land">Plot / land</option></select>
          <input className="input-field w-32" aria-label="City" placeholder="Any city" value={x.city || ''} onChange={(e) => row(i, 'city', e.target.value)} />
          <input type="number" min="0" className="input-field w-36" aria-label="Price from" placeholder="Price from" value={x.minPrice || ''} onChange={(e) => row(i, 'minPrice', Number(e.target.value) || '')} />
          <input type="number" min="0" className="input-field w-32" aria-label="Listings from" placeholder="Listings from" value={x.minListings || ''} onChange={(e) => row(i, 'minListings', Number(e.target.value) || '')} />
          <select className="input-field w-48" aria-label="Package" value={x.plan} onChange={(e) => row(i, 'plan', e.target.value)}>{plans.data?.filter((p) => p.audience === x.audience || p.code === x.plan).map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}</select>
          <input className="input-field min-w-[200px] flex-1" aria-label="Reason shown" placeholder="Reason shown" value={x.reason || ''} onChange={(e) => row(i, 'reason', e.target.value)} />
          <button className="btn-secondary" disabled={!i} aria-label="Move up" onClick={() => setR(r.map((y, j) => (j === i - 1 ? x : j === i ? r[i - 1] : y)))}>↑</button><button className="btn-secondary" onClick={() => setR(r.filter((_, j) => j !== i))}>Remove</button>
        </div>)}
        <Msg k="recommend" /><div className="flex gap-2"><button className="btn-secondary" onClick={() => setR([...r, { audience: 'owner', plan: 'owner_featured', reason: '' }])}>Add row</button><button className="btn-primary" onClick={() => save('recommend', r)}>Save suggestions</button></div>
      </section>
    </div>
  );
}

// ------------------------------------------------ figures

function Figures() {
  const [days, setDays] = useState(30);
  const { data: d, error } = useAdminLoad(() => admin.get('/sales', { days }), [days]);
  if (!d) return <Empty>{error || 'Loading…'}</Empty>;
  const Table = ({ title, rows, empty }) => <section className="card p-5"><h2 className="font-semibold text-heading">{title}</h2>{rows.length ? <dl className="mt-3 space-y-2 text-sm">{rows.map(([l, n]) => <div key={l} className="flex justify-between border-b border-slate-100 pb-2"><dt>{l}</dt><dd className="font-semibold text-heading">{n}</dd></div>)}</dl> : <p className="mt-2 text-sm text-muted">{empty}</p>}</section>;
  return (
    <div className="space-y-6">
      <select className="input-field w-48" aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90, 365].map((n) => <option key={n} value={n}>Last {n} days</option>)}</select>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{[['Received', d.gross], ['GST in it', d.tax], ['Refunds', d.refunds], ['Coupons given', d.discounts], ['After GST and refunds', d.net]].map(([l, n]) => <div key={l} className="card p-5"><p className="text-sm text-muted">{l}</p><p className="mt-1 text-xl font-bold text-heading">{rupees(n)}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Table title="Sales by package" empty="No sales in this period." rows={d.byPlan.map((p) => [`${p.name} (${p.orders})`, rupees(p.gross)])} />
        <Table title="From suggestion to payment" rows={d.funnel} />
        <Table title="Enquiries by source" empty="No enquiries in this period." rows={[...d.leadsBySource.map((x) => [words(x.source), x.n]), ['On promoted listings', d.promotedLeads]]} />
      </div>
    </div>
  );
}

const TABS = [['orders', 'Orders', Orders], ['running', 'Active packages and leads', Running], ['promotions', 'Promotions', Promotions], ['coupons', 'Coupons', Coupons], ['setup', 'Sales settings', Setup], ['figures', 'Figures', Figures]];
export const PackagePrices = () => <div><Topbar title="Package prices" subtitle="Change a price, the days, or what is shown on the website." /><div className="p-4 sm:p-8"><Plans /></div></div>;
export default function Sales() {
  const [tab, setTab] = useState('orders');
  const C = TABS.find((t) => t[0] === tab)[2];
  return <div><Topbar title="Packages and payments" subtitle="Orders, package leads, promotions, coupons and refunds." /><div className="p-8"><Tabs tabs={TABS.map(([value, label]) => ({ value, label }))} value={tab} onChange={setTab} /><C /></div></div>;
}

// ------------------------------------------------ partner programme (own page)

const NEXT = { submitted: ['under_review', 'approved', 'rejected'], under_review: ['approved', 'rejected'], approved: ['suspended'], suspended: ['approved'], rejected: ['under_review'] };
const DO = { under_review: 'Start review', approved: 'Approve', rejected: 'Reject', suspended: 'Suspend' };
export function PartnerProgramme() {
  const list = useAdminLoad(() => admin.get('/partners'));
  const com = useAdminLoad(() => admin.get('/partner-commissions'));
  const { err, busy, act } = useAct(list.reload, com.reload);
  const [tab, setTab] = useState('people');
  const [v, setV] = useState({});
  const up = (id, k, x) => setV({ ...v, [id]: { ...v[id], [k]: x } });
  return (
    <div><Topbar title="Partner programme" subtitle="People who refer owners, brokers and builders to HomiqueGuide." /><div className="p-8">
      <Tabs tabs={[{ value: 'people', label: 'Applications and partners' }, { value: 'money', label: 'Commission' }]} value={tab} onChange={setTab} />
      <ErrorText>{err || list.error || com.error}</ErrorText>
      {tab === 'people' ? (!list.data?.length ? <Empty>No applications yet.</Empty> : <div className="space-y-4">{list.data.map((p) => { const f = v[p.id] || {}; return (
        <article key={p.id} className="card p-5 text-sm">
          <div className="flex flex-wrap items-center gap-3"><p className="flex-1 font-semibold text-heading">{p.name} <span className="font-normal text-muted">{p.phone} · {p.email} · {p.city}</span></p>{p.code && <code className="rounded bg-slate-100 px-2 py-1">{p.code}</code>}<State s={p.status} /></div>
          <p className="mt-2 text-body">{[p.business_name, p.category, p.experience, p.message].filter(Boolean).join(' · ')}</p>
          <p className="mt-1 text-muted">Applied {when(p.created_at)} · {p.referrals} enquiries · {p.sales} paid orders{p.note && ` · Note: ${p.note}`}</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <F label="Commission %"><input type="number" min="0" max="50" step="0.1" placeholder="Not agreed" className="input-field w-32" value={f.pct ?? p.commission_pct ?? ''} onChange={(e) => up(p.id, 'pct', e.target.value)} /></F><button className="btn-secondary" disabled={busy || f.pct === undefined} onClick={() => act(() => admin.post(`/partners/${p.id}`, { commissionPct: f.pct }))}>Save rate</button>
            <input className="input-field w-64" placeholder="Note (needed to reject or suspend)" aria-label="Note" value={f.note || ''} onChange={(e) => up(p.id, 'note', e.target.value)} />
            {NEXT[p.status].map((s) => <button key={s} className={['rejected', 'suspended'].includes(s) ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={() => act(() => admin.post(`/partners/${p.id}`, { status: s, note: f.note || '' }))}>{DO[s]}</button>)}
          </div>
        </article>
      ); })}</div>) : (!com.data?.length ? <Empty>No commission yet. It is added when a referred order is paid and the partner has a rate.</Empty> : <div className="card divide-y divide-slate-100">{com.data.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm"><span className="min-w-0 flex-1"><b className="text-heading">{c.name} · {rupees(c.amount_paise / 100)}</b><span className="block text-muted">{c.pct}% of {rupees(c.base_paise / 100)} · {c.number} · {when(c.created_at)}{c.reference && ` · ref ${c.reference}`}</span></span><State s={c.status} />
          {c.status === 'pending' && <button className="btn-primary" disabled={busy} onClick={() => act(() => admin.post(`/partner-commissions/${c.id}`, { status: 'approved' }))}>Approve</button>}
          {c.status === 'approved' && <><input className="input-field w-48" placeholder="Bank reference" aria-label="Bank reference" value={v[c.id]?.ref || ''} onChange={(e) => up(c.id, 'ref', e.target.value)} /><button className="btn-primary" disabled={busy} onClick={() => act(() => admin.post(`/partner-commissions/${c.id}`, { status: 'paid', reference: v[c.id]?.ref }))}>I paid it</button></>}
          {['pending', 'approved'].includes(c.status) && <button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.post(`/partner-commissions/${c.id}`, { status: 'cancelled' }))}>Cancel</button>}</div>
      ))}</div>)}
    </div></div>
  );
}
