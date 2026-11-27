# Android fitness tracker development roadmap

Each section names the expected branch and subsystem. Each row is one reviewable increment. Verify the active branch before editing. The owner controls branches, staging, commits and merges. Optional reminders can be scoped separately after the core release.

## Expo Android project (`feature/app-foundation`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 1 | Bootstrap the TypeScript app | Clean install and Android bundle export succeed | `chore(setup): bootstrap Android Expo app` |
| 2 | Configure stable Android identity | Resolved config matches chosen package and display name | `chore(android): configure app identity` |
| 3 | Configure local development build | Debug APK installs and opens on API 34 | `build(android): enable local development client` |
| 4 | Add static checks | Lint and typecheck pass on clean install | `chore(setup): add static checks` |
| 5 | Define local calendar dates | Midnight and daylight-saving fixtures pass | `feat(core): define local day boundaries` |
| 6 | Add app error recovery | Simulated render error offers a working retry | `feat(core): handle screen errors` |
| 7 | Document reproducible device setup | Follow Windows instructions to reopen development build | `docs(android): document device setup` |

## Router and shared UI (`feature/ui-navigation`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 8 | Define dark theme tokens | Sample screen remains legible at large font size | `feat(ui): define accessible theme` |
| 9 | Add reusable form controls | Keyboard and screen reader can operate labeled fields | `feat(ui): add form controls` |
| 10 | Add metric cards and progress indicators | Zero goal and above-goal values render safely | `feat(ui): add metric components` |
| 11 | Wire five primary tabs | Each tab opens and Android back works | `feat(nav): add primary tabs` |
| 12 | Route Home to Settings | Back returns to Home | `feat(nav): add settings route` |
| 13 | Add date selection | Selected day survives screen transitions | `feat(ui): add diary date selection` |
| 14 | Add empty and retry states | Offline error and empty screen have distinct actions | `feat(ui): add data state views` |

## SQLite migrations and repositories (`feature/local-database`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 15 | Open database and run migrations | Failed migration rolls back and retries cleanly | `feat(db): add migration runner` |
| 16 | Store preferences and dated goals | Editing a goal preserves its earlier value | `feat(db): persist preferences and goals` |
| 17 | Model foods and servings | Unknown macros round-trip as null | `feat(db): store foods and servings` |
| 18 | Model diary entries and recipes | Deleting a source food preserves logged totals | `feat(db): persist diary snapshots and recipes` |
| 19 | Model exercises and routines | Template order survives restart | `feat(db): store workout templates` |
| 20 | Model schedules and session sets | Interrupted session save leaves consistent data | `feat(db): store schedules and sessions` |
| 21 | Model weight and step history | Repeat sync updates a single daily total | `feat(db): persist activity and weight history` |

## Food diary (`feature/nutrition-tracker`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 22 | Scale nutrition by serving | Per-serving and per-100g fixtures match hand calculations | `feat(nutrition): calculate serving nutrients` |
| 23 | Add offline manual entry | Name and kcal alone save with unknown macros | `feat(nutrition): log manual food` |
| 24 | Display meals by date | All four meal groups show the selected day | `feat(nutrition): display daily diary` |
| 25 | Correct historical entries | Edit and delete refresh the correct date totals | `feat(nutrition): edit diary entries` |
| 26 | Manage custom and favorite foods | Reused food picks up edits while past meals retain values | `feat(nutrition): manage saved foods` |
| 27 | Duplicate meals | Copy creates independent entries on target date | `feat(nutrition): duplicate meals` |
| 28 | Create reusable recipes | Ingredient quantities and yield reproduce per-serving totals | `feat(nutrition): save recipes` |
| 29 | Edit nutrition goals | New goals persist and remaining calories update | `feat(nutrition): configure daily targets` |
| 30 | Add sourced nutrition references | Licensed Indian and USDA examples resolve offline with units and provenance | `feat(nutrition): add food composition references` |

## AI food recognition (`feature/gemini-food-scanner`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 31 | Select and prepare meal photos | Camera denial allows picker and processed file meets size cap | `feat(scan): prepare meal photos` |
| 32 | Implement approved credential path | Built APK contains no shared secret and scan requires explicit consent | `feat(scan): configure private Gemini access` |
| 33 | Recognize foods and portions | Invalid structured responses are rejected | `feat(scan): validate recognition responses` |
| 34 | Handle network and quota errors | Repeated taps issue one request and timeout returns control | `fix(scan): handle request failures` |
| 35 | Review and save estimates | Oil and portion edits update sourced nutrients before one save | `feat(scan): review estimated foods` |

## Packaged foods (`feature/barcode-scanner`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 36 | Read EAN and UPC codes | Repeated camera frames select one code | `feat(barcode): decode product codes` |
| 37 | Look up Open Food Facts products | Known and missing fixtures handle units attribution and lookup limits | `feat(barcode): look up packaged foods` |
| 38 | Cache recent and favorite products | Previously scanned product opens offline | `feat(barcode): cache scanned products` |
| 39 | Log editable product portions | Confirm once saves one entry and missing product allows manual entry or label scan | `feat(barcode): review packaged food entries` |

## Workout plans and logs (`feature/workout-tracker`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 40 | Add exercise catalog and custom exercises | New exercise is searchable by name and muscle | `feat(workout): manage exercise library` |
| 41 | Create routine templates | Push/pull/legs, upper/lower and full-body templates are editable | `feat(workout): add routine templates` |
| 42 | Order exercises in custom routines | Order persists after restart | `feat(workout): edit exercise sequences` |
| 43 | Schedule workouts and rest days | Editing future weekdays preserves past schedules | `feat(workout): schedule routines` |
| 44 | Start and resume sessions | Restart restores the active workout | `feat(workout): persist active sessions` |
| 45 | Log and correct sets | Weight reps warm-up flag and optional RPE survive edits | `feat(workout): log exercise sets` |
| 46 | Reuse previous workout values | Suggested values require confirmation | `feat(workout): reuse previous sets` |
| 47 | Add workout and rest timers | Elapsed and remaining time recover after backgrounding | `feat(workout): add session timers` |
| 48 | Finish workouts with notes | Repeated finish records one completed session | `feat(workout): complete sessions` |
| 49 | Inspect workout history | A past session shows its sets duration and notes offline | `feat(workout): display session history` |

## Schedule status and progression (`feature/workout-adherence`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 50 | Derive daily status | Today future and rest dates never count as missed | `feat(workout): classify scheduled workouts` |
| 51 | Correct attendance | Skip reschedule and late completion revise the intended dates | `feat(workout): correct workout attendance` |
| 52 | Calculate adherence and streaks | Weekly and monthly fixtures cover skips rest and empty denominators | `feat(workout): calculate adherence` |
| 53 | Show fitness calendar | Selecting each status reveals the underlying record | `feat(workout): add workout calendar` |
| 54 | Detect personal records | Editing a historical set recalculates affected records | `feat(workout): detect personal records` |
| 55 | Chart strength progression | Per-exercise volume reps and load match logged working sets | `feat(workout): chart strength progression` |

## Android steps (`feature/health-connect`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 56 | Connect permissions and Fit setup | Android 14 device handles grant denial and revocation | `feat(activity): request step access` |
| 57 | Read daily aggregates | Two overlapping sources match Health Connect daily total | `feat(activity): aggregate daily steps` |
| 58 | Synchronize step history | Partial refresh preserves cached days and shows last success | `feat(activity): cache step summaries` |
| 59 | Support manual fallback | Manual entry and later device sync never double count | `feat(activity): add manual steps` |

## Activity goals (`feature/step-goals`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 60 | Set daily goals | Goal edits preserve historical completions | `feat(activity): configure step goals` |
| 61 | Display activity trends | Weekly and monthly averages streaks and optional distance handle gaps | `feat(activity): show activity trends` |

## Dashboard and reports (`feature/progress-analytics`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 62 | Log weight and target | Editing a dated weight updates weekly average and trend | `feat(progress): track body weight` |
| 63 | Build daily dashboard | New food step and workout records immediately update Home | `feat(home): show daily overview` |
| 64 | Generate weekly report | Offline fixture reproduces nutrition activity weight and workout metrics | `feat(progress): build weekly report` |
| 65 | Show consistency metrics | Independent nutrition step and workout rates handle missing days | `feat(progress): display consistency` |
| 66 | Configure weekly workout goal | Changing target updates progress without rewriting history | `feat(progress): configure weekly workout goal` |

## Backup and export (`feature/settings-backup`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 67 | Export versioned JSON | Backup includes all user-owned records and excludes credentials | `feat(backup): export personal data` |
| 68 | Restore backup atomically | Invalid backup preserves data and valid round trip restores relationships | `feat(backup): validate and restore data` |
| 69 | Export CSV files | Quoted names unknown macros and local dates round-trip correctly | `feat(backup): export records as csv` |

## Android release (`feature/android-release`)

| # | Objective | Verification criterion | Suggested commit |
|---:|---|---|---|
| 70 | Build and qualify signed private APK | API 34 clean install offline restart and in-place upgrade preserve records without Metro | `build(android): qualify private release apk` |
