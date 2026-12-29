import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { propertiesApi } from '../services';
import { AMENITIES, CITY_COORDS, fmt } from '../data/constants';
import { matchesLocationQuery, normalizeLocationText } from '../utils/locationNormalizer';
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

  // Données depuis MySQL + métadonnées carte calculées côté backend
  const [propertiesList, setPropertiesList] = useState([]);
  const [mapMeta, setMapMeta] = useState({ center: null, map_bounds: null });
  const [loading, setLoading] = useState(false);
  const [propertyType, setPropertyType] = useState(activeInitialType);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(50000);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('0'); // 0: pertinence, 1: prix, 2: notes
  const [mapOpen, setMapOpen] = useState(urlMap);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [hoveredPropertyId, setHoveredPropertyId] = useState(null);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);

  useEffect(() => {
    if (!mapExpanded) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMapExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapExpanded]);

  // Split-View automatique dès qu'une ville est sélectionnée (ex: Marrakech) ou que la carte est demandée
  const isCitySelected = Boolean(
    selectedCities.length > 0 ||
    (activeDestination && activeDestination.trim() !== '' && activeDestination.toLowerCase() !== 'autour de moi')
  );
  const isSplitView = isCitySelected || mapOpen;

  const activeFilterCount =
    (propertyType !== 'Tout' ? 1 : 0) +
    (minPrice > 0 || maxPrice < 50000 ? 1 : 0) +
    selectedCities.length +
    selectedAmenities.length +
    (minRating > 0 ? 1 : 0);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const loadProperties = () => {
      const apiParams = {};
      if (activeDestination && activeDestination.trim() !== '' && activeDestination.trim().toLowerCase() !== 'autour de moi') {
        apiParams.q = activeDestination.trim();
      }
      propertiesApi.searchWithMap(apiParams)
        .then((res) => {
          if (!active) return;
          const list = Array.isArray(res) ? res : (Array.isArray(res?.properties) ? res.properties : []);
          setPropertiesList(list);
          if (!Array.isArray(res) && (res?.center || res?.map_bounds)) {
            setMapMeta({ center: res.center || null, map_bounds: res.map_bounds || null });
          } else {
            setMapMeta({ center: null, map_bounds: null });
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
  }, [activeDestination]);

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
    setMinPrice(0);
    setMaxPrice(50000);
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

  const cityCounts = useMemo(() => {
    const counts = {};
    propertiesList.forEach((p) => {
      if (p.city) {
        counts[p.city] = (counts[p.city] || 0) + 1;
      }
    });
    return counts;
  }, [propertiesList]);

  const availableCities = useMemo(() => {
    const defaultCities = ['Marrakech', 'Casablanca', 'Fès', 'Agadir', 'Essaouira', 'Chefchaouen', 'Tanger'];
    const dbCities = propertiesList.map((p) => p.city).filter(Boolean);
    return Array.from(new Set([...defaultCities, ...dbCities]));
  }, [propertiesList]);

  const activeSelectedCityName = useMemo(() => {
    if (selectedCities.length > 0) return selectedCities[0];
    if (activeDestination && activeDestination.trim() !== '') {
      const q = activeDestination.toLowerCase().trim();
      if (q === 'autour de moi') return '';
      const exact = availableCities.find((c) => c.toLowerCase() === q);
      if (exact) return exact;
      const partial = availableCities.find((c) => q.includes(c.toLowerCase()) || c.toLowerCase().includes(q));
      if (partial) return partial;
    }
    return '';
  }, [selectedCities, activeDestination, availableCities]);

  const filteredProperties = useMemo(() => {
    let list = propertiesList.filter((item) => {
      // Type
      if (propertyType !== 'Tout' && item.type !== propertyType) return false;
      // Price (supporte les montants premium jusqu'à 50 000 MAD sans tronquer les annonces modifiées)
      const itemPrice = Number(item.price ?? item.price_per_night ?? 0);
      if (itemPrice < minPrice || (maxPrice > 0 && itemPrice > maxPrice)) return false;
      // Cities
      if (
        selectedCities.length > 0 &&
        !selectedCities.some((c) => matchesLocationQuery(item, c))
      ) {
        return false;
      }
      // Amenities
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((a) => item.amenities && item.amenities.includes(a))
      ) {
        return false;
      }
      // Rating
      if (item.rating < minRating) return false;
      // Guests
      if (activeGuests > 0 && item.guests < activeGuests) return false;
      // Destination Search query (normalise Tanger / Tanja Balia, accents, quartiers)
      if (activeDestination) {
        const q = normalizeLocationText(activeDestination);
        if (q && q !== 'autour de moi') {
          if (!matchesLocationQuery(item, activeDestination)) return false;
        }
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
    availableCities,
  ]);

  return (
    <section className="pg on" style={{ padding: '0 24px 48px' }}>
      {/* Top Controls Bar */}
      <div
        className="search-controls-bar"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '16px 0',
          borderBottom: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <div>
          <span style={{ fontSize: '15px', color: '#64748b' }}>
            <b style={{ color: '#0f172a', fontSize: '17px' }}>
              {filteredProperties.length} hébergement{filteredProperties.length > 1 ? 's' : ''}
            </b>{' '}
            {activeSelectedCityName ? `à ${activeSelectedCityName}` : 'au Maroc'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Bouton Filtres discret et ergonomique */}
          <button
            type="button"
            className="filter-toggle-btn"
            onClick={() => setFiltersModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 16px',
              borderRadius: '9999px',
              border: activeFilterCount > 0 ? '1.5px solid #1353ef' : '1px solid #cbd5e1',
              background: activeFilterCount > 0 ? '#eff6ff' : '#ffffff',
              color: activeFilterCount > 0 ? '#1353ef' : '#0f172a',
              fontWeight: 600,
              fontSize: '13.5px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            <Icon name="gear" style={{ width: '16px', height: '16px' }} />
            <span>Filtres</span>
            {activeFilterCount > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#1353ef',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  lineHeight: 1,
                }}
              >
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sélecteur de Tri */}
          <select
            className="in"
            style={{
              width: 'auto',
              padding: '8px 14px',
              borderRadius: '9999px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="0">Pertinence</option>
            <option value="1">Prix croissant</option>
            <option value="2">Mieux notés</option>
          </select>

          {/* Bouton Toggle Carte */}
          <button
            className="bt d"
            style={{
              borderRadius: '9999px',
              padding: '8px 16px',
              fontSize: '13px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onClick={() => {
              if (isSplitView) {
                setMapExpanded((prev) => !prev);
              } else {
                setMapOpen(true);
              }
            }}
          >
            <Icon name={isSplitView ? (mapExpanded ? 'list' : 'map') : 'map'} />{' '}
            {isSplitView ? (mapExpanded ? 'Vue partagée' : 'Agrandir la carte') : 'Carte'}
          </button>
        </div>
      </div>

      {/* Badges des filtres actifs */}
      {(selectedCities.length > 0 || selectedAmenities.length > 0 || propertyType !== 'Tout' || minRating > 0 || minPrice > 0 || maxPrice < 50000) && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          {selectedCities.map((city) => (
            <span
              key={city}
              className="pill"
              onClick={() => toggleCity(city)}
              style={{ cursor: 'pointer', background: '#f1f5f9', borderRadius: '9999px', padding: '4px 12px', fontSize: '12px' }}
            >
              {city} ✕
            </span>
          ))}
          {propertyType !== 'Tout' && (
            <span
              className="pill"
              onClick={() => setPropertyType('Tout')}
              style={{ cursor: 'pointer', background: '#f1f5f9', borderRadius: '9999px', padding: '4px 12px', fontSize: '12px' }}
            >
              {propertyType} ✕
            </span>
          )}
          {selectedAmenities.map((am) => (
            <span
              key={am}
              className="pill"
              onClick={() => toggleAmenity(am)}
              style={{ cursor: 'pointer', background: '#f1f5f9', borderRadius: '9999px', padding: '4px 12px', fontSize: '12px' }}
            >
              {am} ✕
            </span>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#e11d48',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Tout effacer
          </button>
        </div>
      )}

      {/* Main Content Layout : Split-View ou Pleine Largeur */}
      {isSplitView ? (
        <div
          className="search-split-layout"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.45fr) minmax(360px, 1fr)',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* Gauche : Rangées nettes de 3 logements par ligne */}
          <div
            className="search-split-results-col"
            style={{
              maxHeight: 'calc(100vh - 170px)',
              overflowY: 'auto',
              paddingRight: '8px',
            }}
          >
            {filteredProperties.length > 0 ? (
              <div
                className="properties-3col-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '16px',
                }}
              >
                {filteredProperties.map((prop) => (
                  <div
                    key={`split-${prop.id}`}
                    onMouseEnter={() => setHoveredPropertyId(prop.id)}
                    onMouseLeave={() => setHoveredPropertyId((prev) => (prev === prop.id ? null : prev))}
                    style={{
                      borderRadius: '20px',
                      transition: 'box-shadow 0.15s ease',
                      boxShadow: hoveredPropertyId === prop.id ? '0 0 0 2px #1353ef' : 'none',
                    }}
                  >
                    <PropertyCard
                      property={prop}
                      onClick={() => handlePropertyClick(prop)}
                      onOpenLightbox={onOpenLightbox}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                <p style={{ fontSize: '16px', fontWeight: 600 }}>Aucun logement ne correspond à cette recherche.</p>
                <button className="bt o" style={{ marginTop: '12px' }} onClick={resetFilters}>
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>

          {/* Droite : Carte OpenStreetMap interactive centrée sur la ville */}
          <div
            className="search-split-map-col"
            style={
              mapExpanded
                ? {
                    position: 'fixed',
                    top: '176px',
                    left: '16px',
                    right: '16px',
                    bottom: '16px',
                    zIndex: 950,
                    borderRadius: '18px',
                    overflow: 'hidden',
                    boxShadow: '0 20px 50px rgba(15, 23, 42, 0.28)',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                  }
                : {
                    position: 'sticky',
                    top: '90px',
                    height: 'calc(100vh - 170px)',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
                    border: '1px solid #e2e8f0',
                  }
            }
          >
            <PropertyMap
              properties={filteredProperties}
              destinationQuery={activeDestination}
              selectedCity={activeSelectedCityName}
              backendCenter={mapMeta.center}
              backendBounds={mapMeta.map_bounds}
              highlightedPropertyId={hoveredPropertyId}
              onSelectProperty={handlePropertyClick}
              isExpanded={mapExpanded}
              onToggleExpand={() => setMapExpanded((prev) => !prev)}
              style={{ height: '100%', width: '100%' }}
            />
          </div>
        </div>
      ) : (
        /* Vue sans carte : Grille de logements par rangées de 3 */
        <div
          className="properties-3col-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '24px',
          }}
        >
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
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
              <p style={{ fontSize: '16px', fontWeight: 600 }}>Aucun logement ne correspond. Élargissez vos critères.</p>
              <button className="bt o" style={{ marginTop: '12px' }} onClick={resetFilters}>
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>
      )}

      {/* Boîte de dialogue Modale des Filtres (Discrète & Ergonomique) */}
      {filtersModalOpen && (
        <div
          className="filter-modal-backdrop"
          onClick={() => setFiltersModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '16px',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            className="filter-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
              border: '1px solid #e2e8f0',
              padding: '24px',
              fontFamily: 'Figtree, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#0f172a' }}>Filtres de recherche</h3>
              <button
                type="button"
                onClick={() => setFiltersModalOpen(false)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#64748b',
                }}
              >
                ✕
              </button>
            </div>

            {/* Type de bien */}
            <div style={{ padding: '18px 0', borderBottom: '1px solid #f1f5f9' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px' }}>Type de bien</h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['Tout', 'Villa', 'Riad', 'Studio', 'Appartement'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`chip ${propertyType === t ? 'on' : ''}`}
                    onClick={() => setPropertyType(t)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '9999px',
                      border: propertyType === t ? '1.5px solid #1353ef' : '1px solid #e2e8f0',
                      background: propertyType === t ? '#eff6ff' : '#ffffff',
                      color: propertyType === t ? '#1353ef' : '#0f172a',
                      fontWeight: propertyType === t ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Prix par nuit */}
            <div style={{ padding: '18px 0', borderBottom: '1px solid #f1f5f9' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px' }}>Prix par nuit (MAD)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: '4px' }}>Prix minimum</label>
                  <input
                    type="number"
                    className="in"
                    value={minPrice}
                    onChange={(e) => setMinPrice(+e.target.value)}
                    placeholder="Min"
                    style={{ width: '100%', borderRadius: '10px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: '4px' }}>Prix maximum</label>
                  <input
                    type="number"
                    className="in"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(+e.target.value)}
                    placeholder="Max"
                    style={{ width: '100%', borderRadius: '10px' }}
                  />
                </div>
              </div>
            </div>

            {/* Villes (masqué si une destination est déjà sélectionnée) */}
            {(!activeDestination || activeDestination.trim() === '' || activeDestination.trim().toLowerCase() === 'autour de moi') && (
            <div style={{ padding: '18px 0', borderBottom: '1px solid #f1f5f9' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Icon name="city-nav" style={{ width: '16px', height: '16px', color: '#1353ef' }} />
                <span>Villes</span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                {availableCities.map((city) => (
                  <label
                    key={city}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '13.5px',
                      cursor: 'pointer',
                      color: '#0f172a',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedCities.includes(city)}
                      onChange={() => toggleCity(city)}
                      style={{ accentColor: '#1353ef', width: '16px', height: '16px' }}
                    />
                    <span>{city}</span>
                    <small style={{ color: '#94a3b8' }}>({cityCounts[city] || 0})</small>
                  </label>
                ))}
              </div>
            </div>
            )}

            {/* Équipements */}
            <div style={{ padding: '18px 0', borderBottom: '1px solid #f1f5f9' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px' }}>Équipements</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                {AMENITIES.map((amenity) => (
                  <label
                    key={amenity}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '13.5px',
                      cursor: 'pointer',
                      color: '#0f172a',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAmenities.includes(amenity)}
                      onChange={() => toggleAmenity(amenity)}
                      style={{ accentColor: '#1353ef', width: '16px', height: '16px' }}
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Note Minimum */}
            <div style={{ padding: '18px 0' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px' }}>Note minimum</h4>
              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { val: 0, label: 'Tout' },
                  { val: 4, label: '4,0+' },
                  { val: 4.5, label: '4,5+' },
                  { val: 4.8, label: '4,8+' },
                ].map((r) => (
                  <button
                    key={r.val}
                    type="button"
                    onClick={() => setMinRating(r.val)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '9999px',
                      border: minRating === r.val ? '1.5px solid #1353ef' : '1px solid #e2e8f0',
                      background: minRating === r.val ? '#eff6ff' : '#ffffff',
                      color: minRating === r.val ? '#1353ef' : '#0f172a',
                      fontWeight: minRating === r.val ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
              <button
                type="button"
                onClick={resetFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Réinitialiser tout
              </button>

              <button
                type="button"
                className="bt"
                onClick={() => setFiltersModalOpen(false)}
                style={{
                  background: '#1353ef',
                  color: '#ffffff',
                  padding: '10px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '14px',
                }}
              >
                Afficher les résultats ({filteredProperties.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
export default SearchPage;
