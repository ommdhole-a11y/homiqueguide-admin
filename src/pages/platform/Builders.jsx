import { useEffect, useRef, useState } from 'react';
import Topbar from '../../components/Topbar';
import Modal from '../../components/Modal';
import { API_BASE, admin, api, assetUrl, thumbUrl } from '../../lib/api';
import { Empty, ErrorText, Pill, useAdminLoad } from './shared';

const SITE = 'https://homiqueguide.com/builders/';
const BLANK = { name: '', slug: '', logoUrl: '', coverUrl: '', tagline: '', about: '', phone: '', whatsapp: '', email: '', website: '', address: '', city: '', hours: '', since: '', delivered: '', reraNumber: '', highlights: [], matchNames: [], userEmail: '', agreed: false, agreedNote: '', active: false };
const slugOf = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

// Builder pages: /builders/<address> with the builder's name, logo and number.
export default function Builders() {
  const { data, error, loading, reload } = useAdminLoad(() => admin.get('/builders'));
  const [edit, setEdit] = useState(null);
  const [card, setCard] = useState(null);
  const typed = useRef(false);
  const open = (b) => { typed.current = false; setEdit(b); };
  const close = () => { if (!typed.current || window.confirm('Close without saving your changes?')) setEdit(null); };
  return (
    <div>
      <Topbar title="Builder pages" subtitle="A page for each builder with their name, logo, phone number and projects." />
      <div className="p-4 sm:p-8">
        <ErrorText>{error}</ErrorText>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={() => open(BLANK)}>New builder page</button>
          <p className="text-sm text-muted">Live projects join a page by themselves when their builder name matches.</p>
        </div>
        {!data ? <Empty>{loading ? 'Loading…' : 'Nothing to show.'}</Empty> : (
          <>
            {data.builders.length === 0 ? <Empty>No builder page yet. Pick a name below or make a new one.</Empty> : (
              <ul className="card divide-y divide-slate-100">{data.builders.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-4 px-5 py-4 text-sm">
                  <span className="flex h-12 w-20 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-1">{b.logoUrl ? <img src={thumbUrl(b.logoUrl)} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-muted">No logo</span>}</span>
                  <span className="min-w-0 flex-1"><b className="block text-heading">{b.name}</b><span className="text-muted">{b.projects} live {b.projects === 1 ? 'project' : 'projects'}, {b.enquiries} {b.enquiries === 1 ? 'enquiry' : 'enquiries'}</span></span>
                  <Pill tone={b.active ? 'green' : 'gray'}>{b.active ? 'live' : 'hidden'}</Pill>
                  {b.active && <button className="btn-secondary" onClick={() => setCard(b)}>QR card</button>}
                  {b.active && <a className="btn-secondary" href={`${SITE}${b.slug}`} target="_blank" rel="noreferrer">Open page</a>}
                  <button className="btn-secondary" onClick={() => open(b)}>Edit</button>
                </li>
              ))}</ul>
            )}
            {data.suggestions.length > 0 && (
              <section className="mt-8">
                <h2 className="font-semibold text-heading">Builders with live projects and no page ({data.suggestions.length})</h2>
                <p className="mb-3 mt-1 text-sm text-muted">Ask the builder first. Their name and logo need their permission.</p>
                <ul className="flex flex-wrap gap-2">{data.suggestions.map((s) => <li key={s.name}><button className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:border-primary" onClick={() => open({ ...BLANK, name: s.name, slug: slugOf(s.name), city: s.city || '' })}><b className="text-heading">{s.name}</b> <span className="text-muted">{s.projects}</span></button></li>)}</ul>
              </section>
            )}
          </>
        )}
      </div>
      <Modal isOpen={Boolean(card)} onClose={() => setCard(null)} title={`QR card: ${card?.name || ''}`} size="md">{card && <QrCard b={card} />}</Modal>
      <Modal isOpen={Boolean(edit)} onClose={close} title={edit?.name || 'New builder page'} size="xl">{edit && <BuilderForm key={edit.id || edit.slug} builder={edit} onType={() => { typed.current = true; }} onDone={() => { setEdit(null); reload(); }} />}</Modal>
    </div>
  );
}

// Send the image on WhatsApp, or print the PDF. Scanning opens the builder's page.
function QrCard({ b }) {
  const file = (kind, get) => `${API_BASE}/public/india/builders/${b.slug}/qr.${kind}?${get ? 'download=1&' : ''}v=${encodeURIComponent(b.updatedAt)}`;
  return (
    <div className="text-center">
      <img src={file('png')} width="1240" height="1754" alt={`QR card of ${b.name}`} className="mx-auto h-auto w-full max-w-[280px] rounded-lg border border-slate-200" />
      <p className="mt-4 text-sm text-muted">Scanning opens the builder’s page with all projects, prices and contact details. New projects appear there by themselves, so the printed card stays correct.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3"><a className="btn-primary" href={file('png', true)}>Download image</a><a className="btn-secondary" href={file('pdf', true)}>Download PDF to print</a></div>
    </div>
  );
}

function BuilderForm({ builder, onDone, onType }) {
  const [v, setV] = useState({ ...builder, since: builder.since || '', highlights: builder.highlights.join('\n'), matchNames: builder.matchNames.join('\n') });
  const [bad, setBad] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const put = (k, x) => setV((o) => ({ ...o, [k]: x }));
  useEffect(() => { const k = Object.keys(bad)[0]; if (k) document.getElementById(`b-${k}`)?.focus(); }, [bad]);
  const upload = async (k, file) => {
    if (!file) return;
    setBusy(k); setError('');
    try { const r = await api.uploadImage(file, `${v.name || 'builder'} ${k === 'logoUrl' ? 'logo' : 'cover'}`); put(k, r.data.url); } catch (e) { setError(e.message); } finally { setBusy(''); }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy('save'); setError(''); setBad({});
    const body = { ...v, highlights: v.highlights.split('\n'), matchNames: v.matchNames.split('\n') };
    try { await (builder.id ? admin.put(`/builders/${builder.id}`, body) : admin.post('/builders', body)); onDone(); } catch (err) { setError(err.message); setBad(err.fields || {}); } finally { setBusy(''); }
  };
  const note = (k) => bad[k] && <span id={`b-${k}-e`} className="mt-1 block text-sm font-normal text-red-700">{bad[k]}</span>;
  const F = (k, label, { wide, as: Tag = 'input', hint, ...p } = {}) => (
    <label key={k} className={`block text-sm font-medium text-heading ${wide ? 'sm:col-span-2' : ''}`}>{label}
      <Tag id={`b-${k}`} name={k} autoComplete="off" className="input-field mt-1" value={v[k] ?? ''} aria-invalid={Boolean(bad[k])} aria-describedby={bad[k] ? `b-${k}-e` : undefined} onChange={(e) => put(k, e.target.value)} {...p} />
      {hint && <span className="mt-1 block font-normal text-muted">{hint}</span>}{note(k)}
    </label>
  );
  const Image = (k, label, hint) => (
    <div key={k}><p className="text-sm font-medium text-heading">{label}</p>
      <div className="mt-1 flex h-28 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2">{v[k] ? <img src={assetUrl(v[k])} alt={label} className="max-h-full max-w-full object-contain" /> : <span className="text-sm text-muted">{hint}</span>}</div>
      <div className="mt-2 flex gap-2"><label className="btn-secondary cursor-pointer focus-within:ring-2 focus-within:ring-primary">{busy === k ? 'Uploading…' : v[k] ? 'Change' : 'Upload'}<input id={`b-${k}`} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { upload(k, e.target.files[0]); e.target.value = ''; }} /></label>{v[k] && <button type="button" className="btn-secondary" onClick={() => put(k, '')}>Remove</button>}</div>{note(k)}
    </div>
  );
  const group = (title, children) => <fieldset><legend className="mb-3 font-semibold text-heading">{title}</legend><div className="grid gap-4 sm:grid-cols-2">{children}</div></fieldset>;
  return (
    <form onSubmit={save} onChange={onType} noValidate className="space-y-8">
      {group('Name and logo', <>
        {F('name', 'Builder name', { maxLength: 80, onChange: (e) => setV((o) => ({ ...o, name: e.target.value, slug: builder.id || o.slug !== slugOf(o.name) ? o.slug : slugOf(e.target.value) })) })}
        {F('slug', 'Page address', { spellCheck: false, hint: `homiqueguide.com/builders/${v.slug || '…'}` })}
        {Image('logoUrl', 'Logo', 'PNG with a clear background is best')}
        {Image('coverUrl', 'Large photo', 'Shown next to About')}
        {F('tagline', 'One line about them', { wide: true, maxLength: 140 })}
      </>)}
      {group('Contact', <>
        {F('phone', 'Phone number (shown large)', { type: 'tel' })}{F('whatsapp', 'WhatsApp number', { type: 'tel', hint: 'Empty: no WhatsApp button' })}
        {F('email', 'Email', { type: 'email', spellCheck: false })}{F('website', 'Website', { type: 'url', placeholder: 'https://…', spellCheck: false })}
        {F('address', 'Office address', { maxLength: 300 })}{F('city', 'City')}{F('hours', 'Office hours', { placeholder: 'Monday to Saturday, 10 am to 7 pm' })}
      </>)}
      {group('Details', <>
        {F('since', 'Building since (year)', { type: 'number', min: 1850 })}{F('delivered', 'Completed so far', { placeholder: '12 projects', hint: 'Only what the builder can prove' })}
        {F('reraNumber', 'RERA registration number', { wide: true })}
        {F('about', 'About the builder', { wide: true, as: 'textarea', rows: 6, maxLength: 3000 })}
        {F('highlights', 'Good points, one per line (up to 6)', { wide: true, as: 'textarea', rows: 4 })}
        {F('matchNames', 'Other names used on their projects, one per line', { wide: true, as: 'textarea', rows: 2, hint: 'Projects with these builder names also appear on the page.' })}
        {F('userEmail', 'Builder’s login email (optional)', { wide: true, type: 'email', spellCheck: false, hint: 'Enquiries go to this member’s dashboard. Empty: they come to you under Leads.' })}
      </>)}
      <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
        <label className="flex cursor-pointer items-start gap-3"><input id="b-agreed" type="checkbox" className="mt-1" checked={v.agreed} onChange={(e) => setV({ ...v, agreed: e.target.checked, active: e.target.checked && v.active })} /><span className="text-heading">This builder agreed to a page with their name, logo and number, and checked the details.</span></label>
        {note('agreed')}
        {F('agreedNote', 'How they agreed (only you see this)', { placeholder: 'WhatsApp from the owner, 30 Dec', maxLength: 200 })}
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1" checked={v.active} disabled={!v.agreed} onChange={(e) => put('active', e.target.checked)} /><span className="text-heading">Show the page on the website</span></label>
      </div>
      <ErrorText>{error}</ErrorText>
      <button className="btn-primary" disabled={Boolean(busy)}>{busy === 'save' ? 'Saving…' : 'Save builder page'}</button>
    </form>
  );
}
