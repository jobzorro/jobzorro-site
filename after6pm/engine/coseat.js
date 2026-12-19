// 12-08 긴 판 재미 v2 묶음 D(대표 승인 추천 A안, 스위치 D.LGD_ON): 40대 회사 '자리' 사건 · 두 번째 재취업부터 다른 글
//   자리(seat): 재직 중 · 임원 아님 · 승진이 24달 넘게 멈춤(co.yrsRank ≥ 2) · 지금 회사에 1년 넘게 다님 → 판마다 종류별 한 번
//     lead 팀장 보직(38세+, 과장~부장) · tf TF 차출(37세+, 대리~부장) · dispatch 계열사 파견(39세+, 과장~부장, 대기업·금융권·중견) · junior 후배가 상사로(37세+, 과장~부장)
//     고른 쪽에 따라 몇 달 뒤 뒷장면 하나(lead yes·no · tf yes·half · dispatch yes · junior ok·cv). 회사를 옮기거나 나오면 뒷장면은 버린다.
//   12-08 더하기(승진 정체 없이 40대 과장~부장): shrink 인력 재배치(40+) · office 기획실 차출(41+) · lecturer 사내 강사(40+) · judge 승진 심사 위원(44+, 차장~부장) · trip 해외 출장(41+, 대기업·금융·중견) · escort 임원 수행(43+, 차장~부장) · survey 조직 진단 인터뷰(42+). 40세부터 뜰 몫 0.8 · 사이 3~5달 · 7종은 24달 넘게 떨어져 두 번까지
//   사내 공모(post): 이직 두 번을 다 쓴 재직자(38세+, 대리~부장) · 18달 간격 · 판에 세 번까지. 붙으면(판정) 반년 뒤 뒷장면.
//   직급(co.rank)은 바꾸지 않는다(팀장 '보직'은 직책). 승진 규칙과 겹치지 않게 승진 점수·직급 연차도 건드리지 않는다. 돈은 작게: 보직·파견 수당 월급 +2~3%(판 합계 6%까지), 팀원 점심값.
//   달마다 한 번 · 12월(연말 결산 달)·45세 목표 달·그달 큰 장면(40대 달력·줄기·특전·화보·꼭 볼 장면)·회사 장면(회사 사건·면담·이직·첫 출근)이 있는 달은 비킨다.
//   난수: 엔진 난수(s.rs)는 안 쓴다(판 씨앗·달 해시) → 끈 판과 켠 판의 회사·투잡 난수 차례가 같다. 판정 선택지는 고를 때 엔진이 굴린다.
//   글: data/coseat.json(→ gen COSEAT). 두 번째 재취업부터의 합격·첫 출근·명예퇴직·권고사직 글은 move.js · coteam.js · hard40.js 가 여기 함수로 꺼낸다.
// 12-08 QA(자리 2차): 뒷장면은 갈래마다 본 벌을 적어(fs) 한 판에 같은 글을 두 번 안 낸다 · 남은 벌이 없으면 뒷장면 없음. 호감 칩 이름은 bossN(팀장 보직 중이면 본부장, 아니면 팀장 — 회사 화면과 같음). 임원 승진·대기발령·사내 공모로 팀을 옮기면 팀장 보직·수당 끝(dropLead). 임원 수행·사내 강사·기획실·심사 위원은 스타트업 없음 · 기획실은 지방 근무 중 없음. 그달 헤드헌터 공고(co_headhunter)가 있으면 비킨다
// 저장: s.seat = { k{종류: 띄운 달}, fs{"종류|갈래": [본 뒷장면 벌]}, fu[{k, a 고른 갈래, at 뜰 달, cid 회사, vi 벌}], nx 다음 자리 사건을 낼 수 있는 달, pn 사내 공모 횟수, pt 마지막 공모 달, pay 붙인 수당 합(배수), lead 팀장 보직을 맡은 달, team 공모로 옮긴 횟수 }
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as RD from "./round.js";
import * as MVJ from "./move.js";
import { G45 } from "./goal45.js";
import { hashStr } from "./rng.js";
import { on as lvOn } from "./leave.js"; // 12-19 육아휴직 중엔 보직·사내 공모 제안이 없다
import * as IT from "./items.js"; // 12-14 팀장 보직을 맡으면 기념품 '팀장 명패'

export const SEAT = {
  stall: 2, newM: 12, p: 0.3, gap: [8, 13], toAge: 49.5, // 승진 정체(직급 연차, 12월마다 +1) · 새 회사 첫 1년은 쉼 · 조건이 맞는 달에 뜰 몫 · 자리 사건 사이 달 · 이 나이부터 안 띄움
  age: { lead: 38, tf: 37, dispatch: 39, junior: 37, post: 38, shrink: 40, office: 41, lecturer: 40, judge: 44, trip: 41, escort: 43, survey: 42 }, // 12-08 측정 뒤: TF·사내 공모가 30대에 절반 넘게 몰려 37·38세로 올림
  rank: { lead: [2, 4], tf: [1, 4], dispatch: [2, 4], junior: [2, 4], post: [1, 4], shrink: [2, 4], office: [2, 4], lecturer: [2, 4], judge: [3, 4], trip: [2, 4], escort: [3, 4], survey: [2, 4] }, // 직급 번호(D.RANKS): 1 대리 · 2 과장 · 3 차장 · 4 부장
  fu: { lead: [8, 12], tf: [5, 7], dispatch: [20, 24], junior: [5, 8], post: [6, 9], shrink: [6, 9], office: [6, 10], lecturer: [10, 14], judge: [8, 12], trip: [4, 6], escort: [6, 9], survey: [5, 8] }, // 뒷장면까지 달
  // 12-08 40대 회사 장면 더하기(대표 지시): 승진이 멈추지 않아도 40대 과장~부장이면 뜨는 7종. 40세부터는 사이 달·뜰 몫을 당긴다
  k2: ["shrink", "office", "lecturer", "judge", "trip", "escort", "survey"], age40: 40, p40: 0.8, gap40: [3, 5], k2max: 2, k2gap: 24, // 7종은 판에 두 번까지(24달 넘게 떨어져서, 두 번째는 다른 벌)
  noStartup: ["escort", "lecturer", "office", "judge"], // 12-08 QA: 스타트업이면 없음
  dispatchTypes: ["big", "fin", "mid"], postMax: 3, postGap: 18, postW: 1.5, payCap: 0.06,
};
const T = () => GEN.COSEAT || {};
export const ON = () => !!D.LGD_ON;
const hn = (x) => hashStr(String(x)) >>> 0;
const u01 = (s, tag) => (hn(`${s.seed}|seat|${tag}`) % 10007) / 10007;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const out = (s) => !!(s.co?.quit || s.co?.fired);
const cidOf = (s) => s.co?.cid || "first";
const st = (s) => { const o = (s.seat = s.seat && typeof s.seat === "object" ? s.seat : {}); o.k = o.k && typeof o.k === "object" ? o.k : {}; o.fu = Array.isArray(o.fu) ? o.fu : []; return o; };
const rkN = (s) => D.RANKS[s.co?.rank]?.n || "과장";
const exec = (s) => !!D.RANKS[s.co?.rank]?.exec;
// 12-08 QA: co.boss(호감) 이름. 내가 팀장 보직 중이면 윗선은 본부장 — 회사 화면(ui.js)·결과 칩·회식 줄이 같은 이름을 쓴다
export const bossN = (s) => (ON() && s?.seat?.lead != null && !out(s) ? "본부장" : "팀장");
// 12-08 QA: 팀장 보직·보직 수당을 끝낸다(임원 승진 · 대기발령 · 사내 공모로 팀 이동). 끝낸 게 있으면 true
export function dropLead(s) { let d = false; if (s?.co?.seatPay?.lead) { delete s.co.seatPay.lead; d = true; } if (s?.seat?.lead != null) { delete s.seat.lead; d = true; } if (Array.isArray(s?.seat?.fu)) s.seat.fu = s.seat.fu.filter((f) => f.k !== "lead"); return d; }
// 따옴표 말에 꼬리표가 없으면 바탕 글({지문}) — 대화창이 본부장·인사팀장 말을 엉뚱한 인물 말풍선으로 그리지 않게. 내 말은 글에 {나}"…"
const nar = (t) => String(t || "").replace(/(\{[^{}]+\})?("[^"\n]*"|“[^”\n]*”)/g, (m, tag, q) => (tag ? m : "{지문}" + q));
function fillT(s, t, V) { let x = String(t ?? ""); for (const [k, v] of Object.entries(V)) if (v != null) x = x.split("{" + k + "}").join(String(v)); return x; }
const effM = (s, e) => { if (!e) return {}; const o = { ...e }; if (typeof o.cash === "number") o.cash = Math.round(o.cash * (s.pi || 1)); if (o.stat) o.stat = { ...o.stat }; return o; };

// 그달 큰 장면(꼭 보는 것)·회사 장면이 있으면 비킨다(s2goal.js hard 와 같은 꼴 + 회사)
const hard = (x) => !!(x && (x.kind === "year" || x.kind === "perk" || x.kind === "wedding" || x.yrk || x.c40k || x.g45 || x.unl || x.mergeCine || x.once === "big" || x.pace === "keep" || /^(saga|c40|g45)/.test(x.onChoose || "")));
const coBusy = (x) => !!(x && (/^(co_ev|co_seat|h40|ct_first|ct_greet|mv_|rejob_offer|al_bye|al_boss|al_party|al_early)/.test(x.onChoose || "") || x.id === "co_headhunter")); // 12-08 QA: 생활 장면 헤드헌터 공고는 열 때 mv_hhpost 가 된다(core.openScene)

// ───────── 달마다(core.js endMonth, 2부 목표 바로 뒤) ─────────
export function month(s, notes, scenes) {
  if (!ON() || !s?.co || s.over || s.ended || RD.isR1(s) || s.cal === 12) return;
  const S0 = s.seat; if (S0?.fu?.length) S0.fu = S0.fu.filter((f) => f.cid === cidOf(s) && !out(s)); // 회사를 옮기거나 나오면 뒷장면은 버린다
  if (out(s) || s.co.move || MVJ.busy(s)) return;
  if ((s.co.waitPost ?? -1) > s.t) return; // 12-08 QA: 대기발령 중에는 없음
  if (lvOn(s)) return; // 12-19 육아휴직 중에는 없음
  { const dp = s.co.seatPay; if (dp?.dispatch && s.t - (s.seat?.k?.dispatch ?? s.t) > 30) delete dp.dispatch; } // 파견 뒷장면을 못 봐도 30달 넘으면 파견 수당은 끝
  const age = s.age ?? 27; if (age >= SEAT.toAge) return;
  { const a1 = (s.startAge ?? 27) + (s.t + 1) / 12; if (!s.g45 && a1 >= G45.age && a1 < G45.last) return; } // 45세 '마지막 5년' 장면이 이달 마감에 들어온다
  const L = [...(scenes || []), ...(s.sceneLater || []).filter((x) => x && (x.pace === "keep" || s.t - (x._lt ?? s.t) <= 3))].filter(Boolean);
  if (L.some(hard) || (scenes || []).some(coBusy) || (s.sceneLater || []).some((x) => coBusy(x) || hard(x))) return; // 12-08 QA: 미뤄 둔 회사 사건·큰 장면이 있어도 비킨다
  const S = st(s);
  // 뒷장면
  const f = S.fu.filter((x) => s.t >= x.at).sort((a, b) => a.at - b.at)[0];
  if (f) { S.fu = S.fu.filter((x) => x !== f); const sc = fuScene(s, f); if (sc) { scenes.push(sc); S.nx = Math.max(S.nx ?? 0, s.t + 3); if (f.k === "dispatch" && s.co.seatPay?.dispatch) { delete s.co.seatPay.dispatch; notes?.push?.("본사 복귀 · 파견 수당 끝"); } return; } }
  if (s.t < (S.nx ?? 0) || s.t - (s.co.newT ?? -99) < SEAT.newM) return;
  const C = cands(s, S, age); if (!C.length) return;
  const a40 = age >= SEAT.age40, G = a40 ? SEAT.gap40 : SEAT.gap;
  if (u01(s, `p|${s.t}`) >= (a40 ? SEAT.p40 : SEAT.p)) return;
  const tot = C.reduce((a, x) => a + x[1], 0); let x = u01(s, `k|${s.t}`) * tot, k = C[C.length - 1][0];
  for (const [kk, w] of C) { x -= w; if (x <= 0) { k = kk; break; } }
  const sc = offerScene(s, S, k); if (!sc) return;
  scenes.push(sc);
  S.nx = s.t + G[0] + (hn(`${s.seed}|seat|gap|${s.t}`) % (G[1] - G[0] + 1));
}
const stall = (s) => (s.co.yrsRank || 0) >= SEAT.stall;
const rkIn = (s, k) => { const r = s.co.rank || 0, R = SEAT.rank[k]; return r >= R[0] && r <= R[1] && !exec(s); };
export function cands(s, S = st(s), age = s.age ?? 27) {
  const L = [];
  for (const k of ["lead", "tf", "dispatch", "junior", ...SEAT.k2]) {
    const k2 = SEAT.k2.includes(k), again = k2 && S.k[k] != null && (S.kn?.[k] || 1) < Math.min(SEAT.k2max, (T().seat?.[k]?.v || []).length) && s.t - S.k[k] >= SEAT.k2gap;
    if ((S.k[k] != null && !again) || age < SEAT.age[k] || !rkIn(s, k) || (!k2 && !stall(s)) || !(T().seat?.[k]?.v || []).length) continue;
    if ((k === "dispatch" || k === "trip") && (!SEAT.dispatchTypes.includes(s.co.type) || (s.co.remote || 0) > 0)) continue; // 파견·해외 출장은 대기업·금융권·중견, 원격 근무 중이면 없음
    if (SEAT.noStartup.includes(k) && s.co.type === "startup") continue; // 12-08 QA: 상무 수행·인재개발팀 강의·19층 기획실·승진 심사 위원회는 스타트업에 없다
    if (k === "office" && (s.co.remote || 0) > 0) continue; // 12-08 QA: 지방 근무 중엔 본사 기획실 차출 없음
    if (k === "junior" && (s.h40?.juniorT != null || S.lead != null)) continue; // 하드 모드 '후배가 팀장이 됐다'를 이미 봤거나 내가 팀장이면 없음
    if (k === "lead" && S.k.junior != null) continue;
    L.push([k, 1]);
  }
  // 사내 공모: 이직 두 번을 다 쓴 재직자
  const P = T().post || [];
  if (MVJ.movesLeft(s) <= 0 && age >= SEAT.age.post && rkIn(s, "post") && (S.pn || 0) < Math.min(SEAT.postMax, P.length) && s.t - (S.pt ?? -99) >= SEAT.postGap) L.push(["post", SEAT.postW]);
  return L;
}

// ───────── 장면 만들기 ─────────
function mk(s, v, o) {
  const V = { rk: rkN(s), co: s.co?.name || "회사", yrs: Math.max(1, Math.round(s.co?.years || 1)) };
  const F = (t) => fillT(s, t, V), N = (t) => nar(F(t));
  const ch = (v.choices || []).map((c) => (c.check
    ? { t: F(c.t), check: c.check, ok: { text: N(c.ok?.text), eff: effM(s, c.ok?.eff) }, ng: { text: N(c.ng?.text), eff: effM(s, c.ng?.eff) } }
    : { t: F(c.t), eff: effM(s, c.eff), text: N(c.text), ...(c.key ? { key: c.key } : {}), ...(c.eff?.cash < 0 ? { cost: -Math.round(c.eff.cash * (s.pi || 1)) } : {}) }));
  if (!ch.length) return null;
  return { kind: "event", tag: o.k === "post" ? "회사 · 사내 공모" : "회사", title: F(v.title), text: N(v.text), bg: "office", onChoose: "co_seat", seat: { k: o.k, ph: o.ph, vi: o.vi, a: o.a || null }, cid: cidOf(s), emp: true, noLead: true, now: true /* 12-08 QA: 붐비지 않는 달을 골라 냈으니 그달에 바로(미뤄 두면 다른 회사 사건과 같은 달에 겹친다) */, pace: o.pace || "keep", stem: "co", choices: ch };
}
function offerScene(s, S, k) {
  if (k === "post") {
    const P = T().post || []; if (!P.length) return null;
    const vi = ((S.pn || 0) + hn(`${s.seed}|seat|post`)) % P.length;
    S.pn = (S.pn || 0) + 1; S.pt = s.t; S.k.post = s.t;
    return mk(s, P[vi], { k, ph: "v", vi });
  }
  const V = T().seat?.[k]?.v || []; if (!V.length) return null;
  const n0 = S.k[k] != null ? S.kn?.[k] || 1 : 0, vi = (hn(`${s.seed}|seat|${k}`) + n0) % V.length; // 두 번째는 다른 벌
  S.k[k] = s.t; if (SEAT.k2.includes(k)) (S.kn = S.kn || {})[k] = n0 + 1;
  if (k === "junior") (s.h40 = s.h40 || {}).juniorT = s.t; // 하드 모드 '후배가 팀장이 됐다'와 한 판에 겹치지 않게(hard40.js juniorOk)
  return mk(s, V[vi], { k, ph: "v", vi });
}
const fuPool = (k, a) => (k === "post" ? T().postAfter : T().seat?.[k]?.[a]) || [];
// 12-08 QA: 갈래마다 이미 본(또는 기다리는) 뒷장면 벌 — 같은 글이 한 판에 두 번 나오지 않게
const fuSeen = (S, k, a) => new Set([...((S.fs || {})[k + "|" + a] || []), ...S.fu.filter((f) => f.k === k && f.a === a && f.vi != null).map((f) => f.vi)]);
const fuMark = (S, k, a, vi) => { const F = (S.fs = S.fs && typeof S.fs === "object" ? S.fs : {}), key = k + "|" + a; F[key] = [...new Set([...(F[key] || []), vi])]; };
function fuScene(s, f) {
  const P = fuPool(f.k, f.a); if (!P.length) return null;
  const vi = f.vi ?? hn(`${s.seed}|seat|fu|${f.k}|${f.a}`) % P.length;
  fuMark(st(s), f.k, f.a, vi % P.length);
  return mk(s, P[vi % P.length], { k: f.k, ph: "fu", vi: vi % P.length, a: f.a, pace: "soft" });
}
const dataOf = (o) => (o.ph === "fu" ? fuPool(o.k, o.a)[o.vi] : o.k === "post" ? (T().post || [])[o.vi] : T().seat?.[o.k]?.v?.[o.vi]);

// ───────── 고른 뒤(core.js SCENE_FN.co_seat) ─────────
export function choose(s, r, i, okv, sc) {
  const o = sc?.seat, L = []; if (!o || !s.co) return L;
  if (out(s) || (sc.cid && sc.cid !== cidOf(s))) return L;
  const v = dataOf(o), c = v?.choices?.[i]; if (!c) return L;
  const p = c.check ? (okv ? c.ok : c.ng) || {} : c, x = { ...(c.x || {}), ...(p.x || {}) }, co = s.co, S = st(s);
  if (x.perf) { co.perf = clamp((co.perf || 0) + x.perf, 0, 100); L.push(`회사 성과 ${x.perf > 0 ? "+" : ""}${x.perf}`); }
  if (x.pay) { const kk = o.k === "dispatch" ? "dispatch" : "lead", SP = (co.seatPay = co.seatPay && typeof co.seatPay === "object" ? co.seatPay : {}), now = Object.values(SP).reduce((a, v) => a + (+v || 0), 0); const d = Math.min(x.pay, Math.max(0, SEAT.payCap - now)); if (d > 0) { SP[kk] = +((SP[kk] || 0) + d).toFixed(4); S.pay = +((S.pay || 0) + d).toFixed(4); /* 12-08 QA: 수당은 co.seatPay 따로 칸(월급 계산에서 곱함) · 회사를 옮기면(coteam.switchCo)·파견 복귀 뒤 0 */ L.push(`월급 +${Math.round(d * 100)}%${o.k === "lead" ? " (보직 수당)" : o.k === "dispatch" ? " (파견 수당)" : ""}`); } }
  if (x.up) { const nowLead = o.ph === "v" && o.k === "lead" && c.key === "yes"; co.boss = clamp((co.boss || 0) + x.up, 0, 100); L.push(`${nowLead ? "본부장" : bossN(s)} 호감 ${x.up > 0 ? "+" : ""}${x.up}`); } // 12-08 QA(자리 2차): 칩 이름 = 회사 화면 이름(팀장 보직 중·이번에 맡으면 본부장, 아니면 팀장). 임원 이야기는 글로만
  if (x.resume) { co.resume = clamp((co.resume || 0) + x.resume, 0, 100); L.push("경력기술서 손봄 · 헤드헌터 제안 +"); }
  if (x.team) { co.boss = Math.max(co.boss || 0, 55); co.perf = Math.max(co.perf || 0, 50); S.team = (S.team || 0) + 1; L.push("새 팀으로 옮겼다 · 직급·연봉은 그대로"); if (dropLead(s)) L.push("팀장 보직·보직 수당 끝"); } // 12-08 QA: 팀을 옮기면 옛 팀 팀장 보직은 끝
  if (o.ph === "v") {
    const a = o.k === "post" ? (c.check && okv ? "ok" : null) : c.key || null;
    if (o.k === "lead" && a === "yes") { S.lead = s.t; L.push("팀장 보직 · 직급은 그대로"); if (!IT.has(s, "m_plate")) { const g = IT.grant(s, "m_plate", "ms"); if (g.line) L.push(g.line); } }
    const P = a ? fuPool(o.k, a) : [];
    const seen = P.length ? fuSeen(S, o.k, a) : null, free = P.map((_, j) => j).filter((j) => !seen?.has(j)); // 남은 벌이 없으면 뒷장면 없음
    if (free.length) { const R = SEAT.fu[o.k], vi = free[hn(`${s.seed}|seat|fv|${o.k}|${a}|${s.t}`) % free.length]; S.fu.push({ k: o.k, a, at: s.t + R[0] + (hn(`${s.seed}|seat|fu|${o.k}|${s.t}`) % (R[1] - R[0] + 1)), cid: cidOf(s), vi }); fuMark(S, o.k, a, vi); }
  }
  return L;
}

// ───────── 두 번째 재취업부터 다른 글(move.js · coteam.js · hard40.js 가 부른다) ─────────
// 지난 재취업 횟수(회사 이력 s.cos.hist 의 why "rejob")
export const rejobN = (s) => (s?.cos?.hist || []).filter((h) => h && h.why === "rejob").length;
const rot = (s, key, L, n) => (L?.length ? L[(n + hn(`${s.seed}|seat|rj|${key}`)) % L.length] : null);
// 재취업 합격 장면 틀(move.json pass 꼴). 이번이 두 번째 재취업 이상일 때만, 아니면 null
export function passAlt(s) { if (!ON() || !out(s)) return null; const n = rejobN(s); return rot(s, "pass", T().rejob?.pass, Math.max(0, n - 1)); } // 12-13 첫 재취업부터(전에는 사원증·인수인계가 나오는 이직 글이었다)
// 새 회사 첫 출근 글 머리줄(이번 전환이 두 번째 재취업 이상일 때). coteam.switchCo 가 hist 에 이번 줄을 넣은 뒤 부른다
export function firstLead(s, why) { if (!ON() || why !== "rejob") return ""; const n = rejobN(s); if (n < 2) return ""; return rot(s, "first", T().rejob?.first, n - 2) || ""; }
// 명예퇴직 권유 · 권고사직 글(재취업한 회사에서). 없으면 null(원래 글)
// 12-08 QA: '처음이 아니다'·'두 번째 권고사직' 글은 실제로 받은 적이 있을 때만(early2·lay2). 받은 기록 s.seat.eC(명예퇴직 권유를 받은 회사들)·lN(권고사직 수)
export function earlyAlt(s, m) {
  if (!ON() || !s?.co) return null; const S = st(s), cid = cidOf(s), prev = (S.eC || []).some((c) => c !== cid);
  S.eC = [...new Set([...(S.eC || []), cid])].slice(-6);
  if (rejobN(s) < 1) return null; const R = T().rejob || {}, mo = Math.max(1, s.t - (s.co?.newT ?? s.t));
  let L = [...(prev ? R.early2 || [] : []), ...(R.early || [])]; if (mo > 24) L = L.filter((t) => !t.includes("{mo}")); if (!L.length) return null;
  const H = (s.h40 = s.h40 || {}), n = (H.n_early2 = (H.n_early2 || 0) + 1);
  return rot(s, "early", L, n - 1).replace("{mo}", mo).replace("{m}", m);
}
export function layAlt(s, b) {
  if (!ON() || !s?.co) return null; const S = st(s), prev = (S.lN || 0) >= 1; S.lN = (S.lN || 0) + 1;
  if (rejobN(s) < 1) return null; const R = T().rejob || {}, L = [...(prev ? R.lay2 || [] : []), ...(R.lay || [])]; if (!L.length) return null;
  const H = (s.h40 = s.h40 || {}), n = (H.n_lay2 = (H.n_lay2 || 0) + 1);
  return rot(s, "lay", L, n - 1).replace("{b}", b);
}

// ───────── 시험(#auto…-seat_<lead|tf|dispatch|junior|post>[_<yes|no|half|ok|cv>]) ─────────
// 갈래를 붙이면 그 뒷장면, 없으면 제안 장면. 저장 칸은 그대로 둔다(post 는 횟수만 되돌림)
export function demo(s, key) {
  const [k, a] = String(key || "").split("_");
  const keep = JSON.stringify(s.seat || null), keepH = JSON.stringify(s.h40 || null);
  try {
    if (a) { const m = /^([a-z]+)(\d)?$/.exec(a) || [], aa = m[1] || a, j = Math.max(0, (+m[2] || 1) - 1), P = fuPool(k, aa); return P.length ? mk(s, P[j % P.length], { k, ph: "fu", vi: j % P.length, a: aa, pace: "keep" }) : null; } // 끝에 2 = 두 번째 벌
    return offerScene(s, st(s), k);
  } finally { s.seat = JSON.parse(keep); if (s.seat === null) delete s.seat; s.h40 = JSON.parse(keepH); if (s.h40 === null) delete s.h40; }
}
