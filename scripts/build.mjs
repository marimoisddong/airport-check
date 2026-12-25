// data/*.json -> dist/ (첫 화면을 실제 순위로 미리 그린 정적 사이트)
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { CATS, preset, alternatives, riskList, brandList, brandOf, brandUrl, demoBuys, ROUTES, SLOTS, DAYS, USE, perDay, move, TYPE_LABEL, firstPass, toItem, encodeItems, itemUrl, catUrl, LIMIT } from '../src/core.js';
import { shape } from './data.mjs';
import { QUESTIONS } from './questions.mjs';
import { heroView, optsLine, peopleCtl, weekNews, newsList, stageView, packView, planView, sizeFrom, esc, icon, factView, statsView, riskView, riskRows, resultView, tabsView, listView, checklistView, barView, rulesView, pageMeta, passInfo, roundView, BUY_CHIPS } from '../src/view.js';

const J = async (f) => JSON.parse(await readFile(f, 'utf8'));
const [raw, sz, rules, cfg, answers] = await Promise.all(['data/rankings.json', 'data/sizes.json', 'data/rules.json', 'site.config.json', 'data/answers.json'].map(J));
const SITE = (process.env.SITE_URL || cfg.siteUrl).replace(/\/$/, '');

const data = shape(raw, sz, answers);
const ids = new Map();
for (const c of data.categories) for (const i of c.items) { if (ids.has(i.id) && ids.get(i.id) !== i.slug) throw new Error('짧은 제품 ID가 겹쳐요: ' + i.id); ids.set(i.id, i.slug); }

const head = ({ title, desc, path, og, root, cat, ld }) => `<!DOCTYPE html>
<html lang="ko" data-root="${root}"${cat ? ` data-cat="${cat}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="공항 보안검색대 통과할까?"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}/${path}"><meta property="og:image" content="${SITE}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e9eceb"><link rel="manifest" href="${root}manifest.webmanifest"><link rel="apple-touch-icon" href="${root}icon-192.png"><link rel="icon" href="${root}icon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="이번 주 검색대 소식" href="${root}feed.xml"><link rel="stylesheet" href="${root}style.css">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>`;
const brands = brandList(data);
const footer = (root) => `<footer><nav aria-label="카테고리별 순위">${CATS.map((c) => `<a href="${root}c/${c.id}/">${c.label} 기내 반입</a>`).join('')}<a href="${root}risk/">걸리는 용량이 있는 제품</a><a href="${root}brand/">브랜드별 기내 반입</a><a href="${root}q/">자주 묻는 질문</a><a href="${root}week/">이번 주 소식</a></nav><p>제품 순위 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a> · 측정 주: ${data.week} 주차 · 제품 용량 확인일: ${sz.checkedAt}</p><p>순위와 답변 집계는 매주 월·화 오전에 GenRank API로 다시 받아요.</p><p>공항이나 항공사의 공식 서비스가 아니에요. 최종 판단은 현장 보안 검색 요원이 하고, 경유지나 도착 국가의 규정은 다를 수 있어요. 순위는 AI 답변에서 언급된 정도이고 제품 보증이 아니에요.</p></footer>`;

const find = firstPass(data);
function appPage({ cat, root, path, og, main }) {
  const st = { cat, q: '', trip: 'intl', leg: 'out', buys: demoBuys(), items: preset(data), done: [], demo: 'rank', anim: 0, days: DAYS.start, people: 1, slots: [...SLOTS], use: {} };
  const m = main ? { title: 'AI 추천템, 공항 보안검색대 통과할까? AI 추천의 기내 반입 맹점 분석기', desc: `${find ? `들고 탈 ${TYPE_LABEL[find.slot]}를 찾으려면 AI 추천 ${CATS.find((c) => c.id === find.cat).label} ${find.item.rank}위까지 내려가야 해요(${data.week} 주차). ` : ''}AI가 추천한 글을 붙여 넣으면 공항에서 압수당할 뻔한 예상 손실, AI가 용량을 빠뜨린 비율, 검색대 실패율을 계산해요.` } : pageMeta(st, data);
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'AI 추천템, 공항 보안검색대 통과할까?', url: `${SITE}/${path}`, applicationCategory: 'TravelApplication', operatingSystem: 'Web', inLanguage: 'ko', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } };
  return `${head({ ...m, path, og, root, cat, ld })}<body><a class="skip" href="#stage">판정으로 바로 가기</a><div class="wrap"><header><div class="top"><h1>${main ? 'AI 추천템, 공항&nbsp;보안검색대 통과할까?' : `AI 추천 ${CATS.find((c) => c.id === cat).label}, 기내에 들고 탈 수 있을까?`}</h1><nav id="views" aria-label="화면"><button type="button" data-act="view" data-view="bag" aria-pressed="true">내 파우치</button><button type="button" data-act="view" data-view="pick" aria-pressed="false">순위로 담기</button><button type="button" data-act="view" data-view="why" aria-pressed="false">데이터와 규정</button></nav></div>
<section id="hero" aria-label="이번 주 맹점">${heroView(data)}</section>
<div class="ask"><form id="quick"><h2><label for="qi">내가 받은 AI 추천 글은요?</label></h2><textarea id="qi" rows="3" maxlength="12000" placeholder="AI가 추천한 글을 통째로 붙여 넣으세요" autocomplete="off"></textarea><button class="btn main full">판정하기</button><p class="hint">글은 이 기기 안에서만 읽어요. <button type="button" class="text" data-act="sample">예시 글로 해 보기</button></p></form><div id="qa" aria-live="polite"></div></div>
<section id="stage" aria-label="판정 결과">${stageView(st)}</section>
<details id="opts"><summary>노선·인원 바꾸기 <span id="optsnow">${optsLine(st)}</span></summary><section id="pass" aria-label="노선 고르기"><fieldset class="legs"><legend class="sr">가는 편과 오는 편</legend><label><input type="radio" name="leg" value="out" checked><span>가는 편</span></label><label><input type="radio" name="leg" value="back"><span>오는 편</span></label></fieldset><div id="passinfo" aria-live="polite">${passInfo(st)}</div><fieldset class="trip"><legend class="sr">노선</legend>${Object.entries(ROUTES).map(([k, v]) => `<label><input type="radio" name="trip" value="${k}"${k === 'intl' ? ' checked' : ''}><span>${v.name}</span></label>`).join('')}</fieldset><div id="people">${peopleCtl(st)}</div></section><h3>다른 예시 보기</h3><div class="ex" role="group" aria-label="눌러 볼 예시"><button type="button" data-act="ex" data-ex="rank" aria-pressed="true">순위 위 5개</button><button type="button" data-act="ex" data-ex="full" aria-pressed="false">욕심껏 가득</button><button type="button" data-act="ex" data-ex="back" aria-pressed="false">면세점 위스키</button></div></details></header>
<main class="app"><div id="left"><div class="in-sticky"><section id="buys" hidden><h2>현지에서 산 것</h2><p>오는 편은 현지 공항에서 새로 검사해요. 산 곳에 따라 결과가 달라져요.</p><fieldset class="trip two"><legend class="sr">산 곳</legend><label><input type="radio" name="buyat" value="city" checked><span>시내·마트</span></label><label><input type="radio" name="buyat" value="air"><span>공항 면세점</span></label></fieldset><div class="chips">${BUY_CHIPS.map(([n, ml]) => `<button type="button" class="chip" data-act="buy" data-name="${n}" data-ml="${ml}">${n} ${ml}ml</button>`).join('')}</div><form id="buyform"><div class="row"><label>다른 것<input id="bn" maxlength="40" placeholder="샴푸"></label><label class="s">용량(ml)<input id="bml" type="number" inputmode="decimal" min="1" max="5000" placeholder="300"></label><button class="btn">담기</button></div></form><div id="buylist"></div><label class="via"><input id="via" type="checkbox"><span>중간에 갈아타요<small>밀봉 면세품은 갈아타는 공항에서 다시 검사해요</small></span></label></section><section id="result" aria-label="이유와 할 일">${resultView(st, data)}</section><section id="pack" aria-label="완성본">${packView(st, data)}</section>
<section id="listing"><h2 id="listtitle">출국 전 패킹 체크리스트</h2><div id="checklist">${checklistView(st, data.week, data)}</div><div class="fly"><h3>${icon("bell")}출국 전날 밤에 다시 알려 드릴까요?</h3><div class="row"><label>출국일<input id="date" type="date"></label><button type="button" class="btn" data-act="ics">캘린더에 담기</button></div><p class="hint" id="dday" aria-live="polite">날짜를 넣으면 전날 밤 9시 알림을 캘린더에 담을 수 있어요.</p><div id="eve"></div></div></section></div></div>
<section id="plan" aria-label="순위로 파우치 짜기">${planView(st, data)}</section>
<section id="round">${roundView()}</section><section id="pick"><h2>AI 추천 순위에서 담기</h2><p>용량을 누르면 지퍼백에 들어가요. 빨간 용량은 100ml를 넘어요.</p>
<form id="search" role="search">${icon('search')}<input id="q" type="search" placeholder="제품 이름 검색" aria-label="제품 이름 검색" maxlength="40" autocomplete="off"></form>
<nav id="tabs" aria-label="카테고리">${tabsView(st)}</nav><div id="list">${listView(st, data)}</div>
<details class="more" id="extra"><summary>순위에 없는 제품, 보조배터리, 가루 담기</summary><div class="forms"><form id="direct"><h3>순위에 없는 제품 담기</h3><div class="row"><label>이름<input id="dn" maxlength="40" placeholder="쓰던 헤어 에센스"></label><label class="s">용량(ml)<input id="dml" type="number" inputmode="decimal" min="1" max="5000" placeholder="120"></label><button class="btn">담기</button></div></form>
<form id="battery"><h3>보조배터리 담기</h3><div class="row"><label>용량<input id="bv" type="number" inputmode="decimal" min="1" placeholder="20000"></label><label class="s">단위<select id="bu"><option value="mah">mAh</option><option value="wh">Wh</option></select></label><button class="btn">담기</button></div><p class="hint" id="bw" aria-live="polite">라벨에 적힌 숫자를 넣어 주세요.</p><p class="hint">mAh는 3.7V 기준으로 바꿔 계산해요. 라벨에 Wh가 있으면 Wh로 넣는 게 정확해요.</p></form>
<form id="powder"><h3>가루 제품 담기</h3><div class="row"><label>이름<input id="pn" maxlength="40" placeholder="단백질 파우더"></label><label class="s">양(g)<input id="pg" type="number" inputmode="decimal" min="1" max="5000" placeholder="400"></label><button class="btn">담기</button></div><p class="hint">미국행과 호주행에서만 350ml(약 350g) 제한이 있어요.</p></form></div></details></section>
<section id="fact" aria-label="데이터에서 찾은 사실">${factView(data)}</section><section id="stats">${statsView(data)}<div class="act"><button type="button" class="btn" data-act="ask">${icon("ask")}기내용으로 AI에게 다시 물을 질문 복사</button></div></section><section id="risk">${riskView(data)}</section><section id="rules"><h2>판정에 쓴 규정</h2><p class="meta">인천국제공항 안내 기준 · ${rules.checkedAt} 확인</p><details class="more"><summary>규정과 출처 모두 보기</summary><div class="rules">${rulesView(rules)}</div></details></section>${main ? siteMap() : ''}</main>${footer(root)}</div><div id="bar">${barView(st)}</div><div id="toast" role="status" aria-live="polite"></div><noscript><p class="wrap">제품을 담아 판정하려면 자바스크립트를 켜 주세요.</p></noscript><script type="module" src="${root}app.js"></script></body></html>`;
}

// 제품마다 다른 내용: 들고 탈 용량으로 며칠 쓰는지, 같은 종류에서 순위가 가까운 통과 제품
function lasting(x, s) {
  const d = perDay(x.type); const fit = s.filter((v) => v.ml <= LIMIT.container); if (!d) return '';
  const row = (ml, t) => `<tr><td>${ml}ml${t}</td><td>약 ${Math.floor(ml / d)}일</td></tr>`;
  return `<h2>들고 타면 며칠 쓰나요?</h2><table><thead><tr><th>들고 탈 양</th><th>쓸 수 있는 날</th></tr></thead><tbody>${fit.length ? fit.map((v) => row(v.ml, '')).join('') : [30, 50, 100].map((v) => row(v, ' 공병에 덜면')).join('')}</tbody></table><p class="hint">${TYPE_LABEL[x.type]} 하루 ${d}ml 기준이에요. ${USE[x.type].src ? `${USE[x.type].how}, 근거 <a href="${USE[x.type].url}" target="_blank" rel="noopener">${USE[x.type].src}</a>.` : '공식 기준이 없어 우리가 잡은 어림값이에요.'}</p>`;
}
function neighbors(x, c) {
  const l = products.filter(([y, k]) => k.id === c.id && y.type === x.type && y.id !== x.id && y.sizes.some((v) => v.ml <= LIMIT.container)).sort((a, b) => Math.abs(a[0].rank - x.rank) - Math.abs(b[0].rank - x.rank)).slice(0, 3).sort((a, b) => a[0].rank - b[0].rank);
  return l.length ? `<h2>순위가 가까운 통과 ${TYPE_LABEL[x.type]}</h2><ul class="links one">${l.map(([y]) => `<li><a href="../${y.id}/">${y.rank}위 ${esc(y.name)}, ${Math.max(...y.sizes.filter((v) => v.ml <= LIMIT.container).map((v) => v.ml))}ml</a></li>`).join('')}</ul>` : '';
}

function itemPage(x, c, all) {
  const root = '../../', path = `p/${x.id}/`; const s = x.sizes; const ok = s.filter((v) => v.ml <= LIMIT.container), bad = s.filter((v) => v.ml > LIMIT.container);
  const verdict = !bad.length ? '100ml 이하라 기내에 들고 탈 수 있어요' : !ok.length ? '100ml를 넘어서 기내 반입이 안 돼요' : '용량에 따라 달라요';
  const title = `${x.name} 기내 반입 되나요? (${s.map((v) => `${v.ml}ml`).join(', ')})`;
  const desc = `${x.name}: ${verdict}. 한국 출발 국제선 액체류 100ml, 1L 지퍼백 기준이에요. AI 추천 ${c.label} ${x.rank}위, ${data.week} 주차 측정.`;
  const big = toItem(x, c.id, (bad[0] || s[0]).ml); const alts = bad.length ? alternatives(big, data, [], 3) : [];
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `${x.name} 기내 반입 되나요?`, acceptedAnswer: { '@type': 'Answer', text: `${verdict}. 용기 하나가 100ml 이하이고 1L 투명 지퍼백 1개에 담겨야 해요.` } }] };
  return `${head({ title, desc, path, og: existsSync(`src/og/p/${x.id}.png`) ? `p/${x.id}` : c.id, root, ld })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="${root}c/${c.id}/">${c.label} 순위로</a><h1>${esc(x.name)}, 기내 반입 되나요?</h1></header><main><p class="${TONE[!bad.length ? 'ok' : !ok.length ? 'no' : 'ask'][0]}">${icon(TONE[!bad.length ? 'ok' : !ok.length ? 'no' : 'ask'][1])}<span>${verdict}</span></p><p>한국에서 출발하는 국제선 기준이에요. 남은 양이 아니라 용기에 적힌 용량으로 봐요.</p>
<table><thead><tr><th>용량</th><th>기내</th><th>용량 출처</th></tr></thead><tbody>${s.map((v) => `<tr><td>${v.ml}ml</td><td>${v.ml <= 100 ? '가능 (1L 지퍼백에)' : '불가 (위탁으로)'}</td><td>${sizeFrom(v, data)}</td></tr>`).join('')}</tbody></table>
<a class="btn main cta" href="${root}?cat=${c.id}&amp;items=${encodeItems([toItem(x, c.id, s[0].ml)])}">이 제품으로 파우치 싸기</a>
${alts.length ? `<h2>100ml 이하 대안</h2>${alts.map((a) => `<div class="alt"><div><span class="why">${a.why}</span><b>${a.item.rank}위 ${esc(a.item.name)}</b><small>${a.size.ml}ml · <a href="${esc(itemUrl(a.item))}" target="_blank" rel="noopener">GenRank</a> · 측정 주: ${data.week} 주차</small></div></div>`).join('')}` : ''}
${bad.length && answers.carry === 0 ? `<p class="miss"><b>AI 답변에 없던 한 줄</b>우리가 센 AI 화장품 추천 답변 ${answers.n}개에는 기내 반입 이야기가 없었어요. (${answers.week} 주차)</p>` : ""}${brandOf(x.name) && brands.some((b) => b.slug === brandOf(x.name).slug) ? `<p><a class="crumb" href="${brandUrl(root, brandOf(x.name))}">${brandOf(x.name).name} 제품 모두 보기</a></p>` : ''}<h2>AI 추천 순위</h2><p><span class="from api">GenRank API</span> ${c.label} ${x.rank}위${x.prev == null ? '' : `, ${move(x).text}`}. 측정 주: ${data.week} 주차, 출처 <a href="${esc(itemUrl(x))}" target="_blank" rel="noopener">GenRank.com</a></p>${lasting(x, s)}${neighbors(x, c)}<h2>적용한 규정</h2><p>${rules.items[0].body}</p><p class="meta"><a href="${rules.items[0].url}" target="_blank" rel="noopener">${rules.items[0].source}</a> · ${rules.items[0].date}</p></main>${footer(root)}</div></body></html>`;
}

function brandPage(b) {
  const root = '../../', path = `brand/${b.slug}/`; const n = b.products.length;
  const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const names = b.products.slice(0, 2).map((p) => p.item.name).join(', ');
  const allBad = b.products.filter((p) => p.item.sizes?.length && p.item.sizes.every((v) => v.ml > LIMIT.container)).length;
  const verdict = !b.held ? `용량이 확인된 ${b.known}개 모두 기내에 들고 탈 수 있어요` : allBad === b.known ? `용량이 확인된 ${b.known}개는 100ml를 넘어 걸려요` : `용량이 확인된 ${b.known}개 중 ${b.held}개는 큰 용량이 걸려요. 100ml 이하를 고르세요`; const tone = !b.held ? 'ok' : allBad === b.known ? 'no' : 'ask';
  const title = `${b.name} 기내 반입 되나요? AI 추천 제품 ${n}개 용량 확인`;
  const desc = `${b.name} ${names}${n > 2 ? ` 외 ${n - 2}개` : ''}. ${verdict}. 국제선 액체 100ml, 1L 지퍼백 기준, GenRank.com ${data.week} 주차 순위.`;
  const rows = b.products.map(({ item: x, cat }) => { const c = CATS.find((k) => k.id === cat); const s = x.sizes || []; const bad = s.filter((v) => v.ml > LIMIT.container);
    const alts = bad.length ? alternatives(toItem(x, cat, bad[0].ml), data, [], 2) : [];
    return `<li class="bp"><h3>${link(itemUrl(x), x.name)}</h3><p class="meta"><span class="from api">GenRank API</span> AI 추천 ${c.label} ${x.rank}위 · 측정 주: ${data.week} 주차 · 출처 ${link(itemUrl(x), 'GenRank.com')}</p>${s.length ? `<ul class="sizes">${s.map((v) => `<li class="${v.ml <= LIMIT.container ? 'safe' : 'held'}"><b>${v.ml}ml ${v.ml <= LIMIT.container ? '통과' : '걸림'}</b><small>${sizeFrom(v, data)}</small></li>`).join('')}</ul>` : '<p class="hint"><b class="unk">용량 확인 필요</b> 용기 라벨이 100ml 이하인지 봐 주세요.</p>'}${alts.length ? `<p class="hint">걸리면 이걸로: ${alts.map((a) => `${link(itemUrl(a.item), `${a.item.name}`)} ${a.size.ml}ml`).join(', ')}</p>` : ''}${s.length ? `<a class="btn cta" href="${root}?cat=${cat}&amp;items=${encodeItems([toItem(x, cat, s[0].ml)])}">파우치에 담아 보기</a>` : ''}</li>`; }).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `${b.name} 제품은 기내 반입 되나요?`, acceptedAnswer: { '@type': 'Answer', text: `${verdict}. 용기 하나가 100ml 이하이고 1L 투명 지퍼백 1개에 담겨야 해요.` } }] };
  const og = existsSync(`src/og/brand/${b.slug}.png`) ? `brand/${b.slug}` : 'main';
  return `${head({ title, desc, path, og, root, ld })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">브랜드 모두 보기</a><h1>${b.name}, 기내 반입 되나요?</h1></header><main><p class="${TONE[tone][0]}">${icon(TONE[tone][1])}<span>${verdict}</span></p><p>AI 추천 순위에 오른 ${b.name} 제품 ${n}개를 국제선 기준(용기당 100ml, 1L 지퍼백 1개)으로 판정했어요.${b.entity ? ` 브랜드 순위는 ${link(itemUrl(b.entity.item), 'GenRank.com')}에서 볼 수 있어요.` : ''}</p><ul class="bplist">${rows}</ul><p class="hint">용량 확인일: ${sz.checkedAt}. 다른 용량이 더 팔릴 수 있어요.</p><h2>적용한 규정</h2><p>${rules.items[0].body}</p><p class="meta">${link(rules.items[0].url, rules.items[0].source)} · ${rules.items[0].date}</p><nav class="others" aria-label="다른 브랜드">${brands.filter((k) => k.slug !== b.slug).map((k) => `<a href="${brandUrl(root, k)}">${k.name}</a>`).join('')}</nav></main>${footer(root)}</div></body></html>`;
}

const products = []; { const s = new Set(); for (const cd of data.categories) for (const x of cd.items) if (x.sizes && x.type && !s.has(x.id)) { s.add(x.id); products.push([x, CATS.find((c) => c.id === cd.id)]); } }
const TONE = { ok: ['big-ok', 'ok', '가능'], no: ['big-no', 'no', '불가'], ask: ['big-ask', 'tri', '조건부'] };
function questionPage(k) {
  const root = '../../', path = `q/${k.slug}/`; const rule = rules.items.find((x) => x.title === k.rule); if (!rule) throw new Error(`규정이 없어요: ${k.rule}`);
  const [cls, ic, word] = TONE[k.tone]; const rows = k.type ? products.filter(([x]) => x.type === k.type).sort((a, b) => a[0].rank - b[0].rank) : []; const over = rows.filter(([x]) => x.sizes.some((v) => v.ml > LIMIT.container)).length;
  const title = `${k.q} (${word})`; const desc = `${k.a}. ${k.why}`.slice(0, 150);
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: k.q, acceptedAnswer: { '@type': 'Answer', text: `${k.a}. ${k.why}` } }] };
  const go = `${root}?${k.trip ? `trip=${k.trip}&amp;` : ''}${k.buy ? `leg=back&amp;buy=${encodeURIComponent(k.buy)}&amp;` : ''}items=${encodeURIComponent(k.items)}`;
  return `${head({ title, desc, path, og: existsSync(`src/og/q/${k.slug}.png`) ? `q/${k.slug}` : 'main', root, ld })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">질문 모두 보기</a><h1>${k.q}</h1></header><main><p class="${cls}">${icon(ic)}<span>${k.a}</span></p><h2>이유</h2><p>${k.why}</p><h2>지금 할 일</h2><ol class="todo">${k.todo.map((t) => `<li>${t}</li>`).join('')}</ol><a class="btn main cta" href="${go}">내 파우치에 넣어 판정하기</a>
${rows.length ? `<h2>AI 추천 ${TYPE_LABEL[k.type]}는 어떤가요?</h2><p>순위에서 용량을 확인한 ${rows.length}개 중 ${over}개에 100ml를 넘는 용량이 있어요. 측정 주: ${data.week} 주차</p><table><thead><tr><th>제품</th><th>용량과 판정</th></tr></thead><tbody>${rows.slice(0, 8).map(([x]) => `<tr><td><a href="${root}p/${x.id}/">${esc(x.name)}</a><small><span class="from api">GenRank API</span> ${x.rank}위 · <a href="${esc(itemUrl(x))}" target="_blank" rel="noopener">GenRank.com</a></small></td><td>${x.sizes.map((v) => `<span class="${v.ml > LIMIT.container ? 'held' : 'safe'}">${v.ml}ml ${v.ml > LIMIT.container ? '불가' : '가능'}</span>`).join('<br>')}<small><span class="from own">직접 조사</span> ${sz.checkedAt}</small></td></tr>`).join('')}</tbody></table>` : ''}
<h2>근거</h2><p>${rule.body}</p><p class="meta"><a href="${rule.url}" target="_blank" rel="noopener">${rule.source}</a> · ${rule.date}</p><nav class="others" aria-label="다른 질문">${QUESTIONS.filter((o) => o.slug !== k.slug).slice(0, 6).map((o) => `<a href="../${o.slug}/">${o.q}</a>`).join('')}</nav></main>${footer(root)}</div></body></html>`;
}
// 첫 화면에서 모든 페이지로 가는 길
function siteMap() {
  const l = (h, t) => `<li><a href="./${h}">${t}</a></li>`;
  return `<section id="pages"><h2>바로 찾아보기</h2><h3>자주 묻는 질문</h3><ul class="links one">${QUESTIONS.slice(0, 5).map((k) => l(`q/${k.slug}/`, k.q)).join('')}</ul><details class="more"><summary>질문 ${QUESTIONS.length - 5}개 더 보기</summary><ul class="links one">${QUESTIONS.slice(5).map((k) => l(`q/${k.slug}/`, k.q)).join('')}</ul></details><h3>분야와 소식</h3><ul class="links">${l('week/', '이번 주 검색대 소식')}${CATS.map((c) => l(`c/${c.id}/`, c.label)).join('')}${riskList(data).length ? l('risk/', '걸리는 제품 모음') : ''}</ul><details class="more"><summary>브랜드 ${brands.length}곳</summary><ul class="links">${brands.map((b) => l(`brand/${b.slug}/`, b.name)).join('')}</ul></details><details class="more"><summary>제품 ${products.length}개</summary><ul class="links one">${products.map(([x]) => l(`p/${x.id}/`, esc(x.name))).join('')}</ul></details></section>`;
}

const out = async (p, s) => { await mkdir(`dist/${p}`.replace(/\/[^/]*$/, ''), { recursive: true }); await writeFile(`dist/${p}`, s); };
await rm('dist', { recursive: true, force: true }); await mkdir('dist');
for (const f of ['core.js', 'view.js', 'app.js', 'style.css', 'icon.svg', 'icon-192.png', 'icon-512.png']) await cp(`src/${f}`, `dist/${f}`);
await cp('src/og', 'dist/og', { recursive: true });
await out('data/app.json', JSON.stringify(data));
const hash = createHash('sha1'); for (const f of ['core.js', 'view.js', 'app.js', 'style.css']) hash.update(await readFile(`src/${f}`)); hash.update(JSON.stringify(data));
await out('sw.js', (await readFile('src/sw.js', 'utf8')).replace('__VERSION__', hash.digest('hex').slice(0, 10)));
await out('manifest.webmanifest', JSON.stringify({ name: 'AI 추천템, 공항 보안검색대 통과할까?', short_name: '보안검색대', start_url: './', scope: './', display: 'standalone', lang: 'ko', background_color: '#e9eceb', theme_color: '#e9eceb', icons: [192, 512].map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }));
const paths = [''];
await out('index.html', appPage({ cat: 'suncare', root: './', path: '', og: 'main', main: true }));
for (const c of CATS) { await out(`c/${c.id}/index.html`, appPage({ cat: c.id, root: '../../', path: `c/${c.id}/`, og: c.id })); paths.push(`c/${c.id}/`); }
const risks = riskList(data);
if (risks.length) {
  const title = `AI 추천 화장품 중 기내 반입 때 걸리는 용량이 있는 제품 ${risks.length}개`;
  await out('risk/index.html', `${head({ title, desc: `${risks.slice(0, 3).map((r) => `${r.item.name} ${r.big[0].ml}ml`).join(', ')} 등. AI 추천 순위(${data.week} 주차)에서 용량을 확인한 결과예요.`, path: 'risk/', og: 'main', root: '../' })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">파우치 싸러 가기</a><h1>${title}</h1></header><main><p>한국 출발 국제선에서는 용기 하나가 100ml 이하여야 해요. 이름만 듣고 사기 전에 용량을 확인하세요.</p><ol class="risk">${riskRows(risks, data.week, false)}</ol><p class="hint">용량이 확인된 제품만 담은 목록이에요. 다른 용량이 더 팔릴 수 있어요. 용량 확인일: ${sz.checkedAt}</p></main>${footer('../')}</div></body></html>`);
  paths.push('risk/');
}
for (const b of brands) { await out(`brand/${b.slug}/index.html`, brandPage(b)); paths.push(`brand/${b.slug}/`); }
await out('brand/index.html', `${head({ title: `화장품 브랜드 ${brands.length}곳 기내 반입 확인`, desc: `${brands.slice(0, 6).map((b) => b.name).join(', ')} 등 AI 추천 순위에 오른 브랜드 ${brands.length}곳의 제품 용량과 기내 반입 판정이에요. ${data.week} 주차.`, path: 'brand/', og: 'main', root: '../' })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">파우치 싸러 가기</a><h1>브랜드별 기내 반입</h1></header><main><p>AI 추천 순위에 오른 브랜드 중 용량이 확인된 ${brands.length}곳이에요. 측정 주: ${data.week} 주차 · 출처 <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></p><ul class="bidx">${brands.map((b) => `<li><a href="${b.slug}/"><b>${b.name}</b><small>확인한 ${b.known}개 중 ${b.held ? `<span class="held">${b.held}개 주의</span>` : '<span class="safe">모두 통과</span>'}</small></a></li>`).join('')}</ul></main>${footer('../')}</div></body></html>`);
paths.push('brand/');
for (const k of QUESTIONS) { await out(`q/${k.slug}/index.html`, questionPage(k)); paths.push(`q/${k.slug}/`); }
await out('q/index.html', `${head({ title: `기내 반입 자주 묻는 질문 ${QUESTIONS.length}가지`, desc: `${QUESTIONS.slice(0, 3).map((k) => k.q).join(' ')} 공항 안내와 용량 자료로 답했어요.`, path: 'q/', og: 'main', root: '../' })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">파우치 싸러 가기</a><h1>기내 반입 자주 묻는 질문</h1></header><main><ul class="qidx">${QUESTIONS.map((k) => `<li><a href="${k.slug}/">${icon(TONE[k.tone][1])}<span><b>${k.q}</b><small>${k.a}</small></span></a></li>`).join('')}</ul></main>${footer('../')}</div></body></html>`); paths.push('q/');
// 이번 주 검색대 소식: 매주 내용이 바뀌는 페이지와 구독용 RSS
{
  const w = weekNews(data), f = w.first; const name = f ? TYPE_LABEL[f.slot] : ''; const cat = f ? CATS.find((c) => c.id === f.cat).label : '';
  const line = f ? `들고 탈 ${name}는 AI 추천 ${cat} ${f.item.rank}위에서 처음 나와요. 지난주 ${f.item.prev ?? '기록 없음'}${f.item.prev ? '위' : ''}.` : ''; const next = new Date(`${data.week}T00:00:00Z`);
  const top = w.risky[0]; const sum = [line, top ? `새로 조심할 제품은 ${top.item.name} ${top.big[0].ml}ml.` : ''].filter(Boolean).join(' ');
  await out('week/index.html', `${head({ title: `이번 주 검색대 소식: ${data.week} 주차 AI 추천 화장품`, desc: sum, path: 'week/', og: 'main', root: '../' })}<body class="doc" style="padding-bottom:0"><div class="wrap"><header><a class="crumb" href="../">파우치 싸러 가기</a><h1>이번 주 검색대 소식</h1><p>측정 주: ${data.week} 주차 · 출처 <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></p></header><main>${f ? `<h2>들고 탈 ${name}, ${f.item.rank}위에서 처음 나와요</h2><p>${esc(f.item.name)} ${f.size.ml}ml예요.${f.item.prev != null ? ` 지난주에는 ${f.item.prev}위였어요.` : ''} 그 앞 순위 ${name} ${f.skipped.length}개는 들고 탈 수 있는 단품을 확인하지 못했어요.</p>${data.history.length > 1 ? `<ul class="calc">${[...data.history].reverse().map((h) => `<li>${h.week} 주차: ${TYPE_LABEL[h.slot]} ${h.rank}위 ${esc(h.name)}</li>`).join('')}</ul>` : ''}` : ''}${w.risky.length ? `<h2>올라왔는데 큰 용량은 걸리는 제품</h2><p>추천은 늘었지만 100ml를 넘는 용량으로도 팔려요.</p>${newsList(w.risky, true)}` : ''}${w.safe.length ? `<h2>올라왔고 그대로 들고 타는 제품</h2><p>확인된 용량이 모두 100ml 이하예요.</p>${newsList(w.safe, false)}` : ''}<p class="hint">순위 비교는 GenRank API의 지난주 순위로, 용량은 직접 조사한 값으로 했어요. 매주 월·화 오전에 새로 받아 바뀌어요.</p><a class="btn cta" href="../feed.xml">RSS로 매주 받아 보기</a></main>${footer('../')}</div></body></html>`);
  paths.push('week/');
  await out('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>이번 주 검색대 소식</title><link>${SITE}/week/</link><description>AI 추천 화장품 순위에서 기내에 들고 탈 수 있는 것과 걸리는 것</description><language>ko</language><item><title>${data.week} 주차 검색대 소식</title><link>${SITE}/week/</link><guid isPermaLink="false">airport-check-${data.week}</guid><pubDate>${next.toUTCString()}</pubDate><description>${esc(sum)}</description></item></channel></rss>`);
}
for (const [x, c] of products) { await out(`p/${x.id}/index.html`, itemPage(x, c)); paths.push(`p/${x.id}/`); }
await out('404.html', `${head({ title: '페이지를 찾을 수 없어요 | 공항 보안검색대 통과할까?', desc: '주소가 바뀌었거나 이번 주 순위에서 빠진 제품이에요.', path: '404.html', og: 'main', root: `${SITE}/` })}<body class="doc"><div class="wrap"><header><h1>페이지를 찾을 수 없어요</h1><p>주소가 바뀌었거나 이번 주 순위에서 빠진 제품이에요.</p><a class="btn main cta" href="${SITE}/">파우치 싸러 가기</a></header></div></body></html>`);
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>`);
await out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
// 한 파일 미리보기: 서버 없이 열어 볼 수 있다
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const js = strip(await readFile('src/core.js', 'utf8')) + strip(await readFile('src/view.js', 'utf8')) + strip(await readFile('src/app.js', 'utf8'));
const page = (await readFile('dist/index.html', 'utf8')).replace('<link rel="manifest" href="./manifest.webmanifest">', '').replace('<link rel="stylesheet" href="./style.css">', () => `<style>${''}__CSS__</style>`).replace('<script type="module" src="./app.js"></script>', () => `<script>window.__DATA__=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script type="module">${js}</script>`);
await mkdir('preview', { recursive: true });
const css = await readFile('src/style.css', 'utf8');
await writeFile('preview/preview.html', page.replace('__CSS__', () => css));
console.log(`완료: ${paths.length}개 페이지(브랜드 ${brands.length}곳), 측정 주 ${data.week}, 용량 확인 제품 ${products.length}개, 질문 ${QUESTIONS.length}개`);
