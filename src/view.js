// 상태 -> HTML 문자열. 빌드 때 미리 그리는 화면과 브라우저 화면이 같은 함수를 쓴다.
import { PEOPLE, LIMIT, CATS, TYPE_LABEL, catById, catUrl, itemUrl, judgeAll, alternatives, container, typeStats, riskList, move, scope, ROUTES, POWDER, legItems, legRows, catRisk, demoBuys, USE, DAYS, SLOTS, composeByRank, planPack, perDay, needMl, topFinding, pct, firstPass, potFor, readAnswer, answerItems, blindSpot, failsAt, hasPrev, eveTasks } from './core.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M7.500 12.500l3 3 6-6.500"/>',
  no: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>',
  tri: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17v.1"/>',
  save: '<path d="M12 4v11M7 10.500l5 5 5-5M4 20h16"/>',
  stop: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
  case: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V4h6v4M9 12v4M15 12v4"/>',
  battery: '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21.5 11v3M12 9.5l-2.5 3.5h4L11 16"/>',
  seal: '<path d="M5 8h14v12H5zM8 8V5h8v3M5 12h14"/><path d="M9.500 16l1.800 1.800 3.500-3.500"/>',
  round: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  link: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  drop: '<path d="M12 3.5c3.5 4.4 5.5 7.300 5.500 10a5.500 5.500 0 0 1-11 0c0-2.700 2-5.600 5.500-10z"/>',
  swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  ask: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M10 9a2 2 0 1 1 2.500 2v1M12.300 14v.1"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  retry: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n]}</svg>`;
const ext = (url, text, cls = '') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${text}${icon('link')}</a>`;
const btn = (act, text, extra = '', cls = 'btn') => `<button type="button" class="${cls}" data-act="${act}" ${extra}>${text}</button>`;
const api = (t = 'GenRank API') => `<span class="from api">${t}</span>`;
const own = (t = '직접 조사') => `<span class="from own">${t}</span>`;
const fromApi = (z) => z.src === '제품명 표기' || /^GenRank/.test(z.src);
const when = (d) => `<span class="nb">${d} 확인</span>`;
export const sizeFrom = (z, data) => `${fromApi(z) ? api() : own()} ${ext(z.url, z.src === '제품명 표기' ? '제품 이름에 적힌 용량' : esc(z.src))} · ${when(z.date || data.sizesCheckedAt)}`;
export const label = (it) => it.kind === 'battery' ? `보조배터리 ${it.wh}Wh` : it.name;

// ---- 병 그림 ----
const TINT = { sun: ['#f3c14b', '#8a5a00'], cream: ['#f4efe2', '#7b6f55'], serum: ['#cf7a2c', '#7a3d08'], perfume: ['#e9a79c', '#94483c'], toner: ['#a9cfe0', '#33677f'], cleanser: ['#a8d3bd', '#2f6a4c'], etc: ['#c9cfcc', '#5a6662'] };
function bottle(type, ml) {
  const s = Math.cbrt(ml / 100); // 부피에 맞춰 크기를 정한다
  const f = (n) => (n * s).toFixed(1); const [fill, line] = TINT[type] || TINT.etc;
  const a = `class="a" fill="${fill}" fill-opacity=".92" stroke="${line}" stroke-width="1.4"`, b = `class="b" fill="#33423d" stroke="#15211e" stroke-width=".8"`, c = `class="c" fill="none" stroke="${line}" stroke-width="1.4"`;
  const shine = (x, y, h) => `<path d="M${f(x)} ${f(y)}V${f(y + h)}" stroke="#fff" stroke-opacity=".75" stroke-width="${f(4)}" stroke-linecap="round" fill="none"/>`;
  switch (type) {
    case 'sun': return { w: 42 * s, h: 112 * s, d: `<path ${a} d="M0 0H${f(42)}L${f(36)} ${f(90)}H${f(6)}Z"/>${shine(10, 12, 62)}<rect ${b} x="${f(10)}" y="${f(90)}" width="${f(22)}" height="${f(22)}" rx="2"/>` };
    case 'cream': return { w: 68 * s, h: 58 * s, d: `<rect ${b} width="${f(68)}" height="${f(18)}" rx="3"/><rect ${a} x="${f(2)}" y="${f(18)}" width="${f(64)}" height="${f(40)}" rx="7"/>${shine(10, 27, 20)}` };
    case 'serum': return { w: 38 * s, h: 112 * s, d: `<rect ${b} x="${f(13)}" width="${f(12)}" height="${f(22)}" rx="4"/><rect ${b} x="${f(10)}" y="${f(20)}" width="${f(18)}" height="${f(14)}"/><rect ${a} y="${f(36)}" width="${f(38)}" height="${f(76)}" rx="6"/><path ${c} d="M${f(19)} ${f(36)}V${f(96)}"/>${shine(7, 48, 44)}` };
    case 'perfume': return { w: 58 * s, h: 98 * s, d: `<rect ${b} x="${f(19)}" width="${f(20)}" height="${f(26)}" rx="2"/><rect ${a} y="${f(30)}" width="${f(58)}" height="${f(68)}" rx="4"/><path ${c} d="M${f(29)} ${f(30)}V${f(88)}"/>${shine(8, 42, 40)}` };
    default: return { w: 44 * s, h: 118 * s, d: `<rect ${b} x="${f(11)}" width="${f(22)}" height="${f(20)}" rx="2"/><path ${a} d="M${f(13)} ${f(21)}H${f(31)}Q${f(44)} ${f(26)} ${f(44)} ${f(40)}V${f(112)}Q${f(44)} ${f(118)} ${f(38)} ${f(118)}H${f(6)}Q0 ${f(118)} 0 ${f(112)}V${f(40)}Q0 ${f(26)} ${f(13)} ${f(21)}Z"/>${shine(8, 46, 56)}` };
  }
}
const BAT = { w: 70, h: 38, d: '<rect fill="#33423d" width="64" height="38" rx="5"/><rect fill="#33423d" x="65" y="12" width="5" height="14"/><path d="M36 8L26 21h9l-3 10 11-14h-9z" fill="#f3c14b"/>' };
const shape = (it) => it.kind === 'battery' ? BAT : it.kind === 'powder' ? bottle('cream', Math.min(it.g, 600)) : bottle(it.type, container(it));
const amount = (it) => it.kind === 'battery' ? `${it.wh}Wh` : it.kind === 'powder' ? `${it.g}g` : `${container(it)}ml`;

// 상자 안에 줄을 바꿔 가며 들어갈 때까지 줄여 담는다. 바닥 가운데 정렬
function pack(list, x0, bottom, inW, inH, max = 1, gap = 8) {
  const src = list.map((e) => ({ ...e, ...shape(e.r.it) })).sort((a, b) => b.h - a.h);
  let lines = [], k = max;
  for (; k > 0.12; k -= 0.03) {
    lines = [[]]; let x = 0;
    for (const b of src) { const w = b.w * k + gap; if (x + w > inW + gap && x) { lines.push([]); x = 0; } lines.at(-1).push(b); x += w; }
    if (lines.reduce((t, l) => t + (l[0] ? l[0].h * k + gap : 0), 0) <= inH + gap && Math.max(0, ...src.map((b) => b.w * k)) <= inW) break;
  }
  const out = []; let y = bottom;
  for (const l of lines) {
    const w = l.reduce((t, b) => t + b.w * k + gap, -gap); let x = x0 + (inW - w) / 2;
    for (const b of l) { out.push({ ...b, k, x, y: y - b.h * k }); x += b.w * k + gap; }
    y -= (l[0]?.h || 0) * k + gap;
  }
  return out;
}
const put = (p) => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.k.toFixed(2)})">${p.d}</g>`;
const film = (x, y, w, h, open) => `<path d="M${x} ${y}H${x + w}V${y + h - 12}Q${x + w} ${y + h} ${x + w - 12} ${y + h}H${x + 12}Q${x} ${y + h} ${x} ${y + h - 12}Z" fill="#f3f8fa" fill-opacity=".6" stroke="#7f949c" stroke-width="1.6"/><path d="M${x + 16} ${y + 44}V${y + h - 26}M${x + w - 14} ${y + 60}V${y + h - 60}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M${x} ${y + 14}H${x + w}M${x} ${y + 20}H${x + w}" stroke="${open ? '#b0261c' : '#1d4f91'}" stroke-width="2" ${open ? 'stroke-dasharray="7 5"' : ''} fill="none"/><rect x="${open ? x + w / 2 : x + w - 36}" y="${y + 9}" width="24" height="16" rx="3" fill="${open ? '#b0261c' : '#1d4f91'}"/>`;
export function bagSvg(rows, name = '1L 지퍼백') {
  const W = 340, H = 236; const list = rows.filter((x) => x.code === 'ok').map((x) => ({ r: x }));
  return `<svg class="bag" viewBox="0 0 ${W} ${H}" role="img" aria-label="${name} 안에 액체류 ${list.length}개">${film(14, 12, 312, 216)}${pack(list, 26, 218, 288, 168).map(put).join('')}${list.length ? '' : '<text x="170" y="136" text-anchor="middle" font-size="15" fill="#4c5a55">지퍼백에 담을 액체가 없어요</text>'}</svg>`;
}

// ---- 첫 화면: 검색대에서 나온 제품이 지퍼백과 부칠 가방으로 나뉘어 담긴다 ----
const OUT = ['over', 'checked', 'pow-no']; const NO = ['bat-no', 'bat-many'];
export function stageSvg(st, j) {
  const dom = st.trip === 'dom'; const from = st.anim ?? Infinity;
  const all = j.rows.map((x, i) => ({ r: x, i }));
  const bag = all.filter((e) => e.r.code === 'ok'), out = all.filter((e) => OUT.includes(e.r.code)), hand = all.filter((e) => !['ok', ...OUT].includes(e.r.code));
  const H = hand.length ? 398 : 318; const order = new Map(all.filter((e) => e.i >= from).map((e, t) => [e.i, t]));
  const cell = (p, cls) => {
    const w = p.w * p.k, h = p.h * p.k, cx = p.x + w / 2, cy = p.y + h / 2; const bad = p.r.code === 'over' || p.r.code === 'pow-no' || NO.includes(p.r.code);
    const run = order.has(p.i) ? ` run ${cls}` : ''; const text = amount(p.r.it);
    return `<g class="it${run}" style="--x:${(52 - cx).toFixed(0)}px;--y:${(30 - cy).toFixed(0)}px;--mx:${(124 - cx).toFixed(0)}px;--my:${(64 - cy).toFixed(0)}px;--t:${Math.min(order.get(p.i) ?? 0, 14)}">${put(p)}${w >= 25 && h > 34 ? `<text x="${cx.toFixed(1)}" y="${(p.y + h * 0.72).toFixed(1)}" text-anchor="middle" class="ml">${text}</text>` : ''}${bad ? `<g transform="translate(${(p.x + w - 11).toFixed(1)} ${(p.y - 7).toFixed(1)})"><path d="M6 0h10l6 6v10l-6 6H6l-6-6V6z" fill="#b0261c" stroke="#fff" stroke-width="1.5"/><path d="M7 7l8 8M15 7l-8 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>` : ''}</g>`;
  };
  const say = `${dom ? '기내 가방' : st.people > 1 ? `1L 지퍼백 ${st.people}장` : '1L 지퍼백'}에 ${bag.length}개, 부칠 가방에 ${out.length}개${hand.length ? `, 따로 들기 ${hand.length}개` : ''}`;
  return `<svg class="stage" viewBox="0 0 360 ${H}" role="img" aria-label="${say}"><rect width="360" height="${H}" fill="#fff"/>
<rect width="360" height="34" fill="#dfe5e3"/><path d="M0 34H360" stroke="#33423d" stroke-width="4"/><rect x="0" width="104" height="34" fill="#24312d"/><path d="M14 6V34M30 6V34M46 6V34M62 6V34M78 6V34" stroke="#53655f" stroke-width="11"/><rect x="98" width="7" height="34" fill="#1d4f91"/><text x="118" y="22" class="lb">보안검색대</text>
<path d="M286 96V74Q286 66 294 66H312Q320 66 320 74V96" fill="none" stroke="#33423d" stroke-width="6"/><rect x="250" y="94" width="104" height="184" rx="12" fill="#e4d9c6" stroke="#6f5c3a" stroke-width="1.8"/><path d="M264 104V268M340 104V268" stroke="#cdbd9f" stroke-width="3"/><rect x="266" y="278" width="14" height="8" rx="3" fill="#33423d"/><rect x="324" y="278" width="14" height="8" rx="3" fill="#33423d"/>
<path d="M318 82l22 -14" stroke="#a65408" stroke-width="1.6"/><g transform="translate(330 44) rotate(14)"><path d="M0 6L6 0H20V32H0Z" fill="#f2a65a" stroke="#a65408" stroke-width="1.4"/><circle cx="10" cy="6" r="2.4" fill="#fff" stroke="#a65408"/><path d="M5 14v12M8 14v12M11.500 14v12M15 14v12" stroke="#15211e" stroke-width="1.600"/></g>
${pack(out, 258, 268, 88, 156, 0.78, 5).map((p) => cell(p, 'hop')).join('')}
${dom ? `<path d="M10 62Q10 50 22 50H226Q238 50 238 62V274Q238 284 226 284H22Q10 284 10 274Z" fill="#eef3f0" stroke="#17653f" stroke-width="2"/><path d="M96 50V42H152V50" fill="none" stroke="#17653f" stroke-width="4"/>` : `${st.people > 1 ? film(18, 44, 220, 236, false) : ''}${film(10, 50, 228, 236, j.overflow)}`}${pack(bag, 24, 276, 200, 192, 1.05, 7).map((p) => cell(p, 'fly')).join('')}
${bag.length ? '' : `<text x="124" y="180" text-anchor="middle" class="lb">${all.length ? '지퍼백은 비어 있어요' : '아래에서 제품을 담아 보세요'}</text>`}
<text x="124" y="306" text-anchor="middle" class="cap">${dom ? '기내 가방' : j.overflow ? '지퍼가 안 닫혀요' : st.people > 1 ? `지퍼백 ${st.people}장에 나눠` : '1L 지퍼백'} ${bag.length}개</text><text x="302" y="306" text-anchor="middle" class="cap">부칠 가방 ${out.length}개</text>
${hand.length ? `<path d="M8 356H352L344 386Q343 390 338 390H22Q17 390 16 386Z" fill="#c3ccc9" stroke="#6d7b76" stroke-width="1.6"/><path d="M6 354H354" stroke="#8b9994" stroke-width="5" stroke-linecap="round"/><text x="124" y="378" class="lb">${hand.length === 1 ? `${NO.includes(hand[0].r.code) ? '두고 가기' : '따로 들기'}: ${esc(label(hand[0].r.it).slice(0, 10))}${hand[0].r.it.kind === 'battery' ? '' : ` ${amount(hand[0].r.it)}`}` : `따로 들고 타기 ${hand.length}개`}</text>${pack(hand, 20, 374, 92, 54, 0.6, 5).map((p) => cell(p, 'fly')).join('')}` : ''}</svg>`;
}

// ---- 첫 화면 바로 확인 ----
export function quickView(r, trip, week) {
  if (!r) return '';
  const free = trip === 'dom';
  if (r.kind === 'none') return `<p class="qa"><b>이번 주 순위에 ‘${esc(r.text)}’ 제품이 없어요.</b> 용량을 같이 적으면 바로 판정해요. 예: 토너 120ml</p>`;
  if (r.kind === 'battery') { const [c, t] = r.wh > LIMIT.whMax ? ['held', '들고 탈 수 없어요. 부칠 수도 없어요.'] : r.wh > LIMIT.whFree ? ['held', '항공사 승인을 받아야 들고 탈 수 있어요.'] : ['safe', '들고 탈 수 있어요. 부치면 안 돼요.']; return `<p class="qa"><b class="${c}">${r.wh}Wh, ${t}</b> 1인당 2개까지예요.</p>${btn('qbat', '파우치에 담기', `data-wh="${r.wh}"`)}`; }
  const ok = (ml) => free || ml <= LIMIT.container;
  const head = r.ml ? `<p class="qa"><b class="${ok(r.ml) ? 'safe' : 'held'}">${r.ml}ml 용기는 ${free ? '국내선에서 괜찮아요.' : ok(r.ml) ? '들고 탈 수 있어요.' : '걸려요.'}</b> ${free ? '용량 제한이 없어요.' : ok(r.ml) ? '1L 지퍼백에 담아 주세요.' : '조금만 남아 있어도 안 돼요.'}</p>${r.hits.length ? '' : btn('qadd', '파우치에 담기', `data-name="${esc(r.name || '내 제품')}" data-ml="${r.ml}"`)}` : '';
  const rows = r.hits.map(({ item: x, cat }) => { const s = x.sizes || [];
    const sum = s.length && !free ? (s.every((v) => !ok(v.ml)) ? '<small class="held">확인된 용량이 모두 걸려요.</small>' : s.every((v) => ok(v.ml)) ? '<small class="safe">확인된 용량은 모두 괜찮아요.</small>' : '<small>용량에 따라 달라요. 작은 걸로 챙기세요.</small>') : '';
    return `<li><b>${ext(itemUrl(x), esc(x.name))}</b><small>${api()} ${catById(cat).label} ${x.rank}위 · 측정 주: ${week} 주차</small>${sum}${s.length ? `<small>${s.every(fromApi) ? api() : own()} 용량 ${[...new Map(s.map((v) => [v.src, v])).values()].map((v) => ext(v.url, esc(v.src))).join(', ')}</small>` : ''}${s.length ? s.map((v) => `<button type="button" class="chip ${ok(v.ml) ? 'go' : 'big'}" data-act="add" data-cat="${cat}" data-id="${x.id}" data-ml="${v.ml}" aria-label="${esc(x.name)} ${v.ml}ml ${ok(v.ml) ? '통과' : '걸림'}, 담기">${v.ml}ml ${ok(v.ml) ? '통과' : '걸림'}</button>`).join('') : r.ml ? `<button type="button" class="chip ${ok(r.ml) ? 'go' : 'big'}" data-act="add" data-cat="${cat}" data-id="${x.id}" data-ml="${r.ml}" aria-label="${esc(x.name)} ${r.ml}ml 담기">${r.ml}ml ${ok(r.ml) ? '통과' : '걸림'}</button>` : '<small><b class="unk">용량 확인 필요</b> 라벨의 ml를 같이 적어 주세요. 예: 토너 120ml</small>'}</li>`; }).join('');
  return `${head}${rows ? `<ul class="qhits">${rows}</ul>` : ''}${r.more ? `<p class="hint">비슷한 제품이 ${r.more}개 더 있어요. 이름을 더 적으면 좁혀져요.</p>` : ''}`;
}

// ---- 발견: 위로 추천될수록 100ml를 넘나 ----
const zeroTypes = (s) => { const z = s.rows.filter((x) => x.pass === 0); return z.length ? { name: z.map((x) => TYPE_LABEL[x.type]).join('·'), n: z.reduce((a, x) => a + x.n, 0), pass: 0 } : { name: TYPE_LABEL[s.rows[0].type], n: s.rows[0].n, pass: s.rows[0].pass }; };
export function factView(data) {
  const f = firstPass(data), t = topFinding(data); if (!f) return '';
  const name = TYPE_LABEL[f.slot]; const cat = catById(f.cat).label; const all = [...f.skipped.map((x) => ({ ...x, z: x.item.sizes || [] })), { item: f.item, why: 'pass', z: f.item.sizes }];
  const li = (x) => `<li class="${x.why}"><b>${x.item.rank}위</b><span>${esc(x.item.name)}<small>${x.z.length ? x.z.map((v) => `${v.ml}ml`).join(', ') : '용량 확인 필요'}</small>${x.item.price ? `<small>${x.item.price.ml}ml ${won(x.item.price.won)}, ${ext(x.item.price.url, esc(x.item.price.src))} ${x.item.price.date} 확인</small>` : ''}${x.item.note ? `<small>${esc(x.item.note.text)} ${ext(x.item.note.url, esc(x.item.note.src))}</small>` : ''}</span><em>${icon(x.why === 'pass' ? 'ok' : x.why === 'over' ? 'no' : 'tri')}${x.why === 'pass' ? `${f.size.ml}ml 통과` : x.why === 'over' ? '걸림' : '모름'}</em></li>`;
  return `<h2>들고 탈 ${name}를 찾으려면 AI 추천 ${cat} ${f.item.rank}위까지 내려가야 해요</h2><p>순위를 위에서부터 읽었어요. ${f.item.rank}위 앞에 나온 ${name} ${f.skipped.length}개는 ${f.unknown ? `${f.over.length}개가 100ml를 넘는 용량만 확인됐고 ${f.unknown}개는 용량을 몰라요.` : '모두 100ml를 넘는 단품만 확인됐어요.'}</p>
<ol class="descend">${all.slice(-6).map(li).join('')}</ol>
${f.item.prev != null && f.item.prev !== f.item.rank ? `<p class="wk"><b>지난주와 비교</b> 같은 제품이 지난주에는 ${f.item.prev}위였어요. ${f.item.prev > f.item.rank ? `한 주 사이 ${f.item.prev - f.item.rank}계단 올라와 전보다 빨리 만나요.` : `한 주 사이 ${f.item.rank - f.item.prev}계단 내려가 더 찾기 어려워졌어요.`}</p>` : ''}${data.history?.length > 1 ? `<details class="more"><summary>주간 기록 ${data.history.length}주 보기</summary><ul class="calc">${[...data.history].reverse().map((h) => `<li>${h.week} 주차: ${TYPE_LABEL[h.slot]} ${h.rank}위 ${esc(h.name)}</li>`).join('')}</ul></details>` : ''}
${data.answers?.judged?.read ? `<p>${data.answers.week} 주차 실제 AI 답변 ${data.answers.judged.read}개를 붙여 넣기 기능에 그대로 넣어 보니, <b>${data.answers.judged.held}개에 100ml를 넘는 제품</b>이 들어 있었어요.${data.answers.judged.missing != null ? ` 나온 제품 ${data.answers.judged.products}개 중 ${data.answers.judged.missing}개(${pct(data.answers.judged.missing, data.answers.judged.products)}%)는 용량이 안 적혀 있었어요.` : ''} ${api()}</p>` : ''}
${f.none.map((x) => `<p>${TYPE_LABEL[x.slot]}는 순위 안에 <b>들고 탈 수 있다고 확인된 제품이 없어요.</b> ${x.over}개는 100ml 초과, ${x.unknown}개는 용량 미확인이에요.</p>`).join('')}
<dl class="how"><dt>계산식</dt><dd>${cat} 순위를 1위부터 읽어, 100ml 이하 용량이 처음 확인된 ${name}의 순위</dd><dt>표본</dt><dd>${cat} 순위 50위까지, 그중 ${f.item.rank}위 안의 ${name} ${all.length}개</dd><dt>용량 미확인</dt><dd>${f.unknown}개</dd><dt>측정 주</dt><dd>${data.week} 주차</dd><dt>자료</dt><dd>${api('GenRank API')} 순위 ${ext(catUrl(catById(f.cat)), 'GenRank.com')}<br>${own()} 용량, ${data.sizesCheckedAt} 확인</dd></dl>
${t ? `<p class="hint">함께 본 것: ${t.label} 상위 10위에서는 용량을 확인한 ${t.top.n}개 중 ${t.top.over}개, 11위부터는 ${t.rest.n}개 중 ${t.rest.over}개에 100ml 넘는 용량이 있어요. 표본이 작아 순위 때문이라고 말하기는 어려워요.</p>` : ''}<p class="hint">우리가 찾지 못한 작은 용량이 더 있을 수 있어요. 순위는 매주 새로 받아 다시 계산해요.</p>`;
}

// ---- 판정 이름표 ----
const BADGE = { ok: ['pass', '통과'], checked: ['chk', '위탁'], over: ['held', '걸림'], 'bat-ok': ['pass', '휴대'], 'bat-ask': ['ask', '승인'], 'bat-no': ['held', '불가'], 'bat-many': ['held', '초과'], steb: ['seal', '밀봉'], 'pow-ok': ['pass', '휴대'], 'pow-ask': ['ask', '확인'], 'pow-no': ['held', '걸림'] };
// ---- AI가 놓친 위험 제품 ----
const moved = (x) => (x.prev == null ? '' : ` · ${move(x).text}`);
export function riskRows(list, week, live) {
  return list.map((r) => `<li><div><b>${esc(r.item.name)}</b><small>${api()} ${catById(r.cat).label} ${r.item.rank}위${moved(r.item)}<br>측정 주: ${week} 주차 · ${ext(itemUrl(r.item), 'GenRank')}</small><p><span class="held">${r.big.map((s) => `${s.ml}ml`).join(', ')}는 걸려요.</span> ${r.safe ? `<span class="safe">${r.safe.ml}ml를 사면 돼요.</span>` : '확인된 100ml 이하 용량이 없어요. 덜거나 부치세요.'}</p><small>${r.big.every(fromApi) ? api() : own()} 용량 ${[...new Map([...r.big, ...(r.safe ? [r.safe] : [])].map((s) => [s.src, s])).values()].map((s) => ext(s.url, esc(s.src))).join(', ')}</small></div>${live ? btn('add', '검색대로', `data-cat="${r.cat}" data-id="${r.item.id}" data-ml="${r.big[0].ml}" aria-label="${esc(r.item.name)} ${r.big[0].ml}ml 검색대에 올리기"`) : ''}</li>`).join('');
}
function weekly(l) {
  const by = (c) => l.filter((r) => move(r.item).code === c); const nu = by('new');
  return `<p class="wk"><b>이번 주 변동</b> 새로 들어옴 ${nu.length} · 오름 ${by('up').length} · 내림 ${by('down').length} · 그대로 ${by('same').length}${nu.length ? `<br>새로 조심할 제품: ${nu.slice(0, 3).map((r) => esc(r.item.name)).join(', ')}` : ''}</p>`;
}
export function riskView(data) {
  const l = riskList(data); if (!l.length) return ''; const none = l.filter((r) => !r.safe).length;
  return `<h2>AI가 이름만 알려 준 위험 제품 ${l.length}개</h2><p>추천 순위에 있지만 100ml를 넘는 용량으로도 팔려요. ${none}개는 100ml 이하 용량을 찾지 못했어요.</p>${hasPrev(data) ? weekly(l) : ''}<ol class="risk">${riskRows(l.slice(0, 3), data.week, true)}</ol>${l.length > 3 ? `<details class="more"><summary>나머지 ${l.length - 3}개 보기</summary><ol class="risk">${riskRows(l.slice(3), data.week, true)}</ol></details>` : ''}`;
}

// ---- 순위를 통째로 검색대에 ----
export function statsView(data) {
  const s = typeStats(data); if (!s.n) return ''; const w = zeroTypes(s);
  const seg = (n, t, c, name) => (n ? `<i class="${c}" style="flex:${n}">${n}<span class="sr">개 ${name}</span></i>` : '');
  return `<h2>${w.name} ${w.n}개 중 어떤 용량을 사도 통과하는 건 ${w.pass}개</h2><p>AI 추천 순위에서 용량이 확인된 ${s.n}개를 통째로 검색대에 올려 봤어요. ${s.mixed}개는 <b>같은 이름인데 어떤 용량을 사느냐에 따라</b> 결과가 갈려요.</p>
<ul class="stats">${s.rows.map((r) => `<li><b>${TYPE_LABEL[r.type]}</b><div>${seg(r.pass, r.n, 'p', '모든 용량 통과')}${seg(r.mixed, r.n, 'm', '용량에 따라 다름')}${seg(r.held, r.n, 'h', '모든 용량 걸림')}</div></li>`).join('')}</ul>
<p class="keys"><span class="p">모든 용량 통과</span><span class="m">용량에 따라 다름</span><span class="h">모든 용량 걸림</span></p><p class="hint">추천 제품 ${scope(data).n}개 중 용량을 확인한 ${s.n}개만 센 결과라 전체 순위의 비율은 아니에요. 측정 주: ${data.week} 주차 · 용량 확인일: ${data.sizesCheckedAt} · 순위 출처 ${ext('https://www.genrank.com', 'GenRank.com')}</p>${riskIndexView(data)}`;
}

// ---- 결과 ----
function headline(j, trip, n, back) {
  if (!n) return ['idle', '파우치가 비어 있어요', '챙길 제품을 담으면 바로 판정해요.'];
  if (j.blocked.length) return ['no', `${back ? '오는 편은 ' : ''}${n}개 중 ${j.blocked.length}개가 걸려요`, `${label(j.blocked[0].it)}${j.blocked[0].it.kind === 'battery' ? '' : ` ${amount(j.blocked[0].it)}`}: ${REASON[j.blocked[0].code][1]}.${j.blocked.length > 1 ? ` 나머지 ${j.blocked.length - 1}개는 아래에 있어요.` : ''}`];
  if (j.overflow) return ['no', j.left < 0 ? `지퍼백이 ${-j.left}ml 넘쳐요` : '지퍼백에 다 안 들어가요', `용기는 다 괜찮은데 합치면 ${j.cap / 1000}L를 넘어요.`];
  if (j.rows.some((r) => r.code === 'pow-ask')) return ['ask', '가루 성분을 확인하세요', '소금, 탤크 같은 무기 가루는 합쳐서 350ml 이상이면 못 들고 타요. 커피, 분유, 단백질 같은 유기 가루는 괜찮아요.'];
  if (j.rows.some((r) => r.code === 'bat-ask')) return ['ask', '보조배터리 승인이 필요해요', '100Wh를 넘으면 항공사에 미리 승인을 받아야 들고 탈 수 있어요. 나머지는 기준 안이에요.'];
  return ['ok', back ? '오는 편도 모두 기준 안이에요' : '모두 기준 안에 들어요', trip === 'dom' ? '국내선은 액체류 용량 제한이 없어요.' : '지퍼백 입구를 닫아 검색대에 따로 꺼내 주세요.'];
}
const DEMO = { rank: '이번 주 순위에서 분야마다 가장 위 제품을 하나씩 담은 예시예요. 스킨케어는 토너로 골랐어요.', full: '순위 위에서부터 100ml 이하만 욕심껏 담은 예시예요.', back: '시내에서 토너와 향수, 공항 면세점에서 위스키를 산 오는 편 예시예요.' };
export function stageView(st) {
  const { trip } = st; const back = st.leg === 'back'; const items = legItems(st); const j = judgeAll(items, trip, st.people); const [tone, h, sub] = headline(j, trip, items.length, back);
  const w = Math.min(100, (j.bag / j.cap) * 100); const near = !j.overflow && j.bag >= j.cap * 0.8;
  const gauge = trip === 'dom' ? '' : `<div class="gauge ${j.overflow ? 'full' : ''}"><div class="track" role="meter" aria-label="1L 지퍼백 사용량" aria-valuemin="0" aria-valuemax="${j.cap}" aria-valuenow="${Math.min(j.cap, j.bag)}"><i style="width:${w}%"></i></div><p><b>1L 지퍼백 ${j.bag}ml</b> / ${j.cap.toLocaleString('en-US')}ml <span>${j.overflow ? `${Math.max(-j.left, 0)}ml 초과` : `${j.left}ml 남음`}</span></p>${near ? '<p class="hint">용기 모양 때문에 실제로는 다 안 들어갈 수 있어요.</p>' : ''}${st.people > 1 ? `<p class="hint">지퍼백은 1인당 1개예요. ${j.bags.map((b, k) => `${k + 1}번 ${b.ml}ml`).join(', ')}로 나눴어요.</p>` : ''}</div>`;
  return `<div class="scan ${tone}">${gauge}${stageSvg(st, j)}<div class="verdict" role="status"><h2>${icon({ no: 'no', ok: 'ok', ask: 'tri' }[tone] || 'drop')}<span>${h}</span></h2><p>${esc(sub)}</p></div></div>${st.demo ? `<p class="demo">${DEMO[st.demo] || DEMO.rank} ${btn('clear', '비우고 내 것 담기', '', 'text')}</p>` : ''}`;
}
const REASON = { ok: ['ok', '용기가 100ml 이하예요'], checked: ['case', '부치기로 했어요'], over: ['no', '용기가 100ml를 넘어요. 남은 양은 상관없어요'], 'bat-ok': ['ok', '100Wh 이하예요. 부치면 안 돼요'], 'bat-ask': ['tri', '100Wh를 넘어 항공사 승인이 필요해요'], 'bat-no': ['no', '160Wh를 넘어요'], 'bat-many': ['no', '1인당 2개까지예요'], steb: ['ok', '공항 면세점 밀봉 봉투라 크기를 안 봐요'], 'pow-ok': ['ok', '가루 제한에 안 걸려요'], 'pow-ask': ['tri', '무기 가루면 350ml 미만만 돼요'], 'pow-no': ['no', '미국행은 350ml 이상 가루를 못 들고 타요'] };
export function resultView(st, data) {
  const { trip } = st; const items = legItems(st); const j = judgeAll(items, trip, st.people); if (!items.length) return '';
  const sealed = j.rows.filter((x) => x.code === 'steb');
  const why = [...j.rows].sort((a, b) => (REASON[b.code][0] === 'no') - (REASON[a.code][0] === 'no'));
  const line = (x) => `<li class="${REASON[x.code][0]}">${icon(REASON[x.code][0])}<span><b>${esc(label(x.it))}</b> ${x.it.kind === 'battery' ? '' : amount(x.it)}<small>${x.code === 'ok' && trip === 'dom' ? '국내선은 용량 제한이 없어요' : REASON[x.code][1]}</small></span></li>`;
  return `<h2>왜 이렇게 나왔나요?</h2><ul class="why-list">${why.slice(0, 5).map(line).join('')}</ul>${why.length > 5 ? `<details class="more"><summary>나머지 ${why.length - 5}개 보기</summary><ul class="why-list">${why.slice(5).map(line).join('')}</ul></details>` : ''}
${sealed.length ? `<p class="seal-note">${icon('seal')}밀봉 면세품은 지퍼백과 따로 봐요. 도착할 때까지 뜯으면 안 돼요.${st.via ? ' <b>갈아타는 공항에서 다시 검사해요.</b> 영수증을 함께 보관하세요.' : ''}</p>` : ''}
${j.blocked.length || j.overflow ? '<h2 class="next">지금 할 일</h2>' : ''}${j.overflow ? overflowFix(j, st, data, items) : ''}${j.blocked.length ? `<ul class="fixes">${j.rows.map((x, i) => fixCard(x, i, st, data, items)).join('')}</ul>` : ''}`;
}

// ---- 이 조합으로 싸세요: 고친 뒤의 완성본 ----
const stepper = (act, name, text, v, r) => `<div class="days" role="group" aria-label="${name}"><span>${name}</span><button type="button" class="x" data-act="${act}" data-d="-1" aria-label="${name} 줄이기" ${v <= r.min ? 'disabled' : ''}>−</button><b aria-live="polite">${text}</b><button type="button" class="x" data-act="${act}" data-d="1" aria-label="${name} 늘리기" ${v >= r.max ? 'disabled' : ''}>+</button></div>`;
const daysCtl = (st) => `<div class="days" role="group" aria-label="여행 일수"><span>여행 일수</span><button type="button" class="x" data-act="days" data-d="-1" aria-label="하루 줄이기" ${st.days <= DAYS.min ? 'disabled' : ''}>−</button><b aria-live="polite">${st.days}일</b><button type="button" class="x" data-act="days" data-d="1" aria-label="하루 늘리기" ${st.days >= DAYS.max ? 'disabled' : ''}>+</button></div>`;
export function packView(st, data) {
  const items = legItems(st); if (!items.length) return `<h2>이 조합으로 싸세요</h2><p>제품을 담으면 바로 들고 탈 수 있는 완성본을 만들어 드려요.</p><a class="btn main cta" href="#plan">순위로 파우치 짜기</a>`;
  const p = planPack(items, st.trip, st.days, st.use, st.people); const j = judgeAll(p.items, st.trip, st.people); const n = p.ops.length;
  const changed = new Map(p.ops.map((o) => [o.i, o]));
  const li = (x, k) => { const i = p.kept[k], it = x.it, o = changed.get(i); const need = it.kind === 'liquid' ? needMl(it.type, st.days, st.use) : null; const hit = it.id && data.categories.find((c) => c.id === it.cat)?.items.find((q) => q.id === it.id);
    return `<li${o ? ' class="chg"' : ''}><b>${esc(label(it))}</b><span>${it.kind === 'battery' ? '' : it.pour ? `${it.pour}ml 공병에 덜기` : amount(it)}</span><small>${hit ? `${api()} ${catById(it.cat).label} ${hit.rank}위 · ` : ''}${need !== null && it.place !== 'checked' && !it.air ? (container(it) >= need ? `${st.days}일에 ${need}ml면 충분해요` : `${st.days}일에 ${need}ml가 필요해 ${need - container(it)}ml 모자라요`) : it.place === 'checked' ? (o ? '부치는 걸로 바꿨어요' : '부치기') : it.air ? '뜯지 않고 들고 타기' : '몸에 지니기'}</small></li>`; };
  const group = (t, codes, ic) => { const l = j.rows.map((x, k) => [x, k]).filter(([x]) => codes.includes(x.code)); return l.length ? `<h3>${icon(ic)}${t} ${l.length}개</h3><ul class="combo">${l.map(([x, k]) => li(x, k)).join('')}</ul>` : ''; };
  const need = p.items.filter((x) => x.kind === 'liquid' && x.place !== 'checked' && !x.air).reduce((t, x) => t + Math.min(container(x), needMl(x.type, st.days, st.use) ?? container(x)), 0);
  const gone = p.ops.filter((o) => o.op === 'del').map((o) => label(items[o.i]));
  return `<div class="tagcard"><i class="hole" aria-hidden="true"></i><h2>이 조합으로 싸세요</h2><p>${n ? `<b>${n}가지만 바꾸면</b> 모두 들고 탈 수 있어요.` : '지금 담은 그대로 싸면 돼요.'}${st.trip === 'dom' ? '' : ` 지퍼백 ${j.bag}ml, ${j.left}ml 남아요.`}</p>
${st.trip === 'dom' ? '' : st.people > 1 ? `<div class="bags">${j.bags.map((b, k) => `<figure>${bagSvg(b.idx.map((i) => j.rows[i]), `${k + 1}번 지퍼백`)}<figcaption><b>${k + 1}번 지퍼백</b> ${b.ml}ml</figcaption></figure>`).join('')}</div>` : bagSvg(j.rows)}${daysCtl(st)}
${st.people > 1 && st.trip !== 'dom' ? j.bags.map((b, k) => (b.idx.length ? `<h3>${icon('ok')}${k + 1}번 지퍼백 ${b.idx.length}개</h3><ul class="combo">${b.idx.map((i) => li(j.rows[i], i)).join('')}</ul>` : `<h3>${icon('ok')}${k + 1}번 지퍼백은 비었어요</h3>`)).join('') : group(st.trip === 'dom' ? '기내 가방' : '1L 지퍼백', ['ok'], 'ok')}${group('부칠 가방', ['checked'], 'case')}${group('따로 들고 타기', ['steb', 'bat-ok', 'bat-ask', 'pow-ok', 'pow-ask'], 'battery')}${gone.length ? `<p class="hint">집에 두고 가기: ${gone.map(esc).join(', ')}</p>` : ''}
${st.trip !== 'dom' && j.bag - need >= 100 ? `<p class="hint">${st.days}일치만 덜면 액체가 모두 ${need}ml로 줄어요.</p>` : ''}
<div class="act">${n ? btn('plan', `${icon('swap')}이 조합으로 바꾸기`, '', 'btn main') : btn('card', `${icon('save')}완성본 이미지 저장`, '', 'btn main')}${btn('share', '링크 공유')}</div></div>`;
}

// ---- 순위대로 파우치 짜기 ----
export function planView(st, data) {
  const picks = composeByRank(data, st.days, st.slots, st.use); const got = picks.filter((x) => x.item); const sum = got.reduce((t, x) => t + x.size.ml, 0);
  const skip = (x) => { if (!x.skipped.length) return ''; const o = x.skipped.filter((q) => q.why === 'over'), u = x.skipped.filter((q) => q.why === 'unknown'); return `<small>건너뜀: ${[o.length ? `${o.slice(0, 3).map((q) => `${q.item.rank}위`).join(', ')}${o.length > 3 ? ` 외 ${o.length - 3}개` : ''}는 100ml 초과만 확인` : '', u.length ? `${u.slice(0, 3).map((q) => `${q.item.rank}위`).join(', ')}${u.length > 3 ? ` 외 ${u.length - 3}개` : ''}는 용량 확인 필요` : ''].filter(Boolean).join(' · ')}</small>`; };
  return `<h2>AI 추천 순위대로 파우치 짜기</h2><p>종류마다 1위부터 차례로 검색대에 올려, 처음 통과한 제품을 담아요. 순위가 높은 제품이 먼저 들어가요.</p>
${daysCtl(st)}<div class="chips" role="group" aria-label="챙길 종류">${SLOTS.map((x) => `<button type="button" class="chip" data-act="slot" data-slot="${x}" aria-pressed="${st.slots.includes(x)}">${TYPE_LABEL[x]}</button>`).join('')}</div>
<ol class="picks">${picks.map((x) => x.item ? `<li><span class="rk">${x.item.rank}위</span><div><b>${ext(itemUrl(x.item), esc(x.item.name))}</b><small>${api()} ${catById(x.cat).label} ${x.item.rank}위${moved(x.item)} · 측정 주: ${data.week} 주차</small><small>${sizeFrom(x.size, data)}</small><p><b>${x.size.ml}ml</b>, ${x.size.ml >= x.need ? `${st.days}일에 ${x.need}ml면 충분해요` : `${st.days}일에 ${x.need}ml가 필요해 모자라요`}</p>${skip(x)}</div></li>` : `<li class="none"><span class="rk">없음</span><div><b>${TYPE_LABEL[x.slot]}</b><p>순위 안에 100ml 이하로 확인된 제품이 없어요. 쓰던 걸 ${x.need}ml 덜어 가세요.</p>${skip(x)}</div></li>`).join('')}</ol>
${got.length ? btn('compose', `이 ${got.length}개(${sum}ml)로 지퍼백 채우기`, '', 'btn main full') : '<p class="hint">챙길 종류를 하나 이상 골라 주세요.</p>'}
<details class="more"><summary>하루 사용량 기준 보기, 바꾸기</summary><ul class="use">${SLOTS.map((x) => `<li><label>${TYPE_LABEL[x]}<span><input type="number" inputmode="decimal" min="0.1" max="50" step="0.1" data-use="${x}" value="${perDay(x, st.use)}"> ml/일</span></label><small>${USE[x].src ? `${USE[x].how}. ${USE[x].why}. 근거 ${ext(USE[x].url, USE[x].src)}` : `${USE[x].how}. 공식 기준이 없어 우리가 잡은 어림값이에요.`}</small></li>`).join('')}</ul></details>`;
}
export function eveView(st) {
  if (!st.date) return '';
  return `<h3>전날 할 일</h3><ul class="check">${eveTasks(legItems(st), st.trip, st.leg, st.people).map((t) => `<li><label><input type="checkbox" data-act="done" data-key="${t.key}" ${st.done?.includes(t.key) ? 'checked' : ''}><span><b>${esc(t.text)}</b></span></label></li>`).join('')}</ul>`;
}
function overflowFix(j, st, data, items) {
  const small = (it) => alternatives(it, data, items.map((x) => x.id), 1, Math.max(1, container(it) - 1))[0];
  const big = j.rows.map((r, i) => ({ r, i })).filter((x) => x.r.code === 'ok').sort((a, b) => container(b.r.it) - container(a.r.it)).slice(0, 3);
  return `<div class="fix"><h3>${j.left < 0 ? `${-j.left}ml만 줄이면 돼요` : '지퍼백 하나에 다 안 들어가요'}</h3>${st.people < PEOPLE.max ? `<p><b>빼지 않는 방법:</b> 지퍼백은 1인당 1개라, 함께 타는 사람이 있으면 나눠 담으면 돼요.</p><div class="act">${btn('people', `${icon('round')}일행과 지퍼백 ${st.people + 1}개로 나누기`, 'data-d="1"', 'btn main full')}</div><p>혼자라면 큰 것부터 바꾸거나, 덜거나, 부치세요.</p>` : '<p>큰 것부터 작은 용량으로 바꾸거나, 덜거나, 부치세요.</p>'}<div class="act">${btn('fit', `${icon('swap')}1L에 맞춰 자동 정리`, '', st.people < PEOPLE.max ? 'btn full' : 'btn main full')}</div><details class="more"><summary>하나씩 직접 고르기</summary>${big.map(({ r, i }) => { const s = small(r.it); return `<div class="act wide"><span>${esc(label(r.it))} ${container(r.it)}ml</span>${s ? btn('swap', `${icon('swap')}${s.item.id === r.it.id ? '작은 용량' : `${s.item.rank}위 ${esc(s.item.name)}`} ${s.size.ml}ml로`, `data-i="${i}" data-id="${s.item.id}" data-cat="${s.cat || r.it.cat}" data-ml="${s.size.ml}"`) : ''}${btn('check', '위탁으로', `data-i="${i}"`)}${container(r.it) > 30 ? btn('pour', '30ml에 덜기', `data-i="${i}" data-ml="30"`) : ''}</div>`; }).join('')}</details></div>`;
}
function fixCard(r, i, st, data, items) {
  const { it, code } = r; const d = `data-i="${i}"`;
  if (code === 'bat-no') return `<li class="fix bad"><h3>${icon('battery')}${esc(label(it))}</h3><p><b>반입 불가.</b> 160Wh를 넘는 보조배터리는 들고 탈 수도, 부칠 수도 없어요.</p><div class="act">${btn('del', '빼기', d)}</div></li>`;
  if (code === 'bat-many') return `<li class="fix bad"><h3>${icon('battery')}${esc(label(it))}</h3><p><b>개수 초과.</b> 보조배터리는 1인당 2개까지예요. 위탁 수하물에도 넣을 수 없어요.</p><div class="act">${btn('del', '빼기', d)}</div></li>`;
  if (code === 'pow-no') return `<li class="fix bad"><h3>${icon('stop')}${esc(it.name)} <em>${it.g}g</em></h3><p><b>기내에 못 들고 타요.</b> 미국행은 용기당 350ml 이상인 가루를 부쳐야 해요.</p><div class="act">${btn('check', `${icon('case')}위탁 수하물로`, d)}${btn('del', '빼기', d)}</div></li>`;
  if (code !== 'over') return '';
  const alts = alternatives(it, data, items.map((x) => x.id));
  const catItem = it.id && data.categories.find((c) => c.id === it.cat)?.items.find((x) => x.id === it.id);
  return `<li class="fix bad"><h3>${icon('stop')}${catItem ? ext(itemUrl(catItem), esc(it.name)) : esc(it.name)} <em>${it.ml}ml</em></h3><p><b>기내 반입 불가.</b> 용기가 100ml를 넘어요. ${st.leg === 'back' && !it.id ? '공항 면세점에서 사면 밀봉해 주니 괜찮아요.' : '조금만 남아 있어도 걸려요.'}</p>${it.id && data.answers?.carry === 0 ? `<p class="miss"><b>AI 답변에 없던 한 줄</b>“${it.ml}ml라서 국제선 기내에는 못 들고 타요.”</p>` : ''}
<div class="act">${btn('check', `${icon('case')}위탁 수하물로`, d)}${btn('pour', `${icon('drop')}${potFor(it.type, st.days, st.use)}ml 공병에 덜기`, `${d} data-ml="${potFor(it.type, st.days, st.use)}"`)}</div>
${alts.length ? `<h4>${st.leg === 'back' ? '살 때 이걸로 고르기' : '같은 종류로 바꾸기'}</h4>${alts.map((a) => `<div class="alt"><div><span class="why">${a.why}</span><b>${a.item.rank}위 ${esc(a.item.name)}</b><small>${api()} ${ext(itemUrl(a.item), `${a.item.rank}위`)} · 측정 주: ${data.week} 주차</small><small>${a.size.ml}ml ${sizeFrom(a.size, data)}</small></div>${btn('swap', `${icon('swap')}바꾸기`, `${d} data-id="${a.item.id}" data-cat="${a.cat || it.cat}" data-ml="${a.size.ml}"`)}</div>`).join('')}` : catItem ? `<p class="hint">순위 안에 용량이 확인된 100ml 이하 ${TYPE_LABEL[it.type]}가 없어요. 덜어 가거나 부치는 방법을 추천해요.</p>` : ''}<div class="act">${btn('ask', `${icon('ask')}AI에게 다시 물을 질문 복사`, d)}</div></li>`;
}

// ---- 순위 목록 ----
export function tabsView(st) {
  return CATS.map((c) => `<a href="?cat=${c.id}" data-act="cat" data-cat="${c.id}" ${!st.q && st.cat === c.id ? 'aria-current="page"' : ''}>${c.label}</a>`).join('');
}
const CHIPS = [30, 50, 100, 150, 200];
function card(x, c, st, data) {
  const week = data.week;
  const inBag = legItems(st).some((i) => i.id === x.id);
  const known = x.sizes?.length;
  const chip = (ml) => `<button type="button" class="chip ${st.trip !== 'dom' && ml > 100 ? 'big' : ''}" data-act="add" data-cat="${c.id}" data-id="${x.id}" data-ml="${ml}" aria-label="${esc(x.name)} ${ml}ml ${st.trip !== 'dom' && ml > 100 ? '100ml 초과, ' : ''}담기">${st.trip !== 'dom' && ml > 100 ? icon('no') : ''}${ml}ml</button>`;
  const srcs = known ? [...new Map(x.sizes.map((s) => [s.src, s])).values()] : [];
  return `<li class="item"><span class="rank">${x.rank}</span><div><h3>${ext(itemUrl(x), esc(x.name))}</h3><p class="meta">${api()} ${c.label} ${x.rank}위${moved(x)} · 측정 주: ${week} 주차</p>
<div class="chips">${(known ? x.sizes.map((s) => s.ml) : CHIPS).map(chip).join('')}</div>
<p class="meta">${known ? `${srcs.every(fromApi) ? api() : own()} ${srcs.map((s) => ext(s.url, esc(s.src))).join(', ')} · ${when(data.sizesCheckedAt)}` : '<b class="unk">용량 확인 필요</b> 용기 라벨을 보고 골라 주세요.'}${x.solid ? ' 스틱·고체는 액체류로 볼지 검색 요원이 판단해요. 지퍼백에 같이 담는 편이 안전해요.' : ''}${inBag ? ' <b class="in">담았어요</b>' : ''}</p></div></li>`;
}
export function listView(st, data) {
  const q = (st.q || '').trim().toLowerCase();
  let rows;
  if (q) { const seen = new Set(); rows = data.categories.flatMap((c) => c.items.filter((x) => x.type && x.name.toLowerCase().replace(/\s/g, '').includes(q.replace(/\s/g, '')) && !seen.has(x.id) && seen.add(x.id)).map((x) => [x, c])); }
  else { const c = data.categories.find((k) => k.id === st.cat); rows = c.items.filter((x) => x.type).map((x) => [x, c]); }
  if (!rows.length) return `<div class="empty"><h3>‘${esc(st.q)}’ 검색 결과가 없어요</h3><p>이번 주 순위 안에 없는 제품이에요. 이름과 용량을 직접 적어 담을 수 있어요.</p>${btn('direct', '직접 입력하기')}${btn('reset', '검색 지우기', '', 'text')}</div>`;
  const c = catById(st.cat); const cd = data.categories.find((k) => k.id === st.cat); const hidden = cd.items.length - cd.items.filter((x) => x.type).length;
  const show = rows.slice(0, st.more ? 60 : 5);
  return `<p class="src">${q ? `검색 결과 ${rows.length}개` : `AI 추천 순위 · ${ext(catUrl(c), `GenRank ${c.label} 전체`)}`}<br>측정 주: ${data.week} 주차</p><ul class="list">${show.map(([x, k]) => card(x, catById(k.id), st, data)).join('')}</ul>${rows.length > show.length ? btn('more', `${rows.length - show.length}개 더 보기`, '', 'btn full') : ''}${!q && hidden ? `<p class="hint">브랜드 이름만 있는 ${hidden}개는 용량을 판정할 수 없어 목록에서 뺐어요. 순위 숫자는 원본 그대로예요.</p>` : ''}`;
}
export const errorView = (msg) => `<div class="empty err" role="alert"><h3>순위를 불러오지 못했어요</h3><p>${esc(msg)} 담아 둔 제품은 그대로 있어요.</p>${btn('retry', `${icon('retry')}다시 시도`)}</div>`;

// ---- 체크리스트 ----
export function checklistView(st, week, data) {
  const its = legItems(st); const j = judgeAll(its, st.trip, st.people);
  if (!its.length) return '<p class="hint">담은 제품이 여기에 정리돼요.</p>';
  const src = (it) => { const x = it.id && data?.categories.find((c) => c.id === it.cat)?.items.find((k) => k.id === it.id); return x ? ext(itemUrl(x), `${x.rank}위`, 'go') : ''; };
  const row = (r, i) => {
    const it = r.it, key = it.kind === 'battery' ? `b${i}` : `${it.id || it.name}-${it.ml || it.g}`;
    const note = it.kind === 'powder' ? `${it.g}g${r.code === 'pow-ask' ? ' · 무기 가루면 못 들고 타요' : ''}` : it.kind === 'battery' ? (r.code === 'bat-ask' ? '항공사 승인 필요' : r.code === 'bat-ok' ? '몸에 지니기' : '반입 불가') : it.pour ? `${it.ml}ml에서 ${it.pour}ml 용기에 덜기` : `${it.ml}ml`;
    return `<li><label><input type="checkbox" data-act="done" data-key="${esc(key)}" ${st.done?.includes(key) ? 'checked' : ''}><span><b>${esc(label(it))}</b><small>${note}</small></span></label>${src(it)}${it.place === 'checked' || it.pour ? btn('undo', '되돌리기', `data-i="${i}" aria-label="${esc(label(it))} 되돌리기"`, 'text') : ''}<button type="button" class="x" data-act="del" data-i="${i}" aria-label="${esc(label(it))} 빼기">${icon('close')}</button></li>`;
  };
  const group = (title, ic, codes) => { const l = j.rows.map((r, i) => [r, i]).filter(([r]) => codes.includes(r.code)); return l.length ? `<h3>${icon(ic)}${title}</h3><ul class="check">${l.map(([r, i]) => row(r, i)).join('')}</ul>` : ''; };
  return (st.people > 1 && st.trip !== 'dom' ? j.bags.map((b, k) => (b.idx.length ? `<h3>${icon('drop')}${k + 1}번 지퍼백</h3><ul class="check">${b.idx.map((i) => row(j.rows[i], i)).join('')}</ul>` : '')).join('') : group(st.trip === 'dom' ? '기내 가방' : '1L 지퍼백', 'drop', ['ok'])) + group('위탁 수하물', 'case', ['checked']) + group('밀봉 면세품 봉투', 'seal', ['steb']) + group('기내에 직접 휴대', 'battery', ['bat-ok', 'bat-ask', 'pow-ok', 'pow-ask']) + group('아직 해결 안 됨', 'stop', ['over', 'bat-no', 'bat-many', 'pow-no'])
    + (its.some((x) => x.type === 'perfume' && x.place === 'checked') ? '<p class="hint">향수는 불이 붙는 물질이라 부칠 때 별도 기준이 있을 수 있어요. 항공사에 확인해 주세요.</p>' : '')
    + (st.news?.length ? `<div class="news"><h3>저장한 뒤 순위가 새로 측정됐어요</h3><ul>${st.news.map((x) => `<li>${esc(x.name)} <b>${x.to === null ? '순위에서 빠짐' : x.to === x.from ? `${x.to}위 그대로` : `${x.from}위에서 ${x.to}위로`}</b></li>`).join('')}</ul></div>` : '')
    + `<div class="act">${btn('save', '이 기기에 저장', '', 'btn main')}${btn('copy', '목록 복사')}${btn('share', '링크 공유')}${btn('card', '이미지 저장')}</div><p class="hint">순위 출처: GenRank.com · 측정 주: ${week} 주차</p>`;
}
export function barView(st) {
  const its = legItems(st); const j = judgeAll(its, st.trip, st.people); const bad = j.blocked.length;
  const ask = j.rows.some((r) => /-ask$/.test(r.code)); const state = !its.length ? '비어 있음' : bad ? `${bad}개 걸림` : j.overflow ? '1L 초과' : ask ? '확인 필요' : '모두 통과';
  return `<span class="${bad || j.overflow ? 'no' : 'ok'}"><small>${st.leg === 'back' ? '오는 편' : '가는 편'}</small><b>${state}</b></span><span><small>지퍼백</small><b>${st.trip === 'dom' ? '제한 없음' : j.overflow ? `${Math.max(-j.left, 0)}ml 넘침` : `${j.left}ml 남음`}</b></span><span><small>부칠 것</small><b>${j.toCheck}개</b></span>${!its.length ? '<a class="go" href="#plan">순위로 짜기</a>' : bad || j.overflow ? btn('plan', '한 번에 정리', '', 'go') : btn('card', '완성본 저장', '', 'go')}`;
}

// ---- 노선표 ----
export function passInfo(st) {
  const t = ROUTES[st.trip]; const home = st.trip === 'dom' ? '국내' : '한국'; const [a, b] = st.leg === 'back' ? [t.code, home] : [home, t.code];
  return `<p class="codes"><b>${a}</b><svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8h112M107 2l7 6-7 6"/></svg><span class="sr">에서</span><b>${b}</b></p><p class="ruleline">${t.rule}${st.leg === 'back' && st.trip !== 'dom' ? ' 오는 편은 현지 공항에서 다시 검사해요.' : ''}</p>`;
}

// ---- 오는 편: 현지에서 산 것 ----
export const BUY_CHIPS = [['화장수', 200], ['향수', 100], ['선크림', 50], ['크림', 75], ['위스키', 700], ['사케', 720]];
export function buyList(st) {
  const left = st.items.filter((x) => x.kind !== 'battery');
  return `${st.buys.length ? `<ul class="bought">${st.buys.map((it, i) => `<li><span><b>${esc(label(it))}</b><small>${amount(it)}</small></span>${it.kind === 'liquid' ? `<button type="button" class="where" data-act="where" data-i="${i}" aria-label="${esc(label(it))} 산 곳 바꾸기">${it.air ? `${icon('seal')}공항 면세점` : '시내'}</button>` : ''}<button type="button" class="x" data-act="unbuy" data-i="${i}" aria-label="${esc(label(it))} 빼기">${icon('close')}</button></li>`).join('')}</ul>` : '<p class="hint">산 것을 담으면 가져갔던 파우치와 합쳐서 다시 판정해요.</p>'}
${left.length ? `<details class="more"><summary>가져갔던 것 중 다 쓴 게 있나요?</summary><div class="chips">${left.map((it) => `<button type="button" class="chip" data-act="gone" data-i="${st.items.indexOf(it)}" aria-pressed="${!!it.gone}">${esc(label(it))}${it.gone ? ' 다 씀' : ''}</button>`).join('')}</div></details>` : ''}`;
}
export function roundView() {
  const [toner, , whisky] = demoBuys();
  return `<h2>오는 편엔 ${whisky.ml}ml 위스키는 되고, ${toner.ml}ml 토너는 걸려요</h2><p>크기가 아니라 <b>어디서 샀는지</b>가 갈라요. 공항 면세점 액체는 밀봉 봉투라 100ml를 넘어도 되고, 시내에서 산 액체는 가져갔던 파우치와 함께 다시 1L 지퍼백에 들어가야 해요.</p>
${btn('leg', `${icon('round')}내 파우치로 오는 편 계산하기`, 'data-leg="back"', 'btn main full')}`;
}

// ---- 카테고리별 검색대 리스크 지수 ----
export function riskIndexView(data) {
  const rows = catRisk(data); if (!rows.length) return '';
  return `<details class="more"><summary>분야별 통과율과 리스크 지수 보기</summary><p>분야마다 이름만 보고 샀을 때 걸리기 쉬운 정도예요.</p><table class="idx"><thead><tr><th scope="col">추천 분야</th><th scope="col">통과율</th><th scope="col">리스크 지수</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r.label}<small>확인 ${r.known}개 · 미확인 ${r.total - r.known}개</small></th><td>${r.pass}%</td><td><span class="meter"><i style="width:${r.index}%"></i></span><b>${r.index}</b></td></tr>`).join('')}</tbody></table>
<details class="more"><summary>지수는 이렇게 계산해요</summary><p class="hint">통과율은 용량이 확인된 제품 중 어떤 용량을 사도 100ml 이하인 비율이에요. 리스크 지수는 걸리는 용량이 있는 제품 비율에, AI 답변이 용량을 안 적은 비율을 곱해 100점으로 바꾼 값이에요. 이름만 듣고 샀다가 걸리기 쉬운 분야를 견주려고 우리가 만든 값이고, 실제 적발 확률이나 GenRank 공식 지표는 아니에요.</p><ul class="calc">${rows.map((r) => `<li>${r.label}: 통과율 ${r.known - r.held}/${r.known} = ${r.pass}%, 지수 ${r.held}/${r.known} × ${r.silent}/${r.answers} × 100 = ${r.index}</li>`).join('')}</ul></details><p class="hint">측정 주: ${data.week} 주차 · 분야마다 답변이 6개 안팎이라 작은 차이는 큰 뜻이 없어요. 순위와 답변 출처 ${ext('https://www.genrank.com', 'GenRank.com')}</p></details>`;
}

export function rulesView(rules) {
  return rules.items.map((r) => `<div><h3>${r.title}</h3><p>${r.body}</p><p class="meta">${ext(r.url, r.source)} · ${r.date}</p></div>`).join('');
}
export function pageMeta(st, data) {
  const c = catById(st.cat).label; const its = legItems(st); const j = judgeAll(its, st.trip, st.people); const n = its.length;
  if (st.demo || !n) return { title: `${c} 기내 반입 되나요? AI 추천템, 공항 보안검색대 통과할까?`, desc: `AI가 추천한 ${c} 순위(${data.week} 주차)에서 여행에 챙길 제품을 고르면 100ml 제한과 1L 지퍼백 용량을 바로 판정해요.` };
  return { title: `내 파우치 ${n}개, ${j.clear ? '모두 기준 안' : j.blocked.length ? `${j.blocked.length}개 걸림` : '지퍼백 초과'} | 공항 보안검색대 통과할까?`, desc: `${its.slice(0, 3).map(label).join(', ')}${n > 3 ? ` 외 ${n - 3}개` : ''}의 기내 반입 판정과 출국 전 패킹 체크리스트예요.` };
}

// ---- 공유 이미지: 완성된 지퍼백 한 장 ----
export function cardSvg(st, data) {
  const its = legItems(st); const j = judgeAll(its, st.trip, st.people); const n = its.length; const held = j.blocked.length; const good = !held && !j.overflow;
  const bagN = j.rows.filter((x) => x.code === 'ok').length, out = j.rows.filter((x) => OUT.includes(x.code)).length, hand = n - bagN - out;
  const head = good ? '이 조합으로 싸세요' : held ? `${n}개 중 ${held}개가 걸려요` : `지퍼백이 ${-j.left}ml 넘쳐요`;
  const names = j.rows.filter((x) => x.code === 'ok').slice(0, 5).map((x) => `${label(x.it)} ${amount(x.it)}`); const cutName = (t) => (t.length > 34 ? `${t.slice(0, 33)}…` : t);
  const p = pack(j.rows.filter((x) => x.code === 'ok').map((x) => ({ r: x })), 26, 218, 288, 168);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><style>text{font-family:Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif}</style><rect width="1080" height="1350" fill="#e9eceb"/><rect width="1080" height="16" fill="#dc7a1c"/><text x="64" y="110" font-size="36" fill="#4c5a55">${ROUTES[st.trip].name}${st.leg === 'back' ? ' 오는 편' : ''} · ${st.people > 1 ? `${st.people}명 ` : ''}${st.days}일 여행</text><text x="60" y="215" font-size="88" font-weight="800" fill="${good ? '#17653f' : '#b0261c'}" letter-spacing="-3">${head}</text>
<svg x="50" y="250" width="980" height="680" viewBox="0 0 340 236">${film(14, 12, 312, 216, j.overflow)}${p.map(put).join('')}</svg>
<rect y="950" width="1080" height="400" fill="#15211e"/><text x="64" y="1020" font-size="42" font-weight="800" fill="#fff">${st.trip === 'dom' ? '기내 가방' : st.people > 1 ? `지퍼백 ${st.people}장에` : '지퍼백'} ${bagN}개${st.trip === 'dom' ? '' : ` ${j.bag}ml`} · 부칠 것 ${out}개${hand ? ` · 따로 들기 ${hand}개` : ''}</text>${names.map((t, i) => `<text x="64" y="${1078 + i * 42}" font-size="30" fill="#dfe5e3">${esc(cutName(t))}</text>`).join('')}${bagN > 5 ? `<text x="1016" y="1246" text-anchor="end" font-size="28" fill="#c3d0cb">외 ${bagN - 5}개</text>` : ''}<text x="64" y="1312" font-size="26" fill="#c3d0cb">AI 추천템, 공항 보안검색대 통과할까? · 순위 GenRank.com, 측정 주 ${data.week} 주차</text></svg>`;
}

// ---- AI 답변 붙여 넣기 결과 ----
const won = (n) => `${n.toLocaleString('en-US')}원`;
export function answerView(text, data, trip, auto = false) {
  const r = readAnswer(text, data); const n = r.found.length;
  if (!n) return `<p class="qa"><b>이 글에서 제품을 찾지 못했어요.</b> 제품 이름이 들어 있는 부분을 붙여 넣어 주세요. 하나만 볼 때는 ‘토너 120ml’처럼 적으면 돼요.</p>`;
  const b = blindSpot(r.found, trip); const all = data.answers; const ready = answerItems(r).length;
  const state = (f) => (!f.ml ? 'tri' : failsAt(f, trip) ? 'no' : 'ok');
  const money = !b.held ? '<p class="big-ok">' + icon('ok') + '<span>버릴 제품이 없어요</span></p>' : `<p class="loss"><span>AI 추천대로 샀다가<br>공항에서 압수당할 뻔한 예상 손실</span><strong>${b.priced ? won(b.loss) : '가격 모름'}</strong></p>`;
  const why = !b.held ? '' : `<p class="hint">100ml를 넘어 못 들고 타는 ${b.held}개${b.priced < b.held ? ` 중 가격을 아는 ${b.priced}개만 더했어요` : '의 값이에요'}. 부치거나 덜어 담으면 버리지 않아요.</p>`;
  const fee = (f) => (f.won && failsAt(f, trip) ? ` · ${won(f.won)} ${f.wonFrom === 'text' ? '글에 적힌 가격' : `${ext(f.item.price.url, esc(f.item.price.src))} ${f.item.price.date} 확인`}` : failsAt(f, trip) ? ' · 가격 모름' : '');
  return `<div class="spot">${money}${why}<dl class="rates"><div><dt>AI가 용량을 빠뜨린 비율</dt><dd><b>${pct(b.missing, b.n)}%</b><small>${b.n}개 중 ${b.missing}개</small></dd></div><div><dt>검색대 실패율</dt><dd><b>${b.known ? `${pct(b.held, b.known)}%` : '모름'}</b><small>용량을 아는 ${b.known}개 중 ${b.held}개</small></dd></div></dl>
<p class="hint">${r.carry ? '이 글은 기내 반입을 말했어요.' : '이 글에 기내 반입 이야기는 한 줄도 없어요.'}${all?.n ? ` 이번 주 GenRank가 모은 AI 답변 ${all.n}개도 ${all.n - all.size}개(${pct(all.n - all.size, all.n)}%)가 용량을 안 적었어요.` : ''}</p>
<details class="more"><summary>제품 ${n}개 판정 자세히 보기${b.n > b.known ? ` (용량 확인 필요 ${b.n - b.known}개)` : ''}</summary><ul class="why-list">${r.found.map((f) => `<li class="${state(f)}">${icon(state(f))}<span><b>${f.item ? ext(itemUrl(f.item), esc(f.name)) : esc(f.name)}</b> ${f.ml ? `${f.ml}ml ${failsAt(f, trip) ? '걸림' : '통과'}` : '용량 확인 필요'}<small>${f.from === 'text' ? '글에 적힌 용량' : f.from === 'data' ? `글에 용량이 없어 ${own()} 값으로 판정` : '글에도 자료에도 용량이 없어요. 라벨을 확인하세요'}${fee(f)}${f.item ? ` · ${api()} ${catById(f.cat).label} ${f.item.rank}위` : ''}</small></span></li>`).join('')}</ul></details>
<div class="act">${ready && !auto ? btn('answer', `${icon('case')}${ready}개를 지퍼백에 담기`, '', 'btn main') : ''}${btn('receipt', `${icon('save')}영수증 이미지로 저장`)}</div></div>`;
}
// ---- 첫 화면 한 줄 사실: 순위 1위부터 50위까지 한 줄로 펴서, 들고 탈 제품이 처음 나오는 자리를 보여 준다
export function heroView(data) {
  const f = firstPass(data); if (!f) return '';
  const name = TYPE_LABEL[f.slot], cat = catById(f.cat).label, end = Math.max(50, f.item.rank); const at = (n) => `${((n - 0.5) / end * 100).toFixed(1)}%`;
  const paid = !f.unknown && f.over.every((s) => s.item.price); const sum = paid ? f.over.reduce((t, s) => t + s.item.price.won, 0) : 0;
  return `<p class="kick">AI 추천의 기내 반입 맹점 분석기</p><h2>들고 탈 ${name}, AI 추천 <b>${f.item.rank}위</b>에서야 나와요</h2>
<div class="rail" role="img" aria-label="AI 추천 ${cat} 순위 1위부터 ${end}위. ${f.skipped.map((s) => `${s.item.rank}위 ${s.why === 'over' ? '걸림' : '용량 모름'}`).join(', ')}, ${f.item.rank}위 처음 통과"><i style="width:${at(f.item.rank)}"></i>${f.skipped.map((s) => `<span class="${s.why === 'over' ? 'x' : 'q'}" style="left:${at(s.item.rank)}">${icon(s.why === 'over' ? 'no' : 'tri')}<small>${s.item.rank}위</small></span>`).join('')}<span class="o" style="left:${at(f.item.rank)}">${icon('ok')}<small>${f.item.rank}위</small></span></div>
<p>${cat} 1~${f.item.rank - 1}위의 ${name} ${f.skipped.length}개는 ${f.unknown ? '들고 탈 수 있다고 확인되지 않았어요.' : '모두 100ml를 넘어 걸려요.'}${sum ? ` 순서대로 샀다면 <b>${won(sum)}</b>을 버릴 뻔했어요.` : ''} <a href="#fact">근거 보기</a></p><p class="src">측정 주: ${data.week} 주차 · 출처 ${ext(catUrl(catById(f.cat)), 'GenRank.com')}</p>`;
}
export const optsLine = (st) => `${st.leg === 'back' ? '오는 편' : '가는 편'} · ${ROUTES[st.trip].name} · ${st.people}명`;
export const peopleCtl = (st) => stepper('people', '함께 타는 사람', `${st.people}명`, st.people, PEOPLE);

// ---- 공유용 영수증: AI 추천대로 샀다면 ----
export function receiptSvg(text, data, trip) {
  const r = readAnswer(text, data), b = blindSpot(r.found, trip); const cutName = (t, k) => { let w = 0, o = ''; for (const ch of t) { w += ch.charCodeAt(0) > 255 ? 1 : 0.58; if (w > k) return `${o.trim()}…`; o += ch; } return t; };
  const rows = [...r.found].sort((p, q) => failsAt(q, trip) - failsAt(p, trip)).slice(0, 8);
  const line = (f, i) => { const bad = failsAt(f, trip), y = 470 + i * 62; return `<text x="110" y="${y}" font-size="30" fill="#15211e">${esc(cutName(f.name, 17))}</text><text x="700" y="${y}" text-anchor="end" font-size="30" fill="#4c5a55">${f.ml ? `${f.ml}ml` : '용량 모름'}</text><text x="970" y="${y}" text-anchor="end" font-size="30" font-weight="800" fill="${bad ? '#b0261c' : f.ml ? '#17653f' : '#8a4a00'}">${bad ? (f.won ? won(f.won) : '걸림') : f.ml ? '통과' : '확인 필요'}</text>`; };
  const teeth = Array.from({ length: 24 }, (_, i) => `L${60 + i * 40 + 20} 1310L${60 + (i + 1) * 40} 1284`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><style>text{font-family:Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif}</style><rect width="1080" height="1350" fill="#c9d1ce"/><path d="M60 50V1284${teeth}L1020 50Z" fill="#fcfdfc"/><text x="540" y="140" text-anchor="middle" font-size="34" fill="#4c5a55">AI 추천템, 공항 보안검색대 통과할까?</text><text x="540" y="215" text-anchor="middle" font-size="58" font-weight="800" letter-spacing="-2" fill="#15211e">AI 추천대로 샀다면</text><text x="540" y="280" text-anchor="middle" font-size="30" fill="#4c5a55">${ROUTES[trip].name} 기준 · 측정 주 ${data.week}</text><path d="M110 330H970M110 1010H970" stroke="#76857f" stroke-width="3" stroke-dasharray="12 9"/><text x="110" y="390" font-size="28" fill="#4c5a55">제품</text><text x="970" y="390" text-anchor="end" font-size="28" fill="#4c5a55">판정</text>${rows.map(line).join('')}${r.found.length > 8 ? `<text x="110" y="976" font-size="26" fill="#4c5a55">외 ${r.found.length - 8}개</text>` : ''}<text x="110" y="1080" font-size="30" font-weight="700" fill="#15211e">공항에서 압수당할 뻔한 예상 손실</text><text x="970" y="1088" text-anchor="end" font-size="66" font-weight="800" fill="#b0261c">${b.held && !b.priced ? '가격 모름' : won(b.loss)}</text><text x="110" y="1160" font-size="32" fill="#15211e">AI가 용량을 빠뜨린 비율</text><text x="970" y="1160" text-anchor="end" font-size="36" font-weight="800" fill="#15211e">${pct(b.missing, b.n)}%</text><text x="110" y="1212" font-size="32" fill="#15211e">검색대 실패율</text><text x="970" y="1212" text-anchor="end" font-size="36" font-weight="800" fill="#15211e">${b.known ? `${pct(b.held, b.known)}%` : '모름'}</text><text x="540" y="1262" text-anchor="middle" font-size="24" fill="#4c5a55">${b.priced < b.held ? `가격을 모르는 ${b.held - b.priced}개는 뺐어요 · ` : ''}순위 GenRank.com</text></svg>`;
}

// ---- 이번 주 검색대 소식 ----
export function weekNews(data) {
  const f = firstPass(data); const l = riskList(data); const by = (c) => l.filter((r) => move(r.item).code === c); const nu = by('new'), up = by('up').sort((a, b) => (b.item.prev - b.item.rank) - (a.item.prev - a.item.rank));
  const safe = []; for (const c of data.categories) for (const x of c.items) if (x.type && !x.solid && x.sizes?.length && x.prev != null && x.prev > x.rank && x.sizes.every((v) => v.ml <= LIMIT.container)) safe.push({ item: x, cat: c.id });
  safe.sort((a, b) => (b.item.prev - b.item.rank) - (a.item.prev - a.item.rank));
  return { first: f, risky: [...nu, ...up].slice(0, 5), safe: [...new Map(safe.map((s) => [s.item.id, s])).values()].slice(0, 5) };
}
export function newsList(l, risky) {
  return `<ol class="descend">${l.map((r) => { const x = r.item; const z = risky ? r.big[0] : x.sizes[0]; const v = z.ml; return `<li class="${risky ? 'over' : 'pass'}"><b>${x.rank}위</b><span>${ext(itemUrl(x), esc(x.name))}<small>${api()} ${catById(r.cat).label} · 지난주 ${x.prev}위 · ${fromApi(z) ? '' : `${own()} `}${ext(z.url, esc(z.src))}</small></span><em>${icon(risky ? 'no' : 'ok')}${v}ml ${risky ? '걸림' : '통과'}</em></li>`; }).join('')}</ol>`;
}
