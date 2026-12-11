<#
.SYNOPSIS
  Meja bersih harian: karyawan yang sedang menganggur dibuka ulang dengan percakapan baru,
  supaya konteksnya tidak menumpuk berhari-hari (boros kuota, kerja kurang fokus).

.DESCRIPTION
  Yang hilang hanya obrolan lama. Yang tetap: ingatan di Drive (02 Karyawan\<Nama>\memori),
  dokumen episode, dan Task Control; tugas terbuka dibacakan lagi oleh hook SessionStart
  (tools/jobdesk.mjs). Karyawan yang sedang bekerja atau tidak jalan tidak disentuh.
  Dijalankan Task Scheduler tiap hari jam 04.00 (pasang sekali dengan -Pasang).

.EXAMPLE
  .\tools\meja-bersih.ps1            # bersihkan meja karyawan yang menganggur sekarang
  .\tools\meja-bersih.ps1 -Pasang    # daftarkan jadwal harian 04.00 di Task Scheduler
#>
param([switch]$Pasang, [string]$Jam = '04:00')

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'kantor-umum.ps1')

if ($Pasang) {
  $aksi = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
  $pemicu = New-ScheduledTaskTrigger -Daily -At $Jam
  # Hanya saat Pak Ricko login: kantor hidup di Windows Terminal miliknya. Terlewat (PC tidur) = lewati saja.
  $atur = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries
  Register-ScheduledTask -TaskName 'Kantor Ricko - Meja Bersih' -Action $aksi -Trigger $pemicu -Settings $atur `
    -Description 'Buka ulang karyawan yang menganggur dengan percakapan baru (tools\meja-bersih.ps1).' -Force | Out-Null
  Write-Output "Terpasang: tiap hari jam $Jam"
  exit 0
}

$siap = @()
foreach ($k in Get-Karyawan) {
  $proses = @(Get-ProsesKaryawan $k.id)
  if ($proses.Count -eq 0) { continue }
  $sibuk = $false
  foreach ($p in $proses) { if (-not (Test-SesiMenganggur $p.ProcessId)) { $sibuk = $true } }
  if ($sibuk) { Write-Output "$($k.id): sibuk, dilewati" } else { $siap += $k.id }
}
if ($siap.Count -eq 0) { Write-Output 'Tidak ada meja yang perlu dibersihkan.'; exit 0 }
Write-Output ("Meja bersih: " + ($siap -join ', '))
& (Join-Path $KantorRoot 'mulai-kantor.ps1') -Hanya $siap -Baru -TanpaBrowser
