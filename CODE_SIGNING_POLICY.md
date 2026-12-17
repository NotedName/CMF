# Code signing policy

Clearance Monitoring is open source (MIT). Its Windows installer is built from this public repository by GitHub Actions
(`.github/workflows/desktop.yml`) and published on the [Releases page](https://github.com/NotedName/CMF/releases).

## Status

The installer is **not signed yet**. We have applied for free code signing from the SignPath Foundation. When it is approved, this page will say so and
the statement below will apply to every release:

> Free code signing provided by [SignPath.io](https://signpath.io), certificate by [SignPath Foundation](https://signpath.org).

Until then Windows SmartScreen may show "unknown publisher". Choose **More info**, then **Run anyway**.

## What is signed

- Only the Windows installer built from this repository's source by the public workflow. Nothing built on a private computer, and no third-party binaries.
- The product name is always **Clearance Monitoring** and the version is the same in every file (`node scripts/release.js check` enforces it before each build).

## Team roles

| Role | What they do | Who |
| --- | --- | --- |
| Authors | Change the source without extra review | Repository owner [@NotedName](https://github.com/NotedName) |
| Reviewers | Review every change from people who are not committers | Repository owner [@NotedName](https://github.com/NotedName) |
| Approvers | Approve each signing request; trusted by the whole team | Repository owner [@NotedName](https://github.com/NotedName) |

All team members use multi-factor authentication for GitHub and SignPath. Add new members to this table when they join.

## Privacy

See the [Privacy Policy](https://cmf-mcs.web.app/privacy.html). The app shows the school's own data from the school's own Firebase project and sends it nowhere else.
Options that change the computer are **off by default** and only change when the person turns them on in Settings: starting with Windows and keeping the app in the system tray.
The installer can be removed in Windows Settings > Apps like any other program.

## Security problems

Report them privately, see [SECURITY.md](SECURITY.md).
