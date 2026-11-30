import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { sfx } from '../../lib/sfx';
import { makeCommands, scoreCommand, summarize, COMMANDS, HIDE_FROM, STRIKES, type Token } from './score';
import './game.css';

const GLYPH: Record<Token, string> = { L: '←', U: '↑', R: '→', D: '↓', J: 'A', K: 'B', X: 'C' };
const KEYMAP: Record<string, Token> = { ArrowLeft: 'L', KeyA: 'L', ArrowUp: 'U', KeyW: 'U', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'D', KeyS: 'D', KeyJ: 'J', KeyK: 'K', KeyL: 'X' };

const game: GameModule = {
  mount(stage, ctx) {
    const cmds = makeCommands(ctx.seed);
    const leave = watchLeave();
    const points: number[] = [];
    let idx = -1, pos = 0, t0 = 0, open = false, dead = false, timer = 0, raf = 0, fails = 0;
    const started = performance.now();

    const wrap = el('div', 'cm');
    const hud = el('p', 'cm-hud');
    const seq = el('div', 'cm-seq');
    const bar = el('div', 'cm-bar'); const fill = el('span', 'cm-fill'); bar.append(fill);
    const status = el('p', 'cm-status'); status.setAttribute('role', 'status');
    const pad = el('div', 'cm-pad');
    const mk = (t: Token, cls: string, hint: string) => { const b = el('button', `cm-key ${cls}`); b.type = 'button'; b.dataset.token = t; b.innerHTML = `${GLYPH[t]}<small>${hint}</small>`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); input(t, e.timeStamp > 0 ? e.timeStamp : performance.now()); }); return b; };
    const dpad = el('div', 'cm-dpad'); dpad.append(mk('U', 'is-u', 'W'), mk('L', 'is-l', 'A'), mk('D', 'is-d', 'S'), mk('R', 'is-r', 'D'));
    const btns = el('div', 'cm-btns'); btns.append(mk('J', '', 'J'), mk('K', '', 'K'), mk('X', '', 'L'));
    pad.append(dpad, btns); wrap.append(hud, seq, bar, status, pad); stage.append(wrap);
    const later = (ms: number, fn: () => void) => window.setTimeout(() => { if (!dead) fn(); }, ms);

    function next() {
      idx++;
      if (idx >= COMMANDS || fails >= STRIKES) return finish();
      pos = 0; delete wrap.dataset.hidden; open = false; wrap.dataset.cmd = String(idx); wrap.dataset.phase = 'ready';
      hud.textContent = `COMMAND ${String(idx + 1).padStart(2, '0')} / ${COMMANDS}   OK ${String(points.filter((p) => p > 0).length).padStart(2, '0')}   MISS ${'✕'.repeat(fails)}${'·'.repeat(STRIKES - fails)}`;
      seq.replaceChildren(...cmds[idx].seq.map((t) => el('span', `cm-tok${'JKX'.includes(t) ? ' is-btn' : ''}`, GLYPH[t])));
      status.textContent = idx >= HIDE_FROM ? '외우세요. 곧 가려집니다' : '준비'; fill.style.width = '100%';
      timer = later(650, () => {
        raf = requestAnimationFrame((now) => { t0 = now; open = true; wrap.dataset.phase = 'input'; status.textContent = '입력!'; if (idx >= HIDE_FROM) wrap.dataset.hidden = '1'; loop(now); timer = later(cmds[idx].limitMs, () => end(false, cmds[idx].limitMs, '시간 초과')); });
      });
    }
    function loop(now: number) { if (dead || !open) return; fill.style.width = `${Math.max(0, 100 - ((now - t0) / cmds[idx].limitMs) * 100)}%`; raf = requestAnimationFrame(loop); }
    function input(t: Token, stamp: number) {
      if (!open || dead) return;
      if (t !== cmds[idx].seq[pos]) { seq.children[pos].classList.add('is-bad'); return end(false, stamp - t0, '입력 실수'); }
      seq.children[pos].classList.add('is-ok'); pos++; sfx('click');
      if (pos >= cmds[idx].seq.length) end(true, stamp - t0, '');
    }
    function end(ok: boolean, used: number, why: string) {
      if (!open) return;
      open = false; clearTimeout(timer); cancelAnimationFrame(raf); wrap.dataset.phase = 'done'; delete wrap.dataset.hidden; if (!ok) fails++;
      const p = scoreCommand(ok, used, cmds[idx].limitMs); points.push(p); sfx(ok ? 'ok' : 'bad');
      status.textContent = ok ? `성공 +${Math.round(p)} (${(used / 1000).toFixed(2)}초)` : `실패: ${why}`;
      timer = later(ok ? 550 : 900, next);
    }
    const onKey = (e: KeyboardEvent) => { const t = KEYMAP[e.code]; if (t && !e.repeat) { e.preventDefault(); input(t, e.timeStamp > 0 ? e.timeStamp : performance.now()); } };
    document.addEventListener('keydown', onKey);
    function finish() {
      const s = summarize({ points, left: leave.left() });
      ctx.onDone({ raw: { points }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '성공한 커맨드', value: `${s.success} / ${COMMANDS}` }, { label: '실패', value: `${fails} / ${STRIKES}` }, { label: '도달', value: `${points.length}번째` }] });
    }
    next();
    return { destroy() { dead = true; open = false; clearTimeout(timer); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
