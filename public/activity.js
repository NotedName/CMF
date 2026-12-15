// ==========================================================================
// Activity log: a short record of what each person did in the app (logins, registrations, releases, deletions, ...).
// Every action is one small document at users/{uid}/activity/{id}, so the same log shows on every device.
// It is append-only for the person: firestore.rules lets them add and read their own items, never change or delete them.
// Logging never throws and never blocks the action it describes.
// ==========================================================================

// Saves one line to the signed-in person's log. Resolves when saved (or when saving failed: the failure is only logged to the console).
async function logActivity(text) {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'users', user.uid, 'activity'), { at: Date.now(), text: String(text).slice(0, 300) });
  } catch (err) {
    console.warn('Could not save the activity log item:', err);
  }
}

// The newest `count` items of the signed-in person's log, newest first.
async function loadActivity(count) {
  const snapshot = await getDocs(query(collection(db, 'users', auth.currentUser.uid, 'activity'), orderBy('at', 'desc'), limit(count)));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}
