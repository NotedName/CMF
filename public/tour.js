// ==========================================================================
// The guided tour. A new person sees every step for their role; someone who saw an earlier version sees only steps marked
// `since` a later version. When you add a feature people will notice: add a step and raise TOUR_VERSION.
// Keep each text to one short sentence. The tour can always be skipped and is replayed from Settings > About.
// ==========================================================================
const TOUR_VERSION = 1;
const ALL_ROLES = ['user', 'admin', 'superadmin'];
const STAFF = ['admin', 'superadmin'];

const TOUR_STEPS = [
  { id: 'welcome',      since: 1, roles: ALL_ROLES,        title: 'Welcome',          text: 'A quick look at what you can do here. You can skip it at any time.' },
  { id: 'students',     since: 1, roles: STAFF,            title: 'Student List',     text: 'Browse, filter, edit, import and export registered students.', target: 'students' },
  { id: 'registration', since: 1, roles: ALL_ROLES,        title: 'Registration',     text: 'Register a student by hand so a clearance form can be released.', target: 'registration' },
  { id: 'status',       since: 1, roles: STAFF,            title: 'Status Update',    text: 'Scan an RFID or type a student number to release, receive or re-release a form.', target: 'status' },
  { id: 'logs',         since: 1, roles: STAFF,            title: 'Clearance Logs',   text: 'See every released and received form, and verify returned forms with a photo.', target: 'logs' },
  { id: 'programs',     since: 1, roles: STAFF,            title: 'Manage Programs',  text: 'Add or edit the programs students are registered under.', target: 'programs' },
  { id: 'accounts',     since: 1, roles: ['superadmin'],   title: 'Manage Accounts',  text: 'Approve new accounts, change roles and delete accounts.', target: 'accounts' },
  { id: 'settings',     since: 1, roles: ALL_ROLES,        title: 'Settings',         text: 'Theme, accent color, start page, password, activity log and what is new.', target: 'settings' },
  { id: 'data',         since: 1, roles: ['superadmin'],   title: 'Backup and restore', text: 'In Settings > Data & Account you can save the whole database to a file and restore it.' }
];

const tourKey = uid => 'cmf.tourSeen.' + uid;
const tourSeenVersion = uid => Number(localStorage.getItem(tourKey(uid))) || 0;
const tourStepsFor = (role, since) => TOUR_STEPS.filter(s => s.roles.includes(role) && s.since > since);

// Shows the tour when this person has not seen the newest version yet. Called once the page knows who is signed in.
function startTourIfDue(profile) {
  if (document.getElementById('tourDialog')) return;
  if (tourStepsFor(profile.role, tourSeenVersion(profile.uid)).length === 0) return;
  showTour(profile, false);
}

// all = true replays every step (Settings > About).
function showTour(profile, all) {
  const seen = all ? 0 : tourSeenVersion(profile.uid);
  const steps = tourStepsFor(profile.role, seen);
  const returning = !all && seen > 0;
  let i = 0;

  const modal = document.createElement('div');
  modal.id = 'tourDialog';
  modal.className = 'modal';
  modal.innerHTML =
    '<div class="modal-content tour" role="dialog" aria-modal="true" aria-labelledby="tourTitle">' +
      `<div class="tour-head"><span class="tour-kicker">${returning ? "What's new" : 'Tour'}</span><span id="tourCount" class="tour-count"></span></div>` +
      '<h3 id="tourTitle"></h3><p id="tourText"></p><div id="tourDots" class="tour-dots" aria-hidden="true"></div>' +
      '<div class="button-group">' +
        '<button type="button" id="tourSkip" class="clear-btn">Skip</button>' +
        '<button type="button" id="tourBack" class="clear-btn">Back</button>' +
        '<button type="button" id="tourNext" class="btn-primary">Next</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  modal.setAttribute('data-enter', 'tourNext');
  modal.style.display = 'flex';

  const finish = () => {
    localStorage.setItem(tourKey(profile.uid), String(TOUR_VERSION));
    document.removeEventListener('keydown', onKey);
    document.querySelectorAll('.tour-focus').forEach(el => el.classList.remove('tour-focus'));
    modal.remove();
  };
  const render = () => {
    const step = steps[i];
    document.getElementById('tourCount').textContent = `${i + 1} of ${steps.length}`;
    document.getElementById('tourTitle').textContent = step.title;
    document.getElementById('tourText').textContent = step.text;
    document.getElementById('tourDots').innerHTML = steps.map((s, n) => `<i class="${n === i ? 'on' : ''}"></i>`).join('');
    document.getElementById('tourBack').style.visibility = i === 0 ? 'hidden' : 'visible';
    document.getElementById('tourNext').textContent = i === steps.length - 1 ? 'Done' : 'Next';
    document.querySelectorAll('.tour-focus').forEach(el => el.classList.remove('tour-focus'));
    const target = step.target === 'settings' ? document.getElementById('settingsButton') : document.querySelector(`[data-nav="${step.target}"]`);
    if (target && target.offsetParent !== null) target.classList.add('tour-focus');
  };
  const onKey = e => {
    if (e.key === 'Escape') finish();
    else if (e.key === 'ArrowRight' && i < steps.length - 1) { i++; render(); }
    else if (e.key === 'ArrowLeft' && i > 0) { i--; render(); }
  };
  document.addEventListener('keydown', onKey);
  document.getElementById('tourSkip').onclick = finish;
  document.getElementById('tourBack').onclick = () => { i--; render(); };
  document.getElementById('tourNext').onclick = () => { if (i === steps.length - 1) finish(); else { i++; render(); } };
  render();
}
