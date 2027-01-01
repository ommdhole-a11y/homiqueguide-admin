import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import Topbar from '../components/Topbar';
import ChangePassword from '../components/ChangePassword';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';
import { REGIONS } from '../data/constants';

const emptyForm = {
  siteName: '',
  email: '',
  phone: '',
  address: '',
  currency: '',
  locale: '',
  url: '',
};

export default function SettingsPage() {
  const { region } = useRegion();
  const [selectedRegion, setSelectedRegion] = useState(region === 'All' ? 'India' : region);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (region !== 'All') setSelectedRegion(region);
  }, [region]);

  useEffect(() => {
    let cancelled = false;
    api
      .getSettings(selectedRegion)
      .then((res) => {
        if (cancelled) return;
        const item = (res.data || [])[0];
        if (item) {
          setForm({
            siteName: item.siteName || '',
            email: item.email || '',
            phone: item.phone || '',
            address: item.address || '',
            currency: item.currency || '',
            locale: item.locale || '',
            url: item.url || '',
          });
        }
        setError('');
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRegion]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    try {
      await api.updateSettings(selectedRegion, form);
      setSuccess(`${selectedRegion} settings saved.`);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Topbar title="Settings" subtitle="Email, phone and address shown on the UK and US websites" />

      <main className="p-4 sm:p-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <div className="card max-w-3xl p-6">
          <div className="mb-6">
            <label className="label-field">Region</label>
            <select
              className="input-field max-w-xs"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-field">Site Name</label>
              <input
                className="input-field"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-field">Email</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-field">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Address</label>
              <input
                className="input-field"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <label className="label-field">Currency</label>
              <input
                className="input-field"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              />
            </div>
            <div>
              <label className="label-field">Locale</label>
              <input
                className="input-field"
                value={form.locale}
                onChange={(e) => setForm({ ...form, locale: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Website URL</label>
              <input
                className="input-field"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
        <ChangePassword />
      </main>
    </div>
  );
}
