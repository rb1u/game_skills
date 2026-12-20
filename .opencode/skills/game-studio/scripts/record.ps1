param([Parameter(Mandatory)][string]$Title,[Parameter(Mandatory)][string]$Output,[ValidateRange(1,600)][int]$Seconds=10)
$ErrorActionPreference='Stop'
if ([string]::IsNullOrWhiteSpace($Title)) { throw 'Provide the exact game window title.' }
if ($Output -notmatch '\.(png|mp4)$') { throw 'Output must be .png or .mp4' }
$ffmpeg=(Get-Command ffmpeg.exe -CommandType Application -ErrorAction Stop).Source
$opts=@('-nostdin','-n','-loglevel','error','-f','gdigrab','-framerate','30','-i',"title=$Title")
if ($Output -match '\.png$') { $opts+=@('-frames:v','1') }
else { $opts+=@('-t',"$Seconds",'-an','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p') }
& $ffmpeg @opts $Output
if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed: $LASTEXITCODE" }
