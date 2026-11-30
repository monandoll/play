import type { GameModule } from '../../lib/types';
import { watchLeave, el, makeCanvas, SCREEN } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { makeSprays, targetAt, isHit, summarize, SPRAYS, SHOTS, SHOT_MS, TARGET_R, W, H } from './score';
import '../dodge/game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const sprays = makeSprays(ctx.seed);
    const leave = watchLeave();
    const wrap = el('div', 'ag'); wrap.dataset.field = 'recoil';
    const hud = el('p', 'ag-hud'); wrap.append(hud); stage.append(wrap);
    const { cv, g, toLogical } = makeCanvas(wrap, W, H);
    cv.style.cursor = 'none';
    wrap.append(el('p', 'ag-hint', '움직이는 과녁 위에서 누른 채로 있으면 연사됩니다. 조준점이 튀는 반대로 끌면서 과녁을 따라가세요. 떼면 그 연사는 끝납니다.'));
    let idx = 0, n = 0, firing = false, nextAt = 0, shownAt = performance.now(), px = W / 2, py = H / 2, hits = 0, fired = 0, raf = 0, dead = false, pauseUntil = 0;
    let marks: { x: number; y: number; ok: boolean }[] = [];
    const started = performance.now();
    const sync = () => { wrap.dataset.spray = String(idx); wrap.dataset.tx = String(sprays[Math.min(idx, SPRAYS - 1)].tx); wrap.dataset.ty = String(sprays[Math.min(idx, SPRAYS - 1)].ty); };
    sync();

    const move = (e: PointerEvent) => { const p = toLogical(e); px = p.x; py = p.y; };
    const endSpray = (now: number) => { firing = false; idx++; pauseUntil = now + 800; if (idx < SPRAYS) window.setTimeout(() => { if (!dead) { marks = []; shownAt = performance.now(); sync(); } }, 780); };
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); move(e); const now = performance.now(); if (!firing && idx < SPRAYS && now >= pauseUntil) { firing = true; n = 0; nextAt = now; marks = []; } });
    const up = () => { if (firing) endSpray(performance.now()); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    function tick(now: number) {
      if (dead) return;
      const sp = sprays[Math.min(idx, SPRAYS - 1)], tg = targetAt(sp, now - shownAt);
      while (firing && now >= nextAt && n < SHOTS) {
        const k = sp.kick[n], x = px + k.x, y = py + k.y, at = targetAt(sp, nextAt - shownAt), ok = isHit(x - at.x, y - at.y);
        marks.push({ x, y, ok }); fired++; if (ok) hits++; n++; nextAt += SHOT_MS; sfx('click');
        if (n >= SHOTS) endSpray(now);
      }
      g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
      if (idx < SPRAYS || now < pauseUntil) {
        g.strokeStyle = '#16181f'; g.lineWidth = 2; g.strokeRect(Math.round(tg.x) - TARGET_R, tg.y - TARGET_R, TARGET_R * 2, TARGET_R * 2);
        g.fillStyle = '#2447f0'; g.fillRect(Math.round(tg.x) - 3, tg.y - 3, 6, 6);
      }
      for (const m of marks) { g.fillStyle = m.ok ? '#0d8a4a' : '#d92d20'; g.fillRect(Math.round(m.x - 2), Math.round(m.y - 2), 4, 4); }
      const k = firing ? sp.kick[Math.min(n, SHOTS - 1)] : { x: 0, y: 0 }, cx = Math.round(px + k.x), cy = Math.round(py + k.y);
      g.fillStyle = '#16181f'; g.fillRect(cx - 10, cy - 1, 7, 2); g.fillRect(cx + 3, cy - 1, 7, 2); g.fillRect(cx - 1, cy - 10, 2, 7); g.fillRect(cx - 1, cy + 3, 2, 7);
      hud.innerHTML = `<span>SPRAY ${Math.min(idx + 1, SPRAYS)} / ${SPRAYS}${firing ? ` · ${SHOTS - n}발 남음` : ''}</span><span>HIT ${String(hits).padStart(3, '0')} / ${SPRAYS * SHOTS}</span>`;
      if (idx >= SPRAYS && now >= pauseUntil) return finish();
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ hits, fired, left: leave.left() });
      ctx.onDone({ raw: { hits, fired }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '명중', value: `${s.hits} / ${s.total}발` }, { label: '쏜 발', value: `${fired}발` }, { label: '명중률', value: `${fired ? Math.round((hits / fired) * 100) : 0}%` }] });
    }
    raf = requestAnimationFrame(tick);
    return { destroy() { dead = true; cancelAnimationFrame(raf); leave.stop(); wrap.remove(); } };
  },
};
export default game;
