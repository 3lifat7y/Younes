<#
.SYNOPSIS
    Installs the Younes POS digital signing public certificate into QZ Tray as override.crt.
.DESCRIPTION
    Requires elevated Administrator privileges on Windows.
#>

[CmdletBinding()]
param()

$sourceCert = "C:\ProgramData\YounesPos\certs\override.crt"
$targetDir = "C:\Program Files\QZ Tray"
$targetCert = Join-Path $targetDir "override.crt"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "Younes POS - QZ Tray Enterprise Trust Certificate Installer" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

if (!(Test-Path $sourceCert)) {
    Write-Error "Source certificate not found at: $sourceCert"
    exit 1
}

if (!(Test-Path $targetDir)) {
    Write-Error "QZ Tray installation directory not found at: $targetDir"
    exit 1
}

try {
    Copy-Item -Path $sourceCert -Destination $targetCert -Force
    Write-Host "[SUCCESS] Public certificate copied to $targetCert" -ForegroundColor Green
} catch {
    Write-Error "Failed to copy certificate to $targetCert. Please run PowerShell as Administrator! Error: $($_.Exception.Message)"
    exit 1
}

# Restart QZ Tray
Write-Host "Restarting QZ Tray daemon..." -ForegroundColor Yellow
Stop-Process -Name "javaw" -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Start-Process "$targetDir\qz-tray.exe"

Write-Host "[SUCCESS] QZ Tray trust established. Silent printing is permanently enabled!" -ForegroundColor Green
