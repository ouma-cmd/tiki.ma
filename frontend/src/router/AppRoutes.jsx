import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import {
  HomePage,
  SearchPage,
  PropertyDetailPage,
  CarsPage,
  CarDetailPage,
  BookingPage,
  OwnerPage,
  AuthPage,
  Login,
  OAuthCallback,
  ContactPage,
  HostGatewayPage,
  ServicesPage,
  HelpPage,
  AboutPage,
  TermsPage,
  PrivacyPage,
  ClientDashboard,
  HosterImmoDashboard,
  LoueurAutoDashboard,
  MixteDashboard,
  SuperAdminDashboard,
} from '../pages';

import { ProtectedRoute } from './ProtectedRoute';
import { DashboardRedirect } from './DashboardRedirect';

export const AppRoutes = ({
  destinationQuery,
  searchGuests,
  selectedCar,
  onSelectProperty,
  onSelectCar,
  onOpenLightbox,
}) => {
  return (
    <Routes>
      {/* Routes Publiques */}
      <Route
        path="/"
        element={
          <HomePage
            onSelectProperty={onSelectProperty}
            onSelectCar={onSelectCar}
            onOpenLightbox={onOpenLightbox}
          />
        }
      />

      <Route
        path="/search"
        element={
          <SearchPage
            destinationQuery={destinationQuery}
            guestsQuery={searchGuests}
            onSelectProperty={onSelectProperty}
            onOpenLightbox={onOpenLightbox}
          />
        }
      />

      <Route
        path="/property/:id"
        element={<PropertyDetailPage onOpenLightbox={onOpenLightbox} />}
      />
      <Route
        path="/properties/:id"
        element={<PropertyDetailPage onOpenLightbox={onOpenLightbox} />}
      />
      <Route
        path="/logement/:id"
        element={<PropertyDetailPage onOpenLightbox={onOpenLightbox} />}
      />

      <Route
        path="/cars"
        element={<CarsPage onSelectCar={onSelectCar} onOpenLightbox={onOpenLightbox} />}
      />

      <Route
        path="/car/:id"
        element={<CarDetailPage car={selectedCar} onOpenLightbox={onOpenLightbox} />}
      />

      <Route path="/services" element={<ServicesPage />} />
      <Route path="/concierge" element={<ServicesPage />} />

      <Route path="/book" element={<BookingPage />} />
      <Route path="/checkout" element={<BookingPage />} />
      <Route path="/owner" element={<OwnerPage />} />

      {/* Authentification & Connexion */}
      <Route path="/login" element={<Login initialMode="login" />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/auth/callback" element={<OAuthCallback />} />
      <Route path="/reg" element={<Navigate to="/auth?mode=signup" replace />} />

      {/* ========================================================= */}
      {/* Contrôle d'Accès aux 5 Tableaux de Bord Officiels (RBAC)  */}
      {/* ========================================================= */}

      {/* 1. Point d'entrée général : redirige automatiquement selon user.role */}
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/dash" element={<Navigate to="/dashboard" replace />} />

      {/* 2. Espace Voyageur (Client) : /dashboard/client */}
      <Route path="/dashboard/client" element={<ClientDashboard />} />
      <Route path="/dashboard/client/*" element={<ClientDashboard />} />
      <Route path="/dashboard/voyageur" element={<Navigate to="/dashboard/client" replace />} />
      <Route path="/traveler" element={<Navigate to="/dashboard/client" replace />} />
      <Route path="/traveler/*" element={<Navigate to="/dashboard/client" replace />} />
      <Route path="/dashboard/user" element={<Navigate to="/dashboard/client" replace />} />
      <Route path="/dashboard/traveler" element={<Navigate to="/dashboard/client" replace />} />

      {/* 3. Espace Hôte Immobilier : /dashboard/host-immo & /dashboard/immo */}
      <Route path="/dashboard/host-immo" element={<HosterImmoDashboard />} />
      <Route path="/dashboard/host-immo/*" element={<HosterImmoDashboard />} />
      <Route path="/dashboard/immo" element={<HosterImmoDashboard />} />
      <Route path="/dashboard/immo/*" element={<HosterImmoDashboard />} />
      <Route path="/immo" element={<Navigate to="/dashboard/host-immo" replace />} />
      <Route path="/immo/*" element={<Navigate to="/dashboard/host-immo" replace />} />
      <Route path="/dashboard/host" element={<Navigate to="/dashboard/host-immo" replace />} />

      {/* 4. Espace Loueur Auto : /dashboard/host-auto & /dashboard/auto */}
      <Route path="/dashboard/host-auto" element={<LoueurAutoDashboard />} />
      <Route path="/dashboard/host-auto/*" element={<LoueurAutoDashboard />} />
      <Route path="/dashboard/auto" element={<LoueurAutoDashboard />} />
      <Route path="/dashboard/auto/*" element={<LoueurAutoDashboard />} />
      <Route path="/auto" element={<Navigate to="/dashboard/host-auto" replace />} />
      <Route path="/auto/*" element={<Navigate to="/dashboard/host-auto" replace />} />

      {/* 5. Profil Mixte (3-en-1) : /dashboard/mixte */}
      <Route path="/dashboard/mixte" element={<MixteDashboard />} />
      <Route path="/dashboard/mixte/*" element={<MixteDashboard />} />
      <Route path="/dashboard/profile" element={<Navigate to="/dashboard/mixte" replace />} />
      <Route path="/dashboard/mixed" element={<Navigate to="/dashboard/mixte" replace />} />
      <Route path="/profile" element={<Navigate to="/dashboard/mixte" replace />} />

      {/* 6. Console Administration : /dashboard/admin */}
      <Route path="/dashboard/admin" element={<SuperAdminDashboard />} />
      <Route path="/dashboard/admin/*" element={<SuperAdminDashboard />} />
      <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
      <Route path="/admin/*" element={<Navigate to="/dashboard/admin" replace />} />

      {/* Pages d'Assistance & FAQ */}
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/aide" element={<HelpPage />} />
      <Route path="/help" element={<Navigate to="/aide" replace />} />
      <Route path="/faq" element={<Navigate to="/aide" replace />} />

      {/* Pages Information & Légales */}
      <Route path="/a-propos" element={<AboutPage />} />
      <Route path="/about" element={<Navigate to="/a-propos" replace />} />
      <Route path="/cgu" element={<TermsPage />} />
      <Route path="/terms" element={<Navigate to="/cgu" replace />} />
      <Route path="/confidentialite" element={<PrivacyPage />} />
      <Route path="/privacy" element={<Navigate to="/confidentialite" replace />} />

      <Route path="/host-access" element={<HostGatewayPage />} />

      {/* Redirection fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
