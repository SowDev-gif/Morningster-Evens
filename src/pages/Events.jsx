import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { CATEGORIES } from '../lib/format';
import { EventGrid } from '../components/EventCard';
import { Pager } from '../components/ui';

export default function Events() {
  const [sp, setSp] = useSearchParams();
  const get = (k) => sp.get(k) || '';
  const [f, setF] = useState({ q: get('q'), city: get('city'), from: get('from'), to: get('to'), maxPrice: get('maxPrice') });
  useEffect(() => setF({ q: get('q'), city: get('city'), from: get('from'), to: get('to'), maxPrice: get('maxPrice') }), [sp]); // eslint-disable-line

  const page = Number(get('page') || 0);
  const category = get('category');
  const state = useAsync(
    () => api.get('/api/events', {
      q: get('q'), city: get('city'), category,
      from: get('from') ? new Date(get('from') + 'T00:00:00').toISOString() : '',
      to: get('to') ? new Date(get('to') + 'T23:59:59').toISOString() : '',
      maxPrice: get('maxPrice'), page, size: 12,
    }),
    [sp.toString()]
  );

  const apply = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    setSp(next);
  };
  const submit = (e) => { e.preventDefault(); apply(f); };

  return (
    <div className="container section tight">
      <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)' }}>Découvrir les événements</h1>
      <div className="chips" style={{ margin: '12px 0 24px' }}>
        <button className={'chip' + (!category ? ' on' : '')} onClick={() => apply({ category: '' })}>Tous</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={'chip' + (category === c.id ? ' on' : '')} onClick={() => apply({ category: c.id })}>{c.label}</button>
        ))}
      </div>
      <form className="filters" onSubmit={submit}>
        <div className="field"><label htmlFor="q">Recherche</label><input id="q" className="input" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Titre ou mot-clé" /></div>
        <div className="field"><label htmlFor="city">Ville</label><input id="city" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="Dakar" /></div>
        <div className="field"><label htmlFor="from">À partir du</label><input id="from" type="date" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div>
        <div className="field"><label htmlFor="to">Jusqu'au</label><input id="to" type="date" className="input" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
        <div className="field"><label htmlFor="mp">Prix max (FCFA)</label><input id="mp" type="number" min="0" className="input" value={f.maxPrice} onChange={(e) => setF({ ...f, maxPrice: e.target.value })} /></div>
        <button className="btn btn-gold" type="submit">Filtrer</button>
      </form>
      <EventGrid state={state} emptyTitle="Aucun événement ne correspond" emptyText="Essayez d'élargir la date, la ville ou le prix." />
      <Pager page={state.data?.page ?? 0} totalPages={state.data?.totalPages} onPage={(p) => apply({ page: p ? String(p) : '' })} />
    </div>
  );
}
