import React, { useState, useEffect } from 'react';
import { publicApi } from '../services';

/**
 * Bannière des statistiques réelles globales de la plateforme Tiki
 * Connectée dynamiquement à MySQL tiki_ma via GET /api/public/platform-stats
 */
export const StatsBanner = () => {
  const [stats, setStats] = useState({
    properties: 0,
    cars: 0,
    cities: 0,
    rating: '4,9',
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    publicApi
      .getPlatformStats()
      .then((res) => {
        if (!isMounted) return;
        const d = res?.data || res || {};
        setStats({
          properties: d.properties_count ?? d.properties ?? 0,
          cars: d.cars_count ?? d.cars ?? 0,
          cities: d.cities_count ?? d.cities ?? 0,
          rating: d.average_rating ?? d.rating ?? '4,9',
        });
      })
      .catch((err) => {
        console.warn('[StatsBanner] Erreur chargement statistiques plateforme:', err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Formateur élégant de nombre avec "+" (ex: 9+ Logements, 9+ Véhicules)
  const formatNumber = (num) => {
    if (num === undefined || num === null) return '0+';
    const n = Number(num);
    return `${n.toLocaleString('fr-FR')}+`;
  };

  return (
    <div className="st" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: '20px' }}>
      <div>
        {isLoading ? (
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '80px',
              margin: '0 auto 6px',
              background: '#e2e8f0',
              borderRadius: '6px',
            }}
          />
        ) : (
          <b>{formatNumber(stats.properties)}</b>
        )}
        <span>Logements</span>
      </div>

      <div>
        {isLoading ? (
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '80px',
              margin: '0 auto 6px',
              background: '#e2e8f0',
              borderRadius: '6px',
            }}
          />
        ) : (
          <b>{formatNumber(stats.cars)}</b>
        )}
        <span>Véhicules</span>
      </div>

      <div>
        {isLoading ? (
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '60px',
              margin: '0 auto 6px',
              background: '#e2e8f0',
              borderRadius: '6px',
            }}
          />
        ) : (
          <b>{stats.cities}</b>
        )}
        <span>Villes</span>
      </div>

      <div>
        {isLoading ? (
          <div
            className="animate-pulse"
            style={{
              height: '32px',
              width: '60px',
              margin: '0 auto 6px',
              background: '#e2e8f0',
              borderRadius: '6px',
            }}
          />
        ) : (
          <b>{stats.rating}</b>
        )}
        <span>Note moyenne</span>
      </div>
    </div>
  );
};

export default StatsBanner;
