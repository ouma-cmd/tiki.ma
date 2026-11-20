import React from 'react';
import { Link } from 'react-router-dom';

export const TermsPage = () => {
  return (
    <div className="w-full bg-[#f8fafc] min-h-screen py-10" style={{ paddingLeft: '32px', paddingRight: '32px' }}>
      <div style={{ maxWidth: '960px', margin: '0 auto', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '24px', padding: '40px', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)' }}>
        
        {/* Header */}
        <div style={{ borderBottom: '2px solid #1451f1', paddingBottom: '20px', marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#1451f1', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
            <span>🇲🇦</span>
            <span>Réglementation Officielle · Royaume du Maroc</span>
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
            Conditions Générales d'Utilisation (CGU)
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
            Dernière mise à jour légale : 16 novembre 2026 · Conforme à la loi n° 31-08 et au Dahir formant Code des Obligations et des Contrats (D.O.C.)
          </p>
        </div>

        {/* Content Articles */}
        <div style={{ color: '#334155', fontSize: '0.92rem', lineHeight: 1.7 }}>
          
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 1 · Identification de la Plateforme &amp; Objet
          </h2>
          <p>
            Le site web et l'application <strong>Tiki.ma</strong> sont édités et exploités par la société <strong>Tiki Maroc SARL AU</strong>, société à responsabilité limitée d'associé unique au capital social de 500 000 MAD, dont le siège social est situé à Casablanca (Twin Center, Tour Ouest, 16ème étage), immatriculée au Registre de Commerce de Casablanca sous le numéro <strong>RC 584920</strong> (Patente : 34910283, ICE : 002938472000034).
          </p>
          <p>
            Les présentes Conditions Générales d'Utilisation régissent de plein droit l'accès et l'utilisation de la plateforme numérique Tiki.ma par tout utilisateur, qu'il intervienne en qualité de Voyageur / Locataire (« Client ») ou en qualité de Prestataire Partenaire (« Hôte Immobilier » ou « Loueur Automobile »).
          </p>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 2 · Rôle d'Intermédiation &amp; Garantie Séquestre CMI
          </h2>
          <p>
            Tiki.ma opère en qualité de plateforme technologique d'intermédiation de confiance. Conformément aux dispositions de l'agrément bancaire du <strong>Centre Monétique Interbancaire (CMI)</strong>, l'intégralité des règlements financiers effectués lors de la réservation est conservée sur un compte bancaire de cantonnement (« Compte Séquestre ») dédié et sécurisé.
          </p>
          <p>
            Les fonds séquestrés ne sont débloqués et versés au Partenaire (déduction faite de la commission de service de 8%) que vingt-quatre (24) heures après le check-in effectif et contradictoire du Voyageur, garantissant l'adéquation parfaite entre la prestation réservée et la réalité constatée sur place.
          </p>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 3 · Tarification &amp; Commission de la Plateforme (8,0%)
          </h2>
          <p>
            Tous les tarifs affichés sur Tiki.ma sont stipulés en <strong>Dirhams Marocains (MAD)</strong> toutes taxes comprises (TTC).
            Conformément au modèle économique certifié de la plateforme :
          </p>
          <ul>
            <li>La commission Tiki.ma est strictement fixée à <strong>8,0% fixe</strong> prélevée sur le montant brut des prestations réservées.</li>
            <li>Aucun frais caché, commission variable ou majoration non déclarée n'est imputé au voyageur ni au partenaire.</li>
            <li>Les états financiers consolidés et attestations de chiffre d'affaires sont accessibles en temps réel dans l'espace gestionnaire.</li>
          </ul>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 4 · Dépôt de Garantie (Caution) &amp; États des Lieux
          </h2>
          <p>
            Pour les locations automobiles et certains hébergements de prestige, un dépôt de garantie (caution) peut être requis.
            Cette caution est formalisée par une empreinte bancaire non débitée auprès du CMI. L'état des lieux d'entrée et de sortie est effectué contradictoirement via l'outil digital Tiki.ma avec relevé kilométrique, niveau de carburant et photos horodatées. À défaut de dégradation constatée lors de la restitution, l'empreinte de caution est levée sans délai sous 72 heures ouvrées.
          </p>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 5 · Politique d'Annulation &amp; Arbitrage des Litiges
          </h2>
          <p>
            En cas d'annulation effectuée plus de quarante-huit (48) heures avant la date prévue du début de la prestation, le Voyageur bénéficie d'un remboursement intégral du montant engagé.
          </p>
          <p>
            En cas de litige relatif à l'insalubrité d'un hébergement, à l'indisponibilité d'un véhicule ou à une non-conformité grave, le service de médiation <strong>Tiki Guard</strong> intervient sous vingt-quatre (24) heures pour arbitrer le différend et procéder, le cas échéant, au relogement d'urgence ou au remboursement des sommes séquestrées.
          </p>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 6 · Obligations des Prestataires Partenaires
          </h2>
          <p>
            Tout propriétaire ou gestionnaire de flotte publiant sur Tiki.ma s'engage expressément à :
          </p>
          <ul>
            <li>Fournir des justificatifs d'identité et de propriété vérifiables (Titre foncier, Registre du Commerce, Cartes grises, Attestations d'assurance tous risques).</li>
            <li>Ne publier que des visuels récents et fidèles sans filtres trompeurs (charte « Photos Réelles »).</li>
            <li>Respecter les réglementations marocaines applicables à l'hébergement touristique et au transport de personnes.</li>
          </ul>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            Article 7 · Droit Applicable &amp; Juridiction Compétente
          </h2>
          <p>
            Les présentes Conditions Générales d'Utilisation sont exclusivement régies par le <strong>Droit Marocain</strong>.
            En cas de contestation ou de litige persistant après épuisement des voies de conciliation amiable, compétence expresse et exclusive est attribuée aux tribunaux compétents de <strong>Casablanca</strong>.
          </p>

        </div>

        {/* Footer actions */}
        <div style={{ marginTop: '36px', paddingTop: '20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <Link to="/" style={{ color: '#1451f1', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none' }}>
            &larr; Retour à l'accueil Tiki.ma
          </Link>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/confidentialite" style={{ color: '#475569', fontWeight: 600, fontSize: '0.88rem', textDecoration: 'underline' }}>
              Politique de Confidentialité (CNDP)
            </Link>
            <Link to="/contact" style={{ color: '#475569', fontWeight: 600, fontSize: '0.88rem', textDecoration: 'underline' }}>
              Contacter le support juridique
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default TermsPage;
