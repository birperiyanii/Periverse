# Periverse — DURUM (v1.0, 14 Aralık 2026)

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
- Native APK bulut ortamında derlenemedi (Android SDK indirme hostu engelli). APK için KURULUM.md → Yol A (EAS bulut) veya Yol B (yerel Gradle).
- Native uygulama bir cihazda henüz çalıştırılmadı. İlk kurulumda `npm run setup` ile SDK uyumlu sürümler kurulmalı.
- Tünel adresi geçici; kalıcı çözüm VPS + domain.
- Eski `social-app` veritabanı taşınmadı (şema farklı). Yeni kurulumda hesaplar yeniden açılır.
