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
  ContactPage,
  HostGatewayPage,
  ServicesPage,
  UserDashboard,
  ImmoDashboard,
  AutoDashboard,
  DriverDashboard,
  AdminDashboard,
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
      <Route path="/auto" element={<Navigate to="/services" replace />} />

      <Route path="/book" element={<BookingPage />} />
      <Route path="/owner" element={<OwnerPage />} />

      <Route path="/auth" element={<AuthPage />} />
      <Route path="/reg" element={<Navigate to="/auth" replace />} />

      {/* ========================================================= */}
      {/* Contrôle d'Accès aux Tableaux de Bord par Rôles (RBAC)    */}
      {/* ========================================================= */}
      {/* 1. Point d'entrée général : redirige automatiquement vers /dashboard/{role} */}
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/dash" element={<Navigate to="/dashboard" replace />} />

      {/* 2. Tableau de bord Voyageur (user / traveler) */}
      <Route element={<ProtectedRoute allowedRoles={['user', 'traveler']} />}>
        <Route path="/dashboard/user" element={<UserDashboard />} />
        <Route path="/dashboard/traveler" element={<Navigate to="/dashboard/user" replace />} />
      </Route>

      {/* 3. Tableau de bord Hôte Immobilier (immo / host) */}
      <Route element={<ProtectedRoute allowedRoles={['immo', 'host']} />}>
        <Route path="/dashboard/immo" element={<ImmoDashboard />} />
        <Route path="/dashboard/host" element={<Navigate to="/dashboard/immo" replace />} />
      </Route>

      {/* 4. Tableau de bord Flotte Automobile & Conciergerie (auto) */}
      <Route element={<ProtectedRoute allowedRoles={['auto']} />}>
        <Route path="/dashboard/auto" element={<AutoDashboard />} />
      </Route>

      {/* 5. Tableau de bord Administrateur (admin) */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/dashboard/admin" element={<AdminDashboard />} />
      </Route>

      {/* 6. Espace Chauffeur VIP (driver) */}
      <Route element={<ProtectedRoute allowedRoles={['driver']} />}>
        <Route path="/dashboard/driver" element={<DriverDashboard />} />
      </Route>

      {/* Autres pages & Passerelles */}
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/host-access" element={<HostGatewayPage />} />

      {/* Redirection fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
