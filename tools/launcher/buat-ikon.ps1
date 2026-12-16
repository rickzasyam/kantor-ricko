<#
.SYNOPSIS
  Membuat file unlayer.ico multi-resolusi (16, 32, 48, 64, 256 px) dari logo final Unlayer
  untuk dipakai oleh KantorRicko.exe (ikon desktop, taskbar, dan system tray).
#>
param(
  [string]$Sumber = 'G:\My Drive\Kantor Ricko\03 Unlayer\Brand\Logo Final\unlayer-profil-1024.png',
  [Parameter(Mandatory = $true)][string]$Keluar
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function New-RoundedBitmap([System.Drawing.Image]$Src, [int]$Size) {
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  try {
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $r = [Math]::Max(2, [int][Math]::Round($Size * 0.22))
    $d = $r * 2
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc(0, 0, $d, $d, 180, 90)
    $path.AddArc($Size - $d, 0, $d, $d, 270, 90)
    $path.AddArc($Size - $d, $Size - $d, $d, $d, 0, 90)
    $path.AddArc(0, $Size - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    $g.SetClip($path)
    if ($Src) {
      $g.DrawImage($Src, 0, 0, $Size, $Size)
    } else {
      # Cadangan geometris kalau Drive sedang tidak terhubung
      $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 25, 22, 19))
      $g.FillRectangle($bg, 0, 0, $Size, $Size)
      $bg.Dispose()
      $terracotta = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 232, 118, 66))
      $cream = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 241, 236, 229))
      $u = $Size / 32.0
      $p1 = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(16 * $u, 6 * $u)),
        (New-Object System.Drawing.PointF(26 * $u, 11 * $u)),
        (New-Object System.Drawing.PointF(16 * $u, 16 * $u)),
        (New-Object System.Drawing.PointF(6 * $u, 11 * $u))
      )
      $p2 = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(16 * $u, 14 * $u)),
        (New-Object System.Drawing.PointF(26 * $u, 19 * $u)),
        (New-Object System.Drawing.PointF(16 * $u, 24 * $u)),
        (New-Object System.Drawing.PointF(6 * $u, 19 * $u))
      )
      $g.FillPolygon($terracotta, $p2)
      $g.FillPolygon($cream, $p1)
      $terracotta.Dispose()
      $cream.Dispose()
    }
    $path.Dispose()
  } finally {
    $g.Dispose()
  }
  return $bmp
}

$dir = Split-Path -Parent $Keluar
if ($dir) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }

$srcImg = $null
if ($Sumber -and (Test-Path -LiteralPath $Sumber)) {
  $srcImg = [System.Drawing.Image]::FromFile($Sumber)
}

try {
  $sizes = @(16, 32, 48, 64, 256)
  $pngList = New-Object System.Collections.ArrayList
  foreach ($sz in $sizes) {
    $bmp = New-RoundedBitmap $srcImg $sz
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    [void]$pngList.Add($ms.ToArray())
    $ms.Dispose()
    $bmp.Dispose()
  }

  # Tulis container ICO berisi PNG untuk setiap ukuran (didukung Windows Vista - Windows 11).
  $fs = [System.IO.File]::Create($Keluar)
  $bw = New-Object System.IO.BinaryWriter($fs)
  try {
    $bw.Write([UInt16]0)                   # reserved
    $bw.Write([UInt16]1)                   # type: icon
    $bw.Write([UInt16]$sizes.Count)        # image count

    $offset = 6 + (16 * $sizes.Count)
    for ($i = 0; $i -lt $sizes.Count; $i++) {
      $sz = $sizes[$i]
      $data = [byte[]]$pngList[$i]
      $dim = if ($sz -ge 256) { [byte]0 } else { [byte]$sz }
      $bw.Write($dim)                      # width
      $bw.Write($dim)                      # height
      $bw.Write([byte]0)                   # color palette
      $bw.Write([byte]0)                   # reserved
      $bw.Write([UInt16]1)                 # color planes
      $bw.Write([UInt16]32)                # bits per pixel
      $bw.Write([UInt32]$data.Length)      # image size
      $bw.Write([UInt32]$offset)           # image offset
      $offset += $data.Length
    }
    for ($i = 0; $i -lt $sizes.Count; $i++) {
      $bw.Write([byte[]]$pngList[$i])
    }
  } finally {
    $bw.Dispose()
    $fs.Dispose()
  }
} finally {
  if ($srcImg) { $srcImg.Dispose() }
}

Write-Host "Ikon Unlayer tersimpan: $Keluar"
