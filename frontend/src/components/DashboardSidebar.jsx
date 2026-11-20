import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../store';

export const DashboardSidebar = ({
  currentSpace = 'client', // 'admin', 'immo', 'auto', 'mixte', 'client'
  activeTab,
  onTabChange,
  tabs = [],
  customTag,
}) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const spaceInfo = {
    admin: {
      tag: customTag || 'SUPERADMIN TIKI',
      color: '#6366f1',
      bgAvatar: 'linear-gradient(135deg, #4f46e5, #6366f1)',
      roleLabel: 'Super-Administrateur',
      verifiedText: '2FA · Session Sécurisée',
      defaultAvatar: 'AD',
    },
    immo: {
      tag: customTag || 'HÔTE IMMOBILIER',
      color: '#1451f1',
      bgAvatar: 'linear-gradient(135deg, #1451f1, #3b82f6)',
      roleLabel: 'Hôte Partenaire Certifié',
      verifiedText: 'Vérifié · Biens Actifs',
      defaultAvatar: 'KE',
    },
    auto: {
      tag: customTag || 'LOUEUR AUTOMOBILE',
      color: '#0284c7',
      bgAvatar: 'linear-gradient(135deg, #0284c7, #38bdf8)',
      roleLabel: 'Gestionnaire de Flotte',
      verifiedText: 'Agréé CMI · Flotte Active',
      defaultAvatar: 'AR',
    },
    mixte: {
      tag: customTag || 'PROFIL MIXTE 3-EN-1',
      color: '#7c3aed',
      bgAvatar: 'linear-gradient(135deg, #7c3aed, #a855f7)',
      roleLabel: 'Opérateur Multiservices',
      verifiedText: 'Immo + Auto + Conciergerie',
      defaultAvatar: 'MX',
    },
    client: {
      tag: customTag || 'ESPACE VOYAGEUR',
      color: '#059669',
      bgAvatar: 'linear-gradient(135deg, #059669, #10b981)',
      roleLabel: 'Client Membre Vérifié',
      verifiedText: 'Compte Voyageur Actif',
      defaultAvatar: 'ML',
    },
  }[currentSpace] || {
    tag: 'ESPACE TIKI',
    color: '#1451f1',
    bgAvatar: 'linear-gradient(135deg, #1451f1, #3b82f6)',
    roleLabel: 'Utilisateur',
    verifiedText: 'Session Active',
    defaultAvatar: 'TK',
  };

  const userName = user?.name || (currentSpace === 'admin' ? 'Admin Principal' : 'Marie Leclerc');
  const userInitials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : spaceInfo.defaultAvatar;

  return (
    <aside className="saas-sidebar">
      <div>
        {/* Logo Tiki Officiel avec Lien Accueil */}
        <Link to="/" className="saas-brand-header" title="Retour à l'accueil Tiki.ma">
          <svg className="saas-brand-logo-icon" viewBox="0 0 60 64" fill="none">
            <path d="M 30 60 C 15 44 5 32 5 21 A 25 25 0 1 1 55 21 C 55 32 45 44 30 60 Z" fill="#1451f1" />
            <path d="M 30 11 L 48 26 L 48 42 L 41 42 L 41 30 L 30 20 L 19 30 L 19 42 L 12 42 L 12 26 Z" fill="#ffffff" />
            <rect x="25.5" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
            <rect x="31" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
            <rect x="25.5" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
            <rect x="31" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
          </svg>
          <div className="saas-brand-title-wrap">
            <span className="saas-brand-name">
              tiki<span className="saas-brand-dot">.ma</span>
            </span>
            <span className="saas-brand-tag">{spaceInfo.tag}</span>
          </div>
        </Link>

        {/* Carte Profil Utilisateur avec Badge 2FA / En Ligne */}
        <div className="saas-profile-card">
          <div className="saas-avatar-circle" style={{ background: spaceInfo.bgAvatar }}>
            {userInitials}
          </div>
          <div className="saas-profile-meta">
            <strong className="saas-profile-name" title={userName}>{userName}</strong>
            <span className="saas-profile-status">
              <span className="saas-pulse-dot"></span>
              {spaceInfo.verifiedText}
            </span>
          </div>
        </div>

        {/* Navigation des Onglets SaaS */}
        <nav className="saas-nav-list">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`saas-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
              >
                <div className="saas-nav-link-left">
                  {tab.icon}
                  <span>{tab.label}</span>
                </div>
                {tab.count !== undefined && tab.count !== null && tab.count > 0 && (
                  <span className={`saas-nav-badge ${tab.badgeType || ''}`}>
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className={`saas-nav-badge ${tab.badgeType || ''}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bas de Sidebar : Bascule Rapide d'Espace & Déconnexion */}
      <div className="saas-sidebar-bottom">
        <div className="saas-switch-box">
          <div className="saas-switch-title">Bascule Rapide</div>
          <div className="saas-switch-btns">
            <button
              type="button"
              className={`saas-switch-btn ${currentSpace === 'client' ? 'active' : ''}`}
              onClick={() => navigate('/dashboard/client')}
            >
              Voyageur
            </button>
            <button
              type="button"
              className={`saas-switch-btn ${currentSpace === 'immo' ? 'active' : ''}`}
              onClick={() => navigate('/dashboard/immo')}
            >
              Hôte Immo
            </button>
            <button
              type="button"
              className={`saas-switch-btn ${currentSpace === 'auto' ? 'active' : ''}`}
              onClick={() => navigate('/dashboard/auto')}
            >
              Loueur Auto
            </button>
            <button
              type="button"
              className={`saas-switch-btn ${currentSpace === 'mixte' ? 'active' : ''}`}
              onClick={() => navigate('/dashboard/mixte')}
            >
              Mixte 3-en-1
            </button>
            <button
              type="button"
              className={`saas-switch-btn ${currentSpace === 'admin' ? 'active' : ''}`}
              onClick={() => navigate('/dashboard/admin')}
              style={{ gridColumn: 'span 2' }}
            >
              🛡️ Super-Admin Console
            </button>
          </div>
        </div>

        <Link
          to="/"
          className="saas-btn-outline"
          style={{ justifyContent: 'center', fontSize: '0.78rem' }}
        >
          ← Retour au site vitrine
        </Link>

        <button
          type="button"
          className="saas-logout-btn"
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
