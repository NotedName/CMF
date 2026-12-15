// ==========================================================================
// WHAT'S NEW, shown in Settings > Updates.
// Every time something a person can notice is added, changed or fixed, add one short plain line to the NEWEST release
// (or start a new release at the top). Say what people can do now, not which file changed. Newest first.
// If firestore.rules changed, say so in that release so it is not forgotten when deploying.
// ==========================================================================
const APP_VERSION = '1.1.0';

const CHANGELOG = [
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
