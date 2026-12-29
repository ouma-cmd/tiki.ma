import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DatePicker } from '../DatePicker';
import { Icon } from '../Icons';
import { useReservation, useToast } from '../../store';

/**
 * Icônes vectorielles duotone exclusives aux villes et destinations Tiki
 * Calquées directement sur la planche de référence demandée
 */
const CityIcon = ({ type, size = 22 }) => {
  const customStyle = { width: size, height: size, minWidth: size, minHeight: size };
  const color = '#0f172a';
  const accent = '#1353ef';
  const accentSoft = '#dbeafe';

  switch (type) {
    case 'build':
    case 'city':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="2" stroke={color} />
          <line x1="2" y1="21" x2="22" y2="21" stroke={color} />
          <rect x="7" y="6" width="3" height="3" rx="0.5" stroke={color} />
          <rect x="14" y="6" width="3" height="3" rx="0.5" stroke={color} />
          <rect x="7" y="11" width="3" height="3" rx="0.5" stroke={accent} fill={accent} />
          <rect x="14" y="11" width="3" height="3" rx="0.5" stroke={accent} fill={accent} />
          <rect x="10" y="16" width="4" height="5" stroke={accent} fill={accent} />
        </svg>
      );
    case 'map':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 19l-6-3V4l6 3 6-3 6 3v15l-6-3-6 3z" stroke={color} />
          <path d="M9 19l6-3V4l-6 3v12z" fill={accentSoft} stroke={color} />
          <circle cx="15" cy="8" r="2" fill={accent} stroke={accent} />
          <path d="M15 10v3" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 'city-nav':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="3 11 22 2 13 21 11 13 3 11" stroke={accent} fill={accentSoft} />
        </svg>
      );
    case 'pin':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="20.5" rx="6" ry="1.5" stroke={color} />
          <path d="M12 19s-5.5-4-5.5-9.5a5.5 5.5 0 1 1 11 0C17.5 15 12 19 12 19z" stroke={color} />
          <circle cx="12" cy="9.5" r="2.5" stroke={accent} fill={accent} />
        </svg>
      );
    case 'riad':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v16" stroke={color} />
          <line x1="2" y1="21" x2="22" y2="21" stroke={color} />
          <path d="M7 21v-7a5 5 0 0 1 10 0v7" stroke={accent} strokeWidth="2.2" />
          <circle cx="12" cy="9" r="2" stroke={accent} fill={accent} />
        </svg>
      );
    case 'villa':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 13l7-5 7 5" stroke={color} />
          <path d="M3 13v8h12v-8" stroke={color} />
          <path d="M6 21v-3a1.5 1.5 0 0 1 3 0v3" stroke={color} />
          <path d="M10 21v-3a1.5 1.5 0 0 1 3 0v3" stroke={color} />
          <path d="M20 10v11" stroke={accent} strokeWidth="2.2" />
          <path d="M20 10c-2-2-4-2-6-1" stroke={accent} strokeWidth="2" />
          <path d="M20 10c2-2 4-2 5 0" stroke={accent} strokeWidth="2" />
          <path d="M20 7c0-2-1-4-3-4" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 'sun':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4.5" stroke={accent} fill={accentSoft} />
          <line x1="12" y1="2" x2="12" y2="4.5" stroke={color} />
          <line x1="12" y1="19.5" x2="12" y2="22" stroke={color} />
          <line x1="2" y1="12" x2="4.5" y2="12" stroke={color} />
          <line x1="19.5" y1="12" x2="22" y2="12" stroke={color} />
          <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" stroke={color} />
          <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" stroke={color} />
          <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" stroke={color} />
          <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" stroke={color} />
        </svg>
      );
    case 'key':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="8" r="5" stroke={color} />
          <circle cx="16" cy="8" r="2" stroke={accent} fill={accent} />
          <path d="M12.5 11.5L4 20l2 2 2-2 1 1 2-2" stroke={color} />
        </svg>
      );
    case 'sofa':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 13V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5" stroke={color} />
          <path d="M2 13h20v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5z" stroke={color} />
          <path d="M6 13V9" stroke={color} />
          <path d="M18 13V9" stroke={color} />
          <path d="M6 15h12" stroke={accent} strokeWidth="2.2" />
          <line x1="5" y1="20" x2="5" y2="22" stroke={color} />
          <line x1="19" y1="20" x2="19" y2="22" stroke={color} />
        </svg>
      );
    case 'star':
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon
            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
            stroke={color}
            fill={accentSoft}
          />
        </svg>
      );
    default:
      return (
        <svg style={customStyle} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" stroke={color} />
          <circle cx="12" cy="12" r="3" stroke={accent} fill={accent} />
        </svg>
      );
  }
};

const POPULAR_DESTINATIONS = [
  { name: 'Autour de moi', iconType: 'city-nav', subtitle: 'Hébergements à proximité', isGeoloc: true, city: '' },
  
  // Marrakech et ses quartiers emblématiques
  { name: 'Marrakech', iconType: 'riad', subtitle: 'Riads Médina, Guéliz & Palmeraie', city: 'Marrakech' },
  { name: 'Marrakech · Médina', iconType: 'key', subtitle: 'Riads historiques, Souks & Place Jemaa el-Fna', city: 'Marrakech' },
  { name: 'Marrakech · Guéliz', iconType: 'sofa', subtitle: 'Penthouses modernes, boutiques & terrasses', city: 'Marrakech' },
  { name: 'Marrakech · Palmeraie', iconType: 'villa', subtitle: 'Villas d’exception avec piscine privée', city: 'Marrakech' },
  { name: 'Marrakech · Hivernage', iconType: 'star', subtitle: 'Hôtels particuliers, parcs & restaurants', city: 'Marrakech' },

  // Casablanca
  { name: 'Casablanca', iconType: 'build', subtitle: 'Gauthier, Maârif, Corniche & Finance City', city: 'Casablanca' },
  { name: 'Casablanca · Corniche', iconType: 'map', subtitle: 'Appartements vue mer & Aïn Diab', city: 'Casablanca' },

  // Tanger
  { name: 'Tanger', iconType: 'map', subtitle: 'Vue Détroit, Cap Spartel & Malabata', city: 'Tanger' },
  { name: 'Tanger · Malabata', iconType: 'pin', subtitle: 'Bord de mer, Baie & Hôtels de luxe', city: 'Tanger' },
  { name: 'Tanger · Kasbah', iconType: 'riad', subtitle: 'Maisons de charme et ruelles historiques', city: 'Tanger' },

  // Agadir & Fès
  { name: 'Agadir', iconType: 'sun', subtitle: 'Villas bord de mer & Marina', city: 'Agadir' },
  { name: 'Fès', iconType: 'riad', subtitle: 'Riads historiques & Jardins andalous', city: 'Fès' },
];

export const PropertySearchBar = ({
  destinationQuery = '',
  setDestinationQuery,
  searchGuests = 0,
  setSearchGuests,
  onSearchSubmit,
}) => {
  const routerNavigate = useNavigate();
  const routerLocation = useLocation();
  const { showToast } = useToast();

  const {
    arrivalDate,
    departureDate,
    guestsCount,
    setArrivalDate,
    setDepartureDate,
    setGuestsCount,
  } = useReservation();

  const initialGuestsNum = parseInt(guestsCount, 10) || searchGuests || 2;
  const [adults, setAdults] = useState(Math.max(1, initialGuestsNum));
  const [childrenCount, setChildrenCount] = useState(0);
  const [roomsCount, setRoomsCount] = useState(1);
  const [isTravelersOpen, setIsTravelersOpen] = useState(false);
  const [isDestinationOpen, setIsDestinationOpen] = useState(false);

  const travelersContainerRef = useRef(null);
  const destinationContainerRef = useRef(null);

  const updateGuests = (newAdults, newChildren, newRooms = roomsCount) => {
    const total = newAdults + newChildren;
    setAdults(newAdults);
    setChildrenCount(newChildren);
    setRoomsCount(newRooms);
    if (setSearchGuests) setSearchGuests(total);
    const roomsText = newRooms > 1 ? ` · ${newRooms} ch.` : '';
    setGuestsCount(`${total} voyageur${total > 1 ? 's' : ''}${roomsText}`);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (travelersContainerRef.current && !travelersContainerRef.current.contains(event.target)) {
        setIsTravelersOpen(false);
      }
      if (destinationContainerRef.current && !destinationContainerRef.current.contains(event.target)) {
        setIsDestinationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const applyDestinationSelection = (value) => {
    if (setDestinationQuery) {
      setDestinationQuery(value);
    }
    setIsDestinationOpen(false);

    if (routerLocation.pathname === '/search') {
      const q = value && value.toLowerCase() !== 'autour de moi' ? `q=${encodeURIComponent(value)}` : '';
      const totalGuests = adults + childrenCount;
      const g = totalGuests > 0 ? `guests=${totalGuests}` : '';
      const r = roomsCount > 1 ? `rooms=${roomsCount}` : '';
      const qs = [q, g, r].filter(Boolean).join('&');
      routerNavigate(qs ? `/search?${qs}` : '/search');
    }
  };

  const handleSelectCity = (dest) => {
    if (dest.isGeoloc) {
      if ('geolocation' in navigator) {
        showToast('Localisation en cours...');
        navigator.geolocation.getCurrentPosition(
          () => {
            applyDestinationSelection('Marrakech');
            showToast('Position trouvée : recherche à proximité de Marrakech');
          },
          () => {
            applyDestinationSelection('Autour de moi');
            showToast('Recherche définie sur "Autour de moi"');
          },
          { timeout: 4000 }
        );
      } else {
        applyDestinationSelection('Autour de moi');
      }
      setIsDestinationOpen(false);
    } else {
      const selectedValue = dest.label ?? dest.name ?? dest.city;
      applyDestinationSelection(selectedValue);
    }
  };

  const handleFormSearch = (e) => {
    e.preventDefault();
    setIsDestinationOpen(false);
    setIsTravelersOpen(false);

    if (onSearchSubmit) {
      onSearchSubmit();
    } else {
      const q = destinationQuery ? `q=${encodeURIComponent(destinationQuery)}` : '';
      const g = (adults + childrenCount) > 0 ? `guests=${adults + childrenCount}` : '';
      const r = roomsCount > 1 ? `rooms=${roomsCount}` : '';
      const qs = [q, g, r].filter(Boolean).join('&');
      routerNavigate(qs ? `/search?${qs}` : '/search');
    }
  };

  return (
    <form className="sb" onSubmit={handleFormSearch} style={{ position: 'relative' }}>
      {/* 1. Champ Destination avec menu déroulant interactif (sans badge AI) */}
      <div
        ref={destinationContainerRef}
        className="sb-destination-wrap min-w-0 flex-1"
        style={{
          position: 'relative',
          flex: 1.65,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          overflow: 'visible',
        }}
      >
        <label
          htmlFor="q"
          className="min-w-0 flex-1 w-full"
          style={{
            flex: 1,
            minWidth: 0,
            width: '100%',
            cursor: 'text',
            overflow: 'visible',
          }}
          onClick={() => setIsDestinationOpen(true)}
        >
          Destination
          <input
            id="q"
            className="w-full min-w-0"
            value={destinationQuery}
            onFocus={() => setIsDestinationOpen(true)}
            onChange={(e) => {
              if (setDestinationQuery) setDestinationQuery(e.target.value);
              setIsDestinationOpen(true);
            }}
            placeholder="Rechercher une destination"
            autoComplete="off"
          />
        </label>

        {isDestinationOpen && (
          <div
            className="destination-popover"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: 'calc(100% + 14px)',
              left: '0',
              width: '360px',
              maxHeight: '430px',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: '20px',
              boxShadow: '0 16px 48px rgba(15, 23, 42, 0.16), 0 2px 10px rgba(0,0,0,0.06)',
              border: '1px solid #e2e8f0',
              padding: '12px 10px',
              zIndex: 1050,
              animation: 'fadeIn 0.18s ease-out',
              fontFamily: 'inherit',
            }}
          >
            <div
              style={{
                padding: '6px 14px 10px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                fontFamily: 'inherit',
              }}
            >
              Destinations recommandées
            </div>

            {(() => {
              const q = (destinationQuery || '').trim().toLowerCase();
              const filtered = POPULAR_DESTINATIONS.filter((dest) => {
                if (!q) return true;
                return (
                  dest.name.toLowerCase().includes(q) ||
                  (dest.city && dest.city.toLowerCase().includes(q)) ||
                  (dest.subtitle && dest.subtitle.toLowerCase().includes(q))
                );
              });

              if (filtered.length === 0 && q) {
                return (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      applyDestinationSelection(destinationQuery);
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    style={{
                      width: '100%',
                      border: 'none',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      background: '#eff6ff',
                      color: '#1353ef',
                      fontFamily: 'inherit',
                    }}
                  >
                    <CityIcon type="pin" size={22} />
                    <div>
                      <b style={{ fontSize: '13.5px', color: '#1353ef', display: 'block' }}>
                        Rechercher « {destinationQuery} »
                      </b>
                      <span style={{ display: 'block', fontSize: '12px', color: '#64748b' }}>
                        Explorer les hébergements à {destinationQuery}
                      </span>
                    </div>
                  </button>
                );
              }

              return filtered.map((dest) => {
                const isSelected = destinationQuery.toLowerCase() === dest.name.toLowerCase() ||
                  (dest.city && destinationQuery.toLowerCase() === dest.city.toLowerCase());
                return (
                  <button
                    key={dest.name}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSelectCity(dest);
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    style={{
                      width: '100%',
                      border: 'none',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '9px 12px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      background: isSelected ? '#eff6ff' : 'transparent',
                      fontFamily: 'inherit',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = isSelected ? '#eff6ff' : '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = isSelected ? '#eff6ff' : 'transparent')}
                  >
                    {/* Icône au style vectoriel duotone moderne */}
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        minWidth: '40px',
                        borderRadius: '12px',
                        background: dest.isGeoloc ? '#eff6ff' : '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1.5px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                      }}
                    >
                      <CityIcon type={dest.iconType} size={22} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b
                        style={{
                          fontSize: '14px',
                          color: '#0f172a',
                          display: 'block',
                          fontWeight: 600,
                          fontFamily: 'inherit',
                          lineHeight: 1.3,
                        }}
                      >
                        {dest.name}
                      </b>
                      <span
                        style={{
                          fontSize: '12px',
                          color: '#64748b',
                          display: 'block',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontFamily: 'inherit',
                          marginTop: '1px',
                        }}
                      >
                        {dest.subtitle}
                      </span>
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        )}
      </div>

      {/* 2. Sélecteur de Dates dynamique */}
      <label style={{ position: 'relative' }}>
        Dates
        <DatePicker
          variant="search"
          isRange={true}
          startDate={arrivalDate}
          endDate={departureDate}
          onChangeRange={({ startDate, endDate }) => {
            setArrivalDate(startDate || '');
            setDepartureDate(endDate || '');
          }}
          placeholder="Quand ? (Arrivée – Départ)"
        />
      </label>

      {/* 3. Sélecteur de Voyageurs & Chambres interactif */}
      <label
        style={{ position: 'relative', cursor: 'pointer' }}
        ref={travelersContainerRef}
        onClick={() => setIsTravelersOpen(!isTravelersOpen)}
      >
        Voyageurs
        <div
          id="qg"
          className={`travelers-trigger ${(adults + childrenCount) > 0 ? 'has-value' : ''}`}
          style={{
            fontSize: '15px',
            color: (adults + childrenCount) > 0 ? 'var(--t)' : 'var(--m)',
            fontWeight: (adults + childrenCount) > 0 ? 600 : 400,
            marginTop: '2px',
            fontFamily: "'Figtree', sans-serif",
          }}
        >
          {adults + childrenCount > 0
            ? `${adults + childrenCount} voyageur${adults + childrenCount > 1 ? 's' : ''}${roomsCount > 1 ? ` · ${roomsCount} ch.` : ''}`
            : 'Ajouter des voyageurs'}
        </div>

        {isTravelersOpen && (
          <div
            className="travelers-popover"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: 'calc(100% + 14px)',
              right: '0',
              width: '330px',
              background: '#ffffff',
              borderRadius: '20px',
              boxShadow: '0 16px 48px rgba(15, 23, 42, 0.16), 0 2px 10px rgba(0,0,0,0.06)',
              border: '1px solid #e2e8f0',
              padding: '18px 20px',
              zIndex: 1050,
              fontFamily: "'Figtree', sans-serif",
            }}
          >
            {/* Adultes */}
            <div className="travelers-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
              <div className="travelers-info">
                <b style={{ fontSize: '14.5px', color: '#0f172a', display: 'block' }}>Adultes</b>
                <span style={{ fontSize: '12px', color: '#64748b' }}>13 ans et plus</span>
              </div>
              <div className="stepper-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={adults <= 1}
                  onClick={() => updateGuests(adults - 1, childrenCount, roomsCount)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Diminuer adultes"
                >
                  –
                </button>
                <span className="stepper-count" style={{ minWidth: '20px', textAlign: 'center', fontWeight: 600 }}>{adults}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={adults >= 16}
                  onClick={() => updateGuests(adults + 1, childrenCount, roomsCount)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Augmenter adultes"
                >
                  +
                </button>
              </div>
            </div>

            {/* Enfants */}
            <div className="travelers-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
              <div className="travelers-info">
                <b style={{ fontSize: '14.5px', color: '#0f172a', display: 'block' }}>Enfants</b>
                <span style={{ fontSize: '12px', color: '#64748b' }}>2 à 12 ans</span>
              </div>
              <div className="stepper-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={childrenCount <= 0}
                  onClick={() => updateGuests(adults, childrenCount - 1, roomsCount)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Diminuer enfants"
                >
                  –
                </button>
                <span className="stepper-count" style={{ minWidth: '20px', textAlign: 'center', fontWeight: 600 }}>{childrenCount}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={childrenCount >= 10}
                  onClick={() => updateGuests(adults, childrenCount + 1, roomsCount)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Augmenter enfants"
                >
                  +
                </button>
              </div>
            </div>

            {/* Chambres */}
            <div className="travelers-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
              <div className="travelers-info">
                <b style={{ fontSize: '14.5px', color: '#0f172a', display: 'block' }}>Chambres</b>
                <span style={{ fontSize: '12px', color: '#64748b' }}>Nombre souhaité</span>
              </div>
              <div className="stepper-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={roomsCount <= 1}
                  onClick={() => updateGuests(adults, childrenCount, roomsCount - 1)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Diminuer chambres"
                >
                  –
                </button>
                <span className="stepper-count" style={{ minWidth: '20px', textAlign: 'center', fontWeight: 600 }}>{roomsCount}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={roomsCount >= 10}
                  onClick={() => updateGuests(adults, childrenCount, roomsCount + 1)}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: '16px' }}
                  aria-label="Augmenter chambres"
                >
                  +
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="travelers-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: '13px', color: '#64748b', fontFamily: "'Figtree', sans-serif" }}>
                Total : <b style={{ color: '#0f172a' }}>{adults + childrenCount} voy. · {roomsCount} ch.</b>
              </span>
              <button
                type="button"
                className="travelers-done-btn"
                onClick={() => setIsTravelersOpen(false)}
                style={{
                  background: '#1353ef',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '7px 18px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  fontFamily: "'Figtree', sans-serif",
                }}
              >
                Appliquer
              </button>
            </div>
          </div>
        )}
      </label>

      <button className="go" aria-label="Rechercher" type="submit" style={{ background: '#1353ef' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
      </button>
    </form>
  );
};

export default PropertySearchBar;
