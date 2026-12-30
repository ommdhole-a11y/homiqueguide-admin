import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // People with mail access open only Mails; the API refuses the rest as well.
  if (user.role === 'mail_staff' && location.pathname !== '/mails') return <Navigate to="/mails" replace />;

  return children;
}
