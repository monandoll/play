import type { GameModule } from '../../lib/types';
import { watchLeave, el } from '../../lib/game-util';
import { createRng } from '../../lib/rng';
import { sfx } from '../../lib/sfx';
import { QUOTAS, DAYS, STONES, START_VALUE, breakChance, strikeValue, qualityOf, bankValue, shardValue, makeShop, newMods, applyUpgrade, summarize, type Offer, type Quality } from './score';
import './game.css';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const pad = (n: number) => String(n).padStart(4, '0');

/** 모난 돌 그림. 칠수록 모서리가 다듬어지고 금이 늘어난다. */
function stoneSvg(strikes: number, shape: number[], broken: boolean): string {
  const jag = Math.max(0, 1 - strikes / 7), n = shape.length;
  const pts = shape.map((s, i) => { const a = (i / n) * Math.PI * 2, r = 62 + (s - 0.5) * 46 * jag; return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r * 0.86).toFixed(1)}`; }).join(' ');
  const cracks = Array.from({ length: Math.min(strikes, 7) }, (_, i) => { const a = shape[i % n] * 6.28 + i * 1.7, r1 = 8 + shape[(i + 3) % n] * 14, r2 = 34 + shape[(i + 5) % n] * 22; return `<path d="M${(100 + Math.cos(a) * r1).toFixed(0)} ${(100 + Math.sin(a) * r1).toFixed(0)}L${(100 + Math.cos(a + 0.25) * (r1 + r2) / 2).toFixed(0)} ${(100 + Math.sin(a + 0.25) * (r1 + r2) / 2).toFixed(0)}L${(100 + Math.cos(a) * r2).toFixed(0)} ${(100 + Math.sin(a) * r2).toFixed(0)}"/>`; }).join('');
  return `<svg viewBox="0 0 200 200" width="170" height="170" role="img" aria-label="${broken ? '깨진 돌' : '돌'}"><polygon points="${pts}" fill="${broken ? '#e4e1d8' : '#b9b19c'}" stroke="#16181f" stroke-width="4" stroke-linejoin="round"${broken ? ' stroke-dasharray="7 9"' : ''}/><g fill="none" stroke="#16181f" stroke-width="${broken ? 4 : 2}" stroke-linecap="round" stroke-linejoin="round">${cracks}</g></svg>`;
}

const game: GameModule = {
  mount(stage, ctx) {
    const rng = createRng(ctx.seed);
    const leave = watchLeave();
    let mods = newMods();
    let day = 0, earned = 0, coins = 0, total = 0, brokenCount = 0, bought = 0, stonesLeft = 0, cleared = 0;
    let value = 0, strikes = 0, waterLeft = 0, center = 0.5, shape: number[] = [];
    let phase: 'work' | 'pause' | 'shop' | 'over' = 'pause', dead = false, raf = 0, timer = 0, t0 = 0;
    const started = performance.now();

    const wrap = el('div', 'ch'); wrap.dataset.game = 'chisel';
    const hud = el('p', 'ch-hud');
    const body = el('div', 'ch-body');
    wrap.append(hud, body); stage.append(wrap);
    const later = (ms: number, fn: () => void) => { timer = window.setTimeout(() => { if (!dead) fn(); }, ms); };
    const period = () => 1150 - day * 45;
    const needlePos = (now: number) => { const p = ((now - t0) % period()) / period(); return p < 0.5 ? p * 2 : 2 - p * 2; };

    const paintHud = () => {
      const per = STONES + mods.extraStone;
      hud.innerHTML = `<span>DAY ${Math.min(day + 1, DAYS)} / ${DAYS}</span><span>목표 ${pad(QUOTAS[Math.min(day, DAYS - 1)])}</span><span class="ch-earn">번 돈 ${pad(earned)}</span><span>돌 ${'■'.repeat(stonesLeft)}${'□'.repeat(Math.max(0, per - stonesLeft))}</span><span>동전 ${coins}</span>`;
    };

    function startDay() {
      earned = 0; stonesLeft = STONES + mods.extraStone; wrap.dataset.day = String(day);
      nextStone();
    }
    function nextStone() {
      if (stonesLeft <= 0) return endDay();
      stonesLeft--; value = START_VALUE + mods.bigStone * 10; strikes = 0; waterLeft = mods.water;
      shape = Array.from({ length: 12 }, () => rng.next()); center = 0.2 + rng.next() * 0.6;
      phase = 'work'; wrap.dataset.phase = 'work'; t0 = performance.now();
      render('모난 돌이 왔습니다. 쳐서 다듬거나, 지금 납품하세요.');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function render(msg: string, broken = false) {
      paintHud();
      const band = 0.08 + 0.04 * mods.keenEye;
      body.innerHTML = `<div class="ch-stone">${stoneSvg(strikes, shape, broken)}</div>
<p class="ch-value">값 <b data-value>${value}</b>${mods.polish ? `<small> 납품하면 ${bankValue(value, mods)}</small>` : ''}</p>
<p class="ch-risk">한 번 더 치면 깨질 확률 · 정타 <b>${pct(breakChance(strikes, 'perfect', mods))}</b> · 보통 <b>${pct(breakChance(strikes, 'normal', mods))}</b> · 빗맞음 <b>${pct(breakChance(strikes, 'bad', mods))}</b>${waterLeft ? ` · 물 ${waterLeft}번 남음` : ''}</p>
<div class="ch-bar"><span class="ch-ok" style="left:${(center - 0.3) * 100}%;width:60%"></span><span class="ch-zone" style="left:${(center - band) * 100}%;width:${band * 200}%"></span><span class="ch-needle" data-needle></span></div>
<p class="ch-msg" role="status" data-msg>${msg}</p>
<div class="ch-row"><button class="btn primary" type="button" data-strike${broken ? ' disabled' : ''}>정 치기 <kbd>SPACE</kbd></button><button class="btn" type="button" data-bank${broken ? ' disabled' : ''}>납품 +${bankValue(value, mods)} <kbd>ENTER</kbd></button></div>`;
      body.querySelector('[data-strike]')!.addEventListener('pointerdown', (e) => { e.preventDefault(); strike((e as PointerEvent).timeStamp || performance.now()); });
      body.querySelector('[data-bank]')!.addEventListener('pointerdown', (e) => { e.preventDefault(); bank(); });
    }
    function loop(now: number) {
      if (dead || phase !== 'work') return;
      const n = body.querySelector<HTMLElement>('[data-needle]'); if (n) n.style.left = `${needlePos(now) * 100}%`;
      raf = requestAnimationFrame(loop);
    }
    function strike(stamp: number) {
      if (phase !== 'work' || dead) return;
      const q: Quality = qualityOf(needlePos(stamp), center, mods), p = breakChance(strikes, q, mods), roll = rng.next();
      const label = { perfect: '정타!', normal: '보통', bad: '빗맞음' }[q];
      center = 0.2 + rng.next() * 0.6;
      if (roll < p) {
        if (waterLeft > 0) { waterLeft--; sfx('click'); return render(`${label} · 금이 갔지만 물 덕분에 버텼습니다`); }
        phase = 'pause'; wrap.dataset.phase = 'pause'; brokenCount++; sfx('bad');
        const back = shardValue(value, mods); earned += back; total += back;
        render(`${label} · 깨졌습니다 (${pct(p)}에 걸림)${back ? ` · 파편 +${back}` : ''}`, true);
        wrap.classList.remove('is-hit'); void wrap.offsetWidth; wrap.classList.add('is-hit');
        return later(950, nextStone);
      }
      value = strikeValue(value, q); strikes++; sfx(q === 'perfect' ? 'ok' : 'click');
      render(`${label} · 값이 ${value}이 됐습니다`);
    }
    function bank() {
      if (phase !== 'work' || dead) return;
      const v = bankValue(value, mods); earned += v; total += v; sfx('ok');
      phase = 'pause'; wrap.dataset.phase = 'pause'; paintHud();
      const m = body.querySelector('[data-msg]'); if (m) m.textContent = `납품 +${v}`;
      later(450, nextStone);
    }
    function endDay() {
      cancelAnimationFrame(raf);
      const quota = QUOTAS[day];
      if (earned < quota) return finish();
      cleared++; coins += earned - quota;
      if (cleared >= DAYS) return finish();
      shop(makeShop(rng, day + 1), quota);
    }
    function shop(offers: Offer[], quota: number) {
      phase = 'shop'; wrap.dataset.phase = 'shop'; paintHud();
      const draw = (msg: string) => {
        body.innerHTML = `<p class="ch-clear">DAY ${day + 1} 통과 · ${earned} / ${quota} · 남은 돈이 동전이 됩니다</p>
<p class="ch-coins">동전 <b>${coins}</b></p>
<ul class="ch-shop">${offers.map((o, i) => `<li><button class="btn" type="button" data-buy="${i}"${coins < o.price ? ' disabled' : ''}><kbd>${i + 1}</kbd> ${o.name}<small>${o.effect}</small><b>${o.price}</b></button></li>`).join('')}</ul>
<p class="ch-msg" role="status">${msg}</p>
<div class="ch-row"><button class="btn primary" type="button" data-nextday>다음 날 (목표 ${QUOTAS[day + 1]}) <kbd>ENTER</kbd></button></div>`;
        body.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => b.addEventListener('click', () => buy(Number(b.dataset.buy))));
        body.querySelector('[data-nextday]')!.addEventListener('click', nextDay);
      };
      const buy = (i: number) => { const o = offers[i]; if (!o || coins < o.price || phase !== 'shop') return; coins -= o.price; mods = applyUpgrade(mods, o.id); bought++; offers.splice(i, 1); sfx('ok'); paintHud(); draw(`${o.name}을(를) 샀습니다`); };
      shopBuy = buy; draw('도구를 사거나 그냥 넘어가세요.');
    }
    let shopBuy: (i: number) => void = () => {};
    function nextDay() { if (phase !== 'shop') return; day++; startDay(); }
    function finish() {
      if (dead) return; phase = 'over'; cancelAnimationFrame(raf);
      const quota = QUOTAS[Math.min(day, DAYS - 1)];
      const s = summarize({ daysCleared: cleared, todayEarned: earned, quota, left: leave.left() });
      dead = true;
      ctx.onDone({ raw: { daysCleared: cleared, todayEarned: earned }, score: s.score, valid: s.valid, invalidReason: s.invalidReason, durationMs: performance.now() - started,
        stats: [{ label: '넘긴 날', value: `${cleared} / ${DAYS}` }, { label: '마지막 날 납품', value: `${earned} / ${quota}` }, { label: '깨뜨린 돌', value: `${brokenCount}개` }, { label: '번 돈 합계', value: `${total}` }, { label: '산 도구', value: `${bought}개` }] });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || dead) return;
      if (e.code === 'Space') { e.preventDefault(); strike(e.timeStamp || performance.now()); }
      else if (e.code === 'Enter') { e.preventDefault(); if (phase === 'work') bank(); else if (phase === 'shop') nextDay(); }
      else if (phase === 'shop' && /^Digit[1-3]$/.test(e.code)) { e.preventDefault(); shopBuy(Number(e.code.slice(5)) - 1); }
    };
    document.addEventListener('keydown', onKey);
    startDay();
    return { destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); leave.stop(); wrap.remove(); } };
  },
};
export default game;
