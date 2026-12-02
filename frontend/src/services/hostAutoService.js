/**
 * Host Auto Service — Tiki.ma Frontend Architecture
 * Encapsulates all car rental management HTTP requests.
 */

import { apiClient, dashboardApi } from './api';

export const hostAutoService = {
  /**
   * Tableau de bord Loueur Automobile
   */
  async getDashboard() {
    if (dashboardApi?.getHostAutoDashboard) {
      return dashboardApi.getHostAutoDashboard();
    }
    const res = await apiClient.get('/host/auto/dashboard');
    return res.data;
  },

  /**
   * Véhicules de la flotte
   */
  async getVehicles() {
    if (dashboardApi?.getAutoVehicles) {
      return dashboardApi.getAutoVehicles();
    }
    const res = await apiClient.get('/host/auto/vehicles');
    return res.data;
  },

  async createVehicle(payload) {
    if (dashboardApi?.createAutoVehicle) {
      return dashboardApi.createAutoVehicle(payload);
    }
    const res = await apiClient.post('/host/auto/vehicles', payload);
    return res.data;
  },

  async updateVehicle(id, payload) {
    if (dashboardApi?.updateAutoVehicle) {
      return dashboardApi.updateAutoVehicle(id, payload);
    }
    const res = await apiClient.put(`/host/auto/vehicles/${id}`, payload);
    return res.data;
  },

  async deleteVehicle(id) {
    if (dashboardApi?.deleteAutoVehicle) {
      return dashboardApi.deleteAutoVehicle(id);
    }
    const res = await apiClient.delete(`/host/auto/vehicles/${id}`);
    return res.data;
  },

  async toggleVehicleStatus(id) {
    if (dashboardApi?.toggleAutoVehicleStatus) {
      return dashboardApi.toggleAutoVehicleStatus(id);
    }
    const res = await apiClient.post(`/host/auto/vehicles/${id}/status`);
    return res.data;
  },

  /**
   * Remises de clés (Handovers)
   */
  async getHandovers() {
    if (dashboardApi?.getAutoHandovers) {
      return dashboardApi.getAutoHandovers();
    }
    const res = await apiClient.get('/host/auto/handovers');
    return res.data;
  },

  async saveHandover(payload) {
    if (dashboardApi?.saveAutoHandover) {
      return dashboardApi.saveAutoHandover(payload);
    }
    const res = await apiClient.post('/host/auto/handovers', payload);
    return res.data;
  },

  /**
   * États des lieux (Inspections départ / retour)
   */
  async getInspections() {
    if (dashboardApi?.getAutoInspections) {
      return dashboardApi.getAutoInspections();
    }
    const res = await apiClient.get('/host/auto/inspections');
    return res.data;
  },

  async saveInspection(payload) {
    if (dashboardApi?.saveAutoInspection) {
      return dashboardApi.saveAutoInspection(payload);
    }
    const res = await apiClient.post('/host/auto/inspections', payload);
    return res.data;
  },

  /**
   * Calendrier et blocages de créneaux
   */
  async getCalendar() {
    if (dashboardApi?.getAutoCalendar) {
      return dashboardApi.getAutoCalendar();
    }
    const res = await apiClient.get('/host/auto/calendar');
    return res.data;
  },

  async saveCalendar(payload) {
    if (dashboardApi?.saveAutoCalendar) {
      return dashboardApi.saveAutoCalendar(payload);
    }
    const res = await apiClient.post('/host/auto/calendar', payload);
    return res.data;
  },

  /**
   * Grille tarifaire & Tarification dynamique
   */
  async getPricing() {
    if (dashboardApi?.getAutoPricing) {
      return dashboardApi.getAutoPricing();
    }
    const res = await apiClient.get('/host/auto/pricing');
    return res.data;
  },

  async savePricing(payload) {
    if (dashboardApi?.saveAutoPricing) {
      return dashboardApi.saveAutoPricing(payload);
    }
    const res = await apiClient.post('/host/auto/pricing', payload);
    return res.data;
  },

  /**
   * Réservations Flotte Automobile
   */
  async getBookings() {
    if (dashboardApi?.getAutoBookings) {
      return dashboardApi.getAutoBookings();
    }
    const res = await apiClient.get('/host/auto/bookings');
    return res.data;
  },

  /**
   * CRM & Clients Flotte
   */
  async getCrm() {
    if (dashboardApi?.getAutoCrm) {
      return dashboardApi.getAutoCrm();
    }
    const res = await apiClient.get('/host/auto/crm');
    return res.data;
  },

  async saveCrm(payload) {
    if (dashboardApi?.saveAutoCrm) {
      return dashboardApi.saveAutoCrm(payload);
    }
    const res = await apiClient.post('/host/auto/crm', payload);
    return res.data;
  },

  /**
   * Paramètres de l'agence automobile
   */
  async getSettings() {
    if (dashboardApi?.getAutoSettings) {
      return dashboardApi.getAutoSettings();
    }
    const res = await apiClient.get('/host/auto/settings');
    return res.data;
  },

  async saveSettings(payload) {
    if (dashboardApi?.saveAutoSettings) {
      return dashboardApi.saveAutoSettings(payload);
    }
    const res = await apiClient.post('/host/auto/settings', payload);
    return res.data;
  },
};

export default hostAutoService;
