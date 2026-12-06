import { EVENT_STATUS, ORDER_STATUS } from '../lib/format';

export const Spinner = () => <div className="spinner" role="progressbar" aria-label="Chargement" />;

export const Empty = ({ title, children }) => (
  <div className="empty">
    <h3>{title}</h3>
    {children}
  </div>
);

export const Badge = ({ tone = 'muted', children }) => <span className={'badge ' + tone}>{children}</span>;
export const EventStatusBadge = ({ status }) => {
  const s = EVENT_STATUS[status] || { label: status, tone: 'muted' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
};
export const OrderStatusBadge = ({ status }) => {
  const s = ORDER_STATUS[status] || { label: status, tone: 'muted' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

export const ErrorNotice = ({ error }) =>
  error ? <div className="notice bad" role="alert">{error.message || String(error)}</div> : null;

export const FieldError = ({ errors, name }) => (errors?.[name] ? <span className="err">{errors[name]}</span> : null);

export function Pager({ page, totalPages, onPage }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn btn-ghost btn-sm" disabled={page <= 0} onClick={() => onPage(page - 1)}>Précédent</button>
      <span className="muted">Page {page + 1} sur {totalPages}</span>
      <button className="btn btn-ghost btn-sm" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}>Suivant</button>
    </div>
  );
}

export function SalesChart({ days = [] }) {
  if (!days.length) return <Empty title="Pas encore de ventes">Les ventes confirmées apparaîtront ici jour après jour.</Empty>;
  const W = 640, H = 200, pad = 28;
  const max = Math.max(...days.map((d) => d.tickets), 1);
  const bw = Math.min(46, (W - pad * 2) / days.length - 8);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Billets vendus par jour">
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="rgba(244,236,214,.2)" />
      {days.map((d, i) => {
        const x = pad + i * ((W - pad * 2) / days.length) + 4;
        const h = ((H - pad * 2) * d.tickets) / max;
        return (
          <g key={d.day}>
            <rect x={x} y={H - pad - h} width={bw} height={h} rx="4" fill="#d4af37"><title>{`${d.day} : ${d.tickets} billet(s)`}</title></rect>
            <text x={x + bw / 2} y={H - pad - h - 6} textAnchor="middle">{d.tickets}</text>
            <text x={x + bw / 2} y={H - 8} textAnchor="middle">{d.day.slice(5).split('-').reverse().join('/')}</text>
          </g>
        );
      })}
    </svg>
  );
}
