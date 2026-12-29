#!/usr/bin/env node
/* 사이트 빌드 (커밋할 때 pre-commit 훅이 실행해요)
   - photos.js : images/ 에 있는 사진 목록. 없는 사진은 요청하지 않게 해요.
   - 검색용 정적 페이지 : /cocktails/<id>/, /spirits/<id>/, /food/<id>/, /quiz/
   - sitemap.xml, robots.txt, index.html 하단의 전체 페이지 링크
   데이터는 index.html의 데이터 구간과 quiz-questions.js에서 그대로 읽어요.
   도메인을 바꾸면 아래 SITE 한 줄만 고치면 돼요. */
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import vm from 'vm';
import {fileURLToPath} from 'url';
import {execFileSync} from 'child_process';
import magazine from './magazine.mjs';
import {buildEnglish, PAIRS as EN_PAIRS, EN_URLS} from './en.mjs';
import {TYPES as T_TYPES, NOTES as T_NOTES, NOTE_PARTS as T_PARTS, LIMITS as T_LIMITS} from '../worker/tasting-config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jiggerbar.com';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const wr = (f, s) => { const p = path.join(ROOT, f); fs.mkdirSync(path.dirname(p), {recursive:true}); fs.writeFileSync(p, s); };

/* ---------- 사진 목록 ---------- */
const PHOTOS = {};
for (const d of ['cocktails', 'spirits', 'food']) {
  const dir = path.join(ROOT, 'images', d);
  PHOTOS[d] = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0, -5)).sort() : [];
}
wr('photos.js', `/* scripts/build.mjs가 자동으로 만들어요. 직접 고치지 마세요. */\nwindow.PHOTOS = ${JSON.stringify(PHOTOS)};\n`);


/* ---------- 데이터 읽기 ---------- */
const html = rd('index.html');
function cut(a, b){
  const i = html.indexOf(a), j = html.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error(`index.html에서 "${a}" 구간을 찾지 못했어요`);
  return html.slice(i, j);
}
const code = cut('/* ---------- 유리잔 SVG ---------- */', '/* ---------- 사진')
  + (html.match(/function plateSVG[\s\S]*?\n}\n/) || [''])[0];
// 예약 공개: data.js의 BUILT를 오늘 날짜(한국 시간)로 맞춰요. from이 오늘 이전인 칵테일 · 안주만 사이트에 나와요.
{
  const today = process.env.JIGGER_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // JIGGER_TODAY: 미리보기 시험용
  const src = rd('data.js'), next = src.replace(/const BUILT = '\d{4}-\d{2}-\d{2}';/, `const BUILT = '${today}';`);
  if (next === src && !src.includes(`const BUILT = '${today}';`)) throw new Error('data.js에서 BUILT 줄을 찾지 못했어요');
  if (next !== src) wr('data.js', next);
}
const dctx = {window:{}};
vm.runInNewContext(rd('data.js'), dctx);
const D = vm.runInNewContext(`(function(){ const {GLASS, C} = DATA; ${code}
  return {...DATA, glassSVG, plateSVG}; })()`, {DATA: dctx.window.JIGGER_DATA});
const qctx = {window:{}};
vm.runInNewContext(rd('quiz-questions.js'), qctx);
const QUIZ = qctx.window.QUIZ, QCATS = qctx.window.QUIZ_CATS;
const actx = {window:{}};
vm.runInNewContext(rd('affiliate.js'), actx);
const AFF = actx.window.AFFILIATE;

const ALIAS = D.ALIAS;

/* ---------- 게시일 · 최신순 ----------
   페이지마다 처음 게시된 날짜를 scripts/published.json에 적어 둬요 (RSS와 최신순 정렬에 써요).
   사이트를 열 때 한꺼번에 올린 레시피(LAUNCH 이전)는 날짜가 같은 것으로 보고 원래 순서를 유지해요.
   그 뒤에 추가한 레시피는 added에 날짜가 들어가서 목록 맨 앞에 와요. 안주는 번호가 큰 것이 최신이에요. */
const TODAY = process.env.JIGGER_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const PUB_FILE = 'scripts/published.json';
const published = fs.existsSync(path.join(ROOT, PUB_FILE)) ? JSON.parse(rd(PUB_FILE)) : {};
const firstAdded = f => { try { return execFileSync('git', ['log', '--diff-filter=A', '--format=%aI', '--', f], {cwd: ROOT, encoding:'utf8'}).trim().split('\n').pop(); } catch (e) { return ''; } };
let pubChanged = false;
const LAUNCH = '2026-09-28', NEW_DAYS = 30;
const addedOf = url => {
  if (!published[url]) { published[url] = firstAdded(url.slice(1) + 'index.html') || new Date().toISOString(); pubChanged = true; }
  const d = published[url].slice(0, 10);
  return d < LAUNCH ? '' : d;
};
const ADDED = {cocktails:{}, food:{}};
for (const r of D.RECIPES) { r.added = addedOf(`/cocktails/${r.id}/`); if (r.added) ADDED.cocktails[r.id] = r.added; }
for (const f of D.FOOD) { f.added = addedOf(`/food/${f.id}/`); if (f.added) ADDED.food[f.id] = f.added; }
const byNew = list => list.map((x, i)=>[x, i]).sort((a, b)=>b[0].added.localeCompare(a[0].added) || a[1] - b[1]).map(a=>a[0]);
const isNew = x => !!x.added && (new Date(TODAY) - new Date(x.added)) / 864e5 <= NEW_DAYS;
const RECIPES_NEW = byNew(D.RECIPES), FOOD_NEW = [...D.FOOD].sort((a, b)=>b.no - a.no);
const dot = d => d.replace(/-/g, '.');
// 처음 올린 날 (레시피 페이지 아래 · 구조화 데이터 datePublished)
const firstPub = url => (published[url] || new Date().toISOString()).slice(0, 10);
// 영문 페이지(/en/)도 처음 올린 날을 기록해 둬요 (빌드할 때마다 날짜가 바뀌지 않게)
for (const u of EN_URLS) if (!published[u]) { published[u] = new Date().toISOString(); pubChanged = true; }
// 페이지 아래 '처음 올린 날 · 업데이트' 줄. 업데이트 날짜는 빌드 마지막에 내용이 바뀐 날로 채워요 (@@MOD@@)
const updLine = url => `<p class="upd">처음 올린 날 ${dot(firstPub(url))} · 업데이트 <time datetime="@@MODISO@@">@@MOD@@</time></p>`;
// 홈 화면도 같은 순서를 쓰도록 photos.js에 게시일을 함께 실어 보내요
wr('photos.js', `/* scripts/build.mjs가 자동으로 만들어요. 직접 고치지 마세요. */\nwindow.PHOTOS = ${JSON.stringify(PHOTOS)};\nwindow.ADDED = ${JSON.stringify(ADDED)};\n`);
const BASE_SPIRIT = {'진':['gin'], '럼':['rum'], '위스키':['whisky'], '보드카':['vodka'], '테킬라':['tequila'], '브랜디':['brandy'], '와인·리큐르':['wine','liqueur'], '우리술':['soju']};
const MARK = ['①','②','③','④'];
const CONTACT = {email:'jiggerbar.info@gmail.com'};
const SPIRIT = Object.fromEntries(D.SPIRITS.map(x=>[x.id, x]));
// 안주 요리 분류의 주소용 이름 (/food/#korean) · Recipe 구조화 데이터의 recipeCuisine
const KIND_SLUG = {'한식':'korean', '양식':'western', '일식':'japanese', '멕시칸 · 남미':'latin', '간단 안주':'simple', '디저트 · 과일':'dessert'};
const KIND_CUISINE = {'한식':'한식', '양식':'양식', '일식':'일식', '멕시칸 · 남미':'멕시칸'};
for (const f of D.FOOD) if (!KIND_SLUG[f.kind]) throw new Error(`안주 ${f.id}: 없는 요리 분류 "${f.kind}"`);
if (new Set(D.FOOD.map(f=>f.no)).size !== D.FOOD.length || D.FOOD.some(f=>!Number.isInteger(f.no) || f.no < 1)) throw new Error('안주 번호(no)가 겹치거나 비어 있어요');

/* ---------- 공통 ---------- */
const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g,'\\u003c')}</script>`;
const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
// 구글 애널리틱스 태그: 구글이 안내한 코드 그대로 (설치 확인 도구가 이 모양을 찾아요). index.html에도 같은 태그가 있어서 바꿀 때는 둘 다 바꿔요.
// 로컬(wrangler dev)에서는 Worker가 gtag.js를 빼서 테스트 방문이 집계되지 않아요
const GA_TAG = `<script>
  /* 운영자 기기 제외: 이 브라우저에서 jiggerbar.com/?notrack 을 한 번 열면 앞으로 구글 애널리틱스에 집계되지 않아요 (?track 으로 되돌려요) */
  (function(){
    var k = 'jigger.notrack', q = location.search, msg = '';
    try {
      if (/[?&]notrack(=|&|$)/.test(q)) { localStorage.setItem(k, '1'); msg = '이 브라우저는 이제 방문 통계에서 빠져요. 되돌리려면 jiggerbar.com/?track'; }
      else if (/[?&]track(=|&|$)/.test(q)) { localStorage.removeItem(k); msg = '이 브라우저도 다시 방문 통계에 포함돼요.'; }
      if (localStorage.getItem(k)) window['ga-disable-G-3HJ7R1DJXB'] = true;
    } catch (e) {}
    if (!msg) return;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    document.addEventListener('DOMContentLoaded', function(){
      var d = document.createElement('div');
      d.setAttribute('role', 'status');
      d.textContent = msg;
      d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:24px;margin:0 auto;z-index:9999;max-width:460px;padding:12px 18px;background:#221D16;color:#F1E6D4;font:500 14px/1.5 sans-serif;border:1px solid #DFA35D';
      document.body.appendChild(d);
      setTimeout(function(){ d.remove(); }, 6000);
    });
  })();
</script>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-3HJ7R1DJXB"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-3HJ7R1DJXB');
</script>
<meta name="google-adsense-account" content="ca-pub-1704342756411700">`;
const NAV = [['/cocktails/', '칵테일 레시피', 'cocktail'], ['/spirits/', '주류 상식', 'spirit'], ['/food/', '안주 레시피', 'food'], ['/party/', '홈파티 아이디어', 'party'], ['/magazine/', '매거진', 'magazine'], ['/quiz/', '조주기능사 필기', 'quiz'], ['/tasting/', '테이스팅 노트', 'tasting']];

function crumbs(items){
  const list = {'@context':'https://schema.org', '@type':'BreadcrumbList',
    itemListElement: items.map(([name, url], i)=>({'@type':'ListItem', position:i+1, name, item:SITE+url}))};
  const nav = `<nav class="crumbs" aria-label="현재 위치">${items.map(([name, url], i)=>
    i < items.length-1 ? `<a href="${url}">${esc(name)}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(name)}</span>`).join('')}</nav>`;
  return {list, nav};
}
// 애드센스 자동 광고 (2026-11-29 승인). 광고가 어울리지 않는 페이지(문의 · 개인정보 · 소개 · 내 기록 · 404)에는 넣지 않아요.
const AD_TAG = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1704342756411700" crossorigin="anonymous"></script>`;
const NO_ADS = new Set(['/contact/', '/privacy/', '/about/', '/tasting/my/']);
function page({url, title, desc, image, section, body, jsonld}){
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${GA_TAG}
${url && !NO_ADS.has(url) ? AD_TAG + '\n' : ''}<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${url ? `<link rel="canonical" href="${SITE}${url}">` : '<meta name="robots" content="noindex">'}
${url && EN_PAIRS[url] ? `<link rel="alternate" hreflang="ko" href="${SITE}${url}">
<link rel="alternate" hreflang="en" href="${SITE}${EN_PAIRS[url]}">
<link rel="alternate" hreflang="x-default" href="${SITE}${url}">
` : ''}<meta property="og:type" content="article">
<meta property="og:site_name" content="지거바">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${url ? `<meta property="og:url" content="${SITE}${url}">\n` : ''}<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#E9E2D3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17110C" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/instrument-serif-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/dm-mono-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/dm-mono-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="${FONT}" media="print" id="fontKo">
<script>(function(l){ function on(){ l.media='all'; } if(l.sheet) on(); else l.addEventListener('load', on); })(document.getElementById('fontKo'));</script>
<noscript><link rel="stylesheet" href="${FONT}"></noscript>
<link rel="stylesheet" href="/page.css">
<link rel="alternate" type="application/rss+xml" title="지거바" href="${SITE}/rss.xml">
${jsonld.map(ld).join('\n')}
</head>
<body>
<div class="wrap">
  <header class="top">
    <a class="brand" href="/"><span class="vh">지거바 </span>Jigger</a>
    <nav class="tabs" aria-label="주요 메뉴">${NAV.map(([h, t, k])=>`<a href="${h}"${k===section?' aria-current="true"':''}>${t}</a>`).join('')}</nav>
  </header>
  <main>
${body}
  </main>
  <footer class="foot">
    <span>지거바 · 평범한 오늘을 작은 파티로 · <a href="https://www.instagram.com/jiggerbarlog/" target="_blank" rel="noopener">Instagram @jiggerbarlog</a></span>
    <span><a href="/about/">소개</a> · <a href="/contact/">문의하기</a> · <a href="/privacy/">개인정보처리방침</a> · <a href="${url && EN_PAIRS[url] || '/en/'}" lang="en" hreflang="en">English</a> · 음주는 성인만, 적당히 즐겨요.</span>
  </footer>
</div>
</body>
</html>
`;
}
// 목록 카드는 작은 이미지(images/<dir>/sm/, scripts/optimize-images.py가 만들어요)를 써요. 아직 없으면 원본
function thumb(dir, item, alt){
  if (PHOTOS[dir].includes(item.id)) {
    const sm = fs.existsSync(path.join(ROOT, 'images', dir, 'sm', item.id + '.webp'));
    return `<img src="/images/${dir}/${sm ? 'sm/' : ''}${item.id}.webp" alt="${esc(alt)}" width="${sm ? 640 : 1000}" height="${sm ? 640 : 1000}" loading="lazy" decoding="async">`;
  }
  return dir==='food' ? D.plateSVG(item, 'c'+item.id) : D.glassSVG(item, 'c'+item.id);
}
// 카드 이름: 앱 목록과 같이 영문(위) · 한글(아래)
function cardText(en, ko){
  return `<span class="cbody"><span class="cname">${esc(en)}</span><span class="cko">${esc(ko)}</span></span>`;
}
function card(dir, item, alt){
  return `<a class="card" href="/${dir}/${item.id}/"><span class="cthumb" style="--liq:${item.liquid||item.color}">${thumb(dir, item, alt)}${item.noLabel ? `<span class="cno">${item.noLabel}</span>` : ''}${item.added && isNew(item) ? '<span class="cnew">NEW</span>' : ''}</span>
      ${cardText(item.en, item.ko)}</a>`;
}
// 설명 문구(meta description)는 네이버 권장대로 80자 안으로: 넘치면 목록을 앞의 몇 가지로 줄이고, 그래도 길면 목록을 빼요
const DESC_MAX = 80;
// 제목(title · og:title)도 네이버 권장대로 40자 안으로: 후보를 긴 것부터 주면 40자 안에 드는 첫 번째를 써요
const TITLE_MAX = 40;
// 검색 데이터(네이버 검색어 · 클릭률)를 보고 직접 정한 제목 · 설명. 자동 제목 대신 이걸 써요.
const SEO = {
  '/spirits/vodka/': {title:'보드카 도수 40도 · 종류별 차이와 제조법 | 지거바',
    desc:'보드카 도수는 40도 내외(37.5~40%). 플레인 · 플레이버드 종류별 도수 비교와 제조법, 보드카 칵테일.'},
  '/cocktails/pina-colada/': {title:'피냐 콜라다 도수 10% · 레시피와 만드는 법 | 지거바',
    desc:'피냐 콜라다 도수는 약 10%. 화이트 럼 · 코코넛 크림 · 파인애플 주스 1:1:1 비율로 블렌더에 갈아 만드는 법.'},
  '/cocktails/cosmopolitan/': {title:'코스모폴리탄 칵테일 레시피 · 도수 18% | 지거바',
    desc:'코스모폴리탄 칵테일 도수는 약 18%. 보드카 · 쿠앵트로 · 크랜베리 주스 · 라임주스 비율과 셰이크로 만드는 법.'},
  // 2026-12-07: 네이버 노출은 많은데 클릭률 0~0.3%인 페이지. 도수를 제목 앞으로
  '/cocktails/long-island-iced-tea/': {title:'롱아일랜드 아이스티 도수 17% · 레시피와 비율 | 지거바',
    desc:'롱아일랜드 아이스티 도수는 약 17%. 진 · 보드카 · 럼 · 테킬라 · 트리플 섹 각 15ml에 콜라를 더하는 비율과 만드는 법.'},
  '/cocktails/black-russian/': {title:'블랙 러시안 도수 30% · 레시피와 비율 | 지거바',
    desc:'블랙 러시안 도수는 약 30%. 보드카 30ml와 커피 리큐르 15ml, 2:1 비율로 얼음 잔에 부어 만드는 법.'},
  '/cocktails/bloody-mary/': {title:'블러디 메리 도수 10% · 레시피와 만드는 법 | 지거바',
    desc:'블러디 메리 도수는 약 10%. 보드카와 토마토 주스 1:2 비율에 레몬 · 우스터 소스 · 타바스코로 맛을 내는 법.'},
  '/cocktails/espresso-martini/': {title:'에스프레소 마티니 도수 17% · 레시피와 거품 내는 법 | 지거바',
    desc:'에스프레소 마티니 도수는 약 17%. 보드카 · 커피 리큐르 · 에스프레소 비율과 고운 거품을 내는 셰이크 요령.'},
  '/cocktails/margarita/': {title:'마가리타 도수 25% · 레시피와 소금 림 만드는 법 | 지거바',
    desc:'마가리타 도수는 약 25%. 테킬라 · 쿠앵트로 · 라임주스 비율과 잔 가장자리에 소금 림을 묻히는 법, 조주기능사 표준.'},
  // 2026-12-14: 구글 9~11위인데 클릭 0인 '도수' 검색어. 보드카처럼 숫자를 제목에
  '/spirits/rum/': {title:'럼 도수 40% · 화이트 · 다크 · 스파이스드 종류별 차이 | 지거바',
    desc:'럼(럼주) 도수는 40% 내외. 화이트, 골드, 다크, 스파이스드 종류별 도수 비교와 원료 · 제조법, 럼 칵테일.'},
  '/spirits/gin/': {title:'진 도수 37.5~47% · 런던 드라이 등 종류별 차이 | 지거바',
    desc:'진 도수는 37.5–47%. 런던 드라이, 올드 톰, 플리머스 종류별 도수 비교와 원료 · 제조법, 진으로 만드는 칵테일.'},
  '/spirits/brandy/': {title:'브랜디 도수 40~45% · 코냑 · 아르마냑 종류별 차이 | 지거바',
    desc:'브랜디 도수는 40–45%. 코냑, 아르마냑, 칼바도스 종류별 도수 비교와 원료 · 제조법, 브랜디로 만드는 칵테일.'},
  '/cocktails/gin-tonic/': {title:'진토닉 도수 12% · 비율 1:2와 레시피 | 지거바',
    desc:'진토닉 도수는 약 12%. 진 50ml와 토닉워터 100ml, 1:2 비율로 얼음 잔에 부어 만드는 진 토닉 레시피.'},
  // 2026-12-29: 네이버 '마티니 도수' 206회 · '연어 카나페/연어카나페' 367회 노출에 클릭 0. 검색어를 제목 맨 앞으로
  '/cocktails/martini/': {title:'마티니 도수 28% · 레시피와 조주기능사 실기 표준 | 지거바',
    desc:'마티니 도수는 약 28%. 진 60ml와 드라이 베르무트 10ml를 스터로 섞는 드라이 마티니 레시피, 조주기능사 표준.'},
  '/food/salmon/': {title:'연어 카나페 만드는 법 · 훈제연어 와인 안주 | 지거바',
    desc:'연어 카나페 만드는 법. 훈제연어 100g과 바게트, 크림치즈로 15분이면 완성. 와인 · 보드카 · 진과 어울리는 안주.'},
};
function fitTitle(...cands){ return cands.find(t=>t.length <= TITLE_MAX) || cands[cands.length - 1]; }
function fitDesc(make, list){
  for (let n = list.length; n >= 1; n--) {
    const shown = n < list.length ? `${list.slice(0, n).join(', ')} 외 ${list.length - n}가지` : list.join(', ');
    const d = make(shown);
    if (d.length <= DESC_MAX) return d;
  }
  return make('');
}
function ingText(i){
  const [name, q, u] = i;
  if (typeof q === 'string') return `${name} ${q}`;
  if (u === 'ml') return `${name} ${q} ml`;
  return `${name} ${q}${u==='dash' || u==='tsp' ? ' '+u : u}`;
}
function ozText(ml){
  const FR = {0:'', 0.25:'¼', 0.5:'½', 0.75:'¾'};
  const x = Math.round(ml/30*4)/4; if (!x) return '';
  const w = Math.floor(x); return '≈ ' + (w || '') + FR[Math.round((x-w)*100)/100] + ' oz';
}

/* 필요한 도구 (쿠팡 파트너스 링크, affiliate.js) */
function toolsSection(r){
  const tools = AFF.toolsFor(r); if (!tools.length) return '';
  return `<section class="sec">
          <div class="sec-h"><h2>필요한 도구</h2></div>
          <p class="disc">${esc(AFF.disclosure)}</p>
          <ul class="tools">${tools.map(t=>`<li><a href="${esc(t.url)}" target="_blank" rel="sponsored nofollow noopener"><span class="tn">${esc(t.name)}</span><span class="td">${esc(t.desc)}</span><span class="tg">쿠팡에서 보기 ↗</span></a></li>`).join('')}</ul>
        </section>`;
}

/* ---------- 칵테일 페이지 ---------- */
function cocktailPage(r){
  const url = `/cocktails/${r.id}/`;
  const zero = r.base === '논알콜';
  const e = r.exam;
  // 시험 한글 표기가 사이트 표기와 다르면(띄어쓰기 차이 제외) 다른 표기에 함께 넣어요
  // 다른 표기: ALIAS + 시험 표기(대표 표기와 띄어쓰기만 다르면 제외). 띄어쓰기만 다른 별칭끼리는 한 번만
  const ns = t => t.replace(/\s/g,'');
  const alias = [...(ALIAS[r.id] || []), ...(e && ns(e.ko) !== ns(r.ko) ? [e.ko] : [])]
    .filter((a, i, all) => a !== r.ko && all.findIndex(b => ns(b) === ns(a)) === i);
  const diff = D.DIFF[r.diff-1];
  const abv = r.abv ? `약 ${r.abv}%` : '논알콜 (0%)';
  const photo = PHOTOS.cocktails.includes(r.id);
  const image = photo ? `${SITE}/images/cocktails/${r.id}.webp` : `${SITE}/og.jpg`;
  // 칵테일 검색은 "진토닉 도수"처럼 도수를 함께 찾는 경우가 많아 제목에 도수를 넣어요
  let title = e ? fitTitle(`${r.ko} 레시피 · 도수와 조주기능사 실기 표준 | 지거바`, `${r.ko} 레시피 · 도수, 조주기능사 실기 | 지거바`, `${r.ko} 레시피 · 조주기능사 실기 | 지거바`, `${r.ko} 레시피 | 지거바`)
    : zero ? fitTitle(`${r.ko} 레시피 · 무알콜 칵테일 만드는 법 | 지거바`, `${r.ko} · 무알콜 칵테일 레시피 | 지거바`, `${r.ko} 레시피 | 지거바`)
    : fitTitle(`${r.ko} 레시피 · 만드는 법, 비율과 도수 | 지거바`, `${r.ko} 레시피 · 비율과 도수 | 지거바`, `${r.ko} 레시피 | 지거바`);
  if (SEO[url]) title = SEO[url].title;
  let desc = fitDesc(ings=>`${r.ko}(${r.en}) 만드는 법.${ings ? ` ${ings}.` : ''} ${r.method}, 도수 ${abv}.${e ? ' 조주기능사 실기 표준 수록.' : ''}`, r.ing.map(ingText));
  if (SEO[url]) desc = SEO[url].desc;
  const c = crumbs([['지거바','/'], ['칵테일 레시피','/cocktails/'], [r.ko, url]]);

  const same = D.RECIPES.filter(x=>x.base===r.base && x.id!==r.id);
  const more = [...same, ...D.RECIPES.filter(x=>x.base!==r.base && x.id!==r.id)].slice(0, 4);
  const spirits = BASE_SPIRIT[r.base] || [];
  const foods = D.FOOD.filter(f=>f.pairsWith.some(id=>spirits.includes(id))).slice(0, 4);

  const body = `    ${c.nav}
    <article class="item">
      <div class="media" style="--liq:${r.liquid}">${photo
        ? `<img src="/images/cocktails/${r.id}.webp" alt="${esc(r.ko)} 칵테일" width="1000" height="1000" fetchpriority="high">`
        : D.glassSVG(r, 'hero')}</div>
      <div class="body">
        <span class="eyebrow">${D.BASE_EN[r.base]} · ${zero ? '무알콜 칵테일' : r.base+' 베이스'}</span>
        <h1 class="title"><span class="en">${esc(r.en)}</span> <span class="ko">${esc(r.ko)}</span></h1>
        ${alias.length ? `<p class="aka">다른 표기: ${alias.map(esc).join(', ')}</p>` : ''}
        <div class="tags">${e ? '<span class="tag xtag">조주기능사 실기</span>' : ''}${r.flav.map(f=>`<span class="tag">${f}</span>`).join('')}</div>
        <p class="lead">${esc(r.note)}</p>
        <dl class="spec">
          <div><dt>도수</dt><dd>${abv}</dd></div>
          <div><dt>기법</dt><dd>${r.method}</dd></div>
          <div><dt>글라스</dt><dd>${r.glassName}</dd></div>
          <div><dt>난이도</dt><dd>${diff}</dd></div>
          <div><dt>베이스</dt><dd>${spirits.length ? spirits.map(id=>`<a href="/spirits/${id}/">${esc(SPIRIT[id].ko)}</a>`).join(' · ') : '논알콜'}</dd></div>
          <div><dt>가니시</dt><dd>${esc(r.garnish)}</dd></div>
        </dl>
        <section class="sec">
          <div class="sec-h"><h2>재료</h2><span class="prog">1잔 기준</span></div>
          <ul class="ings">${r.ing.map(i=>`
            <li><span class="sw ${i[3]?'':'none'}"${i[3]?` style="--c:${i[3]}"`:''}></span><span>${esc(i[0])}</span><span class="amt">${
              typeof i[1]==='string' ? esc(i[1]) : i[2]==='ml' ? `${i[1]} ml<i>${ozText(i[1])}</i>` : `${i[1]}${i[2]==='dash'||i[2]==='tsp'?' '+i[2]:i[2]}`}</span></li>`).join('')}
          </ul>
        </section>
        <section class="sec">
          <div class="sec-h"><h2>만드는 법</h2><span class="prog">${r.method}</span></div>
          <ol class="steps">${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        </section>
        ${toolsSection(r)}
        ${e ? `<section class="sec">
          <div class="sec-h"><h2>조주기능사 실기 표준</h2><span class="prog">No.${e.no}</span></div>
          <dl class="spec">
            <div><dt>시험 표기</dt><dd>${esc(e.en)}<br>${esc(e.ko)}</dd></div>
            <div><dt>조주법</dt><dd>${esc(e.method)}</dd></div>
            <div><dt>글라스</dt><dd>${esc(e.glass)}</dd></div>
            <div><dt>가니시</dt><dd>${esc(e.garnish)}</dd></div>
          </dl>
          <ul class="exing">${e.ing.map(([n, a])=>`<li><span>${esc(n)}</span><span class="amt">${esc(D.examAmount(a))}</span></li>`).join('')}</ul>
          <p class="src">출처: ${esc(D.EXAM_SOURCE)}. 실기시험은 재료·조주법·글라스·가니시를 이 기준으로 채점해요.</p>
        </section>` : ''}
        <a class="cta" href="/#${r.id}">지거바에서 잔 수에 맞춰 계량하기 →</a>
        ${updLine(url)}
      </div>
    </article>${magsSection(magsLinking(url, r.ko), '이 칵테일이 나오는 매거진')}
    <section class="more">
      <div class="sec-h"><h2>${same.length ? (zero ? '다른 무알콜 칵테일' : `${r.base} 베이스 칵테일 더 보기`) : '다른 칵테일 레시피'}</h2></div>
      <div class="cards">${more.map(x=>card('cocktails', x, `${x.ko} 칵테일`)).join('')}</div>
    </section>
    ${foods.length ? `<section class="more">
      <div class="sec-h"><h2>어울리는 안주</h2></div>
      <div class="cards">${foods.map(f=>card('food', f, f.ko)).join('')}</div>
    </section>` : ''}
    <section class="more">
      <div class="sec-h"><h2>칵테일 레시피 전체</h2><span class="prog">${D.RECIPES.length}가지</span></div>
      <ul class="alllinks">${D.RECIPES.map(x=>`<li><a href="/cocktails/${x.id}/"${x.id===r.id?' aria-current="page"':''}>${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>`;

  const recipe = {'@context':'https://schema.org', '@type':'Recipe', datePublished:firstPub(url), dateModified:'@@MODISO@@',
    name:`${r.ko} (${r.en})`, image:[image], description:r.note,
    author:{'@type':'Organization', name:'지거바', url:SITE+'/'},
    recipeCategory:zero ? '무알콜 칵테일' : '칵테일', recipeYield:'1잔',
    keywords:[`${r.ko} 레시피`, `${r.ko} 만드는 법`, r.en, zero ? '무알콜 칵테일' : `${r.base} 칵테일`, ...(e ? ['조주기능사 실기', `${r.ko} 조주기능사`] : []), ...alias].join(', '),
    recipeIngredient:r.ing.map(ingText),
    recipeInstructions:r.steps.map(text=>({'@type':'HowToStep', text}))};
  return {url, html:page({url, title, desc, image, section:'cocktail', body, jsonld:[recipe, c.list]})};
}

/* ---------- 조주기능사 필기 페이지 ---------- */
function perm(id){ // 문제마다 고정된 보기 순서 (정답이 항상 ①이 되지 않게)
  let h = 0; for (const ch of id) h = (h*31 + ch.charCodeAt(0)) >>> 0;
  const a = [0,1,2,3];
  for (let i = 3; i > 0; i--){ h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i+1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function quizPage(){
  const url = '/quiz/';
  const title = fitTitle(`조주기능사 필기 모의고사 · 무료 예상문제 ${QUIZ.length}개와 해설 | 지거바`, `조주기능사 필기 모의고사 · 예상문제 ${QUIZ.length}개와 해설 | 지거바`);
  const desc = `조주기능사 필기 무료 모의고사. 예상문제 ${QUIZ.length}개와 해설, 60문항 60분 실전 모드와 오답노트.`;
  const c = crumbs([['지거바','/'], ['조주기능사 필기', url]]);
  let n = 0;
  const groups = QCATS.map((cat, ci)=>{
    const qs = QUIZ.filter(q=>q.cat===cat);
    // 분야별로 접어 둬요: 문제와 해설은 모두 HTML에 들어 있어 검색엔진이 읽고, 화면은 짧아져요
    return `    <details class="sec qcat" id="cat-${ci+1}">
      <summary class="sec-h"><h2>${cat} 예상문제</h2><span class="prog">${qs.length}문제</span></summary>
      <ol class="qlist">${qs.map(q=>{
        const order = perm(q.id); n++;
        return `
        <li class="qi"><p class="qq"><span class="qn">Q${n}</span>${esc(q.q)}</p>
          <ol class="opts">${order.map(o=>`<li${o===0?' class="ok"':''}>${esc(q.o[o])}</li>`).join('')}</ol>
          <details><summary>정답과 해설 보기</summary><p class="ans">정답 ${MARK[order.indexOf(0)]} ${esc(q.o[0])}</p><p class="ex">${esc(q.e)}</p></details></li>`;
      }).join('')}
      </ol>
    </details>`;
  }).join('\n');
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Written Exam · Free Mock Test</span>
      <h1>조주기능사 필기 모의고사</h1>
      <p class="lead">조주기능사 필기시험 출제 범위를 바탕으로 직접 만든 예상문제 ${QUIZ.length}개예요. 문제마다 해설이 있고, 실전처럼 60문항을 60분 동안 푸는 모의고사와 틀린 문제만 다시 푸는 오답노트를 무료로 쓸 수 있어요.</p>
      <p class="note">실제 기출문제가 아닌 예상문제예요. 공부 방향을 잡는 용도로 활용해 주세요.</p>
      <div class="ctas"><a class="cta" href="/#quiz">모의고사 · 연습 모드 시작하기 →</a></div>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>조주기능사 필기시험 안내</h2></div>
      <dl class="spec">
        <div><dt>출제 형식</dt><dd>4지선다 객관식</dd></div>
        <div><dt>문항 수</dt><dd>60문항</dd></div>
        <div><dt>시험 시간</dt><dd>60분</dd></div>
        <div><dt>합격 기준</dt><dd>100점 만점에 60점 이상</dd></div>
      </dl>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>분야별 예상문제</h2><span class="prog">${QUIZ.length}문제</span></div>
      <ul class="alllinks">${QCATS.map((cat, ci)=>`<li><a href="#cat-${ci+1}">${cat} <span class="n">${QUIZ.filter(q=>q.cat===cat).length}</span></a></li>`).join('')}</ul>
      <p class="note">분야 이름을 누르면 문제가 펼쳐져요. 보기 아래 ‘정답과 해설 보기’로 답을 확인하세요.</p>
    </section>
${groups}
    <script>
    /* 분야 링크(#cat-N)로 들어오면 그 분야를 펼쳐요 */
    (function(){
      function openHash(){
        var d = location.hash && document.getElementById(location.hash.slice(1));
        if(d && d.tagName === 'DETAILS'){ d.open = true; d.scrollIntoView(); }
      }
      addEventListener('hashchange', openHash); openHash();
    })();
    </script>
    <section class="more">
      <div class="sec-h"><h2>조주기능사 실기 칵테일 40가지</h2><span class="prog">표준 레시피</span></div>
      <ul class="alllinks">${D.RECIPES.filter(x=>x.exam).sort((a, b)=>a.exam.no-b.exam.no).map(x=>`<li><a href="/cocktails/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>
    <section class="more">
      <div class="sec-h"><h2>주류 상식으로 복습하기</h2></div>
      <div class="cards">${D.SPIRITS.map(s=>card('spirits', s, s.ko)).join('')}</div>
    </section>`;
  return {url, html:page({url, title, desc, image:`${SITE}/og.jpg`, section:'quiz', body, jsonld:[c.list]})};
}

/* ---------- 주류 상식 페이지 ---------- */
// 받침에 맞는 조사 '로/으로': 받침이 없거나 ㄹ이면 '로', 그 밖의 받침이면 '으로' (진으로, 럼으로, 소주로, 막걸리로)
function euro(word){
  const c = String(word).trim().slice(-1).charCodeAt(0) - 0xAC00;
  if (c < 0 || c > 11171) return '로';
  const jong = c % 28;
  return jong === 0 || jong === 8 ? '로' : '으로';
}
function spiritNames(sp){ return sp.ko.split(/[()·]/).map(t=>t.trim()).filter(Boolean); }
function relatedQuiz(sp){
  // "가진"의 "진", "처럼"의 "럼"처럼 다른 낱말 속 글자는 빼고, 조사가 붙은 경우만 인정해요
  const res = spiritNames(sp).map(n=>new RegExp(`(^|[^가-힣])${n}(?=$|[^가-힣]|[은는이가의을를와과로에도])`));
  return QUIZ.filter(q=>res.some(re=>re.test(q.q) || re.test(q.o[0]))).slice(0, 4);
}
function miniQuiz(qs){
  return `<ol class="qlist">${qs.map((q, n)=>{ const order = perm(q.id); return `
        <li class="qi"><p class="qq"><span class="qn">Q${n+1}</span>${esc(q.q)}</p>
          <ol class="opts">${order.map(o=>`<li${o===0?' class="ok"':''}>${esc(q.o[o])}</li>`).join('')}</ol>
          <details><summary>정답과 해설 보기</summary><p class="ans">정답 ${MARK[order.indexOf(0)]} ${esc(q.o[0])}</p><p class="ex">${esc(q.e)}</p></details></li>`; }).join('')}
      </ol>`;
}
function spiritPage(sp){
  const url = `/spirits/${sp.id}/`;
  const photo = PHOTOS.spirits.includes(sp.id);
  const image = photo ? `${SITE}/images/spirits/${sp.id}.webp` : `${SITE}/og.jpg`;
  // 사람들이 실제로 찾는 말("럼 도수")로 시작하고, 설명문에는 답과 함께 페이지에 더 있는 내용을 알려줘요
  const nm = spiritNames(sp)[0];
  const title = SEO[url]?.title || fitTitle(`${sp.ko} 도수 · 종류별 차이와 제조법 정리 | 지거바`, `${sp.ko} 도수 · 종류와 제조법 | 지거바`, `${sp.ko} 도수 | 지거바`);
  const c = crumbs([['지거바','/'], ['주류 상식','/spirits/'], [sp.ko, url]]);
  const bases = Object.entries(BASE_SPIRIT).filter(([, ids])=>ids.includes(sp.id)).map(([b])=>b);
  const cocktails = D.RECIPES.filter(r=>bases.includes(r.base)).slice(0, 4);
  const desc = SEO[url]?.desc || fitDesc(t=>`${nm} 도수는 ${sp.abv}.${t ? ` ${t}` : ''} 종류별 도수 비교와 원료 · 제조법${cocktails.length ? `, ${nm}${euro(nm)} 만드는 칵테일` : ''}.`, sp.types.split(' · ').map(t=>t.replace(/\(.*?\)/g, '').trim()));
  const foods = D.FOOD.filter(f=>f.pairsWith.includes(sp.id)).slice(0, 4);
  const qs = relatedQuiz(sp);
  const same = D.SPIRITS.filter(x=>x.cat===sp.cat && x.id!==sp.id);
  // 이 주종 페이지로 링크한 공개 매거진 (서로 링크해서 검색엔진이 페이지 역할을 구분하게): 제목에 주종 이름이 있는 글 먼저, 최신순 3편까지
  const mags = MAG.filter(a=>a.sections.some(([, h])=>h.includes(`href="/spirits/${sp.id}/"`)))
    .sort((a, b)=>(b.h1.includes(sp.ko) - a.h1.includes(sp.ko)) || b.date.localeCompare(a.date)).slice(0, 3);
  const body = `    ${c.nav}
    <article class="item">
      <div class="media" style="--liq:${sp.liquid}">${photo
        ? `<img src="/images/spirits/${sp.id}.webp" alt="${esc(sp.ko)}" width="1000" height="1000" fetchpriority="high">`
        : D.glassSVG(sp, 'hero')}</div>
      <div class="body">
        <span class="eyebrow">${D.CAT_EN[sp.cat]} · ${sp.cat}</span>
        <h1 class="title"><span class="en">${esc(sp.en)}</span> <span class="ko">${esc(sp.ko)}</span></h1>
        <p class="lead">${esc(sp.process)}</p>
        <dl class="spec">
          <div><dt>원료</dt><dd>${esc(sp.material)}</dd></div>
          <div><dt>도수</dt><dd>${esc(sp.abv)}</dd></div>
          <div><dt>종류</dt><dd>${esc(sp.types)}</dd></div>
          <div><dt>분류</dt><dd>${sp.cat}</dd></div>
        </dl>
        <section class="sec">
          <div class="sec-h"><h2>종류별 도수</h2><span class="prog">일반적인 범위</span></div>
          <table class="ptable abvt"><tbody>${sp.sub.map(x=>`<tr><th scope="row">${esc(x.name)}</th><td>${esc(x.abv)}</td></tr>`).join('')}</tbody></table>
          <p class="note">제품마다 다를 수 있어요. 병 라벨의 표기가 정확해요.</p>
        </section>
        <section class="sec">
          <div class="sec-h"><h2>세부 종류</h2><span class="prog">${sp.sub.length}가지</span></div>
          <ul class="subtypes">${sp.sub.map(x=>`<li><b>${esc(x.name)}</b>${esc(x.desc)}</li>`).join('')}</ul>
        </section>
        <section class="sec">
          <div class="sec-h"><h2>조주기능사 시험 포인트</h2></div>
          <p class="lead">${esc(sp.note)}</p>
        </section>
      </div>
    </article>
    ${mags.length ? `<section class="more">
      <div class="sec-h"><h2>${esc(nm)} 더 알아보기</h2><a class="prog" href="/magazine/">매거진 →</a></div>
      <ul class="mlist">${mags.map(magRow).join('')}</ul>
    </section>` : ''}
    ${qs.length ? `<section class="more">
      <div class="sec-h"><h2>${esc(spiritNames(sp)[0])} 관련 필기 예상문제</h2><a class="prog" href="/quiz/">전체 ${QUIZ.length}문제 →</a></div>
      ${miniQuiz(qs)}
    </section>` : ''}
    ${cocktails.length ? `<section class="more">
      <div class="sec-h"><h2>${esc(nm)}${euro(nm)} 만드는 칵테일</h2></div>
      <div class="cards">${cocktails.map(x=>card('cocktails', x, `${x.ko} 칵테일`)).join('')}</div>
    </section>` : ''}
    ${foods.length ? `<section class="more">
      <div class="sec-h"><h2>어울리는 안주</h2></div>
      <div class="cards">${foods.map(f=>card('food', f, f.ko)).join('')}</div>
    </section>` : ''}
    <section class="more">
      <div class="sec-h"><h2>주류 상식 전체</h2><span class="prog">${same.length ? `같은 ${sp.cat} ${same.length}가지 포함` : ''}</span></div>
      <ul class="alllinks">${D.SPIRITS.map(x=>`<li><a href="/spirits/${x.id}/"${x.id===sp.id?' aria-current="page"':''}>${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>`;
  const article = {'@context':'https://schema.org', '@type':'Article', headline:`${nm} 도수와 종류별 도수 · 제조법`,
    description:desc, image:[image], author:{'@type':'Organization', name:'지거바', url:SITE+'/'}, inLanguage:'ko'};
  return {url, html:page({url, title, desc, image, section:'spirit', body, jsonld:[article, c.list]})};
}

/* ---------- 안주 페이지 ---------- */
function foodPage(f){
  const url = `/food/${f.id}/`;
  const photo = PHOTOS.food.includes(f.id);
  const image = photo ? `${SITE}/images/food/${f.id}.webp` : `${SITE}/og.jpg`;
  const pairs = f.pairsWith.map(id=>SPIRIT[id]);
  const pairNames = pairs.map(x=>spiritNames(x)[0]);
  const diff = D.DIFF[f.diff-1];
  const title = SEO[url]?.title || fitTitle(`${f.ko} 만드는 법 · ${pairNames.join('·')} 안주 레시피 | 지거바`, `${f.ko} 만드는 법 · ${pairNames[0]} 안주 레시피 | 지거바`, `${f.ko} 만드는 법 · 안주 레시피 | 지거바`, `${f.ko} 만드는 법 | 지거바`);
  const desc = SEO[url]?.desc || fitDesc(mats=>`${f.ko} 만드는 법.${mats ? ` 재료: ${mats}.` : ''} ${f.serves}, ${f.time}, 난이도 ${diff}. ${pairNames.join('·')} 안주.`, f.material);
  const c = crumbs([['지거바','/'], ['안주 레시피','/food/'], [f.ko, url]]);
  const bases = Object.entries(BASE_SPIRIT).filter(([, ids])=>ids.some(id=>f.pairsWith.includes(id))).map(([b])=>b);
  const cocktails = D.RECIPES.filter(r=>bases.includes(r.base)).slice(0, 4);
  const others = D.FOOD.filter(x=>x.id!==f.id && x.pairsWith.some(id=>f.pairsWith.includes(id))).slice(0, 4);
  const body = `    ${c.nav}
    <article class="item">
      <div class="media" style="--liq:${f.color}">${photo
        ? `<img src="/images/food/${f.id}.webp" alt="${esc(f.ko)}" width="1000" height="1000" fetchpriority="high">`
        : D.plateSVG(f, 'hero')}</div>
      <div class="body">
        <span class="eyebrow">Jigger Bites ${f.noLabel} · 안주 레시피</span>
        <h1 class="title"><span class="en">${esc(f.en)}</span> <span class="ko">${esc(f.ko)}</span></h1>
        <div class="tags"><a class="tag" href="/food/#${KIND_SLUG[f.kind]}">${esc(f.kind)}</a>${pairs.map(x=>`<a class="tag" href="/spirits/${x.id}/">${esc(x.ko)}</a>`).join('')}</div>
        <p class="lead">${esc(f.note)}</p>
        <dl class="spec s3">
          <div><dt>분량</dt><dd>${esc(f.serves)}</dd></div>
          <div><dt>조리 시간</dt><dd>${esc(f.time)}</dd></div>
          <div><dt>난이도</dt><dd>${diff}</dd></div>
          <div class="wide"><dt>어울리는 술</dt><dd>${pairs.map(x=>`<a href="/spirits/${x.id}/">${esc(x.ko)}</a>`).join(' · ')}</dd></div>
          <div class="wide"><dt>레시피 번호</dt><dd>${f.noLabel} <span class="bshort">jiggerbar.com/b/${f.no}</span></dd></div>
        </dl>
        <section class="sec">
          <div class="sec-h"><h2>재료</h2></div>
          <ul class="ings">${f.material.map(m=>`<li><span class="sw none"></span><span>${esc(m)}</span><span></span></li>`).join('')}</ul>
        </section>
        <section class="sec">
          <div class="sec-h"><h2>만드는 법</h2></div>
          <ol class="steps">${f.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
        </section>
        <a class="cta" href="/#${f.id}">지거바에서 재료 체크하며 만들기 →</a>
        ${updLine(url)}
      </div>
    </article>${magsSection(magsLinking(url, f.ko), '이 안주가 나오는 매거진')}
    ${cocktails.length ? `<section class="more">
      <div class="sec-h"><h2>함께 마시기 좋은 칵테일</h2></div>
      <div class="cards">${cocktails.map(x=>card('cocktails', x, `${x.ko} 칵테일`)).join('')}</div>
    </section>` : ''}
    ${others.length ? `<section class="more">
      <div class="sec-h"><h2>비슷한 술에 어울리는 안주</h2></div>
      <div class="cards">${others.map(x=>card('food', x, x.ko)).join('')}</div>
    </section>` : ''}
    <section class="more">
      <div class="sec-h"><h2>안주 레시피 전체</h2><span class="prog">${D.FOOD.length}가지</span></div>
      <ul class="alllinks">${D.FOOD.map(x=>`<li><a href="/food/${x.id}/"${x.id===f.id?' aria-current="page"':''}>${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>`;
  const mins = /^(\d+)분$/.exec(f.time);
  const recipe = {'@context':'https://schema.org', '@type':'Recipe', datePublished:firstPub(url), dateModified:'@@MODISO@@', name:`${f.ko} (${f.en})`, image:[image], description:f.note,
    author:{'@type':'Organization', name:'지거바', url:SITE+'/'}, recipeCategory:'안주', identifier:`Jigger Bites ${f.noLabel}`,
    ...(KIND_CUISINE[f.kind] ? {recipeCuisine:KIND_CUISINE[f.kind]} : {}),
    keywords:[`${f.ko} 만드는 법`, ...pairNames.map(n=>`${n} 안주`)].join(', '),
    recipeYield:f.serves, ...(mins ? {totalTime:`PT${mins[1]}M`} : {}),
    recipeIngredient:f.material, recipeInstructions:f.steps.map(text=>({'@type':'HowToStep', text}))};
  return {url, html:page({url, title, desc, image, section:'food', body, jsonld:[recipe, c.list]})};
}

/* ---------- 목록 페이지 (/cocktails/, /spirits/, /food/) ---------- */
function listPage({url, section, eyebrow, h1, lead, title, desc, groups, dir, crumbName, top='', extra='', cardAttr=null, gridId=''}){
  const c = crumbs([['지거바','/'], [crumbName, url]]);
  const all = groups.flatMap(g=>g.items);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">${eyebrow}</span>
      <h1>${h1}</h1>
      <p class="lead">${lead}</p>
    </section>
${top}
    ${groups.length > 1 ? `<section class="sec">
      <div class="sec-h"><h2>바로 가기</h2><span class="prog">${all.length}가지</span></div>
      <ul class="alllinks">${groups.map((g, i)=>`<li><a href="#g-${i+1}">${esc(g.name)} <span class="n">${g.items.length}</span></a></li>`).join('')}</ul>
    </section>` : ''}
${groups.map((g, i)=>`    <section class="more" id="g-${i+1}">
      <div class="sec-h"><h2>${esc(g.name)}</h2><span class="prog">${g.items.length}가지</span></div>
      <div class="cards"${gridId ? ` id="${gridId}"` : ''}>${g.items.map(x=>cardAttr ? card(dir, x, x.ko).replace('<a class="card"', `<a class="card" ${cardAttr(x)}`) : card(dir, x, x.ko)).join('')}</div>
    </section>`).join('\n')}
${extra}`;
  const list = {'@context':'https://schema.org', '@type':'ItemList', name:h1,
    itemListElement: all.map((x, i)=>({'@type':'ListItem', position:i+1, url:`${SITE}/${dir}/${x.id}/`, name:x.ko}))};
  return {url, html:page({url, title, desc, image:`${SITE}/og.jpg`, section, body, jsonld:[list, c.list]})};
}
function cocktailsIndex(){
  const exam = D.RECIPES.filter(r=>r.exam).length;
  return listPage({url:'/cocktails/', section:'cocktail', dir:'cocktails', crumbName:'칵테일 레시피', eyebrow:'Cocktail Recipes',
    h1:'칵테일 레시피', title:fitTitle(`칵테일 레시피 ${D.RECIPES.length}가지 · 조주기능사 실기 ${exam}종 포함 | 지거바`, `칵테일 레시피 ${D.RECIPES.length}가지 | 지거바`),
    desc:`집에서 만드는 칵테일 레시피 ${D.RECIPES.length}가지를 베이스별로 모았어요. 조주기능사 실기 ${exam}가지 표준 레시피 포함.`,
    lead:`집에서 만드는 칵테일 ${D.RECIPES.length}가지를 베이스별로 모았어요. 조주기능사 실기 ${exam}가지는 시험 표준 레시피(조주법·글라스·가니시)도 함께 볼 수 있어요.`,
    groups: D.BASES.map(b=>({name:`${b} ${b==='논알콜'?'칵테일':'베이스'}`, items:RECIPES_NEW.filter(r=>r.base===b)})).filter(g=>g.items.length),
    top: RECIPES_NEW.some(r=>r.added) ? `    <section class="more">
      <div class="sec-h"><h2>새로 올라온 레시피</h2><span class="prog">최신순</span></div>
      <div class="cards">${RECIPES_NEW.filter(r=>r.added).slice(0, 8).map(x=>card('cocktails', x, x.ko)).join('')}</div>
    </section>` : '',
    extra:`    <section class="more">
      <div class="sec-h"><h2>조주기능사 실기 칵테일 ${exam}가지</h2><a class="prog" href="/quiz/">필기 예상문제 →</a></div>
      <ul class="alllinks">${D.RECIPES.filter(x=>x.exam).sort((a, b)=>a.exam.no-b.exam.no).map(x=>`<li><a href="/cocktails/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>`});
}
function spiritsIndex(){
  return listPage({url:'/spirits/', section:'spirit', dir:'spirits', crumbName:'주류 상식', eyebrow:'Spirits Guide',
    h1:'주류 상식', title:fitTitle(`주류 상식 ${D.SPIRITS.length}가지 · 양조주·증류주·전통주·혼성주 정리 | 지거바`, `주류 상식 ${D.SPIRITS.length}가지 · 술 종류별 도수와 제조법 | 지거바`, `주류 상식 | 지거바`),
    desc:`맥주·와인·위스키·소주 등 술 ${D.SPIRITS.length}가지의 원료, 제조법, 도수, 종류 정리. 조주기능사 필기 대비.`,
    lead:`조주기능사 필기시험의 주류학 범위를 기준으로 ${D.SPIRITS.length}가지 술을 양조주·증류주·전통주·혼성주로 나눠 원료와 제조 공정, 도수를 정리했어요.`,
    groups: D.CATS.map(cat=>({name:cat, items:D.SPIRITS.filter(x=>x.cat===cat)})).filter(g=>g.items.length)});
}
function foodIndex(){
  return listPage({url:'/food/', section:'food', dir:'food', crumbName:'안주 레시피', eyebrow:'Jigger Bites · Food Pairing',
    h1:'안주 레시피', title:fitTitle(`안주 레시피 ${D.FOOD.length}가지 · 술 종류별 어울리는 메뉴 | 지거바`, `안주 레시피 ${D.FOOD.length}가지 | 지거바`),
    desc:`맥주·소주·와인·위스키·막걸리에 어울리는 안주 레시피 ${D.FOOD.length}가지. 조리 시간·난이도·재료 정리.`,
    lead:`술 종류에 어울리는 안주 ${D.FOOD.length}가지를 모았어요. 안주마다 Jigger Bites 번호가 있어서 번호로 바로 찾을 수 있고, 요리별 · 술별로 골라 볼 수 있어요.`,
    groups:[{name:'안주 레시피 전체', items:FOOD_NEW}], gridId:'foodCards',
    cardAttr: f=>`data-pairs="${f.pairsWith.join(' ')}" data-kind="${KIND_SLUG[f.kind]}" data-q="${esc(f.hay)}"`,
    // 앱의 안주 탭처럼 맨 위에서 술을 고르면 이 페이지에서 바로 걸러 보여줘요 (카드는 모두 HTML에 남아 있어 검색엔진은 40개를 다 읽어요)
    top:`    <section class="sec">
      <div class="sec-h"><h2>번호 · 이름으로 찾기</h2><span class="prog" id="pairStatus" role="status" aria-live="polite">전체 ${D.FOOD.length}개</span></div>
      <input class="fq" id="foodQ" type="search" placeholder="번호나 이름으로 찾기 (예: 12, 수육)" autocomplete="off" aria-label="안주 번호나 이름으로 찾기">
      <h3 class="fh">요리별</h3>
      <div class="chips" id="kindChips" role="group" aria-label="요리 분류">
        <button class="chip" type="button" data-v="all" data-label="" aria-pressed="true">전체<span class="n">${D.FOOD.length}</span></button>${
        D.FOOD_KINDS.map(k=>`
        <button class="chip" type="button" data-v="${KIND_SLUG[k]}" data-label="${esc(k)}" aria-pressed="false">${esc(k)}<span class="n">${D.FOOD.filter(f=>f.kind===k).length}</span></button>`).join('')}
      </div>
      <h3 class="fh">어울리는 술</h3>
      <div class="chips" id="pairChips" role="group" aria-label="어울리는 술">
        <button class="chip" type="button" data-v="all" data-label="" aria-pressed="true">전체<span class="n">${D.FOOD.length}</span></button>${
        D.SPIRITS.map(x=>{ const n = spiritNames(x)[0]; const last = n.charCodeAt(n.length-1);
          const josa = last >= 0xAC00 && last <= 0xD7A3 && (last - 0xAC00) % 28 ? '과' : '와';
          return `
        <button class="chip" type="button" data-v="${x.id}" data-label="${esc(n + josa)}" aria-pressed="false">${esc(x.ko)}<span class="n">${D.FOOD.filter(f=>f.pairsWith.includes(x.id)).length}</span></button>`; }).join('')}
      </div>
    </section>
    <script>
    // 카드 목록이 이 스크립트보다 아래에 있어서, 페이지를 다 읽은 뒤에 시작해요
    // 번호 · 이름 검색, 요리 분류, 어울리는 술을 함께 걸러요. 주소 #korean, #beer, #korean+beer 로 바로 열 수 있어요
    document.addEventListener('DOMContentLoaded', function(){
      var kChips = document.querySelectorAll('#kindChips .chip'), pChips = document.querySelectorAll('#pairChips .chip');
      var cards = document.querySelectorAll('#foodCards .card'), st = document.getElementById('pairStatus'), q = document.getElementById('foodQ');
      var head = document.getElementById('foodCards').previousElementSibling, hTitle = head.querySelector('h2'), hCount = head.querySelector('.prog');
      var kind = 'all', pair = 'all';
      function pick(sel, v){ return document.querySelector(sel + ' [data-v="' + v + '"]'); }
      function apply(push){
        var kb = pick('#kindChips', kind), pb = pick('#pairChips', pair);
        var term = q.value.trim().toLowerCase(), num = /^(no[.]? *)?0*([0-9]{1,3}) *번?$/.exec(term);
        var n = 0;
        cards.forEach(function(c){
          var hay = c.getAttribute('data-q');
          var ok = (kind === 'all' || c.getAttribute('data-kind') === kind)
            && (pair === 'all' || (' ' + c.getAttribute('data-pairs') + ' ').indexOf(' ' + pair + ' ') >= 0)
            && (!term || (num ? (' ' + hay + ' ').indexOf(' no' + num[2] + ' ') >= 0 : hay.indexOf(term) >= 0));
          c.hidden = !ok; if (ok) n++;
        });
        kChips.forEach(function(x){ x.setAttribute('aria-pressed', String(x === kb)); });
        pChips.forEach(function(x){ x.setAttribute('aria-pressed', String(x === pb)); });
        var parts = [];
        if (kind !== 'all') parts.push(kb.getAttribute('data-label'));
        if (pair !== 'all') parts.push(pb.getAttribute('data-label') + ' 어울리는');
        var label = parts.length ? parts.join(' · ') + ' 안주' : '안주 레시피 전체';
        st.textContent = term ? '‘' + q.value.trim() + '’ ' + n + '개' : parts.length ? label + ' ' + n + '개' : '전체 ' + n + '개';
        hTitle.textContent = n ? label : '맞는 안주가 없어요';
        hCount.textContent = n + '가지';
        if (push) try { var h = [kind, pair].filter(function(v){ return v !== 'all'; }).join('+'); history.replaceState(null, '', h ? '#' + h : location.pathname); } catch (e) {}
      }
      kChips.forEach(function(b){ b.addEventListener('click', function(){ kind = b.getAttribute('data-v'); apply(true); }); });
      pChips.forEach(function(b){ b.addEventListener('click', function(){ pair = b.getAttribute('data-v'); apply(true); }); });
      q.addEventListener('input', function(){ apply(false); });
      function fromHash(){
        kind = 'all'; pair = 'all';
        decodeURIComponent(location.hash.slice(1)).split('+').forEach(function(t){
          if (t && pick('#kindChips', t)) kind = t; else if (t && pick('#pairChips', t)) pair = t;
        });
        apply(false);
      }
      window.addEventListener('hashchange', fromHash);
      fromHash();
    });
    </script>`});
}

/* ---------- 문의하기 · 개인정보처리방침 ---------- */
const POLICY_DATE = '2026년 10월 22일';
function contactPage(){
  const url = '/contact/';
  const title = '문의하기 | 지거바';
  const desc = '레시피·조주기능사 문제 오류 제보, 제휴·광고 문의를 보내주세요. 확인 후 이메일로 답변드려요.';
  const c = crumbs([['지거바','/'], ['문의하기', url]]);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Contact</span>
      <h1>문의하기</h1>
      <p class="lead">레시피나 조주기능사 문제의 오류 제보, 제휴·광고 문의를 보내주세요. 확인한 뒤 남겨주신 이메일로 답변드려요.</p>
    </section>
    <form class="form" id="contactForm" action="/api/contact" method="post" novalidate>
      <div class="field"><label for="cName">이름</label><input id="cName" name="name" type="text" maxlength="50" autocomplete="name" required></div>
      <div class="field"><label for="cEmail">이메일</label><input id="cEmail" name="email" type="email" maxlength="120" autocomplete="email" required></div>
      <div class="field"><label for="cTopic">문의 유형</label>
        <select id="cTopic" name="topic">
          <option>레시피 오류 제보</option><option>조주기능사 문제 오류 제보</option><option>제휴·광고 문의</option><option>기타</option>
        </select></div>
      <div class="field"><label for="cMessage">문의 내용</label><textarea id="cMessage" name="message" maxlength="3000" minlength="10" required placeholder="10자 이상 적어 주세요."></textarea></div>
      <div class="hp" aria-hidden="true"><label for="cWebsite">웹사이트</label><input id="cWebsite" name="website" type="text" tabindex="-1" autocomplete="off"></div>
      <div class="consent">
        <p><b>[필수] 개인정보 수집·이용 동의</b></p>
        <table class="ptable"><tbody>
          <tr><th>수집 항목</th><td>이름, 이메일, 문의 내용</td></tr>
          <tr><th>이용 목적</th><td>문의 확인 및 답변</td></tr>
          <tr><th>보관 기간</th><td>답변 완료 후 1년</td></tr>
        </tbody></table>
        <p class="note">동의하지 않을 수 있지만, 동의하지 않으면 문의를 보낼 수 없어요. 자세한 내용은 <a href="/privacy/">개인정보처리방침</a>을 확인해 주세요.</p>
        <label class="check"><input type="checkbox" name="consent" value="yes" required> 위 내용에 동의해요</label>
      </div>
      <div><button class="cta" type="submit">문의 보내기 →</button></div>
      <p class="form-status" id="formStatus" role="status" aria-live="polite"></p>
    </form>
    <section class="sec">
      <div class="sec-h"><h2>이메일로 문의하기</h2></div>
      <p class="lead">폼이 불편하시면 <a href="mailto:${CONTACT.email}">${CONTACT.email}</a>으로 직접 보내셔도 돼요.</p>
    </section>
    <script>
    (function(){
      var f = document.getElementById('contactForm'), st = document.getElementById('formStatus'), btn = f.querySelector('button[type=submit]');
      function say(t, cls){ st.textContent = t; st.className = 'form-status ' + (cls || ''); }
      f.addEventListener('submit', function(e){
        e.preventDefault();
        if (!f.name.value.trim()) return say('이름을 적어 주세요.', 'err');
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(f.email.value.trim())) return say('이메일 주소를 확인해 주세요.', 'err');
        if (f.message.value.trim().length < 10) return say('문의 내용을 10자 이상 적어 주세요.', 'err');
        if (!f.consent.checked) return say('개인정보 수집·이용에 동의해 주세요.', 'err');
        btn.disabled = true; say('보내는 중이에요…');
        fetch('/api/contact', {method:'POST', body:new FormData(f)}).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return {ok:r.ok && d.ok}; }); })
          .then(function(r){
            if (r.ok) { f.reset(); say('문의가 전송됐어요. 확인한 뒤 이메일로 답변드릴게요.', 'ok'); }
            else say('전송하지 못했어요. 잠시 뒤 다시 시도하거나 ${CONTACT.email}으로 보내 주세요.', 'err');
          })
          .catch(function(){ say('전송하지 못했어요. 잠시 뒤 다시 시도하거나 ${CONTACT.email}으로 보내 주세요.', 'err'); })
          .then(function(){ btn.disabled = false; });
      });
    })();
    </script>`;
  const cp = {'@context':'https://schema.org', '@type':'ContactPage', name:title, url:SITE+url, inLanguage:'ko'};
  return {url, html:page({url, title, desc, image:`${SITE}/og.jpg`, section:null, body, jsonld:[cp, c.list]})};
}
function privacyPage(){
  const url = '/privacy/';
  const title = '개인정보처리방침 | 지거바';
  const desc = '지거바가 수집하는 개인정보 항목과 이용 목적, 보관 기간, 쿠키 · 방문 통계(Google 애널리틱스) · 광고 안내.';
  const c = crumbs([['지거바','/'], ['개인정보처리방침', url]]);
  const ext = (href, text) => `<a href="${href}" rel="noopener" target="_blank">${text}</a>`;
  const sec = (h, inner) => `    <section class="sec">
      <div class="sec-h"><h2>${h}</h2></div>
      ${inner}
    </section>`;
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Privacy Policy</span>
      <h1>개인정보처리방침</h1>
      <p class="lead">지거바(이하 "사이트")는 이용자의 개인정보를 소중히 다루며 「개인정보 보호법」 등 관련 법령을 지켜요. 이 방침은 사이트가 어떤 정보를 왜 수집하고 어떻게 보호하는지 설명해요.</p>
      <p class="note">시행일 ${POLICY_DATE}</p>
    </section>
${sec('1. 수집하는 개인정보와 이용 목적', `<p class="lead">사이트는 회원가입 없이 이용할 수 있으며, 아래의 경우에만 개인정보를 처리해요.</p>
      <table class="ptable"><thead><tr><th>구분</th><th>항목</th><th>목적</th><th>보관 기간</th></tr></thead><tbody>
        <tr><td>문의하기</td><td>이름, 이메일, 문의 내용</td><td>문의 확인 및 답변</td><td>답변 완료 후 1년</td></tr>
        <tr><td>테이스팅 노트 리뷰</td><td>닉네임, 평점, 마신 날, 리뷰 내용(공개), 접속 IP의 해시값(비공개)</td><td>공개 리뷰 게시, 도배 방지</td><td>리뷰를 지울 때까지</td></tr>
        <tr><td>자동 수집</td><td>접속 기록(IP 주소, 브라우저 정보, 접속 일시), 쿠키</td><td>서비스 보안과 안정성 확보, 방문 통계 분석, 광고 제공</td><td>아래 쿠키 항목 참고</td></tr>
      </tbody></table>`)}
${sec('2. 브라우저에만 저장되는 정보', `<p class="lead">즐겨찾기, 필기 테스트의 오답노트와 모의고사 기록, 나의 술 기록장에 쓴 기록은 이용자의 브라우저 저장소(localStorage)에만 저장되고 서버로 전송되지 않아요. 브라우저의 사이트 데이터를 지우면 함께 삭제돼요.</p>`)}
${sec('3. 테이스팅 노트 공개 리뷰', `<p class="lead">테이스팅 노트에 공개 리뷰를 남기면 닉네임, 평점, 마신 날, 리뷰 내용이 누구나 볼 수 있게 공개돼요. 회원가입은 없고 이메일 같은 연락처는 받지 않아요. 같은 사람이 짧은 시간에 리뷰를 너무 많이 남기는 것을 막기 위해 접속 IP를 그대로 저장하지 않고 되돌릴 수 없는 값(해시)으로 바꿔 리뷰와 함께 보관하며, 리뷰를 지우면 함께 삭제돼요. 리뷰를 쓴 브라우저에는 고치기 · 지우기용 열쇠가 저장돼요. 다른 사람을 불쾌하게 하거나 광고성인 리뷰는 운영자가 숨기거나 지울 수 있어요.</p>`)}
${sec('4. 쿠키와 광고', `<p class="lead">사이트는 방문 통계를 보기 위해 Google 애널리틱스를 사용해요. Google 애널리틱스는 쿠키로 어떤 페이지를 얼마나 봤는지, 어떤 경로로 들어왔는지 같은 정보를 이름이나 연락처 없이 모아 Google에 전송하고, 운영자는 이를 합계로만 확인해요. 수집을 원하지 않으면 ${ext('https://tools.google.com/dlpage/gaoptout', 'Google 애널리틱스 차단 브라우저 부가기능')}을 설치하거나 브라우저에서 쿠키를 거부하면 돼요.</p>
      <p class="lead">사이트는 Google AdSense를 통해 광고를 게재할 수 있어요. Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자가 이 사이트나 다른 웹사이트를 방문한 기록을 바탕으로 광고를 제공해요.</p>
      <ul class="plist">
        <li>Google은 광고 쿠키를 사용해 이 사이트와 인터넷의 다른 사이트 방문 기록에 기반한 광고를 이용자에게 제공할 수 있어요.</li>
        <li>이용자는 ${ext('https://adssettings.google.com', 'Google 광고 설정')}에서 맞춤 광고를 해제할 수 있어요.</li>
        <li>제3자 사업자의 맞춤 광고 쿠키는 ${ext('https://www.aboutads.info/choices/', 'www.aboutads.info')}에서 해제할 수 있어요.</li>
        <li>Google이 데이터를 사용하는 방식은 ${ext('https://policies.google.com/technologies/partner-sites', 'Google 파트너 사이트 정책')}에서 확인할 수 있어요.</li>
      </ul>
      <p class="lead">브라우저 설정에서 쿠키 저장을 거부할 수 있으며, 이 경우에도 사이트의 모든 내용을 볼 수 있어요.</p>`)}
${sec('5. 제휴 링크', `<p class="lead">사이트는 쿠팡 파트너스 제휴 프로그램에 참여하고 있어요. 레시피 페이지의 "필요한 도구" 링크를 누르면 쿠팡이 자체 쿠키로 구매 여부를 확인하며, 이 과정에서 처리되는 정보는 쿠팡의 개인정보처리방침을 따라요. 사이트는 이용자의 구매 내역이나 결제 정보를 받지 않아요.</p>`)}
${sec('6. 처리 위탁과 국외 이전', `<p class="lead">사이트는 원활한 운영을 위해 아래 업체에 업무를 맡기고 있어요. 이 업체들은 미국 등 해외 서버에서 정보를 처리할 수 있어요.</p>
      <table class="ptable"><thead><tr><th>수탁자</th><th>위탁 업무</th><th>처리 국가</th></tr></thead><tbody>
        <tr><td>Cloudflare, Inc.</td><td>웹사이트 호스팅, 보안, 문의 메일 전달</td><td>미국 등</td></tr>
        <tr><td>Google LLC</td><td>문의 메일 수신(Gmail), 광고 게재(AdSense)</td><td>미국 등</td></tr>
      </tbody></table>`)}
${sec('7. 제3자 제공', `<p class="lead">사이트는 이용자의 개인정보를 제3자에게 제공하지 않아요. 다만 법령에 따라 수사기관 등이 적법한 절차로 요구하는 경우는 예외예요.</p>`)}
${sec('8. 개인정보의 파기', `<p class="lead">보관 기간이 끝나거나 처리 목적을 이룬 개인정보는 지체 없이 복구할 수 없는 방법으로 삭제해요.</p>`)}
${sec('9. 이용자의 권리', `<p class="lead">이용자는 언제든지 본인의 개인정보 열람, 정정, 삭제, 처리 정지를 요청할 수 있어요. <a href="/contact/">문의하기</a>나 이메일(<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>)로 요청하시면 지체 없이 처리해요.</p>`)}
${sec('10. 안전성 확보 조치', `<p class="lead">사이트와 문의 내용은 암호화된 연결(HTTPS)로 전송되며, 문의 메일에 접근할 수 있는 사람을 운영자로 한정해요.</p>`)}
${sec('11. 만 14세 미만 아동', `<p class="lead">사이트는 성인을 위한 주류 정보를 다루며, 만 14세 미만 아동의 개인정보를 의도적으로 수집하지 않아요.</p>`)}
${sec('12. 개인정보 보호책임자와 권익 침해 구제', `<p class="lead">개인정보 관련 문의, 불만, 피해 구제는 아래로 연락해 주세요.</p>
      <dl class="spec">
        <div><dt>개인정보 보호책임자</dt><dd>지거바 운영자</dd></div>
        <div><dt>이메일</dt><dd><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></dd></div>
      </dl>
      <p class="lead">개인정보 침해에 대한 신고나 상담은 아래 기관에도 할 수 있어요.</p>
      <ul class="plist">
        <li>개인정보침해신고센터: ${ext('https://privacy.kisa.or.kr', 'privacy.kisa.or.kr')}, 국번 없이 118</li>
        <li>개인정보분쟁조정위원회: ${ext('https://www.kopico.go.kr', 'www.kopico.go.kr')}, 1833-6972</li>
        <li>대검찰청 사이버수사과: ${ext('https://www.spo.go.kr', 'www.spo.go.kr')}, 국번 없이 1301</li>
        <li>경찰청 사이버수사국: ${ext('https://ecrm.police.go.kr', 'ecrm.police.go.kr')}, 국번 없이 182</li>
      </ul>`)}
${sec('13. 방침의 변경', `<p class="lead">이 방침이 바뀌면 시행일과 함께 이 페이지에 공지해요.</p>`)}`;
  return {url, html:page({url, title, desc, image:`${SITE}/og.jpg`, section:null, body, jsonld:[c.list]})};
}

/* ---------- 소개 · 문의 페이지 ---------- */
function aboutPage(){
  const url = '/about/';
  const title = '지거바 소개 · 문의 | 칵테일 레시피와 조주기능사 필기';
  const desc = `지거바를 만든 사람과 만든 이유, 칵테일·안주·홈파티 콘텐츠 기준과 문의 방법 안내.`;
  const c = crumbs([['지거바','/'], ['소개 · 문의', url]]);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">About · Contact</span>
      <h1>지거바 소개</h1>
      <p class="lead">지거바(Jigger)는 집에서 칵테일을 만들고, 술을 조금 더 알고 싶은 사람을 위한 사이트예요. 칵테일은 잔 수에 맞춰 계량할 수 있게, 술은 원료와 제조 방식부터, 조주기능사 필기는 해설과 함께 풀어볼 수 있게 정리했어요.</p>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>만든 사람</h2></div>
      <p class="lead">지거바는 해마다 송년회, 생일 파티, 브라이덜 샤워를 직접 준비해 온 운영자가 만들었어요. 셀프 파티를 열 때마다 술은 무엇을 얼마나 사야 할지, 안주와 케이크는 어떻게 준비할지, 공간은 어떻게 꾸밀지 매번 처음부터 찾아 헤맸던 경험이 시작이었어요.</p>
      <p class="lead">파티는 특별한 날에만, 큰돈을 들여야만 할 수 있는 게 아니라고 생각해요. 집에서도 부담 없이 작은 파티를 열 수 있도록 정확한 칵테일 레시피와 안주, 파티별 준비물과 순서를 한곳에 모았어요. 평범한 오늘을 작은 파티로 만드는 일, 지거바가 함께할게요.</p>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>무엇을 담았나요</h2></div>
      <dl class="spec">
        <div><dt>칵테일 레시피</dt><dd><a href="/cocktails/">${D.RECIPES.length}가지</a> · 재료, 비율, 만드는 법</dd></div>
        <div><dt>주류 상식</dt><dd><a href="/spirits/">${D.SPIRITS.length}가지</a> · 원료, 제조법, 세부 종류</dd></div>
        <div><dt>안주 레시피</dt><dd><a href="/food/">${D.FOOD.length}가지</a> · 어울리는 술과 함께</dd></div>
        <div><dt>조주기능사 필기</dt><dd><a href="/quiz/">예상문제 ${QUIZ.length}개</a> · 모의고사, 오답노트</dd></div>
      </dl>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>콘텐츠 기준</h2></div>
      <ul class="subtypes">
        <li><b>레시피 도수</b>얼음이 녹은 뒤를 기준으로 한 대략적인 추정치예요. 재료 브랜드와 만드는 방법에 따라 달라질 수 있어요.</li>
        <li><b>조주기능사 필기 문제</b>출제 범위를 바탕으로 직접 만든 예상문제예요. 실제 기출문제가 아니며, 시험 준비의 방향을 잡는 용도로 활용해 주세요.</li>
        <li><b>오류 제보</b>정답이나 레시피에 틀린 내용이 있으면 아래 연락처로 알려 주세요. 확인한 뒤 바로 고칠게요.</li>
        <li><b>음주 안내</b>음주는 성인만, 적당히 즐겨 주세요. 음주 후에는 운전하지 마세요.</li>
      </ul>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>개인정보</h2></div>
      <p class="lead">지거바는 회원가입이 없어요. 즐겨찾기, 오답노트, 모의고사 기록, 나의 술 기록장은 사용하는 브라우저 안에만 저장되고 서버로 전송되지 않아요. 문의하기로 보내주신 이름과 이메일은 답변에만 사용해요. 자세한 내용은 <a href="/privacy/">개인정보처리방침</a>을 확인해 주세요.</p>
    </section>
    <section class="sec">
      <div class="sec-h"><h2>문의</h2></div>
      <dl class="spec">
        <div><dt>문의하기</dt><dd><a href="/contact/">문의 폼으로 보내기</a></dd></div>
        <div><dt>이메일</dt><dd><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></dd></div>
      </dl>
      <p class="note">레시피·문제 오류 제보, 제휴 문의 모두 환영해요.</p>
    </section>`;
  const about = {'@context':'https://schema.org', '@type':'AboutPage', name:title, url:SITE+url, inLanguage:'ko',
    mainEntity:{'@type':'Organization', name:'지거바', alternateName:'Jigger', url:SITE+'/', logo:SITE+'/apple-touch-icon.png',
      description:'해마다 송년회와 생일 파티를 직접 준비해 온 운영자가 만든 홈칵테일 · 안주 · 홈파티 레시피 사이트', sameAs:['https://www.instagram.com/jiggerbarlog/'],
      email:CONTACT.email,
      contactPoint:{'@type':'ContactPoint', contactType:'customer support', email:CONTACT.email, availableLanguage:['Korean']}}};
  return {url, html:page({url, title, desc, image:`${SITE}/og.jpg`, section:null, body, jsonld:[about, c.list]})};
}

/* ---------- 쓰기 ---------- */
/* ---------- 테이스팅 노트 ----------
   /tasting/ 목록과 /tasting/<번호>/는 Worker(worker/tasting.js)가 D1에서 읽어 그려요.
   여기서는 Worker가 쓸 페이지 겉모양(worker/shell.js), 화면 설정(tasting/assets/config.js),
   정적 페이지 두 개(나의 기록장, 관리자 화면)를 만들어요. */
wr('worker/bites.js', `/* scripts/build.mjs가 data.js의 안주 번호(no)로 만들어요. 직접 고치지 마세요.
   jiggerbar.com/b/<번호> → 그 번호의 안주 레시피로 보내는 표 */
export const BITES = ${JSON.stringify(Object.fromEntries(D.FOOD.map(f=>[f.no, f.id])))};
`);
wr('worker/shell.js', `/* scripts/build.mjs가 자동으로 만들어요. 직접 고치지 마세요.
   테이스팅 노트 페이지의 겉모양: @@URL@@ @@TITLE@@ @@DESC@@ @@IMAGE@@ @@HEAD@@ @@BODY@@ 자리를 Worker가 채워요. */
export const SHELL = ${JSON.stringify(page({url:'@@URL@@', title:'@@TITLE@@', desc:'@@DESC@@', image:'@@IMAGE@@', section:'tasting', body:'@@BODY@@', jsonld:[]})
  .replace(`href="${SITE}/rss.xml">\n`, `href="${SITE}/rss.xml">\n@@HEAD@@\n`))};
`);
wr('tasting/assets/config.js', `/* scripts/build.mjs가 worker/tasting-config.js로 만들어요. 직접 고치지 마세요. */
window.TASTING = ${JSON.stringify({types:T_TYPES, notes:T_NOTES, parts:T_PARTS, limits:T_LIMITS})};
`);
const TASTING_SCRIPTS = `<script src="/data.js" defer></script>
    <script src="/tasting/assets/config.js" defer></script>
    <script src="/tasting/assets/tasting.js" defer></script>`;
function tastingMyPage(){
  const url = '/tasting/my/';
  const c = crumbs([['지거바','/'], ['테이스팅 노트','/tasting/'], ['나의 술 기록장', url]]);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">My Tasting Notes · 나의 술 기록장</span>
      <h1>나의 술 기록장</h1>
      <p class="lead">마셔 본 술을 평점과 향 · 맛 · 여운으로 기록하고 표로 모아 보세요. 위스키 · 와인 · 맥주부터 막걸리 · 사케 · 고량주까지, 로그인 없이 바로 쓸 수 있어요.</p>
      <p class="note">기록은 지금 쓰는 브라우저에만 저장되고 서버로 보내지 않아요. 브라우저 데이터를 지우거나 기기를 바꾸면 사라지니, 가끔 ‘내보내기’로 파일을 저장해 두세요. 다른 기기에서는 ‘가져오기’로 이어 쓸 수 있어요.</p>
    </section>
    <section class="sec" id="tMy" aria-live="polite">
      <noscript><p class="lead">기록장은 자바스크립트를 켜야 쓸 수 있어요.</p></noscript>
    </section>
    <section class="more">
      <div class="sec-h"><h2>모두의 테이스팅 노트</h2><a class="prog" href="/tasting/">술 목록 보기 →</a></div>
      <p class="lead">다른 사람들의 평균 평점과 리뷰를 보고, 마셔 본 술에는 닉네임으로 공개 리뷰를 남길 수도 있어요.</p>
    </section>
    ${TASTING_SCRIPTS}
    <script src="/tasting/assets/my.js" defer></script>`;
  return {url, html:page({url, title:'나의 술 기록장 · 마셔 본 술 평점 기록 | 지거바',
    desc:'마셔 본 위스키, 와인, 맥주, 막걸리를 평점과 테이스팅 노트로 기록하는 무료 술 기록장. 로그인 없이 바로 써요.',
    image:`${SITE}/og.jpg`, section:'tasting', body, jsonld:[c.list]})};
}
// 관리자 화면: 검색에 나오지 않게 noindex (url:null), sitemap에도 넣지 않아요
wr('tasting/admin/index.html', page({url:null, title:'테이스팅 노트 관리 | 지거바', desc:'테이스팅 노트 관리자 화면', image:`${SITE}/og.jpg`, section:'tasting', jsonld:[],
  body:`    <section class="hero">
      <span class="eyebrow">Admin · 관리자</span>
      <h1>테이스팅 노트 관리</h1>
    </section>
    <section class="sec" id="tAdmin" aria-live="polite"><p class="note">불러오는 중…</p></section>
    ${TASTING_SCRIPTS}
    <script src="/tasting/assets/admin.js" defer></script>`}));

/* ---------- 홈파티 아이디어 ----------
   파티 종류(data.js의 PARTIES)마다 어울리는 술 · 칵테일, 안주, 필요한 것 체크리스트, 준비 순서를 보여줘요 */
const R_BY = Object.fromEntries(D.RECIPES.map(r=>[r.id, r])), F_BY = Object.fromEntries(D.FOOD.map(f=>[f.id, f])), S_BY = Object.fromEntries(D.SPIRITS.map(x=>[x.id, x]));
// 예약된 칵테일 · 안주까지 포함 (예약 매거진 글 미리보기에서만 써요. 공개 글이 아직 예약 중인 레시피를 가리키면 빌드가 멈춰요)
const R_ALL = Object.fromEntries(D.RECIPES_ALL.map(r=>[r.id, r])), F_ALL = Object.fromEntries(D.FOOD_ALL.map(f=>[f.id, f]));
for (const pt of D.PARTIES) for (const [k, by] of [['drinks', R_BY], ['foods', F_BY], ['spirits', S_BY]])
  for (const id of pt[k]) if (!by[id]) throw new Error(`홈파티 ${pt.id}: ${k}에 없는 id "${id}"`);
function partyCard(pt){
  const r = R_BY[pt.drinks.find(id=>PHOTOS.cocktails.includes(id)) || pt.drinks[0]];
  return `<a class="card" href="/party/${pt.id}/"><span class="cthumb" style="--liq:${r.liquid}">${thumb('cocktails', r, pt.ko)}</span>
      ${cardText(pt.en, pt.ko)}<span class="cmeta">${esc(pt.people)} · ${esc(pt.time)}</span></a>`;
}
function partyIndex(){
  const url = '/party/';
  const c = crumbs([['지거바','/'], ['홈파티 아이디어', url]]);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Hosting Ideas · 홈파티 아이디어</span>
      <h1>홈파티 아이디어</h1>
      <p class="lead">평범한 오늘을 작은 파티로. 어떤 자리인지 고르면 어울리는 술과 칵테일, 안주, 미리 챙길 것과 준비 순서를 한 번에 볼 수 있어요.</p>
    </section>
    <section class="pstart">
      <div><h2>내 파티 만들기</h2><p>인원과 예산만 알려주세요. 메뉴부터 장보기까지 함께 준비해요.</p></div>
      <a class="cta" href="/party/plan/">내 파티 만들기 →</a>
    </section>
    <section class="more">
      <div class="sec-h"><h2>파티 종류</h2><span class="prog">${D.PARTIES.length}가지</span></div>
      <div class="cards">${D.PARTIES.map(partyCard).join('')}</div>
    </section>`;
  const list = {'@context':'https://schema.org', '@type':'ItemList', name:'홈파티 아이디어',
    itemListElement: D.PARTIES.map((pt, i)=>({'@type':'ListItem', position:i+1, url:`${SITE}/party/${pt.id}/`, name:pt.ko}))};
  return {url, html:page({url, title:'홈파티 아이디어 · 파티별 술, 안주, 준비물 | 지거바',
    desc:`와인 & 치즈 나이트, 생일 파티, 집들이, 브런치까지. 파티별 칵테일, 안주, 준비물 체크리스트와 준비 순서.`,
    image:`${SITE}/og.jpg`, section:'party', body, jsonld:[list, c.list]})};
}
function partyPage(pt){
  const url = `/party/${pt.id}/`;
  const c = crumbs([['지거바','/'], ['홈파티 아이디어','/party/'], [pt.ko, url]]);
  const others = D.PARTIES.filter(x=>x.id !== pt.id);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Hosting Ideas · ${esc(pt.en)}</span>
      <h1 class="title"><span class="en">${esc(pt.en)}</span> <span class="ko">${esc(pt.ko)}</span></h1>
      <p class="lead">${esc(pt.summary)}</p>
      <dl class="spec">
        <div><dt>인원</dt><dd>${esc(pt.people)}</dd></div>
        <div><dt>시간</dt><dd>${esc(pt.time)}</dd></div>
        <div class="wide"><dt>분위기</dt><dd>${pt.mood.map(esc).join(' · ')}</dd></div>
      </dl>
    </section>
    <section class="more">
      <div class="sec-h"><h2>술 · 칵테일</h2><span class="prog">${pt.drinks.length}가지</span></div>
      <div class="cards">${pt.drinks.map(id=>card('cocktails', R_BY[id], `${R_BY[id].ko} 칵테일`)).join('')}</div>
      ${pt.spirits.length ? `<p class="note">함께 두면 좋은 술: ${pt.spirits.map(id=>`<a href="/spirits/${id}/">${esc(S_BY[id].ko)}</a>`).join(' · ')}</p>` : ''}
    </section>
    <section class="more">
      <div class="sec-h"><h2>안주</h2><span class="prog">${pt.foods.length}가지</span></div>
      <div class="cards">${pt.foods.map(id=>card('food', F_BY[id], F_BY[id].ko)).join('')}</div>
    </section>
    <section class="more" id="checklist">
      <div class="sec-h"><h2>필요한 것</h2><span class="prog" id="ckCount" aria-live="polite"></span></div>
      <div class="pcheck">${pt.items.map(([group, list], gi)=>`
        <fieldset><legend>${esc(group)}</legend>${list.map((it, ii)=>`
          <label class="check"><input type="checkbox" data-k="${gi}-${ii}"> ${esc(it)}</label>`).join('')}
        </fieldset>`).join('')}
      </div>
      <p class="note">체크한 항목은 이 브라우저에 저장돼요.</p>
    </section>
    <section class="more">
      <div class="sec-h"><h2>준비 순서</h2></div>
      <ol class="ptime">${pt.prep.map(([when, what])=>`<li><b>${esc(when)}</b><span>${esc(what)}</span></li>`).join('')}</ol>
    </section>
    <section class="more">
      <div class="sec-h"><h2>다른 파티 아이디어</h2><a class="prog" href="/party/">전체 보기 →</a></div>
      <div class="cards">${others.map(partyCard).join('')}</div>
    </section>
    <script>
    /* 준비물 체크리스트: 체크한 항목을 이 브라우저에 기억해요 */
    (function(){
      var key = 'jigger.party.${pt.id}', boxes = document.querySelectorAll('.pcheck input'), out = document.getElementById('ckCount'), saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
      function count(){ var n = 0; boxes.forEach(function(b){ if (b.checked) n++; }); out.textContent = n + ' / ' + boxes.length + ' 준비'; }
      boxes.forEach(function(b){
        b.checked = !!saved[b.dataset.k];
        b.addEventListener('change', function(){ saved[b.dataset.k] = b.checked; try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {} count(); });
      });
      count();
    })();
    </script>`;
  return {url, html:page({url, title:fitTitle(`${pt.ko} 준비 · 어울리는 칵테일과 안주, 준비물 | 지거바`, `${pt.ko} 준비 · 칵테일, 안주, 준비물 | 지거바`, `${pt.ko} 준비물과 메뉴 | 지거바`),
    desc:`${pt.ko} 아이디어. ${pt.people} · ${pt.time}. 어울리는 칵테일 ${pt.drinks.length}가지와 안주, 준비물 체크리스트.`,
    image:`${SITE}/og.jpg`, section:'party', body, jsonld:[c.list]})};
}

// 내 파티 만들기: 화면은 party/assets/plan.js가 그려요 (데이터: data.js · plan-data.js · affiliate.js)
function partyPlanPage(){
  const url = '/party/plan/';
  const c = crumbs([['지거바','/'], ['홈파티 아이디어','/party/'], ['내 파티 만들기', url]]);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Party Planner · 내 파티 만들기</span>
      <h1>내 파티 만들기</h1>
      <p class="lead">인원과 예산만 알려주세요. 메뉴부터 장보기까지 함께 준비해요.</p>
    </section>
    <section class="sec" id="planApp" aria-live="polite">
      <noscript><p class="lead">내 파티 만들기는 자바스크립트를 켜야 쓸 수 있어요. <a href="/party/">파티 아이디어</a>에서 파티별 준비물을 볼 수 있어요.</p></noscript>
    </section>
    <script src="/data.js" defer></script>
    <script src="/photos.js" defer></script>
    <script src="/affiliate.js" defer></script>
    <script src="/party/assets/plan-data.js" defer></script>
    <script src="/party/assets/plan.js" defer></script>`;
  return {url, html:page({url, title:'내 파티 만들기 · 홈파티 메뉴와 장보기 계산 | 지거바',
    desc:'인원 · 예산 · 준비 시간을 입력하면 어울리는 칵테일과 안주, 수량, 예상 비용, 장보기 목록과 준비 순서를 알려줘요.',
    image:`${SITE}/og.jpg`, section:'party', body, jsonld:[c.list]})};
}

/* ---------- 매거진 (글은 scripts/magazine.mjs) ---------- */
const magDate = d => d.replace(/-/g, '.');
const magImg = ([dir, id], sm) => {
  if (!fs.existsSync(path.join(ROOT, 'images', dir, id + '.webp'))) throw new Error(`매거진: 사진 images/${dir}/${id}.webp가 없어요`);
  return `/images/${dir}/${sm && fs.existsSync(path.join(ROOT, 'images', dir, 'sm', id + '.webp')) ? 'sm/' : ''}${id}.webp`;
};
// 예약 발행: date가 오늘(한국 시간)보다 뒤인 글은 검색에 안 잡히는 미리보기(noindex)로만 만들고,
// 목록 · 사이트맵 · RSS · 다른 글의 링크에서는 빼요. 날짜가 지난 뒤 처음 빌드할 때 공개돼요.
const MAG_ALL = magazine({R:R_ALL, F:F_ALL, AFF, has:(dir, id)=>fs.existsSync(path.join(ROOT, 'images', dir, id + '.webp')), S:S_BY, P:Object.fromEntries(D.PARTIES.map(x=>[x.id, x])), esc, img:magImg});
const MAG = MAG_ALL.filter(a=>a.date <= TODAY), MAG_DRAFT = MAG_ALL.filter(a=>a.date > TODAY);
const MAG_LIVE = new Set(MAG.map(a=>a.id));
const magUnlink = h => h.replace(/<a href="\/magazine\/([^/"]+)\/">([^<]*)<\/a>/g, (all, id, t)=>MAG_LIVE.has(id) ? all : t);
function magRow(a){
  return `<li><a class="mrow" href="/magazine/${a.id}/">
        <img src="${magImg(a.cover, true)}" alt="" width="640" height="640" loading="lazy" decoding="async">
        <span><span class="eyebrow">${esc(a.eyebrow)}</span><b>${esc(a.h1)}</b><span class="mdesc">${esc(a.desc)}</span><time datetime="${a.date}">${magDate(a.date)}</time></span>
      </a></li>`;
}
// 이 레시피 · 안주 페이지로 본문에서 링크한 공개 매거진: 제목에 이름이 있는 글 먼저, 최신순 3편까지
// (레시피 페이지는 검색 노출이 많아서, 매거진으로 방문자와 링크 점수를 나눠 줘요)
function magsLinking(href, name){
  return MAG.filter(a=>a.sections.some(([, h])=>h.includes(`href="${href}"`)))
    .sort((a, b)=>(b.h1.includes(name) - a.h1.includes(name)) || b.date.localeCompare(a.date)).slice(0, 3);
}
function magsSection(mags, heading){
  // 빈 줄도 남기지 않아요 (매거진이 없는 페이지의 HTML이 바뀌면 업데이트 날짜가 잘못 바뀌어요)
  return mags.length ? `
    <section class="more">
      <div class="sec-h"><h2>${heading}</h2><a class="prog" href="/magazine/">매거진 →</a></div>
      <ul class="mlist">${mags.map(magRow).join('')}</ul>
    </section>` : '';
}
function magazineIndex(){
  const url = '/magazine/';
  const c = crumbs([['지거바','/'], ['매거진', url]]);
  const list = [...MAG].sort((a, b)=>b.date.localeCompare(a.date) || 0);
  const body = `    ${c.nav}
    <section class="hero">
      <span class="eyebrow">Magazine · 매거진</span>
      <h1>매거진</h1>
      <p class="lead">레시피 한 장으로는 담기 어려운 이야기. 계절과 자리에 맞는 술과 안주, 홈파티를 더 즐겁게 만드는 팁을 모았어요.</p>
    </section>
    <section class="more">
      <div class="sec-h"><h2>최근 글</h2><span class="prog">${list.length}편</span></div>
      <ul class="mlist">${list.map(magRow).join('')}</ul>
    </section>`;
  const ld = {'@context':'https://schema.org', '@type':'ItemList', name:'지거바 매거진',
    itemListElement: list.map((a, i)=>({'@type':'ListItem', position:i+1, url:`${SITE}/magazine/${a.id}/`, name:a.h1}))};
  return {url, html:page({url, title:'매거진 · 홈칵테일과 홈파티 이야기 | 지거바',
    desc:'계절과 자리에 맞는 칵테일, 안주, 홈파티 팁을 모은 지거바 매거진. 하이볼, 할로윈 파티, 무알콜 칵테일 가이드.',
    image:`${SITE}${magImg(list[0].cover)}`, section:'magazine', body, jsonld:[ld, c.list]})};
}
function magazinePage(a, draft = false){
  const url = `/magazine/${a.id}/`;
  const image = `${SITE}${magImg(a.cover)}`;
  const c = crumbs([['지거바','/'], ['매거진','/magazine/'], [a.h1, url]]);
  const others = MAG.filter(x=>x.id !== a.id);
  const body = `    ${c.nav}
    <article class="mag">
      <header class="hero">
        <span class="eyebrow">Magazine · ${esc(a.eyebrow)}</span>
        <h1>${esc(a.h1)}</h1>
        <p class="lead">${esc(a.lead)}</p>
        ${draft ? `<p class="mdraft">예약 글 · ${magDate(a.date)} 공개 예정. 검색에 노출되지 않는 미리보기예요.</p>` : ''}
        <p class="mby">글 지거바 · <time datetime="${a.date}">${magDate(a.date)}</time>${a.updated !== a.date ? ` · 수정 <time datetime="${a.updated}">${magDate(a.updated)}</time>` : ''}</p>
        ${a.sections.some(([, h])=>h.includes('class="buy"')) ? `<p class="disc">${esc(AFF.disclosure)}</p>` : ''}
      </header>
      <figure class="mcover"><img src="${magImg(a.cover)}" alt="${esc(a.h1)}" width="1000" height="1000" fetchpriority="high"></figure>
      ${a.sections.map(([h, html])=>`<section class="sec prose">
        <div class="sec-h"><h2>${esc(h)}</h2></div>${magUnlink(html)}
      </section>`).join('\n      ')}
      ${a.memo ? `<aside class="mmemo"><b>지거 메모</b><p>${esc(a.memo)}</p></aside>` : ''}
    </article>
    ${a.cocktails.length ? `<section class="more">
      <div class="sec-h"><h2>함께 보면 좋은 칵테일</h2></div>
      <div class="cards">${a.cocktails.map(id=>card('cocktails', (draft ? R_ALL : R_BY)[id], `${R_ALL[id].ko} 칵테일`)).join('')}</div>
    </section>` : ''}
    <section class="more">
      <div class="sec-h"><h2>더 많은 안주</h2></div>
      <div class="cards">${a.foods.map(id=>card('food', (draft ? F_ALL : F_BY)[id], F_ALL[id].ko)).join('')}</div>
    </section>
    ${others.length ? `<section class="more">
      <div class="sec-h"><h2>다른 매거진 글</h2><a class="prog" href="/magazine/">전체 보기 →</a></div>
      <ul class="mlist">${others.map(magRow).join('')}</ul>
    </section>` : ''}`;
  const org = {'@type':'Organization', name:'지거바', url:SITE+'/'};
  const article = {'@context':'https://schema.org', '@type':'Article', headline:a.h1, description:a.desc, image:[image],
    datePublished:a.date, dateModified:a.updated, author:org, publisher:{...org, logo:{'@type':'ImageObject', url:SITE+'/apple-touch-icon.png'}},
    mainEntityOfPage:SITE+url, keywords:a.keywords.join(', '), inLanguage:'ko'};
  return {url, html:page({url:draft ? null : url, title:a.title, desc:a.desc, image, section:'magazine', body, jsonld:[article, c.list]})};
}
for (const a of MAG_ALL) {
  // 공개된 글은 공개된 레시피만 가리켜야 해요 (예약 글은 예약된 레시피까지 괜찮아요)
  const [RB, FB] = a.date <= TODAY ? [R_BY, F_BY] : [R_ALL, F_ALL];
  for (const id of a.cocktails) if (!RB[id]) throw new Error(`매거진 ${a.id}: 없거나 아직 예약 중인 칵테일 "${id}"`);
  for (const id of a.foods) if (!FB[id]) throw new Error(`매거진 ${a.id}: 없거나 아직 예약 중인 안주 "${id}"`);
  if (a.date <= TODAY) for (const [, html] of a.sections) for (const [, dir, id] of html.matchAll(/href="\/(cocktails|food)\/([a-z0-9-]+)\/"/g))
    if (!(dir === 'cocktails' ? R_BY : F_BY)[id]) throw new Error(`매거진 ${a.id}: 본문 링크가 아직 예약 중인 레시피를 가리켜요 (${dir}/${id})`);
}

const pages = [
  cocktailsIndex(), spiritsIndex(), foodIndex(),
  quizPage(),
  ...D.RECIPES.map(cocktailPage),
  ...D.SPIRITS.map(spiritPage),
  ...D.FOOD.map(foodPage),
  aboutPage(), contactPage(), privacyPage(),
  tastingMyPage(),
  partyIndex(), partyPlanPage(), ...D.PARTIES.map(partyPage),
  magazineIndex(), ...MAG.map(a=>magazinePage(a)),
  // 영문 페이지 (scripts/en.mjs): 한국 술 · 안주를 영어권 검색에 맞춰 쓴 글
  ...buildEnglish({esc, ld, SITE, GA_TAG, AD_TAG, FONT, D, PHOTOS, firstPub,
    hasSm:(dir, id)=>fs.existsSync(path.join(ROOT, 'images', dir, 'sm', id + '.webp'))})
];
/* 수정일: 페이지 내용(<main>)이 바뀐 날을 scripts/modified.json에 기록해요.
   사이트맵 lastmod, 레시피 페이지의 '업데이트' 날짜, 구조화 데이터 dateModified에 써요 */
const MOD_FILE = 'scripts/modified.json';
const modified = fs.existsSync(path.join(ROOT, MOD_FILE)) ? JSON.parse(rd(MOD_FILE)) : {};
let modChanged = false;
for (const p of pages) {
  const main = (p.html.match(/<main>[\s\S]*<\/main>/) || [p.html])[0];
  const h = crypto.createHash('sha1').update(main).digest('hex').slice(0, 16);
  if (!modified[p.url] || modified[p.url].h !== h) { modified[p.url] = {h, d:TODAY}; modChanged = true; }
  const d = modified[p.url].d;
  p.lastmod = d;
  wr(p.url.slice(1) + 'index.html', p.html.replace(/@@MODISO@@/g, d).replace(/@@MOD@@/g, dot(d)));
}
if (modChanged) wr(MOD_FILE, JSON.stringify(Object.fromEntries(Object.entries(modified).sort()), null, 1) + '\n');
const LAST_UPDATE = pages.reduce((m, p)=>p.lastmod > m ? p.lastmod : m, '');
for (const a of MAG_DRAFT) wr(`magazine/${a.id}/index.html`, magazinePage(a, true).html);
if (MAG_DRAFT.length) console.log(`매거진 예약 ${MAG_DRAFT.length}편: ${MAG_DRAFT.map(a=>`${a.id}(${a.date})`).join(', ')}`);

// 카테고리 카드: 사진이 있는 첫 항목을 대표 이미지로 써요
function hubCard(href, dir, list, name, en){
  const item = list.find(x=>PHOTOS[dir].includes(x.id)) || list[0];
  return `<a class="card" href="${href}"><span class="cthumb" style="--liq:${item.liquid||item.color}">${thumb(dir, item, name)}</span>
      ${cardText(en, name)}</a>`;
}
// 없는 주소로 들어왔을 때 보여줄 404 페이지 (Vercel이 /404.html을 자동으로 써요)
wr('404.html', page({url:null, title:'페이지를 찾을 수 없어요 | 지거바', desc:'없는 페이지예요. 칵테일 레시피, 주류 상식, 안주 레시피, 조주기능사 필기로 이동해 보세요.',
  image:`${SITE}/og.jpg`, section:null, jsonld:[], body:`    <section class="hero">
      <span class="eyebrow">404 · Not Found</span>
      <h1>페이지를 찾을 수 없어요</h1>
      <p class="lead">주소가 바뀌었거나 없는 페이지예요. 아래에서 찾으시는 내용을 골라 보세요.</p>
      <div class="ctas"><a class="cta" href="/">지거바 홈으로 →</a></div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>둘러보기</h2></div>
      <div class="cards">
        ${hubCard('/cocktails/', 'cocktails', D.RECIPES, '칵테일 레시피', 'Cocktail Recipes')}
        ${hubCard('/spirits/', 'spirits', D.SPIRITS, '주류 상식', 'Spirits Guide')}
        ${hubCard('/food/', 'food', D.FOOD, '안주 레시피', 'Food Pairing')}
        <a class="card" href="/quiz/"><span class="cthumb qthumb"><span>${QUIZ.length}</span></span>${cardText('Written Exam', '조주기능사 필기')}</a>
      </div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>칵테일 레시피</h2></div>
      <ul class="alllinks">${D.RECIPES.map(x=>`<li><a href="/cocktails/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>
    <section class="more">
      <div class="sec-h"><h2>주류 상식</h2></div>
      <ul class="alllinks">${D.SPIRITS.map(x=>`<li><a href="/spirits/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>
    <section class="more">
      <div class="sec-h"><h2>안주 레시피</h2></div>
      <ul class="alllinks">${D.FOOD.map(x=>`<li><a href="/food/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul>
    </section>`}));

// 데이터에서 지운 항목의 페이지 정리
for (const [dir, list] of [['cocktails', D.RECIPES], ['spirits', D.SPIRITS], ['food', D.FOOD]]) {
  const keep = new Set(list.map(x=>x.id));
  for (const d of fs.readdirSync(path.join(ROOT, dir))) {
    if (!keep.has(d) && fs.existsSync(path.join(ROOT, dir, d, 'index.html'))) fs.rmSync(path.join(ROOT, dir, d), {recursive:true});
  }
}

wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[['/', LAST_UPDATE], ['/tasting/', ''], ...pages.map(p=>[p.url, p.lastmod])].map(([u, d])=>`  <url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
// RSS (네이버 서치어드바이저용): 페이지마다 처음 게시된 날짜를 scripts/published.json에 기록해 두고 최신순으로 내보내요
const feedPages = pages.filter(p=>/^\/(cocktails|spirits|food|party|magazine)\/[^/]+\/$|^\/quiz\/$/.test(p.url));
for (const p of feedPages) if (!published[p.url]) { published[p.url] = firstAdded(p.url.slice(1) + 'index.html') || new Date().toISOString(); pubChanged = true; }
if (pubChanged) wr(PUB_FILE, JSON.stringify(Object.fromEntries(Object.entries(published).sort()), null, 1) + '\n');
const pick = (h, re) => (h.match(re) || [, ''])[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const items = feedPages.map(p=>({url:p.url, date:published[p.url], title:pick(p.html, /<title>([^<]*)<\/title>/).replace(/ \| 지거바$/, ''), desc:pick(p.html, /<meta name="description" content="([^"]*)"/)}))
  .sort((a, b)=>b.date.localeCompare(a.date) || a.url.localeCompare(b.url));
const x = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
wr('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>지거바 | 칵테일 레시피 · 안주 · 조주기능사</title>
  <link>${SITE}/</link>
  <description>평범한 오늘을 작은 파티로. 홈칵테일 · 안주 · 홈파티 아이디어와 조주기능사 실기 · 필기 레시피</description>
  <language>ko</language>
  <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
  <lastBuildDate>${new Date(items[0].date).toUTCString()}</lastBuildDate>
${items.map(i=>`  <item>
    <title>${x(i.title)}</title>
    <link>${SITE}${i.url}</link>
    <guid isPermaLink="true">${SITE}${i.url}</guid>
    <description>${x(i.desc)}</description>
    <pubDate>${new Date(i.date).toUTCString()}</pubDate>
  </item>`).join('\n')}
</channel>
</rss>
`);

wr('robots.txt', `User-agent: *\nAllow: /\nDisallow: /tasting/admin/\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\nSitemap: ${SITE}/sitemap-tasting.xml\n`);

// index.html 하단: 검색엔진이 따라갈 수 있는 전체 페이지 링크
const links = `<!-- build:links (scripts/build.mjs가 자동으로 만들어요) -->
  <nav class="sitelinks" aria-label="전체 페이지">
    <div><h2><a href="/cocktails/">칵테일 레시피</a></h2><ul>${D.RECIPES.map(x=>`<li><a href="/cocktails/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul></div>
    <div><h2><a href="/spirits/">주류 상식</a></h2><ul>${D.SPIRITS.map(x=>`<li><a href="/spirits/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul></div>
    <div><h2><a href="/food/">안주 레시피</a></h2><ul>${D.FOOD.map(x=>`<li><a href="/food/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul></div>
    <div><h2><a href="/party/">홈파티 아이디어</a></h2><ul>${D.PARTIES.map(x=>`<li><a href="/party/${x.id}/">${esc(x.ko)}</a></li>`).join('')}</ul></div>
    <div><h2><a href="/magazine/">매거진</a></h2><ul>${MAG.map(x=>`<li><a href="/magazine/${x.id}/">${esc(x.h1)}</a></li>`).join('')}</ul></div>
    <div><h2>조주기능사</h2><ul><li><a href="/quiz/">필기 예상문제 ${QUIZ.length}개와 해설</a></li></ul></div>
    <div><h2><a href="/tasting/">테이스팅 노트</a></h2><ul><li><a href="/tasting/">마셔 본 술 평점과 리뷰</a></li><li><a href="/tasting/my/">나의 술 기록장</a></li></ul></div>
    <div lang="en"><h2><a href="/en/">English</a></h2><ul>${pages.filter(p=>p.url.startsWith('/en/') && p.url !== '/en/').map(p=>`<li><a href="${p.url}">${esc(pick(p.html, /<title>([^<]*)<\/title>/).replace(/ \| Jigger$/, '').split(':')[0])}</a></li>`).join('')}</ul></div>
    <div><h2>지거바</h2><ul><li><a href="/about/">소개</a></li><li><a href="/contact/">문의하기</a></li><li><a href="/privacy/">개인정보처리방침</a></li></ul></div>
  </nav>
  <!-- /build:links -->`;
const re = /<!-- build:links[\s\S]*?<!-- \/build:links -->/;
if (!re.test(html)) throw new Error('index.html에 build:links 자리 표시가 없어요');

// 홈 구조화 데이터: 사이트(WebSite)와 운영 주체(Organization). 설명은 홈의 meta description과 같게 맞춰요.
// 홈 검색은 주소(?q=)로 동작하지 않아서 SearchAction은 넣지 않아요.
// 홈 문구 속 레시피 개수는 데이터에 맞춰 자동으로 고쳐요 (레시피를 추가해도 숫자가 옛날 값으로 남지 않게)
const homeSynced = html
  .replace(/홈칵테일 \d+가지와 안주 \d+가지/g, `홈칵테일 ${D.RECIPES.length}가지와 안주 ${D.FOOD.length}가지`)
  .replace(/칵테일 \d+가지는 잔 수에/g, `칵테일 ${D.RECIPES.length}가지는 잔 수에`)
  .replace(/(<span id="mastCount">)\d+ drinks/, `$1${D.RECIPES.length} drinks`);
const homeDesc = (homeSynced.match(/<meta name="description" content="([^"]*)">/) || [])[1];
if (!homeDesc) throw new Error('index.html에 meta description이 없어요');
const homeLd = {'@context':'https://schema.org', '@graph':[
  {'@type':'WebSite', '@id':`${SITE}/#website`, url:`${SITE}/`, name:'지거바', alternateName:'Jigger', description:homeDesc, inLanguage:'ko-KR',
    publisher:{'@id':`${SITE}/#organization`}},
  {'@type':'Organization', '@id':`${SITE}/#organization`, name:'지거바', alternateName:'Jigger', url:`${SITE}/`,
    logo:`${SITE}/apple-touch-icon.png`, email:CONTACT.email, sameAs:['https://www.instagram.com/jiggerbarlog/']}
]};
const jsonld = `<!-- build:jsonld (scripts/build.mjs가 자동으로 만들어요) -->
<script type="application/ld+json">${JSON.stringify(homeLd).replace(/</g, '\\u003c')}</script>
<!-- /build:jsonld -->`;
const reLd = /<!-- build:jsonld[\s\S]*?<!-- \/build:jsonld -->/;
if (!reLd.test(html)) throw new Error('index.html에 build:jsonld 자리 표시가 없어요');
// 이번 주 지거바: 최신 매거진 2편 · 가장 최근에 추가한 칵테일 · 가장 최근 번호의 안주 + 시즌 D-day + 숫자 요약
// 시즌 날짜는 해마다 바꿔 주세요 (수능 · 설 · 추석은 매년 달라요). 링크가 아직 공개 전이면 대신 fallback으로 가요
const SEASONS = [
  ['2026-10-31', '할로윈', '/magazine/halloween-party/', '할로윈 홈파티 보기'],
  ['2026-11-19', '보졸레 누보 출시', '/magazine/beaujolais-nouveau/', '맛있게 마시는 법'],
  ['2026-11-19', '수능', '/magazine/suneung-party/', '수능 끝 홈파티', '/magazine/mocktail-party/'],
  ['2026-12-25', '크리스마스', '/magazine/christmas-cocktails/', '크리스마스 칵테일', '/party/holiday/'],
  ['2026-12-31', '송년회', '/magazine/year-end-party/', '송년회 홈파티 준비', '/party/holiday/'],
  ['2027-02-14', '발렌타인데이', '/party/anniversary/', '기념일 디너 준비']
];
const liveUrl = u => !u.startsWith('/magazine/') || u === '/magazine/' || MAG_LIVE.has(u.split('/')[2]);
const seasons = SEASONS.filter(([d])=>d >= TODAY).map(([d, name, u, label, fb])=>({d, name, u:liveUrl(u) ? u : fb, label})).filter(x=>x.u);
const dleft = d => Math.round((new Date(d) - new Date(TODAY)) / 864e5);
const fthumb = (dir, item) => PHOTOS[dir].includes(item.id)
  ? `<img src="/images/${dir}/${fs.existsSync(path.join(ROOT, 'images', dir, 'sm', item.id + '.webp')) ? 'sm/' : ''}${item.id}.webp" alt="" width="64" height="64" loading="lazy" decoding="async">`
  : `<span class="fsvg">${dir === 'food' ? D.plateSVG(item, 'fr' + item.id) : D.glassSVG(item, 'fr' + item.id)}</span>`;
const magNew = [...MAG].sort((a, b)=>b.date.localeCompare(a.date)).slice(0, 2);
const newCk = RECIPES_NEW.find(r=>r.added) || RECIPES_NEW[0], newFood = FOOD_NEW[0];
const contentDates = Object.values(published).map(v=>v.slice(0, 10)).concat(MAG.map(a=>a.updated || a.date)).filter(d=>d <= TODAY).sort();
const lastContent = contentDates[contentDates.length - 1] || TODAY;
const [, lm, lday] = lastContent.split('-').map(Number);
const fresh = `<!-- build:fresh (scripts/build.mjs가 자동으로 만들어요) -->
    <section class="fresh" aria-labelledby="freshH">
      <div class="fresh-h"><h2 id="freshH">이번 주 지거바</h2><p class="fstats">칵테일 <b>${D.RECIPES.length}</b> · 안주 <b>${D.FOOD.length}</b> · 매거진 <b>${MAG.length}</b> · 마지막 업데이트 <time datetime="${lastContent}">${lm}월 ${lday}일</time></p></div>
      <div class="fresh-row">
        ${magNew.map(a=>`<a class="fcard" href="/magazine/${a.id}/"><img src="${magImg(a.cover, true)}" alt="" width="64" height="64" loading="lazy" decoding="async"><span><span class="flabel">Magazine · ${dot(a.date).slice(5)}</span><b>${esc(a.h1)}</b></span></a>`).join('\n        ')}
        <a class="fcard" href="/cocktails/${newCk.id}/">${fthumb('cocktails', newCk)}<span><span class="flabel">${newCk.added ? `New Recipe · ${dot(newCk.added).slice(5)}` : 'Cocktail'}</span><b>${esc(newCk.ko)}</b></span></a>
        <a class="fcard" href="/food/${newFood.id}/">${fthumb('food', newFood)}<span><span class="flabel">Jigger Bites · ${newFood.noLabel}</span><b>${esc(newFood.ko)}</b></span></a>
      </div>
      ${seasons.length ? `<p class="dday" id="dday">${seasons.map((x, i)=>`<a href="${x.u}" data-date="${x.d}"${i > 1 ? ' hidden' : ''}><b class="dn">D-${dleft(x.d) || 'DAY'}</b><span>${esc(x.name)} · ${esc(x.label)} →</span></a>`).join('')}</p>
      <script>
      /* 시즌 D-day를 오늘 날짜로 다시 세고, 지난 날짜는 숨겨서 가까운 두 개만 보여줘요 */
      (function(){
        var now = new Date(); now.setHours(0,0,0,0); var shown = 0;
        document.querySelectorAll('#dday a').forEach(function(a){
          var p = a.getAttribute('data-date').split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]), n = Math.round((d - now) / 864e5);
          a.hidden = n < 0 || shown >= 2; if (a.hidden) return;
          shown++; a.querySelector('.dn').textContent = n === 0 ? 'D-DAY' : 'D-' + n;
        });
      })();
      </script>` : ''}
    </section>
    <!-- /build:fresh -->`;
const reFresh = /<!-- build:fresh[\s\S]*?<!-- \/build:fresh -->/;
if (!reFresh.test(homeSynced)) throw new Error('index.html에 build:fresh 자리 표시가 없어요');
const next = homeSynced.replace(re, links).replace(reLd, jsonld).replace(reFresh, fresh);
if (next !== html) { wr('index.html', next); console.log('updated index.html links'); }
console.log(`built ${pages.length} pages + sitemap.xml`);
// 네이버 권장 길이(제목 40자 · 설명 80자) 넘는 페이지 알림
for (const p of pages) {
  const t = pick(p.html, /<title>([^<]*)<\/title>/), d = pick(p.html, /<meta name="description" content="([^"]*)"/);
  if (p.url.startsWith('/en/')) { if (t.length > 65 || d.length > 160) console.warn(`⚠ 길이 초과 ${p.url}: 제목 ${t.length}자, 설명 ${d.length}자 (영문 기준 65 · 160)`); continue; }
  if (t.length > TITLE_MAX || d.length > DESC_MAX) console.warn(`⚠ 길이 초과 ${p.url}: 제목 ${t.length}자, 설명 ${d.length}자`);
}
