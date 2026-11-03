import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { propertiesApi, reviewsApi } from '../services';
import { Icon } from '../components/Icons';
import { DatePicker } from '../components/DatePicker';
import { PropertyCard } from '../components/PropertyCard';
import { useBooking as useReservation, useFavorites, useToast } from '../store';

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

  // Récupération de l'hébergement, des biens et des avis via Axios API Client (100% sans import data)
  useEffect(() => {
    let isMounted = true;
    const targetId = id || (selectedProperty && selectedProperty.id) || 1;

    setLoading(true);
    Promise.all([
      propertiesApi.getById(targetId),
      reviewsApi.getPropertyReviews(targetId),
      propertiesApi.getAll(),
    ])
      .then(([propData, reviewsData, allPropsData]) => {
        if (isMounted) {
          if (propData) {
            setProp(propData);
            selectPropertyForBooking(propData);
          }
          if (reviewsData) setReviews(reviewsData);
          if (allPropsData && allPropsData.length > 0) setAllProps(allPropsData);
        }
      })
      .catch((err) => console.error('[Axios PropertyDetailPage error]', err))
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

  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();

  const similarProperties = useMemo(() => {
    if (!prop || !allProps || allProps.length === 0) return [];
    const others = allProps.filter((p) => String(p.id) !== String(prop.id));
    const sameCity = others.filter((p) => p.city === prop.city);
    const sameType = others.filter((p) => p.type === prop.type && p.city !== prop.city);
    const rest = others.filter((p) => p.city !== prop.city && p.type !== prop.type);
    return [...sameCity, ...sameType, ...rest].slice(0, 4);
  }, [prop, allProps]);

  if (loading && !prop) {
    return (
      <section className="pg on" id="p-prop" style={{ padding: '80px 0', textAlign: 'center' }}>
        <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--r)' }}>
          Chargement de l'hébergement via API (Axios)...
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
  const reviewBreakdowns = reviews.length > 0 ? reviews : (prop.reviews || []);

  return (
    <section className="pg on" id="p-prop">
      {/* Breadcrumbs matching tiki-ma.html */}
      <p style={{ color: 'var(--m)', marginTop: '18px' }}>
        <a
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer', textDecoration: 'none' }}
        >
          Accueil
        </a>{' '}
        › <span>{prop.city}</span> › <b>{prop.name}</b>
      </p>

      {/* Gallery matching tiki-ma.html with real photos & lightbox */}
      <div className="gal">
        {prop.gallery && prop.gallery.length > 0 ? (
          prop.gallery.slice(0, 5).map((photoUrl, idx) => (
            <div
              key={idx}
              style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => onOpenLightbox && onOpenLightbox(prop, idx)}
              title="Cliquer pour afficher la galerie"
            >
              <img
                src={photoUrl}
                alt={`${prop.name} - Photo ${idx + 1}`}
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
                      showToast('Galerie : ' + prop.gallery.length + ' photos');
                    }
                  }}
                >
                  Voir {prop.gallery.length} photos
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
              <button onClick={() => showToast('Galerie : 24 photos haute définition')}>
                Voir 24 photos
              </button>
            </div>
          </>
        )}
      </div>

      {/* Main content + Booking Widget exactly matching tiki-ma.html */}
      <div className="pb">
        <div>
          <span className="tag">{prop.type}</span>{' '}
          <span className="tag">Maison entière</span>{' '}
          <span className="tag g">✓ Superhôte</span>

          <h1 style={{ fontSize: '34px', letterSpacing: '-1px', margin: '12px 0 6px' }}>
            {prop.name}
          </h1>

          <p>
            ★ <b>{String(prop.rating).replace('.', ',')}</b> · {prop.reviewsCount} avis · {prop.city}
          </p>

          <div className="stats">
            <div>
              <b>{prop.bedrooms}</b>
              <span>Chambres</span>
            </div>
            <div>
              <b>{prop.guests}</b>
              <span>Voyageurs</span>
            </div>
            <div>
              <b>{prop.bathrooms}</b>
              <span>Salles de bain</span>
            </div>
            <div>
              <b>{prop.area || 320}</b>
              <span>m²</span>
            </div>
          </div>

          <p style={{ fontSize: '16px', color: '#444' }}>
            Niché au cœur de {prop.city}, ce bien a été restauré dans le respect des traditions
            marocaines. Patio, zellige et sérénité absolue à deux pas des souks.
          </p>

          <h3 style={{ marginTop: '26px' }}>Équipements</h3>
          <div className="am">
            {prop.amenities.map((item) => (
              <span key={item}>✓ {item}</span>
            ))}
            <span>✓ Cuisine équipée</span>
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

        {/* Right Column: Sticky Booking Widget & Host Card matching tiki-ma.html */}
        <div className="pb-sidebar">
          <div className="bw">
            <p style={{ fontSize: '22px' }}>
              <b>{fmt(prop.price)} MAD</b> <small>/ nuit</small>
            </p>
            <small style={{ color: 'var(--m)' }}>
              ★ {String(prop.rating).replace('.', ',')} · {prop.reviewsCount} avis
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

            {/* Travelers field matching design system */}
            <div className="bw-guests-field">
              <label className="bw-guests-label">Voyageurs</label>
              <div className="bw-guests-select-wrap">
                <select
                  className="bw-guests-select"
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(e.target.value)}
                >
                  {['1 voyageur', '2 voyageurs', '3 voyageurs', '4 voyageurs', '5 voyageurs', '6 voyageurs', '8 voyageurs et plus'].includes(guestsCount) ? null : (
                    <option value={guestsCount}>{guestsCount}</option>
                  )}
                  <option value="1 voyageur">1 voyageur</option>
                  <option value="2 voyageurs">2 voyageurs</option>
                  <option value="3 voyageurs">3 voyageurs</option>
                  <option value="4 voyageurs">4 voyageurs</option>
                  <option value="5 voyageurs">5 voyageurs</option>
                  <option value="6 voyageurs">6 voyageurs</option>
                  <option value="8 voyageurs et plus">8 voyageurs et plus</option>
                </select>
                <svg className="bw-guests-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </div>

            {/* Price breakdown matching tiki-ma.html */}
            <div id="tot" style={{ margin: '14px 0' }}>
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
              <div className="ln">
                <span>TVA (10%)</span>
                <span>{fmt(pricing.tva)} MAD</span>
              </div>
              <div className="ln t">
                <span>Total</span>
                <span>{fmt(pricing.total)} MAD</span>
              </div>
            </div>

            <button className="bt w" onClick={() => navigate('/book')}>
              Réserver maintenant
            </button>

            <button
              className="bt o w"
              style={{ marginTop: '8px' }}
              onClick={(e) => {
                toggleFavorite(prop.id, e);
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

            {/* Host Card - Karim El Mansouri */}
            <div className="hm" style={{ marginTop: '14px' }}>
              <div className="av">KM</div>
              <div>
                <b style={{ display: 'block' }}>Karim El Mansouri</b>
                <small style={{ color: 'var(--m)' }}>Superhôte · Depuis 2020</small>
              </div>
              <button
                className="bt o"
                style={{ marginLeft: 'auto', padding: '8px 14px' }}
                onClick={() => showToast('Message envoyé à Karim')}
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
    </section>
  );
};
