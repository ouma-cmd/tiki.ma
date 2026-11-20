import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Icon } from './Icons';
import { UserMenu } from './UserMenu';
import { PropertySearchBar } from './search/PropertySearchBar';
import { CarSearchBar, CAR_AGENCIES, CAR_VEHICLE_TYPES } from './search/CarSearchBar';

export { CAR_AGENCIES, CAR_VEHICLE_TYPES };

export const Header = ({
  destinationQuery,
  setDestinationQuery,
  searchGuests,
  setSearchGuests,
  onSearchSubmit,
}) => {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { to: '/', icon: 'globe', label: 'Tout voir', end: true },
    { to: '/search', icon: 'home', label: 'Logements' },
    { to: '/cars', icon: 'car', label: 'Voitures' },
    { to: '/services', icon: 'bell', label: 'Services' },
  ];

  const isCarsPage = location.pathname === '/cars';
  const showSearchBar = ['/', '/search', '/cars'].includes(location.pathname);

  return (
    <>
      <header
        id="hd"
        className={`site-header ${showSearchBar ? '' : 'nosb'} ${isScrolled ? 'scrolled' : ''}`}
      >
        <div className="container header-inner" style={{ maxWidth: '100%', paddingLeft: '32px', paddingRight: '32px' }}>
          <Link className="brand-logo" to="/" aria-label="tiki.ma, accueil" title="tiki.ma — Auto, Immobilier, Services">
            <svg className="brand-logo-icon" viewBox="0 0 60 64" fill="none" style={{ width: '36px', height: '38px', flexShrink: 0 }}>
              <path d="M 30 60 C 15 44 5 32 5 21 A 25 25 0 1 1 55 21 C 55 32 45 44 30 60 Z" fill="#1451f1" />
              <path d="M 30 11 L 48 26 L 48 42 L 41 42 L 41 30 L 30 20 L 19 30 L 19 42 L 12 42 L 12 26 Z" fill="#ffffff" />
              <rect x="25.5" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
              <rect x="31" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
              <rect x="25.5" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
              <rect x="31" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
            </svg>
            <div className="brand-logo-text-col" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1 }}>
              <div className="brand-logo-name" style={{ display: 'flex', alignItems: 'baseline', fontSize: '1.62rem', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1 }}>
                <span className="logo-tiki" style={{ color: '#0f172a' }}>tiki</span>
                <span className="logo-dot-ma" style={{ color: '#1451f1' }}>.ma</span>
              </div>
              <span className="brand-logo-subtitle" style={{ fontSize: '0.44rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.16em', marginTop: '3px', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                AUTO · IMMOBILIER · SERVICES
              </span>
            </div>
          </Link>

          <nav className="nav-tabs" id="tabs">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-tab-btn ${isActive ? 'active' : ''}`}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <UserMenu />
        </div>

        {showSearchBar && (
          isCarsPage ? (
            <CarSearchBar />
          ) : (
            <PropertySearchBar
              destinationQuery={destinationQuery}
              setDestinationQuery={setDestinationQuery}
              searchGuests={searchGuests}
              setSearchGuests={setSearchGuests}
              onSearchSubmit={onSearchSubmit}
            />
          )
        )}
      </header>

      <nav id="mtab" aria-label="Navigation mobile">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `tab ${isActive ? 'on' : ''}`}
          >
            <em>
              <Icon name={item.icon} />
            </em>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
};
