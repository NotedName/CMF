# AGENTS.md: read this before changing anything

Instructions for AI coding assistants (and new human contributors). Humans: the short version is in `README.md`.

## What this is

**Clearance Monitoring** (repo `NotedName/CMF`, Firebase project `cmf-mcs`, site https://cmf-mcs.web.app) tracks student clearance forms for the
Marian Computer Society of St. Mary's College of Meycauayan, Inc. It is a plain **HTML + CSS + vanilla JS** web app on Firebase (Auth + Firestore, **Spark/free plan**:
no Cloud Functions, no Admin SDK, no server code). A Tauri v2 (Rust) Windows app is a window around the hosted site.
Roles: `user`, `admin`, `superadmin` (shown as "ITC").

## Rules of the house (the owner's preferences)

- **Simple beats clever.** No frameworks, no build step for the site, no new dependency unless nothing else works. One way to do each thing.
- **No fallbacks, no silent recovery.** If a precondition is not met, throw an `Error`. Show every error to the person in plain words (`showMessageModal`, `friendlyError`); never swallow one.
- **Surgical changes.** Fix the root cause with the smallest edit. Do not refactor code you were not asked to touch. Keep one responsibility per function.
- **Evidence first.** Reproduce, add the smallest useful log, fix, remove the log. Check library or API docs on the web before using them; do not trust memory.
- **Never commit secrets.** The Firebase web config in `firebase-init.js` is public by design (security is `firestore.rules`). No service accounts, `.env`, keys.
- **Rust where it helps** (the desktop shell). The site stays JavaScript.

## Where things are

| Path | What it is |
| --- | --- |
| `public/` | The whole website (Firebase Hosting serves this folder). |
| `public/shell.js` | Loaded first in `<head>` of every page. Theme/accent/text size on first paint, cached role, sidebar and top bar, **loading screen**, desktop-window code. Never talks to Firebase. |
| `public/firebase-init.js` | The only place Firebase is set up. Exposes everything on `window`. |
| `public/script.js` | All page logic (login, students, registration, logs, programs, accounts). `authenticate()` runs once per document. |
| `public/router.js` | Makes the app one document: sidebar clicks swap `.content` and page modals. `PAGES` lists every page, its roles and its init. |
| `public/settings.js`, `data-tools.js`, `backup-reminder.js`, `report.js`, `tour.js`, `activity.js`, `update-check.js`, `pwa.js`, `sw.js` | Settings dialog, backup/restore/wipe, 30-day backup banner, clearance report, guided tour, activity log, "new version" check, install prompt, service worker. |
| `public/changelog.js` | **Single source of the version and the release notes** (`APP_VERSION`, `CHANGELOG`). |
| `public/about.html`, `download.html`, `privacy.html`, `site.css` | Public pages (no sign-in, no Firebase). They carry `<html data-static>` so they get no loading screen. Needed for the SignPath application. |
| `firestore.rules`, `firestore.indexes.json` | Security rules and the 16 composite indexes. Change both together with the code that needs them. |
| `src-tauri/` | Tauri v2 shell: `src/lib.rs` (single instance, tray, close-to-tray, autostart, opener), `capabilities/main.json` (what the hosted site may ask for), `tauri.conf.json`. |
| `scripts/release.js` | Version sync + `CHANGELOG.md` generation + release notes. |
| `.github/workflows/desktop.yml` | Builds the Windows installer and publishes the GitHub Release. |
| `docs/` | `HOW-IT-WORKS.md` (data and features), `DESKTOP-SETUP.md` (signing, updater), `SIGNPATH-APPLICATION.md`. |

## Architecture rules that are easy to break

- **Pages are swapped, not reloaded.** `router.js` copies `.content` and the page's modals from the fetched HTML. New page = new `.html`, a `NAV_ITEMS` entry in `shell.js`, a `PAGES` entry in `router.js`. Scripts inside fetched pages never run.
- **Loading screen.** `shell.js` shows `#splash` (animated logo, `.sp-*` in `style.css`) on every page without `data-static`. Something must call `hideSplash()`: `router.js` after the first page's init, `redirectIfSignedIn()` on the login page. An error before that appears on the splash with a "Try again" button, so a new startup step must not throw during normal use.
- **No login flash.** On the login URL, `shell.js` redirects at once when `cmf.session` exists in localStorage. `redirectIfSignedIn()` is the server-checked backup. A stale session is cleared by `authenticate()`.
- **Scrolling.** On app pages only `.content` scrolls (the window never does). Scroll `.content`, not `window`.
- **Dark mode** is `html.dark-mode`; accent colors are `html[data-accent="..."]`; text size is `--text-scale`; both are applied by `applyAppearance()`.
- **Student list is server-paged** (50 per page, `dateTime` desc). Every filter combination needs a composite index in `firestore.indexes.json`.
- **Account deletion** is two-step through `deletedAccounts/{uid}` because the free plan cannot delete another person's sign-in.
- **Desktop app.** The window loads `https://cmf-mcs.web.app/index.html`, so `firebase deploy` updates it. Anything the site may do natively must be allowed in `src-tauri/capabilities/main.json`. New Rust command: add it to `AppManifest::commands` in `build.rs`, then add `allow-<command-name>` to the capability. Device settings live in `localStorage` (`cmf.systemTitleBar`, `cmf.closeToTray`); Windows owns "start with Windows". Check Rust with `cd src-tauri && cargo check` (Linux needs `libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev`).
- **Links.** Inside the desktop app, external links and `target="_blank"` links open in the browser (`shell.js`), so the app window never navigates away.

## Design language

The look is **Arco Design** implemented by hand in `public/style.css` (read its header and the `:root` tokens before styling anything).

- **Palette "Crystalline":** `#0D2D73` `#22538D` `#3F8AB1` `#65D0E0` `#77F1F6`. Main brand step is `--primary-6` (`#22538D`). Use the tokens (`--primary-*`, `--color-bg-1/2`, `--color-text-1/2/3`, `--color-border-2`, `--danger-*`, `--success-*`), never raw hex in components.
- **Feel:** calm, flat, border-led surfaces (1px `--color-border-2`), almost no shadows, 4px spacing grid, radii 2/4/8px, 14px type scale (everything multiplied by `--text-scale`), system font stack (no web fonts).
- **Layout:** fixed 56px top bar (`--header-h`), 220px sidebar (`--sider-w`) that becomes an icon rail on tablets and a menu on phones, content area scrolls. The login page is a split layout: brand banner on the left, form on the right.
- **Icons:** 24px grid, 2px round strokes, `currentColor` (`icon()` in `shell.js`).
- **Buttons:** one primary button per view and it must stand out (`.btn-primary`); everything else is quieter. Destructive actions use `.delete-btn` and a typed confirmation (`askConfirm`).
- **Forms:** labels are real `<label>`s; placeholders only show the expected format (`name@example.com`), never replace the label. Errors appear next to the field and say what to do.
- **Text:** short plain sentences, no jargon, scannable (headings, short paragraphs, lists). Say what people can now do, not what file changed.
- **Loading screen and Windows window background** are always the brand gradient (`#0d2d73` to `#3f8ab1`), in light and dark mode, so nothing flashes white.
- **Logo:** `Resources/logo-icon*.svg` (clipboard with a shield and check). The school logos are the school's and are not MIT-licensed.

## Every change ends with the update memo

1. Add a plain-language line (or a new release at the top) to `CHANGELOG` in `public/changelog.js`. Users read it in Settings > Updates. Mention if `firestore.rules` or indexes must be deployed.
2. New visible feature: add a step in `tour.js` and raise `TOUR_VERSION`.
3. Bump and sync: `node scripts/release.js set <version>` (updates `changelog.js`, `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, regenerates `CHANGELOG.md`). `node scripts/release.js check` must pass.
4. Architecture or design changed? Update this file and `README.md` in the same change.
5. Deploy: `firebase deploy --only hosting` (add `firestore` when rules or indexes changed). Desktop changes also need the **Build desktop app** workflow (Actions tab); it refuses a version that is already released.
6. Do not edit `CHANGELOG.md` by hand: it is generated.
