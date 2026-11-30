/** 게임 셸: 대기 → 진행(종목 1개 또는 여러 개) → 결과. 테스트 종류를 모른다. */
import type { GameModule, GameResult, Grade, GameStat } from './types';
import { parseChallenge, buildChallengeQuery, type InputKind, type Challenge } from './challenge';
import { randomSeed } from './rng';
import { cleanNickname } from './nickname';
import { currentSource } from './source';
import { track } from './events';
import { drawCard } from './card';
import { ageBand } from './age';
import { combine } from '../bundles/combine';
import { spriteSvg, moodFor, rankLetter } from './mascot';
import { sfx } from './sfx';
import { readRecord, writeRecord } from './records';

export interface Boot {
  id: string; title: string; maxScore: number; grades: Grade[];
  steps: { slug: string; title: string }[];
  types?: Record<string, { name: string; line: string }>;
  pageUrl: string; siteName: string; siteUrl: string; eventsEndpoint: string;
  /** 순위 서버 주소. 비어 있으면 순위 등록을 숨긴다. */
  apiBase: string;
}

/** 순위 등록에 필요한 것: 서버가 내준 세션, 그 판의 문제 번호, 종목별 입력 기록 */
interface RankTicket { session: Promise<{ t: number; sig: string } | null>; seed: number; steps: unknown[]; }
const RANK_ERRORS: Record<string, string> = {
  rate: '순위 등록은 10분에 5번까지예요. 잠시 뒤에 다시 눌러 주세요.',
  used: '이 판은 이미 순위에 올렸어요.',
  nick: '이 이름은 쓸 수 없어요. 다른 이름으로 적어 주세요.',
};
const games = import.meta.glob<{ default: GameModule }>('../tests/*/game.ts');
const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 저장소가 막혀 있어도 계속 */ } },
};

export function boot(stage: HTMLElement): void {
  const b: Boot = JSON.parse(stage.dataset.boot!);
  const multi = b.steps.length > 1;
  const challenge: Challenge | null = parseChallenge(new URLSearchParams(location.search), b.maxScore, b.id);
  const src = currentSource();
  /** 스트리머 방. 방 링크로 들어왔거나, 같은 탭에서 방으로 들어온 뒤 다른 게임으로 넘어온 경우 */
  const room = challenge?.room ?? (src.kind === 'room' ? src.detail : undefined);
  const base = { slug: b.id, source: src.kind, sourceDetail: src.detail };
  const ev = (name: Parameters<typeof track>[0], props: Parameters<typeof track>[1] = {}) => track(name, { ...base, ...props }, b.eventsEndpoint);
  let input: InputKind = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse';
  let seed = challenge?.seed ?? randomSeed();
  let current: { destroy(): void } | null = null;
  const gradeOf = (score: number) => b.grades.find((g) => score >= g.min) ?? b.grades[b.grades.length - 1];
  ev('visit');

  const idleHtml = stage.innerHTML;
  const showIdle = () => {
    stage.innerHTML = idleHtml;
    const v = $(stage, '[data-versus]');
    if (v && challenge?.score !== undefined) {
      v.hidden = false;
      v.innerHTML = `<b>${esc(challenge.nick ?? '상대')}</b> 님 기록 <b>${challenge.score}점</b>. 같은 문제로 붙습니다.`;
    } else if (v && challenge?.tampered) { v.hidden = false; v.textContent = '이 링크의 기록은 확인할 수 없어 버렸습니다(고쳐졌거나 예전 링크). 문제는 같은 것으로 시작합니다.'; v.dataset.tampered = '1'; }
    else if (v && challenge) { v.hidden = false; v.textContent = challenge.room ? `${challenge.room} 방의 문제로 시작합니다. 끝나고 순위 등록을 누르면 이 방 순위표에 올라갑니다.` : '공유받은 문제로 시작합니다.'; }
    const start = $<HTMLButtonElement>(stage, '[data-start]');
    start.disabled = false;
    start.addEventListener('pointerdown', (e) => { input = e.pointerType === 'touch' ? 'touch' : 'mouse'; }, { once: true });
    start.addEventListener('click', () => play(), { once: true });
    const onSpace = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || !start.isConnected) return;
      if ((e.target as HTMLElement).closest?.('input,textarea')) return;
      e.preventDefault(); document.removeEventListener('keydown', onSpace); start.click();
    };
    document.addEventListener('keydown', onSpace);
  };

  function play() {
    const attempt = (readRecord(b.id, 'n') ?? 0) + 1;
    writeRecord(b.id, 'n', attempt);
    ev('start', { input });
    stage.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    const done: { slug: string; title: string; r: GameResult }[] = [];
    const t0 = performance.now();
    // 서버에 "지금 시작했다"는 세션을 받아 둔다. 게임은 응답을 기다리지 않는다.
    const api = b.apiBase.replace(/\/$/, ''), playSeed = seed;
    const session: RankTicket['session'] | null = api
      ? fetch(`${api}/session`, { method: 'POST', body: JSON.stringify({ id: b.id, seed: playSeed }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : null;

    const run = async (i: number) => {
      const step = b.steps[i];
      const mod = (await games[`../tests/${step.slug}/game.ts`]()).default;
      stage.innerHTML = ''; stage.dataset.game = '1'; sfx('start');
      current = mod.mount(stage, {
        seed: seed + i, input,
        onDone: (r) => {
          current?.destroy(); current = null; delete stage.dataset.game;
          if (!r.valid) return showInvalid(r, () => run(i));
          done.push({ slug: step.slug, title: step.title, r });
          if (i + 1 < b.steps.length) return showBetween(i + 1);
          finish();
        },
      });
    };

    const showBetween = (i: number) => {
      const last = done[done.length - 1];
      stage.innerHTML = `<div class="result between" data-between>
<p class="slip-head"><span>STAGE ${i} / ${b.steps.length} CLEAR · ${esc(last.title)}</span><span>NEXT: ${esc(b.steps[i].title)}</span></p>
<div class="res"><div class="rank">${rankLetter(last.r.score, 1000)}</div>
<div class="scorebox"><span class="lbl">SCORE</span><span class="score">${String(last.r.score).padStart(4, '0')}</span><span class="of">/ 1000</span></div>
<table class="slip-t"><tbody>${last.r.stats.map((s) => `<tr><th>${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`).join('')}</tbody></table></div>
<div class="after"><button class="btn primary big" data-next>NEXT STAGE</button><kbd>SPACE</kbd></div></div>`;
      const nextBtn = $<HTMLButtonElement>(stage, '[data-next]');
      const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat && nextBtn.isConnected) { e.preventDefault(); document.removeEventListener('keydown', onKey); nextBtn.click(); } };
      document.addEventListener('keydown', onKey);
      $(stage, '[data-next]').addEventListener('click', () => { void run(i); }, { once: true });
    };

    const showInvalid = (r: GameResult, retry: () => void) => {
      ev('complete', { input, valid: false, score: 0, durationMs: Math.round(r.durationMs) });
      stage.innerHTML = `<div class="result" data-invalid><p class="slip-head"><span>NO CONTEST · 무효</span><span>기록하지 않음</span></p>
<p class="opinion">${spriteSvg('dizzy', 56)}<span>${esc(r.invalidReason ?? '기록을 잴 수 없었어요.')}</span></p>
<div class="after"><button class="btn primary" data-retry>${multi ? '이 종목 다시 하기' : 'RETRY'}</button></div></div>`;
      $(stage, '[data-retry]').addEventListener('click', retry, { once: true });
    };

    const finish = () => {
      let score: number, stats: GameStat[], typeName = '', typeLine = '';
      if (multi) {
        const c = combine(done.map((d) => ({ slug: d.slug, score: d.r.score })));
        score = c.score; stats = done.map((d) => ({ label: d.title, value: `${d.r.score}점` }));
        const t = b.types?.[c.best]; if (t) { typeName = t.name; typeLine = t.line; }
      } else { score = done[0].r.score; stats = done[0].r.stats; }
      const durationMs = multi ? performance.now() - t0 : done[0].r.durationMs;
      ev('complete', { input, valid: true, score, durationMs: Math.round(durationMs) });
      showResult({ score, stats, typeName, typeLine, attempt, rank: session ? { session, seed: playSeed, steps: done.map((d) => d.r.raw ?? null) } : null });
    };

    void run(0);
  }

  function showResult(x: { score: number; stats: GameStat[]; typeName: string; typeLine: string; attempt: number; rank: RankTicket | null }) {
    const g = gradeOf(x.score);
    const age = ageBand(x.score, b.maxScore);
    const headline = x.typeName || g.name;
    const line = x.typeLine || g.line;
    let vsHtml = '', vsText: string | undefined;
    if (challenge?.score !== undefined && seed === challenge.seed) {
      const d = x.score - challenge.score, who = challenge.nick ?? '상대';
      vsText = d > 0 ? `${who}님을 ${d}점 차로 이겼다` : d < 0 ? `${who}님에게 ${-d}점 차로 졌다` : `${who}님과 동점`;
      vsHtml = `<p class="vs ${d > 0 ? 'win' : d < 0 ? 'lose' : ''}" data-vs>${esc(vsText)} (${challenge.score}점 대 ${x.score}점)</p>`;
    }
    if (readRecord(b.id, 'first') === null) writeRecord(b.id, 'first', x.score);
    if (x.score > (readRecord(b.id, 'best') ?? -1)) writeRecord(b.id, 'best', x.score);
    const mood = moodFor(x.score, b.maxScore);
    sfx(x.score >= b.maxScore * 0.45 ? 'clear' : 'bad');
    stage.innerHTML = `<div class="result" data-result data-score="${x.score}">
<p class="slip-head"><span>RESULT · ${esc(b.title)}</span><span data-attempt>${x.attempt === 1 ? '첫 판 기록' : x.attempt + '번째 판'} · ${input === 'touch' ? '터치' : '마우스'}</span></p>
<div class="res"><div class="rank" data-rank>${rankLetter(x.score, b.maxScore)}<small>RANK</small></div>
<div class="scorebox"><span class="lbl">SCORE</span><span class="score" data-count>${String(x.score).padStart(4, '0')}</span><span class="of">/ ${b.maxScore}</span>
<p class="age">게임 나이대<b data-age>${esc(age)}</b></p></div>
<table class="slip-t"><tbody>
<tr><th>${x.typeName ? '유형' : '등급'}</th><td class="cy" data-grade>${esc(headline)}</td></tr>
${x.typeName ? `<tr><th>등급</th><td>${esc(g.name)}</td></tr>` : ''}
${x.stats.map((s) => `<tr><th>${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`).join('')}
</tbody></table></div>
<p class="opinion">${spriteSvg(mood, 56)}<span>${esc(line)}</span></p>${vsHtml}
<div class="after"><button class="btn primary" data-link>도전 링크 복사</button>
<label class="field">NAME <input id="nick" maxlength="12" autocomplete="off" placeholder="이름" value="${esc(store.get('mnd_nick') ?? '')}"></label><button class="btn" data-submit-rank hidden>순위 등록</button></div>
<div class="more"><button class="btn text" data-save>결과 이미지 저장</button><button class="btn text" data-share>공유</button><button class="btn text" data-same>같은 문제 다시</button><button class="btn text" data-again>새 문제로 다시</button></div>
<p class="toast" role="status" data-toast></p>
<p class="fine">도전 링크로 들어온 사람은 같은 문제를 풉니다. 게임 나이대는 재미용 이름표이고 실제 나이와는 관계없습니다.</p></div>`;
    countUp($<HTMLElement>(stage, '[data-count]'), x.score);
    const toast = (m: string) => { $(stage, '[data-toast]').textContent = m; };
    const nickEl = $<HTMLInputElement>(stage, '#nick');
    const nick = () => { const c = cleanNickname(nickEl.value); if (c.ok) store.set('mnd_nick', c.value); return c.ok ? c.value : undefined; };
    const link = () => `${b.pageUrl}?${buildChallengeQuery({ seed, score: x.score, nick: nick(), input, room }, b.id)}`;
    const text = () => `${b.title} ${x.score}점, 게임 나이대 ${age} (${headline}). 같은 문제로 붙어 보세요.`;
    const card = async () => drawCard({ site: b.siteName, siteUrl: b.siteUrl, title: b.title, score: x.score, maxScore: b.maxScore, grade: headline, rank: rankLetter(x.score, b.maxScore), age, line, stats: x.stats, nick: nick(), attempt: x.attempt, versus: vsText });
    const toBlob = async () => { const cv = await card(); return new Promise<Blob | null>((res) => cv.toBlob(res, 'image/png')); };
    nickEl.addEventListener('change', () => { if (nickEl.value.trim() && !cleanNickname(nickEl.value).ok) toast('이 닉네임은 쓸 수 없어요. 다른 걸로 적어 주세요.'); });
    $(stage, '[data-link]').addEventListener('click', async () => {
      const l = link(); stage.dataset.lastLink = l;
      try { await navigator.clipboard.writeText(l); toast('도전 링크를 복사했어요. 채팅창이나 메신저에 붙여 넣으세요.'); }
      catch { toast('복사가 막혀 있어요. 아래 주소를 직접 복사하세요: ' + l); }
      ev('share', { via: 'link', nick: nick() });
    });
    $(stage, '[data-save]').addEventListener('click', async () => {
      const blob = await toBlob(); if (!blob) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${b.id}-${x.score}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('결과 이미지를 저장했어요.');
      ev('share', { via: 'image', nick: nick() });
    });
    const shareBtn = $<HTMLButtonElement>(stage, '[data-share]');
    if (!navigator.share) shareBtn.hidden = true;
    shareBtn.addEventListener('click', async () => {
      try {
        const blob = await toBlob();
        const file = blob && new File([blob], `${b.id}.png`, { type: 'image/png' });
        const data: ShareData = { title: b.title, text: text(), url: link() };
        if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
        await navigator.share(data); ev('share', { via: 'webshare', nick: nick() });
      } catch { /* 공유 창을 닫은 경우 */ }
    });
    const rankBtn = $<HTMLButtonElement>(stage, '[data-submit-rank]');
    void x.rank?.session.then((s) => { if (s && rankBtn.isConnected) rankBtn.hidden = false; });
    rankBtn.addEventListener('click', async () => {
      const t = x.rank, s = await t?.session, n = nick();
      if (!t || !s) return;
      if (!n) { toast('순위에 올릴 이름을 NAME 칸에 적어 주세요.'); nickEl.focus(); return; }
      rankBtn.disabled = true;
      try {
        const res = await fetch(`${b.apiBase.replace(/\/$/, '')}/rank`, { method: 'POST', body: JSON.stringify({ id: b.id, seed: t.seed, t: s.t, sig: s.sig, nick: n, input, room: room ?? '', steps: t.steps }) });
        const d: { score?: number; place?: number; error?: string } = await res.json().catch(() => ({}));
        if (res.status === 201) {
          rankBtn.textContent = '순위 등록 완료'; rankBtn.dataset.done = '1'; stage.dataset.rankScore = String(d.score);
          toast(`순위에 올렸어요. 지금 ${d.place}위입니다(서버 계산 ${d.score}점).`);
          ev('rank_submit', { input, score: d.score ?? 0 });
          document.dispatchEvent(new CustomEvent('mnd:rank', { detail: { input } }));
        } else {
          rankBtn.disabled = d.error !== 'rate' && d.error !== 'nick';
          toast(RANK_ERRORS[d.error ?? ''] ?? '이 기록은 서버에서 확인되지 않아 순위에 올릴 수 없어요.');
        }
      } catch { rankBtn.disabled = false; toast('서버에 닿지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); }
    });
    $(stage, '[data-same]').addEventListener('click', () => play());
    $(stage, '[data-again]').addEventListener('click', () => { seed = randomSeed(); play(); });
  }

  showIdle();
}

/** 점수가 0에서 올라가는 연출. 움직임 줄이기를 켠 사람에게는 바로 보여 준다. */
function countUp(el: HTMLElement, to: number): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || to === 0) return;
  const t0 = performance.now(), dur = 700;
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / dur);
    el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))).padStart(4, '0');
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  el.textContent = '0000'; requestAnimationFrame(step);
}
