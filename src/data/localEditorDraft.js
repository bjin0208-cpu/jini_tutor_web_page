// One atomic local record keeps draft data and its image bytes together.
const DB_NAME = import.meta.env?.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('editorStorageTest') ? 'jt-with-visual-editor-test' : 'jt-with-visual-editor';
const STORE = 'drafts';
const KEY = 'home-v1';
const IMAGE = '__jt_local_image__';

// Blob's native brand check works across the editor iframe and its parent window.
function isBlob(value) {
  try { Blob.prototype.slice.call(value, 0, 0); return true; } catch { return false; }
}

export function packDraft(snapshot, imageUrls) {
  const ids = new Map(), images = {};
  const visit = (value, path = '초안', context = '') => {
    if (typeof value === 'string' && value.startsWith('blob:')) {
      const file = imageUrls.get(value);
      const label = [context, path, file?.name ? `파일: ${file.name}` : ''].filter(Boolean).join(' · ');
      if (!imageUrls.has(value)) throw new Error(`첨부 파일 원본 참조가 없습니다 (${label}). 해당 항목을 다시 선택해 주세요.`);
      if (!isBlob(file)) throw new Error(`첨부 파일 원본이 올바르지 않습니다 (${label}). 해당 항목을 다시 선택해 주세요.`);
      if (!ids.has(value)) { const id = String(ids.size); ids.set(value, id); images[id] = file; }
      return { [IMAGE]: ids.get(value) };
    }
    if (Array.isArray(value)) return value.map((item, index) => visit(item, `${path}[${index + 1}]`, context));
    if (value && typeof value === 'object') {
      const kind = { video:'영상', audio:'음악', image:'이미지', sticker:'스티커' }[value.type];
      const details = [kind, value.title || value.name || '', value.id ? `ID ${value.id}` : ''].filter(Boolean).join(' / ');
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, visit(item, `${path}.${key}`, details || context)]));
    }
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
      if (!isBlob(blob)) throw new Error(`저장된 첨부 파일 ${id}이 누락되어 초안을 복구할 수 없습니다.`);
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
// Serialize writes across editor mounts so a reopening cannot load a stale record.
let pendingDraftWrite = Promise.resolve();
export function queueLocalDraftWrite(job) {
  const next = pendingDraftWrite.catch(() => {}).then(job);
  pendingDraftWrite = next;
  return next;
}
export const loadLocalDraft = () => pendingDraftWrite.catch(() => {}).then(() => transaction('readonly', store => store.get(KEY)));
export async function saveLocalDraft(record, expectedSavedAt) {
  const db = await openDatabase();
  try { return await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),request=store.get(KEY);
    let conflict=false;
    request.onsuccess=()=>{if(expectedSavedAt !== undefined && (request.result?.savedAt ?? null) !== expectedSavedAt){conflict=true;tx.abort();return;}store.put(record,KEY);};
    tx.oncomplete=()=>resolve();
    tx.onerror=event=>reject(event.target?.error || tx.error || new Error('로컬 저장에 실패했습니다.'));
    tx.onabort=()=>reject(conflict ? new Error('다른 화면에 더 새로운 초안이 있어 덮어쓰지 않았습니다.') : (tx.error || new Error('로컬 저장이 취소되었습니다.')));
  }); } finally { db.close(); }
}
export function referencedFontIds(snapshot) {
  const found=new Set();
  const visit=value=>{if(Array.isArray(value))return value.forEach(visit);if(!value||typeof value!=='object')return;for(const [key,item] of Object.entries(value)){if(key==='fontFamily' && typeof item==='string' && item.startsWith('JTFont_'))found.add(item);else visit(item);}};
  visit(snapshot);return [...found];
}
