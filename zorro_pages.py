"""'취업조로는?' 영역: 지금 취업조로는?(/zorro/) · 네 과정(/zorro/<slug>/) · 기업 서비스(/biz/)  — 2026-12-29 홈페이지(아임웹) 이전 1~3단계

글은 모두 data/zorro.json 한 파일에 있고, 이 파일은 틀(HTML·CSS·JS)만 가진다.
  · build.py 가 build_all(...) 을 부른다. build.py 의 nav_html·footer_html·SHARED_CSS·seo 를 그대로 받아 쓴다.
  · 시안 빌드(환경 변수 ZORRO_DRAFT=1)에서만 zorro.json 의 check 항목에 '확인 필요' 표시를 단다. 운영 빌드는 표시 없이 목록만 출력한다.
  · '상황 → 직무' 고르기는 직무 사전(data/jobs.json)의 필요 역량·이어진 직무를 읽는다. 고른 값은 주소(?s=&job=)에 남고 /apply/ 로 그대로 넘긴다.
  · 사이트 공통 CSS·통합 화면(unify) CSS 와 이름이 겹치지 않게 클래스는 zr- 로 시작한다.
"""
import html as _h
import json
import os
import re
from pathlib import Path

BASE = Path(__file__).parent
DRAFT = os.environ.get("ZORRO_DRAFT") == "1"
SIT_PARAM = {"new": "new", "old": "old", "car": "car", "quit": "quit"}

E = lambda s: _h.escape(str(s), quote=True)


def load():
    Z = json.loads((BASE / "data" / "zorro.json").read_text(encoding="utf-8"))
    rp = BASE / "data" / "reviews.json"
    Z["_rv"] = json.loads(rp.read_text(encoding="utf-8")).get("items", []) if rp.exists() else []
    return Z


# 3D 그림 (2026-12-30, assets/z3d/*.webp). 만드는 곳: company-check/raw/zorro3d_261230 (lib.js 모양, render.py 뽑기)
Z3 = {"cur": ["book", "compass", "pencil", "mag", "mic", "medal"], "why": ["mag", "mic", "puzzle"], "steps": ["chat", "compass", "pencil", "coins"],
      "pains": {"new": ["compass", "mic", "medal"], "old": ["puzzle", "hour", "chat"], "car": ["glass", "phone", "coins"], "quit": ["watch", "cal", "door"]},
      "checks": {"new": ["stairs", "target", "shield"], "old": ["mag", "folder", "shield"], "car": ["door", "mail", "coins"], "quit": ["plane", "cal", "bldg"]},
      "tools": {"fit": "target", "jobs": "book", "interview": "mic", "company": "bldg", "salary": "coins", "news": "phone"},
      "bizwhy": ["shield", "heart", "chart"], "weeks": ["heart", "compass", "pencil", "mag", "mic", "medal"],
      "group": {"sales": "bag", "marketing": "mega", "planning": "bulb", "support": "card", "finance-industry": "coins", "logistics": "parcel", "service": "bell",
                "it-data": "laptop", "rnd": "flask", "design-eng": "ruler", "manufacturing": "gear", "quality-safety": "shield", "bio-pharma": "pill", "construction": "hat"},
      "tip": {"자소서": "pencil", "경력기술서": "pencil", "숫자": "chart", "면접": "mic", "차별점": "medal", "지원": "plane", "제안 받기": "mail", "연봉협상": "coins",
              "공백": "cal", "다음 회사": "bldg", "생각": "bulb", "진단": "target", "경험": "folder", "공고": "mag", "상담": "chat", "첫 회사": "box", "경력": "bag",
              "제안": "mail", "순서": "stairs", "속도": "watch", "이어진 직무": "compass", "무기": "shield", "이유": "bulb", "겹치는 힘": "puzzle", "서류": "doc", "증거": "doc", "길": "compass"}}


def pic(n, cls="", w=240, h=240, eager=False):
    """꾸밈 그림이라 alt 는 비운다"""
    return f'<img class="z3{" " + cls if cls else ""}" src="/assets/z3d/{n}.webp" alt="" width="{w}" height="{h}" {"fetchpriority=\"high\"" if eager else "loading=\"lazy\""} decoding="async">' if n else ""


def load_points():
    """상황 × 직무 어필 포인트에 섞는 직무별 재료 (data/zorro_points.txt): id → [면접 질문, 숫자, 작은 경험]"""
    p = BASE / "data" / "zorro_points.txt"
    rows = [x.split("|") for x in p.read_text(encoding="utf-8").splitlines() if x.strip() and x[0] != "#"] if p.exists() else []
    return {r[0]: [x.strip() for x in r[1:]] for r in rows if len(r) == 4}


def chk(obj, key="check"):
    """시안 빌드에서만 '확인 필요' 표시"""
    if not DRAFT or not isinstance(obj, dict) or not obj.get(key):
        return ""
    return f'<span class="zr-chk" title="{E(obj[key])}">확인 필요 · {E(obj[key])}</span>'


def pending(Z):
    """아직 check 가 남은 항목 (빌드 로그용)"""
    out = []

    def walk(x, path):
        if isinstance(x, dict):
            for k, v in x.items():
                if k.endswith("heck") and k != "_도움말" and isinstance(v, str) and v:
                    out.append(f"{path}.{k}: {v}")
                else:
                    walk(v, f"{path}.{k}")
        elif isinstance(x, list):
            for i, v in enumerate(x):
                walk(v, f"{path}[{i}]")
    walk(Z, "zorro")
    return out


ARROW = '<svg class="zr-ar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
CH_ICON = {
    "yt": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
    "ig": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    "blog": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    "talk": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4c4.97 0 9 3.13 9 7s-4.03 7-9 7c-.8 0-1.6-.08-2.35-.24L5 20l1.2-3.6C4.2 15.1 3 13.17 3 11c0-3.87 4.03-7 9-7z"/></svg>',
}

CSS = r"""
/* ── 취업조로는? 영역 (zr-) — 간격 단위 8px: 구역 72/48, 머리→본문 24/16, 카드 안 22/18, 카드 사이 16/12 ── */
.zr-w { max-width:1120px; margin:0 auto; padding-inline:max(20px, env(safe-area-inset-left,0px)) max(20px, env(safe-area-inset-right,0px)); }
.zr-chk { display:inline-block; margin:6px 0 0; padding:3px 8px; border:1px dashed var(--lvl2-t); border-radius:6px; color:var(--lvl2-t); font-size:11.5px; font-weight:600; line-height:1.4; letter-spacing:0; text-transform:none; vertical-align:middle; }
.zr-sec { padding-top:72px; scroll-margin-top:120px; }
.zr-h { margin-bottom:24px; max-width:760px; }
.zr-h .k { display:block; font-size:13px; font-weight:700; color:var(--muted); letter-spacing:.01em; margin-bottom:8px; }
.zr-h h2 { font-size:clamp(24px, 2.6vw, 32px); line-height:1.28; letter-spacing:-.035em; font-weight:900; text-wrap:balance; }
.zr-h h2 em { font-style:normal; background:linear-gradient(transparent 64%, var(--mark) 64%); white-space:nowrap; }
.zr-h p { margin-top:10px; font-size:15px; line-height:1.65; color:var(--ink-soft); }
.zr-h .zr-more { display:inline-flex; margin-top:10px; font-size:14px; font-weight:700; color:var(--ink); text-decoration:none; border-bottom:1.5px solid currentColor; }

/* 버튼 */
.zr-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:50px; padding:0 24px; border-radius:999px; font-size:15px; font-weight:800; letter-spacing:-.01em; text-decoration:none; border:1.5px solid var(--line-strong); color:var(--ink); background:transparent; transition:background .15s, color .15s, border-color .15s; white-space:nowrap; }
.zr-btn:hover { border-color:var(--ink); }
.zr-btn.pri { background:var(--acc); color:var(--acc-ink); border-color:var(--acc); }
.zr-btn.pri:hover { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.zr-btn .zr-ar { width:18px; height:18px; }

/* 머리 */
.zr-hero { padding:40px 0 8px; }
.zr-season { display:inline-flex; align-items:center; gap:8px; padding:7px 14px 7px 12px; border-radius:999px; background:var(--mist); border:1px solid var(--line); font-size:13.5px; font-weight:700; }
.zr-season i { width:8px; height:8px; border-radius:50%; background:var(--acc); box-shadow:0 0 0 3px color-mix(in srgb, var(--acc) 35%, transparent); }
.zr-season small { font-size:13px; font-weight:500; color:var(--muted); }
.zr-chips { display:flex; flex-wrap:wrap; gap:6px; }
.zr-chips span { display:inline-flex; align-items:center; min-height:30px; padding:0 12px; border-radius:999px; border:1px solid var(--line-strong); font-size:13px; font-weight:700; }
.zr-chips span.on { background:var(--ink); color:var(--paper); border-color:var(--ink); }
main.zr-main h1.zr-t { margin-top:18px; font-size:clamp(34px, 4.6vw, 58px); line-height:1.18; letter-spacing:-.045em; font-weight:900; }
main.zr-main h1.zr-t span { display:block; }
main.zr-main h1.zr-t em { font-style:normal; background:linear-gradient(transparent 66%, var(--mark) 66%); }
.zr-lede { margin-top:16px; max-width:56ch; font-size:16.5px; line-height:1.7; color:var(--ink-soft); }
.zr-lede b { color:var(--ink); }
.zr-cta { display:flex; flex-wrap:wrap; gap:10px; margin-top:24px; }
.zr-stats { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); margin-top:36px; border-top:2px solid var(--ink); }
.zr-stats > div { padding:16px 16px 4px 0; }
.zr-stats > div + div { padding-left:16px; border-left:1px solid var(--line); }
.zr-stats b { display:block; font-family:var(--display); font-size:34px; font-weight:900; letter-spacing:-.04em; line-height:1.1; font-variant-numeric:tabular-nums; }
.zr-stats b small { font-family:var(--font); font-size:14px; font-weight:700; margin-left:2px; letter-spacing:0; }
.zr-stats span { display:block; margin-top:4px; font-size:13px; color:var(--muted); font-weight:600; }

/* 상황 고르기 카드 */
.zr-sits { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; }
.zr-sit { position:relative; display:flex; flex-direction:column; min-height:176px; padding:20px 20px 18px; border:1px solid var(--line-strong); border-radius:18px; text-decoration:none; color:var(--ink); background:var(--paper); transition:border-color .15s, transform .15s, background .15s; }
.zr-sit:hover { border-color:var(--ink); transform:translateY(-2px); }
.zr-sit .q { font-size:13.5px; font-weight:600; color:var(--muted); }
.zr-sit b { margin-top:6px; font-size:24px; font-weight:900; letter-spacing:-.04em; line-height:1.2; }
.zr-sit p { margin-top:8px; font-size:14px; line-height:1.55; color:var(--ink-soft); }
.zr-sit .m { margin-top:auto; padding-top:14px; display:flex; align-items:center; justify-content:space-between; font-size:12.5px; font-weight:700; color:var(--muted); }
.zr-sit .m .zr-ar { width:22px; height:22px; color:var(--ink); transition:transform .15s; }
.zr-sit:hover .m .zr-ar { transform:translateX(3px); }

/* 상황 → 직무 고르기 */
.zr-pk { display:grid; grid-template-columns:minmax(0, 5fr) minmax(0, 7fr); gap:16px; align-items:start; }
.zr-pk-in { padding:22px; border:1px solid var(--line-strong); border-radius:18px; background:var(--paper); }
.zr-pk-in .lab { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800; margin-bottom:10px; }
.zr-pk-in .lab i { display:inline-grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--ink); color:var(--paper); font-style:normal; font-size:12px; font-weight:800; }
.zr-pk-in .lab small { font-weight:500; color:var(--muted); font-size:13px; }
.zr-pk-in .row + .row { margin-top:20px; }
.zr-seg { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.zr-seg button { display:flex; flex-direction:column; align-items:flex-start; gap:2px; min-height:60px; padding:10px 14px; border:1.5px solid var(--line-strong); border-radius:12px; text-align:left; font-size:12.5px; color:var(--muted); font-weight:600; line-height:1.35; transition:border-color .12s, background .12s; }
.zr-seg button b { font-size:15.5px; color:var(--ink); font-weight:800; }
.zr-seg button:hover { border-color:var(--ink); }
.zr-seg button[aria-checked="true"] { border-color:var(--ink); background:var(--ink); color:color-mix(in srgb, var(--paper) 72%, transparent); }
.zr-seg button[aria-checked="true"] b { color:var(--paper); }
.zr-sel { position:relative; }
.zr-sel select { appearance:none; -webkit-appearance:none; width:100%; min-height:52px; padding:0 44px 0 16px; border:1.5px solid var(--line-strong); border-radius:12px; background:var(--paper); color:var(--ink); font:inherit; font-size:16px; font-weight:600; cursor:pointer; }
.zr-sel select:focus-visible { outline:2px solid var(--ink); outline-offset:2px; }
.zr-sel::after { content:""; position:absolute; right:18px; top:50%; width:9px; height:9px; border-right:2px solid var(--ink); border-bottom:2px solid var(--ink); transform:translateY(-70%) rotate(45deg); pointer-events:none; }
.zr-sel + .zr-sel { margin-top:8px; }
.zr-sub-lab { margin:14px 0 8px; font-size:13.5px; font-weight:700; }
.zr-sub-lab small { font-weight:500; color:var(--muted); }
.zr-out { position:sticky; top:calc(120px + env(safe-area-inset-top,0px)); min-height:100%; padding:24px; border-radius:18px; background:var(--inkbg); color:var(--inkfg); }
.zr-out:has(> .ph) { background:var(--mist); color:var(--muted); border:1.5px dashed var(--line-strong); }
.zr-out .ph { display:grid; place-items:center; text-align:center; min-height:280px; color:var(--muted); font-size:15px; line-height:1.6; }
.zr-out .ph b { display:block; margin-bottom:6px; font-size:18px; color:var(--ink); }
.zr-out .tag { display:inline-flex; gap:6px; flex-wrap:wrap; }
.zr-out .tag span { font-size:12.5px; font-weight:700; padding:4px 10px; border-radius:999px; border:1px solid var(--inkline); }
.zr-out .tag span.dr { border-style:dashed; }
.zr-out h3 { margin-top:12px; font-size:22px; line-height:1.35; letter-spacing:-.03em; font-weight:900; }
.zr-out ol { margin-top:16px; display:grid; gap:12px; counter-reset:p; }
.zr-out li { position:relative; padding-left:38px; font-size:15px; line-height:1.6; color:var(--inkfg); counter-increment:p; }
.zr-out li::before { content:counter(p); position:absolute; left:0; top:0; display:grid; place-items:center; width:26px; height:26px; border-radius:50%; background:var(--acc); color:var(--acc-ink); font-size:13px; font-weight:900; }
.zr-out li b { background:linear-gradient(transparent 62%, color-mix(in srgb, var(--acc) 45%, transparent) 62%); }
.zr-out .meta { margin-top:20px; padding-top:16px; border-top:1px solid var(--inkline); display:grid; gap:8px; font-size:13.5px; }
.zr-out .meta div { display:flex; gap:10px; align-items:baseline; }
.zr-out .meta dt { flex:none; width:72px; color:var(--inkfg-soft); font-weight:600; }
.zr-out .meta dd { margin:0; display:flex; flex-wrap:wrap; gap:4px 12px; }
.zr-out .meta a { color:var(--inkfg); font-weight:700; text-decoration:underline; text-underline-offset:3px; text-decoration-thickness:1px; }
.zr-out .act { margin-top:20px; display:flex; flex-wrap:wrap; gap:8px; }
.zr-out .act .zr-btn { border-color:var(--inkline); color:var(--inkfg); }
.zr-out .act .zr-btn.pri { background:var(--acc); color:var(--acc-ink); border-color:var(--acc); }
.zr-out .act .zr-btn:hover { border-color:var(--inkfg); }
.zr-out .act .zr-btn.pri:hover { background:var(--inkfg); color:var(--inkbg); }

/* 합격 · 후기 카드 */
.zr-grid3 { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-rvs { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; align-items:start; }
.zr-rv { display:flex; flex-direction:column; padding:20px 20px 18px; border:1px solid var(--line); border-radius:16px; background:var(--paper); }
.zr-rv[hidden] { display:none; }
.zr-rv .mt { font-size:12.5px; font-weight:700; color:var(--muted); }
.zr-rv h3 { margin-top:6px; font-size:17.5px; line-height:1.38; letter-spacing:-.03em; font-weight:800; text-wrap:balance; }
.zr-rv blockquote { margin:10px 0 0; font-size:15px; line-height:1.68; color:var(--ink-soft); }
.zr-rv blockquote::before { content:"“"; } .zr-rv blockquote::after { content:"”"; }
.zr-rv .ft { margin-top:14px; padding-top:12px; border-top:1px dashed var(--line-strong); display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:8px; align-items:center; font-size:13px; line-height:1.5; color:var(--muted); }
.zr-rv .ft b { color:var(--ink); font-weight:700; }
.zr-rv .ft .zr-ar { width:16px; height:16px; color:var(--ink); }
.zr-rv .tg { margin-top:10px; display:flex; flex-wrap:wrap; gap:6px; }
.zr-rv .tg i { font-style:normal; font-size:12px; font-weight:600; color:var(--muted); padding:2px 9px; border:1px solid var(--line); border-radius:999px; }
.zr-rf { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:14px; }
.zr-rf button { min-height:40px; padding:0 14px; border-radius:999px; border:1px solid var(--line-strong); background:transparent; color:var(--ink); font:inherit; font-size:14px; font-weight:700; cursor:pointer; }
.zr-rf button small { margin-left:4px; font-size:12px; font-weight:600; color:var(--muted); }
.zr-rf button.on { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.zr-rf button.on small { color:inherit; opacity:.75; }
.zr-rf button:focus-visible, .zr-rvmore:focus-visible { outline:2px solid var(--ink); outline-offset:2px; }
.zr-rvmore { display:flex; align-items:center; justify-content:center; gap:6px; width:100%; min-height:50px; margin-top:12px; border-radius:14px; border:1.5px solid var(--line-strong); background:transparent; color:var(--ink); font:inherit; font-size:15px; font-weight:800; cursor:pointer; }
.zr-rvmore small { font-size:13px; font-weight:600; color:var(--muted); }
.zr-rvmore[hidden] { display:none; }
.zr-ind { display:flex; flex-wrap:wrap; gap:8px; }
.zr-ind span { display:inline-flex; align-items:center; min-height:40px; padding:0 16px; border-radius:999px; background:var(--mist); border:1px solid var(--line); font-size:14.5px; font-weight:700; }

/* 약속 띠 */
.zr-band { margin-top:72px; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:20px 32px; align-items:center; padding:36px 40px; border-radius:22px; background:var(--inkbg); color:var(--inkfg); }
.zr-band h2 { font-size:clamp(26px, 3vw, 38px); line-height:1.22; letter-spacing:-.04em; font-weight:900; }
.zr-band h2 em { font-style:normal; color:var(--acc); white-space:nowrap; }
/* 어두운 화면에서는 띠가 밝아지므로 연두 글자 대신 연두 밑줄 */
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .zr-band h2 em { color:inherit; background:linear-gradient(transparent 62%, var(--acc) 62%); } }
:root[data-theme="dark"] .zr-band h2 em { color:inherit; background:linear-gradient(transparent 62%, var(--acc) 62%); }
.zr-band p { margin-top:10px; font-size:15px; line-height:1.65; color:var(--inkfg-soft); }
.zr-band .zr-btn { border-color:var(--inkline); color:var(--inkfg); }
.zr-band .zr-btn.pri { background:var(--acc); color:var(--acc-ink); border-color:var(--acc); }
.zr-band .zr-btn.pri:hover { background:var(--inkfg); color:var(--inkbg); border-color:var(--inkfg); }
.zr-band .zr-cta { margin-top:0; }

/* 왜 다른가 · 핵심 3가지 */
.zr-cards { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-card { display:flex; flex-direction:column; padding:22px; border:1px solid var(--line); border-radius:16px; }
.zr-card .n { font-family:var(--display); font-size:13px; font-weight:800; color:var(--muted); letter-spacing:.04em; }
.zr-card h3 { margin-top:10px; font-size:19px; line-height:1.38; letter-spacing:-.03em; font-weight:800; }
.zr-card p { margin-top:8px; font-size:14.5px; line-height:1.65; color:var(--ink-soft); }
.zr-card .l { margin-top:auto; padding-top:14px; display:inline-flex; align-items:center; gap:6px; font-size:14px; font-weight:800; color:var(--ink); text-decoration:none; }
.zr-card .l .zr-ar { width:16px; height:16px; }
.zr-card .l:hover { text-decoration:underline; text-underline-offset:3px; }

/* 고민 말풍선 */
.zr-pains { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-pains p { position:relative; padding:20px 22px; border-radius:18px 18px 18px 4px; background:var(--mist); border:1px solid var(--line); font-size:16.5px; font-weight:700; line-height:1.5; letter-spacing:-.02em; }
.zr-pains p::before { content:"“"; display:block; font-family:var(--display); font-size:30px; line-height:.8; color:var(--muted); margin-bottom:6px; }

/* 진행 4단계 */
.zr-steps { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; counter-reset:s; }
.zr-steps li { position:relative; padding:20px 20px 22px; border-top:2px solid var(--ink); counter-increment:s; }
.zr-steps li::before { content:"0" counter(s); font-family:var(--display); font-size:13px; font-weight:800; color:var(--muted); letter-spacing:.04em; }
.zr-steps h3 { margin-top:8px; font-size:18px; font-weight:800; letter-spacing:-.03em; }
.zr-steps p { margin-top:6px; font-size:14px; line-height:1.6; color:var(--ink-soft); }

/* 커리큘럼 */
.zr-cur { display:grid; gap:0; border-top:2px solid var(--ink); }
.zr-cur li { display:grid; grid-template-columns:76px minmax(0,1fr) minmax(0, 260px); gap:16px; align-items:center; padding:16px 0; border-bottom:1px solid var(--line); }
.zr-cur .no { font-family:var(--display); font-size:13px; font-weight:800; color:var(--muted); }
.zr-cur .no b { display:block; font-size:24px; color:var(--ink); letter-spacing:-.03em; line-height:1.1; }
.zr-cur h3 { font-size:17px; font-weight:800; letter-spacing:-.025em; line-height:1.4; }
.zr-cur p { margin-top:2px; font-size:14px; color:var(--ink-soft); line-height:1.55; }
.zr-cur .hw { justify-self:end; display:inline-flex; align-items:center; gap:6px; min-height:32px; padding:0 12px; border-radius:999px; background:var(--mist); border:1px solid var(--line); font-size:13px; font-weight:700; text-align:left; line-height:1.35; }
.zr-cur .hw small { color:var(--muted); font-weight:600; }

/* 도구 */
.zr-tools { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-tool { display:flex; align-items:center; gap:14px; min-height:84px; padding:16px 18px; border:1px solid var(--line-strong); border-radius:16px; text-decoration:none; color:var(--ink); transition:border-color .15s, background .15s; }
.zr-tool:hover { border-color:var(--ink); background:var(--mist); }
.zr-tool div { flex:1; min-width:0; }
.zr-tool b { display:block; font-size:16px; font-weight:800; letter-spacing:-.02em; }
.zr-tool span { display:block; margin-top:2px; font-size:13.5px; color:var(--muted); line-height:1.45; }
.zr-tool .zr-ar { flex:none; width:20px; height:20px; }

/* 프로필 */
.zr-pro { display:grid; grid-template-columns:280px minmax(0,1fr); gap:36px; align-items:start; }
.zr-pro .ph { aspect-ratio:1; border-radius:18px; overflow:hidden; background:var(--mist); }
.zr-pro .ph img { width:100%; height:100%; object-fit:cover; display:block; }
.zr-pro .ph .ph { display:grid; place-items:center; color:var(--muted); font-size:13px; text-align:center; padding:16px; }
.zr-pro h3 { font-size:28px; font-weight:900; letter-spacing:-.04em; }
.zr-pro h3 small { display:block; margin-top:4px; font-size:14px; font-weight:600; color:var(--muted); letter-spacing:0; }
.zr-pro .role { display:inline-block; margin-top:12px; padding:5px 12px; border-radius:999px; background:var(--acc); color:var(--acc-ink); font-size:13px; font-weight:800; }
.zr-pro .letter { margin-top:16px; padding:16px 18px; border-left:3px solid var(--acc); background:var(--mist); border-radius:0 12px 12px 0; font-size:15.5px; line-height:1.7; }
.zr-pro ul.b { margin-top:16px; display:grid; gap:8px; }
.zr-pro ul.b li { position:relative; padding-left:18px; font-size:14.5px; line-height:1.6; color:var(--ink-soft); }
.zr-pro ul.b li::before { content:""; position:absolute; left:2px; top:.62em; width:6px; height:6px; border-radius:50%; background:var(--ink); }
.zr-aw { margin-top:20px; display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:8px; }
.zr-aw div { display:flex; gap:12px; align-items:center; padding:14px 16px; border:1px solid var(--line); border-radius:14px; font-size:14px; font-weight:700; line-height:1.45; }
.zr-aw div b { flex:none; font-family:var(--display); font-size:15px; font-weight:900; padding:4px 8px; border-radius:8px; background:var(--ink); color:var(--paper); }
.zr-books { margin-top:14px; display:flex; flex-wrap:wrap; gap:8px; }
.zr-books a { display:inline-flex; align-items:center; min-height:40px; padding:0 14px; border:1px solid var(--line-strong); border-radius:999px; font-size:13.5px; font-weight:600; text-decoration:none; color:var(--ink); }
.zr-books a:hover { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.zr-mini { margin-top:20px; font-size:13px; font-weight:800; color:var(--muted); }

/* 자주 묻는 질문 */
.zr-faq { border-top:2px solid var(--ink); }
.zr-faq details { border-bottom:1px solid var(--line); }
.zr-faq summary { display:flex; justify-content:space-between; align-items:center; gap:16px; min-height:60px; padding:14px 0; cursor:pointer; list-style:none; font-size:16px; font-weight:800; letter-spacing:-.02em; line-height:1.45; }
.zr-faq summary::-webkit-details-marker { display:none; }
.zr-faq summary::after { content:""; flex:none; width:12px; height:12px; border-right:2px solid var(--ink); border-bottom:2px solid var(--ink); transform:rotate(45deg) translateY(-3px); transition:transform .2s; }
.zr-faq details[open] summary::after { transform:rotate(225deg) translateY(-3px); }
.zr-faq details p { padding:0 0 18px; max-width:70ch; font-size:15px; line-height:1.7; color:var(--ink-soft); }

/* 채널 */
.zr-ch { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; }
.zr-ch a { display:flex; align-items:center; gap:12px; min-height:76px; padding:14px 16px; border:1px solid var(--line); border-radius:16px; text-decoration:none; color:var(--ink); transition:border-color .15s; }
.zr-ch a:hover { border-color:var(--ink); }
.zr-ch .ic { flex:none; display:grid; place-items:center; width:42px; height:42px; border-radius:50%; background:var(--mist); }
.zr-ch .ic svg { width:21px; height:21px; }
.zr-ch b { display:block; font-size:15px; font-weight:800; }
.zr-ch span { display:block; font-size:12.5px; color:var(--muted); word-break:break-all; }

/* 다른 과정 */
.zr-others { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; margin-top:16px; }
.zr-others a { display:flex; justify-content:space-between; align-items:center; gap:10px; min-height:64px; padding:14px 18px; border:1px solid var(--line-strong); border-radius:14px; text-decoration:none; color:var(--ink); font-size:16px; font-weight:800; }
.zr-others a small { display:block; font-size:12.5px; color:var(--muted); font-weight:600; }
.zr-others a:hover { border-color:var(--ink); }
.zr-others .zr-ar { width:20px; height:20px; flex:none; }

/* 기업 서비스 */
.zr-vs { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.zr-vs > div { padding:24px; border-radius:18px; border:1px solid var(--line); }
.zr-vs > div.good { background:var(--inkbg); color:var(--inkfg); border-color:var(--inkbg); }
.zr-vs h3 { font-size:19px; font-weight:900; letter-spacing:-.03em; }
.zr-vs ul { margin-top:14px; display:grid; gap:10px; }
.zr-vs li { display:flex; gap:10px; align-items:center; font-size:15px; font-weight:600; }
.zr-vs li::before { content:"×"; flex:none; display:grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--mist); color:var(--muted); font-weight:900; font-size:14px; line-height:1; }
.zr-vs .good li::before { content:"✓"; background:var(--acc); color:var(--acc-ink); }
.zr-weeks { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; counter-reset:w; }
.zr-weeks li { padding:20px; border:1px solid var(--line); border-radius:16px; counter-increment:w; }
.zr-weeks .hd { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.zr-weeks .hd::before { content:counter(w) "주차"; font-size:13px; font-weight:800; padding:3px 10px; border-radius:999px; background:var(--ink); color:var(--paper); }
.zr-weeks .hd span { font-size:12.5px; color:var(--muted); font-weight:700; }
.zr-weeks h3 { margin-top:12px; font-size:17px; line-height:1.4; font-weight:800; letter-spacing:-.025em; }
.zr-weeks ul { margin-top:10px; display:grid; gap:6px; }
.zr-weeks ul li { padding:0 0 0 14px; border:0; border-radius:0; position:relative; font-size:14px; color:var(--ink-soft); line-height:1.55; counter-increment:none; }
.zr-weeks ul li::before { content:""; position:absolute; left:0; top:.62em; width:5px; height:5px; border-radius:50%; background:var(--muted); }
.zr-notes { margin-top:14px; display:grid; gap:4px; font-size:13.5px; color:var(--muted); }
.zr-plans { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-plan { display:flex; flex-direction:column; padding:24px; border:1px solid var(--line-strong); border-radius:18px; }
.zr-plan.hot { border:2px solid var(--ink); }
.zr-plan .who { font-size:13px; font-weight:700; color:var(--muted); }
.zr-plan h3 { margin-top:4px; font-size:22px; font-weight:900; letter-spacing:-.03em; }
.zr-plan ul { margin-top:14px; display:grid; gap:8px; }
.zr-plan li { display:flex; gap:8px; align-items:flex-start; font-size:14.5px; line-height:1.5; }
.zr-plan li svg { flex:none; width:18px; height:18px; margin-top:2px; }
.zr-plan .pr { margin-top:auto; padding-top:18px; border-top:1px solid var(--line); font-size:17px; font-weight:900; }
.zr-plan .pr small { display:block; font-size:13px; color:var(--muted); font-weight:600; }
.zr-plan .pin { align-self:flex-start; margin-bottom:8px; font-size:12px; font-weight:800; padding:3px 10px; border-radius:999px; background:var(--acc); color:var(--acc-ink); }
.zr-roi { margin-top:12px; display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.zr-roi div { padding:18px 20px; border-radius:16px; background:var(--mist); }
.zr-roi b { display:block; font-size:16px; font-weight:800; }
.zr-roi span { display:block; margin-top:4px; font-size:14px; color:var(--ink-soft); }

.zr-end { padding-bottom:24px; }
body { padding-bottom:96px; }

/* ── 태블릿 ── */
@media (max-width: 960px) {
  .zr-sits { grid-template-columns:1fr 1fr; }
  .zr-pk { grid-template-columns:1fr; }
  .zr-out { position:static; }
  .zr-cards, .zr-tools, .zr-grid3, .zr-rvs, .zr-pains, .zr-plans, .zr-weeks { grid-template-columns:1fr 1fr; }
  .zr-steps { grid-template-columns:1fr 1fr; }
  .zr-ch { grid-template-columns:1fr 1fr; }
  .zr-pro { grid-template-columns:200px minmax(0,1fr); gap:24px; }
  .zr-band { grid-template-columns:1fr; padding:32px 28px; }
}
/* ── TEAM조로 가로 넘김 ── */
.zr-pledge { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; margin:0 0 22px; counter-reset:pl; }
.zr-pledge li { position:relative; padding:14px 16px 14px 46px; border-radius:14px; background:var(--mist); border:1px solid var(--line); font-size:14px; font-weight:700; line-height:1.5; counter-increment:pl; }
.zr-pledge li::before { content:counter(pl); position:absolute; left:14px; top:13px; display:grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--ink); color:var(--paper); font-family:var(--display); font-size:12.5px; font-weight:900; }
.zr-tm-bar { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:14px; }
.zr-tm-tabs { display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; -webkit-overflow-scrolling:touch; padding:2px; }
.zr-tm-tabs::-webkit-scrollbar { display:none; }
.zr-tm-tabs button { flex:none; min-height:40px; padding:0 15px; border-radius:999px; border:1px solid var(--line-strong); background:transparent; color:var(--ink); font:inherit; font-size:14px; font-weight:700; cursor:pointer; white-space:nowrap; transition:background .15s, color .15s, border-color .15s; }
.zr-tm-tabs button small { margin-left:4px; font-size:12px; font-weight:600; color:var(--muted); }
.zr-tm-tabs button:hover { border-color:var(--ink); }
.zr-tm-tabs button[aria-selected="true"] { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.zr-tm-tabs button[aria-selected="true"] small { color:inherit; opacity:.75; }
.zr-tm-nav { flex:none; display:flex; align-items:center; gap:8px; }
.zr-tm-n { min-width:44px; text-align:center; font-family:var(--display); font-size:14px; font-weight:800; color:var(--muted); font-variant-numeric:tabular-nums; }
.zr-tm-nav button { display:grid; place-items:center; width:44px; height:44px; border-radius:50%; border:1.5px solid var(--line-strong); background:var(--paper); color:var(--ink); cursor:pointer; transition:background .15s, color .15s, border-color .15s, opacity .15s; }
.zr-tm-nav button:hover:not(:disabled) { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.zr-tm-nav button:disabled { opacity:.35; cursor:default; }
.zr-tm-nav svg { width:18px; height:18px; }
.zr-team { position:relative; display:flex; align-items:flex-start; gap:16px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-behavior:smooth; overscroll-behavior-x:contain; scrollbar-width:none; -webkit-overflow-scrolling:touch; padding:2px 2px 6px; outline:none; }
.zr-team::-webkit-scrollbar { display:none; }
.zr-team:focus-visible { outline:2px solid var(--ink); outline-offset:4px; border-radius:22px; }
.zr-tm { flex:0 0 calc(100% - 72px); scroll-snap-align:start; scroll-snap-stop:always; display:flex; flex-direction:column; padding:28px; border:1px solid var(--line-strong); border-radius:22px; background:var(--paper); transition:opacity .25s; }
.zr-tm:not(.on) { opacity:.55; }
.zr-tm .zr-pro { grid-template-columns:240px minmax(0,1fr); }
.zr-tm .hd { display:grid; grid-template-columns:132px minmax(0,1fr); gap:24px; align-items:center; }
.zr-tm .hd .ph { width:132px; aspect-ratio:1; border-radius:50%; overflow:hidden; background:#fff; border:1px solid var(--line); }
.zr-tm .hd .ph img { width:100%; height:100%; object-fit:cover; display:block; }
.zr-tm .k { font-family:var(--display); font-size:12px; font-weight:800; letter-spacing:.08em; color:var(--muted); }
.zr-tm h3 { margin-top:4px; font-size:28px; font-weight:900; letter-spacing:-.04em; }
.zr-tm .rl { display:inline-block; margin-top:8px; padding:5px 12px; border-radius:999px; background:var(--acc); color:var(--acc-ink); font-size:13px; font-weight:800; line-height:1.4; }
.zr-tm .q { margin-top:22px; font-size:19px; font-weight:800; line-height:1.45; letter-spacing:-.03em; }
.zr-tm .q::before { content:"“"; margin-right:2px; color:var(--muted); }
.zr-tm .q::after { content:"”"; margin-left:2px; color:var(--muted); }
.zr-tm .intro { margin-top:10px; font-size:15px; line-height:1.75; color:var(--ink-soft); }
.zr-tm .tg { margin-top:14px; display:flex; flex-wrap:wrap; gap:6px; }
.zr-tm .tg span { display:inline-flex; align-items:center; min-height:30px; padding:0 12px; border-radius:999px; border:1px solid var(--line-strong); font-size:13px; font-weight:700; }
.zr-tm .nums { margin-top:18px; display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); border:1px solid var(--line); border-radius:16px; overflow:hidden; }
.zr-tm .nums div { padding:14px 12px; text-align:center; }
.zr-tm .nums div + div { border-left:1px solid var(--line); }

.zr-tm .nums b { display:block; font-family:var(--display); font-size:24px; font-weight:900; letter-spacing:-.02em; line-height:1.1; }
.zr-tm .nums span { display:block; margin-top:4px; font-size:12.5px; font-weight:700; color:var(--muted); }
.zr-tm .cols { margin-top:22px; padding-top:20px; border-top:1px solid var(--line); display:grid; grid-template-columns:1fr 1fr; gap:28px; }
.zr-tm .cols .zr-mini { margin-top:0; }
.zr-tm .cols ul { margin-top:8px; display:grid; gap:7px; }
.zr-tm .cols li { position:relative; padding-left:14px; font-size:14px; line-height:1.55; color:var(--ink-soft); }
.zr-tm .cols li::before { content:""; position:absolute; left:0; top:.65em; width:5px; height:5px; border-radius:50%; background:var(--ink); }
.zr-tm-hint { margin-top:12px; display:flex; align-items:center; justify-content:center; gap:6px; font-size:13px; font-weight:600; color:var(--muted); }
.zr-tm-hint .t { display:none; }
@media (hover:none), (pointer:coarse) { .zr-tm-hint .m { display:none; } .zr-tm-hint .t { display:inline; } }
@media (prefers-reduced-motion: reduce) { .zr-team { scroll-behavior:auto; } .zr-tm { transition:none; } }
@media (max-width: 960px) {
  .zr-pledge { grid-template-columns:1fr; }
  .zr-tm .zr-pro { grid-template-columns:180px minmax(0,1fr); }
  .zr-tm .cols { grid-template-columns:1fr; gap:16px; }
}
/* ── 폰 ── */
@media (max-width: 640px) {
  .zr-tm-bar { flex-direction:column; align-items:stretch; gap:10px; }
  .zr-tm-tabs { margin:0 -20px; padding:2px 20px; }
  .zr-tm-nav { justify-content:space-between; }
  .zr-team { margin:0 -20px; padding:2px 20px 6px; scroll-padding:0 20px; gap:12px; }
  .zr-tm { flex-basis:calc(100% - 28px); padding:20px 18px; border-radius:18px; }
  .zr-tm:not(.on) { opacity:.6; }
  .zr-tm .zr-pro { grid-template-columns:1fr; }
  .zr-tm .hd { grid-template-columns:84px minmax(0,1fr); gap:14px; }
  .zr-tm .hd .ph { width:84px; }
  .zr-tm h3 { font-size:23px; }
  .zr-tm .rl { font-size:12px; padding:4px 10px; }
  .zr-tm .q { margin-top:16px; font-size:17px; }
  .zr-tm .intro { font-size:14.5px; }
  .zr-tm .nums b { font-size:20px; }
  .zr-tm .nums span { font-size:11.5px; }
  .zr-pledge li { font-size:13.5px; }
  .zr-sec { padding-top:48px; scroll-margin-top:110px; }
  .zr-h { margin-bottom:16px; }
  .zr-h h2 { font-size:22px; line-height:1.32; }
  .zr-h p { font-size:14.5px; margin-top:8px; }
  .zr-hero { padding:20px 0 0; }
  main.zr-main h1.zr-t { margin-top:14px; }
  .zr-lede { font-size:15px; margin-top:10px; }
  .zr-cta { margin-top:18px; }
  .zr-cta .zr-btn { flex:1 1 0; min-width:0; padding:0 14px; font-size:14.5px; }
  .zr-stats { grid-template-columns:1fr 1fr; margin-top:24px; }
  .zr-stats > div { padding:12px 12px 12px 0; border-bottom:1px solid var(--line); }
  .zr-stats > div + div { padding-left:0; border-left:0; }
  .zr-stats > div:nth-child(even) { padding-left:14px; border-left:1px solid var(--line); }
  .zr-stats b { font-size:26px; }
  .zr-sits { grid-template-columns:1fr; gap:8px; }
  .zr-sit { min-height:0; display:grid; grid-template-columns:minmax(0,1fr) auto; grid-template-rows:auto auto auto; column-gap:12px; padding:16px 16px 16px 18px; border-radius:16px; }
  .zr-sit .q { grid-column:1; font-size:12.5px; }
  .zr-sit b { grid-column:1; margin-top:2px; font-size:20px; }
  .zr-sit p { grid-column:1; margin-top:4px; font-size:13.5px; }
  .zr-sit .m { grid-column:2; grid-row:1 / 4; margin:0; padding:0; align-self:center; }
  .zr-sit .m span { display:none; }
  .zr-pk-in { padding:18px; border-radius:16px; }
  .zr-seg button { min-height:56px; padding:8px 12px; }
  .zr-out { padding:20px 18px; border-radius:16px; }
  .zr-out .ph { min-height:140px; }
  .zr-out h3 { font-size:19px; }
  .zr-out li { font-size:14.5px; }
  .zr-out .act .zr-btn { flex:1 1 100%; }
  .zr-cards, .zr-tools, .zr-pains, .zr-plans, .zr-weeks, .zr-roi, .zr-others, .zr-vs { grid-template-columns:1fr; gap:8px; }
  /* 합격·후기 카드는 옆으로 밀어 보기 (세로로 길어지지 않게) */
  .zr-grid3 { display:flex; gap:8px; overflow-x:auto; scroll-snap-type:x mandatory; margin-inline:-20px; padding:0 20px 4px; scrollbar-width:none; }
  .zr-grid3::-webkit-scrollbar { display:none; }
  .zr-grid3 > * { flex:0 0 84%; scroll-snap-align:start; scroll-margin-left:20px; }
  .zr-steps { grid-template-columns:1fr; gap:0; }
  .zr-steps li { padding:14px 0 16px; border-top:1px solid var(--line); }
  .zr-steps li:first-child { border-top:2px solid var(--ink); }
  .zr-rvs { grid-template-columns:1fr; gap:8px; }
  .zr-rf { flex-wrap:nowrap; overflow-x:auto; margin-inline:-20px; padding:0 20px 2px; scrollbar-width:none; }
  .zr-rf::-webkit-scrollbar { display:none; }
  .zr-rf button { flex:none; }
  .zr-card, .zr-rv { padding:18px; }
  .zr-pains p { padding:16px 18px; font-size:15.5px; }
  .zr-cur li { grid-template-columns:52px minmax(0,1fr); gap:4px 12px; padding:14px 0; }
  .zr-cur .no b { font-size:20px; }
  .zr-cur .hw { grid-column:2; justify-self:start; margin-top:6px; min-height:28px; font-size:12.5px; }
  .zr-tool { min-height:72px; }
  .zr-pro { grid-template-columns:1fr; gap:18px; }
  .zr-pro .ph { width:120px; border-radius:50%; }
  .zr-pro h3 { font-size:24px; }
  .zr-aw { grid-template-columns:1fr; }
  .zr-ch { grid-template-columns:1fr; gap:8px; }
  .zr-ch a { min-height:64px; }
  .zr-band { margin-top:48px; padding:26px 22px; border-radius:18px; }
  .zr-band h2 { font-size:24px; }
  .zr-band .zr-cta .zr-btn { flex:1 1 100%; }
  .zr-ind span { min-height:36px; padding:0 13px; font-size:13.5px; }
  .zr-faq summary { font-size:15px; min-height:56px; }
  .zr-faq details p { font-size:14.5px; }
  body { padding-bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important; }
}
@media (prefers-reduced-motion: reduce) { .zr-sit, .zr-sit .m .zr-ar { transition:none; } }
/* ══ 12-30 가안: 겹친 상자·태그를 뺌, 머리는 다른 페이지와 같은 틀 ══ */
/* 시작선·폭: 직무 사전(.v2-in)·연봉·회사 판단과 같게 */
.zr-w { max-width:1320px; }
.zr-hero { padding:clamp(20px, 2.6vw, 36px) 0 28px; border-bottom:1px solid var(--line); }
main.zr-main h1.zr-t { margin-top:12px; font-family:var(--display); font-size:clamp(38px, 6vw, 76.8px); line-height:.96; letter-spacing:-.04em; }   /* dz.js 가 85% 로 줄여 65.3px */
main.zr-main h1.zr-t .thin { font-weight:500; font-size:.46em; letter-spacing:-.03em; color:var(--ink-soft); margin-bottom:12px; line-height:1.15; }
main.zr-main h1.zr-t em { background:linear-gradient(transparent 68%, var(--mark) 68%); }
.zr-lede { margin-top:22px; max-width:58ch; font-size:16px; line-height:1.7; }
.zr-note { margin-top:8px; font-size:13px; font-weight:700; color:var(--muted); }
.z-stats { margin:0; display:grid; border-top:1px solid var(--ink); }
.z-stats > div { display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding:10px 0; border-bottom:1px solid var(--line); }
.z-stats dt { font-size:13px; font-weight:700; color:var(--muted); }
.z-stats dd { margin:0; font-family:var(--display); font-size:24px; font-weight:900; letter-spacing:-.03em; line-height:1; font-variant-numeric:tabular-nums; }
.z-stats dd small { margin-left:3px; font-family:var(--font); font-size:13px; font-weight:700; letter-spacing:0; color:var(--muted); }
@media (min-width:961px) {
  .zr-hero .has-st { display:grid; grid-template-columns:minmax(0,1fr) 300px; column-gap:40px; }
  .zr-hero .has-st .z-stats { grid-column:2; grid-row:1 / 3; align-self:end; }
}
@media (max-width:960px) { .z-stats { grid-template-columns:1fr 1fr; gap:0 24px; margin-top:24px; } }
/* 첫 화면: 버튼은 조금 아래로, 머리 아래 줄과 첫 구역 제목은 가깝게 (12-30) */
.zr-hero .zr-cta { margin-top:44px; }
.zr-hero + .zr-w > .zr-sec:first-child { padding-top:36px; }
/* 구역 제목: 연봉 연구소·직무 진단과 같은 크기 */
.zr-h { max-width:none; } .zr-h p { max-width:760px; }
.zr-h h2 { font-size:clamp(22px, 2.8vw, 36px); }
/* 이름표·과제 알약 → 글자 */
.zr-tm .rl,.zr-pro .role,.zr-cur .hw { padding:0; border:0; background:none; color:var(--muted); min-height:0; font-weight:700; }
/* 고르는 단추 → 밑줄 글자 */
.zr-rf,.zr-tm-tabs{gap:4px 22px;padding:0}
.zr-rf button,.zr-tm-tabs button{min-height:44px;padding:0;border:0!important;border-radius:0;background:none!important;color:var(--muted)!important;font-size:15px}
.zr-rf button.on,.zr-tm-tabs button[aria-selected=true]{color:var(--ink)!important;box-shadow:inset 0 -3px var(--ink)}
.zr-tm-nav button{border-color:transparent}
/* 상자 속 상자 → 글 */
.zr-pro .letter,.zr-tm .q{border:0!important;background:none!important;padding:0!important;border-radius:0!important}
.zr-pro .letter{font-weight:700;font-size:18px}
.zr-pro .ph,.zr-tm .ph{border-radius:14px}
.zr-aw{gap:0;margin-top:8px}.zr-aw div{border:0;padding:6px 0}.zr-aw div b{background:none;color:var(--ink);padding:0;border-radius:0}
/* 저서: 줄 하나에 한 권, 오른쪽 화살표 */
.zr-books{display:grid;gap:0;margin-top:8px;border-bottom:1px solid var(--line)}.zr-books a{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:0;border:0;border-top:1px solid var(--line);border-radius:0;font-size:15px;font-weight:700;text-decoration:none}.zr-books a svg{flex:none;width:16px;height:16px;color:var(--muted)}.zr-books a:hover{background:none;color:var(--ink);border-color:var(--line);text-decoration:underline;text-underline-offset:4px}
/* 컨설턴트 카드: 높이를 모두 같게 */
.zr-team{align-items:stretch}
/* 상황 × 직무: 바깥 상자를 빼고 답 상자 하나만 */
.zr-pk{gap:32px}.zr-pk-in{padding:0;border:0;border-radius:0;background:none}
.zr-seg{gap:0;grid-template-columns:1fr 1fr;border:1.5px solid var(--line-strong);border-radius:14px;overflow:hidden}
.zr-seg button{border:0;border-radius:0!important;padding:12px 16px}.zr-seg button:nth-child(even){border-left:1px solid var(--line)}.zr-seg button:nth-child(n+3){border-top:1px solid var(--line)}
.zr-out{min-height:0}
/* 카드: 모두 같은 테두리 하나로 */
.zr-sit,.zr-card,.zr-rv,.zr-tm,.zr-ch a,.zr-tool,.zr-others a,.zr-weeks>li,.zr-plan{border:1px solid var(--line-strong);border-radius:16px}
.zr-rv .ft{border-top:1px solid var(--line)}
.zr-grid3,.zr-rvs,.zr-cards,.zr-sits,.zr-ch,.zr-tools,.zr-others,.zr-weeks,.zr-plans{gap:16px}
/* 과정: 고민은 상자 없이 */
.zr-pains{gap:24px 32px}.zr-pains p{padding:0;border:0;background:none;border-radius:0;font-size:18px}
/* 기업 서비스 */
.zr-weeks .hd::before{background:none;color:var(--ink);padding:0;border-radius:0}.zr-roi{margin-top:24px}.zr-roi div{padding:0;background:none;border-radius:0}
/* 글자 크기: 비슷한 것끼리 합침 (13·15·18) */
.zr-h .k,.zr-sit .q,.zr-sit .m,.zr-seg button,.zr-pk-in .lab small,.zr-pk-in .lab i,.zr-rv .mt,.zr-rv .ft,.zr-rf button small,.zr-tm-tabs button small,.zr-ch span,.zr-out .meta,.zr-out li::before,.zr-steps li::before,.zr-pro h3 small,.zr-tm .nums span,.zr-tm .rl,.zr-pro .role,.zr-cur .hw,.zr-cur .no,.zr-tool span,.zr-others a small,.zr-weeks .hd span,.zr-plan .who,.zr-plan .pr small,.zr-notes,.zr-tm-hint,.zr-rvmore small,.zr-mini,.zr-tm .hd .k,.zr-card .l,.zr-books a,.zr-tm-n{font-size:13px}
.zr-sit p,.zr-seg button b,.zr-pk-in .lab,.zr-out li,.zr-card p,.zr-steps p,.zr-pro ul.b li,.zr-aw div,.zr-aw div b,.zr-tm .intro,.zr-tm .cols li,.zr-ch b,.zr-cur p,.zr-weeks ul li,.zr-plan li,.zr-roi span,.zr-faq summary,.zr-rf button,.zr-tm-tabs button,.zr-h .zr-more,.zr-sub-lab,.zr-roi b,.zr-tool b,.zr-others a,.zr-sel select{font-size:15px}
.zr-rv h3,.zr-card h3,.zr-steps h3,.zr-tm .q,.zr-pro .letter,.zr-cur h3,.zr-weeks h3,.zr-pains p,.zr-vs h3,.zr-plan .pr{font-size:18px}
.zr-sit b,.zr-out h3,.zr-pro h3,.zr-tm .hd h3,.zr-cur .no b,.zr-plan h3,.zr-tm .nums b{font-size:24px}
.zr-card h3{margin-top:0}.zr-plan ul{margin-bottom:18px}
@media (max-width:640px) {
  .zr-hero { padding:20px 0 24px; }
  .zr-hero .zr-cta { margin-top:28px; }
  html[data-dzp] dl.z-stats:has(> :nth-child(3):last-child) { grid-template-columns:repeat(3, minmax(0,1fr)) !important; gap:0 14px !important; }
  .zr-hero + .zr-w > .zr-sec:first-child { padding-top:24px; }
  main.zr-main h1.zr-t { margin-top:0; }
  .zr-lede { margin-top:10px; font-size:13.5px; line-height:1.6; color:var(--muted); }
  .zr-h h2 { font-size:22px; }
  .zr-sel select { font-size:16px; }
  .zr-rf,.zr-tm-tabs { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; padding-inline:20px; }
  .zr-rf button,.zr-tm-tabs button { flex:none; }
  .zr-tm-nav button { width:44px; }
  .zr-ch { grid-template-columns:1fr 1fr; gap:10px; } .zr-ch a { min-height:64px; padding:12px 14px; }
}

/* ── 3D 그림 (12-30) ── */
.z3{display:block;height:auto;object-fit:contain;user-select:none;-webkit-user-drag:none}
:root{--z3p:linear-gradient(160deg,#f3f6e9,#dde8c2)}
:root[data-theme="dark"]{--z3p:linear-gradient(160deg,#dfe6cf,#b9c896)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--z3p:linear-gradient(160deg,#dfe6cf,#b9c896)}}
/* 검은 바탕 위: 가장자리를 밝게 */
:root[data-theme="dark"] .zr-main .z3{filter:drop-shadow(0 0 1px rgba(255,255,255,.9)) drop-shadow(0 0 5px rgba(255,255,255,.16))}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .zr-main .z3{filter:drop-shadow(0 0 1px rgba(255,255,255,.9)) drop-shadow(0 0 5px rgba(255,255,255,.16))}}
.zr-main .zr-out .z3{filter:drop-shadow(0 0 1px rgba(255,255,255,.85)) drop-shadow(0 0 5px rgba(255,255,255,.14))}
.zr-main .zr-art .z3,.zr-main .zr-sit .art .z3{filter:none!important}
:root[data-theme="dark"] .zr-main .zr-out .z3{filter:none}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .zr-main .zr-out .z3{filter:none}}
/* 첫 화면 장면 */
.zr-art{overflow:hidden;border-radius:24px;background:var(--z3p)}
.zr-art .z3{width:100%;padding:18px 14px 10px}
@media (min-width:961px){.zr-hero .has-art{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,520px);column-gap:40px;align-items:center}
.zr-hero .has-art .hd{align-self:end}.zr-hero .has-art .zr-art{grid-column:2;grid-row:1 / 3}.zr-hero .has-art .zr-cta{align-self:start}
main.zr-main .has-art h1.zr-t{font-size:clamp(38px,4.7vw,62px)}}
@media (max-width:960px){.zr-hero .has-art .zr-art{margin-top:18px}.zr-hero .has-art .zr-cta{margin-top:18px}}
/* 상황 카드 */
.zr-sit .art{display:block;margin:-20px -20px 18px;border-radius:15px 15px 0 0;background:var(--z3p);overflow:hidden}
.zr-sit .art .z3{width:100%;padding:14px 12px 6px;transition:transform .35s cubic-bezier(.2,.8,.3,1.2)}
.zr-sit:hover .art .z3{transform:scale(1.05) translateY(-2px)}
/* 카드·고민·회차·도구 */
.zr-card.pc .z3{width:104px;margin:-4px 0 14px -6px;transition:transform .35s cubic-bezier(.2,.8,.3,1.4)}
.zr-card.pc:hover .z3,.zr-tool:hover .z3,.zr-cur li:hover .z3,.zr-pains>div:hover .z3,.zr-steps li:hover .z3{transform:rotate(-5deg) scale(1.07)}
.zr-pains .z3,.zr-steps .z3,.zr-cur .z3,.zr-tool .z3{transition:transform .35s cubic-bezier(.2,.8,.3,1.4)}
.zr-pains>div{display:flex;align-items:center;gap:16px}.zr-pains .z3{width:92px;flex:none}.zr-pains p{margin:0}
.zr-steps .z3{width:88px;margin:0 0 10px -4px}
.zr-cur li>.z3{width:64px;flex:none}
.zr-cur li{grid-template-columns:64px 52px minmax(0,1fr) minmax(0,260px)!important;align-items:center!important}
.zr-tool .z3{width:60px;flex:none}.zr-tool{justify-content:flex-start!important;gap:14px}.zr-tool>div{flex:1;min-width:0}
.zr-others a{padding-block:0!important;overflow:hidden}.zr-others .z3{width:64px;height:92px;object-fit:cover;object-position:50% 8%;margin:12px 0 0 -4px;align-self:flex-end;flex:none}.zr-others a>span{flex:1}
.zr-weeks .hd{display:flex;align-items:center;justify-content:flex-start!important;gap:8px}.zr-weeks .hd .z3{width:72px;margin:-6px -4px 0 auto}
/* 상황 × 직무 답 상자 */
@media (min-width:961px){.zr-pk-in{position:sticky;top:calc(132px + env(safe-area-inset-top,0px))}.zr-out{position:static}}
.zr-mix{display:grid;grid-template-columns:150px minmax(0,1fr);gap:20px;align-items:center;margin-bottom:6px}
.zr-mix .pp{position:relative;height:172px}
.zr-mix .p{position:absolute;left:0;bottom:0;width:auto;height:172px}
.zr-mix .g{position:absolute;right:-4px;bottom:0;width:84px;animation:zrPop .45s cubic-bezier(.2,.9,.3,1.5)}
.zr-mix .g.q{opacity:.35}
.zr-mix .tg{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px}
.zr-mix .tg b{padding:4px 11px;border:1px solid var(--inkline);border-radius:999px;font-weight:700}.zr-mix .tg b.j{background:var(--acc);border-color:var(--acc);color:var(--acc-ink)}
.zr-mix .tg i{font-style:normal;font-weight:800}
.zr-out .zr-mix h3{margin-top:12px}
.zr-out li.ic{display:grid;grid-template-columns:58px minmax(0,1fr);column-gap:14px;padding:12px 0 0;border-top:1px solid var(--inkline)}
.zr-out ol:has(>.ic){gap:12px}
.zr-out li.ic::before{display:none}
.zr-out li.ic .z3{grid-row:1 / 3;width:58px;align-self:center}
.zr-out li.ic .lb{font-size:13px;font-weight:800;line-height:1.4;color:var(--acc)}
:root[data-theme="dark"] .zr-out li.ic .lb{color:var(--inkfg)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .zr-out li.ic .lb{color:var(--inkfg)}}
.zr-out li.ic .tx{line-height:1.6}
.zr-out li.ic{animation:zrIn .4s both}.zr-out li.ic:nth-child(2){animation-delay:.05s}.zr-out li.ic:nth-child(3){animation-delay:.1s}.zr-out li.ic:nth-child(4){animation-delay:.15s}.zr-out li.ic:nth-child(5){animation-delay:.2s}
@keyframes zrIn{from{opacity:0;transform:translateY(8px)}}
@keyframes zrPop{from{opacity:0;transform:scale(.4) rotate(-20deg)}}
@keyframes zrFloat{50%{transform:translateY(-7px)}}
@media (prefers-reduced-motion:no-preference){.zr-art .z3{animation:zrFloat 5s ease-in-out infinite}}
@media (prefers-reduced-motion:reduce){.zr-main .z3,.zr-out li.ic{animation:none!important;transition:none!important}}
@media (max-width:640px){
  .zr-sits{grid-template-columns:1fr 1fr!important;gap:10px!important}
  .zr-sit{display:flex!important;flex-direction:column!important;padding:16px 14px 14px!important;min-height:0!important}.zr-sit>*{width:auto!important}.zr-sit .art{margin:-16px -14px 12px;align-self:stretch}.zr-sit .q{font-size:12.5px!important}.zr-sit b{font-size:19px!important;margin-top:2px!important}.zr-sit p{font-size:14px!important;margin-top:4px!important}.zr-sit .m{display:flex!important;width:100%!important;margin-top:auto!important;padding-top:10px!important;justify-content:space-between!important}.zr-sit .art .z3{padding:10px 6px 4px}
  .zr-card.pc{display:grid;grid-template-columns:76px minmax(0,1fr);column-gap:14px;align-items:start}.zr-card.pc .z3{width:76px;margin:0;grid-row:1 / 4}.zr-card.pc>:not(.z3){grid-column:2}
  .zr-pains{gap:14px!important}.zr-pains .z3{width:72px}
  .zr-cur li{grid-template-columns:56px minmax(0,1fr)!important;column-gap:14px!important}.zr-cur li>.z3{width:56px;grid-row:1 / 4;grid-column:1}.zr-cur li>.no,.zr-cur li>div,.zr-cur li>.hw{grid-column:2!important;grid-row:auto!important}
  .zr-cur .no{display:flex;align-items:baseline;gap:5px}.zr-cur .no b{font-size:15px!important}
  .zr-mix{grid-template-columns:104px minmax(0,1fr);gap:14px}.zr-mix .pp{height:128px}.zr-mix .p{height:128px}.zr-mix .g{width:58px}.zr-mix h3{font-size:18px!important}
  .zr-out li.ic{grid-template-columns:48px minmax(0,1fr);column-gap:12px}.zr-out li.ic .z3{width:48px;align-self:start}
}
"""

PICKER_JS = r"""
(function () {
  var root = document.getElementById('zrPk'); if (!root) return;
  var D = JSON.parse(document.getElementById('zr-pk-data').textContent);
  var byId = {}; D.jobs.forEach(function (j) { byId[j.i] = j; });
  var UND = '__und', CHG = '__chg';
  var $ = function (s) { return root.querySelector(s); };
  var fixed = root.getAttribute('data-fixed') || '';
  var S = fixed || 'new', touched = !!fixed;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var IC = D.ic;
  function pic(n, c) { return n ? '<img class="z3' + (c ? ' ' + c : '') + '" src="/assets/z3d/' + n + '.webp" alt="" width="240" height="240" decoding="async">' : ''; }
  // 머리 그림: 내 상황 인물 + 직무 묶음 소품
  function mix(g, a, b) { return '<div class="zr-mix"><div class="pp">' + pic('p_' + S, 'p') + pic(g || 'compass', 'g' + (g ? '' : ' q')) + '</div><div class="tt"><span class="tg"><b>' + esc(a) + '</b>' + (b ? '<i>×</i><b class="j">' + esc(b) + '</b>' : '') + '</span>'; }
  function NM(x) { return String(x || '').replace(/\s*\([^)]*\)/g, '').trim(); }
  // 받침: 0 없음, 그 밖 있음 (8 = ㄹ). 영문·숫자는 끝 글자로 어림
  function bat(w) { var c = String(w).replace(/[^가-힣A-Za-z0-9]+$/, '').slice(-1), code = c.charCodeAt(0) - 44032; if (code >= 0 && code <= 11171) return code % 28; return /[lmnrLMNR0136780]$/.test(c) ? 1 : 0; }
  function josa(w, pair) { var b = bat(w), p = pair.split('/'); if (pair === '으로/로') return (b && b !== 8) ? '으로' : '로'; return b ? p[0] : p[1]; }
  function tpl(s, V) {
    return String(s).replace(/\{([^}:|]+)([:|])?([^}]*)\}/g, function (m, k, op, pair) {
      var v = V[k]; if (v == null) return m;
      if (!op) return esc(v);
      return op === ':' ? esc(v) + josa(v, pair) : josa(v, pair);
    });
  }
  function fill(sel, extra, blank) {
    var h = blank ? '<option value="">' + blank + '</option>' : '';
    extra.forEach(function (e) { h += '<option value="' + e[0] + '">' + e[1] + '</option>'; });
    var cur = '';
    D.jobs.forEach(function (j) {
      if (j.g !== cur) { if (cur) h += '</optgroup>'; cur = j.g; h += '<optgroup label="' + esc(D.groups[j.g] || j.g) + '">'; }
      h += '<option value="' + j.i + '">' + esc(j.n) + '</option>';
    });
    sel.innerHTML = h + '</optgroup>';
  }
  fill($('#zrJob'), [[UND, '아직 정하지 못했어요'], [CHG, '지금 직무를 바꾸고 싶어요']], '직무를 고르세요');
  fill($('#zrCur'), [], '고르세요');
  fill($('#zrTo'), [[UND, '아직 몰라요']], '고르세요');
  var segs = root.querySelectorAll('.zr-seg button');
  function setS(v, quiet) {
    S = v;
    segs.forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-s') === v ? 'true' : 'false'); });
    $('#zrCurLbl').textContent = v === 'new' ? '준비하던 직무는?' : '지금 하는 직무는?';
    var o = $('#zrJob').querySelector('option[value="' + CHG + '"]'); if (o) o.textContent = v === 'new' ? '준비하던 직무를 바꾸고 싶어요' : '지금 직무를 바꾸고 싶어요';
    if (!quiet) draw();
  }
  segs.forEach(function (b) { b.addEventListener('click', function () { touched = true; setS(b.getAttribute('data-s')); }); });
  ['#zrJob', '#zrCur', '#zrTo'].forEach(function (s) { $(s).addEventListener('change', draw); });
  function near(c, t) { return (c.t || []).indexOf(t.i) >= 0 || (t.t || []).indexOf(c.i) >= 0 || c.g === t.g; }
  function save() {
    try {
      var u = new URL(location.href), q = u.searchParams;
      ['s', 'job', 'cur', 'to'].forEach(function (k) { q.delete(k); });
      if (S && !fixed && (touched || $('#zrJob').value)) q.set('s', S);
      var v = $('#zrJob').value; if (v) q.set('job', v === UND ? 'und' : v === CHG ? 'chg' : v);
      if (v === CHG) { if ($('#zrCur').value) q.set('cur', $('#zrCur').value); if ($('#zrTo').value) q.set('to', $('#zrTo').value === UND ? 'und' : $('#zrTo').value); }
      history.replaceState(null, '', u.pathname + (q.toString() ? '?' + q.toString() : '') + u.hash);
    } catch (e) {}
  }
  function applyUrl(job, cur, to) {
    var q = new URLSearchParams(location.search);
    q.set('s', S);
    if (job) q.set('job', job);
    if (cur) q.set('cur', cur);
    if (to) q.set('to', to);
    q.set('from', fixed ? 'course' : 'zorro');
    return D.apply + '?' + q.toString().replace(/(^|&)(src|utm_[a-z]+)=[^&]*/g, '');
  }
  function draw() {
    var out = $('#zrOut'), v = $('#zrJob').value;
    $('#zrChg').hidden = v !== CHG;
    save();
    if (!v) {   // 직무를 고르기 전: 그 과정의 핵심 3가지
      var b0 = D.courses[S];
      out.innerHTML = mix('', b0.name, '') + '<h3>' + esc(b0.lines.join(' ')) + '</h3></div></div><ol>' + b0.checks.map(function (x, i) { return '<li class="ic">' + pic(D.ci[S][i]) + '<span class="lb">' + esc(x[0]) + '</span><span class="tx">' + esc(x[1]) + '</span></li>'; }).join('') + '</ol>'
        + '<p class="meta">직무까지 고르면 내 상황과 직무를 섞은 어필 포인트 5개로 바뀝니다.</p>'
        + '<div class="act"><a class="zr-btn pri" href="' + esc(applyUrl('', '', '')) + '">무료 상담 신청하기</a></div>';
      return;
    }
    var li = function (x, V) { return Array.isArray(x) ? [x[0], tpl(x[1], V || {})] : ['', tpl(x, V || {})]; };
    var C = D.courses[S], T = D.t, h, p, dr = false, tools = ['jobs', 'interview'], job = '', cur = '', to = '';
    var career = S === 'car' || S === 'quit';
    if (v === UND) {
      h = T.undecided.h; p = T.undecided.p.concat(T.undecided.s[S]).map(function (x) { return li(x); });
      tools = ['fit', 'jobs']; job = 'und';
    } else if (v === CHG) {
      var c = byId[$('#zrCur').value], tv = $('#zrTo').value, t = byId[tv];
      if (!c) { out.innerHTML = '<div class="ph"><div><b>' + esc($('#zrCurLbl').textContent) + '</b>지금 직무를 고르면 나옵니다.</div></div>'; return; }
      var V = { '지금직무': NM(c.n), '지금역량': c.s[0] || '지금 역량', '지금숫자': c.q[1], '지금경험': c.q[2], '서류': S === 'new' || S === 'old' ? '자소서' : '경력기술서' };
      cur = c.i; job = 'chg';
      if (!t) {
        V['이어진직무'] = (c.t || []).map(function (x) { return byId[x]; }).filter(Boolean).slice(0, 3).map(function (x) { return NM(x.n); }).join(', ') || '같은 묶음 직무';
        h = tpl(T.change.open.h, V); var O = T.change.open; p = O.p.concat(S === 'new' ? O.pNew : O.pCareer, O.pLast, S === 'new' ? O.pLastNew : S === 'quit' ? O.pLastQuit : O.pLastCar).map(function (x) { return li(x, V); });
        tools = ['fit', 'jobs']; to = tv === UND ? 'und' : '';
      } else {
        V['갈직무'] = NM(t.n); V['갈역량'] = t.s[0] || '새 역량'; V['갈질문'] = t.q[0]; V['갈숫자'] = t.q[1]; V['갈경험'] = t.q[2]; dr = t.d; to = t.i;
        if (near(c, t)) { h = tpl(T.change.near.h, V); p = T.change.near.p.concat(S === 'car' ? T.change.near.pCar : T.change.near.pElse).map(function (x) { return li(x, V); }); }
        else { h = tpl(T.change.far.h, V); var F = T.change.far; p = (S === 'new' ? F.pNewHead.concat(F.p.slice(1)) : F.p).concat(S === 'new' ? F.pNew : S === 'quit' ? F.pQuit : F.pCareer, F.pLast).map(function (x) { return li(x, V); }); }
        tools = ['jobs', career ? 'salary' : 'interview'];
      }
    } else {
      var j = byId[v], X = { '직무': NM(j.n), '역량1': j.s[0] || '핵심 역량', '역량2': j.s[1] || j.o || '두 번째 역량', '질문': j.q[0], '숫자': j.q[1], '경험': j.q[2], '이어진직무': (j.t || []).map(function (x) { return byId[x]; }).filter(Boolean).slice(0, 2).map(function (x) { return NM(x.n); }).join(', ') || '같은 묶음 직무' };
      var tp = T.templates[S]; h = tpl(tp.h, X); p = tp.p.map(function (x) { return li(x, X); }); dr = j.d; job = j.i;
      tools = C.tools.slice(0, 2);
    }
    var toolHtml = tools.map(function (k) { var x = D.tools[k]; return x ? '<a href="' + x.href + (k === 'jobs' && job && byId[job] ? job + '/' : '') + '">' + esc(x.t) + '</a>' : ''; }).join('');
    var courseLink = fixed ? '' : '<div><dt>맞는 과정</dt><dd><a href="' + C.href + '">' + esc(C.name) + ' 과정 보기</a></dd></div>';
    var jb = byId[v === CHG ? to : v];
    out.innerHTML = mix(jb ? D.gi[jb.g] : '', C.name, jb ? NM(jb.n) : v === CHG ? '직무 바꾸기' : '직무 찾기') + '<h3>' + h + '</h3></div></div><ol>' + p.map(function (x) { return '<li' + (IC[x[0]] ? ' class="ic"' : '') + '>' + pic(IC[x[0]]) + (x[0] ? '<span class="lb">' + esc(x[0]) + '</span>' : '') + '<span class="tx">' + x[1] + '</span></li>'; }).join('') + '</ol>'
      + '<dl class="meta">' + courseLink + '<div><dt>먼저 볼 도구</dt><dd>' + toolHtml + '</dd></div>' + (dr ? '<div><dt>참고</dt><dd>현직자 인터뷰 전에 만든 초안 직무입니다</dd></div>' : '') + '</dl>'
      + '<div class="act"><a class="zr-btn pri" href="' + esc(applyUrl(job, cur, to)) + '">이 내용으로 무료 상담 신청</a>'
      + '<button type="button" class="zr-btn" id="zrCopy">결과 주소 복사</button></div>';
    var cp = out.querySelector('#zrCopy');
    if (cp) cp.addEventListener('click', function () {
      var u = location.href; var done = function () { cp.textContent = '복사했어요'; setTimeout(function () { cp.textContent = '결과 주소 복사'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, function () { prompt('주소를 복사하세요', u); }); else prompt('주소를 복사하세요', u);
    });
  }
  // 주소의 값으로 시작 (?s=car&job=fp-a)
  var q = new URLSearchParams(location.search);
  var qs = fixed || q.get('s');
  if (qs && D.courses[qs]) touched = true; else qs = 'new';
  setS(qs, true);
  var qj = q.get('job');
  if (qj) {
    var val = qj === 'und' ? UND : qj === 'chg' ? CHG : (byId[qj] ? qj : '');
    $('#zrJob').value = val;
    if (val === CHG) { if (byId[q.get('cur')]) $('#zrCur').value = q.get('cur'); var qt = q.get('to'); if (qt === 'und') $('#zrTo').value = UND; else if (byId[qt]) $('#zrTo').value = qt; }
  }
  draw();
})();
"""


# ── 조각 ──────────────────────────────────────────────────────────────
def sec_head(k, h2, p="", extra=""):
    return f'<div class="zr-h">{f"<span class=\"k\">{k}</span>" if k else ""}<h2>{h2}</h2>{f"<p>{p}</p>" if p else ""}{extra}</div>'


def hero_html(lines, cta, stats=None, lede="", note="", art=""):
    """직무 사전·연봉·회사 판단과 같은 머리: 얇은 첫 줄 + 큰 제목, 숫자는 오른쪽(폰은 제목 아래). lines는 이미 이스케이프된 두 줄"""
    st = ('<dl class="z-stats">' + "".join(f'<div><dt>{l}</dt><dd>{v}</dd></div>' for l, v in stats) + "</dl>") if stats else ""
    return (f'<section class="zr-hero"><div class="zr-w{" has-st" if st else " has-art" if art else ""}"><div class="hd">'
            f'<h1 class="zr-t"><span class="thin">{lines[0]}</span><span class="line">{lines[1]}</span></h1>'
            f'{f"<p class=\"zr-lede\">{lede}</p>" if lede else ""}{f"<p class=\"zr-note\">{note}</p>" if note else ""}</div>{st}{f"<div class=\"zr-art\">{pic(art, "", 1200, 840, True)}</div>" if art else ""}'
            f'<div class="zr-cta">{cta}</div></div></section>')


def course_href(c):
    return f"/zorro/{c['slug']}/"


def apply_href(apply, c=None, extra=""):
    q = f"s={c['key']}&from=course" if c else "from=zorro"
    return f"/{apply}?{q}{extra}"


def picker_html(Z, fixed=""):
    P = Z["picker"]
    seg = "".join(
        f'<button type="button" role="radio" aria-checked="false" data-s="{c["key"]}">{E(c["q"])}<b>{E(c["name"])}</b></button>' for c in Z["courses"])
    sit_row = "" if fixed else (
        f'<div class="row"><div class="lab" id="zrSitL"><i>1</i>지금 내 상황은?</div>'
        f'<div class="zr-seg" role="radiogroup" aria-labelledby="zrSitL">{seg}</div></div>')
    n2 = "1" if fixed else "2"
    return (
        f'<div class="zr-pk" id="zrPk"{f" data-fixed=\"{fixed}\"" if fixed else ""}>'
        f'<div class="zr-pk-in">{sit_row}'
        f'<div class="row"><label class="lab" for="zrJob"><i>{n2}</i>가고 싶은 직무는? <small>136개</small></label>'
        f'<div class="zr-sel"><select id="zrJob"></select></div>'
        f'<div id="zrChg" hidden><p class="zr-sub-lab" id="zrCurLbl">지금 하는 직무는?</p>'
        f'<div class="zr-sel"><select id="zrCur" aria-labelledby="zrCurLbl"></select></div>'
        f'<p class="zr-sub-lab" id="zrToLbl">가 보고 싶은 직무는? <small>(몰라도 돼요)</small></p>'
        f'<div class="zr-sel"><select id="zrTo" aria-labelledby="zrToLbl"></select></div></div></div></div>'
        f'<div class="zr-out" id="zrOut" aria-live="polite"></div></div>'
    )


def picker_data(Z, jobs, groups, apply):
    def short(s):
        return re.sub(r"\s*\([^)]*\)", "", s).strip()
    js = []
    PT = load_points()
    miss = [j["id"] for j in jobs if j["id"] not in PT]
    if miss:   # 새 직무: 재료가 없으면 일반 문구로 나온다
        print(f"::warning::취업조로는? 어필 포인트 재료 없는 직무 {len(miss)}개: {', '.join(miss)} (data/zorro_points.txt 에 한 줄씩 추가)")
    for j in jobs:
        sk = j.get("skills") or {}
        hard = [short(x) for x in (sk.get("hard") or [])][:3]
        soft = [short(x) for x in (sk.get("soft") or [])][:1]
        js.append({"i": j["id"], "n": j["name"], "g": j["group"], "s": hard, "o": soft[0] if soft else "",
                   "t": j.get("transitions") or [], "d": bool(j.get("draftOnly")),
                   "q": (PT.get(j["id"]) or [f"왜 {short(j['name'])} 직무인가요?", "맡은 일의 전과 후 숫자", "끝까지 해낸 작은 일"])})
    courses = {c["key"]: {"name": c["name"], "team": c["team"], "href": course_href(c), "tools": c["tools"],
                          "lines": c["lines"], "checks": [[k["t"], k["d"]] for k in c["checks"]]} for c in Z["courses"]}
    d = {"jobs": js, "groups": groups, "courses": courses, "tools": Z["tools"], "apply": "/" + apply, "ic": Z3["tip"], "gi": Z3["group"], "ci": Z3["checks"],
         "t": {"templates": Z["picker"]["templates"], "undecided": Z["picker"]["undecided"], "change": Z["picker"]["change"]}}
    return json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def rv_card(r, show_course=True):
    """후기 익명 카드. 문구는 reviews.json 그대로, 빈 칸은 숨김"""
    mt = " · ".join(E(x) for x in ([r.get("course")] if show_course else []) + [r.get("job"), r.get("when")] if x)
    ft = ""
    if r.get("from") or r.get("to"):
        ft = f'<p class="ft"><span>{E(r.get("from", ""))}</span>{ARROW}<b>{E(r.get("to", ""))}</b></p>'
    return (f'<article class="zr-rv" data-c="{E(r.get("course", ""))}">{f"<p class=\"mt\">{mt}</p>" if mt else ""}'
            f'<h3>{E(r["title"])}</h3><blockquote>{E(r["quote"])}</blockquote>{ft}</article>')


def featured_html(Z):
    """'지금 취업조로는?'의 최근 합격 3장 (zorro.json reviews.featured의 id)"""
    by = {r["id"]: r for r in Z["_rv"]}
    pick = [by[i] for i in Z["reviews"].get("featured", []) if i in by][:3]
    if not pick:
        return ""
    return (f'<section class="zr-sec" id="passes">{sec_head("", "컨설팅을 받은 멘티들은, <em>레벨이 다른 성공</em>을 경험했습니다")}'
            f'{chk(Z["reviews"], "featuredCheck")}<div class="zr-grid3">' + "".join(rv_card(r) for r in pick) + '</div></section>')


REV_JS = r"""<script>
(function(){document.querySelectorAll('.zr-rvbox').forEach(function(box){
var first=innerWidth<641?3:(+box.getAttribute('data-first')||6),step=12,lim=first,f='all';
var cards=[].slice.call(box.querySelectorAll('.zr-rv')),btn=box.querySelector('.zr-rvmore'),fb=[].slice.call(box.querySelectorAll('.zr-rf button'));
function draw(){var total=0,shown=0;cards.forEach(function(c){var ok=f==='all'||c.getAttribute('data-c')===f;if(ok)total++;var v=ok&&total<=lim;c.hidden=!v;if(v)shown++;});
if(btn){btn.hidden=shown>=total;var n=btn.querySelector('small');if(n)n.textContent=Math.min(step,total-shown)+'장 더 · 남은 '+(total-shown)+'장';}}
fb.forEach(function(b){b.addEventListener('click',function(){fb.forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false');});f=b.getAttribute('data-f');lim=first;draw();});});
if(btn)btn.addEventListener('click',function(){lim+=step;draw();});draw();});})();
</script>"""


def reviews_html(Z, only=None):
    """후기 모아 보기. only가 있으면 그 과정 카드만, 없으면 과정 칩으로 거르기"""
    R = Z["reviews"]
    items = Z["_rv"]
    cname = None
    if only:
        cname = next((c["name"] for c in Z["courses"] if c["key"] == only), None)
        items = [r for r in items if r.get("course") == cname]
    if not items:
        return ""
    first = int(R.get("first") or 6)
    chips = ""
    if not only:
        cnt = {}
        for r in items:
            cnt[r.get("course")] = cnt.get(r.get("course"), 0) + 1
        chips = ('<div class="zr-rf" role="group" aria-label="과정별로 보기">'
                 f'<button type="button" class="on" aria-pressed="true" data-f="all">전체<small>{len(items)}</small></button>' +
                 "".join(f'<button type="button" aria-pressed="false" data-f="{E(c["name"])}">{E(c["name"])}<small>{cnt.get(c["name"], 0)}</small></button>'
                         for c in Z["courses"] if cnt.get(c["name"])) + '</div>')
    cards = "".join(rv_card(r, show_course=not only) for r in items)
    more = f'<a class="zr-more" href="{E(R["blog"])}" target="_blank" rel="noopener">블로그 후기 원문 보기 →</a>'
    h2 = f'{E(cname)} 과정, <em>합격한 분들의 말</em>' if only else "합격한 분들이 <em>직접 남긴 말</em>"
    return (f'<section class="zr-sec" id="reviews">{sec_head(E(R["title"]), h2, "", more)}'
            f'<div class="zr-rvbox" data-first="{first}">{chips}<div class="zr-rvs">{cards}</div>'
            f'<button type="button" class="zr-rvmore" hidden>후기 더 보기 <small></small></button></div></section>{REV_JS}')


def band_html(Z, apply, kakao, c=None):
    P = Z["promise"]
    btn = f'{E(c["name"])} 상담 신청' if c else "무료 상담 신청하기"
    return (f'<div class="zr-band"><div><h2>{P["title"].replace("조로가 답입니다", "<em>조로가 답입니다</em>")}</h2><p>{E(P["body"])}</p>{chk(P)}</div>'
            f'<div class="zr-cta"><a class="zr-btn pri" href="{apply_href(apply, c)}">{btn} {ARROW}</a>'
            f'<a class="zr-btn" href="{E(kakao)}" target="_blank" rel="noopener">카카오톡 오픈프로필</a></div></div>')


def faq_html(items, title="자주 묻는 질문", k="FAQ"):
    return (f'<section class="zr-sec" id="faq">{sec_head(k, title)}<div class="zr-faq">' + "".join(
        f'<details><summary>{E(f["q"])}</summary><p>{E(f["a"])} {chk(f)}</p></details>' for f in items) + '</div></section>')


def faq_ld(base_url, items, seo):
    return {"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}} for f in items]}


def tools_html(Z, keys):
    return '<div class="zr-tools">' + "".join(
        f'<a class="zr-tool" href="{Z["tools"][k]["href"]}">{pic(Z3["tools"].get(k, "bulb"))}<div><b>{E(Z["tools"][k]["t"])}</b><span>{E(Z["tools"][k]["d"])}</span></div>{ARROW}</a>'
        for k in keys if k in Z["tools"]) + '</div>'


def wrap_page(head, nav, body, footer, picker_json="", extra_js=""):
    return ("<!doctype html>\n<html lang=\"ko\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n" + head +
            "\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n"
            "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;900&family=Noto+Sans+KR:wght@400;500;700;900&display=swap\">\n"
            "<style>\n/*__SHARED_CSS__*/\n" + CSS + "\n</style>\n</head>\n<body>\n" + nav + "\n" + body + "\n" + footer +
            (f'\n<script id="zr-pk-data" type="application/json">{picker_json}</script>\n<script>{PICKER_JS}</script>' if picker_json else "") +
            extra_js + "\n</body>\n</html>\n")


# ── 화면 ──────────────────────────────────────────────────────────────
TEAM_ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
TEAM_ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'


def team_html(Z, pro):
    """TEAM조로 명단: 대표 카드 + 컨설턴트 카드를 가로로 한 장씩 넘긴다(휠·화살표·이름 칩·스와이프)."""
    T = Z.get("team")
    if not T:
        return f'<section class="zr-sec" id="profile">{sec_head("", "취업조로는 <em>누구인가요?</em>")}{pro}</section>'
    M = T["members"]
    total = len(M) + 1
    tabs = [("조현빈", "대표")] + [(m["name"], "") for m in M]
    tab_html = "".join(
        f'<button type="button" role="tab" id="zr-tmt-{i}" aria-controls="zr-tm-{i}" aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}">{E(n)}{f"<small>{E(s)}</small>" if s else ""}</button>'
        for i, (n, s) in enumerate(tabs))
    cards = [f'<article class="zr-tm on" id="zr-tm-0" role="tabpanel" aria-labelledby="zr-tmt-0" aria-roledescription="slide" aria-label="1 / {total}">{pro}</article>']
    for i, m in enumerate(M, 1):
        nums = "".join(f'<div><b>{E(v)}</b><span>{E(l)}</span></div>' for v, l in m["nums"])
        cards.append(
            f'<article class="zr-tm" id="zr-tm-{i}" role="tabpanel" aria-labelledby="zr-tmt-{i}" aria-roledescription="slide" aria-label="{i + 1} / {total}">'
            f'<div class="hd"><div class="ph"><img src="/assets/team/{E(m["img"])}" alt="{E(m["name"])} 컨설턴트 캐리커처" width="480" height="480" loading="lazy" decoding="async"></div>'
            f'<div><span class="k">TEAM ZORRO · 컨설턴트</span><h3>{E(m["name"])}</h3><span class="rl">{E(m["role"])}</span></div></div>'
            f'<p class="q">{E(m["quote"])}</p>'
            f'<p class="intro">{E(m["intro"])}</p>'
            f'<div class="nums">{nums}</div>'
            f'<div class="cols"><div><p class="zr-mini">경력</p><ul>' + "".join(f"<li>{E(x)}</li>" for x in m["career"]) + '</ul></div>'
            f'<div><p class="zr-mini">컨설팅 이력</p><ul>' + "".join(f"<li>{E(x)}</li>" for x in m["consult"]) + '</ul></div></div>'
            '</article>')
    pledge = '<ol class="zr-pledge">' + "".join(f"<li>{E(x)}</li>" for x in T.get("pledges", [])) + '</ol>' if T.get("pledges") else ""
    return (
        f'<section class="zr-sec zr-teamwrap" id="profile">{sec_head(E(T["kicker"]), T["title"], E(T["lead"]))}{chk(T)}'
        f'<div class="zr-tm-bar"><div class="zr-tm-tabs" role="tablist" aria-label="TEAM조로 컨설턴트">{tab_html}</div>'
        f'<div class="zr-tm-nav"><button type="button" class="pv" aria-label="이전 컨설턴트" disabled>{TEAM_ARROW_L}</button>'
        f'<span class="zr-tm-n" aria-live="polite">1 / {total}</span>'
        f'<button type="button" class="nx" aria-label="다음 컨설턴트">{TEAM_ARROW_R}</button></div></div>'
        f'<div class="zr-team" tabindex="0" aria-roledescription="carousel" aria-label="TEAM조로 명단">{"".join(cards)}</div>'
        f'<p class="zr-tm-hint"><span class="m">카드 위에서 마우스 휠을 굴리면 다음 컨설턴트로 넘어가요</span><span class="t">옆으로 밀면 다음 컨설턴트가 나와요</span></p>'
        f'</section>{TEAM_JS}')


TEAM_JS = r"""<script>
(function(){var w=document.querySelector('.zr-teamwrap');if(!w)return;
var tr=w.querySelector('.zr-team'),cs=[].slice.call(tr.children),tb=[].slice.call(w.querySelectorAll('.zr-tm-tabs button')),
tabs=w.querySelector('.zr-tm-tabs'),n=w.querySelector('.zr-tm-n'),pv=w.querySelector('.pv'),nx=w.querySelector('.nx'),i=0,lock=0,ut=0,st=0,tgt=-1;
function x(k){return cs[k].offsetLeft-cs[0].offsetLeft;}
function mark(k){if(k===i&&cs[k].classList.contains('on'))return;i=k;
 cs.forEach(function(c,j){c.classList.toggle('on',j===k);});
 tb.forEach(function(b,j){b.setAttribute('aria-selected',j===k?'true':'false');b.tabIndex=j===k?0:-1;});
 n.textContent=(k+1)+' / '+cs.length;pv.disabled=k===0;nx.disabled=k===cs.length-1;
 var b=tb[k];if(b&&tabs.scrollWidth>tabs.clientWidth){tabs.scrollTo({left:b.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-b.offsetWidth)/2,behavior:'smooth'});}}
function go(k){k=Math.max(0,Math.min(cs.length-1,k));tgt=k;tr.scrollTo({left:x(k)});mark(k);}
function near(){var s=tr.scrollLeft,b=0,d=1e9;cs.forEach(function(c,j){var e=Math.abs(x(j)-s);if(e<d){d=e;b=j;}});return b;}
function settle(){tgt=-1;mark(near());}
tr.addEventListener('scroll',function(){clearTimeout(st);st=setTimeout(settle,tgt>=0?300:90);},{passive:true});
if('onscrollend' in window)tr.addEventListener('scrollend',function(){clearTimeout(st);settle();});
function cur(){return tgt>=0?tgt:i;}
pv.addEventListener('click',function(){go(cur()-1);});nx.addEventListener('click',function(){go(cur()+1);});
tb.forEach(function(b,j){b.addEventListener('click',function(){go(j);});
 b.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();var k=cur()+(e.key==='ArrowRight'?1:-1);go(k);if(tb[Math.max(0,Math.min(tb.length-1,k))])tb[Math.max(0,Math.min(tb.length-1,k))].focus();}});});
tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(cur()+1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur()-1);}});
cs.forEach(function(c,j){c.addEventListener('click',function(){if(j!==i)go(j);});});
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 tr.addEventListener('wheel',function(e){if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;var d=e.deltaY;
  if(Math.abs(d)<2)return;var c=cur();if((d<0&&c===0)||(d>0&&c===cs.length-1))return;
  e.preventDefault();clearTimeout(ut);ut=setTimeout(function(){lock=0;},220);if(lock)return;lock=1;go(c+(d>0?1:-1));},{passive:false});}
})();
</script>"""


def render_zorro(Z, ctx):
    apply, kakao = ctx["apply"], ctx["kakao"]
    H = Z["hero"]
    lines = [E(x) for x in H["lines"]]
    lines = [x.replace(E(H["mark"]), f'<em>{E(H["mark"])}</em>', 1) for x in lines]
    stats = [(E(s["l"]), f'{E(s["v"])}<small>{E(s["u"])}</small>{chk(s)}') for s in Z["stats"]]
    sits = "".join(
        f'<a class="zr-sit" href="{course_href(c)}"><span class="art">{pic(c["key"], "", 1200, 840)}</span><span class="q">{E(c["q"])}</span><b>{E(c["name"])}</b><p>{E(c["card"])}</p>'
        f'<span class="m"><span>{E(c["team"])} · {c["sessions"]}회</span>{ARROW}</span></a>' for c in Z["courses"])
    why = "".join(
        f'<div class="zr-card pc">{pic(Z3["why"][i % 3])}<h3>{E(w["t"])}</h3><p>{E(w["d"])}</p>'
        f'{f"<a class=\"l\" href=\"{w["link"]["href"]}\">{E(w["link"]["t"])} {ARROW}</a>" if w.get("link") else ""}</div>' for i, w in enumerate(Z["why"]))
    steps = "".join(f'<li>{pic(Z3["steps"][i % 4])}<h3>{E(s["t"])}</h3><p>{E(s["d"])}</p></li>' for i, s in enumerate(Z["steps"]))
    I = Z["industries"]
    ind = f'<div class="zr-ind">' + "".join(f"<span>{E(x)}</span>" for x in I["chips"]) + "</div>"
    Pf = Z["profile"]
    pro = (f'<div class="zr-pro"><div class="ph">{ctx["avatar"]}</div><div>'
           f'<h3>{E(Pf["name"])}<small>{E(Pf["sub"])}</small></h3><span class="role">{E(Pf["role"])}</span>'
           f'<p class="letter">{E(Pf["letter"])} {chk(Pf, "letterCheck")}</p>'
           f'<ul class="b">' + "".join(f"<li>{E(b)}</li>" for b in Pf["bullets"]) + '</ul>'
           f'<p class="zr-mini">수상</p><div class="zr-aw">' + "".join(f'<div><b>{E(a["y"])}</b><span>{E(a["t"])}</span></div>' for a in Pf["awards"]) + '</div>'
           f'<p class="zr-mini">저서</p><div class="zr-books">' + "".join(f'<a href="{E(b["href"])}" target="_blank" rel="noopener"><span>{E(b["t"])}</span>{ARROW}</a>' for b in Pf["books"]) + '</div>'
           '</div></div>')
    ch = '<div class="zr-ch">' + "".join(
        f'<a href="{E(kakao if c["href"] == "__KAKAO__" else c["href"])}" target="_blank" rel="noopener"><div><b>{E(c["t"])}</b><span>{E(c["s"])}</span></div></a>'
        for c in Z["channels"]) + '</div>'
    S = Z["season"]
    body = (
        f'<main class="zr-main">'
        + hero_html(lines, f'<a class="zr-btn pri" href="{apply_href(apply)}">무료 상담 신청하기 {ARROW}</a><a class="zr-btn" href="#pick">내 상황부터 보기</a>', stats, H.get("lede") or "") +
        f'<div class="zr-w">'
        f'<section class="zr-sec" id="situation">{sec_head("지금 내 상황은?", "상황을 고르면 <em>맞는 과정</em>으로 바로 갑니다")}<div class="zr-sits">{sits}</div></section>'
        f'<section class="zr-sec" id="pick">{sec_head("상황 × 직무 맞춤", E(Z["picker"]["title"]))}{chk(Z["picker"])}{picker_html(Z)}</section>'
        f'{featured_html(Z)}'
        f'<section class="zr-sec" id="why">{sec_head("왜 다른가", "취업조로 컨설팅의 <em>특장점</em>은 아래와 같습니다.")}<div class="zr-cards">{why}</div></section>'
        f'<section class="zr-sec" id="steps">{sec_head("진행 과정", "취업조로를 만나면 <em>이렇게 같이</em> 합니다")}<ol class="zr-steps">{steps}</ol></section>'
        f'{reviews_html(Z)}'
        f'{team_html(Z, pro)}'
        f'{faq_html(Z["faq"])}'
        f'<section class="zr-sec" id="channels">{sec_head("채널", "더 많은 취업 정보는 <em>여기서</em>")}{ch}</section>'
        f'<div class="zr-end">{band_html(Z, apply, kakao)}</div>'
        f'</div></main>'
    )
    return body


def render_course(Z, c, ctx):
    apply, kakao = ctx["apply"], ctx["kakao"]
    pains = '<div class="zr-pains">' + "".join(f"<div>{pic(Z3['pains'][c['key']][i % 3])}<p>{E(p)}</p></div>" for i, p in enumerate(c["pains"])) + '</div>'
    checks = '<div class="zr-cards">' + "".join(
        f'<div class="zr-card pc">{pic(Z3["checks"][c["key"]][i % 3])}<h3>{E(k["t"])}</h3><p>{E(k["d"])}</p></div>' for i, k in enumerate(c["checks"])) + '</div>'
    cur = '<ol class="zr-cur">' + "".join(
        f'<li>{pic(Z3["cur"][i % 6])}<span class="no">회차<b>{i + 1}</b></span><div><h3>{E(x["t"])}</h3><p>{E(x["d"])}</p></div><span class="hw"><small>과제</small>{E(x["hw"])}</span></li>'
        for i, x in enumerate(c["curriculum"])) + '</ol>'
    others = '<div class="zr-others">' + "".join(
        f'<a href="{course_href(o)}">{pic("p_" + o["key"], "p", 300, 400)}<span><small>{E(o["q"])}</small>{E(o["name"])}</span>{ARROW}</a>' for o in Z["courses"] if o["key"] != c["key"]) + '</div>'
    body = (
        f'<main class="zr-main">'
        + hero_html([E(x) for x in c["lines"]], f'<a class="zr-btn pri" href="{apply_href(apply, c)}">{E(c["name"])} 상담 신청 {ARROW}</a><a class="zr-btn" href="#curriculum">{c["sessions"]}회 과정 보기</a>',
                    None, E(c["lede"]), E(c.get("teamNote") or ""), art=c["key"]) +
        f'<div class="zr-w">'
        f'<section class="zr-sec" id="pains">{sec_head("이런 고민이죠?", f"{E(c["name"])} 지원자에게 <em>가장 많이 듣는 말</em>")}{chk(c, "painsCheck")}{pains}</section>'
        f'<section class="zr-sec" id="checks">{sec_head("이 과정의 핵심", "그래서 <em>이렇게</em> 합니다")}{checks}</section>'
        f'<section class="zr-sec" id="curriculum">{sec_head(f"{c["sessions"]}회 커리큘럼", f"{c["sessions"]}번 만나 <em>합격까지</em> 갑니다", "강의는 함께, 첨삭·질의응답·관리는 모두 1:1입니다.")}{chk(c, "curriculumCheck")}{cur}</section>'
        f'<section class="zr-sec" id="pick">{sec_head("내 직무로 보기", f"{E(c["name"])}, <em>내 직무</em>라면 이렇게 어필해요")}{picker_html(Z, c["key"])}</section>'
        f'<section class="zr-sec" id="tools">{sec_head("상담 전에", "먼저 해 보면 <em>상담이 빨라져요</em>", "도구에서 상담을 신청하면 보던 직무·회사·진단 결과가 신청서에 같이 붙어 옵니다.")}{tools_html(Z, c["tools"])}</section>'
        f'{reviews_html(Z, c["key"])}'
        f'{band_html(Z, apply, kakao, c)}'
        f'{faq_html(c["faq"], f"{E(c["name"])} 과정, 자주 묻는 질문")}'
        f'<section class="zr-sec zr-end" id="others">{sec_head("다른 상황이라면", "다른 과정 보기")}{others}'
        f'<p style="margin-top:20px"><a class="zr-more" href="/zorro/" style="font-size:14px;font-weight:700;color:var(--ink)">← 지금 취업조로는?</a></p></section>'
        f'</div></main>'
    )
    return body


def render_biz(Z, ctx):
    B = Z["biz"]
    kakao, apply = ctx["kakao"], ctx["apply"]
    vs = B["contrast"]
    vs_html = (f'<div class="zr-vs"><div><h3>{E(vs["bad"]["t"])}</h3><ul>' + "".join(f"<li>{E(x)}</li>" for x in vs["bad"]["items"]) + '</ul></div>'
               f'<div class="good"><h3>{E(vs["good"]["t"])}</h3><ul>' + "".join(f"<li>{E(x)}</li>" for x in vs["good"]["items"]) + '</ul></div></div>')
    why = '<div class="zr-cards">' + "".join(f'<div class="zr-card pc">{pic(Z3["bizwhy"][i % 3])}<h3>{E(w["t"])}</h3><p>{E(w["d"])}</p></div>' for i, w in enumerate(B["why"])) + '</div>'
    weeks = '<ol class="zr-weeks">' + "".join(
        f'<li><div class="hd"><span>{E(w["tag"])}</span>{pic(Z3["weeks"][i % 6])}</div><h3>{E(w["t"])}</h3><ul>' + "".join(f"<li>{E(x)}</li>" for x in w["items"]) + '</ul></li>' for i, w in enumerate(B["curriculum"])) + '</ol>'
    notes = '<div class="zr-notes">' + "".join(f"<p>* {E(n)}</p>" for n in B["notes"]) + '</div>'
    plans = '<div class="zr-plans">' + "".join(
        f'<div class="zr-plan{" hot" if p.get("hot") else ""}">{"<span class=\"pin\">가장 많이 찾는</span>" if p.get("hot") else ""}<span class="who">{E(p["who"])}</span><h3>{E(p["t"])}</h3><ul>'
        + "".join(f"<li>{CHECK}<span>{E(x)}</span></li>" for x in p["items"]) + f'</ul><p class="pr">{E(p["price"])}<small>{E(p["pn"])}</small></p></div>' for p in B["plans"]) + '</div>'
    roi = '<div class="zr-roi">' + "".join(f'<div><b>{E(r["t"])}</b><span>{E(r["d"])}</span></div>' for r in B["roi"]) + '</div>'
    C = B["cta"]
    cta = (f'<div class="zr-band"><div><h2>{E(C["t"]).replace("Good Company", "<em>Good Company</em>")}</h2><p>{E(C["d"])}</p></div>'
           f'<div class="zr-cta"><a class="zr-btn pri" href="{E(kakao)}" target="_blank" rel="noopener">{E(C["btn"])} {ARROW}</a>'
           f'<a class="zr-btn" href="/{apply}?from=biz">상담 신청서로 문의</a></div></div>')
    body = (
        f'<main class="zr-main">'
        + hero_html([E(x) for x in B["lines"]], f'<a class="zr-btn pri" href="{E(kakao)}" target="_blank" rel="noopener">오프보딩 도입 문의 {ARROW}</a><a class="zr-btn" href="#curriculum">6주 커리큘럼 보기</a>',
                    None, E(B["lede"]), art="biz") +
        f'<div class="zr-w">'
        f'<section class="zr-sec" id="contrast">{sec_head("오프보딩을 방치하면", "같은 퇴직도 <em>설계하면 달라집니다</em>")}{vs_html}</section>'
        f'<section class="zr-sec" id="why">{sec_head("Why Us", "왜 <em>취업조로</em>여야 하나요?")}{chk(B, "whyCheck")}{why}</section>'
        f'<section class="zr-sec" id="curriculum">{sec_head("주차별 커리큘럼", "멘탈 케어부터 <em>이직 완료</em>까지 6주", "같은 회사라도 직무에 따라 이직 전략이 완전히 달라집니다. 상황에 맞춰 커리큘럼을 잡아 드립니다.")}{weeks}{notes}</section>'
        f'<section class="zr-sec" id="plans">{sec_head("패키지", "기업 규모와 필요에 맞는 <em>3가지</em>")}{plans}{roi}</section>'
        f'{faq_html(B["faq"])}'
        f'<div class="zr-end">{cta}</div>'
        f'</div></main>'
    )
    return body


def build_all(out_dir: Path, ctx: dict) -> dict:
    """ctx: base_url, seo, nav_html(active, root), footer_html(root), shared_css, apply, kakao, og, title_tail, avatar, jobs, groups, site_name
    반환: {"entries": [(path, priority)], "pending": [...]}"""
    Z = load()
    _tdir = BASE / "assets" / "team"
    if _tdir.exists():
        import shutil as _sh
        (out_dir / "assets" / "team").mkdir(parents=True, exist_ok=True)
        for _f in _tdir.glob("*.png"):
            _sh.copy(_f, out_dir / "assets" / "team" / _f.name)
    _zdir = BASE / "assets" / "z3d"
    if _zdir.exists():
        import shutil as _sh
        _sh.copytree(_zdir, out_dir / "assets" / "z3d", dirs_exist_ok=True)
    seo, base = ctx["seo"], ctx["base_url"]
    tail = ctx["title_tail"]
    pk = picker_data(Z, ctx["jobs"], ctx["groups"], ctx["apply"])
    bc = lambda *items: seo.breadcrumb_ld(base, [(ctx["site_name"], "")] + list(items))
    entries = []

    def write(rel, title, desc, ld, body, root, picker=False):
        h = wrap_page(seo.seo_head(base, title + tail, desc, rel, ctx["og"], ld), ctx["nav_html"](root), body, ctx["footer_html"](root), pk if picker else "")
        h = h.replace("/*__SHARED_CSS__*/", ctx["shared_css"])
        p = out_dir / rel / "index.html"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(h, encoding="utf-8")
        entries.append(rel)

    allfaq = Z["faq"]
    write("zorro/", "취업조로 — 16년 차 취업·이직 컨설팅",
          "누가 봐도 뽑고 싶은 사람, 취업조로가 만듭니다. 회사 13년·컨설팅 16년. 신입·중고신입·경력 이직·선퇴사자 과정, 상황과 직무를 고르면 어필 포인트 5개, 합격할 때까지 함께합니다. 취업·이직에는 조로가 답입니다.",
          [seo.person_ld(base), seo.org_ld(base, ctx["company"]), bc(("취업조로는?", "zorro/")), faq_ld(base, allfaq, seo)],
          render_zorro(Z, ctx), "../", picker=True)
    for c in Z["courses"]:
        write(f"zorro/{c['slug']}/", c["seoTitle"], c["seoDesc"],
              [bc(("취업조로는?", "zorro/"), (c["name"], f"zorro/{c['slug']}/")), faq_ld(base, c["faq"], seo)],
              render_course(Z, c, ctx), "../../", picker=True)
    B = Z["biz"]
    write("biz/", B["seoTitle"], B["seoDesc"], [bc(("기업 서비스", "biz/")), faq_ld(base, B["faq"], seo)], render_biz(Z, ctx), "../")
    return {"entries": entries, "pending": pending(Z)}
