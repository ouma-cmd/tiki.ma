import React, { useState } from 'react';

export const CookieBanner = () => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem('tk-ck') !== null;
    } catch (e) {
      return false;
    }
  });

  if (dismissed) return null;

  const handleChoice = (val) => {
    setDismissed(true);
    try {
      localStorage.setItem('tk-ck', String(val));
    } catch (e) {}
  };

  return (
    <div id="ck" className="ck2">
      <span>Nous utilisons des cookies pour améliorer votre expérience.</span>
      <button className="bt o" onClick={() => handleChoice(0)}>
        Refuser
      </button>
      <button className="bt" onClick={() => handleChoice(1)}>
        Accepter
      </button>
    </div>
  );
};
