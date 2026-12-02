/**
 * Kailas Giri Driving School — admin dashboard (demo)
 *
 * Mobile-first: cards + bottom tab bar + bottom sheets on phones, table + side column on desktop.
 * Front-end only: students and payments live in this browser's localStorage, seeded with sample
 * data. A production version needs a backend, an admin login and an SMS / WhatsApp provider.
 */
const STORE_KEY = 'kg-admin-demo-v1';
const TZ = 'Asia/Kolkata';
const COURSES = ['Car (LMV)', 'Heavy vehicle (HMV)', 'Ladies batch'];
const BRANCHES = ['Shivane', 'Warje Malwadi', 'Kondhwe-Dhawade', 'Pashan', 'Bavdhan'];
const DEFAULT_MESSAGE = 'Hi {name}, this is a reminder from Kailas Giri Driving School. Your fees of {amount} are remaining. Please pay at the office or by UPI. Thank you!';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const longDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: TZ });
const hourIST = () => Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(new Date()));
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (list, fn) => list.reduce((t, x) => t + fn(x), 0);
const remaining = (s) => Math.max(0, s.fee - s.paid);
const paidPct = (s) => (s.fee ? Math.min(100, Math.round((Math.min(s.paid, s.fee) / s.fee) * 100)) : 0);
const statusOf = (s) => (remaining(s) === 0 ? 'paid' : s.paid > 0 ? 'partial' : 'unpaid');
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const digits = (s) => String(s).replace(/\D/g, '');
const firstName = (name) => name.trim().split(/\s+/)[0];
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fillMessage = (tpl, s) => tpl.replaceAll('{name}', firstName(s.name)).replaceAll('{amount}', inr.format(remaining(s)));

// Status = state, so it always ships with an icon + label (never colour alone).
const STATUS = {
  paid: { label: 'Paid', icon: 'i-check', cls: 'adm-badge-paid', fill: 'fill-paid' },
  partial: { label: 'Part-paid', icon: 'i-clock', cls: 'adm-badge-partial', fill: 'fill-partial' },
  unpaid: { label: 'Unpaid', icon: 'i-alert', cls: 'adm-badge-unpaid', fill: 'fill-unpaid' },
};
// Decorative identity tints for initials avatars (stable per name).
const TONES = ['tone-indigo', 'tone-teal', 'tone-violet', 'tone-sky', 'tone-amber', 'tone-rose'];
const toneFor = (name) => TONES[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];
const MODE_TONE = { Cash: ['tone-emerald', 'i-banknote'], UPI: ['tone-violet', 'i-phone'], Card: ['tone-sky', 'i-card'] };
const icon = (id, cls = '') => `<svg class="adm-ico ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

/* -------------------------------------------------------------------------- */
/* Data                                                                        */
/* -------------------------------------------------------------------------- */
function seed() {
  // [name, phone, course, branch, fee, paid, joined N days ago] — sample data for the demo
  const rows = [
    ['Rohan Patil', '90000 00101', 'Car (LMV)', 'Shivane', 5500, 5500, 42],
    ['Sneha Kulkarni', '90000 00102', 'Ladies batch', 'Warje Malwadi', 5000, 2000, 6],
    ['Amit Deshmukh', '90000 00103', 'Heavy vehicle (HMV)', 'Shivane', 9500, 4000, 18],
    ['Priya Jadhav', '90000 00104', 'Ladies batch', 'Bavdhan', 5000, 5000, 35],
    ['Sagar Pawar', '90000 00105', 'Car (LMV)', 'Kondhwe-Dhawade', 5500, 0, 3],
    ['Neha Shinde', '90000 00106', 'Car (LMV)', 'Pashan', 5500, 3000, 12],
    ['Vikram More', '90000 00107', 'Heavy vehicle (HMV)', 'Warje Malwadi', 9500, 9500, 50],
    ['Pooja Gaikwad', '90000 00108', 'Ladies batch', 'Shivane', 5000, 0, 2],
    ['Rahul Bhosale', '90000 00109', 'Car (LMV)', 'Bavdhan', 5500, 5500, 27],
    ['Kiran Joshi', '90000 00110', 'Car (LMV)', 'Shivane', 5500, 2500, 9],
  ];
  const modes = ['Cash', 'UPI', 'UPI', 'Card'];
  const students = [];
  const payments = [];
  rows.forEach(([name, phone, course, branch, fee, paid, ago], i) => {
    const id = uid();
    students.push({ id, name, phone: `+91 ${phone}`, course, branch, fee, paid, joined: daysAgo(ago), remindedAt: null, demo: true });
    if (paid > 0) payments.push({ id: uid(), studentId: id, name, amount: paid, mode: modes[i % modes.length], date: daysAgo(Math.max(0, ago - 1)) });
  });
  payments.sort((a, b) => b.date.localeCompare(a.date));
  return { students, payments, message: DEFAULT_MESSAGE };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: fall back to sample data */ }
  return seed();
}

let state = load();
const save = () => {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* demo still works in memory */ }
};

let filter = 'all';
let query = '';
let activeStudentId = null;

/* -------------------------------------------------------------------------- */
/* Rendering                                                                   */
/* -------------------------------------------------------------------------- */
function renderOverview() {
  const list = state.students;
  const billed = sum(list, (s) => s.fee);
  const collected = sum(list, (s) => Math.min(s.paid, s.fee));
  const pendingAmount = sum(list, remaining);
  const pendingList = list.filter((s) => remaining(s) > 0);
  const unpaid = pendingList.filter((s) => s.paid === 0).length;
  const fullyPaid = list.length - pendingList.length;
  const rate = billed ? Math.round((collected / billed) * 100) : 0;
  const recent = list.filter((s) => Date.now() - new Date(s.joined).getTime() <= 30 * 86_400_000).length;
  // Rolling 30 days rather than the calendar month, so the figure isn't ₹0 on the 1st.
  const monthTotal = sum(state.payments.filter((p) => Date.now() - new Date(p.date).getTime() <= 30 * 86_400_000), (p) => p.amount);

  const set = (key, value) => $$(`[data-stat="${key}"]`).forEach((el) => { el.textContent = value; });
  const sub = (key, value) => { $(`[data-sub="${key}"]`).textContent = value; };
  set('collected', inr.format(collected));
  set('rate', `${rate}%`);
  set('billed', `of ${inr.format(billed)} billed`);
  set('pending', inr.format(pendingAmount));
  set('month', inr.format(monthTotal));
  const meter = $('[data-meter]');
  meter.setAttribute('aria-valuenow', String(rate));
  meter.setAttribute('aria-valuetext', `${rate}% of fees collected`);
  $('[data-meter-fill]').style.width = `${rate}%`;

  set('students', list.length);
  sub('students', `${recent} new in 30 days`);
  set('pendingStudents', pendingList.length);
  sub('pendingStudents', `${inr.format(pendingAmount)} due`);
  set('unpaid', unpaid);
  sub('unpaid', unpaid ? 'No payment received' : 'Everyone has paid something');
  set('paid', fullyPaid);
  sub('paid', `of ${plural(list.length, 'student', 'students')}`);

  // Reminder banner + badges
  $$('[data-pending-badge]').forEach((el) => {
    el.textContent = pendingList.length;
    el.hidden = pendingList.length === 0;
  });
  $('[data-banner-title]').textContent = pendingList.length
    ? `${plural(pendingList.length, 'student has', 'students have')} fees remaining`
    : 'All fees collected';
  $('[data-banner-sub]').textContent = pendingList.length
    ? `${inr.format(pendingAmount)} to collect. Send everyone a friendly reminder in one tap.`
    : 'Nothing to remind right now.';
  $$('[data-open-remind]').forEach((b) => { b.disabled = pendingList.length === 0; });

  // Segment counts
  $('[data-count="all"]').textContent = list.length;
  $('[data-count="pending"]').textContent = pendingList.length;
  $('[data-count="paid"]').textContent = fullyPaid;
}

function filteredStudents() {
  const q = query.trim().toLowerCase();
  const qDigits = digits(q);
  return state.students.filter((s) => {
    if (filter === 'pending' && remaining(s) === 0) return false;
    if (filter === 'paid' && remaining(s) > 0) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || (qDigits && digits(s.phone).includes(qDigits));
  });
}

const badge = (s) => {
  const st = STATUS[statusOf(s)];
  return `<span class="adm-badge ${st.cls}">${icon(st.icon)}${st.label}</span>`;
};
const progress = (s) => `<div class="adm-progress" role="presentation"><span class="${STATUS[statusOf(s)].fill}" style="width:${paidPct(s)}%"></span></div>`;
const reminded = (s) => (s.remindedAt ? `<p class="mt-1 flex items-center gap-1 text-[13px] text-adm-muted">${icon('i-bell', 'size-3.5')}Reminded ${shortDate.format(new Date(s.remindedAt))}</p>` : '');

function renderStudents() {
  const rows = filteredStudents();

  // Phones: cards
  $('[data-cards]').innerHTML = rows.map((s) => {
    const owed = remaining(s);
    return `<li class="adm-student">
      <div class="flex items-start gap-3">
        <span class="adm-initials ${toneFor(s.name)}" aria-hidden="true">${esc(initials(s.name))}</span>
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="truncate font-semibold">${esc(s.name)}</p>
              <p class="truncate text-[13px] text-adm-muted">${esc(s.course)} · ${esc(s.branch)}</p>
            </div>
            ${badge(s)}
          </div>
          <div class="mt-3 flex items-baseline justify-between gap-2 text-[13px]">
            <span class="text-adm-muted">Paid ${inr.format(Math.min(s.paid, s.fee))} of ${inr.format(s.fee)}</span>
            <span class="font-semibold tabular-nums">${owed ? `${inr.format(owed)} due` : 'Settled'}</span>
          </div>
          <div class="mt-1.5">${progress(s)}</div>
          ${reminded(s)}
          <div class="mt-3 flex items-center gap-2">
            ${owed ? `<button type="button" class="adm-btn adm-btn-primary adm-btn-touch flex-1" data-collect="${s.id}" aria-label="Collect fee from ${esc(s.name)}">${icon('i-banknote', 'size-4')}Collect</button>
            <button type="button" class="adm-btn adm-btn-secondary adm-btn-touch flex-1" data-remind="${s.id}" aria-label="Send fee reminder to ${esc(s.name)}">${icon('i-wa', 'adm-ico-fill size-4 text-emerald-600')}Remind</button>` : '<span class="flex-1 text-[13px] text-adm-muted">No fees due</span>'}
            <button type="button" class="adm-icon-btn shrink-0" data-remove="${s.id}" aria-label="Remove ${esc(s.name)}">${icon('i-trash', 'size-[18px]')}</button>
          </div>
        </div>
      </div>
    </li>`;
  }).join('');

  // Desktop: table
  $('[data-rows]').innerHTML = rows.map((s) => {
    const owed = remaining(s);
    return `<tr>
      <td><div class="flex items-center gap-3">
        <span class="adm-initials ${toneFor(s.name)}" aria-hidden="true">${esc(initials(s.name))}</span>
        <div class="min-w-0 whitespace-nowrap"><p class="font-semibold">${esc(s.name)}</p><p class="text-[13px] text-adm-muted tabular-nums">${esc(s.phone)}</p>${reminded(s)}</div>
      </div></td>
      <td class="whitespace-nowrap"><p>${esc(s.course)}</p><p class="text-[13px] text-adm-muted">${esc(s.branch)}</p></td>
      <td><div class="w-[150px]"><p class="mb-1.5 text-[13px] text-adm-muted">${inr.format(Math.min(s.paid, s.fee))} of ${inr.format(s.fee)}</p>${progress(s)}</div></td>
      <td class="num font-semibold">${inr.format(owed)}</td>
      <td>${badge(s)}</td>
      <td><div class="flex items-center justify-end gap-2">
        ${owed ? `<button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-collect="${s.id}" aria-label="Collect fee from ${esc(s.name)}">Collect</button>
        <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-remind="${s.id}" aria-label="Send fee reminder to ${esc(s.name)}">${icon('i-wa', 'adm-ico-fill size-4 text-emerald-600')}Remind</button>` : ''}
        <button type="button" class="adm-icon-btn" data-remove="${s.id}" aria-label="Remove ${esc(s.name)}">${icon('i-trash', 'size-[18px]')}</button>
      </div></td>
    </tr>`;
  }).join('');

  $('[data-empty]').classList.toggle('hidden', rows.length > 0);
}

function renderBreakdown() {
  // Meter list: one bar per course, one hue (single measure), share of all pending fees.
  const total = sum(state.students, remaining);
  $('[data-breakdown]').innerHTML = COURSES.map((course) => {
    const inCourse = state.students.filter((s) => s.course === course);
    const owed = sum(inCourse, remaining);
    const due = inCourse.filter((s) => remaining(s) > 0).length;
    const share = total ? Math.round((owed / total) * 100) : 0;
    return `<li>
      <div class="flex items-baseline justify-between gap-3 text-[14px]">
        <span class="font-medium">${esc(course)}</span>
        <span class="font-semibold tabular-nums">${inr.format(owed)}</span>
      </div>
      <div class="adm-bar mt-1.5" role="img" aria-label="${esc(course)}: ${inr.format(owed)}, ${share}% of pending fees"><span style="width:${share}%"></span></div>
      <p class="mt-1 text-[13px] text-adm-muted">${share}% · ${plural(due, 'student', 'students')} with fees due</p>
    </li>`;
  }).join('');
}

function renderPayments() {
  const list = state.payments.slice(0, 6);
  $('[data-payments]').innerHTML = list.length
    ? list.map((p) => {
      const [tone, ic] = MODE_TONE[p.mode] || MODE_TONE.Cash;
      return `<li class="flex items-center gap-3 border-b border-adm-line py-3 last:border-0">
        <span class="adm-kpi-ico ${tone} size-10 shrink-0" aria-hidden="true">${icon(ic)}</span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">${esc(p.name)}</p>
          <p class="text-[13px] text-adm-muted">${esc(p.mode)} · ${shortDate.format(new Date(p.date))}</p>
        </div>
        <span class="font-semibold tabular-nums">+${inr.format(p.amount)}</span>
      </li>`;
    }).join('')
    : '<li class="py-6 text-center text-[14px] text-adm-muted">No payments recorded yet.</li>';
}

function render() {
  renderOverview();
  renderStudents();
  renderBreakdown();
  renderPayments();
}

/* -------------------------------------------------------------------------- */
/* Feedback & sheets                                                           */
/* -------------------------------------------------------------------------- */
let toastTimer;
function toast(message) {
  const el = $('[data-toast]');
  $('[data-toast-text]').textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}

function showError(id, message) {
  const field = document.getElementById(id);
  const error = document.getElementById(`${id}-error`);
  if (message) {
    field.setAttribute('aria-invalid', 'true');
    error.textContent = message;
    error.hidden = false;
  } else {
    field.removeAttribute('aria-invalid');
    error.textContent = '';
    error.hidden = true;
  }
  return !message;
}

const sheet = (name) => $(`[data-sheet="${name}"]`);
function closeSheet(d) {
  if (!d.open) return;
  if (reduceMotion) { d.close(); return; }
  d.classList.add('is-closing');
  d.addEventListener('animationend', () => { d.classList.remove('is-closing'); d.close(); }, { once: true });
}

/* -------------------------------------------------------------------------- */
/* Actions                                                                     */
/* -------------------------------------------------------------------------- */
function addPayment(student, amount, mode) {
  student.paid += amount;
  state.payments.unshift({ id: uid(), studentId: student.id, name: student.name, amount, mode, date: new Date().toISOString() });
}

function remindStudent(student) {
  student.remindedAt = new Date().toISOString();
  save();
  render();
  if (student.demo) {
    toast(`Reminder sent to ${firstName(student.name)} (demo)`);
    return;
  }
  // Real student added by the admin: open WhatsApp with the message ready to send.
  let number = digits(student.phone);
  if (number.length === 10) number = `91${number}`;
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(fillMessage(state.message, student))}`, '_blank', 'noopener');
  toast(`Opening WhatsApp for ${firstName(student.name)}`);
}

function openCollect(student) {
  activeStudentId = student.id;
  const form = $('[data-collect-form]');
  form.reset();
  showError('c-amount', '');
  const owed = remaining(student);
  form.elements.amount.value = owed;
  form.elements.amount.max = owed;
  $('[data-collect-summary]').innerHTML = `
    <span class="adm-initials ${toneFor(student.name)}" aria-hidden="true">${esc(initials(student.name))}</span>
    <div class="min-w-0 flex-1"><p class="truncate font-semibold">${esc(student.name)}</p>
    <p class="text-[13px] text-adm-muted">${inr.format(owed)} due of ${inr.format(student.fee)}</p></div>${badge(student)}`;
  const quick = [...new Set([owed, 2000, 1000, 500].filter((v) => v > 0 && v <= owed))];
  $('[data-quick-amounts]').innerHTML = quick.map((v, i) => `<button type="button" class="adm-chip" data-amount="${v}">${i === 0 ? 'Full ' : ''}${inr.format(v)}</button>`).join('');
  updateCollectLabel();
  sheet('collect').showModal();
}

function updateCollectLabel() {
  const v = Number($('[data-collect-form]').elements.amount.value);
  $('[data-collect-submit]').textContent = v > 0 ? `Record ${inr.format(v)} payment` : 'Record payment';
}

function updateRemindPreview() {
  const first = state.students.find((s) => remaining(s) > 0);
  const tpl = $('[data-remind-form]').elements.message.value.trim() || DEFAULT_MESSAGE;
  $('[data-remind-preview]').textContent = first ? fillMessage(tpl, first) : '';
}

/* -------------------------------------------------------------------------- */
/* Init                                                                        */
/* -------------------------------------------------------------------------- */
function init() {
  const h = hourIST();
  $('[data-greeting]').textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('[data-today]').textContent = longDate.format(new Date());
  $('[data-course-options]').innerHTML = COURSES.map((c) => `<option>${esc(c)}</option>`).join('');
  $('[data-branch-options]').innerHTML = BRANCHES.map((b) => `<option>${esc(b)}</option>`).join('');

  // Sheets: close button, backdrop tap, Escape (animated)
  $$('dialog').forEach((d) => {
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => closeSheet(d)));
    d.addEventListener('click', (e) => { if (e.target === d) closeSheet(d); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(d); });
  });

  // Search & filter
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; renderStudents(); });
  $$('[data-filter]').forEach((btn) => btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderStudents();
  }));

  // Add student
  const addForm = $('[data-add-form]');
  $$('[data-open-add]').forEach((b) => b.addEventListener('click', () => {
    addForm.reset();
    ['a-name', 'a-phone', 'a-fee', 'a-paid'].forEach((id) => showError(id, ''));
    sheet('add').showModal();
  }));
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = addForm.elements;
    const name = f.name.value.trim();
    const phone = digits(f.phone.value).replace(/^91(?=\d{10}$)/, '');
    const fee = Number(f.fee.value);
    const paid = Number(f.paid.value || 0);
    const ok = [
      showError('a-name', name.length >= 2 ? '' : 'Enter the student’s full name.'),
      showError('a-phone', /^[6-9]\d{9}$/.test(phone) ? '' : 'Enter a 10-digit mobile number.'),
      showError('a-fee', fee > 0 ? '' : 'Enter the total fee.'),
      showError('a-paid', paid >= 0 && paid <= fee ? '' : 'Paid amount can’t be more than the total fee.'),
    ].every(Boolean);
    if (!ok) { addForm.querySelector('[aria-invalid="true"]')?.focus(); return; }

    const student = {
      id: uid(), name, phone: `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`, course: f.course.value, branch: f.branch.value,
      fee, paid: 0, joined: new Date().toISOString(), remindedAt: null, demo: false,
    };
    if (paid > 0) addPayment(student, paid, f.mode.value);
    state.students.unshift(student);
    save();
    render();
    closeSheet(sheet('add'));
    toast(`${firstName(name)} added`);
  });

  // Row / card actions (event delegation)
  const onAction = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.collect || btn.dataset.remind || btn.dataset.remove;
    const student = state.students.find((s) => s.id === id);
    if (!student) return;
    if (btn.dataset.collect) openCollect(student);
    else if (btn.dataset.remind) remindStudent(student);
    else if (btn.dataset.remove && window.confirm(`Remove ${student.name}? This can’t be undone.`)) {
      state.students = state.students.filter((s) => s.id !== id);
      save();
      render();
      toast(`${firstName(student.name)} removed`);
    }
  };
  $('[data-cards]').addEventListener('click', onAction);
  $('[data-rows]').addEventListener('click', onAction);

  // Collect fee
  const collectForm = $('[data-collect-form]');
  collectForm.elements.amount.addEventListener('input', updateCollectLabel);
  $('[data-quick-amounts]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-amount]');
    if (!chip) return;
    collectForm.elements.amount.value = chip.dataset.amount;
    showError('c-amount', '');
    updateCollectLabel();
  });
  collectForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const student = state.students.find((s) => s.id === activeStudentId);
    if (!student) return;
    const amount = Number(collectForm.elements.amount.value);
    const owed = remaining(student);
    if (!showError('c-amount', amount > 0 && amount <= owed ? '' : `Enter an amount between ₹1 and ${inr.format(owed)}.`)) {
      collectForm.elements.amount.focus();
      return;
    }
    addPayment(student, amount, collectForm.elements.mode.value);
    save();
    render();
    closeSheet(sheet('collect'));
    toast(`${inr.format(amount)} collected from ${firstName(student.name)}`);
  });

  // Send fee reminder to everyone with fees remaining
  const remindForm = $('[data-remind-form]');
  remindForm.elements.message.addEventListener('input', updateRemindPreview);
  $$('[data-open-remind]').forEach((b) => b.addEventListener('click', () => {
    const pending = state.students.filter((s) => remaining(s) > 0);
    if (!pending.length) return;
    $('[data-remind-summary]').innerHTML = `<strong>${plural(pending.length, 'student', 'students')}</strong> with <strong>${inr.format(sum(pending, remaining))}</strong> remaining will get this reminder.`;
    $('[data-remind-submit]').lastChild.textContent = `Send to ${plural(pending.length, 'student', 'students')}`;
    remindForm.elements.message.value = state.message;
    updateRemindPreview();
    sheet('remind').showModal();
  }));
  remindForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const pending = state.students.filter((s) => remaining(s) > 0);
    const now = new Date().toISOString();
    pending.forEach((s) => { s.remindedAt = now; });
    state.message = remindForm.elements.message.value.trim() || DEFAULT_MESSAGE;
    save();
    render();
    closeSheet(sheet('remind'));
    // Demo: a production build would hand these messages to an SMS / WhatsApp Business provider.
    toast(`Fee reminder sent to ${plural(pending.length, 'student', 'students')}`);
  });

  // Reset demo data
  $('[data-reset]').addEventListener('click', () => {
    if (!window.confirm('Reset the dashboard to the sample data?')) return;
    state = seed();
    save();
    render();
    toast('Demo data reset');
  });

  // Bottom tab bar: highlight the section in view
  const tabs = $$('[data-tab]');
  const setTab = (id) => tabs.forEach((t) => {
    const on = t.dataset.tab === id;
    t.classList.toggle('is-active', on);
    if (on) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setTab(en.target.id); });
  }, { rootMargin: '-40% 0px -55% 0px' });
  ['overview', 'students', 'payments'].forEach((id) => io.observe(document.getElementById(id)));

  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
