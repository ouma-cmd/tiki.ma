import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { propertiesApi, immoApi, reviewsApi, messagesApi, favoritesApi } from '../services';
import { Icon } from '../components/Icons';
import { DatePicker } from '../components/DatePicker';
import { PropertyCard } from '../components/PropertyCard';
import { AuthModal } from '../components/AuthModal';
import { useBooking as useReservation, useFavorites, useToast, useAuth } from '../store';

export const PropertyDetailPage = ({ navigate: propNavigate, onOpenLightbox }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const { id } = useParams();

  const {
    selectedProperty,
    selectPropertyForBooking,
    arrivalDate,
    setArrivalDate,
    departureDate,
    setDepartureDate,
    guestsCount,
    setGuestsCount,
    nights,
    pricing,
  } = useReservation();

  const [prop, setProp] = useState(() => selectedProperty || null);
  const [allProps, setAllProps] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  // État du formulaire de dépôt d'avis
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [canLeaveReview, setCanLeaveReview] = useState(false);

  // Modal Auth sans redirection externe
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Dropdown personnalisé des Voyageurs
  const [isGuestsOpen, setIsGuestsOpen] = useState(false);
  const guestsPickerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (guestsPickerRef.current && !guestsPickerRef.current.contains(event.target)) {
        setIsGuestsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsGuestsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Récupération dynamique du logement, des avis et des biens similaires depuis l'API Laravel / MySQL
  useEffect(() => {
    let isMounted = true;
    const targetId = id || (selectedProperty && selectedProperty.id) || 1;

    setLoading(true);
    Promise.all([
      immoApi.getPropertyById(targetId),
      reviewsApi.getPropertyReviews(targetId),
      propertiesApi.getAll(),
    ])
      .then(([propData, reviewsData, allPropsData]) => {
        if (!isMounted) return;
        if (propData) {
          setProp(propData);
          selectPropertyForBooking(propData);
          if (Array.isArray(propData.reviews) && propData.reviews.length > 0) {
            setReviews(propData.reviews);
          } else if (Array.isArray(reviewsData) && reviewsData.length > 0) {
            setReviews(reviewsData);
          } else {
            setReviews([]);
          }
        }
        if (allPropsData && Array.isArray(allPropsData) && allPropsData.length > 0) {
          setAllProps(allPropsData);
        }
      })
      .catch((err) => console.error('[PropertyDetailPage error]', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (prop && (!selectedProperty || selectedProperty.id !== prop.id)) {
      selectPropertyForBooking(prop);
    }
  }, [prop, selectedProperty, selectPropertyForBooking]);

  const { isFavorite, toggleFavorite, syncFavoriteStatus } = useFavorites();
  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !prop?.id) {
      setCanLeaveReview(false);
      return;
    }
    reviewsApi.checkEligibility({ property_id: prop.id })
      .then((res) => {
        if (active) setCanLeaveReview(Boolean(res?.eligible));
      })
      .catch(() => {
        if (active) setCanLeaveReview(false);
      });
    return () => { active = false; };
  }, [isAuthenticated, prop?.id]);

  // Vérification de l'état réel des favoris depuis MySQL pour ce bien
  useEffect(() => {
    if (!prop?.id || !isAuthenticated) return;
    favoritesApi.checkFavorite({ property_id: prop.id })
      .then((res) => {
        if (res && typeof res.is_favorite === 'boolean') {
          syncFavoriteStatus(prop.id, res.is_favorite);
        }
      })
      .catch((err) => console.warn('[PropertyDetailPage] Erreur checkFavorite:', err));
  }, [prop?.id, isAuthenticated, syncFavoriteStatus]);

  const similarProperties = useMemo(() => {
    if (!prop || !allProps || allProps.length === 0) return [];
    const others = allProps.filter((p) => String(p.id) !== String(prop.id));
    const sameCity = others.filter((p) => p.city === prop.city);
    const sameType = others.filter((p) => p.type === prop.type && p.city !== prop.city);
    const rest = others.filter((p) => p.city !== prop.city && p.type !== prop.type);
    return [...sameCity, ...sameType, ...rest].slice(0, 4);
  }, [prop, allProps]);

  // Loading skeleton placeholder
  if (loading && !prop) {
    return (
      <section className="pg on" id="p-prop" style={{ padding: '24px 0', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="animate-pulse" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ height: '22px', width: '260px', background: '#e5e7eb', borderRadius: '6px' }} />
          <div style={{ height: '380px', width: '100%', background: '#e5e7eb', borderRadius: '14px' }} />
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '16px' }}>
            <div>
              <div style={{ height: '36px', width: '70%', background: '#e5e7eb', borderRadius: '8px', marginBottom: '16px' }} />
              <div style={{ height: '20px', width: '45%', background: '#e5e7eb', borderRadius: '6px', marginBottom: '24px' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} style={{ height: '64px', background: '#f3f4f6', borderRadius: '8px' }} />
                ))}
              </div>
              <div style={{ height: '80px', width: '100%', background: '#f3f4f6', borderRadius: '8px' }} />
            </div>
            <div>
              <div style={{ height: '360px', width: '100%', background: '#e5e7eb', borderRadius: '14px' }} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!prop) {
    return (
      <section className="pg on" id="p-prop" style={{ padding: '40px 0', textAlign: 'center' }}>
        <h2>Aucun bien sélectionné</h2>
        <p style={{ margin: '16px 0', color: 'var(--m)' }}>
          Veuillez choisir un logement depuis la recherche.
        </p>
        <button className="bt" onClick={() => navigate('/search')}>
          Retour aux logements
        </button>
      </section>
    );
  }

  const colors = PROPERTY_TYPE_COLORS[prop.type] || PROPERTY_TYPE_COLORS.Riad;
  const fav = isFavorite(prop.id);

  const title = prop.title || prop.name || 'Hébergement Tiki';
  const price = prop.price_per_night ?? prop.price ?? 0;
  const validReviews = Array.isArray(reviews)
    ? reviews.filter((r) => r && typeof r === 'object' && r.rating !== undefined)
    : [];
  const reviewCount = validReviews.length > 0
    ? validReviews.length
    : (prop.reviews_count ?? prop.reviewsCount ?? 0);
  const ratingDisplay = (() => {
    if (validReviews.length > 0) {
      const sum = validReviews.reduce((acc, r) => acc + Number(r?.rating || 5), 0);
      return (sum / validReviews.length).toFixed(1).replace('.', ',');
    }
    return prop.reviews_avg_rating
      ? Number(prop.reviews_avg_rating).toFixed(1).replace('.', ',')
      : (prop.rating ? String(prop.rating).replace('.', ',') : 'Nouveau');
  })();
  const surfaceArea = prop.surface_area || prop.area || 120;
  const maxGuests = prop.max_guests || prop.guests || 2;
  const description = prop.description || `Niché au cœur de ${prop.city || 'Maroc'}, ce bien d'exception a été sélectionné avec soin par Tiki pour vous offrir confort, authenticité et sérénité.`;

  const galleryImages = (Array.isArray(prop.gallery) && prop.gallery.length > 0)
    ? prop.gallery
    : (Array.isArray(prop.images) && prop.images.length > 0)
      ? prop.images
      : (prop.image ? [prop.image] : []);

  const hostName = prop.host?.name || 'Hôte vérifié Tiki';
  const hostAvatar = prop.host?.avatar || null;
  const hostInitials = (hostName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()) || 'TK';
  const hostYear = prop.host?.created_at ? new Date(prop.host.created_at).getFullYear() : 2024;

  // Calcul dynamique des tarifs
  const activeNights = nights > 0 ? nights : 5;
  const baseTotal = price * activeNights;
  const subTotal = baseTotal;
  const feeTotal = Math.round(subTotal * 0.08);
  const tvaTotal = Math.round(feeTotal * 0.1);
  const grandTotal = subTotal + feeTotal + tvaTotal;

  // Tunnel de réservation sécurisé : ouvre le modal sans redirection externe
  const handleBookProperty = () => {
    const todayIso = new Date().toISOString().split('T')[0];
    const plus5Date = new Date();
    plus5Date.setDate(plus5Date.getDate() + 5);
    const plus5Iso = plus5Date.toISOString().split('T')[0];

    const chosenArrival = arrivalDate || todayIso;
    const chosenDeparture = departureDate || plus5Iso;

    if (chosenArrival < todayIso || chosenDeparture < todayIso) {
      showToast('Vous ne pouvez pas réserver à une date passée.', 'error');
      return;
    }
    if (chosenDeparture < chosenArrival) {
      showToast('La date de départ doit être postérieure à la date d’arrivée.', 'error');
      return;
    }

    const bookingPayload = {
      property: prop,
      property_id: prop.id,
      propertyId: prop.id,
      propertyName: title,
      arrival_date: chosenArrival,
      departure_date: chosenDeparture,
      nights: activeNights,
      guests_count: guestsCount || 1,
      total_price: grandTotal,
      pricing: {
        pricePerNight: price,
        base: baseTotal,
        fee: feeTotal,
        tva: tvaTotal,
        total: grandTotal,
      },
    };

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    selectPropertyForBooking(prop);
    navigate('/book', { state: bookingPayload });
  };

  // Gestion du formulaire de dépôt d'avis vérifié
  const handleOpenReviewForm = () => {
    if (!isAuthenticated) {
      showToast('Veuillez vous connecter à votre compte pour déposer un avis.');
      setAuthModalOpen(true);
      return;
    }
    setIsReviewFormOpen((prev) => !prev);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Veuillez saisir votre commentaire.');
      return;
    }
    setIsSubmittingReview(true);
    try {
      const res = await reviewsApi.createReview({
        property_id: prop.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      const createdReview = res?.review || res?.data || (res && typeof res === 'object' && res.id ? res : null);
      if (createdReview && createdReview.rating !== undefined) {
        showToast('Votre avis a été publié avec succès !');
        // Ajout immédiat en tête de liste et recalcul automatique
        setReviews((prev) => [createdReview, ...(Array.isArray(prev) ? prev.filter((r) => r && typeof r === 'object') : [])]);
        setReviewComment('');
        setReviewRating(5);
        setIsReviewFormOpen(false);
      } else {
        showToast(res?.message || 'Votre avis a été enregistré.');
      }
    } catch (err) {
      console.error('[PropertyDetailPage] Erreur dépôt avis:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Erreur lors de la publication de votre avis.';
      showToast(errMsg, 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <section className="pg on" id="p-prop">
      {/* Breadcrumbs matching design system */}
      <p style={{ color: 'var(--m)', marginTop: '18px' }}>
        <a
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer', textDecoration: 'none' }}
        >
          Accueil
        </a>{' '}
        › <span>{prop.city}{prop.neighborhood || prop.quartier ? ` · ${prop.neighborhood || prop.quartier}` : ''}</span> › <b>{title}</b>
      </p>

      {/* Gallery matching tiki-ma.html with real photos & lightbox */}
      <div className="gal">
        {galleryImages.length > 0 ? (
          galleryImages.slice(0, 5).map((photoUrl, idx) => (
            <div
              key={idx}
              style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => onOpenLightbox && onOpenLightbox(prop, idx)}
              title="Cliquer pour afficher la galerie"
            >
              <img
                src={photoUrl}
                alt={`${title} - Photo ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              {idx === 4 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenLightbox) {
                      onOpenLightbox(prop, 0);
                    } else {
                      showToast('Galerie : ' + galleryImages.length + ' photos');
                    }
                  }}
                >
                  Voir {galleryImages.length} photos
                </button>
              )}
            </div>
          ))
        ) : (
          <>
            <div style={{ background: `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})` }}>
              <Icon name={colors.icon} />
            </div>
            <div style={{ background: '#7cc79a' }}>
              <Icon name="leaf" />
            </div>
            <div style={{ background: '#e9b27f' }}>
              <Icon name="leaf" />
            </div>
            <div style={{ background: '#8bb4ec' }}>
              <Icon name="sofa" />
            </div>
            <div style={{ background: '#e2b86b' }}>
              <Icon name="bed" />
              <button onClick={() => showToast('Galerie disponible')}>
                Voir les photos
              </button>
            </div>
          </>
        )}
      </div>

      {/* Main content + Booking Widget */}
      <div className="pb">
        <div>
          <span className="tag">{prop.type || 'Logement'}</span>{' '}
          <span className="tag">Maison entière</span>{' '}
          <span className="tag g">✓ Superhôte</span>

          <h1 style={{ fontSize: '34px', letterSpacing: '-1px', margin: '12px 0 6px' }}>
            {title}
          </h1>

          <p>
            ★ <b>{ratingDisplay}</b> · {reviewCount} avis · {prop.city}{prop.neighborhood || prop.quartier ? ` · ${prop.neighborhood || prop.quartier}` : ''}
          </p>

          <div className="stats">
            <div>
              <b>{prop.bedrooms || 1}</b>
              <span>Chambres</span>
            </div>
            <div>
              <b>{maxGuests}</b>
              <span>Voyageurs</span>
            </div>
            <div>
              <b>{prop.bathrooms || 1}</b>
              <span>Salles de bain</span>
            </div>
            <div>
              <b>{surfaceArea}</b>
              <span>m²</span>
            </div>
          </div>

          <p style={{ fontSize: '16px', color: '#444', lineHeight: 1.6, margin: '20px 0' }}>
            {description}
          </p>

          <h3 style={{ marginTop: '26px' }}>Équipements</h3>
          <div className="am">
            {Array.isArray(prop.amenities) && prop.amenities.map((item) => (
              <span key={item}>✓ {item}</span>
            ))}
            {(!prop.amenities || prop.amenities.length === 0) && (
              <span>✓ Wifi haut débit</span>
            )}
          </div>

          {/* Avis voyageurs 100% connectés à MySQL */}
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
                    Avis réservé aux séjours complétés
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
                <h4 style={{ margin: '0 0 6px', fontSize: '15px' }}>Partagez votre expérience sur ce logement</h4>
                <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--m)' }}>
                  Avis 100% vérifié réservé aux voyageurs ayant séjourné dans cet établissement.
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
                    placeholder="Écrivez votre commentaire (accueil, propreté, confort, conseils aux futurs voyageurs)..."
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

            {validReviews && validReviews.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {validReviews.map((rev) => (
                  <div
                    key={rev.id || rev.comment}
                    style={{
                      padding: '16px 20px',
                      background: '#f9fafb',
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
                            background: '#f3f4f6',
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
                  background: '#f9fafb',
                  borderRadius: '10px',
                  border: '1px solid #edf2f7',
                  color: 'var(--m)',
                  fontSize: '14px',
                  marginTop: '12px',
                }}
              >
                Aucun avis pour le moment. Soyez le premier voyageur à séjourner dans ce logement !
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Booking Widget & Host Card */}
        <div className="pb-sidebar">
          <div className="bw">
            <p style={{ fontSize: '22px' }}>
              <b>{fmt(price)} MAD</b> <small>/ nuit</small>
            </p>
            <small style={{ color: 'var(--m)' }}>
              ★ {ratingDisplay} · {reviewCount} avis
            </small>

            {/* Date Inputs matching tiki-ma.html */}
            <div className="dt">
              <DatePicker
                variant="cell"
                label="Arrivée"
                value={arrivalDate}
                onChange={setArrivalDate}
                minDate={new Date().toISOString().split('T')[0]}
              />
              <DatePicker
                variant="cell"
                label="Départ"
                value={departureDate}
                onChange={setDepartureDate}
                minDate={arrivalDate || new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Travelers field matching Tiki design system */}
            <div
              ref={guestsPickerRef}
              className="bw-guests-field"
              style={{
                position: 'relative',
                cursor: 'pointer',
                borderColor: isGuestsOpen ? '#1353ef' : undefined,
                boxShadow: isGuestsOpen ? '0 0 0 3px rgba(19, 83, 239, 0.15)' : undefined,
                userSelect: 'none',
              }}
              onClick={() => setIsGuestsOpen((prev) => !prev)}
            >
              <label className="bw-guests-label" style={{ cursor: 'pointer' }}>Voyageurs</label>
              <div className="bw-guests-select-wrap" style={{ cursor: 'pointer' }}>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#0f172a',
                    flex: 1,
                  }}
                >
                  {guestsCount || '1 voyageur'}
                </span>
                <svg
                  className="bw-guests-arrow"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isGuestsOpen ? '#1353ef' : 'currentColor'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    transition: 'transform 0.2s ease, stroke 0.2s ease',
                    transform: isGuestsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>

              {isGuestsOpen && (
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
                    maxHeight: '260px',
                    overflowY: 'auto',
                    padding: '6px',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {['1 voyageur', '2 voyageurs', '3 voyageurs', '4 voyageurs', '5 voyageurs', '6 voyageurs', '8 voyageurs et plus'].map((option) => {
                    const isSelected = (guestsCount || '1 voyageur') === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setGuestsCount(option);
                          setIsGuestsOpen(false);
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: 0,
                          background: isSelected ? '#eff6ff' : 'transparent',
                          color: isSelected ? '#1353ef' : '#1e293b',
                          fontSize: '13.5px',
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
                        <span>{option}</span>
                        {isSelected && (
                          <svg
                            width="16"
                            height="16"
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
              )}
            </div>

            {/* Dynamic Price Breakdown */}
            <div id="tot" style={{ margin: '14px 0' }}>
              <div className="ln">
                <span>
                  {fmt(price)} × {activeNights} nuit{(activeNights > 1) ? 's' : ''}
                </span>
                <span>{fmt(baseTotal)} MAD</span>
              </div>
              <div className="ln">
                <span>Frais de service Tiki (8%)</span>
                <span>{fmt(feeTotal)} MAD</span>
              </div>
              <div className="ln">
                <span>TVA (10% sur frais de service)</span>
                <span>{fmt(tvaTotal)} MAD</span>
              </div>
              <div className="ln t">
                <span>Total</span>
                <span>{fmt(grandTotal)} MAD</span>
              </div>
            </div>

            <button
              className="bt w"
              onClick={handleBookProperty}
              title={!isAuthenticated ? 'Connexion requise pour réserver' : 'Réserver ce logement'}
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
                  navigate('/login', { state: { from: `/property/${prop?.id || id}` } });
                  return;
                }
                await toggleFavorite({ property_id: prop.id }, e);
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

            {/* Dynamic Host Card from MySQL */}
            <div className="hm" style={{ marginTop: '14px' }}>
              {hostAvatar ? (
                <img
                  src={hostAvatar}
                  alt={hostName}
                  className="av"
                  style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div className="av">{hostInitials}</div>
              )}
              <div>
                <b style={{ display: 'block' }}>{hostName}</b>
                <small style={{ color: 'var(--m)' }}>
                  Superhôte · Depuis {hostYear}
                </small>
              </div>
              <button
                className="bt o"
                style={{ marginLeft: 'auto', padding: '8px 14px' }}
                onClick={async () => {
                  const hostId = prop.user_id || prop.host?.id || prop.host_id || 12;
                  if (hostId) {
                    try {
                      const initialMsg = `Bonjour ${hostName}, je suis intéressé(e) par votre logement "${prop.name || prop.title}". Est-il disponible ?`;
                      await messagesApi.createConversation({
                        recipient_id: Number(hostId),
                        property_id: prop.id,
                        subject: prop.name || prop.title || 'Logement Tiki',
                        initial_message: initialMsg,
                        message: initialMsg,
                      });
                      showToast(`Discussion ouverte avec ${hostName} !`, 'success');
                    } catch (err) {
                      console.warn('Contact host message error', err);
                    }
                  }
                  navigate('/dashboard/client?tab=messages');
                }}
              >
                Contacter
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section Biens similaires */}
      {similarProperties.length > 0 && (
        <div className="similar-properties-section" style={{ marginTop: '56px', paddingTop: '40px', borderTop: '1px solid #e5e5e5' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>Biens similaires</h2>
              <p style={{ color: 'var(--m)', margin: '4px 0 0' }}>
                D'autres hébergements recommandés à {prop.city} ou dans la même catégorie
              </p>
            </div>
            <button className="bt o" onClick={() => navigate('/search')}>
              Tout explorer
            </button>
          </div>
          <div className="gr">
            {similarProperties.map((item) => (
              <PropertyCard
                key={item.id}
                property={item}
                onClick={() => {
                  selectPropertyForBooking(item);
                  navigate(`/property/${item.id}`);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenLightbox={onOpenLightbox}
              />
            ))}
          </div>
        </div>
      )}

      {/* Modal d'Authentification intégré (aucune redirection vers /login) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          handleBookProperty();
        }}
        title="Finalisez votre réservation"
        subtitle={`Connectez-vous pour confirmer votre séjour à ${prop.name || prop.title || 'ce logement'}`}
      />
    </section>
  );
};
