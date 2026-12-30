// The mail schedule: writes once to builders and brokers about free listings,
// a set number a day, state by state. It runs on the server, not in this page.
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Pause, Play, RotateCcw, Save, Send, Upload } from 'lucide-react';
import Topbar from '../../components/Topbar';
import { useAuth } from '../../context/AuthContext';
import { admin } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, when } from './shared';

const STATUS = {
  queued: ['Waiting', 'gray'], sending: ['Going out', 'blue'], sent: ['Sent', 'blue'], replied: ['Answered', 'green'],
  stopped: ['Do not write', 'amber'], bounced: ['Came back', 'red'], failed: ['Not sent', 'red'],
};
const nf = (n) => Number(n || 0).toLocaleString('en-IN');
const clock = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const dayName = (n) => (n === 0 ? 'now' : n === 1 ? 'tomorrow' : new Date(Date.now() + n * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
const Num = ({ label, value }) => <div className="card p-4"><p className="text-2xl font-bold text-heading">{nf(value)}</p><p className="text-sm text-muted">{label}</p></div>;
const FieldError = ({ children }) => (children ? <p className="mt-1 text-xs font-medium text-red-600">{children}</p> : null);

function useAct(reload) {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const act = async (fn, done) => {
    setMsg(null); setBusy(true);
    try {
      const r = await fn();
      if (done) setMsg({ ok: true, text: typeof done === 'function' ? done(r) : done });
      reload();
      return r || true;
    } catch (e) { setMsg({ text: e.message, fields: e.fields }); return null; } finally { setBusy(false); }
  };
  const note = msg && (msg.ok ? <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{msg.text}</p> : <ErrorText>{msg.text}</ErrorText>);
  return { act, busy, note, fields: msg?.fields || {} };
}

// ------------------------------------------------ schedule

function Schedule({ d, reload, openState }) {
  const { act, busy, note, fields } = useAct(reload);
  const s = d.settings;
  const [f, setF] = useState({ perDay: s.perDay, fromHour: s.fromHour, toHour: s.toHour });
  const order = d.states.map((x) => x.state);
  const paused = d.states.filter((x) => x.paused).map((x) => x.state);
  const put = (body, done) => act(() => admin.put('/outreach/settings', body), done);
  const move = (i, by) => { const o = [...order]; [o[i], o[i + by]] = [o[i + by], o[i]]; put({ order: o }); };
  const written = d.total.sent + d.total.replied + d.total.bounced;
  return (
    <div className="space-y-6">
      {note}
      <section className="card flex flex-wrap items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-heading">{s.on ? 'The schedule is on' : 'The schedule is off'} <Pill tone={!s.on ? 'gray' : d.waitingFor ? 'amber' : 'green'}>{!s.on ? 'Off' : d.waitingFor ? 'Waiting' : 'Sending'}</Pill></p>
          <p className={`mt-1 text-sm ${s.problem ? 'font-medium text-red-700' : 'text-body'}`}>{d.waitingFor && !(d.waitingFor === 'The schedule is off.') ? d.waitingFor : s.on ? `One mail about every ${d.gapMinutes} minutes, from ${clock(s.fromHour)} to ${clock(s.toHour)}, every day.` : 'Nothing goes out until you switch it on.'}</p>
        </div>
        <button disabled={busy} className={`${s.on ? 'btn-secondary' : 'btn-primary'} inline-flex items-center gap-2`} onClick={() => put({ on: !s.on }, s.on ? 'Switched off. Nothing more goes out.' : 'Switched on. Mails now go out by themselves.')}>{s.on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{s.on ? 'Switch off' : 'Switch on'}</button>
      </section>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
        <Num label="companies waiting" value={d.total.queued} /><Num label="mails sent" value={written} /><Num label="companies answered" value={d.total.replied} /><Num label="said no, or stopped by you" value={d.total.stopped} /><Num label="mails came back" value={d.total.bounced} />
      </div>

      <section className="card p-5">
        <h2 className="font-semibold text-heading">How many and when</h2>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <label className="flex flex-col text-sm">Mails a day<input type="number" min="1" max={d.limits.perDayMax} className="input-field mt-1 w-32" value={f.perDay} onChange={(e) => setF({ ...f, perDay: e.target.value })} /><FieldError>{fields.perDay}</FieldError></label>
          {[['fromHour', 'From', 6, 21], ['toHour', 'Until', 7, 22]].map(([k, l, a, b]) => <label key={k} className="flex flex-col text-sm">{l}<select className="input-field mt-1 w-32" value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })}>{Array.from({ length: b - a + 1 }, (_, i) => a + i).map((h) => <option key={h} value={h}>{clock(h)}</option>)}</select><FieldError>{fields[k]}</FieldError></label>)}
          <button className="btn-primary inline-flex items-center gap-2" disabled={busy} onClick={() => put(f, 'Saved.')}><Save className="h-4 w-4" /> Save</button>
        </div>
        <p className="mt-3 text-sm text-muted">Sent in the last 24 hours: {d.today} by this schedule, {d.mailboxToday} of {d.limits.mailbox} by the whole mailbox. Login codes and password mails use the same mailbox, so the schedule can use up to {d.limits.perDayMax} a day.</p>
      </section>

      <section>
        <h2 className="font-semibold text-heading">States, in the order they are written to</h2>
        {!d.states.length ? <div className="mt-3"><Empty>No companies yet. Add them in the Companies tab.</Empty></div> : (
          <div className="card mt-3 overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-muted"><tr>{['Order', 'State', 'Waiting', 'Sent', 'Answered', 'When', ''].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{d.states.map((x, i) => (
              <tr key={x.state} className={x.paused ? 'opacity-60' : ''}>
                <td className="whitespace-nowrap px-4 py-3"><button aria-label={`Move ${x.state} up`} disabled={busy || !i} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button><button aria-label={`Move ${x.state} down`} disabled={busy || i === d.states.length - 1} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button></td>
                <td className="px-4 py-3"><button className="font-semibold text-heading hover:text-primary hover:underline" onClick={() => openState(x.state)}>{x.state}</button><span className="block max-w-md text-xs text-muted">{x.cities.slice(0, 8).map((c) => `${c.city} ${c.n}`).join(', ')}{x.cities.length > 8 && ` and ${x.cities.length - 8} more`}</span></td>
                <td className="px-4 py-3">{nf(x.waiting)}</td><td className="px-4 py-3">{nf((x.by.sent || 0) + (x.by.replied || 0) + (x.by.bounced || 0))}</td><td className="px-4 py-3">{nf(x.by.replied)}</td>
                <td className="whitespace-nowrap px-4 py-3">{x.paused ? 'Paused' : !x.waiting ? 'Done' : !s.on ? 'When switched on' : x.startsInDays === x.endsInDays ? dayName(x.startsInDays) : `${dayName(x.startsInDays)} to ${dayName(x.endsInDays)}`}</td>
                <td className="px-4 py-3 text-right"><button className="btn-secondary" disabled={busy} onClick={() => put({ paused: x.paused ? paused.filter((p) => p !== x.state) : [...paused, x.state] })}>{x.paused ? 'Resume' : 'Pause'}</button></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------ companies

const HEADS = { company: /company|firm|business|^name$|builder name/i, email: /e-?mail/i, city: /city|town/i, state: /state/i, kind: /type|kind|category/i, website: /web|site|url/i, foundOn: /found|source/i };
function csvRows(text) {
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; } else if (c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); } else cell += c;
  }
  rows.at(-1).push(cell);
  return rows;
}
function toCompanies(table) {
  const at = table.findIndex((r) => r.some((c) => HEADS.email.test(String(c ?? ''))));
  if (at < 0) throw new Error('The first row must have headings: Company, City, State, Type, Email.');
  const col = {};
  for (const [k, re] of Object.entries(HEADS)) { const i = table[at].findIndex((c, j) => re.test(String(c ?? '')) && !Object.values(col).includes(j)); if (i >= 0) col[k] = i; }
  const missing = ['company', 'email', 'city'].filter((k) => col[k] === undefined);
  if (missing.length) throw new Error(`This file has no ${missing.join(' and ')} column.`);
  return table.slice(at + 1).map((r) => Object.fromEntries(Object.entries(col).map(([k, i]) => [k, String(r[i] ?? '').trim()]))).filter((r) => r.company || r.email);
}

function AddCompanies({ reload }) {
  const { act, busy, note } = useAct(reload);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const read = async (file) => {
    setErr(''); setRows([]); setResult(null);
    if (!file) return;
    try {
      let table;
      if (/\.xlsx$/i.test(file.name)) table = await (await import('read-excel-file/browser')).readSheet(file);
      else if (/\.csv$/i.test(file.name)) table = csvRows((await file.text()).replace(/^\ufeff/, ''));
      else throw new Error('Choose an Excel (.xlsx) or .csv file.');
      const list = toCompanies(table);
      if (!list.length) throw new Error('No companies were found in this file.');
      setRows(list);
    } catch (e) { setErr(e.message || 'This file could not be read.'); }
  };
  const add = async () => { const r = await act(() => admin.post('/outreach/contacts', { rows })); if (r) { setResult(r.data); setRows([]); } };
  return (
    <section className="card mb-5 p-5">
      {note}
      <h2 className="font-semibold text-heading">Add companies from Excel</h2>
      <p className="mt-1 text-sm text-muted">Columns: Company, City, State, Type (builder or broker) and Email. Use only business addresses the company shows itself. A company already in the list is not added twice.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="btn-secondary inline-flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-primary"><Upload className="h-4 w-4" /> Choose file<input type="file" accept=".xlsx,.csv" className="sr-only" onChange={(e) => { read(e.target.files[0]); e.target.value = ''; }} /></label>
        {rows.length > 0 && <button className="btn-primary" disabled={busy} onClick={add}>Add {nf(rows.length)} companies</button>}
      </div>
      {err && <div className="mt-3"><ErrorText>{err}</ErrorText></div>}
      {result && <div role="status" className="mt-3 text-sm text-body"><p className="font-medium text-heading">{nf(result.added)} added, {nf(result.already)} were already in the list, {nf(result.wrongCount)} could not be added.</p>{result.wrong.length > 0 && <ul className="mt-1 list-disc pl-5">{result.wrong.slice(0, 10).map((w, i) => <li key={i}>Row {w.row}: {w.company || 'no name'} {w.email} ({w.why})</li>)}</ul>}</div>}
    </section>
  );
}

function Companies({ d, reload, state, setState }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q, status, state]);
  const list = useAdminLoad(() => admin.get('/outreach/contacts', { q, status, state, page }), [q, status, state, page]);
  const { act, busy, note } = useAct(() => { list.reload(); reload(); });
  const c = list.data;
  const pages = c ? Math.ceil(c.total / 50) : 1;
  return (
    <div>
      <AddCompanies reload={() => { list.reload(); reload(); }} />
      {note}<ErrorText>{list.error}</ErrorText>
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" aria-label="Search companies" placeholder="Search company, email or city" className="input-field w-72" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="State" className="input-field w-48" value={state} onChange={(e) => setState(e.target.value)}><option value="">All states</option>{d.states.map((x) => <option key={x.state}>{x.state}</option>)}</select>
        <select aria-label="Status" className="input-field w-44" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Every status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
      </div>
      {!c ? <p className="text-sm text-muted">Loading…</p> : !c.items.length ? <Empty>No companies here.</Empty> : (
        <>
          <p className="mb-2 text-sm text-muted">{nf(c.total)} companies</p>
          <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-muted"><tr>{['Company', 'Email', 'City', 'Status', ''].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{c.items.map((x) => (
              <tr key={x.id}>
                <td className="px-4 py-3"><span className="font-semibold text-heading">{x.company}</span><span className="block text-xs capitalize text-muted">{x.kind}</span></td>
                <td className="min-w-[210px] break-words px-4 py-3 text-body">{x.email}{/^https?:/.test(x.found_on || x.website) && <a className="block text-xs text-primary hover:underline" href={x.found_on || x.website} target="_blank" rel="noreferrer">Where it was found</a>}</td>
                <td className="px-4 py-3">{x.city}<span className="block text-xs text-muted">{x.state}</span></td>
                <td className="px-4 py-3"><Pill tone={STATUS[x.status][1]}>{STATUS[x.status][0]}</Pill>{x.sent_at && <span className="mt-1 block text-xs text-muted">{when(x.sent_at)}</span>}{x.note && <span className="mt-1 block max-w-xs text-xs text-muted">{x.note}</span>}</td>
                <td className="px-4 py-3 text-right">{x.status === 'stopped' ? !x.sent_at && x.note === 'Stopped in the admin panel' && <button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.patch(`/outreach/contacts/${x.id}`, { status: 'queued' }))}>Put back</button> : ['queued', 'sent', 'replied'].includes(x.status) && <button className="btn-secondary whitespace-nowrap" disabled={busy} onClick={() => act(() => admin.patch(`/outreach/contacts/${x.id}`, { status: 'stopped' }))}>Do not write</button>}</td>
              </tr>))}</tbody>
          </table></div>
          {pages > 1 && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn-secondary" disabled={page < 2} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="btn-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------ the mail

function TheMail({ d, reload }) {
  const { user } = useAuth();
  const { act, busy, note, fields } = useAct(reload);
  const [f, setF] = useState({ subject: d.settings.subject, body: d.settings.body });
  const [kind, setKind] = useState('builder');
  const [to, setTo] = useState(user?.email || '');
  const changed = f.subject !== d.settings.subject || f.body !== d.settings.body;
  useEffect(() => setF({ subject: d.settings.subject, body: d.settings.body }), [d.settings.subject, d.settings.body]);
  const p = d.preview[kind];
  return (
    <div>
      {note}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold text-heading">Text</h2>
          <label className="mt-3 block text-sm">Subject<input className="input-field mt-1" maxLength={150} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label><FieldError>{fields.subject}</FieldError>
          <label className="mt-3 block text-sm">Mail<textarea className="input-field mt-1 min-h-[380px]" maxLength={5000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label><FieldError>{fields.body}</FieldError>
          <p className="mt-2 text-xs text-muted">{'{company}'} and {'{city}'} are filled in for each company. {'{thing}'} and {'{things}'} become project and projects for a builder, property and properties for a broker. This line is always added at the end: {d.footer}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn-primary inline-flex items-center gap-2" disabled={busy || !changed} onClick={() => act(() => admin.put('/outreach/settings', f), 'Saved. The next mails use this text.')}><Save className="h-4 w-4" /> Save text</button>
            <button className="btn-secondary inline-flex items-center gap-2" disabled={busy} onClick={() => window.confirm('Go back to the first text? Your changes to it are lost.') && act(() => admin.post('/outreach/reset-text'), 'The first text is back.')}><RotateCcw className="h-4 w-4" /> First text</button>
          </div>
        </section>
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-heading">How it looks</h2><select aria-label="Preview for" className="input-field w-40" value={kind} onChange={(e) => setKind(e.target.value)}><option value="builder">To a builder</option><option value="broker">To a broker</option></select></div>
          {changed && <p className="mt-2 text-sm font-medium text-amber-700">Save the text to see your changes here.</p>}
          <p className="mt-3 border-b border-slate-200 pb-3 font-semibold text-heading">{p.subject}</p>
          <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-body">{p.text}</p>
          <form className="mt-5 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-4" onSubmit={(e) => { e.preventDefault(); act(() => admin.post('/outreach/test', { to, kind }), `Test sent to ${to}. Look in Spam and Promotions too.`); }}>
            <label className="flex flex-col text-sm">Send a test to<input type="email" required className="input-field mt-1 w-64" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            <button className="btn-secondary inline-flex items-center gap-2" disabled={busy || changed}><Send className="h-4 w-4" /> Send test</button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function MailSchedule() {
  const { data, error, reload } = useAdminLoad(() => admin.get('/outreach'));
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('schedule');
  const [state, setState] = useState('');
  useEffect(() => { if (data) setD(data); }, [data]);
  useEffect(() => { const t = setInterval(reload, 60_000); return () => clearInterval(t); }, [reload]);
  return (
    <div><Topbar title="Mail schedule" subtitle="Writes to builders and brokers about free listings, a few every hour, by itself." /><div className="p-4 sm:p-6">
      <Tabs tabs={[{ value: 'schedule', label: 'Schedule' }, { value: 'companies', label: 'Companies' }, { value: 'mail', label: 'The mail' }]} value={tab} onChange={setTab} />
      <ErrorText>{error}</ErrorText>
      {!d ? !error && <Loader2 className="h-5 w-5 animate-spin text-muted" /> : tab === 'schedule' ? <Schedule d={d} reload={reload} openState={(x) => { setState(x); setTab('companies'); }} /> : tab === 'companies' ? <Companies d={d} reload={reload} state={state} setState={setState} /> : <TheMail d={d} reload={reload} />}
    </div></div>
  );
}
