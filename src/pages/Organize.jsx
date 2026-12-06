import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { ErrorNotice } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Organize() {
  const { user, isOrganizer, becomeOrganizer } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [name, setName] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await becomeOrganizer(name); toast('Votre espace organisateur est prêt.'); nav('/organizer/events/new'); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  };

  return (
    <div className="container section">
      <div className="hero-in" style={{ alignItems: 'start' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.6rem)' }}>Vendez vos billets, gardez votre argent.</h1>
          <p className="lead muted" style={{ fontSize: '1.1rem', maxWidth: 520 }}>Vos clients vous paient directement sur votre lien Wave, Orange Money ou autre. Vous confirmez la réception, et seulement alors leurs billets sont émis.</p>
          <ul className="stack muted" style={{ paddingLeft: 20, maxWidth: 520 }}>
            <li>Éditeur de billets personnalisés avec QR code unique</li>
            <li>Chaque événement est validé par notre équipe avant publication</li>
            <li>Tableau de bord des ventes et contrôle d'entrée par scan ou saisie du code</li>
          </ul>
        </div>
        <div className="card gold-edge">
          {!user ? (
            <><h3>Commencez avec Google</h3><p className="muted">Créez votre compte en un clic, puis ouvrez votre espace organisateur.</p><Link className="btn btn-gold btn-block" to="/login?mode=signup&next=/organize">Créer mon compte</Link></>
          ) : isOrganizer ? (
            <><h3>Votre espace est prêt</h3><p className="muted">Créez un événement ou gérez ceux qui existent déjà.</p><div className="row"><Link className="btn btn-gold" to="/organizer/events/new">Créer un événement</Link><Link className="btn btn-ghost" to="/organizer">Mon tableau de bord</Link></div></>
          ) : (
            <form onSubmit={submit}>
              <h3>Ouvrir mon espace organisateur</h3>
              <div className="field"><label htmlFor="org">Nom de votre organisation ou de votre marque</label><input id="org" className="input" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Teranga Live" /></div>
              <p className="hint">Vous devrez renseigner votre lien de paiement pour chaque événement avec des billets payants.</p>
              <ErrorNotice error={err} />
              <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Ouverture...' : 'Devenir organisateur'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
