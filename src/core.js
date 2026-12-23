// 판정 규칙과 URL 인코딩. 브라우저, 빌드, 테스트가 모두 이 파일을 함께 쓴다.
export const LIMIT = { container: 100, bag: 1000, whFree: 100, whMax: 160, batteries: 2 };

export const CATS = [
  { id: 'suncare', key: 'products-beauty-suncare', label: '선케어' },
  { id: 'skincare', key: 'products-beauty-skincare', label: '스킨케어' },
  { id: 'cream', key: 'products-beauty-moisturizer', label: '크림·로션' },
  { id: 'serum', key: 'products-beauty-serum', label: '세럼·앰플' },
  { id: 'perfume', key: 'products-beauty-fragrance', label: '향수' },
];
export const catById = (id) => CATS.find((c) => c.id === id);
export const catUrl = (c) => `https://www.genrank.com/ko-kr/c/${c.key}`;
export const itemUrl = (it) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(it.slug)}`;

export const TYPE_LABEL = { sun: '선크림', toner: '토너', cleanser: '클렌저', cream: '크림·로션', serum: '세럼', perfume: '향수', etc: '직접 입력' };

// 제품명으로 종류를 나눈다. 브랜드 이름만 있는 항목은 null (용량을 판정할 수 없음)
export function typeOf(name, cat) {
  if (name === '올리브영') return null;
  if (cat === 'suncare') return 'sun';
  if (cat === 'perfume') return 'perfume';
  if (cat === 'serum') return 'serum';
  if (cat === 'cream') return 'cream';
  if (/선크림|선스크린|선 플러스|선로션/.test(name)) return 'sun';
  if (/클렌|워시|Cleanser/i.test(name)) return 'cleanser';
  if (/토너/.test(name)) return 'toner';
  if (/세럼|앰플|에센스|Serum/i.test(name)) return 'serum';
  if (/크림|로션|밤|Cream|Lotion/i.test(name)) return 'cream';
  return null;
}
export const isSolid = (name) => /스틱|고체|솔리드|퍼퓸 밤/.test(name);

export const mahToWh = (mah, volt = 3.7) => Math.round((mah * volt) / 100) / 10;
export const container = (it) => it.pour || it.ml;

export function judgeAll(items, trip = 'intl') {
  let batteries = 0;
  const rows = items.map((it) => {
    if (it.kind === 'battery') {
      batteries += 1;
      if (it.wh > LIMIT.whMax) return { it, code: 'bat-no' };
      if (batteries > LIMIT.batteries) return { it, code: 'bat-many' };
      if (it.wh > LIMIT.whFree) return { it, code: 'bat-ask' };
      return { it, code: 'bat-ok' };
    }
    if (it.place === 'checked') return { it, code: 'checked' };
    if (trip === 'dom') return { it, code: 'ok' };
    if (container(it) > LIMIT.container) return { it, code: 'over' };
    return { it, code: 'ok' };
  });
  const bag = trip === 'dom' ? 0 : rows.filter((r) => r.code === 'ok').reduce((s, r) => s + container(r.it), 0);
  const blocked = rows.filter((r) => ['over', 'bat-no', 'bat-many'].includes(r.code));
  return {
    rows, bag, blocked,
    left: LIMIT.bag - bag,
    overflow: bag > LIMIT.bag,
    pass: rows.filter((r) => ['ok', 'bat-ok', 'bat-ask'].includes(r.code)).length,
    checked: rows.filter((r) => r.code === 'checked').length,
    clear: rows.length > 0 && blocked.length === 0 && bag <= LIMIT.bag,
  };
}

// 같은 카테고리, 같은 종류에서 용량이 확인된 100ml 이하 제품을 찾는다.
// 순서: 같은 제품의 작은 용량, 순위가 바로 아래인 제품, 그다음 위 순위 제품
export function alternatives(it, data, taken = [], limit = 2) {
  const cat = data.categories.find((c) => c.id === it.cat);
  if (!cat) return [];
  const me = cat.items.find((x) => x.id === it.id);
  if (!me) return [];
  const fits = (x) => (x.sizes || []).filter((s) => s.ml <= LIMIT.container).sort((a, b) => b.ml - a.ml)[0];
  const out = [];
  const own = fits(me);
  if (own) out.push({ item: me, size: own, why: '같은 제품의 작은 용량' });
  const rest = cat.items
    .filter((x) => x.id !== me.id && x.type === me.type && !x.solid && fits(x) && !taken.includes(x.id))
    .sort((a, b) => {
      const da = a.rank > me.rank ? a.rank - me.rank : 1000 + me.rank - a.rank;
      const db = b.rank > me.rank ? b.rank - me.rank : 1000 + me.rank - b.rank;
      return da - db;
    });
  for (const x of rest) out.push({ item: x, size: fits(x), why: x.rank > me.rank ? '차순위 제품' : '같은 종류의 위 순위 제품' });
  return out.slice(0, limit);
}

// ---- URL ----
const clean = (s) => String(s).replace(/[~,]/g, ' ').trim().slice(0, 40);
const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 10) / 10 : null; };

export function encodeItems(items) {
  return items.map((it) => {
    if (it.kind === 'battery') return `b~${it.wh}`;
    const tail = (it.place === 'checked' ? '~c' : '') + (it.pour ? `~p${it.pour}` : '');
    return (it.id ? `${it.id}~${it.ml}` : `x~${clean(it.name)}~${it.ml}`) + tail;
  }).join(',');
}

export function findItem(data, id, prefer) {
  const cats = [...data.categories].sort((a, b) => (b.id === prefer) - (a.id === prefer));
  for (const c of cats) { const x = c.items.find((i) => i.id === id); if (x) return { item: x, cat: c }; }
  return null;
}

export function decodeItems(str, data, prefer) {
  const items = []; let lost = 0;
  for (const part of String(str || '').split(',').filter(Boolean).slice(0, 40)) {
    const f = part.split('~');
    if (f[0] === 'b') { const wh = num(f[1], 2000); if (wh) items.push({ kind: 'battery', wh }); else lost++; continue; }
    const custom = f[0] === 'x';
    const ml = num(f[custom ? 2 : 1], 5000);
    const flags = f.slice(custom ? 3 : 2);
    const pour = num((flags.find((x) => /^p\d/.test(x)) || '').slice(1), LIMIT.container);
    const base = { kind: 'liquid', ml, place: flags.includes('c') ? 'checked' : 'bag', ...(pour ? { pour } : {}) };
    if (!ml) { lost++; continue; }
    if (custom) { const name = clean(f[1]); if (name) items.push({ ...base, name, type: 'etc' }); else lost++; continue; }
    const hit = findItem(data, f[0], prefer);
    if (!hit) { lost++; continue; }
    items.push({ ...base, id: hit.item.id, cat: hit.cat.id, name: hit.item.name, type: hit.item.type, solid: hit.item.solid });
  }
  return { items, lost };
}

export function toItem(x, catId, ml) {
  return { kind: 'liquid', id: x.id, cat: catId, name: x.name, type: x.type, solid: x.solid, ml, place: 'bag' };
}

// 첫 화면 예시: 카테고리마다 용량이 확인된 가장 높은 순위 제품 (스킨케어는 토너)
export function preset(data) {
  const out = [];
  for (const c of data.categories) {
    const x = c.items.find((i) => i.sizes?.length && !i.solid && (c.id !== 'skincare' || i.type === 'toner') && !out.some((o) => o.id === i.id));
    if (x) out.push(toItem(x, c.id, x.sizes[0].ml));
  }
  return out;
}

export function checklistText(items, trip, week, url) {
  const j = judgeAll(items, trip);
  const line = (r) => `[ ] ${r.it.name || `보조배터리 ${r.it.wh}Wh`}${r.it.ml ? ` ${r.it.pour ? `${r.it.pour}ml 용기에 덜기` : `${r.it.ml}ml`}` : ''}`;
  const pick = (...codes) => j.rows.filter((r) => codes.includes(r.code)).map(line);
  const out = [`출국 전 패킹 체크리스트 (${trip === 'dom' ? '국내선' : '한국 출발 국제선'})`];
  const add = (t, l) => { if (l.length) out.push('', t, ...l); };
  add(trip === 'dom' ? '기내 가방' : `1L 지퍼백 (${j.bag}/1000ml)`, pick('ok'));
  add('위탁 수하물', pick('checked'));
  add('기내에 직접 휴대', pick('bat-ok', 'bat-ask'));
  add('아직 해결 안 됨', pick('over', 'bat-no', 'bat-many'));
  out.push('', `제품 순위: GenRank.com, 측정 주 ${week} 주차`, url);
  return out.join('\n');
}
