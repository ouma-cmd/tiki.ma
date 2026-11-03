import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../store';

export const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // 1. Non connecté -> Redirection vers /auth avec conservation de la route d'origine
  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // 2. Rôle non autorisé -> Redirection vers son propre tableau de bord
  const normalizedRole = user.role === 'traveler' ? 'user' : (user.role === 'host' ? 'immo' : user.role);
  const isAllowed =
    allowedRoles.length === 0 ||
    allowedRoles.includes(user.role) ||
    allowedRoles.includes(normalizedRole);

  if (!isAllowed) {
    const userHomeDashboard =
      normalizedRole === 'immo'
        ? '/dashboard/immo'
        : normalizedRole === 'user'
        ? '/dashboard/user'
        : `/dashboard/${normalizedRole}`;
    return <Navigate to={userHomeDashboard} replace />;
  }

  // 3. Autorisé -> Rendu des composants enfants de la route
  return <Outlet />;
};

export default ProtectedRoute;
