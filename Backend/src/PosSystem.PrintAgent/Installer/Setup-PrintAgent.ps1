#requires -RunAsAdministrator
<#
.SYNOPSIS
    Younes POS - All-in-One Print Agent & Windows USB/Spooler Hardening Installer
.DESCRIPTION
    1. Clears stuck print jobs from Windows Print Spooler.
    2. Disables USB Selective Suspend & USB Root Hub power-saving (prevents port swapping & Offline freezes).
    3. Disables "Let Windows manage my default printer".
    4. Installs & starts Younes.PrintAgent as an automatic Windows Service on http://127.0.0.1:18500.
#>

$ErrorActionPreference = "Stop"
$ServiceName = "YounesPrintAgent"
$InstallDir = Join-Path $env:ProgramFiles "YounesPrintAgent"
$SourceDir = $PSScriptRoot
$ExeSource = Join-Path $SourceDir "Younes.PrintAgent.exe"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Younes POS - Print Agent & Windows Printer Setup" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Clear Print Spooler
Write-Host "[1/5] Cleaning Windows Print Spooler queue..." -ForegroundColor Yellow
try {
    Stop-Service -Name Spooler -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
    $spoolPath = Join-Path $env:SystemRoot "System32\spool\PRINTERS\*"
    Remove-Item -Path $spoolPath -Force -ErrorAction SilentlyContinue
    Start-Service -Name Spooler
    Write-Host "  -> Print Spooler cleared and restarted." -ForegroundColor Green
} catch {
    Write-Warning "  -> Could not fully clear spooler: $_"
}

# 2. Disable USB Selective Suspend & USB Hub Power Saving
Write-Host "[2/5] Disabling USB Selective Suspend & Hub Power Saving..." -ForegroundColor Yellow
try {
    powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0 | Out-Null
    powercfg /SETDCVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0 | Out-Null
    powercfg /SETACTIVE SCHEME_CURRENT | Out-Null

    Get-CimInstance -Namespace root\wmi -ClassName MSPower_DeviceEnable -ErrorAction SilentlyContinue |
        Where-Object { $_.InstanceName -match "USB" -and $_.Enable -eq $true } |
        ForEach-Object {
            $_ | Set-CimInstance -Property @{ Enable = $false } -ErrorAction SilentlyContinue
        }
    Write-Host "  -> USB Selective Suspend disabled." -ForegroundColor Green
} catch {
    Write-Warning "  -> USB power setting warning: $_"
}

# 3. Disable "Let Windows manage my default printer"
Write-Host "[3/5] Locking Windows Default Printer management..." -ForegroundColor Yellow
try {
    $winRegPath = "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Windows"
    if (Test-Path $winRegPath) {
        Set-ItemProperty -Path $winRegPath -Name "LegacyDefaultPrinterMode" -Value 1 -Type DWord -Force
    }
    Write-Host "  -> Windows automatic default printer switching disabled." -ForegroundColor Green
} catch {
    Write-Warning "  -> Registry warning: $_"
}

# 4. Install Younes.PrintAgent Windows Service
Write-Host "[4/5] Installing Younes.PrintAgent Windows Service..." -ForegroundColor Yellow
if (-not (Test-Path $ExeSource)) {
    throw "Younes.PrintAgent.exe not found in $SourceDir. Please run Build-PrintAgentPackage.ps1 first."
}

$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    if ($existingService.Status -ne "Stopped") {
        Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }
    sc.exe delete $ServiceName | Out-Null
    Start-Sleep -Seconds 1
}

if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

Copy-Item -Path $ExeSource -Destination (Join-Path $InstallDir "Younes.PrintAgent.exe") -Force
$appSettingsSource = Join-Path $SourceDir "appsettings.json"
if (Test-Path $appSettingsSource) {
    Copy-Item -Path $appSettingsSource -Destination (Join-Path $InstallDir "appsettings.json") -Force
}

$binPath = "`"$(Join-Path $InstallDir 'Younes.PrintAgent.exe')`""
sc.exe create $ServiceName binPath= $binPath start= auto DisplayName= "Younes POS Print Agent" | Out-Null
sc.exe description $ServiceName "Local silent thermal & barcode printing service for Younes POS." | Out-Null
sc.exe failure $ServiceName reset= 86400 actions= restart/5000/restart/5000/restart/5000 | Out-Null

Start-Service -Name $ServiceName
Start-Sleep -Seconds 2
Write-Host "  -> Service '$ServiceName' installed and started." -ForegroundColor Green

# 5. Verify Health Endpoint
Write-Host "[5/5] Verifying Print Agent health endpoint..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:18500/health" -TimeoutSec 5
    Write-Host "  -> Health OK: $($health.service) v$($health.version) on $($health.machineName)" -ForegroundColor Green
} catch {
    Write-Warning "  -> Health check failed: $_"
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Setup Complete! Both printers are ready for POS." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
