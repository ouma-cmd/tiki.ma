import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { Icon } from './Icons';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  getAppPreferences,
  setAppCurrency,
  setAppLanguage,
} from '../utils/preferences';

export const UserMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => getAppPreferences());
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, switchRole } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
        setIsPrefsOpen(false);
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
      label: 'Espace Voyageur',
      icon: '🏖️',
      to: '/dashboard/client',
      color: '#0f172a',
      badge: '🏖️ Voyageur',
    };
  };

  const dashboardInfo = getRoleDashboardInfo();
  const isTraveler = !user?.role || user?.role === 'traveler' || user?.role === 'user' || user?.role === 'client';
  const userRolesList = Array.isArray(user?.roles) ? user.roles.map((r) => String(r).toLowerCase()) : [];
  const hasHostRole = userRolesList.some((r) => ['host', 'immo', 'auto', 'mixte'].includes(r));
  const preferredHostRole = userRolesList.includes('mixte')
    ? 'mixte'
    : userRolesList.includes('host') || userRolesList.includes('immo')
      ? 'host'
      : 'auto';

  return (
    <div className="header-actions" ref={menuRef} style={{ position: 'relative' }}>
      <Link className="btn-become-host" to="/host-access" onClick={() => { setIsOpen(false); setIsPrefsOpen(false); }}>
        Devenir Loueur
      </Link>

      <button
        type="button"
        className="btn-lang-pill"
        title="Changer de langue et de devise"
        onClick={() => {
          setIsPrefsOpen((prev) => !prev);
          setIsOpen(false);
        }}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
      >
        <Icon name="language" size={15} />
        <span>{prefs.lang.toUpperCase()} · {prefs.currency}</span>
      </button>

      {isPrefsOpen && (
        <div
          className="mn on"
          style={{
            right: '56px',
            minWidth: '250px',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Icon name="language" size={14} />
              <span>Langue (i18n)</span>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setAppLanguage(l.code);
                    setPrefs(getAppPreferences());
                    showToast(`Langue sélectionnée : ${l.label}`);
                  }}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: prefs.lang === l.code ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                    background: prefs.lang === l.code ? '#eff6ff' : '#ffffff',
                    color: prefs.lang === l.code ? '#1451f1' : '#0f172a',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {l.short}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Icon name="currency" size={14} />
              <span>Devise</span>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              {SUPPORTED_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setAppCurrency(c.code);
                    setPrefs(getAppPreferences());
                    showToast(`Devise : ${c.label}`);
                  }}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: prefs.currency === c.code ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                    background: prefs.currency === c.code ? '#eff6ff' : '#ffffff',
                    color: prefs.currency === c.code ? '#1451f1' : '#0f172a',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
        <div className="mn on" style={{ width: 'min(300px, calc(100vw - 24px))', overflow: 'hidden' }}>
          {isAuthenticated ? (
            <>
              {/* En-tête profil & rôle utilisateur */}
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
                <b
                  className="min-w-0 flex-1 truncate"
                  style={{ display: 'block', fontSize: '14.5px', color: '#0f172a', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  title={user?.name || user?.email}
                >
                  {user?.name || user?.email}
                </b>
                {user?.email && (
                  <small
                    className="min-w-0 truncate"
                    style={{
                      display: 'block',
                      marginTop: '3px',
                      color: '#64748b',
                      fontSize: '12px',
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={user.email}
                  >
                    {user.email}
                  </small>
                )}
                <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center' }}>
                  <span
                    className="shrink-0 whitespace-nowrap"
                    style={{
                      fontSize: '10.5px',
                      background: '#0f172a',
                      color: '#ffffff',
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      fontWeight: 600,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      lineHeight: 1.2,
                    }}
                  >
                    {dashboardInfo.badge}
                  </span>
                </div>
              </div>

              {/* Tableau de bord unique dédié selon le rôle de l'utilisateur */}
              <button
                type="button"
                onClick={() => handleNav(dashboardInfo.to)}
                style={{ color: dashboardInfo.color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px' }}
              >
                <span
                  className="w-4 h-4 shrink-0"
                  style={{
                    width: '16px',
                    height: '16px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    lineHeight: 1,
                  }}
                >
                  {dashboardInfo.icon}
                </span>
                <span>{dashboardInfo.label}</span>
              </button>

              {!isTraveler && (
                <button
                  type="button"
                  onClick={async () => {
                    setIsOpen(false);
                    await switchRole('traveler');
                    showToast('Passage en Mode Voyageur');
                    navigate('/dashboard/client');
                  }}
                  style={{ color: '#0f172a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>🏖️</span>
                  <span>Mode Voyageur</span>
                </button>
              )}

              {isTraveler && hasHostRole && (
                <button
                  type="button"
                  onClick={async () => {
                    setIsOpen(false);
                    await switchRole(preferredHostRole);
                    showToast('Retour vers votre Espace Hôte');
                    navigate(
                      preferredHostRole === 'mixte'
                        ? '/dashboard/mixte'
                        : preferredHostRole === 'auto'
                          ? '/dashboard/host-auto'
                          : '/dashboard/host-immo'
                    );
                  }}
                  style={{ color: '#1451f1', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>🏠</span>
                  <span>Mode Hôte</span>
                </button>
              )}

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
                <button type="button" onClick={() => handleNav('/host-access')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Icon name="floorplan" size={15} />
                  <span>Devenir Loueur (Immo &amp; Auto)</span>
                </button>
              )}

              <button type="button" onClick={() => handleNav('/cars')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="chauffeur" size={15} />
                <span>Conciergerie auto</span>
              </button>

              <button type="button" onClick={() => handleNav('/contact#faq')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="help" size={15} />
                <span>Centre d'aide &amp; FAQ</span>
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

              <button type="button" onClick={() => handleNav('/host-access')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="floorplan" size={15} />
                <span>Devenir Loueur (Immo &amp; Auto)</span>
              </button>

              <button type="button" onClick={() => handleNav('/cars')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="chauffeur" size={15} />
                <span>Conciergerie auto</span>
              </button>

              <button type="button" onClick={() => handleNav('/contact#faq')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="help" size={15} />
                <span>Centre d'aide &amp; FAQ</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
