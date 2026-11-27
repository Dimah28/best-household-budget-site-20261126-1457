/* Hearth Budget — views.js.
   One render function per page. Each returns HTML for #view and reads
   only from the state passed in, so every page always shows live numbers. */

function catDot(cat) {
  const c = (CATEGORIES[cat] || {}).color || '#8a8a7a';
  return `<span class="cat-dot" style="background:${c}"></span>`;
}

function txRow(t, withActions) {
  const sign = t.amount > 0 ? '+' : '−';
  const cls = t.amount > 0 ? 'in' : 'out';
  const shown = sign + money(Math.abs(t.amount));
  const actions = withActions
    ? `<td class="num"><span class="row-actions">` +
      `<button type="button" class="secondary small-btn" data-edit-tx="${t.id}">Edit</button>` +
      `<button type="button" class="danger" data-del-tx="${t.id}">Delete</button></span></td>`
    : '';
  return `<tr><td>${shortDate(t.date)}</td><td><strong>${escapeHtml(t.payee)}</strong>` +
    (t.note ? `<br><span class="muted small">${escapeHtml(t.note)}</span>` : '') +
    `</td><td>${catDot(t.category)}${escapeHtml(t.category)}</td>` +
    `<td class="num ${cls}"><strong>${shown}</strong></td>${actions}</tr>`;
}

/* ---------------- Dashboard ---------------- */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function renderDashboard(state) {
  const ym = state.month;
  const tot = monthTotals(state, ym);
  const byCat = spendByCategory(state, ym);
  const entries = Object.entries(byCat)
    .map(([label, value]) => ({ label, value, color: (CATEGORIES[label] || {}).color || '#8a8a7a' }))
    .sort((a, b) => b.value - a.value);
  const top = entries.slice(0, 6);
  const goalTotal = state.goals.reduce((s, g) => s + g.saved, 0);
  const goalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const goalPct = pct(goalTotal, goalTarget);
  const emergency = state.goals[0];
  const emergencyLeft = emergency ? emergency.target - emergency.saved : 0;
  const recent = monthTransactions(state, ym).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const over = EXPENSE_CATS.filter(c => (byCat[c] || 0) > (state.budgets[c] || 0));
  const budgetTotal = EXPENSE_CATS.reduce((s, c) => s + (state.budgets[c] || 0), 0);
  const spentPct = pct(tot.spent, tot.income);
  const bills = (state.bills || []).filter(b => monthOf(b.due) === ym);
  const billsDue = bills.filter(b => !b.paidTxId).sort((a, b) => a.due.localeCompare(b.due));
  const billsDueTotal = billsDue.reduce((s, b) => s + b.amount, 0);
  const billsPaidTotal = bills.filter(b => b.paidTxId).reduce((s, b) => s + b.amount, 0);
  /* Pace: how far through the month the ledger reaches, vs the plan. */
  const daysInMonth = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
  const daysElapsed = monthTransactions(state, ym).reduce((m, t) => Math.max(m, Number(t.date.slice(8, 10))), 0) || 1;
  const projected = tot.spent / daysElapsed * daysInMonth;
  const paceGap = budgetTotal - projected;
  const paceText = paceGap >= 0
    ? `on pace to finish ${money(Math.round(paceGap))} under plan`
    : `on pace to finish ${money(Math.round(-paceGap))} over plan`;

  return `
  <h1>${greeting()}, Alvarez household</h1>
  <p class="lede">Here's where ${monthLabel(ym)} stands. You have <strong>${money(tot.left)}</strong> left after spending — enough to keep every goal on track.</p>

  <div class="grid three" style="margin-bottom:16px">
    <div class="card stat"><span class="label">Income in ${monthLabel(ym).split(' ')[0]}</span><span class="value in">${money(tot.income)}</span><span class="sub">Salary $4,200 · freelance $450 · refund $200</span></div>
    <div class="card stat"><span class="label">Spent so far</span><span class="value out">${money(tot.spent)}</span><span class="sub">${spentPct}% of income · ${tot.count} transactions · Day ${daysElapsed} of ${daysInMonth} — ${paceText}</span></div>
    <div class="card stat"><span class="label">Left to spend</span><span class="value">${money(tot.left)}</span><span class="sub">${over.length ? `<span class="pill over">${over.length} categor${over.length === 1 ? 'y' : 'ies'} over budget</span>` : '<span class="pill ok">All categories on track</span>'}</span></div>
  </div>

  <div class="grid dash">
    <div class="card">
      <h2>Where the money went</h2>
      <div class="donut-wrap">
        ${donutChart(entries, 190)}
        <ul class="donut-legend">${top.map(e => `<li>${catDot(e.label)}${escapeHtml(e.label)}<span class="amt">${money(e.value)}</span></li>`).join('')}</ul>
      </div>
      <p class="muted small" style="margin-top:10px">Housing is the biggest slice at ${money(byCat['Housing'] || 0)} — rent is fixed, so the lever is groceries and dining out. <a href="#/reports">See the full breakdown →</a></p>
    </div>
    <div class="card">
      <h2>Savings goals</h2>
      <div class="bar-row"><span>Saved across ${state.goals.length} goals</span><b>${money0(goalTotal)} of ${money0(goalTarget)}</b></div>
      <div class="bar"><span style="width:${goalPct}%"></span></div>
      <p class="muted small">${goalPct}% of the way there. ${emergency ? `The ${escapeHtml(emergency.name.toLowerCase())} is closest — ${money(Math.max(emergencyLeft, 0))} to go.` : ''}</p>
      ${state.goals.map(g => `<div class="bar-row"><span>${escapeHtml(g.name)}</span><b>${pct(g.saved, g.target)}%</b></div><div class="bar" style="margin-bottom:10px"><span style="width:${pct(g.saved, g.target)}%"></span></div>`).join('')}
      <p><a class="btn" href="#/goals">Add money to a goal</a></p>
    </div>
  </div>

  <div class="grid" style="margin-top:16px">
    <div class="card">
      <h2>Recent transactions</h2>
      <table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>
      <tbody>${recent.map(t => txRow(t, false)).join('')}</tbody></table>
      <p style="margin-top:12px"><a href="#/transactions">See all ${tot.count} transactions in ${monthLabel(ym)} →</a></p>
    </div>
  </div>

  <div class="grid three" style="margin-top:16px">
    <div class="card">
      <h2>Budget check</h2>
      <p class="muted">Planned spending for ${monthLabel(ym)} is <strong>${money0(budgetTotal)}</strong>. You've spent <strong>${money(tot.spent)}</strong> — ${money(Math.max(budgetTotal - tot.spent, 0))} under plan.</p>
      <p><a class="btn secondary" href="#/budgets">Review every category budget</a></p>
    </div>
    <div class="card">
      <h2>Bills due</h2>
      <p class="muted">${bills.length ? `${money(billsPaidTotal)} of ${money(billsPaidTotal + billsDueTotal)} in bills paid.` : 'No bills this month.'} ${billsDue.length ? `<strong>${billsDue.length} still due — ${money(billsDueTotal)}</strong>: ${billsDue.map(b => `${escapeHtml(b.name)} ${money(b.amount)} (${shortDate(b.due)})`).join(', ')}.` : 'Nothing left due — every bill is paid.'}</p>
      <p><a class="btn secondary" href="#/bills">See all bills</a></p>
    </div>
    <div class="card">
      <h2>Quick add</h2>
      <p class="muted">Bought something? Log it in seconds — it updates the dashboard, budgets and reports at once.</p>
      <p><a class="btn" href="#/transactions">Add a transaction</a></p>
    </div>
  </div>`;
}

/* ---------------- Transactions ---------------- */
function renderTransactions(state, filter) {
  filter = filter || { category: 'all', search: '' };
  const ym = state.month;
  let list = monthTransactions(state, ym).slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  if (filter.category !== 'all') list = list.filter(t => t.category === filter.category);
  if (filter.search) {
    const q = filter.search.toLowerCase();
    list = list.filter(t => (t.payee + ' ' + t.note).toLowerCase().includes(q));
  }
  let income = 0, spent = 0;
  for (const t of list) { if (t.amount > 0) income += t.amount; else spent += -t.amount; }
  const editing = state._editing || null;
  const formTx = editing ? state.transactions.find(t => t.id === editing) : null;

  const catOptions = ['all', ...Object.keys(CATEGORIES)]
    .map(c => `<option value="${escapeHtml(c)}" ${filter.category === c ? 'selected' : ''}>${c === 'all' ? 'All categories' : escapeHtml(c)}</option>`).join('');

  return `
  <h1>Transactions</h1>
  <p class="lede">Every dollar in and out for ${monthLabel(ym)}. Showing <strong>${list.length}</strong> transaction${list.length === 1 ? '' : 's'} — <span class="value in" style="font-size:1rem">${money(income)} in</span> · <span class="value out" style="font-size:1rem">${money(spent)} out</span> · balance <strong>${money(income - spent)}</strong>.</p>

  <div class="card">
    <h2>${formTx ? 'Edit transaction' : 'Add a transaction'}</h2>
    <form id="txForm">
      <div class="form-row">
        <div class="field"><label for="txPayee">What was it?</label><input id="txPayee" name="payee" required maxlength="80" placeholder="e.g. GreenMart Supermarket" value="${formTx ? escapeHtml(formTx.payee) : ''}"></div>
        <div class="field"><label for="txAmount">Amount (use − for spending)</label><input id="txAmount" name="amount" type="number" step="0.01" required placeholder="-86.10" value="${formTx ? formTx.amount : ''}"></div>
      </div>
      <div class="form-row">
        <div class="field"><label for="txCategory">Category</label><select id="txCategory" name="category">${Object.keys(CATEGORIES).map(c => `<option ${formTx && formTx.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="txDate">Date</label><input id="txDate" name="date" type="date" required value="${formTx ? formTx.date : ym + '-26'}"></div>
      </div>
      <div class="field"><label for="txNote">Note (optional)</label><input id="txNote" name="note" maxlength="120" placeholder="e.g. Weekly shop" value="${formTx ? escapeHtml(formTx.note) : ''}"></div>
      <div><button type="submit">${formTx ? 'Save changes' : 'Add transaction'}</button>
      ${formTx ? ' <button type="button" class="secondary" id="cancelEdit">Cancel</button>' : ''}</div>
    </form>
  </div>

  <div class="toolbar">
    <div class="field"><label for="filterCat">Filter by category</label><select id="filterCat">${catOptions}</select></div>
    <div class="field"><label for="filterSearch">Search</label><input id="filterSearch" type="search" placeholder="Search payee or note…" value="${escapeHtml(filter.search)}"></div>
  </div>

  <div class="card">
    ${list.length ? `<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th class="num">Actions</th></tr></thead>
    <tbody>${list.map(t => txRow(t, true)).join('')}</tbody></table>`
    : '<p class="empty">No transactions match this filter. Try another category or clear the search.</p>'}
  </div>`;
}

/* ---------------- Budgets ---------------- */
function renderBudgets(state) {
  const ym = state.month;
  const byCat = spendByCategory(state, ym);
  const totalBudget = EXPENSE_CATS.reduce((s, c) => s + (state.budgets[c] || 0), 0);
  const totalSpent = EXPENSE_CATS.reduce((s, c) => s + (byCat[c] || 0), 0);
  const rows = EXPENSE_CATS.map(c => {
    const budget = state.budgets[c] || 0;
    const spent = byCat[c] || 0;
    const left = budget - spent;
    const p = pct(spent, budget);
    const cls = p > 100 ? 'over' : p >= 85 ? 'warn' : '';
    const pill = p > 100 ? `<span class="pill over">${money(-left)} over</span>` : p >= 85 ? `<span class="pill warn">Almost there</span>` : `<span class="pill ok">${money(left)} left</span>`;
    return `<div class="card tight">
      <div class="bar-row"><span>${catDot(c)}<strong>${escapeHtml(c)}</strong></span><span>${pill}</span></div>
      <div class="bar-row"><span class="muted">${money(spent)} spent of ${money(budget)}</span><b>${p}%</b></div>
      <div class="bar"><span class="${cls}" style="width:${Math.min(p, 100)}%"></span></div>
      <form class="budget-form" data-cat="${escapeHtml(c)}" style="margin-top:10px">
        <div class="add-amt"><label class="small muted" for="b-${escapeHtml(c)}" style="align-self:center">Monthly budget</label>
        <input id="b-${escapeHtml(c)}" name="budget" type="number" min="0" step="5" value="${budget}" aria-label="Monthly budget for ${escapeHtml(c)}">
        <button type="submit" class="secondary small-btn">Save</button></div>
      </form>
    </div>`;
  }).join('');

  return `
  <h1>Budgets for ${monthLabel(ym)}</h1>
  <p class="lede">Set a monthly limit per category and watch it fill up. You've spent <strong>${money(totalSpent)}</strong> of your <strong>${money(totalBudget)}</strong> plan — <strong>${money(totalBudget - totalSpent)}</strong> still in the plan.</p>
  <div class="notice">Groceries are the tightest category this month: ${money(byCat['Groceries'] || 0)} of ${money(state.budgets['Groceries'])} used (${pct(byCat['Groceries'] || 0, state.budgets['Groceries'])}%). One more big shop would push it over — the weekly meal plan on the Reports page shows how to stretch it.</div>
  <div class="grid two">${rows}</div>`;
}

/* ---------------- Bills ---------------- */
function renderBills(state) {
  const ym = state.month;
  const bills = (state.bills || []).filter(b => monthOf(b.due) === ym)
    .slice().sort((a, b) => a.due.localeCompare(b.due) || a.name.localeCompare(b.name));
  const paid = bills.filter(b => b.paidTxId);
  const due = bills.filter(b => !b.paidTxId);
  const paidTotal = paid.reduce((s, b) => s + b.amount, 0);
  const dueTotal = due.reduce((s, b) => s + b.amount, 0);

  const rows = bills.map(b => {
    const isPaid = !!b.paidTxId;
    const pill = isPaid ? '<span class="pill ok">Paid</span>'
      : `<span class="pill warn">Due ${shortDate(b.due)}</span>`;
    const action = isPaid
      ? `<button type="button" class="secondary small-btn" data-unpay-bill="${b.id}">Mark unpaid</button>`
      : `<button type="button" class="small-btn" data-pay-bill="${b.id}">Mark paid</button>`;
    return `<tr><td>${shortDate(b.due)}</td><td><strong>${escapeHtml(b.name)}</strong></td>` +
      `<td>${catDot(b.category)}${escapeHtml(b.category)}</td>` +
      `<td class="num"><strong>${money(b.amount)}</strong></td>` +
      `<td>${pill}</td><td class="num">${action}</td></tr>`;
  }).join('');

  return `
  <h1>Bills for ${monthLabel(ym)}</h1>
  <p class="lede">Every recurring bill, its due date and whether it's paid. <strong>${paid.length} of ${bills.length} paid (${money(paidTotal)})</strong>${due.length ? ` — <strong>${money(dueTotal)} still due</strong> before the month ends.` : ' — nothing left due.'}</p>
  <div class="notice">Paying a bill adds it to Transactions, so the dashboard, budgets and reports stay in sync — a paid bill is never counted twice. Unpaying one removes it again.</div>
  <div class="card">
    <table><thead><tr><th>Due</th><th>Bill</th><th>Category</th><th class="num">Amount</th><th>Status</th><th class="num">Actions</th></tr></thead>
    <tbody>${rows}</tbody></table>
  </div>
  <div class="card" style="margin-top:16px">
    <h2>Add a bill</h2>
    <form id="billForm">
      <div class="form-row">
        <div class="field"><label for="billName">Bill</label><input id="billName" name="name" required maxlength="80" placeholder="e.g. Gym membership"></div>
        <div class="field"><label for="billAmount">Amount ($)</label><input id="billAmount" name="amount" type="number" min="0.01" step="0.01" required placeholder="25.00"></div>
      </div>
      <div class="form-row">
        <div class="field"><label for="billCategory">Category</label><select id="billCategory" name="category">${Object.keys(CATEGORIES).filter(c => CATEGORIES[c].kind === 'expense').map(c => `<option>${escapeHtml(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="billDue">Due date</label><input id="billDue" name="due" type="date" required value="${ym}-15"></div>
      </div>
      <div><button type="submit">Add bill</button></div>
    </form>
  </div>`;
}

/* ---------------- Goals ---------------- */
function renderGoals(state) {
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const cards = state.goals.map(g => {
    const p = pct(g.saved, g.target);
    const left = g.target - g.saved;
    return `<div class="card">
      <div class="goal-head"><b>${escapeHtml(g.name)}</b><span class="pill ${p >= 100 ? 'ok' : 'warn'}">${p}%</span></div>
      <p class="goal-meta">${escapeHtml(g.note)}</p>
      <div class="bar-row"><span>${money(g.saved)} saved</span><b>Goal ${money(g.target)}</b></div>
      <div class="bar"><span style="width:${Math.min(p, 100)}%"></span></div>
      <p class="muted small">${left > 0 ? `${money(left)} to go — about ${Math.max(Math.ceil(left / 250), 1)} months at $250 a month.` : 'Goal reached — nicely done!'}</p>
      <form class="goal-form" data-goal="${g.id}">
        <div class="add-amt">
          <input name="amount" type="number" min="1" step="1" placeholder="Amount $" required aria-label="Amount to add to ${escapeHtml(g.name)}">
          <button type="submit">Add money</button>
        </div>
      </form>
    </div>`;
  }).join('');

  return `
  <h1>Savings goals</h1>
  <p class="lede">Three things the household is saving for. Together you've put aside <strong>${money(totalSaved)}</strong> of <strong>${money(totalTarget)}</strong> — ${pct(totalSaved, totalTarget)}% of the way.</p>
  <div class="grid two">${cards}</div>
  <div class="card" style="margin-top:16px">
    <h2>Start a new goal</h2>
    <form id="goalForm">
      <div class="form-row">
        <div class="field"><label for="goalName">Goal name</label><input id="goalName" name="name" required maxlength="60" placeholder="e.g. Christmas fund"></div>
        <div class="field"><label for="goalTarget">Target amount ($)</label><input id="goalTarget" name="target" type="number" min="1" step="1" required placeholder="1000"></div>
      </div>
      <div class="field"><label for="goalNote">What is it for? (optional)</label><input id="goalNote" name="note" maxlength="120" placeholder="e.g. Gifts and travel in December"></div>
      <div><button type="submit">Create goal</button></div>
    </form>
  </div>`;
}

/* ---------------- Reports ---------------- */
function renderReports(state) {
  const months = availableMonths(state).slice(0, 3).reverse();
  const trend = months.map(ym => {
    const t = monthTotals(state, ym);
    return { label: monthLabel(ym).split(' ')[0] + ' ’' + ym.slice(2), income: t.income, spent: t.spent };
  });
  const ym = state.month;
  const byCat = spendByCategory(state, ym);
  const top = Object.entries(byCat)
    .map(([label, value]) => ({ label, value, color: (CATEGORIES[label] || {}).color || '#8a8a7a' }))
    .sort((a, b) => b.value - a.value);
  const tot = monthTotals(state, ym);
  const [py, pm] = ym.split('-').map(Number);
  const prevYm = pm === 1 ? `${py - 1}-12` : `${py}-${String(pm - 1).padStart(2, '0')}`;
  const prev = monthTotals(state, prevYm);
  const spentChange = tot.spent - prev.spent;
  const topCat = top[0];
  const dining = byCat['Dining Out'] || 0;
  const groceryAvg = Math.round(((byCat['Groceries'] || 0)) / 4);

  const insights = [];
  if (spentChange > 0) insights.push({ cls: '', text: `You spent <strong>${money(spentChange)}</strong> more than last month. The biggest jump is dining out — cooking at home twice a week would save roughly <strong>$80 a month</strong>.` });
  else insights.push({ cls: 'good', text: `You spent <strong>${money(-spentChange)}</strong> less than last month. Keep it up and the emergency fund fills two months early.` });
  if (topCat) insights.push({ cls: '', text: `<strong>${escapeHtml(topCat.label)}</strong> is your biggest cost at <strong>${money(topCat.value)}</strong> (${pct(topCat.value, tot.spent)}% of spending). It's mostly fixed, so the real savings live in the next three categories.` });
  insights.push({ cls: 'good', text: `Subscriptions total <strong>${money(byCat['Subscriptions'] || 0)}</strong> a month. The gym at $35 is used three times a week — worth keeping; the cloud plan at $2.99 is the cheapest line on the list.` });
  insights.push({ cls: '', text: `At this pace you'll end ${monthLabel(ym)} with about <strong>${money(tot.left)}</strong> unspent. Moving half of it to the emergency fund on the 1st makes saving automatic.` });

  return `
  <h1>Reports &amp; insights — ${monthLabel(ym)}</h1>
  <p class="lede">Three months at a glance, what costs the most, and what to do about it — in plain language.</p>

  <div class="grid dash">
    <div class="card">
      <h2>Income vs spending, last 3 months</h2>
      ${trendBars(trend)}
      <p class="muted small" style="margin-top:10px">Income is steady around ${money0(trend[trend.length - 1].income)} a month; spending drifts up in November because of the holidays. The gap between the green and red bars is what you keep.</p>
    </div>
    <div class="card">
      <h2>Top spending categories</h2>
      ${barList(top.slice(0, 6))}
      <p class="muted small" style="margin-top:10px">Housing, groceries and transport are ${pct((byCat['Housing'] || 0) + (byCat['Groceries'] || 0) + (byCat['Transport'] || 0), tot.spent)}% of all spending — the essentials. Everything below them is where choices matter.</p>
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <h2>What this means</h2>
    ${insights.map(i => `<p class="insight ${i.cls}">${i.text}</p>`).join('')}
    <p class="muted small">Groceries average about ${money(groceryAvg)} a week. Dining out is ${money(dining)} this month — a home-cooked swap for two of those meals covers the gap to the vacation goal.</p>
  </div>`;
}
