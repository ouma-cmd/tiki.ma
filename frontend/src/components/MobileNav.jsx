import React from 'react';
import { NavLink } from 'react-router-dom';
import { Icon } from './Icons';

export const MobileNav = () => {
  const navItems = [
    { to: '/', icon: 'globe', label: 'Tout voir', end: true },
    { to: '/search', icon: 'home', label: 'Logements' },
    { to: '/cars', icon: 'car', label: 'Voitures' },
    { to: '/services', icon: 'bell', label: 'Services' },
  ];

  return (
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
  );
};

export default MobileNav;
