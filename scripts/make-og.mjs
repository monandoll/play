// OG 이미지(1200x630)를 만든다: node scripts/make-og.mjs  (테스트를 추가한 뒤 한 번 실행)
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';

const pick = (src, key) => (src.match(new RegExp(`${key}: '([^']+)'`)) ?? [])[1] ?? '';
const items = [{ slug: 'default', title: '게이머가 방송에서 붙는 30초 테스트', tagline: '끝나면 같은 문제로 붙는 도전 링크가 나옵니다', duration: '로그인 없음 · 한 판 30~40초' }];
for (const d of readdirSync('src/tests', { withFileTypes: true })) {
  const f = `src/tests/${d.name}/config.ts`;
  if (d.isDirectory() && existsSync(f)) { const s = readFileSync(f, 'utf8'); items.push({ slug: pick(s, 'slug'), title: pick(s, 'title'), tagline: pick(s, 'tagline'), duration: pick(s, 'duration') }); }
}
for (const f of readdirSync('src/bundles')) {
  if (!/^(?!registry|combine|bundle).*\.ts$/.test(f)) continue;
  const s = readFileSync(`src/bundles/${f}`, 'utf8'); items.push({ slug: pick(s, 'slug'), title: pick(s, 'title'), tagline: pick(s, 'tagline'), duration: pick(s, 'duration') });
}
const html = (i) => `<!doctype html><html lang="ko"><body style="margin:0;width:1200px;height:630px;background:#0e0f12;color:#f2f0ea;font-family:'Pretendard Variable',Pretendard,'Malgun Gothic','Apple SD Gothic Neo',sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;box-sizing:border-box;word-break:keep-all">
<div style="display:flex;align-items:center;gap:16px;font-size:34px;font-weight:800"><span style="width:34px;height:34px;background:#d4ff3a;clip-path:polygon(18% 8%,78% 0,100% 46%,82% 96%,26% 100%,0 52%)"></span>모난돌 플레이</div>
<div><div style="color:#d4ff3a;font-size:34px;font-weight:700;margin-bottom:18px">${i.duration}</div>
<div style="font-size:${i.title.length > 12 ? 84 : 118}px;font-weight:800;line-height:1.08;letter-spacing:-.02em">${i.title}</div>
<div style="color:#a9adb6;font-size:36px;margin-top:22px;line-height:1.35">${i.tagline}</div></div>
<div style="display:flex;justify-content:space-between;font-size:28px;color:#a9adb6;border-top:2px solid #2c3038;padding-top:22px"><span style="color:#d4ff3a;font-weight:700">monandoll.github.io/play</span><span>점수 · 게임 나이대 · 같은 문제로 대결</span></div></body></html>`;
mkdirSync('public/og', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const i of items) { await p.setContent(html(i)); await p.screenshot({ path: `public/og/${i.slug}.png` }); console.log('og', i.slug); }
await b.close();
