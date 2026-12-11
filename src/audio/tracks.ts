// 背景音樂曲目：每首＝速度、4 或 8 小節和弦、兩段旋律、各聲部的音色與節奏
// 音高用 MIDI 編號（60＝中央 C）；旋律每小節寫成 { 第幾格: 音高 }

export interface Voice {
  wave: OscillatorType;
  gain: number;
  partials?: [number, number][]; // [頻率倍數, 音量]
  attack?: number;
  sustain?: boolean;
  cutoff?: number;
}
interface Chord { root: number; notes: number[] }
interface Part { at: number[]; len: number; voice: Voice }
type Phrase = Record<number, number>[];

export interface Track {
  name: string;
  desc: string;
  bpm: number;
  perBeat: number; // 一拍切幾格
  steps: number; // 一小節幾格
  swing?: number;
  chords: Chord[];
  pad: Part;
  bass: Part;
  lead: { len: number; voice: Voice };
  melody: Phrase[];
  drums?: { kick?: number[]; snare?: number[]; hat?: number[] };
}

const ch = (root: number, ...notes: number[]): Chord => ({ root, notes });

export const TRACKS: Track[] = [
  {
    name: '雪屋午後',
    desc: '輕快木琴',
    bpm: 104, perBeat: 2, steps: 8,
    chords: [ch(48, 64, 67, 72), ch(45, 64, 69, 72), ch(41, 65, 69, 72), ch(43, 62, 67, 71)],
    pad: { at: [2, 6], len: 1.5, voice: { wave: 'triangle', gain: 0.07 } },
    bass: { at: [0, 4], len: 3, voice: { wave: 'sine', gain: 0.3 } },
    lead: { len: 3, voice: { wave: 'sine', gain: 0.26, partials: [[1, 1], [4, 0.2]] } },
    melody: [
      [{ 0: 76, 2: 79, 4: 84, 6: 79 }, { 0: 81, 3: 76, 4: 72 }, { 0: 77, 2: 81, 4: 84, 5: 81, 6: 77 }, { 0: 79, 4: 74, 6: 71 }],
      [{ 0: 72, 1: 74, 2: 76, 4: 79 }, { 0: 81, 2: 79, 4: 76 }, { 0: 77, 3: 76, 4: 74, 6: 72 }, { 0: 74, 2: 79, 6: 83 }],
    ],
    drums: { hat: [2, 6] },
  },
  {
    name: '星空音樂盒',
    desc: '安靜音樂盒（三拍）',
    bpm: 88, perBeat: 2, steps: 6,
    chords: [ch(53, 69, 72, 77), ch(50, 69, 74, 77), ch(46, 70, 74, 77), ch(48, 67, 72, 76)],
    pad: { at: [2, 4], len: 3, voice: { wave: 'sine', gain: 0.05 } },
    bass: { at: [0], len: 6, voice: { wave: 'sine', gain: 0.22 } },
    lead: { len: 6, voice: { wave: 'sine', gain: 0.2, partials: [[1, 1], [3, 0.22], [5.4, 0.06]] } },
    melody: [
      [{ 0: 81, 2: 84, 4: 89 }, { 0: 86, 4: 81 }, { 0: 82, 2: 86, 4: 89 }, { 0: 88, 3: 84 }],
      [{ 0: 84, 3: 81, 4: 77 }, { 0: 77, 2: 81, 4: 86 }, { 0: 86, 4: 82 }, { 0: 79, 2: 84, 4: 88 }],
    ],
  },
  {
    name: '熱可可爵士',
    desc: '慵懶爵士',
    bpm: 78, perBeat: 2, steps: 8, swing: 0.3,
    chords: [ch(50, 60, 65, 69, 76), ch(43, 59, 65, 69, 76), ch(48, 59, 64, 67, 74), ch(45, 61, 64, 67, 73)],
    pad: { at: [0, 3], len: 3, voice: { wave: 'triangle', gain: 0.07, attack: 0.02, cutoff: 1400 } },
    bass: { at: [0, 2, 4, 6], len: 1.8, voice: { wave: 'triangle', gain: 0.28, cutoff: 500 } },
    lead: { len: 3, voice: { wave: 'sine', gain: 0.2, partials: [[1, 1], [2, 0.25]], attack: 0.02 } },
    melody: [
      [{ 2: 77, 3: 76, 5: 72 }, { 0: 74, 4: 71 }, { 1: 72, 2: 76, 4: 79, 7: 74 }, { 0: 73 }],
      [{ 0: 69, 3: 72, 6: 76 }, { 2: 77, 5: 74 }, { 0: 76, 3: 71 }, { 2: 73, 4: 76, 6: 79 }],
    ],
    drums: { kick: [0, 4], snare: [2, 6], hat: [1, 3, 5, 7] },
  },
  {
    name: '極光漫步',
    desc: '舒緩冥想',
    bpm: 60, perBeat: 2, steps: 8,
    chords: [ch(45, 60, 64, 67, 71), ch(41, 60, 64, 69, 72), ch(48, 62, 64, 67, 72), ch(43, 59, 62, 67, 69)],
    pad: { at: [0], len: 9, voice: { wave: 'triangle', gain: 0.06, attack: 0.9, sustain: true, cutoff: 1100 } },
    bass: { at: [0], len: 8, voice: { wave: 'sine', gain: 0.22, attack: 0.2, sustain: true } },
    lead: { len: 7, voice: { wave: 'sine', gain: 0.14, attack: 0.05, partials: [[1, 1], [2, 0.12]] } },
    melody: [
      [{ 2: 76 }, { 0: 72, 5: 81 }, { 2: 79 }, { 0: 74, 6: 71 }],
      [{ 0: 83, 4: 79 }, { 3: 76 }, { 0: 74, 4: 72 }, { 2: 79 }],
    ],
  },
  {
    name: '像素滑冰',
    desc: '復古電玩',
    bpm: 120, perBeat: 2, steps: 8,
    chords: [ch(43, 59, 62, 67), ch(40, 59, 64, 67), ch(48, 60, 64, 67), ch(50, 57, 62, 66)],
    pad: { at: [2, 6], len: 0.8, voice: { wave: 'square', gain: 0.025, cutoff: 1800 } },
    bass: { at: [0, 2, 4, 6], len: 1.2, voice: { wave: 'triangle', gain: 0.28 } },
    lead: { len: 1.6, voice: { wave: 'square', gain: 0.07, cutoff: 2600 } },
    melody: [
      [{ 0: 74, 1: 79, 2: 83, 4: 79, 6: 81 }, { 0: 79, 2: 76, 4: 71, 6: 74 }, { 0: 76, 2: 79, 3: 81, 4: 84, 6: 79 }, { 0: 81, 2: 78, 4: 74 }],
      [{ 0: 83, 3: 81, 4: 79 }, { 0: 76, 1: 79, 2: 83, 4: 88 }, { 0: 84, 2: 83, 4: 79, 6: 76 }, { 0: 78, 2: 81, 4: 86, 6: 81 }],
    ],
    drums: { kick: [0, 4], snare: [2, 6], hat: [1, 3, 5, 7] },
  },
  {
    name: '小島假期',
    desc: '烏克麗麗海島風',
    bpm: 96, perBeat: 2, steps: 8, swing: 0.18,
    chords: [ch(50, 62, 66, 69), ch(47, 62, 66, 71), ch(43, 62, 67, 71), ch(45, 61, 64, 69)],
    pad: { at: [0, 3, 5, 6], len: 1.4, voice: { wave: 'sawtooth', gain: 0.03, cutoff: 1500 } },
    bass: { at: [0, 3, 4], len: 2, voice: { wave: 'sine', gain: 0.3 } },
    lead: { len: 2.6, voice: { wave: 'triangle', gain: 0.18, partials: [[1, 1], [2, 0.15]] } },
    melody: [
      [{ 0: 78, 3: 81, 4: 78 }, { 0: 74, 2: 78, 5: 83 }, { 0: 83, 2: 81, 4: 79, 6: 74 }, { 0: 76, 4: 73 }],
      [{ 1: 69, 2: 74, 3: 78, 4: 81 }, { 0: 83, 4: 78 }, { 1: 74, 2: 79, 3: 83, 4: 86 }, { 0: 85, 2: 81, 6: 76 }],
    ],
    drums: { kick: [0, 4], hat: [2, 3, 6, 7] },
  },
];
