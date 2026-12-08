import React from 'react';
import { fmt } from '../data/constants';
import { Icon } from './Icons';
import { useFavorites } from '../store';
import { getCarMainImage, handleCarImageError, DEFAULT_CAR_FALLBACK } from '../utils/imageHelper';

export const CarCard = ({ car, onClick, onBook, onOpenLightbox, showBookButton = false }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(car.id, 'car');
  const isBlackTheme = car.id === 1;
  const carImg = getCarMainImage(car);

  // 4 spécifications clés standardisées V1.1 : [5 places] — [Diesel] — [Automatique] — [3 valises]
  const seats = car.seats || 5;
  const fuel = car.fuel 
    ? (car.fuel.toLowerCase() === 'essence' ? 'Essence' : car.fuel.toLowerCase() === 'hybride' ? 'Hybride' : car.fuel.toLowerCase() === 'electrique' ? 'Électrique' : 'Diesel')
    : (car.specs?.toLowerCase().includes('essence') ? 'Essence' : 'Diesel');
  const transmission = (car.transmission?.toLowerCase() === 'manuelle' || car.specs?.toLowerCase().includes('manuelle')) 
    ? 'Manuelle' 
    : 'Automatique';
  const rawLuggage = String(car.luggage_capacity || car.luggage || 3);
  const luggageNumber = rawLuggage.replace(/[^\d]/g, '') || '3';
  const standardizedSpecs = `${seats} places — ${fuel} — ${transmission} — ${luggageNumber} valises`;

  return (
    <div
      className="cd"
      onClick={() => {
        if (onClick) onClick(car);
      }}
    >
      <div
        className="ph"
        style={{
          background: isBlackTheme
            ? '#1f2430'
            : 'linear-gradient(135deg, #7da2f7, #1353ef)',
        }}
      >
        <img
          src={carImg || DEFAULT_CAR_FALLBACK}
          alt={`${car.brand} ${car.model}`}
          loading="lazy"
          onError={handleCarImageError}
        />
        <Icon name={car.icon || 'car'} />
        {car.tag && <i className="bd">{car.tag}</i>}
        <button
          className={`hr ${fav ? 'on' : ''}`}
          aria-label="Favori"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite({ type: 'car', id: car.id, car_id: car.id }, e);
          }}
        >
          <Icon name="heart" />
        </button>
      </div>

      <b>
        {car.brand} · {car.model}
      </b>
      <p style={{ fontSize: '13px', color: '#111827', margin: '4px 0 6px 0', lineHeight: 1.4 }}>
        {standardizedSpecs}
      </p>
      <p style={{ color: '#111827' }}>
        <strong style={{ fontWeight: 700, color: '#000000' }}>
          {fmt(car.pricePerDay || car.price || 450)} MAD
        </strong>{' '}
        <span style={{ color: '#111827' }}>/ jour</span>
      </p>

      {showBookButton && (
        <button
          className="bt"
          style={{ marginTop: '8px', padding: '8px 18px' }}
          onClick={(e) => {
            e.stopPropagation();
            if (onBook) onBook(car);
          }}
        >
          Réserver
        </button>
      )}
    </div>
  );
};
export default CarCard;


