(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money = n => { const a = Math.abs(n); return '₹' + (a >= 1e7 ? +(n/1e7).toFixed(2) + 'Cr' : a >= 1e5 ? +(n/1e5).toFixed(1) + 'L' : a >= 1e3 ? +(n/1e3).toFixed(1) + 'K' : Math.round(n)); };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const PAL = ['#F8CB46','#0C831F','#4cc9f0','#f72585','#9b5de5','#ff9f1c','#2ec4b6','#8d99ae'];

/* ---------- column auto-mapping ---------- */
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const ALIASES = {
  id:['orderid','id'], date:['date','orderdate','createdat','timestamp'], hour:['hour','orderhour'],
  city:['city','outletlocationtype','location'], store:['darkstore','store','outlettype'],
  category:['category','itemtype','productcategory'], product:['product','productname','item','itemidentifier'],
  qty:['quantity','qty'], disc:['discountpct','discount','discountpercent'],
  value:['ordervalue','sales','revenue','amount','total','ordertotal'], pay:['paymentmethod','payment','paymenttype'],
  dt:['deliverytimemin','deliverytime','deliveryminutes','delivery'], rating:['rating','customerrating'], status:['status','orderstatus']
};
const LABEL = {id:'Order ID',ds:'Date',city:'City',store:'Store',category:'Category',product:'Product',qty:'Qty',disc:'Disc %',value:'Value',pay:'Payment',dt:'Delivery min',rating:'Rating',status:'Status'};

function mapColumns(headers) {
  const hn = headers.map(h => [h, norm(h)]), map = {};
  for (const [f, al] of Object.entries(ALIASES)) {
    let hit = hn.find(([, n]) => al.includes(n)) || hn.find(([, n]) => al.some(a => a.length >= 4 && n.includes(a)));
    if (hit) map[f] = hit[0];
  }
  return map;
}
const num = v => { const n = parseFloat(String(v ?? '').replace(/[₹,%\s,]/g, '')); return isNaN(n) ? null : n; };
const key2 = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

function normalise(raw, map) {
  return raw.map((r, i) => {
    const g = f => map[f] ? r[map[f]] : undefined;
    const ds = g('date') ? Date.parse(g('date')) : NaN, d = isNaN(ds) ? null : new Date(ds);
    const st = g('status') ?? '';
    let hr = num(g('hour')); if (hr == null && d && /:/.test(g('date'))) hr = d.getHours();
    return { id: g('id') ?? i + 1, d, ds: d ? key2(d) : null, hour: hr, city: g('city') || null, store: g('store') || null,
      category: g('category') || null, product: g('product') || null, qty: num(g('qty')), disc: num(g('disc')),
      value: num(g('value')), pay: g('pay') || null, dt: num(g('dt')), rating: num(g('rating')),
      status: st || null, cx: /cancel/i.test(st) };
  });
}

/* ---------- seeded demo data ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function demo() {
  const R = rng(42), pick = a => a[Math.floor(R() * a.length)];
  const wpick = (items, w) => { let x = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < items.length; i++) { x -= w[i]; if (x < 0) return items[i]; } return items[0]; };
  const CATS = { 'Dairy & Breakfast':[['Amul Milk 500ml',32],['Bread',45],['Eggs 6pc',62],['Paneer 200g',95]], 'Fruits & Vegetables':[['Onion 1kg',40],['Tomato 1kg',36],['Banana 6pc',48],['Apple 4pc',140]],
    'Snacks & Munchies':[['Lays Chips',20],['Kurkure',20],['Biscuits',35],['Namkeen',60]], 'Cold Drinks & Juices':[['Coke 750ml',40],['Frooti',20],['Real Juice 1L',110]],
    'Atta Rice & Dal':[['Atta 5kg',260],['Basmati 1kg',130],['Toor Dal 1kg',165]], 'Personal Care':[['Shampoo',210],['Face Wash',180],['Toothpaste',95]],
    'Cleaning':[['Detergent 1kg',150],['Dishwash',110],['Floor Cleaner',140]], 'Instant Food':[['Maggi 4pk',56],['Pasta',80],['Soup Mix',45]] };
  const CW = [18,14,16,10,12,10,8,12], cn = Object.keys(CATS);
  const CITIES = ['Delhi','Gurugram','Mumbai','Bengaluru','Hyderabad','Pune','Kolkata','Chennai'], CTW = [20,14,18,18,10,8,6,6];
  const hw = h => 1 + (h >= 8 && h <= 10 ? 4 : 0) + (h >= 19 && h <= 22 ? 6 : 0) - (h < 6 ? .85 : 0);
  const hours = [...Array(24).keys()], hws = hours.map(hw);
  const PAY = ['UPI','Credit/Debit Card','Cash on Delivery','Wallet','Net Banking'], DISC = [0,5,10,15,20,25,30,40];
  const out = []; let n = 0;
  while (out.length < 5000 && n++ < 1e6) {
    const day = Math.floor(R() * 334), dt0 = new Date(2026, 0, 1 + day), wk = dt0.getDay() === 0 || dt0.getDay() === 6;
    if (R() > (.55 + .45 * day / 333) * (wk ? 1 : .82)) continue;
    const hour = wpick(hours, hws), cat = wpick(cn, CW), [name, price] = pick(CATS[cat]), qty = 1 + Math.floor(R() * R() * 6) + (R() < .3 ? 1 : 0);
    const disc = wpick(DISC, [12,14,18,18,16,10,8,4]), cx = R() < .04, peak = (hour >= 19 && hour <= 22);
    const dt = Math.round(Math.min(38, Math.max(7, 9 + R() * 13 + (peak ? 4 : 0) + (R() < .08 ? 10 : 0))));
    const p = R(); let rt = dt > 25 ? (p < .35 ? 2 : p < .6 ? 3 : 4) : dt > 15 ? (p < .1 ? 2 : p < .3 ? 3 : p < .7 ? 4 : 5) : (p < .03 ? 2 : p < .1 ? 3 : p < .4 ? 4 : 5);
    if (R() < .02) rt = 1;
    const city = wpick(CITIES, CTW), d = new Date(2026, 0, 1 + day, hour, Math.floor(R() * 60));
    out.push({ id: 'BLK' + String(out.length + 1).padStart(5, '0'), d, ds: key2(d), hour, city, store: city + ' Store ' + (1 + Math.floor(R() * 3)),
      category: cat, product: name, qty, disc, value: Math.round(qty * price * (1 - disc / 100) + (R() < .3 ? 40 + R() * 150 : 0)),
      pay: wpick(PAY, [50,20,12,10,8]), dt: cx ? null : dt, rating: cx ? null : rt, status: cx ? 'Cancelled' : 'Delivered', cx });
  }
  return out;
}

/* ---------- state ---------- */
const S = { all: [], f: [], has: {}, map: null, name: 'demo', charts: {}, tab: 'dash', T: { k: 'ds', dir: -1, q: '', p: 0 } };
const live = () => S.f.filter(r => !r.cx && r.value != null);

function load(rows, name, map) {
  if (!rows.length) return err('That file has no data rows.');
  if (map && !map.value) return err('Could not find a sales/revenue column. Expected one of: order_value, Sales, Revenue, Amount.');
  S.all = rows; S.map = map; S.name = name;
  S.has = {}; Object.keys(LABEL).forEach(f => S.has[f] = rows.some(r => r[f] != null && r[f] !== ''));
  S.has.hour = rows.some(r => r.hour != null);
  const opts = (id, f, all) => { const v = [...new Set(rows.map(r => r[f]).filter(Boolean))].sort(); $(id).innerHTML = `<option value="">${all}</option>` + v.map(x => `<option>${esc(x)}</option>`).join(''); $(id).parentElement.style.display = v.length ? '' : 'none'; };
  opts('#f-city', 'city', 'All cities'); opts('#f-cat', 'category', 'All categories'); opts('#f-pay', 'pay', 'All methods');
  const ds = rows.map(r => r.ds).filter(Boolean).sort();
  ['#f-from', '#f-to'].forEach(id => $(id).parentElement.style.display = ds.length ? '' : 'none');
  $('#f-from').min = $('#f-to').min = ds[0] || ''; $('#f-from').max = $('#f-to').max = ds[ds.length - 1] || '';
  $('#banner').className = 'banner';
  $('#banner').innerHTML = name === 'demo' ? '<b>Data:</b> demo sample (synthetic, ' + rows.length.toLocaleString() + ' orders). Upload a CSV to analyse real data.' : `<b>Data:</b> ${esc(name)} (${rows.length.toLocaleString()} rows)`;
  reset();
}
function err(m) { $('#banner').className = 'banner err'; $('#banner').textContent = '⚠ ' + m; $('#load').style.display = 'none'; }

function applyFilters() {
  const from = $('#f-from').value, to = $('#f-to').value, c = $('#f-city').value, k = $('#f-cat').value, p = $('#f-pay').value;
  S.f = S.all.filter(r => (!from || (r.ds && r.ds >= from)) && (!to || (r.ds && r.ds <= to)) && (!c || r.city === c) && (!k || r.category === k) && (!p || r.pay === p));
  S.T.p = 0; render();
}
function reset() { ['#f-from', '#f-to', '#f-city', '#f-cat', '#f-pay'].forEach(i => $(i).value = ''); applyFilters(); }

/* ---------- aggregation helpers ---------- */
function group(rows, kf, vf = r => r.value) { const m = new Map(); rows.forEach(r => { const k = kf(r); if (k == null) return; m.set(k, (m.get(k) || 0) + vf(r)); }); return m; }
const top = (m, n = 8) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const monthKey = r => r.ds ? r.ds.slice(0, 7) : null;

/* ---------- charts ---------- */
Chart.defaults.color = '#5f6b7a'; Chart.defaults.borderColor = '#e5e8ec';
const moneyAx = { ticks: { callback: v => money(v) } };
const tipMoney = { callbacks: { label: c => ' ' + money(c.parsed.y ?? c.parsed.x ?? c.parsed) } };
const base = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };
const bandOf = r => r.disc == null ? null : Math.min(Math.floor(r.disc / 10), 5);
const BANDS = ['0–10%', '10–20%', '20–30%', '30–40%', '40–50%', '50%+'];

const CHARTS = [
  { id: 'c1', t: 'Monthly revenue trend (₹)', need: ['ds', 'value'], cfg: () => { const m = [...group(live(), monthKey)].sort(); return { type: 'line', data: { labels: m.map(x => x[0]), datasets: [{ data: m.map(x => x[1]), borderColor: '#0C831F', backgroundColor: '#F8CB4655', fill: true, tension: .2 }] }, options: { ...base, scales: { y: moneyAx }, plugins: { ...base.plugins, tooltip: tipMoney } } }; } },
  { id: 'c2', t: 'Revenue by category (₹)', need: ['category', 'value'], cfg: () => { const m = top(group(live(), r => r.category)); return { type: 'bar', data: { labels: m.map(x => x[0]), datasets: [{ data: m.map(x => x[1]), backgroundColor: '#0C831F' }] }, options: { ...base, indexAxis: 'y', scales: { x: moneyAx }, plugins: { ...base.plugins, tooltip: tipMoney } } }; } },
  { id: 'c3', t: 'Top cities by revenue (₹)', need: ['city', 'value'], cfg: () => { const m = top(group(live(), r => r.city)); return { type: 'bar', data: { labels: m.map(x => x[0]), datasets: [{ data: m.map(x => x[1]), backgroundColor: '#F8CB46' }] }, options: { ...base, indexAxis: 'y', scales: { x: moneyAx }, plugins: { ...base.plugins, tooltip: tipMoney } } }; } },
  { id: 'c4', t: 'Orders by hour of day', need: ['hour'], cfg: () => { const m = group(S.f, r => r.hour, () => 1), hs = [...Array(24).keys()], v = hs.map(h => m.get(h) || 0), cut = [...v].sort((a, b) => b - a)[4]; return { type: 'bar', data: { labels: hs.map(h => h + ':00'), datasets: [{ data: v, backgroundColor: v.map(x => x >= cut && x > 0 ? '#F8CB46' : '#d5dbe3') }] }, options: base }; } },
  { id: 'c5', t: 'Orders by weekday', need: ['ds'], cfg: () => { const m = group(S.f.filter(r => r.d), r => r.d.getDay(), () => 1); return { type: 'bar', data: { labels: WD, datasets: [{ data: WD.map((_, i) => m.get(i) || 0), backgroundColor: '#4cc9f0' }] }, options: base }; } },
  { id: 'c6', t: 'Payment method mix (orders)', need: ['pay'], cfg: () => { const m = top(group(S.f, r => r.pay, () => 1), 8); return { type: 'doughnut', data: { labels: m.map(x => x[0]), datasets: [{ data: m.map(x => x[1]), backgroundColor: PAL, borderColor: '#ffffff' }] }, options: { ...base, plugins: { legend: { display: true, position: 'bottom' } } } }; } },
  { id: 'c7', t: 'Delivery time distribution (min)', need: ['dt'], cfg: () => { const L = ['<10', '10–15', '15–20', '20–30', '30+'], c = [0, 0, 0, 0, 0]; S.f.forEach(r => { if (r.dt == null) return; c[r.dt < 10 ? 0 : r.dt < 15 ? 1 : r.dt < 20 ? 2 : r.dt < 30 ? 3 : 4]++; }); return { type: 'bar', data: { labels: L, datasets: [{ data: c, backgroundColor: ['#0C831F', '#3fa34d', '#F8CB46', '#ff9f1c', '#f72585'] }] }, options: base }; } },
  { id: 'c8', t: 'Discount band: orders & avg rating', need: ['disc'], cfg: () => { const o = BANDS.map(() => 0), rs = BANDS.map(() => []); S.f.forEach(r => { const b = bandOf(r); if (b == null) return; o[b]++; if (r.rating != null) rs[b].push(r.rating); });
      const ds = [{ type: 'bar', label: 'Orders', data: o, backgroundColor: '#F8CB46', yAxisID: 'y' }]; const sc = { y: { position: 'left' } };
      if (S.has.rating) { ds.push({ type: 'line', label: 'Avg rating', data: rs.map(a => a.length ? +avg(a).toFixed(2) : null), borderColor: '#0C831F', tension: .2, yAxisID: 'y1' }); sc.y1 = { position: 'right', min: 1, max: 5, grid: { drawOnChartArea: false } }; }
      return { data: { labels: BANDS, datasets: ds }, options: { ...base, scales: sc, plugins: { legend: { display: true, position: 'bottom' } } } }; } },
  { id: 'c9', t: 'Rating distribution', need: ['rating'], cfg: () => { const c = [0, 0, 0, 0, 0]; S.f.forEach(r => { if (r.rating != null) { const i = Math.min(5, Math.max(1, Math.round(r.rating))) - 1; c[i]++; } }); return { type: 'bar', data: { labels: ['1★', '2★', '3★', '4★', '5★'], datasets: [{ data: c, backgroundColor: ['#f25f5c', '#ff9f1c', '#F8CB46', '#9bcf53', '#0C831F'] }] }, options: base }; } }
];

function renderHeat() {
  const w = $('#heat-w'); if (!(S.has.hour && S.has.ds)) { w.style.display = 'none'; return; } w.style.display = '';
  const m = Array.from({ length: 7 }, () => Array(24).fill(0));
  S.f.forEach(r => { if (r.d && r.hour != null && r.hour >= 0 && r.hour < 24) m[r.d.getDay()][r.hour]++; });
  const mx = Math.max(1, ...m.flat());
  $('#heat').innerHTML = '<tr><th></th>' + [...Array(24).keys()].map(h => `<th>${h}</th>`).join('') + '</tr>' +
    m.map((row, d) => `<tr><th>${WD[d]}</th>` + row.map((v, h) => `<td title="${WD[d]} ${h}:00 – ${v} orders" style="background:rgba(12,131,31,${(.07 + .93 * v / mx).toFixed(2)})"></td>`).join('') + '</tr>').join('');
}
function renderCharts() {
  renderHeat();
  const host = $('#charts');
  if (!host.children.length) host.innerHTML = CHARTS.map(c => `<div class="card" id="${c.id}-w"><h3>${c.t}</h3><div class="chart"><canvas id="${c.id}" role="img" aria-label="${c.t}"></canvas></div></div>`).join('');
  CHARTS.forEach(c => {
    const w = $('#' + c.id + '-w'), ok = c.need.every(f => S.has[f]);
    w.style.display = ok ? '' : 'none';
    if (S.charts[c.id]) { S.charts[c.id].destroy(); delete S.charts[c.id]; }
    if (ok) { try { S.charts[c.id] = new Chart($('#' + c.id), c.cfg()); } catch (e) { console.warn(c.id, e); w.style.display = 'none'; } }
  });
  // keep the grid full: last visible card spans remaining columns if row is incomplete
  const vis = CHARTS.filter(c => $('#' + c.id + '-w').style.display !== 'none').map(c => $('#' + c.id + '-w'));
  vis.forEach(v => v.style.gridColumn = '');
  const cols = innerWidth > 1000 ? 3 : innerWidth > 640 ? 2 : 1, rem = vis.length % cols;
  if (rem && vis.length) vis[vis.length - 1].style.gridColumn = `span ${cols - rem + 1}`;
}

/* ---------- KPIs ---------- */
function renderKPIs() {
  const L = live(), rev = L.reduce((a, r) => a + r.value, 0), dts = S.f.filter(r => r.dt != null), rts = S.f.filter(r => r.rating != null);
  const k = [['Total revenue', money(rev)], ['Orders', S.f.length.toLocaleString()], ['Avg order value', money(L.length ? rev / L.length : 0)]];
  if (S.has.dt) k.push(['Avg delivery time', avg(dts.map(r => r.dt)).toFixed(1) + ' min'], ['Delivered < 10 min', (dts.length ? dts.filter(r => r.dt < 10).length / dts.length * 100 : 0).toFixed(1) + '%']);
  if (S.has.rating) k.push(['Avg rating', avg(rts.map(r => r.rating)).toFixed(2) + ' ★']);
  $('#kpis').innerHTML = k.map(([a, b]) => `<div class="card kpi"><small>${a}</small><div>${b}</div></div>`).join('');
}

/* ---------- story ---------- */
const ELASTICITY = 0.015;
function renderSim() {
  const card = $('#sim-w'); card.style.display = S.has.disc ? '' : 'none'; if (!S.has.disc) return;
  const d = +$('#sim').value, L = live().filter(r => r.disc != null && r.disc < 100);
  const cur = L.reduce((a, r) => a + r.value, 0);
  const nxt = L.reduce((a, r) => a + r.value * (1 - Math.min(90, Math.max(0, r.disc + d)) / 100) / (1 - r.disc / 100), 0) * (1 + ELASTICITY * d);
  $('#sv').textContent = (d > 0 ? '+' : '') + d;
  $('#simout').innerHTML = cur ? `Revenue now <b>${money(cur)}</b> → projected <b class="${nxt >= cur ? 'ok' : 'warn'}">${money(nxt)}</b> (${((nxt / cur - 1) * 100).toFixed(1)}%)` : 'No data for these filters.';
}
function renderStory() {
  renderSim();
  const I = [], R = [], L = live(), rev = L.reduce((a, r) => a + r.value, 0);
  if (!S.f.length) { $('#insights').innerHTML = '<div class="card">No data for the current filters.</div>'; $('#recs').innerHTML = ''; return; }
  if (S.has.category) { const t = top(group(L, r => r.category), 2); if (t[0]) { I.push(['🏆', t[0][0], `${(t[0][1] / rev * 100).toFixed(1)}% of revenue`, 'Top category by revenue.']); R.push(`Keep ${t[0][0]} always in stock and use it as the anchor for bundle offers.`); } }
  if (S.has.hour) { const h = top(group(S.f, r => r.hour, () => 1), 1)[0]; if (h) { I.push(['⏰', h[0] + ':00', h[1].toLocaleString() + ' orders', 'Busiest hour of the day.']); R.push(`Schedule extra delivery partners around ${h[0]}:00 to protect delivery times.`); } }
  if (S.has.city && S.has.dt) { const m = new Map(); S.f.forEach(r => { if (r.city && r.dt != null) (m.get(r.city) || m.set(r.city, []).get(r.city)).push(r.dt); });
    const a = [...m].map(([c, v]) => [c, avg(v)]).sort((x, y) => x[1] - y[1]); if (a.length > 1) { I.push(['🚀', a[0][0], a[0][1].toFixed(1) + ' min avg', 'Fastest city.']); I.push(['🐢', a[a.length - 1][0], a[a.length - 1][1].toFixed(1) + ' min avg', 'Slowest city.']); R.push(`Add dark stores or riders in ${a[a.length - 1][0]} to close the delivery-time gap.`); } }
  if (S.has.status) { const c = S.f.filter(r => r.cx).length / S.f.length * 100; I.push(['❌', c.toFixed(1) + '%', 'cancellation rate', 'Orders cancelled in this view.']); }
  if (S.has.disc && S.has.rating) { const rs = BANDS.map(() => []); S.f.forEach(r => { const b = bandOf(r); if (b != null && r.rating != null) rs[b].push(r.rating); });
    const b = rs.map((a, i) => [i, a.length > 4 ? avg(a) : -1]).sort((x, y) => y[1] - x[1])[0]; if (b && b[1] > 0) I.push(['🏷️', BANDS[b[0]], b[1].toFixed(2) + ' ★ avg', 'Discount band with the best ratings.']); }
  if (S.has.ds) { const m = [...group(L, monthKey)].sort(); if (m.length > 1) { const [a, b] = [m[m.length - 2][1], m[m.length - 1][1]], g = (b - a) / a * 100; I.push([g >= 0 ? '📈' : '📉', (g >= 0 ? '+' : '') + g.toFixed(1) + '%', 'month over month', `${m[m.length - 1][0]} vs ${m[m.length - 2][0]} revenue.`]); if (g < 0) R.push('Revenue fell last month, so review discounting and stock-outs for that period.'); } }
  if (S.has.city) { const c = top(group(L, r => r.city), 1)[0]; if (c) I.push(['📍', c[0], money(c[1]), 'Top city by revenue.']); }
  if (S.has.dt) { const d = S.f.filter(r => r.dt != null); if (d.length) I.push(['⚡', (d.filter(r => r.dt < 10).length / d.length * 100).toFixed(1) + '%', 'under 10 minutes', 'Share of ultra-fast deliveries.']); }
  $('#insights').innerHTML = I.slice(0, 8).map(([i, h, s, t]) => `<div class="card ins"><div class="ic">${i}</div><div class="hd">${esc(h)}</div><b>${esc(s)}</b><p>${esc(t)}</p></div>`).join('');
  if (R.length < 3) R.push('Upload more history to unlock month-over-month and city-level recommendations.');
  $('#recs').innerHTML = R.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('');
}

/* ---------- reports ---------- */
const cols = () => ['id', 'ds', 'city', 'store', 'category', 'product', 'qty', 'disc', 'value', 'pay', 'dt', 'rating', 'status'].filter(f => S.has[f]);
function renderReports() {
  const T = S.T, cs = cols(), q = T.q.toLowerCase();
  let rows = S.f.filter(r => !q || cs.some(f => String(r[f] ?? '').toLowerCase().includes(q)));
  rows = rows.slice().sort((a, b) => { const x = a[T.k], y = b[T.k]; return (x == null) - (y == null) || (x > y ? 1 : x < y ? -1 : 0) * T.dir; });
  const pages = Math.max(1, Math.ceil(rows.length / 25)); T.p = Math.min(T.p, pages - 1);
  $('#tbl').innerHTML = '<thead><tr>' + cs.map(f => `<th data-k="${f}" aria-sort="${T.k === f ? (T.dir > 0 ? 'ascending' : 'descending') : 'none'}">${LABEL[f]}${T.k === f ? (T.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + '</tr></thead><tbody>' +
    rows.slice(T.p * 25, T.p * 25 + 25).map(r => '<tr>' + cs.map(f => `<td>${esc(f === 'value' && r[f] != null ? '₹' + Math.round(r[f]).toLocaleString('en-IN') : r[f])}</td>`).join('') + '</tr>').join('') + '</tbody>';
  $('#pg').innerHTML = `<span>${rows.length.toLocaleString()} rows</span><button class="btn alt" id="pv" ${T.p ? '' : 'disabled'}>‹ Prev</button><span>Page ${T.p + 1} / ${pages}</span><button class="btn alt" id="nx" ${T.p < pages - 1 ? '' : 'disabled'}>Next ›</button>`;
  const L = live(), tot = L.reduce((a, r) => a + r.value, 0) || 1;
  const sum = (t, f) => { if (!S.has[f]) return ''; const o = group(S.f, r => r[f], () => 1), v = group(L, r => r[f]); return `<div class="card tw"><h3>${t}</h3><table><thead><tr><th>${LABEL[f]}</th><th>Orders</th><th>Revenue</th><th>Share</th></tr></thead><tbody>${top(v, 8).map(([k, x]) => `<tr><td>${esc(k)}</td><td>${o.get(k) || 0}</td><td>${money(x)}</td><td>${(x / tot * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div>`; };
  $('#sums').innerHTML = sum('Revenue by category', 'category') + sum('Revenue by city', 'city') + sum('Revenue by dark store', 'store');
}

/* ---------- metrics ---------- */
function renderMetrics() {
  const A = S.all, ds = A.map(r => r.ds).filter(Boolean).sort(), ids = new Set(A.map(r => r.id));
  const miss = cols().map(f => { const n = A.filter(r => r[f] == null || r[f] === '').length; return `<tr><td>${LABEL[f]}</td><td>${S.map ? esc(S.map[f === 'ds' ? 'date' : f] || '') : 'generated'}</td><td class="${n ? 'warn' : 'ok'}">${n.toLocaleString()} (${(n / A.length * 100).toFixed(1)}%)</td></tr>`; }).join('');
  $('#dq').innerHTML = `<h3>Data quality</h3><p>Total rows: <b>${A.length.toLocaleString()}</b> · Duplicate order IDs: <b>${A.length - ids.size}</b> · Date range: <b>${ds.length ? ds[0] + ' → ' + ds[ds.length - 1] : 'no date column'}</b></p><div class="tw"><table><thead><tr><th>Field</th><th>Mapped from column</th><th>Missing values</th></tr></thead><tbody>${miss}</tbody></table></div>`;
}

/* ---------- orchestration ---------- */
function render() {
  renderKPIs();
  if (S.tab === 'dash') renderCharts();
  else if (S.tab === 'story') renderStory();
  else if (S.tab === 'rep') renderReports();
  else renderMetrics();
}
function setTab(t) {
  S.tab = t;
  document.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  document.querySelectorAll('.sec').forEach(s => s.classList.toggle('on', s.id === t));
  $('#filters').style.display = t === 'met' ? 'none' : '';
  render();
}

/* ---------- events ---------- */
function handleFile(file) {
  if (!file) return;
  if (!/\.csv$/i.test(file.name) && !/csv|text/.test(file.type)) return err('Please choose a .csv file.');
  $('#load').style.display = 'grid';
  Papa.parse(file, { header: true, skipEmptyLines: true, worker: false,
    complete: res => { try {
        const raw = res.data; if (!raw.length) return err('That CSV is empty.');
        const map = mapColumns(Object.keys(raw[0])); if (!map.value) return err('No sales/revenue column found. Expected: order_value, Sales, Revenue or Amount.');
        $('#load').style.display = 'none'; load(normalise(raw, map), file.name, map);
      } catch (e) { err('Could not read that file: ' + e.message); } },
    error: e => err('Could not parse file: ' + e.message) });
}
$('#up').onclick = () => $('#file').click();
$('#file').onchange = e => { handleFile(e.target.files[0]); e.target.value = ''; };
['dragenter', 'dragover'].forEach(ev => addEventListener(ev, e => { e.preventDefault(); document.body.classList.add('drag'); }));
['dragleave', 'drop'].forEach(ev => addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) document.body.classList.remove('drag'); }));
addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));
['#f-from', '#f-to', '#f-city', '#f-cat', '#f-pay'].forEach(i => $(i).onchange = applyFilters);
$('#reset').onclick = reset;
$('#sim').oninput = renderSim;
$('#tabs').addEventListener('click', e => e.target.dataset.t && setTab(e.target.dataset.t));
$('#tabs').addEventListener('keydown', e => { const b = [...document.querySelectorAll('[role=tab]')], i = b.findIndex(x => x.dataset.t === S.tab);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = b[(i + (e.key === 'ArrowRight' ? 1 : b.length - 1)) % b.length]; n.focus(); setTab(n.dataset.t); } });
$('#q').oninput = e => { S.T.q = e.target.value; S.T.p = 0; renderReports(); };
$('#tbl').addEventListener('click', e => { const k = e.target.dataset.k; if (!k) return; S.T.dir = S.T.k === k ? -S.T.dir : 1; S.T.k = k; renderReports(); });
$('#pg').addEventListener('click', e => { if (e.target.id === 'pv') S.T.p--; if (e.target.id === 'nx') S.T.p++; renderReports(); });
$('#pr').onclick = () => print();
$('#dl').onclick = () => {
  const cs = cols(), csv = Papa.unparse(S.f.map(r => Object.fromEntries(cs.map(f => [LABEL[f], r[f]]))));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'blinkit_filtered.csv'; a.click();
};
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => S.tab === 'dash' && renderCharts(), 200); });

load(demo(), 'demo', null);
})();
