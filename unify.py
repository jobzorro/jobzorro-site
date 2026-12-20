"""조로의 JOB연구소 통합 (2026-12-20 대표 "지금 시안대로 홈페이지 전부 바꿔줘").

시안(twojob-lab-draft/live-a/serve.py)이 보내기 직전에 HTML 을 바꾸던 일을, 빌드 마지막(finish_pages 뒤)에 한 번 한다.
  · 위 메뉴 6개(연봉 연구소 · 회사 판단 연구소 · 투잡 연구소 · 직무 사전 · 커뮤니티 · 취업조로는?) + 폰 아래 탭 5개 + ☰ 전체 메뉴 + ⚙ 설정
  · 모든 화면 위에 고정되는 하위 탭 줄, 로고 '조로의 JOB연구소', 꼬리말(사업자 정보 접기 · 개인정보처리방침 · 상담신청 · 질문&제보)
  · 첫 화면: 문 4칸 중 취업뉴스 → 투잡 연구소, 검색은 회사 → 회사 판단 / 직무 → 직무 사전 / 투잡 → 투잡 연구소
  · 새 화면 /twojob/ · /community/ : 1월 27일 오픈 전까지 '곧 만나요'(COMING SOON, D-day, 오픈 알림은 이메일만)
시안에만 있던 것(운영 API 막기 · 분석 스크립트 빼기 · 서비스워커 지우기 · 가짜 로그인 · '(시안)' 안내)은 넣지 않는다.
화면 모양 파일은 unify/ 폴더(시안의 draft.css · app.css 등을 그대로 복사)에 있고, 빌드 때 site/assets/dz/ 로 간다.
이미 바꾼 쪽(<html data-dzp=…>)은 다시 바꾸지 않는다.
"""
import datetime
import hashlib
import re
import shutil
from pathlib import Path

BASE = Path(__file__).parent
SRC = BASE / "unify"
OPEN_DAY = datetime.date(2027, 1, 27)   # 투잡 연구소·커뮤니티 오픈 목표일 (12-20 대표)

I = lambda p: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'
ICON = {
    'home': '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    'salary': '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    'company': '<path d="M4 21V5l8-2v18M12 9l8 2v10M2 21h20M7.5 8h1M7.5 12h1M7.5 16h1M15.5 14h1M15.5 18h1"/>',
    'twojob': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l-2.5 2.5M9 2h6"/>',
    'jobs': '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
    'community': '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
}
MENU = [('salary', '/salary/', '연봉 연구소', '연봉'), ('company', '/company/', '회사 판단 연구소', '회사'), ('twojob', '/twojob/', '투잡 연구소', '투잡'),
        ('jobs', '/jobs/', '직무 사전', '직무'), ('community', '/community/', '커뮤니티', '커뮤니티'), ('zorro', '/zorro/', '취업조로는?', '조로')]
MENU_LAB = {k: lab for k, h, lab, sm in MENU}
# 12-20 대표님: 폰 아래 탭에서 홈을 빼고 연봉을 넣는다 (홈은 위 '조로의 JOB연구소' 로고를 누르면 간다)
BOTTOM = [('salary', '/salary/', '연봉'), ('company', '/company/', '회사'), ('twojob', '/twojob/', '투잡'), ('jobs', '/jobs/', '직무'), ('community', '/community/', '커뮤니티')]
ON = [('/salary', 'salary'), ('/play', 'salary'), ('/company', 'company'), ('/twojob', 'twojob'), ('/jobs', 'jobs'),
      ('/community', 'community'), ('/news', 'community'), ('/zorro', 'zorro'), ('/apply', 'zorro'),
      ('/interview', 'jobs'), ('/fit', 'jobs'), ('/compare', 'jobs'), ('/industry', 'jobs')]
SUB = {
    'salary': [('/salary/', '직급별 연봉추정기', ('/salary/',)), ('/play/', '연봉 놀이터', ('/play',)), ('/salary/?tab=net', '실수령액 계산기', ()), ('/salary/?tab=pos', '내 연봉 위치는?', ())],
    'company': [('/company/', '회사 판단 연구소', ('/company/',)), ('/company/list/', '회사 목록', ('/company/list',))],
    # 투잡 연구소 오픈(1월 27일) 전: 유형별 투잡·투잡기본기는 안내만 (#dz-soon · #dz-lecture)
    'twojob': [('/twojob/', '투잡 도감', ('/twojob/',)), ('#dz-soon', '유형별 투잡', ()), ('#dz-lecture', '투잡기본기', ()), ('#dz-a6', 'After6PM 게임하기', ())],   # After6PM 은 QA 중(12-20) → 안내만
    'jobs': [('/jobs/', '직무 사전', ('/jobs/',)), ('/interview/', '면접 질문', ('/interview',)), ('/fit/', '1분 직무 진단', ('/fit',)), ('/compare/', '직무 비교', ('/compare',)), ('/industry/', '산업별 직무 지도', ('/industry',))],
    'community': [('/community/', '커뮤니티', ('/community',)), ('/news/', '취업뉴스 <em>매일</em>', ('/news',))],
    'zorro': [('/zorro/', '취업조로는?', ('/zorro',)), ('/apply/', '무료 상담 신청', ('/apply',))],
}
HDR_SET = (
    '<div class="dz-hset"><span class="dz-who" id="dzWho"></span>'
    '<button type="button" class="dz-gear" id="dzGear" aria-expanded="false" aria-controls="dzSet" aria-label="설정">'
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
    '</button><div class="dz-set" id="dzSet" role="dialog" aria-label="설정" hidden></div></div>'
)
HOME_SWAP = [
    (re.compile(r'<a class="door" href="news/">.*?</a>', re.S),
     '<a class="door" href="twojob/"><span class="lab">투잡 연구소</span><b class="num">150<small>개</small></b><span class="sub">퇴근 후 두 번째 월급</span><i class="go" aria-hidden="true">→</i></a>'),
    (re.compile(r'<a href="news/">전체 보기 →</a>'), '<a href="community/">커뮤니티 › 뉴스 →</a>'),
    (re.compile(r'<a class="hb-card" href="play/"><span><b>연봉 놀이터</b><small>[^<]*</small>'),
     '<a class="hb-card dz-cm" href="community/"><span><b>커뮤니티</b><small>취업·이직·투잡 이야기와 매일 취업뉴스</small></span><i>→</i></a><a class="hb-card" href="play/"><span><b>연봉 놀이터</b><small>이제 연봉 연구소 안에 있어요 · 게임 6개</small>'),
    (re.compile(r'<span>취업뉴스 · 매일 아침 커리어브리핑</span>'), '<span>투잡 연구소 · 투잡 150개</span><span>커뮤니티 · 매일 아침 취업뉴스</span>'),
]
HOME_STR = [
    ("    J.filter(function (j) { return plain(j[1]).indexOf(k) >= 0; }).slice(0, 3).forEach(function (j) { out.push(['jobs/' + j[0] + '/', j[1], '직무 사전']); });",
     "    J.filter(function (j) { return plain(j[1]).indexOf(k) >= 0; }).slice(0, 3).forEach(function (j) { out.push(['jobs/' + j[0] + '/', j[1], '직무 사전']); });\n"
     "    ((window.REF_DATA && REF_DATA.jobs) || []).filter(function (t) { return plain(t.title + ' ' + (t.cat || '') + ' ' + (t.tags || []).join(' ')).indexOf(k) >= 0; }).slice(0, 3).forEach(function (t) { out.push(['twojob/', t.title, '투잡 연구소']); });"),
    ("    cs.slice(0, 3).forEach(function (c) { out.push(['company/#' + encodeURIComponent(c[0]), c[0], '회사 판단']); });",
     "    cs.slice(0, 3).forEach(function (c) { out.push(['company/#' + encodeURIComponent(c[0]), c[0], '회사 판단', 0, 'salary/#' + encodeURIComponent(c[0])]); });"),
    ("    out.push(['salary/#' + encodeURIComponent(v.trim()), '‘' + v.trim() + '’ 회사 찾기', '연봉 연구소', 1]);",
     "    out.push(['company/#' + encodeURIComponent(v.trim()), '‘' + v.trim() + '’ 회사 찾기', '회사 판단', 1, 'salary/#' + encodeURIComponent(v.trim())]);"),
    ("    box.innerHTML = r.map(function (x) { return '<a href=\"' + x[0] + '\"' + (x[3] ? ' class=\"more\"' : '') + '><span>' + esc(x[1]) + '</span><small>' + x[2] + ' →</small></a>'; }).join('');",
     "    box.innerHTML = r.map(function (x) { return x[4] ? '<div class=\"dz-pick' + (x[3] ? ' more' : '') + '\"><span>' + esc(x[1]) + '</span><a href=\"' + x[0] + '\">회사 판단 →</a><a href=\"' + x[4] + '\">연봉 →</a></div>' : '<a href=\"' + x[0] + '\"' + (x[3] ? ' class=\"more\"' : '') + '><span>' + esc(x[1]) + '</span><small>' + x[2] + ' →</small></a>'; }).join('');"),
    ("    out.push(['jobs/?q=' + encodeURIComponent(v.trim()), '‘' + v.trim() + '’ 직무 찾기', '직무 사전', 1]);",
     "    out.push(['jobs/?q=' + encodeURIComponent(v.trim()), '‘' + v.trim() + '’ 직무 찾기', '직무 사전', 1]);\n"
     "    out.push(['twojob/', '‘' + v.trim() + '’ 투잡 찾기', '투잡 연구소', 1]);"),
    ('placeholder="회사 이름이나 직무로 찾기"', 'placeholder="회사·직무·투잡 찾기"'),
    ('aria-label="회사 이름이나 직무로 찾기"', 'aria-label="회사·직무·투잡 이름으로 찾기"'),
]
# 제목 아래 회색 설명 (웹). 중요한 부분은 굵게 (12-20 대표)
LEADS = {
    '/salary/': ('<p class="lead">', '<p class="lead">국민연금과 공시로 <b>회사 평균연봉</b>을 잡고, 사원부터 부장까지 <b>직급별 연봉</b>을 추정합니다. <b>실제 연봉 제보</b>를 토대로 검증합니다.</p>'),
    '/play/': ('<p class="lead">', '<p class="lead">연봉 연구소 추정치로 만든 <b>게임 6가지</b>. <b>매일 0시에 새 문제</b>가 나오고, 주간 1위는 <b>명예의 전당</b>에 올라가요.</p>'),
    '/company/': ('<p class="lead">', '<p class="lead"><b>현직자 평점 세 곳, 직급별 연봉, DART 5개년 재무</b>를 한 화면에 모았어요. 판단은 <b>S부터 F까지 7단계</b>로 짧게, 마지막 정리는 <b>Zorro</b>가 해 드립니다.</p>'),
}

_V = {}   # 파일 이름 → 내용 해시 (캐시 깨기)


def asset(name):
    return '/assets/dz/%s?v=%s' % (name, _V.get(name, '1'))


def section_of(path):
    if path in ('/', '/index.html'):
        return 'home'
    for pre, k in ON:
        if path.startswith(pre):
            return k
    return ''


def tabs(on):
    out = ['<a href="%s"%s><span class="lg">%s</span><span class="sm">%s</span></a>' % (href, ' class="on" aria-current="page"' if k == on else '', lab.replace(' ', '&nbsp;'), sm)
           for k, href, lab, sm in MENU]
    dr = []
    for k, href, lab, sm in MENU:
        dr.append('<a href="%s"%s>%s</a>' % (href, ' aria-current="page"' if k == on else '', lab))
        if k == 'salary':
            dr.append('<a class="sub" href="/play/">└ 연봉 놀이터</a>')
        if k == 'jobs':
            dr.append('<a class="sub" href="/interview/">└ 면접 질문</a>')   # 12-20 대표님: 전체 메뉴에서 면접 질문 따로
        if k == 'community':
            dr.append('<a class="sub" href="/news/">└ 취업뉴스</a>')
    btn = ('<button type="button" class="dz-mb" aria-expanded="false" aria-controls="dzDr" aria-label="전체 메뉴">'
           '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'
           '<nav class="dz-dr" id="dzDr" aria-label="전체 메뉴" hidden><a href="/">홈</a>' + ''.join(dr) + '</nav>')
    return '<nav class="zn-tabs" aria-label="사이트 탭">' + ''.join(out) + '</nav>' + HDR_SET + btn


def bottom(on):
    return '<nav class="zb dz-zb5" aria-label="사이트 탭">' + ''.join(
        '<a href="%s"%s>%s<span>%s</span></a>' % (href, ' class="on" aria-current="page"' if k == on else '', I(ICON[k]), lab) for k, href, lab in BOTTOM) + '</nav>'


def subnav(path):
    k = section_of(path)
    if k not in SUB:
        return ''
    items = SUB[k]
    best, bl = None, -1
    for n, (h, t, pres) in enumerate(items):
        for pre in pres:
            if (path == pre if pre == '/' else path.startswith(pre)) and len(pre) > bl:
                best, bl = n, len(pre)
    lab = MENU_LAB.get(k, '홈') + ' 메뉴'
    return '<nav class="dz-sub" aria-label="%s"><div class="dz-sub-in">%s</div></nav>' % (
        lab, ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if n == best else '', t) for n, (h, t, pres) in enumerate(items)))


def footer_fix(html):
    html = re.sub(r'<a class="zf-logo[^"]*"[^>]*>.*?</a>', '', html, count=1, flags=re.S)
    html = re.sub(r'(<p class="zf-slogan">)(TEAM ZORRO는|투잡연구소는) ', r'\1<span class="dz-subj">\2 </span>', html, count=1)
    links = ('<div class="zf-links dz-flinks">'
             '<button type="button" class="dz-biz-btn" aria-expanded="false" aria-controls="dzBiz">사업자 정보</button>'
             '<a href="/privacy/">개인정보처리방침</a>'
             '<a href="/apply/">상담신청</a>'
             '<a href="#qna" class="dz-qna">질문&amp;제보</a></div>')
    html = re.sub(r'<div class="zf-links">.*?</div>', links, html, count=1, flags=re.S)
    html = html.replace('<div class="zf-box">', '<div class="zf-box" id="dzBiz" hidden>', 1)
    return html


def add_shell(html):
    """메뉴 없는 쪽(회사 목록)에 회사 상세와 같은 머리·아래 탭 틀을 붙인다. 안쪽은 transform 이 채움"""
    shell = ('<header class="zn"><div class="zn-in"><a class="zn-logo" href="/" aria-label="취업이직연구소 첫 화면">'
             '<img class="ll" src="assets/lab_logo.0.png" alt="취업이직연구소" width="502" height="96">'
             '<img class="ld" src="assets/lab_logo_white.0.png" alt="" aria-hidden="true" width="502" height="96"></a>'
             '<nav class="zn-tabs" aria-label="사이트 탭"></nav></div></header><nav class="zb" aria-label="사이트 탭"></nav>')
    html = html.replace('<body>', '<body>\n' + shell, 1)
    return re.sub(r'(<link rel="stylesheet" href="(?:\.\./)+c/static\.css[^"]*">)', r'\1\n<link rel="stylesheet" href="/company/c/site.css">', html, count=1)


def transform(html, path, warn=None):
    """시안 serve.py 의 transform 과 같은 순서 (운영용: 막기·빼기 없음)"""
    if re.search(r'<html[^>]*\sdata-dzp=', html[:3000]):
        return html
    on = section_of(path)
    html = re.sub(r'<nav class="zn-tabs".*?</nav>', lambda m: tabs(on), html, count=1, flags=re.S)
    html = re.sub(r'<nav class="zb".*?</nav>', lambda m: bottom(on), html, count=1, flags=re.S)
    html = re.sub(r'(?:\.\./)*assets/lab_logo\.[0-9a-f]+\.png', asset('brand/lab_logo.png'), html)
    html = re.sub(r'(?:\.\./)*assets/lab_logo_white\.[0-9a-f]+\.png', asset('brand/lab_logo_white.png'), html)
    html = re.sub(r'(<a class="zn-logo"[^>]*aria-label=")취업이직연구소', r'\1조로의 JOB연구소', html)
    html = re.sub(r'alt="(?:취업이직연구소|조로의 JOB연구소)" width="\d+"', 'alt="조로의 JOB연구소" width="599"', html)   # 빌드가 붙인 로고 이름·폭이 무엇이든 새 로고 폭으로
    html = re.sub(r'(<img class="ld"[^>]*aria-hidden="true") width="\d+"', r'\1 width="599"', html)
    html = html.replace('취업조로와&nbsp;함께하기', '취업조로는?').replace('>취업조로와 함께하기<', '>취업조로는?<')
    if path == '/salary/':   # 12-20 대표님: 회사 목록은 회사 판단+연봉을 합친 한 목록으로
        html = html.replace('<a class="lstlk" href="list/">', '<a class="lstlk" href="/company/list/">', 1)
    if on == 'home':
        for pat, rep in HOME_SWAP:
            html, n = pat.subn(rep, html, count=1)
            if not n and warn is not None:
                warn.append('첫 화면 바꾸기 못 찾음: ' + pat.pattern[:50])
        for old, new in HOME_STR:
            if old not in html and warn is not None:
                warn.append('첫 화면 검색 줄 못 찾음: ' + old.strip()[:50])
            html = html.replace(old, new, 1)
        html = html.replace('</head>', '<script src="%s"></script>\n</head>' % asset('tj.search.js'), 1)
    p0 = path if path.endswith('/') else path.rsplit('/', 1)[0] + '/'
    if path in LEADS:
        html, n = re.subn(r'<p class="lead">.*?</p>', LEADS[path][1], html, count=1, flags=re.S)
        if not n and warn is not None:
            warn.append('설명 못 찾음: ' + path)
    if path == '/jobs/':
        html = html.replace('을 바탕으로, 상담실에서 설명하는 말투 그대로 정리했습니다. 하는 일, 하루 일과, 들어가는 길, 연봉대, 옮겨갈 수 있는 직무, 현직자가 말하는 현실까지 한 장에서 봅니다.',
                            '을 바탕으로, 컨설팅에서 설명하는 수준 그대로 정리했습니다. <b>직무의 현실</b>을 한 장에서 봅니다.', 1)
    if path == '/play/':
        html = html.replace('<span class="thin">오늘 문제는 모두에게 똑같이,</span>', '<span class="thin">가슴이 답답할 땐 게임으로 기분풀자,</span>', 1)
    if path == '/news/' or (p0.startswith('/news/') and '<p class="hero-sub">' in html):
        html = re.sub(r'(<p class="hero-sub">)(.*?)(</p>)', lambda m: m.group(1) + re.sub(r'(\d[\d,]*(?:개|건))|(다섯 갈래)', lambda x: '<b>' + x.group(0) + '</b>', m.group(2)) + m.group(3),
                      html, count=1, flags=re.S)
    sub = subnav(path)
    if sub:
        m = re.search(r'<nav class="zb dz-zb5".*?</nav>(\s*<script>.*?</script>)?', html, re.S)
        if m:
            html = html[:m.end()] + sub + html[m.end():]
    html = html.replace('</head>', '<link rel="stylesheet" href="%s">\n<link rel="stylesheet" href="%s">\n<link rel="stylesheet" href="%s">\n</head>'
                        % (asset('draft.css'), asset('app.css'), asset('dz-prod.css')), 1)
    ps = [x for x in path.strip('/').split('/') if x]
    pk = (ps or [''])[0] or 'home'
    if pk.endswith('.html'):
        pk = pk[:-5] if pk != 'index.html' else 'home'
    html = re.sub(r'<html\b', '<html data-dzp="%s"' % re.sub(r'[^a-z0-9-]', '', pk.lower()), html, count=1)
    html = html.replace('</body>', '<script src="%s"></script>\n</body>' % asset('dz.js'), 1)
    html = footer_fix(html)
    html = html.replace('<h2>취업조로는<br><b>누구인가요?</b></h2>', '<h2>취업조로는 <b>누구인가요?</b></h2>')
    return html


SOON = {
    'twojob': ('투잡 연구소', '투잡 150개를 수익·시간·난이도로 비교하고, 유형별로 골라 보고, 기본기를 익히고 게임으로 감을 잡는 곳을 짓고 있어요.',
               [('투잡 도감', '150개 투잡을 수익·시간·난이도로 비교'), ('유형별 투잡', '7가지 유형에서 내게 맞는 투잡 고르기'), ('투잡기본기 · After6PM', '기본기 익히고, 게임하면서 감 잡기')],
               ('/salary/', '그동안 연봉 연구소 둘러보기 →')),
    'community': ('커뮤니티', '취업·이직·투잡 고민을 편하게 묻고 답하는 직장인들의 고민 상담소를 짓고 있어요.',
                  [('고민 상담소', '취업·이직·투잡 고민을 묻고 답하기'), ('인기글 · 인기 검색어', '요즘 직장인 관심사를 한눈에'), ('마이페이지', '내 글·저장한 글·관심 분야 모아 보기')],
                  ('/news/', '취업뉴스는 지금 볼 수 있어요 →')),
}


def dday_text(today=None):
    today = today or (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).date()
    d = (OPEN_DAY - today).days
    return 'D-%d' % d if d > 0 else ('D-DAY' if d == 0 else 'OPEN')


def soon_block(kind):
    lab, desc, items, (href, ln) = SOON[kind]
    li = ''.join('<li><b>0%d</b><span><strong>%s</strong><small>%s</small></span></li>' % (i + 1, a, b) for i, (a, b) in enumerate(items))
    return ('<section class="dz-soon" id="dz-soon" aria-labelledby="dzSoonH"><div class="dz-soon-card">'
            '<p class="dz-soon-eb"><i aria-hidden="true"></i>' + lab + ' · 오픈 준비 중</p>'
            '<h2 class="dz-soon-big" id="dzSoonH"><span class="o">COMING</span> <span class="s">SOON</span></h2>'
            '<p class="dz-soon-k">곧 만나요! <span class="mk">2027년 1월 오픈 예정</span></p>'
            '<p class="dz-soon-d">' + desc + '</p>'
            '<div class="dz-soon-row"><div class="dz-soon-dday"><b id="dzDday">' + dday_text() + '</b><span>1월 27일 오픈까지</span></div>'
            '<ul class="dz-soon-list">' + li + '</ul></div>'
            '<div class="dz-soon-cta"><form class="dz-nf" id="dzNotify" data-k="' + kind + '" novalidate>'
            '<div class="dz-nf-row"><input type="email" maxlength="100" placeholder="알림 받을 이메일" aria-label="알림 받을 이메일" autocomplete="email" enterkeyhint="send">'
            '<button type="submit" class="dz-soon-btn">오픈 알림 받기</button></div>'
            '<label class="dz-nf-agree"><input type="checkbox"> <span>오픈 알림을 보내기 위해 <b>이메일만</b> 받아요. 알림을 보낸 뒤 지우고, 늦어도 1년 뒤 자동으로 지워요. <a href="/privacy/">개인정보처리방침</a></span></label>'
            '<p class="dz-nf-e" role="alert" hidden></p></form>'
            '<a class="dz-soon-ln" href="' + href + '">' + ln + '</a></div>'
            '</div></section>')


COMMUNITY_TOP = (
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">\n'
    '<main class="dz-tb" id="dzCm" data-tb="light"><div class="sb-cm"><section class="sb-cm-c"><div class="dz-hero"><h1 class="sb-cm-h">'
    '<span class="thin">퇴근 후가 달라지는</span><span class="l">직장인들의 <span class="mk">고민 상담소.</span></span></h1></div></section></div></main>\n'
    '<script>(function(){var r=document.getElementById("dzCm"),mq=matchMedia("(prefers-color-scheme: dark)");function t(){var a=document.documentElement.getAttribute("data-theme");'
    'r.setAttribute("data-tb",a==="dark"||(a!=="light"&&mq.matches)?"dark":"light");}t();if(mq.addEventListener)mq.addEventListener("change",t);'
    'new MutationObserver(t).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});})();</script>\n'
)
META = {
    'twojob': ('투잡 연구소 — 퇴근 후 두 번째 월급 (2027년 1월 오픈) | 조로의 JOB연구소',
               '투잡 150개를 수익·시간·난이도로 비교하는 투잡 연구소가 2027년 1월 27일 문을 엽니다. 오픈 알림을 이메일로 받아 보세요.'),
    'community': ('커뮤니티 — 직장인들의 고민 상담소 (2027년 1월 오픈) | 조로의 JOB연구소',
                  '취업·이직·투잡 고민을 묻고 답하는 커뮤니티가 2027년 1월 27일 문을 엽니다. 그동안 매일 아침 취업뉴스를 볼 수 있어요.'),
}


def new_page(out_dir, kind, base_url):
    """직무 사전 페이지(빌드가 끝난 것)를 틀로: 머리·띠지·꼬리말은 그대로, 히어로~꼬리말 앞을 바꾼다"""
    s = (out_dir / 'jobs' / 'index.html').read_text(encoding='utf-8')
    if re.search(r'<html[^>]*\sdata-dzp=', s[:3000]):   # 이미 통합한 빌드(두 번째 실행): 새 화면도 이미 있다
        return
    a = s.find('<section class="v2-hero">'); b = s.find('<footer class="zf"'); e = s.find('</footer>', b) + len('</footer>')
    if min(a, b) < 0:
        raise RuntimeError('직무 사전 틀을 못 찾음 (v2-hero / footer.zf)')
    head = s[:a]
    head = re.sub(r'<script src="\.\./assets/home\.[^"]*"[^>]*></script>', '', head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', '', head, flags=re.S)
    title, desc = META[kind]
    url = base_url.rstrip('/') + '/' + kind + '/'
    head = re.sub(r'<title>.*?</title>', '<title>' + title + '</title>', head, count=1, flags=re.S)
    head = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + desc, head, count=1)
    head = re.sub(r'(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*', lambda m: m.group(1) + title, head)
    head = re.sub(r'(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*', lambda m: m.group(1) + desc, head)
    head = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url, head, count=1)
    head = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url, head, count=1)
    og = Path(__file__).parent / 'assets' / 'share' / ('og-%s.png' % kind)   # 12-20 대표님: 카톡 공유 사진도 투잡·커뮤니티 전용
    if og.exists():
        og_rel = 'assets/og-%s.%s.png' % (kind, hashlib.md5(og.read_bytes()).hexdigest()[:8])
        (out_dir / 'assets').mkdir(exist_ok=True); shutil.copy(og, out_dir / og_rel)
        head = re.sub(r'(<meta (?:property|name)="(?:og|twitter):image" content=")[^"]*', lambda m: m.group(1) + base_url.rstrip('/') + '/' + og_rel, head)
    head = re.sub(r'<meta name="robots"[^>]*>', '', head)
    head = head.replace('</head>', '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="%s">\n<link rel="stylesheet" href="%s">\n</head>' % (asset(kind + '.css'), asset('soon.css')), 1)
    head = re.sub(r'<html\b', '<html data-soon="1"', head, count=1)
    frag = (SRC / 'twojob_top.html').read_text(encoding='utf-8') if kind == 'twojob' else COMMUNITY_TOP
    foot = s[b:e]
    foot = foot.replace('<tspan class="o">TEAM</tspan><tspan class="s">ZORRO</tspan>', '<tspan class="o">TWOJOB</tspan><tspan class="s">.LAB</tspan>')
    foot = re.sub(r'<p class="zf-slogan">.*?</p>', '<p class="zf-slogan">투잡연구소는 여러분이 제 2의 인생을 설계할 수 있도록 인도합니다.</p>', foot, count=1, flags=re.S)
    # 직무 사전 꼬리말 뒤의 화면 스크립트(직무 목록용)는 빼고, 폰 아래 탭 스크립트처럼 공통인 것만 남긴다
    tail = s[e:]
    keep = ''.join(m.group(0) for m in re.finditer(r'<script(?![^>]*src=)[^>]*>.*?</script>', tail, re.S)
                   if 'data-pwa' in m.group(0) or 'serviceWorker' in m.group(0))
    page = head + frag + soon_block(kind) + foot + keep + '\n</body></html>\n'
    d = out_dir / kind
    d.mkdir(exist_ok=True)
    (d / 'index.html').write_text(page, encoding='utf-8')


# ── 12-20 대표님: 회사 목록 = 회사 판단 연구소 + 연봉 연구소 회사를 합쳐서, 이름마다 어느 연구소에 있는지 표시 ─────────
#   짝: 회사 판단 회사 쪽(company/c/<주소>/)의 '직급별 연봉' 링크 = company-check 가 맞춘 연봉 연구소 짝 (이름이 비슷하다고 새로 붙이지 않는다)
#   연봉에만 있는 회사: 연봉 회사 목록(salary/list/abc-*/)에 있고 짝이 없는 곳 → 가나다별 쪽에 넣는다 (업종별은 회사 판단 업종 기준)
_CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
_CHO_FOLD = {'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ'}
ABC_KEYS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'A-Z', '0-9']
_CORP = re.compile(r'[（(]\s*[주유]\s*[）)]|㈜|주식회사|유한책임회사|유한회사|[（(]\s*유한\s*[）)]')


def _plain(n):
    return re.sub(r'\s+', ' ', _CORP.sub(' ', n)).strip() or n


def _abc(n):
    ch = n.strip()[:1]
    k = ord(ch) - 0xAC00 if ch else -1
    if 0 <= k < 11172:
        c = _CHO[k // 588]
        return _CHO_FOLD.get(c, c)
    return 'A-Z' if ch.isascii() and ch.isalpha() else '0-9'


def merge_colist(out_dir):
    import html as H, urllib.parse
    L, SL, C = out_dir / 'company' / 'list', out_dir / 'salary' / 'list', out_dir / 'company' / 'c'
    if not ((L / 'index.html').exists() and SL.exists() and C.exists()):
        return {}
    if 'dz-cmsum' in (L / 'index.html').read_text(encoding='utf-8'):
        return {}
    q, uq, e = urllib.parse.quote, urllib.parse.unquote, (lambda x: H.escape(x, quote=True))
    pair = {}
    for d in C.iterdir():
        try:
            m = re.search(r'salary/co/([^/"]+)/">직급별 연봉', (d / 'index.html').read_text(encoding='utf-8'))
        except OSError:
            continue
        if m:
            pair[d.name] = uq(m.group(1))
    sal = {}
    for f in SL.glob('abc-*/index.html'):
        for m in re.finditer(r'<li><a href="\.\./\.\./co/([^/"]+)/"><i></i><span>([^<]+)<small>[^<]*</small></span><em>([^<]*)</em>', f.read_text(encoding='utf-8')):
            sal[uq(m.group(1))] = (H.unescape(m.group(2)).strip(), m.group(3))
    paired = set(pair.values())
    ROW = re.compile(r'<li><a href="\.\./\.\./c/([^/"]+)/"><span>([^<]+)</span>(?:<b[^>]*>[^<]*</b>)?</a></li>')

    def row(cs, name, ss):
        """cs = 회사 판단 주소 꼬리 · ss = 연봉 주소 꼬리 (없으면 None)"""
        k = 'b' if cs and ss else ('j' if cs else 's')
        first = '../../c/%s/' % q(cs) if cs else '../../../salary/co/%s/' % q(ss)
        bj = '<a class="j" href="../../c/%s/">회사 판단</a>' % q(cs) if cs else ''
        avg = (sal.get(ss) or ('', ''))[1] if ss else ''
        bs = ('<a class="s" href="../../../salary/co/%s/">연봉%s</a>' % (q(ss), ' <b>' + e(avg) + '</b>' if avg else '')) if ss else ''
        return '<li class="dz-co" data-k="%s"><a class="dz-cn" href="%s"><span>%s</span></a><span class="dz-cb">%s%s</span></li>' % (k, first, name, bj, bs)

    def conv(m):
        return row(uq(m.group(1)), m.group(2), pair.get(uq(m.group(1))))

    so = {}
    for s_, (nm, avg) in sal.items():
        if s_ not in paired:
            so.setdefault(_abc(_plain(nm)), []).append((_plain(nm), s_))
    cnt = {}
    nj = ns_ = nb = 0
    for d in L.iterdir():
        f = d / 'index.html'
        if not d.is_dir() or not f.exists():
            continue
        h = f.read_text(encoding='utf-8')
        if d.name in ABC_KEYS:
            js = [(H.unescape(n), uq(c)) for c, n in re.findall(r'<li><a href="\.\./\.\./c/([^/"]+)/"><span>([^<]+)</span>', h)]
            items = [(n, row(c, e(n), pair.get(c))) for n, c in js] + [(n, row(None, e(n), s_)) for n, s_ in so.get(d.name, [])]
            items.sort(key=lambda x: x[0].upper())
            ul = '<ul class="colist dz-cm" id="dzCm">' + ''.join(r for _, r in items) + '</ul>'
            nB = sum(1 for _, c in js if c in pair); nJ = len(js); nS = len(so.get(d.name, [])) + nB
            cnt[d.name] = len(items)
            nj += nJ; ns_ += nS; nb += nB
            filt = ('<div class="dz-cf" role="group" aria-label="목록 거르기"><button type="button" data-f="all" aria-pressed="true">전체 <small>%s</small></button>'
                    '<button type="button" data-f="j" aria-pressed="false">회사 판단 <small>%s</small></button>'
                    '<button type="button" data-f="s" aria-pressed="false">연봉 <small>%s</small></button>'
                    '<button type="button" data-f="b" aria-pressed="false">둘 다 <small>%s</small></button></div>') % (format(len(items), ','), format(nJ, ','), format(nS, ','), format(nB, ','))
            h = re.sub(r'<ul class="colist">.*?</ul>', lambda m: filt + ul, h, count=1, flags=re.S)
            h = re.sub(r'(<h1 class="lh">[^<]*?)[0-9,]+곳', lambda m: m.group(1) + format(len(items), ',') + '곳', h, count=1)
            h = re.sub(r'(<title>[^<]*?)[0-9,]+곳 · Zorro 판정', lambda m: m.group(1) + format(len(items), ',') + '곳 · 회사 판단·연봉', h, count=1)
        else:
            h = ROW.sub(conv, h).replace('<ul class="colist">', '<ul class="colist dz-cm">')
        f.write_text(h, encoding='utf-8')
    # 가나다 알약 숫자를 합친 수로 (모음 쪽·각 쪽 모두)
    def fix_pills(h, up):
        for k, n in cnt.items():
            h = re.sub(r'(<a href="%s%s/"[^>]*>%s <small>)[0-9,]+' % (re.escape(up), re.escape(q(k)), re.escape(k)), lambda m: m.group(1) + format(n, ','), h)
        return h
    for k in cnt:
        f = L / k / 'index.html'
        f.write_text(fix_pills(f.read_text(encoding='utf-8'), '../'), encoding='utf-8')
    f = L / 'index.html'
    h = fix_pills(f.read_text(encoding='utf-8'), '')
    h = re.sub(r'(<title>회사 목록 — 업종별·가나다별 )[0-9,]+곳', lambda m: m.group(1) + format(sum(cnt.values()), ',') + '곳', h, count=1)
    tot = sum(cnt.values())
    summ = ('<p class="dz-cmsum">회사 판단 연구소와 연봉 연구소 회사를 <b>한 목록</b>에 모았어요. 이름 옆 표시로 <b>어느 연구소에 있는지</b> 보세요.</p>'
            '<div class="dz-cmleg"><span><i class="j">회사 판단</i> %s곳</span><span><i class="s">연봉</i> %s곳</span><span><i class="j">회사 판단</i><i class="s">연봉</i> 둘 다 %s곳</span><span>합쳐서 <b>%s곳</b></span></div>') % (
        format(nj, ','), format(ns_, ','), format(nb, ','), format(tot, ','))
    h = h.replace('<section class="lsec" id="ind">', summ + '<section class="lsec" id="ind">', 1)
    h = h.replace('<h2>업종별</h2>', '<h2>업종별 <small>회사 판단 연구소 업종 기준 · 연봉에만 있는 회사는 가나다별에서</small></h2>', 1)
    f.write_text(h, encoding='utf-8')
    return {'judge': nj, 'salary': ns_, 'both': nb, 'total': tot}

def apply(out_dir: Path, base_url: str) -> dict:
    out_dir = Path(out_dir)
    dst = out_dir / 'assets' / 'dz'
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(SRC, dst, ignore=shutil.ignore_patterns('*.html'))
    for f in dst.rglob('*'):
        if f.is_file():
            _V[f.relative_to(dst).as_posix()] = hashlib.md5(f.read_bytes()).hexdigest()[:8]
    for kind in ('twojob', 'community'):
        new_page(out_dir, kind, base_url)
    cm = merge_colist(out_dir)   # 12-20 대표님: 회사 목록 합치기
    warn, n = [], 0
    for f in out_dir.rglob('*.html'):
        rel = f.relative_to(out_dir)
        if rel.parts[0] in ('admin', 'after6pm') or rel.as_posix() in ('offline.html',):
            continue
        h = f.read_text(encoding='utf-8')
        if rel.parts[:2] == ('company', 'list') and '<nav class="zn-tabs"' not in h and '<body>' in h:
            h = add_shell(h)   # 12-20 대표님: 회사 목록도 위·아래 탭 (원래 메뉴 없는 쪽이라 틀부터 붙임)
        if '<nav class="zn-tabs"' not in h:
            continue
        r = rel.as_posix()
        path = '/' + (r[:-len('index.html')] if r.endswith('index.html') else r)
        h2 = transform(h, path, warn if r in ('index.html', 'salary/index.html', 'play/index.html', 'company/index.html') else None)
        if h2 != h:
            f.write_text(h2, encoding='utf-8'); n += 1
    return {'pages': n, 'warn': warn, 'colist': cm}
