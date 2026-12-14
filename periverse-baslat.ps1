# Periverse — sunucu + Cloudflare tünelini başlatır ve internet adresini gösterir.
# Kullanım: Bu dosyaya sağ tıkla > "PowerShell ile çalıştır"
#   veya:  powershell -ExecutionPolicy Bypass -File .\periverse-baslat.ps1
$ErrorActionPreference = 'Continue'
$Root  = Split-Path -Parent $MyInvocation.MyCommand.Path
$Tools = 'C:\Users\birperiyani\tools'
$Node  = Join-Path $Tools 'nodejs\node.exe'
$Cf    = Join-Path $Tools 'cloudflared.exe'
$Port  = 3000
if (-not (Test-Path $Node)) { $Node = 'node' }

function Test-Health {
  try {
    $req = [System.Net.WebRequest]::Create("http://127.0.0.1:$Port/api/health")
    $req.Proxy = $null; $req.Timeout = 3000
    $resp = $req.GetResponse()
    $body = (New-Object System.IO.StreamReader($resp.GetResponseStream())).ReadToEnd()
    $resp.Close()
    return $body
  } catch { return $null }
}

Write-Host ''
Write-Host '  Periverse — Your World. Your Universe.' -ForegroundColor DarkYellow
Write-Host ''

# 0) Bağımlılıklar (Express + better-sqlite3). Kurulamazsa sunucu yerleşik yedek modda çalışır.
$ServerDir = Join-Path $Root 'server'
if (-not (Test-Path (Join-Path $ServerDir 'node_modules\express'))) {
  $npm = Join-Path $Tools 'nodejs\npm.cmd'; if (-not (Test-Path $npm)) { $npm = 'npm.cmd' }
  Write-Host '  Sunucu paketleri kuruluyor (Express + better-sqlite3, ilk sefer)…'
  $env:PATH = "$(Join-Path $Tools 'nodejs');$env:PATH"
  Push-Location $ServerDir; & $npm install --omit=dev --no-audit --no-fund 2>&1 | Out-Null; Pop-Location
  if (Test-Path (Join-Path $ServerDir 'node_modules\express')) { Write-Host '  [OK] Paketler kuruldu.' -ForegroundColor Green }
  else { Write-Host '  [!] Paketler kurulamadı; sunucu yerleşik yedek modda çalışacak.' -ForegroundColor Yellow }
}
# APK'yı /indir sayfası için hazırla (Masaüstündeki Periverse-native.apk)
$DeskApk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Periverse-native.apk'
$SrvApk  = Join-Path $ServerDir 'downloads\Periverse.apk'
if ((Test-Path $DeskApk) -and ((-not (Test-Path $SrvApk)) -or ((Get-Item $DeskApk).LastWriteTime -gt (Get-Item $SrvApk).LastWriteTime))) {
  New-Item -ItemType Directory -Force -Path (Split-Path $SrvApk) | Out-Null
  Copy-Item $DeskApk $SrvApk -Force
  Write-Host '  [OK] APK /indir sayfasına eklendi.' -ForegroundColor Green
}

# 1) Sunucu
$h = Test-Health
if ($h -and $h -match '"name":"Periverse"') {
  Write-Host "  [OK] Sunucu zaten çalışıyor: http://localhost:$Port" -ForegroundColor Green
} elseif ($h -or (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
  Write-Host "  [!] $Port portunu başka bir program (ör. eski social-app sunucusu) kullanıyor." -ForegroundColor Yellow
  Write-Host "      Önce onu kapat (o pencerede Ctrl+C) ve bu betiği tekrar çalıştır." -ForegroundColor Yellow
  Read-Host '  Çıkmak için Enter'; exit 1
} else {
  Write-Host '  Sunucu başlatılıyor…'
  Start-Process -FilePath $Node -ArgumentList 'index.js' -WorkingDirectory (Join-Path $Root 'server') -WindowStyle Minimized
  for ($i = 0; $i -lt 20; $i++) { Start-Sleep -Milliseconds 500; if (Test-Health) { break } }
  if (Test-Health) { Write-Host "  [OK] Sunucu: http://localhost:$Port" -ForegroundColor Green }
  else { Write-Host '  [HATA] Sunucu başlamadı. server klasöründe "node index.js" çalıştırıp hatayı oku.' -ForegroundColor Red; Read-Host '  Enter'; exit 1 }
}
$lan = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1
if ($lan) { Write-Host "  [OK] Aynı Wi-Fi: http://$($lan.IPAddress):$Port" -ForegroundColor Green }

# 2) Cloudflare tüneli
if (-not (Test-Path $Cf)) { Write-Host "  [!] cloudflared bulunamadı: $Cf  (yalnızca yerel ağdan erişilebilir)" -ForegroundColor Yellow; Read-Host '  Enter'; exit 0 }
$log = Join-Path $Root 'tunnel.log'
$running = Get-Process cloudflared -ErrorAction SilentlyContinue
$url = $null
if ($running -and (Test-Path $log)) {
  $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -Last 1
  if ($m) { $url = $m.Matches[0].Value; Write-Host '  Tünel zaten açık.' }
}
if (-not $url) {
  if ($running) { $running | Stop-Process -Force }
  Remove-Item $log -ErrorAction SilentlyContinue
  Write-Host '  Tünel açılıyor (10–30 sn)…'
  Start-Process -FilePath $Cf -ArgumentList "tunnel --url http://localhost:$Port --no-autoupdate --logfile `"$log`"" -WindowStyle Minimized
  for ($i = 0; $i -lt 45 -and -not $url; $i++) {
    Start-Sleep 1
    if (Test-Path $log) { $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -Last 1; if ($m) { $url = $m.Matches[0].Value } }
  }
}
if ($url) {
  Set-Content -Path (Join-Path $Root 'TUNNEL_URL.txt') -Value $url -Encoding UTF8
  Write-Host ''
  Write-Host "  İnternet adresi: $url" -ForegroundColor Cyan
  Write-Host "  APK indirme + QR: $url/indir" -ForegroundColor Cyan
  Write-Host '  (TUNNEL_URL.txt dosyasına da yazıldı. Uygulamada Ayarlar > Sunucu adresi kısmına gir.)'
  Write-Host '  Not: Bu adres bilgisayar/tünel her yeniden açıldığında değişir.' -ForegroundColor DarkGray
} else {
  Write-Host '  [!] Tünel adresi alınamadı. tunnel.log dosyasına bak.' -ForegroundColor Yellow
}
Write-Host ''
Read-Host '  Pencereyi kapatmak için Enter (sunucu ve tünel arka planda çalışmaya devam eder)'
