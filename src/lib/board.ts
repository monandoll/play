/** 순위표. 서버에서 받아 표로 그린다. 점수는 서버가 입력 기록으로 다시 계산한 값이다. */
import { ROOM_RE } from './challenge';
import { currentSource } from './source';

interface Row { nick: string; score: number; at: number; }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
const myNick = () => { try { return localStorage.getItem('mnd_nick') ?? ''; } catch { return ''; } };

export function mountBoard(root: HTMLElement): void {
  const api = (root.dataset.api ?? '').replace(/\/$/, ''), id = root.dataset.id ?? '';
  const rows = root.querySelector<HTMLElement>('[data-rows]')!;
  const r = new URLSearchParams(location.search).get('r') ?? '', src = currentSource();
  /** 방 링크로 들어왔거나, 같은 탭에서 방으로 들어온 뒤 넘어온 경우 */
  const room = ROOM_RE.test(r) ? r : src.kind === 'room' ? src.detail : '';
  let scope = room ? 'room' : 'all';
  let period = 'all', input = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', req = 0;
  const say = (m: string) => { rows.innerHTML = `<tr><td class="empty" colspan="4">${m}</td></tr>`; };
  const paint = () => root.querySelectorAll<HTMLButtonElement>('[data-period],[data-input],[data-scope]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.period ? b.dataset.period === period : b.dataset.input ? b.dataset.input === input : b.dataset.scope === scope)));

  async function load() {
    paint();
    const mine = ++req;
    try {
      const q = new URLSearchParams({ id, input, period }); if (room && scope === 'room') q.set('room', room);
      const res = await fetch(`${api}/rank?${q}`);
      if (!res.ok) throw new Error(String(res.status));
      const list: Row[] = (await res.json()).rows ?? [];
      if (mine !== req) return; // 그사이 다른 조건을 눌렀다
      const me = myNick();
      if (!list.length) return say(room && scope === 'room' ? '이 방에는 아직 기록이 없습니다. 한 판 하고 순위 등록을 눌러 첫 줄에 올라가 보세요.' : '아직 기록이 없습니다. 첫 줄에 이름을 올려 보세요.');
      rows.innerHTML = list.map((x, i) => `<tr class="${x.nick === me ? 'is-me' : ''}"><td class="num">${i + 1}</td><td>${esc(String(x.nick))}</td><td class="num">${Number(x.score)}</td><td class="num">${day(Number(x.at))}</td></tr>`).join('');
    } catch { if (mine === req) say('순위표를 불러오지 못했습니다. 잠시 뒤에 다시 열어 보세요.'); }
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-period],[data-input],[data-scope]');
    if (!b) return;
    if (b.dataset.period) period = b.dataset.period; else if (b.dataset.input) input = b.dataset.input; else scope = b.dataset.scope!;
    void load();
  });
  // 결과 화면에서 순위에 올리면 그 입력 방식의 표로 다시 그린다
  document.addEventListener('mnd:rank', (e) => { const d = (e as CustomEvent<{ input?: string }>).detail; if (d?.input) input = d.input; void load(); });
  if (room) {
    const g = root.querySelector<HTMLElement>('[data-scope-group]'), mine = root.querySelector<HTMLElement>('[data-scope="room"]');
    if (g && mine) { mine.textContent = `${room} 방`; g.hidden = false; }
  }
  void load();
}
