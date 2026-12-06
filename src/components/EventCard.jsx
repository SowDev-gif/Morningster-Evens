import { Link } from 'react-router-dom';
import { assetUrl } from '../lib/api';
import { categoryLabel, dayParts, formatPrice } from '../lib/format';

export default function EventCard({ event }) {
  const d = dayParts(event.startAt);
  return (
    <Link to={`/events/${event.id}`} className="event-card">
      <div className={'poster' + (event.posterUrl ? '' : ' ph')}>
        {event.posterUrl ? <img src={assetUrl(event.posterUrl)} alt={`Affiche de ${event.title}`} loading="lazy" /> : <span>✦</span>}
        <div className="date"><b>{d.day}</b><span>{d.month}</span></div>
      </div>
      <div className="body">
        <span className="muted" style={{ fontSize: '.8rem' }}>{categoryLabel(event.category)}</span>
        <h3>{event.title}</h3>
        <div className="meta">{event.venue}, {event.city}</div>
        <div className="meta">par {event.organizer?.name}</div>
        <div className="price">{event.minPrice === null || event.minPrice === undefined ? 'Billets bientôt disponibles' : `À partir de ${formatPrice(event.minPrice)}`}</div>
      </div>
    </Link>
  );
}

export function EventGrid({ state, emptyTitle = 'Aucun événement pour le moment', emptyText }) {
  if (state.loading && !state.data) {
    return <div className="grid cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>;
  }
  if (state.error) return <div className="notice bad">{state.error.message}</div>;
  const list = Array.isArray(state.data) ? state.data : state.data?.content || [];
  if (!list.length) {
    return (
      <div className="empty">
        <h3>{emptyTitle}</h3>
        {emptyText && <p>{emptyText}</p>}
      </div>
    );
  }
  return <div className="grid cols-4">{list.map((e) => <EventCard key={e.id} event={e} />)}</div>;
}
