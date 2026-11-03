import React from 'react';
import { Link } from 'react-router-dom';

export const Footer = ({ onOpenInfoModal }) => {
  return (
    <footer>
      <div className="fg">
        <div>
          <Link to="/">
            <img src="/logo.webp" alt="tiki.ma" style={{ height: '44px', width: 'auto' }} />
          </Link>
          <p>
            Auto, immobilier et services au Maroc. Une seule plateforme pour votre
            séjour, votre mobilité et vos événements.
          </p>
        </div>

        <div>
          <h5>Découvrir</h5>
          <Link to="/search">Logements</Link>
          <Link to="/cars">Voitures</Link>
          <Link to="/services">Services</Link>
        </div>

        <div>
          <h5>Propriétaires</h5>
          <Link to="/owner">Mettre en location</Link>
          <Link to="/dashboard">Tableau de bord</Link>
          <Link to="/auth?mode=signup&role=host">Créer un compte</Link>
        </div>

        <div>
          <h5>Assistance</h5>
          <Link to="/contact">Contact</Link>
          <a href="#help" onClick={(e) => { e.preventDefault(); onOpenInfoModal('help'); }}>Centre d’aide</a>
          <a href="#about" onClick={(e) => { e.preventDefault(); onOpenInfoModal('about'); }}>À propos</a>
        </div>
      </div>

      <div className="fb">
        <span>© 2026 tiki.ma · Tous droits réservés</span>
        <span>
          <a href="#cgu" onClick={(e) => { e.preventDefault(); onOpenInfoModal('cgu'); }}>CGU</a>
          <a href="#priv" onClick={(e) => { e.preventDefault(); onOpenInfoModal('priv'); }}>Confidentialité</a>
        </span>
      </div>
    </footer>
  );
};
