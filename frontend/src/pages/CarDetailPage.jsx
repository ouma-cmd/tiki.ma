import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fmt } from '../data/constants';
import { carsApi, reviewsApi } from '../services';
import { DatePicker } from '../components/DatePicker';
import { useToast, useFavorites } from '../store';

export const CarDetailPage = ({ car: propCar, navigate: customNavigate, onOpenLightbox }) => {
  const routerNavigate = useNavigate();
  const navigate = customNavigate || routerNavigate;
  const { id } = useParams();

  const [car, setCar] = useState(
    () => propCar || (id ? carsApi.getInitial?.().find((c) => String(c.id) === String(id)) : carsApi.getInitial?.()[0]) || null
  );
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  // Récupération du véhicule et des avis via Axios API Client (100% sans import data)
  useEffect(() => {
    let isMounted = true;
    const targetId = id || (propCar && propCar.id) || 1;

    setLoading(true);
    Promise.all([
      carsApi.getById(targetId),
      reviewsApi.getCarReviews(targetId),
    ])
      .then(([carData, reviewsData]) => {
        if (isMounted) {
          if (carData) setCar(carData);
          if (reviewsData) setReviews(reviewsData);
        }
      })
      .catch((err) => console.error('[Axios CarDetailPage error]', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, propCar]);

  const { showToast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [pickupDate, setPickupDate] = useState(car?.carStartDate || '2026-11-13');
  const [returnDate, setReturnDate] = useState(car?.carEndDate || '2026-11-18');
  const [pickupLocation, setPickupLocation] = useState(
    car?.selectedAgency && car.selectedAgency !== 'Toutes les agences'
      ? car.selectedAgency
      : 'Aéroport Marrakech Menara (RAK)'
  );

  useEffect(() => {
    if (car?.carStartDate) setPickupDate(car.carStartDate);
    if (car?.carEndDate) setReturnDate(car.carEndDate);
    if (car?.selectedAgency && car.selectedAgency !== 'Toutes les agences') {
      setPickupLocation(car.selectedAgency);
    }
  }, [car]);

  if (loading && !car) {
    return (
      <section className="pg on" id="p-car-detail" style={{ padding: '80px 0', textAlign: 'center' }}>
        <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--r)' }}>
          Chargement du véhicule via API (Axios)...
        </div>
      </section>
    );
  }

  if (!car) {
    return (
      <section className="pg on" id="p-car-detail" style={{ padding: '40px 0', textAlign: 'center' }}>
        <h2>Aucun véhicule sélectionné</h2>
        <p style={{ margin: '16px 0', color: 'var(--m)' }}>
          Veuillez choisir une voiture depuis le catalogue.
        </p>
        <button className="bt" onClick={() => navigate('/cars')}>
          Retour aux véhicules
        </button>
      </section>
    );
  }

  const fav = isFavorite(`car-${car.id}`);

  // Calculate days difference
  const days = useMemo(() => {
    if (!pickupDate || !returnDate) return 5;
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff || 5);
  }, [pickupDate, returnDate]);

  const basePrice = (car.pricePerDay || 350) * days;
  const serviceFee = Math.round(basePrice * 0.1);
  const tva = Math.round((basePrice + serviceFee) * 0.1);
  const totalPrice = basePrice + serviceFee + tva;

  const handleBookCar = () => {
    showToast(
      `Réservation confirmée pour la ${car.brand} ${car.model} (${days} jours) — notre équipe vous contacte.`
    );
    navigate('/dashboard');
  };

  // Liste des photos réelles du véhicule (aucune fausse photo injectée)
  const carPhotosList = useMemo(() => {
    let list = [];
    if (car?.photos && Array.isArray(car.photos) && car.photos.length > 0) {
      list = car.photos
        .map((p) => (typeof p === 'string' ? p : p?.url))
        .filter(Boolean);
    } else if (car?.photo) {
      list = [car.photo];
    } else if (car?.image) {
      list = [car.image];
    }
    return list;
  }, [car]);

  const reviewBreakdowns = reviews.length > 0 ? reviews : (car.reviews || []);

  return (
    <section className="pg on" id="p-car-detail">
      {/* Breadcrumbs matching PropertyDetailPage */}
      <p style={{ color: 'var(--m)', marginTop: '18px' }}>
        <a
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer', textDecoration: 'none' }}
        >
          Accueil
        </a>{' '}
        ›{' '}
        <a
          onClick={() => navigate('/cars')}
          style={{ cursor: 'pointer', textDecoration: 'none' }}
        >
          Voitures
        </a>{' '}
        › <b>{car.brand} {car.model}</b>
      </p>

      {/* Galerie photos 100% authentique au véhicule */}
      {carPhotosList.length === 0 ? (
        <div
          style={{
            height: '240px',
            borderRadius: '24px',
            background: 'linear-gradient(135deg, #1e293b, #0f172a)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            margin: '18px 0',
            fontSize: '18px',
            fontWeight: 600,
          }}
        >
          🚗 {car.brand} {car.model} — Flotte Tiki Mobility
        </div>
      ) : carPhotosList.length === 1 ? (
        <div
          style={{
            height: '420px',
            borderRadius: '24px',
            overflow: 'hidden',
            margin: '18px 0',
            position: 'relative',
            cursor: 'pointer',
          }}
          onClick={() => onOpenLightbox && onOpenLightbox(car, 0)}
          title="Cliquer pour afficher la photo"
        >
          <img
            src={carPhotosList[0]}
            alt={`${car.brand} ${car.model}`}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            loading="eager"
          />
        </div>
      ) : carPhotosList.length === 2 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            height: '400px',
            borderRadius: '24px',
            overflow: 'hidden',
            margin: '18px 0',
          }}
        >
          {carPhotosList.map((photoUrl, idx) => (
            <div
              key={idx}
              style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => onOpenLightbox && onOpenLightbox(car, idx)}
            >
              <img
                src={photoUrl}
                alt={`${car.brand} ${car.model} - Photo ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="gal">
          {carPhotosList.slice(0, 5).map((photoUrl, idx) => (
            <div
              key={idx}
              style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => onOpenLightbox && onOpenLightbox(car, idx)}
              title="Cliquer pour afficher la galerie"
            >
              <img
                src={photoUrl}
                alt={`${car.brand} ${car.model} - Photo ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              {idx === Math.min(4, carPhotosList.length - 1) && carPhotosList.length > 5 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenLightbox) {
                      onOpenLightbox(car, 0);
                    } else {
                      showToast(`Galerie : ${carPhotosList.length} photos`);
                    }
                  }}
                >
                  Voir {carPhotosList.length} photos
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main content + Booking Widget exactly matching PropertyDetailPage */}
      <div className="pb">
        <div>
          <span className="tag">Voiture</span>{' '}
          <span className="tag">{car.brand}</span>{' '}
          <span className="tag g">✓ Flotte vérifiée Tiki</span>

          <h1 style={{ fontSize: '34px', letterSpacing: '-1px', margin: '12px 0 6px' }}>
            {car.brand} {car.model}
          </h1>

          <p>
            ★ <b>{String(car.rating || 4.9).replace('.', ',')}</b> · {car.reviewsCount || 86} avis · {car.specs}
          </p>

          {/* Badges de caractéristiques clés - Centrage parfait vertical & horizontal */}
          <div className="car-badges-row">
            <span className="car-badge-pill">
              <span style={{ fontSize: '15px' }}>👥</span>
              <span>{car.seats ? `${car.seats} places` : '7 places'}</span>
            </span>
            <span className="car-badge-pill">
              <span style={{ fontSize: '15px' }}>⛽</span>
              <span>{car.fuel || 'Diesel'}</span>
            </span>
            <span className="car-badge-pill">
              <span style={{ fontSize: '15px' }}>⚙️</span>
              <span>{car.engine || car.specs?.split('·')[2]?.trim() || car.transmission || 'V6 biturbo'}</span>
            </span>
            <span className="car-badge-pill">
              <span style={{ fontSize: '15px' }}>🧳</span>
              <span>{car.luggage || '5 valises'}</span>
            </span>
          </div>

          {/* Grille des caractéristiques techniques - Centrage parfait vertical & horizontal */}
          <div className="stats car-specs-box">
            <div className="car-spec-item">
              <b>{car.seats ? `${car.seats} places` : '7 places'}</b>
              <span>Capacité</span>
            </div>

            <div className="car-spec-item">
              <b>{car.fuel || 'Diesel'}</b>
              <span>Carburant</span>
            </div>

            <div className="car-spec-item">
              <b>{car.engine || car.specs?.split('·')[2]?.trim() || car.transmission || 'V6 biturbo'}</b>
              <span>Motorisation</span>
            </div>

            <div className="car-spec-item">
              <b>{car.luggage || '5 valises'}</b>
              <span>Volume coffre</span>
            </div>
          </div>

          <p style={{ fontSize: '16px', color: '#444' }}>
            {car.description ||
              'Véhicule de dernière génération maintenu selon les standards constructeur les plus stricts. Nettoyage complet et désinfection avant chaque remise de clés.'}
          </p>

          <h3 style={{ marginTop: '26px' }}>Équipements</h3>
          <div className="am">
            {(car.features || [
              'Climatisation automatique',
              'Régulateur de vitesse',
              'Apple CarPlay & Android Auto',
              'Caméra de recul',
            ]).map((item) => (
              <span key={item}>✓ {item}</span>
            ))}
            <span>✓ Kilométrage illimité</span>
            <span>✓ Assistance 24h/7j incluse</span>
          </div>

          <h3>Avis voyageurs</h3>
          {reviewBreakdowns.map((item) => (
            <div key={item.label} className="rb">
              <span>{item.label}</span>
              <i>
                <u style={{ width: `${item.score}%` }}></u>
              </i>
              <b>{(item.score / 20).toFixed(2).replace('.', ',')}</b>
            </div>
          ))}
        </div>

        {/* Right Column: Sticky Booking Widget & Concierge Card matching PropertyDetailPage */}
        <div className="pb-sidebar">
          <div className="bw">
            <p style={{ fontSize: '22px' }}>
              <b>{fmt(car.pricePerDay)} MAD</b> <small>/ jour</small>
            </p>
            <small style={{ color: 'var(--m)' }}>
              ★ {String(car.rating || 4.9).replace('.', ',')} · {car.reviewsCount || 86} avis
            </small>

            {/* Date Inputs matching PropertyDetailPage */}
            <div className="dt">
              <DatePicker
                variant="cell"
                label="Début"
                value={pickupDate}
                onChange={setPickupDate}
                minDate={new Date().toISOString().split('T')[0]}
              />
              <DatePicker
                variant="cell"
                label="Fin"
                value={returnDate}
                onChange={setReturnDate}
                minDate={pickupDate || new Date().toISOString().split('T')[0]}
              />
            </div>

            <select
              className="in"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
            >
              <option>Aéroport Marrakech Menara (RAK)</option>
              <option>Aéroport Mohammed V Casablanca (CMN)</option>
              <option>Aéroport Agadir Al Massira (AGA)</option>
              <option>Aéroport Tanger Ibn Battouta (TNG)</option>
              <option>Livraison à l'hôtel / Riad</option>
            </select>

            {/* Price breakdown matching PropertyDetailPage */}
            <div id="tot" style={{ margin: '14px 0' }}>
              <div className="ln">
                <span>
                  {fmt(car.pricePerDay)} × {days} jour{days > 1 ? 's' : ''}
                </span>
                <span>{fmt(basePrice)} MAD</span>
              </div>
              <div className="ln">
                <span>Assurance tous risques Tiki</span>
                <span>Inclus (0 MAD)</span>
              </div>
              <div className="ln">
                <span>Frais de service Tiki</span>
                <span>{fmt(serviceFee)} MAD</span>
              </div>
              <div className="ln">
                <span>TVA (10%)</span>
                <span>{fmt(tva)} MAD</span>
              </div>
              <div className="ln t">
                <span>Total</span>
                <span>{fmt(totalPrice)} MAD</span>
              </div>
            </div>

            <button className="bt w" onClick={handleBookCar}>
              Réserver maintenant
            </button>

            <button
              className="bt o w"
              style={{ marginTop: '8px' }}
              onClick={(e) => {
                toggleFavorite(`car-${car.id}`, e);
                showToast(fav ? 'Retiré des favoris' : 'Ajouté à vos favoris !');
              }}
            >
              {fav ? '♥ Enregistré dans les favoris' : '♡ Sauvegarder'}
            </button>

            <p
              style={{
                textAlign: 'center',
                color: 'var(--m)',
                fontSize: '12px',
                marginTop: '8px',
              }}
            >
              Vous ne serez pas débité maintenant
            </p>

            {/* Concierge Mobility Card matching Karim host card */}
            <div className="hm" style={{ marginTop: '14px' }}>
              <div className="av">TK</div>
              <div>
                <b style={{ display: 'block' }}>Conciergerie Auto Tiki</b>
                <small style={{ color: 'var(--m)' }}>Flotte certifiée · Support 24/7</small>
              </div>
              <button
                className="bt o"
                style={{ marginLeft: 'auto', padding: '8px 14px' }}
                onClick={() => showToast('Message envoyé à la conciergerie auto')}
              >
                Contacter
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
