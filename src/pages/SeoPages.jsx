import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Code2 } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';
import { PAGE_TYPES, TEMPLATE_VARIABLES, REGIONS } from '../data/constants';

const emptyTemplate = {
  pageType: 'City Landing',
  region: 'India',
  slugPattern: '',
  metaTitleTemplate: '',
  metaDescriptionTemplate: '',
  contentBodyTemplate: '',
};

export default function SeoPages() {
  const { region, filterByRegion } = useRegion();
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyTemplate);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.getSeoPages(region);
      setTemplates(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const filtered = useMemo(() => {
    const byRegion = filterByRegion(templates);
    if (!search.trim()) return byRegion;
    const q = search.toLowerCase();
    return byRegion.filter(
      (t) =>
        t.pageType.toLowerCase().includes(q) ||
        t.slugPattern.toLowerCase().includes(q) ||
        t.metaTitleTemplate.toLowerCase().includes(q)
    );
  }, [templates, filterByRegion, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyTemplate, region: region === 'All' ? 'India' : region });
    setModalOpen(true);
  };

  const openEdit = (template) => {
    setEditing(template);
    setForm({ ...template });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this SEO template? You can bring it back from Deleted items for 90 days.')) return;
    try {
      await api.deleteSeoPage(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.updateSeoPage(editing.id, form);
      } else {
        await api.createSeoPage(form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const insertVariable = (variable) => {
    setForm((prev) => ({
      ...prev,
      contentBodyTemplate: prev.contentBodyTemplate + variable,
    }));
  };

  const columns = [
    {
      key: 'pageType',
      header: 'Page Type',
      render: (row) => (
        <div>
          <p className="font-medium text-heading">{row.pageType}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">{row.slugPattern}</p>
        </div>
      ),
    },
    {
      key: 'region',
      header: 'Region',
      render: (row) => (
        <span className="badge bg-secondary-light text-secondary">{row.region}</span>
      ),
    },
    {
      key: 'metaTitleTemplate',
      header: 'Meta Title Template',
      render: (row) => (
        <p className="max-w-xs truncate text-sm text-body">{row.metaTitleTemplate}</p>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-primary"
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row.id)}
            className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <Topbar title="SEO Dynamic Pages" subtitle="Manage page templates with dynamic variables" />

      <main className="p-4 sm:p-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Template
          </button>
        </div>

        <div className="mb-6 rounded-xl border border-primary/20 bg-primary-light/50 p-4">
          <div className="flex items-start gap-3">
            <Code2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="mb-3 text-sm text-body">A <strong>City Landing</strong> template for the UK or US sets the title, description and opening text of every city page on that site. It can use {'{{city}}'}, {'{{region}}'} and {'{{year}}'}. The other page types are saved here but not shown on a website yet.</p>
              <p className="text-sm font-medium text-heading">Available template variables</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TEMPLATE_VARIABLES.map((v) => (
                  <code
                    key={v}
                    className="rounded-md bg-white px-2 py-1 font-mono text-xs text-primary shadow-sm"
                  >
                    {v}
                  </code>
                ))}
              </div>
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="No SEO templates match your filters."
        />

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit SEO Template' : 'Add SEO Template'}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Page Type</label>
                <select
                  className="input-field"
                  value={form.pageType}
                  onChange={(e) => setForm({ ...form, pageType: e.target.value })}
                >
                  {PAGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Region</label>
                <select
                  className="input-field"
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label-field">Slug Pattern</label>
              <input
                className="input-field font-mono text-sm"
                value={form.slugPattern}
                onChange={(e) => setForm({ ...form, slugPattern: e.target.value })}
                placeholder="properties-in-{{city}}"
                required
              />
            </div>

            <div>
              <label className="label-field">Meta Title Template</label>
              <input
                className="input-field"
                value={form.metaTitleTemplate}
                onChange={(e) => setForm({ ...form, metaTitleTemplate: e.target.value })}
                placeholder="Properties in {{city}} | HomiqueGuide"
                required
              />
            </div>

            <div>
              <label className="label-field">Meta Description Template</label>
              <textarea
                className="input-field min-h-[80px] resize-y"
                value={form.metaDescriptionTemplate}
                onChange={(e) => setForm({ ...form, metaDescriptionTemplate: e.target.value })}
                rows={2}
                required
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="label-field mb-0">Content Body Template</label>
                <div className="flex flex-wrap gap-1">
                  {TEMPLATE_VARIABLES.slice(0, 4).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-primary hover:bg-primary-light"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                className="input-field min-h-[120px] resize-y font-mono text-sm"
                value={form.contentBodyTemplate}
                onChange={(e) => setForm({ ...form, contentBodyTemplate: e.target.value })}
                rows={4}
                required
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Template'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
}
