# Desktop app: code signing and in-app updates

Two separate things. Both need one-time setup that only the repository owner can do.

## 1. Code signing (stops the Windows "unknown publisher" warning)

Free for open-source projects through the SignPath Foundation.

1. The repository must be public and have an OSI license (it does: MIT, see `LICENSE`).
2. Apply at https://signpath.org (the "Apply" page). Describe the project and link the repository. Approval is manual and can take days.
3. Once approved you receive an organization id and create a project plus a signing policy in SignPath. Tell Claude (or whoever maintains the workflow) the organization id, the project slug and the policy slug. They go into `.github/workflows/desktop.yml` as a signing step.
4. Add the SignPath API token as a repository secret named `SIGNPATH_API_TOKEN` (Settings > Secrets and variables > Actions).

Until then the installer is unsigned and SmartScreen shows "More info > Run anyway".
Note: a freshly signed app can still show a SmartScreen warning for a while until it builds reputation.

## 2. In-app updates (an "Update" button instead of uninstall and reinstall)

Uses Tauri's updater. It downloads the new installer, checks its signature and installs over the old version.

1. On your own computer, in the project folder, make a signing key (this is NOT the Windows code-signing certificate; it only proves updates came from you):
   `npx tauri signer generate -w %USERPROFILE%\.tauri\cmf.key`
   Choose a password. Keep the key file safe: if it is lost, installed apps can never update.
2. Open `cmf.key.pub` and copy its text. Send the public key text to Claude (it is safe to share) together with your repository as `owner/name`.
3. Add two repository secrets: `TAURI_SIGNING_PRIVATE_KEY` (the full contents of `cmf.key`) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
4. Claude then turns on the updater plugin, adds `latest.json` to each release, and adds an "Update desktop app" button in Settings > About.

Until this is set up, the Windows app's update message ("Download update") opens the newest installer on GitHub Releases (`update-check.js`, `applyUpdate()`).
Once the updater exists, the same button should call it instead.

Nothing else changes for the website: `firebase deploy` still updates everyone's web version and the Windows app's pages.
