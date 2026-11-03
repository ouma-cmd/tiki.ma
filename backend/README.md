# 🚀 Backend Laravel API — Tiki.ma

Backend REST API complet développé avec le framework **Laravel** et configuré pour une base de données **MySQL** (`tiki_ma`).

Ce backend alimente à 100% le frontend React (`tiki-ma-react`) et fournit toutes les routes pour l'immobilier, les véhicules, les réservations, les avis et l'authentification.

---

## 🗄️ 1. Configuration de la Base de Données (MySQL)

Par défaut, le fichier `.env` est configuré pour un serveur MySQL local (compatible **XAMPP**, **Laragon**, **WampServer**, ou **Docker**) :

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=tiki_ma
DB_USERNAME=root
DB_PASSWORD=
```

### ⚡ Option A : Importation en 1 Clic (Recommandé & Ultra Rapide)
Un script SQL complet avec toutes les tables et données marocaines est inclus dans [`database/tiki_ma.sql`](database/tiki_ma.sql) :
1. Ouvrez votre gestionnaire MySQL (ex: **phpMyAdmin** `http://localhost/phpmyadmin` ou HeidiSQL / Laragon).
2. Créez une nouvelle base de données nommée **`tiki_ma`** (encodage `utf8mb4_unicode_ci`).
3. Cliquez sur **Importer** > choisissez le fichier [`database/tiki_ma.sql`](database/tiki_ma.sql) > cliquez sur **Exécuter**.
4. ✅ Vos tables (`users`, `properties`, `cars`, `bookings`, `services`, `reviews`, `transfers`) sont immédiatement créées et remplies !

---

## 💻 2. Lancement du Serveur Laravel

Dans le dossier `backend` :

```bash
# 1. Installer les dépendances (si Composer est installé)
composer install

# 2. Générer la clé d'application
php artisan key:generate

# 3. Optionnel si vous n'avez pas importé tiki_ma.sql :
php artisan migrate --seed

# 4. Lancer le serveur backend
php artisan serve
```

> Le backend sera accessible sur **`http://localhost:8000`** et l'API sur **`http://localhost:8000/api`**.

*(Si vous utilisez **XAMPP** ou **Laragon**, vous pouvez aussi placer ce dossier dans `htdocs` ou `www` et y accéder directement via Apache).*

---

## 🔗 3. Connecter le Frontend React au Backend

Dans le dossier `frontend/` :
Créez ou modifiez le fichier `.env` :

```env
VITE_API_URL=http://localhost:8000/api
```

Redémarrez le frontend (`npm run dev`). Le client Axios de `frontend/src/services/api.js` interrogera alors automatiquement votre vrai serveur Laravel et votre base MySQL !

---

## 📋 4. Liste des Endpoints REST Disponibles

| Méthode | Route API | Rôle |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Connexion utilisateur (ou comptes démo `user@tiki.ma`, `immo@tiki.ma`, `auto@tiki.ma`, `admin@tiki.ma`) |
| `POST` | `/api/auth/register` | Inscription voyageur ou hôte |
| `GET` | `/api/auth/me` | Profil utilisateur connecté |
| `POST` | `/api/auth/logout` | Déconnexion |
| `GET` | `/api/properties` | Liste des logements avec filtres (`?type=Riad&city=Marrakech&minPrice=500&maxPrice=3000&guests=4`) |
| `GET` | `/api/properties/{id}` | Fiche détaillée d'un logement |
| `GET` | `/api/properties/{id}/reviews` | Avis d'un logement |
| `GET` | `/api/cars` | Liste des véhicules avec filtres (`?category=SUV%20%26%204x4&agency=...`) |
| `GET` | `/api/cars/categories` | Liste des catégories de véhicules |
| `GET` | `/api/cars/{id}` | Fiche détaillée d'une voiture |
| `PUT` | `/api/cars/{id}` | Mise à jour d'un véhicule (utilisé par `VehicleEditModal.jsx`) |
| `GET` | `/api/cars/{id}/reviews` | Avis d'un véhicule |
| `GET` | `/api/reviews/testimonials` | Témoignages clients récents |
| `GET` | `/api/services` | Prestations de conciergerie |
| `POST` | `/api/transfers` | Réservation d'un transfert aéroport |
| `GET` | `/api/bookings` | Liste des réservations |
| `POST` | `/api/bookings` | Création d'une nouvelle réservation |
| `GET` | `/api/bookings/{ref}` | Détails d'une réservation par sa référence (ex: `TK-842109`) |
| `GET` | `/api/dashboard/metrics` | Statistiques globales pour l'espace hôte |
| `GET` | `/api/dashboard/reservations` | Réservations récentes pour le dashboard |
| `GET` | `/api/dashboard/top-performers`| Hébergements et véhicules les plus rentables |

---

## 👥 5. Comptes Démo Prêts à l'Emploi

Mot de passe par défaut pour tous les comptes : **`password123`**

* **Voyageur :** `user@tiki.ma`
* **Propriétaire Immo :** `immo@tiki.ma`
* **Agence Auto :** `auto@tiki.ma`
* **Administrateur :** `admin@tiki.ma`
