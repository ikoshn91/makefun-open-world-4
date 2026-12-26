// LENTERA SENJA — masukan papan ketik dan tetikus.
// Modul ini hanya mencatat keadaan tombol dan antrean klik; main.js yang bertindak.

import { VIEW_H, VIEW_W } from './config.js';

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};

export function createInput(canvas, hooks) {
  const held = { up: false, down: false, left: false, right: false };
  const clicks = [];
  let interactQueued = false;
  let mapQueued = false;

  window.addEventListener('keydown', (event) => {
    const dir = MOVE_KEYS[event.code];
    if (dir) {
      held[dir] = true; event.preventDefault(); hooks.onFirstGesture();
    } else if (event.code === 'KeyE' || event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) interactQueued = true;
      event.preventDefault(); hooks.onFirstGesture();
    } else if (event.code === 'KeyM') {
      if (!event.repeat) mapQueued = true;
      hooks.onFirstGesture();
    } else if (event.code === 'Escape') {
      mapQueued = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = MOVE_KEYS[event.code];
    if (dir) held[dir] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    hooks.onFirstGesture();
    const rect = canvas.getBoundingClientRect();
    // Koordinat layar permainan selalu 1280x800, berapa pun ukuran tampilannya.
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    });
  });

  return {
    held,
    takeClicks() {
      const out = clicks.slice();
      clicks.length = 0;
      return out;
    },
    takeInteract() {
      const value = interactQueued;
      interactQueued = false;
      return value;
    },
    takeMapToggle() {
      const value = mapQueued;
      mapQueued = false;
      return value;
    },
  };
}
