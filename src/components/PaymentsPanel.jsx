import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { formatDate, formatPrice } from '../lib/format';
import { Empty, ErrorNotice, Pager, Spinner } from './ui';
import { useToast } from './Toast';

/** Paiements déclarés par les clients : l'organisateur confirme (billets émis) ou refuse (places libérées). */
export default function PaymentsPanel({ onChange }) {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useAsync(() => api.get('/api/organizer/pending-payments', { page, size: 10 }), [page]);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(null);

  const done = () => { reload(); onChange?.(); };
  const confirm = async (o) => {
    if (!window.confirm(`Confirmez-vous avoir reçu ${formatPrice(o.total)} (transaction ${o.paymentReference}) sur votre compte ? Les billets seront envoyés au client.`)) return;
    setBusy(o.id);
    try { await api.post(`/api/organizer/orders/${o.id}/confirm-payment`); toast('Paiement confirmé, billets envoyés.'); done(); }
    catch (e) { toast(e.message, 'bad'); } finally { setBusy(null); }
  };
  const reject = async (e) => {
    e.preventDefault(); setBusy(rejecting);
    try { await api.post(`/api/organizer/orders/${rejecting}/reject-payment`, { reason }); toast('Paiement refusé, places libérées.'); setRejecting(null); setReason(''); done(); }
    catch (x) { toast(x.message, 'bad'); } finally { setBusy(null); }
  };

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorNotice error={error} />;
  if (!data.content.length) return <Empty title="Aucun paiement à confirmer"><p>Quand un client déclare avoir payé, il apparaît ici avec sa référence de transaction.</p></Empty>;

  return (
    <>
      <div className="notice">Comparez la référence et le montant avec votre application Wave / Orange Money avant de confirmer. Une référence ne peut servir qu'une fois.</div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Commande</th><th>Acheteur</th><th>Montant à recevoir</th><th>Référence transaction</th><th>Déclaré le</th><th /></tr></thead>
          <tbody>
            {data.content.map((o) => (
              <tr key={o.id}>
                <td><strong>{o.reference}</strong><div className="hint">{o.eventTitle}</div></td>
                <td>{o.buyerName}<div className="hint">{o.buyerEmail}{o.payerPhone ? `, ${o.payerPhone}` : ''}</div></td>
                <td className="gold"><strong>{formatPrice(o.total)}</strong></td>
                <td><span className="codebox" style={{ fontSize: '.9rem' }}>{o.paymentReference}</span></td>
                <td>{formatDate(o.declaredAt)}</td>
                <td>
                  {rejecting === o.id ? (
                    <form onSubmit={reject} className="row">
                      <input className="input" style={{ minWidth: 200 }} required placeholder="Motif du refus" value={reason} onChange={(e) => setReason(e.target.value)} />
                      <button className="btn btn-danger btn-sm" disabled={busy === o.id}>Refuser</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejecting(null)}>Annuler</button>
                    </form>
                  ) : (
                    <div className="row">
                      <button className="btn btn-gold btn-sm" disabled={busy === o.id} onClick={() => confirm(o)}>Confirmer la réception</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setRejecting(o.id); setReason(''); }}>Refuser</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
    </>
  );
}
