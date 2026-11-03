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
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const userHomeDashboard = `/dashboard/${user.role}`;
    return <Navigate to={userHomeDashboard} replace />;
  }

  // 3. Autorisé -> Rendu des composants enfants de la route
  return <Outlet />;
};

export default ProtectedRoute;
