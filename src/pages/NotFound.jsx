import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container narrow section center">
      <h1>Page introuvable</h1>
      <p className="muted">Cette page n'existe pas ou a été déplacée.</p>
      <Link className="btn btn-gold" to="/">Retour à l'accueil</Link>
    </div>
  );
}
