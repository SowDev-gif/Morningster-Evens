import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { parseDesign, uid } from '../../lib/ticketDesign';
import { downloadPng } from '../../lib/exportTicket';
import TicketCanvas, { FitTicket } from '../../components/TicketCanvas';
import { ErrorNotice, Spinner } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { assetUrl } from '../../lib/api';

const SAMPLE_QR = 'MORNINGSTAR EVENTS\nBillet: K7QM-2XPA-9TRB\nNom: Aminata Diop\nEvenement: Votre événement\nCategorie: VIP\nVerif: apercu';
const MAX_W = 1400;

/** Le billet est dessiné ailleurs (Canva, Photoshop...) : ici on importe l'image et on place le QR code. */
function sketchDesign(src, nw, nh) {
  const k = Math.min(1, MAX_W / nw);
  const w = Math.round(nw * k), h = Math.round(nh * k);
  const size = Math.round(Math.min(w, h) * 0.38);
  return {
    v: 2, w, h, bg: '#ffffff', sketch: true,
    els: [
      { id: uid(), type: 'image', src, x: 0, y: 0, w, h, opacity: 1, locked: true },
      { id: uid(), type: 'qr', x: w - size - Math.round(w * 0.04), y: Math.round((h - size) / 2), w: size, h: size, fg: '#000000', bg: '#ffffff', noResize: true },
    ],
  };
}

function measure(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error("Impossible de lire l'image importée."));
    img.src = assetUrl(url);
  });
}

function Editor({ ev, type }) {
  const toast = useToast();
  const node = useRef(null);
  const fileRef = useRef(null);
  const parsed = parseDesign(type.designJson, type.kind);
  const [design, setDesign] = useState(parsed);
  const [sel, setSel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  const qr = design.els.find((e) => e.type === 'qr');
  const codeEl = design.els.find((e) => e.type === 'text');
  const hasSketch = !!design.sketch;
  const edit = (fn) => { setDesign((d) => fn(d)); setDirty(true); };
  const update = (id, patch) => edit((d) => ({ ...d, els: d.els.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  const importSketch = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await api.upload(file);
      const { w, h } = await measure(url);
      setDesign(sketchDesign(url, w, h)); setSel(null); setDirty(true);
    } catch (x) { toast(x.message, 'bad'); } finally { setBusy(false); }
  };

  const setQrSize = (size) => update(qr.id, {
    w: size, h: size,
    x: Math.max(0, Math.min(qr.x, design.w - size)), y: Math.max(0, Math.min(qr.y, design.h - size)),
  });

  const toggleCode = (on) => edit((d) => {
    const q = d.els.find((e) => e.type === 'qr');
    const rest = d.els.filter((e) => e.type !== 'text');
    if (!on || !q) return { ...d, els: rest };
    const size = Math.max(12, Math.round(q.w * 0.11));
    return { ...d, els: [...rest, { id: uid(), type: 'text', text: '{{code}}', font: 'Space Mono', size, color: '#111111', weight: 700, align: 'center', spacing: 1, x: q.x, y: Math.min(d.h - size - 4, q.y + q.h + 4), w: q.w, h: size + 6 }] };
  });

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/api/organizer/ticket-types/${type.id}`, {
        name: type.name, kind: type.kind, price: type.price, quantity: type.quantity, saleStart: type.saleStart, saleEnd: type.saleEnd,
        salesEnabled: type.salesEnabled, designJson: JSON.stringify(design),
      });
      setDirty(false); toast('Billet enregistré. Chaque acheteur recevra ce modèle avec son QR code.');
    } catch (x) { toast(x.message, 'bad'); } finally { setSaving(false); }
  };
  const reset = async () => {
    if (!window.confirm('Revenir au billet Morningstar par défaut ?')) return;
    try {
      await api.put(`/api/organizer/ticket-types/${type.id}`, { name: type.name, kind: type.kind, price: type.price, quantity: type.quantity, saleStart: type.saleStart, saleEnd: type.saleEnd, salesEnabled: type.salesEnabled, designJson: null });
      window.location.reload();
    } catch (x) { toast(x.message, 'bad'); }
  };
  const preview = () => { setSel(null); setTimeout(() => downloadPng(node.current, `apercu-${type.name}`.replace(/\s+/g, '-').toLowerCase()).catch(() => toast("Échec de l'export de l'aperçu.", 'bad')), 60); };

  return (
    <div className="container section tight" style={{ width: 'min(1300px, 96vw)' }}>
      <Link className="link" to={`/organizer/events/${ev.id}?tab=tickets`}>Retour aux billets de l'événement</Link>
      <div className="row between" style={{ margin: '12px 0 20px' }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Billet « {type.name} »</h1>
        <div className="row">
          {hasSketch && <button className="btn btn-ghost btn-sm" onClick={preview}>Télécharger l'aperçu</button>}
          <button className="btn btn-gold" disabled={saving || !dirty || !hasSketch} onClick={save}>{saving ? 'Enregistrement...' : dirty ? 'Enregistrer le billet' : 'Enregistré'}</button>
        </div>
      </div>

      <div className="editor" style={{ gridTemplateColumns: '300px 1fr' }}>
        <div>
          <div className="panel">
            <h4>1. Créez votre billet</h4>
            <p className="hint">Dessinez votre billet avec l'outil de votre choix (Canva, Photoshop, Word...) en laissant un espace vide pour le QR code, puis exportez-le en PNG ou JPEG.</p>
            <button className="btn btn-gold btn-block" disabled={busy} onClick={() => fileRef.current.click()}>{busy ? 'Import...' : hasSketch ? 'Remplacer mon billet' : 'Importer mon billet'}</button>
            <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={importSketch} />
          </div>

          {hasSketch && qr && (
            <>
              <div className="panel">
                <h4>2. Placez le QR code</h4>
                <p className="hint">Glissez le QR code sur l'espace prévu.</p>
                <div className="field"><label>Taille du QR code ({qr.w} px)</label>
                  <input type="range" min="60" max={Math.min(design.w, design.h)} value={qr.w} onChange={(e) => setQrSize(Number(e.target.value))} />
                  {qr.w < 140 && <span className="err">Petit QR code : le scan risque d'être difficile. Visez au moins 180 px.</span>}
                </div>
                <div className="mini">
                  <div className="field"><label>Position X</label><input type="number" className="input" value={qr.x} onChange={(e) => update(qr.id, { x: Number(e.target.value) })} /></div>
                  <div className="field"><label>Position Y</label><input type="number" className="input" value={qr.y} onChange={(e) => update(qr.id, { y: Number(e.target.value) })} /></div>
                  <div className="field"><label>Couleur du code</label><input type="color" className="input" value={qr.fg} onChange={(e) => update(qr.id, { fg: e.target.value })} /></div>
                  <div className="field"><label>Fond</label><input type="color" className="input" value={qr.bg} onChange={(e) => update(qr.id, { bg: e.target.value })} /></div>
                </div>
                <p className="hint">Gardez un fort contraste entre le code et son fond.</p>
              </div>
              <div className="panel">
                <h4>3. Code de secours</h4>
                <label className="check"><input type="checkbox" checked={!!codeEl} onChange={(e) => toggleCode(e.target.checked)} /> Afficher le code du billet sous le QR</label>
                <p className="hint">Si le scan échoue, l'organisateur peut saisir ce code à l'entrée.</p>
                {codeEl && <div className="field"><label>Couleur du texte</label><input type="color" className="input" value={codeEl.color} onChange={(e) => update(codeEl.id, { color: e.target.value })} /></div>}
              </div>
            </>
          )}
          <div className="panel">
            <h4>Que contient le QR code ?</h4>
            <p className="hint" style={{ margin: 0 }}>Pour chaque acheteur, l'application génère un QR code unique avec son nom, l'événement, la catégorie de billet et le code du billet. Il est vérifié par le serveur et ne fonctionne qu'une seule fois.</p>
            {type.designJson && <button className="link" style={{ marginTop: 12 }} onClick={reset}>Revenir au billet par défaut</button>}
          </div>
        </div>

        <div className="stage">
          {hasSketch ? (
            <FitTicket design={design} maxScale={1.4}>
              {(scale) => <TicketCanvas design={design} values={{ code: 'K7QM-2XPA-9TRB' }} qrPayload={SAMPLE_QR} editable selectedId={sel} onSelect={setSel} onUpdate={update} scale={scale} innerRef={node} />}
            </FitTicket>
          ) : (
            <div className="center" style={{ alignSelf: 'center', maxWidth: 420 }}>
              <h3>Aucun billet importé</h3>
              <p className="muted">Sans billet personnalisé, vos clients recevront le billet Morningstar par défaut avec leur QR code. Importez le vôtre pour le remplacer.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TicketEditor() {
  const { id, typeId } = useParams();
  const { data: ev, loading, error } = useAsync(() => api.get('/api/organizer/events/' + id), [id]);
  if (loading && !ev) return <Spinner />;
  if (error) return <div className="container narrow section"><ErrorNotice error={error} /></div>;
  const type = ev.ticketTypes.find((t) => String(t.id) === typeId);
  if (!type) return <div className="container narrow section"><ErrorNotice error={{ message: 'Catégorie de billet introuvable.' }} /></div>;
  return <Editor ev={ev} type={type} />;
}
