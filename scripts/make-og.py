# 공유 이미지(src/og)를 만든다. 배포에는 필요 없고, 제품이나 질문을 더했을 때만 손으로 돌린다.
# 준비: pip install playwright pillow && playwright install chromium / 실행: npm run build && python3 scripts/make-og.py
import glob, html, io, os, re
from PIL import Image
from playwright.sync_api import sync_playwright

css = open('src/style.css', encoding='utf8').read()
bag = re.search(r'<svg class="bag".*?</svg>', open('dist/index.html', encoding='utf8').read(), re.S).group(0)
main = {'main': 'AI 추천템,<br>공항 보안검색대<br>통과할까?', 'suncare': 'AI 추천 선크림,<br>기내에 들고<br>탈 수 있을까?', 'skincare': 'AI 추천 스킨케어,<br>기내에 들고<br>탈 수 있을까?', 'cream': 'AI 추천 크림·로션,<br>기내에 들고<br>탈 수 있을까?', 'serum': 'AI 추천 세럼·앰플,<br>기내에 들고<br>탈 수 있을까?', 'perfume': 'AI 추천 향수,<br>기내에 들고<br>탈 수 있을까?'}
jobs = [(k, t, 'AI 추천 순위로 1L 지퍼백 싸기') for k, t in main.items()]
for kind, sub in (('p', '용량별 기내 반입 판정과 대체품'), ('brand', 'AI 추천 제품 용량과 대체품까지 확인'), ('q', '공항 규정과 실제 제품 용량으로 답해요')):
    for f in sorted(glob.glob(f'dist/{kind}/*/index.html')):
        h1 = re.search(r'<h1>(.*?)</h1>', open(f, encoding='utf8').read()).group(1)
        jobs.append((f'{kind}/{f.split(os.sep)[-2]}', h1, sub))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1200, 'height': 630})
    for name, title, sub in jobs:
        n = len(html.unescape(re.sub('<.*?>', '', title))); size = 76 if n < 24 else 60 if n < 40 else 48
        g.set_content(f'<style>{css} body{{padding:0;width:1200px;height:630px;display:grid;grid-template-columns:660px 1fr;align-items:center;border-top:14px solid #dc7a1c}}h1{{font-size:{size}px;line-height:1.2;margin:0 0 26px}}.l{{padding-left:64px}}.l p{{font-size:30px;line-height:1.4;color:#4c5a55}}.bag{{max-width:none;width:470px;margin:0}}</style><div class=l><h1>{title}</h1><p>{sub}</p></div>{bag}')
        os.makedirs(os.path.dirname(f'src/og/{name}.png'), exist_ok=True)
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').quantize(64).save(f'src/og/{name}.png')
print(len(jobs))
