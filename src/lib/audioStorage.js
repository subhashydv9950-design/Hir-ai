const DB_NAME = 'hir-ai-media';
const STORE_NAME = 'scene-audio';
const PROJECT_KEY = 'current-project';

function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local media storage'));
  });
}

export async function saveSceneAudio(files) {
  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.clear();
      (Array.isArray(files) ? files : []).forEach((file, index) => {
        if (file instanceof Blob) store.put({ blob: file, name: file.name || `scene-${index + 1}`, type: file.type || 'application/octet-stream' }, index);
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Could not save narration audio'));
      transaction.onabort = () => reject(transaction.error || new Error('Narration audio save was cancelled'));
    });
  } finally {
    db.close();
  }
}

export async function loadSceneAudio() {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => {
        const records = request.result || [];
        const files = records.map(record => {
          if (!record?.blob) return null;
          if (typeof File !== 'undefined') return new File([record.blob], record.name || 'narration-audio', { type: record.type || record.blob.type });
          return record.blob;
        });
        resolve(files);
      };
      request.onerror = () => reject(request.error || new Error('Could not load narration audio'));
    });
  } finally {
    db.close();
  }
}
