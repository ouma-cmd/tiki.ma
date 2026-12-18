import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';

export const UserMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleNav = (to) => {
    setIsOpen(false);
    navigate(to);
  };

  const userInitials = user?.role === 'admin'
    ? 'AD'
    : (user?.name
        ? user.name
            .split(' ')
            .filter(Boolean)
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()
        : 'TK');

  // Détermine le tableau de bord spécifique selon le rôle défini à l'inscription / profil utilisateur
  const getRoleDashboardInfo = () => {
    const rawRole = (user?.active_role || user?.role || 'traveler').toLowerCase();

    if (rawRole === 'admin' || rawRole === 'superadmin') {
      return {
        label: 'Super-Administration',
        icon: '🛡️',
        to: '/dashboard/admin',
        color: '#4f46e5',
        badge: '🛡️ Admin',
      };
    }
    if (rawRole === 'host' || rawRole === 'immo' || rawRole === 'hote') {
      return {
        label: 'Espace Hôte Immobilier',
        icon: '🏠',
        to: '/dashboard/immo',
        color: '#1451f1',
        badge: '🏠 Hôte',
      };
    }
    if (rawRole === 'auto' || rawRole === 'loueur') {
      return {
        label: 'Espace Loueur Automobile',
        icon: '🚗',
        to: '/dashboard/auto',
        color: '#0284c7',
        badge: '🚗 Loueur',
      };
    }
    if (rawRole === 'mixte' || rawRole === 'mixed') {
      return {
        label: 'Profil Mixte (3-en-1)',
        icon: '✨',
        to: '/dashboard/mixte',
        color: '#7c3aed',
        badge: '✨ Mixte',
      };
    }
    return {
      label: 'Espace Voyageur (Client)',
      icon: '🏖️',
      to: '/dashboard/client',
      color: '#0f172a',
      badge: '🏖️ Voyageur',
    };
  };

  const dashboardInfo = getRoleDashboardInfo();
  const isTraveler = !user?.role || user?.role === 'traveler' || user?.role === 'user' || user?.role === 'client';

  return (
    <div className="header-actions" ref={menuRef}>
      <Link className="btn-become-host" to="/host-access" onClick={() => setIsOpen(false)}>
        Devenir hôte
      </Link>

      <button
        type="button"
        className="btn-lang-pill"
        title="Changer de langue / Langue actuelle: FR"
        onClick={() => showToast('Langue : Français')}
      >
        <span>FR</span>
      </button>

      <button
        type="button"
        className="btn-user-avatar"
        aria-label="Menu utilisateur"
        onClick={() => setIsOpen((prev) => !prev)}
        title={isAuthenticated ? `Connecté: ${user?.name || user?.email}` : 'Connexion / Menu'}
      >
        {isAuthenticated ? (
          <div className="user-avatar-circle">
            {userInitials}
          </div>
        ) : (
          <div className="user-avatar-guest">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
        )}

        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {isOpen && (
        <div className="mn on">
          {isAuthenticated ? (
            <>
              {/* En-tête profil & rôle utilisateur */}
              <div style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
                <b style={{ display: 'block', fontSize: '15px', color: '#0f172a' }}>{user?.name || user?.email}</b>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                  <small style={{ color: '#64748b', fontSize: '12px' }}>{user?.email}</small>
                  <span style={{ fontSize: '10.5px', background: '#0f172a', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                    {dashboardInfo.badge}
                  </span>
                </div>
              </div>

              {/* Tableau de bord unique dédié selon le rôle de l'utilisateur */}
              <button
                type="button"
                onClick={() => handleNav(dashboardInfo.to)}
                style={{ color: dashboardInfo.color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <span>{dashboardInfo.icon}</span>
                <span>{dashboardInfo.label}</span>
              </button>

              <button type="button" onClick={() => handleNav('/dashboard/client?tab=favorites')}>
                Favoris &amp; Dossiers séjour
              </button>

              <button type="button" onClick={() => handleNav('/dashboard/client?tab=messages')}>
                Messages
              </button>

              <button type="button" onClick={() => handleNav('/dashboard/client?tab=settings')}>
                Mon profil
              </button>

              {isTraveler && (
                <button type="button" onClick={() => handleNav('/book')}>
                  Mes réservations
                </button>
              )}

              <hr />

              {isTraveler && (
                <button type="button" onClick={() => handleNav('/host-access')}>
                  Devenir Hôte
                </button>
              )}

              <button type="button" onClick={() => handleNav('/cars')}>
                Conciergerie auto
              </button>

              <button type="button" onClick={() => handleNav('/contact')}>
                Contact et aide
              </button>

              <hr />

              <button
                type="button"
                style={{ color: '#dc2626', fontWeight: 600 }}
                onClick={async () => {
                  setIsOpen(false);
                  await logout();
                  showToast('Déconnexion réussie');
                  navigate('/login');
                }}
              >
                Se déconnecter
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => handleNav('/login')}>
                Connexion
              </button>
              <button type="button" onClick={() => handleNav('/auth?mode=signup&role=host')}>
                S’inscrire
              </button>

              <hr />

              <button type="button" onClick={() => handleNav('/host-access')}>
                Devenir Hôte
              </button>

              <button type="button" onClick={() => handleNav('/cars')}>
                Conciergerie auto
              </button>

              <button type="button" onClick={() => handleNav('/contact')}>
                Contact et aide
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
