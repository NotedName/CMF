// ==========================================================================
// WHAT'S NEW, shown in Settings > Updates.
// Every time something a person can notice is added, changed or fixed, add one short plain line to the NEWEST release
// (or start a new release at the top). Say what people can do now, not which file changed. Newest first.
// If firestore.rules changed, say so in that release so it is not forgotten when deploying.
// ==========================================================================
const APP_VERSION = '1.6.0';

const CHANGELOG = [
  {
    version: '1.6.0',
    date: '2026-12-17',
    title: 'Windows app options, update controls and a loading screen',
    changes: [
      'Windows app: new Desktop app options in Settings > Preferences. Use the Windows title bar, keep running in the system tray when closed, and start with Windows. All are off by default.',
      'Windows app: opening it no longer flashes the login screen first when you are already signed in.',
      'A loading screen with the animated logo shows while the app starts, on the web and in the Windows app.',
      'Settings > Updates: only the newest version is open, older ones fold away. New Check for updates button and a switch for update messages (on by default).',
      'Windows app: "Download update" takes you to the newest installer on GitHub.',
      'Windows app: links to other websites open in your browser instead of inside the app.',
      'New public pages: About, Download and Privacy Policy. The Privacy Policy is linked from the login page and Settings > About.',
      'Fixed: the Windows installer build stopped with "release already exists" because the version number was not updated everywhere. It now checks first and says what to fix.',
      'The new Windows options need the 1.6.0 installer from the GitHub Releases page. Everything else arrives by itself.',
    ]
  },
  {
    version: '1.5.0',
    date: '2026-12-17',
    title: 'Interactive tour and smoother windows',
    changes: [
      'The tour now points at the real buttons: click what it highlights and it moves on by itself.',
      'Only the content area scrolls, so the scrollbar starts under the top bar.',
      'Backups ask where to save the file (in browsers that support it).',
      'Windows app: opens in the middle of the screen, and the window buttons stay usable while Settings or other dialogs are open.',
    ]
  },
  {
    version: '1.4.4',
    date: '2026-12-17',
    title: 'Housekeeping',
    changes: [
      'The Windows installer is now published on the GitHub Releases page after each build.',
      'Removed an unused file that held a copy of the Firebase settings.',
    ]
  },
  {
    version: '1.4.3',
    date: '2026-12-17',
    title: 'Index file fix',
    changes: [
      'The Status Update lookup index is now part of firestore.indexes.json, so deploying no longer offers to delete it.',
    ]
  },
  {
    version: '1.4.2',
    date: '2026-12-17',
    title: 'Windows app window controls',
    changes: [
      'Windows app: new window buttons in the top bar with Full screen (also F11), Minimize, Maximize/Restore and Close, in the app\'s accent color.',
      'Windows app: remembers its size and position the next time it opens (needs the new installer).',
    ]
  },
  {
    version: '1.4.1',
    date: '2026-12-17',
    title: 'Backup reminder can be snoozed',
    changes: [
      'The backup reminder has a "Remind me in 7 days" button. Only ITC accounts ever see it. The day count in Settings stays available.',
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-16',
    title: 'Faster student list, clearance reports and backup reminders',
    changes: [
      'The Student List loads 50 students at a time and loads more as you scroll. Filters and search now look through the whole database, not just what is on screen.',
      'New Report button on Clearance Logs: pick the A.Y., semester, course and year level, then print or save it as PDF, or download it as Excel or CSV.',
      'The ITC sees a reminder when the last backup is 30 days old or more, and Settings > Data & Account shows how many days it has been. Backing up, restoring and importing students restart the count.',
      'An "Update now" message appears when a new version of the app is available.',
      'Needs firestore.rules and firestore.indexes.json deployed: firebase deploy --only firestore',
    ]
  },
  {
    version: '1.3.1',
    date: '2026-12-16',
    title: 'No empty scrolling and a built-in window bar',
    changes: [
      'Short pages no longer scroll, and the page behind Settings and other dialogs stays still.',
      'In the Windows app, the top bar is now the window title bar: drag it to move the window, with minimize, maximize and close buttons built in.',
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-16',
    title: 'Install the app',
    changes: [
      'You can now install Clearance Monitoring as an app. Open Settings > About and press Install app.',
      'A Windows desktop installer (.exe) is available from the developer.',
    ]
  },
  {
    version: '1.2.1',
    date: '2026-12-16',
    title: 'Sidebar and tab fixes',
    changes: [
      'The selected sidebar tab is now easy to see in dark mode.',
      'The Slate accent color was removed. If you had picked it, you are back on the default blue.',
      'The browser tab always says Clearance Monitoring.',
      'The school name is back next to its logo in About.',
    ]
  },
  {
    version: '1.2.0',
    date: '2026-12-16',
    title: 'Instant tab switching and account editing',
    changes: [
      'Switching tabs no longer reloads the page. The top bar and sidebar stay in place and only the page content changes.',
      'The browser Back and Forward buttons still move between tabs.',
      'Manage Accounts has a new Edit button to fix a person\'s first name, last name or School ID. The email, role and approval cannot be changed there.',
      'The About tab now shows Marian Computer Society with the app name and version.',
    ]
  },
  {
    version: '1.1.0',
    date: '2026-12-15',
    title: 'Settings, tour, backups and a smoother look',
    changes: [
      'Pressing Enter now logs you in, and submits the other forms too.',
      'New Updates tab in Settings shows what changed in each release.',
      'A short tour shows what the system does. It is skippable and can be replayed from Settings > About.',
      'New Data & Account tab: change your password, delete your account and see your activity log.',
      'The ITC can back up the whole database to a file, restore it, and delete the student list, clearance logs, programs or accounts.',
      'Deleted accounts are fully removed the next time that person tries to log in, with no Firebase console needed.',
      'New Preferences tab: choose which page opens first after you log in.',
      'Pick an accent color in Settings > Appearance. Ocean blue is still the default.',
      'The sidebar has icons. It shrinks to an icon bar on tablets and unfolded foldables, and a menu on phones.',
      'Moving between pages is smoother: no light-mode flash, and the sidebar stays put.',
      'Filters are tidier on every screen size, and the dropdown arrows no longer repeat when you click them.',
      'The login page keeps its design on small screens.',
      'Registration page title is now Manual Registration.',
      'About shows the school logo next to its name.',
      'Firestore rules changed: deploy them with firebase deploy --only firestore:rules,hosting.'
    ]
  },
  {
    version: '1.0.0',
    date: null,
    title: 'Earlier releases',
    changes: [
      'Register students by RFID or student number, and import or export the student list.',
      'Release, receive and re-release clearance forms, with a log of every form.',
      'Verify returned forms with a photo.',
      'Accounts need email verification and approval. Roles: User, Admin and ITC.'
    ]
  }
];
