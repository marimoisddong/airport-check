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
