(() => {
  'use strict';

  const flash = (el, apply, restore) => {
    apply();
    el.classList.add('is-copied');
    clearTimeout(el._copyTimer);
    el._copyTimer = setTimeout(() => {
      restore();
      el.classList.remove('is-copied');
    }, 1500);
  };

  const copyText = (text) =>
    navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'));

  document.querySelectorAll('.code-copy').forEach((btn) => {
    btn.addEventListener('click', () => {
      const block = btn.closest('.code-block');
      const pre = block && block.querySelector('pre');
      if (!pre) return;
      copyText(pre.textContent).then(
        () => flash(btn, () => (btn.textContent = 'Copied'), () => (btn.textContent = 'Copy')),
        () => {
          const range = document.createRange();
          range.selectNodeContents(pre);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || '');
          btn.classList.remove('is-copied');
          const prev = btn.textContent;
          btn.textContent = isMac ? 'Press ⌘C' : 'Press Ctrl+C';
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(() => (btn.textContent = prev === 'Copied' ? 'Copy' : prev), 1500);
        },
      );
    });
  });

  document.querySelectorAll('.copy-link').forEach((btn) => {
    const textNode = () => {
      const nodes = Array.from(btn.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE);
      return nodes[nodes.length - 1];
    };
    btn.addEventListener('click', () => {
      const node = textNode();
      copyText(location.origin + location.pathname).then(
        () => {
          if (!node) return;
          flash(btn, () => (node.textContent = 'Copied'), () => (node.textContent = 'Copy link'));
        },
        () => {},
      );
    });
  });

  const openForHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    let el = target.parentElement;
    let opened = false;
    while (el) {
      if (el.tagName === 'DETAILS' && el.classList.contains('toggle') && !el.open) {
        el.open = true;
        opened = true;
      }
      el = el.parentElement;
    }
    if (opened) target.scrollIntoView();
  };

  document.querySelectorAll('.toc-mobile').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target.closest('a[href]')) d.removeAttribute('open');
    });
  });

  const links = Array.from(document.querySelectorAll('[data-toc-link]'));
  if (links.length) {
    const ids = [];
    links.forEach((a) => {
      const id = decodeURIComponent((a.getAttribute('href') || '').slice(1));
      if (id && !ids.includes(id)) ids.push(id);
    });
    const targets = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const header = document.querySelector('.site-header');
    const toc = document.querySelector('.toc');
    let current = null;
    let ticking = false;

    const update = () => {
      ticking = false;
      if (!targets.length) return;
      const limit = (header ? header.offsetHeight : 0) + 24;
      let active = targets[0];
      for (const t of targets) {
        if (t.getBoundingClientRect().top <= limit) active = t;
        else break;
      }
      if (active.id === current) return;
      current = active.id;
      links.forEach((a) => {
        const on = decodeURIComponent((a.getAttribute('href') || '').slice(1)) === current;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      if (toc) {
        const link = toc.querySelector('[data-toc-link].is-active');
        if (link) {
          const top = link.getBoundingClientRect().top - toc.getBoundingClientRect().top + toc.scrollTop;
          if (top < toc.scrollTop || top + link.offsetHeight > toc.scrollTop + toc.clientHeight) {
            toc.scrollTop = top - toc.clientHeight / 2 + link.offsetHeight / 2;
          }
        }
      }
    };
    const schedule = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    update();
  }

  window.addEventListener('hashchange', openForHash);
  openForHash();
})();
