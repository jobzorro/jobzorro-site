"""앱(PWA) 만들기 — 사이트를 폰 홈 화면에 '앱'으로 설치할 수 있게 한다.

빌드 끝에 build.py 가 add_pwa(site, base_url) 를 부른다.
  site/manifest.webmanifest   앱 이름·아이콘·색·바로가기
  site/sw.js                  서비스워커 (오프라인일 때 최근에 본 화면을 보여줌)
  site/offline.html           한 번도 안 본 화면을 오프라인에서 열었을 때
  site/.well-known/assetlinks.json  플레이스토어 앱(TWA)과 사이트 연결 (없으면 앱 위에 주소창이 뜸)
  site/assets/app/*.png       아이콘 (원본 assets/app/, make_app_icons.py 로 만든다)
  모든 페이지 <head>          manifest 연결 + 서비스워커 등록 (관리자 페이지는 제외)

이 사이트가 플레이스토어 앱(TWA)의 바탕이 된다.
"""
import json
import re
import shutil
import time
import urllib.parse
from pathlib import Path

BASE = Path(__file__).parent
THEME = "#0b0b0b"
SKIP = ("admin", "after6pm")   # 앱에 넣지 않을 최상위 폴더 (after6pm: 게임 After 6PM — 자기 manifest·sw.js 를 따로 가진 별도 앱, 2026-11-20)

# 플레이스토어 앱(jobzorro-app 폴더, 패키지 kr.jobzorro.app)이 이 사이트의 '공식 앱'임을 증명하는 서명 지문.
# 맞지 않으면 앱 위에 주소창이 뜬다. 업로드 키 + (플레이 콘솔 '앱 서명' 화면의) 구글 앱 서명 키 둘 다 넣는다.
ANDROID_PACKAGE = "kr.jobzorro.app"
ANDROID_FINGERPRINTS = [
    "B7:0B:0C:00:84:4E:55:48:4B:7C:57:56:EE:71:5C:2E:49:70:27:05:4B:21:DF:CB:86:A3:AF:18:FF:20:E4:5E",  # 업로드 키 (2026-10-23)
]


def manifest(root: str) -> dict:
    a = root + "assets/app/"
    return {
        "id": root,
        "name": "조로의 JOB연구소 — 회사 판단·연봉·직무 사전",
        "short_name": "조로의 JOB연구소",
        "description": "감 말고 제대로 된 정보와 자료로. 회사 판단, 연봉 연구소, 직무 사전, 취업뉴스까지 — 취업조로가 만든 조로의 JOB연구소.",
        "lang": "ko",
        "start_url": root + "?source=app",
        "scope": root,
        "display": "standalone",
        "orientation": "portrait",
        "background_color": THEME,
        "theme_color": THEME,
        "categories": ["education", "business", "productivity"],
        "icons": [
            {"src": a + "icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": a + "icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": a + "maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
        # 앱 아이콘을 길게 누르면 나오는 메뉴
        "shortcuts": [
            {"name": "이 회사 갈 만한가", "short_name": "회사 판단", "url": root + "company/?source=app"},
            {"name": "연봉 연구소", "short_name": "연봉", "url": root + "salary/?source=app"},
            {"name": "직무 사전", "short_name": "직무", "url": root + "jobs/?source=app"},   # 2026-11-11: 직무 사전이 / 에서 /jobs/ 로 (앱 시작 주소 /?source=app 은 연구소 입구)
            {"name": "취업뉴스", "short_name": "뉴스", "url": root + "news/?source=app"},
        ],
    }


# 서비스워커: 같은 사이트 요청만 다룬다 (회사 판단 API·구글 폼 등 다른 주소는 손대지 않음)
#  - 페이지(HTML)·JSON: 인터넷 먼저 → 안 되면 저장해 둔 것 → 그것도 없으면 offline.html
#  - 그림·글꼴 등: 저장해 둔 것 먼저 보여주고 뒤에서 새로 받아 둠
SW_JS = r"""// 빌드 때 pwa.py 가 만든다 — 직접 고치지 말 것
const V = '__VERSION__';
const ROOT = '__ROOT__';
const OFFLINE = ROOT + 'offline.html';
const KEEP = [OFFLINE, ROOT + 'assets/app/icon-192.png'];
const MAX = 200;   // 저장 개수 상한 — 넘으면 오래된 것부터 지운다 (2026-11-03)
// 큰 자료는 저장하지 않고 인터넷으로만 (연봉 전체 목록·회사 판단 자료)
const NOSTORE = [/\/salary\/data\//, /\/company\/data\//];
const BIG = 1500000;   // 1.5MB 넘는 응답도 저장 안 함
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(KEEP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// ?v= ·?source= 같은 꼬리는 떼고 한 주소에 하나만 저장 (같은 화면이 여러 개 쌓이지 않게)
const keyOf = u => u.origin + u.pathname;
function save(key, res) {
  if (!res.ok || res.type === 'opaque') return;
  const n = +res.headers.get('content-length') || 0;
  if (n > BIG) return;
  const c = res.clone();
  caches.open(V).then(x => x.put(key, c).then(() => x.keys()).then(ks => {
    const old = ks.filter(k => KEEP.indexOf(new URL(k.url).pathname) < 0);
    return Promise.all(old.slice(0, Math.max(0, old.length - MAX)).map(k => x.delete(k)));
  })).catch(() => {});
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (__SKIP__.some(p => u.pathname.startsWith(ROOT + p + '/'))) return;
  if (NOSTORE.some(re => re.test(u.pathname))) return;   // 브라우저 기본 동작 (저장 안 함)
  const key = keyOf(u);
  const fresh = r.mode === 'navigate' || u.search || /\.(json|html|txt|xml)$/.test(u.pathname) || u.pathname.endsWith('/');
  if (fresh) {
    e.respondWith(fetch(r).then(res => { save(key, res); return res; })
      .catch(() => caches.match(key).then(m => m || (r.mode === 'navigate' ? caches.match(OFFLINE) : Response.error()))));
  } else {
    e.respondWith(caches.match(key).then(m => {
      const net = fetch(r).then(res => { save(key, res); return res; }).catch(() => m);
      return m || net;
    }));
  }
});
"""

OFFLINE_HTML = """<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="{theme}"><meta name="robots" content="noindex"><title>오프라인 — 조로의 JOB연구소</title>
<style>
body{{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:{theme};color:#f4f5f1;
font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;text-align:center;padding:24px;box-sizing:border-box}}
img{{width:88px;height:88px;border-radius:20px}} h1{{font-size:20px;margin:20px 0 8px}} p{{color:#a9aaa5;line-height:1.6;margin:0 0 24px}}
button{{background:#c6ff3d;color:#0b0b0b;border:0;border-radius:999px;padding:12px 24px;font-size:15px;font-weight:700}}
</style></head><body><div>
<img src="{root}assets/app/icon-192.png" alt="">
<h1>인터넷 연결이 끊겼어요</h1>
<p>한 번 열어 본 화면은 연결 없이도 다시 볼 수 있어요.<br>연결되면 다시 시도해 주세요.</p>
<button onclick="location.reload()">다시 시도</button>
</div></body></html>
"""


def head_tags(root: str) -> str:
    return (
        f'<link rel="manifest" href="{root}manifest.webmanifest">'
        f'<meta name="theme-color" content="{THEME}">'
        '<meta name="mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-status-bar-style" content="black">'
        '<meta name="apple-mobile-web-app-title" content="조로의 JOB연구소">'
        f'<script data-pwa>if("serviceWorker"in navigator)addEventListener("load",function(){{navigator.serviceWorker.register("{root}sw.js")}});</script>'
    )


def add_pwa(out_dir: Path, base_url: str) -> int:
    """사이트 루트 경로(job.jobzorro.kr 이면 '/')를 기준으로 앱 파일을 쓰고, 페이지마다 연결 태그를 넣는다. 넣은 페이지 수를 돌려준다."""
    fix = setup(out_dir, base_url)
    if not fix:
        return 0
    n = 0
    for f in out_dir.rglob("*.html"):
        h = f.read_text(encoding="utf-8")
        h2, counted = fix(f.relative_to(out_dir).parts, f.name, h)
        if h2 != h:
            f.write_text(h2, encoding="utf-8")
        n += counted
    return n


def setup(out_dir: Path, base_url: str):
    """앱 파일(manifest·sw.js·offline.html·favicon)을 쓰고, 페이지 한 장을 고치는 함수 fix(rel_parts, name, html) -> (html, 센 쪽인지) 를 돌려준다.
    2026-11-17: build.py 가 모든 쪽을 한 번만 읽고 쓰도록(마무리 한 번에) 쪽 고치기를 따로 떼어 냄. 아이콘이 없으면 None."""
    root = urllib.parse.urlparse(base_url).path or "/"
    if not root.endswith("/"):
        root += "/"

    src = BASE / "assets" / "app"
    if not (src / "icon-512.png").exists():
        print("  (assets/app/ 아이콘이 없어 앱 설정을 건너뜁니다 — python make_app_icons.py 먼저)")
        return None
    shutil.copytree(src, out_dir / "assets" / "app", dirs_exist_ok=True)

    (out_dir / "manifest.webmanifest").write_text(json.dumps(manifest(root), ensure_ascii=False, indent=1), encoding="utf-8")
    # 빌드마다 버전이 바뀌어 옛 저장본은 다음 실행 때 지워진다
    sw = SW_JS.replace("__VERSION__", "jz-" + time.strftime("%Y%m%d%H%M%S")).replace("__ROOT__", root).replace("__SKIP__", json.dumps(list(SKIP)))
    (out_dir / "sw.js").write_text(sw, encoding="utf-8")
    wk = out_dir / ".well-known"; wk.mkdir(exist_ok=True)
    (wk / "assetlinks.json").write_text(json.dumps([{
        "relation": ["delegate_permission/common.handle_all_urls"],
        "target": {"namespace": "android_app", "package_name": ANDROID_PACKAGE, "sha256_cert_fingerprints": ANDROID_FINGERPRINTS},
    }], indent=1), encoding="utf-8")
    (out_dir / "offline.html").write_text(OFFLINE_HTML.format(theme=THEME, root=root), encoding="utf-8")

    # 2026-11-05: /favicon.ico (16·32·48) — 브라우저·검색엔진이 기본으로 찾는 주소. 파비콘 원본(favicon-180) → 없으면 앱 아이콘
    try:
        from PIL import Image
        src_ico = out_dir / "assets" / "favicon-180.png"
        if not src_ico.exists():
            src_ico = out_dir / "assets" / "app" / "icon-192.png"
        Image.open(src_ico).convert("RGBA").save(out_dir / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    except Exception as ex:
        print("favicon.ico 만들기 실패:", ex)

    tags = head_tags(root)
    apple = f'<link rel="apple-touch-icon" sizes="180x180" href="{root}assets/app/apple-180.png">'
    # 파비콘 링크가 없는 페이지(연봉·회사 상세, 뉴스 날짜 등 다른 파이프라인이 만든 것)에 넣는다
    icon = f'<link rel="icon" type="image/png" sizes="32x32" href="{root}assets/favicon-32.png">'
    has_icon = re.compile(r'<link rel="(?:shortcut )?icon"')

    def fix(rel, name, h):
        if rel[0] in SKIP or name == "offline.html":
            return h, 0
        if "</head>" not in h:
            return h, 0
        ico = "" if has_icon.search(h) else icon
        if "data-pwa" in h:   # 이미 처리된 페이지: 파비콘만 빠졌으면 넣는다
            return (h.replace("</head>", ico + "\n</head>", 1) if ico else h), 0
        # 아이폰 홈 화면 아이콘: 기존 파비콘(투명 여백이 많아 검은 테두리로 보임) 대신 꽉 찬 앱 아이콘
        h = re.sub(r'<link rel="apple-touch-icon"[^>]*>', "", h)
        return h.replace("</head>", tags + apple + ico + "\n</head>", 1), 1
    return fix
