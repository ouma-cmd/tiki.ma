import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';

export const HostGatewayPage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  return (
    <section className="pg on" id="p-host-access" style={{ maxWidth: '1100px', margin: '30px auto', padding: '0 16px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <span className="tag g" style={{ fontSize: '13px', padding: '6px 14px', marginBottom: '12px' }}>
          ✓ Espace Propriétaires & Conciergerie
        </span>
        <h1 style={{ fontSize: '38px', letterSpacing: '-1.2px', marginTop: '12px', marginBottom: '10px' }}>
          Bienvenue dans votre espace Hôte
        </h1>
        <p style={{ color: 'var(--m)', fontSize: '16px', maxWidth: '620px', margin: '0 auto' }}>
          Que vous soyez déjà partenaire Tiki ou que vous souhaitiez monétiser votre bien ou votre véhicule, choisissez votre option :
        </p>
      </div>

      {/* Two Choice Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '24px',
          marginBottom: '40px',
        }}
      >
        {/* Choice 1: Existing Host Login */}
        <div
          className="card"
          style={{
            padding: '36px 30px',
            border: '2px solid #e2e8f0',
            borderRadius: '24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.2s ease',
            background: '#ffffff',
          }}
        >
          <div>
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '18px',
                background: '#e8eefe',
                color: 'var(--r)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '28px',
                marginBottom: '20px',
              }}
            >
              <Icon name="user" />
            </div>

            <h2 style={{ fontSize: '24px', marginBottom: '12px' }}>Vous avez déjà un compte hôte ?</h2>
            <p style={{ color: 'var(--m)', lineHeight: '1.6', fontSize: '15px', marginBottom: '24px' }}>
              Connectez-vous pour accéder à votre tableau de bord, suivre vos revenus mensuels, gérer vos calendriers et valider les nouvelles réservations.
            </p>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'grid', gap: '10px', fontSize: '14px' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Accès direct au tableau de bord & KPIs</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Messagerie instantanée avec les voyageurs</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Exports comptables & virements automatiques</span>
              </li>
            </ul>
          </div>

          <button
            className="bt"
            style={{ width: '100%', padding: '14px', fontSize: '16px' }}
            onClick={() => navigate('/auth?mode=login&role=host&hideSeg=true')}
          >
            Se connecter à mon compte hôte
          </button>
        </div>

        {/* Choice 2: New Host Registration */}
        <div
          className="card"
          style={{
            padding: '36px 30px',
            border: '2px solid var(--r)',
            borderRadius: '24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
            boxShadow: '0 8px 30px rgba(19, 83, 239, 0.08)',
          }}
        >
          <div>
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '18px',
                background: 'var(--r)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontSize: '28px',
                marginBottom: '20px',
              }}
            >
              <Icon name="home" />
            </div>

            <h2 style={{ fontSize: '24px', marginBottom: '12px' }}>Nouveau propriétaire sur Tiki ?</h2>
            <p style={{ color: 'var(--m)', lineHeight: '1.6', fontSize: '15px', marginBottom: '24px' }}>
              Créez votre compte hôte en 2 minutes avec le rôle propriétaire pré-sélectionné. Publiez votre riad, villa ou véhicule sans frais d’entrée.
            </p>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'grid', gap: '10px', fontSize: '14px' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Rôle <b>« Propriétaire »</b> activé par défaut</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Commission ultra-compétitive de seulement 8%</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--r)', fontWeight: 700 }}>✓</span>
                <span>Garantie Tiki Guard jusqu’à 500 000 MAD</span>
              </li>
            </ul>
          </div>

          <button
            className="bt"
            style={{ width: '100%', padding: '14px', fontSize: '16px', background: 'var(--r)' }}
            onClick={() => navigate('/auth?mode=signup&role=host')}
          >
            Créer un compte hôte / propriétaire
          </button>
        </div>
      </div>

      {/* Simulator link card */}
      <div
        style={{
          background: '#f1f5f9',
          borderRadius: '20px',
          padding: '24px 30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <b style={{ fontSize: '17px', display: 'block', marginBottom: '4px' }}>
            Vous souhaitez d’abord calculer vos gains prévisionnels ?
          </b>
          <span style={{ color: 'var(--m)', fontSize: '14px' }}>
            Utilisez notre simulateur interactif pour estimer vos revenus selon le prix par nuit et le taux d’occupation.
          </span>
        </div>

        <button
          className="bt o"
          style={{ whiteSpace: 'nowrap' }}
          onClick={() => navigate('/owner')}
        >
          Ouvrir le simulateur de revenus →
        </button>
      </div>
    </section>
  );
};
