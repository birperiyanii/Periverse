# PERIVERSE — DEVİR (v1.1, 14 Aralık 2026)

Sen Periverse projesinde çalışan yazılım geliştirme asistanısın. Önce mevcut dosyaları incele, çalışanı bozma, gereksiz silme yapma. Hedef: kullanıma hazır, baştan sona bitmiş uygulama. Çıktı **kurulabilir gerçek native Android APK** + çalışan backend + aynı ürünü açan web. Bu iş "web sayfasından APK üretme" değildir.

## Ürün
- Instagram/TikTok tarzı çok kullanıcılı sosyal medya. Türkçe. Marka: **Periverse** — "Your World. Your Universe."
- Tasarım: Liquid Glass, gün/gece + manuel tema. Instagram'dan **yalnızca düzen/özellik** alınır (referans: 2026 Instagram ekranları — ana akış, Seyret, DM, Keşfet, Profil); **renkler asla değişmez**.
- Accent `#FF6A1A` YALNIZCA: ana buton, beğenilen kalp, logo, aktif sekme.
- Rozetler TAM 4: Kimlik `#55B9FF`, Tanınmış Kişi `#FF9200`, AI Creator `#B879FF`, Resmî Ekip `#45D483`. En fazla 2 gösterilir, fazlası kırmızı `#FF3B30` "+N"; BadgeSheet. Premium rozet DEĞİL, entitlement.
- Dürüst UI: bitmemiş = "Yakında (Faz X)". Yetki/bayrak/sahiplik kontrolleri sunucuda.

## Mimari
- `server/` — Node.js + **Express + better-sqlite3** (kurulamazsa otomatik yedek: node:http + node:sqlite). JWT 30 gün, scrypt. DB `server/data.db` (WAL), şema açılışta otomatik (`db.js`). Bakım: `maintenance.js` (stats | seed-test | clean-test [--yes] | purge <id> | purge-deleted | audit [n] | reset-password), kurucu korunur.
- `web/` — vanilla HTML/CSS/JS. `/indir` = APK indirme + QR (bağımlılıksız `qr.js`).
- `mobile/` — Expo SDK 58 / React Native 0.88, gerçek native ekranlar. Yedek: `src/WebViewShell.js` (varsayılan kapalı).
- GitHub: `birperiyanii/Periverse` (özel). Actions:
  - **Android APK** (`mobile/**` değişince): prebuild → Gradle release → **Releases**'a `Periverse-native.apk`.
  - **Sunucu testleri** (`server/**`, `web/**`): Express + better-sqlite3 ve yedek modda 40+ adımlı e2e.

## Kurallar
- Bayrak varsayılanları: module_vertical_video=public; module_text_stream, module_horizontal_video, module_messages, feature_badges, feature_verification, feature_premium, feature_username_change = owner_only.
- Eşikler: metin 15–20, video 8–12 (public'e geçiş sunucuda zorunlu). Geri alma 5–10 sn (varsayılan 8), `undoUntil` sunucudan.
- İlk kayıt = owner (id 1, kullanıcı adı `periverse`); "periverse" adı rezerve.
- Test hesabı: etestk / Test1234! (`node maintenance.js seed-test`). Yayından önce silinecek — **kullanıcı istemeden silme**.
- Dağıtım: APK + bağlantı/QR (`/indir`). Play $25 / Apple $99 ileride.

## Çalıştırma (Windows)
- `periverse-baslat.ps1` → paketleri kurar (ilk sefer), sunucu + Cloudflare tüneli, adresi `TUNNEL_URL.txt`'ye yazar, Masaüstündeki `Periverse-native.apk`'yı `/indir` için kopyalar.
- Elle: `cd server; npm install; node index.js` → http://localhost:3000
- Test: `cd server; node test-e2e.js`

## Durum ve sıradaki işler
Bkz. `DURUM.md`, `YAPILACAKLAR.md`, `GELISTIRME-PLANI.md`.

## Yeni sohbete ilk talimat
"DURUM.md, YAPILACAKLAR.md ve DEVIR_OPENCODE.md dosyalarını oku. Proje Periverse. GitHub Actions'taki son APK ve sunucu test durumunu kontrol et; değişiklik sonrası ekran görüntüsü gönder. Mevcut çalışan ayarları bozma; etestk'yi kullanıcı istemeden silme."
