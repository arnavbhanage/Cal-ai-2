# Development progress

The Android app includes onboarding, a local dashboard, nutrition tracking, Health Connect and manual activity, the simplified workout log, weekly goals, JSON backup and restore, and CSV export. Keep the current design while the owner prepares the UI brief.

The Android 0.1.1 build adds offline food composition examples for meal review, saved-food editing, full meal copies, barcode review and cached favorites, and optional Health Connect distance. See [Android setup](ANDROID_SETUP.md) for credentials, releases, upgrade signing, and data sources.

The Android 14 emulator passed the signed upgrade from the previous test certificate with the profile, meal, and manual step records intact. It also passed offline launch, fresh installation, first-run JSON restore, CSV export, permissions for steps and distance, and preservation of manual steps after an empty Health Connect sync. TypeScript, lint, and 27 automated tests passed. Live Gemini validation requires the owner's API key. Google Fit data verification requires a device with recorded data.

## Earlier increments

Increment 1 bootstrapped an Android-only Expo SDK 58 app with TypeScript. A clean npm install from the lockfile, TypeScript check, Expo dependency check and Android Hermes bundle export passed on Windows with Node 24.21.0 and npm 11.19.0.

Increment 2 confirmed the display name `Fitness Tracker` and set the Android package ID to `com.bhana.fitnesstracker`. Both values passed an exact-match check against Expo's resolved public configuration.

Increment 3 added the SDK-compatible Expo development client. The Windows Gradle build produced a debug APK for ARM64 phones and x86_64 emulators. ADB installed it on the local Android 14 emulator, launched MainActivity with Metro, and the app's Fitness Tracker heading appeared in the accessibility tree.

Increment 4 added `npm run lint` and `npm run typecheck`. Both passed after a clean install. ESLint 9.39.5 is end-of-life. Expo's current React and import lint plugins declare support through ESLint 9. Revisit ESLint 10 when both plugins support it.

The lockfile audit reported zero vulnerabilities after pinning minimatch 11.0.9 specifically for `@expo/fingerprint@0.22.0`. Android fingerprint generation passed. Recheck this override when upgrading Expo.

Increment 5 added local day intervals with six passing fixtures covering midnight, year rollover, clock changes and invalid dates. Node emits a module-format detection warning for the TypeScript test import.

Increment 6 added a root error boundary. On the API 34 emulator, a temporary render failure displayed the recovery screen and Try again restored Home. The temporary failure button has been removed.

Increment 7 documented the tested Windows build and device reopening commands in ANDROID_SETUP.md.

Increments 8–14 added theme tokens, shared form controls, metric and data-state components, five Expo Router tabs, Settings routing and local diary date selection. TypeScript, lint, dependency check and Android bundle export pass. Android 14 navigation and accessibility checks remain pending.

Increments 15–17 add the SQLite migration runner, dated goals and preferences, and foods with nullable macros. TypeScript, lint and Expo dependency checks pass. Native database behavior still needs an Android build and device verification.

Increments 22–25 add serving calculations, offline manual food logging, dated meal groups, and historical edit/delete. TypeScript, lint, and eight unit tests pass. Android UI and persistence verification remain pending.

Workout planning, session logging, adherence, calendar and strength insights are implemented through increment 55. Health Connect increments 56–59 add read-step permission, daily aggregate reads, cached sync, and a separate manual fallback. Typecheck, lint, 16 unit tests, Android bundle export, and a debug APK build in the short-path copy pass. Physical-phone permission and data checks remain pending. Dashboard UI implementation awaits the owner's design instructions.

## Directory layout

- `src/app/` holds Expo Router screens and layouts.
- `src/features/` holds nutrition, workout, activity and progress code.
- `src/db/` holds SQLite migrations and repositories.
- `src/ui/` holds shared controls and theme tokens.
- `assets/` holds bundled app assets.
- `docs/` holds the roadmap and development record.

## Architecture decisions and open items

Use TypeScript, Expo development builds and local SQLite. Build the APK locally. Verify the selected SDK, native modules and Android toolchain together when introduced.

Read daily Health Connect aggregates using local day boundaries. Record missing days separately from measured zeros.

Gemini is optional. Confirm a free-tier project, eligible image model and credential design before enabling scans. A laptop proxy protects the key but needs the laptop online during a scan. Disclose photo processing and free-tier data use before upload. Check nutrition dataset redistribution terms before bundling data.

Development builds use Metro. The signed private release bundle includes its JavaScript and SQLite migrations for offline startup.
