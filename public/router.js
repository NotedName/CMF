// ==========================================================================
// ROUTER: the app is one document. Clicking a sidebar tab swaps the page content in place (no browser reload),
// so the top bar, sidebar and theme stay exactly as they are. Every page is listed once in PAGES.
// ==========================================================================
const STAFF_ROLES = ['admin', 'superadmin'];

const PAGES = {
  'home.html': {
    roles: STAFF_ROLES,
    init: () => {
      document.getElementById('importBtn').style.display = '';   // import is admin/superadmin only
      populateStudentFilters();
      watchStudentListEnd();
      loadPrograms();
      loadStudents();
    }
  },
  'registrationPage.html': { roles: ALL_ROLES, init: initRegistrationPage },
  'statusupdate.html': { roles: STAFF_ROLES, init: () => {} },
  'clearanceTracking.html': {
    roles: STAFF_ROLES,
    init: role => {
      if (role === 'superadmin') document.getElementById('superadminLogControls').style.display = 'inline-flex';
      loadClearanceLogs();
      loadPrograms();
    }
  },
  'admin.html': {
    roles: STAFF_ROLES,
    init: () => {
      loadPrograms();
    }
  },
  'superadmin.html': { roles: ['superadmin'], init: () => loadUsers() }
};

const fetchedPages = new Map();   // file name -> parsed document, filled on hover and on first visit
let pageModals = [];              // the modals that belong to the page on screen
let navigationId = 0;             // lets a newer click win over a slower older one

function pageFile(url) {
  return new URL(url, window.location.href).pathname.split('/').pop();
}

async function fetchPage(file) {
  if (!fetchedPages.has(file)) {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`Could not load ${file}: ${response.status}`);
    fetchedPages.set(file, new DOMParser().parseFromString(await response.text(), 'text/html'));
  }
  return fetchedPages.get(file);
}

function pageModalsOf(doc) {
  return [...doc.body.children].filter(el => el.classList.contains('modal'));
}

function setActiveNav(file) {
  document.querySelectorAll('#sidebar a.nav').forEach(link => {
    const active = link.getAttribute('href') === file;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// Puts the page's HTML in place of the current page's (doc is null when it is already in place, as on the first load), then starts it.
async function showPage(file, doc) {
  const role = await authenticate();
  if (!PAGES[file].roles.includes(role)) {
    navigate(startPageFor(role, currentProfile.uid), { replace: true });
    return;
  }
  if (doc) {
    const content = document.querySelector('.content');
    const next = doc.querySelector('.content');
    content.className = next.className;
    content.innerHTML = next.innerHTML;

    pageModals.forEach(modal => modal.remove());
    pageModals = pageModalsOf(doc).map(modal => document.body.appendChild(document.importNode(modal, true)));

    setActiveNav(file);
    closeMobileMenu();
    document.querySelector('.content').scrollTo(0, 0);
  }

  initPageBase();
  await PAGES[file].init(role);
  hideSplash();   // only the first page has one; later tab switches find nothing to hide
}

async function navigate(url, { replace = false } = {}) {
  const file = pageFile(url);
  if (!PAGES[file]) throw new Error(`navigate: unknown page ${url}`);
  const target = new URL(url, window.location.href);
  if (target.pathname === window.location.pathname && target.search === window.location.search) return;

  const id = ++navigationId;
  const doc = await fetchPage(file);
  if (id !== navigationId) return;   // a newer click already took over

  if (replace) history.replaceState(null, '', target);
  else history.pushState(null, '', target);
  await showPage(file, doc);
}

function startRouter() {
  pageModals = pageModalsOf(document);
  initScrollToTop();
  startUpdateChecks();

  // Sidebar tabs: plain left clicks stay in the app, anything else (new tab, middle click) behaves as a normal link.
  document.getElementById('sidebar').addEventListener('click', event => {
    const link = event.target.closest('a.nav');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  });
  // Load the page while the pointer is on its tab, so the click feels instant.
  document.getElementById('sidebar').addEventListener('pointerover', event => {
    const link = event.target.closest('a.nav');
    if (link) fetchPage(link.getAttribute('href'));
  });

  window.addEventListener('popstate', async () => {
    const file = pageFile(window.location.href);
    await showPage(file, await fetchPage(file));
  });

  const file = pageFile(window.location.href);
  showPage(file, null);
}

document.addEventListener('DOMContentLoaded', startRouter);
