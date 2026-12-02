/**
 * Kailas Giri Driving School — interactions & motion
 * Editorial monochrome system (design-system/DESIGN.md): type is the architecture,
 * motion stays quiet and purposeful.
 *
 * GSAP   → hero wordmark reveal (SplitText), split headings, kinetic type, pinned horizontal
 *          process track (ScrollTrigger), counters.
 * Motion → (formerly Framer Motion) in-view reveals, scroll progress, course tabs, cursor-follow
 *          instructor preview, pricing tweens, review slider, FAQ accordion, menu, form feedback,
 *          spring press / magnetic pills.
 *
 * Every effect checks `prefers-reduced-motion` and falls back to the final, static state.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { animate, hover, inView, press, scroll, stagger } from 'motion';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = [0.16, 1, 0.3, 1];

if (!reduceMotion) root.classList.add('motion-ready');

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (n) => String(n).padStart(2, '0');

/* -------------------------------------------------------------------------- */
/* Live clock + "open now" status (nav & footer)                               */
/* -------------------------------------------------------------------------- */
// The school is in Pune, so show Indian Standard Time whatever the visitor's time zone.
const SCHOOL_TIME_ZONE = 'Asia/Kolkata';
// Office hours: Monday–Saturday, 10:00–20:00 (confirm with the school and adjust if needed).
const OPENING_HOURS = { days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], from: 10, to: 20 };

function initClock() {
  const timeEls = $$('[data-clock-time]');
  if (!timeEls.length) return;
  const statusEls = $$('[data-open-status]');
  const dots = $$('[data-status-dot]');
  const tz = SCHOOL_TIME_ZONE ? { timeZone: SCHOOL_TIME_ZONE } : {};
  const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', ...tz });
  const partFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', hourCycle: 'h23', ...tz });

  const tick = () => {
    const now = new Date();
    const parts = Object.fromEntries(partFmt.formatToParts(now).map((p) => [p.type, p.value]));
    const hour = parseInt(parts.hour, 10);
    const open = OPENING_HOURS.days.includes(parts.weekday) && hour >= OPENING_HOURS.from && hour < OPENING_HOURS.to;
    timeEls.forEach((el) => {
      el.textContent = timeFmt.format(now);
      el.setAttribute('datetime', now.toISOString());
    });
    statusEls.forEach((el) => { el.textContent = open ? 'Open now' : 'Closed now'; });
    dots.forEach((d) => d.classList.toggle('is-closed', !open));
  };

  tick();
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, (60 - new Date().getSeconds()) * 1000);
}

/* -------------------------------------------------------------------------- */
/* Hero: wordmark rises letter by letter                                       */
/* -------------------------------------------------------------------------- */
function heroIntro() {
  const title = $('[data-hero-title]');
  const mark = $('[data-wordmark]');
  if (!title || !mark || reduceMotion) return;

  const run = () => {
    const split = SplitText.create(mark, { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' });
    gsap.set(title, { visibility: 'visible' });
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(split.chars, { yPercent: 108, duration: 1.5, stagger: 0.08 }, 0.05)
      .fromTo('[data-hero-fade]', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.45)
      .fromTo('[data-hero-card]', { autoAlpha: 0, y: 48, rotate: -4 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 1.3 }, 0.6)
      .fromTo('[data-whatsapp]', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, clearProps: 'transform' }, 1.1);
  };

  // Split once the web font is ready so line metrics are correct (cap the wait).
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1200)]).then(run);
}

/* -------------------------------------------------------------------------- */
/* Mobile menu                                                                 */
/* -------------------------------------------------------------------------- */
function initMenu() {
  const menu = $('#menu');
  const openBtn = $('[data-menu-open]');
  const closeBtn = $('[data-menu-close]');
  if (!menu || !openBtn || !closeBtn) return;
  const items = $$('[data-menu-item]', menu);
  let open = false;

  const setOpen = (value, { restoreFocus = true } = {}) => {
    open = value;
    openBtn.setAttribute('aria-expanded', String(value));
    document.body.style.overflow = value ? 'hidden' : '';
    if (value) {
      menu.classList.remove('hidden');
      if (!reduceMotion) {
        animate(menu, { opacity: [0, 1] }, { duration: 0.25 });
        animate(items, { opacity: [0, 1], y: [28, 0] }, { duration: 0.7, ease: EASE, delay: stagger(0.05, { startDelay: 0.05 }) });
      }
      closeBtn.focus();
    } else {
      const done = () => menu.classList.add('hidden');
      if (reduceMotion) done();
      else animate(menu, { opacity: 0 }, { duration: 0.2 }).then(done);
      if (restoreFocus) openBtn.focus();
    }
  };

  openBtn.addEventListener('click', () => setOpen(true));
  closeBtn.addEventListener('click', () => setOpen(false));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false, { restoreFocus: false }); });
  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') setOpen(false);
    if (e.key === 'Tab') {
      const focusables = $$('a, button', menu);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches && open) setOpen(false, { restoreFocus: false }); });
}

/* -------------------------------------------------------------------------- */
/* Motion: reveals, scroll progress, micro-interactions                        */
/* -------------------------------------------------------------------------- */
function initReveals() {
  if (reduceMotion) return;
  const clear = (els) => els.forEach((el) => { el.style.transform = ''; });

  $$('[data-reveal]').forEach((el) => {
    inView(el, () => {
      animate(el, { opacity: [0, 1], y: [40, 0] }, { duration: 1, ease: EASE }).then(() => clear([el]));
    }, { amount: 0.1 });
  });

  $$('[data-reveal-group]').forEach((group) => {
    const kids = Array.from(group.children);
    inView(group, () => {
      animate(kids, { opacity: [0, 1], y: [40, 0] }, { duration: 1, ease: EASE, delay: stagger(0.08) }).then(() => clear(kids));
    }, { amount: 0.1 });
  });
}

function initScrollProgress() {
  const bar = $('#scroll-progress');
  if (bar) scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }));
}

function initPress() {
  if (reduceMotion) return;
  press('.pill, .pill-option span, .whatsapp-fab', (el) => {
    animate(el, { scale: 0.96 }, { type: 'spring', stiffness: 700, damping: 30 });
    return () => animate(el, { scale: 1 }, { type: 'spring', stiffness: 500, damping: 20 });
  });
}

function initMagnetic() {
  if (reduceMotion || !finePointer) return;
  $$('[data-magnetic]').forEach((el) => {
    hover(el, () => {
      const move = (e) => {
        const r = el.getBoundingClientRect();
        animate(el, { x: (e.clientX - (r.left + r.width / 2)) * 0.2, y: (e.clientY - (r.top + r.height / 2)) * 0.3 }, { type: 'spring', stiffness: 320, damping: 18, mass: 0.6 });
      };
      el.addEventListener('pointermove', move);
      return () => {
        el.removeEventListener('pointermove', move);
        animate(el, { x: 0, y: 0 }, { type: 'spring', stiffness: 260, damping: 14 });
      };
    });
  });
}

/* -------------------------------------------------------------------------- */
/* GSAP: split headings, kinetic type, counters, showcase sparkles             */
/* -------------------------------------------------------------------------- */
function initSplitHeadings() {
  if (reduceMotion) return;
  $$('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'words,lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 115,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.03,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  });
}

function initKinetic() {
  const row = $('[data-kinetic]');
  if (!row || reduceMotion) return;
  gsap.fromTo(row, { xPercent: 0 }, {
    xPercent: -38,
    ease: 'none',
    scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
  });
}

function initCounters() {
  if (reduceMotion) return;
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const fmt = (v) => v.toFixed(decimals);
    const state = { v: 0 };
    el.textContent = fmt(0);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => gsap.to(state, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(state.v); } }),
    });
  });
}

function initSparkles() {
  if (reduceMotion) return;
  $$('[data-sparkle]').forEach((el, i) => {
    gsap.to(el, { rotate: i % 2 ? -360 : 360, duration: 18 + i * 4, repeat: -1, ease: 'none' });
    gsap.to(el, { y: i % 2 ? 14 : -14, duration: 3 + i * 0.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  });
}

/* -------------------------------------------------------------------------- */
/* Courses: service list as accessible vertical tabs                           */
/* -------------------------------------------------------------------------- */
function initCourses() {
  const tabs = $$('[role="tab"][data-name]');
  const panel = $('[data-course-panel]');
  if (!tabs.length || !panel) return;
  const out = {
    name: $('[data-course-name]'),
    desc: $('[data-course-desc]'),
    vehicle: $('[data-course-vehicle]'),
    for: $('[data-course-for]'),
    trainer: $('[data-course-trainer]'),
    fees: $('[data-course-fees]'),
    stat: $('[data-course-stat]'),
    counts: $$('[data-course-count]'),
    book: $('[data-course-book]'),
  };
  const desktop = window.matchMedia('(min-width: 1024px)');
  let current = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
  let hoverTimer;

  // Phones: the details sit below the list, so bring them into view after a tap.
  const revealPanel = () => {
    if (desktop.matches) return;
    const r = panel.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight - 96) {
      panel.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  const apply = (tab, i) => {
    const d = tab.dataset;
    out.name.textContent = d.name;
    out.desc.textContent = d.desc;
    out.vehicle.textContent = d.vehicle;
    out.for.textContent = d.for;
    out.trainer.textContent = d.trainer;
    out.fees.textContent = d.fees;
    out.stat.textContent = d.stat;
    out.counts.forEach((el) => { el.textContent = `${pad(i + 1)} / ${pad(tabs.length)}`; });
    out.book.textContent = `Book ${d.name}`;
    out.book.dataset.course = d.name;
  };

  const select = (i, { focus = false } = {}) => {
    if (i === current) { if (focus) tabs[i].focus(); return; }
    current = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tabs[i].id);
    if (focus) tabs[i].focus();

    if (reduceMotion) { apply(tabs[i], i); return; }
    animate(panel, { opacity: 0, y: 6 }, { duration: 0.14 }).then(() => {
      apply(tabs[i], i);
      animate(panel, { opacity: [0, 1], y: [10, 0] }, { duration: 0.45, ease: EASE });
    });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      select(i);
      revealPanel();
    });
    tab.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const map = { ArrowDown: (i + 1) % n, ArrowRight: (i + 1) % n, ArrowUp: (i - 1 + n) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 };
      if (e.key in map) {
        e.preventDefault();
        select(map[e.key], { focus: true });
      }
    });
    if (finePointer) {
      tab.addEventListener('mouseenter', () => { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => select(i), 90); });
      tab.addEventListener('mouseleave', () => clearTimeout(hoverTimer));
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Process: pinned horizontal track (desktop)                                  */
/* -------------------------------------------------------------------------- */
function initProcess() {
  const section = $('[data-journey]');
  const track = $('[data-journey-track]');
  const line = $('[data-journey-line]');
  const dot = $('[data-journey-dot]');
  if (!section || !track) return;
  const steps = $$('[data-step]', track);

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    section.classList.add('is-pinned');
    const distance = () => Math.max(0, track.scrollWidth - section.clientWidth);
    const setActive = (p) => steps.forEach((s, i) => s.classList.toggle('is-active', p >= (i / steps.length) * 0.98));
    setActive(0);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'center center',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => setActive(self.progress),
      },
    });
    tl.to(track, { x: () => -distance(), ease: 'none' }, 0)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0)
      .fromTo(dot, { x: 0 }, { x: () => line.parentElement.clientWidth - 8, ease: 'none' }, 0);

    return () => {
      section.classList.remove('is-pinned');
      steps.forEach((s) => s.classList.remove('is-active'));
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Instructors: Ink preview card follows the cursor (Motion springs)           */
/* -------------------------------------------------------------------------- */
function initInstructorPreview() {
  const list = $('[data-instructors]');
  const card = $('[data-preview-card]');
  if (!list || !card) return;
  if (reduceMotion || !finePointer) { card.remove(); return; }
  const initials = $('[data-preview-initials]', card);
  const meta = $('[data-preview-meta]', card);
  const spring = { type: 'spring', stiffness: 240, damping: 26, mass: 0.6 };
  let shown = false;

  const place = (e, instant) => {
    const x = e.clientX + 28;
    const y = e.clientY - card.offsetHeight / 2;
    animate(card, { x, y }, instant ? { duration: 0 } : spring);
  };

  list.addEventListener('pointerenter', (e) => place(e, true));
  list.addEventListener('pointermove', (e) => place(e, false));
  $$('.instructor-row', list).forEach((row) => {
    row.addEventListener('pointerenter', () => {
      initials.textContent = row.dataset.initials;
      meta.textContent = row.dataset.meta;
      if (!shown) {
        shown = true;
        animate(card, { opacity: 1, scale: [0.85, 1] }, { duration: 0.3, ease: EASE });
      }
    });
  });
  list.addEventListener('pointerleave', () => {
    shown = false;
    animate(card, { opacity: 0, scale: 0.85 }, { duration: 0.2 });
  });
}

/* -------------------------------------------------------------------------- */
/* Pricing: manual / automatic                                                 */
/* -------------------------------------------------------------------------- */
function initPricing() {
  const group = $('[data-price-toggle]');
  if (!group) return;
  const buttons = $$('[data-mode]', group);
  const prices = $$('#pricing [data-price]');
  let mode = 'manual';

  buttons.forEach((btn) => btn.addEventListener('click', () => {
    const next = btn.dataset.mode;
    if (next === mode) return;
    mode = next;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    prices.forEach((el) => {
      const from = parseFloat(el.textContent.replace(/[^\d.]/g, '')) || 0;
      const to = parseFloat(el.dataset[next]);
      if (reduceMotion) { el.textContent = String(to); return; }
      animate(from, to, { duration: 0.7, ease: EASE, onUpdate: (v) => { el.textContent = String(Math.round(v)); } });
    });
    const radio = $(`input[name="transmission"][value="${next}"]`);
    if (radio) radio.checked = true;
  }));
}

function initPrefill() {
  const select = $('#f-course');
  if (!select) return;
  const choose = (label) => {
    const opt = Array.from(select.options).find((o) => o.text === label);
    if (opt) select.value = opt.value || opt.text;
  };
  $$('[data-plan]').forEach((a) => a.addEventListener('click', () => choose(`${a.dataset.plan} package`)));
  $$('[data-course-book]').forEach((a) => a.addEventListener('click', () => choose(a.dataset.course)));
}

/* -------------------------------------------------------------------------- */
/* Reviews: quote slider                                                       */
/* -------------------------------------------------------------------------- */
function initQuotes() {
  const rootEl = $('[data-quotes]');
  if (!rootEl) return;
  const quotes = $$('[data-quote]', rootEl);
  const stage = $('[data-quote-stage]', rootEl);
  const indexEl = $('[data-quote-index]', rootEl);
  $('[data-quote-total]', rootEl).textContent = pad(quotes.length);
  let i = 0;
  let busy = false;
  let timer = null;
  let paused = false;
  let visible = false;

  quotes.forEach((q, j) => { q.hidden = j !== 0; });

  const show = (n, user) => {
    if (busy) return;
    const prev = quotes[i];
    i = (n + quotes.length) % quotes.length;
    const next = quotes[i];
    indexEl.textContent = pad(i + 1);
    stage.setAttribute('aria-live', user ? 'polite' : 'off');
    if (reduceMotion) { prev.hidden = true; next.hidden = false; return; }
    busy = true;
    animate(prev, { opacity: [1, 0], y: [0, -14] }, { duration: 0.22 }).then(() => {
      prev.hidden = true;
      prev.style.transform = '';
      next.hidden = false;
      return animate(next, { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, ease: EASE });
    }).then(() => { next.style.transform = ''; busy = false; });
  };

  $('[data-quote-prev]', rootEl).addEventListener('click', () => show(i - 1, true));
  $('[data-quote-next]', rootEl).addEventListener('click', () => show(i + 1, true));

  if (reduceMotion) return;
  const schedule = () => {
    clearInterval(timer);
    timer = setInterval(() => { if (!paused && visible && !document.hidden) show(i + 1, false); }, 7000);
  };
  rootEl.addEventListener('pointerenter', () => { paused = true; });
  rootEl.addEventListener('pointerleave', () => { paused = false; });
  rootEl.addEventListener('focusin', () => { paused = true; });
  rootEl.addEventListener('focusout', () => { paused = false; });
  inView(rootEl, () => {
    visible = true;
    return () => { visible = false; };
  });
  schedule();
}

/* -------------------------------------------------------------------------- */
/* FAQ accordion                                                               */
/* -------------------------------------------------------------------------- */
function initFaq() {
  $$('[data-faq] button[aria-controls]').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      if (reduceMotion) { panel.hidden = open; return; }
      if (!open) {
        panel.hidden = false;
        animate(panel, { height: [0, panel.scrollHeight], opacity: [0, 1] }, { duration: 0.45, ease: EASE })
          .then(() => { panel.style.height = 'auto'; });
      } else {
        animate(panel, { height: [panel.offsetHeight, 0], opacity: [1, 0] }, { duration: 0.3, ease: [0.4, 0, 0.2, 1] })
          .then(() => { panel.hidden = true; panel.style.height = ''; });
      }
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Booking form — inline validation (monochrome: text + dashed rule, no colour) */
/* -------------------------------------------------------------------------- */
function initForm() {
  const form = $('[data-booking-form]');
  if (!form) return;
  const success = $('[data-form-success]');
  const status = $('[data-form-status]');
  const submit = $('[data-submit]', form);
  const label = $('[data-submit-label]', form);

  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.elements.date.min = today;

  const rules = {
    name: (v) => v.trim().length >= 2 || 'Please enter your full name.',
    phone: (v) => (/^[+()\d\s.-]{10,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 10) || 'Please enter a valid mobile number, e.g. 98765 43210.',
    email: (v) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address, e.g. you@example.com.',
    course: (v) => v !== '' || 'Please choose a course.',
    date: (v) => !v || v >= today || 'Please choose today or a future date.',
  };
  const fields = Object.keys(rules).map((name) => form.elements[name]);

  const validate = (field) => {
    const result = rules[field.name](field.value);
    const error = document.getElementById(`${field.id}-error`);
    if (result === true) {
      field.removeAttribute('aria-invalid');
      error.hidden = true;
      error.textContent = '';
      return true;
    }
    field.setAttribute('aria-invalid', 'true');
    error.hidden = false;
    error.textContent = `Error: ${result}`;
    return false;
  };

  fields.forEach((f) => {
    f.addEventListener('blur', () => { if (f.value || f.hasAttribute('aria-invalid')) validate(f); });
    f.addEventListener('input', () => { if (f.hasAttribute('aria-invalid')) validate(f); });
    f.addEventListener('change', () => { if (f.tagName === 'SELECT' || f.type === 'date') validate(f); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const valid = fields.map(validate);
    const firstInvalid = fields.find((_, i) => !valid[i]);
    if (firstInvalid) {
      status.textContent = 'Please fix the highlighted fields.';
      firstInvalid.focus();
      if (!reduceMotion) animate(submit, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.45 });
      return;
    }

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending…';
    // Integration point: replace this delay with a real request to your backend,
    // e.g. await fetch('/api/bookings', { method: 'POST', body: new FormData(form) });
    await wait(1200);
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    label.textContent = 'Request my free lesson';

    $('[data-success-name]').textContent = form.elements.name.value.trim().split(/\s+/)[0];
    form.hidden = true;
    success.classList.remove('hidden');
    success.focus();
    if (!reduceMotion) animate(success, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, ease: EASE });
  });

  $('[data-form-reset]')?.addEventListener('click', () => {
    form.reset();
    fields.forEach((f) => f.removeAttribute('aria-invalid'));
    success.classList.add('hidden');
    form.hidden = false;
    status.textContent = '';
    form.elements.name.focus();
  });
}

/* -------------------------------------------------------------------------- */
/* WhatsApp button (phones): shows the number for a few seconds after load,   */
/* then shrinks to an icon so it never sits on top of the text you're reading */
/* -------------------------------------------------------------------------- */
function initWhatsApp() {
  const fab = $('[data-whatsapp]');
  if (!fab) return;
  const phone = window.matchMedia('(max-width: 639.98px)');
  let ticking = false;
  let peekDone = false;
  const update = () => {
    fab.classList.toggle('is-compact', phone.matches && (peekDone || window.scrollY > 160));
    ticking = false;
  };
  setTimeout(() => { peekDone = true; update(); }, 5000);
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  phone.addEventListener('change', update);
  update();
}

/* -------------------------------------------------------------------------- */
/* Boot                                                                        */
/* -------------------------------------------------------------------------- */
function boot() {
  const year = $('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  initClock();
  initMenu();
  initProcess(); // pinned trigger first so later triggers measure after its spacer
  initKinetic();
  initSplitHeadings();
  initCounters();
  initSparkles();
  initReveals();
  initScrollProgress();
  initPress();
  initMagnetic();
  initCourses();
  initInstructorPreview();
  initPricing();
  initPrefill();
  initQuotes();
  initFaq();
  initForm();
  initWhatsApp();
  heroIntro();

  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
