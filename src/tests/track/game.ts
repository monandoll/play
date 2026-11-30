import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { makePath, positionAt, summarize, DURATION_MS } from './score';
import './game.css';

const READY_MS = 1500;

const game: GameModule = {
  mount(stage, ctx) {
    const path = makePath(ctx.seed);
    const leave = watchLeave();
    const radius = ctx.input === 'touch' ? 30 : 22;
    let dead = false, raf = 0, px = -9999, py = -9999, down = ctx.input !== 'touch';
    let onMs = 0, totalMs = 0, last = 0, t0 = 0;
    const started = performance.now();

    const field = el('div', 'tk-field'); field.dataset.field = '';
    const hud = el('p', 'tk-hud', '표적 위에 올려 두세요'); hud.setAttribute('role', 'status');
    const dot = el('div', 'tk-dot'); dot.dataset.target = ''; dot.style.width = dot.style.height = `${radius * 2}px`;
    field.append(hud, dot); stage.append(field);

    const place = (t: number) => { const p = positionAt(path, t); dot.style.left = `${p.x * 100}%`; dot.style.top = `${p.y * 100}%`; return p; };
    const onMove = (e: PointerEvent) => { const r = field.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; };
    const onDown = (e: PointerEvent) => { e.preventDefault(); down = true; onMove(e); };
    const onUp = () => { if (ctx.input === 'touch') down = false; };
    field.addEventListener('pointermove', onMove); field.addEventListener('pointerdown', onDown);
    field.addEventListener('pointerup', onUp); field.addEventListener('pointercancel', onUp);

    place(0);
    const begin = window.setTimeout(() => { t0 = last = performance.now(); raf = requestAnimationFrame(tick); }, READY_MS);

    function tick(now: number) {
      if (dead) return;
      const t = now - t0;
      if (t >= DURATION_MS) return finish();
      const dt = Math.min(50, now - last); last = now; // 멈칫한 프레임은 50ms까지만 센다
      const p = place(t), r = field.getBoundingClientRect();
      const on = down && Math.hypot(px - p.x * r.width, py - p.y * r.height) <= radius;
      totalMs += dt; if (on) onMs += dt;
      dot.classList.toggle('is-on', on);
      hud.textContent = `${Math.ceil((DURATION_MS - t) / 1000)}초 · ${totalMs ? Math.round((onMs / totalMs) * 100) : 0}%`;
      raf = requestAnimationFrame(tick);
    }

    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ onMs, totalMs, left: leave.left() });
      ctx.onDone({ raw: { onMs, totalMs }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '표적 위에 있던 시간', value: `${s.percent}%` }, { label: '붙어 있던 시간', value: `${(onMs / 1000).toFixed(1)}초` }, { label: '잰 시간', value: `${(totalMs / 1000).toFixed(1)}초` }] });
    }

    return { destroy() { dead = true; clearTimeout(begin); cancelAnimationFrame(raf); leave.stop(); field.remove(); } };
  },
};
export default game;
