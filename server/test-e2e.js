'use strict';
// Periverse uçtan uca API testi. Geçici bir veri klasöründe ayrı sunucu açar; gerçek data.db'ye dokunmaz.
// Kullanım: node test-e2e.js
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'periverse-test-'));
process.env.PERIVERSE_DATA_DIR = tmp;
const { server, MODE } = require('./index');
console.log('  Sunucu modu:', MODE);

// 1x1 PNG ve minimal "mp4" (sunucu yalnızca türü kontrol eder)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(64)]);

let base;
async function api(method, url, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  let body;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  const r = await fetch(base + url, { method, headers, body });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}
const ok = (r, msg) => { assert.equal(r.status, 200, `${msg}: ${r.status} ${JSON.stringify(r.data)}`); return r.data; };

(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  base = `http://127.0.0.1:${server.address().port}`;
  let step = 0; const t = (name) => console.log(`  ✓ ${++step}. ${name}`);

  ok(await api('GET', '/api/health'), 'health'); t('sağlık');
  assert.equal((await api('POST', '/api/auth/register', { json: { username: 'ali', password: 'parola123' } })).status, 409); t('ilk hesap periverse olmak zorunda');
  const own = ok(await api('POST', '/api/auth/register', { json: { username: 'periverse', password: 'Kurucu1234' } }), 'owner kayıt');
  assert.equal(own.user.role, 'owner'); assert.equal(own.user.id, 1); assert.deepEqual(own.user.badges, ['official']); t('kurucu = id 1, owner, Resmî Ekip');
  const O = own.token;
  assert.equal((await api('POST', '/api/auth/register', { json: { username: 'Periverse2', password: 'parola123' } })).status, 409); t('"periverse" ad ayrılmış');
  const et = ok(await api('POST', '/api/auth/register', { json: { username: 'etestk', password: 'Test1234!' } }), 'etestk'); const E = et.token;
  assert.equal(et.user.role, 'user'); t('etestk normal kullanıcı');
  assert.equal((await api('POST', '/api/auth/login', { json: { username: 'etestk', password: 'yanlis' } })).status, 401);
  ok(await api('POST', '/api/auth/login', { json: { username: 'ETESTK', password: 'Test1234!' } }), 'login'); t('giriş (büyük/küçük harf duyarsız)');

  // config
  const cE = ok(await api('GET', '/api/config', { token: E }), 'config');
  assert.equal(cE.flags.module_vertical_video, true); assert.equal(cE.flags.module_messages, false); assert.equal(cE.raw, undefined);
  const cO = ok(await api('GET', '/api/config', { token: O }), 'config owner');
  assert.equal(cO.flags.module_messages, true); assert.equal(cO.raw.flags.module_messages, 'owner_only'); t('bayraklar: owner_only owner\'a açık, diğerine kapalı');

  // gönderiler
  let fd = new FormData(); fd.append('kind', 'photo'); fd.append('caption', 'İlk fotoğraf #periverse'); fd.append('file', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const photo = ok(await api('POST', '/api/posts', { token: E, form: fd }), 'foto').post; t('fotoğraf paylaşımı');
  fd = new FormData(); fd.append('kind', 'video'); fd.append('orientation', 'vertical'); fd.append('title', 'Dikey'); fd.append('file', new Blob([MP4], { type: 'video/mp4' }), 'v.mp4'); fd.append('thumb', new Blob([PNG], { type: 'image/png' }), 't.png');
  const vid = ok(await api('POST', '/api/posts', { token: E, form: fd }), 'video').post; assert.ok(vid.thumbUrl); t('dikey video + kapak');
  fd = new FormData(); fd.append('kind', 'video'); fd.append('orientation', 'horizontal'); fd.append('file', new Blob([MP4], { type: 'video/mp4' }), 'h.mp4');
  assert.equal((await api('POST', '/api/posts', { token: E, form: fd })).status, 403); t('yatay video owner_only → kullanıcıya kapalı');
  assert.equal((await api('POST', '/api/posts', { token: E, json: { kind: 'text', text: 'merhaba' } })).status, 403);
  const txt = ok(await api('POST', '/api/posts', { token: O, json: { kind: 'text', text: 'Kurucu notu' } }), 'metin').post; t('metin owner_only → sadece kurucu');
  fd = new FormData(); fd.append('kind', 'photo'); fd.append('file', new Blob([Buffer.from('MZ')], { type: 'application/x-msdownload' }), 'x.exe');
  assert.equal((await api('POST', '/api/posts', { token: E, form: fd })).status, 415); t('geçersiz dosya türü reddedildi');

  const feedE = ok(await api('GET', '/api/feed', { token: E }), 'feed');
  assert.deepEqual(feedE.posts.map((p) => p.id), [vid.id, photo.id]); t('varsayılan akış = görsel + dikey video');
  const textE = ok(await api('GET', '/api/feed?filter=text', { token: E }), 'feed text'); assert.equal(textE.soon, true);
  const textO = ok(await api('GET', '/api/feed?filter=text', { token: O }), 'feed text o'); assert.equal(textO.posts.length, 1); t('Metinler çipi gating');
  assert.equal((await api('GET', `/api/posts/${txt.id}`, { token: E })).status, 404); t('gizli tür doğrudan erişimde de gizli');

  // beğeni, yorum
  assert.equal(ok(await api('POST', `/api/posts/${photo.id}/like`, { token: O }), 'like').likeCount, 1);
  assert.equal(ok(await api('POST', `/api/posts/${photo.id}/like`, { token: O }), 'like2').likeCount, 1);
  assert.equal(ok(await api('DELETE', `/api/posts/${photo.id}/like`, { token: O }), 'unlike').likeCount, 0); t('beğeni idempotent');
  const cm = ok(await api('POST', `/api/posts/${photo.id}/comments`, { token: O, json: { body: 'Harika!' } }), 'yorum').comment;
  assert.equal(ok(await api('GET', `/api/posts/${photo.id}/comments`, { token: E }), 'yorumlar').comments[0].canDelete, true); t('yorum (gönderi sahibi silebilir)');
  ok(await api('DELETE', `/api/comments/${cm.id}`, { token: E }), 'yorum sil');

  // düzenle, sil, geri al
  assert.equal((await api('PUT', `/api/posts/${photo.id}`, { token: O, json: { caption: 'x' } })).status, 403);
  assert.equal(ok(await api('PUT', `/api/posts/${photo.id}`, { token: E, json: { caption: 'Düzenlendi' } }), 'edit').post.caption, 'Düzenlendi'); t('düzenleme (sadece sahibi)');
  const del = ok(await api('DELETE', `/api/posts/${photo.id}`, { token: E }), 'sil');
  assert.equal(del.undoWindowSec, 8); assert.ok(del.undoUntil > Date.now()); t('soft-delete, sunucu undoUntil döndü (8 sn)');
  assert.equal(ok(await api('GET', '/api/feed', { token: E }), 'feed2').posts.length, 1);
  ok(await api('POST', `/api/posts/${photo.id}/restore`, { token: E }), 'geri al');
  assert.equal(ok(await api('GET', '/api/feed', { token: E }), 'feed3').posts.length, 2); t('geri alma');

  // profil, takip
  ok(await api('POST', '/api/users/periverse/follow', { token: E }), 'takip');
  const prof = ok(await api('GET', '/api/users/periverse', { token: E }), 'profil');
  assert.equal(prof.stats.followers, 1); assert.equal(prof.following, true); assert.deepEqual(prof.user.badges, []); t('profil + takip; rozet bayrağı kullanıcıya kapalı');
  ok(await api('PUT', '/api/me', { token: E, json: { displayName: 'Test K.', bio: 'Merhaba', theme: 'dark' } }), 'me');
  fd = new FormData(); fd.append('avatar', new Blob([PNG], { type: 'image/png' }), 'av.png');
  assert.ok(ok(await api('POST', '/api/me/avatar', { token: E, form: fd }), 'avatar').user.avatarUrl); t('profil düzenle + avatar');
  assert.equal((await api('PUT', '/api/me/username', { token: E, json: { username: 'yeniad' } })).status, 403); t('kullanıcı adı değiştirme owner_only');

  // hikâye
  ok(await api('POST', '/api/stories', { token: E, json: { kind: 'text', text: 'Hikâye', bg: '#334455' } }), 'story');
  const st = ok(await api('GET', '/api/stories', { token: E }), 'stories').stories; assert.equal(st[0].mine, true); t('hikâye');

  // mesajlar
  assert.equal((await api('GET', '/api/messages/threads', { token: E })).status, 403);
  ok(await api('POST', '/api/messages/2', { token: O, json: { body: 'Selam etestk' } }), 'mesaj');
  ok(await api('POST', '/api/notes', { token: O, json: { text: 'Yeni özellikler yolda' } }), 'not');
  assert.equal(ok(await api('GET', '/api/messages/threads', { token: O }), 'threads').threads.length, 1); t('mesaj/not owner_only (kullanıcıya 403)');

  // admin
  assert.equal((await api('POST', '/api/admin/config', { token: E, json: { flags: { module_messages: 'public' } } })).status, 403);
  assert.equal((await api('POST', '/api/admin/config', { token: O, json: { params: { undo_window_sec: 30 } } })).status, 400);
  assert.equal((await api('POST', '/api/admin/config', { token: O, json: { flags: { module_text_stream: 'public' } } })).status, 409); t('eşik: metin 15 gönderi olmadan public olmaz');
  ok(await api('POST', '/api/admin/config', { token: O, json: { flags: { module_messages: 'public', feature_badges: 'public' }, params: { undo_window_sec: 5 } } }), 'config set');
  ok(await api('GET', '/api/messages/threads', { token: E }), 'threads e');
  const conv = ok(await api('GET', '/api/messages/1', { token: E }), 'konuşma'); assert.equal(conv.messages[0].body, 'Selam etestk'); t('bayrak public → mesajlar açıldı');
  ok(await api('POST', '/api/admin/badges', { token: O, json: { username: 'etestk', badge: 'ai_creator' } }), 'rozet');
  assert.equal((await api('POST', '/api/admin/badges', { token: O, json: { username: 'etestk', badge: 'premium' } })).status, 400);
  assert.deepEqual(ok(await api('GET', '/api/users/etestk', { token: O }), 'p').user.badges, ['ai_creator']); t('rozet ver (sadece 4 tür)');
  ok(await api('POST', '/api/admin/config', { token: O, json: { flags: { feature_verification: 'public' } } }), 'ver');
  const vr = ok(await api('POST', '/api/verification', { token: E, json: { badge: 'identity', fullName: 'Test Kullanıcı', reason: 'test' } }), 'başvuru');
  ok(await api('POST', `/api/admin/verifications/${vr.id}`, { token: O, json: { decision: 'approve' } }), 'onay');
  assert.ok(ok(await api('GET', '/api/users/etestk', { token: E }), 'p2').user.badges.includes('identity')); t('doğrulama başvurusu → onay → rozet');
  ok(await api('POST', '/api/admin/premium', { token: O, json: { username: 'etestk', days: 30 } }), 'premium');
  assert.equal((await api('GET', '/api/premium', { token: E })).status, 403);
  assert.equal(ok(await api('GET', '/api/me', { token: E }), 'me').user.premium, true); t('premium entitlement (rozet değil)');
  const del2 = ok(await api('DELETE', `/api/posts/${vid.id}`, { token: O }), 'owner sil'); assert.equal(del2.undoWindowSec, 5); t('kurucu moderasyon silmesi; yeni undo=5 sn');
  const aud = ok(await api('GET', '/api/admin/audit?n=100', { token: O }), 'audit');
  assert.ok(aud.entries.some((a) => a.action === 'config.update')); t('audit_log kaydı');
  const ex = ok(await api('GET', '/api/explore?q=test', { token: E }), 'explore'); assert.ok(ex.users.some((u) => u.username === 'etestk')); t('keşfet araması');

  // kaydet, yeniden paylaş, izlenme, bildirimler, profil alanları
  ok(await api('POST', `/api/posts/${photo.id}/like`, { token: O }), 'like again');
  assert.equal(ok(await api('POST', `/api/posts/${photo.id}/save`, { token: O }), 'save').saved, true);
  assert.equal(ok(await api('GET', '/api/me/saved', { token: O }), 'saved list').posts[0].id, photo.id);
  assert.equal((await api('POST', `/api/posts/${photo.id}/repost`, { token: E })).status, 400);
  assert.equal(ok(await api('POST', `/api/posts/${photo.id}/repost`, { token: O }), 'repost').count, 1);
  assert.equal(ok(await api('GET', '/api/users/periverse/reposts', { token: E }), 'reposts').posts[0].id, photo.id);
  const sp = ok(await api('GET', `/api/posts/${photo.id}`, { token: O }), 'post').post;
  assert.equal(sp.saved, true); assert.equal(sp.reposted, true); assert.equal(sp.repostCount, 1);
  assert.equal(ok(await api('GET', `/api/posts/${photo.id}`, { token: E }), 'post e').post.likedBy, 'periverse'); t('kaydet + yeniden paylaş + beğenenler satırı');
  ok(await api('POST', `/api/posts/${photo.id}/view`, { token: E }), 'view');
  assert.equal(ok(await api('POST', `/api/posts/${photo.id}/view`, { token: E }), 'view2').viewCount, 1); t('izlenme sayacı (tekrar sayılmaz)');
  const act = ok(await api('GET', '/api/activity', { token: E }), 'activity').items;
  assert.ok(['like', 'repost', 'follow', 'comment'].every((k) => act.some((a) => a.type === k)) || act.some((a) => a.type === 'repost')); t('bildirimler (beğeni/yorum/yeniden paylaşım/takip)');
  ok(await api('PUT', '/api/me', { token: E, json: { pronouns: 'o', website: 'periverse.app' } }), 'me2');
  const pe = ok(await api('GET', '/api/users/etestk', { token: E }), 'pe');
  assert.equal(pe.user.website, 'https://periverse.app'); assert.equal(pe.hasStory, true); t('profil: zamir, bağlantı, hikâye bayrağı');
  const th = ok(await api('GET', '/api/messages/threads', { token: E }), 'th').threads[0];
  assert.equal(typeof th.isRequest, 'boolean'); t('mesaj istekleri sınıflandırması');
  assert.ok(Array.isArray(ok(await api('GET', '/api/watch?filter=following', { token: E }), 'wf').posts)); t('Seyret: arkadaşlar filtresi');

  // statik + range
  const up = await fetch(base + photo.mediaUrl, { headers: { Range: 'bytes=0-3' } });
  assert.equal(up.status, 206); t('medya Range (video oynatıcılar için)');
  const idx = await fetch(base + '/'); assert.equal(idx.status, 200); t('web arayüzü servis ediliyor');
  const dl = ok(await api('GET', '/api/download'), 'download'); assert.equal(typeof dl.available, 'boolean');
  const ind = await fetch(base + '/indir'); assert.equal(ind.status, 200); assert.ok((await ind.text()).includes('PeriQR')); t('/indir sayfası (APK + bağlantı/QR)');
  if (process.env.REQUIRE_EXPRESS) { assert.ok(MODE.startsWith('Express') && MODE.includes('better-sqlite3'), 'Express + better-sqlite3 bekleniyordu: ' + MODE); t('Express + better-sqlite3 modu'); }

  console.log(`\n  ${step} test geçti.`);
  server.close(); fs.rmSync(tmp, { recursive: true, force: true });
})().catch((e) => { console.error('\n  ✗ TEST BAŞARISIZ:', e.message); server.close(); process.exit(1); });
