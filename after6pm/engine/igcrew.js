// 12-13 인별 인플루언서 이야기(대표 지시: "해당 컨셉을 가져가면 찾아오는 인플루언서 … 합방 제안 … 싸우는 컨셉 … 인플루언서들과의 모임 … 졸라 짜증나는 애")
// 사람 여덟(s007~s014)은 주제마다 하나. 그 주제로 계정을 열면 먼저 찾아오고, 다른 주제의 사람은 모임 옆자리에서 만난다.
// 한 사람의 흐름: met 첫 연락 → live 합방 → beef 싸우는 컨셉(한두 달 뒤 화제·진짜 싸움·들킴) → fight 진짜 싸움 → cold 서먹 → friend 친한 사이 / end 끝
// 모임: 여덟 달쯤에 한 번, 고유명(s015) 이야기 여덟 편. 친한 사람이 있으면 편들어 주는 선택지가 하나 더 나온다.
// 저장: s.ins.cw { v, t 마지막 장면 달, mt 마지막 모임 달, ms 본 모임, p { id: { st, t, hi 댓글 단 달, av 합방하자고 한 달, n 합방 수 } }, pd { id, at, k } 기다리는 싸움 결과, g { hit, pass, cut } 고유명을 대한 방식, bk 마지막 합방 달 }
// 글: data/ig_crew.json(GEN.IG_CREW). 끄기: IGCREW=0
import { CHAR, jo, log, ensureRel, addAff, isRomanceable } from "./core.js";
import * as GEN from "../gen/data.js";

export const CW = { on: !(typeof process !== "undefined" && process.env?.IGCREW === "0"), host: "s015", comeF: 200, gap: 3, p: 0.5,
  wait: { live: 3, beef: 4, fight: 5, make: [2, 5] }, beefF: 2000, pd: [1, 2], moim: { f: 1000, gap: 8, first: 8, cost: 3 }, near: { f: 5000 },
  beef: { script: { win: 0.45, real: 0.15, fake: 0.4 }, raw: { win: 0.5, real: 0.42, fake: 0.08 } },
  hi: { hp: 1, aff: 3, max: 3 }, ask: { ap: 2, hp: 4, aff: 25, gap: 4, all: 2, fp: 4, cap: 2500, add: 60 }, ally: 35 };
const J = () => GEN.IG_CREW || {};
export const ON = () => CW.on && !!J().people?.length;
const P = (id) => J().people.find((x) => x.id === id);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const MK = { 이: "가", 은: "는", 을: "를", 과: "와", 이다: "다" }; // 12-15 "{n:이다}": 받침 있으면 "양푸름이다", 없으면 "민지다"
const fill = (t, m) => String(t).replace(/\{([a-z]+)(?::(이다|이|은|을|과))?\}/g, (q, k, j) => (m[k] === undefined ? q : j ? jo(m[k], j, MK[j]) : m[k]));
const working = (s) => !(s.co?.quit || s.co?.fired);
export function ens(I) { if (!I.cw) I.cw = { v: 1, t: -99, mt: -99, ms: [], p: {}, pd: null, g: { hit: 0, pass: 0, cut: 0 }, bk: -99 }; return I.cw; }
export const stOf = (s, id) => s.ins?.cw?.p?.[id]?.st || null;
export const ST_N = { met: "인사한 사이", live: "같이 방송한 사이", beef: "싸우는 컨셉 중", beefed: "같이 방송한 사이", fight: "싸우는 중", cold: "서먹한 사이", friend: "친한 사이", end: "연락 끊김" };
// 화면 'DM > 아는 계정': 만난 순서. 유명인(s001~s006)은 첫 만남만 있고 이야기는 없다
export function list(s) {
  const I = s.ins; if (!I) return []; const G = I.cw?.p || {};
  const A = Object.entries(G).map(([id, x]) => ({ id, name: CHAR[id]?.name, h: P(id)?.h, f: fNow(s, id), st: x.st, n: ST_N[x.st], aff: Math.round(s.rel[id]?.aff || 0), hi: canHi(s, id), ask: canAsk(s, id) }));
  const B = Object.keys(I.met || {}).filter((id) => CHAR[id]?.celeb && !CHAR[id].crew && s.rel[id]).map((id) => ({ id, name: CHAR[id].name, h: "", f: 0, st: "celeb", n: "유명인", aff: Math.round(s.rel[id].aff || 0), hi: canHi(s, id), ask: "" }));
  return [...A, ...B].filter((x) => x.name);
}
export const fNow = (s, id) => Math.round((P(id)?.f || 0) * (1 + (s.t || 0) / 160) * 10) / 10; // 만 명. 그쪽 계정도 천천히 큰다
function meet(s, id) { ensureRel(s, id); if (!s.cast.includes(id)) s.cast.push(id); s.ins.met[id] = s.t; const C = ens(s.ins); if (!C.p[id]) C.p[id] = { st: "met", t: s.t, hi: -1, av: -99, n: 0 }; return C.p[id]; }

// ───────── 선택지 효과(종류마다 같다) ─────────
const EFF = {
  come: [{ aff: 8, fp: 3, fcap: 900, fadd: 40 }, { aff: 12, hp: -2, fan: 2 }, { aff: 2 }],
  live: [{ aff: 8, hp: -4, fp: 7, fcap: 4000, fadd: 120, cons: 3 }, { aff: 12, hp: -4, fp: 9, fcap: 5000, fadd: 150, cons: -7 }, { aff: -3, cons: 2 }],
  make: [{ aff: 16, mental: 4, fan: 1 }, { aff: 9, fp: 4, fcap: 2500, fan: 2 }, { aff: -10, mental: 2 }],
};
const FIGHT = [{ st: "write", dc: 48, ok: { aff: -15, fp: 6, fcap: 3500, ctrv: 8, fan: 3 }, ng: { aff: -15, ctrv: 18, fp: -4, fan: -3 } }, { st: "talk", dc: 45, ok: { aff: 4, fan: 2, mental: 3 }, ng: { aff: -8, mental: -3 } }, { eff: { aff: -5, mental: -4, cons: 1 } }];
const RES = { win: [{ aff: 10, fp: 9, fcap: 6000, fadd: 200, ctrv: 4, fan: 2 }, { aff: 5, fp: 11, fcap: 7000, fadd: 200, ctrv: 10 }], real: [{ aff: -4, fp: 2, fcap: 1500, ctrv: 4 }, { aff: -14, fp: 6, fcap: 4000, ctrv: 16, fan: -2 }], fake: [{ aff: 2, ctrv: 8, fp: -2, fan: -2 }, { aff: -2, ctrv: 20, fp: -5, fan: -6 }] };
const MBG = { m1: "lounge", m2: "cafe", m3: "online", m4: "pub", m5: "dinner", m6: "pub", m7: "concert", m8: "lounge" }, KBG = { come: "online", live: "studio", beef: "online", fight: "online", make: "cafe" }, PBG = { "s010.make": "home", "s008.make": "apt", "s009.make": "alley", "s013.make": "apt", "s011.make": "gate", "s012.make": "home", "s012.come": "alley", "s013.come": "riverside", "s007.make": "home", "s007.come": "online" }; // 배경 그림(web/img/bg)

// ───────── 장면 ─────────
function scene(s, H, id, kind) {
  const p = P(id), c = CHAR[id], I = s.ins; if (!p || !c) return null; const m = { n: c.name }, D0 = p[kind]; if (!D0) return null;
  const out = !working(s), W = (k) => ({ cw: { id, k }, meet: id });
  if (kind === "fight") return H.EV("cw_fight", D0.title, fill(D0.text, m), D0.c.map((q, i) => { const F = FIGHT[i]; return F.st ? H.CK(q[0], F.st, F.dc, [fill(q[1], m), { ...F.ok, ...W(i === 1 ? "ok" : "cold") }], [fill(q[2], m), { ...F.ng, ...W("cold") }]) : H.C(q[0], { ...F.eff, ...W("cold") }, fill(q[1], m)); }), { who: id, bg: KBG.fight, expr: "neutral", rec: (s.st.talk || 0) >= 45 ? 1 : 2 });
  if (kind === "beef") return H.EV("cw_beef", D0.title, fill(D0.text, m), J().beefC.map((q, i) => H.C(q[0], { ...(i < 2 ? { aff: 4, hp: -2 } : { aff: -1, fan: 1 }), ...W(["script", "raw", "nobeef"][i]) }, fill(q[1], m))), { who: id, bg: KBG.beef, expr: "smile", rec: I.ctrv >= 30 ? 2 : 1 });
  const text = fill((out && D0.out) || D0.text, m) + (kind === "come" && J().tone?.[I.cc?.tone] ? `\n\n"${J().tone[I.cc.tone]}"` : "");
  const L = D0.c.map((q, i) => H.C(fill(q[0], m), { ...EFF[kind][i], ...W(kind === "make" ? (i === 2 ? "end" : "friend") : kind === "live" ? (i === 2 ? "nolive" : "live") : "met"),
    ...(kind === "live" && i < 2 ? { cine: "in_collab", cineTitle: D0.title, cineText: fill(i ? "{n:과} 나란히 앉은 화면. 채팅창이 내려가는 속도를 눈이 못 따라갔다." : "{n:이} 화면 밖에서 엄지를 들었다. 방송이 끝났는데 둘 다 안 일어났다.", m) } : {}) }, fill(q[1], m)));
  return H.EV("cw_" + kind, D0.title, text, L, { who: id, bg: PBG[`${id}.${kind}`] || KBG[kind], expr: kind === "make" ? "sad" : "smile", rec: 0 });
}
function beefEnd(s, r, H, pd) {
  const id = pd.id, p = P(id), m = { n: CHAR[id].name }, R = J().beefR[pd.k], B = p.beef;
  const text = pd.k === "win" ? B.win : pd.k === "real" ? (!working(s) && B.realOut) || B.real : J().beefFake[Math.floor(r.range(0, J().beefFake.length)) % J().beefFake.length];
  return H.EV("cw_" + pd.k, J().beefEnd[pd.k], fill(text, m), R.map((q, i) => H.C(q[0], { ...RES[pd.k][i], meet: id, cw: { id, k: "res", r: pd.k, i } }, fill(q[1], m))), { who: id, bg: "studio", expr: pd.k === "win" ? "smile" : pd.k === "real" ? "angry" : "surprised", rec: 0 });
}
const allyOf = (s) => Object.entries(s.ins.cw.p).filter(([id, x]) => ["live", "beefed", "friend"].includes(x.st) && (s.rel[id]?.aff || 0) >= CW.ally).sort((a, b) => s.rel[b[0]].aff - s.rel[a[0]].aff)[0]?.[0] || null;
const fk = (f) => (f >= 10000 ? (f / 10000).toFixed(f >= 100000 ? 0 : 1).replace(/\.0$/, "") + "만" : f >= 1000 ? Math.round(f / 100) / 10 + "천" : String(Math.round(f)));
export function nextMoim(s) { const C = ens(s.ins), L = J().moim; return L.find((e) => !C.ms.includes(e.id) && !e.last && !(e.deal && !(s.ins.dealsDone > 0))) || (L.filter((e) => !e.last).every((e) => C.ms.includes(e.id)) ? L.find((e) => e.last && !C.ms.includes(e.id)) : null) || null; }
function moimScene(s, H, e) {
  const C = ens(s.ins), m = { n: CHAR[CW.host].name, f: fk(s.ins.f), me: s.me?.name || "저" }, cost = Math.round(CW.moim.cost * H.pi), a = allyOf(s), W = (x) => ({ cw: { k: "moim", id: CW.host, m: e.id, x } });
  const L = e.last ? e.c.map((q, i) => H.C(fill(q[0], m), { cost, meet: CW.host, aff: [18, 8, -2][i], ...[{ mental: 4, fan: 2 }, { mental: 6 }, { mental: -1 }][i], ...W("last" + i) }, fill(q[1], m)))
    : [H.CK(fill(e.c[0][0], m), ["m3", "m7"].includes(e.id) ? "sense" : "talk", 46, [fill(e.c[0][1], m), { cost, mental: 6, fan: 2, fp: 3, fcap: 1800, meet: CW.host, aff: -3, ...W("hit") }], [fill(e.c[0][2], m), { cost, mental: -5, ctrv: 4, meet: CW.host, aff: -2, ...W("hit") }]),
      H.C(fill(e.c[1][0], m), { cost, mental: -3, meet: CW.host, aff: 2, ...W("pass") }, fill(e.c[1][1], m)), H.C(fill(e.c[2][0], m), { cost, mental: 1, meet: CW.host, aff: 0.5, ...W("cut") }, fill(e.c[2][1], m)),
      ...(a ? [H.C(fill(J().ally.t, { a: CHAR[a].name }), { cost, mental: 5, meet: a, aff: 4, ...W("ally") }, fill(J().ally.x[C.ms.length % J().ally.x.length], { ...m, a: CHAR[a].name }))] : [])];
  return H.EV("cw_moim", e.title, `회비 ${H.won(cost)}.\n\n${fill(e.text, m)}`, L, { who: CW.host, bg: MBG[e.id] || "dinner", expr: e.last ? "sad" : "smile", rec: e.last ? 0 : a ? 3 : (s.st.talk || 0) >= 50 ? 0 : 2 });
}
export function seatScene(s, H, id) { const p = P(id), m = { n: CHAR[id].name }; return H.EV("cw_seat", "모임 옆자리", fill(p.seat, m), J().seatC.map((q, i) => H.C(q[0], i ? { mental: 1, cw: { id, k: "seen" } } : { meet: id, aff: 8, fp: 1, fcap: 400, fadd: 20, cw: { id, k: "met" } }, q[1])), { who: id, bg: "lounge", expr: "smile", rec: 0 }); }

// ───────── 연애(12-13 대표 "인플루언서끼리의 연애는 네모이다가 나중에 하트로 · 굉장히 어렵게 · 연인끼리 인플루언서면 재밌잖아") ─────────
// 연애 가능한 다섯(chars_insta romance)은 처음엔 ◆(core heartOpen). 화해해서 친해졌거나 합방 세 번 + 호감 55면 '카메라가 꺼진 뒤' → 남으면 ♥, 일어서면 여섯 달 뒤 다시.
// 연인이 되면 '공개할까'(공개 → 팔로워 · 팬심 · 논란 / 비밀). 공개 커플은 여덟 달쯤마다 커플 합방, 헤어지면 댓글창(팔로워 −8%). 저장 C.cp { id, pub, t, ct } · x.hz
export const LV = { aff: 55, live: 3, again: 6, couple: 8 };
const rom = (s, id) => !!CHAR[id]?.crew && isRomanceable(s, CHAR[id]);
const LEF = {
  heart: [{ aff: 4, mental: 3 }, { aff: 0 }],
  pub: [{ aff: 6, fp: 10, fcap: 8000, fadd: 300, fan: 3, ctrv: 6 }, { aff: 2, mental: -2 }],
  couple: [{ aff: 4, hp: -4, fp: 6, fcap: 6000, fadd: 200, fan: 2 }, { aff: 6, mental: 4 }],
  split: [{ fp: -8, mental: -2, ctrv: 2 }, { fp: -8, mental: -4, ctrv: 8 }],
};
const LK = { heart: ["heart", "noheart"], pub: ["pub", "sec"], couple: ["couple", "couple"], split: ["split", "split"] };
function loveScene(s, H, id, kind) {
  const L0 = J().love?.[kind], c = CHAR[id]; if (!L0 || !c) return null; const m = { n: c.name };
  const text = kind === "heart" ? L0.t[id] : kind === "couple" ? L0.t[(s.t + id.charCodeAt(3)) % L0.t.length] : L0.text; if (!text) return null;
  return H.EV("cw_" + kind, L0.title, fill(text, m), L0.c.map((q, i) => H.C(fill(q[0], m), { ...LEF[kind][i], meet: id, cw: { id, k: LK[kind][i] } }, fill(q[1], m))), { who: id, bg: kind === "heart" ? "studio" : kind === "split" ? "online" : "cafe", expr: kind === "split" ? "sad" : kind === "heart" ? "blush" : "smile", rec: 0 });
}
export const testLove = (s, H, id, kind) => { meet(s, id); return loveScene(s, H, id, kind); };

// ───────── 한 달: 장면 하나(또는 없음). insta.month 가 다른 장면이 없는 달에만 부른다 ─────────
export function month(s, r, H) {
  if (!ON() || !s.ins?.cc) return null; const I = s.ins, C = ens(I), done = (sc) => { if (sc) { C.t = s.t; } return sc; };
  { const cp = C.cp, rx = cp && s.rel[cp.id]; if (cp && (rx?.lover || rx?.spouse)) cp.seen = s.t; else if (cp) { C.cp = null; if (cp.pub && s.t - (cp.seen ?? cp.t) <= 3) return done(loveScene(s, H, cp.id, "split")); } } // 인별을 오래 쉬는 동안 헤어졌으면 조용히 정리 // 공개 커플이 헤어지면 댓글창부터
  if (!C.cp) { const lv = Object.keys(C.p).find((id) => rom(s, id) && (s.rel[id]?.lover || s.rel[id]?.spouse) && s.t - (s.rel[id].loverSince ?? s.t) >= 1); if (lv && r.chance(0.6)) return done(loveScene(s, H, lv, "pub")); }
  if (C.pd && s.t >= C.pd.at) { const pd = C.pd; C.pd = null; if (C.p[pd.id]?.st === "beef") return done(beefEnd(s, r, H, pd)); }
  if (s.t - I.ev.t < 2 || s.t - C.t < CW.gap || !r.chance(CW.p)) return null;
  const own = J().people.find((x) => x.topic === I.cc.topic), L = [];
  if (own && !C.p[own.id] && I.f >= CW.comeF) return done(scene(s, H, own.id, "come")); // 이 컨셉을 보고 먼저 찾아온다
  for (const [id, x] of Object.entries(C.p)) {
    if (!P(id)) continue; const w = s.t - x.t, a = s.rel[id]?.aff || 0;
    if (x.st === "met" && w >= CW.wait.live && !x.nl) L.push([id, "live", 3]); else if ((x.st === "live" || (x.st === "met" && x.nl)) && w >= CW.wait.beef && I.f >= CW.beefF && !C.pd) L.push([id, "beef", 2]);
    else if (x.st === "beefed" && w >= CW.wait.fight && a < 80) L.push([id, "fight", 2]); else if (x.st === "cold" && w >= CW.wait.make[0]) L.push([id, "make", w >= CW.wait.make[1] ? 6 : 3]);
  }
  for (const [id, x] of Object.entries(C.p)) if (rom(s, id) && s.rel[id]?.heart == null && !["cold", "fight", "end", "beef"].includes(x.st) && x.n >= 1 && !s.fam?.spouse && !Object.values(s.rel || {}).some((q) => q.lover) && (x.st === "friend" || x.n >= LV.live) && (s.rel[id]?.aff || 0) >= LV.aff && s.t - (x.hz ?? -99) >= LV.again && J().love?.heart?.t?.[id]) L.push([id, "heart", 5]);
  if (C.cp?.pub && s.t - (C.cp.ct ?? C.cp.t) >= LV.couple) L.push([C.cp.id, "couple", 3]);
  const e = I.f >= CW.moim.f && Object.keys(C.p).length && s.t - C.mt >= CW.moim.gap ? nextMoim(s) : null; if (e) L.push([CW.host, "moim", 4, e]);
  if (!L.length) return null; const q = r.weighted(L.map((v) => [v, v[2]]));
  if (q[1] === "moim") { C.mt = s.t; return done(moimScene(s, H, q[3])); }
  if (["heart", "couple"].includes(q[1])) return done(loveScene(s, H, q[0], q[1]));
  return done(scene(s, H, q[0], q[1]));
}
// 선택 뒤(insta.applyIg 의 ig.cw)
export function apply(s, r, w, out, H) {
  const I = s.ins, C = ens(I), n = CHAR[w.id]?.name || "";
  if (w.k === "moim") { C.ms.push(w.m); if (!String(w.x).startsWith("last") && C.g[w.x] !== undefined) C.g[w.x]++; if (String(w.x).startsWith("last")) log(s, w.x === "last0" ? "인플루언서 모임에서 고유명의 이름을 물어봤다" : "인플루언서 모임, 고유명의 빈 옆자리", "work"); meet(s, CW.host).st = w.x === "last0" ? "friend" : C.p[CW.host].st === "friend" ? "friend" : "met";
    const L = J().people.filter((p) => !C.p[p.id] && !(C.sn || []).includes(p.id)), L2 = L.length ? L : J().people.filter((p) => !C.p[p.id]); // 옆자리에 앉은 새 사람
    if (L2.length && !String(w.x).startsWith("last")) s.sceneQ.unshift(seatScene(s, H, L2[Math.floor(r.range(0, L2.length)) % L2.length].id)); return; }
  if (w.k === "seen") { C.sn = [...(C.sn || []), w.id]; return; }
  const x = meet(s, w.id); x.t = s.t;
  if (w.k === "met") { if (!x.lg) { x.lg = 1; log(s, `인별에서 ${jo(n, "을", "를")} 알게 됐다`, "work"); } }
  else if (w.k === "live") { x.st = "live"; x.n++; C.bk = s.t; log(s, `${jo(n, "과", "와")} 합방을 했다`, "work"); }
  else if (w.k === "nolive") x.nl = 1;
  else if (w.k === "script" || w.k === "raw") { x.st = "beef"; const T = CW.beef[w.k], v = r.next ? r.next() : r.range(0, 1), k = v < T.win ? "win" : v < T.win + T.real ? "real" : "fake"; C.pd = { id: w.id, at: s.t + CW.pd[0] + (r.chance(0.5) ? CW.pd[1] - CW.pd[0] : 0), k }; out.push(`${jo(n, "과", "와")} 싸우는 컨셉 시작`); }
  else if (w.k === "nobeef") x.st = "beefed";
  else if (w.k === "res") { x.st = w.r === "real" && w.i === 1 ? "cold" : "beefed"; if (w.r === "real" && w.i === 1) out.push(`${jo(n, "과", "와")} 서먹해졌다`); }
  else if (w.k === "ok") { x.st = "friend"; out.push(`${jo(n, "과", "와")} 친한 사이가 됐다`); }
  else if (w.k === "cold") { x.st = "cold"; out.push(`${jo(n, "과", "와")} 서먹해졌다`); }
  else if (w.k === "friend") { x.st = "friend"; out.push(`${jo(n, "과", "와")} 친한 사이가 됐다`); log(s, `${jo(n, "과", "와")} 화해했다`, "work"); }
  else if (w.k === "end") { x.st = "end"; out.push(`${jo(n, "과", "와")} 연락이 끊겼다`); }
  else if (w.k === "heart") { const rx = ensureRel(s, w.id); if (rx.heart == null) rx.heart = s.t; out.push(`${jo(n, "과", "와")} 카메라 밖에서도 만나는 사이가 됐다 · ♥`); log(s, `${jo(n, "과", "와")} 카메라 밖에서도 만나는 사이가 됐다`, "love"); }
  else if (w.k === "noheart") x.hz = s.t;
  else if (w.k === "pub" || w.k === "sec") { C.cp = { id: w.id, pub: w.k === "pub", t: s.t, ct: s.t }; log(s, w.k === "pub" ? `${jo(n, "과", "와")} 사귀는 걸 인별에 공개했다` : `${jo(n, "과", "와")} 비밀 연애를 하기로 했다`, "love"); }
  else if (w.k === "couple") { if (C.cp) C.cp.ct = s.t; }
  else if (w.k === "split") log(s, `${n}의 이별 소식이 댓글창에 퍼졌다`, "love");
}

// ───────── 화면에서: 댓글 달기 · 합방하자고 하기 ─────────
export function canHi(s, id) { const C = ens(s.ins), x = C.p[id]; if (x?.st === "end") return "연락이 끊겼어요"; const t = x ? x.hi : C.ch?.[id]; if (t === s.t) return "이번 달엔 댓글을 달았어요"; if (C.hT === s.t && C.hN >= CW.hi.max) return `댓글은 한 달에 ${CW.hi.max}번까지`; if (s.hp < CW.hi.hp) return "스태미너가 모자라요"; return ""; }
export function hi(s, id) {
  const why = canHi(s, id); if (why) return { ok: false, msg: why }; const C = ens(s.ins), x = C.p[id], c = CHAR[id], n = (C.hT === s.t ? C.hN : 0) + 1; C.hT = s.t; C.hN = n;
  if (x) x.hi = s.t; else (C.ch = C.ch || {})[id] = s.t; s.hp = clamp(s.hp - CW.hi.hp, 0, s.hpMax); const cold = x && ["cold", "fight"].includes(x.st), g = addAff(s, id, cold ? 1 : CW.hi.aff); s.rel[id].last = s.t;
  const L = cold ? J().cold : P(id)?.dm || [c.lines?.hello, c.lines?.gift, c.lines?.date].filter(Boolean), k = Math.abs(s.t * 7 + id.charCodeAt(3)) % L.length;
  return { ok: true, msg: `${c.name}: ${L[k]}`, lines: [`${c.name} 호감 +${g}`, `스태미너 −${CW.hi.hp}`] };
}
export function canAsk(s, id) {
  const C = ens(s.ins), x = C.p[id], A = CW.ask; if (!x || !P(id)) return "-"; if (["cold", "fight", "end"].includes(x.st)) return "지금은 서먹해요"; if (x.st === "beef") return "싸우는 컨셉 중이에요";
  if ((s.rel[id]?.aff || 0) < A.aff) return `호감 ${A.aff}부터`; if (s.t - x.av < A.gap) return `같은 사람과는 ${A.gap}달에 한 번`; if (s.t - C.bk < A.all) return "합방은 두 달에 한 번"; if (s.ap < A.ap) return `행동력 ${A.ap} 필요`; if (s.hp < A.hp) return "스태미너가 모자라요"; return "";
}
export function ask(s, r, id, fx) { // fx(ig, out): insta.applyIg
  const why = canAsk(s, id); if (why) return { ok: false, msg: why }; const C = ens(s.ins), x = C.p[id], A = CW.ask, n = CHAR[id].name; x.av = s.t;
  if (!r.chance(clamp(0.55 + (s.rel[id].aff || 0) / 140, 0, 0.95))) return { ok: true, msg: `${n}: ${J().askNo[(s.t + x.n) % J().askNo.length]}`, lines: ["이번 달은 어렵다고 한다"] };
  s.ap -= A.ap; C.bk = s.t; x.n++; if (x.st === "met") { x.st = "live"; x.t = s.t; } const out = [`행동력 −${A.ap}`];
  fx({ hp: -A.hp, fp: A.fp, fcap: A.cap, fadd: A.add, meet: id, aff: 5, cons: -1 }, out); return { ok: true, msg: `${n}: ${J().askYes[(s.t + x.n) % J().askYes.length]}`, lines: out };
}
// 시험·미리 보기
export function testScene(s, r, H, id, kind) { if (kind === "moim") return moimScene(s, H, J().moim.find((e) => e.id === id)); if (["win", "real", "fake"].includes(kind)) { meet(s, id); return beefEnd(s, r, H, { id, k: kind }); } if (kind === "seat") return seatScene(s, H, id); if (kind !== "come") meet(s, id); return scene(s, H, id, kind); }
