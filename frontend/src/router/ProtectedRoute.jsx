import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { authApi } from '../services';

/**
 * Garde de route stricte basée sur les rôles et la présence en base MySQL :
 * - Si non connecté : redirige vers /login
 * - Si le compte n'existe pas en base de données : déconnecte et redirige vers /login
 * - Si rôle non autorisé : redirige vers le dashboard légitime de l'utilisateur
 */
export const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  // 1. Validation de session auprès du Backend MySQL
  useEffect(() => {
    let isMounted = true;

    if (isAuthenticated && user?.email) {
      authApi
        .me()
        .then((res) => {
          if (!isMounted) return;
          // Vérification que le compte retourné par MySQL correspond bien
          if (!res?.user?.id) {
            logout();
            setIsUnauthorized(true);
            showToast('Session expirée ou compte introuvable dans la base MySQL.');
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          const status = err?.response?.status || err?.status;
          if (status === 401 || status === 403) {
            logout();
            setIsUnauthorized(true);
            showToast('Accès refusé : compte inexistant dans la base de données.');
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.email]);

  // 2. Non connecté ou compte non présent en base -> Redirection immédiate vers /login
  if (!isAuthenticated || !user || isUnauthorized) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Vérification des autorisations par rôle (RBAC Profil Mixte V1.1)
  const activeRole = (user.active_role || user.role || 'traveler').toLowerCase();
  const userRolesList = Array.isArray(user.roles) && user.roles.length > 0
    ? user.roles.map((r) => String(r).toLowerCase())
    : [activeRole];

  const hasMatchingRole = (role) => {
    return (
      userRolesList.includes(role) ||
      (role === 'traveler' && userRolesList.includes('user')) ||
      (role === 'user' && userRolesList.includes('traveler')) ||
      (role === 'host' && userRolesList.includes('immo')) ||
      (role === 'immo' && userRolesList.includes('host')) ||
      userRolesList.includes('admin')
    );
  };

  const isAllowed =
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => hasMatchingRole(role.toLowerCase()));

  if (!isAllowed) {
    // Redirection vers le dashboard dédié au rôle actif
    let redirectPath = '/traveler';
    if (activeRole === 'host' || activeRole === 'immo') redirectPath = '/immo';
    else if (activeRole === 'auto') redirectPath = '/auto';
    else if (activeRole === 'admin') redirectPath = '/admin';
    else if (activeRole === 'driver') redirectPath = '/dashboard/driver';

    return <Navigate to={redirectPath} replace />;
  }

  // 4. Utilisateur vérifié et autorisé -> Rendu de la page
  return <Outlet />;
};

export default ProtectedRoute;
