// LENTERA SENJA — pembangunan dunia yang deterministik dari seed.
// Rumah, kios, pohon, lampion, warga, dan perahu lalu lintas dibuat sekali;
// posisi bergerak (warga, perahu, burung) dihitung dari waktu saat digambar.

import {
  ISLANDS, LANTERN_COLORS, NPC_NAMES, ROOF_COLORS, WALL_COLORS,
  WORLD_H, WORLD_W, dist, makeRng, pick,
} from './config.js';

function ellipsePoint(isle, angle, frac) {
  return {
    x: isle.x + Math.cos(angle) * isle.rx * frac,
    y: isle.y + Math.sin(angle) * isle.ry * frac,
  };
}

// Jarak ternormalisasi titik ke tengah pulau (1 = garis pantai).
export function islandFrac(isle, x, y) {
  const dx = (x - isle.x) / isle.rx;
  const dy = (y - isle.y) / isle.ry;
  return Math.sqrt(dx * dx + dy * dy);
}

export function islandAt(world, x, y) {
  for (const isle of world.islands) {
    if (islandFrac(isle, x, y) <= 1) return isle;
  }
  return null;
}

// Bangunan tidak boleh menumpuk: coba beberapa posisi, ambil yang cukup jauh.
function scatter(rng, isle, placed, minGap, fracLo, fracHi) {
  for (let tries = 0; tries < 40; tries++) {
    const p = ellipsePoint(isle, rng() * Math.PI * 2, fracLo + rng() * (fracHi - fracLo));
    if (placed.every((q) => dist(p.x, p.y, q.x, q.y) >= minGap)) return p;
  }
  return null;
}

function buildIsland(rng, def, index) {
  const isle = { ...def, index };
  const shore = ellipsePoint(isle, isle.dockAngle, 0.98);
  isle.dock = {
    x: shore.x + Math.cos(isle.dockAngle) * 120,
    y: shore.y + Math.sin(isle.dockAngle) * 120,
    shoreX: shore.x, shoreY: shore.y, angle: isle.dockAngle,
  };
  isle.plaza = { x: isle.x, y: isle.y + 30, r: Math.min(isle.rx, isle.ry) * 0.34 };

  const placed = [{ x: isle.plaza.x, y: isle.plaza.y }];
  isle.houses = [];
  for (let i = 0; i < def.houses; i++) {
    const p = scatter(rng, isle, placed, 152, 0.42, 0.86);
    if (!p) continue;
    placed.push(p);
    isle.houses.push({
      x: p.x, y: p.y, w: 98 + rng() * 54, h: 80 + rng() * 44,
      wall: pick(rng, WALL_COLORS), roof: pick(rng, ROOF_COLORS),
      seed: rng(), floors: rng() < 0.4 ? 2 : 1,
    });
  }

  // Kios mengelilingi alun-alun supaya pasar terasa padat.
  isle.stalls = [];
  for (let i = 0; i < def.stalls; i++) {
    const angle = (i / Math.max(1, def.stalls)) * Math.PI * 2 + rng() * 0.35;
    const ring = isle.plaza.r + 60 + rng() * 48;
    const p = {
      x: isle.plaza.x + Math.cos(angle) * ring * 1.18,
      y: isle.plaza.y + Math.sin(angle) * ring * 0.92,
    };
    if (islandFrac(isle, p.x, p.y) > 0.94) continue;
    isle.stalls.push({
      x: p.x, y: p.y, w: 88 + rng() * 30,
      c1: pick(rng, LANTERN_COLORS), c2: pick(rng, ROOF_COLORS),
      goods: pick(rng, ['#ff8c42', '#ffd93c', '#ff5d8f', '#7be495', '#c39bff']),
      seed: rng(),
    });
  }

  isle.trees = [];
  const treeCount = 15 + Math.floor(rng() * 9);
  for (let i = 0; i < treeCount; i++) {
    const p = scatter(rng, isle, placed, 66, 0.3, 0.95);
    if (p) isle.trees.push({ x: p.x, y: p.y, s: 0.62 + rng() * 0.52, palm: rng() < 0.45, seed: rng() });
  }

  // Tiang lampion di sekeliling alun-alun dan sepanjang jalan ke dermaga.
  isle.poles = [];
  const poleCount = 12;
  for (let i = 0; i < poleCount; i++) {
    const angle = (i / poleCount) * Math.PI * 2;
    isle.poles.push({
      x: isle.plaza.x + Math.cos(angle) * (isle.plaza.r + 14) * 1.2,
      y: isle.plaza.y + Math.sin(angle) * (isle.plaza.r + 14) * 0.95,
    });
  }
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    isle.poles.push({
      x: isle.plaza.x + (isle.dock.shoreX - isle.plaza.x) * t + (i % 2 ? 34 : -34),
      y: isle.plaza.y + (isle.dock.shoreY - isle.plaza.y) * t,
    });
  }
  // Rentengan lampion dari tiang ke tiang berikutnya mengelilingi alun-alun.
  isle.strings = [];
  for (let i = 0; i < poleCount; i++) {
    isle.strings.push([isle.poles[i], isle.poles[(i + 1) % poleCount]]);
  }

  // Lampion lepas di darat dan di sepanjang dermaga.
  isle.lanterns = [];
  for (let i = 0; i < 34; i++) {
    const p = scatter(rng, isle, [], 0, 0.12, 0.97);
    if (p) {
      isle.lanterns.push({
        x: p.x, y: p.y, r: 6.5 + rng() * 5,
        color: pick(rng, LANTERN_COLORS), phase: rng() * Math.PI * 2,
      });
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    isle.lanterns.push({
      x: isle.dock.shoreX + (isle.dock.x - isle.dock.shoreX) * t + (i % 2 ? 30 : -30),
      y: isle.dock.shoreY + (isle.dock.y - isle.dock.shoreY) * t,
      r: 10, color: pick(rng, LANTERN_COLORS), phase: rng() * Math.PI * 2,
    });
  }

  // Warga berjalan bolak-balik antara dua titik di pulau.
  isle.npcs = [];
  for (let i = 0; i < def.npcs; i++) {
    const a = scatter(rng, isle, [], 0, 0.15, 0.8) || { x: isle.x, y: isle.y };
    const b = scatter(rng, isle, [], 0, 0.15, 0.85) || { x: isle.x + 80, y: isle.y };
    isle.npcs.push({
      ax: a.x, ay: a.y, bx: b.x, by: b.y,
      speed: 0.035 + rng() * 0.045, phase: rng(),
      name: NPC_NAMES[(index * 5 + i) % NPC_NAMES.length],
      shirt: pick(rng, ['#e8452c', '#16a085', '#f39c12', '#8e44ad', '#2e6da4', '#d35400', '#27ae60']),
      skin: pick(rng, ['#f2c79b', '#e0a878', '#c68642', '#8d5524']),
      carry: rng() < 0.5 ? 'crate' : 'lantern', hat: rng() < 0.55,
    });
  }

  // Peti, tong, batu pantai, dan bunga penabur.
  isle.crates = [];
  for (let i = 0; i < 14; i++) {
    const base = i < 7 ? { x: isle.dock.shoreX, y: isle.dock.shoreY } : isle.plaza;
    isle.crates.push({
      x: base.x + (rng() - 0.5) * 210, y: base.y + (rng() - 0.5) * 130,
      s: 20 + rng() * 16, barrel: rng() < 0.45, rot: rng() * 0.7 - 0.35,
    });
  }
  isle.rocks = [];
  for (let i = 0; i < 12; i++) {
    const p = ellipsePoint(isle, rng() * Math.PI * 2, 0.82 + rng() * 0.16);
    isle.rocks.push({ x: p.x, y: p.y, s: 14 + rng() * 26, seed: rng() });
  }
  isle.flowers = [];
  for (let i = 0; i < 90; i++) {
    const p = scatter(rng, isle, [], 0, 0.08, 0.96);
    if (p) isle.flowers.push({ x: p.x, y: p.y, color: pick(rng, ['#ffd93c', '#ff7eb6', '#ffffff', '#ff8c42']) });
  }
  return isle;
}

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const islands = ISLANDS.map((def, i) => buildIsland(rng, def, i));

  // Kilau pantulan cahaya di permukaan laut: garis-garis emas pendek.
  const streaks = [];
  for (let i = 0; i < 1400; i++) {
    streaks.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      len: 16 + rng() * 54, phase: rng() * Math.PI * 2, warm: rng(),
    });
  }
  // Bintang yang mulai muncul, berkelip di laut gelap.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 0.8 + rng() * 1.9, phase: rng() * Math.PI * 2 });
  }
  // Lampion terapung yang hanyut perlahan di antara pulau.
  const floatLanterns = [];
  for (let i = 0; i < 230; i++) {
    const x = rng() * WORLD_W; const y = rng() * WORLD_H;
    if (islands.some((isle) => islandFrac(isle, x, y) < 1.06)) continue;
    floatLanterns.push({
      x, y, r: 6 + rng() * 6, color: pick(rng, LANTERN_COLORS),
      phase: rng() * Math.PI * 2, drift: 4 + rng() * 9,
    });
  }
  // Perahu lalu lintas berlampion yang mengitari pulau-pulau.
  const traffic = [];
  for (let i = 0; i < 11; i++) {
    const isle = islands[i % islands.length];
    traffic.push({
      cx: isle.x, cy: isle.y,
      rx: isle.rx + 190 + rng() * 170, ry: isle.ry + 170 + rng() * 150,
      speed: (0.016 + rng() * 0.02) * (rng() < 0.5 ? 1 : -1),
      phase: rng() * Math.PI * 2, color: pick(rng, LANTERN_COLORS),
      sail: pick(rng, ['#fff3d6', '#ffd9c2', '#cfe8ff', '#ffe3ee']),
    });
  }
  // Kawanan burung senja yang melintas.
  const birds = [];
  for (let i = 0; i < 26; i++) {
    birds.push({
      off: rng() * 320, lane: rng() * WORLD_H,
      speed: 26 + rng() * 30, phase: rng() * Math.PI * 2, s: 0.7 + rng() * 0.7,
    });
  }
  return { islands, streaks, stars, floatLanterns, traffic, birds, seed };
}

// Posisi warga pada waktu t: berjalan dari A ke B lalu kembali.
export function npcPos(npc, t) {
  const cycle = (t * npc.speed + npc.phase) % 2;
  const f = cycle < 1 ? cycle : 2 - cycle;
  const ease = f * f * (3 - 2 * f);
  return {
    x: npc.ax + (npc.bx - npc.ax) * ease,
    y: npc.ay + (npc.by - npc.ay) * ease,
    face: (npc.bx - npc.ax) * (cycle < 1 ? 1 : -1) >= 0 ? 1 : -1,
  };
}

// Posisi perahu lalu lintas pada waktu t.
export function trafficPos(boat, t) {
  const a = boat.phase + t * boat.speed;
  const dir = boat.speed >= 0 ? 1 : -1;
  return {
    x: boat.cx + Math.cos(a) * boat.rx,
    y: boat.cy + Math.sin(a) * boat.ry,
    angle: Math.atan2(Math.cos(a) * boat.ry * dir, -Math.sin(a) * boat.rx * dir),
  };
}
