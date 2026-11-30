import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { makeRounds, countCorrect, summarize, CELLS, SHOW_MS, COUNTS } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const rounds = makeRounds(ctx.seed);
    const leave = watchLeave();
    const correct: number[] = [];
    const allPicks: number[][] = [];
    let idx = -1, dead = false, timer = 0, picking = false, picks: number[] = [];
    const started = performance.now();

    const wrap = el('div', 'mm');
    const status = el('p', 'mm-status'); status.setAttribute('role', 'status');
    const grid = el('div', 'mm-grid'); grid.dataset.grid = '';
    const cells = Array.from({ length: CELLS }, (_, i) => {
      const c = el('button', 'mm-cell'); c.type = 'button'; c.dataset.cell = String(i); c.setAttribute('aria-label', `${Math.floor(i / 6) + 1}행 ${(i % 6) + 1}열`); c.disabled = true;
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(i); });
      grid.append(c); return c;
    });
    wrap.append(status, grid); stage.append(wrap);
    const later = (ms: number, fn: () => void) => { timer = window.setTimeout(() => { if (!dead) fn(); }, ms); };

    function next() {
      idx++;
      if (idx >= rounds.length) return finish();
      picks = []; picking = false; grid.dataset.phase = 'show';
      cells.forEach((c) => { c.className = 'mm-cell'; c.disabled = true; });
      status.textContent = `${idx + 1} / ${rounds.length} · 점 ${rounds[idx].length}개 위치를 외우세요`;
      later(500, () => {
        rounds[idx].forEach((c) => cells[c].classList.add('is-dot'));
        later(SHOW_MS, () => {
          cells.forEach((c) => { c.classList.remove('is-dot'); c.disabled = false; });
          picking = true; grid.dataset.phase = 'pick';
          status.textContent = `어디였죠? ${rounds[idx].length}칸을 누르세요`;
        });
      });
    }
    function pick(i: number) {
      if (!picking || dead || picks.includes(i)) return;
      picks.push(i); cells[i].classList.add('is-pick'); sfx('click');
      status.textContent = `${picks.length} / ${rounds[idx].length}`;
      if (picks.length < rounds[idx].length) return;
      picking = false; grid.dataset.phase = 'reveal';
      const n = countCorrect(rounds[idx], picks); correct.push(n); allPicks.push([...picks]); sfx(n === rounds[idx].length ? 'ok' : 'bad');
      const target = new Set(rounds[idx]);
      cells.forEach((c, k) => { c.disabled = true; if (target.has(k)) c.classList.add('is-dot'); if (picks.includes(k)) c.classList.add(target.has(k) ? 'is-right' : 'is-wrong'); });
      status.textContent = `${n} / ${rounds[idx].length}칸 맞혔어요`;
      later(1100, next);
    }
    function finish() {
      const s = summarize({ correct, left: leave.left() });
      ctx.onDone({ raw: { picks: allPicks }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '맞힌 칸', value: `${s.got} / ${s.total}` }, { label: '다 맞힌 판', value: `${s.perfectRounds} / ${COUNTS.length}` }] });
    }

    next();
    return { destroy() { dead = true; clearTimeout(timer); leave.stop(); wrap.remove(); } };
  },
};
export default game;
