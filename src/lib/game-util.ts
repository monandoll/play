/** 게임 화면 공통 도우미 */
export function watchLeave(): { left(): boolean; stop(): void } {
  let left = false;
  const on = () => { if (document.hidden) left = true; };
  document.addEventListener('visibilitychange', on);
  return { left: () => left, stop: () => document.removeEventListener('visibilitychange', on) };
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
/** 화면이 실제로 바뀌는 프레임에 맞춰 시작 시각을 찍는다. */
export function onNextFrame(fn: (t: number) => void): number {
  return requestAnimationFrame(() => fn(performance.now()));
}

/** 게임 화면 바탕색(CSS의 --screen과 같은 값) */
export const SCREEN = '#1b2038';

/** 논리 크기 w×h의 캔버스를 무대 너비에 맞춰 넣는다. 픽셀이 뭉개지지 않게 그대로 늘인다. */
export function makeCanvas(parent: HTMLElement, w: number, h: number): { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; toLogical(e: PointerEvent): { x: number; y: number } } {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h; cv.className = 'game-canvas';
  cv.style.cssText = `width:100%;max-width:${w}px;aspect-ratio:${w}/${h};display:block;image-rendering:pixelated;touch-action:none;background:${SCREEN}`;
  parent.append(cv);
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { cv, g, toLogical: (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h }; } };
}
