import { CATS, LIMIT, encodeItems, decodeItems, findItem, toItem, preset, mahToWh, checklistText, judgeAll, bestFit, container, askText, quickCheck, readAnswer, answerItems, legRows, legItems, demoBuys, guessType, ROUTES, SLOTS, DAYS, PEOPLE, USE, composeByRank, planPack, demoFull, eveTasks, dday, makeIcs, snapshot, rankNews, keepLost } from './core.js';
import { cardSvg, stageView, resultView, packView, planView, eveView, answerView, receiptSvg, optsLine, peopleCtl, quickView, tabsView, listView, errorView, checklistView, barView, pageMeta, passInfo, buyList } from './view.js';

const $ = (s) => document.querySelector(s);
const ROOT = document.documentElement.dataset.root || './';
const KEY = 'airport-check-v1';
const st = { cat: document.documentElement.dataset.cat || 'suncare', q: '', more: false, trip: 'intl', leg: 'out', via: false, buys: [], items: [], done: [], demo: 'rank', days: DAYS.start, people: 1, slots: [...SLOTS], use: {}, error: '', date: '', news: [] };
let data = null, toastTimer;

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } },
};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600); }

function query() {
  const p = [`cat=${st.cat}`];
  if (st.q) p.push(`q=${encodeURIComponent(st.q)}`);
  if (st.trip !== 'intl') p.push(`trip=${st.trip}`);
  if (st.leg === 'back') p.push('leg=back');
  if (st.via) p.push('via=1');
  if (st.days !== DAYS.start) p.push(`days=${st.days}`);
  if (st.people > 1) p.push(`people=${st.people}`);
  const enc = (l) => encodeURIComponent(encodeItems(l)).replace(/%2C/g, ',').replace(/%7E/g, '~');
  if (!st.demo && st.buys.length) p.push(`buy=${enc(st.buys)}`);
  if (!st.demo) p.push(`items=${enc(st.items)}`);
  return `?${p.join('&')}`;
}
function shareUrl() {
  const base = document.querySelector('link[rel=canonical]')?.href;
  const here = /^https?:/.test(location.href) ? new URL(ROOT, location.href).href : new URL('/', base).href;
  return `${here.replace(/\/$/, '')}/c/${st.cat}/${query()}`;
}
function render(parts = ['result', 'plan', 'list', 'check']) {
  if (!data) return;
  if (parts.includes('result')) { $('#stage').innerHTML = stageView(st); $('#result').innerHTML = resultView(st, data); }
  if (parts.some((x) => x !== 'list')) $('#pack').innerHTML = packView(st, data);
  if (parts.includes('plan')) $('#plan').innerHTML = planView(st, data);
  if (parts.includes('list')) { $('#tabs').innerHTML = tabsView(st); $('#list').innerHTML = st.error ? errorView(st.error) : listView(st, data); }
  if (parts.includes('check')) $('#checklist').innerHTML = checklistView(st, data.week, data);
  st.anim = undefined;
  $('#bar').innerHTML = barView(st);
  $('#passinfo').innerHTML = passInfo(st); $('#people').innerHTML = peopleCtl(st); $('#optsnow').textContent = optsLine(st);
  const back = st.leg === 'back';
  $('#buys').hidden = !back; $('#round').hidden = back; $('#buylist').innerHTML = back ? buyList(st) : '';
  $('#listtitle').textContent = back ? '귀국 전 패킹 체크리스트' : '출국 전 패킹 체크리스트';
  $('#via').checked = st.via;
  document.querySelectorAll('[name=leg]').forEach((r) => { r.checked = r.value === st.leg; });
  dateNote();
  document.querySelectorAll('[data-act=ex]').forEach((b) => b.setAttribute('aria-pressed', st.demo === b.dataset.ex));
  document.querySelectorAll('[name=trip]').forEach((r) => { r.checked = r.value === st.trip; });
  const m = pageMeta(st, data);
  document.title = m.title;
  document.querySelector('meta[name=description]').content = m.desc;
  document.querySelector('meta[property="og:title"]').content = m.title;
  document.querySelector('meta[property="og:description"]').content = m.desc;
  try { history.replaceState(null, '', query() + location.hash); } catch { /* 파일로 연 미리보기 */ }
}
function add(it) {
  const list = st.leg === 'back' ? 'buys' : 'items';
  if (st[list].length >= 40 && !st.demo) return toast('40개까지 담을 수 있어요.');
  const fresh = st.demo;
  if (st.demo) { st.items = []; st.buys = []; st.done = []; st.demo = false; }
  st[list].push(it);
  st.anim = legItems(st).length - 1;
  render();
  toast(fresh ? '예시를 비우고 내 파우치를 시작했어요.' : `${it.name || '보조배터리'}, ${list === 'buys' ? '산 것에 ' : ''}담았어요.`);
}

function dateNote() {
  const n = dday(st.date); const el = $('#dday');
  el.textContent = n === null ? '날짜를 넣으면 전날 밤 9시 알림을 캘린더에 담을 수 있어요.' : n < 0 ? '지난 날짜예요. 다음 여행 날짜를 넣어 주세요.' : n === 0 ? '오늘 출국해요. 지금 마지막으로 확인하세요.' : `출국까지 ${n}일 남았어요. 아래 할 일은 전날에 하세요.`;
  $('#eve').innerHTML = n !== null && n >= 0 ? eveView(st) : '';
}
const autosave = () => { const s = store.get(); if (s?.items === encodeItems(st.items)) store.set({ ...s, done: st.done, date: st.date, days: st.days, people: st.people, use: st.use }); };
const goodUse = (u) => Object.fromEntries(Object.entries(u || {}).filter(([k, v]) => Object.hasOwn(USE, k) && v > 0 && v <= 50));

async function loadData() {
  if (window.__DATA__) return window.__DATA__;
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(`${ROOT}data/app.json`, { signal: ac.signal });
    if (!r.ok) throw new Error(`서버가 ${r.status} 오류를 보냈어요.`);
    const d = await r.json();
    if (!d?.categories?.length) throw new Error('받은 데이터가 비어 있어요.');
    return d;
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? '8초 안에 응답이 오지 않았어요.' : e.name === 'TypeError' ? '인터넷 연결을 확인해 주세요.' : e.name === 'SyntaxError' ? '받은 데이터를 읽을 수 없어요.' : e.message);
  } finally { clearTimeout(t); }
}
// 벨트는 화면에 들어왔을 때 움직인다
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('wait');
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { document.documentElement.classList.remove('wait'); io.disconnect(); } }, { rootMargin: '0px 0px -120px 0px' });
  io.observe($('#stage'));
  addEventListener('beforeprint', () => document.documentElement.classList.remove('wait'));
}
setView('bag');
async function start() {
  $('#list').setAttribute('aria-busy', 'true');
  try { data = await loadData(); } catch (e) { $('#list').innerHTML = $('#qa').innerHTML = errorView(e.message); return; } finally { $('#list').removeAttribute('aria-busy'); }
  const p = new URLSearchParams(location.search);
  if (CATS.some((c) => c.id === p.get('cat'))) st.cat = p.get('cat');
  st.q = (p.get('q') || '').slice(0, 40);
  if (Object.hasOwn(ROUTES, p.get('trip') || '')) st.trip = p.get('trip');
  if (p.get('leg') === 'back') st.leg = 'back';
  st.via = p.get('via') === '1';
  const dayN = (v) => (Number.isInteger(+v) && +v >= DAYS.min && +v <= DAYS.max ? +v : null);
  const manN = (v) => (Number.isInteger(+v) && +v >= PEOPLE.min && +v <= PEOPLE.max ? +v : null);
  st.days = dayN(p.get('days')) || st.days; st.people = manN(p.get('people')) || 1;
  $('#q').value = st.q;
  const saved = store.get();
  if (p.has('items')) {
    const r = decodeItems(p.get('items'), data, st.cat); st.items = r.items; st.buys = decodeItems(p.get('buy'), data, st.cat).items; st.demo = false;
    if (saved?.items === encodeItems(st.items)) st.done = saved.done || [];
    if (r.lost) toast(`이번 주 순위에서 빠졌거나 읽을 수 없는 항목 ${r.lost}개는 뺐어요.`);
  } else if (saved?.items) {
    st.items = decodeItems(keepLost(saved, data), data, st.cat).items; st.news = rankNews(saved, data); st.done = saved.done || []; st.trip = Object.hasOwn(ROUTES, saved.trip || '') ? saved.trip : st.trip; st.buys = decodeItems(saved.buys, data, st.cat).items; st.via = !!saved.via; st.days = dayN(p.get('days')) || dayN(saved.days) || st.days; st.use = goodUse(saved.use); st.people = manN(p.get('people')) || manN(saved.people) || 1; st.demo = false;
    toast('저장해 둔 체크리스트를 불러왔어요.');
  } else { st.items = preset(data); st.buys = demoBuys(); if (st.leg === 'back') st.demo = 'back'; }
  st.date = saved?.date || ''; $('#date').value = st.date;
  // 예시 화면은 이미 그려져 있으니 벨트 움직임을 끊지 않는다
  render(st.demo && st.trip === 'intl' && st.leg === 'out' && st.days === DAYS.start && st.people === 1 && !window.__redraw ? ['list', 'check'] : undefined);
  window.__redraw = true;
}

const actions = {
  retry() { $('#qa').innerHTML = ''; $('#list').innerHTML = '<p class="hint" role="status">순위를 다시 불러오는 중이에요.</p>'; start(); },
  cat(b) { st.cat = b.dataset.cat; st.q = ''; st.more = false; $('#q').value = ''; render(['list']); $(`#tabs [data-cat=${st.cat}]`).focus(); },
  more() { st.more = true; render(['list']); $('#list .item:nth-child(6) a')?.focus(); },
  reset() { st.q = ''; $('#q').value = ''; render(['list']); $('#q').focus(); },
  direct() { $('#extra').open = true; $('#dn').value = st.q; go('#direct'); $('#dml').focus(); },
  ex(b) {
    st.people = 1; st.demo = b.dataset.ex; st.trip = 'intl'; st.leg = st.demo === 'back' ? 'back' : 'out'; st.done = []; st.news = [];
    st.items = st.demo === 'full' ? demoFull(data) : preset(data); st.buys = demoBuys(); st.anim = 0; render();
  },
  days(b) { st.days = Math.min(DAYS.max, Math.max(DAYS.min, st.days + +b.dataset.d)); const box = b.closest('section').id; render(['plan', 'pack']); const same = $(`#${box} [data-act=days][data-d="${b.dataset.d}"]`); (same.disabled ? $(`#${box} [data-act=days]:not([disabled])`) : same).focus(); autosave(); },
  people(b) { const big = !!b.closest('.fix'); st.people = Math.min(PEOPLE.max, Math.max(PEOPLE.min, st.people + +b.dataset.d)); render(['result', 'pack', 'check']); if (big) { go('#pack'); toast(`지퍼백 ${st.people}개로 나눴어요.`); } else { const e = $(`#people [data-act=people][data-d="${b.dataset.d}"]`); (e.disabled ? $('#people [data-act=people]:not([disabled])') : e).focus(); } autosave(); },
  slot(b) { const x = b.dataset.slot; st.slots = st.slots.includes(x) ? st.slots.filter((y) => y !== x) : [...st.slots, x]; render(['plan']); $(`#plan [data-slot=${x}]`).focus(); },
  compose() {
    st.items = composeByRank(data, st.days, st.slots, st.use).filter((x) => x.item).map((x) => toItem(x.item, x.cat, x.size.ml));
    st.leg = 'out'; st.buys = []; st.done = []; st.demo = false; st.anim = 0; render(); toResult(); toast(`순위대로 ${st.items.length}개를 담았어요.`);
  },
  plan() {
    const rows = legRows(st); const p = planPack(rows.map((x) => x.it), st.trip, st.days, st.use, st.people); const n = p.ops.length;
    for (const o of [...p.ops].reverse()) { const x = rows[o.i]; if (o.op === 'check') setPlace(x.ref, 'checked'); else if (o.op === 'pour') { x.ref[st.leg === 'back' ? 'bpour' : 'pour'] = o.ml; } else if (st.leg === 'back' && x.list === 'items') x.ref.gone = true; else st[x.list].splice(st[x.list].indexOf(x.ref), 1); }
    st.demo = false; st.anim = 0; render(); go('#pack'); toast(`${n}가지를 바꿔서 완성했어요.`);
  },
  answer() {
    st.items = answerItems(readAnswer($('#qi').value, data)); st.buys = []; st.done = []; st.demo = false; st.leg = 'out'; pasted = encodeItems(st.items); st.anim = 0; render(); toResult(); toast(`AI 답변에서 ${st.items.length}개를 올렸어요.`);
  },
  sample() { $('#qi').value = sampleAnswer(); quick(); },
  view(b) { setView(b.dataset.view); scrollTo({ top: 0, behavior: 'instant' }); },
  leg(b) { setLeg(b.dataset.leg); $('#opts').open = true; toResult(); $('#pass [name=leg]:checked').focus({ preventScroll: true }); },
  receipt() { saveImage(receiptSvg($('#qi').value, data, st.trip), 'ai-pick-receipt.png', '영수증 이미지를 저장했어요.'); },
  buy(b) { const name = b.dataset.name; add({ kind: 'liquid', name, type: guessType(name === '화장수' ? '토너' : name), ml: +b.dataset.ml, place: 'bag', ...(bought() ? { air: true } : {}) }); },
  unbuy(b) { st.buys.splice(+b.dataset.i, 1); st.demo = false; render(); },
  where(b) { const it = st.buys[+b.dataset.i]; if (it.air) delete it.air; else it.air = true; st.demo = false; render(); toast(it.air ? '공항 면세점에서 산 걸로 바꿨어요.' : '시내에서 산 걸로 바꿨어요.'); },
  gone(b) { const it = st.items[+b.dataset.i]; it.gone = !it.gone; st.demo = false; render(); const d = $('#buylist details'); if (d) d.open = true; },
  clear() { st.buys = []; st.leg = 'out'; st.items = []; st.done = []; st.demo = false; render(); go('#pick'); },
  add(b) { const hit = findItem(data, b.dataset.id, b.dataset.cat); if (!hit) return; add(toItem(hit.item, hit.cat.id, +b.dataset.ml)); if (b.closest('#risk, #qa')) toResult(); },
  fit() {
    const rows = legRows(st); const its = rows.map((x) => x.it);
    const idx = judgeAll(its, st.trip).rows.map((r, i) => [r.code, i]).filter(([c]) => c === 'ok').map(([, i]) => i);
    const keep = new Set(bestFit(idx.map((i) => container(its[i]))).map((k) => idx[k])); let n = 0;
    for (const i of idx) if (!keep.has(i)) { setPlace(rows[i].ref, 'checked'); n += 1; }
    st.people = 1; st.anim = 0; st.demo = false; render(); toast(`${n}개만 위탁으로 옮기고 ${keep.size}개를 지퍼백에 남겼어요.`);
  },
  scan() { st.anim = 0; render(['result']); },
  ask(b) { const its = legItems(st); const it = b.dataset.i ? its[+b.dataset.i] : null; copy(askText(it, judgeAll(its, st.trip, st.people).left), '질문을 복사했어요. 쓰는 AI에 붙여 넣어 보세요.'); },
  ics() {
    const n = dday(st.date);
    if (n === null || n < 0) { $('#date').focus(); return toast('출국일을 먼저 골라 주세요.'); }
    if (n === 0 || (n === 1 && new Date().getHours() >= 21)) return toast('전날 밤 9시가 이미 지났어요. 지금 바로 확인해 주세요.');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([makeIcs(st.date, `${checklistText(legItems(st), st.trip, data.week, shareUrl(), st.leg, st.people)}\n\n전날 할 일\n${eveTasks(legItems(st), st.trip, st.leg, st.people).map((t) => `[ ] ${t.text}`).join('\n')}`, shareUrl())], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'packing-check.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('캘린더 파일을 만들었어요. 열어서 추가해 주세요.');
  },
  qadd(b) { add({ kind: 'liquid', name: b.dataset.name.replace(/[~,]/g, ' ').slice(0, 40), type: guessType(b.dataset.name), ml: +b.dataset.ml, place: 'bag' }); toResult(); },
  qbat(b) { add({ kind: 'battery', wh: +b.dataset.wh }); toResult(); },
  del(b) { const x = pickRow(b); if (st.leg === 'back' && x.list === 'items') x.ref.gone = true; else st[x.list].splice(st[x.list].indexOf(x.ref), 1); st.demo = false; render(); },
  check(b) { setPlace(pickRow(b).ref, 'checked'); st.demo = false; render(); toast('위탁 수하물로 옮겼어요.'); },
  pour(b) { pickRow(b).ref[st.leg === 'back' ? 'bpour' : 'pour'] = +b.dataset.ml; st.demo = false; render(); toast(`${b.dataset.ml}ml 용기에 덜어 담는 걸로 바꿨어요.`); },
  undo(b) { setPlace(pickRow(b).ref, 'bag'); render(); },
  swap(b) { const x = pickRow(b); const hit = findItem(data, b.dataset.id, b.dataset.cat || x.ref.cat); st[x.list][st[x.list].indexOf(x.ref)] = toItem(hit.item, hit.cat.id, +b.dataset.ml); st.demo = false; render(); toast('기준에 맞는 제품으로 바꿨어요.'); },
  save() { toast(store.set({ items: encodeItems(st.items), done: st.done, trip: st.trip, buys: encodeItems(st.buys), via: st.via, days: st.days, people: st.people, use: st.use, date: st.date, week: data.week, snap: snapshot(st.items, data) }) ? '이 기기에 저장했어요. 다시 열면 그대로 나와요.' : '이 브라우저에서는 저장할 수 없어요. 목록 복사를 써 주세요.'); },
  copy() { copy(checklistText(legItems(st), st.trip, data.week, shareUrl(), st.leg, st.people), '체크리스트를 복사했어요.'); },
  card() { if (!legItems(st).length) return toast('제품을 먼저 담아 주세요.'); saveImage(cardSvg(st, data), 'airport-check.png', '지퍼백 이미지를 저장했어요.'); },
  async share() {
    const url = shareUrl();
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    copy(url, '링크를 복사했어요.');
  },
};
async function saveImage(svg, name, ok) {
    try {
      const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await img.decode();
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; c.getContext('2d').drawImage(img, 0, 0);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: document.title }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(ok);
    } catch { toast('이미지를 만들지 못했어요. 링크 공유를 써 주세요.'); }
}
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
    const done = document.execCommand('copy'); t.remove(); toast(done ? ok : '복사하지 못했어요. 주소창의 링크를 복사해 주세요.');
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.type === 'checkbox') return;
  if (b.tagName === 'A') { if (e.metaKey || e.ctrlKey || !data) return; e.preventDefault(); }
  if (['retry', 'view'].includes(b.dataset.act)) return actions[b.dataset.act](b);
  if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  actions[b.dataset.act]?.(b);
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'trip') { st.trip = e.target.value; render(); if ($('#qi').value) quick(); }
  if (e.target.name === 'leg') setLeg(e.target.value);
  if (e.target.id === 'via') { st.via = e.target.checked; render(['result']); }
  if (e.target.dataset.act === 'done') {
    const k = e.target.dataset.key; st.done = e.target.checked ? [...st.done, k] : st.done.filter((x) => x !== k);
    autosave();
  }
  if (e.target.dataset.use) {
    const v = Number(e.target.value), k = e.target.dataset.use; if (v > 0 && v <= 50) st.use[k] = v; else delete st.use[k];
    render(['plan', 'pack']); $('#plan details').open = true; $(`#plan [data-use=${k}]`).focus(); autosave();
  }
  if (e.target.id === 'date') { st.date = e.target.value; dateNote(); autosave(); }
});
const pickRow = (b) => legRows(st)[+b.dataset.i];
const bought = () => document.querySelector('[name=buyat]:checked').value === 'air';
function setPlace(ref, place) { if (st.leg === 'back') { ref.bplace = place; delete ref.bpour; if (place === 'bag') { delete ref.pour; } } else { ref.place = place; delete ref.pour; } }
function setLeg(leg) { st.leg = leg; if (st.demo && st.demo !== 'full') st.demo = leg === 'back' ? 'back' : 'rank'; st.anim = 0; render(); }
const toResult = () => go('#stage');
// 휴대폰에서는 파우치·담기·근거 세 화면으로 나눈다. 넓은 화면과 자바스크립트가 없는 화면에서는 모두 펼친다
const VIEW_OF = { plan: 'pick', pick: 'pick', round: 'pick', fact: 'why', stats: 'why', risk: 'why', rules: 'why', pages: 'why' };
function setView(v) { document.body.dataset.view = v; document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === v)); }
function go(sel) { const el = $(sel); if (!el) return; setView(VIEW_OF[el.closest('section')?.id] || 'bag'); el.scrollIntoView(); }
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash.length > 1) { e.preventDefault(); go(a.hash); } });
const sampleAnswer = () => { const by = (t) => data.categories.flatMap((c) => c.items).filter((x) => x.type === t && !x.solid).sort((a, b) => a.rank - b.rank)[0]?.name; return `여행 갈 때 챙기기 좋은 화장품이에요.\n1. ${by('toner')} 200ml\n2. ${by('serum')}\n3. ${by('cream')}\n4. ${by('sun')}\n5. ${data.categories.flatMap((c) => c.items).filter((x) => x.price && x.type === 'cream').sort((a, b) => a.rank - b.rank).map((x) => `${x.name} ${x.price.ml}ml`)[0] || '바디로션 300ml'}`; };
let pasted = null;
function quick() { if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.'); const t = $('#qi').value.trim(); const long = /\n/.test(t) || t.length > 60; if (!long) { $('#qa').innerHTML = quickView(quickCheck(t, data), st.trip, data.week); return; }
  // 아직 내 파우치가 없거나 앞서 붙여 넣은 글이면 바로 지퍼백에 올린다. 직접 싼 파우치는 덮어쓰지 않는다
  const its = answerItems(readAnswer(t, data)); const auto = its.length > 0 && (!!st.demo || !st.items.length || pasted === encodeItems(st.items));
  if (auto) { st.items = its; st.buys = []; st.done = []; st.demo = false; st.leg = 'out'; pasted = encodeItems(its); st.anim = 0; render(); }
  $('#qa').innerHTML = answerView(t, data, st.trip, auto); $('#qa').scrollIntoView({ block: innerWidth < 900 ? 'start' : 'nearest' }); }
$('#quick').addEventListener('submit', (e) => { e.preventDefault(); quick(); $('#qi').blur(); });
$('#qi').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !/\n/.test(e.target.value)) { e.preventDefault(); quick(); } });
$('#qi').addEventListener('paste', () => setTimeout(() => { if (/\n/.test($('#qi').value.trim())) quick(); }));
$('#q').addEventListener('input', (e) => { st.q = e.target.value.slice(0, 40); st.more = false; render(['list']); });
$('#search').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
$('#direct').addEventListener('submit', (e) => {
  e.preventDefault(); if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  const name = $('#dn').value.trim(), ml = Number($('#dml').value);
  if (!name || !(ml > 0 && ml <= 5000)) return toast('이름과 용량(1~5000ml)을 적어 주세요.');
  add({ kind: 'liquid', name: name.replace(/[~,]/g, ' ').slice(0, 40), type: guessType(name), ml, place: 'bag' }); e.target.reset();
});
$('#buyform').addEventListener('submit', (e) => {
  e.preventDefault(); const name = $('#bn').value.trim(), ml = Number($('#bml').value);
  if (!name || !(ml > 0 && ml <= 5000)) return toast('산 것의 이름과 용량을 적어 주세요.');
  add({ kind: 'liquid', name: name.replace(/[~,]/g, ' ').slice(0, 40), type: guessType(name), ml, place: 'bag', ...(bought() ? { air: true } : {}) }); $('#bn').value = ''; $('#bml').value = '';
});
$('#powder').addEventListener('submit', (e) => {
  e.preventDefault(); if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  const name = $('#pn').value.trim(), g = Number($('#pg').value);
  if (!name || !(g > 0 && g <= 5000)) return toast('가루 제품의 이름과 양을 적어 주세요.');
  add({ kind: 'powder', name: name.replace(/[~,]/g, ' ').slice(0, 40), g, place: 'bag' }); e.target.reset();
});
const wh = () => { const v = Number($('#bv').value); return v > 0 ? ($('#bu').value === 'mah' ? mahToWh(v) : v) : 0; };
$('#battery').addEventListener('input', () => { const w = wh(); $('#bw').textContent = w ? `${w}Wh${w > LIMIT.whMax ? ': 반입 불가' : w > LIMIT.whFree ? ': 항공사 승인 필요' : ': 기내 휴대 가능, 위탁 금지'}` : '라벨에 적힌 숫자를 넣어 주세요.'; });
$('#battery').addEventListener('submit', (e) => {
  e.preventDefault(); if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  const w = wh(); if (!(w > 0 && w <= 2000)) return toast('배터리 용량을 확인해 주세요.');
  add({ kind: 'battery', wh: w }); e.target.reset(); $('#bw').textContent = '라벨에 적힌 숫자를 넣어 주세요.';
});
start();
if ('serviceWorker' in navigator && !window.__DATA__ && window.isSecureContext) navigator.serviceWorker.register(`${ROOT}sw.js`).catch(() => {});
