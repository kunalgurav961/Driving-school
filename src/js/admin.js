/**
 * Kailas Giri Driving School — admin dashboard (demo)
 *
 * Front-end only: students and payments are saved in this browser's localStorage, seeded with
 * sample data. A production version needs a backend, an admin login and an SMS / WhatsApp
 * provider for bulk reminders.
 */
const STORE_KEY = 'kg-admin-demo-v1';
const TZ = 'Asia/Kolkata';
const COURSES = ['Car (LMV)', 'Heavy vehicle (HMV)', 'Ladies batch'];
const BRANCHES = ['Shivane', 'Warje Malwadi', 'Kondhwe-Dhawade', 'Pashan', 'Bavdhan'];
const DEFAULT_MESSAGE = 'Hi {name}, this is a reminder from Kailas Giri Driving School. Your fees of {amount} are remaining. Please pay at the office or by UPI. Thank you!';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const longDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: TZ });
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (list, fn) => list.reduce((t, x) => t + fn(x), 0);
const remaining = (s) => Math.max(0, s.fee - s.paid);
const statusOf = (s) => (remaining(s) === 0 ? 'paid' : s.paid > 0 ? 'partial' : 'unpaid');
const STATUS_LABEL = { paid: 'Paid', partial: 'Part-paid', unpaid: 'Unpaid' };
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const digits = (s) => String(s).replace(/\D/g, '');
const firstName = (name) => name.trim().split(/\s+/)[0];
const fillMessage = (tpl, s) => tpl.replaceAll('{name}', firstName(s.name)).replaceAll('{amount}', inr.format(remaining(s)));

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
function renderStats() {
  const list = state.students;
  const billed = sum(list, (s) => s.fee);
  const collected = sum(list, (s) => Math.min(s.paid, s.fee));
  const pendingAmount = sum(list, remaining);
  const pendingList = list.filter((s) => remaining(s) > 0);
  const unpaid = pendingList.filter((s) => s.paid === 0).length;
  const partial = pendingList.length - unpaid;
  const fullyPaid = list.length - pendingList.length;
  const rate = billed ? Math.round((collected / billed) * 100) : 0;
  const recent = list.filter((s) => Date.now() - new Date(s.joined).getTime() <= 30 * 86_400_000).length;

  const set = (key, value) => { $(`[data-stat="${key}"]`).textContent = value; };
  const sub = (key, value) => { $(`[data-sub="${key}"]`).textContent = value; };
  set('students', list.length);
  sub('students', `${recent} joined in the last 30 days`);
  set('collected', inr.format(collected));
  sub('collected', `of ${inr.format(billed)} billed`);
  set('pending', inr.format(pendingAmount));
  sub('pending', `across ${pendingList.length} ${pendingList.length === 1 ? 'student' : 'students'}`);
  set('pendingStudents', pendingList.length);
  sub('pendingStudents', `${unpaid} unpaid · ${partial} part-paid`);
  set('paid', fullyPaid);
  sub('paid', `of ${list.length} students`);
  set('rate', `${rate}%`);
  $('[data-meter]').style.width = `${rate}%`;

  $$('[data-pending-count]').forEach((el) => { el.textContent = pendingList.length; });
  $('[data-open-remind-all]').disabled = pendingList.length === 0;
}

function renderRows() {
  const q = query.trim().toLowerCase();
  const qDigits = digits(q);
  const rows = state.students.filter((s) => {
    if (filter === 'pending' && remaining(s) === 0) return false;
    if (filter === 'paid' && remaining(s) > 0) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || (qDigits && digits(s.phone).includes(qDigits));
  });

  $('[data-rows]').innerHTML = rows.map((s) => {
    const status = statusOf(s);
    const owed = remaining(s);
    const reminded = s.remindedAt ? `<br><span class="text-[15px]">Reminded ${shortDate.format(new Date(s.remindedAt))}</span>` : '';
    const actions = owed > 0
      ? `<button type="button" class="u-link" data-collect="${s.id}" aria-label="Collect fee from ${esc(s.name)}">Collect</button>
         <button type="button" class="u-link" data-remind="${s.id}" aria-label="Send fee reminder to ${esc(s.name)}">Remind</button>`
      : '';
    return `<tr>
      <td><span class="font-bold">${esc(s.name)}</span><br><span>${esc(s.phone)}</span>${reminded}</td>
      <td>${esc(s.course)}</td>
      <td>${esc(s.branch)}</td>
      <td class="num">${inr.format(s.fee)}</td>
      <td class="num">${inr.format(Math.min(s.paid, s.fee))}</td>
      <td class="num${owed ? ' font-bold' : ''}">${inr.format(owed)}</td>
      <td><span class="status status-${status}">${STATUS_LABEL[status]}</span></td>
      <td class="actions">${actions}
         <button type="button" class="u-link" data-remove="${s.id}" aria-label="Remove ${esc(s.name)}">Remove</button></td>
    </tr>`;
  }).join('');

  $('[data-empty]').classList.toggle('hidden', rows.length > 0);
  $('[data-showing]').textContent = `${rows.length} of ${state.students.length}`;
}

function renderPayments() {
  const list = state.payments.slice(0, 6);
  $('[data-payments]').innerHTML = list.length
    ? list.map((p) => `<li class="grid grid-cols-2 gap-[23px] border-b border-ink py-[12px] sm:grid-cols-4">
        <span class="font-bold tabular-nums">${inr.format(p.amount)}</span>
        <span>${esc(p.name)}</span>
        <span>${esc(p.mode)}</span>
        <span class="sm:text-right">${shortDate.format(new Date(p.date))}</span>
      </li>`).join('')
    : '<li class="py-[12px]">No payments recorded yet.</li>';
}

function render() {
  renderStats();
  renderRows();
  renderPayments();
}

/* -------------------------------------------------------------------------- */
/* Feedback                                                                    */
/* -------------------------------------------------------------------------- */
let toastTimer;
function toast(message) {
  const el = $('[data-toast]');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}

function showError(id, message) {
  const field = document.getElementById(id);
  const error = document.getElementById(`${id}-error`);
  if (message) {
    field.setAttribute('aria-invalid', 'true');
    error.textContent = `Error: ${message}`;
    error.hidden = false;
  } else {
    field.removeAttribute('aria-invalid');
    error.textContent = '';
    error.hidden = true;
  }
  return !message;
}

const dialog = (name) => $(`[data-dialog="${name}"]`);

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
    toast(`Reminder sent to ${student.name} (demo)`);
    return;
  }
  // Real student added by the admin: open WhatsApp with the message ready to send.
  let number = digits(student.phone);
  if (number.length === 10) number = `91${number}`;
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(fillMessage(state.message, student))}`, '_blank', 'noopener');
  toast(`Opening WhatsApp for ${student.name}`);
}

function init() {
  $('[data-today]').textContent = longDate.format(new Date());
  $('[data-course-options]').innerHTML = COURSES.map((c) => `<option>${esc(c)}</option>`).join('');
  $('[data-branch-options]').innerHTML = BRANCHES.map((b) => `<option>${esc(b)}</option>`).join('');

  // Close buttons + click on backdrop
  $$('dialog').forEach((d) => {
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  });

  // Search & filter
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; renderRows(); });
  $$('[data-filter]').forEach((btn) => btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderRows();
  }));

  // Add student
  const addForm = $('[data-add-form]');
  $('[data-open-add]').addEventListener('click', () => {
    addForm.reset();
    ['a-name', 'a-phone', 'a-fee', 'a-paid'].forEach((id) => showError(id, ''));
    dialog('add').showModal();
  });
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = addForm.elements;
    const name = f.name.value.trim();
    const phone = digits(f.phone.value).replace(/^91(?=\d{10}$)/, '');
    const fee = Number(f.fee.value);
    const paid = Number(f.paid.value || 0);
    const ok = [
      showError('a-name', name.length >= 2 ? '' : 'Please enter the student’s name.'),
      showError('a-phone', /^[6-9]\d{9}$/.test(phone) ? '' : 'Please enter a 10-digit mobile number.'),
      showError('a-fee', fee > 0 ? '' : 'Please enter the total fee.'),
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
    dialog('add').close();
    toast(`${name} added`);
  });

  // Row actions (event delegation)
  const collectForm = $('[data-collect-form]');
  $('[data-rows]').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.collect || btn.dataset.remind || btn.dataset.remove;
    const student = state.students.find((s) => s.id === id);
    if (!student) return;

    if (btn.dataset.collect) {
      activeStudentId = id;
      collectForm.reset();
      showError('c-amount', '');
      collectForm.elements.amount.value = remaining(student);
      collectForm.elements.amount.max = remaining(student);
      $('[data-collect-summary]').textContent = `${student.name} · ${inr.format(remaining(student))} remaining of ${inr.format(student.fee)}`;
      dialog('collect').showModal();
    } else if (btn.dataset.remind) {
      remindStudent(student);
    } else if (btn.dataset.remove && window.confirm(`Remove ${student.name}? This can’t be undone.`)) {
      state.students = state.students.filter((s) => s.id !== id);
      save();
      render();
      toast(`${student.name} removed`);
    }
  });

  // Collect fee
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
    dialog('collect').close();
    toast(`${inr.format(amount)} collected from ${student.name}`);
  });

  // Send fee reminder to everyone with fees remaining
  const remindForm = $('[data-remind-form]');
  $('[data-open-remind-all]').addEventListener('click', () => {
    const pending = state.students.filter((s) => remaining(s) > 0);
    $('[data-remind-summary]').textContent = `${pending.length} ${pending.length === 1 ? 'student has' : 'students have'} fees remaining (${inr.format(sum(pending, remaining))} in total).`;
    $('[data-remind-submit]').textContent = `Send to ${pending.length} ${pending.length === 1 ? 'student' : 'students'}`;
    remindForm.elements.message.value = state.message;
    dialog('remind').showModal();
  });
  remindForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = remindForm.elements.message.value.trim() || DEFAULT_MESSAGE;
    const pending = state.students.filter((s) => remaining(s) > 0);
    const now = new Date().toISOString();
    pending.forEach((s) => { s.remindedAt = now; });
    state.message = message;
    save();
    render();
    dialog('remind').close();
    // Demo: a production build would hand these messages to an SMS / WhatsApp Business provider.
    toast(`Fee reminder sent to ${pending.length} ${pending.length === 1 ? 'student' : 'students'}`);
  });

  // Reset demo data
  $('[data-reset]').addEventListener('click', () => {
    if (!window.confirm('Reset the dashboard to the sample data?')) return;
    state = seed();
    save();
    render();
    toast('Demo data reset');
  });

  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
