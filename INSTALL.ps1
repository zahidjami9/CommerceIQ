param([string]$ProjectRoot='D:\CommerceIQ')
$ErrorActionPreference='Stop'
$source=$PSScriptRoot
$ProjectRoot=(Resolve-Path $ProjectRoot).Path
if($ProjectRoot -eq $source){throw 'Extract this package into a separate folder outside your existing project.'}
if(!(Test-Path (Join-Path $ProjectRoot 'backend\.env'))){throw 'Existing CommerceIQ backend .env is missing. This installer is for the existing database/project only.'}
foreach($port in 3000,5173,8000){if(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue){throw "Stop the CommerceIQ service on port $port before installing."}}
if(!(Test-Path (Join-Path $ProjectRoot 'backend\src\modules\auth\account-recovery.service.ts')) -or !(Test-Path (Join-Path $ProjectRoot 'frontend\src\pages\RoleOverview.tsx'))){throw 'Install the previous Final Enhancements code first. This is a targeted patch.'}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$backup=Join-Path $ProjectRoot "_premium_repair_backup_$stamp"
New-Item -ItemType Directory -Path $backup | Out-Null
$envFile=Join-Path $ProjectRoot 'backend\.env'
$db=@{}
foreach($line in Get-Content $envFile){if($line -match '^\s*(DB_HOST|DB_PORT|DB_USERNAME|DB_NAME)\s*=\s*(.*?)\s*$'){$db[$Matches[1]]=$Matches[2].Trim('"').Trim("'")}}
foreach($k in 'DB_HOST','DB_PORT','DB_USERNAME','DB_NAME'){if(!$db[$k]){throw "Missing $k in backend/.env"}}
$dump=(Get-Command pg_dump.exe -ErrorAction Stop).Source
Write-Host 'Creating PostgreSQL backup. Enter PostgreSQL password when requested.'
& $dump -h $db.DB_HOST -p $db.DB_PORT -U $db.DB_USERNAME -d $db.DB_NAME -F c -f (Join-Path $backup 'database.dump')
if($LASTEXITCODE -ne 0){throw 'Database backup failed. No project files were replaced.'}
$files=@(Get-ChildItem (Join-Path $source 'backend') -Recurse -File;Get-ChildItem (Join-Path $source 'frontend') -Recurse -File;Get-ChildItem (Join-Path $source 'scripts') -Recurse -File;Get-Item (Join-Path $source 'START.ps1');Get-Item (Join-Path $source 'CONFIGURE_EMAIL.ps1'))
$changes=@()
function Run-Native([string]$Exe,[string[]]$Arguments){& $Exe @Arguments;if($LASTEXITCODE -ne 0){throw "$Exe failed (exit $LASTEXITCODE)"}}
try{
 foreach($f in $files){$rel=$f.FullName.Substring($source.Length+1);if($rel -match '(^|[\\/])(\.env|node_modules|\.venv|__pycache__|uploads)([\\/]|$)'){continue};$dest=Join-Path $ProjectRoot $rel;$old=Join-Path $backup $rel;$exists=Test-Path $dest;if($exists){New-Item -ItemType Directory -Force -Path (Split-Path $old)|Out-Null;Copy-Item -LiteralPath $dest -Destination $old -Force};$changes+=@{Dest=$dest;Old=$old;Exists=$exists};New-Item -ItemType Directory -Force -Path (Split-Path $dest)|Out-Null;Copy-Item -LiteralPath $f.FullName -Destination $dest -Force}
 foreach($dir in 'backend','frontend'){
   Set-Location (Join-Path $ProjectRoot $dir)
   if(Test-Path package-lock.json){$lock=Join-Path $backup "$dir\package-lock.json";Copy-Item package-lock.json $lock -Force;$changes+=@{Dest=(Join-Path (Get-Location).Path 'package-lock.json');Old=$lock;Exists=$true}}else{$changes+=@{Dest=(Join-Path (Get-Location).Path 'package-lock.json');Exists=$false}}
   & npm.cmd ls --depth=0 --omit=optional *> $null
   if($LASTEXITCODE -ne 0 -or !(Test-Path node_modules)){Run-Native 'npm.cmd' @('install','--no-audit','--no-fund')}
   if($dir -eq 'backend'){Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue;Get-ChildItem -Path . -Filter '*.tsbuildinfo' -File -Force | Remove-Item -Force -ErrorAction SilentlyContinue}
   Run-Native 'npm.cmd' @('run','build')
   if($dir -eq 'backend'){foreach($compiled in 'dist\main.js','dist\modules\auth\dto\login.dto.js','dist\modules\marketplace\live-chat.js','dist\database\migrations\1764115203000-FinalEnhancements.js','dist\database\migrations\1764115204000-VerificationCodes.js','dist\modules\auth\verification-code.js'){if(!(Test-Path $compiled)){throw "Missing compiled file: $compiled"}}}
 }
 Set-Location (Join-Path $ProjectRoot 'backend')
 Run-Native 'node.exe' @('--test','scripts/test-verification.cjs')
 Set-Location (Join-Path $ProjectRoot 'ai-service')
 $py=Join-Path (Get-Location).Path '.venv\Scripts\python.exe'
 if(!(Test-Path $py)){if(Get-Command py.exe -ErrorAction SilentlyContinue){Run-Native 'py.exe' @('-3','-m','venv','.venv')}else{Run-Native 'python.exe' @('-m','venv','.venv')}}
 & $py -c 'import fastapi, uvicorn, sklearn, numpy, pydantic, qrcode, PIL' *> $null
 if($LASTEXITCODE -ne 0){Run-Native $py @('-m','pip','install','-r','requirements.txt')}
 Run-Native $py @('-m','unittest','discover','-s','tests')
 Write-Host "Source installation and builds passed. Backup: $backup" -ForegroundColor Green
}catch{foreach($c in $changes){if($c.Exists){Copy-Item -LiteralPath $c.Old -Destination $c.Dest -Force}else{Remove-Item -LiteralPath $c.Dest -Force -ErrorAction SilentlyContinue}};throw "Build/install failed; changed source files restored. Installed dependencies may remain. Backup: $backup. $($_.Exception.Message)"}
Set-Location $ProjectRoot
& (Join-Path $ProjectRoot 'START.ps1')
Write-Host 'Check backend startup and migration. For real email delivery, run CONFIGURE_EMAIL.ps1 if SMTP is not configured. Existing accounts remain unchanged. See README_FIRST.md.'
