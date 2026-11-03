import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';

export const UserMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleNav = (to) => {
    setIsOpen(false);
    navigate(to);
  };

  return (
    <div className="rt" ref={menuRef}>
      <Link className="host" to="/host-access" onClick={() => setIsOpen(false)}>
        Devenir hôte
      </Link>

      <button
        className="ci"
        aria-label="Compte"
        onClick={() => {
          handleNav(isAuthenticated ? '/dashboard' : '/auth?mode=login&role=traveler');
        }}
        title={isAuthenticated ? `Connecté: ${user?.name || user?.email}` : 'Connexion'}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill={isAuthenticated ? 'var(--r)' : 'none'}
          stroke={isAuthenticated ? 'var(--r)' : 'currentColor'}
          strokeWidth="1.8"
        >
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" />
          <circle cx="12" cy="10" r="3.5" />
          <path d="M5.5 19c1.5-3 4-4 6.5-4s5 1 6.5 4" />
        </svg>
      </button>

      <button
        className="ci"
        aria-label="Menu"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {isOpen && (
        <div className="mn on">
          {isAuthenticated ? (
            <>
              <div style={{ padding: '12px 20px', borderBottom: '1px solid #eee', background: 'var(--g)' }}>
                <b style={{ display: 'block', fontSize: '15px' }}>{user?.name || user?.email}</b>
                <small style={{ color: 'var(--m)', fontSize: '12px' }}>{user?.email}</small>
              </div>
              <button type="button" onClick={() => handleNav('/dashboard')}>
                Tableau de bord
              </button>
              <button type="button" onClick={() => handleNav('/book')}>
                Mes réservations
              </button>
              <button type="button" onClick={() => handleNav('/host-access')}>
                Espace Hôte & Propriétaire
              </button>
              <button type="button" onClick={() => handleNav('/cars')}>
                Conciergerie auto
              </button>
              <button type="button" onClick={() => handleNav('/contact')}>
                Contact et aide
              </button>
              <hr />
              <button
                type="button"
                style={{ color: '#c0143f' }}
                onClick={() => {
                  setIsOpen(false);
                  logout();
                  showToast('Déconnexion réussie');
                  navigate('/');
                }}
              >
                Se déconnecter
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => handleNav('/auth?mode=login&role=traveler')}>
                Connexion
              </button>
              <button type="button" onClick={() => handleNav('/auth?mode=signup&role=host')}>
                S’inscrire
              </button>
              <hr />
              <button type="button" onClick={() => handleNav('/host-access')}>
                Espace Hôte & Propriétaire
              </button>
              <button type="button" onClick={() => handleNav('/dashboard')}>
                Tableau de bord
              </button>
              <button type="button" onClick={() => handleNav('/book')}>
                Mes réservations
              </button>
              <button type="button" onClick={() => handleNav('/cars')}>
                Conciergerie auto
              </button>
              <button type="button" onClick={() => handleNav('/contact')}>
                Contact et aide
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
