// "A new version is available": the app compares the version it is running with the one on the server (changelog.js is the single
// place the version number lives). Works in the browser, the installed web app and the Windows app.
const UPDATE_CHECK_EVERY_MS = 30 * 60 * 1000;
let lastUpdateCheck = 0;

async function fetchServerVersion() {
  const response = await fetch('changelog.js', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not check for updates: ' + response.status);
  const match = /APP_VERSION\s*=\s*'([^']+)'/.exec(await response.text());
  if (!match) throw new Error('Could not read the version number from changelog.js');
  return match[1];
}

function isNewerVersion(candidate, current) {
  const a = candidate.split('.').map(Number);
  const b = current.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function showUpdateBanner(version) {
  if (document.getElementById('updateBanner')) return;
  const banner = document.createElement('div');
  banner.id = 'updateBanner';
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  banner.innerHTML =
    `<div><strong>Version ${escapeHtml(version)} is available.</strong><span>You are using ${escapeHtml(APP_VERSION)}. Update to get the latest fixes.</span></div>` +
    '<button type="button" class="btn-primary" onclick="location.reload()">Update now</button>' +
    '<button type="button" class="clear-btn" onclick="document.getElementById(\'updateBanner\').remove()">Later</button>';
  document.body.appendChild(banner);
}

async function checkForUpdate() {
  lastUpdateCheck = Date.now();
  const version = await fetchServerVersion();
  if (isNewerVersion(version, APP_VERSION)) showUpdateBanner(version);
}

function startUpdateChecks() {
  checkForUpdate();
  setInterval(checkForUpdate, UPDATE_CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastUpdateCheck > UPDATE_CHECK_EVERY_MS / 6) checkForUpdate();
  });
}
