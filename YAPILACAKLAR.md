# Periverse — YAPILACAKLAR

## Kritik (yayın öncesi)
- [ ] APK üret: `mobile/` → `npx eas-cli build -p android --profile preview` (KURULUM.md Yol A). Masaüstüne `Periverse-native.apk` olarak kaydet.
- [ ] APK'yı gerçek telefonda dene: giriş, paylaşım (foto/video), Seyret, profil, tema.
- [ ] Kalıcı adres: VPS + domain (tünel URL'si her açılışta değişiyor). Ardından `mobile/src/config.js` içindeki varsayılan adresi güncelle.
- [ ] Yayından hemen önce: `node maintenance.js clean-test --yes` (etestk ve test içerikleri). **Sadece kurucu onayıyla.**
- [ ] `PERIVERSE_DATA_DIR` klasörünün (data.db + uploads) düzenli yedeği.

## Faz planı (bayraklar kodda hazır, açma kararı kurucuda)
- [ ] Faz 2 — Mesajlar ve notlar: `module_messages` → public
- [ ] Faz 4 — Metin akışı: 15–20 metin gönderisinden sonra public
- [ ] Faz 5 — Yatay video: 8–12 yatay videodan sonra public
- [ ] Faz 6 — Kullanıcı adı değiştirme
- [ ] Faz 7 — Premium ödeme altyapısı (şu an ödeme butonu "Yakında")
- [ ] Faz 8 — Doğrulama başvurularını herkese aç
- [ ] Rozet gösterimini herkese aç (`feature_badges`)

## Sonra
- [ ] Bildirimler (beğeni/yorum/takip) ve push
- [ ] Şikâyet / engelleme
- [ ] Play Store ($25) / App Store ($99)
