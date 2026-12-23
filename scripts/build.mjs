// data/*.json -> dist/ (첫 화면을 실제 순위로 미리 그린 정적 사이트)
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { CATS, typeOf, isSolid, preset, alternatives, toItem, encodeItems, itemUrl, catUrl, LIMIT } from '../src/core.js';
import { esc, icon, resultView, tabsView, listView, checklistView, barView, rulesView, pageMeta } from '../src/view.js';

const J = async (f) => JSON.parse(await readFile(f, 'utf8'));
const [raw, sz, rules, cfg] = await Promise.all(['data/rankings.json', 'data/sizes.json', 'data/rules.json', 'site.config.json'].map(J));
const SITE = (process.env.SITE_URL || cfg.siteUrl).replace(/\/$/, '');

const data = { week: raw.week, sizesCheckedAt: sz.checkedAt, categories: CATS.map((c) => {
  const src = raw.categories.find((x) => x.id === c.id);
  if (!src?.items?.length) throw new Error(`${c.key} 순위가 비어 있어요. 빌드를 멈춥니다.`);
  return { id: c.id, items: src.items.map((i) => {
    const m = i.name.match(/(\d+)\s?ml\b/i);
    const sizes = sz.sizes[i.slug] || (m ? [{ ml: +m[1], src: '제품명 표기', url: catUrl(c) }] : undefined);
    return { id: i.uid.slice(0, 8), slug: i.slug, name: i.name, rank: i.rank, type: typeOf(i.name, c.id), ...(isSolid(i.name) ? { solid: true } : {}), ...(sizes ? { sizes } : {}) };
  }) };
}) };
const ids = new Map();
for (const c of data.categories) for (const i of c.items) { if (ids.has(i.id) && ids.get(i.id) !== i.slug) throw new Error('짧은 제품 ID가 겹쳐요: ' + i.id); ids.set(i.id, i.slug); }

const head = ({ title, desc, path, og, root, cat, ld }) => `<!DOCTYPE html>
<html lang="ko" data-root="${root}"${cat ? ` data-cat="${cat}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="공항 보안검색대 통과할까?"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}/${path}"><meta property="og:image" content="${SITE}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e9eceb"><link rel="icon" href="${root}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${root}style.css">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>`;
const footer = (root) => `<footer><nav aria-label="카테고리별 순위">${CATS.map((c) => `<a href="${root}c/${c.id}/">${c.label} 기내 반입</a>`).join('')}</nav><p>제품 순위 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a> · 측정 주: ${data.week} 주차 · 제품 용량 확인일: ${sz.checkedAt}</p><p>공항이나 항공사의 공식 서비스가 아니에요. 최종 판단은 현장 보안 검색 요원이 하고, 경유지나 도착 국가의 규정은 다를 수 있어요. 순위는 AI 답변에서 언급된 정도이고 제품 보증이 아니에요.</p></footer>`;

function appPage({ cat, root, path, og, main }) {
  const st = { cat, q: '', trip: 'intl', items: preset(data), done: [], demo: true };
  const m = main ? { title: 'AI 추천템, 공항 보안검색대 통과할까? 기내 액체 100ml·1L 지퍼백 계산기', desc: `AI가 추천한 화장품 순위(${data.week} 주차)에서 여행 파우치를 싸 보세요. 100ml 초과 제품, 1L 지퍼백 용량, 보조배터리 Wh를 바로 판정해요.` } : pageMeta(st, data);
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'AI 추천템, 공항 보안검색대 통과할까?', url: `${SITE}/${path}`, applicationCategory: 'TravelApplication', operatingSystem: 'Web', inLanguage: 'ko', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } };
  return `${head({ ...m, path, og, root, cat, ld })}<body><div class="wrap"><header><h1>AI 추천템, 공항&nbsp;보안검색대 통과할까?</h1><p>AI가 추천한 제품으로 여행 파우치를 싸 보세요. 액체 100ml와 1L 지퍼백 기준으로 바로 확인해 드려요.</p><p class="week">측정 주: ${data.week} 주차 · 출처 <a href="${catUrl(CATS.find((c) => c.id === cat))}" target="_blank" rel="noopener">GenRank.com</a></p>
<fieldset class="trip"><legend hidden>노선</legend><label><input type="radio" name="trip" value="intl" checked><span>한국 출발 국제선</span></label><label><input type="radio" name="trip" value="dom"><span>국내선</span></label></fieldset></header>
<main class="app"><div id="left"><div class="in-sticky"><section id="result" aria-label="판정 결과">${resultView(st, data)}</section>
<section id="listing"><h2>출국 전 패킹 체크리스트</h2><div id="checklist">${checklistView(st, data.week)}</div></section></div></div>
<section id="pick"><h2>AI 추천 순위에서 담기</h2><p>용량을 누르면 지퍼백에 들어가요. 빨간 용량은 100ml를 넘어요.</p>
<form id="search" role="search">${icon('search')}<input id="q" type="search" placeholder="제품 이름 검색" aria-label="제품 이름 검색" maxlength="40" autocomplete="off"></form>
<nav id="tabs" aria-label="카테고리">${tabsView(st)}</nav><div id="list">${listView(st, data)}</div>
<div class="forms"><form id="direct"><h3>순위에 없는 제품 담기</h3><div class="row"><label>이름<input id="dn" maxlength="40" placeholder="쓰던 헤어 에센스"></label><label class="s">용량(ml)<input id="dml" type="number" inputmode="decimal" min="1" max="5000" placeholder="120"></label><button class="btn">담기</button></div></form>
<form id="battery"><h3>보조배터리 담기</h3><div class="row"><label>용량<input id="bv" type="number" inputmode="decimal" min="1" placeholder="20000"></label><label class="s">단위<select id="bu"><option value="mah">mAh</option><option value="wh">Wh</option></select></label><button class="btn">담기</button></div><p class="hint" id="bw" aria-live="polite">라벨에 적힌 숫자를 넣어 주세요.</p><p class="hint">mAh는 3.7V 기준으로 바꿔 계산해요. 라벨에 Wh가 있으면 Wh로 넣는 게 정확해요.</p></form></div></section>
<section id="rules"><h2>판정에 쓴 규정</h2><div class="rules">${rulesView(rules)}</div></section></main>${footer(root)}</div><div id="bar">${barView(st)}</div><div id="toast" role="status" aria-live="polite"></div><noscript><p class="wrap">제품을 담아 판정하려면 자바스크립트를 켜 주세요.</p></noscript><script type="module" src="${root}app.js"></script></body></html>`;
}

function itemPage(x, c, all) {
  const root = '../../', path = `p/${x.id}/`; const s = x.sizes; const ok = s.filter((v) => v.ml <= LIMIT.container), bad = s.filter((v) => v.ml > LIMIT.container);
  const verdict = !bad.length ? '100ml 이하라 기내에 들고 탈 수 있어요' : !ok.length ? '100ml를 넘어서 기내 반입이 안 돼요' : '용량에 따라 달라요';
  const title = `${x.name} 기내 반입 되나요? (${s.map((v) => `${v.ml}ml`).join(', ')})`;
  const desc = `${x.name}: ${verdict}. 한국 출발 국제선 액체류 100ml, 1L 지퍼백 기준이에요. AI 추천 ${c.label} ${x.rank}위, ${data.week} 주차 측정.`;
  const big = toItem(x, c.id, (bad[0] || s[0]).ml); const alts = bad.length ? alternatives(big, data, [], 3) : [];
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `${x.name} 기내 반입 되나요?`, acceptedAnswer: { '@type': 'Answer', text: `${verdict}. 용기 하나가 100ml 이하이고 1L 투명 지퍼백 1개에 담겨야 해요.` } }] };
  return `${head({ title, desc, path, og: c.id, root, ld })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="${root}c/${c.id}/">${c.label} 순위로</a><h1>${esc(x.name)}, 기내 반입 되나요?</h1></header><main><p class="${ok.length ? 'big-ok' : 'big-no'}">${verdict}</p><p>한국에서 출발하는 국제선 기준이에요. 남은 양이 아니라 용기에 적힌 용량으로 봐요.</p>
<table><thead><tr><th>용량</th><th>기내</th><th>용량 출처</th></tr></thead><tbody>${s.map((v) => `<tr><td>${v.ml}ml</td><td>${v.ml <= 100 ? '가능 (1L 지퍼백에)' : '불가 (위탁으로)'}</td><td><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.src)}</a></td></tr>`).join('')}</tbody></table>
<a class="btn main cta" href="${root}?cat=${c.id}&amp;items=${encodeItems([toItem(x, c.id, s[0].ml)])}">이 제품으로 파우치 싸기</a>
${alts.length ? `<h2>100ml 이하 대안</h2>${alts.map((a) => `<div class="alt"><div><span class="why">${a.why}</span><b>${a.item.rank}위 ${esc(a.item.name)}</b><small>${a.size.ml}ml · <a href="${esc(itemUrl(a.item))}" target="_blank" rel="noopener">GenRank</a> · 측정 주: ${data.week} 주차</small></div></div>`).join('')}` : ''}
<h2>AI 추천 순위</h2><p>${c.label} ${x.rank}위. 측정 주: ${data.week} 주차, 출처 <a href="${esc(itemUrl(x))}" target="_blank" rel="noopener">GenRank.com</a></p><h2>적용한 규정</h2><p>${rules.items[0].body}</p><p class="meta"><a href="${rules.items[0].url}" target="_blank" rel="noopener">${rules.items[0].source}</a> · ${rules.items[0].date}</p></main>${footer(root)}</div></body></html>`;
}

const out = async (p, s) => { await mkdir(`dist/${p}`.replace(/\/[^/]*$/, ''), { recursive: true }); await writeFile(`dist/${p}`, s); };
await rm('dist', { recursive: true, force: true }); await mkdir('dist');
for (const f of ['core.js', 'view.js', 'app.js', 'style.css', 'icon.svg']) await cp(`src/${f}`, `dist/${f}`);
await cp('src/og', 'dist/og', { recursive: true });
await out('data/app.json', JSON.stringify(data));
const paths = [''];
await out('index.html', appPage({ cat: 'suncare', root: './', path: '', og: 'main', main: true }));
for (const c of CATS) { await out(`c/${c.id}/index.html`, appPage({ cat: c.id, root: '../../', path: `c/${c.id}/`, og: c.id })); paths.push(`c/${c.id}/`); }
const seen = new Set();
for (const cd of data.categories) for (const x of cd.items) if (x.sizes && x.type && !seen.has(x.id)) { seen.add(x.id); await out(`p/${x.id}/index.html`, itemPage(x, CATS.find((c) => c.id === cd.id))); paths.push(`p/${x.id}/`); }
await out('404.html', `${head({ title: '페이지를 찾을 수 없어요 | 공항 보안검색대 통과할까?', desc: '주소가 바뀌었거나 이번 주 순위에서 빠진 제품이에요.', path: '404.html', og: 'main', root: `${SITE}/` })}<body class="doc"><div class="wrap"><header><h1>페이지를 찾을 수 없어요</h1><p>주소가 바뀌었거나 이번 주 순위에서 빠진 제품이에요.</p><a class="btn main cta" href="${SITE}/">파우치 싸러 가기</a></header></div></body></html>`);
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>`);
await out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
// 한 파일 미리보기: 서버 없이 열어 볼 수 있다
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const js = strip(await readFile('src/core.js', 'utf8')) + strip(await readFile('src/view.js', 'utf8')) + strip(await readFile('src/app.js', 'utf8'));
const page = (await readFile('dist/index.html', 'utf8')).replace('<link rel="stylesheet" href="./style.css">', () => `<style>${''}__CSS__</style>`).replace('<script type="module" src="./app.js"></script>', () => `<script>window.__DATA__=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script type="module">${js}</script>`);
await mkdir('preview', { recursive: true });
const css = await readFile('src/style.css', 'utf8');
await writeFile('preview/preview.html', page.replace('__CSS__', () => css));
console.log(`완료: ${paths.length}개 페이지, 측정 주 ${data.week}, 용량 확인 제품 ${seen.size}개`);
