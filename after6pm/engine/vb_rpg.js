// 12-15 바이브코딩 분야 RPG 묶음 1·2: 분야 7 · 세부 기능 42 · 스택 10 · 의뢰 이름 → 분야·기능 꼬리표 · 새 의뢰 이름 14 · 간판 분야 · 첫 파일럿 '무엇을 만들까'.
// 숨김 스위치 VB_RPG_ON(node: VB_RPG=1 · 브라우저: 주소 꼬리 -vbrpg). 끄면 이 파일의 어떤 함수도 상태를 건드리지 않는다(vibe.js 가 스위치를 보고 부른다).
// 데이터와 순수 함수만 둔다. 난수는 받은 r 로 한 번만 쓰거나(의뢰 이름 고르기: 끈 상태의 r.pick 과 같은 한 번) 판 씨앗 해시로 고른다. 상태 바꾸기는 vibe.js 에서.
// 묶음 2: 분야 Lv1~10 · 세 번의 벽(Lv3·6·9 앞, 웹소설과 같은 눈금) · 분야 공부·기술 영상·개발자 모임 · 본업·취미 연결 · 게임 개척 문. 숫자 손잡이는 VB_G 한 곳.
import { hashStr } from "./rng.js";
export const VB_RPG_ON = (typeof process !== "undefined" && process.env?.VB_RPG === "1") || (typeof location !== "undefined" && /-vbrpg/.test(location.hash || ""));

// ───────── 분야 7 ─────────
// kind: st 꾸준한 분야 · tr 유행 타는 분야 · mi 틈새 분야. dem 수요 · comp 경쟁(묶음 3 붐·가격 붕괴에서 쓴다. 묶음 1은 데이터만)
// ft: 세부 기능 6개씩(★ = 같은 기능 3번 납품) · sk: 잘 맞는 스택 · open0: 처음부터 의뢰가 오는가(게임은 개척 분야)
export const FIELDS = {
  web: { n: "웹사이트", kind: "st", dem: 1.2, comp: 0.85, open0: 1, sk: ["nocode", "web", "db"],
    ft: { home: "가게 홈페이지", rsv: "예약 페이지", apply: "신청·추첨 페이지", gal: "갤러리", member: "회원 페이지", land: "랜딩 페이지" } },
  auto: { n: "업무 자동화", kind: "st", dem: 1.0, comp: 0.5, open0: 1, sk: ["sheet", "py", "bot"],
    ft: { report: "보고서 자동화", notify: "알림 봇", settle: "정산 툴", sms: "문자 발송", sched: "일정 보드", macro: "시트 매크로" } },
  app: { n: "앱", kind: "tr", dem: 0.95, comp: 0.7, open0: 1, sk: ["mobile", "db", "pay"],
    ft: { rsv: "예약 앱", stamp: "출결·스탬프 앱", member: "회원권 앱", field: "현장 기록 앱", tablet: "태블릿 접수 앱", coupon: "쿠폰 앱" } },
  shop: { n: "커머스·결제", kind: "tr", dem: 1.05, comp: 0.75, open0: 1, sk: ["pay", "nocode", "web"],
    ft: { order: "주문·결제", wait: "웨이팅", stock: "재고·발주", subs: "정기 결제", kiosk: "키오스크", drop: "한정 판매" } },
  data: { n: "데이터·대시보드", kind: "mi", dem: 0.75, comp: 0.35, open0: 1, sk: ["sheet", "py", "db"],
    ft: { sales: "매출 대시보드", agg: "집계 대시보드", cost: "원가 계산", prog: "진도판", stat: "통계판", ledger: "장부 정리" } },
  ai: { n: "AI 도구", kind: "tr", dem: 1.1, comp: 0.8, open0: 1, sk: ["aiapi", "py", "bot"],
    ft: { bot: "상담봇", review: "리뷰 답글", sum: "요약 버튼", grade: "채점 보조", search: "문서 검색", sort: "분류 도우미" } },
  game: { n: "게임", kind: "mi", dem: 0.55, comp: 0.4, open0: 0, sk: ["engine", "web", "mobile"],
    ft: { quiz: "퀴즈 게임", roulette: "이벤트 룰렛", edu: "교육용 게임", escape: "방탈출 웹", fan: "팬 미니게임", commute: "출근길 게임" } },
};
export const FIELD_KEYS = Object.keys(FIELDS);
export const fieldN = (f) => FIELDS[f]?.n || "";
export const featN = (ft) => { const [f, k] = String(ft || "").split("."); return FIELDS[f]?.ft[k] || ""; };
export const FEAT_N = FIELD_KEYS.reduce((a, f) => a + Object.keys(FIELDS[f].ft).length, 0); // 42

// ───────── 스택 10 ─────────
export const STACKS = {
  nocode: { n: "노코드 빌더", f: ["web", "shop"] },
  sheet: { n: "스프레드시트·매크로", f: ["auto", "data"] },
  py: { n: "파이썬", f: ["auto", "data", "ai"] },
  web: { n: "웹(HTML·JS)", f: ["web", "shop", "game"] },
  mobile: { n: "모바일 앱", f: ["app", "game"] },
  db: { n: "DB", f: ["web", "app", "data"] },
  pay: { n: "결제 연동", f: ["shop", "app"] },
  bot: { n: "메신저 봇", f: ["auto", "ai"] },
  aiapi: { n: "AI API", f: ["ai"] },
  engine: { n: "게임 엔진", f: ["game"] },
};
export const stackN = (k) => STACKS[k]?.n || "";

// ───────── 지금 의뢰 이름 45개 → 분야.기능 (vibe.js INDS·DOMS 의 일감 이름. 앞의 업종·도메인 이름은 떼고 본다) ─────────
export const NAME_TAG = {
  // 웹사이트 12
  "수강 신청 페이지": "web.apply", "숙제 제출 페이지": "web.member", "수업 예약 페이지": "web.rsv", "가게 홈페이지": "web.home", "포인트 적립 페이지": "web.member", "시술 사진 갤러리": "web.gal",
  "상담 예약 페이지": "web.rsv", "진료 예약 페이지": "web.rsv", "민원 접수 페이지": "web.apply", "행사 신청·추첨 시스템": "web.apply", "배송 조회 페이지": "web.member", "수강 관리 시스템": "web.member",
  // 앱 8
  "출결 앱": "app.stamp", "회원권 관리 앱": "app.member", "출석 스탬프 앱": "app.stamp", "단골 쿠폰 앱": "app.coupon", "예약 앱": "app.rsv", "설비 점검 기록 앱": "app.field", "문진표 태블릿 앱": "app.tablet", "입출고 기록 앱": "app.field",
  // 커머스·결제 4
  "예약·주문 페이지": "shop.order", "예약·웨이팅 페이지": "shop.wait", "주방 발주 앱": "shop.stock", "재고·발주 알림 봇": "shop.stock",
  // 데이터·대시보드 6
  "불량 집계 대시보드": "data.agg", "매장 매출 대시보드": "data.sales", "학습 진도 대시보드": "data.prog", "구독자 통계 대시보드": "data.stat", "매물 관리 대장": "data.ledger", "매장 원가 계산 툴": "data.cost",
  // AI 도구 2
  "고객 안내 챗봇": "ai.bot", "과제 채점 보조 툴": "ai.grade",
  // 업무 자동화 13
  "학부모 알림 봇": "auto.notify", "재고 알림 봇": "auto.notify", "보고서 자동화 툴": "auto.report", "작업 지시서 자동화": "auto.report", "실적 보고 자동화 툴": "auto.report", "행사 상품 등록 툴": "auto.macro",
  "재진 안내 알림 봇": "auto.sms", "임대료 정산 툴": "auto.settle", "계약 만기 알림 봇": "auto.notify", "원고 일정 관리 보드": "auto.sched", "협찬 견적 자동화": "auto.macro", "보고 양식 자동화": "auto.report", "배차 일정 보드": "auto.sched",
};
// 새 의뢰 이름 17개(묶음 1의 14개 + 묶음 2 데이터 3개): 누가 맡기나(ind = 업종 · dom = 도메인 시대 도메인) · 분야.기능. 게임은 개척 분야라 그 분야가 열린 판에서만 나온다
export const XNAMES = [
  { nm: "학부모 상담봇", ind: "academy", t: "ai.bot" }, { nm: "리뷰 답글 도우미", ind: "shop", t: "ai.review" }, { nm: "수업 후기 요약 버튼", ind: "fit", t: "ai.sum" }, { nm: "시술 상담 분류 도우미", ind: "salon", t: "ai.sort" },
  { nm: "성적 통계판", ind: "academy", t: "data.stat" }, { nm: "매출 정리표", ind: "shop", t: "data.sales" }, { nm: "시술 원가 계산표", ind: "salon", t: "data.cost" }, // 12-15 묶음 2(대표 "추천대로"): 데이터 분야 초반 업종 이름
  { nm: "회원권 정기 결제 페이지", ind: "fit", t: "shop.subs" }, { nm: "테이블 키오스크 주문", ind: "shop", t: "shop.kiosk" },
  { nm: "영단어 퀴즈 게임", ind: "academy", t: "game.quiz" }, { nm: "역사 방탈출 웹", ind: "academy", t: "game.escape" }, { nm: "스트레칭 따라 하기 게임", ind: "fit", t: "game.edu" }, { nm: "매장 이벤트 룰렛", ind: "shop", t: "game.roulette" },
  { nm: "대기 손님 미니게임", ind: "salon", t: "game.fan" }, { nm: "안전 교육 미니게임", dom: "mfg", t: "game.edu" }, { nm: "팬 참여 미니게임", dom: "content", t: "game.fan" }, { nm: "출근길 한 판 게임", dom: "content", t: "game.commute" },
];
// 이름 끝말로 어림(표에 없는 이름: 예전 저장의 바뀐 이름 · 다른 사건이 만든 이름). 긴 끝말부터 본다
const TAIL = [["대시보드", "data.agg"], ["챗봇", "ai.bot"], ["상담봇", "ai.bot"], ["알림 봇", "auto.notify"], ["봇", "auto.notify"], ["문자", "auto.sms"], ["자동화", "auto.report"], ["게임", "game.quiz"], ["툴", "auto.macro"], ["보드", "auto.sched"], ["대장", "data.ledger"], ["앱", "app.rsv"], ["갤러리", "web.gal"], ["홈페이지", "web.home"], ["사이트", "web.home"], ["시스템", "web.member"], ["페이지", "web.rsv"]];
const KEYS = [...Object.keys(NAME_TAG), ...XNAMES.map((x) => x.nm)].sort((a, b) => b.length - a.length);
const XT = Object.fromEntries(XNAMES.map((x) => [x.nm, x.t]));
// 의뢰·프로젝트 이름 → "분야.기능"
export function tagOf(nm) {
  const s = String(nm || "");
  for (const k of KEYS) if (s.endsWith(k)) return NAME_TAG[k] || XT[k];
  for (const [t, v] of TAIL) if (s.endsWith(t)) return v;
  return "web.home";
}
// 앱 공방 문제 → 분야.기능(내 앱 출시 때 분야 경험)
export const PROB_TAG = { rsv: "app.rsv", att: "app.stamp", settle: "auto.settle", stock: "shop.stock", review: "ai.review", report: "ai.sum", bot: "ai.bot", sms: "auto.sms", cal: "web.rsv", crm: "data.ledger", quiz: "game.quiz" }; // quiz: 묶음 4 새 문제 카드(스위치를 켠 판에만 PROBS 에 들어간다)

// ───────── 손잡이(측정용 덮어쓰기: VBRPG_K='{"pick":{"focus":2}}') ─────────
export const VB_RPG = {
  pick: { focus: 1.5 }, // 간판 분야 의뢰 이름 가중
  star: 3, // 같은 기능·스택 3번이면 ★
  recent: 10, // 최근 납품 분야 기록 칸
  // 경험치(쌓기만, 묶음 2에서 Lv·벽): 만들기 1칸 +2 · 납품 +8(제때 +2) · 재작업 끝 납품 +4 · 실패 +6 · 내 앱 출시 +12 · 방향 틀기 +3 · 유지보수 계약 달마다 +1 · 사내 자동화·내 사이트 +8
  xp: { build: 2, deliver: 8, onTime: 2, redo: 4, fail: 6, launch: 12, pivot: 3, ret: 1, own: 8 },
  cap0: 150, // 묶음 1 첫 벽 문턱(예전 저장 꼴 확인용). 묶음 2부터 문턱은 gxpCap(넘은 벽 수)
};
try { const K = typeof process !== "undefined" && process.env?.VBRPG_K; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) VB_RPG[k] = typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...VB_RPG[k], ...o[k] } : o[k]; } } catch { /* 손잡이 글이 깨졌으면 기본값 */ }

// ───────── 상태(s.vibe.rpg) ─────────
// v 꼴 번호 · focus 간판 분야(null = 아직) · f0 첫 파일럿 분야 · pk 첫 파일럿 '무엇을 만들까'를 봤다(1) · fd 분야별 납품·출시 수 · gxp 분야 경험치(쌓기만)
// ftN 기능별 납품 수("분야.기능") · skN 스택별 납품 수 · last 최근 납품 분야(10칸) · po 개척한 분야(게임: 묶음 2 개척 문) · old 끈 채 키운 저장에서 옮겨 왔다(1)
// 묶음 2(v2): wl{분야:{n 넘은 벽, m{r 인연·e 경험·b 공부} 재료, re 다시 붙는 달, f 막힌 수}} · vd{t,n} 이달 영상 · mt 개발자 모임 간 달 · pt 벽 돌파 포인트 · wf 벽 실패 수
//   묶음 3(v3): bm{k 붐, t0 첫 달, n 길이} 지금 붐 · bq 다음 붐이 시작할 수 있는 달 · bn 지난 붐 수 · bp 지난 붐 키 · cr{f, t1} 붐이 식은 분야의 가격 붕괴(t1 달 전까지) · bt 붐을 탄 납품 수
//   lk{job·hb:1} 본업·취미 연결을 줬나 · gq 게임 개척 문을 띄운 달 · fT 간판을 바꾼 달 · jY 출강·심사료 받은 해
//   묶음 4(v4): cb{조합 id: 달} 이번 판에 조합 도감에 적힌 명조합 · cbH{조합 id: "w"|"s"|"ws"} 받은 힌트(w 고객 · s 스택을 알려 줌) · cbL{분야:1} Lv4 힌트를 받은 분야 · cbT 개발자 모임 힌트를 받은 달
//     cs{n3 셋 맞은 납품·출시, n2 둘 맞은 것, web 웹으로 바로 낸 앱, quiz 퀴즈 앱} 세기(측정·도감용)
// 12-15 묶음 5(v5): tr 스킬 트리·칭호. c1{d 주방향, t} 1차 전직 · c2{t} 2차 전직 · got{칸 id: 1 | 0.5} · sp 쓴 포인트 · uh 닿은 업의 이해도 등급 수 · q1·q2 전직 장면을 띄운 달
//   tt{칭호 id: 받은 달} · ts 칭호 띠에 건 칭호 · tm 직접 골랐다(1) · sc 꼼꼼한 계약서 추가 견적 수 · rs 재심사 뒤 출시 수 · sv 서버 증설 수 · rv 역주행 앱 수. 포인트 자체는 저장하지 않는다(엔진 treePts 가 매번 다시 센다)
// 12-15 묶음 6(v6): lt 10년 뒤. t0 바이브를 시작한 달(null = 아직) · seen 분야 섞기가 생긴 걸 알렸나 · mxN 섞은 앱 기획 수 · mn 섞은 앱 출시 수 · pk 섞은 패키지 납품 수
//   fl 섞은 앱이 마지막으로 망한 달 · nq{a, b} 신분야 장면 기다림(섞은 두 분야) · nqT 신분야 장면을 띄운 달 · nf{n 이름, a, b, t 생긴 달, cp 따라 하는 외주자가 오는 달, cpN 알렸나} · ag 첫 코드 장면을 본 해(바이브 나이 해) · agN 본 수
export const ltInit = () => ({ t0: null, seen: 0, mxN: 0, mn: 0, pk: 0, fl: -99, nq: null, nqT: -99, nf: null, ag: 0, agN: 0 });
export const trInit = () => ({ c1: null, c2: null, got: {}, sp: 0, uh: 0, q1: -1, q2: -1, tt: {}, ts: null, tm: 0, sc: 0, rs: 0, sv: 0, rv: 0, ag: 0 }); // ag: 하청 개발자를 한 번이라도 계약했다(묶음 5 QA)
export function rpgInit() { return { v: 6, focus: null, f0: null, pk: 0, fd: {}, gxp: {}, ftN: {}, skN: {}, last: [], po: {}, old: 0, wl: {}, vd: { t: -1, n: 0 }, mt: -1, pt: 0, wf: 0, lk: {}, gq: -99, fT: -99, jY: 0, bm: null, bq: null, bn: 0, bp: null, cr: null, bt: 0, cb: {}, cbH: {}, cbL: {}, cbT: -99, cs: { n3: 0, n2: 0, web: 0, quiz: 0 }, tr: trInit(), lt: ltInit() }; }
export const fieldOpen = (R, f) => !!FIELDS[f] && (!!FIELDS[f].open0 || !!R?.po?.[f]);
export const openFields = (R) => FIELD_KEYS.filter((f) => fieldOpen(R, f));
// 판 씨앗 해시 0~1(난수 흐름을 건드리지 않는다)
export const u01 = (key) => (hashStr(String(key)) % 100000) / 100000;

// 의뢰 이름 고르기: 끈 상태의 r.pick(jobs) 자리에서 난수를 꼭 한 번만 쓴다. 기존 이름 + 그 업종·도메인의 새 이름(열린 분야만), 간판 분야 ×1.5
export function namePool(R, base, own) {
  const ex = XNAMES.filter((x) => (own.ind ? x.ind === own.ind : x.dom === own.dom) && fieldOpen(R, x.t.split(".")[0])).map((x) => x.nm);
  return [...base, ...ex];
}
export function pickName(R, list, u, bw) {
  const w = list.map((nm) => { const f = tagOf(nm).split(".")[0]; return (R.focus === f ? VB_RPG.pick.focus : 1) * (1 + VB_G.word * (gLv(R, f) - 1)) * (f === "game" ? VB_G.gameW : 1) * (bw ? bw[f] ?? 1 : 1); }), tot = w.reduce((a, b) => a + b, 0); // 묶음 2: 그 분야 Lv 한 단계마다 +5%(입소문) · 게임은 틈새라 ×0.5 · 묶음 3: bw = 분야 수요 × 붐 무게(boomW)
  let x = u * tot; for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i]; } return list[list.length - 1];
}
// 스택: 분야의 잘 맞는 스택 셋 가운데 씨앗 해시로
export const stackFor = (f, key) => { const L = FIELDS[f]?.sk || ["web"]; return L[Math.floor(u01(key) * L.length) % L.length]; };
// 꼬리표 붙이기(의뢰·프로젝트 객체에 f·ft·sk). 이름을 바꿨으면 다시 부른다
export function tagObj(o, seedKey) { const t = tagOf(o.nm), f = t.split(".")[0]; o.f = f; o.ft = t; o.sk = stackFor(f, `${seedKey}:${o.id}:${o.nm}`); return o; }
// 경험치 쌓기(첫 벽 앞에서 멈춘다)
export function addXp(R, f, n) { if (!FIELDS[f] || !(n > 0)) return 0; const a = R.gxp[f] || 0, b = Math.min(gxpCap(wallN(R, f)), Math.max(a, a + n)); R.gxp[f] = b; return b - a; }
// 납품·출시 한 건 세기(분야 · 기능 · 스택 · 최근 기록)
export function countDone(R, f, ft, sk) {
  if (!FIELDS[f]) return; R.fd[f] = (R.fd[f] || 0) + 1;
  if (ft) R.ftN[ft] = (R.ftN[ft] || 0) + 1; if (sk && STACKS[sk]) R.skN[sk] = (R.skN[sk] || 0) + 1;
  R.last.push(f); if (R.last.length > VB_RPG.recent) R.last.splice(0, R.last.length - VB_RPG.recent);
}
export const ftStar = (R, ft) => (R?.ftN?.[ft] || 0) >= VB_RPG.star;
export const skStar = (R, sk) => (R?.skN?.[sk] || 0) >= VB_RPG.star;
// 가장 많이 납품한 분야(같으면 FIELDS 순서)
export const topField = (R) => FIELD_KEYS.filter((f) => (R?.fd?.[f] || 0) > 0).sort((a, b) => R.fd[b] - R.fd[a])[0] || null;

// ───────── 첫 파일럿 '무엇을 만들까'(요가원 원장님 뒤) ─────────
export const PILOT = [
  { t: "수업 예약 페이지", nm: "요가원 수업 예약 페이지", tag: "web.rsv", text: "\"회원들이 링크 하나로 예약하면 좋겠어요.\" 빈자리가 보이는 시간표부터 그렸다." },
  { t: "출석 스탬프 앱", nm: "요가원 출석 스탬프 앱", tag: "app.stamp", text: "\"열 번 오면 한 번 무료요!\" 휴대폰 화면에 도장 열 칸이 생겼다." },
  { t: "수업 알림 문자", nm: "요가원 수업 알림 문자", tag: "auto.sms", text: "\"전날 저녁에 알려 주면 노쇼가 줄 거예요.\" 시트 한 장과 문자 발송을 이었다." },
  { t: "자주 묻는 질문 상담봇", nm: "요가원 자주 묻는 질문 상담봇", tag: "ai.bot", text: "\"주차돼요? 매트 빌려줘요?\" 같은 질문 스무 개를 상담봇에 넣었다." },
];
export function pilotScene(pid) {
  return { kind: "event", tag: "바이브코딩", title: "무엇을 만들어 드릴까", onChoose: "vb_rpg", vbRpg: "pilot", vbPid: pid || null,
    text: "원장님이 메모지를 내민다. 예약, 출석, 노쇼, 매번 같은 질문. 고칠 것은 많은데 첫 작품은 하나다. 무엇부터 만들까.",
    choices: PILOT.map((p) => ({ t: `${p.t} (${fieldN(p.tag.split(".")[0])})`, eff: {}, text: p.text })) };
}
// 봇: 판 씨앗 해시로 고른다(난수 흐름을 건드리지 않는다)
export const pilotBotPick = (seed) => Math.floor(u01(`${seed}:vbpilot`) * PILOT.length) % PILOT.length;

// ───────── 12-15 묶음 2: 분야 Lv1~10 · 세 번의 벽 · 공부·영상·개발자 모임 · 본업·취미 연결 · 게임 개척 문 ─────────
// 숫자 손잡이는 여기 VB_G 한 곳(측정용 덮어쓰기: VBG='{"xp":{"meet":10}}'). 엔진(vibe.js)은 읽기만 한다.
export const VB_G = {
  lvXp: [0, 30, 80, 150, 300, 520, 820, 1250, 1700, 1900], // 그 단계까지 모아야 하는 분야 경험치(누적). 웹소설 눈금 2500 → 2200 → 묶음 7: Lv9 1800 → 1700 · Lv10 2200 → 1900(1,000판 최고 Lv10 7.9% → 20.4%, 목표 20~30%)
  lvN: ["프롬프트", "따라 하기", "돌아가게", "감 잡음", "믿고 맡김", "노련", "간판", "업계가 앎", "거장", "장인"],
  wallAt: [3, 6, 9], // 이 단계에서 경험치가 멈춘다
  xp: { study: 8, video: 2, meet: 12, wall: 40, link: 30 }, // 분야 공부 · 기술 영상 · 개발자 모임 · 벽 돌파 · 본업·취미 연결(Lv2 문턱까지)
  per: { video: 2 }, // 영상은 달 2번(개발자 모임은 달 1번)
  spd: 0.02, upTo: 3, // Lv1~3: 그 분야 일 만들기 속도 +2%/단계(Lv3까지만)
  lv7: { price: 1.05 }, // Lv7 간판: 그 분야 새 의뢰 단가 ×1.05
  word: 0.05, gameW: 0.5, // 의뢰 이름 가중: 그 분야 Lv 한 단계마다 +5% · 게임 이름 ×0.5(틈새)
  judge: 40, // Lv10 장인: 해마다 11월 그 분야 출강·심사료(만 원 × 물가, 두 분야까지)
  wall: { dc: [50, 38], tier: 10, re: 3, f2: 15, f3: 40, num0: 15 }, // 벽 판정 난이도(재료 2칸 50 · 3칸 38, 벽마다 +10) · 막히면 석 달 숨 고르기 · 두 번째 벽은 그 분야 납품 15건, 세 번째는 40건 · 첫 벽의 숫자 선택지는 +15(QA·대표 12-15: 분야 능력치 선택지가 의미 있게)
  focusGap: 3, // 간판 분야는 석 달에 한 번 바꾼다(대표 12-15 "추천대로")
  gameRe: 24, // 게임 개척 문을 사양하면 그 뒤로 이만큼 지나 조건이 맞을 때 다시
  gameAff: 40, // 게임을 좋아하는 사람과 이만큼 가까우면 게임 개척 문
  bot: { video: 2, hb: 0.3, boom: 0.5, cb: 0.5, web: 0, ag: 0, gq: 0.5 }, // 측정 봇(rpgBot)만 쓰는 값: 달마다 영상 수 · 보드게임 모임·코딩 스터디에 든 판 비율(봇은 취미를 다니지 않아 흉내) · 붐을 따라 간판을 바꾸는 판 비율(나머지는 한 분야 파기) · 묶음 4 알거나 힌트 받은 명조합으로 앱을 기획하는 달 비율(rpgPlan) · web 1이면 스택 점수가 같을 때 웹·노코드(측정 갈래)
};
try { const K = typeof process !== "undefined" && process.env?.VBG; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) VB_G[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...VB_G[k], ...o[k] } : o[k]; } } catch { /* 손잡이 글이 깨졌으면 기본값 */ }
export const gLvRaw = (x) => { const L = VB_G.lvXp; let n = 0; for (let i = 0; i < L.length; i++) if ((x || 0) >= L[i]) n = i + 1; return n; };
export const wallN = (R, f) => R?.wl?.[f]?.n || 0;
export const capLv = (n) => (n >= 3 ? 10 : VB_G.wallAt[n]);
export const gxpCap = (n) => (n >= 3 ? Infinity : VB_G.lvXp[VB_G.wallAt[n]]);
export const gLv = (R, f) => Math.max(1, Math.min(gLvRaw(R?.gxp?.[f] || 0), capLv(wallN(R, f))));
export const atWall = (R, f) => { const n = wallN(R, f); return n < 3 && (R?.gxp?.[f] || 0) >= gxpCap(n); };
export const maxLv = (R) => Object.keys(R?.gxp || {}).reduce((a, f) => Math.max(a, FIELDS[f] ? gLv(R, f) : 1), 1);
export const lvName = (n) => VB_G.lvN[Math.max(1, Math.min(10, n)) - 1];
// Lv 막대: [지금 단계 안에서 모은 것, 다음 단계까지 필요한 것](Lv10 이면 null)
export const lvBar = (R, f) => { const L = gLv(R, f); if (L >= 10) return null; const a = VB_G.lvXp[L - 1], b = VB_G.lvXp[L]; return [Math.min(b, R.gxp[f] || 0) - a, b - a]; };
// 첫 벽(3→4): 분야마다 다름. rel 인연 · exN 경험(그 분야 납품·출시 한 건) · bk 공부 · st 판정 능력치(둘째 선택지) · x 벽 장면 글 · ok 넘었을 때
export const VB_WALL = {
  web: { n: "다 똑같은 템플릿의 벽", rel: "디자인 일 하는 사람들", exN: "가게 손님 눈으로 본 납품", bk: "웹 디자인·접근성 책", st: "sense", stT: "사장님 가게에서 하루 손님을 본다",
    okN: "접속 기록을 처음부터 끝까지 읽었다. 손님 열에 여덟이 첫 화면에서 나갔다. 첫 화면을 '오늘 빈자리' 하나로 바꾸니 예약 문의가 두 배가 됐다.",
    x: "사장님이 화면을 한참 보다 말했다. \"옆 가게 홈페이지랑 똑같네요?\" 코디에게 '깔끔하게'라고만 시킨 결과였다.", ok: "가게 앞에서 손님 동선을 한나절 적었다. 첫 화면에 메뉴판 대신 '오늘 빈자리'를 올렸다. 사장님이 처음으로 캡처를 단체방에 올렸다." },
  auto: { n: "예외의 벽", rel: "회사 옆 팀 실무자", exN: "실제로 돌아간 자동화 하나", bk: "시트·파이썬 책", st: "talk", stT: "실무자에게 예외를 하나씩 묻는다",
    okN: "멈춘 날의 기록을 다 모아 읽었다. 공휴일·띄어쓰기·빈칸, 세 가지뿐이었다. 셋을 따로 거르게 하니 월요일 아침 알림이 조용해졌다.",
    x: "자동화가 월요일마다 멈춘다. 공휴일이 낀 주, 이름에 띄어쓰기가 있는 사람, 빈칸 하나. 사람이 할 때는 알아서 넘기던 것들이다.", ok: "예외를 모아 표 하나로 만들었다. 멈추는 대신 '사람이 볼 것' 칸으로 보내게 했다. 월요일 아침 알림이 조용해졌다." },
  app: { n: "심사의 벽", rel: "앱 만드는 개발자들", exN: "앱 장터에 올린 한 건", bk: "장터 정책 문서", st: "sense", stT: "거절된 앱을 쓰는 사람 눈으로 다시 본다",
    okN: "거절 메일 세 통과 정책 문서를 한 줄씩 맞대 읽었다. 걸린 곳은 결제 화면 하나였다. 네 번째 메일 제목은 '승인'이었다.",
    x: "세 번째 거절 메일. 사유는 영어 세 줄. 기능은 다 되는데, 장터가 원하는 앱이 뭔지 모르겠다.", ok: "처음 깐 사람처럼 앱을 눌러 봤다. 거절 사유 세 줄이 화면 세 장에서 그대로 보였다. 셋을 고치고 다시 냈다. 네 번째 메일 제목은 '승인'이었다." },
  shop: { n: "결제 사고의 벽", rel: "가게 사장님들", exN: "결제 붙은 납품 한 건", bk: "결제·환불 규정", st: "talk", stT: "사장님과 환불 순서를 같이 짠다",
    okN: "결제 기록을 처음부터 끝까지 읽었다. 버튼을 두 번 누르면 두 번 나가는 길이 있었다. 그 길을 막고 환불 버튼을 만들었다. 사장님 전화가 멈췄다.",
    x: "주문 하나가 두 번 결제됐다. 환불 버튼은 만든 적이 없다. 사장님 전화가 세 통 와 있다.", ok: "사장님과 마주 앉아 환불 순서를 한 줄씩 적었다. 그대로 환불 버튼을 만들고, 같은 결제가 두 번 지나가지 못하게 막았다. 사장님이 \"이제 밤에 잘 수 있겠네요\" 했다." },
  data: { n: "숫자가 안 맞는 벽", rel: "회계·재무 일 하는 사람", exN: "숫자를 맞춰 본 납품 한 건", bk: "통계 책", st: "talk", stT: "장부 주인에게 숫자를 하나씩 읽어 달라고 한다",
    okN: "매출 숫자를 하루씩 따라 내려갔다. 취소된 주문이 매출에 그대로 남아 있었다. 장부와 한 줄씩 맞추는 칸을 따로 만들었다. 7%가 0.2%가 됐다.",
    x: "대시보드는 예쁘다. 그런데 사장님 장부와 매출이 7% 다르다. 어디서 새는지 아무도 모른다.", ok: "사장님이 장부를 한 줄씩 읽어 주다가 \"이건 손님이 취소한 거예요\" 했다. 대시보드에는 그게 매출로 남아 있었다. 7%가 0.2%가 됐다." },
  ai: { n: "그럴듯한 거짓말의 벽", rel: "AI 다루는 개발자들", exN: "상담봇·AI 도구 납품 한 건", bk: "AI 요금표·사용 설명서", st: "write", stT: "모르면 모른다고 하게 지시문을 다시 쓴다",
    okN: "상담봇이 한 대답 기록을 다 읽었다. 틀린 대답은 늘 메뉴판에 없는 질문에서 나왔다. 그런 질문은 사장님께 넘기게 했다. 틀린 대답이 없어졌다.",
    x: "상담봇이 없는 메뉴를 안내했다. 손님이 그 메뉴를 시키러 왔다. 사장님이 캡처를 보냈다.", ok: "메뉴판에 없는 건 '사장님께 넘기기'로 보내게 했다. 대답이 짧아졌는데 틀린 대답이 없어졌다." },
  game: { n: "재미의 벽", rel: "보드게임 모임 사람들", exN: "친구들이 해 본 게임 한 판", bk: "게임 디자인 책", st: "sense", stT: "친구 셋이 하는 걸 옆에서 말없이 본다",
    okN: "친구들이 폰을 내려놓은 순간을 기록에서 찾았다. 셋 다 첫 10초에 멈췄다. 첫 10초에 할 일을 하나만 남기니 \"한 판만 더\"가 나왔다.",
    x: "돌아가는 게임이다. 버그도 없다. 친구 셋이 1분 만에 폰을 내려놨다. \"근데 이거 뭐 하는 거야?\"", ok: "첫 10초에 할 일을 하나만 남겼다. 점수가 오르는 소리를 넣었다. 친구가 \"한 판만 더\" 하고 폰을 안 놓았다." },
};
// 두 번째 벽(6→7)과 세 번째 벽(9→10). {F} = 분야 이름
export const VB_WALL2 = [
  null,
  { n: "내 옛 코드의 벽", x: "3년 전 {F} 코드를 열었다. 누가 짰는지 모르겠다. 내가 짰다. 고칠 곳 하나를 건드리니 세 군데가 같이 무너졌다.", ok: "옛 코드를 쓰는 사람 화면부터 한 장씩 그림으로 그렸다. 버릴 것과 남길 것을 나눴다. 다음 납품부터 같은 기능을 반나절에 붙였다.",
    okN: "옛 코드가 돈 기록을 처음부터 끝까지 읽었다. 같은 일을 세 군데서 따로 하고 있었다. 한 곳으로 모으니 고칠 곳 하나가 정말 하나가 됐다." },
  { n: "장인의 벽", x: "{F} 일을 마흔 건 넘게 했다. 다 비슷하게 만든다. 손에 익은 프롬프트가 나를 가둔다. 선배가 한마디 했다. \"이제 너만 만들 수 있는 걸 만들어.\"", ok: "늘 쓰던 프롬프트를 다 지우고 처음 이 일을 하던 밤의 메모를 꺼냈다. 그때 하고 싶던 것 하나를 만들었다. 사장님이 \"이건 어디서도 못 봤어요\" 했다.",
    okN: "지난 마흔 건의 기록을 다 펼쳤다. 고맙다는 말은 늘 내가 손으로 따로 고친 자리에서 나왔다. 그 자리만 모아 나만의 방식으로 만들었다. 사장님이 \"이건 어디서도 못 봤어요\" 했다." },
];
export const wallName = (f, n) => (n === 0 ? VB_WALL[f]?.n : VB_WALL2[n]?.n) || "벽";
// 재료 이름(벽 카드·장면). 첫 벽: r 인연 · e 경험 · b 공부. 두·세 번째 벽: f 그 분야 납품 수 · r 인연 · b 공부
export const matName = (f, n, k) => (n === 0 ? { r: VB_WALL[f]?.rel, e: VB_WALL[f]?.exN, b: VB_WALL[f]?.bk } : { f: `${fieldN(f)} 납품 ${n === 1 ? VB_G.wall.f2 : VB_G.wall.f3}건`, r: n === 1 ? "같은 분야 개발자들" : "선배·라이벌", b: "공부·영상" })[k] || "";
// 본업 → 분야(그 분야 Lv2 로 시작) · 취미 → 분야 · 게임 개척 문을 여는 취미
export const JOB_LINK = { dev: "app", plan: "data", acct: "data", dsgn: "web", pm: "web" };
export const HOBBY_LINK = { code: "ai" };
export const GAME_HOBBY = ["board", "code"];
// 게임 개척 문 장면
export function gameScene(via) {
  return { kind: "event", tag: "바이브코딩", title: "이거 게임으로 만들면", onChoose: "vb_rpg", vbRpg: "game", best: [], // QA·대표 12-15: 판정 없는 선택지에는 추천을 달지 않는다
    text: `${via} 누가 말했다. "이거 게임으로 만들면 재밌겠다." 웃자고 한 말인데, 집에 오는 길에 화면이 머릿속에 그려졌다. 가게 예약 버튼만 만들던 손이다.`,
    choices: [{ t: "주말에 작은 게임 하나를 만들어 본다", eff: {}, text: "토요일 밤을 통째로 썼다. 돌아가는 건 퀴즈 한 판뿐인데, 친구들이 세 번이나 다시 했다. 단체방에 링크가 돌았다." },
      { t: "지금 하는 일에 집중한다", eff: {}, text: "메모장에 한 줄만 적어 두고 닫았다." }] };
}
// 봇: 벽 장면은 확률이 높은 쪽, 게임 문은 연다
export const wallBest = (pNum, pOther) => (pOther > pNum ? 1 : 0);

// ───────── 12-15 묶음 3: 분야 수요 · 붐 7종 · 경쟁 몰림 · 가격 붕괴 · 스택 ★ · 포트폴리오 이미지 ─────────
// 붐은 판 씨앗 해시로 정한다(난수를 쓰지 않아 켠 판의 난수 흐름이 붐 때문에 갈리지 않는다). 달 마감에 정하면 다음 달이 나이 0.
// 화면·알림은 일어난 뒤에만(붐이 왔다 · 외주자가 몰렸다 · 붐이 식었다). 다음 붐을 미리 알려 주는 '소문'은 넣지 않았다(예고 금지).
export const VB_BOOM = {
  ai: { n: "상담봇 붐", f: "ai", x: "요즘 가게 사장님들이 만나면 상담봇 얘기뿐이다. \"우리 가게도 AI로 하나\"" },
  nocode: { n: "노코드 붐", f: "web", rev: 1, up: "auto", x: "사장님들이 홈페이지를 직접 만들기 시작했다. 대신 \"직접 만든 게 꼬였어요\" 하는 연락이 온다." },
  shop: { n: "무인 매장·키오스크 붐", f: "shop", x: "동네에 무인 가게가 한 달에 두 곳씩 생긴다. 키오스크·결제 붙여 달라는 문의가 늘었다." },
  data: { n: "대시보드 붐", f: "data", x: "\"숫자로 보여 줘\"가 유행어가 됐다. 사장님들이 대시보드를 찾는다." },
  auto: { n: "사내 자동화 열풍", f: "auto", x: "회사마다 '업무 자동화' 공모전을 한다. 옆 팀에서도 매크로 얘기를 한다." },
  app: { n: "동네 가게 예약 앱 붐", f: "app", x: "미용실·필라테스마다 예약 앱을 하나씩 낸다. 앱 만들어 달라는 연락이 늘었다." },
  game: { n: "숏폼 게임 붐", f: "game", need: "game", x: "짧은 웹 게임이 단체방마다 돈다. 가게 이벤트로 게임을 만들어 달라는 사람이 생겼다." },
};
export const BOOM_KEYS = Object.keys(VB_BOOM);
export const VB_BM = {
  first: [10, 16], gap: [10, 16], len: [4, 6], // 투잡 시작 뒤 첫 붐 10~16달 · 붐 사이 10~16달 · 붐 길이 4~6달(설계안)
  mk: [1.5, 1.6, 1.4, 1.2, 1.05, 1.0], // 붐 나이별 시장(그 분야 의뢰 이름 무게)
  cp: [1.0, 1.0, 1.5, 2.0, 2.3, 2.2], // 붐 나이별 따라 하는 외주자(셋째 달부터 몰림)
  dem: 1, // 분야 수요(FIELDS.dem)를 이름 무게에 얼마나 섞나(1 = 그대로)
  rev: { down: 0.7, up: 1.3 }, // 노코드 붐: 웹사이트 이름 ×0.7 · 업무 자동화 ×1.3
  price: { lo: 0.6, hi: 1.3 }, // 분야 RPG 단가 배율(Lv7 × 막 뜬 붐 × 몰림 × 가격 붕괴)을 한 번에 곱하고 한 번만 5만 단위로 반올림, 그 범위(묶음 7: 위 1.1 → 1.3)
  bxp: 1, // 묶음 7 측정 손잡이: 붐 때 받은 그 분야 의뢰를 납품하면 분야 경험치 ×(1 = 그대로)
  hot: [1.2, 1.15], // 묶음 7: 막 뜬 붐(나이 0·1달, 몰림 전) 그 분야 재능마켓·공고 단가(붐을 탄 판이 한 분야 판보다 파이어가 낮았다)
  crash: { mul: 0.7, len: 6 }, // 붐이 식은 분야: 재능마켓·공고 단가 −30% 여섯 달
  win: { crowd: 0.05, img: 0.10 }, // 견적 따낼 확률: 몰림 한 단계(cp −1)마다 −5%p · 포트폴리오 이미지 밖 −10%p(가까운 분야는 절반)
  img: 5, // 최근 10건 중 같은 분야가 이만큼이면 '○○ 전문'
  stk: 0.10, // 스택 ★: 그 스택 일 만들기 +10%(설계안)
  app: 6, // 내 앱 기획: 붐 분야 문제면 +6
};
try { const K = typeof process !== "undefined" && process.env?.VBBM; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) VB_BM[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...VB_BM[k], ...o[k] } : o[k]; } } catch { /* 측정용 손잡이(VBBM='{"hot":[1.3,1.2]}') */ }
export const NEAR = { web: ["shop", "app"], auto: ["data", "ai"], app: ["web", "game"], shop: ["web", "app"], data: ["auto", "ai"], ai: ["auto", "data"], game: ["app", "web"] };
// 지금 붐(나이 a = s.t − t0, 0부터). 아직 시작 전·끝났으면 null
export const boomNow = (R, t) => { const B = R?.bm; if (!B || t < B.t0 || t >= B.t0 + B.n) return null; const X = VB_BOOM[B.k]; return { ...B, a: t - B.t0, nm: X.n, f: X.f, rev: X.rev, up: X.up, x: X.x }; }; // n = 길이(달), nm = 붐 이름
export const crowdOf = (R, t, f) => { const b = boomNow(R, t); if (!b || b.rev || b.f !== f) return 1; return 1 + (VB_BM.cp[Math.min(b.a, VB_BM.cp.length - 1)] - 1) * (0.5 + (FIELDS[f]?.comp ?? 0.6)); }; // 몰림: 경쟁이 센 분야(AI·웹)일수록 더
export const crashOf = (R, t, f) => (R?.cr && R.cr.f === f && t < R.cr.t1 ? VB_BM.crash.mul : 1);
// 단가 배율 한 곳(엔진 rpgOffer · 화면 붐 줄이 같이 쓴다): Lv7 × 막 뜬 붐 × 몰림 × 가격 붕괴. 지인 소개는 붐·몰림을 안 탄다
export const hotOf = (R, t, f) => { const b = boomNow(R, t); return b && !b.rev && b.f === f ? VB_BM.hot[b.a] ?? 1 : 1; };
export const priceMul = (R, t, f, ch) => { const fr = ch === "friend", cw = fr ? 1 : crowdOf(R, t, f), cr = ch === "market" || ch === "post" ? crashOf(R, t, f) : 1; return Math.max(VB_BM.price.lo, Math.min(VB_BM.price.hi, (gLv(R, f) >= 7 ? VB_G.lv7.price : 1) * (fr ? 1 : hotOf(R, t, f)) / Math.sqrt(cw) * cr)); };
// 이름 무게: 분야 수요 × 붐(시장) — 노코드 붐은 웹 ↓ 자동화 ↑
export function boomW(R, t) {
  const w = {}; for (const f of FIELD_KEYS) w[f] = Math.pow(FIELDS[f].dem, VB_BM.dem);
  const b = boomNow(R, t); if (b) { if (b.rev) { w[b.f] *= VB_BM.rev.down; w[b.up] *= VB_BM.rev.up; } else w[b.f] *= VB_BM.mk[Math.min(b.a, VB_BM.mk.length - 1)]; }
  return w;
}
// 포트폴리오 이미지: 최근 10건 중 가장 많은 분야가 5건 이상이면 그 분야
export const imageOf = (R) => { const c = {}; for (const f of R?.last || []) c[f] = (c[f] || 0) + 1; const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return top && c[top] >= VB_BM.img ? top : null; };
export const imgPen = (R, f) => { const im = imageOf(R); if (!im || !f || im === f) return 0; return (NEAR[im] || []).includes(f) ? VB_BM.win.img / 2 : VB_BM.win.img; };
// 다음 붐 정하기(판 씨앗 해시): 지난 붐과 다른 것, 게임은 개척한 판만
export function boomPick(R, seed) {
  const L = BOOM_KEYS.filter((k) => k !== R.bp && (!VB_BOOM[k].need || R.po?.[VB_BOOM[k].need])), u = u01(`${seed}:bm:${R.bn}`);
  return L[Math.floor(u * L.length) % L.length];
}
export const hashInt = (key, lo, hi) => lo + (Math.floor(u01(key) * (hi - lo + 1)) % (hi - lo + 1));

// ───────── 12-15 묶음 4: 명조합 38 · 조합 도감 · 스택 카드 ─────────
// 명조합 = 분야 × 스택 × 고객(앱 기획의 '누구' 카드 15장 키). 인생이 바뀌어도 같은 고정 조합. 처음엔 ???, 셋이 맞게 한 번 납품하거나 출시하면 조합 도감에 적히고
// 다음 회차에도 남는다(회차 공용 기록 meta.vbCb → 다음 판 s.ng.vbCb). 효과는 작게: 앱이면 기획 점수 셋 +8 · 둘 +3, 외주면 유지보수가 붙을 확률 셋 +10%p · 둘 +4%p.
// 붐 분야의 셋 맞은 명조합은 그 몫이 두 배. 둘 = 분야가 맞고 스택·고객 중 하나가 맞음(인별 명조합과 같은 셈).
const CB0 = ["동네 가게 한 장 홈페이지|web|nocode|shop", "학원 수강 신청 페이지|web|db|academy", "진료 예약 페이지|web|db|med", "행사 추첨 페이지|web|web|public", "매물 소개 사이트|web|nocode|realty",
  "월요일 보고서 버튼|auto|sheet|biz", "단골 문자 자동 발송|auto|bot|salon", "작업 지시서 자동화|auto|py|mfg", "임대료 정산 툴|auto|sheet|realty", "배차 일정 자동 짜기|auto|py|logi", "학부모 알림 봇|auto|bot|academy",
  "회원권 관리 앱|app|mobile|fit", "출석 스탬프 앱|app|mobile|academy", "문진표 태블릿 앱|app|mobile|med", "현장 점검 기록 앱|app|db|mfg", "미용실 예약 앱|app|pay|salon",
  "카페 미리 주문|shop|pay|shop", "편의점 발주 알림|shop|bot|retail", "식당 웨이팅 판|shop|web|food", "클래스 정기 결제|shop|pay|fit", "굿즈 한정 판매 페이지|shop|nocode|content",
  "매장 매출 대시보드|data|sheet|retail", "불량 집계 대시보드|data|db|mfg", "구독자 통계판|data|py|content", "주방 원가 계산기|data|sheet|food", "학습 진도판|data|db|edu", "실적 한눈에 보기|data|sheet|fin",
  "학부모 상담봇|ai|aiapi|academy", "리뷰 답글 도우미|ai|aiapi|food", "약관 요약 버튼|ai|aiapi|fin", "민원 분류 도우미|ai|py|public", "과제 채점 보조|ai|py|edu", "회의록 요약 버튼|ai|bot|biz",
  "영단어 퀴즈 게임|game|web|academy", "매장 이벤트 룰렛|game|web|shop", "안전 교육 미니게임|game|engine|mfg", "팬 참여 미니게임|game|engine|content", "역사 방탈출 수업|game|mobile|edu"];
export const VB_COMBOS = CB0.map((x, i) => { const [n, f, sk, w] = x.split("|"); return { id: `v${String(i + 1).padStart(2, "0")}`, n, f, sk, w }; });
export const VB_COMBO = Object.fromEntries(VB_COMBOS.map((c) => [c.id, c]));
// 손잡이(측정용 덮어쓰기: VBCB='{"app":[0,3,10]}'): app 기획 점수[없음, 둘, 셋] · ret 유지보수 확률[없음, 둘, 셋] · boom 붐 분야 셋 맞음 배수 · hintLv 분야 힌트 단계 · meetGap 개발자 모임 힌트 간격(달)
export const VB_CB = { app: [0, 3, 8], ret: [0, 0.04, 0.10], boom: 2, hintLv: 4, meetGap: 6 };
try { const K = typeof process !== "undefined" && process.env?.VBCB; if (K) Object.assign(VB_CB, JSON.parse(K)); } catch { /* 손잡이 글이 깨졌으면 기본값 */ }
// 외주 의뢰의 고객(앱 '누구' 키): 도메인 시대 의뢰는 그 업계 사람, 아니면 업종(학원·요가·식당 카페·미용실)
const DOM_WHO = { edu: "edu", food: "food", mfg: "mfg", fin: "fin", retail: "retail", med: "med", realty: "realty", content: "content", public: "public", logi: "logi" };
export const whoOfJob = (o) => (o?.dom && DOM_WHO[o.dom]) || ({ academy: "academy", fit: "fit", shop: "shop", salon: "salon" })[o?.ind] || "biz";
// 그 분야에서 가장 잘 맞는 명조합: n = 1(분야) + 스택 + 고객. 둘 이상이면 { c, n }
export function comboOf(f, sk, w) { let best = null; for (const c of VB_COMBOS) { if (c.f !== f) continue; const n = 1 + (!!sk && c.sk === sk) + (!!w && c.w === w); if (n >= 2 && (!best || n > best.n)) best = { c, n }; } return best; }
export const STARS2 = (k) => (k >= 2 ? "★★" : k === 1 ? "★☆" : "☆☆");
export const comboKnown = (R, ng, id) => R?.cb?.[id] !== undefined || !!ng?.vbCb?.includes?.(id); // 이번 판에 찾았거나 지난 인생에서 찾은 조합
// 스택 카드(앱 기획 넷째 칸): 그 문제 분야의 잘 맞는 스택 셋 + 웹·모바일·노코드에서 채워 넷. 웹·노코드면 처음부터 웹 출시(심사 없음 · 한도 ×0.85), 나머지는 앱 장터 심사(지금 규칙)
export const skCard = (f) => [...new Set([...(FIELDS[f]?.sk || []), "web", "mobile", "nocode"])].slice(0, 4);
export const WEB_STK = ["web", "nocode"];
// 외주 의뢰 스택: 그 분야·고객에 명조합이 있으면 그 스택도 후보에 넣어 판 씨앗 해시로 하나(난수 안 씀)
export function jobStack(o, key) { const w = whoOfJob(o), L = [...new Set([...(FIELDS[o.f]?.sk || ["web"]), ...VB_COMBOS.filter((c) => c.f === o.f && c.w === w).map((c) => c.sk)])]; return L[Math.floor(u01(key) * L.length) % L.length]; }

// ───────── 12-15 묶음 6: 10년 뒤(분야 섞기 · 신분야 · 첫 코드의 10년) ─────────
// 조건이 맞는 달에 그때 생긴다(화면에 미리 알리지 않는다). 숫자 손잡이는 VB_LATE 한 곳. 모두 가정이고 봇으로 맞춘다.
export const VB_LATE = {
  age: 120, lv: 7, // 바이브 나이(달) · 두 분야 단계
  vol: 1.6, flop: { rep: 6, wob: 3, gap: 3 }, // 섞은 앱 운의 폭 · 망함(개발 평판 −6 · 포트폴리오 최근 기록에 섞은 분야 3칸 · 석 달에 한 번까지)
  pk: { p: 0.12, price: 1.3, need: 1.25 }, // 섞은 패키지: 두 Lv7 분야 의뢰 중 이만큼 · 단가 · 칸
  born: { pk: 10 }, // 섞은 앱이 대박이거나 섞은 패키지 납품이 이만큼이면 신분야
  mk: { from: 0.4, grow: 36 }, cp: { at: [5, 7], k: 0.08, cap: 2 }, mul: { base: 0.8, k: 0.5 }, pay: 0.1, plan: 16, nmax: 16, // 신분야 시장 · 따라 하는 외주자 · 배율 · 원조 단가 · 원조 기획 점수 최대 · 이름 글자 수
  ago: { ap: 1, rep: 3, ret: 20, mental: 5, yrs: [10, 15, 20] }, // 첫 코드의 10년 선택지 값 · yrs 장면이 뜨는 해(12-15 대표: 10·15·20년에만)(리뉴얼 유지보수 월 단가는 물가를 곱한다)
  bot: 1, // 봇(rpgPlan)이 조건이 맞으면 섞는다
};
if (typeof process !== "undefined" && process.env?.VBLATE) { try { const o = JSON.parse(process.env.VBLATE); for (const k of Object.keys(o)) VB_LATE[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...VB_LATE[k], ...o[k] } : o[k]; } catch (e) { console.warn("VBLATE 읽기 실패", e.message); } } // 측정용 손잡이
// 첫 코드의 10년: 그때 쓴 스택이 손에 안 익었으면(★ 아님) 원장님 조카 한마디
export const OLD_SAY = { nocode: "이거 그 노코드 빌더로 만든 거예요? 거기 요즘 아무도 안 써요.", sheet: "매크로요? 그건 요즘 아무도 안 써요.", py: "이 버전이요? 그건 요즘 아무도 안 써요.", web: "이거 HTML 손으로 짠 거예요? 요즘 그렇게 하는 사람 없어요.", mobile: "앱을 깔아야 돼요? 요즘은 다 링크로 하던데요.", db: "서버를 직접 두셨어요? 요즘은 다 클라우드에 맡겨요.", pay: "이 결제창이요? 그건 요즘 아무도 안 써요.", bot: "이 메신저요? 그건 요즘 아무도 안 써요.", aiapi: "이 AI요? 그건 요즘 아무도 안 써요.", engine: "이 엔진이요? 그건 요즘 아무도 안 써요." };
export const FIELD_SHORT = { web: "웹", auto: "자동화", app: "앱", shop: "커머스", data: "데이터", ai: "AI", game: "게임" };
export const nfNames = (a, b) => [`${FIELD_SHORT[a]} ${FIELD_SHORT[b]}`, `${FIELD_SHORT[b]} ${FIELD_SHORT[a]}`];
export const samePair = (nf, a, b) => !!nf && ((nf.a === a && nf.b === b) || (nf.a === b && nf.b === a));
// 신분야 시장(생긴 달부터 a달): 40% → 3년에 100%
export const nfMarket = (a) => VB_LATE.mk.from + (1 - VB_LATE.mk.from) * Math.min(1, Math.max(0, a) / VB_LATE.mk.grow);
// 따라 하는 외주자(배율): cp 달 전엔 1, 그 뒤 달마다 +8%, 2배까지
export const nfCopy = (nf, t) => (!nf || t < nf.cp ? 1 : Math.min(VB_LATE.cp.cap, 1 + VB_LATE.cp.k * (t - nf.cp + 1)));
// 신분야 배율(0.8~1.3): 섞은 패키지 의뢰 비율 · 원조 기획 점수에 쓴다
export const nfMul = (nf, t) => (!nf ? 1 : VB_LATE.mul.base + VB_LATE.mul.k * nfMarket(t - nf.t) / Math.sqrt(nfCopy(nf, t)));
