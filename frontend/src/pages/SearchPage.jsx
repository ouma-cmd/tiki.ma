import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { propertiesApi } from '../services';
import { AMENITIES, CITY_COORDS, CITY_LISTINGS_COUNT, fmt } from '../data/constants';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { Icon } from '../components/Icons';

export const SearchPage = ({
  initialType = 'Tout',
  destinationQuery = '',
  guestsQuery = 0,
  onSelectProperty,
  onOpenLightbox,
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlType = searchParams.get('type');
  const urlDestination = searchParams.get('q');
  const urlGuests = searchParams.get('guests');
  const urlMap = searchParams.get('map') === '1' || searchParams.get('map') === 'true';

  const activeInitialType = urlType || initialType;
  const activeDestination = urlDestination !== null ? urlDestination : destinationQuery;
  const activeGuests = urlGuests !== null ? parseInt(urlGuests, 10) : guestsQuery;

  // Initialisé depuis la couche Service MySQL (sans mockdata)
  const [propertiesList, setPropertiesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [propertyType, setPropertyType] = useState(activeInitialType);
  const [minPrice, setMinPrice] = useState(200);
  const [maxPrice, setMaxPrice] = useState(5000);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('0'); // 0: pertinence, 1: prix, 2: notes
  const [mapOpen, setMapOpen] = useState(urlMap);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (propertyType !== 'Tout' ? 1 : 0) +
    (minPrice > 200 || maxPrice < 5000 ? 1 : 0) +
    selectedCities.length +
    selectedAmenities.length +
    (minRating > 0 ? 1 : 0);

  // Chargement 100% via Axios API Client (depuis la base MySQL)
  useEffect(() => {
    let active = true;
    setLoading(true);

    const loadProperties = () => {
      propertiesApi.getAll()
        .then((data) => {
          if (active && Array.isArray(data)) {
            setPropertiesList(data);
          }
        })
        .catch((err) => console.error('[Axios SearchPage error]', err))
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadProperties();

    const handlePropertiesUpdated = (event) => {
      if (!active) return;
      if (event?.detail?.action === 'create' && event?.detail?.property) {
        setPropertiesList((prev) => {
          const exists = prev.some((p) => String(p.id) === String(event.detail.property.id));
          return exists ? prev : [event.detail.property, ...prev];
        });
      }
      propertiesApi.getAll().then((data) => {
        if (active && Array.isArray(data)) {
          setPropertiesList(data);
        }
      });
    };

    window.addEventListener('tiki:properties-updated', handlePropertiesUpdated);
    window.addEventListener('storage', loadProperties);
    window.addEventListener('focus', loadProperties);

    return () => {
      active = false;
      window.removeEventListener('tiki:properties-updated', handlePropertiesUpdated);
      window.removeEventListener('storage', loadProperties);
      window.removeEventListener('focus', loadProperties);
    };
  }, []);

  useEffect(() => {
    if (urlType) {
      setPropertyType(urlType);
    }
  }, [urlType]);

  const handlePropertyClick = (prop) => {
    if (onSelectProperty) {
      onSelectProperty(prop);
    } else {
      navigate(`/property/${prop.id}`);
    }
  };

  const resetFilters = () => {
    setPropertyType('Tout');
    setMinPrice(200);
    setMaxPrice(5000);
    setSelectedCities([]);
    setSelectedAmenities([]);
    setMinRating(0);
    setSortBy('0');
  };

  const toggleCity = (city) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const filteredProperties = useMemo(() => {
    let list = propertiesList.filter((item) => {
      // Type
      if (propertyType !== 'Tout' && item.type !== propertyType) return false;
      // Price
      if (item.price < minPrice || item.price > maxPrice) return false;
      // Cities
      if (selectedCities.length > 0 && !selectedCities.includes(item.city)) return false;
      // Amenities
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((a) => item.amenities.includes(a))
      ) {
        return false;
      }
      // Rating
      if (item.rating < minRating) return false;
      // Guests
      if (activeGuests > 0 && item.guests < activeGuests) return false;
      // Destination Search query
      if (activeDestination) {
        const q = activeDestination.toLowerCase();
        const text = `${item.city} ${item.name} ${item.type}`.toLowerCase();
        if (!text.includes(q)) return false;
      }

      return true;
    });

    // Sorting
    if (sortBy === '1') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === '2') {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [
    propertiesList,
    propertyType,
    minPrice,
    maxPrice,
    selectedCities,
    selectedAmenities,
    minRating,
    activeGuests,
    activeDestination,
    sortBy,
  ]);

  return (
    <section className="pg on">
      <div className="lay">
        {/* Sidebar Filters */}
        <aside className={`fl ${mobileFiltersOpen ? 'fl-open' : ''}`}>
          <div className="bar">
            <b style={{ fontSize: '18px' }}>Filtres</b>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button className="pill" onClick={resetFilters}>
                Réinitialiser
              </button>
              <button
                type="button"
                className="fl-close-btn"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Fermer les filtres"
                title="Fermer"
              >
                ✕
              </button>
            </div>
          </div>

          <section>
            <h4>Type de bien</h4>
            <div className="two">
              {['Tout', 'Riad', 'Villa', 'Appartement'].map((t) => (
                <button
                  key={t}
                  className={`chip ${propertyType === t ? 'on' : ''}`}
                  onClick={() => setPropertyType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h4>Prix par nuit (MAD)</h4>
            <div className="two">
              <input
                className="in"
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(+e.target.value)}
                placeholder="Min"
              />
              <input
                className="in"
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(+e.target.value)}
                placeholder="Max"
              />
            </div>
          </section>

          <section>
            <h4>Ville</h4>
            <div>
              {Object.keys(CITY_LISTINGS_COUNT).map((city) => (
                <label key={city} className="ck">
                  <input
                    type="checkbox"
                    checked={selectedCities.includes(city)}
                    onChange={() => toggleCity(city)}
                  />
                  {city}
                  <small>{CITY_LISTINGS_COUNT[city]}</small>
                </label>
              ))}
            </div>
          </section>

          <section>
            <h4>Équipements</h4>
            <div>
              {AMENITIES.map((amenity) => (
                <label key={amenity} className="ck">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                  />
                  {amenity}
                </label>
              ))}
            </div>
          </section>

          <section style={{ border: 0 }}>
            <h4>Note minimum</h4>
            <div className="two">
              {[
                { val: 0, label: 'Tout' },
                { val: 4, label: '4,0+' },
                { val: 4.5, label: '4,5+' },
                { val: 4.8, label: '4,8+' },
              ].map((r) => (
                <button
                  key={r.val}
                  className={`chip ${minRating === r.val ? 'on' : ''}`}
                  onClick={() => setMinRating(r.val)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </section>
        </aside>

        {/* Results Area */}
        <div>
          <div className="bar">
            <span>
              <b>
                {filteredProperties.length} logement
                {filteredProperties.length > 1 ? 's' : ''}
              </b>{' '}
              correspondent
            </span>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`bt o fl-toggle-btn ${mobileFiltersOpen ? 'on' : ''}`}
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                title="Filtrer"
              >
                <Icon name="sliders" />
                <span>{mobileFiltersOpen ? 'Masquer filtres' : 'Filtres'}</span>
                {activeFilterCount > 0 && <span className="fl-badge">{activeFilterCount}</span>}
              </button>

              <select
                className="in"
                style={{ width: 'auto' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="0">Pertinence</option>
                <option value="1">Prix croissant</option>
                <option value="2">Mieux notés</option>
              </select>

              <button
                className="bt d"
                onClick={() => setMapOpen(!mapOpen)}
              >
                <Icon name={mapOpen ? 'list' : 'map'} /> {mapOpen ? 'Liste' : 'Carte'}
              </button>
            </div>
          </div>

          {/* Active filter pills */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {selectedCities.map((city) => (
              <span key={city} className="pill" onClick={() => toggleCity(city)}>
                {city} ✕
              </span>
            ))}
            {selectedAmenities.map((am) => (
              <span key={am} className="pill" onClick={() => toggleAmenity(am)}>
                {am} ✕
              </span>
            ))}
            {propertyType !== 'Tout' && (
              <span className="pill" onClick={() => setPropertyType('Tout')}>
                {propertyType} ✕
              </span>
            )}
          </div>

          {/* Interactive OpenStreetMap (Leaflet) / Grid View */}
          {mapOpen ? (
            <PropertyMap
              properties={filteredProperties}
              destinationQuery={activeDestination}
              selectedCity={selectedCities[0] || ''}
              onSelectProperty={handlePropertyClick}
            />
          ) : (
            <div className="gr">
              {filteredProperties.length > 0 ? (
                filteredProperties.map((prop) => (
                  <PropertyCard
                    key={prop.id}
                    property={prop}
                    onClick={() => handlePropertyClick(prop)}
                    onOpenLightbox={onOpenLightbox}
                  />
                ))
              ) : (
                <p style={{ gridColumn: '1 / -1', padding: '32px 0', color: 'var(--m)' }}>
                  Aucun logement ne correspond. Élargissez vos filtres ou réinitialisez-les.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
