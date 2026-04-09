# 🏆 Stream Tier List

Application web pour créer des tier lists communautaires des jeux streamés entre amis.

## Fonctionnalités

- **Tier list personnalisée** : THE TRUE SOTY → SOTY → TRES BON STREAM → OK → ON RONFLE → TU RELANCES ÇA J'ARRÊTE DISCORD NITRO
- **Vote par pseudo** : chaque personne choisit un pseudo et classe les jeux qu'elle connaît
- **Drag & drop** : glisse les jeux dans les tiers ou clique pour un menu rapide
- **Images IGDB** : récupération automatique des pochettes via l'API IGDB
- **Résultats communautaires** : tier list calculée par moyenne pondérée des votes
- **TRUE SOTY communautaire** : le jeu avec le plus de votes "TRUE SOTY" individuels
- **Qui a voté quoi** : transparence totale sur les votes
- **Archives** : chaque année peut être archivée (votes fermés, résultats consultables)
- **Panel admin** : import CSV, gestion des jeux/votes, archivage

## Stack technique

- **Frontend** : React 18 + Vite + Tailwind CSS
- **Backend** : Firebase Firestore (base de données)
- **Images** : IGDB API via Netlify Functions (serverless)
- **Hébergement** : Netlify

---

## 🚀 Installation et déploiement

### Prérequis

- Node.js 18+
- Un compte [Firebase](https://console.firebase.google.com)
- Un compte [Twitch Developer](https://dev.twitch.tv/console) (pour l'API IGDB)
- Un compte [Netlify](https://app.netlify.com)
- Git installé

### 1. Configuration Firebase

1. Va sur [Firebase Console](https://console.firebase.google.com)
2. Crée un nouveau projet (ex: "stream-tierlist")
3. Va dans **Firestore Database** → **Créer une base de données**
   - Choisis le mode **test** pour commencer (tu sécuriseras après)
   - Choisis la région la plus proche (ex: `europe-west1`)
4. Va dans les **Paramètres du projet** (icône engrenage) → **Général**
5. Sous "Vos applications", clique sur l'icône **Web** (`</>`)
6. Enregistre l'app (nom: "stream-tierlist")
7. Copie les valeurs de configuration Firebase (`apiKey`, `authDomain`, etc.)

#### Règles Firestore (sécurité)

Va dans **Firestore Database** → **Règles** et colle :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Lecture publique
    match /years/{yearId} {
      allow read: if true;
      allow write: if false; // Seulement via admin (côté client on gère ça)

      match /games/{gameId} {
        allow read: if true;
        allow write: if false;

        match /votes/{voteId} {
          allow read: if true;
          allow create: if true; // Permettre de voter
          allow update, delete: if false;
        }
      }
    }
  }
}
```

> **Note** : Pour le panel admin, tu devras temporairement assouplir les règles d'écriture ou utiliser l'admin SDK. Pour commencer simplement, utilise les règles en mode test :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

### 2. Configuration IGDB (Twitch)

1. Va sur [Twitch Developer Console](https://dev.twitch.tv/console)
2. Connecte-toi avec ton compte Twitch (ou crée-en un)
3. Va dans **Applications** → **Enregistrer votre application**
   - Nom : "Stream Tier List" (ou ce que tu veux)
   - URL de redirection OAuth : `http://localhost` (obligatoire mais non utilisé)
   - Catégorie : "Application Integration"
4. Une fois créée, clique sur **Gérer** pour voir ton **Client ID**
5. Clique sur **Nouveau secret** pour générer un **Client Secret**
6. Note ces deux valeurs

### 3. Installation locale

```bash
# Clone le repo
git clone <ton-repo-url>
cd stream-tierlist

# Installe les dépendances
npm install

# Copie le fichier d'environnement
cp .env.example .env
```

Modifie le fichier `.env` avec tes vraies valeurs :

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=stream-tierlist-xxxxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=stream-tierlist-xxxxx
VITE_FIREBASE_STORAGE_BUCKET=stream-tierlist-xxxxx.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef123456

VITE_ADMIN_PASSWORD=ton_super_mot_de_passe

IGDB_CLIENT_ID=ton_twitch_client_id
IGDB_CLIENT_SECRET=ton_twitch_client_secret
```

### 4. Test local

```bash
# Pour tester avec les Netlify Functions (IGDB) :
npm install -g netlify-cli
netlify dev

# Ou juste le frontend (sans IGDB) :
npm run dev
```

L'app sera accessible sur `http://localhost:8888` (avec netlify dev) ou `http://localhost:5173` (avec vite seul).

### 5. Déploiement sur Netlify

```bash
# Initialise Git si pas déjà fait
git init
git add .
git commit -m "Initial commit"

# Crée un repo GitHub et pousse
# (va sur github.com, crée un repo, puis :)
git remote add origin https://github.com/ton-user/stream-tierlist.git
git push -u origin main
```

Sur **Netlify** :
1. Va sur [app.netlify.com](https://app.netlify.com)
2. Clique **Add new site** → **Import an existing project**
3. Connecte ton repo GitHub
4. Configuration du build :
   - **Build command** : `npm run build`
   - **Publish directory** : `dist`
5. Va dans **Site settings** → **Environment variables**
6. Ajoute TOUTES les variables de ton `.env` :
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_ADMIN_PASSWORD`
   - `IGDB_CLIENT_ID`
   - `IGDB_CLIENT_SECRET`
7. **Redéploie** le site (Deploys → Trigger deploy)

C'est prêt ! 🎉

---

## 📖 Utilisation

### En tant qu'admin

1. Va sur `/admin` et connecte-toi avec ton mot de passe
2. **Crée une année** (ex: 2025)
3. **Importe un CSV** : exporte ton Google Sheet en CSV, puis uploade-le depuis l'onglet "Import CSV"
4. **Cherche les images** : le système va chercher les pochettes IGDB automatiquement
5. **Vérifie** le matching et corrige si nécessaire
6. **Publie** — les jeux sont maintenant visibles pour le vote
7. En fin de saison, **archive** l'année pour fermer les votes

### En tant que votant

1. Va sur la page d'accueil
2. Clique "Voter" sur l'année active
3. Choisis un pseudo
4. Glisse les jeux dans les tiers (ou clique dessus pour le menu)
5. Valide ton vote !

### Structure du CSV

Le CSV doit avoir une colonne contenant les noms des jeux. Le système cherche automatiquement une colonne nommée "Nom", "Jeu", "Game", "Name" ou "Titre". Sinon, la première colonne est utilisée.

Exemple :
```csv
Jeu,Spectateurs
Elden Ring,45
Baldur's Gate 3,32
Lethal Company,28
```

(La colonne "Spectateurs" sera ignorée)

---

## 🔧 Structure du projet

```
stream-tierlist/
├── netlify/
│   └── functions/          # Netlify Functions (IGDB proxy)
│       ├── igdb-search.js  # Recherche IGDB unitaire
│       └── igdb-batch.js   # Recherche IGDB en lot
├── src/
│   ├── components/
│   │   └── Header.jsx
│   ├── lib/
│   │   ├── firebase.js     # Config Firebase
│   │   ├── db.js           # Fonctions Firestore
│   │   ├── igdb.js         # Client IGDB
│   │   └── tierlist.js     # Constantes et calculs
│   ├── pages/
│   │   ├── HomePage.jsx    # Accueil / sélection d'année
│   │   ├── VotePage.jsx    # Interface de vote (drag & drop)
│   │   ├── ResultsPage.jsx # Résultats communautaires
│   │   ├── AdminPage.jsx   # Panel admin complet
│   │   └── AdminLogin.jsx  # Login admin
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── netlify.toml
├── tailwind.config.js
├── vite.config.js
└── package.json
```

---

## Structure Firestore

```
years/
  year-2025/
    year: 2025
    archived: false
    createdAt: timestamp

    games/
      gameId1/
        name: "Elden Ring"
        igdbImageId: "co4jni"
        igdbId: 119133
        createdAt: timestamp

        votes/
          voteId1/
            username: "alex"
            displayName: "Alex"
            tierId: "soty"
            votedAt: timestamp
```
