import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Icon } from "./Icons";
import { BrandLogo } from "./BrandLogo";
import { UserMenu } from "./UserMenu";
import { PropertySearchBar } from "./search/PropertySearchBar";
import {
  CarSearchBar,
  CAR_AGENCIES,
  CAR_VEHICLE_TYPES,
} from "./search/CarSearchBar";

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
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const rafRef = useRef(null);

  useEffect(() => {
    setIsSearchExpanded(false);
  }, [location.pathname]);

  useEffect(() => {
    const updateScrollState = () => {
      rafRef.current = null;
      const y = window.scrollY || window.pageYOffset || 0;
      setIsScrolled((prev) => {
        if (!prev && y > 80) return true;
        if (prev && y < 24) {
          setIsSearchExpanded(false);
          return false;
        }
        return prev;
      });
    };

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(updateScrollState);
    };

    updateScrollState();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const navItems = [
    { to: "/", icon: "globe", label: "Tout voir", end: true },
    { to: "/search", icon: "home", label: "Logements" },
    { to: "/cars", icon: "car", label: "Voitures" },
    { to: "/services", icon: "bell", label: "Services" },
  ];

  const isCarsPage = location.pathname === "/cars";
  const showSearchBar = ["/", "/search", "/cars"].includes(location.pathname);
  const isCompact = showSearchBar && isScrolled && !isSearchExpanded;

  return (
    <>
      <header
        id="hd"
        className={`site-header ${showSearchBar ? "" : "nosb"} ${isScrolled ? "scrolled" : ""} ${isCompact ? "is-compact" : ""} ${isSearchExpanded ? "is-search-expanded" : ""}`}
      >
        <div
          className="container header-inner"
          style={{
            maxWidth: "100%",
            paddingLeft: "32px",
            paddingRight: "32px",
          }}
        >
          <Link
            className="brand-logo"
            to="/"
            aria-label="tiki.ma, accueil"
            title="tiki.ma — Un clic. Une destination."
          >
            <BrandLogo variant="light" showTagline={false} size="sm" />
          </Link>

          <nav className="nav-tabs" id="tabs">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-tab-btn ${isActive ? "active" : ""}`
                }
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {isCompact && (
            <button
              type="button"
              className="header-compact-search-pill"
              onClick={() => setIsSearchExpanded(true)}
              aria-label="Déplier la barre de recherche"
            >
              <span className="compact-pill-text">
                {destinationQuery || (isCarsPage ? "Louer un véhicule" : "Rechercher une destination")}
              </span>
              <span className="compact-pill-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
            </button>
          )}

          <UserMenu />
        </div>

        {showSearchBar && (
          <div className={`header-search-collapse ${isCompact ? "collapsed" : "expanded"}`}>
            {isCarsPage ? (
              <CarSearchBar />
            ) : (
              <PropertySearchBar
                destinationQuery={destinationQuery}
                setDestinationQuery={setDestinationQuery}
                searchGuests={searchGuests}
                setSearchGuests={setSearchGuests}
                onSearchSubmit={onSearchSubmit}
              />
            )}
          </div>
        )}
      </header>

      <nav id="mtab" aria-label="Navigation mobile">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `tab ${isActive ? "on" : ""}`}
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
