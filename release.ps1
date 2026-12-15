# Nutri release: builds Nutrition.apk, commits + pushes to GitHub (main), and creates the GitHub release v<versionName> with the APK.
# Run it: right-click > "Run with PowerShell", or: pwsh -File release.ps1
# The first line of release-notes.txt (next to this file, not in git) is the commit message; the whole file is the release notes.
# Output is saved to release.log (not in git).
if ($PSVersionTable.PSVersion.Major -lt 7 -and (Get-Command pwsh -ErrorAction SilentlyContinue)) {
  & pwsh -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath @args; exit $LASTEXITCODE
}
$root = $PSScriptRoot
Start-Transcript -Path "$root\release.log" -Force | Out-Null
$ok = $false
try {
  $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI'
  [xml]$m = Get-Content "$root\nutrition-app\AndroidManifest.xml" -Raw
  $ver = $m.manifest.versionName
  $tag = "v$ver"

  Write-Host "== Building Nutri $tag"
  & "$root\nutrition-app\build.ps1"
  Set-Location $root
  $ErrorActionPreference = 'Continue'

  $notesFile = "$root\release-notes.txt"
  $notes = if (Test-Path $notesFile) { (Get-Content $notesFile -Raw -Encoding UTF8).Trim() } else { "Nutri $tag" }
  $msg = ($notes -split "`r?`n")[0]

  Write-Host "== Git commit and push"
  git add -A; if ($LASTEXITCODE) { throw 'git add failed' }
  git diff --cached --quiet
  if ($LASTEXITCODE) { git commit -m $msg; if ($LASTEXITCODE) { throw 'git commit failed' } } else { Write-Host 'Nothing new to commit.' }
  git push origin main 2>&1 | Out-String | Write-Host
  if ($LASTEXITCODE) { throw 'git push failed' }

  Write-Host "== GitHub release $tag"
  gh release view $tag 2>&1 | Out-Null
  if ($LASTEXITCODE -eq 0) { gh release upload $tag "$root\nutrition-app\Nutrition.apk" --clobber 2>&1 | Out-String | Write-Host }
  else { gh release create $tag "$root\nutrition-app\Nutrition.apk" --title "Nutri $ver" --notes $notes 2>&1 | Out-String | Write-Host }
  if ($LASTEXITCODE) { throw 'gh release failed' }
  $ok = $true
  Write-Host "== DONE: Nutri $tag is on GitHub"
} catch {
  Write-Host "== FAILED: $_"
} finally {
  Stop-Transcript | Out-Null
}
Read-Host 'Press Enter to close'
if (-not $ok) { exit 1 }
