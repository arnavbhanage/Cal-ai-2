# Windows Android development

Use Node 24 and npm. The tested native build used the JDK bundled with IntelliJ IDEA 2026.2, Gradle 9.4.1, Android platform 37.0, build tools 37.0.0, NDK 27.1.12297006 and CMake 3.22.1.

## Open a development session

Run these commands in PowerShell. Adjust JAVA_HOME if the JDK is installed elsewhere.

```powershell
Set-Location 'C:/Dev/Cal ai 2'
$env:ANDROID_HOME = "$env:LOCALAPPDATA/Android/Sdk"
$env:JAVA_HOME = 'C:/Program Files/JetBrains/IntelliJ IDEA 2026.2/jbr'
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

For a phone, enable Developer options and USB debugging, connect by USB, and approve the computer on the phone. Check the connection with the command below. An unauthorized device needs approval on its screen.

```powershell
& "$env:ANDROID_HOME/platform-tools/adb.exe" devices -l
npm.cmd run android -- --device
```

For the existing Android 14 emulator, open another PowerShell window and run the following, then select the emulator with the same Android command.

```powershell
& "$env:LOCALAPPDATA/Android/Sdk/emulator/emulator.exe" -avd FitnessTracker_API_34
```

## Reopen an installed build

Start Metro and connect the device to it. This development APK needs Metro running on the laptop.

```powershell
npx.cmd expo start --dev-client --localhost --port 8094
```

In another PowerShell window, use the device ID shown by adb. The tested emulator uses emulator-5584 when launched with -port 5584.

```powershell
$adb = "$env:LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe"
& $adb -s emulator-5584 reverse tcp:8094 tcp:8094
& $adb -s emulator-5584 shell am start -W -a android.intent.action.VIEW -d 'exp+personal-fitness-tracker://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8094' com.bhana.fitnesstracker
```

Dismiss the first-run developer menu to see Fitness Tracker. The installed APK is generated at android/app/build/outputs/apk/debug/app-debug.apk. Rebuild after adding native libraries or changing native configuration. Generated Android files are ignored by Git.

The setup and reopen commands were exercised on the local API 34 emulator. Physical-phone verification remains pending.
