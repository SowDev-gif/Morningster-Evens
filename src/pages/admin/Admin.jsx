import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { CATEGORIES, EVENT_STATUS, ORDER_STATUS, categoryLabel, formatDate, formatPrice } from '../../lib/format';
import { Badge, Empty, ErrorNotice, EventStatusBadge, OrderStatusBadge, Pager, Spinner } from '../../components/ui';
import PaymentsPanel from '../../components/PaymentsPanel';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../lib/auth';

function Overview() {
  const { data: s, loading, error } = useAsync(() => api.get('/api/admin/stats'));
  if (loading && !s) return <Spinner />;
  if (error) return <ErrorNotice error={error} />;
  const items = [
    [s.users, 'Utilisateurs'], [s.organizers, 'Organisateurs'], [s.eventsPending, 'Événements à valider'], [s.eventsApproved, 'Événements approuvés'],
    [s.ticketsSold, 'Billets vendus'], [formatPrice(s.grossVolume), 'Volume de ventes'], [formatPrice(s.commissionsEarned), 'Commissions Morningstar'], [s.openReports, 'Signalements ouverts'],
  ];
  return <div className="stats">{items.map(([v, l]) => <div className="stat" key={l}><div className="v">{v}</div><div className="l">{l}</div></div>)}</div>;
}

function EventsPanel({ initialStatus = '' }) {
  const toast = useToast();
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useAsync(() => api.get('/api/admin/events', { status, page, size: 15 }), [status, page]);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const act = async (fn, ok) => { try { await fn(); toast(ok); reload(); } catch (x) { toast(x.message, 'bad'); } };
  const approve = (e) => act(() => api.post(`/api/admin/events/${e.id}/approve`), 'Événement approuvé.');
  const reject = (e) => { e.preventDefault(); act(() => api.post(`/api/admin/events/${rejecting}/reject`, { reason }), 'Événement refusé.').then(() => { setRejecting(null); setReason(''); }); };
  const commission = (e) => {
    const v = window.prompt(`Commission (%) pour « ${e.title} » :`, '10');
    if (v !== null && v !== '') act(() => api.put(`/api/admin/events/${e.id}/commission`, { percent: Number(v) }), 'Commission mise à jour.');
  };

  return (
    <>
      <div className="chips" style={{ marginBottom: 16 }}>
        {[['', 'Tous'], ...Object.entries(EVENT_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => <button key={k} className={'chip' + (status === k ? ' on' : '')} onClick={() => { setStatus(k); setPage(0); }}>{l}</button>)}
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorNotice error={error} /> : !data.content.length ? <Empty title="Aucun événement dans cette catégorie" /> : (
        <>
          <div className="table-wrap"><table>
            <thead><tr><th>Événement</th><th>Organisateur</th><th>Date</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {data.content.map((e) => (
                <tr key={e.id}>
                  <td><Link className="link" to={`/events/${e.id}`}>{e.title}</Link><div className="hint">{categoryLabel(e.category)}, {e.venue}, {e.city}</div>{e.paymentLink ? <div className="hint">Lien de paiement : {e.paymentLink}</div> : <div className="err">Pas de lien de paiement</div>}</td>
                  <td>{e.organizer?.name}</td><td>{formatDate(e.startAt)}</td><td><EventStatusBadge status={e.status} /></td>
                  <td>
                    {rejecting === e.id ? (
                      <form onSubmit={reject} className="row"><input className="input" style={{ minWidth: 200 }} required placeholder="Motif du refus" value={reason} onChange={(x) => setReason(x.target.value)} /><button className="btn btn-danger btn-sm">Refuser</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejecting(null)}>Annuler</button></form>
                    ) : (
                      <div className="row">
                        {e.status !== 'APPROVED' && e.status !== 'CANCELLED' && <button className="btn btn-gold btn-sm" onClick={() => approve(e)}>Approuver</button>}
                        {e.status !== 'REJECTED' && e.status !== 'CANCELLED' && <button className="btn btn-ghost btn-sm" onClick={() => { setRejecting(e.id); setReason(''); }}>Refuser</button>}
                        <button className="btn btn-ghost btn-sm" onClick={() => commission(e)}>Commission</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}

function UsersPanel() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useAsync(() => api.get('/api/admin/users', { q, role, page, size: 20 }), [q, role, page]);
  const act = async (fn, ok) => { try { await fn(); toast(ok); reload(); } catch (x) { toast(x.message, 'bad'); } };
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="Rechercher un nom ou un email" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <select className="select" style={{ maxWidth: 200 }} value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }}>
          <option value="">Tous les rôles</option><option value="CLIENT">Clients</option><option value="ORGANISATEUR">Organisateurs</option><option value="ADMIN">Administrateurs</option>
        </select>
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorNotice error={error} /> : (
        <>
          <div className="table-wrap"><table>
            <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Compte</th><th /></tr></thead>
            <tbody>
              {data.content.map((u) => (
                <tr key={u.id}>
                  <td>{u.fullName || '(sans nom)'}<div className="hint">{u.email}{u.organizationName ? `, ${u.organizationName}` : ''}</div></td>
                  <td>
                    <select className="select" style={{ minWidth: 150 }} value={u.role} disabled={u.id === me.id} onChange={(e) => act(() => api.put(`/api/admin/users/${u.id}/role`, { role: e.target.value }), 'Rôle modifié.')}>
                      <option value="CLIENT">Client</option><option value="ORGANISATEUR">Organisateur</option><option value="ADMIN">Administrateur</option>
                    </select>
                  </td>
                  <td>{u.enabled ? <Badge tone="ok">Actif</Badge> : <Badge tone="bad">Suspendu</Badge>}</td>
                  <td>{u.id !== me.id && <button className={'btn btn-sm ' + (u.enabled ? 'btn-danger' : 'btn-ghost')} onClick={() => act(() => api.patch(`/api/admin/users/${u.id}/enabled`, { enabled: !u.enabled }), u.enabled ? 'Compte suspendu.' : 'Compte réactivé.')}>{u.enabled ? 'Suspendre' : 'Réactiver'}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}

function TransactionsPanel() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useAsync(() => api.get('/api/admin/transactions', { status, page, size: 20 }), [status, page]);
  const refund = async (o) => {
    if (!window.confirm(`Rembourser la commande ${o.reference} (${formatPrice(o.total)}) ? Les billets seront annulés. Le remboursement de l'argent se fait ensuite auprès de l'organisateur.`)) return;
    try { await api.post(`/api/admin/orders/${o.id}/refund`); toast('Commande remboursée, billets annulés.'); reload(); } catch (x) { toast(x.message, 'bad'); }
  };
  return (
    <>
      <div className="chips" style={{ marginBottom: 16 }}>
        {[['', 'Toutes'], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => <button key={k} className={'chip' + (status === k ? ' on' : '')} onClick={() => { setStatus(k); setPage(0); }}>{l}</button>)}
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorNotice error={error} /> : !data.content.length ? <Empty title="Aucune transaction" /> : (
        <>
          <div className="table-wrap"><table>
            <thead><tr><th>Commande</th><th>Acheteur</th><th>Montant</th><th>Commission</th><th>Statut</th><th>Date</th><th /></tr></thead>
            <tbody>
              {data.content.map((o) => (
                <tr key={o.id}>
                  <td>{o.reference}<div className="hint">{o.eventTitle}</div></td><td>{o.buyerName}<div className="hint">{o.buyerEmail}</div></td>
                  <td>{formatPrice(o.total)}</td><td>{formatPrice(o.commission)}</td><td><OrderStatusBadge status={o.status} /></td><td>{formatDate(o.createdAt)}</td>
                  <td>{(o.status === 'PAID' || o.status === 'REFUND_REQUIRED') && <button className="btn btn-danger btn-sm" onClick={() => refund(o)}>Rembourser</button>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}

function ReportsPanel() {
  const toast = useToast();
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useAsync(() => api.get('/api/admin/reports', { status, page, size: 20 }), [status, page]);
  const resolve = async (r) => { try { await api.post(`/api/admin/reports/${r.id}/resolve`); toast('Signalement traité.'); reload(); } catch (x) { toast(x.message, 'bad'); } };
  return (
    <>
      <div className="chips" style={{ marginBottom: 16 }}>
        {[['OPEN', 'Ouverts'], ['RESOLVED', 'Traités'], ['', 'Tous']].map(([k, l]) => <button key={l} className={'chip' + (status === k ? ' on' : '')} onClick={() => { setStatus(k); setPage(0); }}>{l}</button>)}
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorNotice error={error} /> : !data.content.length ? <Empty title="Aucun signalement" /> : (
        <><div className="table-wrap"><table>
          <thead><tr><th>Événement</th><th>Motif</th><th>Signalé par</th><th>Date</th><th /></tr></thead>
          <tbody>{data.content.map((r) => <tr key={r.id}><td><Link className="link" to={`/events/${r.eventId}`}>{r.eventTitle}</Link></td><td style={{ maxWidth: 360 }}>{r.reason}</td><td>{r.reporterEmail}</td><td>{formatDate(r.createdAt)}</td><td>{r.status === 'OPEN' ? <button className="btn btn-ghost btn-sm" onClick={() => resolve(r)}>Marquer comme traité</button> : <Badge tone="ok">Traité</Badge>}</td></tr>)}</tbody>
        </table></div><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>
      )}
    </>
  );
}

const TABS = [['overview', "Vue d'ensemble"], ['pending', 'Événements à valider'], ['events', 'Tous les événements'], ['payments', 'Paiements à confirmer'], ['transactions', 'Transactions'], ['users', 'Utilisateurs'], ['reports', 'Signalements']];

export default function Admin() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="container section tight">
      <h1 style={{ fontSize: '2.4rem' }}>Administration</h1>
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'overview' && <Overview />}
      {tab === 'pending' && <EventsPanel key="pending" initialStatus="PENDING" />}
      {tab === 'events' && <EventsPanel key="all" />}
      {tab === 'payments' && <PaymentsPanel />}
      {tab === 'transactions' && <TransactionsPanel />}
      {tab === 'users' && <UsersPanel />}
      {tab === 'reports' && <ReportsPanel />}
    </div>
  );
}
