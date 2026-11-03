import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';

/**
 * Layout commun des tableaux de bord (en-tête, badge de rôle et déconnexion)
 */
export const DashboardLayout = ({ title, roleLabel, badgeColor = 'g', extraActions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Déconnexion de la session utilisateur
  const handleLogout = () => {
    logout();
    showToast('Déconnexion réussie');
    navigate('/', { replace: true });
  };

  return (
    <div className="dashboard-container">
      <div className="dash-banner">
        <div className="dash-banner-left">
          <div className="dash-banner-title">
            <h1>{title}</h1>
            <span className={`tag ${badgeColor}`} style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px' }}>
              {roleLabel || user?.role}
            </span>
          </div>
          <p className="dash-banner-subtitle">
            Connecté en tant que <b>{user?.name}</b> <span className="dash-user-email">({user?.email})</span>
          </p>
        </div>

        <div className="dash-banner-actions">
          {extraActions}
          <div className="dash-banner-nav-btns">
            <button
              onClick={() => navigate('/')}
              className="dash-btn-return"
              title="Revenir à la page d'accueil"
            >
              ← Retour au site
            </button>
            <button
              onClick={handleLogout}
              className="dash-btn-logout"
              title="Fermer votre session"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Se déconnecter
            </button>
          </div>
        </div>
      </div>

      <div className="dash-content">{children}</div>
    </div>
  );
};

export default DashboardLayout;
