// LENTERA SENJA — mode potret (?shot=cover|sail|market|map&seed=1).
// Kamera dan keadaan ditempatkan tetap dan waktu dibekukan, sehingga
// seed yang sama selalu menghasilkan gambar yang sama.

import { makeRng } from './config.js';
import { makeFirework } from './render.js';

export function applyShot(state, world, name) {
  const rng = makeRng(world.seed * 331 + 7);
  const pelabuhan = world.islands[0];
  const pasar = world.islands[1];
  Object.assign(state, {
    shot: name, prompt: '', toast: '', toastT: 0,
    mapOpen: false, bigTitle: false, carrying: true,
  });

  if (name === 'cover') {
    // Kota pelabuhan festival paling padat memenuhi bingkai.
    state.time = 2.35; state.mode = 'walk'; state.missionIdx = 0;
    state.coins = 250; state.bigTitle = true;
    state.player.x = pelabuhan.plaza.x + 64;
    state.player.y = pelabuhan.plaza.y + 216;
    state.player.face = 1; state.player.moving = false;
    state.boat.x = pelabuhan.dock.x - 74;
    state.boat.y = pelabuhan.dock.y - 48;
    state.boat.angle = -0.42;
    state.cam.x = pelabuhan.x + 6;
    state.cam.y = pelabuhan.y + 118;
    state.cam.zoom = 0.86;
    // Dua ledakan besar beda warna di sudut kiri-atas dan kanan-atas
    // langit sampul, ditambah ledakan sedang di sisi kiri dan kanan.
    state.fireworks = [
      makeFirework(rng, pelabuhan.x - 558, pelabuhan.y - 231, '#ff5d8f', 1.1, 1.9),
      makeFirework(rng, pelabuhan.x + 570, pelabuhan.y - 237, '#ffd93c', 1.0, 1.85),
      makeFirework(rng, pelabuhan.x - 540, pelabuhan.y + 190, '#4db6ff', 1.45, 1.35),
      makeFirework(rng, pelabuhan.x + 520, pelabuhan.y + 120, '#7be495', 1.5, 1.35),
    ];
  } else if (name === 'sail') {
    // Berlayar senja mengikuti rute emas menuju Pasar Malam Rempah.
    state.time = 5.6; state.mode = 'sail'; state.missionIdx = 0; state.coins = 250;
    state.boat.x = 1740; state.boat.y = 1406;
    state.boat.angle = Math.atan2(pasar.dock.y - 1406, pasar.dock.x - 1740);
    state.boat.moving = true;
    state.player.x = state.boat.x; state.player.y = state.boat.y;
    state.cam.x = 1860; state.cam.y = 1030; state.cam.zoom = 0.73;
    state.fireworks = [
      makeFirework(rng, pasar.x + 360, pasar.y - 300, '#ff8c42', 1.2, 1.4),
      makeFirework(rng, 1420, 760, '#ff5d8f', 1.55, 1.5),
    ];
  } else if (name === 'market') {
    // Pasar malam padat dari dekat: kios, warga, rentengan lampion.
    state.time = 8.2; state.mode = 'walk'; state.missionIdx = 1; state.coins = 370;
    state.player.x = pasar.plaza.x - 10;
    state.player.y = pasar.plaza.y + 196;
    state.player.face = 1; state.player.moving = false;
    state.boat.x = pasar.dock.x; state.boat.y = pasar.dock.y;
    state.boat.angle = pasar.dockAngle;
    state.cam.x = pasar.x; state.cam.y = pasar.y + 66; state.cam.zoom = 1.12;
    state.fireworks = [
      makeFirework(rng, pasar.x - 440, pasar.y - 320, '#ffd93c', 1.25, 1.4),
      makeFirework(rng, pasar.x + 450, pasar.y - 290, '#ff5d5d', 1.6, 1.4),
    ];
  } else if (name === 'map') {
    // Peta besar kepulauan senja dengan rute emas dan panel misi.
    state.time = 3.4; state.mode = 'walk'; state.missionIdx = 0;
    state.coins = 250; state.mapOpen = true;
    state.player.x = pelabuhan.plaza.x;
    state.player.y = pelabuhan.plaza.y + 120;
    state.boat.x = pelabuhan.dock.x; state.boat.y = pelabuhan.dock.y;
    state.boat.angle = pelabuhan.dockAngle;
    state.cam.x = pelabuhan.x; state.cam.y = pelabuhan.y; state.cam.zoom = 0.9;
    state.fireworks = [];
  }
  return state;
}
