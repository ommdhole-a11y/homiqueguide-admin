import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canOpen, firstPage } from '../lib/access';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Employees open only their own sections; the API refuses the rest as well.
  if (!canOpen(user, location.pathname)) return <Navigate to={firstPage(user)} replace />;

  return children;
}
