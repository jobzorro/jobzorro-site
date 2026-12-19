// 12-06 이직 네 칸 판정(설계 company_people.md H · V-5, 글 data/move.json → gen MOVE)
//   제안·지원 → 서류(그달 마감) → 면접(다음 달, 반차) → 처우(면접 장면 안) → 합격이면 인수인계 한 달(alum.js) → 달 마감에 회사 전환(coteam.js switchCo).
//   길 넷: hh 헤드헌터 제안 · hhpost 헤드헌터 공고(생활 장면 co_headhunter) · apply 직접 지원(새 행동) · refer 지인 추천. 재취업 rejob · 부메랑 boom(판정 없음).
//   한 판 이직 최대 2번(재취업·부메랑도 센다). 실패마다 장면 + "모자란 것 한 줄"(가장 낮은 항목) + 쉬는 기간 · 멘탈 · 반차 눈치.
// 난수: s.rs 를 안 쓴다(seed·달·시도 번호 해시). 저장: s.co.mv = { st, to, t, path, tryN, fails, exp, leak, rest, buff, last } · s.co.mvN
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, log, jobMainStat, ageNow, addMoney, mod } from "./core.js"; // mod: 12-09 환승 이직러 서류 +10%p(mvDoc)
import * as CT from "./coteam.js";
import * as H40 from "./hard40.js"; // 12-06 상시 희망퇴직 회사 꼬리표(헤드헌터 제안 · 직접 지원)
import * as SJ from "./sj.js";
import * as SEAT from "./coseat.js"; // 12-08 묶음 D: 두 번째 재취업부터 합격 글을 바꾼다
import { hashStr } from "./rng.js";
import { on as lvOn } from "./leave.js"; // 12-19 육아휴직 중엔 헤드헌터 제안·지원·추천이 없다

// ───────── 손잡이(V-5 표 그대로. 사람 판 QA 뒤 여기만 고친다) ─────────
export const MV = {
  on: true, max: 2, rejobFree: "fired", // rejobFree: 이직 2번을 다 쓴 뒤 재취업 예외. "any" = 어떻게 나왔든 열림 · "fired" = 권고사직·해고·희망퇴직(co.fired) 뒤에만 (12-06 대표 "추천대로")
  tier: { startup: 1, mid: 2, public: 3, big: 4, fin: 4 }, // 회사 칸 · 올라가는 칸 = max(0, 가려는 곳 − 지금)
  docT: { b: 41, rank: 10, step: 6 }, // 서류 기준선 T = 41 + 10×직급 + 6×칸 (12-06 ②: 기울기를 눕혀(k 40 → 140) 키움일수록 확실히 높게. 안 키움 21% · 가운데 54% · 키움 71%)
  doc: { base: 0.5, k: 140, step: 0.05, age: 0.02, ageFrom: 35, cnt: 0.07, lo: 0.05, hi: 0.95, gate: 25, gateP: 0.03, mba: 8, grade: { S: 8, A: 4, B: 0, C: -4, D: -8 }, offSeason: -0.05 },
  docW: { career: 0.6, write: 0.25, resume: 0.12 }, // 서류 점수 C
  path: { hh: 0.10, hhpost: 0, apply: -0.05, refer: 0.25, rejob: 0.1, boom: 0 }, // 길 보정(서류) · 무직 재취업 +0.2(12-06 대표 "추천대로": 파티룸 파산 3→24/400 막기)
  intT: { b: 40, rank: 6, step: 5 }, // 면접 기준선 Ti = 40 + 6×직급 + 5×칸 (12-06 ②: k 18 → 150, 최고 0.95. ①의 최고 0.85 는 가운데·키움이 둘 다 천장에 붙어 순서가 뒤집혔다)
  intW: { talk: 0.6, job: 0.25, charm: 0.15 }, // 면접 점수 I
  int: { base: 0.5, k: 150, step: 0.03, mental: 250, lo: 0.15, hi: 0.95, gate: 30, gateP: 0.05, refer: 0.10, exp: 0.03, expMax: 0.09, lang: 200, staMin: 30, staP: -0.10, consult: 0.05 },
  pay: { p: 0.95, p40: 0.85, card: 0.10 }, // 처우: 협상 카드(offer_in_hand) +10%p
  season: { m: [3, 4, 9, 10], hi: 1.6, lo: 0.8 }, // 헤드헌터 제안 확률 배수(core.js companyMonth)
  rest: { doc: 3, int: 6, fin: 6, pay: 6 }, mental: { doc: -1, int: -4, fin: -6, pay: -2 },
  eye: { int: 3, int2: 5, boss3: -3 }, // 반차 눈치: 한 해 첫 면접 +3, 두 번째부터 +5, 세 번째엔 팀장 "요즘 반차가 잦네"(팀장 호감 −3)
  leak: { p: 0.10, pNear: 0.20, boss: -8, warnAff: 60 }, // 지원 사실이 샘
  gap: { from: 2, per: 0.04, max: 0.08, iFrom: 6, iPer: 0.02, iMax: 0.04, /* 12-13 QA 뒤: 무직 쉼이 실제로 쉬게 고치자 상한 35%p·15%p 는 능력치 35 판 27%가 5년 갇힘 → 8%p·4%p(재취업 가운데 능력치 35: 6→9달 · 50: 4→5달 · 70: 1→3달, 5년 못 함 4% · 1% · 0%) */ cap: [[3, 3], [12, 2], [24, 1]], rest: { doc: 1, int: 2, fin: 2, pay: 1 } }, // 12-13 대표 "회사를 쉬는 동안 이직 성공률 낮춰줘 · 계속 실패해서 몇 개월씩 · 대기업·금융 못 가게": 서류는 나온 지 2달 뒤부터 달마다 −4%p(최대 −35%p), 면접은 6달 뒤부터 −2%p(최대 −15%p). cap [공백 달, 갈 수 있는 가장 높은 칸]: 3달 넘으면 대기업·금융 서류에서 걸러짐 · 12달 넘으면 공기업도 · 24달 넘으면 스타트업만. 무직 재취업도 떨어지면 1~2달 쉼
  fail: { career: 0.5 }, streakN: 3, buffM: 3, buffK: 0.2, consultCash: [30, 60],
  final: { share: 0.5 }, // 면접에서 떨어졌을 때 '최종 탈락'으로 돌리는 몫(올라가는 칸 2+ · 40세+ · 이직 경험이 있을 때만)
  apply: { ap: 1, hp: 2 },
  applyDocPass: true, // 12-06 대표 "내가 지원해도 그 회사들쪽은 붙게": 직접 지원(apply)으로 두 벌 회사(10곳)에 내면 서류는 늘 통과. 면접·처우는 그대로(추천 "서류만 통과")
};
const M = () => GEN.MOVE || {};
const u01 = (s, tag) => (hashStr(`${s.seed}|mv|${tag}`) >>> 0) / 4294967296;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const working = (s) => !(s.co?.quit || s.co?.fired);
export const mvOf = (s) => (s.co.mv = s.co.mv && typeof s.co.mv === "object" ? s.co.mv : { st: null, tryN: 0, fails: 0, exp: 0 });
export const movesLeft = (s) => Math.max(0, MV.max - (s.co?.mvN || 0));
export const busy = (s) => !!(s.co?.mv?.st || s.co?.move);
export const resting = (s) => (s.co?.mv?.rest ?? -1) > (s.t ?? 0);
// 새 판정을 시작할 수 있나(헤드헌터 제안·지원·추천 공통)
// 12-06 재취업이 막힌 이유(행동 칸 core.can · start 같이 씀). 열려 있으면 null. 이직 두 번을 다 쓴 뒤엔 MV.rejobFree("fired" = 권고사직·해고 뒤에만)
export function rejobWhy(s) {
  if (!MV.on) return null;
  if (busy(s)) return "이미 지원 결과를 기다리는 중이에요";
  if (resting(s)) return `지난 지원 뒤 쉬는 중이에요 · ${s.co.mv.rest - s.t}달 뒤`;
  if (movesLeft(s) > 0 || MV.rejobFree === "any" || (MV.rejobFree === "fired" && s.co?.fired)) return null;
  return "이직 두 번을 다 쓰고 스스로 나와서 재취업은 막혔어요 · 투잡으로 버텨야 해요";
}
export function canStart(s) { return MV.on && movesLeft(s) > 0 && !busy(s) && !resting(s) && !lvOn(s); }
export const seasonMul = (s) => (MV.season.m.includes(s.cal) ? MV.season.hi : MV.season.lo);
const tierOf = (t) => MV.tier[t] || 2;
const stepOf = (s, to) => Math.max(0, tierOf(to.type) - tierOf(s.co?.type));

// ───────── 점수와 확률 ─────────
function gradeBonus(s) { const G = (s.co?.grades || []).slice(-2); return G.reduce((a, g) => a + (MV.doc.grade[g] || 0), 0); }
export function docScore(s) { const W = MV.docW; return W.career * (s.st.career || 0) + W.write * (s.st.write || 0) + W.resume * (s.co?.resume || 0) + gradeBonus(s) + (s.grad?.done && s.grad.k === "mba" ? MV.doc.mba : 0); }
export const docLine = (s, to) => MV.docT.b + MV.docT.rank * (s.co?.rank || 0) + MV.docT.step * stepOf(s, to);
export function intScore(s) { const W = MV.intW, k = jobMainStat(s); return W.talk * (s.st.talk || 0) + W.job * (k ? s.st[k] || 0 : 40) + W.charm * (s.st.charm || 0); }
export const intLine = (s, to) => MV.intT.b + MV.intT.rank * (s.co?.rank || 0) + MV.intT.step * stepOf(s, to);
// 12-13 회사를 나온 지 몇 달(co.exitT: core.js 달 마감이 적는다). 다니는 중이면 0
export const gapM = (s) => { if (working(s)) return 0; const q = s.co?.exitT ?? s.co?.quitT ?? s.co?.outT; return q == null ? 0 : Math.max(0, (s.t ?? 0) - q); };
function gapPen(s) { const m = gapM(s) - MV.gap.from; return m > 0 ? Math.min(MV.gap.max, m * MV.gap.per) : 0; }
function gapPenI(s) { const m = gapM(s) - MV.gap.iFrom; return m > 0 ? Math.min(MV.gap.iMax, m * MV.gap.iPer) : 0; }
// 공백이 길면 갈 수 있는 가장 높은 칸(startup 1 · mid 2 · public 3 · big·fin 4)
export function gapCap(s) { const m = gapM(s); let c = 4; for (const [mo, top] of MV.gap.cap) if (m > mo) c = top; return c; }
export const gapTypes = (s) => CT.TYPES.filter((ty) => tierOf(ty) <= gapCap(s));
export function gapNote(s) { const m = gapM(s), c = gapCap(s); if (c >= 4) return ""; return `회사를 나온 지 ${m}달 · ${c >= 3 ? "대기업·금융은" : c >= 2 ? "대기업·금융·공기업은" : "스타트업 말고는"} 서류에서 걸러져요`; }
export function docP(s, to, path) {
  if (path === "apply" && MV.applyDocPass && to?.set) return 1; // 12-06 직접 지원은 두 벌 회사만 고를 수 있다 → 서류 통과
  const C = docScore(s), T = docLine(s, to), st = stepOf(s, to), age = ageNow(s);
  if (C < T - MV.doc.gate) return MV.doc.gateP;
  if (to && !working(s) && tierOf(to.type) > gapCap(s)) return MV.doc.gateP; // 12-13 공백이 긴데 높은 칸
  let p = MV.doc.base + (C - T) / MV.doc.k - MV.doc.step * st - MV.doc.age * Math.max(0, age - MV.doc.ageFrom) - MV.doc.cnt * Math.max(0, s.co?.mvN || 0) + (MV.path[path] || 0) + mod(s, "mvDoc", 0) - gapPen(s);
  if (path === "apply" && !MV.season.m.includes(s.cal)) p += MV.doc.offSeason;
  return clamp(p, MV.doc.lo, MV.doc.hi);
}
export function intP(s, to, path) {
  const I = intScore(s), Ti = intLine(s, to), st = stepOf(s, to), v = mvOf(s);
  if (I < Ti - MV.int.gate) return MV.int.gateP;
  let p = MV.int.base + (I - Ti) / MV.int.k - MV.int.step * st + ((s.mental ?? 50) - 50) / MV.int.mental + Math.min(MV.int.expMax, v.exp || 0) - gapPenI(s);
  if (path === "refer") p += MV.int.refer;
  if (to.type === "big" || to.type === "fin") p += Math.max(0, (s.st.lang || 0) - 50) / MV.int.lang;
  if ((s.hp ?? 100) < MV.int.staMin) p += MV.int.staP;
  if (v.buff?.consult) p += MV.int.consult;
  return clamp(p, MV.int.lo, MV.int.hi);
}
export function payP(s) { return Math.min(0.99, (ageNow(s) >= 40 ? MV.pay.p40 : MV.pay.p) + (s.flags?.offer_in_hand ? MV.pay.card : 0)); }
// 화면용: 지금 이 회사로 가면 칸마다 확률(시도 전 미리보기)
export function preview(s, to, path = "hh") { return { doc: docP(s, to, path), int: intP(s, to, path), pay: payP(s) }; }

// ───────── 모자란 것(가장 낮은 항목) ─────────
function docWhy(s, to) {
  const T = docLine(s, to), need = T / MV.docW.career;
  const g = { resume: (50 - (s.co?.resume || 0)) / 50, write: (55 - (s.st.write || 0)) / 55, career: (need - (s.st.career || 0)) / Math.max(1, need), grade: gradeBonus(s) < 0 ? 0.5 - gradeBonus(s) / 16 : -1 };
  return Object.entries(g).sort((a, b) => b[1] - a[1])[0][0];
}
function intWhy(s, to) {
  const Ti = intLine(s, to), k = jobMainStat(s);
  const g = { talk: (Ti - (s.st.talk || 0)) / Ti, job: (Ti - (k ? s.st[k] || 0 : 40)) / Ti, charm: (Ti - (s.st.charm || 0)) / Ti * 0.8, mental: (50 - (s.mental ?? 50)) / 50 };
  return Object.entries(g).sort((a, b) => b[1] - a[1])[0][0];
}
function finalWhy(s, to) { if (stepOf(s, to) >= 2) return "step"; if (ageNow(s) >= 40) return "age"; if ((s.co?.mvN || 0) >= 1) return "count"; return null; }
const HINT_X = { low: "숫자가 낮았다. 다음엔 지금 연봉에 성과급까지 더한 합계부터 말하자" }; // 12-06 move.json hint 에 없는 열쇠(pay_fail.low)
export const hint = (k) => M().hint?.[k] || HINT_X[k] || "";

// ───────── 장면 ─────────
const coN = (to) => to?.name || "";
function sc(s, T, extra = {}, V = {}) {
  if (!T) return null; if (!working(s)) T = FIT.reword(T, "mv", T.k); // 12-13 회사를 나온 사람용 글(data/fit.json mv)
  const to = mvOf(s).to || {};
  return CT.moveScene(s, T, { co: coN(to), kind: D.COMPANY_TYPES[to.type]?.n || "", boss: CHAR[CT.bossOf(s)]?.name || "팀장", ...V }, extra.onChoose || "mv_x", { tag: "이직", pace: "keep", ...extra });
}
const queue = (s, x) => { if (x) (s.sceneQ = s.sceneQ || []).unshift(x); };

// ───────── 시작 ─────────
// to = { type, set, name, who } (없으면 coteam.offerFor 로) · path: hh · hhpost · apply · refer · rejob · boom
export function start(s, path, to) { // 12-06 재취업(rejob)은 이직 횟수를 다 써도 막지 않는다(실직 판이 갇히지 않게)
  if (path === "rejob") { const why = rejobWhy(s); if (why) return { ok: false, msg: why }; }
  const rejobOk = path === "rejob";
  if (!canStart(s) && path !== "boom" && !rejobOk) return { ok: false, msg: movesLeft(s) <= 0 ? "이번 판 이직은 두 번까지예요" : resting(s) ? "지난 지원 뒤 쉬는 중이에요" : "이미 이직을 진행 중이에요" };
  const v = mvOf(s); to = to || CT.offerFor(s, `${path}|${s.t}`, !working(s) ? gapTypes(s) : path === "rejob" || path === "apply" ? CT.TYPES : null); // 12-13 회사 밖이면 공백에 맞는 칸만
  if (!to && !working(s)) to = CT.offerFor(s, `${path}|${s.t}|w`, CT.TYPES.filter((ty) => tierOf(ty) <= gapCap(s) + 1)) || CT.offerFor(s, `${path}|${s.t}|w2`, CT.TYPES); // 12-13 QA: 맞는 칸을 다 다녔으면 위 칸까지(서류는 gateP 가 거른다) — 막다른 길 없게
  if (!to) return { ok: false, msg: "갈 수 있는 회사가 없어요" };
  v.st = path === "boom" ? "pass" : "doc"; v.to = to; v.t = s.t; v.path = path; v.tryN = (v.tryN || 0) + 1; v.leak = 0;
  log(s, `${to.name}에 지원했다.`, "work");
  if (path === "boom") return { ok: true, pass: true };
  return { ok: true };
}
// 12-06 QA: 진행 중인 지원을 접는다(본잡 전환을 고를 때 · alum.startFull). 이미 띄운 면접 장면은 resolveInt 에서 아무 일 없이 끝난다
export function cancel(s) { const v = s.co?.mv; if (!v?.st) return false; v.st = null; delete v.pend; log(s, `${v.to?.name || "지원한 회사"} 지원을 접었다.`, "work"); return true; }
// 헤드헌터 제안 카드 수락(core.js rejob_offer 자리): 그달 서류 판정이 달 마감에 나온다
export function acceptOffer(s) { const o = s._offer; delete s._offer; return start(s, "hh", o?.set ? o : CT.offerFor(s, `hh|${s.t}`)); }
// 헤드헌터 제안 대상(core.js companyMonth 헤드헌터 자리): 아는 사람 벌 먼저 · 공기업은 Q.pubHH 일 때만
export function offer(s) { const o = CT.offerFor(s, `hho|${s.t}`); if (!o) return null; s._offer = o; return o; }
// 12-06 ③ 헤드헌터 공고(생활 장면 co_headhunter → 길 hhpost): 예전엔 판정에 붙어도 깃발만 남았다. 지원할 수 있을 때만 바꾸고, 못 하면(두 번 다 옮김·진행 중·쉬는 중) 예전 장면 그대로
// 고르는 것: 0 지원(네 칸 판정) · 1 외국계 영어 면접(붙으면 협상 카드 offer_in_hand = 다음 이직 처우 +10%p) · 2 거절하고 연락처 남김 · 3 지금 회사 협상 카드로 씀(데이터 장면의 3·4번 그대로)
export function hhPostScene(s, sc) {
  if (!canStart(s)) return null;
  const o = CT.offerFor(s, `hhp|${s.t}`); if (!o) return null; s._offerP = o;
  const k = CT.knownLine(s, o), ch = sc.choices || [];
  return { ...sc, title: "헤드헌터의 공고", onChoose: "mv_hhpost", text: `리멤바 알림. 헤드헌터가 공고 하나를 보내왔다. "${o.name} ${D.COMPANY_TYPES[o.type]?.n || ""} 경력직 공고예요. 연봉 ${Math.round((CT.CO_MOVE.payUp - 1) * 100)}% 인상 가능합니다." 링크드온에도 같은 사람이 연락했다.${k ? " " + k : ""}${H40.waveLine(s, o.name) ? " " + H40.waveLine(s, o.name) : ""}`,
    choices: [{ t: "지원해서 면접을 보러 간다", eff: { mental: 2 }, text: "경력기술서를 다시 열었다. 서류 결과는 이번 달 말." }, ...ch.slice(1)] };
}
export function chooseHhPost(s, r, i) { const o = s._offerP; delete s._offerP; if (i !== 0) return []; const x = start(s, "hhpost", o?.set ? o : null); return x.ok ? [`${mvOf(s).to?.name || "새 회사"} 지원 · 서류 결과는 이번 달 말`] : [x.msg]; }
export function offerText(s, o) { const k = CT.knownLine(s, o); return `링크드온 메시지가 왔다. "${o.name} ${D.COMPANY_TYPES[o.type]?.n || ""} 포지션, 연봉 ${Math.round((CT.CO_MOVE.payUp - 1) * 100)}% 인상 가능합니다." 겸업 규정은 모른다.${k ? " " + k : ""}${H40.waveLine(s, o.name) ? " " + H40.waveLine(s, o.name) : ""}`; }

// ───────── 직접 지원(새 행동 apply_job) ─────────
export function canApply(s) { if (!MV.on) return "없음"; if (lvOn(s)) return "휴직 중이에요"; if (movesLeft(s) <= 0) return "이번 판 이직은 두 번까지예요"; if (busy(s)) return "이미 이직을 진행 중이에요"; if (resting(s)) return `지난 지원 뒤 쉬는 중이에요(${mvOf(s).rest - s.t}달)`; return null; }
// 12-06 대표: 직접 지원은 플레이어가 고른다(아직 안 간 두 벌 회사만). 고르는 창 한 줄 = 종류 · 팀 분위기 · 아는 사람 · 희망퇴직 꼬리표 · 서류 통과
export function applyOptions(s) {
  return CT.applyList(s).map((x) => ({ ...x, kind: D.COMPANY_TYPES[x.type]?.n || "", pay: D.COMPANY_TYPES[x.type]?.pay || 0, whoN: x.who && CHAR[x.who] ? CHAR[x.who].name : "", wave: H40.waveTag(s, x.name), again: !!(mvOf(s).last && mvOf(s).last.name === x.name && mvOf(s).last.t > s.t - 24) }));
}
// 봇·인자 없는 호출: 아는 사람 있는 회사(가까운 순) > 기본급 높은 종류 > 판 시작 순서
export function botApplyPick(s) {
  const L = applyOptions(s); if (!L.length) return null;
  const ord = (x) => (CT.initCos(s).sets[x.type]?.ord || ["A", "B"]).indexOf(x.set);
  return L.sort((a, b) => (b.w || 0) - (a.w || 0) || b.pay - a.pay || ord(a) - ord(b))[0].cid;
}
export function applyScene(s, cid) {
  const why = canApply(s); if (why) return { ok: false, msg: why };
  const v = mvOf(s), A = M().apply || [];
  const L = applyOptions(s), pick = L.find((x) => x.cid === (cid || botApplyPick(s)));
  if (!pick) return { ok: false, msg: cid ? "지원할 수 없는 회사예요" : "갈 수 있는 회사가 없어요" };
  const to = { type: pick.type, set: pick.set, name: pick.name, who: pick.who }, again = pick.again;
  const T = again ? A[2] : MV.season.m.includes(s.cal) ? A[0] : A[1];
  v.pend = to;
  const x = sc(s, T, { onChoose: "mv_apply" }, { co: to.name }), wl = H40.waveLine(s, to.name); // 12-06 상시 희망퇴직 회사면 한 줄
  return { ok: true, scene: { ...x, text: wl ? `${x.text} ${wl}` : x.text, mvTo: to } };
}
// 지원 장면을 고른 뒤(SCENE_FN.mv_apply): 지원 접수
export function chooseApply(s, r, i, okv, scn) { const v = mvOf(s), to = scn.mvTo || v.pend; delete v.pend; const res = start(s, "apply", to); return res.ok ? [`${to.name} 지원 · ${docP(s, to, "apply") >= 1 ? "서류 통과는 이번 달 말 · 다음 달 면접" : "서류 결과는 이번 달 말"}`] : [res.msg]; }

// ───────── 달 마감(core.js endMonth, 회사 처리 뒤) ─────────
// 서류 판정 → 다음 달 면접 장면 예약. 면접 달이면 면접 장면(붙고 떨어짐은 미리 굴려 둔다)
export function month(s, notes, scenes) {
  if (!MV.on) return;
  const v = mvOf(s); if (!v.st) return;
  const to = v.to, tag = `${v.tryN}|${v.st}`;
  if (v.st === "doc" && s.t >= v.t) {
    if (u01(s, `doc|${tag}`) < docP(s, to, v.path)) { v.st = "int"; v.t = s.t + 1; notes.push(`${to.name} 서류 합격 · 다음 달 면접`); leakRoll(s, scenes); }
    else fail(s, "doc", docWhy(s, to), scenes, notes);
    return;
  }
  if (v.st === "int" && s.t >= v.t) {
    const p = intP(s, to, v.path), pass = u01(s, `int|${tag}`) < p, payOk = u01(s, `pay|${tag}`) < payP(s);
    halfDay(s, notes);
    const T = rot(s, M().int?.[to.type] || M().int?.big, `int|${to.type}`);
    const x = sc(s, T, { onChoose: "mv_int" });
    if (x) { x.mvPass = pass; x.mvPay = payOk; x.choices = x.choices.map((c, i) => { const src = T.choices?.[i] || {}; return { t: c.t, eff: {}, text: CT.fill(s, (pass ? src.ok?.text : src.ng?.text) || "", { co: to.name }) }; }); x.best = []; scenes.push(x); }
    else resolveInt(s, pass, payOk);
    v.st = "intWait";
  }
}
// 면접 장면을 고른 뒤(SCENE_FN.mv_int): 결과(합격 → 처우, 탈락 → 탈락 장면)
export function chooseInt(s, r, i, okv, scn) { return resolveInt(s, !!scn.mvPass, !!scn.mvPay); }
function resolveInt(s, pass, payOk) {
  const v = mvOf(s), to = v.to, L = [];
  if (!v.st || !to) return ["지원은 이미 접었다"]; // 12-06 QA: 본잡 전환 등으로 접은 뒤 남은 면접 장면
  if (s.co.move?.why === "full") { cancel(s); return ["본잡으로 가기로 해서 지원을 접었다"]; } // 12-06 QA: 본잡 인수인계를 이직이 덮지 않게
  if (!pass) {
    const fw = finalWhy(s, to), sc2 = [];
    if (fw && u01(s, `fin|${v.tryN}`) < MV.final.share) fail(s, "fin", fw, sc2, L); else fail(s, "int", intWhy(s, to), sc2, L);
    for (const x of sc2.reverse()) queue(s, x);
    return L;
  }
  if (!payOk) { const sc2 = []; fail(s, "pay", s.flags?.offer_in_hand ? "low" : "nocard", sc2, L); for (const x of sc2.reverse()) queue(s, x); return L; }
  // 합격 → 인수인계 한 달(alum.js 가 s.co.move 를 보고 송별을 띄운다)
  v.st = null; v.fails = v.fails || 0; v.last = null;
  const P = M().pass?.[v.path === "refer" && to.who && CHAR[to.who] ? "refer" : v.path === "apply" || v.path === "rejob" || v.path === "refer" ? "apply" : "hh"]; // 12-06 QA: 추천인이 없으면 추천 합격 글({n}) 대신 지원 합격 글
  { let P2 = null; if (v.path === "rejob") { try { P2 = SEAT.passAlt(s); } catch (e) { P2 = null; } } queue(s, sc(s, P2 || P, { onChoose: "mv_x" }, { n: to.who && CHAR[to.who] ? CHAR[to.who].name : "" })); } // 12-08 묶음 D: 두 번째 재취업부터 다른 합격 글
  if (working(s)) { s.co.move = { to, at: s.t + 1, why: v.path === "rejob" ? "rejob" : "move", leak: v.leak || 0 }; L.push(`${to.name} 최종 합격 · 다음 달 말까지 인수인계`); }
  else { s.co.move = { to, at: s.t, why: "rejob" }; L.push(`${to.name} 최종 합격 · 다음 달부터 출근`); }
  delete s.flags?.offer_in_hand;
  return L;
}
// 반차: 한 해 첫 면접 눈치 +3, 두 번째부터 +5, 세 번째엔 팀장 호감 −3
function halfDay(s, notes) {
  if (!working(s)) return;
  const v = mvOf(s), y = Math.floor(s.t / 12); v.hd = v.hd && v.hd.y === y ? v.hd : { y, n: 0 }; v.hd.n++;
  const e = v.hd.n === 1 ? MV.eye.int : MV.eye.int2; s.co.eye = clamp((s.co.eye || 0) + e, 0, 100); notes.push(`면접 반차 · 회사 눈치 +${e}`);
  if (v.hd.n >= 3) { s.co.boss = clamp((s.co.boss || 0) + MV.eye.boss3, 0, 100); notes.push(`팀장: "요즘 반차가 잦네" · 팀장 호감 ${MV.eye.boss3}`); }
}
// 지원 사실이 샘(면접 칸에 갈 때): 10%(가려는 회사에 아는 사람이 있거나 같은 종류면 20%). 깊은 인연(60+)이 지금 회사에 있으면 귀띔 장면, 없으면 팀장 귀에
function leakRoll(s, scenes) {
  if (!working(s)) return;
  const v = mvOf(s), to = v.to, near = !!to.who || to.type === s.co.type;
  if (u01(s, `leak|${v.tryN}`) >= (near ? MV.leak.pNear : MV.leak.p)) return;
  const deep = CT.teamNow(s).filter((id) => id !== CT.bossOf(s) /* 12-13 팀장이 "팀장님 귀에 들어간다"고 귀띔하지 않게 */ && (s.rel[id]?.aff || 0) >= MV.leak.warnAff && !s.rel[id]?.spouse).sort((a, b) => s.rel[b].aff - s.rel[a].aff)[0];
  if (deep) { const x = sc(s, M().leak?.warn, { onChoose: "mv_leak", who: deep }, { n: CHAR[deep].name }); if (x) { scenes.push(x); return; } }
  leakBoss(s, scenes);
}
function leakBoss(s, scenes) { const v = mvOf(s); v.leak = 1; s.co.boss = clamp((s.co.boss || 0) + MV.leak.boss, 0, 100); const x = sc(s, M().leak?.boss, { onChoose: "mv_x" }); if (x) scenes.push(x); }
// 귀띔을 고른 뒤(SCENE_FN.mv_leak): cover 막음 · own 내가 먼저(팀장 호감 −3, 송별 팀장 장면은 안 나빠짐) · pass 그대로 샘
export function chooseLeak(s, r, i, okv, scn) {
  const k = scn.choices?.[i]?.key, v = mvOf(s);
  if (k === "cover") return ["귀띔 덕에 소문이 막혔다"];
  if (k === "own") { s.co.boss = clamp((s.co.boss || 0) - 3, 0, 100); return ["팀장에게 먼저 말했다 · 팀장 호감 −3"]; }
  v.leak = 1; s.co.boss = clamp((s.co.boss || 0) + MV.leak.boss, 0, 100); return [`지원 사실이 팀장 귀에 들어갔다 · 팀장 호감 ${MV.leak.boss}`];
}

// ───────── 실패 ─────────
// kind: doc(서류) · int(면접) · fin(최종) · pay(처우). why: 힌트 열쇠. 장면 + 쉬는 기간 + 멘탈 + 얻는 것(커리어 +0.5, 면접 경험 +3%p)
// 12-06 QA: 글이 여러 벌이면 돌려 쓴다(같은 이유로 또 떨어져도 다른 글) · 본 횟수는 s.co.mvSeen
function rot(s, T, key) { if (!Array.isArray(T)) return T; if (!T.length) return null; const m = (s.co.mvSeen = s.co.mvSeen || {}), n = m[key] || 0; m[key] = n + 1; return T[n % T.length]; }
function fail(s, kind, why, scenes, notes) {
  const v = mvOf(s), to = v.to;
  const SEC = { doc: "doc_fail", int: "int_fail", fin: "final_fail", pay: "pay_fail" }[kind];
  const T = rot(s, M()[SEC]?.[why] || Object.values(M()[SEC] || {})[0], `${SEC}|${why}`);
  const x = sc(s, T, { onChoose: "mv_x", tag: "이직" }, { hint: hint(why) });
  if (x && !/\{hint\}/.test(T?.text || "") && hint(why)) x.text += " " + hint(why); // 12-06 글에 {hint} 자리가 없는 장면(pay_fail.low)은 끝에 붙인다
  if (x && SEC === "int_fail" && why === "job" && x.choices[0]?.eff?.stat) { const k = jobMainStat(s) || "career"; x.choices[0].eff = { ...x.choices[0].eff, stat: { [k]: 0.3 } }; } // 12-06 직무 질문에서 막힌 판: 첫 선택지 = 내 직무 주 능력치 +0.3(move.json needs)
  if (x) scenes.push(x);
  const out = !working(s), noRest = false, rk = out ? MV.gap.rest[kind] || 1 : MV.rest[kind] || 3; // 12-13 대표 "계속 실패해서 몇 개월씩": 무직 재취업도 떨어지면 1~2달 쉰다(전엔 바로 다시)
  v.st = null; v.fails = (v.fails || 0) + 1; v.rest = s.t + rk + (out ? 1 : 0); v.last = { ...to, t: s.t, kind, why };
  if (!out) { s.co.hhT = s.t; s.co.hhGap = Math.max(s.co.hhGap || 0, rk); }
  s.mental = clamp((s.mental ?? 50) + (MV.mental[kind] || 0), 0, 100);
  s.st.career = Math.min(D.STAT_MAX || 200, (s.st.career || 0) + MV.fail.career);
  if (kind === "int" || kind === "fin") v.exp = Math.min(MV.int.expMax, (v.exp || 0) + MV.int.exp);
  if (v.buff?.consult) delete v.buff.consult;
  notes.push(`${to.name} ${{ doc: "서류", int: "면접", fin: "최종", pay: "처우" }[kind]} 탈락 · ${rk}달 쉼${out && kind === "doc" && gapM(s) > MV.gap.from ? ` · 공백 ${gapM(s)}달이 걸렸다` : ""} · 멘탈 ${MV.mental[kind]} · 커리어 +${MV.fail.career}`);
  if (to.who && v.path === "refer" && s.rel?.[to.who]) { s.rel[to.who].aff = Math.min(100, (s.rel[to.who].aff || 0) + 1); notes.push(`${CHAR[to.who].name}: "내가 더 밀어 줄 걸" · 호감 +1`); }
  if (v.fails % MV.streakN === 0) { const A = sc(s, M().streak?.ask, { onChoose: "mv_streak" }); if (A) scenes.push(A); }
}
// 연속 실패 길(SCENE_FN.mv_streak): study 공부 효율 석 달 +20%(말빨·직무) · consult 돈 −30~60만, 다음 면접 +5%p · resume 경력기술서 행동 효과 두 배 한 번
export function chooseStreak(s, r, i, okv, scn) {
  const k = scn.choices?.[i]?.key, v = mvOf(s), L = []; v.buff = v.buff || {};
  if (k === "study") { v.buff.study = { until: s.t + MV.buffM, stats: ["talk", jobMainStat(s)].filter(Boolean) }; L.push(`면접 스터디 · ${MV.buffM}달 말빨·직무 공부 효율 +${Math.round(MV.buffK * 100)}%`); }
  if (k === "consult") {
    const c = Math.round(MV.consultCash[0] + u01(s, `cons|${s.t}`) * (MV.consultCash[1] - MV.consultCash[0]));
    s.cash -= c; addMoney(s, "exp", "이직 컨설팅", c);
    v.buff.consult = 1; L.push(`컨설팅 ${c}만 원 · 다음 면접 +${Math.round(MV.int.consult * 100)}%p`);
    if (SJ.isActive(s, "cs")) { L.push("남의 경력기술서는 그렇게 고쳐 주면서, 내 건 한 번도 안 봤다."); try { SJ.addInt(s, "cs", 1); } catch (e) {} } // move.json streak.consult needs
  }
  if (k === "resume") { v.buff.resume = 1; L.push("다음 경력기술서 업데이트 효과 두 배"); }
  const T = M().streak?.[k]; if (T) queue(s, sc(s, T, { onChoose: "mv_x" }));
  return L;
}
// core.js 가 부르는 배수(행동 효과)
export function studyMul(s, stat) { const b = s.co?.mv?.buff?.study; return b && b.until > s.t && b.stats.includes(stat) ? 1 + MV.buffK : 1; }
export function resumeMul(s) { const b = s.co?.mv?.buff; if (b?.resume) { delete b.resume; return 2; } return 1; }
// 판정 진행 중 한 줄(ui.js 회사 창)
export function statusLine(s) {
  const v = s.co?.mv, m = s.co?.move, left = movesLeft(s);
  if (m && m.why === "full") return `본잡 전환 · ${m.at > s.t ? "다음 달 말" : "이번 달 말"} 퇴사(인수인계 중)`;
  if (m?.to) return `${m.to.name} 합격 · ${m.at > s.t ? "다음 달 말" : "이번 달 말"} 퇴사(인수인계 중)`;
  if (v?.st === "doc") return `${v.to.name} 서류 심사 중`;
  if (v?.st === "int" || v?.st === "intWait") return `${v.to.name} 면접 ${v.t > s.t ? "다음 달" : "이번 달"}`;
  if (resting(s)) return `이직 쉬는 중 · ${v.rest - s.t}달 · 남은 이직 ${left}번`;
  const gn = working(s) ? "" : gapNote(s); // 12-13 공백이 길면 어디까지 갈 수 있는지
  if (!working(s) && left <= 0 && !rejobWhy(s)) return `남은 이직 0번 · ${s.co?.retired ? "희망퇴직" : "해고·권고사직"} 뒤 재취업은 열려 있어요${gn ? " · " + gn : ""}`;
  return [left < MV.max ? `남은 이직 ${left}번` : "", gn].filter(Boolean).join(" · ");
}
