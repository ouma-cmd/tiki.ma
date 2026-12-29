import React from 'react';
import { PROPERTY_TYPE_COLORS, fmt } from '../data/constants';
import { Icon } from './Icons';
import { useAuth, useFavorites } from '../store';
import { formatPropertyImageUrl } from '../utils/imageHelper';
import { openAuthModalForFavorite, openFolderPicker } from '../utils/stayFolders';

export const PropertyCard = ({ property, onClick, onOpenLightbox }) => {
  const { user, isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const colors = PROPERTY_TYPE_COLORS[property.type] || PROPERTY_TYPE_COLORS.Riad;
  const fav = isFavorite(property.id);

  const getBadgeLabel = (tag) => {
    if (tag === 'Top Riad') return 'Coup de cœur';
    if (tag === 'Piscine') return 'Piscine privée';
    return tag;
  };

  const title = property.title || property.name || 'Hébergement Tiki';
  const price = property.price_per_night ?? property.price ?? 0;
  const ratingDisplay = property.reviews_avg_rating
    ? Number(property.reviews_avg_rating).toFixed(1).replace('.', ',')
    : (property.rating ? String(property.rating).replace('.', ',') : 'Nouveau');
  const reviewCount = property.reviews_count ?? property.reviewsCount ?? 0;
  const rawImageSrc =
    property.image ||
    (Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null) ||
    (Array.isArray(property.gallery) && property.gallery.length > 0 ? property.gallery[0] : null);
  const imageSrc = formatPropertyImageUrl(rawImageSrc);

  return (
    <div className="cd" onClick={onClick}>
      <div
        className="ph"
        style={{
          background: `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})`,
        }}
      >
        {imageSrc && (
          <img
            src={imageSrc}
            alt={title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <Icon name={colors.icon} />
        {property.tag && <i className="bd">{getBadgeLabel(property.tag)}</i>}
        <button
          className={`hr ${fav ? 'on' : ''}`}
          aria-label="Favori"
          onClick={(e) => {
            e.stopPropagation();
            const folderItem = {
              itemKey: `prop-${property.id}`,
              title: title,
              city: property.city,
              image: imageSrc || '',
            };
            if (!isAuthenticated || !user?.id) {
              openAuthModalForFavorite({ payload: property.id, folderItem });
              return;
            }
            const wasFav = fav;
            toggleFavorite(property.id, e);
            if (!wasFav) {
              openFolderPicker(folderItem);
            }
          }}
        >
          <Icon name="heart" />
        </button>
        {fav && (
          <button
            type="button"
            aria-label="Ajouter à un dossier séjour"
            title="Classer dans un dossier séjour"
            onClick={(e) => {
              e.stopPropagation();
              openFolderPicker({
                itemKey: `prop-${property.id}`,
                title: title,
                city: property.city,
                image: imageSrc || '',
              });
            }}
            style={{
              position: 'absolute',
              top: '12px',
              right: '50px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.92)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
              zIndex: 5,
            }}
          >
            📁
          </button>
        )}
      </div>

      <b>
        {property.type || 'Logement'} · {property.city || 'Maroc'}
        {property.neighborhood || property.quartier ? ` · ${property.neighborhood || property.quartier}` : ''}
      </b>
      <p>{title}</p>
      <p style={{ color: '#111827' }}>
        <strong style={{ color: '#000000', fontWeight: 700 }}>{fmt(price)} MAD</strong>{' '}
        <span style={{ color: '#4B5563' }}>/ nuit</span>{' '}
        <span style={{ color: '#111827', fontWeight: 600 }}>· ★ {ratingDisplay}</span>{' '}
        {reviewCount > 0 ? <span style={{ color: '#6B7280' }}>({reviewCount})</span> : ''}
      </p>
    </div>
  );
};
