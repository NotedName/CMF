// ==========================================================================
// shell.js - everything that must be in place BEFORE the first paint:
//   1. the saved look (theme, accent color, text size, bold, contrast) is put on <html>, so a page never flashes light
//   2. the signed-in person's role is read from this device, so the sidebar is drawn once and never rebuilt
// It is loaded in <head> of every page (a plain, blocking script). It never talks to Firebase.
// ==========================================================================

// Escape any value before putting it inside an innerHTML template.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

// ==================== APPEARANCE (stored per device) ====================
const THEMES = [
  { id: 'system', label: 'System' },
  { id: 'dark',   label: 'Dark' },
  { id: 'light',  label: 'Light' }
];

const TEXT_SIZES = [
  { id: 'small',  label: 'Small',  scale: 0.9 },
  { id: 'normal', label: 'Normal', scale: 1 },
  { id: 'large',  label: 'Large',  scale: 1.15 },
  { id: 'xlarge', label: 'Extra large', scale: 1.3 }
];

// "default" is the original blue look. The ramps themselves are in style.css ([data-accent="..."]).
const ACCENTS = [
  { id: 'default', label: 'Ocean',  color: '#22538d' },
  { id: 'teal',    label: 'Teal',   color: '#0f766e' },
  { id: 'green',   label: 'Green',  color: '#15803d' },
  { id: 'purple',  label: 'Purple', color: '#6d28d9' },
  { id: 'rose',    label: 'Rose',   color: '#be123c' },
  { id: 'orange',  label: 'Orange', color: '#c2410c' }
];

function getTheme() { return localStorage.getItem('theme') || 'system'; }
function getTextSize() { return localStorage.getItem('textSize') || 'normal'; }
// The Slate accent was removed in 1.2.1: anyone who had picked it goes back to the default blue.
if (localStorage.getItem('accent') === 'slate') localStorage.removeItem('accent');
function getAccent() { return localStorage.getItem('accent') || 'default'; }

// Puts the saved look on <html>. Safe to call again whenever a setting changes.
function applyAppearance() {
  const root = document.documentElement;
  const theme = getTheme();
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark-mode', dark);

  const size = TEXT_SIZES.find(t => t.id === getTextSize());
  if (!size) throw new Error('Unknown text size: ' + getTextSize());
  root.style.setProperty('--text-scale', size.scale);

  const accent = getAccent();
  if (!ACCENTS.some(a => a.id === accent)) throw new Error('Unknown accent color: ' + accent);
  if (accent === 'default') root.removeAttribute('data-accent'); else root.setAttribute('data-accent', accent);

  root.classList.toggle('bold-text', localStorage.getItem('boldText') === 'on');
  root.classList.toggle('high-contrast', localStorage.getItem('highContrast') === 'on');
}

// ==================== WHO IS SIGNED IN (copy kept on this device) ====================
// Only used to draw the page without waiting for Firebase. Every real check (script.js, firestore.rules) still asks the server.
const SESSION_KEY = 'cmf.session';
const ROLE_LABELS = { superadmin: 'ITC', admin: 'Admin', user: 'User' };

function readSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  const s = JSON.parse(raw);
  return ROLE_LABELS[s.role] ? s : null;
}
function saveSession(session) { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
function clearSession() { localStorage.removeItem(SESSION_KEY); }

function setRoleClass(role) {
  const root = document.documentElement;
  Object.keys(ROLE_LABELS).forEach(r => root.classList.remove('role-' + r));
  if (role) root.classList.add('role-' + role);
}

// ==================== NAVIGATION (one list drives every sidebar and the start-page choice) ====================
// Items a role is not allowed to see are never put on the page at all.
const ICONS = {
  students:     '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  registration: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
  status:       '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  logs:         '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="15" y2="16"/>',
  programs:     '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  accounts:     '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 16.5a5 5 0 0 1 9 0"/>',
  settings:     '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2.5" fill="var(--color-bg-2)"/><circle cx="15" cy="17" r="2.5" fill="var(--color-bg-2)"/>',
  chevron:      '<path d="M6 9l6 6 6-6"/>'
};

function icon(name, size = 20, extra = '') {
  return `<svg class="${extra}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

const NAV_ITEMS = [
  { id: 'students',     label: 'Student List',    href: 'home.html',              roles: ['admin', 'superadmin'] },
  { id: 'registration', label: 'Registration',    href: 'registrationPage.html',  roles: ['user', 'admin', 'superadmin'] },
  { id: 'status',       label: 'Status Update',   href: 'statusupdate.html',      roles: ['admin', 'superadmin'] },
  { id: 'logs',         label: 'Clearance Logs',  href: 'clearanceTracking.html', roles: ['admin', 'superadmin'] },
  { id: 'programs',     label: 'Manage Programs', href: 'admin.html',             roles: ['admin', 'superadmin'] },
  { id: 'accounts',     label: 'Manage Accounts', href: 'superadmin.html',        roles: ['superadmin'], pendingBadge: true }
];
const ROLE_HOME = { user: 'registrationPage.html', admin: 'home.html', superadmin: 'home.html' };

// ---- start page (Settings > Preferences). Stored on this device, per account.
const startPageKey = uid => 'cmf.startPage.' + uid;

function allowedStartPages(role) {
  return NAV_ITEMS.filter(item => item.roles.includes(role));
}

// The page to open after login: the saved choice when this role may still open it, otherwise the role's own home page.
function startPageFor(role, uid) {
  if (!ROLE_HOME[role]) throw new Error('Unknown role: ' + role);
  const saved = localStorage.getItem(startPageKey(uid));
  return allowedStartPages(role).some(item => item.href === saved) ? saved : ROLE_HOME[role];
}

function setStartPage(role, uid, href) {
  if (!allowedStartPages(role).some(item => item.href === href)) throw new Error('This role cannot open ' + href);
  localStorage.setItem(startPageKey(uid), href);
}

// ---- "accounts waiting for approval" counter on Manage Accounts (superadmin only)
const PENDING_CACHE_KEY = 'pendingAccountsCache';
const PENDING_CACHE_MS = 2 * 60 * 1000;   // reuse the count for 2 minutes instead of re-reading on every page

function applyPendingBadge(count) {
  document.querySelectorAll('.nav-badge').forEach(badge => {
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count === 0;
  });
}

function setPendingBadge(count) {
  sessionStorage.setItem(PENDING_CACHE_KEY, JSON.stringify({ count, at: Date.now() }));
  applyPendingBadge(count);
}

function readPendingCache() {
  const raw = sessionStorage.getItem(PENDING_CACHE_KEY);
  if (!raw) return null;
  const cached = JSON.parse(raw);
  return Date.now() - cached.at < PENDING_CACHE_MS ? cached.count : null;
}

// ==================== BUILDING THE SHELL ====================
function currentPageName() {
  return window.location.pathname.split('/').pop() || 'home.html';
}

function buildSidebar(role) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const page = currentPageName();
  const items = role
    ? NAV_ITEMS.filter(item => item.roles.includes(role)).map(item =>
        `<a class="nav${item.href === page ? ' active' : ''}" href="${item.href}" title="${item.label}"${item.href === page ? ' aria-current="page"' : ''} data-nav="${item.id}">` +
          icon(item.id, 20, 'nav-icon') + `<span class="nav-label">${item.label}</span>` +
          (item.pendingBadge ? '<span class="nav-badge" title="Accounts waiting for approval" hidden></span>' : '') +
        '</a>').join('')
    : '<div class="nav-skeleton"></div>'.repeat(4);
  sidebar.innerHTML = items +
    '<div class="sidebar-spacer"></div>' +
    '<div class="sidebar-footer">© 2026 Clearance Monitoring.</div>';
  const cached = readPendingCache();
  if (cached !== null) applyPendingBadge(cached);
}

function buildTopBar(session) {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;
  const isAppPage = !!document.querySelector('.main-wrapper');
  topbar.innerHTML =
    '<div class="topbar-left">' +
      '<button type="button" class="hamburger" aria-label="Open menu" aria-expanded="false" onclick="toggleMobileMenu()"><span></span><span></span><span></span></button>' +
      '<div class="brand">' +
        '<img src="Resources/smcmilogoonly.png" alt="St. Mary\'s College of Meycauayan, Inc." class="school-mark">' +
        '<img src="Resources/logo-icon.svg" alt="" class="brand-mark is-light">' +
        '<img src="Resources/logo-icon-dark.svg" alt="" class="brand-mark is-dark">' +
        '<span class="brand-name">Clearance Monitoring</span>' +
      '</div>' +
    '</div>' +
    '<div class="topbar-right">' +
      (isAppPage
        ? '<div class="account">' +
            '<button type="button" id="accountButton" class="account-btn" aria-haspopup="menu" aria-expanded="false" onclick="toggleAccountMenu(event)">' +
              `<span id="accountName" class="account-name">${session ? escapeHtml(session.lastName) : ''}</span>` + icon('chevron', 14) +
            '</button>' +
            '<div id="accountMenu" class="account-menu" role="menu" hidden>' +
              `<div id="accountRole" class="account-menu-role">${session ? ROLE_LABELS[session.role] : ''}</div>` +
              '<button type="button" role="menuitem" class="account-menu-item" onclick="closeAccountMenu(); logout()">Log out</button>' +
            '</div>' +
          '</div>'
        : '') +
      '<button type="button" id="settingsButton" class="icon-btn" aria-label="Settings" title="Settings" onclick="showSettings()">' + icon('settings', 18) + '</button>' +
    '</div>';
}

// Called once, right after the empty #topbar and #sidebar in each app page, so both are complete before the first paint.
function buildShell() {
  const session = readSession();
  buildTopBar(session);
  buildSidebar(session ? session.role : null);
  if (!document.querySelector('.menu-overlay')) {
    const overlay = document.createElement('div');
    overlay.className = 'menu-overlay';
    overlay.onclick = closeMobileMenu;
    document.body.appendChild(overlay);
  }
}

// After the server confirms who is signed in. Redraws the sidebar only when the cached role was wrong.
function updateShellForProfile(profile, uid) {
  const cached = readSession();
  saveSession({ uid, role: profile.role, lastName: profile.lastName });
  setRoleClass(profile.role);
  if (!cached || cached.role !== profile.role) buildSidebar(profile.role);
  document.getElementById('accountName').textContent = profile.lastName;
  document.getElementById('accountRole').textContent = ROLE_LABELS[profile.role];
}

// ---- account menu and mobile menu
function toggleAccountMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById('accountMenu');
  const open = menu.hidden;
  menu.hidden = !open;
  document.getElementById('accountButton').setAttribute('aria-expanded', String(open));
}

function closeAccountMenu() {
  const menu = document.getElementById('accountMenu');
  if (!menu) return;
  menu.hidden = true;
  document.getElementById('accountButton').setAttribute('aria-expanded', 'false');
}

function toggleMobileMenu() {
  const open = document.getElementById('sidebar').classList.toggle('mobile-open');
  document.querySelector('.menu-overlay').classList.toggle('active', open);
  document.querySelector('.hamburger').setAttribute('aria-expanded', String(open));
}

function closeMobileMenu() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  sidebar.classList.remove('mobile-open');
  document.querySelector('.menu-overlay').classList.remove('active');
  document.querySelector('.hamburger').setAttribute('aria-expanded', 'false');
}

document.addEventListener('click', closeAccountMenu);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeAccountMenu();
  if (document.getElementById('sidebar')) closeMobileMenu();
});

// ==================== DESKTOP APP SETTINGS (Windows .exe, stored on this device) ====================
const IN_DESKTOP_APP = !!window.__TAURI__;
const SYSTEM_TITLE_BAR_KEY = 'cmf.systemTitleBar';
const CLOSE_TO_TRAY_KEY = 'cmf.closeToTray';
const REPO_URL = 'https://github.com/NotedName/CMF';
const useSystemTitleBar = () => IN_DESKTOP_APP && localStorage.getItem(SYSTEM_TITLE_BAR_KEY) === 'on';
const closeToTrayOn = () => IN_DESKTOP_APP && localStorage.getItem(CLOSE_TO_TRAY_KEY) === 'on';

// ==================== FIRST PAINT ====================
applyAppearance();
const sessionAtStart = readSession();
if (sessionAtStart) setRoleClass(sessionAtStart.role);

// ==================== LOADING SCREEN ====================
// Every page except the public ones (<html data-static>) starts behind a loading screen with the animated logo.
// script.js / router.js call hideSplash() once the page is ready. An error before that is shown on the screen instead of leaving it spinning.
// The logo is the one in Resources/logo-icon.svg, drawn in white so it can be animated (style.css: .sp-*).
const SPLASH_HTML =
  '<div class="splash-inner">' +
    '<svg class="splash-logo" viewBox="590 130 1020 1180" aria-hidden="true">' +
      '<defs><mask id="splashMask" maskUnits="userSpaceOnUse" x="590" y="130" width="1020" height="1180">' +
        '<rect x="590" y="130" width="1020" height="1180" fill="#fff"/><rect x="868" y="275" width="199" height="70" fill="#000"/>' +
        '<path d="M 1362 752 L 1559 818 L 1559 930 C 1559 1075 1470 1165 1362 1215 C 1254 1165 1165 1075 1165 930 L 1165 818 Z" fill="#000" stroke="#000" stroke-width="112" stroke-linejoin="round"/>' +
      '</mask></defs>' +
      '<g mask="url(#splashMask)" fill="none" stroke="#fff">' +
        '<rect class="sp-board" pathLength="1" x="639" y="310" width="659" height="948" rx="22" stroke-width="64"/>' +
        '<g stroke-width="66" stroke-linecap="round" class="sp-lines">' +
          '<path d="M 771 545 H 1165"/><path d="M 771 680 H 1165"/><path d="M 771 817 H 1165"/><path d="M 771 951 H 1165"/>' +
          '<path d="M 771 1088 H 902"/><path d="M 1036 1088 H 1165"/>' +
        '</g>' +
        '<path class="sp-clip" d="M 839 210 L 872 210 C 895 165 930 143 968 143 C 1006 143 1041 165 1064 210 L 1099 210 Q 1133 210 1133 244 L 1133 376 Q 1133 410 1099 410 L 839 410 Q 805 410 805 376 L 805 244 Q 805 210 839 210 Z M 868 275 L 935 275 C 940 235 952 208 968 208 C 984 208 996 235 1001 275 L 1067 275 L 1067 345 L 868 345 Z" fill="#fff" fill-rule="evenodd" stroke="none"/>' +
      '</g>' +
      '<path class="sp-shield" pathLength="1" d="M 1362 752 L 1559 818 L 1559 930 C 1559 1075 1470 1165 1362 1215 C 1254 1165 1165 1075 1165 930 L 1165 818 Z" fill="none" stroke="#65d0e0" stroke-width="66" stroke-linejoin="round"/>' +
      '<path class="sp-check" pathLength="1" d="M 1288 968 L 1326 1018 L 1438 943" fill="none" stroke="#65d0e0" stroke-width="62" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>' +
    '<div class="splash-name">Clearance Monitoring</div>' +
    '<div id="splashStatus" class="splash-status"></div>' +
  '</div>';

let splashSlowTimer = null;

function showSplash() {
  const splash = document.createElement('div');
  splash.id = 'splash';
  splash.setAttribute('role', 'status');
  splash.setAttribute('aria-label', 'Loading Clearance Monitoring');
  splash.innerHTML = SPLASH_HTML;
  document.documentElement.appendChild(splash);   // <body> does not exist yet; this is drawn on the very first frame
  splashSlowTimer = setTimeout(() => setSplashStatus('Still loading. Check your internet connection.'), 10000);
}

function setSplashStatus(text, reload = false) {
  const status = document.getElementById('splashStatus');
  if (!status) return;
  status.textContent = text;
  if (reload) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Try again';
    button.onclick = () => location.reload();
    status.append(button);
  }
}

function hideSplash() {
  clearTimeout(splashSlowTimer);
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.classList.add('splash-hide');
  setTimeout(() => splash.remove(), 300);
}

function failSplash(message) {
  clearTimeout(splashSlowTimer);
  if (document.getElementById('splash')) setSplashStatus('Could not load the app. ' + message, true);
}

if (!document.documentElement.hasAttribute('data-static')) {
  showSplash();
  window.addEventListener('error', event => failSplash(event.message));
  window.addEventListener('unhandledrejection', event => failSplash(event.reason && event.reason.message ? event.reason.message : String(event.reason)));
}

// Already signed in on this device: go straight to the start page, so the login screen is never drawn first.
// (script.js still checks with the server; a stale copy is cleared there and the person lands back here, signed out.)
if (/^\/(index\.html)?$/.test(location.pathname)) {
  const savedSession = readSession();
  if (savedSession) location.replace(startPageFor(savedSession.role, savedSession.uid));
}

// No colour or size transitions while the page is first drawn; they are switched on after the first frames.
if (IN_DESKTOP_APP && !useSystemTitleBar()) document.documentElement.classList.add('desktop-app');   // the Windows app draws its own title bar
document.documentElement.classList.add('no-anim');
document.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('no-anim')));
});

// "System" follows the device when it flips between light and dark while the app is open.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyAppearance);

// ==================== DESKTOP APP WINDOW (Windows .exe) ====================
// By default the .exe has no native title bar (decorations are off in tauri.conf.json), so the top bar is the title bar:
// it drags the window and carries the minimize / maximize / close buttons. On the login page, which has no top bar, they float.
// Settings > Preferences > "Use the Windows title bar" switches to the normal Windows one and removes these buttons.
const WINDOW_ICONS = {
  fullscreen: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M1 4.5V1h3.5M7.5 1H11v3.5M11 7.5V11H7.5M4.5 11H1V7.5"/></svg>',
  exitFullscreen: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M4.5 1v3.5H1M11 4.5H7.5V1M7.5 11V7.5H11M1 7.5h3.5V11"/></svg>',
  minimize: '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M1.5 6h9" stroke="currentColor"/></svg>',
  maximize: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><rect x="1.5" y="1.5" width="9" height="9" rx="1.5"/></svg>',
  restore: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><rect x="1.5" y="3.5" width="7" height="7" rx="1.5"/><path d="M3.5 3.5v-1a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1"/></svg>',
  close: '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor"/></svg>'
};

let windowControls = null;   // the custom window buttons, null while the Windows title bar is in use

function windowButtons(appWindow) {
  const controls = document.createElement('div');
  controls.className = 'window-controls';
  const button = (action, label, extraClass = '') =>
    `<button type="button" class="window-control ${extraClass}" aria-label="${label}" title="${label}" data-action="${action}"></button>`;
  controls.innerHTML = button('fullscreen', 'Full screen (F11)') + button('minimize', 'Minimize') + button('maximize', 'Maximize') + button('close', 'Close', 'window-close');

  const actions = {
    fullscreen: toggleFullscreen,
    minimize: () => appWindow.minimize(),
    maximize: async () => { await appWindow.toggleMaximize(); await syncWindowState(); },
    close: () => appWindow.close()   // hides to the tray instead when that setting is on (src-tauri/src/lib.rs)
  };
  controls.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (target) actions[target.dataset.action]();
  });
  return controls;
}

// The icons follow the window: maximize turns into restore, full screen into exit full screen.
async function syncWindowState() {
  if (!windowControls) return;
  const appWindow = window.__TAURI__.window.getCurrentWindow();
  const [maximized, fullscreen] = await Promise.all([appWindow.isMaximized(), appWindow.isFullscreen()]);
  const draw = (action, iconName, label) => {
    const el = windowControls.querySelector(`[data-action="${action}"]`);
    el.innerHTML = WINDOW_ICONS[iconName];
    el.setAttribute('aria-label', label);
    el.title = label;
  };
  draw('fullscreen', fullscreen ? 'exitFullscreen' : 'fullscreen', fullscreen ? 'Exit full screen (F11)' : 'Full screen (F11)');
  draw('maximize', maximized ? 'restore' : 'maximize', maximized ? 'Restore' : 'Maximize');
  draw('minimize', 'minimize', 'Minimize');
  draw('close', 'close', 'Close');
}

async function toggleFullscreen() {
  const appWindow = window.__TAURI__.window.getCurrentWindow();
  await appWindow.setFullscreen(!(await appWindow.isFullscreen()));
  await syncWindowState();
}

// Puts the window in the mode chosen in Settings: the app's own title bar (default) or the Windows one.
async function applyWindowMode() {
  const appWindow = window.__TAURI__.window.getCurrentWindow();
  const system = useSystemTitleBar();
  document.documentElement.classList.toggle('desktop-app', !system);
  document.querySelectorAll('.window-controls, .window-drag').forEach(el => el.remove());
  document.querySelectorAll('[data-tauri-drag-region]').forEach(el => el.removeAttribute('data-tauri-drag-region'));
  windowControls = null;

  if (!system) {
    windowControls = windowButtons(appWindow);
    const topbar = document.getElementById('topbar');
    if (topbar) {
      topbar.setAttribute('data-tauri-drag-region', '');
      topbar.querySelectorAll('.topbar-left, .brand, .brand *').forEach(el => el.setAttribute('data-tauri-drag-region', ''));
      topbar.appendChild(windowControls);
    } else {
      windowControls.classList.add('window-controls-floating');
      const drag = document.createElement('div');
      drag.className = 'window-drag';
      drag.setAttribute('data-tauri-drag-region', '');
      document.body.append(drag, windowControls);
    }
    await syncWindowState();
  }
  await appWindow.setDecorations(system);
}

async function setSystemTitleBar(on) {
  localStorage.setItem(SYSTEM_TITLE_BAR_KEY, on ? 'on' : 'off');
  await applyWindowMode();
}

// The close button hides the window into the system tray (Rust keeps the flag, see src-tauri/src/lib.rs).
async function setCloseToTray(on) {
  await window.__TAURI__.core.invoke('set_close_to_tray', { enabled: on });
  localStorage.setItem(CLOSE_TO_TRAY_KEY, on ? 'on' : 'off');
}

// Start with Windows. Windows itself remembers this, so it is asked, never copied into localStorage.
const isAutostartOn = () => window.__TAURI__.autostart.isEnabled();
const setAutostart = on => on ? window.__TAURI__.autostart.enable() : window.__TAURI__.autostart.disable();

// Links to other sites, and links meant for a new tab, open in the browser. Inside the app window they would replace the app.
function openInBrowser(url) {
  return window.__TAURI__.opener.openUrl(url);
}

function setupDesktopWindow() {
  if (!IN_DESKTOP_APP) return;
  document.addEventListener('keydown', event => {
    if (event.key === 'F11') {
      event.preventDefault();
      toggleFullscreen();
    }
  });
  let resizeTimer;
  window.addEventListener('resize', () => {   // also catches maximizing by double-clicking the bar or snapping
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncWindowState, 120);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (link.target !== '_blank' && url.origin === location.origin) return;
    event.preventDefault();
    openInBrowser(url.href);
  });

  applyWindowMode();
  window.__TAURI__.core.invoke('set_close_to_tray', { enabled: closeToTrayOn() });   // Rust forgets it between launches
}

document.addEventListener('DOMContentLoaded', setupDesktopWindow);
