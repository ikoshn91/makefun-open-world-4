// LENTERA SENJA — suara WebAudio: musik ambien pentatonik lembut, debur ombak,
// langkah kaki, cipratan air, dan bunyi koin saat misi selesai.
// Suara baru mulai setelah interaksi pertama pemain (aturan peramban).

export function createAudio() {
  let ctx = null;
  let master = null;
  let noteTimer = 0;
  let noteIndex = 0;

  // Tangga nada pentatonik hangat untuk petikan gamelan lembut.
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  const MELODY = [0, 2, 4, 3, 5, 4, 2, 1, 2, 4, 7, 5, 4, 3, 2, 0];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaves();
    return true;
  }

  // Ombak: derau cokelat yang disaring dan berayun pelan.
  function startWaves() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.05;
    source.connect(filter).connect(waveGain).connect(master);
    source.start();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(waveGain.gain);
    lfo.start();
  }

  function pluck(freq, when, volume, decay = 1.6) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = freq;
    const harmonic = ctx.createOscillator();
    harmonic.type = 'triangle'; harmonic.frequency.value = freq * 2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.32;
    osc.connect(gain);
    harmonic.connect(harmGain).connect(gain);
    gain.connect(master);
    osc.start(when); harmonic.start(when);
    osc.stop(when + decay + 0.1); harmonic.stop(when + decay + 0.1);
  }

  function noiseBurst(duration, freq, volume, type = 'bandpass') {
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  return {
    ensure,
    // Musik ambien: satu petikan lembut tiap ketukan, sesekali nada rendah.
    update(dt) {
      if (!ctx) return;
      noteTimer -= dt;
      if (noteTimer > 0) return;
      noteTimer = 0.62;
      const now = ctx.currentTime + 0.03;
      pluck(SCALE[MELODY[noteIndex % MELODY.length]], now, 0.1);
      if (noteIndex % 8 === 0) pluck(SCALE[0] / 2, now, 0.12, 3.2);
      if (noteIndex % 16 === 8) pluck(SCALE[4] / 2, now + 0.31, 0.08, 2.6);
      noteIndex++;
    },
    step() { noiseBurst(0.09, 300, 0.05, 'lowpass'); },
    splash() { noiseBurst(0.42, 900, 0.14); },
    board() {
      if (!ctx) return;
      pluck(392, ctx.currentTime, 0.14, 0.9);
      pluck(523.25, ctx.currentTime + 0.12, 0.14, 1.1);
    },
    coin() {
      if (!ctx) return;
      [659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        pluck(freq, ctx.currentTime + i * 0.11, 0.16, 1.4);
      });
      noiseBurst(0.5, 2400, 0.05, 'highpass');
    },
    firework() {
      noiseBurst(0.7, 160, 0.16, 'lowpass');
      noiseBurst(0.35, 3200, 0.05, 'highpass');
    },
  };
}
