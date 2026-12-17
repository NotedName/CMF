# How it works

Data and feature notes. For the code map and house rules see [AGENTS.md](../AGENTS.md).

## Students, RFID numbers and student numbers

- The **student number** identifies a student and never changes. New student records use it as the document ID.
- The **RFID number** is the current ID card. It changes every year, so it is a normal field. Replaced card numbers are kept in `previousRfids`.
- Importing or registering a student number that already exists only updates the RFID number (Year Level / A.Y. only if the option is ticked in the import window). Nothing else is overwritten.
- Clearance logs are matched by student number, so a form released with last year's card can still be received with the new one.
- Students > Export (Excel/CSV) uses the same columns as the import template, so the exported file can be imported again.

## Student list (paged)

50 students per page, newest first, loaded on scroll or with Load more. Course, year, A.Y., gender and date filters run in Firestore (composite indexes in `firestore.indexes.json`).
Search finds an exact RFID or student number, or the start of a surname or first name (names are stored Title Case, so "san" finds "Santos"). Header sorting only reorders the rows already loaded. Export loads all remaining pages first.

## Returned form photo (verification)

- A log with status **Returned** has a **Verification** column. **Add photo** opens a dialog with **Take photo** (camera on phones and tablets) or **Choose from files**. Saving marks the log **Verified**.
- **Re-releases** are kept as a history on the log (`reReleases`: date and optional comment each).
- **Save and verify** asks for confirmation first. The **admin** role cannot replace a photo. The **superadmin** can **Remove photo**, which sets the log back to unverified.
- The photo is not part of the Excel, CSV or PDF exports. It is compressed in the browser (longest side 1400 px, JPEG) and stored in `clearancePhotos` under the same ID as the log. Deleting a log (superadmin) also deletes its photo.

## Clearance report

Report button on Clearance Logs (`report.js`): print/PDF (landscape, grouped by course and year, summary and signature lines), Excel (Summary + Records sheets) or CSV.

## Backups

`system/backup` stores when the last backup, restore or import happened. The ITC sees a banner at 30 days or more (snooze: 7 days, per device). Admins may write that document only for an import (see `firestore.rules`).
The ITC backs up the whole database to a JSON file from Settings > Data & Account; restore only adds missing records.

## Accounts

Accounts need a verified email and, for the `user` role, approval by the ITC. Deleting an account removes its profile and saves `deletedAccounts/{uid}`; the next time that person logs in, the app removes their sign-in itself.

## Install and updates

- **Browser:** `manifest.webmanifest`, `sw.js`, `pwa.js`. Settings > About shows **Install app** when the browser allows it. `sw.js` is network-first, so a deploy shows up on the next open.
- **Windows app:** `src-tauri/`, a window around the hosted site. Settings > Preferences > Desktop app has: use the Windows title bar, keep running in the system tray when closed, start with Windows (all off by default).
- **Update message:** `update-check.js` compares the running `APP_VERSION` with the server's `changelog.js`. Browser: **Update now** reloads. Windows app: **Download update** opens the newest installer on GitHub. Settings > Updates has a **Check for updates** button and a switch for the message (on by default).

## Deploy

```
firebase deploy --only hosting            # site changes
firebase deploy --only firestore,hosting  # when firestore.rules or firestore.indexes.json changed (indexes take a few minutes to build)
```

## Logos and names

The system is called **Clearance Monitoring**. The repository and Firebase project keep the short name CMF. Logos are in `public/Resources/`
(`logo-icon.svg` / `logo-icon-dark.svg` for the top bar and favicon, `logo-icon-white.svg` for the blue login banner).
