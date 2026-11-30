import type { GameModule } from '../../lib/types';
import { watchLeave, el, makeCanvas, SCREEN } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { makeBullets, bulletAt, hits, summarize, DURATION_MS, W, H, LIVES, PLAYER_R } from './score';
import './game.css';

const SPEED = 380, INVULN_MS = 800;

const game: GameModule = {
  mount(stage, ctx) {
    const bullets = makeBullets(ctx.seed);
    const leave = watchLeave();
    const wrap = el('div', 'ag'); wrap.dataset.field = 'dodge';
    const hud = el('p', 'ag-hud');
    wrap.append(hud); stage.append(wrap);
    const { cv, g, toLogical } = makeCanvas(wrap, W, H);
    const hint = el('p', 'ag-hint', ctx.input === 'touch' ? '손가락을 대고 끌어서 피하세요' : '마우스로 움직이거나 WASD · 방향키'); wrap.append(hint);
    let px = W / 2, py = H / 2, lives = LIVES, t = 0, last = 0, raf = 0, dead = false, safeUntil = 0, first = 0;
    const keys = new Set<string>(), gone = new Set<number>();
    const started = performance.now();

    const move = (e: PointerEvent) => { const p = toLogical(e); px = Math.max(PLAYER_R, Math.min(W - PLAYER_R, p.x)); py = Math.max(PLAYER_R, Math.min(H - PLAYER_R, p.y)); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', (e) => { e.preventDefault(); move(e); });
    const KEYMAP: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    const down = (e: KeyboardEvent) => { if (KEYMAP[e.code]) { e.preventDefault(); keys.add(e.code); } };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    document.addEventListener('keydown', down); document.addEventListener('keyup', up);

    function tick(now: number) {
      if (dead) return;
      const dt = Math.min(50, now - last); last = now; t += dt; // 멈칫한 프레임은 50ms까지만 흐른다
      for (const k of keys) { const [dx, dy] = KEYMAP[k]; px = Math.max(PLAYER_R, Math.min(W - PLAYER_R, px + dx * SPEED * dt / 1000)); py = Math.max(PLAYER_R, Math.min(H - PLAYER_R, py + dy * SPEED * dt / 1000)); }
      g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
      g.fillStyle = '#d92d20';
      while (first < bullets.length && t - bullets[first].t > 9000) first++;
      for (let i = first; i < bullets.length && bullets[i].t <= t; i++) {
        if (gone.has(i)) continue;
        const b = bullets[i], p = bulletAt(b, t);
        if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) { if (t - b.t > 400) gone.add(i); continue; }
        g.fillRect(Math.round(p.x - b.r), Math.round(p.y - b.r), Math.round(b.r * 2), Math.round(b.r * 2));
        if (t > safeUntil && hits(b, t, px, py, PLAYER_R)) { gone.add(i); lives--; safeUntil = t + INVULN_MS; sfx('bad'); wrap.classList.remove('is-hit'); void wrap.offsetWidth; wrap.classList.add('is-hit'); }
      }
      if (t > safeUntil || Math.floor(t / 90) % 2) { g.fillStyle = '#16181f'; g.fillRect(Math.round(px - PLAYER_R), Math.round(py - PLAYER_R), PLAYER_R * 2, PLAYER_R * 2); g.fillStyle = SCREEN; g.fillRect(Math.round(px - 3), Math.round(py - 3), 6, 6); }
      hud.innerHTML = `<span class="ag-life">${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(LIVES - Math.max(0, lives))}</span><span>TIME ${(Math.min(t, DURATION_MS) / 1000).toFixed(1)} / 60</span>`;
      if (lives <= 0 || t >= DURATION_MS) return finish();
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ survivedMs: t, left: leave.left() });
      ctx.onDone({ raw: { survivedMs: t }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '버틴 시간', value: `${s.seconds}초` }, { label: '남은 목숨', value: `${Math.max(0, lives)}개` }, { label: '맞은 횟수', value: `${LIVES - Math.max(0, lives)}번` }] });
    }
    raf = requestAnimationFrame((now) => { last = now; tick(now); });
    return { destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); leave.stop(); wrap.remove(); } };
  },
};
export default game;
