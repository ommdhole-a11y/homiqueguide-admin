import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';
import {
  REGIONS,
  PROPERTY_TYPES,
  PROPERTY_STATUSES,
  formatPrice,
} from '../data/constants';

const emptyProperty = {
  title: '',
  location: '',
  price: '',
  type: 'Apartment',
  status: 'Draft',
  region: 'India',
  slug: '',
  metaTitle: '',
  metaDescription: '',
  description: '',
  city: '',
  area: '',
  bedrooms: '',
  bathrooms: '',
  amenities: '',
};

function StatusBadge({ status }) {
  const styles = {
    Active: 'bg-emerald-50 text-emerald-700',
    Pending: 'bg-amber-50 text-amber-700',
    Sold: 'bg-slate-100 text-body',
    Draft: 'bg-primary-light text-primary',
  };
  return <span className={`badge ${styles[status] || 'bg-slate-100 text-body'}`}>{status}</span>;
}

export default function Properties() {
  const { region, filterByRegion } = useRegion();
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProperty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.getProperties(region);
      setProperties(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const filtered = useMemo(() => {
    const byRegion = filterByRegion(properties);
    if (!search.trim()) return byRegion;
    const q = search.toLowerCase();
    return byRegion.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [properties, filterByRegion, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyProperty, region: region === 'All' ? 'India' : region });
    setModalOpen(true);
  };

  const openEdit = (property) => {
    setEditing(property);
    setForm({
      ...property,
      price: String(property.price ?? ''),
      area: property.area != null ? String(property.area) : '',
      bedrooms: property.bedrooms != null ? String(property.bedrooms) : '',
      bathrooms: property.bathrooms != null ? String(property.bathrooms) : '',
      amenities: Array.isArray(property.amenities) ? property.amenities.join(', ') : '',
    });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this property?')) return;
    try {
      await api.deleteProperty(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      area: form.area === '' ? null : Number(form.area),
      bedrooms: form.bedrooms === '' ? null : Number(form.bedrooms),
      bathrooms: form.bathrooms === '' ? null : Number(form.bathrooms),
      amenities: form.amenities,
    };

    try {
      if (editing) {
        await api.updateProperty(editing.id, payload);
      } else {
        await api.createProperty(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (row) => (
        <div>
          <p className="font-medium text-heading">{row.title}</p>
          <p className="text-xs text-muted">{row.location}</p>
        </div>
      ),
    },
    { key: 'price', header: 'Price', render: (row) => formatPrice(row.price, row.region) },
    { key: 'type', header: 'Type' },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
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
      <Topbar title="Property Management" subtitle="Manage property listings across regions" />

      <main className="p-8">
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
              placeholder="Search properties..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Property
          </button>
        </div>

        <DataTable columns={columns} data={filtered} emptyMessage="No properties match your filters." />

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit Property' : 'Add Property'}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">Title</label>
                <input
                  className="input-field"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Location</label>
                <input
                  className="input-field"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label-field">City</label>
                <input
                  className="input-field"
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">Price</label>
                <input
                  type="number"
                  className="input-field"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="label-field">Type</label>
                <select
                  className="input-field"
                  value={form.type}
                  onChange={(e) => updateField('type', e.target.value)}
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Status</label>
                <select
                  className="input-field"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  {PROPERTY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Region</label>
                <select
                  className="input-field"
                  value={form.region}
                  onChange={(e) => updateField('region', e.target.value)}
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Area (sq.ft)</label>
                <input
                  type="number"
                  className="input-field"
                  value={form.area}
                  onChange={(e) => updateField('area', e.target.value)}
                  min="0"
                />
              </div>
              <div>
                <label className="label-field">Bedrooms</label>
                <input
                  type="number"
                  className="input-field"
                  value={form.bedrooms}
                  onChange={(e) => updateField('bedrooms', e.target.value)}
                  min="0"
                />
              </div>
              <div>
                <label className="label-field">Bathrooms</label>
                <input
                  type="number"
                  className="input-field"
                  value={form.bathrooms}
                  onChange={(e) => updateField('bathrooms', e.target.value)}
                  min="0"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Amenities (comma separated)</label>
                <input
                  className="input-field"
                  value={form.amenities}
                  onChange={(e) => updateField('amenities', e.target.value)}
                  placeholder="Gym, Parking, Pool"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="mb-4 text-sm font-semibold text-heading">SEO &amp; Description</h3>
              <div className="grid gap-4">
                <div>
                  <label className="label-field">Slug</label>
                  <input
                    className="input-field font-mono text-xs"
                    value={form.slug}
                    onChange={(e) => updateField('slug', e.target.value)}
                    placeholder="property-slug-here"
                  />
                </div>
                <div>
                  <label className="label-field">Meta Title</label>
                  <input
                    className="input-field"
                    value={form.metaTitle}
                    onChange={(e) => updateField('metaTitle', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">Meta Description</label>
                  <textarea
                    className="input-field min-h-[80px] resize-y"
                    value={form.metaDescription}
                    onChange={(e) => updateField('metaDescription', e.target.value)}
                    rows={2}
                  />
                </div>
                <div>
                  <label className="label-field">Property Description</label>
                  <textarea
                    className="input-field min-h-[100px] resize-y"
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Property'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
}
