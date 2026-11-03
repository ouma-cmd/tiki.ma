import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CITY_COORDS, fmt } from '../data/constants';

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

export const PropertyMap = ({
  properties = [],
  selectedCity = '',
  destinationQuery = '',
  onSelectProperty,
  style,
  className = '',
}) => {
  const { center, zoom } = useMemo(() => {
    const targetCity = selectedCity || destinationQuery;
    if (targetCity) {
      const cityKey = Object.keys(CITY_COORDS).find(
        (c) => c.toLowerCase() === targetCity.toLowerCase().trim()
      );
      if (cityKey && CITY_COORDS[cityKey]) {
        return { center: CITY_COORDS[cityKey], zoom: 12 };
      }
    }

    if (properties.length > 0) {
      const firstCity = properties[0].city;
      const allSame = properties.every((p) => p.city === firstCity);
      if (allSame && CITY_COORDS[firstCity]) {
        return { center: CITY_COORDS[firstCity], zoom: 11 };
      }
    }

    return { center: [31.7917, -7.0926], zoom: 6 };
  }, [selectedCity, destinationQuery, properties]);

  const propertiesWithCoords = useMemo(() => {
    return properties.map((prop) => {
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
              <div className="map-popup-card">
                <div className="map-popup-img-wrap">
                  <img
                    src={prop.image}
                    alt={prop.name}
                    className="map-popup-img"
                    loading="lazy"
                  />
                  <span className="map-popup-badge">{prop.city}</span>
                </div>

                <div className="map-popup-info">
                  <div className="map-popup-rating">
                    <span style={{ color: '#f59e0b' }}>★</span> {prop.rating}{' '}
                    <span style={{ color: '#888', fontSize: '11px' }}>({prop.reviewsCount || 42})</span>
                  </div>

                  <h4 className="map-popup-title" title={prop.name}>
                    {prop.name}
                  </h4>

                  <div className="map-popup-meta">
                    {prop.type} • {prop.bedrooms || 2} ch. • {prop.guests || 4} voy.
                  </div>

                  <div className="map-popup-footer">
                    <div className="map-popup-price">
                      <b>{fmt(prop.price)} MAD</b>
                      <span> / nuit</span>
                    </div>

                    <button
                      type="button"
                      className="map-popup-action-btn"
                      onClick={() => onSelectProperty && onSelectProperty(prop)}
                    >
                      Voir le logement
                    </button>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
