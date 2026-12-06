# MORNINGSTAR EVENTS — Front-end

React 18 + Vite, connecté au back-end Spring Boot (`morningstar-events-backend`). Identité : noir profond, blanc et doré.

## Démarrage

```bash
npm install
cp .env.example .env     # puis renseigner VITE_GOOGLE_CLIENT_ID (le même que GOOGLE_CLIENT_ID du back-end)
npm run dev              # http://localhost:5173
npm run build            # production : dossier dist/
```

Dans la console Google Cloud (ID client OAuth « Application Web »), ajoutez `http://localhost:5173` aux **origines JavaScript autorisées**.
Le back-end doit tourner sur `VITE_API_URL` (par défaut `http://localhost:8080`) et autoriser l'origine du front dans `CORS_ORIGINS`.

## Super utilisateur

Sur la page *Connexion*, « Accès super utilisateur » ouvre un formulaire email + mot de passe. Il fonctionne si le back-end est lancé avec :

```bash
export ADMIN_EMAILS="ghostdev1948@gmail.com"
export ADMIN_PASSWORD="<votre mot de passe>"
```

Le mot de passe n'est écrit nulle part dans le code. Le même email peut aussi se connecter avec Google : il devient automatiquement `ADMIN`.

## Parcours

| Qui | Pages |
|---|---|
| Visiteur | Accueil, Découvrir (filtres catégorie, ville, date, prix), détail d'un événement, Comment ça marche |
| Client | Connexion Google, réservation, `Commande` (payer sur le lien de l'organisateur, déclarer la transaction), `Mon espace` (billets avec QR, PNG/PDF, historique) |
| Organisateur | Tableau de bord et graphique des ventes, création d'événement (lien de paiement obligatoire), catégories de billets, **import du billet dessiné à l'extérieur + placement du QR code**, paiements à confirmer, participants, historique des entrées, **scanner** (caméra ou saisie du code) |
| Super utilisateur | Validation ou refus des événements, utilisateurs (suspension, rôles), transactions et remboursements, commissions, signalements, statistiques |

## Paiement et remise du billet

1. Le client réserve (places mises de côté) et reçoit le **lien de paiement de l'organisateur**.
2. Il paie, puis saisit sa **référence de transaction** (une référence ne sert qu'une fois).
3. L'organisateur compare avec son compte Wave / Orange Money et clique sur **Confirmer la réception**.
4. Seulement alors, le billet (avec son QR code) est généré et envoyé au client.

## Billets

L'organisateur dessine son billet avec l'outil de son choix (Canva, Photoshop...), l'importe en PNG/JPEG, puis place le QR code. Pour chaque acheteur, le back-end génère un QR unique contenant son nom, l'événement, la catégorie et le code du billet (signé, sans email ni téléphone). Sans billet importé, le billet Morningstar par défaut est utilisé.

## Notes

- Les images (affiches, billets) sont servies par le back-end (`/uploads/...`) : pour l'export PNG/PDF, son CORS doit autoriser l'origine du front (déjà le cas avec `CORS_ORIGINS`).
- Le jeton est conservé dans `localStorage` ; un jeton expiré ou un compte suspendu déconnecte automatiquement.
