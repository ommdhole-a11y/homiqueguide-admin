import { useState } from 'react';
import { History, KeyRound, Pencil, UserPlus } from 'lucide-react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { admin } from '../../lib/api';
import { useAdminLoad, Pill, Empty, ErrorText, when } from './shared';

const NEW = { name: '', title: '', email: '', contact: '', access: {}, mail: { read: [], reply: [] } };
const LEVELS = [['', 'No access'], ['view', 'View only'], ['edit', 'View and edit'], ['full', 'Edit and delete']];
const SHORT = { view: 'view', edit: 'edit', full: 'edit, delete' };
// One click fills the usual sections for a job; each can still be changed.
const JOBS = {
  'Content writer': { access: { blog: 'edit', news: 'edit', faqs: 'edit' }, boxes: ['content'] },
  'Property manager': { access: { properties: 'edit', moderation: 'edit', rera: 'edit', builders: 'edit' }, boxes: [] },
  'Sales team': { access: { dashboard: 'view', leads: 'edit', packages: 'edit', prices: 'view' }, boxes: ['sales'] },
  'Customer support': { access: { leads: 'view', members: 'view', reports: 'edit' }, boxes: ['support', 'help'] },
};
const FieldError = ({ id, children }) => (children ? <p id={id} className="mt-1 text-xs font-medium text-red-600">{children}</p> : null);

export default function Employees() {
  const { data, error, reload } = useAdminLoad(() => admin.get('/staff'));
  const [form, setForm] = useState(null);
  const [history, setHistory] = useState(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  const act = async (id, fn, done) => {
    setBusy(id); setNote(''); setProblem('');
    try { await fn(); setNote(done); reload(); } catch (e) { setProblem(e.message); } finally { setBusy(''); }
  };
  const label = (k) => data.sections.find((s) => s.key === k)?.label || k;
  const boxName = (k) => data.boxes.find((b) => b.key === k)?.address || k;
  return (
    <div><Topbar title="Employees" subtitle="Give each person their own login, with only the sections they need." />
      <div className="max-w-6xl space-y-5 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-body">{data ? `${data.people.length} ${data.people.length === 1 ? 'employee' : 'employees'}` : ''}</p>
          <button type="button" className="btn-primary" disabled={!data} onClick={() => setForm(NEW)}><UserPlus className="h-4 w-4" /> Add employee</button>
        </div>
        <ErrorText>{error || problem}</ErrorText>
        {note && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{note}</p>}
        {!data ? !error && <p className="text-sm text-muted">Loading…</p> : !data.people.length ? <Empty>No employees yet. Add the first one to share the work without sharing your own password.</Empty> : (
          <div className="grid gap-4 xl:grid-cols-2">{data.people.map((p) => (
            <article key={p.id} className="card flex flex-col gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-light font-bold text-primary">{p.name[0].toUpperCase()}</span>
                <div className="min-w-0 flex-1"><h2 className="font-semibold text-heading">{p.name}</h2><p className="text-sm text-body">{p.code}{p.title && ` · ${p.title}`}</p><p className="break-all text-sm text-muted">{p.email}{p.contact && ` · ${p.contact}`}</p></div>
                {!p.active ? <Pill tone="red">Login off</Pill> : p.ready ? <Pill tone="green">Active</Pill> : <Pill tone="amber">Password not set</Pill>}
              </div>
              <ul className="flex flex-1 flex-wrap content-start gap-1.5 text-xs">
                {Object.entries(p.access).map(([k, l]) => <li key={k} className="rounded-md bg-slate-100 px-2 py-1 text-body"><b className="font-semibold text-heading">{label(k)}</b> {SHORT[l]}</li>)}
                {p.mail.read.map((k) => <li key={k} className="rounded-md bg-primary-light px-2 py-1 text-body"><b className="font-semibold text-heading">{boxName(k)}</b> {p.mail.reply.includes(k) ? 'reply' : 'read'}</li>)}
              </ul>
              <p className="text-xs text-muted">{p.lastLogin ? `Last sign-in ${when(p.lastLogin)}` : 'Has not signed in yet'}</p>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button type="button" className="btn-secondary py-2" onClick={() => setForm(p)}><Pencil className="h-4 w-4" /> Change access</button>
                <button type="button" className="btn-secondary py-2" onClick={() => setHistory(p)}><History className="h-4 w-4" /> Activity</button>
                {p.active && <button type="button" className="btn-secondary py-2" disabled={busy === p.id} onClick={() => act(p.id, () => admin.post(`/staff/${p.id}/invite`), `A password link was sent to ${p.email}.`)}><KeyRound className="h-4 w-4" /> Send password link</button>}
                <button type="button" className={`${p.active ? 'btn-danger' : 'btn-secondary'} py-2`} disabled={busy === p.id} onClick={() => act(p.id, () => admin.post(`/staff/${p.id}/active`, { active: !p.active }), p.active ? `${p.name} is signed out and cannot sign in.` : `${p.name} can sign in again.`)}>{p.active ? 'Turn login off' : 'Turn login on'}</button>
              </div>
            </article>
          ))}</div>
        )}
      </div>
      {form && <EmployeeForm start={form} data={data} onClose={() => setForm(null)} onSaved={(text) => { setForm(null); setProblem(''); setNote(text); reload(); }} />}
      {history && <Activity person={history} onClose={() => setHistory(null)} />}
    </div>
  );
}

function EmployeeForm({ start, data, onClose, onSaved }) {
  const isNew = !start.id;
  const [f, setF] = useState(start);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const level = (k, v) => { const access = { ...f.access }; if (v) access[k] = v; else delete access[k]; setF({ ...f, access }); };
  const box = (k, v) => setF({ ...f, mail: { read: v ? [...new Set([...f.mail.read, k])] : f.mail.read.filter((x) => x !== k), reply: v === 2 ? [...new Set([...f.mail.reply, k])] : f.mail.reply.filter((x) => x !== k) } });
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try {
      const r = isNew ? await admin.post('/staff', f) : await admin.put(`/staff/${f.id}`, f);
      onSaved(!isNew ? `Access of ${f.name} was saved.` : r.data.invite.sent ? `${f.name} was added with ID ${r.data.code}. A link to choose a password is on its way to ${f.email}.` : `${f.name} was added with ID ${r.data.code}, but the email could not be sent. Use “Send password link”.`);
    } catch (x) { setErrors({ ...x.fields, form: x.message }); setBusy(false); }
  };
  const text = (k, name, props = {}) => <div><label htmlFor={`em-${k}`} className="label-field">{name}</label><input id={`em-${k}`} className="input-field" value={f[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `em-${k}-e` : undefined} {...props} /><FieldError id={`em-${k}-e`}>{errors[k]}</FieldError></div>;
  return (
    <Modal isOpen onClose={onClose} title={isNew ? 'Add employee' : `${start.name}, ${start.code}`} size="xl">
      <form onSubmit={save} noValidate className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {text('name', 'Name', { autoComplete: 'off' })}
          {text('title', 'Job (optional)', { placeholder: 'Content writer' })}
          {text('email', 'Email for login', { type: 'email', autoComplete: 'off', disabled: !isNew })}
          {text('contact', 'Phone (optional)', { type: 'tel', autoComplete: 'off' })}
        </div>
        {isNew && <div><p className="label-field">Start from a job</p><div className="flex flex-wrap gap-2">{Object.entries(JOBS).map(([name, j]) => <button key={name} type="button" className="rounded-full border border-slate-200 px-3.5 py-1.5 text-sm font-medium text-body hover:border-primary hover:text-primary" onClick={() => setF({ ...f, title: f.title && !JOBS[f.title] ? f.title : name, access: { ...j.access }, mail: { read: [...j.boxes], reply: [...j.boxes] } })}>{name}</button>)}</div></div>}
        <FieldError>{errors.access}</FieldError>
        {[...new Set(data.sections.map((s) => s.group))].map((g) => (
          <fieldset key={g}><legend className="text-sm font-semibold text-heading">{g}</legend>
            <div className="mt-2 grid gap-2 md:grid-cols-2">{data.sections.filter((s) => s.group === g).map((s) => <Row key={s.key} name={s.label} on={Boolean(f.access[s.key])}><select aria-label={`Access to ${s.label}`} className="input-field w-40 py-1.5 text-sm" value={f.access[s.key] || ''} onChange={(e) => level(s.key, e.target.value)}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>)}</div>
          </fieldset>
        ))}
        <fieldset><legend className="text-sm font-semibold text-heading">Company mail</legend>
          <div className="mt-2 grid gap-2 md:grid-cols-2">{data.boxes.map((b) => <Row key={b.key} name={b.address} on={f.mail.read.includes(b.key)}><select aria-label={`Access to ${b.address}`} className="input-field w-40 py-1.5 text-sm" value={f.mail.reply.includes(b.key) ? 2 : f.mail.read.includes(b.key) ? 1 : 0} onChange={(e) => box(b.key, Number(e.target.value))}><option value={0}>No access</option><option value={1}>Read only</option><option value={2}>Read and reply</option></select></Row>)}</div>
        </fieldset>
        <p className="text-sm text-muted">Employees, the audit log, and switching sales on or off always stay with you.</p>
        <ErrorText>{errors.form}</ErrorText>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add and send login link' : 'Save access'}</button></div>
      </form>
    </Modal>
  );
}
const Row = ({ name, on, children }) => <div className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm ${on ? 'border-primary bg-primary-light/50' : 'border-slate-200'}`}><span className="min-w-0 flex-1 font-medium text-heading [overflow-wrap:anywhere]">{name}</span>{children}</div>;

const LOGIN = { 'admin.login': 'Signed in', 'admin.password_changed': 'Changed the password', 'employee.password_set': 'Chose a password' };
function Activity({ person, onClose }) {
  const { data, error } = useAdminLoad(() => admin.get(`/staff/${person.id}/activity`), [person.id]);
  return (
    <Modal isOpen onClose={onClose} title={`What ${person.name} did`}>
      <ErrorText>{error}</ErrorText>
      {!data ? !error && <p className="text-sm text-muted">Loading…</p> : !data.length ? <Empty>Nothing yet.</Empty> : <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto text-sm">{data.map((a, i) => <li key={i} className="flex justify-between gap-4 py-2.5"><span className="text-heading">{LOGIN[a.action] || `${a.section}: ${a.did}`}</span><time className="shrink-0 text-muted">{when(a.at)}</time></li>)}</ul>}
    </Modal>
  );
}
