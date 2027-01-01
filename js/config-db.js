const DB_NAME = 'TimeElapsedDB', DB_VERSION = 2, STORE_NAME = 'keyval', IMAGE_STORE_NAME = 'images';
const STORAGE_KEY = 'timeelapsed_activities_data_v2', CATEGORIES_KEY = 'timeelapsed_categories_v2';
const THEME_KEY = 'timeelapsed_theme_pref', FONT_SIZE_KEY = 'niance_font_large_pref';
const VIEW_ORDER = ['home', 'plan', 'dictionary', 'report', 'grid', 'niance'];
const GOOGLE_CALENDAR_COLORS = [
  { name: '番茄紅', hex: '#D50000' }, { name: '紅鶴粉', hex: '#E67C73' }, { name: '橘子澄', hex: '#F4511E' },
  { name: '香蕉黃', hex: '#F6BF26' }, { name: '鼠尾草綠', hex: '#33B679' }, { name: '羅勒綠', hex: '#0B8043' },
  { name: '孔雀藍', hex: '#039BE5' }, { name: '藍莓藍', hex: '#3F51B5' }, { name: '薰衣草紫', hex: '#7986CB' },
  { name: '葡萄紫', hex: '#8E24AA' }, { name: '石墨灰', hex: '#616161' }
];
const FIELD_TYPE_LABELS = { text: '文字', number: '數字', currency: '金額', rating: '五星' };
// 參考靜態匯率（換算為 TWD 供紀錄統計顯示）
const CURRENCY_RATES_TO_TWD = { TWD: 1, USD: 32.5, JPY: 0.215, EUR: 35.2, CNY: 4.5, HKD: 4.16, KRW: 0.0235, GBP: 41.3, AUD: 21.2, SGD: 24.2 };
const CURRENCY_OPTIONS = [
  { code: 'TWD', label: 'TWD' }, { code: 'USD', label: 'USD 美金' }, { code: 'JPY', label: 'JPY 日圓' },
  { code: 'EUR', label: 'EUR 歐元' }, { code: 'CNY', label: 'CNY 人民幣' }, { code: 'HKD', label: 'HKD 港幣' },
  { code: 'KRW', label: 'KRW 韓元' }, { code: 'GBP', label: 'GBP 英鎊' }, { code: 'AUD', label: 'AUD 澳幣' }, { code: 'SGD', label: 'SGD 新加坡幣' }
];
const PLAN_SCOPE_OPTIONS = [{ id: 'ALL', label: '全部' }, { id: 'DONE', label: '已完成' }];
const YEAR_GRID_DEFAULT_COLORS = ['#039BE5', '#33B679', '#F6BF26', '#E67C73', '#7986CB', '#F4511E', '#0B8043', '#8E24AA', '#3F51B5', '#D50000', '#616161'];
const DEFAULT_CATEGORIES = ['保健食品', '大掃除', '身體健康', '居家生活'];
const NIANCE_CLOSEOUT_QUADRANTS = [{ id: 'worked', title: '行得通' }, { id: 'didnt', title: '行不通' }, { id: 'great', title: '感覺很棒' }, { id: 'yucky', title: '感覺很爛' }];
const NIANCE_DEFAULT_BLUEPRINT_TITLES = ['冒險', '事業', '關係', '財務', '健康', '家庭', '個人成長', '公益'];

const memoryFallback = {};
const imageBlobMemoryFallback = {};
const imageUrlCache = new Map();
let dbPromise = null;
function openDatabase() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) { dbPromise = null; return reject(new Error('No IDB')); }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) db.createObjectStore(IMAGE_STORE_NAME);
    };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => { db.close(); dbPromise = null; }; db.onclose = () => { dbPromise = null; }; resolve(db); };
    request.onerror = () => { dbPromise = null; reject(request.error); };
  });
  return dbPromise;
}
async function idbGet(key) {
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => { const r = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key); r.onsuccess = () => res(r.result !== undefined ? r.result : null); r.onerror = () => rej(r.error); });
  } catch (e) { return memoryFallback[key] !== undefined ? memoryFallback[key] : null; }
}
async function idbSet(key, value) {
  memoryFallback[key] = value;
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).put(value, key); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); });
  } catch (e) { return false; }
}
async function idbPutImageBlob(imageId, blob) {
  imageBlobMemoryFallback[imageId] = blob;
  if (imageUrlCache.has(imageId)) { try { URL.revokeObjectURL(imageUrlCache.get(imageId)); } catch (_) {} }
  imageUrlCache.set(imageId, URL.createObjectURL(blob));
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => { const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite'); tx.objectStore(IMAGE_STORE_NAME).put(blob, imageId); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); });
  } catch (e) { return false; }
}
async function idbGetImageBlob(imageId) {
  if (imageBlobMemoryFallback[imageId]) return imageBlobMemoryFallback[imageId];
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => { const r = db.transaction(IMAGE_STORE_NAME, 'readonly').objectStore(IMAGE_STORE_NAME).get(imageId); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); });
  } catch (e) { return null; }
}
async function idbDeleteImageBlob(imageId) {
  if (!imageId) return;
  delete imageBlobMemoryFallback[imageId];
  if (imageUrlCache.has(imageId)) { try { URL.revokeObjectURL(imageUrlCache.get(imageId)); } catch (_) {} imageUrlCache.delete(imageId); }
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => { const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite'); tx.objectStore(IMAGE_STORE_NAME).delete(imageId); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); });
  } catch (e) { return false; }
}
async function idbClearImages() {
  Object.keys(imageBlobMemoryFallback).forEach(k => delete imageBlobMemoryFallback[k]);
  imageUrlCache.forEach(url => { try { URL.revokeObjectURL(url); } catch (_) {} });
  imageUrlCache.clear();
  try {
    const db = await openDatabase();
    if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) return true;
    return new Promise((res, rej) => {
      const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite');
      tx.objectStore(IMAGE_STORE_NAME).clear();
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { return false; }
}
async function idbClear() {
  Object.keys(memoryFallback).forEach(k => delete memoryFallback[k]);
  Object.keys(imageBlobMemoryFallback).forEach(k => delete imageBlobMemoryFallback[k]);
  imageUrlCache.forEach(url => { try { URL.revokeObjectURL(url); } catch (_) {} });
  imageUrlCache.clear();
  try {
    const db = await openDatabase();
    return new Promise((res, rej) => {
      const stores = [STORE_NAME];
      if (db.objectStoreNames.contains(IMAGE_STORE_NAME)) stores.push(IMAGE_STORE_NAME);
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach(s => tx.objectStore(s).clear());
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { return false; }
}
function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length < 2) return null;
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bin = atob(parts[1]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
function blobToDataUrl(blob) {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result);
    reader.onerror = () => rej(new Error('Blob read error'));
    reader.readAsDataURL(blob);
  });
}
function isImageRef(val) { return typeof val === 'string' && val.startsWith('img-'); }
function hasRecordImage(imageVal) {
  return Boolean(imageVal && (isImageRef(imageVal) || (typeof imageVal === 'string' && imageVal.startsWith('data:image/'))));
}
function getRecordImageSrc(imageVal) {
  if (!imageVal) return '';
  if (isImageRef(imageVal)) return imageUrlCache.get(imageVal) || '';
  if (typeof imageVal === 'string' && imageVal.startsWith('data:image/')) return imageVal;
  return '';
}
function renderLazyImageTag(imageVal, className = 'w-10 h-10 object-cover rounded-lg border cursor-pointer', alt = '縮圖') {
  if (!hasRecordImage(imageVal)) return '';
  const src = getRecordImageSrc(imageVal);
  if (src) return `<img src="${src}" alt="${alt}" onclick="openImagePreviewModal(this.src)" class="${className}" />`;
  return `<img data-img-ref="${escapeHTML(imageVal)}" alt="${alt}" onclick="if(this.src) openImagePreviewModal(this.src)" class="${className} bg-neutral-200/70 dark:bg-neutral-800" />`;
}
async function ensureImageLoaded(imageId) {
  if (!isImageRef(imageId)) return getRecordImageSrc(imageId);
  if (imageUrlCache.has(imageId)) return imageUrlCache.get(imageId);
  const blob = await idbGetImageBlob(imageId);
  if (!blob) return '';
  const url = URL.createObjectURL(blob);
  imageUrlCache.set(imageId, url);
  return url;
}
function hydrateLazyImages(rootEl = document) {
  if (!rootEl) return;
  const imgs = rootEl.querySelectorAll('img[data-img-ref]');
  imgs.forEach(img => {
    const ref = img.getAttribute('data-img-ref');
    if (!ref) return;
    ensureImageLoaded(ref).then(url => {
      if (url && img.isConnected) {
        img.src = url;
        img.removeAttribute('data-img-ref');
      }
    }).catch(() => {});
  });
}
async function storeImageDataUrlAsBlob(dataUrl) {
  if (!dataUrl) return '';
  if (isImageRef(dataUrl)) return dataUrl;
  const blob = dataUrlToBlob(dataUrl);
  if (!blob) return '';
  const imageId = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  await idbPutImageBlob(imageId, blob);
  return imageId;
}
async function preloadAndMigrateActivityImages() {
  let migrated = false;
  const now = new Date(), cd = now.getDay() || 7, ws = new Date(now);
  ws.setDate(now.getDate() - cd + 1); ws.setHours(0, 0, 0, 0);
  const weekStartMs = ws.getTime();
  for (const act of activities) {
    for (const rec of (act.history || [])) {
      if (!rec.image) continue;
      if (rec.image.startsWith('data:image/')) {
        const imgId = await storeImageDataUrlAsBlob(rec.image);
        if (imgId) { rec.image = imgId; migrated = true; }
      } else if (isImageRef(rec.image) && rec.timestamp >= weekStartMs && !imageUrlCache.has(rec.image)) {
        await ensureImageLoaded(rec.image);
      }
    }
  }
  if (migrated) await saveData();
}
