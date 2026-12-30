"""
SEO · GEO(생성형 엔진 최적화) 보조 모듈 — build.py 가 쓴다.

- seo_head(): <title>·description·canonical·Open Graph·Twitter·robots·JSON-LD 를 한 덩어리로
- render_job_page(): 직무별 정적 페이지 (site/jobs/<id>/index.html) — 검색엔진·AI 가 직무 하나를 하나의 URL 로 읽게
- og_image(): 공유용 이미지 1200x630 (직무 이름이 들어간 버전 포함)
- sitemap / robots / llms.txt
"""
import html
from io import BytesIO
import json
import urllib.parse
import os
import re
from datetime import date
import skill_icons
from pathlib import Path

BASE = Path(__file__).parent
ASSETS = BASE / "assets"
AI_LABEL = {1: "낮음", 2: "보통", 3: "큼"}
IND_NAMES = {}   # 산업 id → 이름. build.py 가 data/industries.json 으로 채운다 (직무 페이지 '이 직무가 있는 산업' 링크)
VERIFY = {}   # build.py 가 site.json 의 verification 값을 넣는다 (google / naver)
LOGO_SQ = "assets/app/icon-512.png"   # 구조화 데이터용 정사각 로고 (2026-11-11: 전엔 1200×630 공유 그림을 로고로 넣었다)
JOB_DATES = {}   # 직무 id → 처음 올린 날. build.py 가 data/job_dates.json 으로 채운다 (없는 직무는 자료 기준일)
CO_LINKS = {}    # 직무 id → [{"n": 회사 이름, "u": 연봉 페이지 주소(salary/co/…/), "a": 평균 연봉 글자}]. build.py 가 job_links.json 으로 채운다 (없으면 빈 채로)
SITE_NAME = "조로의 JOB연구소"   # 2026-12-20 사이트 대표 이름 통일: 취업이직연구소 → 조로의 JOB연구소 (검색 결과·공유 미리보기·앱 이름·상단 로고). 만든 사람은 취업조로
OLD_SITE_NAME = "취업이직연구소"   # 2026-11-11 ~ 12-20 에 쓰던 이름. 검색이 같은 곳으로 묶도록 구조화 데이터 alternateName · llms.txt 에만 남긴다
TAGLINE = "감 말고 제대로 된 정보와 자료로"   # 한 줄 소개 (첫 화면·공유 그림·검색 설명 공용)
JOBS_HOME = "jobs/"   # 직무 사전 첫 화면 주소 (2026-11-11: "/" 는 연구소 입구가 되고 직무 사전은 /jobs/ 로 옮김)
HAS_LIST = {"salary": False, "company": False}   # 회사 목록 쪽(/salary/list/, /company/list/)이 있으면 build.py 가 True 로


def e(s) -> str:
    return html.escape(str(s if s is not None else ""), quote=True)


def fmt(n) -> str:
    return f"{int(n):,}"


def rng(r) -> str:
    return f"{fmt(r[0])}~{fmt(r[1])}"


def abs_url(base: str, path: str) -> str:
    return base.rstrip("/") + "/" + path.lstrip("/")


def jsonld(obj) -> str:
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def trim_desc(desc: str, limit: int = 155) -> str:
    """검색 결과 설명문: limit 자를 넘으면 문장이 끝나는 곳에서 자른다 (2026-11-11: 직무 133쪽이 모두 160자에서 말 중간에 끊겼다).
    limit 안에 끝나는 문장이 너무 짧으면(60자 미만) 띄어쓰기에서 자르고 '…' 를 붙인다 — 조사만 남은 꼬리가 생기지 않게 낱말 단위로만 자른다."""
    desc = re.sub(r"\s+", " ", desc or "").strip()
    if len(desc) <= limit:
        return desc
    head = desc[:limit + 1]
    ends = [m.end() for m in re.finditer(r"[.!?](?=\s|$)", head) if m.end() <= limit]
    if ends and ends[-1] >= 60:
        return head[:ends[-1]].strip()
    cut = head[:limit].rsplit(" ", 1)[0].rstrip(" ,·:;/-—(")
    return cut + "…"


def seo_head(base: str, title: str, desc: str, path: str, image: str, ld=None, noindex=False, extra="") -> str:
    """path 는 사이트 루트 기준 ('' = 첫 페이지, 'jobs/hr/' 등). image 는 절대 URL."""
    url = abs_url(base, path)
    desc = trim_desc(desc)
    parts = [
        f"<title>{e(title)}</title>",
        f'<meta name="description" content="{e(desc)}">',
        f'<link rel="canonical" href="{e(url)}">',
        f'<meta name="robots" content="{"noindex,follow" if noindex else "index,follow,max-image-preview:large,max-snippet:-1"}">',
        '<meta name="author" content="조현빈 (취업조로)">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:site_name" content="{SITE_NAME}">',
        '<meta property="og:locale" content="ko_KR">',
        f'<meta property="og:title" content="{e(title)}">',
        f'<meta property="og:description" content="{e(desc)}">',
        f'<meta property="og:url" content="{e(url)}">',
        f'<meta property="og:image" content="{e(image)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{e(title)}">',
        f'<meta name="twitter:description" content="{e(desc)}">',
        f'<meta name="twitter:image" content="{e(image)}">',
        f'<link rel="icon" type="image/png" sizes="32x32" href="{e(abs_url(base, "assets/favicon-32.png"))}">',
        f'<link rel="apple-touch-icon" sizes="180x180" href="{e(abs_url(base, "assets/favicon-180.png"))}">',
    ]
    if VERIFY.get("google"):
        parts.append(f'<meta name="google-site-verification" content="{e(VERIFY["google"])}">')
    if VERIFY.get("naver"):
        parts.append(f'<meta name="naver-site-verification" content="{e(VERIFY["naver"])}">')
    for obj in (ld or []):
        parts.append(jsonld(obj))
    if extra:
        parts.append(extra)
    return "\n".join(parts)


# ───────────────────────── 공통 구조화 데이터 ─────────────────────────

def org_ld(base: str, company: dict) -> dict:
    return {
        "@context": "https://schema.org", "@type": "Organization",
        "@id": abs_url(base, "#org"),
        "name": company["name"], "alternateName": ["취업조로", "TEAM ZORRO", "커리어프로젝트"],
        "url": base, "logo": abs_url(base, LOGO_SQ),
        "founder": {"@type": "Person", "name": company["ceo"]},
        "address": {"@type": "PostalAddress", "streetAddress": company["addr"], "addressRegion": "경기도", "addressLocality": "용인시", "addressCountry": "KR"},
        "sameAs": ["https://jobzorro.kr/", "https://www.instagram.com/career_zorro", "https://www.youtube.com/@ZORROCAREER", "https://blog.naver.com/zorr0"],
    }


def person_ld(base: str) -> dict:
    return {
        "@context": "https://schema.org", "@type": "Person",
        "@id": abs_url(base, "zorro/#person"),
        "name": "조현빈", "alternateName": "취업조로",
        "jobTitle": "취업·이직 컨설턴트, 커리어프로젝트 주식회사 대표",
        "url": abs_url(base, "zorro/"),
        "worksFor": {"@id": abs_url(base, "#org")},
        "knowsAbout": ["취업 컨설팅", "이직 컨설팅", "자기소개서", "면접", "직무 분석", "기업분석", "경영기획", "전략기획"],
        "sameAs": ["https://jobzorro.kr/", "https://www.instagram.com/career_zorro", "https://www.youtube.com/@ZORROCAREER", "https://blog.naver.com/zorr0"],
    }


def website_ld(base: str) -> dict:
    return {
        "@context": "https://schema.org", "@type": "WebSite",
        "@id": abs_url(base, "#website"), "name": SITE_NAME, "alternateName": ["취업조로", "취업조로의 JOB연구소", OLD_SITE_NAME, "취업조로 " + OLD_SITE_NAME], "url": base, "inLanguage": "ko",
        "description": TAGLINE,
        "publisher": {"@id": abs_url(base, "#org")},
        "potentialAction": {"@type": "SearchAction", "target": {"@type": "EntryPoint", "urlTemplate": abs_url(base, JOBS_HOME + "?q={search_term_string}")}, "query-input": "required name=search_term_string"},
    }


def breadcrumb_ld(base: str, items) -> dict:
    return {"@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": abs_url(base, p)} for i, (n, p) in enumerate(items)]}


# ───────────────────────── 직무 페이지 ─────────────────────────

def job_faq(j: dict, by_id: dict):
    """페이지에 그대로 보이는 Q&A (FAQ 구조화 데이터와 같은 내용) — AI 검색이 답을 바로 집어가도록 질문-답 형태로."""
    name = j["name"]
    trans = [by_id[t]["name"] for t in j.get("transitions", []) if t in by_id]
    qa = [
        (f"{name}는 어떤 일을 하나요?", f"{j['tagline']}. {j['summary']}"),
        (f"{name} 신입 연봉은 어느 정도인가요?", f"신입 {rng(j['salary']['junior'])}만원, 미들(3~7년) {rng(j['salary']['mid'])}만원, 시니어 {rng(j['salary']['senior'])}만원 수준으로 추정합니다(세전 기본급, 산업·기업 규모·인센티브에 따라 달라집니다)."),
        (f"비전공자도 {name}로 갈 수 있나요?", {"open": "가능합니다. 전공을 거의 보지 않는 직무입니다. ", "prep": "준비하면 가능합니다. ", "req": "쉽지는 않습니다. 관련 전공이 사실상 필요합니다. "}[(j.get("mj") or {}).get("lv", "open" if j.get("nonmajorOk") else "req")] + j["entry"]["nonmajor"]),
        (f"{name}에서 옮겨갈 수 있는 직무는 무엇인가요?", (", ".join(trans) + " 쪽으로 이동하는 경우가 많습니다. " if trans else "") + j["entry"]["switch"]),
        (f"AI가 {name}에 미치는 영향은?", f"영향 {AI_LABEL.get(j['ai']['level'], '보통')}. {j['ai']['note']}"),
    ]
    return qa


def based_on(src: dict) -> str:
    """근거 문구. 0건인 쪽은 빼고 적는다 (2026-11-03: 초안 직무에 '인터뷰 0건 및'이 붙던 것)"""
    parts = []
    if src.get("count"):
        parts.append(f"취업조로 현직자 직무 인터뷰 {src['count']}건")
    if src.get("public"):
        parts.append(f"공개 현직자 자료 {src['public']}건")
    return " 및 ".join(parts)


SAL_MAX = 18000   # 연봉 막대 오른쪽 끝(만원). build.py 가 자료의 최댓값으로 다시 정한다 (2026-11-03)


def safe_url(u: str) -> str:
    """원문 주소의 공백·한글 등을 % 인코딩 (comento 주소에 공백이 그대로 있던 것)"""
    return urllib.parse.quote(u.strip(), safe=":/?#[]@!$&'()*+,;=%~")


def job_ld(base: str, j: dict, by_id: dict, meta: dict, group_name: str, updated: str, image: str = "") -> list:
    path = f"jobs/{j['id']}/"
    url = abs_url(base, path)
    evidence = (j["sources"].get("count", 0) or 0) + (j["sources"].get("public", 0) or 0)
    desc = f"{j['tagline']}. {j['summary']}"
    occupation = {
        "@context": "https://schema.org", "@type": "Occupation",
        "name": j["name"], "alternateName": j.get("en", ""),
        "description": desc,
        "occupationLocation": [{"@type": "Country", "name": "KR"}],
        "estimatedSalary": [{
            "@type": "MonetaryAmountDistribution", "name": "base", "currency": "KRW", "duration": "P1Y",
            "minValue": int(j["salary"]["junior"][0]) * 10000, "maxValue": int(j["salary"]["senior"][1]) * 10000,
            "median": int((j["salary"]["mid"][0] + j["salary"]["mid"][1]) / 2) * 10000,
        }],
        "skills": ", ".join(j["skills"]["hard"] + j["skills"]["soft"]),
        "responsibilities": " / ".join(j["tasks"]),
        "qualifications": j["entry"]["major"],
        "educationRequirements": j["entry"]["major"],
        "mainEntityOfPage": {"@type": "WebPage", "@id": url, "lastReviewed": updated},
    }
    article = {
        "@context": "https://schema.org", "@type": "Article",
        "@id": url + "#article", "headline": f"{j['name']} 직무 설명 — 하는 일·연봉·들어가는 길·현직자의 말",
        "description": desc, "inLanguage": "ko", "url": url,
        "image": image or abs_url(base, f"assets/og/{j['id']}.png"),
        "author": {"@type": "Person", "name": "조현빈", "url": abs_url(base, "zorro/")},
        "publisher": {"@type": "Organization", "name": "커리어프로젝트 주식회사", "logo": {"@type": "ImageObject", "url": abs_url(base, LOGO_SQ), "width": 512, "height": 512}},
        "datePublished": min(JOB_DATES.get(j["id"]) or updated, updated), "dateModified": updated,
        "about": {"@type": "Occupation", "name": j["name"]},
        "isBasedOn": based_on(j["sources"]) if evidence else "일반 직무 정보(초안)",
        "mainEntityOfPage": url,
    }
    faq = {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in job_faq(j, by_id)]}
    crumbs = breadcrumb_ld(base, [("직무 사전", JOBS_HOME), (group_name, f"{JOBS_HOME}?group={j['group']}"), (j["name"], path)])
    return [occupation, article, faq, crumbs]


def client_sal_html(j: dict) -> str:
    """취업조로 이직자 연봉 (template.html 의 clientSal() 와 같은 모양)"""
    c = j.get("clientSal")
    if not c:
        return ""
    rows = "".join(f'<li><span>{e(b)}</span><b>{x["p50"]:,}만원</b><small>{x["n"]}명</small></li>' for b, x in (c.get("byYears") or {}).items())
    return (f'<div class="csal"><div class="csal-h">취업조로 이직자 연봉 <small>{e(c["groupName"])} 직군 {c["n"]}명 · 이직 직전</small></div>'
            f'<p>중앙 <b>{c["p50"]:,}만원</b> · 보통 {c["p25"]:,}~{c["p75"]:,}만원</p>' + (f'<ul>{rows}</ul>' if rows else '') +
            '<p class="note">취업조로 경력이직 컨설팅 고객의 실제 연봉 집계(성과급 포함 총액, 올해 기준 환산). 같은 직군 묶음이라 직무마다 차이가 있습니다.</p></div>')


def co_links_html(j: dict, root: str = "../../") -> str:
    """'이 직무, 회사로 보기' 묶음 안쪽: 잘 알려진 회사 최대 5곳(연봉 페이지로) + 연봉 연구소·회사 판단 링크 하나씩.
    회사 자료(job_links.json)가 없으면 링크 두 개만 나온다."""
    cos = (CO_LINKS.get(j["id"]) or [])[:5]
    pills = "".join(f'<a class="btn-link" href="{root}{e(c["u"])}">{e(c["n"])}' + (f' <small>{e(c["a"])}</small>' if c.get("a") else "") + "</a>" for c in cos)
    more = (f'<a class="btn-link go" href="{root}salary/">연봉 연구소 →</a>'
            f'<a class="btn-link go" href="{root}company/">이 회사 갈까? 판정 →</a>')
    return f'<div class="trans colinks">{pills}{more}</div>'


def major_dd(j: dict) -> str:
    """숫자 박스 '전공' 칸: 무관 / 우대 / 필수 + 관련 전공 + 석사 표시 (template.html 의 majorDd() 와 같은 모양)"""
    m = j.get("mj") or {}
    lv = m.get("lv", "open")
    h = f'<span class="mjv {lv}">{e(m.get("box", "무관"))}</span>' + (f' <span class="mjd">{e(m["deg"])}</span>' if m.get("deg") else "")
    if m.get("names"):
        h += f'<small class="mjn">{e(m["names"])}</small>'
    return h


def render_job_body(j: dict, by_id: dict, group_name: str, updated: str, base: str) -> str:
    """상세 패널(template.html 의 detail())과 같은 구성을 서버에서 그린다. 클래스는 template.html CSS 를 그대로 쓴다."""
    def li(arr, cls=""):
        return f'<ul class="list {cls}">' + "".join(f"<li>{e(s)}</li>" for s in arr) + "</ul>"

    def tags(arr, cls=""):
        return f'<ul class="tags {cls}">' + "".join(f"<li>{e(s)}</li>" for s in arr) + "</ul>"

    def sec(title, body, hint=""):
        k = next((a for a, b in JNAV if title.startswith(b) or (a == "s-cover" and title.endswith("자소서 이렇게"))), "")   # 12-26 바로가기 단추가 갈 곳
        return f'<section class="sec"{f' id="{k}"' if k else ""}><div class="sec-h"><span class="ic"></span><h2>{e(title)}</h2>' + (f'<span class="hint">{e(hint)}</span>' if hint else "") + f"</div>{body}</section>"

    JNAV = [("s-task", "하는 일"), ("s-real", "현직자가 말하는 현실"), ("s-skill", "필요한 역량"), ("s-in", "들어가는 길"), ("s-pay", "연봉대"), ("s-cover", "\0"), ("s-iv", "면접에서 꼭 묻는 것")]
    SAL_MIN = 2500

    def pct(v):
        return f"{(v - SAL_MIN) / (SAL_MAX - SAL_MIN) * 100:.1f}"

    def bar(r):
        return f'<div class="bar"><i style="left:{pct(r[0])}%;width:{(r[1] - r[0]) / (SAL_MAX - SAL_MIN) * 100:.1f}%"></i></div>'

    src_n = j["sources"].get("count", 0) or 0
    pub_n = j["sources"].get("public", 0) or 0
    ev = src_n + pub_n
    h = []
    par = by_id.get(j.get("parent") or "")
    h.append(f'<nav class="crumbs" aria-label="경로"><a href="../">직무 사전</a> › <a href="../?group={e(j["group"])}">{e(group_name)}</a> › '
             + (f'<a href="../{e(par["id"])}/">{e(par["name"])}</a> › ' if par else "") + f'<span>{e(j["name"])}</span></nav>')
    _m = re.match(r"^(.*?)\s*\(([^()]+)\)\s*$", j["name"])
    _nm = f'{e(_m.group(1))}<span class="paren">{e(_m.group(2))}</span>' if _m else e(j["name"])
    h.append(f'<h1 class="name">{_nm}</h1><p class="en">{e(j.get("en", ""))}</p>')
    h.append(f'<p class="tagline">{e(j["tagline"])}</p>')
    # GEO: 첫 문단은 "정의" 문장으로 시작해 AI 요약이 바로 집어가게
    h.append(f'<p class="summary"><b>{e(j["name"])}</b>는 {e(j["tagline"])}입니다. {e(j["summary"])}</p>')
    h.append('<dl class="quick">'
             f'<div><dt>신입 연봉대</dt><dd class="num">{rng(j["salary"]["junior"])}만원</dd></div>'
             f'<div><dt>전공</dt><dd>{major_dd(j)}</dd></div>'
             f'<div><dt>AI 영향</dt><dd>{AI_LABEL.get(j["ai"]["level"], "보통")}</dd></div>'
             f'<div><dt>근거 자료</dt><dd>{str(ev) + "건" if ev else "초안"}</dd></div></dl>')
    h.append('<p class="fit-link"><a href="../../fit/">나에게 맞는지 1분 진단 →</a><span>학력·전공·성향으로 맞는 직무를 골라 드려요</span></p>')
    h.append("<!--JNAV-->")
    if par:
        h.append(f'<p class="parent-link">{e(par["name"])}의 세부 직무 <a href="../{e(par["id"])}/">전체 개요 보기 →</a></p>')
    kids = [k for k in j.get("children", []) if k in by_id]
    if kids:
        h.append(sec("세부 직무로 더 깊게", '<div class="trans">' + "".join(f'<a class="btn-link" href="../{k}/">{e(by_id[k]["name"])} →</a>' for k in kids) + "</div>", "채용공고가 따로 뜨는 단위"))
    if j.get("dayInLife"):
        h.append(f'<div class="day"><b>하루는 이렇게 흘러갑니다</b>{e(j["dayInLife"])}</div>')
    h.append(sec("하는 일", li(j["tasks"])))
    if j.get("byIndustry"):
        h.append(sec("산업별로 이렇게 달라요", '<div class="indgrid">' + "".join(
            f'<div><h3>{e(r.get("label") or r["ind"])}</h3><dl class="indpane">'
            f'<div><dt>주로 만나는 고객</dt><dd>{e(r["customer"])}</dd></div>'
            f'<div><dt>입사 전 준비</dt><dd>{e(r["prep"])}</dd></div>'
            f'<div class="full"><dt>이 산업에서는</dt><dd>{e(r["work"])}</dd></div>'
            f'<div class="full"><dt>자주 쓰는 말</dt><dd>{e(" · ".join(r.get("keywords", [])))}</dd></div>'
            f'<p class="basis">근거: 이 산업 현직자 인터뷰 {r.get("basis", 0)}건</p></dl></div>' for r in j["byIndustry"]) + "</div>", "같은 직무, 다른 산업"))
    ex = j.get("extra") or {}
    if ex.get("bySize"):   # 2026-12-10 회사 규모별 차이 (template.html sizeHtml 과 같은 모양)
        bs = ex["bySize"]
        h.append(sec("회사 규모별로 이렇게 달라요", '<div class="size-grid">' + "".join(
            f'<div><b>{lab}</b>{e(bs[k])}</div>' for k, lab in (("large", "대기업"), ("affiliate", "계열사"), ("mid", "중견·중소"), ("foreign", "외국계")) if bs.get(k)) + "</div>", "같은 직무, 다른 회사"))
    if j.get("realities"):
        h.append(sec("현직자가 말하는 현실", li(j["realities"], "mark")))
    if j.get("voices"):
        vs = "".join(
            f'<blockquote>{e(v["quote"])}<cite>{e(v.get("who") or "현직자")}'
            + ('<span class="badge gray">공개 인터뷰</span>' if v.get("source") == "public" else '<span class="badge soft">취업조로 인터뷰</span>')
            + "</cite></blockquote>" for v in j["voices"])
        h.append(sec("현직자의 말", f'<div class="voices">{vs}</div>'))
    h.append(sec("필요한 역량", skill_icons.render(j)))   # 2026-12-30 아이콘 카드
    if j.get("terms"):
        h.append(sec(f"필수 용어 TOP {len(j['terms'])}", '<ol class="terms">' + "".join(
            f'<li><div class="tt"><b>{e(t["t"])}</b>' + (f'<span class="te">{e(t["e"])}</span>' if t.get("e") else "") + f'</div><p>{e(t["s"])}</p></li>' for t in j["terms"]) + '</ol>', "5년 차 현직자가 실무에서 쓰는 말"))
    h.append(sec("들어가는 길", '<div class="entry">'
                 f'<div><span class="k">관련 전공·신입</span><span class="v">{e(j["entry"]["major"])}</span></div>'
                 f'<div><span class="k">비전공{"<span class=\"ok\">전공 무관</span>" if j.get("nonmajorOk") else ""}</span><span class="v">{e(j["entry"]["nonmajor"])}' + (f'<br><b>준비할 것</b> {e(j["mj"]["prep"])}' if (j.get("mj") or {}).get("prep") else "") + '</span></div>'
                 f'<div><span class="k">경력 전환</span><span class="v">{e(j["entry"]["switch"])}</span></div></div>'))
    h.append(sec("커리어 패스", '<ol class="path">' + "".join(f'<li><div class="stage">{e(p["stage"])}</div><div class="desc">{e(p["desc"])}</div></li>' for p in j["path"]) + "</ol>"))
    s = j["salary"]
    h.append(sec("연봉대", '<div class="sal">'
                 f'<div class="sal-row"><span class="k">신입</span>{bar(s["junior"])}<span class="v">{rng(s["junior"])}</span></div>'
                 f'<div class="sal-row"><span class="k">미들</span>{bar(s["mid"])}<span class="v">{rng(s["mid"])}</span></div>'
                 f'<div class="sal-row"><span class="k">시니어</span>{bar(s["senior"])}<span class="v">{rng(s["senior"])}</span></div>'
                 f'<div class="sal-axis"><span></span><div><span style="left:{pct(5000)}%">5,000</span><span style="left:{pct(10000)}%">10,000</span><span style="left:{pct(15000)}%">15,000</span></div><span></span></div>'
                 '</div><p class="note">단위 만원, 세전 기본급 기준 추정치. 산업·기업 규모·인센티브에 따라 범위를 벗어나는 경우가 흔합니다.</p>' + client_sal_html(j), "만원 · 추정"))
    trans = [t for t in j.get("transitions", []) if t in by_id]
    if trans:
        h.append(sec("옮겨갈 수 있는 직무", '<ul class="trans tr-cmp">' + "".join(
            f'<li><a class="btn-link" href="../{t}/">{e(by_id[t]["name"])} →</a><a class="cmp-link" href="../../compare/?a={e(j["id"])}&amp;b={e(t)}" aria-label="{e(j["name"])}와 {e(by_id[t]["name"])} 비교">비교</a></li>' for t in trans) + "</ul>"))
    c = j.get("cover")
    if c:   # 2026-11-17 이 직무 자소서 칸 (template.html coverHtml 과 같은 모양)
        h.append(sec(f"{j['name']} 자소서 이렇게",
                     f'<p class="cov-core">인사팀이 먼저 보는 것: <mark>{e(c["core"])}</mark></p><ol class="cov-list">'
                     + "".join(f'<li><b>{e(x["c"])}</b><p class="why">{e(x["why"])}</p><div><div class="src">' + "".join(f"<span>{e(s)}</span>" for s in x["src"]) + f'</div><p class="q">넣을 문항: {e(x["q"])}</p></div></li>' for x in c["comps"])
                     + f'</ol><div class="cov-two"><div><h4>지원동기</h4><p>{e(c["motive"]["view"])}</p><p>{e(c["motive"]["tip"])}</p></div>'
                     + '<div><h4>이건 피하세요</h4><ul>' + "".join(f"<li>{e(a)}</li>" for a in c["avoid"]) + '</ul></div></div>'
                     + ('' if ex.get("career") else f'<p class="cov-career"><b>경력 이직이라면</b> {e(c["career"])}</p>')
                     + f'<a class="more" href="../../apply/#{e(j["id"])}">내 경험을 이 역량에 맞추는 건 1:1 상담에서 →</a>',
                     "역량 하나 = 경험 하나 = 문항 하나"))
    if ex.get("career"):   # 2026-12-10 경력 이직 가이드 (template.html careerHtml 과 같은 모양)
        cr = ex["career"]
        h.append(sec("경력 이직 가이드",
                     f'<p class="car-top"><b>{e(cr.get("years", ""))}</b>{e(cr.get("demand", ""))}</p>'
                     f'<div class="car-row"><span class="k">헤드헌터가 찾는 말</span><div>{tags(cr.get("keywords", []))}</div></div>'
                     '<div class="car-row"><span class="k">경력기술서 숫자</span><ul class="nums">' + "".join(f"<li>{e(n)}</li>" for n in cr.get("numbers", [])) + '</ul></div>'
                     + (f'<div class="car-row"><span class="k">한 줄 팁</span><p>{e(c["career"])}</p></div>' if c and c.get("career") else "")
                     + '<a class="more" href="../../interview/#career">경력 이직 면접 질문 보기 →</a>', "3~10년 차 환승 이직"))
    iq3 = ""
    if j.get("iq3"):   # 2026-12-12 그 직무 단골 질문 3개 미리 보기 (질문마다 면접관 의도 칩)
        iq3 = '<div class="iq3"><b class="iq3-h">이 직무 단골 질문</b><ol>' + "".join(
            f'<li><p>{e(q["q"])}' + (' <span class="iq3-car">경력</span>' if q.get("c") else '') + '</p><ul class="iq3-i">' + "".join(f"<li>{e(c)}</li>" for c in q.get("i", [])) + '</ul></li>' for q in j["iq3"]) + '</ol></div>'
    h.append(sec("면접에서 꼭 묻는 것", li(j["interview"], "mark") + iq3 + f'<a class="more" href="../../interview/#j-{e(j["id"])}">이 직무 단골 면접 질문 전체 보기 →</a>'))
    if j.get("prep"):
        h.append(sec("현직자가 권하는 준비", li(j["prep"])))
    h.append(sec("이런 분에게 맞습니다", li(j["fit"])))
    h.append(sec("AI가 이 직무를 바꾸는 방식", f'<div class="ai-box"><span class="lvl l{j["ai"]["level"]}">{AI_LABEL.get(j["ai"]["level"], "보통")}</span><p>{e(j["ai"]["note"])}</p></div>'))
    h.append(sec("도움이 되는 자격·학습", tags(j["certs"], "big")))
    # 자주 묻는 질문 (FAQ 구조화 데이터와 동일 내용)
    faq = "".join(f'<details class="faq"><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in job_faq(j, by_id))
    h.append(sec("자주 묻는 질문", f'<div class="faqs">{faq}</div>'))
    if [i for i in j.get("ind", []) if i in IND_NAMES]:
        h.append(sec("이 직무가 있는 산업", '<div class="trans">' + "".join(
            f'<a class="btn-link" href="../../industry/{e(i)}/">{e(IND_NAMES[i])} →</a>' for i in j["ind"] if i in IND_NAMES) + "</div>", "산업별 직무 지도"))
    # 2026-11-11: 직무 → 연봉·회사 판단으로 넘어가는 길 (본문에 링크가 하나도 없었다)
    h.append(sec("이 직무, 회사로 보기", co_links_html(j), "회사별 평균 연봉" if CO_LINKS.get(j["id"]) else ""))
    inds = (j["sources"].get("industries") or [])[:12]
    ws = j.get("webSources") or []
    if j.get("news"):
        items = "".join(f'<li><a href="{e(n["url"])}" target="_blank" rel="noopener nofollow"><span class="d">{e(n["date"][5:].replace("-", "."))} · {e(n["source"])}</span><b>{e(n["title"])}</b>' + (f'<span class="w">{e(n["why"])}</span>' if n.get("why") else "") + '</a></li>' for n in j["news"])
        h.append(sec(j.get("newsLabel") or ("이 직무 관련 최근 뉴스" if not j.get("newsGroup") else f"{group_name} 직군 최근 뉴스"), f'<ul class="newsbox">{items}</ul><a class="more" href="../../news/">커리어브리핑 전체 보기 →</a>', "취업조로 커리어브리핑"))
    src = '<div class="src"><b>근거 자료</b> '
    if src_n:
        src += f'취업조로 현직자 직무 인터뷰 {src_n}건 ({e(j["sources"].get("years", "2020~2026"))})'
    if src_n and pub_n:
        src += " + "
    if pub_n:
        src += f"공개 현직자 인터뷰·직무 자료 {pub_n}건"
    if not ev:
        src += "현직자 자료 수집 전 초안입니다. 검수 후 보강 예정."
    if inds:
        src += f'<br><b>인터뷰 현직자 업종</b> {e(", ".join(inds))}'
    if ws:
        src += "<ul>" + "".join((f'<li><a href="{e(safe_url(w["url"]))}" target="_blank" rel="noopener nofollow">{e(w["title"])}</a></li>' if w.get("url") else f'<li>{e(w["title"])}</li>') for w in ws[:8]) + "</ul>"   # 2026-12-12 회사명이 든 주소는 빼고 제목만
    src += f'<br><span class="upd">작성 취업조로(조현빈) · 최종 수정 {e(updated)}</span></div>'
    h.append(src)
    h.append('<div class="cta"><h2>이 직무로 취업·이직을 고민 중이라면</h2><p>지금 경력에서 이 직무로 가는 가장 빠른 경로를 취업조로 컨설턴트가 1:1로 정리해 드립니다.</p>'
             f'<div class="cta-row"><a class="btn ghost" href="../#{e(j["id"])}">직무 사전에서 다른 직무 보기</a><a class="btn primary" href="../../apply/#{e(j["id"])}">무료 상담 신청하기 ⚡</a></div></div>')
    out = "\n".join(h)
    lab = {"s-task": "하는 일", "s-real": "현실", "s-skill": "역량", "s-in": "들어가는 길", "s-pay": "연봉", "s-cover": "자소서", "s-iv": "면접"}
    nav = "".join(f'<a href="#{k}">{v}</a>' for k, v in lab.items() if f'id="{k}"' in out)
    return out.replace("<!--JNAV-->", f'<nav class="jnav" aria-label="칸 바로가기">{nav}</nav>', 1)


JOB_PAGE_CSS = """
/* 직무 개별 페이지: 상세 패널 CSS 를 그대로 쓰고 문서 흐름으로만 바꾼다 */
.jobpage { max-width: 860px; margin: 0 auto; padding: 28px 20px 10px; }
.jobpage .crumbs { font-size: 13px; color: var(--muted); margin-bottom: 18px; }
.jobpage .crumbs a { text-decoration: none; } .jobpage .crumbs a:hover { color: var(--brass); }
.jobpage h1.name { font-family: var(--display); font-size: clamp(34px, 5vw, 56px); line-height: 1.05; letter-spacing: -.05em; color: var(--black); }
.jobpage .en { font-size: 13.5px; margin-top: 4px; color: var(--muted); }
.jobpage .tagline { font-size: 17px; color: var(--black); margin-top: 14px; font-weight: 700; line-height: 1.5; }
.jobpage .summary { margin-top: 10px; color: var(--fg-soft); max-width: 70ch; }
.jobpage .sec-h h2 { font-family: var(--display); font-size: 20px; font-weight: 900; letter-spacing: -.03em; }
.jobpage .sec-h .ic { display: none; }
.jobpage .trans .btn-link { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 7px 12px; border: 1px solid var(--line-strong); border-radius: 999px; font-size: 13.5px; color: var(--black); background: var(--surface); text-decoration: none; }
.jobpage .trans .btn-link:hover { border-color: var(--fill); background: var(--fill); color: var(--fillfg); }
/* 2026-11-03: 옮겨갈 직무마다 '비교' 링크, 진단 바로가기 */
.jobpage .tr-cmp li { display: inline-flex; align-items: center; gap: 4px; }
.jobpage .tr-cmp .cmp-link { font-size: 12.5px; font-weight: 700; color: var(--ink-soft); padding: 10px 8px; text-decoration: underline; text-underline-offset: 3px; }
.jobpage .tr-cmp .cmp-link:hover { color: var(--ink); }
.jobpage .fit-link { margin-top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 13px; color: var(--muted); }
.jobpage .fit-link a { display: inline-flex; align-items: center; min-height: 40px; padding: 7px 14px; border-radius: 999px; background: var(--acc); color: var(--acc-ink); font-weight: 800; font-size: 13.5px; text-decoration: none; }
.jobpage .fit-link a:hover { background: var(--ink); color: var(--paper); }
.jobpage .faqs { display: grid; gap: 8px; }
.jobpage .faq { border: 1px solid var(--line); border-radius: 10px; background: var(--surface); padding: 0 14px; }
.jobpage .faq summary { cursor: pointer; padding: 12px 0; font-weight: 700; color: var(--black); font-size: 14.5px; list-style: none; }
.jobpage .faq summary::-webkit-details-marker { display: none; }
.jobpage .faq summary::before { content: "Q. "; color: var(--brass); }
.jobpage .faq p { padding: 0 0 14px; color: var(--fg-soft); font-size: 14px; line-height: 1.7; }
.jobpage .src .upd { color: var(--muted); }
.jobpage .cta h2 { font-size: 19px; color: inherit; font-family: var(--font); }
.jobpage .terms { counter-reset: tm; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
.jobpage .terms li { counter-increment: tm; position: relative; padding: 14px 16px 14px 46px; border: 1px solid var(--line); border-radius: 12px; }
.jobpage .terms li::before { content: counter(tm, decimal-leading-zero); position: absolute; left: 14px; top: 14px; font-family: var(--display); font-weight: 900; font-size: 14px; color: var(--ink); }
.jobpage .terms .tt b { font-family: var(--display); font-size: 16px; font-weight: 900; color: var(--ink); background: linear-gradient(transparent 62%, var(--mark) 62%); }
.jobpage .terms .te { display: block; font-size: 12px; color: var(--muted); margin-top: 2px; }
.jobpage .terms p { margin: 6px 0 0; font-size: 13.5px; line-height: 1.6; color: var(--fg-soft); }
/* 2026-11-11 이 직무, 회사로 보기: 회사 알약 + 연봉 연구소·회사 판단 (라임 알약 둘) */
.jobpage .colinks .btn-link small { font-size: 12px; font-weight: 500; color: var(--muted); }
.jobpage .colinks .btn-link.go { background: var(--acc); border-color: var(--acc); color: var(--acc-ink); font-weight: 800; }
.jobpage .colinks .btn-link.go:hover { background: var(--fill); border-color: var(--fill); color: var(--fillfg); }
.jobpage .colinks .btn-link:hover small { color: inherit; }
"""


# ───────────────────────── 공유 이미지 ─────────────────────────

FONT_DIRS = [Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "Windows" / "Fonts", Path("C:/Windows/Fonts"), ASSETS / "fonts"]   # assets/fonts: 로고 글자용 Black Han Sans (OFL, 저장소에 둠)


FONT_FALLBACK = {"GmarketSansBold.otf": "SCDream6.otf", "GmarketSansMedium.otf": "SCDream5.otf", "GmarketSansLight.otf": "SCDream3.otf"}   # 12-20: 새 PC 에 G마켓 산스가 없어 에스코어 드림으로 대신 (G마켓 산스를 깔면 그쪽을 먼저 씀)


def _font(name: str, size: int):
    from PIL import ImageFont
    for n in (name, FONT_FALLBACK.get(name)):
        for d in FONT_DIRS:
            if n and (d / n).exists():
                return ImageFont.truetype(str(d / n), size)
    return None


def fonts_available() -> bool:
    return all(_font(n, 10) for n in ("GmarketSansBold.otf", "GmarketSansMedium.otf", "GmarketSansLight.otf", "NanumBarunGothic.ttf"))


def _wrap(d, text, font, maxw, n=2):
    """띄어쓰기 기준으로 maxw 안에 들어가게 n줄까지 나눈다 (넘치면 마지막 줄 말줄임). 줄바꿈 문자는 그 자리에서 줄을 바꾼다."""
    lines = []
    for para in text.split(chr(10)):
        cur = ""
        for w in para.split(" "):
            t = (cur + " " + w).strip()
            if d.textlength(t, font=font) <= maxw or not cur:
                cur = t
            else:
                lines.append(cur); cur = w
        lines.append(cur)
    if len(lines) > n:
        lines = lines[:n]
        while d.textlength(lines[-1] + "…", font=font) > maxw and len(lines[-1]) > 1:
            lines[-1] = lines[-1][:-1]
        lines[-1] += "…"
    return lines


HUB_ART = [("회사 판단", "3.9만", "곳"), ("연봉", "5.2만", "곳"), ("직무", "136", "개"), ("투잡", "150", "개")]   # 입구 공유 그림의 네 칸 (build.py 가 지금 숫자로 바꾼다)


def brand_mark(h: int, fg=(255, 255, 255), ring=None, text: str = "", white_badge: bool = False):
    """사이트 표시 한 벌: CI 의 가면 네모(jobzorro_logo.png 왼쪽) + 오른쪽으로 기울인 굵은 글자 '취업이직연구소'. 높이 h 의 투명 바탕 그림(RGBA).
    상단 로고(assets/brand/lab_logo.png)와 모든 공유 그림 왼쪽 위가 이 함수 하나를 쓴다 → 로고를 바꿀 때 여기만 고치면 둘 다 바뀐다.
    fg: 글자 색, ring: 네모 테두리 색(어두운 바탕에서 검은 네모가 묻히지 않게, 없으면 안 그림)
    white_badge: 검은 바탕용 — 네모를 흰색으로 칠하고 가면 자리는 뚫어 바탕색이 비치게 (취업조로 CI 의 어두운 화면용 로고와 같은 방식)"""
    import math
    from PIL import Image, ImageDraw
    text = text or SITE_NAME
    S = 3   # 크게 그린 뒤 줄여 가장자리를 매끈하게
    H = h * S
    logo = Image.open(ASSETS / "jobzorro_logo.png").convert("RGBA")
    badge = logo.crop((15, 9, 78, 72)).resize((H, H), Image.LANCZOS)
    mask = Image.new("L", (H, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, H - 1, H - 1], radius=int(H * 10 / 44), fill=255)
    if white_badge:   # 흰 네모 + 가면 모양으로 뚫린 구멍 (원본의 밝기를 뒤집어 투명도로 쓴다)
        from PIL import ImageChops, ImageOps
        hole = ImageChops.multiply(mask, ImageOps.invert(badge.convert("L")))
        badge = Image.new("RGBA", (H, H), (255, 255, 255, 255))
        mask = hole
    badge.putalpha(mask)
    f = _font("BlackHanSans-Regular.ttf", int(H * 31 / 44)) or _font("GmarketSansBold.otf", int(H * 27 / 44))
    tmp = ImageDraw.Draw(Image.new("L", (10, 10)))
    x0, y0, x1, y1 = tmp.textbbox((0, 0), text, font=f)
    k = math.tan(math.radians(9))
    tw, pad = x1 - x0, int(H * k) + 4
    txt = Image.new("L", (tw + pad * 2, H), 0)
    ImageDraw.Draw(txt).text((pad - x0, (H - (y1 - y0)) / 2 - y0), text, font=f, fill=255)
    txt = txt.transform(txt.size, Image.AFFINE, (1, k, -k * H / 2, 0, 1, 0), Image.BICUBIC)   # 가운데 높이를 축으로 -9도 기울임
    bx = txt.getbbox() or (0, 0, txt.width, H)
    txt = txt.crop((bx[0], 0, bx[2], H))
    r = max(S, int(H * 1.5 / 44)) if ring else 0
    gap = int(H * 9 / 44)
    out = Image.new("RGBA", (r + H + r + gap + txt.width + S, H + r * 2), (0, 0, 0, 0))
    if ring:
        ImageDraw.Draw(out).rounded_rectangle([0, 0, H + r * 2 - 1, H + r * 2 - 1], radius=int(H * 10 / 44) + r, fill=tuple(ring) + (255,))
    out.paste(badge, (r, r), badge)
    out.paste(Image.new("RGBA", txt.size, tuple(fg) + (255,)), (r + H + r + gap, r), txt)
    return out.resize((round(out.width / S), round(out.height / S)), Image.LANCZOS)


def brand_logo(out: Path, h: int = 96, dark: bool = False) -> bool:
    """상단 메뉴 로고 그림(투명 바탕)을 만든다. dark=False: 밝은 화면용(검은 네모·검은 글자), dark=True: 검은 화면용(흰 네모·흰 글자).
    글꼴이 없으면 만들지 않는다(저장소의 기존 파일 사용)."""
    if not (_font("BlackHanSans-Regular.ttf", 10) or _font("GmarketSansBold.otf", 10)):
        return False
    out.parent.mkdir(parents=True, exist_ok=True)
    (brand_mark(h, fg=(255, 255, 255), white_badge=True) if dark else brand_mark(h, fg=(11, 11, 11))).save(out, optimize=True)
    return True


def _art(im, d, kind, ACC, INK, font=_font):
    """공유 이미지 오른쪽 그림 (페이지마다 다르게, 2026-10-27 사용자: 카톡 미리보기를 각자 다르게)."""
    from PIL import Image, ImageDraw
    PAPER, GRAY, DIM = (255, 255, 255), (70, 70, 70), (38, 38, 38)
    x0, x1, y0, y1 = 730, 1130, 110, 470
    if kind == "hub":         # 연구소 입구: 문 네 개(회사·연봉·직무·뉴스)와 지금 숫자. 숫자는 build.py 가 HUB_ART 에 넣는다
        f_n = font("GmarketSansBold.otf", 46); f_l = font("GmarketSansMedium.otf", 22)
        tw, th, g = 192, 168, 16
        for i, (lb, num, unit) in enumerate(HUB_ART[:4]):
            tx, ty = x0 + 10 + (i % 2) * (tw + g), y0 + 4 + (i // 2) * (th + g)
            on = i == 0
            d.rounded_rectangle([tx, ty, tx + tw, ty + th], radius=18, fill=ACC if on else (26, 26, 26), outline=None if on else (55, 55, 55), width=0 if on else 2)
            d.text((tx + 22, ty + 22), lb, font=f_l, fill=INK if on else (170, 170, 170))
            d.text((tx + 20, ty + 76), num, font=f_n, fill=INK if on else PAPER)
            d.text((tx + 24 + d.textlength(num, font=f_n), ty + 98), unit, font=f_l, fill=INK if on else (170, 170, 170))
    elif kind == "guide":     # 투잡 도감의 월수입 계산기
        d.rounded_rectangle((x0 + 54, y0, x1 - 54, y1), radius=28, fill=(26, 26, 26), outline=GRAY, width=3)
        d.rounded_rectangle((x0 + 78, y0 + 24, x1 - 78, y0 + 106), radius=14, fill=ACC)
        d.text((x0 + 200, y0 + 65), "월수입", font=font("GmarketSansBold.otf", 36), anchor="mm", fill=INK)
        for i in range(9):
            x, y = x0 + 78 + i % 3 * 86, y0 + 126 + i // 3 * 74
            d.rounded_rectangle((x, y, x + 72, y + 60), radius=12, fill=ACC if i == 8 else GRAY)
            if i == 8:
                for z in (22, 36):
                    d.rectangle((x + 18, y + z, x + 54, y + z + 5), fill=INK)
    elif kind == "guide-ai":  # 작업 메모를 표로 정리하는 사례
        d.rounded_rectangle((x0, y0 + 10, x1 - 72, y1 - 132), radius=22, fill=DIM, outline=GRAY, width=2)
        for i, w in enumerate((236, 150, 210, 112)):
            y = y0 + 42 + 38 * i
            d.rounded_rectangle((x0 + 26, y, x0 + 26 + w, y + 14), radius=6, fill=PAPER if not i else GRAY)
        d.rounded_rectangle((x0 + 90, y0 + 125, x1, y1), radius=20, fill=ACC)
        for i in range(4):
            for x, w in ((x0 + 112, 166), (x0 + 288, 90)):
                y = y0 + 147 + i * 50
                d.rounded_rectangle((x, y, x + w, y + 40), radius=6, fill=INK if not i else PAPER)
    elif kind == "twojob":    # 12-20 투잡 연구소 곧 만나요: COMING(속 빈 글자) SOON + 오픈 날짜
        cx0, cy0, cx1, cy1 = x0 + 10, y0 + 30, x1, y1 - 20
        d.rounded_rectangle([cx0 + 12, cy0 + 12, cx1 + 12, cy1 + 12], radius=26, fill=ACC)
        d.rounded_rectangle([cx0, cy0, cx1, cy1], radius=26, fill=(20, 20, 20), outline=PAPER, width=3)
        f_c = _font("GmarketSansBold.otf", 74)
        d.text((cx0 + 34, cy0 + 40), "COMING", font=f_c, fill=(20, 20, 20), stroke_width=3, stroke_fill=PAPER)
        d.text((cx0 + 34, cy0 + 122), "SOON", font=f_c, fill=PAPER)
        f_p = _font("GmarketSansBold.otf", 26); pill = "2027.01.27 OPEN"
        pw = d.textlength(pill, font=f_p)
        d.rounded_rectangle([cx0 + 34, cy1 - 78, cx0 + 34 + pw + 40, cy1 - 32], radius=23, fill=ACC)
        d.text((cx0 + 54, cy1 - 68), pill, font=f_p, fill=INK)
    elif kind == "community":  # 12-20 커뮤니티: 말풍선 셋 (묻고 답하기)
        f_b = _font("GmarketSansBold.otf", 30)
        bubbles = [((x0 + 20, y0 + 20, x0 + 330, y0 + 120), "이직 언제 하죠?", (38, 38, 38), PAPER, "l"),
                   ((x0 + 90, y0 + 150, x1 - 10, y0 + 250), "환승이 정답!", ACC, INK, "r"),
                   ((x0 + 20, y0 + 280, x0 + 350, y0 + 380), "투잡 뭐부터?", (38, 38, 38), PAPER, "l")]
        for (bx0, by0, bx1, by1), t, fill, fg, side in bubbles:
            d.rounded_rectangle([bx0, by0, bx1, by1], radius=30, fill=fill)
            tx = bx0 + 40 if side == "l" else bx1 - 40
            d.polygon([(tx, by1 - 2), (tx + (24 if side == "l" else -24), by1 - 2), (tx + (4 if side == "l" else -4), by1 + 26)], fill=fill)
            d.text(((bx0 + bx1) / 2 - d.textlength(t, font=f_b) / 2, (by0 + by1) / 2 - 18), t, font=f_b, fill=fg)
    elif kind == "salary":    # 직급별 연봉 막대: 사원 → 부장, 마지막만 형광
        labels, hs = ["사원", "대리", "과장", "차장", "부장"], [0.34, 0.5, 0.66, 0.82, 1.0]
        bw, gap, base = 58, 22, y1 - 34
        f = _font("GmarketSansMedium.otf", 22)
        for i, (lb, h) in enumerate(zip(labels, hs)):
            bx = x0 + 20 + i * (bw + gap); top = base - int(h * (base - y0 - 40))
            d.rounded_rectangle([bx, top, bx + bw, base], radius=8, fill=ACC if i == 4 else GRAY)
            d.text((bx + bw / 2 - d.textlength(lb, font=f) / 2, base + 10), lb, font=f, fill=(160, 160, 160))
        fb = _font("GmarketSansBold.otf", 30)
        d.text((x0 + 20 + 4 * (bw + gap) + bw / 2 - d.textlength("₩", font=fb) / 2, y0 + 2), "₩", font=fb, fill=ACC)
    elif kind == "company":   # 판정 버튼 세 개: 내 상황 기준
        f_t = _font("GmarketSansMedium.otf", 22); f_p = _font("GmarketSansBold.otf", 40)
        d.text((x0 + 10, y0 + 6), "내 상황 기준 판정", font=f_t, fill=(160, 160, 160))
        pills = [("가세요", ACC, INK, None), ("조건 보고 가세요", None, PAPER, GRAY), ("다시 생각해요", None, (150, 150, 150), DIM)]
        y = y0 + 52
        for txt, fill, fg, line in pills:
            w = d.textlength(txt, font=f_p) + 70
            d.rounded_rectangle([x0 + 10, y, x0 + 10 + w, y + 84], radius=42, fill=fill, outline=line, width=3 if line else 0)
            d.text((x0 + 45, y + 20), txt, font=f_p, fill=fg)
            y += 104
        # 체크 표시
        d.line([(x0 + 10 + d.textlength("가세요", font=f_p) + 90, y0 + 94), (x0 + 10 + d.textlength("가세요", font=f_p) + 108, y0 + 112), (x0 + 10 + d.textlength("가세요", font=f_p) + 140, y0 + 72)], fill=ACC, width=8, joint="curve")
    elif kind == "news":      # 신문 한 장: 제목 줄 + 본문 줄 + TODAY
        d.rounded_rectangle([x0 + 10, y0, x1, y1], radius=18, fill=(26, 26, 26), outline=(55, 55, 55), width=2)
        f_t = _font("GmarketSansBold.otf", 24)
        d.text((x0 + 40, y0 + 30), "TODAY", font=f_t, fill=ACC)
        d.rectangle([x0 + 40, y0 + 74, x1 - 40, y0 + 104], fill=PAPER)
        d.rectangle([x0 + 40, y0 + 116, x1 - 120, y0 + 146], fill=PAPER)
        for i in range(4):
            yy = y0 + 168 + i * 30
            d.rectangle([x0 + 40, yy, (x1 - 40) if i % 3 else (x1 - 100), yy + 12], fill=GRAY)
        d.rounded_rectangle([x0 + 40, y1 - 66, x0 + 210, y1 - 28], radius=19, fill=ACC)
        d.text((x0 + 58, y1 - 58), "Zorro의 한마디", font=_font("GmarketSansMedium.otf", 20), fill=INK)
    elif kind == "zorro":     # 합격자 숫자
        f_n = _font("GmarketSansBold.otf", 112); f_l = _font("GmarketSansMedium.otf", 30)
        d.text((x0 + 10, y0 + 40), "이직 합격", font=f_l, fill=(160, 160, 160))
        d.text((x0 + 4, y0 + 90), "750+", font=f_n, fill=ACC)
        d.text((x0 + 10, y0 + 250), "신입 합격 350+ · 16년 차", font=f_l, fill=PAPER)
        d.rectangle([x0 + 10, y0 + 300, x0 + 90, y0 + 306], fill=ACC)
    elif kind == "play":      # 어디가 더 많이 줄까?: 회사 카드 두 장 VS + 오늘의 도전 순위
        f_t = _font("GmarketSansMedium.otf", 22); f_q = _font("GmarketSansBold.otf", 72); f_v = _font("GmarketSansBold.otf", 30)
        d.text((x0 + 10, y0 + 2), "어디가 더 많이 줄까?", font=f_t, fill=(160, 160, 160))
        cw, ct, cb = 165, y0 + 44, y0 + 250
        for i, (fill, fg, line) in enumerate([((26, 26, 26), PAPER, (55, 55, 55)), (ACC, INK, None)]):
            cx = x0 + 10 + i * (cw + 50)
            d.rounded_rectangle([cx, ct, cx + cw, cb], radius=18, fill=fill, outline=line, width=2 if line else 0)
            q = "?" if i == 0 else "₩"
            d.text((cx + cw / 2 - d.textlength(q, font=f_q) / 2, ct + 62), q, font=f_q, fill=fg)
        d.text((x0 + 10 + cw + 25 - d.textlength("VS", font=f_v) / 2, (ct + cb) / 2 - 16), "VS", font=f_v, fill=ACC)
        # 오늘의 도전 순위 세 줄 (1위만 형광)
        f_r = _font("GmarketSansMedium.otf", 22)
        for i, (rk, w) in enumerate([("1", 0.92), ("2", 0.74), ("3", 0.58)]):
            yy = cb + 22 + i * 34
            d.text((x0 + 12, yy - 2), rk, font=f_r, fill=ACC if i == 0 else (160, 160, 160))
            d.rounded_rectangle([x0 + 44, yy + 4, x0 + 44 + int(w * 330), yy + 18], radius=7, fill=ACC if i == 0 else GRAY)
    # 2026-10-28 사용자: 직무 비교·직무 진단·면접 질문·개인정보 페이지도 전용 공유 그림
    elif kind == "compare":   # 직무 카드 두 장을 나란히: 항목 줄 + VS
        f_t = _font("GmarketSansMedium.otf", 22); f_h = _font("GmarketSansBold.otf", 30); f_v = _font("GmarketSansBold.otf", 30)
        d.text((x0 + 10, y0 + 2), "두 직무를 나란히", font=f_t, fill=(160, 160, 160))
        cw, ct, cb = 170, y0 + 44, y1 - 10
        for i, (fill, fg, line, nm) in enumerate([((26, 26, 26), PAPER, (55, 55, 55), "직무 A"), (ACC, INK, None, "직무 B")]):
            cx = x0 + 10 + i * (cw + 50)
            d.rounded_rectangle([cx, ct, cx + cw, cb], radius=18, fill=fill, outline=line, width=2 if line else 0)
            d.text((cx + 22, ct + 22), nm, font=f_h, fill=fg)
            for k, w in enumerate((0.8, 0.6, 0.72, 0.5)):   # 연봉대·역량·들어가는 길·커리어 패스 줄
                yy = ct + 86 + k * 52
                d.rounded_rectangle([cx + 22, yy, cx + 22 + int(w * (cw - 44)), yy + 14], radius=7, fill=GRAY if i == 0 else INK)
        d.text((x0 + 10 + cw + 25 - d.textlength("VS", font=f_v) / 2, (ct + cb) / 2 - 16), "VS", font=f_v, fill=ACC)
    elif kind == "fit":       # 질문 하나 + 보기 세 개, 하나에 체크 → 결과 '직무 3개'
        f_t = _font("GmarketSansMedium.otf", 22); f_o = _font("GmarketSansBold.otf", 30)
        d.text((x0 + 10, y0 + 2), "Q1 · 최종 학력은?", font=f_t, fill=(160, 160, 160))
        y = y0 + 44
        for i, txt in enumerate(("학사", "석사", "박사")):
            on = i == 0
            d.rounded_rectangle([x0 + 10, y, x1 - 20, y + 70], radius=16, fill=ACC if on else (26, 26, 26), outline=None if on else (55, 55, 55), width=0 if on else 2)
            d.text((x0 + 36, y + 18), txt, font=f_o, fill=INK if on else PAPER)
            if on:
                cx = x1 - 70
                d.line([(cx, y + 36), (cx + 14, y + 50), (cx + 38, y + 22)], fill=INK, width=7, joint="curve")
            y += 86
        d.text((x0 + 10, y + 8), "→ 지금 갈 수 있는 직무 3개", font=f_t, fill=ACC)
    elif kind == "interview": # 면접관 질문 말풍선 + 내 답 말풍선 + 의도
        f_q = _font("GmarketSansBold.otf", 28); f_s = _font("GmarketSansMedium.otf", 22)
        d.rounded_rectangle([x0 + 10, y0 + 10, x1 - 60, y0 + 120], radius=22, fill=(26, 26, 26), outline=(55, 55, 55), width=2)
        d.polygon([(x0 + 50, y0 + 118), (x0 + 50, y0 + 150), (x0 + 84, y0 + 118)], fill=(26, 26, 26))
        d.text((x0 + 38, y0 + 30), "Q.", font=f_q, fill=ACC)
        d.text((x0 + 84, y0 + 32), "1분 자기소개 해 보세요", font=f_s, fill=PAPER)
        d.text((x0 + 84, y0 + 70), "왜 우리 회사인가요?", font=f_s, fill=(160, 160, 160))
        d.rounded_rectangle([x0 + 70, y0 + 172, x1 - 10, y0 + 272], radius=22, fill=ACC)
        d.polygon([(x1 - 52, y0 + 270), (x1 - 52, y0 + 302), (x1 - 86, y0 + 270)], fill=ACC)
        d.text((x0 + 98, y0 + 192), "A.", font=f_q, fill=INK)
        for k, w in enumerate((0.78, 0.56)):
            d.rounded_rectangle([x0 + 146, y0 + 200 + k * 34, x0 + 146 + int(w * 260), y0 + 214 + k * 34], radius=7, fill=INK)
        d.text((x0 + 10, y1 - 34), "면접관이 확인하려는 의도까지", font=f_s, fill=(160, 160, 160))
    elif kind == "privacy":   # 방패 + 자물쇠: 수집 항목·보유 기간
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        d.polygon([(cx, y0 + 10), (cx + 150, y0 + 60), (cx + 140, cy + 60), (cx, y1 - 10), (cx - 140, cy + 60), (cx - 150, y0 + 60)], fill=(26, 26, 26), outline=(55, 55, 55))
        d.rounded_rectangle([cx - 56, cy - 10, cx + 56, cy + 80], radius=14, fill=ACC)
        d.arc([cx - 38, cy - 66, cx + 38, cy + 10], 180, 360, fill=ACC, width=12)
        d.ellipse([cx - 10, cy + 22, cx + 10, cy + 42], fill=INK)
        d.rectangle([cx - 4, cy + 36, cx + 4, cy + 60], fill=INK)


def _guide_lines(d, text, font, face, size, width):
    """한 줄이 길면 단어 사이에서 두 줄의 폭을 맞춘다. 제목과 질문은 생략하지 않는다."""
    breaks = [i for i, ch in enumerate(text) if ch == " "]
    for px in range(size, 21, -2):
        f = font(face, px)
        if d.textlength(text, font=f) <= width:
            return f, [text]
        if breaks:
            mid = min(breaks, key=lambda i: abs(d.textlength(text[:i], font=f) - d.textlength(text[i + 1:], font=f)))
            lines = [text[:mid], text[mid + 1:]]
            if max(d.textlength(line, font=f) for line in lines) <= width:
                return f, lines
    raise ValueError(f"투잡 공유 이미지 문구가 너무 깁니다. {text}")


def og_image(out: Path | BytesIO, title: str, subtitle: str = "", kicker: str = "직무 사전", light: str = "채용공고엔 안 나오는", accent=None, bg=None, art: str = "", foot: str = "", *, bundled_font=False, guide_detail=False) -> bool:
    """1200x630 공유 이미지. 먹색 바탕, 왼쪽 위에 '취업이직연구소' 표시(brand_mark) + 그 옆에 메뉴 이름(kicker), 얇은 머리글 + 굵은 헤드라인, 오른쪽에 조로 마스크 워터마크.
    2026-11-11: 모든 그림 왼쪽 위에 같은 사이트 표시, 아래 왼쪽에는 한 줄 소개(foot 로 바꿀 수 있음).
    art 를 주면 마스크 대신 오른쪽에 그 페이지 그림(_art)을 그리고 글은 왼쪽 절반에 두 줄까지 접는다.
    글꼴이 없으면 False를 돌려준다. 도감과 입구는 bundled_font=True로 저장소의 한글 글꼴을 쓸 수 있다."""
    from PIL import Image, ImageDraw
    # 도감·입구는 CI에서도 편수와 원고 제목에 맞게 그린다.
    available = fonts_available()
    if not available and not bundled_font:
        return False

    def font(name, size):
        return _font(name if available else "BlackHanSans-Regular.ttf", size)

    def line(x, y, text, face, color):
        d.text((x, y), text, font=face, fill=color)
        # 저장소의 Black Han Sans에는 가운뎃점이 빠져 있다. 글꼴이 비운 자리에 점을 그린다.
        if guide_detail and "·" in text and not face.getmask("·").getbbox():
            radius = face.size * 0.07
            top, bottom = face.getbbox("가")[1::2]
            cy = y + (top + bottom) / 2
            for dot in re.finditer("·", text):
                cx = x + d.textlength(text[:dot.start()], font=face) + d.textlength("·", font=face) / 2
                d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=color)

    W, H = 1200, 630
    INK, PAPER, BRASS, SOFT, MUTED = (bg or (11, 11, 11)), (255, 255, 255), (accent or (198, 255, 61)), (205, 205, 205), (150, 150, 150)
    im = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(im)
    # 워터마크: 조로 마스크 마크를 크게, 아주 옅게
    logo = Image.open(ASSETS / "jobzorro_logo.png").convert("RGBA")
    mark = logo.crop((15, 9, 78, 72)).resize((520, 520), Image.LANCZOS)
    # 마크는 검정 사각 + 흰 마스크. 먹색 바탕 위에 그대로 아주 옅게 올리면 사각은 사라지고 마스크 윤곽만 남는다
    # 흰 마스크 획만 남기고(밝은 픽셀만) 옅게 올린다 → 사각 배경 없이 마스크 윤곽만
    lum = mark.convert("L").point(lambda v: 255 if v > 140 else 0)
    al = mark.split()[3]
    from PIL import ImageChops
    ghost_a = ImageChops.multiply(lum, al).point(lambda v: int(v * 0.22))
    ghost = Image.merge("RGBA", tuple(Image.new("L", mark.size, c) for c in BRASS) + (ghost_a,))
    if not art:
        im.paste(ghost, (W - 560, H - 540), ghost)
    else:
        _art(im, d, art, BRASS, INK, font)
    # 위 황동 바
    d.rectangle([0, 0, W, 10], fill=BRASS)
    # 사이트 표시(가면 네모 + 취업이직연구소) + 메뉴 이름
    bm = brand_mark(52, fg=PAPER, ring=PAPER)
    im.paste(bm, (78, 50), bm)
    if kicker:
        f_k = font("GmarketSansMedium.otf", 26)
        kx = 78 + bm.width + 18
        d.rectangle([kx, 64, kx + 2, 92], fill=(90, 90, 90))
        d.text((kx + 20, 65), kicker, font=f_k, fill=BRASS)
    # 얇은 머리글
    y = 142
    maxw = 600 if art else 1040
    if light:
        f_l = font("GmarketSansLight.otf", 44 if art else 48)
        for ln in (_wrap(d, light, f_l, maxw, 1) if art else [light]):
            line(78, y, ln, f_l, SOFT)
        y += 66 if art else 70
    # 굵은 헤드라인 (너비에 맞춰 축소, 2줄까지)
    size = 92
    if art:   # 왼쪽 절반: 두 줄까지 접고, 긴 줄이 maxw 에 들어가는 크기로
        size = 76
        while size > 40:
            f_b = font("GmarketSansBold.otf", size)
            lines = _wrap(d, title, f_b, maxw, 2)
            if all(d.textlength(l, font=f_b) <= maxw for l in lines) and not lines[-1].endswith("…"):
                break
            size -= 4
        for ln in lines:
            d.text((78, y), ln, font=f_b, fill=PAPER)
            y += size + 12
        if subtitle:
            f_s = font("NanumBarunGothic.ttf", 26)
            for i, ln in enumerate(_wrap(d, subtitle, f_s, maxw, 2)):
                d.text((80, y + 14 + i * 36), ln, font=f_s, fill=MUTED)
        subtitle = ""
        title = ""
    if guide_detail:
        f_b, lines = _guide_lines(d, title, font, "GmarketSansBold.otf", 88, 1040)
        for ln in lines:
            line(78, y, ln, f_b, PAPER)
            y += f_b.size + 10
        f_s, lines = _guide_lines(d, subtitle, font, "NanumBarunGothic.ttf", 32, 1000)
        for i, ln in enumerate(lines):
            line(80, y + 12 + i * 42, ln, f_s, SOFT)
        title = subtitle = ""
    while size > 40 and title:
        f_b = font("GmarketSansBold.otf", size)
        if d.textlength(title, font=f_b) <= 1040:
            break
        size -= 4
    lines = [title] if title else []
    if title and d.textlength(title, font=f_b) > 1040:   # 그래도 넘치면 2줄로
        cut = max(title.rfind(" ", 0, len(title) // 2 + 4), len(title) // 2)
        lines = [title[:cut].strip(), title[cut:].strip()]
    for ln in lines:
        d.text((78, y), ln, font=f_b, fill=PAPER)
        y += size + 16
    # 도감은 한 문장을 단어 단위로 줄바꿈한다.
    if subtitle and bundled_font:
        f_s = font("NanumBarunGothic.ttf", 28)
        for i, ln in enumerate(_wrap(d, subtitle, f_s, 1000, 2)):
            d.text((80, y + 14 + i * 39), ln, font=f_s, fill=SOFT)
    elif subtitle:
        f_s = font("NanumBarunGothic.ttf", 28)
        sub = subtitle if d.textlength(subtitle, font=f_s) <= 1000 else subtitle[:int(len(subtitle) * 1000 / d.textlength(subtitle, font=f_s)) - 1] + "…"
        d.text((80, y + 14), sub, font=f_s, fill=MUTED)
    # 아래: 한 줄 소개 + 주소
    f_u = font("GmarketSansMedium.otf", 26)
    d.text((80, H - 60 - 34), foot or TAGLINE, font=f_u, fill=SOFT)
    d.text((W - 80 - d.textlength("job.jobzorro.kr", font=f_u), H - 60 - 34), "job.jobzorro.kr", font=f_u, fill=BRASS)
    if isinstance(out, Path):
        out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, format="PNG", optimize=True)
    return True


# ───────────────────────── sitemap / robots / llms.txt ─────────────────────────

def render_industry_page(ind: dict, jobs, gname: dict, groups) -> str:
    """산업 허브 /industry/<id>/ 본문. 이 산업 전용 직무 → 이 산업에서 달라지는 점(byIndustry) → 직군별 직무 목록 순서."""
    iid = ind["id"]
    mine = [j for j in jobs if iid in j.get("ind", [])]
    only = [j for j in mine if j.get("industryOnly") == iid]
    diffs = [(j, r) for j in mine for r in j.get("byIndustry", []) if r.get("ind") == iid]

    def card(j):
        return (f'<a class="indcard" href="../../jobs/{e(j["id"])}/"><b>{e(j["name"])}</b><span>{e(j["tagline"])}</span>'
                f'<small>{e(gname.get(j["group"], ""))} · 신입 {rng(j["salary"]["junior"])}만원</small></a>')

    h = [f'<nav class="crumbs" aria-label="경로"><a href="../../jobs/">직무 사전</a> › <a href="../">산업별 직무</a> › <span>{e(ind["name"])}</span></nav>',
         f'<h1 class="name">{e(ind["name"])} 산업 직무 지도</h1><p class="en">{e(ind["desc"])}</p>',
         f'<p class="summary"><b>{e(ind["name"])}</b> 산업에서 일하는 직무 {len(mine)}개를 모았습니다. '
         + (f'이 산업에만 있는 직무 {len(only)}개, ' if only else "")
         + (f'같은 직무라도 이 산업에서는 어떻게 다른지 {len(diffs)}가지를 현직자 인터뷰로 정리했습니다.' if diffs else '직무를 누르면 하는 일·연봉·들어가는 길을 볼 수 있습니다.')
         + '</p>',
         f'<p class="parent-link"><a href="../../jobs/?ind={e(iid)}">목록에서 이 산업만 걸러 보기 →</a>'
         f'<a href="../../salary/{"list/" if HAS_LIST["salary"] else ""}">{"연봉 회사 목록" if HAS_LIST["salary"] else "연봉 연구소"} →</a>'
         f'<a href="../../company/{"list/" if HAS_LIST["company"] else ""}">{"회사 판단 목록" if HAS_LIST["company"] else "회사 판단"} →</a></p>']
    if only:
        h.append(f'<section class="sec"><div class="sec-h"><span class="ic"></span><h2>이 산업에만 있는 직무</h2></div><div class="indcards">{"".join(card(j) for j in only)}</div></section>')
    if diffs:
        h.append('<section class="sec"><div class="sec-h"><span class="ic"></span><h2>같은 직무, 이 산업에서는 이렇게 다릅니다</h2><span class="hint">현직자 인터뷰 기준</span></div><div class="indgrid">' + "".join(
            f'<div><h3><a href="../../jobs/{e(j["id"])}/">{e(j["name"])}</a> · {e(r.get("label") or ind["name"])}</h3><dl class="indpane">'
            f'<div><dt>주로 만나는 고객</dt><dd>{e(r["customer"])}</dd></div><div><dt>입사 전 준비</dt><dd>{e(r["prep"])}</dd></div>'
            f'<div class="full"><dt>이 산업에서는</dt><dd>{e(r["work"])}</dd></div>'
            f'<p class="basis">근거: 이 산업 현직자 인터뷰 {r.get("basis", 0)}건</p></dl></div>' for j, r in diffs) + '</div></section>')
    rest = [j for j in mine if j not in only]
    for g in groups:
        gj = [j for j in rest if j["group"] == g["id"]]
        if gj:
            h.append(f'<section class="sec"><div class="sec-h"><span class="ic"></span><h2>{e(g["name"])}</h2><span class="hint">{len(gj)}개</span></div><div class="indcards">{"".join(card(j) for j in gj)}</div></section>')
    others = [i for i in IND_NAMES if i != iid]
    h.append('<section class="sec"><div class="sec-h"><span class="ic"></span><h2>다른 산업 보기</h2></div><div class="trans">'
             + "".join(f'<a class="btn-link" href="../{e(i)}/">{e(IND_NAMES[i])}</a>' for i in others) + '</div></section>')
    return "".join(h)


def render_industry_index(inds, jobs) -> str:
    """산업 허브 목록 /industry/"""
    h = ['<nav class="crumbs" aria-label="경로"><a href="../jobs/">직무 사전</a> › <span>산업별 직무</span></nav>',
         '<h1 class="name">산업별 직무 지도</h1><p class="en">같은 직무도 산업에 따라 하는 일이 달라집니다</p>',
         f'<p class="summary">산업 {len(inds)}개마다 어떤 직무가 있는지, 그 산업에만 있는 직무는 무엇인지 모았습니다.</p><div class="indcards">']
    for i in inds:
        mine = [j for j in jobs if i["id"] in j.get("ind", [])]
        only = [j["name"] for j in mine if j.get("industryOnly") == i["id"]]
        h.append(f'<a class="indcard" href="{e(i["id"])}/"><b>{e(i["name"])}</b><span>{e(i["desc"])}</span>'
                 f'<small>직무 {len(mine)}개' + (f' · 전용 {e(", ".join(only[:3]))}' + (" 외" if len(only) > 3 else "") if only else "") + '</small></a>')
    h.append('</div>')
    return "".join(h)


def sitemap_section(path: str) -> str:
    """sitemap 묶음 이름: 직무·회사·연봉·뉴스는 따로, 나머지(홈·산업·면접·도구 등)는 pages"""
    top = path.split("/", 1)[0]
    return {"jobs": "jobs", "company": "company", "salary": "salary", "news": "news"}.get(top, "pages")


def write_sitemap(out_dir: Path, base: str, entries) -> list:
    """entries: [(path, lastmod, changefreq, priority)]
    2026-11-03: sitemap.xml 은 색인(sitemapindex)이 되고, 실제 주소는 sitemap-<묶음>.xml 에 나눠 쓴다
    (서치 콘솔에 제출한 주소 sitemap.xml 은 그대로). 묶음별 lastmod 는 그 묶음에서 가장 최근 날짜."""
    groups = {}
    for ent in entries:
        groups.setdefault(sitemap_section(ent[0]), []).append(ent)
    for old in out_dir.glob("sitemap-*.xml"):
        old.unlink()
    idx = []
    for name in ("pages", "jobs", "news", "company", "salary"):
        ents = groups.get(name)
        if not ents:
            continue
        body = "".join(
            f"<url><loc>{e(abs_url(base, p))}</loc><lastmod>{lm}</lastmod><changefreq>{cf}</changefreq><priority>{pr}</priority></url>\n"
            for p, lm, cf, pr in ents)
        fn = f"sitemap-{name}.xml"
        (out_dir / fn).write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "</urlset>\n", encoding="utf-8")
        idx.append((fn, max(lm for _, lm, _, _ in ents), len(ents)))
    (out_dir / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<sitemap><loc>{e(abs_url(base, fn))}</loc><lastmod>{lm}</lastmod></sitemap>\n" for fn, lm, _ in idx)
        + "</sitemapindex>\n", encoding="utf-8")
    return idx


def write_robots(out_dir: Path, base: str) -> None:
    bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai", "PerplexityBot", "Google-Extended", "Googlebot", "Bingbot", "Yeti", "Daum", "NaverBot"]
    # 2026-11-03: 봇 이름을 따로 적은 묶음은 '*' 묶음 규칙을 읽지 않으므로 묶음마다 /admin/ 막기를 같이 적는다
    txt = "# " + SITE_NAME + " (취업조로) — 검색엔진과 AI 검색(생성형 엔진) 모두 허용\nUser-agent: *\nAllow: /\nDisallow: /admin/\n\n" + "".join(f"User-agent: {b}\nAllow: /\nDisallow: /admin/\n\n" for b in bots)
    txt += f"Sitemap: {abs_url(base, 'sitemap.xml')}\n"
    (out_dir / "robots.txt").write_text(txt, encoding="utf-8")


def write_llms(out_dir: Path, base: str, jobs, groups, updated: str, n_docs: int = 0, inds=None, stamp: str = "", twojob=None) -> None:
    """stamp: 빌드한 날(한국 시간). 직무 자료 기준일(updated)과 따로 적는다 (2026-11-03)"""
    gname = {g["id"]: g["name"] for g in groups}
    n_pub = sum((j.get("sources") or {}).get("public", 0) for j in jobs)
    lines = [
        "# " + SITE_NAME + " (취업조로 · jobzorro)",
        "",
        "> " + TAGLINE + ". " + SITE_NAME + "(옛 이름 " + OLD_SITE_NAME + ")는 취업·이직 컨설턴트 취업조로(조현빈, 커리어프로젝트 주식회사 대표, 컨설팅 16년 차, 합격자 1,100명 이상)가 현직자 직무 인터뷰 " + f"{n_docs:,}건과 공개 현직자 자료 {n_pub:,}건을" + " 바탕으로 만든 한국 취업·이직 자료 사이트(직무 사전·연봉 연구소·회사 판단 연구소·취업뉴스). "
        "직무마다 하는 일·하루 일과·필요 역량·들어가는 길(전공/비전공/경력 전환)·커리어 패스·연봉대(추정)·옮겨갈 수 있는 직무·면접 질문·현직자의 말·AI 영향을 다룬다. 직무 설명에서 인터뷰한 개인은 특정하지 않는다. 회사 판단 연구소·연봉 연구소는 공개 자료(국민연금 가입 통계·DART 공시·평점)로 회사별 판정과 직급 연봉 추정을 보여 준다.",
        "",
        f"최종 수정: {stamp or updated} (직무 자료 기준일 {updated}). 언어: 한국어. 연봉은 만원 단위 세전 기본급 추정치.",
        "",
        "## 주요 페이지",
        f"- [{SITE_NAME} 첫 화면]({abs_url(base, '')}): 직무 사전·연봉 연구소·회사 판단 연구소·취업뉴스로 가는 입구",
        f"- [직무 사전]({abs_url(base, JOBS_HOME)}): 직군·트랙별로 직무를 고르고 상세를 본다",
        f"- [취업뉴스 · 커리어브리핑]({abs_url(base, 'news/')}): 매일 아침 고용·채용·이직·기업 뉴스를 선별하고 취업조로 관점의 한마디를 붙인다",
        f"- [지금 취업조로는?]({abs_url(base, 'zorro/')}): 취업·이직 컨설팅(취업조로) 안내. 컨설턴트 소개, 상황·직무를 고르면 어필 포인트 5개, 합격할 때까지 함께",   # 2026-12-29 홈페이지(아임웹) 이전: 컨설팅 안내는 이제 이 사이트에서
        f"  - [신입 과정]({abs_url(base, 'zorro/recruit-new/')}) · [중고신입 과정]({abs_url(base, 'zorro/recruit-old/')}) · [경력 이직 과정]({abs_url(base, 'zorro/turnover-change/')}) · [선퇴사자 과정]({abs_url(base, 'zorro/turnover-quit/')}): 과정별 고민·6회 커리큘럼·FAQ",
        f"  - [기업 서비스(오프보딩 컨설팅)]({abs_url(base, 'biz/')}): 퇴직 예정자 전직지원, 6주 커리큘럼, 패키지 3가지",
        f"- [무료 상담 신청]({abs_url(base, 'apply/')}): 신청서 하나로 접수. 과정·직무를 고른 채로 열 수 있다(?s=new|old|car|quit&job=직무id)",
        f"- [회사 판단 연구소]({abs_url(base, 'company/')}): '그 회사 가도 될까?' — 평점·직급별 연봉·5개년 재무·뉴스로 회사별 판정, 내 상황을 넣으면 나에게 맞춘 판정",
        f"- [연봉 연구소]({abs_url(base, 'salary/')}): 회사별 신입·사원~부장 직급 추정 연봉(국민연금·사업보고서 기반), 업계 순위, 이직 연봉 계산기",
        f"- [연봉 놀이터]({abs_url(base, 'play/')}): 연봉 자료로 하는 매일 게임과 오늘의 순위",
        f"- [1분 직무 진단]({abs_url(base, 'fit/')}): 학력·전공·성향으로 맞는 직무 추천",
        f"- [면접 질문]({abs_url(base, 'interview/')}): 공통 빈출 질문, 경력 이직 질문, 직무별 단골 질문(질문마다 면접관 의도)",
        f"- [산업별 직무 지도]({abs_url(base, 'industry/')}): 산업마다 어떤 직무가 있고 같은 직무가 산업에 따라 어떻게 다른지",
        "",
        "## 직무 페이지",
    ]
    for j in jobs:
        lines.append(f"- [{j['name']}]({abs_url(base, f'jobs/{j['id']}/')}): {gname.get(j['group'], '')} · {j['tagline']} · 신입 {rng(j['salary']['junior'])}만원")
    if twojob:
        guides, cases = twojob
        lines += ["", "## 투잡 도감", f"- [전체 도감]({abs_url(base, 'twojob/')})"]
        for slug, (meta, _) in guides.items():
            lines.append(f"- [{meta['title']}]({abs_url(base, f'twojob/{slug}/')})")
        lines += ["", "## AI 활용 사례", f"- [사례 모음]({abs_url(base, 'twojob/ai/')})"]
        for post in cases.values():
            lines.append(f"- [{post['title']}]({abs_url(base, post['url'].lstrip('/'))})")
    if inds:
        lines += ["", "## 산업별 직무 지도"]
        for i in inds:
            n = sum(1 for j in jobs if i["id"] in j.get("ind", []))
            lines.append(f"- [{i['name']}]({abs_url(base, f'industry/{i['id']}/')}): {i.get('desc', '')} · 직무 {n}개")
    lines += ["", "## 도구", f"- [직무 비교]({abs_url(base, 'compare/')}): 두 직무의 연봉·역량·경로를 나란히", f"- [1분 직무 진단]({abs_url(base, 'fit/')}): 학력·전공 계열·성향·원하는 것으로 바로 지원할 직무와 준비하면 열리는 직무 추천", f"- [직무별 면접 질문]({abs_url(base, 'interview/')})",
              "", "## 기타", f"- [개인정보처리방침]({abs_url(base, 'privacy/')})", f"- [sitemap]({abs_url(base, 'sitemap.xml')})"]
    (out_dir / "llms.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")


def verify_tags() -> str:
    """뉴스 페이지처럼 seo_head 를 안 쓰는 페이지용 소유 확인 태그."""
    out = []
    if VERIFY.get("google"):
        out.append(f'<meta name="google-site-verification" content="{e(VERIFY["google"])}">')
    if VERIFY.get("naver"):
        out.append(f'<meta name="naver-site-verification" content="{e(VERIFY["naver"])}">')
    return "".join(out)


def render_interview_body(j: dict, by_id: dict, group_name: str, updated: str) -> str:
    """직무별 면접 질문·준비법 페이지 본문 (/interview/<id>/)"""
    def li(arr, cls=""):
        return f'<ol class="iq {cls}">' + "".join(f"<li>{e(s)}</li>" for s in arr) + "</ol>"
    h = []
    h.append(f'<nav class="crumbs" aria-label="경로"><a href="../../jobs/">직무 사전</a> › <a href="../">면접 질문</a> › <span>{e(j["name"])}</span></nav>')
    h.append(f'<div class="kick">Interview · {e(group_name)}</div>')
    h.append(f'<h1 class="name">{e(j["name"])} 면접 질문과 준비법</h1>')
    h.append(f'<p class="summary"><b>{e(j["name"])}</b> 면접에서 현직자와 컨설턴트가 꼽은 단골 질문·평가 포인트와 준비 방법입니다. {e(j["tagline"])}을(를) 뽑는 자리라는 걸 기억하세요.</p>')
    h.append(f'<section class="sec"><div class="sec-h"><h2>면접에서 꼭 묻는 것</h2><span class="hint">{len(j["interview"])}개</span></div>{li(j["interview"], "mark")}</section>')
    if j.get("prep"):
        h.append(f'<section class="sec"><div class="sec-h"><h2>현직자가 권하는 준비</h2></div>{li(j["prep"])}</section>')
    if j.get("realities"):
        h.append(f'<section class="sec"><div class="sec-h"><h2>답변에 녹이면 좋은 현실 이해</h2><span class="hint">면접관은 이걸 아는지 봅니다</span></div>{li(j["realities"][:4])}</section>')
    h.append(f'<section class="sec"><div class="sec-h"><h2>이런 사람을 뽑습니다</h2></div>{li(j["fit"])}</section>')
    sk = j["skills"]
    h.append('<section class="sec"><div class="sec-h"><h2>답변에 쓸 역량 키워드</h2></div><ul class="tags big">' + "".join(f"<li>{e(x)}</li>" for x in sk["hard"] + sk["soft"]) + '</ul></section>')
    trans = [t for t in j.get("transitions", []) if t in by_id]
    if trans:
        h.append('<section class="sec"><div class="sec-h"><h2>같이 보면 좋은 직무 면접</h2></div><div class="trans">' + "".join(f'<a class="btn-link" href="../{t}/">{e(by_id[t]["name"])} 면접 →</a>' for t in trans) + '</div></section>')
    h.append(f'<p class="src">작성 취업조로(조현빈) · 근거 현직자 인터뷰 {j["sources"].get("count", 0)}건 + 공개 자료 {j["sources"].get("public", 0)}건 · 최종 수정 {e(updated)} · <a href="../../jobs/{e(j["id"])}/">{e(j["name"])} 직무 설명 전체 보기 →</a></p>')
    h.append(f'<div class="cta"><h2>면접 스크립트, 혼자 만들기 어렵다면</h2><p>지원 회사에 맞춘 면접 스크립트를 취업조로 컨설턴트가 1:1로 같이 만듭니다.</p><div class="cta-row"><a class="btn ghost" href="../../jobs/{e(j["id"])}/">직무 설명 보기</a><a class="btn primary" href="../../apply/#{e(j["id"])}">무료 상담 신청하기 ⚡</a></div></div>')
    return "\n".join(h)


def render_interview_index(jobs, groups) -> str:
    gname = {g["id"]: g["name"] for g in groups}
    by_g = {}
    for j in jobs:
        by_g.setdefault(j["group"], []).append(j)
    h = ['<nav class="crumbs" aria-label="경로"><a href="../jobs/">직무 사전</a> › <span>면접 질문</span></nav>',
         '<div class="kick">Interview · 직무별 면접 질문</div>',
         f'<h1 class="name">직무별 면접 질문 {len(jobs)}개 직무</h1>',
         '<p class="summary">현직자 인터뷰에서 나온 직무별 단골 면접 질문, 평가 포인트, 준비 방법을 모았습니다. 지원할 직무를 골라 보세요.</p>']
    for g in groups:
        js = by_g.get(g["id"])
        if not js:
            continue
        h.append(f'<section class="sec"><div class="sec-h"><h2>{e(g["name"])}</h2><span class="hint">{len(js)}개</span></div><div class="trans">' +
                 "".join(f'<a class="btn-link" href="{e(j["id"])}/">{e(j["name"])} <small>{len(j["interview"])}문항</small></a>' for j in js) + '</div></section>')
    return "\n".join(h)


INTERVIEW_CSS = """
.jobpage .kick { font-family: var(--display); font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); margin-bottom: 10px; }
.jobpage ol.iq { counter-reset: q; display: grid; gap: 0; border-top: 1px solid var(--ink); }
.jobpage ol.iq li { counter-increment: q; position: relative; padding: 14px 0 14px 44px; border-bottom: 1px solid var(--line); color: var(--fg-soft); line-height: 1.65; font-size: 15px; }
.jobpage ol.iq li::before { content: counter(q, decimal-leading-zero); position: absolute; left: 0; top: 14px; font-family: var(--display); font-weight: 900; font-size: 15px; color: var(--ink); }
.jobpage ol.iq.mark li::before { color: var(--ink); background: linear-gradient(transparent 60%, var(--mark) 60%); }
.jobpage .trans small { color: var(--muted); margin-left: 4px; font-size: 12px; }
.jobpage .src a { color: var(--ink); }
"""


GLOSS_CSS = """
.gl { border-bottom: 1px dotted var(--muted); cursor: help; position: relative; }
.gl:hover, .gl:focus { border-bottom-color: var(--ink); outline: none; }
.gl-tip { position: fixed; z-index: 60; max-width: 300px; padding: 10px 12px; border-radius: 10px; background: var(--inkbg); color: var(--inkfg); font-size: 13px; line-height: 1.55; box-shadow: 0 10px 30px rgba(0,0,0,.25); pointer-events: none; }
.gl-tip b { display: block; font-size: 12px; letter-spacing: .02em; margin-bottom: 3px; color: var(--acc); }
.gl-tip a { pointer-events: auto; }
"""

# 본문 텍스트에서 용어를 찾아 점선 밑줄 + 툴팁. 한 묶음(섹션) 안에서는 같은 용어를 처음 한 번만 표시
GLOSS_JS = r"""<script>
(function () {
  var el = document.getElementById('gloss-data'); if (!el) return;
  var G = JSON.parse(el.textContent), LIST = [];
  G.forEach(function (t) { [t.t].concat(t.a || []).forEach(function (w) { LIST.push({ w: w, t: t }); }); });
  LIST.sort(function (a, b) { return b.w.length - a.w.length; });
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var RE = new RegExp(LIST.map(function (x) { return esc(x.w); }).join('|'), 'g');
  var BY = {}; LIST.forEach(function (x) { BY[x.w] = x.t; });
  function ascii(w) { return /^[A-Za-z0-9&\/+. -]+$/.test(w); }
  function okBoundary(text, i, w) {
    if (!ascii(w)) return true;
    var a = text.charAt(i - 1), b = text.charAt(i + w.length);
    return !/[A-Za-z0-9]/.test(a) && !/[A-Za-z0-9]/.test(b);
  }
  var SKIP = /^(A|BUTTON|SCRIPT|STYLE|ABBR|H1|H2|H3|INPUT|TEXTAREA|SELECT)$/;
  function wrap(root) {
    var sections = root.querySelectorAll('.sec, .summary, .day, .tagline, .quick');
    (sections.length ? sections : [root]).forEach(function (sec) {
      var seen = {}, walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null), nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        for (var p = n.parentNode; p && p !== sec; p = p.parentNode) if (SKIP.test(p.nodeName) || (p.classList && p.classList.contains('gl'))) return;
        var text = n.nodeValue, m, last = 0, frag = null; RE.lastIndex = 0;
        while ((m = RE.exec(text))) {
          var t = BY[m[0]]; if (!t || seen[t.t] || !okBoundary(text, m.index, m[0])) continue;
          seen[t.t] = 1; frag = frag || document.createDocumentFragment();
          frag.appendChild(document.createTextNode(text.slice(last, m.index)));
          var ab = document.createElement('abbr'); ab.className = 'gl'; ab.tabIndex = 0; ab.textContent = m[0];
          ab.setAttribute('data-t', t.t); ab.setAttribute('data-s', t.s); if (t.e) ab.setAttribute('data-e', t.e);
          frag.appendChild(ab); last = m.index + m[0].length;
        }
        if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); n.parentNode.replaceChild(frag, n); }
      });
    });
  }
  var tip = null;
  function show(ab) {
    hide(); tip = document.createElement('div'); tip.className = 'gl-tip';
    var b = document.createElement('b'); b.textContent = ab.getAttribute('data-t') + (ab.getAttribute('data-e') ? ' · ' + ab.getAttribute('data-e') : '');
    tip.appendChild(b); tip.appendChild(document.createTextNode(ab.getAttribute('data-s'))); document.body.appendChild(tip);
    var r = ab.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var x = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), y = r.bottom + 8; if (y + h > window.innerHeight - 8) y = r.top - h - 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hide() { if (tip) { tip.remove(); tip = null; } }
  document.addEventListener('mouseover', function (e) { var a = e.target.closest && e.target.closest('.gl'); if (a) show(a); });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('.gl')) hide(); });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('gl')) show(e.target); });
  document.addEventListener('focusout', hide);
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.gl'); if (a) { e.stopPropagation(); show(a); } else hide(); }, true);
  window.addEventListener('scroll', hide, { passive: true });
  window.glossify = wrap;
  var d = document.querySelector('.jobpage .d-body'); if (d) wrap(d);
  var db = document.getElementById('dBody');
  if (db) new MutationObserver(function () { if (db.querySelector('.sec') && !db.getAttribute('data-gl')) { db.setAttribute('data-gl', '1'); wrap(db); } }).observe(db, { childList: true });
})();
</script>"""


def gloss_compact(gl: dict, job_id: str = None) -> list:
    out = []
    for t in gl["terms"]:
        if job_id and job_id not in t.get("jobs", []):
            continue
        out.append({"t": t["term"], "a": t.get("aliases", []), "s": t["short"], "e": t.get("en", "")})
    return out


def render_glossary(gl: dict, by_id: dict, gname: dict) -> str:
    import unicodedata
    def key(t):
        w = t["term"]; c = w[0]
        if "가" <= c <= "힣":
            cho = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[(ord(c) - 0xAC00) // 588]
            cho = {"ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ"}.get(cho, cho)
            return (0, cho, w)
        return (1, c.upper() if c.isalpha() else "#", w.upper())
    terms = sorted(gl["terms"], key=key)
    heads = []
    for t in terms:
        k = key(t)[1]
        if not heads or heads[-1][0] != k:
            heads.append((k, []))
        heads[-1][1].append(t)
    h = ['<nav class="crumbs" aria-label="경로"><a href="../jobs/">직무 사전</a> › <span>용어 사전</span></nav>',
         '<div class="kick">Glossary · 직무 용어 사전</div>',
         f'<h1 class="name">직무 용어 사전 {len(terms)}개</h1>',
         '<p class="summary">직무 설명과 현직자 인터뷰에 나오는 약어·업계 용어·채용 용어를 한 줄로 풀었습니다. 직무 설명 본문에서도 점선 밑줄이 그어진 단어에 마우스를 올리면 같은 풀이가 뜹니다.</p>',
         '<div class="gl-jump">' + "".join(f'<a href="#g-{e(k)}">{e(k)}</a>' for k, _ in heads) + '</div>']
    for k, ts in heads:
        h.append(f'<section class="sec gl-sec" id="g-{e(k)}"><div class="sec-h"><h2>{e(k)}</h2><span class="hint">{len(ts)}</span></div><dl class="gl-list">')
        for t in ts:
            jobs = [j for j in t.get("jobs", []) if j in by_id][:4]
            h.append(f'<div id="t-{e(t["term"])}"><dt>{e(t["term"])}' + (f' <span class="en">{e(t["en"])}</span>' if t.get("en") else "") +
                     (f' <span class="al">= {e(", ".join(t["aliases"]))}</span>' if t.get("aliases") else "") + f'</dt><dd>{e(t["short"])}' +
                     ('<span class="jl">' + "".join(f'<a href="../jobs/{e(j)}/">{e(by_id[j]["name"])}</a>' for j in jobs) + '</span>' if jobs else "") + '</dd></div>')
        h.append('</dl></section>')
    return "\n".join(h)


GLOSSARY_CSS = """
.gl-jump { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 20px; position: sticky; top: calc(54px + env(safe-area-inset-top,0px)); background: var(--paper); padding: 10px 0; z-index: 5; border-bottom: 1px solid var(--line); }
.gl-jump a { font-family: var(--display); font-weight: 700; font-size: 13px; min-width: 34px; text-align: center; padding: 6px 10px; border: 1px solid var(--line-strong); border-radius: 999px; text-decoration: none; color: var(--ink); }
.gl-jump a:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }
.gl-sec { scroll-margin-top: 120px; }
.gl-list { margin: 0; display: grid; border-top: 1px solid var(--ink); }
.gl-list > div { display: grid; grid-template-columns: 220px minmax(0,1fr); gap: 8px 20px; padding: 14px 0; border-bottom: 1px solid var(--line); scroll-margin-top: 120px; }
.gl-list dt { font-family: var(--display); font-weight: 900; font-size: 17px; letter-spacing: -.02em; color: var(--ink); }
.gl-list dt .en { display: block; font-size: 12px; font-weight: 700; letter-spacing: .04em; color: var(--muted); margin-top: 2px; }
.gl-list dt .al { display: block; font-family: var(--font); font-size: 12px; font-weight: 500; color: var(--muted); }
.gl-list dd { margin: 0; color: var(--fg-soft); line-height: 1.65; font-size: 14.5px; }
.gl-list .jl { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.gl-list .jl a { font-size: 12px; padding: 3px 9px; border-radius: 999px; border: 1px solid var(--line-strong); text-decoration: none; color: var(--ink-soft); }
.gl-list .jl a:hover { background: var(--ink); color: var(--paper); }
@media (max-width: 640px) { .gl-list > div { grid-template-columns: 1fr; } }
"""


def render_interview_all(common: dict, iq: dict, jobs, groups, lazy_ver: str = "") -> str:
    """면접 질문 한 페이지: 공통 TOP 10(큰 카드) → 11~20(한 줄씩) → 직군별·직무별 단골 질문 5개. 질문마다 의도 칩.
    2026-12-12 lazy_ver 를 주면 첫 직군만 그리고 나머지 직군은 빈 칸(data-lazy) — 고를 때 interview/g/<직군>.json 을 불러와 그린다 (페이지 404KB → 가볍게)."""
    def chips(arr):
        return '<ul class="intent">' + "".join(f"<li>{e(x)}</li>" for x in arr) + "</ul>"
    def stars(n):
        return f'<span class="freq" role="img" aria-label="빈출도 {n}/5" title="빈출도 {n}/5"><span aria-hidden="true">' + "●" * n + '<i>' + "●" * (5 - n) + '</i></span></span>' if n else ""
    top = common["top"]
    by_g = {}
    for j in jobs:
        if iq.get(j["id"]):
            by_g.setdefault(j["group"], []).append(j)
    n_job_q = sum(len(iq.get(j["id"], [])) for j in jobs)
    more, career = common.get("more", []), common.get("career", [])   # 2026-12-10 모음집 v2 다음 30문항 · 경력 이직 문항
    h = []
    h.append('<section class="iq-hero"><div class="kick"><i></i>Interview · 면접 질문</div>'
             f'<h1>면접에서 진짜 묻는 질문, <span class="mark">한 화면에.</span></h1>'
             f'<p>공통 {len(top) + len(more)}개 + 경력 이직 {len(career)}개 + 직무별 {n_job_q}개. 칩은 답변에 꼭 담을 내용이에요.</p></section>')   # 2026-10-29 Simple is Best: 설명 한 줄로 · 2026-12-10 공통 50·경력 탭
    # 직무 선택 바
    opts = "".join(f'<optgroup label="{e(g["name"])}">' + "".join(f'<option value="j-{e(j["id"])}">{e(j["name"])}</option>' for j in by_g[g["id"]]) + '</optgroup>' for g in groups if by_g.get(g["id"]))
    gchips = "".join(f'<a href="#g-{e(g["id"])}">{e(g["name"])}</a>' for g in groups if by_g.get(g["id"]))
    h.append('<nav class="iq-bar" aria-label="질문 이동"><div class="iq-bar-in">'
             '<a class="top" href="#common">공통<span class="lg"> 질문</span></a>'   # 2026-12-12 공통 50개로 늘어 숫자 뺌 · 폰은 '공통'만
             + ('<a class="top alt" href="#career">경력<span class="lg"> 이직</span></a>' if career else '') +
             f'<select id="iqJob" aria-label="직무 선택"><option value="">직무를 고르면 바로 이동</option>{opts}</select>'
             f'<div class="iq-gw"><button class="iq-prev" type="button" aria-label="직군 이전">‹</button><div class="iq-g">{gchips}</div><button class="iq-next" type="button" aria-label="직군 더 보기">›</button></div></div></nav>')
    # 공통 TOP 10
    h.append('<section class="iq-sec" id="common"><div class="iq-head"><span class="num">01</span><h2>공통 빈출 <b>TOP 10</b></h2></div><ol class="iq-top">')
    for k, t in enumerate(top[:10], 1):
        h.append(f'<li><div class="no">{k:02d}</div><div class="body"><div class="meta"><span class="tp">{e(t["topic"])}</span>{stars(t.get("f", 0))}</div><p class="q">{e(t["q"])}</p>{chips(t["i"])}</div></li>')
    h.append('</ol>')
    h.append('<details class="iq-more"><summary>11~20위 더 보기</summary><ol class="iq-list" start="11">')   # 2026-10-29 11~20위는 접어 둔다
    for k, t in enumerate(top[10:20], 11):
        h.append(f'<li><span class="no">{k}</span><div class="body"><p class="q">{e(t["q"])}</p>{chips(t["i"])}</div><span class="tp">{e(t["topic"])}</span></li>')
    h.append('</ol></details>')
    # 2026-12-10 21~50: 주제별로 묶어 접어 둔다 (모음집 v2 다음 30문항)
    if more:
        h.append(f'<details class="iq-more"><summary>주제별 {len(more)}개 더 보기</summary>')
        k, topics = 21, []
        for t in more:
            if t["topic"] not in topics:
                topics.append(t["topic"])
        for tp in topics:
            rows = [t for t in more if t["topic"] == tp]
            h.append(f'<div class="iq-head sub"><h3>{e(tp)}</h3></div><ol class="iq-list" start="{k}">')
            for t in rows:
                h.append(f'<li><span class="no">{k}</span><div class="body"><p class="q">{e(t["q"])}</p>{chips(t["i"])}</div></li>')
                k += 1
            h.append('</ol>')
        h.append('</details>')
    h.append('</section>')
    sec_no = 2
    # 2026-12-10 경력 이직 면접 (모음집 v2 경력 시트 + 상담 빈출)
    if career:
        h.append(f'<section class="iq-sec" id="career"><div class="iq-head"><span class="num">{sec_no:02d}</span><h2>경력 이직 <b>면접 질문</b></h2>'
                 '<p>신입 질문에 더해 경력직이 받는 질문. 숫자로 증명한 성과와, 왜 지금 옮기는지가 핵심이에요.</p></div><ol class="iq-list">')
        for k, t in enumerate(career, 1):
            h.append(f'<li><span class="no">{k}</span><div class="body"><p class="q">{e(t["q"])}</p>{chips(t["i"])}</div></li>')
        h.append('</ol></section>')
        sec_no += 1
    # 직무별 — 2026-10-29: 한 번에 한 직군만 보인다 (직군 칩·직무 선택으로 바꿈, 처음엔 첫 직군)
    jmap = {j["id"]: g["id"] for g in groups for j in by_g.get(g["id"], [])}
    h.append(f'<section class="iq-sec" id="jobs" data-v="{e(lazy_ver)}" data-jmap="{e(json.dumps(jmap, ensure_ascii=False, separators=(",", ":")))}"><div class="iq-head"><span class="num">{sec_no:02d}</span><h2>직무별 <b>단골 질문</b></h2></div>')
    first = True
    for g in groups:
        js = by_g.get(g["id"])
        if not js:
            continue
        if lazy_ver and not first:   # 2026-12-12 나머지 직군은 고를 때 불러온다 (스크립트가 없으면 직무 페이지로 가는 링크)
            links = "".join(f'<a href="../jobs/{e(j["id"])}/">{e(j["name"])}</a>' for j in js)
            h.append(f'<div class="iq-group" id="g-{e(g["id"])}" data-lazy="{e(g["id"])}"><h3>{e(g["name"])}</h3><p class="iq-load">질문을 불러오는 중…</p><noscript><div class="iq-nojs">{links}</div></noscript></div>')
            continue
        first = False
        h.append(f'<div class="iq-group" id="g-{e(g["id"])}"><h3>{e(g["name"])}</h3>')
        for j in js:
            h.append(f'<article class="iq-job" id="j-{e(j["id"])}"><header><h4>{e(j["name"])}</h4><span class="en">{e(j.get("en", ""))}</span>'
                     f'<a class="go" href="../jobs/{e(j["id"])}/">직무 설명 →</a></header><ol class="iq-list">')
            for k, q in enumerate(iq[j["id"]], 1):   # 2026-12-10 주력 직무는 10개 (경력 질문은 '경력' 표시)
                tag = '<span class="tp car">경력</span>' if q.get("career") else ''
                h.append(f'<li><span class="no">{k}</span><div class="body"><p class="q">{e(q["q"])}</p>{chips(q.get("i", []))}</div>{tag}</li>')
            h.append('</ol></article>')
        h.append('</div>')
    h.append('</section>')
    h.append('<div class="cta"><h2>답변 스크립트, 혼자 만들기 어렵다면</h2><div class="cta-row"><a class="btn primary" href="../apply/">무료 상담 신청하기 ⚡</a></div></div>')
    return "\n".join(h)


def interview_group_payload(iq: dict, jobs, groups) -> dict:
    """2026-12-12 면접 페이지 직군별 질문 (interview/g/<직군>.json). 첫 직군도 포함한다(직무 선택으로 다시 열 때를 위해)."""
    out = {}
    for g in groups:
        js = [j for j in jobs if j["group"] == g["id"] and iq.get(j["id"])]
        if js:
            out[g["id"]] = [{"id": j["id"], "name": j["name"], "en": j.get("en", ""),
                             "q": [[q["q"], q.get("i", []), 1 if q.get("career") else 0] for q in iq[j["id"]]]} for j in js]
    return out


INTERVIEW_ALL_CSS = """
.iqpage { max-width: 1120px; margin: 0 auto; padding: 0 20px 20px; }
.iq-hero { padding: clamp(20px, 2.6vw, 36px) 0 26px; border-bottom: 1px solid var(--line); }
.iq-hero .kick { font-family: var(--display); font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); display: flex; gap: 12px; align-items: center; }
.iq-hero .kick i { width: 8px; height: 8px; border-radius: 50%; background: var(--acc); display: inline-block; }
.iq-hero h1 { margin-top: 12px; font-family: var(--display); font-weight: 900; font-size: clamp(32px, 5vw, 64px); line-height: 1.02; letter-spacing: -.05em; }
.iq-hero h1 .mark { background: linear-gradient(transparent 68%, var(--mark) 68%); }
.iq-hero p { margin-top: 16px; max-width: 66ch; color: var(--ink-soft); font-size: 15.5px; line-height: 1.7; }
.iq-bar { position: sticky; top: calc(54px + env(safe-area-inset-top,0px)); z-index: 15; background: var(--paper); border-bottom: 1px solid var(--line); margin: 0 -20px; padding: 0 20px; }
.iq-bar-in { display: flex; align-items: center; gap: 10px; padding: 10px 0; min-width: 0; }
.iq-bar .top { flex: none; display: inline-flex; align-items: center; min-height: 40px; font-family: var(--display); font-weight: 700; font-size: 13px; padding: 9px 14px; border-radius: 999px; background: var(--ink); color: var(--paper); text-decoration: none; }
.iq-bar .top.alt { background: var(--paper); color: var(--ink); border: 1.5px solid var(--ink); }   /* 2026-12-10 경력 이직 바로가기 */
.iq-list .tp.car { color: var(--ink); border: 1px solid var(--line-strong); border-radius: 999px; padding: 3px 9px; letter-spacing: 0; }
.iq-bar select { flex: none; min-height: 40px; font: inherit; font-size: 14px; font-weight: 700; padding: 9px 14px; border-radius: 999px; border: 1.5px solid var(--ink); background: var(--acc); color: var(--acc-ink); max-width: 46vw; }
.iq-gw { position: relative; display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 auto; }
.iq-g { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; min-width: 0; flex: 1 1 auto; scroll-behavior: smooth; }
.iq-prev, .iq-next { position: relative; flex: none; width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--paper); color: var(--ink); font-size: 20px; line-height: 1; display: grid; place-items: center; cursor: pointer; }
.iq-prev:hover, .iq-next:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }
.iq-gw:not(.scrolled) .iq-prev, .iq-gw:not(.more) .iq-next { display: none; }
.iq-g a.on { background: var(--ink); color: var(--paper); border-color: var(--ink); font-weight: 700; }
.iq-g::-webkit-scrollbar { display: none; }
.iq-g a { flex: none; display: inline-flex; align-items: center; min-height: 40px; font-size: 13px; padding: 8px 12px; border-radius: 999px; border: 1px solid var(--line-strong); color: var(--ink-soft); text-decoration: none; white-space: nowrap; }
.iq-g a:hover { border-color: var(--ink); color: var(--ink); }
.iq-sec, .iq-group, .iq-job { scroll-margin-top: var(--iqoff, 130px); }   /* 2026-12-12 고정 메뉴 높이를 스크립트가 재서 넣는다 (폰에서 칸 제목이 메뉴에 가렸다) */
.iq-load { padding: 18px 0; color: var(--muted); font-size: 14px; }
.iq-nojs { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 0; } .iq-nojs a { font-size: 14px; color: var(--ink); }
.iq-sec { padding-top: 56px; }
.iq-head { display: grid; grid-template-columns: auto minmax(0,1fr); gap: 6px 20px; align-items: end; border-bottom: 1px solid var(--ink); padding-bottom: 14px; margin-bottom: 8px; }
.iq-head .num { grid-row: span 2; font-family: var(--display); font-weight: 900; font-size: clamp(40px, 5vw, 72px); line-height: .9; color: transparent; -webkit-text-stroke: 1.5px var(--ink); }
.iq-head h2 { font-family: var(--display); font-weight: 900; font-size: clamp(26px, 3.4vw, 44px); letter-spacing: -.045em; line-height: 1; }
.iq-head h2 b { background: linear-gradient(transparent 68%, var(--mark) 68%); }
.iq-head p { font-size: 14px; color: var(--muted); }
.iq-head.sub { grid-template-columns: 1fr; border-bottom: 0; margin: 34px 0 0; padding: 0; }
.iq-head.sub h3 { font-family: var(--display); font-size: 13px; font-weight: 700; letter-spacing: .14em; color: var(--muted); }
.intent { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.intent li { display: inline-flex; align-items: center; width: auto; height: auto; line-height: 1.3; white-space: nowrap; font-size: 12.5px; font-weight: 600; padding: 5px 11px; border-radius: 999px; background: var(--mist); border: 1px solid var(--line); color: var(--ink-soft); }
.iq-top { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 0 28px; }
.iq-top > li { display: grid; grid-template-columns: 64px minmax(0,1fr); gap: 14px; padding: 22px 0; border-bottom: 1px solid var(--line); }
.iq-top .no { font-family: var(--display); font-weight: 900; font-size: 44px; line-height: .9; letter-spacing: -.05em; color: var(--ink); }
.iq-top .q { margin-top: 6px; font-family: var(--display); font-size: 19px; font-weight: 900; letter-spacing: -.03em; line-height: 1.35; color: var(--ink); }
.iq-top .meta { display: flex; gap: 10px; align-items: center; }
.tp { font-family: var(--display); font-size: 12px; font-weight: 700; letter-spacing: .08em; color: var(--muted); }
.freq { font-size: 12px; letter-spacing: 1px; color: var(--ink); } .freq i { font-style: normal; color: var(--line-strong); }
.iq-list > li { display: grid; grid-template-columns: 40px minmax(0,1fr) auto; gap: 12px; padding: 16px 0; border-bottom: 1px solid var(--line); align-items: start; }
.iq-list .no { font-family: var(--display); font-weight: 900; font-size: 18px; color: var(--ink); padding-top: 1px; }
.iq-list .q { font-size: 16px; font-weight: 700; line-height: 1.5; color: var(--ink); }
.iq-list .tp { padding-top: 4px; white-space: nowrap; }
.iq-group { padding-top: 34px; }
.iq-group > h3 { font-family: var(--display); font-size: 13px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); padding-bottom: 6px; }
.iq-job { margin-top: 14px; padding: 6px 0 4px; border-top: 1px solid var(--ink); transition: background .6s; }
.iq-job.flash { background: var(--mist); }
.iq-job header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; padding: 14px 0 4px; }
.iq-job h4 { font-family: var(--display); font-size: 24px; font-weight: 900; letter-spacing: -.04em; }
.iq-job .en { font-family: var(--display); font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.iq-job .go { position: relative; margin-left: auto; font-family: var(--display); font-size: 12px; font-weight: 700; letter-spacing: .04em; color: var(--ink); text-decoration: none; border-bottom: 2px solid var(--ink); }
.iqpage .cta { margin-top: 48px; }
.iq-group:not(.show) { display: none; }
.iq-more summary { margin-top: 18px; padding: 13px 0; text-align: center; border: 1px solid var(--line-strong); border-radius: 12px; font-size: 14px; font-weight: 700; color: var(--ink); cursor: pointer; list-style: none; }
.iq-more summary::-webkit-details-marker { display: none; }
.iq-more[open] summary { display: none; }
/* 2026-11-11 누르는 곳 40px: 화살표 단추·'직무 설명 →' 는 모양 그대로 두고 투명한 덧판만 키운다 */
.iq-prev::after, .iq-next::after { content: ""; position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); }
.iq-job .go::after { content: ""; position: absolute; left: -8px; right: -8px; top: 50%; height: 42px; transform: translateY(-50%); }
/* 2026-11-11 화면 밀림: 글꼴이 늦게 와도 제목 줄 높이가 바뀌지 않게 (글꼴이 섞이는 동안 줄 상자가 37px 까지 커졌다가 28px 로 줄었다) */
.iq-head h2 { height: 1.08em; white-space: nowrap; }
@media (max-width: 760px) {
  .iq-top { grid-template-columns: 1fr; }
  .iq-top > li { grid-template-columns: 48px minmax(0,1fr); }
  .iq-top .no { font-size: 34px; }
  .iq-list > li { grid-template-columns: 30px minmax(0,1fr); }
  .iq-list .tp { display: none; }
  .iq-list .tp.car { display: inline-block; grid-column: 2; justify-self: start; }
  .iq-bar-in { gap: 8px; padding: 8px 0; }
  .iq-bar .top { font-size: 12px; padding: 9px 12px; }
  .iq-bar select { max-width: none; flex: 1 1 auto; min-width: 0; font-size: 13.5px; padding: 9px 12px; }
  .iq-bar-in { flex-wrap: nowrap; }
  .iq-gw { display: none; }   /* 2026-12-12 폰: 한 줄 = 공통 · 경력 · 직무 선택 (직군 칩 줄은 뺐다. 직무 선택 상자가 직군별로 묶여 있다) */
  .iq-bar .lg { display: none; }
  .iq-g a { font-size: 12.5px; padding: 7px 11px; }
  .iq-prev, .iq-next { width: 30px; height: 30px; font-size: 18px; }
}
"""

INTERVIEW_ALL_JS = """<script>
(function () {
  // 2026-10-29: 직군은 한 번에 하나만 보인다 → 이동하기 전에 그 직군을 연다
  function show(el) {
    var g = el && (el.classList.contains('iq-group') ? el : el.closest('.iq-group')); if (!g) return;
    document.querySelectorAll('.iq-group').forEach(function (x) { x.classList.toggle('show', x === g); });
  }
  // 2026-12-12 직군 질문은 고를 때 불러온다 (interview/g/<직군>.json)
  var jobs = [].slice.call(document.querySelectorAll('.iq-job'));
  var secJ = document.getElementById('jobs'), VER = secJ.getAttribute('data-v') || '', JMAP = JSON.parse(secJ.getAttribute('data-jmap') || '{}'), loading = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load(gid) {
    var g = document.getElementById('g-' + gid);
    if (!g || !g.hasAttribute('data-lazy')) return Promise.resolve();
    if (loading[gid]) return loading[gid];
    return loading[gid] = fetch('g/' + gid + '.json?v=' + VER).then(function (r) { return r.json(); }).then(function (js) {
      var h = '<h3>' + g.querySelector('h3').innerHTML + '</h3>';
      js.forEach(function (j) {
        h += '<article class="iq-job" id="j-' + esc(j.id) + '"><header><h4>' + esc(j.name) + '</h4><span class="en">' + esc(j.en) + '</span><a class="go" href="../jobs/' + esc(j.id) + '/">직무 설명 →</a></header><ol class="iq-list">';
        j.q.forEach(function (q, k) {
          h += '<li><span class="no">' + (k + 1) + '</span><div class="body"><p class="q">' + esc(q[0]) + '</p><ul class="intent">' + q[1].map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' + (q[2] ? '<span class="tp car">경력</span>' : '') + '</li>';
        });
        h += '</ol></article>';
      });
      g.innerHTML = h; g.removeAttribute('data-lazy');
      jobs = [].slice.call(document.querySelectorAll('.iq-job'));
    }).catch(function () { delete loading[gid]; var p = g.querySelector('.iq-load'); if (p) p.textContent = '질문을 불러오지 못했어요. 새로고침해 주세요.'; });
  }
  function go(id, smooth) {
    var el = document.getElementById(id);
    if (!el && id.indexOf('j-') === 0 && JMAP[id.slice(2)]) { load(JMAP[id.slice(2)]).then(function () { if (document.getElementById(id)) go(id, smooth); }); return; }
    if (!el) return;
    var lg = el.classList.contains('iq-group') ? el : el.closest('.iq-group');
    if (lg && lg.hasAttribute('data-lazy')) { show(lg); load(lg.getAttribute('data-lazy')).then(function () { go(id, smooth); }); return; }
    show(el);
    var bar = document.querySelector('.iq-bar'), off = 54 + (bar ? bar.offsetHeight : 0) + 12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - off, behavior: smooth ? 'smooth' : 'auto' });
    if (el.classList.contains('iq-job')) { el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1400); }
  }
  var sel = document.getElementById('iqJob');
  sel.addEventListener('change', function () { if (!this.value) return; history.replaceState(null, '', '#' + this.value.slice(2)); go(this.value, true); });
  // 직군 칩: 좌우 화살표 + 스크롤 위치에 맞춰 지금 보고 있는 직군·직무 표시
  var gw = document.querySelector('.iq-gw'), gs = document.querySelector('.iq-g');
  function arrows() { gw.classList.toggle('scrolled', gs.scrollLeft > 4); gw.classList.toggle('more', gs.scrollLeft + gs.clientWidth < gs.scrollWidth - 4); }
  gw.querySelector('.iq-prev').addEventListener('click', function () { gs.scrollLeft -= gs.clientWidth * .7; });
  gw.querySelector('.iq-next').addEventListener('click', function () { gs.scrollLeft += gs.clientWidth * .7; });
  gs.addEventListener('scroll', arrows, { passive: true }); window.addEventListener('resize', arrows); arrows();
  gs.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); go(a.getAttribute('href').slice(1), true); });
  var groups = [].slice.call(document.querySelectorAll('.iq-group')), curG = null, curJ = null, tk = false;
  // 고정 메뉴 높이만큼 칸 위 여백 (scroll-margin)
  function setOff() { var b = document.querySelector('.iq-bar'); document.documentElement.style.setProperty('--iqoff', (54 + (b ? b.offsetHeight : 0) + 12) + 'px'); }
  setOff(); window.addEventListener('resize', setOff);
  show(groups[0]);
  function spy() {
    tk = false;
    var bar = document.querySelector('.iq-bar'), line = 54 + (bar ? bar.offsetHeight : 0) + 24, g = null, j = null;
    groups.forEach(function (el) { if (el.classList.contains('show')) g = el; });   // 보이는 직군은 하나뿐
    jobs.forEach(function (el) { if (el.offsetParent && el.getBoundingClientRect().top <= line) j = el; });
    // 페이지 끝까지 내려와 마지막 직군이 위로 더 올라갈 수 없으면, 화면 위쪽 절반 안에 들어온 마지막 직군을 지금 직군으로 본다
    if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) {
      jobs.forEach(function (el) { if (el.offsetParent && el.getBoundingClientRect().top < window.innerHeight * .5) j = el; });
    }
    var gid = g ? g.id : null;
    if (gid !== curG) {
      curG = gid;
      gs.querySelectorAll('a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + gid); });
      var on = gid && gs.querySelector('a[href="#' + gid + '"]');
      if (on) gs.scrollLeft = on.offsetLeft - gs.offsetLeft - (gs.clientWidth - on.offsetWidth) / 2;   // 지금 직군 칩을 가운데로
    }
    var jid = j ? j.id : '';
    if (jid !== curJ) { curJ = jid; if (sel.value !== jid) sel.value = jid; }   // 직무 선택 상자도 지금 보는 직무로
  }
  window.addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(spy); } }, { passive: true }); spy();
  // 직무사전에서 #직무id 로 들어오면 그 직무로
  var h = location.hash.slice(1);
  if (h) { var id = (document.getElementById('j-' + h) || JMAP[h]) ? 'j-' + h : h; setTimeout(function () { go(id, false); if (id.indexOf('j-') === 0) sel.value = id; }, 60); }   // 2026-12-12 아직 안 불러온 직군의 직무도
})();
</script>"""
