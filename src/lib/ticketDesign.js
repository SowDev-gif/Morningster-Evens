let counter = 0;
export const uid = () => 'e' + Date.now().toString(36) + (counter++).toString(36);

export const FONTS = ['Bodoni Moda', 'Playfair Display', 'Hanken Grotesk', 'Montserrat', 'Oswald', 'Space Mono'];
export const TOKENS = [
  { token: '{{event}}', label: "Nom de l'événement" },
  { token: '{{date}}', label: 'Date et heure' },
  { token: '{{venue}}', label: 'Lieu' },
  { token: '{{price}}', label: 'Prix' },
  { token: '{{type}}', label: 'Catégorie de billet' },
  { token: '{{code}}', label: 'Code du billet' },
  { token: '{{buyer}}', label: 'Nom du participant' },
];
export const SIZES = [
  { label: 'Paysage 900 × 320', w: 900, h: 320 },
  { label: 'Portrait 400 × 800', w: 400, h: 800 },
  { label: 'Carré 600 × 600', w: 600, h: 600 },
];

const text = (o) => ({ id: uid(), type: 'text', font: 'Hanken Grotesk', size: 24, color: '#ffffff', weight: 400, align: 'left', spacing: 0, ...o });
const rect = (o) => ({ id: uid(), type: 'rect', fill: '#d4af37', radius: 0, opacity: 1, ...o });
const qr = (o) => ({ id: uid(), type: 'qr', fg: '#000000', bg: '#ffffff', ...o });
export const newText = (o = {}) => text({ x: 60, y: 60, w: 300, h: 40, text: 'Votre texte', color: '#111111', ...o });
export const newRect = (o = {}) => rect({ x: 80, y: 80, w: 200, h: 80, ...o });
export const newQr = (o = {}) => qr({ x: 700, y: 60, w: 160, h: 160, ...o });
export const newImage = (src, o = {}) => ({ id: uid(), type: 'image', src, x: 60, y: 60, w: 160, h: 160, opacity: 1, ...o });

const THEMES = {
  VIP: { bg: '#050505', accent: '#d4af37', text: '#f6efd8', sub: '#b9a76a', label: 'VIP', font: 'Bodoni Moda' },
  STANDARD: { bg: '#ffffff', accent: '#111111', text: '#111111', sub: '#555555', label: 'STANDARD', font: 'Hanken Grotesk' },
  PREMIUM: { bg: '#15151b', accent: '#e6c76b', text: '#ffffff', sub: '#a9a6b8', label: 'PREMIUM', font: 'Playfair Display' },
  EARLY_BIRD: { bg: '#f1d57a', accent: '#0a0a0a', text: '#0a0a0a', sub: '#4a3f12', label: 'EARLY BIRD', font: 'Oswald' },
  CUSTOM: { bg: '#ffffff', accent: '#d4af37', text: '#111111', sub: '#666666', label: '', font: 'Hanken Grotesk' },
};

export function buildTemplate(kind = 'STANDARD') {
  const t = THEMES[kind] || THEMES.STANDARD;
  return {
    w: 900,
    h: 320,
    bg: t.bg,
    els: [
      rect({ x: 0, y: 0, w: 14, h: 320, fill: t.accent }),
      text({ x: 48, y: 32, w: 600, h: 24, text: ('MORNINGSTAR EVENTS ' + (t.label ? '✦ ' + t.label : '')).trim(), size: 15, color: t.accent, weight: 700, spacing: 3, font: 'Montserrat' }),
      text({ x: 48, y: 74, w: 600, h: 112, text: '{{event}}', font: t.font, size: 44, color: t.text, weight: 700 }),
      text({ x: 48, y: 200, w: 600, h: 30, text: '{{date}}', size: 22, color: t.text }),
      text({ x: 48, y: 236, w: 600, h: 30, text: '{{venue}}', size: 20, color: t.sub }),
      text({ x: 48, y: 272, w: 400, h: 30, text: '{{price}}', size: 22, color: t.accent, weight: 700 }),
      rect({ x: 690, y: 30, w: 2, h: 260, fill: t.sub, opacity: 0.4 }),
      qr({ x: 716, y: 44, w: 158, h: 158 }),
      text({ x: 706, y: 212, w: 178, h: 24, text: '{{code}}', size: 14, color: t.text, align: 'center', weight: 700, font: 'Space Mono' }),
      text({ x: 706, y: 248, w: 178, h: 24, text: '{{type}}', size: 14, color: t.accent, align: 'center', weight: 700, spacing: 2 }),
    ],
  };
}

export function parseDesign(json, kind) {
  try {
    const d = JSON.parse(json);
    if (d && typeof d.w === 'number' && typeof d.h === 'number' && Array.isArray(d.els)) return d;
  } catch {
    /* design absent ou invalide : modèle par défaut */
  }
  return buildTemplate(kind);
}
