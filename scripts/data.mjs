// data/*.json -> 화면이 쓰는 모양. 빌드, 주간 받기, 테스트가 함께 쓴다.
import { CATS, typeOf, isSolid, catUrl } from '../src/core.js';
export function shape(raw, sz, answers) {
  return { week: raw.week, sizesCheckedAt: sz.checkedAt, answers, history: raw.history || [], categories: CATS.map((c) => {
    const src = raw.categories.find((x) => x.id === c.id);
    if (!src?.items?.length) throw new Error(`${c.key} 순위가 비어 있어요. 빌드를 멈춥니다.`);
    return { id: c.id, items: src.items.map((i) => {
      const m = i.name.match(/(\d+)\s?ml\b/i);
      const sizes = sz.sizes[i.slug] || (m ? [{ ml: +m[1], src: '제품명 표기', url: catUrl(c) }] : undefined);
      const note = sz.notes?.[i.slug];
      return { id: i.uid.slice(0, 8), slug: i.slug, name: i.name, rank: i.rank, prev: i.prev ?? null, type: typeOf(i.name, c.id), ...(isSolid(i.name) ? { solid: true } : {}), ...(sizes ? { sizes } : {}), ...(note ? { note } : {}), ...(sz.prices?.[i.slug] ? { price: sz.prices[i.slug] } : {}) };
    }) };
  }) };
}
