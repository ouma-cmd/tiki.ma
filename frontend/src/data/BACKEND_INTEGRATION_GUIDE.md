# 🚀 Guide d'Intégration Backend (Tiki.ma)

Ce dossier `src/data/` regroupe toutes les données du site de manière **100% isolée et indépendante de l'interface utilisateur**.

Grâce à cette architecture, brancher un backend (Node.js/Express, Laravel, Django, Python/FastAPI, Spring Boot, Supabase, Firebase...) se fait **en quelques minutes sans toucher aux composants React**.

---

## 📁 Structure du dossier `src/data/`

| Fichier | Rôle & Contenu |
| :--- | :--- |
| `properties.js` | Catalogue complet des logements (Riads, Villas, Appartements, photos HD, équipements, prix, avis). |
| `cars.js` | Flotte automobile (SUV, Berlines de luxe, économiques, fiches techniques, tarifs journaliers). |
| `services.js` | Services de conciergerie (Transferts aéroport, chauffeurs privés, circuits VIP, excursions désert). |
| `dashboardData.js` | Données de l'espace propriétaire (Revenus, taux d'occupation, réservations récentes, top performers). |
| `reviews.js` | Métriques d'évaluation et avis clients détaillés. |
| `constants.js` | Villes du Maroc, coordonnées GPS de la carte, liste des commodités, helpers de formatage. |
| `index.js` | Point d'entrée unique exportant l'ensemble des données. |

---

## 🔌 Comment brancher votre Backend réel

Un service API prêt à l'emploi est disponible dans **`src/services/api.js`**.

### Étape 1 : Créer votre fichier `.env` à la racine
```env
VITE_API_URL=http://localhost:5000/api
```
*(Remplacez par l'URL de votre serveur Node/Express, Laravel, Django, etc.)*

### Étape 2 : C'est tout !
Lorsque `VITE_API_URL` est défini, `src/services/api.js` envoie automatiquement de vraies requêtes HTTP via le client **Axios** (avec gestion des headers, tokens JWT et intercepteurs) vers vos endpoints backend. Si le backend est indisponible ou non configuré, le frontend bascule automatiquement sur les données locales de `src/data/`.

---

## 📋 Spécification des Endpoints REST attendus

### 1. Logements (`Properties`)
- `GET /api/properties` : Liste des logements
  - Paramètres URL optionnels : `?type=Riad&city=Marrakech&minPrice=500&maxPrice=3000&guests=4&search=anour`
- `GET /api/properties/:id` : Détails d'un logement par son identifiant

**Format JSON d'un logement :**
```json
{
  "id": 0,
  "name": "Riad Anour — Patio et fontaine",
  "type": "Riad",
  "city": "Marrakech",
  "price": 1200,
  "rating": 4.97,
  "bedrooms": 4,
  "bathrooms": 3,
  "guests": 8,
  "amenities": ["Climatisation", "Wifi inclus", "Terrasse", "Hammam"],
  "tag": "Top Riad",
  "reviewsCount": 184,
  "image": "https://...",
  "gallery": ["https://...", "https://..."]
}
```

---

### 2. Véhicules (`Cars`)
- `GET /api/cars` : Flotte automobile complète
  - Paramètres URL optionnels : `?category=SUV%20%26%204x4`
- `GET /api/cars/:id` : Fiche technique et détails d'une voiture

**Format JSON d'un véhicule :**
```json
{
  "id": 0,
  "brand": "Dacia",
  "model": "Duster 4×4",
  "specs": "Automatique · 5 places · Diesel",
  "pricePerDay": 350,
  "tag": "Disponible",
  "categories": ["Économique", "SUV & 4x4"],
  "transmission": "Automatique EDC",
  "fuel": "Diesel",
  "seats": 5,
  "doors": 5,
  "luggage": "3 valises",
  "rating": 4.88,
  "reviewsCount": 142,
  "photos": [
    { "url": "https://...", "title": "Extérieur", "caption": "..." }
  ]
}
```

---

### 3. Services de Conciergerie
- `GET /api/services` : Liste des prestations
- `POST /api/transfers` : Réservation d'un transfert aéroport
  - Payload : `{ "airport": "RAK", "flightNumber": "AT620", "dateTime": "2026-11-13T14:30", "vehicleType": "Van" }`

---

### 4. Réservations (`Bookings`)
- `POST /api/bookings` : Enregistrement d'une réservation de séjour
  - Payload :
```json
{
  "propertyId": 0,
  "arrivalDate": "2026-11-13",
  "departureDate": "2026-11-18",
  "guests": 2,
  "traveler": {
    "firstName": "Karim",
    "lastName": "El Mansouri",
    "email": "karim@email.com",
    "phone": "+212 600 000 000"
  },
  "options": {
    "airportTransfer": true,
    "carRental": false
  },
  "totalPrice": 7260
}
```

---

### 5. Espace Propriétaire (`Dashboard`)
- `GET /api/dashboard/metrics` : Statistiques clés (revenus, réservations, avis)
- `GET /api/dashboard/reservations` : Réservations récentes
- `GET /api/dashboard/top-performers` : Classement des annonces les plus rentables

---

### 6. Authentification
- `POST /api/auth/login` : `{ "email": "...", "password": "..." }`
- `POST /api/auth/register` : `{ "fullName": "...", "email": "...", "password": "...", "role": "host"|"traveler" }`
