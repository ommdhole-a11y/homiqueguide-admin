// WhatsApp messages we start: automatic ones, bulk sending from Excel, message
// texts (Meta approves each one) and what was sent.
import { useState } from 'react';
import { Check, Download, FileSpreadsheet, MessageCircle, RefreshCw, Send, Upload } from 'lucide-react';
import Topbar from '../../components/Topbar';
import { admin } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, when } from './shared';

const KINDS = {
  receipt: ['Payment receipt', 'After a package is paid, to buyers who ticked WhatsApp at checkout. In an open chat the PDF goes free.'],
  welcome: ['Welcome', 'When someone creates an account.'],
  listing: ['Unfinished listing', 'A property left half way for 2 hours.'],
  nearby: ['Homes nearby', '3 hours after viewing a property: a similar home in the same area or city.'],
  package: ['Packages', 'One suggestion when a listing goes live, and a reminder for a package opened but not bought within 1 hour.'],
  weekly: ['Weekly messages', 'Fun, short messages like Zomato: Tuesday, Thursday and Saturday.'],
};
const TONE = { opened: 'green', queued: 'gray', sending: 'gray', sent: 'blue', delivered: 'blue', read: 'green', failed: 'red', expired: 'amber', cancelled: 'gray', APPROVED: 'green', PENDING: 'amber', REJECTED: 'red', NOT_SENT: 'gray' };
const LABEL = { NOT_SENT: 'not sent to Meta', PENDING: 'Meta is checking', APPROVED: 'approved', REJECTED: 'rejected', queued: 'waiting', opened: 'opened by you' };
const Status = ({ s }) => <Pill tone={TONE[s] || 'gray'}>{LABEL[s] || s.toLowerCase()}</Pill>;
const nice = (name) => name.replace(/^hgc?_/, '').replace(/_[a-z0-9]{8}$/, '').replace(/_/g, ' ');
const HELP = {
  141006: 'Add a payment method: Meta Business Suite > Billing & payments > WhatsApp Business accounts. Meta charges for each delivered message.',
  131042: 'Add a payment method: Meta Business Suite > Billing & payments > WhatsApp Business accounts. Meta charges for each delivered message.',
  141007: 'Set the time zone (Asia/Kolkata) when you add the payment method.',
  141010: 'Business verification is not finished. Messages can go, but only to a limited number of people a day.',
};

function useAct(reload) {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const act = async (fn, done) => {
    setMsg(null);
    setBusy(true);
    try {
      const r = await fn();
      if (done) setMsg({ ok: true, text: typeof done === 'function' ? done(r) : done });
      reload();
      return r || true;
    } catch (e) {
      setMsg({ text: e.message });
      return null;
    } finally {
      setBusy(false);
    }
  };
  const note = msg && (msg.ok ? <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{msg.text}</p> : <ErrorText>{msg.text}</ErrorText>);
  return { act, busy, note };
}

const Bubble = ({ children }) => <p className="whitespace-pre-line rounded-xl rounded-tl-none bg-[#E7FFDB] px-3.5 py-2.5 text-sm text-slate-800">{children}</p>;
const Num = ({ label, value }) => <div className="card p-4"><p className="text-2xl font-bold text-heading">{Number(value || 0).toLocaleString('en-IN')}</p><p className="text-sm text-muted">{label}</p></div>;

function Automatic({ d, reload }) {
  const [s, setS] = useState(d.settings);
  const { act, busy, note } = useAct(reload);
  const count = (kind, list) => d.kinds.filter((k) => k.kind === kind && list.includes(k.status)).reduce((n, k) => n + k.n, 0);
  return (
    <div className="space-y-6">
      {note}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Num label="people agreed to get messages" value={d.people} /><Num label="messages waiting" value={d.waiting} />{d.settings.mode === 'free' ? <Num label={`free replies used this month, bot included (of ${d.free.limit.toLocaleString('en-IN')})`} value={d.free.used} /> : <Num label={`sent this month (limit ${d.settings.monthlyMax.toLocaleString('en-IN')})`} value={d.use.month} />}<Num label="people who said STOP" value={d.stopped} />
      </div>
      <section className="card p-5">
        <h2 className="font-semibold text-heading">Cost</h2>
        {[['free', 'Free only', 'Messages go only to people who wrote to us on WhatsApp in the last 24 hours. Meta charges nothing.'], ['paid', 'Paid', 'Messages go to everyone who agreed. Meta charges for each delivered one, and needs a payment method.']].map(([v, label, text]) => (
          <label key={v} className="mt-3 flex cursor-pointer items-start gap-3"><input type="radio" name="mode" className="mt-1 h-4 w-4 accent-[#6633EC]" checked={s.mode === v} onChange={() => setS({ ...s, mode: v })} /><span><span className="block font-semibold text-heading">{label}</span><span className="text-sm text-muted">{text}</span></span></label>
        ))}
        {s.mode === 'free' && <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-slate-100 pt-4"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#6633EC]" checked={s.receiptPaid} onChange={(e) => setS({ ...s, receiptPaid: e.target.checked })} /><span><span className="block font-semibold text-heading">Pay for receipts only</span><span className="text-sm text-muted">Buyers who have not written to us in the last 24 hours also get a message with a link to their receipt. Meta charges for each one. Needs the approved “receipt” message and a payment method.</span></span></label>}
        {s.mode === 'free' && <button className="btn-primary mt-4" disabled={busy} onClick={() => act(() => admin.put('/whatsapp/settings', s), 'Saved.')}>Save</button>}
      </section>
      <section className="card divide-y divide-slate-100">
        {Object.entries(KINDS).map(([k, [label, text]]) => (
          <label key={k} className="flex cursor-pointer items-center gap-4 px-5 py-4">
            <input type="checkbox" className="h-5 w-5 accent-[#6633EC]" checked={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.checked })} />
            <span className="min-w-0 flex-1"><span className="block font-semibold text-heading">{label}</span><span className="text-sm text-muted">{text}</span></span>
            <span className="text-right text-xs text-muted">30 days: {count(k, ['sent', 'delivered', 'read'])} sent, {count(k, ['read'])} read</span>
          </label>
        ))}
      </section>
      {s.mode === 'paid' && <section className="card p-5">
        <h2 className="font-semibold text-heading">Limits</h2>
        <p className="mt-1 text-sm text-muted">Every delivered message is charged by Meta. Sending stops by itself at these limits. One person gets at most 1 message a day and 4 a week, between 9 AM and 8 PM.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="text-sm">Weekly messages per person<select className="input-field mt-1" value={s.perWeek} onChange={(e) => setS({ ...s, perWeek: Number(e.target.value) })}><option value={2}>2 a week</option><option value={3}>3 a week</option></select></label>
          <label className="text-sm">Most messages in 24 hours<input type="number" min="0" className="input-field mt-1" value={s.dailyMax} onChange={(e) => setS({ ...s, dailyMax: Number(e.target.value) })} /></label>
          <label className="text-sm">Most messages in a month<input type="number" min="0" className="input-field mt-1" value={s.monthlyMax} onChange={(e) => setS({ ...s, monthlyMax: Number(e.target.value) })} /></label>
        </div>
        <button className="btn-primary mt-4" disabled={busy} onClick={() => act(() => admin.put('/whatsapp/settings', s), 'Saved.')}>Save</button>
      </section>}
    </div>
  );
}

// ---------------------------------------------------------------- Excel

function csvRows(text) {
  const rows = [];
  let row = [''];
  let quoted = false;
  const sep = text.split('\n', 1)[0].includes(';') ? ';' : text.split('\n', 1)[0].includes('\t') ? '\t' : ',';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') row[row.length - 1] += ch;
      else if (text[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) row.push('');
    else if (ch === '\n') { rows.push(row); row = ['']; } else if (ch !== '\r') row[row.length - 1] += ch;
  }
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
const PHONE = /phone|mobile|number|whats|contact|^no\.?$/i;
const NAME = /name|naam/i;
const looksPhone = (v) => /^(\+?91|0)?[6-9]\d{9}(\.0)?$/.test(String(v ?? '').replace(/[\s\-().]/g, ''));
// Finds the number and name columns from the headings, or from what the cells hold.
function toContacts(rows) {
  const all = rows.map((r, i) => ({ r, row: i + 1 })).filter(({ r }) => r.some((c) => String(c ?? '').trim()));
  if (!all.length) return [];
  const head = all[0].r.map((c) => String(c ?? ''));
  const hasHead = !head.some(looksPhone);
  const body = hasHead ? all.slice(1) : all;
  const width = Math.max(...all.map(({ r }) => r.length));
  const hits = Array.from({ length: width }, (_, c) => body.slice(0, 200).filter(({ r }) => looksPhone(r[c])).length);
  let phone = hits.indexOf(Math.max(...hits));
  if (!hits[phone]) phone = hasHead ? head.findIndex((h) => PHONE.test(h) && !NAME.test(h)) : -1;
  if (phone < 0) return [];
  let name = hasHead ? head.findIndex((h, c) => c !== phone && NAME.test(h)) : -1;
  if (name < 0 && !hasHead) name = Array.from({ length: width }, (_, c) => c).find((c) => c !== phone && /[a-z]/i.test(String(body[0].r[c] ?? ''))) ?? -1;
  return body.map(({ r, row }) => ({ row, phone: String(r[phone] ?? ''), name: name >= 0 ? String(r[name] ?? '') : '' }));
}
function sample() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeffName,Mobile\r\nRahul Sharma,9876543210\r\nPriya Patil,9123456780\r\n'], { type: 'text/csv' }));
  a.download = 'whatsapp-numbers-sample.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const FIRST_TEXT = 'Namaste {name}, HomiqueGuide se bol rahe hain.\n\nGhar dhoondhna ho ya apni property free mein list karni ho, dono yahan ho jata hai: https://homiqueguide.com\n\nAur message nahi chahiye to STOP likh dijiye.';
const PAGE = 50;
// Free: each chat opens in the staff member's own WhatsApp with the text filled in.
function ByHand({ list, consent, consentNote }) {
  const [text, setText] = useState(FIRST_TEXT);
  const [done, setDone] = useState({});
  const [show, setShow] = useState(PAGE);
  const [err, setErr] = useState('');
  const opened = (c) => done[c.phone] || c.openedAt;
  const ok = consent && consentNote.trim().length >= 5 && text.trim().length >= 10;
  const link = (c) => `https://wa.me/${c.phone.slice(1)}?text=${encodeURIComponent(text.replace(/\{name\}/g, c.name.trim().split(/\s+/)[0] || 'ji'))}`;
  const open = async (c) => {
    setErr('');
    setDone((x) => ({ ...x, [c.phone]: true }));
    try {
      await admin.post('/whatsapp/by-hand', { phone: c.phone, name: c.name, consent, consentNote });
    } catch (e) {
      setErr(`${c.phone}: ${e.message}`);
    }
  };
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-heading">3. Write the message and send</h2>
      <p className="mt-1 text-sm text-muted">Press Open: the chat opens in your WhatsApp with this message filled in, and you press send there. It is free. Send slowly, about 20 to 30 new people a day, or WhatsApp may block the number.</p>
      <label className="mt-3 block text-sm">Message<textarea className="input-field mt-1 min-h-[150px]" maxLength={900} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="mt-1 text-xs text-muted">{'{name}'} becomes the person's first name.</p>
      {err && <div className="mt-3"><ErrorText>{err}</ErrorText></div>}
      {!list.length ? <p className="mt-4 text-sm text-muted">Upload a file to see the numbers here.</p> : (
        <>
          <p className="mt-4 text-sm font-semibold text-heading" role="status">{list.filter(opened).length} of {list.length} opened{!ok && '. Tick the permission box and write where they agreed to start.'}</p>
          <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {list.slice(0, show).map((c) => (
              <li key={c.phone} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate"><span className="font-semibold text-heading">{c.name || 'No name'}</span> <span className="text-muted">{c.phone}</span></span>
                {opened(c) && <span className="inline-flex items-center gap-1 text-emerald-700"><Check className="h-4 w-4" /> Opened</span>}
                {ok ? <a className={`${opened(c) ? 'btn-secondary' : 'btn-primary'} inline-flex items-center gap-2`} href={link(c)} target="_blank" rel="noreferrer" onClick={() => open(c)}><MessageCircle className="h-4 w-4" /> {opened(c) ? 'Open again' : 'Open'}</a> : <button className="btn-secondary" disabled>Open</button>}
              </li>
            ))}
          </ul>
          {list.length > show && <button className="btn-secondary mt-3" onClick={() => setShow(show + PAGE)}>Show more</button>}
        </>
      )}
    </section>
  );
}

function Bulk({ d, reload, goTexts }) {
  const { act, busy, note } = useAct(reload);
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [check, setCheck] = useState(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', template: '', consent: false, consentNote: '' });
  const free = d.settings.mode === 'free';
  const ready = d.templates.filter((t) => t.campaign);
  const chosen = ready.find((t) => t.name === f.template);
  const read = async (picked) => {
    setErr('');
    setCheck(null);
    setFile(picked);
    if (!picked) return;
    try {
      let table;
      if (/\.xlsx$/i.test(picked.name)) table = await (await import('read-excel-file/browser')).readSheet(picked);
      else if (/\.csv$/i.test(picked.name)) table = csvRows((await picked.text()).replace(/^\ufeff/, ''));
      else throw new Error('Choose an Excel (.xlsx) or .csv file. For an old .xls file, open it in Excel and use Save As > .xlsx.');
      const list = toContacts(table);
      if (!list.length) throw new Error('No mobile numbers were found in this file. Keep one column for names and one for mobile numbers.');
      setRows(list);
      setCheck((await admin.post('/whatsapp/check', { rows: list })).data);
    } catch (e) {
      setErr(e.message || 'This file could not be read.');
    }
  };
  const send = async () => {
    const ok = await act(() => admin.post('/whatsapp/campaigns', { ...f, rows }), (r) => `${r.data.queued} messages are in line. Up to ${d.settings.dailyMax} go out in 24 hours, between 9 AM and 8 PM.`);
    if (ok) { setFile(null); setRows([]); setCheck(null); setF({ name: '', template: '', consent: false, consentNote: '' }); }
  };
  return (
    <div className="space-y-6">
      {note}
      <section className="card p-5">
        <h2 className="font-semibold text-heading">1. Upload your Excel file</h2>
        <p className="mt-1 text-sm text-muted">One column with names, one with mobile numbers. Up to 5,000 rows. <button type="button" className="inline-flex items-center gap-1 font-semibold text-primary" onClick={sample}><Download className="h-3.5 w-3.5" /> Download a sample</button></p>
        <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 sm:p-8 text-center hover:border-primary">
          {file ? <FileSpreadsheet className="h-8 w-8 text-emerald-600" /> : <Upload className="h-8 w-8 text-muted" />}
          <span className="text-sm font-semibold text-heading">{file ? file.name : 'Choose an Excel (.xlsx) or .csv file'}</span>
          <input type="file" accept=".xlsx,.csv" className="sr-only" onClick={(e) => { e.target.value = ''; }} onChange={(e) => read(e.target.files[0])} />
        </label>
        {err && <div className="mt-4"><ErrorText>{err}</ErrorText></div>}
        {check && (
          <div className="mt-4 text-sm" role="status">
            <p><strong className="text-emerald-700">{check.good} numbers are ready.</strong> {check.repeated > 0 && `${check.repeated} repeated. `}{check.stopped > 0 && `${check.stopped} said STOP earlier and are left out. `}{check.badCount > 0 && <span className="text-red-700">Not valid Indian mobile numbers: {check.badCount}.</span>}</p>
            {check.sample.length > 0 && <p className="mt-1 text-muted">First ones: {check.sample.map((c) => `${c.name || 'no name'} ${c.phone}`).join(', ')}</p>}
            {check.bad.length > 0 && <p className="mt-1 text-muted">Not valid: {check.bad.map((b) => `row ${b.row} (${b.phone || 'empty'})`).join(', ')}{check.badCount > check.bad.length ? '…' : ''}</p>}
          </div>
        )}
      </section>
      {!free && <section className="card p-5">
        <h2 className="font-semibold text-heading">2. Choose the message</h2>
        {!ready.length ? <p className="mt-2 text-sm text-muted">No message is approved by Meta yet. <button type="button" className="font-semibold text-primary" onClick={goTexts}>Open message texts</button></p> : (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-sm">Message<select className="input-field mt-1 capitalize" value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })}><option value="">Choose…</option>{ready.map((t) => <option key={t.name} value={t.name}>{nice(t.name)}</option>)}</select></label>
              <label className="block text-sm">Campaign name (only you see it)<input className="input-field mt-1" maxLength={80} placeholder="Pune buyers, January" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
              <button type="button" className="text-sm font-semibold text-primary" onClick={goTexts}>Write a new message</button>
            </div>
            {chosen && <Bubble>{chosen.body.replace('{{1}}', check?.sample[0]?.name.split(' ')[0] || 'Rahul')}</Bubble>}
          </div>
        )}
      </section>}
      <section className="card p-5">
        <h2 className="font-semibold text-heading">{free ? '2. Permission' : '3. Permission and send'}</h2>
        <p className="mt-1 text-sm text-muted">WhatsApp allows messages only to people who agreed to hear from HomiqueGuide. If people who did not agree block or report you, Meta can switch off this number, and the bot stops with it.</p>
        <label className="mt-3 flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#6633EC]" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> Everyone in this file agreed to get WhatsApp messages from HomiqueGuide.</label>
        <label className="mt-3 block text-sm">Where did they agree?<input className="input-field mt-1" maxLength={200} placeholder="Form at our Pune property expo, 12 December" value={f.consentNote} onChange={(e) => setF({ ...f, consentNote: e.target.value })} /></label>
        {!free && <button className="btn-primary mt-4 inline-flex items-center gap-2" disabled={busy || !check?.good || !f.template || f.name.trim().length < 3 || !f.consent || f.consentNote.trim().length < 5} onClick={send}><Send className="h-4 w-4" /> Send to {check?.good || 0} people</button>}
      </section>
      {free && <ByHand key={file?.name} list={check?.list || []} consent={f.consent} consentNote={f.consentNote} />}
    </div>
  );
}

// ---------------------------------------------------------------- texts

function Texts({ d, reload }) {
  const { act, busy, note } = useAct(reload);
  const none = { title: '', body: '', label: '', link: '' };
  const [f, setF] = useState(none);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const unsent = d.templates.filter((t) => t.status === 'NOT_SENT').length;
  const create = async () => {
    if (await act(() => admin.post('/whatsapp/templates', f), 'Sent to Meta for checking. It can be used once it is approved, often within minutes and at most about a day.')) setF(none);
  };
  return (
    <div className="space-y-6">
      {note}
      {unsent > 0 && <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900"><span className="flex-1">{unsent} messages were not sent to Meta for approval yet.</span><button className="btn-primary" disabled={busy} onClick={() => act(() => admin.post('/whatsapp/templates/setup'), (r) => { const bad = r.data.filter((x) => !x.ok); return bad.length ? `Meta did not take ${bad.length}: ${bad[0].error}` : 'All messages were sent to Meta.'; })}>Send to Meta</button></div>}
      <section className="card p-5">
        <h2 className="font-semibold text-heading">Write a new message</h2>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-sm">Short name<input className="input-field mt-1" maxLength={40} placeholder="new year offer" value={f.title} onChange={set('title')} /></label>
            <label className="block text-sm">Message<textarea className="input-field mt-1 min-h-[140px]" maxLength={900} placeholder={'Namaste {name}, naye saal mein naya ghar?\n\nPune mein nayi properties aa gayi hain. Aaj hi dekhiye.'} value={f.body} onChange={set('body')} /></label>
            <p className="text-xs text-muted">Write {'{name}'} where the person's name should come, not at the very start or end.</p>
            <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">Button text (optional)<input className="input-field mt-1" maxLength={25} placeholder="Ghar dekhiye" value={f.label} onChange={set('label')} /></label><label className="block text-sm">Button link<input className="input-field mt-1" placeholder="https://homiqueguide.com/properties" value={f.link} onChange={set('link')} /></label></div>
            <button className="btn-primary" disabled={busy || !f.title.trim() || f.body.trim().length < 20} onClick={create}>Send to Meta for approval</button>
          </div>
          <div>{f.body && <Bubble>{f.body.replace('{name}', 'Rahul')}{f.label && `\n\n[ ${f.label} ]`}{'\n[ Updates band karo ]'}</Bubble>}</div>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {d.templates.map((t) => (
          <section key={t.name} className="card p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2"><h3 className="flex-1 font-semibold capitalize text-heading">{nice(t.name)}</h3>{t.category && t.category !== 'MARKETING' && <Pill>{t.category.toLowerCase()}</Pill>}<Status s={t.status} /></div>
            {t.reason && <p className="mb-2 text-sm text-red-700">Reason: {t.reason.replace(/_/g, ' ').toLowerCase()}</p>}
            <Bubble>{t.body}</Bubble>
          </section>
        ))}
      </div>
    </div>
  );
}

function Sent({ d, reload }) {
  const { act, busy, note } = useAct(reload);
  return (
    <div className="space-y-6">
      {note}
      <section className="card divide-y divide-slate-100">
        <h2 className="px-5 py-4 font-semibold text-heading">Campaigns</h2>
        {!d.campaigns.length && <p className="px-5 py-4 text-sm text-muted">No campaign yet.</p>}
        {d.campaigns.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
            <div className="min-w-0 flex-1"><p className="font-semibold text-heading">{c.name}</p><p className="capitalize text-muted">{nice(c.template)}, {when(c.createdAt)}</p></div>
            {Object.entries(c.counts).map(([s, n]) => <span key={s} className="inline-flex items-center gap-1">{n} <Status s={s} /></span>)}
            {c.counts.queued > 0 && <button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.post(`/whatsapp/campaigns/${c.id}/stop`), 'The remaining messages were stopped.')}>Stop</button>}
          </div>
        ))}
      </section>
      {!d.recent.length ? <Empty>No message yet.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr>{['Time', 'Number', 'Message', 'Status'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{d.recent.map((r) => <tr key={r.id}><td className="whitespace-nowrap px-4 py-2.5">{when(r.sent_at || r.created_at)}</td><td className="px-4 py-2.5">{r.phone}</td><td className="px-4 py-2.5 capitalize">{nice(r.template)}</td><td className="px-4 py-2.5"><Status s={r.status} />{r.error && <span className="ml-2 text-xs text-muted">{r.error}</span>}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const TABS = [{ value: 'bulk', label: 'Send from Excel' }, { value: 'auto', label: 'Automatic messages' }, { value: 'texts', label: 'Message texts' }, { value: 'sent', label: 'Sent' }];
export default function WhatsApp() {
  const { data: d, error, reload } = useAdminLoad(() => admin.get('/whatsapp'));
  const { act, busy, note } = useAct(reload);
  const [tab, setTab] = useState('bulk');
  return (
    <div>
      <Topbar title="WhatsApp messages" subtitle="Messages HomiqueGuide sends first: automatic ones and bulk campaigns." />
      <div className="p-4 sm:p-8">
        {!d ? (error ? <ErrorText>{error}</ErrorText> : <Empty>Loading…</Empty>) : (
          <>
            {note}
            {d.settings.mode === 'free' && <p className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900"><strong>Free mode is on.</strong> No paid message is sent. Automatic messages go only to people who wrote to us in the last 24 hours.</p>}
            {d.settings.mode !== 'free' && !d.health.ready && (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900" role="alert">
                <p className="font-semibold">{d.ready ? 'WhatsApp does not let us send these messages yet. They wait in line until this is fixed:' : 'WhatsApp is not set up on this server.'}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">{d.health.problems.map((p) => <li key={p.code}>{HELP[p.code] || p.text}</li>)}</ul>
                {d.ready && <button className="btn-secondary mt-3 inline-flex items-center gap-2" disabled={busy} onClick={() => act(() => admin.post('/whatsapp/refresh'), 'Checked with WhatsApp just now.')}><RefreshCw className="h-4 w-4" /> Check again</button>}
              </div>
            )}
            <Tabs tabs={TABS} value={tab} onChange={setTab} />
            {tab === 'bulk' && <Bulk d={d} reload={reload} goTexts={() => setTab('texts')} />}
            {tab === 'auto' && <Automatic d={d} reload={reload} />}
            {tab === 'texts' && <Texts d={d} reload={reload} />}
            {tab === 'sent' && <Sent d={d} reload={reload} />}
          </>
        )}
      </div>
    </div>
  );
}
