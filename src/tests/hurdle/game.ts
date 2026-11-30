import type { GameModule } from '../../lib/types';
import { watchLeave, el, makeCanvas, SCREEN } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { makeCourse, distanceAt, jumpY, clears, summarize, DURATION_MS, HURDLE_H, LIVES } from './score';
import '../dodge/game.css';

const W = 800, H = 300, GROUND = 240, PX = 140, PW = 28, PH = 34, HW = 20;

const game: GameModule = {
  mount(stage, ctx) {
    const course = makeCourse(ctx.seed);
    const leave = watchLeave();
    const wrap = el('div', 'ag'); wrap.dataset.field = 'hurdle';
    const hud = el('p', 'ag-hud'); wrap.append(hud); stage.append(wrap);
    const { cv, g } = makeCanvas(wrap, W, H);
    wrap.append(el('p', 'ag-hint', ctx.input === 'touch' ? '화면을 누르면 점프' : '스페이스 · 클릭 · ↑ 로 점프'));
    const state = course.map(() => 0); // 0 아직, 1 넘음, 2 걸림
    let t = 0, last = 0, raf = 0, dead = false, lives = LIVES, cleared = 0, jumpAt = -9999, next = 0;
    const started = performance.now();

    const jump = () => { if (dead) return; if (jumpY(t - jumpAt) === 0) { jumpAt = t; sfx('click'); } };
    const onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) { e.preventDefault(); jump(); } };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    document.addEventListener('keydown', onKey);

    function tick(now: number) {
      if (dead) return;
      const dt = Math.min(50, now - last); last = now; t += dt;
      const dist = distanceAt(t), y = jumpY(t - jumpAt);
      g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
      g.fillStyle = '#c7ccd6'; for (let x = -(dist % 40); x < W; x += 40) g.fillRect(Math.round(x), GROUND + 6, 20, 2);
      g.fillStyle = '#16181f'; g.fillRect(0, GROUND, W, 2);
      for (let i = next; i < course.length; i++) {
        const sx = PX + (distanceAt(course[i].t) - dist);
        if (sx > W + 40) break;
        if (sx < -40) { next = i + 1; continue; }
        if (state[i] === 0 && Math.abs(sx - PX) < (PW + HW) / 2) {
          if (!clears(y)) { state[i] = 2; lives--; sfx('bad'); wrap.classList.remove('is-hit'); void wrap.offsetWidth; wrap.classList.add('is-hit'); }
        } else if (state[i] === 0 && sx < PX - (PW + HW) / 2) { state[i] = 1; cleared++; sfx('ok'); }
        g.fillStyle = state[i] === 2 ? '#e9a59e' : '#d92d20';
        g.fillRect(Math.round(sx - HW / 2), GROUND - HURDLE_H, HW, HURDLE_H); g.fillStyle = SCREEN; g.fillRect(Math.round(sx - HW / 2 + 4), GROUND - HURDLE_H + 8, HW - 8, HURDLE_H - 8);
      }
      const top = GROUND - PH - Math.round(y);
      g.fillStyle = '#a8a08c'; g.fillRect(PX - PW / 2, top, PW, PH);
      g.fillStyle = '#d92d20'; g.fillRect(PX - PW / 2, top + 6, PW, 6);
      g.fillStyle = '#0b0b10'; g.fillRect(PX + 2, top + 16, 4, 4); g.fillRect(PX + 9, top + 16, 4, 4);
      hud.innerHTML = `<span class="ag-life">${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(LIVES - Math.max(0, lives))}</span><span>HURDLE ${cleared} / ${course.length} · ${Math.ceil(Math.max(0, DURATION_MS - t) / 1000)}초</span>`;
      if (lives <= 0 || t >= DURATION_MS) return finish();
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ cleared, total: course.length, left: leave.left() });
      ctx.onDone({ raw: { cleared, total: course.length }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '넘은 허들', value: `${s.cleared} / ${s.total}` }, { label: '달린 시간', value: `${(Math.min(t, DURATION_MS) / 1000).toFixed(1)}초` }, { label: '남은 목숨', value: `${Math.max(0, lives)}개` }] });
    }
    raf = requestAnimationFrame((now) => { last = now; tick(now); });
    return { destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
