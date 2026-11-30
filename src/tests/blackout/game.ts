import type { GameModule } from '../../lib/types';
import { getAudio, playSteps } from '../../lib/audio';
import { watchLeave, el } from '../../lib/game-util';
import { makeWaves, scoreWave, summarize, LIVES, WAVES, type WaveScore } from './score';
import { sfx } from '../../lib/sfx';
import './game.css';

const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
const NAMES = ['앞', '앞 오른쪽', '오른쪽', '뒤 오른쪽', '뒤', '뒤 왼쪽', '왼쪽', '앞 왼쪽'];
const KEYS: Record<string, number> = { Numpad8: 0, Numpad9: 1, Numpad6: 2, Numpad3: 3, Numpad2: 4, Numpad1: 5, Numpad4: 6, Numpad7: 7, KeyW: 0, KeyE: 1, KeyD: 2, KeyC: 3, KeyX: 4, KeyZ: 5, KeyA: 6, KeyQ: 7 };
const FRIEND_PITCH = 1.6; // 적과 꽤 비슷하다. 높낮이를 귀 기울여 들어야 한다

const game: GameModule = {
  mount(stage, ctx) {
    const waves = makeWaves(ctx.seed);
    const results: WaveScore[] = [];
    const answers: [number | null, number][] = [];
    const leave = watchLeave();
    let dead = false, idx = -1, t0 = 0, open = false, started = 0, audioFailed = false, lives = LIVES, score = 0, limit = 0, timer = 0;
    const sound = (az: number, friendly: boolean) => { try { friendly ? playSteps(getAudio(), az, 4, 0.16, FRIEND_PITCH) : playSteps(getAudio(), az); } catch (e) { audioFailed = true; console.error('audio', e); } };

    const wrap = el('div', 'bo');
    const hud = el('p', 'bo-hud'); hud.dataset.hud = '';
    const status = el('p', 'bo-status', '불이 꺼졌습니다. 소리만 듣고 막으세요.'); status.setAttribute('role', 'status');
    const ring = el('div', 'bo-ring'); ring.append(el('div', 'bo-me', '나'));
    const btns = NAMES.map((name, i) => {
      const b = el('button', 'bo-dir', ARROWS[i]); b.type = 'button'; b.setAttribute('aria-label', name); b.dataset.dir = String(i); b.disabled = true;
      const a = (i * 45 * Math.PI) / 180; b.style.left = `${50 + Math.sin(a) * 40}%`; b.style.top = `${50 - Math.cos(a) * 40}%`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); answer(i); }); ring.append(b); return b;
    });
    const pre = el('div', 'bo-pre');
    const hearE = el('button', 'btn', '적 발소리 듣기'); hearE.type = 'button';
    const hearF = el('button', 'btn', '아군 발소리 듣기'); hearF.type = 'button';
    const go = el('button', 'btn primary', '시작'); go.type = 'button'; go.dataset.go = '';
    pre.append(hearE, hearF, go);
    wrap.append(hud, status, ring, pre); stage.append(wrap);
    const paint = () => { hud.innerHTML = `<span class="bo-life">${'♥'.repeat(lives)}${'♡'.repeat(LIVES - lives)}</span><span>WAVE ${Math.min(idx + 1, WAVES)} / ${WAVES}</span><span>${String(score).padStart(4, '0')}</span>`; };
    paint();
    hearE.addEventListener('click', () => { sound(-90, false); status.textContent = '낮고 무거운 발소리 = 적. 그 방향을 누르세요.'; });
    hearF.addEventListener('click', () => { sound(90, true); status.textContent = '높고 빠른 발소리 = 아군. 누르면 안 됩니다.'; });
    go.addEventListener('click', () => { sfx('click'); try { getAudio(); } catch { audioFailed = true; } pre.remove(); started = performance.now(); next(); });
    const onKey = (e: KeyboardEvent) => { const d = KEYS[e.code]; if (d !== undefined && open) { e.preventDefault(); answer(d); } };
    document.addEventListener('keydown', onKey);

    function next() {
      if (dead) return;
      idx++;
      if (idx >= WAVES || lives <= 0) return finish();
      paint(); btns.forEach((b) => { b.className = 'bo-dir'; b.disabled = true; });
      wrap.dataset.wave = String(idx);
      status.textContent = '…';
      timer = window.setTimeout(() => {
        if (dead) return;
        sound(waves[idx].dir * 45, waves[idx].friendly);
        t0 = performance.now() + 40; open = true; wrap.dataset.open = '1';
        btns.forEach((b) => (b.disabled = false));
        status.textContent = '어느 쪽?';
        limit = window.setTimeout(() => { if (open) answer(null); }, waves[idx].windowMs);
      }, 520);
    }
    function answer(dir: number | null) {
      if (!open || dead) return;
      open = false; delete wrap.dataset.open; clearTimeout(limit);
      const w = waves[idx], ms = performance.now() - t0, r = scoreWave(w, dir, ms); answers.push([dir, ms]);
      results.push(r); score += r.points; if (r.lifeLost) lives--; sfx(r.lifeLost ? 'bad' : r.kind === 'void' ? 'click' : 'ok');
      btns.forEach((b) => (b.disabled = true));
      btns[w.dir].classList.add(w.friendly ? 'is-friend' : 'is-target');
      if (dir !== null && dir !== w.dir) btns[dir].classList.add('is-wrong');
      status.textContent = { block: '막았다 +25', graze: '스쳤다 +5', hit: '맞았다! 목숨 -1', pass: '아군 통과 +25', teamkill: '아군을 쳤다! 목숨 -1', void: '너무 빨라서 무효' }[r.kind];
      if (r.lifeLost) { wrap.classList.remove('is-hit'); void wrap.offsetWidth; wrap.classList.add('is-hit'); }
      paint();
      timer = window.setTimeout(next, 480);
    }
    function finish() {
      const s = summarize(results, leave.left(), audioFailed);
      ctx.onDone({ raw: { answers }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '버틴 웨이브', value: `${s.waves} / ${WAVES}` }, { label: '정확히 막음', value: `${s.blocks}번` }, { label: '남은 목숨', value: `${s.livesLeft}개` }] });
    }
    return { destroy() { dead = true; open = false; clearTimeout(timer); clearTimeout(limit); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
