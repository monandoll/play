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
