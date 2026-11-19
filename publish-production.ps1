# ==============================================================================
# Younes POS – Automated Production Publish & Verification Script
# Target Production URLs:
#   Frontend:    https://younespos.runasp.net/
#   Backend API: https://nabilbackend.runasp.net/
# ==============================================================================

$ErrorActionPreference = "Stop"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Younes POS - Production Publish & Verification Pipeline" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Stop any running instances
Write-Host "`n[1/5] Checking for running backend instances..." -ForegroundColor Yellow
Get-Process PosSystem.Api -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "  Backend processes clear." -ForegroundColor Green

# 2. Build & Publish Backend (.NET 10 LTS)
Write-Host "`n[2/5] Publishing Backend (Release mode)..." -ForegroundColor Yellow
$backendPublishDir = "Backend/publish"
if (Test-Path $backendPublishDir) {
    Remove-Item $backendPublishDir -Recurse -Force
}
dotnet publish Backend/src/PosSystem.Api/PosSystem.Api.csproj -c Release -o $backendPublishDir
if ($LASTEXITCODE -ne 0) {
    throw "Backend publish failed!"
}

# Ensure persistent QZ Tray certificate is packaged in publish directory (App_Data)
$sourcePfx = "Backend/src/PosSystem.Api/App_Data/certs/qz-signing.pfx"
if (-not (Test-Path $sourcePfx)) {
    $sourcePfx = "Backend/src/PosSystem.Api/certs/qz-signing.pfx"
}
if (-not (Test-Path $sourcePfx)) {
    $sourcePfx = "C:/ProgramData/YounesPos/certs/qz-signing.pfx"
}
if (Test-Path $sourcePfx) {
    New-Item -ItemType Directory -Path "$backendPublishDir/App_Data/certs" -Force | Out-Null
    Copy-Item $sourcePfx "$backendPublishDir/App_Data/certs/qz-signing.pfx" -Force
}
Write-Host "  Backend published successfully to $backendPublishDir" -ForegroundColor Green

# 3. Generate Idempotent Database Migrations SQL Script
Write-Host "`n[3/5] Generating database migrations SQL script..." -ForegroundColor Yellow
dotnet ef migrations script -i -p Backend/src/PosSystem.Infrastructure -s Backend/src/PosSystem.Api -o "$backendPublishDir/migrations.sql"
if ($LASTEXITCODE -ne 0) {
    throw "Migrations script generation failed!"
}
Write-Host "  Generated $backendPublishDir/migrations.sql" -ForegroundColor Green

# 4. Build Frontend (Angular 19 Production)
Write-Host "`n[4/5] Building Frontend for Production..." -ForegroundColor Yellow
Push-Location Frontend
try {
    cmd /c "npm run build:prod"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend production build failed!"
    }
}
finally {
    Pop-Location
}
Write-Host "  Frontend built successfully to Frontend/dist/frontend/browser" -ForegroundColor Green

# 5. Production Artifacts Verification
Write-Host "`n[5/5] Verifying Production Artifacts & Security..." -ForegroundColor Yellow

# Verify Backend web.config
$backendWebConfig = "$backendPublishDir/web.config"
if (-not (Test-Path $backendWebConfig)) {
    throw "Verification FAILED: $backendWebConfig is missing!"
}
[xml]$parsedWebConfig = Get-Content $backendWebConfig
$rf = $parsedWebConfig.configuration.location.'system.webServer'.security.requestFiltering
if (-not $rf) {
    throw "Verification FAILED: $backendWebConfig is missing security/requestFiltering!"
}
$hiddenSegs = $rf.hiddenSegments
if (-not $hiddenSegs.remove -or -not ($hiddenSegs.remove | Where-Object { $_.segment -eq "App_Data" })) {
    throw "Verification FAILED: $backendWebConfig must contain <remove segment=""App_Data"" /> to avoid IIS 500.19 duplicate collection errors!"
}
Write-Host "  [OK] Backend web.config exists (AspNetCoreModuleV2 in-process hosting with idempotent requestFiltering)." -ForegroundColor Green

# Verify Backend appsettings.Production.json
$backendAppsettings = "$backendPublishDir/appsettings.Production.json"
if (-not (Test-Path $backendAppsettings)) {
    throw "Verification FAILED: $backendAppsettings is missing!"
}
$appsettingsContent = Get-Content $backendAppsettings -Raw
if (-not $appsettingsContent.Contains("https://younespos.runasp.net")) {
    throw "Verification FAILED: $backendAppsettings does not contain https://younespos.runasp.net CORS origin!"
}
if ($appsettingsContent.Contains("CertificateBase64Pfx")) {
    throw "Security Verification FAILED: $backendAppsettings contains hardcoded CertificateBase64Pfx! Private keys must NOT be committed to source control."
}
Write-Host "  [OK] Backend appsettings.Production.json contains CORS origin and zero hardcoded private key secrets." -ForegroundColor Green

# Verify Backend QZ Tray Certificate and Private Key (App_Data & certs)
$backendCertPfx = "$backendPublishDir/App_Data/certs/qz-signing.pfx"
if (-not (Test-Path $backendCertPfx)) {
    $backendCertPfx = "$backendPublishDir/certs/qz-signing.pfx"
}
if (-not (Test-Path $backendCertPfx)) {
    throw "Verification FAILED: QZ Tray certificate is missing from publish output!"
}
$pfxBytes = [System.IO.File]::ReadAllBytes($backendCertPfx)
$cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($pfxBytes, "YounesPosQzSecret2026!")
if ($cert.Thumbprint -ne "883683036174D61BFFFC1609FB32AD0DB779320A") {
    throw "Verification FAILED: $backendCertPfx thumbprint ($($cert.Thumbprint)) does not match QZ Tray trusted thumbprint (883683036174D61BFFFC1609FB32AD0DB779320A)!"
}
Write-Host "  [OK] Backend QZ Tray certificate validated in $backendCertPfx (Thumbprint: $($cert.Thumbprint))." -ForegroundColor Green

# Verify Frontend web.config
$frontendWebConfig = "Frontend/dist/frontend/browser/web.config"
if (-not (Test-Path $frontendWebConfig)) {
    throw "Verification FAILED: $frontendWebConfig is missing!"
}
Write-Host "  [OK] Frontend web.config exists (IIS URL Rewrite SPA routing)." -ForegroundColor Green

# Verify Frontend production API base URL
$frontendJsFiles = Get-ChildItem -Path "Frontend/dist/frontend/browser" -Filter "*.js"
$backendUrlFound = $false
$localhostFound = $false

foreach ($file in $frontendJsFiles) {
    $content = Get-Content $file.FullName -Raw
    if ($content.Contains("https://nabilbackend.runasp.net/api/v1")) {
        $backendUrlFound = $true
    }
    if ($content.Contains("localhost:5072") -or $content.Contains("localhost:7101") -or $content.Contains("localhost:4200")) {
        $localhostFound = $true
    }
}

if (-not $backendUrlFound) {
    throw "Verification FAILED: Production bundles do not contain 'https://nabilbackend.runasp.net/api/v1'!"
}
Write-Host "  [OK] Production API URL 'https://nabilbackend.runasp.net/api/v1' bundled in frontend." -ForegroundColor Green

if ($localhostFound) {
    throw "Verification FAILED: Hardcoded localhost API references detected in frontend bundles!"
}
Write-Host "  [OK] Zero localhost API references in production bundles." -ForegroundColor Green

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host " SUCCESS: Production Deployment Files are Ready!" -ForegroundColor Cyan
Write-Host " - Backend Upload Folder:  Backend/publish/" -ForegroundColor Cyan
Write-Host " - Frontend Upload Folder: Frontend/dist/frontend/browser/" -ForegroundColor Cyan
Write-Host " - SQL Migration Script:   Backend/publish/migrations.sql" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
