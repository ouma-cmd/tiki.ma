import React, { useEffect, useState } from 'react';
import { useAuth, useToast } from '../store';
import {
  FOLDER_PICKER_EVENT,
  STAY_FOLDERS_EVENT,
  createStayFolder,
  deleteStayFolder,
  getStayFolders,
  openAuthModalForFavorite,
  toggleItemInStayFolder,
} from '../utils/stayFolders';

export const FolderPickerModal = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id;

  const [item, setItem] = useState(null);
  const [folders, setFolders] = useState(() => getStayFolders(userId));
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    setFolders(getStayFolders(userId));
  }, [userId]);

  useEffect(() => {
    const onOpen = (e) => {
      if (!userId) {
        openAuthModalForFavorite({ folderItem: e.detail || null });
        return;
      }
      setFolders(getStayFolders(userId));
      setCreating(false);
      setNewName('');
      setItem(e.detail || null);
    };
    const onSync = () => setFolders(getStayFolders(userId));
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setItem(null);
      }
    };
    window.addEventListener(FOLDER_PICKER_EVENT, onOpen);
    window.addEventListener(STAY_FOLDERS_EVENT, onSync);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(FOLDER_PICKER_EVENT, onOpen);
      window.removeEventListener(STAY_FOLDERS_EVENT, onSync);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [userId]);

  if (!item) return null;

  const itemKey = item.itemKey;
  const itemImage = item.image || '';

  const handleCreate = (e) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) {
      showToast('Veuillez saisir un nom de dossier (ex: Dakhla)');
      return;
    }
    const created = createStayFolder(userId, clean, itemImage);
    if (created && itemKey) {
      toggleItemInStayFolder(userId, created.id, itemKey, itemImage);
    }
    setFolders(getStayFolders(userId));
    setNewName('');
    setCreating(false);
    showToast(`Enregistré dans "${clean}"`);
  };

  return (
    <div
      onClick={() => setItem(null)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 42, 0.52)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Enregistrer en favori"
        style={{
          width: '100%',
          maxWidth: '480px',
          background: '#ffffff',
          borderRadius: '22px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.24)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            position: 'relative',
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0',
            textAlign: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => setItem(null)}
            aria-label="Fermer"
            title="Fermer"
            style={{
              position: 'absolute',
              right: '16px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: 'none',
              background: '#f1f5f9',
              color: '#0f172a',
              fontSize: '1.05rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ×
          </button>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', padding: '0 40px' }}>
            {creating ? 'Créer une nouvelle liste de favoris' : 'Enregistrer en favori'}
          </h3>
          {item.title && !creating && (
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 40px' }}>
              {item.title}
            </div>
          )}
        </div>

        {/* Body */}
        {creating ? (
          <form onSubmit={handleCreate} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                Nom du dossier
              </label>
              <input
                type="text"
                maxLength={50}
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Dakhla, Week-end Marrakech..."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.92rem',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '6px', textAlign: 'right' }}>
                {newName.length}/50 caractères
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
              <button
                type="button"
                className="bt o"
                onClick={() => setCreating(false)}
                style={{ padding: '10px 16px', borderRadius: '12px', fontSize: '0.86rem' }}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bt"
                style={{ padding: '10px 18px', borderRadius: '12px', fontSize: '0.86rem' }}
              >
                Créer et enregistrer
              </button>
            </div>
          </form>
        ) : (
          <>
            <div style={{ padding: '18px 20px', maxHeight: '340px', overflowY: 'auto' }}>
              {folders.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '28px 16px',
                    background: '#f8fafc',
                    borderRadius: '16px',
                    border: '1px dashed #cbd5e1',
                  }}
                >
                  <div style={{ fontSize: '1.8rem', marginBottom: '8px', color: '#1451f1' }}>♡</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                    Aucune liste de favoris pour le moment
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                    Créez votre premier dossier (ex. « Dakhla ») pour organiser vos séjours et locations.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '14px' }}>
                  {folders.map((folder) => {
                    const count = (folder.itemKeys || []).length;
                    const isSelected = (folder.itemKeys || []).includes(itemKey);
                    return (
                      <div
                        key={folder.id}
                        onClick={() => {
                          const next = toggleItemInStayFolder(userId, folder.id, itemKey, itemImage);
                          setFolders(next);
                          showToast(isSelected ? `Retiré de "${folder.name}"` : `Ajouté à "${folder.name}"`);
                        }}
                        style={{
                          cursor: 'pointer',
                          borderRadius: '16px',
                          border: isSelected ? '2px solid #1451f1' : '1px solid #e2e8f0',
                          background: isSelected ? '#eff6ff' : '#ffffff',
                          padding: '8px',
                          transition: 'all 0.15s ease',
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            height: '108px',
                            borderRadius: '12px',
                            background: count > 0 && folder.coverImage
                              ? `url("${folder.coverImage}") center/cover no-repeat`
                              : 'linear-gradient(135deg, #f1f5f9, #e2e8f0)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                            overflow: 'hidden',
                          }}
                        >
                          {(count === 0 || !folder.coverImage) && (
                            <span style={{ fontSize: '1.6rem', color: isSelected ? '#1451f1' : '#94a3b8' }}>
                              {isSelected ? '♥' : '♡'}
                            </span>
                          )}
                          {isSelected && (
                            <span
                              style={{
                                position: 'absolute',
                                top: '8px',
                                left: '8px',
                                background: '#1451f1',
                                color: '#ffffff',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                padding: '2px 8px',
                                borderRadius: '999px',
                              }}
                            >
                              ✓ Enregistré
                            </span>
                          )}
                          <button
                            type="button"
                            title="Supprimer ce dossier"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = deleteStayFolder(userId, folder.id);
                              setFolders(next);
                              showToast(`Dossier "${folder.name}" supprimé`);
                            }}
                            style={{
                              position: 'absolute',
                              top: '8px',
                              right: '8px',
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              border: 'none',
                              background: 'rgba(255,255,255,0.9)',
                              color: '#dc2626',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            ×
                          </button>
                        </div>
                        <div style={{ padding: '8px 4px 2px' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {folder.name}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                            {count} {count > 1 ? 'enregistrés' : 'enregistré'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '14px 20px 18px', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                className="bt w"
                onClick={() => setCreating(true)}
                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 700 }}
              >
                Créer une nouvelle liste de favoris
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
