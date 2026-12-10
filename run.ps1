# Starts the API (http://localhost:5080), the QA helper (http://localhost:5090) and the web app (http://localhost:4200). Ctrl+C stops all three.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
# Runs on .NET 10, or a newer .NET if 10 is not installed.
$env:DOTNET_ROLL_FORWARD = "Major"
# Stop anything left over on the three ports from an earlier run.
Get-NetTCPConnection -LocalPort 4200,5080,5090 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
if (-not (Test-Path "src/Registration.Web/node_modules")) { Push-Location src/Registration.Web; npm ci; Pop-Location }
$api = Start-Process dotnet -ArgumentList "run", "--project", "src/Registration.Api" -NoNewWindow -PassThru
$qa = Start-Process node -ArgumentList "tools/qa-server/server.mjs" -NoNewWindow -PassThru
try {
  Push-Location src/Registration.Web
  npm start
} finally {
  Pop-Location
  if (-not $api.HasExited) { Stop-Process -Id $api.Id -Force }
  if (-not $qa.HasExited) { Stop-Process -Id $qa.Id -Force }
}
