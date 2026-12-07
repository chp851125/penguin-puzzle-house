// 滑鼠操作的小調整：
// 1) 按住滑鼠左鍵上下拖曳就能捲動頁面（像手機的滑動）；拖曳後不會誤觸按鈕
// 2) 禁止右鍵選單與反白（像 app 一樣）
function scrollerOf(start: HTMLElement | null): HTMLElement | null {
  for (let el = start; el && el !== document.body; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
  }
  const root = document.scrollingElement as HTMLElement | null;
  return root && root.scrollHeight > root.clientHeight + 1 ? root : null;
}

export function installPointerScroll(): void {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => e.preventDefault());

  let box: HTMLElement | null = null;
  let y0 = 0;
  let top0 = 0;
  let dragging = false;

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.ng-grid')) { box = null; return; } // 數織盤面上拖曳是塗色，不是捲動
    box = scrollerOf(e.target as HTMLElement);
    y0 = e.clientY;
    top0 = box?.scrollTop ?? 0;
    dragging = false;
  });
  document.addEventListener('pointermove', (e) => {
    if (!box || !(e.buttons & 1)) return;
    const dy = e.clientY - y0;
    if (!dragging && Math.abs(dy) > 6) dragging = true;
    if (dragging) {
      box.scrollTop = top0 - dy;
      document.body.classList.add('drag-scrolling');
    }
  });
  const end = (): void => {
    box = null;
    document.body.classList.remove('drag-scrolling');
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  // 拖曳結束時瀏覽器仍會送出 click，這裡擋掉
  document.addEventListener('click', (e) => {
    if (dragging) { e.stopPropagation(); e.preventDefault(); dragging = false; }
  }, true);
}
