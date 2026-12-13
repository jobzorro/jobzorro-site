// 12-08 긴 판 재미 v2 묶음 A-1 '40대 달력 촘촘히'(대표 "좋아 추천대로 진행")
//   40~49세(14~23년 차) 해마다 '정해진 큰일' 하나 + 반기마다 작은 일 하나. 있는 장치(하드 모드 물결 · 옛 동료 · 단골 장부 · 히든 길 · 45세 목표)에 잇는다.
//   이어 간 판·2회차(1회차 첫 3년 제외) · 연말 결산 달(12월)은 거른다 · 한 달에 하나만 넣는다 · 그달 있는 장치 달력(yrcal.js)이 장면을 넣었으면 다음 달로.
//   큰일 = pace keep(미뤄도 꼭 본다) · 작은 일 = pace soft(붐비면 미루다 석 달 지나면 버린다). 둘 다 yrk(연차, 흐름 계측의 '달력').
//   글은 data/longgame.json 의 cal40(→ gen LONGGAME). 판 씨앗 해시로 고른다(엔진 난수 s.rs 는 안 쓴다). 같은 글은 한 판에 두 번 안 나온다(벌마다 한 번).
// 큰일 차례(연차: 나이)
//   14: 40 경력 면담(재직) · 옛 동기 단톡방(퇴사)      15: 41 옛 동료·헤드헌터의 "우리 쪽 자리 하나 있는데"
//   16: 42 단골 장부 10년(주인이 가게를 넘길지)         17: 43 하드 모드 두 번째 물결(재직) · 옛 회사 소식(퇴사)
//   18: 44 히든 길 낌새 → 실제 제안(조건 공개) · 없으면 투잡 협업 제안
//   19: 45 마지막 5년 목표 고르기(goal45.js 가 맡는다)
//   20: 46 /* 46세 아이 사춘기: 가족 개편에서 채움 */ 아이 있는 판은 자리만 비운다(kidslot) · 아이 없는 판은 히든 길·투잡 제안 두 번째 벌
//   21: 47 세 번째 물결(재직) · 옛 회사 세 번째 겨울(퇴사)   22: 48 퇴임식 연습
//   23: 49 마지막 결산 예고(첫 반기 작은 칸) + 45세에 고른 목표별 마지막 승부(큰일)
// 저장 s.c40 = { b: {연차: 큰일 코드}, h: {"연차a|b": 작은 일 종류}, n: {"종류": 쓴 횟수} }
//   큰일 코드: h40a · offer · shop · wave2 · hint · g45 · kidslot · wave3 · retire · last · none(넣을 것이 없었음) · saga(12-08 중심 줄기 막이 차지, b["d연차"] 1 = 그해 큰일이 반기 칸으로 내려가 대기 · 2 = 처리함, 작은 칸 기록은 "big:코드")
import * as GEN from "../gen/data.js";
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, won, fireInfo } from "./core.js";
import * as RD from "./round.js";
import * as D from "./defs.js";
import * as CT from "./coteam.js";
import * as MVJ from "./move.js";
import * as AL from "./alum.js";
import * as PL from "./place.js";
import * as HD from "./hidden.js";
import * as H2 from "./hidden2.js";
import * as G45 from "./goal45.js";
import * as SAGA from "./saga.js"; // 12-08 중심 줄기: 줄기 막이 든 해는 큰일 칸을 줄기가 먼저 차지하고, 40대 달력 큰일은 반기 작은 칸으로 내려간다
import { hashStr } from "./rng.js";

export const C40 = { y0: 14, y1: 23, bigAt: [1, 3], halfA: [4, 6], halfB: [7, 10] }; // 연차 범위 · 큰일은 그해 2~4번째 달 마감 · 작은 일 첫 반기 5~7번째 · 둘째 반기 8~11번째
const T = () => GEN.LONGGAME?.cal40 || {};
const YR = (t) => Math.floor(t / 12) + 1;
const hn = (str) => hashStr(String(str)) >>> 0;
const out = (s) => !!(s.co?.quit || s.co?.fired);
const st = (s) => { const c = (s.c40 = s.c40 && typeof s.c40 === "object" ? s.c40 : {}); c.b = c.b || {}; c.h = c.h || {}; c.n = c.n || {}; return c; };
const JN = (j) => D.SIDEJOBS[j]?.n || j;
const OWN_K = ["pub", "cafe", "gym", "realty"]; // 주인이 가게를 넘길 수 있는 단골 장소(오피스 상권 헤드헌터 · 대학 동기는 가게 주인이 아니다)
const OWNER = { pub: "x12", gym: "x13", cafe: "x11", realty: "x07" };
const TENY = 120; // 12-08 QA: '단골 10년' 글은 처음 단골 장부에 오른 달(reg.<장소>.gt[1])부터 실제 120달이 지난 곳만
const tenYr = (s, k) => { const R = s.reg?.[k]; const t0 = R?.gt?.[1]; return t0 != null && s.t - t0 >= TENY; };
// 같은 묶음에서 이번에 쓸 벌: 판마다 첫 벌을 해시로 정하고, 쓸 때마다 다음 벌
function vPick(s, key, L) { if (!L?.length) return null; const C = st(s), n = C.n["v:" + key] || 0; if (n >= L.length) return null; return { v: L[(n + hn(`${s.seed}|c40|${key}`)) % L.length], use: () => { C.n["v:" + key] = n + 1; } }; }

// ───────── 달마다(core.js endMonth, 있는 장치 달력 바로 뒤) ─────────
export function month(s, notes, scenes) {
  if (!s || RD.isR1(s) || s.over || s.ended || !s.sj || s.cal === 12) return;
  const y = YR(s.t), mi = s.t % 12; if (y < C40.y0 || y > C40.y1) return;
  if ((scenes || []).some((x) => x && x.yrk)) return; // 그달 있는 장치 달력이 장면을 넣었으면 다음 달로(한 달에 하나)
  const C = st(s);
  // 큰일
  if (C.b[y] === undefined) {
    const at = C40.bigAt[0] + (hn(`${s.seed}|c40b|${y}`) % (C40.bigAt[1] - C40.bigAt[0] + 1));
    if (mi >= at && y !== 19 && SAGA.bigYear(s, y)) { C.b[y] = "saga"; C.b["d" + y] = 1; } // 12-08 줄기 막 해: 큰일 칸 = 줄기(d연차 1 = 내려간 큰일을 반기 칸에서 아직 안 띄움)
    else if (mi >= at) {
      let res = null; try { res = (BIG[y] || (() => "none"))(s, y); } catch (e) { console.warn("[40대 달력]", y, e); res = "none"; }
      if (typeof res === "string") C.b[y] = res; else { C.b[y] = res.code; scenes.push(res.sc); return; }
    }
  }
  // 작은 일(반기마다 하나)
  for (const [h, w] of [["a", C40.halfA], ["b", C40.halfB]]) {
    const k = y + h; if (C.h[k] !== undefined) continue;
    const at = w[0] + (hn(`${s.seed}|c40h|${k}`) % (w[1] - w[0] + 1));
    if (mi < at) continue;
    if (mi > w[1] + (h === "a" ? 0 : 1)) { C.h[k] = "late"; continue; } // 창이 지났다(큰일이 늦게 들어간 해)
    if (C.b["d" + y] === 1 && !(y === 23 && h === "a")) { // 12-08 줄기에 자리를 내준 그해 큰일을 반기 작은 칸에(pace soft)
      C.b["d" + y] = 2; let res = null; try { res = (BIG[y] || (() => "none"))(s, y); } catch (e) { console.warn("[40대 달력]", y, e); res = null; }
      if (res && typeof res === "object" && res.sc) { C.h[k] = "big:" + res.code; res.sc.pace = "soft"; scenes.push(res.sc); return; }
    }
    const sc = y === 23 && h === "a" ? closeScene(s, y) : smallScene(s, y);
    C.h[k] = sc ? sc.c40k : "none"; if (sc) { scenes.push(sc); return; }
  }
}

// ───────── 장면 만들기 ─────────
function fillT(s, t, V) {
  let x = CT.fill(s, String(t || ""), V);
  for (const [k, v] of Object.entries(V || {})) if (v != null) x = x.split("{" + k + "}").join(String(v));
  return x;
}
function mkScene(s, y, grp, v, o = {}) {
  const V = o.V || {}, G = T()[grp] || {};
  return { kind: "event", tag: o.tag || G.tag || "40대", title: fillT(s, v.title, V), text: fillT(s, v.text, V), bg: o.bg || G.bg || "street", onChoose: "c40", pace: o.pace || "keep", stem: o.stem || "etc", yrk: y,
    ...(o.who ? { who: o.who, expr: "smile" } : o.spk || v.spk ? { spk: o.spk || v.spk } : {}), c40k: o.k || grp, c40to: o.to || null, c40pk: o.pk || null, c40rv: o.rv || null,
    choices: (v.choices || []).map((c) => ({ t: fillT(s, c.t, V), eff: { ...(c.eff || {}) }, text: fillT(s, c.text, V), ...(c.key ? { key: c.key } : {}) })) };
}
const done = (code, sc) => ({ code, sc });
const byOut = (s, grp) => ((out(s) ? (T()[grp] || {}).out : (T()[grp] || {}).work) || []).filter((v) => vReq(s, v));
const WAVE_SKIP = new Set(["public", "startup"]); // 12-08 QA: 구조조정 '물결'은 공기업·스타트업 재직자에게 띄우지 않는다(대체 칸으로)
function plainBig(s, y, grp, stem) { if (/^wave/.test(grp) && !out(s) && WAVE_SKIP.has(s.co?.type)) return null; const p = vPick(s, grp + (out(s) ? ".out" : ".work"), byOut(s, grp)); if (!p) return null; p.use(); return done(grp, mkScene(s, y, grp, p.v, { stem, V: { yrs: Math.max(1, Math.round(s.co?.years || 0)) } })); }
// 넣을 것이 없을 때: 히든 길 → 단골 장부 → 없음
const fb = (s, y) => hintBig(s, y) || shopBig(s, y) || "none";
const BIG = {
  14: (s, y) => plainBig(s, y, "h40a", out(s) ? "etc" : "co") || fb(s, y),
  15: (s, y) => offerBig(s, y) || fb(s, y),
  16: (s, y) => shopBig(s, y) || hintBig(s, y) || "none",
  17: (s, y) => plainBig(s, y, "wave2", out(s) ? "etc" : "co") || fb(s, y),
  18: (s, y) => hintBig(s, y) || shopBig(s, y) || "none",
  19: () => "g45", // 45세 마지막 5년 목표 고르기(goal45.js)
  20: (s, y) => ((s.fam?.kids || []).length ? "kidslot" /* 46세 아이 사춘기: 가족 개편에서 채움 */ : hintBig(s, y) || shopBig(s, y) || offerBig(s, y) || "none"),
  21: (s, y) => plainBig(s, y, "wave3", out(s) ? "etc" : "co") || fb(s, y),
  22: (s, y) => retireBig(s, y) || fb(s, y),
  23: (s, y) => lastBig(s, y) || "none",
};
// 15년 차: 옛 동료(가까운 인연) → 없으면 헤드헌터·대학 동기(재직) / 헤드헌터(퇴사)
function offerBig(s, y) {
  if (!(out(s) ? !MVJ.rejobWhy(s) : MVJ.canStart(s))) return null; // 12-08 QA(긴판v2_0410 3번): 이직 두 번을 다 썼거나 지원 중·쉬는 중이면(퇴사 판은 재취업이 막혔으면) 띄우지 않고 대체 칸으로
  const G = T().offer || {}, mates = (() => { try { return AL.oldMates(s).filter((id) => CHAR[id] && s.rel[id] && !s.rel[id].spouse && !s.rel[id].lover); } catch (e) { return []; } })();
  const id = mates.find((m) => { try { const o = CT.otherCoOf(s, m); return !!o && (!out(s) || MVJ.gapTypes(s).includes(o.type)); } catch (e) { return false; } }); // 12-13 QA: 회사 밖이면 공백에 맞는 칸의 옛 동료만
  if (id) { const to = CT.otherCoOf(s, id), p = vPick(s, out(s) ? "offer.outm" : "offer.mate", out(s) ? (G.out || []).filter((v) => v.need === "mate") : G.mate); if (p) { p.use(); return done("offer", mkScene(s, y, "offer", p.v, { who: id, to, stem: "ppl", V: { n: CHAR[id].name, co: to.name } })); } }
  let to = null; try { to = CT.offerFor(s, `c40|${s.seed}`, out(s) ? MVJ.gapTypes(s) : null); } catch (e) { to = null; } if (!to) return null;
  const L = out(s) ? (G.out || []).filter((v) => v.need !== "mate") : G.friend || [], p = vPick(s, out(s) ? "offer.out" : "offer.friend", L); if (!p) return null; p.use();
  return done("offer", mkScene(s, y, "offer", p.v, { to, stem: "co", V: { co: to.name } }));
}
// 16년 차: 단골 장부 10년. 주인이 있는 단골 장소(단골 이상)면 '넘길까' · 아니면 오래 다닌 곳 · 그것도 없으면 문 닫는 국숫집
function shopBig(s, y) {
  const G = T().shop || {}, own = OWN_K.filter((k) => PL.gradeOf(s, k) >= 2 && !PL.gone(s, k) && tenYr(s, k)).sort((a, b) => (s.reg[b].n || 0) - (s.reg[a].n || 0))[0];
  if (own) { const p = vPick(s, "shop.own", G.own); if (p) { p.use(); return done("shop", mkScene(s, y, "shop", p.v, { spk: OWNER[own], pk: own, V: { place: PL.nameOf(own) } })); } }
  const pl = PL.KEYS.filter((k) => (s.reg?.[k]?.n || 0) > 0 && tenYr(s, k)).sort((a, b) => (s.reg[b].n || 0) - (s.reg[a].n || 0))[0];
  const L = (G.plain || []).filter((v) => v.need !== "place" || pl), p = vPick(s, "shop.plain", L); if (!p) return null; p.use();
  return done("shop", mkScene(s, y, "shop", p.v, { V: { place: pl ? PL.nameOf(pl) : "" } }));
}
// 18년 차(아이 없는 판은 20년 차에 한 번 더): 히든 길 낌새를 본 길 → 조건 하나 공개(실제 제안) · 없으면 하고 있는 투잡 협업 제안
function hintBig(s, y) {
  const G = T().hint || {};
  let L = []; try { L = [...HD.revCand(s).map((x) => ({ sys: 1, ...x })), ...H2.h2RevCand(s).map((x) => ({ sys: 2, ...x }))]; } catch (e) { L = []; }
  L = L.filter((x) => !(out(s) && ["tf", "vibe"].includes(x.k))); // 12-13 회사 안에서만 이루는 길
  if (L.length) { const x = L[hn(`${s.seed}|c40rv|${y}`) % L.length], p = vPick(s, "hint.rev", G.rev); if (p) { p.use(); return done("hint", mkScene(s, y, "hint", p.v, { stem: "sj", rv: { sys: x.sys, k: x.k }, V: { path: x.n, cond: x.t } })); } }
  const act = (s.sj?.active || []).slice().sort((a, b) => (s.sj.rp?.[a]?.t0 ?? 999) - (s.sj.rp?.[b]?.t0 ?? 999)); if (!act.length) return null;
  const p = vPick(s, "hint.job", G.job); if (!p) return null; p.use();
  return done("hint", mkScene(s, y, "hint", p.v, { stem: "sj", V: { sj: JN(act[0]) } }));
}
function retireBig(s, y) {
  const L = byOut(s, "retire"), p = vPick(s, "retire" + (out(s) ? ".out" : ".work"), L); if (!p) return null; p.use();
  return done("retire", mkScene(s, y, "retire", p.v, { stem: out(s) ? "etc" : "co", V: { yrs: Math.max(1, Math.round(s.co?.years || 0)) } }));
}
// 23년 차 큰일: 45세에 고른 목표별 마지막 승부(못 골랐으면 파이어 · 파이어한 판은 더 큰 파이어)
function lastBig(s, y) {
  let k = s.g45?.k || (s.fireAt ? "more" : "fire"); if (k === "fam" && !s.fam?.spouse && !(s.fam?.kids || []).length) k = "fire"; /* 12-13 혼자인 판에 가족 결산을 안 띄운다 */ const G = T().last || {}, L = (G[k] || G.fire).filter((v) => vReq(s, v)), p = vPick(s, "last", L); if (!p) return null; p.use();
  const gi = G45.info(s) || G45.infoOf(s, k);
  return done("last", mkScene(s, y, "last", p.v, { k: "last", stem: "etc", V: { goal: won(Math.round(gi.goal || 0)), pct: gi.pct, prep: gi.prep ?? 0, need: gi.need ?? "", fm: gi.fm ?? 0, rank: D.RANKS[s.co?.rank]?.n || "" } }));
}
function closeScene(s, y) {
  const p = vPick(s, "close", (T().close || {}).all); if (!p) return null; p.use();
  return mkScene(s, y, "close", p.v, { k: "close", pace: "soft" });
}
// 작은 일: 쓸 수 있는 종류 가운데 덜 쓴 것 → 해시. 종류마다 두 벌, 한 판에 벌마다 한 번
const REQ = { emp: (s) => !out(s), out: (s) => out(s), eat: (s) => ["pub", "cafe"].includes(OWN_K.filter((k) => PL.gradeOf(s, k) >= 1 && !PL.gone(s, k)).sort((a, b) => (s.reg[b].n || 0) - (s.reg[a].n || 0))[0]), long: (s) => stay(s) >= 36, gone24: (s) => out(s) && gone(s) >= 24 }; // 12-13 eat 먹는 가게 · long 지금 회사 3년+ · gone24 나온 지 2년+
const stay = (s) => (out(s) ? 0 : (s.co?.years || 0) * 12), gone = (s) => (s.co?.exitT != null ? s.t - s.co.exitT : s.moments?.quit != null ? s.t - s.moments.quit : 99);
const vReq = (s, v) => (!v.req || REQ[v.req]?.(s) !== false) && (!v.cal || v.cal.includes(s.cal)) && (!v.age || ((s.startAge || 27) + s.t / 12 >= v.age[0] && (s.startAge || 27) + s.t / 12 < v.age[1] + 1));
function smallScene(s, y) {
  const S = T().small || {}, C = st(s);
  const mates = (() => { try { return AL.oldMates(s).filter((id) => CHAR[id] && s.rel[id] && !s.rel[id].spouse && !s.rel[id].lover); } catch (e) { return []; } })();
  const own = OWN_K.filter((k) => PL.gradeOf(s, k) >= 1 && !PL.gone(s, k)).sort((a, b) => (s.reg[b].n || 0) - (s.reg[a].n || 0))[0];
  const act = s.sj?.active || [];
  const okK = (k, g) => (!g.req || REQ[g.req]?.(s) !== false) && (g.need !== "mate" || mates.length) && (g.need !== "owner" || own) && (g.need !== "sj" || act.length);
  const vOk = (g) => (g.v || []).filter((v) => vReq(s, v));
  const L = Object.entries(S).filter(([k, g]) => okK(k, g) && (C.n["v:s." + k] || 0) < vOk(g).length);
  if (!L.length) return null;
  const lo = Math.min(...L.map(([k]) => C.n["v:s." + k] || 0)), M = L.filter(([k]) => (C.n["v:s." + k] || 0) === lo);
  const [k, g] = M[hn(`${s.seed}|c40s|${y}|${s.t}`) % M.length];
  const p = vPick(s, "s." + k, vOk(g)); if (!p) return null;
  const who = g.need === "mate" ? mates[hn(`${s.seed}|c40m|${y}`) % mates.length] : null;
  const V = { place: own ? PL.nameOf(own) : "", sj: act.length ? JN(act[0]) : "", n: who ? CHAR[who].name : "", rank: D.RANKS[s.co?.rank]?.n || "" };
  p.use();
  return mkScene(s, y, "small", p.v, { k, tag: g.tag, bg: g.bg, pace: "soft", stem: g.tag === "회사" ? "co" : g.tag === "투잡" ? "sj" : g.tag === "옛 동료" ? "ppl" : "etc", ...(who ? { who } : g.need === "owner" ? { spk: OWNER[own] } : g.spk ? { spk: g.spk } : {}), V });
}

// ───────── 고른 뒤(core.js SCENE_FN.c40) ─────────
export function choose(s, r, i, okv, sc) {
  const key = sc?.choices?.[i]?.key, L = [];
  if (!key) return L;
  if (key === "resume") { if (!out(s)) { s.co.resume = Math.min(100, (s.co.resume || 0) + 15); L.push("이력서 +15 · 헤드헌터 제안 확률 +"); } }
  else if (key === "apply") {
    const to = sc.c40to; if (!to) { L.push("그 자리는 이미 찼다고 한다"); return L; }
    if (sc.who && s.rel[sc.who]) { s.rel[sc.who].referBy = sc.who; s.rel[sc.who].last = s.t; }
    const path = out(s) ? "rejob" : sc.who ? "refer" : "apply";
    let res = null; try { res = MVJ.start(s, path, to); } catch (e) { res = { ok: false, msg: "지금은 지원할 수 없어요" }; }
    L.push(res.ok ? `${to.name} 지원 · 서류 결과는 이번 달 말` : res.msg);
  } else if (key === "let") { const k = sc.c40pk; if (k) { const B = (s.reg = s.reg || {}); (B._gone = B._gone || {})[k] = s.t; L.push(`${PL.nameOf(k)} 주인이 가게를 넘기기로 했다`); } }
  else if (key === "rev") { const x = sc.c40rv; if (x) { const l = x.sys === 1 ? HD.hidReveal(s, x.k, 1) : H2.h2Reveal(s, x.k, 1); if (l) L.push(l); } }
  return L;
}
// 시험(#auto…-c40-<연차>): 그해 큰일 장면을 바로 만든다(저장 칸은 적지 않는다)
export function demo(s, y) {
  const keep = JSON.stringify(s.c40 || null); let res = null;
  try { res = (BIG[y] || (() => null))(s, y); } finally { s.c40 = JSON.parse(keep); if (s.c40 === null) delete s.c40; }
  return res && typeof res === "object" ? res.sc : null;
}
