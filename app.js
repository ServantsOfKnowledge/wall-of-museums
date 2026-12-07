{
const KINDS = { art: 'Art', history: 'History and culture', archaeology: 'Archaeology', nature: 'Natural history', science: 'Science and technology', people: 'People and cultures', memory: 'Memory and human rights', design: 'Design and craft', museum: 'Other museums' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NE_NAME = { 'United States': 'United States of America', 'Vatican City': 'Vatican' };
const ANY = [['volunteer', 'Take part from home or in person'], ['online', 'Explore online'], ['open', 'Visit: free days, tickets and open hours'], ['', 'Exhibitions, talks and workshops through the year']];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const col = k => `var(--${KINDS[k] ? k : 'museum'})`;
const px = lon => (lon + 180) / 360 * GEO.W, py = lat => (GEO.N - Math.max(GEO.S, Math.min(GEO.N, lat))) / (GEO.N - GEO.S) * GEO.H;
const state = { kind: '', q: '', view: 'wall' };
let A = [], DAYS = [], WORLD = [], byId = {}, LOGOS = {}, DECK = [];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
// The passport lives only in this browser; private browsing or blocked storage just means it is not kept.
let PASS; try { PASS = new Set(JSON.parse(localStorage.getItem('wom-passport') || '[]')); } catch { PASS = new Set(); }
const savePass = () => { try { localStorage.setItem('wom-passport', JSON.stringify([...PASS])); } catch {} $('pcount').textContent = [...PASS].filter(id => byId[id]).length; };

const matches = a => (!state.kind || a.kind === state.kind || a.own === state.kind) && (!state.q || [a.name, a.city, a.country, a.about, ...a.events.map(e => e.t)].join(' ').toLowerCase().includes(state.q));
const shown = () => A.filter(matches);
const nextMonth = a => { const now = new Date().getMonth() + 1, ms = a.events.map(e => e.m).filter(Boolean); return ms.length ? ms.sort((x, y) => ((x - now + 12) % 12) - ((y - now + 12) % 12))[0] : null; };
const place = a => a.city === a.country ? esc(a.country) : `${esc(a.city)}, ${esc(a.country)}`;
const logo = (a, cls) => LOGOS[a.id] ? `<img class="${cls}" src="${esc(LOGOS[a.id].src)}" alt="" loading="lazy">` : '';
const ownTag = a => a.own === 'private' ? ' · private' : ' · government';
const kindTag = k => `<span class="kindtag"><i class="dot" style="background:${col(k)}"></i>${esc(KINDS[k] || 'Museum')}</span>`;

function chips() {
  const counts = {}; for (const a of A) counts[a.kind] = (counts[a.kind] || 0) + 1;
  $('kinds').innerHTML = `<button type="button" class="fchip" data-k="" aria-pressed="${!state.kind}">All <small>${A.length}</small></button>` +
    ['government', 'private'].map(o => `<button type="button" class="fchip own" data-k="${o}" aria-pressed="${state.kind === o}">${o === 'government' ? 'Government' : 'Private'} <small>${A.filter(a => a.own === o).length}</small></button>`).join('') +
    Object.keys(KINDS).filter(k => counts[k]).map(k => `<button type="button" class="fchip" data-k="${k}" aria-pressed="${state.kind === k}"><i style="background:${col(k)}"></i>${esc(KINDS[k])} <small>${counts[k]}</small></button>`).join('');
}

function wall() {
  const list = shown(), regions = [...new Set(A.map(a => a.region))];
  const events = list.reduce((n, a) => n + a.events.length, 0);
  $('kpis').innerHTML = `<a class="kpi" href="#map"><b>${WORLD.length ? WORLD.length.toLocaleString() : '—'}</b><span>${WORLD.length ? 'museums on the world map ›' : 'world map layer: refreshed weekly'}</span></a>` + [[list.length, 'museums on the wall'], [new Set(list.map(a => a.country)).size, 'countries'], [events, 'events and ways to visit']]
    .map(([b, s]) => `<div class="kpi"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  const box = a => { const m = nextMonth(a);
    return `<button type="button" class="box" data-id="${esc(a.id)}"><span class="lbl">${logo(a, 'lg')}<span class="nm">${esc(a.name)}</span><span class="pl">${place(a)}${a.founded ? ' · since ' + esc(a.founded) : ''}</span></span><span class="ft">${kindTag(a.kind)}<span class="nx">${m ? esc(MONTHS[m - 1].slice(0, 3)) : esc(a.events.length + ' way' + (a.events.length > 1 ? 's' : '') + ' in')}</span></span><span class="back" aria-hidden="true">${a.founded ? `<b>since ${esc(a.founded)}</b>` : ''}<span>${esc(a.treasure || a.about)}</span></span></button>`; };
  const home = !state.kind && !state.q; // home view (no filter, no search) leads with today and the treasures
  $('boxes').innerHTML = (home ? today() + deck() : '') + (list.length ? regions.map(r => {
    const rs = list.filter(a => a.region === r).sort((x, y) => x.country.localeCompare(y.country) || x.name.localeCompare(y.name));
    return rs.length ? `<h2 class="region">${esc(r)} <small>${rs.length}</small></h2><div class="shelf">${rs.map(box).join('')}</div>` : '';
  }).join('') : '<p class="empty">No museum matches. Clear the search or pick All.</p>');
}

function today() {
  const now = new Date(), m = now.getMonth() + 1, y = now.getFullYear(), day = Math.floor((now - new Date(y, 0, 0)) / 864e5);
  const pool = A.filter(a => a.treasure), a = pool[day % pool.length];
  const evs = [...DAYS.filter(d => d.m === m).map(e => [e]), ...A.flatMap(x => x.events.filter(e => e.m === m).map(e => [e, x]))], [ev, by] = evs.length ? evs[day % evs.length] : [];
  const bdays = A.filter(x => typeof x.founded === 'number' && y > x.founded && (y - x.founded) % 25 === 0).sort((p, q) => p.founded - q.founded);
  return `<section class="today"><h2>Today, ${now.getDate()} ${MONTHS[m - 1]}</h2><div class="tgrid">
    ${a ? `<button type="button" class="tcard" data-id="${esc(a.id)}"><small>Museum of the day</small><b>${esc(a.name)}</b><span>${esc(a.treasure)}</span></button>` : ''}
    ${ev ? `<a class="tcard" href="#events"><small>This month: ${evs.length} events</small><b>${esc(ev.t)}</b><span>${by ? esc(by.name) : 'Museums everywhere'}${ev.when ? ' · ' + esc(ev.when) : ''}. See all ›</span></a>` : ''}
    ${bdays.length ? `<div class="tcard"><small>Birthdays in ${y}</small>${bdays.slice(0, 5).map(x => `<button type="button" class="bday" data-id="${esc(x.id)}"><b>${esc(x.name)}</b> turns ${y - x.founded}</button>`).join('')}</div>` : ''}
  </div></section>`;
}
function deck() {
  return DECK.length ? `<section class="deck"><h2>Treasures <small>${DECK.length}</small><button type="button" id="shuffle" class="fchip">Shuffle</button></h2><p class="sub">One thing to see at each museum. Swipe through.</p><div class="cards">${DECK.map(a => `<button type="button" class="card" data-id="${esc(a.id)}"><i class="dot" style="background:${col(a.kind)}"></i><span class="tt">${esc(a.treasure)}</span><span class="pl">${esc(a.name)} · ${place(a)}</span></button>`).join('')}</div></section>` : '';
}

function passport() {
  const seen = A.filter(a => PASS.has(a.id)), by = {};
  for (const a of seen) (by[a.country] ||= []).push(a);
  const cs = Object.keys(by).sort();
  $('detail-content').innerHTML = `<h2 id="d-name">Your museum passport</h2><p class="meta">${seen.length ? `${seen.length} of ${A.length} museums, in ${cs.length} ${cs.length === 1 ? 'country' : 'countries'}. Open a museum to stamp it.` : 'Open any museum to get your first stamp.'}</p>
    <div class="stamps">${cs.map((c, i) => `<div class="pstamp" style="--tilt:${(i * 37 % 9) - 4}deg"><b>${esc(c)}</b>${by[c].map(a => `<button type="button" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>`).join('')}</div>${seen.length ? '<p class="meta">Kept only in this browser.</p>' : ''}`;
  if (!$('detail').open) $('detail').showModal();
}
function confetti() {
  if (calm()) return;
  const c = document.createElement('div'), cols = Object.keys(KINDS).map(col); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 90 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[Math.random() * cols.length | 0]};animation-delay:${(Math.random() * .7).toFixed(2)}s;--x:${((Math.random() - .5) * 240) | 0}px;--r:${(Math.random() * 900) | 0}deg"></i>`).join('');
  ($('detail').open ? $('detail') : document.body).append(c); setTimeout(() => c.remove(), 3800);
}

function events() {
  const now = new Date().getMonth() + 1, list = shown(), q = state.q;
  const dayOk = d => !state.kind && (!q || d.t.toLowerCase().includes(q));
  const row = (e, a) => `<div class="ev${a ? '' : ' day'}"><span class="what">${e.u ? `<a href="${esc(e.u)}">${esc(e.t)}</a>` : esc(e.t)}${a ? `<button type="button" class="who" data-id="${esc(a.id)}">${esc(a.name)}, ${esc(a.city)}</button>` : '<span class="who">Museums everywhere</span>'}</span>${e.when ? `<span class="when">${esc(e.when)}</span>` : ''}${a ? '' : '<span class="badge">Global</span>'}</div>`;
  $('months').innerHTML = Array.from({ length: 12 }, (_, i) => (now - 1 + i) % 12 + 1).map(m => {
    const rows = [...DAYS.filter(d => d.m === m && dayOk(d)).map(d => row(d)), ...list.flatMap(a => a.events.filter(e => e.m === m).map(e => row(e, a)))];
    return rows.length ? `<section class="month"><h3>${MONTHS[m - 1]}<small>${m === now ? 'this month' : ''}</small></h3><div>${rows.join('')}</div></section>` : '';
  }).join('') || '<p class="empty">No dated events match.</p>';
  $('anytime').innerHTML = ANY.map(([k, title]) => {
    const rows = list.flatMap(a => a.events.filter(e => !e.m && (k ? e.k === k : !ANY.some(([x]) => x && x === e.k))).map(e => row(e, a)));
    return rows.length ? `<div class="anyk"><h3>${esc(title)}</h3>${rows.join('')}</div>` : '';
  }).join('');
}

function detail(id) {
  const a = byId[id]; if (!a) return;
  const ev = a.events.map(e => `<li><span>${e.u ? `<a href="${esc(e.u)}">${esc(e.t)}</a>` : esc(e.t)}</span><span class="when">${esc(e.when || (e.m ? 'Usually ' + MONTHS[e.m - 1] : 'Any time'))}</span></li>`).join('');
  const fresh = !PASS.has(id); if (fresh) { PASS.add(id); savePass(); }
  $('detail-content').innerHTML = `<p class="stamp${fresh ? ' new' : ''}">${fresh ? `Stamped · ${PASS.size}` : 'In your passport'}</p>${logo(a, 'dlg')}${kindTag(a.kind)}<h2 id="d-name">${esc(a.name)}</h2><p class="meta">${place(a)}${a.founded ? ' · since ' + esc(a.founded) : ''}${ownTag(a)}</p><p>${esc(a.about)}</p>${a.treasure ? `<p class="treasure"><b>Treasure</b>${esc(a.treasure)}</p>` : ''}<h5 class="vh">How to visit</h5><ul>${ev}</ul>
    <div class="links">${a.url ? `<a href="${esc(a.url)}">Official site ›</a>` : ''}<a href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(a.name)}">Wikipedia ›</a>${a.lat != null ? `<a href="#map" data-focus="${esc(a.id)}">Show on map ›</a>` : ''}</div>`;
  if (!$('detail').open) $('detail').showModal();
  if (fresh && [5, 10, 25, 50, 100, A.length].includes(PASS.size)) confetti();
}

/* ---- map ---- */
const svg = $('svg'), NS = 'http://www.w3.org/2000/svg';
let vb = { x: 0, y: 0, w: GEO.W, h: GEO.H }, built = false, worldPath, dotLayer, me, raf = 0;
const node = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
function buildMap() {
  built = true;
  const has = new Set(A.map(a => NE_NAME[a.country] || a.country));
  const g = node('g', {});
  for (const [name, d] of Object.entries(GEO.countries)) { const p = node('path', { d, class: 'land' + (has.has(name) ? ' has' : '') }); p.append(node('title', {})); p.firstChild.textContent = name; g.append(p); }
  worldPath = node('path', { class: 'w', d: '', fill: 'none', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' });
  worldPath.style.stroke = 'currentColor';
  dotLayer = node('g', {});
  me = node('circle', { class: 'me', r: 2.5, 'vector-effect': 'non-scaling-stroke' }); me.style.display = 'none';
  svg.append(g, worldPath, dotLayer, me);
  if (WORLD.length) worldPath.setAttribute('d', WORLD.map(w => `M${px(w[2]).toFixed(1)} ${py(w[1]).toFixed(1)}h0`).join(''));
  setVB();
}
function dots() {
  if (!built) return;
  dotLayer.replaceChildren(...shown().filter(a => a.lat != null).map(a => { const c = node('circle', { class: 'c', cx: px(a.lon).toFixed(2), cy: py(a.lat).toFixed(2), r: 1, fill: col(a.kind), tabindex: 0, style: `animation-delay:${(Math.random() * -2.6).toFixed(2)}s`, 'data-id': a.id, role: 'button', 'aria-label': `${a.name}, ${a.city}` }); return c; }));
  setVB();
}
function setVB() {
  vb.w = Math.max(GEO.W / 40, Math.min(GEO.W, vb.w)); vb.h = vb.w * GEO.H / GEO.W;
  vb.x = Math.max(-vb.w / 2, Math.min(GEO.W - vb.w / 2, vb.x)); vb.y = Math.max(-vb.h / 2, Math.min(GEO.H - vb.h / 2, vb.y));
  svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  cancelAnimationFrame(raf); raf = requestAnimationFrame(afterMove);
}
function afterMove() {
  const k = GEO.W / vb.w, r = Math.min(6, 2.6 + k * .5) / (svg.getScreenCTM()?.a || 1);
  for (const c of dotLayer.children) c.setAttribute('r', r.toFixed(3));
  me.setAttribute('r', (r * 1.3).toFixed(3));
  worldPath.style.strokeWidth = Math.min(4, 1.6 + k * .25) + 'px';
  worldPath.style.display = $('world-toggle').checked ? '' : 'none';
  const inside = (lat, lon) => { const x = px(lon), y = py(lat); return x >= vb.x && x <= vb.x + vb.w && y >= vb.y && y <= vb.y + vb.h; };
  const here = shown().filter(a => a.lat != null && inside(a.lat, a.lon)).sort((x, y) => x.name.localeCompare(y.name));
  const w = $('world-toggle').checked ? WORLD.filter(p => inside(p[1], p[2])).length : 0;
  $('inview-title').textContent = `In view: ${here.length} on the wall${w ? `, ${w.toLocaleString()} on Wikidata` : ''}`;
  $('inview').innerHTML = here.slice(0, 80).map(a => `<li><button type="button" data-id="${esc(a.id)}"><i class="dot" style="background:${col(a.kind)}"></i>${esc(a.name)}<span>${esc(a.city)}</span></button></li>`).join('') || '<li class="empty">Zoom out or move the map.</li>';
}
const toSvg = (cx, cy) => { const m = svg.getScreenCTM().inverse(); return { x: m.a * cx + m.c * cy + m.e, y: m.b * cx + m.d * cy + m.f }; };
function zoomAt(f, cx, cy) {
  const p = cx == null ? { x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 } : toSvg(cx, cy);
  const w = Math.max(GEO.W / 40, Math.min(GEO.W, vb.w / f)), s = w / vb.w;
  vb = { x: p.x - (p.x - vb.x) * s, y: p.y - (p.y - vb.y) * s, w }; setVB();
}
function fly(x, y, w, done) {
  const from = { ...vb }, to = { x: x - w / 2, y: y - w * GEO.H / GEO.W / 2, w }, t0 = performance.now(), D = calm() ? 0 : 900;
  const step = t => { const k = D ? Math.min(1, (t - t0) / D) : 1, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    vb = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e }; setVB();
    if (k < 1) requestAnimationFrame(step); else done?.(); };
  requestAnimationFrame(step);
}
const focus = (a, done) => fly(px(a.lon), py(a.lat), GEO.W / 8, done);
const toMap = () => { if (state.view !== 'map') { history.pushState(null, '', '#map'); route(); } };
$('surprise').onclick = () => {
  const l = shown().filter(a => a.lat != null), pool = l.length ? l : A.filter(a => a.lat != null), a = pool[Math.random() * pool.length | 0];
  if ($('detail').open) $('detail').close();
  toMap(); fly(GEO.W / 2, GEO.H / 2, GEO.W * .7); setTimeout(() => focus(a, () => detail(a.id)), calm() ? 0 : 350);
};
$('passport').onclick = passport;
const km = (la1, lo1, la2, lo2) => { const r = Math.PI / 180, h = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
$('near').onclick = () => {
  const say = h => { $('pop').innerHTML = h; $('pop').hidden = false; };
  if (!navigator.geolocation) return say('This browser cannot share your location.');
  $('near').disabled = true; say('Finding you…');
  navigator.geolocation.getCurrentPosition(p => {
    $('near').disabled = false;
    const { latitude: lat, longitude: lon } = p.coords;
    const near = A.filter(a => a.lat != null && !a.approx).map(a => [a, km(lat, lon, a.lat, a.lon)]).filter(x => x[1] < 100).sort((x, y) => x[1] - y[1]);
    const w = WORLD.filter(x => km(lat, lon, x[1], x[2]) < 100).length;
    me.setAttribute('cx', px(lon)); me.setAttribute('cy', py(lat)); me.style.display = '';
    fly(px(lon), py(lat), GEO.W / 30);
    say(near.length ? `<b>${near.length} museum${near.length > 1 ? 's' : ''} on the wall within 100 km${w ? `, and ${w.toLocaleString()} on Wikidata` : ''}</b>${near.slice(0, 5).map(([a, d]) => `<br><button type="button" class="lnk" data-id="${esc(a.id)}">${esc(a.name)}</button> · ${Math.round(d)} km`).join('')}`
      : `<b>No museum on the wall within 100 km yet${w ? `, but ${w.toLocaleString()} on Wikidata` : ''}.</b><br>Know one? Add it on Wikidata or GitHub.`);
    if (near.length) confetti();
  }, () => { $('near').disabled = false; say('Location was not shared, so the map cannot find you.'); }, { timeout: 15000, maximumAge: 600000 });
};
const ptrs = new Map(); let moved = 0, pinch = 0;
svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.pow(1.0018, -e.deltaY), e.clientX, e.clientY); }, { passive: false });
svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; pinch = 0; svg.classList.add('drag'); });
svg.addEventListener('pointermove', e => {
  const last = ptrs.get(e.pointerId); if (!last) return;
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [c, d] = [...ptrs.values()], d1 = Math.hypot(c.x - d.x, c.y - d.y);
    if (d0) zoomAt(d1 / d0, (c.x + d.x) / 2, (c.y + d.y) / 2); moved += 10; pinch = 1; return;
  }
  const s = 1 / (svg.getScreenCTM()?.a || 1); vb.x -= (e.clientX - last.x) * s; vb.y -= (e.clientY - last.y) * s;
  moved += Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); setVB();
});
const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) svg.classList.remove('drag'); };
svg.addEventListener('pointerup', e => {
  up(e); if (moved > 6 || pinch) return;
  const hit = document.elementFromPoint(e.clientX, e.clientY), id = hit?.dataset?.id; if (id) return detail(id);
  if (!$('world-toggle').checked || !WORLD.length) return ($('pop').hidden = true);
  const p = toSvg(e.clientX, e.clientY), tol = 12 / (svg.getScreenCTM()?.a || 1);
  let best = null, bd = tol * tol;
  for (const w of WORLD) { const dx = px(w[2]) - p.x, dy = py(w[1]) - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = w; } }
  $('pop').hidden = !best;
  if (best) $('pop').innerHTML = `<b>${esc(best[0])}</b><br>${esc(best[3] || '')} · ${esc(KINDS[best[5]] || 'Museum')} · from Wikidata<br><a href="https://www.wikidata.org/wiki/${esc(best[4])}">Open on Wikidata ›</a>`;
});
svg.addEventListener('pointercancel', up);
svg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.id) detail(e.target.dataset.id); });
$('zin').onclick = () => zoomAt(1.6); $('zout').onclick = () => zoomAt(1 / 1.6); $('zreset').onclick = () => { vb = { x: 0, y: 0, w: GEO.W }; setVB(); };
$('world-toggle').onchange = afterMove;
new ResizeObserver(() => built && afterMove()).observe($('mapwrap'));

/* ---- routing and events ---- */
function render() { chips(); wall(); events(); dots(); }
function route() {
  const h = location.hash.slice(1) || 'wall', open = h.startsWith('a-') && h.slice(2);
  state.view = ['wall', 'map', 'events', 'about'].includes(h) ? h : state.view;
  for (const v of ['wall', 'map', 'events', 'about']) $(v).hidden = v !== state.view;
  for (const a of document.querySelectorAll('.tabs a')) a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + state.view);
  $('kinds').hidden = state.view === 'about';
  if (state.view === 'map' && !built) { buildMap(); dots(); }
  if (state.view === 'map') afterMove();
  if (open) detail(open); else if ($('detail').open) $('detail').close();
}
document.addEventListener('click', e => {
  if (e.target.closest('#shuffle')) { shuffle(DECK); wall(); return; }
  const k = e.target.closest('.fchip'); if (k) { state.kind = k.dataset.k; render(); return; }
  const f = e.target.closest('[data-focus]'); if (f) { $('detail').close(); const a = byId[f.dataset.focus]; setTimeout(() => { if (!built) { buildMap(); dots(); } focus(a); }, 0); return; }
  const b = e.target.closest('button[data-id]'); if (b) { if (state.view === 'map' && b.closest('.inview')) focus(byId[b.dataset.id]); detail(b.dataset.id); }
});
$('q').addEventListener('input', e => { state.q = e.target.value.trim().toLowerCase(); render(); });
$('detail').addEventListener('click', e => { if (e.target === $('detail')) $('detail').close(); });
addEventListener('hashchange', route);
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

Promise.all([fetch('data/museums.json').then(r => r.json()), fetch('data/world-museums.json').then(r => r.ok ? r.json() : { museums: [] }).catch(() => ({ museums: [] })), fetch('data/logos.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))]).then(([wallData, world, logos]) => {
  LOGOS = logos;
  A = wallData.museums.map(a => ({ ...a, events: a.events || [] })); DAYS = wallData.days || []; WORLD = world.museums || [];
  byId = Object.fromEntries(A.map(a => [a.id, a])); DECK = shuffle(A.filter(a => a.treasure)); savePass();
  $('n-wall').textContent = A.length; $('n-countries').textContent = new Set(A.map(a => a.country)).size;
  $('n-world').textContent = WORLD.length ? `${WORLD.length.toLocaleString()} as of ${world.retrieved}` : 'filled in by the weekly refresh';
  $('world-toggle').parentElement.hidden = !WORLD.length;
  $('map-note').textContent = `Coloured dots are the ${A.filter(a => a.lat != null).length} museums on the wall. ${WORLD.length ? `Grey dots are the ${WORLD.length.toLocaleString()} museums on Wikidata with a location.` : 'A grey layer with every museum on Wikidata appears after the weekly refresh.'} Scroll or pinch to zoom, drag to move, tap a dot to open it.`;
  $('loading').hidden = true; render(); route();
}).catch(() => { $('loading').textContent = 'Could not load the museums. Check your connection and reload.'; });

const swap = document.querySelector('.swap');
setInterval(() => { swap.classList.add('out'); setTimeout(() => { swap.textContent = swap.textContent === 'Wall' ? 'World' : 'Wall'; swap.classList.remove('out'); }, 250); }, 3500);
// On phones the brand row scrolls away and the tabs and chips stay pinned.
const pin = () => { document.querySelector('.fbar').style.top = matchMedia('(max-width: 760px)').matches ? -(document.querySelector('.brand').offsetHeight + 6) + 'px' : ''; };
addEventListener('resize', pin); pin();
if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
