// ==========================================================================
// The Settings dialog: Appearance, Preferences, Data & Account, Updates, About.
// It only draws screens and calls functions from shell.js, data-tools.js, activity.js, changelog.js and tour.js.
// Needs script.js (currentProfile, currentUserRole, showMessageModal, friendlyError, renderCredits).
// ==========================================================================
const SETTINGS_TABS = [
  { id: 'appearance',  label: 'Appearance',     needsAccount: false },
  { id: 'preferences', label: 'Preferences',    needsAccount: true },
  { id: 'data',        label: 'Data & Account', needsAccount: true },
  { id: 'updates',     label: 'Updates',        needsAccount: false },
  { id: 'about',       label: 'About',          needsAccount: false }
];
const ACTIVITY_PAGE = 30;
let activeSettingsTab = 'appearance';
let activityShown = ACTIVITY_PAGE;

function showSettings(tab = 'appearance') {
  let modal = document.getElementById('settingsModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'settingsModal';
    modal.className = 'modal';
    modal.addEventListener('click', e => { if (e.target === modal) closeSettings(); });
    modal.innerHTML =
      '<div class="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">' +
        '<div class="settings-head"><h3 id="settingsTitle">Settings</h3>' +
          '<button type="button" class="settings-close" aria-label="Close" onclick="closeSettings()">&times;</button></div>' +
        '<div class="settings-body"><nav id="settingsNav" class="settings-nav"></nav><div id="settingsPanel" class="settings-panel"></div></div>' +
        '<button type="button" class="settings-done" onclick="closeSettings()">Done</button>' +
      '</div>';
    document.body.appendChild(modal);
  }
  activeSettingsTab = tab;
  renderSettingsPanel();
  modal.style.display = 'flex';
}

function closeSettings() {
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'none';
}

function selectSettingsTab(tab) {
  activeSettingsTab = tab;
  activityShown = ACTIVITY_PAGE;
  renderSettingsPanel();
  document.getElementById('settingsPanel').scrollTop = 0;
}

// The profile arrives after the dialog may already be open.
function refreshSettingsIfOpen() {
  const modal = document.getElementById('settingsModal');
  if (modal && modal.style.display === 'flex') renderSettingsPanel();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.getElementById('askDialog')) closeSettings();
});

function renderSettingsPanel() {
  const tabs = SETTINGS_TABS.filter(t => !t.needsAccount || currentProfile);
  document.getElementById('settingsNav').innerHTML = tabs.map(t =>
    `<button type="button" data-tab="${t.id}" class="settings-tab${t.id === activeSettingsTab ? ' active' : ''}" onclick="selectSettingsTab('${t.id}')">${t.label}</button>`).join('');
  const panel = document.getElementById('settingsPanel');
  if (!tabs.some(t => t.id === activeSettingsTab)) {
    panel.innerHTML = '<p class="settings-hint">Loading your account...</p>';
    return;
  }
  const render = { appearance: renderAppearance, preferences: renderPreferences, data: renderDataAccount, updates: renderUpdates, about: renderAbout }[activeSettingsTab];
  panel.innerHTML = render();
  if (activeSettingsTab === 'about') loadCredits();
  if (activeSettingsTab === 'data') showActivity();
}

// ==================== APPEARANCE ====================
function setTheme(theme) { localStorage.setItem('theme', theme); applyAppearance(); renderSettingsPanel(); }
function setTextSize(id) { localStorage.setItem('textSize', id); applyAppearance(); renderSettingsPanel(); }
function setAccent(id) { localStorage.setItem('accent', id); applyAppearance(); renderSettingsPanel(); }
function toggleAppearanceOption(key) {
  localStorage.setItem(key, localStorage.getItem(key) === 'on' ? 'off' : 'on');
  applyAppearance();
  renderSettingsPanel();
}

function renderAppearance() {
  const theme = getTheme();
  const dark = document.documentElement.classList.contains('dark-mode');
  const accent = getAccent();
  return '<h4 class="settings-heading">Theme <span>(this device)</span></h4>' +
    '<div class="theme-options">' +
      THEMES.map(t => `<button type="button" class="theme-option${t.id === theme ? ' active' : ''}" onclick="setTheme('${t.id}')">${t.label}</button>`).join('') +
    '</div>' +
    (theme === 'system' ? `<p class="settings-hint">Follows your device: currently ${dark ? 'dark' : 'light'}.</p>` : '') +
    '<h4 class="settings-heading">Accent color <span>(this device)</span></h4>' +
    '<div class="accent-options" role="radiogroup" aria-label="Accent color">' +
      ACCENTS.map(a => `<button type="button" role="radio" aria-checked="${a.id === accent}" class="accent-option${a.id === accent ? ' active' : ''}" onclick="setAccent('${a.id}')">` +
        `<span class="accent-swatch" style="background:${a.color}"></span><span>${a.label}</span></button>`).join('') +
    '</div>' +
    '<h4 class="settings-heading">Text size <span>(this device)</span></h4>' +
    '<div class="theme-options text-size-options">' +
      TEXT_SIZES.map(t => `<button type="button" class="theme-option${t.id === getTextSize() ? ' active' : ''}" onclick="setTextSize('${t.id}')">${t.label}</button>`).join('') +
    '</div>' +
    '<h4 class="settings-heading">Display <span>(this device)</span></h4>' +
    [
      ['boldText', 'Bold text', 'Makes all text heavier and easier to read.'],
      ['highContrast', 'High contrast', 'Stronger text, borders and buttons.']
    ].map(([key, label, hint]) => {
      const on = localStorage.getItem(key) === 'on';
      return `<div class="switch-row"><div><div class="switch-label">${label}</div><div class="switch-hint">${hint}</div></div>` +
        `<button type="button" role="switch" aria-checked="${on}" aria-label="${label}" class="switch${on ? ' on' : ''}" onclick="toggleAppearanceOption('${key}')"></button></div>`;
    }).join('');
}

// ==================== PREFERENCES ====================
function chooseStartPage(href) {
  setStartPage(currentProfile.role, currentProfile.uid, href);
  renderSettingsPanel();
}

function renderPreferences() {
  const role = currentProfile.role;
  const current = startPageFor(role, currentProfile.uid);
  return '<h4 class="settings-heading">Start page <span>(this device)</span></h4>' +
    '<p class="settings-hint settings-hint-top">The page that opens first after you log in.</p>' +
    '<div class="pref-list" role="radiogroup" aria-label="Start page">' +
      allowedStartPages(role).map(item => `<button type="button" role="radio" aria-checked="${item.href === current}" class="pref-option${item.href === current ? ' active' : ''}" onclick="chooseStartPage('${item.href}')">` +
        icon(item.id, 20) + `<span>${item.label}</span></button>`).join('') +
    '</div>' +
    (allowedStartPages(role).length === 1 ? '<p class="settings-hint">Your role can open only this page.</p>' : '') +
    (IN_DESKTOP_APP ? renderDesktopOptions() : '');
}

// ---- A switch row. handler is the onclick code; it finds its own button through event.currentTarget.
function switchRow(label, hint, on, handler, id = '') {
  return `<div class="switch-row"><div><div class="switch-label">${label}</div><div class="switch-hint">${hint}</div></div>` +
    `<button type="button"${id ? ` id="${id}"` : ''} role="switch" aria-checked="${on}" aria-label="${label}" class="switch${on ? ' on' : ''}" onclick="${handler}"></button></div>`;
}

// ---- Windows app options (this device). Only drawn inside the .exe. All off by default.
function renderDesktopOptions() {
  loadAutostartSwitch();
  return '<h4 class="settings-heading">Desktop app <span>(this device)</span></h4>' +
    switchRow('Use the Windows title bar', 'Shows the standard Windows title bar instead of the app\'s own window buttons.', useSystemTitleBar(), 'toggleDesktopOption(event, \'titleBar\')') +
    switchRow('Keep running in the system tray when closed', 'The close button hides the app next to the clock instead of quitting. Right-click its tray icon and choose Quit to exit.', closeToTrayOn(), 'toggleDesktopOption(event, \'tray\')') +
    switchRow('Start with Windows', 'Opens the app when you sign in to Windows.', false, 'toggleDesktopOption(event, \'autostart\')', 'autostartSwitch');
}

// Windows keeps the real value of "Start with Windows", so its switch is filled in after Windows answers.
async function loadAutostartSwitch() {
  const on = await isAutostartOn();
  const button = document.getElementById('autostartSwitch');
  if (!button) return;
  button.classList.toggle('on', on);
  button.setAttribute('aria-checked', String(on));
}

async function toggleDesktopOption(event, option) {
  const button = event.currentTarget;
  const turnOn = button.getAttribute('aria-checked') !== 'true';
  const change = { titleBar: setSystemTitleBar, tray: setCloseToTray, autostart: setAutostart }[option];
  button.disabled = true;
  try {
    await change(turnOn);
    button.classList.toggle('on', turnOn);
    button.setAttribute('aria-checked', String(turnOn));
  } catch (err) {
    showMessageModal('Could not change this option: ' + (err.message || err));
  } finally {
    button.disabled = false;
  }
}

// ==================== UPDATES ====================
// Only the newest release is open; older ones fold away (native <details>, no code needed).
function renderUpdates() {
  return '<h4 class="settings-heading">Updates</h4>' +
    `<p class="settings-hint settings-hint-top">You are on version ${APP_VERSION}.</p>` +
    '<div class="update-check"><button type="button" id="checkUpdatesButton" class="export-btn" onclick="checkUpdatesFromSettings()">Check for updates</button>' +
      '<span id="updateCheckResult" class="update-check-result" role="status"></span></div>' +
    switchRow('Update notifications', 'Show a message when a new version is available.', updateNoticesOn(), 'toggleUpdateNotices()') +
    '<h4 class="settings-heading">What\'s new</h4>' +
    CHANGELOG.map((r, i) =>
      `<details class="release${i === 0 ? ' latest' : ''}"${i === 0 ? ' open' : ''}><summary>` +
        '<div><div class="release-head">' + `<span class="release-version">v${escapeHtml(r.version)}</span>` +
        (r.date ? `<span class="release-date">${escapeHtml(r.date)}</span>` : '') + '</div>' +
        `<div class="release-title">${escapeHtml(r.title)}</div></div></summary>` +
        `<ul>${r.changes.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul></details>`).join('');
}

function toggleUpdateNotices() {
  setUpdateNotices(!updateNoticesOn());
  renderSettingsPanel();
}

async function checkUpdatesFromSettings() {
  const button = document.getElementById('checkUpdatesButton');
  const result = document.getElementById('updateCheckResult');
  button.disabled = true;
  result.textContent = 'Checking...';
  try {
    const version = await fetchServerVersion();
    if (isNewerVersion(version, APP_VERSION)) {
      result.innerHTML = `Version ${escapeHtml(version)} is available. <button type="button" class="btn-primary update-inline" onclick="applyUpdate()">${updateActionLabel()}</button>`;
    } else {
      result.textContent = `You have the latest version (${APP_VERSION}).`;
    }
  } catch (err) {
    result.textContent = err.message;
  } finally {
    button.disabled = false;
  }
}

// ==================== ABOUT ====================
// credits.txt format, one person per line:   Role : Name
// A role listed on several lines is grouped together. A line starting with "Copyright" is shown last.
function renderCredits(container, text) {
  const groups = new Map();
  let copyright = '';

  text.split(/\r?\n/).map(line => line.trim()).forEach(line => {
    if (!line || /^[-=\s]+$/.test(line) || /^credits$/i.test(line)) return;
    if (/^copyright/i.test(line)) { copyright = line; return; }
    const colon = line.indexOf(':');
    if (colon === -1) return;
    const role = line.slice(0, colon).trim();
    const name = line.slice(colon + 1).trim();
    if (!role || !name) return;
    if (!groups.has(role)) groups.set(role, []);
    groups.get(role).push(name);
  });

  container.textContent = '';
  groups.forEach((names, role) => {
    const roleEl = document.createElement('div');
    roleEl.className = 'credits-role';
    roleEl.textContent = role;
    container.appendChild(roleEl);
    names.forEach(name => {
      const nameEl = document.createElement('div');
      nameEl.className = 'credits-name';
      nameEl.textContent = name;
      container.appendChild(nameEl);
    });
  });
  if (copyright) {
    const copyEl = document.createElement('div');
    copyEl.className = 'credits-copy';
    copyEl.textContent = copyright;
    container.appendChild(copyEl);
  }
}

async function loadCredits() {
  const body = document.getElementById('creditsBody');
  const response = await fetch('credits.txt', { cache: 'no-cache' });
  if (!response.ok) throw new Error('credits.txt: HTTP ' + response.status);
  renderCredits(body, await response.text());
}

function replayTour() {
  closeSettings();
  showTour(currentProfile, true);
}

// Install as an app. The button only exists when the browser says it can install; iPhone and iPad have no button, so they get the steps.
function renderInstall() {
  if (isInstalledApp()) return '';
  if (canPromptInstall()) {
    return '<p><button type="button" class="btn-primary" onclick="installApp()">Install app</button></p>' +
      '<p class="settings-hint">Opens in its own window, like a desktop app, with a shortcut on your device.</p>';
  }
  if (isIosDevice()) {
    return '<p class="settings-hint">To install on iPhone or iPad: tap Share, then Add to Home Screen.</p>';
  }
  return '';
}

async function installApp() {
  try {
    await promptInstall();
  } catch (err) {
    showMessageModal('Could not install the app: ' + err.message);
  }
}

window.addEventListener('cmf-install-change', () => refreshSettingsIfOpen());

function renderAbout() {
  return '<h4 class="settings-heading">About</h4>' +
    '<div class="about-head">' +
      '<img src="Resources/mcslogo.png" alt="Marian Computer Society logo" class="about-logo">' +
      '<div><p class="settings-about-name">Marian Computer Society</p><p class="about-by">Clearance Monitoring | Version ' + APP_VERSION + '</p></div>' +
    '</div>' +
    '<div class="about-school">' +
      '<img src="Resources/smcmilogoonly.png" alt="St. Mary\'s College of Meycauayan, Inc. logo" class="about-logo about-school-logo">' +
      '<div><p class="settings-about-name">St. Mary\'s College of Meycauayan, Inc.</p></div>' +
    '</div>' +
    '<p class="about-desc">Clearance Monitoring keeps track of student clearance forms from release to return and verification. ' +
    'Staff can manage student records and programs, update clearance statuses, and confirm returned forms with a photo, all in one place.</p>' +
    '<p class="about-links">' +
      [['Privacy Policy', 'privacy.html'], ['Homepage', 'about.html'], ['Download', 'download.html'], ['Source code', REPO_URL], ['License', REPO_URL + '/blob/main/LICENSE']]
        .map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`).join(' · ') + '</p>' +
    renderInstall() +
    (currentProfile ? '<p><button type="button" class="export-btn" onclick="replayTour()">Take the tour again</button></p>' : '') +
    '<p class="settings-hint">Need help? Please contact the system developer for assistance.</p>' +
    '<h4 class="settings-heading">Credits</h4><div id="creditsBody" class="credits-body">Loading...</div>';
}

// ==================== ASK DIALOG (typed confirmation / password) ====================
// Resolves to null when cancelled, otherwise { password }. phrase: the text the person must type. password: ask for it.
function askConfirm({ title, message, phrase, password, actionLabel, danger = true }) {
  return new Promise(resolve => {
    const modal = document.createElement('div');
    modal.id = 'askDialog';
    modal.className = 'modal';
    modal.style.zIndex = 2100;
    modal.setAttribute('data-enter', 'askOk');
    modal.innerHTML =
      '<div class="modal-content" role="alertdialog" aria-modal="true" aria-labelledby="askTitle">' +
        `<h3 id="askTitle">${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p>` +
        (phrase ? `<div class="field"><label for="askPhrase">Type <b>${escapeHtml(phrase)}</b> to continue</label><input type="text" id="askPhrase" placeholder="${escapeHtml(phrase)}" autocomplete="off" spellcheck="false"></div>` : '') +
        (password ? '<div class="field"><label for="askPassword">Your password</label><input type="password" id="askPassword" placeholder="Current password" autocomplete="current-password"></div>' : '') +
        `<div class="button-group"><button type="button" id="askOk" class="${danger ? 'delete-btn' : 'btn-primary'}" disabled>${escapeHtml(actionLabel)}</button>` +
        '<button type="button" id="askCancel" class="clear-btn">Cancel</button></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.style.display = 'flex';
    const ok = modal.querySelector('#askOk');
    const phraseEl = modal.querySelector('#askPhrase');
    const passEl = modal.querySelector('#askPassword');
    const ready = () => { ok.disabled = (phrase && phraseEl.value.trim() !== phrase) || (password && !passEl.value); };
    modal.addEventListener('input', ready);
    ready();
    const close = value => { document.removeEventListener('keydown', onKey, true); modal.remove(); resolve(value); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    document.addEventListener('keydown', onKey, true);
    ok.onclick = () => close({ password: passEl ? passEl.value : '' });
    modal.querySelector('#askCancel').onclick = () => close(null);
    (phraseEl || passEl || ok).focus();
  });
}

function authErrorText(err) {
  if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') return 'That password is not correct.';
  if (err.code === 'auth/too-many-requests') return 'Too many attempts. Wait a few minutes and try again.';
  if (err.code === 'auth/weak-password') return 'Use at least 8 characters for the new password.';
  return friendlyError(err);
}

// ==================== DATA & ACCOUNT ====================
function setDataStatus(text) {
  const el = document.getElementById('dataStatus');
  if (el) el.textContent = text;
}

function renderDataAccount() {
  const p = currentProfile;
  const isIta = p.role === 'superadmin';
  const rows = [['Name', `${p.firstName} ${p.lastName}`], ['School ID', p.schoolId], ['Email', p.email], ['Role', ROLE_LABELS[p.role]]];
  return '<h4 class="settings-heading">Account</h4><dl class="settings-list">' +
      rows.map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join('') + '</dl>' +

    '<h4 class="settings-heading">Change password</h4>' +
    '<div class="settings-form" data-enter="pwSaveBtn">' +
      '<div id="pwError" class="form-alert" role="alert" hidden></div>' +
      '<div class="field"><label for="pwCurrent">Current password</label><input type="password" id="pwCurrent" placeholder="Current password" autocomplete="current-password"></div>' +
      '<div class="field"><label for="pwNew">New password</label><input type="password" id="pwNew" placeholder="At least 8 characters" autocomplete="new-password"></div>' +
      '<div class="field"><label for="pwConfirm">Confirm new password</label><input type="password" id="pwConfirm" placeholder="Re-enter the new password" autocomplete="new-password"></div>' +
      '<button type="button" id="pwSaveBtn" class="btn-primary" onclick="submitPasswordChange()">Change password</button>' +
    '</div>' +

    '<h4 class="settings-heading">Activity log</h4>' +
    '<p class="settings-hint settings-hint-top">What you did in the system. It cannot be edited or deleted.</p>' +
    '<ul id="activityList" class="activity-list"><li class="activity-empty">Loading...</li></ul>' +
    '<button type="button" id="activityMore" class="clear-btn" hidden onclick="showMoreActivity()">Show more</button>' +

    (isIta ? renderDatabaseTools() : '') +

    '<h4 class="settings-heading danger-heading">Delete my account</h4>' +
    (isIta
      ? '<p class="settings-hint settings-hint-top">An ITC account cannot delete itself. Ask another ITC account to remove it in Manage Accounts.</p>'
      : '<p class="settings-hint settings-hint-top">Removes your profile and sign-in. Your activity log is kept. This cannot be undone.</p>' +
        '<button type="button" class="delete-btn" onclick="startDeleteOwnAccount()">Delete my account</button>');
}

function renderDatabaseTools() {
  const wipe = (key, label, hint) => `<div class="data-row"><div><div class="switch-label">${label}</div><div class="switch-hint">${hint}</div></div>` +
    `<button type="button" class="delete-btn" onclick="startWipe('${key}')">Delete</button></div>`;
  return '<h4 class="settings-heading">Database <span>(ITC only)</span></h4>' +
    renderBackupStatus() +
    '<div id="dataStatus" class="data-status" role="status" aria-live="polite"></div>' +
    '<div class="data-row"><div><div class="switch-label">Back up</div><div class="switch-hint">Save everything to one file: students, clearance logs, photos, programs and accounts.</div></div>' +
      '<button type="button" class="export-btn" onclick="startBackup()">Back up</button></div>' +
    '<div class="data-row"><div><div class="switch-label">Restore</div><div class="switch-hint">Add what is missing from a backup file. Nothing that exists is changed or deleted.</div></div>' +
      '<button type="button" class="export-btn" onclick="document.getElementById(\'restoreFile\').click()">Restore</button>' +
      '<input type="file" id="restoreFile" accept=".json,application/json" hidden onchange="startRestore(this)"></div>' +
    '<h4 class="settings-heading danger-heading">Delete data</h4>' +
    '<p class="settings-hint settings-hint-top">Back up first. Deleting cannot be undone.</p>' +
    wipe('students', 'Student list', 'Deletes every registered student.') +
    wipe('logs', 'Clearance logs', 'Deletes every log and its verification photo.') +
    wipe('programs', 'Programs', 'Deletes every program.') +
    wipe('accounts', 'Accounts', 'Deletes all Admin and User accounts. ITC accounts are kept.') +
    wipe('all', 'Everything above', 'Deletes the student list, logs, programs and accounts.');
}

// ---- password
async function submitPasswordChange() {
  const error = document.getElementById('pwError');
  const current = document.getElementById('pwCurrent').value;
  const next = document.getElementById('pwNew').value;
  const confirm = document.getElementById('pwConfirm').value;
  const fail = text => { error.textContent = text; error.hidden = false; };
  error.hidden = true;
  if (!current) return fail('Enter your current password.');
  if (next.length < 8) return fail('Use at least 8 characters for the new password.');
  if (/\s/.test(next)) return fail('The new password cannot have spaces.');
  if (next !== confirm) return fail('The new passwords do not match. Type the same password in both fields.');
  if (next === current) return fail('The new password is the same as the current one. Choose a different one.');
  const button = document.getElementById('pwSaveBtn');
  button.disabled = true;
  try {
    await changePassword(current, next);
    renderSettingsPanel();
    showMessageModal('Your password was changed.');
  } catch (err) {
    fail(authErrorText(err));
    button.disabled = false;
  }
}

// ---- activity
async function showActivity() {
  const list = document.getElementById('activityList');
  try {
    const items = await loadActivity(activityShown);
    list.innerHTML = items.length
      ? items.map(a => `<li><span>${escapeHtml(a.text)}</span><time>${escapeHtml(new Date(a.at).toLocaleString())}</time></li>`).join('')
      : '<li class="activity-empty">Nothing yet.</li>';
    document.getElementById('activityMore').hidden = items.length < activityShown;
  } catch (err) {
    list.innerHTML = `<li class="activity-empty error">Could not load the log. ${escapeHtml(friendlyError(err))}</li>`;
  }
}

function showMoreActivity() { activityShown += ACTIVITY_PAGE; showActivity(); }

// ---- delete own account
async function startDeleteOwnAccount() {
  const answer = await askConfirm({
    title: 'Delete your account?', message: 'Your profile and sign-in are removed and you are logged out. This cannot be undone.',
    phrase: 'DELETE', password: true, actionLabel: 'Delete my account'
  });
  if (!answer) return;
  try {
    await deleteOwnAccount(answer.password);
    window.location.href = 'index.html';
  } catch (err) {
    showMessageModal('Could not delete your account: ' + authErrorText(err));
  }
}

// ---- database tools (ITC)
async function startBackup() {
  try {
    // Ask where to save first (the browser only allows this right after the click). Browsers without the save dialog
    // download as usual, to the place set in the browser's own download settings.
    const handle = await askWhereToSave(backupFileName(), 'Clearance Monitoring backup', { 'application/json': ['.json'] });
    if (handle === 'cancelled') return;
    const { blob, counts } = await buildBackup(setDataStatus);
    await saveBlob(blob, backupFileName(), handle);
    setDataStatus(`Backup saved: ${BACKUP_COLLECTIONS.map(n => `${counts[n]} ${n}`).join(', ')}. Keep the file somewhere private and safe.`);
  } catch (err) {
    setDataStatus('');
    showMessageModal('Backup failed: ' + friendlyError(err));
    return;
  }
  await restartBackupCount('backup');
}

// The backup, restore or import itself worked; this only restarts the reminder count.
async function restartBackupCount(reason) {
  try {
    await recordBackupEvent(reason);
  } catch (err) {
    showMessageModal('The data was handled, but the backup reminder could not be reset: ' + friendlyError(err));
  }
  refreshBackupReminder();
  refreshSettingsIfOpen();
}

async function startRestore(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  try {
    const backup = parseBackup(await file.text());
    const summary = BACKUP_COLLECTIONS.map(n => `${backup.collections[n].length} ${n}`).join(', ');
    const answer = await askConfirm({
      title: 'Restore this backup?', message: `Made ${new Date(backup.exportedAt).toLocaleString()}: ${summary}. Only records that are missing are added.`,
      actionLabel: 'Restore', danger: false
    });
    if (!answer) return;
    const result = await restoreBackup(backup, setDataStatus);
    setDataStatus('Restore finished: ' + BACKUP_COLLECTIONS.map(n => `${result[n].added} ${n} added`).join(', ') + '.');
  } catch (err) {
    showMessageModal('Restore failed: ' + friendlyError(err));
    return;
  }
  await restartBackupCount('restore');
}

const WIPES = {
  students: { title: 'Delete the student list?', message: 'Every registered student is deleted.', phrase: 'DELETE STUDENTS', run: deleteStudentList },
  logs:     { title: 'Delete all clearance logs?', message: 'Every clearance log and verification photo is deleted.', phrase: 'DELETE LOGS', run: deleteClearanceLogs },
  programs: { title: 'Delete all programs?', message: 'Every program is deleted.', phrase: 'DELETE PROGRAMS', run: deletePrograms },
  accounts: { title: 'Delete all accounts?', message: 'Every Admin and User account is deleted. ITC accounts are kept. Each person\'s sign-in is removed the next time they try to log in.', phrase: 'DELETE ACCOUNTS', run: deleteAccounts },
  all:      { title: 'Delete everything?', message: 'The student list, clearance logs, programs and all Admin and User accounts are deleted. ITC accounts are kept.', phrase: 'DELETE ALL', run: deleteAllData }
};

async function startWipe(key) {
  const wipe = WIPES[key];
  const answer = await askConfirm({ title: wipe.title, message: wipe.message, phrase: wipe.phrase, actionLabel: 'Delete' });
  if (!answer) return;
  try {
    await wipe.run(setDataStatus);
    setDataStatus('Done.');
    showMessageModal('Deleted.');
  } catch (err) {
    setDataStatus('');
    showMessageModal('Delete stopped: ' + friendlyError(err));
  }
}
