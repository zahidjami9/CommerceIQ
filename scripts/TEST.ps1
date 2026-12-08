param([switch]$Demo)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
try {
 if($Demo){
   Write-Host 'Demo creates clearly labeled test records. You will enter real, distinct email addresses you control and their six-digit codes locally. No existing records are deleted.'
   $env:CQ_TEST_ADMIN_EMAIL=Read-Host 'Admin email (blank uses admin@commerceiq.local)'
   $secure=Read-Host 'Existing admin password' -AsSecureString
   $env:CQ_TEST_ADMIN_PASSWORD=[System.Net.NetworkCredential]::new('', $secure).Password
   if(-not $env:CQ_TEST_ADMIN_PASSWORD){throw 'Admin password required'}
   node .\scripts\verify.mjs --demo
 } else { node .\scripts\verify.mjs }
 if($LASTEXITCODE -ne 0){throw 'A test failed. See CommerceIQ-Test-Report.json.'}
} finally {Remove-Item Env:CQ_TEST_ADMIN_PASSWORD,Env:CQ_TEST_ADMIN_EMAIL -ErrorAction SilentlyContinue}
