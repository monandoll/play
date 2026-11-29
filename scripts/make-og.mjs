// OG 이미지(1200x630)를 만든다: node scripts/make-og.mjs  (테스트를 추가한 뒤 한 번 실행)
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';

const pick = (src, key) => (src.match(new RegExp(`${key}: '([^']+)'`)) ?? [])[1] ?? '';
const read = (f) => { const s = readFileSync(f, 'utf8'); return { slug: pick(s, 'slug'), title: pick(s, 'title'), tagline: pick(s, 'tagline'), duration: pick(s, 'duration') }; };
const items = [{ slug: 'default', title: '게이머 체력장 기록부', tagline: '귀 · 반응 · 에임 · 판단 · 기억 · 타이밍, 7종목', duration: '참가비 없음 · 로그인 없음' }];
for (const d of readdirSync('src/tests', { withFileTypes: true })) { const f = `src/tests/${d.name}/config.ts`; if (d.isDirectory() && existsSync(f)) items.push(read(f)); }
for (const f of readdirSync('src/bundles')) if (/^(?!registry|combine|bundle).*\.ts$/.test(f)) items.push(read(`src/bundles/${f}`));
const html = (i) => `<!doctype html><html lang="ko"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@700;800&family=Nanum+Pen+Script&display=block"></head>
<body style="margin:0;width:1200px;height:630px;background:#efe9dc;color:#1c1b19;font-family:'Pretendard Variable',Pretendard,'Malgun Gothic','Apple SD Gothic Neo',sans-serif;word-break:keep-all">
<div style="position:absolute;inset:30px 34px;background:#fbf8f1;border:2px solid #1c1b19;padding:44px 56px;box-sizing:border-box;display:flex;flex-direction:column">
<div style="display:flex;justify-content:space-between;font:700 22px 'Nanum Myeongjo';color:#6a655b"><span>서식 제7호 · 모난돌 플레이</span><span>${i.duration}</span></div>
<div style="font:800 ${i.title.length > 9 ? 76 : 96}px/1.2 'Nanum Myeongjo';margin-top:26px;letter-spacing:.01em">${i.title}</div>
<div style="border-top:5px double #1c1b19;margin-top:20px"></div>
<div style="display:grid;grid-template-columns:150px 1fr;font-size:26px;margin-top:6px">
<div style="font:700 22px 'Nanum Myeongjo';color:#6a655b;padding:18px 0;border-bottom:1px solid #d3ccbc">내용</div><div style="padding:18px 0;border-bottom:1px solid #d3ccbc;line-height:1.4">${i.tagline}</div>
<div style="font:700 22px 'Nanum Myeongjo';color:#6a655b;padding:14px 0;border-bottom:1px solid #d3ccbc">점수</div><div style="padding:0;border-bottom:1px solid #d3ccbc;font:64px/1.25 'Nanum Pen Script';color:#1d3fa6">? ? ?<span style="font:500 22px 'Pretendard Variable','Malgun Gothic',sans-serif;color:#6a655b;margin-left:14px">1000점 만점 · 게임 나이대 판정</span></div></div>
<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid #1c1b19;padding-top:16px"><span style="font:800 26px 'Nanum Myeongjo'">monandoll.github.io/play</span><span style="font-size:21px;color:#6a655b">※ 같은 문제로 친구·시청자와 붙는 도전 링크</span></div>
<div style="position:absolute;right:70px;top:150px;width:170px;height:170px;border:6px solid #cf3527;border-radius:50%;color:#cf3527;transform:rotate(10deg);opacity:.88;display:grid;place-content:center;text-align:center;font:800 26px/1.3 'Nanum Myeongjo';outline:2px solid #cf3527;outline-offset:-14px">체력장<br>접수</div>
</div></body></html>`;
mkdirSync('public/og', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const i of items) { await p.setContent(html(i), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `public/og/${i.slug}.png` }); console.log('og', i.slug); }
await b.close();
