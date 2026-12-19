// 취미 개척 4묶음(12-18 대표 "4묶음 진행", 설계 docs/design/(26-12-17) 취미모임_새설계_v2.html 6~8장 · 작업표 (26-12-18) 취미개척_4묶음_작업표_v1.md):
// ① 시너지 여섯(바이브코딩·인별그램·파티룸·취업컨설팅·웹소설·구매대행) — 작은 배율로 1묶음 계산(모집·영상·장소비·워크숍 문의·기록·키트)에 붙인다
// ② 특전 둘(mod pnDecay·pnQ) · 숨은 특성 둘(mod pnRc·pnQ) ③ 엔딩 넷 · 단계 화보 넷(자료는 pioneer4_ev.js) ④ 운영진 칸(5단계 + 총무·부모임장이 다 있으면 투잡 칸 +1)
// ⑤ 10년 섞기: 취미 개척을 시작한 지 120달 되는 달에 "이걸 다른 거랑 섞어볼까?"(화보 pn_mix). 파이어 조건 없음. 고르면 취미는 두고 투잡을 하나 더(sj.u2 → SJ.found·SJ.start → slot15.js 가 그달 마감에 스승 장면)
//    섞은 첫 24달: 취미 개척 쪽에서 상대 투잡 손님 몫을 '취미 개척 섞기 보탬'으로 달마다 조금(상대 투잡 파일은 건드리지 않는다 · 공용 훅이 없어서). 이름값 80이면 ×1.5
// 스위치 D.PN4_ON(defs.js, 끄면 3묶음과 같다: 이 파일의 함수는 모두 1을 돌려주고 장면을 내지 않는다). pioneer.js 가 이 파일을 부른다(순환 import: 맨 위에서는 pioneer.js·sj.js 값을 쓰지 않는다)
// 저장(s.pioneer.x4): mix 섞기 { t 장면 달, shown?, k 고른 투잡, rec 추천 짝이면 1, ttl 섞은 모습, line 보탬 한 줄, no 1 안 섞음, skip 장면을 못 낸 까닭 } · low 모임이 줄어 혼자인 달 연속 · lowMax 그 최댓값 · reg 단골 유명인 레슨을 맡은 적
import * as D from "../defs.js";
import { log, jo, won, mod } from "../core.js";
import * as SYN from "../syn.js";
import * as SJ from "../sj.js";
import * as PN from "./pioneer.js";
import * as P2 from "./pioneer2.js";
import * as X4 from "./pioneer4_ev.js";
export { X4 };

const B = () => X4.P4B;
const N = (k) => D.SIDEJOBS[k]?.n || k;
const hashN = (x) => { let h = 7; for (const c of String(x)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export function ensure(T) {
  if (!T) return T;
  T.x4 = T.x4 || { mix: null, low: 0, lowMax: 0, reg: 0 };
  if ((T.v || 1) < 4) T.v = 4;
  return T;
}

// ───────── ① 시너지 · ② 특전·숨은 특성: 1묶음 계산에 곱하는 값(꺼져 있으면 모두 1) ─────────
const fitHob = (s, id) => !PN.isOld(s) && (X4.SYN_FIT[id] || []).includes(PN.grp(s)?.hb);
export const synK = (s, id) => (!D.PN4_ON || !SYN.on(s, "pn_" + id) ? 0 : fitHob(s, id) ? B().syn.fit : 1); // 시너지가 켜졌으면 1(잘 맞는 취미면 1.5), 아니면 0
export const rcK = (s, card) => (!D.PN4_ON ? 1 : (1 + B().syn.vb * synK(s, "vb")) * (card === "video" ? 1 + B().syn.ig * synK(s, "ig") : 1) * mod(s, "pnRc", 1)); // 모집(바이브코딩 · 인별그램 영상 · 숨은 특성)
export const vidFm = (s) => (!D.PN4_ON ? 1 : 1 + B().syn.igFm * synK(s, "ig")); // 짧은 영상 이름값
export const venK = (s) => (!D.PN4_ON ? 1 : Math.max(0, 1 - B().syn.pr * synK(s, "pr"))); // 클래스·정규 과정 장소비(파티룸)
export const wsK = (s) => (!D.PN4_ON ? 1 : 1 + B().syn.cs * synK(s, "cs")); // 워크숍 문의(취업컨설팅)
export const logK = (s) => (!D.PN4_ON ? 1 : 1 + B().syn.wn * synK(s, "wn")); // 기록 이름값(웹소설)
export const kitK = (s) => (!D.PN4_ON ? 1 : 1 + B().syn.by * synK(s, "by")); // 키트 수입(구매대행)
export const qK = (s) => (!D.PN4_ON ? 1 : mod(s, "pnQ", 1)); // 클래스 문의(특전 가르치는 손 · 숨은 특성)
export const decK = (s) => (!D.PN4_ON ? 1 : mod(s, "pnDecay", 1)); // 이름값 식는 속도(특전 원조의 이름값)

// ───────── ④ 운영진 칸: 5단계 + 첫 모임에 총무·부모임장이 둘 다 있으면 투잡 칸 +1(sj.js slotsX 가 plugin.slot 으로 읽는다 · 15년 잠금이 풀린 뒤에만 붙는다) ─────────
export const slotOk = (s) => !!D.PN4_ON && SJ.isActive(s, "pioneer") && (s.pioneer?.g || 0) >= 5 && !!P2.holder(s, 0, "treas") && !!P2.holder(s, 0, "vice");
// 총무·부모임장 자리를 손으로 비울 때: 칸이 줄어 하는 투잡이 넘치면 막는다(sj.js slotLock). 저절로 내려놓는 경우(사이가 식음·따로 차림)는 막지 않는다
export function roleWhy(s, arg) {
  if (!D.PN4_ON) return null; const [gi, role, mid] = String(arg || "").split(":"); if (+gi !== 0 || mid || !["treas", "vice"].includes(role) || !slotOk(s)) return null;
  const g = s.pioneer.groups[0]; return SJ.slotLock(s, () => { const v = g.roles[role]; delete g.roles[role]; return () => { g.roles[role] = v; }; });
}

// ───────── ⑤ 10년 섞기 ─────────
const canMix = (k) => k !== "pioneer" && !!SJ.mainPlay(k);
function recsOf(s) {
  const g = PN.grp(s), free = (k) => canMix(k) && !SJ.isActive(s, k), byFit = (L) => L.sort((a, b) => SJ.fit(s, b).v - SJ.fit(s, a).v || a.localeCompare(b));
  const base = g?.old ? [] : (X4.MIX[g?.hb]?.k || []).filter(free);
  const rest = byFit(Object.keys(D.SIDEJOBS).filter((k) => free(k) && !base.includes(k)));
  const rec = [...base, ...rest].slice(0, 2); // 다니던 취미 길이나 추천 짝을 이미 하고 있으면 궁합 높은 순으로 채운다
  return { rec, more: rest.filter((k) => !rec.includes(k)).slice(0, 4) };
}
const recTitle = (s, k) => X4.MIX[PN.grp(s)?.hb]?.L?.[k] && !PN.isOld(s) ? X4.MIX[PN.grp(s).hb].L[k] : null;
export function mixWhy(s) { if (SJ.mains(s).length >= 2) return "full"; const C = recsOf(s); return C.rec.length ? null : "none"; }
export function mixScene(s, more) {
  const T = s.pioneer, g = PN.grp(s); if (!g?.made) return null;
  const C = recsOf(s), nm = `「${g.nm}」`, y = Math.max(1, Math.round((s.t - (T.t0 ?? s.t)) / 12)), fg = (k) => SJ.fit(s, k).g;
  const lab = (k) => { const t = recTitle(s, k); return t ? `${N(k)} · "${t[0]}" · 궁합 ${fg(k)}` : `${N(k)} · 궁합 ${fg(k)}`; };
  if (more) {
    if (!C.more.length) return null;
    return { kind: "event", tag: "취미 개척", title: "무엇이랑 섞을까", text: X4.MIX_TX.more(nm), bg: "studio", pace: "keep", onChoose: "pn_mix", pnK: [...C.more, null],
      choices: [...C.more.map((k) => ({ t: lab(k), eff: {}, text: "" })), { t: "지금은 안 섞는다", eff: {}, text: "" }] };
  }
  if (!C.rec.length) return null;
  return { kind: "event", tag: "취미 개척", title: X4.MIX_TX.t, text: X4.MIX_TX.x(nm, y, !!g.old), bg: "studio", cine: "pn_mix", pace: "keep", onChoose: "pn_mix", pnK: [...C.rec, ...(C.more.length ? ["more"] : []), null],
    choices: [...C.rec.map((k) => ({ t: lab(k), eff: {}, text: "" })), ...(C.more.length ? [{ t: "다른 투잡도 본다", eff: {}, text: "" }] : []), { t: "지금은 안 섞는다", eff: {}, text: "" }] };
}
function mixStart(s, k) {
  const T = ensure(s.pioneer), g = PN.grp(s), sj = s.sj;
  if (!canMix(k) || SJ.isActive(s, k)) return { ok: false, msg: "지금은 이 일을 시작할 수 없다." };
  if (SJ.mains(s).length >= 2) return { ok: false, msg: "이미 두 가지 일을 하고 있다." };
  const had = sj.u2; if (!sj.u2) sj.u2 = { t: s.t, pn: 1 }; sj.addT = s.t; // 새 도전과 같은 칸 열기(15년 잠금 대신 10년 섞기로). '투잡을 하나 더?' 장면은 이걸로 갈음
  if (!SJ.isFound(s, k)) SJ.found(s, k, `「${g.nm}」 모임에서`);
  const res = SJ.start(s, k); if (!res.ok) { if (!had) delete sj.u2; return res; }
  const ttl = recTitle(s, k) || null, rec = !!ttl;
  T.x4.mix = { t: s.t, k, rec: rec ? 1 : 0, ttl: ttl ? ttl[0] : `${jo(`「${g.nm}」`, "과", "와")} ${N(k)}`, line: ttl ? ttl[1] : X4.MIX_ANY };
  log(s, `「${g.nm}」에 ${jo(N(k), "을", "를")} 섞었다. ${T.x4.mix.ttl}.`, "work");
  return res;
}
export const choose = {
  pn_mix(s, r, i, ok, sc) {
    const T = ensure(s.pioneer), g = PN.grp(s), k = sc?.pnK?.[i], nm = `「${g?.nm || "내 모임"}」`;
    if (k === "more") { const sc2 = mixScene(s, true); if (sc2) { s.sceneQ = s.sceneQ || []; s.sceneQ.unshift(sc2); } s._sceneText = X4.MIX_TX.more(nm); return []; }
    if (!k) { T.x4.mix = { ...(T.x4.mix || {}), t: T.x4.mix?.t ?? s.t, no: 1 }; s._sceneText = X4.MIX_TX.no; return ["취미 개척 하나로 이어 간다"]; }
    const res = mixStart(s, k);
    if (!res.ok) { T.x4.mix = { ...(T.x4.mix || {}), t: T.x4.mix?.t ?? s.t, no: 1 }; s._sceneText = `화이트보드 앞에서 한참 서 있었다. ${res.msg || "지금은 때가 아니다."}`; return [res.msg || "섞지 못했다"]; }
    const M = T.x4.mix;
    s._sceneText = `화이트보드에 선을 이었다. ${nm} ─ ${N(k)}. 그 아래에 이름을 하나 적었다. "${M.ttl}".\n\n취미는 그대로 둔다. 모임 날 저녁도 그대로다. 대신 모임 사람들이 새 일의 첫 손님이 되어 줄 것 같다.`;
    return [`${N(k)} 시작 · 취미 개척은 그대로`, ...(res.hid || []).map((x) => `숨은 특성: ${x}`)];
  },
};

// ───────── 달 마감(pioneer.js month 가 2묶음 뒤 · 3묶음 앞에 부른다: 섞기 장면이 있는 달은 3묶음 장면이 다음 달로 비킨다) ─────────
export function month(s, r, notes, scenes) {
  if (!D.PN4_ON) return; const T = ensure(s.pioneer), g = PN.grp(s); if (!g?.made) return;
  const X = T.x4, F = B().end.fade, MB = B().mix;
  if (T.ce?.reg) X.reg = 1; // 엔딩 '유명인이 다니는 클래스'
  if ((T.months || 0) >= F.from && (T.peakFans || 0) >= F.peak && g.fans <= F.low) { X.low = (X.low || 0) + 1; X.lowMax = Math.max(X.lowMax || 0, X.low); } else X.low = 0; // 쓴 엔딩 '혼자 남은 모임'
  // 섞은 첫 24달: 모임 사람들이 상대 투잡 손님이 되어 준 몫
  const M = X.mix; if (M?.k && !M.no && s.t - M.t < MB.mo && SJ.isActive(s, M.k)) {
    const v = Math.round((M.rec ? MB.v : MB.vo) * (T.fame >= MB.fm ? MB.fmK : 1) * SYN.pi(s) * 10) / 10; PN.book(s, "inc", X4.MN4.mix, v);
    const a = s.t - M.t; if (a === 0 || a === 12 || a === MB.mo - 1) notes.push(`취미 개척 × ${N(M.k)}: ${M.line} · +${won(Math.round(v))}`);
  }
  // 10년 섞기 장면(한 번)
  if (!X.mix && T.t0 != null && s.t - T.t0 >= MB.at && !s.over && !s.ended) {
    const why = mixWhy(s); if (why) { X.mix = { t: s.t, skip: why }; return; }
    const sc = mixScene(s, false); if (sc) { X.mix = { t: s.t, shown: 1 }; scenes.push(sc); } else X.mix = { t: s.t, skip: "none" };
  }
}

// ───────── 봇(sim/balance_bot.mjs 는 pioneer.js botPick 을 부른다): PNMIX 없음·0 = 안 섞음 · 1·2 = 추천 첫째·둘째 · 투잡 키 = 그 투잡(추천에 없으면 '다른 투잡도 본다' → 거기서) ─────────
export function botPick(s, sc) {
  if (sc.onChoose !== "pn_mix") return null;
  const m = typeof process !== "undefined" ? process.env?.PNMIX : null, L = sc.pnK || [], no = L.indexOf(null);
  if (!m || m === "0") return no >= 0 ? no : L.length - 1;
  if (m === "1" || m === "2") { const i = +m - 1; return L[i] && L[i] !== "more" ? i : 0; }
  if (m === "seed") { const R = L.filter((k) => k && k !== "more"); return R.length ? L.indexOf(R[hashN(String(s.seed ?? "")) % R.length]) : no; }
  const i = L.indexOf(m); if (i >= 0) return i; const mo = L.indexOf("more"); return mo >= 0 ? mo : no;
}

// ───────── 시험 주소(pioneer_ui.js 가 부른다): -pnmix 섞기 장면 · -pnmixmore 다른 투잡 장면 · -pnmixed 섞은 뒤(바이브코딩 등 추천 첫째로) ─────────
export function demo4(s, h) {
  const T = ensure(s.pioneer), g = PN.grp(s); if (!D.PN4_ON || !g?.made) return null; h = String(h || ""); const has = (k) => new RegExp(`-${k}(?=-|$)`).test(h);
  if (has("pnmix") || has("pnmixmore") || has("pnmixed")) { T.t0 = Math.min(T.t0 ?? s.t, s.t - B().mix.at); T.x4.mix = null; }
  if (has("pnmix")) { T.x4.mix = { t: s.t, shown: 1 }; return mixScene(s, false); }
  if (has("pnmixmore")) { T.x4.mix = { t: s.t, shown: 1 }; return mixScene(s, true); }
  if (has("pnmixed")) { const k = recsOf(s).rec[0]; if (k) mixStart(s, k); return null; }
  return null;
}
