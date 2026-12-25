import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { useBooking, useAuth, useFavorites } from './store/hooks';
import { favoritesApi } from './services/api';
import {
  Header,
  Footer,
  MobileNav,
  CookieBanner,
  InfoModal,
  LightboxModal,
  Toast,
  FloatingChatWidget,
  FloatingViewMode,
} from './components';
import { FolderPickerModal } from './components/FolderPickerModal';
import { AuthModal } from './components/AuthModal';
import { AUTH_MODAL_EVENT, consumePendingFavorite, openFolderPicker } from './utils/stayFolders';
import { AppRoutes, ScrollToTop } from './router';

const AppContent = () => {
  const { selectPropertyForBooking } = useBooking();
  const { user, isAuthenticated, logout } = useAuth();
  const { setAllFavorites, isFavorite, toggleFavorite } = useFavorites();
  const routerNavigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const [favAuthModalOpen, setFavAuthModalOpen] = useState(false);

  useEffect(() => {
    const onOpenAuth = () => setFavAuthModalOpen(true);
    const onSessionExpired = () => {
      if (isAuthenticated) {
        logout();
      }
    };
    window.addEventListener(AUTH_MODAL_EVENT, onOpenAuth);
    window.addEventListener('tiki:session-expired', onSessionExpired);
    return () => {
      window.removeEventListener(AUTH_MODAL_EVENT, onOpenAuth);
      window.removeEventListener('tiki:session-expired', onSessionExpired);
    };
  }, [isAuthenticated, logout]);

  // Synchronisation globale des Favoris MySQL pour l'utilisateur connecté (survie F5 & isolation stricte)
  useEffect(() => {
    let isMounted = true;
    let isLoggingOut = false;
    let hasSession = false;
    try {
      isLoggingOut = sessionStorage.getItem('tiki_logging_out') === '1';
      hasSession = Boolean(
        localStorage.getItem('tiki_auth_user') ||
          localStorage.getItem('token') ||
          localStorage.getItem('auth_token')
      );
    } catch {}

    if (isAuthenticated && user?.id && !isLoggingOut && hasSession) {
      favoritesApi.getFavorites()
        .then((res) => {
          if (!isMounted) return;
          if (res?.unauthorized) {
            setAllFavorites([]);
            logout();
            return;
          }
          if (Array.isArray(res?.favorite_ids)) {
            setAllFavorites(res.favorite_ids);
          } else if (Array.isArray(res?.favorites)) {
            const keys = [];
            (res.property_ids || []).forEach(pid => keys.push(Number(pid), String(pid), `prop-${pid}`, `property-${pid}`));
            (res.car_ids || []).forEach(cid => keys.push(`car-${cid}`, `vehicle-${cid}`));
            setAllFavorites(keys);
          }
          const pending = consumePendingFavorite();
          if (pending) {
            if (pending.payload) {
              const isCar = typeof pending.payload === 'object' && (pending.payload.type === 'car' || pending.payload.car_id);
              const rawId = typeof pending.payload === 'object' ? (pending.payload.car_id || pending.payload.id) : pending.payload;
              if (!isFavorite(rawId, isCar ? 'car' : null)) {
                toggleFavorite(pending.payload);
              }
            }
            if (pending.folderItem) {
              setTimeout(() => openFolderPicker(pending.folderItem), 120);
            }
          }
        })
        .catch((err) => {
          console.warn('[App] Erreur chargement initial des favoris MySQL:', err);
        });
    } else if (!isAuthenticated) {
      setAllFavorites([]);
    }
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id]);

  // App-level state
  const [selectedCar, setSelectedCar] = useState(null);
  const [destinationQuery, setDestinationQuery] = useState('');
  const [searchGuests, setSearchGuests] = useState(0);
  const [infoModalKey, setInfoModalKey] = useState(null);

  // Global Image Lightbox Modal State
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    photos: [],
    initialIndex: 0,
    title: '',
    subtitle: '',
  });

  const handleSelectProperty = (prop) => {
    selectPropertyForBooking(prop);
    routerNavigate(`/property/${prop.id}`);
  };

  const handleSelectCar = (car) => {
    setSelectedCar(car);
    routerNavigate(`/car/${car.id}`, { state: car });
  };

  const handleOpenLightbox = (item, initialIndex = 0) => {
    if (!item) return;
    const photos = item.photos || item.gallery || (item.image ? [item.image] : []);
    if (photos.length === 0) return;

    setLightboxState({
      isOpen: true,
      photos,
      initialIndex,
      title: item.name || `${item.brand} ${item.model}`,
      subtitle: item.city || item.specs || '',
    });
  };

  const handleCloseLightbox = () => {
    setLightboxState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSearchSubmit = () => {
    const q = destinationQuery ? `q=${encodeURIComponent(destinationQuery)}` : '';
    const g = searchGuests > 0 ? `guests=${searchGuests}` : '';
    const qs = [q, g].filter(Boolean).join('&');
    routerNavigate(qs ? `/search?${qs}` : '/search');
  };

  return (
    <>
      <ScrollToTop />

      <a className="skip" href="#main">
        Aller au contenu
      </a>

      {/* Global Header */}
      <Header
        onSearchSubmit={handleSearchSubmit}
        destinationQuery={destinationQuery}
        setDestinationQuery={setDestinationQuery}
        searchGuests={searchGuests}
        setSearchGuests={setSearchGuests}
      />

      {/* Route Views */}
      <main id="main" className={isDashboard ? 'main-fluid-dashboard' : ''}>
        <AppRoutes
          destinationQuery={destinationQuery}
          searchGuests={searchGuests}
          selectedCar={selectedCar}
          onSelectProperty={handleSelectProperty}
          onSelectCar={handleSelectCar}
          onOpenLightbox={handleOpenLightbox}
        />
      </main>

      {/* Global Footer */}
      <Footer onOpenInfoModal={(key) => setInfoModalKey(key)} />

      {/* Mobile Bottom Navigation Bar (visible <= 1000px) */}
      <MobileNav />

      {/* Global Modals & Notifications */}
      <CookieBanner />
      <FolderPickerModal />
      <AuthModal
        isOpen={favAuthModalOpen}
        onClose={() => setFavAuthModalOpen(false)}
        onSuccess={() => setFavAuthModalOpen(false)}
        title="Connectez-vous pour enregistrer vos favoris"
        subtitle="Retrouvez vos séjours, véhicules et dossiers sur tous vos appareils"
      />
      <InfoModal modalKey={infoModalKey} onClose={() => setInfoModalKey(null)} />
      <LightboxModal
        isOpen={lightboxState.isOpen}
        onClose={handleCloseLightbox}
        photos={lightboxState.photos}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        subtitle={lightboxState.subtitle}
      />

      {/* Bouton Flottant Mode Photos Réelles (Bas-Gauche) - Visible uniquement si connecté */}
      {isAuthenticated && <FloatingViewMode />}

      {/* Widget de Messagerie Flottant Style LinkedIn (Bas-Droite) - Visible uniquement si connecté */}
      {isAuthenticated && <FloatingChatWidget />}
    </>
  );
};

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
      <Toast />
    </Provider>
  );
}
