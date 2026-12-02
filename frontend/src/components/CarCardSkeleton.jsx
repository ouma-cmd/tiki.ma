import React from 'react';

export function CarCardSkeleton() {
  return (
    <div className="cd animate-pulse" style={{ cursor: 'default' }}>
      {/* Image Skeleton */}
      <div
        className="ph"
        style={{
          height: '210px',
          background: '#e2e8f0',
          borderRadius: '16px',
          marginBottom: '12px',
        }}
      />
      {/* Titre (Marque · Modèle) */}
      <div style={{ height: '16px', width: '65%', background: '#e2e8f0', borderRadius: '4px', marginBottom: '8px' }} />
      {/* Spécifications standardisées */}
      <div style={{ height: '12px', width: '85%', background: '#f1f5f9', borderRadius: '4px', marginBottom: '10px' }} />
      {/* Tarif journalier */}
      <div style={{ height: '18px', width: '40%', background: '#e2e8f0', borderRadius: '4px', marginBottom: '12px' }} />
      {/* Bouton de réservation */}
      <div style={{ height: '36px', width: '100%', background: '#f1f5f9', borderRadius: '8px' }} />
    </div>
  );
}

export default CarCardSkeleton;
