/** 순위표. 서버에서 받아 표로 그린다. 점수는 서버가 입력 기록으로 다시 계산한 값이다. */
import { ROOM_RE } from './challenge';

interface Row { nick: string; score: number; at: number; }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
const myNick = () => { try { return localStorage.getItem('mnd_nick') ?? ''; } catch { return ''; } };

export function mountBoard(root: HTMLElement): void {
  const api = (root.dataset.api ?? '').replace(/\/$/, ''), id = root.dataset.id ?? '';
  const rows = root.querySelector<HTMLElement>('[data-rows]')!;
  const r = new URLSearchParams(location.search).get('r') ?? '', room = ROOM_RE.test(r) ? r : '';
  let period = 'all', input = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', req = 0;
  const say = (m: string) => { rows.innerHTML = `<tr><td class="empty" colspan="4">${m}</td></tr>`; };
  const paint = () => root.querySelectorAll<HTMLButtonElement>('[data-period],[data-input]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.period ?? b.dataset.input) === (b.dataset.period ? period : input))));

  async function load() {
    paint();
    const mine = ++req;
    try {
      const q = new URLSearchParams({ id, input, period }); if (room) q.set('room', room);
      const res = await fetch(`${api}/rank?${q}`);
      if (!res.ok) throw new Error(String(res.status));
      const list: Row[] = (await res.json()).rows ?? [];
      if (mine !== req) return; // 그사이 다른 조건을 눌렀다
      const me = myNick();
      if (!list.length) return say('아직 기록이 없습니다. 첫 줄에 이름을 올려 보세요.');
      rows.innerHTML = list.map((x, i) => `<tr class="${x.nick === me ? 'is-me' : ''}"><td class="num">${i + 1}</td><td>${esc(String(x.nick))}</td><td class="num">${Number(x.score)}</td><td class="num">${day(Number(x.at))}</td></tr>`).join('');
    } catch { if (mine === req) say('순위표를 불러오지 못했습니다. 잠시 뒤에 다시 열어 보세요.'); }
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-period],[data-input]');
    if (!b) return;
    if (b.dataset.period) period = b.dataset.period; else input = b.dataset.input!;
    void load();
  });
  // 결과 화면에서 순위에 올리면 그 입력 방식의 표로 다시 그린다
  document.addEventListener('mnd:rank', (e) => { const d = (e as CustomEvent<{ input?: string }>).detail; if (d?.input) input = d.input; void load(); });
  if (room) { const n = root.querySelector('[data-room]'); if (n) { n.textContent = `방 코드 ${room}의 순위만 보여 줍니다.`; (n as HTMLElement).hidden = false; } }
  void load();
}
