import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { AuthModal } from './AuthModal';

export const Footer = ({ onOpenInfoModal }) => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [redirectTo, setRedirectTo] = useState('/dashboard');

  const handleCityClick = (city) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    navigate(`/search?q=${encodeURIComponent(city)}`);
  };

  /**
   * Navigation intelligente & contrôle d'accès vers les 5 Tableaux de bord
   */
  const handleDashboardNavigation = (targetPath, requiredRole) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 1. Si l'utilisateur n'est pas connecté => ouverture modal de connexion avec destination
    if (!isAuthenticated || !user) {
      setRedirectTo(targetPath);
      setIsAuthModalOpen(true);
      return;
    }

    // 2. Contrôle de rôle pour l'Administration
    const userRole = (user.role || '').toLowerCase();
    const isAdminTarget = targetPath.includes('/admin');

    if (isAdminTarget && userRole !== 'admin' && userRole !== 'superadmin') {
      showToast('Accès restreint : cette console est réservée aux administrateurs Tiki Maroc.', 'warning');
      return;
    }

    // 3. Navigation directe
    navigate(targetPath);
  };

  return (
    <footer className="site-footer w-full" style={{ width: '100%' }}>
      <div className="container w-full" style={{ maxWidth: '100%', width: '100%', paddingLeft: '32px', paddingRight: '32px', boxSizing: 'border-box' }}>
        {/* Bandeau Partenaire & Exploration */}
        <div className="footer-banner">
          <div className="footer-banner-copy">
            <div className="footer-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="14" height="14">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M9 12l2 2 4-4"/>
              </svg>
              <span>Plateforme Marocaine Tout-en-Un</span>
            </div>
            <h3>Voyagez, louez ou gérez vos biens en toute sérénité</h3>
            <p>Hébergements de charme, mobilité premium et conciergerie 100% vérifiée partout au Maroc.</p>
          </div>
          <div className="footer-banner-actions">
            <Link to="/search" onClick={() => window.scrollTo(0, 0)} className="footer-cta-ghost" id="footerBannerExploreBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              <span>Explorer le catalogue</span>
            </Link>
            <Link to="/owner" onClick={() => window.scrollTo(0, 0)} className="footer-cta-primary" id="footerBannerRentBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              <span>Mettre en location</span>
            </Link>
          </div>
        </div>

        {/* Grille Principale 4 Colonnes */}
        <div className="footer-top">
          {/* Colonne 1 : Marque & Destination */}
          <div className="footer-brand">
            <Link to="/" onClick={() => window.scrollTo(0, 0)} className="brand-logo footer-logo-wrap" id="footerLogo">
              <svg className="brand-logo-icon" viewBox="0 0 60 64" fill="none" style={{ width: '30px', height: '30px', flexShrink: 0 }}>
                <path d="M 30 60 C 15 44 5 32 5 21 A 25 25 0 1 1 55 21 C 55 32 45 44 30 60 Z" fill="#1451f1" />
                <path d="M 30 11 L 48 26 L 48 42 L 41 42 L 41 30 L 30 20 L 19 30 L 19 42 L 12 42 L 12 26 Z" fill="#ffffff" />
                <rect x="25.5" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
                <rect x="31" y="26" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
                <rect x="25.5" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
                <rect x="31" y="31.2" width="3.4" height="3.4" rx="0.6" fill="#ffffff" />
              </svg>
              <div className="brand-logo-text-col">
                <div className="brand-logo-name">
                  <span className="logo-tiki-dark">tiki</span><span className="logo-dot-ma-light">.ma</span>
                </div>
                <span className="footer-logo-sub">Maroc • Immobilier &amp; Mobilité</span>
              </div>
            </Link>

            <p className="footer-desc">
              Auto, immobilier et services au Maroc. Une seule plateforme pour votre séjour, votre mobilité et vos événements.
            </p>

            <div className="footer-cities" aria-label="Destinations populaires">
              {['Marrakech', 'Casablanca', 'Tanger', 'Agadir', 'Rabat'].map((city) => (
                <button
                  key={city}
                  type="button"
                  className="footer-city-chip"
                  onClick={() => handleCityClick(city)}
                >
                  {city}
                </button>
              ))}
            </div>

            <div className="footer-trust-row">
              <span className="footer-trust-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="13" height="13">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                Annonces vérifiées
              </span>
              <span className="footer-trust-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="13" height="13">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                Paiement MAD sécurisé CMI
              </span>
            </div>
          </div>

          {/* Colonne 2 : Découvrir */}
          <div className="footer-column">
            <h4>Découvrir</h4>
            <ul className="footer-links">
              <li><Link to="/search" onClick={() => window.scrollTo(0, 0)}>Logements</Link></li>
              <li><Link to="/cars" onClick={() => window.scrollTo(0, 0)}>Voitures</Link></li>
              <li><Link to="/services" onClick={() => window.scrollTo(0, 0)}>Services</Link></li>
              <li><Link to="/owner" onClick={() => window.scrollTo(0, 0)}>Mettre en location</Link></li>
              <li><Link to="/auth?mode=signup" onClick={() => window.scrollTo(0, 0)}>Créer un compte</Link></li>
            </ul>
          </div>

          {/* Colonne 3 : Propriétaires (Navigation intelligente & contrôle de rôle) */}
          <div className="footer-column">
            <h4>Propriétaires</h4>
            <ul className="footer-links">
              <li>
                <button
                  type="button"
                  onClick={() => handleDashboardNavigation('/dashboard/client', 'client')}
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left', width: '100%' }}
                >
                  <span className="footer-role-dot dot-client"></span>
                  <span>Tableau de bord Voyageur</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleDashboardNavigation('/dashboard/host-immo', 'host')}
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left', width: '100%' }}
                >
                  <span className="footer-role-dot dot-host"></span>
                  <span>Espace Hôte Immobilier</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleDashboardNavigation('/dashboard/host-auto', 'auto')}
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left', width: '100%' }}
                >
                  <span className="footer-role-dot dot-car"></span>
                  <span>Espace Loueur Auto</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleDashboardNavigation('/dashboard/mixte', 'mixte')}
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left', width: '100%' }}
                >
                  <span className="footer-role-dot dot-mixed"></span>
                  <span>Profil Mixte (3-en-1)</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleDashboardNavigation('/dashboard/admin', 'admin')}
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left', width: '100%' }}
                >
                  <span className="footer-role-dot dot-admin"></span>
                  <span>Console Administration</span>
                  <span className="footer-mini-tag">Admin</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Colonne 4 : Assistance & Coordonnées */}
          <div className="footer-column">
            <h4>Assistance</h4>
            <ul className="footer-links">
              <li>
                <Link to="/contact" onClick={() => window.scrollTo(0, 0)}>Contact</Link>
              </li>
              <li>
                <Link to="/aide" onClick={() => window.scrollTo(0, 0)}>Centre d'aide</Link>
              </li>
              <li>
                <Link to="/a-propos" onClick={() => window.scrollTo(0, 0)}>À propos</Link>
              </li>
            </ul>

            <div className="footer-contact-box">
              <a href="mailto:contact@tiki.ma" className="footer-contact-item" title="Écrire à contact@tiki.ma">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                </svg>
                <span>contact@tiki.ma</span>
              </a>
              <a href="tel:+212522000000" className="footer-contact-item" title="Appeler le +212 5 22 00 00 00">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <span>+212 5 22 00 00 00 • 7j/7</span>
              </a>
            </div>

            <div className="footer-social-row" aria-label="Réseaux sociaux Tiki.ma">
              <a href="https://instagram.com/tiki.maroc" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="Instagram" title="Instagram @tiki.maroc">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="16" height="16">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
              </a>
              <a href="https://linkedin.com/company/tiki-maroc" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="LinkedIn" title="LinkedIn Tiki Maroc">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="16" height="16">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>
                </svg>
              </a>
              <a href="https://facebook.com/tiki.maroc" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="Facebook" title="Facebook Tiki Maroc">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="16" height="16">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
              <a href="https://x.com/tiki_maroc" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="X" title="X (Twitter) @tiki_maroc">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" width="16" height="16">
                  <path d="M4 4l11.733 16h4.267l-11.733-16zM4 20l6.768-6.768M13.232 10.768L20 4"/>
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Barre Inférieure */}
        <div className="footer-bottom pb-16" style={{ paddingBottom: '76px' }}>
          <div className="footer-bottom-left">
            <p>© 2026 Tiki.ma · Tous droits réservés.</p>
            <span className="footer-status-pill">
              <span className="footer-status-dot"></span>
              Maroc (MAD)
            </span>
          </div>
          <div className="footer-bottom-links">
            <Link to="/cgu" onClick={() => window.scrollTo(0, 0)}>CGU</Link>
            <Link to="/confidentialite" onClick={() => window.scrollTo(0, 0)}>Confidentialité</Link>
          </div>
        </div>
      </div>

      {/* Modal d'Authentification Intelligente si clic non connecté */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        title="Connexion requise pour continuer"
        subtitle="Connectez-vous pour accéder à votre tableau de bord officiel"
        onSuccess={() => {
          setIsAuthModalOpen(false);
          if (redirectTo) {
            navigate(redirectTo);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
      />
    </footer>
  );
};

export default Footer;
