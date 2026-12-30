import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Eye, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { viewOnly } from '../lib/access';

export default function AdminLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [denied, setDenied] = useState('');
  const [menu, setMenu] = useState(false); // phones and tablets: the menu slides in
  useEffect(() => {
    const show = (e) => setDenied(e.detail);
    const openMenu = () => setMenu(true);
    window.addEventListener('hq-menu', openMenu);
    window.addEventListener('hq-denied', show);
    return () => { window.removeEventListener('hq-denied', show); window.removeEventListener('hq-menu', openMenu); };
  }, []);
  useEffect(() => setDenied(''), [pathname]);
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      {menu && <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setMenu(false)} />}
      <div className="min-w-0 lg:pl-64">
        {viewOnly(user, pathname) && <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm sm:px-8 font-medium text-amber-900"><Eye className="h-4 w-4" /> You can look at this page, but not change it.</p>}
        <Outlet />
      </div>
      {denied && <div role="alert" className="fixed bottom-6 right-6 z-[60] flex max-w-sm items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">{denied}<button type="button" aria-label="Close" onClick={() => setDenied('')}><X className="h-4 w-4" /></button></div>}
    </div>
  );
}
