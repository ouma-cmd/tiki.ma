import React from 'react';
import { NavLink } from 'react-router-dom';
import { Icon } from './Icons';
import { MAIN_NAV_ITEMS } from '../data/navigation';

export const MobileNav = () => {
  return (
    <nav id="mtab" aria-label="Navigation mobile">
      {MAIN_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `tab ${isActive ? 'on' : ''}`}
        >
          <em>
            {item.assetSrc ? (
              <img
                src={item.assetSrc}
                alt=""
                aria-hidden="true"
                className="nav-tab-thumb"
                loading="eager"
              />
            ) : (
              <Icon name={item.icon} />
            )}
          </em>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileNav;
