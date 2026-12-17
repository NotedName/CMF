# Clearance Monitoring

Track student clearance forms from release to return. Free, open source, made by the **Marian Computer Society** of St. Mary's College of Meycauayan, Inc.

Live app: **https://cmf-mcs.web.app** · [About](https://cmf-mcs.web.app/about.html) · [Download](https://cmf-mcs.web.app/download.html) · [Privacy Policy](https://cmf-mcs.web.app/privacy.html)

![Clearance Monitoring on Windows](docs/screenshots/login-windows.png)

## What it does

- Register students by RFID or student number, or import and export the list (Excel or CSV).
- Release, receive and re-release clearance forms, with a log of every form.
- Verify returned forms with a photo.
- Print or save a clearance report by course, year level and academic year.
- Roles: **User**, **Admin** and **ITC**. The ITC approves accounts and handles backups.
- Light, dark and system themes, six accent colors, adjustable text size, a guided tour.

## Get it

| | |
| --- | --- |
| **Browser** | Open https://cmf-mcs.web.app. In Chrome or Edge, Settings > About > **Install app** makes it an app. |
| **Windows** | Download the installer from [Releases](https://github.com/NotedName/CMF/releases/latest). If SmartScreen warns, choose **More info > Run anyway** (the installer is not code-signed yet, see [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md)). |

The Windows app options (Settings > Preferences > Desktop app, all off by default): use the Windows title bar, keep running in the system tray when closed, start with Windows.

## For maintainers

Plain HTML, CSS and JavaScript on Firebase (Auth + Firestore, free Spark plan). The Windows app is a Tauri (Rust) window around the hosted site, so deploying the site updates it too.

```bash
# run the site locally (it talks to the real Firebase project)
cd public && python3 -m http.server 8765

# deploy
firebase deploy --only hosting            # site
firebase deploy --only firestore,hosting  # when rules or indexes changed
```

**Make a release**

1. Add the new entry at the top of `CHANGELOG` in `public/changelog.js` (plain words, what people can do now).
2. `node scripts/release.js set 1.2.3` writes the version into every file and regenerates [CHANGELOG.md](CHANGELOG.md).
3. Deploy the site, push to GitHub, then run **Actions > Build desktop app**. It checks the version first and publishes the installer to Releases.

## Documents

- [AGENTS.md](AGENTS.md): code map, rules and design language, for AI assistants and new contributors
- [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md): data and feature notes
- [docs/DESKTOP-SETUP.md](docs/DESKTOP-SETUP.md): code signing and in-app updates
- [docs/SIGNPATH-APPLICATION.md](docs/SIGNPATH-APPLICATION.md): answers for the SignPath application
- [CHANGELOG.md](CHANGELOG.md) · [SECURITY.md](SECURITY.md) · [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md)

## License

Code: MIT, see [LICENSE](LICENSE). The names and logos of St. Mary's College of Meycauayan, Inc. and the Marian Computer Society (`public/Resources/`) are not covered by the MIT license; do not reuse them without permission.
Report vulnerabilities privately: see [SECURITY.md](SECURITY.md).
