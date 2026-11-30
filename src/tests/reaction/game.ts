import type { GameModule } from '../../lib/types';
import { watchLeave, el, onNextFrame } from '../../lib/game-util';
import { makeRounds, summarize, MIN_MS, SIGNALS } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const FAKE_SHOW_MS = 1000;

const game: GameModule = {
  mount(stage, ctx) {
    const signals = makeRounds(ctx.seed);
    const leave = watchLeave();
    const times: number[] = [];
    let mistakes = 0, voids = 0, idx = -1, dead = false, timer = 0, raf = 0, t0 = 0;
    let state: 'wait' | 'go' | 'fake' | 'pause' = 'pause';
    const started = performance.now();

    const pad = el('button', 'rx-pad'); pad.type = 'button'; pad.dataset.pad = '';
    const big = el('span', 'rx-big'); const sub = el('span', 'rx-sub');
    pad.append(big, sub); stage.append(pad);

    const show = (s: typeof state, b: string, m: string) => { state = s; pad.dataset.state = s; big.textContent = b; sub.textContent = m; };
    const later = (ms: number, fn: () => void) => { timer = window.setTimeout(() => { if (!dead) fn(); }, ms); };

    // 신호가 뜰 때는 글자 힌트가 없다: 색으로만 구분한다
    function next() {
      idx++;
      if (idx >= SIGNALS) return finish();
      show('wait', '기다려요', `${idx + 1} / ${SIGNALS} · 연두색만 누르세요. 청록색은 속임 신호예요`);
      later(signals[idx].waitMs, () => {
        raf = onNextFrame((t) => {
          if (dead) return;
          if (signals[idx].fake) { show('fake', '', ''); later(FAKE_SHOW_MS, () => { show('pause', '잘 참았어요', ''); later(600, next); }); }
          else { show('go', '', ''); t0 = t; }
        });
      });
    }

    function press(stamp: number) {
      if (dead || state === 'pause') return;
      clearTimeout(timer); cancelAnimationFrame(raf);
      if (state === 'wait') { sfx('bad'); mistakes++; show('pause', '너무 빨랐어요', '실수 1번 (120점 감점)'); }
      else if (state === 'fake') { sfx('bad'); mistakes++; show('pause', '속았어요', '실수 1번 (120점 감점)'); }
      else {
        const ms = stamp - t0;
        if (ms < MIN_MS) { voids++; show('pause', '무효', '사람이 낼 수 없는 속도라 기록하지 않았어요'); }
        else { sfx('ok'); times.push(ms); show('pause', `${Math.round(ms)}ms`, ''); }
      }
      later(800, next);
    }
    const onDown = (e: PointerEvent) => { e.preventDefault(); press(e.timeStamp > 0 ? e.timeStamp : performance.now()); };
    const onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(e.timeStamp > 0 ? e.timeStamp : performance.now()); } };
    pad.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);

    function finish() {
      const s = summarize({ times, mistakes, voids, left: leave.left() });
      ctx.onDone({ raw: { times, mistakes, voids }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '반응 중앙값', value: `${s.medianMs}ms` }, { label: '가장 빠른 판', value: `${s.bestMs}ms` }, { label: '실수', value: `${s.mistakes}번` }],
      });
    }

    show('pause', '준비', ''); later(700, next);
    return { destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); pad.remove(); } };
  },
};
export default game;
