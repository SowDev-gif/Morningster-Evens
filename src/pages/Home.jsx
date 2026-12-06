import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useAuth } from '../lib/auth';
import { CATEGORIES } from '../lib/format';
import { buildTemplate } from '../lib/ticketDesign';
import TicketCanvas, { FitTicket } from '../components/TicketCanvas';
import { EventGrid } from '../components/EventCard';

const SAMPLE = { event: 'Nuit des Étoiles', date: 'sam. 12 décembre 2026 à 20:00', venue: 'Grand Théâtre, Dakar', price: '25 000 FCFA', type: 'VIP', code: 'K7QM-2XPA-9TRB', buyer: 'Aminata Diop' };

function HeroTickets() {
  const vip = buildTemplate('VIP');
  const prem = buildTemplate('EARLY_BIRD');
  return (
    <div className="hero-ticket" aria-hidden="true">
      <div className="tilt"><FitTicket design={vip}>{() => <TicketCanvas design={vip} values={SAMPLE} qrPayload={"MORNINGSTAR EVENTS\nBillet: K7QM-2XPA-9TRB\nNom: Aminata Diop\nEvenement: Nuit des Etoiles\nCategorie: VIP"} />}</FitTicket></div>
      <div className="tilt"><FitTicket design={prem}>{() => <TicketCanvas design={prem} values={{ ...SAMPLE, type: 'EARLY BIRD', price: '10 000 FCFA' }} qrPayload={"MORNINGSTAR EVENTS\nBillet: 3NPX-8WQD-4HZT\nNom: Moussa Fall\nEvenement: Nuit des Etoiles\nCategorie: Early Bird"} />}</FitTicket></div>
    </div>
  );
}

export default function Home() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const popular = useAsync(() => api.get('/api/events/popular', { size: 4 }));
  const upcoming = useAsync(() => api.get('/api/events', { size: 8 }));
  const recommended = useAsync(() => api.get('/api/events/recommended', { size: 4 }), [user?.id]);
  const organizers = useAsync(() => api.get('/api/organizers/popular', { size: 6 }));

  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div>
            <h1>Chaque événement mérite son <em>moment de gloire.</em></h1>
            <p className="lead">Créez, personnalisez et vendez vos billets en toute liberté avec Morningstar Events.</p>
            <div className="row">
              <Link className="btn btn-gold" to="/events">Découvrir les événements</Link>
              <Link className="btn btn-ghost" to="/organize">Organiser mon événement</Link>
            </div>
            <form className="hero-search" onSubmit={(e) => { e.preventDefault(); nav(`/events?q=${encodeURIComponent(q)}`); }}>
              <input className="input" placeholder="Concert, conférence, ville..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un événement" />
              <button className="btn btn-gold" type="submit">Rechercher</button>
            </form>
          </div>
          <HeroTickets />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><h2>Les événements populaires</h2><p>Ceux que tout le monde réserve en ce moment.</p></div>
            <Link className="link" to="/events">Tout voir</Link>
          </div>
          <EventGrid state={popular} emptyTitle="Les premiers événements arrivent" emptyText="Soyez le premier à publier le vôtre." />
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="section-head"><div><h2>Explorer par catégorie</h2></div></div>
          <div className="cats">
            {CATEGORIES.map((c) => (
              <Link key={c.id} to={`/events?category=${c.id}`} className="cat">
                <span className="glyph">{c.glyph}</span>
                <span>{c.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><h2>Les événements à venir</h2><p>Triés par date, du plus proche au plus lointain.</p></div>
            <Link className="link" to="/events">Voir le calendrier complet</Link>
          </div>
          <EventGrid state={upcoming} emptyTitle="Aucun événement à venir" emptyText="Revenez bientôt ou publiez le vôtre." />
        </div>
      </section>

      <section className="band-paper section">
        <div className="container">
          <div className="section-head"><div><h2>Vendre vos billets en quatre étapes</h2><p className="muted">Sans compétence technique, depuis votre téléphone.</p></div></div>
          <div className="steps">
            <div className="step"><h3>Créez votre événement</h3><p className="muted">Titre, affiche, lieu, date, places et votre lien de paiement.</p></div>
            <div className="step"><h3>Concevez vos billets</h3><p className="muted">Logo, couleurs, polices et QR code dans l'éditeur intégré.</p></div>
            <div className="step"><h3>Faites valider</h3><p className="muted">Notre équipe contrôle chaque événement avant sa publication.</p></div>
            <div className="step"><h3>Encaissez et contrôlez</h3><p className="muted">Confirmez les paiements reçus, puis scannez les billets à l'entrée.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><div><h2>Recommandés pour vous</h2></div></div>
          <EventGrid state={recommended} emptyTitle="Rien à recommander pour l'instant" />
        </div>
      </section>

      {organizers.data?.length > 0 && (
        <section className="section tight">
          <div className="container">
            <div className="section-head"><div><h2>Organisateurs populaires</h2></div></div>
            <div className="grid cols-3">
              {organizers.data.map((o) => (
                <div key={o.id} className="org">
                  <div className="avatar" aria-hidden="true">{(o.name || '?')[0].toUpperCase()}</div>
                  <strong>{o.name}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <h2>Prêt à donner à votre événement le public qu'il mérite ?</h2>
            <p className="muted" style={{ maxWidth: 560, margin: '0 auto 24px' }}>Inscrivez-vous avec Google, ajoutez votre lien de paiement et publiez en quelques minutes.</p>
            <Link className="btn btn-gold" to="/organize">Organiser mon événement</Link>
          </div>
        </div>
      </section>
    </>
  );
}
