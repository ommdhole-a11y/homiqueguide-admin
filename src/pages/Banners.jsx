import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ImagePlus,
  Monitor,
  Smartphone,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Info,
  Loader2,
} from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { useRegion } from '../context/RegionContext';
import { api, assetUrl, thumbUrl } from '../lib/api';
import { REGIONS } from '../data/constants';

export const PLACEMENTS = [
  { key: 'hero', label: 'Hero slider', hint: 'Default slides shown when the page opens.' },
  { key: 'buy', label: 'Buy', hint: 'Background when visitors pick the Buy tab.' },
  { key: 'rent', label: 'Rent', hint: 'Background for the Rent tab.' },
  { key: 'new-launch', label: 'New Launch', hint: 'Background for the New Launch tab.' },
  { key: 'commercial', label: 'Commercial', hint: 'Background for the Commercial tab.' },
  { key: 'plots', label: 'Plots/Land', hint: 'Background for the Plots/Land tab.' },
  { key: 'projects', label: 'Projects', hint: 'Background for the Projects tab.' },
  { key: 'post-property', label: 'Post Property', hint: 'Background for the Post Property tab.' },
  {
    key: 'showcase',
    label: 'Featured Showcase',
    group: 'sections',
    hint: 'Slides in the Featured Showcase carousel. Add a heading, text and button link for each.',
    size: { w: 1600, h: 900, label: '1600 × 900 px (16:9)' },
  },
  { key: 'card-buy', label: 'Card: Buy', group: 'sections', single: true, hint: 'Picture on the “Buy Properties” quick-action card.', size: { w: 800, h: 600, label: '800 × 600 px' } },
  { key: 'card-rent', label: 'Card: Rent', group: 'sections', single: true, hint: 'Picture on the “Rent Properties” quick-action card.', size: { w: 800, h: 600, label: '800 × 600 px' } },
  { key: 'card-commercial', label: 'Card: Commercial', group: 'sections', single: true, hint: 'Picture on the “Commercial” quick-action card.', size: { w: 800, h: 600, label: '800 × 600 px' } },
  { key: 'card-list', label: 'Card: List property', group: 'sections', single: true, hint: 'Picture on the “List Your Property” quick-action card.', size: { w: 800, h: 600, label: '800 × 600 px' } },
];

const DESKTOP = { w: 1920, h: 700, label: '1920 × 700 px' };
const MOBILE = { w: 1080, h: 810, label: '1080 × 810 px (4:3)' };
const sizeOf = (p) => p?.size || DESKTOP;
const hasMobile = (p) => !p?.group;

const emptyBanner = {
  placement: 'hero',
  region: 'India',
  imageUrl: '',
  mobileImageUrl: '',
  title: '',
  subtitle: '',
  linkUrl: '',
  linkLabel: '',
  sortOrder: 0,
  active: true,
};

// nameHint: words for a search-friendly file name (banner title, or region + placement).
function ImageField({ label, icon: Icon, value, onChange, target, required, nameHint }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [dims, setDims] = useState(null);
  const [saved, setSaved] = useState(null);

  const ratioOff =
    dims && Math.abs(dims.w / dims.h - target.w / target.h) / (target.w / target.h) > 0.15;

  const pick = async (file) => {
    if (!file) return;
    setErr('');
    if (file.size > 15 * 1024 * 1024) {
      setErr('Image must be 15 MB or smaller.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.uploadImage(file, nameHint);
      onChange(res.data.url);
      setSaved(res.data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <label className="label-field flex items-center gap-1.5">
        <Icon className="h-4 w-4 text-muted" />
        {label} {required && <span className="text-red-500">*</span>}
        <span className="ml-auto text-xs font-normal text-muted">Best: {target.label}</span>
      </label>
      <div
        className="relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-primary"
        style={{ aspectRatio: `${target.w} / ${target.h}` }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        {value ? (
          <img
            src={assetUrl(value)}
            alt=""
            className="h-full w-full object-contain"
            onLoad={(e) => setDims({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
          />
        ) : (
          <div className="flex flex-col items-center gap-1 p-4 text-center text-sm text-muted">
            <ImagePlus className="h-7 w-7" />
            Click or drop an image (JPG, PNG, WebP · max 15 MB) — saved as optimised WebP
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="mt-1.5 flex items-center gap-3 text-xs">
        {dims && (
          <span className={ratioOff ? 'text-amber-600' : 'text-muted'}>
            {dims.w} × {dims.h} px
            {ratioOff && ' — different shape than recommended; it will show fully with soft blurred edges.'}
          </span>
        )}
        {value && !required && (
          <button
            type="button"
            className="ml-auto text-red-600 hover:underline"
            onClick={() => {
              onChange('');
              setDims(null);
            }}
          >
            Remove
          </button>
        )}
      </div>
      {saved && value === saved.url && (
        <p className="mt-1 text-xs text-emerald-700">
          Optimised to WebP: {(saved.originalSize / 1024).toFixed(0)} KB → {(saved.size / 1024).toFixed(0)} KB
          (plus small copies for phones).
        </p>
      )}
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}

export default function Banners() {
  const { region: topRegion } = useRegion();
  const [region, setRegion] = useState(topRegion === 'All' ? 'India' : topRegion);
  const [placement, setPlacement] = useState('hero');
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyBanner);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (topRegion !== 'All') setRegion(topRegion);
  }, [topRegion]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getBanners(region);
      setBanners(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const counts = useMemo(() => {
    const c = {};
    for (const b of banners) c[b.placement] = (c[b.placement] || 0) + 1;
    return c;
  }, [banners]);

  const list = useMemo(
    () =>
      banners
        .filter((b) => b.placement === placement)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)),
    [banners, placement]
  );

  const current = PLACEMENTS.find((p) => p.key === placement);
  const formPlacement = PLACEMENTS.find((p) => p.key === form.placement);

  const openAdd = () => {
    setEditing(null);
    const nextOrder = list.length ? Math.max(...list.map((b) => b.sortOrder)) + 1 : 0;
    setForm({ ...emptyBanner, region, placement, sortOrder: nextOrder });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({ ...b });
    setModalOpen(true);
  };

  const save = async (data, id) => {
    if (id) await api.updateBanner(id, data);
    else await api.createBanner(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.imageUrl) {
      setError('Please upload a desktop image.');
      return;
    }
    setSaving(true);
    try {
      await save(form, editing?.id);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b) => {
    try {
      await save({ ...b, active: !b.active }, b.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const move = async (index, dir) => {
    const other = list[index + dir];
    const b = list[index];
    if (!other) return;
    try {
      // Re-number the whole list so equal sort values cannot get stuck.
      const reordered = [...list];
      reordered[index] = other;
      reordered[index + dir] = b;
      await Promise.all(reordered.map((x, i) => (x.sortOrder !== i ? save({ ...x, sortOrder: i }, x.id) : null)));
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (b) => {
    if (!window.confirm('Delete this banner? You can bring it back from Deleted items for 90 days.')) return;
    try {
      await api.deleteBanner(b.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <Topbar title="Banners" subtitle="Homepage hero slider and search-tab backgrounds" />

      <main className="p-4 sm:p-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1">
            {REGIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  region === r ? 'bg-primary text-white' : 'text-body hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button type="button" onClick={openAdd} className="btn-primary ml-auto">
            <Plus className="h-4 w-4" />
            Add banner to {current.label}
          </button>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {PLACEMENTS.map((p, i) => (
            <span key={p.key} className="contents">
            {p.group && !PLACEMENTS[i - 1]?.group && (
              <span className="mx-1 w-px shrink-0 self-stretch bg-slate-200" aria-hidden="true" />
            )}
            <button
              key={p.key}
              type="button"
              onClick={() => setPlacement(p.key)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                placement === p.key
                  ? 'border-primary bg-primary-light text-primary'
                  : 'border-slate-200 bg-white text-body hover:border-primary/40'
              }`}
            >
              {p.label}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  placement === p.key ? 'bg-primary text-white' : 'bg-slate-100 text-muted'
                }`}
              >
                {counts[p.key] || 0}
              </span>
            </button>
            </span>
          ))}
        </div>

        <div className="mb-6 flex gap-3 rounded-lg border border-primary/20 bg-primary-light/60 px-4 py-3 text-sm text-body">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <p className="font-medium text-heading">{current.hint}</p>
            <p className="mt-0.5">
              {hasMobile(current) ? (
                <>
                  Desktop image: <strong>{DESKTOP.label}</strong> · Mobile image (optional):{' '}
                  <strong>{MOBILE.label}</strong>. Images are never cropped on the website — extra space is
                  filled with a soft blurred copy. With more than one banner here, they rotate every 5
                  seconds. {placement !== 'hero' && 'If this tab has no banner, the Hero slider is shown.'}
                </>
              ) : (
                <>
                  Best size: <strong>{sizeOf(current).label}</strong>. Every upload is converted to WebP
                  automatically.{' '}
                  {current.single
                    ? 'Only the first visible picture is used; without one, a built-in illustration is shown.'
                    : 'Slides rotate every 5 seconds; without any, featured properties are shown instead.'}
                </>
              )}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : list.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <ImagePlus className="h-10 w-10 text-muted" />
            <p className="font-medium text-heading">No banners for {current.label} yet</p>
            <p className="max-w-md text-sm text-muted">
              The website shows a built-in illustration until you add one.
            </p>
            <button type="button" onClick={openAdd} className="btn-primary mt-2">
              <Plus className="h-4 w-4" />
              Add first banner
            </button>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {list.map((b, i) => (
              <div key={b.id} className={`card overflow-hidden ${b.active ? '' : 'opacity-60'}`}>
                <div className="relative bg-slate-100" style={{ aspectRatio: `${sizeOf(current).w} / ${sizeOf(current).h}` }}>
                  <img src={thumbUrl(b.imageUrl)} alt="" loading="lazy" className="h-full w-full object-contain" />
                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
                    #{i + 1}
                  </span>
                  {!b.active && (
                    <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-medium text-white">
                      Hidden
                    </span>
                  )}
                  {b.mobileImageUrl && (
                    <img
                      src={thumbUrl(b.mobileImageUrl)}
                      alt=""
                      title="Mobile image"
                      className="absolute bottom-2 right-2 h-16 rounded border-2 border-white object-contain shadow"
                      style={{ aspectRatio: `${MOBILE.w} / ${MOBILE.h}` }}
                    />
                  )}
                </div>
                <div className="flex items-start gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-heading">{b.title || 'Untitled banner'}</p>
                    <p className="truncate text-xs text-muted">
                      {b.subtitle || 'No subtitle'}
                      {b.linkUrl && ` · links to ${b.linkUrl}`}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Monitor className="h-3 w-3" /> Desktop
                      {b.mobileImageUrl ? (
                        <>
                          <Smartphone className="ml-2 h-3 w-3" /> Mobile
                        </>
                      ) : (
                        <span className="ml-2">· no mobile image (desktop image used)</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}
                      className="rounded-lg p-1.5 text-muted hover:bg-slate-100 disabled:opacity-30">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" title="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}
                      className="rounded-lg p-1.5 text-muted hover:bg-slate-100 disabled:opacity-30">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" title={b.active ? 'Hide' : 'Show'} onClick={() => toggleActive(b)}
                      className="rounded-lg p-1.5 text-muted hover:bg-slate-100">
                      {b.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button type="button" title="Edit" onClick={() => openEdit(b)}
                      className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" title="Delete" onClick={() => handleDelete(b)}
                      className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit banner' : 'Add banner'}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Show on</label>
                <select className="input-field" value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}>
                  {PLACEMENTS.map((p) => (
                    <option key={p.key} value={p.key}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Website</label>
                <select className="input-field" value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <ImageField label={hasMobile(formPlacement) ? 'Desktop image' : 'Image'} icon={Monitor} target={sizeOf(formPlacement)} required
              nameHint={form.title || `HomiqueGuide ${form.region} ${formPlacement} banner`}
              value={form.imageUrl} onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />

            {hasMobile(formPlacement) && (
            <div className="sm:w-1/2">
              <ImageField label="Mobile image (optional)" icon={Smartphone} target={MOBILE}
                nameHint={`${form.title || `HomiqueGuide ${form.region} ${formPlacement} banner`} mobile`}
                value={form.mobileImageUrl} onChange={(url) => setForm((f) => ({ ...f, mobileImageUrl: url }))} />
            </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Heading (optional)</label>
                <input className="input-field" maxLength={160} value={form.title}
                  placeholder="e.g. Premium 2 & 3 BHK homes in Pune"
                  onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Sub-heading (optional)</label>
                <input className="input-field" maxLength={300} value={form.subtitle}
                  placeholder="e.g. Possession from 2027 · RERA approved"
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Button link (optional)</label>
                <input className="input-field" value={form.linkUrl} placeholder="/properties or https://..."
                  onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Button text</label>
                <input className="input-field" maxLength={40} value={form.linkLabel} placeholder="Explore now"
                  onChange={(e) => setForm({ ...form, linkLabel: e.target.value })} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
              Show this banner on the website
            </label>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving || !form.imageUrl}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add banner'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
}
