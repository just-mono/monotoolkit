Add-Type -AssemblyName System.Drawing

$assetsDir = Join-Path (Split-Path -Parent $PSScriptRoot) "assets"
$src = [System.Drawing.Image]::FromFile((Join-Path $assetsDir "mono-logo-round.png"))

$sizes = @(16, 32, 48, 128, 256)
foreach ($s in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap $s, $s
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $destRect = New-Object System.Drawing.Rectangle 0, 0, $s, $s
    $g.DrawImage($src, $destRect)

    $outName = if ($s -eq 256) { "icon.png" } else { "icon_$s.png" }
    $bmp.Save((Join-Path $assetsDir $outName), [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Output "Generated $outName ($s x $s)"
}

$src.Dispose()
Write-Output "All icon sizes generated successfully!"
