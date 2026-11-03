import React from 'react';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { Icon } from './Icons';
import { useFavorites } from '../store';

export const PropertyCard = ({ property, onClick, onOpenLightbox }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const colors = PROPERTY_TYPE_COLORS[property.type] || PROPERTY_TYPE_COLORS.Riad;
  const fav = isFavorite(property.id);

  const getBadgeLabel = (tag) => {
    if (tag === 'Top Riad') return 'Coup de cœur';
    if (tag === 'Piscine') return 'Piscine privée';
    return tag;
  };

  return (
    <div className="cd" onClick={onClick}>
      <div
        className="ph"
        style={{
          background: `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})`,
        }}
      >
        {property.image && (
          <img
            src={property.image}
            alt={property.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <Icon name={colors.icon} />
        {property.tag && <i className="bd">{getBadgeLabel(property.tag)}</i>}
        <button
          className={`hr ${fav ? 'on' : ''}`}
          aria-label="Favori"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(property.id, e);
          }}
        >
          <Icon name="heart" />
        </button>
      </div>

      <b>
        {property.type} · {property.city}
      </b>
      <p>{property.name}</p>
      <p>
        {fmt(property.price)} MAD / nuit · ★ {String(property.rating).replace('.', ',')}
      </p>
    </div>
  );
};
