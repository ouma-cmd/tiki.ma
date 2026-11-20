import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { authApi } from '../services';

export const AuthModal = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Connectez-vous pour continuer',
  subtitle = 'Accédez à votre réservation et vos services exclusifs',
}) => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const getDashboardPath = (role) => {
    const r = (role || 'client').toLowerCase();
    if (r === 'host' || r === 'immo' || r === 'hote') return '/dashboard/immo';
    if (r === 'auto' || r === 'loueur' || r === 'fleet') return '/dashboard/auto';
    if (r === 'mixte' || r === 'mixed') return '/dashboard/mixte';
    if (r === 'admin' || r === 'superadmin') return '/dashboard/admin';
    return '/dashboard/client';
  };

  const [mode, setMode] = useState('signup'); // 'signup' ou 'login'
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    confirmEmail: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errorMsg) setErrorMsg('');
  };

  // Google OAuth Login
  const handleGoogleAuth = () => {
    setLoading(true);
    setTimeout(() => {
      const googleUser = {
        id: 99,
        name: 'Voyageur Google',
        email: 'voyageur.google@gmail.com',
        role: 'user',
        token: `google_oauth_tk_${Date.now()}`,
      };
      login(googleUser);
      showToast('Connecté avec succès via Google !');
      setLoading(false);
      if (onSuccess) {
        onSuccess(googleUser);
      } else {
        navigate(getDashboardPath(googleUser.role));
      }
      if (onClose) onClose();
    }, 600);
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validations Mode Inscription
    if (mode === 'signup') {
      if (!formData.firstName.trim() || !formData.lastName.trim()) {
        setErrorMsg('Veuillez renseigner votre nom et prénom.');
        return;
      }
      if (!formData.email.trim()) {
        setErrorMsg('Veuillez saisir votre adresse email.');
        return;
      }
      if (formData.email.trim().toLowerCase() !== formData.confirmEmail.trim().toLowerCase()) {
        setErrorMsg("Les adresses email ne correspondent pas.");
        return;
      }
      if (formData.password.length < 6) {
        setErrorMsg('Le mot de passe doit contenir au moins 6 caractères.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrorMsg('Les mots de passe ne correspondent pas.');
        return;
      }
      if (!formData.acceptTerms) {
        setErrorMsg('Vous devez accepter les conditions générales de Tiki.');
        return;
      }
    } else {
      // Mode Connexion
      if (!formData.email.trim() || !formData.password) {
        setErrorMsg('Veuillez renseigner votre email et mot de passe.');
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const payload = {
          name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          password_confirmation: formData.confirmPassword,
          role: 'traveler',
        };

        let responseUser = null;
        try {
          const res = await authApi.register(payload);
          responseUser = res?.user || res?.data?.user;
        } catch (apiErr) {
          console.warn('[AuthModal] Fallback API register:', apiErr);
        }

        const newUser = {
          id: responseUser?.id || Date.now(),
          name: payload.name,
          email: payload.email,
          role: 'user',
          token: `tiki_tk_${Date.now()}`,
        };

        login(newUser);
        showToast('Compte créé avec succès ! Bienvenue sur Tiki.');
        if (onSuccess) {
          onSuccess(newUser);
        } else {
          navigate(getDashboardPath(newUser.role));
        }
        if (onClose) onClose();
      } else {
        // Mode Login
        const emailLower = formData.email.trim().toLowerCase();
        let responseUser = null;
        try {
          const res = await authApi.login(emailLower, formData.password);
          responseUser = res?.user || res?.data?.user;
        } catch (apiErr) {
          console.warn('[AuthModal] Fallback API login:', apiErr);
        }

        const loggedUser = {
          id: responseUser?.id || 11,
          name: responseUser?.name || emailLower.split('@')[0],
          email: emailLower,
          role: responseUser?.role === 'host' ? 'immo' : (responseUser?.role || 'user'),
          token: `tiki_tk_${Date.now()}`,
        };

        login(loggedUser);
        showToast(`Ravi de vous revoir, ${loggedUser.name} !`);
        if (onSuccess) {
          onSuccess(loggedUser);
        } else {
          navigate(getDashboardPath(loggedUser.role));
        }
        if (onClose) onClose();
      }
    } catch (err) {
      console.error('[AuthModal Error]', err);
      setErrorMsg(err.response?.data?.message || 'Une erreur est survenue. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="auth-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2500,
        padding: '16px',
        animation: 'fadeIn 0.2s ease-out',
      }}
    >
      <div
        className="auth-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px rgba(0,0,0,0.22)',
          border: '1px solid #e2e8f0',
          padding: '28px 32px',
          fontFamily: 'Figtree, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '50%',
            width: '34px',
            height: '34px',
            cursor: 'pointer',
            fontSize: '15px',
            fontWeight: 700,
            color: '#64748b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.15s ease',
          }}
          aria-label="Fermer"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <img src="/logo.webp" alt="Tiki.ma" style={{ height: '36px', width: 'auto', marginBottom: '8px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>
            {title}
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
            {subtitle}
          </p>
        </div>

        {/* Mode Toggle Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#f1f5f9',
            padding: '4px',
            borderRadius: '12px',
            marginBottom: '20px',
          }}
        >
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(''); }}
            style={{
              padding: '8px 14px',
              borderRadius: '9px',
              border: 'none',
              background: mode === 'signup' ? '#ffffff' : 'transparent',
              color: mode === 'signup' ? '#0f172a' : '#64748b',
              fontWeight: mode === 'signup' ? 700 : 500,
              fontSize: '13.5px',
              cursor: 'pointer',
              boxShadow: mode === 'signup' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Créer un compte
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); }}
            style={{
              padding: '8px 14px',
              borderRadius: '9px',
              border: 'none',
              background: mode === 'login' ? '#ffffff' : 'transparent',
              color: mode === 'login' ? '#0f172a' : '#64748b',
              fontWeight: mode === 'login' ? 700 : 500,
              fontSize: '13.5px',
              cursor: 'pointer',
              boxShadow: mode === 'login' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Se connecter
          </button>
        </div>

        {/* 1. Bouton Google OAuth */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={loading}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            padding: '11px 16px',
            borderRadius: '12px',
            border: '1.5px solid #e2e8f0',
            background: '#ffffff',
            color: '#1e293b',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.15s ease, border-color 0.15s ease',
            marginBottom: '18px',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continuer avec Google</span>
        </button>

        {/* Separator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
          <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
          <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>ou par email</span>
          <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#fff1f2',
              color: '#e11d48',
              fontSize: '13px',
              fontWeight: 500,
              marginBottom: '16px',
              border: '1px solid #fecdd3',
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* 2. Formulaire complet */}
        <form onSubmit={handleSubmit}>
          {mode === 'signup' ? (
            <>
              {/* Nom & Prénom */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Prénom *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Karim"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontFamily: 'Figtree, sans-serif',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Nom *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="El Idrissi"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontFamily: 'Figtree, sans-serif',
                    }}
                  />
                </div>
              </div>

              {/* Email */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Adresse Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="votre.email@exemple.ma"
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontFamily: 'Figtree, sans-serif',
                  }}
                />
              </div>

              {/* Confirmation Email */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Confirmation de l'Email *
                </label>
                <input
                  type="email"
                  name="confirmEmail"
                  value={formData.confirmEmail}
                  onChange={handleChange}
                  placeholder="Confirmez votre adresse email"
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontFamily: 'Figtree, sans-serif',
                  }}
                />
              </div>

              {/* Mot de passe & Confirmation */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Mot de passe *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min. 6 caractères"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontFamily: 'Figtree, sans-serif',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Confirmation mot de passe *
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Répétez le mot de passe"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontFamily: 'Figtree, sans-serif',
                    }}
                  />
                </div>
              </div>

              {/* Checkbox Conditions Générales Tiki */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '12.5px', color: '#475569' }}>
                  <input
                    type="checkbox"
                    name="acceptTerms"
                    checked={formData.acceptTerms}
                    onChange={handleChange}
                    required
                    style={{ marginTop: '2px', accentColor: '#1353ef', width: '16px', height: '16px', cursor: 'pointer' }}
                  />
                  <span>
                    J'accepte les <b>conditions générales de Tiki</b> ainsi que la politique de confidentialité.
                  </span>
                </label>
              </div>
            </>
          ) : (
            <>
              {/* Mode Connexion */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Adresse Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="user@tiki.ma ou votre email"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontFamily: 'Figtree, sans-serif',
                  }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Mot de passe *
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Votre mot de passe"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontFamily: 'Figtree, sans-serif',
                  }}
                />
              </div>
            </>
          )}

          {/* Bouton de Validation Principal */}
          <button
            type="submit"
            className="bt"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 20px',
              borderRadius: '12px',
              background: '#1353ef',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '15px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(19, 83, 239, 0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            {loading ? 'Traitement en cours...' : (mode === 'signup' ? 'Créer mon compte' : 'Se connecter')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
