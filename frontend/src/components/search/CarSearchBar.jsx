import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DatePicker } from '../DatePicker';
import { useToast } from '../../store';

export const CAR_AGENCIES = [
  'Toutes les agences',
  'Aéroport Marrakech Menara (RAK)',
  'Aéroport Casablanca Mohammed V (CMN)',
  'Aéroport Tanger Ibn Battouta (TNG)',
  'Aéroport Agadir Al Massira (AGA)',
  'Centre-ville Rabat Agdal',
];

export const CAR_VEHICLE_TYPES = [
  'Tous les types',
  'SUV & 4x4',
  'Berline',
  'Luxe & Premium',
  'Avec chauffeur',
  'Électrique',
  'Familial',
  'Économique',
];

export const CarSearchBar = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [carAgency, setCarAgency] = useState(() => searchParams.get('agency') || 'Toutes les agences');
  const [carStartDate, setCarStartDate] = useState(() => searchParams.get('start') || '2026-11-13');
  const [carEndDate, setCarEndDate] = useState(() => searchParams.get('end') || '2026-11-18');
  const [carType, setCarType] = useState(() => searchParams.get('type') || 'Tous les types');

  const [isAgencyOpen, setIsAgencyOpen] = useState(false);
  const [isCarTypeOpen, setIsCarTypeOpen] = useState(false);

  const agencyContainerRef = useRef(null);
  const carTypeContainerRef = useRef(null);

  useEffect(() => {
    const urlAgency = searchParams.get('agency') || 'Toutes les agences';
    const urlStart = searchParams.get('start') || '2026-11-13';
    const urlEnd = searchParams.get('end') || '2026-11-18';
    const urlType = searchParams.get('type') || 'Tous les types';

    if (urlAgency !== carAgency) setCarAgency(urlAgency);
    if (urlStart !== carStartDate) setCarStartDate(urlStart);
    if (urlEnd !== carEndDate) setCarEndDate(urlEnd);
    if (urlType !== carType) setCarType(urlType);
  }, [searchParams]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (agencyContainerRef.current && !agencyContainerRef.current.contains(event.target)) {
        setIsAgencyOpen(false);
      }
      if (carTypeContainerRef.current && !carTypeContainerRef.current.contains(event.target)) {
        setIsCarTypeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const updateCarSearch = (updates) => {
    const nextParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'Toutes les agences' || val === 'Tous les types') {
        nextParams.delete(key);
      } else {
        nextParams.set(key, val);
      }
    });
    setSearchParams(nextParams, { replace: true });
  };

  const handleCarFormSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    updateCarSearch({
      agency: carAgency,
      start: carStartDate,
      end: carEndDate,
      type: carType,
    });
    const carsSection = document.getElementById('cars') || document.getElementById('cf');
    if (carsSection) {
      carsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('Recherche de véhicules mise à jour');
  };

  return (
    <form className="sb" onSubmit={handleCarFormSearch}>
      <label style={{ position: 'relative' }} ref={agencyContainerRef}>
        Lieu / Agence
        <input
          id="car-agency-input"
          value={carAgency === 'Toutes les agences' ? '' : carAgency}
          onChange={(e) => {
            const val = e.target.value;
            setCarAgency(val);
            updateCarSearch({ agency: val });
            if (!isAgencyOpen) setIsAgencyOpen(true);
          }}
          onFocus={() => setIsAgencyOpen(true)}
          placeholder="Toutes les agences"
          autoComplete="off"
        />

        {isAgencyOpen && (
          <div
            className="travelers-popover"
            style={{ width: '320px', left: 0, right: 'auto', padding: '12px 0' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '4px 18px 8px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--m)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Agences & Aéroports au Maroc
            </div>
            {CAR_AGENCIES.filter((agency) => {
              if (!carAgency || carAgency === 'Toutes les agences') return true;
              return agency.toLowerCase().includes(carAgency.toLowerCase());
            }).map((agency) => {
              const isSelected =
                carAgency === agency ||
                (!carAgency && agency === 'Toutes les agences') ||
                (carAgency === 'Toutes les agences' && agency === 'Toutes les agences');
              return (
                <button
                  key={agency}
                  type="button"
                  onClick={() => {
                    const val = agency === 'Toutes les agences' ? '' : agency;
                    setCarAgency(val);
                    updateCarSearch({ agency: val });
                    setIsAgencyOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '11px 18px',
                    textAlign: 'left',
                    background: isSelected ? 'var(--g)' : 'transparent',
                    border: 0,
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? 'var(--r)' : 'var(--t)',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--g)')}
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = isSelected ? 'var(--g)' : 'transparent')
                  }
                >
                  <span>{agency}</span>
                  {isSelected && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </label>

      <label style={{ position: 'relative' }}>
        Dates
        <DatePicker
          variant="search"
          isRange={true}
          startDate={carStartDate}
          endDate={carEndDate}
          onChangeRange={({ startDate, endDate }) => {
            if (startDate) setCarStartDate(startDate);
            if (endDate) setCarEndDate(endDate);
            updateCarSearch({
              start: startDate || carStartDate,
              end: endDate || carEndDate,
            });
          }}
          placeholder="Quand ? (De ... À ...)"
        />
      </label>

      <label style={{ position: 'relative' }} ref={carTypeContainerRef}>
        Type de véhicule
        <input
          id="car-type-input"
          value={carType === 'Tous les types' ? '' : carType}
          onChange={(e) => {
            const val = e.target.value;
            setCarType(val);
            updateCarSearch({ type: val });
            if (!isCarTypeOpen) setIsCarTypeOpen(true);
          }}
          onFocus={() => setIsCarTypeOpen(true)}
          placeholder="Tous les types"
          autoComplete="off"
        />

        {isCarTypeOpen && (
          <div
            className="travelers-popover"
            style={{ width: '280px', right: 0, padding: '12px 0' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '4px 18px 8px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--m)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Catégories de véhicules
            </div>
            {CAR_VEHICLE_TYPES.filter((type) => {
              if (!carType || carType === 'Tous les types') return true;
              return type.toLowerCase().includes(carType.toLowerCase());
            }).map((type) => {
              const isSelected =
                carType === type ||
                (!carType && type === 'Tous les types') ||
                (carType === 'Tous les types' && type === 'Tous les types');
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    const val = type === 'Tous les types' ? '' : type;
                    setCarType(val);
                    updateCarSearch({ type: val });
                    setIsCarTypeOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '11px 18px',
                    textAlign: 'left',
                    background: isSelected ? 'var(--g)' : 'transparent',
                    border: 0,
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? 'var(--r)' : 'var(--t)',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--g)')}
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = isSelected ? 'var(--g)' : 'transparent')
                  }
                >
                  <span>{type}</span>
                  {isSelected && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </label>

      <button className="go" aria-label="Rechercher des véhicules" type="submit">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
      </button>
    </form>
  );
};
