// 右上角固定的聲音按鈕＋設定視窗（音樂開關、音量、曲目、音效開關），以及全站的按鍵音效
import { chooseTrack, currentTrack, installAudio, nextTrack, onAudioChange, setMusic, setSfx, setVolume, sfx } from '../audio/engine';
import { TRACKS } from '../audio/tracks';
import { getAudioPrefs, isEnabled, onClear } from '../game/records';
import { isModalOpen } from './help';

const ICON_BASE = '<path d="M4 9.5h3.5L13 5v14l-5.500-4.500H4Z" fill="currentColor"/>';
const ICON_ON = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_BASE}<path d="M16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>`;
const ICON_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_BASE}<path d="m16 9.500 5 5m0-5-5 5"/></svg>`;

const toggle = (key: 'music' | 'sfx', label: string, on: boolean): string =>
  `<label class="switch snd-row"><span>${label}</span><input type="checkbox" role="switch" data-snd="${key}"${on ? ' checked' : ''}><span class="track"><span class="knob"></span></span></label>`;

let panel: HTMLElement | null = null;
function closePanel(): void { panel?.remove(); panel = null; }

function drawPanel(): void {
  if (!panel) return;
  const p = getAudioPrefs();
  const now = currentTrack();
  panel.innerHTML = `<div class="modal-card snd-card">
    <h2>聲音設定</h2>
    ${toggle('music', '背景音樂', p.music)}
    <label class="snd-row snd-vol"><span>音量</span><input type="range" min="0" max="100" step="5" value="${p.volume}" data-snd="volume"><b>${p.volume}%</b></label>
    <div class="snd-now"><span>♪ ${now.name}<small>${now.desc}</small></span><button class="btn btn-sub" data-snd="next">下一首</button></div>
    <div class="snd-tracks" role="group" aria-label="選擇曲目">
      ${[{ name: '隨機輪播' }, ...TRACKS].map((t, i) => `<button class="btn btn-sub snd-track${p.track === i - 1 ? ' on' : ''}" data-track="${i - 1}" aria-pressed="${p.track === i - 1}">${t.name}</button>`).join('')}
    </div>
    ${toggle('sfx', '音效', p.sfx)}
    ${isEnabled() ? '' : '<p class="snd-tip">紀錄是關閉的：聲音設定只保留到關閉網頁為止。</p>'}
    <div class="modal-btns"><button class="btn" data-close>關閉</button></div>
  </div>`;
}

function openPanel(): void {
  closePanel();
  const el = document.createElement('div');
  el.className = 'modal snd-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '聲音設定');
  panel = el;
  drawPanel();
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === el || t.closest('[data-close]')) return closePanel();
    const tr = t.closest<HTMLElement>('[data-track]');
    if (tr) chooseTrack(Number(tr.dataset.track));
    else if (t.closest('[data-snd="next"]')) nextTrack();
  });
  el.addEventListener('input', (e) => {
    const r = e.target as HTMLInputElement;
    if (r.dataset.snd !== 'volume') return;
    setVolume(Number(r.value));
    r.parentElement!.querySelector('b')!.textContent = `${r.value}%`;
  });
  el.addEventListener('change', (e) => {
    const c = e.target as HTMLInputElement;
    if (c.dataset.snd === 'music') setMusic(c.checked);
    else if (c.dataset.snd === 'sfx') { setSfx(c.checked); sfx('click'); }
  });
  document.body.append(el);
  el.querySelector<HTMLElement>('[data-close]')?.focus();
}

// 盤面區域：點下去放「落子」聲
const BOARD = '.game .board, .game .ng-wrap';

function installSfx(): void {
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Element;
    if (e.button === 0 && t.closest(BOARD)) sfx('place');
  }, true);
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('[data-hero]')) return sfx('penguin');
    const b = t.closest<HTMLButtonElement>('button');
    if (!b || b.disabled || t.closest(BOARD)) return;
    if (b.dataset.act === 'hint') sfx('hint');
    else if (b.dataset.act === 'confirm' && b.closest('.game')) sfx('reset');
    else if (b.classList.contains('pad-num')) sfx('place');
    else sfx('click');
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.querySelector('.game') || isModalOpen()) return;
    if (/^([0-9]|Backspace|Delete| )$/.test(e.key)) sfx('place');
  }, true);
  onClear(() => {}, () => sfx('win'));
}

export function installSound(): void {
  installAudio();
  installSfx();
  const btn = document.createElement('button');
  btn.className = 'snd-fab';
  const sync = (): void => {
    const p = getAudioPrefs();
    btn.innerHTML = p.music || p.sfx ? ICON_ON : ICON_OFF;
    const label = `聲音設定（音樂${p.music ? '開' : '關'}、音效${p.sfx ? '開' : '關'}）`;
    btn.setAttribute('aria-label', label);
    btn.title = label;
  };
  sync();
  btn.addEventListener('click', openPanel);
  document.body.append(btn);
  onAudioChange(() => { sync(); drawPanel(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
  window.addEventListener('popstate', closePanel);
}
