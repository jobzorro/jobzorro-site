// 12-17 사업형 공통 틀(스위치 BIZ2_ON, 대표 "추천대로": 파티룸·무인카페·치킨집도 에어씨앤씨처럼 '낡음 막대 · 손보기 · 바꾸기 · 지금 넘기면 얼마'를 같은 모양으로).
// 새로 만들기보다 있는 장치를 한 틀로 묶는다. 에어씨앤씨 본보기는 jobs/abnb_biz.js(이 파일은 그 파일을 건드리지 않는다).
//  파티룸: 낡음 = 가구·소품 노후(rm.furnAt, 3~4년마다. 지나면 별점 목표 −0.35) · 손보기 = 가구·소품 전부 교체(pr.js furnChoose 와 같은 값·효과)
//          바꾸기 = 컨셉 변경(pr.js setConcept: 식상함 절반) · 넘기기 = 지점 양도(closeRoom) · 이 자리 추세·식상함은 아랫줄
//  무인카페: 낡음 = 커피 머신 나이(st.mAge. 4년부터 고장 +, 7년부터 맛 −) · 손보기 = 머신 교체(ucafe.js swapMachine, 3년부터) + 새 머신 효과(새로)
//          바꾸기 = 매장 분위기 바꾸기(새로) · 넘기기 = 매장 양도(close) · '매장 넘겨받고 싶다는 연락'(새로)
//  치킨집: 낡음 = 마지막 리뉴얼 뒤 햇수(5년마다 본사 리뉴얼 공문) · 손보기 = 리뉴얼(공문과 같은 값, 내가 먼저 하면 공문을 건너뛴다)
//          바꾸기 = 신메뉴(새로) · 넘기기 = 영업양수도(sellStore. 낡을수록 권리금 달 수가 준다) · '가게 파실 생각 있으세요?'는 있던 장면
// 각 투잡 엔진이 맨 끝에서 use(키, {자기 함수들}) 로 이어 준다(이 파일은 pr.js·ucafe.js·chicken.js 를 불러오지 않는다 → 불러오는 순서가 그대로).
// 저장 칸: 파티룸 rm.fT · rm.fixN / 무인카페 st.freshT · st.thm · st.thmS · st.thmT · st.thmX · st.thmH · st.fixN · s.uc.bz { offT, sold, keySum } / 치킨 st.rnM · st.thm · st.thmS · st.thmT · st.thmX · st.thmH · st.fixN
// 스위치가 꺼져 있으면 배율은 모두 1, 저장 칸도 안 만든다.
import * as D from "../defs.js";
import { addMoney, log, won } from "../core.js";
import * as SYN from "../syn.js";

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const pi = (s) => SYN.pi(s);
export const on = () => !!D.BIZ2_ON;
const J = {}; // 투잡 엔진이 넘겨 준 함수들
export function use(k, o) { J[k] = o; }
// 손잡이(봇 시험: 환경변수 BZ2K='{"ch":{"occ":0.2}}')
export const BZ2 = {
  pr: { cyc: 42, over: 12, fixMin: 15, ramp: 6 }, // 가구 한 바퀴 42달(3~4년)로 본다. 교체 시기에 낡음 80, 1년 더 지나면 100. 시기가 지나면 별점 목표 −0.35(PR_HARD.furnStar) → 6달쯤 걸려 예약 −21%
  uc: { swap: 84, over: 36, fixFrom: 36, fresh: 6, freshOcc: 0.06, // 머신 7년에 낡음 80, 10년에 100. 손보기(머신 교체)는 3년부터. 새 머신 6달 잔 수 +6%
    thm: { cost: 120, mo: 6, occ: 0.1, same: 0.5, soonMo: 12, soon: 0.6, min: 0.02 }, // 분위기 바꾸기 120만 × 물가 · 6달 잔 수 +10% · 해 본 것은 한 번마다 ×0.5 · 12달 안에 또 바꾸면 ×0.6
    offer: { p: 0.03, gap: 10, m: 18, k: [1.1, 1.3], more: 1.15 } }, // 넘겨받고 싶다는 연락: 문 연 지 1년 반, 권리금이 있는 매장에 달 3%(10달에 한 번까지) · 지금 넘기면 받는 돈 + 권리금 × 10~30%
  ch: { cyc: 60, over: 24, occ: 0.16, pow: 1.7, fixMin: 30, skip: 36, keyMo: 3, // 리뉴얼 뒤 5년에 낡음 80, 7년에 100 · 낡음 100이면 주문 −16%((낡음/100)^1.7. 봇 80판 0.12 → 파이어 48% · 0.16 → 39% · 0.2 → 35%) · 손보기 뒤 3년 안에 온 공문은 건너뛴다 · 권리금 = 이익 14달 → 낡음 100이면 11달
    thm: { cost: { deliv: 150, hall: 250 }, mo: 6, occ: 0.06, same: 0.5, soonMo: 12, soon: 0.6, min: 0.015 } }, // 신메뉴 150만(배달형)·250만(홀) × 물가 · 6달 주문 +6%
};
if (typeof process !== "undefined" && process.env?.BZ2K) { const o = JSON.parse(process.env.BZ2K); for (const [k, v] of Object.entries(o)) for (const [k2, v2] of Object.entries(v)) BZ2[k][k2] = v2 && typeof v2 === "object" && !Array.isArray(v2) ? { ...BZ2[k][k2], ...v2 } : v2; }
export const UC_THEMES = {
  study: { n: "창가 스터디석", d: "콘센트 자리와 스탠드. 오래 앉는 학생이 늘어요" },
  photo: { n: "네온 포토존", d: "글씨 네온과 꽃 벽. 사진 찍으러 들르는 손님" },
  morning: { n: "출근길 픽업 창", d: "문 앞 픽업대와 큰 메뉴판. 아침 손님이 빨라져요" },
  walk: { n: "산책길 쉼터", d: "물그릇과 리드줄 고리. 강아지 산책 손님이 들러요" },
  night: { n: "심야 무드등", d: "주황 조명과 잔잔한 음악. 밤 손님이 오래 머물러요" },
};
export const CH_MENUS = {
  garlic: { n: "마늘간장 시즌 메뉴", d: "단짠 소스. 처음 시키는 손님이 늘어요" },
  half: { n: "반반 묶음 세트", d: "두 맛을 한 번에. 둘이 먹는 주문이 늘어요" },
  solo: { n: "1인 순살 한 끼", d: "작은 상자. 혼자 사는 동네에 잘 맞아요" },
  hot: { n: "불맛 챌린지", d: "아주 매운맛. 리뷰에 사진이 많이 붙어요" },
  side: { n: "야식 사이드 꾸러미", d: "떡볶이·감자튀김 묶음. 늦은 밤 주문이 늘어요" },
};
const ym = (m) => `${Math.floor(m / 12) ? `${Math.floor(m / 12)}년 ` : ""}${m % 12}달`;
// 낡음 0~100: 한 바퀴(cyc달)에 80, 그 뒤 over달에 걸쳐 100
const curve = (age, cyc, over) => (age <= cyc ? clamp(80 * age / cyc, 0, 80) : 80 + 20 * Math.min(1, (age - cyc) / over));
// 바꾸기(테마·분위기·신메뉴): 에어씨앤씨 테마와 같은 규칙
const tLive = (s, x) => (x.thmT ?? -1) > s.t;
function tGain(K, x, k, t) { const used = (x.thmH || []).filter((y) => y === k).length, soon = x.thmS != null && t - x.thmS < K.soonMo; return Math.max(K.min, K.occ * Math.pow(K.same, used) * (soon ? K.soon : 1)); }
function tApply(s, x, k, g, K) { x.thm = k; x.thmS = s.t; x.thmT = s.t + K.mo; x.thmX = g; (x.thmH = x.thmH || []).push(k); if (x.thmH.length > 8) x.thmH = x.thmH.slice(-8); }
const pay = (s, label, c) => { s.cash -= c; addMoney(s, "exp", label, c); };
const find = (s, job, id) => (job === "pr" ? s.pr?.rooms : job === "uc" ? s.uc?.stores : s.chicken?.stores)?.find((x) => x.id === id);

// ───────── 파티룸 ─────────
const prFixCost = (s, rm) => Math.round(D.INTERIORS[rm.interior].cost * D.PR_HARD.furnCost * (rm.size / 22) * pi(s) / 10) * 10; // pr.js furnScene 과 같은 값
export function prWear(s, rm) { const K = BZ2.pr, due = rm.furnAt; if (due == null) return 0; const cyc = rm.fT != null ? Math.max(6, due - rm.fT) : K.cyc, left = due - s.t; return left > 0 ? clamp(80 * (1 - left / cyc), 0, 80) : 80 + 20 * Math.min(1, -left / K.over); }
const prHit = (s, rm) => (rm.furnAt != null && s.t >= rm.furnAt ? D.PR_HARD.furnStar * 0.6 * clamp((s.t - rm.furnAt + 1) / BZ2.pr.ramp, 0, 1) : 0); // 별점 1점 = 예약 60%(pr.js settle)
function prCanFix(s, rm) { if (!on()) return "꺼져 있어요"; if (!rm) return "지점이 없어요"; if (rm.status !== "open") return "문을 연 뒤에 손볼 수 있어요"; if (prWear(s, rm) < BZ2.pr.fixMin) return "아직 손볼 데가 거의 없어요"; return null; }
const prOpts = (s, rm) => Object.entries(D.CONCEPTS).map(([k, c]) => ({ k, n: c.n, fit: Math.round((D.DISTRICTS[rm.dk]?.fit?.[k] ?? 0.8) * 100), d: `이 동네 궁합 ${Math.round((D.DISTRICTS[rm.dk]?.fit?.[k] ?? 0.8) * 100)}%`, cost: Math.round((300 * rm.size / 22 + (c.kit || 0)) * pi(s)), cur: k === rm.concept, lock: k === rm.concept ? null : J.pr.conceptOk(rm, k, s) })); // 값은 pr.js setConcept 과 같은 식
function prCard(s, rm) {
  const I = J.pr.moveInfo(s, rm), w = Math.round(prWear(s, rm)), st = Math.round((rm.stale || 0) * 100), opts = prOpts(s, rm), oc = opts.filter((o) => !o.cur && !o.lock);
  return { wear: w, hit: Math.round(prHit(s, rm) * 100),
    notes: [[`이 자리 ${rm.months < 12 ? `${rm.months + 1}개월 차` : `${I.y}년 차 · ${I.txt}`}`, I.bad ? "dn" : ""], st ? [`단골이 질려 간다(식상함) · 예약 −${st}%`, "dn"] : null, I.due ? ["옮길 때가 됐어요", "dn"] : null],
    fix: { cost: prFixCost(s, rm), why: prCanFix(s, rm), what: "소파·조명·벽지·소품을 전부 새로 바꿔요.", eff: `별점 +0.1${st ? ` · 식상함 절반(예약 −${st}% → −${Math.round(st / 2)}%)` : ""} · 다음 교체까지 3~4년` },
    swap: { n: "컨셉 바꾸기", head: "컨셉을 바꾸면 공사를 하고 소품을 새로 들여요. 식상함이 절반으로 줄고, 처음 몇 달은 별점이 0.1 내려가요. 꾸미기 궁합은 새 컨셉으로 다시 봐요.", cost: oc.length ? Math.min(...oc.map((o) => o.cost)) : 0, why: !on() ? "꺼져 있어요" : rm.status !== "open" ? "문을 연 뒤에 바꿀 수 있어요" : oc.length ? null : "바꿀 수 있는 컨셉이 없어요", opts },
    sale: I.why ? { total: I.total, lab: "폐업", why: I.why, detail: `양도 안 됨: ${I.why} · 보증금 ${won(I.dep)} − 원상복구 ${won(I.rc || 0)}` } : { total: I.total, lab: "넘기기", detail: `보증금 ${won(I.dep)} + 권리금 ${won(I.key)}(1년 평균 이익·별점·후기로 매김)`, carry: "넘기고 1년 안에 다른 동네에 열면 가구·소품과 후기 일부를 들고 가요" } };
}
function prFix(s, id) {
  const rm = find(s, "pr", id), why = prCanFix(s, rm); if (why) return { ok: false, msg: why };
  const c = prFixCost(s, rm); if (s.cash < c) return { ok: false, msg: `손보기 값 ${won(c)}이 모자라요` };
  const w0 = Math.round(prWear(s, rm)), keep = s._prFurn; s._prFurn = { id, c }; const L = J.pr.furnChoose(s, 0); s._prFurn = keep;
  rm.fT = s.t; rm.fixN = (rm.fixN || 0) + 1; log(s, `${rm.name} 손보기(${won(c)}): 가구·소품 전부 교체`, "work");
  return { ok: true, msg: `${rm.name} 손보기 ${won(c)}: 낡음 ${w0} → 0`, lines: L };
}
function prSwap(s, id, k) {
  const rm = find(s, "pr", id); if (!on() || !rm) return { ok: false, msg: "지점이 없어요" }; const o = prOpts(s, rm).find((x) => x.k === k);
  if (!o) return { ok: false, msg: "없는 컨셉이에요" }; if (o.cur) return { ok: false, msg: "지금 쓰는 컨셉이에요" }; if (o.lock) return { ok: false, msg: o.lock }; if (s.cash < o.cost) return { ok: false, msg: `바꾸기 값 ${won(o.cost)}이 모자라요` };
  const st0 = Math.round((rm.stale || 0) * 100), r = J.pr.setConcept(s, id, k); if (!r.ok) return { ok: false, msg: r.msg || "바꾸지 못했어요" };
  log(s, `${rm.name} 컨셉 바꾸기: ${o.n}(${won(o.cost)})`, "work");
  return { ok: true, msg: `${rm.name}: '${o.n}'으로 바꿨다(${won(o.cost)})${st0 ? ` · 식상함 −${st0}% → −${Math.round((rm.stale || 0) * 100)}%` : ""}` };
}
function prSell(s, id) {
  const rm = find(s, "pr", id); if (!rm) return { ok: false, msg: "지점이 없어요" };
  const R = J.pr.roomStats(rm), m = rm.months || 0, I = J.pr.moveInfo(s, rm), r = J.pr.closeRoom(s, id); if (!r.ok) return { ok: false, msg: "넘기지 못했어요" };
  return { ok: true, msg: r.msg, key: r.key, got: r.back, closed: !!r.closed, sum: `${rm.name} ${ym(m)} · 예약 ${(R.books || 0).toLocaleString()}건 · 그동안 남긴 돈 ${won(Math.round(R.cum || 0))}${r.key > 0 ? ` + 권리금 ${won(r.key)}` : ""}`, carry: r.closed ? "" : I.why ? "" : "1년 안에 다른 동네에 열면 가구·소품과 후기 일부를 들고 가요" };
}

// ───────── 무인카페 ─────────
export const ucWear = (st) => curve(J.uc.machAge(st), BZ2.uc.swap, BZ2.uc.over);
const ucHit = (st) => { const a = J.uc.ageHit(st); return 1 - (1 - a.q) * (1 - a.up * 0.5); }; // 낡은 머신 맛 깎임 · 고장 난 달은 잔 수 절반
export const ucFixFrom = () => (on() ? BZ2.uc.fixFrom : J.uc.UC_CH.age.swap); // ucafe.js swapMachine 이 묻는다
function ucCanFix(s, st) { if (!on()) return "꺼져 있어요"; if (!st) return "매장이 없어요"; if (J.uc.machAge(st) < BZ2.uc.fixFrom) return "아직 손볼 데가 거의 없어요(머신 3년부터)"; return null; }
const ucThmCost = (s) => Math.round(BZ2.uc.thm.cost * pi(s) / 10) * 10;
const freshLive = (s, x) => (x.freshT ?? -1) > s.t;
export function ucMul(s, st) { if (!on()) return 1; let f = 1; if (freshLive(s, st)) f *= 1 + BZ2.uc.freshOcc; if (tLive(s, st)) f *= 1 + (st.thmX || 0); return f; } // ucafe.js 달 정산의 잔 수 배율
function ucCard(s, st) {
  const q = J.uc.saleQuote(s, st), a = J.uc.machAge(st), rent = st.machine === "rent", K = BZ2.uc, c = J.uc.swapCost(s, st), A = J.uc.UC_CH.age;
  const opts = Object.entries(UC_THEMES).map(([k, t]) => ({ k, n: t.n, d: t.d, gain: Math.round(tGain(K.thm, st, k, s.t) * 100), cost: ucThmCost(s), cur: st.thm === k, used: (st.thmH || []).includes(k) }));
  return { wear: Math.round(ucWear(st)), hit: Math.round(ucHit(st) * 100),
    notes: [[`머신 ${ym(a)}${rent ? ` · 렌탈 월 ${won(Math.round(J.uc.rentalOf(st) * pi(s)))}` : ""}${a >= A.from ? " · 해마다 고장이 늘어요" : ""}`, a >= A.swap ? "dn" : ""], freshLive(s, st) ? [`새 머신 ${st.freshT - s.t}달 남음 · 잔 수 +${Math.round(K.freshOcc * 100)}%`, "up"] : null, tLive(s, st) ? [`분위기 '${UC_THEMES[st.thm]?.n || ""}' ${st.thmT - s.t}달 남음 · 잔 수 +${Math.round((st.thmX || 0) * 100)}%`, "up"] : st.thm ? [`분위기 '${UC_THEMES[st.thm]?.n || ""}'`, ""] : null],
    fix: { cost: c, costTxt: rent ? `렌탈 월 ${won(Math.round(A.rental2 * pi(s)))}` : null, why: ucCanFix(s, st), what: rent ? "새 머신으로 렌탈을 다시 맺어요(목돈 없이 달마다 렌탈비가 올라요)." : "커피 머신을 새것으로 바꿔요.", eff: `고장률이 처음으로 · ${K.fresh}달 동안 잔 수 +${Math.round(K.freshOcc * 100)}%` },
    swap: { n: "분위기 바꾸기", head: `자리·조명·소품을 바꾸고 사진을 다시 올려요. 값 ${won(ucThmCost(s))} · ${K.thm.mo}달 동안 잔 수가 늘어요. 해 본 분위기는 덜 들어요.`, cost: ucThmCost(s), why: !on() ? "꺼져 있어요" : tLive(s, st) && st.thmS === s.t ? "이번 달에 이미 바꿨어요" : null, opts },
    sale: { total: q.total, lab: "넘기기", detail: q.key >= 0 ? `보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""} + 권리금 ${won(q.key)}(최근 6달 평균 이익 ${won(q.avg)} × ${q.mo}달)` : `보증금 ${won(q.dep)}${q.mach ? ` + 머신 ${won(q.mach)}` : ""} − 철거비 ${won(-q.key)}(최근 6달 적자 · 권리금 없음)`, carry: `넘긴 상권에는 ${J.uc.UC_CH.sale.block}달 동안 다시 못 열어요` } };
}
function ucFix(s, id) {
  const st = find(s, "uc", id), why = ucCanFix(s, st); if (why) return { ok: false, msg: why };
  const w0 = Math.round(ucWear(st)), r = J.uc.swapMachine(s, id); if (!r.ok) return r;
  st.fixN = (st.fixN || 0) + 1; // 새 머신 효과(freshT)는 ucafe.js swapMachine 이 단다(장면에서 바꿔도 같게)
  return { ok: true, msg: `${st.name} 손보기: 낡음 ${w0} → 0`, lines: [r.msg, `${BZ2.uc.fresh}달 동안 잔 수 +${Math.round(BZ2.uc.freshOcc * 100)}%`] };
}
function ucSwap(s, id, k) {
  const st = find(s, "uc", id), K = BZ2.uc.thm; if (!on() || !st) return { ok: false, msg: "매장이 없어요" }; if (!UC_THEMES[k]) return { ok: false, msg: "없는 분위기예요" }; if (st.thm === k && tLive(s, st)) return { ok: false, msg: "지금 쓰는 분위기예요" };
  if (tLive(s, st) && st.thmS === s.t) return { ok: false, msg: "이번 달에 이미 바꿨어요" };
  const c = ucThmCost(s); if (s.cash < c) return { ok: false, msg: `바꾸기 값 ${won(c)}이 모자라요` };
  const g = tGain(K, st, k, s.t), used = (st.thmH || []).includes(k); pay(s, "무인카페 분위기 바꾸기", c); tApply(s, st, k, g, K);
  log(s, `${st.name} 분위기 바꾸기: ${UC_THEMES[k].n}(${won(c)})`, "work");
  return { ok: true, msg: `${st.name}: '${UC_THEMES[k].n}'(${won(c)}). ${K.mo}달 동안 잔 수 +${Math.round(g * 100)}%${used ? " · 해 본 분위기라 효과가 덜해요" : ""}` };
}
function ucSell(s, id, price) {
  const U = s.uc, st = find(s, "uc", id); if (!st) return { ok: false, msg: "매장이 없어요" };
  const R = J.uc.storeStats(st, s.t), m = st.months || 0, q = J.uc.saleQuote(s, st), r = J.uc.close(s, id); if (!r.ok) return { ok: false, msg: "넘기지 못했어요" };
  const extra = price != null ? Math.max(0, Math.round(price - q.total)) : 0; if (extra > 0) { s.cash += extra; addMoney(s, "inc", "무인카페 양도", extra); }
  const key = Math.max(0, q.key) + extra; if (on() && key > 0) { const B = (U.bz = U.bz || {}); B.sold = (B.sold || 0) + 1; B.keySum = (B.keySum || 0) + key; }
  return { ok: true, msg: extra ? `${st.name} 넘김: ${won(q.total + extra)}` : r.msg, key, got: q.total + extra, sum: `${st.name} ${ym(m)} · ${(R.cups || 0).toLocaleString()}잔 · 그동안 남긴 돈 ${won(Math.round(R.cum || 0))}${key > 0 ? ` + 권리금 ${won(key)}` : ""}`, carry: `${J.uc.UC_CH.sale.block}달 동안 그 상권엔 다시 못 열어요` };
}
// 달 끝(ucafe.js month): 매장 넘겨받고 싶다는 연락. 다른 장면이 이미 떴으면 쉰다
export function ucMonth(s, r, notes, scenes, n0) {
  if (!on() || scenes.length > n0) return; const U = s.uc, K = BZ2.uc.offer, B = (U.bz = U.bz || {});
  if (s.t - (B.offT ?? -99) < K.gap) return;
  const L = U.stores.filter((st) => (st.months || 0) >= K.m && J.uc.saleQuote(s, st).key > 0); if (!L.length || !r.chance(K.p)) return;
  const st = r.pick(L), q = J.uc.saleQuote(s, st), price = Math.round((q.total + q.key * (r.range(K.k[0], K.k[1]) - 1)) / 10) * 10; B.offT = s.t;
  scenes.push(ucOfferScene(s, st, q, price));
}
function ucOfferScene(s, st, q, price) {
  const y = Math.floor((st.months || 0) / 12) + 1;
  return { kind: "event", tag: "무인카페", title: "매장 넘겨받고 싶다는 연락", onChoose: "uc_bzoffer", bz2: { id: st.id, price },
    text: `${st.name}, ${y}년 차. 점검하러 간 날 문 앞에서 기다리던 사람이 명함을 내밀었다. "무인카페 하려고 자리 보는 중인데, 여기 그대로 넘겨받고 싶어요. 머신이랑 단골 포함해서요." 보증금 포함 ${won(price)}. 그냥 넘기면 받는 값은 ${won(q.total)}이고, 처음 넣은 돈은 ${won(st.invested || 0)}이었다.`,
    choices: [
      { t: `넘긴다 (${won(price)})`, eff: {}, text: "냉장고 열쇠와 머신 설명서를 건넸다. 통장 숫자를 두 번 확인했다." },
      { t: "안 넘긴다", eff: {}, text: "\"아직은 제가 더 해 볼게요.\" 명함은 지갑에 넣어 뒀다." },
      { t: "조금 더 불러 본다 (말빨)", check: { stat: "talk", dc: 50 }, ok: { text: "\"…좋아요, 그 값에 할게요.\" 상대가 먼저 계약서 양식을 보냈다.", eff: {} }, ng: { text: "\"그럼 다른 자리 알아볼게요.\" 그 뒤로 연락이 없다.", eff: {} } },
    ] };
}
export const CHOOSE = {
  uc_bzoffer(s, r, i, ok, sc) {
    const o = sc?.bz2, st = o && find(s, "uc", o.id); if (!st || i === 1 || (i === 2 && !ok)) return [];
    const price = i === 2 ? Math.round(o.price * BZ2.uc.offer.more / 10) * 10 : o.price, out = ucSell(s, st.id, price);
    return out.ok ? [`${st.name} 넘김 +${won(out.got)}`, out.sum] : [];
  },
};

// ───────── 치킨집 ─────────
const chRn = (st) => st.rnM ?? (st.old ? Math.max(0, (st.renewAt ?? 0) - 60) : (st.renewAt ?? 0)); // 마지막 리뉴얼(예전 저장: 공문을 받아들인 달 · 거부했으면 그 전 리뉴얼)
export const chWear = (st) => curve(Math.max(0, (st.months || 0) - chRn(st)), BZ2.ch.cyc, BZ2.ch.over);
const chHit = (st) => BZ2.ch.occ * Math.pow(chWear(st) / 100, BZ2.ch.pow);
export function chMul(s, st) { if (!on()) return 1; return (1 - chHit(st)) * (tLive(s, st) ? 1 + (st.thmX || 0) : 1); } // chicken.js 주문 배율
export const chKeyMo = (st) => (on() ? 14 - BZ2.ch.keyMo * (st.fxM != null && (st.months || 0) - st.fxM < 6 ? Math.max(chWear(st), st.fxW0 || 0) : chWear(st)) / 100 : 14); /* 12-17 QA: 손본 지 6달 안에는 손보기 전 낡음으로 */ // chicken.js sellPrice: 권리금 = 최근 6달 평균 이익 × 이 달 수
export const chSkipAsk = (st) => on() && (st.months || 0) - (st.rnM ?? -999) < BZ2.ch.skip; // 내가 먼저 손봤으면 본사 공문을 건너뛴다
function chCanFix(s, st) { if (!on()) return "꺼져 있어요"; if (!st) return "매장이 없어요"; if ((st.months || 0) < 1) return "문을 연 뒤에 손볼 수 있어요"; if (chWear(st) < BZ2.ch.fixMin) return "아직 손볼 데가 거의 없어요"; return null; }
const chThmCost = (s, st) => Math.round((BZ2.ch.thm.cost[st.type] ?? BZ2.ch.thm.cost.deliv) * pi(s) / 10) * 10;
const avg6 = (st) => { const h = (st.hist || []).slice(-6); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
function chCard(s, st) {
  const K = BZ2.ch, price = J.ch.sellPrice(s, st), eq = Math.round(st.equip * Math.max(0, 1 - (st.months || 0) / 60) * 0.3), key = Math.max(0, price - st.dep - eq), mo = Math.round(chKeyMo(st) * 10) / 10, R3 = J.ch.CH_F30.renew;
  const opts = Object.entries(CH_MENUS).map(([k, t]) => ({ k, n: t.n, d: t.d, gain: Math.round(tGain(K.thm, st, k, s.t) * 100), cost: chThmCost(s, st), cur: st.thm === k, used: (st.thmH || []).includes(k) }));
  const age = Math.max(0, (st.months || 0) - chRn(st));
  return { wear: Math.round(chWear(st)), hit: Math.round(chHit(st) * 100 + (st.old ? R3.old * 100 : 0)),
    notes: [[`마지막 리뉴얼 뒤 ${ym(age)}${st.old ? " · 리뉴얼을 거부한 매장(주문 −3%)" : ""}`, st.old ? "dn" : ""], st.freshM > 0 ? [`새 단장 ${st.freshM}달 남음 · 주문 +${Math.round(R3.boost * 100)}%`, "up"] : null, tLive(s, st) ? [`신메뉴 '${CH_MENUS[st.thm]?.n || ""}' ${st.thmT - s.t}달 남음 · 주문 +${Math.round((st.thmX || 0) * 100)}%`, "up"] : null],
    fix: { cost: J.ch.renewCost(s, st), why: chCanFix(s, st), what: "인테리어·간판·주방 일부를 새로 해요(본사 리뉴얼과 같은 공사).", eff: `${R3.boostM}달 동안 주문 +${Math.round(R3.boost * 100)}% · 별점 +0.05 · ${K.skip / 12}년 안에 오는 본사 공문은 건너뛰어요` },
    swap: { n: "신메뉴 바꾸기", head: `메뉴를 하나 새로 내고 사진·전단을 돌려요. 값 ${won(chThmCost(s, st))} · ${K.thm.mo}달 동안 주문이 늘어요. 전에 낸 메뉴는 덜 들어요.`, cost: chThmCost(s, st), why: !on() ? "꺼져 있어요" : (st.months || 0) < 1 ? "문을 연 뒤에 바꿀 수 있어요" : tLive(s, st) && st.thmS === s.t ? "이번 달에 이미 바꿨어요" : null, opts },
    sale: { total: price, lab: "넘기기", detail: `보증금 ${won(st.dep)} + 권리금 ${won(key)}(최근 6달 평균 이익 ${won(Math.round(Math.max(0, avg6(st))))} × ${mo}달, 투자금 90%까지)${eq ? ` + 주방기기 ${won(eq)}` : ""}${st.loan > 0 ? ` · 남은 창업대출 ${won(st.loan)}은 바로 갚아요` : ""}`, carry: "다음 가게는 겪어 본 사장이라 오픈 뒤 꺼짐이 절반이에요" } };
}
function chFix(s, id) {
  const C = s.chicken, st = find(s, "ch", id), why = chCanFix(s, st); if (why) return { ok: false, msg: why };
  const c = J.ch.renewCost(s, st); if (s.cash < c) return { ok: false, msg: `손보기 값 ${won(c)}이 모자라요` };
  const w0 = Math.round(chWear(st)), R3 = J.ch.CH_F30.renew; pay(s, "치킨 리뉴얼비", c); st.invested += c;
  st.fxW0 = w0; st.fxM = st.months; st.rnM = st.months; st.freshM = R3.boostM; st.old = false; st.refuseT = undefined; st.rating = clamp(st.rating + 0.05, 3.4, 5); st.fixN = (st.fixN || 0) + 1; C.renewN = (C.renewN || 0) + 1;
  log(s, `${st.name} 손보기(리뉴얼 ${won(c)})`, "work");
  return { ok: true, msg: `${st.name} 손보기 ${won(c)}: 낡음 ${w0} → 0`, lines: [`리뉴얼비 −${won(c)}`, `새 단장: ${R3.boostM}달 동안 주문 +${Math.round(R3.boost * 100)}%`] };
}
function chSwap(s, id, k) {
  const st = find(s, "ch", id), K = BZ2.ch.thm; if (!on() || !st) return { ok: false, msg: "매장이 없어요" }; if (!CH_MENUS[k]) return { ok: false, msg: "없는 메뉴예요" }; if ((st.months || 0) < 1) return { ok: false, msg: "문을 연 뒤에 바꿀 수 있어요" };
  if (st.thm === k && tLive(s, st)) return { ok: false, msg: "지금 파는 메뉴예요" }; if (tLive(s, st) && st.thmS === s.t) return { ok: false, msg: "이번 달에 이미 바꿨어요" };
  const c = chThmCost(s, st); if (s.cash < c) return { ok: false, msg: `바꾸기 값 ${won(c)}이 모자라요` };
  const g = tGain(K, st, k, s.t), used = (st.thmH || []).includes(k); pay(s, "치킨 신메뉴", c); tApply(s, st, k, g, K);
  log(s, `${st.name} 신메뉴: ${CH_MENUS[k].n}(${won(c)})`, "work");
  return { ok: true, msg: `${st.name}: '${CH_MENUS[k].n}'(${won(c)}). ${K.mo}달 동안 주문 +${Math.round(g * 100)}%${used ? " · 전에 낸 메뉴라 효과가 덜해요" : ""}` };
}
function chSell(s, id) {
  const st = find(s, "ch", id); if (!st) return { ok: false, msg: "매장이 없어요" };
  const m = st.months || 0, cum = Math.round(st.cum || 0), price = J.ch.sellPrice(s, st), key = Math.max(0, price - st.dep), L = J.ch.sellStore(s, id);
  return { ok: true, msg: L[0] || "넘겼어요", lines: L.slice(1), key, got: price, sum: `${st.name} ${ym(m)} · 그동안 남긴 돈 ${won(cum)} + 양수도 ${won(price)} · 처음 넣은 돈 ${won(st.invested)}`, carry: "다음 가게는 겪어 본 사장이라 오픈 뒤 꺼짐이 절반이에요" };
}

// ───────── 공통 ─────────
const CARD = { pr: prCard, uc: ucCard, ch: chCard }, FIX = { pr: prFix, uc: ucFix, ch: chFix }, SWAP = { pr: prSwap, uc: ucSwap, ch: chSwap }, SELL = { pr: prSell, uc: ucSell, ch: chSell };
export const NAME = { pr: "지점", uc: "매장", ch: "매장" };
// 화면용 숫자: { wear 0~100, hit 매출 −%, notes [[글, up|dn|""]], fix { cost, costTxt, why, what, eff }, swap { n, head, cost, why, opts }, sale { total, lab, detail, why, carry } }
export function card(s, job, x) { if (!on() || !x || !J[job] || !CARD[job]) return null; const k = CARD[job](s, x); k.notes = k.notes.filter(Boolean); return k; }
export const fix = (s, job, id) => (on() && FIX[job] ? FIX[job](s, id) : { ok: false, msg: "꺼져 있어요" });
export const swap = (s, job, id, k) => (on() && SWAP[job] ? SWAP[job](s, id, k) : { ok: false, msg: "꺼져 있어요" });
export const sell = (s, job, id) => (SELL[job] ? SELL[job](s, id) : { ok: false, msg: "없어요" });
export const wearOf = (s, job, x) => (job === "pr" ? prWear(s, x) : job === "uc" ? ucWear(x) : chWear(x));

// 시험 주소용: 첫 지점·매장을 낡고 몇 년 된 모습으로. offer 면 무인카페 '넘겨받고 싶다는 연락' 장면을 돌려준다
export function demo(s, job, offer) {
  if (!on()) return null; const x = (job === "pr" ? s.pr?.rooms : job === "uc" ? s.uc?.stores : s.chicken?.stores)?.[0]; if (!x) return null;
  if (job === "pr") { x.status = "open"; x.months = Math.max(x.months || 0, 50); x.furnAt = s.t - 4; x.fT = s.t - 46; x.stale = Math.max(x.stale || 0, 0.03); x.rating = Math.min(x.rating || 4.6, 4.45); x.hist = x.hist?.length ? x.hist : [{ t: s.t - 1, occ: 0.5, profit: 120, rating: 4.5, rev: 400 }]; }
  if (job === "uc") { x.months = Math.max(x.months || 0, 60); x.mAge = 90; x.rivalN = Math.max(x.rivalN || 0, 1); x.hist = [140, 150, 130, 160, 145, 150]; x.cum = Math.max(x.cum || 0, 4800); x.thm = "study"; x.thmS = s.t - 3; x.thmT = s.t + 3; x.thmX = 0.1; x.thmH = ["study"]; }
  if (job === "ch") { x.months = Math.max(x.months || 0, 70); x.renewAt = 60; x.old = true; x.refuseT = 60; x.hist = [600, 620, 580, 640, 610, 630]; x.cum = Math.max(x.cum || 0, 9000); x.thm = "half"; x.thmS = s.t - 2; x.thmT = s.t + 4; x.thmX = 0.06; x.thmH = ["half"]; }
  if (offer && job === "uc") { const q = J.uc.saleQuote(s, x); return ucOfferScene(s, x, q, Math.round((q.total + Math.max(q.key, 300) * 0.2) / 10) * 10); }
  return null;
}
