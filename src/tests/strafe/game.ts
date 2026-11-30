import type { GameModule } from '../../lib/types';
import { watchLeave, el, makeCanvas, SCREEN } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { bulletAt, hits, PLAYER_R } from '../dodge/score';
import { makeTargets, makeBullets, hitTarget, summarize, DURATION_MS, TARGETS, TARGET_R, LIVES, W, H } from './score';
import '../dodge/game.css';

const SPEED = 270, INVULN_MS = 900;

const game: GameModule = {
  mount(stage, ctx) {
    const targets = makeTargets(ctx.seed), bullets = makeBullets(ctx.seed);
    const leave = watchLeave();
    const wrap = el('div', 'ag'); wrap.dataset.field = 'strafe';
    const hud = el('p', 'ag-hud'); wrap.append(hud); stage.append(wrap);
    const { cv, g, toLogical } = makeCanvas(wrap, W, H);
    cv.style.cursor = 'none';
    wrap.append(el('p', 'ag-hint', ctx.input === 'touch' ? '왼쪽 아래를 끌면 이동 · 다른 손가락으로 노란 표적을 누르면 사격' : 'WASD · 방향키로 이동하며 빨간 탄 피하기 · 마우스로 표적 조준, 클릭으로 사격 (빗나가면 -10)'));
    const killed = new Set<number>(), gone = new Set<number>(), keys = new Set<string>();
    let px = W / 2, py = H * 0.7, ax = W / 2, ay = H / 2, lives = LIVES, kills = 0, misses = 0, t = 0, last = 0, raf = 0, dead = false, safeUntil = 0, first = 0, flash = 0;
    let stick: { id: number; sx: number; sy: number; dx: number; dy: number } | null = null;
    const started = performance.now();
    const KEYMAP: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

    const shoot = (x: number, y: number) => {
      const i = targets.findIndex((tg, k) => !killed.has(k) && t >= tg.t && t < tg.t + tg.lifeMs);
      if (i >= 0 && hitTarget(targets[i], x, y)) { killed.add(i); kills++; sfx('ok'); flash = t + 120; } else { misses++; sfx('bad'); }
    };
    cv.addEventListener('pointermove', (e) => { const p = toLogical(e); if (stick && e.pointerId === stick.id) { stick.dx = p.x - stick.sx; stick.dy = p.y - stick.sy; } else if (e.pointerType !== 'touch') { ax = p.x; ay = p.y; } });
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const p = toLogical(e);
      if (e.pointerType === 'touch' && !stick && p.x < W * 0.45 && p.y > H * 0.4) { stick = { id: e.pointerId, sx: p.x, sy: p.y, dx: 0, dy: 0 }; return; }
      ax = p.x; ay = p.y; shoot(p.x, p.y);
    });
    const release = (e: PointerEvent) => { if (stick && e.pointerId === stick.id) stick = null; };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    const down = (e: KeyboardEvent) => { if (KEYMAP[e.code]) { e.preventDefault(); keys.add(e.code); } };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    document.addEventListener('keydown', down); document.addEventListener('keyup', up);

    function tick(now: number) {
      if (dead) return;
      const dt = Math.min(50, now - last); last = now; t += dt;
      let mx = 0, my = 0; for (const k of keys) { mx += KEYMAP[k][0]; my += KEYMAP[k][1]; }
      if (stick && Math.hypot(stick.dx, stick.dy) > 12) { mx = stick.dx; my = stick.dy; }
      const len = Math.hypot(mx, my); if (len) { px = Math.max(PLAYER_R, Math.min(W - PLAYER_R, px + (mx / len) * SPEED * dt / 1000)); py = Math.max(PLAYER_R, Math.min(H - PLAYER_R, py + (my / len) * SPEED * dt / 1000)); }
      g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
      const ti = targets.findIndex((tg, k) => !killed.has(k) && t >= tg.t && t < tg.t + tg.lifeMs);
      if (ti >= 0) { const tg = targets[ti], left = 1 - (t - tg.t) / tg.lifeMs; g.strokeStyle = '#2447f0'; g.lineWidth = 3; g.strokeRect(tg.x - TARGET_R, tg.y - TARGET_R, TARGET_R * 2, TARGET_R * 2); g.fillStyle = '#2447f0'; g.fillRect(tg.x - TARGET_R, tg.y + TARGET_R + 4, TARGET_R * 2 * left, 3); g.fillRect(tg.x - 3, tg.y - 3, 6, 6); }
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
      const cx = Math.round(ax), cy = Math.round(ay); g.fillStyle = t < flash ? '#0d8a4a' : '#16181f'; g.fillRect(cx - 11, cy - 1, 8, 2); g.fillRect(cx + 3, cy - 1, 8, 2); g.fillRect(cx - 1, cy - 11, 2, 8); g.fillRect(cx - 1, cy + 3, 2, 8);
      if (stick) { g.strokeStyle = '#c7ccd6'; g.lineWidth = 2; g.strokeRect(stick.sx - 30, stick.sy - 30, 60, 60); }
      hud.innerHTML = `<span class="ag-life">${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(LIVES - Math.max(0, lives))}</span><span>KILL ${String(kills).padStart(2, '0')} / ${TARGETS} · MISS ${misses} · ${Math.ceil(Math.max(0, DURATION_MS - t) / 1000)}초</span>`;
      if (lives <= 0 || t >= DURATION_MS) return finish();
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ kills, misses, left: leave.left() });
      ctx.onDone({ raw: { kills, misses }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '잡은 표적', value: `${s.kills} / ${TARGETS}` }, { label: '빗나간 사격', value: `${misses}번 (-${misses * 10}점)` }, { label: '버틴 시간', value: `${(Math.min(t, DURATION_MS) / 1000).toFixed(1)}초` }, { label: '남은 목숨', value: `${Math.max(0, lives)}개` }] });
    }
    raf = requestAnimationFrame((now) => { last = now; tick(now); });
    return { destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); leave.stop(); wrap.remove(); } };
  },
};
export default game;
