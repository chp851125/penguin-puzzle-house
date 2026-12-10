// 數域遊戲畫面：k 格的區塊填 1～k 各一次；相同數字不能相鄰（含斜角）
import { Saved } from '../game/records';
import { CommonOptions, svgEl } from './shell';
import { borderPath, mountNumGrid } from './numgrid';

export const SUGURU_HINTS = 3;

export function mountSuguru(root: HTMLElement, opts: CommonOptions & { resume?: Saved | null }): () => void {
  const [solStr, givenStr, regStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const sol = Array.from(solStr, Number);
  const given = Array.from(givenStr, Number);
  const reg = Array.from(regStr, (ch) => parseInt(ch, 36));
  const size = new Map<number, number>();
  for (const r of reg) size.set(r, (size.get(r) ?? 0) + 1);
  const near8 = Array.from({ length: N }, (_, i) => {
    const r = Math.floor(i / n), c = i % n;
    const out: number[] = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const y = r + dr, x = c + dc;
      if ((dr || dc) && y >= 0 && x >= 0 && y < n && x < n) out.push(y * n + x);
    }
    return out;
  });

  return mountNumGrid(root, opts, {
    id: 'suguru', cls: 'suguru', aria: '數域盤面',
    maxV: Math.max(...size.values()), sol, given, hints: SUGURU_HINTS,
    decorate: (svg, X, U) => {
      // 區塊淡色底＋粗框線
      const tint = ['#fff6dc', '#e5f4ff', '#ffe9ee', '#e9f7e6', '#f1e9ff', '#fff0e0'];
      // 相鄰區塊顏色不同：依序挑第一個鄰居沒用過的色
      const color = new Map<number, number>();
      for (let i = 0; i < N; i++) {
        const r = reg[i];
        if (color.has(r)) continue;
        const used = new Set<number>();
        for (let j = 0; j < N; j++) if (reg[j] === r) for (const k of near8[j]) if (reg[k] !== r && color.has(reg[k])) used.add(color.get(reg[k])!);
        let c = 0;
        while (used.has(c) && c < tint.length - 1) c++;
        color.set(r, c);
      }
      svg.querySelectorAll<SVGRectElement>('.ng-c').forEach((el, i) => { el.style.fill = tint[color.get(reg[i])!]; });
      svg.append(svgEl('path', { d: borderPath(n, X, U, (a, b) => reg[a] !== reg[b]), class: 'fl-walls' }));
    },
    bad: (vals) => {
      const bad = new Set<number>();
      for (let i = 0; i < N; i++) {
        if (!vals[i]) continue;
        if (vals[i] > size.get(reg[i])!) bad.add(i);
        for (const j of near8[i]) if (vals[j] === vals[i]) { bad.add(i); bad.add(j); }
        for (let j = i + 1; j < N; j++) if (reg[j] === reg[i] && vals[j] === vals[i]) { bad.add(i); bad.add(j); }
      }
      return bad;
    },
  });
}
