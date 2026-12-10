// 猜密碼：回饋計算（產生器與遊戲畫面共用）
// 密碼與猜測都是數字陣列（0 ～ 顏色數-1）；回饋 [位置顏色都對, 顏色對但位置錯]

export function feedback(code: number[], guess: number[]): [number, number] {
  let exact = 0;
  const a = new Array(10).fill(0), b = new Array(10).fill(0);
  for (let i = 0; i < code.length; i++) {
    if (code[i] === guess[i]) exact++;
    else { a[code[i]]++; b[guess[i]]++; }
  }
  let near = 0;
  for (let v = 0; v < 10; v++) near += Math.min(a[v], b[v]);
  return [exact, near];
}

/** 各難度：位數、顏色數 */
export const CODE_SPEC: Record<string, { len: number; colors: number }> = {
  easy: { len: 4, colors: 5 },
  medium: { len: 4, colors: 6 },
  hard: { len: 5, colors: 7 },
  expert: { len: 6, colors: 8 },
};
