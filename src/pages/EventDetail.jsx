import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, assetUrl } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useAuth } from '../lib/auth';
import { categoryLabel, formatDate, formatPrice, kindLabel } from '../lib/format';
import { ErrorNotice, EventStatusBadge, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

const MAX_PER_ORDER = 10;

function sellable(t) {
  const now = Date.now();
  if (t.available <= 0) return 'Épuisé';
  if (!t.salesEnabled) return 'Ventes fermées';
  if (t.saleStart && now < new Date(t.saleStart).getTime()) return `Ouverture le ${formatDate(t.saleStart, false)}`;
  if (t.saleEnd && now > new Date(t.saleEnd).getTime()) return 'Ventes terminées';
  return null;
}

export default function EventDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data: ev, loading, error } = useAsync(() => api.get('/api/events/' + id), [id, user?.id]);
  const [qty, setQty] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const idemKey = useRef(crypto.randomUUID());

  useEffect(() => { idemKey.current = crypto.randomUUID(); }, [qty]);

  if (loading && !ev) return <Spinner />;
  if (error) return <div className="container narrow section"><ErrorNotice error={error} /><Link className="link" to="/events">Retour aux événements</Link></div>;

  const types = ev.ticketTypes;
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const total = types.reduce((s, t) => s + (qty[t.id] || 0) * Number(t.price), 0);
  const change = (t, delta) => {
    const cur = qty[t.id] || 0;
    const next = Math.max(0, Math.min(cur + delta, t.available));
    if (delta > 0 && count >= MAX_PER_ORDER) return;
    setQty({ ...qty, [t.id]: next });
  };

  const buy = async () => {
    if (!user) return nav(`/login?next=${encodeURIComponent('/events/' + id)}`);
    setBusy(true); setErr(null);
    try {
      const items = Object.entries(qty).filter(([, q]) => q > 0).map(([ticketTypeId, quantity]) => ({ ticketTypeId: Number(ticketTypeId), quantity }));
      const order = await api.post('/api/orders', { items, provider: total === 0 ? 'FREE' : 'DIRECT' }, { headers: { 'Idempotency-Key': idemKey.current } });
      nav(`/orders/${order.reference}`);
    } catch (e) { setErr(e); } finally { setBusy(false); }
  };

  const report = async (e) => {
    e.preventDefault();
    try { await api.post(`/api/events/${id}/report`, { reason }); toast('Signalement envoyé. Merci.'); setReporting(false); setReason(''); }
    catch (x) { toast(x.message, 'bad'); }
  };

  const published = ev.status === 'APPROVED' && ev.published;
  return (
    <>
      <section className="ev-hero">
        <div className="container">
          <div className="row" style={{ marginBottom: 12 }}>
            <span className="badge gold">{categoryLabel(ev.category)}</span>
            {!published && <EventStatusBadge status={ev.status} />}
            {ev.status === 'APPROVED' && !ev.published && <span className="badge muted">Non publié</span>}
          </div>
          <h1 style={{ fontSize: 'clamp(2rem,4.6vw,3.4rem)', margin: 0 }}>{ev.title}</h1>
          <p className="muted" style={{ margin: '8px 0 0' }}>Organisé par {ev.organizer?.name}</p>
        </div>
      </section>
      <div className="container section tight">
        {!published && <div className="notice">Aperçu réservé à l'organisateur : cet événement n'est pas visible du public ({ev.status === 'PENDING' ? 'en attente de validation' : ev.status === 'REJECTED' ? 'refusé' : 'dépublié'}).</div>}
        <div className="ev-layout">
          <div>
            {ev.posterUrl && <div className="ev-poster"><img src={assetUrl(ev.posterUrl)} alt={`Affiche de ${ev.title}`} /></div>}
            <div className="ev-facts">
              <div><b>Date</b><span>{formatDate(ev.startAt)}{ev.endAt ? ` jusqu'à ${formatDate(ev.endAt)}` : ''}</span></div>
              <div><b>Lieu</b><span>{ev.venue}, {ev.city}</span></div>
              {ev.capacity && <div><b>Capacité</b><span>{ev.capacity} places</span></div>}
            </div>
            <h2 style={{ fontSize: '1.5rem' }}>À propos</h2>
            <p style={{ whiteSpace: 'pre-wrap', color: '#d5d0c2', maxWidth: '68ch' }}>{ev.description}</p>
            {user && published && (
              <div style={{ marginTop: 24 }}>
                {reporting ? (
                  <form onSubmit={report} className="card" style={{ maxWidth: 520 }}>
                    <div className="field"><label htmlFor="reason">Pourquoi signalez-vous cet événement ?</label><textarea id="reason" className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} /></div>
                    <div className="row"><button className="btn btn-gold btn-sm">Envoyer le signalement</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setReporting(false)}>Annuler</button></div>
                  </form>
                ) : <button className="link muted" onClick={() => setReporting(true)}>Signaler cet événement</button>}
              </div>
            )}
          </div>

          <aside className="buy card gold-edge">
            <h3>Billets</h3>
            {types.length === 0 && <p className="muted">L'organisateur n'a pas encore ouvert la billetterie.</p>}
            {types.map((t) => {
              const blocked = sellable(t);
              return (
                <div className="tt" key={t.id}>
                  <div>
                    <div className="name">{t.name}</div>
                    <div className="sub">{kindLabel(t.kind)}{!blocked && t.available <= 10 ? `, plus que ${t.available}` : ''}</div>
                    <div className="gold" style={{ fontWeight: 600 }}>{formatPrice(t.price)}</div>
                  </div>
                  {blocked || !published ? <span className="badge muted">{blocked || 'Indisponible'}</span> : (
                    <div className="qty" role="group" aria-label={`Quantité ${t.name}`}>
                      <button onClick={() => change(t, -1)} disabled={!qty[t.id]} aria-label="Retirer un billet">−</button>
                      <span>{qty[t.id] || 0}</span>
                      <button onClick={() => change(t, 1)} disabled={(qty[t.id] || 0) >= t.available || count >= MAX_PER_ORDER} aria-label="Ajouter un billet">+</button>
                    </div>
                  )}
                </div>
              );
            })}
            {count > 0 && (
              <>
                <div className="total"><span>Total ({count} billet{count > 1 ? 's' : ''})</span><span className="gold">{formatPrice(total)}</span></div>
                {total > 0 && <p className="hint">Vous paierez directement l'organisateur via son lien de paiement. Vos billets sont remis dès que l'organisateur a confirmé la réception de l'argent.</p>}
                <ErrorNotice error={err} />
                <button className="btn btn-gold btn-block" disabled={busy} onClick={buy}>{busy ? 'Réservation...' : user ? 'Réserver mes billets' : 'Se connecter pour réserver'}</button>
              </>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
