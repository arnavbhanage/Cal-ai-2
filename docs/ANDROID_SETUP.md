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

The development setup and reopen commands were exercised on the local API 34 emulator.

## Health Connect steps

The Health Connect library requires Android 8 (API 26) or later. Rebuild the development APK after this branch because it adds a native library and the read-steps permission. Expo Go cannot load the native module.

On your Android 14 phone, open Google Fit settings and enable **Sync Fit with Health Connect**. Give Google Fit permission to write Steps and Distance if you want both. In Fitness Tracker, open **Activity → Connect Health Connect**, grant **Steps** read access, and optionally allow **Distance**. Use **Sync last 7 days** to refresh the local cache. Fitness Tracker uses Health Connect's native aggregates for recorded data.

Permission denial leaves manual logging available. Revoking access in Health Connect settings stops later refreshes; previously cached days remain visible. Each day shows either its Health Connect total or its manual fallback, never their sum. A day without source data is absent from history rather than a measured zero. The Activity screen shows the timestamp of the last successful cached read.

## Private APK

Build the release from a short checkout path on Windows so native CMake object paths fit. Set `JAVA_HOME` and `ANDROID_HOME` as shown above, install the locked dependencies, run `npx.cmd expo prebuild --platform android --no-install`, then run `.\gradlew.bat :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a,x86_64'` from that checkout's generated Android directory. This builds for ARM64 phones and x86_64 emulators. The release bundle runs offline without Metro.

Sign the generated `app-release.apk` with [the signing script](../scripts/sign-android-release.ps1). Pass the input and output filenames, the private PKCS#12 keystore, and the Android Build Tools `apksigner.bat` path. Set `FITNESS_SIGNING_PASSWORD` for the signing process using the protected password. The signing alias is `fitness-tracker`. The generated key and its Windows-user-protected password are stored under `%LOCALAPPDATA%\FitnessTracker\signing`. Keep the key available for future updates.

Use the regular private APK for new installs. The separately signed Android 13+ upgrade APK includes the signing lineage from the earlier test certificate. Install that APK over an existing test build with the same certificate to keep your records, then use private release builds for future upgrades. If the signer differs, export a JSON backup first and restore it after installing the private APK. Gemini credentials remain in Android SecureStore and are excluded from backups.

## Nutrition sources and exports

Meal-photo uploads go to Google only after you explicitly send a photo. Google explains the handling of unpaid requests in its [Gemini API terms](https://ai.google.dev/gemini-api/terms). A personal key from a billing-disabled project is required for live scanning.

The offline lookup uses a subset of Shivam Verma's [Katori Indian food nutrition dataset](https://getkatori.com/data), version 2026.11.17, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app uses the per-100 g values for home recipes and adds lookup aliases. Generic food examples come from [USDA FoodData Central Foundation Foods](https://fdc.nal.usda.gov/download-datasets/), April 2026, under CC0. The app shows the source for each match. Barcode-derived records keep their [Open Food Facts](https://world.openfoodfacts.org/) attribution.

Use **Settings → Data backup** to save or restore a versioned JSON backup, or export CSV files for meals, weight, workouts, goals, steps, and distance. Unknown measurements stay empty in CSV. Use JSON to move the full database between installations.
