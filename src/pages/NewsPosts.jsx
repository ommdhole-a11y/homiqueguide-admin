import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, ExternalLink, ImageOff, Star, Zap, Send, EyeOff, Copy, Loader2, Newspaper, FileText, Globe2 } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl } from '../lib/api';

const SITE = { India: 'https://homiqueguide.com', UK: 'https://uk.homiqueguide.com', US: 'https://us.homiqueguide.com' };
const TABS = ['All', 'India', 'UK', 'US'];
const FLAG = { All: Globe2, India: null, UK: null, US: null };

// News & Insights: dated news stories with a source, for all three sites.
// Separate from the blog, which holds evergreen guides.
export default function NewsPosts() {
  const { region, setRegion } = useRegion();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const tab = TABS.includes(region) ? region : 'All';

  // Load every site's stories once, so the tabs can show counts.
  const load = async () => {
    try {
      const res = await api.getNewsList('All');
      setItems(res.data || []);
      setCategories(res.categories || []);
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const inTab = useMemo(() => items.filter((n) => tab === 'All' || n.region === tab), [items, tab]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inTab.filter(
      (n) =>
        (status === 'all' || n.status === status) &&
        (category === 'all' || n.category === category) &&
        (!q || `${n.title} ${n.slug} ${n.sourceName}`.toLowerCase().includes(q))
    );
  }, [inTab, search, status, category]);

  const count = (r) => items.filter((n) => r === 'All' || n.region === r).length;
  const catName = (slug) => categories.find((c) => c.slug === slug)?.name || slug;
  const leads = ['India', 'UK', 'US'].filter((r) => tab === 'All' || r === tab).map((r) => ({ r, story: items.find((n) => n.region === r && n.featured) }));

  // Quick change without opening the editor. The server checks the same
  // rules as the editor (a published story needs a summary, story and source).
  const quick = async (n, change, done) => {
    setBusy(n.id);
    setError('');
    setNotice('');
    try {
      await api.updateNews(n.id, change);
      setNotice(done);
      await load();
    } catch (err) {
      setError(`${n.title}: ${err.message}${err.fields ? ' ' + Object.values(err.fields).filter(Boolean).join(' ') : ''}`);
    }
    setBusy('');
  };

  const copyTo = async (n, target) => {
    if (!target) return;
    setBusy(n.id);
    setError('');
    try {
      const res = await api.copyNews(n.id, target);
      setNotice(`Copied to ${target} as a draft. Adapt it for ${target} readers, then publish.`);
      navigate(`/news/${res.data.id}`);
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  };

  const remove = async (n) => {
    if (!window.confirm(`Delete "${n.title}" from the ${n.region} site? This cannot be undone.`)) return;
    try {
      await api.deleteNews(n.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const iconBtn = 'rounded-lg p-1.5 text-muted hover:bg-slate-100 disabled:opacity-40';
  const columns = [
    {
      key: 'title',
      header: 'Story',
      render: (n) => (
        <div className="flex items-center gap-3">
          <div className="flex aspect-video w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
            {n.coverUrl ? <img src={assetUrl(n.coverUrl)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="h-4 w-4 text-muted" />}
          </div>
          <div className="max-w-md">
            <p className="font-medium text-heading">
              {n.featured && <Star className="mr-1 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" title="Lead story" />}
              {n.title}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              <span className="mr-1 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-heading">{n.region}</span>/news-insights/{n.slug}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (n) => (
        <div className="flex flex-wrap gap-1">
          <span className="badge bg-primary-light text-primary">{catName(n.category)}</span>
          {n.breaking && <span className="badge inline-flex items-center gap-1 bg-red-50 text-red-600"><Zap className="h-3 w-3" /> Breaking</span>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (n) => (
        <span className={`badge ${n.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {n.status === 'published' ? 'Published' : 'Draft'}
        </span>
      ),
    },
    { key: 'source', header: 'Source', render: (n) => <span className="line-clamp-2 max-w-[180px] text-sm text-body">{n.sourceName || <em className="text-amber-600">Missing</em>}</span> },
    { key: 'date', header: 'Date', render: (n) => <span className="whitespace-nowrap text-sm text-body">{n.date}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (n) => (
        <div className="flex items-center gap-0.5">
          {busy === n.id ? (
            <Loader2 className="mx-2 h-4 w-4 animate-spin text-primary" />
          ) : (
            <>
              <button type="button" onClick={() => navigate(`/news/${n.id}`)} className={`${iconBtn} hover:text-primary`} title="Edit">
                <Pencil className="h-4 w-4" />
              </button>
              {n.status === 'published' ? (
                <button type="button" onClick={() => quick(n, { status: 'draft' }, 'Unpublished. It is hidden from the site within a minute.')} className={`${iconBtn} hover:text-amber-600`} title="Unpublish">
                  <EyeOff className="h-4 w-4" />
                </button>
              ) : (
                <button type="button" onClick={() => quick(n, { status: 'published' }, `Published on the ${n.region} site. It shows within a minute.`)} className={`${iconBtn} hover:text-emerald-600`} title="Publish">
                  <Send className="h-4 w-4" />
                </button>
              )}
              <button type="button" onClick={() => quick(n, { featured: !n.featured }, n.featured ? 'Removed as lead story.' : `Now the lead story on the ${n.region} site.`)} className={`${iconBtn} ${n.featured ? 'text-amber-500' : ''} hover:text-amber-500`} title={n.featured ? 'Remove as lead story' : 'Make lead story'}>
                <Star className={`h-4 w-4 ${n.featured ? 'fill-amber-400' : ''}`} />
              </button>
              <button type="button" onClick={() => quick(n, { breaking: !n.breaking }, n.breaking ? 'Breaking label removed.' : 'Marked as breaking.')} className={`${iconBtn} ${n.breaking ? 'text-red-600' : ''} hover:text-red-600`} title={n.breaking ? 'Remove Breaking' : 'Mark as Breaking'}>
                <Zap className={`h-4 w-4 ${n.breaking ? 'fill-red-500' : ''}`} />
              </button>
              <label className={`${iconBtn} relative cursor-pointer hover:text-primary`} title="Copy to another site">
                <Copy className="h-4 w-4" />
                <select value="" onChange={(e) => copyTo(n, e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Copy to another site">
                  <option value="">Copy to…</option>
                  {['India', 'UK', 'US'].filter((r) => r !== n.region).map((r) => (
                    <option key={r} value={r}>Copy to {r}</option>
                  ))}
                </select>
              </label>
              {n.status === 'published' && SITE[n.region] && (
                <a href={`${SITE[n.region]}/news-insights/${n.slug}`} target="_blank" rel="noreferrer" className={`${iconBtn} hover:text-primary`} title="View on site">
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button type="button" onClick={() => remove(n)} className={`${iconBtn} hover:bg-red-50 hover:text-red-600`} title="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const stats = [
    { label: 'Published', value: inTab.filter((n) => n.status === 'published').length, icon: Newspaper, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Drafts', value: inTab.filter((n) => n.status !== 'published').length, icon: FileText, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Breaking', value: inTab.filter((n) => n.breaking).length, icon: Zap, tone: 'bg-red-50 text-red-600' },
  ];

  return (
    <div>
      <Topbar title="News & Insights" subtitle="Dated news stories with a named source for the India, UK and US sites. Evergreen guides go in Blog." />
      <main className="p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Site">
            {TABS.map((r) => {
              const Icon = FLAG[r];
              return (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={tab === r}
                  onClick={() => setRegion(r)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === r ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-heading'}`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {r === 'All' ? 'All sites' : r}
                  <span className={`rounded-full px-1.5 text-xs ${tab === r ? 'bg-primary-light text-primary' : 'bg-white text-muted'}`}>{count(r)}</span>
                </button>
              );
            })}
          </div>
          <Link to="/news/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> New story{tab !== 'All' ? ` for ${tab}` : ''}
          </Link>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="card flex items-center gap-4 p-5">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
              <div>
                <p className="text-2xl font-bold text-heading">{value}</p>
                <p className="text-sm text-muted">{label}</p>
              </div>
            </div>
          ))}
          <div className="card p-5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-heading"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Lead story</p>
            <ul className="space-y-1">
              {leads.map(({ r, story }) => (
                <li key={r} className="truncate text-xs text-body">
                  <span className="mr-1 font-semibold text-heading">{r}:</span>
                  {story ? <Link to={`/news/${story.id}`} className="hover:text-primary">{story.title}</Link> : <em className="text-amber-600">None set (newest story leads)</em>}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search stories..." className="input-field w-72 pl-9" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-40">
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field w-56">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <span className="text-sm text-muted">{shown.length} stories</span>
        </div>
        <DataTable columns={columns} data={shown} emptyMessage={`No stories${tab !== 'All' ? ` for ${tab}` : ''} yet. Click New story to write one.`} />
        <p className="mt-4 text-xs text-muted">Changes show on the live site within about a minute. Copying a story to another site makes a draft there, so it can be adapted before publishing.</p>
      </main>
    </div>
  );
}
