<#
.SYNOPSIS
  Memasang (atau menghapus) autostart Windows dan shortcut Desktop Kantor Ricko.

.DESCRIPTION
  Memasang:
  - Startup Windows : "Kantor Ricko"          -> kantor terbuka otomatis saat login
  - Startup Windows : "Kantor Ricko Launcher" -> ikon System Tray Unlayer saat login
  - Desktop         : "Kantor Ricko"          -> aplikasi launcher KantorRicko.exe (berlogo Unlayer)

  Lima shortcut PowerShell lama di Desktop (Buka Kantor, Buka Kantor Baru, Tutup Kantor,
  Lihat Kantor, Update Kantor) otomatis dibersihkan karena semuanya sudah ada di dalam launcher.

.EXAMPLE
  .\tools\pasang-shortcut.ps1          # pasang semua
  .\tools\pasang-shortcut.ps1 -Hapus   # hapus semua shortcut & autostart
#>
param([switch]$Hapus)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$startup = [Environment]::GetFolderPath('Startup')
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$mulai = Join-Path $root 'mulai-kantor.ps1'

$lamaDesktop = @(
  'Buka Kantor.lnk',
  'Buka Kantor Baru.lnk',
  'Tutup Kantor.lnk',
  'Lihat Kantor.lnk',
  'Update Kantor.lnk',
  'Pantau Karyawan.lnk'
)

if ($Hapus) {
  $semua = @(
    (Join-Path $startup 'Kantor Ricko.lnk'),
    (Join-Path $startup 'Kantor Ricko Launcher.lnk'),
    (Join-Path $desktop 'Kantor Ricko.lnk')
  ) + ($lamaDesktop | ForEach-Object { Join-Path $desktop $_ })
  foreach ($p in $semua) {
    if (Test-Path $p) { Remove-Item -LiteralPath $p -Force; Write-Host "Dihapus: $p" }
  }
  return
}

# Pasang autostart kantor saat login Windows
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path $startup 'Kantor Ricko.lnk'))
$lnk.TargetPath = $ps
$lnk.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$mulai`" -TanpaBrowser"
$lnk.WorkingDirectory = $root
$lnk.WindowStyle = 7
$lnk.Description = 'Buka Kantor Ricko otomatis saat login'
$lnk.Save()
Write-Host "Dipasang: $(Join-Path $startup 'Kantor Ricko.lnk')"

# Pasang launcher .exe + bersihkan 5 shortcut PowerShell lama di Desktop
& (Join-Path $PSScriptRoot 'pasang-launcher.ps1') -JanganJalankan
