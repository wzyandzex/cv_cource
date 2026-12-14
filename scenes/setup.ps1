$ErrorActionPreference='Stop'
$name='blender-4.5.17-windows-x64'
$zip='.tools/archive/nju.zip'
$list='.tools/checks/blender-4.5.17.sha256'
New-Item -ItemType Directory -Force .tools/archive,.tools/checks | Out-Null
if (!(Test-Path $list)) { curl.exe -fsSL --retry 4 https://download.blender.org/release/Blender4.5/blender-4.5.17.sha256 -o $list }
if (!(Test-Path $zip)) { curl.exe -fsSL --retry 3 "https://mirrors.nju.edu.cn/blender/release/Blender4.5/$name.zip" -o $zip }
$sha=((Get-Content $list | Where-Object { $_.EndsWith("  $name.zip") }) -split ' ')[0]
if ($sha -ne '282b9bfc14065d6341c0d70d83992f80bde09d99e0099bff260c94bbec93803d') {throw 'Unexpected manifest'}
if ((Get-FileHash $zip).Hash -ne $sha) {throw 'Checksum mismatch'}
Write-Output "Verified $sha"
New-Item -ItemType Directory .tools/portable | Out-Null
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path $zip).Path,(Resolve-Path .tools/portable).Path)
& ".tools/portable/$name/blender.exe" --version

