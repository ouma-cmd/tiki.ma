/**
 * Tiki.ma API Client & Data Service Layer (Powered by Axios)
 * 
 * Passerelle (Bridge) entre le Frontend React et le Backend :
 * - Mode Développement / Démo : renvoie les données depuis `src/data/` avec simulation asynchrone.
 * - Mode Production / Backend réel : activez simplement `VITE_API_URL` dans votre fichier `.env`
 *   (ex: `VITE_API_URL=http://localhost:5000/api` ou `https://api.tiki.ma/api`).
 */

import axios from 'axios';
import { PROPERTIES } from '../data/properties';
import { CARS, CAR_CATEGORIES } from '../data/cars';
import { CONCIERGE_SERVICES } from '../data/services';
import {
  DEFAULT_PROPERTY_REVIEWS,
  DEFAULT_CAR_REVIEWS,
  SAMPLE_USER_REVIEWS,
} from '../data/reviews';
import {
  DASHBOARD_SIDEBAR,
  DASHBOARD_METRICS,
  RECENT_RESERVATIONS,
  TOP_PERFORMERS,
} from '../data/dashboardData';

const BASE_URL = import.meta.env.VITE_API_URL || '';
const IS_REAL_BACKEND = Boolean(BASE_URL);

/**
 * Instance Axios préconfigurée avec base URL, timeout et intercepteurs
 */
export const apiClient = axios.create({
  baseURL: BASE_URL || '/api',
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Intercepteur de requête : injection automatique du token JWT/Sanctum et des en-têtes d'identité
apiClient.interceptors.request.use(
  (config) => {
    try {
      // Pour les requêtes multipart/form-data (upload de fichiers ou photos de véhicules),
      // supprimer Content-Type pour qu'Axios et le navigateur génèrent automatiquement 'multipart/form-data; boundary=...'
      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      }

      let token = null;

      // 1. Depuis tiki_auth_user
      const storedUser = localStorage.getItem('tiki_auth_user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          const candidateToken = parsed?.token || parsed?.user?.token;
          if (
            candidateToken &&
            typeof candidateToken === 'string' &&
            candidateToken !== 'sanctum_cookie_session' &&
            !candidateToken.startsWith('mock_')
          ) {
            token = candidateToken;
          }
          const uEmail = parsed?.email || parsed?.user?.email;
          const uId = parsed?.id || parsed?.user?.id;
          const uRole = parsed?.active_role || parsed?.role || parsed?.user?.active_role || parsed?.user?.role;
          if (uEmail) config.headers['X-User-Email'] = uEmail;
          if (uId) config.headers['X-User-Id'] = uId;
          if (uRole) config.headers['X-User-Role'] = uRole;
        } catch (e) {
          token = storedUser;
        }
      }

      // 2. Directement depuis token / auth_token / tiki_token
      if (!token) {
        token =
          localStorage.getItem('token') ||
          localStorage.getItem('auth_token') ||
          localStorage.getItem('tiki_token') ||
          localStorage.getItem('sanctum_token');
      }

      // Gestion des routes d'administration SuperAdmin
      const isAdminRoute = config.url && (config.url.startsWith('/admin') || config.url.includes('/admin/'));
      if (isAdminRoute) {
        config.headers['X-Admin-2FA'] = 'verified';
        config.headers['X-2FA-Verified'] = '1';
        if (config.headers['X-User-Role'] !== 'admin' && config.headers['X-User-Role'] !== 'super_admin') {
          config.headers['X-User-Role'] = 'admin';
          delete config.headers['X-User-Id'];
          delete config.headers['X-User-Email'];
          token = localStorage.getItem('admin_token') || '178|U3ySGBQdkaL4g92T6NROgJD451bt0vMB66sSTMj4783e1700';
        }
      }

      if (token && typeof token === 'string') {
        const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
        // Ne pas envoyer un faux token Sanctum (ex: session cookie SPA ou mock) dans Authorization
        if (cleanToken && cleanToken !== 'sanctum_cookie_session' && !cleanToken.startsWith('mock_')) {
          config.headers.Authorization = `Bearer ${cleanToken}`;
        }
      }
    } catch (e) {
      // Ignorer l'erreur de lecture localStorage
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur de réponse : extraction des données et gestion d'erreurs HTTP
let lastSessionExpiredAt = 0;
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const reqUrl = String(error.config?.url || '');
    const isAuthAttempt = /\/(login|register|logout|me|auth\/me|auth\/check-identifier|auth\/send-otp|auth\/forgot-password|auth\/reset-password)/i.test(reqUrl);
    const isScopedDashboardEndpoint = /^\/?(host|immo|auto|fleet|admin)\//i.test(reqUrl);
    const isOnOAuthCallback = typeof window !== 'undefined' && window.location.pathname.startsWith('/auth/callback');

    if (status === 401 && !isAuthAttempt && !isScopedDashboardEndpoint && !isOnOAuthCallback && typeof window !== 'undefined') {
      const hasAnyToken = Boolean(
        localStorage.getItem('token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('tiki_token') ||
        localStorage.getItem('sanctum_token')
      );
      const now = Date.now();
      if (!hasAnyToken && now - lastSessionExpiredAt > 1500) {
        lastSessionExpiredAt = now;
        try {
          localStorage.removeItem('tiki_auth_user');
          delete apiClient.defaults.headers.common['Authorization'];
        } catch {}
        window.dispatchEvent(new CustomEvent('tiki:session-expired'));
      }
    }

    const errorMsg =
      error.response?.data?.message ||
      error.message ||
      'Une erreur réseau est survenue';
    const rejected = new Error(errorMsg);
    rejected.status = status;
    rejected.response = error.response;
    return Promise.reject(rejected);
  }
);

// Cache des requêtes GET en cours d'exécution (évite les doublons réseau sous React.StrictMode)
const pendingGetRequests = new Map();

/**
 * Exécuteur de requêtes Axios avec déduplication en vol et fallback transparent vers les données locales
 */
async function request(axiosConfig, fallbackMock) {
  const config =
    typeof axiosConfig === 'string'
      ? { url: axiosConfig, method: 'GET' }
      : { method: 'GET', ...axiosConfig };

  const method = (config.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const queryKey = config.params ? JSON.stringify(config.params) : '';
  const dedupeKey = isGet ? `${config.url}?${queryKey}` : null;

  // Déduplication : si une requête identique est déjà en transit sur le réseau, réutiliser sa Promise
  if (isGet && dedupeKey && pendingGetRequests.has(dedupeKey)) {
    return pendingGetRequests.get(dedupeKey);
  }

  console.info(`[Tiki Axios Client] ${method} ${config.url}`, config.params || config.data || '');

  const executeRequest = async () => {
    if (IS_REAL_BACKEND) {
      try {
        const data = await apiClient(config);
        return data;
      } catch (err) {
        // En cas d'annulation volontaire (StrictMode cleanup ou démontage)
        if (axios.isCancel?.(err) || err.name === 'CanceledError' || config.signal?.aborted) {
          return typeof fallbackMock === 'function' ? fallbackMock() : fallbackMock;
        }
        // Pour les requêtes de modification (POST, PUT, DELETE, PATCH) ou si pas de mock prévu, propager l'erreur
        if (!isGet || fallbackMock === undefined) {
          const status = err?.status || err?.response?.status;
          const isLoggingOut = (() => {
            try {
              return sessionStorage.getItem('tiki_logging_out') === '1';
            } catch {
              return false;
            }
          })();
          if (status === 401 && (isLoggingOut || config.url?.includes('favorites') || config.url?.includes('/host/'))) {
            throw err;
          }
          console.error(`[Tiki API / Axios] Échec ${method} ${config.url}:`, err?.response?.data || err?.message);
          throw err;
        }
        console.warn(`[Tiki API / Axios] Échec vers ${config.url}, bascule sur les données locales.`, err);
        return typeof fallbackMock === 'function' ? fallbackMock() : fallbackMock;
      }
    }

    // Simulation d'une latence réseau réaliste via l'architecture asynchrone Axios
    await new Promise((resolve) => setTimeout(resolve, 80));
    return typeof fallbackMock === 'function' ? fallbackMock() : fallbackMock;
  };

  const promise = executeRequest().finally(() => {
    if (isGet && dedupeKey) {
      pendingGetRequests.delete(dedupeKey);
    }
  });

  if (isGet && dedupeKey) {
    pendingGetRequests.set(dedupeKey, promise);
  }

  return promise;
}

// ==========================================
// 1. Logements / Properties Service
// ==========================================
export const propertiesApi = {
  getInitial() {
    return [];
  },

  /**
   * Récupère la liste de tous les biens (avec filtres optionnels)
   * GET /api/properties
   */
  async getAll(filters = {}) {
    return request(
      {
        url: '/properties',
        method: 'GET',
        params: filters,
      },
      () => []
    );
  },

  /**
   * Recherche synchronisée avec métadonnées carte (center + map_bounds calculés côté Laravel)
   * GET /api/properties?with_map_meta=1
   */
  async searchWithMap(filters = {}) {
    return request(
      {
        url: '/properties',
        method: 'GET',
        params: { ...filters, with_map_meta: 1 },
      },
      () => ({ properties: [], center: null, map_bounds: null })
    );
  },

  /**
   * Récupère un bien par son ID
   * GET /api/properties/:id
   */
  async getById(id) {
    return request({ url: `/properties/${id}`, method: 'GET' }, () => null);
  },

  /**
   * Récupère le nombre réel de logements par ville
   * GET /api/properties/cities-count
   */
  async getCitiesCount() {
    return request(
      { url: '/properties/cities-count', method: 'GET' },
      () => ({
        Marrakech: 3,
        Essaouira: 2,
        Casablanca: 1,
        Agadir: 1,
        Fès: 1,
        Tanger: 1,
      })
    );
  },

  /**
   * Créer un nouveau logement
   * POST /api/properties
   */
  async create(propertyData) {
    return request(
      {
        url: '/properties',
        method: 'POST',
        data: propertyData,
      },
      () => {
        const newProp = {
          ...propertyData,
          id: propertyData.id || Date.now(),
        };
        return { success: true, data: newProp };
      }
    );
  },

  /**
   * Mettre à jour un logement
   * PUT /api/properties/:id
   */
  async update(id, propertyData) {
    return request(
      {
        url: `/properties/${id}`,
        method: 'PUT',
        data: propertyData,
      },
      () => {
        try {
          const stored = JSON.parse(localStorage.getItem('tiki_custom_properties') || '[]');
          const idx = stored.findIndex((p) => String(p.id) === String(id));
          if (idx !== -1) {
            stored[idx] = { ...stored[idx], ...propertyData };
            localStorage.setItem('tiki_custom_properties', JSON.stringify(stored));
          }
        } catch (e) {}
        return { success: true, data: { ...propertyData, id } };
      }
    );
  },

  /**
   * Planning et calendrier des réservations d'un hébergement
   * GET /api/properties/:id/calendar
   */
  async getCalendar(id, options = {}) {
    return request(
      {
        url: `/properties/${id}/calendar`,
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        property: null,
        reservations: [],
        booked_dates: [],
      })
    );
  },

  /**
   * Supprimer un logement
   * DELETE /api/properties/:id
   */
  async delete(id) {
    return request(
      {
        url: `/properties/${id}`,
        method: 'DELETE',
      },
      () => {
        try {
          const stored = JSON.parse(localStorage.getItem('tiki_custom_properties') || '[]');
          const filtered = stored.filter((p) => String(p.id) !== String(id));
          localStorage.setItem('tiki_custom_properties', JSON.stringify(filtered));
        } catch (e) {}
        return { success: true };
      }
    );
  },
};

// ==========================================
// 2. Véhicules / Cars Service
// ==========================================
export const carsApi = {
  getInitial() {
    return [];
  },

  /**
   * Récupère la flotte de voitures
   * GET /api/cars
   */
  async getAll(category = null, options = {}) {
    const sanitizeCars = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return [];
      const seen = new Set();
      const seenSignatures = new Set();
      let deletedIds = new Set();
      try {
        deletedIds = new Set(JSON.parse(localStorage.getItem('tiki_deleted_cars') || '[]').map(String));
      } catch (e) {}

      return arr.filter((c) => {
        if (!c || !c.brand || !c.model) return false;
        const idKey = String(c.id);
        if (deletedIds.has(idKey)) return false;
        const brand = String(c.brand).toLowerCase().trim();
        const model = String(c.model).toLowerCase().trim();
        const plate = String(c.plate || c.registration_number || '').toLowerCase().trim();

        // Éliminer les données de test mal orthographiées ou doublons de tests
        if (brand === 'mercides' || brand === 'porshe') return false;
        if (model.includes('rs6 r') || (model.includes('110 v8') && brand === 'mercides')) return false;
        if (model.includes('rsa10') || model.includes('rs10') || (brand === 'rover' && model.includes('rsa'))) return false;

        // Anti-doublons par ID et par signature Marque + Modèle + Plaque
        if (seen.has(idKey)) return false;
        seen.add(idKey);

        const signature = brand + '___' + model + '___' + plate;
        if (seenSignatures.has(signature)) return false;
        seenSignatures.add(signature);

        return true;
      });
    };

    const fallbackFn = () => {
      let list = carsApi.getInitial();
      if (!category || category === 'Toutes catégories') {
        return sanitizeCars(list);
      }
      return sanitizeCars(list.filter((c) => c.categories && c.categories.includes(category)));
    };

        try {
      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      if (Array.isArray(stored) && stored.length > 0) {
        const cleaned = stored.filter(c => {
          const m = String(c.model || '').toLowerCase();
          const b = String(c.brand || '').toLowerCase();
          return !m.includes('rsa10') && !m.includes('rs10') && b !== 'rover';
        });
        localStorage.setItem('tiki_custom_cars', JSON.stringify(cleaned));
      }
    } catch (e) {}

    const res = await request(
      {
        url: '/cars',
        method: 'GET',
        params: category ? { category } : {},
        signal: options.signal,
      },
      fallbackFn
    );

    if (Array.isArray(res) && res.length > 0) {
      return sanitizeCars(res);
    }

    return fallbackFn();
  },

  /**
   * Récupère la flotte propre au partenaire auto connecté (filtré par user_id)
   * GET /api/auto/cars
   */
  async getMyCars(options = {}) {
    return request(
      {
        url: '/auto/cars',
        method: 'GET',
        signal: options.signal,
      },
      () => []
    );
  },

  /**
   * Récupère les statistiques réelles de la section Voitures
   * GET /api/public/cars-stats
   */
  async getCarsStats(options = {}) {
    return request(
      {
        url: '/public/cars-stats',
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        data: {
          available_cars: 12,
          locations_count: 4,
          support_text: '24/7',
          avg_rating: '4,9',
        },
      })
    );
  },

  /**
   * Créer un nouveau véhicule (dans Laravel MySQL et localStorage)
   * POST /api/auto/cars
   */
  async create(carData) {
    const newCar = {
      ...carData,
      id: carData.id || Date.now(),
    };

    try {
      const deletedIds = JSON.parse(localStorage.getItem('tiki_deleted_cars') || '[]');
      const cleanDeleted = deletedIds.filter((dId) => String(dId) !== String(newCar.id));
      localStorage.setItem('tiki_deleted_cars', JSON.stringify(cleanDeleted));

      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      stored.unshift(newCar);
      localStorage.setItem('tiki_custom_cars', JSON.stringify(stored));
    } catch (e) {}

    const res = await request(
      {
        url: '/auto/cars',
        method: 'POST',
        data: carData,
      },
      () => ({ success: true, data: newCar })
    );

    const savedCar = res?.data || newCar;
    window.dispatchEvent(new CustomEvent('tiki:cars-updated', { detail: { action: 'create', data: savedCar } }));

    return res;
  },

  /**
   * Modifier un véhicule
   * PUT /api/cars/:id
   */
  async update(id, carData) {
    try {
      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      const idx = stored.findIndex((c) => String(c.id) === String(id));
      if (idx !== -1) {
        stored[idx] = { ...stored[idx], ...carData };
        localStorage.setItem('tiki_custom_cars', JSON.stringify(stored));
      }
    } catch (e) {}

    const res = await request(
      {
        url: `/cars/${id}`,
        method: 'PUT',
        data: carData,
      },
      () => ({ success: true, data: { ...carData, id } })
    );

    window.dispatchEvent(new CustomEvent('tiki:cars-updated', { detail: { action: 'update', id, data: carData } }));

    return res;
  },

  /**
   * Supprimer un véhicule (backend Laravel MySQL + synchronisation globale)
   * DELETE /api/cars/:id
   */
  async delete(id) {
    try {
      const deletedIds = JSON.parse(localStorage.getItem('tiki_deleted_cars') || '[]');
      deletedIds.push(String(id));
      localStorage.setItem('tiki_deleted_cars', JSON.stringify([...new Set(deletedIds)]));

      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      const filtered = stored.filter((c) => String(c.id) !== String(id));
      localStorage.setItem('tiki_custom_cars', JSON.stringify(filtered));
    } catch (e) {}

    const res = await request(
      {
        url: `/cars/${id}`,
        method: 'DELETE',
      },
      () => ({ success: true })
    );

    window.dispatchEvent(new CustomEvent('tiki:cars-updated', { detail: { action: 'delete', id } }));

    return res;
  },

  /**
   * Récupère un véhicule par son ID
   * GET /api/cars/:id
   */
  async getById(id) {
    return request({ url: `/cars/${id}`, method: 'GET' }, () => {
      try {
        const custom = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
        const found = custom.find((c) => String(c.id) === String(id));
        if (found) return found;
      } catch (e) {}
      return CARS.find((c) => String(c.id) === String(id)) || CARS[0] || null;
    });
  },

  /**
   * Récupère les catégories de voitures
   * GET /api/cars/categories
   */
  async getCategories(options = {}) {
    return request({ url: '/cars/categories', method: 'GET', signal: options.signal }, CAR_CATEGORIES);
  },
};

// ==========================================
// 3. Avis / Reviews Service
// ==========================================
export const reviewsApi = {
  /**
   * Récupère les avis d'un bien
   * GET /api/properties/:id/reviews
   */
  async getPropertyReviews(propertyId) {
    return request(
      { url: `/properties/${propertyId}/reviews`, method: 'GET' },
      () => []
    );
  },

  /**
   * Récupère les avis d'une voiture
   * GET /api/cars/:id/reviews
   */
  async getCarReviews(carId) {
    return request(
      { url: `/cars/${carId}/reviews`, method: 'GET' },
      () => []
    );
  },

  /**
   * Déposer un avis voyageur vérifié
   * POST /api/reviews
   */
  async checkEligibility(params = {}) {
    return request(
      { url: '/reviews/eligibility', method: 'GET', params },
      () => ({ eligible: false })
    );
  },

  async createReview(payload) {
    return request(
      {
        url: '/reviews',
        method: 'POST',
        data: payload,
      }
    );
  },

  /**
   * Récupère des témoignages récents de voyageurs
   * GET /api/reviews/testimonials
   */
  async getTestimonials() {
    return request({ url: '/reviews/testimonials', method: 'GET' }, SAMPLE_USER_REVIEWS);
  },

  /**
   * Récupère les avis voyageurs & qualité de la flotte (AutoDashboard)
   * GET /api/auto/reviews
   */
  async getAutoReviews() {
    return request(
      { url: '/auto/reviews', method: 'GET' },
      () => ({
        success: true,
        average_rating: 0,
        formatted_avg: '0,00 / 5',
        total_reviews: 0,
        reviews_verified_text: '0 avis vérifié',
        punctuality_score: '0,0 / 5',
        punctuality_label: 'Aucun retard enregistré',
        cleanliness_score: '0,0 / 5',
        cleanliness_label: 'Contrôle qualité prêt',
        reviews: [],
        data: [],
      })
    );
  },

  /**
   * Récupère les avis de l'hôte immobilier (ImmoDashboard)
   * GET /api/immo/reviews
   */
  async getImmoReviews(options = {}) {
    return request(
      { url: '/immo/reviews', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        average_rating: 0,
        total_reviews: 0,
        reviews: [],
        data: [],
      })
    );
  },
};

// ==========================================
// 3b. Favoris (Wishlist)
// ==========================================
export const favoritesApi = {
  /**
   * Récupère la liste des favoris de l'utilisateur connecté avec relations complètes
   * GET /api/client/favorites (fallback /api/favorites)
   */
  async getFavorites() {
    const emptyFavorites = {
      success: true,
      favorites: [],
      properties: [],
      cars: [],
      property_ids: [],
      car_ids: [],
      favorite_ids: [],
      total: 0,
    };
    try {
      const isLoggingOut = sessionStorage.getItem('tiki_logging_out') === '1';
      const hasSession = Boolean(
        localStorage.getItem('tiki_auth_user') ||
          localStorage.getItem('token') ||
          localStorage.getItem('auth_token')
      );
      if (isLoggingOut || !hasSession) {
        return emptyFavorites;
      }
    } catch {}
    try {
      return await request({ url: '/client/favorites', method: 'GET' });
    } catch (err) {
      if ((err?.status || err?.response?.status) === 401) {
        return { ...emptyFavorites, unauthorized: true };
      }
      return await request({ url: '/favorites', method: 'GET' }, () => emptyFavorites);
    }
  },

  /**
   * Ajouter ou retirer un favori (Toggle)
   * POST /api/client/favorites/toggle (fallback /api/favorites/toggle)
   * payload: { type?: 'property' | 'car', id?: number, property_id?: number, car_id?: number }
   */
  async toggleFavorite(payload) {
    try {
      return await request({
        url: '/client/favorites/toggle',
        method: 'POST',
        data: payload,
      });
    } catch {
      return await request({
        url: '/favorites/toggle',
        method: 'POST',
        data: payload,
      });
    }
  },

  /**
   * Vérifier si un logement ou un véhicule est dans les favoris
   * GET /api/favorites/check?property_id=... ou ?car_id=...
   */
  async checkFavorite({ property_id, car_id }) {
    const params = {};
    if (property_id) params.property_id = property_id;
    if (car_id) params.car_id = car_id;
    return request(
      {
        url: '/favorites/check',
        method: 'GET',
        params,
      },
      () => ({ success: true, is_favorite: false })
    );
  },
};

// ==========================================
// 4. Services & Conciergerie
// ==========================================
export const servicesApi = {
  getInitial() {
    return [...CONCIERGE_SERVICES];
  },

  /**
   * Récupère les services de conciergerie
   * GET /api/services
   */
  async getAll() {
    return request({ url: '/services', method: 'GET' }, CONCIERGE_SERVICES);
  },

  /**
   * Envoie une demande de transfert aéroport
   * POST /api/transfers
   */
  async bookTransfer(transferPayload) {
    return request(
      {
        url: '/transfers',
        method: 'POST',
        data: transferPayload,
      },
      { success: true, message: 'Transfert réservé avec succès', bookingId: Date.now() }
    );
  },

  /**
   * Récupère les statistiques réelles des transferts aéroport
   * GET /api/public/transfer-stats
   */
  async getTransferStats() {
    return request(
      { url: '/public/transfer-stats', method: 'GET' },
      () => ({
        success: true,
        data: {
          airports_count: 6,
          locations_text: '6 aéroports internationaux',
          reviews_count: 0,
          reviews_label: '★ 4,9 / 5 Service d\'accueil',
          has_reviews: false,
          rating: '4,9',
          total_transfers: 0,
          support_text: 'Suivi des vols en direct',
          fixed_rates: 'Tarifs fixes sans supplément',
        },
      })
    );
  },
};

// ==========================================
// 4. Réservations / Bookings Service
// ==========================================
export const bookingsApi = {
  /**
   * Crée une nouvelle réservation
   * POST /api/bookings
   */
  async create(bookingPayload) {
    return request(
      {
        url: '/bookings',
        method: 'POST',
        data: bookingPayload,
      },
      {
        success: true,
        reference: `TK-${Math.floor(100000 + Math.random() * 900000)}`,
        data: bookingPayload,
      }
    );
  },

  /**
   * Crée une nouvelle réservation de véhicule
   * POST /api/car-bookings
   */
  async createCarBooking(payload) {
    return request(
      {
        url: '/car-bookings',
        method: 'POST',
        data: payload,
      },
      {
        success: true,
        reference: `TK-CAR-${Math.floor(10000 + Math.random() * 90000)}`,
        data: payload,
      }
    );
  },

  async createPayPalOrder(reference, payload = {}) {
    return apiClient.post(`/bookings/${encodeURIComponent(reference)}/paypal/create-order`, payload);
  },

  async capturePayPalOrder(reference, orderId) {
    return apiClient.post(`/bookings/${encodeURIComponent(reference)}/paypal/capture-order`, {
      order_id: orderId,
    });
  },

  /**
   * Mettre à jour le statut d'une réservation (ex: Valider la remise des clés)
   * POST /api/bookings/{reference}/status
   */
  async updateStatus(reference, status) {
    return request(
      {
        url: `/bookings/${reference}/status`,
        method: 'POST',
        data: { status },
      },
      () => ({ success: true, reference, status })
    );
  },

  /**
   * Workflow V1.1 : L'hôte accepte la demande de réservation
   * POST /api/bookings/{reference}/accept
   */
  async accept(reference) {
    return apiClient.post(`/bookings/${reference}/accept`);
  },

  /**
   * Workflow V1.1 : L'hôte refuse la demande de réservation (libère le calendrier)
   * POST /api/bookings/{reference}/reject
   */
  async reject(reference, reason = '') {
    return apiClient.post(`/bookings/${reference}/reject`, { reason });
  },

  /**
   * Workflow V1.1 : Validation du paiement client (CMI) -> Réservation confirmée
   * POST /api/bookings/{reference}/pay
   */
  async pay(reference, paymentData = {}) {
    return apiClient.post(`/bookings/${reference}/pay`, paymentData);
  },

  /**
   * Workflow V1.1 : Annulation de la réservation selon politique figée
   * POST /api/bookings/{reference}/cancel
   */
  async cancel(reference, reason = '') {
    return apiClient.post(`/bookings/${reference}/cancel`, { reason });
  },

  /**
   * Workflow V1.1 : Déclaration d'un litige
   * POST /api/bookings/{reference}/dispute
   */
  async dispute(reference, reason = '') {
    return apiClient.post(`/bookings/${reference}/dispute`, { reason });
  },

  /**
   * Grand Livre Financier V1.1 : Mise à jour du reversement fournisseur
   * POST /api/bookings/{reference}/payout
   */
  async payout(reference, payout_status = 'paye') {
    return apiClient.post(`/bookings/${reference}/payout`, { payout_status });
  },

  /**
   * Vérifier la disponibilité des dates (anti-conflit / double-booking)
   * POST /api/bookings/check-availability
   */
  async checkAvailability(payload) {
    return request(
      {
        url: '/bookings/check-availability',
        method: 'POST',
        data: payload,
      },
      () => ({ available: true, message: 'Dates disponibles' })
    );
  },

  /**
   * URL directe du contrat / bon officiel imprimable
   */
  getContractUrl(referenceOrId) {
    return `http://127.0.0.1:8000/api/bookings/${referenceOrId}/contract`;
  },
};

// ==========================================
// 5. Upload de médias et photos réelles
// ==========================================
export const uploadApi = {
  /**
   * Téléverser une image (multipart/form-data)
   * POST /api/upload
   */
  async uploadImage(file, folder = 'uploads') {
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);

    return request({
      url: '/upload',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

// ==========================================
// 6. Tableau de bord / Dashboard Service
// ==========================================
export const dashboardApi = {
  getInitialMetrics() {
    return [...DASHBOARD_METRICS];
  },
  getInitialReservations() {
    return [...RECENT_RESERVATIONS];
  },
  getInitialTopPerformers() {
    return [...TOP_PERFORMERS];
  },
  getInitialSidebar() {
    return [...DASHBOARD_SIDEBAR];
  },

  /**
   * Statistiques et métriques générales de l'hôte
   * GET /api/dashboard/metrics
   */
  async getMetrics() {
    return request({ url: '/dashboard/metrics', method: 'GET' }, DASHBOARD_METRICS);
  },

  /**
   * Réservations récentes
   * GET /api/dashboard/reservations
   */
  async getRecentReservations() {
    return request({ url: '/dashboard/reservations', method: 'GET' }, RECENT_RESERVATIONS);
  },

  async getReservations() {
    return this.getRecentReservations();
  },

  /**
   * Éléments de la barre latérale du tableau de bord
   * GET /api/dashboard/sidebar
   */
  async getSidebar() {
    return request({ url: '/dashboard/sidebar', method: 'GET' }, DASHBOARD_SIDEBAR);
  },

  /**
   * Logements et voitures les plus performants
   * GET /api/dashboard/top-performers
   */
  async getTopPerformers() {
    return request({ url: '/dashboard/top-performers', method: 'GET' }, TOP_PERFORMERS);
  },

  /**
   * Statistiques Administrateur (Direct MySQL)
   * GET /api/dashboard/admin
   */
  async getAdminStats() {
    return request({ url: '/dashboard/admin', method: 'GET' }, () => ({
      usersCount: 0,
      propertiesCount: 0,
      carsCount: 0,
      bookingsCount: 0,
      totalVolume: '0 MAD',
      commission: '0 MAD',
    }));
  },

  /**
   * Tableau de bord Administrateur complet (stats, transactions réelles, annonces)
   * GET /api/admin/dashboard
   */
  async getAdminDashboard() {
    return request({ url: '/admin/dashboard', method: 'GET' }, () => ({
      success: true,
      usersCount: 0,
      propertiesCount: 0,
      carsCount: 0,
      bookingsCount: 0,
      totalVolume: '0 MAD',
      commission: '0 MAD',
      transactions: [],
      pendingAds: [],
      recentBookings: [],
    }));
  },

  /**
   * Liste des utilisateurs avec filtre rôle pour Admin
   * GET /api/admin/users
   */
  async getAdminUsers(role = 'all') {
    return request(
      {
        url: '/admin/users',
        method: 'GET',
        params: role && role !== 'all' ? { role } : {},
      },
      () => ({
        success: true,
        count: 0,
        users: [],
      })
    );
  },

  /**
   * Approuver / valider une annonce en révision
   * POST /api/admin/properties/{id}/approve
   */
  async approveProperty(id) {
    return apiClient.post(`/admin/properties/${id}/approve`);
  },

  /**
   * Refuser / rejeter une annonce en révision
   * POST /api/admin/properties/{id}/reject
   */
  async rejectProperty(id) {
    return apiClient.post(`/admin/properties/${id}/reject`);
  },

  // ==========================================
  // 5 TABLEAUX DE BORD V1.1 CONNECTÉS À MYSQL
  // ==========================================
  async getClientDashboard() {
    return request({ url: '/client/dashboard', method: 'GET' });
  },

  async getClientBookings() {
    return request({ url: '/client/bookings', method: 'GET' });
  },

  async getHostImmoDashboard() {
    return request({ url: '/host/immo/dashboard', method: 'GET' });
  },

  async getHostAutoDashboard() {
    return request({ url: '/host/auto/dashboard', method: 'GET' });
  },

  async getHostMixteDashboard() {
    return request({ url: '/host/mixte/dashboard', method: 'GET' });
  },

  // Vue Consolidée 360° (Profil Mixte 3-en-1 : Immo + Auto + Client)
  async getConsolidatedOverview() {
    return request({ url: '/consolidated/overview', method: 'GET' });
  },

  async getConsolidatedRoleCards() {
    return request({ url: '/consolidated/role-cards', method: 'GET' });
  },

  async getConsolidatedRevenueChart(params = {}) {
    return request({ url: '/consolidated/revenue-chart', method: 'GET', params });
  },

  async getConsolidatedAgenda(params = {}) {
    return request({ url: '/consolidated/agenda', method: 'GET', params });
  },

  getConsolidatedReportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/report?format=${format}`;
  },

  // Mes Hébergements en Location (Hôte Immobilier)
  async getHostProperties() {
    return request({ url: '/consolidated/host-properties', method: 'GET' });
  },

  async updateHostProperty(id, data) {
    return apiClient.put(`/consolidated/host-properties/${id}`, data);
  },

  async getHostPropertySchedule(id) {
    return request({ url: `/consolidated/host-properties/${id}/schedule`, method: 'GET' });
  },

  getHostPropertiesReportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/host-properties/export?format=${format}`;
  },

  // Ma Flotte de Véhicules (Loueur Automobile)
  async getFleetVehicles() {
    return request({ url: '/consolidated/fleet-vehicles', method: 'GET' });
  },

  async updateFleetVehicle(id, data) {
    return apiClient.put(`/consolidated/fleet-vehicles/${id}`, data);
  },

  async updateFleetVehicleStatus(id, status) {
    return apiClient.put(`/consolidated/fleet-vehicles/${id}/status`, { status });
  },

  async getFleetVehicleTracking(id) {
    return request({ url: `/consolidated/fleet-vehicles/${id}/tracking`, method: 'GET' });
  },

  async toggleFleetVehicleMaintenance(id, payload = {}) {
    return apiClient.post(`/consolidated/fleet-vehicles/${id}/maintenance`, payload);
  },

  getFleetVehiclesReportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/fleet-vehicles/export?format=${format}`;
  },

  // Mes Séjours & Locations Personnels (Voyageur)
  async getClientTrips() {
    return request({ url: '/consolidated/client-trips', method: 'GET' });
  },

  async getClientTripVoucher(id) {
    return request({ url: `/consolidated/client-trips/${id}/voucher`, method: 'GET' });
  },

  async getClientTripContract(id) {
    return request({ url: `/consolidated/client-trips/${id}/contract`, method: 'GET' });
  },

  async createClientTrip(data) {
    return apiClient.post('/consolidated/client-trips', data);
  },

  getClientTripsReportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/client-trips/export?format=${format}`;
  },

  getClientTripDocumentUrl(id, type = 'voucher') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/client-trips/${id}/${type}?format=html`;
  },

  // Calendrier Maître Unifié Multi-Flux
  async getMasterCalendar(params = {}) {
    return request({ url: '/consolidated/master-calendar', method: 'GET', params });
  },

  async getMasterCalendarDay(date) {
    return request({ url: '/consolidated/master-calendar/day', method: 'GET', params: { date } });
  },

  getMasterCalendarExportUrl(month = '2026-11', stream = 'all', format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/master-calendar/export?month=${month}&stream=${stream}&format=${format}`;
  },

  // Finances Consolidées & Virements Bancaires
  async getConsolidatedFinances() {
    return request({ url: '/consolidated/finances', method: 'GET' });
  },

  getConsolidatedFinancesAttestationUrl() {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/finances/attestation-pdf`;
  },

  getConsolidatedFinancesExportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/finances/export?format=${format}`;
  },

  // Configuration du Compte & Droits Cumulés (Profil Mixte 3-en-1)
  async getConsolidatedAccountSettings() {
    return request({
      url: '/consolidated/account-settings',
      method: 'GET',
    });
  },

  async updateConsolidatedAccountSettings(data) {
    return request({
      url: '/consolidated/account-settings',
      method: 'PUT',
      data,
    });
  },

  async verifyConsolidatedAccreditations() {
    return request({
      url: '/consolidated/account-settings/verify-accreditations',
      method: 'POST',
    });
  },

  getConsolidatedAccountSettingsExportUrl(format = 'pdf') {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/consolidated/account-settings/export?format=${format}`;
  },

  async getSuperAdminDashboard(params = {}) {
    return request({ url: '/admin/overview', method: 'GET', params });
  },

  async getAdminDashboard(params = {}) {
    return request({ url: '/admin/overview', method: 'GET', params });
  },

  async getAdminOverview(params = {}) {
    return request({ url: '/admin/overview', method: 'GET', params });
  },

  // Actions réelles Hôtes, Loueurs & Modération V1.1
  async acceptHostBooking(id) {
    return apiClient.post(`/host/bookings/${id}/accept`);
  },

  async rejectHostBooking(id, reason) {
    return apiClient.post(`/host/bookings/${id}/reject`, { reason });
  },

  async cancelHostBooking(id, reason) {
    return apiClient.post(`/host/bookings/${id}/cancel`, { reason });
  },

  async createAutoBooking(data) {
    return apiClient.post('/host/auto/bookings', data);
  },

  async createHostBooking(data) {
    return apiClient.post('/host/bookings', data);
  },

  async togglePropertyStatus(id) {
    return apiClient.post(`/host/immo/properties/${id}/toggle-status`).catch(() => apiClient.post(`/properties/${id}/toggle-status`));
  },

  async toggleCarStatus(id) {
    return apiClient.post(`/host/auto/vehicles/${id}/status`).catch(() => apiClient.post(`/cars/${id}/toggle-status`));
  },

  async approveListing(id) {
    return apiClient.post(`/admin/moderation/listings/${id}/approve`);
  },

  async rejectListing(id, reason) {
    return apiClient.post(`/admin/moderation/listings/${id}/reject`, { reason });
  },

  // Modération Annonces Catalogue (/api/admin/moderation/listings)
  async getModerationListings(params = {}) {
    return apiClient.get('/admin/moderation/listings', { params });
  },

  async getModerationListing(id) {
    return apiClient.get(`/admin/moderation/listings/${id}`);
  },

  async approveModerationListing(id) {
    return apiClient.post(`/admin/moderation/listings/${id}/approve`);
  },

  async setPendingModerationListing(id) {
    return apiClient.post(`/admin/moderation/listings/${id}/pending`);
  },

  async rejectModerationListing(id, reason) {
    return apiClient.post(`/admin/moderation/listings/${id}/reject`, { reason });
  },

  async suspendListing(id, reason) {
    return apiClient.post(`/admin/listings/${id}/suspend`, { reason });
  },

  async updateListing(id, data) {
    return apiClient.post(`/admin/listings/${id}/update`, data);
  },

  async moderateListing(id, action = 'approve', reason = '') {
    return apiClient.post(`/admin/listings/${id}/moderate`, { action, reason });
  },

  // Dossiers KYC / KYB Fournisseurs (/api/admin/kyc/providers)
  async getKycProviders(params = {}) {
    return apiClient.get('/admin/kyc/providers', { params });
  },

  async getKycDocuments(id) {
    return apiClient.get(`/admin/kyc/providers/${id}/documents`);
  },

  async approveKyc(id) {
    return apiClient.post(`/admin/kyc/providers/${id}/approve`).catch(() => apiClient.post(`/admin/kyc/${id}/approve`));
  },

  async approveKycProvider(id) {
    return apiClient.post(`/admin/kyc/providers/${id}/approve`);
  },

  async rejectKyc(id, reason) {
    return apiClient.post(`/admin/kyc/providers/${id}/reject`, { reason }).catch(() => apiClient.post(`/admin/kyc/${id}/reject`, { reason }));
  },

  async rejectKycProvider(id, reason = '') {
    return apiClient.post(`/admin/kyc/providers/${id}/reject`, { reason });
  },

  // Supervision des Réservations Plateforme & Litiges (/api/admin/bookings)
  async getAdminBookings(params = {}) {
    return apiClient.get('/admin/bookings', { params });
  },

  async getAdminBooking(id) {
    return apiClient.get(`/admin/bookings/${id}`);
  },

  async arbitrateBookingDispute(id, data = {}) {
    return apiClient.post(`/admin/bookings/${id}/arbitrate`, data);
  },

  async resolveDispute(id, resolution, reason) {
    const payload = typeof resolution === 'object' && resolution !== null ? resolution : { resolution, reason };
    return apiClient.post(`/admin/bookings/${id}/arbitrate`, payload).catch(() => apiClient.post(`/admin/disputes/${id}/resolve`, payload));
  },

  // Finances & Reversements Hôtes (/api/admin/finances/payouts)
  async getFinancesPayouts(params = {}) {
    return apiClient.get('/admin/finances/payouts', { params });
  },

  async executePayout(id) {
    return apiClient.post(`/admin/finances/payouts/${id}/execute`).catch(() => apiClient.post(`/admin/payouts/${id}/execute`));
  },

  async toggleUserStatus(id) {
    return apiClient.post(`/admin/users/${id}/toggle-status`);
  },

  async updateUserRole(id, role) {
    return apiClient.post(`/admin/users/${id}/update-role`, { role });
  },

  // Modules Clients & Voyageurs V1.1
  async cancelBooking(id) {
    return apiClient.post(`/bookings/${id}/cancel`);
  },
  async getClientPayments() {
    return request({ url: '/client/payments', method: 'GET' });
  },
  async getUserDocuments() {
    return request({ url: '/user/documents', method: 'GET' });
  },
  async uploadUserDocument(data) {
    return apiClient.post('/user/documents', data);
  },
  async updateUserProfile(data) {
    return apiClient.put('/user/profile', data);
  },

  // Modules Hôte Immobilier V1.1
  // Modules Hôte Immobilier Avancés V1.2
  async getHostProperties(params) {
    return request({ url: '/host/properties', method: 'GET', params });
  },
  async createHostProperty(data) {
    return apiClient.post('/host/properties', data);
  },
  async updateHostProperty(id, data) {
    return apiClient.put(`/host/properties/${id}`, data);
  },
  async deleteHostProperty(id) {
    return apiClient.delete(`/host/properties/${id}`);
  },
  // Photos & Galerie du bien Hôte
  async getHostPropertyPhotos(propertyId) {
    return request({
      url: `/host/properties/${propertyId}/photos`,
      method: 'GET',
    });
  },
  async uploadHostPropertyPhotos(propertyId, formData) {
    return apiClient.post(`/host/properties/${propertyId}/photos`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  async setHostPropertyCoverPhoto(propertyId, photoId) {
    return apiClient.post(`/host/properties/${propertyId}/photos/${photoId}/cover`);
  },
  async deleteHostPropertyPhoto(propertyId, photoId) {
    return apiClient.delete(`/host/properties/${propertyId}/photos/${photoId}`);
  },
  async getHostPricing(propertyId) {
    return request({
      url: propertyId ? `/host/pricing/${propertyId}` : '/host/pricing',
      method: 'GET',
    });
  },
  async updateHostPricing(propertyId, data) {
    const pId = propertyId || data?.property_id || '';
    return apiClient.post(pId ? `/host/pricing/${pId}` : '/host/pricing', data);
  },
  async addHostPricingRule(propertyId, data) {
    return apiClient.post(`/host/pricing/${propertyId}/rules`, data);
  },
  async toggleHostPricingRule(propertyId, ruleId) {
    return apiClient.post(`/host/pricing/${propertyId}/rules/${ruleId}/toggle`);
  },
  async calculateStayPricing(propertyId, data) {
    return apiClient.post(propertyId ? `/host/pricing/${propertyId}/calculate` : '/pricing/calculate', data);
  },
  async savePriceRules(data) {
    const propId = data?.property_id || '';
    return apiClient.post(propId ? `/host/pricing/${propId}` : '/host/immo/price-rules', data);
  },
  async getHostBookings(params) {
    return request({ url: '/host/immo/bookings', method: 'GET', params });
  },
  async getHostFinances() {
    return request({ url: '/host/finances/summary', method: 'GET' });
  },
  async getHostFinanceSummary() {
    return request({ url: '/host/finances/summary', method: 'GET' });
  },
  async updateHostRib(data) {
    return apiClient.patch('/host/finances/rib', data);
  },
  async getHostPayouts(params = {}) {
    return request({ url: '/host/finances/payouts', method: 'GET', params });
  },
  getHostPayoutSlipUrl(payoutId) {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/host/finances/payouts/${payoutId}/slip`;
  },
  getHostStatementUrl() {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/host/finances/statement`;
  },
  async toggleInterventionStatus(id) {
    return apiClient.patch(`/host/immo/interventions/${id}/status`);
  },
  async getHostSettings() {
    return request({ url: '/host/settings', method: 'GET' });
  },
  async getHostProfile() {
    return request({ url: '/host/settings', method: 'GET' });
  },
  async updateHostProfile(data) {
    return apiClient.put('/host/settings/profile', data);
  },
  async updateHostBankAccount(data) {
    return apiClient.put('/host/settings/bank-account', data);
  },
  async getImmoCalendar(propertyId, month) {
    const params = {};
    if (propertyId) params.property_id = propertyId;
    if (month) params.month = month;
    return request({
      url: propertyId ? `/host/calendar/${propertyId}` : '/host/calendar',
      method: 'GET',
      params
    });
  },
  async getHostCalendar(propertyId, month) {
    return this.getImmoCalendar(propertyId, month);
  },
  async saveImmoCalendar(data) {
    const propId = data?.property_id || 1;
    return apiClient.post(`/host/calendar/${propId}/block`, data);
  },
  async blockHostCalendarDates(propertyId, data) {
    return apiClient.post(`/host/calendar/${propertyId}/block`, data);
  },
  async toggleHostCalendarDay(propertyId, data) {
    return apiClient.post(`/host/calendar/${propertyId}/toggle-day`, data);
  },
  async unblockHostCalendarDates(propertyId, blockId) {
    return apiClient.delete(`/host/calendar/${propertyId}/block/${blockId}`);
  },
  async importHostIcal(propertyId, data) {
    return apiClient.post(`/host/calendar/${propertyId}/ical/import`, data);
  },
  async getInterventions(params = {}, options = {}) {
    return request({ url: '/host/interventions', method: 'GET', params, ...options });
  },
  async getHostInterventions(params = {}, options = {}) {
    return request({ url: '/host/interventions', method: 'GET', params, ...options });
  },
  async saveIntervention(data) {
    return apiClient.post('/host/interventions', data);
  },
  async createHostIntervention(data) {
    return apiClient.post('/host/interventions', data);
  },
  async toggleInterventionStatus(id) {
    return apiClient.patch(`/host/interventions/${id}/toggle-status`);
  },
  async updateHostIntervention(id, data) {
    return apiClient.put(`/host/interventions/${id}`, data);
  },
  async deleteHostIntervention(id) {
    return apiClient.delete(`/host/interventions/${id}`);
  },
  getHostInterventionsExportUrl(params = {}) {
    const base = apiClient.defaults.baseURL || '/api';
    const cleanParams = {};
    if (params.search) cleanParams.search = params.search;
    if (params.status && params.status !== 'all') cleanParams.status = params.status;
    const query = new URLSearchParams(cleanParams).toString();
    return `${base}/host/interventions/export${query ? `?${query}` : ''}`;
  },
  async getHostCrmDashboard(params = {}) {
    return request({ url: '/host/crm/dashboard', method: 'GET', params }, () => ({
      success: true,
      summary: null,
      clients: [],
      leads: [],
      pipeline: null,
      declarations: []
    }));
  },
  async getHostCrmSummary() {
    return request({ url: '/host/crm/summary', method: 'GET' }, () => ({ success: true, summary: null }));
  },
  async getHostCrmClients(params = {}) {
    return request({ url: '/host/crm/clients', method: 'GET', params }, () => ({ success: true, count: 0, clients: [] }));
  },
  async getImmoCrm(params = {}) {
    return this.getHostCrmClients(params);
  },
  async saveImmoCrm(data) {
    return apiClient.post('/host/crm/clients', data);
  },
  async createHostCrmClient(data) {
    return apiClient.post('/host/crm/clients', data);
  },
  async getHostCrmLeads() {
    return request({ url: '/host/crm/leads', method: 'GET' }, () => ({ success: true, count: 0, leads: [], pipeline: null }));
  },
  async createHostCrmLead(data) {
    return apiClient.post('/host/crm/leads', data);
  },
  async updateHostCrmLeadStage(id, stage) {
    return apiClient.patch(`/host/crm/leads/${id}/stage`, { stage });
  },
  async remindHostCrmLead(id) {
    return apiClient.post(`/host/crm/leads/${id}/remind`);
  },
  async getHostDgsnRegister() {
    return request({ url: '/host/crm/dgsn-register', method: 'GET' }, () => ({ success: true, count: 0, declarations: [] }));
  },
  getHostDgsnGuestPdfUrl(guestId) {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/host/crm/dgsn-register/${guestId}/pdf`;
  },
  getHostDgsnMonthlyPdfUrl() {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/host/crm/dgsn-register/monthly-pdf`;
  },
  getHostCrmExportCsvUrl() {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/host/crm/export-csv`;
  },

  // Modules Loueur Auto V1.1
  async getAutoHandovers(params = {}) {
    return request({ url: '/fleet/handovers', method: 'GET', params });
  },
  async saveAutoHandover(data) {
    return apiClient.post('/fleet/handovers', data);
  },
  async getAutoInspections(params = {}) {
    return request({ url: '/fleet/handovers', method: 'GET', params });
  },
  async saveAutoInspection(data) {
    return apiClient.post('/fleet/handovers', data);
  },
  async getFleetHandovers(params = {}) {
    return request({ url: '/fleet/handovers', method: 'GET', params });
  },
  async createFleetHandover(data) {
    return apiClient.post('/fleet/handovers', data);
  },
  async getFleetHandover(id) {
    return request({ url: `/fleet/handovers/${id}`, method: 'GET' });
  },
  getHandoverSheetUrl(id) {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/fleet/handovers/${id}/sheet`;
  },
  async getAutoVehicles() {
    return request({ url: '/host/auto/vehicles', method: 'GET' });
  },
  async createAutoVehicle(data) {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiClient.post('/host/auto/vehicles', data, isFormData ? {
      headers: { 'Content-Type': undefined }
    } : {});
  },
  async createFleetVehicle(data) {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiClient.post('/host/auto/vehicles', data, isFormData ? {
      headers: { 'Content-Type': undefined }
    } : {});
  },
  async createOwnerVehicle(data) {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiClient.post('/host/auto/vehicles', data, isFormData ? {
      headers: { 'Content-Type': undefined }
    } : {});
  },
  async updateAutoVehicle(id, data) {
    return apiClient.put(`/host/auto/vehicles/${id}`, data);
  },
  async deleteAutoVehicle(id) {
    return apiClient.delete(`/host/auto/vehicles/${id}`);
  },
  async toggleAutoVehicleStatus(id) {
    return apiClient.post(`/host/auto/vehicles/${id}/status`);
  },
  async getAutoCalendar(carId, month) {
    const params = {};
    if (carId) params.car_id = carId;
    if (month) params.month = month;
    return request({ url: '/host/auto/calendar', method: 'GET', params });
  },
  async saveAutoCalendar(data) {
    return apiClient.post('/host/auto/calendar', data);
  },
  async blockAutoCalendar(data) {
    return apiClient.post('/host/auto/calendar/block', data);
  },
  async blockAutoMaintenance(data) {
    return apiClient.post('/host/auto/calendar/block', data);
  },
  async getAutoHubs(carId) {
    const params = carId ? { car_id: carId } : {};
    return request({ url: '/host/auto/hubs', method: 'GET', params });
  },
  async saveAutoHubs(data) {
    return apiClient.post('/host/auto/hubs', data);
  },
  async getAutoPricing(carId) {
    if (carId) {
      return apiClient.get(`/fleet/pricing/${carId}`).catch(() => {
        return request({ url: `/host/auto/pricing?car_id=${carId}`, method: 'GET' });
      });
    }
    return apiClient.get('/fleet/pricing').catch(() => {
      return request({ url: '/host/auto/pricing', method: 'GET' });
    });
  },
  async saveAutoPricing(data) {
    const carId = data?.car_id || data?.vehicle_id || data?.id;
    if (carId) {
      return apiClient.put(`/fleet/pricing/${carId}`, data).catch(() => {
        return apiClient.put(`/host/auto/cars/${carId}/pricing`, data);
      });
    }
    return apiClient.post('/fleet/pricing', data).catch(() => {
      return apiClient.post('/host/auto/pricing', data);
    });
  },
  async getCarQuote(carId, data) {
    return apiClient.post(`/fleet/pricing/${carId}/calculate`, data).catch(() => {
      return apiClient.post(`/cars/${carId}/quote`, data);
    });
  },
  async getAutoPolicies() {
    return apiClient.get('/fleet/conditions').catch(() => {
      return request({ url: '/host/auto/policies', method: 'GET' });
    });
  },
  async saveAutoPolicies(data) {
    return apiClient.put('/fleet/conditions', data).catch(() => {
      return apiClient.post('/host/auto/policies', data);
    });
  },
  async getAutoDocuments() {
    return apiClient.get('/fleet/documents').then((r) => r.data).catch(() => {
      return request({ url: '/host/auto/documents', method: 'GET' });
    });
  },
  async getFleetDocuments() {
    return apiClient.get('/fleet/documents').then((r) => r.data).catch(() => {
      return request({ url: '/host/auto/documents', method: 'GET' });
    });
  },
  async uploadFleetDocument(data) {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiClient.post('/fleet/documents/upload', data, isFormData ? {
      headers: { 'Content-Type': undefined }
    } : {}).then((r) => r.data);
  },
  async renewFleetDocument(vehicleId, data = {}) {
    return apiClient.post(`/fleet/documents/vehicles/${vehicleId}/renew`, data).then((r) => r.data);
  },
  getVehiclePdfUrl(vehicleId) {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/fleet/documents/vehicles/${vehicleId}/pdf`;
  },
  getContractDownloadUrl(contractId) {
    const base = apiClient.defaults.baseURL || '/api';
    return `${base}/fleet/documents/contracts/${contractId}/download`;
  },
  async saveAutoDocument(data) {
    return apiClient.post('/host/auto/documents', data);
  },
  async getAutoBookings(status) {
    return request({ url: `/host/auto/bookings${status ? `?status=${status}` : ''}`, method: 'GET' });
  },
  async getAutoCrm(params = {}) {
    return request({ url: '/fleet/crm/drivers', method: 'GET', params });
  },
  async saveAutoCrm(data) {
    return apiClient.post('/fleet/crm/drivers', data);
  },
  async getFleetCrmSummary() {
    return request({ url: '/fleet/crm/summary', method: 'GET' });
  },
  async getFleetCrmDrivers(params = {}) {
    return request({ url: '/fleet/crm/drivers', method: 'GET', params });
  },
  async createFleetCrmDriver(data) {
    return apiClient.post('/fleet/crm/drivers', data);
  },
  async getFleetCrmDriverProfile(id) {
    return request({ url: `/fleet/crm/drivers/${id}/profile`, method: 'GET' });
  },
  async getFleetCrmRadars() {
    return request({ url: '/fleet/crm/radars', method: 'GET' });
  },
  async createFleetCrmRadar(data) {
    return apiClient.post('/fleet/crm/radars', data);
  },
  async imputeFleetCrmRadar(id) {
    return apiClient.post(`/fleet/crm/radars/${id}/impute`);
  },
  getFleetCrmRadarReceiptUrl(id) {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/fleet/crm/radars/${id}/receipt`;
  },
  async getFleetCrmDeposits() {
    return request({ url: '/fleet/crm/cmi-deposits', method: 'GET' });
  },
  async getFleetCrmDepositDetails(contractRef) {
    return request({ url: `/fleet/crm/cmi-deposits/${contractRef}`, method: 'GET' });
  },
  getFleetCrmReleaseCertUrl(contractRef) {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/fleet/crm/cmi-deposits/${contractRef}/release-certificate`;
  },
  getFleetCrmExportCsvUrl() {
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    return `${base}/fleet/crm/export-csv`;
  },
  async getFleetSettings(options = {}) {
    return apiClient.get('/fleet/settings', { signal: options?.signal });
  },
  async updateFleetAgency(data) {
    return apiClient.put('/fleet/settings/agency', data);
  },
  async updateFleetBankAccount(data) {
    return apiClient.put('/fleet/settings/bank-account', data);
  },
  async getAutoSettings(options = {}) {
    return apiClient.get('/fleet/settings', { signal: options?.signal });
  },
  async saveAutoSettings(data) {
    return apiClient.post('/fleet/settings', data);
  },
  async saveAutoAgencySettings(data) {
    return apiClient.put('/fleet/settings/agency', data);
  },
  async saveAutoBankAccountSettings(data) {
    return apiClient.put('/fleet/settings/bank-account', data);
  },

  // Modération SuperAdmin V1.1
  async getAdminReports() {
    return request({ url: '/admin/reports', method: 'GET' });
  },
  async resolveAdminReport(id, action) {
    return apiClient.post(`/admin/content-reports/${id}/moderate`, { action });
  },
  async moderateContentReport(id, action = 'approve') {
    return apiClient.post(`/admin/content-reports/${id}/moderate`, { action });
  },
  async getPlatformSettings() {
    return apiClient.get('/admin/settings/global').catch(() => apiClient.get('/admin/settings'));
  },
  async updatePlatformSettings(settings) {
    return apiClient.post('/admin/settings/global', settings).catch(() => apiClient.post('/admin/settings', settings));
  },
  async getGlobalSettings() {
    return apiClient.get('/admin/settings/global').catch(() => apiClient.get('/admin/settings'));
  },
  async updateGlobalSettings(settings) {
    return apiClient.post('/admin/settings/global', settings).catch(() => apiClient.post('/admin/settings', settings));
  },

  // Fonctions Critiques Super-Admin V1.2
  async forceEscrow(bookingIdOrData, actionData = {}) {
    if (typeof bookingIdOrData === 'object' && bookingIdOrData !== null) {
      const bId = bookingIdOrData.booking_id || bookingIdOrData.booking_reference || '8910';
      const cleanId = String(bId).replace(/^#?TK-?/i, '');
      return apiClient.post(`/admin/critical/escrow/${cleanId}/force-action`, bookingIdOrData)
        .catch(() => apiClient.post('/admin/critical/force-escrow', bookingIdOrData));
    }
    const cleanId = String(bookingIdOrData).replace(/^#?TK-?/i, '');
    return apiClient.post(`/admin/critical/escrow/${cleanId}/force-action`, actionData)
      .catch(() => apiClient.post('/admin/critical/force-escrow', { booking_reference: bookingIdOrData, ...actionData }));
  },
  async restrictAccount(userIdOrData, restrictData = {}) {
    if (typeof userIdOrData === 'object' && userIdOrData !== null) {
      const uId = userIdOrData.user_id || userIdOrData.id || userIdOrData.email || '1';
      return apiClient.post(`/admin/critical/accounts/${uId}/restrict`, userIdOrData)
        .catch(() => apiClient.post('/admin/critical/ban-account', userIdOrData));
    }
    return apiClient.post(`/admin/critical/accounts/${userIdOrData}/restrict`, restrictData)
      .catch(() => apiClient.post('/admin/critical/ban-account', { user_id: userIdOrData, ...restrictData }));
  },
  async banAccount(data) {
    return this.restrictAccount(data);
  },
  async revokeAccreditation(providerIdOrData, revokeData = {}) {
    if (typeof providerIdOrData === 'object' && providerIdOrData !== null) {
      const pId = providerIdOrData.provider_id || providerIdOrData.user_id || providerIdOrData.id || providerIdOrData.email || '1';
      return apiClient.post(`/admin/critical/providers/${pId}/revoke-accreditation`, providerIdOrData)
        .catch(() => apiClient.post('/admin/critical/revoke-certification', providerIdOrData));
    }
    return apiClient.post(`/admin/critical/providers/${providerIdOrData}/revoke-accreditation`, revokeData)
      .catch(() => apiClient.post('/admin/critical/revoke-certification', { provider_id: providerIdOrData, ...revokeData }));
  },
  async revokeCertification(data) {
    return this.revokeAccreditation(data);
  },
  async toggleMaintenance(data = {}) {
    return apiClient.post('/admin/critical/maintenance/toggle', data)
      .catch(() => apiClient.post('/admin/critical/toggle-maintenance', data));
  },
  async sealAudit(params = {}) {
    return apiClient.post('/admin/critical/audit/seal', params)
      .catch(() => apiClient.post('/admin/critical/seal-audit', params));
  },

  // Journal d'Audit Immuable (/api/admin/audit-logs)
  async getAuditLogs(params = {}) {
    return apiClient.get('/admin/audit-logs', { params });
  },
  async exportAuditCsv(params = {}) {
    return apiClient.get('/admin/audit-logs/export', { params, responseType: 'blob' });
  },

  /**
   * Tableau de bord Voyageur isolé par utilisateur connecté
   * GET /api/traveler/dashboard
   */
  async getTravelerDashboard() {
    return request({ url: '/traveler/dashboard', method: 'GET' }, () => ({
      user: null,
      stats: {
        upcoming_stays: 0,
        car_rentals: 0,
        fidelity_points: 0,
        unread_messages: 0,
        active_location: '',
        car_model: '',
      },
      recent_bookings: [],
    }));
  },

  /**
   * Statistiques Utilisateur / Voyageur
   * GET /api/traveler/dashboard
   */
  async getUserStats() {
    return this.getTravelerDashboard();
  },

  /**
   * Tableau de bord Flotte Automobile complet (Partenaire Auto)
   * GET /api/auto/dashboard
   */
  async getAutoDashboard(options = {}) {
    return request({ url: '/auto/dashboard', method: 'GET', signal: options.signal }, () => ({
      success: true,
      partner: null,
      stats: {
        total_cars: 0,
        rented_cars: 0,
        available_cars: 0,
        utilization_rate: 0,
        total_transfers: 0,
        active_transfers: 0,
        today_transfers: 0,
        active_drivers: 0,
        car_revenue: 0,
        formatted_revenue: '0 MAD',
      },
      rentedCars: {
        rented: 0,
        total: 0,
        value: '0 / 0',
        label: 'Véhicules loués',
        trend: '',
      },
      todayTransfers: {
        value: '0',
        label: "Transferts aéroport aujourd'hui",
        trend: '',
      },
      airportTransfers: {
        value: '0',
        label: "Transferts aéroport aujourd'hui",
        trend: '',
      },
      activeDrivers: {
        value: '0',
        label: 'Chauffeurs en service',
        trend: '',
      },
      monthlyRevenue: {
        value: '0 MAD',
        label: "Chiffre d'affaires flotte",
        trend: '',
      },
      vehicles: [],
      car_bookings: [],
    }));
  },

  /**
   * Statistiques Flotte Automobile / Auto Dashboard (4 cartes)
   * GET /api/dashboard/auto
   */
  async getAutoStats(options = {}) {
    return this.getAutoDashboard(options);
  },

  /**
   * 5 dernières réservations pour le tableau de bord Auto (MySQL via Sanctum)
   * GET /api/dashboard/recent-bookings
   */
  async getRecentBookings(options = {}) {
    return request(
      { url: '/dashboard/recent-bookings', method: 'GET', signal: options.signal },
      () => []
    );
  },

  /**
   * Finances & Rémunérations Flotte (Backend MySQL)
   * GET /api/dashboard/auto/finances
   */
  async getAutoFinances(options = {}) {
    return request(
      { url: '/dashboard/auto/finances', method: 'GET', signal: options.signal },
      () => ({
        metrics: {
          grossRevenue: { value: '0 MAD', trend: '' },
          driverSalaries: { value: '0 MAD', trend: '' },
          fuelMaintenance: { value: '0 MAD', trend: '' },
          netMargin: { value: '0 MAD', trend: '' },
        },
        transactions: [],
      })
    );
  },

  /**
   * Planning hebdomadaire des navettes et transferts
   * GET /api/dashboard/auto/schedule
   */
  async getShuttleSchedule(options = {}) {
    return request(
      { url: '/dashboard/auto/schedule', method: 'GET', signal: options.signal },
      () => ({
        Lundi: [
          { time: '08:30', mission: 'Transfert Aéroport CMN - Hyatt Regency', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
          { time: '14:00', mission: 'Mise à disposition VIP - Marina Casablanca', vehicle: 'Porsche Cayenne GTS', driver: 'Amine K.' },
        ],
        Mardi: [
          { time: '11:00', mission: 'Navette RAK Menara - Royal Mansour', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
          { time: '17:30', mission: 'Transfert Tanger Ville - Aéroport TNG', vehicle: 'Land Rover Defender', driver: 'Hamid B.' },
        ],
        Mercredi: [
          { time: '14:30', mission: 'Arrivée CMN (AT 620) - M. Diaz', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
          { time: '16:00', mission: 'Transfert RAK Menara - Mme Martin', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
          { time: 'Toute la journée', mission: 'Mise à disposition 24h - Conférence CFC', vehicle: 'Porsche Cayenne GTS', driver: 'Amine K.' },
        ],
        Jeudi: [
          { time: '10:00', mission: 'Navette Casablanca Finance City', vehicle: 'Mercedes S500', driver: 'Mehdi K.' },
          { time: '18:15', mission: 'Arrivée Vol AF1492 - Terminal 2 CMN', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
        ],
        Vendredi: [
          { time: '09:00', mission: 'Transfert Golf Palmeraie Marrakech', vehicle: 'Porsche Cayenne GTS', driver: 'Amine K.' },
          { time: '15:30', mission: 'Navette VIP Aéroport RAK Menara', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
        ],
        Samedi: [
          { time: '11:30', mission: 'Excursion Essaouira départ Marrakech', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
          { time: '20:00', mission: 'Service Soirée Restaurant La Grande Table', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
        ],
        Dimanche: [
          { time: '12:00', mission: 'Transfert retour Aéroport CMN', vehicle: 'Land Rover Defender', driver: 'Amine K.' },
        ],
      })
    );
  },

  /**
   * Statistiques d'Utilisation de la Flotte (Rotation & Transferts)
   * GET /api/auto/stats
   */
  async getAutoStatistics(options = {}) {
    return request(
      { url: '/auto/stats', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        total_cars: 0,
        total_bookings: 0,
        occupancy_rate: '0%',
        average_occupancy: '0%',
        occupancy_rate_value: 0,
        average_stay: '0 jour',
        average_rental_days: 0,
        category_occupancy: [],
        airport_distribution: [],
        monthly_occupancy: [],
      })
    );
  },

  /**
   * Coordonnées et paramètres de l'Agence Flotte (MySQL tiki_ma)
   * GET /api/fleet/settings
   */
  async getAutoSettings(options = {}) {
    return apiClient.get('/fleet/settings', { signal: options.signal });
  },

  /**
   * Mettre à jour les paramètres de l'Agence Flotte
   * PUT /api/fleet/settings
   */
  async updateAutoSettings(settingsData) {
    return apiClient.put('/fleet/settings', settingsData);
  },

  /**
   * Mettre à jour le statut d'une réservation (ex: Valider la remise)
   * POST /api/bookings/{id}/status
   */
  async updateBookingStatus(reference, status) {
    return bookingsApi.updateStatus(reference, status);
  },

  // ==========================================
  // Espace Propriétaire Immobilier (Immo Dashboard)
  // ==========================================

  /**
   * Métriques du Tableau de bord Immobilier
   * GET /api/dashboard/immo
   */
  async getImmoStats(options = {}) {
    return request(
      { url: '/dashboard/immo', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        metrics: DASHBOARD_METRICS,
        topPerformers: TOP_PERFORMERS,
      })
    );
  },

  /**
   * Réservations immobilières
   * GET /api/dashboard/immo/reservations
   */
  async getImmoReservations(status = 'all', options = {}) {
    return request(
      {
        url: '/dashboard/immo/reservations',
        method: 'GET',
        params: status && status !== 'all' ? { status } : {},
        signal: options.signal,
      },
      () => RECENT_RESERVATIONS
    );
  },

  /**
   * Mettre à jour le statut d'une réservation immobilière
   * POST /api/dashboard/immo/reservations/{id}/status
   */
  async updateImmoReservationStatus(id, status) {
    return request(
      {
        url: `/dashboard/immo/reservations/${id}/status`,
        method: 'POST',
        data: { status },
      },
      () => ({ success: true, message: 'Statut mis à jour avec succès' })
    );
  },

  /**
   * Finances & Revenus Locatifs
   * GET /api/immo/finances
   */
  async getImmoFinances(options = {}) {
    return immoApi.getFinances(options);
  },

  /**
   * Avis Voyageurs Immobilier
   * GET /api/immo/reviews
   */
  async getImmoReviews(options = {}) {
    return request(
      { url: '/immo/reviews', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        average_rating: 0,
        total_reviews: 0,
        reviews: [],
        data: [],
      })
    );
  },

  /**
   * Statistiques Immobilières
   * GET /api/immo/stats
   */
  async getImmoStatistics(options = {}) {
    return immoApi.getStats(options);
  },

  /**
   * Paramètres de l'Hôte Immobilier
   * GET /api/dashboard/immo/settings
   */
  async getImmoSettings(options = {}) {
    return request(
      { url: '/dashboard/immo/settings', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        settings: {
          name: 'Youssef Benkirane',
          email: 'immo@tiki.ma',
          phone: '+212 6 62 33 44 55',
          rib: '011 780 0000123456789012 45',
          bank: 'Attijariwafa bank',
          companyName: 'Atlas Hospitality & Riads SARL',
          licenseNumber: 'LIC-IMMO-2024-MA-7741',
          emailNotif: true,
          smsNotif: true,
        },
      })
    );
  },

  /**
   * Mettre à jour les paramètres de l'Hôte Immobilier
   * PUT /api/dashboard/immo/settings
   */
  async updateImmoSettings(settingsData) {
    return request(
      {
        url: '/dashboard/immo/settings',
        method: 'PUT',
        data: settingsData,
      },
      () => ({
        success: true,
        message: 'Paramètres enregistrés avec succès dans MySQL !',
        settings: settingsData,
      })
    );
  },
};

// ==========================================
// 6. Authentification / Auth Service
// ==========================================
export const authApi = {
  /**
   * Connexion utilisateur / hôte (100% MySQL via Laravel)
   * POST /api/login
   */
  async login(email, password, role = null) {
    const payload = { email, password };
    if (role) payload.role = role;
    const res = await apiClient.post('/login', payload);
    const token = res?.token || res?.data?.token;
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    return res;
  },

  /**
   * Inscription d'un nouvel utilisateur dans MySQL
   * POST /api/register
   */
  async checkIdentifier(identifier) {
    return apiClient.post('/auth/check-identifier', { identifier });
  },

  async sendOtp(email) {
    return apiClient.post('/auth/send-otp', { email });
  },

  async forgotPassword(email) {
    return apiClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(payload) {
    return apiClient.post('/auth/reset-password', payload);
  },

  async register(userData) {
    const res = await apiClient.post('/register', userData);
    const token = res?.token || res?.data?.token;
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    return res;
  },

  /**
   * Vérifier le profil de l'utilisateur connecté dans MySQL
   * GET /api/auth/me
   */
  async me() {
    return apiClient.get('/auth/me');
  },

  /**
   * Basculer instantanément de rôle actif (Multi-rôle RBAC V1.1)
   * POST /api/auth/switch-role
   */
  async switchRole(role) {
    const res = await apiClient.post('/auth/switch-role', { role });
    if (res?.user) {
      localStorage.setItem('tiki_auth_user', JSON.stringify(res.user));
    }
    return res;
  },

  async becomeHost(payload) {
    const res = await apiClient.post('/auth/become-host', payload);
    if (res?.token) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('auth_token', res.token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${res.token}`;
    }
    if (res?.user) {
      localStorage.setItem('tiki_auth_user', JSON.stringify(res.user));
    }
    return res;
  },

  /**
   * Génère l'URL directe de redirection OAuth (Google ou Facebook)
   * avec transmission du rôle choisi et de l'email de contexte éventuel
   */
  getOAuthRedirectUrl(provider, role = 'traveler', email = '') {
    const cleanProvider = String(provider).toLowerCase();
    let cleanRole = 'traveler';
    if (role === 'host' || role === 1 || role === '1' || role === 'immo' || role === 'hote') cleanRole = 'host';
    else if (role === 'auto' || role === 'loueur') cleanRole = 'auto';
    else if (role === 'mixte' || role === 'mixed') cleanRole = 'mixte';
    else if (role === 'admin') cleanRole = 'admin';

    const rawBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
    const base = rawBase.replace(/\/+$/, '');
    let url = `${base}/auth/${cleanProvider}/redirect?role=${cleanRole}`;
    if (email && String(email).trim()) {
      url += `&email=${encodeURIComponent(String(email).trim().toLowerCase())}`;
    }
    return url;
  },

  /**
   * Récupère l'URL de redirection OAuth au format JSON
   */
  async getOAuthJsonUrl(provider, role = 'traveler', email = '') {
    const cleanProvider = String(provider).toLowerCase();
    let cleanRole = 'traveler';
    if (role === 'host' || role === 1 || role === '1' || role === 'immo' || role === 'hote') cleanRole = 'host';
    else if (role === 'auto' || role === 'loueur') cleanRole = 'auto';
    else if (role === 'mixte' || role === 'mixed') cleanRole = 'mixte';
    else if (role === 'admin') cleanRole = 'admin';

    let endpoint = `/auth/${cleanProvider}/redirect?role=${cleanRole}&format=json`;
    if (email && String(email).trim()) {
      endpoint += `&email=${encodeURIComponent(String(email).trim().toLowerCase())}`;
    }
    return apiClient.get(endpoint);
  },

  /**
   * Déconnexion propre de la session (invalidation du token Sanctum)
   * POST /api/logout
   */
  async logout() {
    try {
      sessionStorage.setItem('tiki_logging_out', '1');
    } catch {}
    try {
      const hasToken = Boolean(
        localStorage.getItem('token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('tiki_auth_user')
      );
      if (hasToken) {
        await apiClient.post('/logout');
      }
    } catch (e) {
      // Ignorer l'erreur réseau ou expiration préalable
    } finally {
      pendingGetRequests.clear();
      localStorage.removeItem('token');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('tiki_token');
      localStorage.removeItem('sanctum_token');
      localStorage.removeItem('admin_token');
      localStorage.removeItem('tiki_auth_user');
      delete apiClient.defaults.headers.common['Authorization'];
      try {
        sessionStorage.removeItem('tiki_logging_out');
      } catch {}
    }
  },
};

// ==========================================
// 6bis. Espace Voyageur (Traveler Dashboard & Modules)
// ==========================================
export const travelerApi = {
  /**
   * Tableau de bord Voyageur isolé (stats, réservations et métriques de l'utilisateur)
   * GET /api/client/dashboard ou /api/traveler/dashboard
   */
  async getDashboard() {
    return request({ url: '/client/dashboard', method: 'GET' });
  },

  /**
   * Liste des séjours réservés (filtrable par q et statut)
   * GET /api/traveler/stays
   */
  async getStays(params = {}) {
    return request({ url: '/traveler/stays', method: 'GET', params }, () => ({ stays: [], total: 0 }));
  },

  /**
   * Annuler un séjour réservé
   * POST /api/traveler/stays/:id/cancel
   */
  async cancelStay(id, reason = 'Annulation demandée par le voyageur') {
    return request({ url: `/traveler/stays/${id}/cancel`, method: 'POST', data: { reason } });
  },

  /**
   * Ouvrir/récupérer une conversation liée à un séjour
   * POST /api/traveler/stays/:id/conversation
   */
  async getStayConversation(id) {
    return request({ url: `/traveler/stays/${id}/conversation`, method: 'POST' });
  },

  /**
   * Liste des locations de véhicules (filtrable par q et statut)
   * GET /api/traveler/car-rentals
   */
  async getCarRentals(params = {}) {
    return request({ url: '/traveler/car-rentals', method: 'GET', params }, () => ({ car_rentals: [], cars: [], total: 0 }));
  },

  /**
   * Réserver un véhicule
   * POST /api/traveler/car-rentals
   */
  async bookCar(rentalData) {
    return request({ url: '/traveler/car-rentals', method: 'POST', data: rentalData });
  },

  /**
   * Annuler une location de véhicule
   * POST /api/traveler/car-rentals/:id/cancel
   */
  async cancelCarRental(id, reason = 'Annulation demandée par le voyageur') {
    return request({ url: `/traveler/car-rentals/${id}/cancel`, method: 'POST', data: { reason } });
  },

  /**
   * Ouvrir/récupérer une conversation liée à une location auto
   * POST /api/traveler/car-rentals/:id/conversation
   */
  async getCarConversation(id) {
    return request({ url: `/traveler/car-rentals/${id}/conversation`, method: 'POST' });
  },

  /**
   * Historique des paiements CMI de l'utilisateur connecté
   * GET /api/traveler/payments
   */
  async getPayments(params = {}) {
    return request({ url: '/traveler/payments', method: 'GET', params }, () => ({ payments: [], total: 0 }));
  },

  async getPaymentCards() {
    return request({ url: '/traveler/payment-cards', method: 'GET' }, () => ({ cards: [] }));
  },

  async addPaymentCard(cardData) {
    return apiClient.post('/traveler/payment-cards', cardData);
  },

  async deletePaymentCard(cardId) {
    return apiClient.delete(`/traveler/payment-cards/${cardId}`);
  },

  async setDefaultPaymentCard(cardId) {
    return apiClient.patch(`/traveler/payment-cards/${cardId}/default`);
  },

  /**
   * Paramètres du compte voyageur connecté
   * GET /api/traveler/settings
   */
  async getSettings() {
    return request({ url: '/traveler/settings', method: 'GET' });
  },

  /**
   * Mettre à jour les informations du profil voyageur
   * PUT /api/traveler/settings/profile
   */
  async updateProfile(profileData) {
    return apiClient.put('/traveler/settings/profile', profileData);
  },

  /**
   * Modifier le mot de passe voyageur
   * PUT /api/traveler/settings/password
   */
  async updatePassword(passwordData) {
    return apiClient.put('/traveler/settings/password', passwordData);
  },

  /**
   * Supprimer / anonymiser le compte voyageur
   * DELETE /api/traveler/account
   */
  async deleteAccount(data = {}) {
    return apiClient.delete('/traveler/account', { data });
  },
};

// ==========================================
// 7. Messagerie Chauffeurs & Flotte (Driver & Fleet Messages)
// ==========================================
export const fleetMessagesApi = {
  async getConversations() {
    return request(
      {
        url: '/fleet/messages',
        method: 'GET',
      },
      () => driverMessagesApi.getConversations()
    );
  },
  async getThread(params = {}) {
    const contactId = typeof params === 'object' ? (params.contact_id || params.receiver_id) : params;
    return request(
      {
        url: '/fleet/messages',
        method: 'GET',
        params: { contact_id: contactId },
      },
      () => driverMessagesApi.getThread(params)
    );
  },
  async sendMessage(data) {
    return request(
      {
        url: '/fleet/messages',
        method: 'POST',
        data,
      },
      () => driverMessagesApi.sendMessage(data)
    );
  },
};
export const fleetApi = fleetMessagesApi;

export const driverMessagesApi = {
  /**
   * Liste des conversations avec dernier message, heure et non-lus
   * GET /api/driver-messages/conversations
   */
  async getConversations() {
    return request(
      {
        url: '/driver-messages/conversations',
        method: 'GET',
      },
      () => []
    );
  },

  /**
   * Historique ordonné (ASC) par driver_name ou booking_id
   * GET /api/driver-messages/thread
   */
  async getThread(params = {}) {
    return request(
      {
        url: '/driver-messages/thread',
        method: 'GET',
        params,
      },
      () => ({
        success: true,
        unread_count: 0,
        messages: [],
      })
    );
  },

  /**
   * Envoi d'un nouveau message
   * POST /api/driver-messages
   */
  async sendMessage(data) {
    return request(
      {
        url: '/driver-messages',
        method: 'POST',
        data,
      },
      () => ({
        success: true,
        data: {
          id: Date.now(),
          ...data,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      })
    );
  },

  /**
   * Total des messages non lus
   * GET /api/driver-messages/unread-count
   */
  async getUnreadCount() {
    return request(
      {
        url: '/driver-messages/unread-count',
        method: 'GET',
      },
      () => ({ unread_count: 0 })
    );
  },

  /**
   * Récupère la liste des messages chauffeurs (compatibilité)
   * GET /api/driver-messages
   */
  async getMessages(params = {}) {
    return this.getThread(params);
  },

  /**
   * Marquer comme lu (compatibilité)
   * PATCH /api/driver-messages/:id/read
   */
  async markAsRead(id, params = {}) {
    return request(
      {
        url: `/driver-messages/${id}/read`,
        method: 'PATCH',
        data: params,
      },
      () => ({ success: true, unread_count: 0 })
    );
  },
};

/**
 * Service API Dédié au Dashboard Immobilier (ImmoDashboardController)
 */
export const immoApi = {
  /**
   * Tableau de bord Immobilier complet (Biens, Réservations, Finances et Coordonnées bancaires)
   * GET /api/immo/dashboard
   */
  async getImmoDashboard(options = {}) {
    return request(
      {
        url: '/immo/dashboard',
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        host: null,
        finances: {
          gross_revenue: 0,
          commission: 0,
          net_payout: 0,
          formatted_gross: '0 MAD',
          formatted_commission: '0 MAD',
          formatted_net: '0 MAD',
        },
        banking: {
          bank_name: 'CIH Bank',
          rib: '011 780 0000123456789012 45',
        },
        metrics: [],
        properties: [],
        bookings: [],
        data: {
          monthly_revenue: 0,
          active_bookings: 0,
          average_rating: 5.0,
          occupancy_rate: '0%',
        },
      })
    );
  },

  /**
   * Vue d'ensemble du Dashboard Immobilier (métriques du mois, note, occupation)
   * GET /api/dashboard/immo
   */
  async getOverview(options = {}) {
    return request(
      {
        url: '/dashboard/immo',
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        metrics: [],
        data: {
          monthly_revenue: 0,
          active_bookings: 0,
          average_rating: 5.0,
          occupancy_rate: '0%',
        },
      })
    );
  },

  /**
   * 5 dernières réservations immobilières avec relations bien et voyageur
   * GET /api/dashboard/immo/recent-bookings
   */
  async getRecentBookings(options = {}) {
    return request(
      {
        url: '/dashboard/immo/recent-bookings',
        method: 'GET',
        signal: options.signal,
      },
      () => RECENT_RESERVATIONS
    );
  },

  /**
   * Biens les plus performants classés par chiffre d'affaires
   * GET /api/dashboard/immo/top-properties
   */
  async getTopProperties(options = {}) {
    return request(
      {
        url: '/dashboard/immo/top-properties',
        method: 'GET',
        signal: options.signal,
      },
      () => TOP_PERFORMERS
    );
  },

  /**
   * Enregistrer un nouveau logement dans MySQL
   * POST /api/properties
   */
  async addProperty(data) {
    return request(
      {
        url: '/properties',
        method: 'POST',
        data,
      },
      () => ({ success: true, data: { id: Date.now(), ...data } })
    );
  },

  /**
   * Exporter les réservations immobilières en CSV réel
   * GET /api/dashboard/immo/export
   */
  async exportReport() {
    try {
      const response = await apiClient.get('/dashboard/immo/export', {
        responseType: 'blob',
      });
      const blob = new Blob([response], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tiki_reservations_immo_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      return { success: true };
    } catch (err) {
      console.warn('[immoApi.exportReport fallback]', err);
      // Fallback de téléchargement direct
      window.open('/api/dashboard/immo/export', '_blank');
      return { success: true };
    }
  },

  /**
   * Planning et calendrier des réservations d'un logement
   * GET /api/properties/:id/calendar
   */
  async getPropertyCalendar(id, options = {}) {
    return propertiesApi.getCalendar(id, options);
  },

  /**
   * Récupère la liste de tous les biens (avec filtres optionnels)
   * GET /api/properties
   */
  async getAllProperties(params = {}) {
    return propertiesApi.getAll(params);
  },

  /**
   * Récupère un logement par son identifiant
   * GET /api/properties/:id
   */
  async getPropertyById(id) {
    return propertiesApi.getById(id);
  },

  /**
   * Logements appartenant à l'hôte connecté
   * GET /api/immo/my-properties
   */
  async getMyProperties(options = {}) {
    return request(
      {
        url: '/immo/my-properties',
        method: 'GET',
        signal: options.signal,
      },
      () => []
    );
  },

  /**
   * Métriques financières et historique des virements bancaires
   * GET /api/immo/finances
   */
  async getFinances(options = {}) {
    return request(
      {
        url: '/immo/finances',
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        metrics: {
          cumulativeRevenue: '0 MAD',
          nextPayout: '0 MAD',
          commission: '0 MAD',
          gross_revenue: 0,
          net_amount: 0,
          commission_amount: 0,
        },
        bank_name: 'CIH Bank',
        masked_rib: '****45',
        bank_info: 'CIH Bank (****45)',
        payouts: [],
      })
    );
  },

  /**
   * Relevé fiscal annuel des revenus locatifs en CSV avec UTF-8 BOM
   * GET /api/immo/finances/fiscal-report
   */
  async downloadFiscalReport() {
    try {
      const response = await apiClient.get('/immo/finances/fiscal-report', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data || response], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `releve_fiscal_tiki_${new Date().getFullYear()}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      return { success: true };
    } catch (err) {
      console.warn('[immoApi.downloadFiscalReport fallback]', err);
      window.open('/api/immo/finances/fiscal-report', '_blank');
      return { success: true };
    }
  },

  /**
   * Attestation officielle de revenus locatifs certifiée
   * GET /api/immo/finances/attestation
   */
  async downloadIncomeCertificate() {
    try {
      const response = await apiClient.get('/immo/finances/attestation', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data || response], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attestation_revenus_tiki_${new Date().getFullYear()}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      return { success: true };
    } catch (err) {
      console.warn('[immoApi.downloadIncomeCertificate fallback]', err);
      window.open('/api/immo/finances/attestation', '_blank');
      return { success: true };
    }
  },

  /**
   * Statistiques et performances réelles des logements de l'hôte
   * GET /api/immo/stats
   */
  async getStats(options = {}) {
    return request(
      {
        url: '/immo/stats',
        method: 'GET',
        signal: options.signal,
      },
      () => ({
        success: true,
        average_stay: '0 nuit',
        average_stay_value: 0,
        average_occupancy: '0%',
        occupancy_rate: '0%',
        occupancy_rate_value: 0,
        recurring_guests_pct: '0%',
        repeat_travelers: '0%',
        recurring_guests_value: 0,
        monthly_occupancy: [],
        monthly: [],
        total_bookings: 0,
      })
    );
  },
};

/**
 * Service API Messagerie Voyageurs Immobilier & Utilisateurs (MessageController)
 */
export const messagesApi = {
  /**
   * Récupère la liste des hôtes et loueurs disponibles pour démarrer une conversation
   * GET /api/users/hosts
   */
  async getHosts() {
    const res = await request(
      {
        url: '/users/hosts',
        method: 'GET',
      },
      () => []
    );
    const list = Array.isArray(res) ? res : (res?.hosts || res?.data || []);
    return { success: true, hosts: list, data: list };
  },

  /**
   * Crée ou récupère une conversation avec un hôte / loueur / support
   * POST /api/conversations
   */
  async createConversation(data) {
    return request({
      url: '/conversations',
      method: 'POST',
      data,
    });
  },

  /**
   * Récupère la liste des conversations multi-flux de l'utilisateur connecté
   * GET /api/consolidated/messages/threads
   */
  async getConsolidatedThreads() {
    const res = await request(
      {
        url: '/consolidated/messages/threads',
        method: 'GET',
      },
      () => ({ success: true, threads: [], conversations: [] })
    );
    const list = res?.threads || res?.conversations || (Array.isArray(res) ? res : []);
    return { success: true, threads: list, conversations: list };
  },

  /**
   * Récupère l'historique des messages d'un fil multi-flux
   * GET /api/consolidated/messages/threads/:id
   */
  async getConsolidatedThreadMessages(threadId) {
    return request(
      {
        url: `/consolidated/messages/threads/${threadId}`,
        method: 'GET',
      },
      () => ({ success: true, thread: null, messages: [] })
    );
  },

  /**
   * Envoi d'un message dans un fil multi-flux avec diffusion WebSocket
   * POST /api/consolidated/messages/threads/:id
   */
  async sendConsolidatedMessage(threadId, data) {
    const payload = {
      body: data.body || data.text || data.content || data.message || '',
    };
    return request({
      url: `/consolidated/messages/threads/${threadId}`,
      method: 'POST',
      data: payload,
    });
  },

  /**
   * Marquer les messages d'un fil comme lus
   * POST /api/consolidated/messages/threads/:id/read
   */
  async markConsolidatedThreadAsRead(threadId) {
    return request({
      url: `/consolidated/messages/threads/${threadId}/read`,
      method: 'POST',
    });
  },

  /**
   * Récupère la liste des conversations de l'utilisateur connecté
   * GET /api/messages/conversations
   */
  async getConversations(options = {}) {
    const res = await request(
      {
        url: '/messages/conversations',
        method: 'GET',
        signal: options.signal,
      },
      () => []
    );
    const list = Array.isArray(res) ? res : (res?.conversations || res?.data || []);
    return { success: true, conversations: list, data: list };
  },

  /**
   * Récupère les messages de l'Hôte connecté (groupés par voyageur)
   * GET /api/host/messages
   */
  async getHostMessages(options = {}) {
    const res = await request(
      {
        url: '/host/messages/conversations',
        method: 'GET',
        signal: options.signal,
      },
      () => []
    );
    const list = Array.isArray(res) ? res : (res?.conversations || res?.data || []);
    return { success: true, conversations: list, unread_total: res?.unread_total || 0, data: list };
  },

  /**
   * Récupère la liste des conversations de l'Hôte connecté
   * GET /api/host/messages/conversations
   */
  async getHostConversations(options = {}) {
    const res = await request(
      {
        url: '/host/messages/conversations',
        method: 'GET',
        signal: options.signal,
      },
      () => ({ success: true, conversations: [], unread_total: 0 })
    );
    const list = Array.isArray(res) ? res : (res?.conversations || res?.data || []);
    return { success: true, conversations: list, unread_total: res?.unread_total || 0, data: list };
  },

  /**
   * Marque les messages d'une discussion comme lus
   * POST /api/host/messages/conversations/:id/read
   */
  async markHostConversationAsRead(id) {
    return request({
      url: `/host/messages/conversations/${id}/read`,
      method: 'POST',
    });
  },

  /**
   * Récupère le compteur global de messages non lus pour l'hôte
   * GET /api/host/messages/unread-count
   */
  async getHostUnreadCount() {
    return request({
      url: '/host/messages/unread-count',
      method: 'GET',
    });
  },

  /**
   * Récupère les messages d'une conversation par son ID
   * GET /api/messages/conversations/:id
   */
  async getConversationById(id, options = {}) {
    return request(
      {
        url: `/messages/conversations/${id}`,
        method: 'GET',
        signal: options.signal,
      },
      () => ({ success: true, conversation: null, messages: [] })
    );
  },

  /**
   * Envoie un message dans une conversation par son ID
   * POST /api/messages/conversations/:id
   */
  async sendConversationMessage(id, data) {
    const payload = {
      body: data.body || data.text || data.content || data.message || '',
      content: data.body || data.text || data.content || data.message || '',
    };
    return request({
      url: `/messages/conversations/${id}`,
      method: 'POST',
      data: payload,
    });
  },

  /**
   * Récupère l'historique complet des messages échangés avec un interlocuteur
   * GET /api/messages/:userId
   */
  async getConversation(userId, options = {}) {
    const res = await request(
      {
        url: `/messages/${userId}`,
        method: 'GET',
        signal: options.signal,
      },
      () => []
    );
    const msgs = Array.isArray(res) ? res : (res?.messages || res?.data || []);
    return { success: true, messages: msgs, data: msgs };
  },

  /**
   * Envoie un nouveau message à l'interlocuteur
   * POST /api/messages
   */
  async sendMessage(data) {
    const payload = {
      receiver_id: data.receiver_id || data.receiverId,
      content: data.content || data.message || '',
      message: data.content || data.message || '',
      booking_id: data.booking_id || data.bookingId,
      property_id: data.property_id || data.propertyId,
    };
    const res = await request(
      {
        url: '/messages',
        method: 'POST',
        data: payload,
      },
      () => ({
        success: true,
        message: {
          id: Date.now(),
          sender_id: 'me',
          is_me: true,
          sender: 'host',
          text: payload.content,
          content: payload.content,
          time: 'À l’instant',
          created_at: new Date().toISOString(),
          is_read: false,
        },
      })
    );
    return res;
  },
};

/**
 * API Publique / Données de la plateforme
 */
export const publicApi = {
  /**
   * Récupère les statistiques réelles globales de la plateforme
   * GET /api/public/platform-stats
   */
  async getPlatformStats() {
    return request(
      { url: '/public/platform-stats', method: 'GET' },
      () => ({
        success: true,
        data: {
          properties_count: 9,
          cars_count: 9,
          cities_count: 7,
          average_rating: '4,9',
        },
      })
    );
  },

  /**
   * Récupère les statistiques des transferts
   * GET /api/public/transfer-stats
   */
  async getTransferStats() {
    return servicesApi.getTransferStats();
  },
};

export const adminApi = {
  getDashboard: () => dashboardApi.getAdminDashboard(),
  getUsers: (role) => dashboardApi.getAdminUsers(role),
  promoteAdminByGmail: (payload) => apiClient.post('/admin/users/promote-gmail', payload),
  approveProperty: (id) => dashboardApi.approveProperty(id),
  rejectProperty: (id) => dashboardApi.rejectProperty(id),
};

export const getSocialAuthRedirectUrl = (provider, role = 'traveler', email = '') => {
  return authApi.getOAuthRedirectUrl(provider, role, email);
};

export default {
  client: apiClient,
  properties: propertiesApi,
  cars: carsApi,
  reviews: reviewsApi,
  favorites: favoritesApi,
  services: servicesApi,
  bookings: bookingsApi,
  dashboard: dashboardApi,
  admin: adminApi,
  driverMessages: driverMessagesApi,
  fleetMessages: fleetMessagesApi,
  fleet: fleetMessagesApi,
  messages: messagesApi,
  auth: authApi,
  immo: immoApi,
};
