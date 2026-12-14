# Periverse — Geliştirme Planı

Kural: Bitmemiş özellik arayüzde **"Yakında (Faz X)"** olarak görünür; sahte buton yoktur. Açma kararı kurucudadır (Ayarlar → Kurucu → Yapılandırma paneli). Sıra: `owner_only → public → off`.

| Faz | Özellik | Bayrak | Durum |
|---|---|---|---|
| 1 | Kayıt/giriş, fotoğraf, akış, beğeni, yorum, profil, takip, hikâyeler, keşfet, kaydet, yeniden paylaşım, bildirimler | — | ✅ Herkese açık |
| 2 | Direkt mesajlar + notlar (Birincil / İstekler / Okunmamış) | `module_messages` | ✅ Kodda hazır · owner_only |
| 3 | Dikey video / Seyret (Senin için + Arkadaşlar, izlenme sayısı) | `module_vertical_video` | ✅ public |
| 4 | Metin akışı | `module_text_stream` | ✅ Hazır · 15–20 metin eşiği |
| 5 | Yatay video | `module_horizontal_video` | ✅ Hazır · 8–12 video eşiği |
| 6 | Kullanıcı adı değiştirme (14 gün kuralı, "periverse" sabit) | `feature_username_change` | ✅ Hazır · owner_only |
| 7 | Premium **ödeme** altyapısı (ayrıcalıklar zaten çalışıyor) | `feature_premium` | ⏳ Ödeme: Yakında |
| 8 | Doğrulama başvurusu → kurucu onayı → rozet | `feature_verification` | ✅ Hazır · owner_only |
| — | Rozet gösterimi (4 rozet, en fazla 2 + kırmızı +N) | `feature_badges` | ✅ Hazır · owner_only |

## Sıradaki işler
1. **Yayın altyapısı:** VPS + alan adı (tünel adresi her açılışta değişiyor). Ardından `mobile/src/config.js` içindeki varsayılan sunucu güncellenir.
2. **Bildirim gönderimi (push):** Expo Notifications ile; uygulama içi bildirim listesi zaten var.
3. **Güvenlik:** Şikâyet/engelleme, hız sınırlarının genişletilmesi, yedekleme betiği.
4. **Öne çıkan hikâyeler** ve **etiketlenenler** sekmesi (referans profilde var; henüz arayüze konmadı, sahte buton olmasın diye gizli).
5. **Mağazalar:** Play Store ($25), App Store ($99) — APK + link/QR dağıtımı şu an çalışıyor.
6. **Yayın öncesi temizlik:** `node maintenance.js clean-test --yes` (etestk + test içerikleri). Yalnızca kurucu onayıyla.
