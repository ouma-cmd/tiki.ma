/**
 * Booking Service — Tiki.ma Frontend Architecture
 * Encapsulates all reservation-related HTTP requests using apiClient (Axios + Sanctum token).
 */

import { apiClient, bookingsApi } from './api';

export const bookingService = {
  /**
   * Créer une réservation (Logement ou Véhicule)
   */
  async createBooking(payload) {
    if (bookingsApi?.create) {
      return bookingsApi.create(payload);
    }
    const response = await apiClient.post('/bookings', payload);
    return response.data;
  },

  /**
   * Créer une réservation directe de véhicule
   */
  async createCarBooking(payload) {
    if (bookingsApi?.createCarBooking) {
      return bookingsApi.createCarBooking(payload);
    }
    const response = await apiClient.post('/car-bookings', payload);
    return response.data;
  },

  /**
   * Récupérer la liste des réservations
   */
  async getBookings(params = {}) {
    if (bookingsApi?.getAll) {
      return bookingsApi.getAll(params);
    }
    const response = await apiClient.get('/bookings', { params });
    return response.data;
  },

  /**
   * Obtenir le détail d'une réservation par référence
   */
  async getByReference(reference) {
    if (bookingsApi?.getByReference) {
      return bookingsApi.getByReference(reference);
    }
    const response = await apiClient.get(`/bookings/${reference}`);
    return response.data;
  },

  /**
   * Valider / Accepter une réservation (Hôte / Loueur)
   */
  async acceptBooking(reference) {
    if (bookingsApi?.accept) {
      return bookingsApi.accept(reference);
    }
    const response = await apiClient.post(`/host/bookings/${reference}/accept`);
    return response.data;
  },

  /**
   * Refuser une réservation
   */
  async rejectBooking(reference, reason = '') {
    if (bookingsApi?.reject) {
      return bookingsApi.reject(reference, reason);
    }
    const response = await apiClient.post(`/host/bookings/${reference}/reject`, { reason });
    return response.data;
  },

  /**
   * Annuler une réservation
   */
  async cancelBooking(reference, reason = '') {
    if (bookingsApi?.cancel) {
      return bookingsApi.cancel(reference, reason);
    }
    const response = await apiClient.post(`/host/bookings/${reference}/cancel`, { reason });
    return response.data;
  },

  /**
   * Valider le paiement d'une réservation (Simulation ou CMI)
   */
  async payBooking(reference, paymentData = {}) {
    if (bookingsApi?.pay) {
      return bookingsApi.pay(reference, paymentData);
    }
    const response = await apiClient.post(`/bookings/${reference}/pay`, paymentData);
    return response.data;
  },

  /**
   * Vérifier les disponibilités
   */
  async checkAvailability(params) {
    if (bookingsApi?.checkAvailability) {
      return bookingsApi.checkAvailability(params);
    }
    const response = await apiClient.post('/bookings/check-availability', params);
    return response.data;
  },
};

export default bookingService;
