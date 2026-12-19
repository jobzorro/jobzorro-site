// 취미 개척 3묶음(12-17 대표 "3묶음 만들어"): ① 취미마다 관심 갖는 기존 인물이 모임에 찾아온다(처음이면 첫 만남 장면, 아는 사이면 "어? 여기서 보네") → 회원(T.ext)이 되고 운영진도 맡는다
// ② 첫 세 명(서하늬 c162 + 이름 붙은 가상 회원 둘)이 카드로 남고, 몇 년 뒤 강사가 되거나 · 따로 나가 모임을 차리거나 · 결혼식에 부르거나 · 연락이 끊긴다 ③ 나만의 기술(실력 50·70·90에서 하나씩)
// ④ 라이벌·유명인·단골 얼굴(공하람 c163 · 석다온 c164 · 하보람 c165 · 오세린 c166) ⑤ 3묶음 사건(pioneer3_ev.js EV3)
// 스위치 PN3_ON(defs.js, 끄면 2묶음과 같다. PN2_ON 이 꺼지면 같이 꺼진다). pioneer.js 가 이 파일을 부른다(순환 import: 맨 위에서는 pioneer.js · pioneer2.js 값을 쓰지 않는다)
// 저장(s.pioneer.x3): fan {인물 id: 온 달} · fanT 마지막으로 온 달 · f3 첫 세 명 [{ id, nm, tr, cid?, job, line, t, fate, fT }] · f3T 생긴 달 · tech {0|1|2: 고른 번호} · last 3묶음 사건 달
//   첫 세 명 가운데 가상 회원은 2묶음 단골(T.mem, f3:1)로, 서하늬와 관심 인물은 T.ext[id] = { gi, tr, rel } 로 들어간다(2묶음 memOf 가 둘 다 본다)
import * as D from "../defs.js";
import { CHAR, ensureRel, addAff, meetScene, log, jo, isGone } from "../core.js";
import * as PN from "./pioneer.js";
import * as P2 from "./pioneer2.js";
import * as X3 from "./pioneer3_ev.js";
import * as SYN from "../syn.js";
import * as HL from "../heroine.js";
export { X3 };

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const env = (k) => (typeof process !== "undefined" && process.env?.[k] ? JSON.parse(process.env[k]) : null);
const hashN = (x) => { let h = 7; for (const c of String(x)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const hasEv = (scenes) => scenes.some((x) => x.kind === "event" || x.kind === "meet");
// 손잡이(봇 시험: PN3B='{"fan":{"p":0.2}}')
export const P3B = { fan: { p: 0.16, gap: 5, fans: 5, rel0: 52, aff: 0.8, affCap: 45, max: 6 } /* aff: 모임에서 만나면 달마다 호감(12-17 QA: 1.5는 연애가 너무 빨라 0.8 · 45까지만) */, ev: 0.45, f3: { aff: 6 }, tech: { on: 1, k: 0.4, old: 0.5 } }; /* tech.k: 기술 효과 배율(12-17 640판: 1이면 새 취미 혼자가 끈 판보다 +5%p 남짓이라 0.4, 다니던 취미는 거기에 0.5 더 곱함). 글의 숫자는 배율을 곱해 보여 준다 */
{ const o = env("PN3B"); if (o) for (const [k, v] of Object.entries(o)) if (v && typeof v === "object" && !Array.isArray(v) && P3B[k]) Object.assign(P3B[k], v); else P3B[k] = v; }
// 2묶음 단골 이름표 중 3묶음에서 얼굴이 생긴 사람(같은 이름이면 그 인물 얼굴·관계로 잇는다)
export const MEM_CID = { 하보람: "c165", 오세린: "c166" };
export const RIVAL_CID = "c163";

export function ensure(T) {
  if (!T) return T; P2.ensure(T);
  T.x3 = T.x3 || { fan: {}, fanT: -99, f3: null, f3T: null, tech: {}, last: -99 };
  if (!T.x3.tech) T.x3.tech = {};
  if ((T.v || 1) < 3) T.v = 3;
  return T;
}
const st = (s) => ensure(s.pioneer);
const ok = (id) => !!CHAR[id];

// ───────── 성격 → 2묶음 운영진 궁합 성격 ─────────
const TR_OF = [[/꼼꼼|원칙|성실|차분|과묵|집요/, "tidy"], [/듬직|덤덤|무뚝뚝|느긋|다정|따뜻/, "steady"], [/유쾌|수다|발랄|싹싹|사교|넉살|털털/, "chat"], [/빠름|효율|열정|전략/, "quick"], [/야망|승부욕|당당|도도/, "ambit"], [/엉뚱|허당|낙천|덜렁|솔직|호기심/, "loose"]];
export function trOf(id) { const p = (CHAR[id]?.personality || []).join(" "); for (const [re, k] of TR_OF) if (re.test(p)) return k; return "steady"; }

// ───────── ① 관심 인물 ─────────
// 이 모임 취미에 관심 갖는 인물(새 취미는 FANS, 다니던 취미는 그 취미를 좋아하는 이번 판 인물 중 셋). 판에 없는 사람·배우자·세상을 떠난 사람·아직 입사 전 신입은 뺀다
export function fansOf(s, g) {
  if (!g?.hb) return [];
  let L = g.old ? (() => { const H = D.HOBBIES[g.hb]; if (!H) return []; return (s.cast || []).filter((id) => (CHAR[id]?.likes || []).some((l) => H.like.includes(l))).sort((a, b) => hashN(s.seed + a) - hashN(s.seed + b)).slice(0, 3); })() : PN.HOBS[g.hb]?.fans || [];
  return L.filter((id) => ok(id) && !isGone(s, id) && !HL.isAway(s, id) && s.rel?.[id]?.exT == null && !s.rel?.[id]?.affair && !s.rel?.[id]?.spouse && !s.rel?.[id]?.lover && /* 12-17 QA: 떠난 사람·멀리 간 사람·헤어진 사람·바람 상대는 빼기 */ (s.cast?.includes(id) || s.rel?.[id]) && !(CHAR[id].hire && !(s.co?.hired || []).includes(id) && !s.rel?.[id]));
}
const extIn = (s) => Object.keys(s.pioneer?.ext || {}).filter((id) => P2.memOf(s, id));
const fanWhy = (s, id, g) => X3.WHY[id] || `"${PN.hobOf(g)?.n || "이 취미"} 얘기를 듣고 궁금해서 왔어요."`;
function joinExt(s, id, gi, rel) { const T = s.pioneer; T.ext[id] = { gi, tr: trOf(id), rel: rel ?? P3B.fan.rel0 }; if (!s.cast.includes(id)) s.cast.push(id); }
// 관심 인물이 찾아오는 장면(처음이면 core 첫 만남 장면에 머리말, 아는 사이면 반가운 장면)
export function fanScene(s, id, gi = 0) {
  const T = st(s), g = T.groups[gi], nm = `「${g?.nm || "내 모임"}」`, c = CHAR[id], known = !!s.rel?.[id];
  T.x3.fan[id] = s.t; T.x3.fanT = s.t; if (g && !gi) g.fans += 1; /* 두 번째 모임으로 온 사람은 모이는 사람 수에 안 더한다(12-17 640판: 두 모임이 혼자보다 너무 앞서서) */
  ensureRel(s, id); joinExt(s, id, gi, known ? clamp(P3B.fan.rel0 + (s.rel[id].aff || 0) / 4, 40, 85) : P3B.fan.rel0);
  log(s, `${jo(c.name, "이", "가")} ${nm} 회원이 됐다.`, "work");
  if (!known) { const sc = meetScene(s, id, `${nm} 모임 날, 처음 보는 사람이 문을 열었다. 소문을 듣고 왔단다. ${fanWhy(s, id, g)} `); sc.title = `관심 회원 · ${c.name}`; sc.tag = "취미 개척"; return sc; }
  return { kind: "event", tag: "취미 개척", who: id, title: `어? 여기서 보네 · ${c.name}`, text: `${nm} 모임 날, 문이 열리고 낯익은 얼굴이 들어왔다. ${jo(c.name, "이", "가")} 눈을 동그랗게 뜬다.\n\n"어? 여기 모임장이 그쪽이었어요? 소문 듣고 왔는데." ${fanWhy(s, id, g)}`,
    choices: [{ t: "반갑게 맞아 첫날 자리에 앉힌다", eff: { aff: 6, mental: 1 }, text: `"아는 사람이 여는 거면 믿고 다니죠." ${c.name}의 이름표가 단톡방 사진에 처음 찍혔다.` },
      { t: "\"처음 오셨어요? 참가비는 선불입니다\" 장난친다", check: { stat: "charm", dc: 40 }, ok: { text: `${jo(c.name, "이", "가")} 웃음을 터뜨렸다. "원조는 텃세도 원조네요." 그날 뒤풀이까지 남았다.`, eff: { aff: 9 } }, ng: { text: `${jo(c.name, "이", "가")} 진짜로 지갑을 꺼냈다. 한참 해명했다.`, eff: { aff: 2 } } },
      { t: "다른 회원처럼 똑같이 대한다", eff: { aff: 3, mental: 1 }, text: "끝나고 문자가 왔다. \"아는 척 안 해 줘서 편했어요. 다음 주에 또 갈게요.\"" }] };
}
function fanTick(s, r, notes, scenes) {
  const T = s.pioneer, X = T.x3, B = P3B.fan;
  // 모임에서 만나면 관계가 오른다(그달 모임을 두 번 넘게 열었으면 회원인 기존 인물 모두와 · 한 달 한 번)
  for (const id of extIn(s)) { const m = P2.memOf(s, id), g = T.groups[m.gi]; const met = m.gi ? (g?.meetM || 0) >= 1 || (g?.last?.meets || 0) >= 1 : T.meetM >= 2; if (!met || !s.rel?.[id]) continue; if ((s.rel[id].aff || 0) < B.affCap) addAff(s, id, B.aff); s.rel[id].last = s.t; }
  if (hasEv(scenes) || s.t - X.fanT < B.gap || Object.keys(X.fan).length >= B.max) return;
  const L = []; T.groups.forEach((g, gi) => { if (g?.made && g.fans >= B.fans) for (const id of fansOf(s, g)) if (X.fan[id] == null && !T.ext[id]) L.push([id, gi]); });
  if (!L.length || !r.chance(B.p * (T.bm?.on ? 1.6 : 1))) return;
  const [id, gi] = L[0]; scenes.push(fanScene(s, id, gi));
}

// ───────── ② 첫 세 명 ─────────
export const f3Of = (s) => s.pioneer?.x3?.f3 || [];
export const f3Mem = (s, x) => (x.cid ? P2.memOf(s, x.cid) : P2.memOf(s, x.id));
export function f3Make(s, r) {
  const T = st(s), g = PN.grp(s); if (T.x3.f3) return null;
  const pool = X3.F3_POOL.filter((x) => !(T.mem || []).some((m) => m.nm === x.nm)), h = hashN(String(s.seed ?? "") + g.hb), a = pool[h % pool.length], b = pool.filter((x) => x !== a)[(h >>> 3) % (pool.length - 1)];
  const L = [];
  const hn = X3.HANUI; if (ok(hn) && !isGone(s, hn) && !s.rel?.[hn]?.spouse) { L.push({ id: hn, nm: CHAR[hn].name, tr: "loose", cid: hn, job: CHAR[hn].job, line: "첫날 첫 회 도장 수첩을 내밀었다. 도장이 없다고 하자 사인을 받아 갔다.", t: s.t, fate: null }); }
  for (const x of [a, b]) { if (!x || L.length >= 3) continue; const id = "pm" + ((T.mem || []).length + 1); T.mem.push({ id, nm: x.nm, tr: x.tr, gi: 0, rel: 64, t: s.t, who: x.job, f3: 1 }); L.push({ id, nm: x.nm, tr: x.tr, job: x.job, line: x.line, t: s.t, fate: null }); }
  T.x3.f3 = L; T.x3.f3T = s.t; return L;
}
function f3Scene(s) {
  const T = s.pioneer, g = PN.grp(s), L = f3Of(s);
  return { kind: "story", tag: "취미 개척", title: "첫 세 명", text: `「${g.nm}」 세 번 연속 빠지지 않고 온 사람이 처음으로 셋이 됐다. 의자 셋, 컵 셋, 이름표 셋. 처음으로 '고정'이라고 부를 수 있는 사람들이다.\n\n${L.map((x) => `· ${x.nm} 씨(${x.job}) ${x.line}`).join("\n")}\n\n이 셋이 이 취미의 첫 수강생이다. 나중에 누가 원조를 물으면, 이 셋이 증인이다.`, bg: "studio", choices: [{ t: "셋의 이름을 기록장 첫 장에 적는다", eff: { mental: 2 }, text: "날짜를 적고, 이름 셋을 적었다. 내 이름은 맨 아래에 작게." }] };
}
function f3Tick(s, r, notes, scenes) {
  const T = s.pioneer, X = T.x3, g = PN.grp(s);
  if (!X.f3) { if (g.fans > 15) { X.f3 = []; return; } /* 예전 저장처럼 이미 사람이 많은 모임은 첫 세 명을 건너뛴다 */ if (g.fans >= 3 && !PN.isOld(s) && !scenes.length) { /* 12-17 QA: 다른 장면이 있는 달은 다음 달로 */ f3Make(s, r); scenes.push(f3Scene(s)); const hn = X3.HANUI; if (X.f3.some((x) => x.cid === hn)) scenes.push(hanuiScene(s)); } return; }
  if (hasEv(scenes)) return;
  const i = X.f3.findIndex((x, k) => !x.fate && s.t - X.f3T >= X3.FATE.at + k * X3.FATE.gap); if (i < 0) return;
  const x = X.f3[i], m = f3Mem(s, x);
  if (!m) { x.fate = "fade"; x.fT = s.t; return; }
  if (x.cid && (s.rel?.[x.cid]?.lover || s.rel?.[x.cid]?.spouse)) { x.fate = "love"; x.fT = s.t; return; }
  const k = fateOf(s, x, m); x.fate = k; x.fT = s.t;
  if (k === "stay") return;
  if (k === "rival") { const c = rivalOut(s, r, x, m); if (c) scenes.push(rivalScene(s, c, x)); return; }
  scenes.push(fateScene(s, x, k, i));
}
// 갈림 정하기: 사이가 좋고 강사 이상이면 강사 · 욕심 많거나 사이가 나쁘면 따로 차림 · 나머지는 결혼식 또는 연락 끊김(판 씨앗)
export function fateOf(s, x, m) {
  const rel = m.rel ?? 60, h = hashN(String(s.seed ?? "") + x.nm) % 100, G = PN.stageOf(s);
  if (!x.cid && !P2.cpNow(s) && !PN.isOld(s) && (m.tr === "ambit" || rel < X3.FATE.rivalRel)) return "rival";
  if (x.cid) return rel >= 50 && G >= 3 ? "teacher" : "stay";
  if (rel >= X3.FATE.teachRel && G >= 3 && h < 45) return "teacher";
  if (h < 45 && !P2.cpNow(s) && !PN.isOld(s) && rel < 55) return "rival";
  return h < 75 ? "wed" : "fade";
}
function rivalOut(s, r, x, m) {
  const T = s.pioneer, rr = P2.roleOf(s, m.id); if (rr) delete T.groups[rr[0]].roles[rr[1]];
  const v = T.mem.find((y) => y.id === m.id); if (v) v.gone = s.t; PN.grp(s).fans = Math.max(0, PN.grp(s).fans - 2);
  const c = P2.cpMake(s, r, x.nm, 0.3); log(s, `첫 수강생 ${x.nm} 씨가 ${jo(`「${c.nm}」`, "을", "를")} 차렸다.`, "work"); return c;
}
// 첫 수강생이 따로 나가 차린 모임: 2묶음 따라 하는 모임 장면에 첫 줄을 붙인다
export function rivalScene(s, c, x) { const z = P2.cpScene(s, c); return { ...z, tag: "취미 개척 · 첫 세 명", title: "첫 수강생이 모임을 차렸다", text: `첫 수강생 ${x.nm} 씨는 몇 달 전 모임을 그만뒀다. 그 이유를 오늘 알았다.\n\n${z.text}` }; }
export function fateScene(s, x, k, i) {
  const g = PN.grp(s), F = X3.FATE_TX[k], f = (t) => t.replace(/\{f3\}/g, x.nm).replace(/\{nm\}/g, `「${g?.nm || "내 모임"}」`), g2 = P2.g2(s);
  const base = { kind: "event", tag: "취미 개척 · 첫 세 명", title: F.t, text: f(F.x), bg: "studio", onChoose: "pn_fate", pnF: i, ...(x.cid && ok(x.cid) ? { who: x.cid } : {}) };
  if (k === "teacher") return { ...base, choices: [{ t: "강사 보조를 맡긴다", eff: {}, text: "" }, ...(g2?.made ? [{ t: `두 번째 모임 「${g2.nm}」 부모임장을 맡긴다`, eff: {}, text: "" }] : []), { t: "아직은 같이 배우자고 한다", eff: {}, text: "" }] };
  if (k === "wed") return { ...base, choices: [{ t: "축사를 맡겠다고 한다", eff: {}, text: "" }, { t: "모임 이름으로 화환을 보낸다", eff: {}, text: "" }, { t: "축의금만 보내고 조용히 축하한다", eff: {}, text: "" }] };
  return { ...base, choices: [{ t: "따로 연락해 본다", eff: {}, text: "" }, { t: "조용히 보내 준다", eff: {}, text: "" }] };
}
// 서하늬 첫 만남(첫 세 명 장면 바로 뒤)
export function hanuiScene(s) {
  const id = X3.HANUI, g = PN.grp(s), nm = `「${g?.nm || "내 모임"}」`;
  if (!s.rel?.[id]) { ensureRel(s, id); joinExt(s, id, 0, 66); const sc = meetScene(s, id, `${nm} 셋째 자리에 앉는 사람이 오늘도 손바닥만 한 수첩을 내밀었다. 첫날엔 첫 회 도장을 받아 갔는데, 오늘은 '세 번 연속' 칸에 사인을 해 달란다. 이런 칸이 채워진 건 처음이라고. `); sc.title = `첫 세 명 · ${CHAR[id].name}`; sc.tag = "취미 개척"; return sc; }
  joinExt(s, id, 0, 70);
  return { kind: "event", tag: "취미 개척", who: id, title: `어? 여기서 보네 · ${CHAR[id].name}`, text: `${nm} 셋째 자리에 앉는 사람은 서하늬였다. 첫날엔 모르는 척 첫 회 도장만 받아 가더니, 세 번째 모임이 끝나고서야 수첩을 내밀었다. "여는 사람이 그쪽인 거 알고 왔어요. 세 번 연속 온 건 처음이에요."\n\n수첩 대부분은 첫 회 도장이다. 두 번째 칸부터는 거의 비어 있다.`, choices: [{ t: "\"네 번째도 와요\" 약속을 받는다", eff: { aff: 8 }, text: "하늬가 수첩 맨 뒤에 칸 하나를 더 그렸다. \"약속은 못 하고, 칸만요.\"" }, { t: "수첩에 사인 대신 모임 이름을 크게 쓴다", eff: { aff: 5, mental: 1 }, text: "\"이거 세 번 연속 도장 중에 제일 커요. 사실 유일해요.\" 하늬가 사진을 찍었다." }] };
}
export function originAdd(s) { const L = f3Of(s); if (!L.length) return []; const n = L.filter((x) => x.fate !== "rival" && x.fate !== "fade" && f3Mem(s, x)).length; return n ? [[`첫 세 명 중 ${n}명이 아직 곁에`, n * 4]] : []; }

// ───────── ③ 나만의 기술 ─────────
export const techList = (s) => (PN.isOld(s) ? X3.OLD_TECH : X3.TECH[PN.grp(s)?.hb] || X3.OLD_TECH);
export const techs = (s) => { const X = s.pioneer?.x3; if (!X?.tech) return []; const L = techList(s); return Object.entries(X.tech).map(([i, j]) => L[+i]?.[j]).filter(Boolean); };
export function tk(s, k) { if (!D.PN3_ON || !s.pioneer?.x3) return 1; let v = 1; const m = techMul(s); for (const t of techs(s)) v += (t.k[k] || 0) * (k === "dc" ? 1 : m); return v; }
export const techMul = (s) => P3B.tech.k * (PN.isOld(s) ? P3B.tech.old : 1);
// 기술 설명 글: 자료의 % 숫자에 배율을 곱해 보여 준다(사건 판정 점수는 그대로)
export const techD = (s, t) => String(t?.d || "").replace(/\+(\d+)%/g, (m, n) => `+${Math.max(1, Math.round(+n * techMul(s)))}%`);
export const tkAdd = (s, k) => (tk(s, k) - 1);
function techScene(s, i) {
  const L = techList(s)[i], g = PN.grp(s);
  return { kind: "event", tag: "취미 개척 · 나만의 기술", title: `나만의 기술 ${i + 1}/3`, text: `「${g.nm}」 ${X3.TECH_SC[i]}`, bg: "studio", onChoose: "pn_tech", pnT: i, choices: L.map((t) => ({ t: `${t.n} · ${techD(s, t)}`, eff: {}, text: "" })) };
}
function techTick(s, scenes) {
  const T = s.pioneer, X = T.x3; if (hasEv(scenes) || !P3B.tech.on) return;
  const i = X3.TECH_AT.findIndex((a, k) => T.skill >= a && X.tech[k] == null); if (i < 0) return;
  scenes.push(techScene(s, i));
}
// 사건 판정이 쉬워짐(기술 dc): 판정 붙은 선택지의 기준을 낮춘다
export function evAdj(s, sc, e) {
  if (!sc) return sc; const d = Math.round(tkAdd(s, "dc")), id = typeof e === "string" ? e : e?.id, x = (id && X3.EV3.find((y) => y.id === id)) || null;
  const w = (e && typeof e === "object" && e._who) || x?.who; if (w && ok(w) && !sc.who) sc.who = w;
  if (d > 0) sc.choices = sc.choices.map((c) => (c.check ? { ...c, check: { ...c.check, dc: Math.max(10, c.check.dc - d) } } : c));
  return sc;
}

// ───────── ⑤ 3묶음 사건 ─────────
function pickFan(s, role) { const L = extIn(s).filter((id) => id !== X3.HANUI && (!role || P2.roleOf(s, id))); return L.length ? L[hashN(String(s.seed ?? "") + s.t) % L.length] : null; }
function pickF3(s) { const L = f3Of(s).filter((x) => !x.fate && f3Mem(s, x) && !x.cid); return L.length ? L[hashN(String(s.seed ?? "") + ":" + s.t) % L.length] : null; }
const J3 = { 을: ["을", "를"], 이: ["이", "가"], 은: ["은", "는"], 과: ["과", "와"] };
function fmt3(s, x, W) { return P2.fmt(s, String(x ?? "").replace(/\{(fan|f3|tech|hob)(?::([가-힣]+))?\}/g, (m, k, p) => { const w = W[k]; if (w == null) return m; return p && J3[p] ? jo(w, J3[p][0], J3[p][1]) : w; })); }
export function evPool(s, all) {
  if (!P3B.ev) return [];
  const T = st(s), fan = pickFan(s), fr = pickFan(s, 1), f3 = pickF3(s), tl = techs(s), hn = X3.HANUI, hr = s.rel?.[hn], c = P2.cpNow(s);
  const okN = (n) => (n === "fan" ? !!fan : n === "fanrole" ? !!fr : n === "f3" ? !!f3 : n === "tech" ? tl.length > 0 : n === "hanui" ? !!T.ext?.[hn] && !hr?.lover && !hr?.spouse && !!P2.memOf(s, hn) : n === "lover" ? !!(hr?.lover || hr?.spouse) && !!T.ext?.[hn] : n === "rivalc" ? !!c && c.who === CHAR[RIVAL_CID]?.name : false);
  const off = (id) => !!id && !/사장|대표|작가|강사|약사|프리랜서|바텐|셰프|수셰프|트레이너|사서|플로리스트|공방|지망생/.test(CHAR[id]?.job || ""); /* 회사원만(손님 데려오기·운영 보고서) */
  const okE = (e) => (e.id !== "h_third" || s.t - (T.x3.f3T ?? -99) <= 8) && (e.id !== "l_secret" || !!hr?.lover) && (e.id !== "f_bring" || off(fan)) && (e.id !== "fr_over" || off(fr)); /* 12-17 QA: 세 번째 도장은 첫 세 명 뒤 몇 달만 · 비밀 연애는 연인만(배우자 빼기) */
  return X3.EV3.filter((e) => okN(e.need) && okE(e) && (all || P3B.ev >= 1 || hashN(String(s.seed ?? "") + ":" + s.t + e.id) % 100 < P3B.ev * 100)).map((e) => { /* P3B.ev: 달마다 3묶음 사건 중 이만큼만 후보(1·2묶음 사건이 묻히지 않게) */
    const p = e.need === "fanrole" ? fr : e.need === "fan" ? fan : e.need === "f3" ? f3?.id : null, W = { fan: CHAR[p]?.name || "", f3: f3?.nm || "", tech: tl[hashN(String(s.t)) % Math.max(1, tl.length)]?.n || "", hob: PN.hobOf(PN.grp(s))?.n || "" };
    const who = e.who || (CHAR[p] ? p : null), fx = (eff) => { const o = { ...eff }; if (o.pn_prel != null) o.pn_p = p || who; if (o.aff && !who) delete o.aff; return o; };
    return { ...e, ...(who ? { _who: who } : {}), t: fmt3(s, e.t, W), x: fmt3(s, e.x, W), c: e.c.map((ch) => (ch.check ? { ...ch, t: fmt3(s, ch.t, W), ok: { ...ch.ok, text: fmt3(s, ch.ok.text, W), eff: fx(ch.ok.eff) }, ng: { ...ch.ng, text: fmt3(s, ch.ng.text, W), eff: fx(ch.ng.eff) } } : { ...ch, t: fmt3(s, ch.t, W), text: fmt3(s, ch.text, W), eff: fx(ch.eff) })) };
  });
}
export const evById = (s, id) => evPool(s, true).find((e) => e.id === id) || null;
// 사건 장면에 장면 인물을 붙인다(pioneer.js evScene 이 부른다): _who → who
export function eff(s, e, out) {
  if (e.pn_prel && e.pn_p) { P2.relAdd(s, e.pn_p, e.pn_prel); const m = P2.memOf(s, e.pn_p); if (m) out.push(`${m.nm} 씨와 모임 사이 ${e.pn_prel > 0 ? "+" : "−"}`); }
}

// ───────── 달 마감(pioneer.js month 가 2묶음 뒤에 부른다) ─────────
export function month(s, r, notes, scenes) {
  const T = st(s), g = PN.grp(s); if (!g?.made) return;
  // 단골 이름표 → 얼굴(하보람 · 오세린) · 라이벌 공하람 · 유명인과의 관계
  for (const m of T.mem || []) if (!m.cid && MEM_CID[m.nm] && ok(MEM_CID[m.nm]) && !m.gone) { m.cid = MEM_CID[m.nm]; const x = ensureRel(s, m.cid); x.aff = Math.max(x.aff || 0, 10); x.last = s.t; }
  if ((T.cp?.L || []).some((c) => c.who === CHAR[RIVAL_CID]?.name) && ok(RIVAL_CID) && !s.rel?.[RIVAL_CID]) { const x = ensureRel(s, RIVAL_CID); x.aff = Math.max(x.aff || 0, 3); notes.push(`취미 개척: 따라 하는 모임 운영자 ${CHAR[RIVAL_CID].name} 씨를 알게 됐다(관계도에 생겼어요)`); }
  for (const [id, e] of Object.entries(T.ext || {})) if (!e.gone && (isGone(s, id) || HL.isAway(s, id) || s.rel?.[id]?.affair)) { e.gone = s.t; for (const g of T.groups) if (g?.roles) for (const [k, v] of Object.entries(g.roles)) if (v === id) delete g.roles[k]; } /* 12-17 QA: 떠난 사람은 운영진 자리도 비운다 */
  fanTick(s, r, notes, scenes);
  f3Tick(s, r, notes, scenes);
  techTick(s, scenes);
}
export function after(s, id, arg, o) { // 2묶음 행동 뒤(운영진을 맡기면 기존 인물 호감도 조금)
  if (id !== "pn_role") return; const mid = String(arg || "").split(":")[2], m = mid && P2.memOf(s, mid), cid = m?.ext ? m.id : m && (s.pioneer.mem || []).find((x) => x.id === mid)?.cid; if (!cid || !s.rel?.[cid]) return;
  const T = s.pioneer; T.x3.rlA = T.x3.rlA || {}; if (T.x3.rlA[cid] === s.t) return; T.x3.rlA[cid] = s.t; const v = addAff(s, cid, 3); if (v && o?.lines) o.lines.push(`${CHAR[cid].name} 호감 +${v}`);
}
export function afterChoose(k, s, r, i, okk, sc) { // 2묶음 장면 뒤: 유명인을 만나면 관계 칸에 생긴다
  if (k !== "pn_ce") return; const c = P2.celebOf(sc?.pnCe), id = c?.cid || c?.id; if (!ok(id)) return; const x = ensureRel(s, id); x.last = s.t; addAff(s, id, i === 1 ? 6 : 4);
}
export const choose = {
  pn_tech(s, r, i, okk, sc) { const T = st(s), k = sc?.pnT ?? 0, L = techList(s)[k]; if (!L?.[i] || T.x3.tech[k] != null) return []; T.x3.tech[k] = i; log(s, `「${PN.grp(s).nm}」 나만의 기술: ${L[i].n}`, "work"); s._sceneText = `${L[i].n}. 이름을 붙이고 나니 진짜 내 것 같다. 회원들이 벌써 그 이름으로 부른다.`; return [`나만의 기술 · ${L[i].n}`, techD(s, L[i])]; },
  pn_fate(s, r, i, okk, sc) {
    const T = st(s), x = f3Of(s)[sc?.pnF ?? -1]; if (!x) return []; const m = f3Mem(s, x), k = x.fate, g = PN.grp(s), out = [], aff = (v) => { if (x.cid && s.rel?.[x.cid]) { const a = addAff(s, x.cid, v); if (a) out.push(`${CHAR[x.cid].name} 호감 +${a}`); } };
    if (k === "teacher") {
      const g2 = P2.g2(s), two = !!g2?.made && sc.choices.length > 2;
      if (i === 0 && m) { const was = P2.roleOf(s, m.id); if (was) delete T.groups[was[0]].roles[was[1]]; g.roles.asst = m.id; P2.relAdd(s, m.id, 10); aff(6); s._sceneText = `${x.nm} 씨가 출석부를 받아 들었다. 첫 수업 날, 처음 온 사람에게 첫날 내가 한 말을 그대로 했다. 이번엔 자기 말투로.`; return [`${x.nm} 씨 · 강사 보조`, ...out]; }
      if (i === 1 && two && m) { const was = P2.roleOf(s, m.id); if (was) delete T.groups[was[0]].roles[was[1]]; const mm = (T.mem || []).find((y) => y.id === m.id); if (mm) mm.gi = 1; else if (T.ext[m.id]) T.ext[m.id].gi = 1; g2.roles.vice = m.id; P2.relAdd(s, m.id, 10); aff(6); s._sceneText = `「${g2.nm}」 단톡방에 공지가 올라왔다. '이번 주는 ${x.nm} 부모임장이 엽니다.' 하트가 열 개.`; return [`${x.nm} 씨 · 두 번째 모임 부모임장`, ...out]; }
      P2.relAdd(s, m?.id, -6); x.fate = "stay"; s._sceneText = `"그쵸, 아직 멀었죠." ${x.nm} 씨가 웃었다. 그날 연습은 평소보다 오래 했다.`; return ["아직은 같이 배운다", `${x.nm} 씨와 사이 −`];
    }
    if (k === "wed") {
      if (i === 0) { const p = (s.st?.talk || 0) >= 45; if (p) { g.fans += 2; PN.addFame(s, 1); s.mental = Math.min(100, (s.mental || 0) + 3); s._sceneText = `"이 둘은 제 모임 첫날 처음 만났습니다. 그래서 이 결혼의 원조는 접니다." 식장이 웃음바다가 됐다. 하객 둘이 모임 이름을 물었다.`; return ["축사 대성공 · 모이는 사람 +2", "멘탈 +3"]; } s.mental = Math.min(100, (s.mental || 0) + 1); s._sceneText = "긴장해서 신랑 신부 이름을 한 번 바꿔 불렀다. 그래도 다들 박수를 쳤다. 그 장면이 결혼식 영상의 하이라이트가 됐다."; return ["축사 · 이름을 한 번 바꿔 불렀다", "멘탈 +1"]; }
      if (i === 1) { const v = Math.round(10 * c3pi(s)); PN.book(s, "exp", PN.MN.etcx, v); PN.addFame(s, 1); g.fans += 1; s._sceneText = `화환 리본에 「${g.nm}」. 하객들이 그 앞에서 사진을 찍었다. 다음 주에 처음 보는 사람이 왔다. "화환 보고 왔어요."`; return [`화환 −${v}만`, "모이는 사람 +1"]; }
      const gv = Math.round(7 * c3pi(s)); PN.book(s, "exp", PN.MN.etcx, gv); s.mental = Math.min(100, (s.mental || 0) + 2); s._sceneText = `"고마워요, 원조님." 짧은 답장이 왔다. 신혼여행 사진에 우리 모임에서 만든 게 하나 있었다.`; return [`축의금 −${gv}만`, "멘탈 +2"];
    }
    if (k === "fade") {
      if (i === 0 && r.chance(clamp(0.35 + (s.st?.charm || 0) / 200, 0.3, 0.8))) { x.fate = "stay"; if (m) P2.relAdd(s, m.id, 12); s._sceneText = `"아, 이직하고 정신이 없었어요. 나간 건 실수예요, 진짜로." 다음 달 ${x.nm} 씨가 다시 들어왔다. 첫날 앉던 자리에.`; return [`${x.nm} 씨가 돌아왔다`]; }
      const v = (T.mem || []).find((y) => y.id === m?.id); if (v) v.gone = s.t; else if (x.cid && T.ext[x.cid]) T.ext[x.cid].gone = s.t; const rr = m && P2.roleOf(s, m.id); if (rr) delete T.groups[rr[0]].roles[rr[1]];
      PN.addSkill(s, 1); s.mental = Math.max(0, (s.mental || 0) - 1); s._sceneText = i === 0 ? "답이 오지 않았다. 기록장 첫 장, 그 이름 옆에 작게 점 하나를 찍었다." : "기록장 첫 장의 이름은 지우지 않았다. 첫날은 첫날이니까."; return [`${x.nm} 씨와 연락이 끊겼다`, "실력 +1", "멘탈 −1"];
    }
    return [];
  },
};
const c3pi = (s) => SYN.pi(s);
export const CHOOSE3 = ["pn_tech", "pn_fate"];
// 봇: 기술은 판마다 다르게(씨앗), 갈림은 첫 번째
export function botPick(s, sc) {
  const o = sc.onChoose, h = hashN(String(s.seed ?? "") + ":" + s.t);
  if (o === "pn_tech") { const m = typeof process !== "undefined" ? process.env?.PNTECH : null; return m != null && m !== "" ? Math.min(+m, sc.choices.length - 1) : h % sc.choices.length; }
  if (o === "pn_fate") return 0;
  return null;
}
// ───────── 시험 주소(pioneer_ui.js 가 부른다) ─────────
// -pnfan 관심 인물이 처음 오는 장면 · -pnfanknown 아는 사이 · -pnextrole 기존 인물 운영진 · -pnf3 첫 세 명 · -pnlove 서하늬 첫 만남 · -pnfate_teacher|rival|wed|fade 갈림 · -pntech 기술 고르기(-pntech2 셋째)
export function demo3(s, h, r) {
  const T = st(s), g = PN.grp(s); if (!D.PN3_ON || !g?.made) return null; h = String(h || ""); const has = (k) => new RegExp(`-${k}(?=-|$|_)`).test(h); let sc = null;
  g.fans = Math.max(g.fans, 12);
  const fans = fansOf(s, g).concat(PN.HOBS[g.hb]?.fans || []).filter((id, i, a) => ok(id) && a.indexOf(id) === i);
  if (has("pnfan") || has("pnfanknown") || has("pnextrole")) { const id = fans.find((x) => !T.ext[x]) || fans[0]; if (id) { if (has("pnfanknown") && !s.rel[id]) { const x = ensureRel(s, id); x.aff = 35; } else if (has("pnfan") && !has("pnfanknown")) delete s.rel[id]; sc = fanScene(s, id, 0); } }
  if (has("pnextrole")) { for (const id of fans.slice(0, 3)) if (!T.ext[id]) { ensureRel(s, id); joinExt(s, id, 0, 60); } const ids = Object.keys(T.ext); const roles = ["treas", "pr", "vice"]; ids.slice(0, 3).forEach((id, i) => { T.groups[0].roles[roles[i]] = id; }); sc = null; }
  if (has("pnf3") || has("pnlove") || /-pnfate_/.test(h)) { if (!T.x3.f3) { if (has("pnlove")) delete s.rel[X3.HANUI]; f3Make(s, r); } if (has("pnf3")) sc = f3Scene(s); if (has("pnlove")) sc = hanuiScene(s); else if (!s.rel[X3.HANUI] && ok(X3.HANUI)) { ensureRel(s, X3.HANUI); joinExt(s, X3.HANUI, 0, 66); } }
  const fk = (/-pnfate_([a-z]+)/.exec(h) || [])[1];
  if (fk && X3.FATE_TX[fk]) { const L = f3Of(s), i = L.findIndex((x) => !x.cid), x = L[i]; if (x) { x.fate = fk; x.fT = s.t; if (fk === "rival") { const c = rivalOut(s, null, x, f3Mem(s, x)); sc = rivalScene(s, c, x); } else sc = fateScene(s, x, fk, i); } }
  if (has("pntech") || has("pntech2")) { const i = has("pntech2") ? 2 : 0; T.skill = Math.max(T.skill, X3.TECH_AT[i] + 1); for (let k = 0; k < i; k++) T.x3.tech[k] = k % 3; delete T.x3.tech[i]; sc = techScene(s, i); }
  return sc;
}
