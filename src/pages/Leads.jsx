import { useEffect, useMemo, useState } from 'react';
import { Search, Filter } from 'lucide-react';
import Topbar from '../components/Topbar';
import DataTable from '../components/DataTable';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';
import { LEAD_INTERESTS, LEAD_STATUSES } from '../data/constants';

function StatusBadge({ status }) {
  const styles = {
    New: 'bg-primary-light text-primary',
    Contacted: 'bg-amber-50 text-amber-700',
    Qualified: 'bg-secondary-light text-secondary',
    Closed: 'bg-emerald-50 text-emerald-700',
    Lost: 'bg-red-50 text-red-700',
  };
  return <span className={`badge ${styles[status] || 'bg-slate-100 text-body'}`}>{status}</span>;
}

function InterestBadge({ interest }) {
  const labels = { buying: 'Buying', selling: 'Selling', renting: 'Renting', investing: 'Investing' };
  return <span className="badge bg-slate-100 text-body capitalize">{labels[interest] || interest}</span>;
}

export default function Leads() {
  const { region, filterByRegion } = useRegion();
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [interestFilter, setInterestFilter] = useState('All');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.getLeads(region);
      setLeads(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const filtered = useMemo(() => {
    let result = filterByRegion(leads);

    if (statusFilter !== 'All') {
      result = result.filter((l) => l.status === statusFilter);
    }
    if (interestFilter !== 'All') {
      result = result.filter((l) => l.interest === interestFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.phone.includes(q)
      );
    }

    return result;
  }, [leads, filterByRegion, statusFilter, interestFilter, search]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.updateLead(id, { status });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div>
          <p className="font-medium text-heading">{row.name}</p>
          <p className="text-xs text-muted">{row.email}</p>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone' },
    {
      key: 'interest',
      header: 'Interest',
      render: (row) => <InterestBadge interest={row.interest} />,
    },
    {
      key: 'region',
      header: 'Region',
      render: (row) => (
        <span className="badge bg-secondary-light text-secondary">{row.region}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <select
          className="input-field w-auto py-1 text-xs"
          value={row.status}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => (
        <span className="text-muted">
          {new Date(row.date).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];

  return (
    <div>
      <Topbar title="Leads Management" subtitle="Track and filter inbound leads" />

      <main className="p-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted">
              <Filter className="h-4 w-4" />
              Filters:
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-auto py-2 text-sm"
            >
              <option value="All">All Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={interestFilter}
              onChange={(e) => setInterestFilter(e.target.value)}
              className="input-field w-auto py-2 text-sm"
            >
              <option value="All">All Interests</option>
              {LEAD_INTERESTS.map((i) => (
                <option key={i} value={i} className="capitalize">
                  {i}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted">
            Showing {filtered.length} lead{filtered.length !== 1 ? 's' : ''}
            {region !== 'All' ? ` in ${region}` : ''}
          </p>
        </div>

        <DataTable columns={columns} data={filtered} emptyMessage="No leads match your filters." />
      </main>
    </div>
  );
}
