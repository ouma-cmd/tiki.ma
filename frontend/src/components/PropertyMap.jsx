import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CITY_COORDS, fmt } from '../data/constants';
import { useFavorites } from '../store';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapViewUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && map) {
      map.setView(center, zoom, { animate: true });
    }
  }, [center, zoom, map]);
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
          {prop.city}
        </span>

        {/* Bouton Cœur (Favoris) fonctionnel directement sur la vignette */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(prop.id, e);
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
            <b style={{ color: '#1353ef' }}>{fmt(prop.price)} MAD</b>
            <span style={{ fontSize: '11px', color: '#64748b' }}> / nuit</span>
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
  onSelectProperty,
  style,
  className = '',
}) => {
  // Centrage et zoom automatique synchronisé
  const { center, zoom } = useMemo(() => {
    const targetCity = (selectedCity || destinationQuery || '').trim();
    if (targetCity) {
      const cityKey = Object.keys(CITY_COORDS).find(
        (c) => c.toLowerCase() === targetCity.toLowerCase()
      );
      if (cityKey && CITY_COORDS[cityKey]) {
        return { center: CITY_COORDS[cityKey], zoom: 12.5 };
      }
    }

    if (properties.length > 0) {
      const firstCity = properties[0].city;
      const allSame = properties.every((p) => p.city?.toLowerCase() === firstCity?.toLowerCase());
      if (allSame && firstCity) {
        const cityKey = Object.keys(CITY_COORDS).find(
          (c) => c.toLowerCase() === firstCity.toLowerCase().trim()
        );
        if (cityKey && CITY_COORDS[cityKey]) {
          return { center: CITY_COORDS[cityKey], zoom: 12 };
        }
      }
    }

    return { center: [31.7917, -7.0926], zoom: 6 };
  }, [selectedCity, destinationQuery, properties]);

  const propertiesWithCoords = useMemo(() => {
    return properties.map((prop) => {
      if (prop.latitude && prop.longitude) {
        return {
          ...prop,
          position: [Number(prop.latitude), Number(prop.longitude)],
        };
      }
      const baseCoords = CITY_COORDS[prop.city] || [31.63, -8.0];
      const latOffset = (((prop.id * 19) % 25) - 12) * 0.0035;
      const lngOffset = (((prop.id * 29) % 25) - 12) * 0.0035;
      return {
        ...prop,
        position: [baseCoords[0] + latOffset, baseCoords[1] + lngOffset],
      };
    });
  }, [properties]);

  return (
    <div className={`tiki-map-container ${className}`} style={style}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="tiki-leaflet-map"
        style={{ width: '100%', height: '100%', minHeight: '520px', borderRadius: 'inherit' }}
      >
        <MapViewUpdater center={center} zoom={zoom} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {propertiesWithCoords.map((prop) => (
          <Marker
            key={prop.id}
            position={prop.position}
            icon={createPriceIcon(prop.price)}
          >
            <Popup className="tiki-map-popup" maxWidth={280} minWidth={240}>
              <MapPropertyCard prop={prop} onSelectProperty={onSelectProperty} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
