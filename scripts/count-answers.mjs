// AI 답변 원문에서 "용량을 적었나", "기내 반입을 말했나"만 센다. 원문은 저장하지 않는다.
import { CARRY_WORDS as CARRY, plainText as plain } from '../src/core.js';
export function countAnswers(texts) {
  const t = texts.filter((x) => x && x.trim()).map(plain);
  return { n: t.length, size: t.filter((x) => /\d+(?:\.\d+)?\s?(?:ml|㎖|밀리)/i.test(x)).length, carry: t.filter((x) => CARRY.some((w) => x.includes(w))).length };
}
export function summarize(week, cats) {
  const sum = (k) => cats.reduce((s, c) => s + c[k], 0);
  return { week, words: CARRY, n: sum('n'), size: sum('size'), carry: sum('carry'), categories: cats };
}
