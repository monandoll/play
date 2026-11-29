// OG 이미지(1200x630)를 만든다: node scripts/make-og.mjs  (테스트를 추가한 뒤 한 번 실행)
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';

const pick = (src, key) => (src.match(new RegExp(`${key}: '([^']+)'`)) ?? [])[1] ?? '';
const read = (f) => { const s = readFileSync(f, 'utf8'); return { slug: pick(s, 'slug'), title: pick(s, 'title'), tagline: pick(s, 'tagline'), duration: pick(s, 'duration') }; };
const items = [{ slug: 'default', title: '게이머 체력장', tagline: '귀 · 반응 · 에임 · 판단 · 기억 · 타이밍', duration: '7 STAGES · 로그인 없음' }];
for (const d of readdirSync('src/tests', { withFileTypes: true })) { const f = `src/tests/${d.name}/config.ts`; if (d.isDirectory() && existsSync(f)) items.push(read(f)); }
for (const f of readdirSync('src/bundles')) if (/^(?!registry|combine|bundle).*\.ts$/.test(f)) items.push(read(`src/bundles/${f}`));
const font = (name) => `data:font/woff2;base64,${readFileSync(`public/fonts/${name}`).toString('base64')}`;
const html = (i) => `<!doctype html><html lang="ko"><head><style>
@font-face{font-family:G;src:url(${font('Galmuri11.woff2')});font-weight:400}@font-face{font-family:G;src:url(${font('Galmuri11-Bold.woff2')});font-weight:700}
body{margin:0;width:1200px;height:630px;background:#eceef2;color:#16181f;font-family:G,'Malgun Gothic',monospace;word-break:keep-all;padding:44px 64px;box-sizing:border-box;display:flex;flex-direction:column}
</style></head><body>
<div style="display:flex;justify-content:space-between;font-size:26px;font-weight:700"><span style="color:#d92d20">1UP</span><span style="color:#a86a00">HI-SCORE</span><span style="color:#5a5f6d">FREE PLAY</span></div>
<div style="display:flex;justify-content:space-between;font-size:26px"><span style="color:#1560d4">YOU</span><span>1000</span><span style="color:#5a5f6d">모난돌 플레이</span></div>
<div style="border-top:4px solid #16181f;margin-top:18px"></div>
<div style="font-size:26px;color:#1560d4;margin-top:38px">${i.duration}</div>
<div style="font-weight:700;font-size:${i.title.length > 9 ? 84 : 112}px;line-height:1.25;margin-top:6px"><span style="background:linear-gradient(transparent 62%,#ffd60a 62%);padding:0 .1em">${i.title}</span></div>
<div style="font-size:32px;line-height:1.5;margin-top:14px;max-width:1000px">${i.tagline}</div>
<div style="margin-top:auto;font-size:30px;font-weight:700">▶ PRESS START <span style="color:#5a5f6d;font-weight:400;font-size:24px;margin-left:18px">등급 · 점수 · 게임 나이대 · 같은 문제로 대결</span></div>
<div style="border-top:3px solid #c7ccd6;margin-top:18px;padding-top:14px;font-size:26px;font-weight:700;color:#16181f">monandoll.github.io/play</div>
</body></html>`;
mkdirSync('public/og', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const i of items) { await p.setContent(html(i)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: `public/og/${i.slug}.png` }); console.log('og', i.slug); }
await b.close();
