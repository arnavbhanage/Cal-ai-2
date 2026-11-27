# Development progress

Planning and initial directory layout are ready for review. Completed implementation increments: 0 of 70.

Current branch at setup: `main` (unborn). Next expected branch: `feature/app-foundation`.

Next up is increment 1, the minimal TypeScript Expo app. Verify a clean dependency install and Android bundle export. Native compilation and device installation follow in increment 3. See [the roadmap](ROADMAP.md) for the remaining work.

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

The app name and Android package ID are open. No dependencies have been selected or installed. Device and release checks are pending.
