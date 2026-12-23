import { CATS, LIMIT, encodeItems, decodeItems, findItem, toItem, preset, mahToWh, checklistText } from './core.js';
import { resultView, tabsView, listView, errorView, checklistView, barView, pageMeta } from './view.js';

const $ = (s) => document.querySelector(s);
const ROOT = document.documentElement.dataset.root || './';
const KEY = 'airport-check-v1';
const st = { cat: document.documentElement.dataset.cat || 'suncare', q: '', more: false, trip: 'intl', items: [], done: [], demo: true, error: '' };
let data = null, toastTimer;

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } },
};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600); }

function query() {
  const p = [`cat=${st.cat}`];
  if (st.q) p.push(`q=${encodeURIComponent(st.q)}`);
  if (st.trip === 'dom') p.push('trip=dom');
  if (!st.demo) p.push(`items=${encodeURIComponent(encodeItems(st.items)).replace(/%2C/g, ',').replace(/%7E/g, '~')}`);
  return `?${p.join('&')}`;
}
function shareUrl() {
  const base = document.querySelector('link[rel=canonical]')?.href;
  const here = /^https?:/.test(location.href) ? new URL(ROOT, location.href).href : new URL('/', base).href;
  return `${here.replace(/\/$/, '')}/c/${st.cat}/${query()}`;
}
function render(parts = ['result', 'list', 'check']) {
  if (!data) return;
  if (parts.includes('result')) $('#result').innerHTML = resultView(st, data);
  if (parts.includes('list')) { $('#tabs').innerHTML = tabsView(st); $('#list').innerHTML = st.error ? errorView(st.error) : listView(st, data); }
  if (parts.includes('check')) $('#checklist').innerHTML = checklistView(st, data.week);
  $('#bar').innerHTML = barView(st);
  document.querySelectorAll('[name=trip]').forEach((r) => { r.checked = r.value === st.trip; });
  const m = pageMeta(st, data);
  document.title = m.title;
  document.querySelector('meta[name=description]').content = m.desc;
  document.querySelector('meta[property="og:title"]').content = m.title;
  document.querySelector('meta[property="og:description"]').content = m.desc;
  try { history.replaceState(null, '', query() + location.hash); } catch { /* 파일로 연 미리보기 */ }
}
function add(it) {
  if (st.items.length >= 40 && !st.demo) return toast('40개까지 담을 수 있어요.');
  const fresh = st.demo;
  if (st.demo) { st.items = []; st.done = []; st.demo = false; }
  st.items.push(it);
  render();
  toast(fresh ? '예시를 비우고 내 파우치를 시작했어요.' : `${it.name || '보조배터리'}, 담았어요.`);
}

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
async function start() {
  $('#list').setAttribute('aria-busy', 'true');
  try { data = await loadData(); } catch (e) { $('#list').innerHTML = errorView(e.message); return; } finally { $('#list').removeAttribute('aria-busy'); }
  const p = new URLSearchParams(location.search);
  if (CATS.some((c) => c.id === p.get('cat'))) st.cat = p.get('cat');
  st.q = (p.get('q') || '').slice(0, 40);
  if (p.get('trip') === 'dom') st.trip = 'dom';
  $('#q').value = st.q;
  const saved = store.get();
  if (p.has('items')) {
    const r = decodeItems(p.get('items'), data, st.cat); st.items = r.items; st.demo = false;
    if (saved?.items === encodeItems(st.items)) st.done = saved.done || [];
    if (r.lost) toast(`이번 주 순위에서 빠졌거나 읽을 수 없는 항목 ${r.lost}개는 뺐어요.`);
  } else if (saved?.items) {
    st.items = decodeItems(saved.items, data, st.cat).items; st.done = saved.done || []; st.trip = saved.trip || st.trip; st.demo = false;
    toast('저장해 둔 체크리스트를 불러왔어요.');
  } else st.items = preset(data);
  render();
}

const actions = {
  retry() { $('#list').innerHTML = '<p class="hint" role="status">순위를 다시 불러오는 중이에요.</p>'; start(); },
  cat(b) { st.cat = b.dataset.cat; st.q = ''; st.more = false; $('#q').value = ''; render(['list']); $(`#tabs [data-cat=${st.cat}]`).focus(); },
  more() { st.more = true; render(['list']); $('#list .item:nth-child(9) a')?.focus(); },
  reset() { st.q = ''; $('#q').value = ''; render(['list']); $('#q').focus(); },
  direct() { $('#dn').value = st.q; $('#direct').scrollIntoView(); $('#dml').focus(); },
  clear() { st.items = []; st.done = []; st.demo = false; render(); $('#pick').scrollIntoView(); },
  add(b) { const hit = findItem(data, b.dataset.id, b.dataset.cat); if (hit) add(toItem(hit.item, hit.cat.id, +b.dataset.ml)); },
  del(b) { st.items.splice(+b.dataset.i, 1); st.demo = false; render(); },
  check(b) { const it = st.items[+b.dataset.i]; it.place = 'checked'; delete it.pour; st.demo = false; render(); toast('위탁 수하물로 옮겼어요.'); },
  pour(b) { st.items[+b.dataset.i].pour = +b.dataset.ml; st.demo = false; render(); toast(`${b.dataset.ml}ml 용기에 덜어 담는 걸로 바꿨어요.`); },
  undo(b) { const it = st.items[+b.dataset.i]; it.place = 'bag'; delete it.pour; render(); },
  swap(b) { const i = +b.dataset.i; const hit = findItem(data, b.dataset.id, st.items[i].cat); st.items[i] = toItem(hit.item, hit.cat.id, +b.dataset.ml); st.demo = false; render(); toast('기준에 맞는 제품으로 바꿨어요.'); },
  save() { toast(store.set({ items: encodeItems(st.items), done: st.done, trip: st.trip }) ? '이 기기에 저장했어요. 다시 열면 그대로 나와요.' : '이 브라우저에서는 저장할 수 없어요. 목록 복사를 써 주세요.'); },
  copy() { copy(checklistText(st.items, st.trip, data.week, shareUrl()), '체크리스트를 복사했어요.'); },
  async share() {
    const url = shareUrl();
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    copy(url, '링크를 복사했어요.');
  },
};
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
    const done = document.execCommand('copy'); t.remove(); toast(done ? ok : '복사하지 못했어요. 주소창의 링크를 복사해 주세요.');
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.type === 'checkbox') return;
  if (b.tagName === 'A') { if (e.metaKey || e.ctrlKey || !data) return; e.preventDefault(); }
  if (b.dataset.act === 'retry') return actions.retry();
  if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  actions[b.dataset.act]?.(b);
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'trip') { st.trip = e.target.value; render(); }
  if (e.target.dataset.act === 'done') {
    const k = e.target.dataset.key; st.done = e.target.checked ? [...st.done, k] : st.done.filter((x) => x !== k);
    const s = store.get(); if (s?.items === encodeItems(st.items)) store.set({ ...s, done: st.done });
  }
});
$('#q').addEventListener('input', (e) => { st.q = e.target.value.slice(0, 40); st.more = false; render(['list']); });
$('#search').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
$('#direct').addEventListener('submit', (e) => {
  e.preventDefault(); if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  const name = $('#dn').value.trim(), ml = Number($('#dml').value);
  if (!name || !(ml > 0 && ml <= 5000)) return toast('이름과 용량(1~5000ml)을 적어 주세요.');
  add({ kind: 'liquid', name: name.replace(/[~,]/g, ' ').slice(0, 40), type: 'etc', ml, place: 'bag' }); e.target.reset();
});
const wh = () => { const v = Number($('#bv').value); return v > 0 ? ($('#bu').value === 'mah' ? mahToWh(v) : v) : 0; };
$('#battery').addEventListener('input', () => { const w = wh(); $('#bw').textContent = w ? `${w}Wh${w > LIMIT.whMax ? ': 반입 불가' : w > LIMIT.whFree ? ': 항공사 승인 필요' : ': 기내 휴대 가능, 위탁 금지'}` : '라벨에 적힌 숫자를 넣어 주세요.'; });
$('#battery').addEventListener('submit', (e) => {
  e.preventDefault(); if (!data) return toast('순위를 불러온 뒤에 쓸 수 있어요.');
  const w = wh(); if (!(w > 0 && w <= 2000)) return toast('배터리 용량을 확인해 주세요.');
  add({ kind: 'battery', wh: w }); e.target.reset(); $('#bw').textContent = '라벨에 적힌 숫자를 넣어 주세요.';
});
start();
