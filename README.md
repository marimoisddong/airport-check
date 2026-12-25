# AI 추천템, 공항 보안검색대 통과할까?

GenRank 2027 개발 트랙 출품작 (참가번호 0170). AI가 추천한 화장품으로 여행 파우치를 싸고, **가는 편과 오는 편** 보안검색대에서 걸릴 제품을 미리 찾아 해결하는 웹서비스입니다.

바로 열기: https://marimoisddong.github.io/airport-check/

| 첫 화면 | 결과와 이유 | 완성된 지퍼백 |
|---|---|---|
| ![지퍼백에 제품이 담기고 200ml 토너만 부칠 가방으로 간 첫 화면](docs/1-first.png) | ![걸린 이유와 지금 할 일이 나온 결과 화면](docs/2-result.png) | ![이 조합으로 싸세요 완성본 화면](docs/3-pack.png) |

위 그림은 390px 휴대폰 화면을 그대로 찍은 것입니다.

## 일반 반입 규정 검색기와 다른 점

1. 규정 검색기는 "액체는 100ml까지"를 알려 주지만, 여기서는 **AI가 추천한 제품 이름**만 고르면 용량까지 찾아 판정합니다.
2. 판정에서 끝나지 않고 덜기, 바꾸기, 부치기를 조합해 **"이 조합으로 싸세요" 완성본**을 만듭니다.
3. **GenRank 순위가 파우치를 짭니다.** 종류마다 1위부터 검색대에 올려 처음 통과한 제품을 담고, 건너뛴 순위와 이유도 보여 줍니다.

스타일 코드는 `src/style.css` 한 파일에 있습니다. 맨 위 `:root`에 색·글자·여백 변수가, 아래쪽 `@media (max-width:640px)`에 휴대폰 배치가 있습니다.

## 데이터에서 찾은 사실

**AI가 추천한 향수 상위 10위 중 용량을 확인한 8개, 그중 5개(63%)에 100ml를 넘는 용량이 있습니다.** 11위 아래에서는 10개 중 3개(30%)입니다. 위로 추천될수록 큰 용량을 집어 검색대에서 걸리기 쉽습니다.

| | 1~10위 | 11위부터 |
|---|---|---|
| 용량 확인 | 8개 | 10개 |
| 100ml 넘는 용량이 있음 | 5개 (63%) | 3개 (30%) |
| 용량 미확인 (비율에서 뺌) | 2개 | 27개 |

- 계산식: 100ml 넘는 용량으로도 파는 제품 ÷ 용량이 확인된 제품. 측정 주 2026-12-20, 용량 확인 2026-12-24
- 토너·클렌저는 용량을 확인한 7개 중 어떤 용량을 사도 통과하는 제품이 0개입니다.
- 표본이 작아 경향으로만 봅니다. 새 주 데이터가 들어오면 `src/core.js`의 `topFinding()`이 가장 두드러진 분야를 다시 고릅니다.
- AI 서비스끼리는 비교하지 않습니다. 어느 AI가 낫다가 아니라, 추천 순위에서 빠진 정보를 찾는 데 씁니다.
- 답변 원문은 저장하거나 게시하지 않고 개수만 남깁니다(`scripts/count-answers.mjs`).

### 카테고리별 통과율과 검색대 리스크 지수

"AI 추천을 이름만 보고 샀을 때 어느 분야가 검색대에서 가장 위험한가"를 GenRank 순위와 답변 원문으로 계산합니다.

| 추천 분야 | 용량 확인 | 통과율 | 용량을 안 적은 답변 | 리스크 지수 |
|---|---|---|---|---|
| 향수 | 18개 | 56% | 6개 중 5개 | **37** |
| 스킨케어 | 18개 | 50% | 6개 중 3개 | **25** |
| 크림·로션 | 16개 | 88% | 6개 중 4개 | **8** |
| 선케어 | 16개 | 94% | 6개 중 5개 | **5** |
| 세럼·앰플 | 19개 | 89% | 6개 중 2개 | **4** |

- **통과율** = 용량이 확인된 추천 제품 중, 어떤 용량을 사도 100ml 이하인 제품의 비율
- **리스크 지수** = (걸리는 용량이 있는 제품 ÷ 용량 확인 제품) × (용량을 안 적은 답변 ÷ 전체 답변) × 100
- **순위와 함께 봐야 나오는 사실**: 향수는 위로 추천될수록 더 걸렸습니다. 상위 10위 안에서는 8개 중 5개, 11위부터는 10개 중 3개에 걸리는 용량이 있습니다.
- 지수는 우리가 만든 값이며 실제 적발 확률이나 GenRank 공식 지표가 아닙니다. 분야마다 답변이 6개라 작은 차이에는 의미를 두지 않습니다.
- 계산 코드는 `src/core.js`의 `catRisk()`이고, 새 주 데이터가 들어오면 화면 값이 다시 계산됩니다. 위 표는 측정 주 2026-12-20 기준입니다.

## 왕복 시뮬레이션: 700ml 위스키는 되고 200ml 토너는 걸린다

보안검색은 갈 때 한 번, 올 때 한 번 있습니다. 오는 편은 가져갔던 파우치에 현지에서 산 것이 더해지고, **크기보다 어디서 샀는지**가 결과를 가릅니다.

| 오는 편에 산 것 | 산 곳 | 판정 |
|---|---|---|
| 위스키 700ml | 공항 면세점(밀봉 봉투) | 통과. 1L 지퍼백과 따로 봄 |
| 토너 200ml | 시내 드럭스토어 | 걸림. 용기가 100ml 초과 |
| 향수 100ml | 시내 | 통과. 대신 가져갔던 파우치와 합쳐 1L 안이어야 함 |

1. `오는 편`을 누르면 가져갔던 파우치가 그대로 넘어옵니다. 다 쓴 것은 빼면 됩니다.
2. 산 것을 버튼 한 번으로 담고 `시내·마트`와 `공항 면세점`을 바꿔 봅니다.
3. 지퍼백이 1L를 넘으면 **어떤 제품을 더 작은 용량의 GenRank 순위 제품으로 바꾸면 되는지** 바로 나오고, 한 번 눌러 바꿉니다.
4. 갈아타는 여행이면 밀봉 면세품을 다시 검사한다고 알려 줍니다.

### 노선별 규정 스위치

| 노선 | 액체 | 더 보는 것 |
|---|---|---|
| 국제선 일반 | 용기당 100ml, 1L 지퍼백 1개 | 보조배터리 2개 |
| 미국행 | 같음 | 용기당 350ml 이상 가루는 기내 반입 불가 |
| 호주행 | 같음 | 무기 가루는 합쳐서 350ml(350g) 미만 |
| 국내선 | 용량 제한 없음 | 보조배터리 제한만 적용 |

규정 원문 링크와 확인일은 `data/rules.json`에 있고 화면 아래 "판정에 쓴 규정"에도 나옵니다. 판정 코드는 `src/core.js`의 `ROUTES`와 `judgeAll()`입니다.

## 이런 순간에 씁니다

출국 전날 밤 11시, 캐리어를 싸다가 AI가 추천해서 산 200ml 토너를 들고 멈춥니다. "반쯤 썼는데 들고 타도 되나?" 안 됩니다. 남은 양이 아니라 용기 용량으로 보기 때문입니다.

1. 첫 화면 예시 3개 중 하나를 누르면 제품이 검색대를 지나 **통과는 지퍼백으로, 걸린 것은 부칠 가방으로** 들어갑니다.
2. 내 제품은 `토너 120ml`처럼 적거나 순위에서 눌러 담습니다. 지퍼백 게이지가 바로 찹니다.
3. 화면은 **판정, 이유, 지금 할 일, 근거** 순서로 이어집니다.
4. 화면 아래 `한 번에 정리`를 누르면 걸린 것과 넘친 것을 고친 완성본이 됩니다.
5. 완성된 지퍼백을 이미지로 저장하거나 링크로 공유합니다.

다루는 범위는 **가는 편과 오는 편의 보안검색대**입니다. 세관 신고, 면세 한도, 검역은 다루지 않습니다.

### 다시 찾아오는 이유

- 저장한 파우치, 출국일, 체크 표시가 다음 방문 때 그대로 나옵니다(`localStorage`).
- 출국일을 넣으면 담은 것에 맞춘 **전날 할 일**이 나오고, 캘린더 알림에도 들어갑니다.
- **여행 일수**를 바꾸면 필요한 용량과 덜어 담을 공병 크기가 다시 계산됩니다.
- 돌아올 때 **오는 편**에 산 것만 더하면 다시 판정합니다.
- 순위가 바뀐 제품을 지난주와 비교해 보여 줍니다. 지난주 값이 없으면 표시하지 않습니다.
- 한 번 연 화면은 공항에서 인터넷이 끊겨도 열립니다.

### 여행 일수 계산 기준

| 종류 | 하루 | 기준 |
|---|---|---|
| 선크림 | 3ml | 얼굴만 1회 1ml씩 3번. [권장 두께 2mg/㎠와 한국인 얼굴 면적](https://v.daum.net/v/20250502073030502)으로 계산 |
| 크림·로션 | 2.5ml | 얼굴과 목 1회 1.25g씩 2번. [핑거팁 유닛 2.5개](https://thedeconstruct.in/blogs/skin-information/how-much-moisturizer-should-you-apply) |
| 토너, 클렌저 | 4ml | 어림값. 공식 기준을 찾지 못했습니다 |
| 세럼 | 1ml | 어림값 |
| 향수 | 0.5ml | 어림값 |

화면에서 직접 바꿀 수 있고, 어림값은 화면에도 어림값이라고 적습니다.

## 코드에서 확인할 수 있는 곳

| 확인할 것 | 위치 |
|---|---|
| 제품마다 GenRank 원본 페이지 링크 | `src/core.js`의 `itemUrl()`. 순위 목록, 바로 확인 결과, 걸린 제품, 대체품, 위험 제품, 체크리스트에 모두 붙습니다 |
| 화면의 핵심 숫자를 API 응답으로 계산 | 상위 10위 초과 비율: `src/core.js`의 `topOver()`. 주간 변동: `move()` (모두 순위 응답). 용량을 적은 답변 수: `scripts/count-answers.mjs` |
| 카테고리별 통과율과 리스크 지수 | `src/core.js`의 `catRisk()`, 화면은 `src/view.js`의 `riskIndexView()` |
| 가는 편·오는 편과 노선별 판정 | `src/core.js`의 `ROUTES`, `legItems()`, `judgeAll()` |
| 지퍼백에 담기는 첫 화면 | `src/view.js`의 `stageSvg()`, 움직임은 `src/style.css`의 `@keyframes fly`, `hop` |
| GenRank 순위로 파우치 짜기 | `src/core.js`의 `composeByRank()` |
| 완성본 자동 제안 | `src/core.js`의 `planPack()` |
| API 값과 직접 조사한 값의 구분 | `src/view.js`의 `sizeFrom()`. 화면에 `GenRank API`, `직접 조사` 표시가 붙습니다 |
| 휴대폰 전용 배치 | `src/style.css`의 `:root` 변수와 `@media (max-width:640px)` 블록 |
| 브랜드별 정적 페이지 생성 | `scripts/build.mjs`의 `brandPage()`, 결과는 `dist/brand/<slug>/index.html` |
| 새 주 측정을 다시 읽는 예약 작업 | `.github/workflows/deploy.yml`의 `schedule: cron '17 1 * * 1,2'` (한국 시간 월·화 10:17). `scripts/fetch-genrank.mjs`가 받은 주를 비교해 새 주만 저장합니다 |
| 받기에 실패했을 때 | 지난 데이터를 유지하고, 화면에는 그 데이터의 측정 주를 그대로 표시합니다 |

## GenRank 데이터를 쓰는 곳

| 화면 | API v2 경로 | 필드 |
|---|---|---|
| 선케어 순위 | `GET /categories/products-beauty-suncare/rankings?language=ko&limit=50` | `rankings[].rank, name, slug, id`, `week_start` |
| 스킨케어 순위 | `GET /categories/products-beauty-skincare/rankings` | 같음 |
| 크림·로션 순위 | `GET /categories/products-beauty-moisturizer/rankings` | 같음 |
| 세럼·앰플 순위 | `GET /categories/products-beauty-serum/rankings` | 같음 |
| 답변 집계 | `GET /questions/{slug}/results?language=ko` | `responses[].response_text`, `week_start` |
| 향수 순위 | `GET /categories/products-beauty-fragrance/rankings` | 같음 |

순위는 제품 목록과 함께, 걸린 제품의 **차순위 대체품을 고르는 데** 씁니다. 제품 순위와 이름은 원본 그대로 씁니다. 우리가 계산한 값은 리스크 지수뿐이고, 화면에서 식과 함께 따로 표시합니다. 저장소에 든 첫 데이터는 측정 주 2026-12-20의 API 수집본입니다.

## 우리가 더한 데이터

- `data/sizes.json`: 제품 용량. GenRank에 없는 정보라 제조사, 판매처, GenRank 답변 원문에서 찾아 출처 링크를 붙였습니다(2026-12-24 확인). 못 찾은 제품은 추정하지 않고 "용량을 확인하지 못했어요"로 표시합니다.
- `data/rules.json`: 반입 규정과 출처. 보조배터리는 2026-04-20부터 적용된 1인 2개, 개당 160Wh 이하 기준입니다. 밀봉 면세품과 미국행·호주행 가루 규정도 기관 원문 링크와 함께 들어 있습니다(2026-12-25 확인).

## 로컬 실행

Node 20 이상이면 됩니다. 설치할 패키지는 없습니다.

```bash
npm start        # 빌드 후 http://localhost:4173
npm test         # 판정 규칙, 링크, 정적 페이지 테스트
```

순위 새로 받기:

```bash
GENRANK_API_KEY=발급받은_키 npm run fetch
```

## 검색으로 들어오는 페이지

`npm run build`가 정적 HTML 130개를 만듭니다. 브랜드·분야·질문·제품 페이지에는 제목, 설명, 공유 이미지가 저마다 따로 있고, 제품 용량과 판정, 대체품, GenRank.com 링크가 자바스크립트 없이도 들어 있습니다.

| 유형 | 주소 |
|---|---|
| 브랜드 | [https://marimoisddong.github.io/airport-check/brand/roundlab/](https://marimoisddong.github.io/airport-check/brand/roundlab/) |
| 브랜드 | [https://marimoisddong.github.io/airport-check/brand/laroche-posay/](https://marimoisddong.github.io/airport-check/brand/laroche-posay/) |
| 브랜드 | [https://marimoisddong.github.io/airport-check/brand/chanel/](https://marimoisddong.github.io/airport-check/brand/chanel/) |
| 분야 | [https://marimoisddong.github.io/airport-check/c/perfume/](https://marimoisddong.github.io/airport-check/c/perfume/) |
| 분야 | [https://marimoisddong.github.io/airport-check/c/skincare/](https://marimoisddong.github.io/airport-check/c/skincare/) |
| 질문 | [https://marimoisddong.github.io/airport-check/q/toner-200ml/](https://marimoisddong.github.io/airport-check/q/toner-200ml/) |
| 질문 | [https://marimoisddong.github.io/airport-check/q/duty-free-liquor/](https://marimoisddong.github.io/airport-check/q/duty-free-liquor/) |
| 질문 | [https://marimoisddong.github.io/airport-check/q/power-bank-20000/](https://marimoisddong.github.io/airport-check/q/power-bank-20000/) |

모든 페이지가 `sitemap.xml`과 첫 화면의 "바로 찾아보기"에 연결됩니다. 용량이 하나도 확인되지 않은 브랜드와 제품은 페이지를 만들지 않습니다. 안쪽 링크가 실제 파일로 이어지는지는 `npm test`가 검사합니다.

## 모바일 화면 구조

휴대폰(360~430px)에서 먼저 쓰는 화면이라 `src/style.css`에 전용 블록을 두었습니다.

```css
:root{
  --ok:#17653f;--no:#b0261c;--amber:#8a4a00;--blue:#1d4f91;   /* 통과, 불가, 확인, 링크·밀봉 */
  --t1:14px;--t2:16px;--t3:18px;--t4:22px;--t5:28px;          /* 본문 16px */
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:24px;--s6:32px;  /* 여백은 4의 배수 */
  --tap:44px;                                                 /* 누르는 크기 */
}
@media (max-width:640px){ /* 휴대폰: 버튼은 한 줄 전체, 대체품 카드는 세로로 */
  .act.wide .btn{flex:1 1 100%}
  .alt{display:block}.alt .btn{width:100%;margin-top:var(--s2)}
  .chip,.btn,.where,.x{min-height:44px}
}
```

| 자리 | 모양 | 하는 일 |
|---|---|---|
| 첫 화면 `.stage` | 검색대, 투명 지퍼백, 수하물 태그가 달린 가방, 트레이 | 제품이 나뉘어 담기고 판정과 게이지가 바로 아래에 나옴 |
| `#pass` | 절취선이 있는 탑승권 | 가는 편·오는 편과 노선 4개 |
| `#pack` | 구멍 뚫린 수하물 태그 | "이 조합으로 싸세요" 완성본 |
| `#listing` | 아래가 톱니로 잘린 영수증 | 체크리스트와 전날 할 일 |
| `#bar` | 화면 아래 고정 막대 | 지퍼백 남은 용량, 부칠 것 개수, **지금 할 일 버튼 하나**(순위로 짜기, 한 번에 정리, 완성본 저장) |

통과와 불가는 색만으로 나누지 않습니다. 통과는 동그라미 체크, 불가는 팔각형 X, 확인은 세모 느낌표에 글자를 함께 씁니다. 아이콘은 모두 인라인 SVG입니다.

## 모바일 확인

Chromium에서 배포용 빌드를 열어 잰 값입니다.

| 화면 폭 | 가로 넘침 | 가장 작은 버튼·입력칸 높이 |
|---|---|---|
| 320, 360, 375, 390, 430px | 없음 | 44px |
| 768, 1280px | 없음 | 44px |

- 한 손 조작: 지퍼백 남은 용량과 부칠 것 개수가 화면 아래 고정 막대에 항상 보이고, 누르면 결과로 이동합니다.
- 입력칸 글자는 16px 이상이라 아이폰에서 화면이 저절로 확대되지 않습니다. 용량 칸은 숫자 키패드가 열립니다.
- 아이폰 아래쪽 안전 영역(`safe-area-inset-bottom`)을 비워 막대가 가려지지 않습니다.
- 홈 화면에 추가할 수 있고(`manifest.webmanifest`), 한 번 열면 인터넷 없이도 열립니다(`src/sw.js`).
- 완성된 지퍼백을 1080×1350 이미지로 만들어 휴대폰 공유 창으로 바로 보낼 수 있습니다.
- 움직임 줄이기 설정을 켠 기기에서는 제품이 이미 담긴 상태로 나옵니다.
- axe-core로 첫 화면, 오는 편, 분야, 브랜드, 질문, 제품, 404 화면을 검사해 WCAG 2.1 AA 위반이 0건이었습니다(2026-12-25). 키보드만으로도 모든 버튼을 쓸 수 있습니다.
- 데이터 응답이 8초를 넘거나 실패하면 안내와 다시 시도 버튼이 나옵니다.

## 배포

1. `site.config.json`의 `siteUrl`을 실제 주소로 바꿉니다.
2. Settings > Secrets and variables > Actions에 `GENRANK_API_KEY`를 등록합니다. **키를 코드나 커밋에 넣지 마세요.**
3. Settings > Pages > Source를 **GitHub Actions**로 바꿉니다.
4. `main`에 푸시합니다. 이후 매주 월·화 오전에 순위를 새로 받아 배포합니다. 받기에 실패하면 지난 데이터를 유지합니다.

## 주소 형식

- `/?cat=suncare&items=제품ID~용량`: 담은 파우치. `~c`는 위탁, `~p100`은 100ml 용기에 덜기, `b~74`는 74Wh 보조배터리, `w~이름~400`은 가루 400g
- `&trip=us`: 노선(`us`, `au`, `dom`), `&leg=back&buy=x~위스키~700~a`: 오는 편과 산 것. `~a`는 공항 면세점
- `/c/suncare/`: 카테고리별 페이지, `/p/제품ID/`: 제품별 기내 반입 답변 페이지, `/brand/roundlab/`: 브랜드별 페이지, `/q/toner-200ml/`: 질문별 페이지
- `&days=7`: 여행 일수

## 한계

- 한국과 해외를 오가는 여행 기준입니다. 오는 편 공항의 규정은 100ml·1L 기준으로 보며, 나라마다 다를 수 있습니다.
- 최종 판단은 현장 보안 검색 요원이 합니다.
- 지퍼백 게이지는 용량의 합입니다. 용기 모양 때문에 실제로는 덜 들어갑니다.
- GenRank 수집 데이터에 보조배터리 카테고리가 없어 배터리는 직접 입력합니다.

기획·검수: 참가자 / AI 코딩 도구: Claude
출처: GenRank.com
