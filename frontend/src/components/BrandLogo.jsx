import React, { useId } from 'react';

const SIZE_MAP = {
  sm: { imgH: 34, taglineSize: '0.66rem', gap: '4px' },
  md: { imgH: 42, taglineSize: '0.74rem', gap: '5px' },
  lg: { imgH: 52, taglineSize: '0.88rem', gap: '6px' },
};

/**
 * Logo principal Tiki.ma — intégré via /public/logo.svg
 * Remplacer le fichier `frontend/public/logo.svg` suffit pour mettre à jour le logo partout.
 *
 * @param {'light'|'dark'} variant - 'light' pour fond clair, 'dark' pour fond sombre
 * @param {boolean} showTagline - Affiche "Un clic. Une destination." sous le logo
 * @param {'sm'|'md'|'lg'} size - Taille prédéfinie du logo
 */
export const BrandLogo = ({
  variant = 'light',
  showTagline = false,
  size = 'md',
  className = '',
  style = {},
}) => {
  const isDark = variant === 'dark';
  const cfg = SIZE_MAP[size] || SIZE_MAP.md;
  const taglineColor = isDark ? '#E6F0FF' : '#111827';

  return (
    <div
      className={`tiki-brand-logo ${className}`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: cfg.gap,
        userSelect: 'none',
        ...style,
      }}
    >
      <img
        src="/logo.svg"
        alt="tiki.ma"
        style={{
          height: `${cfg.imgH}px`,
          width: 'auto',
          display: 'block',
          objectFit: 'contain',
          ...(isDark ? { filter: 'brightness(0) invert(1)' } : {}),
        }}
      />

      {showTagline && (
        <span
          style={{
            fontSize: cfg.taglineSize,
            fontWeight: 500,
            color: taglineColor,
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}
        >
          Un clic. Une destination.
        </span>
      )}
    </div>
  );
};

/**
 * Icône d'application carrée arrondie (App Icon) — Clair ou Sombre
 */
export const BrandAppIcon = ({ variant = 'light', size = 48, className = '', style = {} }) => {
  const uid = useId().replace(/:/g, '');
  const isDark = variant === 'dark';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{
        borderRadius: '14px',
        boxShadow: isDark ? '0 8px 20px rgba(11, 45, 107, 0.28)' : '0 6px 16px rgba(11, 45, 107, 0.10)',
        ...style,
      }}
    >
      <defs>
        <linearGradient id={`appGrad_${uid}`} x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A6BFF" />
          <stop offset="100%" stopColor="#0052CC" />
        </linearGradient>
      </defs>
      <rect
        width="64"
        height="64"
        rx="16"
        fill={isDark ? '#111827' : '#FFFFFF'}
        stroke={isDark ? 'none' : '#f3f4f6'}
        strokeWidth="1.5"
      />
      <g transform="translate(8, 10) scale(0.6)">
        <path
          d="M5 18.5C19.5 16.5 32.5 8 47.5 9.8C54.2 10.6 59.5 14.5 64 17.5C68 18.6 72.5 19.2 76.5 20C70.5 22.8 65 24.5 59 25.8C53 27.1 48.2 25.2 42 26.8C32.5 29.2 24.5 36.8 14.5 28.5C9.8 24.6 7.2 21.5 5 18.5Z"
          fill={isDark ? '#FFFFFF' : `url(#appGrad_${uid})`}
        />
        <path
          d="M45.5 28.8C41.2 41.5 33 54.5 18.5 68.5C21.8 53.5 28.2 40.2 37 32.5C39.8 30 42.8 28.6 45.5 28.8Z"
          fill={isDark ? '#FFFFFF' : `url(#appGrad_${uid})`}
        />
      </g>
    </svg>
  );
};

/**
 * Pictogrammes officiels (contour épais, angles arrondis, minimal et cohérent)
 */
export const BrandCategoryIcons = {
  Immobilier: ({ size = 20, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V21" />
    </svg>
  ),
  Automobile: ({ size = 20, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 11l2-5h10l2 5" />
      <rect x="3" y="11" width="18" height="6.5" rx="2" />
      <circle cx="7" cy="17.5" r="1.5" />
      <circle cx="17" cy="17.5" r="1.5" />
      <path d="M6.5 14h2M15.5 14h2" />
    </svg>
  ),
  Cle: ({ size = 20, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="M11 12l9-9M17 6l3 3M14.5 8.5l2.5 2.5" />
    </svg>
  ),
  Localisation: ({ size = 20, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 1 1 13 0c0 5.2-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
  Securite: ({ size = 20, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v5.5c0 4.8-3 8.2-7 9.5-4-1.3-7-4.7-7-9.5V6l7-3z" />
      <path d="M9.5 12l1.8 1.8 3.5-3.6" />
    </svg>
  ),
};

export default BrandLogo;
