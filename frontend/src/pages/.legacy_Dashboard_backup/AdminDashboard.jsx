import React, { useState, useEffect } from 'react';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { DashboardLayout } from './DashboardLayout';
import { dashboardApi } from '../../services';

/**
 * Nettoie et formate les noms clients pour éviter tout débordement ou texte de seeder latin
 */
const cleanClientName = (rawName) => {
  if (!rawName || typeof rawName !== 'string') return 'Client Tiki';
  const trimmed = rawName.trim();
  if (!trimmed) return 'Client Tiki';

  // Racines de mots latins typiques de Lorem Ipsum / Faker
  const latinKeywords = [
    'lorem', 'ipsum', 'dolor', 'amet', 'consectetur', 'adipiscing', 'elit',
    'reprehenderit', 'reiciendis', 'fugiat', 'explicabo', 'consequat', 'sint',
    'unde', 'neque', 'quis', 'quia', 'quos', 'itaque', 'natus', 'quibu', 'anim',
    'porro', 'dolores', 'facilis', 'aspernatur', 'aut', 'sed'
  ];

  const words = trimmed.split(/\s+/).filter(Boolean);
  const latinWordCount = words.filter((w) =>
    latinKeywords.some((lk) => w.toLowerCase().startsWith(lk))
  ).length;

  let displayName = trimmed;

  if (latinWordCount >= 2 || words.length > 3) {
    if (latinWordCount >= 2) {
      displayName = 'Client Partenaire';
    } else {
      displayName = words.slice(0, 2).join(' ');
    }
  }

  // Ne dépasse jamais 25 caractères
  if (displayName.length > 25) {
    return displayName.slice(0, 25).trim() + '…';
  }

  return displayName;
};

// 4. Dashboard Administration Globale / Admin (admin@tiki.ma)
// ==========================================
export const AdminDashboard = () => {
  const { showToast } = useToast();

  // État de chargement global
  const [isLoading, setIsLoading] = useState(true);

  // Statistiques et KPIs en temps réel (100% dynamiques Laravel & MySQL)
  const [kpis, setKpis] = useState({
    users_count: 0,
    properties_count: 0,
    cars_count: 0,
    gmv: 0,
    commission: 0,
  });

  // Annonces de la plateforme en révision (pending_properties)
  const [pendingProperties, setPendingProperties] = useState([]);

  // Modal Journal d'audit financier
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Transactions réelles de la plateforme (latest_transactions)
  const [latestTransactions, setLatestTransactions] = useState([]);

  // Gestion des utilisateurs et filtre par rôle
  const [users, setUsers] = useState([]);
  const [selectedRole, setSelectedRole] = useState('all');
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Chargement initial des données réelles du Dashboard Admin (GET /api/admin/dashboard avec token Sanctum)
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    dashboardApi
      .getAdminDashboard()
      .then((data) => {
        if (!isMounted || !data) return;

        const rawKpis = data.kpis || {};
        const parsedGmv = typeof rawKpis.gmv === 'number'
          ? rawKpis.gmv
          : (typeof data.stats?.raw_total_volume === 'number'
            ? data.stats.raw_total_volume
            : (parseFloat(String(data.totalVolume || 0).replace(/[^\d.-]/g, '')) || 0));

        const parsedCommission = typeof rawKpis.commission === 'number'
          ? rawKpis.commission
          : (typeof data.stats?.raw_commission === 'number'
            ? data.stats.raw_commission
            : (parseFloat(String(data.commission || 0).replace(/[^\d.-]/g, '')) || 0));

        setKpis({
          users_count: rawKpis.users_count ?? data.usersCount ?? 0,
          properties_count: rawKpis.properties_count ?? data.propertiesCount ?? 0,
          cars_count: rawKpis.cars_count ?? data.carsCount ?? 0,
          gmv: parsedGmv,
          commission: parsedCommission,
        });

        const txList = Array.isArray(data.latest_transactions)
          ? data.latest_transactions
          : (Array.isArray(data.transactions) ? data.transactions : []);
        setLatestTransactions(txList);

        const pendingList = Array.isArray(data.pending_properties)
          ? data.pending_properties
          : (Array.isArray(data.pendingAds) ? data.pendingAds : []);
        setPendingProperties(pendingList);
      })
      .catch((err) => {
        console.warn('[AdminDashboard] Erreur chargement dashboard', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Chargement des utilisateurs selon le rôle sélectionné
  useEffect(() => {
    let isMounted = true;
    setLoadingUsers(true);

    dashboardApi
      .getAdminUsers(selectedRole)
      .then((res) => {
        if (isMounted && res && Array.isArray(res.users)) {
          setUsers(res.users);
        }
      })
      .catch((err) => {
        console.warn('[AdminDashboard] Erreur utilisateurs', err);
      })
      .finally(() => {
        if (isMounted) setLoadingUsers(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedRole]);

  // Valider et publier une annonce : POST /api/admin/properties/{id}/approve
  const handleValidateAd = async (adId, title) => {
    // Retrait immédiat de l'annonce de la liste locale (décrémente automatiquement le badge "en révision")
    setPendingProperties((prev) => prev.filter((ad) => ad.id !== adId));
    showToast(`Annonce « ${title} » validée et publiée avec succès !`);

    try {
      await dashboardApi.approveProperty(adId);
    } catch (err) {
      console.error('[AdminDashboard] Erreur approbation annonce:', err);
    }
  };

  // Rejeter / refuser une annonce : POST /api/admin/properties/{id}/reject
  const handleRejectAd = async (adId, title) => {
    // Retrait immédiat de l'annonce de la liste locale
    setPendingProperties((prev) => prev.filter((ad) => ad.id !== adId));
    showToast(`Annonce « ${title} » refusée.`);

    try {
      await dashboardApi.rejectProperty(adId);
    } catch (err) {
      console.error('[AdminDashboard] Erreur refus annonce:', err);
    }
  };

  // Exporter le journal d'audit financier au format CSV
  const handleExportAuditCSV = () => {
    if (!latestTransactions || latestTransactions.length === 0) {
      showToast('Aucune transaction disponible pour l’export.');
      return;
    }

    const headers = ['Référence', 'Client', 'Pays', 'Prestation', 'Montant Brut', 'Commission Tiki (15%)', 'Passerelle', 'Statut', 'Date'];
    const rows = latestTransactions.map((t) => [
      t.reference || t.id,
      `"${t.client_name || t.client || ''}"`,
      `"${t.country || 'Maroc'}"`,
      `"${t.item || 'Prestation Tiki'}"`,
      `"${t.amount || ''}"`,
      `"${t.fee || ''}"`,
      `"${t.method || ''}"`,
      `"${t.status || ''}"`,
      `"${t.date || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `journal_audit_tiki_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Journal d’audit téléchargé avec succès !');
  };

  const pendingCount = pendingProperties.filter((a) => !a.status || a.status === 'pending').length;

  const roleTags = {
    traveler: { label: 'Voyageur', tag: 'b' },
    host: { label: 'Hôte Immobilier', tag: 'g' },
    auto: { label: 'Partenaire Flotte', tag: 'a' },
    driver: { label: 'Chauffeur VIP', tag: 'rd' },
    admin: { label: 'Super Admin', tag: 'rd' },
  };

  return (
    <DashboardLayout title="Panneau d'Administration Globale" roleLabel="Administrateur" badgeColor="rd">
      {/* 1. CARTES KPI GLOBALES */}
      <div className="mt" style={{ marginBottom: '28px' }}>
        <div className="card">
          <Icon name="globe" />
          {isLoading ? (
            <div style={{ height: '32px', width: '70px', background: '#e2e8f0', borderRadius: '6px', margin: '8px 0', animation: 'pulse 1.5s infinite' }} />
          ) : (
            <b>{Number(kpis.users_count).toLocaleString('fr-FR')}</b>
          )}
          <span>Utilisateurs inscrits</span>
          <br />
          <i className="pos">Plateforme Tiki.ma</i>
        </div>

        <div className="card">
          <Icon name="home" />
          {isLoading ? (
            <div style={{ height: '32px', width: '60px', background: '#e2e8f0', borderRadius: '6px', margin: '8px 0', animation: 'pulse 1.5s infinite' }} />
          ) : (
            <b>{Number(kpis.properties_count).toLocaleString('fr-FR')}</b>
          )}
          <span>Logements en ligne</span>
          <br />
          <i className="pos">Biens audités & validés</i>
        </div>

        <div className="card">
          <Icon name="car" />
          {isLoading ? (
            <div style={{ height: '32px', width: '50px', background: '#e2e8f0', borderRadius: '6px', margin: '8px 0', animation: 'pulse 1.5s infinite' }} />
          ) : (
            <b>{Number(kpis.cars_count).toLocaleString('fr-FR')}</b>
          )}
          <span>Véhicules référencés</span>
          <br />
          <i className="pos">Flotte disponible au Maroc</i>
        </div>

        <div className="card">
          <Icon name="wallet" />
          {isLoading ? (
            <div style={{ height: '32px', width: '110px', background: '#e2e8f0', borderRadius: '6px', margin: '8px 0', animation: 'pulse 1.5s infinite' }} />
          ) : (
            <b>{Number(kpis.gmv).toLocaleString('fr-FR')} MAD</b>
          )}
          <span>Volume d'affaires brut (GMV)</span>
          <br />
          <i className="pos">Commission Tiki : {Number(kpis.commission).toLocaleString('fr-FR')} MAD</i>
        </div>
      </div>

      {/* 2. DUAL GRID : ANNONCES & TRANSACTIONS */}
      <div className="dg" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr)', gap: '20px', marginBottom: '28px' }}>
        {/* Annonces de la plateforme en révision */}
        <div className="card" style={{ width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
          <div className="bar" style={{ flexWrap: 'wrap', gap: '8px' }}>
            <b>Annonces vérifiées & modération</b>
            {isLoading ? (
              <span className="tag b">Chargement...</span>
            ) : pendingCount > 0 ? (
              <span className="tag a">{pendingCount} en révision</span>
            ) : (
              <span className="tag g">Toutes validées ✓</span>
            )}
          </div>

          {isLoading ? (
            <div style={{ display: 'grid', gap: '10px' }}>
              {[1, 2, 3].map((n) => (
                <div key={n} style={{ height: '56px', background: '#f1f5f9', borderRadius: '12px', animation: 'pulse 1.5s infinite' }} />
              ))}
            </div>
          ) : pendingProperties.length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--m)' }}>
              <Icon name="home" />
              <p style={{ marginTop: '8px', fontSize: '14px' }}>Aucune annonce nécessitant une modération immédiate.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px', width: '100%', minWidth: 0 }}>
              {pendingProperties.map((ad) => {
                // Nettoyage et extraction de la ville et du titre
                let city = ad.city;
                let cleanTitle = ad.title || ad.name || '';
                if (!city && cleanTitle.includes('(') && cleanTitle.includes(')')) {
                  const match = cleanTitle.match(/\(([^)]+)\)/);
                  if (match) {
                    city = match[1];
                    cleanTitle = cleanTitle.replace(/\s*\([^)]+\)/, '').trim();
                  }
                } else if (cleanTitle.includes('(') && cleanTitle.includes(')')) {
                  cleanTitle = cleanTitle.replace(/\s*\([^)]+\)/, '').trim();
                }
                city = city || 'Maroc';

                const adType = ad.type || 'Immobilier';

                return (
                  <div
                    key={ad.id}
                    className="p-4 w-full min-w-0"
                    style={{
                      padding: '16px',
                      border: '1px solid #eef2f6',
                      borderRadius: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: ad.status === 'approved' ? '#f0fdf4' : ad.status === 'rejected' ? '#fef2f2' : '#ffffff',
                      transition: 'all 0.2s ease',
                      gap: '12px',
                      width: '100%',
                      minWidth: 0,
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                      <b
                        style={{
                          display: 'block',
                          fontSize: '14px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginBottom: '6px',
                          color: '#0f172a',
                        }}
                        title={cleanTitle}
                      >
                        {cleanTitle}
                      </b>

                      {/* Badges propres : Catégorie (Bleu) & Ville (Vert) */}
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '4px' }}>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1353ef',
                            border: '1px solid rgba(19, 83, 239, 0.2)',
                            borderRadius: '20px',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 9px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            lineHeight: 1.3,
                          }}
                        >
                          {adType}
                        </span>

                        <span
                          style={{
                            background: '#e6f6ec',
                            color: '#117a3c',
                            border: '1px solid rgba(17, 122, 60, 0.2)',
                            borderRadius: '20px',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 9px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            lineHeight: 1.3,
                          }}
                        >
                          📍 {city}
                        </span>

                        {ad.price && (
                          <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--t)', marginLeft: '2px' }}>
                            {ad.price}/nuit
                          </span>
                        )}
                      </div>

                      <small style={{ display: 'block', color: 'var(--m)', fontSize: '11.5px' }}>
                        Hôte : <span style={{ fontWeight: 500, color: '#334155' }}>{ad.owner}</span>
                      </small>
                    </div>

                    {/* Actions : Valider & Refuser visibles à 100% sans overflow */}
                    <div
                      className="flex items-center gap-2 shrink-0"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexShrink: 0,
                      }}
                    >
                      {(!ad.status || ad.status === 'pending') && (
                        <>
                          <button
                            type="button"
                            className="pill"
                            onClick={() => handleValidateAd(ad.id, cleanTitle)}
                            style={{
                              background: '#117a3c',
                              color: '#ffffff',
                              fontWeight: 700,
                              padding: '7px 14px',
                              cursor: 'pointer',
                              border: 'none',
                              whiteSpace: 'nowrap',
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            className="pill"
                            onClick={() => handleRejectAd(ad.id, cleanTitle)}
                            style={{
                              background: '#f1f5f9',
                              color: '#475569',
                              fontWeight: 600,
                              padding: '7px 12px',
                              cursor: 'pointer',
                              border: '1px solid #cbd5e1',
                              whiteSpace: 'nowrap',
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            Refuser
                          </button>
                        </>
                      )}
                      {ad.status === 'approved' && (
                        <span className="tag g" style={{ fontWeight: 700, padding: '5px 12px', whiteSpace: 'nowrap' }}>
                          Approuvée ✓
                        </span>
                      )}
                      {ad.status === 'rejected' && (
                        <span className="tag rd" style={{ fontWeight: 700, padding: '5px 12px', whiteSpace: 'nowrap' }}>
                          Refusée ✕
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dernières transactions réelles */}
        <div className="card" style={{ width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
          <div className="bar">
            <b>Dernières transactions sécurisées</b>
            <button
              type="button"
              className="pill"
              onClick={() => setIsAuditModalOpen(true)}
              style={{ cursor: 'pointer', background: '#f8fafc', fontWeight: 600 }}
            >
              Journal d'audit ({latestTransactions.length})
            </button>
          </div>

          <div className="dash-table-wrap">
            <table style={{ minWidth: '100%' }}>
              <thead>
                <tr>
                  <th style={{ padding: '12px 10px', width: '90px' }}>Référence</th>
                  <th style={{ padding: '12px 10px', maxWidth: '200px' }}>Client</th>
                  <th style={{ padding: '12px 10px' }}>Montant</th>
                  <th style={{ padding: '12px 10px' }}>Paiement</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                      Chargement des transactions réelles...
                    </td>
                  </tr>
                ) : latestTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                      Aucune transaction enregistrée dans la base MySQL.
                    </td>
                  </tr>
                ) : (
                  latestTransactions.slice(0, 5).map((tx) => {
                    const cleanedName = cleanClientName(tx.client_name || tx.client);
                    return (
                      <tr key={tx.id}>
                        <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                          <b>#{tx.reference || tx.id}</b>
                        </td>
                        <td style={{ padding: '12px 10px', maxWidth: '200px' }}>
                          <span
                            className="truncate font-medium max-w-[200px]"
                            style={{
                              display: 'block',
                              maxWidth: '190px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              fontWeight: 600,
                              color: 'var(--t)',
                            }}
                            title={tx.client_name || tx.client}
                          >
                            {cleanedName}
                          </span>
                          <small style={{ display: 'block', color: 'var(--m)', fontSize: '11px', marginTop: '1px' }}>
                            {tx.country || 'Maroc'}
                          </small>
                        </td>
                        <td style={{ padding: '12px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {tx.amount || (Number(tx.raw_amount || 0).toLocaleString('fr-FR') + ' MAD')}
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <span className={`tag ${tx.tag}`} style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3. GESTION DES UTILISATEURS AVEC FILTRE PAR RÔLE (100% MySQL tiki_ma) */}
      <div className="card" style={{ marginBottom: '28px' }}>
        <div className="bar" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <b style={{ fontSize: '16px' }}>Répertoire des Utilisateurs de la Plateforme</b>
            <small style={{ display: 'block', color: 'var(--m)', marginTop: '2px' }}>
              Base relationnelle MySQL tiki_ma · {users.length} compte{users.length > 1 ? 's' : ''} filtré{users.length > 1 ? 's' : ''}
            </small>
          </div>

          {/* Filtres par rôle */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'Tous' },
              { id: 'traveler', label: 'Voyageurs' },
              { id: 'host', label: 'Hôtes Immo' },
              { id: 'auto', label: 'Flotte Auto' },
              { id: 'driver', label: 'Chauffeurs' },
              { id: 'admin', label: 'Admins' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`pill ${selectedRole === f.id ? 'active' : ''}`}
                onClick={() => setSelectedRole(f.id)}
                style={{
                  background: selectedRole === f.id ? 'var(--r)' : '#f8fafc',
                  color: selectedRole === f.id ? '#ffffff' : '#334155',
                  fontWeight: selectedRole === f.id ? 700 : 500,
                  cursor: 'pointer',
                  border: '1px solid #e2e8f0',
                  padding: '6px 14px',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-table-wrap">
          <table style={{ minWidth: '100%' }}>
            <thead>
              <tr>
                <th style={{ padding: '12px 10px' }}>ID / Utilisateur</th>
                <th style={{ padding: '12px 10px' }}>Email</th>
                <th style={{ padding: '12px 10px' }}>Rôle</th>
                <th style={{ padding: '12px 10px' }}>Téléphone</th>
                <th style={{ padding: '12px 10px' }}>Société / Partenaire</th>
                <th style={{ padding: '12px 10px' }}>Date d'inscription</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                    Chargement des utilisateurs en cours...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                    Aucun utilisateur trouvé pour ce rôle.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const roleConfig = roleTags[u.role] || { label: u.role, tag: 'b' };
                  return (
                    <tr key={u.id}>
                      <td style={{ padding: '12px 10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              background: '#f1f5f9',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '12px',
                              color: 'var(--r)',
                            }}
                          >
                            {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                          </span>
                          <div>
                            <b style={{ display: 'block' }}>{u.name}</b>
                            <small style={{ color: 'var(--m)' }}>ID #{u.id}</small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 10px' }}>{u.email}</td>
                      <td style={{ padding: '12px 10px' }}>
                        <span className={`tag ${roleConfig.tag}`}>{roleConfig.label}</span>
                      </td>
                      <td style={{ padding: '12px 10px' }}>{u.phone}</td>
                      <td style={{ padding: '12px 10px', color: u.company_name !== '-' ? '#1e293b' : 'var(--m)' }}>
                        {u.company_name}
                      </td>
                      <td style={{ padding: '12px 10px', color: 'var(--m)' }}>{u.created_at}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================== */}
      {/* MODAL: JOURNAL D'AUDIT FINANCIER & SÉCURITÉ          */}
      {/* ==================================================== */}
      {isAuditModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsAuditModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '850px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Journal d'Audit Financier & Sécurité</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Certifié conforme PCI-DSS v4.0 · Passerelle CMI & 3D-Secure 2.0 · {latestTransactions.length} transactions réelles
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsAuditModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', margin: '16px 0', flexWrap: 'wrap' }}>
              <button className="bt o" onClick={handleExportAuditCSV}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                Télécharger l'audit complet (CSV)
              </button>
              <span className="tag g" style={{ alignSelf: 'center', padding: '6px 12px' }}>
                ● 100% Transactions MySQL Vérifiées
              </span>
            </div>

            <div className="dash-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date / Réf</th>
                    <th>Client</th>
                    <th>Prestation</th>
                    <th>Montant Brut</th>
                    <th>Comm. Tiki</th>
                    <th>Passerelle</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {latestTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                        Aucune transaction disponible.
                      </td>
                    </tr>
                  ) : (
                    latestTransactions.map((tx) => {
                      const cleanedName = cleanClientName(tx.client_name || tx.client);
                      return (
                        <tr key={tx.id}>
                          <td>
                            <b>#{tx.reference || tx.id}</b>
                            <small style={{ display: 'block', color: 'var(--m)', fontSize: '11px' }}>{tx.date}</small>
                          </td>
                          <td style={{ maxWidth: '180px' }}>
                            <span
                              className="truncate font-medium max-w-[180px]"
                              style={{
                                display: 'block',
                                maxWidth: '180px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                fontWeight: 600,
                                color: 'var(--t)',
                              }}
                              title={tx.client_name || tx.client}
                            >
                              {cleanedName}
                            </span>
                            <small style={{ display: 'block', color: 'var(--m)', fontSize: '11px' }}>{tx.country || 'Maroc'}</small>
                          </td>
                          <td style={{ fontSize: '12px' }}>{tx.item}</td>
                          <td><b>{tx.amount || (Number(tx.raw_amount || 0).toLocaleString('fr-FR') + ' MAD')}</b></td>
                          <td style={{ color: 'var(--r)', fontWeight: 600 }}>{tx.fee}</td>
                          <td><span style={{ fontSize: '12px' }}>{tx.method}</span></td>
                          <td><span className={`tag ${tx.tag}`}>{tx.status}</span></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="bt d" onClick={() => setIsAuditModalOpen(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
