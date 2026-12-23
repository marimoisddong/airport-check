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
