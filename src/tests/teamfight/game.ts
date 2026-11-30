import type { GameModule } from '../../lib/types';
import { watchLeave, el, onNextFrame } from '../../lib/game-util';
import { makeRounds, roundPoints, summarize, ROUNDS, STRIKES, TIMEOUT_MS } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const rounds = makeRounds(ctx.seed);
    const leave = watchLeave();
    const points: number[] = [];
    let strikes = 0, idx = -1, dead = false, timer = 0, limit = 0, raf = 0, hideAt = 0, open = false;
    const started = performance.now();

    const wrap = el('div', 'tf');
    const hud = el('p', 'tf-hud');
    const field = el('div', 'tf-field');
    const status = el('p', 'tf-status'); status.setAttribute('role', 'status');
    const row = el('div', 'tf-row');
    const retreat = el('button', 'btn', '← 뺀다'); retreat.type = 'button'; retreat.dataset.answer = 'retreat';
    const fight = el('button', 'btn', '싸운다 →'); fight.type = 'button'; fight.dataset.answer = 'fight';
    row.append(retreat, fight); wrap.append(hud, field, status, row); stage.append(wrap);
    const later = (ms: number, fn: () => void) => window.setTimeout(() => { if (!dead) fn(); }, ms);
    const paint = () => { hud.innerHTML = `<span>ROUND ${Math.min(idx + 1, ROUNDS)} / ${ROUNDS}</span><span class="tf-strike">${'✕'.repeat(strikes)}${'·'.repeat(STRIKES - strikes)}</span>`; };

    function next() {
      idx++;
      if (idx >= ROUNDS || strikes >= STRIKES) return finish();
      paint(); field.replaceChildren(); status.textContent = '아군이 더 많으면 싸운다, 적이 더 많으면 뺀다'; wrap.dataset.round = String(idx); wrap.dataset.phase = 'wait';
      retreat.disabled = fight.disabled = true;
      timer = later(450, () => {
        for (const d of rounds[idx].dots) { const s = el('span', d.ally ? 'tf-dot is-ally' : 'tf-dot is-enemy'); s.style.left = `${d.x * 100}%`; s.style.top = `${d.y * 100}%`; field.append(s); }
        raf = onNextFrame((t) => {
          open = true; hideAt = t + rounds[idx].showMs; wrap.dataset.phase = 'show'; retreat.disabled = fight.disabled = false;
          timer = later(rounds[idx].showMs, () => { field.replaceChildren(); wrap.dataset.phase = 'ask'; status.textContent = '싸운다? 뺀다?'; });
          limit = later(rounds[idx].showMs + TIMEOUT_MS, () => answer(null, performance.now()));
        });
      });
    }
    function answer(pick: boolean | null, stamp: number) {
      if (!open || dead) return;
      open = false; clearTimeout(timer); clearTimeout(limit);
      const r = rounds[idx], right = r.ally > r.enemy, ok = pick === right;
      const p = roundPoints(ok, Math.max(0, stamp - hideAt));
      points.push(p); if (!ok) strikes++; sfx(ok ? 'ok' : 'bad');
      retreat.disabled = fight.disabled = true; wrap.dataset.phase = 'reveal';
      status.textContent = `아군 ${r.ally} : 적 ${r.enemy} — ${pick === null ? '시간 초과' : ok ? `정답 +${Math.round(p)}` : right ? '싸웠어야 했다' : '뺐어야 했다'}`;
      if (!ok) { wrap.classList.remove('is-bad'); void wrap.offsetWidth; wrap.classList.add('is-bad'); }
      paint();
      timer = later(ok ? 650 : 1100, next);
    }
    const stampOf = (e: Event) => (e.timeStamp > 0 ? e.timeStamp : performance.now());
    retreat.addEventListener('pointerdown', (e) => { e.preventDefault(); answer(false, stampOf(e)); });
    fight.addEventListener('pointerdown', (e) => { e.preventDefault(); answer(true, stampOf(e)); });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); answer(false, stampOf(e)); }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); answer(true, stampOf(e)); }
    };
    document.addEventListener('keydown', onKey);

    function finish() {
      const s = summarize({ points, strikes, left: leave.left() });
      ctx.onDone({ raw: { points, strikes }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '버틴 판', value: `${s.rounds} / ${ROUNDS}` }, { label: '맞힌 판', value: `${s.correct}판` }, { label: '틀린 횟수', value: `${s.strikes} / ${STRIKES}` }] });
    }
    paint(); next();
    return { destroy() { dead = true; open = false; clearTimeout(timer); clearTimeout(limit); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
