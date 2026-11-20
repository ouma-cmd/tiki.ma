import React from 'react';
import { Link } from 'react-router-dom';

export const PrivacyPage = () => {
  return (
    <div className="w-full bg-[#f8fafc] min-h-screen py-10" style={{ paddingLeft: '32px', paddingRight: '32px' }}>
      <div style={{ maxWidth: '960px', margin: '0 auto', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '24px', padding: '40px', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)' }}>
        
        {/* Header */}
        <div style={{ borderBottom: '2px solid #059669', paddingBottom: '20px', marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#059669', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
            <span>🇲🇦</span>
            <span>Conformité CNDP · Loi n° 09-08</span>
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
            Politique de Confidentialité &amp; Données Personnelles
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
            Régie par le Dahir n° 1-09-15 du 22 safar 1430 (18 février 2009) portant promulgation de la loi n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel.
          </p>
        </div>

        {/* Content */}
        <div style={{ color: '#334155', fontSize: '0.92rem', lineHeight: 1.7 }}>
          
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            1. Responsable du Traitement des Données
          </h2>
          <p>
            Le responsable des traitements mis en œuvre sur la plateforme Tiki.ma est la société <strong>Tiki Maroc SARL AU</strong>, immatriculée à Casablanca sous le RC n° 584920, ayant son siège à Casablanca, Twin Center, Tour Ouest, 16ème étage.
            Pour toute question relative à la protection des données personnelles, notre Délégué à la Protection des Données (DPO) peut être contacté par email à <a href="mailto:contact@tiki.ma" style={{ color: '#1451f1', fontWeight: 600 }}>contact@tiki.ma</a>.
          </p>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            2. Données Collectées &amp; Nature des Traitements
          </h2>
          <p>
            Dans le cadre de l'exploitation des services d'intermédiation pour l'hébergement et la location automobile, Tiki.ma est amenée à collecter les catégories suivantes de données :
          </p>
          <ul>
            <li><strong>Données d'identification :</strong> nom, prénom, adresse email, numéro de téléphone portable marocain ou international.</li>
            <li><strong>Données de vérification d'identité (KYC) :</strong> copie de la Carte d'Identité Nationale (CIN), du Passeport ou du Permis de conduire (nécessaire pour la restitution du véhicule et la conformité aux fiches de police touristiques marocaines).</li>
            <li><strong>Données financières et bancaires :</strong> données de cartes bancaires traitées exclusivement par l'infrastructure sécurisée et certifiée PCI-DSS du CMI (Centre Monétique Interbancaire), coordonnées RIB marocain pour les reversements aux propriétaires.</li>
            <li><strong>Données techniques de connexion :</strong> adresses IP, journaux d'audit immuables des transactions et horodatages certifiés.</li>
          </ul>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            3. Finalités du Traitement
          </h2>
          <p>
            Les données personnelles recueillies font l'objet d'un traitement informatique destiné aux finalités exclusives suivantes :
          </p>
          <ul>
            <li>Gestion et exécution des réservations d'hébergements et de véhicules.</li>
            <li>Sécurisation des paiements et gestion du compte de cantonnement séquestre CMI.</li>
            <li>Respect des obligations légales et réglementaires marocaines (déclaration des nuitées, fiches d'hôtel, contrats de location automobile).</li>
            <li>Prévention de la fraude et sécurisation des comptes utilisateurs via authentification renforcée.</li>
          </ul>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            4. Mesures de Sécurité &amp; Confidentialité
          </h2>
          <p>
            Tiki.ma met en œuvre toutes les mesures techniques et organisationnelles appropriées afin de préserver la sécurité et la confidentialité des données personnelles :
          </p>
          <ul>
            <li>Chiffrement systématique des flux de données via le protocole SSL/TLS (HTTPS).</li>
            <li>Stockage sécurisé des pièces justificatives avec chiffrement fort AES-256.</li>
            <li>Traçabilité stricte et journal d'audit immuable consultable par les administrateurs habilités.</li>
            <li>Aucune revente ni cession de vos données personnelles à des tiers à des fins publicitaires.</li>
          </ul>

          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: '24px', marginBottom: '8px' }}>
            5. Droits d'Accès, de Rectification et d'Opposition (Loi 09-08)
          </h2>
          <p>
            Conformément aux articles 7, 8 et 9 de la loi n° 09-08, vous disposez à tout moment d'un droit d'accès, de rectification et d'opposition au traitement de vos données à caractère personnel.
            Pour exercer ces droits, vous pouvez adresser votre demande accompagnée d'une copie de votre pièce d'identité :
          </p>
          <ul>
            <li>Par voie électronique : à <a href="mailto:contact@tiki.ma" style={{ color: '#1451f1', fontWeight: 600 }}>contact@tiki.ma</a></li>
            <li>Par voie postale : à Tiki Maroc SARL AU, Twin Center Tour Ouest, 16ème étage, Bd Zerktouni, Casablanca.</li>
          </ul>
          <p>
            Une réponse vous sera adressée dans un délai maximum de trente (30) jours suivant la réception de votre demande. Vous disposez également de la faculté d'introduire une réclamation auprès de la <strong>Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)</strong> (<a href="https://www.cndp.ma" target="_blank" rel="noopener noreferrer" style={{ color: '#1451f1' }}>www.cndp.ma</a>).
          </p>

        </div>

        {/* Footer actions */}
        <div style={{ marginTop: '36px', paddingTop: '20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <Link to="/" style={{ color: '#059669', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none' }}>
            &larr; Retour à l'accueil Tiki.ma
          </Link>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/cgu" style={{ color: '#475569', fontWeight: 600, fontSize: '0.88rem', textDecoration: 'underline' }}>
              Conditions Générales d'Utilisation
            </Link>
            <Link to="/contact" style={{ color: '#475569', fontWeight: 600, fontSize: '0.88rem', textDecoration: 'underline' }}>
              Contact DPO Tiki Maroc
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PrivacyPage;
