import React from 'react';

export const Icon = ({ name, className = '', style = {}, size }) => {
  const customStyle = size ? { width: size, height: size, ...style } : style;
  const cls = `i ${className}`.trim();

  switch (name) {
    case 'globe':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10z" />
        </svg>
      );
    case 'home':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case 'car':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );
    case 'bell':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'riad':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6a3 3 0 0 1 6 0v6" />
        </svg>
      );
    case 'villa':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M12 21V11M12 11c-1-3-4-4-7-3M12 11c1-3 4-4 7-3M12 11c-3-1-5 1-6 4M12 11c3-1 5 1 6 4" />
        </svg>
      );
    case 'build':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3" />
        </svg>
      );
    case 'bolt':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
        </svg>
      );
    case 'plane':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M10.5 13.5L3 11l18-7-7 18-2.5-7.5zM10.5 13.5L21 4" />
        </svg>
      );
    case 'user':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1-5 4-6 8-6s7 1 8 6" />
        </svg>
      );
    case 'map':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />
        </svg>
      );
    case 'city-nav':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="3 11 22 2 13 21 11 13 3 11" fill="rgba(19, 83, 239, 0.14)" />
        </svg>
      );
    case 'key':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="8" cy="15" r="4" />
          <path d="M11 12l9-9M16 7l3 3" />
        </svg>
      );
    case 'sun':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
        </svg>
      );
    case 'star':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" />
        </svg>
      );
    case 'chat':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M4 5h16v11H9l-5 4z" />
        </svg>
      );
    case 'spark':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        </svg>
      );
    case 'phone':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
        </svg>
      );
    case 'chart':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />
        </svg>
      );
    case 'shield':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
          <path d="M8.5 12l2.5 2.5 4.5-5" />
        </svg>
      );
    case 'users':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 20c1-4 3.5-5 7-5s6 1 7 5M16 5a3.5 3.5 0 0 1 0 7M18 15c2 .8 3.5 2.5 4 5" />
        </svg>
      );
    case 'wallet':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l13-3v3M16 14h3" />
        </svg>
      );
    case 'cal':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      );
    case 'check':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l3 3 5-6" />
        </svg>
      );
    case 'lock':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case 'mail':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      );
    case 'pin':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case 'grid':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <rect x="4" y="4" width="7" height="7" />
          <rect x="13" y="4" width="7" height="7" />
          <rect x="4" y="13" width="7" height="7" />
          <rect x="13" y="13" width="7" height="7" />
        </svg>
      );
    case 'gear':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
        </svg>
      );
    case 'leaf':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 19l8-8" />
        </svg>
      );
    case 'sofa':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M4 12V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M3 12a2 2 0 0 1 2 2v2h14v-2a2 2 0 0 1 2-2M6 19v-3M18 19v-3" />
        </svg>
      );
    case 'bed':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
        </svg>
      );
    case 'list':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    case 'heart':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24">
          <path d="M12 21s-8-5.5-9.5-11A5.2 5.2 0 0 1 12 6.5 5.2 5.2 0 0 1 21.5 10C20 15.5 12 21 12 21z" />
        </svg>
      );
    case 'fuel':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <path d="M3 21h8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v17zM2 21h10" />
          <rect x="5" y="6" width="4" height="4" rx="0.5" />
          <path d="M11 7h2a2 2 0 0 1 2 2v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V9l-2-2" />
        </svg>
      );
    case 'luggage':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24">
          <rect x="6" y="7" width="12" height="14" rx="2" />
          <path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M10 11v6M14 11v6" />
        </svg>
      );
    case 'language':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'help':
    case 'faq':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'floorplan':
    case 'lodging':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 12h8v9M15 3v7h6" />
        </svg>
      );
    case 'chauffeur':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 3v7M4.5 15.5L10 13M19.5 15.5L14 13" />
        </svg>
      );
    case 'currency':
      return (
        <svg className={cls} style={customStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 9a3 3 0 0 0-5 0c0 2 5 2 5 4a3 3 0 0 1-5 0M12 6v12" />
        </svg>
      );
    default:
      return null;
  }
};

export default Icon;
