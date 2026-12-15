import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, ExternalLink, ImageOff, Star, Zap } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl } from '../lib/api';

const SITE = { India: 'https://homiqueguide.com', UK: 'https://uk.homiqueguide.com', US: 'https://us.homiqueguide.com' };

// News & Insights: dated news stories with a source. Separate from the blog,
// which holds evergreen guides.
export default function NewsPosts() {
  const { region } = useRegion();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.getNewsList(region);
      setItems(res.data || []);
      setCategories(res.categories || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => {
    load();
  }, [region]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => (status === 'all' || n.status === status) && (!q || `${n.title} ${n.slug} ${n.sourceName}`.toLowerCase().includes(q)));
  }, [items, search, status]);

  const catName = (slug) => categories.find((c) => c.slug === slug)?.name || slug;

  const remove = async (n) => {
    if (!window.confirm(`Delete "${n.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteNews(n.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Story',
      render: (n) => (
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
            {n.coverUrl ? <img src={assetUrl(n.coverUrl)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="h-4 w-4 text-muted" />}
          </div>
          <div className="max-w-md">
            <p className="font-medium text-heading">
              {n.featured && <Star className="mr-1 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" title="Lead story" />}
              {n.title}
            </p>
            <p className="mt-0.5 text-xs text-muted">/news-insights/{n.slug} · {n.region}</p>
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
    { key: 'source', header: 'Source', render: (n) => <span className="line-clamp-2 max-w-[200px] text-sm text-body">{n.sourceName || <em className="text-amber-600">Missing</em>}</span> },
    { key: 'date', header: 'Date', render: (n) => <span className="text-sm text-body">{n.date}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (n) => (
        <div className="flex gap-1">
          <button type="button" onClick={() => navigate(`/news/${n.id}`)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary" title="Edit">
            <Pencil className="h-4 w-4" />
          </button>
          {n.status === 'published' && SITE[n.region] && (
            <a href={`${SITE[n.region]}/news-insights/${n.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary" title="View on site">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <button type="button" onClick={() => remove(n)} className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600" title="Delete">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <Topbar title="News & Insights" subtitle="Short, dated news stories with a named source. Evergreen guides go in Blog." />
      <main className="p-8">
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search stories..." className="input-field w-72 pl-9" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-40">
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
            <span className="text-sm text-muted">{shown.length} stories</span>
          </div>
          <Link to="/news/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> New story
          </Link>
        </div>
        <DataTable columns={columns} data={shown} emptyMessage="No stories yet. Click New story to write one." />
      </main>
    </div>
  );
}
