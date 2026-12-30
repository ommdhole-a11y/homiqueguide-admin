import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCheck, Download, Inbox, Loader2, MailOpen, Paperclip, PenLine, RefreshCw, Reply, Search, Send, Undo2 } from 'lucide-react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { admin, downloadFile } from '../../lib/api';
import { useAdminLoad, Tabs, Pill, Empty, ErrorText, when } from './shared';

const VIEWS = [['inbox', 'Inbox'], ['unread', 'Unread'], ['done', 'Done'], ['sent', 'Sent']];
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
const FieldError = ({ children }) => (children ? <p className="mt-1 text-xs font-medium text-red-600">{children}</p> : null);

// The mail's own formatting, in a frame that can run nothing and load nothing.
function MailFrame({ html }) {
  const ref = useRef(null);
  const [h, setH] = useState(200);
  const doc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><base target="_blank"><style>body{font:14px/1.6 system-ui,sans-serif;color:#334155;margin:0;overflow-wrap:anywhere}table{max-width:100%}a{color:#6633EC}</style>${html}`;
  return <iframe ref={ref} title="Mail text" srcDoc={doc} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" onLoad={() => setH(Math.min(6000, (ref.current?.contentDocument?.documentElement?.scrollHeight || 200) + 8))} style={{ height: h }} className="w-full border-0" />;
}

function OneMail({ m, open, onToggle, onError }) {
  const [plain, setPlain] = useState(!m.html);
  const [busy, setBusy] = useState(null);
  const get = async (f) => {
    setBusy(f.index);
    try { await downloadFile(`/admin/mail/m/${m.id}/files/${f.index}`, f.name); } catch (e) { onError(e.message); }
    setBusy(null);
  };
  return (
    <article className={`rounded-xl border ${m.direction === 'out' ? 'border-primary/20 bg-primary-light/40' : 'border-slate-200 bg-white'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-left">
        <b className="text-sm text-heading">{m.direction === 'out' ? `${m.fromName} (us)` : m.fromName || m.fromEmail}</b>
        <time className="ml-auto text-xs text-muted">{when(m.at)}</time>
        <span className="w-full text-xs text-muted [overflow-wrap:anywhere]">{m.fromEmail} to {m.to || 'unknown'}</span>
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 py-4">
          {plain ? <p className="whitespace-pre-wrap text-sm leading-6 text-body [overflow-wrap:anywhere]">{m.text || 'This mail has no text.'}</p> : <MailFrame html={m.html} />}
          {m.html && <p className="mt-3 text-xs text-muted">{m.hiddenImages > 0 && `${m.hiddenImages} outside picture${m.hiddenImages > 1 ? 's' : ''} hidden for safety. `}<button type="button" className="font-semibold text-primary" onClick={() => setPlain(!plain)}>{plain ? 'Show formatting' : 'Show plain text'}</button></p>}
          {m.attachments.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{m.attachments.map((f) => <button key={f.index} type="button" disabled={busy !== null} onClick={() => get(f)} className="btn-secondary py-2 text-xs">{busy === f.index ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}<span className="max-w-[200px] truncate">{f.name}</span><span className="text-muted">{size(f.size)}</span></button>)}</div>}
        </div>
      )}
    </article>
  );
}

function Reader({ id, boxes, onBack, onChanged }) {
  const { data: m, error, reload } = useAdminLoad(() => admin.get(`/mail/m/${id}`), [id]);
  const [open, setOpen] = useState({});
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { setOpen({}); setText(''); setErr(''); setNote(''); }, [id]);
  const loaded = Boolean(m);
  useEffect(() => { if (loaded) onChanged(); }, [id, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = async (body, back) => {
    setErr('');
    try { await admin.patch(`/mail/m/${id}`, body); onChanged(); if (back) onBack(); else reload(); } catch (e) { setErr(e.message); }
  };
  const send = async () => {
    setBusy(true); setErr(''); setNote('');
    try {
      const r = await admin.post('/mail/send', { replyTo: id, text });
      setText(''); setNote(`Sent from ${r.data.sentAs}.`); reload(); onChanged();
    } catch (e) { setErr(e.fields?.text || e.message); }
    setBusy(false);
  };
  if (error) return <div className="p-6"><ErrorText>{error}</ErrorText><button className="btn-secondary" onClick={onBack}>Back</button></div>;
  if (!m || m.id !== id) return <p className="p-8 text-sm text-muted">Loading…</p>;
  const last = m.thread[m.thread.length - 1]?.id;
  const box = boxes.find((b) => b.key === m.box);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-3">
        <button type="button" className="btn-secondary px-3 py-2 xl:hidden" onClick={onBack} aria-label="Back to the list"><ArrowLeft className="h-4 w-4" /></button>
        <h2 className="min-w-0 flex-1 text-base font-semibold text-heading [overflow-wrap:anywhere]">{m.subject || '(no subject)'}</h2>
        {m.direction === 'in' && <>
          <button type="button" className="btn-secondary py-2" onClick={() => change({ done: !m.done }, !m.done)}>{m.done ? <Undo2 className="h-4 w-4" /> : <CheckCheck className="h-4 w-4" />} {m.done ? 'Back to inbox' : 'Done'}</button>
          <button type="button" className="btn-secondary px-3 py-2" title="Mark as unread" aria-label="Mark as unread" onClick={() => change({ read: false }, true)}><MailOpen className="h-4 w-4" /></button>
          {boxes.length > 1 && <select aria-label="Move to another address" className="input-field w-auto py-2" value={m.box} onChange={(e) => change({ box: e.target.value })}>{boxes.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</select>}
        </>}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        <ErrorText>{err}</ErrorText>
        {m.thread.map((x) => <OneMail key={x.id} m={x} open={open[x.id] ?? (x.id === last || x.id === id)} onToggle={() => setOpen((o) => ({ ...o, [x.id]: !(o[x.id] ?? (x.id === last || x.id === id)) }))} onError={setErr} />)}
        {note && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{note}</p>}
        {m.canReply ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <label htmlFor="mail-reply" className="label-field flex items-center gap-2"><Reply className="h-4 w-4" /> Reply from {box?.address}</label>
            <textarea id="mail-reply" rows={6} className="input-field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer" />
            <button type="button" className="btn-primary mt-3" disabled={busy || text.trim().length < 2} onClick={send}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {busy ? 'Sending…' : 'Send reply'}</button>
          </div>
        ) : <p className="text-sm text-muted">You can read this address. Ask the admin if you also need to answer from it.</p>}
      </div>
    </div>
  );
}

function Compose({ boxes, onClose, onSent }) {
  const from = boxes.filter((b) => b.canReply);
  const [f, setF] = useState({ box: from[0]?.key, to: '', subject: '', text: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { onSent((await admin.post('/mail/send', f)).data); } catch (x) { setErrors({ ...x.fields, form: Object.keys(x.fields || {}).length ? '' : x.message }); setBusy(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title="New mail">
      <form onSubmit={send} noValidate className="space-y-4">
        <ErrorText>{errors.form}</ErrorText>
        <div><label htmlFor="nm-box" className="label-field">From</label><select id="nm-box" className="input-field" value={f.box} onChange={set('box')}>{from.map((b) => <option key={b.key} value={b.key}>{b.address}</option>)}</select></div>
        <div><label htmlFor="nm-to" className="label-field">To</label><input id="nm-to" type="email" autoComplete="off" className="input-field" value={f.to} onChange={set('to')} /><FieldError>{errors.to}</FieldError></div>
        <div><label htmlFor="nm-sub" className="label-field">Subject</label><input id="nm-sub" className="input-field" maxLength={200} value={f.subject} onChange={set('subject')} /><FieldError>{errors.subject}</FieldError></div>
        <div><label htmlFor="nm-text" className="label-field">Message</label><textarea id="nm-text" rows={9} className="input-field" value={f.text} onChange={set('text')} /><FieldError>{errors.text}</FieldError></div>
        <button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {busy ? 'Sending…' : 'Send mail'}</button>
      </form>
    </Modal>
  );
}

function MailBrowser() {
  const [box, setBox] = useState('');
  const [view, setView] = useState('inbox');
  const [q, setQ] = useState('');
  const [find, setFind] = useState('');
  const [page, setPage] = useState(1);
  const [id, setId] = useState(null);
  const [compose, setCompose] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, error, reload } = useAdminLoad(() => admin.get('/mail', { box, view, q: find, page }), [box, view, find, page]);
  useEffect(() => { const t = setTimeout(() => { setFind(q.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  useEffect(() => { const t = setInterval(reload, 60_000); return () => clearInterval(t); }, [reload]);
  const go = (fn) => { fn(); setPage(1); setId(null); setNote(''); };
  const boxes = data?.boxes || [];
  const unread = useMemo(() => boxes.reduce((n, b) => n + b.unread, 0), [boxes]);
  const check = async () => {
    setBusy(true); setNote('');
    try { const r = await admin.post('/mail/check'); setNote(r.data.added ? `${r.data.added} new.` : 'No new mail.'); } catch (e) { setNote(e.message); }
    setBusy(false); reload();
  };
  const BoxButton = ({ k, label, about, n }) => (
    <button type="button" onClick={() => go(() => setBox(k))} aria-current={box === k} title={about} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${box === k ? 'bg-primary-light text-primary' : 'text-body hover:bg-slate-50'}`}>
      <span className="flex-1">{label}</span>{n > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{n}</span>}
    </button>
  );
  if (error && !data) return <ErrorText>{error}</ErrorText>;
  return (
    <>
      {data && !data.sync.ready && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">This server is not connected to the mailbox, so new mail does not arrive here.</p>}
      {data?.sync.error && <ErrorText>{data.sync.error} Mail shown here is up to {when(data.sync.at) || 'the last check'}.</ErrorText>}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input type="search" aria-label="Search mail" className="input-field pl-9" placeholder="Search name, email or words" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <span role="status" className="text-sm text-muted">{note || (data?.sync.at ? `Checked ${when(data.sync.at)}` : '')}</span>
        <button type="button" className="btn-secondary" disabled={busy || !data?.sync.ready} onClick={check}><RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} /> Check now</button>
        {boxes.some((b) => b.canReply) && <button type="button" className="btn-primary" onClick={() => setCompose(true)}><PenLine className="h-4 w-4" /> New mail</button>}
      </div>
      <div className="card grid min-h-[560px] overflow-hidden lg:grid-cols-[190px_minmax(0,1fr)] xl:h-[calc(100vh-230px)] xl:grid-cols-[190px_360px_minmax(0,1fr)]">
        <nav aria-label="Addresses" className="flex gap-1 overflow-x-auto border-b border-slate-200 p-3 lg:flex-col lg:border-b-0 lg:border-r">
          <BoxButton k="" label="All mail" n={unread} />
          {boxes.map((b) => <BoxButton key={b.key} k={b.key} label={b.label} about={`${b.address}: ${b.about}`} n={b.unread} />)}
        </nav>
        <section aria-label="Mail list" className={`${id ? 'hidden xl:flex' : 'flex'} min-h-0 flex-col border-slate-200 xl:border-r`}>
          <div className="flex gap-1 border-b border-slate-200 p-2">{VIEWS.map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => go(() => setView(v))} className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${view === v ? 'bg-primary text-white' : 'text-muted hover:bg-slate-50'}`}>{l}</button>)}</div>
          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {data?.items.map((m) => {
              const fresh = m.direction === 'in' && !m.read;
              return (
                <li key={m.id}><button type="button" onClick={() => { setNote(''); setId(m.id); }} aria-current={id === m.id} className={`block w-full px-4 py-3 text-left ${id === m.id ? 'bg-primary-light' : 'hover:bg-slate-50'}`}>
                  <span className="flex items-center gap-2">{fresh && <span className="h-2 w-2 shrink-0 rounded-full bg-primary"><span className="sr-only">Unread</span></span>}<span className={`min-w-0 flex-1 truncate text-sm text-heading ${fresh ? 'font-bold' : 'font-medium'}`}>{m.direction === 'out' ? `To ${m.to}` : m.fromName || m.fromEmail}</span>{m.files > 0 && <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted" aria-label="Has files" />}<time className="shrink-0 text-[11px] text-muted">{new Date(m.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</time></span>
                  <span className={`mt-0.5 block truncate text-sm ${fresh ? 'font-semibold text-heading' : 'text-body'}`}>{m.subject || '(no subject)'}</span>
                  <span className="mt-0.5 flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-xs text-muted">{m.preview}</span>{!box && <Pill tone="purple">{m.box}</Pill>}</span>
                </button></li>
              );
            })}
            {data && !data.items.length && <li className="flex flex-col items-center gap-3 px-6 py-16 text-center text-sm text-muted"><Inbox className="h-8 w-8" />{find ? 'Nothing matches your search.' : view === 'unread' ? 'Everything is read.' : 'No mail here yet.'}</li>}
          </ul>
          {data?.total > 30 && <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2 text-xs text-muted"><button className="btn-secondary px-3 py-1.5 text-xs" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button>{(page - 1) * 30 + 1} to {Math.min(page * 30, data.total)} of {data.total}<button className="btn-secondary px-3 py-1.5 text-xs" disabled={page * 30 >= data.total} onClick={() => setPage(page + 1)}>Older</button></div>}
        </section>
        <section aria-label="Mail" className={`${id ? 'block' : 'hidden xl:block'} min-h-0 bg-slate-50`}>
          {id ? <Reader id={id} boxes={boxes} onBack={() => setId(null)} onChanged={() => { reload(); window.dispatchEvent(new Event('hq-counts')); }} /> : <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-sm text-muted"><MailOpen className="h-10 w-10 text-slate-300" />Choose a mail to read it.</div>}
        </section>
      </div>
      {compose && <Compose boxes={boxes} onClose={() => setCompose(false)} onSent={(r) => { setCompose(false); setView('sent'); setId(null); reload(); setNote(`Sent from ${r.sentAs}.`); }} />}
    </>
  );
}

// ------------------------------------------------ people

function BoxPicker({ boxes, value, onChange }) {
  const set = (k, level) => onChange({ read: level ? [...new Set([...value.read, k])] : value.read.filter((x) => x !== k), reply: level === 2 ? [...new Set([...value.reply, k])] : value.reply.filter((x) => x !== k) });
  return <div className="grid gap-2 sm:grid-cols-2">{boxes.map((b) => (
    <label key={b.key} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"><span className="min-w-0 flex-1 truncate font-medium text-heading">{b.address}</span>
      <select aria-label={`Access to ${b.address}`} className="input-field w-auto py-1.5 text-xs" value={value.reply.includes(b.key) ? 2 : value.read.includes(b.key) ? 1 : 0} onChange={(e) => set(b.key, Number(e.target.value))}><option value={0}>No access</option><option value={1}>Read only</option><option value={2}>Read and reply</option></select></label>
  ))}</div>;
}
const NONE = { name: '', email: '', read: [], reply: [] };
function People() {
  const { data, error, reload } = useAdminLoad(() => admin.get('/mail/staff'));
  const [f, setF] = useState(NONE);
  const [edit, setEdit] = useState({});
  const [errors, setErrors] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (fn, done) => {
    setBusy(true); setErrors({}); setNote('');
    try { const r = await fn(); setNote(typeof done === 'function' ? done(r) : done); reload(); return true; } catch (e) { setErrors({ ...e.fields, form: e.message }); return false; } finally { setBusy(false); }
  };
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <p className="text-sm text-muted">Loading…</p>;
  return (
    <div className="max-w-4xl space-y-6">
      <ErrorText>{errors.form}</ErrorText>
      {note && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{note}</p>}
      <form className="card space-y-4 p-6" noValidate onSubmit={async (e) => { e.preventDefault(); if (await act(() => admin.post('/mail/staff', f), (r) => (r.data.invite.sent ? `${f.name} was added. A link to choose a password is on its way to ${f.email}.` : `${f.name} was added, but the email could not be sent. Use “Send link again”.`))) setF(NONE); }}>
        <div><h2 className="font-semibold text-heading">Give someone mail access</h2><p className="mt-1 text-sm text-muted">They sign in to this panel and see only Mails, with the addresses you choose. You, the admin, always see all of them.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="ps-name" className="label-field">Name</label><input id="ps-name" className="input-field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><FieldError>{errors.name}</FieldError></div>
          <div><label htmlFor="ps-email" className="label-field">Their email</label><input id="ps-email" type="email" autoComplete="off" className="input-field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /><FieldError>{errors.email}</FieldError></div>
        </div>
        <BoxPicker boxes={data.boxes} value={f} onChange={(v) => setF({ ...f, ...v })} /><FieldError>{errors.read}</FieldError>
        <button className="btn-primary" disabled={busy}>Add and send link</button>
      </form>
      {!data.people.length ? <Empty>Nobody else has mail access.</Empty> : data.people.map((p) => {
        const v = edit[p.id] || { read: p.read, reply: p.reply };
        return (
          <article key={p.id} className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1"><h3 className="font-semibold text-heading">{p.name}</h3><p className="break-all text-sm text-muted">{p.email}{p.lastLogin ? ` · last sign-in ${when(p.lastLogin)}` : ''}</p></div>{!p.active ? <Pill tone="red">Access off</Pill> : p.ready ? <Pill tone="green">Active</Pill> : <Pill tone="amber">Password not set</Pill>}</div>
            <BoxPicker boxes={data.boxes} value={v} onChange={(x) => setEdit({ ...edit, [p.id]: x })} />
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={busy || !edit[p.id]} onClick={async () => { if (await act(() => admin.put(`/mail/staff/${p.id}`, v), 'Access saved.')) setEdit({ ...edit, [p.id]: undefined }); }}>Save access</button>
              {p.active && <button className="btn-secondary" disabled={busy} onClick={() => act(() => admin.post(`/mail/staff/${p.id}/invite`), `A new password link was sent to ${p.email}.`)}>{p.ready ? 'Send password link' : 'Send link again'}</button>}
              <button className={p.active ? 'btn-danger' : 'btn-secondary'} disabled={busy} onClick={() => act(() => admin.put(`/mail/staff/${p.id}`, { active: !p.active }), p.active ? 'Access is off. They are signed out now.' : 'Access is on again.')}>{p.active ? 'Turn access off' : 'Turn access on'}</button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ------------------------------------------------ mails the site sent

const STATUS = { sent: ['Sent', 'green'], failed: ['Failed', 'red'], skipped: ['Not sent', 'amber'], test: ['Test', 'gray'] };
function SentLog() {
  const [q, setQ] = useState('');
  const { data, error } = useAdminLoad(() => admin.get('/mail/log', { q }), [q]);
  return (
    <div>
      <p className="mb-4 text-sm text-body">Mails the website sends by itself: codes, welcome mails, alerts and receipts. Only the address and subject are kept, for 90 days.</p>
      <ErrorText>{error}</ErrorText>
      <div className="mb-4 flex flex-wrap items-center gap-3"><input type="search" aria-label="Search sent mails" placeholder="Search email or subject" className="input-field w-72" value={q} onChange={(e) => setQ(e.target.value)} />{data?.week.map((w) => <Pill key={w.status} tone={STATUS[w.status]?.[1]}>{STATUS[w.status]?.[0] || w.status}: {w.n} in 7 days</Pill>)}</div>
      {!data ? <p className="text-sm text-muted">Loading…</p> : !data.items.length ? <Empty>{q ? 'Nothing matches.' : 'No mail was sent since this list was added.'}</Empty> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-slate-200 text-xs uppercase text-muted"><tr>{['When', 'To', 'Subject', 'Status'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{data.items.map((m) => <tr key={m.id}><td className="whitespace-nowrap px-5 py-3 text-muted">{when(m.created_at)}</td><td className="break-all px-5 py-3 text-heading">{m.to_email}</td><td className="px-5 py-3 text-body">{m.subject}{m.error && <span className="block text-xs text-red-600">{m.error}</span>}</td><td className="px-5 py-3"><Pill tone={STATUS[m.status]?.[1]}>{STATUS[m.status]?.[0] || m.status}</Pill></td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}

export default function Mails() {
  const { user } = useAuth();
  const [tab, setTab] = useState('mail');
  const staff = user?.role === 'mail_staff';
  return (
    <div><Topbar title="Mails" subtitle="Company mail, who can read it, and what the website sent." /><div className="p-4 sm:p-6">
      {!staff && <Tabs tabs={[{ value: 'mail', label: 'Mail' }, { value: 'people', label: 'People and access' }, { value: 'log', label: 'Sent by the website' }]} value={tab} onChange={setTab} />}
      {tab === 'people' && !staff ? <People /> : tab === 'log' && !staff ? <SentLog /> : <MailBrowser />}
    </div></div>
  );
}
