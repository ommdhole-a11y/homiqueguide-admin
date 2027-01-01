import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';
import { FAQ_CATEGORIES, REGIONS } from '../data/constants';

const emptyFaq = {
  question: '',
  answer: '',
  category: 'General',
  region: 'India',
};

export default function Faqs() {
  const { region, filterByRegion } = useRegion();
  const [faqs, setFaqs] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyFaq);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.getFaqs(region);
      setFaqs(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const filtered = useMemo(() => {
    const byRegion = filterByRegion(faqs);
    if (!search.trim()) return byRegion;
    const q = search.toLowerCase();
    return byRegion.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [faqs, filterByRegion, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyFaq, region: region === 'All' ? 'India' : region });
    setModalOpen(true);
  };

  const openEdit = (faq) => {
    setEditing(faq);
    setForm({ ...faq });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this FAQ? You can bring it back from Deleted items for 90 days.')) return;
    try {
      await api.deleteFaq(id);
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
        await api.updateFaq(editing.id, form);
      } else {
        await api.createFaq(form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'question',
      header: 'Question',
      render: (row) => (
        <div className="w-[22rem] max-w-md whitespace-normal [overflow-wrap:anywhere]">
          <p className="font-medium text-heading">{row.question}</p>
          <p className="mt-1 line-clamp-2 text-xs text-muted">{row.answer}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="badge bg-primary-light text-primary">{row.category}</span>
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
      <Topbar title="FAQ Management" subtitle="Manage frequently asked questions by region" />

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
              placeholder="Search FAQs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add FAQ
          </button>
        </div>

        <DataTable columns={columns} data={filtered} emptyMessage="No FAQs match your filters." />

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit FAQ' : 'Add FAQ'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-field">Question</label>
              <input
                className="input-field"
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-field">Answer</label>
              <textarea
                className="input-field min-h-[120px] resize-y"
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
                rows={4}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Category</label>
                <select
                  className="input-field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {FAQ_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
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
            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create FAQ'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
}
