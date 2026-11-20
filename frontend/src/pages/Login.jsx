import React from 'react';
import { AuthPage } from './AuthPage';

/**
 * Page de Connexion dédiée Tiki.ma (Login.jsx)
 * Point d'accès direct pour la route /login
 * Gère l'authentification et la redirection instantanée par rôle utilisateur
 */
export const Login = (props) => {
  return <AuthPage {...props} initialMode="login" />;
};

export default Login;
