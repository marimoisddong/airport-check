# AI 추천템, 공항 보안검색대 통과할까?

GenRank 2027 개발 트랙 출품작 (참가번호 0170). AI가 추천한 화장품으로 여행 파우치를 싸 보고, 공항 보안검색대 기준에 걸리는 제품을 출국 전에 찾아 해결하는 웹서비스입니다.

## 이런 순간에 씁니다

출국 전날 밤 11시, 캐리어를 싸다가 AI가 추천해서 산 200ml 토너를 들고 멈춥니다. "반쯤 썼는데 들고 타도 되나?" 안 됩니다. 남은 양이 아니라 용기 용량으로 보기 때문입니다.

1. AI 추천 순위에서 가져갈 제품의 용량을 누릅니다.
2. 100ml를 넘는 제품과 1L 지퍼백 초과를 바로 알려 줍니다.
3. 위탁으로 옮기기, 100ml 용기에 덜기, 같은 종류의 차순위 제품으로 바꾸기 중에서 고릅니다.
4. 완성된 패킹 체크리스트를 저장하거나 복사, 공유합니다.

## GenRank 데이터를 쓰는 곳

| 화면 | API v2 경로 | 필드 |
|---|---|---|
| 선케어 순위 | `GET /categories/products-beauty-suncare/rankings?language=ko&limit=50` | `rankings[].rank, name, slug, id`, `week_start` |
| 스킨케어 순위 | `GET /categories/products-beauty-skincare/rankings` | 같음 |
| 크림·로션 순위 | `GET /categories/products-beauty-moisturizer/rankings` | 같음 |
| 세럼·앰플 순위 | `GET /categories/products-beauty-serum/rankings` | 같음 |
| 향수 순위 | `GET /categories/products-beauty-fragrance/rankings` | 같음 |

순위는 제품 목록과 함께, 걸린 제품의 **차순위 대체품을 고르는 데** 씁니다. 순위와 이름은 원본 그대로이고, 새 점수를 만들지 않습니다. 저장소에 든 첫 데이터는 측정 주 2026-12-20의 API 수집본입니다.

## 우리가 더한 데이터

- `data/sizes.json`: 제품 용량. GenRank에 없는 정보라 제조사, 판매처, GenRank 답변 원문에서 찾아 출처 링크를 붙였습니다(2026-12-24 확인). 못 찾은 제품은 추정하지 않고 "용량을 확인하지 못했어요"로 표시합니다.
- `data/rules.json`: 반입 규정과 출처. 보조배터리는 2026-04-20부터 적용된 1인 2개, 개당 160Wh 이하 기준입니다.

## 로컬 실행

Node 20 이상이면 됩니다. 설치할 패키지는 없습니다.

```bash
npm start        # 빌드 후 http://localhost:4173
npm test         # 판정 규칙 테스트
```

순위 새로 받기:

```bash
GENRANK_API_KEY=발급받은_키 npm run fetch
```

## 배포

1. `site.config.json`의 `siteUrl`을 실제 주소로 바꿉니다.
2. Settings > Secrets and variables > Actions에 `GENRANK_API_KEY`를 등록합니다. **키를 코드나 커밋에 넣지 마세요.**
3. Settings > Pages > Source를 **GitHub Actions**로 바꿉니다.
4. `main`에 푸시합니다. 이후 매주 월·화 오전에 순위를 새로 받아 배포합니다. 받기에 실패하면 지난 데이터를 유지합니다.

## 주소 형식

- `/?cat=suncare&items=제품ID~용량`: 담은 파우치. `~c`는 위탁, `~p100`은 100ml 용기에 덜기, `b~74`는 74Wh 보조배터리
- `/c/suncare/`: 카테고리별 페이지, `/p/제품ID/`: 제품별 기내 반입 답변 페이지

## 한계

- 한국 출발 기준입니다. 경유지와 도착 국가의 규정은 다를 수 있고, 최종 판단은 현장 보안 검색 요원이 합니다.
- 지퍼백 게이지는 용량의 합입니다. 용기 모양 때문에 실제로는 덜 들어갑니다.
- GenRank 수집 데이터에 보조배터리 카테고리가 없어 배터리는 직접 입력합니다.

기획·검수: 참가자 / AI 코딩 도구: Claude
출처: GenRank.com
