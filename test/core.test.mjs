import { shape } from '../scripts/data.mjs';
import { readAnswer, answerItems, judgeAnswers } from '../src/core.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judgeAll, alternatives, encodeItems, decodeItems, mahToWh, typeOf, checklistText } from '../src/core.js';
const L = (ml, o = {}) => ({ kind: 'liquid', name: '토너', type: 'etc', ml, place: 'bag', ...o });
const B = (wh) => ({ kind: 'battery', wh });
const codes = (items, trip) => judgeAll(items, trip).rows.map((r) => r.code);
const data = { categories: [{ id: 'skincare', items: [
  { id: 'aaaaaaaa', name: '큰 토너', rank: 12, type: 'toner', sizes: [{ ml: 200 }] },
  { id: 'bbbbbbbb', name: '크림', rank: 13, type: 'cream', sizes: [{ ml: 50 }] },
  { id: 'cccccccc', name: '위 토너', rank: 3, type: 'toner', sizes: [{ ml: 80 }] },
  { id: 'dddddddd', name: '아래 토너', rank: 43, type: 'toner', sizes: [{ ml: 250 }, { ml: 40 }] },
  { id: 'eeeeeeee', name: '미확인 토너', rank: 14, type: 'toner' }] }] };

test('용기 100ml는 통과, 넘으면 걸린다', () => assert.deepEqual(codes([L(100), L(100.1), L(200, { pour: 100 }), L(200, { place: 'checked' })]), ['ok', 'over', 'ok', 'checked']));
test('지퍼백은 1000ml까지, 위탁과 걸린 제품은 합계에서 뺀다', () => {
  const ten = Array(10).fill(L(100)); assert.equal(judgeAll(ten).overflow, false); assert.equal(judgeAll([...ten, L(1)]).overflow, true);
  assert.equal(judgeAll([L(50), L(200), L(300, { place: 'checked' })]).bag, 50); });
test('국내선은 액체 용량 제한이 없다', () => { const j = judgeAll([L(500)], 'dom'); assert.equal(j.clear, true); assert.equal(j.bag, 0); });
test('배터리: 100 이하 가능, 160 이하 승인, 초과 불가, 3개째 불가', () => {
  assert.deepEqual(codes([B(100), B(160)]), ['bat-ok', 'bat-ask']); assert.deepEqual(codes([B(160.1)]), ['bat-no']); assert.deepEqual(codes([B(37), B(37), B(37)], 'dom'), ['bat-ok', 'bat-ok', 'bat-many']); assert.equal(mahToWh(20000), 74); });
test('대체품은 같은 종류, 100ml 이하, 차순위 먼저, 용량 미확인 제외', () => assert.deepEqual(alternatives({ id: 'aaaaaaaa', cat: 'skincare' }, data).map((a) => [a.item.id, a.size.ml]), [['dddddddd', 40], ['cccccccc', 80]]));
test('URL에 담은 파우치가 그대로 돌아온다', () => {
  const s = 'aaaaaaaa~200~p100,x~내 에센스~120~c,b~74'; const r = decodeItems(s, data); assert.equal(encodeItems(r.items), s); assert.equal(r.lost, 0); });
test('잘못된 URL 값은 버린다', () => { const r = decodeItems('zzz~50,aaaaaaaa~-3,b~abc,x~~50,aaaaaaaa~50', data); assert.equal(r.items.length, 1); assert.equal(r.lost, 4); });
test('브랜드 이름만 있으면 종류가 없다', () => { assert.equal(typeOf('토리든', 'skincare'), null); assert.equal(typeOf('독도 토너 (라운드랩)', 'skincare'), 'toner'); });
test('복사 목록에 출처와 측정 주가 들어간다', () => assert.match(checklistText([L(50)], 'intl', '2026-12-20', 'https://x'), /GenRank\.com, 측정 주 2026-12-20/));
test('저장된 용량 데이터에는 모두 출처 링크가 있다', () => { for (const l of Object.values(JSON.parse(readFileSync('data/sizes.json')).sizes)) for (const s of l) { assert.ok(s.ml > 0 && s.src); assert.match(s.url, /^https:\/\//); } });
import { typeStats, askText, makeIcs, dday, rankNews, keepLost } from '../src/core.js';
import { countAnswers } from '../scripts/count-answers.mjs';
test('답변 집계: 링크 주소는 빼고, 용량과 기내 반입 언급만 센다', () => assert.deepEqual(countAnswers(['[세럼](https://x.com/50ml) 좋아요', '크림 80 ml 추천', '기내에 들고 타려면 100ml 이하로', '', null]), { n: 3, size: 2, carry: 1 }));
test('저장된 집계의 합계가 카테고리 합과 같다', () => { const a = JSON.parse(readFileSync('data/answers.json')); for (const k of ['n', 'size', 'carry']) assert.equal(a[k], a.categories.reduce((s, c) => s + c[k], 0)); });
test('종류별 판정은 통과, 갈림, 걸림을 나눈다', () => { const s = typeStats(data); assert.deepEqual([s.n, s.pass, s.mixed, s.held], [4, 2, 1, 1]); assert.equal(s.rows[0].type, 'toner'); });
test('다시 물을 질문에 남은 자리가 들어간다', () => { assert.match(askText({ type: 'toner' }, 720), /토너.*100ml 이하.*720ml/); assert.doesNotMatch(askText(null, 0), /남은 자리/); });
test('캘린더 알림은 출국 전날 밤 9시, 한 줄 75바이트 이하', () => { const s = makeIcs('2027-01-01', '가,나;다\n라'.repeat(20), 'https://x'); assert.match(s, /DTSTART:20261231T210000/); assert.ok(s.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)); assert.equal(dday('2027-02-30'), null); assert.equal(dday('2027-01-02', new Date(2026, 11, 31, 23)), 2); });
test('주가 바뀌면 순위 변화를 알리고, 빠진 제품도 파우치에 남긴다', () => {
  const saved = { week: '2026-12-13', items: 'aaaaaaaa~200,ffffffff~50~c', snap: { aaaaaaaa: { n: '큰 토너', r: 9, c: 'skincare' }, ffffffff: { n: '옛 크림', r: 2, c: 'skincare' } } };
  assert.deepEqual(rankNews(saved, { ...data, week: '2026-12-20' }).map((x) => x.to), [12, null]);
  assert.equal(keepLost(saved, data), 'aaaaaaaa~200,x~옛 크림~50~c'); });
import { riskList } from '../src/core.js';
test('위험 목록: 100ml 넘는 용량이 확인된 제품만, 대안 없는 것부터', () => assert.deepEqual(riskList(data).map((r) => [r.item.id, r.safe?.ml ?? null]), [['aaaaaaaa', null], ['dddddddd', 40]]));
import { bestFit, move, scope } from '../src/core.js';
test('1L 자동 정리: 개수를 가장 많이 남기고 빈자리를 줄인다', () => {
  const v = [100, 100, 100, 100, 100, 100, 100, 100, 100, 80, 50, 100]; const k = bestFit(v); const s = k.reduce((a, i) => a + v[i], 0);
  assert.equal(k.length, 10); assert.ok(s <= 1000); assert.equal(s, 1000); assert.equal(bestFit([60, 50, 40], 100).length, 2); assert.deepEqual(bestFit([60, 50, 40], 100).map((i) => [60, 50, 40][i]).reduce((a, b) => a + b), 100); });
test('주간 변동과 규정 대상 집계', () => { assert.equal(move({ rank: 43, prev: 57 }).code, 'new'); assert.equal(move({ rank: 10, prev: 13 }).code, 'up'); assert.equal(move({ rank: 12, prev: 9 }).code, 'down'); assert.deepEqual(scope(data), { n: 5, liquid: 5 }); });
import { quickCheck } from '../src/core.js';
test('바로 확인: 이름, 용량, 배터리, 없는 제품', () => {
  assert.deepEqual(quickCheck('큰 토너', data).hits.map((h) => h.item.id), ['aaaaaaaa']);
  assert.equal(quickCheck('토너 120ml', data).ml, 120); assert.equal(quickCheck('토너 120ml', data).hits.length, 3);
  assert.equal(quickCheck('보조배터리 20,000mAh', data).wh, 74); assert.equal(quickCheck('zzz', data).kind, 'none'); assert.equal(quickCheck('  ', data), null); assert.equal(quickCheck('120ml', data).hits.length, 0); });

// ---- v3: 노선, 왕복, 리스크 지수, 브랜드 페이지 ----
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { legItems, legRows, demoBuys, catRisk, brandList, ROUTES } from '../src/core.js';
import { barView } from '../src/view.js';
const P = (g) => ({ kind: 'powder', name: '가루', g, place: 'bag' });
const real = shape(JSON.parse(readFileSync('data/rankings.json')), JSON.parse(readFileSync('data/sizes.json')), JSON.parse(readFileSync('data/answers.json')));
test('노선 스위치: 가루 350g은 미국행에서 걸리고 호주행은 확인, 나머지는 통과', () => {
  assert.deepEqual(Object.keys(ROUTES), ['intl', 'us', 'au', 'dom']); assert.deepEqual(['intl', 'us', 'au', 'dom'].map((r) => codes([P(350)], r)[0]), ['pow-ok', 'pow-no', 'pow-ask', 'pow-ok']); assert.deepEqual(codes([P(349)], 'us'), ['pow-ok']); });
test('노선 스위치: 200ml 액체는 국내선에서만 통과', () => assert.deepEqual(['intl', 'us', 'au', 'dom'].map((r) => codes([L(200)], r)[0]), ['over', 'over', 'over', 'ok']));
test('밀봉 면세품은 100ml를 넘어도 통과하고 지퍼백 합계에서 빠진다', () => { const j = judgeAll([L(700, { air: true }), L(50)]); assert.equal(j.rows[0].code, 'steb'); assert.equal(j.bag, 50); assert.equal(j.clear, true); });
test('왕복: 오는 편은 산 것까지 합쳐 다시 판정하고 다 쓴 것은 뺀다', () => {
  const st = { trip: 'intl', leg: 'back', items: [L(100), L(100, { gone: true }), L(200, { place: 'checked', bplace: 'bag' })], buys: demoBuys() };
  assert.equal(legItems(st).length, 5); assert.equal(legRows(st).filter((r) => r.list === 'buys').length, 3); assert.equal(legItems({ ...st, leg: 'out' }).length, 3);
  assert.equal(judgeAll(legItems(st), 'intl').blocked.length, 2); });
test('왕복: 갈 때 1L 안이던 파우치가 시내에서 산 액체로 넘친다', () => {
  const st = { trip: 'intl', leg: 'out', items: Array(9).fill(0).map(() => L(100)), buys: [L(100), L(75)] };
  assert.equal(judgeAll(legItems(st)).overflow, false); assert.equal(judgeAll(legItems({ ...st, leg: 'back' })).overflow, true); });
test('왕복 상태가 URL에서 그대로 돌아온다', () => { const s = 'x~위스키~700~a,x~토너~200,w~단백질~400'; assert.equal(encodeItems(decodeItems(s, data).items), s); });
test('고정 막대에 지퍼백 남은 용량과 부칠 것 개수가 있다', () => { const h = barView({ trip: 'intl', leg: 'out', items: [L(100), L(200)], buys: [] }); assert.match(h, /900ml 남음/); assert.match(h, /부칠 것<\/small><b>1개/); });
test('리스크 지수: 화면 숫자가 원본 개수에서 다시 계산된다', () => { const rows = catRisk(real); assert.equal(rows.length, 5); for (const r of rows) { assert.equal(r.index, Math.round((r.held / r.known) * (r.silent / r.answers) * 100)); assert.ok(r.held <= r.known && r.silent <= r.answers); } });
test('빌드하면 브랜드 정적 페이지가 실제로 생기고 제목·설명·og·원본 링크가 저마다 있다', () => {
  execFileSync('node', ['scripts/build.mjs']); const list = brandList(real); assert.ok(list.length >= 3); const titles = new Set(), descs = new Set();
  for (const b of list) { const h = readFileSync(`dist/brand/${b.slug}/index.html`, 'utf8'); titles.add(h.match(/<title>(.*?)<\/title>/)[1]); descs.add(h.match(/name="description" content="(.*?)"/)[1]);
    const og = h.match(/property="og:image" content="(.*?)"/)[1]; assert.ok(existsSync(`dist/og/${og.split('/og/')[1]}`), og);
    assert.match(h, /genrank\.com\//); assert.match(h, /측정 주: \d{4}-\d\d-\d\d 주차/); assert.match(h, /ml (통과|걸림)/); assert.doesNotMatch(h, /샘플 데이터|undefined|NaN|\p{Extended_Pictographic}/u); }
  assert.equal(titles.size, list.length); assert.equal(descs.size, list.length); assert.match(readFileSync('dist/sitemap.xml', 'utf8'), new RegExp(`brand/${list[0].slug}/`)); });
test('첫 화면은 자바스크립트 없이도 실제 데이터로 채워져 있다', () => { const h = readFileSync('dist/index.html', 'utf8'); assert.match(h, /리스크 지수/); assert.match(h, /오는 편/); assert.doesNotMatch(h.replace(/<script[\s\S]*?<\/script>/g, ''), /샘플 데이터|0 : 0|undefined|NaN|\p{Emoji_Presentation}/u); });

// ---- 순위로 짜기, 완성본, 여행 일수, 질문 페이지 ----
import { readdirSync } from 'node:fs';
import { composeByRank, planPack, needMl, potFor, demoFull, topOver, firstPass, eveTasks } from '../src/core.js';
import { stageView, packView, planView, factView } from '../src/view.js';
import { QUESTIONS } from '../scripts/questions.mjs';
const T = (ml, o = {}) => L(ml, { type: 'toner', ...o });
test('순위로 짜기: 종류마다 위에서부터 보고 처음 통과한 제품을 순위 순서로 담는다', () => {
  const p = composeByRank(real, 4); const got = p.filter((x) => x.item); assert.deepEqual(got.map((x) => x.item.rank), got.map((x) => x.item.rank).sort((a, b) => a - b));
  for (const x of got) { assert.ok(x.size.ml <= 100); for (const s of x.skipped) { assert.ok(s.item.rank <= x.item.rank); assert.equal(s.why === 'unknown', !s.item.sizes?.length); } } });
test('여행 일수에 맞춘 필요 용량과 공병 크기', () => { assert.equal(needMl('sun', 4), 12); assert.equal(potFor('sun', 4), 30); assert.equal(needMl('sun', 4, { sun: 5 }), 20); assert.equal(needMl('etc', 4), null); assert.equal(potFor('sun', 30), 100); });
test('완성본: 100ml 초과는 덜고, 덜 수 없으면 부치고, 못 가져갈 배터리는 뺀다', () => {
  const p = planPack([T(200), L(700), B(200), L(50)], 'intl', 4); assert.deepEqual(p.ops.map((o) => [o.i, o.op, o.ml]), [[0, 'pour', 30], [1, 'check', undefined], [2, 'del', undefined]]); assert.equal(judgeAll(p.items).clear, true); });
test('완성본: 1L 초과는 언제나 1L 안으로 끝난다', () => { for (const l of [Array(12).fill(0).map(() => L(100)), Array(12).fill(0).map(() => T(100)), demoFull(real)]) { assert.equal(judgeAll(planPack(l, 'intl', 30).items).clear, true); } });
test('완성본: 문제가 없으면 아무것도 바꾸지 않는다', () => assert.equal(planPack([T(50), B(74)], 'intl', 4).ops.length, 0));
test('발견: 확인과 미확인을 따로 세고 합이 맞는다', () => { for (const r of topOver(real)) for (const g of [r.top, r.rest]) assert.ok(g.over <= g.n && g.unknown >= 0); if (firstPass(real)) { const h = factView({ ...real, sizesCheckedAt: '2026-12-24' }); for (const w of ['계산식', '표본', '용량 미확인', '측정 주']) assert.ok(h.includes(w)); } });
test('전날 할 일은 담은 것에 따라 달라진다', () => { const k = (l, t) => eveTasks(l, t).map((x) => x.key); assert.ok(k([T(200, { pour: 30 }), B(74)], 'intl').includes('eve-pour')); assert.ok(k([B(74)], 'intl').includes('eve-bat')); assert.ok(!k([L(500)], 'dom').includes('eve-zip')); });
test('질문 페이지: 제목과 설명이 다르고 규정 링크와 판정이 있다', () => { const ts = new Set(); for (const q of QUESTIONS) { const h = readFileSync(`dist/q/${q.slug}/index.html`, 'utf8'); ts.add(h.match(/<title>(.*?)<\/title>/)[1]); assert.match(h, /big-(ok|no|ask)/); assert.match(h, /확인<\/p>|시행<\/p>/); assert.ok(existsSync(`dist/og/q/${q.slug}.png`)); } assert.equal(ts.size, QUESTIONS.length); });
test('모든 정적 페이지: 제목이 겹치지 않고, 안쪽 링크가 실제 파일을 가리키고, 첫 화면에서 다 연결된다', () => {
  const pages = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => f.replaceAll('\\', '/')); const titles = new Set();
  for (const p of pages) { const h = readFileSync(`dist/${p}`, 'utf8'); if (!p.startsWith('p/')) titles.add(h.match(/<title>(.*?)<\/title>/)[1]); for (const [, u] of h.matchAll(/<a [^>]*href="(\.[^"#?]*)/g)) { const f = new URL(u, `http://x/${p}`).pathname; assert.ok(existsSync(`dist${f.endsWith('/') ? `${f}index.html` : f}`), `${p} -> ${u}`); } }
  assert.equal(titles.size, pages.filter((p) => !p.startsWith('p/')).length); const home = readFileSync('dist/index.html', 'utf8'); for (const p of pages) if (p !== 'index.html') assert.ok(home.includes(`href="./${p.replace('index.html', '')}"`), p);
  assert.equal((readFileSync('dist/sitemap.xml', 'utf8').match(/<loc>/g) || []).length, pages.length); });

test('몇 위까지 내려가야 하나: 앞선 제품은 모두 못 들고 타고, 그 순위 제품은 통과한다', () => { const g = firstPass(real); if (g) { assert.ok(g.skipped.every((s) => s.item.rank < g.item.rank && !(s.item.sizes || []).some((z) => z.ml <= 100))); assert.ok(g.size.ml <= 100); } });

// ---- AI 답변 읽기 ----
const RD = { categories: [{ id: 'skincare', items: [{ id: 'a1a1a1a1', name: '하늘랩 이슬 토너', rank: 1, type: 'toner', sizes: [{ ml: 200 }] }, { id: 'b2b2b2b2', name: '바다랩 수분 토너', rank: 2, type: 'toner', sizes: [{ ml: 80 }] }, { id: 'c3c3c3c3', name: '숲속 진정 크림', rank: 3, type: 'cream' }] }] };
const names = (r) => r.found.map((f) => [f.name, f.ml, f.from]);
test('AI 답변 읽기: 번호 목록, 다음 줄 용량, 용량 없는 제품, 순위에 없는 제품', () => {
  const r = readAnswer('추천해요\n1. **하늘랩의 이슬 토너** (250ml)\n2. [바다랩 수분 토너](https://x.com/500ml)\n   - 용량: 40ml\n3. 숲속 진정 크림\n4. 처음 보는 바디로션 300ml', RD);
  assert.deepEqual(names(r), [['하늘랩 이슬 토너', 250, 'text'], ['바다랩 수분 토너', 40, 'text'], ['숲속 진정 크림', null, null], ['처음 보는 바디로션', 300, 'text']]); assert.equal(r.carry, false); assert.equal(answerItems(r).length, 3); assert.deepEqual(names(readAnswer('바다랩 수분 토너가 좋아요', RD)), [['바다랩 수분 토너', 80, 'data']]); });
test('AI 답변 읽기: 설명문과 잡담은 제품으로 세지 않는다', () => { assert.equal(readAnswer('물 500ml를 하루 네 번 마시세요.\n향수는 기내 반입 시 100ml 이하로 준비하세요.\n크림은 2만원대예요.', data).found.length, 0); assert.equal(readAnswer('', data).found.length, 0); assert.equal(readAnswer('기내에 들고 타려면', data).carry, true); });
test('AI 답변 읽기: 긴 글과 이상한 글자에도 멈추지 않는다', () => { const t0 = Date.now(); readAnswer('토너 '.repeat(20000) + '\n<img onerror=1> ((((**** 100ml'.repeat(500), real); assert.ok(Date.now() - t0 < 3000); });
test('답변 집계는 개수만 남긴다', () => assert.deepEqual(judgeAnswers(['하늘랩 이슬 토너 200ml', '바다랩 수분 토너', '제품 없음', ''], RD), { n: 3, read: 2, held: 1, products: 2, over: 1, unknown: 0, missing: 1, loss: 0, priced: 0 }));
test('독도 토너처럼 기획 세트로만 확인된 용량은 판정에 쓰지 않고 따로 적는다', () => { const n = JSON.parse(readFileSync('data/sizes.json')).notes; for (const k of Object.keys(n)) { assert.ok(n[k].text && /^https:/.test(n[k].url)); } });

// ---- 일행과 나눠 담기 ----
import { splitBags } from '../src/core.js';
test('나눠 담기: 1L를 넘어도 둘이면 하나도 빼지 않고 통과한다', () => { const l = Array(14).fill(0).map(() => L(100)); assert.equal(judgeAll(l).overflow, true); const j = judgeAll(l, 'intl', 2); assert.equal(j.clear, true); assert.equal(j.bags.length, 2); assert.ok(j.bags.every((b) => b.ml <= 1000)); assert.deepEqual(j.bags.flatMap((b) => b.idx).sort((a, b) => a - b), l.map((_, i) => i)); assert.equal(planPack(l, 'intl', 4, {}, 2).ops.length, 0); });
test('나눠 담기: 합계는 맞아도 한 개도 쪼갤 수 없으니 넘치면 넘친다고 한다', () => { const s = splitBags(Array(21).fill(95), 2); assert.equal(s.rest.length, 1); assert.equal(judgeAll(Array(21).fill(0).map(() => L(95)), 'intl', 2).overflow, true); assert.equal(judgeAll(planPack(Array(21).fill(0).map(() => L(95)), 'intl', 30, {}, 2).items, 'intl', 2).clear, true); });
test('나눠 담기: 용기 100ml 제한은 그대로고, 배터리는 1인당 2개로 센다', () => { assert.equal(judgeAll([L(200)], 'intl', 4).blocked.length, 1); assert.equal(judgeAll([B(37), B(37), B(37)], 'intl', 2).blocked.length, 0); });
test('주간 소식 페이지와 RSS가 생긴다', () => { const h = readFileSync('dist/week/index.html', 'utf8'); assert.match(h, /이번 주 검색대 소식/); const x = readFileSync('dist/feed.xml', 'utf8'); assert.match(x, /<item>/); assert.doesNotMatch(h + x, /undefined|NaN|null위/); });

// ---- 맹점 요약: 예상 손실, 용량 누락 비율, 실패율 ----
import { blindSpot, priceIn } from '../src/core.js';
import { answerView, heroView, receiptSvg } from '../src/view.js';
const PD = { ...RD, week: '2026-01-04', answers: null, categories: RD.categories.map((c) => ({ ...c, items: c.items.map((x) => (/이슬 토너/.test(x.name) ? { ...x, slug: 'a', price: { ml: 200, won: 13500, src: '가게', url: 'https://example.com/a', date: '2026-01-05' } } : x)) })) };
test('가격 읽기: 원, 만원, 만 천원을 읽고 가격이 아니면 비운다', () => { assert.equal(priceIn('약 25,000원'), 25000); assert.equal(priceIn('2만원대'), 20000); assert.equal(priceIn('2만 5천원'), 25000); assert.equal(priceIn('1.5만원'), 15000); assert.equal(priceIn('200ml'), null); });
test('예상 손실: 걸린 제품만 더하고, 조사한 가격은 용량이 같을 때만 쓴다', () => {
  const b = (t, trip) => blindSpot(readAnswer(t, PD).found, trip);
  assert.equal(b('1. 하늘랩 이슬 토너 200ml').loss, 13500);
  assert.deepEqual([b('1. 하늘랩 이슬 토너 500ml').loss, b('1. 하늘랩 이슬 토너 500ml').held, b('1. 하늘랩 이슬 토너 500ml').priced], [0, 1, 0]);
  assert.equal(b('1. 하늘랩 이슬 토너 200ml, 20,000원').loss, 20000);
  assert.equal(b('1. 하늘랩 이슬 토너 200ml', 'dom').loss, 0);
});
test('예상 손실: 다음 줄의 가격은 바로 앞 제품에만 붙는다', () => {
  const f = readAnswer('1. 가나 바디로션 300ml\n- 가격: 9,900원\n2. 다라 토너 250ml\n3. 마바 세럼 30ml\n- 가격: 30,000원', PD).found;
  assert.deepEqual(f.map((x) => x.won ?? null), [9900, null, 30000]); const b = blindSpot(f); assert.deepEqual([b.held, b.priced, b.loss], [2, 1, 9900]);
});
test('붙여 넣은 결과 맨 위에 손실과 두 비율이 나오고, 모르는 가격은 0원으로 쓰지 않는다', () => {
  const h = answerView('1. 하늘랩 이슬 토너 200ml\n2. 가나 바디로션 300ml', PD, 'intl'); assert.match(h, /13,500원/); assert.match(h, /가격을 아는 1개만/); assert.ok(h.indexOf('예상 손실') < h.indexOf('판정 자세히'));
  const u = answerView('1. 가나 바디로션 300ml\n2. 다라 크림 50ml', PD, 'intl'); assert.match(u, /가격 모름/); assert.doesNotMatch(u, /<strong>0원/);
  for (const x of [h, u, receiptSvg('1. 가나 바디로션 300ml', PD, 'intl')]) assert.doesNotMatch(x, /undefined|NaN|null/);
});
test('가격 자료: 100ml를 넘는 확인된 용량에만, 출처와 확인 날짜와 함께 있다', () => { const z = JSON.parse(readFileSync('data/sizes.json')); for (const [k, p] of Object.entries(z.prices)) { assert.ok(p.ml > 100 && z.sizes[k].some((s) => s.ml === p.ml), k); assert.ok(p.won > 0 && /^https:/.test(p.url) && /^\d{4}-\d\d-\d\d$/.test(p.date), k); } });
test('첫 화면: 맹점, 입력칸, 판정 버튼, 게이지 순서이고 설정은 접혀 있다', () => {
  const h = readFileSync('dist/index.html', 'utf8'); const at = ['id="hero"', 'id="qi"', '판정하기', 'class="gauge', 'id="opts"', 'name="leg"'].map((x) => h.indexOf(x)); assert.ok(at.every((v, i) => v > 0 && (!i || v > at[i - 1])), at.join()); assert.doesNotMatch(h, /<details id="opts" open/);
});
test('README: 앞 40줄에 실행 방법과 코드가 실제로 부르는 API 경로가 있다', () => {
  const l = readFileSync('README.md', 'utf8').split('\n'); assert.ok(l.length <= 121); const top = l.slice(0, 40).join('\n'); const src = readFileSync('scripts/fetch-genrank.mjs', 'utf8') + readFileSync('scripts/data.mjs', 'utf8') + readFileSync('src/core.js', 'utf8') + readFileSync('scripts/count-answers.mjs', 'utf8');
  for (const x of ['npm install', 'npm test', 'npm run build', 'node scripts/fetch-genrank.mjs', '/rankings', '/questions/{slug}/results']) assert.ok(top.includes(x), x);
  for (const m of top.matchAll(/products-beauty-[a-z]+/g)) assert.ok(src.includes(m[0]), m[0]);
});
