// 聲音引擎：音樂與音效全部用 Web Audio 即時合成（不放音檔，沒有版權問題、不增加下載量）
// 瀏覽器規定要使用者操作過才能出聲，所以第一次點擊或按鍵後才開始
import { getAudioPrefs, setAudioPrefs } from '../game/records';
import { TRACKS, Track, Voice } from './tracks';

/** 音量 100% 時音樂的實際增益（刻意偏小，當背景用） */
const MUSIC_MAX = 0.32;
const SFX_GAIN = 0.35;
/** 隨機換歌模式下，每首播多久換下一首 */
const ROTATE_SEC = 150;
const LOOKAHEAD = 0.25;

let ctx: AudioContext | null = null;
let musicOut: GainNode;
let sfxOut: GainNode;
let trackOut: GainNode | null = null; // 目前這首的音量節點，換歌時淡出舊的
let noise: AudioBuffer;
let timer = 0;
let current = Math.floor(Math.random() * TRACKS.length);
let step = 0;
let nextTime = 0;
let startedAt = 0;
let queue: number[] = [];
const listeners: (() => void)[] = [];

export const onAudioChange = (f: () => void): void => { listeners.push(f); };
const changed = (): void => { for (const f of listeners) f(); };

export const currentTrack = (): Track => TRACKS[getAudioPrefs().track < 0 ? current : getAudioPrefs().track] ?? TRACKS[0];

const freq = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** 一個音：起音後指數衰減 */
function tone(out: AudioNode, t: number, midi: number, dur: number, v: Voice, vel = 1): void {
  const c = ctx!;
  const g = c.createGain();
  const peak = v.gain * vel;
  const attack = v.attack ?? 0.008;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  if (v.sustain) g.gain.setValueAtTime(peak, t + Math.max(attack, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
  let dest: AudioNode = g;
  if (v.cutoff) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = v.cutoff;
    g.connect(f);
    dest = f;
  }
  dest.connect(out);
  const partials = v.partials ?? [[1, 1]];
  for (const [ratio, amp] of partials) {
    const o = c.createOscillator();
    o.type = v.wave;
    o.frequency.value = freq(midi) * ratio;
    const a = c.createGain();
    a.gain.value = amp;
    o.connect(a).connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

/** 打擊聲：濾過的雜訊 */
function hit(out: AudioNode, t: number, hz: number, dur: number, gain: number, type: BiquadFilterType = 'highpass'): void {
  const c = ctx!;
  const s = c.createBufferSource();
  s.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.02);
}

/** 音高下滑的短音（大鼓、泡泡聲） */
function sweep(out: AudioNode, t: number, from: number, to: number, dur: number, gain: number, wave: OscillatorType = 'sine'): void {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// ===== 音樂排程 =====
function playStep(tr: Track, i: number, t: number, len: number): void {
  const out = trackOut!;
  const perBar = tr.steps;
  const bar = Math.floor(i / perBar) % tr.chords.length;
  const s = i % perBar;
  const chord = tr.chords[bar];
  // 和弦
  if (tr.pad.at.includes(s)) for (const n of chord.notes) tone(out, t, n, len * tr.pad.len, tr.pad.voice);
  // 低音
  const b = tr.bass.at.indexOf(s);
  if (b >= 0) tone(out, t, chord.root + (b % 2 ? 7 : 0), len * tr.bass.len, tr.bass.voice);
  // 旋律：每 4 小節一段，兩段樂句輪流，第三次高八度，聽久比較不膩
  const round = Math.floor(i / (perBar * tr.chords.length));
  const phrase = tr.melody[(round % tr.melody.length)];
  const note = phrase[bar]?.[s];
  if (note) tone(out, t, note + (round % 4 === 3 ? 12 : 0), len * tr.lead.len, tr.lead.voice, 0.85 + Math.random() * 0.15);
  // 節奏
  if (tr.drums) {
    if (tr.drums.kick?.includes(s)) sweep(out, t, 130, 45, 0.16, 0.5);
    if (tr.drums.snare?.includes(s)) hit(out, t, 1800, 0.12, 0.12, 'bandpass');
    if (tr.drums.hat?.includes(s)) hit(out, t, 7000, 0.04, 0.07);
  }
}

function startTrack(): void {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (trackOut) {
    const old = trackOut;
    old.gain.setTargetAtTime(0, now, 0.15);
    window.setTimeout(() => old.disconnect(), 900);
  }
  trackOut = ctx.createGain();
  trackOut.gain.setValueAtTime(0, now);
  trackOut.gain.linearRampToValueAtTime(1, now + 0.8);
  trackOut.connect(musicOut);
  step = 0;
  nextTime = now + 0.15;
  startedAt = now;
}

/** 隨機換歌：全部播過一輪才會重複，且不會連續兩次同一首 */
function pickNext(): number {
  if (!queue.length) {
    queue = TRACKS.map((_, i) => i).filter((i) => i !== current);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }
  return queue.shift()!;
}

function tick(): void {
  if (!ctx || ctx.state !== 'running') return;
  if (getAudioPrefs().track < 0 && ctx.currentTime - startedAt > ROTATE_SEC) {
    current = pickNext();
    startTrack();
    changed();
  }
  const tr = currentTrack();
  const len = 60 / tr.bpm / tr.perBeat;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05; // 落後太多就從現在接續
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    // swing：反拍稍微延後
    playStep(tr, step, nextTime + (step % 2 ? len * (tr.swing ?? 0) : 0), len);
    nextTime += len;
    step++;
  }
}

function syncMusic(): void {
  if (!ctx) return;
  const p = getAudioPrefs();
  musicOut.gain.setTargetAtTime((p.volume / 100) * MUSIC_MAX, ctx.currentTime, 0.05);
  const want = p.music && !document.hidden;
  if (want && !timer) {
    startTrack();
    timer = window.setInterval(tick, 60);
  } else if (!want && timer) {
    window.clearInterval(timer);
    timer = 0;
    trackOut?.disconnect();
    trackOut = null;
  }
}

function ensure(): boolean {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return false;
    ctx = new AudioContext();
    musicOut = ctx.createGain();
    musicOut.gain.value = 0;
    musicOut.connect(ctx.destination);
    sfxOut = ctx.createGain();
    sfxOut.gain.value = SFX_GAIN;
    sfxOut.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  return true;
}

// ===== 對外操作 =====
export function setMusic(on: boolean): void {
  setAudioPrefs({ music: on });
  if (ensure()) syncMusic();
  changed();
}
export function setSfx(on: boolean): void {
  setAudioPrefs({ sfx: on });
  changed();
}
export function setVolume(v: number): void {
  setAudioPrefs({ volume: v });
  if (ensure()) syncMusic();
}
/** -1＝隨機輪播 */
export function chooseTrack(i: number): void {
  setAudioPrefs({ track: i });
  if (i >= 0) current = i;
  if (ensure() && timer) startTrack();
  changed();
}
export function nextTrack(): void {
  const p = getAudioPrefs();
  if (p.track >= 0) chooseTrack((p.track + 1) % TRACKS.length);
  else {
    current = pickNext();
    if (ensure() && timer) startTrack();
    changed();
  }
}

// ===== 音效 =====
export type Sfx = 'click' | 'place' | 'hint' | 'win' | 'achieve' | 'penguin' | 'reset';

const BELL: Voice = { wave: 'sine', gain: 0.3, partials: [[1, 1], [3, 0.18]] };
const SOFT: Voice = { wave: 'triangle', gain: 0.35 };

export function sfx(name: Sfx): void {
  if (!getAudioPrefs().sfx || !ensure()) return;
  const out = sfxOut;
  const t = ctx!.currentTime + 0.01;
  const seq = (notes: number[], gap: number, dur: number, v: Voice, delay = 0): void =>
    notes.forEach((n, i) => tone(out, t + delay + i * gap, n, dur, v));
  if (name === 'click') sweep(out, t, 620, 380, 0.07, 0.35, 'triangle');
  else if (name === 'place') sweep(out, t, 330 + Math.random() * 60, 640 + Math.random() * 80, 0.06, 0.28);
  else if (name === 'hint') seq([79, 83, 86, 91], 0.07, 0.35, BELL);
  else if (name === 'reset') sweep(out, t, 520, 160, 0.28, 0.25, 'triangle');
  else if (name === 'penguin') { sweep(out, t, 500, 900, 0.09, 0.3, 'triangle'); sweep(out, t + 0.11, 700, 1100, 0.11, 0.3, 'triangle'); }
  else if (name === 'achieve') seq([84, 88, 91, 96], 0.09, 0.6, BELL, 0.9);
  else if (name === 'win') {
    seq([72, 76, 79, 84], 0.11, 0.3, SOFT);
    for (const n of [72, 76, 79, 84]) tone(out, t + 0.5, n, 0.9, SOFT, 0.6);
  }
}

export function installAudio(): void {
  const unlock = (): void => { if (ensure()) syncMusic(); };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    syncMusic();
    if (document.hidden) void ctx.suspend();
    else void ctx.resume().then(syncMusic);
  });
}
