import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesApi } from '../services';
import { Icon } from '../components/Icons';
import { useToast, useAuth } from '../store';

export const ConciergePage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const { showToast } = useToast();
  const { isAuthenticated } = useAuth();
  const [servicesList, setServicesList] = useState(() => servicesApi.getInitial?.() || []);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Statistiques réelles des transferts depuis MySQL
  const [transferStats, setTransferStats] = useState({
    airports_count: 6,
    locations_text: '6 aéroports internationaux',
    reviews_count: 0,
    reviews_label: '',
    has_reviews: false,
    rating: '4,9',
    support_text: 'Suivi des vols en direct',
    fixed_rates: 'Tarifs fixes sans supplément',
  });

  // Chargement 100% via Axios API Client (aucun import depuis ../data)
  useEffect(() => {
    let isMounted = true;
    servicesApi.getAll()
      .then((data) => {
        if (isMounted && data) setServicesList(data);
      })
      .catch((err) => console.error('[Axios ConciergePage error]', err));

    servicesApi.getTransferStats()
      .then((res) => {
        if (isMounted && res?.data) {
          setTransferStats(res.data);
        }
      })
      .catch((err) => console.warn('[ConciergePage] Erreur transfer stats:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  const [transferForm, setTransferForm] = useState({
    airport: '',
    flightNumber: '',
    dateTime: '',
    vehicleType: 'Berline VIP (Mercedes / BMW)',
    notes: '',
  });

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferForm.airport || !transferForm.flightNumber || !transferForm.dateTime) {
      showToast('Veuillez compléter tous les champs requis');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        airport: transferForm.airport,
        flight_number: transferForm.flightNumber,
        arrival_time: transferForm.dateTime,
        vehicle_type: transferForm.vehicleType || 'Berline VIP',
        notes: transferForm.notes || null,
      };

      const res = await servicesApi.bookTransfer(payload);
      const msg = res?.message || 'Demande de transfert enregistrée avec succès.';
      showToast(msg);

      setTransferForm({
        airport: '',
        flightNumber: '',
        dateTime: '',
        vehicleType: 'Berline VIP (Mercedes / BMW)',
        notes: '',
      });

      // Redirection après confirmation
      if (isAuthenticated) {
        setTimeout(() => {
          navigate('/traveler');
        }, 1200);
      }
    } catch (err) {
      console.error('[ConciergePage] Erreur transfert:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Erreur lors de la réservation du transfert.';
      showToast(errMsg);
    } finally {
      setIsSubmitting(false);
    }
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
            <b style={{ fontSize: '16px', display: 'inline' }}>
              {transferStats.airports_count || 6} aéroports couverts
            </b>
            <br />
            <span>CMN, RAK, AGA, FEZ, TNG, RBA…</span>
          </div>
          <div>
            <Icon name="car" />{' '}
            <b style={{ fontSize: '16px', display: 'inline' }}>Flotte premium vérifiée</b>
            <br />
            <span>Mercedes, Porsche, Tesla et plus</span>
          </div>
          {transferStats.has_reviews ? (
            <div>
              <Icon name="star" />{' '}
              <b style={{ fontSize: '16px', display: 'inline' }}>
                {transferStats.rating || '4,9'}/5 · {transferStats.reviews_count} avis réels
              </b>
              <br />
              <span>Service d'accueil vérifié Tiki</span>
            </div>
          ) : (
            <div>
              <Icon name="shield" />{' '}
              <b style={{ fontSize: '16px', display: 'inline' }}>
                {transferStats.fixed_rates || 'Tarifs fixes garantis'}
              </b>
              <br />
              <span>{transferStats.support_text || 'Suivi des vols en direct'}</span>
            </div>
          )}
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
            Livraison disponible dans {transferStats.airports_count || 6} aéroports marocains. Suivi de vol en temps
            réel — votre chauffeur vous attend avec une pancarte personnalisée même en cas de retard.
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
            list="airports-list"
            placeholder="Ex: Marrakech Menara (RAK)"
            value={transferForm.airport}
            onChange={(e) => setTransferForm({ ...transferForm, airport: e.target.value })}
            required
          />
          <datalist id="airports-list">
            <option value="Aéroport Marrakech Menara (RAK)" />
            <option value="Aéroport Casablanca Mohammed V (CMN)" />
            <option value="Aéroport Agadir Al Massira (AGA)" />
            <option value="Aéroport Tanger Ibn Battouta (TNG)" />
            <option value="Aéroport Rabat-Salé (RBA)" />
            <option value="Aéroport Fès Saïss (FEZ)" />
          </datalist>

          <label>Numéro de vol</label>
          <input
            placeholder="Ex: AT 620 ou AF 1496"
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
          <select
            className="in"
            value={transferForm.vehicleType}
            onChange={(e) => setTransferForm({ ...transferForm, vehicleType: e.target.value })}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', background: '#fff' }}
          >
            <option value="Berline VIP (Mercedes / BMW)">Berline VIP (Mercedes Classe E / BMW) — 400 MAD</option>
            <option value="Van Premium (Mercedes Classe V)">Van Premium (Mercedes Classe V jusqu'à 7 places) — 650 MAD</option>
            <option value="SUV Prestige (Range Rover / Cayenne)">SUV Prestige (Range Rover / Porsche) — 650 MAD</option>
            <option value="Minibus Privé (Groupes)">Minibus Privé (Groupes 8-15 pers.) — 750 MAD</option>
          </select>

          <button
            className="bt w"
            style={{ marginTop: '18px' }}
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Réservation en cours...' : 'Réserver le transfert'}
          </button>
        </form>
      </div>
    </section>
  );
};

export { ConciergePage as ServicesPage };
