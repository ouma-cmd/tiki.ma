import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fmt } from '../data/constants';

export const OwnerPage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [pricePerNight, setPricePerNight] = useState(800);
  const [nightsPerMonth, setNightsPerMonth] = useState(18);

  const estimatedMonthlyRevenue = Math.round(pricePerNight * nightsPerMonth * 0.92);

  return (
    <section className="pg on" id="p-owner">
      {/* Banner + Calculator */}
      <div className="ban">
        <div>
          <h1>Monétisez votre bien ou votre véhicule</h1>
          <p>
            Rejoignez 3 200 propriétaires qui génèrent des revenus avec Tiki —
            commission transparente de seulement 8%.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="bt" onClick={() => navigate('/auth?mode=signup&role=host')}>
              Mettre en location
            </button>
            <button
              className="bt o"
              onClick={() => navigate('/host-access')}
            >
              Espace Propriétaire
            </button>
          </div>
        </div>

        {/* Live Revenue Calculator */}
        <div className="calc">
          <b>Estimez vos revenus mensuels</b>

          <p style={{ margin: '14px 0 4px' }}>
            Prix / nuit (MAD) : <b id="po">{fmt(pricePerNight)}</b>
          </p>
          <input
            type="range"
            id="ps"
            min="200"
            max="5000"
            step="50"
            value={pricePerNight}
            onChange={(e) => setPricePerNight(+e.target.value)}
          />

          <p style={{ margin: '10px 0 4px' }}>
            Nuits louées / mois : <b id="no">{nightsPerMonth}</b>
          </p>
          <input
            type="range"
            id="ns"
            min="1"
            max="30"
            value={nightsPerMonth}
            onChange={(e) => setNightsPerMonth(+e.target.value)}
          />

          <div className="res">
            <div>
              Revenu estimé / mois
              <br />
              <small style={{ fontWeight: 400 }}>après commission Tiki 8%</small>
            </div>
            <b id="ro">{fmt(estimatedMonthlyRevenue)} MAD</b>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="st" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: '20px' }}>
        <div>
          <b>3 200+</b>
          <span>Propriétaires actifs</span>
        </div>
        <div>
          <b>92%</b>
          <span>Taux d’occupation</span>
        </div>
        <div>
          <b>18 000</b>
          <span>Revenu moy. MAD/mois</span>
        </div>
        <div>
          <b>8%</b>
          <span>Commission seulement</span>
        </div>
      </div>

      {/* Onboarding steps */}
      <div className="g4" id="steps">
        <div className="card">
          <div className="ic">1</div>
          <h4>Créez votre annonce</h4>
          <p>
            Outil guidé pas à pas : photos, description, équipements. En ligne en
            moins de 15 minutes.
          </p>
        </div>
        <div className="card">
          <div className="ic">2</div>
          <h4>Fixez vos tarifs</h4>
          <p>
            Notre algorithme suggère le prix optimal selon la saisonnalité et la
            concurrence locale.
          </p>
        </div>
        <div className="card">
          <div className="ic">3</div>
          <h4>Accueillez et gérez</h4>
          <p>
            Messagerie intégrée, calendrier de disponibilités et check-in simplifié
            depuis l’app.
          </p>
        </div>
        <div className="card">
          <div className="ic">4</div>
          <h4>Encaissez vos revenus</h4>
          <p>
            Virements bancaires dès le lendemain du check-in. Suivi en temps réel.
          </p>
        </div>
      </div>
    </section>
  );
};
