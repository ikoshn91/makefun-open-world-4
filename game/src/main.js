// LENTERA SENJA — logika permainan utama.
// Berjalan di pulau, naik perahu di dermaga, berlayar mengikuti rute emas,
// dan antar barang ke enam pulau tujuan selama festival senja.

import {
  LANTERN_COLORS, MISSIONS, SAIL_SPEED, VIEW_H, VIEW_W, WALK_SPEED,
  WORLD_H, WORLD_W, angleDelta, clamp, dist, makeRng,
} from './config.js';
import { buildWorld, islandAt, islandFrac } from './world.js';
import { drawScene, drawTargetArrow, makeFirework } from './render.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('layar');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
const shotName = params.get('shot');
const world = buildWorld(seed);
const rng = makeRng(seed * 104729 + 17);
const audio = createAudio();
const home = world.islands[0];

const state = {
  time: 0, mode: 'walk', shot: null, mapOpen: false,
  bigTitle: true, titleAge: 0, missionIdx: 0, coins: 0, carrying: true,
  prompt: '', toast: '', toastSub: '', toastT: 0,
  fireworks: [], moveTarget: null,
  player: { x: home.plaza.x, y: home.plaza.y + 150, vx: 0, vy: 0, face: 1, moving: false },
  boat: { x: home.dock.x, y: home.dock.y, angle: home.dockAngle, moving: false },
  cam: { x: home.x, y: home.y + 60, zoom: 0.92 },
};

const input = createInput(canvas, {
  onFirstGesture() { if (!state.shot) audio.ensure(); },
});
if (shotName && ['cover', 'sail', 'market', 'map'].includes(shotName)) {
  applyShot(state, world, shotName);
}

let fireworkTimer = 1.4;
let stepTimer = 0;
let splashTimer = 0;

// Jarak titik ke ruas garis, untuk memeriksa papan dermaga.
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const f = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * f, ay + dy * f);
}

// Pemain hanya boleh berdiri di daratan atau di papan dermaga.
function canStand(x, y) {
  if (islandAt(world, x, y)) return true;
  return world.islands.some((isle) =>
    distToSegment(x, y, isle.dock.shoreX, isle.dock.shoreY, isle.dock.x, isle.dock.y) < 44);
}

// Perahu tidak boleh menabrak pulau, kecuali mendekati dermaga.
function canSail(x, y) {
  if (x < 70 || y < 70 || x > WORLD_W - 70 || y > WORLD_H - 70) return false;
  return world.islands.every((isle) =>
    islandFrac(isle, x, y) >= 0.93 || dist(x, y, isle.dock.x, isle.dock.y) <= 165);
}

function nearestDock(x, y, maxDist) {
  let best = null; let bestDist = maxDist;
  for (const isle of world.islands) {
    const d = dist(x, y, isle.dock.x, isle.dock.y);
    if (d < bestDist) { best = isle; bestDist = d; }
  }
  return best;
}

function showToast(text, sub = '') {
  state.toast = text; state.toastSub = sub; state.toastT = 3.6;
}

function celebrate(x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    state.fireworks.push(makeFirework(
      rng, x + (rng() - 0.5) * 760, y - 260 - rng() * 260,
      LANTERN_COLORS[Math.floor(rng() * LANTERN_COLORS.length)], -i * 0.28,
    ));
  }
  audio.firework();
}

function completeMission(isle) {
  const mission = MISSIONS[state.missionIdx];
  state.coins += mission.reward;
  state.missionIdx++;
  state.carrying = state.missionIdx < MISSIONS.length;
  audio.coin();
  celebrate(isle.plaza.x, isle.plaza.y, 7);
  if (state.missionIdx >= MISSIONS.length) {
    showToast('★ FESTIVAL LENGKAP! ★',
      `Semua 6 misi selesai — total ${state.coins} koin. Kamu bintang Lentera Senja!`);
  } else {
    const next = MISSIONS[state.missionIdx];
    showToast(`MISI SELESAI! +${mission.reward} koin`,
      `Berikutnya: antar ${next.item} ke ${world.islands[next.to].name}`);
  }
}

function boardBoat() {
  state.mode = 'sail'; state.moveTarget = null;
  state.player.x = state.boat.x; state.player.y = state.boat.y;
  audio.board(); audio.splash();
  showToast('BERLAYAR!', 'Ikuti rute emas putus-putus menuju pulau tujuan');
}

function disembark(isle) {
  state.mode = 'walk'; state.moveTarget = null;
  state.player.x = isle.dock.shoreX - Math.cos(isle.dockAngle) * 70;
  state.player.y = isle.dock.shoreY - Math.sin(isle.dockAngle) * 70;
  state.player.moving = false;
  audio.board();
  if (state.missionIdx < MISSIONS.length && MISSIONS[state.missionIdx].to === isle.index) {
    completeMission(isle);
  } else {
    showToast(isle.name, isle.sub);
  }
}

function tryInteract() {
  if (state.mode === 'walk') {
    if (dist(state.player.x, state.player.y, state.boat.x, state.boat.y) < 240) boardBoat();
  } else {
    const isle = nearestDock(state.boat.x, state.boat.y, 190);
    if (isle) disembark(isle);
  }
}

function handleClick(click) {
  state.bigTitle = false;
  if (state.mapOpen) { state.mapOpen = false; return; }
  const target = {
    x: (click.x - VIEW_W / 2) / state.cam.zoom + state.cam.x,
    y: (click.y - VIEW_H / 2) / state.cam.zoom + state.cam.y,
  };
  // Klik perahu untuk naik; klik dermaga untuk turun.
  if (state.mode === 'walk' &&
      dist(target.x, target.y, state.boat.x, state.boat.y) < 150 &&
      dist(state.player.x, state.player.y, state.boat.x, state.boat.y) < 260) {
    boardBoat(); return;
  }
  if (state.mode === 'sail') {
    const isle = nearestDock(state.boat.x, state.boat.y, 200);
    if (isle && dist(target.x, target.y, isle.dock.x, isle.dock.y) < 170) {
      disembark(isle); return;
    }
  }
  state.moveTarget = target;
}

function updatePrompt() {
  state.prompt = '';
  if (state.mode === 'walk') {
    if (dist(state.player.x, state.player.y, state.boat.x, state.boat.y) < 240) {
      state.prompt = 'Tekan E / klik perahu untuk berlayar';
    }
  } else {
    const isle = nearestDock(state.boat.x, state.boat.y, 190);
    if (isle) {
      const isTarget = state.missionIdx < MISSIONS.length &&
        MISSIONS[state.missionIdx].to === isle.index;
      state.prompt = isTarget
        ? `Tekan E untuk turun & antar barang di ${isle.name}`
        : `Tekan E untuk turun di ${isle.name}`;
    }
  }
}

function update(dt) {
  state.time += dt;
  state.titleAge += dt;
  if (state.titleAge > 10) state.bigTitle = false;
  if (state.toastT > 0) state.toastT -= dt;
  audio.update(dt);
  if (input.takeMapToggle()) state.mapOpen = !state.mapOpen;
  if (input.takeInteract() && !state.mapOpen) tryInteract();
  for (const click of input.takeClicks()) handleClick(click);
  if (state.mapOpen) return;

  // Arah gerak dari papan ketik, atau menuju titik klik.
  let mx = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
  let my = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
  const focus = state.mode === 'sail' ? state.boat : state.player;
  if (mx !== 0 || my !== 0) {
    state.moveTarget = null; state.bigTitle = false;
  } else if (state.moveTarget) {
    const dx = state.moveTarget.x - focus.x;
    const dy = state.moveTarget.y - focus.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) state.moveTarget = null;
    else { mx = dx / d; my = dy / d; }
  }
  const mag = Math.hypot(mx, my);
  if (mag > 0) { mx /= mag; my /= mag; }

  if (state.mode === 'walk') {
    const p = state.player;
    p.vx = mx * WALK_SPEED; p.vy = my * WALK_SPEED;
    p.moving = mag > 0;
    if (mx !== 0) p.face = mx > 0 ? 1 : -1;
    // Gerak per sumbu supaya pemain meluncur di sepanjang pantai.
    const nx = p.x + p.vx * dt;
    if (canStand(nx, p.y)) p.x = nx;
    const ny = p.y + p.vy * dt;
    if (canStand(p.x, ny)) p.y = ny;
    if (p.moving) {
      stepTimer -= dt;
      if (stepTimer <= 0) { stepTimer = 0.34; audio.step(); }
    }
  } else {
    const b = state.boat;
    b.moving = mag > 0;
    if (b.moving) {
      const desired = Math.atan2(my, mx);
      b.angle += angleDelta(b.angle, desired) * Math.min(1, dt * 3.4);
      const nx = b.x + mx * SAIL_SPEED * dt;
      const ny = b.y + my * SAIL_SPEED * dt;
      if (canSail(nx, ny)) { b.x = nx; b.y = ny; }
      else if (canSail(nx, b.y)) b.x = nx;
      else if (canSail(b.x, ny)) b.y = ny;
      state.player.x = b.x; state.player.y = b.y;
      splashTimer -= dt;
      if (splashTimer <= 0) { splashTimer = 0.85; audio.splash(); }
    }
  }

  // Kamera mengikuti pemain/perahu; zoom berbeda di darat dan di laut.
  const zoomTarget = state.mode === 'sail' ? 0.86 : 1.0;
  const follow = 1 - Math.pow(0.0015, dt);
  state.cam.x += (focus.x - state.cam.x) * follow;
  state.cam.y += (focus.y - 40 - state.cam.y) * follow;
  state.cam.zoom += (zoomTarget - state.cam.zoom) * Math.min(1, dt * 2.2);
  state.cam.x = clamp(state.cam.x, 320, WORLD_W - 320);
  state.cam.y = clamp(state.cam.y, 260, WORLD_H - 260);

  // Kembang api festival sesekali meledak di langit dekat kamera.
  fireworkTimer -= dt;
  if (fireworkTimer <= 0) {
    fireworkTimer = 2.1 + rng() * 2.2;
    state.fireworks.push(makeFirework(
      rng, state.cam.x + (rng() - 0.5) * 1100, state.cam.y - 320 - rng() * 180,
      LANTERN_COLORS[Math.floor(rng() * LANTERN_COLORS.length)], 0,
    ));
  }
  for (const fw of state.fireworks) fw.age += dt;
  state.fireworks = state.fireworks.filter((fw) => fw.age < fw.rise + fw.life);
  updatePrompt();
}

function render() {
  drawScene(ctx, state, world);
  drawTargetArrow(ctx, state, world);
  drawHud(ctx, state, world);
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.04, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.shot) update(dt); // mode potret membekukan waktu
  render();
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
