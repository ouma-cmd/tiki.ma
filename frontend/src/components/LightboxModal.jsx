import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from './Icons';

export const LightboxModal = ({
  isOpen,
  onClose,
  photos = [],
  initialIndex = 0,
  title = '',
  subtitle = '',
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, isOpen]);

  const handleNext = useCallback(() => {
    if (!photos.length) return;
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  }, [photos.length]);

  const handlePrev = useCallback(() => {
    if (!photos.length) return;
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }, [photos.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    // Prevent background scrolling when modal is open
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, handleNext, handlePrev]);

  if (!isOpen || !photos || photos.length === 0) return null;

  const currentPhoto = typeof photos[currentIndex] === 'string'
    ? { url: photos[currentIndex], title: `${title} — Photo ${currentIndex + 1}` }
    : photos[currentIndex];

  return (
    <div
      className="lb-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Galerie photos en plein écran"
    >
      <div className="lb-container" onClick={(e) => e.stopPropagation()}>
        {/* Top bar */}
        <div className="lb-top">
          <div className="lb-info">
            <span className="lb-counter">
              {currentIndex + 1} / {photos.length}
            </span>
            {title && <span className="lb-title">{title}</span>}
            {subtitle && <small className="lb-sub"> · {subtitle}</small>}
          </div>

          <button
            className="lb-close"
            onClick={onClose}
            aria-label="Fermer la galerie"
            title="Fermer (Échap)"
          >
            ✕
          </button>
        </div>

        {/* Center: Main Photo + Nav Buttons */}
        <div className="lb-body">
          {photos.length > 1 && (
            <button
              className="lb-nav prev"
              onClick={handlePrev}
              aria-label="Photo précédente"
              title="Précédent (←)"
            >
              ‹
            </button>
          )}

          <div className="lb-view">
            <img
              src={currentPhoto.url}
              alt={currentPhoto.title || `Photo ${currentIndex + 1}`}
              className="lb-img"
              loading="eager"
            />
            {(currentPhoto.title || currentPhoto.caption) && (
              <div className="lb-caption">
                {currentPhoto.title && <b>{currentPhoto.title}</b>}
                {currentPhoto.caption && <p>{currentPhoto.caption}</p>}
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <button
              className="lb-nav next"
              onClick={handleNext}
              aria-label="Photo suivante"
              title="Suivant (→)"
            >
              ›
            </button>
          )}
        </div>

        {/* Bottom Thumbnails Strip */}
        {photos.length > 1 && (
          <div className="lb-thumbs">
            {photos.map((p, idx) => {
              const url = typeof p === 'string' ? p : p.url;
              return (
                <button
                  key={idx}
                  className={`lb-thumb ${idx === currentIndex ? 'active' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Aller à la photo ${idx + 1}`}
                >
                  <img src={url} alt={`Miniature ${idx + 1}`} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
