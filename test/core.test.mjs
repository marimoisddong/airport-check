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
