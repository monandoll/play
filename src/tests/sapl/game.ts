import type { GameModule } from '../../lib/types';
import { getAudio, playSteps } from '../../lib/audio';
import { watchLeave, el } from '../../lib/game-util';
import { DIRS, ROUNDS, TIMEOUT_MS, makeRounds, scoreRound, summarize, type RoundScore } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
// 키보드: 숫자패드 방향 그대로, 또는 QWE / A D / ZXC
const KEYS: Record<string, number> = { Numpad8: 0, Numpad9: 1, Numpad6: 2, Numpad3: 3, Numpad2: 4, Numpad1: 5, Numpad4: 6, Numpad7: 7, KeyW: 0, KeyE: 1, KeyD: 2, KeyC: 3, KeyX: 4, KeyZ: 5, KeyA: 6, KeyQ: 7 };

const game: GameModule = {
  mount(stage, ctx) {
    const rounds = makeRounds(ctx.seed);
    const results: RoundScore[] = [];
    /** 순위 등록 때 서버가 다시 채점할 입력 기록: [누른 방향, 걸린 시간] */
    const answers: [number | null, number][] = [];
    const leave = watchLeave();
    const timers: number[] = [];
    let dead = false, idx = -1, t0 = 0, open = false, started = 0, audioFailed = false, limit = 0;
    /** 소리를 못 내는 기기에서도 화면이 멈추지 않게 한다. 대신 그 판은 기록하지 않는다. */
    const sound = (az: number, steps?: number) => { try { playSteps(getAudio(), az, steps); } catch (e) { audioFailed = true; console.error('audio', e); } };

    const wrap = el('div', 'sapl');
    const status = el('p', 'sapl-status', '헤드폰이나 이어폰을 끼고, 좌우가 맞는지 먼저 확인하세요.');
    status.setAttribute('role', 'status');
    const ring = el('div', 'sapl-ring');
    const me = el('div', 'sapl-me', '나'); ring.append(me);
    const btns = DIRS.map((name, i) => {
      const b = el('button', 'sapl-dir', ARROWS[i]);
      b.type = 'button'; b.setAttribute('aria-label', name); b.dataset.dir = String(i); b.disabled = true;
      const a = (i * 45 * Math.PI) / 180;
      b.style.left = `${50 + Math.sin(a) * 40}%`; b.style.top = `${50 - Math.cos(a) * 40}%`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); answer(i); });
      ring.append(b); return b;
    });
    const pre = el('div', 'sapl-pre');
    const check = el('button', 'btn', '좌우 확인 소리 듣기'); check.type = 'button'; check.dataset.check = '';
    const go = el('button', 'btn primary', '준비됐어요, 시작'); go.type = 'button'; go.dataset.go = '';
    pre.append(check, go);
    wrap.append(status, ring, pre);
    stage.append(wrap);

    check.addEventListener('click', () => { sfx('click');
      status.textContent = '왼쪽 → 오른쪽 순서로 들리면 정상이에요. 반대면 이어폰을 바꿔 끼세요.';
      sound(-90, 2); timers.push(window.setTimeout(() => sound(90, 2), 900));
    });
    go.addEventListener('click', () => { sfx('click'); try { getAudio(); } catch { audioFailed = true; } pre.remove(); started = performance.now(); next(); });

    const onKey = (e: KeyboardEvent) => { const d = KEYS[e.code]; if (d !== undefined && open) { e.preventDefault(); answer(d); } };
    document.addEventListener('keydown', onKey);

    function next() {
      if (dead) return;
      idx++;
      if (idx >= ROUNDS) return finish();
      btns.forEach((b) => { b.className = 'sapl-dir'; b.disabled = true; });
      status.textContent = `${idx + 1} / ${ROUNDS} · 잘 들으세요`;
      timers.push(window.setTimeout(() => {
        if (dead) return;
        sound(rounds[idx] * 45, 2); // 발소리는 두 번뿐
        t0 = performance.now() + 40; open = true;
        btns.forEach((b) => (b.disabled = false));
        status.textContent = `${idx + 1} / ${ROUNDS} · 어느 쪽에서 났나요?`;
        limit = window.setTimeout(() => { if (open) answer(null); }, TIMEOUT_MS); // 문제마다 새로 건다
      }, 650));
    }

    function answer(dir: number | null) {
      if (!open || dead) return;
      open = false; clearTimeout(limit);
      const ms = performance.now() - t0, r = scoreRound(rounds[idx], dir, ms); answers.push([dir, ms]);
      results.push(r); sfx(r.kind === 'hit' || r.kind === 'near' ? 'ok' : 'bad');
      btns.forEach((b) => (b.disabled = true));
      btns[rounds[idx]].classList.add('is-target');
      if (dir !== null && dir !== rounds[idx]) btns[dir].classList.add('is-wrong');
      status.textContent = r.kind === 'hit' ? `정답 +${r.points}` : r.kind === 'near' ? `한 칸 옆 +${r.points}` : r.kind === 'timeout' ? '시간 초과' : r.kind === 'void' ? '너무 빨라서 무효' : r.frontBack ? '앞뒤가 뒤집혔어요' : `정답은 ${DIRS[rounds[idx]]}`;
      timers.push(window.setTimeout(next, 750));
    }

    function finish() {
      const s = summarize(results, leave.left());
      if (audioFailed) { s.valid = false; s.invalidReason = '이 기기에서는 소리를 낼 수 없어서 잴 수 없었어요. 다른 브라우저나 기기로 해 보세요.'; }
      ctx.onDone({ raw: { answers }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '정답', value: `${s.hits} / ${ROUNDS}` }, { label: '한 칸 옆', value: `${s.nears}번` }, { label: '앞뒤 착각', value: `${s.frontBack}번` }, { label: '응답 중앙값', value: `${(s.medianMs / 1000).toFixed(2)}초` }],
      });
    }

    return { destroy() { dead = true; open = false; timers.forEach(clearTimeout); clearTimeout(limit); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
