import { CFG, esc, fullName, safeUrl } from './util.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

let world = null;      // loaded lazily
let worldLoading = null;

/* ----------------------------- boring mode ----------------------------- */
function a(url, label) {
  const u = safeUrl(url);
  return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(label || url)}</a>` : esc(label || '');
}

const TABS = {
  About() {
    const m = CFG.me || {};
    const links = Object.entries(m.links || {}).filter(([, v]) => v)
      .map(([k, v]) => a(v, k[0].toUpperCase() + k.slice(1))).join(' · ');
    return `<section>
      ${m.photo ? `<img class="b-photo" src="${esc(m.photo)}" alt="Photo of ${esc(fullName())}">` : ''}
      <h2>About me</h2>
      <p>${esc(m.presentation)}</p>
      <dl class="facts">
        <dt>Name</dt><dd>${esc(m.name)}</dd>
        <dt>Surname</dt><dd>${esc(m.surname)}</dd>
        <dt>Email</dt><dd>${a('mailto:' + m.email, m.email)}</dd>
        <dt>Affiliation</dt><dd>${a(m.affiliationUrl, m.affiliation)}</dd>
        <dt>Status</dt><dd>${esc(m.workingStatus)}</dd>
        <dt>Location</dt><dd>${esc(m.location)}</dd>
        ${links ? `<dt>Links</dt><dd>${links}</dd>` : ''}
      </dl>
      ${CFG.family ? `<h3>${esc(CFG.family.title || 'Family')}</h3><p>${esc(CFG.family.message)}</p>` : ''}
    </section>`;
  },
  Studies() {
    const g = CFG.graduation;
    return `<section><h2>Studies</h2>
      ${(CFG.studies || []).map(s => `<div class="b-item">
        <h3>${esc(s.degree)}</h3>
        <div class="meta">${esc(s.institution)} · ${esc(s.years)}${s.grade ? ' · ' + esc(s.grade) : ''}</div>
        <p>${esc(s.description)}</p></div>`).join('')}
      ${g ? `<h3>Graduation</h3><p>${esc(g.degree)}, ${esc(g.institution)}, ${esc(g.date)}</p>` : ''}
      ${CFG.cv?.file ? `<p><a href="${esc(CFG.cv.file)}" download>Download my CV (PDF)</a></p>` : ''}
    </section>`;
  },
  Projects() {
    return `<section><h2>Projects</h2>
      ${(CFG.projects || []).map(p => `<div class="b-item">
        <h3>${p.url ? a(p.url, p.name) : esc(p.name)}</h3>
        <div class="meta">${esc(p.status || '')}${p.tags?.length ? ' · ' + p.tags.map(esc).join(', ') : ''}</div>
        <p>${esc(p.description)}</p></div>`).join('')}
    </section>`;
  },
  Knowledge() {
    return `<section><h2>Knowledge</h2>
      ${(CFG.knowledge || []).map(k => `<div class="b-item"><h3>${esc(k.area)}</h3><p>${k.items.map(esc).join(' · ')}</p></div>`).join('')}
    </section>`;
  },
  Interests() {
    const r = CFG.interests?.running, w = CFG.interests?.woodworking, mu = CFG.interests?.music, astro = CFG.interests?.astronomy;
    return `<section><h2>Personal interests</h2>
      ${r ? `<div class="b-item"><h3>Running</h3><div class="meta">${esc(r.team)}</div><p>${esc(r.description)}</p>
        <p>${Object.entries(r.pb || {}).map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join(' · ')}</p>
        <p>${a(r.strava, 'Strava profile')}</p></div>` : ''}
      ${w ? `<div class="b-item"><h3>Woodworking</h3><p>${esc(w.description)}</p>
        ${w.projects?.length ? `<p>${w.projects.map(esc).join(' · ')}</p>` : ''}</div>` : ''}
      ${mu ? `<div class="b-item"><h3>Live sound mixing</h3><p>${esc(mu.description)}</p></div>` : ''}
      ${astro ? `<div class="b-item"><h3>Astronomy</h3><p>${esc(astro.description)}</p>
        ${astro.favourites?.length ? `<p>${astro.favourites.map(esc).join(' · ')}</p>` : ''}</div>` : ''}
    </section>`;
  },
  Contact() {
    const m = CFG.me || {};
    return `<section><h2>Contact</h2>
      <p>Email: ${a('mailto:' + m.email, m.email)}</p>
      ${Object.entries(m.links || {}).filter(([, v]) => v).map(([k, v]) => `<p>${esc(k)}: ${a(v)}</p>`).join('')}
    </section>`;
  }
};

let boringBuilt = false;
function buildBoring() {
  if (boringBuilt) return;
  boringBuilt = true;
  $('b-name').textContent = fullName();
  $('b-status').textContent = [CFG.me?.workingStatus, CFG.me?.affiliation].filter(Boolean).join(' · ');
  const nav = document.querySelector('.b-tabs');
  const content = $('b-content');
  const show = name => {
    content.innerHTML = TABS[name]();
    nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  };
  Object.keys(TABS).forEach(name => {
    const b = document.createElement('button');
    b.textContent = name; b.dataset.tab = name; b.setAttribute('role', 'tab');
    b.onclick = () => show(name);
    nav.appendChild(b);
  });
  show('About');
  document.querySelector('.b-footer').innerHTML =
    `© ${new Date().getFullYear()} ${esc(fullName())} · Built from scratch with <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> (MIT) and the help of <a href="https://claude.ai" target="_blank" rel="noopener">Claude</a>`;
}

/* ----------------------------- mode switching ----------------------------- */
function showBoring() {
  buildBoring();
  $('fun').hidden = true;
  $('boring').hidden = false;
  document.documentElement.classList.add('boring-mode');
  world?.pause();
  if (location.hash !== '#boring') history.replaceState(null, '', '#boring');
  window.scrollTo(0, 0);
}

async function showFun() {
  if (!hasWebGL2()) { $('nowebgl').hidden = false; return showBoring(); }
  $('boring').hidden = true;
  $('fun').hidden = false;
  document.documentElement.classList.remove('boring-mode');
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (world) { world.resume(); return; }
  $('intro').hidden = false;
  await loadWorld();
}

function loadWorld() {
  if (worldLoading) return worldLoading;
  $('loading').hidden = false;
  $('btn-enter').disabled = true;
  worldLoading = import('./world.js').then(mod => {
    world = mod.createWorld($('canvas-wrap'), { isTouch, theme: currentTheme(), onSlow: () => { $('slow-banner').hidden = false; } });
    $('loading').hidden = true;
    $('btn-enter').disabled = false;
    return world;
  }).catch(err => {
    console.error(err);
    $('nowebgl').hidden = false;
    $('nowebgl').textContent = '3D mode failed to start on this device, so here is the boring one.';
    showBoring();
  });
  return worldLoading;
}

/* ----------------------------- theme ----------------------------- */
function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; }
function setTheme(t, manual) {
  document.documentElement.setAttribute('data-theme', t);
  if (manual) try { sessionStorage.setItem('theme', t); } catch {}
  document.querySelectorAll('.theme-btn').forEach(b => { b.textContent = t === 'dark' ? '☀️' : '🌙'; });
  world?.setTheme(t);
}
document.querySelectorAll('.theme-btn').forEach(b => b.onclick = () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true));
setTheme(currentTheme());

$('tb-name').textContent = fullName();
$('intro-name').textContent = CFG.me?.name || '';
$('btn-boring').onclick = showBoring;
$('slow-boring').onclick = () => { $('slow-banner').hidden = true; showBoring(); };
$('slow-keep').onclick = () => { $('slow-banner').hidden = true; };
$('btn-boring2').onclick = showBoring;
$('btn-fun').onclick = showFun;
$('btn-enter').onclick = () => { $('intro').hidden = true; world?.start(); };
$('btn-help').onclick = () => { $('intro').hidden = false; $('btn-enter').textContent = 'Back inside'; world?.pause(true); };

if (location.hash === '#boring' || !hasWebGL2()) {
  if (!hasWebGL2()) $('nowebgl').hidden = false;
  showBoring();
} else {
  showFun();
}
