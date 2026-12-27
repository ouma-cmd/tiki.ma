import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth, useToast } from '../store';
import { apiClient } from '../services/api';

/**
 * Normalise le rôle backend vers le rôle Frontend Redux
 */
const normalizeRoleForStore = (rawRole, rolesList = []) => {
  let r = rawRole || 'user';
  if (r === 'mixte' || rolesList.includes('mixte')) return 'mixte';
  if (r === 'host' || r === 'immo' || r === 'hote') return 'immo';
  if (r === 'auto' || r === 'loueur') return 'auto';
  if (r === 'admin') return 'admin';
  if (r === 'traveler' || r === 'voyageur') return 'user';
  return r;
};

/**
 * Retourne la route du tableau de bord correspondant au rôle
 */
const getDashboardRouteByRole = (normalizedRole) => {
  if (normalizedRole === 'mixte') return '/dashboard/mixte';
  if (normalizedRole === 'immo' || normalizedRole === 'host') return '/dashboard/immo';
  if (normalizedRole === 'auto') return '/dashboard/auto';
  if (normalizedRole === 'admin') return '/dashboard/admin';
  return '/dashboard/client';
};

/**
 * Composant de réception du Callback OAuth (Sanctum SPA + Google / Facebook)
 */
export const OAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const error = searchParams.get('error');
    const message = searchParams.get('message');
    const provider = searchParams.get('provider');
    const token = searchParams.get('token');

    // Nettoyer l'URL immédiatement pour éviter toute boucle de rafraîchissement avec token/query
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (error) {
      showToast(message || "Connexion annulée ou refusée.");
      const msgQuery = message ? `&message=${encodeURIComponent(message)}` : '';
      navigate('/login?error=' + encodeURIComponent(error) + msgQuery, { replace: true });
      return;
    }

    // Flux Google OAuth (avec token Sanctum Bearer et/ou session cookie SPA)
    if (provider === 'google') {
      const finalizeGoogleLogin = async () => {
        try {
          const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
          const apiBase = rawApiUrl.replace(/\/+$/, '');
          const backendOrigin = apiBase.replace(/\/api$/, '');

          if (token) {
            localStorage.setItem('token', token);
            localStorage.setItem('auth_token', token);
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          } else {
            // Récupération du cookie CSRF Sanctum si mode session SPA pur
            await axios.get(`${backendOrigin}/sanctum/csrf-cookie`, {
              withCredentials: true,
            });
          }

          // Récupération de l'utilisateur authentifié depuis /api/me
          const mePayload = await apiClient.get('/me');
          const dbUser = mePayload?.user || mePayload?.data || mePayload;
          if (!dbUser || !dbUser.id) {
            throw new Error('Session utilisateur introuvable.');
          }

          const userRoles = Array.isArray(dbUser.roles)
            ? dbUser.roles
            : (Array.isArray(dbUser.all_roles) ? dbUser.all_roles : []);
          const normalizedRole = normalizeRoleForStore(
            dbUser.active_role || dbUser.role,
            userRoles
          );

          const effectiveToken = token || 'sanctum_cookie_session';
          const normalizedUser = {
            id: dbUser.id,
            name: dbUser.name || (dbUser.email ? dbUser.email.split('@')[0] : 'Utilisateur'),
            email: dbUser.email || '',
            role: normalizedRole,
            active_role: normalizedRole,
            roles: userRoles.length > 0 ? userRoles : [normalizedRole],
            avatar: dbUser.avatar || null,
            token: effectiveToken,
          };

          login(normalizedUser);
          localStorage.setItem('tiki_auth_user', JSON.stringify(normalizedUser));

          showToast(`Connexion Google réussie ! Bienvenue ${normalizedUser.name}`);
          navigate(getDashboardRouteByRole(normalizedRole), { replace: true });
        } catch (err) {
          console.error('[OAuthCallback] Erreur Google OAuth:', err);
          showToast("Impossible de finaliser la session Google. Veuillez réessayer.");
          navigate('/login?error=google_session_error', { replace: true });
        }
      };

      finalizeGoogleLogin();
      return;
    }

    // Flux classique avec token (ex: Facebook)
    if (token) {
      const userId = searchParams.get('user_id');
      const name = searchParams.get('name');
      const email = searchParams.get('email');
      const role = searchParams.get('role');
      const activeRole = searchParams.get('active_role');
      const rolesParam = searchParams.get('roles');
      const avatar = searchParams.get('avatar');
      const target = searchParams.get('target');

      let parsedRoles = [];
      if (rolesParam) {
        try {
          parsedRoles = JSON.parse(rolesParam);
        } catch (e) {
          parsedRoles = rolesParam.split(',').map((r) => r.trim());
        }
      }

      const cleanEmail = email ? email.trim().toLowerCase() : '';
      const normalizedRole = normalizeRoleForStore(activeRole || role, parsedRoles);

      const normalizedUser = {
        id: userId ? Number(userId) : Date.now(),
        name: name || (cleanEmail ? cleanEmail.split('@')[0] : 'Utilisateur'),
        email: cleanEmail,
        role: normalizedRole,
        active_role: normalizedRole,
        roles: parsedRoles.length > 0 ? parsedRoles : [normalizedRole],
        avatar: avatar || null,
        token: token,
      };

      login(normalizedUser);
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      localStorage.setItem('tiki_auth_user', JSON.stringify(normalizedUser));
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      showToast(`Connexion réussie ! Bienvenue ${normalizedUser.name}`);
      navigate(target || getDashboardRouteByRole(normalizedRole), { replace: true });
      return;
    }

    navigate('/login', { replace: true });
  }, [searchParams, navigate, login, showToast]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '75vh' }}>
      <div style={{ width: '48px', height: '48px', border: '4px solid #f3f4f6', borderTopColor: '#111827', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }} />
      <h3>Connexion sécurisée en cours...</h3>
      <p style={{ color: '#4b5563' }}>Finalisation de votre session Tiki.ma.</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default OAuthCallback;
