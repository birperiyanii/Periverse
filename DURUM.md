# Periverse — DURUM (v1.1, 14 Aralık 2026)

## v1.1 — referans düzen + spesifikasyona tam uyum
- Instagram 2026 düzeni uyarlandı (Periverse renkleri korunarak): alt çubuk Ana sayfa · Seyret · Mesajlar · Ara · Profil; "+ · Senin için ⌄ · ♡" başlığı; kenardan kenara gönderiler; beğeni/yorum/yeniden paylaşım/paylaş/kaydet; "X ve diğer kişiler beğendi".
- Yeni gerçek özellikler: **kaydet**, **yeniden paylaşım**, **izlenme sayısı**, **bildirimler**, profil **zamir + bağlantı**, profilde not balonu, Seyret **Senin için / Arkadaşlar** + Takip et + ilerleme çubuğu, DM **Birincil / İstekler / Okunmamış** + arama + Gönderildi/Görüldü.
- Backend artık **Express + better-sqlite3** (paketler yoksa otomatik yedek mod). GitHub Actions her iki modu test ediyor.
- Dağıtım: **/indir** sayfası — APK bağlantısı + QR kod.
- WebView yedeği: `mobile/src/WebViewShell.js`. Belgeler: GELISTIRME-PLANI.md, DEVIR_OPENCODE.md.


## Bu sürümde yapılanlar
- **Sunucu yeniden yazıldı:** Ek paket yok. `node:http`, `node:sqlite` (WAL), scrypt ve JWT (30 gün). `npm install` gerekmediği için disk dostu.
  - Kayıt/giriş. İlk kayıt = owner (id 1, `periverse`, Resmî Ekip rozeti). "periverse" adı rezerve.
  - Gönderi: fotoğraf, dikey/yatay video (kapak, 64 MB; premium 128 MB), metin. Düzenleme, beğeni, yorum, takip.
  - Soft-delete: sunucu `undoUntil` döndürür, geri alma 5–10 sn (varsayılan 8). Kurucu moderasyon silmesi yapabilir.
  - 8 feature flag + 3 parametre. Gating ve eşikler sunucuda zorunlu.
  - Tam 4 rozet; Premium rozet değil, entitlement. Doğrulama başvurusu ve onay akışı.
  - Hikâyeler (24 sa), notlar ve DM (module_messages), audit_log, istatistik.
  - Video için HTTP Range desteği.
- **Web:** Tüm ekranlar (akış + hikâyeler + çipler, Keşfet 3x3, Seyret tam ekran, DM + notlar, Profil, Profil düzenle, Ayarlar, kurucu paneli). Sil → Geri Al sayacı. Gün/gece/otomatik tema. PWA manifest ve ikonlar.
- **Native (Expo/RN):** Web ile birebir ekranlar. expo-video, image-picker (galeri + kamera), video kapağı, BlurView sekme çubuğu, Android geri tuşu, sunucu adresi uygulama içinden değişir. `eas.json` içinde APK profili, ikon/splash ve uygulama adı hazır.
- **Testler:** `server/test-e2e.js` 35/35 geçti. Web arayüzü Chrome'da konsol hatası olmadan çalıştı. Native kod esbuild ile paketlendi; importlar ve exportlar eşleşiyor.

## Bilinen sınırlar
- Native APK GitHub Actions'ta derleniyor → Releases.
- Native uygulama bir cihazda henüz çalıştırılmadı. İlk kurulumda `npm run setup` ile SDK uyumlu sürümler kurulmalı.
- Tünel adresi geçici; kalıcı çözüm VPS + domain.
- Eski `social-app` veritabanı taşınmadı (şema farklı). Yeni kurulumda hesaplar yeniden açılır.
