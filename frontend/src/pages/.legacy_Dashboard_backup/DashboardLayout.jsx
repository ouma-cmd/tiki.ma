import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';

/**
 * Layout commun des tableaux de bord (en-tête, badge de rôle, RBAC Multi-rôles V1.1 et déconnexion)
 */
export const DashboardLayout = ({ title, roleLabel, badgeColor = 'g', extraActions, children }) => {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const activeRole = (user?.active_role || user?.role || 'traveler').toLowerCase();

  const handleRoleChange = async (targetRole) => {
    if (activeRole === targetRole) return;
    try {
      if (switchRole) {
        await switchRole(targetRole);
      }
      showToast(`Basculement réussi en mode : ${targetRole === 'traveler' ? 'Voyageur' : targetRole === 'host' ? 'Hôte Immo' : targetRole === 'auto' ? 'Loueur Auto' : 'Administrateur'}`);
      if (targetRole === 'traveler' || targetRole === 'user') navigate('/traveler');
      else if (targetRole === 'host' || targetRole === 'immo') navigate('/immo');
      else if (targetRole === 'auto') navigate('/auto');
      else if (targetRole === 'admin') navigate('/admin');
    } catch (err) {
      console.warn('Switch role error:', err);
    }
  };

  // Déconnexion de la session utilisateur
  const handleLogout = async () => {
    await logout();
    showToast('Déconnexion réussie');
    navigate('/login', { replace: true });
  };

  return (
    <div className="dashboard-container">
      <div className="dash-banner">
        <div className="dash-banner-left">
          <div className="dash-banner-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1>{title}</h1>
            <span className={`tag ${badgeColor}`} style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px' }}>
              {roleLabel || user?.role}
            </span>
          </div>
          <p className="dash-banner-subtitle">
            Connecté en tant que <b>{user?.name}</b> <span className="dash-user-email">({user?.email})</span>
          </p>

          {/* Sélecteur de Rôles Mixte RBAC V1.1 */}
          <div style={{ marginTop: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '4px 8px', borderRadius: '24px', border: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, paddingLeft: '4px' }}>Basculer de rôle :</span>
            {[
              { id: 'traveler', label: 'Voyageur', icon: '🏖️' },
              { id: 'host', label: 'Hôte Immo', icon: '🏠' },
              { id: 'auto', label: 'Loueur Auto', icon: '🚗' },
            ].map((r) => {
              const isActive = (activeRole === r.id) || (activeRole === 'user' && r.id === 'traveler') || (activeRole === 'immo' && r.id === 'host');
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRoleChange(r.id)}
                  style={{
                    background: isActive ? '#0f172a' : 'transparent',
                    color: isActive ? '#fff' : '#475569',
                    border: 'none',
                    padding: '3px 10px',
                    borderRadius: '16px',
                    fontSize: '11.5px',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  title={`Basculer vers le tableau de bord ${r.label}`}
                >
                  {r.icon} {r.label}
                </button>
              );
            })}
            {user?.roles?.includes?.('admin') && (
              <button
                type="button"
                onClick={() => handleRoleChange('admin')}
                style={{
                  background: activeRole === 'admin' ? '#b91c1c' : 'transparent',
                  color: activeRole === 'admin' ? '#fff' : '#b91c1c',
                  border: 'none',
                  padding: '3px 10px',
                  borderRadius: '16px',
                  fontSize: '11.5px',
                  fontWeight: activeRole === 'admin' ? 700 : 600,
                  cursor: 'pointer',
                }}
              >
                🛡️ Admin
              </button>
            )}
          </div>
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
