import React from 'react';
import { Link } from 'react-router-dom';

export const AboutPage = () => {
  return (
    <div className="w-full bg-[#f8fafc] min-h-screen py-10" style={{ paddingLeft: '32px', paddingRight: '32px' }}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>

        {/* Hero Section */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0a2540 0%, #0f172a 60%, #1451f1 100%)',
            borderRadius: '24px',
            padding: '56px 40px',
            color: '#ffffff',
            boxShadow: '0 20px 40px rgba(10, 37, 64, 0.2)',
            marginBottom: '40px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              fontSize: '0.82rem',
              fontWeight: 700,
              marginBottom: '20px',
            }}
          >
            <span>🇲🇦</span>
            <span>La 1ère Plateforme Hybride du Royaume du Maroc</span>
          </div>

          <h1 style={{ fontSize: '2.8rem', fontWeight: 900, margin: '0 0 16px 0', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
            À Propos de <span style={{ color: '#60a5fa' }}>Tiki.ma</span>
          </h1>

          <p style={{ fontSize: '1.15rem', color: '#e2e8f0', maxWidth: '720px', margin: '0 auto 32px', lineHeight: 1.6 }}>
            Tiki.ma réinvente le voyage, l'hébergement de prestige et la mobilité au Maroc en unifiant pour la première fois la location de riads &amp; villas, les flottes automobiles certifiées et les services de conciergerie locale sous séquestre bancaire garanti.
          </p>

          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/search"
              style={{
                background: '#1451f1',
                color: '#ffffff',
                padding: '12px 24px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.9rem',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(20, 81, 241, 0.4)',
              }}
            >
              Explorer les hébergements
            </Link>
            <Link
              to="/cars"
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                padding: '12px 24px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.9rem',
                textDecoration: 'none',
              }}
            >
              Découvrir la flotte auto
            </Link>
          </div>
        </div>

        {/* Chiffres Clés */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '40px',
          }}
        >
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#1451f1', marginBottom: '4px' }}>12 Villes</div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>Casablanca, Marrakech, Agadir, Tanger, Rabat, Fès...</div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#059669', marginBottom: '4px' }}>9 Aéroports</div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>Livraison offerte et accueil VIP aux terminaux</div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#d97706', marginBottom: '4px' }}>100% CMI</div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>Paiements sous séquestre &amp; garantie Tiki Guard</div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#7c3aed', marginBottom: '4px' }}>8,0% Fixe</div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>Commission équitable sans frais cachés</div>
          </div>
        </div>

        {/* Nos 3 Piliers */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 20px 0', letterSpacing: '-0.02em', textAlign: 'center' }}>
            Pourquoi choisir la plateforme Tiki.ma ?
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '28px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#eff6ff', color: '#1451f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', marginBottom: '16px' }}>
                🛡️
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>
                Garantie Séquestre Tiki Guard
              </h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                Votre argent est en sécurité : chaque versement est consigné sur compte séquestre certifié CMI. L'hôte ou loueur n'est rétribué qu'après validation de la conformité à votre arrivée.
              </p>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '28px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', marginBottom: '16px' }}>
                📷
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>
                Photos 100% Réelles &amp; Auditées
              </h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                Fini les mauvaises surprises. Nos équipes de modération physique vérifient les titres fonciers, les cartes grises et l'authenticité de chaque galerie photo sans filtres trompeurs.
              </p>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '28px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', marginBottom: '16px' }}>
                🤝
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>
                Interlocuteur Unique au Maroc
              </h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                Une seule réservation pour votre villa, votre SUV 4x4 et votre transfert aéroport. Une assistance francophone et arabophone dédiée disponible 7j/7 par téléphone et WhatsApp.
              </p>
            </div>
          </div>
        </div>

        {/* Cadre Juridique et Siège */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '32px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '28px',
            marginBottom: '40px',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 10px 0' }}>
              Identité Juridique &amp; Réglementation
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              Tiki Maroc SARL AU est une société de droit marocain immatriculée au Registre de Commerce de Casablanca sous le n° <strong>RC 584920</strong> (Patente : 34910283, ICE : 002938472000034).
            </p>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              La plateforme est homologuée auprès de la <strong>CNDP</strong> sous le Dahir n° 09-08 relatif à la protection des données personnelles.
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 10px 0' }}>
              Siège Social &amp; Bureaux Régionaux
            </h3>
            <p style={{ margin: '0 0 8px 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              🏢 <strong>Siège :</strong> Twin Center, Tour Ouest, 16ème étage, Bd Zerktouni, Casablanca.
            </p>
            <p style={{ margin: '0 0 8px 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              📍 <strong>Pôles opérationnels :</strong> Marrakech (Guéliz), Agadir (Marina), Tanger (City Center).
            </p>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              📞 <strong>Standard National :</strong> +212 5 22 00 00 00 (7j/7 de 8h à 22h).
            </p>
          </div>
        </div>

        {/* CTA Devenir Partenaire */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1451f1 0%, #1e40af 100%)',
            borderRadius: '20px',
            padding: '36px',
            color: '#ffffff',
            textAlign: 'center',
          }}
        >
          <h3 style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0 0 10px 0' }}>
            Vous possédez un bien ou une flotte automobile au Maroc ?
          </h3>
          <p style={{ fontSize: '0.95rem', color: '#e0e7ff', maxWidth: '600px', margin: '0 auto 24px', lineHeight: 1.5 }}>
            Rejoignez le réseau Tiki.ma et bénéficiez de notre commission ultra-compétitive de 8%, du séquestre sécurisé CMI et d'une visibilité nationale auprès des voyageurs premium.
          </p>
          <Link
            to="/owner"
            style={{
              background: '#ffffff',
              color: '#1451f1',
              padding: '12px 28px',
              borderRadius: '12px',
              fontWeight: 800,
              fontSize: '0.9rem',
              textDecoration: 'none',
              display: 'inline-block',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.2)',
            }}
          >
            Mettre mes biens en location
          </Link>
        </div>

      </div>
    </div>
  );
};

export default AboutPage;
