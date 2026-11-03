import React from 'react';
import { fmt } from '../data/constants';
import { Icon } from './Icons';

export const CarCard = ({ car, onClick, onBook, onOpenLightbox, showBookButton = false }) => {
  const isBlackTheme = car.id === 1;
  const carImg = car.image || car.photos?.[0]?.url;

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
        {carImg && (
          <img
            src={carImg}
            alt={`${car.brand} ${car.model}`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <Icon name={car.icon || 'car'} />
        {car.tag && <i className="bd">{car.tag}</i>}
      </div>

      <b>
        {car.brand} · {car.model}
      </b>
      <p>{car.specs}</p>
      <p>
        <strong style={{ fontWeight: 600, color: 'var(--m)' }}>
          {fmt(car.pricePerDay)} MAD
        </strong>{' '}
        / jour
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
