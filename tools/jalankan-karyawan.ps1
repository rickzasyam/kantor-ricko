<#
.SYNOPSIS
  Menjalankan satu karyawan: sesi Claude Code + bot Discord-nya.

.DESCRIPTION
  Biasanya dipanggil oleh mulai-kantor.ps1, tapi bisa juga dijalankan langsung.
  Secara default karyawan MELANJUTKAN percakapan terakhirnya (--continue), jadi
  tidak lupa apa yang sedang dikerjakan. Ingatan jangka panjang (auto memory di
  Google Drive) tetap ada walaupun memakai -Baru.

.EXAMPLE
  .\tools\jalankan-karyawan.ps1 -Id kokom
  .\tools\jalankan-karyawan.ps1 -Id kokom -Baru   # mulai percakapan baru
#>
param(
  [Parameter(Mandatory = $true)][string]$Id,
  [switch]$Baru,
  [switch]$LogDebug   # tulis log debug Claude Code ke ~/.claude/debug/ untuk mencari masalah
)

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
. (Join-Path $PSScriptRoot 'kantor-umum.ps1')
# "| ForEach-Object { $_ }": PowerShell 5.1 mengembalikan array JSON sebagai satu objek; ini memecahnya per karyawan.
$k = Get-Content (Join-Path $root 'tools\karyawan.json') -Raw | ConvertFrom-Json | ForEach-Object { $_ } | Where-Object { $_.id -eq $Id }
if (-not $k) { throw "Karyawan '$Id' tidak ditemukan di tools\karyawan.json" }

$dir = Join-Path $root "karyawan\$Id"
$state = Join-Path $env:USERPROFILE ".claude\channels\kantor-ricko\$Id"
if (-not (Test-Path (Join-Path $state '.env'))) {
  Write-Warning "Bot Discord $($k.nama) belum disetup. Jalankan .\tools\setup-discord.ps1 dulu."
}

$mesinModel = Get-MesinDanModel $k

# Codex dan Antigravity memakai jembatan kantor yang sama.
if ($mesinModel.mesin -in @('agy','codex')) {
  $label = if ($mesinModel.mesin -eq 'codex') { 'Codex' } else { 'Antigravity' }
  if ($label -eq 'Codex') {
    # Windows Terminal bisa mewarisi PATH lama setelah Codex dipasang.
    $bin = Join-Path $env:LOCALAPPDATA 'Programs\OpenAI\Codex\bin\codex.exe'
    if (-not (Test-Path -LiteralPath $bin -PathType Leaf)) {
      $bin = (Get-Command codex.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    }
    $env:KANTOR_CODEX_BIN = $bin
  }
  $Host.UI.RawUI.WindowTitle = "$($k.nama) - $($k.role) [$label]"
  Set-Location $dir
  $agyArgs = @((Join-Path $root 'tools\jembatan-agy.mjs'), $Id, '--model', $mesinModel.model)
  if ($Baru) { $agyArgs += '--baru' }
  Write-Host "Menjalankan $($k.nama) ($($k.role)) lewat $label ($($mesinModel.model))..." -ForegroundColor Cyan
  & node @agyArgs
  exit 0
}

# --- Jalur Claude Code ---
# Buang variabel sesi Claude Code yang terwarisi, misalnya kalau kantor dibuka dari
# dalam sesi Claude Code lain (Windows Terminal meneruskan environment pemanggilnya).
# Tanpa ini karyawan mengira dirinya sesi "anak": tidak mendaftar untuk interkom dan
# ikut memakai koneksi sesi induk. Variabel yang Anda set sendiri di Windows tetap dipakai.
$userEnv = [Environment]::GetEnvironmentVariables('User')
$machineEnv = [Environment]::GetEnvironmentVariables('Machine')
Get-ChildItem env: | Where-Object {
  $_.Name -match '^(CLAUDE|ANTHROPIC_|MCP_|OTEL_)' -and -not $userEnv.Contains($_.Name) -and -not $machineEnv.Contains($_.Name)
} | ForEach-Object { Remove-Item -LiteralPath "env:$($_.Name)" }

$env:DISCORD_STATE_DIR = $state
# Cegah Claude Code mematikan penjaga interkom hybrid (interkom.mjs tunggu) saat RAM sempat penuh
# ketika Joko merender 3D. Tanpa ini, karyawan Claude berhenti mendengar interkom dari Antigravity.
$env:CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP = '1'
$Host.UI.RawUI.WindowTitle = "$($k.nama) - $($k.role)"
Set-Location $dir

$claudeArgs = @(
  '--name', $Id,
  '--settings', (Join-Path $dir 'kantor-settings.json'),
  '--permission-mode', 'auto',
  '--channels', 'plugin:discord@claude-plugins-official'
)

# Model pilihan dari dashboard Staff Kantor 3D mengalahkan "model" di kantor-settings.json.
if ($mesinModel.model) { $claudeArgs += @('--model', $mesinModel.model) }

# Lanjutkan percakapan terakhir kalau sudah pernah ada.
$projectKey = $dir -replace '[^A-Za-z0-9]', '-'
$transcripts = Join-Path $env:USERPROFILE ".claude\projects\$projectKey"
$hasHistory = (Test-Path $transcripts) -and (Get-ChildItem $transcripts -Filter '*.jsonl' -ErrorAction SilentlyContinue)
if (-not $Baru -and $hasHistory) { $claudeArgs = @('--continue') + $claudeArgs }
if ($LogDebug) { $claudeArgs = @('--debug') + $claudeArgs }

# Pesan pertama otomatis (kolom perintahAwal di karyawan.json), mis. Pak Asep menyalakan
# penjaga Task Control. Tanpa pesan ini sesi diam sampai ada perintah dari Discord.
# Teksnya tanpa tanda kutip ganda: PowerShell 5.1 salah meneruskannya ke program lain.
# Harus di DEPAN: --channels menerima banyak nilai, jadi teks di belakangnya ikut dianggap
# channel dan Claude langsung keluar ("--channels entries must be tagged").
if ($k.perintahAwal) { $claudeArgs = @(($k.perintahAwal -replace '"', "'")) + $claudeArgs }

Write-Host "Menjalankan $($k.nama) ($($k.role))..." -ForegroundColor Cyan
& claude @claudeArgs

# Keluar normal supaya Windows Terminal menutup tab ini (closeOnExit menutup tab
# yang keluar dengan kode 0), termasuk saat tutup-kantor.ps1 menghentikan Claude.
exit 0
