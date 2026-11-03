import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesApi } from '../services';
import { Icon } from '../components/Icons';
import { useToast } from '../store';

export const ConciergePage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const { showToast } = useToast();
  const [servicesList, setServicesList] = useState(() => servicesApi.getInitial?.() || []);

  // Chargement 100% via Axios API Client (aucun import depuis ../data)
  useEffect(() => {
    let isMounted = true;
    servicesApi.getAll()
      .then((data) => {
        if (isMounted && data) setServicesList(data);
      })
      .catch((err) => console.error('[Axios ConciergePage error]', err));
    return () => {
      isMounted = false;
    };
  }, []);
  const [transferForm, setTransferForm] = useState({
    airport: '',
    flightNumber: '',
    dateTime: '',
    vehicleType: '',
  });

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    if (!transferForm.airport || !transferForm.flightNumber || !transferForm.dateTime) {
      showToast('Veuillez compléter les champs signalés');
      return;
    }
    showToast('Transfert réservé, confirmation envoyée par email');
    setTransferForm({
      airport: '',
      flightNumber: '',
      dateTime: '',
      vehicleType: '',
    });
  };

  return (
    <section className="pg on" id="p-auto">
      {/* Banner */}
      <div className="ban">
        <div>
          <h1>Conciergerie automobile premium</h1>
          <p>
            Votre mobilité haut de gamme intégrée à votre séjour. Voitures,
            chauffeurs, transferts et circuits touristiques — tout depuis Tiki.
          </p>
          <button
            className="bt"
            onClick={() => {
              const el = document.getElementById('apt');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Réserver un service
          </button>
        </div>

        <div className="st" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <Icon name="plane" />{' '}
            <b style={{ fontSize: '16px', display: 'inline' }}>9 aéroports couverts</b>
            <br />
            <span>CMN, RAK, AGA, FEZ, TNG…</span>
          </div>
          <div>
            <Icon name="car" />{' '}
            <b style={{ fontSize: '16px', display: 'inline' }}>Flotte premium vérifiée</b>
            <br />
            <span>Mercedes, Porsche, Tesla et plus</span>
          </div>
          <div>
            <Icon name="star" />{' '}
            <b style={{ fontSize: '16px', display: 'inline' }}>4,9/5 · +2 400 avis</b>
            <br />
            <span>Service noté 5 étoiles</span>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="g4" id="svc" style={{ marginTop: '28px' }}>
        {servicesList.map((s) => (
          <div key={s.id} className="card">
            <div className="ic">
              <Icon name={s.icon} />
            </div>
            <h4>{s.title}</h4>
            <p>{s.description}</p>
            <p style={{ margin: '10px 0' }}>
              <b style={{ color: 'var(--t)' }}>{s.price}</b>
            </p>
            <button
              className="bt o"
              onClick={() => {
                if (s.title.startsWith('Événements')) {
                  navigate('/contact');
                } else {
                  const el = document.getElementById('apt');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              {s.title.startsWith('Événements') ? 'Nous contacter' : 'Réserver'}
            </button>
          </div>
        ))}
      </div>

      {/* Airport Transfer Reservation Card */}
      <div
        className="card apt-card"
        id="apt"
      >
        <div>
          <div style={{ fontSize: '44px' }}>
            <Icon name="plane" />
          </div>
          <h2 style={{ margin: '12px 0 6px', fontSize: '28px' }}>
            Réservez votre transfert aéroport
          </h2>
          <p style={{ color: 'var(--m)', margin: '10px 0 16px' }}>
            Livraison disponible dans 9 aéroports marocains. Suivi de vol en temps
            réel — on vous attend même si votre avion a du retard.
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="tag g">✓ Suivi vol temps réel</span>
            <span className="tag g">✓ Attente gratuite 45 min</span>
            <span className="tag g">✓ Wifi embarqué</span>
            <span className="tag g">✓ Eau fraîche offerte</span>
          </div>
        </div>

        <form className="f" onSubmit={handleTransferSubmit}>
          <label>Aéroport d’arrivée</label>
          <input
            placeholder="Marrakech Menara (RAK)"
            value={transferForm.airport}
            onChange={(e) => setTransferForm({ ...transferForm, airport: e.target.value })}
            required
          />

          <label>Numéro de vol</label>
          <input
            placeholder="AT 620"
            value={transferForm.flightNumber}
            onChange={(e) => setTransferForm({ ...transferForm, flightNumber: e.target.value })}
            required
          />

          <label>Date et heure d’arrivée</label>
          <input
            type="datetime-local"
            value={transferForm.dateTime}
            onChange={(e) => setTransferForm({ ...transferForm, dateTime: e.target.value })}
            required
          />

          <label>Type de véhicule</label>
          <input
            placeholder="Berline / SUV / Van"
            value={transferForm.vehicleType}
            onChange={(e) => setTransferForm({ ...transferForm, vehicleType: e.target.value })}
          />

          <button className="bt w" style={{ marginTop: '18px' }} type="submit">
            Réserver le transfert
          </button>
        </form>
      </div>
    </section>
  );
};

export { ConciergePage as ServicesPage };
