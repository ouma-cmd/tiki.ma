import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Icon } from "./Icons";
import { BrandLogo } from "./BrandLogo";
import { UserMenu } from "./UserMenu";
import { MAIN_NAV_ITEMS } from "../data/navigation";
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

  const navItems = MAIN_NAV_ITEMS;

  const isCarsPage = location.pathname === "/cars";
  const showSearchBar = ["/", "/search", "/cars"].includes(location.pathname);
  const isCompact = showSearchBar && isScrolled && !isSearchExpanded;

  return (
    <>
      <header
        id="hd"
        className={`site-header z-40 bg-white overflow-x-clip ${showSearchBar ? "" : "nosb"} ${isScrolled ? "scrolled" : ""} ${isCompact ? "is-compact" : ""} ${isSearchExpanded ? "is-search-expanded" : ""}`}
      >
        <div className="container header-inner w-full max-w-full overflow-x-clip flex items-center justify-between gap-3 h-16 px-4 lg:px-6">
          <Link
            className="brand-logo shrink-0"
            to="/"
            aria-label="tiki.ma, accueil"
            title="tiki.ma — Un clic. Une destination."
          >
            <BrandLogo variant="light" showTagline={false} size="sm" />
          </Link>

          <div className="header-center-cluster flex items-center justify-center gap-2 lg:gap-3 min-w-0 flex-1">
            <nav className="nav-tabs hidden md:flex items-center gap-1 lg:gap-2 overflow-x-auto no-scrollbar min-w-0" id="tabs">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `nav-tab-btn whitespace-nowrap shrink-0 ${isActive ? "active" : ""}`
                  }
                >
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
                  <span className={isCompact ? "hidden xl:inline" : ""}>{item.label}</span>
                </NavLink>
              ))}
            </nav>

            {showSearchBar && isCompact && (
              <button
                type="button"
                className="header-compact-search-pill header-compact-inline hidden lg:inline-flex max-w-md w-full rounded-full border shadow-sm"
                onClick={() => setIsSearchExpanded(true)}
                aria-label="Déplier la barre de recherche"
              >
                <span className="compact-pill-text min-w-0 truncate">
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
          </div>

          <UserMenu />
        </div>

        {showSearchBar && isCompact && (
          <div className="header-mobile-compact-row lg:hidden mt-2">
            <button
              type="button"
              className="header-compact-search-pill max-w-xl w-full mx-auto rounded-full border shadow-sm"
              onClick={() => setIsSearchExpanded(true)}
              aria-label="Déplier la barre de recherche"
            >
              <span className="compact-pill-text min-w-0 truncate">
                {destinationQuery || (isCarsPage ? "Louer un véhicule" : "Rechercher une destination")}
              </span>
              <span className="compact-pill-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
            </button>
          </div>
        )}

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
    </>
  );
};
