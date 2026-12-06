import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { assetUrl } from '../lib/api';

export const fillTokens = (text, values) => (text || '').replace(/\{\{(\w+)\}\}/g, (_, k) => values?.[k] ?? '');

function QrImg({ payload, fg, bg }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(payload || 'MSE1.EXEMPLE', { margin: 1, width: 480, color: { dark: fg || '#000000', light: bg || '#ffffff' } })
      .then((u) => alive && setSrc(u))
      .catch(() => {});
    return () => { alive = false; };
  }, [payload, fg, bg]);
  return src ? <img src={src} alt="QR code du billet" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} /> : null;
}

function styleOf(e) {
  const s = { position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h, opacity: e.opacity ?? 1, boxSizing: 'border-box' };
  if (e.type === 'rect') Object.assign(s, { background: e.fill, borderRadius: e.radius || 0 });
  if (e.type === 'text') {
    Object.assign(s, {
      fontFamily: `'${e.font}', sans-serif`, fontSize: e.size, color: e.color, fontWeight: e.weight || 400,
      textAlign: e.align || 'left', lineHeight: 1.15, whiteSpace: 'pre-wrap', overflow: 'hidden',
      letterSpacing: e.spacing || 0, fontStyle: e.italic ? 'italic' : 'normal',
    });
  }
  return s;
}

/** Billet à sa taille logique (design.w × design.h). Mode éditable : déplacement et redimensionnement à la souris / au doigt. */
export default function TicketCanvas({ design, values, qrPayload, editable, selectedId, onSelect, onUpdate, scale = 1, innerRef }) {
  const drag = useRef(null);

  const begin = (ev, el, mode) => {
    if (!editable || el.locked) return;
    ev.stopPropagation();
    onSelect(el.id);
    drag.current = { mode, sx: ev.clientX, sy: ev.clientY, o: { ...el } };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
  };
  const move = (ev) => {
    const d = drag.current;
    if (!d) return;
    const dx = (ev.clientX - d.sx) / scale;
    const dy = (ev.clientY - d.sy) / scale;
    const o = d.o;
    if (d.mode === 'move') return onUpdate(o.id, { x: Math.round(o.x + dx), y: Math.round(o.y + dy) });
    let { x, y, w, h } = o;
    if (d.mode.includes('e')) w = Math.max(10, o.w + dx);
    if (d.mode.includes('s')) h = Math.max(10, o.h + dy);
    if (d.mode.includes('w')) { w = Math.max(10, o.w - dx); x = o.x + (o.w - w); }
    if (d.mode.includes('n')) { h = Math.max(10, o.h - dy); y = o.y + (o.h - h); }
    onUpdate(o.id, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  };
  const end = () => { drag.current = null; };

  return (
    <div
      ref={innerRef}
      style={{ width: design.w, height: design.h, background: design.bg, position: 'relative', overflow: 'hidden', touchAction: editable ? 'none' : 'auto' }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDown={() => editable && onSelect(null)}
    >
      {design.els.map((e) => {
        const selected = editable && e.id === selectedId;
        return (
          <div key={e.id} style={{ ...styleOf(e), cursor: editable && !e.locked ? 'move' : 'default' }} onPointerDown={(ev) => begin(ev, e, 'move')}>
            {e.type === 'text' && fillTokens(e.text, values)}
            {e.type === 'image' && e.src && <img src={assetUrl(e.src)} crossOrigin="anonymous" alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
            {e.type === 'qr' && <QrImg payload={qrPayload} fg={e.fg} bg={e.bg} />}
            {selected && (
              <div className="no-export" style={{ position: 'absolute', inset: -1, border: '2px solid #d4af37', pointerEvents: 'none' }}>
                {(e.noResize ? [] : [['nw', 0, 0], ['ne', 1, 0], ['sw', 0, 1], ['se', 1, 1]]).map(([m, rx, ry]) => (
                  <div key={m} className="handle" style={{ left: rx ? 'auto' : -7, right: rx ? -7 : 'auto', top: ry ? 'auto' : -7, bottom: ry ? -7 : 'auto', cursor: `${m}-resize`, pointerEvents: 'auto' }} onPointerDown={(ev) => begin(ev, e, m)} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Adapte le billet à la largeur disponible sans changer sa taille logique (l'export reste net). */
export function FitTicket({ design, maxScale = 1, children }) {
  const box = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => setScale(Math.min(maxScale, Math.max(0.2, (el.clientWidth - 2) / design.w)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [design.w, maxScale]);
  return (
    <div ref={box} style={{ width: '100%' }}>
      <div style={{ width: design.w * scale, height: design.h * scale, margin: '0 auto' }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: design.w, height: design.h }}>{children(scale)}</div>
      </div>
    </div>
  );
}
