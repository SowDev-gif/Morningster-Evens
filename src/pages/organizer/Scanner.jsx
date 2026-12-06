import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { formatDate } from '../../lib/format';
import { Empty, ErrorNotice, Spinner, Badge } from '../../components/ui';

const LABEL = { VALID_ENTRY: 'Entrée validée', ALREADY_USED: 'Billet déjà utilisé', WRONG_EVENT: 'Autre événement', INVALID: 'Billet invalide', CANCELLED: 'Billet annulé' };

export default function Scanner() {
  const events = useAsync(() => api.get('/api/organizer/events', { size: 50 }));
  const [eventId, setEventId] = useState('');
  const [mode, setMode] = useState('camera');
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [camErr, setCamErr] = useState('');
  const [busy, setBusy] = useState(false);
  const last = useRef({ text: '', at: 0 });
  const handler = useRef(null);

  const validate = async (text, method) => {
    if (!eventId || busy) return;
    setBusy(true);
    try {
      const r = await api.post('/api/scan/validate', { eventId: Number(eventId), code: text, method });
      setResult(r);
      setHistory((h) => [{ ...r, at: new Date().toISOString(), code: r.ticket?.code || text.slice(0, 20) }, ...h].slice(0, 30));
      if (navigator.vibrate) navigator.vibrate(r.result === 'VALID_ENTRY' ? 80 : [120, 60, 120]);
    } catch (e) { setResult({ result: 'INVALID', message: e.message }); } finally { setBusy(false); }
  };
  handler.current = (text) => {
    const now = Date.now();
    if (text === last.current.text && now - last.current.at < 4000) return; // évite les doubles lectures du même QR
    last.current = { text, at: now };
    validate(text, 'QR');
  };

  useEffect(() => {
    if (mode !== 'camera' || !eventId) return undefined;
    setCamErr('');
    const scanner = new Html5Qrcode('qr-reader');
    const starting = scanner
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, (t) => handler.current(t), () => {})
      .catch(() => setCamErr("Caméra indisponible. Autorisez l'accès à la caméra ou utilisez la saisie manuelle."));
    return () => {
      starting.then(() => scanner.stop()).catch(() => {}).finally(() => { try { scanner.clear(); } catch { /* déjà nettoyé */ } });
    };
  }, [mode, eventId]);

  const submitManual = (e) => { e.preventDefault(); if (code.trim()) { validate(code.trim(), 'MANUAL'); setCode(''); } };
  const approved = (events.data?.content || []).filter((e) => e.status === 'APPROVED');
  const tone = result ? (result.result === 'VALID_ENTRY' ? 'ok' : 'bad') : '';

  return (
    <div className="container narrow section tight">
      <h1 style={{ fontSize: '2.2rem' }}>Contrôle des entrées</h1>
      {events.loading && !events.data ? <Spinner /> : events.error ? <ErrorNotice error={events.error} /> : !approved.length ? (
        <Empty title="Aucun événement approuvé">Vous pourrez scanner les billets dès qu'un de vos événements sera validé.</Empty>
      ) : (
        <>
          <div className="field"><label htmlFor="ev">Événement à contrôler</label>
            <select id="ev" className="select" value={eventId} onChange={(e) => { setEventId(e.target.value); setResult(null); }}>
              <option value="">Choisir un événement...</option>{approved.map((e) => <option key={e.id} value={e.id}>{e.title} ({formatDate(e.startAt, false)})</option>)}
            </select>
          </div>
          {eventId && (
            <>
              <div className="tabs" role="tablist">
                <button role="tab" className={'tab' + (mode === 'camera' ? ' on' : '')} onClick={() => setMode('camera')}>Scanner le QR code</button>
                <button role="tab" className={'tab' + (mode === 'manual' ? ' on' : '')} onClick={() => setMode('manual')}>Saisir le code</button>
              </div>
              {mode === 'camera' ? (
                <>{camErr && <div className="notice bad">{camErr}</div>}<div id="qr-reader" /></>
              ) : (
                <form onSubmit={submitManual} className="card">
                  <div className="field"><label htmlFor="code">Code du billet</label><input id="code" className="input codebox" autoFocus autoComplete="off" autoCapitalize="characters" placeholder="K7QM-2XPA-9TRB" value={code} onChange={(e) => setCode(e.target.value)} /></div>
                  <button className="btn btn-gold btn-block" disabled={busy}>Valider l'entrée</button>
                </form>
              )}
              {result && (
                <div className={'scan-result ' + tone} style={{ marginTop: 20 }} role="status">
                  <div className="big">{LABEL[result.result] || result.result}</div>
                  <p style={{ margin: 0 }}>{result.message}</p>
                  {result.ticket && <p className="muted" style={{ margin: '10px 0 0' }}>{result.ticket.buyerName}, {result.ticket.ticketTypeName}</p>}
                  {result.result === 'ALREADY_USED' && result.usedAt && <p className="muted" style={{ margin: '4px 0 0' }}>Première entrée le {formatDate(result.usedAt)}</p>}
                </div>
              )}
              {history.length > 0 && (
                <>
                  <h3 style={{ marginTop: 32 }}>Dernières lectures</h3>
                  <div className="table-wrap"><table><tbody>
                    {history.map((h, i) => <tr key={i}><td>{new Date(h.at).toLocaleTimeString('fr-FR')}</td><td className="codebox" style={{ fontSize: '.85rem' }}>{h.code}</td><td><Badge tone={h.result === 'VALID_ENTRY' ? 'ok' : 'bad'}>{LABEL[h.result] || h.result}</Badge></td></tr>)}
                  </tbody></table></div>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
