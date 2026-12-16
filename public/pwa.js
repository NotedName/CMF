// Installing the app from the browser (PWA). Loaded in <head> on every page so the install prompt is never missed.
let installEvent = null;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installEvent = event;
  window.dispatchEvent(new Event('cmf-install-change'));
});
window.addEventListener('appinstalled', () => {
  installEvent = null;
  window.dispatchEvent(new Event('cmf-install-change'));
});

function isInstalledApp() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function canPromptInstall() {
  return installEvent !== null;
}

async function promptInstall() {
  if (!installEvent) throw new Error('The browser is not ready to install the app.');
  await installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
  window.dispatchEvent(new Event('cmf-install-change'));
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}
