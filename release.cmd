@echo off
rem Double-click to build Nutri and upload it to GitHub (runs release.ps1).
where pwsh >nul 2>nul
if %errorlevel%==0 (
  pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0release.ps1"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0release.ps1"
)
