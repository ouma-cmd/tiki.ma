import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { NATIONALITIES } from '../data/nationalities';
import { Icon } from '../components/Icons';
import { AuthModal } from '../components/AuthModal';
import { bookingsApi } from '../services';
import { useBooking as useReservation, useToast, useAuth } from '../store';

export const BookingPage = ({ navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const location = useLocation();

  const {
    selectedProperty: prop,
    arrivalDate,
    departureDate,
    guestsCount,
    nights,
    pricing,
    travelerInfo,
    setTravelerInfo,
    confirmReservation,
    bookingRef,
  } = useReservation();

  const isCarBooking = location.state?.type === 'car' || Boolean(location.state?.car) || Boolean(location.state?.carId);
  const passedCar = location.state?.car || (location.state?.type === 'car' ? { id: location.state.carId } : null);
  const itemToBook = passedCar || prop;

  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [currentStep, setCurrentStep] = useState(2); // 2: info, 3: payment, 4: confirmation

  const carId = location.state?.carId || passedCar?.id;
  const pickupLocation = location.state?.pickupLocation || location.state?.pickup_location || 'Aéroport Marrakech Menara (RAK)';

  // Modal d'authentification intégrée (aucune redirection vers /login)
  const [authModalOpen, setAuthModalOpen] = useState(!isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
    } else {
      setAuthModalOpen(false);
    }
  }, [isAuthenticated]);

  // Pré-remplissage automatique des coordonnées voyageur avec les données du compte MySQL
  useEffect(() => {
    if (user && (!travelerInfo.firstName || !travelerInfo.email)) {
      const parts = (user.name || '').trim().split(' ');
      const fName = parts[0] || '';
      const lName = parts.slice(1).join(' ') || '';
      setTravelerInfo((prev) => ({
        ...prev,
        firstName: prev.firstName || fName,
        lastName: prev.lastName || lName,
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '+212 6 00 00 00 00',
      }));
    }
  }, [user]);

  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
  });

  if (!itemToBook) {
    return (
      <section className="pg on" id="p-book" style={{ padding: '40px 0', textAlign: 'center' }}>
        <p>Veuillez sélectionner un logement ou un véhicule à réserver.</p>
        <button className="bt" onClick={() => navigate('/search')}>
          Explorer le catalogue
        </button>
      </section>
    );
  }

  const colors = (!isCarBooking && prop?.type && PROPERTY_TYPE_COLORS[prop.type]) || PROPERTY_TYPE_COLORS.Riad;
  const itemName = isCarBooking
    ? (passedCar?.name || (passedCar?.brand ? `${passedCar.brand} ${passedCar.model}` : 'Véhicule de location'))
    : (prop?.title || prop?.name);
  const itemPrice = isCarBooking
    ? (location.state?.pricePerDay || location.state?.price_per_day || passedCar?.price_per_day || passedCar?.pricePerDay || 350)
    : (prop?.price || 1000);

  // Dates et nuits nettoyées
  const todayFallback = new Date().toISOString().split('T')[0];
  const plus5Fallback = (() => { const d = new Date(); d.setDate(d.getDate() + 5); return d.toISOString().split('T')[0]; })();
  const cleanArrival = location.state?.startDate || location.state?.start_date || location.state?.arrival_date || arrivalDate || todayFallback;
  const cleanDeparture = location.state?.endDate || location.state?.end_date || location.state?.departure_date || departureDate || plus5Fallback;
  const cleanNights = location.state?.days || location.state?.nights || (
    cleanArrival && cleanDeparture
      ? Math.max(1, Math.round((new Date(cleanDeparture) - new Date(cleanArrival)) / 864e5))
      : 5
  );
  const numGuests = typeof guestsCount === 'number'
    ? guestsCount
    : (parseInt(String(guestsCount).match(/\d+/)?.[0] || '1', 10) || 1);

  // 1. Calcul harmonisé et centralisé de la tarification (basePrice + serviceFee + tva)
  const basePrice = useMemo(() => {
    return Number(location.state?.pricing?.base ?? (itemPrice * cleanNights));
  }, [location.state?.pricing?.base, itemPrice, cleanNights]);

  const serviceFee = useMemo(() => {
    return Number(location.state?.pricing?.fee ?? Math.round(basePrice * 0.08));
  }, [location.state?.pricing?.fee, basePrice]);

  const tva = useMemo(() => {
    return Number(location.state?.pricing?.tva ?? Math.round((basePrice + serviceFee) * 0.1));
  }, [location.state?.pricing?.tva, basePrice, serviceFee]);

  const totalAmount = useMemo(() => {
    if (location.state?.totalAmount) return Number(location.state.totalAmount);
    if (location.state?.total_price) return Number(location.state.total_price);
    return basePrice + serviceFee + tva;
  }, [location.state?.totalAmount, location.state?.total_price, basePrice, serviceFee, tva]);

  const depositAmount = useMemo(() => Math.round(totalAmount * 0.3), [totalAmount]);
  const balanceAmount = useMemo(() => totalAmount - depositAmount, [totalAmount, depositAmount]);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [nationalityFilter, setNationalityFilter] = useState('');
  const filteredNationalities = useMemo(() => {
    const q = nationalityFilter.trim().toLowerCase();
    if (!q) return NATIONALITIES;
    return NATIONALITIES.filter((n) => n.toLowerCase().includes(q));
  }, [nationalityFilter]);

  const handleNext = () => {
    if (cleanArrival < todayFallback || cleanDeparture < todayFallback) {
      showToast('Vous ne pouvez pas réserver à une date passée.', 'error');
      return;
    }
    if (cleanDeparture < cleanArrival) {
      showToast('La date de départ doit être postérieure à la date d’arrivée.', 'error');
      return;
    }

    if (currentStep === 2) {
      if (!travelerInfo.firstName || !travelerInfo.lastName || !travelerInfo.email || !travelerInfo.phone) {
        showToast('Veuillez compléter vos informations de voyageur');
        return;
      }
      setCurrentStep(3);
      window.scrollTo(0, 0);
    } else if (currentStep === 3) {
      if (!paymentData.cardNumber || !paymentData.expiry || !paymentData.cvc) {
        showToast('Veuillez renseigner vos coordonnées bancaires pour la garantie d’acompte');
        return;
      }

      // Envoi de la réservation conforme V1.1 (Workflow strict : statut pending_host)
      const payload = isCarBooking
        ? {
            type: 'car',
            car_id: carId,
            user_id: user?.id,
            client_id: user?.id,
            arrival_date: cleanArrival,
            departure_date: cleanDeparture,
            nights: cleanNights,
            total_price: totalAmount,
            first_name: travelerInfo.firstName,
            last_name: travelerInfo.lastName,
            email: travelerInfo.email,
            phone: travelerInfo.phone,
            pickup_location: pickupLocation,
          }
        : {
            type: 'property',
            property_id: prop?.id || location.state?.property_id || location.state?.propertyId || location.state?.property?.id || 1,
            propertyId: prop?.id || location.state?.property_id || location.state?.propertyId || location.state?.property?.id || 1,
            host_id: prop?.user_id || prop?.host_id || location.state?.property?.user_id || 12,
            user_id: user?.id,
            client_id: user?.id,
            property_name: itemName,
            propertyName: itemName,
            arrival_date: cleanArrival,
            departure_date: cleanDeparture,
            nights: cleanNights,
            guests_count: numGuests,
            first_name: travelerInfo.firstName,
            last_name: travelerInfo.lastName,
            email: travelerInfo.email,
            phone: travelerInfo.phone,
            total_price: totalAmount,
          };

      bookingsApi.create(payload).then((res) => {
        const bk = res?.booking || res?.data || res;
        const realRef = bk?.reference || res?.reference || '';
        setCreatedBooking(bk);
        if (realRef) {
          confirmReservation(realRef);
        } else {
          confirmReservation();
        }
        setCurrentStep(4);
        window.scrollTo(0, 0);
        showToast('Demande transmise à l’hôte ! Verrou temporaire posé sur le calendrier.');
      }).catch((err) => {
        console.error('[Axios Booking error]', err);
        const errMsg = err?.response?.data?.message || err?.message || 'Erreur lors de la réservation. Veuillez vérifier les dates.';
        showToast(errMsg, 'error');
      });
    }
  };

  const stepsList = ['Bien choisi', 'Vos informations', 'Garantie & Acompte', 'Validation hôte'];

  return (
    <section className="pg on" id="p-book">
      <div className="bk">
        <div className="f">
          <h1 style={{ fontSize: '30px' }}>Finaliser la réservation</h1>
          <p style={{ color: 'var(--m)' }} id="bsub">
            {itemName || 'Réservation Tiki'} — {cleanNights} {isCarBooking ? 'jour' : 'nuit'}{cleanNights > 1 ? 's' : ''} {!isCarBooking && guestsCount ? `· ${guestsCount}` : ''}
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
                  <input
                    type="text"
                    placeholder="Rechercher (ex: Maroc, Marocain, France...)"
                    value={nationalityFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNationalityFilter(val);
                      const firstMatch = NATIONALITIES.find((n) =>
                        n.toLowerCase().includes(val.trim().toLowerCase())
                      );
                      if (firstMatch) {
                        setTravelerInfo({ ...travelerInfo, nationality: firstMatch });
                      }
                    }}
                    style={{ marginBottom: '6px', fontSize: '12.5px', padding: '7px 10px' }}
                  />
                  <select
                    value={travelerInfo.nationality || 'Marocain(e) — Maroc'}
                    onChange={(e) => setTravelerInfo({ ...travelerInfo, nationality: e.target.value })}
                  >
                    {filteredNationalities.length > 0 ? (
                      filteredNationalities.map((nat) => (
                        <option key={nat} value={nat}>{nat}</option>
                      ))
                    ) : (
                      <option value="Marocain(e) — Maroc">Marocain(e) — Maroc</option>
                    )}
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
            </div>
          )}

          {/* Step 3: Payment Guarantee & Workflow V1.1 */}
          {currentStep === 3 && (
            <div id="b2">
              <h3>Garantie & Modalités de paiement (V1.1)</h3>
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '20px',
                  fontSize: '13.5px',
                  lineHeight: 1.5,
                  color: '#334155',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#111827', fontWeight: 600, marginBottom: '6px' }}>
                  <Icon name="shield" style={{ width: '16px', height: '16px' }} />
                  Workflow de réservation sécurisé Tiki
                </div>
                <p style={{ margin: 0 }}>
                  Conformément aux conditions V1.1, votre demande est transmise pour <b>validation préalable par l’hôte</b> (délai garanti 24h).
                  Les dates sélectionnées sont <b>immédiatement verrouillées</b> sur le calendrier. L’acompte de <b>{fmt(depositAmount)} MAD (30%)</b> ne sera débité qu'après accord formel de l’hôte.
                </p>
              </div>

              <label>Numéro de carte bancaire (Empreinte de garantie)</label>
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

          {/* Step 4: Confirmation V1.1 (pending_host) */}
          {currentStep === 4 && (
            <div id="b3" style={{ textAlign: 'center', padding: '30px 0' }}>
              <div style={{ fontSize: '56px', color: '#f59e0b', marginBottom: '12px' }}>
                <Icon name="clock" />
              </div>
              <h2 style={{ fontSize: '24px', margin: '0 0 10px' }}>Demande transmise à l’hôte !</h2>
              <div
                style={{
                  display: 'inline-block',
                  background: '#fef3c7',
                  color: '#92400e',
                  fontWeight: 700,
                  fontSize: '12.5px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  marginBottom: '16px',
                }}
              >
                ● Statut : En attente de validation hôte (sous 24h)
              </div>
              <p style={{ color: 'var(--m)', maxWidth: '520px', margin: '0 auto 20px', fontSize: '14.5px', lineHeight: 1.6 }}>
                Le calendrier a été temporairement bloqué pour préserver vos dates. Dès acceptation par le propriétaire/loueur, vous recevrez une notification par email et SMS pour régler l’acompte de <b>{fmt(depositAmount)} MAD</b>.
              </p>
              <div
                style={{
                  maxWidth: '460px',
                  margin: '0 auto 24px',
                  padding: '16px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  textAlign: 'left',
                  fontSize: '13.5px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b' }}>Référence :</span>
                  <b>{createdBooking?.reference || bookingRef}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b' }}>Montant total (Brut) :</span>
                  <b>{fmt(totalAmount)} MAD</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b' }}>Acompte après validation (30%) :</span>
                  <b style={{ color: '#111827' }}>{fmt(depositAmount)} MAD</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Solde restant à l’arrivée (70%) :</span>
                  <b>{fmt(balanceAmount)} MAD</b>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button className="bt" onClick={() => navigate('/traveler')}>
                  Accéder à mon tableau de bord Voyageur
                </button>
                <button className="bt o" onClick={() => navigate('/')}>
                  Retour à l’accueil
                </button>
              </div>
            </div>
          )}

          {currentStep < 4 && (
            <>
              <button className="bt w" id="nx" style={{ marginTop: '20px' }} onClick={handleNext}>
                {currentStep === 2
                  ? 'Continuer vers la garantie & acompte'
                  : `Transmettre la demande de réservation (${totalAmount.toLocaleString('fr-FR')} MAD)`}
              </button>
              <p style={{ textAlign: 'center', color: 'var(--m)', fontSize: '12px', marginTop: '10px' }}>
                <Icon name="lock" /> Garantie bancaire sécurisée CMI · Verrou calendrier 24h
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
              <Icon name={isCarBooking ? 'car' : colors.icon} style={{ fontSize: '28px', color: '#fff' }} />
              {((isCarBooking ? (passedCar.images?.[0] || passedCar.photos?.[0]?.url || passedCar.photos?.[0]) : (prop?.image || prop?.gallery?.[0] || prop?.images?.[0]))) && (
                <img
                  src={isCarBooking ? (passedCar.images?.[0] || passedCar.photos?.[0]?.url || passedCar.photos?.[0]) : (prop?.image || prop?.gallery?.[0] || prop?.images?.[0])}
                  alt={itemName}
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
              <b>{itemName}</b>
              <br />
              <small style={{ color: 'var(--m)' }}>
                {isCarBooking ? (passedCar?.brand ? `${passedCar.brand} ${passedCar.model}` : 'Véhicule Flotte') : (prop?.city || 'Maroc')}
              </small>
              {isCarBooking && pickupLocation && (
                <>
                  <br />
                  <small style={{ color: 'var(--m)', fontSize: '11.5px' }}>
                    Prise en charge : <b>{pickupLocation}</b>
                  </small>
                </>
              )}
              <br />
              <small>
                ★ {String(isCarBooking ? (passedCar?.rating || '5,0') : (prop?.rating || '5,0')).replace('.', ',')}
              </small>
            </div>
          </div>

          <div style={{ padding: '0 0 12px', borderBottom: '1px solid #eee', marginBottom: '12px' }}>
            <small style={{ color: 'var(--m)', display: 'block', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {isCarBooking ? `Dates de location (${cleanNights} jour${cleanNights > 1 ? 's' : ''})` : `Dates du séjour (${cleanNights} nuit${cleanNights > 1 ? 's' : ''})`}
            </small>
            <b style={{ fontSize: '13.5px' }}>
              {cleanArrival && cleanDeparture
                ? `${new Date(cleanArrival).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} - ${new Date(cleanDeparture).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : 'Dates à sélectionner'}
            </b>
            {isCarBooking && (
              <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--m)' }}>
                <span>Lieu : </span><b>{pickupLocation}</b>
              </div>
            )}
          </div>

          <div className="ln">
            <span>
              {fmt(itemPrice)} × {cleanNights} {isCarBooking ? 'jour' : 'nuit'}{cleanNights > 1 ? 's' : ''}
            </span>
            <span>{basePrice.toLocaleString('fr-FR')} MAD</span>
          </div>
          <div className="ln">
            <span>Frais de service Tiki (8%)</span>
            <span>{serviceFee.toLocaleString('fr-FR')} MAD</span>
          </div>
          <div className="ln">
            <span>TVA (10% sur frais de service)</span>
            <span>{tva.toLocaleString('fr-FR')} MAD</span>
          </div>
          <div className="ln t">
            <span>Total (Brut)</span>
            <span>{totalAmount.toLocaleString('fr-FR')} MAD</span>
          </div>

          <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', fontSize: '12.5px' }}>
            <div className="ln" style={{ color: '#111827', fontWeight: 600 }}>
              <span>Acompte à validation (30%)</span>
              <span>{depositAmount.toLocaleString('fr-FR')} MAD</span>
            </div>
            <div className="ln" style={{ color: '#64748b' }}>
              <span>Solde restant (70%)</span>
              <span>{balanceAmount.toLocaleString('fr-FR')} MAD</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal d'Authentification intégré (aucune redirection vers /login) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          if (!isAuthenticated) {
            navigate(-1);
          } else {
            setAuthModalOpen(false);
          }
        }}
        onSuccess={() => {
          setAuthModalOpen(false);
          showToast('Session validée. Vous pouvez finaliser votre réservation.');
        }}
        title="Connexion requise"
        subtitle="Connectez-vous pour finaliser votre réservation en toute sécurité"
      />
    </section>
  );
};
