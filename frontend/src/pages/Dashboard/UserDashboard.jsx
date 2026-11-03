import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { DashboardLayout } from './DashboardLayout';
import { dashboardApi } from '../../services';

/**
 * Dashboard Voyageur / User (user@tiki.ma)
 */
export const UserDashboard = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Modales
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isConciergeModalOpen, setIsConciergeModalOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Formulaire Conciergerie
  const [conciergeService, setConciergeService] = useState('Transfert aéroport & Chauffeur');
  const [conciergeMsg, setConciergeMsg] = useState('');

  // Statistiques en direct
  const [stats, setStats] = useState({
    totalBookings: 2,
    activeBookings: 2,
  });

  // Historique des réservations du voyageur
  const [reservationsList, setReservationsList] = useState([
    {
      id: 'TK-8421',
      title: 'Riad Anour (Marrakech)',
      city: 'Marrakech',
      dates: '15 - 20 Nov. 2026',
      amount: '7 260 MAD',
      status: 'Confirmé',
      type: 'upcoming',
      tag: 'g',
    },
    {
      id: 'TK-8422',
      title: 'Mercedes Classe S (Aéroport RAK)',
      city: 'Aéroport Marrakech',
      dates: '15 - 20 Nov. 2026',
      amount: '9 600 MAD',
      status: 'Confirmé',
      type: 'upcoming',
      tag: 'g',
    },
    {
      id: 'TK-7190',
      title: 'Villa Palmeraie — Vue océan',
      city: 'Agadir',
      dates: '10 - 15 Août 2026',
      amount: '16 800 MAD',
      status: 'Terminé',
      type: 'past',
      tag: 'g',
    },
    {
      id: 'TK-6520',
      title: 'Dacia Duster 4x4',
      city: 'Casablanca',
      dates: '02 - 07 Juillet 2026',
      amount: '1 750 MAD',
      status: 'Terminé',
      type: 'past',
      tag: 'g',
    },
  ]);

  useEffect(() => {
    let isMounted = true;
    dashboardApi.getUserStats().then((data) => {
      if (isMounted && data) {
        if (data.totalBookings !== undefined) {
          setStats({
            totalBookings: data.totalBookings || 2,
            activeBookings: data.activeBookings || 2,
          });
        }
        if (Array.isArray(data.bookings) && data.bookings.length > 0) {
          const formatted = data.bookings.map((b) => ({
            id: b.booking_reference || `TK-${b.id}`,
            title: b.property_name || b.car_name || 'Séjour Tiki',
            city: b.city || 'Maroc',
            dates: b.arrival_date ? `${b.arrival_date} - ${b.departure_date}` : 'Novembre 2026',
            amount: `${b.total_price || 2500} MAD`,
            status: b.status === 'confirmed' ? 'Confirmé' : 'En attente',
            type: 'upcoming',
            tag: b.status === 'confirmed' ? 'g' : 'a',
          }));
          setReservationsList((prev) => [...formatted, ...prev.filter(p => !formatted.some(f => f.id === p.id))]);
        }
      }
    }).catch((err) => console.warn('[UserDashboard] getUserStats API fallback', err));

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredHistory = reservationsList.filter((r) => {
    if (historyFilter === 'all') return true;
    return r.type === historyFilter;
  });

  // Soumettre une demande de conciergerie
  const handleConciergeSubmit = (e) => {
    e.preventDefault();
    setIsConciergeModalOpen(false);
    setConciergeMsg('');
    showToast('Votre demande a été transmise à Mehdi. Vous serez recontacté par WhatsApp sous 5 minutes !');
  };

  // Télécharger le voucher de confirmation
  const handleDownloadVoucher = (ref, title) => {
    const voucherText = `RÉSERVATION TIKI.MA\nRéférence : ${ref}\nPrestation : ${title}\nStatut : Confirmé\nClient : Sara (user@tiki.ma)\nDate d'émission : ${new Date().toLocaleDateString('fr-FR')}\nService Conciergerie : +212 5 24 00 00 00\nMerci pour votre confiance sur Tiki.ma !`;
    const blob = new Blob([voucherText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voucher_${ref}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Voucher de confirmation téléchargé pour ${ref} !`);
  };

  return (
    <DashboardLayout title="Espace Voyageur" roleLabel="Voyageur" badgeColor="g">
      {/* Statistiques rapides */}
      <div className="mt" style={{ marginBottom: '28px' }}>
        <div className="card">
          <Icon name="cal" />
          <b>{stats.activeBookings}</b>
          <span>Séjours à venir</span>
          <br />
          <i className="pos">Marrakech & Agadir</i>
        </div>
        <div className="card">
          <Icon name="car" />
          <b>1</b>
          <span>Location véhicule</span>
          <br />
          <i className="pos">Mercedes Classe S</i>
        </div>
        <div className="card">
          <Icon name="star" />
          <b>350</b>
          <span>Tiki Points Fidélité</span>
          <br />
          <i className="pos">Statut Gold</i>
        </div>
        <div className="card">
          <Icon name="chat" />
          <b>1</b>
          <span>Message de l'hôte</span>
          <br />
          <i className="pos">Riad Anour</i>
        </div>
      </div>

      <div className="dg">
        {/* Réservations récentes */}
        <div className="card">
          <div className="bar">
            <b>Mes Réservations Récentes</b>
            <button
              type="button"
              className="pill"
              onClick={() => setIsHistoryModalOpen(true)}
              style={{ cursor: 'pointer', fontWeight: 600 }}
            >
              Historique
            </button>
          </div>
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Séjour / Véhicule</th>
                  <th>Dates</th>
                  <th>Montant</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {reservationsList.slice(0, 4).map((res) => (
                  <tr key={res.id}>
                    <td>{res.title}</td>
                    <td>{res.dates}</td>
                    <td>{res.amount}</td>
                    <td><span className={`tag ${res.tag || 'g'}`}>{res.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Actions rapides */}
        <div className="card">
          <b>Actions rapides</b>
          <div style={{ display: 'grid', gap: '10px', marginTop: '16px' }}>
            <button
              type="button"
              className="bt w"
              onClick={() => {
                window.scrollTo(0, 0);
                navigate('/search');
              }}
              style={{ cursor: 'pointer', textAlign: 'center' }}
            >
              Explorer d'autres logements
            </button>
            <button
              type="button"
              className="bt o w"
              onClick={() => setIsConciergeModalOpen(true)}
              style={{ cursor: 'pointer', textAlign: 'center' }}
            >
              Contacter mon concierge dédié
            </button>
          </div>
        </div>
      </div>

      {/* Modale Historique */}
      {isHistoryModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsHistoryModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Historique de vos Réservations</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Accédez à l'ensemble de vos séjours, locations et vouchers officiels
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsHistoryModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                type="button"
                className={`pill ${historyFilter === 'all' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('all')}
              >
                Toutes ({allReservations.length})
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'upcoming' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('upcoming')}
              >
                À venir (2)
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'past' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('past')}
              >
                Passées (2)
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredHistory.map((res) => (
                <div
                  key={res.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border: '1px solid #eef2f6',
                    background: '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--m)', fontWeight: 600 }}>
                      #{res.id} · {res.city}
                    </span>
                    <b style={{ display: 'block', fontSize: '15px', color: 'var(--t)', margin: '2px 0' }}>
                      {res.title}
                    </b>
                    <small style={{ color: 'var(--m)' }}>Dates : {res.dates}</small>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <b style={{ fontSize: '14.5px', color: 'var(--t)' }}>{res.amount}</b>
                    <span className={`tag ${res.tag}`}>{res.status}</span>
                    <button
                      type="button"
                      className="pill"
                      onClick={() => handleDownloadVoucher(res.id, res.title)}
                      style={{ fontSize: '12px', background: '#ffffff', border: '1px solid #cbd5e1' }}
                    >
                      Voucher
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="bt d" onClick={() => setIsHistoryModalOpen(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Conciergerie */}
      {isConciergeModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsConciergeModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Service Conciergerie Dédié VIP</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Assistance sur-mesure 7j/7 pour votre séjour au Maroc
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsConciergeModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                padding: '14px 16px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #1353ef, #1e40af)',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '18px',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    color: 'var(--r)',
                    fontWeight: 700,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '18px',
                  }}
                >
                  MK
                </div>
                <div>
                  <b style={{ display: 'block', fontSize: '15px' }}>Mehdi K.</b>
                  <span style={{ fontSize: '12px', opacity: 0.9 }}>Votre concierge dédié Tiki</span>
                </div>
              </div>
              <span
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                ● En ligne (&lt; 3 min)
              </span>
            </div>

            <form onSubmit={handleConciergeSubmit} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Prestation souhaitée
                </label>
                <select
                  value={conciergeService}
                  onChange={(e) => setConciergeService(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                >
                  <option value="Transfert aéroport & Chauffeur">Transfert aéroport & Chauffeur VIP</option>
                  <option value="Réservation restaurant gastronomique">Réservation restaurant gastronomique</option>
                  <option value="Chef cuisinier privé au Riad">Chef cuisinier privé au Riad</option>
                  <option value="Excursion privée désert / Atlas">Excursion privée (Agafay, Ourika, Essaouira)</option>
                  <option value="Autre demande spéciale">Autre demande sur-mesure</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Précisions ou instructions particulières
                </label>
                <textarea
                  rows={3}
                  placeholder="Ex: Nous arrivons à 15h à la gare de Marrakech, nous souhaitons une navette avec 3 valises..."
                  value={conciergeMsg}
                  onChange={(e) => setConciergeMsg(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', resize: 'vertical' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <a
                  href="https://wa.me/212600000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bt o"
                  style={{ flex: 1, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  WhatsApp direct
                </a>
                <button type="submit" className="bt d" style={{ flex: 1.5 }}>
                  Transmettre au concierge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
