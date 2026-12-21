// 12-21 대표 "결혼하고도 여자들이 똑같은 컨셉으로 대하는데 … 결혼하고나면 이혼하기전까지 모든 하트가 네모가 되게 · 말투도 변경 · 너무 공격적으로 들이대면 네모가 하트로 바뀌는 타입 ·
//   호감 70 넘어가면 그친구가 속앓이하는걸 보여줘" · "남자도 마찬가지" · "애있으면 바람은 절대 안되게, 애없을때는 계속 내가 공략하면 특정 인물들은 · 칼같이 끊는 타입도"
// 스위치 D.WEDLINE_ON(끄기 WEDL=0 · -wedloff). 글 data/wed_line.json → GEN.WED_LINE, 사람별 타입 data/love_person/<id>.json "wed" → GEN.LOVE_P[id].wed
//   타입: sway 흔들림(선 넘는 말이 쌓이면 ♥로, 아이가 없을 때만) · line 선 긋기(매번 정중히 거절, 세 번 뒤엔 그 보기가 안 나옴) · cut 칼차단(첫 번은 경고, 두 번째는 영영 연락 끊김 · 이혼해도 그대로)
// 상태: s.rel[id].wl = { n 선 넘은 횟수, lt 마지막 달, w 경고 달, cut 끊긴 달, sw 마음이 기운 달, sk 속앓이 본 달 }
import * as D from "./defs.js";
import { CHAR, jo, isRomanceable } from "./core.js";
import { isJon } from "./ptalk.js";
import * as GEN from "../gen/data.js";

export const on = () => !!D.WEDLINE_ON;
const W = () => GEN.WED_LINE || {};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const hs = (str) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const pick = (L, k) => (Array.isArray(L) && L.length ? L[hs(k) % L.length] : null);
export const hasKid = (s) => (s.fam?.kids || []).length > 0 || s.fam?.pregnant != null;
const TYPES = ["sway", "line", "line", "cut", "sway", "line", "cut", "line", "sway", "cut"];
export function typeOf(id) { const t = GEN.LOVE_P?.[id]?.wed; return ["sway", "line", "cut"].includes(t) ? t : TYPES[hs(id) % TYPES.length]; }
const wl = (x) => (x.wl = x.wl || { n: 0 });
// 그 사람이 나에게 존댓말을 쓰나(인사말 말투로 본다)
const jonTo = (id) => isJon(CHAR[id]?.lines?.hello || ""); // 12-21 QA: 죠·니까·요, 끝도 존댓말로
const spName = (s) => CHAR[s.fam?.spouse]?.name || "그 사람";
const fill = (s, id, t) => String(t || "").replace(/\{n\}/g, CHAR[id]?.name || "").replace(/\{sp\}/g, spName(s));
const say = (s, id, o) => (o ? fill(s, id, (jonTo(id) ? o.p : o.b) || o.b || o.p || "") : "");

export const cutOf = (s, id) => on() && s.rel?.[id]?.wl?.cut != null;
// 결혼한 동안 ♥가 ◆가 되는 사람: 배우자·바람 상대가 아니고, 마음이 기운(sw) 뒤가 아닌 연애 인물
export function locked(s, id) {
  if (!on() || !s.fam?.spouse) return false; const x = s.rel?.[id], c = CHAR[id]; if (!c || x?.spouse || x?.affair || id === s.fam.spouse) return false;
  if (!isRomanceable(s, c)) return false; return !(x?.wl?.sw != null && !hasKid(s));
}
// 이름 옆 표시(core.js markOf0 가 먼저 묻는다)
export function mark(s, id) {
  if (!on()) return null; const x = s.rel?.[id];
  if (x?.wl?.cut != null) return { k: "dia", label: "연락 끊은 사이" };
  if (locked(s, id)) { const c = CHAR[id]; return { k: "dia", label: c.rank ? "동료" : c.crew ? "합방 동료" : (x?.aff || 0) >= 20 ? "친구" : "지인" }; } // 12-21 QA: 회사 사람·인플루언서는 원래 이름표
  return null;
}
// 결혼한 뒤 그 사람의 인사(말 걸기 첫마디·인물 창 인사)
export function hello(s, id) { if (!locked(s, id) || cutOf(s, id)) return ""; const x = s.rel?.[id]; if (!x || (x.met ?? s.t) >= (s.fam.marriedT ?? 0) || (x.aff || 0) < 30) return ""; /* 12-21 QA: 결혼 전부터 알던 사이에게만(글이 예전 사이를 전제한다) */ return say(s, id, pick(W().hello?.[typeOf(id)], `${id}:${s.t}`)); }

// ── 선 넘는 말: 말 걸기 보기 맨 아래에 가끔(아이가 없을 때만) ──
export function crossOk(s, id) {
  if (!locked(s, id) || hasKid(s) || cutOf(s, id)) return false; const x = s.rel[id], t = typeOf(id), w = x.wl || {};
  if ((x.aff || 0) < 40 || (w.lt ?? -99) >= s.t) return false; if (t === "line" && (w.n || 0) >= 3) return false; return true;
}
// 지금 선을 넘으면 어떻게 될지(보기 글에 미리 넣는다 · 고르면 apply 가 상태를 바꾼다)
function plan(s, id) {
  const x = s.rel[id], t = typeOf(id), n = (x.wl?.n || 0) + 1, R = W().react || {}, k = `${id}:${s.t}:${n}`;
  if (t === "sway") { const i = n >= 3 && (x.aff || 0) >= 60 ? 2 : n === 1 ? 0 : 1; const o = pick(R.sway?.[i], k); return { t, i, aff: [2, 4, 6][i], o }; }
  if (t === "line") return { t, i: 0, aff: -3, o: pick(R.line, k) };
  const w = x.wl?.w != null; return { t, i: w ? 1 : 0, aff: w ? -40 : -12, o: pick(w ? R.cut : R.warn, k) };
}
export function addCross(s, r, id, sc) {
  if (!sc || sc.onChoose !== "talk_pick" || !Array.isArray(sc.choices) || !crossOk(s, id) || !r.chance(0.45)) return sc;
  const P = plan(s, id), L = W().cross || [], me = pick(L, `${id}:${s.t}:c`) || "\"오늘따라 집에 가기 싫다.\""; if (!P.o) return sc;
  sc.wlP = P; sc.choices.push({ t: me, eff: { aff: P.aff }, text: `{${id}}"${say(s, id, P.o)}" ${fill(s, id, P.o.nar || "")}`.trim() }); sc.wl = sc.choices.length - 1; if (Array.isArray(sc.tq)) sc.tq.push(0);
  return sc;
}
export function apply(s, id, out, P0) {
  const x = s.rel?.[id]; if (!x) return; const P = P0 || plan(s, id), w = wl(x); /* 12-21 QA: 보기에 적힌 반응 그대로(호감이 먼저 더해져 단계가 바뀌던 것) */ w.n = (w.n || 0) + 1; w.lt = s.t;
  if (P.t === "sway" && P.i === 2) { w.sw = s.t; if (x.heart == null) x.heart = s.t; out.push(`${jo(CHAR[id].name, "과", "와")} 사이에 선이 흐려졌다`); }
  else if (P.t === "cut" && P.i === 0) { w.w = s.t; out.push("분위기가 싸늘해졌다"); }
  else if (P.t === "cut") { w.cut = s.t; x.aff = Math.min(x.aff || 0, 5); x.helper = null; x.helperOk = false; /* 12-21 QA: 조력자도 끝 */ out.push(`${jo(CHAR[id].name, "이", "가")} 연락을 끊었다`);
    if (hs(`${id}:${s.t}:sp`) % 100 < 35 && s.fam?.spouse) { s.fam.happy = clamp((s.fam.happy || 0) - 10, 0, 100); const L = W().cutSpouse; const l = pick(L, `${id}:cs`); if (l) out.push(fill(s, id, l)); out.push("가족 행복 −10"); } }
  else if (P.t === "line") out.push("정중하게 선을 그었다");
}

// ── 매달: 아이가 생기면 바람 상대가 먼저 정리 · 마음 깊은 사람의 속앓이(한 사람에 한 번) ──
export function month(s, r, scenes) {
  if (!on() || !s.fam?.spouse) return false; const busy = scenes.some((q) => q.kind === "event");
  const a = s.fam.affair;
  if (a && hasKid(s)) { const id = a.who, x = s.rel[id], sc = pick(W().kidEnd, `${id}:ke`);
    if (x) { x.affair = false; x.aff = clamp((x.aff || 0) - 25, 0, 100); if (x.wl) delete x.wl.sw; }
    s.fam.affairPast = { t: s.t, sus: a.sus || 0 }; s.fam.affair = null;
    scenes.push({ kind: "event", who: id, expr: "sad", title: sc?.title || "여기까지", text: say(s, id, sc?.text) || `${CHAR[id]?.name || "그 사람"}에게서 마지막 메시지가 왔다. "여기까지 할게."`, choices: [{ t: "보낸다", eff: { mental: -6 }, text: "답장을 쓰다가 지웠다." }] });
    return "end"; }
  if (busy) return false;
  const C = Object.entries(s.rel || {}).filter(([id, x]) => CHAR[id] && locked(s, id) && !x.wl?.cut && x.wl?.sk == null && (x.aff || 0) >= 70 && s.t - (x.last ?? -99) <= 6);
  if (!C.length || s.t - (s.fam.marriedT ?? s.t) < 3 || s.t - (s.flags?.wlSok ?? -99) < 4 || !r.chance(0.3)) return false;
  const [id, x] = r.pick(C), t = typeOf(id), sc = pick(W().sok?.[t], `${id}:sk`); if (!sc) return false;
  wl(x).sk = s.t; s.flags = s.flags || {}; s.flags.wlSok = s.t;
  const CH = W().sokCh || {}, near = t === "sway" && !hasKid(s);
  const ch = [["ignore", 0, 0], ["line", -8, 0], ...(near ? [["near", 5, 1]] : [])].filter(([k]) => CH[k]).map(([k, aff, nn]) => ({ t: CH[k].t, eff: { aff }, text: `{${id}}"${say(s, id, CH[k].after)}" ${fill(s, id, CH[k].after?.nar || "")}`.trim(), wk: k, nn }));
  if (!ch.length) return false;
  scenes.push({ kind: "event", who: id, expr: "sad", tag: "속앓이", title: fill(s, id, sc.title), text: say(s, id, sc.text), onChoose: "wl_sok", choices: ch });
  return true;
}
export const WL_CHOOSE = {
  wl_sok(s, r, i, okv, sc) { const c = sc?.choices?.[i], x = s.rel?.[sc?.who]; if (!c || !x) return []; const w = wl(x);
    if (c.wk === "line") { w.n = typeOf(sc.who) === "sway" ? 0 : Math.max(w.n || 0, 3); return ["조용히 선을 그었다"]; } // 12-21 QA: 흔들림에게 선을 그으면 처음부터(바로 ♥가 되던 것)
    if (c.wk === "near") { w.n = (w.n || 0) + 2; if ((x.aff || 0) >= 60 && w.n >= 3) { w.sw = s.t; if (x.heart == null) x.heart = s.t; return [`${jo(CHAR[sc.who].name, "과", "와")} 사이에 선이 흐려졌다`]; } return ["한 발 다가갔다"]; }
    return []; },
};
