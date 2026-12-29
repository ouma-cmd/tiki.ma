import React, { useRef } from 'react';
import { TOURIST_PLACE_FILTERS } from '../data/touristFilters';
import { TouristPlaceIcon } from './TouristPlaceIcon';

/**
 * Barre horizontale de filtres pour lieux connus et touristiques (style line-art minimaliste).
 * Responsive (scroll tactile mobile + flèches desktop) et compatible clair/sombre.
 */
export const TouristFilterBar = ({ activeFilter = 'all', onSelect }) => {
  const scrollRef = useRef(null);

  const scrollBy = (delta) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: delta, behavior: 'smooth' });
    }
  };

  return (
    <div className="tourist-filter-bar-wrap" role="region" aria-label="Filtres lieux touristiques et expériences">
      <button
        type="button"
        className="tourist-filter-scroll-btn prev"
        aria-label="Défiler les filtres vers la gauche"
        onClick={() => scrollBy(-320)}
      >
        ‹
      </button>

      <div className="tourist-filter-scroll" ref={scrollRef}>
        {TOURIST_PLACE_FILTERS.map((item) => {
          const isActive = activeFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect?.(item.id === activeFilter && item.id !== 'all' ? 'all' : item.id)}
              className={`tourist-filter-chip ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              title={item.label}
            >
              <span className="tourist-filter-icon">
                <TouristPlaceIcon name={item.icon} size={28} />
              </span>
              <span className="tourist-filter-label">{item.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="tourist-filter-scroll-btn next"
        aria-label="Défiler les filtres vers la droite"
        onClick={() => scrollBy(320)}
      >
        ›
      </button>
    </div>
  );
};

export default TouristFilterBar;
