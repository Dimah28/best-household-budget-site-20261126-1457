/* Hearth Budget — data.js.
   Owns the household's money: the sample ledger, category budgets and
   savings goals, plus load/save to localStorage so edits survive reload. */

const STORE_KEY = 'hearth-budget-v1';

/* Category palette — one colour per spending category, used by the
   donut chart, the budget bars and the transaction list alike. */
const CATEGORIES = {
  'Housing':        { color: '#1f5c46', kind: 'expense' },
  'Groceries':      { color: '#e8a33d', kind: 'expense' },
  'Utilities':      { color: '#2f6f8f', kind: 'expense' },
  'Transport':      { color: '#7a5ea8', kind: 'expense' },
  'Dining Out':     { color: '#c96a4a', kind: 'expense' },
  'Entertainment':  { color: '#4a9e8f', kind: 'expense' },
  'Health':         { color: '#b4442c', kind: 'expense' },
  'Kids & School':  { color: '#8a6d3b', kind: 'expense' },
  'Subscriptions':  { color: '#5b7d9a', kind: 'expense' },
  'Shopping':       { color: '#a8547c', kind: 'expense' },
  'Other':          { color: '#8a8a7a', kind: 'expense' },
  'Salary':         { color: '#1f5c46', kind: 'income' },
  'Freelance':      { color: '#2f6f8f', kind: 'income' },
  'Other Income':   { color: '#4a9e8f', kind: 'income' },
};

const EXPENSE_CATS = Object.keys(CATEGORIES).filter(c => CATEGORIES[c].kind === 'expense');
const INCOME_CATS = Object.keys(CATEGORIES).filter(c => CATEGORIES[c].kind === 'income');

/* A realistic month for the Alvarez household (two adults, two kids),
   plus September and October so the Reports page has a real trend. */
function sampleTransactions() {
  let id = 1;
  const t = (date, payee, category, amount, note) =>
    ({ id: id++, date, payee, category, amount, note: note || '' });
  return [
    /* --- November 2026 --- */
    t('2026-11-01', 'Payroll — Northwind Logistics', 'Salary', 4200, 'Monthly salary, after tax'),
    t('2026-11-01', 'Maple Court Apartments', 'Housing', -1400, 'November rent'),
    t('2026-11-01', 'City Transit', 'Transport', -60, 'Monthly bus pass'),
    t('2026-11-02', 'GreenMart Supermarket', 'Groceries', -132.40, 'Weekly shop'),
    t('2026-11-03', 'BrightNet Internet', 'Utilities', -68, 'Internet + phone bundle'),
    t('2026-11-04', 'Shell Station', 'Transport', -45.20, 'Fuel'),
    t('2026-11-05', 'City Power & Light', 'Utilities', -96.10, 'Electricity bill'),
    t('2026-11-07', 'GreenMart Supermarket', 'Groceries', -96.75, 'Weekly shop'),
    t('2026-11-08', 'City Water Works', 'Utilities', -42.30, 'Water bill'),
    t('2026-11-09', 'Corner Bistro', 'Dining Out', -34.50, 'Lunch with Maya'),
    t('2026-11-11', 'Shell Station', 'Transport', -38.60, 'Fuel'),
    t('2026-11-12', 'GreenMart Supermarket', 'Groceries', -118.20, 'Weekly shop'),
    t('2026-11-13', 'Riverside Cinema', 'Entertainment', -32, 'Movie night, 4 tickets'),
    t('2026-11-14', 'Design work — Patel Studio', 'Freelance', 450, 'Logo refresh, invoice 114'),
    t('2026-11-14', 'Noodle House', 'Dining Out', -28.40, 'Takeaway dinner'),
    t('2026-11-15', 'Parkside Parking', 'Transport', -18, 'Downtown parking'),
    t('2026-11-16', 'Sunrise Pharmacy', 'Health', -36.25, 'Prescriptions'),
    t('2026-11-17', 'School Supply Store', 'Kids & School', -64.90, 'Notebooks and art supplies'),
    t('2026-11-18', 'GreenMart Supermarket', 'Groceries', -87.55, 'Weekly shop'),
    t('2026-11-19', 'Shell Station', 'Transport', -41.10, 'Fuel'),
    t('2026-11-20', 'Tax refund', 'Other Income', 200, 'State tax refund'),
    t('2026-11-20', 'StreamFlix', 'Subscriptions', -15.99, 'Monthly plan'),
    t('2026-11-20', 'Bright Smile Dental', 'Health', -60, 'Check-up copay'),
    t('2026-11-21', 'Taco Fiesta', 'Dining Out', -52.30, 'Family dinner out'),
    t('2026-11-22', 'SoundWave Music', 'Subscriptions', -10.99, 'Family plan'),
    t('2026-11-23', 'CloudDrive', 'Subscriptions', -2.99, '100 GB storage'),
    t('2026-11-24', 'GreenMart Supermarket', 'Groceries', -86.10, 'Weekly shop + Thanksgiving extras'),
    t('2026-11-24', 'FitLife Gym', 'Subscriptions', -35, 'Monthly membership'),
    t('2026-11-25', 'City Rideshare', 'Transport', -28.40, 'Airport ride'),
    t('2026-11-25', 'Kids Shoes Outlet', 'Kids & School', -58, 'Winter boots for Leo'),
    t('2026-11-26', 'BookNook', 'Entertainment', -15, 'Board game for family night'),
    t('2026-11-26', 'Old Navy', 'Shopping', -74.20, 'Winter jackets'),
    t('2026-11-26', 'HomeGoods', 'Shopping', -42.50, 'Kitchen towels and bulbs'),
    t('2026-11-27', 'Field Trip — Science Museum', 'Kids & School', -35, 'School field trip fee'),
    t('2026-11-27', 'VitaPlus', 'Health', -23.75, 'Vitamins'),
    t('2026-11-27', 'Pizza Palace', 'Dining Out', -26.80, 'Friday pizza night'),
    t('2026-11-28', 'Concert — Riverlight Hall', 'Entertainment', -48, 'Two tickets'),
    t('2026-11-28', 'Burger Joint', 'Dining Out', -29.15, 'Lunch after soccer'),
    t('2026-11-28', 'School Lunch Account', 'Kids & School', -22.50, 'Lunch top-up'),
    t('2026-11-28', 'QuickStop Car Wash', 'Transport', -9.50, 'Car wash'),
    t('2026-11-27', 'Birthday gift — Aunt Rosa', 'Other', -30, 'Gift card'),
    /* --- October 2026 (for the trend) --- */
    t('2026-10-01', 'Payroll — Northwind Logistics', 'Salary', 4200, 'Monthly salary, after tax'),
    t('2026-10-01', 'Maple Court Apartments', 'Housing', -1400, 'October rent'),
    t('2026-10-03', 'GreenMart Supermarket', 'Groceries', -124.60, 'Weekly shop'),
    t('2026-10-06', 'City Power & Light', 'Utilities', -88.40, 'Electricity bill'),
    t('2026-10-10', 'GreenMart Supermarket', 'Groceries', -109.30, 'Weekly shop'),
    t('2026-10-12', 'Design work — Patel Studio', 'Freelance', 320, 'Brochure layout'),
    t('2026-10-15', 'Shell Station', 'Transport', -52.10, 'Fuel'),
    t('2026-10-17', 'GreenMart Supermarket', 'Groceries', -101.80, 'Weekly shop'),
    t('2026-10-19', 'Corner Bistro', 'Dining Out', -41.20, 'Lunch'),
    t('2026-10-21', 'Kids & School', 'Kids & School', -112.40, 'School fees and supplies'),
    t('2026-10-24', 'GreenMart Supermarket', 'Groceries', -98.50, 'Weekly shop'),
    t('2026-10-25', 'StreamFlix', 'Subscriptions', -15.99, 'Monthly plan'),
    t('2026-10-26', 'FitLife Gym', 'Subscriptions', -35, 'Monthly membership'),
    t('2026-10-28', 'Sunrise Pharmacy', 'Health', -28.90, 'Prescriptions'),
    t('2026-10-30', 'Taco Fiesta', 'Dining Out', -47.60, 'Family dinner out'),
    t('2026-10-31', 'HomeGoods', 'Shopping', -88.75, 'Halloween and home bits'),
    /* --- September 2026 (for the trend) --- */
    t('2026-09-01', 'Payroll — Northwind Logistics', 'Salary', 4200, 'Monthly salary, after tax'),
    t('2026-09-01', 'Maple Court Apartments', 'Housing', -1400, 'September rent'),
    t('2026-09-05', 'GreenMart Supermarket', 'Groceries', -118.20, 'Weekly shop'),
    t('2026-09-09', 'City Power & Light', 'Utilities', -92.15, 'Electricity bill'),
    t('2026-09-12', 'GreenMart Supermarket', 'Groceries', -104.45, 'Weekly shop'),
    t('2026-09-14', 'Design work — Patel Studio', 'Freelance', 280, 'Flyer design'),
    t('2026-09-19', 'GreenMart Supermarket', 'Groceries', -96.10, 'Weekly shop'),
    t('2026-09-22', 'Shell Station', 'Transport', -47.80, 'Fuel'),
    t('2026-09-26', 'GreenMart Supermarket', 'Groceries', -110.25, 'Weekly shop'),
    t('2026-09-27', 'Corner Bistro', 'Dining Out', -38.90, 'Lunch'),
    t('2026-09-29', 'Kids & School', 'Kids & School', -96.30, 'School supplies'),
    t('2026-09-30', 'StreamFlix', 'Subscriptions', -15.99, 'Monthly plan'),
  ];
}

function sampleBudgets() {
  return {
    'Housing': 1400, 'Groceries': 550, 'Utilities': 220, 'Transport': 260,
    'Dining Out': 220, 'Entertainment': 120, 'Health': 150, 'Kids & School': 200,
    'Subscriptions': 70, 'Shopping': 150, 'Other': 60,
  };
}

function sampleGoals() {
  return [
    { id: 1, name: 'Emergency fund', target: 6000, saved: 3850, note: 'Six months of essentials, kept in a high-yield savings account.' },
    { id: 2, name: 'Family vacation — Lake Tahoe', target: 2400, saved: 1150, note: 'Cabin, gas and meals for a week in July.' },
    { id: 3, name: 'New car down payment', target: 8000, saved: 2300, note: 'Trading in the old sedan next spring.' },
  ];
}

/* The household's recurring bills for November. A paid bill is the same
   money as its transaction in the ledger (paidTxId links the two), so
   paying or unpaying a bill moves the dashboard, budgets and reports with
   it — nothing is counted twice. Two bills are still due at the end of
   the month: car insurance (29th) and the credit-card minimum (30th). */
function sampleBills() {
  return [
    { id: 1, name: 'Rent — Maple Court Apartments', category: 'Housing', amount: 1400, due: '2026-11-01', paidTxId: 2 },
    { id: 2, name: 'City Transit bus pass', category: 'Transport', amount: 60, due: '2026-11-01', paidTxId: 3 },
    { id: 3, name: 'BrightNet internet + phone', category: 'Utilities', amount: 68, due: '2026-11-03', paidTxId: 5 },
    { id: 4, name: 'City Power & Light electricity', category: 'Utilities', amount: 96.10, due: '2026-11-05', paidTxId: 7 },
    { id: 5, name: 'City Water Works water', category: 'Utilities', amount: 42.30, due: '2026-11-08', paidTxId: 8 },
    { id: 6, name: 'StreamFlix', category: 'Subscriptions', amount: 15.99, due: '2026-11-20', paidTxId: 21 },
    { id: 7, name: 'SoundWave Music', category: 'Subscriptions', amount: 10.99, due: '2026-11-22', paidTxId: 24 },
    { id: 8, name: 'CloudDrive storage', category: 'Subscriptions', amount: 2.99, due: '2026-11-23', paidTxId: 25 },
    { id: 9, name: 'FitLife Gym', category: 'Subscriptions', amount: 35, due: '2026-11-24', paidTxId: 27 },
    { id: 10, name: 'SafeDrive car insurance', category: 'Transport', amount: 86, due: '2026-11-29', paidTxId: null },
    { id: 11, name: 'Northwind Bank credit card (minimum)', category: 'Other', amount: 120, due: '2026-11-30', paidTxId: null },
  ];
}

function freshState() {
  return {
    month: '2026-11',
    transactions: sampleTransactions(),
    budgets: sampleBudgets(),
    goals: sampleGoals(),
    bills: sampleBills(),
    nextId: 200,
    nextGoalId: 10,
    nextBillId: 20,
  };
}

/* Load saved state, or fall back to the sample household. States saved
   before bills existed get the sample bills added, so an upgrade never
   loses the household's data. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.budgets && Array.isArray(parsed.goals)) {
        if (!Array.isArray(parsed.bills)) parsed.bills = sampleBills();
        if (!parsed.nextBillId) parsed.nextBillId = 20;
        return parsed;
      }
    }
  } catch (e) { /* corrupted storage: start fresh below */ }
  return freshState();
}

function saveState(state) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

function resetState() {
  localStorage.removeItem(STORE_KEY);
  return freshState();
}

/* --- Money and date helpers --- */
function money(n) {
  const sign = n < 0 ? '−' : '';
  return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function money0(n) {
  const sign = n < 0 ? '−' : '';
  return sign + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
}
function pct(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}
function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
function shortDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function monthOf(iso) { return iso.slice(0, 7); }

/* --- Aggregates over a month --- */
function monthTransactions(state, ym) {
  return state.transactions.filter(t => monthOf(t.date) === ym);
}
function monthTotals(state, ym) {
  const list = monthTransactions(state, ym);
  let income = 0, spent = 0;
  for (const t of list) {
    if (t.amount > 0) income += t.amount; else spent += -t.amount;
  }
  return { income, spent, left: income - spent, count: list.length };
}
function spendByCategory(state, ym) {
  const out = {};
  for (const t of monthTransactions(state, ym)) {
    if (t.amount < 0) out[t.category] = (out[t.category] || 0) + -t.amount;
  }
  return out;
}
function availableMonths(state) {
  const months = [...new Set(state.transactions.map(t => monthOf(t.date)))];
  return months.sort().reverse();
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
