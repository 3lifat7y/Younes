<#
.SYNOPSIS
    Builds a self-contained single-file Younes.PrintAgent package ready for deployment to cashier PCs.
#>
$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $PSScriptRoot
$CsprojPath = Join-Path $ProjectDir "PosSystem.PrintAgent.csproj"
$OutputDir = Join-Path $ProjectDir "publish-package"

Write-Host "Publishing Younes.PrintAgent (win-x64, self-contained, single-file)..." -ForegroundColor Cyan
if (Test-Path $OutputDir) {
    Remove-Item -Path $OutputDir -Recurse -Force
}

dotnet publish $CsprojPath -c Release -r win-x64 --self-contained true -o $OutputDir

Copy-Item -Path (Join-Path $PSScriptRoot "Setup-PrintAgent.ps1") -Destination $OutputDir -Force
Copy-Item -Path (Join-Path $PSScriptRoot "Install.bat") -Destination $OutputDir -Force

$zipPath = Join-Path $ProjectDir "YounesPrintAgent-Setup.zip"
if (Test-Path $zipPath) {
    Remove-Item -Path $zipPath -Force
}
Compress-Archive -Path (Join-Path $OutputDir "*") -DestinationPath $zipPath -Force

Write-Host "Package created: $zipPath" -ForegroundColor Green
