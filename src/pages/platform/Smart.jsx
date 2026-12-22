// AI and WhatsApp usage, RERA checks, packages and payments, flagged members
// and editable rates.
import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { admin } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, when, money } from './shared';

// Runs an action, shows its error and reloads the list.
function useAct(reload) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (fn) => {
    setErr('');
    setBusy(true);
    try {
      await fn();
      reload();
      return true;
    } catch (e) {
      setErr(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { err, busy, act };
}

const NAMES = { gemini: 'Google Gemini', groq: 'Groq', openrouter: 'OpenRouter', workersai: 'Cloudflare Workers AI', ollama: 'Our own server (Ollama)' };
function Usage() {
  const { data: d, error } = useAdminLoad(() => admin.get('/usage'));
  if (!d) return error ? <ErrorText>{error}</ErrorText> : <Empty>Loading…</Empty>;
  const wa = d.whatsapp;
  const pct = Math.round((wa.sent / wa.limit) * 100);
  return (
    <div className="space-y-6">
      {!d.providers.some((p) => p.ready) && <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">No AI key is set on the server. Search, listing checks and descriptions use plain rules until one is added.</div>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr>{['AI provider', 'Status', 'Calls today', 'Failed', 'Tokens'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {d.providers.map((p) => (
              <tr key={p.name}><td className="px-4 py-2.5 font-medium">{NAMES[p.name] || p.name}</td><td className="px-4 py-2.5"><Pill tone={p.ready ? 'green' : 'gray'}>{p.ready ? 'on' : 'no key'}</Pill></td><td className="px-4 py-2.5">{p.calls}</td><td className={`px-4 py-2.5 ${p.failures ? 'font-semibold text-red-600' : ''}`}>{p.failures}</td><td className="px-4 py-2.5">{p.tokens.toLocaleString('en-IN')}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">{d.cacheHits} answers came from the cache today. Failed calls move to the next provider by themselves. Each provider's own page shows how much of its free limit is left.</p>
      <div className="card p-5">
        <p className="font-semibold text-heading">WhatsApp replies this month {wa.ready ? '' : <Pill>not set up</Pill>}</p>
        <div className="mt-3 h-2.5 rounded-full bg-slate-100"><div className={`h-2.5 rounded-full ${pct >= 95 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
        <p className="mt-2 text-sm">{wa.sent} of {wa.limit} free replies used.</p>
        {pct >= 80 && <p className="mt-1 text-sm font-semibold text-amber-700">{pct >= 95 ? 'Almost used up. The bot now stops replying so nothing is charged.' : `Over 80% used. At ${wa.slowsAt} the bot sends only a website link.`}</p>}
      </div>
      <div className="card p-5">
        <p className="mb-2 font-semibold text-heading">Scheduled jobs</p>
        {d.jobs.length ? <ul className="space-y-1 text-sm">{d.jobs.map((j) => <li key={j.key}>{j.key.replace('job:', '')}: last run {when(j.updated_at)}</li>)}</ul> : <p className="text-sm text-muted">Nothing has run yet.</p>}
      </div>
    </div>
  );
}

const RERA = [['verified', 'Found and matches'], ['mismatch', 'Details do not match'], ['not_found', 'Not found']];
function Rera() {
  const list = useAdminLoad(() => fetchRera());
  const { err, busy, act } = useAct(list.reload);
  const [when_, setWhen] = useState({});
  return (
    <>
      <div className="mb-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-body">Open the state RERA site, search the number and record what it shows. MahaRERA does not allow automatic checks, so this step is done by a person. <a className="inline-flex items-center gap-1 font-semibold text-primary" href="https://maharera.maharashtra.gov.in/" target="_blank" rel="noreferrer">Open MahaRERA <ExternalLink className="h-3.5 w-3.5" /></a></div>
      <ErrorText>{err || list.error}</ErrorText>
      {!list.data?.length ? <Empty>{list.loading ? 'Loading…' : 'No listing has a RERA number.'}</Empty> : (
        <div className="card divide-y divide-slate-100">
          {list.data.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-heading">{p.title}</p>
                <p className="text-muted"><strong className="select-all text-heading">{p.rera_number}</strong> · {[p.builder_name, p.city].filter(Boolean).join(' · ')}</p>
                {p.rera_checked_at && <p className="text-xs text-muted">Checked {when(p.rera_checked_at)}{p.rera_completion ? ` · completion ${p.rera_completion}` : ''}</p>}
              </div>
              {p.rera_check && <Pill tone={p.rera_check === 'verified' ? 'green' : 'red'}>{p.rera_check.replace('_', ' ')}</Pill>}
              <label className="text-xs text-muted">Completion on RERA<input type="month" className="input-field mt-1 w-40" value={when_[p.id] ?? p.rera_completion} onChange={(e) => setWhen((s) => ({ ...s, [p.id]: e.target.value }))} /></label>
              {RERA.map(([status, label]) => <button key={status} disabled={busy} className={status === 'verified' ? 'btn-primary' : 'btn-secondary'} onClick={() => act(() => admin.post(`/rera/${p.id}`, { status, completion: when_[p.id] ?? p.rera_completion }))}>{label}</button>)}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
const fetchRera = () => admin.get('/rera');

const BLANK = { code: '', audience: 'owner', name: '', description: '', price: null, durationDays: 30, features: [], entitlements: {}, refundPolicy: '', active: true, sortOrder: 100 };
function PlanForm({ plan, onClose, onSaved }) {
  const [f, setF] = useState({ ...plan, price: plan.price ?? '', features: plan.features.join('\n') });
  const { err, busy, act } = useAct(onSaved);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const ent = (k) => (e) => setF((s) => ({ ...s, entitlements: { ...s.entitlements, [k]: e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value) } }));
  const save = async () => {
    if (await act(() => admin.put(`/plans/${f.code}`, { ...f, price: f.price === '' ? null : Number(f.price), durationDays: Number(f.durationDays), features: f.features.split('\n') }))) onClose();
  };
  const box = (id, label, input) => <div key={id}><label className="label-field" htmlFor={id}>{label}</label>{input}</div>;
  return (
    <div className="space-y-4">
      <ErrorText>{err}</ErrorText>
      <div className="grid gap-4 sm:grid-cols-2">
        {box('p-code', 'Code', <input id="p-code" className="input-field" value={f.code} disabled={Boolean(plan.code)} onChange={set('code')} />)}
        {box('p-name', 'Name', <input id="p-name" className="input-field" value={f.name} onChange={set('name')} />)}
        {box('p-aud', 'For', <select id="p-aud" className="input-field" value={f.audience} onChange={set('audience')}><option value="owner">Owners</option><option value="agent">Agents</option><option value="developer">Developers</option></select>)}
        {box('p-price', 'Price in ₹ (empty = “Contact us”)', <input id="p-price" type="number" min="0" className="input-field" value={f.price} onChange={set('price')} />)}
        {box('p-days', 'Days', <input id="p-days" type="number" min="1" className="input-field" value={f.durationDays} onChange={set('durationDays')} />)}
        {box('p-feat', 'Featured listings', <input id="p-feat" type="number" min="0" className="input-field" value={f.entitlements.featured_count || 0} onChange={ent('featured_count')} />)}
        {box('p-target', 'Promised visits (0 = no promise)', <input id="p-target" type="number" min="0" className="input-field" value={f.entitlements.target_visits || 0} onChange={ent('target_visits')} />)}
      </div>
      <div className="flex flex-wrap gap-4 text-sm">{[['ai_lead_score', 'Lead score'], ['crm_export', 'CSV export'], ['project_qa', 'Brochure questions']].map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={Boolean(f.entitlements[k])} onChange={ent(k)} /> {l}</label>)}<label className="flex items-center gap-2"><input type="checkbox" checked={f.active} onChange={set('active')} /> Shown to sellers</label></div>
      {box('p-desc', 'Short description', <input id="p-desc" className="input-field" value={f.description} onChange={set('description')} />)}
      {box('p-lines', 'What is included (one per line)', <textarea id="p-lines" className="input-field min-h-[100px]" value={f.features} onChange={set('features')} />)}
      {box('p-refund', 'Refund policy', <textarea id="p-refund" className="input-field" value={f.refundPolicy} onChange={set('refundPolicy')} />)}
      <div className="flex justify-end"><button className="btn-primary" disabled={busy} onClick={save}>Save package</button></div>
    </div>
  );
}
function Packages() {
  const [tab, setTab] = useState('payments');
  const plans = useAdminLoad(() => admin.get('/plans'));
  const subs = useAdminLoad(() => admin.get('/subscriptions'));
  const { err, busy, act } = useAct(subs.reload);
  const [notes, setNotes] = useState({});
  const [edit, setEdit] = useState(null);
  const go = (s, action) => act(() => admin.post(`/subscriptions/${s.id}`, { action, note: notes[s.id] || '' }));
  return (
    <>
      <Tabs tabs={[{ value: 'payments', label: 'Payments' }, { value: 'plans', label: 'Packages and prices' }]} value={tab} onChange={setTab} />
      <ErrorText>{err || plans.error || subs.error}</ErrorText>
      {tab === 'payments' ? (!subs.data?.length ? <Empty>No payments yet.</Empty> : (
        <div className="card divide-y divide-slate-100">
          {subs.data.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1"><p className="font-semibold text-heading">{s.user_name} · {s.plan} · {money(s.amount)}</p><p className="text-muted">UTR <strong className="select-all text-heading">{s.utr}</strong> · {s.user_email} · {when(s.created_at)}{s.note ? ` · ${s.note}` : ''}</p></div>
              <Pill tone={{ active: 'green', pending: 'amber', refund_due: 'red', rejected: 'red' }[s.status] || 'gray'}>{s.status.replace('_', ' ')}</Pill>
              {['pending', 'refund_due'].includes(s.status) && <input className="input-field w-56" placeholder="Note (needed to reject)" aria-label="Note" value={notes[s.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [s.id]: e.target.value }))} />}
              {s.status === 'pending' && <><button className="btn-danger" disabled={busy} onClick={() => go(s, 'reject')}>Reject</button><button className="btn-primary" disabled={busy} onClick={() => go(s, 'approve')}>Money received, start</button></>}
              {s.status === 'refund_due' && <button className="btn-primary" disabled={busy} onClick={() => go(s, 'refunded')}>I sent the refund</button>}
            </div>
          ))}
        </div>
      )) : (
        <>
          <button className="btn-primary mb-4" onClick={() => setEdit(BLANK)}>New package</button>
          <div className="card divide-y divide-slate-100">{plans.data?.map((p) => <button key={p.code} className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm hover:bg-slate-50" onClick={() => setEdit(p)}><span className="flex-1 font-semibold text-heading">{p.name} <span className="font-normal text-muted">({p.audience}, {p.durationDays} days)</span></span><span>{p.price == null ? 'Contact us' : money(p.price)}</span><Pill tone={p.active ? 'green' : 'gray'}>{p.active ? 'shown' : 'hidden'}</Pill></button>)}</div>
        </>
      )}
      <Modal isOpen={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.name || 'New package'} size="xl">{edit && <PlanForm key={edit.code} plan={edit} onClose={() => setEdit(null)} onSaved={plans.reload} />}</Modal>
    </>
  );
}

function Flagged() {
  const list = useAdminLoad(() => admin.get('/flagged-users'));
  const { err, busy, act } = useAct(list.reload);
  return (
    <>
      <ErrorText>{err || list.error}</ErrorText>
      {!list.data?.length ? <Empty>{list.loading ? 'Loading…' : 'Nobody is flagged.'}</Empty> : <div className="space-y-3">{list.data.map((u) => (
        <div key={u.id} className="card p-5 text-sm">
          <div className="flex flex-wrap items-center gap-3"><p className="flex-1 font-semibold text-heading">{u.name} <span className="font-normal text-muted">{u.email} · {u.needs_review}</span></p><button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.post(`/flagged-users/${u.id}/clear`))}>Looks fine, clear</button></div>
          <ul className="mt-3 space-y-1 border-l-2 border-red-200 pl-3">{u.messages.map((m, i) => <li key={i}>“{m.body}” <span className="text-xs text-muted">{when(m.created_at)}</span></li>)}</ul>
        </div>
      ))}</div>}
      <p className="mt-4 text-xs text-muted">Three warned chat messages put a member here. To block someone, suspend them from Members.</p>
    </>
  );
}

const SIGNALS = { phone: 'Phone verified', email: 'Email verified', document: 'Property paper checked', photos: 'Photos are original', price: 'Price in normal range', account_age: 'Account over 30 days old', no_reports: 'No open reports', visit: 'A visit was completed' };
function Rates() {
  const [w, setW] = useState(null);
  const [banks, setBanks] = useState(null);
  const [stamp, setStamp] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    Promise.all(['trust_weights', 'bank_rates', 'stamp_duty'].map((k) => admin.get(`/config/${k}`))).then(([a, b, c]) => { setW(a.data); setBanks(b.data); setStamp(JSON.stringify(c.data, null, 2)); }).catch((e) => setMsg(e.message));
  }, []);
  const save = async (key, value) => {
    setMsg('');
    try {
      await admin.put(`/config/${key}`, { value: typeof value === 'function' ? value() : value });
      setMsg('Saved.');
    } catch (e) {
      setMsg(e instanceof SyntaxError ? 'The text is not valid JSON.' : e.message);
    }
  };
  if (!w || !banks) return <Empty>{msg || 'Loading…'}</Empty>;
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  return (
    <div className="space-y-6">
      {msg && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium">{msg}</p>}
      <section className="card p-5">
        <h2 className="font-semibold text-heading">Trust score points <span className={total === 100 ? 'text-emerald-600' : 'text-red-600'}>(total {total}, must be 100)</span></h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.keys(SIGNALS).map((k) => <label key={k} className="text-sm">{SIGNALS[k]}<input type="number" min="0" max="100" className="input-field mt-1" value={w[k]} onChange={(e) => setW({ ...w, [k]: Number(e.target.value) })} /></label>)}</div>
        <button className="btn-primary mt-4" disabled={total !== 100} onClick={() => save('trust_weights', w)}>Save points</button>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold text-heading">Home loan rates shown in calculators</h2>
        <div className="mt-3 space-y-2">{banks.map((b, i) => {
          const up = (k) => (e) => setBanks(banks.map((x, j) => (j === i ? { ...x, [k]: k === 'rate' ? Number(e.target.value) : e.target.value } : x)));
          return <div key={i} className="flex flex-wrap gap-2"><input className="input-field w-56" aria-label="Bank" value={b.bank} onChange={up('bank')} /><input type="number" step="0.05" className="input-field w-28" aria-label="Rate in percent" value={b.rate} onChange={up('rate')} /><input className="input-field min-w-[200px] flex-1" aria-label="Where the rate is from" placeholder="Where and when you read it" value={b.source || ''} onChange={up('source')} /><button className="btn-secondary" onClick={() => setBanks(banks.filter((_, j) => j !== i))}>Remove</button></div>;
        })}</div>
        <div className="mt-4 flex gap-2"><button className="btn-secondary" onClick={() => setBanks([...banks, { bank: '', rate: 8.5, source: '' }])}>Add bank</button><button className="btn-primary" onClick={() => save('bank_rates', banks)}>Save rates</button></div>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold text-heading">Stamp duty and registration (percent)</h2>
        <p className="mt-1 text-sm text-muted">Check each number on the state's registration department site, then update it here with today's date in “asOf”.</p>
        <textarea className="input-field mt-3 min-h-[320px] font-mono text-xs" aria-label="Stamp duty JSON" value={stamp} onChange={(e) => setStamp(e.target.value)} spellCheck={false} />
        <button className="btn-primary mt-3" onClick={() => save('stamp_duty', () => JSON.parse(stamp))}>Save stamp duty</button>
      </section>
    </div>
  );
}

const PAGES = {
  usage: ['AI and WhatsApp usage', 'What the free tools used today.', Usage],
  rera: ['RERA number check', 'Record what the official RERA site shows for each project.', Rera],
  packages: ['Packages and payments', 'Check UPI payments and set package prices.', Packages],
  flagged: ['Flagged members', 'People whose chat messages looked like a scam.', Flagged],
  rates: ['Rates and scores', 'Numbers used by calculators and the trust score.', Rates],
};
export default function Smart({ page }) {
  const [title, subtitle, C] = PAGES[page];
  return <div><Topbar title={title} subtitle={subtitle} /><div className="p-8"><C /></div></div>;
}
