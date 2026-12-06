import { Link } from 'react-router-dom';

const buyer = [
  ['Trouvez votre événement', 'Filtrez par catégorie, ville, date et prix.'],
  ['Réservez vos billets', 'Vos places sont mises de côté pendant que vous payez.'],
  ['Payez l’organisateur', 'Via son lien de paiement, puis déclarez votre référence de transaction.'],
  ['Recevez vos billets', 'Dès que l’organisateur confirme le paiement : QR code, PDF et PNG dans votre espace.'],
];
const organizer = [
  ['Créez votre événement', 'Affiche, description, lieu, date, nombre de places et votre lien de paiement.'],
  ['Concevez vos billets', 'Logo, croquis, couleurs, polices : l’éditeur prépare un billet prêt à imprimer ou à partager.'],
  ['Attendez la validation', 'Notre équipe contrôle l’événement avant de le publier.'],
  ['Confirmez les paiements', 'Vérifiez votre compte, confirmez : le billet part au client.'],
  ['Scannez à l’entrée', 'Caméra ou saisie du code : un billet ne peut jamais entrer deux fois.'],
];

function Steps({ items }) {
  return <div className="steps" style={{ gridTemplateColumns: `repeat(auto-fit,minmax(220px,1fr))` }}>{items.map(([t, d]) => <div className="step" key={t}><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>;
}

export default function HowItWorks() {
  return (
    <>
      <div className="container section tight"><h1 style={{ fontSize: 'clamp(2rem,4.4vw,3.4rem)' }}>Comment ça marche</h1><p className="muted" style={{ maxWidth: 560 }}>Morningstar Events met en relation organisateurs et participants. L'argent des billets va directement à l'organisateur, et aucun billet n'est remis sans confirmation de paiement.</p></div>
      <section className="band-paper section"><div className="container"><h2>Pour les participants</h2><Steps items={buyer} /></div></section>
      <section className="section"><div className="container"><h2>Pour les organisateurs</h2><Steps items={organizer} /><div style={{ marginTop: 36 }}><Link className="btn btn-gold" to="/organize">Organiser mon événement</Link></div></div></section>
    </>
  );
}
