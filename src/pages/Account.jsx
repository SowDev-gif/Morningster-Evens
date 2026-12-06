import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { formatDate, formatPrice } from '../lib/format';
import { parseDesign } from '../lib/ticketDesign';
import { downloadPdf, downloadPng } from '../lib/exportTicket';
import TicketCanvas, { FitTicket } from '../components/TicketCanvas';
import { Badge, Empty, ErrorNotice, OrderStatusBadge, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

function TicketCard({ t }) {
  const node = useRef(null);
  const toast = useToast();
  const design = parseDesign(t.designJson, t.kind);
  const values = { event: t.eventTitle, date: formatDate(t.eventStart), venue: t.venue, price: formatPrice(t.price), type: t.ticketTypeName, code: t.code, buyer: t.holderName || '' };
  const run = (fn) => fn().catch(() => toast("Échec de l'export du billet.", 'bad'));
  const file = `billet-${t.code}`;
  return (
    <div className="ticket-card">
      <div className="ticket-wrap">
        <FitTicket design={design}>{() => <TicketCanvas design={design} values={values} qrPayload={t.qrPayload} innerRef={node} />}</FitTicket>
      </div>
      <div className="row between">
        <div>
          <div className="codebox">{t.code}</div>
          <span className="hint">Code à donner à l'entrée si le scan échoue</span>
        </div>
        {t.status === 'USED' ? <Badge tone="muted">Déjà utilisé {t.usedAt ? `le ${formatDate(t.usedAt)}` : ''}</Badge> : <Badge tone="ok">Valide</Badge>}
      </div>
      <div className="row">
        <button className="btn btn-ghost btn-sm" onClick={() => run(() => downloadPng(node.current, file))}>Télécharger en PNG</button>
        <button className="btn btn-ghost btn-sm" onClick={() => run(() => downloadPdf(node.current, design.w, design.h, file))}>Télécharger en PDF</button>
        <Link className="btn btn-ghost btn-sm" to={`/events/${t.eventId}`}>Voir l'événement</Link>
      </div>
    </div>
  );
}

export default function Account() {
  const [tab, setTab] = useState('tickets');
  const tickets = useAsync(() => api.get('/api/me/tickets'));
  const orders = useAsync(() => api.get('/api/orders', { size: 30 }));
  const now = Date.now();
  const list = tickets.data || [];
  const upcoming = list.filter((t) => new Date(t.eventStart).getTime() >= now - 86400000);
  const past = list.filter((t) => !upcoming.includes(t));

  return (
    <div className="container section tight">
      <h1 style={{ fontSize: '2.4rem' }}>Mon espace</h1>
      <div className="tabs" role="tablist">
        <button role="tab" className={'tab' + (tab === 'tickets' ? ' on' : '')} onClick={() => setTab('tickets')}>Mes billets</button>
        <button role="tab" className={'tab' + (tab === 'orders' ? ' on' : '')} onClick={() => setTab('orders')}>Historique d'achats</button>
      </div>

      {tab === 'tickets' && (
        tickets.loading && !tickets.data ? <Spinner /> : tickets.error ? <ErrorNotice error={tickets.error} /> : list.length === 0 ? (
          <Empty title="Vous n'avez pas encore de billet"><p>Vos billets apparaissent ici dès que l'organisateur a confirmé votre paiement.</p><Link className="btn btn-gold" to="/events">Découvrir les événements</Link></Empty>
        ) : (
          <>
            <h2 style={{ fontSize: '1.4rem' }}>Événements à venir</h2>
            <div className="grid cols-2" style={{ marginBottom: 40 }}>{upcoming.length ? upcoming.map((t) => <TicketCard key={t.id} t={t} />) : <p className="muted">Aucun événement à venir.</p>}</div>
            {past.length > 0 && (<><h2 style={{ fontSize: '1.4rem' }}>Événements passés</h2><div className="grid cols-2">{past.map((t) => <TicketCard key={t.id} t={t} />)}</div></>)}
          </>
        )
      )}

      {tab === 'orders' && (
        orders.loading && !orders.data ? <Spinner /> : !orders.data?.content?.length ? <Empty title="Aucun achat pour l'instant" /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Commande</th><th>Événement</th><th>Montant</th><th>Statut</th><th>Date</th></tr></thead>
              <tbody>
                {orders.data.content.map((o) => (
                  <tr key={o.id}>
                    <td><Link className="link" to={`/orders/${o.reference}`}>{o.reference}</Link></td>
                    <td>{o.eventTitle}</td><td>{formatPrice(o.total)}</td>
                    <td><OrderStatusBadge status={o.status} /></td><td>{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
