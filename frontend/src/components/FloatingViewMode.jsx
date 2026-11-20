import React, { useState, useEffect } from 'react';
import { useAuth } from '../store';

export const FloatingViewMode = () => {
  const { isAuthenticated, user } = useAuth();
  const [isRealPhotos, setIsRealPhotos] = useState(() => {
    const saved = localStorage.getItem('tiki_real_photos_mode');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    if (isRealPhotos) {
      document.body.classList.add('show-real-photos');
    } else {
      document.body.classList.remove('show-real-photos');
    }
    localStorage.setItem('tiki_real_photos_mode', isRealPhotos.toString());
  }, [isRealPhotos]);

  const toggleMode = () => {
    setIsRealPhotos((prev) => !prev);
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <button
      type="button"
      className="floating-view-mode"
      id="btnTogglePhotoDesign"
      onClick={toggleMode}
      title={isRealPhotos ? 'Basculer vers le mode maquette' : 'Basculer vers les photos réelles'}
      aria-label="Basculer le mode d'affichage des photos"
    >
      <span id="viewModeIcon" style={{ display: 'inline-flex', alignItems: 'center' }}>
        {isRealPhotos ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" />
          </svg>
        )}
      </span>
      <span id="viewModeText">{isRealPhotos ? 'Photos Réelles' : 'Mode Maquette'}</span>
    </button>
  );
};
