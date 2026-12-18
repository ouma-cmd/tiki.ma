import React, { useState } from 'react';

export const CookieBanner = () => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem('tk-ck') !== null;
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleChoice = (val) => {
    setDismissed(true);
    try {
      localStorage.setItem('tk-ck', String(val));
    } catch {}
  };

  return (
    <div
      id="ck"
      role="dialog"
      aria-label="Préférences de confidentialité"
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '20px',
        right: '20px',
        maxWidth: '460px',
        zIndex: 95,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '18px',
        boxShadow: '0 16px 40px rgba(15, 23, 42, 0.14)',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
        <span>🍪</span>
        <span>Confidentialité sur tiki.ma</span>
      </div>
      <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
        Nous utilisons des cookies essentiels pour sécuriser votre session et mémoriser vos favoris, ainsi que des cookies d’amélioration d’expérience.
      </p>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="bt o"
          onClick={() => handleChoice(0)}
          style={{ padding: '8px 14px', fontSize: '0.82rem', borderRadius: '10px' }}
        >
          Essentiels uniquement
        </button>
        <button
          type="button"
          className="bt"
          onClick={() => handleChoice(1)}
          style={{ padding: '8px 16px', fontSize: '0.82rem', borderRadius: '10px' }}
        >
          Tout accepter
        </button>
      </div>
    </div>
  );
};
