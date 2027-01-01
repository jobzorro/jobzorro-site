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
import zlib
import hashlib
import json
import re
import shutil
from pathlib import Path

import ui3_layer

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
MENU_NEW = {'company'}   # 위 메뉴·전체 메뉴에 NEW 표시를 달 곳 (비우면 표시 없음)
# 12-20 대표님: 폰 아래 탭에서 홈을 빼고 연봉을 넣는다 (홈은 위 '조로의 JOB연구소' 로고를 누르면 간다)
BOTTOM = [('salary', '/salary/', '연봉'), ('company', '/company/', '회사'), ('twojob', '/twojob/', '투잡'), ('jobs', '/jobs/', '직무'), ('community', '/community/', '커뮤니티')]
ON = [('/salary', 'salary'), ('/play', 'salary'), ('/company', 'company'), ('/twojob', 'twojob'), ('/jobs', 'jobs'),
      ('/community', 'community'), ('/news', 'community'), ('/zorro', 'zorro'), ('/apply', 'zorro'), ('/biz', 'zorro'),
      ('/interview', 'jobs'), ('/fit', 'jobs'), ('/compare', 'jobs'), ('/industry', 'jobs')]
SUB = {
    'salary': [('/salary/', '직급별 연봉추정기', ('/salary/',)), ('/play/', '연봉 놀이터', ('/play',)), ('/salary/?tab=net', '실수령액 계산기', ()), ('/salary/?tab=pos', '내 연봉 위치는?', ())],
    'company': [('/company/', '회사 판단 연구소', ('/company/',)), ('/company/list/', '회사 목록', ('/company/list',))],
    # 투잡 연구소 오픈(1월 27일) 전: 유형별 투잡·투잡기본기는 안내만 (#dz-soon · #dz-lecture)
    'twojob': [('/twojob/', '투잡 도감', ('/twojob/',)), ('#dz-soon', '유형별 투잡', ()), ('#dz-lecture', '투잡기본기', ()), ('#dz-a6', 'After6PM 게임하기', ())],   # After6PM 은 QA 중(12-20) → 안내만
    'jobs': [('/jobs/', '직무 사전', ('/jobs/',)), ('/interview/', '면접 질문', ('/interview',)), ('/fit/', '1분 직무 진단', ('/fit',)), ('/compare/', '직무 비교', ('/compare',)), ('/industry/', '산업별 직무 지도', ('/industry',))],
    'community': [('/community/', '커뮤니티', ('/community',)), ('/news/', '취업뉴스 <em>매일</em>', ('/news',))],
    # 2026-12-29 홈페이지(아임웹) 이전: 네 과정 화면을 하위 탭으로 (폰 아래 탭은 그대로)
    'zorro': [('/zorro/', '지금 취업조로는?', ('/zorro',)), ('/zorro/recruit-new/', '신입', ('/zorro/recruit-new',)), ('/zorro/recruit-old/', '중고신입', ('/zorro/recruit-old',)),
              ('/zorro/turnover-change/', '경력 이직', ('/zorro/turnover-change',)), ('/zorro/turnover-quit/', '선퇴사자', ('/zorro/turnover-quit',)), ('/apply/', '무료 상담 신청', ('/apply',))],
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
    new = lambda k: '<i class="dz-newi">NEW</i>' if k in MENU_NEW else ''   # 2026-12-21 대표님: 회사 판단에 NEW (핀보드 카드)
    out = ['<a href="%s"%s><span class="lg">%s%s</span><span class="sm">%s%s</span></a>' % (href, ' class="on" aria-current="page"' if k == on else '', lab.replace(' ', '&nbsp;'), new(k), sm, new(k))
           for k, href, lab, sm in MENU]
    dr = []
    for k, href, lab, sm in MENU:
        dr.append('<a href="%s"%s>%s%s</a>' % (href, ' aria-current="page"' if k == on else '', lab, new(k)))
        if k == 'salary':
            dr.append('<a class="sub" href="/play/">└ 연봉 놀이터</a>')
        if k == 'company':
            dr.append('<a class="sub" href="/company/list/">└ 회사 목록</a>')   # 12-26 대표님
        if k == 'jobs':
            dr += ['<a class="sub" href="%s">└ %s</a>' % x for x in (('/fit/', '1분 직무 진단'), ('/compare/', '직무 비교'))]   # 12-26 대표님
            dr.append('<a class="sub" href="/interview/">└ 면접 질문</a>')   # 12-20 대표님: 전체 메뉴에서 면접 질문 따로
        if k == 'community':
            dr.append('<a class="sub" href="/news/">└ 취업뉴스</a>')
    btn = ('<button type="button" class="dz-mb" aria-expanded="false" aria-controls="dzDr" aria-label="전체 메뉴">'
           '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'
           '<nav class="dz-dr" id="dzDr" aria-label="전체 메뉴" hidden><a href="/">홈</a>' + ''.join(dr) + '</nav>')
    return '<nav class="zn-tabs" aria-label="사이트 탭">' + ''.join(out) + '</nav>' + HDR_SET + btn


def bottom(on):
    return '<nav class="zb dz-zb5" aria-label="사이트 탭">' + ''.join(
        '<a href="%s"%s>%s<span>%s</span>%s</a>' % (href, ' class="on" aria-current="page"' if k == on else '', I(ICON[k]), lab, '<i class="dz-newb">N</i>' if k in MENU_NEW else '') for k, href, lab in BOTTOM) + '</nav>'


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
             '<a href="/biz/">기업 서비스</a>'   # 2026-12-29 아임웹 기업 서비스(오프보딩) → /biz/
             '<a href="#qna" class="dz-qna">질문&amp;제보</a></div>')
    html = re.sub(r'<div class="zf-links">.*?</div>', links, html, count=1, flags=re.S)
    html = html.replace('<div class="zf-box">', '<div class="zf-box" id="dzBiz" hidden>', 1)
    return html


FOOT = ['']   # 회사 목록 쪽에 넣을 꼬리 (apply 가 직무 사전 쪽에서 떼어 온다, 2027-01-01 목록 쪽만 꼬리가 없었다)


def add_shell(html):
    """메뉴 없는 쪽(회사 목록)에 회사 상세와 같은 머리·아래 탭 틀을 붙인다. 안쪽은 transform 이 채움"""
    shell = ('<header class="zn"><div class="zn-in"><a class="zn-logo" href="/" aria-label="취업이직연구소 첫 화면">'
             '<img class="ll" src="assets/lab_logo.0.png" alt="취업이직연구소" width="502" height="96">'
             '<img class="ld" src="assets/lab_logo_white.0.png" alt="" aria-hidden="true" width="502" height="96"></a>'
             '<nav class="zn-tabs" aria-label="사이트 탭"></nav></div></header><nav class="zb" aria-label="사이트 탭"></nav>')
    html = html.replace('<body>', '<body>\n' + shell, 1)
    if 'class="zf"' not in html:
        html = html.replace('</body>', FOOT[0] + '\n</body>', 1)
    return re.sub(r'(<link rel="stylesheet" href="(?:(?:\.\./)+|/company/)c/static\.css[^"]*">)', r'\1\n<link rel="stylesheet" href="/company/c/site.css">', html, count=1)


def transform(html, path, warn=None):
    """시안 serve.py 의 transform 과 같은 순서 (운영용: 막기·빼기 없음)"""
    if re.search(r'<html[^>]*\sdata-dzp=', html[:3000]):
        return html
    on = section_of(path)
    html = re.sub(r'<nav class="zn-tabs".*?</nav>', lambda m: tabs(on), html, count=1, flags=re.S)
    html = re.sub(r'<nav class="zb".*?</nav>', lambda m: bottom(on), html, count=1, flags=re.S)
    html = re.sub(r'(?:\.\./|/)*assets/lab_logo\.[0-9a-f]+\.png', asset('brand/lab_logo.png'), html)
    html = re.sub(r'(?:\.\./|/)*assets/lab_logo_white\.[0-9a-f]+\.png', asset('brand/lab_logo_white.png'), html)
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
    if TIDY_ON:
        html = tidy(html, path, warn)
    if on == 'home' and HZ_ON:
        html = home_scene(html, warn)
    if UI3_ON:
        html = ui3_layer.apply(html, path)
    return html


UI3_ON = True   # 3안(회사 한 화면, 2026-12-31). False 로 바꾸고 배포하면 탭·띠지 정리 전 화면으로 돌아간다


# 화면 정리 (2026-12-30 대표님 "세컨드로 붙는 글 다 없애고 간격 맞춰" · "나머진 그대로 고고고"). 모양은 unify/tidy/<이름>.css
TIDY_ON = True   # False 로 바꾸고 배포하면 정리 전 화면으로 돌아간다
TIDY = {'/interview/': 'interview', '/jobs/': 'jobs', '/compare/': 'compare', '/fit/': 'fit', '/twojob/': 'twojob',
        '/company/': 'company', '/salary/': 'salary', '/play/': 'play', '/company/list/': 'list'}
TIDY_P = {   # 제목 아래 설명 글. 안에 든 id(스크립트가 채우는 숫자)는 숨긴 채 남긴다
    'interview': r'(<(?:section|div|header)[^>]*class="iq-hero.*?</h1>\s*)<p[^>]*>.*?</p>', 'compare': r'(class="c-hero".*?</h1>\s*)<p[^>]*>.*?</p>', 'fit': r'(class="f-hero".*?</h1>\s*)<p[^>]*>.*?</p>',
    'jobs': r'()<p class="lede">.*?</p>', 'twojob': r'()<p class="lede">.*?</p>', 'salary': r'()<p class="lead">.*?</p>', 'play': r'()<p class="lead">.*?</p>', 'company': r'()<p class="lead">.*?</p>',
    'list': r'()<p class="dz-cmsum">.*?</p>', 'news': r'()<p class="hero-sub">.*?</p>'}


def tidy_key(path):
    return TIDY.get(path) or ('news' if path.startswith('/news/') else '')


def tidy(html, path, warn=None):
    k = tidy_key(path)
    if not k or 'data-tidy=' in html[:3000]:
        return html

    def cut(m):
        ids = re.findall(r'<span id="[^"]+"[^>]*>[^<]*</span>', m.group(0)[len(m.group(1)):])
        return m.group(1) + ('<p class="dz-here" hidden>%s</p>' % ''.join(ids) if k in ('jobs', 'twojob', 'salary', 'play', 'company') else '')
    html, n = re.subn(TIDY_P[k], cut, html, count=1, flags=re.S)
    if not n and warn is not None and path in list(TIDY) + ['/news/']:
        warn.append('화면 정리: 설명 글 못 찾음 ' + path)
    if path == '/news/':   # 오른쪽 숫자 칸: 아카이빙 · 기사수집 · 지면게재
        m = re.search(r'<div class="stamp">.*?아카이브 ([\d,]+)일치</div>', html, re.S)
        n2 = 0
        if m:
            html, n2 = re.subn(r'<div class="funnel-step"><div class="funnel-num">([\d,]+)</div><div class="funnel-label">수집</div></div>'
                               r'<div class="funnel-step"><div class="funnel-num">[\d,]+</div><div class="funnel-label">커리어 관련</div></div>'
                               r'<div class="funnel-step"><div class="funnel-num">([\d,]+)</div><div class="funnel-label">지면 게재</div></div>',
                               lambda x: ''.join('<div class="funnel-step"><div class="funnel-num">%s</div><div class="funnel-label">%s</div></div>' % (a, b)
                                                 for a, b in ((m.group(1) + '<small>일</small>', '아카이빙'), (x.group(1), '기사수집'), (x.group(2), '지면게재'))), html, count=1)
            if n2:
                html = html.replace(m.group(0), '', 1)
        if not n2 and warn is not None:
            warn.append('화면 정리: 뉴스 숫자 칸 못 찾음')
    html = html.replace('</head>', '<link rel="stylesheet" href="%s">\n</head>' % asset('tidy/%s.css' % k), 1)
    if k == 'interview':
        html = html.replace('</body>', '<script src="%s"></script>\n</body>' % asset('tidy/interview.js'), 1)
    return re.sub(r'<html\b', '<html data-tidy="%s"' % k, html, count=1)


# 홈 스크롤 장면 (2026-12-27 대표님 "그거 하고나서 바로 배포해"). 장면은 unify/hz/, 모양은 unify/hz.css.
# 움직임 줄이기를 켠 기기와 3D 가 안 되는 기기는 hz-on 이 안 붙어 원래 홈 그대로 보인다.
HZ_ON = True   # False 로 바꾸고 배포하면 원래 홈으로 돌아간다
HZ_TWO = ['AI 영상', '웹소설', '파티룸', '타로 상담', '굿즈 제작', '무인카페', '화상과외', '취업컨설팅', '팝업스토어', '바이브코딩', '에어비앤비', '사주 상담', '인스타', '커피 창업', '논문교정', '웨딩부케', '블로그', '공간임대', '치킨집', '보도자료', '주거 컨설팅']


def home_scene(html, warn=None):
    def num(key):
        m = re.search(r'<a class="door[^"]*" href="%s/">.*?<b class="num">([\d,]+)' % key, html, re.S)
        return m.group(1) if m else ''
    co, jobs, two = num('company'), num('jobs'), num('twojob')
    hero = re.search(r'<section class="hb hb-hero">.*?</section>', html, re.S)
    if not (hero and co and jobs and two and html.count('<main>') == 1):
        if warn is not None:
            warn.append('홈 스크롤 장면을 못 넣음 (제목 칸이나 숫자를 못 찾음)')
        return html
    today = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).date()
    twop = '투잡 %s개, 2027년 1월에 문 열어요' % two if today < OPEN_DAY else '투잡 %s개를 비교해 보세요' % two
    t = lambda n, h, p='': '<div class="hz-x hz-t" id="hzT%d" aria-hidden="true"><h2>%s</h2>%s</div>' % (n, h, '<p>%s</p>' % p if p else '')
    chip = lambda a, b, c='': '<div class="hz-x hz-chip%s" aria-hidden="true"><span>%s</span><b>%s</b></div>' % (c, a, b)
    box = ('<div class="hz" id="hz"><div class="hz-stage" id="hzStage"><canvas class="hz-x hz-c" id="hzC" aria-hidden="true"></canvas><div class="hz-x hz-shade" id="hzShade"></div>'
           + hero.group(0).replace('class="hb hb-hero"', 'class="hb hb-hero hz-t0" id="hzT0"', 1)
           + '<div class="hz-x hz-cue" id="hzCue"><i></i><span>스크롤해서 들어가기</span><a href="#hzGo">바로 메뉴 보기</a></div>'
           + t(1, '회사도, 직무도, 투잡도', '간판만 보고 고르기엔 너무 많죠') + t(2, '겉은 다 번듯해요', '채용 공고만 봐서는 알 수 없어요') + t(3, '조로는 속을 봅니다')
           + t(4, '그 직무, 진짜 무슨 일 할까요?', '직무 %s개, 하는 일부터 면접 질문까지' % jobs)
           + '<div class="hz-x hz-t" id="hzT5" aria-hidden="true"><b id="hzClock">17:52</b></div>' + t(6, '퇴근하면, 두 번째 직업', twop)
           + chip('과장 평균 연봉', '6,120만원') + chip('직원 평점', '2.4점') + chip('1년 퇴사율', '31%') + chip('조로의 판정', '다시 생각해요', ' v')
           + '<div class="hz-x hz-note" id="hzNote" aria-hidden="true">숫자는 보여 주기 위한 예시예요</div>'
           + '<div class="hz-x hz-under" id="hzUnder"><h2>회사도 일도,<br>속 보고 고르세요</h2><p>회사 %s곳의 판정부터 볼까요?</p>' % co
           + '<form id="hzForm" role="search" action="company/"><input aria-label="회사 이름" placeholder="가려는 회사 이름" autocomplete="off" enterkeyhint="search"><button type="submit">판정 보기</button></form></div>'
           + '<a class="hz-x hz-skip" id="hzSkip" href="#hzGo">건너뛰기</a></div></div><div class="hz-go" id="hzGo"></div>')
    html = html.replace(hero.group(0), box, 1)
    on = ("<script>(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var c=document.createElement('canvas').getContext('webgl2');if(!c)return;"
          "var x=c.getExtension('WEBGL_lose_context');if(x)x.loseContext();document.documentElement.classList.add('hz-on','hz-in')}catch(e){}})()</script>")
    html = html.replace('</head>', '<link rel="stylesheet" href="%s">\n%s\n</head>' % (asset('hz.css'), on), 1)
    js = json.dumps([asset('hz/' + n) for n in ('three.min.js', 'people.js', 'cars.js', 'scene.js')])
    run = ("<script>(function(){var R=document.documentElement,off=function(){R.classList.remove('hz-on','hz-in','hz-hide')};if(!R.classList.contains('hz-on'))return;"
           "var h=document.querySelector('header.zn');if(h)R.style.setProperty('--hz-h',h.offsetHeight+'px');window.ZORRO_TWO=" + json.dumps(HZ_TWO, ensure_ascii=False) + ";"
           "document.querySelectorAll('#hzCue a,#hzSkip').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();if(!window.hzSkipped){window.hzSkipped=1;window.dzPage&&dzPage('home-skip')}var g=document.getElementById('hzGo');scrollTo({top:g.getBoundingClientRect().top+scrollY-(h?h.offsetHeight:0),behavior:'instant'})})});"
           "document.getElementById('hzForm').addEventListener('submit',function(e){e.preventDefault();var v=this.querySelector('input').value.trim();location.href='company/'+(v?'#'+encodeURIComponent(v):'')});"
           + js + ".forEach(function(u){var s=document.createElement('script');s.src=u;s.async=false;s.onerror=off;document.body.appendChild(s)})})()</script>")
    return html.replace('</body>', run + '\n</body>', 1)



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
    if kind == 'twojob':   # 커뮤니티 꼬리는 다른 화면과 같은 TEAM ZORRO (2027-01-01)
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
#   (12-20 2차) 판정 회사 전부(company/data/index.json) + 연봉 회사 전부(salary/data/index.json). 짝 = 등록 이름이 정확히 같은 곳 (비슷한 이름은 붙이지 않는다)
#   상세 쪽이 없으면 검색 화면(#이름)으로. 업종별은 회사 판단 업종 기준, 연봉에만 있는 회사는 가나다별에만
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
    """회사 목록(/company/list/)을 다시 만든다: 회사 판단 판정 회사 전부 + 연봉 연구소 회사 전부 (12-20 대표님 '판정이 있는 회사와 연봉 회사 모두')
    상세 쪽이 있으면 그 쪽으로, 없으면 검색 화면(#회사이름)으로 간다. 짝 = 등록 이름(국민연금 사업장 이름)이 정확히 같은 곳"""
    import html as H, json, urllib.parse
    L, C, SC = out_dir / 'company' / 'list', out_dir / 'company' / 'c', out_dir / 'salary' / 'co'
    fj, fs = out_dir / 'company' / 'data' / 'index.json', out_dir / 'salary' / 'data' / 'index.json'
    tpl_f = L / 'ㄱ' / 'index.html'
    if not (fj.exists() and fs.exists() and tpl_f.exists() and (L / 'index.html').exists()):
        return {}
    if 'dz-cmsum' in (L / 'index.html').read_text(encoding='utf-8'):
        return {}
    q, e = urllib.parse.quote, (lambda x: H.escape(str(x), quote=True))
    dj = json.loads(fj.read_text(encoding='utf-8'))
    ds = json.loads(fs.read_text(encoding='utf-8'))
    show = dj.get('d') or {}
    G = dj.get('g') or []
    cdirs = {d.name for d in C.iterdir() if d.is_dir()} if C.exists() else set()
    sdirs = {d.name for d in SC.iterdir() if d.is_dir()} if SC.exists() else set()
    # 회사 판단 상세 쪽 폴더: 짝 링크가 있는 쪽은 연봉 등록 이름으로, 나머지는 company-check 의 폴더 이름 규칙(법인 표기 뺀 이름 → 등록 이름)으로 찾는다
    by_sal = {}
    for c in cdirs:
        try:
            m = re.search(r'salary/co/([^/"]+)/">직급별 연봉', (C / c / 'index.html').read_text(encoding='utf-8'))
        except OSError:
            continue
        if m:
            by_sal.setdefault(urllib.parse.unquote(m.group(1)), c)
    safe = lambda s: re.sub(r'\s+', ' ', re.sub(r'[<>:"/\\|?*#%\x00-\x1f]', ' ', s)).strip(' .')

    def cpage(n):
        if n in by_sal:
            return by_sal[n]
        for c in (safe(_plain(n)), n, safe(n)):
            if c and c in cdirs:
                return c
        return None
    co = {}   # 등록 이름 → [화면 이름, 업종, 회사 판단?, 회사 쪽, 연봉?, 연봉 쪽, 평균 연봉]
    for x in dj.get('r') or []:
        n = x[0]
        grp = G[x[2]] if len(x) > 2 and isinstance(x[2], int) and 0 <= x[2] < len(G) else ''
        co[n] = [show.get(n) or _plain(n), grp, True, cpage(n), False, None, None]
    # 법인 표기만 다른 이름 ((주)테스트테크 ↔ 테스트테크): 양쪽에 하나씩만 있고 이름이 5글자 이상일 때만 한 줄로 (짧은 이름은 다른 회사일 수 있어 따로 둔다)
    sal_names = {x[0] for x in ds}
    key = lambda n: re.sub(r'\s+', '', _CORP.sub(' ', n))
    pj, ps = {}, {}
    for n in co:
        if n not in sal_names:
            pj.setdefault(key(n), []).append(n)
    for n in sal_names:
        if n not in co:
            ps.setdefault(key(n), []).append(n)
    alias_j = {ps[k][0]: pj[k][0] for k in pj if k in ps and len(pj[k]) == 1 and len(ps[k]) == 1 and len(k) >= 5}
    for x in ds:
        n0 = x[0]
        n = alias_j.get(n0, n0)
        avg = '%s만원' % format(x[2], ',') if len(x) > 2 and isinstance(x[2], (int, float)) and x[2] > 0 else ''
        r_ = co.get(n) or [show.get(n) or _plain(n), '', False, None, False, None, None]
        r_[4], r_[5], r_[6] = True, (n0 if n0 in sdirs else None), avg
        if n0 != n:
            r_.append(n0)   # 연봉 쪽 검색 이름 (법인 표기만 다른 짝)
        co[n] = r_
    tpl = tpl_f.read_text(encoding='utf-8')
    head, foot = tpl[:tpl.find('<main')], tpl[tpl.find('</main>') + len('</main>'):]
    # 틀(ㄱ 쪽)의 상대 주소를 절대 주소로: 새 쪽은 깊이가 제각각(list/ · list/ㅇ/3/)이라 '../../' 주소가 어긋난다
    absu = lambda h: re.sub(r'((?:href|src)=")(?!https?:|/|#|data:|mailto:|tel:|javascript:)([^"]+)"',
                            lambda m: m.group(1) + urllib.parse.urljoin('/company/list/%E3%84%B1/', m.group(2)) + '"', h)
    head, foot = absu(head), absu(foot)
    suffix = (re.search(r'<title>[^<]*?( \| [^<]*)</title>', head) or [None, ''])[1] if re.search(r'<title>[^<]*?( \| [^<]*)</title>', head) else ''
    base = 'https://job.jobzorro.kr/company/list/'
    PER = 1500

    def row(n, sub=''):
        nm, grp, hj, cp, hs, sp, avg = co[n][:7]
        k = 'b' if hj and hs else ('j' if hj else 's')
        uj = '/company/c/%s/' % q(cp) if cp else '/company/#' + q(n)
        us = '/salary/co/%s/' % q(sp) if sp else '/salary/#' + q(co[n][7] if len(co[n]) > 7 else n)
        first = uj if cp else (us if sp else (uj if hj else us))   # 상세 쪽 먼저, 없으면 검색 화면
        bj = '<a class="j" href="%s">회사 판단</a>' % uj if hj else ''
        bs = ('<a class="s" href="%s">연봉%s</a>' % (us, ' <b>' + e(avg) + '</b>' if avg else '')) if hs else ''
        return ('<li class="dz-co" data-k="%s"><a class="dz-cn" href="%s"><span>%s</span>%s</a><span class="dz-cb">%s%s</span></li>'
                % (k, first, e(nm), ('<small>' + e(sub) + '</small>') if sub else '', bj, bs))

    def write(path_parts, title, desc, h1, body):
        rel = '/'.join(q(p) for p in path_parts)
        url = base + (rel + '/' if rel else '')
        h = head
        h = re.sub(r'<title>[^<]*</title>', lambda m: '<title>' + e(title) + suffix + '</title>', h, count=1)
        h = re.sub(r'(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*', lambda m: m.group(1) + e(title) + suffix, h)
        h = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + e(desc[:155]), h, count=1)
        h = re.sub(r'(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*', lambda m: m.group(1) + e(desc[:155]), h)
        h = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url, h, count=1)
        h = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url, h, count=1)
        h = re.sub(r'<script type="application/ld\+json">.*?</script>', '', h, flags=re.S)
        d = L.joinpath(*path_parts) if path_parts else L
        d.mkdir(parents=True, exist_ok=True)
        (d / 'index.html').write_text(h + '<main class="sp">\n  <h1 class="lh">' + e(h1) + '</h1>\n' + body + '\n</main>' + foot, encoding='utf-8')

    def pills(rows, cur=None):
        return '<div class="lpills">' + ''.join('<a href="/company/list/%s/"%s>%s <small>%s</small></a>' % (q(k), ' aria-current="page"' if k == cur else '', e(ui3_layer.ind(k)), format(len(v), ','))
                                                for k, v in rows) + '</div>'

    def listing(parts, label, names, sub_of=None, top=''):
        label = ui3_layer.ind(label)
        names = sorted(names, key=lambda n: co[n][0].upper())
        pages = [names[i:i + PER] for i in range(0, len(names), PER)] or [[]]
        for pi, chunk in enumerate(pages, 1):
            nB = sum(1 for n in chunk if co[n][2] and co[n][4]); nJ = sum(1 for n in chunk if co[n][2]); nS = sum(1 for n in chunk if co[n][4])
            filt = ('<div class="dz-cf" role="group" aria-label="목록 거르기"><button type="button" data-f="all" aria-pressed="true">전체 <small>%s</small></button>'
                    '<button type="button" data-f="j" aria-pressed="false">회사 판단 <small>%s</small></button>'
                    '<button type="button" data-f="s" aria-pressed="false">연봉 <small>%s</small></button>'
                    '<button type="button" data-f="b" aria-pressed="false">둘 다 <small>%s</small></button></div>') % tuple(format(v, ',') for v in (len(chunk), nJ, nS, nB))
            pg = ''
            if len(pages) > 1:
                pg = '<nav class="dz-pg" aria-label="쪽 번호">' + ''.join(
                    '<a href="/company/list/%s/%s"%s>%d</a>' % ('/'.join(q(p) for p in parts), '' if i == 1 else '%d/' % i, ' aria-current="page"' if i == pi else '', i)
                    for i in range(1, len(pages) + 1)) + '</nav>'
            more = ' · %d쪽' % pi if pi > 1 else ''
            ul = '<ul class="colist dz-cm" id="dzCm">' + ''.join(row(n, sub_of(n) if sub_of else '') for n in chunk) + '</ul>'
            write(parts + ([str(pi)] if pi > 1 else []), '%s %s곳%s · 회사 판단·연봉 회사 목록' % (label, format(len(names), ','), more),
                  '%s %s곳을 가나다순으로 모았어요. 이름 옆 표시로 회사 판단 연구소·연봉 연구소 중 어디에 있는지 보고 바로 들어가세요.' % (label, format(len(names), ',')),
                  '%s %s곳' % (label, format(len(names), ',')),
                  top + pg + filt + ul + pg)
        return len(pages)

    # 가나다별
    abc = {}
    for n, r_ in co.items():
        abc.setdefault(_abc(r_[0]), []).append(n)
    abcs = [(k, abc[k]) for k in ABC_KEYS if abc.get(k)]
    # 업종별 (회사 판단 업종 기준: 50곳 이상 업종은 따로, 나머지는 '그 밖의 업종')
    ig = {}
    for n, r_ in co.items():
        if r_[2]:
            g = r_[1] if r_[1] and r_[1] != '전체 회사' else ''
            ig.setdefault(g, []).append(n)
    big = sorted(((g, v) for g, v in ig.items() if g and len(v) >= 50), key=lambda x: -len(x[1]))
    rest = [n for g, v in ig.items() if not g or len(v) < 50 for n in v]
    inds = big + ([('그 밖의 업종', rest)] if rest else [])
    # 옛 목록 쪽 지우고 새로 쓰기
    for d in list(L.iterdir()):
        if d.is_dir():
            shutil.rmtree(d)
    n_pages = 0
    abc_name = lambda k: "'%s'으로 시작하는 회사" % k if len(k) == 1 else ('영문 이름 회사' if k == 'A-Z' else '숫자로 시작하는 회사')
    for k, v in abcs:
        n_pages += listing([k], abc_name(k), v, top=pills(abcs, k))
    for g, v in inds:
        n_pages += listing([g], g, v, sub_of=(lambda n: ui3_layer.ind(co[n][1]) if co[n][1] not in ('', '전체 회사') else '업종 미분류') if g == '그 밖의 업종' else None, top=pills(inds, g))
    nj = sum(1 for r_ in co.values() if r_[2]); ns_ = sum(1 for r_ in co.values() if r_[4]); nb = sum(1 for r_ in co.values() if r_[2] and r_[4]); tot = len(co)
    body = ('<p class="dz-cmsum">회사 판단 연구소에서 <b>판정이 나온 회사</b>와 연봉 연구소의 <b>연봉 회사</b>를 한 목록에 모았어요. 이름 옆 표시로 <b>어느 연구소에 있는지</b> 보세요.</p>'
            '<div class="dz-cmleg"><span><i class="j">회사 판단</i> %s곳</span><span><i class="s">연봉</i> %s곳</span><span><i class="j">회사 판단</i><i class="s">연봉</i> 둘 다 %s곳</span><span>합쳐서 <b>%s곳</b></span></div>'
            '<section class="lsec" id="abc"><h2>가나다별</h2>%s</section>'
            '<section class="lsec" id="ind"><h2>업종별 <small>회사 판단 연구소 업종 기준 · 연봉에만 있는 회사는 가나다별에서</small></h2>%s</section>') % (
        format(nj, ','), format(ns_, ','), format(nb, ','), format(tot, ','), pills(abcs), pills(inds))
    write([], '회사 목록 — 회사 판단·연봉 %s곳' % format(tot, ','),
          '회사 판단 연구소 판정 회사 %s곳과 연봉 연구소 회사 %s곳을 가나다별·업종별로 찾아보세요.' % (format(nj, ','), format(ns_, ',')), '회사 목록', body)
    return {'judge': nj, 'salary': ns_, 'both': nb, 'total': tot, 'pages': n_pages + 1, 'legal_pairs': len(alias_j)}


def list_sitemap(out_dir: Path, base_url: str) -> int:
    """2026-12-22: 회사 목록(/company/list/)은 빌드 끝에서 만들어져 sitemap 에 없었다 → 따로 한 묶음으로 색인에 더한다"""
    import urllib.parse
    idx, L = out_dir / 'sitemap.xml', out_dir / 'company' / 'list'
    if not (idx.exists() and L.exists()):
        return 0
    base = base_url.rstrip('/') + '/'
    urls = [base + urllib.parse.quote(f.parent.relative_to(out_dir).as_posix() + '/') for f in sorted(L.rglob('index.html'))
            if not re.search(r'<meta name="robots" content="noindex', f.read_text(encoding='utf-8')[:3000])]
    if not urls:
        return 0
    body = ''.join('<url><loc>%s</loc><changefreq>weekly</changefreq><priority>0.4</priority></url>\n' % u for u in urls)
    (out_dir / 'sitemap-list.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + '</urlset>\n', encoding='utf-8')
    t = idx.read_text(encoding='utf-8')
    if 'sitemap-list.xml' not in t:
        idx.write_text(t.replace('</sitemapindex>', '<sitemap><loc>%ssitemap-list.xml</loc></sitemap>\n</sitemapindex>' % base), encoding='utf-8')
    return len(urls)


# 2027-01-01 구글 1단계: 구글이 비슷한 쪽이 너무 많다고 보고 홈까지 등록하지 않아(서치콘솔 '크롤링됨 - 등록 안 됨'), 핵심 쪽만 구글에 보인다.
# 핵심 밖의 회사·연봉 쪽에 <meta name="googlebot" content="noindex,follow"> 를 붙인다. 구글에게만 하는 말이라 네이버·빙이 보는 표시(robots)와 화면은 그대로다.
# 숫자는 붙일 비율(%). 0 = 끔(모두 원래대로), 10 = 일부만 먼저, 100 = 전부. 주소로 정하므로 빌드할 때마다 같은 쪽이 뽑히고, 올리면 앞서 뽑힌 쪽에 더해진다.
GBOT_PCT = 10
GBOT_TAG = '<meta name="googlebot" content="noindex,follow">'
GBOT_MIN = 500   # 자료가 덜 있어도 남길 연봉 쪽의 국민연금 가입자 수 (공공기관·병원·대학)
KEEP = set()     # 구글에 보일 회사·연봉 쪽 주소. google_sitemap 이 채운다. 비어 있으면 아무 쪽에도 붙이지 않는다


def google_keep(rel: str, slug: str, core: set, read) -> bool:
    """구글에 보일 쪽인가: 자료가 충실한 회사(core.json) · 큰 곳(회사 판단 '1천 명 이상'부터, 연봉은 GBOT_MIN 명부터) ·
    공시된 실제 연봉이 있는 100명 이상 회사. 연봉 쪽이 남으면 같은 이름의 회사 판단 쪽도 남긴다 (그래서 연봉을 먼저 본다)"""
    if slug in core:
        return True
    t = read(rel)
    if rel.startswith('company/c/'):
        return '/salary/co/%s/' % slug in KEEP or bool(re.search(r'직원 규모(?:<[^>]{0,80}>|\s){0,6}[13](?:천|만) 명 이상', t))
    m = re.search(r'국민연금 가입자(?:<[^>]{0,80}>|\s){0,6}([\d,]+)', t)
    v = int(m[1].replace(',', '') or 0) if m else 0
    return v >= GBOT_MIN or (v >= 100 and '공시값' in t)


def googlebot(h: str, path: str) -> str:
    """핵심 밖의 회사·연봉 쪽이면 구글 전용 표시를 붙인다 (이미 검색에서 뺀 쪽은 그대로)"""
    if not KEEP or not re.match(r'/(?:company/c|salary/co)/[^/]+/$', path) or path in KEEP or '<meta name="robots" content="noindex' in h[:3000]:
        return h
    if zlib.crc32(path.encode('utf-8')) % 100 >= GBOT_PCT:
        return h
    return h.replace('</head>', GBOT_TAG + '\n</head>', 1)


def google_sitemap(out_dir: Path, read=None) -> dict:
    """2026-12-30 대표님: 구글 전용 목록 sitemap-google.xml. 구글이 우리 쪽 2,292개를 읽고도 등록하지 않아, 내용이 충실한 쪽만 따로 모아 서치콘솔에 낸다.
    직무·뉴스·안내 쪽 전부 + google_keep 이 고른 회사의 판단·연봉 쪽. 다른 검색엔진이 읽는 sitemap.xml 은 그대로 둔다."""
    import html as H, urllib.parse
    KEEP.clear()
    read = read or (lambda rel: (out_dir / rel / 'index.html').read_text(encoding='utf-8'))
    f = out_dir / 'company' / 'data' / 'core.json'
    core = set(json.loads(f.read_text(encoding='utf-8'))) if f.exists() else set()
    if not core:   # 회사 목록이 없으면 반쪽짜리를 내지 않는다
        return {}
    rows, n = [], {}
    for name in ('pages', 'jobs', 'news', 'salary', 'company'):
        p = out_dir / ('sitemap-%s.xml' % name)
        for u in re.findall(r'<url>.*?</url>', p.read_text(encoding='utf-8'), re.S) if p.exists() else []:
            m = re.search(r'/(company/c|salary/co)/([^/<]+)/</loc>', u)
            if m:
                slug = urllib.parse.unquote(H.unescape(m[2])); rel = m[1] + '/' + slug
                if not google_keep(rel, slug, core, read):
                    continue
                KEEP.add('/' + rel + '/')
            rows.append(u); n[name] = n.get(name, 0) + 1
    (out_dir / 'sitemap-google.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n', encoding='utf-8')
    return n


def apply(out_dir: Path, base_url: str) -> dict:
    out_dir = Path(out_dir)
    dst = out_dir / 'assets' / 'dz'
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(SRC, dst, ignore=shutil.ignore_patterns('*.html'))
    for f in dst.rglob('*'):
        if f.is_file():
            _V[f.relative_to(dst).as_posix()] = hashlib.md5(f.read_bytes()).hexdigest()[:8]
    jf = re.search(r'<footer class="zf".*?</footer>', (out_dir / 'jobs' / 'index.html').read_text(encoding='utf-8'), re.S)
    FOOT[0] = jf[0] if jf else ''
    for kind in ('twojob', 'community'):
        new_page(out_dir, kind, base_url)
    cm = merge_colist(out_dir)   # 12-20 대표님: 회사 목록 합치기
    print('회사 목록 sitemap:', list_sitemap(out_dir, base_url), '쪽')
    print('구글 전용 sitemap:', google_sitemap(out_dir) or '회사 자료가 없어 만들지 않음')
    ui3_layer.OUT, ui3_layer.ASSET = out_dir, asset
    warn, n, gb = [], 0, 0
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
        h2 = transform(h, path, warn if r in ('index.html', 'salary/index.html', 'play/index.html', 'company/index.html', 'news/index.html', 'jobs/index.html', 'interview/index.html', 'company/list/index.html') else None)
        h2 = googlebot(h2, path); gb += GBOT_TAG in h2
        if h2 != h:
            f.write_text(h2, encoding='utf-8'); n += 1
    print('구글 전용 표시(googlebot noindex): %d쪽 · 비율 %d%% · 구글에 보일 회사·연봉 쪽 %d' % (gb, GBOT_PCT, len(KEEP)))
    return {'pages': n, 'warn': warn, 'colist': cm}
