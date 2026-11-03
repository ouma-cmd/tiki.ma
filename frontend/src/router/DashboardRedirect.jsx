import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../store';

export const DashboardRedirect = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" replace />;
  }

  // Redirection automatique selon le rôle (ex: /dashboard/immo)
  const targetRole = user.role || 'user';
  return <Navigate to={`/dashboard/${targetRole}`} replace />;
};

export default DashboardRedirect;
