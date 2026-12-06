import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Spinner } from './ui';

export default function Guard({ roles, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container narrow section center">
        <h2>Accès réservé</h2>
        <p className="muted">Cette page est réservée aux organisateurs ou aux administrateurs.</p>
        <Link className="btn btn-gold" to="/organize">Devenir organisateur</Link>
      </div>
    );
  }
  return children;
}
