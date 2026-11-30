import type { GameModule } from '../../lib/types';
import { watchLeave, el, makeCanvas, SCREEN } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { makeFloors, blockX, drop, summarize, FLOORS, SPAN, BASE_W, MIN_W } from './score';
import '../dodge/game.css';

const W = SPAN, H = 450, BH = 15, BASE_Y = H - 24;
const COLORS = ['#2447f0', '#8094ff', '#5a5f6d'];

const game: GameModule = {
  mount(stage, ctx) {
    const floors = makeFloors(ctx.seed);
    const leave = watchLeave();
    const wrap = el('div', 'ag'); wrap.dataset.field = 'stack';
    const hud = el('p', 'ag-hud'); wrap.append(hud); stage.append(wrap);
    const { cv, g } = makeCanvas(wrap, W, H);
    wrap.append(el('p', 'ag-hint', ctx.input === 'touch' ? '화면을 누르면 떨어집니다' : '스페이스 · 클릭으로 떨어뜨리기'));
    const tower: { x: number; w: number }[] = [{ x: (SPAN - BASE_W) / 2, w: BASE_W }];
    const ratios: number[] = [];
    let floor = 0, w = BASE_W, t0 = 0, raf = 0, dead = false, msg = '', msgUntil = 0;
    const started = performance.now();

    const press = (stamp: number) => {
      if (dead || !t0) return;
      const prev = tower[tower.length - 1], x = blockX(floors[floor], stamp - t0, w), r = drop(prev.x, prev.w, x, w);
      ratios.push(r.ratio);
      if (r.w < MIN_W) { sfx('bad'); return finish(); }
      sfx(r.perfect ? 'ok' : 'click'); msg = r.perfect ? 'PERFECT' : `${Math.round(r.ratio * 100)}%`; msgUntil = stamp + 600;
      tower.push({ x: r.x, w: r.w }); w = r.w; floor++; wrap.dataset.floor = String(floor);
      if (floor >= FLOORS) return finish();
      t0 = stamp;
    };
    const stampOf = (e: Event) => (e.timeStamp > 0 ? e.timeStamp : performance.now());
    const onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(stampOf(e)); } };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); press(stampOf(e)); });
    document.addEventListener('keydown', onKey);

    function draw(now: number) {
      if (dead) return;
      g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
      g.fillStyle = '#c7ccd6'; g.fillRect(0, BASE_Y + BH, W, 2);
      tower.forEach((b, i) => { g.fillStyle = i === 0 ? '#8b909c' : COLORS[i % COLORS.length]; g.fillRect(Math.round(b.x), BASE_Y - i * BH, Math.round(b.w), BH - 2); });
      g.fillStyle = '#d92d20'; g.fillRect(Math.round(blockX(floors[floor], now - t0, w)), BASE_Y - tower.length * BH - 6, Math.round(w), BH - 2);
      hud.innerHTML = `<span>FLOOR ${floor} / ${FLOORS}</span><span>${now < msgUntil ? msg : ''}</span>`;
      raf = requestAnimationFrame(draw);
    }
    function finish() {
      if (dead) return; dead = true;
      const s = summarize({ ratios, left: leave.left() });
      ctx.onDone({ raw: { ratios }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '쌓은 층', value: `${s.floors} / ${FLOORS}` }, { label: '완벽하게 맞춘 층', value: `${s.perfects}층` }, { label: '남은 폭', value: `${Math.round((w / BASE_W) * 100)}%` }] });
    }
    wrap.dataset.floor = '0';
    raf = requestAnimationFrame((now) => { t0 = now; draw(now); });
    return { destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
