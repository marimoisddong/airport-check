// 상태 -> HTML 문자열. 빌드 때 미리 그리는 화면과 브라우저 화면이 같은 함수를 쓴다.
import { LIMIT, CATS, TYPE_LABEL, catById, catUrl, itemUrl, judgeAll, alternatives, container, typeStats, riskList, move, scope } from './core.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  stop: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
  case: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V4h6v4M9 12v4M15 12v4"/>',
  battery: '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21.5 11v3M12 9.5l-2.5 3.5h4L11 16"/>',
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
export const label = (it) => it.kind === 'battery' ? `보조배터리 ${it.wh}Wh` : it.name;

// ---- 엑스레이 지퍼백 그림 ----
function bottle(type, ml) {
  const s = Math.cbrt(ml / 100); // 부피에 맞춰 크기를 정한다
  const f = (n) => (n * s).toFixed(1);
  switch (type) {
    case 'sun': return { w: 42 * s, h: 112 * s, d: `<path class="a" d="M0 0H${f(42)}L${f(36)} ${f(90)}H${f(6)}Z"/><rect class="b" x="${f(10)}" y="${f(90)}" width="${f(22)}" height="${f(22)}" rx="2"/>` };
    case 'cream': return { w: 68 * s, h: 58 * s, d: `<rect class="b" width="${f(68)}" height="${f(18)}" rx="3"/><rect class="a" x="${f(2)}" y="${f(18)}" width="${f(64)}" height="${f(40)}" rx="7"/>` };
    case 'serum': return { w: 38 * s, h: 112 * s, d: `<rect class="b" x="${f(13)}" width="${f(12)}" height="${f(22)}" rx="4"/><rect class="b" x="${f(10)}" y="${f(20)}" width="${f(18)}" height="${f(14)}"/><rect class="a" y="${f(36)}" width="${f(38)}" height="${f(76)}" rx="6"/><path class="c" d="M${f(19)} ${f(34)}V${f(94)}"/>` };
    case 'perfume': return { w: 58 * s, h: 98 * s, d: `<rect class="b" x="${f(19)}" width="${f(20)}" height="${f(26)}" rx="2"/><rect class="a" y="${f(30)}" width="${f(58)}" height="${f(68)}" rx="4"/><path class="c" d="M${f(29)} ${f(26)}V${f(88)}"/>` };
    default: return { w: 44 * s, h: 118 * s, d: `<rect class="b" x="${f(11)}" width="${f(22)}" height="${f(20)}" rx="2"/><path class="a" d="M${f(13)} ${f(21)}H${f(31)}Q${f(44)} ${f(26)} ${f(44)} ${f(40)}V${f(112)}Q${f(44)} ${f(118)} ${f(38)} ${f(118)}H${f(6)}Q0 ${f(118)} 0 ${f(112)}V${f(40)}Q0 ${f(26)} ${f(13)} ${f(21)}Z"/>` };
  }
}
export function bagSvg(rows) {
  const W = 340, H = 236, inW = 292, inH = 168;
  const list = rows.filter((r) => r.code === 'ok' && r.it.kind !== 'battery').map((r) => ({ ...bottle(r.it.pour ? 'etc' : r.it.type, container(r.it)) })).sort((a, b) => b.h - a.h);
  let lines = [], k = 1;
  for (; k > 0.15; k -= 0.04) { // 줄바꿈하면서 가방 안에 들어갈 때까지 줄인다
    lines = [[]]; let x = 0;
    for (const b of list) { const w = b.w * k + 8; if (x + w > inW + 8) { lines.push([]); x = 0; } lines.at(-1).push(b); x += w; }
    if (lines.reduce((s, l) => s + (l[0] ? l[0].h * k + 8 : 0), 0) <= inH + 8) break;
  }
  let y = H - 18, g = '';
  for (const l of lines) {
    const w = l.reduce((s, b) => s + b.w * k + 8, -8); let x = (W - w) / 2;
    for (const b of l) { g += `<g transform="translate(${x.toFixed(1)} ${(y - b.h * k).toFixed(1)}) scale(${k.toFixed(2)})">${b.d}</g>`; x += b.w * k + 8; }
    y -= (l[0]?.h || 0) * k + 8;
  }
  return `<svg class="bag" viewBox="0 0 ${W} ${H}" role="img" aria-label="1L 지퍼백 안에 액체류 ${list.length}개"><path class="film" d="M14 12H326V218Q326 228 316 228H24Q14 228 14 218Z"/><path class="zip" d="M14 26H326M14 32H326"/><rect class="tab" x="286" y="22" width="22" height="14" rx="3"/>${g}${list.length ? '' : `<text x="170" y="136" text-anchor="middle">아래 순위에서 제품을 담아 보세요</text>`}</svg>`;
}

// ---- 첫 화면 바로 확인 ----
export function quickView(r, trip, week) {
  if (!r) return '';
  const free = trip === 'dom';
  if (r.kind === 'none') return `<p class="qa"><b>‘${esc(r.text)}’는 이번 주 순위에 없어요.</b> 용량을 같이 적으면 바로 판정해요. 예: 토너 120ml</p>`;
  if (r.kind === 'battery') { const [c, t] = r.wh > LIMIT.whMax ? ['held', '들고 탈 수 없어요. 부칠 수도 없어요.'] : r.wh > LIMIT.whFree ? ['held', '항공사 승인을 받아야 들고 탈 수 있어요.'] : ['safe', '들고 탈 수 있어요. 부치면 안 돼요.']; return `<p class="qa"><b class="${c}">${r.wh}Wh, ${t}</b> 1인당 2개까지예요.</p>${btn('qbat', '파우치에 담기', `data-wh="${r.wh}"`)}`; }
  const ok = (ml) => free || ml <= LIMIT.container;
  const head = r.ml ? `<p class="qa"><b class="${ok(r.ml) ? 'safe' : 'held'}">${r.ml}ml 용기는 ${free ? '국내선에서 괜찮아요.' : ok(r.ml) ? '들고 탈 수 있어요.' : '걸려요.'}</b> ${free ? '용량 제한이 없어요.' : ok(r.ml) ? '1L 지퍼백에 담아 주세요.' : '조금만 남아 있어도 안 돼요.'}</p>${r.hits.length ? '' : btn('qadd', '파우치에 담기', `data-name="${esc(r.name || '내 제품')}" data-ml="${r.ml}"`)}` : '';
  const rows = r.hits.map(({ item: x, cat }) => { const s = x.sizes || [];
    const sum = s.length && !free ? (s.every((v) => !ok(v.ml)) ? '<small class="held">확인된 용량이 모두 걸려요.</small>' : s.every((v) => ok(v.ml)) ? '<small class="safe">확인된 용량은 모두 괜찮아요.</small>' : '<small>용량에 따라 달라요. 작은 걸로 챙기세요.</small>') : '';
    return `<li><b>${ext(itemUrl(x), esc(x.name))}</b><small>${catById(cat).label} ${x.rank}위 · 측정 주: ${week} 주차 · GenRank.com</small>${sum}${s.length ? s.map((v) => `<button type="button" class="chip ${ok(v.ml) ? 'go' : 'big'}" data-act="add" data-cat="${cat}" data-id="${x.id}" data-ml="${v.ml}" aria-label="${esc(x.name)} ${v.ml}ml ${ok(v.ml) ? '통과' : '걸림'}, 담기">${v.ml}ml ${ok(v.ml) ? '통과' : '걸림'}</button>`).join('') : r.ml ? `<button type="button" class="chip ${ok(r.ml) ? 'go' : 'big'}" data-act="add" data-cat="${cat}" data-id="${x.id}" data-ml="${r.ml}" aria-label="${esc(x.name)} ${r.ml}ml 담기">${r.ml}ml ${ok(r.ml) ? '통과' : '걸림'}</button>` : '<small>용량을 확인하지 못했어요. 라벨의 ml를 같이 적어 주세요.</small>'}</li>`; }).join('');
  return `${head}${rows ? `<ul class="qhits">${rows}</ul>` : ''}${r.more ? `<p class="hint">비슷한 제품이 ${r.more}개 더 있어요. 이름을 더 적으면 좁혀져요.</p>` : ''}`;
}

// ---- 맹점: AI 답변에 기내 반입 이야기가 있었나 ----
const zeroTypes = (s) => { const z = s.rows.filter((r) => r.pass === 0); return z.length ? { name: z.map((r) => TYPE_LABEL[r.type]).join('·'), n: z.reduce((a, r) => a + r.n, 0), pass: 0 } : { name: TYPE_LABEL[s.rows[0].type], n: s.rows[0].n, pass: s.rows[0].pass }; };
function factZero(data) { const s = typeStats(data); if (!s.n) return '용량은 직접 확인해야 해요.'; const w = zeroTypes(s); return `<a href="#stats">${w.name} ${w.n}개 중 어떤 용량을 사도 통과하는 건 ${w.pass}개</a>예요.`; }
export function factView(data) {
  const a = data.answers; if (!a?.n) return '';
  const cell = (on) => `<i class="${on ? 'has' : ''}"></i>`;
  return `<p class="k">AI의 화장품 추천 답변 ${a.n}개 중</p><p class="zero"><b>${a.carry}</b><span>기내 반입을 말한<br>답변의 수</span></p>
<div class="cells" role="img" aria-label="답변 ${a.n}개 중 용량을 적은 답변 ${a.size}개, 용량도 없는 답변 ${a.n - a.size}개">${Array.from({ length: a.n }, (_, i) => cell(i < a.size)).join('')}</div>
<p class="legend">그런데 추천 제품 ${scope(data).n}개 중 <b>${scope(data).liquid}개가 100ml 규정 대상</b>이고, ${factZero(data)}</p>
<p class="legend sm">GenRank API의 답변 원문과 순위로 매주 다시 계산해요. 측정 주: ${a.week} 주차 · ${ext('https://www.genrank.com', 'GenRank.com')}</p><details><summary>어떻게 셌나요?</summary><p>측정 주 ${a.week} 주차에 GenRank.com이 모은 답변을 직접 셌어요. GenRank 공식 지표는 아니에요.</p><p>${a.n}개 중 ${a.n - a.size}개는 용량(ml)도 안 적었어요. 위에서 밝은 칸이 용량을 적은 답변이에요.</p><p>질문: ${a.categories.map((c) => `“${esc(c.question)}”`).join(', ')}</p><p>여행용으로 물은 질문이 아니라서 AI의 잘못이라는 뜻은 아니에요. 추천만 보고 짐을 싸면 이 정보를 놓치기 쉽다는 뜻이에요. 링크 주소를 뺀 글에서 ${a.words.map((w) => `‘${w}’`).join(', ')} 중 하나가 있는지와 ml 표기가 있는지를 봤어요.</p><p>${ext('https://www.genrank.com', 'Source: GenRank.com')}</p></details>`;
}

// ---- 검색대 벨트 ----
const BADGE = { ok: ['pass', '통과'], checked: ['chk', '위탁'], over: ['held', '걸림'], 'bat-ok': ['pass', '휴대'], 'bat-ask': ['ask', '승인'], 'bat-no': ['held', '불가'], 'bat-many': ['held', '초과'] };
export function beltView(st, rows) {
  const n = rows.length; const from = st.anim ?? n;
  const cells = rows.map((r, i) => {
    const [c, t] = BADGE[r.code]; const bat = r.it.kind === 'battery';
    const b = bat ? { w: 70, h: 38, d: '<rect class="b" width="64" height="38" rx="5"/><rect class="b" x="65" y="12" width="5" height="14"/>' } : bottle(r.it.pour ? 'etc' : r.it.type, container(r.it));
    const k = Math.min(0.78, 88 / b.h, 58 / b.w);
    return `<li class="${c}${i >= from ? ' run' : ''}" style="--d:${n - i};--t:${Math.min(i - from, 12)}"><svg viewBox="0 0 62 92" aria-hidden="true"><g transform="translate(${((62 - b.w * k) / 2).toFixed(1)} ${(91 - b.h * k).toFixed(1)}) scale(${k.toFixed(2)})">${b.d}</g></svg><span class="tag">${t}</span><small>${bat ? `${r.it.wh}Wh` : `${container(r.it)}ml`}</small><span class="sr">${esc(label(r.it))}</span></li>`;
  }).reverse().join('');
  return `<div class="lane"><div class="gate" aria-hidden="true"><i></i><i></i><i></i><i></i></div><ul tabindex="0" aria-label="검색대를 지난 제품">${cells}</ul></div>`;
}

// ---- AI가 놓친 위험 제품 ----
export function riskRows(list, week, live) {
  return list.map((r) => `<li><div><b>${esc(r.item.name)}</b><small>${catById(r.cat).label} ${r.item.rank}위 · ${move(r.item).text}<br>측정 주: ${week} 주차 · ${ext(itemUrl(r.item), 'GenRank')}</small><p><span class="held">${r.big.map((s) => `${s.ml}ml`).join(', ')}는 걸려요.</span> ${r.safe ? `<span class="safe">${r.safe.ml}ml를 사면 돼요.</span>` : '확인된 100ml 이하 용량이 없어요. 덜거나 부치세요.'}</p><small>용량 출처 ${[...new Map([...r.big, ...(r.safe ? [r.safe] : [])].map((s) => [s.src, s])).values()].map((s) => ext(s.url, esc(s.src))).join(', ')}</small></div>${live ? btn('add', '검색대로', `data-cat="${r.cat}" data-id="${r.item.id}" data-ml="${r.big[0].ml}" aria-label="${esc(r.item.name)} ${r.big[0].ml}ml 검색대에 올리기"`) : ''}</li>`).join('');
}
function weekly(l) {
  const by = (c) => l.filter((r) => move(r.item).code === c); const nu = by('new');
  return `<p class="wk"><b>이번 주 변동</b> 새로 들어옴 ${nu.length} · 오름 ${by('up').length} · 내림 ${by('down').length} · 그대로 ${by('same').length}${nu.length ? `<br>새로 조심할 제품: ${nu.slice(0, 3).map((r) => esc(r.item.name)).join(', ')}` : ''}</p>`;
}
export function riskView(data) {
  const l = riskList(data); if (!l.length) return ''; const none = l.filter((r) => !r.safe).length;
  return `<h2>AI가 이름만 알려 준 위험 제품 ${l.length}개</h2><p>추천 순위에 있지만 100ml를 넘는 용량으로도 팔려요. ${none}개는 100ml 이하 용량을 찾지 못했어요.</p>${weekly(l)}<ol class="risk">${riskRows(l.slice(0, 3), data.week, true)}</ol>${l.length > 3 ? `<details class="more"><summary>나머지 ${l.length - 3}개 보기</summary><ol class="risk">${riskRows(l.slice(3), data.week, true)}</ol></details>` : ''}`;
}

// ---- 순위를 통째로 검색대에 ----
export function statsView(data) {
  const s = typeStats(data); if (!s.n) return ''; const w = zeroTypes(s);
  const seg = (n, t, c, name) => (n ? `<i class="${c}" style="flex:${n}">${n}<span class="sr">개 ${name}</span></i>` : '');
  return `<h2>${w.name} ${w.n}개 중 어떤 용량을 사도 통과하는 건 ${w.pass}개</h2><p>AI 추천 순위에서 용량이 확인된 ${s.n}개를 통째로 검색대에 올려 봤어요. ${s.mixed}개는 <b>같은 이름인데 어떤 용량을 사느냐에 따라</b> 결과가 갈려요.</p>
<ul class="stats">${s.rows.map((r) => `<li><b>${TYPE_LABEL[r.type]}</b><div>${seg(r.pass, r.n, 'p', '모든 용량 통과')}${seg(r.mixed, r.n, 'm', '용량에 따라 다름')}${seg(r.held, r.n, 'h', '모든 용량 걸림')}</div></li>`).join('')}</ul>
<p class="keys"><span class="p">모든 용량 통과</span><span class="m">용량에 따라 다름</span><span class="h">모든 용량 걸림</span></p><p class="hint">추천 제품 ${scope(data).n}개 중 용량을 확인한 ${s.n}개만 센 결과라 전체 순위의 비율은 아니에요. 측정 주: ${data.week} 주차 · 용량 확인일: ${data.sizesCheckedAt} · 순위 출처 ${ext('https://www.genrank.com', 'GenRank.com')}</p>`;
}

// ---- 결과 ----
function headline(j, trip, n) {
  if (!n) return ['idle', '파우치가 비어 있어요', '챙길 제품을 담으면 바로 판정해요.'];
  if (j.blocked.length) return ['no', `${n}개 중 ${j.blocked.length}개가 걸려요`, '아래에서 하나씩 해결해 보세요.'];
  if (j.overflow) return ['no', `지퍼백이 ${-j.left}ml 넘쳐요`, '용기는 다 괜찮은데 합치면 1L를 넘어요.'];
  return ['ok', '모두 기준 안에 들어요', trip === 'dom' ? '국내선은 액체류 용량 제한이 없어요.' : '지퍼백 입구를 닫아 검색대에 따로 꺼내 주세요.'];
}
export function resultView(st, data) {
  const { items, trip } = st; const j = judgeAll(items, trip); const [tone, h, sub] = headline(j, trip, items.length);
  const pct = Math.min(100, (j.bag / LIMIT.bag) * 100);
  const near = !j.overflow && j.bag >= 800;
  const gauge = trip === 'dom' ? '' : `<div class="gauge ${j.overflow ? 'full' : ''}"><div class="track" role="meter" aria-label="1L 지퍼백 사용량" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="${Math.min(1000, j.bag)}"><i style="width:${pct}%"></i></div><p><b>${j.bag}ml</b> / 1,000ml <span>${j.overflow ? `${-j.left}ml 초과` : `${j.left}ml 남음`}</span></p>${near ? '<p class="hint">용기 모양 때문에 실제로는 다 안 들어갈 수 있어요. 한두 개는 줄이는 편이 안전해요.</p>' : ''}</div>`;
  return `${st.demo ? `<p class="demo">예시 파우치예요. 이번 주 순위에서 골랐어요. ${btn('clear', '비우고 내 것 담기', '', 'text')}</p>` : ''}
<div class="scan ${tone}">${beltView(st, j.rows)}<div class="verdict" role="status"><h2>${icon(tone === 'no' ? 'stop' : tone === 'ok' ? 'check' : 'drop')}${h}</h2><p>${sub}</p></div>${gauge}${trip === 'dom' || !j.bag ? '' : `<div class="belt">${bagSvg(j.rows)}</div>`}${items.length ? `<div class="again">${btn('scan', `${icon('retry')}검색대 다시 지나기`, '', 'text')}</div>` : ''}</div>
${j.overflow ? overflowFix(j) : ''}${j.blocked.length ? `<ul class="fixes">${j.rows.map((r, i) => fixCard(r, i, st, data)).join('')}</ul>` : ''}`;
}
function overflowFix(j) {
  const big = j.rows.map((r, i) => ({ r, i })).filter((x) => x.r.code === 'ok').sort((a, b) => container(b.r.it) - container(a.r.it)).slice(0, 3);
  return `<div class="fix"><h3>큰 것부터 빼 보세요</h3><p>위탁으로 옮기거나 30ml 용기에 덜면 자리가 생겨요.</p><div class="act">${btn('fit', `${icon('swap')}1L에 맞춰 자동 정리`, '', 'btn main')}</div>${big.map(({ r, i }) => `<div class="act wide"><span>${esc(label(r.it))} ${container(r.it)}ml</span>${btn('check', '위탁으로', `data-i="${i}"`)}${container(r.it) > 30 ? btn('pour', '30ml에 덜기', `data-i="${i}" data-ml="30"`) : ''}</div>`).join('')}</div>`;
}
function fixCard(r, i, st, data) {
  const { it, code } = r; const d = `data-i="${i}"`;
  if (code === 'bat-no') return `<li class="fix bad"><h3>${icon('battery')}${esc(label(it))}</h3><p><b>반입 불가.</b> 160Wh를 넘는 보조배터리는 들고 탈 수도, 부칠 수도 없어요.</p><div class="act">${btn('del', '빼기', d)}</div></li>`;
  if (code === 'bat-many') return `<li class="fix bad"><h3>${icon('battery')}${esc(label(it))}</h3><p><b>개수 초과.</b> 보조배터리는 1인당 2개까지예요. 위탁 수하물에도 넣을 수 없어요.</p><div class="act">${btn('del', '빼기', d)}</div></li>`;
  if (code !== 'over') return '';
  const alts = it.id ? alternatives(it, data, st.items.map((x) => x.id)) : [];
  const catItem = it.id && data.categories.find((c) => c.id === it.cat)?.items.find((x) => x.id === it.id);
  return `<li class="fix bad"><h3>${icon('stop')}${catItem ? ext(itemUrl(catItem), esc(it.name)) : esc(it.name)} <em>${it.ml}ml</em></h3><p><b>기내 반입 불가.</b> 용기가 100ml를 넘어요. 조금만 남아 있어도 걸려요.</p>${it.id && data.answers?.carry === 0 ? `<p class="miss"><b>AI 답변에 없던 한 줄</b>“${it.ml}ml라서 국제선 기내에는 못 들고 타요.”</p>` : ''}
<div class="act">${btn('check', `${icon('case')}위탁 수하물로`, d)}${btn('pour', `${icon('drop')}100ml 용기에 덜기`, `${d} data-ml="100"`)}</div>
${alts.length ? `<h4>같은 종류로 바꾸기</h4>${alts.map((a) => `<div class="alt"><div><span class="why">${a.why}</span><b>${a.item.rank}위 ${esc(a.item.name)}</b><small>${a.size.ml}ml · 용량 출처 ${ext(a.size.url, esc(a.size.src))}<br>측정 주: ${data.week} 주차 · ${ext(itemUrl(a.item), 'GenRank')}</small></div>${btn('swap', `${icon('swap')}바꾸기`, `${d} data-id="${a.item.id}" data-ml="${a.size.ml}"`)}</div>`).join('')}` : catItem ? `<p class="hint">순위 안에 용량이 확인된 100ml 이하 ${TYPE_LABEL[it.type]}가 없어요. 덜어 가거나 부치는 방법을 추천해요.</p>` : ''}<div class="act">${btn('ask', `${icon('ask')}AI에게 다시 물을 질문 복사`, d)}</div></li>`;
}

// ---- 순위 목록 ----
export function tabsView(st) {
  return CATS.map((c) => `<a href="?cat=${c.id}" data-act="cat" data-cat="${c.id}" ${!st.q && st.cat === c.id ? 'aria-current="page"' : ''}>${c.label}</a>`).join('');
}
const CHIPS = [30, 50, 100, 150, 200];
function card(x, c, st, week) {
  const inBag = st.items.some((i) => i.id === x.id);
  const known = x.sizes?.length;
  const chip = (ml) => `<button type="button" class="chip ${st.trip === 'intl' && ml > 100 ? 'big' : ''}" data-act="add" data-cat="${c.id}" data-id="${x.id}" data-ml="${ml}" aria-label="${esc(x.name)} ${ml}ml 담기">${ml}ml</button>`;
  const srcs = known ? [...new Map(x.sizes.map((s) => [s.src, s])).values()] : [];
  return `<li class="item"><span class="rank">${x.rank}</span><div><h3>${ext(itemUrl(x), esc(x.name))}</h3><p class="meta">${c.label} ${x.rank}위 · 측정 주: ${week} 주차</p>
<div class="chips">${(known ? x.sizes.map((s) => s.ml) : CHIPS).map(chip).join('')}</div>
<p class="meta">${known ? `용량 출처: ${srcs.map((s) => ext(s.url, esc(s.src))).join(', ')}` : '용량을 확인하지 못했어요. 용기 라벨을 보고 골라 주세요.'}${x.solid ? ' 스틱·고체는 액체류로 볼지 검색 요원이 판단해요. 지퍼백에 같이 담는 편이 안전해요.' : ''}${inBag ? ' <b class="in">담았어요</b>' : ''}</p></div></li>`;
}
export function listView(st, data) {
  const q = (st.q || '').trim().toLowerCase();
  let rows;
  if (q) { const seen = new Set(); rows = data.categories.flatMap((c) => c.items.filter((x) => x.type && x.name.toLowerCase().replace(/\s/g, '').includes(q.replace(/\s/g, '')) && !seen.has(x.id) && seen.add(x.id)).map((x) => [x, c])); }
  else { const c = data.categories.find((k) => k.id === st.cat); rows = c.items.filter((x) => x.type).map((x) => [x, c]); }
  if (!rows.length) return `<div class="empty"><h3>‘${esc(st.q)}’ 검색 결과가 없어요</h3><p>이번 주 순위 안에 없는 제품이에요. 이름과 용량을 직접 적어 담을 수 있어요.</p>${btn('direct', '직접 입력하기')}${btn('reset', '검색 지우기', '', 'text')}</div>`;
  const c = catById(st.cat); const cd = data.categories.find((k) => k.id === st.cat); const hidden = cd.items.length - cd.items.filter((x) => x.type).length;
  const show = rows.slice(0, st.more ? 60 : 5);
  return `<p class="src">${q ? `검색 결과 ${rows.length}개` : `AI 추천 순위 · ${ext(catUrl(c), `GenRank ${c.label} 전체`)}`}<br>측정 주: ${data.week} 주차</p><ul class="list">${show.map(([x, k]) => card(x, catById(k.id), st, data.week)).join('')}</ul>${rows.length > show.length ? btn('more', `${rows.length - show.length}개 더 보기`, '', 'btn full') : ''}${!q && hidden ? `<p class="hint">브랜드 이름만 있는 ${hidden}개는 용량을 판정할 수 없어 목록에서 뺐어요. 순위 숫자는 원본 그대로예요.</p>` : ''}`;
}
export const errorView = (msg) => `<div class="empty err" role="alert"><h3>순위를 불러오지 못했어요</h3><p>${esc(msg)} 담아 둔 제품은 그대로 있어요.</p>${btn('retry', `${icon('retry')}다시 시도`)}</div>`;

// ---- 체크리스트 ----
export function checklistView(st, week, data) {
  const j = judgeAll(st.items, st.trip);
  if (!st.items.length) return '<p class="hint">담은 제품이 여기에 정리돼요.</p>';
  const src = (it) => { const x = it.id && data?.categories.find((c) => c.id === it.cat)?.items.find((k) => k.id === it.id); return x ? ext(itemUrl(x), `${x.rank}위`, 'go') : ''; };
  const row = (r, i) => {
    const it = r.it, key = it.kind === 'battery' ? `b${i}` : `${it.id || it.name}-${it.ml}`;
    const note = it.kind === 'battery' ? (r.code === 'bat-ask' ? '항공사 승인 필요' : r.code === 'bat-ok' ? '몸에 지니기' : '반입 불가') : it.pour ? `${it.ml}ml에서 ${it.pour}ml 용기에 덜기` : `${it.ml}ml`;
    return `<li><label><input type="checkbox" data-act="done" data-key="${esc(key)}" ${st.done?.includes(key) ? 'checked' : ''}><span><b>${esc(label(it))}</b><small>${note}</small></span></label>${src(it)}${it.place === 'checked' || it.pour ? btn('undo', '되돌리기', `data-i="${i}" aria-label="${esc(label(it))} 되돌리기"`, 'text') : ''}<button type="button" class="x" data-act="del" data-i="${i}" aria-label="${esc(label(it))} 빼기">${icon('close')}</button></li>`;
  };
  const group = (title, ic, codes) => { const l = j.rows.map((r, i) => [r, i]).filter(([r]) => codes.includes(r.code)); return l.length ? `<h3>${icon(ic)}${title}</h3><ul class="check">${l.map(([r, i]) => row(r, i)).join('')}</ul>` : ''; };
  return group(st.trip === 'dom' ? '기내 가방' : '1L 지퍼백', 'drop', ['ok']) + group('위탁 수하물', 'case', ['checked']) + group('기내에 직접 휴대', 'battery', ['bat-ok', 'bat-ask']) + group('아직 해결 안 됨', 'stop', ['over', 'bat-no', 'bat-many'])
    + (st.items.some((x) => x.type === 'perfume' && x.place === 'checked') ? '<p class="hint">향수는 불이 붙는 물질이라 부칠 때 별도 기준이 있을 수 있어요. 항공사에 확인해 주세요.</p>' : '')
    + (st.news?.length ? `<div class="news"><h3>저장한 뒤 순위가 새로 측정됐어요</h3><ul>${st.news.map((x) => `<li>${esc(x.name)} <b>${x.to === null ? '순위에서 빠짐' : x.to === x.from ? `${x.to}위 그대로` : `${x.from}위에서 ${x.to}위로`}</b></li>`).join('')}</ul></div>` : '')
    + `<div class="act">${btn('save', '이 기기에 저장', '', 'btn main')}${btn('copy', '목록 복사')}${btn('share', '링크 공유')}${btn('card', '결과 이미지로 자랑하기')}</div><p class="hint">순위 출처: GenRank.com · 측정 주: ${week} 주차</p>`;
}
export function barView(st) {
  const j = judgeAll(st.items, st.trip); const bad = j.blocked.length;
  return `<span class="${bad || j.overflow ? 'no' : 'ok'}">${!st.items.length ? '파우치 비어 있음' : bad ? `${bad}개 걸림` : j.overflow ? '지퍼백 초과' : '모두 기준 안'}</span><span>${st.trip === 'dom' ? `${st.items.length}개 담음` : `${j.bag} / 1,000ml`}</span><a href="#result">결과 보기</a>`;
}
export function rulesView(rules) {
  return rules.items.map((r) => `<div><h3>${r.title}</h3><p>${r.body}</p><p class="meta">${ext(r.url, r.source)} · ${r.date}</p></div>`).join('');
}
export function pageMeta(st, data) {
  const c = catById(st.cat).label; const j = judgeAll(st.items, st.trip); const n = st.items.length;
  if (st.demo || !n) return { title: `${c} 기내 반입 되나요? AI 추천템, 공항 보안검색대 통과할까?`, desc: `AI가 추천한 ${c} 순위(${data.week} 주차)에서 여행에 챙길 제품을 고르면 100ml 제한과 1L 지퍼백 용량을 바로 판정해요.` };
  return { title: `내 파우치 ${n}개, ${j.clear ? '모두 기준 안' : j.blocked.length ? `${j.blocked.length}개 걸림` : '지퍼백 초과'} | 공항 보안검색대 통과할까?`, desc: `${st.items.slice(0, 3).map(label).join(', ')}${n > 3 ? ` 외 ${n - 3}개` : ''}의 기내 반입 판정과 출국 전 패킹 체크리스트예요.` };
}

// ---- 공유 이미지: 엑스레이 결과 한 장 ----
export function cardSvg(st, data) {
  const j = judgeAll(st.items, st.trip); const n = st.items.length; const held = j.blocked.length;
  const rows = j.rows.slice(0, 7); const W = 1080, cell = Math.min(190, 980 / Math.max(rows.length, 1)); const x0 = (W - cell * rows.length) / 2;
  const css = '.a{fill:#dc7a1c;fill-opacity:.55;stroke:#a65408;stroke-width:1.3}.b{fill:#3c7a58;fill-opacity:.6;stroke:#24553b}.c{stroke:#1d4f91;stroke-width:1.6;fill:none}.held .a{fill:#b0261c;stroke:#7d150e}text{font-family:"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif}';
  const g = rows.map((r, i) => {
    const bat = r.it.kind === 'battery'; const b = bat ? { w: 70, h: 38, d: '<rect class="b" width="64" height="38" rx="5"/><rect class="b" x="65" y="12" width="5" height="14"/>' } : bottle(r.it.pour ? 'etc' : r.it.type, container(r.it));
    const k = Math.min(2.6, 270 / b.h, (cell - 24) / b.w); const [c, t] = BADGE[r.code]; const cx = x0 + cell * (i + 0.5); const col = c === 'held' ? '#b0261c' : c === 'pass' ? '#17653f' : '#1d4f91';
    return `<g class="${c}" transform="translate(${cx - (b.w * k) / 2} ${690 - b.h * k}) scale(${k})">${b.d}</g><text x="${cx}" y="755" text-anchor="middle" font-size="36" font-weight="800" fill="${col}">${t}</text><text x="${cx}" y="795" text-anchor="middle" font-size="28" fill="#53615c">${bat ? `${r.it.wh}Wh` : `${container(r.it)}ml`}</text>`;
  }).join('');
  const a = data.answers; const head = held ? `${n}개 중 ${held}개가 걸렸어요` : j.overflow ? `지퍼백이 ${-j.left}ml 넘쳤어요` : `${n}개 모두 기준 안이에요`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><style>${css}</style><rect width="1080" height="1080" fill="#e9eceb"/><text x="60" y="110" font-size="38" fill="#53615c">AI 추천템, 공항 보안검색대 통과할까?</text><text x="60" y="235" font-size="92" font-weight="800" fill="${held || j.overflow ? '#b0261c' : '#17653f'}" letter-spacing="-3">${head}</text><rect x="0" y="350" width="1080" height="340" fill="#fff"/><rect x="0" y="690" width="1080" height="14" fill="#33423d"/><rect x="0" y="704" width="1080" height="116" fill="#dfe5e3"/>${g}<rect y="850" width="1080" height="230" fill="#15211e"/><text x="60" y="925" font-size="38" font-weight="700" fill="#fff">${a?.n ? `AI 화장품 추천 답변 ${a.n}개 중 기내 반입을 말한 건 ${a.carry}개` : '액체 100ml, 1L 지퍼백 기준'}</text><text x="60" y="985" font-size="30" fill="#c3d0cb">한국 출발 ${st.trip === 'dom' ? '국내선' : '국제선'} 기준 · 순위 출처 GenRank.com, ${data.week} 주차</text>${rows.length < n ? `<text x="60" y="1035" font-size="28" fill="#c3d0cb">그림에는 ${rows.length}개만 담았어요</text>` : ''}</svg>`;
}
