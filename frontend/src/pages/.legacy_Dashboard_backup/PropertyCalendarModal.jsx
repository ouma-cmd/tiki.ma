import React, { useState, useEffect } from 'react';
import { Icon } from '../../components/Icons';
import { propertiesApi } from '../../services';
import { fmt } from '../../data/constants';

/**
 * Modale de Calendrier et Planning d'Occupation d'un Logement
 */
export const PropertyCalendarModal = ({ isOpen, property, onClose }) => {
  if (!isOpen || !property) return null;

  // Mois affiché dans le calendrier (Par défaut : mois actuel)
  const [currentDate, setCurrentDate] = useState(() => new Date(2026, 10, 1)); // Novembre 2026
  const [calendarData, setCalendarData] = useState({
    reservations: [],
    booked_dates: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);

  // Charger le planning depuis l'API Laravel GET /api/properties/{id}/calendar
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setSelectedBooking(null);
    setSelectedDayInfo(null);

    propertiesApi
      .getCalendar(property.id)
      .then((res) => {
        if (!isMounted) return;
        if (res) {
          setCalendarData({
            reservations: res.reservations || [],
            booked_dates: res.booked_dates || [],
          });
          // Si des réservations existent, sélectionner par défaut la première
          if (res.reservations && res.reservations.length > 0) {
            setSelectedBooking(res.reservations[0]);
          }
        }
      })
      .catch((err) => {
        console.error('[PropertyCalendarModal] Error loading calendar', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [property?.id]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation mensuelle
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayInfo(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayInfo(null);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedDayInfo(null);
  };

  // Nom du mois et année en français
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
  const monthLabel = `${monthNames[month]} ${year}`;

  // Calcul des jours du mois
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Ensemble des dates réservées pour recherche O(1)
  const bookedSet = new Set(calendarData.booked_dates || []);

  // Déterminer la réservation associée à une date donnée
  const getBookingForDate = (dateStr) => {
    return calendarData.reservations.find((b) => {
      if (!b.arrival_date || !b.departure_date) return false;
      return dateStr >= b.arrival_date && dateStr < b.departure_date;
    });
  };

  // Clic sur une case de date
  const handleDayClick = (dayNum) => {
    const formattedDay = String(dayNum).padStart(2, '0');
    const formattedMonth = String(month + 1).padStart(2, '0');
    const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

    const isBooked = bookedSet.has(dateStr);
    const booking = isBooked ? getBookingForDate(dateStr) : null;

    setSelectedDayInfo({
      dateStr,
      dayNum,
      isBooked,
      booking,
    });

    if (booking) {
      setSelectedBooking(booking);
    }
  };

  // Statistiques du mois affiché
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const bookedDaysThisMonth = (calendarData.booked_dates || []).filter((d) => d.startsWith(monthPrefix)).length;
  const occupancyPercentage = Math.min(100, Math.round((bookedDaysThisMonth / daysInMonth) * 100));

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div
        className="dash-modal"
        style={{ maxWidth: '780px', maxHeight: '92vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête de la modale */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            <img
              src={property.image || 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=400&q=80'}
              alt={property.name}
              style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '12px' }}
            />
            <div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                <span className="tag g" style={{ fontSize: '11px', padding: '2px 8px' }}>{property.city}</span>
                <span className="tag a" style={{ fontSize: '11px', padding: '2px 8px' }}>{property.type}</span>
                <span className="tag g" style={{ fontSize: '11px', padding: '2px 8px' }}>En ligne</span>
              </div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                Calendrier · {property.name}
              </h3>
              <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                {fmt(property.price)} MAD <small>/ nuit</small> · Planning de disponibilité en direct
              </span>
            </div>
          </div>
          <button
            type="button"
            className="pill"
            onClick={onClose}
            style={{ fontSize: '18px', lineHeight: 1, padding: '6px 12px', background: '#f1f5f9' }}
            title="Fermer la modale"
          >
            ✕
          </button>
        </div>

        {/* Barre de navigation mensuelle & Légende */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '18px', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="pill"
              onClick={handlePrevMonth}
              style={{ fontWeight: 700, fontSize: '16px', padding: '4px 12px' }}
              title="Mois précédent"
            >
              ‹
            </button>
            <h4 style={{ margin: 0, fontSize: '16px', minWidth: '150px', textAlign: 'center' }}>
              {monthLabel}
            </h4>
            <button
              type="button"
              className="pill"
              onClick={handleNextMonth}
              style={{ fontWeight: 700, fontSize: '16px', padding: '4px 12px' }}
              title="Mois suivant"
            >
              ›
            </button>
            <button
              type="button"
              className="pill"
              onClick={handleToday}
              style={{ fontSize: '12px', padding: '4px 10px', background: '#f8fafc' }}
            >
              Aujourd'hui
            </button>
          </div>

          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', fontSize: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
              Disponible
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
              Réservé / Occupé
            </span>
          </div>
        </div>

        {/* Indicateurs clés du mois */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '18px' }}>
          <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '11px', color: 'var(--m)', display: 'block' }}>Nuitées réservées ce mois</span>
            <b style={{ fontSize: '16px', color: '#0f172a' }}>{bookedDaysThisMonth} nuits</b>
          </div>
          <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '11px', color: 'var(--m)', display: 'block' }}>Taux d'occupation</span>
            <b style={{ fontSize: '16px', color: '#10b981' }}>{occupancyPercentage}%</b>
          </div>
          <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '11px', color: 'var(--m)', display: 'block' }}>Total réservations</span>
            <b style={{ fontSize: '16px', color: '#2563eb' }}>{calendarData.reservations.length} séjours</b>
          </div>
        </div>

        {/* Grille du Calendrier */}
        {loading ? (
          <div style={{ padding: '40px 0', textAlign: 'center' }}>
            <div className="animate-pulse bg-gray-100 rounded" style={{ height: '240px', width: '100%' }} />
          </div>
        ) : (
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '12px' }}>
            {/* Jours de la semaine */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center', fontWeight: 600, fontSize: '12px', color: 'var(--m)', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9' }}>
              <div>Lun</div>
              <div>Mar</div>
              <div>Mer</div>
              <div>Jeu</div>
              <div>Ven</div>
              <div>Sam</div>
              <div>Dim</div>
            </div>

            {/* Cases des jours */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', marginTop: '8px' }}>
              {/* Espaces vides avant le 1er du mois */}
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} style={{ height: '44px', background: 'transparent' }} />
              ))}

              {/* Jours du mois */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const formattedDay = String(dayNum).padStart(2, '0');
                const formattedMonth = String(month + 1).padStart(2, '0');
                const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

                const isBooked = bookedSet.has(dateStr);
                const isSelected = selectedDayInfo?.dateStr === dateStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => handleDayClick(dayNum)}
                    style={{
                      height: '46px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid #2563eb' : isBooked ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                      background: isBooked ? '#fee2e2' : '#ffffff',
                      color: isBooked ? '#991b1b' : '#0f172a',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '2px',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                    title={isBooked ? `Occupé le ${formattedDay}/${formattedMonth}/${year}` : `Disponible le ${formattedDay}/${formattedMonth}/${year}`}
                  >
                    <span style={{ fontSize: '13px', fontWeight: isBooked ? 700 : 500 }}>
                      {dayNum}
                    </span>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 600,
                        color: isBooked ? '#b91c1c' : '#10b981',
                        marginTop: '2px',
                      }}
                    >
                      {isBooked ? 'Occupé' : 'Libre'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Détail de la réservation sélectionnée ou au clic sur une date */}
        {selectedBooking && (
          <div style={{ marginTop: '18px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className={`tag ${selectedBooking.statusTag || 'g'}`}>
                  {selectedBooking.status}
                </span>
                <b style={{ fontSize: '14px' }}>#{selectedBooking.reference}</b>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                {fmt(selectedBooking.total_price)} MAD
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', fontSize: '13px', color: '#334155' }}>
              <div>
                <span style={{ color: 'var(--m)', display: 'block', fontSize: '11.5px' }}>Voyageur</span>
                <b>{selectedBooking.guest}</b>
              </div>
              <div>
                <span style={{ color: 'var(--m)', display: 'block', fontSize: '11.5px' }}>Période de séjour</span>
                <span>{selectedBooking.arrival_date} ➔ {selectedBooking.departure_date} ({selectedBooking.nights} nuits)</span>
              </div>
              {selectedBooking.email && (
                <div>
                  <span style={{ color: 'var(--m)', display: 'block', fontSize: '11.5px' }}>Contact email</span>
                  <span>{selectedBooking.email}</span>
                </div>
              )}
              {selectedBooking.phone && (
                <div>
                  <span style={{ color: 'var(--m)', display: 'block', fontSize: '11.5px' }}>Téléphone / WhatsApp</span>
                  <span>{selectedBooking.phone}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Liste complète des séjours programmés */}
        <div style={{ marginTop: '20px' }}>
          <h4 style={{ fontSize: '14px', marginBottom: '10px', color: '#0f172a' }}>
            Tous les séjours programmés sur ce logement ({calendarData.reservations.length})
          </h4>
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Réf</th>
                  <th>Voyageur</th>
                  <th>Dates séjour</th>
                  <th>Nuits</th>
                  <th>Montant</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {calendarData.reservations.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '16px', color: 'var(--m)' }}>
                      Aucune réservation enregistrée sur ce bien pour le moment.
                    </td>
                  </tr>
                ) : (
                  calendarData.reservations.map((res) => (
                    <tr
                      key={res.id}
                      onClick={() => setSelectedBooking(res)}
                      style={{
                        cursor: 'pointer',
                        background: selectedBooking?.id === res.id ? '#f1f5f9' : 'transparent',
                      }}
                    >
                      <td><b>#{res.reference}</b></td>
                      <td>{res.guest}</td>
                      <td>{res.arrival_date} ➔ {res.departure_date}</td>
                      <td>{res.nights} n.</td>
                      <td><b>{fmt(res.total_price)} MAD</b></td>
                      <td>
                        <span className={`tag ${res.statusTag || 'g'}`}>{res.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bouton Fermer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
          <button
            type="button"
            className="bt o"
            onClick={onClose}
            style={{ padding: '8px 20px' }}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertyCalendarModal;
