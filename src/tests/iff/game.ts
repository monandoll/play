import type { GameModule } from '../../lib/types';
import { watchLeave, el, onNextFrame } from '../../lib/game-util';
import { makeTargets, summarize, MIN_MS, SHOW_MS } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const game: GameModule = {
  mount(stage, ctx) {
    const targets = makeTargets(ctx.seed);
    const leave = watchLeave();
    const hitTimes: number[] = [];
    let friendlyShots = 0, voids = 0, idx = -1, t0 = 0, dead = false, live = false, timer = 0, raf = 0;
    const started = performance.now();

    const field = el('div', 'if-field'); field.dataset.field = '';
    const hud = el('p', 'if-hud'); hud.setAttribute('role', 'status');
    const legend = el('p', 'if-legend'); legend.innerHTML = '<span class="if-key is-enemy"></span>마름모 = 적, 누르기 <span class="if-key is-friend"></span>네모 = 아군, 참기';
    const tg = el('button', 'if-target'); tg.type = 'button'; tg.hidden = true; tg.dataset.target = '';
    if (ctx.input === 'touch') tg.classList.add('is-touch');
    field.append(hud, legend, tg); stage.append(field);
    const later = (ms: number, fn: () => void) => { timer = window.setTimeout(() => { if (!dead) fn(); }, ms); };

    function next() {
      idx++; live = false; tg.hidden = true;
      if (idx >= targets.length) return finish();
      hud.textContent = `${idx + 1} / ${targets.length}`;
      const t = targets[idx];
      later(t.gapMs, () => {
        tg.className = `if-target ${t.friend ? 'is-friend' : 'is-enemy'}${ctx.input === 'touch' ? ' is-touch' : ''}`;
        tg.dataset.kind = t.friend ? 'friend' : 'enemy'; tg.setAttribute('aria-label', t.friend ? '아군' : '적');
        tg.style.left = `${t.x * 100}%`; tg.style.top = `${t.y * 100}%`; tg.hidden = false;
        raf = onNextFrame((now) => { t0 = now; live = true; later(SHOW_MS, next); });
      });
    }
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      if (dead || !live) return;
      clearTimeout(timer);
      const ms = (e.timeStamp > 0 ? e.timeStamp : performance.now()) - t0;
      if (ms < MIN_MS) voids++;
      else if (targets[idx].friend) { sfx('bad'); friendlyShots++; field.classList.remove('is-oops'); void field.offsetWidth; field.classList.add('is-oops'); }
      else { sfx('ok'); hitTimes.push(ms); }
      next();
    };
    tg.addEventListener('pointerdown', onDown);

    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ hitTimes, friendlyShots, voids, left: leave.left() });
      ctx.onDone({ raw: { hitTimes, friendlyShots, voids }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '적 명중', value: `${s.hits} / 10` }, { label: '아군 오사', value: `${s.friendlyShots}번` }, { label: '명중 중앙값', value: `${s.medianMs}ms` }] });
    }

    next();
    return { destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); leave.stop(); field.remove(); } };
  },
};
export default game;
