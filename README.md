# Clearance Monitoring
(repository name: CMF)

How to use the Clearance System!

Steps:

1. Download the Code
2. Run XAMPP MySQL and Apache
3. Double-click 'start_server.bat' (dont exit the cmd)
4. Run Log-in HTML
5. Username: admin | Password: admin1

## Students, RFID numbers and student numbers

- The **student number** identifies a student and never changes. New student records use it as the document ID.
- The **RFID number** is the current ID card. It changes every year, so it is a normal field. Replaced card numbers are kept in `previousRfids`.
- Importing or registering a student number that already exists only updates the RFID number (Year Level / A.Y. only if the option is ticked in the import window). Nothing else is overwritten.
- Clearance logs are matched by student number, so a form released with last year's card can still be received with the new one.
- Students > Export (Excel/CSV) uses the same columns as the import template, so the exported file can be imported again.

After changing `firestore.rules`, deploy them: `firebase deploy --only firestore:rules,hosting`

## Design system

The interface follows the **Arco Design** language (arco.design). Arco's components are React/Vue, and this project is plain HTML + vanilla JS, so `public/style.css` implements Arco's tokens and component styling directly (10-step primary ramp, 4px spacing, 2/4/8px radii, 14px type scale, border-led surfaces; Layout, Menu, Button, Input, Select, Table, Modal, Tabs, Badge, BackTop) in the "Crystalline" palette (#0D2D73 #22538D #3F8AB1 #65D0E0 #77F1F6).

- Colors live in the `:root` / `body.dark-mode` tokens at the top of `style.css` (`--primary-1 … --primary-8`, `--color-*`). Change `--primary-6` to re-theme the whole system.
- Dark mode is still toggled with `body.dark-mode` (no JS changes needed).
- Class names and ids used by `script.js` were not changed.

## Returned form photo (verification)

- In **Clearance Logs**, a log with status **Returned** has a **Verification** column. **Add photo** opens a dialog with **Take photo** (opens the camera on phones and tablets) or **Choose from files**. Saving marks the log **Verified**; **View photo** shows it again and **Replace photo** swaps it.
- **Re-releases** are kept as a history on the log (`reReleases`: date and optional comment each). The Clearance Logs row grows with each re-release, and Status Update shows the same list for a released form.
- **Save and verify** asks for confirmation first. The **admin** role cannot replace a photo. The **superadmin** can **Remove photo**, which deletes the photo and sets the log back to unverified so it has to be verified again.
- The photo is only a check on the returned status. It is **not** part of the Excel, CSV or PDF exports.
- Photos are compressed in the browser (longest side 1400 px, JPEG) and stored in the `clearancePhotos` collection under the same ID as the log, so the log list stays fast. Deleting a log (superadmin) also deletes its photo.
- The **Verification** filter finds returned logs that still have no photo.
- Deploy the new rules together with the site: `firebase deploy --only firestore:rules,hosting`

## Name and logo

- The system is called **Clearance Monitoring** (it was "Clearance Monitoring Form"). The repository and Firebase project keep the short name CMF.
- Logo files are in `public/Resources/`: `logo.svg` / `logo-dark.svg` (icon + name, for light / dark backgrounds), `logo-icon.svg` / `logo-icon-dark.svg` (icon only, used in the top bar and as the favicon) and `logo-icon-white.svg` (for the blue login banner). The St. Mary's College logo is still on the login page.
- The login page uses a split layout (brand banner + form), following Arco Design's login template.

## Version 1.1.0 changes (see Settings > Updates)

- **Files**: `firebase-init.js` (the only place Firebase is set up), `shell.js` (look, role, sidebar, top bar; loaded first in `<head>` so there is no theme flash), `settings.js`, `data-tools.js`, `activity.js`, `tour.js`, `changelog.js`.
- **Adding a visible change**: add a line to the newest release in `changelog.js`. Adding a feature people will notice: add a step in `tour.js` and raise `TOUR_VERSION`.
- **Enter key**: put `data-enter="buttonId"` on a form's container; Enter in any text field inside presses that button.
- **Settings > Data & Account**: everyone can change their password, delete their account and see their activity log. Only the ITC (superadmin) sees Database: backup to a JSON file, restore (adds missing records only), and delete the student list, clearance logs, programs or accounts.
- **Deleting accounts on the free plan**: the app cannot remove another person's sign-in record. Deleting an account removes its profile and saves a marker `deletedAccounts/{uid}`; the next time that person logs in, the app removes their sign-in itself. Until then they cannot get in (no profile).
- **Start page** and **accent color** are saved per device.
- **Deploy** the new rules: `firebase deploy --only firestore:rules,hosting`

## Version 1.2.0 changes

- **No page reloads between tabs.** `router.js` swaps the page content in place; the top bar and sidebar stay mounted. Every page is listed once in `PAGES` (allowed roles + init). To add a page: add its `.html`, a sidebar entry in `shell.js`, and a `PAGES` entry.
- Manage Accounts: **Edit** button changes first name, last name and School ID only (existing `users` update rule for superadmin already covers it).
- About tab shows Marian Computer Society, app name and version.

## Version 1.3.0: install the app

**From the browser (PWA).** `manifest.webmanifest`, `sw.js` and `pwa.js` make the site installable. In Settings > About, an **Install app** button appears when the browser allows it (Chrome/Edge on desktop and Android). iPhone/iPad: Share > Add to Home Screen. Icons are in `public/icons/`.

**Windows .exe (Tauri, Rust).** `src-tauri/` is a window around the hosted site, so `firebase deploy` also updates every installed desktop app.
1. Check `src-tauri/tauri.conf.json` > `app.windows[0].url`. It must be your hosting address (currently `https://cmf-mcs.web.app/index.html`).
2. Push the project to GitHub, open Actions > "Build desktop app" > Run workflow.
3. Download `Clearance-Monitoring-Windows` from the finished run. It contains the installer `.exe`.
To build on your own Windows PC instead: install Rust and Node, then `npm install` and `npx tauri build`.
The installer is not code-signed, so Windows SmartScreen shows "unknown publisher" the first time (More info > Run anyway).

## Version 1.3.1

- App pages are one screen tall, so short pages no longer scroll; the page behind an open dialog is locked (`html:has(.modal[style*="display: flex"])`).
- Windows app: no native title bar. `setupDesktopWindow()` in `shell.js` turns the top bar into the title bar (only when `window.__TAURI__` exists). The window may only minimize, maximize, close and drag: see `src-tauri/capabilities/main.json`. If you change the hosting address, change it in `tauri.conf.json` AND in that capability file.
- Because the .exe loads the website, the web changes (scrolling, title bar buttons) arrive with `firebase deploy`; the `.exe` itself must be rebuilt once for the new window settings (no native title bar).

## Version 1.4.0

**Deploy:** `firebase deploy --only firestore,hosting` (new rules AND new indexes). The composite indexes in `firestore.indexes.json` take a few minutes to build. Until they are ready, filtering the Student List shows an "index" error.

- **Paged Student List** (`script.js`, "STUDENT LIST (paged)"): 50 students per page, newest first, loaded on scroll or with Load more. Course/year/A.Y./gender/date filters run in Firestore (15 composite indexes). Search looks for an exact RFID or student number, or the START of a surname / first name (names are stored Title Case, so "san" finds "Santos"). Header sorting only reorders the rows already loaded. Export loads all remaining pages first.
- **Clearance report** (`report.js`): Report button on Clearance Logs. Print/PDF (landscape, grouped by course and year, summary + signature lines), Excel (Summary + Records sheets), CSV.
- **Backup reminder** (`backup-reminder.js`, `data-tools.js`): `system/backup` stores when the last backup, restore or import happened. The ITC sees a banner at 30+ days. Admins may write it only for an import (see `firestore.rules`).
- **Update message** (`update-check.js`): compares the running `APP_VERSION` with the one in the server's `changelog.js`. To ship an update: bump `APP_VERSION`, deploy; open apps show "Update now". Works in the browser, installed web app and Windows app.

## License and security

Code: MIT, see `LICENSE`. The names and logos of St. Mary's College of Meycauayan, Inc. and the Marian Computer Society (`public/Resources/`) are not covered by the MIT license; do not reuse them without permission.
Report vulnerabilities privately: see `SECURITY.md`.
