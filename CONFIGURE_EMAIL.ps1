param([string]$ProjectRoot='D:\CommerceIQ')
$ErrorActionPreference='Stop'
Set-Location (Join-Path $ProjectRoot 'backend')
if(!(Test-Path .env)){throw 'backend/.env missing'}
if(!(Test-Path node_modules\nodemailer)){throw 'Run npm install in backend first.'}
Write-Host 'Enter the SMTP details from your authorized email provider. The password will not be displayed.'
$env:SMTP_HOST=Read-Host 'SMTP host'
$port=Read-Host 'SMTP port (587 or 465; default 587)'
$env:SMTP_PORT=if($port){$port}else{'587'}
$env:SMTP_USER=Read-Host 'SMTP username'
$secure=Read-Host 'SMTP password / application password' -AsSecureString
$env:SMTP_PASSWORD=[System.Net.NetworkCredential]::new('', $secure).Password
$env:SMTP_FROM=Read-Host 'Verified sender email address'
try {
 if(!$env:SMTP_HOST -or !$env:SMTP_FROM -or $env:SMTP_PORT -notin @('465','587')){throw 'Enter a host, sender, and port 465 or 587.'}
 & node .\scripts\check-smtp.cjs
 if($LASTEXITCODE -ne 0){throw 'SMTP check failed. No .env change was made.'}
 & node .\scripts\save-smtp.cjs
 if($LASTEXITCODE -ne 0){throw 'SMTP configuration could not be saved.'}
 Write-Host 'SMTP configuration saved. Restart the backend and test registration with a real inbox.' -ForegroundColor Green
}finally{Remove-Item Env:SMTP_HOST,Env:SMTP_PORT,Env:SMTP_USER,Env:SMTP_PASSWORD,Env:SMTP_FROM -ErrorAction SilentlyContinue}
