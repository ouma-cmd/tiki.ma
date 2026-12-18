const EVENT_NAME = 'tiki:stay-folders-updated';
const PICKER_EVENT_NAME = 'tiki:open-folder-picker';
const AUTH_MODAL_EVENT_NAME = 'tiki:open-auth-modal';
const PENDING_FAVORITE_KEY = 'tiki_pending_favorite';

export function getStayFoldersKey(userId) {
  return `tiki_stay_folders_${userId || 'guest'}`;
}

export function getStayFolders(userId) {
  try {
    const raw = localStorage.getItem(getStayFoldersKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStayFolders(userId, folders) {
  const safe = Array.isArray(folders) ? folders : [];
  try {
    localStorage.setItem(getStayFoldersKey(userId), JSON.stringify(safe));
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { userId, folders: safe } }));
  return safe;
}

export function createStayFolder(userId, name, coverImage = '') {
  const clean = String(name || '').trim();
  if (!clean) return null;
  const folders = getStayFolders(userId);
  const newFolder = {
    id: `folder_${Date.now()}`,
    name: clean,
    itemKeys: [],
    coverImage: coverImage || '',
    notes: '',
    createdAt: new Date().toISOString(),
  };
  saveStayFolders(userId, [...folders, newFolder]);
  return newFolder;
}

export function toggleItemInStayFolder(userId, folderId, itemKey, coverImage = '') {
  const folders = getStayFolders(userId);
  const next = folders.map((f) => {
    if (f.id !== folderId) return f;
    const keys = Array.isArray(f.itemKeys) ? f.itemKeys : [];
    const exists = keys.includes(itemKey);
    const nextKeys = exists ? keys.filter((k) => k !== itemKey) : [...keys, itemKey];
    return {
      ...f,
      itemKeys: nextKeys,
      coverImage: !exists && !f.coverImage && coverImage ? coverImage : nextKeys.length === 0 ? '' : f.coverImage,
    };
  });
  return saveStayFolders(userId, next);
}

export function deleteStayFolder(userId, folderId) {
  const folders = getStayFolders(userId);
  return saveStayFolders(
    userId,
    folders.filter((f) => f.id !== folderId)
  );
}

export function openFolderPicker(item) {
  window.dispatchEvent(new CustomEvent(PICKER_EVENT_NAME, { detail: item }));
}

export function savePendingFavorite(pending) {
  try {
    sessionStorage.setItem(PENDING_FAVORITE_KEY, JSON.stringify(pending));
  } catch {}
}

export function consumePendingFavorite() {
  try {
    const raw = sessionStorage.getItem(PENDING_FAVORITE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_FAVORITE_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function openAuthModalForFavorite(pending) {
  if (pending) {
    savePendingFavorite(pending);
  }
  window.dispatchEvent(new CustomEvent(AUTH_MODAL_EVENT_NAME, { detail: pending || null }));
}

export const STAY_FOLDERS_EVENT = EVENT_NAME;
export const FOLDER_PICKER_EVENT = PICKER_EVENT_NAME;
export const AUTH_MODAL_EVENT = AUTH_MODAL_EVENT_NAME;
