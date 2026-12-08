$ErrorActionPreference='Stop'
$root=$PSScriptRoot
foreach($port in 3000,5173,8000){if(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue){throw "Port $port is already in use. Stop the existing CommerceIQ process first."}}
$python=Join-Path $root 'ai-service\.venv\Scripts\python.exe'
if(!(Test-Path $python)){throw 'Python environment missing. Run INSTALL_FINAL.ps1 first.'}
Start-Process -FilePath $python -WorkingDirectory (Join-Path $root 'ai-service') -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000'
Start-Process -FilePath 'cmd.exe' -WorkingDirectory (Join-Path $root 'backend') -ArgumentList '/k','npm run start:prod'
Start-Process -FilePath 'cmd.exe' -WorkingDirectory (Join-Path $root 'frontend') -ArgumentList '/k','npm run dev'
Write-Host 'After servers are ready: http://localhost:5173 . Run scripts\TEST.ps1 to verify.'
