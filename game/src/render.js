// LENTERA SENJA — penggambar adegan: laut senja, pulau, bangunan, lampion,
// kembang api, perahu, dan tokoh. Semua kanvas 2D, tanpa aset luar.

import { LANTERN_COLORS, MISSIONS, PAL, VIEW_H, VIEW_W, clamp, dist } from './config.js';
import { npcPos, trafficPos } from './world.js';

// Sprite cahaya lembut, dibuat sekali per warna lalu dipakai berulang.
const glowCache = new Map();
function glowSprite(color) {
  let sprite = glowCache.get(color);
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = 128; sprite.height = 128;
  const g = sprite.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, color + '99');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  glowCache.set(color, sprite);
  return sprite;
}

export function drawGlow(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glowSprite(color), x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr); ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr); ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr); ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr); ctx.closePath();
}

export function pill(ctx, x, y, w, h, fill, edge) {
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (edge) { ctx.lineWidth = 2; ctx.strokeStyle = edge; ctx.stroke(); }
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}

function inView(view, x, y, margin = 220) {
  return x > view.left - margin && x < view.right + margin &&
    y > view.top - margin && y < view.bottom + margin;
}

// Garis pantai bergelombang halus supaya pulau tidak tampak seperti piring.
function blobPath(ctx, isle, scale, dy = 0) {
  const phase = isle.index * 1.73 + 0.6;
  ctx.beginPath();
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const wobble = 1 + 0.042 * Math.sin(3 * a + phase) + 0.028 * Math.sin(7 * a + phase * 2.1);
    const x = isle.x + Math.cos(a) * isle.rx * scale * wobble;
    const y = isle.y + dy + Math.sin(a) * isle.ry * scale * wobble;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// Satu lampion menyala: halo cahaya, badan lonjong bergaris, titik api.
export function drawLantern(ctx, x, y, r, color, t, phase = 0) {
  const flicker = 0.92 + 0.12 * Math.sin(t * 3.1 + phase);
  drawGlow(ctx, x, y, r * 3.9 * flicker, color, 0.34);
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,10,0.55)';
  ctx.lineWidth = Math.max(1, r * 0.12);
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(f) * r * 0.82 + r * 0.14, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.34, r * 0.46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a3b12';
  ctx.fillRect(-r * 0.34, -r - 3, r * 0.68, 4);
  ctx.fillRect(-r * 0.34, r - 1, r * 0.68, 4);
  ctx.restore();
}

// Rentengan lampion melengkung di antara dua titik.
function drawLanternString(ctx, a, b, t, seedPhase) {
  const sag = Math.min(58, dist(a.x, a.y, b.x, b.y) * 0.15);
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2 + sag * 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,10,40,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(midX, midY, b.x, b.y); ctx.stroke();
  const count = Math.max(3, Math.floor(dist(a.x, a.y, b.x, b.y) / 64));
  for (let i = 1; i < count; i++) {
    const f = i / count;
    const x = (1 - f) * (1 - f) * a.x + 2 * (1 - f) * f * midX + f * f * b.x;
    const y = (1 - f) * (1 - f) * a.y + 2 * (1 - f) * f * midY + f * f * b.y;
    const color = LANTERN_COLORS[(i + Math.floor(seedPhase * 7)) % LANTERN_COLORS.length];
    drawLantern(ctx, x, y + 13, 8.8, color, t, seedPhase + i * 1.7);
  }
  ctx.restore();
}

// Tokoh manusia tampak depan: kaki melangkah, baju, kepala, topi, bawaan.
export function drawPerson(ctx, x, y, s, opts, t) {
  const face = opts.face || 1;
  const step = opts.moving ? Math.sin(t * 11 + (opts.phase || 0)) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * face, s);
  ellipse(ctx, 0, 2, 20, 6, 'rgba(10,6,30,0.4)');
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -22); ctx.lineTo(-4 + step * 9, -2);
  ctx.moveTo(5, -22); ctx.lineTo(5 - step * 9, -2);
  ctx.stroke();
  if (opts.carry === 'crate') {
    ctx.fillStyle = '#9a6633'; ctx.fillRect(-25, -57, 18, 25);
    ctx.strokeStyle = '#6e451f'; ctx.lineWidth = 2.4;
    ctx.strokeRect(-25, -57, 18, 25);
    ctx.beginPath(); ctx.moveTo(-25, -45); ctx.lineTo(-7, -45); ctx.stroke();
  }
  roundRectPath(ctx, -14, -52, 28, 34, 9);
  ctx.fillStyle = opts.shirt; ctx.fill();
  ctx.save(); roundRectPath(ctx, -14, -52, 28, 34, 9); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(-14, -30); ctx.lineTo(14, -48); ctx.lineTo(14, -38); ctx.lineTo(-14, -20);
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.strokeStyle = opts.skin; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-12, -46); ctx.lineTo(-19, -28 + step * 4);
  ctx.moveTo(12, -46); ctx.lineTo(20, -30 - step * 4);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -64, 13, 0, Math.PI * 2);
  ctx.fillStyle = opts.skin; ctx.fill();
  ctx.fillStyle = '#241432';
  ctx.beginPath(); ctx.arc(4.5, -66, 1.9, 0, Math.PI * 2);
  ctx.arc(-3.5, -66, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a4b2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0.5, -60, 4.5, 0.25, Math.PI - 0.6); ctx.stroke();
  if (opts.hat) {
    ctx.beginPath(); ctx.ellipse(0, -74, 21, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e8b64c'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, -75, 11, Math.PI, 0);
    ctx.fillStyle = '#f2cd72'; ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, -68, 13.4, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(13, -68); ctx.closePath();
    ctx.fillStyle = opts.bandana || '#2b1a3d'; ctx.fill();
    if (opts.bandana) { ctx.fillStyle = opts.bandana; ctx.fillRect(-14, -72, 28, 6); }
  }
  ctx.restore();
  if (opts.carry === 'lantern') {
    drawLantern(ctx, x + 24 * s * face, y - 24 * s, 9 * s, '#ffb347', t, opts.phase || 0);
  }
}

// Perahu layar besar berlampion. angle = arah haluan.
export function drawBoat(ctx, x, y, angle, s, opts, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(s, s);
  ellipse(ctx, 0, 16, 108, 24, 'rgba(8,10,44,0.45)');
  if (opts.wake) {
    ctx.strokeStyle = 'rgba(255,220,150,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-96 - i * 34, 8, 26 + i * 14, 9 + i * 5, 0, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-104, -6);
  ctx.quadraticCurveTo(-70, 34, 6, 38);
  ctx.quadraticCurveTo(78, 34, 112, -14);
  ctx.quadraticCurveTo(70, 2, 0, 4);
  ctx.quadraticCurveTo(-70, 2, -104, -6);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -14, 0, 40);
  hull.addColorStop(0, '#a9714f'); hull.addColorStop(0.45, '#7a4a2b');
  hull.addColorStop(1, '#4e2c17');
  ctx.fillStyle = hull; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-104, -6);
  ctx.quadraticCurveTo(0, 10, 112, -14); ctx.stroke();
  ellipse(ctx, 0, 2, 82, 15, '#c98d54');
  ctx.fillStyle = '#9a6633';
  ctx.fillRect(-72, -18, 26, 22); ctx.fillRect(-44, -13, 20, 17);
  ctx.strokeStyle = '#6e451f'; ctx.lineWidth = 2.4;
  ctx.strokeRect(-72, -18, 26, 22); ctx.strokeRect(-44, -13, 20, 17);
  ellipse(ctx, 58, -6, 11, 13, '#8a5a33');
  ctx.strokeStyle = '#57331d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(2, -148); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -142);
  ctx.quadraticCurveTo(76, -96, 62, -22);
  ctx.quadraticCurveTo(30, -34, 6, -30);
  ctx.closePath();
  ctx.fillStyle = opts.sail || PAL.cream; ctx.fill();
  ctx.strokeStyle = 'rgba(160,90,40,0.6)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(34, -82, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#e8452c'; ctx.fill();
  ctx.beginPath(); ctx.arc(34, -82, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb347'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -136);
  ctx.quadraticCurveTo(-52, -96, -44, -34);
  ctx.quadraticCurveTo(-22, -42, -4, -40);
  ctx.closePath();
  ctx.fillStyle = '#ffd9c2'; ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -148);
  ctx.lineTo(38, -140 + Math.sin(t * 5) * 3);
  ctx.lineTo(2, -130);
  ctx.closePath(); ctx.fillStyle = PAL.red; ctx.fill();
  ctx.restore();
  const cos = Math.cos(angle); const sin = Math.sin(angle);
  const pt = (lx, ly) => ({ x: x + (lx * cos - ly * sin) * s, y: y + (lx * sin + ly * cos) * s });
  drawLanternString(ctx, pt(104, -18), pt(2, -146), t, 0.3);
  drawLanternString(ctx, pt(2, -146), pt(-98, -12), t, 0.8);
  drawLantern(ctx, pt(112, -22).x, pt(112, -22).y, 11 * s, '#ffd93c', t, 1.2);
  drawLantern(ctx, pt(-104, -16).x, pt(-104, -16).y, 11 * s, '#ff8c42', t, 2.4);
  if (opts.label) {
    ctx.save();
    ctx.font = '900 21px Verdana, Arial, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(opts.label).width + 30;
    pill(ctx, x - w / 2, y + 52 * s, w, 32, 'rgba(24,12,52,0.85)', PAL.gold);
    ctx.fillStyle = PAL.goldSoft;
    ctx.fillText(opts.label, x, y + 52 * s + 23);
    ctx.restore();
  }
}

function drawHouse(ctx, house, t) {
  const { x, y, w, h } = house;
  ellipse(ctx, x + 8, y + 6, w * 0.58, 15, 'rgba(8,20,26,0.35)');
  roundRectPath(ctx, x - w / 2, y - h * 0.62, w, h * 0.62, 7);
  ctx.fillStyle = house.wall; ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,20,0.45)'; ctx.lineWidth = 2.4; ctx.stroke();
  if (house.floors > 1) {
    ctx.strokeStyle = 'rgba(120,70,40,0.5)';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 4, y - h * 0.34); ctx.lineTo(x + w / 2 - 4, y - h * 0.34);
    ctx.stroke();
  }
  const cols = Math.max(2, Math.floor(w / 34));
  for (let r = 0; r < house.floors; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === house.floors - 1 && c === Math.floor(cols / 2)) continue;
      const wx = x - w / 2 + (c + 0.5) * (w / cols) - 9;
      const wy = y - h * 0.56 + r * h * 0.27;
      ctx.fillStyle = '#ffd93c'; ctx.fillRect(wx, wy, 18, 22);
      ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.2;
      ctx.strokeRect(wx, wy, 18, 22);
      ctx.beginPath(); ctx.moveTo(wx + 9, wy); ctx.lineTo(wx + 9, wy + 22); ctx.stroke();
    }
  }
  roundRectPath(ctx, x - 13, y - 40, 26, 40, 10);
  ctx.fillStyle = '#6e451f'; ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x + 7, y - 20, 2.6, 0, Math.PI * 2); ctx.fill();
  drawLantern(ctx, x + w / 2 - 8, y - 46, 8.5, '#ffb347', t, house.seed * 9);
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 16, y - h * 0.6);
  ctx.lineTo(x, y - h * 1.14);
  ctx.lineTo(x + w / 2 + 16, y - h * 0.6);
  ctx.closePath();
  ctx.fillStyle = house.roof; ctx.fill();
  ctx.strokeStyle = 'rgba(40,14,30,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,180,0.45)'; ctx.lineWidth = 2;
  for (const f of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(x - (w / 2 + 16) * (1 - f), y - h * (0.6 + 0.54 * f));
    ctx.lineTo(x + (w / 2 + 16) * (1 - f), y - h * (0.6 + 0.54 * f));
    ctx.stroke();
  }
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + w * 0.26, y - h * 1.02, 13, 26);
  ctx.fillStyle = 'rgba(240,230,255,0.32)';
  for (let i = 0; i < 3; i++) {
    const rise = ((t * 14 + house.seed * 60 + i * 22) % 66);
    ctx.beginPath();
    ctx.arc(x + w * 0.26 + 7 + rise * 0.24, y - h * 1.04 - rise, 6 + rise * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStall(ctx, stall, t) {
  const { x, y, w } = stall;
  ellipse(ctx, x + 5, y + 5, w * 0.56, 13, 'rgba(8,20,26,0.35)');
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(x - w / 2, y - 34, w, 34);
  ctx.fillStyle = '#a9714f'; ctx.fillRect(x - w / 2 - 4, y - 40, w + 8, 9);
  for (let i = 0; i < 7; i++) {
    const gx = x - w / 2 + 12 + i * ((w - 24) / 6);
    ctx.beginPath(); ctx.arc(gx, y - 46 - (i % 2) * 7, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = [stall.goods, '#ffd93c', '#ff8c42', '#7be495'][i % 4]; ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,15,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.strokeStyle = '#57331d'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 3, y); ctx.lineTo(x - w / 2 + 3, y - 82);
  ctx.moveTo(x + w / 2 - 3, y); ctx.lineTo(x + w / 2 - 3, y - 82);
  ctx.stroke();
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const x0 = x - w / 2 - 12 + (i * (w + 24)) / stripes;
    const x1 = x - w / 2 - 12 + ((i + 1) * (w + 24)) / stripes;
    ctx.beginPath();
    ctx.moveTo(x0, y - 78);
    ctx.lineTo((x0 + x1) / 2, y - 108);
    ctx.lineTo(x1, y - 78);
    ctx.quadraticCurveTo((x0 + x1) / 2, y - 68, x0, y - 78);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? stall.c1 : stall.c2; ctx.fill();
    ctx.strokeStyle = 'rgba(60,25,20,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  drawLantern(ctx, x - w / 2 - 6, y - 62, 9, stall.c1, t, stall.seed * 8);
  drawLantern(ctx, x + w / 2 + 6, y - 62, 9, '#ffd93c', t, stall.seed * 5 + 2);
}

function drawTree(ctx, tree, t) {
  const { x, y, s } = tree;
  ellipse(ctx, x + 6, y + 4, 30 * s, 9 * s, 'rgba(8,20,26,0.35)');
  if (tree.palm) {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12 * s, y - 52 * s, x + 26 * s, y - 92 * s);
    ctx.stroke();
    const topX = x + 26 * s; const topY = y - 92 * s;
    ctx.strokeStyle = '#1f7a4d'; ctx.lineWidth = 7 * s;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + i * 0.14) + Math.sin(t * 1.3 + tree.seed * 8) * 0.04;
      ctx.beginPath(); ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 44 * s, topY - Math.sin(a) * 30 * s - 12 * s,
        topX + Math.cos(a) * 66 * s, topY - Math.sin(a) * 22 * s + 18 * s,
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.arc(topX - 6 * s, topY + 6 * s, 6 * s, 0, Math.PI * 2);
    ctx.arc(topX + 7 * s, topY + 7 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#5d3a20';
    ctx.fillRect(x - 6 * s, y - 44 * s, 12 * s, 44 * s);
    const blobs = [[0, -86, 40], [-30, -64, 30], [30, -64, 30], [0, -58, 34]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath(); ctx.arc(x + bx * s, y + by * s, br * s, 0, Math.PI * 2);
      ctx.fillStyle = '#175c40'; ctx.fill();
    }
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.arc(x + (bx - 8) * s, y + (by - 9) * s, br * 0.62 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#22754f'; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,150,70,0.75)'; ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.arc(x, y - 86 * s, 40 * s, Math.PI * 1.05, Math.PI * 1.62);
    ctx.stroke();
    drawLantern(ctx, x - 26 * s, y - 52 * s, 7.5 * s, '#ffb347', t, tree.seed * 11);
    drawLantern(ctx, x + 28 * s, y - 46 * s, 7.5 * s, '#ff7eb6', t, tree.seed * 7 + 3);
  }
}

// Mercusuar dengan berkas cahaya berputar.
function drawLighthouse(ctx, x, y, s, t, beamLen) {
  const beamAngle = t * 0.55;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const flip of [0, Math.PI]) {
    const a = beamAngle + flip;
    const grad = ctx.createRadialGradient(x, y - 168 * s, 8, x, y - 168 * s, beamLen);
    grad.addColorStop(0, 'rgba(255,236,170,0.30)');
    grad.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x, y - 168 * s);
    ctx.lineTo(x + Math.cos(a - 0.12) * beamLen, y - 168 * s + Math.sin(a - 0.12) * beamLen);
    ctx.lineTo(x + Math.cos(a + 0.12) * beamLen, y - 168 * s + Math.sin(a + 0.12) * beamLen);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ellipse(ctx, x + 8, y + 5, 44 * s, 12 * s, 'rgba(8,20,26,0.4)');
  for (let i = 0; i < 5; i++) {
    const y0 = y - i * 30 * s;
    const w0 = (46 - i * 4.4) * s;
    const w1 = (46 - (i + 1) * 4.4) * s;
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, y0); ctx.lineTo(x - w1 / 2, y0 - 30 * s);
    ctx.lineTo(x + w1 / 2, y0 - 30 * s); ctx.lineTo(x + w0 / 2, y0);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#f7ead2' : '#d63c2a'; ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,30,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#ffd93c';
  ctx.fillRect(x - 6 * s, y - 96 * s, 12 * s, 16 * s);
  ctx.fillRect(x - 5 * s, y - 48 * s, 10 * s, 14 * s);
  drawGlow(ctx, x, y - 168 * s, 62 * s, '#ffe29a', 0.6);
  ctx.fillStyle = '#33415e'; ctx.fillRect(x - 22 * s, y - 156 * s, 44 * s, 8 * s);
  ctx.fillStyle = '#fff2b8'; ctx.fillRect(x - 15 * s, y - 184 * s, 30 * s, 28 * s);
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 3 * s;
  ctx.strokeRect(x - 15 * s, y - 184 * s, 30 * s, 28 * s);
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y - 184 * s); ctx.lineTo(x, y - 216 * s);
  ctx.lineTo(x + 24 * s, y - 184 * s); ctx.closePath();
  ctx.fillStyle = '#b03a5b'; ctx.fill();
}

function drawLandmark(ctx, isle, t) {
  const x = isle.plaza.x;
  const y = isle.plaza.y + 56;
  if (isle.landmark === 'tower') {
    ellipse(ctx, x + 10, y + 6, 62, 15, 'rgba(8,20,26,0.4)');
    ctx.fillStyle = '#f4d9ae'; ctx.fillRect(x - 38, y - 218, 76, 218);
    ctx.strokeStyle = 'rgba(90,50,30,0.5)'; ctx.lineWidth = 3;
    ctx.strokeRect(x - 38, y - 218, 76, 218);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x - 52, y - 218); ctx.lineTo(x, y - 292); ctx.lineTo(x + 52, y - 218);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    drawGlow(ctx, x, y - 176, 48, '#ffd93c', 0.4);
    ctx.beginPath(); ctx.arc(x, y - 176, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6d8'; ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#241432'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - 176); ctx.lineTo(x + 13, y - 188);
    ctx.moveTo(x, y - 176); ctx.lineTo(x - 4, y - 196);
    ctx.stroke();
    for (const wy of [-128, -86]) {
      ctx.fillStyle = '#ffd93c'; ctx.fillRect(x - 11, y + wy, 22, 28);
      ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.4;
      ctx.strokeRect(x - 11, y + wy, 22, 28);
    }
    roundRectPath(ctx, x - 17, y - 52, 34, 52, 14);
    ctx.fillStyle = '#6e451f'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 292);
    ctx.lineTo(x + 42, y - 282 + Math.sin(t * 4) * 3);
    ctx.lineTo(x, y - 270);
    ctx.closePath(); ctx.fillStyle = PAL.gold; ctx.fill();
    drawLantern(ctx, x - 52, y - 120, 11, '#ff8c42', t, 1);
    drawLantern(ctx, x + 52, y - 120, 11, '#ffb347', t, 3);
  } else if (isle.landmark === 'arch') {
    ctx.fillStyle = '#8e2f22';
    ctx.fillRect(x - 128, y - 168, 26, 168);
    ctx.fillRect(x + 102, y - 168, 26, 168);
    ctx.fillStyle = '#c0392b';
    roundRectPath(ctx, x - 150, y - 206, 300, 46, 14); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.font = '900 30px Verdana, Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b8'; ctx.fillText('PASAR MALAM', x, y - 173);
    drawLantern(ctx, x, y - 104, 32, '#ff5d5d', t, 0.5);
    drawLantern(ctx, x - 115, y - 128, 15, '#ffd93c', t, 2);
    drawLantern(ctx, x + 115, y - 128, 15, '#ffb347', t, 4);
    drawLanternString(ctx, { x: x - 115, y: y - 160 }, { x: x + 115, y: y - 160 }, t, 0.6);
  } else if (isle.landmark === 'lighthouse') {
    drawLighthouse(ctx, x, y, 1.35, t, 620);
  } else if (isle.landmark === 'volcano') {
    ctx.beginPath();
    ctx.moveTo(x - 210, y);
    ctx.quadraticCurveTo(x - 90, y - 220, x - 42, y - 262);
    ctx.lineTo(x + 42, y - 262);
    ctx.quadraticCurveTo(x + 96, y - 214, x + 210, y);
    ctx.closePath();
    const cone = ctx.createLinearGradient(x - 200, y, x + 200, y);
    cone.addColorStop(0, '#4a3566'); cone.addColorStop(0.55, '#6b4a7a');
    cone.addColorStop(1, '#3a2a52');
    ctx.fillStyle = cone; ctx.fill();
    ctx.strokeStyle = 'rgba(30,16,50,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    drawGlow(ctx, x, y - 262, 84, '#ff6b35', 0.55);
    ellipse(ctx, x, y - 262, 46, 15, '#ff8c42');
    ellipse(ctx, x, y - 264, 28, 9, '#ffd93c');
    ctx.strokeStyle = '#ff7b3c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const off of [-52, 6, 58]) {
      ctx.beginPath();
      ctx.moveTo(x + off * 0.5, y - 254);
      ctx.quadraticCurveTo(x + off, y - 170, x + off * 1.5, y - 84);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(238,230,250,0.38)';
    for (let i = 0; i < 5; i++) {
      const rise = ((t * 22 + i * 34) % 170);
      ctx.beginPath();
      ctx.arc(x + rise * 0.34, y - 286 - rise, 15 + rise * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isle.landmark === 'temple') {
    drawGlow(ctx, x + 96, y - 258, 80, '#e8e2ff', 0.45);
    ctx.beginPath(); ctx.arc(x + 96, y - 258, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#f4efff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 82, y - 270, 36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70,50,130,0.28)'; ctx.fill();
    for (const [w, dy] of [[150, 0], [118, -72], [86, -140], [54, -202]]) {
      ctx.fillStyle = '#e9d8c3'; ctx.fillRect(x - w / 2, y + dy - 58, w, 58);
      ctx.strokeStyle = 'rgba(90,50,30,0.5)'; ctx.lineWidth = 2.4;
      ctx.strokeRect(x - w / 2, y + dy - 58, w, 58);
      ctx.fillStyle = '#ffd93c';
      for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * w * 0.28 - 8, y + dy - 44, 16, 22);
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 26, y + dy - 56);
      ctx.quadraticCurveTo(x, y + dy - 96, x + w / 2 + 26, y + dy - 56);
      ctx.quadraticCurveTo(x, y + dy - 72, x - w / 2 - 26, y + dy - 56);
      ctx.closePath();
      ctx.fillStyle = '#5b3a8e'; ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.4; ctx.stroke();
    }
    drawLantern(ctx, x, y - 292, 13, '#c3b2ff', t, 1.5);
    drawLantern(ctx, x - 96, y - 66, 11, '#ffb347', t, 2.5);
    drawLantern(ctx, x + 96, y - 66, 11, '#ff7eb6', t, 3.5);
  } else if (isle.landmark === 'coral') {
    drawGlow(ctx, x, y - 96, 92, '#ff7eb6', 0.35);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.08 + i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + Math.cos(a) * 104, y - 10 + Math.sin(a) * 150);
      ctx.lineTo(x + Math.cos(a + 0.13) * 104, y - 10 + Math.sin(a + 0.13) * 150);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ff9ec4' : '#ff7eb6'; ctx.fill();
      ctx.strokeStyle = 'rgba(140,40,90,0.55)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    drawGlow(ctx, x, y - 44, 38, '#fff2b8', 0.65);
    ctx.beginPath(); ctx.arc(x, y - 44, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8e0'; ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3; ctx.stroke();
  } else if (isle.landmark === 'rainbow') {
    const bands = ['#ff5d5d', '#ff8c42', '#ffd93c', '#7be495', '#4db6ff', '#c39bff'];
    ctx.save(); ctx.globalAlpha = 0.66;
    bands.forEach((color, i) => {
      ctx.beginPath();
      ctx.arc(x, y + 30, 252 - i * 21, Math.PI * 1.02, Math.PI * 1.98);
      ctx.strokeStyle = color; ctx.lineWidth = 20; ctx.stroke();
    });
    ctx.restore();
    drawLantern(ctx, x, y - 128, 17, '#ffd93c', t, 0.8);
    drawLanternString(ctx, { x: x - 190, y: y - 60 }, { x: x + 190, y: y - 60 }, t, 0.2);
  }
}

function drawIslandBase(ctx, isle, view, t) {
  if (!inView(view, isle.x, isle.y, Math.max(isle.rx, isle.ry) + 160)) return;
  blobPath(ctx, isle, 1.13, 14);
  ctx.strokeStyle = 'rgba(255,170,80,0.32)'; ctx.lineWidth = 10; ctx.stroke();
  blobPath(ctx, isle, 1.08, 10);
  ctx.fillStyle = 'rgba(38,110,140,0.5)'; ctx.fill();
  blobPath(ctx, isle, 1.035, 0);
  ctx.fillStyle = PAL.sandDark; ctx.fill();
  blobPath(ctx, isle, 1.0, -4);
  ctx.fillStyle = PAL.sand; ctx.fill();
  const grass = ctx.createRadialGradient(
    isle.x - isle.rx * 0.3, isle.y - isle.ry * 0.4, 60,
    isle.x, isle.y, Math.max(isle.rx, isle.ry),
  );
  grass.addColorStop(0, '#2f9e6e'); grass.addColorStop(0.6, isle.grass);
  grass.addColorStop(1, '#14463a');
  blobPath(ctx, isle, 0.925, -6);
  ctx.fillStyle = grass; ctx.fill();
  ctx.strokeStyle = PAL.plaza; ctx.lineWidth = 52; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(isle.plaza.x, isle.plaza.y);
  ctx.lineTo(isle.dock.shoreX, isle.dock.shoreY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 5;
  ctx.setLineDash([16, 20]);
  ctx.beginPath();
  ctx.moveTo(isle.plaza.x, isle.plaza.y);
  ctx.lineTo(isle.dock.shoreX, isle.dock.shoreY);
  ctx.stroke(); ctx.setLineDash([]);
  ellipse(ctx, isle.plaza.x, isle.plaza.y, isle.plaza.r * 1.24, isle.plaza.r, PAL.plaza);
  ellipse(ctx, isle.plaza.x, isle.plaza.y, isle.plaza.r * 1.1, isle.plaza.r * 0.87, PAL.plazaLight);
  ctx.beginPath();
  ctx.ellipse(isle.plaza.x, isle.plaza.y, isle.plaza.r * 1.24, isle.plaza.r, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,201,60,0.65)'; ctx.lineWidth = 4; ctx.stroke();
  // Pola cincin dan jari-jari lantai festival di alun-alun.
  for (const f of [0.78, 0.52, 0.27]) {
    ctx.beginPath();
    ctx.ellipse(isle.plaza.x, isle.plaza.y, isle.plaza.r * 1.24 * f, isle.plaza.r * f, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,225,170,0.4)'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,225,170,0.28)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(isle.plaza.x + Math.cos(a) * isle.plaza.r * 0.34,
      isle.plaza.y + Math.sin(a) * isle.plaza.r * 0.28);
    ctx.lineTo(isle.plaza.x + Math.cos(a) * isle.plaza.r * 1.18,
      isle.plaza.y + Math.sin(a) * isle.plaza.r * 0.95);
    ctx.stroke();
  }
  for (const f of isle.flowers) {
    if (!inView(view, f.x, f.y, 30)) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const rock of isle.rocks) {
    if (!inView(view, rock.x, rock.y, 60)) continue;
    if (isle.landmark === 'coral') {
      ctx.strokeStyle = rock.seed > 0.5 ? '#ff7eb6' : '#ff8c42';
      ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(rock.x, rock.y);
        ctx.quadraticCurveTo(rock.x + i * 14, rock.y - rock.s, rock.x + i * 22, rock.y - rock.s * 1.5);
        ctx.stroke();
      }
      drawGlow(ctx, rock.x, rock.y - rock.s, rock.s * 1.6, '#ff7eb6', 0.28);
    } else {
      ctx.beginPath();
      ctx.ellipse(rock.x, rock.y, rock.s, rock.s * 0.62, rock.seed, 0, Math.PI * 2);
      ctx.fillStyle = '#5a4a72'; ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rock.x - rock.s * 0.25, rock.y - rock.s * 0.22, rock.s * 0.55, rock.s * 0.3, rock.seed, 0, Math.PI * 2);
      ctx.fillStyle = '#77658f'; ctx.fill();
    }
  }
  const dx = isle.dock.x - isle.dock.shoreX;
  const dy = isle.dock.y - isle.dock.shoreY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len; const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(isle.dock.shoreX + nx * 34, isle.dock.shoreY + ny * 34);
  ctx.lineTo(isle.dock.x + nx * 34, isle.dock.y + ny * 34);
  ctx.lineTo(isle.dock.x - nx * 34, isle.dock.y - ny * 34);
  ctx.lineTo(isle.dock.shoreX - nx * 34, isle.dock.shoreY - ny * 34);
  ctx.closePath();
  ctx.fillStyle = '#8a5a33'; ctx.fill();
  ctx.strokeStyle = '#57331d'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(60,35,18,0.65)'; ctx.lineWidth = 2.4;
  for (let i = 1; i < 7; i++) {
    const f = i / 7;
    const px = isle.dock.shoreX + dx * f;
    const py = isle.dock.shoreY + dy * f;
    ctx.beginPath();
    ctx.moveTo(px + nx * 34, py + ny * 34);
    ctx.lineTo(px - nx * 34, py - ny * 34);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,240,255,0.45)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(t * 0.9 + i) * 0.03;
    const wx = isle.x + Math.cos(a) * (isle.rx + 34);
    const wy = isle.y + Math.sin(a) * (isle.ry + 27);
    if (!inView(view, wx, wy, 60)) continue;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 34, 10, a, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

// Rute emas putus-putus bercahaya dan penanda tujuan berdenyut.
function drawRoute(ctx, state, world, t) {
  if (state.missionIdx >= MISSIONS.length) return;
  const target = world.islands[MISSIONS[state.missionIdx].to];
  const from = state.boat; // rute pelayaran selalu mulai dari perahu
  const tx = target.dock.x; const ty = target.dock.y;
  const dx = tx - from.x; const dy = ty - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = clamp(len * 0.16, 40, 260);
  const cx = (from.x + tx) / 2 - (dy / len) * bend;
  const cy = (from.y + ty) / 2 + (dx / len) * bend;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,150,50,0.38)'; ctx.lineWidth = 15;
  ctx.setLineDash([4, 30]); ctx.lineDashOffset = -t * 46;
  ctx.beginPath(); ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(cx, cy, tx, ty); ctx.stroke();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 7;
  ctx.setLineDash([26, 20]); ctx.lineDashOffset = -t * 64;
  ctx.beginPath(); ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(cx, cy, tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    const f = ((t * 0.07 + i / 9) % 1);
    const x = (1 - f) * (1 - f) * from.x + 2 * (1 - f) * f * cx + f * f * tx;
    const y = (1 - f) * (1 - f) * from.y + 2 * (1 - f) * f * cy + f * f * ty;
    drawGlow(ctx, x, y, 20, '#ffc93c', 0.6);
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff2b8'; ctx.fill();
  }
  const pulse = (t * 0.9) % 1;
  ctx.strokeStyle = `rgba(255,201,60,${0.85 - pulse * 0.7})`; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(tx, ty, 46 + pulse * 66, 30 + pulse * 42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(tx, ty, 44, 28, 0, 0, Math.PI * 2); ctx.stroke();
  const bounce = Math.abs(Math.sin(t * 3.4)) * 22;
  drawGlow(ctx, tx, ty - 118 - bounce, 46, '#ffc93c', 0.6);
  ctx.beginPath();
  ctx.moveTo(tx - 26, ty - 148 - bounce);
  ctx.lineTo(tx + 26, ty - 148 - bounce);
  ctx.lineTo(tx, ty - 104 - bounce);
  ctx.closePath();
  ctx.fillStyle = PAL.gold; ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 24px Verdana, Arial, sans-serif'; ctx.textAlign = 'center';
  const label = `TUJUAN: ${target.name}`;
  const w = ctx.measureText(label).width + 34;
  pill(ctx, tx - w / 2, ty - 206 - bounce, w, 40, 'rgba(24,12,52,0.9)', PAL.gold);
  ctx.fillStyle = PAL.goldSoft;
  ctx.fillText(label, tx, ty - 178 - bounce);
  ctx.restore();
}

// Satu kembang api: roket naik lalu meledak menjadi partikel warna-warni.
// scale > 1 membuat ledakan lebih besar, lebih padat, dan berwarna dominan
// satu warna (untuk ledakan besar di sudut langit sampul).
export function makeFirework(rng, x, y, color, age = 0, scale = 1) {
  const particles = [];
  const count = Math.round(44 * (scale > 1 ? 1 + (scale - 1) * 0.8 : 1));
  for (let i = 0; i < count; i++) {
    const ring = i % 3 === 0 ? 0.55 : 1; // cincin dalam + cincin luar
    particles.push({
      angle: (i / count) * Math.PI * 2 + rng() * 0.16,
      speed: (120 + rng() * 175) * scale * ring,
      color: rng() < 0.72
        ? color
        : LANTERN_COLORS[Math.floor(rng() * LANTERN_COLORS.length)],
    });
  }
  return { x, y, color, age, rise: 0.55, life: 1.9, particles, scale };
}

function drawFireworks(ctx, state) {
  for (const fw of state.fireworks) {
    if (fw.age < 0) continue;
    if (fw.age < fw.rise) {
      const f = fw.age / fw.rise;
      const y = fw.y + (1 - f) * 240;
      drawGlow(ctx, fw.x, y, 24, fw.color, 0.8);
      ctx.beginPath(); ctx.arc(fw.x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6d8'; ctx.fill();
      continue;
    }
    const burst = fw.age - fw.rise;
    if (burst > fw.life) continue;
    const fade = 1 - burst / fw.life;
    const scale = fw.scale || 1;
    drawGlow(ctx, fw.x, fw.y, (120 * fade + 30) * scale, fw.color, 0.34 * fade);
    drawGlow(ctx, fw.x, fw.y, 52 * scale * fade + 12, '#fff6d8', 0.4 * fade);
    for (const p of fw.particles) {
      const ease = 1 - Math.pow(1 - Math.min(1, burst / (fw.life * 0.75)), 2);
      const px = fw.x + Math.cos(p.angle) * p.speed * ease;
      const py = fw.y + Math.sin(p.angle) * p.speed * ease + burst * burst * 34;
      ctx.strokeStyle = p.color; ctx.globalAlpha = Math.min(1, fade + 0.15);
      ctx.lineWidth = 3.4 * Math.min(scale, 1.7); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(
        px - Math.cos(p.angle) * 17 * scale * fade,
        py - Math.sin(p.angle) * 17 * scale * fade,
      );
      ctx.lineTo(px, py); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 3.6 * Math.min(scale, 1.6), 0, Math.PI * 2);
      ctx.fillStyle = '#fff6d8'; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Plakat nama pulau besar: papan kayu berbingkai emas dengan lampion di
// kedua ujungnya. Posisi layar dijepit ke dalam bingkai (di bawah judul /
// HUD atas) supaya nama pulau selalu terbaca walau puncaknya di luar kamera.
function drawIslandLabel(ctx, isle, state) {
  if (state.mapOpen) return;
  const cam = state.cam;
  const zoom = cam.zoom;
  // Hanya pulau yang badannya benar-benar masuk bingkai yang berplakat.
  const centerSx = (isle.x - cam.x) * zoom + VIEW_W / 2;
  const centerSy = (isle.y - cam.y) * zoom + VIEW_H / 2;
  if (centerSx < -280 || centerSx > VIEW_W + 280 ||
      centerSy < -220 || centerSy > VIEW_H + 220) return;
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const namePx = 39; const subPx = 19; // ukuran di layar, tetap terbaca
  ctx.font = `900 ${namePx / zoom}px Verdana, Arial, sans-serif`;
  const nameW = ctx.measureText(isle.name).width * zoom;
  ctx.font = `700 ${subPx / zoom}px Verdana, Arial, sans-serif`;
  const subW = ctx.measureText(isle.sub).width * zoom;
  const wPx = Math.max(nameW, subW) + 84;
  const hPx = 82;
  const anchorSx = centerSx;
  const anchorSy = (isle.y - isle.ry - 64 - cam.y) * zoom + VIEW_H / 2;
  const topMin = state.bigTitle ? 198 : 78; // di bawah judul besar / HUD atas
  const sx = clamp(anchorSx, wPx / 2 + 14, VIEW_W - wPx / 2 - 14);
  const sy = clamp(anchorSy, topMin + hPx / 2, VIEW_H - 128);
  const cx = cam.x + (sx - VIEW_W / 2) / zoom;
  const cy = cam.y + (sy - VIEW_H / 2) / zoom;
  const w = wPx / zoom; const h = hPx / zoom;
  const u = 1 / zoom; // satu piksel layar dalam satuan dunia
  drawGlow(ctx, cx, cy, w * 0.62, '#ff8c42', 0.3);
  // Papan plakat: gradasi kayu merah tua, bingkai emas ganda.
  roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 18 * u);
  const board = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  board.addColorStop(0, '#8e2f22'); board.addColorStop(0.5, '#6e1f1a');
  board.addColorStop(1, '#4a1420');
  ctx.fillStyle = board; ctx.fill();
  ctx.lineWidth = 4 * u; ctx.strokeStyle = PAL.gold; ctx.stroke();
  roundRectPath(ctx, cx - w / 2 + 7 * u, cy - h / 2 + 7 * u, w - 14 * u, h - 14 * u, 13 * u);
  ctx.lineWidth = 1.8 * u; ctx.strokeStyle = 'rgba(255,220,160,0.75)'; ctx.stroke();
  // Paku emas di empat sudut papan.
  ctx.fillStyle = PAL.gold;
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dx * (w / 2 - 16 * u), cy + dy * (h / 2 - 16 * u), 4.4 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.font = `900 ${namePx / zoom}px Verdana, Arial, sans-serif`;
  ctx.shadowColor = 'rgba(255,140,50,0.95)'; ctx.shadowBlur = 16 * u;
  ctx.lineWidth = 7 * u; ctx.strokeStyle = 'rgba(24,10,48,0.92)';
  const nameY = cy - 4 * u;
  ctx.strokeText(isle.name, cx, nameY);
  const grad = ctx.createLinearGradient(0, nameY - namePx * u, 0, nameY + 6 * u);
  grad.addColorStop(0, '#fff6d8'); grad.addColorStop(0.55, '#ffd93c');
  grad.addColorStop(1, '#ff8c42');
  ctx.fillStyle = grad; ctx.fillText(isle.name, cx, nameY);
  ctx.shadowBlur = 0;
  ctx.font = `700 ${subPx / zoom}px Verdana, Arial, sans-serif`;
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(`★ ${isle.sub} ★`, cx, cy + 26 * u);
  ctx.restore();
  // Lampion menggantung di kedua ujung plakat.
  drawLantern(ctx, cx - w / 2 - 4 * u, cy + 6 * u, 15 * u, '#ff5d5d', state.time, isle.index);
  drawLantern(ctx, cx + w / 2 + 4 * u, cy + 6 * u, 15 * u, '#ffb347', state.time, isle.index + 2);
}

function drawCrate(ctx, crate) {
  ctx.save(); ctx.translate(crate.x, crate.y); ctx.rotate(crate.rot);
  if (crate.barrel) {
    ellipse(ctx, 0, 0, crate.s * 0.52, crate.s * 0.62, '#8a5a33');
    ctx.strokeStyle = '#57331d'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, crate.s * 0.52, crate.s * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-crate.s * 0.52, -crate.s * 0.2); ctx.lineTo(crate.s * 0.52, -crate.s * 0.2);
    ctx.moveTo(-crate.s * 0.52, crate.s * 0.22); ctx.lineTo(crate.s * 0.52, crate.s * 0.22);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#9a6633';
    ctx.fillRect(-crate.s / 2, -crate.s / 2, crate.s, crate.s);
    ctx.strokeStyle = '#6e451f'; ctx.lineWidth = 2.6;
    ctx.strokeRect(-crate.s / 2, -crate.s / 2, crate.s, crate.s);
    ctx.beginPath();
    ctx.moveTo(-crate.s / 2, -crate.s / 2); ctx.lineTo(crate.s / 2, crate.s / 2);
    ctx.moveTo(crate.s / 2, -crate.s / 2); ctx.lineTo(-crate.s / 2, crate.s / 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Gambar seluruh adegan dunia untuk satu bingkai.
export function drawScene(ctx, state, world) {
  const t = state.time;
  const cam = state.cam;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2a1454'); sky.addColorStop(0.34, '#4a2168');
  sky.addColorStop(0.58, '#27306e'); sky.addColorStop(1, '#10163f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawGlow(ctx, VIEW_W * 0.5, -70, 520, '#ff7b3c', 0.38);
  drawGlow(ctx, VIEW_W * 0.5, -30, 280, '#ffb347', 0.32);

  const view = {
    left: cam.x - VIEW_W / 2 / cam.zoom, right: cam.x + VIEW_W / 2 / cam.zoom,
    top: cam.y - VIEW_H / 2 / cam.zoom, bottom: cam.y + VIEW_H / 2 / cam.zoom,
  };
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Kilau pantulan lampion dan bintang awal malam di air.
  ctx.lineCap = 'round';
  for (const s of world.streaks) {
    if (!inView(view, s.x, s.y, 90)) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + s.phase));
    ctx.strokeStyle = s.warm > 0.6
      ? `rgba(255,170,80,${0.5 * tw})` : `rgba(255,214,130,${0.42 * tw})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(s.x - s.len / 2 * tw, s.y);
    ctx.lineTo(s.x + s.len / 2 * tw, s.y);
    ctx.stroke();
  }
  for (const star of world.stars) {
    if (!inView(view, star.x, star.y, 30)) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.3 + star.phase));
    ctx.fillStyle = `rgba(255,246,216,${0.85 * tw})`;
    ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
  }
  // Lampion terapung dengan bayangan cahayanya di air.
  for (const fl of world.floatLanterns) {
    const x = fl.x + Math.sin(t * 0.24 + fl.phase) * fl.drift;
    const y = fl.y + Math.cos(t * 0.19 + fl.phase) * fl.drift * 0.6;
    if (!inView(view, x, y, 80)) continue;
    ctx.strokeStyle = 'rgba(255,190,100,0.55)'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x - fl.r * 1.7, y + fl.r * 1.5); ctx.lineTo(x + fl.r * 1.7, y + fl.r * 1.5);
    ctx.moveTo(x - fl.r * 1.1, y + fl.r * 2.5); ctx.lineTo(x + fl.r * 1.1, y + fl.r * 2.5);
    ctx.stroke();
    drawLantern(ctx, x, y, fl.r, fl.color, t, fl.phase);
  }

  for (const isle of world.islands) drawIslandBase(ctx, isle, view, t);

  // Benda tegak digambar urut dari belakang ke depan menurut posisi Y.
  const drawables = [];
  for (const isle of world.islands) {
    if (!inView(view, isle.x, isle.y, Math.max(isle.rx, isle.ry) + 260)) continue;
    drawables.push({ y: isle.plaza.y + 58, draw: () => drawLandmark(ctx, isle, t) });
    for (const house of isle.houses) {
      if (inView(view, house.x, house.y, 200)) {
        drawables.push({ y: house.y, draw: () => drawHouse(ctx, house, t) });
      }
    }
    for (const stall of isle.stalls) {
      if (inView(view, stall.x, stall.y, 180)) {
        drawables.push({ y: stall.y, draw: () => drawStall(ctx, stall, t) });
      }
    }
    for (const tree of isle.trees) {
      if (inView(view, tree.x, tree.y, 170)) {
        drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, t) });
      }
    }
    for (const crate of isle.crates) {
      if (inView(view, crate.x, crate.y, 80)) {
        drawables.push({ y: crate.y, draw: () => drawCrate(ctx, crate) });
      }
    }
    for (const pole of isle.poles) {
      if (!inView(view, pole.x, pole.y, 120)) continue;
      drawables.push({
        y: pole.y,
        draw: () => {
          ctx.strokeStyle = '#4a2c17'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(pole.x, pole.y);
          ctx.lineTo(pole.x, pole.y - 96); ctx.stroke();
          drawLantern(ctx, pole.x, pole.y - 108, 11, '#ffb347', t, pole.x * 0.01);
        },
      });
    }
    for (const npc of isle.npcs) {
      const pos = npcPos(npc, t);
      if (!inView(view, pos.x, pos.y, 120)) continue;
      drawables.push({
        y: pos.y,
        draw: () => drawPerson(ctx, pos.x, pos.y, 0.98, {
          shirt: npc.shirt, skin: npc.skin, hat: npc.hat, face: pos.face,
          moving: true, carry: npc.carry, phase: npc.phase * 20,
        }, t),
      });
    }
    if (isle.index === 0) {
      const lx = isle.dock.x + 46;
      const ly = isle.dock.y - 128;
      drawables.push({ y: ly, draw: () => drawLighthouse(ctx, lx, ly, 0.82, t, 470) });
    }
  }
  for (const boat of world.traffic) {
    const pos = trafficPos(boat, t);
    if (!inView(view, pos.x, pos.y, 260)) continue;
    drawables.push({
      y: pos.y + 30,
      draw: () => drawBoat(ctx, pos.x, pos.y, pos.angle, 0.62, { sail: boat.sail, wake: true }, t),
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Rentengan lampion dan lampion lepas di atas bangunan.
  for (const isle of world.islands) {
    if (!inView(view, isle.x, isle.y, Math.max(isle.rx, isle.ry) + 220)) continue;
    isle.strings.forEach(([a, b], i) => {
      if (inView(view, (a.x + b.x) / 2, (a.y + b.y) / 2, 420)) {
        drawLanternString(ctx,
          { x: a.x, y: a.y - 96 }, { x: b.x, y: b.y - 96 }, t, i * 0.37 + isle.index);
      }
    });
    for (const lantern of isle.lanterns) {
      if (inView(view, lantern.x, lantern.y, 70)) {
        drawLantern(ctx, lantern.x, lantern.y, lantern.r, lantern.color, t, lantern.phase);
      }
    }
  }

  // Perahu dan pemain selalu di depan agar mudah terlihat.
  const boatNear = state.mode === 'walk' &&
    dist(state.player.x, state.player.y, state.boat.x, state.boat.y) < 460;
  drawBoat(ctx, state.boat.x, state.boat.y, state.boat.angle, 1.12, {
    sail: PAL.cream,
    wake: state.mode === 'sail' && state.boat.moving,
    label: boatNear || state.shot === 'cover' ? 'PERAHU KAMU' : null,
  }, t);
  if (state.mode === 'sail') {
    drawPerson(ctx, state.boat.x, state.boat.y + 6, 1.08, {
      shirt: '#0e7c86', skin: '#e0a878', hat: false, bandana: '#e8452c',
      face: Math.cos(state.boat.angle) >= 0 ? 1 : -1, moving: false,
      carry: state.carrying ? 'crate' : 'lantern', phase: 0,
    }, t);
  } else {
    drawGlow(ctx, state.player.x, state.player.y - 44, 84, '#ffb347', 0.34);
    drawPerson(ctx, state.player.x, state.player.y, 1.42, {
      shirt: '#0e7c86', skin: '#e0a878', hat: false, bandana: '#e8452c',
      face: state.player.face, moving: state.player.moving,
      carry: state.carrying ? 'crate' : 'lantern', phase: 0,
    }, t);
  }

  drawRoute(ctx, state, world, t);

  // Burung senja melintas.
  ctx.strokeStyle = 'rgba(24,12,48,0.85)';
  ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  for (const bird of world.birds) {
    const bx = ((bird.off * 17 + t * bird.speed) % 5200) - 400;
    const by = bird.lane + Math.sin(t * 0.7 + bird.phase) * 46;
    if (!inView(view, bx, by, 60)) continue;
    const flap = Math.sin(t * 9 + bird.phase) * 8 * bird.s;
    ctx.beginPath();
    ctx.moveTo(bx - 15 * bird.s, by - flap);
    ctx.quadraticCurveTo(bx - 5 * bird.s, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 5 * bird.s, by + 3, bx + 15 * bird.s, by - flap);
    ctx.stroke();
  }

  drawFireworks(ctx, state);
  for (const isle of world.islands) drawIslandLabel(ctx, isle, state);

  // Label pemain yang selalu terbaca.
  const px = state.mode === 'sail' ? state.boat.x : state.player.x;
  const py = state.mode === 'sail' ? state.boat.y - 196 : state.player.y - 162;
  ctx.save();
  ctx.font = '900 27px Verdana, Arial, sans-serif'; ctx.textAlign = 'center';
  const label = '★ KAMU';
  const w = ctx.measureText(label).width + 36;
  const bob = Math.sin(t * 3.2) * 4;
  pill(ctx, px - w / 2, py + bob, w, 42, 'rgba(184,32,24,0.94)', PAL.gold);
  ctx.fillStyle = '#fff6d8';
  ctx.fillText(label, px, py + bob + 30);
  ctx.beginPath();
  ctx.moveTo(px - 10, py + bob + 42);
  ctx.lineTo(px + 10, py + bob + 42);
  ctx.lineTo(px, py + bob + 56);
  ctx.closePath();
  ctx.fillStyle = 'rgba(184,32,24,0.94)'; ctx.fill();
  ctx.restore();
  ctx.restore();

  // Lapisan senja di layar: cahaya oranye di atas, ungu di sudut-sudut.
  const wash = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  wash.addColorStop(0, 'rgba(255,120,50,0.10)');
  wash.addColorStop(0.4, 'rgba(255,120,50,0)');
  wash.addColorStop(1, 'rgba(40,16,90,0.20)');
  ctx.fillStyle = wash; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const vignette = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
  );
  vignette.addColorStop(0, 'rgba(16,6,40,0)');
  vignette.addColorStop(1, 'rgba(16,6,40,0.40)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawForegroundGarland(ctx, state);
}

// Rentengan lampion foreground besar melengkung di bawah bingkai: ujungnya
// naik di sisi kiri-kanan, tengahnya tenggelam di tepi bawah, sehingga
// adegan terasa berlapis. Digambar sebelum HUD, jadi panel misi dan minimap
// tetap bersih di atasnya, dan label perahu di tengah bawah tidak tertutup.
function drawForegroundGarland(ctx, state) {
  if (state.mapOpen) return;
  const t = state.time;
  const a = { x: -46, y: 596 };
  const b = { x: VIEW_W + 46, y: 596 };
  const ctrl = { x: VIEW_W / 2, y: 1032 };
  const point = (f) => ({
    x: (1 - f) * (1 - f) * a.x + 2 * (1 - f) * f * ctrl.x + f * f * b.x,
    y: (1 - f) * (1 - f) * a.y + 2 * (1 - f) * f * ctrl.y + f * f * b.y,
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(16,8,36,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y); ctx.stroke();
  const count = 21;
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1);
    const p = point(f);
    if (p.y > VIEW_H + 26) continue; // tengah lengkung tenggelam di bawah bingkai
    const edge = Math.abs(f - 0.5) * 2; // 1 di ujung (dekat), 0 di tengah
    const r = 17 + edge * 9;
    const color = LANTERN_COLORS[i % LANTERN_COLORS.length];
    ctx.strokeStyle = 'rgba(16,8,36,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + r * 0.72); ctx.stroke();
    drawLantern(ctx, p.x, p.y + r * 1.55, r, color, t, i * 1.37);
  }
  ctx.restore();
}

// Panah penunjuk di tepi layar bila tujuan berada di luar pandangan.
export function drawTargetArrow(ctx, state, world) {
  if (state.missionIdx >= MISSIONS.length || state.mapOpen) return;
  const target = world.islands[MISSIONS[state.missionIdx].to];
  const cam = state.cam;
  const sx = (target.dock.x - cam.x) * cam.zoom + VIEW_W / 2;
  const sy = (target.dock.y - cam.y) * cam.zoom + VIEW_H / 2;
  if (sx > 70 && sx < VIEW_W - 70 && sy > 90 && sy < VIEW_H - 90) return;
  const angle = Math.atan2(sy - VIEW_H / 2, sx - VIEW_W / 2);
  const from = state.mode === 'sail' ? state.boat : state.player;
  const meters = Math.round(dist(from.x, from.y, target.dock.x, target.dock.y) / 10);
  ctx.save();
  ctx.font = '900 19px Verdana, Arial, sans-serif'; ctx.textAlign = 'center';
  const label = `${target.name} • ${meters} m`;
  const w = ctx.measureText(label).width + 26;
  const ex = clamp(sx, w / 2 + 14, VIEW_W - w / 2 - 14);
  const ey = clamp(sy, 168, VIEW_H - 158);
  ctx.translate(ex, ey);
  drawGlow(ctx, 0, 0, 52, '#ffc93c', 0.65);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(-16, -22); ctx.lineTo(-6, 0); ctx.lineTo(-16, 22);
  ctx.closePath();
  ctx.fillStyle = PAL.gold; ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3; ctx.stroke();
  ctx.rotate(-angle);
  pill(ctx, -w / 2, 34, w, 32, 'rgba(24,12,52,0.9)', PAL.gold);
  ctx.fillStyle = PAL.goldSoft;
  ctx.fillText(label, 0, 56);
  ctx.restore();
}
