// ==========================================================================
// Settings > Data & Account: what happens to the data, with no screens in this file (settings.js draws those).
//   - Everyone: change password, delete own account
//   - Superadmin (ITC) only: back up / restore the whole database, delete the student list, the clearance logs, the programs, the accounts
// The superadmin-only functions refuse to run for anyone else, and firestore.rules refuses them again on the server.
// ==========================================================================

const BATCH_OPS = 400;                    // a Firestore batch holds at most 500 writes
const BATCH_BYTES = 7 * 1024 * 1024;      // and about 10 MiB of data, so stay well under
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

function requireSuperadmin() {
  if (currentUserRole !== 'superadmin') throw new Error('Only the ITC (superadmin) can do this.');
}

// ==================== PASSWORD AND OWN ACCOUNT ====================
async function reauthenticate(password) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  return user;
}

async function changePassword(currentPassword, newPassword) {
  const user = await reauthenticate(currentPassword);
  await updatePassword(user, newPassword);
  await logActivity('Changed password');
}

// Removes the signed-in person's profile and sign-in. Their activity log is kept (it is append-only).
// A superadmin cannot do this (firestore.rules and the last-ITC rule): another superadmin removes them in Manage Accounts.
async function deleteOwnAccount(password) {
  if (currentUserRole === 'superadmin') throw new Error('An ITC account cannot delete itself. Ask another ITC account to remove it in Manage Accounts.');
  const user = await reauthenticate(password);
  await deleteDoc(doc(db, 'users', user.uid));
  await deleteUser(user);
  clearSession();
}

// ==================== DELETING OTHER ACCOUNTS (superadmin) ====================
// The free Firebase plan has no way for the app to remove someone else's sign-in record. So an account is deleted in two steps:
//   1. now: its profile (users/{uid}) is deleted and a small marker (deletedAccounts/{uid}) is saved under the same uid
//   2. the next time that person logs in, login() sees the marker and removes the sign-in record itself (script.js)
// In between they cannot get into the app, because every page needs a profile.
function deleteAccountOps(batch, uid) {
  batch.delete(doc(db, 'users', uid));
  batch.set(doc(db, 'deletedAccounts', uid), { deletedAt: serverTimestamp(), deletedBy: auth.currentUser.uid });
}

async function deleteAccountData(uid) {
  requireSuperadmin();
  if (uid === auth.currentUser.uid) throw new Error('You cannot delete your own account here.');
  const batch = writeBatch(db);
  deleteAccountOps(batch, uid);
  await batch.commit();
}

// ==================== DELETING DATA (superadmin) ====================
// Each returns how many documents were deleted. progress(text) is called while it works.
async function deleteWholeCollection(name, progress) {
  let deleted = 0;
  for (;;) {
    const snapshot = await getDocs(query(collection(db, name), limit(BATCH_OPS)));
    if (snapshot.empty) return deleted;
    const batch = writeBatch(db);
    snapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
    deleted += snapshot.size;
    progress(`Deleting ${name}... ${deleted}`);
  }
}

async function deleteStudentList(progress) {
  requireSuperadmin();
  const count = await deleteWholeCollection('students', progress);
  await logActivity(`Deleted the whole student list (${count} students)`);
  return count;
}

async function deleteClearanceLogs(progress) {
  requireSuperadmin();
  const count = await deleteWholeCollection('clearanceLogs', progress);
  await deleteWholeCollection('clearancePhotos', progress);
  await logActivity(`Deleted all clearance logs (${count} logs)`);
  return count;
}

async function deletePrograms(progress) {
  requireSuperadmin();
  const count = await deleteWholeCollection('programs', progress);
  await logActivity(`Deleted all programs (${count} programs)`);
  return count;
}

// Every account except ITC (superadmin) accounts, so the system can never be left without one.
async function deleteAccounts(progress) {
  requireSuperadmin();
  const snapshot = await getDocs(collection(db, 'users'));
  const targets = snapshot.docs.filter(d => d.data().role !== 'superadmin');
  const perBatch = Math.floor(BATCH_OPS / 2);   // two writes per account
  for (let i = 0; i < targets.length; i += perBatch) {
    const batch = writeBatch(db);
    targets.slice(i, i + perBatch).forEach(d => deleteAccountOps(batch, d.id));
    await batch.commit();
    progress(`Deleting accounts... ${Math.min(i + perBatch, targets.length)} of ${targets.length}`);
  }
  await logActivity(`Deleted all Admin and User accounts (${targets.length} accounts)`);
  return targets.length;
}

async function deleteAllData(progress) {
  requireSuperadmin();
  const counts = {
    students: await deleteStudentList(progress),
    logs: await deleteClearanceLogs(progress),
    programs: await deletePrograms(progress),
    accounts: await deleteAccounts(progress)
  };
  return counts;
}

// ==================== BACKUP ====================
// One JSON file: { format, version, exportedAt, exportedBy, collections: { programs: [{id, data}, ...], ... } }.
// Timestamps are written as { "__ts": [seconds, nanoseconds] } and turned back into timestamps when restoring.
const BACKUP_FORMAT = 'cmf-backup';
const BACKUP_VERSION = 1;
const BACKUP_COLLECTIONS = ['programs', 'students', 'clearanceLogs', 'clearancePhotos', 'users'];   // restore order: photos need their log, nothing needs users

function toBackupValue(value) {
  if (value instanceof Timestamp) return { __ts: [value.seconds, value.nanoseconds] };
  if (Array.isArray(value)) return value.map(toBackupValue);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toBackupValue(v)]));
  return value;
}

function fromBackupValue(value) {
  if (Array.isArray(value)) return value.map(fromBackupValue);
  if (value && typeof value === 'object') {
    if (Array.isArray(value.__ts) && value.__ts.length === 2) return new Timestamp(value.__ts[0], value.__ts[1]);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fromBackupValue(v)]));
  }
  return value;
}

// Returns { blob, counts }. The file is assembled from many small strings, so a large database never has to be one giant string.
async function buildBackup(progress) {
  requireSuperadmin();
  const parts = [];
  const counts = {};
  parts.push(`{"format":"${BACKUP_FORMAT}","version":${BACKUP_VERSION},"exportedAt":${JSON.stringify(new Date().toISOString())},"exportedBy":${JSON.stringify(auth.currentUser.email)},"collections":{`);
  for (const [i, name] of BACKUP_COLLECTIONS.entries()) {
    progress(`Reading ${name}...`);
    const snapshot = await getDocs(collection(db, name));
    counts[name] = snapshot.size;
    parts.push(`${i ? ',' : ''}${JSON.stringify(name)}:[`);
    snapshot.docs.forEach((d, n) => parts.push((n ? ',' : '') + JSON.stringify({ id: d.id, data: toBackupValue(d.data()) })));
    parts.push(']');
  }
  parts.push('}}');
  await logActivity(`Saved a backup of the whole database (${BACKUP_COLLECTIONS.map(n => `${counts[n]} ${n}`).join(', ')})`);
  return { blob: new Blob(parts, { type: 'application/json' }), counts };
}

// Opens the "Save as" window. Returns the file handle, null when this browser has no such window, or 'cancelled'.
async function askWhereToSave(fileName, description, accept) {
  if (!window.showSaveFilePicker) return null;
  try {
    return await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description, accept }] });
  } catch (err) {
    if (err.name === 'AbortError') return 'cancelled';
    throw err;
  }
}

async function saveBlob(blob, fileName, handle) {
  if (!handle) {
    downloadBlob(blob, fileName);
    return;
  }
  const writable = await handle.createWritable();
  await writable.write(blob);
  await writable.close();
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function backupFileName() {
  return 'cmf-backup-' + getPhilippinesDateTimeString().replace(' ', '-').replace(/:/g, '').slice(0, 15) + '.json';
}

// ==================== RESTORE ====================
// Restoring only ever ADDS: a record whose ID already exists is left as it is. It never deletes or overwrites, so it is safe to run twice
// (the second run adds nothing) and safe to run again after it stopped half way.
function parseBackup(text) {
  let backup;
  try { backup = JSON.parse(text); } catch { throw new Error('That file is not a Clearance Monitoring backup.'); }
  if (!backup || backup.format !== BACKUP_FORMAT || typeof backup.collections !== 'object') throw new Error('That file is not a Clearance Monitoring backup.');
  if (typeof backup.version !== 'number' || backup.version > BACKUP_VERSION) throw new Error('That backup was made by a newer version of the system. Update the system first.');
  for (const name of BACKUP_COLLECTIONS) {
    const list = backup.collections[name];
    if (!Array.isArray(list)) throw new Error(`The backup has no "${name}" section.`);
    list.forEach(item => {
      if (!item || !SAFE_ID.test(String(item.id)) || !item.data || typeof item.data !== 'object') throw new Error(`The backup has a damaged record in "${name}".`);
    });
  }
  return backup;
}

async function restoreBackup(backup, progress) {
  requireSuperadmin();
  const result = {};
  for (const name of BACKUP_COLLECTIONS) {
    const records = backup.collections[name];
    const added = { name, added: 0, skipped: 0 };
    result[name] = added;

    // Photos belong to a log: only the photos of logs that this restore added are written (an existing log keeps the photo it has).
    let existing = new Set();
    if (name !== 'clearancePhotos') existing = new Set((await getDocs(collection(db, name))).docs.map(d => d.id));
    const restoredLogIds = new Set(result.clearanceLogs ? backup.collections.clearanceLogs.filter(r => !result.clearanceLogs.existing.has(r.id)).map(r => r.id) : []);
    if (name === 'clearanceLogs') added.existing = existing;

    let batch = writeBatch(db), ops = 0, bytes = 0;
    const flush = async () => {
      if (!ops) return;
      await batch.commit();
      batch = writeBatch(db); ops = 0; bytes = 0;
    };

    for (const record of records) {
      const isNew = name === 'clearancePhotos' ? restoredLogIds.has(record.id) : !existing.has(record.id);
      if (!isNew) { added.skipped++; continue; }
      const data = fromBackupValue(record.data);
      const size = JSON.stringify(record.data).length;
      if (ops + 2 > BATCH_OPS || bytes + size > BATCH_BYTES) await flush();
      batch.set(doc(db, name, record.id), data);
      ops++;
      if (name === 'users') { batch.delete(doc(db, 'deletedAccounts', record.id)); ops++; }   // a restored account is no longer "deleted"
      bytes += size;
      added.added++;
      if (added.added % 25 === 0) progress(`Restoring ${name}... ${added.added} of ${records.length}`);
    }
    await flush();
    progress(`Restored ${name}: ${added.added} added, ${added.skipped} already there.`);
  }
  await logActivity('Restored data from a backup: ' + BACKUP_COLLECTIONS.map(n => `${result[n].added} ${n}`).join(', '));
  return result;
}

// ==================== BACKUP STATUS (drives the 30-day reminder) ====================
const BACKUP_REMINDER_DAYS = 30;
let backupStatus;   // undefined = not loaded yet, null = never backed up, otherwise { at: Date, reason }

async function loadBackupStatus() {
  const snapshot = await getDoc(doc(db, 'system', 'backup'));
  backupStatus = snapshot.exists() ? { at: snapshot.data().at.toDate(), reason: snapshot.data().reason } : null;
  return backupStatus;
}

// Call after a backup, a restore or an import: the counter starts again from now.
async function recordBackupEvent(reason) {
  await setDoc(doc(db, 'system', 'backup'), { at: serverTimestamp(), by: auth.currentUser.uid, reason });
  backupStatus = { at: new Date(), reason };
}

function daysSinceBackup() {
  return backupStatus ? Math.floor((Date.now() - backupStatus.at.getTime()) / 86400000) : null;
}

const BACKUP_REASON_TEXT = { backup: 'backed up', restore: 'restored from a backup', import: 'imported' };
