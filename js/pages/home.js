// Home page: the world map behind a game-style main menu.
import { Stage, webglAvailable } from '../core/stage.js';
import world from '../scenes/world.js';
import { COURSES, courseById } from '../data/courses.js';
import { $, $$, el, esc, createLoader, initPanels, Markers, sfx, applyGrade, initGraphics, initWalk } from '../ui/chrome.js';

const body = document.body;
const loader = createLoader($('#loader'));
$('#year').textContent = new Date().getFullYear();
sfx.init($('#btn-sfx'));

// --- course list in the Courses panel ---------------------------------------------
$('#quests').append(...COURSES.map((c) => el('a', { class: 'quest', href: c.href, style: `--c:${c.color}`, 'data-course': c.id }, `
  <span class="glyph" lang="zh">${esc(c.glyph)}</span>
  <div><span class="label where">${esc(c.landmark)}</span><h3>${esc(c.title)}</h3></div>
  <span class="go">Enter ▸</span>
  <p>${esc(c.tagline)}</p>`)));

// --- panels, menu, keyboard ---------------------------------------------------------
const panels = initPanels({ onChange: (id) => { body.classList.toggle('panel-open', !!id); if (id && document.pointerLockElement) document.exitPointerLock(); if (id) select(null); layout(); } });
const setExploring = (on) => { body.classList.toggle('exploring', on); layout(); };
// keep the scene clear of whatever interface is on screen: slide it right of the title, left of an open panel
function layout() {
  if (!stage) return;
  const wide = innerWidth > 900;
  if (panels.current) stage.setViewShift(wide ? -0.16 : 0, 0);
  else if (stage.walker.active) stage.setViewShift(0, 0);
  else if (body.classList.contains('exploring')) stage.setViewShift(0, selected ? -0.05 : 0);
  else stage.setViewShift(wide ? 0.17 : 0, wide ? 0 : -0.16);
}
addEventListener('resize', () => layout());
$('#btn-explore').addEventListener('click', () => setExploring(true));
$('#btn-menu').addEventListener('click', () => { setExploring(false); select(null); });

const menuItems = $$('.menu-item');
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 5) return panels.open(['profile', 'courses', 'research', 'education', 'contact'][n - 1]);
  if (e.key === 'm' || e.key === 'M') return setExploring(!body.classList.contains('exploring'));
  if (e.key === 'Enter' && selected && !panels.current && !e.target.closest('button, a')) return void (location.href = courseById(selected).href);
  if (e.key === 'Escape') { if (selected) select(null); else if (!stage?.walker.active) setExploring(false); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !panels.current && !body.classList.contains('exploring')) {
    e.preventDefault();
    const i = menuItems.indexOf(document.activeElement);
    menuItems[(i + (e.key === 'ArrowDown' ? 1 : -1) + menuItems.length) % menuItems.length].focus();
  }
});

// --- contact form -> mail draft ------------------------------------------------------
$('#contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = `Message from ${f.get('name')} via huaqingshi.net`;
  const text = `${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`;
  location.href = `mailto:hshi@loyno.edu?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
});

// --- the 3D world ----------------------------------------------------------------------
let stage = null, markers = null, landmarks = [], selected = null;
const card = $('#place-card');

function select(id, { fly = true } = {}) {
  if (id === selected) return;
  selected = id;
  for (const l of landmarks) { l.marker.userData.setActive(l.id === id); l.dom.el.classList.toggle('on', l.id === id); }
  if (!id) { card.classList.remove('on'); layout(); if (fly && !stage?.walker.active) stage?.resetView(); return; }
  const c = courseById(id), l = landmarks.find((x) => x.id === id);
  card.style.setProperty('--c', c.color);
  $('.glyph', card).textContent = c.glyph;
  $('.place-where', card).textContent = c.landmark;
  $('.place-title', card).textContent = c.title;
  $('.place-text', card).textContent = c.tagline;
  $('.place-go', card).href = c.href;
  card.classList.add('on');
  setExploring(true);
  layout();
  if (fly && stage && !stage.walker.active) { stage.controls.autoRotate = false; stage.flyTo({ ...l.focus, duration: 1.8 }); }
}
$('#place-close').addEventListener('click', () => select(null));
$('#btn-reset').addEventListener('click', () => { select(null, { fly: false }); if (stage?.walker.active) stage.walker.respawn(); else stage?.resetView(); });
// "locate" a course from the panel list with Shift+click (plain click follows the link)
$('#quests').addEventListener('click', (e) => {
  const q = e.target.closest('.quest');
  if (q && e.shiftKey && stage) { e.preventDefault(); panels.close(); select(q.dataset.course); }
});

async function boot() {
  if (!webglAvailable()) throw new Error('WebGL is not available');
  stage = new Stage($('#stage'), {
    onProgress: (f, label) => loader.progress(f, label),
    onFrame: () => markers?.update(),
  });
  window.__stage = stage;
  layout();
  stage._applyShift(null);
  await stage.load(world);
  sfx.scene(world);
  applyGrade(world, stage);
  initGraphics(stage);
  initWalk(stage, { onChange: (on) => { if (on) { select(null, { fly: false }); setExploring(true); } layout(); } });

  // DOM labels over the landmark beacons
  markers = new Markers($('#markers'), stage);
  landmarks = stage.ctx.state.landmarks.map((l) => {
    const c = courseById(l.id);
    const dom = markers.add({
      position: l.label, color: c.color, title: c.title,
      html: `<i></i><span>${esc(c.landmark)}</span><small>${esc(c.short)}</small>`,
      onClick: () => select(l.id),
      onHover: (on) => { if (selected !== l.id) l.marker.userData.setActive(on); },
    });
    return { ...l, dom };
  });

  // clicking a beacon in the 3D view works too
  const canvas = stage.renderer.domElement;
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || stage.walker.active || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // it was a drag (or you are on foot)
    const hit = stage.pick(e, landmarks.map((l) => l.hit));
    if (hit) select(landmarks.find((l) => l.hit === hit.object).id);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons || stage.walker.active) return;
    canvas.style.cursor = stage.pick(e, landmarks.map((l) => l.hit)) ? 'pointer' : '';
  });
  stage.controls.addEventListener('start', () => { if (!panels.current) setExploring(true); });
}

boot().catch((err) => {
  console.warn('3D world unavailable:', err);
  body.classList.add('no-webgl');
}).finally(async () => {
  await loader.done();
  window.__ready = true;
});
