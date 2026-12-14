const L = (he, en) => (document.documentElement.lang === 'en' ? en : he);
const menu = document.querySelector('[data-menu]');
const drawer = document.querySelector('#navigation');
const lead = document.querySelector('#lead-dialog');
const contactFrame = lead?.querySelector('[data-contact-frame]');

function contactEvent(name, source, placement) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: name,
    contact_channel: source,
    contact_placement: placement,
    page_path: location.pathname
  });
}

menu?.addEventListener('click', (event) => {
  if (!drawer?.showModal) return;
  event.preventDefault();
  if (!drawer.open) drawer.showModal();
  menu.setAttribute('aria-expanded', 'true');
});
drawer?.addEventListener('close', () => menu.setAttribute('aria-expanded', 'false'));

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom
    ) dialog.close();
  });
}

let leadTrigger;
document.addEventListener('click', (event) => {
  const action = event.target.closest('a[data-channel]');
  if (!action) return;
  contactEvent('by_contact_intent', action.dataset.channel, action.dataset.placement);
  if (!action.hasAttribute('data-lead') || !lead?.showModal) return;
  event.preventDefault();
  leadTrigger = drawer?.contains(action) ? menu : action;
  if (drawer?.open) drawer.close();
  if (contactFrame && !contactFrame.hasAttribute('src')) {
    contactFrame.addEventListener('load', () => contactFrame.parentElement.removeAttribute('data-loading'), { once: true });
    contactFrame.src = contactFrame.dataset.src;
  }
  if (!lead.open) lead.showModal();
});
lead?.addEventListener('close', () => leadTrigger?.focus({ preventScroll: true }));

for (const form of document.querySelectorAll('[data-live-form]')) {
  const submit = form.querySelector('button[type=submit]');
  const status = form.querySelector('[data-form-status]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    submit.disabled = true;
    status.textContent = L('שולחים את הפרטים…', 'Sending…');
    const picked = [...form.querySelectorAll('.chip[aria-pressed="true"]')].map((chip) => chip.dataset.topic);
    const note = form.querySelector('textarea');
    const original = note ? note.value : '';
    const extras = [...form.querySelectorAll('[data-extra]')].filter((f) => f.value.trim()).map((f) => f.dataset.extra + ': ' + f.value.trim());
    const header = [...(picked.length ? [L('נושא: ', 'Topic: ') + picked.join(', ')] : []), ...extras];
    if (header.length && note) note.value = header.join('\n') + (original ? '\n' + original : '');
    try {
      if (form.hasAttribute('data-preview')) {
        // Preview host: the form posts to the live B.Y form endpoint; the browser cannot read the reply cross-origin.
        await fetch(form.action, { method: 'POST', body: new FormData(form), mode: 'no-cors' });
      } else {
        const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error('Form rejected');
      }
      status.textContent = L('הפרטים התקבלו. צוות BY יחזור אליכם.', 'Thank you! The B.Y team will be in touch.');
      form.reset();
      for (const chip of form.querySelectorAll('.chip')) chip.setAttribute('aria-pressed', 'false');
      const done = form.parentElement.querySelector('.lead2-done');
      if (done) { form.hidden = true; form.parentElement.querySelectorAll('h2, .lead-subtitle').forEach((n) => { n.hidden = true; }); done.hidden = false; }
      contactEvent('by_lead_submitted', 'form', form.dataset.placement);
    } catch {
      status.textContent = L('לא ניתן היה לאשר את השליחה. אפשר לנסות שוב או לחייג ל-03-9242682.', 'We could not confirm your submission. Please try again or call +972-3-9242682.');
      if (note) note.value = original;
    } finally {
      submit.disabled = false;
    }
  });
}

const background = document.querySelector('[data-video-background]');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupHeroVideo() {
  if (!background || background.dataset.requested || motionPreference.matches || navigator.connection?.saveData) return;
  background.dataset.requested = 'true';
  const videoId = background.dataset.videoBackground;
  const parameters = new URLSearchParams({
    autoplay: '1', loop: '1', playlist: videoId, controls: '0',
    playsinline: '1', enablejsapi: '1', rel: '0', mute: '1',
    modestbranding: '1', iv_load_policy: '3', disablekb: '1', fs: '0', cc_load_policy: '0',
    origin: location.origin
  });
  const frame = document.createElement('iframe');
  frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?' + parameters;
  frame.allow = 'autoplay; encrypted-media';
  frame.tabIndex = -1;
  frame.title = 'שואוריל ברקע';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  background.append(frame);
  const usePoster = () => background.classList.remove('is-playing');
  const bindPlayer = () => {
    const player = new YT.Player(frame, {
      events: {
        onReady(event) {
          event.target.mute();
          if (!motionPreference.matches) event.target.playVideo();
        },
        onStateChange(event) {
          // Reveal the film only once YouTube's start-up title and controls have faded,
          // and hide it again whenever it stops (so no pause/replay UI is ever seen).
          if (event.data === YT.PlayerState.PLAYING) {
            clearTimeout(background._reveal);
            // Phones show YouTube's play/pause bar for a few seconds after start; wait it out.
            const wait = window.matchMedia('(pointer: coarse), (max-width: 900px)').matches ? 5200 : 3000;
            background._reveal = setTimeout(() => background.classList.add('is-playing'), wait);
          } else {
            clearTimeout(background._reveal);
            background.classList.remove('is-playing');
            if (event.data === YT.PlayerState.ENDED || event.data === YT.PlayerState.PAUSED) {
              if (!motionPreference.matches && !document.hidden) event.target.playVideo();
            }
          }
        },
        onAutoplayBlocked: usePoster,
        onError: usePoster
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !motionPreference.matches) player.playVideo?.();
    });
    motionPreference.addEventListener('change', (event) => {
      if (!event.matches) return;
      player.pauseVideo?.();
      usePoster();
    });
  };
  if (window.YT?.Player) {
    bindPlayer();
  } else {
    window.onYouTubeIframeAPIReady = bindPlayer;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.append(script);
  }
}

if (background) {
  const afterPoster = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(setupHeroVideo, { timeout: 650 });
    } else {
      requestAnimationFrame(() => requestAnimationFrame(setupHeroVideo));
    }
  };
  const poster = background.parentElement.querySelector('img');
  if (poster && !poster.complete) {
    poster.addEventListener('load', afterPoster, { once: true });
    poster.addEventListener('error', afterPoster, { once: true });
  } else {
    afterPoster();
  }
}

for (const rail of document.querySelectorAll('[data-rail]')) {
  const scroller = rail.querySelector('[data-rail-scroll]');
  const controls = rail.querySelector('[data-rail-controls]');
  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-scroll]');
    if (!button) return;
    const direction = button.dataset.scroll === 'forward' ? -1 : 1;
    scroller.scrollBy({ left: direction * scroller.clientWidth * .8, behavior: motionPreference.matches ? 'instant' : 'smooth' });
  });
}

for (const container of document.querySelectorAll('[data-filter-group]')) {
  const buttons = [...container.querySelectorAll('[data-filter]')];
  const records = [...container.querySelectorAll('[data-topic]')];
  const search = container.querySelector('input[type=search]');
  const status = container.querySelector('[data-status]');
  let active = 'all';
  const update = () => {
    const phrase = (search?.value || '').trim().toLocaleLowerCase('he');
    let matches = 0;
    for (const record of records) {
      const visible = (active === 'all' || record.dataset.topic === active)
        && (record.dataset.search || record.textContent).toLocaleLowerCase('he').includes(phrase);
      record.hidden = !visible;
      if (visible) matches++;
    }
    if (status) status.textContent = matches ? '' : (container.dataset.empty || 'לא נמצאו תוצאות. אפשר לבחור נושא אחר או לשנות את החיפוש.');
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      active = button.dataset.filter;
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      update();
    });
  }
  search?.addEventListener('input', update);
}

for (const gallery of document.querySelectorAll('[data-case-gallery]')) {
  const photos = [...gallery.querySelectorAll('[data-case-image]')];
  const dialog = gallery.querySelector('[data-case-dialog]');
  const viewer = dialog.querySelector('img');
  const status = dialog.querySelector('[data-case-status]');
  let active = 0;
  let origin;
  const show = (index) => {
    active = (index + photos.length) % photos.length;
    viewer.src = photos[active].href;
    viewer.alt = photos[active].querySelector('img').alt;
    status.textContent = (active + 1) + ' ' + status.dataset.separator + ' ' + photos.length;
  };
  for (const [index, photo] of photos.entries()) {
    photo.addEventListener('click', (event) => {
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      origin = photo;
      show(index);
      dialog.showModal();
    });
  }
  for (const button of dialog.querySelectorAll('[data-case-step]')) {
    button.addEventListener('click', () => show(active + Number(button.dataset.caseStep)));
  }
  if (photos.length === 1) dialog.querySelector('.case-controls').hidden = true;
  dialog.addEventListener('close', () => origin?.focus({ preventScroll: true }));
}

// Premium layer: header state over the hero, and gentle reveal on scroll
const topBar = document.querySelector('[data-top]');
if (topBar?.classList.contains('over-hero')) {
  const setTop = () => topBar.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', setTop, { passive: true });
  setTop();
}
if ('IntersectionObserver' in window && !motionPreference.matches) {
  const targets = document.querySelectorAll('.sectionhead, .pband-head, .pc, .service, .tile, .home-category, .home-about .wrap > *, .answer-grid > *, .stats li, .detail-card, .faq-list, .hc-info, .hc-form');
  for (const node of targets) node.setAttribute('data-reveal', '');
  document.documentElement.classList.add('reveal-ready');
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      seen.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  for (const node of targets) seen.observe(node);
}

// Counter: count up the numeric stats once they enter the viewport
if ('IntersectionObserver' in window && !motionPreference.matches) {
  const counters = document.querySelectorAll('[data-count]');
  const run = (node) => {
    const target = Number(node.dataset.count);
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1400);
      node.textContent = String(Math.max(1, Math.round(target * (1 - Math.pow(1 - t, 3)))));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countWatch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      run(entry.target);
      countWatch.unobserve(entry.target);
    }
  }, { threshold: 0.6 });
  for (const node of counters) countWatch.observe(node);
}

// Lead popup: topic chips, and a fresh form each time it opens
document.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
});
lead?.addEventListener('close', () => {
  const form = lead.querySelector('form[data-live-form]');
  const done = lead.querySelector('.lead2-done');
  if (form && done && !done.hidden) {
    form.hidden = false; done.hidden = true;
    lead.querySelectorAll('.lead2-main > h2, .lead-subtitle').forEach((n) => { n.hidden = false; });
    form.querySelector('[data-form-status]').textContent = '';
  }
});

// 'About the service': highlight the section being read in the table of contents
const tocBody = document.querySelector('[data-toc-body]');
if (tocBody && 'IntersectionObserver' in window) {
  const links = new Map([...document.querySelectorAll('.svc-toc a')].map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const heads = [...tocBody.querySelectorAll('h2[id], h3[id]')];
  const tocWatch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const a of links.values()) a.removeAttribute('aria-current');
      links.get(entry.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-20% 0px -70% 0px' });
  for (const h of heads) tocWatch.observe(h);
}

// ---------- Blog articles ----------
// Video players load YouTube only when the reader presses play
for (const button of document.querySelectorAll('.yt-lite[data-yt]')) {
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    frame.title = button.getAttribute('aria-label') || 'Video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    button.replaceWith(frame);
    frame.focus();
  }, { once: true });
}
// Table of contents: open on desktop, collapse on small screens and after choosing a section there
const postToc = document.querySelector('[data-post-toc]');
if (postToc) {
  const wide = window.matchMedia('(min-width: 1101px)');
  const sync = () => { postToc.open = wide.matches; };
  sync();
  wide.addEventListener?.('change', sync);
  postToc.addEventListener('click', (event) => {
    if (event.target.closest('a') && !wide.matches) postToc.open = false;
  });
  postToc.querySelector('summary').addEventListener('click', (event) => { if (wide.matches) event.preventDefault(); });
  const tocLinks = new Map([...postToc.querySelectorAll('a')].map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const body = document.querySelector('.post-body');
  const progress = document.querySelector('[data-read-progress]');
  const bar = document.createElement('div');
  bar.className = 'read-bar'; bar.innerHTML = '<span></span>';
  document.body.append(bar);
  const heads = [...body.querySelectorAll('h2[id], h3[id], summary[id]')].filter((h) => tocLinks.has(h.id));
  let ticking = false;
  const update = () => {
    ticking = false;
    const rect = body.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, (window.innerHeight * .35 - rect.top) / rect.height));
    progress && (progress.style.width = `${done * 100}%`);
    bar.firstChild.style.width = `${done * 100}%`;
    let current = null;
    for (const h of heads) { if (h.getBoundingClientRect().top < window.innerHeight * .3) current = h; else break; }
    for (const a of tocLinks.values()) a.removeAttribute('aria-current');
    if (current) tocLinks.get(current.id)?.setAttribute('aria-current', 'true');
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}
// Share: copy link
for (const button of document.querySelectorAll('[data-copy-link]')) {
  button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(button.dataset.copyLink); const label = button.textContent; button.textContent = document.documentElement.lang === 'he' ? 'הקישור הועתק ✓' : 'Copied ✓'; setTimeout(() => { button.textContent = label; }, 2000); } catch (error) { /* clipboard not available */ }
  });
}
// FAQ question linked from the table of contents opens its answer
window.addEventListener('hashchange', () => { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t?.tagName === 'SUMMARY') t.parentElement.open = true; });
document.querySelectorAll('.post-toc a').forEach((a) => a.addEventListener('click', () => { const t = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (t?.tagName === 'SUMMARY') t.parentElement.open = true; }));

// ---------- Full-screen menu ----------
const dwGroups = [...document.querySelectorAll('[data-dw-group]')];
if (dwGroups.length) {
  const wideMenu = window.matchMedia('(min-width: 861px)');
  const visual = document.querySelector('[data-dw-image]');
  const show = (group) => {
    for (const g of dwGroups) {
      const on = g === group;
      g.classList.toggle('is-active', on);
      g.querySelector('.dw-dept').setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    const src = group?.dataset.image;
    if (visual && src && visual.getAttribute('src') !== src) {
      visual.classList.remove('is-in');
      const next = new Image();
      next.onload = () => { visual.src = src; requestAnimationFrame(() => visual.classList.add('is-in')); };
      next.src = src;
    }
  };
  const ensureDesktop = () => { if (wideMenu.matches && !dwGroups.some((g) => g.classList.contains('is-active'))) show(dwGroups[0]); };
  for (const g of dwGroups) {
    const button = g.querySelector('.dw-dept');
    button.addEventListener('mouseenter', () => { if (wideMenu.matches) show(g); });
    button.addEventListener('focus', () => { if (wideMenu.matches) show(g); });
    button.addEventListener('click', () => {
      if (wideMenu.matches) { show(g); return; }
      if (g.classList.contains('is-active')) { g.classList.remove('is-active'); button.setAttribute('aria-expanded', 'false'); }
      else show(g);
    });
  }
  menu?.addEventListener('click', () => { ensureDesktop(); const active = dwGroups.find((g) => g.classList.contains('is-active')); if (active && wideMenu.matches) show(active); });
  wideMenu.addEventListener?.('change', ensureDesktop);
}

// Jobs: show the chosen CV file name
for (const input of document.querySelectorAll('[data-cv]')) {
  input.addEventListener('change', () => {
    const name = input.closest('.cv-drop').querySelector('[data-cv-name]');
    name.textContent = input.files[0] ? input.files[0].name : L('צירוף קורות חיים', 'Attach your CV');
    input.closest('.cv-drop').classList.toggle('has-file', !!input.files[0]);
  });
}

// Header: hide when scrolling down, show when scrolling up
(() => {
  const top = document.querySelector('[data-top]');
  if (!top) return;
  let last = window.scrollY, ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const open = document.querySelector('dialog[open]');
      // header stays visible in both directions
      last = y; ticking = false;
    });
  }, { passive: true });
  top.addEventListener('focusin', () => top.classList.remove('is-hidden'));
})();

// Blog index: topic filter, search and "load more"
(() => {
  const box = document.querySelector('[data-blog]');
  if (!box) return;
  const cards = [...box.querySelectorAll('.bcard')];
  const chips = [...box.querySelectorAll('[data-bfilter]')];
  const search = document.querySelector('[data-bsearch]');
  const more = box.querySelector('[data-bmore]');
  const status = box.querySelector('[data-bstatus]');
  const step = 12; let limit = step, topic = 'all';
  const apply = () => {
    const q = (search?.value || '').trim().toLowerCase();
    const matches = cards.filter((c) => (topic === 'all' || c.dataset.topic === topic) && (!q || c.dataset.search.includes(q)));
    cards.forEach((c) => { c.hidden = true; });
    matches.forEach((c, i) => { c.hidden = i >= limit; });
    more.parentElement.hidden = matches.length <= limit;
    status.textContent = q || topic !== 'all' ? (matches.length ? `נמצאו ${matches.length} מאמרים` : 'לא נמצאו מאמרים. נסו מילה אחרת או נושא אחר.') : '';
  };
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    topic = chip.dataset.bfilter; limit = step; apply();
  }));
  search?.addEventListener('input', () => {
    limit = step; apply();
    if (search.value.trim() && window.scrollY < box.offsetTop - 300) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  more.addEventListener('click', () => { limit += step; apply(); });
  apply();
})();
