import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CITY_COORDS, fmt } from '../data/constants';
import { normalizeLocationText } from '../utils/locationNormalizer';
import { useAuth, useFavorites } from '../store';
import { openAuthModalForFavorite, openFolderPicker } from '../utils/stayFolders';

const INLAND_CITY_COORDS = {
  Marrakech: { lat: 31.6295, lng: -7.9811, oceanDir: 'none' },
  Casablanca: { lat: 33.5731, lng: -7.5898, oceanDir: 'nw' },
  Fès: { lat: 34.0181, lng: -5.0078, oceanDir: 'none' },
  Agadir: { lat: 30.4278, lng: -9.5981, oceanDir: 'w' },
  Essaouira: { lat: 31.5085, lng: -9.7595, oceanDir: 'w' },
  Chefchaouen: { lat: 35.1688, lng: -5.2636, oceanDir: 'none' },
  Tanger: { lat: 35.7673, lng: -5.8034, oceanDir: 'n' },
  Rabat: { lat: 34.0209, lng: -6.8416, oceanDir: 'nw' },
  Taghazout: { lat: 30.5426, lng: -9.7088, oceanDir: 'w' },
  Ouarzazate: { lat: 30.9189, lng: -6.8934, oceanDir: 'none' },
  Dakhla: { lat: 23.7136, lng: -15.9355, oceanDir: 'w' },
};

const NEIGHBORHOOD_COORDS = [
  { keywords: ['tanja el balia', 'tanja balia', 'tanger balia', 'baliya', 'balia'], coords: [35.7585, -5.7745] },
  { keywords: ['malabata'], coords: [35.7755, -5.7615] },
  { keywords: ['cap spartel', 'spartel'], coords: [35.7892, -5.9218] },
  { keywords: ['kasbah'], city: 'tanger', coords: [35.7878, -5.8126] },
  { keywords: ['gueliz'], coords: [31.6347, -8.0105] },
  { keywords: ['palmeraie'], coords: [31.6765, -7.9592] },
  { keywords: ['hivernage'], coords: [31.6215, -8.0068] },
  { keywords: ['corniche', 'ain diab'], coords: [33.5975, -7.6685] },
];

function resolveNeighborhoodBase(prop) {
  const haystack = normalizeLocationText(
    [prop?.neighborhood, prop?.district, prop?.address, prop?.location, prop?.title, prop?.name]
      .filter(Boolean)
      .join(' ')
  );
  if (!haystack) return null;
  const cityNorm = normalizeLocationText(prop?.city || '');

  for (const entry of NEIGHBORHOOD_COORDS) {
    if (entry.city && cityNorm && !cityNorm.includes(entry.city)) continue;
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return { lat: entry.coords[0], lng: entry.coords[1], oceanDir: 'none' };
    }
  }
  return null;
}

function resolveSafeCoordinates(prop) {
  const rawLat = Number(prop.latitude ?? prop.lat);
  const rawLng = Number(prop.longitude ?? prop.lng);
  const hasValidCoords =
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    rawLat >= 21.0 &&
    rawLat <= 35.9 &&
    rawLng >= -17.1 &&
    rawLng <= -1.0 &&
    !(rawLat === 0 && rawLng === 0);

  if (hasValidCoords) {
    const titleLower = String(prop.name || prop.title || '').toLowerCase();
    if (titleLower.includes('kasbah') && rawLat > 35.7885) {
      return [35.7878, -5.8126];
    }
    if (titleLower.includes('spartel') && rawLat > 35.7905) {
      return [35.7892, -5.9218];
    }
    return [rawLat, rawLng];
  }

  const neighborhoodBase = resolveNeighborhoodBase(prop);
  const cityKey = Object.keys(INLAND_CITY_COORDS).find(
    (c) => c.toLowerCase() === String(prop.city || '').trim().toLowerCase()
  );
  const base = neighborhoodBase || (cityKey ? INLAND_CITY_COORDS[cityKey] : { lat: 31.6295, lng: -7.9811, oceanDir: 'none' });
  const idNum = Number(prop.id) || 1;
  const stepA = ((idNum * 17) % 11) * 0.0005;
  const stepB = (((idNum * 23) % 11) - 5) * 0.0005;

  let latOffset = stepB;
  let lngOffset = stepB;
  if (base.oceanDir === 'n') {
    latOffset = -stepA;
  } else if (base.oceanDir === 'w') {
    lngOffset = stepA;
  } else if (base.oceanDir === 'nw') {
    latOffset = -stepA * 0.7;
    lngOffset = stepA * 0.7;
  }

  return [
    Number((base.lat + latOffset).toFixed(6)),
    Number((base.lng + lngOffset).toFixed(6)),
  ];
}

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapViewUpdater({ center, zoom }) {
  const map = useMap();
  const lat = center?.[0];
  const lng = center?.[1];
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng) && map) {
      map.setView([lat, lng], zoom, { animate: true });
    }
  }, [lat, lng, zoom, map]);
  return null;
}

function MapResizeHandler({ isExpanded, onMapReady }) {
  const map = useMap();
  useEffect(() => {
    if (map && typeof onMapReady === 'function') {
      onMapReady(map);
    }
  }, [map, onMapReady]);

  useEffect(() => {
    if (!map) return;
    map.invalidateSize({ animate: false });
    const t = setTimeout(() => {
      map.invalidateSize({ animate: true });
      window.dispatchEvent(new Event('resize'));
    }, 150);
    return () => clearTimeout(t);
  }, [isExpanded, map]);
  return null;
}

const createPriceIcon = (price, isActive = false) => {
  return L.divIcon({
    className: 'tiki-leaflet-price-pin-wrap',
    html: `<div class="tiki-leaflet-price-pin ${isActive ? 'active' : ''}">${fmt(price)} MAD</div>`,
    iconSize: [88, 32],
    iconAnchor: [44, 16],
    popupAnchor: [0, -20],
  });
};

/**
 * Vignette interactive du marqueur avec carrousel de 2 à 3 photos et bouton Favoris fonctionnel
 */
const MapPropertyCard = ({ prop, onSelectProperty }) => {
  const { user, isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(prop.id);

  // Liste ordonnée de photos valides pour le carrousel
  const photos = useMemo(() => {
    let list = [];
    if (Array.isArray(prop.images) && prop.images.length > 0) {
      list = prop.images;
    } else if (Array.isArray(prop.gallery) && prop.gallery.length > 0) {
      list = prop.gallery;
    } else if (typeof prop.gallery === 'string') {
      list = prop.gallery.split(' ').filter(Boolean);
    }
    if (prop.image && !list.includes(prop.image)) {
      list.unshift(prop.image);
    }
    return list.length > 0
      ? list.slice(0, 5)
      : [prop.image || 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80'];
  }, [prop]);

  const [photoIndex, setPhotoIndex] = useState(0);

  const nextPhoto = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <div className="map-popup-card">
      <div className="map-popup-img-wrap" style={{ position: 'relative', overflow: 'hidden' }}>
        <img
          src={photos[photoIndex]}
          alt={prop.name}
          className="map-popup-img"
          loading="lazy"
          style={{ width: '100%', height: '140px', objectFit: 'cover' }}
        />
        <span className="map-popup-badge" style={{ position: 'absolute', top: '8px', left: '8px', zIndex: 5 }}>
          {prop.neighborhood || prop.quartier ? `${prop.city} · ${prop.neighborhood || prop.quartier}` : prop.city}
        </span>

        {/* Bouton Cœur (Favoris) fonctionnel directement sur la vignette */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const folderItem = {
              itemKey: `prop-${prop.id}`,
              title: prop.name || prop.title,
              city: prop.city,
              image: photos[0] || '',
            };
            if (!isAuthenticated || !user?.id) {
              openAuthModalForFavorite({ payload: prop.id, folderItem });
              return;
            }
            const wasFav = fav;
            toggleFavorite(prop.id, e);
            if (!wasFav) {
              openFolderPicker(folderItem);
            }
          }}
          style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.92)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '15px',
            color: fav ? '#e11d48' : '#475569',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            zIndex: 10,
          }}
          title={fav ? 'Retiré des favoris' : 'Ajouter aux favoris'}
        >
          {fav ? '♥' : '♡'}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openFolderPicker({
              itemKey: `prop-${prop.id}`,
              title: prop.name || prop.title,
              city: prop.city,
            });
          }}
          style={{
            position: 'absolute',
            top: '8px',
            right: '42px',
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.92)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '13px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            zIndex: 10,
          }}
          title="Ajouter à un dossier séjour"
          aria-label="Ajouter à un dossier séjour"
        >
          📁
        </button>

        {/* Flèches de carrousel (2 à 3 photos sans quitter la carte) */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              style={{
                position: 'absolute',
                left: '6px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.88)',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '12px',
                color: '#0f172a',
                boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                zIndex: 10,
              }}
              aria-label="Photo précédente"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              style={{
                position: 'absolute',
                right: '6px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.88)',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '12px',
                color: '#0f172a',
                boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                zIndex: 10,
              }}
              aria-label="Photo suivante"
            >
              ›
            </button>
            {/* Indicateur de position carrousel */}
            <div
              style={{
                position: 'absolute',
                bottom: '6px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '4px',
                zIndex: 10,
              }}
            >
              {photos.map((_, idx) => (
                <span
                  key={idx}
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: idx === photoIndex ? '#ffffff' : 'rgba(255,255,255,0.5)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="map-popup-info" style={{ padding: '10px 12px' }}>
        <div className="map-popup-rating" style={{ fontSize: '12.5px', marginBottom: '4px' }}>
          <span style={{ color: '#f59e0b' }}>★</span> {prop.rating}{' '}
          <span style={{ color: '#888', fontSize: '11px' }}>({prop.reviewsCount || 42})</span>
        </div>

        <h4 className="map-popup-title" title={prop.name} style={{ margin: '0 0 4px', fontSize: '13.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {prop.name}
        </h4>

        <div className="map-popup-meta" style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px' }}>
          {prop.type} • {prop.bedrooms || 2} ch. • {prop.guests || 4} voy.
        </div>

        <div className="map-popup-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="map-popup-price" style={{ fontSize: '14px' }}>
            <b style={{ color: '#000000' }}>{fmt(prop.price)} MAD</b>
            <span style={{ fontSize: '11px', color: '#111827' }}> / nuit</span>
          </div>

          <button
            type="button"
            className="map-popup-action-btn"
            onClick={() => onSelectProperty && onSelectProperty(prop)}
            style={{
              background: '#1353ef',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '5px 12px',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Voir
          </button>
        </div>
      </div>
    </div>
  );
};

export const PropertyMap = ({
  properties = [],
  selectedCity = '',
  destinationQuery = '',
  backendCenter = null,
  backendBounds = null,
  highlightedPropertyId = null,
  onSelectProperty,
  isExpanded = false,
  onToggleExpand,
  style,
  className = '',
}) => {
  const [activePropId, setActivePropId] = useState(null);
  const mapRef = useRef(null);

  // Centrage et zoom automatique synchronisé (exact puis correspondance partielle ex: "Dakhla Aéroport")
  const { center, zoom } = useMemo(() => {
    const findCityKey = (query) => {
      const q = String(query || '').trim().toLowerCase();
      if (!q || q === 'autour de moi') return null;
      return (
        Object.keys(CITY_COORDS).find((c) => c.toLowerCase() === q) ||
        Object.keys(CITY_COORDS).find((c) => q.includes(c.toLowerCase()) || c.toLowerCase().includes(q)) ||
        null
      );
    };

    const targetCity = (selectedCity || destinationQuery || '').trim();
    const matchedKey = findCityKey(targetCity);
    if (matchedKey && CITY_COORDS[matchedKey]) {
      return { center: CITY_COORDS[matchedKey], zoom: 12.5 };
    }

    if (
      Array.isArray(backendCenter) &&
      backendCenter.length === 2 &&
      Number.isFinite(Number(backendCenter[0])) &&
      Number.isFinite(Number(backendCenter[1]))
    ) {
      return { center: [Number(backendCenter[0]), Number(backendCenter[1])], zoom: 12.2 };
    }

    if (properties.length > 0) {
      const firstCity = properties[0].city;
      const allSame = properties.every((p) => p.city?.toLowerCase() === firstCity?.toLowerCase());
      if (allSame && firstCity) {
        const cityKey = findCityKey(firstCity);
        if (cityKey && CITY_COORDS[cityKey]) {
          return { center: CITY_COORDS[cityKey], zoom: 12 };
        }
      }
    }

    return { center: [31.7917, -7.0926], zoom: 6 };
  }, [selectedCity, destinationQuery, backendCenter, properties.length]);

  const propertiesWithCoords = useMemo(() => {
    return properties.map((prop) => ({
      ...prop,
      position: resolveSafeCoordinates(prop),
    }));
  }, [properties]);

  const controlsNode = (
    <div
      style={{
        position: 'absolute',
        top: '32px',
        right: '16px',
        zIndex: 1050,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: '10px',
        pointerEvents: 'none',
      }}
    >
      {typeof onToggleExpand === 'function' && (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={isExpanded ? 'Réduire la carte' : 'Agrandir la carte'}
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 16px',
            borderRadius: '999px',
            border: isExpanded ? '1.5px solid #0f172a' : '1px solid #cbd5e1',
            background: isExpanded ? '#0f172a' : '#ffffff',
            color: isExpanded ? '#ffffff' : '#0f172a',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(15, 23, 42, 0.24)',
          }}
        >
          <span>{isExpanded ? '⤡' : '⤢'}</span>
          <span>{isExpanded ? 'Réduire la carte' : 'Agrandir la carte'}</span>
        </button>
      )}

      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 6px 18px rgba(15, 23, 42, 0.2)',
        }}
      >
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoomer sur la carte"
          title="Zoomer (+)"
          style={{
            width: '38px',
            height: '38px',
            border: 'none',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '1.2rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          +
        </button>
        <div style={{ height: '1px', background: '#e2e8f0' }} />
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Dézoomer sur la carte"
          title="Dézoomer (-)"
          style={{
            width: '38px',
            height: '38px',
            border: 'none',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '1.2rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          −
        </button>
      </div>
    </div>
  );

  return (
    <div className={`tiki-map-container ${className}`} style={{ position: 'relative', isolation: 'isolate', ...style }}>
      {controlsNode}

      <MapContainer
        center={center}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={true}
        className="tiki-leaflet-map"
        style={{ width: '100%', height: '100%', minHeight: '520px', borderRadius: 'inherit', zIndex: 1 }}
      >
        <MapViewUpdater center={center} zoom={zoom} />
        <MapResizeHandler
          isExpanded={isExpanded}
          onMapReady={(m) => {
            mapRef.current = m;
          }}
        />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {propertiesWithCoords.map((prop) => {
          const isPinActive = activePropId === prop.id || highlightedPropertyId === prop.id;
          const pinPrice = prop.price ?? prop.price_per_night ?? 0;
          return (
            <Marker
              key={prop.id}
              position={prop.position}
              zIndexOffset={isPinActive ? 1000 : 0}
              icon={createPriceIcon(pinPrice, isPinActive)}
              eventHandlers={{
                click: () => setActivePropId(prop.id),
              }}
            >
              <Popup className="tiki-map-popup" maxWidth={280} minWidth={240}>
                <MapPropertyCard prop={prop} onSelectProperty={onSelectProperty} />
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
