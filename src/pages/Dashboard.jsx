import { useEffect, useState } from 'react';
import { Building2, Users, HelpCircle, FileText, TrendingUp, Globe } from 'lucide-react';
import Topbar from '../components/Topbar';
import StatCard from '../components/StatCard';
import { useRegion } from '../context/RegionContext';
import { api } from '../lib/api';

export default function Dashboard() {
  const { region, regions } = useRegion();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getDashboardStats(region)
      .then((res) => {
        if (!cancelled) {
          setStats(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [region]);

  return (
    <div>
      <Topbar
        title="Dashboard"
        subtitle={region === 'All' ? 'Overview across all regions' : `Showing data for ${region}`}
      />

      <main className="p-4 sm:p-8">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <p className="text-sm text-muted">Loading dashboard...</p>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Properties"
                value={stats?.properties ?? 0}
                icon={Building2}
                trend={`${stats?.activeProperties ?? 0} active listings`}
                color="primary"
              />
              <StatCard
                title="Leads"
                value={stats?.leads ?? 0}
                icon={Users}
                trend={`${stats?.newLeads ?? 0} new`}
                color="secondary"
              />
              <StatCard
                title="FAQs"
                value={stats?.faqs ?? 0}
                icon={HelpCircle}
                trend="Across all categories"
                color="emerald"
              />
              <StatCard
                title="SEO Templates"
                value={stats?.seoPages ?? 0}
                icon={FileText}
                trend="Dynamic page templates"
                color="amber"
              />
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="card p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Globe className="h-5 w-5 text-primary" />
                  <h2 className="text-base font-semibold text-heading">Regional Breakdown</h2>
                </div>
                <div className="space-y-4">
                  {(stats?.regionBreakdown || regions.map((r) => ({ region: r, properties: 0, leads: 0 }))).map(
                    ({ region: r, properties: propCount, leads: leadCount }) => (
                      <div
                        key={r}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                            {r.charAt(0)}
                          </span>
                          <span className="font-medium text-heading">{r}</span>
                        </div>
                        <div className="flex gap-6 text-sm">
                          <span className="text-muted">
                            <span className="font-semibold text-heading">{propCount}</span> properties
                          </span>
                          <span className="text-muted">
                            <span className="font-semibold text-heading">{leadCount}</span> leads
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="card p-6">
                <div className="mb-4 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-secondary" />
                  <h2 className="text-base font-semibold text-heading">Recent Activity</h2>
                </div>
                <div className="space-y-3">
                  {(stats?.recentLeads || []).length === 0 && (
                    <p className="text-sm text-muted">No recent leads.</p>
                  )}
                  {(stats?.recentLeads || []).map((lead) => (
                    <div
                      key={lead.id}
                      className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-heading">{lead.name}</p>
                        <p className="text-xs text-muted">
                          Interested in {lead.interest} · {lead.region}
                        </p>
                      </div>
                      <span
                        className={`badge ${
                          lead.status === 'New'
                            ? 'bg-primary-light text-primary'
                            : lead.status === 'Closed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-body'
                        }`}
                      >
                        {lead.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
