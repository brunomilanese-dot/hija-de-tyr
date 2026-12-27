'use strict';
/* ===== Música y efectos generados con WebAudio ===== */
const AU = { ctx: null, mode: 'off', want: 'off', step: 0, next: 0, root: 146.83, muted: false, act: 0 };
const SCALE = [0, 2, 3, 5, 7, 8, 10], PROG = [0, 5, 2, 6];
const MEL = [
  [[0, 4, 4], [4, 7, 4], [8, 6, 2], [10, 5, 2], [12, 4, 4]], [[0, 5, 6], [6, 4, 2], [8, 2, 4], [12, 4, 4]],
  [[0, 2, 4], [4, 4, 4], [8, 6, 4], [12, 7, 4]], [[0, 8, 6], [6, 7, 2], [8, 6, 4], [12, 4, 4]],
  [[0, 7, 2], [2, 8, 2], [4, 9, 4], [8, 7, 4], [12, 4, 4]], [[0, 5, 4], [4, 7, 4], [8, 9, 6], [14, 7, 2]],
  [[0, 9, 4], [4, 8, 2], [6, 7, 2], [8, 6, 4], [12, 4, 4]], [[0, 6, 4], [4, 4, 4], [8, 7, 8]]
];
/* iPhone: con el interruptor lateral en silencio, Safari calla el sonido de la página. Se pide la categoría "reproducción" (iOS 17+) y, como respaldo,
   se deja sonando en bucle un audio mudo: con eso el juego suena aunque el teléfono esté en silencio. */
function auUnmute() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { }
  try { if (!AU.sil) { const n = 4410, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 44100, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
      const el = AU.sil = document.createElement('audio'); el.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); el.loop = true; el.setAttribute('playsinline', ''); el.setAttribute('x-webkit-airplay', 'deny'); el.preload = 'auto'; }
    if (AU.sil.paused) { const p = AU.sil.play(); if (p && p.catch) p.catch(() => { }); } } catch (e) { }
}
function auInit() {
  auUnmute();
  if (AU.ctx) { if (AU.ctx.state !== 'running') { const p = AU.ctx.resume(); if (p && p.catch) p.catch(() => { }); } return; }
  try {
    const c = AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AU.master = c.createGain(); AU.master.gain.value = .8; const comp = c.createDynamicsCompressor(); AU.master.connect(comp); comp.connect(c.destination);
    AU.mus = c.createGain(); AU.mus.gain.value = .5; AU.mus.connect(AU.master);
    AU.sfx = c.createGain(); AU.sfx.gain.value = .85; AU.sfx.connect(AU.master);
    AU.dly = c.createDelay(1); AU.dly.delayTime.value = .31; const fb = c.createGain(); fb.gain.value = .38; const lp = c.createBiquadFilter(); lp.frequency.value = 2200;
    AU.dly.connect(lp); lp.connect(fb); fb.connect(AU.dly); lp.connect(AU.master);
    AU.send = c.createGain(); AU.send.gain.value = .35; AU.send.connect(AU.dly);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.noise = nb;
    AU.next = c.currentTime + .1; setInterval(auTick, 40);
  } catch (e) { AU.ctx = null; }
}
function auMute() { AU.muted = !AU.muted; if (AU.master) AU.master.gain.value = AU.muted ? 0 : .8; }
function setMusic(m, act) { AU.want = m; if (act !== undefined) { AU.act = act; AU.root = [146.83, 130.81, 164.81][act]; } }
function deg(n, oct) { const o = Math.floor(n / 7), i = ((n % 7) + 7) % 7; return AU.root * Math.pow(2, (SCALE[i] + 12 * (o + (oct || 0))) / 12); }
function tone(type, f, t, dur, vol, o) {
  o = o || {}; const c = AU.ctx, osc = c.createOscillator(), g = c.createGain(); osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (o.glide) osc.frequency.exponentialRampToValueAtTime(o.glide, t + dur); if (o.det) osc.detune.value = o.det;
  if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.2; lg.gain.value = f * .008; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + .3); }
  const a = o.att || .005; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
  if (o.sus) { g.gain.setValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur + (o.rel || .1)); } else g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let out = g; if (o.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; f2.Q.value = o.q || .7; g.connect(f2); out = f2; }
  osc.connect(g); out.connect(o.dest || AU.mus); if (o.send) out.connect(AU.send);
  osc.start(t); osc.stop(t + dur + (o.rel || .1) + .05);
}
function noise(t, dur, vol, o) {
  o = o || {}; const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = AU.noise; s.loop = true;
  f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 1;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(o.dest || AU.sfx); if (o.send) g.connect(AU.send); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
function taiko(t, vol, hi) { tone('sine', hi ? 150 : 105, t, .32, vol, { glide: hi ? 70 : 42 }); noise(t, .06, vol * .5, { f: 900, dest: AU.mus, q: .6 }); }
/* ---- música grabada: banda sonora de 0 A.D. (c) Wildfire Games, CC BY-SA 3.0; ver music/CREDITS.txt ---- */
const MUS = { buf: {}, load: {}, bad: {}, pos: {}, base: { cur: null, inst: [], nextAt: 0, started: false, g: null, lv: 1 }, perc: { cur: null, inst: [], nextAt: 0, started: false, g: null, lv: 1 } };
const MTRK = { honor: [.95, 2.5], celtic: [.8, 3], gaul: [.8, 3], calm: [.9, 3], taiko1: [.8, 1.2], taiko2: [.9, 1.5] };
const MEXP = ['celtic', 'gaul', 'calm'];
function musLoad(id) {
  if (MUS.buf[id] || MUS.load[id] || MUS.bad[id] >= 2) return; MUS.load[id] = 1;
  fetch('music/' + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => AU.ctx.decodeAudioData(a, ok, no))).then(b => { MUS.buf[id] = b; MUS.load[id] = 0; }).catch(() => { MUS.load[id] = 0; MUS.bad[id] = (MUS.bad[id] || 0) + 1; });
}
/* dos capas que suenan a la vez: la melodía del acto (base) y los tambores (perc). Al entrar en combate la melodía NO se corta: baja un poco y los tambores
   entran por encima con un fundido lento; al terminar, los tambores se apagan despacio y la melodía vuelve a subir. Nada cambia de golpe. */
function musGain(ch) { if (!ch.g) { ch.g = AU.ctx.createGain(); ch.g.gain.value = ch.lv; ch.f = AU.ctx.createBiquadFilter(); ch.f.type = 'lowpass'; ch.f.frequency.value = 18000; ch.f.Q.value = .5; ch.g.connect(ch.f); ch.f.connect(AU.mus); } return ch.g; }
function musStart(ch, id, when, offset, fadeIn) {
  const c = AU.ctx, b = MUS.buf[id], s = c.createBufferSource(), g = c.createGain(), v = MTRK[id][0], X = MTRK[id][1], end = when + (b.duration - offset);
  s.buffer = b; s.connect(g); g.connect(musGain(ch)); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v * .35, when + fadeIn * .5); g.gain.linearRampToValueAtTime(v, when + fadeIn); g.gain.setValueAtTime(v, Math.max(when + fadeIn, end - X)); g.gain.linearRampToValueAtTime(0, end); s.start(when, offset);
  ch.inst.push({ s, g, when, offset, end }); ch.nextAt = end - X;
}
function musStop(ch, fade) {
  const c = AU.ctx, t = c.currentTime, last = ch.inst[ch.inst.length - 1]; if (last && ch.cur) MUS.pos[ch.cur] = Math.max(0, last.offset + (t - last.when));
  for (const i of ch.inst) { try { const v = i.g.gain.value; i.g.gain.cancelScheduledValues(t); i.g.gain.setValueAtTime(v, t); i.g.gain.setTargetAtTime(0, t, fade / 3.5); i.s.stop(t + fade + .1); } catch (e) { } } ch.inst = [];
}
function musCh(ch, want, fadeOut, fadeIn, resume) {
  const t = AU.ctx.currentTime;
  if (want !== ch.cur) { if (ch.cur) musStop(ch, fadeOut); ch.cur = want; ch.started = false; }
  if (!want || !MUS.buf[want]) { if (want) musLoad(want); return; }
  if (!ch.started) { ch.started = true; let off = resume ? (MUS.pos[want] || 0) : 0; if (off > MUS.buf[want].duration - 10) off = 0; musStart(ch, want, t + .05, off, fadeIn); }
  else if (t > ch.nextAt - .25) { ch.inst = ch.inst.filter(i => i.end > t); musStart(ch, want, Math.max(t + .02, ch.nextAt), 0, MTRK[want][1]); }
}
function musTick() {
  const c = AU.ctx, m = AU.want, t = c.currentTime, exp = MEXP[AU.act] || 'celtic';
  const base = m === 'off' ? null : m === 'story' ? 'honor' : exp, perc = m === 'combat' ? 'taiko1' : m === 'boss' ? 'taiko2' : null;
  const keep = [base, perc, exp, m === 'boss' ? null : 'taiko1']; for (const k in MUS.buf) if (!keep.includes(k) && k !== MUS.base.cur && k !== MUS.perc.cur) delete MUS.buf[k];
  if (m !== 'off') { musLoad(exp); if (m !== 'boss') musLoad('taiko1'); }
  // la melodía cede sitio a los tambores sin desaparecer
  const lv = perc === 'taiko2' ? .42 : perc ? .6 : 1; if (lv !== MUS.base.lv) { MUS.base.lv = lv; musGain(MUS.base).gain.setTargetAtTime(lv, t, lv < 1 ? .5 : 1.1); MUS.base.f.frequency.setTargetAtTime(lv < 1 ? 2400 : 18000, t, lv < 1 ? .4 : 1.3); }
  musCh(MUS.base, base, base === null ? 1.8 : 2.2, 2, true);
  musCh(MUS.perc, perc, 3.2, perc === 'taiko2' ? .8 : 1.8, false);
  AU.synth = !!base && !MUS.buf[base] && MUS.bad[base] >= 2;
}
function auTick() {
  const c = AU.ctx; if (!c || c.state !== 'running') return; musTick();
  while (AU.next < c.currentTime + .22) {
    if (AU.mode !== AU.want && AU.step % 16 === 0) AU.mode = AU.want;
    const m = !AU.synth ? 'off' : AU.mode === 'story' ? 'explore' : AU.mode, bpm = m === 'boss' ? (AU.act === 2 ? 140 : 130) : m === 'combat' ? 108 : 84, sd = 60 / bpm / 4, t = AU.next, st = AU.step % 16, bar = Math.floor(AU.step / 16);
    if (m !== 'off') {
      const ch = PROG[bar % 4];
      if (st === 0) {
        for (const [dg, oc, dt] of [[ch, 0, -6], [ch + 2, 0, 5], [ch + 4, 0, -3], [ch, 1, 7]]) tone('sawtooth', deg(dg, oc), t, sd * 16, m === 'boss' ? .045 : .038, { att: .5, sus: 1, rel: .6, lp: m === 'boss' ? 1500 : 850, det: dt });
        if (m !== 'boss') tone('triangle', deg(ch, -1), t, sd * 14, .16, { att: .03, sus: 1, rel: .4 });
      }
      if (m === 'boss' || m === 'combat') {
        if (st % 2 === 0) { const oc = (st === 6 || st === 14) ? 0 : -1; tone('sawtooth', deg(ch, oc), t, sd * 1.7, m === 'boss' ? .13 : .08, { lp: 420, q: 3 }); }
        const kick = m === 'boss' ? [0, 3, 6, 8, 11, 14] : [0, 8, 11]; if (kick.includes(st)) taiko(t, m === 'boss' ? .5 : .32, false);
        if (st === 4 || st === 12) { taiko(t, .26, true); noise(t, .12, .13, { f: 3200, dest: AU.mus, q: .8 }); }
        if (m === 'boss' && st % 2 === 1) noise(t, .04, .035, { f: 7000, dest: AU.mus, type: 'highpass' });
        if (m === 'boss' && bar % 2 === 1 && st >= 12) taiko(t, .3 + (st - 12) * .06, st % 2 === 1);
      }
      if (st % 2 === 0 && (m !== 'boss' || st % 4 === 0)) { const pat = [0, 2, 4, 7, 9, 7, 4, 2], dg = ch + pat[(st / 2 + bar) % 8]; tone('triangle', deg(dg, 1), t, .5, m === 'explore' ? .075 : .05, { send: 1 }); }
      const phrase = MEL[(bar % 8)], play = m === 'boss' || (bar % 16 >= 4);
      if (play) for (const n of phrase) if (n[0] === st) {
        if (m === 'boss') { tone('sawtooth', deg(n[1], 1), t, sd * n[2] * .95, .06, { att: .02, sus: 1, rel: .12, lp: 2600, det: -7, send: 1 }); tone('sawtooth', deg(n[1], 1), t, sd * n[2] * .95, .05, { att: .02, sus: 1, rel: .12, lp: 2600, det: 8 }); tone('square', deg(n[1], 0), t, sd * n[2] * .9, .025, { att: .02, sus: 1, lp: 1200 }); }
        else { tone('sine', deg(n[1], 1), t, sd * n[2], .11, { att: .07, sus: 1, rel: .25, vib: 1, send: 1 }); tone('sine', deg(n[1], 2), t, sd * n[2], .018, { att: .07, sus: 1, rel: .2 }); }
      }
    }
    AU.next += sd; AU.step++;
  }
}
const sfx = {
  ok() { return AU.ctx && AU.ctx.state === 'running'; },
  // --- heroína: ligero (hojas gemelas) / pesado (espadón) / carga ---
  light(i) { if (!this.ok()) return; const t = AU.ctx.currentTime, f = [2300, 2700, 2500, 1900][(i | 0) % 4]; noise(t, .085, .24, { f, f2: f * 2.6, q: 2.6 }); tone('triangle', f * .9, t, .045, .04, { glide: f * 1.7, dest: AU.sfx }); },
  heavy(n) { if (!this.ok()) return; const t = AU.ctx.currentTime, b = n === 7 ? 1.35 : n === 6 ? .85 : 1; noise(t, .34, .5, { f: 240 * b, f2: 2600 * b, q: 1.1 }); tone('sine', 150 * b, t, .3, .2, { glide: n === 7 ? 420 : 58, dest: AU.sfx }); },
  charge() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sawtooth', 82, t, .42, .09, { glide: 190, dest: AU.sfx, lp: 800, att: .08 }); noise(t, .4, .1, { f: 260, f2: 1500, q: 2.2, att: .1 }); },
  chargeFull() { if (!this.ok()) return; const t = AU.ctx.currentTime; [[1320, .16], [1980, .11], [2640, .07]].forEach(([f, v], i) => tone('sine', f, t + i * .035, .55, v, { dest: AU.sfx, send: 1 })); noise(t, .12, .22, { f: 5200, q: .8 }); },
  release(k) { if (!this.ok()) return; const t = AU.ctx.currentTime, v = .55 + .45 * (k || 0); noise(t, .5, .6 * v, { f: 190, f2: 5200, q: .8 }); tone('sine', 112, t, .6, .7 * v, { glide: 30, dest: AU.sfx }); tone('sawtooth', 440, t, .3, .13 * v, { glide: 110, dest: AU.sfx, lp: 2000, send: 1 }); },
  cut(i) { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .055, .36, { f: 5400, f2: 2600, q: 1.3 }); tone('square', 640 + 70 * ((i | 0) % 4), t, .05, .1, { glide: 300, dest: AU.sfx, lp: 3400 }); },
  smash(h) { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .2, .6, { f: 1900, f2: 210, q: .7 }); tone('square', 112, t, .14, .26, { glide: 40, dest: AU.sfx, lp: 900 }); tone('sine', h ? 64 : 76, t, h ? .46 : .36, .7, { glide: 27, dest: AU.sfx }); },
  // combo ascendente: despegue (rise), cada impacto de la espiral sube de tono (spiral), remate hacia abajo (spike) y cráter (crater)
  rise() { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .42, .3, { f: 500, f2: 6200, q: 1.6 }); tone('triangle', 240, t, .4, .16, { glide: 1500, dest: AU.sfx, send: 1 }); tone('sine', 480, t + .05, .34, .08, { glide: 2100, dest: AU.sfx }); },
  spiral(i) { if (!this.ok()) return; const t = AU.ctx.currentTime, f = 880 * Math.pow(1.19, (i | 0) % 6); noise(t, .05, .3, { f: 6200, f2: 3000, q: 1.5 }); tone('triangle', f, t, .09, .13, { glide: f * 1.5, dest: AU.sfx, send: 1 }); tone('square', f * .5, t, .04, .06, { glide: f * .3, dest: AU.sfx, lp: 3000 }); },
  spike(h) { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .26, .6, { f: 4200, f2: 260, q: .8 }); tone('sawtooth', 620, t, .24, .2, { glide: 70, dest: AU.sfx, lp: 2400 }); tone('sine', h ? 70 : 96, t, .34, .6, { glide: 30, dest: AU.sfx }); },
  crater() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sine', 74, t, .7, .9, { glide: 22, dest: AU.sfx }); tone('square', 96, t, .16, .22, { glide: 38, dest: AU.sfx, lp: 700 }); noise(t, .5, .6, { f: 380, f2: 60, q: .6, type: 'lowpass' }); noise(t + .03, .3, .28, { f: 2400, f2: 500, q: .8, send: 1 }); },
  launch() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('triangle', 300, t, .26, .18, { glide: 1350, dest: AU.sfx, send: 1 }); noise(t, .22, .28, { f: 700, f2: 5200, q: 1.4 }); },
  slam() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sine', 118, t, .3, .55, { glide: 34, dest: AU.sfx }); noise(t, .22, .42, { f: 480, f2: 90, q: .6, type: 'lowpass' }); },
  slash(n) { if (!this.ok()) return; const t = AU.ctx.currentTime, big = n === 3 || n === 6; noise(t, big ? .26 : .16, big ? .5 : .34, { f: big ? 900 : 1500, f2: big ? 5200 : 6000, q: 1.6 }); },
  hit(h) { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .11, .5, { f: 2600, f2: 500, q: .8 }); tone('square', h ? 120 : 190, t, .09, .22, { glide: 50, dest: AU.sfx, lp: 1400 }); if (h) tone('sine', 82, t, .26, .5, { glide: 34, dest: AU.sfx }); },
  parry() { if (!this.ok()) return; const t = AU.ctx.currentTime; for (const [f, v] of [[1870, .22], [2790, .16], [4120, .1], [5330, .07], [987, .12]]) tone('sine', f, t, .7, v, { dest: AU.sfx, send: 1 }); noise(t, .05, .5, { f: 6000, q: .5 }); },
  block() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('triangle', 520, t, .12, .22, { glide: 260, dest: AU.sfx }); noise(t, .06, .3, { f: 3000 }); },
  hurt() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sawtooth', 220, t, .28, .28, { glide: 70, dest: AU.sfx, lp: 900 }); noise(t, .16, .4, { f: 700, q: .7 }); },
  jump() { if (!this.ok()) return; noise(AU.ctx.currentTime, .12, .13, { f: 700, f2: 2400, q: 2 }); },
  dash() { if (!this.ok()) return; noise(AU.ctx.currentTime, .2, .28, { f: 400, f2: 3600, q: 1.2 }); },
  thud() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sine', 90, t, .55, .8, { glide: 26, dest: AU.sfx }); noise(t, .4, .5, { f: 300, f2: 80, q: .6, type: 'lowpass' }); },
  howl(low) { if (!this.ok()) return; const t = AU.ctx.currentTime, b = low ? 150 : 210; for (const d of [-9, 0, 11]) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(b * .7, t); o.frequency.exponentialRampToValueAtTime(b * 1.9, t + .45); o.frequency.setValueAtTime(b * 1.9, t + .9); o.frequency.exponentialRampToValueAtTime(b * 1.1, t + 1.6); f.type = 'bandpass'; f.frequency.value = b * 3.2; f.Q.value = 2.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .25); g.gain.setValueAtTime(.2, t + 1); g.gain.exponentialRampToValueAtTime(.0001, t + 1.7); o.connect(f); f.connect(g); g.connect(AU.sfx); g.connect(AU.send); o.start(t); o.stop(t + 1.8); } },
  warn(red) { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sine', red ? 660 : 1320, t, .22, .2, { dest: AU.sfx, send: 1 }); tone('sine', red ? 990 : 1980, t + .04, .2, .12, { dest: AU.sfx }); },
  heal() { if (!this.ok()) return; const t = AU.ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, t + i * .07, .5, .16, { dest: AU.sfx, send: 1 })); },
  skill() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sawtooth', 220, t, .5, .16, { glide: 1320, dest: AU.sfx, lp: 3000, send: 1 }); noise(t, .45, .3, { f: 800, f2: 7000, q: 1.5, send: 1 }); },
  fire() { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .5, .5, { f: 200, f2: 2600, q: .7, type: 'lowpass' }); tone('sine', 70, t, .4, .4, { glide: 40, dest: AU.sfx }); },
  shard() { if (!this.ok()) return; const t = AU.ctx.currentTime; tone('sine', 2300, t, .3, .14, { glide: 900, dest: AU.sfx, send: 1 }); noise(t, .12, .28, { f: 5000, q: 1 }); },
  // pasar de diálogo: roce suave de pergamino + dos notas graves de arpa, muy bajito
  page() { if (!this.ok()) return; const t = AU.ctx.currentTime; noise(t, .16, .07, { f: 900, f2: 2600, q: .6, type: 'bandpass' }); tone('sine', 294, t + .02, .55, .07, { dest: AU.sfx, send: 1, att: .02 }); tone('sine', 440, t + .09, .6, .05, { dest: AU.sfx, send: 1, att: .02 }); },
  // pisada: golpe sordo muy bajo + roce de hojas (o crujido de nieve en la montaña)
  step(th) { if (!this.ok()) return; const t = AU.ctx.currentTime, v = .05 + Math.random() * .03; tone('sine', 92 + Math.random() * 16, t, .09, v * 1.6, { glide: 55, dest: AU.sfx }); noise(t, th === 2 ? .11 : .07, v * (th === 2 ? 1.5 : 1), { f: th === 2 ? 2600 : 1500, f2: th === 2 ? 900 : 700, q: .7, type: 'bandpass' }); },
  ui() { if (!this.ok()) return; tone('triangle', 880, AU.ctx.currentTime, .12, .12, { dest: AU.sfx, send: 1 }); },
  win() { if (!this.ok()) return; const t = AU.ctx.currentTime; [0, 2, 4, 7, 9].forEach((d, i) => tone('triangle', deg(d, 1), t + i * .13, 1.2, .16, { dest: AU.sfx, send: 1 })); }
};

/* ---------- efectos rehechos con recetas de síntesis por capas (aire + cuerpo + metal), pedidas a Gemini: sin pitidos de onda cuadrada ---------- */
function envSet(g, t, env) { g.setValueAtTime(0, t); env.forEach(([tt, v], i) => { if (i === 0) g.linearRampToValueAtTime(v, t + tt); else g.exponentialRampToValueAtTime(Math.max(v, .0001), t + tt); }); }
function sweep(p, t, pts) { p.setValueAtTime(pts[0][1], t + pts[0][0]); for (let i = 1; i < pts.length; i++) p.exponentialRampToValueAtTime(pts[i][1], t + pts[i][0]); }
function nz(t, pts, q, env, o) { o = o || {}; const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), end = env[env.length - 1][0]; s.buffer = AU.noise; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = q; sweep(f.frequency, t, pts); envSet(g.gain, t, env); s.connect(f); f.connect(g); g.connect(o.dest || AU.sfx); if (o.send) g.connect(AU.send); s.start(t, Math.random() * .5); s.stop(t + end + .05); }
function os(type, t, pts, env, o) { o = o || {}; const c = AU.ctx, osc = c.createOscillator(), g = c.createGain(), end = env[env.length - 1][0]; osc.type = type; sweep(osc.frequency, t, pts); if (o.det) osc.detune.value = o.det;
  if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = o.fm[0]; sweep(mg.gain, t, o.fm[1]); m.connect(mg); mg.connect(osc.frequency); m.start(t); m.stop(t + end + .05); }
  envSet(g.gain, t, env); let out = g; for (const [ty, fr, q] of o.fx || []) { const f = c.createBiquadFilter(); f.type = ty; if (Array.isArray(fr)) sweep(f.frequency, t, fr); else f.frequency.value = fr; f.Q.value = q || .7; out.connect(f); out = f; }
  osc.connect(g); out.connect(o.dest || AU.sfx); if (o.send) out.connect(AU.send); osc.start(t); osc.stop(t + end + .05); }
// la música se aparta un instante para dejar oír un golpe grande o el aullido
function duck(depth, hold) { const g = AU.mus.gain, t = AU.ctx.currentTime; try { g.cancelScheduledValues(t); g.setTargetAtTime(.5 * depth, t, .02); g.setTargetAtTime(.5, t + (hold || .08), .22); } catch (e) { } }
Object.assign(sfx, {
  light(i) { if (!this.ok()) return; const t = AU.ctx.currentTime, k = [1, 1.14, .93, 1.22][(i | 0) % 4]; nz(t, [[0, 700 * k], [.06, 2600 * k], [.15, 900 * k]], 3.5, [[.04, .6], [.15, .001]]); os('triangle', t, [[0, 1400 * k], [.05, 2100 * k], [.12, 1100 * k]], [[.03, .08], [.12, .001]], { fx: [['bandpass', 1800 * k, 6]] }); },
  heavy(n) { if (!this.ok()) return; const t = AU.ctx.currentTime, b = n === 7 ? 1.3 : n === 6 ? .85 : 1; nz(t, [[0, 180 * b], [.16, 680 * b], [.4, 140 * b]], 2.2, [[.14, .8], [.4, .001]]); os('sine', t, [[0, 130 * b], [.35, 55 * b]], [[.08, .4], [.38, .001]]); for (const f of [310, 465]) os('sawtooth', t, [[0, f * b]], [[.12, .07], [.38, .001]], { fx: [['bandpass', 950 * b, 8]] }); },
  cut(i) { if (!this.ok()) return; const t = AU.ctx.currentTime, k = [1, 1.07, .95, 1.12][(i | 0) % 4]; nz(t, [[0, 2400 * k]], 1.8, [[.002, .75], [.045, .001]]); for (const f of [980, 1510, 2340]) os('triangle', t, [[0, f * k]], [[.001, .11], [.14, .001]], { fx: [['highpass', 700]] }); for (const d of [.012, .026]) noise(t + d, .015, .4, { type: 'highpass', f: 1800 }); os('sine', t, [[0, 220], [.06, 95]], [[.002, .45], [.07, .001]]); },
  smash(h) { if (!this.ok()) return; const t = AU.ctx.currentTime, b = h ? .85 : 1; os('sine', t, [[0, 190 * b], [.09, 42 * b]], [[.002, .9], [.28, .001]]); for (const f of [420, 655, 1080, 1790]) os('sawtooth', t, [[0, f * b]], [[.002, .1], [.38, .001]], { fx: [['bandpass', [[0, 1200], [.3, 500]], 3]] }); noise(t, .22, .8, { type: 'lowpass', f: 6500, f2: 450, q: 2.5 }); noise(t, .45, .4, { type: 'lowpass', f: 220, q: .7 }); duck(.6); },
  // fuego fatuo: núcleo FM que cae de tono con una llamarada
  orb() { if (!this.ok()) return; const t = AU.ctx.currentTime; nz(t, [[0, 350], [.09, 2200]], 9, [[.08, .3], [.12, .001]]); os('sine', t + .06, [[0, 880], [.37, 240]], [[.012, .32], [.37, .001]], { fm: [310, [[0, 450], [.37, 40]]], send: 1 }); nz(t + .06, [[0, 1100], [.34, 300]], 2.5, [[.01, .4], [.34, .001]]); },
  // cuervo: graznido áspero con dos formantes, y el silbido del picado
  // cuervo: dos graznidos graves y roncos ("kraa-kraa"), más bajos y cortos que antes para que no chillen
  caw() { if (!this.ok()) return; const t = AU.ctx.currentTime; for (const d of [0, .2]) { for (const [f0, f1, v] of [[820, 640, .26], [1500, 1150, .14]]) os('sawtooth', t + d, [[0, 250], [.03, 285], [.16, 185]], [[.012, v], [.09, v * .8], [.17, .001]], { fm: [57, [[0, 60], [.16, 45]]], fx: [['bandpass', [[0, f0], [.16, f1]], 4]] }); nz(t + d, [[0, 1200], [.16, 800]], 1.4, [[.012, .1], [.17, .001]]); } },
  dive() { if (!this.ok()) return; const t = AU.ctx.currentTime; nz(t, [[0, 2800], [.45, 450]], 4, [[.2, .55], [.45, .001]]); for (let i = 0; i < 3; i++) noise(t + i * .09, .04, .3, { type: 'lowpass', f: 500 }); },
  // aullido del lobo gigante: sube, se sostiene con vibrato y cae; voz grave con una octava por debajo y aliento
  // aullido: tono casi puro (como un lobo de verdad, no una sirena), sube despacio, se sostiene con un leve temblor y cae; un segundo lobo responde más lejos
  howl(low) { if (!this.ok()) return; const t = AU.ctx.currentTime, b = low ? .7 : 1;
    const voice = (t0, k, v, L) => { const P = [[0, 300 * k], [.55 * L, 560 * k], [.75 * L, 590 * k], [1.9 * L, 570 * k], [2.7 * L, 380 * k]], vib = [5.2, [[0, .01], [.8 * L, 1], [1.4 * L, 7 * k], [2.6 * L, 3 * k]]];
      os('sine', t0, P, [[.5 * L, v], [1.9 * L, v * .85], [2.75 * L, .001]], { fm: vib, send: 1 });
      os('triangle', t0, P, [[.6 * L, v * .45], [1.8 * L, v * .35], [2.7 * L, .001]], { fm: vib, fx: [['lowpass', [[0, 900 * k], [.7 * L, 1700 * k], [2.7 * L, 800 * k]], .8]], send: 1 });
      os('sine', t0, P.map(([a, f]) => [a, f * 2]), [[.7 * L, v * .12], [1.7 * L, v * .08], [2.5 * L, .001]], { fm: [5.2, vib[1].map(([a, d]) => [a, d * 2])], send: 1 });
      nz(t0, [[0, 600 * k], [.6 * L, 1150 * k], [2.7 * L, 760 * k]], 5, [[.4 * L, v * .16], [1.9 * L, v * .12], [2.7 * L, .001]], { send: 1 }); };
    voice(t, b, .3, 1); voice(t + .7, b * .75, .1, .85); duck(.45, 2.2); },
});
