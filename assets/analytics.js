(() => {
  const counter = 115260751;
  const preference = 'discocards.analytics';
  const notice = document.getElementById('metrics-notice');
  const settings = document.getElementById('metrics-settings');
  const status = document.getElementById('metrics-status');
  const toggle = document.getElementById('metrics-toggle');
  const warning = document.getElementById('metrics-warning');
  const live = location.protocol === 'https:' && location.hostname === 'disco.nik-kov.com';
  let pending;
  let active = false;
  let enabled = false;
  let temporaryChoice;

  function readChoice() {
    if (temporaryChoice) return temporaryChoice;
    try {
      return localStorage.getItem(preference);
    } catch {
      return null;
    }
  }

  function start() {
    if (!live || active) return;
    if (!window.ym) {
      window.ym = function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
      pending = window.ym;
      window.ym.l = Date.now();
      const tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
      tag.addEventListener('load', () => { pending = null; });
      document.head.append(tag);
    }

    active = true;
    // Count only the localized page. Keep query strings and fragments out of the report.
    window.ym(counter, 'init', {
      url: location.origin + location.pathname,
      referrer: /^https?:/.test(document.referrer) ? new URL(document.referrer).origin : '',
      webvisor: false,
      clickmap: false,
      trackLinks: false,
      trackHash: false,
      ecommerce: false,
      disableYtm: true
    });
  }

  function stop() {
    if (!active) return;
    active = false;
    if (pending && window.ym === pending) {
      // If the visitor opts out before the tag loads, discard the queued visit and clicks.
      pending.a = [];
    } else {
      window.ym(counter, 'destruct');
    }
  }

  function applyChoice() {
    const choice = readChoice();
    const privateMode = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
    enabled = choice === 'on' || (choice !== 'off' && !privateMode);
    notice.hidden = Boolean(choice) || privateMode;
    status.textContent = enabled ? status.dataset.on : status.dataset.off;
    toggle.textContent = enabled ? toggle.dataset.off : toggle.dataset.on;
    if (enabled) start();
    else stop();
  }

  function choose(value) {
    try {
      localStorage.setItem(preference, value);
      temporaryChoice = null;
    } catch {
      temporaryChoice = value;
    }
    warning.hidden = !temporaryChoice;
    applyChoice();
  }

  document.querySelectorAll('.metrics-info').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => settings.showModal());
  });
  document.getElementById('metrics-ok').addEventListener('click', () => choose('on'));
  document.getElementById('metrics-off').addEventListener('click', () => choose('off'));
  toggle.addEventListener('click', () => choose(enabled ? 'off' : 'on'));
  window.addEventListener('storage', event => {
    if (event.key === preference || event.key === null) applyChoice();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) applyChoice();
  });

  function goal(name, placement) {
    if (!active) return;
    window.ym(counter, 'reachGoal', name, {
      language: document.documentElement.lang,
      page: location.pathname.includes('/import/') ? 'import' : 'home',
      placement
    });
  }

  // Only install links count. Review citations also open apps.apple.com.
  for (const link of document.querySelectorAll('a[data-install]')) {
    link.addEventListener('click', () => goal('app_store_click', link.dataset.install));
    link.addEventListener('auxclick', event => {
      if (event.button === 1) goal('app_store_click', link.dataset.install);
    });
  }
  document.querySelector('.qr-open').addEventListener('click', () => {
    if (document.getElementById('qr').open) goal('qr_open', 'qr_button');
  });
  applyChoice();
})();
