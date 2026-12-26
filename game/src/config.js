// LENTERA SENJA — konfigurasi dunia: ukuran peta, pulau, misi, warna senja.
// Semua angka di sini adalah data; logika permainan ada di main.js.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 4400;
export const WORLD_H = 3100;
export const WALK_SPEED = 265;
export const SAIL_SPEED = 355;

// Palet senja festival: ungu dalam, oranye menyala, emas lampion.
export const PAL = {
  seaDeep: '#141b4d', seaMid: '#1d2a6e', sand: '#f2c078', sandDark: '#d99a52',
  grass: '#1e6b57', plaza: '#8a5a44', plazaLight: '#a9714f', wood: '#7a4a2b',
  gold: '#ffc93c', goldSoft: '#ffe29a', orange: '#ff8c42', red: '#e8452c',
  cream: '#fff3d6', ink: '#1d1033',
  panel: 'rgba(24,12,52,0.88)', panelEdge: '#ffb347',
};

export const LANTERN_COLORS = ['#ffb347', '#ff8c42', '#ffd93c', '#ff5d5d', '#ff7eb6', '#ffe29a'];
export const WALL_COLORS = ['#f2d5a0', '#eda06b', '#e58aa5', '#8fc7ae', '#93a8dd', '#ecd27a', '#c49bd8'];
export const ROOF_COLORS = ['#c0392b', '#e67e22', '#8e44ad', '#16a085', '#d35400', '#b03a5b', '#2e6da4'];

// Tujuh pulau kepulauan. dockAngle = arah dermaga dari tengah pulau (radian).
export const ISLANDS = [
  { name: 'PELABUHAN LENTERA', sub: 'Kota utama festival', x: 950, y: 1450, rx: 560, ry: 430,
    dockAngle: 1.25, landmark: 'tower', houses: 17, stalls: 8, npcs: 13, grass: '#1e6b57', accent: '#ffb347' },
  { name: 'PASAR MALAM REMPAH', sub: 'Kios, rempah & jajanan', x: 2250, y: 820, rx: 470, ry: 370,
    dockAngle: 1.9, landmark: 'arch', houses: 11, stalls: 14, npcs: 15, grass: '#256b4a', accent: '#ff8c42' },
  { name: 'MERCUSUAR BINTANG', sub: 'Cahaya penuntun pelaut', x: 3550, y: 620, rx: 360, ry: 300,
    dockAngle: 2.4, landmark: 'lighthouse', houses: 7, stalls: 3, npcs: 6, grass: '#1d5f63', accent: '#ffe29a' },
  { name: 'GUNUNG API TIDUR', sub: 'Kawah hangat, desa tenang', x: 3450, y: 1900, rx: 500, ry: 410,
    dockAngle: 3.6, landmark: 'volcano', houses: 10, stalls: 4, npcs: 8, grass: '#3d6b3a', accent: '#ff6b35' },
  { name: 'KUIL BULAN', sub: 'Pagoda & taman lampion', x: 2050, y: 2350, rx: 440, ry: 360,
    dockAngle: -1.2, landmark: 'temple', houses: 9, stalls: 4, npcs: 9, grass: '#1e6355', accent: '#c3b2ff' },
  { name: 'TELUK KORAL', sub: 'Air jernih, koral menyala', x: 680, y: 2620, rx: 370, ry: 300,
    dockAngle: -0.5, landmark: 'coral', houses: 8, stalls: 4, npcs: 7, grass: '#1a6b6b', accent: '#ff7eb6' },
  { name: 'PULAU PELANGI SENJA', sub: 'Rumah warna-warni', x: 3680, y: 2820, rx: 390, ry: 300,
    dockAngle: 3.9, landmark: 'rainbow', houses: 12, stalls: 5, npcs: 9, grass: '#2a7a52', accent: '#ffd93c' },
];

// Enam misi antar barang berurutan; tujuan satu misi adalah awal misi berikutnya.
export const MISSIONS = [
  { from: 0, to: 1, item: 'Peti Rempah Wangi', title: 'Rempah untuk Pasar Malam', reward: 120 },
  { from: 1, to: 4, item: 'Gulungan Sutra Emas', title: 'Sutra untuk Kuil Bulan', reward: 160 },
  { from: 4, to: 5, item: 'Lampion Kaca Biru', title: 'Lampion untuk Teluk Koral', reward: 150 },
  { from: 5, to: 3, item: 'Kerang Bernyanyi', title: 'Kerang untuk Desa Gunung', reward: 210 },
  { from: 3, to: 2, item: 'Minyak Lampu Bintang', title: 'Minyak untuk Mercusuar', reward: 240 },
  { from: 2, to: 6, item: 'Pita Pelangi Senja', title: 'Pita Terakhir Festival', reward: 320 },
];

export const NPC_NAMES = [
  'Bu Sari', 'Pak Darto', 'Nia', 'Raka', 'Mbah Wiryo', 'Sinta', 'Bima', 'Laras',
  'Joko', 'Ayu', 'Dedi', 'Rina', 'Tono', 'Wulan', 'Eko', 'Putri',
];

// Pembuat angka acak ber-seed (mulberry32): seed sama, dunia sama persis.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function dist(ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

// Selisih sudut terpendek dari a ke b, hasil dalam -PI..PI.
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}
