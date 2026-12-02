/**
 * Apex Driving Academy — UI & motion
 *
 * GSAP   → preloader, hero intro, split headings, kinetic type, Flip course filter,
 *          pinned journey (MotionPath + DrawSVG), counters, hero parallax.
 * Motion → (formerly Framer Motion) in-view reveals, scroll progress, spring hover / press /
 *          magnetic / tilt, pricing tweens, FAQ accordion, mobile menu, form feedback.
 *
 * Every effect checks `prefers-reduced-motion` and falls back to the final, static state.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { animate, hover, inView, press, scroll, stagger } from 'motion';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, MotionPathPlugin, DrawSVGPlugin);

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE_OUT = [0.16, 1, 0.3, 1];

if (!reduceMotion) root.classList.add('motion-ready');

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let menuOpen = false;

/* -------------------------------------------------------------------------- */
/* Preloader — traffic light                                                   */
/* -------------------------------------------------------------------------- */
function runPreloader() {
  const pre = $('#preloader');
  if (!pre) return Promise.resolve();
  if (reduceMotion) {
    pre.remove();
    return Promise.resolve();
  }
  const [red, amber, green] = $$('.tl', pre);
  const text = $('[data-preloader-text]', pre);
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1500)]);

  return new Promise((resolve) => {
    const tl = gsap.timeline({ onComplete: () => pre.remove() });
    tl.call(() => red.classList.add('on'), null, 0.1)
      .call(() => { red.classList.remove('on'); amber.classList.add('on'); }, null, 0.5)
      .call(() => { tl.pause(); fontsReady.then(() => tl.resume()); }, null, 0.85)
      .call(() => { amber.classList.remove('on'); green.classList.add('on'); text.textContent = 'Go'; }, null, 0.9)
      .to(pre, { yPercent: -100, duration: 0.95, ease: 'expo.inOut' }, 1.25)
      .call(resolve, null, 1.5);
  });
}

/* -------------------------------------------------------------------------- */
/* Hero intro                                                                  */
/* -------------------------------------------------------------------------- */
function heroIntro() {
  window.dispatchEvent(new CustomEvent('apex:intro'));
  if (reduceMotion) return;

  const header = $('[data-header]');
  const lines = $$('.hero-line-inner');
  const items = $$('#home [data-hero]:not([data-hero="hud"])');
  const huds = $$('[data-hero="hud"]');

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(header, { yPercent: -100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, clearProps: 'transform,opacity,visibility' }, 0)
    .fromTo(lines, { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.05)
    .fromTo('#hero-underline-path', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, ease: 'power3.inOut' }, 0.75)
    .fromTo(items, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.09 }, 0.35)
    .fromTo(huds, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 1.3, stagger: 0.14 }, 0.9);

  const gauge = $('#hud-gauge');
  if (gauge) tl.fromTo(gauge, { attr: { 'stroke-dashoffset': 100 } }, { attr: { 'stroke-dashoffset': 2 }, duration: 2.2, ease: 'power3.out' }, 1.1);
}

function initHeroParallax() {
  if (reduceMotion) return;
  gsap.to('[data-hero-content]', {
    y: -120,
    opacity: 0.2,
    ease: 'none',
    scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* -------------------------------------------------------------------------- */
/* Header: glass on scroll, hide on scroll-down, active section                */
/* -------------------------------------------------------------------------- */
function initHeader() {
  const header = $('[data-header]');
  if (!header) return;
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const delta = y - lastY;
    if (Math.abs(delta) > 6) {
      if (delta > 0 && y > 640 && !menuOpen) header.classList.add('is-hidden');
      else header.classList.remove('is-hidden');
      lastY = y;
    }
    if (y < 640) header.classList.remove('is-hidden');
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();

  // Reveal the header whenever keyboard focus moves into it
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
}

function initActiveNav() {
  const links = $$('.nav-link');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const setActive = (id) => {
    links.forEach((l) => {
      const on = l === byId.get(id);
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));
}

/* -------------------------------------------------------------------------- */
/* Mobile menu                                                                 */
/* -------------------------------------------------------------------------- */
function initMobileMenu() {
  const btn = $('[data-menu-toggle]');
  const menu = $('#mobile-menu');
  if (!btn || !menu) return;
  const iconUse = $('[data-menu-icon] use', btn);
  const items = $$('[data-menu-item]', menu);
  const header = $('[data-header]');

  const setOpen = (open, { restoreFocus = false } = {}) => {
    menuOpen = open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    iconUse.setAttribute('href', open ? '#i-x' : '#i-menu');
    document.body.style.overflow = open ? 'hidden' : '';

    if (open) {
      header.classList.remove('is-hidden');
      menu.classList.remove('hidden');
      if (!reduceMotion) {
        animate(menu, { opacity: [0, 1] }, { duration: 0.3 });
        animate(items, { opacity: [0, 1], y: [36, 0] }, { duration: 0.7, ease: EASE_OUT, delay: stagger(0.05, { startDelay: 0.08 }) });
      }
      $('a', menu)?.focus();
    } else {
      const done = () => menu.classList.add('hidden');
      if (reduceMotion) done();
      else animate(menu, { opacity: 0 }, { duration: 0.22 }).then(done);
      if (restoreFocus) btn.focus();
    }
  };

  btn.addEventListener('click', () => setOpen(!menuOpen));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });

  document.addEventListener('keydown', (e) => {
    if (!menuOpen) return;
    if (e.key === 'Escape') {
      setOpen(false, { restoreFocus: true });
      return;
    }
    if (e.key === 'Tab') {
      // Simple focus trap: toggle button + menu links
      const focusables = [btn, ...$$('a', menu)];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches && menuOpen) setOpen(false);
  });
}

/* -------------------------------------------------------------------------- */
/* Motion: reveals, scroll progress, micro-interactions                        */
/* -------------------------------------------------------------------------- */
function initReveals() {
  if (reduceMotion) return;
  const clearTransform = (els) => els.forEach((el) => { el.style.transform = ''; });

  $$('[data-reveal]').forEach((el) => {
    const delay = parseFloat(el.dataset.delay || '0');
    inView(el, () => {
      animate(el, { opacity: [0, 1], y: [36, 0] }, { duration: 0.95, delay, ease: EASE_OUT })
        .then(() => clearTransform([el]));
    }, { amount: 0.12 });
  });

  $$('[data-reveal-group]').forEach((group) => {
    const kids = Array.from(group.children);
    inView(group, () => {
      animate(kids, { opacity: [0, 1], y: [44, 0] }, { duration: 0.95, ease: EASE_OUT, delay: stagger(0.09) })
        .then(() => clearTransform(kids));
    }, { amount: 0.08 });
  });
}

function initScrollProgress() {
  const bar = $('#scroll-progress');
  if (!bar) return;
  bar.style.transform = 'scaleX(0)';
  scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }));
}

function initPressFeedback() {
  if (reduceMotion) return;
  press('.btn, .filter-btn, .toggle-btn, [data-faq] button', (el) => {
    animate(el, { scale: 0.96 }, { type: 'spring', stiffness: 700, damping: 30 });
    return () => animate(el, { scale: 1 }, { type: 'spring', stiffness: 500, damping: 18 });
  });
}

function initMagnetic() {
  if (reduceMotion || !finePointer) return;
  $$('[data-magnetic]').forEach((el) => {
    hover(el, () => {
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        animate(el, { x: dx * 0.2, y: dy * 0.32 }, { type: 'spring', stiffness: 320, damping: 18, mass: 0.6 });
      };
      el.addEventListener('pointermove', move);
      return () => {
        el.removeEventListener('pointermove', move);
        animate(el, { x: 0, y: 0 }, { type: 'spring', stiffness: 260, damping: 14 });
      };
    });
  });
}

function initTilt() {
  if (reduceMotion || !finePointer) return;
  $$('[data-tilt]').forEach((card) => {
    hover(card, () => {
      const move = (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        animate(card, { rotateY: px * 10, rotateX: -py * 10, y: -6, transformPerspective: 900 }, { type: 'spring', stiffness: 260, damping: 22 });
      };
      card.addEventListener('pointermove', move);
      return () => {
        card.removeEventListener('pointermove', move);
        animate(card, { rotateY: 0, rotateX: 0, y: 0 }, { type: 'spring', stiffness: 200, damping: 18 });
      };
    });
  });
}

function initBars() {
  if (reduceMotion) return;
  $$('[data-bar]').forEach((bar) => {
    const target = parseFloat(bar.style.getPropertyValue('--v')) || 1;
    bar.style.transform = 'scaleX(0)';
    inView(bar, () => {
      animate(bar, { scaleX: [0, target] }, { duration: 1.5, delay: 0.35, ease: EASE_OUT });
    }, { amount: 0.6 });
  });
}

/* -------------------------------------------------------------------------- */
/* Marquees (ticker + reviews)                                                 */
/* -------------------------------------------------------------------------- */
function initMarquees() {
  $$('[data-marquee]').forEach((m) => {
    const track = $('[data-marquee-track]', m);
    if (!track) return;
    if (reduceMotion) {
      m.classList.add('overflow-x-auto');
      m.style.maskImage = 'none';
      return;
    }
    const originals = Array.from(track.children);
    const cloneSet = () => originals.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('inert', '');
      track.appendChild(c);
    });
    // Make one "half" at least as wide as the viewport, then duplicate it for a seamless -50% loop.
    const setWidth = track.scrollWidth || 1;
    const reps = Math.max(1, Math.ceil((window.innerWidth * 1.1) / setWidth));
    for (let i = 1; i < reps; i++) cloneSet();
    const half = Array.from(track.children);
    half.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('inert', '');
      track.appendChild(c);
    });
    track.classList.add(m.dataset.direction === 'reverse' ? 'animate-marquee-reverse' : 'animate-marquee');
  });
}

/* -------------------------------------------------------------------------- */
/* GSAP: split headings, kinetic type, counters                               */
/* -------------------------------------------------------------------------- */
function initSplitHeadings() {
  if (reduceMotion) return;
  $$('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'words,lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 115,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.035,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  });
}

function initKinetic() {
  if (reduceMotion) return;
  const left = $('[data-kinetic="left"]');
  const right = $('[data-kinetic="right"]');
  if (!left || !right) return;
  const trigger = left.parentElement;
  const st = { trigger, start: 'top bottom', end: 'bottom top', scrub: 0.8 };
  gsap.fromTo(left, { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: st });
  gsap.fromTo(right, { xPercent: -28 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...st } });
}

function initCounters() {
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    if (reduceMotion) return;
    const state = { v: 0 };
    el.textContent = fmt(0);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => gsap.to(state, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(state.v); } }),
    });
  });
}

/* -------------------------------------------------------------------------- */
/* GSAP Flip: course filter                                                    */
/* -------------------------------------------------------------------------- */
function initCourseFilter() {
  const grid = $('[data-courses]');
  if (!grid) return;
  const cards = $$('[data-category]', grid);
  const buttons = $$('[data-filter]');
  const status = $('[data-filter-status]');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

      const state = Flip.getState(cards);
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category.split(' ').includes(filter);
        card.hidden = !match;
        if (match) shown += 1;
      });
      if (status) status.textContent = `Showing ${shown} course${shown === 1 ? '' : 's'}`;
      if (reduceMotion) return;

      Flip.from(state, {
        duration: 0.7,
        ease: 'power3.inOut',
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.88, duration: 0.4, ease: 'power2.in' }),
      });
    });
  });
}

/* -------------------------------------------------------------------------- */
/* GSAP: pinned journey — car follows the road, steps light up                 */
/* -------------------------------------------------------------------------- */
function initJourney() {
  const stage = $('[data-journey-stage]');
  const road = $('#journey-road');
  const progress = $('#journey-progress');
  const car = $('#journey-car');
  if (!stage || !road || !progress || !car) return;

  const steps = $$('[data-step]');
  const markers = $$('.journey-marker');
  const stops = [0.04, 0.27, 0.5, 0.73, 0.96];

  // Place milestone markers exactly on the path
  const len = road.getTotalLength();
  markers.forEach((m, i) => {
    const p = road.getPointAtLength(len * stops[i]);
    m.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  });

  const setActive = (prog) => steps.forEach((s, i) => s.classList.toggle('is-active', prog >= stops[i] - 0.035));
  const motionPath = { path: road, align: road, alignOrigin: [0.5, 0.5], autoRotate: true };

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    if (reduceMotion) {
      gsap.set(car, { motionPath: { ...motionPath, start: 0.995, end: 0.995 } });
      return undefined;
    }
    stage.classList.add('journey-pinned');
    setActive(0);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=170%',
        scrub: 0.8,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => setActive(self.progress),
      },
    });
    tl.fromTo(progress, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none' }, 0)
      .fromTo(car, { motionPath: { ...motionPath, start: 0, end: 0 } }, { motionPath: { ...motionPath, start: 0, end: 1 }, ease: 'none' }, 0);

    return () => {
      stage.classList.remove('journey-pinned');
      steps.forEach((s) => s.classList.remove('is-active'));
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Pricing toggle (Motion spring + number tween)                               */
/* -------------------------------------------------------------------------- */
function initPricing() {
  const group = $('[data-price-toggle]');
  if (!group) return;
  const thumb = $('[data-toggle-thumb]', group);
  const buttons = $$('[data-mode]', group);
  const prices = $$('[data-price]');
  let mode = 'manual';

  const setMode = (next) => {
    if (next === mode) return;
    mode = next;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === next)));
    const x = next === 'automatic' ? '100%' : '0%';
    if (reduceMotion) thumb.style.transform = `translateX(${x})`;
    else animate(thumb, { x }, { type: 'spring', stiffness: 420, damping: 34 });

    prices.forEach((el) => {
      const from = parseFloat(el.textContent.replace(/[^\d.]/g, '')) || 0;
      const to = parseFloat(el.dataset[next]);
      if (reduceMotion) {
        el.textContent = to.toLocaleString('en-US');
        return;
      }
      animate(from, to, { duration: 0.7, ease: EASE_OUT, onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString('en-US'); } });
      animate(el, { scale: [0.92, 1] }, { type: 'spring', stiffness: 500, damping: 18 });
    });

    const radio = $(`input[name="transmission"][value="${next}"]`);
    if (radio) radio.checked = true;
  };

  buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
}

/* Pre-fill the booking form from course / plan CTAs */
function initPrefill() {
  const select = $('#f-course');
  if (!select) return;
  const choose = (label) => {
    const opt = Array.from(select.options).find((o) => o.text === label);
    if (opt) select.value = opt.value || opt.text;
  };
  $$('[data-plan]').forEach((a) => a.addEventListener('click', () => choose(`${a.dataset.plan} package`)));
  $$('#courses a[href="#book"]').forEach((a) => {
    a.addEventListener('click', () => choose(a.closest('article')?.querySelector('h3')?.textContent.trim() || ''));
  });
}

/* -------------------------------------------------------------------------- */
/* FAQ accordion (Motion height animation)                                     */
/* -------------------------------------------------------------------------- */
function initFaq() {
  $$('[data-faq] button[aria-controls]').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      if (reduceMotion) {
        panel.hidden = open;
        return;
      }
      if (!open) {
        panel.hidden = false;
        const h = panel.scrollHeight;
        animate(panel, { height: [0, h], opacity: [0, 1] }, { duration: 0.45, ease: EASE_OUT })
          .then(() => { panel.style.height = 'auto'; });
      } else {
        animate(panel, { height: [panel.offsetHeight, 0], opacity: [1, 0] }, { duration: 0.32, ease: [0.4, 0, 0.2, 1] })
          .then(() => { panel.hidden = true; panel.style.height = ''; });
      }
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Booking form — inline validation + success state                            */
/* -------------------------------------------------------------------------- */
function initForm() {
  const form = $('[data-booking-form]');
  if (!form) return;
  const success = $('[data-form-success]');
  const status = $('[data-form-status]');
  const submit = $('[data-submit]', form);
  const label = $('[data-submit-label]', form);
  const icon = $('[data-submit-icon]', form);
  const spinner = Object.assign(document.createElement('span'), { className: 'spinner' });
  spinner.setAttribute('aria-hidden', 'true');

  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.elements.date.min = today;

  const rules = {
    name: (v) => v.trim().length >= 2 || 'Please enter your full name.',
    phone: (v) => (/^[+()\d\s.-]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7) || 'Please enter a valid phone number, e.g. (555) 123-4567.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address, e.g. you@example.com.',
    course: (v) => v !== '' || 'Please choose a course or package.',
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
    error.textContent = result;
    return false;
  };

  fields.forEach((f) => {
    f.addEventListener('blur', () => { if (f.value || f.hasAttribute('aria-invalid')) validate(f); });
    f.addEventListener('input', () => { if (f.hasAttribute('aria-invalid')) validate(f); });
    f.addEventListener('change', () => { if (f.tagName === 'SELECT' || f.type === 'date') validate(f); });
  });

  const setLoading = (loading) => {
    submit.disabled = loading;
    submit.setAttribute('aria-busy', String(loading));
    label.textContent = loading ? 'Sending…' : 'Request my free lesson';
    if (loading) icon.replaceWith(spinner);
    else if (spinner.isConnected) spinner.replaceWith(icon);
  };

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

    setLoading(true);
    // Integration point: replace this delay with a real request to your backend,
    // e.g. await fetch('/api/bookings', { method: 'POST', body: new FormData(form) });
    await wait(1200);
    setLoading(false);

    const first = form.elements.name.value.trim().split(/\s+/)[0];
    $('[data-success-name]').textContent = first;
    form.hidden = true;
    success.classList.remove('hidden');
    success.classList.add('flex');
    success.focus();
    if (!reduceMotion) {
      animate(success, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, ease: EASE_OUT });
      animate($('[data-success-check]'), { pathLength: [0, 1] }, { duration: 0.8, delay: 0.25, ease: EASE_OUT });
    }
  });

  $('[data-form-reset]')?.addEventListener('click', () => {
    form.reset();
    fields.forEach((f) => f.removeAttribute('aria-invalid'));
    success.classList.add('hidden');
    success.classList.remove('flex');
    form.hidden = false;
    status.textContent = '';
    form.elements.name.focus();
  });
}

/* -------------------------------------------------------------------------- */
/* Mobile sticky CTA                                                           */
/* -------------------------------------------------------------------------- */
function initStickyCta() {
  const bar = $('[data-sticky-cta]');
  const hero = $('#home');
  const book = $('#book');
  const footer = $('footer');
  if (!bar || !hero || !book) return;
  let pastHero = false;
  let nearEnd = false;
  const update = () => bar.classList.toggle('is-visible', pastHero && !nearEnd);
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; update(); }).observe(hero);
  const endIo = new IntersectionObserver((entries) => {
    nearEnd = entries.some((e) => e.isIntersecting) || [book, footer].some((el) => el && el.getBoundingClientRect().top < window.innerHeight);
    update();
  }, { threshold: 0 });
  endIo.observe(book);
  if (footer) endIo.observe(footer);
}

/* -------------------------------------------------------------------------- */
/* Boot                                                                        */
/* -------------------------------------------------------------------------- */
function boot() {
  const year = $('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  initHeader();
  initActiveNav();
  initMobileMenu();
  initMarquees();
  initHeroParallax();
  initJourney(); // create the pinned trigger before triggers further down the page
  initKinetic();
  initSplitHeadings();
  initCounters();
  initReveals();
  initBars();
  initScrollProgress();
  initPressFeedback();
  initMagnetic();
  initTilt();
  initCourseFilter();
  initPricing();
  initPrefill();
  initFaq();
  initForm();
  initStickyCta();

  runPreloader().then(heroIntro);

  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
