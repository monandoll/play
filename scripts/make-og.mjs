// OG 이미지(1200x630)를 만든다: node scripts/make-og.mjs  (테스트를 추가한 뒤 한 번 실행)
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';

const pick = (src, key) => (src.match(new RegExp(`${key}: '([^']+)'`)) ?? [])[1] ?? '';
const read = (f) => { const s = readFileSync(f, 'utf8'); return { slug: pick(s, 'slug'), title: pick(s, 'title'), emoji: pick(s, 'emoji'), tagline: pick(s, 'tagline'), duration: pick(s, 'duration') }; };
const items = [{ slug: 'default', title: '게이머 체력장', emoji: '📋', tagline: '귀 · 반응 · 에임 · 판단 · 기억 · 타이밍', duration: '7종목 · 로그인 없음' }];
for (const d of readdirSync('src/tests', { withFileTypes: true })) { const f = `src/tests/${d.name}/config.ts`; if (d.isDirectory() && existsSync(f)) items.push(read(f)); }
for (const f of readdirSync('src/bundles')) if (/^(?!registry|combine|bundle).*\.ts$/.test(f)) items.push(read(`src/bundles/${f}`));
const colors = ['#ffd93b', '#4fdcb0', '#ff8fb8', '#6ec5ff', '#a78bff', '#ffb347'];
const html = (i, n) => `<!doctype html><html lang="ko"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&display=block"></head>
<body style="margin:0;width:1200px;height:630px;background:#fff4dc;background-image:radial-gradient(rgba(27,27,31,.1) 2px,transparent 2px);background-size:26px 26px;color:#1b1b1f;font-family:'Pretendard Variable',Pretendard,'Malgun Gothic','Apple SD Gothic Neo',sans-serif;word-break:keep-all">
<div style="position:absolute;left:44px;top:40px;right:54px;bottom:50px;background:#fff;border:6px solid #1b1b1f;border-radius:32px;box-shadow:12px 12px 0 #1b1b1f;padding:44px 56px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-family:'Bagel Fat One';font-size:36px;display:flex;align-items:center;gap:14px"><span style="width:34px;height:34px;background:#ff5a4e;clip-path:polygon(18% 8%,78% 0,100% 46%,82% 96%,26% 100%,0 52%)"></span>모난돌 플레이</div>
<div style="font-size:26px;font-weight:800;border:4px solid #1b1b1f;border-radius:999px;padding:6px 20px;background:#4fdcb0">${i.duration}</div></div>
<div style="display:flex;align-items:center;gap:36px"><div style="font-size:120px;width:190px;height:190px;display:grid;place-items:center;border:6px solid #1b1b1f;border-radius:36px;background:${colors[n % colors.length]};flex:none">${i.emoji}</div>
<div><div style="font-family:'Bagel Fat One';font-size:${i.title.length > 8 ? 86 : 112}px;line-height:1.08"><span style="background:linear-gradient(transparent 58%,#ffd93b 58%)">${i.title}</span></div>
<div style="font-size:32px;font-weight:700;margin-top:16px;line-height:1.35;color:#5d574c">${i.tagline}</div></div></div>
<div style="display:flex;justify-content:space-between;font-size:26px;font-weight:800;border-top:5px solid #1b1b1f;padding-top:18px"><span>monandoll.github.io/play</span><span style="color:#5d574c;font-weight:700">점수 · 게임 나이대 · 같은 문제로 대결</span></div></div></body></html>`;
mkdirSync('public/og', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
for (const i of items) { await p.setContent(html(i, n++), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `public/og/${i.slug}.png` }); console.log('og', i.slug); }
await b.close();
