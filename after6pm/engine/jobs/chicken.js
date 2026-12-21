// 프랜차이즈 치킨(투자형): "알바가 그만두면 내가 튀긴다."
// 가맹 상담·정보공개서 → 점주 교육 → 1억+ 창업(대출) → 오픈 → 배달퉁 별점·플레이스 순위 → 점장·2호점 → 3형제.
// 매출에서 재료 47%(본사 물류 마진 포함)·배달 수수료와 배달비 15~17%·인건비 17%·임차료 10%를 빼면 11%가 남는다. 그 11%를 지키는 게임.
// 11-27 첫 5년 현실화(CH_REAL): 오픈 효과 석 달 → 꺼짐 → 두 해에 걸쳐 회복 → 3년 차부터 단골. 첫 해는 대출 원리금을 내면 남는 게 거의 없다.
// 돈 단위 만원. 규약: engine/jobs/README.md
import * as D from "../defs.js";
import { addMoney, log, won, gainStat, mod, creditRoom, addLoan, salary, spouseIncome, monthlySpend, quitCompany, debt, pushUnl } from "../core.js";
import * as SYN from "../syn.js";
import { makeDay } from "./dayjob.js"; // 12-13 낮의 일
const offCo = (s) => !!(s.co?.quit || s.co?.fired); // 12-05 회사를 나온 판(장면 글에서 회사 얘기를 뺀다)
// 12-05 가족에게 빌린 돈: 한 판에 두 번까지(famN) · 흑자인 달에 순이익의 20%(최소 50만)를 갚는다 · 마지막 매장을 넘기면 생활비 석 달 치를 남기고 먼저 갚는다
export const FAM = { max: 2, amt: 1000, rate: 0.2, min: 50, keepM: 3, idle: 50 };
function famPay(s, amt, keep = 0) { // 갚은 만큼 한 줄을 돌려준다(못 갚으면 빈 글). 통장이 마이너스가 되게 갚지는 않는다
  const C = s.chicken, pay = Math.min(C.famDebt || 0, Math.round(amt), Math.max(0, Math.floor(s.cash - keep))); if (!(pay > 0)) return "";
  s.cash -= pay; addMoney(s, "exp", "가족에게 갚은 돈", pay); C.famDebt -= pay;
  if (C.famDebt <= 0) { C.famDebt = 0; log(s, "가족에게 빌린 돈을 다 갚았다.", "work"); return `가족에게 빌린 돈 ${won(pay)} 갚음 · 다 갚았다`; }
  return `가족에게 빌린 돈 ${won(pay)} 갚음 · 남은 ${won(C.famDebt)}`;
}
function famIdle(s, notes) { const C = s.chicken; if (!(C?.famDebt > 0) || (s.month?.exp?.["가족에게 갚은 돈"] || 0) > 0) return; /* 12-05 QA 뒤 손질: 마지막 매장을 정리하며 이미 갚은 달(famSettle)에는 또 갚지 않는다 */ const l = famPay(s, FAM.idle, monthlySpend(s) * FAM.keepM); if (l && notes) notes.push(`치킨: ${l}`); } // 매장이 없는 달: 생활비 석 달 치가 넘는 돈에서 50만씩
function famSettle(s, out) { const C = s.chicken; if (C.stores.length || !(C.famDebt > 0)) return; const l = famPay(s, C.famDebt, monthlySpend(s) * FAM.keepM); out.push(l || `가족에게 빌린 돈 ${won(C.famDebt)}은 그대로 남았다`); if (C.famDebt > 0) out.push("남은 가족 빚은 여유가 생기는 달마다 50만씩 갚아요"); } // 마지막 매장을 넘기거나 닫을 때
import * as BR from "./chbrand.js"; // 11-23 브랜드 선택·브랜드 인기·갈아타기 제안
import * as SJ from "../sj.js"; // 초반 고생 배율(ramp)
import * as UND from "../und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 false)
import * as BZ2 from "./biz2.js"; // 12-17 사업형 공통 틀(스위치 BIZ2_ON). 이 파일 맨 끝에서 use() 로 함수를 넘긴다
import * as SP from "../space.js"; // 11-25 재계약 인상(건물주 성향)·지점 수 파손 배율·히든 길 켜짐 여부
const CH_NWK = (typeof process !== "undefined" && +process.env.CHNWK) || 0.7; // 11-27 대표 결정: 순자산에는 가게 값(보증금을 뺀 영업양수도 값)의 70%만 넣는다. 팔 때는 전액. 봇 손잡이 CHNWK
// 11-25 히든 길 '내 브랜드 독립'(hidden.js): 열린 뒤로는 가맹 본사가 없다. 재료 원가 −mat(매출 대비 %p), 본사 광고 분담금·리뉴얼 요구·본사 사건(근접 출점·영업지역·오너 논란) 없음.
// 소스 납품 수입은 hidden.js HID_REW.chicken.fix. 간판을 바꾼 날 입소문은 0에서 다시(hidden.js openPath)
export const CH_HID = { mat: 0.08 };
// 11-28 업의 이해도 효과(스위치 UND_ON). 전문(600)부터: 초보 로스(폐기) ×waste · 숨은 인건비 7% → hidLab. 장인(1,000)부터: 가맹 계약 갱신에 "장부를 펴 놓고 조건을 다시 쓴다" 선택지(chbrand.js)
export const CH_UND = { waste: 0.5, hidLab: 0.065 };
export const undPro = (s) => UND.at(s, "chicken", UND.TH.전문);
// 11-27 첫 5년 현실화(대표 지시 "치킨집 첫 5년을 좀 손봐 줘. 현실성 가미"). 숫자는 여기만 고친다. 세기 손잡이 CHRK(기본 1): 깎는 쪽(오픈 뒤 꺼짐·초보 로스·오픈 행사비·배달비·숨은 인건비·자리 운 폭)에만 곱한다
// 고치기 전(봇 400판): 오픈 첫 달부터 흑자, 적자 달 0%, 투자금 회수 19달, 5년 순자산 가운데 2.55억. 현실은 오픈 효과가 석 달이면 빠지고, 첫 해는 대출 원리금을 내면 남는 게 없고, 회수에 3년 안팎이 걸린다
// 고친 뒤 봇 값은 docs 가 아니라 이 줄에: 첫 5년 순자산 가운데 약 1.9억, 투자금 회수 가운데 33달 안팎, 넉 달째(오픈 효과가 빠진 달) 적자 가게 절반. 2회차 파이어율은 예전과 같게(단골·장기 가맹점 우대로 메운다)
const CHRK = (typeof process !== "undefined" && process.env.CHRK !== undefined && process.env.CHRK !== "" ? +process.env.CHRK : 1);
export const CH_REAL = {
  open: { m: 3, mul: 1.08, promo: 0.03 },      // 오픈 효과: 첫 석 달 주문 ×1.08(본사 오픈 행사·배달앱 '신규' 딱지) · 오픈 행사(쿠폰·전단·시식)는 점주 부담, 매출의 3%
  dip: { depth: 0.28, end: 30 },               // 오픈 효과가 빠진 넉 달째 주문 ×0.72 → 30달째까지 단골이 쌓이며 1로
  rookie: { waste: 0.045, m: 12 },             // 초보 사장 로스(폐기·기름·실수): 재료비가 매출의 4.5%p 더 → 12달에 걸쳐 0
  rider: { fresh: 0.04, old: 0.012, m: 42 },   // 배달비 점주 부담(중개 수수료와 따로): 배달 매출의 4% → 42달 뒤 1.2%(단골이 포장·전화 주문으로 넘어온다)
  hidLab: 0.07,                                // 숨은 인건비(주휴수당·퇴직금·4대 보험): 알바 인건비 +7%
  self: { save: 60, max: 3, hpFrom: 3, hp: 4 }, // 직접 튀기면 한 번에 인건비 −60만(예전 45만, 한 달 3번까지). 한 달 3번째부터는 몸이 상한다(체력 −4씩)
  luck: { sd: 0.11, up: 1.35, lo: 0.78, hi: 1.3, sv: 0.5 }, // 자리 운(열어 봐야 아는 것: 골목 동선·경쟁점): 주문 ×(1 ± 11%), 좋은 쪽은 폭이 1.35배(대박 자리). 창업 전에 상권 분석을 했으면 아주 나쁜 자리(−5.5% 밑)는 피한다
  young: 12,                                   // 문 연 지 12달이 안 된 가게: 적자가 석 달 이어져도 통장이 1년 넘게 버티면 '위험'이 아니라 '주의'
  vet: 0.5,                                    // 2호점부터(재창업 포함): 겪어 본 사장이라 오픈 뒤 꺼짐이 절반, 초보 로스 없음
  reg: { from: 42, to: 102, max: 0.07 },       // 늦게 나는 열매 1. 단골: 3년 반부터 8년 반까지 주문 +7%
  loyal: { from: 60, mat: 0.01 },              // 늦게 나는 열매 2. 장기 가맹점: 5년을 넘기면 본사 물류 단가 −1%p(리뉴얼을 거부한 매장은 빼고)
  hq: 0.09,                                    // 화면 표시용: 재료비 안에 든 본사 물류 마진(차액가맹금)이 매출의 9%쯤. 총액은 안 바뀐다
};
if (typeof process !== "undefined" && process.env?.CHRP) { const o = JSON.parse(process.env.CHRP); for (const k of Object.keys(o)) CH_REAL[k] = typeof o[k] === "object" ? { ...CH_REAL[k], ...o[k] } : o[k]; } // 봇 시험용
// 매장 나이에 따른 주문 배수: 공사·오픈 반달 0.75 → 오픈 효과 석 달 → 꺼짐 → 회복 → 단골
export function ageMul(st) {
  const R = CH_REAL, m = st.months || 0, clamp01 = (x) => Math.max(0, Math.min(1, x));
  if (m <= 0) return 0.75;
  if (st.pre && m < R.dip.end) return Math.min(1, 0.8 + 0.035 * m); // 11-27 현실화 전에 문 연 매장(예전 저장): 예전 6개월 램프 그대로, 꺼짐 없음
  if (m <= R.open.m) return R.open.mul;
  const low = 1 - R.dip.depth * CHRK * (st.vet ? R.vet : 1);
  if (m < R.dip.end) return low + (1 - low) * (m - R.open.m - 1) / Math.max(1, R.dip.end - R.open.m - 1);
  return 1 + R.reg.max * clamp01((m - R.reg.from) / (R.reg.to - R.reg.from));
}
// 화면용: 지금 단계 이름과 설명
export function ageInfo(st) {
  const R = CH_REAL, m = st.months || 0, v = ageMul(st), pc = `${v >= 1 ? "+" : "−"}${Math.abs(Math.round((v - 1) * 100))}%`;
  if (m <= 0) return { k: "build", n: "공사·오픈 준비", t: "첫 달은 반달 영업이에요" };
  if (m <= R.open.m) return { k: "open", n: "오픈 효과", t: `본사 오픈 행사로 주문이 몰려요(${R.open.m - m + 1}달 남음). 행사비는 점주 몫이에요` };
  if (st.pre && m < R.dip.end) return { k: "set", n: "자리 잡는 중", t: `주문 ${pc}. 문 연 지 ${m}달, 주문이 차오르는 중이에요` }; // 현실화 전에 문 연 매장은 꺼짐이 없다
  if (m < R.dip.end) return { k: "dip", n: "오픈 효과 빠짐", t: `주문 ${pc}. 단골이 쌓이는 ${R.dip.end}달째까지 조금씩 돌아와요` };
  if (m < R.reg.from || v <= 1) return { k: "set", n: "자리 잡는 중", t: `오픈 뒤 꺼졌던 주문이 다 돌아왔어요. ${Math.max(0, R.reg.from - m)}달 뒤부터 단골 주문이 붙어요` };
  return { k: "reg", n: "자리 잡은 가게", t: `단골 주문 ${pc}${m < R.reg.to ? `(${Math.round(R.reg.to / 12)}년 차까지 +${Math.round(R.reg.max * 100)}%)` : ""}` };
}
// 화면용: 투자금 회수까지 남은 달(최근 여섯 달 평균 순익 기준). 다 찾았으면 0, 지금 흐름으로 안 되면 null
export function payback(s, st) {
  const left = st.invested - st.cum; if (left <= 0) return { left: 0, m: 0, avg: Math.round(avgP(st)) };
  const a = avgP(st); return { left: Math.round(left), m: a > 0 && st.hist.length >= 3 ? Math.ceil(left / a) : null, avg: Math.round(a) };
}

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const BRAND = "황금닭";
// 매장 종류: 배달형 10평 / 홀+배달 20평. base = 보통 운영 때 월매출(만원, 물가 1 기준)
export const TYPES = {
  deliv: { n: "배달형 10평", base: 4100, rent: 380, dep: 2000, keyM: 1500, fit: 7000, lab: 280, crew: 4, dshare: 0.92, desc: "홀 없이 배달·포장만. 공시 창업비 5천, 실제는 1억 넘게" },
  hall: { n: "홀+배달 20평", base: 5600, rent: 650, dep: 3000, keyM: 2500, fit: 10500, lab: 450, crew: 6, dshare: 0.68, desc: "맥주 손님까지. 매출이 크지만 월세·인건비도 크다" },
};
// 공시 창업비(가맹금·보증금·인테리어·간판·주방기기) + 실제로 붙는 것(임차보증금·권리금·전기·가스·닥트·철거·소방)
export function quote(s, type, disc = 0) {
  const T = TYPES[type], pi = SYN.pi(s), fr = (s.me?.traits || []).includes("frugal") ? 0.9 : 1;
  const notice = Math.round((type === "hall" ? 7000 : 5000) * pi * BR.f(s).cost), /* 브랜드마다 공시 창업비가 다르다 */ extra = Math.round((T.fit - (type === "hall" ? 7000 : 5000)) * pi * fr);
  const total = Math.round((notice + extra) * fr) + T.dep + Math.round(T.keyM * pi) - disc;
  return { notice, extra, dep: T.dep, key: Math.round(T.keyM * pi), total };
}
// 11-21 밸런스(10개 투잡 공통 비교). 원래: 인건비 = 기본 × 최저임금 지수(해마다 +3~7%) × 물가 지수 → 물가를 두 번 곱해 10년 뒤 1호점이 적자로 돌아섰다.
// 지금: 최저임금 지수에서 물가 몫(wageInfl %p)을 빼고 실질 인상분만 쌓는다. 화면 안내(최저임금 +X%)는 그대로.
export const CH_BAL = { wageInfl: 3.5 };
// 11-22 특이 요소 3개(배달앱 깃발 광고, 5년 리뉴얼, 리뷰 이벤트). 효과 크기는 여기만 고친다.
export const CH_F30 = {
  // 깃발: 1개 월 9만(물가). 기본 2개(예전 '기타' 고정비 45만 안에 18만이 들어 있던 셈). 내 깃발 1개 = 주문 +3%(5개째부터 반), 옆 가게 깃발 1개 = −3%
  // 내가 더 많으면 옆 가게가 달마다 30% 확률로 맞불, 가끔(2.5%) 먼저 늘린다. 기본보다 많고 내가 적거나 같으면 15% 확률로 하나 줄인다
  flag: { def: 2, max: 6, cost: 9, per: 0.03, rival: 0.03, rvUp: 0.3, rvRand: 0.025, rvDown: 0.15, gap: 6 },
  // 리뉴얼: 가맹 60달마다 본사 요구. 배달형 2,500만·홀 4,000만(물가). 하면 24달 주문 +8%(대략 본전), 거부하면 낡은 매장 −3%·12달 뒤 45% 확률로 재계약 거절 통보
  renew: { every: 60, cost: { deliv: 2500, hall: 4000 }, boost: 0.08, boostM: 24, old: 0.03, wait: 12, refuseP: 0.45, late: 1.1 },
  // 리뷰 이벤트: 별점 목표 +0.12, 원가 매출의 2%. 3달 넘게 하다 끊으면 4달 동안 별점 목표 −0.12
  rev: { star: 0.12, cost: 0.02, off: 0.12, offM: 4, minM: 3 },
};
export function flagMul(st) {
  const F3 = CH_F30.flag, f = st.flags ?? F3.def, rv = st.rv ?? F3.def;
  const mine = f <= 4 ? f - F3.def : 2 + (f - 4) * 0.5;
  return clamp(1 + F3.per * mine - F3.rival * (rv - F3.def), 0.8, 1.2);
}
export function setFlags(s, id, d) { const st = s.chicken.stores.find((x) => x.id === id); if (st) st.flags = clamp((st.flags ?? CH_F30.flag.def) + d, 0, CH_F30.flag.max); }
export function toggleRev(s, id) {
  const st = s.chicken.stores.find((x) => x.id === id); if (!st) return "";
  if (st.revEv) { st.revEv = false; if ((st.revM || 0) >= CH_F30.rev.minM) { st.revOff = CH_F30.rev.offM; st.revM = 0; return `${st.name} 리뷰 이벤트 끝: ${CH_F30.rev.offM}달 동안 "이제 서비스 안 줘요?" 별점이 내려가요`; } st.revM = 0; return `${st.name} 리뷰 이벤트 끝`; }
  st.revEv = true; return `${st.name} 리뷰 이벤트 시작: 별점 +, 원가 매출의 ${Math.round(CH_F30.rev.cost * 100)}%`;
}
// 11-23 글 속 숫자가 읽는 값(효과는 그대로): 본사 논란 불매 동안 주문 ×scandal, 오토 운영(점장만·인센티브 없음) 주문 ×auto
export const CH_TXT = { scandal: 0.78, auto: 0.95 };
// 11-23 치킨집에서만 생기는 골치 4개(튀김기·라이더·닭 수급·기름). 효과 크기는 여기만 고친다
export const CH_EV2 = {
  fryer: { fix: 80, lost: 0.06, star: -0.03, close: 0.12, hp: 5 },       // 야간 출장 수리비(물가) / 한 대로 버티면 다음 달 매출·별점 / 주말 휴업
  rider: { okStar: 0.03, ngStar: -0.08, ngLost: 0.04, hp: -10, eye: 4, selfStar: 0.04, zone: 0.96 }, // 대행사 교체(말빨) / 직접 배달 / 반경 축소
  bird: { okLost: 0.02, ngLost: 0.06, soldout: 0.08, hp: 4, catchP: 0.35, fine: 100, mental: -4 }, // 메뉴 전환(마케팅) / 조기 품절 / 사입(적발 확률·위약 벌금)
  oil: { cost: 40, star: 0.04, reuse: -0.06, save: 30, kit: 15, okStar: 0.02, ngStar: -0.03 },       // 매일 교체 / 하루 더 / 산가 측정(숫자)
};
export const renewCost = (s, st) => Math.round(CH_F30.renew.cost[st.type] * BR.f(s).renew * SYN.pi(s) / 10) * 10;
// 큰돈 쓰기: 모자라면 신용대출
function payBig(s, st, v, out) {
  v = Math.round(v); const lack = v - Math.max(0, s.cash);
  if (lack > 0) { const a = Math.min(lack, Math.max(0, Math.round(creditRoom(s)))); if (a > 0) { addLoan(s, "신용대출", a, 0.065); s.cash += a; out.push(`신용대출 ${won(a)}`); } }
  s.cash -= v; addMoney(s, "exp", "치킨 리뉴얼비", v); if (st) st.invested += v; out.push(`리뉴얼비 −${won(v)}`);
}
export const LOAN_MAX = 8000; // 창업대출(정책자금+은행) 한도
export function capacity(s) { return Math.max(0, s.cash) + LOAN_MAX - (s.chicken?.loan || 0) + creditRoom(s) * 0.8; }
// 단계 5개(levels)
export const LV2_STAR = 4.75; // 12-01 대표 결정: Lv2 별점 조건 4.8 → 4.75(근무를 다 채운 매장의 별점 목표가 4.72~4.77이라 리뷰 이벤트가 사실상 강제였다). 엔진 판정·화면 글이 모두 이 값을 쓴다
export const LV = [
  { n: "가맹 상담 중", need: "상담·정보공개서 → 점주 교육 → 오픈", open: "" },
  { n: "가맹 계약서에 서명", need: `월매출 3,200만 3개월 연속 + 배달퉁 별점 ${LV2_STAR}`, open: "본사 매뉴얼·오픈 마케팅·배달퉁 입점" },
  { n: "별점 관리 사장님", need: "한 달 매출 4,200만 + 순이익 400만", open: "자사 앱 주문 할인·재주문 쿠폰" },
  { n: "가족 경영", need: "1호점 투자금 70% 회수", open: "가족 투입·직원 인센티브" },
  { n: "투자금 70% 회수", need: "매장 3곳 + 치킨 순이익이 월급의 1.5배", open: "2·3호점 출점(1호점 투자금을 다 찾은 뒤)·영업양수도" },
  { n: "치킨 3형제", need: "끝까지 왔다", open: "법인 전환·본업 전환" },
];
// 12-05 단계 속도(측정 담당 추천·대표 승인): Lv2 월매출 4,000→3,200 · Lv3 매출 5,000→4,200 · 순이익 600→400 · Lv4 1호점 투자금 100%→70% 회수.
// 2호점 문은 예전처럼 1호점 투자금을 다 찾은 뒤(Lv4 + bepFull). 이미 2곳 이상 낸 판은 그대로 열어 둔다(새 저장 항목 없이)
export const LV_K = { r2: 3200, r3: 4200, p3: 400, bep: 0.7 };
export function bepNeedOf(s, st1) { return (st1?.invested || 0) - ((s.me?.traits || []).includes("cfo") ? Math.max(0, avgP(st1)) * 6 : 0); }
export function bepFull(s) { const C = s.chicken, st1 = C?.stores?.[0]; return (C?.stores?.length || 0) >= 2 || (!!st1 && st1.cum >= bepNeedOf(s, st1)); }
const SEAS = [1.08, 0.9, 0.93, 0.95, 1.0, 1.04, 1.1, 1.08, 0.97, 1.0, 0.98, 1.12]; // 1~12월: 연말·여름 맥주 성수기, 2월 비수기
export const seas = (cal) => SEAS[(cal || 1) - 1];
// ───────── 11-30 커지면 보드 바꾸기(CH_STAGE_ON, 대표 "추천대로 2단계") ─────────
// 보드는 두 가지: 0 시작 보드(매장 열기 전, 창업 준비에 꼭 필요한 칸만) → 1 커진 보드(첫 매장을 연 달부터: 요약 한 줄 + 접힌 매장 카드).
// 한번 커지면 매장을 다 팔아도 시작 보드로 돌아가지 않는다(C.stg.sg). sn: 해금 장면을 본 단계 · nw: '새로' 표시가 남은 칸.
// 처음 재는 판(예전 저장)은 지금 단계까지 본 것으로 친다. 돈·난수에 닿지 않는다(스위치가 꺼져 있으면 C.stg 도 만들지 않는다)
export const STG_ON = D.CH_STAGE_ON;
const STG_U = {
  1: { t: "간판에 불이 들어왔다. 이제 매일 튀기고, 매일 정산한다.", L: [["이번 달 요약", "순익 · 매장 수 · 지금 챙길 것 하나를 맨 위 한 줄로", "sum"], ["매장 카드", "근무 · 알바 · 배달퉁 · 가격 · 깃발. 접힌 한 줄을 누르면 펼쳐져요", "store"], ["출점과 양수도", "1호점 투자금을 다 찾으면 2 · 3호점, 매장을 넘기거나 닫는 것도 매장 카드에서", ""]] },
};
const STG_CINE = { 1: "ch_sign" }; // 같은 달 레벨업 화보(milestones ch_sign: lv >= 1). 해금 장면을 화보에 합친다(core.js mergeUnlock)
const stgNow = (s) => { const C = s.chicken; return (C.lv || 0) >= 1 || C.stores.length || C.step >= 3 ? 1 : 0; };
export function stageOf(s) {
  const C = s.chicken; if (!C) return 0; const g = stgNow(s); if (!D.CH_STAGE_ON) return g;
  if (!C.stg) C.stg = { sg: g, sn: g }; else if (g > C.stg.sg) C.stg.sg = g;
  return C.stg.sg;
}
export function stageTick(s, notes, scenes) { // 달이 넘어갈 때: 커진 달에 해금 장면 한 번
  if (!D.CH_STAGE_ON || !s.chicken) return; const g = stageOf(s), T = s.chicken.stg;
  while ((T.sn || 0) < g) { const n = (T.sn = (T.sn || 0) + 1), U = STG_U[n]; if (!U) continue;
    T.nw = { ...(T.nw || {}), ...Object.fromEntries(U.L.filter((x) => x[2]).map((x) => [x[2], 1])) };
    notes.push(`치킨집 ${n}단계 「${LV[n].n}」 해금: ${U.L.map((x) => x[0]).join(" · ")}`);
    const title = `${n}단계 · ${LV[n].n} 해금`, L = U.L.map((x) => [x[0], x[1]]);
    if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title, text: U.t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "pub", once: "big", unl: { title, L }, mergeCine: STG_CINE[n], chUnlock: n, choices: [{ t: "확인", eff: {}, text: "" }] }); }
}
export function stageSeen(s, k) { const T = s.chicken?.stg; if (T?.nw?.[k]) { delete T.nw[k]; if (!Object.keys(T.nw).length) delete T.nw; } } // '새로' 표시를 누르면 지운다
export function stageNext(s) { // 다음 단계까지(시작 보드 맨 아래): 채울 것과 열릴 칸 이름(내용은 숨긴다)
  const C = s.chicken, g = stageOf(s);
  if (g >= 1) return { g, name: LV[Math.max(1, C.lv)].n, next: null, pct: 100, nw: { ...(C.stg?.nw || {}) } };
  const need = quote(s, "deliv", C.disc).total + 300, cap = Math.round(capacity(s));
  const items = [{ n: "창업 준비", now: C.step, need: 3, ok: C.step >= 3 }, { n: "창업 자금(대출 포함)", now: cap, need, ok: cap >= need, won: 1 }];
  const pct = Math.round(((Math.min(1, C.step / 3)) * 0.75 + Math.min(1, cap / need) * 0.25) * 100);
  return { g, name: LV[0].n, next: { name: LV[1].n, items, locks: STG_U[1].L.map((x) => x[0]) }, pct, nw: {} };
}
export function stageTest(s, unlock) { // 시험 화면용: 커진 보드로(unlock 이면 해금 장면을 돌려준다). 스위치가 켜졌을 때만
  if (!D.CH_STAGE_ON || !s.chicken) return null; const C = s.chicken; C.stg = { sg: unlock ? 0 : 1, sn: unlock ? 0 : 1 };
  if (!unlock) return null; const sc = []; stageTick(s, [], sc); return sc[0] || null;
}
export const needAp = (s, st) => (st.mgr ? 0.5 : 2);
const pi = (s) => SYN.pi(s);

// ───────── 12-13 낮의 일(dayjob.js 공통 엔진 · 글은 data/day_jobs/chicken.json) ─────────
// 회사를 다니면 점심 장사·입고 검수·구청 점검처럼 평일 낮에만 되는 일을 놓치고, 나오면 내가 직접 서서 받는다.
// 단계: 첫 매장(Lv1) 0 · 별점 관리 사장님(Lv2)부터 1 · 투자금 70% 회수(Lv4) 또는 매장 2곳부터 2. '못 간 낮'에서 바로 본업으로 가는 건 1부터.
// 본업 길 배율(perX)은 주문에 곱한다: 내가 서는 매장은 다, 점장에게 맡긴 매장은 절반만(chDayX)
export const DAYCH = makeDay({
  key: "chicken", pre: "ch_", tag: "치킨집", full: "chicken",
  get: (s) => (s.chicken?.stores?.length ? s.chicken : null),
  lv: (s) => { const C = s.chicken; return (C.lv || 0) >= 4 || C.stores.length >= 2 ? 2 : (C.lv || 0) >= 2 ? 1 : 0; },
  pay(s, v) { const C = s.chicken; s.cash += v; addMoney(s, "inc", "치킨 매출", v); if (C._dm) C._dv = (C._dv || 0) + v; else { C.profitCum += v; if (C.hist.length) C.hist[C.hist.length - 1] += v; } return v; },
  cost(s, v) { const C = s.chicken; s.cash -= v; addMoney(s, "exp", "치킨 비용", v); if (C._dm) C._dv = (C._dv || 0) - v; else { C.profitCum -= v; if (C.hist.length) C.hist[C.hist.length - 1] -= v; } return v; },
  star(s, dv) { for (const st of s.chicken.stores) st.rating = clamp(st.rating + dv, 3.4, 5); },
  num: { star: 0.02, fp: 0.45 },
});
const chDayGood = (s) => { for (const st of s.chicken.stores) st.buzz = clamp(st.buzz + 6, 0, 100); }; // 나온 뒤 단체 행사 주문을 받은 달: 동네 입소문 +6
export const chDayX = (s, st) => { const x = DAYCH.perX(s); return st?.mgr ? 1 + (x - 1) / 2 : x; };

function newStore(s, type, disc, opts = {}) {
  const C = s.chicken, n = C.stores.length + 1, q = quote(s, type, disc), T = TYPES[type];
  const pk = !C.stores.length && C.pickA ? C.pickA : null, ai = pk ? pk.ai : (C.seq + (opts.area || 0)) % 5, areaN = BR.AREAS[ai].n; if (pk && !opts.loc) opts = { ...opts, loc: pk.loc }; // 11-23 첫 매장은 내가 고른 자리
  return { id: "K" + (++C.seq), name: `${BR.name(s)} ${n}호점`, area: areaN, ai, type, rent: Math.round(T.rent * BR.AREAS[ai].rent * pi(s)), invested: q.total, dep: T.dep, equip: Math.round(T.fit * 0.45 * pi(s)),
    loc: opts.loc || 1, months: 0, rating: 4.6, buzz: 25, rank: 18, fry: 0.45, ap: 0, shifts: 0, mk: 0, crew: T.crew, crewNeed: T.crew, morale: 60,
    mgr: false, mgrIdle: 0, price: 1, app: false, flags: CH_F30.flag.def, rv: CH_F30.flag.def, revEv: false, revM: 0, revOff: 0, fam: false, inc: false, cum: 0, loss: 0, last: null, hist: [], revOk: 0, risk: opts.risk || 0, t0: s.t, stV: 1 };
}
// 12-05 성적표 평생 기록(보드 판을 누르면 뜨는 창): t0 계약한 달 · bestM·worstM 매출(rev)이 가장 높은·낮은 달 {t, v}. 번 돈은 원래 있던 cum
// 옛 저장은 처음 한 번 채운다(계약한 달은 지금 − 운영 달, 최고·최저는 지난달 매출만)
function fillStats(st, t) {
  if (st.stV) return;
  if (st.t0 == null && t != null) st.t0 = t - (st.months || 0);
  if (!st.bestM && st.last && st.last.rev != null && t != null) { st.bestM = { t: t - 1, v: st.last.rev }; st.worstM = { t: t - 1, v: st.last.rev }; }
  st.stV = 1;
}
// 화면용(저장을 건드리지 않음). t = 지금 달 번호(s.t)
export function storeStats(st, t) { let c = st; if (!st.stV) { c = { last: st.last, months: st.months, t0: st.t0 }; fillStats(c, t); } return { cum: st.cum || 0, bestM: c.bestM || null, worstM: c.worstM || null, t0: c.t0 ?? null }; }

// ───────── 12-21 자리 잡은 가게(5년 차 뒤) 사건 10개 ─────────
// 재미 검토(공간장사형 v2 6-3): 투잡 80달째 뒤로 새 치킨 장면이 없고 8년 차부터 고르는 장면 없는 달이 82~84%였다.
// 가장 오래된 매장 나이(mo)로 문을 연다(60·66·72·84·96·108·120·132·150·168달). 한 번만 오는 것과 몇 해 쉬고 다시 오는 것(gap)이 섞여 있다.
// 효과는 돈·별점·알바·입소문과 '몇 달 동안 주문 ±%'(매장 칸 bon {x, m}) 로 숫자가 보이게 한다. 다시 오는 사건은 글이 벌마다 다르다(C.ltN{사건: 본 횟수})
// 자리 잡은 가게는 사건이 조금 더 자주 온다(달마다 13% → LATE.p). 끄기(봇 견주기): CHLATE=0
export const CH_LATE = { on: !(typeof process !== "undefined" && process.env?.CHLATE === "0"), p: 0.25, from: 60,
  at: { l01: 60, l02: 66, l03: 72, l04: 84, l05: 96, l06: 108, l07: 120, l08: 132, l09: 150, l10: 168 },
  gap: { l02: 54, l03: 60, l04: 48, l06: 48, l08: 60, l09: 42 }, w: 1 };
const LATE_N = (C, k) => (C.ltN?.[k] || 0); // 이 사건을 본 횟수(글 벌 고르기)
function lateL(s, st, nm, P, C) {
  if (!st) return {};
  const y = Math.max(1, Math.floor((st.months || 0) / 12)), hall = st.type === "hall", W = (v) => won(Math.round(v * P));
  const v2 = LATE_N(C, "l02") % 3, v9 = LATE_N(C, "l09") % 3, v3 = LATE_N(C, "l03") % 3, v4 = LATE_N(C, "l04"), v6 = LATE_N(C, "l06") % 3, v8 = LATE_N(C, "l08") % 3; // 다시 오는 사건은 세 벌을 돈다
  return {
    l01: { t: "점장 해 보고 싶어요", x: `${nm} 마감 뒤, ${Math.min(y, 6)}년째 일하는 알바 반장이 앞치마를 접으며 말했다. "사장님, 저 점장 한번 해 보고 싶어요. 근무표랑 발주는 제가 다 짤 수 있어요." 지금 알바 ${st.crew}/${st.crewNeed}명, 사기 ${Math.round(st.morale)}.`,
      c: [{ t: `반장 수당을 붙여 근무표를 맡긴다 (격려금 ${W(100)})`, eff: {}, text: "반장이 근무표를 2주 먼저 짜 왔다. 빈칸이 하나도 없다." },
        { t: "\"조금만 더 같이 보자\"고 한다", eff: {}, text: "반장이 고개를 끄덕였다. 다음 주 근무표에 빈칸이 하나 생겼다." }] },
    l02: { t: ["금요일 20마리 정기 주문", "또 들어온 정기 주문", "학원 간식 정기 주문"][v2], x: v2 === 2 ? `동네 수학학원 원장님이 찾아왔다. "토요일 특강 끝나면 아이들 간식으로 순살 열 마리씩, 1년만 해 주세요. 단가는 조금만 빼 주시고요." ${nm} 토요일 오후는 손이 비는 시간이다.` : v2 ? `이번엔 길 건너 병원 야간 병동이다. "목요일 밤마다 열다섯 마리, 1년만요. 단가는 조금 빼 주시고요." ${nm} 목요일 밤은 원래 한가하다.` : `${nm} 근처 물류센터 총무팀에서 전화가 왔다. "금요일 야간조 간식으로 매주 스무 마리, 1년 계약하고 싶어요. 대신 단가는 10% 빼 주셔야 해요." 금요일 저녁은 이미 주문이 몰리는 시간이다.`,
      c: [{ t: "단가를 빼 주고 1년 계약한다", eff: {}, text: "계약서는 한 장이었다. 금요일마다 박스 스무 개가 먼저 나간다." },
        { t: "\"단가는 그대로, 대신 콜라를 얹어 드릴게요\" (말빨 판정)", check: { stat: "talk", dc: 50 }, ok: { text: "\"콜라면 됐죠.\" 단가를 지켰다.", eff: { mental: 2 } }, ng: { text: "\"다른 집은 빼 주던데요.\" 전화가 끊겼다.", eff: { mental: -2 } } },
        { t: "피크가 무너진다. 사양한다", eff: { mental: 1 }, text: "아쉬웠지만 금요일 주방은 지켰다." }] },
    l03: { t: ["길 건너 치킨집이 문을 닫았다", "골목 끝 찜닭집이 문을 닫았다", "건너편 호프집이 문을 닫았다"][v3], x: v3 === 2 ? `${nm} 건너편 호프집 사장님이 가게를 내놓았다. "맥주 손님들 이제 사장님네로 갈 거예요." 그 집 생맥주 기계와 주방 기기도 싸게 나왔다.` : v3 ? `${nm} 골목 끝 찜닭집이 문을 닫았다. 그 집 배달 손님들이 '치킨이라도' 하며 우리 가게를 누른다. 사장님이 쓰던 주방 기기도 싸게 나왔다.` : `${nm} 길 건너 치킨집 셔터에 '임대 문의'가 붙었다. 그 집 단골들이 배달앱에서 우리 가게를 누르기 시작했다. 사장님이 쓰던 튀김기도 싸게 나왔다.`,
      c: [{ t: `${["'옆집 단골 환영'", "'찜닭 손님 환영'", "'호프 손님 환영'"][v3]} 첫 주문 쿠폰을 뿌린다 (${W(60)})`, eff: {}, text: "쿠폰 300장이 열흘 만에 다 돌아왔다." },
        { t: `그 집 ${v3 ? "주방 기기" : "튀김기"}를 싸게 들인다 (${W(150)})`, eff: {}, text: v3 === 2 ? "작업대와 튀김기 한 대를 들였다. 맥주 안주 주문이 몰려도 기름 온도가 버틴다." : v3 ? "냉장 쇼케이스와 작업대를 들였다. 금요일 준비가 30분 빨라졌다." : "튀김기 한 대를 더 들였다. 금요일에도 기름 온도가 안 떨어진다." },
        { t: "그냥 둔다", eff: {}, text: "알아서 넘어오는 손님만으로도 주문이 조금 늘었다." }] },
    l04: { t: v4 ? "올해도 우수 매장 후보" : "본사 우수 매장 실사", x: v4 ? `${v4 + 1}번째 '올해의 우수 가맹점' 후보 공문이다. 지난번 실사를 왔던 슈퍼바이저가 전화로 웃었다. "올해는 1등 하셔야죠." ${nm}. 1등은 상금 ${W(200)}에 본사 광고.` : `본사에서 '올해의 우수 가맹점' 후보 공문이 왔다. ${nm}. 다음 주 화요일에 슈퍼바이저 셋이 위생·맛·응대를 본다. 1등 매장은 상금 ${W(200)}에 본사 광고에 얼굴이 나간다.`,
      c: [{ t: "일주일 동안 주방을 뒤집어 준비한다 (손재주 판정)", check: { stat: "hands", dc: 50 }, ok: { text: "후드 필터까지 새것처럼 닦았다. 슈퍼바이저가 사진을 찍어 갔다.", eff: { hp: -10 } }, ng: { text: "냉장고 라벨 하나가 날짜를 넘겼다. 아깝게 2등.", eff: { hp: -10, mental: -2 } } },
        { t: "평소 모습 그대로 보여 준다", eff: {}, text: "\"평소에도 이 정도면 좋네요.\" 장려상을 받았다." }] },
    l05: { t: "첫 알바의 동생", x: `${y}년 전 ${nm} 첫 알바였던 친구가 대학생 동생을 데리고 왔다. "형이 여기서 일을 배웠다고 해서요." 동생이 내민 이력서 맨 위에 '치킨무 담기 가능'이라고 적혀 있다.`,
      c: [{ t: "바로 뽑는다", eff: { mental: 4 }, text: "첫 근무 날, 형이 가르쳐 준 대로 박스를 접는다. 손이 빠르다." },
        { t: `자리가 차서 정중히 돌려보낸다 (치킨 한 마리 포장 ${W(2)})`, eff: { mental: 1 }, text: "\"형한테 사장님 그대로라고 할게요.\" 동네 단톡방에 그 말이 돌았다." }] },
    l06: v6 === 2 ? { t: "배드민턴 클럽 단체 주문", x: `구민체육관 배드민턴 클럽 총무가 전화했다. "수요일 밤 운동 끝나면 열다섯 명이에요. 밤 10시에 ${hall ? "자리" : "포장"} 되죠? 매주요." ${nm} 수요일 밤 10시는 마감 청소를 시작하는 시간이다.`,
      c: [{ t: "수요일 마감을 한 시간 늦춘다 (스태미너 −8)", eff: { hp: -8 }, text: "라켓 가방을 멘 열다섯 명이 들어왔다. 셔틀콕 얘기로 가게가 시끄러웠다." },
        { t: "포장 단체 할인만 해 준다", eff: {}, text: "총무가 할인 쿠폰을 클럽 단톡방에 올렸다." },
        { t: "마감 시간은 지킨다", eff: { mental: 3, hp: 4 }, text: "제시간에 셔터를 내렸다. 알바들이 반겼다." }] } : v6 ? { t: "사회인 야구단 단체석", x: `사회인 야구단 총무가 찾아왔다. "토요일 경기 끝나면 스무 명이에요. 오후 4시에 ${hall ? "단체석" : "포장 스무 마리"} 되죠?" ${nm} 토요일 오후 4시는 저녁 피크 준비 시간이다.`,
      c: [{ t: "토요일 이른 저녁을 단체 손님에게 연다 (스태미너 −8)", eff: { hp: -8 }, text: "유니폼을 입은 스무 명이 들어왔다. 홈런 친 사람이 한 마리를 더 시켰다." },
        { t: "포장 단체 할인만 해 준다", eff: {}, text: "총무가 할인 쿠폰을 단톡방에 올렸다." },
        { t: "저녁 피크라 사양한다", eff: { mental: 3, hp: 4 }, text: "주방 준비 시간을 지켰다. 저녁 피크가 매끄러웠다." }] } : { t: "조기축구회 단체석", x: hall ? `동네 조기축구회 회장님이 찾아왔다. "일요일 아침 경기 끝나면 서른 명이 갈 데가 없어요. 오전 11시에 문 좀 열어 주실래요?" ${nm} 일요일 오전은 원래 쉬는 시간이다.` : `동네 조기축구회 회장님이 찾아왔다. "일요일 경기 끝나면 운동장으로 서른 마리 배달돼요? 오전 11시요." ${nm} 일요일 오전은 원래 쉬는 시간이다.`,
      c: [{ t: "일요일 오전 장사를 연다 (스태미너 −8)", eff: { hp: -8 }, text: "일요일 11시, 땀 냄새 나는 서른 명이 \"사장님!\" 하고 들어왔다." },
        { t: "저녁 단체 할인만 해 준다", eff: {}, text: "회장님이 반쯤 웃었다. 저녁 회식은 우리 집으로 오기로 했다." },
        { t: "일요일 아침은 쉰다", eff: { mental: 3, hp: 4 }, text: "일요일 오전, 오랜만에 늦잠을 잤다." }] },
    l07: { t: `${y}년 된 튀김기`, x: `${nm} 문 연 지 ${y}년. 처음 들인 튀김기 온도계가 3도씩 틀린다. 수리 기사가 말했다. "이제 부품이 안 나와요. 고쳐도 1년이에요." 별점 ${st.rating.toFixed(2)}.`,
      c: [{ t: `새 압력 튀김기로 바꾼다 (${W(300)})`, eff: {}, text: "새 튀김기에서 첫 바구니가 올라왔다. 소리부터 다르다." },
        { t: `1년만 더 고쳐 쓴다 (${W(40)})`, eff: {}, text: "기사님이 부품을 깎아 맞췄다. \"내년엔 진짜 바꾸세요.\"" },
        { t: "온도를 손 감각으로 맞춘다 (손재주 판정)", check: { stat: "hands", dc: 55 }, ok: { text: "기름 소리로 온도를 맞췄다. 7분 30초는 몸이 안다.", eff: {} }, ng: { text: "금요일 피크에 덜 익은 닭다리가 나갔다.", eff: { mental: -3 } } }] },
    l08: { t: ["건물 주인이 바뀌었다", "옆 건물 재건축 소식", "건물주 아들이 왔다"][v8], x: v8 === 2 ? `${nm} 건물주 할머니가 건물을 아들에게 물려줬다. 아들이 서류철을 들고 들렀다. "어머니가 월세를 너무 안 올리셨더라고요." 지금 월세 ${won(st.rent)}.` : v8 ? `${nm} 옆 건물이 재건축에 들어간다. 골목에 공사 가림막이 선다. 우리 건물주도 이참에 말을 꺼냈다. "주변이 새 건물이 되면 시세가 오르잖아요." 지금 월세 ${won(st.rent)}.` : `${nm}이 든 건물이 팔렸다. 새 건물주가 인사차 들러 말했다. "월세는 시세대로 맞추려고요. 이 동네 시세가 많이 올랐더라고요." 지금 월세 ${won(st.rent)}.`,
      c: [{ t: `${y}년 장사한 기록을 들고 협상한다 (숫자 판정)`, check: { stat: "num", dc: 55 }, ok: { text: "월세를 밀린 적 없는 통장 기록을 보여 줬다. 새 건물주가 조금 물러섰다.", eff: {} }, ng: { text: "\"기록은 기록이고 시세는 시세죠.\"", eff: { mental: -3 } } },
        { t: "시세대로 받아들인다", eff: {}, text: "도장을 찍었다. 월세 이체 금액이 바뀌었다." },
        { t: `골목 안쪽 빈 점포로 옮긴다 (이전비 ${W(1200)})`, eff: { hp: -6 }, text: "간판을 떼어 백 미터를 옮겼다. 단골 절반이 새 자리를 금방 찾았다." }] },
    l09: { t: ["단골의 결혼식 뒤풀이", "단골네 아이 돌잔치", "단골 부모님 칠순"][v9], x: [`10년 넘게 금요일마다 시키던 단골이 청첩장을 들고 왔다. "사장님, 결혼식 뒤풀이 치킨은 무조건 여기예요. 100마리 되죠?"`, `결혼식 뒤풀이 때 100마리를 시켰던 그 단골이 아기 사진을 보여 줬다. "돌잔치 끝나고 친척들이 다 여기 치킨 먹고 싶대요. 이번에도 100마리요."`, `그 단골이 이번엔 부모님 손을 잡고 왔다. "아버지 칠순이에요. 처음 이 동네 왔을 때부터 먹던 맛이라서요. 100마리 부탁드려요."`][v9],
      c: [{ t: "밤새 튀겨 100마리를 맞춘다 (스태미너 −12)", eff: { hp: -12 }, text: "새벽 4시, 마지막 박스를 테이프로 붙였다. 손목이 남의 것 같다." },
        { t: "50마리만 받고 축하 치킨 다섯 마리를 얹는다", eff: { mental: 3 }, text: "\"사장님 마음까지 받았어요.\" 단톡방에 사진이 올라왔다." }] },
    l10: { t: "이 가게, 제가 받으면 안 될까요", x: `${nm} ${st.mgr ? "점장" : "알바 반장"}이 퇴근길에 머뭇거리다 말했다. "사장님, 언젠가 이 가게 넘기실 거면 저한테 넘겨 주세요. 대출은 제가 알아볼게요." 지금 넘기면 약 ${won(sellPrice(s, st))}.`,
      c: [{ t: `제값에 넘긴다 (약 ${won(sellPrice(s, st))})`, eff: { mental: 4 }, text: "열쇠 꾸러미를 건넸다. \"튀김기 온도는 3도 낮게 보세요.\" 마지막 당부였다." },
        { t: "넘기는 대신 매출 성과급을 약속한다 (매출의 1.5%)", eff: { mental: 2 }, text: "\"그럼 제 가게처럼 할게요.\" 다음 날부터 매출표를 먼저 본다." },
        { t: "아직은 내 가게다", eff: {}, text: "\"알겠습니다.\" 대답은 했는데 얼굴이 조금 굳었다." }] },
  };
}
// 매장에 '몇 달 동안 주문 ×x' 를 건다(이미 걸려 있으면 새것으로). 정산에서 곱하고, 한 달 지날 때마다 줄인다
export function lateTest(s, id) { const C = s.chicken, st = [...C.stores].sort((a, b) => b.months - a.months)[0]; return st ? scene(s, id, st) : null; } // 시험용: 자리 잡은 가게 사건을 바로 만든다
export const easeTest = (s, dg) => easeScene(s, dg || danger(s));
function bonSet(st, x, m, out) { st.bon = { x, m }; out.push(`${st.name} ${m}달 동안 주문 ${x >= 1 ? "+" : "−"}${Math.round(Math.abs(x - 1) * 100)}%`); }
function lateChoose(s, r, i, ok, st, id, out, spend, rate) {
  const C = s.chicken, P = pi(s); C.ltN = { ...(C.ltN || {}), [id]: LATE_N(C, id) + 1 };
  const mor = (d) => { st.morale = clamp(st.morale + d, 0, 100); out.push(`${st.name} 알바 사기 ${d > 0 ? "+" : ""}${d}`); };
  const buzz = (d) => { st.buzz = clamp(st.buzz + d, 0, 100); out.push(`${st.name} 입소문 ${d > 0 ? "+" : ""}${d}`); };
  const cashIn = (v, nm = "치킨 매출") => { v = Math.round(v); s.cash += v; addMoney(s, "inc", nm, v); out.push(`돈 +${won(v)}`); };
  const rent = (x) => { const a = st.rent; st.rent = Math.round(st.rent * (1 + x)); out.push(`${st.name} 월세 ${won(a)} → ${won(st.rent)}`); };
  switch (id) {
    case "l01": if (i === 0) { spend(100 * P); mor(25); if (st.crew < st.crewNeed) { st.crew = st.crewNeed; out.push(`알바 ${st.crew}/${st.crewNeed}명`); } bonSet(st, 1.03, 12, out); } else { mor(-8); if (st.crew > 0) { st.crew--; out.push(`${st.name} 알바 −1`); } } break;
    case "l02": if (i === 0) { bonSet(st, 1.035, 12, out); rate(-0.02); } else if (i === 1) { if (ok) bonSet(st, 1.045, 12, out); else out.push("정기 주문 없음"); } else out.push("정기 주문 없음 · 피크 주방 그대로"); break;
    case "l03": if (i === 0) { spend(60 * P); buzz(20); bonSet(st, 1.05, 12, out); } else if (i === 1) { spend(150 * P); st.fry = clamp(st.fry + 0.1, 0, 1); rate(0.04); out.push("튀김 품질 +10"); C.seen.e17 = s.t; } else bonSet(st, 1.02, 6, out); break;
    case "l04": if (i === 0 && ok) { cashIn(200 * P, "치킨 상금"); bonSet(st, 1.05, 12, out); out.push("본사 광고에 매장이 나갔다"); } else cashIn(50 * P, "치킨 상금"); break;
    case "l05": if (i === 0) { if (st.crew < st.crewNeed) { st.crew++; out.push(`알바 ${st.crew}/${st.crewNeed}명`); } mor(st.crew >= st.crewNeed ? 15 : 10); } else { spend(2 * P); buzz(5); } break;
    case "l06": if (i === 0) bonSet(st, 1.04, 18, out); else if (i === 1) bonSet(st, 1.02, 12, out); else out.push("일요일 오전은 그대로 쉰다"); break;
    case "l07": if (i === 0) { spend(300 * P); rate(0.05); bonSet(st, 1.03, 24, out); C.seen.e17 = s.t; } else if (i === 1) { spend(40 * P); rate(-0.02); } else if (ok) rate(0.02); else { st.lost = (st.lost || 0) + 0.06; out.push("다음 달 주문 −6%"); } break;
    case "l08": if (i === 0) rent(ok ? 0.03 : 0.12); else if (i === 1) rent(0.08); else { spend(1200 * P, "치킨 비용"); rent(-0.1); st.lost = (st.lost || 0) + 0.15; buzz(-10); out.push("옮기는 달 주문 −15%"); } break;
    case "l09": if (i === 0) { cashIn(80 * P); buzz(15); } else { cashIn(30 * P); buzz(8); } break;
    case "l10": if (i === 0) out.push(...sellStore(s, st.id, 1)); else if (i === 1) { st.inc = true; st.mgrIdle = 0; mor(20); out.push("매출 성과급 켜짐: 매출의 1.5%"); } else mor(-5); break;
  }
}
// ───────── 12-21 가게를 넘기고 회사로(개인회생 앞 마지막 갈림길) ─────────
// 파티룸 '다시 회사를 알아볼까'(pr.js easeMonth) 꼴. 카드값이 밀리기 시작했거나 버틸 달이 석 달 밑이면, 통장 경보보다 먼저 한 번(12달에 한 번).
// 고르면 모든 매장을 시세의 90%에 넘기고(창업대출은 갚는다) 2년은 다시 열지 않는다. 회사를 나온 판이면 전업 표시를 내려 재취업을 할 수 있게 한다
export const CH_EASE = { on: !(typeof process !== "undefined" && process.env?.CHEASE === "0"), f: 0.9, one: 0.75, run: 3, gap: 12, rest: 24, keep: 3 }; // keep: 넘긴 뒤 생활비 석 달 치는 남아야 장면을 낸다
function easeScene(s, dg) {
  const C = s.chicken, E5 = CH_EASE; if (!E5.on || !C.stores.length || s.t - (C.easeT ?? -99) < E5.gap) return null;
  if (!((s.debtLate || 0) >= 1 || (dg.lv >= 3 && dg.runway < E5.run))) return null;
  const net = (st, f) => sellPrice(s, st, f) - Math.min(st.loan || 0, C.loan || 0); // 넘기면 창업대출을 먼저 갚는다: 손에 남는 돈
  const all = C.stores.reduce((a, st) => a + net(st, E5.f), 0), w = [...C.stores].sort((a, b) => avgP(a) - avgP(b))[0], off = offCo(s);
  if (s.cash + all < monthlySpend(s) * E5.keep) return null; // 넘겨도 통장이 살아나지 않으면(대출이 가게 값보다 크면) 이 장면은 없다. 통장 경보가 대신 뜬다
  C.easeT = s.t;
  return { kind: "event", tag: "치킨", title: off ? "가게를 넘기고 회사로 돌아갈까" : "가게를 넘기고 월급만 남길까", onChoose: "ch_ease", chEz: { w: w.id },
    text: `${(s.debtLate || 0) >= 1 ? `카드값이 ${s.debtLate}달째 밀렸다. 석 달이면 개인회생이다.` : `통장이 버틸 날이 ${Math.max(0, Math.round(dg.runway))}달 남짓이다.`} 창업대출 ${won(C.loan)}. 매장 ${C.stores.length}곳을 지금 다 넘기면 대출을 갚고 약 ${won(all)}이 남는다.${off ? " 튀김기 앞에서 보낸 시간도 경력기술서에는 한 줄이 된다." : " 월급이 아직 있다. 가게만 내려놓으면 숨은 쉰다."}`,
    choices: [{ t: `${off ? "가게를 모두 넘기고 이력서를 다시 쓴다" : "가게를 모두 넘기고 빚부터 갚는다"} (약 +${won(all)})`, eff: { mental: 4 }, text: off ? "마지막 정산을 끝내고 노트북을 열었다. 경력기술서 맨 아래에 '치킨집 운영'이라고 적었다." : "마지막 정산을 끝냈다. 다음 날 아침, 오랜만에 알람 소리에 놀라지 않았다." },
      ...(C.stores.length >= 2 ? [{ t: `가장 약한 ${w.name}만 넘긴다 (대출을 갚고 약 +${won(Math.max(0, net(w, E5.one)))})`, eff: { mental: -2 }, text: "한 곳만 내려놓았다. 남은 가게에 힘을 모은다." }] : []),
      { t: "버틴다", eff: { mental: -4 }, text: "앞치마를 다시 맸다. 다음 달은 다르겠지." }] };
}
function easeChoose(s, r, i, ok, sc) {
  const C = s.chicken, out = [], n = sc?.choices?.length || 3; if (!C?.stores?.length) return out;
  if (i === n - 1) return ["그대로 버틴다"];
  if (i === 0) {
    for (const st of [...C.stores]) out.push(...sellStore(s, st.id, CH_EASE.f));
    C.exited = s.t; C.restT = s.t + CH_EASE.rest;
    if (offCo(s)) { s.fullJob = null; s.sideStreak = 0; out.push("재취업 알아보기: 행동에서 '재취업'을 할 수 있어요"); }
    log(s, "치킨집을 모두 넘겼다. 숨부터 돌린다.", "work"); return out;
  }
  const w = C.stores.find((x) => x.id === sc?.chEz?.w) || [...C.stores].sort((a, b) => avgP(a) - avgP(b))[0]; if (w) out.push(...sellStore(s, w.id, CH_EASE.one));
  return out;
}

// ───────── 이벤트 16개(+통장 경보) ─────────
function scene(s, id, st, extra = {}) {
  const C = s.chicken, chEv = { id, st: st?.id || null, ...extra }; s._chEv = chEv; // 11-28 사건 정보는 장면이 직접 들고 간다(chEv). 한 달에 치킨 장면이 둘 겹치면 s._chEv 하나로는 뒤 장면이 앞 장면을 덮어썼다
  const nm = st?.name || `${BR.name(s)} 매장`, P = Math.round(pi(s) * 10) / 10, E2 = CH_EV2;
  const L = {
    e01: { t: "오늘 계약하시면", best: [0], /* 12-05 '추천'은 숨은 계약 위험까지 본 선택(14일 검토)에 */ x: `가맹 상담실. 담당자가 웃는다. "오늘 사인하시면 가맹비 반값입니다." 정보공개서는 아직 받지도 않았다.`,
      c: [{ t: "정보공개서를 받고 14일을 꽉 채워 검토한다", eff: { stat: { num: 1 }, hp: -4, ap: -1 }, text: "\"영업지역 반경 500m\"… 1km가 아니다. 불리한 조항에 밑줄을 쳤다." },
        { t: "가맹거래사를 붙여 7일 만에 끝낸다 (50만)", eff: {}, text: "위약금·영업지역 조항을 고쳐 달라고 했다. 본사가 조금 물러섰다." },
        { t: "할인에 끌려 바로 서명한다 (가맹비 −500만)", eff: { mental: 2 }, text: "500만 원 아꼈다. 계약서 7쪽은 아직 안 읽었다." }] },
    e02: { t: "공시가의 함정", x: `본사 공시 창업비는 ${won(quote(s, "deliv", C.disc).notice)}이었다. 견적서에 전기 증설, 가스, 닥트, 철거, 소방이 줄줄이 붙는다. 임차보증금과 권리금까지 더하니 숫자가 두 배가 넘는다. (홀+배달 20평 ${won(quote(s, "hall", C.disc).total)} · 배달형 10평 ${won(quote(s, "deliv", C.disc).total)} · 내 현금 ${won(Math.max(0, s.cash))})`,
      c: [{ t: `대출을 끌어 원래 계획대로 홀+배달 20평`, eff: { mental: -4 }, text: "창업대출 서류에 도장을 열두 번 찍었다. 매달 원금이 나간다." },
        { t: `홀 없는 배달형 10평으로 줄인다`, eff: { mental: -1 }, text: "매출 상한은 낮아졌다. 대신 밤에 잠은 잔다." }] },
    e03: { t: "튀김기 앞 점주 교육", x: "본사 교육장, 180도 기름 앞에 섰다. 팔뚝에 작은 화상이 하나 생겼다. 교육은 평일 낮에 닷새다.",
      c: [offCo(s) ? { t: "닷새를 꼬박 나가 끝까지 직접 배운다", eff: { stat: { hands: 2 }, hp: -6 }, text: "닭 염지부터 기름 교체까지 몸으로 배웠다. 닷새가 금방 갔다." } : { t: "연차를 몰아 쓰고 끝까지 직접 배운다", eff: { eye: 8, stat: { hands: 2 }, hp: -6 }, text: "닭 염지부터 기름 교체까지 몸으로 배웠다. 팀장이 \"요즘 왜 이렇게 쉬어?\" 한다." },
        { t: "점장 될 직원만 교육 보낸다", eff: {}, text: offCo(s) ? "닷새를 벌었다. 대신 매장 레시피는 남의 손에 있다." : "회사는 조용했다. 대신 매장 레시피는 남의 손에 있다." }] },
    e04: { t: "오픈 주간 주문 폭주", x: `본사 오픈 마케팅이 터졌다. 금요일 저녁 7시, 배달퉁 대기 주문 40건. ${nm} 주방은 이미 전쟁터다.`,
      c: [{ t: "조리 시간을 늘리고 주문을 조절한다", eff: { hp: -5 }, text: "\"조금 늦어도 바삭했어요\" 리뷰가 쌓였다." },
        { t: "다 받는다", eff: { hp: -14 }, text: "매출은 터졌다. \"늦고 식었어요\" 리뷰도 같이 터졌다." }] },
    e05: { t: "배달퉁 수수료 인상 공지", x: "배달퉁에서 공지가 왔다. 다음 달부터 중개 수수료 인상. 매출의 15%였던 배달수수료가 17%가 된다. 남는 11%가 눈앞에서 녹는다.",
      c: [{ t: `자사 앱 주문·포장 할인으로 손님을 옮긴다 (${won(Math.round(30 * pi(s)))})`, eff: { stat: { mkt: 1 } }, text: "포장 손님에게 2천 원 할인. 수수료가 줄기 시작했다." },
        { t: "메뉴 가격을 2,000원 올린다", eff: {}, text: "\"치킨 한 마리 2만 6천 원 실화?\" 댓글이 달렸다." }] },
    e06: { t: "금요일 7시의 잠수", x: `금요일 저녁 6시 50분. ${nm} 튀김 담당 알바가 메시지를 읽지 않는다. 주문 알림은 계속 울리고, ${offCo(s) ? "나는 아직 매장까지 40분 거리다." : "나는 아직 회사 엘리베이터 안이다."}`,
      c: [{ t: "택시 타고 달려가 직접 튀긴다 (택시비 3만)", eff: { hp: -12, stat: { hands: 0.5 } }, text: offCo(s) ? "숨도 못 돌리고 앞치마를 맸다. 알바가 그만두면 내가 튀긴다." : "넥타이를 풀고 앞치마를 맸다. 알바가 그만두면 내가 튀긴다." },
        { t: "배달퉁을 두 시간 일시 중지한다", eff: { mental: -3 }, text: "금요일 피크 두 시간이 날아갔다. 별점도 조금." },
        { t: "가족에게 SOS를 친다", eff: { family: -6 }, text: "엄마가 앞치마를 맸다. \"이게 네가 말한 투잡이니?\"" }] },
    e07: { t: "별점 1점, 눅눅해요", x: `${nm} 새 리뷰. "눅눅하고 양념이 반밖에 없어요." 사진 속 치킨은 확실히 슬퍼 보인다. 별점 평균이 내려갔다.`,
      c: [{ t: `정중히 사과하고 재주문 쿠폰을 보낸다 (${won(Math.round(5 * pi(s)))})`, check: { stat: "talk", dc: 40 }, ok: { text: "\"사장님 답글 보고 다시 시켰어요\" 리뷰가 붙었다.", eff: { mental: 1 } }, ng: { text: "쿠폰은 썼는데 별점은 그대로다.", eff: { mental: -2 } } },
        { t: "\"저희는 레시피대로 했습니다\" 반박 답글", eff: { mental: 3 }, text: "속은 시원했다. 다음 날 그 답글이 캡처돼 동네 맘카페에 돌았다." }] },
    e08: { t: "옆집 커피와 영수증 바터", x: "옆 저가커피 사장님이 먼저 말을 걸었다. \"우리 영수증 보여 주면 치킨 3천 원 할인, 치킨 영수증이면 커피 사이즈업 어때요?\"",
      c: [{ t: "제휴한다", eff: { stat: { mkt: 0.5, talk: 0.5 } }, text: "카운터에 작은 안내판을 세웠다. 동네 사장님 친구가 생겼다." },
        { t: "본사 승인 절차가 귀찮아 거절한다", eff: {}, text: "아무 일도 없었다. 그게 문제였다." }] },
    e09: { t: "내년 최저임금", x: `뉴스 자막에 내년 최저임금이 떴다. +${extra.up || 5}%. 인건비는 이미 매출의 17%다. 계산기를 두드리던 손이 멈춘다.`,
      c: [{ t: "주말 피크를 가족이 맡는다", eff: { family: -5 }, text: "토요일 저녁, 동생이 포장대에 섰다. 인건비가 줄었다. 가족 단톡방은 조용해졌다." },
        { t: "피크만 알바를 쓰고 나머지는 내가 채운다", eff: { hp: -6, eye: offCo(s) ? 0 : 4 }, text: offCo(s) ? "평일 저녁마다 튀김기 앞에 섰다. 알바 근무표의 빈칸이 내 이름으로 찼다." : "평일 밤 9시, 회사에서 바로 매장으로. 팀장이 \"요즘 퇴근이 빠르네\" 한다." },
        { t: "그대로 두고 메뉴 가격으로 흡수한다", eff: {}, text: "가격표를 새로 뽑았다. 주문 수가 조금 줄었다." }] },
    e10: { t: "슈퍼바이저의 2호점 제안", x: `본사 슈퍼바이저가 지도를 펼친다. "여기 새 아파트 단지, ${BR.name(s)} ${C.stores.length + 1}호점 자리로 딱입니다." 본사 예상 매출표가 반짝인다. (배달형 10평 ${won(quote(s, "deliv", 0).total)})`,
      c: [{ t: "시간대별 유동인구·경쟁점 리뷰까지 직접 조사하고 연다", eff: { hp: -10, stat: { num: 1.5 } }, text: "평일 밤 9시, 주말 낮 1시. 세 번을 가서 셌다. 숫자가 맞는 자리만 계약했다." },
        { t: "본사 추천만 믿고 바로 연다", eff: {}, text: "도장을 찍었다. 예상 매출표는 늘 예쁘다." },
        { t: "이번엔 출점하지 않는다", eff: {}, text: "지도를 접었다. \"다음에 더 좋은 자리 나오면요.\"" }] },
    e11: { t: "가게 파실 생각 있으세요?", x: `영업양수도 문의 전화가 왔다. 지금 매출이면 권리금 포함 ${won(extra.price || 0)}을 쳐 주겠다고 한다. 그동안 튀긴 닭이 몇 마리였더라.`,
      c: [{ t: "양수도로 투자금을 회수하고 엑시트한다", eff: { mental: 6 }, text: "열쇠 꾸러미를 넘겼다. 기름 냄새가 아직 손에 남아 있다." },
        { t: "계속 운영한다", eff: { hp: -2 }, text: "전화를 끊고 튀김기 온도를 다시 봤다." }] },
    e12: { t: "본업의 1.5배", x: "6개월 연속, 치킨집 수익이 월급의 1.5배를 넘었다. 팀장의 잔소리가 오늘따라 길다. 사직서 양식이 머릿속에 떠오른다.",
      c: [{ t: "1년치 생활비를 확인하고 본업으로 전환한다", eff: {}, text: "사직서를 냈다. 내일부터 출근지는 튀김기 앞이다." },
        { t: "투잡을 유지하며 운영 시스템을 더 다진다", eff: { hp: -3 }, text: "월급은 안전벨트다. 조금 더 매기로 했다." }] },
    e13: { t: "850m 옆 같은 간판", x: `${offCo(s) ? "매장으로 가는 길" : "퇴근길"}, 직선거리 850m에 ${BR.name(s)} 간판이 올라가고 있다. 본사에게 들은 이야기는 없다. 다음 날부터 배달 구역이 겹친다.`,
      c: [{ t: "점주 협의회와 공정거래 기관에 문제를 제기한다", check: { stat: "talk", dc: 50 }, ok: { text: "본사가 그 점포 배달 구역을 조정했다. 시간은 엄청 들었다.", eff: { mental: -4, hp: -6 } }, ng: { text: "서류만 쌓였다. 구역은 그대로 겹친다.", eff: { mental: -8, hp: -6 } } },
        { t: "참고 지역 마케팅을 늘린다 (광고비 60만)", eff: { mental: -3 }, text: "아파트 엘리베이터 광고를 붙였다. 매출은 조금 빠졌다." }] },
    e14: { t: "영업지역 축소 재계약", x: "재계약 시즌, 본사 공문이 왔다. 영업지역을 줄이는 변경 계약에 동의하지 않으면 재계약이 어렵다고 한다. 축소 폭은 최대 72%다.",
      c: [{ t: "다른 점주들과 연대해 신고하고 끝까지 다툰다", check: { stat: "num", dc: 55 }, ok: { text: "시정명령이 나왔다. 손해배상 2,500만 원.", eff: { mental: -6, hp: -8 } }, ng: { text: "1년을 다퉜다. 결론은 아직이다. 지쳤다.", eff: { mental: -12, hp: -8 } } },
        { t: "울며 겨자 먹기로 서명한다", eff: { mental: -6 }, text: "배달 반경이 줄었다. 지도 앱의 원이 작아졌다." }] },
    e15: { t: "본사 오너가 뉴스에 나왔다", x: `포털 메인에 ${BR.name(s)} 본사 오너 논란 기사가 떴다. 동네 맘카페에 "이 브랜드 안 먹어요" 글이 올라온다. 주문이 ${Math.round((1 - CH_TXT.scandal) * 100)}% 줄었다.`,
      c: [{ t: "지역 행사 협찬으로 '우리 동네 사장님'을 판다 (50만)", eff: { stat: { mkt: 1 } }, text: "동네 축구 대회에 치킨 20마리. 아이들이 사장님 이름을 외웠다." },
        { t: "할인 쿠폰을 뿌려 버틴다 (쿠폰 120만)", eff: { mental: -2 }, text: "주문은 돌아왔다. 남는 건 없었다." }] },
    e16: { t: "오토 운영의 배신", x: `${offCo(s) ? "석 달간" : "본업 프로젝트로 석 달간"} ${nm}을 점장에게 맡겼다. 정산표를 보니 매출이 달마다 ${Math.round((1 - CH_TXT.auto) * 100)}%씩 덜 나왔다. 점장은 아무 일도 없었다는 얼굴이다. 직원은 매출을 올릴 이유가 없다.`,
      c: [{ t: "주말마다 매장에 복귀해 직접 운영한다", eff: { hp: -10, eye: 3 }, text: "토요일 오후, 튀김기 앞에 다시 섰다. 직원들 눈빛이 달라졌다." },
        { t: "일별 목표 매출 인센티브 제도를 만든다", eff: { stat: { num: 1 } }, text: "\"하루 180만 넘으면 다 같이 보너스.\" 점장이 처음으로 매출표를 봤다." }] },
    e17: { t: "튀김기가 멈췄다", x: `금요일 오후 5시, ${nm} 튀김기 두 대 중 한 대가 온도를 못 올린다. 본사 수리 기사는 월요일에 온다고 한다. 주문 알림은 6시부터 몰린다.`,
      c: [{ t: `사설 기사를 야간 출장으로 부른다 (${won(Math.round(E2.fryer.fix * pi(s)))})`, eff: { item: "ch_fryer" }, text: "밤 8시에 기사님이 왔다. 고장 난 한 대를 압력 튀김기로 바꿔 달았다. 기사님이 치킨 한 마리를 들고 갔다." },
        { t: "남은 한 대로 메뉴를 줄여 버틴다", eff: { hp: -6 }, text: "순살과 사이드를 품절로 돌렸다. 대기 70분. \"다음엔 다른 데 시킬게요\" 리뷰가 달렸다." },
        { t: "주말 장사를 접고 월요일을 기다린다", eff: { hp: E2.fryer.hp }, text: "금요일 밤에 간판 불을 껐다. 몸은 쉬었고 통장은 못 쉬었다." }] },
    e18: { t: "라이더가 안 잡힌다", x: `비 오는 금요일, 배달 대행 호출이 20분째 '배차 중'이다. 포장대에 치킨 여섯 봉지가 식어 간다. 대행 기사들이 콜비를 더 주는 옆 동네로 옮겨 갔다고 한다.`,
      c: [{ t: "다른 대행사 지사장과 직접 담판한다 (말빨 판정)", check: { stat: "talk", dc: 50 }, ok: { text: "\"피크 시간엔 한 명을 붙여 드릴게요.\" 배차가 3분으로 줄었다.", eff: {} }, ng: { text: "\"저희도 기사가 없어요.\" 옮긴 대행사는 더 늦었다.", eff: { mental: -3 } } },
        { t: "피크 시간엔 내가 오토바이를 탄다", eff: { hp: E2.rider.hp, eye: offCo(s) ? 0 : E2.rider.eye, item: "ch_bag" }, text: offCo(s) ? "헬멧을 쓰고 엘리베이터 거울을 봤다. 사장이 새로 산 보온 배달 가방을 멨다." : "헬멧을 쓰고 새로 산 보온 배달 가방을 멨다. 월요일 회의 자료는 아직 빈 문서다." },
        { t: "배달 반경을 줄인다", eff: {}, text: "먼 아파트 단지를 배달 구역에서 뺐다. 식은 치킨은 줄었고 주문도 줄었다." }] },
    e19: { t: "닭이 안 들어온다", x: `조류독감 뉴스가 사흘째다. 본사 물류가 문자를 보냈다. "당분간 매장당 하루 60마리만 공급합니다." ${nm}은 금요일에 120마리를 튀긴다. 가맹 계약서에는 '원재료는 본사 공급분만 쓴다'고 적혀 있다.`,
      c: [{ t: "사이드·반마리 세트로 메뉴판을 바꾼다 (마케팅 판정)", check: { stat: "mkt", dc: 45 }, ok: { text: "'반반 세트+떡볶이'가 주문 1위에 올랐다. 닭은 덜 쓰고 매출은 거의 지켰다.", eff: {} }, ng: { text: "\"치킨집에 치킨이 없네요.\" 세트는 안 팔렸다.", eff: {} } },
        { t: "저녁 8시에 품절을 걸고 일찍 닫는다", eff: { hp: E2.bird.hp }, text: "60마리가 나가자 앱을 닫았다. 오랜만에 9시 뉴스를 집에서 봤다." },
        { t: "시장에서 닭을 따로 사다 쓴다 (본사에 걸리면 위약 벌금)", eff: {}, text: "새벽 도매시장에서 닭 두 상자를 실었다." }] },
    e20: { t: "기름 한 통 값", x: `식용유 18L 한 통 값이 또 올랐다. ${nm} 점장이 묻는다. "사장님, 기름 하루만 더 쓰면 안 돼요? 옆 가게는 사흘 쓴대요." 본사 매뉴얼은 매일 교체다.`,
      c: [{ t: `매뉴얼대로 매일 간다 (${won(Math.round(E2.oil.cost * pi(s)))})`, eff: {}, text: "\"여긴 기름 냄새가 안 나요\" 리뷰가 붙었다. 통장은 그 리뷰를 못 읽는다." },
        { t: "하루 더 쓴다", eff: {}, text: "색이 조금 진해졌다. 손님 한 명이 사진을 찍어 올렸다." },
        { t: `산가 측정지를 사서 숫자로 정한다 (${won(Math.round(E2.oil.kit * pi(s)))}, 숫자 판정)`, check: { stat: "num", dc: 45 }, ok: { text: "주문 적은 날은 하루 반, 금요일은 그날 교체. 기름값과 맛을 둘 다 지켰다.", eff: {} }, ng: { text: "기준을 헷갈려 주말에 묵은 기름으로 튀겼다.", eff: {} } }] },
    ...lateL(s, st, nm, P, C),
    risk: { t: "통장 경보: 개인회생이 보인다", x: `${extra.why || "적자가 이어진다."} 창업대출 ${won(C.loan)}, 남은 신용 한도 ${won(creditRoom(s))}. 카드값을 3달 못 내면 개인회생이다.`,
      c: [(C.famN || 0) >= FAM.max ? { t: "가족에게는 더는 말을 꺼낼 수 없다 (이미 두 번 빌렸다)", eff: { mental: -4 }, text: "전화기를 들었다가 내려놓았다. 두 번이면 됐다.", lock: true } /* 12-05 한 판에 두 번까지. 자리(0번)는 그대로 두고 글만 바꾼다. lock 은 화면이 회색으로 그릴 때 쓰라고 붙였다 */
        : { t: `가족에게 1,000만 원을 빌린다 (${(C.famN || 0) + 1}/${FAM.max}번째 · 흑자인 달마다 조금씩 갚는다)`, eff: { family: -10, mental: -3 }, text: (C.famN || 0) >= 1 ? "가족 단톡방에 한 줄을 썼다 지웠다 했다. 이체 알림이 먼저 왔다." : "아버지가 말없이 이체했다. 고맙다는 말이 안 나왔다." },
        { t: `가장 약한 매장을 급매로 넘긴다 (약 ${won(extra.fire || 0)})`, eff: { mental: -6 }, text: "권리금을 반값에 넘겼다. 그래도 숨은 쉰다." },
        { t: "버틴다. 다음 달은 다르겠지", eff: { mental: -4 }, text: "계산기를 덮었다. 그 계산기는 틀린 적이 없었다." }] },
  };
  const e = L[id];
  const kind = "event";
  return { kind, tag: "치킨", title: e.t, text: e.x, choices: e.c, onChoose: "ch_ev", chEv, ...(e.best ? { best: e.best } : {}) };
}

// ───────── 11-22 특이 요소 장면 ─────────
function flagScene(s, st) {
  const F3 = CH_F30.flag, c = Math.round(F3.cost * pi(s)), fl1 = !s.chicken.flagCg; s._chFl = { id: st.id }; s.chicken.flagCg = 1;
  return { kind: "event", tag: "치킨", title: "깃발 전쟁", onChoose: "ch_flag", ...(fl1 ? { cine: "ch_flag" } : {}), // 화보는 처음 한 번만
    text: `${st.name} 근처 치킨집이 배달앱 광고 깃발을 ${st.rv}개로 늘렸다. 우리 동네 주문 화면 첫 줄을 그 집이 차지했다. 깃발은 하나에 월 ${won(c)}. 우리는 지금 ${st.flags}개.`,
    choices: [
      { t: "리뷰 답글·포장 할인으로 버틴다", eff: {}, text: "깃발 대신 단골을 챙겼다. 첫 줄은 내줬다." },
      { t: `깃발을 하나 더 꽂는다 (월 +${won(c)})`, eff: {}, text: "다시 첫 줄. 광고비 명세서도 한 줄 늘었다." },
      { t: "옆 가게 사장님께 같이 줄이자고 한다", check: { stat: "talk", dc: 50 }, ok: { text: "\"우리끼리 싸워 봐야 앱만 좋은 일이죠.\" 둘 다 하나씩 뺐다.", eff: {} }, ng: { text: "\"장사는 각자 하는 거죠.\" 다음 날 깃발이 하나 더 늘었다.", eff: { mental: -3 } } },
    ] };
}
function renewScene(s, st, mode) {
  const R3 = CH_F30.renew, cost = renewCost(s, st); s._chRn = { id: st.id, cost, mode };
  if (mode === "deny") return { kind: "event", tag: "치킨", title: "재계약 거절 통보", onChoose: "ch_renew",
    text: `${st.name}: 본사가 재계약 거절을 통보했다. 리뉴얼을 안 한 매장은 브랜드 기준 미달이라고. 계약 만료까지 석 달.`,
    choices: [{ t: `지금이라도 리뉴얼한다 (${won(Math.round(cost * R3.late))})`, eff: {}, text: "공사 가림막을 쳤다. 처음부터 할 걸 그랬다." }, { t: "간판을 내리고 폐점한다", eff: {}, text: "마지막 주문을 튀겼다." }] };
  const yr = Math.round(st.months / 12), again = st.months > R3.every; // 60달마다 다시 온다: 10년 차엔 10년 차라고
  return { kind: "event", tag: "치킨", title: `${yr}년 차 리뉴얼 공문`, onChoose: "ch_renew",
    text: `${st.name} 가맹 ${yr}년 차. ${again ? "5년 전 그 공문이 날짜만 바뀌어 또 왔다. " : ""}본사 공문: "브랜드 이미지 통일을 위해 매장 리뉴얼(인테리어·간판·주방 일부)을 진행해 주십시오." 견적 ${won(cost)}. 거부하면 재계약 심사에 반영된다고 한다.`,
    choices: [
      { t: `리뉴얼한다 (${won(cost)})`, eff: {}, text: "새 간판에 불이 들어왔다. 손님들이 \"새로 생긴 집이에요?\" 묻는다." },
      { t: "점주 협의회와 같이 비용 분담을 요구한다", check: { stat: "num", dc: 55 }, ok: { text: "본사가 절반을 대기로 했다. 점주 단톡방이 처음으로 박수 이모티콘으로 찼다.", eff: {} }, ng: { text: "\"분담 규정은 없습니다.\" 결국 전액이다.", eff: { mental: -4 } } },
      { t: "거부한다", eff: {}, text: again ? "5년 전에 간 간판이다. 본사 담당자가 메모를 했다." : "아직 멀쩡한 매장이다. 본사 담당자가 메모를 했다." },
    ] };
}
function revScene(s, mode) {
  s._chRv = { mode };
  if (mode === "trap") return { kind: "event", tag: "치킨", title: "콜라만 받고 별점 셋", onChoose: "ch_revev",
    text: "\"리뷰 이벤트 참여합니다\" 요청사항에 콜라를 받고, 별점은 3점. 이번 달만 열두 번째다. 이벤트 원가는 매달 그대로 나간다. 끊으면 별점이 한동안 떨어질 거다.",
    choices: [{ t: "그래도 계속한다", eff: {}, text: "콜라 박스를 또 주문했다." }, { t: "이벤트를 끊는다", eff: {}, text: "가게 공지에서 '리뷰 이벤트' 줄을 지웠다." }] };
  return { kind: "event", tag: "치킨", title: "리뷰 쓰면 콜라 무료", onChoose: "ch_revev",
    text: `동네 치킨집 리뷰 다섯 개 중 넷이 '리뷰 이벤트 참여'다. 콜라·치즈볼을 주면 별점은 오른다. 원가는 매출의 ${Math.round(CH_F30.rev.cost * 100)}%쯤. 한번 시작하면 끊기 어렵다.`,
    choices: [{ t: "맛으로 승부한다(안 한다)", eff: {}, text: "서비스 대신 튀김 온도를 1도 더 봤다." }, { t: "전 매장에서 시작한다", eff: {}, text: "포스기 옆에 콜라 박스가 쌓였다." }] };
}
// 시험용: #auto…-chicken-f30flag|f30renew|f30deny|f30rev|f30trap
export function f30Scene(s, r, what) {
  const st = s.chicken.stores[0]; if (!st) return null;
  if (what === "flag") { st.rv = Math.max(st.rv ?? 2, 3); return flagScene(s, st); }
  if (what === "renew" || what === "deny") { st.months = Math.max(st.months, 60); return renewScene(s, st, what === "deny" ? "deny" : "ask"); }
  if (what === "trap") { st.revEv = true; st.revM = 9; return revScene(s, "trap"); }
  return revScene(s, "ask");
}
function f30Choose(s, r, i, ok, name) {
  const C = s.chicken, out = [];
  if (name === "ch_flag") {
    const st = C.stores.find((x) => x.id === s._chFl?.id); s._chFl = null; if (!st) return out; C.flagN = (C.flagN || 0) + 1;
    if (i === 0) { st.buzz = Math.min(100, st.buzz + 8); out.push(`${st.name} 입소문 +8`); }
    else if (i === 1) { setFlags(s, st.id, 1); out.push(`${st.name} 깃발 ${st.flags}개`); }
    else if (ok) { st.rv = Math.max(0, st.rv - 1); st.flags = Math.max(0, st.flags - 1); out.push(`휴전: 깃발 우리 ${st.flags} · 옆 가게 ${st.rv}`); }
    else { st.rv = Math.min(CH_F30.flag.max, st.rv + 1); out.push(`옆 가게 깃발 ${st.rv}개`); }
    out.push(`주문 배율 ×${flagMul(st).toFixed(2)}`); return out;
  }
  if (name === "ch_renew") {
    const o = s._chRn || {}, st = C.stores.find((x) => x.id === o.id), R3 = CH_F30.renew; s._chRn = null; if (!st) return out;
    const fresh = (m) => { if (D.BIZ2_ON) st.rnM = st.months; /* 12-17 낡음 막대가 0부터 */ st.freshM = m; st.old = false; st.refuseT = undefined; st.rating = clamp(st.rating + 0.05, 3.4, 5); out.push(`새 단장: ${m}달 동안 주문 +${Math.round(R3.boost * 100)}%`); };
    if (o.mode === "deny") { if (i === 0) { payBig(s, st, o.cost * R3.late, out); fresh(R3.boostM); } else out.push(...closeStore(s, st.id)); return out; }
    C.renewN = (C.renewN || 0) + 1;
    if (i === 0) { payBig(s, st, o.cost, out); fresh(R3.boostM); }
    else if (i === 1) { payBig(s, st, ok ? o.cost * 0.5 : o.cost, out); fresh(R3.boostM); }
    else { st.old = true; st.refuseT = st.months; out.push(`낡은 매장: 주문 −${Math.round(R3.old * 100)}%`, `${R3.wait}달 뒤 재계약 심사`, `장기 가맹점 물류 단가 우대(−${(CH_REAL.loyal.mat * 100).toFixed(1)}%p)에서 빠져요`); }
    return out;
  }
  if (name === "ch_revev") {
    const mode = s._chRv?.mode; s._chRv = null; C.seen[mode === "trap" ? "rv2" : "rv1"] = s.t;
    if (mode === "trap") { if (i === 1) for (const st of C.stores) if (st.revEv) out.push(toggleRev(s, st.id)); return out; }
    if (i === 1) for (const st of C.stores) if (!st.revEv) out.push(toggleRev(s, st.id));
    return out;
  }
  return out;
}

// 장면 선택 결과
function evChoose(s, r, i, ok, sc) {
  const C = s.chicken, ev = sc?.chEv || s._chEv || {}, st = C.stores.find((x) => x.id === ev.st) || C.stores[0], out = [], P = pi(s);
  const spend = (v, nm = "치킨 비용") => { v = Math.round(v); s.cash -= v; addMoney(s, "exp", nm, v); out.push(`돈 −${won(v)}`); };
  const rate = (v) => { if (st) { st.rating = clamp(st.rating + v, 3.4, 5); out.push(`${st.name} 별점 ${v > 0 ? "+" : ""}${v.toFixed(2)}`); } };
  if (!ev.id) { s._chEv = null; return out; } // 사건 정보가 없는 장면(예전 저장에서 겹쳐 있던 뒤 장면): 아무것도 적지 않는다
  C.seen[ev.id] = s.t;
  switch (ev.id) {
    case "e01": C.step = Math.max(C.step, 1);
      if (i === 0) { C.risk = 0; out.push("14일 숙려: 계약 위험 낮음"); }
      else if (i === 1) { spend(50 * P, "치킨 창업비"); C.risk = 0; out.push("가맹거래사 검토: 계약 위험 낮음"); }
      else { C.disc = 500; C.risk = 2; out.push("가맹비 −500만", "영업지역·위약금 위험 높음"); }
      log(s, `${BR.name(s)} 가맹 상담. 정보공개서를 받았다.`, "work"); break;
    case "e03": C.step = Math.max(C.step, 2); C.trained = i === 0; out.push(i === 0 ? "점주 교육 수료: 튀김 품질 +" : "직원만 교육: 매장이 점장 손에"); break;
    case "e02": case "e10": {
      if (ev.id === "e10" && i === 2) { C.nextT = s.t + 6; out.push("출점 보류(6개월 뒤 다시)"); break; }
      const type = ev.id === "e02" ? (i === 0 ? "hall" : "deliv") : "deliv"; if (ev.id === "e02" && C.step >= 3) C.disc = 0;
      const o = openStore(s, r, type, ev.id === "e10" ? { loc: i === 0 ? r.range(0.98, 1.1) : r.range(0.72, 1.16), risk: i === 0 ? 0 : 1, area: C.stores.length } : { risk: C.risk });
      out.push(...o); if (ev.id === "e02") C.step = 3; break; }
    case "e04": if (st) { if (i === 0) rate(0.05); else { const v = Math.round(st.last ? st.last.rev * 0.06 * 0.35 : 90 * P); s.cash += v; addMoney(s, "inc", "치킨 매출", v); out.push(`추가 이익 +${won(v)}`); rate(-0.12); } } break;
    case "e05": C.fee = 0.17; if (i === 0) { for (const x of C.stores) x.app = true; spend(30 * P); out.push("자사 앱 할인 켜짐: 수수료 −20%"); } else { for (const x of C.stores) x.price = clamp(x.price + 0.08, 0.85, 1.2); out.push("메뉴 가격 +8%"); } break;
    case "e06": if (st) { if (i === 0) { spend(3 * P); st.fry = Math.max(st.fry, 0.6); out.push("피크 지켰다"); } else if (i === 1) { st.lost = (st.lost || 0) + 0.04; rate(-0.04); out.push("다음 달 매출 −4%"); } else { out.push("피크 지켰다"); } st.crew = Math.max(0, st.crew - 1); out.push(`${st.name} 알바 −1`); } break;
    case "e07": if (st) { if (i === 0) { spend(5 * P); rate(ok ? 0.08 : 0.02); } else { rate(-0.15); st.buzz = Math.max(0, st.buzz - 15); out.push("동네 입소문 −"); } } break;
    case "e08": if (i === 0) { C.barter = true; for (const x of C.stores) x.buzz = Math.min(100, x.buzz + 8); out.push("영수증 제휴: 매출 +3%"); } break;
    case "e09": if (i === 0) { for (const x of C.stores) x.fam = true; out.push("가족 투입: 인건비 −, 가족 피로"); } else if (i === 1) { C.selfFill = 6; out.push("6개월간 내가 피크를 채운다: 인건비 −, 근무 필요 +1"); } else { for (const x of C.stores) x.price = clamp(x.price + 0.06, 0.85, 1.2); out.push("메뉴 가격 +6%"); } break;
    case "e11": if (i === 0) out.push(...sellAll(s, ev.price || 0)); break;
    case "e12": if (i === 0) { const need = monthlySpend(s) * 12; if (s.cash + s.invest < need) { out.push(`생활비 1년치(${won(need)})가 안 된다. 전환 보류`); break; } const q = quitCompany(s); if (q.ok) { s.fullJob = "chicken"; s.moments = s.moments || {}; s.moments.quit = s.t; out.push("본업 전환: 치킨이 본잡", "월급 끊김"); log(s, "치킨을 본잡으로. 회사를 나왔다.", "work"); } else out.push(q.msg); } break;
    case "e13": if (st) { if (i === 0 && ok) { st.zone = (st.zone || 1) * 0.97; out.push("배달 구역 일부 보전: 매출 −3%"); } else if (i === 0) { st.zone = (st.zone || 1) * 0.88; out.push("배달 구역 겹침: 매출 −12%"); } else { spend(60 * P); st.zone = (st.zone || 1) * 0.93; st.buzz = Math.min(100, st.buzz + 15); out.push("매출 −7%, 동네 입소문 +"); } } break;
    case "e14": if (st) { if (i === 0 && ok) { s.cash += 2500; addMoney(s, "inc", "치킨 손해배상", 2500); out.push("손해배상 +2,500만"); } else if (i === 0) { st.zone = (st.zone || 1) * 0.9; out.push("결론 없이 재계약: 매출 −10%"); } else { st.zone = (st.zone || 1) * 0.86; out.push("영업지역 축소: 매출 −14%"); } } break;
    case "e15": C.scandal = SYN.on(s, "ch_insta") ? 2 : 4; if (i === 0) { spend(50 * P); C.scandal = Math.max(1, C.scandal - 2); out.push(`불매 ${C.scandal}개월(지역 이미지로 빨리 회복)`); } else { spend(120 * P); out.push(`불매 ${C.scandal}개월`); } break;
    case "e16": if (st) { if (i === 0) { st.mgrIdle = 0; st.ap += 1; st.fry = Math.max(st.fry, 0.55); out.push("오토 운영 감소 회복"); } else { st.inc = true; st.mgrIdle = 0; out.push("일별 인센티브: 매출의 1.5%, 오토 운영 감소 없음"); } } break;
    case "e17": if (st) { const F = CH_EV2.fryer; if (i === 0) { spend(F.fix * P); out.push("피크 지켰다"); } else if (i === 1) { st.lost = (st.lost || 0) + F.lost; rate(F.star); out.push(`다음 달 매출 −${Math.round(F.lost * 100)}%`); } else { st.lost = (st.lost || 0) + F.close; out.push(`주말 휴업: 다음 달 매출 −${Math.round(F.close * 100)}%`); } } break;
    case "e18": if (st) { const F = CH_EV2.rider; if (i === 0) { if (ok) rate(F.okStar); else { rate(F.ngStar); st.lost = (st.lost || 0) + F.ngLost; out.push(`다음 달 매출 −${Math.round(F.ngLost * 100)}%`); } } else if (i === 1) rate(F.selfStar); else { st.zone = (st.zone || 1) * F.zone; out.push(`배달 반경 축소: 매출 −${Math.round((1 - F.zone) * 100)}%`); } } break;
    case "e19": if (st) { const F = CH_EV2.bird; if (i === 0) { const v = ok ? F.okLost : F.ngLost; st.lost = (st.lost || 0) + v; out.push(`다음 달 매출 −${Math.round(v * 100)}%`); } else if (i === 1) { st.lost = (st.lost || 0) + F.soldout; out.push(`조기 품절: 다음 달 매출 −${Math.round(F.soldout * 100)}%`); } else if (r.chance(F.catchP)) { spend(F.fine * P, "치킨 비용"); s.mental = clamp(s.mental + F.mental, 0, 100); out.push("슈퍼바이저가 냉장고를 열어 봤다. 사입 적발, 위약 벌금", `멘탈 ${F.mental}`); } else out.push("이번엔 아무도 몰랐다. 매출은 지켰다"); } break;
    case "e20": if (st) { const F = CH_EV2.oil; if (i === 0) { spend(F.cost * P); rate(F.star); } else if (i === 1) { const v = Math.round(F.save * P); s.cash += v; addMoney(s, "inc", "치킨 매출", v); out.push(`기름값 아낌 +${won(v)}`); rate(F.reuse); } else { spend(F.kit * P); rate(ok ? F.okStar : F.ngStar); } } break;
    case "l01": case "l02": case "l03": case "l04": case "l05": case "l06": case "l07": case "l08": case "l09": case "l10": if (st) lateChoose(s, r, i, ok, st, ev.id, out, spend, rate); break; /* 12-21 자리 잡은 가게 사건 */
    case "risk": C.riskT = s.t;
      if (i === 1) { const w = [...C.stores].sort((a, b) => avgP(a) - avgP(b))[0]; if (w) out.push(...sellStore(s, w.id, 0.6)); }
      else if (i === 0) { if ((C.famN || 0) >= FAM.max) out.push("가족에게는 더 빌리지 않았다"); else { s.cash += FAM.amt; addMoney(s, "inc", "가족에게 빌린 돈", FAM.amt); C.famDebt = (C.famDebt || 0) + FAM.amt; C.famN = (C.famN || 0) + 1; out.push(`현금 +${won(FAM.amt)}(가족 빚 ${won(C.famDebt)} · ${C.famN}/${FAM.max}번째)`); } }
      break;
  }
  if (!sc?.chEv || s._chEv?.id === ev.id) s._chEv = null;
  return out;
}

// ───────── 오픈·양수도·폐점 ─────────
function openStore(s, r, type, opts = {}) {
  const C = s.chicken, q = quote(s, type, C.stores.length ? 0 : C.disc || 0);
  let lack = q.total - Math.max(0, s.cash) + 300, out = [];
  if (lack > 0 && lack > capacity(s) - Math.max(0, s.cash)) { // 큰 매장을 못 하면 작은 매장으로
    if (type === "hall") return openStore(s, r, "deliv", opts).concat(["자금이 모자라 배달형 10평으로"]);
    return ["창업 자금이 모자라 계약하지 못했다"];
  }
  let loanAdd = 0;
  if (lack > 0) { const a = Math.min(lack, LOAN_MAX - C.loan); if (a > 0) { addLoan(s, "창업대출", a, 0.052); s.cash += a; C.loan += a; loanAdd = a; lack -= a; } if (lack > 0) { addLoan(s, "신용대출", lack, 0.065); s.cash += lack; out.push(`신용대출 ${won(lack)}`); } }
  s.cash -= q.total; addMoney(s, "exp", "치킨 창업비", q.total);
  const st = newStore(s, type, C.stores.length ? 0 : C.disc || 0, opts); st.invested = q.total; st.loan = loanAdd; st.loan0 = loanAdd;
  { const L = CH_REAL.luck; let z = r.normal(); if (C.sv?.[st.ai]) z = Math.max(z, -L.sv); st.luck = +clamp(1 + L.sd * CHRK * z * (z > 0 ? L.up || 1 : 1), L.lo, L.hi).toFixed(3); st.vet = (C.opened || 0) >= 1; } // 11-27 자리 운(열어 봐야 안다)·겪어 본 사장
  C.stores.push(st); C.invested += q.total; C.opened++;
  if (C.lv < 1) C.lv = 1;
  log(s, `${st.name} 오픈(${TYPES[type].n}). 창업비 ${won(q.total)}${loanAdd ? `, 창업대출 ${won(loanAdd)}` : ""}`, "work");
  return [`${st.name} 계약·공사 시작`, `창업비 ${won(q.total)}`, ...(loanAdd ? [`창업대출 ${won(loanAdd)} (5년 원금 상환)`] : []), ...out];
}
const avgP = (st) => { const h = st.hist.slice(-6); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
export function sellPrice(s, st, f = 1) { const ap = Math.max(0, avgP(st)); return Math.round((st.dep + Math.min(ap * BZ2.chKeyMo(st) /* 12-17 낡을수록 권리금 달 수가 준다(꺼져 있으면 14) */, st.invested * 0.9) + st.equip * Math.max(0, 1 - st.months / 60) * 0.3) * f / 10) * 10; }
export function closeCost(s, st) { const pen = st.months < 60 ? Math.round(st.invested * 0.15) : 0; return { pen, back: Math.round(st.dep - 500 * pi(s) - pen) }; }
function payLoan(s, st, out) { const C = s.chicken; const p = Math.min(st.loan || 0, C.loan); if (p > 0) { const l = s.loans.find((x) => x.n === "창업대출"); s.cash -= p; C.loan -= p; if (l) { l.amt -= p; if (l.amt <= 1) s.loans = s.loans.filter((x) => x !== l); } out.push(`창업대출 ${won(p)} 일시 상환`); } }
// 12-12 점장이 있던 마지막 매장을 넘기거나 닫으면 투잡 칸이 준다. 막지는 않고 알린다(하던 투잡은 그대로)
const slotDown = (s, n0, out) => { const n = SJ.slots(s), k = s.sj?.active?.length || 0; if (n < n0) out.push(`점장이 빠져 투잡 칸이 ${n}개로 줄었어요${k > n ? `. 하던 투잡 ${k}개는 그대로 이어 가요` : ""}`); };
export function sellStore(s, id, f = 1) {
  const C = s.chicken, st = C.stores.find((x) => x.id === id), n0 = SJ.slots(s); if (!st) return ["매장이 없어요"];
  const price = sellPrice(s, st, f), out = [`${st.name} 영업양수도 +${won(price)}`];
  s.cash += price; addMoney(s, "inc", "치킨 양수도", price); payLoan(s, st, out);
  if (st.cum + price >= st.invested) { C.exitGood = (C.exitGood || 0) + 1; out.push("투자금 이상 회수"); } else out.push(`투자금 대비 ${won(st.cum + price - st.invested)}`);
  C.recovered += price; C.stores = C.stores.filter((x) => x !== st); log(s, `${st.name} 양수도 ${won(price)}`, "work"); famSettle(s, out); slotDown(s, n0, out);
  return out;
}
function sellAll(s, total) { const C = s.chicken, out = []; const sum = C.stores.reduce((a, st) => a + sellPrice(s, st), 0) || 1; for (const st of [...C.stores]) out.push(...sellStore(s, st.id, total / sum)); C.exited = s.t; return out; }
export function closeStore(s, id) {
  const C = s.chicken, st = C.stores.find((x) => x.id === id), n0 = SJ.slots(s); if (!st) return ["매장이 없어요"];
  const { pen, back } = closeCost(s, st), out = [`${st.name} 폐점`, ...(pen ? [`가맹 위약금 −${won(pen)}`] : []), `보증금 회수 ${won(back)}`];
  s.cash += back; addMoney(s, back >= 0 ? "inc" : "exp", "치킨 폐점 정산", Math.abs(back)); payLoan(s, st, out);
  if (st.cum + back < st.invested) { C.hqWin = (C.hqWin || 0) + 1; out.push(`투자금 대비 ${won(st.cum + back - st.invested)}`); }
  C.stores = C.stores.filter((x) => x !== st); log(s, `${st.name} 폐점. 위약금 ${won(pen)}`, "work"); famSettle(s, out); slotDown(s, n0, out);
  return out;
}
export function setPrice(s, id, d) { const st = s.chicken.stores.find((x) => x.id === id); if (st) st.price = clamp(Math.round((st.price + d) * 100) / 100, 0.88, 1.2); }
export function toggle(s, id, k) { const C = s.chicken, st = C.stores.find((x) => x.id === id); if (!st) return; if (k === "app" && C.lv >= 2) st.app = !st.app; if (k === "fam" && C.lv >= 3) st.fam = !st.fam; if (k === "inc" && C.lv >= 3) st.inc = !st.inc; }
export function corp(s) { const C = s.chicken; if (C.lv < 5 || C.corp) return "치킨 3형제(Lv5)부터"; const c = Math.round(300 * pi(s)); s.cash -= c; addMoney(s, "exp", "치킨 비용", c); C.corp = true; log(s, "치킨 3형제를 법인으로 전환했다.", "work"); return `법인 전환(${won(c)}): 세무 관리로 기타 비용 −1.5%p`; }

// ───────── 위험 신호(개인회생) ─────────
export function danger(s) {
  const C = s.chicken; if (!C) return { lv: 0, n: "안전" };
  // 한 달 현금 흐름(다른 투잡은 빼고 보수적으로): 월급 + 배우자 + 치킨 순익(최근 3달 평균) − 창업대출 원금 − 생활비·주거·이자
  const h = C.hist.slice(-3), chk = h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0;
  const prin = C.stores.reduce((a, st) => a + (st.loan > 0 ? Math.min(st.loan, (st.loan0 || st.loan) / 60) : 0), 0);
  const flow = Math.round(salary(s) + spouseIncome(s) + chk - prin - monthlySpend(s));
  const room = creditRoom(s), buf = Math.max(0, s.cash) + room, burn = Math.max(0, -flow);
  const runway = burn > 0 ? buf / burn : 99;
  const late = s.debtLate || 0, loss = C.lossRun || 0;
  let lv = 0;
  const young = C.stores.length > 0 && Math.max(...C.stores.map((x) => x.months)) < CH_REAL.young; // 11-27 첫 해 적자는 흔하다: 통장이 1년 넘게 버티면 적자가 이어져도 '주의'까지만(통장 경보 장면이 달마다 뜨지 않게)
  if (late > 0 || runway < 3 || (s.cash < 0 && room < 300)) lv = 3; else if (runway < 8 || (loss >= 3 && !(young && runway >= 12))) lv = 2; else if (runway < 18 || loss >= 1) lv = 1;
  return { lv, n: ["안전", "주의", "위험", "매우 위험"][lv], runway, burn, flow, late, loss, room, debt: Math.round(debt(s)), loan: Math.round(C.loan), prin: Math.round(prin) };
}

function pickEvent(s, r) {
  const C = s.chicken, seen = (k, gap = 999) => C.seen[k] !== undefined && s.t - C.seen[k] < gap, stores = C.stores;
  if (!stores.length) return null;
  const st = r.pick(stores), mo = Math.max(...stores.map((x) => x.months)), P = [];
  const add = (id, w, ok) => { if (ok) P.push([id, w]); };
  add("e05", 1, mo >= 4 && !seen("e05") && C.fee < 0.17);
  add("e06", 1 + (st.morale < 45 ? 2 : 0), mo >= 3 && !seen("e06", 10) && !st.mgr);
  add("e07", 0.6 + (st.rating < 4.6 ? 1.5 : 0), mo >= 3 && !seen("e07", 12));
  add("e17", 0.6 * SP.dmgX(stores.length), mo >= 12 && !seen("e17", 36)); // 11-25 지점 하나 늘 때마다 튀김기 고장 +30%
  add("e18", 0.6, mo >= 4 && !seen("e18", 30));
  add("e19", 0.4, mo >= 6 && !seen("e19", 48));
  add("e20", 0.6, mo >= 5 && !seen("e20", 36));
  add("e08", 0.8, mo >= 5 && !seen("e08"));
  add("e11", 0.7, C.lv >= 4 && !seen("e11", 24) && stores.every((x) => x.months >= 12));
  const hq = !SP.hidOpen(s, "chicken"); // 11-25 내 브랜드로 독립하면 본사 사건이 없다
  add("e13", 0.5 * BR.f(s).near, hq && mo >= 10 && !seen("e13"));
  add("e14", 0.6, hq && mo >= 30 && !seen("e14"));
  add("e15", 0.4 * BR.f(s).risk, hq && mo >= 8 && !seen("e15", BR.f(s).risk > 1.5 ? 72 : 999)); // 사고 잦은 본사는 6년 뒤 또 터질 수 있다
  // 12-21 자리 잡은 가게 사건(가장 오래된 매장 나이로 연다. 본사 사건 l04 는 독립하면 없다)
  const old = [...stores].sort((a, b) => b.months - a.months)[0], LT = CH_LATE;
  if (LT.on && old.months >= LT.from) for (const k of Object.keys(LT.at)) add(k, LT.w, old.months >= LT.at[k] && !seen(k, LT.gap[k] ?? 999) && (k !== "l01" || !old.mgr) && (k !== "l04" || hq));
  if (!P.length) return null;
  const tot = P.reduce((a, x) => a + x[1], 0); let v = r.next() * tot, id = P[0][0];
  for (const [k, w] of P) { v -= w; if (v <= 0) { id = k; break; } }
  if (id === "e11") { const price = Math.round(stores.reduce((a, x) => a + sellPrice(s, x), 0) * r.range(1.0, 1.15)); return scene(s, id, st, { price }); }
  if (id === "e17") return scene(s, id, [...stores].sort((a, b) => b.months - a.months)[0]); // 가장 오래된 매장 튀김기
  if (/^l\d\d$/.test(id)) return scene(s, id, old); // 12-21 자리 잡은 가게 사건은 가장 오래된 매장에서
  return scene(s, id, id === "e06" || id === "e07" ? (stores.find((x) => x.morale < 45 && !x.mgr) || st) : st);
}

// ───────── 플러그인 ─────────
export default {
  key: "chicken", prefix: "ch_", hubName: "치킨집",
  init: () => ({ v: 2, lv: 0, step: 0, disc: 0, risk: 0, trained: false, stores: [], seq: 0, loan: 0, invested: 0, recovered: 0, profitCum: 0, opened: 0,
    fee: 0.15, wage: 1, cost: 0, costUp: 0, pop: 1, scandal: 0, barter: false, selfFill: 0, corp: false, seen: {}, hist: [], lossRun: 0, revRun: 0, hiRun: 0, riskT: -99, nextT: 0, shifts: 0, crewActs: 0, fams: 0, famN: 0 }),
  actions: {
    ch_prep: { n: "창업·출점 준비", ap: 1, hp: 3, desc: "가맹 상담 → 점주 교육 → 계약·오픈. BEP 뒤엔 2·3호점" },
    ch_shift: { n: "매장 근무(튀김·피크)", ap: 1, hp: 6, desc: "직접 튀기고 피크를 막는다. 인건비 −, 별점 +" },
    ch_market: { n: "배달퉁·플레이스 관리", ap: 1, hp: 2, desc: "리뷰 답글·사진·쿠폰. 플레이스 순위 +(광고비)" },
    ch_crew: { n: "알바 관리(면접·면담)", ap: 1, hp: 2, desc: "빈자리를 채우고 사기를 올린다. 이탈·태업 −" },
    ch_survey: { n: "상권 분석", ap: 1, hp: 2, desc: "동네 손님 구성과 5년 뒤 전망, 브랜드 궁합을 봐요. 창업 전과 계약 갱신 석 달 전에만 열려요", stat: { num: 0.4 } },
    ch_mgr: { n: "점장 고용/해지", ap: 0, hp: 0, desc: "점장 월급을 주고 매장을 맡긴다(투잡 칸 +1)" },
  },
  mg: { ch_shift: "hands" },
  money: { inc: ["치킨 매출"], exp: ["치킨 비용"] },
  spots: { alley: ["ch_shift"], apt: ["ch_market"] },
  can(s, id, arg) {
    const C = s.chicken;
    if (id === "ch_survey") return BR.surveyOpen(s) ? null : `계약 갱신 석 달 전에 열려요${C.ctT != null ? `(${C.ctT - s.t}개월 뒤 갱신)` : ""}`;
    if (id === "ch_prep") {
      if (C.step < 3) { if (C.prepT === s.t) return ["다음 달에", "정보공개서 14일 숙려 중: 다음 달에", "교육 끝, 견적은 다음 달에"][C.step]; if (C.step === 2 && capacity(s) < quote(s, "deliv", C.disc).total + 300) return `창업 자금 부족: 배달형도 ${won(quote(s, "deliv", C.disc).total)} 필요(현금+대출 한도 ${won(capacity(s))})`; return null; }
      if (!C.stores.length && s.t < (C.restT ?? -99)) return `가게를 넘기고 쉬는 중(${C.restT - s.t}개월)`; // 12-21 가게를 넘기고 회사로: 2년은 다시 열지 않는다
      if (!C.stores.length) return capacity(s) < quote(s, "deliv", 0).total + 300 ? `재창업 자금 부족(${won(quote(s, "deliv", 0).total)} 필요)` : null;
      if (C.lv < 4 || !bepFull(s)) return C.lv < 4 ? "2호점은 Lv4부터 · 1호점 투자금을 다 찾은 뒤" : "2호점은 1호점 투자금을 다 찾은 뒤부터";
      if (C.stores.length >= 3) return "매장 3곳이 한계예요";
      if (s.t < C.nextT) return `출점 보류 중(${C.nextT - s.t}개월)`;
      if (capacity(s) < quote(s, "deliv", 0).total + 300) return `출점 자금 부족(${won(quote(s, "deliv", 0).total)} 필요)`;
      return null;
    }
    if (!C.stores.length) return C.step < 3 ? "먼저 창업 준비(오픈)" : "매장이 없어요";
    if (id === "ch_shift") { const st = C.stores.find((x) => x.id === arg) || C.stores[0]; if (st.months === 0 && st.ap >= 2) return "오픈 준비 근무는 충분해요"; }
    if (id === "ch_mgr") { const st = C.stores.find((x) => x.id === arg) || C.stores[0]; if (st.mgr) { const why = SJ.slotLock(s, () => { st.mgr = false; return () => { st.mgr = true; }; }); if (why) return why; } } // 버그 6: 마지막 점장을 끊으면 투잡 칸이 준다
    return null;
  },
  act(s, r, id, arg, boost = 1) {
    const C = s.chicken, P = pi(s);
    if (id === "ch_survey") { const ais = BR.survey(s, r); return { lines: [`상권 분석: ${ais.map((a) => BR.AREAS[a].n).join("·")}`, "손님 구성·5년 뒤 전망·브랜드 궁합을 알았어요"], msg: "토요일 저녁, 골목 입구에 서서 지나가는 사람을 셌다. 배달 오토바이가 어느 집으로 들어가는지도 적었다." }; }
    if (id === "ch_prep") {
      if (C.step < 3) C.prepT = s.t;
      if (C.step === 0 && !C.brand && !C.pickA) return { lines: ["부동산 발품"], msg: "부동산 세 곳을 돌았다. 자리부터 정해야 한다.", scene: BR.areaScene(s, r) };
      if (C.step === 0 && !C.brand) return { lines: ["창업 박람회"], msg: "부스마다 줄이 길다. 간판부터 정해야 한다.", scene: BR.pickScene(s) };
      if (C.step === 0) return { lines: ["정보공개서 수령"], msg: "본사 상담실의 커피는 달았다. 계약서는 두꺼웠다.", scene: scene(s, "e01") };
      if (C.step === 1) return { lines: ["점주 교육 신청"], msg: offCo(s) ? "교육 일정표: 월~금 09:00~18:00. 닷새를 통째로 비워야 한다." : "교육 일정표: 월~금 09:00~18:00. 회사도 월~금 09:00~18:00이다.", scene: scene(s, "e03") };
      if (C.step === 2) return { lines: ["견적서 도착"], msg: "견적서를 펼치는 순간 숫자가 두 배가 됐다.", scene: scene(s, "e02") };
      if (!C.stores.length) return { lines: ["재창업 견적"], msg: "다시 견적서를 받았다. 이번엔 숫자를 끝까지 읽었다.", scene: scene(s, "e02") };
      return { lines: ["출점 상담"], msg: "슈퍼바이저가 태블릿을 켰다.", scene: scene(s, "e10") };
    }
    const st = C.stores.find((x) => x.id === arg) || C.stores[0];
    if (id === "ch_shift") {
      st.ap += 1; st.shifts++; C.shifts++;
      st.fry = clamp(st.fry * 0.5 + clamp((boost - 0.7) / 0.8, 0, 1) * 0.5 + (C.trained ? 0.04 : 0) + mod(s, "chFry", 0), 0, 1);
      if (st.crew < st.crewNeed && r.chance(0.5)) st.morale = clamp(st.morale + 3, 0, 100);
      st.morale = clamp(st.morale + 2 * boost, 0, 100);
      gainStat(s, "hands", 0.3); gainStat(s, "body", 0.3);
      return { lines: [`${st.name} 근무 ${Math.round(st.ap * 10) / 10}/${needAp(s, st)}`, `튀김 품질 ${Math.round(st.fry * 100)}`, st.shifts > CH_REAL.self.max ? "인건비 절감 없음(한 달 " + CH_REAL.self.max + "번까지)" : `인건비 −${won(Math.round(CH_REAL.self.save * P))}`, ...(st.shifts >= CH_REAL.self.hpFrom ? [`이번 달 ${st.shifts}번째 근무: 몸이 상해요(월말 스태미너 −${(st.shifts - CH_REAL.self.hpFrom + 1) * CH_REAL.self.hp})`] : [])], msg: r.pick(["180도 기름, 7분 30초. 바구니를 올리면 탁탁 소리가 난다.", "금요일 밤 9시, 주문 알림이 멈추질 않는다. 앞치마가 기름으로 반짝였다.", "알바가 그만둔 자리, 오늘은 내가 튀긴다.", "치킨무를 세 박스째 채웠다. 손목이 시큰하다."]) };
    }
    if (id === "ch_market") {
      st.mk = (st.mk || 0) + 1; const eff = st.mk <= 2 ? 1 : 0.35; // 한 달 두 번까지 제대로, 그 뒤는 체감
      const add = Math.round((14 + s.st.mkt / 8) * eff * Math.min(1.3, boost) * (1 - st.buzz / 130));
      st.buzz = clamp(st.buzz + add, 0, 100); st.rating = clamp(st.rating + 0.015 * eff, 3.4, 5);
      const ad = Math.round(25 * P); s.cash -= ad; addMoney(s, "exp", "치킨 비용", ad);
      gainStat(s, "mkt", 0.4);
      return { lines: [`${st.name} 입소문 +${add}`, `광고비 −${won(ad)}`, ...(eff < 1 ? ["이번 달은 효과가 줄었어요"] : [])], msg: r.pick(["리뷰 답글 37개. \"사장님 정성에 재주문해요\"가 하나 있었다.", "메뉴 사진을 다시 찍었다. 양념이 반짝이게, 조명은 노랗게.", "플레이스 사진을 바꾸고 '동네 치킨' 키워드를 넣었다.", "재주문 쿠폰을 리뷰 이벤트로 걸었다."]) };
    }
    if (id === "ch_crew") {
      st.ap += 0.5; C.crewActs++;
      let line;
      if (st.crew < st.crewNeed) { st.crew++; st.morale = clamp(st.morale + 4, 0, 100); line = `알바 채용: ${st.crew}/${st.crewNeed}명`; }
      else { st.morale = clamp(st.morale + 14 + s.st.talk / 12, 0, 100); line = `알바 사기 ${Math.round(st.morale)}`; }
      gainStat(s, "talk", 0.3);
      return { lines: [line], msg: st.crew < st.crewNeed ? "면접 세 명 잡았는데 한 명 왔다." : r.pick(["마감 후 알바들과 떡볶이. \"사장님 다음 주도 나와요?\"", "근무표를 2주 먼저 짜 줬다. 다들 표정이 밝아졌다.", "주휴수당 계산을 다시 해 보니 맞았다. 안심."]) };
    }
    if (id === "ch_mgr") {
      st.mgr = !st.mgr; st.mgrIdle = 0;
      return { lines: [st.mgr ? `${st.name} 점장 고용: 월 ${won(Math.round(310 * C.wage * P))}(알바 시간 −${won(Math.round(140 * P))}), 근무 필요 0.5` : `${st.name} 점장 해지`], msg: st.mgr ? "\"사장님 걱정 마세요.\" 걱정이 시작됐다." : "다시 내가 튀긴다." };
    }
    return null;
  },
  month(s, r, notes, scenes) {
    const C = s.chicken, P = pi(s); let total = 0, rev0 = 0, fsc = null;
    BR.brandMonth(s, r, notes, scenes);
    stageTick(s, notes, scenes); // 11-30 커지면 보드 바꾸기(스위치가 꺼져 있으면 아무 일도 안 한다)
    if (!C.stores.length) { C.hist.push(0); if (C.hist.length > 24) C.hist.shift(); famIdle(s, notes); return 0; }
    if (C.costUp > 0) C.costUp--;
    if (C.scandal > 0) C.scandal--;
    if (C.selfFill > 0) C.selfFill--;
    const syn = (SYN.on(s, "ch_insta") ? 1.04 : 1) * (SYN.on(s, "ch_ucafe") || C.barter ? 1.03 : 1);
    const indep = SP.hidOpen(s, "chicken"), matR = BR.f(s).mat - (indep ? CH_HID.mat : 0), adR = indep ? 0 : BR.f(s).ad; // 11-25 내 브랜드 독립
    const RL = CH_REAL, uPro = undPro(s), uW = uPro ? CH_UND.waste : 1, uH = uPro ? CH_UND.hidLab : RL.hidLab; // 11-28 업의 이해도 전문부터: 폐기·숨은 인건비가 준다
    UND.fxNote(s, "chicken", C, notes, [[UND.TH.전문, `발주량과 근무표가 손에 익었어요. 폐기(초보 로스)가 절반으로, 숨은 인건비가 ${+(RL.hidLab * 100).toFixed(1)}% → ${+(CH_UND.hidLab * 100).toFixed(1)}%로 줄어요`], [UND.TH.장인, "가맹 계약 갱신 때 '장부를 펴 놓고 조건을 다시 쓴다' 선택지가 생겨요"]]);
    for (const st of C.stores) {
      fillStats(st, s.t); // 12-05 성적표 평생 기록(옛 저장은 처음 한 번 채운다)
      const T = TYPES[st.type], need = needAp(s, st) + (C.selfFill && !st.mgr ? 1 : 0), q = st.mgr ? clamp(0.85 + 0.15 * st.ap / need, 0, 1) : clamp(st.ap / need, 0, 1), own = st.mgr ? 0 : Math.min(RL.self.max, st.shifts);
      const age0 = st.months, ageK = ageMul(st); // 11-27 매장 나이(이번 달 정산 기준)
      // 알바: 사기·이탈·태업
      const short = Math.max(0, st.crewNeed - st.crew), cover = Math.min(short, Math.floor(st.shifts / 2)), unc = short - cover;
      st.morale = clamp(st.morale + (58 - st.morale) * 0.25 - (C.wage > 1.08 ? 2 : 0) + (st.inc ? 4 : 0) - unc * 4 + (q - 0.5) * 6, 0, 100);
      // 별점·순위
      const fry = st.mgr && !st.shifts ? Math.min(st.fry, 0.45) : st.fry;
      let target = 4.32 + 0.28 * q + 0.22 * fry + (C.trained ? 0.04 : 0) + (SYN.on(s, "ch_cook") ? 0.05 : 0) + mod(s, "chStar", 0) - 0.07 * unc - 1.4 * Math.max(0, st.price - 1) - (st.morale < 35 ? 0.1 : 0) + (st.revEv ? CH_F30.rev.star : 0) - (st.revOff > 0 ? CH_F30.rev.off : 0);
      st.rating = clamp(st.rating + (target - st.rating) * 0.4 + 0.03 * r.normal(), 3.4, 5);
      st.rank = clamp(Math.round(29 - st.buzz * 0.17 - (st.rating - 4.4) * 22 + r.int(-1, 1)), 1, 30);
      const mk = (30 - st.rank) / 29;
      // 주문 → 매출
      let dem = (0.9 + 0.25 * mk) * (1 + (st.rating - 4.6) * 0.35) * seas(s.cal) * st.loc * (st.zone || 1) * C.pop * syn * (0.75 + 0.25 * q) * Math.pow(st.price, -1.5);
      dem *= ageK * (st.luck ?? 1); // 11-27 공사 반달 → 오픈 효과 석 달 → 꺼짐·회복 → 단골(ageMul) × 자리 운. 예전: 6개월 램프(0.8 + 0.035 × 달)
      dem *= SJ.ramp(s, "chicken"); // 첫 매장 초반 고생: 배달앱 순위·리뷰가 쌓일수록 1로(sj.js ENTRY)
      dem *= chDayX(s, st); // 12-13 낮의 일: 회사를 나온 뒤 본업 길 배율(회사를 다니면 1)
      if (unc) dem *= 1 - 0.08 * unc;
      if (st.morale < 35) dem *= 0.95;
      if (st.mgr && !st.inc && st.shifts < 1) dem *= CH_TXT.auto; // 오토 운영: 직원은 매출을 올릴 이유가 없다
      if (C.scandal) dem *= CH_TXT.scandal;
      dem *= BR.dem(s) * BR.fitOf(s, st); // 11-23 브랜드 힘 × 올해 인기 × 상권 궁합·상권 크기
      if (st.lost) { dem *= 1 - st.lost; st.lost = 0; }
      if (s.era?.winter) dem *= 0.95;
      if (st.app) dem *= 0.985;
      dem *= flagMul(st) * (st.freshM > 0 ? 1 + CH_F30.renew.boost : 1) * (st.old ? 1 - CH_F30.renew.old : 1); // 11-22 깃발·리뉴얼
      dem *= BZ2.chMul(s, st); // 12-17 사업형 틀: 낡음 · 신메뉴(꺼져 있으면 1)
      if (st.bon?.m > 0) dem *= st.bon.x; // 12-21 자리 잡은 가게 사건: 몇 달 동안 주문 ±%
      dem = Math.max(0.2, dem * (1 + 0.05 * r.normal()));
      const orders = Math.round(T.base * D.sideK("chicken") * dem / 2.4), rev = Math.round(orders * 2.4 * P * st.price);
      const loyal = !indep && !st.old && age0 >= RL.loyal.from ? RL.loyal.mat : 0; // 장기 가맹점 물류 단가 인하
      const waste0 = st.vet || st.pre ? 0 : rev / st.price * RL.rookie.waste * CHRK * clamp(1 - age0 / RL.rookie.m, 0, 1), waste = waste0 * uW; // 초보 사장 로스
      const mat = rev / st.price * (matR - loyal) * (C.costUp ? 1.1 : 1) * (1 + C.cost) + (st.revEv ? rev * CH_F30.rev.cost : 0) + waste;
      const hqM = indep ? 0 : Math.min(mat - waste, rev / st.price * RL.hq); // 재료비 안의 본사 물류 마진(표시용)
      const rider = rev * T.dshare * (RL.rider.old + (RL.rider.fresh - RL.rider.old) * clamp(1 - age0 / RL.rider.m, 0, 1)) * CHRK * (st.app ? 0.8 : 1); // 배달비 점주 부담
      const fee = rev * T.dshare * C.fee * (st.app ? 0.8 : 1) + rider;
      const promo = age0 <= RL.open.m ? rev * RL.open.promo * CHRK : 0; // 오픈 행사비
      const labB = (T.lab + 0.1 * T.base * dem) * C.wage * P * (1 - 0.12 * short);
      let lab = labB * (1 + uH * CHRK) - own * RL.self.save * P - (st.fam ? 120 * P : 0) - (C.selfFill && !st.mgr ? 40 * P : 0);
      lab = Math.max(T.lab * 0.4 * P, lab) + (st.mgr ? (310 * C.wage - 140) * P : 0); // 점장 월급 − 점장이 대신하는 알바 시간
      const other = rev * (C.corp ? 0.015 : 0.03) + (45 - CH_F30.flag.def * CH_F30.flag.cost + (st.flags ?? CH_F30.flag.def) * CH_F30.flag.cost) * P + (st.inc ? rev * 0.015 : 0) + rev * adR + promo; // 본사 광고 분담금(독립하면 없음) + 오픈 행사비
      const cost = Math.round(mat + fee + lab + st.rent + other);
      const profit = rev - cost;
      s.cash += rev - cost; addMoney(s, "inc", "치킨 매출", rev); addMoney(s, "exp", "치킨 비용", cost);
      st.last = { orders, rev, cost, profit, mat: Math.round(mat), fee: Math.round(fee), lab: Math.round(lab), rent: st.rent, other: Math.round(other), q, unc, hq: Math.round(hqM), rider: Math.round(rider), waste: Math.round(waste), promo: Math.round(promo), ad: Math.round(rev * adR), age: +ageK.toFixed(3), ...(uPro ? { und: Math.round(waste0 - waste + labB * (RL.hidLab - uH) * CHRK) } : {}) };
      st.hist.push(profit); if (st.hist.length > 24) st.hist.shift();
      st.cum += profit; total += profit; rev0 += rev;
      if (!st.bestM || rev > st.bestM.v) st.bestM = { t: s.t, v: rev }; if (!st.worstM || rev < st.worstM.v) st.worstM = { t: s.t, v: rev }; // 12-05 성적표 평생 기록
      st.revOk = rev >= LV_K.r2 * P ? st.revOk + 1 : 0;
      if (st.fam) { s.fam.happy = clamp(s.fam.happy - 2 * mod(s, "chFamTire", 1), 0, 100); C.fams++; }
      // 알바 이탈
      const quitP = clamp(0.05 + (60 - st.morale) / 260, 0.02, 0.35) * mod(s, "chQuit", 1);
      if (!st.mgr && st.crew > 0 && r.chance(quitP)) { st.crew--; notes.push(`${st.name}: 알바 한 명이 그만뒀다(${st.crew}/${st.crewNeed}명). 빈자리는 내가 튀겨야 한다`); }
      if (st.mgr && st.crew < st.crewNeed) st.crew = Math.min(st.crewNeed, st.crew + 1); // 점장이 뽑는다
      if (st.mgr && st.shifts < 1 && !st.inc) st.mgrIdle++; else st.mgrIdle = 0;
      st.buzz = Math.max(0, st.buzz * 0.78 - (st.months > 18 ? 1 : 0)); st.fry = st.fry * 0.85 + 0.45 * 0.15;
      if (st.months > 0 && st.months % 24 === 0) { const up = SP.rentUpOf(s, "chicken", st); st.rent = Math.round(st.rent * (1 + up)); notes.push(up ? `${st.name}: 건물주가 월세를 ${Math.round(up * 100)}% 올렸다${up < SP.SPACE_RENT ? "(건물주 인연 덕에 덜 올림)" : ""} (${won(st.rent)})` : `${st.name}: 재계약, 월세 그대로 (건물 장기 임대 · ${won(st.rent)})`); } // 11-25 2년마다 5%, 건물주가 반기면 3%(space.js)
      if (!st.mgr && st.shifts >= RL.self.hpFrom) { const d = (st.shifts - RL.self.hpFrom + 1) * RL.self.hp; s.hp = Math.max(0, s.hp - d); notes.push(`${st.name}: 이번 달 ${st.shifts}번을 직접 튀겼다. 손목과 허리가 먼저 안다(스태미너 −${d})`); } // 11-27 직접 하면 몸이 상한다
      st.months++; st.ap = 0; st.shifts = 0; st.mk = 0;
      if (st.months === RL.open.m + 1 && ageMul(st) < RL.open.mul) notes.push(`${st.name}: 오픈 효과가 빠졌다. 배달앱 '신규' 딱지가 떨어지고 주문이 ×${ageMul(st).toFixed(2)}로 줄었다. 단골이 쌓이는 ${RL.dip.end}달째까지 조금씩 돌아온다`);
      if (st.months === RL.reg.from) notes.push(`${st.name}: ${Math.floor(RL.reg.from / 12)}년을 넘게 버텼다. 이름 대신 "늘 먹던 걸로"라고 적는 단골이 생겼다(단골 주문이 ${Math.round(RL.reg.to / 12)}년 차까지 조금씩 늘어 +${Math.round(RL.reg.max * 100)}%)`);
      if (st.months === RL.loyal.from + 1 && !indep) notes.push(st.old ? `${st.name}: 가맹 ${Math.round(RL.loyal.from / 12)}년. 리뉴얼을 거부한 매장은 장기 가맹점 우대에서 빠졌다` : `${st.name}: 가맹 ${Math.round(RL.loyal.from / 12)}년. 본사가 장기 가맹점 물류 단가를 내렸다(재료비 −${(RL.loyal.mat * 100).toFixed(1)}%p)`);
      // 11-22 깃발 경쟁·리뉴얼·리뷰 이벤트
      { const F3 = CH_F30.flag, R3 = CH_F30.renew; st.flags ??= F3.def; st.rv ??= F3.def;
        if (st.months >= 2) { if (st.rv < F3.max && ((st.flags > st.rv && r.chance(F3.rvUp)) || r.chance(F3.rvRand))) { st.rv++; if (s.t - (C.flagT ?? -99) >= F3.gap) { C.flagT = s.t; fsc = fsc || flagScene(s, st); } else notes.push(`${st.name}: 옆 치킨집 깃발이 ${st.rv}개로 늘었다`); } else if (st.rv > F3.def && st.flags <= st.rv && r.chance(F3.rvDown)) st.rv--; }
        if (st.freshM > 0) st.freshM--; if (st.bon && !(--st.bon.m > 0)) delete st.bon;
        if (st.revEv) st.revM = (st.revM || 0) + 1; else if (st.revOff > 0) st.revOff--;
        if (indep) { /* 독립한 가게엔 본사 리뉴얼 요구가 없다 */ }
        else if (st.months % R3.every === 0 && st.renewAt !== st.months) { st.renewAt = st.months; if (BZ2.chSkipAsk(st)) notes.push(`${st.name}: 본사 리뉴얼 공문이 왔다. 얼마 전에 손본 매장이라 이번엔 넘어갔다`); else fsc = renewScene(s, st, "ask"); }
        else if (st.old && st.refuseT !== undefined && st.months - st.refuseT === R3.wait) { if (r.chance(R3.refuseP)) fsc = renewScene(s, st, "deny"); else { st.refuseT = undefined; notes.push(`${st.name}: 본사가 이번 재계약은 넘어갔다. 낡은 매장은 그대로`); } } }
      // 창업대출 원금: 5년 분할(이자는 대출 이자로 따로 나간다)
      if (st.loan > 0) { const p = Math.min(st.loan, Math.round((st.loan0 || st.loan) / 60)); st.loan -= p; C.loan = Math.max(0, C.loan - p); s.cash -= p; addMoney(s, "exp", "창업대출 원금", p); if (st.last) st.last.prin = p; const l = s.loans.find((x) => x.n === "창업대출"); if (l) { l.amt -= p; if (l.amt <= 1) s.loans = s.loans.filter((x) => x !== l); } }
      if (st.months === 1) scenes.push(scene(s, "e04", st));
      if (st.mgr && st.mgrIdle >= 3 && !C.seen.e16) scenes.push(scene(s, "e16", st));
    }
    C.profitCum += total; C.hist.push(Math.round(total)); if (C.hist.length > 24) C.hist.shift();
    if ((C.famDebt || 0) > 0 && total > 0) { const l = famPay(s, Math.max(FAM.min, Math.round(total * FAM.rate))); if (l) notes.push(`치킨: ${l}`); } // 12-05 흑자인 달: 순이익의 20%(최소 50만)를 가족에게 갚는다
    C.lossRun = total < 0 ? C.lossRun + 1 : 0;
    const sal = salary(s);
    C.hiRun = sal && total >= sal * 1.5 ? C.hiRun + 1 : 0;
    // 단계
    const st1 = C.stores[0], bepNeed = bepNeedOf(s, st1);
    const up = (n, line) => { if (C.lv < n) { C.lv = n; notes.push(`치킨 단계 업! Lv${n} ${LV[n].n}: ${LV[n].open}`); log(s, `치킨 Lv${n} ${LV[n].n}`, "work"); if (line) notes.push(line); } };
    if (C.lv === 1 && C.stores.some((x) => x.revOk >= 3 && x.rating >= LV2_STAR)) up(2);
    if (C.lv === 2 && rev0 >= LV_K.r3 * P && total >= LV_K.p3 * P) up(3);
    if (C.lv === 3 && st1 && st1.cum >= bepNeed * LV_K.bep) up(4, bepFull(s) ? "본사 다점포 상담이 열렸어요(창업·출점 준비)" : "2호점 상담은 1호점 투자금을 다 찾으면 열려요");
    if (C.lv === 4 && C.stores.length >= 3 && C.hiRun >= 1) up(5);
    // 매년 1월: 최저임금·인구 감소
    if (s.cal === 12) { const upw = r.int(3, 7); C.wageNext = upw; if (!C.seen.e09) scenes.push(scene(s, "e09", st1, { up: upw })); else notes.push(`내년 최저임금 +${upw}%. 인건비 계산을 다시 했다`); }
    if (s.cal === 1) { C.wage *= 1 + Math.max(0.5, (C.wageNext || 4) - CH_BAL.wageInfl) / 100; C.pop *= 0.995; notes.push("출생아 감소·1인 가구: 동네 치킨 주 고객이 조금 줄었다(수요 −0.5%)"); }
    if (!C.costUp && r.chance(0.02)) { C.costUp = 5; notes.push("닭값·식용유 급등! 5개월 동안 재료비 +10%. 본사 필수구매가도 같이 올랐다"); }
    if (r.chance(0.04)) notes.push(r.pick(["근처에 다른 치킨 브랜드가 생겼다. 전단지가 우리 문에도 꽂혔다", "배달 라이더가 모자라 주문이 20분씩 밀렸다", "본사에서 새 시즌 메뉴 교육 공문이 왔다(필수 구매 소스 추가)"]));
    // 11-22 리뷰 이벤트 장면(처음 권유 / 오래 하면 함정)
    if (!fsc && !C.seen.rv1 && C.stores.some((x) => x.months >= 2) && !C.stores.some((x) => x.revEv) && r.chance(0.25)) fsc = revScene(s, "ask");
    else if (!fsc && C.stores.some((x) => x.revEv && x.revM >= 8) && s.t - (C.seen.rv2 ?? -99) >= 18 && r.chance(0.06)) fsc = revScene(s, "trap");
    if (fsc) scenes.push(fsc);
    // 본업 1.5배
    if (C.hiRun >= 6 && !C.seen.e12 && !(s.co.quit || s.co.fired)) scenes.push(scene(s, "e12", st1));
    // 위험 신호
    const dg = danger(s), ez = easeScene(s, dg); // 12-21 가게를 넘기고 회사로: 개인회생 앞에서 먼저 한 번
    if (ez) scenes.push(ez);
    else if (dg.lv >= 2 && s.t - C.riskT >= 4 && C.stores.length) { C.riskT = s.t; const w = [...C.stores].sort((a, b) => avgP(a) - avgP(b))[0]; scenes.push(scene(s, "risk", w, { why: C.lossRun ? `치킨집 적자 ${C.lossRun}개월째.` : `통장이 매달 ${won(dg.burn)}씩 줄고 있다. 버틸 수 있는 건 약 ${Math.round(dg.runway)}개월.`, fire: sellPrice(s, w, 0.6) })); }
    else if (r.chance(CH_LATE.on && C.stores.length && Math.max(...C.stores.map((x) => x.months)) >= CH_LATE.from ? CH_LATE.p : 0.13)) { const e = pickEvent(s, r); if (e) scenes.push(e); } // 12-21 자리 잡은 가게는 사건이 조금 더 자주
    { C._dm = 1; C._dv = 0; DAYCH.month(s, r, notes, scenes, chDayGood); const dv = C._dv; delete C._dm; delete C._dv; if (dv) { total += dv; C.profitCum += dv; C.hist[C.hist.length - 1] += dv; } } // 12-13 낮의 일(치킨 장면이 이미 뜬 달엔 장면을 미룬다) · 그달 낮의 일 수입은 이익에
    return total;
  },
  value(s) { const C = s.chicken; if (!C?.stores) return 0; return -(C.famDebt || 0) /* 12-05 가족에게 빌린 돈은 빚: 순자산에서 뺀다(매장을 다 넘긴 뒤에도 남는다) */ + C.stores.reduce((a, st) => a + Math.max(Math.round(st.dep + (sellPrice(s, st) - st.dep) * CH_NWK), st.dep + Math.round(st.equip * Math.max(0, 1 - st.months / 60))), 0); }, // 11-27 대표 결정: 순자산에 '지금 넘기면 받는 돈'(영업양수도 값)을 넣는다. 예전 값(보증금 + 설비 감가)보다 낮으면 예전 값
  passive(s) { const C = s.chicken; if (!C?.stores) return 0; return Math.round(C.stores.filter((st) => st.mgr).reduce((a, st) => a + Math.max(0, avgP(st)), 0)); },
  slot: (s) => !!s.chicken?.stores?.some((st) => st.mgr),
  todos(s) {
    const C = s.chicken, t = [];
    if (C.step < 3) t.push({ lv: 1, text: ["치킨: 가맹 상담·정보공개서 받기", "치킨: 점주 교육", "치킨: 견적 받고 오픈"][C.step] });
    for (const st of C.stores) {
      const n = needAp(s, st) + (C.selfFill && !st.mgr ? 1 : 0);
      if (st.ap < n) t.push({ lv: st.ap < n * 0.5 ? 2 : 1, text: `${st.name} 근무 ${Math.round(st.ap * 10) / 10}/${n}` });
      if (st.crew < st.crewNeed && !st.mgr) t.push({ lv: st.crew < st.crewNeed - 1 ? 2 : 1, text: `${st.name} 알바 빈자리 ${st.crewNeed - st.crew}명` });
    }
    const dg = danger(s); if (C.stores.length && dg.lv >= 2) t.unshift({ lv: 2, text: `개인회생 위험 신호 '${dg.n}': 치킨 보드 확인` });
    return t;
  },
  stopWhy: (s) => (s.chicken.stores.length ? "매장을 모두 양도하거나 폐점해야 접을 수 있어요" : null),
  idle(s, r, notes) { if (s.chicken) famIdle(s, notes); }, // 12-05 접은 뒤에도 남은 가족 빚은 여유가 있는 달마다 갚는다
  onStop: (s) => ((s.chicken?.famDebt || 0) > 0 ? `가족에게 빌린 돈 ${won(s.chicken.famDebt)}은 남아요(여유 있는 달마다 50만씩 갚음)` : ""),
  stopNote: (s) => ((s.chicken?.famDebt || 0) > 0 ? `가족에게 빌린 돈 ${won(s.chicken.famDebt)}은 접어도 남아요. 통장에 여유가 있는 달마다 50만씩 갚아요.` : ""),
  choose: { ...DAYCH.choose, ch_ev: evChoose, ch_ease: easeChoose, ch_flag: (s, r, i, ok) => f30Choose(s, r, i, ok, "ch_flag"), ch_renew: (s, r, i, ok) => f30Choose(s, r, i, ok, "ch_renew"), ch_revev: (s, r, i, ok) => f30Choose(s, r, i, ok, "ch_revev") },
  migrate(s, T) { if (!T.v) T.v = 1; T.famN ??= Math.min(FAM.max, Math.ceil((T.famDebt || 0) / FAM.amt)); /* 12-05 옛 저장: 빌린 횟수를 남은 빚으로 어림한다(두 번이 끝) */ T.seen = T.seen || {}; delete T.seen.undefined; /* 11-28 장면이 겹치던 버그가 남긴 찌꺼기 */ T.stores = T.stores || []; if (T.v < 2) { T.v = 2; for (const st of T.stores) { st.flags ??= CH_F30.flag.def; st.rv ??= CH_F30.flag.def; st.revEv = !!st.revEv; st.revM = st.revM || 0; st.revOff = st.revOff || 0; st.renewAt ??= Math.floor(st.months / CH_F30.renew.every) * CH_F30.renew.every; } } if (T.v < 3) { T.v = 3; for (const st of T.stores) if (st.luck == null) { st.pre = true; st.luck = 1; } } }, // 11-28 QA: 표시 이름을 pre 로(old 는 '리뉴얼 거부' 표시라 겹치면 주문 −3%·우대 제외·꼬리표가 붙었다) // v3(11-27): 현실화 전에 문 연 매장은 예전 규칙(꺼짐·초보 로스 없음, 자리 운 1)
  milestones: [
    { key: "ch_sign", title: "가맹 계약서에 서명", test: (s) => (s.chicken?.lv || 0) >= 1, lines: ["두꺼운 계약서 마지막 장에 이름을 썼다. 손에 땀이 났다.", "\"축하드립니다, 점주님.\" 점주님. 처음 듣는 호칭이다."] },
    { key: "ch_lv2", title: "별점 관리 사장님", test: (s) => (s.chicken?.lv || 0) >= 2, lines: [`배달퉁 별점 ${LV2_STAR}. 리뷰 알림이 울릴 때마다 심장이 먼저 뛴다.`, "\"사장님 답글 보고 시켰어요.\" 답글도 장사다."] },
    { key: "ch_lv3", title: "가족 경영", test: (s) => (s.chicken?.lv || 0) >= 3, lines: (s) => ["월매출 4,200만을 넘겼다. 토요일 저녁, 가족이 포장대에 섰다.", offCo(s) ? "엄마가 치킨무를 담으며 말했다. \"너 밥은 먹고 하는 거니?\"" : "엄마가 치킨무를 담으며 말했다. \"너 회사 다니는 거 맞니?\""] },
    { key: "ch_lv4", title: "투자금 70% 회수", test: (s) => (s.chicken?.lv || 0) >= 4, lines: ["1호점 투자금의 70%를 찾았다. 남은 30%만 찾으면 튀기는 닭이 진짜 내 몫이다.", "엑셀의 빨간 숫자가 눈에 띄게 줄었다."] },
    { key: "ch_lv5", title: "치킨 3형제", test: (s) => (s.chicken?.lv || 0) >= 5, lines: (s) => [`지도 앱에 ${BR.name(s)} 세 곳. 금요일 밤 세 매장 주문 알림이 동시에 울렸다.`, "회사 월급의 1.5배. 사원증이 갑자기 가볍다."] }, // 12-05 고른 브랜드 이름으로
    { key: "ch_end_ceo", end: true, kind: "good", epi: "치킨 세 매장을 법인으로 묶었다. 금요일 밤 주문 알림 세 개가 동시에 울린다.", title: "엔딩: 튀김 장인 법인 대표", test: (s) => !!s.chicken?.corp && (s.chicken?.stores?.length || 0) >= 3 && (s.fullJob === "chicken" || !!s.co?.quit), lines: ["회사에서는 보고서를 튀겼고, 이제는 닭을 튀긴다. 둘 다 바삭해야 산다."] },
    { key: "ch_end_hq", end: true, kind: "bad", epi: "간판은 유명했지만 남은 건 본사 몫이었다. 다음 계약서는 마지막 장부터 읽는다.", title: "엔딩: 본사만 배불렀다", test: (s) => (s.chicken?.hqWin || 0) >= 1, lines: ["간판은 유명했다. 그런데 그 간판 아래에 내가 없었다."] },
    { key: "ch_end_exit", end: true, kind: "good", epi: "치킨집은 웃으며 넘겼다. 튀김기 앞 화상 자국만 기념으로 남았다.", title: "엔딩: 깔끔한 양수도", test: (s) => (s.chicken?.exitGood || 0) >= 1 && (s.chicken?.lv || 0) >= 4, lines: ["들어갈 때보다 나올 때가 더 어려운 업종에서, 웃으며 문을 닫았다."] },
  ],
  perks: [
    { id: "p_ch_fry", n: "황금 손목", line: "7분 30초는 몸이 안다", pro: "치킨 튀김 품질 +0.06(별점 +)", m: { chFry: 0.06 }, got: "매장 근무 120번 + 별점 4.85 매장", test: (s) => (s.chicken?.shifts || 0) >= 120 && (s.chicken?.stores || []).some((st) => (st.rating || 0) >= 4.85) },
    { id: "p_ch_crew", n: "알바 대장", line: "근무표는 2주 먼저", pro: "치킨 알바 이탈 −40%", m: { chQuit: 0.6 }, got: "알바 관리 12번 + 매장 2곳", test: (s) => (s.chicken?.crewActs || 0) >= 12 && (s.chicken?.stores || []).length >= 2 },
  ],
  perkCine: { p_ch_fry: "ch_lv2", p_ch_crew: "ch_lv3" },
  synergy: [
    { id: "ch_insta", kind: "good", n: "인별그램 × 치킨", need: "인별그램 + 프랜차이즈 치킨", desc: "매장 계정·지역 해시태그: 주문 +4%, 본사 오너 논란 피해 절반", test: (s) => !!s.sj?.active?.includes("chicken") && !!s.sj?.active?.includes("insta") },
    { id: "ch_ucafe", kind: "good", n: "무인카페 × 치킨", need: "무인카페 + 프랜차이즈 치킨", desc: "가맹·매장 운영 노하우, 영수증 제휴: 주문 +3%", test: (s) => !!s.sj?.active?.includes("chicken") && !!s.sj?.active?.includes("ucafe") },
    { id: "ch_cook", kind: "good", n: "쿠킹 클래스 × 치킨", need: "홈카페·쿠킹 클래스 + 치킨", desc: "기름 온도 감각: 별점 +0.05", test: (s) => !!s.sj?.active?.includes("chicken") && (s.hb?.joined || []).includes("cook") },
    { id: "ch_night", kind: "bad", n: "튀김기 × 회사", need: "치킨 직접 운영 + 회사 다니는 중", desc: "퇴근하고 바로 매장: 근무할 때 회사 눈치가 쌓인다", test: (s) => !!s.sj?.active?.includes("chicken") && !(s.co?.quit || s.co?.fired) && !!s.chicken?.stores?.some((x) => !x.mgr) },
  ],
  traits: [
    { trait: "goldhand", t: "튀김 손이 빠르다: 치킨 별점 +0.04", m: { chStar: 0.04 } },
    { trait: "familyfirst", t: "가족이 매장을 돕는 걸 덜 힘들어한다", m: { chFamTire: 0.5 } },
    { trait: "crm", t: "단골 리뷰에 이름 불러 답한다: 치킨 별점 +0.04", m: { chStar: 0.04 } }, // 12-09 성향 카드 더함
  ],
  eff(s, eff, out) {},
  monthStart(s, r) { // 튀김기 × 회사: 직접 운영 중이면 매달 눈치 조금
    if (SYN.on(s, "ch_night")) { const n = s.chicken.stores.filter((x) => !x.mgr).length; s.co.eye = clamp(s.co.eye + 1.5 * n, 0, 100); }
  },
};
BZ2.use("ch", { sellPrice, sellStore, renewCost, CH_F30 }); // 12-17 사업형 공통 틀(engine/jobs/biz2.js)
