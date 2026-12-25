import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { fmt } from '../data/constants';
import { formatCarImageUrl, handleCarImageError, DEFAULT_CAR_FALLBACK } from '../utils/imageHelper';
import { carsApi, reviewsApi, bookingsApi, favoritesApi, messagesApi } from '../services';
import { DatePicker } from '../components/DatePicker';
import { Icon } from '../components/Icons';
import { AuthModal } from '../components/AuthModal';
import { useToast, useFavorites, useAuth } from '../store';

const PICKUP_LOCATION_GROUPS = [
  {
    city: 'Tanger',
    options: [
      'Tanger — Centre-ville',
      'Tanger — Gare Tanger Ville (TGV)',
      'Tanger — Port Tanger Ville',
      'Aéroport Tanger Ibn Battouta (TNG)',
    ],
  },
  {
    city: 'Marrakech',
    options: [
      'Marrakech — Centre-ville & Guéliz',
      'Marrakech — Gare ferroviaire',
      'Aéroport Marrakech Menara (RAK)',
    ],
  },
  {
    city: 'Casablanca',
    options: [
      'Casablanca — Centre-ville & Maârif',
      'Casablanca — Gare Casa-Voyageurs',
      'Aéroport Casablanca Mohammed V (CMN)',
    ],
  },
  {
    city: 'Rabat',
    options: [
      'Rabat — Centre-ville Agdal',
      'Rabat — Gare Rabat-Agdal',
      'Aéroport Rabat-Salé (RBA)',
    ],
  },
  {
    city: 'Agadir & Autres',
    options: [
      'Agadir — Centre-ville & Marina',
      'Aéroport Agadir Al Massira (AGA)',
      'Livraison personnalisée à l\'hôtel / Riad / Villa',
    ],
  },
];

export const CarDetailPage = ({ car: propCar, navigate: customNavigate, onOpenLightbox }) => {
  const routerNavigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = customNavigate || routerNavigate;
  const { id } = useParams();

  const stateData = location?.state || {};
  const queryAgency = searchParams.get('agency') || searchParams.get('pickupLocation') || searchParams.get('location');
  const queryStartDate = searchParams.get('startDate') || searchParams.get('start') || searchParams.get('carStartDate');
  const queryEndDate = searchParams.get('endDate') || searchParams.get('end') || searchParams.get('carEndDate');

  const initialAgency = stateData.selectedAgency || queryAgency || (propCar && propCar.selectedAgency);
  const initialStartDate = stateData.carStartDate || queryStartDate || (propCar && propCar.carStartDate);
  const initialEndDate = stateData.carEndDate || queryEndDate || (propCar && propCar.carEndDate);

  const [car, setCar] = useState(() => {
    if (propCar) return propCar;
    if (stateData && stateData.id) return stateData;
    return null;
  });
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  // Récupération dynamique du véhicule et des avis réels depuis l'API Laravel / MySQL
  useEffect(() => {
    let isMounted = true;
    const targetId = id || (propCar && propCar.id) || 1;

    setLoading(true);
    Promise.allSettled([
      carsApi.getById(targetId),
      reviewsApi.getCarReviews(targetId),
    ])
      .then(([carResult, reviewsResult]) => {
        if (!isMounted) return;
        const carData = carResult.status === 'fulfilled' ? carResult.value : null;
        const reviewsData = reviewsResult.status === 'fulfilled' ? reviewsResult.value : [];
        if (carData) {
          const activeAgency = stateData.selectedAgency || queryAgency || propCar?.selectedAgency || carData.selectedAgency;
          const activeStart = stateData.carStartDate || queryStartDate || propCar?.carStartDate || carData.carStartDate;
          const activeEnd = stateData.carEndDate || queryEndDate || propCar?.carEndDate || carData.carEndDate;

          setCar({
            ...carData,
            selectedAgency: activeAgency,
            carStartDate: activeStart,
            carEndDate: activeEnd,
          });
          if (Array.isArray(reviewsData) && reviewsData.length > 0) {
            setReviews(reviewsData);
          } else if (Array.isArray(carData.reviews) && carData.reviews.length > 0) {
            setReviews(carData.reviews);
          } else {
            setReviews([]);
          }
        }
      })
      .catch((err) => console.error('[CarDetailPage error]', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, propCar, stateData.selectedAgency, stateData.carStartDate, stateData.carEndDate, queryAgency, queryStartDate, queryEndDate]);

  const { showToast } = useToast();
  const { isFavorite, toggleFavorite, syncFavoriteStatus } = useFavorites();
  const { isAuthenticated, user } = useAuth();

  // Vérification de l'état réel des favoris depuis MySQL pour ce véhicule
  useEffect(() => {
    if (!car?.id || !isAuthenticated) return;
    favoritesApi.checkFavorite({ car_id: car.id })
      .then((res) => {
        if (res && typeof res.is_favorite === 'boolean') {
          syncFavoriteStatus(`car-${car.id}`, res.is_favorite);
        }
      })
      .catch((err) => console.warn('[CarDetailPage] Erreur checkFavorite:', err));
  }, [car?.id, isAuthenticated, syncFavoriteStatus]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [canLeaveReview, setCanLeaveReview] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !car?.id) {
      setCanLeaveReview(false);
      return;
    }
    reviewsApi.checkEligibility({ car_id: car.id })
      .then((res) => {
        if (active) setCanLeaveReview(Boolean(res?.eligible));
      })
      .catch(() => {
        if (active) setCanLeaveReview(false);
      });
    return () => { active = false; };
  }, [isAuthenticated, car?.id]);

  // Gestion du dépôt d'avis véhicule connecté
  const handleOpenReviewForm = () => {
    if (!isAuthenticated) {
      showToast('Veuillez vous connecter à votre compte pour déposer un avis.');
      navigate('/login', { state: { from: `/car/${car?.id || id}` } });
      return;
    }
    setIsReviewFormOpen((prev) => !prev);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Veuillez vous connecter à votre compte pour déposer un avis.');
      navigate('/login', { state: { from: `/car/${car?.id || id}` } });
      return;
    }
    if (!reviewComment.trim()) {
      showToast('Veuillez saisir votre commentaire.');
      return;
    }
    setIsSubmittingReview(true);
    try {
      const res = await reviewsApi.createReview({
        car_id: car.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      const createdReview = res?.review || res?.data || res;
      showToast('Votre avis sur ce véhicule a été publié avec succès !');
      setReviews((prev) => [createdReview, ...prev]);
      setReviewComment('');
      setReviewRating(5);
      setIsReviewFormOpen(false);
    } catch (err) {
      console.error('[CarDetailPage] Erreur dépôt avis:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Erreur lors de la publication de votre avis.';
      showToast(errMsg);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const defaultReturnIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split('T')[0];
  }, []);

  const [pickupDate, setPickupDate] = useState(() => initialStartDate || todayIso);
  const [returnDate, setReturnDate] = useState(() => initialEndDate || defaultReturnIso);
  const [pickupLocation, setPickupLocation] = useState(() => {
    if (initialAgency && initialAgency !== 'Toutes les agences') return initialAgency;
    return 'Aéroport Marrakech Menara (RAK)';
  });
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const locationPickerRef = useRef(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const hasManualLocationRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationPickerRef.current && !locationPickerRef.current.contains(event.target)) {
        setIsLocationOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsLocationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const activeAgency = stateData.selectedAgency || queryAgency || car?.selectedAgency;
    const activeStartDate = stateData.carStartDate || queryStartDate || car?.carStartDate;
    const activeEndDate = stateData.carEndDate || queryEndDate || car?.carEndDate;

    if (activeStartDate) setPickupDate(activeStartDate);
    if (activeEndDate) setReturnDate(activeEndDate);
    if (!hasManualLocationRef.current) {
      if (activeAgency && activeAgency !== 'Toutes les agences') {
        setPickupLocation(activeAgency);
      } else if (car?.selectedAgency && car.selectedAgency !== 'Toutes les agences') {
        setPickupLocation(car.selectedAgency);
      } else if (Array.isArray(car?.agencies) && car.agencies.length > 0 && !pickupLocation) {
        setPickupLocation(car.agencies[0]);
      }
    }
  }, [car, stateData.selectedAgency, stateData.carStartDate, stateData.carEndDate, queryAgency, queryStartDate, queryEndDate]);

  const handlePickupDateChange = (val) => {
    setPickupDate(val);
    if (val && returnDate && new Date(val) > new Date(returnDate)) {
      setReturnDate(val);
    }
  };

  const handleReturnDateChange = (val) => {
    if (val && pickupDate && new Date(val) < new Date(pickupDate)) {
      setReturnDate(pickupDate);
      setPickupDate(val);
    } else {
      setReturnDate(val);
    }
  };

  // Calcul des jours et tarification (Hook toujours appelé au niveau supérieur)
  const days = useMemo(() => {
    if (!pickupDate || !returnDate) return 5;
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff || 1);
  }, [pickupDate, returnDate]);

  // Liste des photos réelles du véhicule (Hook toujours appelé au niveau supérieur)
  const carPhotosList = useMemo(() => {
    let list = [];
    if (car?.images && Array.isArray(car.images) && car.images.length > 0) {
      list = car.images;
    } else if (car?.photos && Array.isArray(car.photos) && car.photos.length > 0) {
      list = car.photos
        .map((p) => (typeof p === 'string' ? p : p?.url))
        .filter(Boolean);
    } else if (car?.photo) {
      list = [car.photo];
    } else if (car?.image) {
      list = [car.image];
    }
    const formatted = list.map((u) => formatCarImageUrl(u, car?.category)).filter(Boolean);
    return formatted.length > 0 ? formatted : [DEFAULT_CAR_FALLBACK];
  }, [car]);

  // Loading skeleton placeholder
  if (loading && !car) {
    return (
      <section className="pg on" id="p-car-detail" style={{ padding: '24px 0', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="animate-pulse" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ height: '22px', width: '260px', background: '#e5e7eb', borderRadius: '6px' }} />
          <div style={{ height: '380px', width: '100%', background: '#e5e7eb', borderRadius: '14px' }} />
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '16px' }}>
            <div>
              <div style={{ height: '36px', width: '65%', background: '#e5e7eb', borderRadius: '8px', marginBottom: '16px' }} />
              <div style={{ height: '20px', width: '40%', background: '#e5e7eb', borderRadius: '6px', marginBottom: '24px' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} style={{ height: '64px', background: '#eff6ff', borderRadius: '8px' }} />
                ))}
              </div>
              <div style={{ height: '80px', width: '100%', background: '#eff6ff', borderRadius: '8px' }} />
            </div>
            <div>
              <div style={{ height: '360px', width: '100%', background: '#e5e7eb', borderRadius: '14px' }} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!car) {
    return (
      <section className="pg on" id="p-car-detail" style={{ padding: '40px 0', textAlign: 'center' }}>
        <h2>Aucun véhicule sélectionné</h2>
        <p style={{ margin: '16px 0', color: 'var(--m)' }}>
          Veuillez choisir une voiture depuis le catalogue de véhicules.
        </p>
        <button className="bt" onClick={() => navigate('/cars')}>
          Retour aux véhicules
        </button>
      </section>
    );
  }

  const fav = isFavorite(`car-${car?.id}`);

  // Données dynamiques du véhicule
  const carName = car.name || `${car.brand} ${car.model}`;
  const transmission = car.transmission || 'Automatique';
  const fuel = car.fuel_type || car.fuel || 'Diesel';
  const seats = car.seats || 5;
  const luggage = car.luggage_capacity || car.luggage || '3 valises';
  const pricePerDay = car.price_per_day ?? car.pricePerDay ?? 350;

  // Calcul dynamique des avis et notes réels
  const reviewCount = reviews && reviews.length > 0 ? reviews.length : (car.reviews_count ?? car.reviewsCount ?? 0);
  const ratingDisplay = (() => {
    if (reviews && reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
      return (sum / reviews.length).toFixed(1).replace('.', ',');
    }
    return car.reviews_avg_rating
      ? Number(car.reviews_avg_rating).toFixed(1).replace('.', ',')
      : (car.rating ? String(car.rating).replace('.', ',') : 'Nouveau');
  })();

  // Données dynamiques du partenaire flotte
  const partnerObj = car.agency || car.user || car.partner || {};
  const partnerName = partnerObj.name || partnerObj.company_name || 'Prestige Auto Maroc';
  const partnerInitials = partnerName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'PA';
  const partnerAvatar = partnerObj.avatar || null;
  const partnerId = car.user_id || partnerObj.id || 13;

  // Application de la dégressivité tarifaire configurée par le loueur
  const discountPct = (() => {
    if (days >= 14) return Number(car.discount_14_days ?? car.discount_14_plus_days ?? 20);
    if (days >= 7) return Number(car.discount_7_days ?? car.discount_7_13_days ?? 10);
    return 0;
  })();

  const discountedDailyRate = Math.round(pricePerDay * (1 - discountPct / 100));
  const effectivePricePerDay = discountPct > 0 ? discountedDailyRate : pricePerDay;
  const basePrice = effectivePricePerDay * days;
  const serviceFee = Math.round(basePrice * 0.08);
  const tva = Math.round((basePrice + serviceFee) * 0.1);
  const totalPrice = basePrice + serviceFee + tva;

  // Tunnel de réservation sécurisé : nécessite d'être connecté au compte (identique à PropertyDetail)
  const handleBookCar = () => {
    if (!pickupDate || !returnDate) {
      showToast('Veuillez sélectionner les dates de location.');
      return;
    }

    const cleanStart = pickupDate ? new Date(pickupDate).toISOString().slice(0, 10) : todayIso;
    const cleanEnd = returnDate ? new Date(returnDate).toISOString().slice(0, 10) : defaultReturnIso;

    if (cleanStart < todayIso || cleanEnd < todayIso) {
      showToast('Vous ne pouvez pas réserver à une date passée.', 'error');
      return;
    }
    if (cleanEnd < cleanStart) {
      showToast('La date de restitution doit être postérieure à la date de prise en charge.', 'error');
      return;
    }

    const bookingPayload = {
      type: 'car',
      car: car,
      car_id: car.id,
      carId: car.id,
      carName: carName,
      car_name: carName,
      startDate: cleanStart,
      endDate: cleanEnd,
      arrival_date: cleanStart,
      departure_date: cleanEnd,
      nights: days > 0 ? days : 1,
      days: days > 0 ? days : 1,
      pickupLocation: pickupLocation || 'Aéroport Marrakech Menara (RAK)',
      pickup_location: pickupLocation || 'Aéroport Marrakech Menara (RAK)',
      pricePerDay: effectivePricePerDay,
      total_price: totalPrice,
      totalAmount: totalPrice,
      pricing: {
        pricePerDay: effectivePricePerDay,
        basePricePerDay: pricePerDay,
        base: basePrice,
        fee: serviceFee,
        tva: tva,
        total: totalPrice,
      },
    };

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    navigate('/book', { state: bookingPayload });
  };

  const handleCarBooking = handleBookCar;

  // Ouverture de la discussion avec le partenaire
  const handleContactPartner = async () => {
    try {
      const autoHostId = car?.user_id || car?.host_id || partnerId || 13;
      const initialMsg = `Bonjour ${partnerName}, je suis intéressé(e) par la location du véhicule "${carName}". Est-il disponible aux dates souhaitées ?`;
      await messagesApi.createConversation({
        recipient_id: Number(autoHostId),
        car_id: car.id,
        subject: carName || 'Location Véhicule',
        initial_message: initialMsg,
        message: initialMsg,
      });
      showToast(`Discussion ouverte avec ${partnerName} !`, 'success');
    } catch (e) {
      console.warn('Erreur contact loueur:', e);
    }
    navigate('/dashboard/client?tab=messages');
  };

  return (
    <section className="pg on" id="p-car-detail">
      {/* Breadcrumbs */}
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
        › <b>{carName}</b>
      </p>

      {/* Galerie photos authentique au véhicule */}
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
          🚗 {carName} — Flotte Tiki Mobility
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
            alt={carName}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            loading="eager"
            onError={handleCarImageError}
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
                alt={`${carName} - Photo ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                loading={idx === 0 ? 'eager' : 'lazy'}
                onError={handleCarImageError}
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
                alt={`${carName} - Photo ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                onError={handleCarImageError}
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

      {/* Main content + Booking Widget */}
      <div className="pb">
        <div>
          <span className="tag">Voiture</span>{' '}
          <span className="tag">{car.brand}</span>{' '}
          <span className="tag g">✓ Flotte vérifiée Tiki</span>

          <h1 style={{ fontSize: '34px', letterSpacing: '-1px', margin: '12px 0 6px' }}>
            {carName}
          </h1>

          <p style={{ color: 'var(--m)', fontSize: '15px', margin: '4px 0 16px' }}>
            ★ <b style={{ color: '#0f172a' }}>{ratingDisplay}</b> · {reviewCount} avis
          </p>

          {/* 4 Caractéristiques techniques clés normalisées (aucun doublon) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '12px',
              padding: '14px 18px',
              background: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              margin: '16px 0 24px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
              <Icon name="user" style={{ width: '18px', height: '18px', color: '#0f172a' }} />
              <b style={{ fontSize: '14px', color: '#0f172a' }}>{seats} places</b>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Capacité</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
              <Icon name="fuel" style={{ width: '18px', height: '18px', color: '#0f172a' }} />
              <b style={{ fontSize: '14px', color: '#0f172a' }}>{fuel}</b>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Carburant</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
              <Icon name="gear" style={{ width: '18px', height: '18px', color: '#0f172a' }} />
              <b style={{ fontSize: '14px', color: '#0f172a' }}>{transmission}</b>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Boîte</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
              <Icon name="luggage" style={{ width: '18px', height: '18px', color: '#0f172a' }} />
              <b style={{ fontSize: '14px', color: '#0f172a' }}>{luggage}</b>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Coffre</span>
            </div>
          </div>

          <p style={{ fontSize: '16px', color: '#444', lineHeight: 1.6, margin: '20px 0' }}>
            {car.description ||
              'Véhicule de dernière génération maintenu selon les standards constructeur les plus stricts. Nettoyage complet et désinfection avant chaque remise de clés.'}
          </p>

          <h3 style={{ marginTop: '26px' }}>Équipements & Inclusions</h3>
          <div className="am">
            {(Array.isArray(car.features) && car.features.length > 0
              ? car.features
              : [
                  'Climatisation automatique',
                  'Régulateur de vitesse',
                  'Apple CarPlay & Android Auto',
                  'Caméra de recul',
                ]
            ).map((item) => (
              <span key={item}>✓ {item}</span>
            ))}
            <span>✓ {car.mileage_included || 'Kilométrage illimité'}</span>
            <span>✓ {car.fuel_policy || 'Plein à plein (Full to Full)'}</span>
            <span>✓ Âge conducteur : min {car.min_driver_age || 21} ans ({car.min_license_years || 2} ans permis)</span>
            <span>✓ Assistance 24h/7j incluse</span>
          </div>

          {/* Section Avis voyageurs 100% connectée à MySQL */}
          <div style={{ marginTop: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ margin: 0 }}>
                Avis voyageurs ({reviewCount}) · ★ {ratingDisplay}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {!isAuthenticated ? (
                  <span style={{ fontSize: '12px', color: 'var(--m)' }}>
                    🔒 Connexion requise
                  </span>
                ) : !canLeaveReview ? (
                  <span style={{ fontSize: '12px', color: 'var(--m)' }}>
                    Avis réservé aux locations complétées
                  </span>
                ) : (
                  <button
                    type="button"
                    className="bt o"
                    onClick={handleOpenReviewForm}
                    style={{ padding: '7px 16px', fontSize: '13px', cursor: 'pointer' }}
                  >
                    {isReviewFormOpen ? '✕ Fermer' : '★ Laisser un avis'}
                  </button>
                )}
              </div>
            </div>

            {/* Formulaire dépliable de dépôt d'avis vérifié */}
            {isReviewFormOpen && (
              <form
                onSubmit={handleSubmitReview}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  marginBottom: '20px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <h4 style={{ margin: '0 0 6px', fontSize: '15px' }}>Partagez votre expérience sur ce véhicule</h4>
                <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--m)' }}>
                  Votre avis sera publié et visible par tous les membres de la communauté Tiki.
                </p>

                {/* Sélecteur d'étoiles 1 à 5 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Votre note :</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewRating(star)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '22px',
                          color: star <= reviewRating ? '#f59e0b' : '#cbd5e1',
                          padding: '0 2px',
                          lineHeight: 1,
                        }}
                        title={`${star} étoile${star > 1 ? 's' : ''}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#f59e0b', marginLeft: '6px' }}>
                    {reviewRating} / 5
                  </span>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <textarea
                    className="in"
                    rows="3"
                    placeholder="Écrivez votre commentaire (état du véhicule, propreté, réactivité, confort)..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    style={{ width: '100%', resize: 'vertical', borderRadius: '8px', padding: '10px' }}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    className="bt d"
                    onClick={() => setIsReviewFormOpen(false)}
                    disabled={isSubmittingReview}
                    style={{ padding: '8px 16px' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bt"
                    disabled={isSubmittingReview}
                    style={{ padding: '8px 20px', minWidth: '130px' }}
                  >
                    {isSubmittingReview ? 'Publication...' : 'Publier mon avis'}
                  </button>
                </div>
              </form>
            )}

            {reviews && reviews.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {reviews.map((rev) => (
                  <div
                    key={rev.id || rev.comment}
                    style={{
                      padding: '16px 20px',
                      background: '#eff6ff',
                      borderRadius: '10px',
                      border: '1px solid #edf2f7',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          className="av"
                          style={{
                            width: '36px',
                            height: '36px',
                            fontSize: '13px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: '#eff6ff',
                            borderRadius: '50%',
                            fontWeight: 600,
                          }}
                        >
                          {rev.avatar || (rev.author || rev.user?.name || 'V').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <b style={{ fontSize: '14px' }}>
                              {rev.author || rev.user?.name || 'Voyageur Tiki'}
                            </b>
                            {rev.label && (
                              <span style={{ fontSize: '11px', background: '#ecfdf5', color: '#059669', padding: '1px 6px', borderRadius: '4px', fontWeight: 500 }}>
                                ✓ {rev.label}
                              </span>
                            )}
                          </div>
                          <small style={{ color: 'var(--m)', fontSize: '12px' }}>
                            {rev.date || (rev.created_at ? new Date(rev.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : 'Récemment')}
                          </small>
                        </div>
                      </div>
                      <span style={{ fontWeight: 600, color: '#f59e0b', fontSize: '14px' }}>
                        ★ {rev.rating || 5} / 5
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '14px', color: '#4b5563', lineHeight: 1.5 }}>
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  padding: '20px',
                  background: '#eff6ff',
                  borderRadius: '10px',
                  border: '1px solid #edf2f7',
                  color: 'var(--m)',
                  fontSize: '14px',
                  marginTop: '12px',
                }}
              >
                Aucun avis pour le moment sur ce véhicule. Soyez le premier client à laisser un avis !
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Booking Widget & Partner Card */}
        <div className="pb-sidebar">
          <div className="bw">
            <p style={{ fontSize: '22px' }}>
              <b>{fmt(pricePerDay)} MAD</b> <small>/ jour</small>
            </p>
            <small style={{ color: 'var(--m)' }}>
              ★ {ratingDisplay} · {reviewCount} avis
            </small>

            {/* Date Inputs */}
            <div className="dt">
              <DatePicker
                variant="cell"
                label="Début"
                value={pickupDate}
                onChange={handlePickupDateChange}
                minDate={new Date().toISOString().split('T')[0]}
              />
              <DatePicker
                variant="cell"
                label="Fin"
                value={returnDate}
                onChange={handleReturnDateChange}
                minDate={pickupDate || new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Custom Location Picker (Design Tiki) */}
            <div
              ref={locationPickerRef}
              style={{
                position: 'relative',
                marginTop: '10px',
                marginBottom: '12px',
              }}
            >
              <label
                style={{
                  display: 'block',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: '#64748b',
                  marginBottom: '6px',
                }}
              >
                Lieu de prise en charge & retour
              </label>

              <button
                type="button"
                onClick={() => setIsLocationOpen((prev) => !prev)}
                aria-expanded={isLocationOpen}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 14px',
                  background: isLocationOpen ? '#f8fafc' : '#ffffff',
                  border: isLocationOpen ? '1.5px solid #1353ef' : '1px solid #cbd5e1',
                  borderRadius: '12px',
                  boxShadow: isLocationOpen
                    ? '0 0 0 3px rgba(37, 99, 235, 0.15)'
                    : '0 1px 2px rgba(0, 0, 0, 0.04)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: '#eff6ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1353ef" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={pickupLocation}
                    >
                      {pickupLocation || 'Sélectionner un lieu...'}
                    </div>
                  </div>
                </div>

                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isLocationOpen ? '#111827' : '#64748b'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    transition: 'transform 0.2s ease, stroke 0.2s ease',
                    transform: isLocationOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    flexShrink: 0,
                  }}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {isLocationOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 16px 36px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.08)',
                    maxHeight: '280px',
                    overflowY: 'auto',
                    padding: '6px',
                  }}
                >
                  {/* Option personnalisée si hors liste standard */}
                  {pickupLocation && !PICKUP_LOCATION_GROUPS.some((g) => g.options.includes(pickupLocation)) && (
                    <div style={{ marginBottom: '6px' }}>
                      <div
                        style={{
                          padding: '6px 12px 3px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#94a3b8',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                        }}
                      >
                        Agence personnalisée
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsLocationOpen(false)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: 0,
                          background: '#eff6ff',
                          color: '#111827',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'inherit',
                        }}
                      >
                        <span>{pickupLocation}</span>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1353ef" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {PICKUP_LOCATION_GROUPS.map((group) => (
                    <div key={group.city} style={{ marginBottom: '6px' }}>
                      <div
                        style={{
                          padding: '7px 12px 3px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#64748b',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span
                          style={{
                            width: '5px',
                            height: '5px',
                            borderRadius: '50%',
                            background: '#1353ef',
                            display: 'inline-block',
                          }}
                        />
                        {group.city}
                      </div>

                      {group.options.map((option) => {
                        const isSelected = pickupLocation === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              hasManualLocationRef.current = true;
                              setPickupLocation(option);
                              setIsLocationOpen(false);
                            }}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: 0,
                              background: isSelected ? '#f3f4f6' : 'transparent',
                              color: isSelected ? '#111827' : '#1e293b',
                              fontSize: '13px',
                              fontWeight: isSelected ? 600 : 450,
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'all 0.12s ease',
                              fontFamily: 'inherit',
                            }}
                            onMouseEnter={(e) => {
                              if (!isSelected) e.currentTarget.style.background = '#f8fafc';
                            }}
                            onMouseLeave={(e) => {
                              if (!isSelected) e.currentTarget.style.background = 'transparent';
                            }}
                          >
                            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {option}
                            </span>
                            {isSelected && (
                              <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#1353ef"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ flexShrink: 0 }}
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dynamic Price breakdown */}
            <div id="tot" style={{ margin: '14px 0' }}>
              <div className="ln">
                <span>
                  {fmt(effectivePricePerDay)} × {days} jour{days > 1 ? 's' : ''}
                  {discountPct > 0 && (
                    <span style={{ color: '#16a34a', fontWeight: 700, marginLeft: '6px', fontSize: '0.8rem' }}>
                      (-{discountPct}%)
                    </span>
                  )}
                </span>
                <span>{fmt(basePrice)} MAD</span>
              </div>
              <div className="ln">
                <span>Caution CMI (empreinte bancaire)</span>
                <span>{fmt(Number(car.caution_cmi || car.deposit_amount || car.deposit || 5000))} MAD</span>
              </div>
              <div className="ln">
                <span>Assurance tous risques Tiki</span>
                <span>Inclus (0 MAD)</span>
              </div>
              <div className="ln">
                <span>Frais de service Tiki (8%)</span>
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

            <button
              className="bt w"
              onClick={handleCarBooking}
              title={!isAuthenticated ? 'Connexion requise pour réserver' : 'Réserver ce véhicule'}
            >
              Réserver maintenant
            </button>
            {!isAuthenticated && (
              <p
                style={{
                  textAlign: 'center',
                  color: 'var(--m)',
                  fontSize: '12px',
                  margin: '6px 0 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <span>🔒</span> Connexion requise pour réserver
              </p>
            )}

            <button
              type="button"
              className={`bt ${fav ? '' : 'o'} w`}
              style={{ marginTop: '8px' }}
              onClick={async (e) => {
                e.stopPropagation();
                if (!isAuthenticated) {
                  showToast('Veuillez vous connecter à votre compte pour enregistrer dans vos favoris.');
                  navigate('/login', { state: { from: `/car/${car?.id || id}` } });
                  return;
                }
                await toggleFavorite({ car_id: car.id }, e);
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

            {/* Dynamic Partner / Concierge Mobility Card */}
            <div className="hm" style={{ marginTop: '14px' }}>
              {partnerAvatar ? (
                <img
                  src={partnerAvatar}
                  alt={partnerName}
                  className="av"
                  style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div className="av">{partnerInitials}</div>
              )}
              <div>
                <b style={{ display: 'block' }}>{partnerName}</b>
                <small style={{ color: 'var(--m)' }}>Partenaire Flotte Officiel · Support 24/7</small>
              </div>
              <button
                className="bt o"
                style={{ marginLeft: 'auto', padding: '8px 14px' }}
                onClick={handleContactPartner}
              >
                Contacter
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal d'Authentification intégré (aucune redirection vers /login) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          handleCarBooking();
        }}
        title="Finalisez votre réservation"
        subtitle={`Connectez-vous pour confirmer la location du véhicule ${carName}`}
      />
    </section>
  );
};

export const CarDetails = CarDetailPage;
export default CarDetailPage;
