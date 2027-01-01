import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, Trash2, Upload, X, ChevronUp, ChevronDown, Save, Send } from 'lucide-react';
import Topbar from '../components/Topbar';
import RichEditor from '../components/RichEditor';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl } from '../lib/api';

const empty = {
  region: 'India',
  category: 'buying',
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverUrl: '',
  coverAlt: '',
  author: 'HomiqueGuide Editorial',
  metaTitle: '',
  metaDescription: '',
  status: 'draft',
  date: new Date().toISOString().slice(0, 10),
  faqs: [],
};
const SITE = { India: 'homiqueguide.com', UK: 'uk.homiqueguide.com', US: 'us.homiqueguide.com' };
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
// Covers are shown at 16:9 everywhere on the site. The whole picture is kept:
// a photo of another shape sits in the middle, over a soft blurred copy of
// itself that fills the sides (at most 1600 x 900).
export function fitTo169(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const ratio = 16 / 9;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const w = Math.min(1600, Math.round(Math.max(iw, ih * ratio)));
      const h = Math.round(w / ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      const draw = (c, cw, ch, scale) => c.drawImage(img, (cw - iw * scale) / 2, (ch - ih * scale) / 2, iw * scale, ih * scale);
      if (Math.abs(iw / ih / ratio - 1) < 0.01) {
        draw(ctx, w, h, Math.max(w / iw, h / ih)); // already 16:9, give or take a pixel
      } else {
        const tiny = document.createElement('canvas');
        tiny.width = 32;
        tiny.height = 18;
        draw(tiny.getContext('2d'), 32, 18, Math.max(32 / iw, 18 / ih));
        ctx.drawImage(tiny, 0, 0, w, h);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(0, 0, w, h);
        draw(ctx, w, h, Math.min(w / iw, h / ih));
      }
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => (blob ? resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })) : reject(new Error('Could not read this image.'))),
        'image/webp',
        0.9
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read this image. Use a JPG, PNG or WebP file.'));
    };
    img.src = url;
  });
}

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

export default function BlogEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { region } = useRegion();
  const [form, setForm] = useState({ ...empty, region: region === 'All' ? 'India' : region });
  const [byRegion, setByRegion] = useState({});
  const categories = byRegion[form.region] || [];
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  // Alt text follows the title until it is edited by hand.
  const [altTouched, setAltTouched] = useState(false);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (id ? api.getPost(id) : api.getPosts('India'))
      .then((res) => {
        const lists = res.categoriesByRegion || { India: res.categories || [] };
        setByRegion(lists);
        // A new post for another site starts on that site's first topic.
        if (!id) setForm((f) => ((lists[f.region] || []).some((c) => c.slug === f.category) ? f : { ...f, category: lists[f.region]?.[0]?.slug || '' }));
        if (id) {
          setForm({ ...empty, ...res.data });
          setAltTouched(Boolean(res.data.coverAlt) && res.data.coverAlt !== res.data.title);
        }
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const set = (key, value) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'title' && !slugTouched) next.slug = slugify(value);
      if (key === 'title' && !altTouched) next.coverAlt = value;
      // The sites have different topics.
      if (key === 'region' && !(byRegion[value] || []).some((c) => c.slug === f.category)) next.category = byRegion[value]?.[0]?.slug || '';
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
      if (!altTouched || !form.coverAlt) set('coverAlt', form.title);
    } catch (err) {
      setError(err.message);
    }
    setUploading(false);
  };

  const faq = (i, key, value) => set('faqs', form.faqs.map((f, j) => (j === i ? { ...f, [key]: value } : f)));
  const moveFaq = (i, d) => {
    const list = [...form.faqs];
    [list[i], list[i + d]] = [list[i + d], list[i]];
    set('faqs', list);
  };

  const save = async (status) => {
    setSaving(status);
    setError('');
    setNotice('');
    const body = { ...form, status };
    try {
      const res = id ? await api.updatePost(id, body) : await api.createPost(body);
      setForm({ ...empty, ...res.data });
      setNotice(status === 'published' ? 'Published. It is live on the site.' : 'Saved as draft.');
      if (!id) navigate(`/blog/${res.data.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    }
    setSaving('');
  };

  const wc = words(form.content);

  return (
    <div>
      <Topbar title={id ? 'Edit post' : 'New post'} subtitle="Article, cover image, FAQs and search details" />
      <main className="p-4 sm:p-8">
        <Link to="/blog" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> All posts
        </Link>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* MAIN */}
          <div className="space-y-6">
            <section className="card p-6 space-y-4">
              <Field label="Title" error={fields.title} count={<Counter value={form.title} max={100} />}>
                <input className="input-field text-lg font-semibold" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. How to Check a Property's Title Before Buying" />
              </Field>
              <Field label="URL" error={fields.slug} hint={`/blog/${form.category}/${form.slug || 'your-post-url'}`}>
                <input
                  className="input-field font-mono text-sm"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Short summary" error={fields.excerpt} hint="Shown on blog cards and under the title." count={<Counter value={form.excerpt} max={300} />}>
                <textarea className="input-field" rows={2} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
              </Field>
            </section>

            <section className="card p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-heading">Article</p>
                  <p className={`text-xs ${wc >= 1200 ? 'text-emerald-600' : 'text-muted'}`}>{wc} words {wc < 1200 && '· aim for 1,200+ for guides'}</p>
                </div>
              </div>
              <RichEditor value={form.content} onChange={(v) => set('content', v)} />
                  {fields.content && <p className="mt-1 text-xs text-red-600">{fields.content}</p>}
                  <p className="mt-2 text-xs text-muted">
                    Use H2 for main sections and H3 for sub-points. Link to other pages: select the words, click the link button and use a path like /calculators/home-loan-emi. Text pasted from Word or other sites is cleaned automatically.
                  </p>
            </section>

            <section className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-heading">FAQs</p>
                  <p className="text-xs text-muted">Shown at the end of the post. Add 3 to 6 short questions readers ask.</p>
                </div>
                <button type="button" onClick={() => set('faqs', [...form.faqs, { q: '', a: '' }])} className="btn-secondary inline-flex items-center gap-2 text-sm">
                  <Plus className="h-4 w-4" /> Add FAQ
                </button>
              </div>
              {form.faqs.length === 0 && <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-muted">No FAQs yet.</p>}
              <div className="space-y-3">
                {form.faqs.map((f, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-primary">FAQ {i + 1}</span>
                      <div className="flex gap-1">
                        <button type="button" disabled={i === 0} onClick={() => moveFaq(i, -1)} className="rounded p-1 text-muted hover:text-primary disabled:opacity-30" title="Move up"><ChevronUp className="h-4 w-4" /></button>
                        <button type="button" disabled={i === form.faqs.length - 1} onClick={() => moveFaq(i, 1)} className="rounded p-1 text-muted hover:text-primary disabled:opacity-30" title="Move down"><ChevronDown className="h-4 w-4" /></button>
                        <button type="button" onClick={() => set('faqs', form.faqs.filter((_, j) => j !== i))} className="rounded p-1 text-muted hover:text-red-600" title="Remove"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <input className="input-field mb-2" placeholder="Question" value={f.q} onChange={(e) => faq(i, 'q', e.target.value)} />
                    <textarea className="input-field" rows={2} placeholder="Answer" value={f.a} onChange={(e) => faq(i, 'a', e.target.value)} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* SIDE */}
          <div className="space-y-6">
            <section className="card p-6 space-y-3">
              <p className="font-semibold text-heading">Publish</p>
              <p className="text-sm text-muted">
                Status: <strong className={form.status === 'published' ? 'text-emerald-600' : 'text-amber-600'}>{form.status === 'published' ? 'Published' : 'Draft'}</strong>
              </p>
              <button type="button" disabled={!!saving} onClick={() => save('published')} className="btn-primary inline-flex w-full items-center justify-center gap-2">
                {saving === 'published' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {form.status === 'published' ? 'Update live post' : 'Publish'}
              </button>
              <button type="button" disabled={!!saving} onClick={() => save('draft')} className="btn-secondary inline-flex w-full items-center justify-center gap-2">
                {saving === 'draft' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {form.status === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}
              </button>
            </section>

            <section className="card p-6 space-y-4">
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
              <Field label="Publish date" error={fields.date}>
                <input type="date" className="input-field" value={form.date} onChange={(e) => set('date', e.target.value)} />
              </Field>
              <Field label="Author">
                <input className="input-field" value={form.author} onChange={(e) => set('author', e.target.value)} />
              </Field>
            </section>

            <section className="card p-6 space-y-3">
              <p className="font-semibold text-heading">Cover image</p>
              {form.coverUrl ? (
                <div className="relative overflow-hidden rounded-xl">
                  <img src={assetUrl(form.coverUrl)} alt="" className="aspect-[16/9] w-full object-cover" />
                  <button type="button" onClick={() => set('coverUrl', '')} className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-heading shadow hover:text-red-600" title="Remove image">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-sm text-muted hover:border-primary hover:text-primary">
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  <span className="font-medium">{uploading ? 'Uploading...' : 'Upload cover image'}</span>
                  {!uploading && <span className="text-xs">The whole photo is kept. Best size: 1600 × 900</span>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                </label>
              )}
              {fields.coverUrl && <p className="text-xs text-red-600">{fields.coverUrl}</p>}
              <Field label="Image description (alt text)" hint={altTouched ? 'Describe what the photo shows.' : 'Filled in from the title automatically. Edit it to describe the photo.'}>
                <input
                  className="input-field"
                  value={form.coverAlt}
                  placeholder={form.title || 'Describe the photo'}
                  onChange={(e) => {
                    setAltTouched(Boolean(e.target.value));
                    set('coverAlt', e.target.value || form.title);
                  }}
                />
              </Field>
            </section>

            <section className="card p-6 space-y-4">
              <p className="font-semibold text-heading">Search (SEO)</p>
              <Field label="Meta title" hint="Leave empty to use the post title." count={<Counter value={form.metaTitle} max={60} />}>
                <input className="input-field" value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
              </Field>
              <Field label="Meta description" hint="Leave empty to use the summary." count={<Counter value={form.metaDescription} max={160} />}>
                <textarea className="input-field" rows={3} value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
              </Field>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="truncate text-sm font-medium text-[#1a0dab]">{form.metaTitle || form.title || 'Post title'}</p>
                <p className="truncate text-xs text-emerald-700">{SITE[form.region]}/blog/{form.category}/{form.slug}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{form.metaDescription || form.excerpt || 'Summary shown in Google results.'}</p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
