import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, ExternalLink, ImageOff } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl } from '../lib/api';

const SITE = { India: 'https://homiqueguide.com', UK: 'https://uk.homiqueguide.com', US: 'https://us.homiqueguide.com' };

// Blog posts: list, search, filter by status, open the editor, delete.
export default function BlogPosts() {
  const { region } = useRegion();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.getPosts(region);
      setPosts(res.data || []);
      setCategories(res.categoriesByRegion ? Object.values(res.categoriesByRegion).flat() : res.categories || []);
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
    return posts.filter((p) => (status === 'all' || p.status === status) && (!q || `${p.title} ${p.slug} ${p.category}`.toLowerCase().includes(q)));
  }, [posts, search, status]);

  const catName = (slug) => categories.find((c) => c.slug === slug)?.name || slug;

  const remove = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? You can bring it back from Deleted items for 90 days.`)) return;
    try {
      await api.deletePost(post.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Post',
      render: (p) => (
        <div className="flex items-center gap-3">
          <div className="flex aspect-video w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
            {p.coverUrl ? <img src={assetUrl(p.coverUrl)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="h-4 w-4 text-muted" />}
          </div>
          <div className="w-[22rem] max-w-md whitespace-normal [overflow-wrap:anywhere]">
            <p className="font-medium text-heading">{p.title}</p>
            <p className="mt-0.5 text-xs text-muted">{p.region} · /blog/{p.category}/{p.slug}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (p) => <span className="badge bg-primary-light text-primary">{catName(p.category)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <span className={`badge ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {p.status === 'published' ? 'Published' : 'Draft'}
        </span>
      ),
    },
    { key: 'words', header: 'Words / FAQs', render: (p) => <span className="text-sm text-body">{p.words} · {p.faqs.length} FAQ</span> },
    { key: 'date', header: 'Date', render: (p) => <span className="text-sm text-body">{p.date}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex gap-1">
          <button type="button" onClick={() => navigate(`/blog/${p.id}`)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary" title="Edit">
            <Pencil className="h-4 w-4" />
          </button>
          {p.status === 'published' && SITE[p.region] && (
            <a href={`${SITE[p.region]}/blog/${p.category}/${p.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary" title="View on site">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <button type="button" onClick={() => remove(p)} className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600" title="Delete">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <Topbar title="Blog" subtitle="Write, edit and publish articles, with FAQs and SEO details" />
      <main className="p-4 sm:p-8">
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts..." className="input-field w-72 pl-9" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-40">
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
            <span className="text-sm text-muted">{shown.length} posts</span>
          </div>
          <Link to="/blog/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> New post
          </Link>
        </div>
        <DataTable columns={columns} data={shown} emptyMessage="No posts yet. Click New post to write one." />
      </main>
    </div>
  );
}
