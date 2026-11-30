import type { GameModule } from '../../lib/types';
import { watchLeave, el, onNextFrame } from '../../lib/game-util';
import { makeTargets, summarize, MIN_MS, TARGETS, TIME_CAP_MS, LIFE_MS } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const targets = makeTargets(ctx.seed);
    const leave = watchLeave();
    const hitTimes: number[] = [];
    let misses = 0, voids = 0, idx = -1, t0 = 0, dead = false, live = false, raf = 0, life = 0;
    const started = performance.now();

    const field = el('div', 'fk-field'); field.dataset.field = '';
    const hud = el('p', 'fk-hud'); hud.setAttribute('role', 'status');
    const dot = el('button', 'fk-dot'); dot.type = 'button'; dot.setAttribute('aria-label', '표적'); dot.dataset.target = '';
    if (ctx.input === 'touch') dot.classList.add('is-touch');
    field.append(hud, dot); stage.append(field);
    const cap = window.setTimeout(() => finish(), TIME_CAP_MS);

    function next() {
      idx++;
      if (idx >= TARGETS) return finish();
      hud.textContent = `${idx + 1} / ${TARGETS}`;
      live = false; dot.hidden = true;
      raf = onNextFrame(() => {
        dot.style.left = `${targets[idx].x * 100}%`; dot.style.top = `${targets[idx].y * 100}%`; dot.hidden = false;
        raf = onNextFrame((t) => { t0 = t; live = true; clearTimeout(life); life = window.setTimeout(() => { if (!dead && live) { sfx('bad'); next(); } }, LIFE_MS); });
      });
    }
    const stampOf = (e: PointerEvent) => (e.timeStamp > 0 ? e.timeStamp : performance.now());
    const onDot = (e: PointerEvent) => {
      e.preventDefault(); e.stopPropagation();
      if (dead || !live) return;
      clearTimeout(life);
      const ms = stampOf(e) - t0;
      sfx('ok'); if (ms < MIN_MS) voids++; else hitTimes.push(ms);
      next();
    };
    const onField = (e: PointerEvent) => { e.preventDefault(); if (!dead && live) { sfx('bad'); misses++; field.classList.remove('is-miss'); void field.offsetWidth; field.classList.add('is-miss'); } };
    dot.addEventListener('pointerdown', onDot);
    field.addEventListener('pointerdown', onField);

    function finish() {
      if (dead) return; dead = true; clearTimeout(cap);
      const s = summarize({ hitTimes, misses, voids, left: leave.left() });
      ctx.onDone({ raw: { hitTimes, misses, voids }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '명중', value: `${s.hits} / ${TARGETS}` }, { label: '명중 중앙값', value: `${s.medianMs}ms` }, { label: '빗나감', value: `${s.misses}번` }],
      });
    }

    next();
    return { destroy() { dead = true; clearTimeout(cap); clearTimeout(life); cancelAnimationFrame(raf); leave.stop(); field.remove(); } };
  },
};
export default game;
