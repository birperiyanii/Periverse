'use strict';
// Periverse sunucusu — "Your World. Your Universe."
// Ek paket gerektirmez: node:http + node:sqlite + node:crypto. Çalıştırma: node index.js
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { DRIVER, openDb, audit, UPLOAD_DIR, FLAG_DEFAULTS, FLAG_VALUES, PARAM_DEFS, BADGES } = require('./db');
// Birincil HTTP katmanı: Express (spesifikasyon). Kurulu değilse yerleşik node:http yönlendiricisine düşer.
let express = null;
if (process.env.PERIVERSE_NO_EXPRESS !== '1') { try { express = require('express'); } catch { express = null; } }

const VERSION = '1.0.0';
const PORT = Number(process.env.PORT) || 3000;
const WEB_DIR = path.join(__dirname, '..', 'web');
const DOWNLOAD_DIR = path.join(__dirname, 'downloads');
const APK_FILE = path.join(DOWNLOAD_DIR, 'Periverse.apk');
const JWT_DAYS = 30;
const LIMITS = { json: 1 << 20, image: 15 << 20, video: 64 << 20, videoPremium: 128 << 20 };
const RESERVED = new Set(['periverse', 'admin', 'administrator', 'root', 'support', 'destek', 'official', 'resmi', 'moderator', 'system', 'api', 'help', 'yardim', 'staff', 'ekip']);

const db = openDb();
const now = () => Date.now();
const cfgGet = db.prepare('SELECT value FROM config WHERE key = ?');
const cfgSet = db.prepare('INSERT INTO config(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
const JWT_SECRET = process.env.JWT_SECRET || cfgGet.get('jwt_secret').value;

// ---------- yardımcılar ----------
class HttpError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }
const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };

function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function signJwt(payload) {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, iat: Math.floor(now() / 1000), exp: Math.floor(now() / 1000) + JWT_DAYS * 86400 }));
  const sig = b64url(crypto.createHmac('sha256', JWT_SECRET).update(head + '.' + body).digest());
  return `${head}.${body}.${sig}`;
}
function verifyJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const expect = b64url(crypto.createHmac('sha256', JWT_SECRET).update(parts[0] + '.' + parts[1]).digest());
  const a = Buffer.from(expect), b = Buffer.from(parts[2]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!p.exp || p.exp * 1000 < now()) return null;
    return p;
  } catch { return null; }
}
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
function checkPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const hash = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(hashHex, 'hex');
  return want.length === hash.length && crypto.timingSafeEqual(want, hash);
}
const str = (v, max) => (v == null ? '' : String(v)).trim().slice(0, max);
const uploadUrl = (f) => (f ? `/uploads/${f}` : null);

// ---------- bayraklar / parametreler ----------
function flagValue(name) { const r = cfgGet.get(name); return r ? r.value : FLAG_DEFAULTS[name]; }
function flagAllowed(name, user) {
  const v = flagValue(name);
  return v === 'public' || (v === 'owner_only' && !!user && user.role === 'owner');
}
function param(name) { const r = cfgGet.get(name); const d = PARAM_DEFS[name]; const n = Number(r ? r.value : d.def); return Number.isFinite(n) ? n : d.def; }
function requireFlag(name, user, phase) {
  if (!flagAllowed(name, user)) fail(403, `Bu özellik henüz açık değil. Yakında${phase ? ` (Faz ${phase})` : ''}.`, { flag: name, soon: true, phase: phase || null });
}
function resolvedFlags(user) { const o = {}; for (const k of Object.keys(FLAG_DEFAULTS)) o[k] = flagAllowed(k, user); return o; }

function kindVisible(kind, orientation, user) {
  if (kind === 'photo') return true;
  if (kind === 'text') return flagAllowed('module_text_stream', user);
  if (kind === 'video') return flagAllowed(orientation === 'horizontal' ? 'module_horizontal_video' : 'module_vertical_video', user);
  return false;
}
// SQL filtresi: görüntüleyenin görebileceği türler
function visibleKindSql(user, alias = 'p') {
  const c = [`${alias}.kind = 'photo'`];
  if (flagAllowed('module_text_stream', user)) c.push(`${alias}.kind = 'text'`);
  if (flagAllowed('module_vertical_video', user)) c.push(`(${alias}.kind = 'video' AND COALESCE(${alias}.orientation,'vertical') = 'vertical')`);
  if (flagAllowed('module_horizontal_video', user)) c.push(`(${alias}.kind = 'video' AND ${alias}.orientation = 'horizontal')`);
  return '(' + c.join(' OR ') + ')';
}

// ---------- serileştirme ----------
const badgeStmt = db.prepare('SELECT badge_type FROM badges WHERE user_id = ? ORDER BY granted_at');
function badgesFor(userId, viewer) {
  if (!flagAllowed('feature_badges', viewer)) return [];
  return badgeStmt.all(userId).map((r) => r.badge_type).filter((b) => BADGES[b]);
}
function isPremium(u) { return !!(u && u.premium_until && u.premium_until > now()); }
function publicUser(u, viewer) {
  if (!u) return null;
  return { id: u.id, username: u.username, displayName: u.display_name || u.username, avatarUrl: uploadUrl(u.avatar), bio: u.bio || '', pronouns: u.pronouns || '', website: u.website || '', badges: badgesFor(u.id, viewer), isOwner: u.role === 'owner' };
}
function meUser(u) {
  return { ...publicUser(u, u), role: u.role, theme: u.theme, isTest: !!u.is_test, premium: isPremium(u), premiumUntil: u.premium_until || null, usernameChangedAt: u.username_changed_at || null, createdAt: u.created_at };
}
const userById = db.prepare('SELECT * FROM users WHERE id = ?');
const userByName = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE');
const POST_SELECT = `SELECT p.*,
  (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.deleted_at IS NULL) AS comment_count,
  (SELECT COUNT(*) FROM reposts r WHERE r.post_id = p.id) AS repost_count,
  EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS liked
  FROM posts p`;
const followStmt = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?');
const savedStmt = db.prepare('SELECT 1 FROM saves WHERE user_id = ? AND post_id = ?');
const repostedStmt = db.prepare('SELECT 1 FROM reposts WHERE user_id = ? AND post_id = ?');
const likedByStmt = db.prepare(`SELECT u.username FROM likes l JOIN users u ON u.id = l.user_id WHERE l.post_id = ? AND l.user_id <> ?
  ORDER BY (l.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)) DESC, l.created_at DESC LIMIT 1`);
function serializePost(p, viewer, authorCache) {
  let a = authorCache && authorCache.get(p.user_id);
  if (!a) { a = publicUser(userById.get(p.user_id), viewer); authorCache && authorCache.set(p.user_id, a); }
  const vid = viewer ? viewer.id : 0;
  const lb = Number(p.like_count || 0) ? likedByStmt.get(p.id, vid, vid) : null;
  return {
    repostCount: Number(p.repost_count || 0), viewCount: Number(p.view_count || 0),
    saved: !!viewer && !!savedStmt.get(viewer.id, p.id), reposted: !!viewer && !!repostedStmt.get(viewer.id, p.id),
    likedBy: lb ? lb.username : null,
    followingAuthor: !!viewer && viewer.id !== p.user_id && !!followStmt.get(viewer.id, p.user_id),
    id: p.id, kind: p.kind, orientation: p.orientation || null, title: p.title, caption: p.caption, text: p.text_body,
    mediaUrl: uploadUrl(p.media), thumbUrl: uploadUrl(p.thumb), width: p.width, height: p.height,
    createdAt: p.created_at, updatedAt: p.updated_at || null,
    likeCount: Number(p.like_count || 0), commentCount: Number(p.comment_count || 0), liked: !!p.liked,
    mine: !!viewer && viewer.id === p.user_id, author: a,
  };
}
function serializePosts(rows, viewer) { const cache = new Map(); return rows.map((r) => serializePost(r, viewer, cache)); }
function getVisiblePost(id, viewer) {
  const p = db.prepare(`${POST_SELECT} WHERE p.id = ? AND p.deleted_at IS NULL`).get(viewer ? viewer.id : 0, Number(id));
  if (!p || !kindVisible(p.kind, p.orientation, viewer)) fail(404, 'Gönderi bulunamadı.');
  return p;
}

// ---------- istek gövdesi ----------
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const len = Number(req.headers['content-length'] || 0);
    if (len > limit) { reject(new HttpError(413, `Dosya çok büyük (en fazla ${Math.round(limit / 1048576)} MB).`)); req.resume(); return; }
    const chunks = []; let size = 0; let done = false;
    req.on('data', (c) => {
      if (done) return;
      size += c.length;
      if (size > limit) { done = true; reject(new HttpError(413, `Dosya çok büyük (en fazla ${Math.round(limit / 1048576)} MB).`)); req.resume(); return; }
      chunks.push(c);
    });
    req.on('end', () => { if (!done) { done = true; resolve(Buffer.concat(chunks)); } });
    req.on('error', (e) => { if (!done) { done = true; reject(e); } });
  });
}
function parseMultipart(buf, boundary) {
  const fields = {}, files = {};
  const delim = Buffer.from('--' + boundary);
  let pos = buf.indexOf(delim);
  while (pos !== -1) {
    pos += delim.length;
    if (buf[pos] === 45 && buf[pos + 1] === 45) break;
    if (buf[pos] === 13 && buf[pos + 1] === 10) pos += 2;
    const headEnd = buf.indexOf('\r\n\r\n', pos);
    if (headEnd === -1) break;
    const head = buf.slice(pos, headEnd).toString('utf8');
    const next = buf.indexOf(delim, headEnd + 4);
    if (next === -1) break;
    const body = buf.slice(headEnd + 4, next - 2);
    const name = (/name="([^"]*)"/i.exec(head) || [])[1];
    const filename = (/filename="([^"]*)"/i.exec(head) || [])[1];
    const ctype = ((/content-type:\s*([^\r\n;]+)/i.exec(head) || [])[1] || '').toLowerCase().trim();
    if (name) {
      if (filename !== undefined) { if (body.length) files[name] = { filename, type: ctype, data: body }; }
      else fields[name] = body.toString('utf8');
    }
    pos = next;
  }
  return { fields, files };
}
async function parseRequest(req, limit) {
  const ct = String(req.headers['content-type'] || '');
  if (req.method === 'GET' || req.method === 'HEAD') return { fields: {}, files: {} };
  if (ct.startsWith('multipart/form-data')) {
    const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(ct);
    if (!m) fail(400, 'Geçersiz form verisi.');
    const buf = await readBody(req, limit || LIMITS.video + (2 << 20));
    return parseMultipart(buf, (m[1] || m[2]).trim());
  }
  const buf = await readBody(req, LIMITS.json);
  if (!buf.length) return { fields: {}, files: {} };
  try { return { fields: JSON.parse(buf.toString('utf8')) || {}, files: {} }; } catch { fail(400, 'Geçersiz JSON.'); }
}

// ---------- dosya kaydetme ----------
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic', 'image/heif': '.heif' };
const VIDEO_TYPES = { 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm', 'video/3gpp': '.3gp', 'video/x-m4v': '.m4v' };
function sniffType(file) {
  if (file.type && file.type !== 'application/octet-stream') return file.type;
  const ext = path.extname(file.filename || '').toLowerCase();
  const map = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.heic': 'image/heic', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/x-m4v', '.3gp': 'video/3gpp' };
  return map[ext] || '';
}
function saveFile(file, allowed, maxBytes) {
  const type = sniffType(file);
  const ext = allowed[type];
  if (!ext) fail(415, 'Desteklenmeyen dosya türü.');
  if (file.data.length > maxBytes) fail(413, `Dosya çok büyük (en fazla ${Math.round(maxBytes / 1048576)} MB).`);
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.data);
  return name;
}
function removeUpload(name) { if (!name || name.includes('/') || name.includes('\\')) return; fs.rm(path.join(UPLOAD_DIR, name), { force: true }, () => {}); }

// ---------- kullanıcı adı ----------
function validateUsername(u, { allowReserved = false } = {}) {
  const name = String(u || '').trim().toLowerCase();
  if (!/^[a-z0-9._]{3,24}$/.test(name)) fail(400, 'Kullanıcı adı 3–24 karakter olmalı; yalnızca harf, rakam, nokta ve alt çizgi.');
  if (/^[._]|[._]$|\.\./.test(name)) fail(400, 'Kullanıcı adı nokta/alt çizgiyle başlayamaz veya bitemez.');
  if (!allowReserved && (RESERVED.has(name) || name.includes('periverse'))) fail(409, 'Bu kullanıcı adı ayrılmış.');
  return name;
}

// ---------- oran sınırlama (giriş/kayıt) ----------
const attempts = new Map();
function rateLimit(key, max, windowMs) {
  const t = now(); const a = (attempts.get(key) || []).filter((x) => t - x < windowMs);
  if (a.length >= max) fail(429, 'Çok fazla deneme. Lütfen birkaç dakika sonra tekrar deneyin.');
  a.push(t); attempts.set(key, a);
}

// ---------- yönlendirici ----------
const routes = [];
function route(method, pattern, handler, opts = {}) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, pattern, re, keys, handler, opts });
}
function requireUser(ctx) { if (!ctx.user) fail(401, 'Giriş yapmalısınız.'); return ctx.user; }
function requireOwner(ctx) { const u = requireUser(ctx); if (u.role !== 'owner') fail(403, 'Bu işlem yalnızca kurucuya açık.'); return u; }

// ===== Sağlık / yapılandırma =====
route('GET', '/api/health', () => ({ ok: true, name: 'Periverse', tagline: 'Your World. Your Universe.', version: VERSION, time: now(), setupRequired: Number(db.prepare('SELECT COUNT(*) n FROM users').get().n) === 0 }));
route('GET', '/api', () => ({ ok: true, name: 'Periverse API', version: VERSION }));
// Dağıtım: APK + bağlantı/QR (/indir sayfası)
route('GET', '/api/download', () => {
  try { const st = fs.statSync(APK_FILE); return { available: true, file: '/Periverse.apk', sizeMB: Math.round(st.size / 104857.6) / 10, updatedAt: st.mtimeMs }; }
  catch { return { available: false, file: null }; }
});

route('GET', '/api/config', (ctx) => {
  const out = {
    app: { name: 'Periverse', tagline: 'Your World. Your Universe.', version: VERSION },
    flags: resolvedFlags(ctx.user),
    params: Object.fromEntries(Object.keys(PARAM_DEFS).map((k) => [k, param(k)])),
    badges: BADGES,
    limits: { imageMB: LIMITS.image >> 20, videoMB: (isPremium(ctx.user) ? LIMITS.videoPremium : LIMITS.video) >> 20 },
  };
  if (ctx.user && ctx.user.role === 'owner') {
    out.raw = {
      flags: Object.fromEntries(Object.keys(FLAG_DEFAULTS).map((k) => [k, flagValue(k)])),
      params: Object.fromEntries(Object.entries(PARAM_DEFS).map(([k, d]) => [k, { value: param(k), min: d.min, max: d.max, label: d.label }])),
      counts: contentCounts(),
    };
  }
  return out;
});
function contentCounts() {
  const q = (sql) => Number(db.prepare(sql).get().n);
  return {
    text: q("SELECT COUNT(*) n FROM posts WHERE deleted_at IS NULL AND kind='text'"),
    verticalVideo: q("SELECT COUNT(*) n FROM posts WHERE deleted_at IS NULL AND kind='video' AND COALESCE(orientation,'vertical')='vertical'"),
    horizontalVideo: q("SELECT COUNT(*) n FROM posts WHERE deleted_at IS NULL AND kind='video' AND orientation='horizontal'"),
  };
}
route('POST', '/api/admin/config', (ctx) => {
  const owner = requireOwner(ctx);
  const { flags = {}, params = {} } = ctx.body;
  const counts = contentCounts();
  const changes = {};
  for (const [k, v] of Object.entries(flags || {})) {
    if (!(k in FLAG_DEFAULTS)) fail(400, `Bilinmeyen bayrak: ${k}`);
    if (!FLAG_VALUES.includes(v)) fail(400, `Geçersiz değer (${k}): owner_only, public veya off olmalı.`);
    const cur = flagValue(k);
    if (v === 'public' && cur !== 'public') {
      if (k === 'module_text_stream' && counts.text < param('text_public_threshold'))
        fail(409, `Metin akışını herkese açmak için en az ${param('text_public_threshold')} metin gönderisi gerekir (şu an ${counts.text}).`);
      if (k === 'module_horizontal_video' && counts.horizontalVideo < param('video_public_threshold'))
        fail(409, `Yatay videoyu herkese açmak için en az ${param('video_public_threshold')} yatay video gerekir (şu an ${counts.horizontalVideo}).`);
      if (k === 'module_vertical_video' && counts.verticalVideo < param('video_public_threshold'))
        fail(409, `Dikey videoyu herkese açmak için en az ${param('video_public_threshold')} dikey video gerekir (şu an ${counts.verticalVideo}).`);
    }
    if (cur !== v) changes[k] = [cur, v];
  }
  for (const [k, v] of Object.entries(params || {})) {
    const d = PARAM_DEFS[k];
    if (!d) fail(400, `Bilinmeyen parametre: ${k}`);
    const n = Number(v);
    if (!Number.isInteger(n) || n < d.min || n > d.max) fail(400, `${d.label}: ${d.min}–${d.max} arası tam sayı olmalı.`);
    if (param(k) !== n) changes[k] = [param(k), n];
  }
  db.exec('BEGIN');
  try {
    for (const [k, v] of Object.entries(flags || {})) cfgSet.run(k, v);
    for (const [k, v] of Object.entries(params || {})) cfgSet.run(k, String(Number(v)));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  if (Object.keys(changes).length) audit(db, owner.id, 'config.update', 'config', null, changes);
  return { ok: true, changes };
});

// ===== Kimlik doğrulama =====
route('POST', '/api/auth/register', (ctx) => {
  rateLimit('reg:' + ctx.ip, 10, 10 * 60000);
  const count = Number(db.prepare('SELECT COUNT(*) n FROM users').get().n);
  const isFirst = count === 0;
  if (isFirst && String(ctx.body.username || '').trim().toLowerCase() !== 'periverse')
    fail(409, 'İlk hesap kurucu hesabıdır ve kullanıcı adı "periverse" olmalıdır.');
  const username = validateUsername(ctx.body.username, { allowReserved: isFirst });
  const password = String(ctx.body.password || '');
  if (password.length < 8) fail(400, 'Parola en az 8 karakter olmalı.');
  if (password.length > 200) fail(400, 'Parola çok uzun.');
  if (userByName.get(username)) fail(409, 'Bu kullanıcı adı alınmış.');
  const displayName = str(ctx.body.displayName, 40) || (isFirst ? 'Periverse' : username);
  const role = isFirst ? 'owner' : 'user';
  const r = db.prepare('INSERT INTO users(username, display_name, password_hash, role, created_at) VALUES (?,?,?,?,?)')
    .run(username, displayName, hashPassword(password), role, now());
  const id = Number(r.lastInsertRowid);
  if (isFirst) db.prepare('INSERT OR IGNORE INTO badges(user_id, badge_type, granted_by, granted_at) VALUES (?,?,?,?)').run(id, 'official', id, now());
  audit(db, id, 'user.register', 'user', id, { username, role });
  const u = userById.get(id);
  return { token: signJwt({ uid: id }), user: meUser(u) };
});
route('POST', '/api/auth/login', (ctx) => {
  rateLimit('login:' + ctx.ip, 20, 10 * 60000);
  const u = userByName.get(String(ctx.body.username || '').trim());
  if (!u || !checkPassword(String(ctx.body.password || ''), u.password_hash)) fail(401, 'Kullanıcı adı veya parola hatalı.');
  audit(db, u.id, 'user.login', 'user', u.id);
  return { token: signJwt({ uid: u.id }), user: meUser(u) };
});
route('GET', '/api/me', (ctx) => ({ user: meUser(requireUser(ctx)) }));
route('PUT', '/api/me', (ctx) => {
  const u = requireUser(ctx);
  const b = ctx.body;
  const displayName = b.displayName !== undefined ? str(b.displayName, 40) : u.display_name;
  const bio = b.bio !== undefined ? str(b.bio, isPremium(u) ? 300 : 150) : u.bio;
  const theme = b.theme !== undefined ? (['auto', 'light', 'dark'].includes(b.theme) ? b.theme : fail(400, 'Geçersiz tema.')) : u.theme;
  const pronouns = b.pronouns !== undefined ? str(b.pronouns, 20) : (u.pronouns || '');
  let website = b.website !== undefined ? str(b.website, 100) : (u.website || '');
  if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
  if (website && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(website)) fail(400, 'Geçersiz bağlantı.');
  db.prepare('UPDATE users SET display_name = ?, bio = ?, theme = ?, pronouns = ?, website = ? WHERE id = ?').run(displayName || u.username, bio, theme, pronouns, website, u.id);
  audit(db, u.id, 'user.update', 'user', u.id, { displayName: b.displayName !== undefined, bio: b.bio !== undefined, theme: b.theme });
  return { user: meUser(userById.get(u.id)) };
});
route('POST', '/api/me/avatar', (ctx) => {
  const u = requireUser(ctx);
  const f = ctx.files.avatar || ctx.files.file;
  if (ctx.body.remove === '1' || ctx.body.remove === true) {
    db.prepare('UPDATE users SET avatar = NULL WHERE id = ?').run(u.id); removeUpload(u.avatar);
    return { user: meUser(userById.get(u.id)) };
  }
  if (!f) fail(400, 'Görsel seçilmedi.');
  const name = saveFile(f, IMAGE_TYPES, LIMITS.image);
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(name, u.id);
  removeUpload(u.avatar);
  audit(db, u.id, 'user.avatar', 'user', u.id);
  return { user: meUser(userById.get(u.id)) };
}, { upload: LIMITS.image + (1 << 20) });
route('PUT', '/api/me/username', (ctx) => {
  const u = requireUser(ctx);
  requireFlag('feature_username_change', u, 6);
  if (u.role === 'owner') fail(403, 'Kurucu hesabın adı (periverse) sabittir.');
  const name = validateUsername(ctx.body.username);
  if (name === u.username.toLowerCase()) fail(400, 'Bu zaten kullanıcı adınız.');
  if (u.role !== 'owner' && u.username_changed_at && now() - u.username_changed_at < 14 * 86400000) {
    const days = Math.ceil((u.username_changed_at + 14 * 86400000 - now()) / 86400000);
    fail(429, `Kullanıcı adını ${days} gün sonra tekrar değiştirebilirsiniz.`);
  }
  if (userByName.get(name)) fail(409, 'Bu kullanıcı adı alınmış.');
  if (u.role === 'owner') fail(403, 'Kurucu hesabın adı (periverse) sabittir.');
  db.prepare('UPDATE users SET username = ?, username_changed_at = ? WHERE id = ?').run(name, now(), u.id);
  audit(db, u.id, 'user.username', 'user', u.id, { from: u.username, to: name });
  return { user: meUser(userById.get(u.id)) };
});
route('PUT', '/api/me/password', (ctx) => {
  const u = requireUser(ctx);
  if (!checkPassword(String(ctx.body.current || ''), u.password_hash)) fail(401, 'Mevcut parola hatalı.');
  const pw = String(ctx.body.password || '');
  if (pw.length < 8 || pw.length > 200) fail(400, 'Yeni parola en az 8 karakter olmalı.');
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(pw), u.id);
  audit(db, u.id, 'user.password', 'user', u.id);
  return { ok: true };
});

// ===== Gönderiler =====
route('GET', '/api/feed', (ctx) => {
  const v = ctx.user;
  const filter = String(ctx.query.get('filter') || 'default');
  const before = Number(ctx.query.get('before')) || 0;
  const limit = Math.min(Number(ctx.query.get('limit')) || 20, 50);
  let kindSql;
  if (filter === 'photos') kindSql = "p.kind = 'photo'";
  else if (filter === 'videos') kindSql = "p.kind = 'video'";
  else if (filter === 'text') { if (!flagAllowed('module_text_stream', v)) return { posts: [], soon: true, phase: 4 }; kindSql = "p.kind = 'text'"; }
  else if (filter === 'following') kindSql = '1=1';
  else kindSql = "(p.kind = 'photo' OR (p.kind = 'video' AND COALESCE(p.orientation,'vertical') = 'vertical'))";
  const followSql = filter === 'following' && v ? ' AND (p.user_id = ? OR p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?))' : '';
  const params = [v ? v.id : 0];
  if (before) params.push(before);
  if (followSql) params.push(v.id, v.id);
  params.push(limit);
  const rows = db.prepare(`${POST_SELECT} WHERE p.deleted_at IS NULL AND ${kindSql} AND ${visibleKindSql(v)} ${before ? 'AND p.id < ?' : ''}${followSql} ORDER BY p.id DESC LIMIT ?`).all(...params);
  const posts = serializePosts(rows, v);
  return { posts, nextBefore: rows.length === limit ? rows[rows.length - 1].id : null };
});
route('GET', '/api/watch', (ctx) => {
  const v = ctx.user;
  requireFlag('module_vertical_video', v, 3);
  const before = Number(ctx.query.get('before')) || 0;
  const friends = ctx.query.get('filter') === 'following' && v;
  const params = [v ? v.id : 0]; if (before) params.push(before); if (friends) params.push(v.id); params.push(15);
  const rows = db.prepare(`${POST_SELECT} WHERE p.deleted_at IS NULL AND p.kind = 'video' AND COALESCE(p.orientation,'vertical') = 'vertical' ${before ? 'AND p.id < ?' : ''} ${friends ? 'AND p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)' : ''} ORDER BY p.id DESC LIMIT ?`).all(...params);
  return { posts: serializePosts(rows, v), nextBefore: rows.length === 15 ? rows[rows.length - 1].id : null };
});
route('GET', '/api/explore', (ctx) => {
  const v = ctx.user;
  const q = str(ctx.query.get('q'), 60);
  if (q) {
    const like = '%' + q.replace(/[%_\\]/g, (m) => '\\' + m) + '%';
    const users = db.prepare("SELECT * FROM users WHERE username LIKE ? ESCAPE '\\' OR display_name LIKE ? ESCAPE '\\' ORDER BY (role='owner') DESC, id LIMIT 20").all(like, like).map((u) => publicUser(u, v));
    const rows = db.prepare(`${POST_SELECT} WHERE p.deleted_at IS NULL AND ${visibleKindSql(v)} AND (p.caption LIKE ? ESCAPE '\\' OR p.title LIKE ? ESCAPE '\\' OR p.text_body LIKE ? ESCAPE '\\') ORDER BY p.id DESC LIMIT 60`).all(v ? v.id : 0, like, like, like);
    return { users, posts: serializePosts(rows, v) };
  }
  const since = now() - 30 * 86400000;
  const rows = db.prepare(`${POST_SELECT} WHERE p.deleted_at IS NULL AND p.kind IN ('photo','video') AND ${visibleKindSql(v)} ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.created_at > ?) DESC, p.id DESC LIMIT 60`).all(v ? v.id : 0, since);
  return { users: [], posts: serializePosts(rows, v) };
});
route('POST', '/api/posts', (ctx) => {
  const u = requireUser(ctx);
  const b = ctx.body;
  const kind = String(b.kind || '');
  if (!['text', 'photo', 'video'].includes(kind)) fail(400, 'Gönderi türü seçin: metin, fotoğraf veya video.');
  let orientation = null;
  if (kind === 'video') {
    orientation = b.orientation === 'horizontal' ? 'horizontal' : 'vertical';
    requireFlag(orientation === 'horizontal' ? 'module_horizontal_video' : 'module_vertical_video', u, orientation === 'horizontal' ? 5 : 3);
  }
  if (kind === 'text') requireFlag('module_text_stream', u, 4);
  const title = str(b.title, 80), caption = str(b.caption, 2200), text = str(b.text, 2000);
  let media = null, thumb = null;
  if (kind === 'text' && !text) fail(400, 'Metin boş olamaz.');
  if (kind === 'photo') { if (!ctx.files.file) fail(400, 'Fotoğraf seçin.'); media = saveFile(ctx.files.file, IMAGE_TYPES, LIMITS.image); }
  if (kind === 'video') {
    if (!ctx.files.file) fail(400, 'Video seçin.');
    media = saveFile(ctx.files.file, VIDEO_TYPES, isPremium(u) ? LIMITS.videoPremium : LIMITS.video);
    if (ctx.files.thumb) { try { thumb = saveFile(ctx.files.thumb, IMAGE_TYPES, 5 << 20); } catch { thumb = null; } }
  }
  const w = Number(b.width) || null, h = Number(b.height) || null;
  const r = db.prepare('INSERT INTO posts(user_id, kind, orientation, title, caption, text_body, media, thumb, width, height, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(u.id, kind, orientation, title, caption, text, media, thumb, w, h, now());
  const id = Number(r.lastInsertRowid);
  audit(db, u.id, 'post.create', 'post', id, { kind, orientation });
  return { post: serializePost(getVisiblePost(id, u), u) };
}, { upload: LIMITS.videoPremium + (8 << 20) });
route('GET', '/api/posts/:id', (ctx) => ({ post: serializePost(getVisiblePost(ctx.params.id, ctx.user), ctx.user) }));
route('PUT', '/api/posts/:id', (ctx) => {
  const u = requireUser(ctx);
  const p = getVisiblePost(ctx.params.id, u);
  if (p.user_id !== u.id) fail(403, 'Yalnızca kendi gönderinizi düzenleyebilirsiniz.');
  const b = ctx.body;
  const title = b.title !== undefined ? str(b.title, 80) : p.title;
  const caption = b.caption !== undefined ? str(b.caption, 2200) : p.caption;
  const text = b.text !== undefined ? str(b.text, 2000) : p.text_body;
  if (p.kind === 'text' && !text) fail(400, 'Metin boş olamaz.');
  db.prepare('UPDATE posts SET title = ?, caption = ?, text_body = ?, updated_at = ? WHERE id = ?').run(title, caption, text, now(), p.id);
  audit(db, u.id, 'post.edit', 'post', p.id);
  return { post: serializePost(getVisiblePost(p.id, u), u) };
});
route('DELETE', '/api/posts/:id', (ctx) => {
  const u = requireUser(ctx);
  const p = db.prepare('SELECT * FROM posts WHERE id = ? AND deleted_at IS NULL').get(Number(ctx.params.id));
  if (!p) fail(404, 'Gönderi bulunamadı.');
  if (p.user_id !== u.id && u.role !== 'owner') fail(403, 'Bu gönderiyi silme yetkiniz yok.');
  const win = param('undo_window_sec');
  const undoUntil = now() + win * 1000;
  db.prepare('UPDATE posts SET deleted_at = ?, undo_until = ? WHERE id = ?').run(now(), undoUntil, p.id);
  audit(db, u.id, 'post.delete', 'post', p.id, { byOwner: p.user_id !== u.id });
  return { ok: true, undoUntil, undoWindowSec: win };
});
route('POST', '/api/posts/:id/restore', (ctx) => {
  const u = requireUser(ctx);
  const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(ctx.params.id));
  if (!p || !p.deleted_at) fail(404, 'Geri alınacak gönderi yok.');
  if (p.user_id !== u.id && u.role !== 'owner') fail(403, 'Yetkiniz yok.');
  if (!p.undo_until || now() > p.undo_until) fail(410, 'Geri alma süresi doldu.');
  db.prepare('UPDATE posts SET deleted_at = NULL, undo_until = NULL WHERE id = ?').run(p.id);
  audit(db, u.id, 'post.restore', 'post', p.id);
  return { post: serializePost(getVisiblePost(p.id, u), u) };
});
route('POST', '/api/posts/:id/like', (ctx) => {
  const u = requireUser(ctx); const p = getVisiblePost(ctx.params.id, u);
  db.prepare('INSERT OR IGNORE INTO likes(user_id, post_id, created_at) VALUES (?,?,?)').run(u.id, p.id, now());
  return { liked: true, likeCount: Number(db.prepare('SELECT COUNT(*) n FROM likes WHERE post_id = ?').get(p.id).n) };
});
route('DELETE', '/api/posts/:id/like', (ctx) => {
  const u = requireUser(ctx); const p = getVisiblePost(ctx.params.id, u);
  db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(u.id, p.id);
  return { liked: false, likeCount: Number(db.prepare('SELECT COUNT(*) n FROM likes WHERE post_id = ?').get(p.id).n) };
});
function toggle(table, label) {
  return (on) => (ctx) => {
    const u = requireUser(ctx); const p = getVisiblePost(ctx.params.id, u);
    if (table === 'reposts' && p.user_id === u.id && on) fail(400, 'Kendi gönderini yeniden paylaşamazsın.');
    if (on) db.prepare(`INSERT OR IGNORE INTO ${table}(user_id, post_id, created_at) VALUES (?,?,?)`).run(u.id, p.id, now());
    else db.prepare(`DELETE FROM ${table} WHERE user_id = ? AND post_id = ?`).run(u.id, p.id);
    if (table === 'reposts') audit(db, u.id, on ? 'post.repost' : 'post.unrepost', 'post', p.id);
    return { [label]: on, count: Number(db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE post_id = ?`).get(p.id).n) };
  };
}
const saveT = toggle('saves', 'saved'), repostT = toggle('reposts', 'reposted');
route('POST', '/api/posts/:id/save', saveT(true));
route('DELETE', '/api/posts/:id/save', saveT(false));
route('POST', '/api/posts/:id/repost', repostT(true));
route('DELETE', '/api/posts/:id/repost', repostT(false));
const viewSeen = new Map();
route('POST', '/api/posts/:id/view', (ctx) => {
  const p = getVisiblePost(ctx.params.id, ctx.user);
  const key = (ctx.user ? 'u' + ctx.user.id : 'ip' + ctx.ip) + ':' + p.id;
  const last = viewSeen.get(key) || 0;
  if (now() - last > 30 * 60000) { viewSeen.set(key, now()); db.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?').run(p.id); if (viewSeen.size > 50000) viewSeen.clear(); }
  return { viewCount: Number(db.prepare('SELECT view_count n FROM posts WHERE id = ?').get(p.id).n) };
});
route('GET', '/api/me/saved', (ctx) => {
  const u = requireUser(ctx);
  const rows = db.prepare(`${POST_SELECT} JOIN saves sv ON sv.post_id = p.id AND sv.user_id = ? WHERE p.deleted_at IS NULL AND ${visibleKindSql(u)} ORDER BY sv.created_at DESC LIMIT 200`).all(u.id, u.id);
  return { posts: serializePosts(rows, u) };
});
route('GET', '/api/activity', (ctx) => {
  const u = requireUser(ctx);
  const rows = db.prepare(`
    SELECT 'like' AS type, l.user_id AS actor, l.post_id AS post, NULL AS body, l.created_at AS t FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ? AND l.user_id <> ? AND p.deleted_at IS NULL
    UNION ALL SELECT 'comment', c.user_id, c.post_id, c.body, c.created_at FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ? AND c.user_id <> ? AND c.deleted_at IS NULL AND p.deleted_at IS NULL
    UNION ALL SELECT 'repost', r.user_id, r.post_id, NULL, r.created_at FROM reposts r JOIN posts p ON p.id = r.post_id WHERE p.user_id = ? AND r.user_id <> ? AND p.deleted_at IS NULL
    UNION ALL SELECT 'follow', f.follower_id, NULL, NULL, f.created_at FROM follows f WHERE f.followee_id = ?
    ORDER BY t DESC LIMIT 80`).all(u.id, u.id, u.id, u.id, u.id, u.id, u.id);
  const postStmt = db.prepare('SELECT id, kind, media, thumb, text_body FROM posts WHERE id = ?');
  const amFollowing = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?');
  return {
    items: rows.map((r) => {
      const actor = userById.get(r.actor); if (!actor) return null;
      const p = r.post ? postStmt.get(r.post) : null;
      return {
        type: r.type, createdAt: r.t, body: r.body || null, user: publicUser(actor, u),
        following: !!amFollowing.get(u.id, actor.id),
        post: p ? { id: p.id, kind: p.kind, thumbUrl: uploadUrl(p.kind === 'photo' ? p.media : p.thumb), text: p.text_body } : null,
      };
    }).filter(Boolean),
  };
});
route('GET', '/api/posts/:id/comments', (ctx) => {
  const p = getVisiblePost(ctx.params.id, ctx.user);
  const cache = new Map();
  const rows = db.prepare('SELECT * FROM comments WHERE post_id = ? AND deleted_at IS NULL ORDER BY id ASC LIMIT 500').all(p.id);
  return {
    comments: rows.map((c) => {
      let a = cache.get(c.user_id); if (!a) { a = publicUser(userById.get(c.user_id), ctx.user); cache.set(c.user_id, a); }
      return { id: c.id, body: c.body, createdAt: c.created_at, author: a, canDelete: !!ctx.user && (ctx.user.id === c.user_id || ctx.user.id === p.user_id || ctx.user.role === 'owner') };
    }),
  };
});
route('POST', '/api/posts/:id/comments', (ctx) => {
  const u = requireUser(ctx); const p = getVisiblePost(ctx.params.id, u);
  const body = str(ctx.body.body, 1000);
  if (!body) fail(400, 'Yorum boş olamaz.');
  const r = db.prepare('INSERT INTO comments(post_id, user_id, body, created_at) VALUES (?,?,?,?)').run(p.id, u.id, body, now());
  audit(db, u.id, 'comment.create', 'comment', Number(r.lastInsertRowid), { post: p.id });
  return { comment: { id: Number(r.lastInsertRowid), body, createdAt: now(), author: publicUser(u, u), canDelete: true } };
});
route('DELETE', '/api/comments/:id', (ctx) => {
  const u = requireUser(ctx);
  const c = db.prepare('SELECT c.*, p.user_id AS post_owner FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ? AND c.deleted_at IS NULL').get(Number(ctx.params.id));
  if (!c) fail(404, 'Yorum bulunamadı.');
  if (c.user_id !== u.id && c.post_owner !== u.id && u.role !== 'owner') fail(403, 'Yetkiniz yok.');
  db.prepare('UPDATE comments SET deleted_at = ? WHERE id = ?').run(now(), c.id);
  audit(db, u.id, 'comment.delete', 'comment', c.id);
  return { ok: true };
});

// ===== Profil / takip =====
route('GET', '/api/users/:username', (ctx) => {
  const v = ctx.user;
  const u = userByName.get(decodeURIComponent(ctx.params.username));
  if (!u) fail(404, 'Kullanıcı bulunamadı.');
  const n = (sql, ...a) => Number(db.prepare(sql).get(...a).n);
  const rows = db.prepare(`${POST_SELECT} WHERE p.user_id = ? AND p.deleted_at IS NULL AND ${visibleKindSql(v)} ORDER BY p.id DESC LIMIT 120`).all(v ? v.id : 0, u.id);
  return {
    user: publicUser(u, v),
    stats: {
      posts: n(`SELECT COUNT(*) n FROM posts p WHERE p.user_id = ? AND p.deleted_at IS NULL AND ${visibleKindSql(v)}`, u.id),
      followers: n('SELECT COUNT(*) n FROM follows WHERE followee_id = ?', u.id),
      following: n('SELECT COUNT(*) n FROM follows WHERE follower_id = ?', u.id),
    },
    isMe: !!v && v.id === u.id,
    note: flagAllowed('module_messages', v) ? ((db.prepare('SELECT text FROM notes WHERE user_id = ? AND expires_at > ?').get(u.id, now()) || {}).text || null) : null,
    hasStory: !!db.prepare('SELECT 1 FROM stories WHERE user_id = ? AND deleted_at IS NULL AND expires_at > ?').get(u.id, now()),
    following: !!v && !!db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').get(v.id, u.id),
    followsYou: !!v && !!db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').get(u.id, v.id),
    posts: serializePosts(rows, v),
  };
});
route('POST', '/api/users/:username/follow', (ctx) => {
  const v = requireUser(ctx); const u = userByName.get(decodeURIComponent(ctx.params.username));
  if (!u) fail(404, 'Kullanıcı bulunamadı.'); if (u.id === v.id) fail(400, 'Kendinizi takip edemezsiniz.');
  db.prepare('INSERT OR IGNORE INTO follows(follower_id, followee_id, created_at) VALUES (?,?,?)').run(v.id, u.id, now());
  return { following: true, followers: Number(db.prepare('SELECT COUNT(*) n FROM follows WHERE followee_id = ?').get(u.id).n) };
});
route('DELETE', '/api/users/:username/follow', (ctx) => {
  const v = requireUser(ctx); const u = userByName.get(decodeURIComponent(ctx.params.username));
  if (!u) fail(404, 'Kullanıcı bulunamadı.');
  db.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').run(v.id, u.id);
  return { following: false, followers: Number(db.prepare('SELECT COUNT(*) n FROM follows WHERE followee_id = ?').get(u.id).n) };
});
route('GET', '/api/users/:username/:list', (ctx) => {
  const u = userByName.get(decodeURIComponent(ctx.params.username));
  if (!u) fail(404, 'Kullanıcı bulunamadı.');
  if (ctx.params.list === 'reposts') {
    const v = ctx.user;
    const rows = db.prepare(`${POST_SELECT} JOIN reposts rp ON rp.post_id = p.id AND rp.user_id = ? WHERE p.deleted_at IS NULL AND ${visibleKindSql(v)} ORDER BY rp.created_at DESC LIMIT 120`).all(v ? v.id : 0, u.id);
    return { posts: serializePosts(rows, v) };
  }
  const sql = ctx.params.list === 'followers' ? 'SELECT u.* FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? ORDER BY f.created_at DESC LIMIT 200'
    : ctx.params.list === 'following' ? 'SELECT u.* FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? ORDER BY f.created_at DESC LIMIT 200' : null;
  if (!sql) fail(404, 'Bulunamadı.');
  return { users: db.prepare(sql).all(u.id).map((x) => publicUser(x, ctx.user)) };
});
route('GET', '/api/badges/types', () => ({ badges: BADGES }));

// ===== Hikâyeler =====
route('GET', '/api/stories', (ctx) => {
  const v = ctx.user;
  const rows = db.prepare('SELECT * FROM stories WHERE deleted_at IS NULL AND expires_at > ? ORDER BY created_at ASC').all(now());
  const groups = new Map();
  for (const s of rows) {
    if (!groups.has(s.user_id)) groups.set(s.user_id, { user: publicUser(userById.get(s.user_id), v), items: [], mine: !!v && v.id === s.user_id });
    groups.get(s.user_id).items.push({ id: s.id, kind: s.kind, text: s.text, bg: s.bg, mediaUrl: uploadUrl(s.media), createdAt: s.created_at, expiresAt: s.expires_at });
  }
  const list = [...groups.values()].sort((a, b) => (b.mine - a.mine) || (b.items[b.items.length - 1].createdAt - a.items[a.items.length - 1].createdAt));
  return { stories: list };
});
route('POST', '/api/stories', (ctx) => {
  const u = requireUser(ctx);
  const kind = ctx.body.kind === 'image' ? 'image' : 'text';
  const text = str(ctx.body.text, 200);
  const bg = /^#[0-9a-fA-F]{6}$/.test(ctx.body.bg || '') ? ctx.body.bg : '#2A2A35';
  let media = null;
  if (kind === 'image') { if (!ctx.files.file) fail(400, 'Görsel seçin.'); media = saveFile(ctx.files.file, IMAGE_TYPES, LIMITS.image); }
  else if (!text) fail(400, 'Hikâye metni boş olamaz.');
  const r = db.prepare('INSERT INTO stories(user_id, kind, text, bg, media, created_at, expires_at) VALUES (?,?,?,?,?,?,?)').run(u.id, kind, text, bg, media, now(), now() + 86400000);
  audit(db, u.id, 'story.create', 'story', Number(r.lastInsertRowid));
  return { ok: true, id: Number(r.lastInsertRowid) };
}, { upload: LIMITS.image + (1 << 20) });
route('DELETE', '/api/stories/:id', (ctx) => {
  const u = requireUser(ctx);
  const s = db.prepare('SELECT * FROM stories WHERE id = ? AND deleted_at IS NULL').get(Number(ctx.params.id));
  if (!s) fail(404, 'Hikâye bulunamadı.');
  if (s.user_id !== u.id && u.role !== 'owner') fail(403, 'Yetkiniz yok.');
  db.prepare('UPDATE stories SET deleted_at = ? WHERE id = ?').run(now(), s.id);
  audit(db, u.id, 'story.delete', 'story', s.id);
  return { ok: true };
});

// ===== Notlar ve mesajlar (module_messages) =====
route('GET', '/api/notes', (ctx) => {
  const u = requireUser(ctx); requireFlag('module_messages', u, 2);
  const rows = db.prepare('SELECT n.* FROM notes n WHERE n.expires_at > ? AND (n.user_id = ? OR n.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?) OR n.user_id IN (SELECT sender_id FROM messages WHERE recipient_id = ?) OR n.user_id IN (SELECT recipient_id FROM messages WHERE sender_id = ?)) ORDER BY (n.user_id = ?) DESC, n.created_at DESC LIMIT 50')
    .all(now(), u.id, u.id, u.id, u.id, u.id);
  return { notes: rows.map((n) => ({ text: n.text, createdAt: n.created_at, expiresAt: n.expires_at, user: publicUser(userById.get(n.user_id), u), mine: n.user_id === u.id })) };
});
route('POST', '/api/notes', (ctx) => {
  const u = requireUser(ctx); requireFlag('module_messages', u, 2);
  const text = str(ctx.body.text, 60);
  if (!text) { db.prepare('DELETE FROM notes WHERE user_id = ?').run(u.id); return { ok: true, removed: true }; }
  db.prepare('INSERT INTO notes(user_id, text, created_at, expires_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET text = excluded.text, created_at = excluded.created_at, expires_at = excluded.expires_at').run(u.id, text, now(), now() + 86400000);
  return { ok: true };
});
route('GET', '/api/messages/threads', (ctx) => {
  const u = requireUser(ctx); requireFlag('module_messages', u, 2);
  const rows = db.prepare(`SELECT CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS other, MAX(id) AS last_id
    FROM messages WHERE sender_id = ? OR recipient_id = ? GROUP BY other ORDER BY last_id DESC LIMIT 100`).all(u.id, u.id, u.id);
  const getMsg = db.prepare('SELECT * FROM messages WHERE id = ?');
  const unread = db.prepare('SELECT COUNT(*) n FROM messages WHERE sender_id = ? AND recipient_id = ? AND read_at IS NULL');
  const iFollow = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?');
  const iSent = db.prepare('SELECT 1 FROM messages WHERE sender_id = ? AND recipient_id = ? LIMIT 1');
  return {
    threads: rows.map((r) => {
      const m = getMsg.get(r.last_id);
      const isRequest = !iFollow.get(u.id, r.other) && !iSent.get(u.id, r.other);
      return { user: publicUser(userById.get(r.other), u), last: { body: m.body, createdAt: m.created_at, mine: m.sender_id === u.id, read: !!m.read_at }, unread: Number(unread.get(r.other, u.id).n), isRequest };
    }),
  };
});
route('GET', '/api/messages/:userId', (ctx) => {
  const u = requireUser(ctx); requireFlag('module_messages', u, 2);
  const other = userById.get(Number(ctx.params.userId));
  if (!other) fail(404, 'Kullanıcı bulunamadı.');
  const rows = db.prepare('SELECT * FROM messages WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?) ORDER BY id DESC LIMIT 200').all(u.id, other.id, other.id, u.id).reverse();
  db.prepare('UPDATE messages SET read_at = ? WHERE sender_id = ? AND recipient_id = ? AND read_at IS NULL').run(now(), other.id, u.id);
  return { user: publicUser(other, u), messages: rows.map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at, mine: m.sender_id === u.id, readAt: m.read_at })) };
});
route('POST', '/api/messages/:userId', (ctx) => {
  const u = requireUser(ctx); requireFlag('module_messages', u, 2);
  const other = userById.get(Number(ctx.params.userId));
  if (!other) fail(404, 'Kullanıcı bulunamadı.');
  if (other.id === u.id) fail(400, 'Kendinize mesaj gönderemezsiniz.');
  const body = str(ctx.body.body, 2000);
  if (!body) fail(400, 'Mesaj boş olamaz.');
  const r = db.prepare('INSERT INTO messages(sender_id, recipient_id, body, created_at) VALUES (?,?,?,?)').run(u.id, other.id, body, now());
  return { message: { id: Number(r.lastInsertRowid), body, createdAt: now(), mine: true, readAt: null } };
});

// ===== Premium (entitlement, rozet değil) =====
route('GET', '/api/premium', (ctx) => {
  const u = requireUser(ctx); requireFlag('feature_premium', u, 7);
  return {
    active: isPremium(u), until: u.premium_until || null,
    entitlements: [
      { key: 'video_128mb', label: 'Video yükleme sınırı 64 MB yerine 128 MB' },
      { key: 'bio_300', label: 'Biyografi sınırı 150 yerine 300 karakter' },
    ],
    purchase: { available: false, message: 'Ödeme altyapısı Yakında (Faz 7).' },
  };
});
route('POST', '/api/admin/premium', (ctx) => {
  const owner = requireOwner(ctx);
  const u = userByName.get(String(ctx.body.username || '').trim());
  if (!u) fail(404, 'Kullanıcı bulunamadı.');
  const days = Number(ctx.body.days);
  if (!Number.isInteger(days) || days < 0 || days > 3650) fail(400, 'Gün 0–3650 arası olmalı (0 = kaldır).');
  const until = days === 0 ? null : Math.max(now(), u.premium_until || 0) + days * 86400000;
  db.prepare('UPDATE users SET premium_until = ? WHERE id = ?').run(until, u.id);
  audit(db, owner.id, days === 0 ? 'premium.revoke' : 'premium.grant', 'user', u.id, { days });
  return { ok: true, premiumUntil: until };
});

// ===== Rozet & doğrulama =====
route('POST', '/api/admin/badges', (ctx) => {
  const owner = requireOwner(ctx);
  const u = userByName.get(String(ctx.body.username || '').trim());
  if (!u) fail(404, 'Kullanıcı bulunamadı.');
  const badge = String(ctx.body.badge || '');
  if (!BADGES[badge]) fail(400, 'Geçersiz rozet. Sadece: identity, notable, ai_creator, official.');
  if (ctx.body.action === 'revoke') db.prepare('DELETE FROM badges WHERE user_id = ? AND badge_type = ?').run(u.id, badge);
  else db.prepare('INSERT OR IGNORE INTO badges(user_id, badge_type, granted_by, granted_at) VALUES (?,?,?,?)').run(u.id, badge, owner.id, now());
  audit(db, owner.id, ctx.body.action === 'revoke' ? 'badge.revoke' : 'badge.grant', 'user', u.id, { badge });
  return { ok: true, badges: badgeStmt.all(u.id).map((r) => r.badge_type) };
});
route('GET', '/api/verification', (ctx) => {
  const u = requireUser(ctx); requireFlag('feature_verification', u, 8);
  return { requests: db.prepare('SELECT id, badge_type, status, created_at, decided_at FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 20').all(u.id).map((r) => ({ id: r.id, badge: r.badge_type, status: r.status, createdAt: r.created_at, decidedAt: r.decided_at })) };
});
route('POST', '/api/verification', (ctx) => {
  const u = requireUser(ctx); requireFlag('feature_verification', u, 8);
  const badge = String(ctx.body.badge || '');
  if (!['identity', 'notable', 'ai_creator'].includes(badge)) fail(400, 'Başvurulabilir rozetler: Kimlik, Tanınmış Kişi, AI Creator.');
  const fullName = str(ctx.body.fullName, 80); const reason = str(ctx.body.reason, 1000);
  if (fullName.length < 3) fail(400, 'Ad soyad gerekli.');
  if (db.prepare("SELECT 1 FROM verification_requests WHERE user_id = ? AND status = 'pending'").get(u.id)) fail(409, 'Bekleyen bir başvurunuz zaten var.');
  if (db.prepare('SELECT 1 FROM badges WHERE user_id = ? AND badge_type = ?').get(u.id, badge)) fail(409, 'Bu rozete zaten sahipsiniz.');
  const r = db.prepare('INSERT INTO verification_requests(user_id, badge_type, full_name, reason, created_at) VALUES (?,?,?,?,?)').run(u.id, badge, fullName, reason, now());
  audit(db, u.id, 'verification.request', 'verification', Number(r.lastInsertRowid), { badge });
  return { ok: true, id: Number(r.lastInsertRowid) };
});
route('GET', '/api/admin/verifications', (ctx) => {
  requireOwner(ctx);
  const rows = db.prepare("SELECT * FROM verification_requests ORDER BY (status='pending') DESC, id DESC LIMIT 100").all();
  return { requests: rows.map((r) => ({ id: r.id, badge: r.badge_type, fullName: r.full_name, reason: r.reason, status: r.status, createdAt: r.created_at, user: publicUser(userById.get(r.user_id), ctx.user) })) };
});
route('POST', '/api/admin/verifications/:id', (ctx) => {
  const owner = requireOwner(ctx);
  const r = db.prepare('SELECT * FROM verification_requests WHERE id = ?').get(Number(ctx.params.id));
  if (!r) fail(404, 'Başvuru bulunamadı.'); if (r.status !== 'pending') fail(409, 'Bu başvuru zaten sonuçlandı.');
  const decision = ctx.body.decision === 'approve' ? 'approved' : ctx.body.decision === 'reject' ? 'rejected' : fail(400, 'decision: approve veya reject');
  db.prepare('UPDATE verification_requests SET status = ?, decided_at = ?, decided_by = ? WHERE id = ?').run(decision, now(), owner.id, r.id);
  if (decision === 'approved') db.prepare('INSERT OR IGNORE INTO badges(user_id, badge_type, granted_by, granted_at) VALUES (?,?,?,?)').run(r.user_id, r.badge_type, owner.id, now());
  audit(db, owner.id, 'verification.' + decision, 'verification', r.id, { user: r.user_id, badge: r.badge_type });
  return { ok: true, status: decision };
});

// ===== Yönetim =====
route('GET', '/api/admin/stats', (ctx) => {
  requireOwner(ctx);
  const q = (sql) => Number(db.prepare(sql).get().n);
  return {
    users: q('SELECT COUNT(*) n FROM users'), testUsers: q('SELECT COUNT(*) n FROM users WHERE is_test = 1'),
    posts: q('SELECT COUNT(*) n FROM posts WHERE deleted_at IS NULL'), deletedPosts: q('SELECT COUNT(*) n FROM posts WHERE deleted_at IS NOT NULL'),
    comments: q('SELECT COUNT(*) n FROM comments WHERE deleted_at IS NULL'), likes: q('SELECT COUNT(*) n FROM likes'),
    messages: q('SELECT COUNT(*) n FROM messages'), stories: q('SELECT COUNT(*) n FROM stories WHERE deleted_at IS NULL AND expires_at > ' + now()),
    pendingVerifications: q("SELECT COUNT(*) n FROM verification_requests WHERE status = 'pending'"),
    counts: contentCounts(),
  };
});
route('GET', '/api/admin/audit', (ctx) => {
  requireOwner(ctx);
  const n = Math.min(Number(ctx.query.get('n')) || 50, 500);
  return { entries: db.prepare('SELECT a.*, u.username FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT ?').all(n).map((a) => ({ id: a.id, actor: a.username || null, action: a.action, targetType: a.target_type, targetId: a.target_id, meta: a.meta ? JSON.parse(a.meta) : null, createdAt: a.created_at })) };
});

// ---------- statik dosyalar ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.heic': 'image/heic', '.heif': 'image/heif', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/x-m4v', '.3gp': 'video/3gpp', '.apk': 'application/vnd.android.package-archive' };
function sendFile(req, res, file, cache) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bulunamadı'); return; }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' };
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? Number(m[1]) : 0; let end = m && m[2] ? Number(m[2]) : st.size - 1;
      if (m && !m[1] && m[2]) { start = Math.max(0, st.size - Number(m[2])); end = st.size - 1; }
      if (!m || start >= st.size || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return; }
      end = Math.min(end, st.size - 1);
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function serveStatic(req, res, pathname) {
  if (pathname.startsWith('/uploads/')) {
    const name = path.basename(pathname);
    return sendFile(req, res, path.join(UPLOAD_DIR, name), 'public, max-age=31536000, immutable');
  }
  if (pathname === '/Periverse.apk') { res.setHeader('Content-Disposition', 'attachment; filename="Periverse.apk"'); return sendFile(req, res, APK_FILE, 'no-cache'); }
  let rel = decodeURIComponent(pathname);
  if (rel === '/indir' || rel === '/indir/') rel = '/indir.html';
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const file = path.normalize(path.join(WEB_DIR, rel));
  if (!file.startsWith(path.normalize(WEB_DIR))) { res.writeHead(403); res.end(); return; }
  const cache = rel.endsWith('.html') || rel.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600';
  return sendFile(req, res, file, cache);
}

// ---------- sunucu ----------
function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
}
function sendJson(res, status, obj) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
// Tek bir API ucunu çalıştırır (Express ve yerleşik mod ortak kullanır)
async function runRoute(r, req, res, params, query) {
  const t0 = Date.now();
  try {
    const auth = String(req.headers.authorization || '');
    let user = null;
    if (auth.startsWith('Bearer ')) { const p = verifyJwt(auth.slice(7)); if (p) user = userById.get(p.uid) || null; }
    const { fields, files } = await parseRequest(req, r.opts.upload);
    const ip = (req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '').toString();
    const ctx = { req, user, params, query, body: fields || {}, files: files || {}, ip };
    const result = await r.handler(ctx);
    sendJson(res, 200, result ?? { ok: true });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error('[HATA]', req.method, req.url, e);
    sendJson(res, status, { error: status === 500 ? 'Sunucu hatası.' : e.message, ...(e.extra || {}) });
  } finally {
    if (process.env.PERIVERSE_LOG) console.log(req.method, req.url, res.statusCode, Date.now() - t0 + 'ms');
  }
}

function createExpressApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => { setCors(res); if (req.method === 'OPTIONS') { res.status(204).end(); return; } next(); });
  app.use('/uploads', express.static(UPLOAD_DIR, { index: false, immutable: true, maxAge: '365d', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));
  for (const r of routes) {
    app[r.method.toLowerCase()](r.pattern, (req, res) => {
      const params = {}; for (const k of r.keys) params[k] = encodeURIComponent(req.params[k]);
      runRoute(r, req, res, params, new URL(req.originalUrl, 'http://x').searchParams);
    });
  }
  app.use('/api', (req, res) => sendJson(res, 404, { error: 'Uç bulunamadı.' }));
  app.get('/Periverse.apk', (req, res) => res.download(APK_FILE, 'Periverse.apk', { headers: { 'Content-Type': 'application/vnd.android.package-archive', 'Cache-Control': 'no-cache' } }, (err) => { if (err && !res.headersSent) res.status(404).type('text/plain').send('APK henüz yüklenmedi.'); }));
  app.use(express.static(WEB_DIR, { index: 'index.html', extensions: ['html'], setHeaders: (res, p) => { if (p.endsWith('.html') || p.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache'); } }));
  app.use((req, res) => { if (req.method === 'GET' || req.method === 'HEAD') res.sendFile(path.join(WEB_DIR, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } }); else res.status(405).end(); });
  return app;
}

async function builtinHandler(req, res) {
  const url = new URL(req.url, 'http://x');
  const pathname = url.pathname;
  setCors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (!pathname.startsWith('/api')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    return serveStatic(req, res, pathname);
  }
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(pathname);
    if (m) { const params = {}; r.keys.forEach((k, i) => { params[k] = m[i + 1]; }); return runRoute(r, req, res, params, url.searchParams); }
  }
  sendJson(res, 404, { error: 'Uç bulunamadı.' });
}

const MODE = express ? `Express ${(() => { try { return require('express/package.json').version; } catch { return ''; } })()} + ${DRIVER}` : `yerleşik http + ${DRIVER} (yedek mod — "npm install" ile Express'e geçer)`;
const server = http.createServer(express ? createExpressApp() : builtinHandler);
server.requestTimeout = 10 * 60 * 1000;

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  Periverse ${VERSION} — Your World. Your Universe.`);
    console.log(`  Mod:    ${MODE}`);
    console.log(`  Yerel:  http://localhost:${PORT}`);
    for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  LAN:    http://${a.address}:${PORT}`);
    const users = Number(db.prepare('SELECT COUNT(*) n FROM users').get().n);
    if (!users) console.log('\n  Henüz kullanıcı yok. İlk kayıt kurucu (owner) olur — kullanıcı adı: periverse');
    console.log('');
  });
}
module.exports = { server, db, MODE };
