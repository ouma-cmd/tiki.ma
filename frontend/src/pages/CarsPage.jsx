import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { carsApi } from '../services';
import { CarCard } from '../components/CarCard';
import { DatePicker } from '../components/DatePicker';
import { Icon } from '../components/Icons';
import { useToast } from '../store';
import { CAR_AGENCIES } from '../components/search/CarSearchBar';

export const CarsPage = ({ navigate: propNavigate, onSelectCar, onOpenLightbox }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [carsList, setCarsList] = useState(() => carsApi.getInitial?.() || []);
  const [categories, setCategories] = useState(() => [
    'Toutes catégories',
    'Économique',
    'Luxe & Premium',
    'SUV & 4x4',
    'Sport',
    'Électrique',
    'Familial',
    'Avec chauffeur',
  ]);
  const [selectedCategory, setSelectedCategory] = useState('Toutes catégories');
  const [loading, setLoading] = useState(false);

  // Statistiques dynamiques du bandeau véhicules
  const [carStats, setCarStats] = useState({
    available_cars: 12,
    locations_count: 4,
    support_text: '24/7',
    avg_rating: '4,9',
  });
  const [isStatsLoading, setIsStatsLoading] = useState(false);

  // Dedicated Car Reservation Filter State from URL Query Params (synced with Header search bar)
  const selectedAgency = searchParams.get('agency') || 'Toutes les agences';
  const carStartDate = searchParams.get('start') || '2026-11-20';
  const carEndDate = searchParams.get('end') || '2026-11-25';
  const carVehicleType = searchParams.get('type') || 'Tous les types';
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Chargement et synchronisation en direct des véhicules
  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;
    setLoading(true);

    const fetchCars = (signal) => {
      Promise.all([
        carsApi.getAll(null, signal ? { signal } : {}),
        carsApi.getCategories(signal ? { signal } : {}),
      ])
        .then(([carsData, catsData]) => {
          if (isMounted) {
            if (Array.isArray(carsData)) setCarsList(carsData);
            if (Array.isArray(catsData) && catsData.length > 0) {
              setCategories(catsData);
            }
          }
        })
        .catch((err) => {
          if (!signal?.aborted) {
            console.error('[Axios CarsPage error]', err);
          }
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    };

    fetchCars(controller.signal);

    const handleCarsUpdated = (event) => {
      if (!isMounted) return;
      if (event?.detail?.action === 'delete' && event?.detail?.id) {
        setCarsList((prev) => prev.filter((c) => String(c.id) !== String(event.detail.id)));
      }
      carsApi.getAll().then((updatedList) => {
        if (isMounted && Array.isArray(updatedList)) {
          setCarsList(updatedList);
        }
      });
    };

    window.addEventListener('tiki:cars-updated', handleCarsUpdated);
    window.addEventListener('storage', handleCarsUpdated);
    window.addEventListener('focus', handleCarsUpdated);

    return () => {
      isMounted = false;
      controller.abort();
      window.removeEventListener('tiki:cars-updated', handleCarsUpdated);
      window.removeEventListener('storage', handleCarsUpdated);
      window.removeEventListener('focus', handleCarsUpdated);
    };
  }, []);

  // Chargement dynamique des statistiques réelles de la flotte depuis MySQL
  useEffect(() => {
    let isMounted = true;
    setIsStatsLoading(true);

    carsApi.getCarsStats()
      .then((res) => {
        if (!isMounted) return;
        const data = res?.data || res;
        if (data) {
          setCarStats({
            available_cars: data.available_cars ?? data.total_available_cars ?? 12,
            locations_count: data.locations_count ?? 4,
            support_text: data.support_text || '24/7',
            avg_rating: data.avg_rating || data.average_rating || '4,9',
          });
        }
      })
      .catch((err) => {
        console.error('[CarsPage getCarsStats error]', err);
      })
      .finally(() => {
        if (isMounted) setIsStatsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const rentalDays = useMemo(() => {
    if (!carStartDate || !carEndDate) return 5;
    const start = new Date(carStartDate);
    const end = new Date(carEndDate);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [carStartDate, carEndDate]);

  // Déduplication stricte par ID
  const sanitizedCars = useMemo(() => {
    const seen = new Set();
    return carsList.filter((car) => {
      if (!car || !car.id) return false;
      const idKey = String(car.id);
      if (seen.has(idKey)) return false;
      seen.add(idKey);
      return true;
    });
  }, [carsList]);

  // Filtrage stable et sécurisé
  const filteredCars = useMemo(() => {
    return sanitizedCars.filter((car) => {
      const carAgencies = Array.isArray(car.agencies)
        ? car.agencies
        : typeof car.agencies === 'string'
        ? [car.agencies]
        : [];

      const carCategories = Array.isArray(car.categories)
        ? car.categories
        : car.category
        ? [car.category]
        : [];

      // A. Filtre agence / point de retrait
      if (selectedAgency && selectedAgency !== 'Toutes les agences' && selectedAgency.trim() !== '') {
        const query = selectedAgency.toLowerCase().trim();
        const matchesAgency = carAgencies.some((a) => {
          const aLower = String(a).toLowerCase();
          return aLower.includes(query) || query.includes(aLower);
        });
        if (!matchesAgency) return false;
      }

      // B. Filtre par puce de catégorie
      if (selectedCategory && selectedCategory !== 'Toutes catégories') {
        const matchesCategory =
          carCategories.some((c) => String(c).toLowerCase() === selectedCategory.toLowerCase()) ||
          String(car.category || '').toLowerCase() === selectedCategory.toLowerCase() ||
          String(car.specs || '').toLowerCase().includes(selectedCategory.toLowerCase());
        if (!matchesCategory) return false;
      }

      // C. Filtre par type de véhicule
      if (carVehicleType && carVehicleType !== 'Tous les types' && carVehicleType.trim() !== '') {
        const typeQuery = carVehicleType.toLowerCase().trim();
        const matchesType =
          carCategories.some((c) => String(c).toLowerCase().includes(typeQuery)) ||
          String(car.brand || '').toLowerCase().includes(typeQuery) ||
          String(car.model || '').toLowerCase().includes(typeQuery) ||
          String(car.specs || '').toLowerCase().includes(typeQuery);
        if (!matchesType) return false;
      }

      // D. Filtre disponibilité réelle
      if (onlyAvailable) {
        const status = String(car.status || '').toLowerCase();
        const tag = String(car.tag || '').toLowerCase();
        if (status === 'en mission' || status === 'en révision' || tag.includes('indispo') || tag.includes('loué')) {
          return false;
        }
      }

      return true;
    });
  }, [sanitizedCars, selectedAgency, selectedCategory, carVehicleType, onlyAvailable]);

  const handleBook = (car) => {
    const enrichedCar = {
      ...car,
      selectedAgency,
      carStartDate,
      carEndDate,
      rentalDays,
    };
    if (onSelectCar) {
      onSelectCar(enrichedCar);
    } else {
      navigate(`/car/${car.id}`, { state: enrichedCar });
    }
  };

  const handleResetAllFilters = () => {
    setSelectedCategory('Toutes catégories');
    setOnlyAvailable(false);
    setSearchParams({}, { replace: true });
    showToast('Filtres réinitialisés');
  };

  return (
    <section className="pg on" id="p-cars" style={{ padding: '0 24px 48px' }}>
      {/* 1. Catégories de véhicules & Filtres DIRECTEMENT EN HAUT DE PAGE */}
      <div
        id="cf"
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          margin: '16px 0 24px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {categories.map((category) => (
            <button
              key={category}
              className={`chip ${selectedCategory === category ? 'on' : ''}`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
          {(selectedAgency !== 'Toutes les agences' || carVehicleType !== 'Tous les types' || selectedCategory !== 'Toutes catégories' || onlyAvailable) && (
            <button
              className="chip"
              style={{
                background: '#fff1f2',
                color: '#e11d48',
                borderColor: '#fecdd3',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              onClick={handleResetAllFilters}
            >
              ✕ Réinitialiser
            </button>
          )}
        </div>

        <div
          className={`car-dispo-pill ${onlyAvailable ? 'active' : ''}`}
          onClick={() => setOnlyAvailable(!onlyAvailable)}
          title="Afficher uniquement les véhicules immédiatement disponibles"
          style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            style={{ accentColor: 'var(--r)', width: '15px', height: '15px', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>Dispo. réelle</span>
        </div>
      </div>

      {/* 2. Grille des Véhicules DIRECTEMENT SOUS LES FILTRES */}
      <div className="gr" id="cars" style={{ marginBottom: '48px' }}>
        {filteredCars.length > 0 ? (
          filteredCars.map((car) => (
            <CarCard
              key={`car-card-${car.id}`}
              car={car}
              showBookButton={true}
              onClick={() => handleBook(car)}
              onBook={handleBook}
              onOpenLightbox={onOpenLightbox}
            />
          ))
        ) : (
          <div style={{ gridColumn: '1 / -1', padding: '40px 0', textAlign: 'center' }}>
            <p style={{ fontSize: '18px', color: 'var(--m)' }}>
              Aucun véhicule disponible pour ces critères de recherche.
            </p>
            <button
              className="bt o"
              style={{ marginTop: '12px' }}
              onClick={handleResetAllFilters}
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>

      {/* 3. Bandeau des statistiques — Descendu en bas de page */}
      <div className="car-stats-banner" style={{ marginBottom: '24px' }}>
        <div className="car-stat-card">
          <div className="car-stat-icon-wrap">
            <Icon name="car" />
          </div>
          <div className="car-stat-text">
            <b>{isStatsLoading ? '...' : `${carStats.available_cars}+`}</b>
            <span>Véhicules disponibles</span>
          </div>
        </div>

        <div className="car-stat-card">
          <div className="car-stat-icon-wrap">
            <Icon name="plane" />
          </div>
          <div className="car-stat-text">
            <b>{isStatsLoading ? '...' : carStats.locations_count}</b>
            <span>Aéroports & Agences</span>
          </div>
        </div>

        <div className="car-stat-card">
          <div className="car-stat-icon-wrap">
            <Icon name="shield" />
          </div>
          <div className="car-stat-text">
            <b>{carStats.support_text || '24/7'}</b>
            <span>Assistance & Chauffeurs</span>
          </div>
        </div>

        <div className="car-stat-card">
          <div className="car-stat-icon-wrap">
            <Icon name="star" />
          </div>
          <div className="car-stat-text">
            <b>{isStatsLoading ? '...' : `${carStats.avg_rating} / 5`}</b>
            <span>Note moyenne voyageurs</span>
          </div>
        </div>
      </div>

      {/* 4. Hero Banner Marketing ("Votre mobilité premium au Maroc") — Descendu tout en bas de page */}
      <div className="ban" style={{ marginTop: '0' }}>
        <div>
          <h1>Votre mobilité premium au Maroc</h1>
          <p>
            Première plateforme au Maroc à intégrer la location de véhicules premium.
            Chauffeurs disponibles 24h/24, livraison aéroport ou centre-ville incluse dans tout le Royaume.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="bt" onClick={() => navigate('/services')}>
              Voir les services
            </button>
            <button
              className="bt o"
              onClick={() => showToast('Estimation envoyée par email')}
            >
              Estimer le prix
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
