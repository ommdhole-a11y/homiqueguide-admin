import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bold, Eye, Heading2, Heading3, Link2, List, ListOrdered, Loader2, Pilcrow, Plus, Trash2, Upload, X, ChevronUp, ChevronDown, Save, Send } from 'lucide-react';
import Topbar from '../components/Topbar';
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
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
const words = (html) => String(html || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

// Toolbar buttons wrap the selected text (or insert a sample) with HTML tags.
const TOOLS = [
  [Heading2, 'Heading (H2)', '<h2>', '</h2>', 'Section heading'],
  [Heading3, 'Sub-heading (H3)', '<h3>', '</h3>', 'Sub-heading'],
  [Pilcrow, 'Paragraph', '<p>', '</p>', 'Paragraph text'],
  [Bold, 'Bold', '<strong>', '</strong>', 'bold text'],
  [List, 'Bullet list', '<ul>\n<li>', '</li>\n<li>Second point</li>\n</ul>', 'First point'],
  [ListOrdered, 'Numbered list', '<ol>\n<li>', '</li>\n<li>Step two</li>\n</ol>', 'Step one'],
  [Link2, 'Link', '<a href="/calculators/home-loan-emi">', '</a>', 'link text'],
];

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
  const [categories, setCategories] = useState([]);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState('');
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const editor = useRef(null);

  useEffect(() => {
    (id ? api.getPost(id) : api.getPosts('India'))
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

  const wrap = ([, , before, after, sample]) => {
    const el = editor.current;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const picked = value.slice(a, b) || sample;
    const next = value.slice(0, a) + before + picked + after + value.slice(b);
    set('content', next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + before.length, a + before.length + picked.length);
    });
  };

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadBlogImage(file, form.title || form.slug);
      set('coverUrl', res.data.url);
      if (!form.coverAlt) set('coverAlt', form.title);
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
      <main className="p-8">
        <Link to="/blog" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> All posts
        </Link>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* MAIN */}
          <div className="space-y-6">
            <section className="card space-y-4">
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

            <section className="card">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-heading">Article</p>
                  <p className={`text-xs ${wc >= 1200 ? 'text-emerald-600' : 'text-muted'}`}>{wc} words {wc < 1200 && '· aim for 1,200+ for guides'}</p>
                </div>
                <button type="button" onClick={() => setPreview((p) => !p)} className="btn-secondary inline-flex items-center gap-2 text-sm">
                  <Eye className="h-4 w-4" /> {preview ? 'Edit' : 'Preview'}
                </button>
              </div>
              {preview ? (
                <div
                  className="min-h-[420px] rounded-xl border border-slate-200 p-5 text-sm leading-7 text-body [&_a]:text-primary [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-heading [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-heading [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-6"
                  dangerouslySetInnerHTML={{ __html: form.content }}
                />
              ) : (
                <>
                  <div className="mb-2 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                    {TOOLS.map((t) => {
                      const Icon = t[0];
                      return (
                        <button key={t[1]} type="button" title={t[1]} onClick={() => wrap(t)} className="rounded-md p-2 text-body hover:bg-white hover:text-primary">
                          <Icon className="h-4 w-4" />
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    ref={editor}
                    className="input-field min-h-[420px] font-mono text-sm leading-6"
                    value={form.content}
                    onChange={(e) => set('content', e.target.value)}
                    placeholder="<p>Start with a short introduction...</p>"
                  />
                  {fields.content && <p className="mt-1 text-xs text-red-600">{fields.content}</p>}
                  <p className="mt-2 text-xs text-muted">
                    Use H2 for main sections and H3 for sub-points. Link to other pages with paths like /calculators/home-loan-emi or /blog/buying/first-time-home-buyer-checklist. Scripts and unsafe code are removed when you save.
                  </p>
                </>
              )}
            </section>

            <section className="card">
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
            <section className="card space-y-3">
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

            <section className="card space-y-4">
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

            <section className="card space-y-3">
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
                  {uploading ? 'Uploading...' : 'Upload image (1600 × 900 works best)'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                </label>
              )}
              {fields.coverUrl && <p className="text-xs text-red-600">{fields.coverUrl}</p>}
              <Field label="Image description (alt text)" hint="Describe the photo for search engines and screen readers.">
                <input className="input-field" value={form.coverAlt} onChange={(e) => set('coverAlt', e.target.value)} />
              </Field>
            </section>

            <section className="card space-y-4">
              <p className="font-semibold text-heading">Search (SEO)</p>
              <Field label="Meta title" hint="Leave empty to use the post title." count={<Counter value={form.metaTitle} max={60} />}>
                <input className="input-field" value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
              </Field>
              <Field label="Meta description" hint="Leave empty to use the summary." count={<Counter value={form.metaDescription} max={160} />}>
                <textarea className="input-field" rows={3} value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
              </Field>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="truncate text-sm font-medium text-[#1a0dab]">{form.metaTitle || form.title || 'Post title'}</p>
                <p className="truncate text-xs text-emerald-700">homiqueguide.com/blog/{form.category}/{form.slug}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{form.metaDescription || form.excerpt || 'Summary shown in Google results.'}</p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
