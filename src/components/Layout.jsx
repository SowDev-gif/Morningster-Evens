import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

function UserMenu() {
  const { user, logout, isOrganizer, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const initial = (user.fullName || user.email || '?').trim()[0]?.toUpperCase();
  return (
    <div className="usermenu">
      <button className="avatar" onClick={() => setOpen((o) => !o)} aria-label="Menu du compte" aria-expanded={open}>
        {user.pictureUrl ? <img src={user.pictureUrl} alt="" referrerPolicy="no-referrer" /> : initial}
      </button>
      {open && (
        <div className="dropdown" onClick={() => setOpen(false)}>
          <div className="who"><strong>{user.fullName || 'Mon compte'}</strong>{user.email}</div>
          <Link to="/account">Mes billets et achats</Link>
          {isOrganizer ? <Link to="/organizer">Espace organisateur</Link> : <Link to="/organize">Devenir organisateur</Link>}
          {isOrganizer && <Link to="/organizer/scan">Scanner les billets</Link>}
          {isAdmin && <Link to="/admin">Administration</Link>}
          <button onClick={() => { logout(); nav('/'); }}>Se déconnecter</button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <>
      <header className="hdr">
        <div className="container hdr-in">
          <Link to="/" className="logo"><span className="logo-star">✦</span><span>MORNINGSTAR<small> EVENTS</small></span></Link>
          <nav className={'nav' + (open ? ' open' : '')} aria-label="Navigation principale">
            <NavLink to="/" end>Accueil</NavLink>
            <NavLink to="/events">Découvrir les événements</NavLink>
            <NavLink to="/organize">Organiser un événement</NavLink>
            <NavLink to="/how-it-works">Comment ça marche</NavLink>
            {!user && (
              <div className="nav-auth">
                <Link className="btn btn-ghost" to="/login">Connexion</Link>
                <Link className="btn btn-gold" to="/login?mode=signup">Inscription</Link>
              </div>
            )}
          </nav>
          <div className="hdr-actions">
            {user ? <UserMenu /> : (
              <>
                <Link className="btn btn-ghost btn-sm" to="/login">Connexion</Link>
                <Link className="btn btn-gold btn-sm" to="/login?mode=signup">Inscription</Link>
              </>
            )}
          </div>
          <button className="burger" onClick={() => setOpen((o) => !o)} aria-label="Ouvrir le menu" aria-expanded={open}>{open ? '✕' : '☰'}</button>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <div className="logo"><span className="logo-star">✦</span><span>MORNINGSTAR<small> EVENTS</small></span></div>
            <p className="tag" style={{ marginTop: 10 }}>Your Event, Your Vision, Our Platform.</p>
          </div>
          <div className="footer-links">
            <Link to="/events">Événements</Link>
            <Link to="/organize">Organiser</Link>
            <Link to="/how-it-works">Comment ça marche</Link>
            <Link to="/login">Connexion</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
