/* Hearth Budget — charts.js.
   Small inline-SVG charts, drawn by hand: a donut for spending by
   category and horizontal bars for monthly trends. No libraries. */

/* Donut chart: entries is [{label, value, color}]. Returns SVG markup
   with the total in the middle. */
function donutChart(entries, size) {
  size = size || 190;
  const total = entries.reduce((s, e) => s + e.value, 0) || 1;
  const r = 62, cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  let arcs = '';
  for (const e of entries) {
    const frac = e.value / total;
    const len = Math.max(frac * circ - 2, 0.5);
    arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${e.color}" stroke-width="26" ` +
      `stroke-dasharray="${len.toFixed(1)} ${(circ - len).toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" />`;
    offset += frac * circ;
  }
  const mid = `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="donut-center" fill="#22312b">${money0(total)}</text>` +
    `<text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#5a6b63" font-size="12">spent</text>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category, total ${money0(total)}">` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe9dd" stroke-width="26" />` +
    arcs + mid + `</svg>`;
}

/* Horizontal bar list: entries is [{label, value, color}].
   The longest bar fills the track; values print at the right. */
function barList(entries) {
  const max = Math.max(...entries.map(e => e.value), 1);
  return '<div class="bars">' + entries.map(e => {
    const w = Math.max((e.value / max) * 100, 2);
    return `<div class="bar-item"><span>${escapeHtml(e.label)}</span>` +
      `<div class="bar"><span style="width:${w.toFixed(1)}%;background:${e.color}"></span></div>` +
      `<span class="amt">${money0(e.value)}</span></div>`;
  }).join('') + '</div>';
}

/* Grouped monthly bars: months is [{label, income, spent}].
   Two bars per month, income in green and spending in red. */
function trendBars(months) {
  const max = Math.max(...months.flatMap(m => [m.income, m.spent]), 1);
  const rows = months.map(m => {
    const iw = (m.income / max) * 100, sw = (m.spent / max) * 100;
    return `<div class="trend-row"><div class="trend-label">${escapeHtml(m.label)}</div>` +
      `<div class="trend-bars">` +
      `<div class="trend-line"><span class="trend-tag">In</span><div class="bar"><span style="width:${iw.toFixed(1)}%;background:#1f5c46"></span></div><b>${money0(m.income)}</b></div>` +
      `<div class="trend-line"><span class="trend-tag">Out</span><div class="bar"><span style="width:${sw.toFixed(1)}%;background:#b4442c"></span></div><b>${money0(m.spent)}</b></div>` +
      `</div></div>`;
  }).join('');
  return `<div class="trend">${rows}</div>`;
}
