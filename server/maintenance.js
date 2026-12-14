'use strict';
// Periverse bakım aracı. Kurucu hesap (owner) her zaman korunur.
// Kullanım:
//   node maintenance.js stats
//   node maintenance.js seed-test              -> etestk / Test1234! test hesabını oluşturur (yoksa)
//   node maintenance.js clean-test             -> silinecekleri listeler (kuru çalıştırma)
//   node maintenance.js clean-test --yes       -> test hesaplarını ve içeriklerini kalıcı siler
//   node maintenance.js purge <postId>         -> bir gönderiyi ve dosyasını kalıcı siler
//   node maintenance.js purge-deleted [--yes]  -> geri alma süresi geçmiş silinmiş gönderileri kalıcı siler
//   node maintenance.js audit [n]
//   node maintenance.js reset-password <kullanici> <yeniParola>
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { openDb, audit, UPLOAD_DIR } = require('./db');

const db = openDb();
const [cmd, ...args] = process.argv.slice(2);
const yes = args.includes('--yes');
const n = (sql, ...a) => Number(db.prepare(sql).get(...a).n);
const rmFile = (f) => { if (f) fs.rmSync(path.join(UPLOAD_DIR, path.basename(f)), { force: true }); };
const hash = (pw) => { const s = crypto.randomBytes(16); return `scrypt$${s.toString('hex')}$${crypto.scryptSync(pw, s, 64, { N: 16384, r: 8, p: 1 }).toString('hex')}`; };

function purgePost(id) {
  const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  if (!p) return false;
  rmFile(p.media); rmFile(p.thumb);
  db.prepare('DELETE FROM posts WHERE id = ?').run(id);
  return true;
}

switch (cmd) {
  case 'stats': {
    console.log({
      kullanicilar: n('SELECT COUNT(*) n FROM users'), testKullanicilari: n('SELECT COUNT(*) n FROM users WHERE is_test = 1'),
      gonderiler: n('SELECT COUNT(*) n FROM posts WHERE deleted_at IS NULL'), silinmisGonderiler: n('SELECT COUNT(*) n FROM posts WHERE deleted_at IS NOT NULL'),
      yorumlar: n('SELECT COUNT(*) n FROM comments'), begeniler: n('SELECT COUNT(*) n FROM likes'), mesajlar: n('SELECT COUNT(*) n FROM messages'),
      uploadsMB: Math.round(fs.readdirSync(UPLOAD_DIR).reduce((s, f) => s + fs.statSync(path.join(UPLOAD_DIR, f)).size, 0) / 1048576),
    });
    break;
  }
  case 'seed-test': {
    if (!n('SELECT COUNT(*) n FROM users')) { console.log('Önce kurucu hesabı (periverse) uygulamadan oluşturun.'); break; }
    if (db.prepare("SELECT 1 FROM users WHERE username = 'etestk'").get()) { console.log('etestk zaten var.'); break; }
    const r = db.prepare('INSERT INTO users(username, display_name, password_hash, role, is_test, created_at) VALUES (?,?,?,?,?,?)').run('etestk', 'Test Kullanıcı', hash('Test1234!'), 'user', 1, Date.now());
    audit(db, null, 'maintenance.seed_test', 'user', Number(r.lastInsertRowid));
    console.log('Oluşturuldu: etestk / Test1234! (owner değil, test hesabı)');
    break;
  }
  case 'clean-test': {
    const users = db.prepare("SELECT * FROM users WHERE (is_test = 1 OR username = 'etestk') AND role <> 'owner'").all();
    if (!users.length) { console.log('Silinecek test hesabı yok.'); break; }
    for (const u of users) console.log(`- ${u.username} (id ${u.id}): ${n('SELECT COUNT(*) n FROM posts WHERE user_id = ?', u.id)} gönderi`);
    if (!yes) { console.log('\nKuru çalıştırma. Gerçekten silmek için: node maintenance.js clean-test --yes'); break; }
    for (const u of users) {
      for (const p of db.prepare('SELECT id FROM posts WHERE user_id = ?').all(u.id)) purgePost(p.id);
      for (const s of db.prepare('SELECT media FROM stories WHERE user_id = ?').all(u.id)) rmFile(s.media);
      rmFile(u.avatar);
      db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
      audit(db, null, 'maintenance.clean_test', 'user', u.id, { username: u.username });
    }
    console.log(`${users.length} test hesabı ve içerikleri silindi.`);
    break;
  }
  case 'purge': {
    const id = Number(args[0]);
    if (!id) { console.log('Kullanım: node maintenance.js purge <postId>'); break; }
    console.log(purgePost(id) ? `Gönderi ${id} kalıcı silindi.` : 'Gönderi bulunamadı.');
    if (id) audit(db, null, 'maintenance.purge', 'post', id);
    break;
  }
  case 'purge-deleted': {
    const rows = db.prepare('SELECT id FROM posts WHERE deleted_at IS NOT NULL AND (undo_until IS NULL OR undo_until < ?)').all(Date.now());
    console.log(`${rows.length} silinmiş gönderi bulundu.`);
    if (!yes) { console.log('Kalıcı silmek için: node maintenance.js purge-deleted --yes'); break; }
    rows.forEach((r) => purgePost(r.id));
    audit(db, null, 'maintenance.purge_deleted', 'post', null, { count: rows.length });
    console.log('Kalıcı silindi.');
    break;
  }
  case 'audit': {
    const rows = db.prepare('SELECT a.*, u.username FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT ?').all(Number(args[0]) || 30);
    for (const a of rows) console.log(new Date(a.created_at).toLocaleString('tr-TR'), (a.username || 'sistem').padEnd(14), a.action.padEnd(22), a.target_type || '', a.target_id || '', a.meta || '');
    break;
  }
  case 'reset-password': {
    const [user, pw] = args;
    if (!user || !pw || pw.length < 8) { console.log('Kullanım: node maintenance.js reset-password <kullanici> <yeniParola(8+)>'); break; }
    const u = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(user);
    if (!u) { console.log('Kullanıcı bulunamadı.'); break; }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash(pw), u.id);
    audit(db, null, 'maintenance.reset_password', 'user', u.id);
    console.log('Parola güncellendi.');
    break;
  }
  default:
    console.log('Komutlar: stats | seed-test | clean-test [--yes] | purge <id> | purge-deleted [--yes] | audit [n] | reset-password <k> <p>');
}
