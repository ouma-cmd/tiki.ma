import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store';

export const DashboardTopBar = ({
  roleLabel = 'Super-Administration Tiki Maroc',
  roleIcon,
  statusLabel = 'Système Opérationnel · 9 Aéroports · 12 Villes',
  scopeLabel = 'Périmètre attribué :',
  scopeValue,
  onScopeChange,
  scopeOptions = [],
  // Alias LoueurAuto
  badgeLabel,
  badgeSyncText,
  territoryLabel,
  territoryOptions,
  selectedTerritory,
  onTerritoryChange,
  reportLabel = 'Rapports (CSV/PDF)',
  onReport,
  onExportCSV,
  switchLabel = 'Mode Voyageur',
  switchPath = '/dashboard/client',
  onSwitch,
  onSwitchRole,
  onLogout,
}) => {
  const navigate = useNavigate();
  const { logout, switchRole } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Normalisation des props
  const effectiveOptions = scopeOptions && scopeOptions.length > 0 ? scopeOptions : (territoryOptions || []);
  const effectiveValue = scopeValue !== undefined ? scopeValue : (selectedTerritory || (effectiveOptions[0]?.value));
  const effectiveChange = onScopeChange || onTerritoryChange;
  const effectiveScopeLabel = scopeLabel || territoryLabel || 'Périmètre attribué :';
  const effectiveRoleLabel = roleLabel || badgeLabel || 'Super-Administration Tiki Maroc';
  const effectiveStatusLabel = statusLabel || badgeSyncText || 'Système Opérationnel · 9 Aéroports · 12 Villes';
  const effectiveReport = onReport || onExportCSV;
  const effectiveReportLabel = reportLabel || 'Rapports (CSV/PDF)';
  const effectiveSwitchLabel = switchLabel || 'Espace Voyageur';

  // Fermeture au clic extérieur
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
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

  const handleSwitch = async () => {
    if (onSwitch) {
      onSwitch();
    } else if (onSwitchRole) {
      onSwitchRole();
    } else {
      await switchRole('traveler');
      navigate(switchPath || '/dashboard/client');
    }
  };

  const handleLogout = async () => {
    if (onLogout) {
      onLogout();
    } else {
      await logout();
      navigate('/login', { replace: true });
    }
  };

  const currentOption = effectiveOptions.find((opt) => opt.value === effectiveValue) || effectiveOptions[0];

  return (
    <div className="w-full max-w-full overflow-x-hidden bg-white border border-slate-200/80 rounded-2xl px-4 sm:px-5 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 sm:gap-4 mt-6 mb-6 top-context-bar">
      {/* Groupe de Gauche (Identité du Dashboard, Statut & Périmètre) */}
      <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap min-w-0 max-w-full">
        {/* Badge Rôle Principal (Pilule Sombre) */}
        <span className="bg-[#0f172a] text-white rounded-full px-3.5 sm:px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 badge-role-main shadow-xs max-w-full">
          {roleIcon || (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="shrink-0">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          )}
          <span className="break-words">{effectiveRoleLabel}</span>
        </span>

        {/* Badge Statut Système (Pilule Bleu Clair) */}
        <span className="bg-blue-50/80 text-[#1353ef] rounded-2xl sm:rounded-full px-3.5 sm:px-4 py-2 text-xs font-medium inline-flex items-center gap-2 border border-blue-100/60 badge-status-sys max-w-full">
          <span className="w-2 h-2 rounded-full bg-emerald-500 badge-status-dot shrink-0" />
          <span className="break-words">{effectiveStatusLabel}</span>
        </span>

        {/* Sélecteur de Périmètre Élégant Tiki.ma (Design System Officiel .tiki-custom-select) */}
        {effectiveOptions && effectiveOptions.length > 0 && (
          <div className="flex items-center flex-wrap gap-2 scope-wrap relative admin-scope-selector-wrap min-w-0 max-w-full w-full sm:w-auto">
            <span className="scope-label whitespace-nowrap">
              {effectiveScopeLabel}
            </span>

            <div
              className={`tiki-custom-select ${isOpen ? 'open' : ''} w-full sm:w-auto sm:min-w-[240px] max-w-full`}
              ref={dropdownRef}
            >
              <button
                type="button"
                className="tiki-select-trigger"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                style={{
                  border: isOpen ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  borderRadius: isOpen ? '12px 12px 0 0' : '12px',
                  padding: '7px 16px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  background: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease',
                  width: '100%',
                }}
              >
                <span className="tiki-select-value" style={{ fontWeight: 600, color: '#0f172a' }}>
                  {currentOption?.label || 'Sélectionner...'}
                </span>
                <svg
                  className="tiki-select-arrow"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="2.5"
                  style={{
                    transform: isOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <div
                className="tiki-select-menu"
                style={{
                  minWidth: '100%',
                  width: 'max-content',
                  maxWidth: 'min(480px, 92vw)',
                  display: isOpen ? 'block' : 'none',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderTop: 'none',
                  borderRadius: '0 0 12px 12px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12)',
                  padding: '4px',
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  zIndex: 9999,
                }}
                role="listbox"
              >
                {effectiveOptions.map((opt) => {
                  const isSelected = opt.value === effectiveValue;
                  return (
                    <div
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      className={`tiki-select-option ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        if (effectiveChange) effectiveChange(opt.value);
                        setIsOpen(false);
                      }}
                      style={{
                        background: isSelected ? '#1353ef' : 'transparent',
                        color: isSelected ? '#ffffff' : '#1e293b',
                        fontWeight: isSelected ? 600 : 500,
                        fontSize: '0.84rem',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'background-color 0.1s ease',
                        marginBottom: '2px',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = '#f1f5f9';
                          e.currentTarget.style.color = '#0f172a';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#1e293b';
                        }
                      }}
                    >
                      <span>{opt.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Groupe de Droite (Boutons d'Actions Rapides) */}
      <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap top-bar-actions-right min-w-0 max-w-full w-full lg:w-auto">
        {/* Bouton Rapports */}
        <button
          type="button"
          onClick={effectiveReport}
          className="btn-action-light"
          style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '9999px',
            padding: '7px 18px',
            fontSize: '0.84rem',
            fontWeight: 700,
            color: '#0a2540',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#f8fafc';
            e.currentTarget.style.borderColor = '#94a3b8';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#ffffff';
            e.currentTarget.style.borderColor = '#cbd5e1';
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0a2540" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>{effectiveReportLabel}</span>
        </button>

        {/* Bouton Bascule Espace */}
        <button
          type="button"
          onClick={handleSwitch}
          className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-2xs btn-action-light"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>{effectiveSwitchLabel}</span>
        </button>

        {/* Bouton Quitter */}
        <button
          type="button"
          onClick={handleLogout}
          className="bg-red-50/70 hover:bg-red-100/80 border border-red-200/80 text-red-600 rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs btn-action-quit"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>Quitter</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardTopBar;
