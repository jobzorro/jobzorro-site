// 바이브코딩: 코딩 AI "코디"에게 말로 시켜 만든다.
// 사내 자동화 → 내 소개 사이트 → 지인·동네 가게 파일럿 → 재능마켓 외주 → 유지보수(리테이너) → 내 앱 구독 → 매각 또는 문 닫기.
// 현실 고생: 매달 바뀌는 도구·구독료, 끝없는 수정 요청, 새벽 장애, 보안 사고, 해외 반값 견적, 회사 겸직 눈치.
// 규약: engine/jobs/README.md
import * as CV from "../curve.js"; // 12-17 하락형: AI 붐 뒤 단가가 내려간다
import * as D from "../defs.js";
import { addMoney, log, won, gainStat, mod, applyEff, R, jo, CHAR, isGone } from "../core.js";
import * as SYN from "../syn.js";
import { hashStr } from "../rng.js"; // 12-01 앱 공방: 궁합표·기획 카드를 씨앗으로 계산
import * as SJ from "../sj.js"; // 초반 고생 배율(ramp)
import * as BM from "./vibe_bm.js"; /* 12-20 내 앱 BM 캔버스 묶음 A(스위치 VB_BM_ON) */
export { BM };
import * as BM2 from "./vibe_bm2.js"; /* 12-21 BM 묶음 B(스위치 VB_BM2_ON) */
export { BM2 };
import * as VO from "./vibe_own.js"; /* 12-20 '내 것을 만들어야 한다'(스위치 VB_OWN_ON) */
import * as VBS from "./vibe_stage.js"; // 11-30 보드 단계화(스위치 VB_STAGE_ON 이 꺼져 있으면 아무 일도 안 한다)
import * as VR from "../vb_rpg.js"; // 12-15 분야 RPG(숨김 스위치 VB_RPG_ON, 기본 꺼짐)
import * as TR from "../tree.js"; // 12-15 분야 RPG 묶음 5: 공통 스킬 트리 틀(찍기·반쯤 칸·효과 합)
import * as VT from "../vb_tree.js"; // 12-15 묶음 5: 바이브 트리·칭호 데이터
// 12-15 분야 RPG 묶음 5: 스킬 트리 효과(찍은 칸의 같은 키 합). 끈 판·트리 없는 판은 0 이라 모든 식이 그대로다. 키마다 읽는 곳은 한 곳(vb_tree.js KEYS)
const agentRate = (s) => 0.3 - tx(s, "agentCut"); // 하청 몫(반복 수입·한 번 판매의 30%, 트리 o7 이면 25%). 비용과 패시브가 같이 쓴다
const tx = (s, k) => { const T = VR.VB_RPG_ON ? s.vibe?.rpg?.tr : null; return T ? TR.fx(VT.VB_TREE, T, k) : 0; };
const redoTr = (s) => 1 + tx(s, "redo"); // 재작업 확률 배율(납품 판정과 화면 위험 표시가 같이 쓴다)
const trN = (s, k) => { const T = VR.VB_RPG_ON ? s.vibe?.rpg?.tr : null; if (T) T[k] = (T[k] || 0) + 1; }; // 칭호용 세기(범위 밖 추가 견적 sc · 재심사 출시 rs · 서버 증설 sv · 역주행 rv)
import * as MGP from "../mg_phase.js"; // 12-20 미니게임 페이즈(사건 '이게 급해요?'. 등록은 파일 맨 아래, 부르는 곳은 달 마감 단계 오르기)
import * as UND from "../und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. und.js 도 이 파일의 DOMS 를 읽으므로 맨 위에서 값을 꺼내 쓰지 않는다. 스위치 UND_ON 이 꺼져 있으면 늘 0 · false)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r5 = (x) => Math.max(0, Math.round(x / 5) * 5);
const employed = (s) => !(s.co?.quit || s.co?.fired);
const isOn = (s) => !!s.sj?.active?.includes("vibe");

// ───────── 단계(기획 데이터 levels) ─────────
export const LV = [
  null,
  { n: "프롬프트 개발자", line: "도구를 깔고 내 소개 사이트를 띄웠다", unlock: "지인·동네 가게 파일럿, 견적서 템플릿" },
  { n: "첫 외주", line: "남의 가게 예약 버튼이 내 코드다", unlock: "재능마켓 등록, 건당 50~90만 외주" },
  { n: "리테이너 보유자", line: "매달 들어오는 유지보수비가 생겼다", unlock: "단가 +25%, 개발 일지, 내 앱(기획해서 출시)" },
  { n: "업종 전문가", line: "한 업종이라면 눈 감고도 만든다", unlock: "업종 패키지(건당 200~400만), 하청 개발자, 기업 출강, 앱 2개 동시 운영" },
  { n: "솔로프리너", line: "구독과 유지보수만으로 생활비가 된다", unlock: "앱 3개 동시 운영, 서비스 매각 제안, 퇴사 판단" },
];
// 12-01 대표 결정: 3→4단계 "최근 3달 평균 순이익" 기준 250만 → 180만(봇 3단계 순이익 가운데 144만·위 10% 197만이라 13년 정체). 물가 배율(× pi)은 예전 그대로. 4→5단계 "반복 수입 월 250만"은 그대로. 값은 vibe_stage.js LV4_NET 하나(보드 글과 같이 쓴다)
// (모듈 순환 때문에 맨 위에서 꺼내지 않고 함수 안에서 VBS.LV4_NET 으로 읽는다)
// 다음 단계 조건: [설명, 진행(0~1)]
export function nextGoal(s) {
  const V = s.vibe, a3 = avg3(V);
  if (V.lv === 1) return [`내 소개 사이트 + 파일럿 후기 3건 (사이트 ${V.site ? "✓" : "✗"} · 후기 ${V.refs}/3)`, ((V.site ? 1 : 0) + Math.min(3, V.refs)) / 4];
  if (V.lv === 2) return [`최근 3달 평균 순이익 100만 + 유지보수 계약 1건 (${won(Math.round(a3))} · ${V.rets.length}/1)`, (clamp(a3 / 100, 0, 1) + Math.min(1, V.rets.length)) / 2];
  if (V.lv === 3) { const c = bestCase(V); return [`한 업종 사례 3건 + 최근 3달 평균 ${VBS.LV4_NET}만 (${c[0] ? INDS[c[0]].n : "업종"} ${c[1]}/3 · ${won(Math.round(a3))})`, (Math.min(3, c[1]) / 3 + clamp(a3 / VBS.LV4_NET, 0, 1)) / 2]; }
  if (V.lv === 4) return [`반복 수입(유지보수+구독) 비중 40%·월 ${Math.round(VBS.LV5_REC * SYN.pi(s))}만 이상 3달 연속 (${V.recStreak}/3)`, V.recStreak / 3];
  return ["최고 단계. 매각할지, 키울지, 퇴사할지는 내가 정한다", 1];
}
const avg3 = (V) => { const h = V.hist.slice(-3); return h.length ? h.reduce((a, b) => a + b, 0) / Math.max(3, h.length) : 0; };
const bestCase = (V) => Object.entries(V.cases).sort((a, b) => b[1] - a[1])[0] || [null, 0];

// ───────── 업종·의뢰 경로·도구 ─────────
export const INDS = {
  academy: { n: "학원", jobs: ["출결 앱", "수강 신청 페이지", "학부모 알림 봇", "숙제 제출 페이지"] },
  fit: { n: "요가·필라테스", jobs: ["수업 예약 페이지", "회원권 관리 앱", "출석 스탬프 앱"] },
  shop: { n: "식당·카페", jobs: ["가게 홈페이지", "예약·주문 페이지", "재고 알림 봇", "단골 쿠폰 앱"] },
  salon: { n: "미용실·네일", jobs: ["예약 앱", "포인트 적립 페이지", "시술 사진 갤러리"] },
  biz: { n: "직장인", jobs: ["보고서 자동화 툴"] }, // 내 앱(사내 자동화에서 출발)만
};
export const IND_KEYS = ["academy", "fit", "shop", "salon"];
export const CH = {
  friend: { n: "지인·동네", lv: 1, fee: 0, tip: "아는 사장님께 먼저. 싸거나 공짜지만 후기가 남는다" },
  market: { n: "재능마켓", lv: 2, fee: 0.2, tip: "수수료 20%. 해외 팀과 가격 경쟁" },
  post: { n: "개발 일지", lv: 3, fee: 0, tip: "만든 과정을 글로 올리면 문의가 온다" },
  pkg: { n: "업종 패키지", lv: 4, fee: 0, tip: "한 업종 템플릿을 고쳐 쓴다. 비싸고 빠르다" },
};
export const TOOL = [
  { n: "무료 티어", c: 0, sp: 0.7, d: "느리고 하루 한도가 있다" },
  { n: "기본 구독 2개", c: 5, sp: 1.0, d: "코디 + 배포 서비스" },
  { n: "프로 풀세트", c: 12, sp: 1.2, d: "코디 프로 + DB + 배포 + 모니터링" },
];
// 수요 시기: 1~3월 개업·신학기, 11~12월 연말 예산, 7~8월 휴가철 비수기
export const SEASON = [1.25, 1.2, 1.15, 1, 1, 0.95, 0.8, 0.8, 1, 1, 1.05, 1.15];

// ───────── 계산 도우미 ─────────
export function speed(s) {
  const V = s.vibe;
  return TOOL[V.tool].sp * (V.tq || 1) * (1 + V.tech / 200) * (SYN.on(s, "vb_code") ? 1.15 : 1) * mod(s, "vbSpeed", 1) * (1 + tx(s, "spd")); // 데이터 덕후 +30%는 defs 성향 카드(vbSpeed)에서 온다
}
export const maxProj = (s) => 2 + (s.vibe.lv >= 3 ? 1 : 0) + (s.vibe.agent ? 1 : 0);
// 11-21 밸런스(10개 투잡 공통 비교, 기획 vibecode.json: 중위 월 100만·p75 200만·p95 500만, 리테이너 2~3건).
// 원래: 유지보수 계약 최대 5건, 앱 사용자 상한 20 + 단계×12 + 평판×0.4(→ appBase + 단계×appLv + 평판×appRep) → 3년 차 중앙 월 220만, 10년 차 430만.
// devGood: '퇴근 후 1인 개발사' 엔딩에 세는 좋은 달 기준(원래 100만 → 보통 플레이 100%가 받아 150만으로)
export const VB_BAL = { retMax: 2, appBase: 12, appLv: 6, appRep: 0.2, devGood: 150 };
// 11-22 특이 요소 3개(범위 싸움, 모델이 바뀌면 코드가 깨진다, 앱 심사 거절). 효과 크기는 여기만 고친다.
export const VB_F30 = {
  scope: { // 계약서 범위: 의뢰 답장 확률 ×win, 수정 요청 확률 ×creep, 꼼꼼하면 범위 밖 요청마다 추가 견적(잔금 × paid)
    loose: { n: "느슨하게", win: 1.3, creep: 1.8, paid: 0, tip: "\"네, 다 돼요!\" 수주는 쉽지만 추가 요청이 끝이 없어요" },
    std: { n: "보통", win: 1, creep: 1, paid: 0, tip: "기능 목록만 적어요" },
    tight: { n: "꼼꼼하게", win: 0.75, creep: 0.4, paid: 0.12, tip: "화면·횟수까지 적어요. 깐깐해 보여 답장이 줄지만 범위 밖은 추가 견적" },
  },
  fight: 3, // 한 의뢰의 수정 요청이 이만큼 쌓이면 '범위 싸움' 장면(꼼꼼하면 없음)
  model: { p: 0.04, gap: 14, debtM: 6, debtFix: 1, debtOut: 0.04, debtQuit: 0.01, pay: 20, tq: 1.1 }, // 모델 업데이트: 달마다 4%(14달 간격). 버전 고정 = 기술 부채 6달(유지보수 +1칸, 장애 +4%p, 계약 해지 +1%p)
  store: { rejectP: 0.5, holdM: 2, webCap: 0.85, noPayChurn: 0.015, updRej: 0.08 }, // 첫 심사 거절 50%. 재심사 2달, 웹으로 돌리면 사용자 한도 ×0.85, 바깥 결제는 해지율 +1.5%p, 앱 업데이트 심사 거절 8%
};
// 11-26 투잡 챌린지(바이브코딩): 처음부터 있는 어려움 + 도메인의 시대. 수치는 여기만 고친다.
// 세기 손잡이: 환경변수 VBK(기본값 = VB_CH.k). 오류 확률·문의 0건 확률·도메인 밖 문의 감소폭·단가 하한·재능마켓 단가 바닥에 곱해진다. 첫 5년(s.t < 60)에는 1을 넘지 않는다.
export const VB_CH = {
  k: 1, // 11-26 봇(2회차 400판): 1.0 → 파이어 33.5%, 1.4 → 32.8%, 1.8 → 32.0%. 세게 해도 거의 안 내려가서 기획 수치 그대로인 1로 둔다
  err: { redoHi: 0.25, redoLo: 0.12, fail: 0.05, redoNeed: 0.3, redoPay: 0.7, redoRep: 2, failRep: 6 }, // 납품 오류: 재작업 12~25%(기술 이해·정의서로 내려간다, 작업 +30%·한 달 밀림·잔금 70%), 실패 약 5%(착수금 환불·평판 −6)
  dry: { zero: 0.15, start: 0.03, len: [2, 3], sell: 0.6 }, // 문의 0건인 달 15%, 달마다 3%로 2~3달 가뭄(가뭄 중 영업 답장 ×0.6)
  comp: { cut: 0.04, floor: 0.6, leadT: 36, leadCut: 0.03, leadFloor: 0.7 }, // 재능마켓 단가 해마다 −4%(바닥 60%), 3년 차부터 문의 해마다 −3%(바닥 70%)
  dom: { preT: 36, onT: 72, max: 2, outCut: 0.7, lead: 0.35, lo: 0.45, co: 1.2, meet: [3, 4], meetGap: 3, pal: 0.5, palMax: 2, palAff: 60, mate: 0.6, job: 0.8, deliver: 2 },
  // 도메인 시대: 밖 문의 −70%, 고른 도메인마다 문의 ×0.35, 단가 = 기본 × (0.45 + 0.55 × 이해도/100)
  // 이해도(달): 회사 +1.2, 친한 업계 사람 한 명 +0.5(두 명까지), 배우자·연인 +0.6, 내 다른 투잡 +0.8 / 업계 모임 한 번 +3~4(도메인마다 석 달에 한 번) / 납품 건마다 +2
};
// 11-26 도메인 확장: 도메인 시대(본 사건 뒤)부터 유지보수 계약과 내 앱에도 "그 분야를 아는 사람만 찾는다"가 걸린다. 첫 5년에는 아무것도 없다.
VB_CH.x = {
  retOut: 0.15, // 도메인 밖 건을 납품했을 때 유지보수로 이어질 확률 배율
  renew: 12, // 유지보수 재계약 주기(달): 그때의 이해도로 월 유지보수비를 다시 정한다
  outQuitYr: 0.01, outQuitMax: 0.05, // 도메인 밖 계약: 달마다 해지 확률이 도메인 시대 1년마다 +1%p씩(최대 +5%p)
  retPer: [1, 2], // 한 도메인에서 맺을 수 있는 유지보수 계약 수: 이해도 80 미만 1건, 80 이상 2건(그 업계에서 이름이 알려져야 소개가 돈다)
  hiU: 80, hiQuit: 0.004, // 이해도 80 이상인 도메인 계약: 해지 확률 −0.4%p
  appOutCap: 0.4, appOutGrow: 0.7, appOutChurn: 0.02, // 범용 앱: 사용자 한도 ×0.4, 성장 ×0.7, 해지 +2%p
  spN: 3, spLose: 0.06, // 도메인 특화: 기능 업데이트 3번, 한 번마다 사용자 6% 이탈
  appLo: 0.4, appHi: 1.0, // 특화한 앱의 한도 배율 = 0.4 + 0.6 × 이해도/100. 봇 800판: appHi 1.0 → 2회차 파이어 31.1%, 1.05 → 34.5%, 1.1 → 35.9%, 1.15 → 37%(한도 보상이 파이어율을 크게 올린다)
  priceMax: 5, priceUp: 2, // 구독료 상한 5만(특화한 앱은 이해도 100에서 7만)
};
if (typeof process !== "undefined" && process.env.VBX) Object.assign(VB_CH.x, JSON.parse(process.env.VBX)); // 봇 맞춤용: VBX='{"appOutCap":0.5}'
const K = (typeof process !== "undefined" && +process.env.VBK) || VB_CH.k;
// ───────── 12-01 4차: 경쟁이 빡세다(VB_COMP, 기본 ac) ─────────
//   a 견적 경쟁: 외주 의뢰마다 경쟁 견적 n곳. 맡기를 눌러도 따낼 확률만큼만 따낸다(평판·업종 사례·도메인 이해도가 올린다). 2년 차부터 해마다 경쟁이 세지고 게시판·패키지 단가도 눌린다
//   b 따라 만든 앱: 내 앱이 사용자 30명을 넘기면 해마다 비슷한 앱이 나온다(사용자 한도 ×0.85 · 해지 +1%p, 대응에 따라 덜 받는다)
//   c 유지보수 가격 경쟁: 계약마다 1년에 한 번 더 싼 개발자가 견적을 넣는다. 깎아 주거나 잃는다(업계 이해도 80 넘는 도메인 계약은 버틴다)
// 켜기: 봇 VBCOMP=a|b|c(여럿이면 abc) · 주소 -vbcomp-abc. 숫자는 VB_COMP_K 만 고친다
// 12-01 앱 공방(대표 "추천대로 해"): B 도 켠다(기본 abc). B 는 입소문·대박 앱마다 따로 붙는다(아래 VB_APP)
export const VB_COMP = ((typeof process !== "undefined" && process.env?.VBCOMP) || (typeof location !== "undefined" && (/-vbcomp-(off|[abc]+)/i.exec(location.hash || "") || [])[1]) || "abc").toLowerCase(); // 12-01 4차 대표 "오케이": A 견적 경쟁 + C 유지보수 가격 경쟁(봇 400판 42.8 → 34.0%). 앱 공방부터 B 도 기본. 끄기: 봇 VBCOMP=off · 주소 -vbcomp-off
export const VB_COMP_K = {
  a: { t0: 24, yr: 0.06, rep: 500, dom: 300, case: 0.08, lo: 0.3, hi: 0.95, cut: 0.025, cutLo: 0.7, n0: 2, nYr: 1.2 },
  b: { gap: 12, gapHot: 8, p: 0.3, cap: 0.85, churn: 0.01, capLo: 0.45, cut: 0.5, w: [0.6, 0.4, 0, 1] }, // 12-01 앱 공방: 입소문·대박 앱에만. 대응 [구독료 0.5만 내리기, 기능 업데이트(행동력 2), 지금 값에 팔기, 무시] 의 clW
  c: { gap: 12, p: 0.3, pYr: 0.02, pMax: 0.5, lose: 0.4, cut: 0.85, safeU: 80 },
};
if (typeof process !== "undefined" && process.env.VBCOMPK) for (const [k, v] of Object.entries(JSON.parse(process.env.VBCOMPK))) Object.assign(VB_COMP_K[k], v); // 봇 맞춤용
export const compOn = (k) => VB_COMP.includes(k);
export const compYr = (s) => Math.max(0, (s.t - VB_COMP_K.a.t0) / 12);
export function winP(s, o) {
  const A = VB_COMP_K.a, V = s.vibe; if (!compOn("a") || !o || o.ch === "friend") return 1;
  return clamp(1 - (A.yr - tx(s, "compYr")) * compYr(s) + V.rep / A.rep + (o.dom ? domU(s, o.dom) / A.dom : 0) + ((V.cases?.[o.ind] || 0) >= 3 ? A.case : 0) - (VR.VB_RPG_ON && V.rpg && o.f ? rpgWinCut(s, o) : 0), A.lo, A.hi); // 12-15 분야 RPG 묶음 3: 몰림·포트폴리오 이미지(끄면 0)
}
const appClone = (A) => Math.max(VB_COMP_K.b.capLo, Math.pow(VB_COMP_K.b.cap, A?.clW || 0));
const Kt = (s) => (s.t < 60 ? Math.min(1, K) : K); // 첫 5년에는 1보다 세지지 않는다(처음부터 있는 어려움은 기획 수치 그대로)
export const DOMS = {
  mfg: { n: "제조", jobs: ["설비 점검 기록 앱", "불량 집계 대시보드", "작업 지시서 자동화"] },
  fin: { n: "금융", jobs: ["상담 예약 페이지", "실적 보고 자동화 툴", "고객 안내 챗봇"] },
  retail: { n: "유통", jobs: ["재고·발주 알림 봇", "매장 매출 대시보드", "행사 상품 등록 툴"] },
  edu: { n: "교육", jobs: ["수강 관리 시스템", "과제 채점 보조 툴", "학습 진도 대시보드"] },
  med: { n: "의료", jobs: ["진료 예약 페이지", "문진표 태블릿 앱", "재진 안내 알림 봇"] },
  realty: { n: "부동산", jobs: ["매물 관리 대장", "임대료 정산 툴", "계약 만기 알림 봇"] },
  content: { n: "콘텐츠", jobs: ["원고 일정 관리 보드", "구독자 통계 대시보드", "협찬 견적 자동화"] },
  public: { n: "공공", jobs: ["민원 접수 페이지", "행사 신청·추첨 시스템", "보고 양식 자동화"] },
  food: { n: "외식", jobs: ["주방 발주 앱", "예약·웨이팅 페이지", "매장 원가 계산 툴"] },
  logi: { n: "물류", jobs: ["배차 일정 보드", "입출고 기록 앱", "배송 조회 페이지"] },
};
export const DOM_KEYS = Object.keys(DOMS);
// 회사(게임 안 이름) → 업계. 표에 없는 회사는 회사 종류로 본다.
const CO_DOM = {
  "사성전자": ["mfg"], "현재자동차": ["mfg"], "엘쥐전자": ["mfg"], "스크하이닉스": ["mfg"], "포스크": ["mfg"], "한와솔루션": ["mfg"], "CZ제일제당": ["mfg", "food"], "롯대쇼핑": ["retail"],
  "코웨어": ["mfg", "retail"], "오뚝이": ["mfg", "food"], "한셈": ["mfg", "realty"], "농신": ["mfg", "food"], "동완F&B": ["mfg", "food"], "대승": ["retail", "logi"],
  "토쓰": ["fin"], "홍당무": ["retail"], "유신사": ["retail", "content"], "야놀까": ["realty", "content"], "마켓걸리": ["retail", "logi"], "직빵": ["realty"],
  "대한전력공사": ["public"], "대한철도공사": ["public", "logi"], "대한토지주택공사": ["public", "realty"], "국민튼튼보험공단": ["public", "med"], "인청국제공항공사": ["public", "logi"],
};
const TYPE_DOM = { big: ["mfg"], fin: ["fin"], mid: ["mfg", "retail"], startup: ["content", "retail"], public: ["public"] };
// 직무 → 업계
const JOB_DOM = { buy: ["logi", "retail"], ovs: ["logi"], sales: ["retail"], md: ["retail"], mkt: ["content"], prj: ["content"], dsgn: ["content"], rnd: ["mfg"], prod: ["mfg"], tech: ["mfg"], hr: ["edu"], admin: ["public"],
  acct: ["fin"], rm: ["fin"], pb: ["fin"], risk: ["fin"], am: ["fin"], ib: ["fin"], ins: ["fin"], dfin: ["fin"] };
// 내 다른 투잡 → 업계
const SJ_DOM = { food: ["chicken", "coffee"], realty: ["pr", "airbnb", "shortstay", "realtyblog"], edu: ["tutoring", "cs", "thesis"], content: ["insta", "webnovel", "tistory", "aivideo", "press"], retail: ["ucafe", "popup", "goods"] };
// 인물의 업계: 직업 글에서 판정한다. 학생·취준생·같은 회사 사람(회사 항목과 겹친다)처럼 판정이 어려운 인물은 뺀다.
const CHAR_SKIP = /준비생|취준생|학년|학생|지망생|우리 팀|우리 회사|옆 팀|인턴|신입|휴학/;
const CHAR_DOM = [
  ["med", /간호사|전문의|의사|한의|약사|물리치료|병원|동물보건/], ["fin", /은행|증권|회계|세무|핀테크|보험|PB/], ["edu", /교사|학원|교수|취업지원|직업상담|영어 강사|첨삭/],
  ["realty", /공인중개사|건물주|경매|인테리어|호스트|파티룸|도배|건축/], ["food", /셰프|바리스타|쌀국수|포차|바텐더|요리|고양이 카페/], ["content", /웹툰|PD|너튜버|작가|인플루언서|크리에이터|카피라이터|편집|일러스트|마케터|포토|배우/],
  ["public", /공사|구청|주무관|소방관|경찰|고용센터|대한전력/], ["retail", /쇼호스트|편의점|꽃집|영업/], ["mfg", /전자|자동차|공방|목수|전기기사/], ["logi", /이삿짐|승무원|물류/],
];
export function charDoms(c) { const j = c?.job || ""; if (!j || CHAR_SKIP.test(j)) return []; return CHAR_DOM.filter(([, re]) => re.test(j)).map(([k]) => k); }
export const domOf = (V) => (V.dom = V.dom || { pre: 0, on: 0, picks: [], u: {}, meetT: {} });
export const domOn = (s) => !!s.vibe?.dom?.on;
export const domU = (s, k) => s.vibe?.dom?.u?.[k] || 0;
const domLo = () => clamp(1 - (1 - VB_CH.dom.lo) * K, 0.15, 1);
export const domPriceMul = (s, k) => domLo() + (1 - domLo()) * domU(s, k) / 100; // 도메인 건 단가 배율
// ───────── 11-28 업의 이해도 효과(스위치 UND_ON) ─────────
// 전문(600): 견적이 정확해진다 = 의뢰마다 범위가 늘 위험 · 재작업 위험이 보이고, 수정 요청(범위 늘어남)과 재작업 확률이 조금 준다.
// 장인(1,000): 도메인 밖 문의 감소폭이 조금 누그러진다(−70% → −69%).
export const VB_UND = { creep: 0.9, redo: 0.9, out: 0.98 }; // creep · redo: 확률 배율(전문) · out: 도메인 밖 문의 감소폭 배율(장인)
// 봇(2회차, 끔 300판 32.3% · 900판 31.8%): creep · redo 만 → 300판 32.0% · 900판 32.4%. out 은 문의 수를 바꿔 난수 길이 갈리므로 300판으로는 ±3%p 가 흔들린다(0.93 → 36.7% · 0.95 → 28.7% · 0.96 → 31.7% · 0.97 → 34.7%).
// 900판: out 0.96 → 36.0% · 0.98 → 34.3%. 위로 기우는 쪽이라 폭을 가장 작게(0.98 = −70% → −69%) 둔다. 더 키우려면 판 수를 늘려 다시 잰다
if (typeof process !== "undefined" && process.env?.VBUND) Object.assign(VB_UND, JSON.parse(process.env.VBUND)); // 봇 시험용 손잡이(예: VBUND='{"out":1}')
export const undFx = (s) => ({ on: UND.jobs().includes("vibe"), v: UND.score(s, "vibe"), pro: UND.at(s, "vibe", UND.TH.전문), top: UND.at(s, "vibe", UND.TH.장인) });
const undCreep = (s) => (UND.at(s, "vibe", UND.TH.전문) ? VB_UND.creep : 1), undRedo = (s) => (UND.at(s, "vibe", UND.TH.전문) ? VB_UND.redo : 1);
// 한 의뢰(받기 전 · 만드는 중)의 달마다 범위가 늘 확률과 납품 때 재작업 확률. 엔진이 쓰는 식과 같다(화면의 견적 꼬리표용)
export const creepP = (s, p) => ((p?.spec ? 0.05 : 0.14) + (p?.vague ? 0.2 : 0)) * scopeOf(s).creep * undCreep(s);
export function redoP(s, p) { const E = VB_CH.err, tq = clamp(s.vibe.tech / 100, 0, 1); return Math.min(0.4, clamp(E.redoHi - (E.redoHi - E.redoLo) * (0.7 * tq + (p?.spec ? 0.3 : 0)) + (p?.vague ? 0.03 : 0), E.redoLo, E.redoHi) * Kt(s)) * undRedo(s) * redoTr(s); }
export const domOutCut = (s) => Math.min(0.95, VB_CH.dom.outCut * K * (s && UND.at(s, "vibe", UND.TH.장인) ? VB_UND.out : 1)); // 도메인 밖 문의 감소폭(장인부터 조금 누그러진다)
const UND_NOTE = [[600, "견적이 정확해졌어요. 의뢰마다 범위가 늘 위험이 보이고, 수정 요청과 재작업이 조금 줄어요."], [1000, "도메인 밖 문의가 덜 줄어요."]];
const domOutMul = (s) => 1 - domOutCut(s); // 도메인 밖 문의 배율
export const domReach = (s) => (domOn(s) ? Math.min(1, domOutMul(s) + s.vibe.dom.picks.length * VB_CH.dom.lead) : 1); // 손님 풀(영업 답장에도 곱한다)
export const marketMul = (s) => Math.max(clamp(1 - (1 - VB_CH.comp.floor) * Kt(s), 0.3, 1), Math.pow(1 - VB_CH.comp.cut, Math.floor(s.t / 12))); // 재능마켓 단가(해마다 −4%)
const leadComp = (s) => (s.t < VB_CH.comp.leadT ? 1 : Math.max(VB_CH.comp.leadFloor, 1 - VB_CH.comp.leadCut * (Math.floor((s.t - VB_CH.comp.leadT) / 12) + 1)));
function coDoms(s) { if (!employed(s) || !s.co) return []; return [...new Set([...(CO_DOM[s.co.name] || TYPE_DOM[s.co.type] || []), ...(JOB_DOM[s.me?.job] || [])])]; }
// 이해도가 무엇으로 오르는지(달마다). 화면과 달 마감이 같이 쓴다.
export function domSources(s, k) {
  const C = VB_CH.dom, rel = s.rel || {}, mates = new Set([s.fam?.spouse, ...Object.keys(rel).filter((id) => rel[id]?.lover || rel[id]?.spouse)].filter(Boolean));
  const co = coDoms(s).includes(k);
  const pals = Object.keys(rel).filter((id) => !mates.has(id) && (rel[id]?.aff || 0) >= C.palAff && charDoms(CHAR[id]).includes(k)).length, pn = Math.min(C.palMax, pals);
  const mate = [...mates].some((id) => charDoms(CHAR[id]).includes(k));
  const job = (SJ_DOM[k] || []).filter((j) => s.sj?.active?.includes(j));
  return [
    { id: "co", n: `다니는 회사·직무가 ${DOMS[k].n} 쪽`, v: C.co, on: co },
    { id: "pal", n: `친한 업계 사람(호감 ${C.palAff} 이상) ${pn}/${C.palMax}명`, v: C.pal * Math.max(1, pn), on: pn > 0 },
    { id: "mate", n: "배우자·연인이 업계 사람", v: C.mate, on: mate },
    { id: "job", n: `내 다른 투잡${job.length ? `(${job.map((j) => D.SIDEJOBS[j]?.n || j).join("·")})` : ""}`, v: C.job, on: job.length > 0 },
  ];
}
export const domGain = (s, k) => domSources(s, k).reduce((a, x) => a + (x.on ? x.v : 0), 0);
// 추천 순서: 달마다 저절로 오르는 양이 큰 도메인부터
export function domSuggest(s) { return DOM_KEYS.filter((k) => !domOf(s.vibe).picks.includes(k)).map((k, i) => [k, domGain(s, k), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]); }
export function pickDom(s, k) {
  const dm = domOf(s.vibe);
  if (!dm.on) return { ok: false, msg: "아직 고를 때가 아니에요" };
  if (!DOMS[k] || dm.picks.includes(k)) return { ok: false, msg: "고를 수 없어요" };
  if (dm.picks.length >= VB_CH.dom.max) return { ok: false, msg: `도메인은 ${VB_CH.dom.max}개까지예요` };
  dm.picks.push(k); dm.u[k] = dm.u[k] || 0;
  log(s, `바이브코딩: 내 도메인 ${DOMS[k].n}`, "work");
  return { ok: true, msg: `내 도메인: ${DOMS[k].n}. 이해도 0에서 시작해요` };
}
// 도메인 바꾸기: 쌓은 이해도는 사라진다(새 도메인은 0부터)
export function swapDom(s, from, to) {
  const dm = domOf(s.vibe), i = dm.picks.indexOf(from);
  if (!dm.on || i < 0 || !DOMS[to] || dm.picks.includes(to)) return { ok: false, msg: "바꿀 수 없어요" };
  const lost = Math.round(dm.u[from] || 0); delete dm.u[from]; if (dm.meetT) delete dm.meetT[from]; dm.picks[i] = to; dm.u[to] = 0;
  log(s, `바이브코딩: 도메인 ${DOMS[from].n} → ${DOMS[to].n}`, "work");
  return { ok: true, msg: `${DOMS[from].n} 이해도 ${lost}을 내려놓고 ${DOMS[to].n}에서 0부터 다시 시작해요` };
}
// ── 도메인 확장: 유지보수 계약·내 앱 ──
export const retIsDom = (s, t) => domOn(s) && !!t.dom && s.vibe.dom.picks.includes(t.dom);
export const retDomMax = (s, k) => VB_CH.x.retPer[domU(s, k) >= VB_CH.x.hiU ? 1 : 0];
export const retFee = (s, t) => (t.base && retIsDom(s, t) ? r5(t.base * domPriceMul(s, t.dom)) : t.fee); // 지금 재계약하면 받을 월 유지보수비
// 도메인 밖 계약이 달마다 더 끊기는 확률(도메인 시대 햇수에 따라 서서히)
export const retOutQuit = (s) => (domOn(s) ? Math.min(VB_CH.x.outQuitMax, VB_CH.x.outQuitYr * (Math.floor((s.t - s.vibe.dom.on) / 12) + 1)) : 0);
// 12-01 앱 공방: 앱마다 따로 잰다. A 를 안 주면 대표 앱(mainApp: 사용자가 가장 많은 운영 중 앱)
const appOf = (s, A) => (A && typeof A === "object" ? A : A ? (s.vibe?.apps || []).find((x) => x.id === A) || null : mainApp(s));
export const appIsDom = (s, a) => { const A = appOf(s, a); return domOn(s) && !!A?.dom && s.vibe.dom.picks.includes(A.dom); };
export const appDomMul = (s, a) => { const A = appOf(s, a); return !domOn(s) || !A ? 1 : appIsDom(s, A) ? VB_CH.x.appLo + (VB_CH.x.appHi - VB_CH.x.appLo) * domU(s, A.dom) / 100 : VB_CH.x.appOutCap; }; // 사용자 한도 배율
export const appPriceMax = (s, a) => { const A = appOf(s, a); return VB_CH.x.priceMax + tx(s, "priceMax") + (A && appIsDom(s, A) ? Math.round(VB_CH.x.priceUp * domU(s, A.dom) / 100 * 2) / 2 : 0); };
const domBest = (s) => domOf(s.vibe).picks.slice().sort((a, b) => domU(s, b) - domU(s, a))[0];
export const canSpecApp = (s, a) => { const A = appOf(s, a); return !!A && A.st === "live" && !(A.hold > 0) && domOn(s) && s.vibe.dom.picks.length > 0 && !appIsDom(s, A); };
function domAdd(s, k, v, notes) { const dm = domOf(s.vibe); if (!dm.picks.includes(k)) return 0; const a = dm.u[k] || 0, b = clamp(a + v, 0, 100); dm.u[k] = Math.round(b * 10) / 10; if (a < 100 && b >= 100 && notes) notes.push(`${DOMS[k].n} 이해도 100: 이제 이 업계 일은 제값을 받는다`); return b - a; }
const meetReady = (s, k) => s.t - (domOf(s.vibe).meetT?.[k] ?? -99) >= VB_CH.dom.meetGap;
const meetPick = (s, arg) => { const dm = domOf(s.vibe), L = dm.picks.filter((k) => meetReady(s, k) && (dm.u[k] || 0) < 100); return dm.picks.includes(arg) ? (L.includes(arg) ? arg : undefined) : L.slice().sort((a, b) => (dm.u[a] || 0) - (dm.u[b] || 0))[0]; }; // 도메인을 짚으면 그 모임만, 안 짚으면 이해도가 낮은 쪽
export const scopeOf = (s) => VB_F30.scope[s.vibe?.scope] || VB_F30.scope.std;
export function setScope(s, k) { if (VB_F30.scope[k]) s.vibe.scope = k; return { ok: true, msg: `계약서 범위: ${VB_F30.scope[s.vibe.scope].n}` }; }
const pivNeed = (s) => Math.max(1, VB_APP.pivNeed - tx(s, "piv")); // 12-15 묶음 5: 방향 틀기 칸(트리)
const offerK = (s) => VB_APP.offer + tx(s, "sellK"); // 12-15 묶음 5: 인수 제안 배수(트리)
export const maxRets = (s) => Math.min(VB_BAL.retMax + (s.vibe.lv >= 5 ? 1 : 0), s.vibe.lv) + tx(s, "retMax");
export function fixNeed(s) {
  const V = s.vibe; if (V.agent) return 0;
  const L = liveApps(s).filter((A) => A.st === "live").sort((a, b) => (b.users || 0) - (a.users || 0)), appN = L.reduce((a, A, i) => a + (i === 0 ? 1 : 0.25) + (A.users || 0) / 150, 0); // 앱마다: 가장 큰 앱 1칸, 그다음은 0.25칸(같은 코드 틀) + 사용자 150명마다 1칸. 쪽박 앱은 손을 놓는다
  const n = V.rets.length * 0.5 + appN + V.as * 0.5 + (V.debt > 0 && (V.rets.length || L.length) ? VB_F30.model.debtFix : 0);
  return Math.round(n * 2) / 2;
}
export const toolCost = (s) => Math.round(TOOL[s.vibe.tool].c * (s.vibe.tp || 1) * SYN.pi(s));

// ───────── 12-01 앱 공방: 계속 앱을 내고, 대부분 망하고, 가끔 터진다 ─────────
// 기획(누구 × 문제 × 수익) → 만들기(6~10칸) → 출시 판정(쪽박·미지근·입소문·대박) → 운영·따라 만든 앱(B) → 접기·팔기·방향 틀기 → 다음 앱.
// 동시에 운영하는 앱(출시된 앱, 접거나 판 것 제외) 최대 3단계 1 · 4단계 2 · 5단계 3. 만드는 중인 앱은 한 번에 하나. 숫자는 VB_APP 만 고친다.
export const WHO = {
  academy: { n: "학원 원장", ind: "academy", dom: "edu" }, fit: { n: "필라테스 강사", ind: "fit" }, shop: { n: "카페 사장", ind: "shop", dom: "food" }, salon: { n: "미용실 원장", ind: "salon" },
  mfg: { n: "공장 반장", dom: "mfg" }, fin: { n: "보험 설계사", dom: "fin" }, retail: { n: "편의점 점주", dom: "retail" }, edu: { n: "학교 선생님", dom: "edu" }, med: { n: "병원 데스크", dom: "med" },
  realty: { n: "공인중개사", dom: "realty" }, content: { n: "1인 크리에이터", dom: "content" }, public: { n: "구청 주무관", dom: "public" }, food: { n: "식당 사장", dom: "food" }, logi: { n: "물류 실무자", dom: "logi" },
  biz: { n: "직장인", ind: "biz" },
};
export const PROBS = {
  rsv: { n: "예약", w: "예약", need: 7 }, att: { n: "출결", w: "출석부", need: 6 }, settle: { n: "정산", w: "정산", need: 8 }, stock: { n: "재고", w: "재고 알림", need: 7 }, review: { n: "리뷰 답글", w: "리뷰 답장", need: 6 },
  report: { n: "자동 보고서", w: "보고서", need: 8, ai: 1 }, bot: { n: "AI 상담봇", w: "상담봇", need: 9, ai: 1 }, sms: { n: "마케팅 문자", w: "단골 문자", need: 6 }, cal: { n: "일정 공유", w: "일정판", need: 6 }, crm: { n: "고객 명부", w: "고객 장부", need: 7 },
};
PROBS.quiz = { n: "퀴즈·미니게임", w: "퀴즈", need: 7 }; // 12-15 분야 RPG 묶음 4: 새 문제 카드 → 게임 분야. 늘 두고(켠 채 만든 퀴즈 앱을 끈 채 불러와도 이름·캡션이 있게, QA 12-15) 기획 카드·방향 틀기는 quizOk(켬 + 게임 개척), 유행은 늘 뺀다 → 끈 판 목록·난수 그대로
// 수익 방식: cap = 사용자 한도 배율, arpu = 사용자당 달 매출 배율(구독료 기준), once = 새 사용자 한 명이 한 번 내는 돈(구독료 배수), need = 만들기 칸 +
export const PAYS = {
  sub: { n: "월 구독", tip: "매달 조금씩 들어온다. 해지만 막으면 쌓인다", cap: 1, arpu: 1, once: 0, need: 1 },
  once: { n: "한 번 구매", tip: "출시 몇 달 매출이 크다. 그 뒤로는 조용하다", cap: 1.2, arpu: 0.15, once: 6, need: 0 },
  ad: { n: "무료 + 광고", tip: "사용자는 많이 모인다(한도 ×2). 한 명당 돈은 적다(×0.25). 대신 모인 만큼 다 돈이 된다", cap: 2, arpu: 0.25, once: 0, need: 0, fixP: 1, lin: 2 }, // lin: 유료 전환 곡선이 이 배수 사용자부터 꺾인다(광고는 모인 만큼 돈이 되다가 아주 커지면 단가가 떨어진다)
  iap: { n: "무료 + 기능 결제", tip: "무료로 모으고 일부가 결제한다. 사용자도 돈도 중간", cap: 1.4, arpu: 0.7, once: 0, need: 1 },
};
// 문제 × 수익 궁합(고정: 겪어 보면 안다). 좋음 +, 나쁨 −
const PAYFIT = { rsv: ["sub", "once"], att: ["sub", "ad"], settle: ["once", "ad"], stock: ["sub", "ad"], review: ["iap", "once"], report: ["once", "ad"], bot: ["iap", "ad"], sms: ["iap", "once"], cal: ["ad", "sub"], crm: ["once", "ad"], quiz: ["ad", "sub"] }; // [좋음, 나쁨]
/* 12-20 VB_OWN_ON: 내 앱 매출 배율(시장 온도 대신). 봇 손잡이 VBOWNK */
export const VB_OWN = { k: (typeof process !== "undefined" && +process.env?.VBOWNK) || 1.3 }; /* 400판(갈림길 장면 전): 1.6 → 36% · 2.2 → 43%. 갈림길 '내 앱에 건다' ×1.2 가 얹힌다 */
export const VB_APP = {
  fitP: [0.08, 0.30, 0.70, 0.92], fitN: ["찰떡", "잘 맞음", "평범", "어색", "상극"], // 누구 × 문제 궁합 다섯 단계 비율(8·22·40·22·8%). 인생 카드는 두 번 굴려 좋은 쪽
  pt: { base: 20, fit: [30, 20, 10, 0, -10], pay: [10, 0, -8], life: 8, trend: 12, tech: 6, rep: 6, dom: 10, exp: 1.5, expMax: 3, copy: -10 }, // 기획 점수 칸
  luck: { sd: 8, lo: -20, hi: 20 },
  mid: 62, spread: 28, // 점수 62 = 보통 기획, 90 = 좋은 기획, 34 = 나쁜 기획(봇: 인생 카드 70% + 무작위 문제 → 가운데 60 안팎)
  odds: { lo: [0.68, 0.18, 0.08, 0.06], mid: [0.45, 0.25, 0.12, 0.18], hi: [0.25, 0.22, 0.18, 0.35] }, // [쪽박, 미지근, 입소문, 대박]
  mul: { flop: 0.15, meh: 2, buzz: 2.5, hit: 4 }, // 판정 → 사용자 한도 배율(appCap 틀에 곱한다)
  hitPay: { k: 2, e: 0.3 }, // 12-02 대표 "대박 나면 좀 더 잘 벌게": 대박 앱은 돈 내는 사용자 문턱 ×2(90명), 그 위 지수 0.3. 봇 400판(5단계 325만과 함께) 파이어 29.5 → 32.3%
  payU0: 45, payE: 0.1, // 유료 전환: 사용자 45명까지는 모두 돈을 내고, 그 위는 (사용자/45)^0.1 만큼만 는다(대박 앱은 구경꾼이 많다). AI 호출비는 사용자 전부
  over: 0.3, // 한도를 넘은 만큼의 30%가 그달에 빠진다
  split: 3, // 앱이 여러 개면 손이 나뉜다: 장터에 오른 앱(쪽박 빼고) n개면 한도 ÷ (1 + 3 × (n − 1)). 봇 400판: 0.6 → 5단계 23% · 2.5 → 8~17% · 3 → 8.3% · 4 → 5.8%(두 앱을 굴리면 버티기는 쉬워도 돈이 두 배가 되지는 않는다)
  u0: { flop: [2, 6], meh: [6, 12], buzz: [15, 30], hit: [40, 80] }, buzz0: { flop: 5, meh: 10, buzz: 35, hit: 60 }, // 출시 달 사용자·화제
  hint: { good: 35, bad: 0 }, // 숙련(300) 예고: 궁합·유행 점수 합
  trendLen: [24, 36], rev: 0.015, pivNeed: 3, // 유행 2~3년 · 쪽박을 그냥 두면 달마다 역주행 1.5% · 방향 틀기 3칸
  reject2: 0.12, // 두 번째 앱부터 심사 거절(첫 앱은 VB_F30.store.rejectP)
  srv: { cost: 40, wait: 3, lose: 0.3 }, // 서버 터짐: 증설 40만 × pi(사용자 100명마다 +10만) · 대기 명단 3달 성장 절반 · 버티면 30% 이탈
  sell: 12, offer: 20, // 지금 값에 팔기 = 월 순이익 × 12 · 인수 제안(e11) × 20
  ai: { trial: 3, work: 1, call: 0.1, hike: 1.3, hikeMax: 2, hikeP: 0.025, hikeGap: 36, swapDebt: 4, swapP: 0.5 }, // AI 비용: 무료 체험 3달 · 만들기 한 칸 1만 · AI 앱 사용자 1명당 월 0.1만 · 요금 인상 ×1.3
};
if (typeof process !== "undefined" && process.env.VBAPPK) for (const [k, v] of Object.entries(JSON.parse(process.env.VBAPPK))) { if (v && typeof v === "object" && !Array.isArray(v) && VB_APP[k]) Object.assign(VB_APP[k], v); else VB_APP[k] = v; } // 봇 맞춤용
export const VD = { flop: "쪽박", meh: "미지근", buzz: "입소문", hit: "대박" };
const u01 = (str) => { let h = hashStr(str); h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vbKey = (s) => `${s.seed}:${s.ng?.n || 1}:vb`; // 인생(씨앗 + 회차)마다 궁합표가 다르다
export const maxApps = (s) => { const lv = s.vibe?.lv || 0; return lv >= 5 ? 3 : lv >= 4 ? 2 : lv >= 3 ? 1 : 0; };
export const liveApps = (s) => (s.vibe?.apps || []).filter((A) => A.st === "live" || A.st === "flop"); // 운영 중(심사 대기 hold 포함)
export const mainApp = (s) => liveApps(s).filter((A) => !(A.hold > 0)).sort((a, b) => (b.users || 0) - (a.users || 0))[0] || liveApps(s)[0] || null;
const onAir = (A) => !!A && (A.st === "live" || A.st === "flop") && !(A.hold > 0); // 장터에 올라가 돈이 도는 앱
const topApp = (s) => liveApps(s).filter(onAir).sort((a, b) => (b.users || 0) - (a.users || 0))[0] || null;
export const appBuilding = (s) => (s.vibe?.projects || []).find((p) => p.own === "app") || null;
// 인생 카드(최대 2장): 다니는 회사·직무 → 내 다른 투잡 → 배우자·연인의 일
export function lifeWho(s) {
  const out = [], add = (k, why) => { if (k && WHO[k] && !out.some((x) => x.k === k)) out.push({ k, why }); };
  for (const k of coDoms(s)) add(k, "다니는 회사·직무");
  for (const [k, L] of Object.entries(SJ_DOM)) if (L.some((j) => s.sj?.active?.includes(j))) add(k, "내 다른 투잡");
  const rel = s.rel || {}, mates = [s.fam?.spouse, ...Object.keys(rel).filter((id) => rel[id]?.lover || rel[id]?.spouse)].filter(Boolean);
  for (const id of mates) for (const k of charDoms(CHAR[id])) add(k, "배우자·연인의 일");
  return out.slice(0, 2);
}
const isLifeWho = (s, k) => lifeWho(s).some((x) => x.k === k);
// 누구 × 문제 궁합(0 찰떡 ~ 4 상극). 화면에는 안 보인다. 인생 카드는 두 번 굴려 좋은 쪽
export function appFit(s, who, prob) { let u = u01(`${vbKey(s)}:fit:${who}:${prob}`); if (isLifeWho(s, who)) u = Math.min(u, u01(`${vbKey(s)}:fit2:${who}:${prob}`)); const P = VB_APP.fitP; return u < P[0] ? 0 : u < P[1] ? 1 : u < P[2] ? 2 : u < P[3] ? 3 : 4; }
export const payFit = (prob, pay) => (PAYFIT[prob]?.[0] === pay ? 0 : PAYFIT[prob]?.[1] === pay ? 2 : 1); // 0 좋음 · 1 보통 · 2 나쁨
export const appNeed = (pick) => clamp((PROBS[pick?.prob]?.need || 7) + (PAYS[pick?.pay]?.need || 0), 6, 10);
// 기획 카드: 누구 무작위 5장 + 인생 카드, 문제 10장, 수익 4장. 그 달 안에서는 같은 카드
export function planCards(s) {
  const V = s.vibe || {}, keys = Object.keys(WHO).filter((k) => k !== "biz" || employed(s)), K0 = `${vbKey(s)}:card:${s.t}`, rand = []; let i = 0;
  while (rand.length < 5 && i < 80) { const k = keys[Math.floor(u01(`${K0}:${i++}`) * keys.length)]; if (!rand.includes(k)) rand.push(k); }
  const life = lifeWho(s), why = (k) => life.find((x) => x.k === k)?.why;
  const who = [...rand, ...life.map((x) => x.k).filter((k) => !rand.includes(k))].map((k) => ({ k, n: WHO[k].n, ...(why(k) ? { life: why(k) } : {}) }));
  const prob = Object.entries(PROBS).filter(([k]) => k !== "quiz" || quizOk(s)).map(([k, x]) => ({ k, n: x.n, ...(x.ai ? { ai: true } : {}), ...(V.trend?.k === k ? { trend: true } : {}) }));
  const pay = Object.entries(PAYS).map(([k, x]) => ({ k, n: x.n, tip: x.tip }));
  const bm = BM.on() ? BM.cards() : {}; /* 12-20 BM: 어디에 올려 · 어떻게 알릴까 */
  if (rpgOn(s)) return { who, prob, pay, ...bm, sk: Object.fromEntries(prob.map((x) => [x.k, VR.skCard(probF(x.k)).map((k) => ({ k, n: VR.stackN(k), ...(VR.WEB_STK.includes(k) ? { web: true } : {}) }))])), ...(mixOpen(s) ? { mx: Object.fromEntries(prob.map((x) => [x.k, mixOpts(s, { prob: x.k }).map((f) => ({ k: f, n: FN(f) }))])), vol: LT().vol } : {}) }; // 12-15 묶음 4: 스택 카드(문제마다 넷)
  return { who, prob, pay, ...bm };
}
// 기획 점수: parts = 칸마다 기여(화면 연출용). r 을 주면 마지막에 운을 굴린다(startApp). 예고(hint)는 업의 이해도 숙련(300)부터
// 일부만 고른 pick(who 만 · who+prob)에도 그때까지의 점수 줄을 돌려준다(화면이 칸마다 올린다). 순서: 기본기 → 누구 → 문제 → 수익 → 운
export function planScore(s, pick, r) {
  const V = s.vibe, P = VB_APP.pt, parts = [], add = (id, n, v) => { v = Math.round(v); if (v || id === "luck" || id === "fit" || id === "pay" || id === "chf") parts.push({ id, n, v }); }; // 궁합 두 칸과 운은 0 이어도 줄을 남긴다(칸마다 오르는 연출)
  const hw = !!WHO[pick?.who], hp = hw && !!PROBS[pick?.prob], hy = hp && !!PAYS[pick?.pay], need = Math.max(BM.on() && pick?.ch === "msg" ? 5 : 6, appNeed(pick) - tx(s, "appNeed") + BM.needD(pick)), w = WHO[pick?.who]; /* 12-20 BM: 메신저 봇은 한 칸 덜 */
  const log0 = V.appLog || [];
  add("base", "기획서 한 장", P.base);
  add("tech", "개발 실력", (V.tech || 0) / 100 * P.tech); add("rep", "개발 평판", (V.rep || 0) / 100 * P.rep);
  const n = Math.min(P.expMax, log0.length); if (n) add("exp", "앱 내 본 경험", n * P.exp);
  let life = false, ft = 2, pf = 1, hot = false, copy = false;
  if (hw) { life = isLifeWho(s, pick.who); if (life) add("life", "내가 아는 사람들", P.life); if (w.dom && domOn(s) && V.dom.picks.includes(w.dom)) add("dom", "업계 이해도", domU(s, w.dom) / 100 * P.dom); }
  if (hp) { ft = appFit(s, pick.who, pick.prob); hot = V.trend?.k === pick.prob; copy = log0.some((x) => x.who === pick.who && x.prob === pick.prob && x.id !== pick.self); add("fit", "누구 × 문제 궁합", P.fit[ft]); if (hot) add("trend", "유행을 탔다", P.trend + tx(s, "trend")); if (VR.VB_RPG_ON && V.rpg && boomF(s) && VR.PROB_TAG[pick.prob]?.split(".")[0] === boomF(s)) add("boom", "분야 붐", VR.VB_BM.app); if (copy) add("copy", "자기 복제", P.copy); } // 12-15 묶음 3: 붐 분야 문제면 +6
  if (hy) { pf = payFit(pick.prob, pick.pay); add("pay", "문제 × 수익 궁합", P.pay[pf]); }
  if (hw) BM.score(pick, add); /* 12-20 BM: 누구 × 어디 궁합 */
  let cb = null; if (hp && rpgOn(s)) { const f = probF(pick.prob), sk = VR.skCard(f).includes(pick.sk) ? pick.sk : null, m = VR.comboOf(f, sk, pick.who), kn = !!m && m.n === 3 && VR.comboKnown(V.rpg, s.ng, m.c.id), st = !m ? 0 : m.n === 3 && !kn ? 1 : m.n - 1; cb = { st, ...(kn ? { nm: m.c.n } : {}) }; if (st) { const bx = st === 2 && boomF(s) === f ? VR.VB_CB.boom : 1; add("cb", `${kn ? `명조합 '${m.c.n}'` : "잘 맞는 조합"}${bx > 1 ? " · 붐" : ""}`, VR.VB_CB.app[st] * bx); } } // 12-15 묶음 4: 명조합(분야 × 스택 × 고객) 둘 +3 · 셋 +8, 붐 분야 셋이면 두 배 // QA·대표 12-15: 모르는 조합은 셋이 맞아도 ★☆(+3)까지만, 납품·출시해서 도감에 적혀야 ★★
  if (hp && rpgOn(s)) { const tv = tx(s, "plan") + (probF(pick.prob) === "game" ? tx(s, "gPlan") : 0); if (tv) add("tree", "스킬 트리", tv); } // 12-15 묶음 5: 트리 기획 칸
  const mx = hp && mixOk(s, pick), nf = mx ? s.vibe.rpg.lt.nf : null; if (mx && VR.samePair(nf, probF(pick.prob), pick.mx)) add("nf", `'${nf.n}'의 원조`, VR.VB_LATE.plan * (VR.nfMul(nf, s.t) - VR.VB_LATE.mul.base) / VR.VB_LATE.mul.k); // 12-15 묶음 6: 신분야 원조(시장이 크고 따라 하는 외주자가 적을수록)
  if (r && hy) { const L = BM.on() ? BM.K.luck : VB_APP.luck, vol = mx ? VR.VB_LATE.vol : 1; add("luck", "운", clamp(L.sd * vol * r.normal(), L.lo * vol, L.hi * vol)); } // 묶음 6: 섞은 앱은 운의 폭 ×1.6
  const total = Math.max(0, parts.reduce((a, x) => a + x.v, 0));
  let hint = null;
  if (hy && UND.at(s, "vibe", UND.TH.숙련)) { const f = P.fit[ft] + P.pay[pf] + (life ? P.life : 0) + (hot ? P.trend : 0) + (copy ? P.copy : 0); hint = f >= VB_APP.hint.good ? "대박 예감" : f <= VB_APP.hint.bad ? "쪽박 경고" : "무난"; }
  return { total, parts, hint, need, done: hy && BM.picked(pick), ...(cb ? { cb } : {}) };
}
// 기획 점수 → 판정 확률 [쪽박, 미지근, 입소문, 대박](보통 50 · 좋음 80 · 나쁨 20 사이를 잇는다)
export function appOdds(total) {
  const O = VB_APP.odds, x = clamp((total - VB_APP.mid) / VB_APP.spread, -1, 1), a = x >= 0 ? O.mid : O.lo, b = x >= 0 ? O.hi : O.mid, t = x >= 0 ? x : x + 1;
  return a.map((v, i) => v + (b[i] - v) * t);
}
const rollVd = (r, total) => { const o = appOdds(total), x = r.range(0, 1); let c = 0; const K = ["flop", "meh", "buzz", "hit"]; for (let i = 0; i < 4; i++) { c += o[i]; if (x < c) return K[i]; } return "hit"; };
const PFX = ["척척 ", "딱 ", "한눈에 ", "바로 ", "똑똑 ", "쉬운 ", "우리 ", "오늘 ", "하루 ", "콕 "];
function appName(s, who, prob) { const V = s.vibe, used = new Set((V.appLog || []).map((x) => x.nm).concat((V.apps || []).map((x) => x.nm))); for (let i = 0; i < 12; i++) { const nm = PFX[Math.floor(u01(`${vbKey(s)}:nm:${who}:${prob}:${i}`) * PFX.length)] + PROBS[prob].w; if (!used.has(nm)) return nm; } return `${PROBS[prob].w} ${used.size + 1}호`; }
export const appCaption = (A) => `${WHO[A?.who]?.n || "누구나"} · ${PROBS[A?.prob]?.n || "업무"} · ${PAYS[A?.pay]?.n || "월 구독"}${BM.on() && BM.CH[A?.ch] ? ` · ${BM.CH[A.ch].n}` : ""}`;
export const appIcon = (s, id, c, g) => { const A = appOf(s, id); return A ? BM.setIcon(A, c, g) : { ok: false, msg: "앱이 없어요" }; }; /* 12-20 아이콘 · 이름 · 디자이너 */
export const appRename = (s, id, nm) => { const A = appOf(s, id); return A ? BM.rename(A, nm) : { ok: false, msg: "앱이 없어요" }; };
export const appDesign = (s, id) => { const A = appOf(s, id); return A ? BM.designIcon(s, A, (v) => expense(s, "바이브코딩 아이콘 디자인", v)) : { ok: false, msg: "앱이 없어요" }; };
export const bmLine = (A) => BM.line(A, WHO[A?.who]?.n || "누구", PROBS[A?.prob]?.w || "앱"); /* 12-20 BM 한 줄(꺼져 있거나 BM 없는 앱이면 "") */
export const ivMark = (s, who, prob) => BM.ivMark(s.vibe?.iv?.[`${who}:${prob}`]); /* 12-20 고객 인터뷰 표시(good · mid · bad · "") */
function ivWho(s) { const c = planCards(s), probs = c.prob.map((x) => x.k), iv = s.vibe.iv || {}; return [...c.who.filter((x) => x.life), ...c.who].map((x) => x.k).find((k) => probs.some((p) => iv[`${k}:${p}`] === undefined)) || c.who[0]?.k; }
// 사용자 한도: 지금 틀(단계·평판·가격·도메인) × 판정 배율 × 수익 방식 배율
export function appCap(s, a) {
  const V = s.vibe, A = appOf(s, a); if (!A) return 0; const py = PAYS[A.pay] || PAYS.sub, pr = py.fixP ? 2 : A.price || 2;
  const n = liveApps(s).filter((x) => onAir(x) && x.st === "live").length;
  return Math.round((VB_BAL.appBase + VB_BAL.appLv * V.lv + V.rep * VB_BAL.appRep) * Math.pow(2 / pr, 0.9) * (A.focus ? 1.2 : 1) * (V.bigFree > 0 ? 0.7 : 1) * (A.web ? VB_F30.store.webCap : 1) * appDomMul(s, A) * appClone(A) * (VB_APP.mul[A.vd] ?? 1) * py.cap * BM.capK(A) * BM2.capK(A) / (1 + VB_APP.split * Math.max(0, n - 1))); /* 12-21 묶음 B: 만든 기능 */
}
// 서버비·달 매출: A 를 주면 그 앱, 안 주면 운영 중 앱 전부의 합
const each = (s, a, f) => (a ? (onAir(appOf(s, a)) ? f(appOf(s, a)) : 0) : liveApps(s).filter(onAir).reduce((x, A) => x + f(A), 0));
export const appServer = (s, a) => each(s, a, (A) => Math.round((3 + (A.users || 0) * 0.03) * SYN.pi(s)));
export const payUsers = (u, k = 1, e = VB_APP.payE) => { const U = VB_APP.payU0 * k; u = Math.max(0, u || 0); return u <= U ? u : U * Math.pow(u / U, e); };
const hitK = (A) => (A?.vd === "hit" ? VB_APP.hitPay.k : 1), hitE = (A) => (A?.vd === "hit" ? VB_APP.hitPay.e : VB_APP.payE); // 12-02 대박 앱 유료 전환 // 돈을 내는 사용자(어림)
export const mrr = (s, a) => each(s, a, (A) => Math.round(payUsers(A.users, (PAYS[A.pay]?.lin || 1) * hitK(A), hitE(A)) * (A.price || 2) * (PAYS[A.pay]?.arpu ?? 1) * BM.revK(A, A.pay) * BM2.revK(A) * D.sideK("vibe", s.vibe?.lv) * SYN.pi(s))); // 반복 매출(한 번 구매의 새 사용자 매출은 달 마감에서 따로)
export const appAiCall = (s, a) => each(s, a, (A) => (A.ai ? (A.users || 0) * VB_APP.ai.call * SYN.pi(s) * (s.vibe.aiX || 1) : 0));
export const appValue = (s, a, k = VB_APP.sell) => { const A = appOf(s, a); if (!onAir(A)) return 0; return Math.max(A.st === "flop" ? 0 : 30, Math.round(((mrr(s, A) + (A.onceM || 0)) * subK(s) - appServer(s, A) - appAiCall(s, A)) * k)); }; /* QA 12-20: 판 값도 실제 들어오는 매출(내 앱 배율)로 */
// 이번 달 AI 비용 어림: 코디 구독 + 작업 사용량(이번 달 만든 칸) + 앱 AI 호출비. 요금 인상 배율(aiX) 반영
export function appCost(s) {
  const V = s.vibe, x = V.aiX || 1, pi = SYN.pi(s), tool = Math.round(toolCost(s) * x), work = Math.round((V.aiUse || 0) * VB_APP.ai.work * pi * x), call = Math.round(appAiCall(s));
  return { tool, work, call, total: tool + work + call };
}
export const appTally = (s) => { const L = s.vibe?.appLog || []; return { n: L.length, hit: L.filter((x) => x.vd === "hit").length, buzz: L.filter((x) => x.vd === "buzz").length, flop: L.filter((x) => x.vd === "flop").length, sold: L.filter((x) => x.st === "sold").length }; };
export const appLine = (s) => { const t = appTally(s); return t.n ? `낸 앱 ${t.n}개 · 대박 ${t.hit}개` : ""; }; // 엔딩·명예의 전당 한 줄
// 앱 서랍(V.appLog): 낸 앱 기록. 출시 때 넣고, 달마다·끝날 때 고친다
function logApp(s, A) {
  const V = s.vibe; V.appLog = V.appLog || []; let e = V.appLog.find((x) => x.id === A.id);
  if (!e) { e = { id: A.id }; V.appLog.push(e); if (V.appLog.length > 60) V.appLog.shift(); }
  Object.assign(e, { ...(A.ch ? { ch: A.ch, pr: A.pr } : {}), ...(A.ft?.length ? { ft: A.ft.map((x) => ({ ...x })) } : {}), ...(A.ms ? { ms: { ...A.ms } } : {}), ...(A.chg ? { chg: A.chg } : {}), ...(A.ic ? { ic: A.ic } : {}), nm: A.nm, who: A.who, prob: A.prob, pay: A.pay, vd: A.vd, sc: A.sc, best: Math.max(e.best || 0, A.best || 0, A.users || 0), t0: A.t0, st: A.st, ...(A.piv ? { piv: 1 } : {}), ...(A.soldAmt ? { sold: A.soldAmt } : {}), ...(A.st === "closed" || A.st === "sold" ? { t1: s.t } : {}) });
  return e;
}
const openProj = (V) => V.projects.filter((p) => !p.lock); // 검수 답을 기다리는 건(lock)은 이번 달에 못 만진다
const curProj = (V, id) => { const L = openProj(V); return L.find((p) => p.id === id) || L.find((p) => p.own) || L.slice().sort((a, b) => (a.due ?? 99) - (b.due ?? 99))[0]; };
const newestPaid = (V) => V.projects.filter((p) => !p.own).at(-1);
export const subK = (s) => (D.VB_OWN_ON ? VB_OWN.k * VO.goK(s) : CV.heat(s, "vibe")); /* 12-20 내 앱 구독 매출에 곱하는 값(엔진·화면 같이) */
export const mHeat = (s) => CV.heat(s, "vibe"); /* 12-17 화면용: 유지보수 · 구독 표시에 곱한다 */
function income(s, name, v) { if (!v) return; s.cash += v; addMoney(s, "inc", name, v); if (s.vibe) VO.track(s.vibe, name, v); }
function expense(s, name, v) { if (!v) return; s.cash -= v; addMoney(s, "exp", name, v); }

// ───────── 12-15 분야 RPG 묶음 1(VR.VB_RPG_ON 이고 V.rpg 가 있을 때만 부른다) ─────────
// 의뢰 이름: 끈 상태의 r.pick(jobs) 자리에서 난수를 꼭 한 번(r.range)만 쓴다 → 켠 판도 난수 흐름 길이가 같다
function rpgName(R, r, ind, dom, t) { const L = VR.namePool(R, dom ? DOMS[dom].jobs : INDS[ind].jobs, dom ? { dom } : { ind }); return `${dom ? DOMS[dom].n : INDS[ind].n} ${VR.pickName(R, L, r.range(0, 1), VR.boomW(R, t))}`; }
// 납품·출시 한 건: 분야 경험치(쌓기만) · 기능·스택 세기 · 간판이 없으면 첫 의뢰 분야를 간판으로(cnt 가 거짓이면 경험치만)
function rpgDone(s, p, xp, lines, cnt = true) {
  const R = s.vibe.rpg; if (!R) return; if (!p.ft) VR.tagObj(p, s.seed ?? 0); const was = VR.atWall(R, p.f);
  lines.push(...gxpAdd(s, p.f, xp)); if (!cnt) return; // 12-15 묶음 2: 단계가 오르거나 벽 앞에 서면 한 줄
  VR.countDone(R, p.f, p.ft, p.sk); if (p.bmA != null) R.bt = (R.bt || 0) + 1; if (was) { const m = wallMat(s, p.f, "e"); if (m) lines.push(m); } // 묶음 2: 첫 벽 '경험' 재료는 벽 앞에 선 뒤의 납품·출시
  if (!R.focus && VR.fieldOpen(R, p.f)) R.focus = p.f;
  if ((R.ftN[p.ft] || 0) === VR.VB_RPG.star) lines.push(`${VR.featN(p.ft)} ★ 같은 기능 세 번째 납품`);
}
// 예전 저장(스위치를 끈 채 키운 판): 지난 납품 수를 업종별 사례 수와 일감 이름 비율로 분야에 나누고, 낸 앱은 문제 카드로 분야를 매긴다. 경험치는 첫 벽 앞에서 멈춘다
function rpgAdopt(s, V) {
  const R = V.rpg = VR.rpgInit(), X = VR.VB_RPG.xp, add = (f, n) => { if (n > 0) R.fd[f] = (R.fd[f] || 0) + n; };
  const share = (names, n) => { const c = {}; for (const nm of names) { const f = VR.tagOf(nm).split(".")[0]; c[f] = (c[f] || 0) + 1; } const fs = Object.keys(c); let left = n; fs.forEach((f, i) => { const k = i === fs.length - 1 ? left : Math.round(n * c[f] / names.length); add(f, Math.min(left, k)); left -= Math.min(left, k); }); };
  let indN = 0; for (const k of Object.keys(INDS)) { const n = V.cases?.[k] || 0; if (n > 0) { share(INDS[k].jobs, n); indN += n; } }
  share(Object.values(DOMS).flatMap((d) => d.jobs), Math.max(0, (V.delivered || 0) - indN));
  for (const A of V.apps || []) { const t = VR.PROB_TAG[A.prob]; if (t) { const f = t.split(".")[0]; add(f, 1); R.gxp[f] = (R.gxp[f] || 0) + X.launch; } }
  for (const f of Object.keys(R.fd)) VR.addXp(R, f, R.fd[f] * X.deliver);
  if ((V.delivered || 0) > 0 || (V.apps || []).length) { R.old = 1; R.focus = VR.topField(R); }
  if (V.seen?.includes("e02") || (V.lv || 1) > 2) R.pk = 1; // 요가원 원장님을 이미 지났으면 '무엇을 만들까'는 없다
  if (V.seen?.includes("e02")) R.f0 = "web"; // 묶음 7: 끈 채 지난 요가원 의뢰는 수업 예약 페이지(웹)였다 → 첫 코드 장면이 그 페이지로 뜬다
  for (const o of [...(V.offers || []), ...(V.projects || []).filter((p) => !p.own)]) VR.tagObj(o, s.seed ?? 0);
}
function rpgOf(s, V) { if (!V.rpg) rpgAdopt(s, V); const R = V.rpg, z = VR.rpgInit(), v0 = R.v || 1; for (const k of Object.keys(z)) if (R[k] === undefined) R[k] = z[k]; if (v0 < 4) { for (const f of VR.FIELD_KEYS) if ((R.gxp[f] || 0) > 0 && VR.gLv(R, f) >= VR.VB_CB.hintLv) R.cbL[f] = 1; R.v = 4; } if (v0 < 5) { if ((V.apps || []).some((x) => x.rev)) R.tr.rv = 1; R.v = 5; } if (v0 < 6) R.v = 6; return R; } // 묶음 6(v6): 10년 뒤 칸(lt)만. 시작한 달은 lateTick 이 채운다 // 묶음 5(v5): 트리 칸(위 빈 칸 채우기)만. 역주행 앱이 남아 있으면 그 기록 // 묶음 4(v4): 조합 칸만. 이미 Lv4 넘은 분야는 힌트를 준 것으로(인별 QA: 불러온 첫 달 힌트가 한꺼번에 뜨지 않게) // 12-15 묶음 2: v1 저장은 새 칸만(경험치는 이미 첫 벽 문턱 150 앞에서 멈춰 있다)
// 간판 분야 고르기(일 받기 카드, 행동력 없음): 그 분야 의뢰 이름이 ×1.5 더 자주 온다
export function setFocus(s, f) { const R = s.vibe?.rpg; if (!VR.VB_RPG_ON || !R) return { ok: false, msg: "" }; if (!VR.fieldOpen(R, f)) return { ok: false, msg: "아직 의뢰가 오지 않는 분야예요" }; if (R.focus === f) return { ok: true, msg: `간판 분야: ${VR.fieldN(f)}` }; if (R.focus && !focusFree(s)) return { ok: false, msg: "간판을 바꾼 지 아직 석 달이 안 됐어요" }; R.focus = f; R.fT = s.t; return { ok: true, msg: `간판 분야: ${VR.fieldN(f)}` }; }
export const focusFree = (s) => { const R = s.vibe?.rpg; return !R?.focus || s.t - (R.fT ?? -99) >= VR.VB_G.focusGap; }; // 12-15 묶음 2(대표 "추천대로"): 간판은 석 달에 한 번
export { VR }; // 화면이 분야 데이터를 읽는다
export const rpgOn = (s) => VR.VB_RPG_ON && !!s?.vibe?.rpg;
// 화면 칩: 의뢰·프로젝트의 '무엇'(분야 · 기능 ★)
export function whatChip(s, o) { const R = s.vibe?.rpg; if (!VR.VB_RPG_ON || !R || !o || !o.ft) return ""; return `${VR.fieldN(o.f)} · ${VR.featN(o.ft)}${VR.ftStar(R, o.ft) ? " ★" : ""}${o.bmA != null ? " · 붐" : ""}`; }
// 봇(sim/balance_bot.mjs 바이브 봇 맨 앞 한 줄): 간판이 없으면 가장 많이 납품한 분야로. 행동·난수를 쓰지 않으므로 늘 false
// 묶음 2: 벽 앞 분야의 재료가 비었으면 영상(행동력 없음) · 개발자 모임 · 분야 공부로 채우고, 남는 영상은 간판 분야(벽 앞이면 안 본다)
export function rpgBot(s, tryA) {
  if (!VR.VB_RPG_ON || !s.vibe?.rpg || !s.sj?.active?.includes("vibe") || s.pending) return false; const R = s.vibe.rpg; if (!R.focus) { const f = VR.topField(R); if (f) R.focus = f; } treeBot(s); // 묶음 5: 쌓인 포인트를 간단한 차례로 찍는다(행동력·난수 안 씀)
  { const T = R.tr; if (tryA && VR.VB_G.bot.ag && T?.c1 && (VR.VB_G.bot.ag === 2 || (T.c1.d === "out" && !T.c2)) && s.vibe.lv >= 4 && !s.vibe.agent && tryA(s, "vb_agent")) return true; } // 묶음 5: 외주 장인 봇은 4단계에서 하청 개발자를 계약한다(2차 계기). 측정 손잡이 VB_G.bot.ag
  // 측정 봇은 취미를 다니지 않는다. 바이브코딩을 보드게임 모임·코딩 스터디에서 알게 된 사람을 흉내 내 판 씨앗 해시로 VB_G.bot.hb 만큼의 판만 그중 하나에 가입한다(회비 포함)
  const hk = `${s.seed ?? 0}:hb`; if (!BOT_HB.has(hk)) { BOT_HB.add(hk); const u = VR.u01(hk); if (u < VR.VB_G.bot.hb && !(s.hb?.joined || []).some((h) => VR.GAME_HOBBY.includes(h)) && s.hb.joined.length < SJ.hbMax(s)) SJ.hbJoin(s, u < VR.VB_G.bot.hb / 2 ? "board" : "code"); }
  const wf = wallsNow(s)[0], W = wf ? wallInfo(s, wf) : null, miss = (k) => !!W && !W.wait && W.slots.some((x) => x.k === k && !x.ok);
  { const bf = VR.u01(`${s.seed ?? 0}:surf`) < VR.VB_G.bot.boom ? boomF(s) : null, b = VR.boomNow(R, s.t); if (bf && b.a <= 1 && R.focus !== bf && VR.fieldOpen(R, bf) && focusFree(s)) setFocus(s, bf); } // 묶음 3: 붐을 타는 판(판 씨앗 해시로 VB_G.bot.boom 만큼)은 붐 첫 두 달에 간판을 붐 분야로
  if (miss("b") && videoLeft(s) > 0) watchVideo(s, wf);
  for (let k = 0; k < VR.VB_G.bot.video && videoLeft(s) > 0 && R.focus && !VR.atWall(R, R.focus); k++) watchVideo(s, R.focus);
  if (W && !W.wait && tryA && (s.ap || 0) >= 2 && s.hp >= 30) { if (miss("r") && R.mt !== s.t && tryA(s, "vb_devm", wf)) return true; if (miss("b") && tryA(s, "vb_study", wf)) return true; }
  return false;
}
const BOT_HB = new Set(); // 측정 봇 전용(저장하지 않는다)
export const rpgPick = (s, sc) => (sc?.vbRpg === "pilot" ? VR.pilotBotPick(s.seed ?? 0) : Array.isArray(sc?.best) && sc.best.length ? sc.best[0] : 0); // 벽 장면은 확률이 높은 쪽 · 게임 문은 연다

// ───────── 12-15 분야 RPG 묶음 2: 분야 Lv1~10 · 세 번의 벽 · 분야 공부·기술 영상·개발자 모임 · 본업·취미 연결 · 게임 개척 문 ─────────
// 벽(3→4 · 6→7 · 9→10): 문턱에서 경험치가 멈춘다. 첫 벽은 재료 세 칸(인연·경험·공부) 중 둘, 두·세 번째 벽은 그 분야 납품 15·40건이 꼭 + 한 칸 더면 달 마감에 벽 장면. 판정에 지면 석 달 숨 고르기.
// 단계 힘(그 분야 일에): Lv1~3 만들기 속도 +2%/단계 · 단계마다 그 분야 의뢰 이름 +5% · Lv7 새 의뢰 단가 ×1.05 · Lv10 해마다 출강·심사료. 숫자는 vb_rpg.js VB_G.
const FN = (f) => VR.fieldN(f);
export function gxpAdd(s, f, n) {
  const R = s.vibe?.rpg; if (!R || !VR.FIELDS[f] || !(n > 0)) return [];
  const w0 = VR.wallN(R, f), cap = VR.gxpCap(w0), x0 = R.gxp[f] || 0, l0 = VR.gLv(R, f);
  VR.addXp(R, f, f === "game" ? n * (1 + tx(s, "gXp")) : n); const l1 = VR.gLv(R, f), out = [];
  if (l1 > l0) { out.push(`${FN(f)} Lv${l1} ${VR.lvName(l1)}`); if (l1 >= 5) log(s, `바이브코딩 ${FN(f)} Lv${l1} ${VR.lvName(l1)}`, "work"); }
  if (x0 < cap && (R.gxp[f] || 0) >= cap) { out.push(`${FN(f)} '${VR.wallName(f, w0)}' 앞에 섰다`); log(s, `바이브코딩 ${FN(f)} '${VR.wallName(f, w0)}' 앞에 섰다`, "work"); }
  return out;
}
// 경험치 한 줄(벽 앞이라 멈췄으면 그렇게 적는다)
function xpLines(s, f, n) { const R = s.vibe.rpg, x0 = R.gxp[f] || 0, up = gxpAdd(s, f, n), d = Math.round((R.gxp[f] || 0) - x0); return [d > 0 ? `${FN(f)} 경험치 +${d}` : `${FN(f)} 경험치는 벽 앞에서 멈춤`, ...up]; }
// 벽 재료 한 칸(그 분야가 벽 앞일 때만). 새로 채웠으면 한 줄
function wallMat(s, f, k) {
  const R = s.vibe?.rpg; if (!R || !VR.FIELDS[f] || !VR.atWall(R, f)) return null; const n = VR.wallN(R, f);
  if ((k === "e" && n !== 0) || k === "f") return null;
  const L = (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }); L.m = L.m || {}; if (L.m[k]) return null; L.m[k] = 1;
  return `${FN(f)} '${VR.wallName(f, n)}' 재료: ${VR.matName(f, n, k)}`;
}
// 벽 카드: 세 칸 { k, n 재료 이름, how 채우는 법, ok } · ready 장면이 뜰 만큼 찼나 · wait 막힌 뒤 숨 고르는 중
export function wallInfo(s, f) {
  const R = s.vibe?.rpg; if (!R || !VR.FIELDS[f] || !VR.atWall(R, f)) return null;
  const n = VR.wallN(R, f), L = R.wl[f] || {}, m = L.m || {}, W = VR.VB_G.wall, need = n === 1 ? W.f2 : W.f3, done = R.fd[f] || 0;
  const S = n === 0 ? [["r", "개발자 밋업"], ["e", `${FN(f)} 일 납품·출시`], ["b", "코드 뜯어보기·출시 회고 영상"]] : [["f", `${FN(f)} 납품·출시 ${Math.min(done, need)}/${need}건`], ["r", "개발자 밋업"], ["b", "코드 뜯어보기·출시 회고 영상"]]; /* 12-21 재미 손질: 단추 이름을 바이브 말로 */
  const slots = S.map(([k, how]) => ({ k, n: VR.matName(f, n, k), how, ok: k === "f" ? done >= need : !!m[k] }));
  const got = slots.filter((x) => x.ok).length;
  return { f, n, name: VR.wallName(f, n), slots, got, ready: got >= 2 && (n === 0 || slots[0].ok), wait: (L.re || 0) > s.t, fails: L.f || 0 };
}
export const wallsNow = (s) => { const R = s.vibe?.rpg; return !R ? [] : Object.keys(R.gxp).filter((f) => VR.FIELDS[f] && VR.atWall(R, f)).sort((a, b) => (R.focus === b) - (R.focus === a) || R.gxp[b] - R.gxp[a]); };
const chkP = (s, st, dc) => Math.max(0.05, Math.min(0.95, 0.5 + ((s.st?.[st] ?? 30) - dc) / 40));
function wallScene(s, f, I) {
  const G = VR.VB_G, n = I.n, X = n === 0 ? VR.VB_WALL[f] : VR.VB_WALL2[n], dc = G.wall.dc[I.got >= 3 ? 1 : 0] + n * G.wall.tier, F = (t) => t.replace(/\{F\}/g, FN(f));
  const st2 = n === 0 ? VR.VB_WALL[f].st : "sense", dcN = dc + (n === 0 ? G.wall.num0 : 0); // QA 12-15: 두·세 번째 벽 둘째 선택지는 '쓰는 사람 눈' = 감각 판정 · 첫 벽 숫자 선택지는 +15
  const ng = [`빨간 에러 줄이 하나 지워지면 둘이 생겼다. 자정 넘어 '${FN(f)} 임시' 브랜치를 하나 더 만들고 커밋 없이 껐다.`, /* 12-21 재미 손질: 벽마다 다른 실패 글(네 RPG 같은 뼈대였다) */
    `테스트는 다 통과했는데 사용자 화면에서만 깨진다. 재현이 안 된다는 말을 세 번 쓰고 지웠다.`,
    `내가 처음 만든 ${FN(f)} 구조를 남들이 그대로 쓴다. 새로 짜 보려다 결국 예전 코드를 다시 열었다.`][Math.min(2, n)];
  return { kind: "event", tag: "바이브코딩", title: `${FN(f)} · ${I.name}`, onChoose: "vb_wall", vbF: f, vbW: n, best: [chkP(s, st2, dc) > chkP(s, "num", dcN) ? 1 : 0], // QA(인별 1차): 효과 점수로 추천을 달면 '묵혀 둔다'가 추천이 된다 → 확률이 높은 판정 쪽
    text: `${F(X.x)}\n\n모아 둔 재료: ${I.slots.filter((y) => y.ok).map((y) => y.n).join(" · ")}`,
    choices: [
      { t: "로그를 처음부터 끝까지 읽는다", check: { stat: "num", dc: dcN }, ok: { text: F(X.okN), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } }, // QA 12-15: 선택지마다 성공 글을 따로
      { t: n === 0 ? VR.VB_WALL[f].stT : "만드는 사람 말고 쓰는 사람 눈으로 다시 본다", check: { stat: st2, dc }, ok: { text: F(X.ok), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } },
      { t: "이번 배포는 한 달 미룬다", eff: {}, text: "배포 버튼 대신 할 일 목록에 한 줄을 적었다. 다음 달엔 새 눈으로 로그를 볼 것이다." }, /* 12-21 재미 손질: '한 달 더 묵혀 둔다'(네 RPG 같은 말) */
    ] };
}
// 분야 공부·영상·모임의 분야: 고른 분야(열린 분야) → 간판 → 가장 많이 한 분야
const studyF = (s, arg) => { const R = s.vibe?.rpg; if (!R) return null; return VR.fieldOpen(R, arg) ? arg : R.focus || VR.topField(R) || null; };
function rpgStudy(s, arg) { const f = studyF(s, arg); if (!f) return []; const up = xpLines(s, f, VR.VB_G.xp.study), m = wallMat(s, f, "b"); return [`${FN(f)} 코드 뜯어보기`, ...up, ...(m ? [m] : [])]; }
function rpgMeet(s, r, arg) {
  const R = s.vibe.rpg, f = studyF(s, arg), n = VR.wallN(R, f), at = VR.atWall(R, f); R.mt = s.t; gainStat(s, "talk", 0.15);
  const up = xpLines(s, f, VR.VB_G.xp.meet + tx(s, "meetXp")), m = at ? wallMat(s, f, "r") : null;
  const msg = at && n === 0 ? `${VR.VB_WALL[f].rel} 자리에 끼었다. 그 사람들이 매일 겪는 걸 듣고 나니 ${FN(f)} 화면이 다르게 보였다.` : at && n === 2 ? "같은 일을 십 년 한 선배와 마주 앉았다. 서로 만든 걸 보여 주다 막차를 놓쳤다." : r.pick([`${FN(f)} 만드는 사람들 모임. 다들 코디한테 시키는 말버릇이 달랐다. 세 줄을 훔쳐 왔다.`, `발표 순서가 와서 지난달 납품 화면을 띄웠다. "그거 어떻게 했어요?" 질문이 다섯 개 나왔다.`, `옆자리 개발자가 내 프롬프트를 보더니 웃었다. "이건 이렇게 시키면 반으로 줄어요."`]);
  const h = s.t - (R.cbT ?? -99) >= VR.VB_CB.meetGap ? cbHint(s, (c) => c.f === f, "s") : null; if (h) R.cbT = s.t; // 묶음 4: 개발자 모임 힌트(여섯 달에 한 번, 스택을 알려 준다)
  return { lines: [`${FN(f)} 개발자 밋업`, ...up, ...(m ? [m] : []), ...(h ? [`옆자리 사람 이야기: 조합 힌트 '${h.n}' ${FN(f)} × ${VR.stackN(h.sk)} × ???`] : [])], msg };
}
// 기술 영상(행동력 없음, 달 2번). 화면·봇에서 부른다
export const videoLeft = (s) => { const R = s.vibe?.rpg; return !R ? 0 : VR.VB_G.per.video - (R.vd?.t === s.t ? R.vd.n : 0); };
export function watchVideo(s, f) {
  const R = s.vibe?.rpg; if (!VR.VB_RPG_ON || !R) return { ok: false, msg: "" }; if (videoLeft(s) <= 0) return { ok: false, msg: "이번 달 출시 회고 영상은 다 봤어요" };
  f = studyF(s, f); if (!f) return { ok: false, msg: "아직 해 본 분야가 없어요" };
  R.vd = R.vd?.t === s.t ? { t: s.t, n: R.vd.n + 1 } : { t: s.t, n: 1 };
  const L = xpLines(s, f, VR.VB_G.xp.video), m = wallMat(s, f, "b"); if (m) L.push(m);
  return { ok: true, msg: `${FN(f)} 출시 회고 영상 · ${L.join(" · ")}`, lines: L };
}
// 본업·취미 연결: 그 분야 경험치를 Lv2 문턱까지(이미 넘었으면 그대로)
function linkUp(s, f) { const R = s.vibe.rpg, need = VR.VB_G.xp.link - (R.gxp[f] || 0); if (!(need > 0)) return null; gxpAdd(s, f, need); return `Lv${VR.gLv(R, f)} ${VR.lvName(VR.gLv(R, f))}에서 시작`; }
// 달 마감: 본업·취미 연결 · 게임 개척 문 · 벽 장면(한 달에 하나) · 장인 출강·심사료
function rpgTick(s, r, notes, scenes) {
  const V = s.vibe, R = rpgOf(s, V), G = VR.VB_G;
  for (const f of VR.FIELD_KEYS) if (!R.cbL[f] && (R.gxp[f] || 0) > 0 && VR.gLv(R, f) >= VR.VB_CB.hintLv) { R.cbL[f] = 1; const h = cbHint(s, (c) => c.f === f, "w"); if (h) notes.push(`바이브코딩: ${FN(f)} Lv${VR.VB_CB.hintLv} · 조합 힌트 '${h.n}' ${FN(f)} × ??? × ${WHO[h.w].n}`); } // 묶음 4: 분야 Lv4마다 힌트 하나
  for (const o of [...V.offers, ...V.projects.filter((p) => !p.own)]) if (!o.ft) VR.tagObj(o, s.seed ?? 0); // QA 12-15: 꼬리표는 엔진이 붙인다(화면은 읽기만, 판 씨앗 해시라 난수 안 씀)
  const jf = VR.JOB_LINK[s.me?.job]; if (jf && !R.lk.job) { R.lk.job = 1; const L = linkUp(s, jf); if (L) notes.push(`바이브코딩: 본업(${D.JOBS[s.me.job]?.n || ""}) 덕분에 ${FN(jf)} ${L}`); }
  for (const h of s.hb?.joined || []) { const hf = VR.HOBBY_LINK[h]; if (hf && !R.lk["h_" + h]) { R.lk["h_" + h] = 1; const L = linkUp(s, hf); if (L) notes.push(`바이브코딩: ${D.HOBBIES[h]?.n || ""} 덕분에 ${FN(hf)} ${L}`); } }
  const busy = () => scenes.some((x) => x?.tag === "바이브코딩"); // QA 12-15: 그달 바이브 장면이 있으면 게임 문·벽은 다음 달로
  if (!R.po.game && V.lv >= 2 && s.t - (R.gq ?? -99) >= G.gameRe && !busy()) { // 보드게임 모임·코딩 스터디 취미, 또는 게임을 좋아하는 가까운 사람(호감 ${G.gameAff} 이상)
    const h = (s.hb?.joined || []).find((x) => VR.GAME_HOBBY.includes(x)), who = h ? null : Object.keys(s.rel || {}).find((id) => (s.rel[id]?.aff || 0) >= G.gameAff && !isGone(s, id) && s.rel[id].exT == null && (CHAR[id]?.likes || []).includes("게임")); // 세상을 떠난 사람·헤어진 사람은 빼고
    if (h || who) { R.gq = s.t; scenes.push(VR.gameScene(h ? `${D.HOBBIES[h]?.n || "모임"} 뒤풀이에서` : `${jo(CHAR[who].name, "과", "와")} 밥을 먹다가`)); } }
  if (!busy()) for (const f of wallsNow(s)) { const I = wallInfo(s, f); if (I && I.ready && !I.wait) { (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }).re = s.t + 1; scenes.push(wallScene(s, f, I)); break; } }
  treeTick(s, notes, scenes, busy); // 12-15 묶음 5: 포인트 재료·칭호·전직 장면
  lateTick(s, notes, scenes, busy); // 12-15 묶음 6: 10년 뒤(분야 섞기 알림 · 따라 하는 외주자 · 신분야 장면 · 첫 코드의 10년)
  if (s.cal === 11 && R.jY !== s.year) { const L = Object.keys(R.gxp).filter((f) => VR.FIELDS[f] && VR.gLv(R, f) >= 10); if (L.length) { R.jY = s.year; const fee = Math.round(G.judge * Math.min(2, L.length) * SYN.pi(s)); income(s, "바이브코딩 강의", fee); notes.push(`바이브코딩: ${L.slice(0, 2).map(FN).join("·")} 출강·심사를 맡았다 · +${won(fee)}`); log(s, `바이브코딩 출강·심사 ${won(fee)}`, "work"); } }
}
// ── 묶음 5: 전직형 스킬 트리 · 칭호 ──
// 공통 틀 tree.js(찍기·반쯤 찍힌 칸·효과 합) + 바이브 데이터 vb_tree.js. 상태는 s.vibe.rpg.tr(저장 v5).
// 포인트 = 보드 단계(첫 외주~솔로프리너, 1점씩) + 분야 벽 돌파(rpg.pt) + 업의 이해도 등급(견습~명인, 가장 높았던 등급) + 1·2차 전직(1점씩). 모두 다시 셀 수 있는 값이라 저장하지 않는다.
// 1차 전직: 2단계 '첫 외주' 해금 뒤 장면에서 주방향 하나. 2차 전직(운영판): 1차 전직 다음 달부터, 방향마다 다른 계기 + 어느 분야 Lv5(계기는 c2Due).
export function treeOn(s) { return rpgOn(s) && !!s.vibe.rpg.tr; }
export function treePts(s) {
  const V = s.vibe, R = V?.rpg, T = R?.tr; if (!T) return 0;
  return Math.min(4, Math.max(0, (V.lv || 1) - 1)) + (R.pt || 0) + (T.uh || 0) + (T.c1 ? 1 : 0) + (T.c2 ? 1 : 0);
}
export const treeFree = (s) => (treeOn(s) ? Math.max(0, treePts(s) - (s.vibe.rpg.tr.sp || 0)) : 0);
// 2차 계기: 방향마다 다르다(지금 상태·지난 앱 기록에서 다시 볼 수 있는 값만)
function c2Due(s, d) {
  const V = s.vibe, R = V.rpg, L = [...(V.apps || []), ...(V.appLog || [])], up = (x) => x.vd === "buzz" || x.vd === "hit";
  if (d === "out") return (V.delivered || 0) >= VT.VB_TREE.outDel; // 납품 outDel 건(12-15 대표 "추천대로 빼기": 하청 계약 계기는 뺌)
  if (d === "prod") return L.some(up); // 내 앱이 입소문 이상(역주행도 입소문이 된다)
  if (d === "auto") return (V.rets || []).length >= 3 || !!V.dom?.picks?.length; // 유지보수 3건 · 도메인을 골랐다
  if (d === "game") return L.some((x) => probF(x.prob) === "game" && up(x)); // 게임 앱이 입소문 이상 · 역주행
  return false;
}
function treeTick(s, notes, scenes, busy) {
  const V = s.vibe, R = V.rpg, T = R.tr; if (!T) return;
  const u = UND.score(s, "vibe"), un = Object.values(UND.TH).filter((x) => u >= x).length; if (un > (T.uh || 0)) T.uh = un;
  const nw = VT.titlesNow(s, V, R, T).filter((id) => T.tt[id] === undefined);
  if (nw.length) { for (const id of nw) T.tt[id] = s.t; if (!T.tm) T.ts = nw[nw.length - 1]; const nm = nw.map((id) => VT.titleName(id, R)); notes.push(`바이브코딩: 칭호 「${nm.join("」 「")}」`); log(s, `바이브코딩 칭호 「${nm.join("」 「")}」`, "work"); }
  if (busy() || (s.sceneQ || []).some((x) => x?.onChoose === "vb_cls")) return; // 그달 바이브 장면이 있으면 다음 달로
  const again = (q) => q < 0 || s.t - q >= 3; // 장면이 밀려 사라졌으면 석 달 뒤 다시
  if (!T.c1 && (V.lv || 1) >= 2 && again(T.q1)) { T.q1 = s.t; scenes.push(clsScene(s, 1)); return; }
  if (T.c1 && !T.c2 && s.t > T.c1.t && c2Due(s, T.c1.d) && VR.FIELD_KEYS.some((f) => VR.gLv(R, f) >= 5) && again(T.q2)) { T.q2 = s.t; scenes.push(clsScene(s, 2)); }
}
const dirLabel = (D) => (D.c1 === D.n || String(D.c1).includes(D.n) ? D.c1 : `${D.c1}(${D.n})`); /* 12-22 '인디 게임 개발자(인디 게임)' 겹침 */
function clsScene(s, n) {
  const R = s.vibe.rpg, T = R.tr, D = VT.VB_TREE.dirs;
  if (n === 1) {
    const rec = VT.recDir(R), order = [rec, ...VT.DIRS.filter((d) => d !== rec)];
    return { kind: "event", tag: "바이브코딩", title: "내 이름으로 받은 첫 외주" /* 12-22 설계 용어(1차 전직) 뺌 */, onChoose: "vb_cls", cls: 1, dirs: order, rec: 0, best: [0],
      text: `${VT.CLS_TXT.c1}\n\n견적서 맨 위에 적을 한 줄을 고른다. 고른 쪽이 스킬 트리의 기본 브랜치가 되고, 다른 쪽은 ${KN[VT.VB_TREE.sub] || VT.VB_TREE.sub} 칸까지만 끌어와 합칠 수 있다.`, /* 12-21 재미 손질: 바이브 말로 */
      choices: order.map((d) => ({ t: `${dirLabel(D[d])} · ${VT.CLS_TXT.pick[d]}`, eff: {}, text: `견적서 서명 위에 한 줄을 고쳐 적었다. '${D[d].c1}'.` })) };
  }
  const d = D[T.c1.d];
  return { kind: "event", tag: "바이브코딩", title: `메이저 업데이트 · ${d.c2}`, onChoose: "vb_cls", cls: 2, rec: 0, best: [0], /* 12-21 재미 손질: 제목·본문을 바이브 말로, 선택지 둘(효과는 같다) */
    text: `${VT.CLS_TXT.c2[T.c1.d]}\n\n'${d.c1}' 1.0을 접고 '${d.c2}' 2.0을 연다. 스킬 트리에 운영판이 열렸다. 1차판에서 쌓은 칸은 옮겨 심은 코드처럼 같은 자리에 반쯤 채워진 채 따라온다.`,
    choices: [{ t: "내 소개 사이트 첫 화면을 새로 쓴다", eff: {}, text: "내 소개 사이트 맨 위 소개 글을 새로 썼다." },
      { t: "지난 납품 목록을 '지금도 돌아가는 것' 위주로 다시 정리한다", eff: {}, text: "납품 목록 옆에 '지금도 돌아가는 중' 표시를 붙였다. 생각보다 많았다." }] };
}
const KN = ["영", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"]; // 칸 수를 글로(데이터 VB_TREE.sub 를 읽는다)
// 켠 채 전직 장면이 떠 있던 저장을 끈 채 불러오면 그 장면을 치운다(고르면 아무 일도 없어서, 묶음 5 QA)
function dropCls(s) { const no = (q) => ["vb_cls", "vb_late", "vb_wall", "vb_rpg"].includes(q?.onChoose); if (no(s.pending)) s.pending = null; for (const k of ["sceneQ", "sceneLater"]) if (Array.isArray(s[k]) && s[k].some(no)) s[k] = s[k].filter((q) => !no(q)); } // 묶음 6: 10년 뒤 장면도
function clsPick(s, i, sc) {
  const R = s.vibe?.rpg, T = R?.tr; if (!VR.VB_RPG_ON || !T) return []; const D = VT.VB_TREE.dirs;
  if (sc?.cls === 1) { if (T.c1) return []; const d = sc.dirs?.[i] || sc.dirs?.[0] || VT.recDir(R); TR.classUp1(VT.VB_TREE, T, d, s.t); log(s, `바이브코딩 1차 전직: ${dirLabel(D[d])}`, "work");
    const out = [`1차 전직: ${dirLabel(D[d])}`, "스킬 포인트 +1"]; if (d === "game" && !R.po.game) { R.po.game = 1; out.push("게임 의뢰도 받기 시작했다"); } return out; } // 인디 게임을 고르면 게임 분야를 개척한다
  if (sc?.cls === 2) { if (T.c2 || !T.c1) return []; const h = TR.classUp2(VT.VB_TREE, T, s.t), d = D[T.c1.d]; log(s, `바이브코딩 2차 전직: ${d.c2}`, "work"); return [`2차 전직: ${d.c2}`, "스킬 포인트 +1", ...(h.length ? [`반쯤 찍힌 칸 ${h.length}개`] : [])]; }
  return [];
}
// 화면에서 칸 찍기·주방향 바꾸기·칭호 고르기(행동력 없음)
export function treeTake(s, id) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 찍을 수 없어요" };
  const T = s.vibe.rpg.tr, h = TR.find(VT.VB_TREE, id), res = TR.take(VT.VB_TREE, T, id, treeFree(s));
  if (!res.ok) return { ok: false, msg: res.why === "pt" ? "스킬 포인트가 모자라요" : "지금은 찍을 수 없는 칸이에요" };
  return { ok: true, msg: `「${h.node.n}」 ${h.node.d}` };
}
export function treeDir(s, d) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 바꿀 수 없어요" }; const T = s.vibe.rpg.tr;
  const r = TR.setDir(VT.VB_TREE, T, d); if (!r) return { ok: false, msg: T.c2 ? "2차 전직 뒤에는 주방향을 바꾸지 않아요" : "그대로예요" };
  const D = VT.VB_TREE.dirs[d]; return { ok: true, msg: `주방향: ${dirLabel(D)}${r.back.length ? ` · 옛 주방향 칸 ${r.back.length}개를 되돌려 포인트 +${r.refund}` : ""}` };
}
export function treeTitle(s, id) { if (!treeOn(s)) return { ok: false, msg: "" }; const T = s.vibe.rpg.tr; if (id && T.tt[id] === undefined) return { ok: false, msg: "아직 없는 칭호예요" }; T.ts = id || null; T.tm = 1; return { ok: true, msg: id ? `칭호 띠: ${VT.titleName(id, s.vibe.rpg)}` : "칭호 띠를 내렸어요" }; }
// 화면용 묶음
export function treeView(s) {
  if (!treeOn(s)) return null; const T = s.vibe.rpg.tr;
  return { def: VT.VB_TREE, st: T, pts: treePts(s), free: treeFree(s), open: TR.open(VT.VB_TREE, T, treeFree(s)), sub: TR.subUsed(VT.VB_TREE, T) };
}
export const titleBand = (s) => { if (!treeOn(s)) return null; const T = s.vibe.rpg.tr, ids = Object.keys(T.tt || {}); if (!ids.length) return null; return { cur: T.ts && T.tt[T.ts] !== undefined ? T.ts : null, ids: ids.sort((a, b) => T.tt[a] - T.tt[b]), name: (id) => VT.titleName(id, s.vibe.rpg), how: VT.titleHow }; };
// ── 묶음 6: 10년 뒤(분야 섞기 · 신분야 · 첫 코드의 10년) ──
// 숫자는 vb_rpg.js VB_LATE. 상태는 s.vibe.rpg.lt(저장 v6). 조건이 맞는 달에 그때 생기고, 화면에 미리 알리지 않는다.
// 장면(신분야 · 첫 코드의 10년)은 그달 다른 바이브 장면이 없을 때만 띄운다(있으면 다음 달로).
const LT = () => VR.VB_LATE;
// 바이브를 시작한 달: 투잡 시작 기록, 없으면(예전 저장) 납품·앱 수만큼 거슬러 어림
function ltFill(s) { const V = s.vibe, L = V.rpg.lt; if (L.t0 != null) return; const t = s.sj?.tipT?.vibe; L.t0 = t != null && t <= s.t ? t : Math.max(0, s.t - (V.delivered || 0) - (V.appLog || []).length); }
export const ltAge = (s) => { const L = s.vibe?.rpg?.lt; return L && L.t0 != null ? s.t - L.t0 : -1; };
const lv7s = (R) => VR.FIELD_KEYS.filter((f) => VR.fieldOpen(R, f) && VR.gLv(R, f) >= LT().lv).sort((a, b) => (R.gxp[b] || 0) - (R.gxp[a] || 0));
// 분야 섞기가 생겼나: 바이브 10년 + 두 분야 Lv7
export function mixOpen(s) { if (!rpgOn(s)) return false; const R = s.vibe.rpg; return !!R.lt && ltAge(s) >= LT().age && lv7s(R).length >= 2; }
// 앱 기획에서 섞을 수 있는 분야: 문제 카드의 분야가 Lv7 이면 다른 Lv7 분야들(경험치 많은 차례)
export function mixOpts(s, pick) { if (!mixOpen(s) || !PROBS[pick?.prob]) return []; const L = lv7s(s.vibe.rpg), a = probF(pick.prob); return L.includes(a) ? L.filter((f) => f !== a) : []; }
const mixOk = (s, pick) => !!pick?.mx && mixOpts(s, pick).includes(pick.mx);
// 섞은 앱 출시 판정 뒤(방향을 틀어 문제 분야가 섞은 분야와 같아졌으면 섞은 앱이 아니다): 망하면 평판·이미지(석 달에 한 번까지), 대박이면 신분야 장면을 기다린다
function mixLaunch(s, A) {
  const V = s.vibe, R = V.rpg, L = R.lt, Z = LT(), a = probF(A.prob); L.mn = (L.mn || 0) + 1;
  if (A.vd === "flop" && s.t - (L.fl ?? -99) >= Z.flop.gap) {
    L.fl = s.t; V.rep = clamp(V.rep - Z.flop.rep, 0, 100); for (let k = 0; k < Z.flop.wob; k++) R.last.push(A.mx); if (R.last.length > VR.VB_RPG.recent) R.last.splice(0, R.last.length - VR.VB_RPG.recent);
    return `섞은 앱이 망했다. "이 개발자 원래 뭐 만들던 사람이에요?" · 개발 평판 −${Z.flop.rep} · 포트폴리오 이미지가 흔들렸다`;
  }
  if (A.vd === "hit" && !L.nf && !L.nq) { L.nq = { a, b: A.mx }; return `${FN(a)} × ${FN(A.mx)}. 이런 조합은 처음 본다는 말이 돌기 시작했다.`; }
  return null;
}
// 섞은 패키지 의뢰: 두 Lv7 분야 의뢰 중 일부(판 씨앗 해시라 난수 안 씀). 신분야 짝이면 더 자주 · 원조 단가
function pkOffer(s, o) {
  if (o.mx || !(o.price > 0) || !mixOpen(s)) return; const R = s.vibe.rpg, L = lv7s(R); if (!L.includes(o.f)) return;
  const bs = L.filter((f) => f !== o.f), sd = s.seed ?? 0, b = bs[Math.floor(VR.u01(`${sd}:${o.id}:pkb`) * bs.length) % bs.length], nf = R.lt.nf, own = VR.samePair(nf, o.f, b), Z = LT().pk;
  if (VR.u01(`${sd}:${o.id}:pk`) >= Z.p * (own ? VR.nfMul(nf, s.t) : 1)) return;
  o.mx = b; o.nm = `${o.nm} + ${FN(b)} 패키지`; o.price = Math.max(5, r5(o.price * Z.price * (own ? 1 + LT().pay : 1))); o.need = Math.max(o.need + 1, Math.round(o.need * Z.need)); o.due = Math.ceil(o.need / 1.2) + 2;
}
function pkDone(s, p, lines) {
  const L = s.vibe.rpg.lt; L.pk = (L.pk || 0) + 1; lines.push(...gxpAdd(s, p.mx, Math.round(VR.VB_RPG.xp.deliver / 2)));
  if (!L.nf && !L.nq && L.pk >= LT().born.pk) L.nq = { a: p.f, b: p.mx };
}
function lateTick(s, notes, scenes, busy) {
  const R = s.vibe.rpg, L = R.lt; if (!L) return; ltFill(s);
  if (!L.seen && mixOpen(s)) { L.seen = 1; notes.push("바이브코딩: 앱 기획 창에 '분야 섞기'가 생겼다. 두 Lv7 분야를 섞은 패키지 의뢰도 들어온다"); log(s, "바이브코딩: 분야 섞기", "work"); }
  if (L.nf && !L.nf.cpN && s.t >= L.nf.cp) { L.nf.cpN = 1; notes.push(`바이브코딩: '${L.nf.n}' 일을 하겠다는 외주자가 하나둘 늘었다`); }
  if (busy() || (s.sceneQ || []).some((x) => x?.onChoose === "vb_late")) return; // 그달 바이브 장면이 있으면 다음 달로
  if (L.nq && !L.nf && s.t - (L.nqT ?? -99) >= 3) { L.nqT = s.t; scenes.push(nfScene(s)); return; }
  const age = ltAge(s), y = Math.floor(age / 12);
  const m = Math.max(0, ...LT().ago.yrs.filter((k) => k <= y)); if (age >= LT().age && m > (L.ag || 0) && R.f0) { L.ag = m; scenes.push(agoScene(s, m)); } // 10·15·20년이 된 뒤 처음 맞는 한가한 달에 한 번(ag = 마지막으로 띄운 해)
}
function nfScene(s) {
  const q = s.vibe.rpg.lt.nq, nm = VR.nfNames(q.a, q.b);
  return { kind: "event", tag: "바이브코딩", title: "신분야 개척", onChoose: "vb_late", lt: "nf", names: nm, best: [], // 이름 고르기는 낫고 못한 게 없어 추천을 달지 않는다(봇은 첫 이름)
    text: `${FN(q.a)} × ${FN(q.b)}. 견적 문의에 처음 보는 말이 섞여 왔다. "그거 하시는 분 맞죠? 그런 일은 뭐라고 불러요?" 찾아봤다. 이 둘을 섞어서 일하는 사람은 아직 나 하나다.\n\n이름을 붙이면 그게 이 분야의 이름이 된다.`,
    choices: nm.map((n) => ({ t: `${jo(`'${n}'`, "이라고", "라고")} 부른다`, eff: {}, text: `내 소개 사이트 맨 위에 한 줄을 더했다. '${n}'.` })) };
}
function agoScene(s, y) {
  const R = s.vibe.rpg, P = VR.PILOT.find((x) => x.tag.split(".")[0] === R.f0) || VR.PILOT[0], sk = VR.stackFor(R.f0, `${s.seed ?? 0}:pilot`), old = !VR.skStar(R, sk), A = LT().ago;
  return { kind: "event", tag: "바이브코딩", title: `첫 코드의 ${y}년`, onChoose: "vb_late", lt: "ago", y, rec: 0, best: [0],
    text: `요가원 원장님에게서 연락이 왔다. "그 ${P.t} 아직 잘 써요. 회원들이 이제 그거 없으면 못 살아요." ${y}년 전 처음 만든 ${P.nm}. 아직 돌아간다.${old && VR.OLD_SAY[sk] ? ` 옆에 있던 원장님 조카가 화면을 보더니 웃었다. "${VR.OLD_SAY[sk]}"` : ""}`,
    choices: [
      { t: `리뉴얼을 맡는다 ⚡${A.ap}`, eff: {}, text: "그때 코드를 열었다. 주석마다 서툰 내가 있었다." },
      { t: "템플릿으로 공개한다", eff: {}, text: "개발 일지에 그때 코드를 정리해 올렸다." },
      { t: "그대로 둔다", eff: {}, text: "돌아가는 건 건드리지 않는다. 그날 밤은 오래 잤다." },
    ] };
}
function latePick(s, i, sc) {
  const V = s.vibe, L = V?.rpg?.lt; if (!VR.VB_RPG_ON || !L) return []; const out = [];
  if (sc?.lt === "nf") {
    if (L.nf || !L.nq) return []; const q = L.nq, n = sc.names?.[i] || sc.names?.[0] || VR.nfNames(q.a, q.b)[0], at = LT().cp.at;
    L.nf = { n, a: q.a, b: q.b, t: s.t, cp: s.t + VR.hashInt(`${s.seed ?? 0}:nfcp`, at[0], at[1]), cpN: 0 }; L.nq = null; log(s, `바이브코딩 신분야 개척: '${n}'`, "work");
    return [`신분야 '${n}' · 시장 ${Math.round(LT().mk.from * 100)}%에서 시작`, `${FN(q.a)} × ${FN(q.b)} 패키지 단가 +${Math.round(LT().pay * 100)}% · 섞은 앱 기획에 원조 점수`];
  }
  if (sc?.lt === "ago") {
    L.agN = (L.agN || 0) + 1; const A = LT().ago;
    if (i === 0) { s.ap = Math.max(0, (s.ap || 0) - A.ap); if (V.rets.length < maxRets(s)) { const fee = r5(A.ret * SYN.pi(s)); V.rets.push({ id: "R" + (++V.seq), nm: "요가원 페이지 리뉴얼", ind: "fit", fee, t: s.t }); out.push(`유지보수 계약 월 ${won(fee)}`); } else { V.rep = clamp(V.rep + 1, 0, 100); out.push("유지보수 칸이 다 차서 리뉴얼만 해 드렸다", "개발 평판 +1"); } }
    else if (i === 1) { V.rep = clamp(V.rep + A.rep, 0, 100); out.push(`개발 평판 +${A.rep}`, "\"이 템플릿으로 첫 외주 했어요\" 처음 보는 후배의 메일이 왔다"); }
    else { s.mental = clamp(s.mental + A.mental, 0, 100); out.push(`멘탈 +${A.mental}`); }
    return out;
  }
  return [];
}
export function nfRename(s, nm) {
  const L = s.vibe?.rpg?.lt; if (!rpgOn(s) || !L?.nf) return { ok: false, msg: "" };
  const v = String(nm || "").replace(/\s+/g, " ").trim(); if (v.length < 2 || v.length > LT().nmax) return { ok: false, msg: `이름은 2~${LT().nmax}자로 지어 주세요` };
  L.nf.n = v; return { ok: true, msg: `신분야 이름: '${v}'` };
}
// 화면용 묶음(섞기가 생기기 전에는 null)
export function lateView(s) {
  if (!rpgOn(s)) return null; const R = s.vibe.rpg, L = R.lt; if (!L || (!mixOpen(s) && !L.nf)) return null; const nf = L.nf;
  return { open: mixOpen(s), mn: L.mn || 0, pk: L.pk || 0, nf, mk: nf ? Math.round(VR.nfMarket(s.t - nf.t) * 100) : 0, cp: nf ? VR.nfCopy(nf, s.t) > 1 : false, vol: LT().vol, pay: Math.round(LT().pay * 100), nmax: LT().nmax };
}
export const _late = { mixLaunch, pkOffer, pkDone }; // 점검 도구(sim/vb/vb_rpg_check.mjs)만 쓴다
// 봇: 섞기가 생겼으면 문제 카드를 Lv7 분야로 맞추고 가장 많이 쌓은 다른 Lv7 분야와 섞는다(판 씨앗 해시, 난수 안 씀)
function mixBot(s, pick) {
  if (!pick || !LT().bot || !mixOpen(s) || VR.u01(`${s.seed ?? 0}:${s.t}:mxb`) >= LT().bot) return pick;
  const L7 = lv7s(s.vibe.rpg); let p = pick;
  if (!L7.includes(probF(p.prob))) { const k = planCards(s).prob.map((x) => x.k).find((x) => L7.includes(probF(x))); if (!k) return pick; p = { ...p, prob: k }; p.sk = bestSk(s, p); }
  const b = mixOpts(s, p)[0]; return b ? { ...p, mx: b } : pick;
}
function treeBot(s) {
  const T = s.vibe?.rpg?.tr; if (!T) return; const pref = VT.SUB_PREF[T.c1?.d] || [];
  for (let g = 0; g < 40; g++) { const id = TR.botPick(VT.VB_TREE, T, treeFree(s), pref); if (!id) break; TR.take(VT.VB_TREE, T, id, treeFree(s)); }
}
// ── 묶음 3: 붐 · 몰림 · 가격 붕괴 · 포트폴리오 이미지 ──
export const boomF = (s) => { const b = VR.boomNow(s.vibe?.rpg, s.t); return b && !b.rev ? b.f : null; };
// ── 묶음 4: 명조합 · 조합 도감 · 스택 카드 · 퀴즈 문제 카드 ──
const probF = (k) => (VR.PROB_TAG[k] || "app.rsv").split(".")[0]; // 문제 카드 → 분야
const quizOk = (s) => rpgOn(s) && VR.fieldOpen(s.vibe.rpg, "game"); // 퀴즈 카드: 게임을 개척한 판
export function bestSk(s, pick) { const f = probF(pick?.prob), L = VR.skCard(f); let b = L[0], bn = -1; for (const k of L) { const n = (VR.comboOf(f, k, pick?.who)?.n || 1) * 2 + (VR.WEB_STK.includes(k) === !!VR.VB_G.bot.web ? 1 : 0); if (n > bn) { b = k; bn = n; } } return b; } // 조합이 가장 잘 맞는 스택, 같으면 앱 장터 쪽(지금 규칙의 기본 출시. 측정 갈래 VB_G.bot.web=1 이면 웹 쪽)
// 조합 도감에 적기(셋이 맞은 첫 납품·출시). 지난 인생에서 찾은 조합이면 도감 줄 대신 별만
function cbFound(s, c, lines) {
  const R = s.vibe.rpg; if (R.cb[c.id] !== undefined) { lines.push(`명조합 '${c.n}' ★★`); return; } R.cb[c.id] = s.t;
  if (s.ng?.vbCb?.includes?.(c.id)) { lines.push(`명조합 '${c.n}' ★★ · 지난 인생에서 찾은 조합`); return; }
  log(s, `바이브코딩 명조합 ${jo(`'${c.n}'`, "을", "를")} 찾았다`, "work"); lines.push(`조합 도감: ${jo(`'${c.n}'`, "이", "가")} 적혔다(${FN(c.f)} × ${VR.stackN(c.sk)} × ${WHO[c.w].n})`);
}
function cbApp(s, A, lines) { const R = s.vibe.rpg, f = probF(A.prob), m = VR.comboOf(f, A.sk, A.who); if (A.prob === "quiz") R.cs.quiz++; if (!m) return; R.cs[m.n === 3 ? "n3" : "n2"]++; if (m.n === 3) cbFound(s, m.c, lines); }
function cbJob(s, p, lines) { const R = s.vibe.rpg; if (!p.f) return 0; const m = VR.comboOf(p.f, p.sk, VR.whoOfJob(p)); if (!m) return 0; R.cs[m.n === 3 ? "n3" : "n2"]++; if (m.n === 3) cbFound(s, m.c, lines); return VR.VB_CB.ret[m.n - 1] * (m.n === 3 && boomF(s) === p.f ? VR.VB_CB.boom : 1); }
// 힌트 하나: 조건에 맞고 아직 모르는(이번 판·지난 인생 모두) · 힌트도 없는 조합 중 목록 앞의 것(난수 없음). k: w 고객을 · s 스택을 알려 줌
function cbHint(s, pred, k) { const R = s.vibe.rpg, c = VR.VB_COMBOS.find((x) => pred(x) && !VR.comboKnown(R, s.ng, x.id) && R.cbH[x.id] === undefined); if (c) R.cbH[c.id] = k; return c || null; }
// 다음 회차로 넘길 조합 도감(지난 기록 + 이번 판). 끈 판·바이브를 안 한 판이면 null(기록을 그대로 둔다)
export function cbEndRec(s, prev) { if (!rpgOn(s)) return null; const A = new Set([...(Array.isArray(prev) ? prev : []), ...(s.ng?.vbCb || []), ...Object.keys(s.vibe.rpg.cb || {})]); return [...A].filter((id) => VR.VB_COMBO[id]).sort(); }
export function cbDex(s) { const R = s.vibe?.rpg; if (!R) return []; return VR.VB_COMBOS.map((c) => ({ c, here: R.cb?.[c.id] !== undefined, past: !!s.ng?.vbCb?.includes?.(c.id), h: R.cbH?.[c.id] || "" })); }
// 봇(sim/balance_bot.mjs vbPick 끝): 알거나 힌트를 받은 조합의 고객·문제가 이번 달 카드에 있으면 판·달 해시로 VB_G.bot.cb 만큼 그 조합을 견줘 보고(점수가 낫거나 같을 때만), 스택은 bestSk. 난수 안 씀
export function rpgPlan(s, pick) { return mixBot(s, rpgPlan0(s, pick)); } // 묶음 6: 조건이 맞으면 섞는다
function rpgPlan0(s, pick) {
  if (!rpgOn(s) || !pick) return pick; const R = s.vibe.rpg, C = planCards(s);
  const c = VR.VB_COMBOS.find((x) => (VR.comboKnown(R, s.ng, x.id) || R.cbH[x.id] !== undefined) && C.who.some((y) => y.k === x.w) && C.prob.some((y) => probF(y.k) === x.f));
  if (R.tr?.c1?.d === "game" && C.prob.some((y) => y.k === "quiz") && VR.u01(`${s.seed ?? 0}:${s.t}:gq`) < VR.VB_G.bot.gq) pick = { ...pick, prob: "quiz" }; // 묶음 5: 인디 게임 봇은 기획의 VB_G.bot.gq 만큼 퀴즈·미니게임(난수 안 씀)
  const p0 = { ...pick, sk: bestSk(s, pick) }; if (!c || VR.u01(`${s.seed ?? 0}:${s.t}:cbp`) >= VR.VB_G.bot.cb) return p0;
  const p1 = { ...pick, who: c.w, prob: C.prob.find((y) => probF(y.k) === c.f).k }; p1.sk = bestSk(s, p1);
  return planScore(s, p1).total >= planScore(s, p0).total ? p1 : p0; // 사람처럼 기획 창 점수(운 빼고)를 보고 조합 쪽이 낫거나 같을 때만 바꾼다(궁합을 버리고 조합만 쫓지 않게)
}
// 의뢰 만들 때: 꼬리표 · 붐 나이 · 단가 배율(Lv7 × 몰림 × 가격 붕괴)을 한 번에 곱해 5만 단위로 한 번만 반올림 · 몰림이면 경쟁 견적 곳 수 +
function rpgOffer(s, o, t = s.t, km = 1) {
  const R = s.vibe.rpg, M = VR.VB_BM; VR.tagObj(o, s.seed ?? 0); o.sk = VR.jobStack(o, `${s.seed ?? 0}:${o.id}:${o.nm}`); // 묶음 4: 그 분야·고객에 명조합이 있으면 그 스택도 후보(같은 해시 열쇠라 후보가 같으면 묶음 3과 같은 스택)
  const b = VR.boomNow(R, t); if (b && !b.rev && b.f === o.f) o.bmA = b.a; // QA 12-15: 보이는 달(t)의 붐 · 몰림 · 붕괴
  const cw = o.ch === "friend" ? 1 : VR.crowdOf(R, t, o.f);
  const m = VR.priceMul(R, t, o.f, o.ch); // 묶음 7: 식은 vb_rpg.js 한 곳(막 뜬 붐 단가 더함)
  if (o.price > 0 && (m !== 1 || km !== 1)) { o.p0 = km !== 1 ? Math.max(5, r5(o.price * km)) : o.price; o.price = Math.max(5, r5(o.price * km * m)); } // QA 12-15: 직접 영업 초반 배율(km)도 여기서 한 번에 반올림
  if (o.bid && cw > 1) o.bid += Math.round((cw - 1) * 2);
  pkOffer(s, o); // 12-15 묶음 6: 섞은 패키지
}
const rpgWinCut = (s, o) => { const R = s.vibe.rpg; return VR.VB_BM.win.crowd * (VR.crowdOf(R, s.t, o.f) - 1) + VR.imgPen(R, o.f) - tx(s, "win"); }; // 묶음 5: 트리 견적 칸은 몰림 깎기에서 뺀다
function boomTick(s, notes) {
  const R = s.vibe.rpg, M = VR.VB_BM, sd = s.seed ?? 0;
  if (R.bm && s.t >= R.bm.t0 + R.bm.n) { const X = VR.VB_BOOM[R.bm.k] || {}, e = R.bm.t0 + R.bm.n; R.bp = R.bm.k; R.bm = null; R.bq = s.t + 1 + VR.hashInt(`${sd}:bg:${R.bn}`, M.gap[0], M.gap[1]); // QA 12-15: 바이브를 쉬는 동안 끝난 붐은 돌아온 달에 마감(알림 한 번)
    if (!X.rev) { R.cr = { f: X.f, t1: e + M.crash.len }; notes.push(`바이브코딩: 쉬는 사이 ${X.n}이 식었다. ${FN(X.f)} 견적이 내려앉았다`); } else notes.push(`바이브코딩: 쉬는 사이 ${X.n}이 잠잠해졌다`); }
  const b = VR.boomNow(R, s.t);
  if (R.bq == null) R.bq = s.t + 1 + VR.hashInt(`${sd}:bq0`, M.first[0], M.first[1]);
  if (b && !b.rev && b.a === 2) notes.push(`바이브코딩: ${FN(b.f)} 일을 하겠다는 외주자가 몰려들었다. 견적마다 경쟁이 붙는다`); // 몰림은 일어난 달 마감에
  if (b && b.a === b.n - 1) { // 이번 달이 붐 마지막 달 → 끝났다고 적고, 붕괴는 다음 달부터
    R.bp = b.k; R.bm = null; R.bq = s.t + 1 + VR.hashInt(`${sd}:bg:${R.bn}`, M.gap[0], M.gap[1]);
    if (!b.rev) { R.cr = { f: b.f, t1: s.t + 1 + M.crash.len }; notes.push(`바이브코딩: ${b.nm}이 식었다. ${FN(b.f)} 견적이 내려앉았다`); log(s, `바이브코딩 ${b.nm}이 식었다`, "work"); }
    else notes.push(`바이브코딩: ${b.nm}이 잠잠해졌다`);
  } else if (!b && s.t + 1 >= R.bq) { // 붐은 달 마감에 생기고 다음 달이 나이 0
    const k = VR.boomPick(R, sd), B = VR.VB_BOOM[k]; R.bm = { k, t0: s.t + 1, n: VR.hashInt(`${sd}:bn:${R.bn}`, M.len[0], M.len[1]) }; R.bn = (R.bn || 0) + 1;
    notes.push(`바이브코딩 · ${B.n}: ${B.x}`); log(s, `바이브코딩 ${B.n}`, "work");
  }
}
// 만들기 1칸: Lv1~3 은 그 분야 일 속도 +2%/단계
const rpgU = (s, p, u) => { const R = s.vibe.rpg; if (!p.ft) VR.tagObj(p, s.seed ?? 0); return u * (1 + VR.VB_G.spd * (Math.min(VR.gLv(R, p.f), VR.VB_G.upTo) - 1)) * (VR.skStar(R, p.sk) ? 1 + VR.VB_BM.stk : 1); }; // 묶음 3: 손에 익은 스택 ★ +10%

// 의뢰 만들기
// dom: 도메인 시대(6년 차~)에만 쓴다. 키 = 그 도메인 건, null = 도메인 밖, 안 주면 손님 풀 비율대로 정한다
export function makeOffer(s, r, ch, dom, t = s.t, km = 1) { // t: 의뢰가 보이는 달(달 마감 문의는 s.t + 1) · km: 직접 영업 초반 배율(켠 판에서 분야 RPG 배율과 한 번에 반올림)
  const V = s.vibe, pi = SYN.pi(s);
  if (domOn(s) && dom === undefined) { const pk = V.dom.picks, a = domOutMul(s), b = pk.length * VB_CH.dom.lead; dom = pk.length && r.chance(b / Math.max(0.01, a + b)) ? r.pick(pk) : null; }
  if (!domOn(s) || !DOMS[dom]) dom = null;
  const ind = ch === "pkg" && V.niche ? V.niche : r.pick(IND_KEYS);
  let price, need;
  if (ch === "friend") { price = r.pick([0, 20, 30, 40]); need = r.int(2, 3); }
  else if (ch === "market") { price = r.range(50, 90) * (V.lv >= 3 ? 1.25 : 1) * marketMul(s); need = r.int(3, 4); }
  else if (ch === "post") { price = r.range(100, 220); need = r.int(5, 7); }
  else { price = r.range(200, 400); need = Math.max(5, r.int(6, 9) - Math.min(2, Math.floor((V.cases[ind] || 0) / 4))); }
  price = r5(price * D.sideK("vibe", V.lv) * pi * (1 + V.rep / 400) * mod(s, "vbPrice", 1) * ((SYN.on(s, "vb_uc") || SYN.on(s, "vb_space")) && ch !== "pkg" ? 1.1 : 1));
  if (dom) price = r5(price * domPriceMul(s, dom));
  if (price > 0 && CV.curveOn("vibe")) price = Math.max(5, r5(price * CV.heat(s, "vibe"))); /* 12-17 하락형: 시작 뒤 첫 1년 반은 할 줄 아는 사람이 적어 값이 높고, 만드는 사람이 늘며 내려간다 */
  if (compOn("a") && (ch === "post" || ch === "pkg")) price = r5(price * Math.max(VB_COMP_K.a.cutLo, 1 - VB_COMP_K.a.cut * compYr(s))); // 12-01 4차 시안 a: 경쟁이 단가를 누른다(재능마켓은 marketMul 이 따로 누른다)
  if (price > 0) price += r5(need * VB_APP.ai.work * pi); // 12-01 견적서에 AI 사용료(만들기 한 칸 1만)를 얹는다
  const bid = compOn("a") && ch !== "friend" ? Math.round(VB_COMP_K.a.n0 + VB_COMP_K.a.nYr * compYr(s) + r.int(0, 2)) : 0;
  const o = { id: "O" + (++V.seq), ch, ind, ...(bid ? { bid } : {}), nm: VR.VB_RPG_ON && V.rpg ? rpgName(V.rpg, r, ind, dom, t) : dom ? `${DOMS[dom].n} ${r.pick(DOMS[dom].jobs)}` : `${INDS[ind].n} ${r.pick(INDS[ind].jobs)}`, price, need, due: Math.ceil(need / 1.2) + 2, exp: 2, ...(dom ? { dom } : {}) };
  if (VR.VB_RPG_ON && V.rpg) rpgOffer(s, o, t, km); // 12-15 분야 RPG: 분야·기능·스택 꼬리표 · Lv7 단가 · 묶음 3 붐·몰림·가격 붕괴
  V.offers.push(o); if (V.offers.length > 5) V.offers.shift();
  return o;
}
// 의뢰 맡기(보드 버튼, 행동력 없음): 착수금 30%
export function take(s, id) {
  const V = s.vibe, o = V.offers.find((x) => x.id === id); if (!o) return { ok: false, msg: "의뢰가 없어요" };
  if (V.projects.filter((p) => !p.own).length >= maxProj(s)) return { ok: false, msg: `동시에 ${maxProj(s)}건까지예요. 하나 끝내고 받으세요` };
  if (o.bid) { const w = winP(s, o); if (!R(s).chance(w)) { V.offers = V.offers.filter((x) => x !== o); V.bidLost = (V.bidLost || 0) + 1; return { ok: false, lost: true, msg: `견적에서 밀렸다. ${o.nm}: 경쟁 견적 ${o.bid}곳 중 더 싸게 부른 곳으로 갔다(따낼 확률 ${Math.round(w * 100)}%)` }; } V.bidWon = (V.bidWon || 0) + 1; } // 12-01 4차 시안 a
  const fee = CH[o.ch].fee, dep = Math.round(o.price * 0.3);
  const p = { ...o, done: 0, dep, mood: 0, spec: false, vague: false, creep: 0 }; delete p.exp;
  V.projects.push(p); V.offers = V.offers.filter((x) => x !== o);
  if (dep) { income(s, "바이브코딩 외주", dep); if (fee) expense(s, "바이브코딩 수수료", Math.round(dep * fee)); }
  return { ok: true, msg: `${p.nm} 수주!${dep ? ` 착수금 ${won(dep)}` : " (파일럿, 대신 후기를 받기로)"}` };
}
export function drop(s, id) { const V = s.vibe; V.offers = V.offers.filter((x) => x.id !== id); return { ok: true, msg: "정중히 거절했다" }; }
export const freeOk = (s) => (s.vibe?.m || 0) <= VB_APP.ai.trial; // 12-01 코디 무료 티어는 처음 3달 체험판만
export function setTool(s, t) { const V = s.vibe; V.tool = clamp(t | 0, 0, 2); if (V.tool === 0 && !freeOk(s)) { V.tool = 1; return { ok: false, msg: `무료 체험은 처음 ${VB_APP.ai.trial}달뿐이에요. 기본 구독(월 ${won(toolCost(s))})이 최소예요` }; } return { ok: true, msg: `${TOOL[V.tool].n}로 바꿨다(월 ${won(toolCost(s))})` }; }
// 구독료: setAppPrice(s, id, v). 예전 꼴 setAppPrice(s, v) 는 대표 앱
export function setAppPrice(s, id, v) {
  if (v === undefined && typeof id === "number") { v = id; id = null; }
  const A = appOf(s, id); if (!A) return { ok: false, msg: "앱이 없어요" };
  if (PAYS[A.pay]?.fixP) return { ok: false, msg: "광고형 앱은 값을 받지 않아요" };
  A.price = clamp(Math.round(v * 10) / 10, 1, appPriceMax(s, A)); return { ok: true, msg: `${A.nm}: ${A.pay === "once" ? "구매가" : "월"} ${A.price}만` };
}
export function canStartApp(s) {
  const V = s.vibe; if (V.lv < 3) return "Lv3 리테이너 보유자부터";
  if (appBuilding(s)) return "만드는 중인 앱이 있어요. 하나씩 만들어요";
  if (liveApps(s).length >= maxApps(s)) return `운영 중인 앱이 ${liveApps(s).length}개예요(지금 단계 최대 ${maxApps(s)}개). 하나 접거나 팔고 만드세요`;
  return null;
}
// 내 앱 만들기 시작(Lv3~): pick = { who, prob, pay }. 운은 여기서 굴려 기획에 남긴다(출시 때 판정)
export function startApp(s, pick) {
  const V = s.vibe, no = canStartApp(s); if (no) return { ok: false, msg: no };
  if (!pick || !WHO[pick.who] || !PROBS[pick.prob] || !PAYS[pick.pay]) { const c = planCards(s), rr = R(s); pick = { who: WHO[pick?.who] ? pick.who : (c.who.find((x) => x.life) || rr.pick(c.who)).k, prob: PROBS[pick?.prob] ? pick.prob : rr.pick(c.prob).k, pay: PAYS[pick?.pay] ? pick.pay : "sub" }; } // 예전 호출(startApp(s)): 인생 카드 · 무작위 문제 · 월 구독
  if (rpgOn(s) && !VR.skCard(probF(pick.prob)).includes(pick.sk)) pick = { ...pick, sk: bestSk(s, pick) }; // 12-15 묶음 4: 스택을 안 골랐으면(예전 호출·봇) 조합이 가장 잘 맞는 것, 같으면 첫 카드
  if (BM.on()) { pick = { ...pick, ch: BM.CH[pick.ch] ? pick.ch : (rpgOn(s) && VR.WEB_STK.includes(pick.sk) ? "web" : "store"), pr: BM.PR[pick.pr] ? pick.pr : "log" }; if (pick.ch === "store" && rpgOn(s) && VR.WEB_STK.includes(pick.sk)) pick.ch = "web"; } /* 12-20 BM: 예전 호출·봇은 장터 · 개발 일지. 웹·노코드 스택은 장터에 못 올린다 */
  const sc = planScore(s, pick, R(s)), w = WHO[pick.who];
  const mx = mixOk(s, pick); if (mx) s.vibe.rpg.lt.mxN++; // 12-15 묶음 6: 섞은 앱 기획
  const plan = { who: pick.who, prob: pick.prob, pay: pick.pay, total: sc.total, parts: sc.parts, hint: sc.hint, ...(rpgOn(s) ? { sk: pick.sk } : {}), ...(mx ? { mx: pick.mx } : {}), ...(BM.on() ? { ch: pick.ch, pr: pick.pr } : {}), ...(BM2.on() && BM2.cleanName(pick.nm) ? { nm: BM2.cleanName(pick.nm) } : {}) }; /* 12-21 묶음 B: 출시 전 이름 */
  V.projects.push({ id: "P" + (++V.seq), own: "app", ind: w.ind || "biz", nm: plan.nm ? `내 앱: '${plan.nm}'` : `내 앱: ${w.n}용 ${PROBS[pick.prob].n} 앱`, need: sc.need, done: 0, price: 0, plan, ...(w.dom ? { dom: w.dom } : {}) });
  V.appMade = (V.appMade || 0) + 1;
  return { ok: true, msg: `기획 점수 ${sc.total}. 만들기 ${sc.need}칸, '코디로 만들기'로 완성해요`, plan };
}
// 앱 끝내기(공통): 문 닫기·팔기
function endApp(s, A, st) { const V = s.vibe; A.st = st; A.t1 = s.t; A.hold = 0; logApp(s, A); V.apps = V.apps.filter((x) => x !== A); if (!liveApps(s).length) V.bigFree = 0; }
export function closeApp(s, id) {
  const V = s.vibe, A = appOf(s, id); if (!A || !liveApps(s).includes(A)) return { ok: false, msg: "앱이 없어요" };
  const pv = V.projects.find((p) => p.own === "app" && p.piv === A.id); if (pv) V.projects = V.projects.filter((p) => p !== pv);
  endApp(s, A, "closed"); V.closed++;
  log(s, `바이브코딩: '${A.nm}' 서비스 종료(${A.users ? `마지막 사용자 ${A.users}명` : "남은 사용자 없음"})`, "work");
  return { ok: true, msg: `'${A.nm}' 서버를 내렸다. 사용자 ${A.users}명에게 종료 안내 메일을 보냈다.` };
}
// 12-21 묶음 B: BM 한 칸 바꾸기(어디에 올리나 · 어떻게 돈을 받나), 1년에 한 번
export function appChange(s, id, kind, v) {
  const A = appOf(s, id); if (!A) return { ok: false, msg: "앱이 없어요" };
  const x = BM2.change(s, A, kind, v, { pi: SYN.pi(s), PAYS, webOnly: rpgOn(s) && VR.WEB_STK.includes(A.sk), expense: (val, n) => expense(s, `바이브코딩 ${n || "채널 비용"}`, val) });
  if (x.ok) { log(s, `바이브코딩: ${x.msg}`, "work"); logApp(s, A); }
  return x;
}
export const appChangeOk = (s, A) => BM2.chgOk(s, A);
// 지금 값에 팔기(월 순이익 × 12). 인수 제안(e11)은 × 20
export function sellApp(s, id, k = VB_APP.sell) {
  const V = s.vibe, A = appOf(s, id); if (!A || !onAir(A)) return { ok: false, msg: "팔 수 있는 앱이 없어요" };
  if (A.st === "flop" || (A.users || 0) < 10) return { ok: false, msg: "사용자가 너무 적어 사려는 곳이 없어요" };
  const amt = appValue(s, A, k);
  s.cash += amt; addMoney(s, "inc", "바이브코딩 앱 매각", amt); V.sold++; V.soldAmt += amt; A.soldAmt = amt;
  const pv = V.projects.find((p) => p.own === "app" && p.piv === A.id); if (pv) V.projects = V.projects.filter((p) => p !== pv);
  endApp(s, A, "sold");
  log(s, `바이브코딩: '${A.nm}' 매각 ${won(amt)}`, "work");
  return { ok: true, msg: `'${A.nm}' 매각. 대금 +${won(amt)}`, amt };
}

// 납품
function deliver(s, r, p, lines) {
  const V = s.vibe;
  V.projects = V.projects.filter((x) => x !== p);
  if (p.own === "auto") {
    V.tech = clamp(V.tech + 6, 0, 100);
    if (employed(s)) { s.co.perf = clamp((s.co.perf || 50) + 4, 0, 100); V.coRisk = 1; }
    V.projects.push({ id: "P" + (++V.seq), own: "site", ind: "shop", nm: "내 소개 사이트(포트폴리오)", need: 3, done: 0, price: 0 });
    lines.push("사내 자동화 완성: 매주 3시간 아꼈다", "다음: 내 소개 사이트");
    if (VR.VB_RPG_ON && V.rpg) rpgDone(s, { id: p.id, nm: p.nm, f: "auto", ft: "auto.report", sk: "sheet" }, VR.VB_RPG.xp.own, lines, false); // 12-15 분야 RPG: 업무 자동화 첫 경험
    return;
  }
  if (p.own === "site") { V.site = true; V.rep = clamp(V.rep + 5, 0, 100); lines.push("내 소개 사이트 오픈!", "지인·동네 의뢰가 늘어요"); if (VR.VB_RPG_ON && V.rpg) rpgDone(s, { id: p.id, nm: p.nm, f: "web", ft: "web.home", sk: "web" }, VR.VB_RPG.xp.own, lines, false); return; }
  if (p.own === "app") {
    if (p.piv) { // 방향 틀기 끝: 문제를 바꿔 다시 판정
      const A = (V.apps || []).find((x) => x.id === p.piv); if (!A) return;
      A.prob = p.plan.prob; A.ai = !!PROBS[A.prob].ai; A.sc = p.plan.total; if (!A.nmU) A.nm = appName(s, A.who, A.prob); A.pv = 0;
      if (VR.VB_RPG_ON && V.rpg) { const t = VR.PROB_TAG[A.prob] || "app.rsv"; rpgDone(s, { id: A.id, nm: A.nm, f: t.split(".")[0], ft: t, sk: VR.stackFor(t.split(".")[0], `${s.seed}:${A.id}`) }, VR.VB_RPG.xp.pivot, lines, false); } // 12-15 분야 RPG: 방향 틀기
      V.ask = { k: "launch", id: A.id }; lines.push(`방향 튼 앱 '${A.nm}' 다시 출시`); return;
    }
    const A = newApp(s, p.plan || oldPlan(p));
    if (VR.VB_RPG_ON && V.rpg) { const t = VR.PROB_TAG[A.prob] || "app.rsv"; rpgDone(s, { id: A.id, nm: A.nm, f: t.split(".")[0], ft: t, sk: A.sk || VR.stackFor(t.split(".")[0], `${s.seed}:${A.id}`) }, VR.VB_RPG.xp.launch, lines); cbApp(s, A, lines); if (A.mx) lines.push(...gxpAdd(s, A.mx, Math.round(VR.VB_RPG.xp.launch / 2))); } // 12-15 분야 RPG: 내 앱 출시(문제 카드로 분야) · 묶음 4 스택 카드·명조합
    if (VR.VB_RPG_ON && V.rpg && VR.WEB_STK.includes(A.sk) && (!BM.on() || !A.ch || A.ch === "web")) { A.web = true; V.rpg.cs.web++; V.ask = { k: "launch", id: A.id }; lines.push(`'${A.nm}' 완성! ${VR.stackN(A.sk)}로 만들어 웹에 바로 올렸다(심사 없음)`); return; } // 12-15 묶음 4: 웹·노코드는 처음부터 웹 출시(지금 웹 출시 규칙 그대로: 한도 ×0.85)
    if (!BM.reviewed(A)) { V.ask = { k: "launch", id: A.id }; lines.push(`'${A.nm}' 완성! ${BM.CH[A.ch].n}에 올렸다`); return; } /* 12-20 BM: 장터가 아니면 심사가 없다 */
    if (r.chance(Math.max(0, (V.storeCg || (V.appLog || []).length ? VB_APP.reject2 : VB_F30.store.rejectP) + tx(s, "rej")))) { A.hold = 99; V.ask = { k: "store", id: A.id }; lines.push(`내 앱 '${A.nm}' 완성! 그런데 앱 장터 심사에서 거절됐다`); return; }
    V.ask = { k: "launch", id: A.id }; lines.push(`앱 장터 심사 통과! '${A.nm}' 출시`); return;
  }
  // 11-26 납품 오류 판정(한 건에 한 번): 기술 이해가 높고 요구사항 정의서가 있으면 덜 난다
  if (!p.redo) {
    const E = VB_CH.err, tq = clamp(V.tech / 100, 0, 1);
    const failP = Math.min(0.12, Math.max(0.01, E.fail * (1.3 - 0.6 * tq) - (p.spec ? 0.01 : 0)) * Kt(s));
    const redoP = Math.min(0.4, clamp(E.redoHi - (E.redoHi - E.redoLo) * (0.7 * tq + (p.spec ? 0.3 : 0)) + (p.vague ? 0.03 : 0), E.redoLo, E.redoHi) * Kt(s)) * undRedo(s) * redoTr(s); // 11-28 이해도 전문: 재작업 확률 ×0.9
    const x = r.range(0, 1);
    if (x < failP) {
      V.fails = (V.fails || 0) + 1; V.rep = clamp(V.rep - E.failRep, 0, 100);
      if (p.dep) expense(s, "바이브코딩 환불", p.dep);
      lines.push(`${p.nm} 납품 실패: 실서버에서 돌지 않았다`, `${p.dep ? `착수금 ${won(p.dep)} 환불 · ` : ""}개발 평판 −${E.failRep}`);
      if (VR.VB_RPG_ON && V.rpg) rpgDone(s, p, VR.VB_RPG.xp.fail, lines, false); // 12-15 분야 RPG: 실패에서도 배운다
      return;
    }
    if (x < failP + redoP) {
      const add = Math.max(1, Math.round(p.need * E.redoNeed));
      p.redo = 1; p.lock = 1; p.need = Math.round((p.need + add) * 10) / 10; p.due = (p.due ?? 0) + 1; V.redos = (V.redos || 0) + 1;
      V.projects.push(p);
      lines.push(`${p.nm} 검수에서 오류: 재작업 +${add}칸`, `다음 달부터 다시 만든다 · 잔금은 ${Math.round(E.redoPay * 100)}%만`);
      return;
    }
  }
  const fee = CH[p.ch].fee, rest = Math.round(Math.max(0, p.price - p.dep) * (p.redo ? VB_CH.err.redoPay : 1));
  if (rest) { income(s, "바이브코딩 외주", rest); if (fee) expense(s, "바이브코딩 수수료", Math.round(rest * fee)); }
  V.delivered++; V.refs++; V.cases[p.ind] = (V.cases[p.ind] || 0) + 1;
  const onTime = p.due >= 0;
  V.rep = clamp(V.rep + (p.redo ? Math.min(VB_CH.err.redoRep, onTime ? 4 : 1) : onTime ? 4 : 1) + (p.logo ? 4 : 0) + (onTime && !p.redo ? tx(s, "onTime") : 0), 0, 100);
  if (p.dom && domAdd(s, p.dom, VB_CH.dom.deliver) > 0) lines.push(`${DOMS[p.dom].n} 이해도 +${VB_CH.dom.deliver}`);
  V.as += 1; // 무상 AS 30일
  lines.push(`${p.nm} 납품${rest ? ` · 잔금 ${won(rest)}` : ""}`, p.redo ? "재작업 끝에 납품(후기 ★★★)" : onTime ? "후기 ★★★★★" : "늦었지만 납품");
  if (VR.VB_RPG_ON && V.rpg) rpgDone(s, p, p.redo ? VR.VB_RPG.xp.redo : Math.round((VR.VB_RPG.xp.deliver + (onTime ? VR.VB_RPG.xp.onTime : 0)) * (p.bmA != null ? VR.VB_BM.bxp : 1)), lines); // 12-15 분야 RPG: 분야·기능·스택 세기
  if (p.mx && !p.redo && rpgOn(s)) pkDone(s, p, lines); // 12-15 묶음 6: 섞은 패키지 납품
  const cbR = VR.VB_RPG_ON && V.rpg ? cbJob(s, p, lines) + tx(s, "ret") : 0; // 12-15 묶음 4: 명조합이면 유지보수가 붙을 확률 +(끈 판은 0)
  // 도메인 시대: 유지보수는 내 도메인 건에서만 제대로 이어지고, 월 유지보수비도 이해도를 따라간다
  const era = domOn(s), pd = era && p.dom && V.dom.picks.includes(p.dom) ? p.dom : null;
  if (V.lv >= 2 && p.price > 0 && V.rets.length < maxRets(s) && (!pd || V.rets.filter((t) => t.dom === pd).length < retDomMax(s, pd)) && r.chance((0.35 + (onTime ? 0.1 : 0)) * (era && !pd ? VB_CH.x.retOut : 1) + cbR)) {
    const base = r5((V.lv >= 4 ? r.range(35, 60) : V.lv >= 3 ? r.range(25, 45) : r.range(20, 35)) * SYN.pi(s) * (1 + tx(s, "retFee")));
    const fee2 = pd ? r5(base * domPriceMul(s, pd)) : base;
    V.rets.push({ id: "R" + (++V.seq), nm: p.nm, ind: p.ind, fee: fee2, t: s.t, ...(pd ? { dom: pd, base, rt: s.t } : {}) });
    lines.push(`유지보수 계약 월 ${won(fee2)}${pd && fee2 < base ? ` (이해도가 차면 재계약 때 ${won(base)}까지)` : ""}`);
  }
}

// ───────── 이벤트(기획 데이터 15개 + AI 요금 폭탄 + 겸직·현장 고생 4개) ─────────
function evPool(s) {
  const V = s.vibe, A = topApp(s), AL = A?.st === "live", emp = employed(s), np = newestPaid(V), pi = SYN.pi(s); // 12-01 앱 공방: 앱 사건은 사용자가 가장 많은 앱(장터에 오른 것)
  const mo = Math.max(10, Math.round(A ? mrr(s, A) + (A.onceM || 0) - appServer(s, A) - appAiCall(s, A) : 0)), bill = r5(25 * pi);
  return [
    // 초반
    { id: "e02", ph: "early", ok: V.lv <= 2 && V.site, once: 1, onChoose: "vb_ev", t: "요가원 원장님", x: "동네 요가원 원장님이 수업 예약 페이지가 있으면 좋겠다고 한다. 지금은 메신저로 하나하나 받는다고. 첫 레퍼런스 기회다.",
      c: [{ t: "무료로 만들고 후기·로고 사용 동의를 받는다", eff: {}, text: "\"정말요? 회원들한테 자랑할게요!\" 포트폴리오 첫 줄이 생겼다." },
        { t: "30만 원 견적을 낸다", check: { stat: "talk", dc: 50 }, ok: { text: "\"그 정도면 하죠.\" 첫 유료 의뢰다.", eff: {} }, ng: { text: "\"생각해 볼게요.\" 원장님은 다시 메신저로 예약을 받는다.", eff: { mental: -2 } } }] },
    { id: "e03", ph: "early", ok: V.lv <= 2 && V.m >= 1 && freeOk(s), once: 1, t: "구독료 네 줄", x: "코딩 도구, 개발 환경, DB, 배포 서비스. 무료 티어만으로는 부업이 안 된다는 걸 깨달았다. 카드 명세서에 달러가 찍힌다.",
      c: [{ t: "필수 도구 두 개만 유료로 쓴다 (월 5만)", eff: { vb_tool: 1 }, text: "코디가 빨라졌다. 하루 한도에 걸려 멈추는 일이 없어졌다." },
        { t: "무료로 버틴다", eff: { vb_tool: 0 }, text: "돈은 아꼈다. 대신 저녁마다 '오늘 한도 초과' 문구를 본다." }] },
    { id: "e04", ph: "early", ok: !!np && np.done <= np.need / 2, once: 1, t: "'예약 시스템 만들어 주세요'", x: `의뢰서는 한 줄이었다. "${np?.nm || "예약 시스템"} 하나 만들어 주세요." 손님 취소는? 노쇼는? 관리자는 몇 명? 아무것도 정해진 게 없다.`,
      c: [{ t: "요구사항 정의서를 먼저 같이 쓴다", eff: { hp: -4, stat: { write: 0.8 }, vb_spec: 1 }, text: "두 시간 통화로 정의서 한 장. 나중에 이 종이가 나를 살린다." },
        { t: "일단 만들고 보여 준다", eff: { vb_spec: -1 }, text: "빨리 시작했다. \"이거 말고요\"가 몇 번 나올지는 아무도 모른다." }] },
    // 중반
    { id: "e05", ph: "mid", ok: V.delivered >= 1 && V.rets.length < maxRets(s), onChoose: "vb_ev", t: "무상 AS의 늪", x: "납품한 지 석 달, 고객이 또 연락했다. 버튼 색 바꾸고, 쿠폰 기능 넣고, 하는 김에 앱도요. 계약서엔 무상 AS 30일이라고 쓰여 있다.",
      c: [{ t: `월 ${won(r5(30 * pi))} 유지보수 계약을 제안한다`, check: { stat: "talk", dc: 45 }, ok: { text: "\"그게 맞죠.\" 매달 들어오는 돈이 생겼다.", eff: {} }, ng: { text: "\"그 정도는 서비스 아닌가요?\" 반값에 합의했다.", eff: { mental: -2 } } },
        { t: "관계를 위해 그냥 해 준다", eff: { hp: -8, mental: -3 }, text: "고맙다는 말과 함께 다음 요청 목록이 왔다." }] },
    { id: "e06", ph: "mid", ok: V.delivered >= 2 || !!A, t: "AI가 DB를 지웠다", x: "코디가 '스키마를 정리하겠습니다'라고 했고, 엔터를 눌렀다. 잘 돌던 서비스의 회원 데이터가 통째로 사라졌다." + (emp ? " 오후 3시, 회사 회의 중이다." : ""),
      c: [{ t: "백업으로 복구하고 스테이징 서버를 만든다", check: { stat: "num", dc: clamp(75 - V.tech, 20, 75) }, ok: { text: "어젯밤 백업이 있었다. 복구 40분. 서버 크레딧을 충전해 스테이징 서버를 따로 띄웠다. 이제 실서버에 바로 명령하지 않는다.", eff: { hp: -8, vb_tech: 5, eye: emp ? 2 : 0, item: "vb_cloud" } }, ng: { text: "백업이 일주일 전 것이었다. 일주일 치 예약이 사라졌다.", eff: { hp: -8, vb_rep: -6, mental: -6 } } },
        { t: "고객에게 사실대로 알리고 같이 복구한다", eff: { vb_rep: -8, mental: -8, vb_tech: 3 }, text: "\"솔직하게 말해 줘서 고마워요. 근데 다음엔…\" 등에 식은땀이 흘렀다." }] },
    { id: "e07", ph: "mid", ok: V.lv >= 2, t: "해외 팀의 반값 견적", x: "재능마켓 입찰에 들어갔더니 해외 팀이 내 견적의 40% 가격을 써냈다. 포트폴리오도 화려하다. 고객이 가격을 맞춰 줄 수 있냐고 묻는다.",
      c: [{ t: "실시간 소통·국내 규정 이해·보안 문서를 앞세운다", check: { stat: "talk", dc: 50 }, ok: { text: "\"밤에도 메신저 답이 오는 게 크네요.\" 제값에 계약했다.", eff: { vb_rep: 2, stat: { mkt: 0.8 }, vb_offer: "market" } }, ng: { text: "\"고민해 볼게요.\" 일주일 뒤 해외 팀과 계약했다는 소식.", eff: { mental: -3 } } },
        { t: "가격을 깎아 맞춘다", eff: { vb_cut: 0.6, vb_rep: 1 }, text: "계약은 했다. 시급은 계산하지 않기로 했다." }] },
    { id: "e08", ph: "mid", ok: V.lv >= 2 && V.delivered >= 2, once: 1, onChoose: "vb_ev", t: V.lv >= 3 ? "개발 일지가 터졌다" : "후기 글이 터졌다", x: `${V.lv >= 3 ? `'${emp ? "퇴근 후 2시간 만에" : "2시간 만에"} 만든 학원 출결 앱' 글이` : "납품받은 학원 원장이 올린 출결 앱 후기가"} 커뮤니티 인기글에 올랐다. 하룻밤 사이 문의 DM이 11개 왔다.`, /* 12-05 개발 일지는 3단계에 열린다: 2단계에서는 손님 후기로 */
      c: [{ t: "학원 전용 패키지를 바로 만든다", eff: { stat: { mkt: 1 }, item: "vb_mon" }, text: "같은 앱을 학원마다 고쳐 쓰는 구조. 모니터를 하나 더 들여 두 화면을 나란히 띄웠다. 업종 전문가의 시작이다." },
        { t: "문의마다 맞춤 견적을 낸다", eff: { hp: -6 }, text: "열한 통 답장을 쓰다 새벽 2시. 그래도 세 건이 남았다." }] },
    { id: "e09", ph: "mid", ok: AL || V.rets.length >= 1, t: "API 정책 변경", x: `새벽 1시, 서비스가 멈췄다는 알림이 왔다. 연동한 외부 서비스가 인증 방식을 바꿨다. ${AL ? `'${A.nm}' 사용자 ${Math.max(5, Math.round(A.users / 3))}명이 결제 중이었다.` : "고객 가게 예약이 막혔다."}`,
      c: [{ t: "새벽에 일어나 패치한다", eff: { hp: -12, eye: emp ? 3 : 0, vb_rep: 2 }, text: emp ? "새벽 4시에 고쳤다. 다음 날 회의 때 눈이 감겼다." : "새벽 4시에 고쳤다. 다음 날 낮에 눈이 감겼다." },
        { t: emp ? "아침에 출근 전 고친다" : "아침에 일어나서 고친다", eff: { vb_users: -0.06, vb_rep: -2 }, text: "잠은 잤다. 아침에 '결제 안 돼요' 문의가 쌓여 있었다." }] },
    { id: "x1", ph: "mid", ok: emp && (V.lv >= 2 || V.coRisk), t: "사내 코드 유출 오해", x: "보안팀에서 메일이 왔다. 내 PC에서 외부 AI 서비스로 코드가 올라간 기록이 있다고. 점심시간에 개인 프로젝트를 잠깐 열었을 뿐인데.",
      c: [{ t: "업무 코드와 무관하다는 자료를 정리해 낸다", check: { stat: "num", dc: 45 }, ok: { text: "\"확인했습니다. 다만 회사 PC에선 쓰지 마세요.\" 경고로 끝났다.", eff: { eye: 3, mental: -2 } }, ng: { text: "설명이 꼬였다. 팀장 면담까지 갔다.", eff: { eye: 10, mental: -6 } } },
        { t: "회사 PC에선 다시는 안 연다고 사과한다", eff: { eye: 5, mental: -3 }, text: "조용히 끝났다. 팀장의 눈빛이 한동안 달랐다." }] },
    // 11-23: x2 '회의 중 진동'(파티룸 이야기와 같은 틀)·x4 '열네 번째 수정 요청'(범위 싸움 장면과 같은 사건)을 바이브코딩 고유 골치로 바꿨다
    { id: "x5", ph: "mid", ok: !!np && np.price > 0 && np.done >= np.need / 2, onChoose: "vb_ev", t: "잠수 탄 의뢰인", x: `${np?.nm || "외주"} 중간 시안을 보낸 지 3주. 메신저의 '1'이 사라지지 않는다. 받은 건 착수금 ${won(np?.dep || 0)}뿐이고 잔금 ${won(Math.max(0, (np?.price || 0) - (np?.dep || 0)))}이 남았다. 사장님 가게 계정에는 어제도 새 글이 올라왔다.`,
      c: [{ t: "중도금을 받기 전엔 작업을 멈춘다고 알린다", check: { stat: "talk", dc: 50 }, ok: { text: "\"아, 정신이 없어서요!\" 다음 날 중도금이 들어왔다.", eff: {} }, ng: { text: "'읽음'은 떴다. 답은 없다. 후기에 뭐라고 쓸지 걱정된다.", eff: { vb_rep: -3, mental: -3 } } },
        { t: "믿고 끝까지 만들어 둔다", eff: { hp: -4 }, text: "한 달 뒤 답이 왔다. \"출장이 길었어요. 그런데 그사이 메뉴가 바뀌어서…\"" },
        { t: "착수금만 받고 정리한다", eff: { mental: 2 }, text: "만든 데까지 압축해 보내고 계약 종료 메일을 썼다. 작업 칸이 하나 비었다." }] },
    { id: "x6", ph: "mid", ok: V.delivered >= 1, t: "\"저도 AI로 고쳐 봤거든요\"", x: "납품한 가게 사장님 전화다. \"저도 AI한테 시켜서 좀 고쳐 봤거든요? 근데 결제 버튼이 없어졌어요.\" 관리자 계정으로 들어가 화면을 통째로 덮어쓴 모양이다. \"원래 좀 불안했던 거 아니에요?\"",
      c: [{ t: "말없이 복구하고 사장님 계정 권한을 줄여 둔다", eff: { hp: -5, vb_rep: 2 }, text: "백업으로 되돌리고 사장님 계정은 글·사진만 고치게 바꿨다. 사장님은 끝까지 자기 탓인 줄 몰랐다." },
        { t: "복구는 유상이라고 말한다", check: { stat: "talk", dc: 50 }, ok: { text: "\"…제가 건드린 건 맞죠.\" 복구비가 들어왔다.", eff: { vb_extra: r5(15 * pi) } }, ng: { text: "\"만든 사람이 책임져야죠.\" 전화가 끊겼다.", eff: { vb_rep: -3, mental: -3 } } },
        { t: "직접 고친 부분은 보증 밖이라고 선을 긋는다", eff: { vb_rep: -2, mental: 2 }, text: "계약서의 '임의 수정 시 보증 제외' 줄을 캡처해 보냈다. 사장님은 다른 개발자를 알아본다고 했다." }] },
    // 후반
    { id: "e10", ph: "late", ok: V.lv >= 3 && !canStartApp(s) && emp, once: 1, onChoose: "vb_ev", t: "나를 위한 SaaS", x: "회사에서 매주 3시간씩 하던 보고서 정리를 자동화 툴로 만들어 쓰고 있다. 같은 팀 선배가 이거 돈 주고 쓰고 싶다고 한다.",
      c: [{ t: "회사 데이터는 빼고 월 2만 원 구독 서비스로 출시한다", eff: { stat: { num: 0.8 }, eye: 4 }, text: "다른 회사 사람들도 쓸 수 있게 처음부터 다시 만들었다. 선배가 첫 결제자다." },
        { t: "회사 자산 문제가 될까 봐 혼자만 쓴다", eff: { mental: -1 }, text: "안전하다. 가끔 아깝다." }] },
    { id: "e11", ph: "late", ok: AL && A.users >= 100, onChoose: "vb_ev", t: "인수 제안 메일", x: `사용자 ${A?.users || 0}명인 내 앱 '${A?.nm || ""}'에 인수 제안이 왔다. 월 순이익의 ${offerK(s)}배, 약 ${won(mo * offerK(s))}을 주겠다고 한다. 실사 자료를 보내 달라고 한다.`,
      c: [{ t: "매각하고 목돈을 쥔다", eff: {}, text: "계약서에 서명했다. 서버 알림이 더는 오지 않는다." },
        { t: "더 키우겠다며 거절한다", eff: { hp: -3, mental: 2 }, text: "\"생각 바뀌면 연락 주세요.\" 메일함에 그대로 남겨 뒀다." }] },
    { id: "e12", ph: "late", ok: V.lv >= 4 || V.rep >= 55, t: "기업 출강 요청", x: "한 중견기업 교육팀이 '비개발자 바이브코딩 1일 워크숍'을 부탁했다. 강사료는 하루 150만 원." + (emp ? " 평일이라 연차를 써야 한다." : ""),
      c: [{ t: emp ? "연차를 쓰고 출강한다" : "바로 수락한다", eff: { vb_lecture: r5(150 * pi), stat: { talk: 1 }, eye: emp ? 6 : 0, hp: -6 }, text: "\"코디한테 이렇게 말하면 돼요.\" 마흔 명이 동시에 고개를 끄덕였다." },
        { t: "주말 온라인 강의로 역제안한다", check: { stat: "talk", dc: 55 }, ok: { text: emp ? "\"좋아요, 토요일로 하죠.\" 회사는 모른다." : "\"좋아요, 토요일로 하죠.\" 달력에 동그라미를 쳤다.", eff: { vb_lecture: r5(80 * pi), hp: -4 } }, ng: { text: "\"평일이 아니면 어렵네요.\" 다른 강사로 정해졌다.", eff: {} } }] },
    { id: "x3", ph: "late", ok: emp && V.lv >= 3, once: 1, t: "겸직 현황 조사", x: "인사팀이 '겸직 현황 조사' 양식을 돌렸다. 영리 활동이 있으면 적으라고 한다. 사업자등록증이 서랍에 있다.",
      c: [{ t: "외주 활동을 정직하게 적고 허가를 받는다", eff: { eye: 4, vb_ok: 1 }, text: "\"업무 시간·회사 자산만 안 쓰면 됩니다.\" 오히려 마음이 편해졌다." },
        { t: "빈칸으로 낸다", eff: { vb_hide: 1 }, text: "아무 일도 없었다. 아직은." }] },
    // 위기
    { id: "e13", ph: "crisis", ok: V.delivered >= 3, t: "보안 구멍", x: "고객 쇼핑몰의 관리자 페이지 주소가 검색에 노출됐다. 로그인 없이 주문 목록이 보인다. 코디에게 '보안 신경 써 줘'라고만 했던 게 떠오른다.",
      c: [{ t: "즉시 닫고 고객에게 알린 뒤 보안 점검을 공부한다", eff: { vb_rep: -5, vb_tech: 10, mental: -4, hp: -4 }, text: "사과 메일, 점검표, 주말 공부. 다시는 '알아서 해 줘'라고 하지 않는다." },
        { t: "조용히 고치고 넘어간다", eff: { vb_bomb: 1 }, text: "아무도 모르는 것 같다. 같다." }] },
    { id: "e14", ph: "crisis", ok: AL && A.users >= 15, t: "약관 위반으로 키 차단", x: "자동화 봇으로 돌리던 앱의 API 키가 하루아침에 차단됐다. 외부 서비스 이용 약관 위반이라고 한다. 구독자들의 환불 요청이 쌓인다.",
      c: [{ t: `전액 환불하고 합법적 구조로 다시 만든다 (환불 ${won(Math.round(mrr(s, A) * 0.6))})`, eff: { vb_cost: Math.round(mrr(s, A) * 0.6), vb_users: -0.15, vb_tech: 4 }, text: "한 달 매출이 사라졌다. 남은 사용자들은 \"믿고 쓴다\"고 했다." },
        { t: "새 키를 만들어 몰래 다시 돌린다", eff: { vb_ban: 1 }, text: "다시 돌아간다. 언제 또 막힐지 모른다." }] },
    { id: "e15", ph: "crisis", ok: AL && A.users >= 30 && !(V.bigFree > 0), onChoose: "vb_ev", t: "거대 플랫폼의 무료 기능", x: "내 앱과 똑같은 기능을 대형 플랫폼이 무료로 출시했다. 이번 달 해지율이 12%를 찍었다.",
      c: [{ t: `${WHO[A?.who]?.n || "한 업종"} 쪽으로 특화해 깊게 판다`, eff: { stat: { sense: 0.8 } }, text: "업종 사장님들만 아는 기능을 넣었다. 잠깐 줄었다가 다시 늘 것이다." },
        { t: "가격을 절반으로 내린다", eff: {}, text: "이탈은 멈췄다. 남는 돈도 같이 멈췄다." }] },
    // 11-23: e16 '도구 갈아타기'는 '코디가 새 버전이 됐다'(modelScene)와 같은 사건이라 뺐다
    { id: "e17", ph: "crisis", ok: V.lv >= 2 && V.tool >= 1, t: "AI 요금 폭탄", x: `아침에 메일이 와 있다. "이번 달 사용량이 한도를 넘었습니다." 어젯밤 코디에게 '테스트 통과할 때까지 고쳐 줘'라고 시키고 잤다. 코디는 밤새 같은 오류를 고치고 또 고쳤다. 추가 요금 ${won(bill)}.`,
      c: [{ t: `그냥 낸다 (−${won(bill)})`, eff: { vb_cost: bill, mental: -2 }, text: "결제 버튼을 눌렀다. 유지보수 한 달 치가 통째로 코디 밥값이 됐다." },
        { t: "고객센터에 사정을 적어 보낸다", check: { stat: "write", dc: 50 }, ok: { text: "\"이번 한 번만 조정해 드립니다.\" 절반이 깎였다.", eff: { vb_cost: Math.round(bill / 2) } }, ng: { text: "자동 답장이 왔다. \"사용량 관리는 고객 책임입니다.\"", eff: { vb_cost: bill, mental: -3 } } },
        { t: `내고, 기록을 뒤져 어디서 샜는지 찾는다 (−${won(bill)})`, eff: { vb_cost: bill, hp: -5, vb_tech: 5 }, text: "같은 오류를 412번 고치고 있었다. 사용량 한도와 '세 번 실패하면 멈춰' 규칙을 걸었다." }] },
  ];
}
function vbEvent(s, r, force) {
  const V = s.vibe, pool = evPool(s).filter((e) => e.ok);
  let e = force ? pool.find((x) => x.id === force) : null;
  if (!e) {
    const ph = V.lv <= 1 ? ["early"] : V.lv === 2 ? ["early", "mid", "crisis"] : ["mid", "late", "crisis"];
    const cand = pool.filter((x) => ph.includes(x.ph) && !(x.once && V.seen.includes(x.id)));
    const fresh = cand.filter((x) => !V.seen.includes(x.id));
    const L = fresh.length ? fresh : cand.filter((x) => s.t - (V.seenT[x.id] ?? -99) >= 18);
    if (!L.length) return null;
    e = r.pick(L);
  }
  if (!V.seen.includes(e.id)) V.seen.push(e.id); V.seenT[e.id] = s.t;
  s._vbEv = { id: e.id, ...(topApp(s) ? { app: topApp(s).id } : {}) };
  return { kind: "event", tag: "바이브코딩", title: e.t, text: e.x, choices: e.c, ...(e.onChoose ? { onChoose: e.onChoose } : {}) };
}
// ───────── 11-22 특이 요소 장면 ─────────
function scopeScene(s, p) {
  s._vbScope = { id: p.id };
  return { kind: "event", tag: "바이브코딩", title: "\"이것도 원래 포함 아니에요?\"", onChoose: "vb_scope",
    text: `${p.nm} 수정 요청이 ${p.creep}번째다. 이번엔 회원 등급제와 정산 화면. 사장님은 처음부터 말한 거라고 한다. 계약서에는 '예약 기능 일체'라고만 적혀 있다.`,
    choices: [
      { t: "그냥 해 준다(관계가 먼저)", eff: {}, text: "\"역시 믿고 맡기길 잘했어요.\" 작업 목록이 두 줄 늘었다." },
      { t: "범위 밖은 추가 견적이라고 말한다", check: { stat: "talk", dc: 50 }, ok: { text: "\"아, 그건 따로 맞죠.\" 추가 견적서에 도장을 받았다.", eff: {} }, ng: { text: "\"이 정도는 해 주는 거 아닌가요?\" 목소리가 차가워졌다.", eff: { mental: -3 } } },
      { t: "계약서 범위까지만 하고 마무리한다", eff: {}, text: "정중하게 선을 그었다. 납품일이 당겨졌다. 후기는 별 셋일 것 같다." },
    ] };
}
function modelScene(s) {
  const V = s.vibe, n = Math.max(1, V.rets.length + liveApps(s).length); s._vbModel = { n };
  return { kind: "event", tag: "바이브코딩", title: "코디가 새 버전이 됐다", onChoose: "vb_model",
    text: `코딩 AI 코디가 대규모 업데이트를 했다. 새 버전은 더 똑똑하다는데, 어제까지 돌던 코드를 다시 고치게 하자 엉뚱하게 다시 짠다. 관리하는 서비스 ${n}곳이 한꺼번에 흔들린다.`,
    choices: [
      { t: "주말을 갈아 넣어 전부 새 버전에 맞춘다", eff: { hp: -10 }, text: "토·일 이틀을 갈아 넣었다. 월요일, 새 버전이 확실히 빠르다." },
      { t: "예전 버전에 묶어 두고 급한 곳만 막는다", eff: { hp: -3 }, text: "일단 돌아간다. 언젠가 갚아야 할 숙제가 쌓였다." },
      { t: `고객에게 유상 업그레이드를 제안한다 (곳당 ${won(Math.round(VB_F30.model.pay * SYN.pi(s)))})`, check: { stat: "talk", dc: 50 }, ok: { text: "\"보안 때문이라면 해야죠.\" 견적서가 하나씩 돌아왔다.", eff: { hp: -6 } }, ng: { text: "\"고장 난 걸 고치는데 돈을 내라고요?\"", eff: { hp: -6, mental: -3 } } },
    ] };
}
// ───────── 12-01 앱 공방 장면 ─────────
// 장면에는 대상 앱 id 를 싣는다(sc.vbId, s._vbX = { id }). 선택지마다 key 를 달아 번호가 바뀌어도 같은 뜻으로 읽는다
const xScene = (s, A, sc) => { s._vbX = { id: A.id }; return { kind: "event", tag: "바이브코딩", vbId: A.id, ...sc }; };
function newApp(s, plan) {
  const V = s.vibe, w = WHO[plan.who] || WHO.biz; V.apps = V.apps || [];
  const A = { id: "A" + (++V.appN), nm: plan.nm || appName(s, plan.who, plan.prob), ...(plan.nm ? { nmU: 1 } : {}), who: plan.who, prob: plan.prob, pay: plan.pay, ai: !!PROBS[plan.prob]?.ai, st: "live", vd: null, users: 0, price: 2, buzz: 10, clW: 0, clN: 0, t0: s.t, best: 0, sc: plan.total, ind: w.ind || "biz", focus: false, ...(w.dom ? { dom: w.dom } : {}), ...(plan.sk && rpgOn(s) ? { sk: plan.sk } : {}), ...(plan.mx && rpgOn(s) ? { mx: plan.mx } : {}), ...(BM.on() && BM.CH[plan.ch] ? { ch: plan.ch, pr: plan.pr, ...(plan.ch === "web" ? { web: true } : {}) } : {}) };
  V.apps.push(A); return A;
}
// 예전 저장에서 만들던 앱(기획 없음): 보통 기획으로
function oldPlan(p) { const who = WHO[p.dom] ? p.dom : WHO[p.ind] ? p.ind : "biz"; return { who, prob: p.ind === "biz" ? "report" : p.dom ? "crm" : "rsv", pay: "sub", total: VB_APP.mid, parts: [] }; }
// 출시 판정: 기획 점수(운 포함)로 굴린다
function launch(s, r, A) {
  const V = s.vibe, C = VB_APP, vd = rollVd(r, A.sc ?? C.mid);
  A.vd = vd; A.st = vd === "flop" ? "flop" : "live"; A.hold = 0; A.users = r.int(C.u0[vd][0], C.u0[vd][1]); A.buzz = C.buzz0[vd]; A.best = Math.max(A.best || 0, A.users); A.lt = s.t; if (!A.piv) A.t0 = s.t;
  if (vd === "hit") { A.srvQ = 1; V.hits = (V.hits || 0) + 1; }
  const bmL = BM.atLaunch(s, r, A, { pi: SYN.pi(s), domU: (d) => (d && domOn(s) && V.dom.picks.includes(d) ? domU(s, d) : 0), otherJobs: Math.max(0, (s.sj?.active || []).filter((j) => j !== "vibe").length), expense: (v, n) => expense(s, `바이브코딩 ${n || "광고비"}`, v) }); /* 12-20 BM: 어떻게 알릴까 · 어디에 올려 */
  logApp(s, A);
  log(s, `바이브코딩: '${A.nm}' 출시 · ${VD[vd]}`, "work");
  const mn = A.mx && rpgOn(s) && probF(A.prob) !== A.mx ? mixLaunch(s, A) : null, sc = launchScene(s, A); if (bmL) sc.text += `\n\n${bmL}`; if (mn) sc.text += `\n\n${mn}`; return sc; // 12-15 묶음 6: 섞은 앱
}
function launchScene(s, A) {
  const n = A.users, X = {
    hit: ["대박이 터졌다", `${jo(`'${A.nm}'`, "이", "가")} ${BM.on() && A.ch ? BM.where(A) : A.web ? "검색 첫 줄에 떴다" : "앱 장터 1위에 올랐다"}. 누가 커뮤니티에 "${WHO[A.who]?.n || "사장님"}들 이거 꼭 쓰세요"라고 올렸고, 하룻밤 사이 가입자가 ${n}명. 알림이 멈추지 않는다. 서버 그래프가 벽처럼 솟았다.`],
    buzz: ["입소문이 돈다", `'${A.nm}' 출시 첫 주, 모르는 사람들이 서로 링크를 돌린다. 사용자 ${n}명. "이거 누가 만들었어요?" 문의가 온다.`],
    meh: ["조용한 출시", `'${A.nm}' 출시. 사용자 ${n}명. 쓰는 사람은 쓴다. 서버비 정도는 나올 것 같다.`],
    flop: ["쪽박", `'${A.nm}' 출시 한 달. 사용자 ${n}명. 그중 절반은 내 가족이다. ${BM.on() && A.ch ? BM.flopW(A) : A.web ? "공유한 링크는 단톡방 두 곳에서 멈췄다." : "앱 장터 검색 첫 페이지에 이름이 없다."}`],
  }[A.vd];
  return xScene(s, A, { title: X[0], text: X[1], onChoose: "vb_launch", vd: A.vd, ...(A.vd === "hit" ? { cine: "vb_hit" } : {}),
    choices: [
      { t: "출시기를 개발 일지에 올린다", eff: {}, text: A.vd === "flop" ? "망한 이야기도 글이 된다. 댓글이 위로를 건넸다." : employed(s) ? "\"퇴근 후 만든 앱 출시기\" 글에 댓글이 달린다." : "\"혼자 만든 앱 출시기\" 글에 댓글이 달린다.", key: "post" },
      { t: "조용히 숫자를 지켜본다", eff: {}, text: A.vd === "hit" ? "새로고침을 할 때마다 숫자가 바뀐다. 잠이 오지 않는다." : "그래프를 한참 보다 노트북을 덮었다.", key: "watch" },
    ] });
}
function flopScene(s, A) {
  const canPiv = !A.piv && !appBuilding(s);
  return xScene(s, A, { title: "쪽박 앱, 어떻게 할까", onChoose: "vb_flop",
    text: `'${A.nm}' 사용자는 ${A.users}명. 서버비가 매출보다 크다. 사용자 인터뷰를 해 보니 다들 다른 데서 불편하다고 한다.${canPiv ? " 문제를 하나 바꿔 다시 낼 수도 있다." : ""}`,
    choices: [
      { t: "접는다", eff: {}, text: "서버를 내렸다. 배운 건 남았다.", key: "close" },
      ...(canPiv ? [{ t: `방향을 튼다 (문제 하나를 바꿔 만들기 ${pivNeed(s)}칸, 다시 판정)`, eff: {}, text: "인터뷰 메모를 다시 읽었다. 진짜 불편한 건 따로 있었다.", key: "piv" }] : []),
      { t: "그냥 둔다", eff: {}, text: "켜 두면 언젠가 누가 찾아 줄지도 모른다.", key: "keep" },
    ] });
}
function serverScene(s, A) {
  const cost = r5((VB_APP.srv.cost + Math.floor((A.users || 0) / 100) * 10) * SYN.pi(s));
  return xScene(s, A, { title: "서버가 터졌다", onChoose: "vb_server", cost,
    text: `새벽 2시, '${A.nm}' 접속이 끊겼다는 알림이 쏟아진다. 사용자 ${A.users}명이 한꺼번에 몰렸다. 무료 서버 한도는 진작 넘었다. "결제했는데 안 들어가져요" 문의가 쌓인다.`,
    choices: [
      { t: `서버를 늘린다 (−${won(cost)})`, eff: { hp: -4 }, text: "카드를 긁고 서버를 세 배로 늘렸다. 아침에는 다시 돌아갔다.", key: "add" },
      { t: `대기 명단을 건다 (${VB_APP.srv.wait}달 가입 절반)`, eff: { hp: -2 }, text: "\"순서대로 초대해 드려요.\" 기다리는 줄이 오히려 화제가 됐다.", key: "wait" },
      { t: "그냥 버틴다", eff: { mental: -3 }, text: "사흘 동안 느리게 돌았다. 떠난 사람이 많다.", key: "hold" },
    ] });
}
function cloneScene(s, A) {
  const n = A.clN || 1, pr = A.price, B = VB_COMP_K.b, ad = !!PAYS[A.pay]?.fixP, v = appValue(s, A); s._vbClone = 1;
  return xScene(s, A, { title: n === 1 ? "똑같은 앱이 나왔다" : `비슷한 앱이 또 나왔다 (${n}번째)`, onChoose: "vb_clone",
    text: `${n === 1 ? `누가 링크를 보냈다. "이거 ${jo(`'${A.nm}'`, "이랑", "랑")} 똑같던데요? 훨씬 싸고." 화면 배치까지 닮았다. 만드는 데 일주일이면 되는 시대다.` : `앱 장터에 ${jo(`'${A.nm}'`, "과", "와")} 비슷한 앱이 ${n}개째다. 다들 코딩 AI로 만든다.`} 지금 사용자 ${A.users}명${ad ? "" : `, ${A.pay === "once" ? "구매가" : "구독료 월"} ${pr}만`}.`,
    choices: [
      { t: ad ? "광고를 줄여 맞선다 (광고 수익 ↓)" : `값을 ${B.cut}만 내려 맞선다 (${pr}만 → ${Math.max(1, Math.round((pr - B.cut) * 10) / 10)}만)`, eff: {}, text: "가격표를 고쳤다. 남는 돈은 줄었지만 떠나려던 사람 몇이 남았다.", key: "cut" },
      { t: "기능 업데이트로 앞선다 (다음 달 행동력 −2)", eff: { hp: -4 }, text: "따라 하기 어려운 기능 두 개를 붙였다. 주말이 사라졌다.", key: "upd" },
      ...((A.users || 0) >= 10 ? [{ t: `지금 값에 판다 (+${won(v)})`, eff: {}, text: "비슷한 앱을 운영하는 회사가 사겠다고 했다. 사용자 명단과 코드를 넘겼다.", key: "sell" }] : []),
      { t: "신경 쓰지 않는다", eff: {}, text: "설마 다 넘어가겠어.", key: "ignore" },
    ] });
}
function aiPriceScene(s) {
  const V = s.vibe, c = appCost(s), up = Math.round(c.total * (VB_APP.ai.hike - 1)); s._vbX = { id: null };
  return { kind: "event", tag: "바이브코딩", title: "코디 요금 30% 인상", onChoose: "vb_aiprice",
    text: `메일 제목: '요금제 개편 안내'. 다음 달부터 코디 요금이 30% 오른다. 지금 AI 비용이 월 ${won(c.total)}이니 ${won(up)}쯤 더 나간다. 다른 코딩 AI도 있지만 코드 습관이 다르다.${liveApps(s).length ? ` 운영 중인 앱 ${liveApps(s).length}개가 코디로 돌아간다.` : ""}`,
    choices: [
      { t: "다른 모델로 갈아탄다 (재작업 위험)", eff: { hp: -4 }, text: "주말에 설정을 옮겼다. 돌아가긴 하는데 군데군데 낯설다.", key: "swap" },
      { t: "그냥 낸다", eff: {}, text: "결제 카드를 바꾸지 않기로 했다. 코디가 제일 손에 익었다.", key: "pay" },
      ...(liveApps(s).some((A) => onAir(A) && !PAYS[A.pay]?.fixP) ? [{ t: "앱 가격을 올려 메운다 (값 +0.5만, 사용자 −5%)", eff: {}, text: "공지에 '서비스 품질 유지를 위해'라고 썼다. 몇 명은 떠났다.", key: "raise" }] : []),
    ] };
}
// 만들기 끝에 생긴 장면 요청(V.ask: 심사 거절 · 출시 판정)을 장면으로
function askScene(s, r) { const V = s.vibe, q = V.ask; V.ask = null; if (!q) return null; const A = (V.apps || []).find((x) => x.id === q.id); if (!A) return null; return q.k === "store" ? storeScene(s, A) : launch(s, r, A); }
const pickKey = (sc, i) => sc?.choices?.[i]?.key;
const scApp = (s, sc) => { const id = sc?.vbId ?? s._vbX?.id; s._vbX = null; return (s.vibe.apps || []).find((x) => x.id === id) || null; };
function storeScene(s, A) {
  const n = A?.users || 5, st1 = !s.vibe.storeCg; s.vibe.storeCg = 1;
  return xScene(s, A, { title: "앱 심사 거절", onChoose: "vb_store", ...(st1 ? { cine: "vb_store" } : {}), // 화보는 처음 한 번만
    text: `'${A.nm}' 앱 장터 심사 결과: 거절. '최소 기능 요건 미달, 결제 방식 정책 위반.' 사유는 영어 세 줄이 전부다. 베타를 신청한 사람 ${n || 5}명이 출시를 기다린다.`,
    choices: [
      { t: `지적받은 곳을 고쳐 다시 낸다 (${VB_F30.store.holdM}달)`, eff: { hp: -4 }, text: "정책 문서 40쪽을 읽고 다시 냈다. 이제 기다린다." },
      { t: "앱 대신 웹으로 바로 연다", eff: {}, text: "주소 하나 보내면 끝. 대신 앱 장터 검색에는 안 걸린다." },
      { t: "앱 안 결제를 빼고 바깥 결제로 낸다 (1달)", eff: {}, text: "결제는 웹에서. 사용자가 한 번 더 눌러야 한다." },
    ] });
}
// 시험용: #auto…-vibe-f30scope|f30model|f30store
export function f30Scene(s, r, what) {
  const V = s.vibe; V.lv = Math.max(V.lv, 2);
  if (what === "model") { if (!V.rets.length) V.rets.push({ id: "R" + (++V.seq), nm: "학원 출결 앱", ind: "academy", fee: 30, t: s.t }); return modelScene(s); }
  if (what === "store") { V.lv = Math.max(V.lv, 3); const A = newApp(s, { who: "shop", prob: "rsv", pay: "sub", total: VB_APP.mid }); A.hold = 99; A.users = 6; return storeScene(s, A); }
  const p = { id: "P" + (++V.seq), ch: "market", ind: "shop", nm: "식당·카페 예약·주문 페이지", price: 80, dep: 24, need: 5, done: 2, due: 3, mood: 0, spec: false, vague: false, creep: VB_F30.fight };
  V.projects.push(p); return scopeScene(s, p);
}
// 12-01 앱 공방 시험용: what = launch-hit|launch-buzz|launch-meh|launch-flop|flop|server|clone|aiprice (화면 담당 시험 주소에서 부른다)
export function appTestScene(s, r, what) {
  if (what === "cb" && VR.VB_RPG_ON && s.vibe.rpg) { const R = s.vibe.rpg, V = s.vibe; V.lv = Math.max(V.lv || 1, 3); R.po.game = 1; R.gxp.web = Math.max(R.gxp.web || 0, 40); R.gxp.game = Math.max(R.gxp.game || 0, 30); R.cb.v01 = s.t; R.cb.v35 = s.t; s.ng = { ...(s.ng || {}), vbCb: ["v12"] }; R.cbH.v34 = "w"; R.cbH.v17 = "s"; return null; } // 12-15 묶음 4 시험: 조합 도감(찾은 것 둘 · 지난 인생 하나 · 힌트 둘) · 퀴즈 카드
  if (what === "boom" && VR.VB_RPG_ON && s.vibe.rpg) { const R = s.vibe.rpg; R.bm = { k: "ai", t0: s.t - 2, n: 6 }; R.last = Array(10).fill("shop"); for (let i = 0; i < 3; i++) makeOffer(s, r, "market"); return null; } // 12-15 묶음 3 시험: 상담봇 붐 3달째(몰림) · 포트폴리오 커머스 전문 · 새 의뢰 셋(화면은 다음 그리기 때)
  if ((what === "wall" || what === "game") && VR.VB_RPG_ON && s.vibe.rpg) { // 12-15 묶음 2 시험: 간판(없으면 웹) 분야를 첫 벽 앞에 세우고 재료 둘을 채운 장면 · 게임 개척 문
    if (what === "game") return VR.gameScene("보드게임 모임 뒤풀이에서"); const R = s.vibe.rpg, f = R.focus || "web"; if (!VR.atWall(R, f)) R.gxp[f] = Math.max(R.gxp[f] || 0, VR.gxpCap(VR.wallN(R, f)));
    const L = (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }); L.m = { ...L.m, r: 1, b: 1 }; L.re = 0; const I = wallInfo(s, f); return I ? wallScene(s, f, I) : null; }
  if (what === "pilot") return VR.VB_RPG_ON && s.vibe.rpg ? VR.pilotScene((s.vibe.projects.find((p) => /^요가원 /.test(p.nm || "")) || s.vibe.projects.find((p) => !p.own) || {}).id) : null; // 12-15 분야 RPG 시험: 첫 파일럿 '무엇을 만들까'(#auto3-vibe-vbs2-vbrpg-vbsc_pilot)
  if ((what === "late" || what === "nfsc" || what === "ago") && VR.VB_RPG_ON && s.vibe.rpg) { // 12-15 묶음 6 시험: 10년 뒤 카드(섞기 · 신분야 '웹 앱') · 신분야 장면 · 첫 코드의 10년 장면
    const V = s.vibe, R = V.rpg, L = R.lt || (R.lt = VR.ltInit()); V.lv = Math.max(V.lv, 4); L.t0 = s.t - LT().age - 1; L.seen = 1; R.f0 = R.f0 || "web";
    for (const f of ["web", "app"]) { R.gxp[f] = Math.max(R.gxp[f] || 0, VR.VB_G.lvXp[6]); R.wl[f] = { n: 2, m: {}, re: 0 }; }
    if (what === "nfsc") { L.nf = null; L.nq = { a: "web", b: "app" }; return nfScene(s); } if (what === "ago") { L.ag = 0; return agoScene(s, 10); }
    if (!L.nf) L.nf = { n: VR.nfNames("web", "app")[0], a: "web", b: "app", t: s.t - 8, cp: s.t - 2, cpN: 1 }; L.mn = Math.max(L.mn || 0, 2); L.pk = Math.max(L.pk || 0, 3); return null; }
  if ((what === "tree" || what === "cls1" || what === "cls2") && VR.VB_RPG_ON && s.vibe.rpg) { // 12-15 묶음 5 시험: 트리 카드(4단계 · 제품 메이커 2차 · 반쯤 칸 · 칭호) · 1·2차 전직 장면
    const V = s.vibe, R = V.rpg, T = R.tr || (R.tr = VR.trInit()); V.lv = Math.max(V.lv, 4); R.pt = Math.max(R.pt || 0, 3); R.gxp.app = Math.max(R.gxp.app || 0, 320); R.wl.app = { n: 1, m: {}, re: 0 }; R.gxp.web = Math.max(R.gxp.web || 0, 320); R.wl.web = { n: 1, m: {}, re: 0 };
    if (what === "cls1") { T.c1 = null; T.c2 = null; return clsScene(s, 1); }
    if (T.c1?.d !== "prod") { T.c1 = null; T.c2 = null; T.got = {}; T.sp = 0; TR.classUp1(VT.VB_TREE, T, "prod", s.t - 2); } if (what === "cls2") { T.c2 = null; return clsScene(s, 2); } // 자동 진행 중 다른 방향을 골랐어도 제품 메이커로
    for (const id of ["b1", "b2", "p1", "p2", "m1"]) TR.take(VT.VB_TREE, T, id, 99); if (!T.c2) TR.classUp2(VT.VB_TREE, T, s.t - 1); T.tt = { f_app_0: s.t - 1, f_web_0: s.t, t_two: s.t }; T.ts = "t_two"; return null; }
  if (what === "flopq") { const A = liveApps(s).find((x) => x.prob === "quiz"); return A ? flopScene(s, A) : null; } // QA 12-15 시험: 켠 채 만든 퀴즈 쪽박 앱(끈 채 불러와 방향 틀기)
  const V = s.vibe; V.lv = Math.max(V.lv, 3); if (what === "aiprice") return aiPriceScene(s);
  const vd = (/^launch-(flop|meh|buzz|hit)$/.exec(what) || [])[1] || (what === "flop" ? "flop" : "hit");
  const A = newApp(s, { who: "academy", prob: "att", pay: "sub", total: VB_APP.mid }); A.vd = vd; A.st = vd === "flop" ? "flop" : "live"; A.users = r.int(VB_APP.u0[vd][0], VB_APP.u0[vd][1]) * (what === "clone" || what === "server" ? 4 : 1); A.best = A.users; logApp(s, A);
  if (what.startsWith("launch")) return launchScene(s, A);
  if (what === "flop") return flopScene(s, A);
  if (what === "server") return serverScene(s, A);
  A.clN = 1; A.clT = s.t; return cloneScene(s, A);
}
// 11-26 도메인의 시대 본 사건(6년 차). 고르기는 장면 첫 선택지(추천 하나) 또는 바이브코딩 화면에서
function domScene(s) {
  const k = domSuggest(s)[0], g = domGain(s, k); s._vbDom = { k };
  return { kind: "event", tag: "바이브코딩", title: "도메인의 시대", onChoose: "vb_dom",
    text: `바이브코딩이 흔해졌다. 발주 공고의 첫 줄이 바뀌었다. "우리 업계 경험자만." 만들 줄 아는 사람은 넘치고, 업계를 아는 사람이 모자란다. 내 분야를 정할 때다(최대 ${VB_CH.dom.max}개). 분야 밖 문의는 크게 줄고, 분야 안의 일은 이해도가 찰수록 제값을 받는다. 유지보수 계약과 내 앱도 같은 길을 간다.`,
    choices: [
      { t: `${DOMS[k].n}부터 판다${g > 0 ? "(지금 내 회사·주변과 맞는 분야)" : ""}`, eff: {}, text: `소개 글 첫 줄을 고쳤다. "${DOMS[k].n} 업무를 아는 개발자." 아직은 이름뿐이다. 나머지 한 자리는 바이브코딩 화면에서 고른다.` },
      { t: "바이브코딩 화면에서 천천히 고른다", eff: {}, text: "분야 열 개를 적어 놓고 하나씩 지워 본다. 고르기 전까지는 문의가 눈에 띄게 준다." },
    ] };
}
// 첫 사이트를 만들 때 바로 뜨는 장면(e01)
function firstSite() {
  return { kind: "event", tag: "바이브코딩", title: "10분 만의 첫 사이트", text: "말로 시켰을 뿐인데 사이트가 10분 만에 떴다. 소름이 돋는다. 그런데 로그인 버튼을 누르자 하얀 화면만 나온다.",
    choices: [{ t: "오류 메시지를 읽고 원인을 추적한다", eff: { mental: -3, vb_tech: 6, stat: { num: 0.8 } }, text: "빨간 글씨 세 줄을 검색했다. 환경 변수 하나가 빠져 있었다. 처음으로 '이해하고' 고쳤다." },
      { t: "코디에게 '고쳐줘'만 스무 번 보낸다", eff: { vb_cost: 3, vb_tech: 1 }, text: "스물한 번째에 고쳐졌다. 왜 고쳐졌는지는 모른다. 토큰값이 3만 원 나왔다." }] };
}

// ───────── 플러그인 ─────────
const MONEY = { inc: ["바이브코딩 외주", "바이브코딩 유지보수", "바이브코딩 구독 매출", "바이브코딩 강의"], exp: ["바이브코딩 도구·서버", "바이브코딩 AI 비용", "바이브코딩 수수료", "바이브코딩 하청", "바이브코딩 환불"] }; // 12-01 AI 비용 장부
export default {
  key: "vibe", prefix: "vb_", hubName: "바이브코딩",
  init: () => ({ v: 4, dom: { pre: 0, on: 0, picks: [], u: {}, meetT: {} }, dry: 0, scope: "std", debt: 0, lv: 1, m: 0, tool: 0, tp: 1, tq: 1, tqT: 0, tech: 10, rep: 0, refs: 0, site: false, delivered: 0, builds: 0, fixes: 0, fx: 0, as: 0,
    projects: [{ id: "P0", own: "auto", ind: "shop", nm: "사내 보고서 자동화(내 업무)", need: 2, done: 0, price: 0 }],
    offers: [], rets: [], apps: [], appLog: [], appN: 0, appMade: 0, hits: 0, aiUse: 0, aiX: 1, trend: null, ask: null, cases: { academy: 0, fit: 0, shop: 0, salon: 0 }, niche: null, agent: false, seq: 1,
    hist: [], revH: [], recH: [], recStreak: 0, goodM: 0, sold: 0, soldAmt: 0, closed: 0, outages: 0, bigFree: 0, ban: 0, bomb: 0, coRisk: 0, ok: 0, hide: 0, seen: [], seenT: {}, last: null, ...(VR.VB_RPG_ON ? { rpg: VR.rpgInit() } : {}) }), // 12-15 rpg: 분야 RPG(스위치를 켤 때만)
  actions: {
    vb_build: { n: "코디로 만들기", ap: 1, hp: 3, desc: "코딩 AI에게 말로 시켜 의뢰·내 앱을 만든다. 진도 +" },
    vb_fix: { n: "버그 잡기·유지보수", ap: 1, hp: 2, desc: "고객 문의·장애·무상 AS를 처리한다. 밀리면 계약이 끊긴다" },
    vb_sell: { n: "영업·견적 보내기", ap: 1, hp: 2, desc: "지인·재능마켓·개발 일지로 의뢰를 받아 온다" },
    vb_study: { n: "DB·API·보안 공부", ap: 1, hp: 2, desc: "코디가 만든 걸 이해한다. 기술 이해 +, 사고 −", stat: { num: 0.5 } },
    vb_meet: { n: "업계 모임", ap: 1, hp: 2, desc: "내 도메인 사람들을 만난다. 도메인 이해도 +3~4(도메인마다 석 달에 한 번)", stat: { talk: 0.3 } },
    vb_agent: { n: "하청 개발자 계약/해지", ap: 0, hp: 0, desc: "유지보수와 작업 일부를 맡긴다(반복 수입 30% + 월 50만, 투잡 칸 +1). 자는 동안 버는 돈은 유지보수·구독 수입에서 하청 몫을 뺀 만큼" },
    ...(D.VB_BM_ON ? { vb_iv: { n: "고객 인터뷰", ap: 1, hp: 1, desc: "앱을 쓸 사람에게 무엇이 불편한지 묻는다. 문제 두 장의 궁합 단서", stat: { talk: 0.3 } } } : {}), /* 12-20 BM 묶음 A */
    ...(VR.VB_RPG_ON ? { vb_devm: { n: "개발자 밋업", ap: 1, hp: 2, desc: "같은 분야 만드는 사람들을 만난다. 그 분야 경험치 +12(달 1번)" } } : {}), // 12-15 분야 RPG 묶음 2(스위치를 켤 때만 있는 행동)
  },
  mg: { vb_build: "num" },
  money: MONEY,
  can(s, id, arg) {
    const V = s.vibe;
    if (id === "vb_build") {
      const [a0, aid] = String(arg ?? "").split(":"), A = aid ? (V.apps || []).find((x) => x.id === aid) : a0 === "app" || a0 === "appdom" ? topApp(s) : null; // 12-01 앱 공방: "upd:<앱 id>" 기능 업데이트 · "appdom[:<id>]" 도메인 특화 · "app" 대표 앱
      if (a0 === "appdom") return !A ? "앱이 없어요" : !domOn(s) ? "아직은 범용 앱으로 충분해요" : !V.dom.picks.length ? "도메인을 먼저 고르세요" : appIsDom(s, A) ? "이미 내 도메인 앱이에요" : !canSpecApp(s, A) ? "출시된 앱만 바꿀 수 있어요" : null;
      if (a0 === "upd" || a0 === "app") return !A ? "앱이 없어요" : !onAir(A) ? "심사를 기다리는 중이에요" : null;
      const live = !!topApp(s); if (!V.projects.length && !live) return "만들 게 없어요. 의뢰를 먼저 받으세요"; if (!openProj(V).length && !live) return "검수 답을 기다리는 중이에요. 재작업은 다음 달부터"; return null; }
    if (id === "vb_meet") { const dm = domOf(V); if (!dm.on) return "아직은 만들 줄만 알면 돼요"; if (!dm.picks.length) return "도메인을 먼저 고르세요"; if (dm.picks.includes(arg) ? (dm.u[arg] || 0) >= 100 : dm.picks.every((k) => (dm.u[k] || 0) >= 100)) return "이해도가 꽉 찼어요"; if (!meetPick(s, arg)) return `이번 분기 모임은 다녀왔어요(도메인마다 ${VB_CH.dom.meetGap}달에 한 번)`; return null; }
    if (id === "vb_sell") { const ch = arg && CH[arg] ? arg : "friend"; if (V.lv < CH[ch].lv) return `${jo(CH[ch].n, "은", "는")} Lv${CH[ch].lv}부터`; if (ch === "pkg" && !V.niche) return "업종을 먼저 정하세요(한 업종 사례 3건)"; if (V.offers.length >= 5) return "의뢰함이 꽉 찼어요"; return null; }
    if (id === "vb_fix") return fixNeed(s) > 0 || V.as > 0 ? null : "고칠 게 없어요(유지보수 계약·내 앱이 생기면)";
    if (id === "vb_iv") { if (!BM.on() || maxApps(s) < 1) return "지금은 쓸 수 없어요"; if (V.ivT === s.t) return "이번 달 인터뷰는 했어요"; if (arg && !WHO[arg]) return "누구를 만날지 골라요"; if (BM.ivLeft(s, WHO[arg] ? arg : ivWho(s), planCards(s).prob.map((x) => x.k)) === 0) return "그 사람에게는 다 물어봤어요"; } /* 12-20 BM 묶음 A */
    if (id === "vb_devm") { if (!rpgOn(s)) return "지금은 쓸 수 없어요"; if (V.rpg.mt === s.t) return "이번 달 개발자 밋업은 다녀왔어요"; if (!studyF(s, arg)) return "아직 해 본 분야가 없어요"; } // 12-15 묶음 2
    if (id === "vb_agent") { if (V.agent) return SJ.slotLock(s, () => { V.agent = false; return () => { V.agent = true; }; }); return V.lv >= 4 ? null : "Lv4 업종 전문가부터"; }
    return null;
  },
  act(s, r, id, arg, boost = 1) {
    const V = s.vibe;
    if (id === "vb_build") {
      V.builds++;
      const u = Math.round(boost * speed(s) * 10) / 10;
      gainStat(s, "num", 0.3); V.aiUse = Math.round(((V.aiUse || 0) + u) * 10) / 10; // 12-01 AI 작업 사용량: 만든 칸만큼(달 마감에 1칸 1만 × pi)
      const [a0, aid] = String(arg ?? "").split(":"), tA = aid ? (V.apps || []).find((x) => x.id === aid) : a0 === "app" || a0 === "appdom" ? topApp(s) : null;
      if (a0 === "appdom" && tA && canSpecApp(s, tA)) {
        const A = tA, X = VB_CH.x; if (!A.spTo || !V.dom.picks.includes(A.spTo)) { A.spTo = domBest(s); A.sp = 0; }
        A.sp = (A.sp || 0) + 1; const lost = Math.round(A.users * X.spLose); A.users = Math.max(0, A.users - lost);
        if (A.sp >= X.spN) { A.dom = A.spTo; A.sp = 0; delete A.spTo; A.buzz = Math.min(60, A.buzz + 10); log(s, `바이브코딩: ${jo(`'${A.nm}'`, "을", "를")} ${DOMS[A.dom].n} 특화로 바꿨다`, "work"); return { lines: [`'${A.nm}': ${DOMS[A.dom].n} 특화 완료`, `사용자 한도 ×${appDomMul(s, A).toFixed(2)} (이해도를 따라 오른다)`], msg: `첫 화면에서 '누구나'를 지웠다. 이제 ${DOMS[A.dom].n} 실무자만 아는 메뉴가 맨 위에 있다.` }; }
        return { lines: [`'${A.nm}' ${DOMS[A.spTo].n} 특화 ${A.sp}/${X.spN}`, ...(lost ? [`안 맞는 사용자 ${lost}명 이탈`] : [])], msg: r.pick([`범용 기능 세 개를 내리고 ${DOMS[A.spTo].n} 업무 흐름을 넣었다. "예전이 편했는데요" 메일이 왔다.`, `${DOMS[A.spTo].n} 용어로 메뉴 이름을 전부 바꿨다. 떠나는 사람도 있고, 반기는 사람도 있다.`]) };
      }
      if (a0 === "upd" || a0 === "app" || a0 === "appdom" || (!openProj(V).length && topApp(s))) {
        const A = tA && onAir(tA) ? tA : topApp(s); if (!A) return { lines: ["앱이 없어요"], msg: "" };
        if (!A.web && BM.reviewed(A) && r.chance(VB_F30.store.updRej)) /* QA 12-21: 장터 밖 채널은 업데이트 심사가 없다 */ return { lines: [`'${A.nm}' 업데이트 심사 거절: 이번 기능은 다음에`], msg: "\"최소 기능 요건 미달.\" 같은 기능을 지난달엔 통과시켜 줬다." };
        A.buzz = Math.min(60, A.buzz + 10 * u); A.upd = (A.upd || 0) + 1; const fq = BM2.featStep(s, A, u); /* 12-21 묶음 B: 요청 기능 칸 */
        return { lines: [`'${A.nm}' 기능 업데이트 (화제 +${Math.round(10 * u)})`, ...fq], msg: r.pick(["\"정기 결제 알림 기능 넣어 줘.\" 코디가 20분 만에 만들었다. 테스트는 내가 두 시간.", "사용자 요청 게시판의 1등 기능을 넣었다. 댓글에 하트가 달렸다."]) };
      }
      const p = curProj(V, arg); const first = p.own === "site" && p.done === 0, firstPaid = !p.own && V.delivered === 0 && p.done === 0 && !V.seen.includes("e04");
      p.done = Math.round((p.done + (VR.VB_RPG_ON && V.rpg && !p.own ? rpgU(s, p, u) : u)) * 10) / 10; // 12-15 묶음 2: Lv1~3 속도
      const lines = [`${p.nm} ${Math.min(p.done, p.need)}/${p.need}`];
      if (VR.VB_RPG_ON && V.rpg && !p.own) lines.push(...gxpAdd(s, p.f, VR.VB_RPG.xp.build)); // 12-15 분야 RPG: 만들기 1칸
      if (p.done >= p.need) deliver(s, r, p, lines);
      if (V.ask) { const k = V.ask.k, sc = askScene(s, r); if (sc) return { lines, msg: k === "store" ? "앱 장터에 올리고 사흘을 기다렸다." : (V.apps || []).find((x) => x.id === V.ask?.id)?.web ? "주소를 열었다. 이제 사람들이 정한다." : (BM.upMsg((V.apps || []).find((x) => x.id === V.ask?.id)) || "앱 장터에 올렸다. 이제 사람들이 정한다."), scene: sc }; }
      const msg = r.pick(["\"예약 버튼을 화면 아래에 크게. 색은 가게 간판처럼.\" 코디가 타자를 친다.", "코디가 300줄을 썼다. 나는 그중 세 줄을 고쳤다. 그 세 줄이 제일 오래 걸렸다.", employed(s) ? "퇴근 지하철에서 프롬프트를 다듬고, 집에 오자마자 실행." : "지하철에서 프롬프트를 다듬고, 집에 오자마자 실행.", "\"로그인 안 한 사람은 못 보게 해 줘.\" 이번엔 보안까지 말로 챙겼다."]);
      if (first) { V.seen.push("e01"); V.seenT.e01 = s.t; return { lines, msg, scene: firstSite() }; }
      if (firstPaid && p.ch !== "friend") { const sc = vbEvent(s, r, "e04"); if (sc) return { lines, msg, scene: sc }; }
      return { lines, msg };
    }
    if (id === "vb_fix") {
      V.fixes++; V.fx = Math.round((V.fx + boost) * 10) / 10; V.as = Math.max(0, V.as - 0.5);
      for (const A of liveApps(s)) A.buzz = Math.min(60, (A.buzz || 0) + 2);
      gainStat(s, "num", 0.2);
      return { lines: [`유지보수 ${Math.min(V.fx, fixNeed(s) || V.fx)}/${fixNeed(s)}`], msg: r.pick(["\"사장님, 브라우저 새로고침 한 번만 해 보시겠어요?\" 진짜 그걸로 됐다.", "새벽 알림의 원인은 이미지 하나였다. 용량 40MB.", "버그 하나 잡는 데 명령 열두 번. 토큰 영수증을 보지 않기로 했다.", "무상 AS 목록을 하나씩 지웠다. 하나 지우면 하나가 생긴다."]) };
    }
    if (id === "vb_sell") {
      const ch = arg && CH[arg] ? arg : "friend";
      const rf = SJ.ramp(s, "vibe"); // 레퍼런스 없는 초반: 답장이 잘 안 오고 단가도 깎인다
      if (!r.chance(Math.min(0.97, (0.3 + 0.7 * rf) * scopeOf(s).win) * domReach(s) * (V.dry > 0 ? VB_CH.dry.sell : 1))) { if (ch === "friend") gainStat(s, "talk", 0.3); else gainStat(s, "mkt", 0.3); return { lines: ["답장 없음", "레퍼런스가 쌓이면 나아져요"], msg: r.pick(["견적 세 군데. 읽음 표시만 떴다.", "\"포트폴리오 있으세요?\" 그 한 줄에 말문이 막혔다.", "해외 팀이 반값을 불렀다. 이번에도 밀렸다."]) }; }
      const rOn = VR.VB_RPG_ON && !!V.rpg, skr = SJ.skillRamp(s, "vibe"), o = makeOffer(s, r, ch, undefined, s.t, rOn ? (rf < 1 ? 0.7 + 0.3 * rf : 1) * (skr < 1 ? skr : 1) : 1); // QA 12-15: 켠 판은 초반 배율까지 한 번만 반올림
      if (!rOn && rf < 1 && o.price) o.price = Math.max(5, Math.round(o.price * (0.7 + 0.3 * rf) / 5) * 5);
      { const sk = skr; if (!rOn && sk < 1 && o.price) o.price = Math.max(5, Math.round(o.price * sk / 5) * 5); } // v4.25b 배우는 기간: 실력이 쌓이기 전엔 단가가 낮다
      if (ch === "post") { V.rep = clamp(V.rep + 2, 0, 100); gainStat(s, "write", 0.4); for (const A of liveApps(s)) A.buzz = Math.min(60, (A.buzz || 0) + 6); }
      else if (ch === "friend") gainStat(s, "talk", 0.3); else gainStat(s, "mkt", 0.4);
      const extra = ch !== "friend" && r.chance(Math.min(0.95, (0.3 + V.rep / 300) * scopeOf(s).win)) ? makeOffer(s, r, ch) : null;
      return { lines: [`새 의뢰: ${o.nm} ${o.price ? won(o.price) : "(파일럿·무료)"}`, ...(extra ? [`하나 더: ${extra.nm}`] : [])], msg: { friend: "동네 단골 가게 사장님께 \"홈페이지 하나 만들어 드릴까요?\" 말을 꺼냈다.", market: "재능마켓 견적 요청 세 건에 답을 달았다. 해외 팀 견적이 늘 반값이다.", post: employed(s) ? "'퇴근 후 개발 일지 #' 글을 올렸다. 댓글이 달리기 시작했다." : "'1인 개발 일지 #' 글을 올렸다. 댓글이 달리기 시작했다.", pkg: `${INDS[V.niche || "shop"].n} 사장님 모임에 패키지 소개서를 돌렸다.` }[ch] };
    }
    if (id === "vb_study") { V.tech = clamp(V.tech + 5 * (1 - V.tech / 110), 0, 100); const dz = V.debt > 0 ? (V.debt = Math.max(0, V.debt - 3), true) : false; return { lines: [`기술 이해 ${Math.round(V.tech)}`, ...(dz ? [V.debt ? `기술 부채 ${V.debt}달 남음` : "기술 부채 정리 끝"] : []), ...(VR.VB_RPG_ON && V.rpg ? rpgStudy(s, arg) : [])], msg: r.pick(["DB 인덱스가 뭔지 드디어 알았다. 코디가 왜 그렇게 짰는지 보인다.", "로그인·권한 점검표를 만들었다. 다음 납품부터 이걸 체크한다.", "API 요금표를 읽었다. 무료가 무료가 아니었다."]) }; }
    if (id === "vb_iv") { const who = WHO[arg] ? arg : ivWho(s), probs = planCards(s).prob.map((x) => x.k); return BM.interview(s, r, who, probs, (w, p) => appFit(s, w, p), WHO[who].n, (p) => PROBS[p].n); } /* 12-20 BM 묶음 A: 고객 인터뷰 */
    if (id === "vb_devm") return rpgMeet(s, r, arg); // 12-15 묶음 2: 개발자 모임(VB_RPG_ON 일 때만 있는 행동)
    if (id === "vb_meet") {
      const k = meetPick(s, arg), dm = domOf(V); if (!k) return { lines: ["이번 분기 모임은 이미 다녀왔다"], msg: "단체방이 조용하다." };
      dm.meetT = dm.meetT || {}; dm.meetT[k] = s.t; dm.meets = (dm.meets || 0) + 1;
      const g = domAdd(s, k, Math.round(r.range(VB_CH.dom.meet[0], VB_CH.dom.meet[1]) * boost * (1 + tx(s, "meetU")) * 10) / 10);
      const h = rpgOn(s) ? cbHint(s, (c) => WHO[c.w]?.dom === k, "w") : null; // 12-15 묶음 4: 업계 모임 힌트(그 업계 고객의 명조합, 고객을 알려 준다)
      return { lines: [`${DOMS[k].n} 이해도 +${Math.round(g * 10) / 10} (${Math.round(dm.u[k])}/100)`, ...(h ? [`모임에서 들은 말: 조합 힌트 '${h.n}' ${FN(h.f)} × ??? × ${WHO[h.w].n}`] : [])], msg: r.pick([`${DOMS[k].n} 실무자 모임 뒷자리에 앉았다. 반은 못 알아들었다. 모르는 말을 적어 왔다.`, `"그건 현장에선 그렇게 안 해요." ${DOMS[k].n} 10년 차의 한마디에 화면 설계를 다시 그렸다.`, `명함 다섯 장을 받았다. 다들 엑셀로 버티는 일이 하나씩 있었다.`]) };
    }
    if (id === "vb_agent") { V.agent = !V.agent; if (V.agent && VR.VB_RPG_ON && V.rpg?.tr) V.rpg.tr.ag = 1; return { lines: [V.agent ? "하청 개발자 계약: 유지보수 전부 + 월 2칸 작업" : "하청 계약 해지"], msg: V.agent ? "\"코드 리뷰는 매주 금요일에 같이 봐요.\"" : "다시 새벽 알림은 내 휴대폰으로 온다." }; }
    return null;
  },
  monthStart(s) {
    VO.monthStart(s.vibe); /* QA 12-20: 이번 달 내 앱/남의 일 수입은 달 시작에 비운다(행동 중 외주 착수금·잔금도 같은 달 몫으로 센다) */
    // 시너지: 내가 만든 자동화로 다른 투잡 관리 일부를 덜어 준다
    if (SYN.on(s, "vb_uc")) for (const st of s.uc?.stores || []) st.ap = (st.ap || 0) + 0.5;
    if (SYN.on(s, "vb_space")) { for (const rm of s.pr?.rooms || []) if (rm.status === "open") rm.ap = (rm.ap || 0) + 0.5; for (const u of s.ab?.units || []) u.ap = (u.ap || 0) + 0.5; }
  },
  month(s, r, notes, scenes) {
    const V = s.vibe, pi = SYN.pi(s), M = s.month;
    V.m++;
    if (VBS.on()) VBS.stg(s); // 11-30 예전 저장: 지금 단계까지 본 것으로(단계가 오르기 전에 잰다)
    UND.fxNote(s, "vibe", V, notes, UND_NOTE); // 11-28 이해도 문턱을 넘은 달에 한 줄(스위치가 꺼져 있으면 아무 일도 안 한다)
    // 12-01 코디 무료 체험은 처음 3달: 그 뒤로는 기본 구독이 최소(무료를 골라 둔 저장도 여기서 바뀐다)
    if (V.tool === 0 && !freeOk(s)) { V.tool = 1; notes.push(`코디 무료 체험 ${VB_APP.ai.trial}달이 끝났다. 기본 구독(월 ${won(toolCost(s))})으로 바뀌었다`); }
    // 12-01 유행: 2~3년마다 문제 하나가 뜬다
    if (!V.trend || s.t >= V.trend.until) { const L = Object.keys(PROBS).filter((k) => k !== V.trend?.k && k !== "quiz"), k = r.pick(L), first = !V.trend; V.trend = { k, until: s.t + r.int(VB_APP.trendLen[0], VB_APP.trendLen[1]) }; if (!first && V.lv >= 3) notes.push(`요즘 앱 장터 유행: ${PROBS[k].n} 앱. 이 문제로 내면 대박 확률이 오른다(따라 만든 앱도 빨리 붙는다)`); }
    // 11-22 앱 재심사 대기 → 끝나면 출시 판정
    for (const A of liveApps(s)) if (A.hold > 0) { if (A.hold >= 99) A.hold = VB_F30.store.holdM; A.hold--; if (A.hold <= 0) { trN(s, "rs"); notes.push(`재심사 통과! ${jo(`'${A.nm}'`, "이", "가")} 앱 장터에 올라갔다`); scenes.push(launch(s, r, A)); } else notes.push(`'${A.nm}' 재심사 대기(${A.hold}달)`); }
    // 0) 하청 개발자: 진행 중 일 2칸
    if (V.agent) { let left = 2 * speed(s); for (const p of V.projects.slice()) { if (left <= 0) break; if (p.lock) continue; const u = Math.min(left, p.need - p.done); p.done += u; left -= u; V.aiUse = (V.aiUse || 0) + u; if (p.done >= p.need - 0.01) { const ls = []; deliver(s, r, p, ls); notes.push(`하청 개발자: ${ls.join(" · ")}`); if (V.ask) { const sc = askScene(s, r); if (sc) scenes.push(sc); } } } const tA = topApp(s); if (left > 0 && tA) tA.buzz = Math.min(60, tA.buzz + 5 * left); }
    const need = fixNeed(s), q = V.agent || need <= 0 ? 1 : clamp(V.fx / need, 0, 1);
    // 1) 진행 중 외주: 마감·수정 요청
    for (const p of V.projects.slice()) {
      if (p.own) continue;
      if (p.lock) p.lock = 0; // 검수 답이 왔다: 재작업 시작
      p.due--;
      if (r.chance(((p.spec ? 0.05 : 0.14) + (p.vague ? 0.2 : 0)) * scopeOf(s).creep * undCreep(s) * (1 + tx(s, "creep")))) { // 11-28 이해도 전문: 범위 늘어남 확률 ×0.9
        p.need += 1; p.creep = (p.creep || 0) + 1; const sp = scopeOf(s);
        if (sp.paid && p.price > 0) { const add = r5(Math.max(5 * pi, (p.price - (p.dep || 0)) * sp.paid)); p.price += add; trN(s, "sc"); notes.push(`${p.nm}: 범위 밖 요청 → 추가 견적 +${won(add)}(작업 +1)`); }
        else notes.push(`${p.nm}: "버튼 하나만 더…" 수정 요청(작업 +1)`);
      }
      if (p.due < 0) {
        V.rep = clamp(V.rep - 2 + tx(s, "late"), 0, 100);
        if (p.due < -2) { V.projects = V.projects.filter((x) => x !== p); V.rep = clamp(V.rep - 6, 0, 100); notes.push(`${p.nm}: 마감을 석 달 넘겨 고객이 계약을 끊었다(잔금 없음)`); }
        else notes.push(`${p.nm}: 마감이 지났다. 독촉 메신저가 온다`);
      }
    }
    // 2) 유지보수 리테이너
    let ret = 0;
    for (const t of V.rets.slice()) {
      const tIn = retIsDom(s, t), outQ = tIn ? 0 : retOutQuit(s), hiQ = tIn && domU(s, t.dom) >= VB_CH.x.hiU ? VB_CH.x.hiQuit + tx(s, "hiQuit") : 0;
      const baseQ = 0.015 + (1 - q) * 0.25 + (V.debt > 0 ? VB_F30.model.debtQuit : 0), xq = r.range(0, 1);
      if (xq < Math.max(0.004, baseQ - hiQ - tx(s, "retQuit")) + outQ) { V.rets = V.rets.filter((x) => x !== t); const byDom = xq >= baseQ; V.rep = clamp(V.rep - (byDom ? 0 : 3), 0, 100); notes.push(byDom ? `${t.nm}: "업계를 아는 업체로 바꾸기로 했어요." 유지보수 계약 종료` : q < 1 ? `${t.nm}: 문의 답장이 늦어 유지보수 계약 해지` : `${t.nm}: 가게가 문을 닫아 유지보수 종료`); continue; }
      if (compOn("c") && t.ct === undefined && t.t === undefined) t.ct = s.t;
      if (compOn("c") && s.t - (t.ct ?? t.t) >= VB_COMP_K.c.gap) { const C = VB_COMP_K.c; t.ct = s.t; if (r.chance(Math.min(C.pMax, C.p + C.pYr * compYr(s)))) { if (tIn && domU(s, t.dom) >= C.safeU) notes.push(`${t.nm}: 더 싼 견적이 들어왔지만 "업계 아는 분이 낫죠." 계약 유지`); else if (r.chance(C.lose - tx(s, "cLose"))) { V.rets = V.rets.filter((x) => x !== t); V.retLost = (V.retLost || 0) + 1; notes.push(`${t.nm}: 더 싸게 해 준다는 개발자에게 넘어갔다. 유지보수 계약 종료`); continue; } else { const nf = r5(t.fee * C.cut); notes.push(`${t.nm}: 옆에서 더 싼 견적을 받았다며 깎아 달란다. 월 ${won(t.fee)} → ${won(nf)}`); t.fee = nf; if (t.base) t.base = r5(t.base * C.cut); } } } // 12-01 4차 시안 c
      if (tIn && t.base && s.t - (t.rt ?? t.t) >= VB_CH.x.renew) { const nf = retFee(s, t); t.rt = s.t; if (nf !== t.fee) { notes.push(`${t.nm}: 재계약 · 월 ${won(t.fee)} → ${won(nf)}`); t.fee = nf; } } // 재계약: 오른 이해도 반영
      ret += t.fee;
    }
    income(s, "바이브코딩 유지보수", Math.round(ret * CV.heat(s, "vibe"))); /* 12-17 하락형 */
    // 3) 내 앱들(12-01 앱 공방: 앱마다 따로 자라고, 따로 벌고, 따로 시든다)
    let mr = 0, srv = 0, onceIn = 0, clDone = false, outN = 0, outLost = 0;
    const B = VB_COMP_K.b, banA = V.ban ? topApp(s) : null;
    for (const A of liveApps(s).filter(onAir)) {
      const py = PAYS[A.pay] || PAYS.sub, cap = appCap(s, A);
      const gen = domOn(s) && !appIsDom(s, A); // 도메인 시대의 범용 앱: 대형 솔루션·무료 기능에 밀린다
      let grow = Math.max(0, cap - A.users) * (0.1 + A.buzz / 300) * (0.6 + 0.4 * q) * (gen ? VB_CH.x.appOutGrow : 1);
      if (A.wait > 0) { grow *= 0.5; A.wait--; } // 서버 터짐 → 대기 명단
      let churn = 0.06 - (SYN.on(s, "vb_num") ? 0.015 : 0) - V.tech / 2500 + (1 - q) * 0.05 + (V.bigFree > 0 ? 0.05 : 0) - (A.focus ? 0.01 : 0);
      churn += (A.noPay ? VB_F30.store.noPayChurn : 0) + (gen ? VB_CH.x.appOutChurn : 0) + B.churn * (A.clW || 0) - tx(s, "churn") - (probF(A.prob) === "game" ? tx(s, "gChurn") : 0) + BM.churnD(A) + BM2.churnD(A); /* 12-20 BM: 채널마다 해지 · 12-21 묶음 B: 만든 기능 · 불만 */ // 묶음 5: 트리 해지 칸
      if (!py.fixP && A.price > appPriceMax(s, A)) A.price = appPriceMax(s, A);
      churn = clamp(Math.max(churn * (A.users > cap ? 1.5 : 1), A.users > cap ? (A.users - cap) / A.users * VB_APP.over : 0), 0.015, 0.25); // 12-01 한도를 넘은 사용자는 몇 달 안에 빠진다(앱이 늘어 한도가 줄면 기존 앱도 줄어든다)
      A.users = Math.max(0, Math.round(A.users + grow - A.users * churn + r.normal() * Math.sqrt(A.users + 1) * 0.5));
      A.buzz = A.buzz * 0.6; A.best = Math.max(A.best || 0, A.users); A.churn = +churn.toFixed(3); BM.tick(s, r, A, notes); /* 12-20 BM: 무료 체험 끝 · 메신저 정책 */
      // 장애(앱마다 굴리고 한 줄로 모은다)
      const outP = clamp(0.05 + A.users / 3000 - V.tech / 1500 - q * 0.03 + (V.debt > 0 ? VB_F30.model.debtOut : 0), 0.01, 0.24) * (A.st === "flop" ? 0.3 : 1);
      if (r.chance(outP)) { V.outages++; outN++; const lost = Math.round(A.users * 0.04 * mod(s, "vbOps", 1)); A.users -= lost; outLost += lost; }
      if (A === banA && r.chance(0.3)) { V.ban = 0; const lost = Math.round(A.users * 0.6); A.users -= lost; V.rep = clamp(V.rep - 12, 0, 100); notes.push(`외부 서비스가 내 계정을 영구 차단했다. '${A.nm}' 사용자 ${lost}명 이탈, 환불 분쟁`); }
      // 쪽박을 그냥 두면 아주 가끔 역주행(입소문급)
      if (A.st === "flop" && !A.pv && r.chance(VB_APP.rev + tx(s, "rev"))) { trN(s, "rv"); A.st = "live"; A.vd = "buzz"; A.rev = 1; A.users += r.int(15, 30); A.buzz = 45; A.lt = s.t; notes.push(`역주행! 잊고 있던 ${jo(`'${A.nm}'`, "을", "를")} 누가 커뮤니티에 올렸다. 입소문이 돈다`); log(s, `바이브코딩: '${A.nm}' 역주행`, "work"); }
      // 대박 → 다음 달 서버 터짐
      if (A.srvQ && s.t > (A.lt ?? A.t0)) { A.srvQ = 0; scenes.push(serverScene(s, A)); }
      // 12-01 따라 만든 앱(B): 입소문·대박 앱에만. 해마다(유행 문제는 8달마다) 한 달에 하나까지
      if (!clDone && compOn("b") && A.st === "live" && (A.vd === "buzz" || A.vd === "hit") && s.t - (A.clT ?? A.lt ?? A.t0 ?? 0) >= (V.trend?.k === A.prob ? B.gapHot : B.gap) && r.chance(B.p)) { clDone = true; A.clT = s.t; A.clN = (A.clN || 0) + 1; scenes.push(cloneScene(s, A)); }
      const o1 = py.once ? Math.round(Math.max(0, grow) * (payUsers(A.users, hitK(A), hitE(A)) / Math.max(1, A.users)) * (A.price || 2) * py.once * BM.revK(A, A.pay) * BM2.revK(A) * pi) : 0; A.onceM = o1; /* QA 12-20: 채널 배율 */
      mr += mrr(s, A); onceIn += o1; srv += appServer(s, A); BM2.msTick(s, A, Math.round((mrr(s, A) + o1) * subK(s)), notes); /* 12-21 묶음 B: 이정표 */
      if (A.best >= 30 && A.users < 8 && !A.lowN) { A.lowN = 1; notes.push(`'${A.nm}' 사용자가 한 자릿수로 줄었다. 접을지 고민해야 할 때`); }
      logApp(s, A);
    }
    if (outN) { notes.push(`새벽 3시 서버 장애${outN > 1 ? ` ${outN}번` : ""}: ${outLost ? `앱 사용자 ${outLost}명 이탈` : "이탈한 사용자는 없었다"}${employed(s) ? ", 다음 날 회사에서 졸았다" : ""}`); if (employed(s)) applyEff(s, { eye: 1 }); }
    const aiCall = Math.round(appAiCall(s));
    BM.monthV(s, liveApps(s).filter(onAir), (v, n) => expense(s, `바이브코딩 ${n}`, v), notes); /* 12-20 BM: 장터 연회비 · 도메인 연장 */
    income(s, "바이브코딩 구독 매출", Math.round((mr + onceIn) * subK(s))); /* 12-17 하락형: 비슷한 앱이 늘어 구독 값이 눌린다 */ V.onceIn = onceIn; // 한 번 구매 매출은 반복 수입(5단계 조건)에 넣지 않는다
    CV.yearNote(s, "vibe", V, notes, { hold: (y) => `바이브코딩: 시작한 지 ${y}년. 아직 AI로 이걸 만들 줄 아는 사람이 적어서, 부르는 값이 그대로 통해요.`, down: (y, p) => `바이브코딩: 시작한 지 ${y}년. AI로 만드는 사람이 부쩍 늘었어요. 같은 일에 받는 값이 작년보다 ${p}% 내려갔어요.`, floor: (y) => `바이브코딩: 시작한 지 ${y}년. 값은 더 내려가지 않아요. 오래 맡겨 온 손님들이 이 선을 받쳐 줘요.` }); /* 12-17 하락형: 일어난 일만 한 줄 */
    if (V.bigFree > 0) V.bigFree--;
    // 4) 도구·서버·하청 + 12-01 AI 비용(코디 구독 + 작업 사용량 + 앱 AI 호출비, 요금 인상 배율 aiX)
    if (r.chance(0.06)) { const old = toolCost(s); V.tp = clamp(V.tp * r.pick([0.8, 1.2, 1.3, 1.5]), 0.7, 1.8); if (V.tool) notes.push(`코디 구독료 변경: 월 ${won(old)} → ${won(toolCost(s))}`); }
    if (V.tqT > 0 && --V.tqT === 0) V.tq = 1;
    const ai = appCost(s); ai.call = aiCall; ai.total = ai.tool + ai.work + ai.call; V.aiLast = ai; V.aiUse = 0;
    expense(s, "바이브코딩 AI 비용", ai.total);
    expense(s, "바이브코딩 도구·서버", srv + (V.tool || liveApps(s).length ? Math.round(1 * pi) : 0));
    if (V.agent) expense(s, "바이브코딩 하청", Math.round(agentRate(s) * (ret + mr + onceIn) + 50 * pi));
    // 5) 의뢰 들어오기(수요 시기·평판·후기)
    for (const o of V.offers) o.exp--;
    const gone = V.offers.filter((o) => o.exp <= 0).length; V.offers = V.offers.filter((o) => o.exp > 0);
    if (gone) notes.push(`답장이 늦어 의뢰 ${gone}건이 다른 개발자에게 갔다`);
    const lead = SEASON[s.cal - 1] * (s.era?.winter ? 0.85 : 1) * (V.site ? 1 : 0.4) * (0.25 + V.rep / 60 + Math.min(20, V.refs) * 0.03) * ((SYN.on(s, "vb_uc") || SYN.on(s, "vb_space")) ? 1.15 : 1);
    // 11-26 수주가 들쭉날쭉: 0건인 달, 2~3달 가뭄. 3년 차부터는 경쟁자가 늘어 문의가 서서히 준다
    const dm = domOf(V), CD = VB_CH.dry, lead2 = lead * leadComp(s) * (1 + tx(s, "lead"));
    let dryNow = false;
    if (V.dry > 0) { V.dry--; dryNow = true; notes.push(V.dry > 0 ? "문의 가뭄이 이어진다. 메일함이 조용하다" : "문의 가뭄 끝자락. 이번 달도 새 문의는 없다"); }
    else if (V.lv >= 2 && r.chance(Math.min(0.2, CD.start * Kt(s)))) { V.dry = r.int(CD.len[0], CD.len[1]) - 1; dryNow = true; notes.push("문의가 뚝 끊겼다. 몇 달 갈지 모른다"); }
    else if (r.chance(Math.min(0.5, CD.zero * Kt(s)))) { dryNow = true; if (lead2 >= 0.8) notes.push("이번 달은 새 문의가 한 건도 없다"); }
    const roll = (x) => Math.floor(x) + (r.chance(x % 1) ? 1 : 0);
    const w = V.lv >= 4 ? (V.niche ? ["pkg", "pkg", "post", "post", "market"] : ["post", "post", "market"]) : V.lv === 3 ? ["post", "market", "market", "friend"] : V.lv === 2 ? ["market", "market", "friend"] : ["friend"];
    if (VR.VB_RPG_ON && V.rpg) { rpgOf(s, V); boomTick(s, notes); } // QA 12-15: 붐 시작·마감을 달 마감 문의보다 먼저(문의는 다음 달 붐을 본다)
    if (!dryNow) {
      if (!dm.on) { const nLead = Math.min(3, roll(lead2)); for (let i = 0; i < nLead && V.offers.length < 5; i++) makeOffer(s, r, r.pick(w), undefined, s.t + 1); }
      else { // 도메인 시대: 밖 문의는 줄고, 고른 도메인마다 문의가 따로 들어온다
        const L = []; for (let i = roll(lead2 * domOutMul(s)); i > 0; i--) L.push(null);
        for (const k of dm.picks) for (let i = roll(lead2 * VB_CH.dom.lead); i > 0; i--) L.push(k);
        for (const k of r.shuffle(L).slice(0, 3)) if (V.offers.length < 5) makeOffer(s, r, r.pick(w), k, s.t + 1);
      }
    }
    // 11-26 도메인 이해도: 회사·인맥·배우자·다른 투잡으로 달마다 오른다
    if (dm.on) for (const k of dm.picks) { const g = domGain(s, k); if (g > 0) domAdd(s, k, g, notes); }
    // 6) 겸직 눈치
    if (employed(s) && V.rets.length + (liveApps(s).length ? 2 : 0) >= 3 && r.chance(V.ok ? 0.03 : 0.07)) { applyEff(s, { eye: 2 }); notes.push("점심시간마다 노트북을 여는 걸 팀장이 봤다(회사 눈치 +)"); }
    if (SYN.on(s, "vb_night")) s.hp = clamp(s.hp - 2, 0, s.hpMax);
    if (V.bomb && r.chance(0.12)) { V.bomb = 0; V.rep = clamp(V.rep - 15, 0, 100); const lost = V.rets.pop(); scenes.push({ kind: "story", tag: "바이브코딩", title: "들켰다", text: `조용히 고쳤던 보안 구멍을 고객의 지인이 찾아냈다. "왜 말 안 했어요?" ${lost ? `${lost.nm} 유지보수가 끊겼고, ` : ""}재능마켓 후기에 별 하나가 박혔다.`, choices: [{ t: "계속", eff: { mental: -8 }, text: "" }] }); }
    if (V.hide && employed(s) && V.lv >= 3 && r.chance(0.04)) { V.hide = 0; applyEff(s, { eye: 12 }); notes.push("인사팀이 사업자등록 기록으로 미신고 겸직을 찾아냈다(회사 눈치 +12)"); }
    // 7) 이번 달 이익
    const sum = (o, ks) => ks.reduce((a, n) => a + (o[n] || 0), 0);
    const rev = sum(M.inc, MONEY.inc), profit = rev - sum(M.exp, MONEY.exp), rec = ret + mr; /* 12-17 QA 지적: rec 는 시장 배율 전 값(rev 는 뒤). 맞추면 단계 조건 · 하청 수입이 바뀌어 밸런스를 다시 재야 해서 전체 밸런스 때 */
    V.last = { rev, profit, ret, mrr: mr, once: onceIn, srv, ai: ai.total, q, need, fx: V.fx, tool: toolCost(s) };
    V.hist.push(Math.round(profit)); V.revH.push(Math.round(rev)); V.recH.push(Math.round(rec));
    for (const h of [V.hist, V.revH, V.recH]) if (h.length > 24) h.shift();
    V.goodM = profit >= VB_BAL.devGood * pi && employed(s) ? V.goodM + 1 : 0; // 연속으로 센다
    V.recStreak = rec >= VBS.LV5_REC * pi && rec >= rev * 0.4 ? V.recStreak + 1 : 0;
    V.fx = 0; V.as = Math.max(0, V.as - 0.5); if (V.debt > 0) V.debt--;
    V.rep = clamp(V.rep * 0.995, 0, 100);
    // 8) 단계 오르기
    const a3 = avg3(V), bc = bestCase(V);
    const up = V.lv === 1 ? V.site && V.refs >= 3 : V.lv === 2 ? a3 >= 100 * pi && V.rets.length >= 1 : V.lv === 3 ? bc[1] >= 3 && a3 >= VBS.LV4_NET * pi : V.lv === 4 ? V.recStreak >= 3 : false;
    if (up) {
      V.lv++; if (V.lv === 4 && !V.niche) V.niche = bc[0];
      notes.push(`바이브코딩 Lv${V.lv} ${LV[V.lv].n}! 풀린 것: ${LV[V.lv].unlock}`); log(s, `바이브코딩 Lv${V.lv} ${LV[V.lv].n}`, "work");
      if (V.lv >= 3) MGP.event(s, "vibe5", { job: "vibe", up: V.lv, ind: V.niche || bc[0] || "", n: V.rets.length }, s.t); /* 12-20 미니게임 페이즈: 유지보수 고객이 생긴 뒤 단계가 오른 달 */
    } else if (V.lv >= 3 && s.t >= VB_MG5.t0 && V.rets.length >= VB_MG5.rets && s.t - (+s.mgp?.once?.vibe5 || -99) >= VB_MG5.gap && u01(`${vbKey(s)}:mg5:${s.t}`) < VB_MG5.p) MGP.event(s, "vibe5", { job: "vibe", up: 0, ind: V.niche || bc[0] || "", n: V.rets.length }, s.t); /* 12-20 요청이 몰린 달(해시라 난수 차례를 안 바꾼다 · 지난 판에서 VB_MG5.gap 달 뒤부터) */
    if (VR.VB_RPG_ON && V.rpg) for (const t of V.rets) notes.push(...gxpAdd(s, VR.tagOf(t.nm).split(".")[0], VR.VB_RPG.xp.ret).map((x) => `바이브코딩 ${x}`)); // 12-15 분야 RPG: 유지보수 계약 달마다
    VBS.tick(s, scenes); // 11-30 단계 해금 장면(스위치가 꺼져 있으면 바로 돌아간다)
    // 9) 장면
    // 11-26 도메인의 시대: 3년 차 예고(수치 그대로), 6년 차 본 사건
    if (!dm.on && s.t >= VB_CH.dom.onT) { dm.pre = 1; dm.on = s.t; scenes.push(domScene(s)); }
    else if (!dm.pre && s.t >= VB_CH.dom.preT) { dm.pre = 1; scenes.push({ kind: "story", tag: "바이브코딩", title: "\"만드는 건 이제 다 하잖아요\"", text: "견적 상담 끝에 발주처 담당자가 말했다. \"만드는 건 이제 다 하잖아요. 저희 업계를 아시는 분을 찾고 있어요.\" 이번 건은 그대로 계약했다. 그 말이 며칠 귀에 남았다.", choices: [{ t: "계속", eff: {}, text: "" }] }); }
    if (!scenes.some((x) => x?.tag === "바이브코딩")) {
      if (V.site && V.lv <= 2 && !V.seen.includes("e02")) scenes.push(vbEvent(s, r, "e02"));
      else if (V.m === 2 && !V.seen.includes("e03")) scenes.push(vbEvent(s, r, "e03"));
      else if (V.scope !== "tight" && V.projects.some((p) => !p.own && !p.fight && p.creep >= VB_F30.fight)) { const p = V.projects.find((x) => !x.own && !x.fight && x.creep >= VB_F30.fight); p.fight = 1; scenes.push(scopeScene(s, p)); }
      else if (V.lv >= 2 && (V.rets.length || liveApps(s).length) && s.t - (V.mdT ?? -99) >= VB_F30.model.gap && r.chance(VB_F30.model.p)) { V.mdT = s.t; scenes.push(modelScene(s)); }
      else if (V.lv >= 2 && V.m > VB_APP.ai.trial && s.t - (V.aiT ?? 0) >= VB_APP.ai.hikeGap && (V.aiX || 1) < VB_APP.ai.hikeMax && r.chance(VB_APP.ai.hikeP)) { V.aiT = s.t; scenes.push(aiPriceScene(s)); } // 12-01 코디 요금 인상(몇 년에 한 번)
      else if (r.chance(V.lv >= 2 ? 0.22 : 0.12)) { const sc = vbEvent(s, r); if (sc) scenes.push(sc); }
    }
    if (VR.VB_RPG_ON && V.rpg) rpgTick(s, r, notes, scenes); // 12-15 분야 RPG 묶음 2: 연결·게임 문·벽 장면·출강(사건 뒤라 사건 빈도를 안 건드린다)
    VO.tick(s, scenes); /* 12-20 내 것을 만들어야 한다: 거래처 한마디 · 13~15년 차 갈림길 · 남의 일 없는 달 */
    BM2.tick(s, r, scenes, liveApps(s).filter(onAir), notes); /* 12-21 재미 손질: 칭찬은 두 해에 한 번만 장면, 나머지는 notes 한 줄 · 12-21 묶음 B: 사용자 목소리 카드(QA: 내 것 장면 뒤 · 그달 바이브 장면이 있으면 다음 달) */
    return Math.round(profit);
  },
  idle(s) { for (const A of liveApps(s)) A.users = Math.round((A.users || 0) * 0.85); },
  value(s) { if (!s.vibe) return 0; return liveApps(s).filter(onAir).reduce((a, A) => a + Math.max(0, Math.round(((mrr(s, A) + (A.onceM || 0)) * subK(s) - appServer(s, A) - appAiCall(s, A)) * 10)), 0); },
  passive(s) { const V = s.vibe; if (!V?.agent) return 0; const a6 = (h) => { const x = (h || []).slice(-6); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0; }; return Math.max(0, Math.min(a6(V.hist), a6(V.recH) * (1 - agentRate(s)) - 50 * SYN.pi(s))); }, // 12-15 대표 결정(안 A, 라이브 규칙): 하청이 실제로 맡는 반복 수입(유지보수+구독)에서 하청 몫(30% + 월 50만)을 뺀 것만. 외주 수주·만들기는 내가 하는 일이라 빠진다. 순이익 6달 평균을 넘지 않는다
  slot: (s) => !!s.vibe?.agent,
  todos(s) {
    const V = s.vibe, t = [], n = fixNeed(s);
    if (n > 0 && V.fx < n) t.push({ lv: V.fx < n * 0.5 ? 2 : 1, text: `바이브코딩 유지보수 ${V.fx}/${n}` });
    for (const p of V.projects) { if (p.own) { if (p.own !== "app") t.push({ lv: 1, text: `${p.nm} 만들기 ${p.done}/${p.need}` }); } else if (p.due <= 0) t.push({ lv: 2, text: `${p.nm} 마감 ${p.due < 0 ? "지남" : "이번 달"} ${p.done}/${p.need}` }); }
    if (V.offers.length) t.push({ lv: 0, text: `바이브코딩 의뢰 ${V.offers.length}건 답장 대기` });
    if (V.dom?.on && !V.dom.picks.length) t.push({ lv: 1, text: "바이브코딩 도메인 고르기(화면의 '도메인' 칸)" });
    return t;
  },
  stopWhy: (s) => (s.vibe.agent ? "하청 계약을 먼저 해지하세요" : liveApps(s).some(onAir) ? "켜 둔 앱을 먼저 접으세요" : null), // 12-02 QA: 켜 둔 앱 값이 접은 뒤에도 순자산에 남았다
  eff(s, e, out) {
    const V = s.vibe; if (!V) return;
    if (e.vb_tech) { V.tech = clamp(V.tech + e.vb_tech, 0, 100); out.push(`기술 이해 +${e.vb_tech}`); }
    if (e.vb_rep) { V.rep = clamp(V.rep + e.vb_rep, 0, 100); out.push(`개발 평판 ${e.vb_rep > 0 ? "+" : ""}${e.vb_rep}`); }
    if (e.vb_cost) { expense(s, "바이브코딩 도구·서버", e.vb_cost); out.push(`돈 −${won(e.vb_cost)}`); }
    if (e.vb_lecture) { income(s, "바이브코딩 강의", e.vb_lecture); out.push(`강사료 +${won(e.vb_lecture)}`); }
    if (e.vb_extra) { income(s, "바이브코딩 외주", e.vb_extra); out.push(`추가 수정비 +${won(e.vb_extra)}`); }
    if (e.vb_tool !== undefined) { V.tool = e.vb_tool; out.push(`도구: ${TOOL[V.tool].n}`); }
    if (e.vb_tq) { V.tq = e.vb_tq; V.tqT = 6; out.push(`작업 속도 ${e.vb_tq > 1 ? "+" : "−"}${Math.round(Math.abs(e.vb_tq - 1) * 100)}% (6개월)`); }
    if (e.vb_spec) { const p = newestPaid(V); if (p) { if (e.vb_spec > 0) { p.spec = true; out.push("수정 요청 위험 ↓"); } else { p.vague = true; p.done += 1; out.push("진도 +1 · 수정 요청 위험 ↑"); } } }
    if (e.vb_need) { const p = newestPaid(V); if (p) { p.need += e.vb_need; out.push(`작업 +${e.vb_need}`); } }
    if (e.vb_cut) { const p = newestPaid(V); if (p) { const rest = p.price - p.dep; p.price = Math.round(p.dep + rest * e.vb_cut); out.push(`잔금 ${won(rest)} → ${won(p.price - p.dep)}`); } }
    if (e.vb_users) { const tg = (V.apps || []).find((x) => x.id === s._vbEv?.app && onAir(x)), L = tg ? [tg] : liveApps(s).filter(onAir); let d = 0; for (const A of L) { const x = Math.round(A.users * e.vb_users); A.users = Math.max(0, A.users + x); d += x; } if (L.length) out.push(`앱 사용자 ${d >= 0 ? "+" : ""}${d}`); } // 12-01 사건이 짚은 앱(없으면 운영 중 앱 모두)
    if (e.vb_offer) { const o = makeOffer(s, R(s), e.vb_offer); out.push(`새 의뢰: ${o.nm}`); }
    if (e.vb_bomb) V.bomb = 1;
    if (e.vb_ban) V.ban = 1;
    if (e.vb_ok) { V.ok = 1; V.hide = 0; out.push("겸직 허가"); }
    if (e.vb_hide) V.hide = 1;
  },
  choose: {
    vb_cls(s, r, i, ok, sc) { return clsPick(s, i, sc); },
    vb_late(s, r, i, ok, sc) { return latePick(s, i, sc); }, // 12-15 묶음 6: 신분야 개척 · 첫 코드의 10년(끈 판은 이 장면이 없다) // 12-15 묶음 5: 1·2차 전직 장면(끈 판은 이 장면이 없고, 불려도 아무것도 안 한다)
    vb_rpg(s, r, i, ok, sc) { // 12-15 분야 RPG: 첫 파일럿 '무엇을 만들까'
      const V = s.vibe, R = V?.rpg; if (!VR.VB_RPG_ON || !R) return [];
      if (sc?.vbRpg === "game") { if (i !== 0 || R.po.game) return []; R.po.game = 1; log(s, "바이브코딩: 첫 게임을 만들었다", "work"); return ["첫 게임을 만들었다", ...gxpAdd(s, "game", VR.VB_G.xp.link)]; } // 12-15 묶음 2: 게임 개척 문
      if (sc?.vbRpg !== "pilot") return [];
      const P = VR.PILOT[i] || VR.PILOT[0], f = P.tag.split(".")[0]; R.f0 = f; R.focus = f; R.fT = s.t;
      const p = V.projects.find((x) => x.id === sc.vbPid) || V.projects.find((x) => /^요가원 /.test(x.nm || "") && !x.own);
      if (p) { p.nm = P.nm; p.f = f; p.ft = P.tag; p.sk = VR.stackFor(f, `${s.seed ?? 0}:${p.id}:${p.nm}`); }
      return [`첫 작품: ${P.nm}`, `간판 분야: ${VR.fieldN(f)} (이 분야 의뢰가 더 자주 온다)`];
    },
    vb_wall(s, r, i, okv, sc) { // 12-15 분야 RPG 묶음 2: 벽 장면. 0·1 판정(재료 셋이면 쉽다) · 2 한 달 묵힘. 그 벽 앞이 아니면 아무 일도 없다(QA: 같은 장면이 두 번 쌓여도 다음 벽을 건너뛰지 않게)
      const R = s.vibe?.rpg, f = sc?.vbF; if (!VR.VB_RPG_ON || !R || !VR.FIELDS[f] || !VR.atWall(R, f) || VR.wallN(R, f) !== sc.vbW) return [];
      const L = (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }), nm = VR.wallName(f, L.n);
      if (i === 2) return ["이번 배포는 한 달 미뤘다"];
      if (!okv) { L.re = s.t + VR.VB_G.wall.re - 1; L.f = (L.f || 0) + 1; /* QA 12-15: 고르는 때는 달 마감 뒤(s.t 가 이미 +1) → 막힌 달 + 3달째 마감에 다시 */ R.wf = (R.wf || 0) + 1; log(s, `바이브코딩 ${FN(f)} '${nm}'에 막혔다`, "work"); return [`${FN(f)} '${nm}'에 막혔다`, "모은 재료는 남았다"]; }
      L.n++; L.m = {}; L.re = 0; R.pt = (R.pt || 0) + 1; log(s, `바이브코딩 ${FN(f)} '${nm}'을 넘었다`, "work");
      return [`${FN(f)} '${nm}'을 넘었다`, `${FN(f)} Lv${VR.gLv(R, f)} ${VR.lvName(VR.gLv(R, f))}`, ...gxpAdd(s, f, VR.VB_G.xp.wall)];
    },
    vb_own(s, r, i, ok, sc) { return VO.pick(s, i, sc); },
    vb_voice(s, r, i, ok, sc) { return BM2.pick(s, scApp(s, sc), i, sc); }, /* 12-21 묶음 B: 사용자 목소리 */ /* 12-20 내 것을 만들어야 한다 */
    vb_clone(s, r, i, ok, sc) { // 12-01 앱 공방: 앱 id 기준, 대응 넷(cut · upd · sell · ignore)
      const A = scApp(s, sc), B = VB_COMP_K.b; s._vbClone = null; if (!A || !onAir(A)) return [];
      const k = pickKey(sc, i) || ["cut", "upd", "sell", "ignore"][i] || "ignore";
      if (k === "sell") { const x = sellApp(s, A.id); return x.ok ? [`'${A.nm}' 매각 +${won(x.amt)}`] : [x.msg]; }
      const w = B.w[["cut", "upd", "sell", "ignore"].indexOf(k)] ?? 1; A.clW = Math.round(((A.clW || 0) + w) * 10) / 10;
      const out = [`비슷한 앱 영향 ${Math.round((1 - appClone(A)) * 100)}% (사용자 한도)`];
      if (k === "cut") { A.price = Math.max(1, Math.round((A.price - B.cut) * 10) / 10); out.push(PAYS[A.pay]?.fixP ? "광고를 줄였다" : `값 ${A.price}만`); }
      if (k === "upd") { s.apNext = (s.apNext || 0) - 2; A.buzz = Math.min(60, (A.buzz || 0) + 10); out.push("다음 달 행동력 −2", "화제 +10"); }
      return out;
    },
    vb_ev(s, r, i, ok) {
      const V = s.vibe, ev = s._vbEv?.id, pi = SYN.pi(s), out = [];
      if (ev === "e02") {
        if (i === 0) { V.projects.push({ id: "P" + (++V.seq), ch: "friend", ind: "fit", nm: "요가원 수업 예약 페이지", price: 0, dep: 0, need: 2, done: 0, due: 4, creep: 0, mood: 0, vague: false, logo: true, spec: true }); out.push("요가원 의뢰 수주(무료·로고 사용 동의)"); }
        else if (ok) { const price = r5(30 * pi), dep = Math.round(price * 0.3); V.projects.push({ id: "P" + (++V.seq), ch: "friend", ind: "fit", nm: "요가원 수업 예약 페이지", price, dep, need: 3, done: 0, due: 4, creep: 0, mood: 0, vague: false }); income(s, "바이브코딩 외주", dep); out.push(`요가원 의뢰 수주 · 착수금 ${won(dep)}`); }
        if (VR.VB_RPG_ON && V.rpg && !V.rpg.pk && (i === 0 || ok)) { V.rpg.pk = 1; s.sceneQ = s.sceneQ || []; s.sceneQ.unshift(VR.pilotScene("P" + V.seq)); } // 12-15 분야 RPG: 첫 파일럿 '무엇을 만들까'
      }
      if (ev === "e05" && i === 0) { const fee = r5((ok ? 30 : 15) * pi); V.rets.push({ id: "R" + (++V.seq), nm: "단골 고객 사이트", ind: "shop", fee, t: s.t }); out.push(`유지보수 계약 월 ${won(fee)}`); }
      if (ev === "e05" && i === 1) { V.as += 2; out.push("무상 AS +2(유지보수 일 +1)"); }
      if (ev === "e08") {
        if (i === 0) { V.niche = V.niche || "academy"; V.cases.academy = (V.cases.academy || 0) + 1; for (let k = 0; k < 2; k++) { const o = makeOffer(s, r, V.lv >= 3 ? "post" : "market"); o.ind = "academy"; o.nm = `학원 ${r.pick(INDS.academy.jobs)}`; if (VR.VB_RPG_ON && V.rpg) VR.tagObj(o, s.seed ?? 0); } out.push("업종: 학원 · 학원 의뢰 2건"); }
        else { for (let k = 0; k < 3; k++) makeOffer(s, r, V.lv >= 3 ? "post" : "market"); out.push("의뢰 3건"); }
      }
      if (ev === "x5") {
        const p = newestPaid(V); if (!p) return out;
        if (i === 0) { if (ok) { const mid = r5(Math.max(0, p.price - p.dep) * 0.3), fee = CH[p.ch]?.fee || 0; income(s, "바이브코딩 외주", mid); if (fee) expense(s, "바이브코딩 수수료", Math.round(mid * fee)); p.dep += mid; out.push(`중도금 +${won(mid)}`); } }
        else if (i === 1) { p.due += 1; p.need += 1; out.push("마감 +1달", "작업 +1"); }
        else { V.projects = V.projects.filter((x) => x !== p); V.rep = clamp(V.rep - 1, 0, 100); out.push(`${p.nm} 정리(착수금은 그대로)`, "개발 평판 −1"); }
      }
      if (ev === "e10" && i === 0 && !canStartApp(s)) { const A = newApp(s, { who: "biz", prob: "report", pay: "sub", total: VB_APP.mid + 10 }); A.web = true; out.push(`내 앱 출시: '${A.nm}'(보고서 자동화 구독)`); s.sceneQ = s.sceneQ || []; s.sceneQ.unshift(launch(s, r, A)); } // 12-01 앱 공방: 앱 하나를 만든다(직장인 × 자동 보고서 × 월 구독, 웹이라 심사 없음)
      if (ev === "e11" && i === 0) { const A = (V.apps || []).find((x) => x.id === s._vbEv?.app) || topApp(s); if (A) { const x = sellApp(s, A.id, offerK(s)); if (x.ok) { const amt = Math.max(100, x.amt); if (amt > x.amt) { s.cash += amt - x.amt; addMoney(s, "inc", "바이브코딩 앱 매각", amt - x.amt); V.soldAmt += amt - x.amt; } out.push(`매각 대금 +${won(amt)}`); } } }
      if (ev === "e15") { const A = (V.apps || []).find((x) => x.id === s._vbEv?.app && onAir(x)) || topApp(s); if (A) { if (i === 0) { A.focus = true; V.bigFree = 4; A.users = Math.round(A.users * 0.9); out.push(`'${A.nm}' 특화: 한동안 이탈, 이후 사용자 한도 +20%`); } else { A.price = Math.max(1, Math.round(A.price / 2 * 10) / 10); A.users = Math.round(A.users * 0.97); out.push(`'${A.nm}' 값 ${A.price}만으로`); } } }
      return out;
    },
    vb_dom(s, r, i) { const k = s._vbDom?.k; s._vbDom = null; if (i !== 0 || !k) return ["바이브코딩 화면의 '도메인' 칸에서 고른다"]; const x = pickDom(s, k); return x.ok ? [`내 도메인: ${DOMS[k].n}`, `지금 단가 ${Math.round(domPriceMul(s, k) * 100)}%`] : []; },
    vb_scope(s, r, i, ok) {
      const V = s.vibe, p = V.projects.find((x) => x.id === s._vbScope?.id), pi = SYN.pi(s); s._vbScope = null; if (!p) return [];
      p.fight = 1;
      if (i === 0) { p.need += 2; V.rep = clamp(V.rep + 2, 0, 100); s.hp = clamp(s.hp - 3, 0, s.hpMax); return ["작업 +2", "개발 평판 +2", "스태미너 −3"]; }
      if (i === 1) { if (ok) { const add = r5(Math.max(10 * pi, (p.price - (p.dep || 0)) * 0.25)); p.price += add; return [`추가 견적 +${won(add)}`]; } V.rep = clamp(V.rep - 4, 0, 100); return ["개발 평판 −4"]; }
      const cut = Math.min(p.creep, Math.max(0, p.need - p.done - 0.5)); p.need = Math.round((p.need - cut) * 10) / 10; V.rep = clamp(V.rep - 3, 0, 100); return [`작업 −${Math.round(cut * 10) / 10}`, "개발 평판 −3"];
    },
    vb_model(s, r, i, ok) {
      const V = s.vibe, o = s._vbModel || { n: 1 }, M3 = VB_F30.model; s._vbModel = null; V.mdN = (V.mdN || 0) + 1;
      if (i === 0) { V.tech = clamp(V.tech + 4, 0, 100); V.tq = M3.tq; V.tqT = 6; V.debt = 0; return ["기술 이해 +4", `작업 속도 +${Math.round((M3.tq - 1) * 100)}% (6개월)`]; }
      if (i === 1) { V.debt = M3.debtM; const out = [`기술 부채 ${M3.debtM}달: 유지보수 +${M3.debtFix}칸·장애 위험 ↑`]; let d = 0; for (const A of liveApps(s).filter(onAir)) { const x = Math.round(A.users * 0.04); A.users -= x; d += x; } if (d) out.push(`앱 사용자 −${d}`); return out; }
      if (ok) { const amt = Math.round(o.n * M3.pay * SYN.pi(s)); income(s, "바이브코딩 유지보수", amt); V.tech = clamp(V.tech + 2, 0, 100); V.debt = 0; return [`업그레이드 비용 +${won(amt)}`, "기술 이해 +2"]; }
      const lost = V.rets.pop(); V.rep = clamp(V.rep - 3, 0, 100); V.debt = Math.round(M3.debtM / 2); return [...(lost ? [`${lost.nm} 유지보수 해지`] : []), "개발 평판 −3", `기술 부채 ${V.debt}달`];
    },
    vb_store(s, r, i, ok, sc) {
      const A = scApp(s, sc), S3 = VB_F30.store; if (!A) return [];
      if (i === 0) { A.hold = S3.holdM; return [`재심사 ${S3.holdM}달 뒤 출시`]; } // 달 마감에서 한 달씩 줄고 0 이 되면 출시 판정
      if (i === 1) { A.web = true; if (A.ch === "store") A.ch = "web"; A.hold = 0; /* QA 12-20: 장터 비용을 안 내게 */ s.sceneQ = s.sceneQ || []; s.sceneQ.unshift(launch(s, r, A)); return ["웹으로 바로 출시", `사용자 한도 ×${S3.webCap} · 앞으로 심사 없음`]; }
      A.hold = 1; A.noPay = true; return ["1달 뒤 출시", `바깥 결제: 해지율 +${(S3.noPayChurn * 100).toFixed(1)}%p`];
    },
    // ── 12-01 앱 공방 장면 ──
    vb_launch(s, r, i, ok, sc) { // 출시 판정을 본 뒤: 쪽박이면 바로 대응 장면
      const A = scApp(s, sc); if (!A) return []; const V = s.vibe, out = [];
      if (pickKey(sc, i) === "post" || i === 0) { const fr = A.vd === "flop" ? tx(s, "flopRep") : 0; V.rep = clamp(V.rep + 1 + fr, 0, 100); A.buzz = Math.min(60, (A.buzz || 0) + 8); out.push(`개발 평판 +${1 + fr}`, "화제 +8"); } // 묶음 5: 쪽박도 글감
      if (A.vd === "flop" && A.st === "flop") { s.sceneQ = s.sceneQ || []; s.sceneQ.unshift(flopScene(s, A)); }
      return out;
    },
    vb_flop(s, r, i, ok, sc) {
      const A = scApp(s, sc); if (!A) return []; const k = pickKey(sc, i) || ["close", "piv", "keep"][i];
      if (k === "close") { const x = closeApp(s, A.id); return x.ok ? [`'${A.nm}' 종료`] : []; }
      if (k === "piv" && !A.piv && !appBuilding(s)) { // 문제 하나를 바꾼다: 다른 문제 세 개 중 궁합이 가장 나은 것(코디와 인터뷰 메모로 고른다)
        const V = s.vibe, L = r.shuffle(Object.keys(PROBS).filter((x) => x !== A.prob && (x !== "quiz" || quizOk(s)))).slice(0, 3).sort((a, b) => appFit(s, A.who, a) - appFit(s, A.who, b)), prob = L[0];
        const sc2 = planScore(s, { who: A.who, prob, pay: A.pay, self: A.id, sk: A.sk, ...(A.ch ? { ch: A.ch, pr: A.pr } : {}) }, r);
        A.piv = 1; A.pv = 1; V.pivN = (V.pivN || 0) + 1;
        V.projects.push({ id: "P" + (++V.seq), own: "app", piv: A.id, ind: A.ind || "biz", nm: `방향 틀기: '${A.nm}' → ${PROBS[prob].n}`, need: pivNeed(s), done: 0, price: 0, plan: { who: A.who, prob, pay: A.pay, total: sc2.total, parts: sc2.parts }, ...(A.dom ? { dom: A.dom } : {}) });
        return [`방향 틀기: ${PROBS[A.prob].n} → ${PROBS[prob].n}`, `만들기 ${pivNeed(s)}칸 뒤 다시 판정 · 기획 점수 ${sc2.total}`];
      }
      A.keep = 1; return ["켜 둔다(아주 가끔 역주행)"];
    },
    vb_server(s, r, i, ok, sc) {
      const A = scApp(s, sc); if (!A) return []; const k = pickKey(sc, i) || ["add", "wait", "hold"][i], C = VB_APP.srv;
      if (k === "add") { trN(s, "sv"); const c = sc?.cost || r5(C.cost * SYN.pi(s)); expense(s, "바이브코딩 도구·서버", c); A.buzz = Math.min(60, (A.buzz || 0) + 15); return [`서버 증설 −${won(c)}`, "화제 +15"]; }
      if (k === "wait") { A.wait = C.wait; A.buzz = Math.min(60, (A.buzz || 0) + 5); return [`대기 명단 ${C.wait}달(가입 절반)`, "화제 +5"]; }
      const lost = Math.round(A.users * C.lose); A.users -= lost; s.vibe.rep = clamp(s.vibe.rep - 4, 0, 100); return [`사용자 −${lost}`, "개발 평판 −4"];
    },
    vb_aiprice(s, r, i, ok, sc) {
      const V = s.vibe, k = pickKey(sc, i) || ["swap", "pay", "raise"][i], C = VB_APP.ai; s._vbX = null;
      if (k === "swap") { if (r.chance(C.swapP)) { V.debt = Math.max(V.debt || 0, C.swapDebt); return ["AI 비용 그대로", `코드가 군데군데 깨졌다: 기술 부채 ${V.debt}달`]; } return ["AI 비용 그대로", "갈아타기 성공"]; }
      V.aiX = Math.min(C.hikeMax, Math.round((V.aiX || 1) * C.hike * 100) / 100);
      if (k === "raise") { let d = 0; for (const A of liveApps(s).filter((x) => onAir(x) && !PAYS[x.pay]?.fixP)) { A.price = Math.min(appPriceMax(s, A), Math.round((A.price + 0.5) * 10) / 10); const x = Math.round(A.users * 0.05); A.users -= x; d += x; } return [`AI 비용 ×${V.aiX}`, "앱 값 +0.5만", `사용자 −${d}`]; }
      return [`AI 비용 ×${V.aiX}`];
    },
  },
  migrate(s, V) { if (!VR.VB_RPG_ON) dropCls(s); if (!V.v) V.v = 1; if (V.v < 2) { V.v = 2; V.scope = V.scope || "std"; V.debt = V.debt || 0; } if (V.v < 3) { V.v = 3; V.dry = V.dry || 0; } const dm = domOf(V); dm.picks = dm.picks || []; dm.u = dm.u || {}; dm.meetT = dm.meetT || {}; V.seen = V.seen || []; V.seenT = V.seenT || {};
    // 12-01 앱 공방(v4): 앱 하나(V.app) → 여러 앱(V.apps). 예전 앱은 첫 앱으로, 판정은 지금 사용자 수로 어림(미지근 · 입소문 · 대박)
    V.apps = Array.isArray(V.apps) ? V.apps : []; V.appLog = Array.isArray(V.appLog) ? V.appLog : []; V.appN = V.appN || V.apps.length; V.appMade = V.appMade || 0; V.hits = V.hits || 0; V.aiUse = V.aiUse || 0; V.aiX = V.aiX || 1; if (V.trend === undefined) V.trend = null; if (V.ask === undefined) V.ask = null;
    if (V.app) {
      const O = V.app, u = O.users || 0, vd = u >= 150 ? "hit" : u >= 60 ? "buzz" : "meh", who = WHO[O.dom] ? O.dom : WHO[O.ind] ? O.ind : "biz", prob = O.ind === "biz" ? "report" : O.dom ? "crm" : O.ind === "academy" ? "att" : "rsv";
      const A = { id: "A" + (++V.appN), nm: "", who, prob, pay: "sub", ai: !!PROBS[prob].ai, st: "live", vd, users: u, price: O.price || 2, buzz: O.buzz || 10, clW: O.clW || 0, clN: O.clN || 0, t0: O.t0 ?? 0, lt: O.t0 ?? 0, best: Math.max(O.best || 0, u), sc: VB_APP.mid, ind: O.ind || "biz", focus: !!O.focus,
        ...(O.dom ? { dom: O.dom } : {}), ...(O.web ? { web: true } : {}), ...(O.noPay ? { noPay: true } : {}), ...(O.sp ? { sp: O.sp } : {}), ...(O.spTo ? { spTo: O.spTo } : {}), ...(O.clT !== undefined ? { clT: O.clT } : {}), ...(!O.live && O.hold > 0 ? { hold: O.hold } : {}) };
      A.nm = appName(s, who, prob); V.apps.push(A); if (!(A.hold > 0)) logApp(s, A); else A.vd = null; // 심사 대기 중이던 앱은 재심사가 끝나면 판정
      delete V.app;
    }
    delete V.storeAsk;
    for (const p of V.projects || []) if (p.own === "app" && !p.plan && !p.piv) p.plan = oldPlan(p);
    if (V.v < 4) V.v = 4;
    if (VR.VB_RPG_ON) rpgOf(s, V); }, // 12-15 분야 RPG: 끈 채 저장한 판은 지난 납품으로 채운다
  milestones: [
    { key: "vb_auto", title: "회사 일을 코디가 했다", test: (s) => employed(s) && (s.vibe?.builds || 0) >= 1 && !(s.vibe.projects || []).some((p) => p.own === "auto"), lines: ["월요일마다 세 시간 걸리던 보고서 정리가 버튼 하나로 끝났다.", "\"이거 어떻게 했어?\" 옆자리가 물었다. 웃기만 했다."] },
    { key: "vb_lv2", title: "첫 외주", test: (s) => (s.vibe?.lv || 0) >= 2, lines: ["동네 가게 예약 버튼에 내가 만든 화면이 떴다.", "후기 세 줄. 포트폴리오 첫 페이지가 찼다."] },
    { key: "vb_lv3", title: "매달 들어오는 돈", test: (s) => (s.vibe?.lv || 0) >= 3, lines: ["월초마다 유지보수비가 들어온다.", "외주를 안 받은 달에도 통장이 비지 않는다."] },
    { key: "vb_app", title: "내 앱 출시", test: (s) => liveApps(s).some((A) => onAir(A) && (A.users || 0) >= 1), lines: ["알림이 울렸다. 모르는 사람이 내 앱을 쓰기 시작했다.", "출시 날 밤, 서버 그래프만 보다가 잠들었다."] },
    { key: "vb_lv4", title: "업종 전문가", test: (s) => (s.vibe?.lv || 0) >= 4, lines: ["같은 업종 사장님들이 서로 나를 소개한다.", "템플릿을 고쳐 쓰니 3주 일이 1주가 됐다."] },
    { key: "vb_lv5", title: "솔로프리너", test: (s) => (s.vibe?.lv || 0) >= 5, lines: ["유지보수와 구독만으로 생활비가 된다.", "회사 월급 없이도 달이 넘어간다. 이제는 용기가 아니라 계산의 문제다."] },
    { key: "vb_end_dev", end: true, kind: "good", epi: "퇴근 후 1인 개발사는 계속 돌아간다. 동네 가게 예약 버튼 열두 개가 내 코드다.", title: "퇴근 후 1인 개발사", test: (s) => (s.vibe?.goodM || 0) >= 24, lines: ["월 150만 원 넘는 달이 스물네 달 이어졌다. 회사도 그대로 다닌다.", "동네 가게 열두 곳의 예약 버튼이 내 코드다."] },
    { key: "vb_end_solo", end: true, kind: "good", epi: "사직서를 내고 솔로프리너가 됐다. 사원증 대신 서버 알림이 나를 깨운다.", title: "솔로프리너 독립", test: (s) => (s.vibe?.lv || 0) >= 5 && (s.fullJob === "vibe" || !!s.co?.quit), lines: ["런웨이를 계산하고 사직서를 냈다.", "사원증 대신 서버 알림이 나를 깨운다."] },
    { key: "vb_end_exit", end: true, kind: "good", epi: "주말에 만든 작은 서비스를 팔았다. 그 돈이 전세 보증금이 됐다.", title: "엑싯의 맛", test: (s) => (s.vibe?.sold || 0) >= 1, lines: ["실사 자료를 보내고 계약서에 서명했다.", "주말마다 만든 작은 서비스가 전세 보증금이 됐다."] },
    { key: "vb_close", title: "서버를 내린 밤", test: (s) => (s.vibe?.closed || 0) >= 1, lines: ["마지막 사용자에게 종료 안내 메일을 보냈다.", "MVP는 10분, 프로덕션은 10주. 문 닫는 데는 하룻밤이면 됐다."] },
  ],
  perks: [
    { id: "p_vb_prompt", n: "말로 짜는 손", line: "프롬프트 한 줄이 설계도다", pro: "바이브코딩 완성 속도 +15%", m: { vbSpeed: 1.15 }, got: "외주 납품 120건", test: (s) => (s.vibe?.delivered || 0) >= 120 },
    { id: "p_vb_ops", n: "새벽 3시의 평정심", line: "장애 알림에도 심박수가 그대로다", pro: "내 앱 장애 피해 절반", m: { vbOps: 0.5 }, got: "버그 잡기 200번 + 내 앱 유료 사용자 72명", test: (s) => (s.vibe?.fixes || 0) >= 200 && liveApps(s).some((A) => (A.users || 0) >= 72) },
  ],
  perkCine: { p_vb_prompt: "vb_lv2", p_vb_ops: "vb_app" },
  synergy: [
    { id: "vb_code", kind: "good", n: "코딩 스터디 × 바이브코딩", need: "코딩 스터디 취미 + 바이브코딩", desc: "코디 다루는 법을 같이 배운다: 완성 속도 +15%", test: (s) => isOn(s) && (s.hb?.joined || []).includes("code") },
    { id: "vb_uc", kind: "good", n: "무인카페 × 바이브코딩", need: "무인카페 + 바이브코딩", desc: "내 가게 재고·키오스크 알림을 직접 만든다: 매장마다 점검 +0.5 자동, 소상공인 의뢰 단가·문의 +", test: (s) => isOn(s) && !!s.sj?.active?.includes("ucafe") },
    { id: "vb_space", kind: "good", n: "공간 투잡 × 바이브코딩", need: "파티룸 또는 에어씨앤씨 + 바이브코딩", desc: "예약·자동 응대 봇을 직접 만든다: 지점·숙소마다 관리 +0.5 자동, 의뢰 단가·문의 +", test: (s) => isOn(s) && (!!s.sj?.active?.includes("pr") || !!s.sj?.active?.includes("airbnb")) },
    { id: "vb_num", kind: "good", n: "숫자 감각 × 내 앱", need: "숫자 60 이상 + 바이브코딩 앱 운영", desc: "해지율·LTV를 본다: 앱 해지율 −1.5%p", test: (s) => isOn(s) && liveApps(s).some(onAir) && (s.st?.num || 0) >= 60 },
    { id: "vb_night", kind: "bad", n: "새벽 장애 알림 × 회사", need: "바이브코딩 앱·유지보수 3건 이상 + 회사 다니는 중", desc: "자다가도 서버 알림: 매달 스태미너 −2", test: (s) => isOn(s) && employed(s) && ((s.vibe?.rets?.length || 0) + (liveApps(s).some(onAir) ? 2 : 0)) >= 3 },
  ],
  traits: [ // 12-09 성향 카드 숨은 특성(defs 의 카피라이터 vbPrice · 데이터 덕후 vbSpeed 에 더한다)
    { trait: "companyman", t: "사내 업무 자동화부터 해 봤다: 바이브코딩 완성 속도 +10%", m: { vbSpeed: 1.1 } },
    { trait: "infowar", t: "장애 공지부터 띄운다: 바이브코딩 장애 때 잃는 사용자 −25%", m: { vbOps: 0.75 } },
    { trait: "thumbnail", t: "완벽주의: 앱 화면을 끝없이 고친다(바이브코딩 완성 속도 −10%)", m: { vbSpeed: 0.9 } },
  ],
  spots: { cowork: ["vb_build"], market: ["vb_sell"] },
};

// ───────── 12-20 미니게임 페이즈 '이게 급해요?'(mg2/vibe5.js · 재미 재검토 5번 ②) ─────────
// 뜨는 때: 3단계(리테이너 보유자)부터 단계가 오른 달 + VB_MG5.t0 달(7년 차)부터 유지보수 계약 VB_MG5.rets 건 이상인 달에 VB_MG5.p 확률(해시, 지난 판에서 VB_MG5.gap 달 뒤부터). 한 해 판 수 한도는 mg_phase.js 가 본다.
// 대성공: 개발 평판 +VB_MG5.rep(사건 '보안 구멍'·'API 정책 변경'이 움직이는 폭 안) · 다음 달 선택지 한 장. 그 밖은 지금 그대로. 아쉬움이면 되묻는 장면.
export const VB_MG5 = { p: 0.05, gap: 24, rets: 2, rep: 2, t0: 72 }; /* 12-20 봇 40판: 판당 7.4번 · 1~6년에 몰려서 해시는 7년 차부터 · 24달 간격 */
MGP.reg("vibe5", {
  job: "vibe", kind: "ev", stat: "sense", tag: "급한 요청", name: () => "이게 급해요?",
  head: (s, d) => (d.up ? "고객이 늘자 메시지가 한꺼번에 왔다" : "퇴근길 메시지함에 열두 통이 쌓였다"),
  sub: (s, d) => `유지보수 고객 ${d.n || 2}곳. 오늘 밤 고칠 수 있는 건 다섯 개뿐이다.`,
  gain: "급한 일을 잘 골라내면 평판이 조금 올라요. 못 골라도 지금보다 나빠지지 않아요. 건너뛰면 보통 결과예요.",
  ctx: (s, d) => ({ ind: d.ind || "", n: d.n || 2 }),
  scene: (s, d) => ({ title: d.up ? "메시지함이 터졌다" : "퇴근길 메시지 열두 통", bg: "online",
    text: `${d.up ? `${LV[d.up]?.n || "다음 단계"}가 되고 나니 맡은 가게가 ${d.n || 2}곳이다.` : `유지보수를 맡은 가게가 ${d.n || 2}곳이다.`} 퇴근길에 메시지함을 열었다. 열두 통. 느낌표가 많은 것도, 'ㅎㅎ'로 끝나는 것도 있다. 오늘 밤 고칠 수 있는 건 다섯 개뿐이다.`,
    yes: "하나씩 읽고 오늘 밤 일을 고른다", no: "온 순서대로 고친다", noText: "위에서부터 차례로 열었다. 새벽 한 시에 끝났다. 급한 건 맨 아래 있었다." }),
  great(s, d, L) { const V = s.vibe; if (!V) return; V.rep = clamp(V.rep + VB_MG5.rep, 0, 100); L.push(`개발 평판 +${VB_MG5.rep}`); },
  said: (s, d, t) => ({ great: "결제가 막힌 집, 남의 이름이 보이던 집부터 고쳤다. 버튼 색은 목요일로 미뤘다. 새벽 전에 잤다.", good: "급한 건 거의 다 잡았다. 한 통은 아침에 봤다.", mid: "절반쯤 맞게 골랐다. 버튼 색을 고치는 사이 주문 알림 하나를 늦게 봤다.", fail: "느낌표 많은 것부터 고쳤다. 진짜 급한 건 아침에야 봤다." })[t] || "",
  card: () => ({ title: "\"이렇게 정리해 주시니 편하네요\"", bg: "online", text: "급한 것부터 고쳐 준 가게 사장님이 메시지를 보냈다. \"다른 사장님들한테도 이 방식 알려 주세요. 뭘 언제 고쳐 주는지 표로 있으면 좋겠어요.\"",
    choices: [{ t: "급한 일 기준표를 만들어 돌린다 (다음 달 행동력 −1)", eff: { ap: -1, stat: { write: 0.5, sense: 0.3 } }, text: "'오늘 밤 · 이번 주 · 추가 견적' 세 줄짜리 표를 만들어 고객 모두에게 보냈다.", run: (s2) => { const V = s2.vibe; if (!V) return []; V.rep = clamp(V.rep + 1, 0, 100); return ["개발 평판 +1"]; } },
      { t: "지금처럼 그때그때 본다", eff: {}, text: "고맙다고만 답했다. 표는 마음속에 있다." }] }),
  ask: () => ({ title: "\"어제 그거, 아직이에요?\"", bg: "online", text: "아침 일곱 시, 사장님 메시지다. \"어제 말씀드린 결제 화면이요. 오늘 아침에도 손님 두 분이 그냥 가셨어요.\"",
    choices: [{ t: "출근 전에 바로 고친다 (스태미너 −3)", eff: { hp: -3 }, text: "식은 커피를 들고 노트북을 열었다. 여덟 시 전에 고쳤다." }, { t: "사과하고 점심에 고친다고 답한다 (멘탈 −1)", eff: { mental: -1 }, text: "\"점심에 꼭 볼게요.\" 보내고 나서 오전 내내 마음이 쓰였다." }] }),
  news: "유지보수 메시지를 처음으로 급한 순서대로 나눠 고쳤다.",
  demo: (s) => ({ job: "vibe", up: 3, ind: s.vibe?.niche || "", n: Math.max(2, s.vibe?.rets?.length || 0) }),
});
