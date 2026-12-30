"""정적 투잡 도감. 원고와 검색 목록·계산기·사이트맵은 한 자료를 공유한다."""
from datetime import date
from html import escape as esc, unescape
import json
from pathlib import Path
from shutil import copyfile
from urllib.parse import quote
import re

from . import features
from .posters import poster

ROOT = Path(__file__).parent
MARK = '<!--CALCULATOR-->'
SLUG = re.compile('[a-z][a-z0-9-]*')
HEADINGS = re.compile(r'<section id="([a-z0-9-]+)"[^>]*>(?:(?!</section>).)*?<h2>(.*?)</h2>|' + MARK, re.S)


def load_articles(posts=None):
    if posts is None:
        posts = features.read_cases()
    guides = {}
    for folder in sorted((ROOT / 'articles').iterdir()):
        if not folder.is_dir() or folder.name.startswith('.'):
            continue
        meta = json.loads((folder / 'meta.json').read_text(encoding='utf-8'))
        article = (folder / 'article.html').read_text(encoding='utf-8')
        slug = folder.name
        # /twojob/ai/와 통계 키 twojob-ai-*는 독립 AI 글의 주소다.
        if not SLUG.fullmatch(slug) or slug == 'ai' or slug.startswith('ai-') or meta['slug'] != slug:
            raise ValueError(f'{folder}: 주소와 폴더 이름을 확인하세요')
        date.fromisoformat(meta['checked'])
        for field in ('title', 'category', 'lead', 'question', 'summary', 'tags', 'calc'):
            if not meta[field]:
                raise ValueError(f'{slug}: {field} 누락')
        calc = meta['calc']
        if calc.get('kind') == 'clip-points':
            if (slug != 'clip' or set(calc) != {'kind', 'note'} or not calc['note']):
                raise ValueError(f'{slug}: 현금 수입과 별도로 활동 포인트를 계산하세요')
        else:
            keys = ['quantity','cost','fixed','minutes','base']
            keys += ['price','rate'] if slug == 'notion' else ['pay']
            if (not all(isinstance(calc[k], (float, int)) and calc[k] >= 0 for k in keys)
                    or not all(isinstance(calc[k], int) for k in keys if k not in ('price', 'rate', 'base'))
                    or not calc['unit'] or not calc['note']):
                raise ValueError(f'{slug}: 계산기의 단위와 예시값을 확인하세요')
            if slug == 'cafe' and (calc['unit'] != '원' or type(calc.get('materials')) is not int
                                   or not 0 <= calc['materials'] < 100):
                raise ValueError(f'{slug}: 매출 대비 재료비 비율은 0~99 사이 정수로 입력하세요')
            if calc['unit'] == '원':
                # The quantity is a monthly amount. No rate per view, post or image is assumed.
                if (calc['pay'] != 1 or calc['cost'] or calc['minutes'] or calc['quantity'] > 100000000
                        or (('threshold' in calc or slug == 'blog') and
                            (type(calc.get('threshold')) is not int or calc['threshold'] <= 0))):
                    raise ValueError(f'{slug}: 월 수입 합계와 지급 기준을 확인하세요')
            if slug == 'zepeto' and (calc['unit'] != '젬' or calc.get('threshold') != 5000
                                     or 'prior' not in calc or type(calc.get('rate')) not in (int, float)
                                     or not 1 <= calc['rate'] <= 100000 or round(calc['rate'], 2) != calc['rate']
                                     or calc['pay'] != 1 or calc['quantity'] > 1000000
                                     or calc['cost'] or calc['minutes']):
                raise ValueError('제페토 지급 기준과 원화 환율을 확인하세요')
            if 'prior' in calc and ((calc['unit'] != '원' and slug not in {'art', 'zepeto', 'bottle'})
                                    or type(calc.get('threshold')) is not int or calc['threshold'] <= 0
                                    or type(calc['prior']) is not int or not 0 <= calc['prior'] <= 100000000):
                raise ValueError(f'{slug}: 이전 잔액과 최소 지급액을 확인하세요')
            if 'exampleLimit' in calc or 'exampleNote' in calc:
                if (type(calc.get('exampleLimit')) is not int or calc['exampleLimit'] < calc['quantity']
                        or not isinstance(calc.get('exampleNote'), str) or not calc['exampleNote'].strip()):
                    raise ValueError(f'{slug}: 본문 예시의 최대 수량과 안내를 함께 확인하세요')
            # 고정 시간만 있는 예시는 수량을 넘겼을 때도 같은 시간을 쓸 수 있는지 구분한다.
            if calc.get('exampleLimit') and calc['base'] and not calc['minutes']:
                if calc.get('baseScope') not in ('batch', 'month'):
                    raise ValueError(f'{slug}: 고정 시간이 예시 수량까지만 유효한지(batch) 한 달 전체인지(month) 확인하세요')
            elif 'baseScope' in calc:
                raise ValueError(f'{slug}: 예시 수량과 고정 시간만 있는 경우에 baseScope를 지정하세요')
            if calc['minutes'] < calc.get('prep', 0) + calc.get('extra', 0):
                raise ValueError(f'{slug}: 총시간은 준비와 마무리 시간을 포함해야 합니다')
        article = features.INSERT.sub(lambda m: features.teaser(posts[m[1]], slug), article)
        sections = {i for i, _ in HEADINGS.findall(article)}
        if article.count(MARK) != 1 or not {'work','demand','pay','start','evidence'} <= sections:
            raise ValueError(f'{slug}: 필수 섹션과 계산기 위치를 확인하세요')
        if '<script' in article or 'href="https://' not in article:
            raise ValueError(f'{slug}: 원문 링크와 스크립트 위치를 확인하세요')
        guides[slug] = (meta, article)
    if not guides:
        raise ValueError('원고가 없습니다')
    return guides


def save_button(meta):
    return f'''<button type="button" data-save="{meta['slug']}" aria-pressed="false" aria-label="{esc(meta['title'])} 저장">
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z"/></svg><span>저장</span></button>'''


def calculator_title(meta):
    return '월 활동비 계산기' if meta['calc'].get('kind') == 'clip-points' else '월수입 계산기'


def card(meta):
    slug = meta['slug']
    tokens = esc(' '.join([meta['title'], meta['category'], *meta['tags']]))
    return f'''<li class="tj-card card" data-topic="{esc(meta['category'])}" data-tokens="{tokens}" data-id="{slug}">
      <a href="/twojob/{slug}/">{poster(meta)}
        <small>{esc(meta['category'])}</small><b>{esc(meta['title'])} <span>↗</span></b><p>{esc(meta['summary'])}</p></a>
      {save_button(meta)}
      <a class="tj-calc-link" href="/twojob/{slug}/#calculator">{calculator_title(meta).replace('계산기','계산하기')} →</a></li>'''


def catalog_header(all_meta, topics, case_count):
    # 직무 사전 및 투잡 예고 페이지와 같은 v2 상단. 통계는 이번 빌드에 들어간 내용만 센다.
    total = len(all_meta)
    month = max(m['checked'] for m in all_meta)[:7].replace('-', '.')
    items = (f'투잡 {total}개 · 유형 {topics}개', '재택·주말 투잡 찾기', '일감과 정산 조건 확인',
             '월수입 계산하기', f'AI 활용 사례 {case_count}건', 'TWOJOB.LAB')
    ticker = ''.join(f'<span>{item}</span>' for item in items)
    return f'''<section class="v2-hero">
      <div class="v2-in">
        <div class="v2-hero-grid">
          <div>
            <h1><span class="thin">퇴근 후 6시,</span><span class="line" data-fit>두 번째 <span class="mark">월급 찾기.</span></span></h1>
            <p class="lede">투잡 {total}개의 실제 일감과 수입 기록을 찾아보고 내 일정으로 한 달에 얼마가 남을지 계산해 보세요.</p>
            <form class="v2-search" action="/twojob/#catalog" role="search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input name="q" id="tj-query" type="search" placeholder="투잡 이름, 태그로 찾기" autocomplete="off" aria-label="투잡 검색" aria-controls="catalog">
            </form>
          </div>
          <dl class="v2-stats">
            <div><dt>투잡 유형</dt><dd>{topics}<small>개</small></dd></div>
            <div><dt>검색 가능 투잡</dt><dd>{total}<small>개</small></dd></div>
            <div><dt>AI 활용 사례</dt><dd>{case_count}<small>건</small></dd></div>
            <div><dt>최근 자료 확인</dt><dd>{month}</dd></div>
          </dl>
        </div>
      </div>
    </section>
    <div class="v2-ticker" aria-hidden="true"><div class="v2-ticker-track">{ticker * 2}</div></div>'''


def catalog(guides, all_meta, case_count):
    tags = dict.fromkeys(m['category'] for m in all_meta)
    filters = ''.join(f'<button data-filter="{esc(t)}" aria-pressed="false">{esc(t)}</button>' for t in tags)
    # 도감 첫 화면은 실제 원고의 작업 장면과 취재 기록을 편집해 보여 준다.
    scenes = re.findall(r'<svg .*?</svg>', guides['shorts'][1], re.S)[:4]
    stories = [
        ('cleaning', 'work', '토요일 오전 두 시간, 매주 같은 집에 갈까요?'),
        ('notion', 'experience', '처음으로 노션 템플릿을 산 사람은 어디서 보고 왔을까요?'),
        ('pet', 'experience', '밥과 물을 다 챙기면 다음 집으로 가도 될까요?'),
    ]
    links = ''.join(f'<a href="/twojob/{k}/#{part}"><small>{esc(guides[k][0]["title"])}</small><b>{text}</b><span>↗</span></a>'
                    for k, part, text in stories)
    return f'''{catalog_header(all_meta, len(tags), case_count)}
    <main class="tj tj-home">
      <div class="tj-discover">
        <nav class="tj-topics" aria-label="주제별 모음">
          <a href="#catalog">전체 {len(all_meta)}편</a>
          <a href="?q=재택#catalog">재택</a>
          <a href="?q=주말#catalog">주말</a>
          <a href="?q=판매#catalog">상품 판매</a>
          <a href="/twojob/ai/">AI 활용</a>
        </nav>
        <a class="tj-feature" href="/twojob/shorts/#demand">
          <div><small>쇼츠 편집 외주 <i>·</i> 국내 모집 공고</small>
            <h2>편당 5천 원 더 받으려고<br>영상까지 직접 찾을까?</h2>
            <span>한 달 40시간으로 비교하기</span></div>
          <div class="tj-reel" aria-hidden="true">{scenes[0]}<div>{''.join(scenes[1:])}</div>
            <div class="tj-timeline"><i></i><i></i><i></i></div>
            <div class="tj-stamp"><span>00:00</span><span>00:30</span></div></div>
        </a>
        <section class="tj-voices"><h2>해 본 사람들의 이야기</h2>{links}</section>
        <a class="tj-case-collection" href="/twojob/ai/">AI 활용 사례 모아 보기 <span aria-hidden="true">›</span></a>
      </div>
      <section id="catalog">
        <div class="tj-top"><h2 tabindex="-1" aria-live="polite"><span id="tj-caption">전체 도감</span> <span id="tj-count">{len(all_meta)}편</span></h2>
        <button type="button" id="tj-surprise">뜻밖의 투잡 보기 ↗</button></div>
        <button type="button" class="tj-edit-query" hidden></button>
        <div class="tj-filters"><button data-filter="" aria-pressed="true">전체</button>{filters}<button data-filter="saved" aria-pressed="false">저장한 글</button></div>
        <p role="status" class="tj-status"></p>
        <ul class="tj-grid">{''.join(map(card, all_meta))}</ul>
        <div id="tj-empty" hidden><p></p><a href="/twojob/#catalog">전체 목록 보기</a></div>
      </section></main>'''


def story(meta, article, all_meta):
    from .calculator import render
    slug = meta['slug']
    headings = [(i or 'calculator', esc(unescape(re.sub('<[^>]+>', '', t))) or calculator_title(meta))
                for i, t in HEADINGS.findall(article)]
    # 요약 탭도 실제 글 순서를 따른다. 전체 목차에는 모든 절의 원래 제목을 남긴다.
    labels = {'work': '하는 일', 'demand': '핵심 질문', 'pay': '수입·정산', 'calculator': '계산기',
              'ai-case': 'AI 활용', 'start': '시작하기', 'evidence': '출처'}
    options = ''.join(f'<option value="{i}">{t}</option>' for i, t in headings)
    tabs = ''.join(f'<a href="#{i}">{labels[i]}</a>' for i, _ in headings if i in labels)
    topic = f'/twojob/?topic={quote(meta["category"])}#catalog'
    related = [m for m in all_meta if m['category'] == meta['category'] and m != meta][:2]
    next_links = ''.join(f'''<a href="/twojob/{m['slug']}/"><b>{esc(m['title'])} ↗</b>
                            <span>{esc(m['question'])}</span></a>''' for m in related)
    more = '<h2>같은 방식으로 돈을 버는 다른 일</h2>' + next_links if related else ''
    return f'''<main class="tj tj-story tj-detail">
      <article id="read" data-slug="{slug}">
        <nav class="crumbs" aria-label="경로"><a href="/twojob/">투잡 도감</a> › <a href="{topic}">{esc(meta['category'])}</a> › <span aria-current="page">{esc(meta['title'])}</span></nav>
        <h1 class="name">{esc(meta['title'])}</h1>
        <div class="tj-byline"><time datetime="{meta['checked']}">{meta['checked'].replace('-', '. ')} 자료 확인</time>
          <a href="#evidence">출처 보기</a></div>
        <p class="tagline"><a href="#demand">{esc(meta['question'])}</a></p>
        <p class="summary">{esc(meta['lead'])}</p>
        <div class="tj-actions"><a href="#calculator">{calculator_title(meta).replace('계산기', '계산하기')} →</a>{save_button(meta)}</div>
        <p role="status" class="tj-status"></p>
        <nav class="jnav" aria-label="본문 바로가기">
          <select aria-label="이 글의 목차" id="tj-jump"><option value="">목차</option>{options}</select>{tabs}
        </nav>
        {article.replace(MARK, render(meta))}
        <div class="tj-more">{more}<a href="/twojob/#catalog">투잡 전체 보기 →</a></div>
      </article>
    </main>'''


def clean_generated(out):
    # 다시 빌드할 때 지난번에 생성한 파일만 지운다.
    root = out / 'twojob'
    marker = root / '.guides'
    if not marker.exists():
        return
    (root / 'index.html').unlink(missing_ok=True)
    for slug in marker.read_text().splitlines():
        if SLUG.fullmatch(slug) or re.fullmatch('ai/[a-z][a-z0-9-]*', slug):
            (root / slug / 'index.html').unlink(missing_ok=True)
            if slug == 'excel':
                (root / slug / 'orders.xlsx').unlink(missing_ok=True)
        elif features.MEDIA.fullmatch(slug):
            (root / slug).unlink(missing_ok=True)
    for f in (out / 'assets').glob('tjguide-*'):
        if re.fullmatch(r'tjguide-[a-z0-9-]+\.[0-9a-f]{8}\.(css|js|jpg)', f.name):
            f.unlink()
    marker.unlink()


def load_content():
    posts = features.read_cases()
    return load_articles(posts), posts


def generate(out, shell, hashed, entries, *, content=None):
    guides, posts = content if content is not None else load_content()
    standalone = [p for p in posts.values() if not p.get('inline')]
    for post in posts.values():
        marker = 'data-inline-case' if post.get('inline') else post['url']
        if post['guide'] and marker not in guides[post['guide']][1]:
            raise ValueError(f"{post['slug']}: 도감의 사례 링크가 없습니다")
    all_meta = sorted((m for m, _ in guides.values()), key=lambda m: m['checked'], reverse=True)
    root = out / 'twojob'
    root.mkdir(exist_ok=True)
    media = [item for post in posts.values() for item in post['media']]
    (root / '.guides').write_text('\n'.join([*guides, 'ai', *(f"ai/{p['slug']}" for p in standalone), *media]))
    for item in media:
        (root / item).parent.mkdir(parents=True, exist_ok=True)
        copyfile(features.SOURCE / item[3:], root / item)

    def asset(file, stem):
        name = hashed(out / 'assets', 'tjguide-' + stem, file.suffix, file.read_bytes())
        if file.suffix == '.css':
            return f'<link href="/assets/{name}" rel="stylesheet">\n'
        return f'<script src="/assets/{name}" defer></script>\n'

    def write(path, title, description, body, includes, updated, priority):
        page = shell(path, title, description, body, includes)
        (out / path).mkdir(exist_ok=True)
        (out / path / 'index.html').write_text(page, encoding='utf-8')
        entries.append((path, updated, 'weekly', priority))

    assets = ROOT / 'assets'
    base = asset(assets / 'guide.css', 'guide')
    shared = base + asset(assets / 'guide.js', 'guide')
    write('twojob/', '투잡 도감', '실제 일감과 판매 기록을 읽고 한 달에 남는 돈과 시간을 비교해 보세요.',
          catalog(guides, all_meta, len(posts)), shared, all_meta[0]['checked'], '0.8')
    includes = shared + asset(assets / 'story.css', 'story') + asset(assets / 'calc.css', 'calc') + asset(assets / 'calc.js', 'calc')
    # 비교에 필요한 항목만 전달한다. 다른 원고의 본문과 소개는 복제하지 않는다.
    terms = [dict(slug=m['slug'], title=m['title'], calc={k: v for k, v in m['calc'].items() if k != 'note'})
             for m in all_meta]
    data = json.dumps(terms, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    info = f'<script type="application/json" id="tj-data">{data}</script>'
    collection_assets = base + asset(assets / 'cases.css', 'cases')
    case_script = asset(assets / 'cases.js', 'cases')
    report_assets = collection_assets + case_script
    write('twojob/ai/', 'AI 활용 사례 — 투잡 도감', '상품 등록과 노션 템플릿 제작, 방문 일지 작성 등 투잡에서 AI에 맡긴 일과 직접 확인한 결과를 비교해 보세요.',
          features.collection(posts, guides), report_assets, max(p['date'] for p in posts.values()), '0.7')
    for post in standalone:
        write(post['url'].lstrip('/'), post['title'] + ' — AI 활용 사례', post['summary'],
              features.article(post, posts, guides), report_assets, post['date'], '0.7')
    scene_css = None
    for slug, (meta, article) in guides.items():
        folder = ROOT / 'articles' / slug
        tools = folder / 'tools.js'
        extras = asset(tools, slug + '-tools') if tools.exists() else ''
        if 'data-scene=' in article:
            if scene_css is None:
                scene_css = asset(assets / 'scene.css', 'scene')
            extras += scene_css
            styles = folder / 'scene.css'
            if styles.is_file():
                extras += asset(styles, slug + '-scene')
            if '__SCENE_PHOTO__' in article:
                photo = hashed(out / 'assets', f'tjguide-{slug}-scene', '.jpg', (folder / 'scene.jpg').read_bytes())
                article = article.replace('__SCENE_PHOTO__', '/assets/' + photo)
        if 'data-inline-case' in article:
            extras += case_script
        write(f'twojob/{slug}/', meta['title'] + ' — 투잡 도감', meta['summary'],
              story(meta, article, all_meta) + info, includes + extras, meta['checked'], '0.7')
        workbook = tools.with_name('orders.xlsx')
        if slug == 'excel' and workbook.is_file():
            copyfile(workbook, root / slug / 'orders.xlsx')
    # 첫 화면 검색도 도감 카드와 사례 모음이 쓰는 주소를 그대로 쓴다.
    return {
        'jobs': [dict(slug=m['slug'], title=m['title'], cat=m['category'], tags=m['tags'],
                      url=f"/twojob/{m['slug']}/") for m in all_meta],
        'cases': [dict(slug=p['slug'], title=p['title'], cat='AI 활용 사례', url=p['url'],
                       tags=[guides[p['guide']][0]['title']] if p['guide'] else [])
                  for p in posts.values()],
    }
