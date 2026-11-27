# Development progress

Completed implementation increments: 3 of 70. Increment 1 is committed at `bb428dd`. Increments 2 and 3 await owner commits.

Current feature branch: `feature/app-foundation`.

Increment 1 bootstrapped an Android-only Expo SDK 58 app with TypeScript. A clean npm install from the lockfile, TypeScript check, Expo dependency check and Android Hermes bundle export passed on Windows with Node 24.21.0 and npm 11.19.0.

Increment 2 confirmed the display name `Fitness Tracker` and set the Android package ID to `com.bhana.fitnesstracker`. Both values passed an exact-match check against Expo's resolved public configuration.

Increment 3 added the SDK-compatible Expo development client. The Windows Gradle build produced a debug APK for ARM64 phones and x86_64 emulators. ADB installed it on the local Android 14 emulator, launched MainActivity with Metro, and the app's Fitness Tracker heading appeared in the accessibility tree.

Next up is increment 4, adding lint and TypeScript checks. See [the roadmap](ROADMAP.md) for the remaining work.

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

Physical phone and standalone release checks are pending. The development APK uses Metro to load the app.
