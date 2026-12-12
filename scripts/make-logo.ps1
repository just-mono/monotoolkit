Add-Type -AssemblyName System.Drawing

$assetsDir = Join-Path (Split-Path -Parent $PSScriptRoot) "assets"
$srcPath = Join-Path $assetsDir "mono-logo.png"
$destPath = Join-Path $assetsDir "mono-logo-256.png"
$destRoundPath = Join-Path $assetsDir "mono-logo-round.png"

$src = [System.Drawing.Image]::FromFile($srcPath)

# The shield lock is centered in the upper-mid portion of the 765x1024 image
# Let's inspect where the character is centered:
# Character is roughly from Y=200 to Y=750, X=100 to X=665. Center ~ (382, 475)
$cropSize = 650
$cropX = [Math]::Max(0, [int](($src.Width - $cropSize) / 2))
$cropY = 180

$bmp = New-Object System.Drawing.Bitmap 256, 256
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

$srcRect = New-Object System.Drawing.Rectangle $cropX, $cropY, $cropSize, $cropSize
$destRect = New-Object System.Drawing.Rectangle 0, 0, 256, 256

$g.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

$bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)

# Also create a circular squircle version with dark Discord background
$roundBmp = New-Object System.Drawing.Bitmap 256, 256
$rg = [System.Drawing.Graphics]::FromImage($roundBmp)
$rg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$rg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$rg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# Rounded path
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 50
$d = $r * 2
$rect = New-Object System.Drawing.Rectangle 4, 4, 248, 248
$path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
$path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
$path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
$path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
$path.CloseFigure()

$rg.SetClip($path)
$rg.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$rg.ResetClip()

# Border
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 99, 102, 241)), 4
$rg.DrawPath($pen, $path)
$pen.Dispose()

$roundBmp.Save($destRoundPath, [System.Drawing.Imaging.ImageFormat]::Png)

$rg.Dispose()
$roundBmp.Dispose()
$g.Dispose()
$bmp.Dispose()
$src.Dispose()

Write-Output "Done generating optimized logo assets!"
