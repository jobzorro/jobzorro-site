// 무인카페 보드: 기계가 일하고 나는 청소·재고·점검. 렌탈 vs 구매, 원두 등급, 한 잔 가격, 여름 아이스 성수기, 먹튀·고장·10대 아지트.
import * as D from "./defs.js";
import { addMoney, log, won, gainStat, creditRoom, addLoan, helperPower, mod, pushUnl } from "./core.js"; // pushUnl: 12-16 보드 단계 해금 장면(함수 안에서만 쓴다)
import * as SYN from "./syn.js";
import * as SJ from "./sj.js"; // 초반 고생 배율(ramp)
import * as UND from "./und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 false)
import * as SP from "./space.js"; // 11-25 지점 수 파손 배율·히든 길 켜짐 여부
import * as SH from "./ucafe_shelf.js"; // 12-16 진열 구성 · 점검 갈래 · 상권 지도(스위치 UC_SHELF_ON, 꺼져 있으면 아무 일도 안 한다)
export { SH };
import * as BZ2 from "./jobs/biz2.js"; // 12-17 사업형 공통 틀(스위치 BIZ2_ON). 이 파일 맨 끝에서 use() 로 함수를 넘긴다

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 11-21 밸런스(기획 unmanned.json: 월매출 330~450만, 순익 중위 140만). 원래: 하루 기본 88잔, 잔당 원가 0.055(스페셜티 0.075), 렌탈 45만
// 11-21 밸런스 2차(10개 투잡 공통 비교): 동네 홍보를 꾸준히 하는 보통 플레이에서 매장당 월 300만 안팎(기획 p95)이 나와 하루 기본 110 → 95잔
export const UC_BAL = { cups: 95, unit: 0.046, unitSp: 0.064, rental: 38 };
// 11-26 챌린지 2차(대표 결정: "팔고 옮겨 다녀야 살 수 있는 느낌. 계속 있으면 안 되는 느낌"). 한자리에 오래 있으면 월세가 복리로 오르고, 옆에 경쟁점이 쌓이고, 기계가 늙는다.
// 세기 배율 K(봇 손잡이: 환경변수 UCK)는 경쟁 입점 확률과 기계 고장 증가에만 곱한다. 월세 인상폭은 화면에 보이는 숫자 그대로다
const UCK_DEF = 1; // 11-26 봇 2회차 300판(옮기는 봇 / 한 번도 안 옮기는 봇): K 1·권리금 8달 → 파이어 21.3% / 4.7%, 파산 1.3% / 12.0%. K 0.8 → 21.7% / 5.0%. 권리금 10달이면 25.0%
const envK = (k) => (typeof process !== "undefined" && +process.env?.[k]) || 0;
const envOff = (k) => typeof process !== "undefined" && process.env?.[k] === "0"; // 12-16 견주기용 끄기(봇): UCEL=0 값 규칙 · UCEV=0 수시 사건 변주
const K = envK("UCK") || UCK_DEF, KC = K * (envK("UCKC") || 1), KA = K * (envK("UCKA") || 1); // 따로 재 볼 때만: UCKC 경쟁 · UCKA 고장(기본 1)
export const UC_CH = {
  k: K,
  crowd: { t: 36, p0: 0.012, up: 0.004, pMax: 0.2, max: 4, fresh: 0 }, // 옆에 또 생긴다: 매장마다 달 1.2% + 매장 나이 1년마다 0.4%p(×K), 문 연 뒤 4곳까지. 3년 차(s.t 36)에 예고 장면. fresh: 새로 보는 자리의 경쟁 상한(0 = 끔. 1 로 켜면 옮기는 봇 파이어 47%라 껐다. 새 매장은 '문 연 뒤 생긴 경쟁 0곳'으로 시작하는 것만으로 충분하다)
  age: { from: 48, up: 0.01, upMax: 0.15, swap: 84, rental2: 52, buy: 2200, inst: 150, qDown: 0.03, qMax: 0.3, again: 36 }, // 기계가 늙는다: 4년부터 고장 +1%p/년(×K), 7년에 교체(렌탈 월 38 → 52, 구매 2,200). 버티면 맛 −0.03/년
  lease: { off: true /* 12-21 공통 재계약(space.js: 첫 재계약 이야기 장면·도장 찍기 전 흥정)과 겹쳐 월세가 두 번 올랐다. 공통 쪽만 남긴다 */, every: 24, up: [0.04, 0.06], hot: [0.06, 0.08], hotAvg: 150, dc: 50 }, // 월세 재계약: 2년마다 +4~6%, 최근 6달 평균 이익 150만(물가 반영) 이상이면 +6~8%. 협상(말빨) 성공하면 절반
  reg: { t: 72, warn: 6, gate: 300, keep: 0.8, fineP: 0.03, fine: [100, 200] }, // 무인 매장 규제: 6년 차(s.t 72). 인증기 매장당 300만, 없으면 밤 영업 금지(잔 수 ×0.8) + 달 3% 과태료 100~200만. 규제 뒤 새 매장은 개업비에 인증기가 들어간다
  sale: { mo: 8, perRival: 1, perAge: 0.5, ageFree: 3, min: 3, young: 0.6, clear: 8, mach: 700, machLife: 7, block: 12 }, // 양도: 권리금 = 최근 6달 평균 이익 × (8달 − 문 연 뒤 생긴 경쟁 1곳마다 1달 − 기계 3년 넘은 해마다 0.5달, 최소 3달). 적자면 철거비(평당 8만). 넘긴 상권은 12달 동안 다시 못 연다
  move: { at: 54, drop: 0.3, minM: 24 }, // 옮길 때 알림: 문 연 지 54달, 또는 1년 평균 이익이 고점보다 30% 넘게 줄었을 때 한 번
};
// 12-16 값의 답을 상권·경쟁에 묶는다(재미 검토 5-9 개선안 1, 대표 "추천대로"). 전에는 잔 수 ∝ (동네 한 잔 값 ÷ 내 값)^1.4 로 어디서나 같아, 이익이 가장 큰 값이 늘 원가 × 3.6 이었다.
// el: 상권마다 손님이 값을 따지는 정도(지수. 클수록 값을 올리면 잔 수가 많이 준다). 문 연 뒤 옆에 가게가 하나 생길 때마다 +up(스페셜티면 절반 · 히든 길이면 거의 0: 체인 영향과 같은 규칙).
// p0: 그 상권 가게들이 보통 받는 값(새 매장의 처음 값, 물가 반영). 전에는 어디서나 · 몇 년 차든 2,000원이었다. 끄기(봇 견주기): UCEL=0 → 지수 1.4 고정 · 처음 값 2,000원
export const UC_PRICE = { on: !envOff("UCEL"), def: 1.4, el: { apt: 1.3, univ: 1.75, office: 1.15, academy: 1.6, newtown: 1.25 }, up: 0.08, lo: 1.05, hi: 2.2, p0: { apt: 0.2, univ: 0.17, office: 0.24, academy: 0.18, newtown: 0.2 }, lab: [[1.2, "둔감"], [1.45, "보통"], [1.75, "민감"], [9, "아주 민감"]] };
export const priceEl = (st, U) => { const P = UC_PRICE; if (!P.on) return P.def; return clamp((P.el[st.ak] ?? P.def) + P.up * rivalN(st) * (st.bean ? UC_F30.chain.spHalf : 1) * (U?.hidOn ? UC_F30.chain.hid : 1), P.lo, P.hi); };
export const startPrice = (s, ak) => { const P = UC_PRICE; return P.on ? clamp(Math.round((P.p0[ak] ?? 0.2) * SYN.pi(s) * 100) / 100, 0.1, 0.45) : 0.2; };
export const elLabel = (el) => UC_PRICE.lab.find((x) => el <= x[0])[1];
// 화면용: 값 민감도 이름 · 100원 올리면 줄어드는 잔 수 비율 · 동네 한 잔 값(체인이 들어오면 내려간다) · 한 잔 원가 · 한 잔에 남는 돈(수수료·원가를 뺀 값. 월세·렌탈·전기는 따로)
export function priceInfo(s, st) {
  const U = s.uc, pi = SYN.pi(s), el = priceEl(st, U), numF = clamp(1.03 - (s.st?.num || 0) / 2000, 0.95, 1.03);
  const unit = (st.bean ? UC_BAL.unitSp : UC_BAL.unit) * pi * (U.beanUp ? 1.35 : 1) * stockOf(s).unit * (0.85 + 0.15 * D.scaleF(U.stores.length)) * numF;
  return { on: UC_PRICE.on, el, lab: elLabel(el), up100: 1 - Math.pow(st.price / (st.price + 0.01), el), ref: 0.2 * pi * chainRef(st, U), unit, left: st.price * (1 - 0.025) - unit };
}
// 주말 손님 비율(평일=1). 오피스가는 주말에 거의 안 온다
if (envK("UCFR")) UC_CH.crowd.fresh = envK("UCFR"); if (envK("UCMO")) UC_CH.sale.mo = envK("UCMO"); // 봇 손잡이: 새 상가 경쟁 상한 · 권리금 달 수
export const weekendF = (A) => (22 + 8 * (A.weekend ?? 1)) / 30;
export function init() { return { stores: [], listings: [], seq: 0, agent: false, hist: [], beanUp: 0, stock: "mid", ...(D.UC_STAGE_ON ? { stg: { sg: 1, sn: 1 } } : {}) }; } // stg: 12-16 보드 단계(없는 예전 저장은 처음 잴 때 지금 단계까지 본 것으로)

export function search(s, r, ak) {
  const A = D.UC_AREAS[ak], pi = SYN.pi(s), fresh = UC_CH.crowd.fresh > 0 && (s.t >= UC_CH.crowd.t || (s.uc.moves || 0) > 0); // 11-26 3년 차부터(또는 한 번 옮긴 뒤) 새로 보는 자리는 막 올라간 새 상가라 경쟁이 적다
  const ls = Array.from({ length: 3 }, () => {
    const size = r.int(6, 15), traffic = +(A.traffic * r.range(0.75, 1.25)).toFixed(2);
    const rent = Math.round(r.range(A.rent[0], A.rent[1]) * (size / 10) * (0.7 + traffic * 0.3) * pi * (s.era.rentup ? 1.15 : 1) / 5) * 5;
    return { id: "C" + (++s.uc.seq), t: s.t, ak, size, traffic, rent, dep: Math.round(rent * r.range(10, 15) / 100) * 100, key: Math.round(r.range(0, 1500) * pi / 50) * 50, comp: fresh ? Math.min(UC_CH.crowd.fresh, Math.max(0, A.comp + r.int(-1, 2))) : Math.max(0, A.comp + r.int(-1, 2)), ...(fresh ? { fresh: 1 } : {}) };
  });
  s.uc.listings = s.uc.listings.filter((l) => l.ak !== ak).concat(ls);
  return ls;
}
export const CCTV_COST = 80; // CCTV·결제 경보: 개업비에 늘 들어간다(만원, 물가 반영)
// machine: "rent"(월 렌탈) | "buy"(구매) · bean: 0 가성비 | 1 스페셜티
export function quote(s, L, o) { const pi = SYN.pi(s), sf = D.scaleF(s.uc.stores.length + 1); const fit = Math.round((900 + L.size * 60) * pi * sf); const mach = o.machine === "buy" ? Math.round(2200 * pi) : Math.round(150 * pi); const gate = s.uc?.ch?.regT != null ? gateCost(s) : 0; /* 11-26 규제 뒤 새 매장은 출입 인증기가 개업비에 들어간다 */ const cctv = Math.round(CCTV_COST * pi); /* 12-16 대표 "무인카페는 cctv가 생명이라 아예 만들때 CCTV 고정으로" */ return { fit, mach, gate, cctv, total: L.dep + L.key + fit + mach + gate + cctv }; }
export function contract(s, id, o) {
  const U = s.uc, L = U.listings.find((x) => x.id === id); if (!L) return { ok: false, msg: "매물이 없어요" };
  { const w = leftWait(s, L.ak); if (w) return { ok: false, msg: `${D.UC_AREAS[L.ak].n}: 방금 넘긴 상권이에요. ${w}달 뒤에 다시 열 수 있어요` }; }
  const q = quote(s, L, o), lack = q.total - s.cash;
  if (lack > 0) { if (lack > creditRoom(s) * 0.6 + 4000) return { ok: false, msg: `돈이 ${won(lack)} 모자라요` }; addLoan(s, "사업자대출", lack + 100, 0.048); s.cash += lack + 100; }
  s.cash -= q.total; addMoney(s, "exp", "무인카페 오픈", q.total);
  const n = U.stores.length + 1, A = D.UC_AREAS[L.ak];
  const st = { ...L, id: "S" + (++U.seq), name: `${n}호 ${A.n}`, machine: o.machine, bean: o.bean || 0, price: startPrice(s, L.ak), rating: 4.3, clean: 0, months: 0, ap: 0, last: null, hist: [], invested: q.total, cctv: true, broken: 0, mAge: 0, rivalN: 0, gate: q.gate > 0, t0: s.t, stV: 1, cum: 0, cupsT: 0 };
  U.stores.push(st); U.listings = U.listings.filter((x) => x !== L); if (D.UC_SHELF_ON) SH.ensure(s, st); /* 12-16 본사 추천 진열로 연다 */
  log(s, `${st.name} 무인카페 오픈 (${o.machine === "buy" ? "기계 구매" : "기계 렌탈"}). ${won(q.total)}`, "work");
  return { ok: true, msg: `${st.name} 오픈! 다음 달부터 기계가 일해요`, store: st };
}
export function close(s, id) {
  const U = s.uc, st = U.stores.find((x) => x.id === id); if (!st) return { ok: false };
  const q = saleQuote(s, st), back = q.total; if (D.UC_SHELF_ON) SH.leave(s, st, q); /* 12-16 상권 지도: 넘긴 자리 기록 */
  s.cash += back; addMoney(s, "inc", "무인카페 양도", back); U.stores = U.stores.filter((x) => x !== st);
  if (avg(st) > 0) U.soldN = (U.soldN || 0) + 1;
  U.moves = (U.moves || 0) + 1; U.keySum = (U.keySum || 0) + q.key; (U.left = U.left || {})[st.ak] = s.t; // 11-26 넘긴 상권은 한동안 다시 못 연다
  log(s, `${st.name} 양도 ${won(back)} (보증금 ${won(q.dep)}${q.mach ? ` · 머신 ${won(q.mach)}` : ""} · ${q.key >= 0 ? `권리금 ${won(q.key)}` : `철거비 ${won(-q.key)}`}) · ${Math.floor(st.months / 12)}년 ${st.months % 12}달 운영`, "work");
  return { ok: true, msg: `${st.name} 양도: 보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""} ${q.key >= 0 ? `+ 권리금 ${won(q.key)}` : `− 철거비 ${won(-q.key)}`} = ${won(back)}`, q };
}
const avg = (st) => { const h = st.hist.slice(-6); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
// 12-05 성적표 평생 기록(보드 판을 누르면 뜨는 창): t0 계약한 달 · cum 지금까지 번 돈 · cupsT 누적 잔 · bestM·worstM 매출(rev)이 가장 높은·낮은 달 {t, v}
// 옛 저장은 처음 한 번 채운다(번 돈은 hist 24달, 잔은 지난달 잔 × 운영 달, 최고·최저는 지난달 매출만)
function fillStats(st, t) {
  if (st.stV) return;
  const h = st.hist || [], m = st.months || 0;
  if (st.cum == null && m > h.length) st.cumEst = 1; // 12-05 QA: 옛 저장은 hist(최근 24달)만 남아 있어 그보다 오래 운영했으면 '최근 2년'으로 보인다
  st.cum = st.cum ?? Math.round(h.reduce((a, x) => a + (+x || 0), 0));
  st.cupsT = st.cupsT ?? Math.round((st.last?.cups || 0) * m);
  if (st.t0 == null && t != null) st.t0 = t - m;
  if (!st.bestM && st.last && st.last.rev != null && t != null) { st.bestM = { t: t - 1, v: st.last.rev }; st.worstM = { t: t - 1, v: st.last.rev }; }
  st.stV = 1;
}
// 화면용(저장을 건드리지 않음). t = 지금 달 번호(s.t)
export function storeStats(st, t) { let c = st; if (!st.stV) { c = { hist: st.hist, last: st.last, months: st.months, t0: st.t0 }; fillStats(c, t); } return { cum: c.cum || 0, cumEst: !!c.cumEst, cups: c.cupsT || 0, bestM: c.bestM || null, worstM: c.worstM || null, t0: c.t0 ?? null }; }
export function setPrice(s, id, v) { const st = s.uc.stores.find((x) => x.id === id); if (st) st.price = clamp(Math.round(v * 100) / 100, 0.1, 0.45); }
export function setBean(s, id, v) { const st = s.uc.stores.find((x) => x.id === id); if (!st) return { ok: false }; if (!st.bean && !stgOpen(s, "bean")) return { ok: false, msg: STG_LOCK }; st.bean = v ? 1 : 0; return { ok: true }; } // 12-16 잠긴 칸이면 안 바뀐다(보드 단계)
export const needAp = (s, st) => (s.uc.agent ? 0.25 : Math.max(0.5, Math.round((1 + (st.last?.cups ?? 1800) / 2500 + stockOf(s).ap) * 2) / 2)); // v4.29 원두 재고 방식

export function can(s, id, arg) { if (id === "uc_search") { const w = arg && D.UC_AREAS[arg] ? leftWait(s, arg) : 0; return arg && !D.UC_AREAS[arg] ? "없는 지역이에요" : w ? `방금 넘긴 상권이에요(${w}달 뒤)` : null; } if (!s.uc.stores.length) return "매장이 없어요"; if (id === "uc_agent" && s.uc.agent) { const U = s.uc; const why = SJ.slotLock(s, () => { U.agent = false; return () => { U.agent = true; }; }); if (why) return why; } if (id === "uc_agent" && !s.uc.agent && !stgOpen(s, "agent")) return STG_LOCK; if (id === "uc_agent" && s.uc.stores.length < 2) return "매장 2곳부터"; return null; }
export function act(s, r, id, arg, boost = 1) {
  const U = s.uc;
  if (id === "uc_search") { const ls = search(s, r, arg || "apt"); return { lines: [`${D.UC_AREAS[arg || "apt"].n} 매물 ${ls.length}개`], msg: D.UC_AREAS[arg || "apt"].tip }; }
  if (id === "uc_agent") { U.agent = !U.agent; return { lines: [U.agent ? `관리 대행 계약: 매장당 월 ${won(Math.round(40 * SYN.pi(s)))}, 청소·재고를 맡겨요` : "관리 대행 해지"], msg: U.agent ? "\"매일 아침 7시에 들러서 원두 채울게요.\"" : "다시 내가 새벽에 간다." }; }
  const st = U.stores.find((x) => x.id === String(arg ?? "").split(":")[0]) || U.stores[0]; /* 12-16 점검 갈래: arg 가 'S1:shelf' 꼴일 수 있다(매장 번호에는 ':' 가 없어 예전 부름은 그대로) */
  if (id === "uc_check") { const hf = clamp(0.85 + (s.st.hands || 0) / 300, 0.85, 1.25); st.ap += boost * hf; st.clean = Math.min(100, st.clean + Math.round(30 * boost * hf)); if (st.broken) { st.broken = 0; } gainStat(s, "hands", 0.3); const res = { lines: [`${st.name} 점검 ${Math.round(st.ap * 10) / 10}/${needAp(s, st)}`, "청결 +"], msg: r.pick(["새벽 6시, 원두 채우고 얼음통 비우고 테이블 닦기.", "컵 뚜껑이 다 떨어져 있었다. 편의점으로 뛰었다.", "그라인더 청소. 커피 가루가 손톱에 꼈다."]) }; const fx = D.UC_SHELF_ON ? SH.focus(s, st, String(arg ?? "").split(":")[1], U) : null; if (fx) { res.lines.push(...fx.lines); res.msg = fx.msg; } return res; } /* 12-16 점검 갈래(청소 · 기계 · 진열)의 몫과 흔적 */
  if (id === "uc_promo") { st.buzz = Math.min(100, (st.buzz || 0) + 12 + s.st.mkt / 10); gainStat(s, "mkt", 0.4); return { lines: [`${st.name} 동네 입소문 +`], msg: "아파트 단톡방에 \"첫 잔 1,000원\" 쿠폰을 뿌렸다." }; }
  return null;
}

export function month(s, r, notes, scenes) {
  const U = s.uc, pi = SYN.pi(s); let total = 0; const n0 = scenes.length, NK = UC_F30.night, 스크 = stockOf(s), dX = SP.dmgX(U.stores.length); // 11-25 지점 수 파손 배율
  U.hidOn = SP.hidOn(s, "ucafe"); // 11-25 히든 길 '내 원두 브랜드': 저가 체인 영향 거의 없음(chainRef)
  if (U.beanUp > 0) U.beanUp--;
  UND.fxNote(s, "ucafe", U, notes, [[UND.TH.숙련, "이제 자리를 보면 유동인구와 예상 잔 수가 숫자로 잡혀요(보던 자리에 표시)"], [UND.TH.장인, `매장을 넘길 때 권리금을 ${Math.round(UC_UND.key * 100)}% 더 받아 내요`]]);
  const CH = U.ch = U.ch || {}, ban = regOn(s); // 11-26 챌린지 상태(옛 저장엔 없다)
  for (const st of U.stores) {
    if (!st.cctv) st.cctv = true; // 12-16 CCTV 기본 설치: 예전 매장도 달린 것으로 본다
    fillStats(st, s.t); // 12-05 성적표 평생 기록(옛 저장은 처음 한 번 채운다)
    const A = D.UC_AREAS[st.ak], seas = D.UC_SEASON[s.cal - 1], q = U.agent ? 1 : clamp(st.ap / needAp(s, st), 0, 1);
    st.clean = clamp(st.clean * 0.4 + q * 60, 0, 100);
    if (D.UC_SHELF_ON) SH.pre(s, st, U, notes); // 12-16 진열 채우기 · 단골 바뀜 · 컵라면 청결 깎임
    const quality = 0.85 + st.bean * 0.15 + (st.machine === "buy" ? 0.08 : 0) + (SYN.on(s, "cook_uc") ? 0.08 : 0) + 스크.q - oldQ(st); // 11-26 낡은 기계를 안 바꾸면 맛이 떨어진다
    let cups = UC_BAL.cups * D.sideK("ucafe") * weekendF(A) * st.traffic * seas * quality * Math.pow(0.2 * pi * chainRef(st, U) / st.price, priceEl(st, U) /* 12-16 상권·경쟁마다 다른 값 민감도(전에는 1.4 고정) */) * (1 - 0.06 * st.comp) * (1 + (st.rating - 4.3) * 0.7) * (1 + (st.buzz || 0) / 300) * (st.months === 0 ? 0.6 : st.months < 3 ? 0.85 : 1);
    if (st.broken) cups *= 0.5;
    if (st.night === false) cups *= NK.keep; // v4.29 밤에 닫으면 새벽 손님만큼 빠진다
    else if (ban && !st.gate) cups *= UC_CH.reg.keep; // 11-26 규제: 출입 인증기가 없으면 밤 영업 금지
    cups *= SJ.ramp(s, "ucafe"); // 첫 매장 초반 고생(sj.js ENTRY)
    cups *= mod(s, "ucRepeat", 1);
    if (s.era.winter) cups *= 0.9;
    if (D.UC_SHELF_ON) cups *= SH.cupsMul(s, st, U, oldQ(st), quality); // 12-16 기본 0.92 × 음료 칸 × 기계 점검
    cups *= BZ2.ucMul(s, st); // 12-17 사업형 틀: 새 머신 · 분위기 바꾸기(꺼져 있으면 1)
    cups = Math.max(0, Math.round(cups * 30 * (1 + 0.07 * r.normal())));
    const shX = D.UC_SHELF_ON ? SH.sales(s, st, cups, U) : null; // 12-16 음료 칸 · 간식 판매 · 버림(만원)
    const numF = clamp(1.03 - (s.st.num || 0) / 2000, 0.95, 1.03); // 숫자: 재고·원가·정산을 꼼꼼히 본다(숫자 60이면 1)
    const theft = Math.round(cups * (0.01) * (st.night === false ? NK.theft : 1) * mod(s, "ucTheft", 1) * numF), rev = Math.round((cups - theft) * st.price) + (shX ? shX.rev : 0);
    const unit = (st.bean ? UC_BAL.unitSp : UC_BAL.unit) * pi * (U.beanUp ? 1.35 : 1) * 스크.unit * (0.85 + 0.15 * D.scaleF(U.stores.length)) * numF;
    const util = (22 + ([7, 8].includes(s.cal) ? 20 : s.cal === 6 ? 12 : [12, 1].includes(s.cal) ? 20 : s.cal === 2 ? 14 : [5, 9, 11].includes(s.cal) ? 5 : 0)) * pi /* 11-25 대표: 추울 때·더울 때 전기비가 오른다(겨울 난방도 여름 냉방만큼) */ * (st.night === false ? NK.util : 1);
    let cost = Math.round(st.rent + cups * unit + util + (st.machine === "rent" ? rentalOf(st) * pi : 0) + rev * 0.025 + (U.agent ? 40 * pi : 0) + 8 * pi);
    if (shX) cost += shX.cost; // 12-16 음료 칸 · 간식 원가와 버린 것
    // 별점: 청결·맛·고장
    const target = 4.1 + st.clean / 300 + st.bean * 0.15 - (st.broken ? 0.2 : 0) + 스크.star + (D.UC_SHELF_ON ? SH.starBonus(s, st, U) : 0); /* 12-16 청소 점검 */
    st.rating = clamp(st.rating + (target - st.rating) * 0.3 + 0.03 * r.normal(), 3.2, 4.95);
    st.buzz = Math.max(0, (st.buzz || 0) * 0.85);
    st.mAge = machAge(st) + 1; st.months++; st.ap = 0; // 11-26 기계 나이(달). 옛 저장은 매장 나이로 본다
    // 사건
    const breakP = breakOf(s, st, q, dX) * (D.UC_SHELF_ON ? SH.brkMul(s, st, U) : 1); /* 12-16 기계 점검: 그달 고장 절반 */ // 11-25 지점 하나 늘 때마다 고장 +30% · 11-26 기계 나이
    if (U.agent && st.broken) { st.broken = 0; notes.push(`${st.name}: 관리 대행 기사가 고장 난 머신을 고쳤다`); } // 12-16 저녁: 대행 중에는 점검 단추가 없어 고장이 영영 안 풀리던 버그. 한 달 반만 팔고 다음 달부터 돌아온다
    if (r.chance(breakP)) { const fix = st.machine === "rent" ? 0 : Math.round(r.int(30, 120) * pi); cost += fix; st.broken = 1; notes.push(`${st.name}: 커피 머신 고장${fix ? `, 수리비 ${won(fix)}` : "(렌탈이라 수리는 무료, 대신 며칠 멈춤)"}`); }
    else if (st.night !== false && st.months >= 3 && scenes.length === n0 && s.t - (U.nightT ?? -99) >= nightGap(U) && r.chance(NK.p24)) { U.nightT = s.t; scenes.push(nightScene(s, r, st)); } // 12-02 새벽 사고 장면은 매장을 합쳐 3달에 한 번(저장 칸 uc.nightT) // v4.29 24시간 매장의 새벽 사고
    else if (r.chance(0.06)) scenes.push(ucEvent(s, r, st, rev));
    if (스크 === UC_F30.stock.bulk && [6, 7, 8].includes(s.cal) && r.chance(스크.damp)) { st.rating = clamp(st.rating - 0.03, 3.2, 4.95); notes.push(`${st.name}: 쟁여 둔 원두가 습기를 먹었다. "오늘 커피 왜 이래요" 별점 −0.03`); }
    // 11-26 챌린지: 과태료 · 기계 교체 · 월세 재계약
    if (ban && !st.gate && r.chance(UC_CH.reg.fineP)) { const f = Math.round(r.int(UC_CH.reg.fine[0], UC_CH.reg.fine[1]) * pi); cost += f; notes.push(`${st.name}: 무인 매장 점검에서 걸렸다. 출입 인증기가 없어 과태료 ${won(f)}`); }
    if (st.mAge >= UC_CH.age.swap && (st.swapAsk == null || s.t - st.swapAsk >= UC_CH.age.again)) { st.swapAsk = s.t; scenes.push(swapScene(s, st)); }
    if (st.rentAsk) leaseApply(s, st, st.rentAsk.up); // 지난달 장면을 못 본 채 넘어왔으면 부른 대로
    if (!UC_CH.lease.off && st.months % UC_CH.lease.every === 0) { const LS = UC_CH.lease, hot = avg(st) >= LS.hotAvg * pi, rg = hot ? LS.hot : LS.up, up = Math.round(r.range(rg[0], rg[1]) * 1000) / 1000; st.rentAsk = { up, t: s.t }; scenes.push(leaseScene(s, st, up, hot)); }
    st.last = { cups, theft, rev, cost, q, ...(shX ? { sn: shX.sn, ws: shX.ws } : {}) }; /* 12-16 sn 간식 판매 · ws 버린 것 */
    st.hist.push(rev - cost); if (st.hist.length > 24) st.hist.shift();
    if (D.UC_SHELF_ON) SH.post(s, st, U, notes); // 12-16 질림 · 지난달 갈래 · 대행 진열 · 빈 칸/버림 한 줄
    st.cum += rev - cost; st.cupsT += cups; if (!st.bestM || rev > st.bestM.v) st.bestM = { t: s.t, v: rev }; if (!st.worstM || rev < st.worstM.v) st.worstM = { t: s.t, v: rev }; // 12-05 성적표 평생 기록
    if (st.months >= 12) st.peak = Math.max(st.peak || 0, avg12(st)); // 11-26 1년 평균 이익의 고점(여름·겨울 차이를 지우려고 1년으로 본다)
    if (!st.moveAsk && moveDue(st) && scenes.length - n0 < 2) { st.moveAsk = s.t; scenes.push(moveScene(s, st)); }
    s.cash += rev - cost; addMoney(s, "inc", "무인카페 매출", rev); addMoney(s, "exp", "무인카페 비용", cost); total += rev - cost;
  }
  // 근처 저가 프랜차이즈
  // v4.29 옆에 저가 커피 체인 입점 · 11-26 3년 차부터는 더 자주(달 5%), 매장마다 4곳까지. 처음 2곳은 저가 체인(장면), 그다음은 무인카페
  const CR = UC_CH.crowd, late = s.t >= CR.t;
  for (const st of U.stores) {
    if (rivalN(st) >= CR.max || !r.chance(crowdP(st))) continue;
    st.rivalN = rivalN(st) + 1; st.comp++; if (D.UC_SHELF_ON) SH.copy(s, st, notes); /* 12-16 옆 가게가 따라 놓는다 */
    if ((st.chain || 0) < UC_F30.chain.max) { st.chain = (st.chain || 0) + 1; scenes.push(chainScene(s, st)); } else notes.push(`${st.name} 옆 건물에 무인카페가 또 문을 열었다(주변 경쟁 ${st.comp}곳). 손님이 나뉜다${UC_PRICE.on ? `. 값을 견주는 손님이 늘었다(값 민감도 ${elLabel(priceEl(st, U))})` : ""}`);
  }
  if (U.stores.length && late && CH.crowdT == null) { CH.crowdT = s.t; scenes.push(crowdScene(s, U.stores[0])); }
  const RG = UC_CH.reg;
  if (U.stores.length && CH.regT == null && CH.warnT == null && s.t >= RG.t - RG.warn && s.t < RG.t) { CH.warnT = s.t; notes.push(`뉴스: 무인 매장 관리 기준이 ${RG.t - s.t}달 뒤부터 바뀐다. 밤에 청소년이 드나드는 것을 막는 출입 인증기와 위생 점검이 의무가 된다`); }
  if (U.stores.length && CH.regT == null && s.t >= RG.t) { CH.regT = s.t; scenes.push(regScene(s)); }
  hoursAsk(s, scenes, n0);
  if (U.stores.length && !U.beanUp && r.chance(0.015)) { U.beanUp = 6; notes.push("국제 원두값 급등! 6개월 동안 원두·우유 원가 +35%"); }
  if (D.UC_SHELF_ON) SH.monthEnd(s); // 12-16 동네 지도가 생긴 달
  BZ2.ucMonth(s, r, notes, scenes, n0); // 12-17 매장 넘겨받고 싶다는 연락(스위치 BIZ2_ON)
  U.hist.push(Math.round(total)); if (U.hist.length > 24) U.hist.shift();
  return total;
}
// 12-16 수시 사건 4갈래 × 3벌(재미 검토 5-9 개선안 5). 전에는 네 글 가운데 무작위라 같은 글이 되풀이됐다(매장 3곳이면 6달에 한 번꼴).
// 본 횟수를 적어(U.evN{갈래+번호: 횟수}) 덜 본 글부터 고르고, 바로 전 갈래(U.evK)는 피한다. 난수는 전처럼 한 번만 쓴다. 벌마다 제목이 달라 '세 번째부터 한 줄 처리'(core.js foldWide)도 벌마다 따로 센다.
// 끄기(봇 견주기): UCEV=0 → 예전 네 글을 무작위로
export const UC_EVX = { on: !envOff("UCEV") };
function ucEvList(s, st, rev) {
  const pi = SYN.pi(s), hot = [6, 7, 8].includes(s.cal), shut = st.night === false, nm = st.name;
  return {
    theft: [
      { t: "먹튀 영상", x: `${nm} CCTV에 결제 안 하고 음료만 들고 가는 학생 셋이 찍혔다. 이번 달만 다섯 번째.`, c: [{ t: "가게에 경고문과 영상 캡처를 붙인다", eff: { mental: -2 }, text: "먹튀가 줄었다. 대신 동네 맘카페에 '무서운 카페' 글이 올라왔다." }, { t: "경찰에 신고한다", eff: { mental: -4 }, text: "부모님이 찾아와 사과하고 음료값을 냈다." }] },
      { t: "한 컵으로 세 잔", x: `${nm} CCTV. 손님 한 명이 아메리카노 한 잔을 결제하고, 같은 컵을 들고 머신 앞에 세 번 섰다. 결제 한 번에 추출이 몇 번이고 되는 설정이었다.`, c: [{ t: "머신에 '결제 한 번에 한 잔' 잠금을 건다", eff: { cash: -Math.round(5 * pi) }, text: "설정 한 줄 바꾸는 데 기사 출장비가 들었다. 다음 날부터 정산이 맞는다." }, { t: "다음에 오면 직접 말한다", check: { stat: "talk", dc: 45 }, ok: { text: "\"아, 되는 줄 알았어요.\" 머쓱하게 웃고 두 잔 값을 더 냈다.", eff: { mental: 2 } }, ng: { text: "그 손님은 그 뒤로 새벽에만 온다. 화면으로만 본다.", eff: { mental: -4 } } }] },
      { t: "일찍 뽑힌 카드", x: `${nm} 정산이 사흘째 몇천 원씩 빈다. CCTV를 돌려 보니 결제 화면에서 카드를 일찍 뽑고 음료만 들고 가는 손님이 여럿이다. 일부러인지 실수인지 화면만으로는 모른다.`, c: [{ t: "키오스크에 '결제 완료 소리가 난 뒤에 카드를 빼 주세요'를 크게 붙인다", eff: { mental: -1 }, text: "실수였던 손님은 줄었다. 일부러였던 손님은 여전하다." }, { t: "결제가 끝나야 추출되게 순서를 바꾼다", eff: { cash: -Math.round(8 * pi), mental: 1 }, text: "업체에 설정비를 냈다. 줄은 조금 느려졌지만 정산이 맞기 시작했다." }] },
    ],
    teen: [
      { t: "10대 아지트", x: `밤마다 ${nm}에 중학생들이 모여 컵라면을 먹고 간다. 쓰레기와 소음 민원.`, c: [{ t: "밤 10시 이후 출입 제한(키오스크 설정)", eff: { cash: -Math.round(rev * 0.08) }, text: "조용해졌다. 야간 매출도 같이 줄었다." }, { t: "직접 가서 웃으며 정리 부탁", check: { stat: "talk", dc: 45 }, ok: { text: "\"네 사장님!\" 단골이 됐다.", eff: { mental: 2 } }, ng: { text: "무시당했다. 다음 날 더 많이 왔다.", eff: { mental: -6 } } }] },
      { t: "테이블 붙인 생일 파티", x: `토요일 저녁 ${nm} CCTV. 중학생 열 명이 테이블을 붙이고 케이크에 초를 꽂는다. 주문은 아이스티 두 잔. 바닥에 폭죽 종이가 깔렸다.`, c: [{ t: "'여럿이 오면 한 사람 한 잔' 안내문을 붙인다", eff: { cash: -Math.round(rev * 0.05) }, text: "주말 저녁이 조용해졌다. 학생 손님도 같이 줄었다." }, { t: "가서 같이 치우고 다음엔 다 같이 시켜 달라고 한다", check: { stat: "talk", dc: 45 }, ok: { text: "\"다음엔 다 시킬게요!\" 케이크 한 조각을 받아 왔다.", eff: { mental: 3 } }, ng: { text: "치우는 건 혼자였다. 폭죽 종이가 그라인더 밑에서도 나왔다.", eff: { mental: -5, hp: -4 } } }] },
      { t: "충전 원정대", x: `학원이 끝난 밤 11시, ${nm} 콘센트마다 보조 배터리와 킥보드 충전기가 꽂혀 있다. 주인들은 음료 없이 구석 자리에서 게임 중이다.`, c: [{ t: "밤 10시부터 콘센트 전원을 타이머로 끈다", eff: { cash: -Math.round(rev * 0.04) }, text: "충전 원정대는 사라졌다. 밤에 노트북을 펴던 손님 몇도 같이 사라졌다." }, { t: "'충전은 한 잔과 함께' 문구를 재치 있게 써 붙인다", check: { stat: "talk", dc: 40 }, ok: { text: "아이들이 문구 사진을 찍어 갔다. 다음 날부터 초코라떼가 팔린다.", eff: { mental: 2 } }, ng: { text: "문구 위에 낙서가 생겼다. '사장님 글씨 귀여워요.'", eff: { mental: -4 } } }] },
    ],
    ice: [
      { t: "얼음 기계 멈춤", x: `${hot ? "35도 폭염 토요일" : "손님 많은 토요일 오후"}, ${nm} 제빙기가 멈췄다. 아이스 주문이 다 실패하고 있다.`, c: [{ t: "편의점 얼음을 사서 달려간다", eff: { hp: -10, cash: -3 }, text: "얼음 20봉지. 손이 얼었다. 매출은 지켰다." }, { t: "그냥 둔다", eff: { cash: -Math.round(rev * 0.1) }, text: "\"아이스 안 돼요\" 리뷰가 달렸다." }] },
      { t: "한 덩어리가 된 얼음", x: `${hot ? "열대야가 이어진 주말" : "손님이 몰린 일요일 낮"}, ${nm} 얼음통 안에서 얼음이 한 덩어리로 붙었다. 버튼을 눌러도 헛도는 소리만 난다.`, c: [{ t: "달려가서 얼음을 깨고 통을 비운다", eff: { hp: -8 }, text: "국자로 얼음 덩어리를 깼다. 손목이 얼얼하다. 기다리던 손님이 박수를 쳤다." }, { t: "'아이스 잠시 품절'을 원격으로 띄운다", eff: { cash: -Math.round(rev * 0.08) }, text: "따뜻한 메뉴만 팔린 오후였다. 발길을 돌리는 뒷모습이 화면에 여럿 찍혔다." }] },
      { t: "정수 필터 경고등", x: `${nm} 머신에 주황 불이 들어왔다. 정수 필터를 갈 때다. '얼음에서 수돗물 냄새가 나요' 리뷰가 하나 달렸다.`, c: [{ t: "오늘 밤에 필터를 갈러 간다", eff: { hp: -6, cash: -Math.round(6 * pi) }, text: "필터값보다 주차비가 아까웠다. 물맛이 돌아왔다." }, { t: "주말 점검 때 같이 간다", eff: { cash: -Math.round(rev * 0.06) }, text: "그사이 같은 리뷰가 둘 더 붙었다." }] },
    ],
    mom: [
      { t: "동네 맘카페 후기", x: `동네 맘카페에 "${nm} 원두 바꿨나요? 요즘 맛있어요" 글이 올라왔다.`, c: [{ t: "감사 댓글과 쿠폰을 단다", eff: { mental: 3 }, text: "다음 주 매출이 확 뛰었다." }] },
      { t: "아파트 단톡방 캡처", x: `지인이 캡처를 보내 줬다. 아파트 단톡방에 "${nm} ${shut ? "아침 7시면 딱 열려 있어서 출근길에 들러요" : "학원 차 기다리는 동안 앉아 있기 좋아요"}"라는 글, 밑에 엄지가 열두 개.`, c: [{ t: "매장에 손글씨 감사 메모를 붙인다", eff: { mental: 3 }, text: "며칠 뒤 메모 옆에 누가 하트를 그려 놓았다." }, { t: "단톡방에 첫 잔 쿠폰을 전해 달라고 부탁한다", eff: { mental: 1, ucs_buzz: 8 }, text: "쿠폰 스무 장이 하루 만에 다 쓰였다. 절반은 처음 보는 얼굴이었다." }] },
      { t: "키오스크 옆 쪽지", x: `${nm} 키오스크 옆에 접힌 쪽지가 끼워져 있었다. "야간 근무 끝나고 여기서 마시는 한 잔이 제 하루 끝이에요. 오래 해 주세요."`, c: [{ t: "쪽지를 키오스크 옆에 붙여 둔다", eff: { mental: 4 }, text: "며칠 뒤 그 옆에 쪽지가 하나 더 붙었다." }, { t: "답장과 쿠폰 한 장을 그 자리에 둔다", eff: { mental: 2, ucs_buzz: 8 }, text: "쿠폰은 다음 날 사라졌고, 빈자리에 사탕 하나가 놓여 있었다." }] },
    ],
  };
}
export function ucEvent(s, r, st, rev) { // export: 시험(sim/qa/t_ucstg1216.mjs)에서 글이 골고루 도는지 본다
  s._ucEv = { id: st.id };
  const U = s.uc, EV = ucEvList(s, st, rev), ks = Object.keys(EV).filter((k) => !(st.night === false && k === "teen")); // 밤에 닫은 매장엔 아지트가 없다
  const out = (e) => ({ kind: "event", tag: "무인카페", title: e.t, text: e.x, choices: e.c, ucsSid: st.id }); // ucsSid: 입소문 같은 이야기 쪽 효과(ucs_)가 그 매장에 가게
  if (!UC_EVX.on) return out(r.pick(ks.map((k) => EV[k][0])));
  const N = (U.evN = U.evN || {}), all = []; for (const k of ks) EV[k].forEach((e, i) => all.push({ k, id: k + i, e, n: N[k + i] || 0 }));
  let pool = all.filter((x) => x.k !== U.evK); if (!pool.length) pool = all;
  const lo = Math.min(...pool.map((x) => x.n)), c = r.pick(pool.filter((x) => x.n === lo));
  N[c.id] = (N[c.id] || 0) + 1; U.evK = c.k;
  return out(c.e);
}
// 11-27 대표 결정: 순자산에는 "지금 넘기면 받는 돈"(보증금 + 권리금 + 머신 중고값, 적자면 철거비를 뺌)을 넣는다. 전에는 보증금과 머신 700만만 넣어, 흑자 매장을 넘기는 순간 순자산이 뛰었다
export function value(s) { return s.uc.stores.reduce((a, st) => a + saleQuote(s, st).total, 0); }
export function passive(s) { if (!s.uc.agent) return 0; const h = s.uc.hist.slice(-6); return h.length ? Math.max(0, h.reduce((a, b) => a + b, 0) / h.length) : 0; }
export function todos(s) { const t = []; for (const st of s.uc.stores) { const n = needAp(s, st); if (!s.uc.agent && st.ap < n) t.push({ lv: st.ap < n * 0.5 ? 2 : 1, text: `${st.name} 점검·재고 ${Math.round(st.ap * 10) / 10}/${Math.round(n * 10) / 10}`, go: "ucafe" }); if (st.broken) t.push({ lv: 2, text: `${st.name} 머신 고장: 점검하면 고쳐요`, go: "ucafe" }); if (st.mHold && machAge(st) >= UC_CH.age.swap) t.push({ lv: 1, text: `${st.name} 기계가 낡았어요(${Math.floor(machAge(st) / 12)}년): 보드에서 교체`, go: "ucafe" }); if (st.moveAsk && moveDue(st)) t.push({ lv: 1, text: `${st.name}: 옮길 때가 됐어요(${saleQuote(s, st).key > 0 ? `지금 팔면 권리금 약 ${won(saleQuote(s, st).key)}` : "적자라 권리금 없음"})`, go: "ucafe" }); } return t; }

// ───────── v4.29 무인카페 특이 요소: 24시간 vs 밤에 닫기 · 원두 신선도와 재고 회전 · 옆에 저가 커피 체인 입점 ─────────
// 효과 크기는 여기 모아 둔다
export const UC_F30 = {
  night: { keep: 0.8, util: 0.72, theft: 0.45, brk: 0.7, lock: 30, p24: 0.05 }, // 밤에 닫으면: 잔 수 80%, 전기 72%, 먹튀 45%, 고장 70%. 처음 닫을 때 자동문 30만. 24시간이면 달마다 새벽 사고 5%
  stock: { // 원두 재고: unit 원가 배율 · ap 점검 행동력 · star 별점 · q 맛(잔 수)
    small: { n: "조금씩 자주", unit: 1.07, ap: 0.5, star: 0.05, q: 0.02, desc: "늘 신선해 별점이 오르지만 자주 가야 해요(점검 +0.5)" },
    mid: { n: "보통", unit: 1, ap: 0, star: 0, q: 0, desc: "2주에 한 번 채워요" },
    bulk: { n: "한 번에 많이", unit: 0.88, ap: -0.5, star: -0.12, q: -0.05, damp: 0.25, desc: "원가가 싸고 덜 가도 되지만 맛이 떨어져요(여름엔 습기)" },
  },
  chain: { p: 0.02, max: 2, ref: 0.08, spHalf: 0.5, cut: 0.03, buzz: 15, hid: 0.1 }, // hid: 히든 길 '내 원두 브랜드'가 켜진 동안 체인 영향 배율(거의 없음) // 체인 1곳마다 손님 머릿속 '한 잔 값'이 14% 내려간다(스페셜티면 절반)
};
export const stockOf = (s) => UC_F30.stock[s.uc?.stock || "mid"] || UC_F30.stock.mid;
export const chainRef = (st, U) => 1 - UC_F30.chain.ref * (st.chain || 0) * (st.bean ? UC_F30.chain.spHalf : 1) * (U?.hidOn ? UC_F30.chain.hid : 1);
export function setStock(s, k, force) { if (!UC_F30.stock[k]) return { ok: false }; if (!force && !stgOpen(s, "ops")) return { ok: false, msg: STG_LOCK }; s.uc.stock = k; return { ok: true, msg: `원두 재고: ${UC_F30.stock[k].n}` }; }
export function setNight(s, id, open24, force) { // force: 장면 선택에서 부를 때(보드 단계 잠금을 넘는다)
  const st = s.uc.stores.find((x) => x.id === id); if (!st) return { ok: false };
  if (!force && !stgOpen(s, "ops")) return { ok: false, msg: STG_LOCK };
  if (!open24 && !st.lock) { const c = Math.round(UC_F30.night.lock * SYN.pi(s)); s.cash -= c; addMoney(s, "exp", "무인카페 비용", c); st.lock = true; st.night = false; return { ok: true, msg: `${st.name}: 밤 12시~아침 7시 닫기 · 자동문 잠금 설치 ${won(c)}` }; }
  st.night = open24 ? true : false; return { ok: true, msg: `${st.name}: ${open24 ? "24시간 영업" : "밤엔 닫기"}` };
}
function hoursAsk(s, scenes, n0) {
  const U = s.uc; if (U.hoursAsk || scenes.length > n0) return;
  if (!stgOpen(s, "ops")) return; // 12-16 보드 단계: 영업 방식 칸이 열린 뒤에 묻는다(스위치가 꺼져 있으면 전처럼 2달째)
  const st = U.stores.find((x) => x.months >= 2 && x.night === undefined); if (!st) return;
  U.hoursAsk = s.t; scenes.push(hoursScene(s, st));
}
function hoursScene(s, st) {
  const K = UC_F30.night;
  return { kind: "event", tag: "무인카페", title: "밤에도 열어 둘까", onChoose: "uc_hours", f30: { id: st.id },
    text: `새벽 2시, ${st.name} CCTV 알림. 손님 한 명이 아메리카노를 뽑아 간다. 밤 손님은 매출의 ${Math.round((1 - K.keep) * 100)}%쯤. 대신 전기세, 10대 아지트, 새벽 사고도 같이 온다.`,
    choices: [
      { t: "24시간 연다 (매출 그대로, 새벽 사고 위험)", eff: {}, text: "불 켜진 무인카페는 동네의 등대다. 가끔은 해적도 온다." },
      { t: `밤 12시~아침 7시는 닫는다 (매출 −${Math.round((1 - K.keep) * 100)}%, 전기·먹튀·고장 ↓, 자동문 ${won(Math.round(K.lock * SYN.pi(s)))})`, eff: {}, text: "자동문 잠금을 달았다. 새벽 알림이 조용해졌다." },
    ] };
}
// 12-21 재미 손질: '새벽의 무인카페'가 판당 15번 넘게 같은 글 세 벌(무작위)로 왔다. 여섯 벌로 늘리고 덜 본 벌부터(U.nightN[벌] = 본 횟수, 난수는 전처럼 한 번).
// 여섯 번 본 뒤로는 새벽 사고 간격을 3 → 5달로(UC_NIGHT2.gap). 끄기(봇 견주기): UCNIGHT=0 → 예전 세 벌 무작위·3달
export const UC_NIGHT2 = { on: !envOff("UCNIGHT"), after: 6, gap: 5 };
export const nightGap = (U) => (UC_NIGHT2.on && Object.values(U?.nightN || {}).reduce((a, b) => a + b, 0) >= UC_NIGHT2.after ? UC_NIGHT2.gap : 3);
function nightList(s, nm) {
  const off = s.co?.quit || s.co?.fired, morn = off ? "아침 6시에 들러" : "출근 전 6시에 들러";
  return [
    { t: "새벽 3시의 취객", m: 1, x: `새벽 3시, ${nm} CCTV. 취객이 테이블에 엎드려 잠들었다. 바닥엔 쏟은 커피.`, c0: "경찰·보안 업체에 맡기고 아침에 치운다", r0: `${morn} 바닥을 닦았다.` },
    { t: "새벽의 컵라면 국물", m: 1, x: `새벽 2시, ${nm}에 10대 여섯 명. 컵라면 국물이 키오스크 앞까지 흘렀다.`, c0: "보안 업체에 순찰을 맡기고 아침에 치운다", r0: `${morn} 국물 자국을 닦았다. 키오스크 틈에서 젓가락이 나왔다.` },
    { t: "새벽 4시, 화면 깨짐", m: 4, x: `새벽 4시, ${nm} 문자 알림. "키오스크 화면 깨짐 감지."`, c0: "보안 업체를 부르고 아침에 수리 기사를 잡는다", r0: `${morn} 깨진 화면에 테이프를 붙였다. 수리 기사는 오후에 왔다.` },
    { t: "새벽의 길고양이", m: 1, x: `새벽 4시, ${nm} 자동문이 열린 틈으로 길고양이가 들어왔다. CCTV 속 고양이가 시럽 펌프 옆에서 식빵을 굽고 있다. 진열대 컵 몇 개가 바닥에 떨어졌다.`, c0: "아침에 들러 치우고 컵을 새로 채운다", r0: `${morn} 컵을 다시 채웠다. 고양이 털이 의자에 남아 있었다.` },
    { t: "새벽 2시, 골목 정전", m: 2, x: `새벽 2시, ${nm} 알림이 한꺼번에 울렸다. "전원 끊김 · 제빙기 정지 · 냉장고 온도 상승." 골목 전체가 정전이다. 우유가 걱정이다.`, c0: "보안 업체에 전원 확인을 맡기고 아침에 우유를 바꾼다", r0: `${morn} 미지근해진 우유를 다 버리고 새로 채웠다.` },
    { t: "첫차 기다리던 손님", m: 2, x: `새벽 5시, ${nm}. 첫차를 기다리던 손님이 키오스크에 카드를 꽂은 채 잠들었다. 뒤에 선 손님이 결제가 안 된다며 고객센터 번호로 전화를 걸어왔다.`, c0: "원격으로 키오스크를 다시 켜고 아침에 정리한다", r0: `${morn} 잊고 간 카드를 계산대 서랍에 넣고 메모를 붙였다.` },
  ];
}
function nightScene(s, r, st) {
  const k = r.int(0, 2), c = Math.round(5 * SYN.pi(s)), U = s.uc, L = nightList(s, st.name), off = s.co?.quit || s.co?.fired;
  let v = k; // 예전(끈 상태): 앞 세 벌 무작위
  if (UC_NIGHT2.on) { const N = (U.nightN = U.nightN || {}), lo = Math.min(...L.map((_, i) => N[i] || 0)), pool = L.map((_, i) => i).filter((i) => (N[i] || 0) === lo); v = pool[k % pool.length]; N[v] = (N[v] || 0) + 1; }
  const e = L[v], cost = Math.round(c * e.m);
  return { kind: "event", tag: "무인카페", title: UC_NIGHT2.on ? e.t : "새벽의 무인카페", onChoose: "uc_night", f30: { id: st.id, c: cost },
    text: `${e.x} 24시간 매장의 밤은 내 몫이다.`,
    choices: [
      { t: `${UC_NIGHT2.on ? e.c0 : "경찰·보안 업체에 맡기고 아침에 치운다"} (${won(cost)})`, eff: {}, text: UC_NIGHT2.on ? e.r0 : off ? "아침 6시에 들러 바닥을 닦았다." : "출근 전 6시에 들러 바닥을 닦았다." },
      { t: "지금 바로 달려간다 (스태미너 −10, 별점 +)", eff: {}, text: off ? "새벽 택시. 매장을 정리하고 해 뜨는 걸 보며 집에 왔다." : "새벽 택시. 매장을 정리하고 해 뜨는 걸 보며 출근했다." },
      { t: "이참에 밤엔 닫는다", eff: {}, text: "자동문 잠금 견적을 받았다." },
    ] };
}
function chainScene(s, st) {
  const K = UC_F30.chain, p = Math.round(st.price * 10000), np = Math.round(Math.max(0.1, st.price - K.cut) * 10000);
  return { kind: "event", tag: "무인카페", title: "옆에 저가 커피 체인이 생겼다", onChoose: "uc_chain", f30: { id: st.id },
    text: `${st.name} 건너편에 저가 커피 체인이 문을 열었다. 아메리카노 1,500원, 알바가 웃으며 내려 준다. 동네 사람들 머릿속 '한 잔 값'이 무너진다.${UC_PRICE.on ? " 손님들이 값을 견주기 시작한다." : ""} 내 매장은 ${p.toLocaleString()}원.${st.bean ? " 그래도 스페셜티 원두라 덜 흔들린다." : ""}`,
    choices: [
      { t: `가격을 내린다 (${p.toLocaleString()}원 → ${np.toLocaleString()}원)`, eff: {}, text: "가격표를 새로 뽑았다. 마진이 얇아졌다." },
      { t: `품질로 버틴다 (스페셜티 원두 + 맛 홍보, 입소문 +${K.buzz})`, eff: {}, text: "\"여기 원두가 더 고소해요.\" 맘카페 댓글이 하나 달렸다." },
      { t: "다른 동네로 옮긴다 (양도하고 새 자리 찾기)", eff: {}, text: "이 골목은 체인 차지다. 짐을 쌌다." },
    ] };
}
export function f30Scene(s, r, what) { // 시험용
  const st = s.uc.stores[0]; if (!st) return null;
  return what === "hours" ? hoursScene(s, st) : what === "night" ? nightScene(s, r, st) : (st.chain = (st.chain || 0) + 1, chainScene(s, st));
}
const ucStore = (s, sc) => s.uc.stores.find((x) => x.id === sc?.f30?.id);
// 장면 선택(core.js 가 SCENE_FN 에 붙인다). 봇 기본 선택: 모두 0번
export const UC_CHOOSE = {
  uc_bzoffer: (s, r, i, ok, sc) => BZ2.CHOOSE.uc_bzoffer(s, r, i, ok, sc), /* 12-17 매장 넘겨받고 싶다는 연락(jobs/biz2.js) */
  uc_hours(s, r, i, ok, sc) { const st = ucStore(s, sc); if (!st) return []; stgOpenBy(s, "ops"); if (i === 1) return [setNight(s, st.id, false, true).msg, "보드 '영업 방식'에서 매장마다 바꿀 수 있어요"]; st.night = true; return [`${st.name}: 24시간 영업`]; },
  uc_night(s, r, i, ok, sc) {
    const st = ucStore(s, sc), o = sc?.f30; if (!st || !o) return [];
    if (i === 0) { s.cash -= o.c; addMoney(s, "exp", "무인카페 비용", o.c); return [`정리·수리 −${won(o.c)}`, ...applyEffLite(s, { mental: -3 })]; }
    if (i === 1) { st.rating = clamp(st.rating + 0.03, 3.2, 4.95); return [...applyEffLite(s, { hp: -10 }), `${st.name} 별점 +0.03`]; }
    stgOpenBy(s, "ops"); return [setNight(s, st.id, false, true).msg]; // 12-16 사건이 영업 방식 칸을 먼저 연다
  },
  uc_chain(s, r, i, ok, sc) {
    const st = ucStore(s, sc), K = UC_F30.chain; if (!st) return [];
    if (i === 0) { st.price = clamp(Math.round((st.price - K.cut) * 100) / 100, 0.1, 0.45); return [`${st.name} 한 잔 ${Math.round(st.price * 10000).toLocaleString()}원`]; }
    if (i === 1) { const was = st.bean; st.bean = 1; stgOpenBy(s, "bean"); st.buzz = Math.min(100, (st.buzz || 0) + K.buzz); return [was ? "이미 스페셜티: 맛 홍보만" : "스페셜티 원두로 바꿈(원가 ↑, 체인 영향 절반)", `입소문 +${K.buzz}`]; }
    const ak = st.ak, res = close(s, st.id), next = Object.keys(D.UC_AREAS).filter((k) => k !== ak); const nk = next[(s.t + st.size) % next.length]; search(s, r, nk);
    return [res.msg || "양도", `${D.UC_AREAS[nk].n} 매물 3곳을 받아 뒀어요(보드 '보던 자리')`];
  },
};
Object.assign(UC_CHOOSE, {
  uc_lease(s, r, i, ok, sc) { const st = ucStore(s, sc); if (!st || !st.rentAsk) return []; const half = i === 1 && ok; return [leaseApply(s, st, half ? sc.f30.up / 2 : sc.f30.up), half ? "협상 성공: 인상 폭 절반" : i === 1 ? "협상 실패: 부른 대로" : "다음 재계약은 2년 뒤"]; },
  uc_swap(s, r, i, ok, sc) { const st = ucStore(s, sc); if (!st) return []; if (i === 0) return [swapMachine(s, st.id).msg]; if (i === 2 && st.machine === "buy") return [swapMachine(s, st.id, "rent").msg]; st.mHold = true; return [`${st.name}: 기계를 그대로 쓴다. 해마다 고장이 늘고 맛이 떨어져요`, "보드 매장 카드에서 언제든 바꿀 수 있어요"]; },
  uc_move(s, r, i, ok, sc) { const st = ucStore(s, sc); if (!st) return []; if (i === 1) return [close(s, st.id).msg, `${D.UC_AREAS[st.ak].n}에는 ${UC_CH.sale.block}달 동안 다시 못 열어요. 다른 상권에서 자리를 찾아보세요`]; return ["보드 매장 카드에서 '지금 팔면 받는 돈'을 달마다 볼 수 있어요"]; },
  uc_reg(s, r, i) { if (i === 0) return s.uc.stores.map((st) => buyGate(s, st.id).msg); for (const st of s.uc.stores) st.gate = false; return ["출입 인증기 없이 간다: 다음 달부터 밤 영업 금지(잔 수 −20%)", "보드 매장 카드에서 언제든 설치할 수 있어요"]; },
});
// ───────── 11-26 챌린지: 옆에 또 생긴다 · 기계가 늙는다 · 월세가 오른다 · 무인 매장 규제 ─────────
const pc1 = (x) => Math.round(x * 1000) / 10;
export const leaseTxt = () => UC_CH.lease.off ? `보통 +${pc1(SP.SPACE_RENT)}%, 건물주가 반기면 +${pc1(SP.SPACE_RENT_GOOD)}%` /* 12-22 공통 재계약 값(자체 재계약은 끔) */ : `보통 +${pc1(UC_CH.lease.up[0])}~${pc1(UC_CH.lease.up[1])}%, 장사가 잘되면 +${pc1(UC_CH.lease.hot[0])}~${pc1(UC_CH.lease.hot[1])}%`;
export const avg6 = (st) => avg(st);
export const avg12 = (st) => { const h = st.hist.slice(-12); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
export const trend = (st) => (st.peak > 0 && st.months >= 12 ? avg12(st) / st.peak - 1 : 0); // 1년 평균 이익이 고점보다 얼마나 줄었나(−0.3 = 30% 줄었다)
export const moveDue = (st) => st.months >= UC_CH.move.at || (st.months >= UC_CH.move.minM && trend(st) <= -UC_CH.move.drop);
export const leftWait = (s, ak) => { const t = s.uc?.left?.[ak]; return t == null ? 0 : Math.max(0, UC_CH.sale.block - (s.t - t)); }; // 넘긴 상권에 다시 열 수 있을 때까지 남은 달
// 지금 넘기면 받는 돈. key 가 권리금(적자면 철거비라 음수), mo 는 권리금이 이익 몇 달 치인지
// 11-28 업의 이해도 효과(스위치 UND_ON). 숙련(300)부터: 보던 자리의 유동인구가 점(●) 대신 지수 숫자로, 경쟁을 넣은 예상 잔 수까지 보인다(화면만). 장인(1,000)부터: 넘길 때 권리금 +key(협상)
export const UC_UND = { key: 0.04 };
export const undSee = (s) => UND.at(s, "ucafe", UND.TH.숙련);
// 보던 자리(l)의 입지 조사: { traffic 유동 지수, vs 그 상권 평균 대비 %, cups 자리를 잡은 뒤 한 달 예상 잔 수(기본 가격 · 가성비 원두 · 렌탈 기계 · 평균 계절) }. 숙련이 안 됐으면 null
export function undSurvey(s, l) {
  if (!l || !undSee(s)) return null;
  const A = D.UC_AREAS[l.ak]; if (!A) return null;
  const cups = UC_BAL.cups * D.sideK("ucafe") * weekendF(A) * l.traffic * 0.85 * (1 - 0.06 * l.comp) * 30 * (UC_PRICE.on ? Math.pow(0.2 * SYN.pi(s) / startPrice(s, l.ak), UC_PRICE.el[l.ak] ?? UC_PRICE.def) : 1); // month() 의 잔 수 식에서 자리 몫만(하루 잔 × 30) · 12-16 그 상권 처음 값으로 팔 때
  return { traffic: l.traffic, vs: Math.round((l.traffic / A.traffic - 1) * 100), cups: Math.round(cups / 10) * 10 };
}
export function saleQuote(s, st) {
  const S = UC_CH.sale, a = avg(st), yrs = machAge(st) / 12, yrsK = (st.fxT != null && s.t - st.fxT < 6 ? Math.max(machAge(st), st.fxA0 || 0) : machAge(st)) / 12; /* 12-17 QA: 머신 바꾼 지 6달 안에는 바꾸기 전 나이로 권리금을 매긴다(넘기기 직전 공짜 렌탈 교체 막기) */
  const mo = Math.max(S.min, S.mo - S.perRival * rivalN(st) - S.perAge * Math.max(0, Math.floor(yrsK) - S.ageFree)) * (st.months >= 6 ? 1 : S.young);
  const key0 = a > 0 ? Math.round(a * mo) : -Math.round(S.clear * st.size * SYN.pi(s)), und = key0 > 0 && UND.at(s, "ucafe", UND.TH.장인) ? Math.round(key0 * UC_UND.key) : 0, key = key0 + und; // und: 업의 이해도 장인부터 권리금 협상 몫
  const mach = st.machine === "buy" ? Math.round(S.mach * Math.max(0.2, 1 - yrs / S.machLife)) : 0;
  return { dep: st.dep, mach, key, mo: Math.round(mo * 10) / 10, avg: Math.round(a), total: Math.max(0, st.dep + mach + key), ...(und ? { und } : {}) };
}
export const crowdP = (st) => Math.min(UC_CH.crowd.pMax, (UC_CH.crowd.p0 + UC_CH.crowd.up * Math.floor((st?.months || 0) / 12)) * KC); // 그 매장 옆에 이번 달 새로 생길 확률(오래될수록 오른다)
function moveScene(s, st) {
  const q = saleQuote(s, st), y = Math.floor(st.months / 12) + 1, tr = Math.round(trend(st) * 100);
  return { kind: "event", tag: "무인카페", title: "이 자리는 단물이 빠졌다", onChoose: "uc_move", f30: { id: st.id }, best: [],
    text: `${st.name}, ${y}년 차. ${rivalN(st) > 0 ? `문을 연 뒤로 옆에 ${rivalN(st)}곳이 더 생겼다. 지금은 주변 경쟁이 ${st.comp}곳이고` : `처음 문을 열 때와는 골목이 달라졌다. 지금 주변 경쟁은 ${st.comp}곳이고`}, 월세는 재계약 때마다 올랐고, 기계 소리도 예전 같지 않다.${tr < 0 ? ` 1년 평균 이익은 제일 좋던 때보다 ${-tr}% 줄었다.` : ""} 옆 동네에는 새 상가가 올라가고 있다. ${q.key > 0 ? `장사가 되는 지금 넘기면 권리금을 받는다(지금 약 ${won(q.key)}). 늦을수록 헐값이 된다.` : "이미 적자라 권리금은 못 받는다. 더 끌면 손해만 쌓인다."}`,
    choices: [
      { t: "조금 더 지켜본다", eff: {}, text: "장부를 덮었다. 권리금은 장사가 될 때 받는 돈이라는 말이 머리에 남았다." },
      { t: `지금 넘긴다 (보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""} ${q.key >= 0 ? `+ 권리금 ${won(q.key)}` : `− 철거비 ${won(-q.key)}`})`, eff: {}, text: "인수자가 기계 앞에서 사진을 찍었다. 열쇠를 넘기고 옆 동네 부동산에 전화를 걸었다." },
    ] };
}
export const rivalN = (st) => st.rivalN ?? st.chain ?? 0; // 문을 연 뒤 옆에 새로 생긴 곳 수
export const machAge = (st) => st.mAge ?? st.months ?? 0; // 기계 나이(달)
export const rentalOf = (st) => st.rentalFee ?? UC_BAL.rental; // 월 렌탈비(물가 반영 전)
export const regOn = (s) => s.uc?.ch?.regT != null && s.t > s.uc.ch.regT; // 규제 시행 중(장면을 본 다음 달부터)
const ageUp = (st) => { const A = UC_CH.age, a = machAge(st); return a >= A.from ? Math.min(A.upMax, (Math.floor((a - A.from) / 12) + 1) * A.up * KA) : 0; }; // 고장 확률 더하기
export const ageHit = (st) => ({ q: oldQ(st), up: ageUp(st) }); // 12-17 사업형 틀(biz2.js) 낡음 막대의 '매출 −%'
const oldQ = (st) => { const A = UC_CH.age, a = machAge(st); return a >= A.swap ? Math.min(A.qMax, (Math.floor((a - A.swap) / 12) + 1) * A.qDown) : 0; }; // 교체 시기를 넘긴 기계의 맛 깎임
export function breakOf(s, st, q = 1, dX = SP.dmgX(s.uc.stores.length)) { return ((st.machine === "buy" ? 0.04 : 0.025) + ([7, 8].includes(s.cal) ? 0.03 : 0) - q * 0.02 + ageUp(st)) * (st.night === false ? UC_F30.night.brk : 1) * dX; }
function leaseApply(s, st, up) { const was = st.rent; st.rent = Math.round(st.rent * (1 + up)); st.rentAsk = null; st.leaseT = s.t; log(s, `${st.name} 월세 재계약 ${won(was)} → ${won(st.rent)}`, "work"); return `${st.name} 월세 ${won(was)} → ${won(st.rent)} (+${Math.round(up * 1000) / 10}%)`; }
export const gateCost = (s) => { const q = s.uc?.ch?.gq; return q && s.t - q.t <= 1 ? q.c : Math.round(UC_CH.reg.gate * SYN.pi(s)); }; // 11-27 QA: 장면에서 부른 값을 한 달 동안 그대로 받는다(선택지 348만 · 결과 349만으로 어긋났다)
export function buyGate(s, id) { const st = s.uc.stores.find((x) => x.id === id); if (!st || st.gate) return { ok: false, msg: "이미 있어요" }; const c = gateCost(s); s.cash -= c; addMoney(s, "exp", "무인카페 출입 인증기", c); st.gate = true; return { ok: true, msg: `${st.name} 출입 인증기 설치(${won(c)}): 밤에도 열 수 있어요` }; }
export const swapCost = (s, st, to) => { const buy = (to || st.machine) === "buy", q = st.sq && s.t - st.sq.t <= 1 ? st.sq : null; return buy ? (q ? q.buy : Math.round(UC_CH.age.buy * SYN.pi(s))) : st.machine === "buy" ? (q ? q.inst : Math.round(UC_CH.age.inst * SYN.pi(s))) : 0; }; // 11-27 QA: 장면에서 부른 값을 한 달 동안 그대로
// 기계 교체. to 를 주면 방식도 바꾼다("rent": 구매 기계를 렌탈로). 렌탈 재계약은 목돈 없이 월 렌탈비만 오른다
export function swapMachine(s, id, to) {
  const st = s.uc.stores.find((x) => x.id === id), A = UC_CH.age; if (!st) return { ok: false, msg: "매장이 없어요" };
  if (machAge(st) < BZ2.ucFixFrom()) return { ok: false, msg: "아직 바꿀 때가 아니에요" }; // 12-17 사업형 틀이 켜져 있으면 3년부터(꺼져 있으면 7년)
  const kind = to || st.machine, c = swapCost(s, st, to);
  if (c > 0 && s.cash < c) { st.mHold = true; return { ok: false, msg: `${st.name}: 기계값 ${won(c)}이 모자라 이번엔 그대로 쓴다` }; }
  if (c > 0) { s.cash -= c; addMoney(s, "exp", "무인카페 기계 교체", c); }
  if (D.BIZ2_ON) { st.fxA0 = machAge(st); st.fxT = s.t; } /* 12-17 QA */ st.machine = kind; if (kind === "rent") st.rentalFee = A.rental2; st.mAge = 0; st.mHold = false; st.swapAsk = null; st.broken = 0; if (D.BIZ2_ON) st.freshT = s.t + BZ2.BZ2.uc.fresh; /* 12-17 사업형 틀: 새 머신 효과(장면에서 바꿔도 같게) */
  log(s, `${st.name} 커피 머신 교체(${kind === "buy" ? `구매 ${won(c)}` : `렌탈 월 ${won(Math.round(A.rental2 * SYN.pi(s)))}`})`, "work");
  return { ok: true, msg: kind === "buy" ? `${st.name} 새 기계 구매(${won(c)}): 고장률이 처음으로 돌아갔어요` : `${st.name} 새 기계로 렌탈 재계약(월 ${won(Math.round(A.rental2 * SYN.pi(s)))}): 고장률이 처음으로 돌아갔어요` };
}
// 화면용: 매장 카드에 한 줄씩. { k 이름, v 값, bad 빨강, btn: [data 속성 이름, 버튼 글] }
export function chRows(s, st) {
  const A = UC_CH.age, LS = UC_CH.lease, RG = UC_CH.reg, a = machAge(st), pi = SYN.pi(s), out = [];
  { const y = Math.floor(st.months / 12), tr = Math.round(trend(st) * 100), q = saleQuote(s, st);
    out.push({ k: "이 자리", v: `${y + 1}년 차 · 이익 추세 ${st.months < 12 ? "아직 1년이 안 됐어요" : avg12(st) < 0 ? "1년 평균 적자" : tr <= -5 ? `고점보다 ${-tr}% 줄었어요` : "고점 근처"}${st.moveAsk && moveDue(st) ? " · 옮길 때가 됐어요" : ""}`, bad: tr <= -UC_CH.move.drop * 100 || (st.months >= 12 && avg12(st) < 0) });
    if (!D.BIZ2_ON) out.push({ k: "지금 팔면", v: q.key >= 0 ? `권리금 약 ${won(q.key)}(이익 ${q.mo}달 치${q.und ? ` + 협상 ${won(q.und)} · 업의 이해도 덕분` : ""}) + 보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""}` : `권리금 없음 · 보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""} − 철거비 ${won(-q.key)}`, bad: q.key < 0, btn: ["ucclose", "양도"] }); }
  out.push({ k: "주변 경쟁", v: `${st.comp}곳${rivalN(st) ? ` (문 연 뒤 +${rivalN(st)})` : ""} · 1곳마다 잔 수 −6% · 이번 달 또 생길 확률 ${rivalN(st) >= UC_CH.crowd.max ? 0 : Math.round(crowdP(st) * 1000) / 10}%`, bad: st.comp >= 4 });
  const bp = Math.max(0, Math.round(breakOf(s, st, 1) * 1000) / 10), old = a >= A.swap;
  if (!D.BIZ2_ON) out.push({ k: "기계", v: `${Math.floor(a / 12)}년 ${a % 12}달 · 고장 달 ${bp}%${old ? ` · 낡아서 맛 −${Math.round(oldQ(st) * 100)}%` : a >= A.from ? " · 해마다 고장 +" : ""}${st.machine === "rent" ? ` · 렌탈 월 ${won(Math.round(rentalOf(st) * pi))}` : ""}`, bad: old,
    btn: old ? ["ucswap", st.machine === "buy" ? `새 기계 ${won(swapCost(s, st))}` : `재계약 월 ${won(Math.round(A.rental2 * pi))}`] : null });
  out.push({ k: "월세", v: `${won(st.rent)} · 다음 재계약까지 ${LS.every - (st.months % LS.every)}달(${leaseTxt()})` });
  const left = RG.t - s.t;
  if (s.uc?.ch?.regT != null) out.push({ k: "출입 인증기", v: st.gate ? "설치함 · 밤 영업 가능" : `없음 · 밤 영업 금지(잔 수 −${Math.round((1 - RG.keep) * 100)}%), 달 ${Math.round(RG.fineP * 100)}% 과태료`, bad: !st.gate, btn: st.gate ? null : ["ucgate", `설치 ${won(gateCost(s))}`] });
  else if (left <= RG.warn && left > 0) out.push({ k: "규제 예고", v: `${left}달 뒤 출입 인증기·위생 점검 의무(매장당 ${won(gateCost(s))})` });
  return out;
}
function crowdScene(s, st) {
  return { kind: "event", tag: "무인카페", title: "옆 건물의 공사 가림막", text: `${st.name} 옆 건물 1층에 공사 가림막이 섰다. 종이 한 장이 붙어 있다. '무인카페 오픈 예정'. 기계만 들이면 되는 장사라 누구나 따라 연다. 한자리에 오래 있을수록 옆에 비슷한 가게가 더 자주 생긴다(매장마다 ${UC_CH.crowd.max}곳까지, 1곳마다 잔 수 −6%). 새로 여는 자리는 그 숫자가 0에서 다시 시작한다.`,
    choices: [{ t: "가림막 사진을 찍어 둔다", eff: {}, text: "단골을 붙잡을 방법을 적어 봤다. 청결, 원두, 가격. 셋 중 둘은 지켜야 한다." }] };
}
function leaseScene(s, st, up, hot) {
  const nr = Math.round(st.rent * (1 + up)), hr = Math.round(st.rent * (1 + up / 2)), pc = Math.round(up * 1000) / 10;
  return { kind: "event", tag: "무인카페", title: "월세 재계약", onChoose: "uc_lease", f30: { id: st.id, up }, best: [],
    text: `${st.name} 계약이 ${Math.round(st.months / 12)}년을 채웠다. 건물주가 전화했다. "${hot ? "요즘 손님 많던데요. " : ""}이번엔 ${pc}% 올려야겠어요." 월세 ${won(st.rent)} → ${won(nr)}.${hot ? " 장사가 잘되는 걸 건물주도 봤다." : ""}`,
    choices: [
      { t: `받아들인다 (월세 ${won(nr)})`, eff: {}, text: "도장을 찍었다. 고정비가 한 칸 올랐다." },
      { t: `깎아 달라고 한다 (통하면 ${won(hr)})`, check: { stat: "talk", dc: UC_CH.lease.dc }, ok: { text: "\"2년 동안 월세 한 번 안 밀렸잖아요.\" 건물주가 한숨을 쉬고 절반만 올렸다.", eff: {} }, ng: { text: "\"싫으면 빼세요. 들어올 사람 많아요.\" 부른 대로 찍었다.", eff: { mental: -3 } } },
    ] };
}
function swapScene(s, st) {
  st.sq = { t: s.t, buy: Math.round(UC_CH.age.buy * SYN.pi(s)), inst: Math.round(UC_CH.age.inst * SYN.pi(s)) }; // 부른 값을 적어 둔다
  const A = UC_CH.age, pi = SYN.pi(s), y = Math.floor(machAge(st) / 12), rent = st.machine === "rent", c = swapCost(s, st), again = !!st.mHold;
  const ch = rent ? [
    { t: `새 기계로 재계약한다 (월 렌탈 ${won(Math.round(rentalOf(st) * pi))} → ${won(Math.round(A.rental2 * pi))})`, eff: {}, text: "새 기계가 들어왔다. 추출 소리부터 다르다." },
    { t: "그대로 쓴다 (렌탈비 그대로, 고장 ↑ 맛 ↓)", eff: {}, text: "기사님이 고개를 저었다. \"부품이 이제 안 나와요.\"" },
  ] : [
    { t: `새 기계를 산다 (${won(c)})`, eff: {}, text: "새 기계가 들어왔다. 추출 소리부터 다르다." },
    { t: "그대로 쓴다 (돈은 안 들지만 고장 ↑ 맛 ↓)", eff: {}, text: "기사님이 고개를 저었다. \"부품이 이제 안 나와요.\"" },
    { t: `렌탈로 바꾼다 (설치 ${won(swapCost(s, st, "rent"))}, 월 ${won(Math.round(A.rental2 * pi))})`, eff: {}, text: "목돈 대신 매달 내기로 했다. 수리는 이제 렌탈 회사 몫이다." },
  ];
  return { kind: "event", tag: "무인카페", title: again ? "기계가 더 낡았다" : "기계를 바꿀 때", onChoose: "uc_swap", f30: { id: st.id }, best: [],
    text: `${st.name} 커피 머신이 ${y}년 됐다. 추출이 느려지고 스팀 소리가 거칠다. 점검 기사가 말했다. "이제 바꾸실 때예요." 안 바꾸면 고장은 해마다 늘고, 커피 맛은 해마다 ${Math.round(A.qDown * 100)}%씩 떨어진다.`, choices: ch };
}
function regScene(s) {
  const RG = UC_CH.reg, n = s.uc.stores.length, c = Math.round(UC_CH.reg.gate * SYN.pi(s)); if (s.uc.ch) s.uc.ch.gq = { t: s.t, c }; // 부른 값을 적어 둔다
  return { kind: "event", tag: "무인카페", title: "무인 매장 규제가 시작됐다", onChoose: "uc_reg", best: [],
    text: `구청에서 공문이 왔다. 무인 매장은 밤에 청소년 출입을 관리하고 위생 점검을 받아야 한다. 출입 인증기를 달면 지금처럼 24시간 열 수 있다. 안 달면 밤 영업을 못 하고(잔 수 −${Math.round((1 - RG.keep) * 100)}%), 단속에 걸리면 과태료 ${RG.fine[0]}~${RG.fine[1]}만 원이다.`,
    choices: [
      { t: `매장마다 출입 인증기를 단다 (${n}곳 × ${won(c)} = ${won(c * n)})`, eff: {}, text: "문 옆에 인증기가 붙었다. 밤 손님은 카드를 한 번 대고 들어온다." },
      { t: "안 단다 (밤 영업 금지, 가끔 과태료)", eff: {}, text: "밤 12시에 불을 끄기로 했다. 새벽 매출이 빠진다." },
    ] };
}
// 스태미너·멘탈만 바꾸는 가벼운 효과(core applyEff 를 부르지 않아 순환 import 를 늘리지 않는다)
function applyEffLite(s, e) { const out = []; if (e.hp) { s.hp = clamp(s.hp + e.hp, 0, s.hpMax || 100); out.push(`스태미너 ${e.hp}`); } if (e.mental) { s.mental = clamp(s.mental + e.mental, 0, 100); out.push(`멘탈 ${e.mental}`); } return out; }
// ───────── 12-16 보드 단계화(스위치 UC_STAGE_ON, 기본 켬. 재미 검토 5-9 개선안 2, 대표 "추천대로") ─────────
// 단계는 새 숫자를 만들지 않고 이미 있는 화보 조건(story/ucafe.js f2~f5)으로 잰다:
//   1 셔터 올린 날(개업) → 2 동네 단골(월매출 300만 석 달 + 지도 리뷰 30) → 3 흑자 사장님(월매출 450만 · 순익 150만) → 4 2호점(매장 2곳) → 5 무인 체인 오너(합쳐 월매출 1,000만)
// 단계마다 열리는 칸: 1 점검 · 홍보 · 한 잔 값 / 2 운영 설정(영업 시간 · 원두 재고) / 3 원두 등급 · 한 잔 장부 / 4 매장 탭 · 관리 대행 / 5 매장 성적표
// 저장 s.uc.stg = { sg 오른 단계(내려가지 않는다), sn 해금 장면을 본 단계, nw '새로' 표시가 남은 칸, op 사건이 먼저 연 칸(예: 저가 체인 장면에서 스페셜티를 고름), h { 단계: 오른 달 } }
// 처음 재는 판(예전 저장 · 스위치를 켜기 전 저장)은 지금 단계까지 본 것으로 치고, 이미 쓰던 칸(영업 시간 · 스페셜티 · 대행)은 op 로 열어 둔다(장면을 몰아서 띄우지 않는다).
// 잠긴 칸은 화면에서 안 보이고 엔진에서도 막힌다(setNight · setStock · setBean · uc_agent). 장면 선택이 부르는 길은 force 로 지나가며 그 칸을 연다(stgOpenBy).
// 돈·확률·난수는 건드리지 않는다. 하나만 다르다: '밤에도 열어 둘까' 장면이 2달째가 아니라 영업 방식 칸이 열린 다음 달에 온다. 끄기: 봇 UCSTG=0 · 주소 -ucstgoff
export const STG_N = ["", "셔터 올린 날", "동네 단골", "흑자 사장님", "2호점", "무인 체인 오너"];
export const STG_U = {
  2: { t: "지도 리뷰가 서른 개를 넘었다. 아침마다 같은 얼굴이 들른다. 이제 가게를 어떻게 굴릴지 정할 때다.", L: [["운영 설정", "영업 시간(24시간 · 밤엔 닫기)과 원두 재고 방식", "ops"]] },
  3: { t: "월세·렌탈료·수수료를 다 빼고도 남았다. 한 잔에 얼마가 남는지 이제 숫자로 본다.", L: [["원두 등급", "가성비와 스페셜티를 매장마다 골라요", "bean"], ["한 잔 장부", "한 잔 원가와 남는 돈, 값을 올릴 때 줄어드는 잔 수", "book"]] },
  4: { t: "매장이 둘이 됐다. 새벽 동선이 두 배로 길어졌다.", L: [["매장 탭", "매장마다 카드를 골라 봐요", "tabs"], ["관리 대행", "대행비를 내고 청소·재고를 맡겨요", "agent"]] },
  5: { t: "매장을 다 합쳐 월매출 1,000만. 이제 가게 하나가 아니라 가게들을 본다.", L: [["매장 성적표", "모든 매장의 잔 수·별점·순익과 지금까지 쌓인 기록", "deck"]] },
};
const STG_NEED = { ops: 2, bean: 3, book: 3, tabs: 4, agent: 4, deck: 5 };
const STG_LOCK = "아직 쓸 수 없는 칸이에요";
export const stgOn = () => !!D.UC_STAGE_ON;
export function stgNow(s) { const U = s.uc, X = s.sx?.ucafe; if (!U) return 1; return X?.f5 ? 5 : U.stores.length >= 2 || X?.f4 ? 4 : X?.f3 ? 3 : X?.f2 ? 2 : 1; }
export function stg(s) {
  const U = s.uc; if (!D.UC_STAGE_ON || !U) return null; const g = stgNow(s);
  if (!U.stg || U.stg.sg == null) { // 처음 잰다: 지금 단계까지 본 것으로 · 이미 쓰던 칸은 열어 둔다
    const L = U.stores, op = {};
    if (g < 2 && (U.hoursAsk != null || L.some((x) => x.night !== undefined) || (U.stock || "mid") !== "mid")) op.ops = 1;
    if (g < 3 && L.some((x) => x.bean)) op.bean = 1;
    if (g < 4 && U.agent) op.agent = 1;
    U.stg = { sg: g, sn: g, ...(Object.keys(op).length ? { op } : {}) };
  } else if (g > U.stg.sg) U.stg.sg = g;
  return U.stg;
}
export const stageOf = (s) => { const T = stg(s); return T ? T.sg : 9; }; // 스위치가 꺼져 있으면 늘 다 열린 보드(지금 라이브와 같다)
export function stgOpen(s, k) { const T = stg(s); return !T || T.sg >= (STG_NEED[k] || 1) || !!T.op?.[k]; }
export function stgOpenBy(s, k) { const T = stg(s); if (!T || T.sg >= (STG_NEED[k] || 1) || T.op?.[k]) return; T.op = { ...(T.op || {}), [k]: 1 }; T.nw = { ...(T.nw || {}), [k]: 1 }; } // 사건이 그 칸을 먼저 연다('새로' 표시)
// 달마다(이야기 쪽 month 끝, 화보 조건을 잰 다음): 오른 단계가 있으면 해금 장면을 한 번(두 단계를 건너뛰면 열린 칸을 한 장면에 모은다). 같은 달 화보(ucs_lv2~5)와 합친다(core.js mergeUnlock)
export function stageTick(s, notes, scenes) {
  const T = stg(s); if (!T || (T.sn || 1) >= T.sg) return;
  const from = (T.sn || 1) + 1, g = T.sg, L = []; T.sn = g; T.h = { ...(T.h || {}), [g]: s.t };
  for (let k = from; k <= g; k++) for (const x of STG_U[k]?.L || []) { if (T.op?.[x[2]]) continue; L.push(x); T.nw = { ...(T.nw || {}), [x[2]]: 1 }; }
  if (T.op) { for (const k of Object.keys(T.op)) if ((STG_NEED[k] || 1) <= g) delete T.op[k]; if (!Object.keys(T.op).length) delete T.op; }
  log(s, `무인카페 ${g}단계 「${STG_N[g]}」에 올랐다.`, "work");
  if (envK("UCSTGDBG")) console.error("UCSTG " + g + " " + s.t); // 봇으로 단계 오르는 달을 잴 때
  if (!L.length) return;
  if (notes) notes.push(`무인카페 ${g}단계 「${STG_N[g]}」 해금: ${L.map((x) => x[0]).join(" · ")}`);
  if (scenes) pushUnl(scenes, stageScene(g, L));
}
// 제목은 다른 단계 보드와 같은 꼴(N단계 · 이름 해금). once "big" = 한 달 장면 수 상한에서 뺀다
export function stageScene(g, L0) {
  const L = (L0 || STG_U[g].L).map((x) => [x[0], x[1]]), title = `${g}단계 · ${STG_N[g]} 해금`;
  return { kind: "story", tag: "해금", title, text: STG_U[g].t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "ucafe", once: "big", unl: { title, L }, mergeCine: "ucs_lv" + g, ucUnlock: g, choices: [{ t: "확인", eff: {}, text: "" }] };
}
export function stageSeen(s, k) { const T = s.uc?.stg; if (T?.nw?.[k]) { delete T.nw[k]; if (!Object.keys(T.nw).length) delete T.nw; } } // '새로' 표시를 누르면 지운다
// 화면용: 지금 단계 · 지나온 단계(오른 달) · '새로' 표시. 다음 단계의 조건과 열릴 칸은 내보내지 않는다(예고 금지)
export function stageInfo(s) { const T = stg(s); if (!T) return null; return { g: T.sg, name: STG_N[T.sg], h: { ...(T.h || {}) }, nw: { ...(T.nw || {}) }, reviews: Math.floor(s.sx?.ucafe?.reviews || 0) }; }
// 시험 화면용: 그 단계까지 본 것으로(unlock 이면 바로 앞 단계까지만 본 것으로 두고 해금 장면을 돌려준다). 화보 조건(f2~f5)은 부르는 쪽이 맞춘다
export function stageTest(s, g, unlock) {
  if (!D.UC_STAGE_ON || !s.uc) return null; s.uc.stg = { sg: g, sn: unlock ? Math.max(1, g - 1) : g };
  if (!unlock) return null; const sc = []; stageTick(s, [], sc); return sc[0] || null;
}
BZ2.use("uc", { saleQuote, close, swapMachine, swapCost, machAge, rivalN, ageHit, storeStats, rentalOf, UC_CH }); // 12-17 사업형 공통 틀(engine/jobs/biz2.js)
