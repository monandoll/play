// 빌드 결과물(dist)의 검색 노출 체크리스트 검사: node scripts/check-seo.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const SITE = 'https://monandoll.github.io/play/';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });
// 검색 엔진 소유 확인 파일(google….html, naver….html)은 페이지가 아니므로 검사에서 뺀다
const files = walk('dist').filter((f) => !/^(google|naver)[0-9a-z]+[.]html$/.test(basename(f)));
const errors = [], titles = new Map(), descs = new Map();
const one = (html, re) => (html.match(re) ?? [])[1];
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sitemap = existsSync('dist/sitemap-0.xml') ? readFileSync('dist/sitemap-0.xml', 'utf8') : '';

for (const f of files) {
  const html = readFileSync(f, 'utf8');
  const rel = f.replace(/\\/g, '/').replace(/^dist\//, '').replace(/index\.html$/, '');
  const err = (m) => errors.push(`${rel || '/'}: ${m}`);
  const noindex = /<meta name="robots" content="noindex"/.test(html);
  if (!/<html lang="ko"/.test(html)) err('lang="ko" 없음');
  const title = one(html, /<title>([^<]+)<\/title>/), desc = one(html, /<meta name="description" content="([^"]+)"/);
  if (!title) err('title 없음'); if (!desc) err('description 없음');
  if (!noindex) {
    if (titles.has(title)) err(`title 중복: ${titles.get(title)}`); titles.set(title, rel);
    if (descs.has(desc)) err(`description 중복: ${descs.get(desc)}`); descs.set(desc, rel);
    if (title && title.length > 60) err(`title ${title.length}자(60자 초과)`);
    if (desc && (desc.length < 50 || desc.length > 160)) err(`description ${desc.length}자(50~160자 권장)`);
    const h1 = (html.match(/<h1[\s>]/g) ?? []).length; if (h1 !== 1) err(`h1 ${h1}개`);
    const canon = one(html, /<link rel="canonical" href="([^"]+)"/);
    if (canon !== SITE + rel) err(`canonical 불일치: ${canon}`);
    const og = one(html, /<meta property="og:image" content="([^"]+)"/);
    if (!og?.startsWith(SITE)) err('og:image 절대 주소 아님');
    else if (!existsSync('dist/' + og.slice(SITE.length))) err(`og:image 파일 없음: ${og}`);
    if (!sitemap.includes(`<loc>${SITE + rel}</loc>`)) err('sitemap에 없음');
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { err('구조화 데이터 JSON 오류'); } }
  } else if (sitemap.includes(`<loc>${SITE + rel}</loc>`)) err('noindex인데 sitemap에 있음');
  if (/^(t|d)\//.test(rel)) {
    const text = strip(html);
    for (const k of ['규칙', '점수는 이렇게 계산합니다', '게임 나이대', '점수 올리는 법', '기기마다 다른 점', '자주 묻는 질문', '재미용']) if (!text.includes(k)) err(`본문에 "${k}" 없음`);
    if (text.length < 1800) err(`본문 ${text.length}자(1800자 미만)`);
    if (!/"@type":"FAQPage"/.test(html)) err('FAQPage 없음');
    if (!/class="next"/.test(html)) err('다음 테스트 링크 없음');
    if (!/href="\/play\/c\/|href="\/play\/"/.test(html)) err('허브 링크 없음');
  }
  if (/adsbygoogle|googlesyndication/.test(html)) err('광고 코드가 들어 있음(승인 전 금지)');
}
if (!existsSync('dist/sitemap-index.xml')) errors.push('sitemap-index.xml 없음');
if (!existsSync('dist/robots.txt') || !readFileSync('dist/robots.txt', 'utf8').includes('sitemap-index.xml')) errors.push('robots.txt가 sitemap을 가리키지 않음');
console.log(`검사한 페이지 ${files.length}개`);
if (errors.length) { console.error(errors.map((e) => ' ✗ ' + e).join('\n')); process.exit(1); }
console.log(' ✓ 검색 노출 체크리스트 통과');
