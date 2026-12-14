# Periverse 1.0 — Kurulum ve APK

*Your World. Your Universe.*

Bu paket, Periverse'in yeniden yazılmış ve **uçtan uca test edilmiş** hâlidir:

| Klasör | İçerik |
|---|---|
| `server/` | API + veritabanı: Node.js + **Express + better-sqlite3**. `npm install` ile kurulur; kurulamazsa yerleşik yedek modda çalışır (Node 22.13+). |
| `web/` | Aynı sunucuya bağlı web arayüzü (Liquid Glass, gün/gece). Sunucu açıkken `http://localhost:3000`. |
| `mobile/` | **Gerçek native** Expo / React Native uygulaması (WebView değil). APK buradan üretilir. |
| `periverse-baslat.ps1` | Sunucu + Cloudflare tünelini tek tıkla başlatır, internet adresini yazar. |

> **Önemli:** Eski `C:\Users\birperiyani\social-app` projesinin üzerine **kopyalama**. Veritabanı şeması farklıdır. Bu paketi ayrı bir klasöre aç: `C:\Users\birperiyani\periverse-v1\`. Eski proje olduğu gibi kalır.

---

## 1) Sunucuyu çalıştır

**Kolay yol:** `periverse-baslat.ps1` dosyasına sağ tıkla → **PowerShell ile çalıştır**.
Betik sunucuyu ve tüneli başlatır, yerel ağ ve internet adreslerini yazar. İnternet adresi `TUNNEL_URL.txt` dosyasına da kaydedilir.

**Elle:**
```powershell
$env:PATH="C:\Users\birperiyani\tools\nodejs;$env:PATH"
cd C:\Users\birperiyani\periverse-v1\server
npm.cmd install
node index.js
```
İnternetten erişim için ayrı bir pencerede:
```powershell
C:\Users\birperiyani\tools\cloudflared.exe tunnel --url http://localhost:3000 --no-autoupdate
```

> Eski sunucu 3000 portunda çalışıyorsa önce onu kapat (Ctrl+C). İkisi aynı anda aynı portu kullanamaz.

**İlk hesap:** Tarayıcıda `http://localhost:3000` adresini aç. İlk kayıt kurucu (owner) hesabıdır ve kullanıcı adı **`periverse`** olmalıdır.

**Test hesabı (etestk / Test1234!):**
```powershell
cd C:\Users\birperiyani\periverse-v1\server
node maintenance.js seed-test
```

---

## 2) Gerçek native APK

### En kolay — GitHub'dan indir
Repo: `github.com/birperiyanii/periverse` → **Releases** → en son `Periverse-native.apk`.
APK'yı GitHub Actions otomatik derler (`mobile/` her değiştiğinde veya Actions → *Android APK* → *Run workflow*). Bilgisayarında hiçbir şey kurman gerekmez.

### Başkalarına dağıtmak (link/QR)
APK'yı `server\downloads\Periverse.apk` olarak koy (veya Masaüstüne `Periverse-native.apk` olarak kaydet; başlatma betiği kopyalar). Sonra `<sunucu adresi>/indir` sayfası indirme butonu ve QR kodu gösterir.

### Yol A — Bulutta derleme (önerilen; disk ve RAM sorunu yok)
APK Expo'nun sunucularında derlenir. Bilgisayara yalnızca küçük bir proje kurulur (~400 MB). Çıkan dosya gerçek native APK'dır.

```powershell
$env:PATH="C:\Users\birperiyani\tools\nodejs;$env:PATH"
cd C:\Users\birperiyani\periverse-v1\mobile
npm.cmd install
npm.cmd run setup              # expo install ile SDK uyumlu paketleri kurar
npx.cmd eas-cli login          # birperiyani hesabı (parolayı sen gir)
npx.cmd eas-cli build:configure -p android   # ilk sefer; projectId ekler
npx.cmd eas-cli build -p android --profile preview
```
Derleme bitince (ücretsiz planda kuyruk olabilir) terminalde bir **indirme linki ve QR** görünür. APK'yı indirip `C:\Users\birperiyani\Desktop\Periverse-native.apk` olarak kaydet. Telefona kurarken "bilinmeyen kaynaklara izin ver" gerekebilir.

### Yol B — Yerelde Gradle (en az ~10 GB boş disk gerekir)
```powershell
cd C:\Users\birperiyani\periverse-v1\mobile
npm.cmd install; npm.cmd run setup
npx.cmd expo prebuild -p android
$env:JAVA_HOME='C:\Users\birperiyani\tools\jdk\jdk-17.0.21.1+2'
$env:ANDROID_HOME='C:\Users\birperiyani\tools\android-sdk'; $env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:PATH="$env:JAVA_HOME\bin;C:\Users\birperiyani\tools\nodejs;$env:PATH"
cd android; .\gradlew.bat assembleRelease --no-daemon
copy app\build\outputs\apk\release\app-release.apk C:\Users\birperiyani\Desktop\Periverse-native.apk
```
Yer açmak için en büyük adaylar `%USERPROFILE%\.gradle\caches` ve `%TEMP%` klasörleridir. Önce boyutlarına bak, sonra sen karar ver.

### Uygulamayı sunucuya bağlamak
Giriş ekranının altındaki **"Sunucu adresini değiştir"** bağlantısını ya da **Ayarlar → Sunucu adresi** bölümünü kullan:
- Aynı Wi-Fi: `http://192.168.1.136:3000`
- İnternet: `TUNNEL_URL.txt` içindeki `https://…trycloudflare.com` adresi (her tünel açılışında değişir)

Varsayılan adres `mobile/src/config.js` dosyasında tanımlıdır.

### APK olmadan hızlı deneme
`npx.cmd expo start --lan` → telefonda Expo Go ile QR'ı okut.

---

## 3) Bakım
```powershell
node maintenance.js stats
node maintenance.js audit 30
node maintenance.js clean-test             # kuru çalıştırma: neyin silineceğini gösterir
node maintenance.js clean-test --yes       # yayın öncesi: etestk ve test içeriklerini kalıcı siler
node maintenance.js purge-deleted --yes    # geri alma süresi dolmuş silinmiş gönderileri temizler
node maintenance.js reset-password <kullanıcı> <yeniParola>
node test-e2e.js                           # 35 adımlı API testi (geçici veritabanında çalışır)
```
Kurucu hesap (owner) bütün bu komutlarda korunur.

---

## 4) Özellik bayrakları (Ayarlar → Kurucu → Yapılandırma paneli)
Sıra: `owner_only → public → off`. Varsayılanlar:

| Bayrak | Değer | Faz |
|---|---|---|
| module_vertical_video | public | — |
| module_text_stream | owner_only | 4 |
| module_horizontal_video | owner_only | 5 |
| module_messages | owner_only | 2 |
| feature_badges | owner_only | — |
| feature_verification | owner_only | 8 |
| feature_premium | owner_only | 7 |
| feature_username_change | owner_only | 6 |

Eşikler sunucuda zorunludur. Metin akışı en az 15–20 metin gönderisi, video modülleri en az 8–12 video olmadan `public` yapılamaz. Geri alma süresi 5–10 sn arasıdır (varsayılan 8).
