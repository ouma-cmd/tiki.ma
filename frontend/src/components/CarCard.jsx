import React from 'react';
import { fmt } from '../data/constants';
import { Icon } from './Icons';
import { useAuth, useFavorites } from '../store';
import { getCarMainImage, handleCarImageError, DEFAULT_CAR_FALLBACK } from '../utils/imageHelper';
import { openAuthModalForFavorite, openFolderPicker } from '../utils/stayFolders';

export const CarCard = ({ car, onClick, onBook, onOpenLightbox, showBookButton = false }) => {
  const { user, isAuthenticated } = useAuth();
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
            const payload = { type: 'car', id: car.id, car_id: car.id };
            const folderItem = {
              itemKey: `car-${car.id}`,
              title: `${car.brand} ${car.model}`,
              city: car.city,
              image: carImg || '',
            };
            if (!isAuthenticated || !user?.id) {
              openAuthModalForFavorite({ payload, folderItem });
              return;
            }
            const wasFav = fav;
            toggleFavorite(payload, e);
            if (!wasFav) {
              openFolderPicker(folderItem);
            }
          }}
        >
          <Icon name="heart" />
        </button>
        {fav && (
          <button
            type="button"
            aria-label="Ajouter à un dossier séjour"
            title="Classer dans un dossier séjour"
            onClick={(e) => {
              e.stopPropagation();
              openFolderPicker({
                itemKey: `car-${car.id}`,
                title: `${car.brand} ${car.model}`,
                city: car.city,
                image: carImg || '',
              });
            }}
            style={{
              position: 'absolute',
              top: '12px',
              right: '50px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.92)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
              zIndex: 5,
            }}
          >
            📁
          </button>
        )}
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


