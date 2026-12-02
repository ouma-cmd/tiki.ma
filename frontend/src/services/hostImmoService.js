/**
 * Host Immo Service — Tiki.ma Frontend Architecture
 * Encapsulates all real estate management HTTP requests.
 */

import { apiClient, dashboardApi } from './api';

export const hostImmoService = {
  /**
   * Tableau de bord Hôte Immobilier
   */
  async getDashboard() {
    if (dashboardApi?.getHostImmoDashboard) {
      return dashboardApi.getHostImmoDashboard();
    }
    const res = await apiClient.get('/host/immo/dashboard');
    return res.data;
  },

  /**
   * Hébergements de l'hôte
   */
  async getProperties() {
    if (dashboardApi?.getHostProperties) {
      return dashboardApi.getHostProperties();
    }
    const res = await apiClient.get('/host/immo/properties');
    return res.data;
  },

  async createProperty(payload) {
    if (dashboardApi?.createHostProperty) {
      return dashboardApi.createHostProperty(payload);
    }
    const res = await apiClient.post('/host/immo/properties', payload);
    return res.data;
  },

  async updateProperty(id, payload) {
    if (dashboardApi?.updateHostProperty) {
      return dashboardApi.updateHostProperty(id, payload);
    }
    const res = await apiClient.put(`/host/immo/properties/${id}`, payload);
    return res.data;
  },

  async deleteProperty(id) {
    if (dashboardApi?.deleteHostProperty) {
      return dashboardApi.deleteHostProperty(id);
    }
    const res = await apiClient.delete(`/host/immo/properties/${id}`);
    return res.data;
  },

  async togglePropertyStatus(id) {
    if (dashboardApi?.togglePropertyStatus) {
      return dashboardApi.togglePropertyStatus(id);
    }
    const res = await apiClient.post(`/properties/${id}/toggle-status`);
    return res.data;
  },

  /**
   * Réservations Immobilières
   */
  async getBookings() {
    if (dashboardApi?.getHostBookings) {
      return dashboardApi.getHostBookings();
    }
    const res = await apiClient.get('/host/immo/bookings');
    return res.data;
  },

  /**
   * Calendrier et synchronisation iCal
   */
  async getCalendar() {
    if (dashboardApi?.getImmoCalendar) {
      return dashboardApi.getImmoCalendar();
    }
    const res = await apiClient.get('/host/immo/calendar');
    return res.data;
  },

  async saveCalendar(payload) {
    if (dashboardApi?.saveImmoCalendar) {
      return dashboardApi.saveImmoCalendar(payload);
    }
    const res = await apiClient.post('/host/immo/calendar', payload);
    return res.data;
  },

  async blockPeriod(payload) {
    const res = await apiClient.post('/host/immo/calendar/block', payload);
    return res.data;
  },

  /**
   * Règles tarifaires
   */
  async savePriceRules(payload) {
    const res = await apiClient.post('/host/immo/price-rules', payload);
    return res.data;
  },

  /**
   * Finances & Grand Livre Hôte
   */
  async getFinances() {
    if (dashboardApi?.getHostFinances) {
      return dashboardApi.getHostFinances();
    }
    const res = await apiClient.get('/host/immo/finances');
    return res.data;
  },

  /**
   * Interventions de maintenance & ménage
   */
  async getInterventions() {
    if (dashboardApi?.getInterventions) {
      return dashboardApi.getInterventions();
    }
    const res = await apiClient.get('/host/immo/interventions');
    return res.data;
  },

  async saveIntervention(payload) {
    if (dashboardApi?.saveIntervention) {
      return dashboardApi.saveIntervention(payload);
    }
    const res = await apiClient.post('/host/immo/interventions', payload);
    return res.data;
  },

  async toggleInterventionStatus(id) {
    const res = await apiClient.post(`/host/immo/interventions/${id}/status`);
    return res.data;
  },

  /**
   * CRM & Voyageurs
   */
  async getCrm() {
    if (dashboardApi?.getImmoCrm) {
      return dashboardApi.getImmoCrm();
    }
    const res = await apiClient.get('/host/immo/crm');
    return res.data;
  },

  async saveCrm(payload) {
    if (dashboardApi?.saveImmoCrm) {
      return dashboardApi.saveImmoCrm(payload);
    }
    const res = await apiClient.post('/host/immo/crm', payload);
    return res.data;
  },
};

export default hostImmoService;
