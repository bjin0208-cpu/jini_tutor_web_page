// One atomic local record keeps draft data and its image bytes together.
const DB_NAME = import.meta.env?.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('editorStorageTest') ? 'jt-with-visual-editor-test' : 'jt-with-visual-editor';
const STORE = 'drafts';
const KEY = 'home-v1';
const IMAGE = '__jt_local_image__';

export function packDraft(snapshot, imageUrls) {
  const ids = new Map(), images = {};
  const visit = value => {
    if (typeof value === 'string' && value.startsWith('blob:')) {
      if (!imageUrls.has(value)) throw new Error('이미지 원본을 찾을 수 없습니다. 다시 선택한 후 저장해 주세요.');
      if (!ids.has(value)) { const id = String(ids.size); ids.set(value, id); images[id] = imageUrls.get(value); }
      return { [IMAGE]: ids.get(value) };
    }
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, visit(item)]));
    return value;
  };
  return { version: 1, snapshot: visit(snapshot), images, savedAt: Date.now() };
}

export function unpackDraft(record, imageUrls, urls) {
  if (!record || record.version !== 1 || !record.snapshot || !record.images) throw new Error('저장된 초안 형식을 확인할 수 없습니다.');
  const restored = new Map();
  const visit = value => {
    if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 1 && IMAGE in value) {
      const id = value[IMAGE], blob = record.images[id];
      if (!(blob instanceof Blob)) throw new Error('저장된 이미지가 누락되어 초안을 복구할 수 없습니다.');
      if (!restored.has(id)) { const url = URL.createObjectURL(blob); restored.set(id, url); imageUrls.set(url, blob); urls.push(url); }
      return restored.get(id);
    }
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, visit(item)]));
    return value;
  };
  return visit(record.snapshot);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error || new Error('로컬 저장소를 열 수 없습니다.'));
    request.onblocked = () => reject(new Error('다른 창이 로컬 저장소를 사용 중입니다.'));
    request.onsuccess = () => resolve(request.result);
  });
}

async function transaction(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode), request = operation(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error || new Error('로컬 저장에 실패했습니다.'));
      tx.onabort = () => reject(tx.error || new Error('로컬 저장이 취소되었습니다.'));
    });
  } finally { db.close(); }
}
export const loadLocalDraft = () => transaction('readonly', store => store.get(KEY));
export const saveLocalDraft = record => transaction('readwrite', store => store.put(record, KEY));
