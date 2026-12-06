import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { formatPrice } from '../lib/format';
import { ErrorNotice, FieldError, OrderStatusBadge, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

/** Paiement direct à l'organisateur : 1) payer sur son lien, 2) déclarer la transaction, 3) attendre sa confirmation. */
export default function OrderPage() {
  const { reference } = useParams();
  const toast = useToast();
  const { data: o, error, reload, loading } = useAsync(() => api.get('/api/orders/' + reference), [reference]);
  const [form, setForm] = useState({ transactionRef: '', payerPhone: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (o?.status === 'AWAITING_CONFIRMATION' || o?.status === 'PENDING') {
      const t = setInterval(reload, 8000);
      return () => clearInterval(t);
    }
    return undefined;
  }, [o?.status]); // eslint-disable-line

  if (loading && !o) return <Spinner />;
  if (error) return <div className="container narrow section"><ErrorNotice error={error} /></div>;

  const declare = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await api.post(`/api/orders/${reference}/declare-payment`, { transactionRef: form.transactionRef, payerPhone: form.payerPhone || null });
      toast("Paiement déclaré. L'organisateur va le vérifier.");
      reload();
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };

  const mockConfirm = async () => {
    try { await api.post(`/api/dev/payments/${reference}/confirm`); reload(); } catch (x) { toast(x.message, 'bad'); }
  };

  const paid = o.status === 'PAID';
  const waiting = o.status === 'AWAITING_CONFIRMATION';
  const pending = o.status === 'PENDING';
  const direct = o.provider === 'DIRECT';

  return (
    <div className="container narrow section">
      <div className="row between" style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Commande {o.reference}</h1>
        <OrderStatusBadge status={o.status} />
      </div>
      <p className="muted">{o.eventTitle}, {o.items.map((i) => `${i.quantity} × ${i.ticketTypeName}`).join(', ')}. Total : <strong className="gold">{formatPrice(o.total)}</strong></p>

      {paid && (
        <div className="notice ok">
          <strong>Paiement confirmé.</strong> Vos billets sont prêts, avec leur QR code.
          <div style={{ marginTop: 12 }}><Link className="btn btn-gold" to="/account">Voir mes billets</Link></div>
        </div>
      )}
      {o.status === 'FAILED' && (
        <div className="notice bad">
          <strong>Paiement non confirmé.</strong> {o.rejectionReason && <>Motif de l'organisateur : {o.rejectionReason}. </>}Les places ont été libérées : vous pouvez refaire une commande.
        </div>
      )}
      {o.status === 'EXPIRED' && <div className="notice bad">Cette commande a expiré et les places ont été libérées. Si vous avez déjà payé, déclarez votre paiement ci-dessous : l'organisateur pourra encore le confirmer.</div>}
      {o.status === 'REFUND_REQUIRED' && <div className="notice bad">Votre paiement a été reçu mais les places ne sont plus disponibles. Contactez l'organisateur pour un remboursement.</div>}

      {direct && (pending || o.status === 'EXPIRED' || waiting) && (
        <div className="pay-steps">
          <div className={'pay-step ' + (pending ? 'active' : 'done')}>
            <div className="n">1</div>
            <div>
              <h3>Payez l'organisateur</h3>
              <p className="muted">Payez exactement <strong className="gold">{formatPrice(o.total)}</strong> avec le lien ci-dessous et gardez la référence de votre transaction.</p>
              {o.paymentInstructions && <div className="notice" style={{ whiteSpace: 'pre-wrap' }}>{o.paymentInstructions}</div>}
              <p className="hint">Indiquez {o.reference} en commentaire du paiement si le service le permet.</p>
              {o.paymentUrl ? <a className="btn btn-gold" href={o.paymentUrl} target="_blank" rel="noopener noreferrer">Ouvrir le lien de paiement</a> : <p className="err">Lien de paiement indisponible. Contactez l'organisateur.</p>}
            </div>
          </div>

          <div className={'pay-step ' + (pending || o.status === 'EXPIRED' ? 'active' : 'done')}>
            <div className="n">2</div>
            <div>
              <h3>Déclarez votre paiement</h3>
              {waiting ? (
                <p className="muted">Transaction <span className="codebox">{o.paymentReference}</span> déclarée. Elle ne peut servir qu'une seule fois.</p>
              ) : (
                <form onSubmit={declare}>
                  <div className="field">
                    <label htmlFor="tx">Référence de la transaction</label>
                    <input id="tx" className="input" required minLength={4} maxLength={64} value={form.transactionRef} onChange={(e) => setForm({ ...form, transactionRef: e.target.value })} placeholder="Ex. T250612.1234.A56789" />
                    <FieldError errors={err?.errors} name="transactionRef" />
                  </div>
                  <div className="field">
                    <label htmlFor="ph">Numéro utilisé pour payer (facultatif)</label>
                    <input id="ph" className="input" maxLength={30} value={form.payerPhone} onChange={(e) => setForm({ ...form, payerPhone: e.target.value })} placeholder="+221 77 000 00 00" />
                  </div>
                  <ErrorNotice error={err} />
                  <button className="btn btn-gold" disabled={busy}>{busy ? 'Envoi...' : "J'ai payé"}</button>
                </form>
              )}
            </div>
          </div>

          <div className={'pay-step ' + (waiting ? 'active' : '')}>
            <div className="n">3</div>
            <div>
              <h3>L'organisateur confirme</h3>
              <p className="muted">{waiting ? "L'organisateur vérifie la réception du paiement sur son compte. Cette page se met à jour toute seule, et vous recevrez un email." : 'Vos billets sont générés dès que l’organisateur a confirmé avoir reçu l’argent.'}</p>
            </div>
          </div>
        </div>
      )}

      {o.provider === 'MOCK' && pending && import.meta.env.VITE_ENABLE_MOCK_PAYMENT === 'true' && (
        <div className="card" style={{ marginTop: 20 }}><p className="muted">Mode développement : simuler un paiement réussi.</p><button className="btn btn-ghost" onClick={mockConfirm}>Simuler le paiement</button></div>
      )}
    </div>
  );
}
