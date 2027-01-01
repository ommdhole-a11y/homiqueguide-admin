import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Topbar from '../../components/Topbar';
import { admin } from '../../lib/api';
import { useAdminLoad, Pill, Empty, ErrorText, Pager, when } from './shared';

const LIMIT = 50;
const KIND = { leads: 'Lead', properties: 'Listing', faqs: 'FAQ', seo_pages: 'SEO template', banners: 'Banner', blog_posts: 'Blog post', news_posts: 'News story' };

// Things deleted in this panel. The server keeps each one for 90 days.
export default function Trash() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const list = useAdminLoad(() => admin.get('/trash', { page, limit: LIMIT }), [page]);

  const restore = async (item) => {
    setBusy(item.id); setErr(''); setDone('');
    try {
      await admin.post(`/trash/${item.id}/restore`);
      setDone(`"${item.title}" is back.${item.kind === 'properties' ? ' It is a draft now: open it in Properties and publish it again.' : ''}`);
      if (list.data.length === 1 && page > 1) setPage(page - 1); else list.reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <Topbar title="Deleted items" subtitle="Anything deleted in this panel stays here for 90 days and can be brought back." />
      <div className="p-4 sm:p-8">
        <ErrorText>{err || list.error}</ErrorText>
        {done && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{done}</div>}
        {list.loading && !list.data ? <Empty>Loading…</Empty> : !list.data?.length ? <Empty>Nothing has been deleted in the last 90 days.</Empty> : (
          <div className="card divide-y divide-slate-100">
            {list.data.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-heading">{item.title || 'Untitled'}</p>
                  <p className="text-xs text-muted">{[item.region, `deleted ${when(item.deletedAt)}`, item.deletedBy && `by ${item.deletedBy}`].filter(Boolean).join(' · ')}</p>
                </div>
                <Pill>{KIND[item.kind] || item.label}</Pill>
                <button type="button" className="btn-secondary" disabled={Boolean(busy)} onClick={() => restore(item)}><RotateCcw className="h-4 w-4" /> {busy === item.id ? 'Restoring…' : 'Restore'}</button>
              </div>
            ))}
          </div>
        )}
        <Pager page={page} limit={LIMIT} total={list.total} onPage={setPage} />
      </div>
    </div>
  );
}
