import { LogOut, Globe, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRegion } from '../context/RegionContext';

export default function Topbar({ title, subtitle }) {
  const { user, logout } = useAuth();
  const { region, setRegion, regions } = useRegion();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="flex h-16 items-center justify-between px-8">
        <div>
          <h1 className="text-xl font-semibold text-heading">{title}</h1>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="input-field appearance-none py-2 pl-9 pr-8 text-sm"
            >
              <option value="All">All Regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-heading">{user?.name}</p>
              <p className="text-xs text-muted">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="btn-secondary py-2"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
