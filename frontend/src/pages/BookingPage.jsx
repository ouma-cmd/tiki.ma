import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { Icon } from '../components/Icons';
import { bookingsApi } from '../services';
import { useBooking as useReservation, useToast } from '../store';

export const BookingPage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const {
    selectedProperty: prop,
    guestsCount,
    nights,
    pricing,
    airportTransfer,
    setAirportTransfer,
    carRental,
    setCarRental,
    travelerInfo,
    setTravelerInfo,
    confirmReservation,
    bookingRef,
  } = useReservation();

  const { showToast } = useToast();
  const [currentStep, setCurrentStep] = useState(2); // 2: info, 3: payment, 4: confirmation

  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
  });

  if (!prop) {
    return (
      <section className="pg on" id="p-book" style={{ padding: '40px 0' }}>
        <p>Veuillez sélectionner un logement à réserver.</p>
        <button className="bt" onClick={() => navigate('/search')}>
          Explorer les logements
        </button>
      </section>
    );
  }

  const colors = PROPERTY_TYPE_COLORS[prop.type] || PROPERTY_TYPE_COLORS.Riad;

  const handleNext = () => {
    if (currentStep === 2) {
      if (!travelerInfo.firstName || !travelerInfo.lastName || !travelerInfo.email || !travelerInfo.phone) {
        showToast('Veuillez compléter vos informations de voyageur');
        return;
      }
      setCurrentStep(3);
      window.scrollTo(0, 0);
    } else if (currentStep === 3) {
      if (!paymentData.cardNumber || !paymentData.expiry || !paymentData.cvc) {
        showToast('Veuillez renseigner vos coordonnées bancaires');
        return;
      }
      // Envoi de la réservation via Axios (POST /api/bookings)
      bookingsApi.create({
        propertyId: prop?.id,
        propertyName: prop?.name,
        traveler: travelerInfo,
        pricing,
      }).then(() => {
        confirmReservation();
        setCurrentStep(4);
        window.scrollTo(0, 0);
      }).catch((err) => {
        console.error('[Axios Booking error]', err);
        confirmReservation();
        setCurrentStep(4);
        window.scrollTo(0, 0);
      });
    }
  };

  const stepsList = ['Bien choisi', 'Vos informations', 'Paiement', 'Confirmation'];

  return (
    <section className="pg on" id="p-book">
      <div className="bk">
        <div className="f">
          <h1 style={{ fontSize: '30px' }}>Finaliser la réservation</h1>
          <p style={{ color: 'var(--m)' }} id="bsub">
            {prop.name} — {nights} nuit{nights > 1 ? 's' : ''} · {guestsCount}
          </p>

          {/* Steps Breadcrumb */}
          <div className="stp" id="stp">
            {stepsList.map((s, i) => {
              const stepIndex = i + 1;
              const isPast = stepIndex < currentStep;
              const isCurrent = stepIndex === currentStep;
              return (
                <div
                  key={s}
                  className={`${isPast ? 'ok' : ''} ${isCurrent ? 'on' : ''}`}
                >
                  <small>Étape {stepIndex}</small>
                  <br />
                  {isPast ? '✓ ' : ''}
                  {s}
                </div>
              );
            })}
          </div>

          {/* Step 2: Traveler Information & Concierge Options */}
          {currentStep === 2 && (
            <div id="b1">
              <h3>Informations voyageurs</h3>
              <div className="two">
                <div>
                  <label>Prénom</label>
                  <input
                    placeholder="Prénom"
                    value={travelerInfo.firstName}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, firstName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Nom</label>
                  <input
                    placeholder="Nom"
                    value={travelerInfo.lastName}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, lastName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="email@exemple.com"
                    value={travelerInfo.email}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Téléphone</label>
                  <input
                    type="tel"
                    placeholder="+212 6 00 00 00 00"
                    value={travelerInfo.phone}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Nationalité</label>
                  <select
                    value={travelerInfo.nationality}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, nationality: e.target.value })}
                  >
                    <option>France</option>
                    <option>Maroc</option>
                    <option>Espagne</option>
                  </select>
                </div>
                <div>
                  <label>Voyageurs</label>
                  <select
                    value={guestsCount}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, guests: e.target.value })}
                  >
                    <option>2 adultes</option>
                    <option>4 adultes</option>
                    <option>2 adultes + 2 enfants</option>
                  </select>
                </div>
              </div>

              <label>Message pour l’hôte</label>
              <textarea
                rows="3"
                placeholder="Heure d’arrivée, besoins spéciaux..."
                value={travelerInfo.message}
                onChange={(e) => setTravelerInfo({ ...travelerInfo, message: e.target.value })}
              ></textarea>

              <h3 style={{ margin: '26px 0 12px' }}>Ajouter la conciergerie auto</h3>
              <label className="up">
                <input
                  type="checkbox"
                  id="x1"
                  checked={airportTransfer}
                  onChange={(e) => setAirportTransfer(e.target.checked)}
                />
                <div>
                  <b>Transfert aéroport aller-retour</b>
                  <br />
                  <small style={{ color: 'var(--m)' }}>
                    Chauffeur privé · Marrakech Menara
                  </small>
                </div>
                <span>400 MAD</span>
              </label>

              <label className="up">
                <input
                  type="checkbox"
                  id="x2"
                  checked={carRental}
                  onChange={(e) => setCarRental(e.target.checked)}
                />
                <div>
                  <b>Location voiture pendant le séjour</b>
                  <br />
                  <small style={{ color: 'var(--m)' }}>
                    À partir de Dacia Duster — 350 MAD/jour
                  </small>
                </div>
                <span>+350 MAD/j</span>
              </label>
            </div>
          )}

          {/* Step 3: Payment */}
          {currentStep === 3 && (
            <div id="b2">
              <h3>Paiement</h3>
              <label>Numéro de carte</label>
              <input
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                value={paymentData.cardNumber}
                onChange={(e) => setPaymentData({ ...paymentData, cardNumber: e.target.value })}
                required
              />
              <div className="two">
                <div>
                  <label>Expiration</label>
                  <input
                    placeholder="MM/AA"
                    value={paymentData.expiry}
                    onChange={(e) => setPaymentData({ ...paymentData, expiry: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>CVC</label>
                  <input
                    inputMode="numeric"
                    placeholder="123"
                    value={paymentData.cvc}
                    onChange={(e) => setPaymentData({ ...paymentData, cvc: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {currentStep === 4 && (
            <div id="b3" style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ fontSize: '64px', color: '#117a3c' }}>
                <Icon name="check" />
              </div>
              <h2>Réservation confirmée !</h2>
              <p style={{ color: 'var(--m)' }}>
                Un email de confirmation vous a été envoyé.
              </p>
              <p style={{ marginTop: '8px' }}>
                Référence : <b>{bookingRef}</b>
              </p>
            </div>
          )}

          {currentStep < 4 && (
            <>
              <button className="bt w" id="nx" style={{ marginTop: '20px' }} onClick={handleNext}>
                {currentStep === 2
                  ? 'Continuer vers le paiement'
                  : `Payer ${fmt(pricing.total)} MAD`}
              </button>
              <p style={{ textAlign: 'center', color: 'var(--m)', fontSize: '12px', marginTop: '10px' }}>
                <Icon name="lock" /> Paiement sécurisé · Annulation gratuite sous 48h
              </p>
            </>
          )}
        </div>

        {/* Booking Summary Sidebar */}
        <div className="bw" style={{ position: 'static' }} id="bsum">
          <div
            style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '14px',
              paddingBottom: '14px',
              borderBottom: '1px solid #eee',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: '84px',
                height: '68px',
                borderRadius: '12px',
                overflow: 'hidden',
                position: 'relative',
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center',
                background: `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})`,
              }}
            >
              <Icon name={colors.icon} style={{ fontSize: '28px', color: '#fff' }} />
              {(prop.image || prop.gallery?.[0] || prop.images?.[0]) && (
                <img
                  src={prop.image || prop.gallery?.[0] || prop.images?.[0]}
                  alt={prop.name}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
            <div>
              <b>{prop.name}</b>
              <br />
              <small style={{ color: 'var(--m)' }}>{prop.city}</small>
              <br />
              <small>
                ★ {String(prop.rating).replace('.', ',')} · {prop.reviewsCount} avis
              </small>
            </div>
          </div>

          <div className="ln">
            <span>
              {fmt(prop.price)} × {nights} nuit{nights > 1 ? 's' : ''}
            </span>
            <span>{fmt(pricing.base)} MAD</span>
          </div>
          <div className="ln">
            <span>Frais de service Tiki</span>
            <span>{fmt(pricing.fee)} MAD</span>
          </div>
          {pricing.optionsTotal > 0 && (
            <div className="ln">
              <span>Options conciergerie</span>
              <span>{fmt(pricing.optionsTotal)} MAD</span>
            </div>
          )}
          <div className="ln">
            <span>TVA (10%)</span>
            <span>{fmt(pricing.tva)} MAD</span>
          </div>
          <div className="ln t">
            <span>Total</span>
            <span>{fmt(pricing.total)} MAD</span>
          </div>
        </div>
      </div>
    </section>
  );
};
