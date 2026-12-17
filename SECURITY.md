# Security Policy

Clearance Monitoring holds student and account records, so security reports are taken seriously.

## Supported versions

Only the latest release (the version shown in Settings > About) receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Use GitHub's private reporting instead: open the **Security** tab of this repository, choose **Report a vulnerability**, and describe:

- what you found and where (page, feature or rule),
- the steps to reproduce it,
- what an attacker could do with it.

Do not include real student data in a report.

What to expect: an acknowledgement within 7 days, a fix or a plan within 30 days, and credit in the release notes if you want it.

## What is in scope

- Bypassing roles (user, admin, ITC) in the app or in `firestore.rules`
- Reading or changing data without permission
- Cross-site scripting or other injection in the web app
- Problems in the Windows desktop app (`src-tauri/`), such as the window being given more access than it needs

## What is not a vulnerability

- The Firebase config values in `public/firebase-init.js`. Firebase web keys are public by design; access is controlled by `firestore.rules` and Firebase Authentication.
- Problems that need an already-signed-in ITC account.
- Reports from automated scanners with no demonstrated impact.

## For maintainers

- Never commit service-account keys, `.env` files or backup files (they contain student records). `.gitignore` blocks the common ones.
- Deploy `firestore.rules` together with every release: `firebase deploy --only firestore,hosting`.
- Turn on **Private vulnerability reporting**, **Dependabot alerts** and **Secret scanning** in the repository's Settings > Code security.

## Secret scanning alerts for the Firebase key

GitHub flags the `apiKey` in `public/firebase-init.js` as a "Google API key". For a Firebase web app this is expected: the key only identifies the project and is shipped to every browser. Data is protected by `firestore.rules` and Firebase Authentication. Still, restrict the key in Google Cloud Console (APIs & Services > Credentials): limit it to the website addresses that use it (the hosting domain and `localhost`) and to the Firebase APIs the app calls. Then close the alert as a false positive.
