// GenRank.com API v2 -> data/rankings.json. 키는 환경 변수로만 받는다.
import { readFile, writeFile } from 'node:fs/promises';
import { CATS, firstPass, judgeAnswers } from '../src/core.js';
import { shape } from './data.mjs';
import { countAnswers, summarize } from './count-answers.mjs';
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY 환경 변수가 없어요.'); process.exit(1); }
const BASE = process.env.GENRANK_BASE_URL || 'https://www.genrank.com/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  for (let n = 1; ; n++) {
    let wait = n * 3000;
    try {
      const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      if (![429, 500, 502, 503, 504].includes(r.status)) throw Object.assign(new Error(`${path}: HTTP ${r.status}`), { fatal: true });
      wait = Math.min(60, Number(r.headers.get('retry-after')) || n * 3) * 1000;
      if (n >= 4) throw Object.assign(new Error(`${path}: HTTP ${r.status}`), { fatal: true });
    } catch (e) { if (e.fatal || n >= 4) throw e; }
    await sleep(wait);
  }
}
const categories = []; const weeks = new Set(); let methodology;
for (const c of CATS) {
  const res = await get(`/categories/${c.key}/rankings?language=ko&limit=50`);
  const d = res.rankings ? res : res.data || {};
  if (!d.rankings?.length || !d.week_start) throw new Error(`${c.key}: 응답에 순위가 없어요.`);
  weeks.add(d.week_start); methodology = d.methodology_version;
  categories.push({ id: c.id, key: c.key, items: d.rankings.map((i) => ({ uid: i.id, slug: i.slug, name: i.name, rank: i.rank, prev: i.previous_rank })) });
  await sleep(2100);
}
if (weeks.size > 1) throw new Error(`카테고리마다 측정 주가 달라요: ${[...weeks].join(', ')}`);
const week = [...weeks][0]; const old = JSON.parse(await readFile('data/rankings.json', 'utf8'));
if (week < old.week) throw new Error(`받은 주(${week})가 저장된 주(${old.week})보다 오래됐어요.`);
// 주간 기록: 들고 탈 제품을 만나는 순위가 매주 어떻게 바뀌는지 쌓는다
const sizes = JSON.parse(await readFile('data/sizes.json', 'utf8'));
let history = old.history || [];
try { const f = firstPass(shape({ week, categories }, sizes)); if (f) history = [...history.filter((h) => h.week !== week), { week, slot: f.slot, name: f.item.name, rank: f.item.rank }].slice(-26); } catch (e) { console.warn(`주간 기록은 건너뛰어요. ${e.message}`); }
if (week === old.week && old.history && JSON.stringify(categories) === JSON.stringify(old.categories)) console.log(`변경 없음: ${week}`);
else { await writeFile('data/rankings.json', JSON.stringify({ week, methodology, fetchedAt: new Date().toISOString(), history, categories }, null, 1)); console.log(`저장: ${week}`); }

// 답변 원문을 받아 숫자만 센다. 실패해도 순위는 그대로 쓰고, 화면에는 지난 집계의 측정 주가 표시된다.
try {
  const prev = JSON.parse(await readFile('data/answers.json', 'utf8')); const cats = []; const texts = [];
  for (const c of prev.categories) {
    await sleep(6500); // 분당 10회 제한
    const r = await get(`/questions/${encodeURIComponent(c.slug)}/results?language=ko`); const d = r.responses ? r : r.data || {};
    if (d.week_start !== week) throw new Error(`${c.slug}: 측정 주가 순위와 달라요 (${d.week_start}).`);
    const count = countAnswers((d.responses || []).map((x) => x.response_text));
    if (CATS.some((k) => k.key.endsWith(`-${c.id}`))) texts.push(...(d.responses || []).map((x) => x.response_text)); // 순위가 있는 다섯 분야만 판정한다
    if (!count.n) throw new Error(`${c.slug}: 답변이 비어 있어요.`);
    cats.push({ id: c.id, question: d.question?.text || c.question, slug: c.slug, ...count });
  }
  await writeFile('data/answers.json', JSON.stringify({ ...summarize(week, cats), judged: judgeAnswers(texts, shape({ week, categories }, sizes)) }, null, 1)); console.log(`답변 집계 저장: ${week}`);
} catch (e) { console.warn(`답변 집계는 지난 값을 유지해요. ${e.message}`); }
