"""3안 층: 이미 만들어진 쪽 HTML 을 받아 띠지를 빼고 회사·연봉·직무 화면을 탭으로 다시 짠다. 글은 하나도 지우지 않는다(띠지 글만 뺌).
unify.transform 끝에서 apply(html, path) 로 부른다. 끄기: unify.py 의 UI3_ON = False. 모양·동작은 unify/ui3.css · ui3.js (2026-12-31 대표님 "한 번에 배포해")."""
import re
import urllib.parse as U
from pathlib import Path

OUT: Path | None = None            # unify.apply 가 빌드 폴더를 넣는다
ASSET = lambda n: "/assets/dz/" + n   # unify.asset 이 들어온다 (?v=해시)
JOBUX_ON = True   # 2027-01-01 직무 화면 보기 좋게(카드·골라 보기·역량 이유). False 로 바꾸면 모양만 예전으로 돌아간다
TK = re.compile(r'<div class="(?:v2-ticker|ticker|band)[^"]*"[^>]*>\s*<div class="(?:v2-ticker-track|tr)"[^>]*>.*?</div>\s*</div>', re.S)
q = U.quote


# 2027-01-01 통계청식 업종 이름을 짧게 (화면 글만. 주소·자료는 그대로)
IND = {'기타 일반 공공 행정': '공공 행정', '기타 제품 제조업': '기타 제조', '그 외 기타 협회 및 단체': '협회·단체', '기타 협회 및 단체': '기타 협회·단체',
       '그 외 기타 분류 안된 전문, 과학 및 기술 서비스업': '기타 전문 서비스', '스크린 인쇄업': '인쇄', '애완 동물 장묘 및 보호 서비스업': '반려동물 서비스',
       '문서 작성업': '문서 작성', '그 외 기타 보건업': '기타 보건', '수의업': '동물병원', '손해 사정업': '손해사정', '기타 목재 가구 제조업': '목재 가구', '안경 및 안경렌즈 제조업': '안경·렌즈'}
ind = lambda g: IND.get(g, g)
IND_RX = re.compile('|'.join(sorted(map(re.escape, IND), key=len, reverse=True)))


def won(s):   # "15,363만원" → "1억 5,363만원" (1억 이상만. "9,000~12,000만원" 같은 범위는 그대로)
    def f(m):
        v = int(m[1].replace(',', ''))
        return m[0] if v < 10000 else '%d억%s%s' % (v // 10000, ' {:,}만'.format(v % 10000) if v % 10000 else '', '원' if m[2] else '')
    return re.sub(r'(?<![~\d,.])(\d{1,3}(?:,\d{3})+)만(원)', f, s)


def fit(s):   # PC 왼쪽 칸에서 긴 이름이 낱말 가운데서 끊기지 않게, 글자 수(한글 1 · 영문 숫자 .62 · 빈칸 .3)를 넘겨 크기를 정한다
    def f(m):
        t = re.sub(r'<[^>]+>|&[^;]+;', '', m[2]); n = sum(.3 if c == ' ' else .62 if c.isascii() else 1 for c in t)
        return '<h1%s style="--n:%.1f">%s</h1>' % (m[1], max(n, 1), m[2])
    return re.sub(r'<h1([^>]*)>(.*?)</h1>', f, s, count=1, flags=re.S)


def jo(s):   # 매출 10조 원이 넘는 회사의 재무표: 폰에서는 조 원으로 (PC 는 억 원 그대로)
    m = re.search(r'<table class="tb fin yr">.*?</table>', s, re.S)
    if not m:
        return s
    num = lambda x: int(x.replace(',', '')) if re.fullmatch(r'-?[\d,]+', x) else None
    rows = re.findall(r'<tr><th>(매출[^<]*|영업수익|영업이익|순이익)</th>(.*?)</tr>', m[0], re.S)
    if not any((num(x) or 0) >= 100000 for _, r in rows for x in re.findall(r'<td>([^<]*)</td>', r)):
        return s
    def cell(c):
        v = num(c[1])
        return c[0] if v is None else '<td><span class="u3-pc">%s</span><span class="u3-ph">%s</span></td>' % (c[1], ('%.1f' if abs(v) >= 10000 else '%.2f') % (v / 10000))
    t = re.sub(r'<tr><th>(?:매출[^<]*|영업수익|영업이익|순이익)</th>.*?</tr>', lambda r: re.sub(r'<td>([^<]*)</td>', cell, r[0]), m[0], flags=re.S)
    t = t.replace('<th>억 원</th>', '<th><span class="u3-pc">억 원</span><span class="u3-ph">조 원</span></th>', 1)
    return s[:m.start()] + t + s[m.end():]


def live(path):   # 짝이 되는 회사 판단 쪽을 빌드 폴더에서 읽는다 (없으면 판정 없는 회사)
    f = OUT / U.unquote(path).strip('/') / 'index.html' if OUT else None
    return f.read_text(encoding='utf-8') if f and f.exists() else ''


def nav(items, on, lab):
    """items: (열쇠, 이름, 주소 또는 '')"""
    return '<nav class="u3-tabs" aria-label="%s">%s</nav>' % (lab, ''.join(
        '<a href="%s" data-t="%s"%s>%s</a>' % (h or '#t-' + k, k, ' class="on" aria-current="true"' if k == on else '', t) for k, t, h in items))


def panel(k, body, on=False):
    return '<div class="u3-p%s" data-t="%s" id="t-%s">%s</div>' % (' on' if on else '', k, k, body)


def bar(btns):
    return '<div class="u3-bar">' + ''.join(btns) + '</div>'


def company(s, tail):
    m = re.search(r'<main class="sp">(.*?)</main>', s, re.S)
    if not m or '<div class="facts">' not in m[1]:
        return s
    b = m[1]
    f = re.search(r'<div class="facts">(.*?)</section></div>', b, re.S)
    if not f:
        return s
    head, rest = b[:f.start()], b[f.end():]
    secs = re.findall(r'<section class="fx.*?</section>', f[1] + '</section>', re.S)
    if ''.join(secs) != f[1] + '</section>':
        return s   # 모르는 모양이면 손대지 않는다
    G = {'v': [], 'pay': [], 'fin': [], 'news': [], 'iv': []}
    for x in secs:
        t = re.sub('<[^>]+>', '', re.search(r'<h2>(.*?)</h2>', x, re.S)[1])
        G['pay' if t.startswith('연봉') else 'news' if '뉴스' in t else 'fin' if t.startswith(('재무', '사람', '회사 정보')) else 'v'].append(x)
    G['fin'].sort(key=lambda x: '<h2>재무' not in x and 1 + ('<h2>회사 정보' in x))   # 재무 → 사람 → 회사 정보
    def cut(pat):
        nonlocal rest
        x = re.search(pat, rest, re.S)
        if not x: return ''
        rest = rest[:x.start()] + rest[x.end():]
        return x[0]
    say, ask, go = cut(r'<section class="say">.*?</section>'), cut(r'<section class="askq">.*?</section>'), cut(r'<div class="go-row">.*?</div>')
    also, rel = cut(r'<nav class="also".*?</nav>'), cut(r'<section class="rel">.*?</section>')
    rel = re.sub(r'<small>.*?</small>', lambda x: x[0].replace('직원 ', '').replace('평균 연봉 ', '연봉 ').replace('만 원', '만'), rel)   # 평판까지 한 줄에
    gr = re.search(r'<ul class="grades">.*?</ul>\s*(?:<p class="lg">.*?</p>)?', head, re.S)
    if gr: head = head.replace(gr[0], '', 1)
    # 결론 밑 이유 한 줄 = 한마디 첫 문장 (한마디 칸에는 나머지만 남는다. 한 줄뿐이면 칸을 없앤다)
    why = ''
    p1 = re.search(r'<p>(.*?)</p>', say, re.S)
    if p1:
        why = '<p class="u3-why"><b class="sr">Zorro의 한마디</b>%s</p>' % p1[1]
        say = say.replace(p1[0], '', 1)
        if '<p>' not in say: say = ''
    head = re.sub(r'(<h1.*?</h1>)(.*?)<p class="vk">(.*?)</p>\s*(<span class="verdict.*?</span>(?:\s*<span class="(?:tier|nofin).*?</span>)*)', r'<div class="u3-hd">\1<div class="u3-vd"><span class="sr">\3</span>\4</div></div>\2', head, count=1, flags=re.S)
    sal = re.search(r'<a href="([^"]*salary/co/[^"]*)">직급별 연봉</a>', also)
    if sal: also = also.replace(sal[0], '', 1)
    peer = re.search(r'<div class="co"><a href="\.\./([^"/]+)/"', rel)
    vs = '../../#%s~%s' % (q(tail), peer[1]) if peer else ''
    # 연봉 표를 막대로도 보여 준다 (표는 그대로 두고 앞에 그림)
    if G['pay']:
        r = re.search(r'<table class="tb fin rk">.*?<tr>(.*?)</tr>.*?<tr>(.*?)</tr>', G['pay'][0], re.S)
        if r:
            ks = re.findall(r'<th>(.*?)</th>', r[1])[1:]; vsx = re.findall(r'<td>([\d,]+)</td>', r[2])
            n = [int(v.replace(',', '')) for v in vsx]
            sp = live('/salary/co/%s/' % U.unquote(re.search(r'salary/co/([^/"]+)/', sal[1])[1])) if sal else ''
            thin = re.findall(r'class="rk thin"><b>([^<]+)', sp)   # 연봉 화면의 '표본 적음'을 같이 단다
            if n and len(n) == len(ks):
                G['pay'][0] = G['pay'][0].replace('<div class="tw">', '<div class="u3-br" aria-hidden="true">%s</div><div class="tw u3-sr">' % ''.join(
                    '<div><span>%s%s</span><i style="width:%.1f%%"></i><b>%s</b></div>' % (k, '<small>표본 적음</small>' if k in thin else '', v / max(n) * 100, won(x + '만원')) for k, v, x in zip(ks, n, vsx)), 1)
        G['pay'].append('<a class="u3-btn%s" href="%s">%s</a>' % (' k', sal[1], '업종 순위·비슷한 회사 연봉까지 보기 →') if sal else '<a class="u3-btn" href="../../../salary/">연봉 연구소에서 찾아보기 →</a>')
    elif sal:
        G['pay'] = ['<a class="u3-btn k" href="%s">직급별 연봉 보기 →</a>' % sal[1]]
    P = {'v': (gr[0] if gr else '') + say + '<div class="facts">' + ''.join(G['v']) + '</div>' + rel,
         'pay': '<div class="facts">' + ''.join(G['pay']) + '</div>' if G['pay'] else '', 'fin': '<div class="facts">' + ''.join(G['fin']) + '</div>' if G['fin'] else '',
         'news': '<div class="facts">' + ''.join(G['news']) + '</div>' if G['news'] else '', 'iv': ask + (also if '<a' in also else '')}
    P['iv'] = P['iv'] if ask or '<a' in also else ''
    names = [('v', '판정'), ('pay', '연봉'), ('fin', '재무'), ('news', '뉴스'), ('iv', '면접')]
    it = [(k, t, '') for k, t in names if P[k]]
    b1 = '<a class="u3-btn" href="%s">%s</a>' % (vs or '../../list/', '비슷한 회사 비교' if vs else '회사 목록')
    b2 = '<a class="u3-btn l" href="%s"%s>연봉 보기</a>' % ('#t-pay' if P['pay'] else '../../../salary/', ' data-go="pay"' if P['pay'] else '')
    new = ('<main class="sp u3 u3c"><div class="u3-side">' + head + why + '<div class="u3-act">' + b2 + b1 + '</div></div><div class="u3-main">' + nav(it, 'v', '회사 화면 칸')
           + ''.join(panel(k, P[k], k == 'v') for k, t, _ in it) + '<div class="u3-end">' + go + rest + '</div></div></main>' + bar([b1, b2]))
    new = jo(fit(new)).replace('가운데 급 · 중립기어 = 스펙 보고', '내 스펙에 따라 달라요').replace('한마디·뉴스·내 상황 판정까지 전부 보기 →', '내 상황 넣고 판정 받기 →')
    new = re.sub(r'(<p class="grp">|<h2>)([^<]*)', lambda x: x[1] + IND_RX.sub(lambda y: IND[y[0]], x[2]), new)
    return s[:m.start()] + new + s[m.end():]


def salary(s, tail):
    m = re.search(r'<div class="w">(\s*<nav class="crumb">.*?</nav>\s*<h1>.*?)(<h2>직급별 연봉.*?)</div>(\s*<script|\s*<!--|\s*<footer|\s*</body>)', s, re.S)
    if not m:
        return s
    head, body = m[1], m[2]
    c = live('/company/c/%s/' % q(tail)); base = '../../../company/c/%s/' % q(tail)
    v = re.search(r'<span class="verdict[^"]*">.*?</span>', c, re.S)
    if v:
        it = [('v', '판정', base), ('pay', '연봉', '#top')] + [(k, t, base + '#t-' + k) for k, t, pat in (('fin', '재무', '<h2>(?:재무|사람|회사 정보)'), ('news', '뉴스', '<h2>최근 뉴스'), ('iv', '면접', 'class="askq"')) if re.search(pat, c)]
        tabs = nav(it, 'pay', '회사 화면 칸'); b2 = '<a class="u3-btn l" href="%s">판정 보기</a>' % base
        head = re.sub(r'(<h1>.*?</h1>)', lambda x: '<div class="u3-hd">' + x[1] + '<a class="u3-vp" href="%s" aria-label="회사 판단 보기">%s</a></div>' % (base, v[0]), head, count=1, flags=re.S)
    else:
        tabs = ''; b2 = '<a class="u3-btn l" href="../../../company/">회사 판단 보기</a>'
    b1 = '<a class="u3-btn" href="#u3near" data-near>비슷한 회사 연봉</a>'
    bd = re.search(r'<span class="badge">.*?</span>', head, re.S)   # 검증 표시는 직급별 막대 밑으로
    if bd: head = head.replace(bd[0], '', 1); body = re.sub(r'(<h2>직급별 연봉.*?</h2>.*?</div></div>)', lambda x: x[1] + '<p class="u3-bd">' + bd[0] + '</p>', body, count=1, flags=re.S)
    body = re.sub(r'<h2>(연봉이 비슷한)', r'<h2 id="u3near">\1', body, count=1)
    if 'id="u3near"' not in body: b1 = '<a class="u3-btn" href="../../">다른 회사 찾기</a>'
    head, body = fit(won(head)), won(body)
    head = re.sub(r'(<div class="avg">)(\d{1,3}(?:,\d{3})+)(<small>만원)', lambda x: x[1] + (won(x[2] + '만원')[:-2] + x[3] if int(x[2].replace(',', '')) % 10000 else won(x[2] + '만원')[:-1] + '<small>원') if int(x[2].replace(',', '')) >= 10000 else x[0], head, count=1)
    # 본문이 "직급별 연봉" 뿐 아니라 여러 h2 로 이어지므로 그대로 둔다
    new = '<div class="w u3 u3s"><div class="u3-side">' + head + '<div class="u3-act">' + b2 + b1 + '</div></div><div class="u3-main">' + tabs + body + '</div></div>' + bar([b1, b2])
    return s[:m.start()] + new + m[3] + s[m.end():]


JT = [('do', '하는 일', ('세부 직무로', '하는 일', '산업별로', '회사 규모별로', '현직자가 말하는 현실', '현직자의 말', 'AI가 이 직무를')),
      ('in', '준비', ('필요한 역량', '필수 용어', '들어가는 길', '현직자가 권하는', '이런 분에게', '도움이 되는', '자주 묻는')),
      ('pay', '연봉·이동', ('연봉대', '커리어 패스', '옮겨갈 수', '경력 이직', '이 직무가 있는', '이 직무, 회사로')),
      ('iv', '자소서·면접', ('자소서', '면접에서'))]


def job(s):
    m = re.search(r'(<nav class="jnav".*?</nav>)(.*?)(<div class="src">\s*<b>)', s, re.S)
    if not m:
        return s
    secs = re.split(r'(?=<section class="sec")', m[2]); P = {k: [] for k, _, _ in JT}; pre = secs.pop(0); last = 'do'
    for x in secs:
        t = re.sub('<[^>]+>', '', (re.search(r'<h2[^>]*>(.*?)</h2>', x, re.S) or [0, ''])[1]).strip()
        last = next((k for k, _, ks in JT for w in ks if w in t), 'in' if '뉴스' in t else last); P[last].append(x)
    P['pay'].sort(key=lambda x: 'id="s-pay"' not in x)   # 연봉대가 먼저
    it = [(k, t, '') for k, t, _ in JT if P[k]]
    s0 = s[:m.start()]; s0 = re.sub(r'<p class="summary">(.*?)</p>', r'<p class="summary u3-sum">\1</p><button type="button" class="u3-more" hidden>설명 더 보기</button>', s0, count=1, flags=re.S); d = len(s0) - m.start(); s = s0 + s[m.start():]
    old = m[1].replace('class="jnav"', 'class="jnav" hidden', 1)
    new = old + pre + nav(it, it[0][0], '직무 화면 칸') + ''.join(panel(k, ''.join(P[k]), i == 0) for i, (k, t, _) in enumerate(it)) + m[3]
    s = s[:m.start() + d] + new + s[m.end() + d:]
    s = s.replace('<main class="jobpage">', '<main class="jobpage u3 u3j">', 1)
    return s.replace('</main>', '</main>' + bar(['<a class="u3-btn" href="../../fit/">1분 진단</a>', '<a class="u3-btn l" href="#t-pay" data-go="pay">연봉 보기</a>']), 1)


# 마지막 글과 꼬리 사이를 폰 72 · PC 96 으로 (2027-01-01). 쪽마다 끝 여백이 달라 꼬리 위에 더할 값을 적는다: 주소 앞부분 → (폰, PC). 긴 주소가 먼저
GAP = {'/': (58, 85), '/company/': (31, 55), '/company/c/': (10, 18), '/company/list/': (0, 7), '/salary/': (50, 75), '/salary/co/': (2, 26), '/play/': (64, 84), '/jobs/': (61, 85), '/jobs/*': (0, 0),
       '/interview/': (37, 40), '/fit/': (50, 74), '/compare/': (20, 61), '/twojob/': (68, 88), '/community/': (68, 88), '/news/': (70, 92), '/news/*': (57, 81), '/industry/': (16, 14), '/zorro/': (14, 33), '/zorro/*': (46, 70),
       '/apply/': (48, 74), '/biz/': (14, 33)}


def gap(path):
    top = '/' + path.strip('/').split('/')[0] + '/' if path != '/' else '/'
    for k in ([path] if path in GAP else []) + [k for k in sorted(GAP, key=len, reverse=True) if k not in ('/', top, top + '*') and path.startswith(k)] + [top + '*' if path != top else top, top]:
        if k in GAP: return GAP[k]
    return (49, 73)


def apply(s, path):
    if '<html' not in s[:3000]:
        return s
    if path != '/': s = TK.sub(lambda m: ''.join('<i id="%s" hidden></i>' % x for x in re.findall(r'id="([^"]+)"', m[0])), s)   # 띠지 글을 채우는 스크립트가 멈추지 않게 빈 자리만 남김 (홈 띠지는 12-31 대표 요청으로 살림)
    seg = [x for x in path.split('/') if x]
    if path.startswith('/company/c/') and len(seg) == 3: s = company(s, seg[2])
    elif path.startswith('/salary/co/') and len(seg) == 3: s = salary(s, seg[2])
    elif path.startswith('/jobs/') and len(seg) == 2: s = job(s)
    elif path == '/company/list/': s = re.sub(r'(<h1[^>]*>.*?</h1>)', r'\1<a class="u3-find" href="/company/">회사 이름으로 찾기<span aria-hidden="true">→</span></a>', s, count=1, flags=re.S)
    elif path.startswith('/zorro'): s = s.replace('</main>', '</main>' + bar(['<a class="u3-btn l" href="/apply/">무료 상담 신청하기</a>']), 1)
    s = re.sub(r'<html\b', '<html data-u3', s, count=1)
    g = gap(path)
    s = s.replace('</head>', '<style>html{--u3-gap:%dpx}@media(min-width:641px){html{--u3-gap:%dpx}}</style>' % g + '<script>document.documentElement.classList.add("u3js")</script><link rel="stylesheet" href="%s">\n</head>' % ASSET('ui3.css'), 1)
    if JOBUX_ON and path.startswith('/jobs/'):   # 직무 쪽과 목록에서 뜨는 창
        s = s.replace('</head>', '<link rel="stylesheet" href="%s">\n</head>' % ASSET('jobux.css'), 1).replace('</body>', '<script src="%s"></script>\n</body>' % ASSET('jobux.js'), 1)
    return s.replace('</body>', '<script src="%s" onerror="document.documentElement.classList.remove(\'u3js\')"></script>\n</body>' % ASSET('ui3.js'), 1)
