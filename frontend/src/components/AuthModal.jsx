import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { authApi } from '../services';
import { BrandLogo } from './BrandLogo';
import { GoogleButton } from './GoogleButton';

export const AuthModal = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Bienvenue sur tiki.ma',
  subtitle = 'Connectez-vous ou créez votre compte en quelques secondes',
}) => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const getDashboardPath = (role) => {
    const r = (role || 'traveler').toLowerCase();
    if (r === 'host' || r === 'immo' || r === 'hote') return '/dashboard/immo';
    if (r === 'auto' || r === 'loueur' || r === 'fleet') return '/dashboard/auto';
    if (r === 'mixte' || r === 'mixed') return '/dashboard/mixte';
    if (r === 'admin' || r === 'superadmin') return '/dashboard/admin';
    return '/dashboard/client';
  };

  const [step, setStep] = useState('identifier'); // 'identifier' | 'login' | 'signup' | 'otp'
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  if (!isOpen) return null;

  const resetAll = () => {
    setStep('identifier');
    setErrorMsg('');
    setPassword('');
    setConfirmPassword('');
    setOtpCode('');
  };

  const finishAuth = (dbUser, token) => {
    const loggedInUser = {
      id: dbUser.id,
      name: dbUser.name || fullName.trim() || email.split('@')[0],
      email: dbUser.email,
      phone: dbUser.phone || phone || undefined,
      role: dbUser.role === 'host' ? 'host' : dbUser.role === 'traveler' ? 'traveler' : dbUser.role,
      roles: dbUser.roles,
      active_role: dbUser.active_role,
      token,
    };
    login(loggedInUser);
    if (onSuccess) {
      onSuccess(loggedInUser);
    } else {
      navigate(getDashboardPath(loggedInUser.role));
    }
    if (onClose) onClose();
  };

  const handleIdentifierSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = identifier.trim();
    if (!clean) {
      setErrorMsg('Veuillez saisir votre téléphone ou adresse e-mail.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.checkIdentifier(clean);
      if (res?.type === 'phone') {
        setPhone(res.identifier || clean);
        setEmail(res?.exists ? res.identifier || clean : '');
      } else {
        setEmail(res?.identifier || clean.toLowerCase());
      }
      setStep(res?.exists ? 'login' : 'signup');
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          'Veuillez saisir une adresse e-mail ou un numéro de téléphone valide.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password) {
      setErrorMsg('Veuillez saisir votre mot de passe.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login(email || identifier.trim(), password);
      const token = res?.token || res?.data?.token;
      const dbUser = res?.user || res?.data?.user;
      if (!token || !dbUser) {
        setErrorMsg('Impossible de valider la connexion.');
        return;
      }
      showToast(`Bienvenue ${dbUser.name || ''} !`);
      finishAuth(dbUser, token);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || 'Identifiant ou mot de passe incorrect.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim()) {
      setErrorMsg('Veuillez renseigner votre nom complet.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Veuillez saisir votre adresse e-mail pour recevoir le code.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Les mots de passe ne correspondent pas.');
      return;
    }
    if (!acceptTerms) {
      setErrorMsg('Veuillez accepter les conditions générales.');
      return;
    }

    setLoading(true);
    try {
      const otpRes = await authApi.sendOtp(email.trim().toLowerCase());
      setStep('otp');
      showToast(otpRes?.message || `Code envoyé à ${email.trim().toLowerCase()}`);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Impossible d'envoyer le code de vérification."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Veuillez saisir le code à 6 chiffres reçu par e-mail.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register({
        fullName: fullName.trim(),
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password: password.trim(),
        password_confirmation: confirmPassword.trim(),
        role: 'traveler',
        otp_code: otpCode.trim(),
      });
      const dbUser = res?.user || res?.data?.user;
      const token = res?.token || res?.data?.token;
      if (!dbUser || !token) {
        setErrorMsg('Impossible de finaliser la création du compte.');
        return;
      }
      showToast('Compte créé avec succès ! Bienvenue sur tiki.ma');
      finishAuth(dbUser, token);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || 'Code de vérification invalide ou expiré.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="auth-modal-backdrop"
      onClick={() => {
        resetAll();
        if (onClose) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="auth-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#ffffff',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          position: 'relative',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <button
          type="button"
          onClick={() => {
            resetAll();
            if (onClose) onClose();
          }}
          aria-label="Fermer"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: 'none',
            background: '#f1f5f9',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          ✕
        </button>

        <div style={{ marginBottom: '12px' }}>
          <BrandLogo size="sm" />
        </div>
        <h2 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
          {step === 'login'
            ? 'Connexion'
            : step === 'signup'
              ? 'Finaliser votre inscription'
              : step === 'otp'
                ? 'Vérification par e-mail'
                : title}
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#64748b' }}>
          {subtitle}
        </p>

        {errorMsg && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '0.82rem',
              fontWeight: 600,
              marginBottom: '14px',
            }}
          >
            {errorMsg}
          </div>
        )}

        {step === 'identifier' && (
          <form onSubmit={handleIdentifierSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
              Téléphone ou adresse e-mail
            </label>
            <input
              type="text"
              placeholder="Ex: +212 6 12 34 56 78 ou vous@exemple.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              style={{ padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
              required
            />
            <button className="bt w" type="submit" disabled={loading}>
              {loading ? 'Vérification...' : 'Continuer'}
            </button>

            <div className="dv" style={{ margin: '6px 0' }}>ou</div>
            <GoogleButton role="voyageur" />
          </form>
        )}

        {step === 'login' && (
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '0.82rem', color: '#475569', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{email || identifier}</span>
              <button type="button" onClick={resetAll} style={{ background: 'none', border: 'none', color: '#1451f1', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}>
                Modifier
              </button>
            </div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
              Mot de passe
            </label>
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
              required
            />
            <button className="bt w" type="submit" disabled={loading}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        )}

        {step === 'signup' && (
          <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '0.82rem', color: '#475569', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{email || phone}</span>
              <button type="button" onClick={resetAll} style={{ background: 'none', border: 'none', color: '#1451f1', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}>
                Modifier
              </button>
            </div>
            <input
              type="text"
              placeholder="Nom complet"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              required
            />
            <input
              type="email"
              placeholder="Adresse e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              required
            />
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Mot de passe (8 caractères minimum)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              required
            />
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Confirmer le mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              required
            />
            <label style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.8rem', color: '#475569' }}>
              <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
              <span>J’accepte les CGU et la politique de confidentialité</span>
            </label>
            <button className="bt w" type="submit" disabled={loading}>
              {loading ? 'Envoi du code...' : 'Continuer'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px 12px', fontSize: '0.82rem', color: '#1e3a8a' }}>
              Un code à 6 chiffres a été envoyé à <strong>{email}</strong> (valable 10 minutes).
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Ex: 123456"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              style={{ textAlign: 'center', fontSize: '1.2rem', fontWeight: 800, letterSpacing: '0.25em', padding: '11px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
              required
            />
            <button className="bt w" type="submit" disabled={loading}>
              {loading ? 'Vérification...' : 'Vérifier et continuer'}
            </button>
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await authApi.sendOtp(email.trim().toLowerCase());
                  showToast('Nouveau code envoyé !');
                } catch {
                  setErrorMsg('Impossible de renvoyer le code.');
                } finally {
                  setLoading(false);
                }
              }}
              style={{ background: 'none', border: 'none', color: '#1451f1', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              Renvoyer le code
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
