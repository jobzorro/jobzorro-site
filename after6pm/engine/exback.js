// 12-13 지나간 연인이 돌아온다(대표 지시: "오래 사귀거나 불타오르게 달리는 연애 하고 깨진 뒤에 가끔 … 내가 누구랑 사귀고 있는 상황에도 … 결혼한 뒤엔 결혼.. 했네? 늦었구나.. 잘 지내")
// 대상: 오래 만난 사이(long, 사귄 달 24 이상) · 뜨겁게 만난 사이(hot, 한 달에 데이트 점수 1.2 이상. 데이트 1 · 여행 3). 이혼한 사람·놓친 사람·비밀 관계는 빠지고, 히로인은 자기 재회 장면(heroine.js exScene)을 본 뒤에만.
// 헤어지는 달에 돌아올지와 언제인지를 판 씨앗으로 정한다(엔진 난수 안 씀). 그 달의 내 처지에 따라 장면이 갈린다: solo 혼자 · two 만나는 사람이 있음 · wed 결혼함.
// 저장: rel.dn 이번 연애의 데이트 점수 · rel.xb { n 사귄 달, k long|hot|null, at 올 달(-1 안 옴), b 온 횟수, meet 몰래 만난 달, c 정리됨 } · s.lvt.xbT 마지막으로 누가 돌아온 달
// 글: data/love_back.json(GEN.LOVE_B). 끄기: XBACK=0
import { CHAR, jo, log, isRomanceable } from "./core.js";
import * as HL from "./heroine.js";
import * as GEN from "../gen/data.js";
import { isNowMate as isMate } from "./coteam.js";
import { jonOf, lvtRand as hr, lvtOn, mkScene, crRaise, isTaken } from "./love.js";

export const XB = { on: !(typeof process !== "undefined" && process.env?.XBACK === "0"), long: 24, hot: 1.2, hotMin: 6,
  p: { long: 0.5, hot: 0.6 }, mul: { left: 0.6, letgo: 1.2 }, wait: { long: [8, 30], hot: [4, 18] }, late: 12 /* 이만큼 밀리면 안 온다 */, gap: 10 /* 두 사람이 잇달아 오지 않게 */, max: 2 /* 한 사람이 돌아오는 횟수 */, again: 0.5 /* 두 번째는 반만 */,
  aff: { long: 68, hot: 72 }, caught: 0.45, ask: [1, 3] };
const on = () => XB.on && lvtOn();
const LB = () => GEN.LOVE_B || {};
let H = {};
export function setHooks(o) { H = { ...H, ...o }; }
const pick = (s, L, ...k) => L[Math.floor(hr(s, ...k) * L.length) % L.length];
const curOf = (s) => Object.keys(s.rel || {}).find((id) => s.rel[id].lover) || null;
export const stateOf = (s) => (s.fam?.spouse ? "wed" : curOf(s) ? "two" : "solo");
const YM = (m) => { const y = Math.floor(m / 12), r = m % 12; return y && r ? `${y}년 ${r}개월` : y ? `${y}년` : `${Math.max(1, r)}개월`; };

// 헤어질 때(core.endLove 가 rel.lover 를 끄기 전에 부른다)
export function onEnd(s, id, kind) {
  if (!on()) return; const x = s.rel[id], n = Math.max(0, s.t - (x.loverSince ?? s.t)), d = x.dn || 0, b = x.xb?.b || 0;
  const k = n >= XB.long ? "long" : d >= XB.hotMin && d / Math.max(1, n) >= XB.hot ? "hot" : null;
  x.xb = { n, k, at: -1, b }; if (!k || b >= XB.max) return;
  const p = XB.p[k] * (XB.mul[kind] ?? 1) * (b ? XB.again : 1); if (hr(s, "xbp", id, s.t) >= p) return;
  const w = XB.wait[k]; x.xb.at = s.t + w[0] + Math.floor(hr(s, "xbw", id, s.t) * (w[1] - w[0] + 1));
}
export const onStart = (s, id) => { const x = s.rel[id]; x.dn = 0; if (x.xb) { x.xb.at = -1; delete x.xb.meet; } }; // 다시 사귀거나 새로 사귄 달(core.becomeLover)
export const onDivorce = (s, id) => { const x = s.rel[id]; if (x) x.xb = { n: 0, k: null, at: -1, b: XB.max }; }; // 이혼한 사람은 이 이야기로 돌아오지 않는다
export const onDate = (s, id, trip) => { const x = s.rel[id]; if (on() && x?.lover) x.dn = (x.dn || 0) + (trip ? 3 : 1); };

const free = (s, id, x) => !!CHAR[id] && x.exT != null && !x.lover && !x.spouse && !x.affair && isRomanceable(s, CHAR[id]) && !isTaken(s, id) && !HL.isAway(s, id) && !(HL.DEF[id] && s.hl?.[id] && s.hl[id].exRe == null);
export function xbMonth(s, notes, scenes) {
  if (!on()) return; const G = (s.lvt = s.lvt || {});
  for (const [id, x] of Object.entries(s.rel || {})) {
    const B = x.xb; if (!B || B.at == null || B.at < 0 || s.t < B.at) continue;
    if (s.t - B.at > XB.late) { B.at = -1; delete B.meet; continue; }
    if (!free(s, id, x) || s.fam?.affair || scenes.some((q) => q.kind === "event" || q.kind === "wedding") || (B.meet == null && G.xbT != null && s.t - G.xbT < XB.gap)) continue;
    const st = stateOf(s); if (B.meet != null && st !== "two") { B.at = -1; delete B.meet; continue; } // 몰래 만난 뒤 결혼하거나 헤어졌으면 접는다
    const sc = backScene(s, id, B.meet != null ? "ask" : st); if (!sc) continue;
    B.at = -1; delete B.meet; if (sc.lvt.st !== "ask") B.b = (B.b || 0) + 1; G.xbT = s.t; scenes.push(sc);
    log(s, `헤어졌던 ${jo(CHAR[id].name, "이", "가")} ${sc.lvt.st === "ask" ? "대답을 들으러 왔다" : "다시 찾아왔다"}.`, "love"); return;
  }
}
// 장면 만들기. st = solo | two | ask | wed
const EFF = { again: { mental: 2 }, friend: { mental: 1 }, no: { mental: -2 }, back: { mental: -4 }, meet: { mental: 1 }, tell: {}, end: { mental: 2 }, well: { mental: -1 }, look: { mental: -3 } };
const nmFill = (t, k, n) => String(t).replace(new RegExp(`\\{${k}(?::(이|은|을|과))?\\}`, "g"), (_, j) => (j ? jo(n, j, { 이: "가", 은: "는", 을: "를", 과: "와" }[j]) : n));
export function backScene(s, id, st, want) {
  const x = s.rel[id], B = x.xb || {}, kids = (s.fam?.kids || []).length, work = !s.co?.quit && !s.co?.fired, lastT = Math.max(x.exT ?? 0, x.last ?? 0), near = !want && st !== "ask" && ((work && isMate(s, id)) || s.t - lastT < 5) /* 회사에서 보거나 얼마 전에 본 사이: "몇 년 만이다"·"결혼했네?" 글을 안 쓴다 */, far = !want && !!curOf(s) && HL.isAway(s, curOf(s)), seen = (s.lvt = s.lvt || {}).xbS || [];
  const A = (LB()[st] || []).filter((q) => (!q.k || q.k === B.k || (q.k === "kid" && kids)) && !(q.nojob && !work) && !(near && (st === "wed" || JSON.stringify(q).includes("{ago}"))) && !(far && ["t_dinner", "t_shop", "t_book", "a_two"].includes(q.id))); if (!A.length) return null;
  const L = A.filter((q) => !seen.includes(q.id)), D0 = A.find((q) => q.id === want) || pick(s, L.length ? L : A, "xbs", id, s.t), j = jonOf(id) ? 1 : 0;
  const cur = curOf(s), cn = cur ? CHAR[cur].name : "그 사람", sn = CHAR[s.fam?.spouse]?.name || "배우자", W = LB().why?.[x.exKind] || LB().why?.drift || ["", ""];
  const F = (t) => (typeof t !== "string" ? t : nmFill(nmFill(t, "c", cn), "sp", sn).replace(/\{why\}/g, W[j]).replace(/\{ago\}/g, YM(Math.max(1, s.t - lastT))).replace(/\{span\}/g, YM(Math.max(1, B.n || 1))));
  const each = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "choices" ? v.map(each) : F(v)]));
  const sc = mkScene(s, id, each(D0), { fn: "lv_exback", tag: st === "wed" ? "지나간 사람" : "돌아온 사람", expr: st === "wed" ? "sad" : "neutral", eff: st === "wed" ? { ...EFF, tell: { family: 3 }, look: { mental: -3, family: -1 } } : EFF, data: { st, cur, id: D0.id } });
  if (sc && D0.bg) sc.bg = D0.bg;
  if (sc) s.lvt.xbS = [...seen, D0.id].slice(-12); return sc;
}
// 앞 장면에서 사정이 바뀌었으면 건너뛴다(love.js lvStale)
export const xbStale = (s, sc) => { const x = s.rel?.[sc.who], st = sc.lvt?.st; return !x || x.lover || x.spouse || (st === "ask" ? "two" : st) !== stateOf(s) || (sc.lvt.cur || null) !== curOf(s); };
function reunite(s, id, out) {
  const x = s.rel[id], k = x.xb?.k || "long", was = x.exKind; H.becomeLover(s, id, out); x.aff = Math.max(x.aff, XB.aff[k]);
  if (was === "crisis" || was === "busy") { x.tn = x.tn || {}; x.tn.cr = { lv: 1, t: s.t, kind: was === "busy" ? "misun" : "bore" }; out.push("같은 일로 두 번 헤어질 수도 있다 · 경고 1/2"); }
  log(s, `${jo(CHAR[id].name, "과", "와")} 다시 만나기로 했다.`, "love");
}
export const XB_CHOOSE = {
  lv_exback(s, r, i, okv, sc) { // 이름을 lv_back 으로 쓰면 고백 대답 장면(core.js)을 덮어쓴다
    const id = sc.who, x = s.rel[id], k = sc.choices[i]?.key, cur = sc.lvt?.cur, y = cur ? s.rel[cur] : null, out = []; if (!x) return [];
    x.last = s.t; const B = (x.xb = x.xb || {});
    if (k === "again" || k === "back") { reunite(s, id, out); return out; }
    if (k === "friend") { x.aff = Math.min(100, Math.max(x.aff + 10, 45)); B.c = s.t; return ["다시 연락하는 사이가 됐다"]; }
    if (k === "meet") { // 지금 만나는 사람에게 말하지 않고 만났다: 알아챌 수 있고, 한두 달 뒤 대답을 들으러 온다
      x.aff = Math.min(100, Math.max(x.aff + 8, 45)); B.meet = s.t; B.at = s.t + XB.ask[0] + Math.floor(hr(s, "xba", id, s.t) * (XB.ask[1] - XB.ask[0] + 1));
      if (y?.lover && hr(s, "xbc", id, s.t) < XB.caught) { y.aff = Math.max(0, y.aff - 8); out.push(`${jo(CHAR[cur].name, "이", "가")} 알고 있었다 · 호감 −8`); crRaise(s, cur, out, "jeal"); }
      return out.length ? out : [`${jo(CHAR[cur]?.name || "그 사람", "은", "는")} 아직 모른다`]; }
    B.c = s.t; B.b = XB.max; // 정리했다: 이 사람은 다시 오지 않는다
    if (k === "tell" && y?.lover) { y.aff = Math.min(100, y.aff + 4); return [`${CHAR[cur].name} 호감 +4`]; }
    if (k === "end" && y?.lover) { y.aff = Math.min(100, y.aff + 3); return [`${CHAR[cur].name} 호감 +3`]; }
    return [];
  },
};
