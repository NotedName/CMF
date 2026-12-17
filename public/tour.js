// ==========================================================================
// The guided tour. A new person sees every step for their role; someone who saw an earlier version sees only steps marked
// `since` a later version. When you add a feature people will notice: add a step and raise TOUR_VERSION.
// Keep each text to one short sentence. The tour can always be skipped and is replayed from Settings > About.
// ==========================================================================
const TOUR_VERSION = 1;
const ALL_ROLES = ['user', 'admin', 'superadmin'];
const STAFF = ['admin', 'superadmin'];

// A step with a `target` highlights that element. `task` asks the person to click it: clicking moves the tour on by itself,
// and Next is always there too. Steps without a target (or whose target is not on screen) are shown in the middle.
const TOUR_STEPS = [
  { id: 'welcome',      since: 1, roles: ALL_ROLES,        title: 'Welcome',          text: 'A quick, hands-on look at what you can do here. You can skip it at any time.' },
  { id: 'students',     since: 1, roles: STAFF,            title: 'Student List',     text: 'Browse, filter, edit, import and export registered students.', target: '[data-nav="students"]', task: 'Click Student List' },
  { id: 'registration', since: 1, roles: ALL_ROLES,        title: 'Registration',     text: 'Register a student by hand so a clearance form can be released.', target: '[data-nav="registration"]', task: 'Click Registration' },
  { id: 'status',       since: 1, roles: STAFF,            title: 'Status Update',    text: 'Scan an RFID or type a student number to release, receive or re-release a form.', target: '[data-nav="status"]', task: 'Click Status Update' },
  { id: 'logs',         since: 1, roles: STAFF,            title: 'Clearance Logs',   text: 'See every released and received form, and verify returned forms with a photo.', target: '[data-nav="logs"]', task: 'Click Clearance Logs' },
  { id: 'programs',     since: 1, roles: STAFF,            title: 'Manage Programs',  text: 'Add or edit the programs students are registered under.', target: '[data-nav="programs"]', task: 'Click Manage Programs' },
  { id: 'accounts',     since: 1, roles: ['superadmin'],   title: 'Manage Accounts',  text: 'Approve new accounts, change roles, edit names and delete accounts.', target: '[data-nav="accounts"]', task: 'Click Manage Accounts' },
  { id: 'settings',     since: 1, roles: ALL_ROLES,        title: 'Settings',         text: 'Theme, accent color, start page, password, activity log and what is new.', target: '#settingsButton', task: 'Click the settings button' },
  { id: 'data',         since: 1, roles: ['superadmin'],   title: 'Backup and restore', text: 'Here you can save the whole database to a file and restore it. Back up at least every 30 days.', target: '.settings-tab[data-tab="data"]', task: 'Click Data & Account' }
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

const TOUR_GAP = 18;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const onScreen = el => el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';

// all = true replays every step (Settings > About).
function showTour(profile, all) {
  const seen = all ? 0 : tourSeenVersion(profile.uid);
  const steps = tourStepsFor(profile.role, seen);
  const returning = !all && seen > 0;
  let i = 0;
  let target = null;
  let stopWaiting = () => {};

  const root = document.createElement('div');
  root.id = 'tourDialog';
  root.innerHTML =
    '<div class="tour-spot"></div>' +
    '<div class="tour-card" role="dialog" aria-labelledby="tourTitle">' +
      `<div class="tour-head"><span class="tour-kicker">${returning ? "What's new" : 'Tour'}</span><span id="tourCount" class="tour-count"></span></div>` +
      '<div class="tour-progress" aria-hidden="true"><i id="tourBar"></i></div>' +
      '<h3 id="tourTitle"></h3><p id="tourText"></p><div id="tourTask" class="tour-task" hidden></div>' +
      '<div class="button-group">' +
        '<button type="button" id="tourSkip" class="clear-btn">Skip</button>' +
        '<button type="button" id="tourBack" class="clear-btn">Back</button>' +
        '<button type="button" id="tourNext" class="btn-primary">Next</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);
  const spot = root.querySelector('.tour-spot');
  const card = root.querySelector('.tour-card');

  const place = () => {
    if (!onScreen(target)) {
      spot.className = 'tour-spot no-target';
      Object.assign(spot.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
      Object.assign(card.style, { left: `${(innerWidth - card.offsetWidth) / 2}px`, top: `${(innerHeight - card.offsetHeight) / 2}px` });
      return;
    }
    const r = target.getBoundingClientRect();
    spot.className = 'tour-spot pulse';
    Object.assign(spot.style, { left: `${r.left - 6}px`, top: `${r.top - 4}px`, width: `${r.width + 12}px`, height: `${r.height + 8}px` });
    const w = card.offsetWidth, h = card.offsetHeight;
    const fitsRight = r.right + TOUR_GAP + w <= innerWidth - 12;
    Object.assign(card.style, fitsRight
      ? { left: `${r.right + TOUR_GAP}px`, top: `${clamp(r.top - 10, 12, innerHeight - h - 12)}px` }
      : { left: `${clamp(r.right - w, 12, innerWidth - w - 12)}px`, top: `${clamp(r.bottom + TOUR_GAP, 12, innerHeight - h - 12)}px` });
  };

  const go = to => {
    if (to < 0) return;
    if (to >= steps.length) { finish(false); return; }
    i = to;
    render();
  };
  const finish = (closeSettingsDialog = true) => {
    localStorage.setItem(tourKey(profile.uid), String(TOUR_VERSION));
    stopWaiting();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', place);
    root.remove();
    if (closeSettingsDialog && document.getElementById('settingsModal')?.style.display === 'flex') closeSettings();   // skipped: tidy up; finished: leave it open
  };
  const render = () => {
    stopWaiting();
    const step = steps[i];
    document.getElementById('tourCount').textContent = `${i + 1} of ${steps.length}`;
    document.getElementById('tourBar').style.width = `${((i + 1) / steps.length) * 100}%`;
    document.getElementById('tourTitle').textContent = step.title;
    document.getElementById('tourText').textContent = step.text;
    document.getElementById('tourBack').style.visibility = i === 0 ? 'hidden' : 'visible';
    document.getElementById('tourNext').textContent = i === steps.length - 1 ? 'Done' : 'Next';

    target = step.target ? document.querySelector(step.target) : null;
    const task = document.getElementById('tourTask');
    task.hidden = !(step.task && onScreen(target));
    task.classList.remove('done');
    task.textContent = step.task || '';
    if (!task.hidden) {
      // Doing what the step asks moves the tour on by itself.
      const advance = () => {
        task.classList.add('done');
        task.textContent = 'Nice, that worked.';
        setTimeout(() => go(i + 1), 450);
      };
      target.addEventListener('click', advance, { once: true });
      stopWaiting = () => target.removeEventListener('click', advance);
    }
    place();
    setTimeout(place, 350);   // a dialog or page that just opened may still be moving
  };
  const onKey = e => {
    if (e.key === 'Escape') finish(true);
    else if (e.key === 'ArrowRight' || e.key === 'Enter') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
  };
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', place);
  document.getElementById('tourSkip').onclick = () => finish(true);
  document.getElementById('tourBack').onclick = () => go(i - 1);
  document.getElementById('tourNext').onclick = () => go(i + 1);
  render();
}
