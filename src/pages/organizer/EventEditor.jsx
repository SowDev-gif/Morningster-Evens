import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, assetUrl } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { CATEGORIES, KINDS, formatDate, formatPrice, fromInputDateTime, kindLabel, toInputDateTime } from '../../lib/format';
import { Empty, ErrorNotice, EventStatusBadge, FieldError, OrderStatusBadge, Pager, SalesChart, Spinner, Badge } from '../../components/ui';
import { useToast } from '../../components/Toast';

const emptyEvent = { title: '', description: '', category: 'CONCERT', city: '', venue: '', startAt: '', endAt: '', capacity: '', posterUrl: '', paymentLink: '', paymentInstructions: '' };

function EventForm({ initial, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(initial ? {
    ...emptyEvent, ...initial, startAt: toInputDateTime(initial.startAt), endAt: toInputDateTime(initial.endAt),
    capacity: initial.capacity ?? '', posterUrl: initial.posterUrl || '', paymentLink: initial.paymentLink || '', paymentInstructions: initial.paymentInstructions || '',
  } : emptyEvent);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { const r = await api.upload(file); setF((x) => ({ ...x, posterUrl: r.url })); } catch (x) { toast(x.message, 'bad'); }
  };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    const body = {
      title: f.title, description: f.description, category: f.category, city: f.city, venue: f.venue,
      startAt: fromInputDateTime(f.startAt), endAt: fromInputDateTime(f.endAt), posterUrl: f.posterUrl || null,
      capacity: f.capacity ? Number(f.capacity) : null, paymentLink: f.paymentLink.trim(), paymentInstructions: f.paymentInstructions.trim() || null,
    };
    try {
      const saved = initial ? await api.put(`/api/organizer/events/${initial.id}`, body) : await api.post('/api/organizer/events', body);
      toast(initial ? 'Événement mis à jour.' : 'Événement créé et envoyé pour validation.');
      onSaved(saved);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="card">
      <div className="form-grid">
        <div className="field full"><label htmlFor="t">Nom de l'événement</label><input id="t" className="input" required maxLength={150} value={f.title} onChange={set('title')} /><FieldError errors={err?.errors} name="title" /></div>
        <div className="field"><label htmlFor="c">Catégorie</label><select id="c" className="select" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
        <div className="field"><label htmlFor="cap">Nombre de places (facultatif)</label><input id="cap" type="number" min="1" className="input" value={f.capacity} onChange={set('capacity')} /></div>
        <div className="field"><label htmlFor="v">Lieu</label><input id="v" className="input" required value={f.venue} onChange={set('venue')} placeholder="Grand Théâtre" /></div>
        <div className="field"><label htmlFor="ci">Ville</label><input id="ci" className="input" required value={f.city} onChange={set('city')} placeholder="Dakar" /></div>
        <div className="field"><label htmlFor="s">Début</label><input id="s" type="datetime-local" className="input" required value={f.startAt} onChange={set('startAt')} /><FieldError errors={err?.errors} name="startAt" /></div>
        <div className="field"><label htmlFor="e">Fin (facultatif)</label><input id="e" type="datetime-local" className="input" value={f.endAt} onChange={set('endAt')} /></div>
        <div className="field full"><label htmlFor="d">Description</label><textarea id="d" className="textarea" required value={f.description} onChange={set('description')} /></div>
        <div className="field full">
          <label htmlFor="p">Affiche</label>
          <input id="p" type="file" accept="image/png,image/jpeg,image/webp" className="input" onChange={upload} />
          {f.posterUrl && <img src={assetUrl(f.posterUrl)} alt="Aperçu de l'affiche" style={{ maxHeight: 180, borderRadius: 12, marginTop: 8 }} />}
        </div>
        <div className="field full">
          <label htmlFor="pl">Votre lien de paiement (Wave, Orange Money...)</label>
          <input id="pl" type="url" className="input" required placeholder="https://pay.wave.com/m/..." value={f.paymentLink} onChange={set('paymentLink')} />
          <span className="hint">Vos clients vous paieront directement sur ce lien. Il n'est montré qu'à l'acheteur d'une commande.</span>
          <FieldError errors={err?.errors} name="paymentLink" />
        </div>
        <div className="field full"><label htmlFor="pi">Consignes de paiement (facultatif)</label><textarea id="pi" className="textarea" style={{ minHeight: 80 }} maxLength={500} value={f.paymentInstructions} onChange={set('paymentInstructions')} placeholder="Ex. Indiquez votre nom en commentaire du paiement." /></div>
      </div>
      <ErrorNotice error={err} />
      <button className="btn btn-gold" disabled={busy}>{busy ? 'Enregistrement...' : initial ? 'Enregistrer les modifications' : 'Créer et envoyer pour validation'}</button>
      {initial?.status === 'APPROVED' && <p className="hint" style={{ marginTop: 10 }}>Toute modification d'un événement approuvé le renvoie en validation.</p>}
    </form>
  );
}

function TypeForm({ eventId, initial, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({
    name: initial?.name || '', kind: initial?.kind || 'STANDARD', price: initial?.price ?? '', quantity: initial?.quantity ?? '',
    saleStart: toInputDateTime(initial?.saleStart), saleEnd: toInputDateTime(initial?.saleEnd), salesEnabled: initial?.salesEnabled ?? true,
  });
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    const body = { name: f.name, kind: f.kind, price: Number(f.price), quantity: Number(f.quantity), saleStart: fromInputDateTime(f.saleStart), saleEnd: fromInputDateTime(f.saleEnd), salesEnabled: f.salesEnabled, designJson: initial?.designJson ?? null };
    try {
      if (initial) await api.put(`/api/organizer/ticket-types/${initial.id}`, body); else await api.post(`/api/organizer/events/${eventId}/ticket-types`, body);
      toast('Catégorie de billet enregistrée.'); onDone();
    } catch (x) { setErr(x); }
  };
  return (
    <form onSubmit={submit} className="card gold-edge" style={{ marginBottom: 20 }}>
      <div className="form-grid">
        <div className="field"><label>Nom</label><input className="input" required value={f.name} onChange={set('name')} placeholder="Pass VIP" /></div>
        <div className="field"><label>Format de billet</label><select className="select" value={f.kind} onChange={set('kind')}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></div>
        <div className="field"><label>Prix (FCFA, 0 = gratuit)</label><input type="number" min="0" className="input" required value={f.price} onChange={set('price')} /></div>
        <div className="field"><label>Quantité maximale</label><input type="number" min="1" className="input" required value={f.quantity} onChange={set('quantity')} /><FieldError errors={err?.errors} name="quantity" /></div>
        <div className="field"><label>Début des ventes</label><input type="datetime-local" className="input" value={f.saleStart} onChange={set('saleStart')} /></div>
        <div className="field"><label>Fin des ventes</label><input type="datetime-local" className="input" value={f.saleEnd} onChange={set('saleEnd')} /></div>
        <label className="check full" style={{ marginBottom: 16 }}><input type="checkbox" checked={f.salesEnabled} onChange={set('salesEnabled')} /> Ventes ouvertes</label>
      </div>
      <ErrorNotice error={err} />
      <div className="row"><button className="btn btn-gold btn-sm">Enregistrer</button><button type="button" className="btn btn-ghost btn-sm" onClick={onDone}>Annuler</button></div>
    </form>
  );
}

function TicketsTab({ ev, reload }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | type
  const remove = async (t) => {
    if (!window.confirm(`Supprimer la catégorie « ${t.name} » ?`)) return;
    try { await api.del(`/api/organizer/ticket-types/${t.id}`); reload(); } catch (x) { toast(x.message, 'bad'); }
  };
  return (
    <>
      <div className="row between" style={{ marginBottom: 16 }}>
        <p className="muted" style={{ margin: 0 }}>Définissez vos catégories, leurs prix et leur période de vente, puis concevez chaque billet.</p>
        <button className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>Ajouter une catégorie</button>
      </div>
      {editing && <TypeForm eventId={ev.id} initial={editing === 'new' ? null : editing} onDone={() => { setEditing(null); reload(); }} />}
      {ev.ticketTypes.length === 0 ? <Empty title="Aucune catégorie de billet">Ajoutez au moins une catégorie pour ouvrir la vente.</Empty> : (
        <div className="grid cols-2">
          {ev.ticketTypes.map((t) => (
            <div className="card" key={t.id}>
              <div className="row between"><h3 style={{ margin: 0 }}>{t.name}</h3><Badge tone={t.salesEnabled ? 'ok' : 'muted'}>{t.salesEnabled ? 'Ventes ouvertes' : 'Ventes fermées'}</Badge></div>
              <p className="muted">{kindLabel(t.kind)}, <span className="gold">{formatPrice(t.price)}</span>, {t.sold}/{t.quantity} vendus</p>
              <div className="row">
                <Link className="btn btn-gold btn-sm" to={`/organizer/events/${ev.id}/tickets/${t.id}/design`}>Concevoir le billet</Link>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(t)}>Modifier</button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(t)}>Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SalesTab({ id }) {
  const [page, setPage] = useState(0);
  const stats = useAsync(() => api.get(`/api/organizer/events/${id}/stats`), [id]);
  const orders = useAsync(() => api.get(`/api/organizer/events/${id}/orders`, { page, size: 15 }), [id, page]);
  const s = stats.data;
  return (
    <>
      {s && (
        <div className="stats">
          <div className="stat"><div className="v">{s.ticketsSold}</div><div className="l">Billets vendus</div></div>
          <div className="stat"><div className="v">{formatPrice(s.grossRevenue)}</div><div className="l">Ventes confirmées</div></div>
          <div className="stat"><div className="v">{formatPrice(s.netRevenue)}</div><div className="l">Revenu net après commission</div></div>
          <div className="stat"><div className="v">{formatPrice(s.platformCommission)}</div><div className="l">Commission Morningstar</div></div>
          <div className="stat"><div className="v">{s.ticketsAvailable}</div><div className="l">Billets disponibles</div></div>
        </div>
      )}
      {s && <div className="card" style={{ marginBottom: 24 }}><h3>Ventes par jour</h3><SalesChart days={s.salesByDay} /></div>}
      <h3>Historique des transactions</h3>
      {orders.loading && !orders.data ? <Spinner /> : !orders.data?.content?.length ? <Empty title="Aucune commande pour le moment" /> : (
        <><div className="table-wrap"><table>
          <thead><tr><th>Commande</th><th>Acheteur</th><th>Montant</th><th>Statut</th><th>Date</th></tr></thead>
          <tbody>{orders.data.content.map((o) => <tr key={o.id}><td>{o.reference}</td><td>{o.buyerName}<div className="hint">{o.buyerEmail}</div></td><td>{formatPrice(o.total)}</td><td><OrderStatusBadge status={o.status} /></td><td>{formatDate(o.createdAt)}</td></tr>)}</tbody>
        </table></div><Pager page={orders.data.page} totalPages={orders.data.totalPages} onPage={setPage} /></>
      )}
    </>
  );
}

function AttendeesTab({ id }) {
  const [page, setPage] = useState(0);
  const { data, loading } = useAsync(() => api.get(`/api/organizer/events/${id}/attendees`, { page, size: 25 }), [id, page]);
  if (loading && !data) return <Spinner />;
  if (!data?.content?.length) return <Empty title="Aucun participant pour le moment">Les participants apparaissent dès qu'un paiement est confirmé.</Empty>;
  return (
    <><div className="table-wrap"><table>
      <thead><tr><th>Participant</th><th>Billet</th><th>Code</th><th>Entrée</th></tr></thead>
      <tbody>{data.content.map((a) => <tr key={a.ticketId}><td>{a.buyerName}<div className="hint">{a.buyerEmail}</div></td><td>{a.ticketTypeName}</td><td><span className="codebox" style={{ fontSize: '.9rem' }}>{a.code}</span></td><td>{a.status === 'USED' ? <Badge tone="ok">Entré le {formatDate(a.usedAt)}</Badge> : a.status === 'CANCELLED' ? <Badge tone="bad">Annulé</Badge> : <Badge>Pas encore entré</Badge>}</td></tr>)}</tbody>
    </table></div><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>
  );
}

const RESULTS = { VALID_ENTRY: ['Entrée validée', 'ok'], ALREADY_USED: ['Déjà utilisé', 'bad'], WRONG_EVENT: ['Autre événement', 'bad'], INVALID: ['Code invalide', 'bad'], CANCELLED: ['Billet annulé', 'bad'] };
function ScansTab({ id }) {
  const [page, setPage] = useState(0);
  const { data, loading } = useAsync(() => api.get(`/api/organizer/events/${id}/scans`, { page, size: 25 }), [id, page]);
  if (loading && !data) return <Spinner />;
  if (!data?.content?.length) return <Empty title="Aucune entrée enregistrée">Utilisez le scanner à l'entrée de l'événement.</Empty>;
  return (
    <><div className="table-wrap"><table>
      <thead><tr><th>Date</th><th>Résultat</th><th>Mode</th><th>Code</th></tr></thead>
      <tbody>{data.content.map((l) => { const [label, tone] = RESULTS[l.result] || [l.result, 'muted']; return <tr key={l.id}><td>{formatDate(l.scannedAt)}</td><td><Badge tone={tone}>{label}</Badge></td><td>{l.method === 'QR' ? 'QR code' : 'Saisie'}</td><td className="hint">{(l.code || '').slice(0, 28)}</td></tr>; })}</tbody>
    </table></div><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>
  );
}

export default function EventEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'details';
  const { data: ev, loading, error, reload } = useAsync(() => (id ? api.get('/api/organizer/events/' + id) : Promise.resolve(null)), [id]);

  if (!id) {
    return (
      <div className="container narrow section tight">
        <Link className="link" to="/organizer">Retour au tableau de bord</Link>
        <h1 style={{ fontSize: '2.2rem', margin: '12px 0 20px' }}>Créer un événement</h1>
        <EventForm onSaved={(e) => nav(`/organizer/events/${e.id}?tab=tickets`)} />
      </div>
    );
  }
  if (loading && !ev) return <Spinner />;
  if (error) return <div className="container narrow section"><ErrorNotice error={error} /></div>;

  const tabs = [['details', 'Détails'], ['tickets', 'Billets'], ['sales', 'Ventes'], ['attendees', 'Participants'], ['scans', 'Entrées']];
  return (
    <div className="container section tight">
      <Link className="link" to="/organizer">Retour au tableau de bord</Link>
      <div className="row between" style={{ margin: '12px 0 8px' }}>
        <h1 style={{ fontSize: '2.2rem', margin: 0 }}>{ev.title}</h1>
        <div className="row"><EventStatusBadge status={ev.status} /><Link className="btn btn-ghost btn-sm" to={`/events/${ev.id}`}>Voir la page publique</Link></div>
      </div>
      {ev.status === 'PENDING' && <div className="notice">En attente de validation par l'équipe Morningstar. Vous pouvez déjà préparer vos billets.</div>}
      {ev.status === 'REJECTED' && <div className="notice bad"><strong>Événement refusé.</strong> {ev.rejectionReason} Modifiez-le puis enregistrez pour le soumettre à nouveau.</div>}
      <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setSp({ tab: k })}>{l}</button>)}</div>
      {tab === 'details' && <EventForm initial={ev} onSaved={reload} />}
      {tab === 'tickets' && <TicketsTab ev={ev} reload={reload} />}
      {tab === 'sales' && <SalesTab id={ev.id} />}
      {tab === 'attendees' && <AttendeesTab id={ev.id} />}
      {tab === 'scans' && <ScansTab id={ev.id} />}
    </div>
  );
}
