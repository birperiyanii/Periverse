# Periverse

**Your World. Your Universe.** — Instagram/TikTok tarzı çok kullanıcılı sosyal medya uygulaması (Türkçe).

- `server/` — API + SQLite (ek paket yok, Node 22.13+): `cd server && node index.js`
- `web/` — aynı sunucuya bağlı web arayüzü (`http://localhost:3000`)
- `mobile/` — gerçek native Expo / React Native Android uygulaması

## APK
Her `mobile/` değişikliğinde GitHub Actions APK derler → **Releases** sayfasında `Periverse-native.apk`.
Elle tetiklemek için: Actions → *Android APK* → *Run workflow*.

Kurulum ve ayrıntılar: [KURULUM.md](KURULUM.md) · Durum: [DURUM.md](DURUM.md) · Yapılacaklar: [YAPILACAKLAR.md](YAPILACAKLAR.md)
