import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { makeRounds, markerAt, pointsForError, summarize, MIN_MS, TIMEOUT_MS, ROUNDS, TOP } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const rounds = makeRounds(ctx.seed);
    const leave = watchLeave();
    const errors: (number | null)[] = [];
    let voids = 0, idx = -1, t0 = 0, dead = false, live = false, raf = 0, timer = 0;
    const started = performance.now();

    const pad = el('button', 'tm-pad'); pad.type = 'button'; pad.dataset.pad = '';
    const status = el('span', 'tm-status');
    const bar = el('span', 'tm-bar'); const zone = el('span', 'tm-zone'); const needle = el('span', 'tm-needle'); needle.dataset.needle = '';
    bar.append(zone, needle);
    const hint = el('span', 'tm-hint', '바늘이 노란 표시에 왔을 때 누르세요 (클릭 · 터치 · 스페이스)');
    pad.append(status, bar, hint); stage.append(pad);
    const later = (ms: number, fn: () => void) => { timer = window.setTimeout(() => { if (!dead) fn(); }, ms); };

    function next() {
      idx++;
      if (idx >= rounds.length) return finish();
      status.textContent = `${idx + 1} / ${rounds.length}`;
      zone.style.left = `${rounds[idx].center * 100}%`; pad.dataset.round = String(idx);
      needle.style.left = '0%'; pad.dataset.state = 'ready';
      later(600, () => {
        raf = requestAnimationFrame((now) => { t0 = now; live = true; pad.dataset.state = 'live'; loop(now); later(TIMEOUT_MS, () => stop(null)); });
      });
    }
    function loop(now: number) {
      if (dead || !live) return;
      needle.style.left = `${markerAt(rounds[idx], now - t0) * 100}%`;
      raf = requestAnimationFrame(loop);
    }
    function stop(stamp: number | null) {
      if (dead || !live) return;
      live = false; clearTimeout(timer); cancelAnimationFrame(raf); pad.dataset.state = 'stopped';
      if (stamp === null) { sfx('bad'); errors.push(null); status.textContent = '시간 초과'; }
      else {
        const t = stamp - t0;
        if (t < MIN_MS) { sfx('bad'); voids++; errors.push(null); status.textContent = '너무 빨라서 무효'; }
        else {
          const pos = markerAt(rounds[idx], t), err = Math.abs(pos - rounds[idx].center);
          needle.style.left = `${pos * 100}%`; errors.push(err);
          const pts = pointsForError(err); sfx(pts >= TOP / 2 ? 'ok' : 'bad');
          status.textContent = pts === TOP ? `칼타이밍! +${TOP}` : `오차 ${(err * 100).toFixed(1)}% · +${pts}`;
        }
      }
      later(900, next);
    }
    const onDown = (e: PointerEvent) => { e.preventDefault(); stop(e.timeStamp > 0 ? e.timeStamp : performance.now()); };
    const onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); stop(e.timeStamp > 0 ? e.timeStamp : performance.now()); } };
    pad.addEventListener('pointerdown', onDown); document.addEventListener('keydown', onKey);

    function finish() {
      const s = summarize({ errors, voids, left: leave.left() });
      ctx.onDone({ raw: { errors, voids }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '칼타이밍', value: `${s.perfect} / ${ROUNDS}` }, { label: '평균 오차', value: `${s.avgErrorPct}%` }] });
    }

    next();
    return { destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); pad.remove(); } };
  },
};
export default game;
