import React from 'react';
import { INFO_MODAL_DATA } from '../data/constants';

export const InfoModal = ({ modalKey, onClose }) => {
  if (!modalKey || !INFO_MODAL_DATA[modalKey]) return null;
  const { title, text } = INFO_MODAL_DATA[modalKey];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{text}</p>
        <button className="bt w" onClick={onClose}>
          Fermer
        </button>
      </div>
    </div>
  );
};
