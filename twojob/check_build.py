"""통합 빌드 검수. 저장소 루트에서 python3 -m twojob.check_build <빌드 폴더>."""
import argparse
import hashlib
from collections import Counter
from html import unescape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree

from PIL import Image, features, __version__ as pillow_version

from . import load_content
from .posters import LABELS, poster


def check(out, manifest=None):
    guides, cases = load_content()
    jobs = {f'/twojob/{slug}/': meta['title'] for slug, (meta, _) in guides.items()}
    examples = {p['url']: p['title'] for p in cases.values()}
    paths = set(jobs) | {url.split('#')[0] for url in examples} | {'/twojob/', '/twojob/ai/'}

    def require(ok, detail):
        if not ok:
            raise ValueError(detail)

    def read(key):
        return (out / key.lstrip('/')).read_text(encoding='utf-8')

    pages = {'/' + p.parent.relative_to(out).as_posix() + '/' for p in (out / 'twojob').rglob('index.html')}
    require(paths == pages, f'생성 페이지 차이 {paths ^ pages}')
    search = json.loads(read('assets/dz/tj.search.js').split('=', 1)[1].strip().removesuffix(';'))
    hub = read('index.html')
    require('tj.search.js' in hub, '홈 검색 파일 누락')
    # 홈 스크롤 장면을 사용하는 경우, 간판을 그대로 검색해도 글을 찾을 수 있어야 한다.
    if 'id="hzStage"' in hub:
        labels = re.search(r'window\.ZORRO_TWO=(\[.*?\]);', hub)
        require(labels, '홈 투잡 간판 누락')
        signs = json.loads(labels[1])
        require(signs and len(signs) == len(set(signs)), '홈 투잡 간판 누락 또는 중복')
        for sign in signs:
            require(sign.strip() and any(sign in title for title in jobs.values()), f'도감 제목에 없는 홈 간판 {sign}')
    for kind, expected in [('jobs', jobs), ('cases', examples)]:
        rows = [(r['url'], r['title']) for r in search[kind]]
        require(Counter(rows) == Counter(expected.items()), f'{kind} 검색 주소·제목 불일치')

    # 직무 사전과 같은 글꼴·탐색 구조를 최종 산출물에서 비교한다.
    jobs_page = read('jobs/index.html')
    font_links = re.findall(r'href="(https://fonts.googleapis.com/css2[^"]+)"', jobs_page)
    require(bool(font_links), '직무 사전 글꼴을 확인하세요')
    home = read('twojob/index.html')
    for marker in ('class="v2-hero"', 'class="v2-stats"', 'class="v2-search"', 'class="v2-ticker"'):
        require(marker in home, f'투잡 도감 공통 상단 누락 {marker}')
    require(home.count('id="tj-query"') == 1, '투잡 검색 입력란 수')
    require(home.index('id="tj-query"') < home.index('class="tj-feature"'), '투잡 검색 위치')
    require(f'검색 가능 투잡</dt><dd>{len(guides)}<small>' in home, '도감 글 수 불일치')
    require(f'AI 활용 사례</dt><dd>{len(cases)}<small>' in home, 'AI 사례 수 불일치')

    posters = re.findall(r'<span class="kw">([^<]+)</span>', home)
    require(len(posters) == len(set(posters)) == len(guides), '도감 썸네일 누락 또는 키워드 중복')
    require(set(LABELS) == set(guides), f'글과 썸네일 표제 대조 {set(LABELS) ^ set(guides)}')
    for slug, (meta, _) in guides.items():
        require(LABELS[slug].strip() and f'<a href="/twojob/{slug}/">{poster(meta)}' in home,
                f'{slug} 목록에서 제목과 썸네일 연결 확인')
    require(home.count('<svg class="mask"') == len(guides), '직무 사전 공통 마스크 누락')
    ai = read('twojob/ai/index.html')
    require(ai.count('class="field-choice" data-task=') == len(cases), 'AI 작업별 분류 누락')
    require(ai.count('class="case-art"') == len(cases), 'AI 삽화 누락')

    keys, images, canonical = set(), set(), set()
    fingerprints = {}
    info = read('llms.txt')
    soon = re.search(r'^## 곧 여는 곳\n(.*?)(?=^## |\Z)', info, re.M | re.S)
    require((not soon or '/twojob/' not in soon[1]) and '## 투잡 도감' in info and '## AI 활용 사례' in info,
            'llms.txt의 도감 공개 상태와 목록 확인')
    for path in sorted(paths):
        page = read(path + 'index.html')
        require(all(url in page for url in font_links) and '<script data-wf>' in page, f'{path} 공통 글꼴')
        for marker in ('<header class="zn">', 'class="zb dz-zb5"', 'class="dz-sub"', '/assets/dz/dz.js'):
            require(marker in page, f'{path} 공통 메뉴 누락 {marker}')

        def one(pattern):
            matches = re.findall(pattern, page)
            require(len(matches) == 1, f'{path} {pattern} 항목 {len(matches)}건')
            return unescape(matches[0])

        url = one(r'<link rel="canonical" href="([^"]+)"')
        require(urlsplit(url).path == path and url == one(r'<meta property="og:url" content="([^"]+)"'), path)
        require(url in info, f'{path} llms.txt 누락')
        canonical.add(url)
        if path in ('/twojob/', '/twojob/ai/'):
            ld = [json.loads(s) for s in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)]
            require(any(i.get('@type') == 'CollectionPage' and i.get('url') == url for i in ld),
                    f'{path} 목록 구조화 데이터 누락')
            trail = next((i['itemListElement'] for i in ld if i.get('@type') == 'BreadcrumbList'), [])
            require([urlsplit(x['item']).path for x in trail]
                    == ['/', '/twojob/'] + ([path] if path == '/twojob/ai/' else []), f'{path} 탐색 경로 확인')
        key = one(r'data-tj-page="([^"]+)"')
        require('data-dzp="twojob"' in page and key == path.strip('/').replace('/', '-') and key not in keys,
                f'{path} 통계 키 오류')
        keys.add(key)
        image = one(r'<meta property="og:image" content="([^"]+)"')
        require(image not in images, f'{path} 공유 그림 중복')
        images.add(image)
        file = out / urlsplit(image).path.lstrip('/')
        with Image.open(file) as png:
            require(png.size == (1200, 630), f'{path} 공유 그림 크기')
            png.verify()
        if manifest:
            with Image.open(file) as png:
                require(png.mode == 'RGB', f'{path} 공유 이미지 색상 모드')
                fingerprints[path] = {
                    'rgb': hashlib.sha256(png.tobytes()).hexdigest(),
                    'png': hashlib.sha256(file.read_bytes()).hexdigest(),
                }
        menu = one(r'<nav class="dz-sub"[^>]*>([\s\S]*?)</nav>')
        for anchor in ('calculator', 'evidence'):
            require((f'href="#{anchor}"' in menu) == (path in jobs), f'{path} 메뉴 {anchor}')
            if path in jobs:
                require(page.count(f'id="{anchor}"') == 1, f'{path} 본문 {anchor}')
        if path in jobs or path in examples:
            require('tj-detail"' in page and 'class="crumbs"' in page, f'{path} 상세 화면·경로 누락')
            require(one(r'<h1 class="name">([^<]+)</h1>') == (jobs.get(path) or examples[path]),
                    f'{path} 상세 제목 불일치')
        if path in jobs:
            for tag in ('class="m-controls"', 'id="monthlyOutput"', 'id="compareFilter"'):
                require(page.count(tag) == 1, f'{path} 계산기 {tag} 확인')
            nav = one(r'<nav class="jnav"[^>]*>([\s\S]*?)</nav>')
            body = one(r'<article id="read"[^>]*>([\s\S]*?)</article>')
            sections = re.findall(r'<(?:section|div(?= id="calculator")) id="([a-z0-9-]+)"', body)
            options = re.findall(r'<option value="([a-z0-9-]+)"', nav)
            require(options == sections, f'{path} 목차 항목 또는 순서 확인')
            tabs = re.findall(r'href="#([^"]+)"', nav)
            anchors = {'work', 'demand', 'pay', 'calculator', 'start', 'evidence', 'ai-case'}
            require(tabs == [i for i in sections if i in anchors], f'{path} 바로가기 순서 확인')
        if path + '#ai-case' in examples:
            require(page.count('id="ai-case"') == 1, f'{path} 실습 위치')

    for name in ('sitemap-pages.xml', 'sitemap-google.xml'):
        if name == 'sitemap-google.xml' and not (out / 'company/data/core.json').exists():
            continue  # 회사 데이터를 생략하는 --preview
        locs = ElementTree.parse(out / name).findall('.//{*}loc')
        urls = [loc.text for loc in locs if urlsplit(loc.text).path.startswith('/twojob/')]
        require(Counter(urls) == Counter(canonical), f'{name} 누락·중복·이전 주소 확인')
    if manifest:
        print(f"Pillow {pillow_version}, FreeType {features.version('freetype2')}")
        for kind in ('rgb', 'png'):
            values = {path: row[kind] for path, row in fingerprints.items()}
            digest = hashlib.sha256(json.dumps(values, sort_keys=True).encode()).hexdigest()
            print(f"{kind} ({len(values)}): {digest}")
        manifest.write_text(json.dumps(fingerprints, sort_keys=True, indent=2), encoding='utf-8')
    print(f'도감 {len(jobs)}편 · AI 사례 {len(examples)}건 · 독립 주소와 통계 키 {len(keys)}개 확인')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path)
    parser.add_argument('--manifest', type=Path, help='공유 이미지별 RGB 픽셀과 PNG 파일의 SHA-256 목록')
    args = parser.parse_args()
    check(args.out, args.manifest)
