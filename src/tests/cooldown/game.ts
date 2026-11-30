import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { makeSkills, idealCasts, castValue, summarize, DURATION_MS, VISIBLE_MS, EARLY_LOCK_MS, EARLY_PENALTY } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const LABELS = ['Q', 'W', 'E', 'R'];
const CODES: Record<string, number> = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };

const game: GameModule = {
  mount(stage, ctx) {
    const cds = makeSkills(ctx.seed);
    const leave = watchLeave();
    const readyAt = cds.map(() => 0), lastCast = cds.map(() => 0);
    const values: number[] = [];
    let early = 0, dead = false, raf = 0, t0 = 0;
    const started = performance.now();

    const wrap = el('div', 'cd');
    const hud = el('p', 'cd-hud');
    const phase = el('p', 'cd-phase'); phase.setAttribute('role', 'status');
    const row = el('div', 'cd-row');
    const btns = cds.map((cd, i) => {
      const b = el('button', 'cd-skill'); b.type = 'button'; b.dataset.skill = String(i);
      const fill = el('span', 'cd-fill'), key = el('span', 'cd-key', LABELS[i]), sec = el('span', 'cd-sec', `${(cd / 1000).toFixed(1)}초`), fb = el('span', 'cd-fb');
      b.append(fill, key, sec, fb);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i, e.timeStamp > 0 ? e.timeStamp : performance.now()); });
      row.append(b); return { b, fill, fb };
    });
    wrap.append(hud, phase, row); stage.append(wrap);
    const onKey = (e: KeyboardEvent) => { const i = CODES[e.code]; if (i !== undefined && !e.repeat) { e.preventDefault(); press(i, e.timeStamp > 0 ? e.timeStamp : performance.now()); } };
    document.addEventListener('keydown', onKey);

    function press(i: number, stamp: number) {
      if (dead || !t0) return;
      const t = stamp - t0, { b, fb } = btns[i];
      if (t < readyAt[i]) { sfx('bad'); early++; readyAt[i] += EARLY_LOCK_MS; fb.textContent = `헛손질 -${EARLY_PENALTY}`; b.dataset.fb = 'bad'; }
      else {
        const delay = t - readyAt[i], v = castValue(delay);
        sfx(v === 1 ? 'ok' : 'click'); values.push(v); readyAt[i] = t + cds[i]; lastCast[i] = t;
        fb.textContent = v === 1 ? '칼같이!' : `${(delay / 1000).toFixed(1)}초 늦음`; b.dataset.fb = v === 1 ? 'good' : 'late';
      }
      window.setTimeout(() => { if (!dead) { fb.textContent = ''; delete b.dataset.fb; } }, 700);
    }
    function tick(now: number) {
      if (dead) return;
      const t = now - t0;
      if (t >= DURATION_MS) return finish();
      const visible = t < VISIBLE_MS;
      wrap.dataset.blind = visible ? '0' : '1';
      hud.textContent = `TIME ${String(Math.ceil((DURATION_MS - t) / 1000)).padStart(2, '0')}   CAST ${String(values.length).padStart(2, '0')}   MISS ${String(early).padStart(2, '0')}`;
      phase.textContent = visible ? `게이지가 보이는 동안 쿨타임을 외우세요 (${Math.ceil((VISIBLE_MS - t) / 1000)}초 남음)` : '게이지 꺼짐. 머릿속으로 세세요.';
      btns.forEach(({ fill }, i) => { const left = Math.max(0, readyAt[i] - t), span = Math.max(1, readyAt[i] - lastCast[i]); fill.style.height = visible ? `${Math.min(100, (left / span) * 100)}%` : '0%'; });
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ values, early, ideal: idealCasts(cds, DURATION_MS), left: leave.left() });
      ctx.onDone({ raw: { values, early }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '스킬 사용', value: `${s.casts} / ${idealCasts(cds, DURATION_MS)}` }, { label: '칼같이 쓴 횟수', value: `${s.onTime}번` }, { label: '헛손질', value: `${s.early}번` }] });
    }
    raf = requestAnimationFrame((now) => { t0 = now; tick(now); });
    return { destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
