/**
 * Client Service — Tiki.ma Frontend Architecture
 * Encapsulates traveler/client dashboard and reservation HTTP requests.
 */

import { apiClient, dashboardApi } from './api';

export const clientService = {
  /**
   * Tableau de bord Voyageur
   */
  async getDashboard() {
    if (dashboardApi?.getClientDashboard) {
      return dashboardApi.getClientDashboard();
    }
    const res = await apiClient.get('/client/dashboard');
    return res.data;
  },

  /**
   * Réservations du client (Séjours & Véhicules)
   */
  async getBookings() {
    if (dashboardApi?.getClientBookings) {
      return dashboardApi.getClientBookings();
    }
    const res = await apiClient.get('/client/bookings');
    return res.data;
  },

  /**
   * Favoris du voyageur
   */
  async getFavorites() {
    if (dashboardApi?.getClientFavorites) {
      return dashboardApi.getClientFavorites();
    }
    const res = await apiClient.get('/client/favorites');
    return res.data;
  },

  /**
   * Basculer l'état favori d'un élément
   */
  async toggleFavorite(itemId, itemType = 'property') {
    if (dashboardApi?.toggleFavorite) {
      return dashboardApi.toggleFavorite(itemId, itemType);
    }
    const res = await apiClient.post('/client/favorites/toggle', { item_id: itemId, item_type: itemType });
    return res.data;
  },

  /**
   * Historique des paiements et transactions CMI
   */
  async getPayments() {
    if (dashboardApi?.getClientPayments) {
      return dashboardApi.getClientPayments();
    }
    const res = await apiClient.get('/client/payments');
    return res.data;
  },

  /**
   * Annuler une réservation côté client
   */
  async cancelBooking(bookingId, reason = '') {
    if (dashboardApi?.cancelClientBooking) {
      return dashboardApi.cancelClientBooking(bookingId, reason);
    }
    const res = await apiClient.post(`/client/bookings/${bookingId}/cancel`, { reason });
    return res.data;
  },

  /**
   * Documents du voyageur (Passeport, Permis)
   */
  async getUserDocuments() {
    if (dashboardApi?.getUserDocuments) {
      return dashboardApi.getUserDocuments();
    }
    const res = await apiClient.get('/user/documents');
    return res.data;
  },

  async uploadUserDocument(docData) {
    if (dashboardApi?.uploadUserDocument) {
      return dashboardApi.uploadUserDocument(docData);
    }
    const res = await apiClient.post('/user/documents', docData);
    return res.data;
  },

  /**
   * Mise à jour du profil voyageur
   */
  async updateProfile(profileData) {
    if (dashboardApi?.updateUserProfile) {
      return dashboardApi.updateUserProfile(profileData);
    }
    const res = await apiClient.post('/user/profile', profileData);
    return res.data;
  },
};

export default clientService;
