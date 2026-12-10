# Tiki.ma — Plateforme Immobilière, Location Auto & Conciergerie

Application full-stack **Laravel 12 (API + Sanctum + Socialite)** et **React 18 / Vite**.

## 1. Installation locale (sans Docker)

### Backend (`backend/`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

### Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

## 2. Tests automatisés

### Tests unitaires Frontend (Vitest)
```bash
cd frontend
npm test
```

### Tests d’intégration Backend (PHPUnit + SQLite `:memory:`)
```bash
cd backend
php artisan test
```

### Réinitialisation des données de test (avant session QA)
```bash
cd backend
php artisan tiki:reset-test-data --force
```

## 3. Déploiement Docker

```bash
cp .env.docker.example .env
# Renseigner APP_KEY et les secrets OAuth dans .env
docker compose up --build -d
```
- **Frontend** : http://localhost:8080 (Nginx SPA + proxy `/api` & `/storage`)
- **Backend API** : http://localhost:8000
- **MySQL** : `localhost:3306`

## 4. Points de sécurité & hygiène à compléter avant mise en production
- Exiger exclusivement `auth:sanctum` (supprimer l’usage des headers `X-User-Id` / `X-User-Email` hors environnement local).
- Vérifier les middlewares de rôle (`admin`, `host`, `auto`) sur toutes les routes sensibles de `backend/routes/api.php`.
- Configurer HTTPS, `SESSION_SECURE_COOKIE=true`, `CORS` strict et `APP_DEBUG=false` en production.
- Ajouter ESLint / Prettier côté frontend pour un contrôle statique complet dans la CI.
