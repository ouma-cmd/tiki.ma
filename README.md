# 🌴 tiki.ma — Auto, Immobilier et Services Premium au Maroc 🇲🇦

Plateforme web marocaine moderne tout-en-un réunissant **la location de logements de prestige**, **la location de véhicules haut de gamme**, et **la conciergerie VIP**.

Construit avec **React 18**, **Vite 5**, **React Router v6/v7**, **Axios** avec Intercepteurs, et structuré selon les standards de la **Clean Architecture**.

---

## 🌟 Fonctionnalités Principales (Features)

- 🏡 **Immobilier & Logements Authentiques** : Riads traditionnels, villas de luxe avec piscine, penthouses dans les principales villes marocaines (Marrakech, Casablanca, Agadir, Fès, Tanger, Chefchaouen, Essaouira).
- 🚗 **Flotte Automobile Premium** : Voitures de prestige (Mercedes Classe S, Porsche Cayenne GTS, Tesla Model Y, Land Cruiser 300) avec options chauffeur privé et livraison aéroport.
- ✈️ **Conciergerie & Transferts Aéroports** : Réservation de navettes vers 9 aéroports marocains (CMN, RAK, AGA, FEZ, TNG...), suivi des vols en temps réel, excursions et circuits touristiques VIP.
- 📊 **Tableau de Bord Multi-Rôles** : Interface de gestion pour les hôtes avec suivi des revenus (MAD), taux d'occupation, KPIs financiers et calendrier des réservations.
- 🔐 **Système d'Authentification Avancé** : Inscription & connexion avec gestion des rôles (**Voyageur** vs **Hôte/Propriétaire**), persistance des sessions (LocalStorage), et passerelle dédiée "Espace Hôte".
- 🗺️ **Recherche & Filtrage Avancés** : Filtres interactifs par ville, type de bien, fourchette de prix, capacité d'accueil et vue Carte dynamique.
- 📱 **Design 100% Responsive & Mobile-First** : Optimisé pour smartphones, tablettes et ordinateurs, avec barre de navigation mobile dédiée (`MobileNav`).

---

## 🛠️ Stack Technique (Technologies)

| Technologie | Rôle dans l'application |
| :--- | :--- |
| **React 18** | Bibliothèque front-end réactive (Hooks, Context, composants modulaires) |
| **Vite 5** | Bundler ultra-rapide avec Hot Module Replacement (HMR < 50ms) |
| **React Router v6/v7** | Routage déclaratif côté client (`BrowserRouter`, `Routes`, `Route`, `useNavigate`) |
| **Axios** | Client HTTP avec intercepteurs automatiques pour injecter les JWT et formater les erreurs |
| **Redux Toolkit & React-Redux** | Gestion globale centralisée de l'état (Auth, Réservations, Favoris, Toasts) avec Slices et sélecteurs mémoïsés |
| **CSS3 Modulaire** | Design System épuré sans framework lourd, basé sur les variables CSS (`variables.css`, `layout.css`, `pages.css`) |

---

## 📁 Architecture du Projet (Clean Architecture)

Le projet est organisé pour faciliter l'ajout ultérieur d'un dossier `backend/` :

```text
tiki-ma-react/
├── frontend/                        # Application Front-End React
│   ├── public/                      # Fichiers statiques et logos
│   │   └── logo.webp                # Logo officiel tiki.ma haute définition
│   ├── src/
│   │   ├── assets/                  # Images et ressources statiques
│   │   ├── components/              # Composants réutilisables et découpés
│   │   │   ├── common/              # DatePicker, InfoModal, LightboxModal, CookieBanner
│   │   │   ├── layout/              # Header, Navbar, Footer
│   │   │   ├── cards/               # PropertyCard, CarCard
│   │   │   └── Icons.jsx            # Bibliothèque d'icônes SVG centralisée
│   │   ├── store/                   # ⚡ Gestion d'état centralisée Redux Toolkit
│   │   │   ├── index.js             # Configuration du Store (configureStore)
│   │   │   ├── hooks.js             # Hooks typés (useAuth, useBooking, useFavorites, useToast)
│   │   │   └── slices/              # Slices modulaires Redux Toolkit
│   │   │       ├── authSlice.js     # Authentification, rôles RBAC & session localStorage
│   │   │       ├── bookingSlice.js  # Panier, étapes de réservation & calculs tarifaires
│   │   │       ├── favoritesSlice.js# Gestion des favoris (Wishlist) & sync localStorage
│   │   │       └── toastSlice.js    # Notifications interactives automatiques
│   │   ├── data/                    # Données statiques & guides d'intégration
│   │   │   ├── properties.js        # Données des riads, villas et appartements
│   │   │   ├── cars.js              # Données de la flotte de véhicules
│   │   │   ├── services.js          # Services de conciergerie et transfert
│   │   │   ├── dashboardData.js     # Données simulées du tableau de bord
│   │   │   └── BACKEND_INTEGRATION_GUIDE.md # Documentation complète pour connecter une API
│   │   ├── pages/                   # Vues associées aux routes de l'application
│   │   │   ├── HomePage.jsx         # Accueil (Bannières, vitrines, chiffres clés)
│   │   │   ├── SearchPage.jsx       # Recherche avec filtres et carte interactive
│   │   │   ├── PropertyDetailPage.jsx # Fiche détaillée logement, galerie & calendrier
│   │   │   ├── CarsPage.jsx         # Catalogue des voitures et catégories
│   │   │   ├── CarDetailPage.jsx    # Fiche détaillée véhicule & réservation
│   │   │   ├── ConciergePage.jsx    # Services conciergerie & réservation transfert
│   │   │   ├── BookingPage.jsx      # Tunnel de paiement et confirmation en 4 étapes
│   │   │   ├── OwnerPage.jsx        # Estimateur de revenus locatifs pour propriétaires
│   │   │   ├── HostGatewayPage.jsx  # Passerelle de choix hôte existant vs nouveau
│   │   │   ├── AuthPage.jsx         # Connexion & Inscription multi-rôles
│   │   │   ├── DashboardPage.jsx    # Tableau de bord hôte avec métriques réelles
│   │   │   └── ContactPage.jsx      # Formulaire de contact et coordonnées au Maroc
│   │   ├── router/                  # Configuration du routage
│   │   │   ├── AppRoutes.jsx        # Définition des routes et redirections
│   │   │   └── ScrollToTop.jsx      # Réinitialisation automatique du scroll
│   │   ├── services/                # Couche de communication HTTP
│   │   │   └── api.js               # Client Axios avec Fallback automatique
│   │   ├── styles/                  # Feuilles de styles CSS modulaires
│   │   │   ├── variables.css        # Tokens graphiques, couleurs (--r: #1353ef), typographie
│   │   │   ├── global.css           # Reset CSS et styles de base
│   │   │   ├── layout.css           # En-tête, navigation, menus déroulants, barres de recherche
│   │   │   └── pages.css            # Styles des pages, grilles, bannières et formulaires
│   │   ├── utils/                   # Fonctions utilitaires
│   │   │   ├── formatters.js        # Formatage des prix MAD et dates
│   │   │   └── storage.js           # Gestion sécurisée du LocalStorage
│   │   ├── App.jsx                  # Composant racine avec layout global
│   │   └── main.jsx                 # Point d'entrée ReactDOM avec BrowserRouter
│   ├── index.html                   # Document HTML principal (Figtree font)
│   ├── package.json                 # Dépendances (React 18, React Router v7, Axios, Vite)
│   ├── vite.config.js               # Configuration du build Vite
│   └── README.md                    # Documentation du frontend
└── backend/                         # (Optionnel) Emplacement prévu pour l'API REST
```

---

## 🚦 Guide de Démarrage Rapide

### Prérequis
- [Node.js](https://nodejs.org/) v18 ou version supérieure installée.
- Gestionnaire de paquets `npm`.

### Installation et Lancement
1. Accédez au dossier `frontend` :
   ```bash
   cd frontend
   ```

2. Installez les dépendances :
   ```bash
   npm install
   ```

3. Lancez le serveur de développement local :
   ```bash
   npm run dev
   ```
   L'application sera accessible sur `http://localhost:5173`.

4. Pour compiler l'application pour la production :
   ```bash
   npm run build
   ```

5. Pour prévisualiser la version de production :
   ```bash
   npm run preview
   ```

---

## 🔗 Intégration Backend (Axios & API)

Le fichier `src/services/api.js` intègre une couche d'abstraction intelligente basée sur **Axios** :

- **Sans backend (Mode Démo / Mock)** : L'application fonctionne de manière autonome à 100% grâce aux données locales de `src/data/`.
- **Avec backend (Mode Réel)** : Créez simplement un fichier `.env` dans le dossier `frontend` :
  ```env
  VITE_API_URL=http://localhost:5000/api
  ```
  Le client Axios basculera automatiquement vers vos endpoints réels :
  - `GET /api/properties` & `GET /api/properties/:id`
  - `GET /api/cars` & `GET /api/cars/:id`
  - `POST /api/transfers`
  - `POST /api/bookings`
  - `GET /api/dashboard/metrics`
  - `POST /api/auth/login` & `POST /api/auth/register`

Les tokens JWT sont automatiquement stockés et injectés dans l'en-tête `Authorization: Bearer <token>` de chaque requête sortante.

---

## 🛣️ Table des Routes de l'Application

| Route URL | Composant | Description |
| :--- | :--- | :--- |
| `/` | `HomePage` | Page d'accueil avec vitrines et bannières |
| `/search` | `SearchPage` | Moteur de recherche et carte des logements |
| `/property/:id` | `PropertyDetailPage` | Fiche détaillée d'un logement |
| `/cars` | `CarsPage` | Flotte de voitures de luxe |
| `/car/:id` | `CarDetailPage` | Fiche détaillée d'un véhicule |
| `/services` | `ConciergePage` | Services de conciergerie et transferts |
| `/book` | `BookingPage` | Tunnel de réservation et récapitulatif |
| `/owner` | `OwnerPage` | Estimateur de gains locatifs pour propriétaires |
| `/host-access` | `HostGatewayPage` | Portail de sélection hôte existant / nouveau |
| `/auth` | `AuthPage` | Authentification (Connexion / Inscription) |
| `/dashboard/*` | `DashboardPage` | Tableau de bord analytique |
| `/contact` | `ContactPage` | Formulaire de contact et adresses |

---

## 📄 Licence & Crédits
- **Plateforme** : [tiki.ma](https://tiki.ma) — Tous droits réservés © 2026.
- **Conception & Architecture** : React 18 Modular Architecture.
