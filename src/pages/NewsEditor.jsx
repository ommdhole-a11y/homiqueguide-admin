import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, Trash2, Upload, X, Save, Send, Star, Zap, Link2, ExternalLink, Copy, RefreshCw } from 'lucide-react';
import Topbar from '../components/Topbar';
import RichEditor from '../components/RichEditor';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl } from '../lib/api';
import { fitTo169 } from './BlogEditor';

const SITE = { India: 'homiqueguide.com', UK: 'uk.homiqueguide.com', US: 'us.homiqueguide.com' };

const empty = {
  region: 'India',
  category: 'market',
  title: '',
  slug: '',
  excerpt: '',
  keyPoints: [],
  content: '',
  coverUrl: '',
  coverAlt: '',
  author: 'HomiqueGuide News Desk',
  sourceName: '',
  sourceUrl: '',
  breaking: false,
  featured: false,
  metaTitle: '',
  metaDescription: '',
  status: 'draft',
  date: new Date().toISOString().slice(0, 10),
};
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
const words = (html) => String(html || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

function Field({ label, error, hint, children, count }) {
  return (
    <label className="block">
      <span className="label-field flex items-center justify-between">
        {label}
        {count}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

const Counter = ({ value, max }) => (
  <span className={`text-xs font-normal ${value.length > max ? 'text-red-600' : 'text-muted'}`}>
    {value.length}/{max}
  </span>
);

function Toggle({ checked, onChange, icon: Icon, label, hint, tone }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${checked ? tone : 'border-slate-200 hover:border-slate-300'}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${checked ? '' : 'text-muted'}`} />
      <span>
        <span className="block text-sm font-semibold text-heading">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <span className={`ml-auto mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition ${checked ? 'bg-primary' : 'bg-slate-200'}`}>
        <span className={`block h-4 w-4 rounded-full bg-white shadow transition ${checked ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  );
}

export default function NewsEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { region } = useRegion();
  const [form, setForm] = useState({ ...empty, region: region === 'All' ? 'India' : region });
  const [categories, setCategories] = useState([]);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (id ? api.getNews(id) : api.getNewsList('India'))
      .then((res) => {
        setCategories(res.categories || []);
        if (id) setForm({ ...empty, ...res.data });
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const set = (key, value) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'title' && !slugTouched) next.slug = slugify(value);
      return next;
    });
    setFields((x) => ({ ...x, [key]: undefined }));
  };

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadBlogImage(await fitTo169(file), form.title || form.slug);
      set('coverUrl', res.data.url);
      if (!form.coverAlt) set('coverAlt', form.title);
    } catch (err) {
      setError(err.message);
    }
    setUploading(false);
  };

  const point = (i, value) => set('keyPoints', form.keyPoints.map((p, j) => (j === i ? value : p)));

  const save = async (status) => {
    setSaving(status);
    setError('');
    setNotice('');
    try {
      const body = { ...form, status };
      const res = id ? await api.updateNews(id, body) : await api.createNews(body);
      setForm({ ...empty, ...res.data });
      setNotice(status === 'published' ? 'Published. It is live in News & Insights.' : 'Saved as draft.');
      if (!id) navigate(`/news/${res.data.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    }
    setSaving('');
  };

  const copyTo = async (target) => {
    if (!target || !id) return;
    setError('');
    try {
      const res = await api.copyNews(id, target);
      navigate(`/news/${res.data.id}`);
      setNotice(`Copied to ${target} as a draft. Adapt it for ${target} readers, then publish.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const wc = words(form.content);

  return (
    <div>
      <Topbar title={id ? 'Edit story' : 'New story'} subtitle="Headline, key points, story, source and lead-story settings" />
      <main className="p-4 sm:p-8">
        <Link to="/news" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> All stories
        </Link>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section className="card space-y-4 p-6">
              <Field label="Headline" error={fields.title} count={<Counter value={form.title} max={110} />}>
                <input className="input-field text-lg font-semibold" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. RBI raises repo rate to 6%: what it means for your EMI" />
              </Field>
              <Field label="URL" error={fields.slug} hint={`${SITE[form.region]}/news-insights/${form.slug || 'story-url'}`}>
                <input
                  className="input-field font-mono text-sm"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Summary (standfirst)" error={fields.excerpt} hint="One or two sentences shown under the headline and on news cards." count={<Counter value={form.excerpt} max={240} />}>
                <textarea className="input-field" rows={2} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
              </Field>
            </section>

            <section className="card p-6">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-heading">Key points</p>
                  <p className="text-xs text-muted">3 to 5 short facts. Shown in a box at the top of the story and great for search snippets.</p>
                </div>
                <button type="button" disabled={form.keyPoints.length >= 8} onClick={() => set('keyPoints', [...form.keyPoints, ''])} className="btn-secondary inline-flex items-center gap-2 text-sm">
                  <Plus className="h-4 w-4" /> Add point
                </button>
              </div>
              {form.keyPoints.length === 0 && <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-muted">No key points yet.</p>}
              <div className="space-y-2">
                {form.keyPoints.map((p, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">{i + 1}</span>
                    <input className="input-field" value={p} onChange={(e) => point(i, e.target.value)} placeholder="e.g. Repo rate raised by 50 basis points to 6.00%." />
                    <button type="button" onClick={() => set('keyPoints', form.keyPoints.filter((_, j) => j !== i))} className="rounded p-1 text-muted hover:text-red-600" title="Remove">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-6">
              <div className="mb-3">
                <p className="font-semibold text-heading">Story</p>
                <p className="text-xs text-muted">{wc} words · news stories usually run 250 to 600 words. Lead with what happened, then what it means for readers.</p>
              </div>
              <RichEditor value={form.content} onChange={(v) => set('content', v)} />
              {fields.content && <p className="mt-1 text-xs text-red-600">{fields.content}</p>}
            </section>

            <section className="card space-y-4 p-6">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" />
                <p className="font-semibold text-heading">Source</p>
              </div>
              <p className="-mt-2 text-xs text-muted">Every published story must name where the news comes from, such as a central bank, ministry or research report.</p>
              <Field label="Source name" error={fields.sourceName}>
                <input className="input-field" value={form.sourceName} onChange={(e) => set('sourceName', e.target.value)} placeholder="e.g. Reserve Bank of India, Monetary Policy Statement" />
              </Field>
              <Field label="Source link" error={fields.sourceUrl} hint="Link to the original announcement or report.">
                <input className="input-field" value={form.sourceUrl} onChange={(e) => set('sourceUrl', e.target.value)} placeholder="https://" />
              </Field>
            </section>
          </div>

          <div className="space-y-6">
            <section className="card space-y-3 p-6">
              <p className="font-semibold text-heading">Publish</p>
              <p className="text-sm text-muted">
                Status: <strong className={form.status === 'published' ? 'text-emerald-600' : 'text-amber-600'}>{form.status === 'published' ? 'Published' : 'Draft'}</strong>
              </p>
              <button type="button" disabled={!!saving} onClick={() => save('published')} className="btn-primary inline-flex w-full items-center justify-center gap-2">
                {saving === 'published' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {form.status === 'published' ? 'Update live story' : 'Publish'}
              </button>
              <button type="button" disabled={!!saving} onClick={() => save('draft')} className="btn-secondary inline-flex w-full items-center justify-center gap-2">
                {saving === 'draft' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {form.status === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}
              </button>
              {id && form.status === 'published' && (
                <a href={`https://${SITE[form.region]}/news-insights/${form.slug}`} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-primary-light">
                  <ExternalLink className="h-4 w-4" /> View on the {form.region} site
                </a>
              )}
              <p className="text-xs text-muted">Changes show on the live site within about a minute.</p>
            </section>

            {id && (
              <section className="card space-y-2 p-6">
                <p className="flex items-center gap-2 font-semibold text-heading"><Copy className="h-4 w-4 text-primary" /> Copy to another site</p>
                <p className="text-xs text-muted">Makes a draft copy on that site, so you can adapt figures and wording for its readers before publishing.</p>
                <div className="flex gap-2">
                  {['India', 'UK', 'US'].filter((r) => r !== form.region).map((r) => (
                    <button key={r} type="button" onClick={() => copyTo(r)} className="btn-secondary flex-1 text-sm">Copy to {r}</button>
                  ))}
                </div>
              </section>
            )}

            <section className="card space-y-3 p-6">
              <p className="font-semibold text-heading">Placement</p>
              <Toggle checked={form.featured} onChange={(v) => set('featured', v)} icon={Star} tone="border-amber-300 bg-amber-50 text-amber-600" label="Lead story" hint="Shown large at the top of News & Insights. Only one per site; this replaces the current one." />
              <Toggle checked={form.breaking} onChange={(v) => set('breaking', v)} icon={Zap} tone="border-red-200 bg-red-50 text-red-600" label="Breaking" hint="Adds a pulsing Breaking label and puts the story in the ticker first." />
            </section>

            <section className="card space-y-4 p-6">
              <Field label="Category" error={fields.category}>
                <select className="input-field" value={form.category} onChange={(e) => set('category', e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Region" error={fields.region}>
                <select className="input-field" value={form.region} onChange={(e) => set('region', e.target.value)}>
                  {['India', 'UK', 'US'].map((r) => <option key={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Date" error={fields.date} hint="The date the news happened or was announced.">
                <input type="date" className="input-field" value={form.date} onChange={(e) => set('date', e.target.value)} />
              </Field>
              <Field label="Byline">
                <input className="input-field" value={form.author} onChange={(e) => set('author', e.target.value)} />
              </Field>
            </section>

            <section className="card space-y-3 p-6">
              <p className="font-semibold text-heading">Cover image <span className="text-xs font-normal text-muted">(optional)</span></p>
              {form.coverUrl ? (
                <div className="relative overflow-hidden rounded-xl">
                  <img src={assetUrl(form.coverUrl)} alt="" className="aspect-[16/9] w-full object-cover" />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <label className="cursor-pointer rounded-full bg-white/90 p-1.5 text-heading shadow hover:text-primary" title="Replace image">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                    </label>
                    <button type="button" onClick={() => set('coverUrl', '')} className="rounded-full bg-white/90 p-1.5 text-heading shadow hover:text-red-600" title="Remove image">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-sm text-muted hover:border-primary hover:text-primary">
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  <span className="font-medium">{uploading ? 'Uploading...' : 'Upload cover image'}</span>
                  {!uploading && <span className="px-4 text-center text-xs">The whole photo is kept (best size 1600 × 900). Without one, the site shows an illustration for the category.</span>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                </label>
              )}
              {fields.coverUrl && <p className="text-xs text-red-600">{fields.coverUrl}</p>}
              <Field label="Image description (alt text)">
                <input className="input-field" value={form.coverAlt} placeholder={form.title || 'Describe the photo'} onChange={(e) => set('coverAlt', e.target.value)} />
              </Field>
            </section>

            <section className="card space-y-4 p-6">
              <p className="font-semibold text-heading">Search (SEO)</p>
              <Field label="Meta title" hint="Leave empty to use the headline." count={<Counter value={form.metaTitle} max={60} />}>
                <input className="input-field" value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
              </Field>
              <Field label="Meta description" hint="Leave empty to use the summary." count={<Counter value={form.metaDescription} max={160} />}>
                <textarea className="input-field" rows={3} value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
              </Field>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="truncate text-sm font-medium text-[#1a0dab]">{form.metaTitle || form.title || 'Headline'}</p>
                <p className="truncate text-xs text-emerald-700">{SITE[form.region]}/news-insights/{form.slug}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{form.metaDescription || form.excerpt || 'Summary shown in Google results.'}</p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
