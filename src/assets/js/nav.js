(() => {
  'use strict';

  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  if (!/Mac|iPhone|iPad/i.test(platform)) {
    document.querySelectorAll('.search-kbd').forEach((el) => {
      el.textContent = 'Ctrl K';
    });
  }

  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('sidebar');
  const backdrop = document.querySelector('.drawer-backdrop');
  const closeBtn = nav && nav.querySelector('.drawer-close');
  if (!btn || !nav || !backdrop || !closeBtn) return;

  const isOpen = () => nav.classList.contains('is-open');

  const focusables = () =>
    Array.from(nav.querySelectorAll('a[href], button, summary, [tabindex]:not([tabindex="-1"])')).filter(
      (el) => el.offsetParent !== null || el === closeBtn,
    );

  const open = () => {
    nav.classList.add('is-open');
    backdrop.hidden = false;
    document.body.classList.add('drawer-open');
    btn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  };

  const close = (restoreFocus = true) => {
    if (!isOpen()) return;
    nav.classList.remove('is-open');
    backdrop.hidden = true;
    document.body.classList.remove('drawer-open');
    btn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) btn.focus();
  };

  btn.addEventListener('click', open);
  backdrop.addEventListener('click', () => close());
  closeBtn.addEventListener('click', () => close());

  nav.addEventListener('click', (e) => {
    if (isOpen() && e.target.closest('a[href]')) close(false);
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const idx = items.indexOf(document.activeElement);
    if (e.shiftKey && (idx <= 0)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (idx === -1 || idx === items.length - 1)) {
      e.preventDefault();
      first.focus();
    }
  });

  const mq = window.matchMedia('(min-width: 900px)');
  const onChange = (e) => {
    if (e.matches) close(false);
  };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
})();
