/**
 * Admin Service — Tiki.ma Frontend Architecture
 * Encapsulates Super Admin management, governance and critical control HTTP requests.
 */

import { apiClient, dashboardApi } from './api';

export const adminService = {
  /**
   * Vue d'ensemble du Super Admin
   */
  async getDashboard() {
    if (dashboardApi?.getAdminDashboard) {
      return dashboardApi.getAdminDashboard();
    }
    const res = await apiClient.get('/admin/dashboard');
    return res.data;
  },

  /**
   * Gestion des utilisateurs
   */
  async getUsers() {
    if (dashboardApi?.getAdminUsers) {
      return dashboardApi.getAdminUsers();
    }
    const res = await apiClient.get('/admin/users');
    return res.data;
  },

  async toggleUserStatus(userId) {
    if (dashboardApi?.toggleUserStatus) {
      return dashboardApi.toggleUserStatus(userId);
    }
    const res = await apiClient.post(`/admin/users/${userId}/toggle-status`);
    return res.data;
  },

  async updateUserRole(userId, role) {
    if (dashboardApi?.updateUserRole) {
      return dashboardApi.updateUserRole(userId, role);
    }
    const res = await apiClient.post(`/admin/users/${userId}/update-role`, { role });
    return res.data;
  },

  /**
   * Modération des annonces
   */
  async approveListing(id) {
    if (dashboardApi?.approveListing) {
      return dashboardApi.approveListing(id);
    }
    const res = await apiClient.post(`/admin/listings/${id}/approve`);
    return res.data;
  },

  async rejectListing(id, reason = '') {
    if (dashboardApi?.rejectListing) {
      return dashboardApi.rejectListing(id, reason);
    }
    const res = await apiClient.post(`/admin/listings/${id}/reject`, { reason });
    return res.data;
  },

  async suspendListing(id, reason = '') {
    if (dashboardApi?.suspendListing) {
      return dashboardApi.suspendListing(id, reason);
    }
    const res = await apiClient.post(`/admin/listings/${id}/suspend`, { reason });
    return res.data;
  },

  async moderateListing(id, action) {
    if (dashboardApi?.moderateListing) {
      return dashboardApi.moderateListing(id, action);
    }
    const res = await apiClient.post(`/admin/listings/${id}/moderate`, { action });
    return res.data;
  },

  /**
   * Vérifications KYC
   */
  async approveKyc(id) {
    if (dashboardApi?.approveKyc) {
      return dashboardApi.approveKyc(id);
    }
    const res = await apiClient.post(`/admin/kyc/${id}/approve`);
    return res.data;
  },

  async rejectKyc(id, reason = '') {
    if (dashboardApi?.rejectKyc) {
      return dashboardApi.rejectKyc(id, reason);
    }
    const res = await apiClient.post(`/admin/kyc/${id}/reject`, { reason });
    return res.data;
  },

  /**
   * Litiges et Séquestre CMI
   */
  async resolveDispute(id, resolution) {
    if (dashboardApi?.resolveDispute) {
      return dashboardApi.resolveDispute(id, resolution);
    }
    const res = await apiClient.post(`/admin/disputes/${id}/resolve`, resolution);
    return res.data;
  },

  async executePayout(id) {
    if (dashboardApi?.executePayout) {
      return dashboardApi.executePayout(id);
    }
    const res = await apiClient.post(`/admin/payouts/${id}/execute`);
    return res.data;
  },

  /**
   * Signalements et Rapports
   */
  async getReports() {
    if (dashboardApi?.getReports) {
      return dashboardApi.getReports();
    }
    const res = await apiClient.get('/admin/reports');
    return res.data;
  },

  async resolveReport(id, resolution = '') {
    if (dashboardApi?.resolveReport) {
      return dashboardApi.resolveReport(id, resolution);
    }
    const res = await apiClient.post(`/admin/reports/${id}/resolve`, { resolution });
    return res.data;
  },

  async moderateContentReport(id, action) {
    if (dashboardApi?.moderateContentReport) {
      return dashboardApi.moderateContentReport(id, action);
    }
    const res = await apiClient.post(`/admin/content-reports/${id}/moderate`, { action });
    return res.data;
  },

  /**
   * Paramètres de gouvernance de la plateforme
   */
  async getSettings() {
    if (dashboardApi?.getAdminSettings) {
      return dashboardApi.getAdminSettings();
    }
    const res = await apiClient.get('/admin/settings');
    return res.data;
  },

  async saveSettings(settings) {
    if (dashboardApi?.updateAdminSettings) {
      return dashboardApi.updateAdminSettings(settings);
    }
    const res = await apiClient.post('/admin/settings', settings);
    return res.data;
  },

  /**
   * Exportations comptables
   */
  async exportReport(type = 'financial') {
    if (dashboardApi?.exportReport) {
      return dashboardApi.exportReport(type);
    }
    const res = await apiClient.get('/admin/export', { params: { type } });
    return res.data;
  },

  /**
   * Fonctions Critiques Super-Admin
   */
  async forceEscrow(bookingId) {
    const res = await apiClient.post('/admin/critical/force-escrow', { booking_id: bookingId });
    return res.data;
  },

  async banAccount(userId, reason = '') {
    const res = await apiClient.post('/admin/critical/ban-account', { user_id: userId, reason });
    return res.data;
  },

  async revokeCertification(userId) {
    const res = await apiClient.post('/admin/critical/revoke-certification', { user_id: userId });
    return res.data;
  },

  async toggleMaintenance(enabled) {
    const res = await apiClient.post('/admin/critical/toggle-maintenance', { enabled });
    return res.data;
  },

  async sealAudit() {
    const res = await apiClient.post('/admin/critical/seal-audit');
    return res.data;
  },
};

export default adminService;
