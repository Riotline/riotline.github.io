/* ---------- The wall ----------
   On a wide screen the six sources are tabs and one panel shows on the large screen.
   On anything narrower the links are ordinary links and every panel is visible. */

const wide = matchMedia('(min-width: 1100px)'); // keep in step with the same width in style.css
const sources = [...document.querySelectorAll('.source')];
const panelOf = source => document.querySelector(source.getAttribute('href'));
const sourceFor = hash => sources.find(s => s.getAttribute('href') === hash);
let current = sources[0];

function cut(source) {
  current = source;
  for (const s of sources) {
    const on = s === source;
    panelOf(s).classList.toggle('on', on);
    s.classList.toggle('on', on);
    if (wide.matches) {
      s.setAttribute('aria-selected', on);
      s.tabIndex = on ? 0 : -1;
    }
  }
}

// A cut the visitor asked for: also goes in the address bar, so back and forward work.
function take(source) {
  if (source !== current) history.pushState(null, '', source.getAttribute('href'));
  cut(source);
  scrollTo(0, 0);
}

// Tab roles only make sense while the wall is showing.
function setUp() {
  const list = document.querySelector('.sources');
  if (wide.matches) { list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Screens'); }
  else { list.removeAttribute('role'); list.removeAttribute('aria-label'); }
  sources.forEach((s, i) => {
    const panel = panelOf(s);
    if (wide.matches) {
      s.setAttribute('role', 'tab');
      s.setAttribute('aria-controls', panel.id);
      s.setAttribute('aria-keyshortcuts', i + 1);
      panel.setAttribute('role', 'tabpanel');
      panel.querySelectorAll('img').forEach(img => { img.loading = 'eager'; }); // so a cut never shows a gap
    } else {
      for (const a of ['role', 'aria-controls', 'aria-keyshortcuts', 'aria-selected', 'tabindex']) s.removeAttribute(a);
      panel.removeAttribute('role');
    }
  });
  cut(current);
}

document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  const source = link && sourceFor(link.getAttribute('href'));
  if (!source || !wide.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  take(source);
  source.focus({ preventScroll: true });
});

document.addEventListener('keydown', e => {
  if (!wide.matches || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input, select, textarea')) return;
  if (sources[e.key - 1] && scrollY < innerHeight / 2) { // not from down in the list
    take(sources[e.key - 1]);
    if (e.target.closest('.wall')) current.focus({ preventScroll: true }); // focus follows, if it was in the wall
    return;
  }
  if (!e.target.closest('.source')) return;
  const i = sources.indexOf(current), n = sources.length;
  const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1, ' ': i }[e.key]; // Space would scroll the page
  if (to === undefined) return;
  e.preventDefault();
  take(sources[(to + n) % n]);
  current.focus();
});

addEventListener('popstate', () => {
  const source = location.hash ? sourceFor(location.hash) : sources[0];
  if (source) cut(source);
});

// The browser drops focus on back and forward. If it was in the wall, put it on the current tab.
let inWall = false;
document.addEventListener('focusin', e => { inWall = !!e.target.closest('.wall'); });
addEventListener('hashchange', () => { if (inWall && wide.matches) current.focus({ preventScroll: true }); });

current = sourceFor(location.hash) || current;
wide.addEventListener('change', setUp);
setUp();


/* ---------- The production list ---------- */

const all = window.PRODUCTIONS || [];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-09-12", "2026-09-13" -> "12 to 13 Sep 2026". Either date can be just a month or a year.
function dates(start, end) {
  const parts = date => { const [y, m, d] = date.split('-'); return { y, m: months[m - 1], d: d && String(+d) }; };
  const write = p => [p.d, p.m, p.y].filter(Boolean).join(' ');
  const a = parts(start);
  if (!end || end === start) return write(a);
  const b = parts(end);
  if (a.y === b.y) {
    if (a.m === b.m && a.d) delete a.m;
    if (a.m || a.d) delete a.y;
  }
  return write(a) + ' to ' + write(b);
}

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const where = p => p.format.replace('In-Person', 'In person') + ', ' + p.region.split(',')[0];

function row(p) {
  const tr = make('tr');
  const name = make('th', p.event);
  name.scope = 'row';
  const y = p.start.slice(0, 4), full = dates(p.start, p.end);
  const date = full === y ? '' : full.replace(' ' + y, ''); // the year is in the strip above
  tr.append(make('td', date, 'date'), name, make('td', p.roles.join(', '), 'roles'),
    make('td', p.games.join(', '), 'extra'), make('td', p.team, 'extra'), make('td', where(p), 'where'));
  return tr;
}

const table = document.querySelector('#productions table');
const form = document.querySelector('.filters');
const { role, year, find } = form.elements;

function show() {
  const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
  const found = all.filter(p => {
    const text = [dates(p.start, p.end), p.event, p.organiser, p.team, p.region, p.format, p.category, ...p.games, ...p.roles].join(' ').toLowerCase();
    return (!role.value || p.roles.includes(role.value))
      && (!year.value || (p.start.slice(0, 4) <= year.value && (p.end || p.start).slice(0, 4) >= year.value))
      && words.every(w => text.includes(w));
  });
  table.querySelectorAll('tbody').forEach(b => b.remove());
  for (const y of new Set(found.map(p => p.start.slice(0, 4)))) {
    const body = make('tbody'), head = make('tr', '', 'year'), cell = make('th', y);
    cell.colSpan = 6;
    cell.scope = 'rowgroup';
    head.append(cell);
    body.append(head, ...found.filter(p => p.start.startsWith(y)).map(row));
    table.append(body);
  }
  table.hidden = !found.length;
  form.querySelector('button').hidden = !(role.value || year.value || find.value);
  form.querySelector('.showing').textContent =
    !found.length ? 'Nothing in the list matches that.' :
    found.length === all.length ? `Showing all ${all.length}.` : `Showing ${found.length} of ${all.length}.`;
}

if (all.length) {
  const tally = {};
  all.flatMap(p => p.roles).forEach(r => { tally[r] = (tally[r] || 0) + 1; });
  Object.keys(tally).sort((a, b) => tally[b] - tally[a]).forEach(r => role.add(new Option(`${r} (${tally[r]})`, r)));
  new Set(all.map(p => p.start.slice(0, 4))).forEach(y => year.add(new Option(y, y)));

  const counts = {
    total: all.length,
    producer: all.filter(p => p.roles.includes('Producer')).length,
    inPerson: all.filter(p => p.format === 'In-Person').length,
    terms: all.filter(p => /^UNSW (Contenders Cup|Casual League)/.test(p.event)).length,
  };
  document.querySelectorAll('[data-count]').forEach(n => { n.textContent = counts[n.dataset.count]; });

  document.getElementById('latest-name').textContent = all[0].event;
  document.getElementById('latest-date').textContent = `${dates(all[0].start, all[0].end)}. ${all[0].roles.join(', ')}`;

  form.addEventListener('input', show);
  form.addEventListener('reset', () => setTimeout(() => { show(); role.focus(); }));
  form.addEventListener('submit', e => e.preventDefault());
  form.hidden = false;
  show();
  addEventListener('pageshow', show); // coming back to the page, the browser refills the form after this has run
}
