$ErrorActionPreference = "Stop"

$appDir = "d:\BestBill-Captain-APK"
$jdkPath = "d:\BestBill-APK\sdk\jdk-21"
$sdkHome = "d:\BestBill-APK\sdk\android-sdk"

if (!(Test-Path $jdkPath)) {
    throw "JDK 21 not found at $jdkPath"
}
if (!(Test-Path $sdkHome)) {
    throw "Android SDK not found at $sdkHome"
}

$env:JAVA_HOME = $jdkPath
$env:ANDROID_HOME = $sdkHome
$env:ANDROID_SDK_ROOT = $sdkHome
$env:PATH = "$jdkPath\bin;$sdkHome\cmdline-tools\latest\bin;$sdkHome\platform-tools;$env:PATH"

Set-Location $appDir

Write-Host "[1/5] Building BestBill Captain web bundle..."
npm run build
if ($LASTEXITCODE -ne 0) { throw "Web build failed" }

if (!(Test-Path "$appDir\android")) {
    Write-Host "[2/5] Initializing Capacitor Android project..."
    npx cap add android
    if ($LASTEXITCODE -ne 0) { throw "npx cap add android failed" }
} else {
    Write-Host "[2/5] Android project exists, syncing..."
}

npx cap sync android
if ($LASTEXITCODE -ne 0) { throw "npx cap sync android failed" }

Write-Host "[3/5] Configuring LAN cleartext HTTP & permissions..."
$xmlDir = "$appDir\android\app\src\main\res\xml"
if (!(Test-Path $xmlDir)) {
    New-Item -ItemType Directory -Force -Path $xmlDir | Out-Null
}
@'
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
'@ | Set-Content -Path "$xmlDir\network_security_config.xml" -Encoding UTF8

$manifestPath = "$appDir\android\app\src\main\AndroidManifest.xml"
$manifest = Get-Content $manifestPath -Raw
if ($manifest -notmatch 'usesCleartextTraffic') {
    $manifest = $manifest -replace '<application', '<application android:usesCleartextTraffic="true" android:networkSecurityConfig="@xml/network_security_config"'
}
$manifest = $manifest -replace 'android:allowBackup="true"', 'android:allowBackup="false"'
if ($manifest -notmatch 'ACCESS_NETWORK_STATE') {
    $manifest = $manifest -replace '(<uses-permission android:name="android.permission.INTERNET" />)', "`$1`n    <uses-permission android:name=`"android.permission.ACCESS_NETWORK_STATE`" />`n    <uses-permission android:name=`"android.permission.ACCESS_WIFI_STATE`" />"
}
Set-Content -Path $manifestPath -Value $manifest -Encoding UTF8

Set-Content -Path "$appDir\android\local.properties" -Value "sdk.dir=d:/BestBill-APK/sdk/android-sdk" -Encoding ASCII

Write-Host "[4/5] Building Debug APK with Gradle..."
Set-Location "$appDir\android"
.\gradlew.bat assembleDebug --no-daemon
if ($LASTEXITCODE -ne 0) { throw "Gradle assembleDebug failed" }

Write-Host "[5/5] Copying APK..."
$builtApk = "$appDir\android\app\build\outputs\apk\debug\app-debug.apk"
$targetApk = "$appDir\BestBill-Captain-v1.0.0.apk"
if (!(Test-Path $builtApk)) {
    throw "Expected APK not found at $builtApk"
}
Copy-Item -Path $builtApk -Destination $targetApk -Force
Write-Host "=========================================================="
Write-Host "SUCCESS! BestBill Captain APK ready:"
Write-Host "  $targetApk"
Write-Host "=========================================================="
