import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../store';

/**
 * Route par défaut /dashboard :
 * Redirige automatiquement l'utilisateur connecté vers son dashboard dédié selon son rôle
 */
export const DashboardRedirect = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Normalisation du rôle utilisateur actif (RBAC Profil Mixte V1.1)
  const role = (user.active_role || user.role || 'client').toLowerCase();

  if (role === 'client' || role === 'traveler' || role === 'user') {
    return <Navigate to="/dashboard/client" replace />;
  }
  if (role === 'host' || role === 'immo' || role === 'hote' || role === 'host_immo') {
    return <Navigate to="/dashboard/immo" replace />;
  }
  if (role === 'auto' || role === 'loueur' || role === 'fleet' || role === 'host_auto') {
    return <Navigate to="/dashboard/auto" replace />;
  }
  if (role === 'mixte' || role === 'mixed' || role === 'profile') {
    return <Navigate to="/dashboard/mixte" replace />;
  }
  if (role === 'admin' || role === 'superadmin') {
    return <Navigate to="/dashboard/admin" replace />;
  }

  return <Navigate to="/dashboard/client" replace />;
};

export default DashboardRedirect;
