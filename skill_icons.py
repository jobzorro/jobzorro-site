"""직무사전 '필요한 역량' 아이콘: 직접 그린 선 아이콘 + 글을 보고 종류를 고르는 규칙 (2026-12-30 시안)"""
import re
P = {
 "sheet": '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
 "calc": '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 7.500h7M8.700 12h.01M12 12h.01M15.300 12h.01M8.700 16.500h.01M12 16.500h.01M15.300 16.500h.01"/>',
 "doc": '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
 "slides": '<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M12 16v4M8 20h8M7.500 12l3-3 2.500 2 3.500-3.500"/>',
 "chart": '<path d="M4 20h16M7.500 16v-4M12 16V6M16.500 16V9"/>',
 "code": '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>',
 "db": '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.700 3.100 3 7 3s7-1.300 7-3V6M5 12c0 1.700 3.100 3 7 3s7-1.300 7-3"/>',
 "law": '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6.500h5zM19 7l-2.500 6.500h5z"/>',
 "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.500 3.500 3.500 14.500 0 18M12 3c-3.500 3.500-3.500 14.500 0 18"/>',
 "gear": '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2.500V6M12 18v3.500M2.500 12H6M18 12h3.500M5.300 5.300l2.400 2.400M16.300 16.300l2.400 2.400M18.700 5.300l-2.400 2.400M7.700 16.300l-2.400 2.400"/>',
 "cad": '<path d="M4 20V4l16 16zM8 16v-3.500l3.500 3.500z"/>',
 "flask": '<path d="M9.500 3h5M10.500 3v6L5.300 18.200A1.900 1.900 0 0 0 7 21h10a1.900 1.900 0 0 0 1.700-2.800L13.500 9V3M8 15h8"/>',
 "bolt": '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>',
 "shield": '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/>',
 "pen": '<path d="M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4"/>',
 "mega": '<path d="M4 10v4h3l8 4V6l-8 4zM18 9a4.500 4.500 0 0 1 0 6"/>',
 "search": '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
 "box": '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',
 "people": '<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-3.600 2.600-6 6-6s6 2.400 6 6M16 5.200a3.200 3.200 0 0 1 0 5.600M17.500 14.400c2.200.7 3.500 2.800 3.500 5.600"/>',
 "build": '<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>',
 "won": '<circle cx="12" cy="12" r="9"/><path d="M8 8.500l2 7.500 2-6.500 2 6.500 2-7.500M7 12h10"/>',
 "net": '<circle cx="12" cy="5" r="2.200"/><circle cx="5" cy="18.500" r="2.200"/><circle cx="19" cy="18.500" r="2.200"/><path d="M12 7.200v4.300M12 11.500l-5.500 5.300M12 11.500l5.500 5.300"/>',
 "chip": '<rect x="7" y="7" width="10" height="10" rx="1.500"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
 "book": '<path d="M5 17.500V5.500A2.500 2.500 0 0 1 7.500 3H19v18H7.500A2.500 2.500 0 0 1 5 18.500a2.500 2.500 0 0 1 2.500-2.500H19"/>',
 "cal": '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
 "chat": '<path d="M4 5h16v11H10l-4.500 4v-4H4zM8 10.500h8"/>',
 "link": '<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/>',
 "check": '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500M8.300 11l2 2 3.500-3.500"/>',
 "fire": '<path d="M12 3c.8 4 6 6 6 11.200a6 6 0 0 1-12 0c0-2 .9-3.600 2-4.700.2 1.600.9 2.500 1.900 3C9.700 9 10.300 5.800 12 3z"/>',
 "heart": '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
 "bulb": '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>',
 "target": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 "anchor": '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13c0 4.500 3 8 7 8s7-3.500 7-8M8.500 11h7"/>',
 "up": '<path d="M4 17l6-6 4 4 6-7M15 8h5v5"/>',
 "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.500 7l8.500 6 8.500-6"/>',
 "car": '<path d="M3 16v-4l2.500-5.500h13L21 12v4zM3 12h18"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>',
 "tool": '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.700-1.300l-3 3 .6 2 2 .6 2-2a4.500 4.500 0 0 1-6.300 4.700L8 21a2.100 2.100 0 0 1-3-3l7.700-7.500a4.500 4.500 0 0 1 1.800-4z" transform="translate(-1 -.5)"/>',
}
P = {k: re.sub(r"(\.\d)00\b", r"\1", v) for k, v in P.items()}
HARD = [("globe", "영어|외국어|영문|일본어|중국어|어학|영작|인코텀즈|무역|통관|수출|HS ?코드|관세"), ("slides", "PPT|파워포인트|PowerPoint|제안서|프레젠테이션|발표"),
 ("sheet", "엑셀|Excel|VLOOKUP|스프레드시트|구글시트|피벗"), ("cad", "CAD|도면|캐드|CATIA|BIM|레이아웃 설계|공차|GD&T|3D"),
 ("code", "Python|파이썬|SQL|\\bC\\b|C\\+\\+|C언어|Java|자바|코드|코딩|프로그래밍|API|React|Git|프론트|백엔드|ABAP|스크립트|알고리즘|자료구조|HTML|CSS|TypeScript|Kotlin|Swift|테스트 자동화|웹 ?표준"),
 ("chip", "반도체|펌웨어|임베디드|MCU|RTL|Verilog|회로|머신러닝|딥러닝|AI\\b|LLM|소자|CAN |(?<!H)PLC|제어"),
 ("net", "네트워크|클라우드|AWS|서버|리눅스|Linux|Kubernetes|Docker|인프라|TCP|아키텍처|보안|CI/CD|모니터링"), ("bolt", "전기|전력|배터리|충방전|전극|전지|발전|에너지|신재생"),
 ("law", "(?<![방시험용])법(?!론)|규정|규제|계약|심의|약관|준법|컴플라이언스|인허가|특허|상표|소송|공시|고시|노무|지침|기준서|IFRS"),
 ("won", "금융|투자|기업가치|DCF|재무제표|자금|환율|채권|펀드|주식|여신|대출|증권|파생|리스크|신용|VaR|보험|밸류|(?<![-A-Z])IR(?![A-Z])|언더라이팅|재무"),
 ("calc", "원가|손익|회계|세무|세금|전표|마진|결산|정산|예산|급여|견적|계산|P/L|수수료|단가|인건비|이익"),
 ("shield", "품질|안전|PPAP|APQP|ISO|SPC|검사|위험성|HACCP|감사|재해|신뢰성|불량|FMEA|8D|검증|밸리데이션|QA"),
 ("flask", "실험|시험|SEM|XRD|해부|약리|GMP|GLP|화학|제형|합성|의약|임상|바이오|세포|의학|질환|성분|분석기기|유기|고분자|배양|원료|처방|HPLC|식품|레시피|물성|재료|소재|금속|약사"),
 ("mega", "광고|마케팅|브랜드|홍보|캠페인|SNS|매체|퍼포먼스|CRM|프로모션|보도자료|PR\\b|카피|SEO|채널|미디어"),
 ("pen", "디자인|포토샵|일러스트|Figma|피그마|영상|촬영|편집|콘텐츠|UX|UI|프로토타|스케치|게임|시나리오|글쓰기|연출|방송|와이어프레임|크리에이티브|색|패턴"),
 ("box", "재고|물류|발주|구매|SCM|납기|입찰|조달|수요예측|창고|운송|선적|포워딩|S&OP|생산계획|소싱|수불|배차|공급"), ("build", "부동산|건설|임대차|건축|시공|토목|상권|입지|분양|감정평가|공사|점포|시설|공조|배관|소방|구조 ?해석|구조물"),
 ("people", "인사|채용|평가 ?제도|조직|고객|영업|교육|상담|노사|HR|면담|응대|서비스|협상|이해관계자|가맹|환자"),
 ("chart", "데이터|분석|통계|지표|시각화|KPI|Tableau|GA|실적|매출|모델링|대시보드|수치|A/B|숫자|측정"), ("db", "ERP|SAP|시스템|DB|데이터베이스|MES|전산|플랫폼|솔루션|HRIS"),
 ("search", "시장|조사|리서치|트렌드|벤치마킹|경쟁사|정보|동향|탐색"), ("cal", "일정|프로젝트|PM\\b|WBS|기획|애자일|스크럼|로드맵|운영|관리"),
 ("doc", "보고서|문서|작성|기획서|품의|공문|서류|매뉴얼|한글|개조식|기안|논문|독해"), ("gear", "설비|공정|기계|장비|제품|기술|정비|생산|제조|진공|유압|용접|역학|센서|로봇|자동화|자동차|부품|항공|가공|열|유체|금형"),
 ("tool", "운전|자격|면허|도구|실무"), ("book", ".")]
SOFT = [("check", "꼼꼼|놓치지|정확|디테일|세심|오차|틀린|확인|검증|집중력|관찰|섬세|기록|정리"), ("anchor", "침착|멘탈|흔들리지|스트레스|압박|회복|냉정|평정|감정|당황|담대|민원|클레임"),
 ("fire", "끈기|버티|견디|체력|집요|끝까지|인내|근성|파고드|포기|야근|열정|부지런|성실|뚝심|실행|추진|도전|적극|주도|적응|발로|행동"),
 ("shield", "책임|정직|윤리|규정|보안|신뢰|원칙|안전|청렴|비밀|도덕|신중"),
 ("clock", "일정|마감|시간|우선순위|멀티|계획|동시에|기한|빠르|빠른|속도|순발|기민"), ("mega", "설득|협상|발표|주장|거절|목소리"),
 ("link", "조율|협업|협력|중재|사이|팀워크|조정|부서|이해관계|리더|관계|연결|네트워|손발"), ("chat", "소통|커뮤니케이션|설명|말하|듣|경청|글|전달|질문|번역"),
 ("heart", "공감|친화|배려|서비스|사용자|고객|사람|돕|환자|붙임성|눈치|유연|겸손|호감"), ("up", "배우|학습|성장|공부|따라가|개선|새로운|변화|익히"),
 ("target", "논리|분석|판단|원인|문제|구조|데이터|숫자|수리|전략|의사결정|목표|비판|관점|객관|성과|사고"), ("bulb", ".")]
TOOL = [("mail", "메일|전화|메신저|화상|줌|Slack|슬랙|Teams|WhatsApp|WeChat|카카오|통화"), ("car", "자차|차량|드론"), ("sheet", "엑셀|Excel|스프레드|시트"),
 ("slides", "PPT|파워포인트|PowerPoint|제안서|제품설명회|키노트"), ("mega", "광고|마케팅|SNS|인스타|유튜브|메타|CRM|홍보|어드민|스마트스토어"), ("search", "DART|전자공시|뉴스|조사|KITA|리서치|통계청|논문|특허|블룸버그|검색|포털|커뮤니티|레퍼런스|사이트|판례"),
 ("cad", "CAD|CATIA|SolidWorks|NX|Creo|Revit|BIM|SketchUp|스케치업|도면|3D|라이노|CLO"), ("pen", "포토샵|일러스트|Figma|피그마|프리미어|영상|촬영|카메라|편집|캔바|Adobe|After Effects|디자인|InDesign|Blender|Maya|Photoshop"),
 ("chart", "GA|애널리틱스|Tableau|태블로|Power BI|대시보드|SPSS|\\bR\\b|SAS|Minitab|통계|Looker|Amplitude|분석 ?(?:도구|툴)"), ("code", "Python|SQL|GitHub|Git|VS ?Code|IntelliJ|Java|C\\+\\+|React|코딩|Postman|API|Jupyter|언어|Xcode|Android Studio|엔진|Unity|Unreal"),
 ("net", "Docker|Kubernetes|AWS|클라우드|서버|Linux|리눅스|Jenkins|Terraform|네트워크|SIEM|방화벽|모니터링|Grafana"), ("chip", "MATLAB|Simulink|(?<!H)PLC|회로|오실로|CANoe|EDA|Cadence|Synopsys|시뮬|TCAD|임베디드|디버거|ANSYS|CAE|구조 ?해석"),
 ("cal", "Jira|Notion|노션|Confluence|일정|프로젝트|Asana|Trello|체크리스트"), ("mega", "광고|마케팅|SNS|인스타|유튜브|메타|CRM|홍보|어드민|스마트스토어"),
 ("db", "ERP|SAP|시스템|더존|MES|POS|그룹웨어|WMS|HRIS|전산|DB|플랫폼|솔루션|LIMS|PLM|단말|Oracle|프로그램|앱|포털"), ("flask", "HPLC|현미경|분석기|실험|시험기|측정기|SEM|시약|GC|클린룸|멀티미터|계측|측정"),
 ("doc", "Word|워드|한글|문서|서류|계약|보고|대장|양식|매뉴얼|일지|자료|SOP|표준|규정|리포트|견적|성적서|시방서|노트(?!북)"), ("gear", "장비|설비|공구|키트|기계|로봇|지게차|용접|게이지"), ("tool", ".")]
def cands(rules, s, last=False):
    """맞는 종류를 순서대로. last=True 면 뒤에 나오는 말이 우선(우리말은 핵심 낱말이 뒤에 온다)"""
    L = [(k, [m.start() for m in re.finditer(r, s)]) for k, r in rules[:-1]]
    L = [(k, v[-1]) for k, v in L if v]
    if last:
        L.sort(key=lambda x: -x[1])
    return [k for k, _ in L] + [rules[-1][0]]
def assign(rules, items, last=False):
    """한 직무 안에서는 되도록 다른 아이콘을 쓴다"""
    used, out = set(), []
    for s in items:
        c = cands(rules, s, last); k = next((x for x in (c[:-1] or c) if x not in used), c[0]); used.add(k); out.append(k)
    return out
def split(s):   # 끝에 붙은 괄호는 작은 설명으로
    m = re.fullmatch(r"([^()]+?)\s*\(([^()]+)\)", s.strip())
    return (m[1], m[2]) if m else (s, "")


# ── 화면 그리기 (2026-12-30 대표님: 스킬을 글만 말고 아이콘과 함께). 직무 쪽은 render(), 목록에서 뜨는 창은 template.html skillsHtml() 이 같은 모양으로 그린다
def keys(j):
    """직무 하나의 아이콘 이름표 [하드, 소프트, 도구]: 뜨는 창이 읽는다"""
    return [assign(HARD, j["skills"]["hard"]), assign(SOFT, j["skills"]["soft"], True), assign(TOOL, j["tools"]), assign(HARD, j["tasks"])]


def tasks(j):
    """'하는 일' 카드: 아이콘 + 글. '가: 나' 는 굵은 말과 작은 설명으로 나눈다 (글은 그대로)"""
    from html import escape as E
    def txt(x):
        m = re.match(r"([^:()]{2,24}): (.+)$", x)
        a, b = (m[1], m[2]) if m else split(x)
        return f"<b>{E(a)}</b>" + (f"<small>{E(b)}</small>" if b else "")
    return '<ul class="list jx-c jx-task">' + "".join(f'<li><svg viewBox="0 0 24 24" aria-hidden="true">{P[k]}</svg><div>{txt(x)}</div></li>' for x, k in zip(j["tasks"], assign(HARD, j["tasks"]))) + "</ul>"


def render(j, h="h3"):
    from html import escape as E
    svg = lambda k, c="": f'<svg{f" class={chr(34)}{c}{chr(34)}" if c else ""} viewBox="0 0 24 24" aria-hidden="true">{P[k]}</svg>'
    kh, ks, kt = keys(j)[:3]
    w = j.get("skillWhy") or {}   # 2027-01-01 역량마다 '왜 필요한지' 한 줄
    at = lambda k, i: f' data-why="{E(w[k][i])}"' if i < len(w.get(k) or []) else ""
    def txt(x, tag="b"):
        a, b = split(x)
        return f"<{tag}>{E(a)}" + (f"</{tag}><small>{E(b)}</small>" if b and tag == "b" else f" <small>{E(b)}</small></{tag}>" if b else f"</{tag}>")
    return ('<div class="skz">'
            f'<{h} class="skz-h">하드 스킬 <small>배우고 익히는 실무 능력</small></{h}><ul class="skz-hard">'
            + "".join(f'<li{at("hard", i)}><span class="skz-i">{svg(k)}</span><div>{txt(x)}</div>{svg(k, "skz-g")}</li>' for i, (x, k) in enumerate(zip(j["skills"]["hard"], kh)))
            + f'</ul><{h} class="skz-h">소프트 스킬 <small>일하는 태도와 성향</small></{h}><ul class="skz-soft">'
            + "".join(f'<li{at("soft", i)}><span class="skz-i">{svg(k)}</span><div>{txt(x)}</div></li>' for i, (x, k) in enumerate(zip(j["skills"]["soft"], ks)))
            + f'</ul><{h} class="skz-h">자주 쓰는 도구</{h}><ul class="skz-tool">'
            + "".join(f'<li>{svg(k)}{txt(x, "span")}</li>' for x, k in zip(j["tools"], kt)) + "</ul></div>")
