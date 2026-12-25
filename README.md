# AI 추천템, 공항 보안검색대 통과할까?

**한 줄 정의: AI가 추천한 글을 붙여 넣으면, AI가 빠뜨린 용량 때문에 공항에서 압수당할 뻔한 금액을 계산하는 "AI 추천의 기내 반입 맹점 분석기".**

바로 열기: https://marimoisddong.github.io/airport-check/ (GenRank 2027 개발 트랙, 참가번호 0170)

## 실행 방법

Node 20 이상. 설치되는 외부 패키지는 없습니다. 위에서부터 차례로 실행합니다.

```bash
npm install                       # 의존성 0개
npm test                          # 판정·집계·정적 페이지 테스트 (안에서 빌드까지 해서 dist도 검사)
npm run build                     # dist/ 에 정적 HTML 141개 생성
npm start                         # http://localhost:4173 에서 확인
GENRANK_API_KEY=발급받은_키 node scripts/fetch-genrank.mjs   # 새 주 데이터 받기 (키는 저장소에 없음)
```

## 호출하는 GenRank.com API 경로

`scripts/fetch-genrank.mjs`가 실제로 부르는 경로입니다. 기준 주소는 `https://www.genrank.com/api/v2`, 인증은 `Authorization: Bearer $GENRANK_API_KEY`입니다.

| 경로 | 파라미터 | 쓰는 값 | 쓰는 곳 |
|---|---|---|---|
| `GET /categories/{key}/rankings` | `key` = `products-beauty-suncare`, `products-beauty-skincare`, `products-beauty-moisturizer`, `products-beauty-serum`, `products-beauty-fragrance` / `language=ko` / `limit=50` | `rankings[].rank, previous_rank, name, slug, id`, `week_start` | 처음 통과하는 순위(43위), 순위로 파우치 짜기, 대체품 |
| `GET /questions/{slug}/results` | `slug` = 선크림·세럼·향수 등 추천 질문 8개 / `language=ko` | `responses[].response_text`, `week_start` | 용량을 빠뜨린 답변 비율(48개 중 34개, 71%) |

429와 5xx는 기다렸다 다시 부르고, 실패하면 지난 데이터를 지킵니다. 답변 원문은 저장하지 않고 개수만 남깁니다.

## 휴대폰 화면 (390px 기준)

`@media (max-width:899px)`에서 `내 파우치 / 순위로 담기 / 데이터와 규정` 3탭으로 바뀝니다.

```css
:root{--t2:16px;--s2:8px;--s3:12px;--s4:16px;--tap:44px}   /* 본문 16px, 여백 4의 배수, 누르는 크기 44px 이상 */
@media (max-width:899px){body[data-view=bag] :is(#plan,#pick,#fact,#risk,#rules){display:none}}   /* 탭마다 한 화면만 (일부) */
```

| 첫 화면 | 붙여 넣은 결과 | 완성된 지퍼백 | 영수증 저장 |
|---|---|---|---|
| ![1위부터 50위까지 줄 위에 12위와 34위 걸림, 43위 통과를 표시하고 아래에 입력칸과 판정 버튼, 지퍼백 게이지가 있는 화면](docs/1-first.png) | ![예상 손실 금액과 용량을 빠뜨린 비율, 검색대 실패율이 맨 위에 나온 화면](docs/2-result.png) | ![이 조합으로 싸세요 완성본 화면](docs/3-pack.png) | ![제품별 금액과 손실 합계가 적힌 영수증 이미지](docs/5-receipt.png) |

320, 360, 390, 430, 768, 1280px에서 가로 넘침이 없고, 버튼과 입력칸은 모두 44px 이상입니다. axe-core WCAG 2.1 AA 위반은 0건입니다(2026-12-26, Chromium).

## 규정 판정기와 다른 점

규정 판정기는 내가 용량을 알고 물을 때 답합니다. 이 서비스는 **AI 추천이 말해 주지 않은 것**을 셉니다.

| 화면에 나오는 값 | 계산식 | 코드 (`src/core.js`) |
|---|---|---|
| 압수당할 뻔한 예상 손실 | 100ml를 넘어 못 들고 타는 제품의 가격 합. 글에 적힌 가격이 먼저, 없으면 조사한 판매가 | `blindSpot()`, `priceIn()` |
| 용량을 빠뜨린 비율 | 글에 용량이 없는 제품 ÷ 글에서 찾은 제품 | `blindSpot()` |
| 검색대 실패율 | 걸린 제품 ÷ 용량을 아는 제품 | `blindSpot()`, `failsAt()` |
| 처음 통과하는 순위 | 1위부터 내려가 100ml 이하 용량이 처음 확인된 자리 | `firstPass()` |

가격을 모르는 제품은 0원으로 치지 않고 "몇 개 중 몇 개만 더했다"고 적습니다. 결과는 영수증 이미지로 저장해 공유합니다.

## 데이터에서 찾은 사실 (측정 주 2026-12-20)

**들고 탈 토너는 AI 추천 스킨케어 43위에서야 나옵니다.** 1~42위에 토너는 2개뿐이고, 둘 다 100ml를 넘습니다(단품 기준).

| 순위 | 토너 | 확인한 용량 | 판매가 | 기내 |
|---|---|---|---|---|
| 12위 | 독도 토너 (라운드랩) | 200ml, 500ml | 200ml 13,500원 | 걸림 |
| 34위 | 토니모리 원더 세라마이드 모찌 토너 | 500ml | 11,880원 | 걸림 |
| **43위** | 아누아 어성초 77 토너 | 40ml, 250ml | | **40ml 통과** |

- 순서대로 두 개를 샀다면 예상 손실은 25,380원입니다.
- AI 답변 48개 중 34개(71%)가 용량을 적지 않았고, 기내 반입을 말한 답변은 없었습니다.
- AI 서비스끼리는 비교하지 않습니다. 추천에서 빠진 정보만 셉니다.

## 데이터 파일

| 파일 | 내용 | 출처 |
|---|---|---|
| `data/rankings.json` | 5개 분야 순위와 주간 기록 | GenRank API |
| `data/answers.json` | 답변 수, 용량을 적은 답변 수 | GenRank API 집계 |
| `data/sizes.json` | 제품 용량 88개, 판매가 12개 | 제조사·판매처. 링크와 확인일 포함. 판매가는 바뀔 수 있음 |
| `data/rules.json` | 반입 규정 | 인천국제공항 등 기관 원문 링크 |

모르는 용량은 추정하지 않고 "확인 필요"로 둡니다. 예상 손실은 부치거나 덜어 담지 않고 들고 갔을 때의 값이며, 실제 적발을 뜻하지 않습니다.

## 구조와 배포

- `src/core.js` 판정 규칙, `src/view.js` 화면(빌드와 브라우저가 함께 씀), `src/app.js` 동작, `scripts/build.mjs` 정적 페이지 생성
- `.github/workflows/deploy.yml`: 푸시하면 테스트, 빌드, 배포. 월·화 오전에 새 주 데이터를 받습니다. 키는 GitHub Secrets의 `GENRANK_API_KEY`에만 둡니다.
- 왕복 판정, 일행과 나눠 담기, 노선별 규정, 여행 일수 계산, 주소 형식은 [자세한 설명](docs/details.md)에 있습니다.

기획·검수: 참가자 / AI 코딩 도구: Claude / 출처: GenRank.com
