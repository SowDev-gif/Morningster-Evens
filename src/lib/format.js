export const CATEGORIES = [
  { id: 'CONCERT', label: 'Concerts', glyph: '♪' },
  { id: 'FESTIVAL', label: 'Festivals', glyph: '✺' },
  { id: 'CONFERENCE', label: 'Conférences', glyph: '❝' },
  { id: 'SOIREE', label: 'Soirées', glyph: '☾' },
  { id: 'SPORT', label: 'Sports', glyph: '◎' },
  { id: 'FORMATION', label: 'Formations', glyph: '✎' },
  { id: 'AUTRE', label: 'Autres', glyph: '✦' },
];
export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id;

export const KINDS = [
  { id: 'VIP', label: 'Billet VIP' },
  { id: 'STANDARD', label: 'Billet Standard' },
  { id: 'PREMIUM', label: 'Billet Premium' },
  { id: 'EARLY_BIRD', label: 'Billet Early Bird' },
  { id: 'CUSTOM', label: 'Billet personnalisé' },
];
export const kindLabel = (id) => KINDS.find((k) => k.id === id)?.label || id;

export const formatPrice = (n) =>
  n === null || n === undefined ? '' : Number(n) === 0 ? 'Gratuit' : `${new Intl.NumberFormat('fr-FR').format(Number(n))} FCFA`;

export const formatDate = (iso, withTime = true) => {
  if (!iso) return '';
  const d = new Date(iso);
  const date = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  return withTime ? `${date} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : date;
};
export const dayParts = (iso) => {
  const d = new Date(iso);
  return { day: d.getDate(), month: d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '') };
};

/** <input type="datetime-local"> <-> ISO */
export const toInputDateTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromInputDateTime = (v) => (v ? new Date(v).toISOString() : null);

export const EVENT_STATUS = {
  PENDING: { label: 'En attente de validation', tone: 'warn' },
  APPROVED: { label: 'Approuvé', tone: 'ok' },
  REJECTED: { label: 'Refusé', tone: 'bad' },
  CANCELLED: { label: 'Annulé', tone: 'muted' },
};
export const ORDER_STATUS = {
  PENDING: { label: 'En attente de paiement', tone: 'warn' },
  AWAITING_CONFIRMATION: { label: "Paiement à confirmer", tone: 'warn' },
  PAID: { label: 'Payée', tone: 'ok' },
  FAILED: { label: 'Paiement échoué', tone: 'bad' },
  EXPIRED: { label: 'Expirée', tone: 'muted' },
  REFUNDED: { label: 'Remboursée', tone: 'muted' },
  REFUND_REQUIRED: { label: 'Remboursement requis', tone: 'bad' },
};
export const PROVIDERS = [
  { id: 'WAVE', label: 'Wave' },
  { id: 'ORANGE_MONEY', label: 'Orange Money' },
  { id: 'CARD', label: 'Carte Visa / Mastercard' },
];
