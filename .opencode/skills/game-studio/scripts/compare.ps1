param([Parameter(Mandatory)][string]$Before,[Parameter(Mandatory)][string]$After,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
try {
    $a=[Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $Before).Path)
    $b=[Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $After).Path)
    if ($a.Width -ne $b.Width -or $a.Height -ne $b.Height) { throw 'Use two images of identical dimensions.' }
    $pair=[Drawing.Bitmap]::new(($a.Width*2),$a.Height)
    $g=[Drawing.Graphics]::FromImage($pair)
    $g.DrawImageUnscaled($a,0,0)
    $g.DrawImageUnscaled($b,$a.Width,0)
    $stream=[IO.File]::Open($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output),[IO.FileMode]::CreateNew)
    $pair.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
} finally {
    foreach ($item in @($stream,$g,$pair,$a,$b)) { if ($item) { $item.Dispose() } }
}
