import React from 'react';

/**
 * Icônes line-art minimalistes pour les filtres de lieux connus et touristiques.
 * Traits nets et palette harmonisée via `currentColor` pour s'adapter aux thèmes clair/sombre.
 */
export const TouristPlaceIcon = ({ name, size = 26, className = '' }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '-1 -3 38 34',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.75',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    overflow: 'visible',
    className: `tourist-place-icon ${className}`.trim(),
    'aria-hidden': 'true',
  };

  switch (name) {
    case 'mer':
      return (
        <svg {...props}>
          <circle cx="24" cy="9" r="3.2" />
          <path d="M5 20c3-3 6-4 9-1.5s6 1.5 9-1c2.5-2 5-1.5 8 1" />
          <path d="M4 24c4-2 7-2 10 0s6 2 10 0 5-2 8 0" />
          <path d="M12 17.5c2.5-3.5 6-5.5 9-5" />
        </svg>
      );
    case 'desert':
      return (
        <svg {...props}>
          <path d="M3 24h30" />
          <path d="M9 24v-4c0-3 2-5 4.5-5 1.8 0 2.5 2 4 2s2-4 4.5-4c2 0 3 1.5 3 3.5V24" />
          <path d="M25 14l2.5-4.5c.6-1 1.8-1.2 2.8-.6.8.5 1 1.5.5 2.2L29 14" />
          <path d="M12 24v-3" />
          <path d="M21 24v-3" />
        </svg>
      );
    case 'oasis':
      return (
        <svg {...props}>
          <ellipse cx="18" cy="24" rx="11" ry="2.2" />
          <path d="M17 24c0-6 1.5-11 3.5-15" />
          <path d="M20.5 9c-4-2-8-1-10.5 1.5" />
          <path d="M20.5 9c-3.5-3.5-7-4-10-2.5" />
          <path d="M20.5 9c3.5-3 7.5-2.5 10 0" />
          <path d="M20.5 9c4-1 7.5 1 9 4" />
          <path d="M20.5 9c-.5-3.5 1.5-6 4-6.5" />
        </svg>
      );
    case 'bivouac':
      return (
        <svg {...props}>
          <path d="M3 24h30" />
          <path d="M7 24l9-12 9 12" />
          <path d="M16 12v12" />
          <path d="M16 12l-3.5 12" />
          <path d="M27.5 5.5a4 4 0 1 0 4 5.5 3.2 3.2 0 0 1-4-5.5z" />
        </svg>
      );
    case 'montagne':
      return (
        <svg {...props}>
          <path d="M3 24h30" />
          <path d="M5 24l8-14 6 10 4-6 8 10" />
          <path d="M10.5 14.5l2.5 2 2.5-2" />
        </svg>
      );
    case 'canyon':
      return (
        <svg {...props}>
          <path d="M4 6h7l2 7-2 5 2 6" />
          <path d="M32 6h-7l-2 7 2 5-2 6" />
          <path d="M14 24c1.5-2 2.5-4 1.5-6.5S17 13 18 11" />
          <path d="M20 24c1-2.5 0-4.5 1-6.5" />
          <path d="M3 24h30" />
        </svg>
      );
    case 'foret':
      return (
        <svg {...props}>
          <path d="M3 24c5-2.5 10-3 15-3s10 .5 15 3" />
          <path d="M18 21V5" />
          <path d="M18 5l-5 5h10l-5-5z" />
          <path d="M18 10l-6.5 5.5h13L18 10z" />
          <path d="M18 15l-8 5h16l-8-5z" />
        </svg>
      );
    case 'maison':
      return (
        <svg {...props}>
          <path d="M3 24c5-2 10-2 15-2s10 0 15 2" />
          <path d="M8 22v-9l10-7 10 7v9" />
          <path d="M6 14l12-8.5L30 14" />
          <rect x="15.5" y="15.5" width="5" height="6.5" rx="0.5" />
        </svg>
      );
    case 'phare':
      return (
        <svg {...props}>
          <path d="M3 24c4-2 8-2 11 0 4-2 9-1.5 13 0 2-1 4-1 6 0" />
          <path d="M15 23l1.5-12h3L21 23" />
          <rect x="16" y="7" width="4" height="4" />
          <path d="M15.5 7l2.5-3 2.5 3" />
          <path d="M11 8h2" />
          <path d="M23 8h2" />
        </svg>
      );
    case 'voilier':
      return (
        <svg {...props}>
          <path d="M3 23c3-1.5 6-1.5 9 0s6 1.5 9 0 6-1.5 9 0" />
          <path d="M8 19h19l-2.5 3.5h-14L8 19z" />
          <path d="M18 19V4l8 12h-8" />
          <path d="M18 7l-6.5 9.5H18" />
        </svg>
      );
    case 'arche':
      return (
        <svg {...props}>
          <path d="M3 24c4-1.5 7-1.5 10 0s6 1.5 10 0 6-1.5 10 0" />
          <path d="M7 23c0-8 4-15 11-15s11 7 11 15" />
          <path d="M13 23c0-4.5 2-8 5-8s5 3.5 5 8" />
        </svg>
      );
    case 'vague':
      return (
        <svg {...props}>
          <path d="M4 23c4 0 7-1.5 10-4 2-2 2.5-5 1-7-1.5-2-4.5-2-6 0-1 1.5-.5 3.5 1 4.5" />
          <path d="M14 19c3-4 8-5 12-3 2 1 4 3 6 7H4" />
          <path d="M23 23l5-9c.8 2 1 5-1 8" />
        </svg>
      );
    case 'kitesurf':
      return (
        <svg {...props}>
          <path d="M4 24c5-2 10-2 15 0s9 1.5 13 0" />
          <path d="M11 22l8-2" />
          <path d="M15 20l2-5 3 2" />
          <circle cx="17.5" cy="12.5" r="1.5" />
          <path d="M18 15l7-8" />
          <path d="M22 6c3-2.5 7.5-2 9.5 1-3 1-6.5 2-9.5-1z" />
        </svg>
      );
    case 'cascade':
      return (
        <svg {...props}>
          <path d="M4 8h9v14" />
          <path d="M32 8h-9v14" />
          <path d="M15.5 8v12" />
          <path d="M18 8v13" />
          <path d="M20.5 8v12" />
          <ellipse cx="18" cy="23.5" rx="7" ry="1.8" />
        </svg>
      );
    case 'dunes':
      return (
        <svg {...props}>
          <path d="M3 22c5-5 10-6 15-3s10 2 15-3" />
          <path d="M3 16c4-4 8-5 13-3" />
          <path d="M19 14c4-4 9-5 14-2" />
          <path d="M3 25h30" />
        </svg>
      );
    case 'kasbah':
      return (
        <svg {...props}>
          <path d="M3 24h30" />
          <path d="M6 24V13h5v11" />
          <path d="M11 24V9h8v15" />
          <path d="M19 24V12h7v12" />
          <path d="M6 13V11h1.5v2h2V11H11v2" />
          <path d="M11 9V7h2v2h2V7h2v2h2V7" />
          <path d="M13.5 24v-4a1.5 1.5 0 0 1 3 0v4" />
        </svg>
      );
    case 'flamant':
      return (
        <svg {...props}>
          <ellipse cx="18" cy="24" rx="10" ry="2" />
          <path d="M18 24v-7" />
          <path d="M18 19l-2.5 2.5" />
          <path d="M14 14c0-2.5 2.5-4 5.5-3.5 2.5.4 4 2 4 4 0 2-2 3.5-5 3.5-2.5 0-4.5-1.5-4.5-4z" />
          <path d="M15 11.5c-1-3 0-6 2-6.5 1.5-.3 2.5.5 2.5 1.5 0 .8-.8 1.3-1.5 1.5" />
        </svg>
      );
    case 'plage':
      return (
        <svg {...props}>
          <path d="M3 24c6-2 12-2 18 0s8 1.5 12 0" />
          <path d="M21 22l2.5-11" />
          <path d="M15 11c2.5-4.5 9.5-5.5 14-1.5l-14-1.5z" />
          <path d="M20.5 7.5l2 3.5" />
          <path d="M24.5 8l-1 3" />
        </svg>
      );
    case 'montgolfiere':
      return (
        <svg {...props}>
          <path d="M3 24c5-2 10-2 15 0s10 1.5 15 0" />
          <path d="M18 16c-4.5-2.5-6.5-5.5-6.5-8.5a6.5 6.5 0 1 1 13 0c0 3-2 6-6.5 8.5z" />
          <path d="M18 1v15" />
          <rect x="16" y="18" width="4" height="3" rx="0.5" />
          <path d="M16.5 16l.5 2M19.5 16l-.5 2" />
        </svg>
      );
    case 'cactus':
      return (
        <svg {...props}>
          <path d="M3 24h30" />
          <path d="M18 24V7a2.5 2.5 0 0 0-5 0v17" />
          <path d="M13 16h-2.5A2 2 0 0 1 8.5 14v-3a1.5 1.5 0 0 1 3 0v2.5" />
          <path d="M18 14h2.5a2 2 0 0 0 2-2V9.5a1.5 1.5 0 0 0-3 0V12" />
        </svg>
      );
    case 'arbre':
      return (
        <svg {...props}>
          <path d="M3 24c5-2 10-2 15 0s10 1.5 15 0" />
          <path d="M18 23v-8" />
          <path d="M18 17l-4-3" />
          <path d="M18 16l4-2.5" />
          <path d="M9 13.5c-2.5 0-4-1.5-4-3.5 0-2.2 2-3.8 4.5-3.8.8-2 3-3.2 5.5-3.2 2.2 0 4.2 1 5.2 2.5 2.5-.3 5.3 1.2 5.8 3.5.5 2.2-1 4.5-3.5 4.5H9z" />
        </svg>
      );
    case 'telepherique':
      return (
        <svg {...props}>
          <path d="M4 12L32 4" />
          <path d="M18 8v4" />
          <rect x="13" y="12" width="10" height="7" rx="2" />
          <path d="M15.5 15h5" />
          <path d="M4 24l8-5 6 3 6-4 8 6" />
        </svg>
      );
    case 'coucher-soleil':
    default:
      return (
        <svg {...props}>
          <path d="M3 20h30" />
          <path d="M10 20a8 8 0 0 1 16 0" />
          <path d="M6 23.5c4-1.2 8-1.2 12 0s8 1.2 12 0" />
          <path d="M18 7v2" />
          <path d="M10 10.5l1.5 1.5" />
          <path d="M26 10.5L24.5 12" />
        </svg>
      );
  }
};
