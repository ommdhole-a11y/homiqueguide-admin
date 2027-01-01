import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ChangePassword from './ChangePassword';
import { canOpen, firstPage } from '../lib/access';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // A login that still has a default password opens nothing else until it is changed.
  if (user.mustChangePassword) {
    return (
      <main className="mx-auto max-w-2xl p-4 py-12 sm:p-8 sm:py-16">
        <h1 className="text-2xl font-bold text-heading">Choose your own password</h1>
        <p className="mt-2 text-sm text-body">This login still has the default password, which anyone can guess. Change it to open the admin panel.</p>
        <ChangePassword />
        <button type="button" onClick={logout} className="mt-4 text-sm font-semibold text-muted hover:text-primary">Sign out</button>
      </main>
    );
  }

  // Employees open only their own sections; the API refuses the rest as well.
  if (!canOpen(user, location.pathname)) return <Navigate to={firstPage(user)} replace />;

  return children;
}
