// Shared interface pieces: loading screen, slide-in panels, map markers, the sound switch.
import * as THREE from 'three';
import { GRAPHICS_MODES, readGraphicsMode, writeGraphicsMode } from '../core/stage.js';
import { sound } from '../core/audio.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function el(tag, attrs = {}, html = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  if (html) node.innerHTML = html;
  return node;
}
export const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- Loading screen -------------------------------------------------------------
// Shows real progress: the stage reports one tick per build step of the scene.
export function createLoader(root) {
  const fill = $('.bar-fill', root), pct = $('.loader-pct', root), label = $('.loader-label', root);
  const shownAt = performance.now();
  return {
    show(text) { root.classList.remove('done'); if (text) label.textContent = text; fill.style.transform = 'scaleX(0)'; pct.textContent = '0%'; },
    progress(f, text) {
      fill.style.transform = `scaleX(${f.toFixed(3)})`;
      pct.textContent = Math.round(f * 100) + '%';
      if (text) label.textContent = text;
      root.setAttribute('aria-valuenow', Math.round(f * 100));
    },
    async done(minimum = 700) {
      const wait = minimum - (performance.now() - shownAt);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      root.classList.add('done');
    },
  };
}

// --- Sound -----------------------------------------------------------------------
// Music, ambience and the small interface sounds all live in js/core/audio.js (off until the visitor turns them on).
// sfx.init(button) · sfx.scene(sceneDefinition) · sfx.play('hover' | 'select' | 'open') · sfx.step()
export { sound as sfx };

// --- Panels ---------------------------------------------------------------------
// Any element with [data-panel="id"] opens <section class="panel" id="panel-id">. Esc closes.
export function initPanels({ onChange } = {}) {
  const scrim = $('.scrim');
  let current = null, lastFocus = null;
  const api = {
    get current() { return current; },
    open(id) {
      const panel = document.getElementById('panel-' + id);
      if (!panel) return;
      if (current === id) return api.close();
      if (current) document.getElementById('panel-' + current)?.classList.remove('open');
      else lastFocus = document.activeElement;
      current = id;
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      scrim?.classList.add('on');
      $$('[data-panel]').forEach((b) => b.classList.toggle('on', b.dataset.panel === id));
      setTimeout(() => $('.panel-close', panel)?.focus({ preventScroll: true }), 80);
      sound.play('open');
      onChange?.(id);
    },
    close() {
      if (!current) return;
      const panel = document.getElementById('panel-' + current);
      panel?.classList.remove('open');
      panel?.setAttribute('aria-hidden', 'true');
      scrim?.classList.remove('on');
      $$('[data-panel]').forEach((b) => b.classList.remove('on'));
      current = null;
      lastFocus?.focus?.({ preventScroll: true });
      onChange?.(null);
    },
  };
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-panel]');
    if (opener) { e.preventDefault(); api.open(opener.dataset.panel); return; }
    if (e.target.closest('.panel-close')) api.close();
  });
  scrim?.addEventListener('click', api.close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) { e.stopPropagation(); api.close(); } }, true);
  return api;
}

// --- Markers --------------------------------------------------------------------
// DOM labels pinned to 3D positions (map landmarks, scene hotspots).
export class Markers {
  constructor(root, stage) { this.root = root; this.stage = stage; this.items = []; this._s = {}; }
  clear() { this.items.forEach((m) => m.el.remove()); this.items = []; }
  add({ position, html, className = '', color = null, title = '', onClick, onHover }) {
    const node = el('button', { class: 'marker off ' + className, type: 'button', title, style: color ? `--c:${color}` : null }, html);
    if (onClick) node.addEventListener('click', onClick);
    if (onHover) { node.addEventListener('pointerenter', () => onHover(true)); node.addEventListener('pointerleave', () => onHover(false)); node.addEventListener('focus', () => onHover(true)); node.addEventListener('blur', () => onHover(false)); }
    this.root.appendChild(node);
    const item = { el: node, position: position.isVector3 ? position : new THREE.Vector3(...position) };
    this.items.push(item);
    return item;
  }
  update() {
    for (const m of this.items) {
      const s = this.stage.toScreen(m.position, this._s);
      m.el.classList.toggle('off', !s.visible);
      if (s.visible) m.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -50%)`;
    }
  }
}

// --- Colour grade overlay ---------------------------------------------------------
// A scene's atmosphere.grade = { color, opacity } tints the whole picture (cheap "LUT").
export function applyGrade(def, stage) {
  const node = $('.fx-grade');
  if (!node) return;
  const g = def?.atmosphere?.grade;
  if (stage?.post) { node.style.opacity = 0; return; } // the glow pass applies the grade inside the 3D picture
  node.style.backgroundColor = g?.color ?? 'transparent';
  node.style.opacity = g ? g.opacity * 0.5 : 0;        // lighter machines: a plain tint, no blend layer
}

// --- Graphics switch + notices --------------------------------------------------
// Auto adapts to the visitor's machine; Low is the lightest; High never reduces detail.
export function toast(html, { key } = {}) {
  try { if (key && sessionStorage.getItem(key)) return; if (key) sessionStorage.setItem(key, '1'); } catch { /* private mode */ }
  const node = el('div', { class: 'toast', role: 'status' }, `<span>${html}</span><button type="button">OK</button>`);
  $('button', node).addEventListener('click', () => node.remove());
  document.body.append(node);
  setTimeout(() => node.remove(), 16000);
}
export function initGraphics(stage) {
  const host = $('.copyright');
  const mode = readGraphicsMode();
  if (host && !$('.gfx-btn', host)) {
    const btn = el('button', { type: 'button', class: 'gfx-btn', title: 'Graphics quality. Auto adjusts to your computer, Low is the lightest, High never reduces detail. Click to change.' }, `Graphics: <b>${esc(mode)}</b>`);
    btn.addEventListener('click', () => {
      writeGraphicsMode(GRAPHICS_MODES[(GRAPHICS_MODES.indexOf(mode) + 1) % GRAPHICS_MODES.length]);
      location.reload();
    });
    host.prepend(btn);
  }
  if (stage?.software && stage.lowPower) {
    document.body.classList.add('lite');
    toast('This browser is drawing 3D without a graphics card (software rendering), so the scenes run in a lighter mode. Turning on hardware acceleration in the browser settings usually fixes it.', { key: 'hs-soft-note' });
  }
}

// --- Walk mode (first person) -----------------------------------------------------
// Adds the Walk button, the on-screen hints and the touch stick; the walking itself is js/core/walk.js.
export function initWalk(stage, { onChange } = {}) {
  const tools = $('.hud-tools'), hints = $('.hud-bottom .hints');
  if (!stage || !tools || $('#btn-walk')) return null;
  const btn = el('button', { type: 'button', class: 'hud-tool', id: 'btn-walk', 'aria-pressed': 'false', title: 'Walk through the scene at eye level (F)' }, 'Walk <span class="key">F</span>');
  tools.prepend(btn);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const tip = el('div', { class: 'walk-tip', hidden: true });
  const cross = el('div', { class: 'walk-cross', hidden: true });
  const stick = el('div', { class: 'walk-stick', hidden: true }, '<i></i>');
  document.body.append(tip, cross, stick);
  const orbitHints = hints ? hints.innerHTML : '';
  const walkHints = coarse
    ? '<span><span class="key">Left thumb</span> Move</span><span><span class="key">Right thumb</span> Look</span>'
    : '<span><span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> Move</span><span><span class="key">Mouse</span> Look</span><span><span class="key">Shift</span> Run</span><span><span class="key">Esc</span> Free the mouse</span><span><span class="key">F</span> Leave</span>';
  const paintTip = () => {
    const w = stage.walker;
    tip.hidden = !w.active || w.locked || coarse;
    tip.textContent = 'Click the scene to look around';
    cross.hidden = !w.active || !w.locked;
  };
  stage.hooks.onWalk = (on) => {
    document.body.classList.toggle('walking', on);
    btn.setAttribute('aria-pressed', on);
    btn.innerHTML = on ? 'Leave walk <span class="key">F</span>' : 'Walk <span class="key">F</span>';
    if (hints) hints.innerHTML = on ? walkHints : orbitHints;
    stick.hidden = true;
    paintTip();
    onChange?.(on);
  };
  stage.hooks.onWalkLock = paintTip;
  stage.hooks.onFootstep = (side, running) => sound.step(side, running);
  stage.hooks.onWalkStick = (x, y, dx = 0, dy = 0) => {
    stick.hidden = x === null;
    if (x === null) return;
    stick.style.transform = `translate(${x}px, ${y}px)`;
    stick.firstChild.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const toggle = () => {
    const w = stage.walker;
    if (w.active) return w.exit();
    if (!w.enter()) return toast(w.available ? 'There is nowhere to stand in this scene yet.' : 'This scene can only be viewed from outside.');
    if (!coarse) { try { stage.renderer.domElement.requestPointerLock()?.catch?.(() => {}); } catch { /* the first click will do it */ } }
  };
  btn.addEventListener('click', () => { btn.blur(); toggle(); });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape' && stage.walker.active && !stage.walker.locked) stage.walker.exit();
  });
  return { toggle };
}
