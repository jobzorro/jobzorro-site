// 취미 개척 2묶음(12-17 대표 "새로 만든 취미 길은 이벤트 빵빵하게" · "취미 개척 직업을 가져도 다른 취미 가져서 두 개의 모임장으로" · "취미 인물들은 부모임장이나 총무 같은 것도 시키고"):
// ① 유행이 오는 해(취미마다 계기가 다르고 온 뒤에만 알린다 · 방송 제의 고르기 · 원조 논쟁 · 지나도 이름값 바닥) ② 따라 하는 사람들(이름값 40부터 · 원조의 증거로 버티기 · 연합·대결)
// ③ 유명인이 배우러 온 날(이름값 60부터 · 넷 · 80이면 단골 유명인 레슨) ④ 모임장 두 개(강사부터 · 다른 취미로 한 모임 더 · 서로 손님을 조금 보낸다) ⑤ 운영진(부모임장·총무·홍보 담당·강사 보조, 단골 회원에게 맡긴다)
// 스위치 PN2_ON(defs.js, 끄면 1묶음과 같다. PIONEER_ON 이 꺼지면 같이 꺼진다). pioneer.js 가 이 파일을 부른다(순환 import: 이 파일 맨 위에서는 pioneer.js 값을 쓰지 않는다)
// 3묶음 자리: 운영진은 id 로 가리킨다. 가상 단골(T.mem, id "pm1"…)과 기존 게임 인물(T.ext[인물 id] = { gi, tr, rel }) 둘 다 받는다 → memOf(s, id)
// 저장(s.pioneer): bm 유행 · cp 따라 하는 모임 · ce 유명인 · mem 단골 · ext 관심 인물(3묶음) · pay 수고비 켬 · thxT 마지막 회식 달 · g2T 두 번째 모임 닫은 달 · groups[i].roles 운영진 · groups[1].meetM 이번 달 모임 수
import * as D from "../defs.js";
import { log, won, jo, CHAR } from "../core.js";
import * as SYN from "../syn.js";
import * as PN from "./pioneer.js";
import * as X from "./pioneer2_ev.js";
import * as HL from "../heroine.js"; // 12-17 QA: 멀리 간 인물은 회원에서 뺀다
import * as P3 from "./pioneer3.js"; // 12-17 3묶음: 원조의 증거에 '첫 세 명'(쓸 때만 꺼낸다)
export { X };

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const pi = (s) => SYN.pi(s);
const env = (k) => (typeof process !== "undefined" && process.env?.[k] ? JSON.parse(process.env[k]) : null);

// 손잡이(봇 시험: PN2B='{"boom":{"p":0.03}}')
export const P2B = {
  evAdd: 0.06, // 사건이 조금 더 자주(1묶음 0.3 → 0.36)
  boom: { small: 30, smallK: 0.4, hook: 0.45, from: 54, p: 0.02, p2: 0.012, gap2: 60, force: 150, pf: 0.08, tvK: 1.25, tvFm: 8, prK: 1.12, prFm: 5, calmK: 0.9, calmFans: 0.2, cash: 1.1, Qx: 0.05, floor: 0.75, legacy: 0.15, dsp: [2, 4] },
  cp: { fm: 40, p: 0.025, gap: 20, max: 3, str: [0.25, 0.45], tvStr: 0.55, fresh: 0.4, Q: 0.35, fade: 0.01, allyFresh: 0.025, allyQ: 0 },
  ce: { fm: 60, p: 0.05, gap: 8, Qb: 0.15, regFm: 80, regP: 0.06, regPay: 30, regEnd: 65, regHp: 2, reAsk: 24 },
  role: { mk: [6, 12, 20, 30, 45, 60], max: 6, rel0: 55, pay: X.ROLE_PAY, payRel: 1.5, drift: 0.8, thx: 12, thxCost: 3, quit: 20, g: 2, cover: [1, 1, 2], missW: [0.6, 0.45, 0.3], vAtt: 0.75, vFee: 0.85, cut: [0.03, 0.08, 0.12], rc: [1.04, 1.08, 1.12], wom: [1.01, 1.03, 1.05], cls: [0, 1, 1], crs: [1, 1, 2], cap: [2, 3, 4], split: 0.015 },
  two: { g: 3, fans: 15, meets: 2, fee: 0.25, cross: 0.025, Qw: 0.15, fm: 0.35, reopen: 12 }, /* 12-17 3묶음 밸런스: fee 0.42→0.25 · Qw 0.25→0.15 · fm 0.5→0.35(두 모임이 혼자보다 +8~10%p라 +3~5%p로. 640판 평생 투잡 수입: 혼자보다 +4천만 원 → 약 +2천만 원 목표) */
};
{ const o = env("PN2B"); if (o) for (const [k, v] of Object.entries(o)) if (v && typeof v === "object" && !Array.isArray(v) && P2B[k]) Object.assign(P2B[k], v); else P2B[k] = v; }

// ───────── 상태 ─────────
export function ensure(T) {
  if (!T) return T;
  T.bm = T.bm || { n: 0, on: null, passed: 0, last: -99, floor: 0, leg: 0, tv: 0 };
  T.cp = T.cp || { L: [], last: -99, n: 0 };
  T.ce = T.ce || { seen: {}, last: -99, reg: null, regT: null, fond: {}, n: 0, askT: -99 };
  T.mem = T.mem || []; T.ext = T.ext || {}; if (T.pay == null) T.pay = 0;
  for (const g of T.groups || []) if (g) { g.roles = g.roles || {}; if (g.meetM == null) g.meetM = 0; }
  if ((T.v || 1) < 2) T.v = 2;
  return T;
}
const st = (s) => ensure(s.pioneer);
export const g2 = (s) => s.pioneer?.groups?.[1] || null;
const gOf = (s, gi) => s.pioneer?.groups?.[gi] || null;
const NM = (g) => `「${g?.nm || "내 모임"}」`;
const hasEv = (scenes) => scenes.some((x) => x.kind === "event");
// 문의 더하기: 상한(cap)까지만 더하고, 이미 상한보다 많으면 깎지 않는다(유행 때 올린 문의를 같은 달에 잘라 내지 않게)
const addQ = (T, v, cap) => { T.Q = Math.max(T.Q, Math.min(cap, T.Q + v)); };
export const qCap = (s) => 40 * boomK(s);
const hashN = (x) => { let h = 7; for (const c of String(x)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// ───────── 단골·운영진 ─────────
// 역할 맡는 사람: 가상 단골(T.mem) 또는 기존 인물(T.ext[id], 3묶음). 돌려주는 꼴 { id, nm, tr, rel, gi, ext? }
export function memOf(s, id) {
  const T = s.pioneer; if (!id || !T) return null;
  const m = (T.mem || []).find((x) => x.id === id); if (m) return m.gone ? null : m;
  const e = T.ext?.[id], c = CHAR[id]; if (e && c && !e.gone && s.rel?.[id]?.gone == null && !HL.isAway(s, id)) return { id, nm: c.name, tr: e.tr || "steady", rel: e.rel ?? 60, gi: e.gi ?? 0, ext: 1 };
  return null;
}
export const membersOf = (s, gi) => { const T = s.pioneer; return [...(T.mem || []).filter((m) => m.gi === gi && !m.gone), ...Object.keys(T.ext || {}).map((id) => memOf(s, id)).filter((m) => m && m.gi === gi)]; };
export const relOf = (s, id) => memOf(s, id)?.rel ?? 0;
export function relAdd(s, id, v) { const T = s.pioneer, m = (T.mem || []).find((x) => x.id === id); if (m) m.rel = clamp((m.rel || 0) + v, 0, 100); else if (T.ext?.[id]) T.ext[id].rel = clamp((T.ext[id].rel ?? 60) + v, 0, 100); }
export const fitOf = (m, role) => (m ? X.TRAIT[m.tr]?.fit?.[role] ?? 0 : 0);
export const holder = (s, gi, role) => memOf(s, gOf(s, gi)?.roles?.[role]);
export const roleOf = (s, id) => { for (const [gi, g] of (s.pioneer?.groups || []).entries()) for (const [r, x] of Object.entries(g?.roles || {})) if (x === id) return [gi, r]; return null; };
// 역할 힘: 0 안 맞음 · 1 보통 · 2 잘 맞음(사이가 나쁘면 한 칸 내려간다) · −1 맡은 사람 없음
export function lvOf(s, gi, role) { if (!D.PN2_ON) return -1; const m = holder(s, gi, role); if (!m) return -1; const lv = fitOf(m, role) + 1; return m.rel < 35 ? Math.max(0, lv - 1) : lv; }
export const holders = (s) => { const L = []; (s.pioneer?.groups || []).forEach((g, gi) => { for (const r of Object.keys(X.ROLES)) { const m = holder(s, gi, r); if (m) L.push([gi, r, m]); } }); return L; };
const roleAny = (s, role) => holders(s).find((x) => x[1] === role)?.[2] || null;
const RB = () => P2B.role;
// 1묶음 계산에 곱하는 값
export const costK = (s, gi = 0) => { const lv = lvOf(s, gi, "treas"); return lv < 0 ? 1 : 1 - RB().cut[lv] * (PN.isOld(s) ? 0.5 : 1); }; // 다니던 취미 길은 원래 장부가 커서 반만
export const rcK = (s, gi = 0) => { const lv = lvOf(s, gi, "pr"); return lv < 0 ? 1 : RB().rc[lv]; };
export const womK = (s, gi = 0) => { const lv = lvOf(s, gi, "pr"); return lv < 0 ? 1 : RB().wom[lv]; };
export const asstN = (s, gi, kind) => { const lv = lvOf(s, gi, "asst"); return lv < 0 || (kind !== "cap" && PN.isOld(s)) ? 0 : RB()[kind][lv]; }; // 다니던 취미 길은 클래스 자리를 안 늘린다(모임 자리만)
// 내가 못 연 모임: 부모임장이 대신 연다. 돌려주는 값 = 사람이 흩어지는 데 칠 '못 연 횟수'
export function missOf(s, gi, missed) {
  if (!missed || !D.PN2_ON) return missed; const g = gOf(s, gi), lv = lvOf(s, gi, "vice"); if (lv < 0 || !g) return missed;
  const B = RB(), cov = Math.min(missed, B.cover[lv]), W = PN.wayOf(g), att = Math.min(gi ? cap2(s) : PN.capOf(s), Math.round(g.fans * PN.PN_BAL.show * W.m.show * PN.winterOff(s, g) * B.vAtt));
  if (att > 0) { const fee = gi ? fee2(s) : PN.feeOf(s), mat = gi ? mat2(s) : PN.matOf(s), ven = gi ? ven2(s) : PN.venueOf(s), rev = cov * att * fee * B.vFee, cost = cov * (att * mat + ven) * costK(s, gi); PN.book(s, "inc", PN.MN.fee, rev); PN.book(s, "exp", PN.MN.mat, cost); if (gi) { g.mo = g.mo || { inc: 0, exp: 0 }; g.mo.inc += rev; g.mo.exp += cost; } g._vc = cov; }
  return missed - cov * (1 - B.missW[lv]);
}

// ───────── 글 채우기 ─────────
const J = { 을: ["을", "를"], 이: ["이", "가"], 은: ["은", "는"], 과: ["과", "와"], 으로: ["으로", "로"], 이랑: ["이랑", "랑"] };
export function fmt(s, x) {
  const T = s.pioneer, g0 = PN.grp(s), c = cpNow(s), ce = X.CELEB.find((k) => k.id === T?.ce?.reg) || X.CELEB.filter((k) => T?.ce?.seen?.[k.id] != null).sort((a, b) => T.ce.seen[b.id] - T.ce.seen[a.id])[0], rn = (r) => { const m = roleAny(s, r); return m ? `${m.nm} 씨` : "운영진"; };
  const W = { nm: NM(g0), nm2: NM(g2(s)), cp: c ? `「${c.nm}」` : "「비슷한 모임」", cpw: c ? `${c.who} 씨` : "그 운영자", vice: rn("vice"), treas: rn("treas"), pr: rn("pr"), asst: rn("asst"), celeb: ce?.nm || "그 유명인", hob: PN.hobOf(g0)?.n || "이 취미" };
  return String(x ?? "").replace(/\{([a-z0-9]+)(?::([가-힣]+))?\}/g, (m, k, p) => { const w = W[k]; if (w == null) return m; return p && J[p] ? jo(w, J[p][0], J[p][1]) : w; });
}
const fmtEv = (s, e) => ({ ...e, t: fmt(s, e.t), x: fmt(s, e.x), c: e.c.map((c) => (c.check ? { ...c, t: fmt(s, c.t), ok: { ...c.ok, text: fmt(s, c.ok.text) }, ng: { ...c.ng, text: fmt(s, c.ng.text) } } : { ...c, t: fmt(s, c.t), text: fmt(s, c.text) })) });
// 사건 고르기 통에 넣을 것(조건이 맞는 것만)
export function evPool(s) {
  const T = st(s), c = cpNow(s), H = holders(s), g0 = PN.grp(s);
  const ok = (n) => (n === "boom" ? !!T.bm.on : n === "tv" ? !!T.bm.on?.tv : n === "cp" ? !!c : n === "ally" ? c?.mode === "ally" : n === "celeb" ? T.ce.n > 0 : n === "creg" ? !!T.ce.reg : n === "notreas" ? !roleAny(s, "treas") && g0.fans >= 15 : n === "roles2" ? H.length >= 2 : n === "roles1" ? H.length >= 1 : n === "two" ? !!g2(s)?.made : /^r:/.test(n) ? !!roleAny(s, n.slice(2)) : false);
  return X.EV2.filter((e) => ok(e.need)).map((e) => fmtEv(s, e));
}
export const evById = (s, id) => { const e = X.EV2.find((x) => x.id === id); return e ? fmtEv(s, e) : null; };

// ───────── ① 유행 ─────────
export function boomShape(s) { const o = s.pioneer?.bm?.on; if (!o) return 0; const a = s.t - o.t0, L = o.L; if (a < 0) return 0; return a < L * 0.3 ? 0.55 + 1.5 * a / L : a < L * 0.7 ? 1 : Math.max(0.3, 1 - (a - 0.7 * L) / (0.3 * L) * 0.7); }
export const boomK = (s) => { const o = s.pioneer?.bm?.on; return o ? 1 + (o.k - 1) * boomShape(s) : 1; };
// 1묶음 계산(문의·키트·모집·입소문·이름값)에 곱하는 값: 유행 배율을 조금 눌러서(hook) 쓴다. 유행 특수 돈과 문의 폭발은 boomK 그대로
export const hookK = (s) => 1 + (boomK(s) - 1) * P2B.boom.hook;
export const boomPassed = (s) => (PN.isOld(s) ? (s.pioneer?.studs || 0) >= PN.PN_BAL.g5.studs : (s.pioneer?.bm?.passed || 0) >= 1);
export function boomScene(s) {
  const g = PN.grp(s), H = X.BOOM[g?.hb] || X.BOOM.vibe, pr = roleAny(s, "pr");
  return { kind: "event", tag: "취미 개척 · 유행", title: H.t, text: fmt(s, H.x) + "\n\n" + H.tv, bg: "studio", ...(D.PN4_ON ? { cine: "pn_boom" } : {}), /* 12-18 4묶음 화보 */ onChoose: "pn_boom",
    choices: [{ t: "제의를 받는다(방송·화제 영상)", eff: {}, text: "" }, { t: "제의는 사양하고 모임을 넓힌다", eff: {}, text: "" }, ...(pr ? [{ t: `홍보 담당 ${pr.nm} 씨를 대신 내보낸다`, eff: {}, text: "" }] : [])] };
}
function boomTick(s, r, notes, scenes) {
  const T = s.pioneer, g = PN.grp(s), BB = P2B.boom, H = X.BOOM[g.hb]; if (!H || g.old) return;
  const o = T.bm.on;
  if (o) {
    const kN = boomK(s), G = PN.stageOf(s);
    PN.book(s, "inc", X.MN2.boom, T.fame * BB.cash * (kN - 1) * pi(s));
    if (G >= 3) addQ(T, T.fame * BB.Qx * (kN - 1), 40 * kN);
    if (o.dsp != null && s.t >= o.dsp) { if (hasEv(scenes)) o.dsp = s.t + 1; else { delete o.dsp; const c = cpMake(s, r, cpNow(s) ? null : rivalNm(s), P2B.cp.tvStr); if (c) scenes.push(cpScene(s, c, true)); } }
    if (s.t - o.t0 >= o.L) { T.bm.passed++; T.bm.last = s.t; T.bm.floor = Math.max(T.bm.floor, T.fame * BB.floor); T.bm.leg += BB.legacy; T.bm.on = null;
      log(s, `「${g.nm}」 유행이 지나갔다. 이름은 남았다.`, "work");
      scenes.push({ kind: "story", tag: "취미 개척 · 유행", title: "유행이 지나간 자리", text: `${fmt(s, r.pick(X.BOOM_END))}\n\n남은 사람 ${g.fans}명. 이름값은 '${PN.cellOf(PN.FAME_CELLS, T.fame)}'에 머물렀다.`, bg: "studio", choices: [{ t: "확인", eff: {}, text: "" }] }); }
    return;
  }
  if (T.bm.n >= 2 || T.months < BB.from) return;
  const p = (T.bm.n === 0 ? (T.months >= BB.force ? BB.pf : BB.p) : s.t - T.bm.last >= BB.gap2 ? BB.p2 : 0) * (g.fans < BB.small ? BB.smallK : 1); // 사람 30명 밑의 작은 모임은 유행이 덜 온다
  if (!p || hasEv(scenes) || !r.chance(p)) return;
  T.bm.on = { t0: s.t, L: Math.round(H.len * r.range(0.85, 1.2)), k: 1 + (H.k - 1) * r.range(0.7, 1.3) * (T.bm.n ? 0.8 : 1) };
  T.bm.n++; scenes.push(boomScene(s)); log(s, `「${g.nm}」 유행이 왔다. 계기는 ${H.why}.`, "work");
}

// ───────── ② 따라 하는 사람들 ─────────
export const cpNow = (s) => (s.pioneer?.cp?.L || []).find((c) => !c.gone) || null;
export function cpMake(s, r, who, str) {
  const T = s.pioneer, g = PN.grp(s), used = T.cp.L.map((c) => c.nm), L = X.CP_NM.map((f) => f(g.nm)).filter((n) => !used.includes(n)), old = cpNow(s);
  if (old) { old.str = Math.min(0.9, old.str + 0.15); if (old.mode === "ally") old.mode = null; return old; } // 이미 있으면 그 모임이 세진다
  const usedW = new Set(T.cp.L.map((x) => x.who)), W2 = X.RUN2.filter((n) => !usedW.has(n)), W = W2.length ? W2 : X.RUN2;
  const c = { id: T.cp.n++, nm: r ? r.pick(L.length ? L : [g.nm + " 2호"]) : L[0] || g.nm + " 2호", who: who || (r ? r.pick(W) : W[0]), t: s.t, str: Math.round(str * 100) / 100, mode: null };
  T.cp.L.push(c); T.cp.last = s.t; return c;
}
// 처음 따라 하는 사람은 공하람. 한 번 나온 뒤(간판을 내렸어도)로는 다른 가상 운영자
const rivalNm = (s) => ((s.pioneer.cp.L || []).some((x) => x.who === X.RIVAL.nm) ? null : X.RIVAL.nm);
// 원조의 증거: 오래 한 기록 · 첫 수강생 · 책 · 유행 넘김 · 내가 만든 세상
export function originOf(s) {
  const T = s.pioneer, g = PN.grp(s), mo = g?.t0 != null ? Math.max(1, s.t - g.t0) : 1, y = Math.floor(mo / 12), ups = Object.values(T.up || {}).reduce((a, b) => a + b, 0);
  const it = [[y ? `만든 지 ${y}년` : `만든 지 ${mo}달`, Math.min(40, y * 4)], [`첫 수강생부터 ${Math.floor(T.studs)}명`, Math.min(30, T.studs / 15)], ...(T.bookOut ? [["내 이름이 박힌 책", 20]] : []), ...(T.bm?.passed ? [["유행을 넘긴 기록", 10]] : []), ...(ups ? [[`회원 의견으로 키운 ${ups}칸`, ups]] : []), ...(D.PN3_ON ? P3.originAdd(s) : [])];
  return { L: it.map((x) => x[0]), v: Math.round(it.reduce((a, x) => a + x[1], 0)) };
}
export const duelP = (s, c) => clamp(0.2 + originOf(s).v / 100 - (c?.str || 0) * 0.4, 0.15, 0.9);
export function cpScene(s, c, tv) {
  const O = originOf(s), p = Math.round(duelP(s, c) * 100), cn = `「${c.nm}」`;
  const text = tv ? `방송이 나가고 몇 달. 비슷한 모임이 우르르 생겼다. 그중 제일 큰 ${jo(cn, "이", "가")} '우리가 원조'라는 글을 올렸다. 운영자는 ${c.who} 씨.` : `옆 동네에 ${jo(cn, "이", "가")} 생겼다. 운영자는 ${c.who} 씨. 공지 글이 내 것과 쉼표 위치까지 같다.`;
  return { kind: "event", tag: "취미 개척 · 따라 하는 사람", title: tv ? "원조 논쟁" : "비슷한 모임이 생겼다", ...(c.who === X.RIVAL.nm && CHAR[X.RIVAL.cid] ? { who: X.RIVAL.cid } : {}), text: `${text}\n\n원조의 증거: ${O.L.join(" · ")}`, bg: "studio", onChoose: "pn_cp",
    choices: [{ t: "손을 내민다(연합)", eff: {}, text: "" }, { t: `${tv ? "원조 기록을 공개한다" : "원조라고 맞선다"}(될 것 같은 정도 ${p}%)`, eff: {}, text: "" }, { t: "말을 아끼고 지켜본다", eff: {}, text: "" }] };
}
function cpTick(s, r, notes, scenes) {
  const T = s.pioneer, g = PN.grp(s), CB = P2B.cp, G = PN.stageOf(s), c = cpNow(s);
  if (c) {
    if (c.mode === "ally") { g.fresh += Math.round(g.fans * CB.allyFresh); if (G >= 3) T.Q *= 1 + CB.allyQ; return; }
    g.fresh = Math.round(g.fresh * (1 - CB.fresh * c.str)); if (G >= 3) T.Q *= 1 - CB.Q * c.str;
    c.str = Math.round((c.str - CB.fade * (1 + originOf(s).v / 60)) * 1000) / 1000;
    if (c.str <= 0.03) { c.gone = s.t; notes.push(`취미 개척: ${jo(`「${c.nm}」`, "이", "가")} 조용히 간판을 내렸다. 원조가 남았다.`); }
    return;
  }
  if (PN.isOld(s) || T.fame < CB.fm || T.cp.n >= CB.max || s.t - T.cp.last < CB.gap || hasEv(scenes) || !r.chance(CB.p)) return;
  const n = cpMake(s, r, rivalNm(s), r.range(CB.str[0], CB.str[1])); scenes.push(cpScene(s, n));
}

// ───────── ③ 유명인 ─────────
export const celebOf = (id) => X.CELEB.find((c) => c.id === id) || null;
export const regPayOf = (s) => Math.round(P2B.ce.regPay * (Math.max(s.pioneer?.fame || 0, P2B.ce.regFm) / 80) * PN.oldK(s) * pi(s)); // 단골 유명인 레슨비(한 달)
function ceScene(s, c) {
  return { kind: "event", tag: "취미 개척 · 유명인", ...(D.PN4_ON ? { cine: "pn_celeb" } : {}), /* 12-18 4묶음 화보 */ title: `${c.job} ${jo(c.nm, "이", "가")} 배우러 왔다`, text: fmt(s, D.PN3_ON && s.rel?.[c.cid || c.id] && X.CELEB_KNOWN?.[c.id] ? X.CELEB_KNOWN[c.id] : c.x), bg: "studio", ...(CHAR[c.cid || c.id] ? { who: c.cid || c.id } : {}), /* 12-17 3묶음: 이미 아는 사이면 "어? 여기서 보네" 글 · 석다온은 c164 얼굴 */ onChoose: "pn_ce", pnCe: c.id,
    choices: [{ t: "같이 찍은 사진을 올려도 될지 묻는다", eff: {}, text: "" }, { t: "다른 회원처럼 똑같이 대한다", eff: {}, text: "" }] };
}
function cregScene(s, c) {
  return { kind: "event", tag: "취미 개척 · 유명인", title: "단골 유명인", text: `${c.nm}에게서 연락이 왔다. "한 달에 두 번, 개인 레슨 받을 수 있을까요? 일정은 제가 맞출게요."\n\n레슨비는 한 달에 ${won(regPayOf(s))}쯤. 대신 저녁이 그만큼 빠듯해진다(스태미너 달마다 −${P2B.ce.regHp}).`, bg: "studio", ...(CHAR[c.cid || c.id] ? { who: c.cid || c.id } : {}), onChoose: "pn_creg", pnCe: c.id,
    choices: [{ t: "맡는다", eff: {}, text: "" }, { t: "모임이 먼저라며 사양한다", eff: {}, text: "" }] };
}
function ceTick(s, r, notes, scenes) {
  const T = s.pioneer, CE = P2B.ce, C = T.ce;
  if (C.reg) { if (T.fame < CE.regEnd) { notes.push(`취미 개척: ${celebOf(C.reg)?.nm || "단골 유명인"} 레슨이 끝났다. "또 올게요."`); C.reg = null; } else { const pay = CE.regPay * (T.fame / 80) * PN.oldK(s) * pi(s); PN.book(s, "inc", X.MN2.celeb, pay); s.hp = Math.max(0, s.hp - CE.regHp); C.lastPay = Math.round(pay); if (T.months % 6 === 0) notes.push(`취미 개척: ${celebOf(C.reg)?.nm || "단골 유명인"} 개인 레슨비 ${won(Math.round(pay))} · 스태미너 −${CE.regHp}`); } }
  if (hasEv(scenes)) return;
  const left = X.CELEB.filter((c) => C.seen[c.id] == null);
  if (T.fame >= CE.fm && left.length && s.t - C.last >= CE.gap && r.chance(CE.p * (T.bm?.on ? 2 : 1))) { const c = r.pick(left); C.seen[c.id] = s.t; C.last = s.t; C.n++; scenes.push(ceScene(s, c)); return; }
  if (!C.reg && C.n && !PN.isOld(s) && T.fame >= CE.regFm && s.t - C.askT >= CE.reAsk && r.chance(CE.regP * (Object.keys(C.fond).length ? 2 : 1))) { const ids = Object.keys(C.fond).length ? Object.keys(C.fond) : Object.keys(C.seen); C.askT = s.t; scenes.push(cregScene(s, celebOf(r.pick(ids)) || X.CELEB[0])); }
}

// ───────── ④ 두 번째 모임 ─────────
const TB = () => P2B.two;
const k1 = (s, g) => (g?.old ? (PN.atCo(s) ? PN.OLD.side : PN.OLD.full) : 1);
export const fee2 = (s) => { const g = g2(s), W = PN.wayOf(g), H = PN.hobOf(g), B = PN.PN_BAL; return Math.round((B.fee[Math.min(3, PN.gradeOf(s))] * B.feeStep[g.fi || 0] * W.p.fee * (W.w.fee || 1) * k1(s, g) * TB().fee + ((H?.mat || 0) + W.w.per) * B.matPass) * pi(s) * 10) / 10; };
export const mat2 = (s) => { const g = g2(s), W = PN.wayOf(g), H = PN.hobOf(g); return Math.round(((H?.mat || 0) + W.w.per) * pi(s) * 10) / 10; };
export const ven2 = (s) => Math.round(PN.wayOf(g2(s)).w.ven * pi(s) * 10) / 10;
export const cap2 = (s) => PN.wayOf(g2(s)).w.cap + asstN(s, 1, "cap");
export function cands2(s) { const g0 = PN.grp(s); return [...PN.cards(s).filter((k) => k !== (g0?.old ? null : g0?.hb)).slice(0, 2), ...PN.oldCards(s).filter((k) => !(g0?.old && k === g0.hb)).map((k) => "old:" + k)]; }
export function open2Why(s) { const T = s.pioneer, g0 = PN.grp(s); if (!D.PN2_ON) return "없음"; if (g2(s)?.hb) return "이미 있어요"; if (PN.stageOf(s) < TB().g) return `${PN.GR[TB().g]}부터`; if ((g0?.fans || 0) < TB().fans) return `첫 모임 사람 ${TB().fans}명부터`; if (s.t - (T.g2T ?? -99) < TB().reopen) return "닫은 지 얼마 안 됐어요"; return null; }
function meet2(s, r, boost) {
  const T = s.pioneer, g = g2(s), H = PN.hobOf(g), W = PN.wayOf(g), B = PN.PN_BAL; g.meetM++; g.meets++;
  const show = B.show * W.m.show * PN.winterOff(s, g), base = g.fans * show, att = Math.min(cap2(s), Math.round(base * r.range(0.75, 1.25) + g.fresh * 0.8 * (H.shy || 1) * r.range(0.6, 1.1)));
  if (att <= 0) return { lines: [`${NM(g)} 오늘 온 사람 0명`, `이번 달 ${g.meetM}/${TB().meets}`], msg: r.pick(["둘째 모임 첫날. 의자만 반듯했다.", "아무도 안 왔다. 첫 모임 때 생각이 나서 웃었다."]) };
  const fresh = Math.min(g.fresh, Math.max(0, att - Math.round(base))); g.fresh -= fresh; g._conv = (g._conv || 0) + fresh;
  const rev = att * fee2(s), cost = (att * mat2(s) + ven2(s)) * costK(s, 1); PN.book(s, "inc", PN.MN.fee, rev); PN.book(s, "exp", PN.MN.mat, cost); g.mo = g.mo || { inc: 0, exp: 0 }; g.mo.inc += rev; g.mo.exp += cost;
  PN.addFame(s, B.fmMeet * att / 5 * TB().fm * boost);
  return { lines: [`${NM(g)} 온 사람 ${att}명${fresh ? ` (처음 ${fresh}명)` : ""}`, `참가비 ${won(Math.round(rev))} · 재료·장소 −${won(Math.round(cost))}`, `이번 달 ${g.meetM}/${TB().meets}`], msg: r.pick(["첫 모임 회원 하나가 구경 왔다가 눌러앉았다.", "여기 사람들은 또 다르다. 같은 사람이 여는데도.", "끝나고 한 명이 물었다. \"저쪽 모임도 가 봐도 돼요?\""]) };
}
function rc2(s, r, card, boost) {
  const T = s.pioneer, g = g2(s), H = PN.hobOf(g), W = PN.wayOf(g), C = PN.RECRUIT[card], same = T.rcLast === card, n0 = T.rcN[card] || 0; T.rcT = s.t; T.rcLast = card; T.rcN[card] = n0 + 1;
  if (C.cost) PN.book(s, "exp", PN.MN.ad, C.cost * pi(s)); if (C.hp) s.hp = Math.max(0, s.hp - C.hp); if (C.co) s.co.eye = Math.min(100, (s.co.eye || 0) + 1);
  let k = C.base * (C.w[g.way.w] || 1) * (C.p[g.way.p] || 1) * PN.stK(s, C.st) * W.p.grow * W.m.grow * PN.fitK(g, H) * (card === "friend" ? 1 : H.shy || 1) * (same ? 0.8 : 1) * (C.co ? Math.max(0.3, 0.6 ** n0) : 1) * (1 + T.fame / 90) * rcK(s, 1) * boost;
  if (card === "video") k *= (W.w.vid || 1) * (W.p.vid || 1) * H.vid;
  const n = Math.max(0, Math.round(k * r.range(0.7, 1.3))); g.fresh += n;
  return { lines: [`${C.ic} ${C.n} · ${NM(g)}: 관심 보인 사람 +${n}`, ...(same ? ["같은 카드라 효과 조금 ↓"] : [])], msg: `${NM(g)} 모집 글에 첫 모임 이야기를 한 줄 붙였다. "그 사람이 여는 모임이래."` };
}
function twoTick(s, r, notes) {
  const T = s.pioneer, g = g2(s); if (!g?.made) return; const g0 = PN.grp(s), B = PN.PN_BAL, H = PN.hobOf(g), W = PN.wayOf(g), tb = TB();
  const missed = Math.max(0, tb.meets - g.meetM), miss = missOf(s, 1, missed) / tb.meets;
  const conv = g._conv || 0, keep = clamp(B.keep * (W.p.keep || 1) * PN.fitK(g, H), 0.1, 0.95), stay = Math.round(conv * keep * r.range(0.8, 1.2));
  const churnR = (B.churn + B.miss * miss + B.feeChurn * (g.fi || 0)) * (W.m.churn || 1) / (W.p.keep || 1), out = Math.round(g.fans * churnR * r.range(0.6, 1.4));
  g.fans = Math.max(0, g.fans + stay - out);
  const x = Math.round(g0.fans * tb.cross * r.range(0.5, 1.5)), y = Math.round(g.fans * tb.cross * r.range(0.5, 1.5)); // 두 모임이 서로 손님을 조금 보낸다(첫 모임 → 둘째 x · 둘째 → 첫 모임 y)
  g.fresh = Math.round(g.fresh * B.freshCarry + g.fans * B.wom * W.p.grow * W.m.grow * (1 + T.fame / 60) * PN.winterOff(s, g) * womK(s, 1)) + x; g0.fresh += y;
  if (PN.stageOf(s) >= 3) addQ(T, g.fans * B.Q.fans * tb.Qw, qCap(s));
  g.last = { fans: g.fans, inN: stay, outN: out, meets: g.meetM, vc: g._vc || 0, x, y, profit: Math.round((g.mo?.inc || 0) - (g.mo?.exp || 0)) }; g._conv = 0; delete g._vc; g.mo = { inc: 0, exp: 0 }; g.meetM = 0;
  if (missed >= 1 && T.months % 2 === 0) notes.push(`취미 개척: ${NM(g)} 모임을 이번 달 ${missed}번 못 열었어요.${g.last.vc ? ` 부모임장이 ${g.last.vc}번 대신 열었어요.` : ""}`);
}

// ───────── ⑤ 운영진 ─────────
function splitScene(s, gi, m) {
  const p = Math.round(clamp(0.3 + m.rel / 150 + (s.st?.charm || 0) / 300, 0.2, 0.85) * 100);
  return { kind: "event", tag: "취미 개척 · 운영진", title: "부모임장의 고백", text: `부모임장 ${m.nm} 씨가 할 말이 있다며 커피를 샀다. 한참 컵만 돌리다 말했다.\n\n"저… 따로 모임을 하나 차려 보려고요. 배운 대로, 제 방식으로요."`, bg: "studio", onChoose: "pn_split", pnM: m.id, pnG: gi,
    choices: [{ t: "응원한다. 연합하자고 손을 내민다", eff: {}, text: "" }, { t: `붙잡는다(될 것 같은 정도 ${p}%)`, eff: {}, text: "", pnP: p }, { t: "조용히 보내 준다", eff: {}, text: "" }] };
}
function roleTick(s, r, notes, scenes) {
  const T = s.pioneer, B = RB(), P = pi(s);
  // 단골이 생긴다(모이는 사람이 늘 때마다 한 명씩 이름이 붙는다)
  T.groups.forEach((g, gi) => {
    if (!g?.made) return; const n = T.mem.filter((m) => m.gi === gi && !m.gone).length + (D.PN3_ON ? Object.values(T.ext || {}).filter((x) => x.gi === gi && !x.gone).length : 0); /* 12-17 3묶음: 찾아온 기존 인물도 단골 자리를 하나씩 차지한다(가상 단골이 덜 생긴다) */ if (n >= B.max || g.fans < B.mk[n]) return;
    const used = new Set(T.mem.filter((m) => !m.gone).map((m) => m.nm)), L = X.MEM.filter((m) => !used.has(m.nm)); if (!L.length) return; // 떠난 사람 이름은 다시 쓸 수 있다(지금 있는 사람과만 안 겹치게)
    const b = r.pick(L), whoL = PN.WHO[g.way?.p] || PN.WHO.work, m = { id: "pm" + (T.mem.length + 1), nm: b.nm, tr: b.tr, gi, rel: B.rel0 + r.int(-5, 10), t: s.t, who: r.pick(whoL) };
    T.mem.push(m); notes.push(`취미 개척: 단골이 생겼다 · ${m.who} ${m.nm} 씨(${X.TRAIT[m.tr].n})`);
  });
  // 운영진과의 사이: 수고비를 주면 좋아지고, 오래 고마움을 안 보이면 조금씩 식는다
  let paid = 0;
  T.groups.forEach((g, gi) => {
    for (const [role, id] of Object.entries(g?.roles || {})) {
      const m = memOf(s, id); if (!m) { delete g.roles[role]; continue; }
      let d = T.pay ? B.payRel : s.t - (T.thxT ?? -99) > 6 ? -B.drift : 0; if (fitOf(m, role) < 0) d -= 0.4; relAdd(s, id, d); if (T.pay) paid++;
      if (relOf(s, id) < B.quit) { delete g.roles[role]; relAdd(s, id, 15); notes.push(`취미 개척: ${m.nm} 씨가 ${X.ROLES[role].n} 자리를 내려놓았다. "조금 쉬고 싶어요."`); }
    }
  });
  if (paid) PN.book(s, "exp", X.MN2.pay, paid * B.pay * P);
  // 욕심 많은 부모임장은 언젠가 따로 나가 모임을 차리려 한다(따라 하는 사람과 이어진다)
  if (hasEv(scenes) || PN.isOld(s) || cpNow(s) || T.fame < P2B.cp.fm || PN.stageOf(s) < 3) return;
  for (const gi of [0, 1]) { const m = holder(s, gi, "vice"); if (m && !m.ext && X.TRAIT[m.tr]?.split && m.rel < 75 && r.chance(B.split)) { scenes.push(splitScene(s, gi, m)); return; } }
}

// ───────── 달 마감(pioneer.js month 가 부른다) ─────────
export function month(s, r, notes, scenes) {
  const T = st(s);
  if (T.bm.floor) T.fame = Math.max(T.fame, Math.min(100, T.bm.floor)); // 유행이 지나도 이름값 바닥이 남는다
  roleTick(s, r, notes, scenes);
  boomTick(s, r, notes, scenes);
  cpTick(s, r, notes, scenes);
  ceTick(s, r, notes, scenes);
  twoTick(s, r, notes);
  if (T.bm.leg && PN.stageOf(s) >= 3) addQ(T, PN.PN_BAL.Q.base * T.bm.leg * 2, qCap(s)); // 유행 뒤에도 문의 바닥이 조금 높다
}
export function todos(s, t) {
  const T = s.pioneer, g = g2(s);
  if (g?.hb && !g.made) t.push({ lv: 1, text: "취미 개척: 두 번째 모임 이름 짓기" });
  else if (g?.made && g.meetM < TB().meets) t.push({ lv: 1, text: `취미 개척: ${NM(g)} 모임 ${g.meetM}/${TB().meets}` });
  if (PN.stageOf(s) >= RB().g && membersOf(s, 0).length && !holders(s).length) t.push({ lv: 0, text: "취미 개척: 단골에게 운영진 맡기기" });
}

// ───────── 행동 ─────────
export const ACTIONS = X.ACTIONS2; // 행동 정의는 pioneer2_ev.js(순환 import 때문)
// 1묶음 행동 가운데 두 번째 모임 것(pn_meet "1", pn_recruit "1:카드")도 여기서 본다. 안 맡는 것은 undefined
export function can(s, id, arg) {
  const T = st(s), g0 = PN.grp(s);
  if (id === "pn_meet" && String(arg) === "1") { const g = g2(s); return !g?.made ? "두 번째 모임이 없어요" : g.meetM >= TB().meets ? "이번 달 모임은 다 열었어요" : null; }
  if (id === "pn_recruit" && /^1:/.test(arg || "")) { const g = g2(s), C = PN.RECRUIT[arg.slice(2)]; if (!g?.made) return "두 번째 모임이 없어요"; if (!C) return "모집 카드를 고르세요"; if (T.rcT === s.t) return "모집 카드는 한 달에 하나예요"; if (C.co && !PN.atCo(s)) return "회사를 다닐 때만 돼요"; if (C.cost && s.cash < C.cost) return "돈이 모자라요"; return null; }
  if (!ACTIONS[id]) return undefined;
  if (!g0?.made) return "먼저 취미를 만들어요";
  if (id === "pn_open2") { const w = open2Why(s); if (w) return w; return !arg || !cands2(s).includes(arg) ? "취미를 고르세요" : null; }
  if (id === "pn_make2") { const g = g2(s); return !g?.hb ? "먼저 두 번째 취미를 골라요" : g.made ? "이미 만들었어요" : null; }
  if (id === "pn_close2") return !g2(s)?.hb ? "두 번째 모임이 없어요" : arg !== "yes" ? "닫을지 골라요" : null;
  if (id === "pn_role") { const [gi, role, mid] = String(arg || "").split(":"), g = gOf(s, +gi); if (!g?.made || !X.ROLES[role]) return "역할을 고르세요"; if (+gi === 0 && PN.stageOf(s) < RB().g) return `${PN.GR[RB().g]}부터`; if (!mid) return g.roles[role] ? null : "맡은 사람이 없어요"; const m = memOf(s, mid); return !m || m.gi !== +gi ? "이 모임 단골이 아니에요" : g.roles[role] === mid ? "이미 맡고 있어요" : null; }
  if (id === "pn_pay") return arg !== "on" && arg !== "off" ? "켤지 끌지 골라요" : null;
  if (id === "pn_thanks") { if (!holders(s).length) return "운영진이 없어요"; const c = thxCost(s); return T.thxT === s.t ? "이번 달은 했어요" : s.cash < c ? `돈이 모자라요(${won(c)})` : null; }
  return null;
}
export const thxCost = (s) => Math.round(RB().thxCost * Math.max(1, holders(s).length) * pi(s));
function make2(s, arg) {
  const T = s.pioneer, g = g2(s), [w, p, m, ...rest] = String(arg || "").split("|"), nm = PN.cleanName(rest.join("|")) || g.nm || PN.hobOf(g).n.slice(0, 12);
  if (!PN.WAYS.w.L[w] || !PN.WAYS.p.L[p] || !PN.WAYS.m.L[m] || nm.length < 2 || nm === PN.grp(s).nm) return null;
  Object.assign(g, { way: { w, p, m }, nm, made: true, t0: s.t, fresh: 1 + Math.round((PN.grp(s).fans || 0) * 0.1), meetM: 0, roles: g.roles || {} });
  log(s, `두 번째 모임 ${jo(`「${nm}」`, "을", "를")} 열었다.`, "work"); return g;
}
export function act(s, r, id, arg, boost = 1) {
  const T = st(s), B = RB();
  if (id === "pn_meet") return meet2(s, r, boost);
  if (id === "pn_recruit") return rc2(s, r, arg.slice(2), boost);
  if (id === "pn_open2") { const old = /^old:/.test(arg), k = old ? arg.slice(4) : arg, H = old ? D.HOBBIES[k] : PN.HOBS[k]; T.groups[1] = { hb: k, old: old ? 1 : null, nm: old ? H.n.slice(0, 12) : "", way: null, made: false, fans: 0, fresh: 0, fi: 0, meets: 0, t0: null, roles: {}, meetM: 0 }; return { lines: [`두 번째 취미 · ${H.n}`, "이름을 짓고 방식을 골라요"], msg: old ? "다니던 취미다. 아는 사람이 많아 처음이 덜 막막하다." : `"${H.line}" 이번엔 둘째다.` }; }
  if (id === "pn_make2") { const g = make2(s, arg); if (!g) return { lines: ["이름(2~12자, 첫 모임과 다르게)과 방식을 골라요"], msg: "" }; const W = PN.wayOf(g); return { lines: [`${NM(g)} 시작`, `${W.w.n} · ${W.p.n} · ${W.m.n}`, `한 달에 ${TB().meets}번 모여요`], msg: "첫 모임 단톡방에 슬쩍 알렸다. \"저 모임 하나 더 열어요.\" 하트가 다섯 개." }; }
  if (id === "pn_close2" && !g2(s)?.made) { const H = PN.hobOf(g2(s)); T.groups.length = 1; return { lines: [`${H?.n || "두 번째 취미"} 고르기 취소`, "모임 하나 더는 다음에 다시 고를 수 있어요"], msg: "이름은 아직 안 지었다. 메모장에 취미 이름만 적어 두었다." }; } // 12-17 QA: 이름 짓기 전이면 닫은 기록(g2T) 없이 되돌린다
  if (id === "pn_close2") { const g = g2(s), g0 = PN.grp(s), mv = Math.round((g?.fans || 0) * 0.3); g0.fresh += mv; for (const m of T.mem) if (m.gi === 1 && !m.gone) m.gone = s.t; T.groups.length = 1; T.g2T = s.t; log(s, `${NM(g)} 모임을 닫았다.`, "work"); return { lines: [`${NM(g)} 닫음`, `첫 모임으로 관심 +${mv}`], msg: "마지막 모임 날, 다들 사진을 한 장씩 남겼다. 몇은 첫 모임에서 보자고 했다." }; }
  if (id === "pn_role") {
    const [gs, role, mid] = String(arg).split(":"), gi = +gs, g = gOf(s, gi), R = X.ROLES[role];
    if (!mid) { const m = memOf(s, g.roles[role]); delete g.roles[role]; if (m) relAdd(s, m.id, -5); return { lines: [`${R.ic} ${R.n} 자리 비움`], msg: m ? `${m.nm} 씨가 고개를 끄덕였다. "그동안 재밌었어요."` : "" }; }
    const m = memOf(s, mid), was = roleOf(s, mid); if (was) delete gOf(s, was[0]).roles[was[1]];
    const prev = memOf(s, g.roles[role]); if (prev && prev.id !== mid) relAdd(s, prev.id, -4);
    g.roles[role] = mid; T.rlT = T.rlT || {}; if (T.rlT[mid] !== s.t) { T.rlT[mid] = s.t; relAdd(s, mid, 5); } const f = fitOf(m, role); // 맡길 때 사이 +5 는 한 사람에 한 달 한 번
    return { lines: [`${R.ic} ${R.n}: ${m.nm} 씨 · ${X.FIT_N[f]}`, R.d], msg: f > 0 ? `"제가요? …해 볼게요." ${m.nm} 씨 눈이 반짝였다.` : f < 0 ? `"저… 이런 거 잘 못하는데요." 그래도 ${m.nm} 씨가 해 보겠단다.` : `"할 수 있을지 모르겠지만 해 볼게요." ${m.nm} 씨가 메모장을 꺼냈다.` };
  }
  if (id === "pn_pay") { T.pay = arg === "on" ? 1 : 0; return { lines: [T.pay ? `운영진 수고비 켬 · 한 사람에 달 ${won(Math.round(B.pay * pi(s)))}` : "운영진 수고비 끔"], msg: T.pay ? "봉투에 '고마워요'라고 적었다. 작지만 꼬박꼬박." : "수고비 대신 마음으로. 가끔은 회식으로." }; }
  if (id === "pn_thanks") { const c = thxCost(s); PN.book(s, "exp", PN.MN.etcx, c); T.thxT = s.t; for (const [, , m] of holders(s)) relAdd(s, m.id, B.thx); return { lines: [`운영진 회식 −${won(c)}`, "운영진과 사이 +"], msg: r.pick(["고기 굽는 사람은 총무였다. 계산도 총무가 하려다 말렸다.", "\"우리 이번 달 진짜 잘했다!\" 건배 소리가 옆 테이블까지 갔다.", "회식 끝나고 운영진 단톡방에 사진이 서른 장 올라왔다."]) }; }
  return { lines: [], msg: "" };
}
export function eff(s, eff, out) {
  if (eff.pn_fans2) { const g = g2(s); if (g?.made) { g.fans = Math.max(0, g.fans + eff.pn_fans2); out.push(`${NM(g)} 사람 ${eff.pn_fans2 > 0 ? "+" : "−"}${Math.abs(eff.pn_fans2)}`); } }
  if (eff.pn_rel) { const L = holders(s); for (const [, , m] of L) relAdd(s, m.id, eff.pn_rel); if (L.length) out.push(`운영진과 사이 ${eff.pn_rel > 0 ? "+" : "−"}`); }
  for (const role of Object.keys(X.ROLES)) { const v = eff["pn_r" + role]; if (!v) continue; const m = roleAny(s, role); if (m) { relAdd(s, m.id, v); out.push(`${m.nm} 씨와 사이 ${v > 0 ? "+" : "−"}`); } }
  if (eff.pn_cp) { const c = cpNow(s); if (c) { c.str = clamp(c.str + eff.pn_cp, 0.02, 0.9); out.push(eff.pn_cp < 0 ? `${jo(`「${c.nm}」`, "이", "가")} 조금 약해졌다` : `${jo(`「${c.nm}」`, "이", "가")} 조금 세졌다`); } }
}
// 장면 고르기(pioneer.js choose 가 넘겨준다)
export const choose = {
  pn_boom(s, r, i, ok, sc) {
    const T = st(s), o = T.bm.on, g = PN.grp(s), BB = P2B.boom; if (!o) return [];
    const pr = sc?.choices?.length > 2 ? roleAny(s, "pr") : null;
    if (i === 0) { o.k = 1 + (o.k - 1) * BB.tvK; o.tv = 1; T.bm.tv++; PN.addFame(s, BB.tvFm); o.dsp = s.t + r.int(BB.dsp[0], BB.dsp[1]); s._sceneText = "카메라 앞에서 손이 떨렸다. 방송이 나간 날 밤, 휴대폰이 뜨거웠다."; return ["방송을 탔다 · 이름값 ++", "문의가 몰려와요"]; }
    if (i === 2 && pr) { o.k = 1 + (o.k - 1) * BB.prK; PN.addFame(s, BB.prFm); relAdd(s, pr.id, 15); s._sceneText = `${pr.nm} 씨가 카메라 앞에서 우리 모임을 소개했다. 말이 빠르고 웃겼다. 화면 아래 자막: '${g.nm} 운영진'.`; return ["홍보 담당이 나갔다 · 이름값 +", `${pr.nm} 씨와 사이 +`]; }
    o.k = 1 + (o.k - 1) * BB.calmK; const n = Math.max(1, Math.round(g.fans * BB.calmFans)); g.fans += n; s.mental = Math.min(100, (s.mental || 0) + 3); s._sceneText = "카메라 대신 의자를 더 샀다. 유행 따라 온 사람들을 한 명씩 붙잡고 같이 했다."; return [`모이는 사람 +${n}`, "멘탈 +"];
  },
  pn_cp(s, r, i) {
    const T = st(s), c = cpNow(s), g = PN.grp(s); if (!c) return [];
    if (i === 0) { c.mode = "ally"; g.fans += 1; s._sceneText = `${c.who} 씨가 웃으며 손을 잡았다. "사실… 선배님이라고 부르고 싶었어요." 다음 달부터 두 모임이 서로 사람을 보낸다.`; return ["연합 · 서로 사람을 보내요"]; }
    if (i === 1) { const win = r.chance(duelP(s, c)); c.mode = "duel"; if (win) { c.gone = s.t; PN.addFame(s, 4); g.fans += 3; s._sceneText = `만든 날 메모, 첫 모임 사진, 첫 수강생 명단을 올렸다. 댓글이 조용해졌다. ${jo(`「${c.nm}」`, "은", "는")} 며칠 뒤 이름을 바꿨다.`; return ["원조로 인정받았다 · 이름값 +", "모이는 사람 +3"]; }
      c.str = Math.min(0.9, c.str + 0.15); g.fans = Math.max(0, g.fans - 3); s.mental = Math.max(0, (s.mental || 0) - 3); s._sceneText = "증거를 올렸는데 '원조 싸움 피곤하다'는 댓글이 더 많았다. 회원 몇이 조용히 나갔다."; return ["맞섰지만 밀렸다 · 모이는 사람 −3", "멘탈 −3"]; }
    c.mode = "watch"; s._sceneText = "아무 말도 안 했다. 대신 다음 모임을 평소보다 조금 더 공들여 준비했다."; return ["지켜본다 · 시간이 지나면 약해져요"];
  },
  pn_ce(s, r, i, ok, sc) {
    const T = st(s), c = celebOf(sc?.pnCe), g = PN.grp(s), CE = P2B.ce; if (!c) return [];
    if (i === 0) { PN.addFame(s, 5); g.fans += 3; if (PN.stageOf(s) >= 3) addQ(T, T.fame * CE.Qb, Math.max(60, qCap(s))); else g.fresh += 6; s._sceneText = fmt(s, c.photo); return ["이름값 + · 문의가 몰려와요", "모이는 사람 +3"]; }
    T.ce.fond[c.id] = 1; g.fans += 1; s.mental = Math.min(100, (s.mental || 0) + 2); s._sceneText = fmt(s, c.quiet); return ["모이는 사람 +1", "멘탈 +"];
  },
  pn_creg(s, r, i, ok, sc) {
    const T = st(s), c = celebOf(sc?.pnCe); if (!c) return [];
    if (i === 0) { T.ce.reg = c.id; T.ce.regT = s.t; log(s, `${jo(c.nm, "이", "가")} 단골 수강생이 됐다.`, "work"); s._sceneText = `첫 레슨 날, ${c.nm}에게 내가 만든 교재를 건넸다. 맨 앞장에 사인을 해 달라고 했다. 거꾸로 됐다.`; return ["단골 유명인 레슨 · 달마다 레슨비"]; }
    s.mental = Math.min(100, (s.mental || 0) + 2); s._sceneText = `"그럼 모임에 오세요. 다른 회원들이랑 똑같이." ${c.nm}에게서 웃는 얼굴 하나가 왔다.`; return ["멘탈 +"];
  },
  pn_split(s, r, i, ok, sc) {
    const T = st(s), gi = sc?.pnG ?? 0, m = memOf(s, sc?.pnM), g = gOf(s, gi); if (!m || !g) return [];
    const leave = (mode, str, lose) => { const rr = roleOf(s, m.id); if (rr) delete gOf(s, rr[0]).roles[rr[1]]; const x = T.mem.find((y) => y.id === m.id); if (x) x.gone = s.t; g.fans = Math.max(0, g.fans - lose); const c = cpMake(s, r, m.nm, str); c.mode = mode; log(s, `${m.nm} 씨가 ${jo(`「${c.nm}」`, "을", "를")} 차렸다.`, "work"); return c; };
    if (i === 0) { const c = leave("ally", 0.25, 2); s._sceneText = `"선배 모임이랑 같이 클게요." ${jo(`「${c.nm}」`, "이", "가")} 생겼다. 첫 공지 맨 아래 한 줄: 「${g.nm}」에서 배웠습니다.`; return ["부모임장이 나가 모임을 차렸다 · 연합", "모이는 사람 −2"]; }
    if (i === 1 && r.chance((sc.choices[1].pnP || 50) / 100)) { relAdd(s, m.id, 15); s._sceneText = `"…그럼 우리 모임 안에서 토요일 반을 제가 맡을게요." ${m.nm} 씨가 남았다. 대신 할 일이 하나 늘었다.`; return [`${m.nm} 씨가 남았다 · 사이 +`]; }
    const c = leave("watch", i === 1 ? 0.35 : 0.3, i === 1 ? 4 : 3); s._sceneText = i === 1 ? `말이 길어질수록 ${m.nm} 씨 표정이 굳었다. 다음 주, 「${c.nm}」 공지가 올라왔다. 우리 회원 넷이 '좋아요'를 눌렀다.` : `"고마웠어요." ${m.nm} 씨가 나갔다. 다음 달, 「${c.nm}」 공지가 올라왔다.`; return [`${m.nm} 씨가 나가 「${c.nm}」 차림`, `모이는 사람 −${i === 1 ? 4 : 3}`];
  },
};

// ───────── 시험 주소(pioneer_ui.js 가 부른다) ─────────
// h: location.hash. -pnboom 유행 장면 · -pncp 비슷한 모임 · -pncptv 원조 논쟁 · -pnce(_s003) 유명인 · -pncreg 단골 유명인 · -pnrole 단골 여섯(운영진 비움) · -pnroleon 운영진까지 · -pntwo 두 번째 모임 · -pntwo0 두 번째 모임 이름 짓기 · -pnsplit 부모임장의 고백
function demoMem(s, gi, n) { const T = s.pioneer, B = RB(), have = T.mem.filter((m) => m.gi === gi && !m.gone).length; for (let i = have; i < n; i++) { const used = new Set(T.mem.map((m) => m.nm)), b = X.MEM.find((m) => !used.has(m.nm)); if (!b) return; T.mem.push({ id: "pm" + (T.mem.length + 1), nm: b.nm, tr: b.tr, gi, rel: B.rel0 + (i % 3) * 8, t: s.t - 6, who: (PN.WHO[PN.grp(s)?.way?.p] || PN.WHO.work)[i % 3] || "회원" }); } }
function demoRoles(s, gi) { const g = gOf(s, gi), free = membersOf(s, gi).filter((m) => !roleOf(s, m.id)); for (const role of Object.keys(X.ROLES)) { if (g.roles[role] || !free.length) continue; free.sort((a, b) => fitOf(b, role) - fitOf(a, role)); g.roles[role] = free.shift().id; } }
export function demo2(s, h) {
  const T = st(s), g = PN.grp(s); if (!D.PN2_ON || !g?.made) return null; h = String(h || "");
  const has = (k) => new RegExp(`-${k}(?=-|$)`).test(h); let sc = null;
  if (has("pnrole") || has("pnroleon") || has("pntwo") || has("pntwo0") || has("pnsplit")) { g.fans = Math.max(g.fans, 46); demoMem(s, 0, 6); }
  if (has("pnroleon") || has("pnsplit") || has("pntwo")) demoRoles(s, 0);
  if (has("pntwo") || has("pntwo0")) { const k = cands2(s)[0]; T.groups[1] = { hb: k.replace(/^old:/, ""), old: /^old:/.test(k) ? 1 : null, nm: "", way: null, made: false, fans: 0, fresh: 0, fi: 0, meets: 0, t0: null, roles: {}, meetM: 0 };
    if (has("pntwo")) { const H = PN.hobOf(T.groups[1]), lk = H?.like || {}; make2(s, `${lk.w || "cafe"}|${lk.p || "work"}|${lk.m || "play"}|${(H?.n || "둘째").slice(0, 7)} 둘째`); Object.assign(T.groups[1], { fans: 14, fresh: 5, meets: 12, last: { fans: 14, inN: 2, outN: 1, meets: 2, vc: 0, x: 1, y: 1, profit: 18 } }); demoMem(s, 1, 2); demoRoles(s, 1); } }
  if (has("pnboom")) { T.fame = Math.max(T.fame, 42); const H = X.BOOM[g.hb] || X.BOOM.vibe; T.bm.on = { t0: s.t, L: H.len, k: H.k }; T.bm.n = Math.max(1, T.bm.n); sc = boomScene(s); }
  if (has("pncp") || has("pncptv")) { T.fame = Math.max(T.fame, 45); const c = cpMake(s, null, X.RIVAL.nm, has("pncptv") ? P2B.cp.tvStr : 0.35); sc = cpScene(s, c, has("pncptv")); }
  const ce = (/-pnce_([a-z0-9_]+)/.exec(h) || [])[1];
  if (has("pnce") || ce) { T.fame = Math.max(T.fame, 62); const c = celebOf(ce) || X.CELEB[0]; T.ce.seen[c.id] = s.t; T.ce.last = s.t; T.ce.n++; sc = ceScene(s, c); }
  if (has("pncreg")) { T.fame = Math.max(T.fame, 82); const c = X.CELEB[1]; T.ce.seen[c.id] = s.t - 10; T.ce.n = Math.max(1, T.ce.n); sc = cregScene(s, c); }
  if (has("pnsplit")) { T.fame = Math.max(T.fame, 45); const m = holder(s, 0, "vice") || membersOf(s, 0)[0]; if (m) { if (!holder(s, 0, "vice")) gOf(s, 0).roles.vice = m.id; sc = splitScene(s, 0, m); } }
  return sc;
}

// ───────── 봇(sim/balance_bot.mjs) ─────────
// PNBOOM=tv|calm|pr · PNCP=ally|duel|watch · PNROLE=0(운영진 안 맡김) · PNTWO=1(두 번째 모임) · PNPAY=1(수고비)
const E = (k) => (typeof process !== "undefined" ? process.env?.[k] : undefined);
export function botPick(s, sc) {
  const h = hashN(String(s.seed ?? "") + ":" + s.t) % 100, o = sc.onChoose;
  if (o === "pn_boom") { const m = E("PNBOOM"); if (m) return m === "tv" ? 0 : m === "pr" && sc.choices.length > 2 ? 2 : 1; return h < 60 ? 0 : h < 80 && sc.choices.length > 2 ? 2 : 1; }
  if (o === "pn_cp") { const m = E("PNCP"); if (m) return m === "ally" ? 0 : m === "duel" ? 1 : 2; const p = duelP(s, cpNow(s)); return p >= 0.6 ? 1 : h < 65 ? 0 : 2; }
  if (o === "pn_ce") return h < 60 ? 0 : 1;
  if (o === "pn_creg") return 0;
  if (o === "pn_split") return h < 50 ? 0 : 1;
  return null;
}
// 한 달 운영진·두 번째 모임 손질(봇). tryA(s, id, arg) → 했으면 true
export function botTurn(s, c, tryA) {
  const T = st(s);
  if (E("PNROLE") !== "0" && !c.p2r) { c.p2r = 1;
    for (const gi of [0, 1]) { const g = gOf(s, gi); if (!g?.made) continue; const free = membersOf(s, gi).filter((m) => !roleOf(s, m.id));
      for (const role of ["treas", "vice", "pr", "asst"]) { if (g.roles[role] || !free.length) continue; if (role === "asst" && gi === 0 && PN.stageOf(s) < 3) continue; free.sort((a, b) => fitOf(b, role) - fitOf(a, role)); const m = free[0]; if (fitOf(m, role) < 0) continue; if (tryA(s, "pn_role", `${gi}:${role}:${m.id}`)) free.shift(); } }
    if (E("PNPAY") === "1" && !T.pay && holders(s).length) tryA(s, "pn_pay", "on");
  }
  if (holders(s).some(([, , m]) => m.rel < 45) && !c.p2t && (c.p2t = 1) && s.cash > thxCost(s) * 10 && tryA(s, "pn_thanks")) return true;
  if (E("PNTWO") === "1") {
    const g = g2(s);
    if (!g?.hb && !open2Why(s)) { const L = cands2(s), k = L[hashN(String(s.seed ?? "")) % L.length]; if (k && tryA(s, "pn_open2", k)) return true; }
    if (g?.hb && !g.made) { const H = PN.hobOf(g), lk = H?.like || { w: "cafe", p: "work", m: "play" }; if (tryA(s, "pn_make2", `${lk.w || "cafe"}|${lk.p || "work"}|${lk.m || "play"}|${(H?.n || "둘째 모임").slice(0, 8)} 둘째`)) return true; }
    if (g?.made && g.meetM < TB().meets && s.hp > 32 && tryA(s, "pn_meet", "1")) return true;
    if (g?.made && T.rcT !== s.t && g.fans < 25 && !c.p2c && (c.p2c = 1)) { const L = ["board", "friend", "flyer", "video"]; if (tryA(s, "pn_recruit", "1:" + L[s.t % 4])) return true; }
  }
  return false;
}
