// 12-08 긴 판 재미 v2 묶음 C '끝 단계 2부 목표'(대표 결정 A안, 스위치 D.S2G_ON 기본 켬 · 끄기 봇 S2G=0 · 주소 -s2goff)
//   투잡이 끝 단계에 닿으면(봇 h2 평균 35.8세) 그 뒤 170달 동안 새 투잡 장면이 14달에 하나뿐이었다. 웹소설 '시리즈 2부'와 같은 꼴을 일찍 끝나는 4투잡에 붙인다.
//     취미 모임(club) 연합 행사 열기 · 타로(tarot) 책 내기 · 파티룸(pr) 다른 동네 새 지점 · 컨설팅(cs) 후배 양성
//   투잡마다 목표 한 줄(조건 items · 진행 막대, 보드 '다음 목표' 칸 · 홈 목표 줄) + 장면: 시작(intro) → 사건(ev, 4~6개, 고르는 선택) → 마무리(fin ok/low) → 뒤 이야기(after).
//   글·조건·효과는 모두 data/s2goal.json(→ gen S2GOAL). 이 파일은 공통 틀이다. 새 투잡을 붙이려면 json 에 같은 꼴을 더하고 atEnd 에 끝 단계 판정 한 줄을 더한다.
//   때: 끝 단계에 닿은 뒤 1~3달에 시작 장면 → 사건 사이는 남은 장면 수로 나눈 달(gap 범위 안, 최대 GAP_MAX) → 사건을 4개 넘게 보고 조건을 다 채우면 마무리, 사건을 다 쓰고도 못 채우면 lowAfter 달 뒤 작은 마무리 → 12~18달마다 뒤 이야기.
//   한 달에 한 장면만(4투잡 통틀어) · 연말 결산 달(12월) · 1회차 첫 3년은 거른다 · 그달 40대 달력·중심 줄기·45세 목표·해금 같은 큰 장면이 있으면 미룬다 · 장면이 이미 둘 이상이면 석 달까지 미룬다(조용한 달을 고른다).
//   돈: 사건의 돈은 작게(물가를 곱함, 가계부 lab = 투잡 수입으로 셈). 달마다 도는 것(run: 파티룸 새 지점 · 컨설팅 후배 팀 몫)은 비용(계약금)·위험(점장 퇴사·후배 독립) 장면과 같이 온다.
//   난수: 엔진 난수(s.rs)를 쓰지 않는다(판 씨앗 해시). 판정(check)이 있는 선택만 보통 장면처럼 엔진 난수를 쓴다.
//   예전 이야기 알아보기: 파티룸 라이벌 4막에서 방을 인수한 판(saga.R.br '인수')은 새 지점 '자리' 조건이 처음부터 차 있고 글이 그 방을 말한다. 스승 줄기 첫 제자가 있는 판(saga.M.pupil)은 후배 한 명이 처음부터 있다. saga 파일은 읽기만 한다.
// 저장 s.s2g = { <투잡 키>: { t0 끝 단계에 닿은 달, nx 다음 장면을 낼 수 있는 달, w 미룬 달 수, in 시작 장면 달, c {조건 열쇠: 수}, d {저절로 오르는 조건: 센 달}, f {깃발: 1},
//   ev {사건 id: 달}, lt 마지막 장면 달, fin 마무리 달, low 1(작은 마무리), af {뒤 이야기 id: 달}, run { m 갈래, t 시작 달, cut 배수, p 쉬는 끝 달, off 멈춘 달, last 지난달 돈 } } }
//   12-08 2차(대표 "추천대로 더해"): y {해마다 작은 장면 id: 달}, yn 다음 작은 장면을 낼 수 있는 달 — 같은 s.s2g 안이라 STRIP 은 그대로
//   (t_oldsave STRIP top 에 s2g). 없으면 '아직 시작 안 함'으로 읽는다. 스위치가 꺼져 있으면 아무것도 만들지 않는다.
// 12-21 재미 손질 E(대표 "추천대로 다 간다"): 끝 단계 뒤가 비던 다섯 투잡에 2부 목표를 더한다 — 에어씨앤씨(airbnb) 건물 한 층 맡기 · 무인카페(ucafe) 동네 이름 건 매장 ·
//   펫시팅(petsit) 동네 첫 돌봄 교육장 · 출장 세차(carwash) 거점 셋 체제 · 구매대행(buying) 내 브랜드 첫 상품. 글은 data/s2goal.json, 여기는 끝 단계 판정 · 시작 나이 · 시험 맞춤만.
//   jobs.<키>.from(나이): 끝 단계에 닿았어도 그 나이 전에는 시작 장면을 내지 않는다(다섯 투잡은 30~34세에 끝 단계라, 그대로면 2부가 30대에 다 지나가고 40대가 빈다).
//   jobs.<키>.quitLine: 운영을 안 고르고 끝냈을 때 보드 한 줄. 스위치: 봇 S2G5=0 · 주소 -s2g5off 이면 다섯 투잡을 목록에서 뺀다(예전과 같다). 새 저장 칸 없음(같은 s.s2g 안).
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as RD from "./round.js";
import { G45 } from "./goal45.js"; // 12-08 QA: 이달 마감에 45세 '마지막 5년' 장면이 뜨면 2부 장면은 비킨다
import { addMoney, log, won, jo } from "./core.js";
import * as PR from "./pr.js";
import * as CS from "./cs.js";
import * as TR from "./jobs/tarot.js";
import * as CL from "./jobs/club.js";
import { hashStr } from "./rng.js";

export const S2G = { first: [1, 3], gapMax: 15, wait: 2, busy: 1, minEv: 4, toAge: 48.5, afterGap: [12, 18], yrFrom: 36, yrFirst: [6, 10], yrGap: [6, 14], yrTo: 49.5 }; // 시작 장면까지 · 사건 간격 상한 · 붐빌 때 미루는 달 · 붐빔 기준(그달 장면 수) · 마무리 전 최소 사건 수 · 장면을 펼칠 끝 나이 · 뒤 이야기 간격
export const ON = () => !!D.S2G_ON;
const PN4 = () => !!(D.PIONEER_ON && D.PN4_ON); // 12-18 취미 개척 4묶음: 꺼지면 jobs.pioneer 를 목록에서 뺀다(4투잡 차례 해시가 끈 판과 같게)
const NEW5 = ["airbnb", "ucafe", "petsit", "carwash", "buying"]; // 12-21 E: 새로 붙인 다섯(차례 해시는 예전 투잡끼리 따로 돌려 예전 판의 흐름이 그대로다)
export const S5_ON = !((typeof process !== "undefined" && process.env?.S2G5 === "0") || (typeof location !== "undefined" && /-s2g5off/i.test(location.hash || "")));
let _J = null;
const DATA = () => { if (_J) return _J; const J0 = GEN.S2GOAL?.jobs; if (!J0) return {}; const J = Object.fromEntries(Object.entries(J0).filter(([k]) => !(k === "pioneer" && !PN4()) && !(NEW5.includes(k) && !S5_ON))); return (_J = J); };
export const KEYS = () => Object.keys(DATA());
export const def = (k) => DATA()[k] || null;
const hn = (x) => hashStr(String(x)) >>> 0;
const pi = (s) => s.pi || 1;
const onJob = (s, k) => !!s?.sj?.active?.includes(k);
const isOut = (s) => !!(s.co?.quit || s.co?.fired);
const st = (s) => (s.s2g && typeof s.s2g === "object" ? s.s2g : (s.s2g = {}));
const between = (s, key, a, b) => a + (hn(`${s.seed}|s2g|${key}|${s.t}`) % (b - a + 1));
const ageAt = (s) => (s.startAge ?? 27) + s.t / 12;

// ───────── 끝 단계(goal_ui.js READ 가 '끝 단계예요'로 읽는 것과 같은 값) ─────────
export function atEnd(s, k) {
  try {
    if (k === "club") return !!s.club?.kind && !CL.stageNext(s).next;
    if (k === "tarot") return !!s.tarot && !TR.stageNext(s).next;
    if (k === "pr") return !!s.pr?.rooms?.length && (PR.STG_ON ? !PR.stageNext(s).next : s.pr.rooms.length >= 3);
    if (k === "cs") { if (!s.cs?.open) return false; return D.CSDESK_ON ? !CS.deskNext(s).next : !D.CS_LEVELS[s.cs.lv]; }
    if (k === "pioneer") return PN4() && !!s.pioneer?.groups?.[0]?.made && !s.pioneer.groups[0].old && (s.pioneer.g || 0) >= 5; // 12-18 취미 개척: 1호 전문가(5단계) 뒤 · 12-19 새로 만든 취미 길만(글이 "내가 만든 취미로 · 대회가 세상에 하나도 없다")
    // 12-21 E: 다섯 투잡은 엔진 저장을 읽기만 한다(단계 값은 각 엔진이 달마다 올려 둔 것)
    if (k === "airbnb") { const A = s.ab; if (!A) return false; return D.AB_STAGE_ON ? (A.stg?.sg || 0) >= 3 : (A.units?.length || 0) >= 2; } // 3단계 '여러 채 호스트'부터(4단계는 코호스트 + 3채라 봇 60판 중 0판이 닿았다. 끝 단계 뒤처럼 비는 곳은 3단계 뒤 15~18년 차)
    if (k === "ucafe") { const U = s.uc; if (!U) return false; if (!D.UC_STAGE_ON) return (U.stores?.length || 0) >= 3; const T = U.stg; if (!T) return false; const h4 = T.h?.[4] ?? T.h?.[5]; return (T.sg || 0) >= 5 || ((T.sg || 0) >= 4 && h4 != null && s.t - h4 >= 48); } // 5단계 '무인 체인 오너' 또는 2호점 뒤 48달
    if (k === "petsit") { const C = s.petsit; if (!C) return false; return D.PS_STAGE_ON ? (C.stg?.sg || 0) >= 3 : !!(C.g?.staff || C.lv >= 4); } // 3단계 '돌봄 회사'
    if (k === "carwash") { const C = s.carwash; if (!C) return false; const g = C.g; return D.CW_STAGE_ON ? (C.stg?.sg || 0) >= 4 : !!(g && g.site && g.bid && g.crew && g.ins); } // 4단계 '차량 관리 회사'
    if (k === "buying") return (s.buying?.mode || 0) >= 4; // 4단계 '수입 유통사'
  } catch (e) { console.warn("[2부 목표] 끝 단계 판정", k, e); }
  return false;
}
// 중심 줄기(saga.js)에서 이미 본 일: buy = 파티룸 라이벌 방 인수 · pupil = 컨설팅 스승 줄기의 첫 제자
function preOf(s, k) {
  const G = s.saga, o = {}; if (k === "airbnb" && s.ab?.tm?.t0 != null) o.team = 1; // 12-21 E: 에어씨앤씨 '같이 하는 사람들' 팀이 있는 판은 청소·응대 팀 한 명이 처음부터 있다
  if (!G || G.off || G.job !== k) return o;
  if (k === "pr" && G.R?.br === "인수") o.buy = 1;
  if (k === "cs" && G.M?.pupil) o.pupil = 1;
  return o;
}
function syncPre(s, k, G) {
  const X = def(k), P = preOf(s, k);
  for (const it of X.items || []) if (it.pre && P[it.pre] && !G.f[it.pre]) { G.f[it.pre] = 1; G.c[it.k] = Math.max((G.c[it.k] || 0) + 1, it.need === 1 ? 1 : 0); }
  for (const f of Object.keys(P)) G.f[f] = 1;
}
function start(s, k) {
  const G = (st(s)[k] = { t0: s.t, nx: s.t + between(s, k + "first", S2G.first[0], S2G.first[1]), w: 0, c: {}, d: {}, f: {}, ev: {}, af: {} });
  syncPre(s, k, G); return G;
}
// 조건 값
const needOf = (s, it) => (it.k === "$cash" ? Math.round(it.need * pi(s)) : it.need);
const valOf = (s, G, it) => (it.k === "$cash" ? Math.max(0, Math.round(s.cash)) : Math.max(0, G.c[it.k] || 0));
export const allOk = (s, k, G) => (def(k).items || []).every((it) => valOf(s, G, it) >= needOf(s, it));
function drip(s, k, G) { // N달마다 저절로 +1(시작 장면 뒤, 마무리 전)
  if (G.in == null || G.fin != null) return;
  for (const it of def(k).items || []) { if (!it.drip || (it.dripIf && !G.f[it.dripIf]) || (G.c[it.k] || 0) >= it.need) continue; G.d[it.k] = (G.d[it.k] || 0) + 1; if (G.d[it.k] >= it.drip) { G.d[it.k] = 0; G.c[it.k] = (G.c[it.k] || 0) + 1; } }
}

// ───────── 화면이 읽는 값(goal_ui.js stageGoal·s2Card) ─────────
// { k, name, desc, items [{ n, now, need, u, ok, t? }], pct, done, line } 또는 null(아직 시작 장면 전 · 스위치 꺼짐)
export function goal(s, k) {
  if (!ON() || !s) return null; const X = def(k), G = s.s2g?.[k]; if (!X || !G || G.in == null) return null;
  const items = (X.items || []).map((it) => { const need = needOf(s, it), v = valOf(s, G, it), ok = v >= need; return { n: it.n, now: Math.min(v, need), need, u: it.u || "", ok, ...(it.need === 1 && it.yes ? { t: ok ? it.yes : it.no } : {}) }; });
  const pct = items.length ? Math.round(items.reduce((a, x) => a + Math.min(1, x.need ? x.now / x.need : 1), 0) / items.length * 100) : 100;
  const wait = G.fin != null && [s.pending, ...(s.sceneQ || []), ...(s.sceneLater || [])].some((x) => x?.s2g?.k === k && x.s2g.ph === "fin"); /* 12-22 QA: 마무리 장면을 고르기 전엔 아직 진행 중으로(카드가 먼저 '내려놓은 목표'로 바뀌던 것) */
  return { k, name: X.name, desc: X.desc || "", items, pct, done: G.fin != null && !wait, quit: !wait && quitOf(k, G), low: !!G.low, line: G.fin != null && !wait ? doneLine(s, k, G) : "" };
}
const quitOf = (k, G) => { const X = def(k); return !!(G && G.fin != null && X?.run && Object.keys(X.run).length && !G.run); }; // 운영을 고르는 목표(pr·cs)에서 운영 없이 끝냄 = 내려놓음
function doneLine(s, k, G) {
  const X = def(k), R = G.run, RD0 = R ? X.run?.[R.m] : null;
  if (R && R.off != null) return `${RD0?.n || "운영"}을 넘겼어요`;
  if (RD0) { const rest = R.p != null && s.t < R.p, v = R.last; return `${RD0.n}${!onJob(s, k) ? " · 쉬는 중" : rest ? " · 잠시 쉬는 중" : v != null && RD0.base ? ` · 지난달 ${v >= 0 ? "+" : "−"}${won(Math.abs(v))}` : ""}`; }
  if (quitOf(k, G)) return X.quitLine || (k === "pr" ? "새 지점은 열지 않기로 했어요" : k === "cs" ? "다시 혼자 하기로 했어요" : "여기까지 하기로 했어요"); // 12-21 E: jobs.<키>.quitLine // 12-08 QA: 안 연 판을 '이룬 목표'로 적던 것
  return G.low ? "작게 이뤘어요" : "이뤘어요";
}

// ───────── 장면 ─────────
// 지금 판의 갈래(글 textBy · 작은 장면 in 이 읽는다): @pre 마무리 전 · @ok 이룸 · @low 작게 이룸 · @quit 내려놓음(운영을 고르는 목표에서 안 엶) · @run 운영 중 · @off 운영을 넘김 · out 회사를 나옴
function tags(s, k, G) {
  const T = new Set(); if (G.fin == null) T.add("@pre"); else T.add(quitOf(k, G) ? "@quit" : G.low ? "@low" : "@ok");
  if (G.run) T.add(G.run.off != null ? "@off" : "@run"); if (isOut(s)) T.add("out"); return T;
}
const byOf = (G, T, by) => { for (const [f, v] of Object.entries(by || {})) if (G.f[f] || T.has(f)) return v; return null; };
const KN = () => Object.fromEntries(Object.entries(CL.KINDS || {}).map(([k, v]) => [k, v.n]));
function fillT(s, k, G, t, money) {
  let x = String(t || "");
  if (/\{다른\d\}/.test(x)) { const my = s.club?.kind, L = Object.keys(KN()).filter((q) => q !== my), o = hn(`${s.seed}|s2g|other`) % Math.max(1, L.length); for (let i = 1; i <= 3; i++) x = x.split(`{다른${i}}`).join(KN()[L[(o + (i === 1 && G?.f?.no1 ? 6 : (i - 1) * 2)) % L.length]] || "옆 모임"); } // 12-08 QA: 첫 DM을 사양한 판(no1)은 뒤 장면의 {다른1}을 다른 모임으로
  { const mn = KN()[s.club?.kind] || "우리 모임"; x = x.replace(/\{모임:([^/{}]+)\/([^{}]+)\}/g, (_, a, b) => jo(mn, a, b)).split("{모임}").join(mn); } // 12-08 QA2: {모임:을/를} = 받침에 맞는 조사('러닝 크루를')
  x = x.split("{방}").join(String(s.pr?.rooms?.[0]?.name || "").replace(/^\d+호점\s*/, "") || "첫 방"); // 12-08 QA2: 방 이름의 'N호점'은 떼고 쓴다(2부 글은 '호점'을 쓰지 않는다. 지금 2부 글에는 {방}이 없다)
  x = x.split("{곳}").join(String(Math.max(1, (G.c.ally || 0) + 1)));
  if (x.includes("{취미")) { const pn = s.pioneer?.groups?.[0]?.nm ? `「${s.pioneer.groups[0].nm}」` : "내 취미"; x = x.replace(/\{취미:([^/{}]+)\/([^{}]+)\}/g, (_, a, b) => jo(pn, a, b)).split("{취미}").join(pn); } // 12-18 취미 개척: 내가 만든 취미 이름(「이름」)과 받침에 맞는 조사
  x = x.split("{제목}").join(G.f.loud ? "'운명을 바꾸는 타로'" : G.f.quiet ? "'카드를 덮고 나서 하는 이야기'" : "책");
  if (money != null) x = x.split("{돈}").join(won(Math.abs(Math.round(money * pi(s)))));
  return x;
}
const sgn = (v) => (v < 0 ? "−" : "+");
const YR_CAP = 100; // 12-08 QA2: 해마다 작은 장면의 돈은 물가를 곱해도 ±100만까지
const cashOf = (s, v, cap) => { const m = Math.round(v * pi(s)); return cap ? Math.max(-cap, Math.min(cap, m)) : m; };
function effOf(s, k, p, cap) { // 선택지 한 갈래(choice · ok · ng)의 보통 효과: eff + 물가를 곱한 돈(가계부 lab)
  const e = { ...(p?.eff || {}) }; if (p?.cash) { e.cash = cashOf(s, p.cash, cap); e.cashAs = def(k).lab || "그 밖의 일"; } return e;
}
function chOf(s, k, G, c, T, cap) {
  if (c.textBy && T) { const v = byOf(G, T, c.textBy); if (v) c = { ...c, text: v }; } // 결과 글도 갈래마다
  const t = fillT(s, k, G, c.t).split("{돈}").join(c.cash ? sgn(c.cash) + won(Math.abs(cashOf(s, c.cash, cap))) : "");
  if (c.check) return { t, check: c.check, ok: { text: fillT(s, k, G, c.ok?.text), eff: effOf(s, k, c.ok, cap) }, ng: { text: fillT(s, k, G, c.ng?.text), eff: effOf(s, k, c.ng, cap) } };
  const cost = c.cash < 0 ? -cashOf(s, c.cash, cap) : 0; // 돈이 드는 선택지: 현금이 모자라면 화면에서 흐리게(ui.js '현금이 모자라요' 틀)
  return { t, text: fillT(s, k, G, c.text), eff: effOf(s, k, c, cap), ...(cost ? { cost } : {}) };
}
function mk(s, k, G, d, ph) {
  const X = def(k), T = tags(s, k, G); const text = byOf(G, T, d.textBy) || d.text, title = byOf(G, T, d.titleBy) || d.title;
  let tx = text; for (const [f, v] of Object.entries(d.textAdd || {})) if (G.f[f] || T.has(f)) tx += v;
  return { kind: "event", tag: X.tag, title: fillT(s, k, G, title), text: fillT(s, k, G, tx, d.money), bg: d.bg || X.bg, id: `s2g_${k}_${d.id}`, onChoose: "s2g", stem: "sj", _nofold: true, s2g: { k, id: d.id, ph }, ...(d.noLead ? { noLead: true } : {}), // noLead: 무대에 사람을 세우지 않는다(고객 어머니가 내 엄마로 잡히지 않게)
    choices: (d.choices || []).map((c) => chOf(s, k, G, c, T, ph === "yr" ? YR_CAP : 0)) };
}
const fits = (G, e) => Object.entries(e.need || {}).every(([q, v]) => (G.c[q] || 0) >= v) && !(e.no || []).some((f) => G.f[f]);
const runOk = (G, e) => !e.runIn || e.runIn.includes(!G.run ? "none" : G.run.off != null ? "off" : G.run.m); // none = 마무리에서 운영을 안 고름 · off = 열었다가 넘김
// 다음에 낼 장면(없으면 null). 고른 것은 바로 적는다(장면이 미뤄져도 두 번 나오지 않게)
function nextScene(s, k, G) {
  const X = def(k);
  if (G.in == null) { G.in = s.t; return mk(s, k, G, X.intro, "in"); }
  if (G.fin == null) {
    const used = Object.keys(G.ev).length, L0 = (X.ev || []).filter((e) => G.ev[e.id] == null && fits(G, e)), L = L0.some((e) => e.pri) ? L0.filter((e) => e.pri) : L0; // pri = 먼저 낼 사건(다른 사건의 조건을 여는 것)
    const late = X.finBy != null && ageAt(s) >= X.finBy && used >= Math.min(X.finByEv ?? 2, (X.ev || []).length); // 12-16 jobs.<키>.finBy(나이): 늦게 시작한 판(취미 모임)이 그 나이를 넘기면 사건을 다 못 봤어도 마무리한다(조건을 채웠으면 ok, 아니면 작은 마무리). minEv 도 투잡마다 따로 둘 수 있다. 없는 투잡은 예전 그대로
    if (allOk(s, k, G) && (used >= Math.min(X.minEv ?? S2G.minEv, (X.ev || []).length) || !L.length || late)) { G.fin = s.t; G.low = 0; return mk(s, k, G, X.fin.ok, "fin"); }
    if (late) { G.fin = s.t; G.low = 1; return mk(s, k, G, X.fin.low, "fin"); }
    if (L.length) { const e = L[hn(`${s.seed}|s2g|${k}|ev${used}`) % L.length]; G.ev[e.id] = s.t; return mk(s, k, G, e, "ev"); }
    if (s.t - (G.lt ?? G.in) >= (X.fin.lowAfter ?? 14)) { G.fin = s.t; G.low = 1; return mk(s, k, G, X.fin.low, "fin"); }
    return null;
  }
  const A = (X.after || []).filter((e) => G.af[e.id] == null && fits(G, e) && runOk(G, e));
  if (A.length) { const e = A[0]; G.af[e.id] = s.t; return mk(s, k, G, e, "af"); }
  return null;
}
// 남은 장면 수로 다음 간격을 정한다(일찍 끝 단계에 닿은 판도 40대까지 펼쳐지게). 뒤 이야기는 12~18달
function gapAfter(s, k, G) {
  const X = def(k), [g0, g1] = X.gap || [8, 12];
  if (G.fin != null) { const AG = X.afterGap || S2G.afterGap; return between(s, k + "af", AG[0], AG[1]); } // 12-16 jobs.<키>.afterGap: 뒤 이야기 간격을 투잡마다 따로(취미 모임 [4, 6]. 없으면 12~18달)
  const left = Math.max(1, (X.ev || []).filter((e) => G.ev[e.id] == null).length + 1 + (X.after || []).length), mo = Math.max(0, (S2G.toAge - ageAt(s)) * 12);
  const want = Math.max(g0, Math.min(S2G.gapMax, Math.round(mo / (left + 1))));
  return Math.max(g0, Math.min(Math.max(g1, want), want + between(s, k + "gap", -1, 2)));
}
// ───────── 해마다 작은 장면(yr, 12-08 2차) ─────────
// 시작 장면을 본 뒤 yrFirst 달과 yrFrom 세 중 늦은 때부터. 간격 = yrTo 세까지 남은 달 ÷ 남은 작은 장면(yrGap 범위 → 해마다 1~2번). 한 판에 같은 장면은 한 번(G.y)
// 2부 큰 사건 · 마무리 · 뒤 이야기와 같은 '한 달에 하나' 자리를 나눠 쓴다(큰 사건이 먼저). in [갈래] 이 있으면 그 갈래에서만, textBy {갈래|깃발: 본문} 으로 글이 갈린다
function yrList(s, k, G) { const T = tags(s, k, G), Y = G.y || {}; return (def(k).yr || []).filter((e) => Y[e.id] == null && fits(G, e) && runOk(G, e) && (!e.in || e.in.some((x) => T.has(x))) && (!e.cal || e.cal.includes(s.cal))); } // cal [달]: 철이 있는 장면(송년회 문의 · 공채 시즌)
function yrReady(s, k, G) {
  if (!(def(k).yr || []).length || G.in == null || ageAt(s) >= S2G.yrTo) return false; // 12-08 QA2: 49.5세 뒤엔 새로 내지 않는다
  if (G.yn == null) G.yn = Math.max(G.in + between(s, k + "yf", S2G.yrFirst[0], S2G.yrFirst[1]), Math.round(((def(k).yrFrom ?? S2G.yrFrom) - (s.startAge ?? 27)) * 12) + between(s, k + "yf2", 0, 4));
  return s.t >= G.yn && yrList(s, k, G).length > 0;
}
function yrScene(s, k, G) {
  const L = yrList(s, k, G); if (!L.length) return null; G.y = G.y || {};
  const e = L[hn(`${s.seed}|s2g|${k}|yr${Object.keys(G.y).length}`) % L.length]; G.y[e.id] = s.t; return mk(s, k, G, e, "yr");
}
function yrGap(s, k, G) {
  const left = Math.max(1, (def(k).yr || []).filter((e) => (G.y || {})[e.id] == null).length), mo = Math.max(0, (S2G.yrTo - ageAt(s)) * 12);
  const YG = def(k).yrGap || S2G.yrGap; // 12-11 투잡마다 간격을 따로(타로 [4, 10])
  return Math.max(YG[0], Math.min(YG[1], Math.round(mo / left) + between(s, k + "yg", -1, 1)));
}
// 그달 큰 장면(꼭 보는 것)이 있으면 비킨다
const hard = (x) => !!(x && (x.kind === "year" || x.kind === "perk" || x.kind === "wedding" || x.yrk || x.c40k || x.g45 || x.unl || x.mergeCine || x.once === "big" || x.pace === "keep" || /^(saga|c40|g45)/.test(x.onChoose || "")));
const must = (x) => !!(x && (x.kind === "year" || x.kind === "perk" || x.kind === "wedding" || x.g45 || x.unl || x.mergeCine || x.once === "big" || (x.c40k && x.pace === "keep") || /^(saga|g45)/.test(x.onChoose || ""))); // 12-16 rush 가 있는 투잡이 밀렸을 때도 비키는 장면: 결산·특전·결혼·45세·해금·40대 달력 큰일·중심 줄기

// ───────── 달마다(core.js endMonth, 40대 달력·중심 줄기 뒤) ─────────
export function month(s, notes, scenes) {
  if (!ON() || !s || s.over || s.ended || !s.sj) return;
  for (const k of KEYS()) { const G = s.s2g?.[k]; if (G?.run) runMonth(s, k, G, notes); } // 달마다 도는 것(돈)은 1회차에도 이미 열린 것이면 돈다
  if (RD.isR1(s)) return;
  let done = false;
  for (const k of order(s)) {
    if (!onJob(s, k) || !def(k)) continue;
    let G = s.s2g?.[k];
    if (!G) { if (!atEnd(s, k) || (def(k).from != null && ageAt(s) < def(k).from)) continue; G = start(s, k); } // 12-21 E: from(나이) 전에는 시작하지 않는다
    syncPre(s, k, G); drip(s, k, G);
    if (done || s.cal === 12) continue;
    const mainDue = s.t >= G.nx, yrDue = yrReady(s, k, G); if (!mainDue && !yrDue) continue;
    const L = [...(scenes || []), ...(s.sceneLater || []).filter((x) => x && (x.pace === "keep" || s.t - (x._lt ?? s.t) <= 3))].filter(Boolean); // 12-08 QA2: 미뤄 둔 장면(이달 끌려 나올 40대 달력·특전·줄기 낌새)도 본다
    if (L.some(hard)) { const ru = def(k).rush; if (!(ru != null && mainDue && s.t - G.nx >= ru && !(scenes || []).some(must))) continue; } // 큰 장면이 있는 달은 그냥 다음 달로(미룬 횟수에 안 센다) · 12-16 jobs.<키>.rush(달): 늦게 시작하는 투잡(취미 모임)은 큰 사건이 그만큼 밀렸으면 미뤄 둔 장면·40대 달력 작은 칸·미뤄도 되는 장면은 기다리지 않고, 이달에 꼭 볼 장면(must)이 있을 때만 비킨다. rush 가 없는 투잡은 예전 그대로
    { const a1 = (s.startAge ?? 27) + (s.t + 1) / 12; if (!s.g45 && a1 >= G45.age && a1 < G45.last) continue; } // 45세 장면이 같은 달 마감에 들어온다(core.js 달 마감 끝 G45.month)
    if (L.length >= S2G.busy && (G.w || 0) < S2G.wait && !(yrDue && def(k).yrNoWait && L.length < 2)) { G.w = (G.w || 0) + 1; continue; } // 12-11 타로(yrNoWait): 작은 장면은 다른 장면이 하나뿐인 달이면 안 미룬다
    let sc = mainDue ? nextScene(s, k, G) : null, yr = false; if (!sc && yrDue) { sc = yrScene(s, k, G); yr = !!sc; }
    if (!sc) continue;
    scenes.push(sc); done = true; G.w = 0; G.lt = s.t;
    if (yr) { G.yn = s.t + yrGap(s, k, G); G.nx = Math.max(G.nx, s.t + 2); } // 작은 장면 바로 다음 달에 큰 사건이 붙지 않게
    else { G.nx = s.t + gapAfter(s, k, G); if (G.yn != null) G.yn = Math.max(G.yn, s.t + 3); }
  }
}
// 4투잡 차례: 판마다 해시로 돌린다(둘 이상 끝 단계인 판에서 한쪽만 계속 나오지 않게)
function order(s) { const rot = (L, tag) => { const o = hn(`${s.seed}|s2g|ord${tag}|${Math.floor(s.t / 12)}`) % Math.max(1, L.length); return L.slice(o).concat(L.slice(0, o)); }; const K = KEYS(); return rot(K.filter((k) => !NEW5.includes(k)), "").concat(rot(K.filter((k) => NEW5.includes(k)), "5")); } // 12-21 E: 예전 투잡끼리는 예전 해시 그대로, 새 다섯은 그 뒤에 따로 돌린다
function runMonth(s, k, G, notes) {
  const R = G.run, RD0 = def(k)?.run?.[R.m]; if (!RD0 || !RD0.base || R.off != null) return;
  if (!onJob(s, k) || (R.p != null && s.t < R.p)) { R.last = 0; return; }
  const u = (hn(`${s.seed}|s2gr|${k}|${s.t}`) % 10001) / 10000, u2 = (hn(`${s.seed}|s2gq|${k}|${s.t}`) % 10001) / 10000; // 두 균등 난수의 합(가운데가 두꺼운 꼴)
  const v = Math.round(((RD0.base + (u + u2 - 1) * (RD0.sd || 0)) * (R.cut ?? 1)) * pi(s)); R.last = v; if (!v) return;
  s.cash += v; addMoney(s, v > 0 ? "inc" : "exp", def(k).lab, Math.abs(v));
  if (v < 0 && notes) notes.push(`${RD0.n}: 이번 달은 ${won(-v)} 적자`);
}
// 가계부 줄 → 투잡 수입(core.js 8) 기록의 side)
export function side(M) { let v = 0; for (const X of Object.values(DATA())) if (X.lab) v += (M?.inc?.[X.lab] || 0) - (M?.exp?.[X.lab] || 0); return v; }

// ───────── 고르기(SCENE_FN.s2g) ─────────
export function choose(s, r, i, okv, sc) {
  const o = sc?.s2g; if (!o) return []; const X = def(o.k), G = s.s2g?.[o.k]; if (!X || !G) return [];
  const d = o.ph === "in" ? X.intro : o.ph === "fin" ? (G.low ? X.fin.low : X.fin.ok) : o.ph === "af" ? (X.after || []).find((e) => e.id === o.id) : o.ph === "yr" ? (X.yr || []).find((e) => e.id === o.id) : (X.ev || []).find((e) => e.id === o.id);
  const c = d?.choices?.[i]; if (!c) return [];
  const p = c.check ? (okv ? c.ok : c.ng) || {} : c, out = [];
  const add = { ...((c.check ? p.add : c.add) || {}) }; // 판정 선택지는 성공·실패 갈래 쪽만 읽는다
  for (const [q, v] of Object.entries(add)) G.c[q] = Math.max(0, (G.c[q] || 0) + v);
  for (const f of [c.flag, p.flag].filter(Boolean)) G.f[f] = 1;
  const jx = c.jx || p.jx; if (jx?.mem && s.club?.kind) { const C = s.club, cap = CL.capOf ? CL.capOf(s) : 99, b = C.members; C.members = Math.min(Math.max(cap, b), b + jx.mem); C.peak = Math.max(C.peak || 0, C.members); if (C.members > b) out.push(`모임 회원 +${C.members - b}`); }
  if (c.run) { G.run = { m: c.run, t: s.t, cut: 1 }; const RD0 = X.run?.[c.run]; if (RD0) { log(s, `${X.tag}: ${RD0.n} 시작`, "work"); if (RD0.base) out.push(`${RD0.n}: 달마다 수입(오르내림 있음)`); } }
  if (G.run) {
    if (c.stop || p.stop) { G.run.off = s.t; out.push(`${X.run?.[G.run.m]?.n || "운영"} 정리`); }
    const pz = p.pause ?? c.pause; if (pz) { G.run.p = s.t + pz; out.push(`${pz}달 쉬어요`); }
    const ct = p.cut ?? c.cut; if (ct) { G.run.cut = Math.round((G.run.cut ?? 1) * ct * 100) / 100; if (X.run?.[G.run.m]?.base) out.push(`${X.lab} ×${ct}`); }
  }
  if (o.k === "club" && CL.mgEffect) out.push(...CL.mgEffect(s)); // 12-16 큰 모임 미니게임 점수(없으면 아무 일도 안 한다)
  if (o.ph === "fin") log(s, `${X.tag}: ${X.name} ${G.low ? "(작게)" : ""} 마무리`, "work");
  if (G.fin == null) { const g = goal(s, o.k), L = g ? g.items.filter((x, ix) => add[(X.items[ix] || {}).k]) : []; if (L.length) out.push(`${X.name} · ${L.map((x) => `${x.n} ${x.t || `${x.now}/${x.need}${x.u}`}`).join(" · ")}`); } // 오른 조건을 결과 줄에
  return out;
}
// 봇(sim/balance_bot.mjs): 판 씨앗 해시로 고르되 앞으로 나아가는 선택(조건을 올리거나 운영을 시작)을 65% 고른다
export function botPick(s, sc) {
  const L = sc?.choices || []; if (L.length < 2) return 0; const o = sc.s2g, X = o ? def(o.k) : null;
  const d = !X ? null : o.ph === "in" ? X.intro : o.ph === "fin" ? (s.s2g?.[o.k]?.low ? X.fin.low : X.fin.ok) : o.ph === "af" ? (X.after || []).find((e) => e.id === o.id) : o.ph === "yr" ? (X.yr || []).find((e) => e.id === o.id) : (X.ev || []).find((e) => e.id === o.id);
  const h = hn(`${s.seed}|s2gbot|${sc.id}`), fwd = (d?.choices || []).map((c, i) => ((c.add && Object.values(c.add).some((v) => v > 0)) || c.run || c.check ? i : -1)).filter((i) => i >= 0);
  const can = (i) => !(L[i]?.cost > 0) || s.cash >= L[i].cost * 2; // 봇은 그 돈의 두 배가 있을 때만 큰돈 선택지를 고른다(사람도 통장 바닥에서 새 지점을 내진 않는다)
  const F = fwd.filter(can), A = L.map((_, i) => i).filter(can);
  if (F.length && h % 100 < 65) return F[(h >>> 8) % F.length];
  return A.length ? A[(h >>> 4) % A.length] : (h >>> 4) % L.length;
}

// ───────── 시험(ui.js #auto18-<키>-s2_<단계>) ─────────
// 단계: yr<N>[ok|low|quit|off](해마다 작은 장면 N번째, 뒤 글자는 그 갈래로 맞춤 · 없으면 마무리 전) · goal(시작 장면을 본 뒤 보드) · intro · ev1~ev6(그 사건) · fin(조건을 다 채운 마무리) · finlow(작은 마무리) · af1~af4(마무리 뒤 이야기, 운영 갈래는 run_<갈래>) · done(마무리 뒤 보드)
export function forceEnd(s, k) {
  if (k === "club") { const C = s.club; if (!C) return false; if (!C.kind) C.kind = (CL.myKinds?.(s) || [])[0] || "wine"; C.members = Math.max(C.members || 0, CL.fullOf(s)); C.months = Math.max(C.months || 0, 40); C.lv = Math.max(C.lv || 0, 3); C.fullRun = Math.max(C.fullRun || 0, 24); if (D.CB_STAGE_ON) CL.stageTest(s, 4); }
  else if (k === "tarot") { if (!s.tarot) return false; s.tarot.lv = 5; if (D.TR_STAGE_ON) TR.stageTest(s, 5); }
  else if (k === "pr") { if (!s.pr) return false; if (PR.STG_ON) PR.stageTest(s, 4); }
  else if (k === "pioneer") { const T = s.pioneer; if (!T || !PN4()) return false; const g = T.groups?.[0]; if (g && !g.made) Object.assign(g, { hb: g.hb || "scent", nm: g.nm || "나만의 향", way: g.way || { w: "cafe", p: "work", m: "play" }, made: true, t0: g.t0 ?? s.t }); T.g = Math.max(T.g || 0, 5); } // 12-18 시험 주소: 1호 전문가로 맞춘다
  else if (k === "airbnb") { if (!s.ab) return false; if (D.AB_STAGE_ON) s.ab.stg = { ...(s.ab.stg || {}), sg: Math.max(3, s.ab.stg?.sg || 0), sn: Math.max(3, s.ab.stg?.sn || 0) }; } // 12-21 E 시험 주소: 3단계 이상으로
  else if (k === "ucafe") { if (!s.uc) return false; if (D.UC_STAGE_ON) s.uc.stg = { ...(s.uc.stg || {}), sg: 5, sn: 5, h: { ...(s.uc.stg?.h || {}), 5: s.uc.stg?.h?.[5] ?? s.t } }; }
  else if (k === "petsit") { if (!s.petsit) return false; if (D.PS_STAGE_ON) s.petsit.stg = { ...(s.petsit.stg || {}), sg: 3, sn: 3 }; }
  else if (k === "carwash") { if (!s.carwash) return false; if (D.CW_STAGE_ON) s.carwash.stg = { ...(s.carwash.stg || {}), sg: 4, sn: 4 }; }
  else if (k === "buying") { const B = s.buying; if (!B) return false; if ((B.mode || 1) < 4) { B.g = { ...(B.g || {}), deal: true }; B.mode = 4; B.proT = B.proT ?? s.t; B.renewT = B.renewT ?? s.t + 36; B.dl = Math.max(B.dl || 0, 2); } }
  else if (k === "cs") { if (!s.cs?.open) return false; if (D.CSDESK_ON) { CS.deskTestStage(s, 4); const c2 = s.cs.c2; if (c2?.open && !Object.keys(c2.open).some((x) => /:top$/.test(x))) c2.open["total:top"] = s.t; } else s.cs.lv = Math.max(s.cs.lv, D.CS_LEVELS.length); }
  return true;
}
export function demo(s, k, step) {
  const X = def(k); if (!X || !ON()) return null; forceEnd(s, k);
  if (s.s2g) delete s.s2g[k]; const G = start(s, k); G.nx = s.t; const run = (step.match(/run_([a-z]+)/) || [])[1];
  const evN = (n) => (X.ev || [])[Math.max(0, Math.min((X.ev || []).length - 1, n - 1))];
  const fillAll = () => { for (const it of X.items || []) if (it.k !== "$cash") G.c[it.k] = it.need; else s.cash = Math.max(s.cash, Math.round(it.need * pi(s)) + 500); };
  if (step === "intro") return nextScene(s, k, G);
  G.in = s.t - 1;
  { const m = step.match(/^yr(\d+)(ok|low|quit|off)?/); if (m) { const Y = X.yr || [], e = Y[Math.max(0, Math.min(Y.length - 1, +m[1] - 1))]; if (!e) return null; const g = m[2];
    if (g) { for (const q of X.ev || []) G.ev[q.id] = s.t - 12; for (const it of X.items || []) if (it.k !== "$cash") G.c[it.k] = it.need; G.fin = s.t - 6; G.low = g === "low" ? 1 : 0;
      const rk = run || Object.keys(X.run || {})[0]; if (g !== "quit" && rk && rk !== "none") G.run = { m: rk, t: s.t - 6, cut: 1, last: Math.round((X.run[rk]?.base || 0) * pi(s)), ...(g === "off" ? { off: s.t - 2 } : {}) }; }
    G.y = { [e.id]: s.t }; return mk(s, k, G, e, "yr"); } }
  if (step === "goal") { G.c[(X.items || [])[0]?.k] = 1; return null; }
  let m = step.match(/^ev(\d)/); if (m) { const n = +m[1]; for (let i = 1; i < n; i++) G.ev[evN(i).id] = s.t - (n - i); const e = evN(n); G.ev[e.id] = s.t; return mk(s, k, G, e, "ev"); }
  for (const e of X.ev || []) G.ev[e.id] = s.t - 6;
  if (step === "fin" || step === "finlow") { if (step === "fin") fillAll(); G.fin = s.t; G.low = step === "finlow" ? 1 : 0; return mk(s, k, G, G.low ? X.fin.low : X.fin.ok, "fin"); }
  fillAll(); G.fin = s.t - 2; G.low = 0;
  const rk = run || Object.keys(X.run || {})[0]; if (rk && rk !== "none") G.run = { m: rk, t: s.t - 2, cut: 1, last: Math.round((X.run[rk]?.base || 0) * pi(s)) };
  m = step.match(/^af(\d)/); if (m) { const A = (X.after || []).filter((e) => runOk(G, e)), e = A[Math.max(0, Math.min(A.length - 1, +m[1] - 1))]; if (!e) return null; G.af[e.id] = s.t; return mk(s, k, G, e, "af"); }
  return null; // done: 마무리 뒤 보드
}
