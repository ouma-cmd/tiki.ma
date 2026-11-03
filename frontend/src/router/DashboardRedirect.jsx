import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../store';

export const DashboardRedirect = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" replace />;
  }

  // Redirection automatique selon le rôle (host -> /dashboard/immo, traveler -> /dashboard/user)
  const role = user.role || 'user';
  if (role === 'host' || role === 'immo') {
    return <Navigate to="/dashboard/immo" replace />;
  }
  if (role === 'auto') {
    return <Navigate to="/dashboard/auto" replace />;
  }
  if (role === 'traveler' || role === 'user') {
    return <Navigate to="/dashboard/user" replace />;
  }
  if (role === 'admin') {
    return <Navigate to="/dashboard/admin" replace />;
  }
  if (role === 'driver') {
    return <Navigate to="/dashboard/driver" replace />;
  }

  return <Navigate to={`/dashboard/${role}`} replace />;
};

export default DashboardRedirect;
