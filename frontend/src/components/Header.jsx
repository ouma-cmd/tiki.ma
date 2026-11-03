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
        className={`${showSearchBar ? '' : 'nosb'} ${isScrolled ? 'scrolled' : ''}`}
      >
        <div className="top">
          <Link className="logo" to="/" aria-label="tiki.ma, accueil">
            <img src="/logo.webp" alt="tiki.ma" style={{ height: '44px', width: 'auto' }} />
          </Link>

          <nav className="tabs" id="tabs">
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
