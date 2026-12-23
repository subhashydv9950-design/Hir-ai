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
      const store = transaction.objectStore(STORE_NAME);
      const keysRequest = store.getAllKeys();
      const recordsRequest = store.getAll();
      let keys;
      let records;
      const finish = () => {
        if (!keys || !records) return;
        const files = Array(Math.max(-1, ...keys.filter(Number.isInteger)) + 1).fill(null);
        records.forEach((record, index) => {
          const key = keys[index];
          if (!record?.blob || !Number.isInteger(key)) return;
          files[key] = typeof File !== 'undefined'
            ? new File([record.blob], record.name || 'narration-audio', { type: record.type || record.blob.type })
            : record.blob;
        });
        resolve(files);
      };
      keysRequest.onsuccess = () => { keys = keysRequest.result || []; finish(); };
      recordsRequest.onsuccess = () => { records = recordsRequest.result || []; finish(); };
      keysRequest.onerror = () => reject(keysRequest.error || new Error('Could not load narration audio keys'));
      recordsRequest.onerror = () => reject(recordsRequest.error || new Error('Could not load narration audio'));
    });
  } finally {
    db.close();
  }
}
