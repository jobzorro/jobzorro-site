// 12-16 손님 장면(대표 "취미모임은 C, B가도록하자", 스위치 D.CLUB_GUEST_ON · 끄기 봇 CLUBGUEST=0 · 주소 -clubguestoff)
//   중심 줄기(saga.js)는 35~40세에 '주 투잡'을 하나 정하고 끝까지 간다. 취미 모임은 파티룸 2차 고비(42~45세)에 덤 칸으로만 시작되므로 줄기가 모임으로 정해질 수 없고,
//   모임 전용 라이벌·스승 글 14개(data/saga rival·mentor 의 job "club")가 새 판에서 한 번도 안 떴다(sim/qa/t_club1216e.mjs 가 센다). 그 글을 파티룸 줄기 사이에 '손님 장면'으로 섞는다.
//   파티룸 줄기(s.saga)는 읽기만 한다. 순서·보상·난수는 그대로다. 엔진 난수를 쓰지 않는다(판 씨앗 해시. 판정이 있는 선택만 보통 장면처럼).
//   차례 ORDER: 옥지선(R)과 육만석(M)이 번갈아, 사이에 채이루(K2) 한 번. 갈래에 맞는 글이 없는 막(스승 없이 가는 길 등)은 건너뛴다. 한 번 본 장면은 다시 안 나온다(모임을 접었다 다시 열어도).
//   때: 모임을 연 지 from 달 뒤부터, 남은 달 ÷ 남은 장면(gap 범위). 12월 · 장면이 둘 이상인 달 · 큰 장면이나 모임·줄기·2부 장면이 있는 달 · 파티룸 줄기 막 앞뒤 한 달은 비킨다.
//     late 달 넘게 밀리면 미뤄 둔 장면과 앞뒤 한 달은 안 본다(같은 달에 줄기·모임·2부 장면과 겹치지 않는 것은 끝까지 지킨다).
//   효과: 글에 붙은 eff 는 그대로. 손님 ±%(demand)는 모임에 없는 값이라 만족도와 회원으로 바꾼다. 글에 나온 회원 수가 실제와 맞게 MEM 표로 적는다.
// 저장 s.club.gs = { job, dn {열쇠: 본 달 | −1 건너뜀}, nx 다음에 낼 수 있는 달, lt 마지막 달, rv·rk·ms 사람, R·M·K 갈래 기록(saga.js 와 같은 꼴), xh 신인 장면 기록, e45 } · 없으면 '아직 안 봄'(t_oldsave STRIP club)
import * as D from "../defs.js";
import * as RD from "../round.js";
import * as SAGA from "../saga.js";
import * as CL from "./club.js";
import { G45 } from "../goal45.js";
import { CHAR, ensureRel, jo, log } from "../core.js";
import { hashStr } from "../rng.js";

export const CG = { from: 4, gap: [4, 8], wait: 3, end: 49.4, late: 5, busy: 2, kMin: 32 }; // 숫자 손잡이: 첫 장면까지 달 · 간격(달) · 빈 달을 기다리는 몫(간격에서 미리 뺀다) · 마지막 장면을 노리는 나이 · 밀림 한도(달) · 그달 장면이 이만큼이면 쉼 · 남은 달이 이보다 적으면 신인 장면은 뺀다
export const ORDER = ["R2", "M2", "R3", "M3", "K2", "R4", "M4", "M5", "R5", "M6"];
const RV = { id: "c159", n: "옥지선", shop: "목요저녁회", kind: "face", rx: null }, RK = { id: "c161", n: "채이루", shop: "이루의 주말번개" }, MS = { id: "c160", n: "육만석", age: "old", met: false, need: "late", pp: 1 };
// 글에 회원 수가 나오는 갈래: [회원, 만족도]. 없으면 demand 로 정한다
const MEM = { "club_R2|2": [-3, 0], "club_R3_suk|0": [-4, 4], "club_R3_suk|1|ng": [-5, 0], "club_R3_ally|1": [2, 2], "club_R4|0": [5, 2], "club_M3|0|ok": [2, 2], "club_M3|1": [0, 2] };
const hn = (x) => hashStr(String(x)) >>> 0, ageAt = (s, t) => (s.startAge || 27) + t / 12, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const ok = (s) => D.CLUB_GUEST_ON && !!s?.club && s.saga?.job !== "club"; // 줄기가 모임으로 정해진 판(예전 저장)은 줄기가 직접 낸다
const fresh = () => ({ job: "club", S: 1, dn: {}, rv: { ...RV }, rk: { ...RK }, ms: { ...MS }, R: { a: 1, br: null, h: [] }, M: { a: 1, br: null, h: [] }, K: { a: 1, br: null, h: [] }, xh: [], pl: {} });
export const view = (s) => (ok(s) && s.club.gs ? { ...s, saga: s.club.gs } : null); // 모임 보드의 '지나온 사람들' 카드(saga_ui.js)가 읽는다
const mine = (s) => CL.venueOf(s) === "mine";
// 줄기용으로 쓴 글을 덤 칸 모임 사정(내 파티룸에서 모임 · 시작한 지 얼마 안 됨)에 맞게 조금 고친다. 바꿀 글이 없으면 원래 글 그대로
const swaps = (s, G) => [
  ["{myShop} 회원들이 3년째 모이던 2층 공간에서 전화가 왔다.", mine(s) ? "내 파티룸은 목요일마다 예약이 찬다. 그런 날 {myShop} 정모는 역 앞 2층 공간에서 열었다. 그 2층에서 전화가 왔다." : "{myShop} 회원들이 늘 모이던 2층 공간에서 전화가 왔다."],
  ["방을 나눠 쓴 지 몇 해.", "방을 나눠 쓴 지도 한참."],
  ["정모 장소를 구하다 골목 끝", mine(s) ? "의자를 빌릴 곳을 찾다 골목 끝" : "정모 장소를 구하다 골목 끝"],
  ["장소 예약을 아무도 안 했다.", mine(s) ? "문을 열 사람을 아무도 안 정했다." : "장소 예약을 아무도 안 했다."],
  ["3년 동안 한 번도 안 빠진 이름 일곱 개.", "처음부터 한 번도 안 빠진 이름 일곱 개."],
  ["몇 해 전 첫째 주 목요일 칸에", "예전 첫째 주 목요일 칸에"],
  ...(G.dn.K2 >= 0 ? [[" 매주 주제를 바꿔 사람을 모으는 이십 대 모임장이다.", ""]] : []),
];
function edit(s, G, d) { let t = JSON.stringify(d); for (const [a, b] of swaps(s, G)) t = t.split(a).join(b); return JSON.parse(t); }
// 그 열쇠의 장면(맞는 글이 없으면 null)
export function scene(s, G, key) {
  let g = G;
  if (key === "K2") g = { ...G, rv: { ...G.rk, kind: "rookie", rx: null }, R: G.K };
  const sc = SAGA.guestScene(s, g, key === "K2" ? "R2" : key, (d) => edit(s, G, d)); if (!sc) return null;
  delete sc.yrk; sc.onChoose = "cl_gst"; sc.clg = key; return sc; // sg 는 남긴다(떠난 사람 장면을 버리는 core.js 규칙에서 장례 장면을 지킨다)
}
const left = (s, G) => ORDER.filter((k) => G.dn[k] == null && !((k[0] === "M" && k !== "M2" && k !== "M6") && G.M.br === "혼자"));
function gapOf(s, G) { const n = Math.max(1, left(s, G).length), mo = Math.max(0, (CG.end - ageAt(s, s.t)) * 12); return clamp(Math.floor(mo / n) - CG.wait, CG.gap[0], CG.gap[1]) + (hn(`${s.seed}|clg|${n}`) % 2); }
const strong = (x) => !!(x && (x.kind === "year" || x.kind === "perk" || x.kind === "wedding" || x.yrk || x.c40k || x.g45 || x.unl || x.mergeCine || x.once === "big" || x.pace === "keep" || /^(saga|c40|g45)/.test(x.onChoose || "")));
const own = (x) => !!(x && (/^(saga|s2g|cl_|g45)/.test(x.onChoose || "") || x.clUnlock || /^s2g_club/.test(x.id || "")));
// 달마다(core.js 달 마감, 그달 장면이 다 정해진 뒤 — club.js late)
export function month(s, notes, scenes) {
  if (!ok(s) || RD.isR1(s) || s.over || s.ended || !s.club.kind) return;
  const C = s.club; if (!C.gs) { if ((C.months || 0) < CG.from || C.members < CL.CL_BAL.thin) return; C.gs = fresh(); C.gs.nx = s.t; }
  const G = C.gs; if (s.cal === 12 || s.t < (G.nx || 0) || C.members < CL.CL_BAL.thin) return;
  const over = s.t - (G.nx || 0) >= CG.late, L = scenes || [], Q = (s.sceneLater || []).filter(Boolean);
  if (L.some(strong) || L.some(own) || Q.some(own) || L.length >= CG.busy + (over ? 1 : 0)) return;
  if (!over && Q.some(strong)) return;
  { const a1 = ageAt(s, s.t + 1); if (!s.g45 && a1 >= G45.age && a1 < G45.last) return; } // 45세 장면이 같은 달 마감에 들어온다
  const A = s.saga; if (!over && A?.pl && !A.off) for (const [k, t] of Object.entries(A.pl)) { const d = A.dn?.[k]; if (d === -1) continue; if (Math.abs((d ?? Math.max(t, s.t)) - s.t) <= 1 && (d != null || t - s.t <= 1)) return; } // 파티룸 줄기 막 앞뒤 한 달
  if (G.dn.K2 == null && (CG.end - ageAt(s, s.t)) * 12 < CG.kMin) G.dn.K2 = -1; // 늦게 시작한 판은 신인 장면을 뺀다
  for (const k of ORDER) {
    if (G.dn[k] != null) continue;
    if (k[0] === "R" && (s.rel?.[RV.id]?.lover || s.rel?.[RV.id]?.spouse)) { G.dn[k] = -1; continue; }
    const sc = scene(s, G, k); if (!sc) { G.dn[k] = -1; continue; }
    G.dn[k] = s.t; G.lt = s.t; meet(s, k); if (k === "M5" && G.M.br === "결별") SAGA.markGone(s, MS.id);
    G.nx = s.t + gapOf(s, G); scenes.push(sc); return;
  }
}
function meet(s, k) { const id = k === "K2" ? RK.id : k[0] === "R" ? RV.id : MS.id, L = k === "R5" ? [id, RK.id] : [id]; for (const x of L) if (CHAR[x]) { if (s.cast && !s.cast.includes(x)) s.cast.push(x); const q = ensureRel(s, x); if (x !== MS.id) q.rival = true; } }
// 고르기(club.js choose.cl_gst)
export function choose(s, r, i, okv, sc) {
  const C = s.club, G = C?.gs, key = sc?.clg; if (!G || !key) return [];
  const st = key[0], act = +key.slice(1), P = SAGA.pickOf(sc, i, okv), X = P.x || {}, out = [], T = st === "K" ? G.K : G[st], who = st === "K" ? G.rk : st === "R" ? G.rv : G.ms;
  if (P.to) T.br = P.to; T.a = Math.max(T.a || 1, act);
  if (key === "M2" && T.br === "늦은제자" && CHAR[MS.id]) { const q = ensureRel(s, MS.id); if (!q.master) { q.master = true; q.masterT = s.t; } }
  if (key === "R5") T.win = P.win !== undefined && P.win !== null ? P.win : P.ok != null ? P.ok : i === 0;
  if (key === "M6") { if (P.pupil) T.pupil = true; if (P.grade) T.grade = P.grade; }
  if (st === "K") G.xh.push({ k: key, t: sc.title, at: s.t }); else T.h.push({ a: act, t: sc.title, br: T.br || null, at: s.t });
  if (X.rel && st !== "M" && CHAR[who.id]) { const q = ensureRel(s, who.id); q.aff = clamp((q.aff || 0) + Math.round(X.rel / 2), 0, 100); out.push(`${jo(who.n, "과", "와")}의 사이 ${X.rel > 0 ? "+" : "−"}${Math.abs(X.rel)}`); }
  if (X.maff && st === "M" && CHAR[MS.id]) { const q = ensureRel(s, MS.id); q.aff = clamp((q.aff || 0) + X.maff, 0, 100); if (q.gone == null) out.push(`${MS.n} 호감 ${X.maff > 0 ? "+" : "−"}${Math.abs(X.maff)}`); }
  if (C.kind) {
    const base = `${sc.sgId}|${i}`, d = clamp(+X.demand || 0, -5, 5), [m, v] = MEM[`${base}|${okv ? "ok" : "ng"}`] || MEM[base] || [d >= 3 ? 1 : 0, d];
    if (v) { C.sat = clamp(C.sat + v, 0, 100); out.push(`만족도 ${v > 0 ? "+" : "−"}${Math.abs(v)}`); }
    if (m) { const b = C.members, cap = Math.max(CL.capOf(s), b); C.members = m > 0 ? Math.min(cap, b + m) : Math.max(Math.min(b, CL.CL_BAL.thin), b + m); C.peak = Math.max(C.peak || 0, C.members); if (C.members !== b) out.push(`모임 회원 ${C.members > b ? "+" : "−"}${Math.abs(C.members - b)}명`); else if (m > 0) out.push("정원이 차서 새 회원은 대기 명단에 올렸다"); }
  }
  if (P.to) out.push(`${who.n} · ${SAGA.brShow(P.to)}`);
  if (key === "M6" && P.pupil) out.push("첫 제자가 생겼다");
  log(s, `취미 모임: ${sc.title}`, "people");
  return out;
}
export const botPick = (s, sc) => hn(`${s.seed}|clgb|${sc?.clg}`) % (sc?.choices?.length || 1);
// 시험 주소 #auto18-club-clg_<R2·M2·R3…·K2·M6>[_갈래(saga BR_CODE: suk·ally·far·late·solo·heir·indep·brk)]
export function demo(s, code) {
  if (!D.CLUB_GUEST_ON) return null; const [k0, b] = String(code).split("_"), key = k0.toUpperCase(); if (!ORDER.includes(key) || !s.club?.kind) return null;
  const G = (s.club.gs = fresh()); const st = key[0], act = +key.slice(1); s.club.members = Math.max(s.club.members, 14);
  const DEF = { R3: "숙적", R4: "숙적", R5: "동업", M3: "늦은제자", M4: "계승", M5: "계승", M6: "계승" }, br = SAGA.BR_CODE[b] || DEF[key] || null;
  if (st !== "K") { G[st].br = br; if (act > 2) G[st].h.push({ a: 2, t: st === "R" ? "목요일 저녁의 주인" : "골목사랑방", br, at: s.t - 12 }); }
  for (const x of ORDER) { if (x === key) break; G.dn[x] = s.t - 6; } G.dn[key] = s.t; G.nx = s.t + 6; meet(s, key); return scene(s, G, key);
}
