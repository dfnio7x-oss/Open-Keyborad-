import { CustomBgMedia } from '../types/keyboard';

const DB_NAME = 'open_keybord_media_db';
const STORE_NAME = 'custom_backgrounds';
const RECORD_KEY = 'active_keyboard_bg';

interface StoredBgRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  kind: 'video' | 'image';
}

const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function detectCustomMediaKind(file: File): 'video' | 'image' | null {
  const mime = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ALLOWED_VIDEO_TYPES.has(mime) || ext === 'mp4' || ext === 'webm') {
    return 'video';
  }
  if (
    ALLOWED_IMAGE_TYPES.has(mime) ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)
  ) {
    return 'image';
  }
  return null;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCustomBgMedia(file: File): Promise<CustomBgMedia> {
  const kind = detectCustomMediaKind(file);
  if (!kind) {
    throw new Error('صيغة الملف غير مدعومة. يرجى اختيار MP4 أو PNG أو JPG أو GIF.');
  }

  const mimeType =
    file.type || (kind === 'video' ? 'video/mp4' : 'image/png');

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredBgRecord = {
        id: RECORD_KEY,
        blob: file,
        mimeType,
        fileName: file.name,
        kind,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback gracefully to in-memory ObjectURL if IndexedDB is blocked in private mode
  }

  return {
    url: URL.createObjectURL(file),
    kind,
    mimeType,
    fileName: file.name,
  };
}

export async function loadCustomBgMedia(): Promise<CustomBgMedia | null> {
  try {
    const db = await openMediaDb();
    const record = await new Promise<StoredBgRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as StoredBgRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!record?.blob) return null;
    return {
      url: URL.createObjectURL(record.blob),
      kind: record.kind,
      mimeType: record.mimeType,
      fileName: record.fileName,
    };
  } catch {
    return null;
  }
}

export async function clearCustomBgMedia(): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
