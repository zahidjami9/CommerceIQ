param([string]$ProjectRoot='D:\CommerceIQ')
$ErrorActionPreference='Stop'
Write-Host 'CommerceIQ: isolated QA. No real account passwords required.'
Write-Host 'Creates and removes a separate test database. Original database is only read for schema/migrations.'
node (Join-Path $PSScriptRoot 'auto-qa.mjs') $ProjectRoot
if ($LASTEXITCODE -ne 0) {Write-Warning 'QA needs review. Check the evidence folder printed above.'}
