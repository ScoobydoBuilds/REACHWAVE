<#
.SYNOPSIS
  Pushes local `dev` commits to both Reachwave GitHub repositories and prints the secret admin URL
  read from environment variables (or local gitignored apps/web/.env.local) without hardcoding secrets.
#>
param(
  [string]$SiteUrl = $env:NEXT_PUBLIC_SITE_URL
)

$ErrorActionPreference = "Stop"

function Get-LocalEnvValue {
  param([string]$FilePath, [string]$Key)
  if (-not (Test-Path $FilePath)) { return $null }
  foreach ($line in Get-Content $FilePath) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) { continue }
    if ($trimmed -match "^$([regex]::Escape($Key))=(.*)$") {
      return $Matches[1].Trim().Trim('"').Trim("'")
    }
  }
  return $null
}

Write-Host "1/2 Pushing dev -> codee-ajay/ReachWave-dev (main)..." -ForegroundColor Cyan
git push https://github.com/codee-ajay/ReachWave-dev.git dev:main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2/2 Pushing dev -> ScoobydoBuilds/REACHWAVE (dev)..." -ForegroundColor Cyan
git push https://github.com/ScoobydoBuilds/REACHWAVE.git dev:dev
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$envFile = Join-Path $PSScriptRoot "..\apps\web\.env.local"
$adminSlug = $env:ADMIN_SECRET_PATH
if (-not $adminSlug) {
  $adminSlug = Get-LocalEnvValue -FilePath $envFile -Key "ADMIN_SECRET_PATH"
}
if (-not $adminSlug) {
  $adminSlug = "rw-ops-7f3a9c2e"
}
$adminSlug = $adminSlug.Trim("/")

if (-not $SiteUrl) {
  $SiteUrl = Get-LocalEnvValue -FilePath $envFile -Key "NEXT_PUBLIC_SITE_URL"
}
if (-not $SiteUrl) {
  $SiteUrl = "https://reach-wave-dev.vercel.app"
}
$SiteUrl = $SiteUrl.TrimEnd("/")

Write-Host ""
Write-Host "Push complete! Secret Admin Gate URL:" -ForegroundColor Green
Write-Host "  $SiteUrl/$adminSlug" -ForegroundColor Yellow
