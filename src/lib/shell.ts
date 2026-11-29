/** 게임 셸: 대기 → 진행 → 결과. 테스트 종류를 모른다. */
import type { GameModule, GameResult, Grade } from './types';
import { parseChallenge, buildChallengeQuery, type InputKind, type Challenge } from './challenge';
import { randomSeed } from './rng';
import { cleanNickname } from './nickname';
import { classifySource } from './source';
import { track } from './events';
import { drawCard } from './card';

interface Boot { slug: string; title: string; maxScore: number; grades: Grade[]; pageUrl: string; siteName: string; siteUrl: string; eventsEndpoint: string; }

const games = import.meta.glob<{ default: GameModule }>('../tests/*/game.ts');
const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 무시 */ } },
};

export function boot(stage: HTMLElement): void {
  const b: Boot = JSON.parse(stage.dataset.boot!);
  const loader = games[`../tests/${b.slug}/game.ts`];
  if (!loader) return;
  const challenge: Challenge | null = parseChallenge(new URLSearchParams(location.search), b.maxScore);
  const src = classifySource(location.href, document.referrer);
  const base = { slug: b.slug, source: src.kind, sourceDetail: src.detail };
  let input: InputKind = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse';
  let seed = challenge?.seed ?? randomSeed();
  let current: { destroy(): void } | null = null;
  const gradeOf = (score: number) => b.grades.find((g) => score >= g.min) ?? b.grades[b.grades.length - 1];
  track('visit', base, b.eventsEndpoint);

  const idleHtml = stage.innerHTML;
  const showIdle = () => {
    stage.innerHTML = idleHtml;
    const v = $(stage, '[data-versus]');
    if (v && challenge?.score !== undefined) {
      v.hidden = false;
      v.innerHTML = `<b>${esc(challenge.nick ?? '상대')}</b>님 기록 <b>${challenge.score}점</b>. 같은 문제로 붙습니다.`;
    } else if (v && challenge) { v.hidden = false; v.textContent = '공유받은 문제 세트로 시작합니다.'; }
    const start = $<HTMLButtonElement>(stage, '[data-start]');
    start.disabled = false;
    start.addEventListener('pointerdown', (e) => { input = e.pointerType === 'touch' ? 'touch' : 'mouse'; }, { once: true });
    start.addEventListener('click', play, { once: true });
  };

  async function play() {
    const mod = (await loader()).default;
    const n = Number(store.get(`mnd_n_${b.slug}`) || '0') + 1;
    store.set(`mnd_n_${b.slug}`, String(n));
    track('start', { ...base, input }, b.eventsEndpoint);
    stage.innerHTML = '';
    current = mod.mount(stage, { seed, input, onDone: (r) => { current?.destroy(); current = null; showResult(r, n); } });
  }

  function showResult(r: GameResult, attempt: number) {
    track('complete', { ...base, input, score: r.score, valid: r.valid, durationMs: Math.round(r.durationMs) }, b.eventsEndpoint);
    if (!r.valid) {
      stage.innerHTML = `<div class="result"><p class="grade">이번 판은 무효예요</p><p class="line">${esc(r.invalidReason ?? '기록을 잴 수 없었어요.')}</p><div class="actions"><button class="btn primary wide" data-again>다시 하기</button></div></div>`;
      $(stage, '[data-again]').addEventListener('click', () => { play(); });
      return;
    }
    const g = gradeOf(r.score);
    let vsHtml = '', vsText: string | undefined;
    if (challenge?.score !== undefined && seed === challenge.seed) {
      const d = r.score - challenge.score, who = challenge.nick ?? '상대';
      vsText = d > 0 ? `${who}님을 ${d}점 차로 이겼다` : d < 0 ? `${who}님에게 ${-d}점 차로 졌다` : `${who}님과 동점`;
      vsHtml = `<p class="vs ${d > 0 ? 'win' : d < 0 ? 'lose' : ''}" data-vs>${esc(vsText)} (${challenge.score}점 → ${r.score}점)</p>`;
    }
    stage.innerHTML = `<div class="result" data-result data-score="${r.score}">
<span class="badge">${attempt === 1 ? '첫 판 기록' : attempt + '번째 판'} · ${input === 'touch' ? '터치' : '마우스'}</span>
<div class="score">${r.score}<small>/ ${b.maxScore}점</small></div>
<p class="grade">${esc(g.name)}</p><p class="line">${esc(g.line)}</p>${vsHtml}
<dl class="stats">${r.stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>
<div class="field"><label for="nick">닉네임</label><input id="nick" maxlength="12" autocomplete="off" placeholder="도전 링크에 표시돼요" value="${esc(store.get('mnd_nick') ?? '')}"></div>
<div class="actions">
<button class="btn primary wide" data-link>도전 링크 복사 — 같은 문제로 붙기</button>
<button class="btn" data-save>결과 이미지 저장</button>
<button class="btn" data-share>공유</button>
<button class="btn" data-same>같은 문제 다시</button>
<button class="btn" data-again>새 문제로 다시</button>
</div><p class="toast" role="status" data-toast></p></div>`;
    const toast = (m: string) => { $(stage, '[data-toast]').textContent = m; };
    const nickEl = $<HTMLInputElement>(stage, '#nick');
    const nick = () => { const c = cleanNickname(nickEl.value); if (c.ok) store.set('mnd_nick', c.value); return c.ok ? c.value : undefined; };
    const link = () => `${b.pageUrl}?${buildChallengeQuery({ seed, score: r.score, nick: nick(), input, room: challenge?.room })}`;
    const text = () => `${b.title} ${r.score}점 (${g.name}). 같은 문제로 붙어 보세요.`;
    const card = () => drawCard({ site: b.siteName, siteUrl: b.siteUrl, title: b.title, score: r.score, maxScore: b.maxScore, grade: g.name, line: g.line, stats: r.stats, nick: nick(), attempt, versus: vsText });
    const toBlob = () => new Promise<Blob | null>((res) => card().toBlob(res, 'image/png'));
    nickEl.addEventListener('change', () => { if (nickEl.value.trim() && !cleanNickname(nickEl.value).ok) toast('이 닉네임은 쓸 수 없어요. 다른 걸로 적어 주세요.'); });
    $(stage, '[data-link]').addEventListener('click', async () => {
      const l = link();
      try { await navigator.clipboard.writeText(l); toast('도전 링크를 복사했어요. 채팅창에 붙여 넣으세요.'); }
      catch { prompt('이 링크를 복사하세요', l); }
      (stage as HTMLElement).dataset.lastLink = l;
      track('share', { ...base, via: 'link' }, b.eventsEndpoint);
    });
    $(stage, '[data-save]').addEventListener('click', async () => {
      const blob = await toBlob(); if (!blob) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${b.slug}-${r.score}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('결과 이미지를 저장했어요.');
      track('share', { ...base, via: 'image' }, b.eventsEndpoint);
    });
    const shareBtn = $<HTMLButtonElement>(stage, '[data-share]');
    if (!navigator.share) shareBtn.hidden = true;
    shareBtn.addEventListener('click', async () => {
      try {
        const blob = await toBlob();
        const file = blob && new File([blob], `${b.slug}.png`, { type: 'image/png' });
        const data: ShareData = { title: b.title, text: text(), url: link() };
        if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
        await navigator.share(data); track('share', { ...base, via: 'webshare' }, b.eventsEndpoint);
      } catch { /* 취소 */ }
    });
    $(stage, '[data-same]').addEventListener('click', () => { play(); });
    $(stage, '[data-again]').addEventListener('click', () => { seed = randomSeed(); play(); });
  }

  showIdle();
}
