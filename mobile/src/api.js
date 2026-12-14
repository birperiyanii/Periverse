import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SERVER } from './config';

let base = DEFAULT_SERVER;
let token = null;
let onUnauthorized = null;

export function normalizeServer(url) {
  let u = String(url || '').trim().replace(/\/+$/, '');
  if (u && !/^https?:\/\//i.test(u)) u = 'http://' + u;
  return u;
}
export async function loadSession() {
  base = normalizeServer((await AsyncStorage.getItem('pv_server')) || DEFAULT_SERVER);
  token = await AsyncStorage.getItem('pv_token');
  return { base, token };
}
export const getServer = () => base;
export async function setServer(url) {
  base = normalizeServer(url) || DEFAULT_SERVER;
  await AsyncStorage.setItem('pv_server', base);
}
export async function setToken(t) {
  token = t || null;
  if (t) await AsyncStorage.setItem('pv_token', t);
  else await AsyncStorage.removeItem('pv_token');
}
export const hasToken = () => !!token;
export const setUnauthorizedHandler = (f) => { onUnauthorized = f; };
export const media = (u) => (!u ? null : /^https?:\/\//.test(u) ? u : base + u);

export async function api(method, path, body, { timeout = 20000 } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  let r;
  try {
    r = await fetch(base + path, { method, headers, body: payload, signal: ctrl.signal });
  } catch (e) {
    throw Object.assign(new Error(`Sunucuya ulaşılamıyor (${base}). Sunucu adresini ve bağlantını kontrol et.`), { status: 0 });
  } finally { clearTimeout(t); }
  let data = {};
  try { data = await r.json(); } catch {}
  if (r.status === 401 && token && !path.startsWith('/api/auth') && onUnauthorized) onUnauthorized();
  if (!r.ok) throw Object.assign(new Error(data.error || 'Bir hata oluştu.'), { status: r.status, data });
  return data;
}

export function upload(path, form, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', base + path);
    if (token) x.setRequestHeader('Authorization', 'Bearer ' + token);
    x.setRequestHeader('Accept', 'application/json');
    if (x.upload && onProgress) x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => {
      let d = {};
      try { d = JSON.parse(x.responseText); } catch {}
      if (x.status >= 200 && x.status < 300) resolve(d);
      else reject(Object.assign(new Error(d.error || 'Yükleme başarısız.'), { status: x.status }));
    };
    x.onerror = () => reject(new Error('Ağ hatası. Sunucu adresini kontrol et.'));
    x.send(form);
  });
}

export function fileFromAsset(asset, fallbackName) {
  const uri = asset.uri;
  const name = asset.fileName || uri.split('/').pop() || fallbackName;
  let type = asset.mimeType;
  if (!type) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    type = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', m4v: 'video/x-m4v', '3gp': 'video/3gpp' }[ext]
      || (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
  }
  return { uri, name, type };
}

export function timeAgo(ts) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'şimdi';
  const m = Math.floor(s / 60); if (m < 60) return m + ' dk';
  const h = Math.floor(m / 60); if (h < 24) return h + ' sa';
  const d = Math.floor(h / 24); if (d < 7) return d + ' g';
  return new Date(ts).toLocaleDateString('tr-TR');
}
export const fmtNum = (n) => {
  n = Number(n) || 0;
  const f = (v, suf) => (v < 100 ? v.toFixed(1) : String(Math.floor(v))).replace(/\.0$/, '').replace('.', ',') + suf;
  return n < 1000 ? String(n) : n < 1e6 ? f(n / 1e3, 'B') : f(n / 1e6, 'MN');
};
export function timeAgoLong(ts) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'şimdi';
  const m = Math.floor(s / 60); if (m < 60) return m + ' dakika önce';
  const h = Math.floor(m / 60); if (h < 24) return h + ' saat önce';
  const d = Math.floor(h / 24); if (d < 7) return d + ' gün önce';
  return new Date(ts).toLocaleDateString('tr-TR');
}
