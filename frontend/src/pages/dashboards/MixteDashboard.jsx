import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';
import { dashboardApi } from '../../services/api';

export const MixteDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedChatThread, setSelectedChatThread] = useState('maria');
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [immoData, setImmoData] = useState({ properties: [], bookings: [] });
  const [autoData, setAutoData] = useState({ vehicles: [], bookings: [] });
  const [unifiedCalendar, setUnifiedCalendar] = useState([]);
  const [travels, setTravels] = useState([]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    dashboardApi.getHostMixteDashboard()
      .then((res) => {
        if (!isMounted || !res) return;
        if (res.kpis) setKpis(res.kpis);
        if (res.immo) setImmoData(res.immo);
        if (res.auto) setAutoData(res.auto);
        if (res.unified_calendar) setUnifiedCalendar(res.unified_calendar);
        if (res.travels) setTravels(res.travels);
      })
      .catch((err) => {
        console.warn('API Host Mixte:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  const handleExportReport = () => {
    showToast('Rapport global consolidé 3-en-1 téléchargé (PDF/CSV)');
  };

  const tabTitles = {
    overview: {
      title: 'Bonjour, Karim El Mansouri',
      sub: 'Compte unique multi-rôles : cumulez vos rôles client voyageur, conciergerie immobilière et agence de location automobile.'
    },
    properties: {
      title: 'Mes Biens Immobiliers (Hôte)',
      sub: 'Gestion centralisée de votre parc de logements, villas et riads en conciergerie.'
    },
    vehicles: {
      title: 'Ma Flotte de Véhicules (Loueur)',
      sub: 'Suivi des véhicules de location, disponibilités et opérations aéroportuaires.'
    },
    travels: {
      title: 'Mes Séjours & Locations (Voyageur)',
      sub: 'Vos réservations de séjours et locations en tant que voyageur client.'
    },
    calendar: {
      title: 'Calendrier Mixte Unifié',
      sub: 'Vue synchronisée multi-métiers : réservations immobilières et rotations auto.'
    },
    finances: {
      title: 'Finances Unifiées & Versements',
      sub: 'Consolidation des revenus hébergement, flotte auto et solde net à reverser.'
    },
    messages: {
      title: 'Messages Multi-Flux',
      sub: 'Boîte de réception centralisée : voyageurs, locataires de véhicules et conciergerie.'
    },
    account: {
      title: 'Rôles & Paramètres Partenaire',
      sub: 'Configuration des accès multi-rôles, notifications et compte bancaire séquestre.'
    }
  };

  return (
    <div className="page-view active min-h-screen bg-[#f8fafc] w-full" id="view-mixed-dashboard">
      <div className="w-full py-6 dash-page-container" style={{ paddingLeft: '32px', paddingRight: '32px', paddingTop: '36px' }}>
        
        <div className="dash-split-layout" style={{ paddingTop: 0 }}>
          
          {/* Colonne Gauche : Sidebar Navigation Profil Mixte */}
          <aside className="dash-sidebar">
            <nav className="dash-sidebar-nav">
              <button
                type="button"
                className={`dash-side-link ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span>Vue Consolidée 360°</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'properties' ? 'active' : ''}`}
                onClick={() => setActiveTab('properties')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>Mes Biens (Hôte)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'vehicles' ? 'active' : ''}`}
                onClick={() => setActiveTab('vehicles')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 17h14v-5l-2-6H7L5 12v5z" />
                  <circle cx="7.5" cy="17.5" r="2.5" />
                  <circle cx="16.5" cy="17.5" r="2.5" />
                </svg>
                <span>Ma Flotte (Loueur)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'travels' ? 'active' : ''}`}
                onClick={() => setActiveTab('travels')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
                <span>Mes Voyages (Client)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'calendar' ? 'active' : ''}`}
                onClick={() => setActiveTab('calendar')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>Calendrier Maître</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'finances' ? 'active' : ''}`}
                onClick={() => setActiveTab('finances')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                <span>Finances Unifiées</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'messages' ? 'active' : ''}`}
                onClick={() => setActiveTab('messages')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Messages Multi-Flux</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'account' ? 'active' : ''}`}
                onClick={() => setActiveTab('account')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Rôles & Paramètres</span>
              </button>
            </nav>

            {/* Sélecteur rapide de bascule de rôle (Mode Switcher) */}
            <div style={{ marginTop: '24px', padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                BASCULE RAPIDE DE RÔLE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/client')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                  Mode Voyageur (Client)
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/immo')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#1451f1', display: 'inline-block' }}></span>
                  Mode Hôte Immobilier
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/auto')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }}></span>
                  Mode Loueur Auto
                </button>
              </div>
            </div>
          </aside>

          {/* Colonne Droite : Contenu Principal Profil Mixte */}
          <main className="dash-main-content min-w-0 flex-1 overflow-x-hidden">
            
            {/* En-tête Profil Mixte avec badges de cumul des 3 rôles */}
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span className="badge-status-pill" style={{ background: '#f3e8ff', color: '#7c3aed', fontWeight: 800, border: '1px solid #d8b4fe' }}>
                  Profil Mixte 3-en-1
                </span>
                <span className="badge-status-pill green">Client</span>
                <span className="badge-status-pill blue">Hôte Immo Certifié</span>
                <span className="badge-status-pill" style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' }}>
                  Loueur Auto Agréé
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                  Note globale 4.96{' '}
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1.5" style={{ display: 'inline-block', verticalAlign: '-1px', marginLeft: '2px' }}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </span>
              </div>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
                Bonjour, Karim El Mansouri
              </h1>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 10px 0' }}>
                Compte unique multi-rôles · Cumul des droits client voyageur, conciergerie immobilière et agence de location automobile.
              </p>
              <div>
                <button
                  type="button"
                  onClick={handleExportReport}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: '#ffffff',
                    border: '1.5px solid #0f172a',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Rapport Global PDF/CSV</span>
                </button>
              </div>
            </div>

            {/* ================= ONGLET 1 : VUE CONSOLIDÉE 360° ================= */}
            {activeTab === 'overview' && (
              <div className="dash-tab-pane active" id="mixed-pane-overview">
                
                {/* 4 Cartes KPIs Consolidées (Grille de 4) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
                  
                  {/* Carte 1 : Revenus Nets Consolidés */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', marginBottom: '14px' }}>
                      <span style={{ fontSize: '1.15rem', fontWeight: 800 }}>$</span>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                      {kpis?.total_revenue && kpis.total_revenue !== '0 MAD' ? kpis.total_revenue : '90 980 MAD'}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                      Revenus Nets Consolidés (ce mois)
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>
                      +12.4% (Hôte : 58k | Loueur : 32.5k)
                    </div>
                  </div>

                  {/* Carte 2 : Patrimoine en Gestion Active */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', marginBottom: '14px' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                      10 Actifs
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                      Patrimoine en Gestion Active
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                      6 Riads & Villas · 4 Véhicules
                    </div>
                  </div>

                  {/* Carte 3 : Réservations Clients en Cours */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', marginBottom: '14px' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                      18 Opérations
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                      Réservations Clients en Cours
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                      14 séjours hôte · 4 locations auto
                    </div>
                  </div>

                  {/* Carte 4 : Cautions CMI & Séquestre */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7', marginBottom: '14px' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                      116 000 MAD
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                      Cautions CMI & Séquestre
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>
                      Taux de recouvrement 100% (Tiki Guard)
                    </div>
                  </div>

                </div>

                {/* Section Accès Dédié par Casquette Mixte */}
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginBottom: '14px' }}>
                    Accès Dédié par Casquette Mixte
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                    
                    {/* Carte 1 : Conciergerie Immobilière */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <span style={{ background: '#eff6ff', color: '#1451f1', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                            Conciergerie Immobilière
                          </span>
                          <span style={{ color: '#1451f1', fontSize: '0.78rem', fontWeight: 700 }}>
                            6 Biens
                          </span>
                        </div>
                        <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                          58 530 MAD
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                          Revenus hébergement ce mois · 14 réservations · Portefeuille Casablanca & Marrakech · Taux d'occupation : 78%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard/immo')}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: '#1451f1',
                          color: '#ffffff',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          border: 'none',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        Ouvrir Espace Hôte Immobilier
                      </button>
                    </div>

                    {/* Carte 2 : Location Automobile */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <span style={{ background: '#e0f2fe', color: '#0369a1', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                            Location Automobile
                          </span>
                          <span style={{ color: '#0369a1', fontSize: '0.78rem', fontWeight: 700 }}>
                            4 Véhicules
                          </span>
                        </div>
                        <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                          32 450 MAD
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                          Atlas Rent Car SARL · Flotte aéroports Marrakech RAK & Casablanca CMN · Taux d'utilisation : 82%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard/auto')}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: '#0284c7',
                          color: '#ffffff',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          border: 'none',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        Ouvrir Espace Loueur Auto
                      </button>
                    </div>

                    {/* Carte 3 : Voyageur (Client) */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <span style={{ background: '#ecfdf5', color: '#059669', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                            Voyageur (Client)
                          </span>
                          <span style={{ color: '#059669', fontSize: '0.78rem', fontWeight: 700 }}>
                            2 Séjours Prévis.
                          </span>
                        </div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                          Prochain départ : 18 déc.
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                          Réservation Riad Dar El Bacha Marrakech & Dacia Duster 4x4 · Factures enregistrées · 0 démarche
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard/client')}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: '#059669',
                          color: '#ffffff',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          border: 'none',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        Ouvrir Mon Espace Voyageur
                      </button>
                    </div>

                  </div>
                </div>

                {/* Graphique Barchart Bicolore Consolidé (Immobilier vs Automobile) */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        Évolution des Revenus Consolidés (6 derniers mois)
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '3px 0 0 0' }}>
                        Comparatif mensuel : Conciergerie Immobilière vs Flotte Automobile (MAD)
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', background: '#1451f1', borderRadius: '2px' }}></span>
                        Hébergement Immo
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', background: '#0284c7', borderRadius: '2px' }}></span>
                        Flotte Automobile
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', alignItems: 'flex-end', height: '160px', paddingTop: '20px' }}>
                    {[
                      { month: 'juin', total: '42 800', hImmo: 45, hAuto: 32 },
                      { month: 'juil.', total: '56 400', hImmo: 65, hAuto: 45 },
                      { month: 'août', total: '74 200', hImmo: 90, hAuto: 60 },
                      { month: 'sept.', total: '63 700', hImmo: 75, hAuto: 50 },
                      { month: 'oct.', total: '71 300', hImmo: 82, hAuto: 55 },
                      { month: 'nov.', total: '90 980', hImmo: 105, hAuto: 75, active: true },
                    ].map((item) => (
                      <div key={item.month} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: item.active ? 800 : 700, color: item.active ? '#1451f1' : '#64748b', marginBottom: '6px' }}>
                          {item.total}
                        </div>
                        <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', justifyContent: 'center' }}>
                          <div style={{ width: '14px', height: `${item.hImmo}px`, background: '#1451f1', borderRadius: '3px 3px 0 0' }}></div>
                          <div style={{ width: '14px', height: `${item.hAuto}px`, background: '#0284c7', borderRadius: '3px 3px 0 0' }}></div>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '10px' }}>
                          {item.month}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Agenda Unifié du Jour */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                    <div>
                      <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        Agenda Unifié du Jour · Mercredi 11 Novembre 2026
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '3px 0 0 0' }}>
                        Toutes les arrivées, départs et remises de clés prévus aujourd'hui
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('calendar')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#1451f1',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Voir Calendrier Complet
                    </button>
                  </div>

                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem', textAlign: 'left' }}>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Heure</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Branche</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Prestation / Actif</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Client / Voyageur</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Lieu / Hub</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                          <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {((unifiedCalendar && unifiedCalendar.length > 0) ? unifiedCalendar.map((item) => ({
                          time: item.time || '10h30',
                          branch: item.branch || (item.type === 'auto' ? 'Auto' : 'Hébergement'),
                          branchColor: item.branchColor || (item.type === 'auto' ? '#0284c7' : '#1451f1'),
                          branchBg: item.branchBg || (item.type === 'auto' ? '#e0f2fe' : '#eff6ff'),
                          title: item.title,
                          client: item.client,
                          location: item.location,
                          status: item.status,
                          statusColor: item.statusColor || (item.status === 'Confirmé' ? '#059669' : '#d97706'),
                          statusBg: item.statusBg || (item.status === 'Confirmé' ? '#ecfdf5' : '#fef3c7'),
                          action: item.action || (item.type === 'auto' ? 'Gérer Auto' : 'Gérer Immo'),
                          actionHandler: () => navigate(item.type === 'auto' ? '/dashboard/auto' : '/dashboard/immo'),
                        })) : [
                          {
                            time: '10h30',
                            branch: 'Auto',
                            branchColor: '#0284c7',
                            branchBg: '#e0f2fe',
                            title: 'Toyota Land Cruiser 300',
                            client: 'Marc Lefevre (+33 6 12 34 56 78)',
                            location: 'Aéroport Marrakech RAK (VIP)',
                            status: 'Clés Remises',
                            statusColor: '#059669',
                            statusBg: '#ecfdf5',
                            action: 'Gérer Auto',
                            actionHandler: () => navigate('/dashboard/auto')
                          },
                          {
                            time: '14h00',
                            branch: 'Hébergement',
                            branchColor: '#1451f1',
                            branchBg: '#eff6ff',
                            title: 'Villa Palmeraie & Piscine',
                            client: 'Ahmed Belkadi (4 Voyageurs)',
                            location: 'Agadir Baie des Palmiers',
                            status: 'Arrivée Prévue',
                            statusColor: '#d97706',
                            statusBg: '#fef3c7',
                            action: 'Gérer Immo',
                            actionHandler: () => navigate('/dashboard/immo')
                          },
                          {
                            time: '14h30',
                            branch: 'Auto',
                            branchColor: '#0284c7',
                            branchBg: '#e0f2fe',
                            title: 'Dacia Duster 4x4',
                            client: 'Yassine El Amrani (+212 6 22 33 44 55)',
                            location: 'Aéroport Marrakech RAK T1',
                            status: 'Arrivée Imminente',
                            statusColor: '#d97706',
                            statusBg: '#fef3c7',
                            action: 'Fiche Check-in',
                            actionHandler: () => navigate('/dashboard/auto')
                          },
                          {
                            time: '17h00',
                            branch: 'Auto',
                            branchColor: '#0284c7',
                            branchBg: '#e0f2fe',
                            title: 'Renault Clio 5 2026',
                            client: 'Sarah Benjelloun (+212 6 70 80 90 24)',
                            location: 'Aéroport Marrakech RAK T2',
                            status: 'Retour Véhicule',
                            statusColor: '#c2410c',
                            statusBg: '#ffedd5',
                            action: 'Contrôle Retour',
                            actionHandler: () => navigate('/dashboard/auto')
                          },
                        ]).map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.time}</strong></td>
                            <td style={{ padding: '16px 14px' }}>
                              <span style={{ background: item.branchBg, color: item.branchColor, fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', display: 'inline-block' }}>
                                {item.branch}
                              </span>
                            </td>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.title}</strong></td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{item.client}</td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{item.location}</td>
                            <td style={{ padding: '16px 14px' }}>
                              <span style={{ background: item.statusBg, color: item.statusColor, fontSize: '0.75rem', fontWeight: 700, padding: '3px 12px', borderRadius: '12px', display: 'inline-block' }}>
                                {item.status}
                              </span>
                            </td>
                            <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={item.actionHandler}
                                style={{
                                  padding: '4px 14px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '20px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: '#0f172a',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.action}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* ================= ONGLET 2 : MES BIENS (HÔTE) ================= */}
            {activeTab === 'properties' && (
              <div className="dash-tab-pane active" id="mixed-pane-properties">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Mes Hébergements en Location (Hôte Immobilier)
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      5 biens actifs certifiés CNDP · Revenus nets : 58 530 MAD ce mois-ci
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/immo')}
                    style={{
                      background: '#1451f1',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '8px 18px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    Accéder au Studio Hôte Complet
                  </button>
                </div>

                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Bien</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Ville</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Type</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Prix / nuit (MAD)</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Occ.</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { name: 'Riad Anour Médina', city: 'Marrakech', type: 'Riad avec patio & piscine', price: '1 200 MAD', occ: '88%', status: 'Actif', action: 'Modifier' },
                        { name: 'Villa Palmeraie & Piscine', city: 'Agadir', type: 'Villa de luxe 4 suites', price: '2 800 MAD', occ: '92%', status: 'Actif', action: 'Modifier' },
                        { name: 'Penthouse Lusaïl Gauthier', city: 'Casablanca', type: 'Appartement design terrasse', price: '950 MAD', occ: '75%', status: 'Actif', action: 'Modifier' },
                        { name: 'Maison Bleue Fès', city: 'Fès', type: 'Riad traditionnel Fassi', price: '880 MAD', occ: '50%', status: 'Maintenance', isMaint: true, action: 'Planning' },
                        { name: 'Riad Mogador', city: 'Essaouira', type: 'Riad vue remparts & océan', price: '980 MAD', occ: '80%', status: 'Actif', action: 'Modifier' },
                      ].map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.name}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{item.city}</td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{item.type}</td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.price}</strong></td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              background: item.isMaint ? '#fef3c7' : '#ecfdf5',
                              color: item.isMaint ? '#d97706' : '#059669',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '12px',
                              display: 'inline-block'
                            }}>
                              {item.occ}
                            </span>
                          </td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              color: item.isMaint ? '#d97706' : '#059669',
                              background: item.isMaint ? '#fef3c7' : 'transparent',
                              padding: item.isMaint ? '3px 10px' : '0',
                              borderRadius: item.isMaint ? '12px' : '0',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              display: 'inline-block'
                            }}>
                              {item.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => showToast(`Gestion de ${item.name}`)}
                              style={{
                                padding: '4px 16px',
                                border: '1px solid #cbd5e1',
                                borderRadius: '20px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#0f172a',
                                background: '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {item.action}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ONGLET 3 : MA FLOTTE (LOUEUR) ================= */}
            {activeTab === 'vehicles' && (
              <div className="dash-tab-pane active" id="mixed-pane-vehicles">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Ma Flotte de Véhicules (Loueur Automobile)
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Atlas Rent Car SARL · 5 véhicules agréés · Caution CMI intégrée Tiki Guard
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/auto')}
                    style={{
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '8px 18px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    Accéder au Studio Loueur Auto
                  </button>
                </div>

                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Véhicule & Immat</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Catégorie</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Hub Aéroport</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Tarif / jour</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Caution CMI</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { model: 'Dacia Duster 4x4 (11245-A-26)', cat: 'SUV Tout-Terrain', hub: 'Marrakech RAK', price: '450 MAD', deposit: '10 000 MAD', status: 'Actif', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Gérer' },
                        { model: 'Mercedes Classe S (88902-B-6)', cat: 'Berline Luxe Prestige', hub: 'Casablanca CMN', price: '2 200 MAD', deposit: '30 000 MAD', status: 'Actif', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Gérer' },
                        { model: 'Toyota Land Cruiser (45678-A-26)', cat: 'Grand 4x4 7 Places', hub: 'Marrakech RAK', price: '1 800 MAD', deposit: '25 000 MAD', status: 'Actif', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Gérer' },
                        { model: 'Renault Clio 5 (73412-A-26)', cat: 'Citadine Compacte', hub: 'Marrakech RAK', price: '320 MAD', deposit: '6 000 MAD', status: 'En location', statusBg: '#eff6ff', statusColor: '#2563eb', action: 'Suivi' },
                        { model: 'Range Rover Sport (39102-B-6)', cat: 'SUV Premium Hybride', hub: 'Casablanca CMN', price: '2 500 MAD', deposit: '35 000 MAD', status: 'En révision', statusBg: '#fff7ed', statusColor: '#ea580c', action: 'Entretien' },
                      ].map((v, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{v.model}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{v.cat}</td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{v.hub}</td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{v.price}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{v.deposit}</td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              background: v.statusBg,
                              color: v.statusColor,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '12px',
                              display: 'inline-block'
                            }}>
                              {v.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => showToast(`Gestion de ${v.model}`)}
                              style={{
                                padding: '4px 16px',
                                border: '1px solid #cbd5e1',
                                borderRadius: '20px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#0f172a',
                                background: '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {v.action}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ONGLET 4 : MES VOYAGES (CLIENT) ================= */}
            {activeTab === 'travels' && (
              <div className="dash-tab-pane active" id="mixed-pane-travels">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Mes Séjours & Locations Personnels (Voyageur)
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Réservations passées et à venir en tant que client sur Tiki.ma
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/logements')}
                    style={{
                      background: '#059669',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '8px 18px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    Réserver un Nouveau Séjour
                  </button>
                </div>

                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Réf. Voyage</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Destination / Prestation</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Type</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Dates du séjour</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Montant payé</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {((travels && travels.length > 0) ? travels.map((t) => ({
                        ref: t.ref,
                        dest: t.dest || t.destination,
                        type: t.type,
                        dates: t.dates,
                        amount: t.amount,
                        status: t.status,
                        statusBg: t.statusBg || (t.badge === 'green' ? '#ecfdf5' : (t.badge === 'orange' ? '#fff7ed' : '#f1f5f9')),
                        statusColor: t.statusColor || (t.badge === 'green' ? '#059669' : (t.badge === 'orange' ? '#ea580c' : '#475569')),
                        action: t.action || (t.type?.includes('Auto') ? 'Voir Contrat Auto' : 'Voir Bon de Séjour'),
                        contract_url: t.contract_url,
                      })) : [
                        { ref: 'TK-VOY-492', dest: 'Dar Echchaouen & Spa (Chefchaouen)', type: 'Hébergement Riad', dates: '18 déc. 2026 - 22 déc. 2026 (4 nuits)', amount: '4 800 MAD', status: 'Confirmé', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Voir Bon de Séjour' },
                        { ref: 'TK-CAR-310', dest: 'Toyota Land Cruiser Prado (Aéroport Tanger TNG)', type: 'Location 4x4', dates: '22 déc. 2026 - 26 déc. 2026 (4 jours)', amount: '3 600 MAD', status: 'Confirmé', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Voir Contrat Auto' },
                        { ref: 'TK-VOY-108', dest: 'Camp Bivouac Étoilé (Merzouga Désert)', type: 'Hébergement & Excursion', dates: '12 août 2026 - 15 août 2026 (3 nuits)', amount: '2 900 MAD', status: 'Terminé', statusBg: '#f1f5f9', statusColor: '#475569', action: 'Facture PDF' },
                      ]).map((t, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{t.ref}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{t.dest}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{t.type}</td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{t.dates}</td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{t.amount}</strong></td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              background: t.statusBg,
                              color: t.statusColor,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '12px',
                              display: 'inline-block'
                            }}>
                              {t.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (t.contract_url) window.open(t.contract_url, '_blank');
                                else showToast(`${t.action} : ${t.ref}`);
                              }}
                              style={{
                                padding: '4px 14px',
                                border: '1px solid #cbd5e1',
                                borderRadius: '20px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#0f172a',
                                background: '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {t.action}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ONGLET 5 : CALENDRIER MAÎTRE ================= */}
            {activeTab === 'calendar' && (
              <div className="dash-tab-pane active" id="mixed-pane-calendar">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Calendrier Maître Unifié Multi-Flux
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Vue synchronisée de vos hébergements, de votre flotte de véhicules et de vos vacances personnelles
                    </p>
                  </div>
                  <div>
                    <select
                      className="tiki-custom-select"
                      style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#fff' }}
                      onChange={() => showToast("Filtre appliqué")}
                    >
                      <option value="all">Tous les flux (Immo + Auto + Voyages)</option>
                      <option value="immo">Hébergements uniquement</option>
                      <option value="auto">Flotte auto uniquement</option>
                      <option value="perso">Mes séjours personnels</option>
                    </select>
                  </div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Novembre 2026
                    </h3>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', fontWeight: 600, color: '#475569', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#1451f1' }}></span> Immo Loué
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#0284c7' }}></span> Auto Louée
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#059669' }}></span> Mes Voyages
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#ea580c' }}></span> Maintenance
                      </span>
                    </div>
                  </div>

                  {/* Grille du Calendrier Maître (7 colonnes) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
                    {[
                      { day: 1, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 2, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 3, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 4, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 5, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 6, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 7, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 8, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 9, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 10, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }] },
                      { day: 11, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }] },
                      { day: 12, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 13, items: [{ text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }] },
                      { day: 14, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 15, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 16, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 17, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 18, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 19, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }] },
                      { day: 20, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }] },
                      { day: 21, available: true },
                      { day: 22, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 23, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 24, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 25, available: true },
                      { day: 26, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }] },
                      { day: 27, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }] },
                      { day: 28, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                      { day: 29, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                      { day: 30, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                    ].map((d) => (
                      <div
                        key={d.day}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          padding: '8px',
                          minHeight: '75px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-start',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.01)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a' }}>{d.day}</span>
                          <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#94a3b8' }}></span>
                        </div>
                        {d.available ? (
                          <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: '4px' }}>
                            Disponible
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {d.items && d.items.map((item, iIdx) => (
                              <div
                                key={iIdx}
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  color: item.isExtra ? '#64748b' : '#ffffff',
                                  background: item.isExtra ? 'transparent' : item.bg,
                                  borderRadius: '3px',
                                  padding: item.isExtra ? '0 2px' : '2px 5px',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {item.text}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================= ONGLET 6 : FINANCES UNIFIÉES ================= */}
            {activeTab === 'finances' && (
              <div className="dash-tab-pane active" id="mixed-pane-finances">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Finances Consolidées & Virements Bancaires
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Chiffre d'affaires agrégé, commissions de plateforme et versements nets sur compte unique
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportReport}
                    style={{
                      background: '#ffffff',
                      color: '#0f172a',
                      border: '1.5px solid #0f172a',
                      borderRadius: '8px',
                      padding: '6px 14px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Télécharger Attestation Comptable (PDF)
                  </button>
                </div>

                {/* 3 Cartes Récapitulatives Finances */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Chiffre d'Affaires Brut Cumulé
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                      104 200 MAD
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                      Immo : 65 300 MAD | Auto : 38 900 MAD
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Commissions Plateforme Tiki (8% / 12%)
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#dc2626', lineHeight: 1.1 }}>
                      - 9 840 MAD
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                      TVA incluse & garantie Tiki Guard
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Net à Percevoir Consolidé
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', lineHeight: 1.1 }}>
                      94 360 MAD
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '6px' }}>
                      Prochain virement : Lundi 16 nov.
                    </div>
                  </div>
                </div>

                {/* Table Finances */}
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Mois</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Chiffre d'Affaires Immo</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Chiffre d'Affaires Auto</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Total Brut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Commissions Tiki</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Net Versé (MAD)</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut Virement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { month: 'Novembre 2026 (En cours)', immo: '58 530 MAD', auto: '32 450 MAD', total: '90 980 MAD', comm: '- 7 880 MAD', net: '83 100 MAD', status: 'En cours (Lundi 16)', statusBg: '#fef3c7', statusColor: '#d97706', isNetGreen: true },
                        { month: 'Octobre 2026', immo: '48 200 MAD', auto: '26 300 MAD', total: '74 500 MAD', comm: '- 6 450 MAD', net: '68 050 MAD', status: 'Virement Exécuté', statusBg: '#ecfdf5', statusColor: '#059669' },
                        { month: 'Septembre 2026', immo: '45 100 MAD', auto: '23 800 MAD', total: '68 900 MAD', comm: '- 5 960 MAD', net: '62 940 MAD', status: 'Virement Exécuté', statusBg: '#ecfdf5', statusColor: '#059669' },
                      ].map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{row.month}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.immo}</td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.auto}</td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{row.total}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.comm}</td>
                          <td style={{ padding: '16px 14px', color: row.isNetGreen ? '#059669' : '#0f172a' }}>
                            <strong>{row.net}</strong>
                          </td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              background: row.statusBg,
                              color: row.statusColor,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '12px',
                              display: 'inline-block'
                            }}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ONGLET 7 : MESSAGES MULTI-FLUX ================= */}
            {activeTab === 'messages' && (
              <div className="dash-tab-pane active" id="mixed-pane-messages">
                <div style={{ marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Boîte de Réception Multi-Flux
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    Tous vos échanges en un seul endroit : voyageurs de vos logements, locataires de vos voitures et réservations personnelles
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', minHeight: '480px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  {/* Volet Gauche : Liste des Conversations */}
                  <div style={{ borderRight: '1px solid #e2e8f0', padding: '16px', background: '#ffffff' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px' }}>
                      FLUX ACTIFS
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div
                        onClick={() => setSelectedChatThread('maria')}
                        style={{
                          padding: '12px',
                          background: '#ffffff',
                          border: selectedChatThread === 'maria' ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                          borderRadius: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Maria Fernandez</strong>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', background: '#eff6ff', color: '#1451f1', borderRadius: '10px' }}>
                            Immo
                          </span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Arrivée au Penthouse Lusaïl Casablanca...
                        </div>
                      </div>

                      <div
                        onClick={() => setSelectedChatThread('yassine')}
                        style={{
                          padding: '12px',
                          background: '#ffffff',
                          border: selectedChatThread === 'yassine' ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                          borderRadius: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Yassine El Amrani</strong>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', background: '#e0f2fe', color: '#0369a1', borderRadius: '10px' }}>
                            Auto
                          </span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Vol atterrit à Marrakech Terminal 1...
                        </div>
                      </div>

                      <div
                        onClick={() => setSelectedChatThread('support')}
                        style={{
                          padding: '12px',
                          background: '#ffffff',
                          border: selectedChatThread === 'support' ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                          borderRadius: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Support VIP Tiki Maroc</strong>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', background: '#ecfdf5', color: '#059669', borderRadius: '10px' }}>
                            VIP Pro
                          </span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Attestation CNDP renouvelée avec succès...
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Volet Droit : Conversation Actuelle */}
                  <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#ffffff' }}>
                    <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '14px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                          Maria Fernandez (Voyageuse Penthouse Lusaïl)
                        </h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          Séjour du 26 nov. au 01 déc. 2026 · Paiement CMI 4 750 MAD Soldé
                        </span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#059669' }}></span>
                        En ligne
                      </span>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', paddingRight: '6px', maxHeight: '320px', marginBottom: '16px' }}>
                      <div style={{ alignSelf: 'flex-start', background: '#f1f5f9', color: '#0f172a', padding: '12px 16px', borderRadius: '16px', maxWidth: '78%', fontSize: '0.85rem', lineHeight: 1.4 }}>
                        Bonjour Karim ! Nous arriverons par le train Al Boraq à la gare Casa-Voyageurs vers 14h. Les clés seront-elles disponibles à l'accueil ?
                      </div>
                      <div style={{ alignSelf: 'flex-end', background: '#1451f1', color: '#ffffff', padding: '12px 16px', borderRadius: '16px', maxWidth: '78%', fontSize: '0.85rem', lineHeight: 1.4 }}>
                        Bonjour Maria ! Tout à fait, le gardien de la résidence a les clés en main et le code digicode vous a été transmis par SMS. Bon voyage !
                      </div>
                    </div>

                    {/* Zone de saisie */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        showToast("Message envoyé à Maria Fernandez");
                      }}
                      style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
                    >
                      <input
                        type="text"
                        placeholder="Écrivez votre message..."
                        style={{
                          flex: 1,
                          padding: '10px 16px',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '0.85rem',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="submit"
                        style={{
                          background: '#1451f1',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '10px 20px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                        }}
                      >
                        Envoyer
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* ================= ONGLET 8 : RÔLES & PARAMÈTRES ================= */}
            {activeTab === 'account' && (
              <div className="dash-tab-pane active" id="mixed-pane-account">
                <div style={{ marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Configuration du Compte & Droits Cumulés
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    Gérez les privilèges associés à votre compte unique Tiki.ma (Dahir n° 09-08 CNDP)
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  {/* Colonne Gauche : Droits et Accréditations */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0' }}>
                      Rôles & Droits Rattachés au Compte
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>Client / Voyageur</strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Droit de réserver des logements, louer des véhicules et payer via CMI</span>
                        </div>
                        <span style={{ background: '#ecfdf5', color: '#059669', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          Actif
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>Hôte Immobilier Professionnel</strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Publication d'annonces de riads/villas, gestion des tarifs et encaissements</span>
                        </div>
                        <span style={{ background: '#eff6ff', color: '#1451f1', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          Certifié CNDP
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>Loueur Automobile Agréé</strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Flotte de location, contrats dématérialisés et caution CMI pré-autorisée</span>
                        </div>
                        <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          Agréé Ministère
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                      <button
                        type="button"
                        onClick={() => showToast("Vos accréditations multi-rôles sont valides jusqu'en novembre 2027.")}
                        style={{
                          background: '#ffffff',
                          color: '#0f172a',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '8px 16px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Vérifier Validité des Accréditations
                      </button>
                    </div>
                  </div>

                  {/* Colonne Droite : Compte Bancaire & Sécurité */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0' }}>
                      Compte Bancaire Centralisé de Virement
                    </h3>

                    <form onSubmit={(e) => { e.preventDefault(); showToast("Paramètres du compte enregistrés"); }}>
                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Banque Domiciliataire :
                        </label>
                        <input
                          type="text"
                          defaultValue="Attijariwafa Bank Maroc"
                          style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                        />
                      </div>

                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Relevé d'Identité Bancaire (RIB - 24 chiffres) :
                        </label>
                        <input
                          type="text"
                          defaultValue="007  640  0001234567890123  45"
                          style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                        />
                      </div>

                      <div style={{ marginBottom: '18px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Authentification Forte (Double Facteur 2FA) :
                        </label>
                        <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700 }}>
                          Activé par SMS & App Authenticator
                        </div>
                      </div>

                      <button
                        type="submit"
                        style={{
                          width: '100%',
                          background: '#1451f1',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '11px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                        }}
                      >
                        Sauvegarder les Paramètres du Compte
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

          </main>

        </div>

      </div>
    </div>
  );
};
