// 數塊遊戲畫面：每格填數字，相連的同數字組成一塊，塊的格數＝數字；同大小的兩塊不能上下左右相鄰
import { Saved } from '../game/records';
import { CommonOptions, svgEl } from './shell';
import { borderPath, mountNumGrid, near4 } from './numgrid';

export const FILLOMINO_HINTS = 3;
/** 各難度最大數字（數字鍵個數） */
export const FILLO_MAX: Record<string, number> = { easy: 5, medium: 6, hard: 7, expert: 9 };

export function mountFillomino(root: HTMLElement, opts: CommonOptions & { resume?: Saved | null }): () => void {
  const [solStr, givenStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const sol = Array.from(solStr, Number);
  const given = Array.from(givenStr, Number);
  const near = near4(n);
  let walls: SVGPathElement;
  let X: (c: number) => number = (c) => c;
  let UU = 0;

  /** 同數字相連的群 */
  function groups(vals: number[]): number[][] {
    const seen = new Uint8Array(N);
    const out: number[][] = [];
    for (let i = 0; i < N; i++) {
      if (!vals[i] || seen[i]) continue;
      seen[i] = 1;
      const q = [i];
      for (let k = 0; k < q.length; k++) for (const j of near[q[k]]) if (!seen[j] && vals[j] === vals[i]) { seen[j] = 1; q.push(j); }
      out.push(q);
    }
    return out;
  }

  return mountNumGrid(root, opts, {
    id: 'fillomino', cls: 'fillomino', aria: '數塊盤面',
    maxV: FILLO_MAX[opts.diff] ?? 9, sol, given, hints: FILLOMINO_HINTS,
    decorate: (svg, x, u) => {
      X = x;
      UU = u;
      walls = svgEl('path', { d: '', class: 'fl-walls' });
      svg.append(walls);
    },
    bad: (vals) => {
      const bad = new Set<number>();
      for (const g of groups(vals)) {
        const v = vals[g[0]];
        // 太大；或已被圍住（沒有空格可長）卻不夠大
        const open = g.some((c) => near[c].some((j) => !vals[j]));
        if (g.length > v || (!open && g.length < v)) g.forEach((c) => bad.add(c));
      }
      return bad;
    },
    paint: (vals, rects) => {
      const done = new Set<number>();
      for (const g of groups(vals)) if (g.length === vals[g[0]]) g.forEach((c) => done.add(c));
      rects.forEach((r, i) => r.classList.toggle('done', done.has(i)));
      // 數字不同的相鄰格（兩格都有數字）之間畫粗線
      walls.setAttribute('d', borderPath(n, X, UU, (a, b) => vals[a] !== 0 && vals[b] !== 0 && vals[a] !== vals[b]));
    },
  });
}
