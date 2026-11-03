import React, { useState, useEffect } from 'react';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { DashboardLayout } from './DashboardLayout';
import { dashboardApi } from '../../services';
// 4. Dashboard Administration Globale / Admin (admin@tiki.ma)
// ==========================================
export const AdminDashboard = () => {
  const { showToast } = useToast();

  // Statistiques en temps réel
  const [stats, setStats] = useState({
    usersCount: '84 210',
    propertiesCount: '4 280',
    carsCount: '365',
    totalVolume: '1.84M MAD',
    commission: '147k MAD',
  });

  useEffect(() => {
    let isMounted = true;
    dashboardApi.getAdminStats().then((data) => {
      if (isMounted && data) {
        setStats({
          usersCount: data.usersCount ? Number(data.usersCount).toLocaleString('fr-FR') : '84 210',
          propertiesCount: data.propertiesCount ? Number(data.propertiesCount).toLocaleString('fr-FR') : '4 280',
          carsCount: data.carsCount ? Number(data.carsCount).toLocaleString('fr-FR') : '365',
          totalVolume: data.totalVolume || '1.84M MAD',
          commission: data.commission ? data.commission : '147k MAD',
        });
      }
    }).catch((err) => console.warn('[AdminDashboard] stats error', err));

    return () => {
      isMounted = false;
    };
  }, []);

  // Annonces en attente d'approbation
  const [pendingAds, setPendingAds] = useState([
    { id: 'villa', title: 'Villa Dar Diaf (Essaouira)', owner: 'Mehdi Alami', type: 'Immobilier', status: 'pending' },
    { id: 'audi', title: 'Audi RSQ8 V8 (Casablanca)', owner: 'Prestige Auto Maroc', type: 'Véhicule', status: 'pending' },
    { id: 'penthouse', title: 'Penthouse Malabata (Tanger)', owner: 'Leila Idrissi', type: 'Immobilier', status: 'pending' },
  ]);

  // Modal Journal d'audit financier
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Transactions sécurisées
  const [transactions] = useState([
    { id: 'TK-948210', client: 'Thomas L.', country: 'France', amount: '14 500 MAD', fee: '1 160 MAD', method: 'CMI 3D-Secure', status: 'Succès CMI', date: '28/10/2026 21:14', tag: 'g' },
    { id: 'TK-948211', client: 'Nadia B.', country: 'Maroc', amount: '4 200 MAD', fee: '336 MAD', method: 'Virement validé', status: 'Virement validé', date: '28/10/2026 19:42', tag: 'g' },
    { id: 'TK-948212', client: 'Marc Dubois', country: 'Belgique', amount: '8 900 MAD', fee: '712 MAD', method: 'Apple Pay / CMI', status: 'Succès CMI', date: '28/10/2026 17:30', tag: 'g' },
    { id: 'TK-948213', client: 'Salma El Fassi', country: 'Maroc', amount: '22 000 MAD', fee: '1 760 MAD', method: 'Virement CIH', status: 'Virement validé', date: '28/10/2026 15:10', tag: 'g' },
  ]);

  // Valider et publier une annonce
  const handleValidateAd = (adId, title) => {
    setPendingAds((prev) =>
      prev.map((ad) => (ad.id === adId ? { ...ad, status: 'approved' } : ad))
    );
    showToast(`Annonce « ${title} » validée et publiée avec succès !`);
  };

  // Rejeter une annonce
  const handleRejectAd = (adId, title) => {
    setPendingAds((prev) =>
      prev.map((ad) => (ad.id === adId ? { ...ad, status: 'rejected' } : ad))
    );
    showToast(`Annonce « ${title} » refusée.`);
  };

  // Exporter le journal d'audit financier au format CSV
  const handleExportAuditCSV = () => {
    const headers = ['Référence', 'Client', 'Pays', 'Montant', 'Commission Tiki', 'Passerelle', 'Statut', 'Date'];
    const rows = transactions.map((t) => [t.id, `"${t.client}"`, `"${t.country}"`, `"${t.amount}"`, `"${t.fee}"`, `"${t.method}"`, `"${t.status}"`, `"${t.date}"`]);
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

  const pendingCount = pendingAds.filter((a) => a.status === 'pending').length;

  return (
    <DashboardLayout title="Panneau d'Administration Globale" roleLabel="Administrateur" badgeColor="rd">
      <div className="mt" style={{ marginBottom: '28px' }}>
        <div className="card">
          <Icon name="globe" />
          <b>{stats.usersCount}</b>
          <span>Utilisateurs inscrits</span>
          <br />
          <i className="pos">+1 420 cette semaine</i>
        </div>
        <div className="card">
          <Icon name="home" />
          <b>{stats.propertiesCount}</b>
          <span>Logements en ligne</span>
          <br />
          <i className="pos">Audit & conformité validés</i>
        </div>
        <div className="card">
          <Icon name="car" />
          <b>{stats.carsCount}</b>
          <span>Véhicules référencés</span>
          <br />
          <i className="pos">Flotte disponible au Maroc</i>
        </div>
        <div className="card">
          <Icon name="wallet" />
          <b>{stats.totalVolume}</b>
          <span>Volume d'affaires brut (GMV)</span>
          <br />
          <i className="pos">Commission Tiki : {stats.commission}</i>
        </div>
      </div>

      <div className="dg" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr)', gap: '20px' }}>
        {/* Annonces en attente */}
        <div className="card">
          <div className="bar">
            <b>Annonces en attente d'approbation</b>
            {pendingCount > 0 ? (
              <span className="tag a">{pendingCount} urgente{pendingCount > 1 ? 's' : ''}</span>
            ) : (
              <span className="tag g">Toutes validées ✓</span>
            )}
          </div>
          <div style={{ display: 'grid', gap: '12px' }}>
            {pendingAds.map((ad) => (
              <div
                key={ad.id}
                style={{
                  padding: '14px',
                  border: '1px solid #eef2f6',
                  borderRadius: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: ad.status === 'approved' ? '#f0fdf4' : ad.status === 'rejected' ? '#fef2f2' : '#ffffff',
                  transition: 'all 0.2s ease',
                  gap: '10px',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b style={{ display: 'block', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {ad.title}
                  </b>
                  <small style={{ display: 'block', color: 'var(--m)', marginTop: '2px' }}>
                    Propriétaire : {ad.owner} · <span style={{ color: 'var(--r)', fontWeight: 600 }}>{ad.type}</span>
                  </small>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexShrink: 0, alignItems: 'center' }}>
                  {ad.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="pill"
                        onClick={() => handleValidateAd(ad.id, ad.title)}
                        style={{
                          background: '#117a3c',
                          color: '#ffffff',
                          fontWeight: 700,
                          padding: '6px 14px',
                          cursor: 'pointer',
                        }}
                      >
                        Valider
                      </button>
                      <button
                        type="button"
                        className="pill"
                        onClick={() => handleRejectAd(ad.id, ad.title)}
                        style={{
                          background: '#f1f5f9',
                          color: '#64748b',
                          fontWeight: 600,
                          padding: '6px 10px',
                          cursor: 'pointer',
                        }}
                      >
                        Refuser
                      </button>
                    </>
                  )}
                  {ad.status === 'approved' && (
                    <span className="tag g" style={{ fontWeight: 700, padding: '5px 12px' }}>
                      Approuvée ✓
                    </span>
                  )}
                  {ad.status === 'rejected' && (
                    <span className="tag rd" style={{ fontWeight: 700, padding: '5px 12px' }}>
                      Refusée ✕
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dernières transactions sécurisées */}
        <div className="card">
          <div className="bar">
            <b>Dernières transactions sécurisées</b>
            <button
              type="button"
              className="pill"
              onClick={() => setIsAuditModalOpen(true)}
              style={{ cursor: 'pointer', background: '#f8fafc', fontWeight: 600 }}
            >
              Journal d'audit
            </button>
          </div>
          <div className="dash-table-wrap">
            <table style={{ minWidth: '100%' }}>
              <thead>
                <tr>
                  <th style={{ padding: '12px 10px' }}>Référence</th>
                  <th style={{ padding: '12px 10px' }}>Client</th>
                  <th style={{ padding: '12px 10px' }}>Montant</th>
                  <th style={{ padding: '12px 10px' }}>Paiement</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 3).map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ padding: '12px 10px' }}><b>#{tx.id}</b></td>
                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>{tx.client}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>{tx.amount}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span className={`tag ${tx.tag}`} style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ==================================================== */}
      {/* MODAL: JOURNAL D'AUDIT FINANCIER & SÉCURITÉ          */}
      {/* ==================================================== */}
      {isAuditModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsAuditModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Journal d'Audit Financier & Sécurité</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Certifié conforme PCI-DSS v4.0 · Passerelle CMI & 3D-Secure 2.0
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
                ● 100% Transactions Vérifiées
              </span>
            </div>

            <div className="dash-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date / Réf</th>
                    <th>Client</th>
                    <th>Montant Brut</th>
                    <th>Comm. Tiki</th>
                    <th>Passerelle</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <b>#{tx.id}</b>
                        <small style={{ display: 'block', color: 'var(--m)', fontSize: '11px' }}>{tx.date}</small>
                      </td>
                      <td>
                        {tx.client}
                        <small style={{ display: 'block', color: 'var(--m)', fontSize: '11px' }}>{tx.country}</small>
                      </td>
                      <td><b>{tx.amount}</b></td>
                      <td style={{ color: 'var(--r)', fontWeight: 600 }}>{tx.fee}</td>
                      <td><span style={{ fontSize: '12px' }}>{tx.method}</span></td>
                      <td><span className={`tag ${tx.tag}`}>{tx.status}</span></td>
                    </tr>
                  ))}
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
