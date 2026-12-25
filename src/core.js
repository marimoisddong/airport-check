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

// 노선. 액체 100ml·1L 기준은 국제선이 같고, 미국·호주행은 가루 제한이 더 있다.
export const ROUTES = {
  intl: { name: '국제선 일반', code: '해외', rule: '액체는 용기당 100ml, 1L 지퍼백 1개. 보조배터리 2개.' },
  us: { name: '미국행', code: '미국', rule: '액체 기준은 같아요. 가루는 용기당 350ml 이상이면 기내에 못 들고 타요.' },
  au: { name: '호주행', code: '호주', rule: '액체 기준은 같아요. 소금 같은 무기 가루는 1인당 350ml(350g) 미만만 돼요.' },
  dom: { name: '국내선', code: '국내', rule: '액체는 용량 제한이 없어요. 보조배터리 2개 제한은 똑같아요.' },
};
export const POWDER = 350;

export const mahToWh = (mah, volt = 3.7) => Math.round((mah * volt) / 100) / 10;
export const container = (it) => it.pour || it.ml;

// 지퍼백은 1인당 1개. 일행이 있으면 큰 것부터 가장 덜 찬 지퍼백에 나눠 담는다. 못 담은 것은 rest에 남는다
export const PEOPLE = { min: 1, max: 6 };
export function splitBags(volumes, people = 1) {
  const bags = Array.from({ length: people }, () => ({ ml: 0, idx: [] })); const rest = [];
  const order = volumes.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [v, i] of order) { const b = bags.filter((x) => x.ml + v <= LIMIT.bag + 1e-6).sort((x, y) => x.ml - y.ml)[0]; if (b) { b.ml = Math.round((b.ml + v) * 10) / 10; b.idx.push(i); } else rest.push(i); }
  return { bags, rest };
}
export function judgeAll(items, trip = 'intl', people = 1) {
  let batteries = 0, powder = 0;
  const rows = items.map((it) => {
    if (it.kind === 'battery') {
      batteries += 1;
      if (it.wh > LIMIT.whMax) return { it, code: 'bat-no' };
      if (batteries > LIMIT.batteries * people) return { it, code: 'bat-many' };
      if (it.wh > LIMIT.whFree) return { it, code: 'bat-ask' };
      return { it, code: 'bat-ok' };
    }
    if (it.place === 'checked') return { it, code: 'checked' };
    if (it.kind === 'powder') {
      powder += it.g;
      if (trip === 'us' && it.g >= POWDER) return { it, code: 'pow-no' };
      return { it, code: trip === 'au' && powder >= POWDER * people ? 'pow-ask' : 'pow-ok' };
    }
    if (it.air) return { it, code: 'steb' }; // 검색대를 지난 뒤 산 밀봉 면세품은 지퍼백에 안 넣는다
    if (trip === 'dom') return { it, code: 'ok' };
    if (container(it) > LIMIT.container) return { it, code: 'over' };
    return { it, code: 'ok' };
  });
  const bag = trip === 'dom' ? 0 : rows.filter((r) => r.code === 'ok').reduce((s, r) => s + container(r.it), 0);
  const okIdx = rows.map((r, i) => (r.code === 'ok' ? i : -1)).filter((i) => i >= 0);
  const cut = trip === 'dom' ? { bags: [], rest: [] } : splitBags(okIdx.map((i) => container(rows[i].it)), people);
  const bags = cut.bags.map((b) => ({ ml: b.ml, idx: b.idx.map((k) => okIdx[k]).sort((a, c) => a - c) })); const cap = LIMIT.bag * people; const overflow = bag > cap || (people > 1 && cut.rest.length > 0);
  const blocked = rows.filter((r) => ['over', 'bat-no', 'bat-many', 'pow-no'].includes(r.code));
  return {
    rows, bag, blocked,
    left: cap - bag, cap, bags, rest: cut.rest.map((k) => okIdx[k]),
    overflow,
    pass: rows.filter((r) => ['ok', 'steb', 'bat-ok', 'bat-ask', 'pow-ok', 'pow-ask'].includes(r.code)).length,
    checked: rows.filter((r) => r.code === 'checked').length,
    toCheck: rows.filter((r) => ['checked', 'over', 'pow-no'].includes(r.code)).length,
    clear: rows.length > 0 && blocked.length === 0 && !overflow,
  };
}

// 같은 카테고리, 같은 종류에서 용량이 확인된 100ml 이하 제품을 찾는다.
// 순서: 같은 제품의 작은 용량, 순위가 바로 아래인 제품, 그다음 위 순위 제품
export function alternatives(it, data, taken = [], limit = 2, max = LIMIT.container) {
  if (!it.id) return byType(it, data, taken, limit, max);
  const cat = data.categories.find((c) => c.id === it.cat);
  if (!cat) return [];
  const me = cat.items.find((x) => x.id === it.id);
  if (!me) return [];
  const fits = (x) => (x.sizes || []).filter((s) => s.ml <= max).sort((a, b) => b.ml - a.ml)[0];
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

// 순위에 없는 제품(직접 입력, 현지 구매)은 종류만 보고 순위 위에서부터 고른다
function byType(it, data, taken, limit, max) {
  const out = []; const seen = new Set(taken);
  for (const c of data.categories) for (const x of c.items) {
    if (x.type !== it.type || x.solid || seen.has(x.id)) continue;
    const size = (x.sizes || []).filter((s) => s.ml <= max).sort((a, b) => b.ml - a.ml)[0];
    if (size) { seen.add(x.id); out.push({ item: x, size, cat: c.id, why: 'AI 추천 순위 제품' }); }
  }
  return out.sort((a, b) => a.item.rank - b.item.rank).slice(0, limit);
}
export function guessType(name) {
  if (/향수|퍼퓸|코롱|perfume/i.test(name)) return 'perfume';
  return typeOf(name, 'skincare') || 'etc';
}

// ---- 왕복: 가는 편과 오는 편은 같은 파우치를 쓰되 위탁·덜기 선택은 따로 기억한다 ----
export function legRows(st) {
  if (st.leg !== 'back') return st.items.map((ref) => ({ ref, list: 'items', it: ref }));
  const eff = (ref) => ({ ...ref, place: ref.bplace || ref.place, pour: ref.bpour || ref.pour });
  return [...st.items.filter((x) => !x.gone).map((ref) => ({ ref, list: 'items', it: eff(ref) })), ...st.buys.map((ref) => ({ ref, list: 'buys', it: eff(ref) }))];
}
export const legItems = (st) => legRows(st).map((r) => r.it);
export const demoBuys = () => [
  { kind: 'liquid', name: '시내에서 산 토너', type: 'toner', ml: 200, place: 'bag' },
  { kind: 'liquid', name: '시내에서 산 향수', type: 'perfume', ml: 100, place: 'bag' },
  { kind: 'liquid', name: '공항 면세점 위스키', type: 'etc', ml: 700, place: 'bag', air: true },
];

// ---- URL ----
const clean = (s) => String(s).replace(/[~,]/g, ' ').trim().slice(0, 40);
const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 10) / 10 : null; };

export function encodeItems(items) {
  return items.map((it) => {
    if (it.kind === 'battery') return `b~${it.wh}`;
    const tail = (it.place === 'checked' ? '~c' : '') + (it.pour ? `~p${it.pour}` : '') + (it.air ? '~a' : '') + (it.gone ? '~g' : '') + (it.bplace ? (it.bplace === 'checked' ? '~C' : '~B') : '') + (it.bpour ? `~P${it.bpour}` : '');
    if (it.kind === 'powder') return `w~${clean(it.name)}~${it.g}${tail}`;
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
    if (f[0] === 'w') { const g = num(f[2], 5000), name = clean(f[1] || ''); if (g && name) items.push({ kind: 'powder', name, g, place: f.slice(3).includes('c') ? 'checked' : 'bag', ...(f.includes('g', 3) ? { gone: true } : {}), ...(f.includes('C', 3) ? { bplace: 'checked' } : {}) }); else lost++; continue; }
    const custom = f[0] === 'x';
    const ml = num(f[custom ? 2 : 1], 5000);
    const flags = f.slice(custom ? 3 : 2);
    const pour = num((flags.find((x) => /^p\d/.test(x)) || '').slice(1), LIMIT.container);
    const bpour = num((flags.find((x) => /^P\d/.test(x)) || '').slice(1), LIMIT.container);
    const base = { kind: 'liquid', ml, place: flags.includes('c') ? 'checked' : 'bag', ...(pour ? { pour } : {}), ...(flags.includes('a') ? { air: true } : {}), ...(flags.includes('g') ? { gone: true } : {}), ...(flags.includes('C') ? { bplace: 'checked' } : flags.includes('B') ? { bplace: 'bag' } : {}), ...(bpour ? { bpour } : {}) };
    if (!ml) { lost++; continue; }
    if (custom) { const name = clean(f[1]); if (name) items.push({ ...base, name, type: guessType(name) }); else lost++; continue; }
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

export function checklistText(items, trip, week, url, leg = 'out', people = 1) {
  const j = judgeAll(items, trip, people);
  const size = (it) => it.kind === 'powder' ? ` ${it.g}g` : it.ml ? ` ${it.pour ? `${it.pour}ml 용기에 덜기` : `${it.ml}ml`}` : '';
  const line = (r) => `[ ] ${r.it.name || `보조배터리 ${r.it.wh}Wh`}${size(r.it)}`;
  const pick = (...codes) => j.rows.filter((r) => codes.includes(r.code)).map(line);
  const out = [`${leg === 'back' ? '귀국' : '출국'} 전 패킹 체크리스트 (${ROUTES[trip].name}${leg === 'back' ? ', 오는 편' : ''})`];
  const add = (t, l) => { if (l.length) out.push('', t, ...l); };
  if (people > 1 && trip !== 'dom') j.bags.forEach((b, k) => add(`${k + 1}번 지퍼백 (${b.ml}/1000ml)`, b.idx.map((i) => line(j.rows[i]))));
  else add(trip === 'dom' ? '기내 가방' : `1L 지퍼백 (${j.bag}/1000ml)`, pick('ok'));
  add('밀봉 면세품 봉투 (뜯지 않기)', pick('steb'));
  add('위탁 수하물', pick('checked'));
  add('기내에 직접 휴대', pick('bat-ok', 'bat-ask', 'pow-ok', 'pow-ask'));
  add('아직 해결 안 됨', pick('over', 'bat-no', 'bat-many', 'pow-no'));
  out.push('', `제품 순위: GenRank.com, 측정 주 ${week} 주차`, url);
  return out.join('\n');
}

// ---- 순위 전체 판정: 용량이 확인된 제품을 세 갈래로 나눈다 ----
export function typeStats(data) {
  const seen = new Set(); const m = {};
  for (const c of data.categories) for (const x of c.items) {
    if (!x.sizes?.length || !x.type || x.solid || seen.has(x.id)) continue;
    seen.add(x.id);
    const over = x.sizes.filter((s) => s.ml > LIMIT.container).length;
    const t = (m[x.type] ||= { type: x.type, n: 0, pass: 0, mixed: 0, held: 0 });
    t.n += 1; t[over === 0 ? 'pass' : over === x.sizes.length ? 'held' : 'mixed'] += 1;
  }
  const rows = Object.values(m).sort((a, b) => a.pass / a.n - b.pass / b.n || b.n - a.n);
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  return { rows, n: sum('n'), pass: sum('pass'), mixed: sum('mixed'), held: sum('held') };
}

// 조건을 빠짐없이 넣어 AI에게 다시 묻는 질문
export function askText(it, left) {
  const what = it ? TYPE_LABEL[it.type] : '화장품';
  return `한국에서 출발하는 국제선을 타요. 기내에 들고 탈 제품을 추천해 주세요. 종류: ${it?.type === 'etc' ? it.name : what}. 조건: 용기 하나가 ${LIMIT.container}ml 이하${left > 0 && left < LIMIT.bag ? `, 1L 지퍼백에 남은 자리 ${left}ml 안` : ''}. 제품마다 용기 용량(ml)과 확인한 출처를 같이 적고, 용량을 모르면 모른다고 해 주세요.`;
}

// ---- 출국일 ----
const day = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3] ? d : null; };
export function dday(date, now = new Date()) { const d = day(date); return d ? Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5) : null; }
export function makeIcs(date, text, url, now = new Date()) {
  const d = day(date); const eve = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  const p = (n) => String(n).padStart(2, '0'); const ymd = `${eve.getFullYear()}${p(eve.getMonth() + 1)}${p(eve.getDate())}`;
  const e = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const fold = (l) => { const out = ['']; let size = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (size + b > 72) { out.push(''); size = 0; } out[out.length - 1] += ch; size += b; } return out.join('\r\n '); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//airport-check//KO', 'BEGIN:VEVENT', `UID:${ymd}-${now.getTime()}@airport-check`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${ymd}T210000`, `DTEND:${ymd}T213000`, `SUMMARY:${e('내일 출국! 파우치 마지막 확인')}`, `DESCRIPTION:${e(text)}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${e('파우치 마지막 확인')}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

// ---- 저장해 둔 파우치와 이번 주 순위 비교 ----
export function snapshot(items, data) {
  const out = {};
  for (const it of items) if (it.id) { const h = findItem(data, it.id, it.cat); if (h) out[it.id] = { n: it.name, r: h.item.rank, c: h.cat.id }; }
  return out;
}
export function rankNews(saved, data) {
  if (!saved?.snap || !saved.week || saved.week === data.week) return [];
  return Object.entries(saved.snap).map(([id, s]) => { const x = data.categories.find((c) => c.id === s.c)?.items.find((i) => i.id === id); return { name: s.n, from: s.r, to: x ? x.rank : null }; });
}
// 순위에서 빠진 제품도 저장한 파우치에서는 사라지지 않게 직접 입력 항목으로 바꾼다
export function keepLost(saved, data) {
  return String(saved?.items || '').split(',').map((p) => { const [id, ...rest] = p.split('~'); const s = saved.snap?.[id]; return s && !findItem(data, id) ? `x~${clean(s.n)}~${rest.join('~')}` : p; }).join(',');
}

// ---- 이름만 듣고 사면 걸릴 수 있는 순위 제품: 100ml 넘는 용량이 확인된 것 ----
export function riskList(data) {
  const seen = new Set(); const out = [];
  for (const c of data.categories) for (const x of c.items) {
    if (!x.type || x.solid || seen.has(x.id)) continue;
    const big = (x.sizes || []).filter((s) => s.ml > LIMIT.container).sort((a, b) => a.ml - b.ml);
    if (!big.length) continue;
    seen.add(x.id);
    const safe = x.sizes.filter((s) => s.ml <= LIMIT.container).sort((a, b) => b.ml - a.ml)[0] || null;
    out.push({ item: x, cat: c.id, big, safe });
  }
  return out.sort((a, b) => !!a.safe - !!b.safe || a.item.rank - b.item.rank);
}
export const RANK_CUT = 50;
export function move(x) { // 지난주와 비교
  if (x.prev == null || x.prev > RANK_CUT) return { code: 'new', text: '이번 주 50위 안에 새로 들어옴' };
  if (x.prev === x.rank) return { code: 'same', text: '지난주와 같음' };
  return x.prev > x.rank ? { code: 'up', text: `지난주보다 ${x.prev - x.rank}계단 오름` } : { code: 'down', text: `지난주보다 ${x.rank - x.prev}계단 내림` };
}

// ---- 순위 전체 교차: 제품 중 액체류 규정 대상이 몇 개인가 (브랜드 이름만 있는 항목과 스틱·고체 제외) ----
export function scope(data) {
  const m = new Map();
  for (const c of data.categories) for (const x of c.items) if (x.type) m.set(x.id, !x.solid);
  return { n: m.size, liquid: [...m.values()].filter(Boolean).length };
}

// ---- 1L에 맞춰 자동 정리: 가장 많은 개수를 남기고, 같으면 지퍼백을 더 꽉 채우는 조합 ----
export function bestFit(volumes, cap = LIMIT.bag) {
  const unit = 10, C = cap * unit; // 0.1ml까지 계산
  let best = new Map([[0, []]]); // 합계 -> 남길 번호
  volumes.forEach((v, i) => {
    const next = new Map(best);
    for (const [sum, keep] of best) { const s = sum + Math.round(v * unit); if (s <= C && (!next.has(s) || next.get(s).length < keep.length + 1)) next.set(s, [...keep, i]); }
    best = next;
  });
  return [...best].sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0][1];
}

// ---- 바로 확인: "독도 토너", "토너 200ml", "20000mAh" 같은 한 줄 입력을 판정한다 ----
export function quickCheck(text, data) {
  const t = String(text || '').trim().slice(0, 60);
  if (!t) return null;
  const bat = /(\d+(?:\.\d+)?)\s*(mah|wh)/i.exec(t.replace(/,/g, ''));
  if (bat) { const wh = /mah/i.test(bat[2]) ? mahToWh(+bat[1]) : +bat[1]; return wh > 0 && wh <= 2000 ? { kind: 'battery', wh } : { kind: 'none', text: t }; }
  const m = /(\d+(?:\.\d+)?)\s*(?:ml|㎖|미리|밀리)/i.exec(t);
  const ml = m ? +m[1] : null;
  const words = (m ? t.replace(m[0], ' ') : t).toLowerCase().split(/\s+/).filter(Boolean);
  const seen = new Set(); const hits = [];
  if (words.length) for (const c of data.categories) for (const x of c.items) {
    if (!x.type || seen.has(x.id) || (ml && x.solid)) continue;
    const n = x.name.toLowerCase().replace(/\s/g, '');
    if (words.every((w) => n.includes(w))) { seen.add(x.id); hits.push({ item: x, cat: c.id }); }
  }
  hits.sort((a, b) => !!b.item.sizes - !!a.item.sizes || a.item.rank - b.item.rank);
  if (!hits.length && !(ml > 0 && ml <= 5000)) return { kind: 'none', text: t };
  return { kind: 'liquid', ml: ml > 0 && ml <= 5000 ? ml : null, name: words.join(' '), hits: hits.slice(0, 3), more: Math.max(0, hits.length - 3) };
}

// ---- 카테고리별 검색대 리스크 ----
// 통과율: 용량이 확인된 제품 중 어떤 용량을 사도 100ml 이하인 비율
// 리스크 지수(0~100): 걸리는 용량이 있는 제품 비율 × AI 답변이 용량을 안 적은 비율 × 100
export function catRisk(data) {
  return CATS.map((c) => {
    const items = data.categories.find((k) => k.id === c.id).items.filter((x) => x.type && !x.solid);
    const known = items.filter((x) => x.sizes?.length);
    const held = known.filter((x) => x.sizes.some((s) => s.ml > LIMIT.container)).length;
    const top = known.filter((x) => x.rank <= 10);
    const a = data.answers?.categories.find((k) => k.id === c.key.replace('products-beauty-', '')) || { n: 0, size: 0 };
    const silent = a.n ? (a.n - a.size) / a.n : 0;
    return { id: c.id, label: c.label, total: items.length, known: known.length, held, pass: known.length ? Math.round((1 - held / known.length) * 100) : null,
      top: top.length, topHeld: top.filter((x) => x.sizes.some((s) => s.ml > LIMIT.container)).length, answers: a.n, silent: a.n - a.size, index: known.length ? Math.round((held / known.length) * silent * 100) : null };
  }).filter((r) => r.known).sort((a, b) => b.index - a.index);
}

// ---- 브랜드 ----
export const BRANDS = [
  ['roundlab', '라운드랩', /라운드랩|round ?lab/i], ['torriden', '토리든', /토리든|torriden/i], ['aestura', '에스트라', /에스트라|aestura/i], ['illiyoon', '일리윤', /일리윤|illiyoon/i],
  ['laroche-posay', '라로슈포제', /라로슈포제|roche/i], ['dr-g', '닥터지', /닥터지|dr\.?g\b/i], ['cosrx', '코스알엑스', /코스알엑스|cosrx/i], ['innisfree', '이니스프리', /이니스프리|innisfree/i],
  ['cetaphil', '세타필', /세타필|cetaphil/i], ['anua', '아누아', /아누아|anua/i], ['goodal', '구달', /구달|goodal/i], ['skin1004', '스킨1004', /스킨1004|skin1004/i], ['snature', '에스네이처', /에스네이처/],
  ['medicube', '메디큐브', /메디큐브|medicube/i], ['iope', '아이오페', /아이오페|iope/i], ['tonymoly', '토니모리', /토니모리/], ['dalba', '달바', /달바/], ['beauty-of-joseon', '조선미녀', /조선미녀|joseon/i],
  ['sulwhasoo', '설화수', /설화수/], ['physiogel', '피지오겔', /피지오겔/], ['himalaya', '히말라야', /히말라야/], ['numbuzin', '넘버즈인', /넘버즈인/], ['jo-malone', '조말론', /조 ?말론|jo malone/i],
  ['byredo', '바이레도', /바이레도|byredo/i], ['chanel', '샤넬', /샤넬|chanel/i], ['dior', '디올', /디올|dior|sauvage/i], ['tom-ford', '톰포드', /톰 ?포드|tom ford/i], ['diptyque', '딥티크', /딥[티디]크|diptyque/i],
  ['maison-margiela', '메종 마르지엘라', /마르지엘라|margiela/i], ['baccarat', '바카라', /baccarat|바카라/i], ['creed', '크리드', /크리드|creed/i],
].map(([slug, name, re]) => ({ slug, name, re }));
export const brandUrl = (root, b) => `${root}brand/${b.slug}/`;
export const brandOf = (name) => BRANDS.find((b) => b.re.test(name)) || null;
// 순위에 제품이 있고 용량이 하나라도 확인된 브랜드만 페이지를 만든다
export function brandList(data) {
  return BRANDS.map((b) => {
    const seen = new Set(); const products = []; let entity = null;
    for (const c of data.categories) for (const x of c.items) {
      if (!b.re.test(x.name) || seen.has(x.id)) continue;
      seen.add(x.id);
      if (x.type) products.push({ item: x, cat: c.id }); else entity ||= { item: x, cat: c.id };
    }
    products.sort((p, q) => !!q.item.sizes - !!p.item.sizes || p.item.rank - q.item.rank);
    const known = products.filter((p) => p.item.sizes?.length);
    return { ...b, products, entity, known: known.length, held: known.filter((p) => p.item.sizes.some((s) => s.ml > LIMIT.container)).length };
  }).filter((b) => b.known);
}

// ---- 여행 일수에 맞춘 필요 용량: 하루 사용량(ml) ----
// 근거가 있는 값(src)과 우리가 정한 어림값을 나눠 두고, 화면에서 직접 바꿀 수 있다
export const USE = {
  sun: { ml: 3, how: '얼굴만, 1회 1ml씩 하루 3번', why: '권장 두께 2mg/㎠ × 한국인 얼굴 404~456㎠ = 0.8~0.9g', src: '다음 뉴스 (얼굴 면적: 서울대병원)', url: 'https://v.daum.net/v/20250502073030502' },
  cream: { ml: 2.5, how: '얼굴과 목, 1회 1.25g씩 하루 2번', why: '핑거팁 유닛 2.5개 × 0.5g', src: 'The Deconstruct (Long·Finlay 1991 인용)', url: 'https://thedeconstruct.in/blogs/skin-information/how-much-moisturizer-should-you-apply' },
  toner: { ml: 4, how: '1회 2ml씩 하루 2번' },
  cleanser: { ml: 4, how: '1회 2ml씩 하루 2번' },
  serum: { ml: 1, how: '1회 0.5ml씩 하루 2번' },
  perfume: { ml: 0.5, how: '1회 0.1ml씩 하루 5번' },
};
export const DAYS = { min: 1, max: 30, start: 4 };
export const perDay = (type, use = {}) => use[type] ?? USE[type]?.ml ?? null;
export const needMl = (type, days, use) => { const d = perDay(type, use); return d === null ? null : Math.ceil(d * days); };
export const POTS = [10, 30, 50, 100]; // 덜어 담는 공병 크기
export const potFor = (type, days, use) => { const n = needMl(type, days, use); return n === null ? 100 : POTS.find((p) => p >= n) || 100; };

// ---- GenRank 순위가 파우치를 짠다: 종류마다 순위 위에서부터 보고, 처음 통과하는 제품을 담는다 ----
export const SLOTS = ['cleanser', 'toner', 'serum', 'cream', 'sun', 'perfume'];
const SLOT_CAT = { cleanser: 'skincare', toner: 'skincare', serum: 'serum', cream: 'cream', sun: 'suncare', perfume: 'perfume' };
export function composeByRank(data, days, slots = SLOTS, use = {}) {
  return SLOTS.filter((s) => slots.includes(s)).map((slot) => {
    const cat = SLOT_CAT[slot]; const need = needMl(slot, days, use); const skipped = [];
    for (const x of [...data.categories.find((c) => c.id === cat).items].sort((a, b) => a.rank - b.rank)) {
      if (x.type !== slot || x.solid) continue;
      const fit = (x.sizes || []).filter((s) => s.ml <= LIMIT.container).sort((a, b) => a.ml - b.ml);
      if (!fit.length) { skipped.push({ item: x, why: x.sizes?.length ? 'over' : 'unknown' }); continue; }
      const size = fit.find((s) => s.ml >= need) || fit.at(-1);
      return { slot, cat, item: x, size, need, skipped, lasts: Math.floor(size.ml / perDay(slot, use)) };
    }
    return { slot, cat, item: null, need, skipped };
  }).sort((a, b) => (a.item?.rank ?? 999) - (b.item?.rank ?? 999));
}

// ---- 완성본: 걸린 것과 넘친 것을 최소한으로 고친 조합 ----
// 화장품은 필요한 만큼 작은 용기에 덜고, 덜 수 없는 것은 부친다. 그래도 1L를 넘으면 큰 것부터 덜고 마지막에 부친다.
export function planPack(items, trip, days, use = {}, people = 1) {
  const ops = []; const next = items.map((it) => ({ ...it }));
  const set = (i, op, ml) => { const old = ops.find((o) => o.i === i); if (old) Object.assign(old, { op, ml }); else ops.push({ i, op, ml }); if (op === 'pour') next[i].pour = ml; else if (op === 'check') { next[i].place = 'checked'; delete next[i].pour; } else next[i].drop = true; };
  judgeAll(next, trip, people).rows.forEach((r, i) => {
    if (r.code === 'bat-no' || r.code === 'bat-many') set(i, 'del');
    else if (r.code === 'pow-no') set(i, 'check');
    else if (r.code === 'over') USE[r.it.type] ? set(i, 'pour', potFor(r.it.type, days, use)) : set(i, 'check');
  });
  const now = () => judgeAll(next.map((x) => (x.drop ? { ...x, kind: 'liquid', ml: 1, place: 'checked' } : x)), trip, people);
  while (now().overflow) { // 덜었을 때 자리가 가장 많이 나는 것부터
    const c = next.map((it, i) => ({ it, i, gain: it.kind === 'liquid' && !it.drop && !it.air && it.place !== 'checked' && USE[it.type] ? container(it) - potFor(it.type, days, use) : 0 })).sort((a, b) => b.gain - a.gain)[0];
    if (!c || c.gain <= 0) break;
    set(c.i, 'pour', potFor(c.it.type, days, use));
  }
  const j = now();
  if (j.overflow) {
    const idx = j.rows.map((r, i) => [r.code, i]).filter(([c]) => c === 'ok').map(([, i]) => i);
    if (people > 1) for (const i of j.rest) set(i, 'check');
    else { const keep = new Set(bestFit(idx.map((i) => container(next[i]))).map((k) => idx[k])); for (const i of idx) if (!keep.has(i)) set(i, 'check'); }
  }
  return { ops: ops.sort((a, b) => a.i - b.i), items: next.filter((x) => !x.drop), kept: next.map((x, i) => (x.drop ? -1 : i)).filter((i) => i >= 0) };
}

// 예시: 순위 위에서부터 100ml 이하 가장 큰 용량을 욕심껏 담으면 1L를 넘는다
export function demoFull(data) {
  const all = data.categories.flatMap((c) => c.items.filter((x) => x.type && !x.solid).map((x) => ({ x, c: c.id, s: (x.sizes || []).filter((v) => v.ml <= LIMIT.container).sort((a, b) => b.ml - a.ml)[0] }))).filter((r) => r.s).sort((a, b) => a.x.rank - b.x.rank || b.s.ml - a.s.ml);
  const out = []; let sum = 0;
  for (const r of all) { if (sum > LIMIT.bag) break; if (r.s.ml < 50 || out.some((o) => o.id === r.x.id)) continue; out.push(toItem(r.x, r.c, r.s.ml)); sum += r.s.ml; }
  return out;
}

// ---- 상위 추천의 100ml 초과 비율: 용량이 확인된 제품만 세고 미확인은 따로 센다 ----
export function topOver(data) {
  return CATS.map((c) => {
    const items = data.categories.find((k) => k.id === c.id).items.filter((x) => x.type && !x.solid);
    const count = (l) => { const known = l.filter((x) => x.sizes?.length); return { n: known.length, over: known.filter((x) => x.sizes.some((s) => s.ml > LIMIT.container)).length, unknown: l.length - known.length }; };
    return { id: c.id, label: c.label, top: count(items.filter((x) => x.rank <= 10)), rest: count(items.filter((x) => x.rank > 10)) };
  });
}
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// 표본이 5개 이상인 분야 중 상위 10위의 초과 비율이 가장 높은 곳
export const topFinding = (data) => topOver(data).filter((r) => r.top.n >= 5).sort((a, b) => b.top.over / b.top.n - a.top.over / a.top.n)[0] || null;

export const hasPrev = (data) => data.categories.some((c) => c.items.some((x) => x.prev != null));

// ---- 출국 전날 할 일: 담은 것에 따라 달라진다 ----
export function eveTasks(items, trip, leg = 'out', people = 1) {
  const j = judgeAll(items, trip, people); const by = (...c) => j.rows.filter((r) => c.includes(r.code)); const nm = (r) => r.it.name || `보조배터리 ${r.it.wh}Wh`;
  const list = (rows) => `${rows.slice(0, 2).map(nm).join(', ')}${rows.length > 2 ? ` 외 ${rows.length - 2}개` : ''}`;
  const out = [];
  if (j.blocked.length) out.push(['fix', `아직 걸리는 ${j.blocked.length}개 해결하기: ${list(j.blocked)}`]);
  const pour = j.rows.filter((r) => r.it.pour && r.code === 'ok'); if (pour.length) out.push(['pour', `작은 용기에 덜고 이름 적기: ${list(pour)}`]);
  if (trip !== 'dom' && by('ok').length) out.push(['zip', '지퍼백을 실제로 닫아 보기. 안 닫히면 하나 빼기'], ['front', '지퍼백을 가방 맨 위에 넣기. 검색대에서 꺼내야 해요']);
  if (people > 1 && trip !== 'dom' && by('ok').length) out.push(['share', `지퍼백 ${people}개를 한 사람이 하나씩 들기. 한 사람이 두 개는 못 들고 가요`]);
  if (by('checked').length) out.push(['case', `부칠 가방에 넣기: ${list(by('checked'))}`]);
  if (by('bat-ok', 'bat-ask').length) out.push(['bat', '보조배터리를 부칠 가방에서 빼서 들고 탈 가방으로 옮기기']);
  if (by('bat-ask').length) out.push(['ask', '100Wh 넘는 배터리는 항공사 승인 받기']);
  if (by('steb').length) out.push(['seal', '면세품 봉투와 영수증 그대로 두기. 뜯지 않기']);
  out.push(['id', leg === 'back' ? '여권과 돌아오는 탑승권 확인하기' : trip === 'dom' ? '신분증과 탑승권 확인하기' : '여권 유효기간과 탑승권 확인하기']);
  return out.map(([k, text]) => ({ key: `eve-${k}`, text }));
}

// ---- 순위를 몇 위까지 내려가야 들고 탈 수 있는 제품이 나오나 ----
// 비율이 아니라 순위표를 위에서부터 읽은 결과라 표본 크기에 흔들리지 않는다
export function firstPass(data) {
  const picks = composeByRank(data, DAYS.start); const over = (x) => x.skipped.filter((s) => s.why === 'over');
  const far = picks.filter((x) => x.item && over(x).length).sort((a, b) => b.item.rank - a.item.rank)[0];
  return far ? { ...far, over: over(far), unknown: far.skipped.length - over(far).length, none: picks.filter((x) => !x.item && over(x).length).map((x) => ({ slot: x.slot, over: over(x).length, unknown: x.skipped.length - over(x).length })) } : null;
}

// ---- AI 답변을 통째로 읽는다. 글은 기기 밖으로 나가지 않는다 ----
export const CARRY_WORDS = ['기내', '비행기', '수하물', '액체류', '지퍼백', '보안검색', '보안 검색'];
export const plainText = (t) => String(t).replace(/\]\([^)]*\)/g, ']').replace(/https?:\/\/\S+/g, ''); // 링크 주소는 빼고 보이는 글만
const squash = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const words = (s) => s.toLowerCase().split(/[^0-9a-z가-힣]+/).filter((w) => w.length > 1);
const COSME = /토너|스킨|세럼|앰플|에센스|크림|로션|에멀전|선스틱|클렌|폼|워시|오일|미스트|향수|퍼퓸|샴푸|바디|젤|밤\b/;
// 글에 적힌 가격: 25,000원 / 2만원대 / 2만 5천원
export function priceIn(l) {
  const a = l.match(/(\d{1,3}(?:,\d{3})+|\d{4,7})\s*원/); if (a) return +a[1].replace(/,/g, '');
  const b = l.match(/(\d+(?:\.\d+)?)\s*만\s*(?:(\d)\s*천)?\s*원/); return b ? Math.round(b[1] * 10000) + (b[2] ? b[2] * 1000 : 0) : null;
}
export function readAnswer(text, data) {
  const list = []; const known = new Set();
  for (const c of data.categories) for (const x of c.items) if (x.type && !known.has(x.id)) { known.add(x.id); list.push({ x, cat: c.id, key: squash(x.name), w: [...new Set(words(x.name))] }); }
  list.sort((a, b) => b.key.length - a.key.length);
  const lines = plainText(text).slice(0, 12000).split(/\r?\n/).map((raw) => { const mark = /^[\s*_#>]*(?:\||\d+[.)위])/.test(raw); return { mark, l: raw.replace(/[*_#>`|\[\]]/g, ' ').replace(/^\s*(?:[-•·]|\d+(?:[.)위]|\s))\s*/, '').replace(/\s+/g, ' ').trim() }; }).filter((x) => x.l);
  const NOTE = /용량|사이즈|가격|이하|이상|정도|하세요|니다|어요|아요|해요|마다|반입/;
  const mls = (l) => [...l.replace(/,/g, '').matchAll(/(\d+(?:\.\d+)?)\s*(?:ml|㎖|밀리|미리)/gi)].map((m) => +m[1]).filter((n) => n > 0 && n <= 5000);
  const found = []; const seen = new Set(); let open = null, age = 0, last = null, far = 0; // last: 가격을 붙일 바로 앞 제품
  for (const { l, mark } of lines) {
    let s = squash(l); const here = []; const lw = new Set(words(l));
    for (const p of list) if (p.key.length >= 4 && s.includes(p.key)) { here.push(p); s = s.replace(p.key, '#'); }
    if (!here.length) { const best = list.filter((p) => p.w.length >= 3 && p.w.every((w) => lw.has(w) || s.includes(w))).sort((a, b) => b.w.length - a.w.length)[0] || list.filter((p) => p.w.length === 2 && p.key.length >= 7 && p.w.every((w) => s.includes(w)))[0]; if (best) here.push(best); }
    const v = mls(l), won = priceIn(l); const at = found.length;
    const pay = () => { if (found.length - at === 1 && won) found[at].won = won; if (found.length > at) { last = found.length - at === 1 ? found[at] : null; far = 0; } };
    if (here.length) {
      here.forEach((p, i) => { if (seen.has(p.x.id)) return; seen.add(p.x.id); found.push({ item: p.x, cat: p.cat, name: p.x.name, type: p.x.type, ml: here.length === 1 ? v[0] ?? null : v.length === here.length ? v[i] : null, from: 'text' }); });
      open = here.length === 1 ? found.find((f) => f.item?.id === here[0].x.id) : null; age = 0; pay(); continue;
    }
    age += 1; far += 1; if (mark) { open = null; last = null; } if (!v.length) { if (won && last && !last.won && far <= 5) last.won = won; continue; }
    const name = clean(l.slice(0, l.search(/\d+(?:\.\d+)?\s*(?:ml|㎖|밀리|미리)/i)).replace(/[\s:(,\-–—]+$/, ''));
    const product = l.length <= 90 && name.length >= 2 && !NOTE.test(name) && !CARRY_WORDS.some((w) => l.includes(w)) && (mark || COSME.test(name));
    if (open && open.ml === null && age <= 5 && !product) { open.ml = v[0]; if (won && !open.won) open.won = won; continue; }
    if (product) {
      if (name.length >= 2 && !seen.has(name)) { seen.add(name); found.push({ name, type: guessType(name), ml: v[0], from: 'text' }); open = null; pay(); }
    }
  }
  for (const f of found) if (f.ml === null) { const z = f.item?.sizes?.[0]; if (z) Object.assign(f, { ml: z.ml, from: 'data' }); else f.from = null; }
  for (const f of found) if (f.won) f.wonFrom = 'text'; else if (f.item?.price?.ml === f.ml) { f.won = f.item.price.won; f.wonFrom = 'data'; }
  return { found: found.slice(0, 40), carry: CARRY_WORDS.some((w) => plainText(text).includes(w)) };
}
export const answerItems = (r) => r.found.filter((f) => f.ml).map((f) => f.item ? toItem(f.item, f.cat, f.ml) : { kind: 'liquid', name: f.name, type: f.type, ml: f.ml, place: 'bag' });
// 맹점 요약: 용량을 빠뜨린 비율, 검색대 실패율, 버릴 뻔한 돈. 모르는 값은 분모와 합계에서 뺀다
export const failsAt = (f, trip = 'intl') => trip !== 'dom' && !!f.ml && f.ml > LIMIT.container && !f.item?.solid;
export function blindSpot(found, trip = 'intl') {
  const known = found.filter((f) => f.ml), held = known.filter((f) => failsAt(f, trip)), priced = held.filter((f) => f.won);
  return { n: found.length, missing: found.filter((f) => f.from !== 'text').length, known: known.length, held: held.length, loss: priced.reduce((s, f) => s + f.won, 0), priced: priced.length };
}
// 답변 여러 개를 읽어 개수만 남긴다 (주간 집계)
export function judgeAnswers(texts, data) {
  const out = { n: 0, read: 0, held: 0, products: 0, over: 0, unknown: 0, missing: 0, loss: 0, priced: 0 };
  for (const t of texts.filter((x) => x && x.trim())) {
    out.n += 1; const { found } = readAnswer(t, data); const over = found.filter((f) => f.ml > LIMIT.container && !f.item?.solid).length;
    const s = blindSpot(found); out.missing += s.missing; out.loss += s.loss; out.priced += s.priced;
    if (found.length) out.read += 1; if (over) out.held += 1; out.products += found.length; out.over += over; out.unknown += found.filter((f) => !f.ml).length;
  }
  return out;
}
