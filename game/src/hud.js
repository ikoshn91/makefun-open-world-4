// LENTERA SENJA — antarmuka: judul menyala, panel misi, minimap, kompas,
// penghitung koin, petunjuk kontrol, dan peta besar kepulauan.

import { MISSIONS, PAL, VIEW_H, VIEW_W, WORLD_H, WORLD_W, clamp, dist } from './config.js';
import { drawGlow, drawLantern, pill, roundRectPath } from './render.js';

const FONT = 'Verdana, Arial, sans-serif';

function panel(ctx, x, y, w, h) {
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = PAL.panel; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PAL.panelEdge; ctx.stroke();
  roundRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 14);
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,220,160,0.4)'; ctx.stroke();
}

// Judul besar menyala untuk sampul; versi kecil di pojok saat bermain.
export function drawTitle(ctx, state) {
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  if (state.bigTitle) {
    const y = 118;
    drawGlow(ctx, VIEW_W / 2, y - 34, 320, '#ff8c42', 0.42);
    ctx.font = `900 104px ${FONT}`;
    ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(26,8,48,0.95)';
    ctx.shadowColor = 'rgba(255,140,50,0.95)'; ctx.shadowBlur = 32;
    ctx.strokeText('LENTERA SENJA', VIEW_W / 2, y);
    const grad = ctx.createLinearGradient(0, y - 96, 0, y + 12);
    grad.addColorStop(0, '#fff8dc'); grad.addColorStop(0.45, '#ffd93c');
    grad.addColorStop(0.78, '#ff8c42'); grad.addColorStop(1, '#e8452c');
    ctx.fillStyle = grad; ctx.fillText('LENTERA SENJA', VIEW_W / 2, y);
    ctx.shadowBlur = 0;
    ctx.font = `900 25px ${FONT}`;
    const sub = '★ FESTIVAL KEPULAUAN • ANTAR BARANG KE 7 PULAU ★';
    const w = ctx.measureText(sub).width + 52;
    pill(ctx, VIEW_W / 2 - w / 2, y + 22, w, 42, 'rgba(120,24,40,0.92)', PAL.gold);
    ctx.fillStyle = '#ffe9c9'; ctx.fillText(sub, VIEW_W / 2, y + 51);
    drawLantern(ctx, VIEW_W / 2 - w / 2 - 34, y + 40, 15, '#ff5d5d', state.time, 0.4);
    drawLantern(ctx, VIEW_W / 2 + w / 2 + 34, y + 40, 15, '#ffb347', state.time, 1.6);
  } else {
    ctx.textAlign = 'left';
    ctx.font = `900 40px ${FONT}`;
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(26,8,48,0.92)';
    ctx.shadowColor = 'rgba(255,140,50,0.9)'; ctx.shadowBlur = 16;
    ctx.strokeText('LENTERA SENJA', 26, 56);
    const grad = ctx.createLinearGradient(0, 18, 0, 62);
    grad.addColorStop(0, '#fff8dc'); grad.addColorStop(0.6, '#ffd93c');
    grad.addColorStop(1, '#ff8c42');
    ctx.fillStyle = grad; ctx.fillText('LENTERA SENJA', 26, 56);
    ctx.shadowBlur = 0;
    drawLantern(ctx, 428, 38, 13, '#ff8c42', state.time, 0.7);
  }
  ctx.restore();
}

// Panel misi besar: nama misi, barang, tujuan, jarak, dan hadiah.
export function drawMissionPanel(ctx, state, world, px = 22, py = VIEW_H - 232) {
  const x = px; const y = py; const w = 438; const h = 168;
  ctx.save();
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  if (state.missionIdx >= MISSIONS.length) {
    ctx.font = `900 30px ${FONT}`; ctx.fillStyle = PAL.gold;
    ctx.fillText('★ SEMUA MISI SELESAI! ★', x + 24, y + 52);
    ctx.font = `700 22px ${FONT}`; ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Festival Lentera Senja meriah', x + 24, y + 92);
    ctx.fillText('berkat antar-barangmu. Terima kasih!', x + 24, y + 124);
    ctx.restore(); return;
  }
  const mission = MISSIONS[state.missionIdx];
  const target = world.islands[mission.to];
  const from = state.mode === 'sail' ? state.boat : state.player;
  const meters = Math.round(dist(from.x, from.y, target.dock.x, target.dock.y) / 10);
  pill(ctx, x + 20, y + 18, 128, 36, '#b82018', PAL.gold);
  ctx.font = `900 21px ${FONT}`; ctx.fillStyle = '#fff6d8';
  ctx.fillText(`MISI ${state.missionIdx + 1} / 6`, x + 36, y + 43);
  ctx.font = `900 20px ${FONT}`; ctx.fillStyle = PAL.gold; ctx.textAlign = 'right';
  ctx.fillText(`Hadiah ${mission.reward} koin`, x + w - 22, y + 43);
  ctx.textAlign = 'left';
  ctx.font = `900 26px ${FONT}`; ctx.fillStyle = '#fff6d8';
  ctx.fillText(mission.title, x + 22, y + 90);
  ctx.font = `700 21px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`Barang: ${mission.item}`, x + 22, y + 122);
  ctx.textAlign = 'right';
  ctx.font = `900 24px ${FONT}`; ctx.fillStyle = PAL.gold;
  ctx.fillText(`${meters} m`, x + w - 22, y + 122);
  ctx.textAlign = 'left';
  ctx.font = `700 21px ${FONT}`; ctx.fillStyle = '#ffe9c9';
  ctx.fillText(`Tujuan: ${target.name}`, x + 22, y + 150);
  ctx.restore();
}

// Minimap kepulauan dengan rute emas dan posisi pemain.
export function drawMinimap(ctx, state, world) {
  const w = 292; const h = 208;
  const x = VIEW_W - w - 22; const y = VIEW_H - h - 22;
  ctx.save();
  panel(ctx, x, y, w, h);
  const ix = x + 14; const iy = y + 34; const iw = w - 28; const ih = h - 48;
  const sea = ctx.createLinearGradient(0, iy, 0, iy + ih);
  sea.addColorStop(0, '#3a1c66'); sea.addColorStop(1, '#16205c');
  roundRectPath(ctx, ix, iy, iw, ih, 12);
  ctx.fillStyle = sea; ctx.fill();
  ctx.save();
  roundRectPath(ctx, ix, iy, iw, ih, 12); ctx.clip();
  const sx = (wx) => ix + (wx / WORLD_W) * iw;
  const sy = (wy) => iy + (wy / WORLD_H) * ih;
  const from = state.mode === 'sail' ? state.boat : state.player;
  const target = state.missionIdx < MISSIONS.length
    ? world.islands[MISSIONS[state.missionIdx].to] : null;
  if (target) {
    // Rute emas tebal bercahaya: lapisan glow lebar, garis putus-putus
    // emas di atasnya, dan titik cahaya yang mengalir menuju tujuan.
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,140,40,0.5)'; ctx.lineWidth = 9;
    ctx.setLineDash([1, 13]); ctx.lineDashOffset = -state.time * 30;
    ctx.beginPath();
    ctx.moveTo(sx(from.x), sy(from.y));
    ctx.lineTo(sx(target.dock.x), sy(target.dock.y));
    ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]); ctx.lineDashOffset = -state.time * 34;
    ctx.beginPath();
    ctx.moveTo(sx(from.x), sy(from.y));
    ctx.lineTo(sx(target.dock.x), sy(target.dock.y));
    ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const f = (state.time * 0.16 + i / 3) % 1;
      const gx = sx(from.x) + (sx(target.dock.x) - sx(from.x)) * f;
      const gy = sy(from.y) + (sy(target.dock.y) - sy(from.y)) * f;
      drawGlow(ctx, gx, gy, 13, '#ffc93c', 0.85);
      ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#fff2b8'; ctx.fill();
    }
  }
  for (const isle of world.islands) {
    ctx.beginPath();
    ctx.ellipse(sx(isle.x), sy(isle.y), (isle.rx / WORLD_W) * iw, (isle.ry / WORLD_H) * ih, 0, 0, Math.PI * 2);
    ctx.fillStyle = isle.grass; ctx.fill();
    ctx.strokeStyle = PAL.sand; ctx.lineWidth = 2; ctx.stroke();
    for (const house of isle.houses) {
      ctx.fillStyle = house.roof;
      ctx.fillRect(sx(house.x) - 1.6, sy(house.y) - 1.2, 3.2, 2.4);
    }
    // Titik glow warna khas tiap pulau di tengahnya.
    drawGlow(ctx, sx(isle.x), sy(isle.y), 15, isle.accent, 0.6);
    ctx.beginPath(); ctx.arc(sx(isle.x), sy(isle.y), 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isle.accent; ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,216,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  if (target) {
    // Penanda tujuan berdenyut dengan glow emas dan bintang.
    const tx = sx(target.dock.x); const ty = sy(target.dock.y);
    drawGlow(ctx, tx, ty, 26, '#ffc93c', 0.85);
    const pulse = 8 + Math.sin(state.time * 5) * 3;
    ctx.beginPath(); ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff2b8'; ctx.fillText('★', tx, ty + 6);
  }
  // Ikon perahu pemain: layar putih dan lambung cokelat berbingkai emas.
  const bx = sx(state.boat.x); const by = sy(state.boat.y);
  drawGlow(ctx, bx, by, 20, '#ffb347', 0.7);
  ctx.save(); ctx.translate(bx, by);
  ctx.beginPath();
  ctx.moveTo(1, -14); ctx.lineTo(11, 3); ctx.lineTo(1, 3); ctx.closePath();
  ctx.fillStyle = '#fff3d6'; ctx.fill();
  ctx.strokeStyle = 'rgba(160,90,40,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -11); ctx.lineTo(-9, 3); ctx.lineTo(-1, 3); ctx.closePath();
  ctx.fillStyle = '#ffd9c2'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#57331d'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -15); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, 4); ctx.lineTo(13, 4); ctx.lineTo(8, 11); ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fillStyle = '#7a4a2b'; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  // Titik pemain menyala; saat berlayar digeser ke atas ikon perahu.
  const px = sx(from.x);
  const py = sy(from.y) - (state.mode === 'sail' ? 17 : 0);
  drawGlow(ctx, px, py, 18, '#ffffff', 0.85);
  ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#e8452c'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
  if (target) {
    // Label singkat pulau tujuan, dijepit di dalam minimap.
    const short = ['PELABUHAN', 'PASAR MALAM', 'MERCUSUAR', 'GUNUNG API',
      'KUIL BULAN', 'TELUK KORAL', 'PELANGI'][target.index] || target.name;
    const label = `★ ${short}`;
    ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center';
    const lw = ctx.measureText(label).width + 22;
    const lx = clamp(sx(target.x), ix + lw / 2 + 4, ix + iw - lw / 2 - 4);
    const above = sy(target.y) < iy + ih / 2;
    const ly = clamp(
      sy(target.y) + (above ? -30 : 30), iy + 16, iy + ih - 16,
    );
    pill(ctx, lx - lw / 2, ly - 12, lw, 24, 'rgba(120,24,40,0.94)', PAL.gold);
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText(label, lx, ly + 5);
  }
  ctx.restore();
  ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = PAL.goldSoft;
  ctx.fillText('PETA KEPULAUAN', x + 16, y + 26);
  ctx.textAlign = 'right'; ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('tekan M', x + w - 16, y + 26);
  ctx.restore();
}

// Kompas mawar kecil di pojok kiri atas untuk sampul (judul besar):
// huruf U/T/S/B, jarum merah ke utara, jarum emas ke pulau tujuan.
function drawCompassRose(ctx, state, world) {
  const cx = 74; const cy = 74; const r = 50;
  const from = state.mode === 'sail' ? state.boat : state.player;
  ctx.save();
  drawGlow(ctx, cx, cy, r + 26, '#ff8c42', 0.35);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = PAL.panel; ctx.fill();
  ctx.lineWidth = 3.4; ctx.strokeStyle = PAL.panelEdge; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,220,160,0.45)'; ctx.stroke();
  // Garis mata angin diagonal samar.
  ctx.strokeStyle = 'rgba(255,233,201,0.4)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
    ctx.stroke();
  }
  // Jarum emas menuju pulau tujuan misi.
  if (state.missionIdx < MISSIONS.length) {
    const target = world.islands[MISSIONS[state.missionIdx].to];
    const a = Math.atan2(target.dock.y - from.y, target.dock.x - from.x);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(r - 15, 0); ctx.lineTo(-8, -7); ctx.lineTo(-3, 0); ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fillStyle = PAL.gold; ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  // Jarum utara merah kecil.
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 13); ctx.lineTo(cx - 6, cy - 12); ctx.lineTo(cx + 6, cy - 12);
  ctx.closePath(); ctx.fillStyle = '#e8452c'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6d8'; ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(24,10,48,0.9)';
  const letters = [['U', 0, -r + 24, '#ff8c42'], ['T', r - 17, 6, '#ffe9c9'],
    ['S', 0, r - 11, '#ffe9c9'], ['B', -r + 17, 6, '#ffe9c9']];
  for (const [letter, dx, dy, color] of letters) {
    ctx.strokeText(letter, cx + dx, cy + dy);
    ctx.fillStyle = color;
    ctx.fillText(letter, cx + dx, cy + dy);
  }
  ctx.restore();
}

// Kompas di atas tengah dengan penanda arah tujuan.
export function drawCompass(ctx, state, world) {
  if (state.bigTitle) { drawCompassRose(ctx, state, world); return; }
  const cx = VIEW_W / 2; const y = 18; const w = 330;
  ctx.save();
  pill(ctx, cx - w / 2, y, w, 44, PAL.panel, 'rgba(255,179,71,0.85)');
  const from = state.mode === 'sail' ? state.boat : state.player;
  const heading = state.mode === 'sail'
    ? state.boat.angle : Math.atan2(state.player.vy || 0, state.player.vx || 1);
  const points = [
    ['U', -Math.PI / 2], ['TL', -Math.PI * 0.75], ['B', Math.PI],
    ['BD', Math.PI * 0.75], ['S', Math.PI / 2], ['TG', Math.PI * 0.25],
    ['T', 0], ['TR', -Math.PI * 0.25],
  ];
  ctx.textAlign = 'center';
  const offset = (angle) => {
    let d = angle - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  for (const [label, angle] of points) {
    const px = cx + (offset(angle) / Math.PI) * (w / 2 - 18);
    if (px < cx - w / 2 + 16 || px > cx + w / 2 - 16) continue;
    ctx.font = `900 ${label.length > 1 ? 15 : 20}px ${FONT}`;
    ctx.fillStyle = label === 'U' ? '#ff8c42' : '#ffe9c9';
    ctx.fillText(label, px, y + 30);
  }
  if (state.missionIdx < MISSIONS.length) {
    const target = world.islands[MISSIONS[state.missionIdx].to];
    const angle = Math.atan2(target.dock.y - from.y, target.dock.x - from.x);
    const px = clamp(cx + (offset(angle) / Math.PI) * (w / 2 - 18), cx - w / 2 + 16, cx + w / 2 - 16);
    ctx.beginPath();
    ctx.moveTo(px, y + 6); ctx.lineTo(px - 8, y + 18); ctx.lineTo(px + 8, y + 18);
    ctx.closePath(); ctx.fillStyle = PAL.gold; ctx.fill();
  }
  ctx.restore();
}

// Penghitung koin dan misi di pojok kanan atas.
export function drawCounters(ctx, state) {
  if (state.bigTitle) return;
  const w = 300; const x = VIEW_W - w - 22; const y = 18;
  ctx.save();
  pill(ctx, x, y, w, 50, PAL.panel, PAL.panelEdge);
  drawGlow(ctx, x + 34, y + 25, 24, '#ffc93c', 0.8);
  ctx.beginPath(); ctx.arc(x + 34, y + 25, 14, 0, Math.PI * 2);
  ctx.fillStyle = PAL.gold; ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#8a5a00';
  ctx.fillText('K', x + 34, y + 31);
  ctx.textAlign = 'left'; ctx.font = `900 26px ${FONT}`; ctx.fillStyle = '#fff6d8';
  ctx.fillText(`${state.coins}`, x + 58, y + 34);
  const coinW = ctx.measureText(`${state.coins}`).width;
  ctx.font = `700 18px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('koin', x + 66 + coinW, y + 34);
  ctx.textAlign = 'right'; ctx.font = `900 22px ${FONT}`; ctx.fillStyle = PAL.goldSoft;
  ctx.fillText(`Misi ${Math.min(state.missionIdx + 1, 6)}/6`, x + w - 20, y + 34);
  ctx.restore();
}

// Petunjuk kontrol kecil dan perintah interaksi yang sedang berlaku.
export function drawHints(ctx, state) {
  ctx.save(); ctx.textAlign = 'center';
  if (state.prompt) {
    ctx.font = `900 26px ${FONT}`;
    const w = ctx.measureText(state.prompt).width + 56;
    const y = VIEW_H - 128;
    drawGlow(ctx, VIEW_W / 2, y + 28, w * 0.55, '#ffb347', 0.4);
    pill(ctx, VIEW_W / 2 - w / 2, y, w, 56, 'rgba(120,24,40,0.94)', PAL.gold);
    ctx.fillStyle = '#fff6d8';
    ctx.fillText(state.prompt, VIEW_W / 2, y + 38);
  }
  if (state.bigTitle) { ctx.restore(); return; }
  const hint = state.mode === 'sail'
    ? 'WASD / panah: berlayar • E: turun di dermaga • M: peta • klik: tuju titik'
    : 'WASD / panah: berjalan • E: naik perahu • M: peta besar • klik: tuju titik';
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(hint).width + 44;
  pill(ctx, VIEW_W / 2 - w / 2, VIEW_H - 46, w, 36, 'rgba(24,12,52,0.78)', 'rgba(255,179,71,0.65)');
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 22);
  ctx.restore();
}

// Pengumuman besar di tengah layar (misi selesai dan sebagainya).
export function drawToast(ctx, state) {
  if (!state.toast || state.toastT <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(state.toastT, 0, 1);
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = `900 46px ${FONT}`;
  const w = ctx.measureText(state.toast).width + 80;
  const y = 196;
  drawGlow(ctx, VIEW_W / 2, y + 40, w * 0.6, '#ffb347', 0.45);
  pill(ctx, VIEW_W / 2 - w / 2, y, w, 80, 'rgba(120,24,40,0.94)', PAL.gold);
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(26,8,48,0.9)';
  ctx.strokeText(state.toast, VIEW_W / 2, y + 54);
  ctx.fillStyle = '#fff6d8';
  ctx.fillText(state.toast, VIEW_W / 2, y + 54);
  if (state.toastSub) {
    ctx.font = `700 23px ${FONT}`; ctx.fillStyle = '#ffe9c9';
    ctx.fillText(state.toastSub, VIEW_W / 2, y + 116);
  }
  ctx.restore();
}

// Peta besar seluruh kepulauan senja dengan label dan rute emas tebal.
export function drawBigMap(ctx, state, world) {
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(12,5,34,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 56; const y = 40; const w = VIEW_W - 112; const h = VIEW_H - 80;
  panel(ctx, x, y, w, h);
  const ix = x + 26; const iy = y + 86; const iw = w - 52; const ih = h - 122;
  const sea = ctx.createLinearGradient(0, iy, 0, iy + ih);
  sea.addColorStop(0, '#4a2168'); sea.addColorStop(0.45, '#27306e');
  sea.addColorStop(1, '#10163f');
  roundRectPath(ctx, ix, iy, iw, ih, 16);
  ctx.fillStyle = sea; ctx.fill();
  ctx.save();
  roundRectPath(ctx, ix, iy, iw, ih, 16); ctx.clip();
  drawGlow(ctx, ix + iw / 2, iy - 40, 420, '#ff7b3c', 0.4);
  const sx = (wx) => ix + (wx / WORLD_W) * iw;
  const sy = (wy) => iy + (wy / WORLD_H) * ih;
  for (const fl of world.floatLanterns) {
    ctx.beginPath(); ctx.arc(sx(fl.x), sy(fl.y), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = fl.color; ctx.fill();
  }
  const from = state.mode === 'sail' ? state.boat : state.player;
  if (state.missionIdx < MISSIONS.length) {
    const target = world.islands[MISSIONS[state.missionIdx].to];
    const routePath = () => {
      ctx.beginPath();
      ctx.moveTo(sx(state.boat.x), sy(state.boat.y));
      ctx.quadraticCurveTo(
        sx((state.boat.x + target.dock.x) / 2), sy((state.boat.y + target.dock.y) / 2) - 44,
        sx(target.dock.x), sy(target.dock.y),
      );
    };
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,150,50,0.45)'; ctx.lineWidth = 13;
    ctx.setLineDash([2, 22]); ctx.lineDashOffset = -state.time * 34;
    routePath(); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6.5;
    ctx.setLineDash([20, 15]); ctx.lineDashOffset = -state.time * 48;
    routePath(); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const isle of world.islands) {
    ctx.beginPath();
    ctx.ellipse(sx(isle.x), sy(isle.y), (isle.rx / WORLD_W) * iw + 8, (isle.ry / WORLD_H) * ih + 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = PAL.sand; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sx(isle.x), sy(isle.y), (isle.rx / WORLD_W) * iw, (isle.ry / WORLD_H) * ih, 0, 0, Math.PI * 2);
    ctx.fillStyle = isle.grass; ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,60,0.7)'; ctx.lineWidth = 2.4; ctx.stroke();
    // Alun-alun, rumah, kios, dan pohon sebagai titik-titik kecil.
    ctx.beginPath();
    ctx.ellipse(sx(isle.plaza.x), sy(isle.plaza.y), (isle.plaza.r / WORLD_W) * iw * 1.24, (isle.plaza.r / WORLD_H) * ih, 0, 0, Math.PI * 2);
    ctx.fillStyle = PAL.plazaLight; ctx.fill();
    for (const house of isle.houses) {
      ctx.fillStyle = house.roof;
      ctx.fillRect(sx(house.x) - 4, sy(house.y) - 3, 8, 6);
    }
    for (const stall of isle.stalls) {
      ctx.beginPath(); ctx.arc(sx(stall.x), sy(stall.y), 3.4, 0, Math.PI * 2);
      ctx.fillStyle = stall.c1; ctx.fill();
    }
    for (const tree of isle.trees) {
      ctx.beginPath(); ctx.arc(sx(tree.x), sy(tree.y), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#175c40'; ctx.fill();
    }
    for (let i = 0; i < isle.lanterns.length; i += 4) {
      const l = isle.lanterns[i];
      ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 2.6, 0, Math.PI * 2);
      ctx.fillStyle = l.color; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(sx(isle.dock.x), sy(isle.dock.y), 5, 0, Math.PI * 2);
    ctx.fillStyle = '#c98d54'; ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (const isle of world.islands) {
    ctx.font = `900 23px ${FONT}`;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(24,10,48,0.92)';
    const ly = sy(isle.y) - (isle.ry / WORLD_H) * ih - 14;
    ctx.strokeText(isle.name, sx(isle.x), ly);
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(isle.name, sx(isle.x), ly);
  }
  if (state.missionIdx < MISSIONS.length) {
    const target = world.islands[MISSIONS[state.missionIdx].to];
    const pulse = 13 + Math.sin(state.time * 5) * 4;
    ctx.beginPath(); ctx.arc(sx(target.dock.x), sy(target.dock.y), pulse, 0, Math.PI * 2);
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.font = `900 21px ${FONT}`; ctx.fillStyle = PAL.gold;
    ctx.fillText('★ TUJUAN', sx(target.dock.x), sy(target.dock.y) + 40);
  }
  drawGlow(ctx, sx(from.x), sy(from.y), 34, '#ffffff', 0.85);
  ctx.beginPath(); ctx.arc(sx(from.x), sy(from.y), 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e8452c'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.font = `900 22px ${FONT}`;
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(24,10,48,0.92)';
  ctx.strokeText('★ KAMU', sx(from.x), sy(from.y) - 22);
  ctx.fillStyle = '#fff6d8'; ctx.fillText('★ KAMU', sx(from.x), sy(from.y) - 22);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.font = `900 42px ${FONT}`;
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(26,8,48,0.92)';
  ctx.strokeText('PETA KEPULAUAN SENJA', x + 28, y + 58);
  const grad = ctx.createLinearGradient(0, y + 16, 0, y + 62);
  grad.addColorStop(0, '#fff8dc'); grad.addColorStop(1, '#ff8c42');
  ctx.fillStyle = grad; ctx.fillText('PETA KEPULAUAN SENJA', x + 28, y + 58);
  ctx.textAlign = 'right'; ctx.font = `700 20px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('M / klik untuk menutup', x + w - 28, y + 56);
  if (state.missionIdx < MISSIONS.length) {
    const mission = MISSIONS[state.missionIdx];
    const target = world.islands[mission.to];
    ctx.textAlign = 'left'; ctx.font = `900 23px ${FONT}`; ctx.fillStyle = PAL.goldSoft;
    ctx.fillText(
      `Misi ${state.missionIdx + 1}/6: antar ${mission.item} ke ${target.name} — hadiah ${mission.reward} koin`,
      x + 28, y + h - 18,
    );
  }
  ctx.restore();
}

// Seluruh HUD untuk satu bingkai.
export function drawHud(ctx, state, world) {
  if (state.mapOpen) {
    drawBigMap(ctx, state, world);
    drawMissionPanel(ctx, state, world, 74, 116);
    return;
  }
  drawTitle(ctx, state);
  drawCompass(ctx, state, world);
  drawCounters(ctx, state);
  drawMissionPanel(ctx, state, world);
  drawMinimap(ctx, state, world);
  drawHints(ctx, state);
  drawToast(ctx, state);
}
