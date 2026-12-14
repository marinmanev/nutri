# Builds Nutrition.apk without Gradle, using JDK + Android build-tools in %LOCALAPPDATA%\AndroidBuildTools
$ErrorActionPreference = 'Stop'
$T   = "$env:LOCALAPPDATA\AndroidBuildTools"
$JDK = (Get-ChildItem "$T\jdk")[0].FullName
$BT  = "$T\sdk\build-tools\34.0.0"
$JAR = "$T\sdk\platforms\android-34\android.jar"
$env:JAVA_HOME = $JDK; $env:Path = "$JDK\bin;$env:Path"
Set-Location $PSScriptRoot
$O = "build"
Remove-Item $O -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force "$O\res", "$O\gen", "$O\classes", "$O\dex" | Out-Null

& "$BT\aapt2.exe" compile --dir res -o "$O\res\res.zip"; if ($LASTEXITCODE) { throw 'aapt2 compile' }
& "$BT\aapt2.exe" link -o "$O\base.apk" -I $JAR --manifest AndroidManifest.xml -A assets --java "$O\gen" "$O\res\res.zip" --auto-add-overlay
if ($LASTEXITCODE) { throw 'aapt2 link' }

$srcs = Get-ChildItem src, "$O\gen" -Recurse -Filter *.java | ForEach-Object FullName
& javac -encoding UTF-8 --release 8 -classpath $JAR -d "$O\classes" $srcs 2>&1 | Where-Object { $_ -notmatch 'warning|^1 warning|release 8' }
if ($LASTEXITCODE) { throw 'javac' }

$cls = Get-ChildItem "$O\classes" -Recurse -Filter *.class | ForEach-Object FullName
& "$BT\d8.bat" --min-api 24 --lib $JAR --output "$O\dex" $cls; if ($LASTEXITCODE) { throw 'd8' }

Copy-Item "$O\base.apk" "$O\unsigned.apk"
Push-Location "$O\dex"; & jar uf ..\unsigned.apk classes.dex; Pop-Location
& "$BT\zipalign.exe" -f -p 4 "$O\unsigned.apk" "$O\aligned.apk"; if ($LASTEXITCODE) { throw 'zipalign' }

$KS = "$T\nutrition-release.jks"
# The password is kept outside the project (never in git): %LOCALAPPDATA%\AndroidBuildTools\keystore.pass
$PW = (Get-Content "$T\keystore.pass" -Raw).Trim()
if (-not (Test-Path $KS)) {
  & keytool -genkeypair -keystore $KS -storepass $PW -keypass $PW -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Nutrition App" 2>&1 | Out-Null
}
& "$BT\apksigner.bat" sign --ks $KS --ks-pass "pass:$PW" --ks-key-alias app --out Nutrition.apk "$O\aligned.apk"
if ($LASTEXITCODE) { throw 'apksigner' }
& "$BT\apksigner.bat" verify --print-certs Nutrition.apk | Select-Object -First 2
Get-Item Nutrition.apk | Select-Object Name, Length
