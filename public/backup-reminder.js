// The ITC's backup reminder: a banner on every page when the last backup (or restore / import) is 30 days old or more,
// and the same count in Settings > Data & Account.

function backupAgeText() {
  const days = daysSinceBackup();
  if (days === null) return 'No backup has been made yet.';
  return `Last ${BACKUP_REASON_TEXT[backupStatus.reason]} ${days === 0 ? 'today' : days === 1 ? '1 day ago' : days + ' days ago'}.`;
}

function backupIsDue() {
  const days = daysSinceBackup();
  return days === null || days >= BACKUP_REMINDER_DAYS;
}

// "Remind me later": the banner stays hidden on this device for a week. The count in Settings is always there.
const BACKUP_SNOOZE_DAYS = 7;
const backupSnoozeKey = () => 'cmf.backupSnooze.' + currentProfile.uid;

function backupSnoozed() {
  return Date.now() < Number(localStorage.getItem(backupSnoozeKey()));
}

function snoozeBackupReminder() {
  localStorage.setItem(backupSnoozeKey(), String(Date.now() + BACKUP_SNOOZE_DAYS * 86400000));
  document.querySelector('.backup-banner')?.remove();
}

// Draws (or removes) the banner at the top of the page content. Only the ITC sees it.
async function refreshBackupReminder() {
  document.querySelector('.backup-banner')?.remove();
  if (currentUserRole !== 'superadmin') return;
  if (backupStatus === undefined) await loadBackupStatus();
  if (!backupIsDue() || backupSnoozed()) return;
  const content = document.querySelector('.content');
  if (!content) return;
  const banner = document.createElement('div');
  banner.className = 'backup-banner';
  banner.setAttribute('role', 'alert');
  banner.innerHTML =
    `<div><strong>Time to back up. ${escapeHtml(backupAgeText())}</strong>` +
    '<span>Back up at least every 30 days. Keep the file somewhere private and safe, ideally in two places. It contains student and account records.</span></div>' +
    '<div class="backup-actions"><button type="button" class="btn-primary" onclick="showSettings(\'data\')">Back up now</button>' +
    `<button type="button" class="clear-btn" onclick="snoozeBackupReminder()">Remind me in ${BACKUP_SNOOZE_DAYS} days</button></div>`;
  content.prepend(banner);
}

// The always-visible line in Settings > Data & Account.
function renderBackupStatus() {
  const due = backupIsDue();
  const days = daysSinceBackup();
  return `<div class="backup-status${due ? ' is-due' : ''}"><div class="backup-days">${days === null ? '-' : days}<span>${days === 1 ? 'day' : 'days'}</span></div>` +
    `<div><div class="switch-label">${escapeHtml(backupAgeText())}</div>` +
    `<div class="switch-hint">${due ? 'A backup is due.' : `The next reminder comes after ${BACKUP_REMINDER_DAYS} days.`} Restoring a backup or importing students also restarts the count.</div></div></div>`;
}
