import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { formatDate, formatPrice } from '../../lib/format';
import { EventStatusBadge, Empty, ErrorNotice, SalesChart, Spinner } from '../../components/ui';
import PaymentsPanel from '../../components/PaymentsPanel';
import { useToast } from '../../components/Toast';

export default function Dashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const stats = useAsync(() => api.get('/api/organizer/dashboard'));
  const events = useAsync(() => api.get('/api/organizer/events', { size: 50 }));
  const pending = useAsync(() => api.get('/api/organizer/pending-payments', { size: 1 }));
  const waiting = pending.data?.totalElements || 0;

  const toggle = async (e) => {
    try { await api.post(`/api/organizer/events/${e.id}/${e.published ? 'unpublish' : 'publish'}`); toast(e.published ? 'Événement dépublié.' : 'Événement publié.'); events.reload(); }
    catch (x) { toast(x.message, 'bad'); }
  };
  const remove = async (e) => {
    if (!window.confirm(`Supprimer « ${e.title} » ? Si des commandes existent, l'événement sera annulé au lieu d'être supprimé.`)) return;
    try { await api.del(`/api/organizer/events/${e.id}`); toast('Événement supprimé.'); events.reload(); }
    catch (x) { toast(x.message, 'bad'); }
  };

  const s = stats.data;
  return (
    <div className="container section tight">
      <div className="row between" style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '2.4rem', margin: 0 }}>Espace organisateur</h1>
        <div className="row">
          <Link className="btn btn-ghost" to="/organizer/scan">Scanner les billets</Link>
          <Link className="btn btn-gold" to="/organizer/events/new">Créer un événement</Link>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" className={'tab' + (tab === 'overview' ? ' on' : '')} onClick={() => setTab('overview')}>Vue d'ensemble</button>
        <button role="tab" className={'tab' + (tab === 'payments' ? ' on' : '')} onClick={() => setTab('payments')}>Paiements à confirmer{waiting ? ` (${waiting})` : ''}</button>
      </div>

      {tab === 'payments' && <PaymentsPanel onChange={() => { pending.reload(); stats.reload(); }} />}

      {tab === 'overview' && (
        <>
          {waiting > 0 && <div className="notice">{waiting} paiement{waiting > 1 ? 's' : ''} attend{waiting > 1 ? 'ent' : ''} votre confirmation. <button className="link" onClick={() => setTab('payments')}>Les vérifier maintenant</button></div>}
          {stats.loading && !s ? <Spinner /> : stats.error ? <ErrorNotice error={stats.error} /> : (
            <>
              <div className="stats">
                <div className="stat"><div className="v">{s.ticketsSold}</div><div className="l">Billets vendus</div></div>
                <div className="stat"><div className="v">{formatPrice(s.grossRevenue)}</div><div className="l">Revenus générés</div></div>
                <div className="stat"><div className="v">{s.ticketsSold}</div><div className="l">Participants</div></div>
                <div className="stat"><div className="v">{s.ticketsAvailable}</div><div className="l">Billets disponibles</div></div>
                <div className="stat"><div className="v">{s.checkedIn}</div><div className="l">Entrées validées</div></div>
              </div>
              <div className="card" style={{ marginBottom: 32 }}><h3>Ventes par jour</h3><SalesChart days={s.salesByDay} /></div>
            </>
          )}
          <h2 style={{ fontSize: '1.6rem' }}>Mes événements</h2>
          {events.loading && !events.data ? <Spinner /> : !events.data?.content?.length ? (
            <Empty title="Vous n'avez pas encore d'événement"><p>Créez-le, concevez vos billets et soumettez-le à validation.</p><Link className="btn btn-gold" to="/organizer/events/new">Créer mon premier événement</Link></Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Événement</th><th>Date</th><th>Statut</th><th>Visibilité</th><th /></tr></thead>
                <tbody>
                  {events.data.content.map((e) => (
                    <tr key={e.id}>
                      <td><Link className="link" to={`/organizer/events/${e.id}`}>{e.title}</Link><div className="hint">{e.venue}, {e.city}</div>{e.status === 'REJECTED' && e.rejectionReason && <div className="err">Refusé : {e.rejectionReason}</div>}</td>
                      <td>{formatDate(e.startAt)}</td>
                      <td><EventStatusBadge status={e.status} /></td>
                      <td>{e.published ? 'Publié' : 'Masqué'}</td>
                      <td><div className="row">
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${e.id}`}>Gérer</Link>
                        {e.status !== 'CANCELLED' && <button className="btn btn-ghost btn-sm" onClick={() => toggle(e)}>{e.published ? 'Dépublier' : 'Publier'}</button>}
                        <button className="btn btn-danger btn-sm" onClick={() => remove(e)}>Supprimer</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
