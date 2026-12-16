<#
.SYNOPSIS
  Mengompilasi dan memasang aplikasi launcher ringan KantorRicko.exe (berlogo Unlayer),
  lalu merapikan shortcut Desktop menjadi 1 ikon saja.

.DESCRIPTION
  - Membuat unlayer.ico multi-resolusi dari logo final Unlayer di Google Drive.
  - Mengompilasi tools\launcher\KantorRicko.cs memakai csc.exe bawaan Windows (.NET 4.x)
    menjadi %LOCALAPPDATA%\KantorRicko\KantorRicko.exe (~35 KB, tanpa dependensi luar).
  - Memasang 1 shortcut "Kantor Ricko" di Desktop + autostart di Startup Windows (--tray).
  - Dengan -RapikanDesktop (bawaan: aktif), menghapus 5 shortcut PowerShell lama di Desktop.

.EXAMPLE
  .\tools\pasang-launcher.ps1
  .\tools\pasang-launcher.ps1 -SimpanShortcutLama
#>
param(
  [switch]$SimpanShortcutLama,
  [switch]$JanganJalankan
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$outDir = Join-Path $env:LOCALAPPDATA 'KantorRicko'
$exe = Join-Path $outDir 'KantorRicko.exe'
$ico = Join-Path $outDir 'unlayer.ico'
$src = Join-Path $root 'tools\launcher\KantorRicko.cs'
$buatIkon = Join-Path $root 'tools\launcher\buat-ikon.ps1'

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# Hentikan launcher lama kalau sedang menyala supaya file .exe bisa ditimpa
Get-Process -Name 'KantorRicko' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300

Write-Host '1. Membuat ikon Unlayer (.ico)...' -ForegroundColor Cyan
& $buatIkon -Keluar $ico

Write-Host '2. Mengompilasi KantorRicko.exe...' -ForegroundColor Cyan
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { $csc = 'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path $csc)) { throw 'Kompilator csc.exe (.NET Framework 4) tidak ditemukan.' }

& $csc /nologo /codepage:65001 /target:winexe /optimize+ /win32icon:"$ico" /out:"$exe" `
  /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll `
  "$src"
if ($LASTEXITCODE -ne 0) { throw 'Kompilasi KantorRicko.exe gagal.' }

# Simpan lokasi repo supaya launcher tahu di mana mulai-kantor.ps1 berada
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $outDir 'repo-root.txt'), $root, $utf8NoBom)

Write-Host '3. Memasang shortcut Kantor Ricko di Desktop...' -ForegroundColor Cyan
$desktop = [Environment]::GetFolderPath('Desktop')
$startup = [Environment]::GetFolderPath('Startup')
$shell = New-Object -ComObject WScript.Shell

$lnkDesktop = $shell.CreateShortcut((Join-Path $desktop 'Kantor Ricko.lnk'))
$lnkDesktop.TargetPath = $exe
$lnkDesktop.WorkingDirectory = $outDir
$lnkDesktop.IconLocation = "$ico,0"
$lnkDesktop.Description = 'Kantor Ricko - Unlayer Studio Launcher'
$lnkDesktop.Save()

$lnkTray = $shell.CreateShortcut((Join-Path $startup 'Kantor Ricko Launcher.lnk'))
$lnkTray.TargetPath = $exe
$lnkTray.Arguments = '--tray'
$lnkTray.WorkingDirectory = $outDir
$lnkTray.IconLocation = "$ico,0"
$lnkTray.Description = 'Ikon System Tray Kantor Ricko'
$lnkTray.Save()

if (-not $SimpanShortcutLama) {
  $lama = @(
    'Buka Kantor.lnk',
    'Buka Kantor Baru.lnk',
    'Tutup Kantor.lnk',
    'Lihat Kantor.lnk',
    'Update Kantor.lnk',
    'Pantau Karyawan.lnk'
  )
  foreach ($n in $lama) {
    $p = Join-Path $desktop $n
    if (Test-Path $p) {
      Remove-Item -LiteralPath $p -Force
      Write-Host "   Dihapus shortcut lama: $n" -ForegroundColor DarkGray
    }
  }
}

Write-Host ''
Write-Host "Selesai! Launcher terpasang di: $exe" -ForegroundColor Green
if (-not $JanganJalankan) {
  Start-Process -FilePath $exe
}
