/* Hearth Budget — main.js.
   The router and the wiring: hash routes (#/dashboard etc.), the month
   picker, and every form and button that changes the numbers. */

let state = loadState();
let txFilter = { category: 'all', search: '' };

const view = document.getElementById('view');
const monthSelect = document.getElementById('monthSelect');

function fillMonthSelect() {
  const months = availableMonths(state);
  monthSelect.innerHTML = months.map(ym =>
    `<option value="${ym}" ${ym === state.month ? 'selected' : ''}>${monthLabel(ym)}</option>`).join('');
}

function route() {
  const hash = (location.hash || '#/dashboard').replace(/^#\//, '');
  const page = ['dashboard', 'transactions', 'budgets', 'bills', 'goals', 'reports'].includes(hash) ? hash : 'dashboard';
  document.querySelectorAll('[data-nav]').forEach(a =>
    a.classList.toggle('active', a.getAttribute('data-nav') === page));
  if (page === 'dashboard') view.innerHTML = renderDashboard(state);
  else if (page === 'transactions') view.innerHTML = renderTransactions(state, txFilter);
  else if (page === 'budgets') view.innerHTML = renderBudgets(state);
  else if (page === 'bills') view.innerHTML = renderBills(state);
  else if (page === 'goals') view.innerHTML = renderGoals(state);
  else view.innerHTML = renderReports(state);
  window.scrollTo(0, 0);
}

function rerender() { saveState(state); fillMonthSelect(); route(); }

monthSelect.addEventListener('change', () => {
  state.month = monthSelect.value;
  state._editing = null;
  rerender();
});

document.getElementById('resetData').addEventListener('click', () => {
  if (confirm('Reset Hearth Budget back to the sample Alvarez household data? Your changes will be lost.')) {
    state = resetState();
    txFilter = { category: 'all', search: '' };
    rerender();
  }
});

/* All clicks and submits inside the page bubble up here, so forms
   rendered by the views work without re-binding after every render. */
view.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const data = new FormData(form);

  if (form.id === 'txForm') {
    const amount = parseFloat(data.get('amount'));
    if (!isFinite(amount) || amount === 0) { alert('Enter an amount — negative for spending, positive for income.'); return; }
    const date = String(data.get('date') || state.month + '-01');
    if (state._editing) {
      const tx = state.transactions.find(t => t.id === state._editing);
      if (tx) {
        tx.payee = String(data.get('payee')).trim() || tx.payee;
        tx.amount = amount;
        tx.category = String(data.get('category'));
        tx.date = date;
        tx.note = String(data.get('note') || '').trim();
      }
      state._editing = null;
    } else {
      state.transactions.push({
        id: state.nextId++, date,
        payee: String(data.get('payee')).trim(),
        category: String(data.get('category')),
        amount, note: String(data.get('note') || '').trim(),
      });
      state.month = monthOf(date);
    }
    rerender();
    return;
  }

  if (form.classList.contains('budget-form')) {
    const budget = parseFloat(data.get('budget'));
    if (isFinite(budget) && budget >= 0) {
      state.budgets[form.getAttribute('data-cat')] = budget;
      rerender();
    }
    return;
  }

  if (form.classList.contains('goal-form')) {
    const amount = parseFloat(data.get('amount'));
    const goal = state.goals.find(g => g.id === Number(form.getAttribute('data-goal')));
    if (goal && isFinite(amount) && amount > 0) {
      goal.saved = Math.round((goal.saved + amount) * 100) / 100;
      rerender();
    }
    return;
  }

  if (form.id === 'goalForm') {
    const target = parseFloat(data.get('target'));
    const name = String(data.get('name')).trim();
    if (name && isFinite(target) && target > 0) {
      state.goals.push({ id: state.nextGoalId++, name, target, saved: 0, note: String(data.get('note') || '').trim() || 'A new thing to save for.' });
      rerender();
    }
    return;
  }

  if (form.id === 'billForm') {
    const amount = parseFloat(data.get('amount'));
    const name = String(data.get('name')).trim();
    const due = String(data.get('due') || state.month + '-15');
    if (name && isFinite(amount) && amount > 0) {
      state.bills.push({
        id: state.nextBillId++, name, amount,
        category: String(data.get('category')),
        due, paidTxId: null,
      });
      state.month = monthOf(due);
      rerender();
    }
  }
});

view.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del-tx]');
  if (del) {
    const id = Number(del.getAttribute('data-del-tx'));
    const tx = state.transactions.find(t => t.id === id);
    if (tx && confirm(`Delete "${tx.payee}" (${money(tx.amount)})?`)) {
      state.transactions = state.transactions.filter(t => t.id !== id);
      if (state._editing === id) state._editing = null;
      rerender();
    }
    return;
  }
  const edit = e.target.closest('[data-edit-tx]');
  if (edit) {
    state._editing = Number(edit.getAttribute('data-edit-tx'));
    route();
    const input = document.getElementById('txPayee');
    if (input) input.focus();
    return;
  }
  if (e.target.id === 'cancelEdit') {
    state._editing = null;
    route();
    return;
  }
  const pay = e.target.closest('[data-pay-bill]');
  if (pay) {
    const bill = state.bills.find(b => b.id === Number(pay.getAttribute('data-pay-bill')));
    if (bill && !bill.paidTxId) {
      const txId = state.nextId++;
      state.transactions.push({
        id: txId, date: bill.due, payee: bill.name,
        category: bill.category, amount: -bill.amount, note: 'Bill payment',
      });
      bill.paidTxId = txId;
      state.month = monthOf(bill.due);
      rerender();
    }
    return;
  }
  const unpay = e.target.closest('[data-unpay-bill]');
  if (unpay) {
    const bill = state.bills.find(b => b.id === Number(unpay.getAttribute('data-unpay-bill')));
    if (bill && bill.paidTxId) {
      state.transactions = state.transactions.filter(t => t.id !== bill.paidTxId);
      bill.paidTxId = null;
      rerender();
    }
  }
});

view.addEventListener('input', (e) => {
  if (e.target.id === 'filterCat') { txFilter.category = e.target.value; route(); }
  if (e.target.id === 'filterSearch') {
    txFilter.search = e.target.value;
    const pos = e.target.selectionStart;
    route();
    const back = document.getElementById('filterSearch');
    if (back) { back.focus(); back.setSelectionRange(pos, pos); }
  }
});

window.addEventListener('hashchange', () => { state._editing = null; route(); });

fillMonthSelect();
route();
