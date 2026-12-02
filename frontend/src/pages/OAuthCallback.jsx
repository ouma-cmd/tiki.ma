import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { apiClient } from '../services/api';

/**
 * Composant de réception du Callback OAuth (Google / Facebook)
 * Reçoit le token Sanctum et le profil généré par Laravel SocialAuthController
 * Stocke l'utilisateur dans Redux/localStorage et redirige vers le bon tableau de bord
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
    const token = searchParams.get('token');
    const userId = searchParams.get('user_id');
    const name = searchParams.get('name');
    const email = searchParams.get('email');
    const role = searchParams.get('role');
    const activeRole = searchParams.get('active_role');
    const rolesParam = searchParams.get('roles');
    const avatar = searchParams.get('avatar');
    const target = searchParams.get('target');

    // Cas 1 : Erreur retournée par le backend ou annulation par l'utilisateur
    if (error) {
      console.warn('[OAuthCallback] Erreur OAuth:', message || error);
      showToast(message || "Échec ou annulation de l'authentification externe.");
      navigate('/login?error=' + encodeURIComponent(error), { replace: true });
      return;
    }

    // Cas 2 : Succès de l'authentification avec token Sanctum
    if (token) {
      let parsedRoles = [];
      if (rolesParam) {
        try {
          parsedRoles = JSON.parse(rolesParam);
        } catch (e) {
          parsedRoles = rolesParam.split(',').map((r) => r.trim());
        }
      }

      const cleanEmail = email ? email.trim().toLowerCase() : '';
      let normalizedRole = activeRole || role || 'user';

      if (normalizedRole === 'mixte' || parsedRoles.includes('mixte')) {
        normalizedRole = 'mixte';
      } else if (normalizedRole === 'host' || normalizedRole === 'immo' || normalizedRole === 'hote') {
        normalizedRole = 'immo';
      } else if (normalizedRole === 'auto' || normalizedRole === 'loueur') {
        normalizedRole = 'auto';
      } else if (normalizedRole === 'admin') {
        normalizedRole = 'admin';
      } else if (normalizedRole === 'traveler') {
        normalizedRole = 'user';
      }

      if (parsedRoles.length === 0) {
        parsedRoles = [normalizedRole];
      }

      const normalizedUser = {
        id: userId ? Number(userId) : Date.now(),
        name: name || (cleanEmail ? cleanEmail.split('@')[0] : 'Utilisateur'),
        email: cleanEmail,
        role: normalizedRole,
        active_role: normalizedRole,
        roles: parsedRoles,
        avatar: avatar || null,
        token: token,
      };

      // 1. Mise à jour de l'état Redux & LocalStorage via login()
      login(normalizedUser);

      // 2. Configuration permanente du Bearer token pour les requêtes futures
      localStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
      localStorage.setItem('tiki_auth_user', JSON.stringify(normalizedUser));
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      const roleBadge = normalizedRole === 'mixte'
        ? 'Profil Mixte 3-en-1'
        : normalizedRole === 'immo'
          ? 'Hôte Immobilier'
          : normalizedRole === 'auto'
            ? 'Loueur Automobile'
            : 'Voyageur';

      showToast(`Connexion réussie (${roleBadge}) ! Bienvenue ${normalizedUser.name}`);

      // 3. Détermination de la route de destination selon le rôle réel du compte
      let destination = target;
      if (!destination || destination === '/') {
        if (normalizedRole === 'mixte') {
          destination = '/dashboard/mixte';
        } else if (normalizedRole === 'immo' || normalizedRole === 'host') {
          destination = '/dashboard/immo';
        } else if (normalizedRole === 'auto') {
          destination = '/dashboard/auto';
        } else if (normalizedRole === 'admin') {
          destination = '/dashboard/admin';
        } else {
          destination = '/dashboard/client';
        }
      }

      navigate(destination, { replace: true });
      return;
    }

    // Cas 3 : Aucun token ni erreur trouvé dans l'URL
    showToast("Paramètres d'authentification invalides.");
    navigate('/login', { replace: true });
  }, [searchParams, navigate, login, showToast]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '75vh',
        fontFamily: 'inherit',
        textAlign: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          border: '4px solid #E2E8F0',
          borderTopColor: '#C05621',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
          marginBottom: '20px',
        }}
      />
      <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1A202C', margin: '0 0 8px 0' }}>
        Finalisation de votre connexion sécurisée...
      </h3>
      <p style={{ fontSize: '14px', color: '#718096', margin: 0 }}>
        Synchronisation avec votre compte Tiki Maroc en cours.
      </p>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default OAuthCallback;
