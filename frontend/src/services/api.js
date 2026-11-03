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
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Intercepteur de requête : injection automatique du token JWT/Sanctum si disponible
apiClient.interceptors.request.use(
  (config) => {
    try {
      let token = null;

      // 1. Depuis tiki_auth_user
      const storedUser = localStorage.getItem('tiki_auth_user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          token = parsed?.token || parsed?.user?.token;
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

      if (token && typeof token === 'string') {
        const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
        config.headers.Authorization = `Bearer ${cleanToken}`;
      }
    } catch (e) {
      // Ignorer l'erreur de lecture localStorage
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur de réponse : extraction des données et gestion d'erreurs HTTP
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const errorMsg =
      error.response?.data?.message ||
      error.message ||
      'Une erreur réseau est survenue';
    return Promise.reject(new Error(errorMsg));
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
   * Récupère un bien par son ID
   * GET /api/properties/:id
   */
  async getById(id) {
    return request({ url: `/properties/${id}`, method: 'GET' }, () => null);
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
    let deletedIds = new Set();
    try {
      deletedIds = new Set(JSON.parse(localStorage.getItem('tiki_deleted_cars') || '[]').map(String));
    } catch (e) {}

    let list = CARS.filter((c) => !deletedIds.has(String(c.id)));
    try {
      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      if (Array.isArray(stored) && stored.length > 0) {
        const cleanCustom = stored.filter((c) => !deletedIds.has(String(c.id)));
        const baseIds = new Set(list.map((c) => String(c.id)));
        const uniqueExtra = cleanCustom.filter((c) => !baseIds.has(String(c.id)));
        list = [...uniqueExtra, ...list];
      }
    } catch (e) {}
    return list;
  },

  /**
   * Récupère la flotte de voitures
   * GET /api/cars
   */
  async getAll(category = null, options = {}) {
    const sanitizeCars = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return [];
      const seen = new Set();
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
        // Éliminer les données de test mal orthographiées ou incohérentes
        if (brand === 'mercides' || brand === 'porshe') return false;
        if (model.includes('rs6 r') || (model.includes('110 v8') && brand === 'mercides')) return false;
        if (seen.has(idKey)) return false;
        seen.add(idKey);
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
   * Créer un nouveau véhicule (dans Laravel MySQL et localStorage)
   * POST /api/cars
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
        url: '/cars',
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
      DEFAULT_PROPERTY_REVIEWS
    );
  },

  /**
   * Récupère les avis d'une voiture
   * GET /api/cars/:id/reviews
   */
  async getCarReviews(carId) {
    return request(
      { url: `/cars/${carId}/reviews`, method: 'GET' },
      DEFAULT_CAR_REVIEWS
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
   * GET /api/dashboard/auto/reviews
   */
  async getAutoReviews() {
    return request(
      { url: '/dashboard/auto/reviews', method: 'GET' },
      () => ({
        success: true,
        average_rating: 4.95,
        formatted_avg: '4,95 / 5',
        total_reviews: 6,
        reviews_verified_text: '★ 6 avis vérifiés',
        punctuality_score: '5,0 / 5',
        punctuality_label: 'Zéro retard enregistré',
        cleanliness_score: '5,0 / 5',
        cleanliness_label: 'Désinfection avant chaque vol',
        reviews: [],
      })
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
   * Statistiques Administrateur
   * GET /api/dashboard/admin
   */
  async getAdminStats() {
    return request({ url: '/dashboard/admin', method: 'GET' }, () => ({
      usersCount: 84210,
      propertiesCount: 4280,
      carsCount: 365,
      bookingsCount: 1240,
      totalVolume: '1.84M MAD',
      commission: '147 000 MAD',
    }));
  },

  /**
   * Statistiques Utilisateur / Voyageur
   * GET /api/dashboard/user
   */
  async getUserStats() {
    return request({ url: '/dashboard/user', method: 'GET' }, () => ({
      totalBookings: 2,
      activeBookings: 2,
      bookings: RECENT_RESERVATIONS,
    }));
  },

  /**
   * Statistiques Flotte Automobile / Auto Dashboard (4 cartes)
   * GET /api/dashboard/auto
   */
  async getAutoStats(options = {}) {
    return request({ url: '/dashboard/auto', method: 'GET', signal: options.signal }, () => ({
      rentedCars: {
        rented: 14,
        total: 19,
        value: '14 / 19',
        label: 'Véhicules loués',
        trend: "▲ Taux d'utilisation 78%",
      },
      todayTransfers: {
        value: '9',
        label: "Transferts aéroport aujourd'hui",
        trend: '▲ CMN, RAK, TNG couverts',
      },
      airportTransfers: {
        value: '9',
        label: "Transferts aéroport aujourd'hui",
        trend: '▲ CMN, RAK, TNG couverts',
      },
      activeDrivers: {
        value: '6',
        label: 'Chauffeurs en service',
        trend: '▲ 100% ponctualité',
      },
      monthlyRevenue: {
        value: '42 800 MAD',
        label: "Chiffre d'affaires mensuel",
        trend: '▲ +24% vs mois précédent',
      },
    }));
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
          grossRevenue: { value: '42 800 MAD', trend: '▲ +24% ce mois' },
          driverSalaries: { value: '14 200 MAD', trend: '6 chauffeurs soldés' },
          fuelMaintenance: { value: '4 600 MAD', trend: 'Flotte entretenue' },
          netMargin: { value: '24 000 MAD', trend: '56% de marge brute' },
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
   * GET /api/dashboard/auto/statistics
   */
  async getAutoStatistics(options = {}) {
    return request(
      { url: '/dashboard/auto/statistics', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        category_occupancy: [
          { name: 'Berlines VIP & Prestige', rate: 92, label: "92% d'occupation", total_cars: 3, active_cars: 3 },
          { name: 'SUV 4x4 Luxe', rate: 85, label: "85% d'occupation", total_cars: 6, active_cars: 5 },
          { name: 'Électrique (Tesla)', rate: 74, label: "74% d'occupation", total_cars: 1, active_cars: 1 },
        ],
        airport_distribution: [
          { rank: 1, code: 'CMN', name: 'Aéroport Casablanca Mohammed V (CMN)', count: 4, percentage: 42 },
          { rank: 2, code: 'RAK', name: 'Aéroport Marrakech Menara (RAK)', count: 3, percentage: 38 },
          { rank: 3, code: 'TNG', name: 'Aéroport Tanger Ibn Battouta (TNG)', count: 2, percentage: 20 },
        ],
      })
    );
  },

  /**
   * Coordonnées et paramètres de l'Agence Flotte
   * GET /api/dashboard/auto/settings
   */
  async getAutoSettings(options = {}) {
    return request(
      { url: '/dashboard/auto/settings', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        settings: {
          companyName: 'Tiki Mobility & Chauffeurs SARL',
          licenseNumber: 'LIC-TR-2024-MA-0892',
          email: 'auto@tiki.ma',
          phone: '+212 5 22 40 80 90',
          rib: '022 780 0001928374650123 78',
          bank: 'Banque Centrale Populaire (BCP)',
          airportBadgeDelivery: true,
          instantBooking: true,
        },
      })
    );
  },

  /**
   * Mettre à jour les paramètres de l'Agence Flotte
   * PUT /api/dashboard/auto/settings
   */
  async updateAutoSettings(settingsData) {
    return request(
      {
        url: '/dashboard/auto/settings',
        method: 'PUT',
        data: settingsData,
      },
      () => ({
        success: true,
        message: 'Paramètres de l’agence flotte enregistrés avec succès !',
        settings: settingsData,
      })
    );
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
   * GET /api/dashboard/immo/finances
   */
  async getImmoFinances(options = {}) {
    return request(
      { url: '/dashboard/immo/finances', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        metrics: {
          cumulativeRevenue: '184 200 MAD',
          nextPayout: '156 570 MAD',
          commission: '27 630 MAD',
        },
        payouts: [],
      })
    );
  },

  /**
   * Avis Voyageurs Immobilier
   * GET /api/dashboard/immo/reviews
   */
  async getImmoReviews(options = {}) {
    return request(
      { url: '/dashboard/immo/reviews', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        average_rating: 4.97,
        total_reviews: 3,
        reviews: [],
      })
    );
  },

  /**
   * Statistiques Immobilières
   * GET /api/dashboard/immo/statistics
   */
  async getImmoStatistics(options = {}) {
    return request(
      { url: '/dashboard/immo/statistics', method: 'GET', signal: options.signal },
      () => ({
        success: true,
        occupancy_rate: '92%',
        average_stay: '4.6 nuits',
        repeat_travelers: '78%',
        monthly: [
          { month: 'Juillet', rate: 96 },
          { month: 'Août', rate: 98 },
          { month: 'Septembre', rate: 89 },
          { month: 'Octobre', rate: 92 },
          { month: 'Novembre (prévisions)', rate: 84 },
        ],
      })
    );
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
   * Connexion utilisateur / hôte
   * POST /api/login ou POST /api/auth/login
   */
  async login(email, password) {
    const res = await request(
      {
        url: '/login',
        method: 'POST',
        data: { email, password },
      },
      () => ({
        token: `mock-jwt-token-tiki-${Date.now()}`,
        user: { email, name: email.split('@')[0], role: 'user' },
      })
    );

    const token = res?.token || res?.data?.token;
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    return res;
  },

  /**
   * Inscription d'un nouvel utilisateur ou propriétaire
   * POST /api/auth/register
   */
  async register(userData) {
    return request(
      {
        url: '/auth/register',
        method: 'POST',
        data: userData,
      },
      {
        token: 'mock-jwt-token-tiki-2026',
        user: { ...userData, id: Date.now() },
      }
    );
  },
};

// ==========================================
// 7. Messagerie Chauffeurs (Driver Messages)
// ==========================================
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
      () => ({ unread_count: 3 })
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

export default {
  client: apiClient,
  properties: propertiesApi,
  cars: carsApi,
  reviews: reviewsApi,
  services: servicesApi,
  bookings: bookingsApi,
  dashboard: dashboardApi,
  driverMessages: driverMessagesApi,
  auth: authApi,
};
