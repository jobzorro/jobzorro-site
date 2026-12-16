// 주변 사람(11-24): 사건 속에서 말하는 사람에게 얼굴과 이름을 준다.
//   · 조연 14명(본부장·인사팀장·대표·엄마·아빠·집주인…) = data/extras.json 의 chars. 인연 목록(CHAR)에는 안 들어간다.
//   · dialog(): 장면 글을 '바탕 글 / 누가 한 말 / 화면에 뜬 글(문자·단톡방)'로 나눈다. 화면(ui.js)이 대화창으로 그린다.
//   · 겹치는 역할: 조연마다 다른 투잡에서 손님·독자·거래처로 다시 만난다(cross). 한 사람에 한 번.
//   · 컨설팅 닉네임 이야기: 닉네임 다섯 개마다 유래 답·작은 소동 하나씩 + 본부장의 딸.
import * as GEN from "../gen/data.js";
const XD = GEN.EXTRAS;
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, jo, won, syncSta, calAt, addMoney } from "./core.js";
import { obxJob, obxOf } from "./obx.js"; // 12-12 갈림길 이야기 14개
import * as CS from "./cs.js";
import * as RD from "./round.js";
import * as CAL from "./yrcal.js"; // 12-05 묶음 2 있는 장치 달력(시험용 demo)
import * as PL from "./place.js"; // 12-06 단골 장부: 떠난 주인·카페에서 만난 동기의 사건은 안 낸다

const X = XD || {};
export const EXTRA = Object.fromEntries((X.chars || []).map((c) => [c.id, c]));
export const BITS = X.bits || [];
export const who = (id) => CHAR[id] || EXTRA[id] || BIT[id] || null;
const hashN = (str) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// 단역: 그림이 없어 도트 얼굴로 나온다(이름으로 씨앗을 만들어 늘 같은 얼굴)
const BIT = {};
for (const b of BITS) { const id = "b" + (hashN(b.name) % 100000); b.id = id; BIT[id] = { id, name: b.name, gender: b.gender, age: b.older ? 52 : 30, job: "", bit: true, face: b.face }; } // face: 얼굴 그림 키(img/bit/<키>.webp, 11-24 도트 얼굴 대신). 성별을 따라가는 단역은 { M, F }

const rx = (k) => new RegExp(k, "g");
const RULES = [ // 앞에 있을수록 먼저(끝나는 자리가 같으면 앞 규칙이 이긴다)
  ...BITS.filter((b) => /새 팀장|고객 어머니|김 대리/.test(b.name)).map((b) => ({ id: b.id, kind: "bit", re: b.keys.map(rx) })),
  ...(X.chars || []).map((c) => ({ id: c.id, kind: "extra", re: c.keys.map(rx), title: (c.titleKeys || []).map(rx) })),
  ...(X.cast || []).map((c) => ({ id: c.id, kind: "char", re: c.keys.map(rx) })),
  ...BITS.filter((b) => !/새 팀장|고객 어머니|김 대리/.test(b.name)).map((b) => ({ id: b.id, kind: "bit", re: b.keys.map(rx) })),
];
const SCREENS = (X.screens || []).map((c) => ({ name: c.name, ic: c.ic, re: c.keys.map(rx) }));
const ME_RE = /(내가|나는|나도)[^.!?…]{0,12}$/;

function lastHit(res, text) { let best = -1; for (const re of res) { re.lastIndex = 0; let m; while ((m = re.exec(text))) { best = Math.max(best, m.index + m[0].length); if (!m[0].length) re.lastIndex++; } } return best; }
function findPerson(text, s, sc, bitsOk) {
  let best = null;
  for (const R of RULES) { if (R.kind === "bit" && !bitsOk) continue; const p = lastHit(R.re, text); if (p >= 0 && (!best || p > best.p)) best = { p, id: R.id, kind: R.kind }; }
  const KN = new Set((s?.fam?.kids || []).map((k) => k?.name).filter(Boolean)); // 12-08 가족 개편: 아이 이름(하윤)이 인물 이름 끝(성하윤)과 같으면 성까지 붙은 이름만 그 사람으로 본다
  for (const id of castIds(s, sc)) { const c = CHAR[id]; if (!c?.name || c.name.length < 2) continue; const p = lastHit([KN.has(c.name.slice(1)) ? fullRe(c.name) : nameRe(c.name)], text); if (p >= 0 && (!best || p > best.p)) best = { p, id, kind: "char" }; }
  if (best && CHAR[best.id] && best.kind === "char" && !castIds(s, sc).includes(best.id) && best.id !== "c101") return null;
  return best;
}
const NAME_RE = {};
const FULL_RE = {}; const fullRe = (n) => (FULL_RE[n] = FULL_RE[n] || new RegExp(`(?<![가-힣])${n}(?=[ 은는이가의도와과에께,.]|씨|님|$)`, "g"));
const nameRe = (n) => (NAME_RE[n] = NAME_RE[n] || new RegExp(`(?<![가-힣])(?:${n}|${n.slice(1)})(?=[ 은는이가의도와과에께,.]|씨|님|$)`, "g"));
function castIds(s, sc) { const a = new Set(); if (sc?.who) a.add(sc.who); for (const id of Object.keys(s?.rel || {})) a.add(id); return [...a].filter((id) => CHAR[id]); }
function findScreen(text) { let best = null; for (const R of SCREENS) { const p = lastHit(R.re, text); if (p >= 0 && (!best || p > best.p)) best = { p, name: R.name, ic: R.ic }; } return best; }

// 작은따옴표 글이 '말'인지: 문장부호가 있거나, 말끝 + 뒤에 "하고·라며·한다"가 붙을 때만
const SAY_END = /(요|다|죠|까|네|야|해|지|어|아|래|군|라|니)$/, SAY_AFTER = /^\s*(하고|한다|하신다|하셨다|라고|라며|라는|이라|란다|했다|하며|하는|하니)/;
function isSpeech(q, single, after) { if (!single) return q.length >= 2; if (q.length < 4) return false; if (/[.?!…]/.test(q) && / /.test(q)) return true; return SAY_END.test(q) && SAY_AFTER.test(after); }
const firstClause = (t) => (t.match(/^[^.!?…\n]{0,26}/) || [""])[0];

// 장면 글 → [{k:"n", t} | {k:"s", t, id, kind, via} | {k:"p", t, name, ic}]
//   n = 바탕 글, s = 사람이 한 말(id: 인물·조연·단역·"me"), p = 화면에 뜬 글
export function dialog(s, sc, text, prev = null) {
  text = String(text || ""); const out = []; if (!text) return out;
  // 글에 {나}"…" · {x01}"…" · {고객}"…" 처럼 따옴표 바로 앞에 꼬리표를 달면 그 사람이 한 말로 못 박는다
  const re = /(?:\{([^{}]+)\})?(?:"([^"]+)"|“([^”]+)”|'([^'\n]+)')/g; let m, pos = 0, last = prev; const hasWho = !!(sc?.who && CHAR[sc.who]);
  const push = (t) => { if (!t) return; const l = out[out.length - 1]; if (l && l.k === "n") l.t += t; else out.push({ k: "n", t }); };
  while ((m = re.exec(text))) {
    const tag = m[1], q = m[2] ?? m[3] ?? m[4], single = m[4] !== undefined, before = text.slice(pos, m.index), after = text.slice(m.index + m[0].length);
    if (!tag && !isSpeech(q, single, after)) continue;
    if (tag === "지문") { push(before); push(m[0].slice(tag.length + 2)); pos = m.index + m[0].length; last = null; continue; } // 12-02 {지문}"…" = 연인도 나도 아닌 사람(연인 부모·점장·손님)의 말: 말풍선 없이 바탕 글로
    let spk = null;
    if (tag) { const b = BITS.find((x) => x.name === tag); spk = tag === "나" ? { id: "me", kind: "me" } : EXTRA[tag] ? { id: tag, kind: "extra" } : CHAR[tag] ? { id: tag, kind: "char" } : b ? { id: b.id, kind: "bit" } : null; }
    if (!spk && ME_RE.test(before.trimEnd())) spk = { id: "me", kind: "me" };
    const P = !spk && (findPerson(before, s, sc, !hasWho) || findPerson(firstClause(after), s, sc, !hasWho));
    const S = findScreen(before) || findScreen(firstClause(after));
    if (!spk && P) spk = { id: P.id, kind: P.kind, via: S?.name };
    if (!spk && sc?.title) { for (const R of RULES) if (R.title?.length && lastHit(R.title, sc.title) >= 0) { spk = { id: R.id, kind: R.kind, via: S?.name }; break; } }
    if (!spk && S) spk = { screen: S };
    if (!spk && !before.trim() && sc?.title) { const T = findScreen(sc.title); if (T) spk = { screen: T }; }
    if (!spk && last && !/[.!?…]\s*$/.test(before.trim()) && !before.trim()) spk = last; // 따옴표가 바로 이어지면 같은 사람
    if (!spk && hasWho) spk = { id: sc.who, kind: "char" };
    if (!spk && sc?.spk && EXTRA[sc.spk]) spk = { id: sc.spk, kind: "extra" };
    if (!spk) { if (tag) { push(before); push(m[0].slice(tag.length + 2)); pos = m.index + m[0].length; } continue; } // 누가 한 말인지 모르면 바탕 글에 그대로 둔다
    push(before);
    if (spk.screen) out.push({ k: "p", t: q, name: spk.screen.name, ic: spk.screen.ic });
    else out.push({ k: "s", t: q, id: spk.id, kind: spk.kind, via: spk.via });
    last = spk; pos = m.index + m[0].length;
  }
  push(text.slice(pos));
  for (const o of out) if (o.k === "n") o.t = o.t.replace(/^[\s,.]+(?=\S)/, "").trim();
  return out.filter((o) => o.k !== "n" || /[가-힣A-Za-z0-9]/.test(o.t));
}
// 무대에 세울 사람: 장면의 인물 → 말한 조연 → (말이 없어도) 글에 나온 조연
// 글에 그 사람 이름(성 뺀 이름 포함)이 나오나: 말없이 등장하는 장면(남 얘기를 듣는 장면)은 정해 둔 얼굴을 그대로 둔다
export function namedIn(text, id) { const n = (CHAR[id] || EXTRA[id])?.name; if (!n) return false; const t = String(text || "").replace(/\{[^{}]+\}/g, ""); return t.includes(n) || (n.length >= 3 && t.includes(n.slice(1))); }
export function leadOf(s, sc, segs) {
  if (sc?.noLead) return null; // 12-08 가족 개편: 아이 사건·아이 까톡은 무대에 사람을 세우지 않는다(아이가 부르는 "엄마"가 내 어머니 조연으로 잡히지 않게)
  if (sc?.who && CHAR[sc.who]) return sc.who; // 주인공 인물(who)은 말이 없어도 그대로(새로 온 사람·말없이 등장하는 사람)
  // 12-13 대표 "점심 골목의 동기에서 헤드헌터가 화면에 뜨는데 대학 동기가 말 걸어": 장소 주인처럼 붙여 둔 조연 얼굴(spk)이 말하지도, 이름이 나오지도 않는데 다른 인물이 말하면 말하는 사람을 세운다
  const pre = sc?.spk && EXTRA[sc.spk] ? sc.spk : null;
  if (pre) { const sp = (segs || []).filter((x) => x.k === "s" && (x.kind === "extra" || x.kind === "char") && x.id).map((x) => x.id); return !sp.length || sp.includes(pre) || namedIn(sc.text, pre) ? pre : sp[0]; }
  const sp = (segs || []).find((x) => x.k === "s" && (x.kind === "extra" || x.kind === "char")); if (sp) return sp.id;
  if (sc?.kind === "year" || !sc?.text) return null;
  if ((segs || []).some((x) => x.k === "s")) return null; // 단역(도트 얼굴)이 말하는 장면: 무대는 비우고 말풍선 얼굴만
  const bitSpan = []; for (const R of RULES) if (R.kind === "bit") for (const re of R.re) { re.lastIndex = 0; let m; while ((m = re.exec(sc.text))) { bitSpan.push([m.index, m.index + m[0].length]); if (!m[0].length) re.lastIndex++; } }
  const inBit = (a, b) => bitSpan.some(([x, y]) => a >= x && b <= y); // "고객 어머니" 안의 "어머니"는 엄마가 아니다
  let best = null; for (const R of RULES) { if (R.kind !== "extra") continue; for (const re of R.re) { re.lastIndex = 0; let m; while ((m = re.exec(sc.text))) { if (!inBit(m.index, m.index + m[0].length)) { if (!best || m.index < best.p) best = { p: m.index, id: R.id }; break; } if (!m[0].length) re.lastIndex++; } } }
  return best ? best.id : null;
}
export const plain = (t) => String(t || "").replace(/\{[^{}]+\}(?=["“'])/g, ""); // 꼬리표를 뗀 글(대화창으로 못 그릴 때)
export const lastSpeaker = (segs) => { const a = (segs || []).filter((x) => x.k === "s"); const l = a[a.length - 1]; return l ? { id: l.id, kind: l.kind } : null; };

// ───────── 겹치는 역할 사건 · 닉네임 이야기 ─────────
export const XB = { from: 12, gap: 5, p: 0.07, nickP: 0.35, nickGap: 4 }; // 1년 뒤부터, 사이 5달, 달마다 7% / 닉네임 이야기는 조건이 되면 35%
const st = (s) => (s.xr = s.xr || { done: {}, lastT: -99, nk: {}, nkT: -99 });
const lastPx = (s, job) => (s.hist?.[s.hist.length - 1]?.px?.[job] || 0) > 0;
function jobLive(s, job) {
  if (!s.sj?.active?.includes(job)) return false;
  if (job === "pr") return (s.pr?.rooms || []).some((r) => r.status === "open");
  if (job === "cs") return !!s.cs?.open;
  if (job === "airbnb") return (s.ab?.units || []).length > 0;
  if (job === "ucafe") return (s.uc?.stores || []).length > 0;
  if (job === "insta") return !!s.ins;
  return lastPx(s, job);
}
const fill = (s, t) => FIT.fork(s, String(t || "")).replace(/\{자식\}/g, s.me.gender === "F" ? "딸" : "아들").replace(/\{nick\}/g, CS.nickName(s) || "").replace(/\{이에요\}/g, jo(CS.nickName(s) || "가", "이에요", "예요").slice((CS.nickName(s) || "가").length));
const PE_JO = { 이: ["이", "가"], 은: ["은", "는"], 을: ["을", "를"], 과: ["과", "와"] };
const peFill = (n, t) => String(t || "").replace(/\{n(?::(이|은|을|과))?\}/g, (_, k) => (k ? jo(n, PE_JO[k][0], PE_JO[k][1]) : n)); // 12-03 '함께' 공통 글 자리표
const fillCh = (s, ch) => ({ ...ch, t: fill(s, ch.t), text: fill(s, ch.text), ...(ch.ok ? { ok: { ...ch.ok, text: fill(s, ch.ok.text) } } : {}), ...(ch.ng ? { ng: { ...ch.ng, text: fill(s, ch.ng.text) } } : {}), eff: ch.eff || {} });
const JOB_BG = { pr: "partyroom", cs: "consult", airbnb: "airbnb", ucafe: "ucafe", tarot: "tarot", chicken: "pub", webnovel: "home", insta: "home", vibe: "home", tutoring: "home", club: "cafe", petsit: "apt", carwash: "apt" };
JOB_BG.buying = "home"; // 11-28 해외 구매대행
const CO_X = new Set(["x01", "x02", "x03"]); // 회사 사람이 나오는 겹치는 역할 사건(퇴사하면 안 뜬다)
const CO_WORD = /회의|본부장|팀장|대리|과장|부장|탕비실|회사|사무실|구내식당|점심시간|식판/;
const gagCo = (N) => CO_WORD.test(JSON.stringify(N?.gag || "")); // 12-05 B-11: 닉네임 소동 글이 회사 장면인가(퇴사한 판에는 내지 않는다)
export function crossScene(s, c) { return { kind: "event", tag: "뜻밖의 얼굴", title: c.title, text: fill(s, c.text), spk: c.x, bg: c.bg || JOB_BG[c.job] || "street", expr: c.expr, onChoose: "x_cross", xk: c.x + c.job, pace: "keep", stem: "sj", ...(CO_X.has(c.x) ? { emp: 1 } : {}), choices: c.choices.map((ch) => fillCh(s, ch)) }; }
export function nickScene(s, kind) {
  const N = CS.nickOf(s); if (!N) return null; const E = X.nickEv || {};
  if (kind === "gag") return { kind: "event", tag: "닉네임", title: N.gag.title, text: fill(s, N.gag.text), onChoose: "x_nick", pace: "keep", stem: "sj", ...(gagCo(N) ? { emp: 1 } : {}), choices: N.gag.choices.map((ch) => fillCh(s, ch)) };
  if (kind === "boss") return { kind: "event", tag: "닉네임", title: E.boss.title, text: fill(s, E.boss.text), spk: "x01", bg: "meeting", expr: E.boss.expr, onChoose: "x_nick", pace: "keep", stem: "sj", emp: 1, choices: E.boss.choices.map((ch) => fillCh(s, ch)) };
  return { kind: "event", tag: "닉네임", title: E.why.title, text: fill(s, E.why.text), onChoose: "x_nick", pace: "keep", stem: "sj", choices: E.why.choices.map((ch, i) => fillCh(s, { ...ch, text: ch.text || N.why[i] })) };
}
// ───────── 버닝 이벤트(11-24) ─────────
// 1회차에만, 5년 차쯤(55개월 차부터) 하고 있는 투잡마다 한 번. 평소의 두 배를 버는 큰 건이 들어온다(전부 받으면 1,000만 안팎).
// 1회차는 투잡을 6개월 뒤에 고르게 되면서 석 달이 줄었다. 그만큼을 이 한 번으로 메운다(밸런스 보정). 2회차부터는 없다.
// 12-05 묶음 2(있는 장치 달력): 1회차가 3년이 되며 잠들었던 것을 되살린다. 이어 간 판·2회차의 5년 차(49~59달, 12월 마감은 거른다)에 하는 투잡마다 한 번(cFrom·cTo).
//   1회차 범위(from·to)는 예전 저장(만 5년 1회차)용으로 그대로 둔다. 글의 {co:재직|퇴사}는 회사를 다니는지에 따라 고른다
export const BURN = { from: 55, to: 78, cFrom: 49, cTo: 59, gap: 3, cash: 1000, okX: 1.2, ngX: 0.8, halfX: 0.5, dc: 50, hp: -8, ap: -2 };
if (typeof process !== "undefined" && process.env?.BURNC) BURN.cash = +process.env.BURNC; // 봇 시험용
const amt = (x) => Math.round(BURN.cash * x / 10) * 10;
export function burnScene(s, job) {
  const b = (X.burn || []).find((q) => q.job === job); if (!b) return null;
  const A = { ok: amt(BURN.okX), ng: amt(BURN.ngX), half: amt(BURN.halfX) };
  const f = (t) => fill(s, t).replace(/\{co:([^|{}]*)\|([^{}]*)\}/g, (_, a, b) => (s.co?.quit || s.co?.fired ? b : a)).replace(/\{ok\}/g, won(A.ok)).replace(/\{ng\}/g, won(A.ng)).replace(/\{half\}/g, won(A.half));
  return { kind: "event", tag: "버닝", title: b.title, text: f(b.text), burn: { head: b.title, sub: b.sub }, bg: JOB_BG[job], onChoose: "x_burn", xk: job, once: "big", pace: "keep", stem: "sj", choices: [
    { t: b.a, check: { stat: b.stat, dc: BURN.dc }, ok: { text: f(b.ok), eff: { cash: A.ok, cashAs: "버닝 이벤트", hp: BURN.hp, ap: BURN.ap } }, ng: { text: f(b.ng), eff: { cash: A.ng, cashAs: "버닝 이벤트", hp: BURN.hp - 2, mental: -3, ap: BURN.ap } } },
    { t: b.b, eff: { cash: A.half, cashAs: "버닝 이벤트", hp: -3 }, text: f(b.bText) },
    { t: b.c, eff: { mental: 4 }, text: f(b.cText) },
  ] };
}
function burnMonth(s, scenes) {
  const r1 = RD.isR1(s), V = st(s), nt = s.t + 1, lo = r1 ? BURN.from : BURN.cFrom, hi = r1 ? BURN.to : BURN.cTo; V.burn = V.burn || {};
  if (!r1 && s.cal === 12) return false;
  if (nt < lo || nt > hi || nt - (V.burnT ?? -99) < BURN.gap) return false;
  const job = (s.sj.active || []).find((j) => !V.burn[j] && jobLive(s, j) && (X.burn || []).some((q) => q.job === j)); if (!job) return false;
  const sc = burnScene(s, job); if (!sc) return false;
  V.burn[job] = nt; V.burnT = nt; scenes.push(r1 ? sc : { ...sc, yrk: 5 }); return true;
}
// 11-26 N회차를 미리 암시하는 장면 여섯(대표 결정: 가볍게 스치는 톤). 첫 판 결산(새 규칙 3년 · 예전 저장 만 5년) 안에 한 번씩. 회차가 쌓이면 글이 달라진다.
// 12-03 새 규칙 판(s.ob, 1월 시작·36달)은 tOb 달에 뜬다(예전 저장은 t: 60달 기준 그대로)
// 꿈(여섯째)은 갈림길을 앞둔 첫 인생에만 나온다. 설명하지 않는다: 갈림길 화면에서 "아, 그게 이 얘기였구나" 하게.
const NTH = ["", "첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
export const nthLife = (n) => (NTH[n] ? `${NTH[n]} 번째` : `${n}번째`);
// 회차 시작 독백
export const startMono = (n) => n <= 1 ? "" : n === 2 ? "스물일곱. 첫 출근. …두 번째다." : n >= 5 ? `세는 걸 그만둘까 했는데, ${nthLife(n)}다.` : `이게 몇 번째지… ${nthLife(n)}. 이번엔 안 가 본 길로 간다.`;
const NOTE5 = ["이번엔 미루지 말 것.", "사람을 먼저 챙길 것.", "돈보다 시간을 볼 것.", "안 가 본 길로 갈 것.", "세는 걸 그만둘 것."];
const outOf = (s) => !!(s?.co?.quit || s?.co?.fired); // 12-05 퇴사한 판에는 회식·회사 옥상이 없다
const HINT5 = [
  { k: "sub", t: 1, tOb: 1, tag: "출근길", title: "처음 타는 칸", bg: "street", b: "그냥 익숙한 기분이겠지",
    x: (n) => n <= 1 ? `출근길 지하철. 처음 타는 칸인데, 어디에 서야 편한지 몸이 먼저 안다. 세 번째 문 옆, 손잡이가 낮은 자리.\n\n…처음인데?` : `출근길 지하철. 세 번째 문 옆, 손잡이가 낮은 자리에 이미 서 있다. 몸이 먼저 왔다.\n\n처음이 아니다. ${nthLife(n)}다.` },
  { k: "yr", t: 10, tOb: 12, tag: "새해", title: "한 번 살아 본 해", bg: "home", b: "기분 탓이다",
    x: (n) => n <= 1 ? `한 해가 갔다. 달력을 새것으로 바꿔 걸다가 손이 멈춘다.\n\n이상하게, 한 번 살아 본 해 같다.` : `한 해가 갔다. 달력을 새것으로 바꿔 건다.\n\n이 해는 지난번과 조금 달랐다. 달라지게 만든 건 나다.` },
  { k: "tarot", t: 28, tOb: 17, tag: "점집", title: "길을 아는 사람", bg: "alley", b: "웃고 넘긴다",
    x: (n, s) => n <= 1 ? `${outOf(s) ? "저녁 약속 가는 길" : "회식 2차 가는 길"}, 누가 재미 삼아 들어가자고 한 타로 가게. 카드를 뒤집던 사람이 나를 한참 본다.\n\n"손님은 이 길을 처음 걷는 사람 같지가 않네요."` : n === 2 ? `그 타로 가게 앞을 또 지난다. 문을 열기도 전에 안에서 목소리가 난다.\n\n"또 오셨네요."` : `그 타로 가게. 주인은 카드를 뒤집지도 않는다.\n\n"이번엔 뭘 바꾸러 오셨어요?"` },
  { k: "senior", t: 38, tOb: 23, tag: "선배", title: "한 번 더 살 수 있으면", bg: "rooftop", b: "저는… 잘 모르겠어요",
    x: (n, s) => n <= 1 ? `${outOf(s) ? "오랜만에 만난 옛 회사 선배가 커피를 마시다 묻는다." : "옥상에서 커피를 마시던 선배가 묻는다."}\n\n"한 번 더 살 수 있으면 뭘 바꿀래요? 난 스물일곱으로 가면… 퇴근하고 뭐라도 하나 시작할 거예요."\n\n대답을 못 했다. 이미 하고 있다는 말이 이상하게 안 나왔다.` : `${outOf(s) ? "오랜만에 만난 옛 회사 선배가 커피를 마시다 묻는다." : "옥상에서 커피를 마시던 선배가 묻는다."}\n\n"한 번 더 살 수 있으면 뭘 바꿀래요?"\n\n웃음이 먼저 나왔다. 그 질문, 전에도 들었다.` },
  { k: "note", t: 48, tOb: 29, tag: "집", title: "쓴 기억이 없는 수첩", bg: "home", b: "서랍에 다시 넣는다",
    x: (n) => n <= 1 ? `서랍을 정리하다 수첩 하나가 나왔다. 쓴 기억이 없다. 첫 장에 내 글씨로 한 줄.\n\n"이번엔 미루지 말 것."` : `서랍 속 그 수첩. 줄이 늘어 있다.\n\n${NOTE5.slice(0, Math.min(NOTE5.length, n)).map((x) => `"${x}"`).join("\n")}\n\n맨 아래 줄은 잉크가 아직 새것이다.` },
  { k: "dream", t: 58, tOb: 33, tag: "꿈", title: "스물일곱의 문 앞", bg: "home", b: "…잠이 안 온다", r1: true,
    x: (n, s) => `꿈을 꿨다. 스물일곱의 내가 첫 출근 날 문 앞에 서 있다. 사원증 줄이 꼬여 있다. 문을 열기 전에 이쪽을 돌아본다.\n\n깨고 나서도 선명하다. 곧 ${RD.r1Name(s)}이다.` },
];
function hintMonth(s, scenes) {
  if (s.rdCont || s.t > 60) return false; const V = st(s), nt = s.t + 1; V.h5 = V.h5 || {};
  const n = RD.roundOf(s), tt = (x) => (s.ob ? x.tOb ?? x.t : x.t), h = HINT5.find((x) => !V.h5[x.k] && nt >= tt(x) && nt <= tt(x) + 3 && (!x.r1 || RD.isR1(s))); if (!h) return false;
  V.h5[h.k] = nt; scenes.push({ kind: "story", tag: h.tag, title: h.title, text: h.x(n, s), bg: h.bg, pace: "keep", stem: "etc", choices: [{ t: h.b, eff: {}, text: "" }] }); return true; // 12-05 pace keep: 12월·붐비는 달에는 다음 달로 미루되 버리지 않는다
}
// ───────── 12-03 포기를 배우는 장면 둘(온보딩 재설계 시안 7번, 새 규칙 판 s.ob) ─────────
// ① 세 갈래 길: 10~11개월 차(12-05 흐름 정리 A-6: 8~9 → 10~11. 투잡 고르기 바로 다음 달에 붙지 않게. 늦게 시작했으면 시작 뒤 한두 달, 12월은 피한다), 행동력을 거의 다 쓴 달. 회사에 다닐 때만. 회사·투잡·본가 중 하나 → 고른 쪽 크게 +, 나머지 조금 −.
// ② 저글링: 13~24개월 차. 13개월 차(1월) 마감 또는 투잡 성수기(3·4·9·10월). 12-05: 12월 마감(연말 결산과 같은 줄)에서 1월 마감으로 옮겼다. 퇴사한 판은 회사 공을 뺀 네 개. 하나를 석 달 내려놓으면 그동안 다음 달 행동력 +2, 내려놓은 쪽은 달마다 조금씩 떨어진다.
// 저장 칸: xr.obX(세 갈래 길을 본 달) · xr.obJ(저글링을 본 달) · xr.jug({ k, n: 남은 달 })
export const OBX = { crossFrom: 10, crossTo: 11, jugFrom: 13, jugTo: 23, jugAp: 2, jugN: 3, peak: [3, 4, 9, 10] };
const obImg = (s, k) => `img/story/${k}${s.me?.gender === "F" ? "_f" : ""}.webp`;
const JUG = { co: "회사", home: "집", sj: "투잡", ppl: "사람", body: "몸" }, JUG_T = { co: "회사: 시키는 일만 한다", home: "집: 집안일·본가 연락을 미룬다", sj: "투잡: 손님을 덜 받는다", ppl: "사람: 약속을 다 미룬다", body: "몸: 운동을 끊는다" };
export function obCrossScene(s) {
  const jk = obxJob(s), J = obxOf(s, jk); // 12-12 투잡 14개마다 다른 이야기(obx.js)
  return { kind: "event", tag: "포기를 배우다", title: "세 갈래 길", obImg: obImg(s, "tr_1_cross"), onChoose: "sj_obx", obk: "cross", obJob: jk, once: "big", pace: "keep", stem: "etc", emp: 1, // 12-05 pace keep: 붐비는 달에는 다음 달로 미루되 버리지 않는다(core.js paceScenes) · emp: 회사에 다닐 때만
    text: `6시. 회사에 남으면 팀장이 본다. ${J.way}. 본가로 가면 아버지 생신이다.\n\n${J.night}\n\n길은 셋인데, 오늘 밤 나는 하나다.`,
    choices: [{ t: "회사에 남는다", eff: {}, text: "" }, { t: J.t, eff: {}, text: "" }, { t: "본가로 간다", eff: {}, text: "" }] };
}
export function obJugScene(s) {
  const out = !!(s.co?.quit || s.co?.fired), ks = Object.keys(JUG).filter((k) => !(out && k === "co")); // 12-05 퇴사한 판에는 회사 공이 없다(선택지 차례는 jk 로 싣는다)
  return { kind: "event", tag: "포기를 배우다", title: "저글링", obImg: obImg(s, "tr_2_juggle"), onChoose: "sj_obx", obk: "jug", once: "big", pace: "keep", stem: "etc", jk: ks,
    text: `공 ${out ? "네" : "다섯"} 개를 쥐고 있었다. ${out ? "" : "회사, "}집, 투잡, 사람, 그리고 몸. 하나가 손에서 미끄러졌다.\n\n석 달만 하나를 내려놓으면 숨이 트인다. 무엇을 내려놓을까?`,
    choices: [...ks.map((k) => ({ t: `${k === "sj" ? obxOf(s, obxJob(s)).jug : JUG_T[k]} (석 달)`, eff: {}, text: "" })), { t: "다 쥐고 버틴다", eff: {}, text: "" }] };
}
const cl = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 12-03 QA: 투잡 수입 ±n% 는 시장 충격 목록(s.mk.list)을 빌리지 않고, 지난달 투잡 이익(lastSide) 기준 금액을 그달 가계부에 바로 넣는다(시장 사건을 막지 않고 겹치지 않는다).
// 보탤 때는 적어도 10만(첫 달처럼 이익이 아직 없어도 효과가 보이게), 깎을 때는 이익이 없으면 깎을 것도 없다. 돌려주는 값 = 넣은 금액(만원, 깎으면 음수)
function jobCash(s, v, n) { const base = Math.max(0, Math.round(s.lastSide || 0)); const amt = v > 0 ? Math.max(10, Math.round(base * v)) : -Math.round(base * -v); if (!amt) return 0; s.cash += amt; addMoney(s, amt > 0 ? "inc" : "exp", n, Math.abs(amt)); return amt; }
export function obChoose(s, r, i, sc) {
  const V = st(s), out = [], act = (s.sj?.active || []).length > 0, emp = !(s.co?.quit || s.co?.fired);
  const co = (v) => { if (!emp) return; s.co.boss = cl(s.co.boss + v, 0, 100); s.co.perf = cl(s.co.perf + v, 0, 100); out.push(`팀장 호감·회사 성과 ${v > 0 ? "+" : ""}${v}`); };
  const jk = sc?.obJob && act && s.sj.active.includes(sc.obJob) ? sc.obJob : obxJob(s), J = obxOf(s, jk);
  const sj = (v) => { if (!act) return; const a = jobCash(s, v, v > 0 ? J.on : J.off); if (a) out.push(`투잡 수입 ${v > 0 ? "+" : "−"}${Math.round(Math.abs(v) * 100)}%(${a > 0 ? "+" : "−"}${won(Math.abs(a))})`); };
  const home = (v) => { s.mental = cl(s.mental + v, 0, 100); if (v > 0 && !FIT.need1(s, "parents")) { s.hp = cl(s.hp + 6, 0, s.hpMax); out.push(`멘탈 +${v}`, "스태미너 +6"); } else if (v > 0) { s.hp = cl(s.hp + 6, 0, s.hpMax); s.fam.parents = cl((s.fam.parents ?? 100) + 4, 0, 100); s.fam.lastVisit = s.t; out.push(`멘탈 +${v}`, "스태미너 +6", "부모님 건강 +4"); } else out.push(`멘탈 ${v}`); };
  if (sc?.obk === "cross") {
    if (i === 0) { co(8); sj(-0.1); home(-3); }
    else if (i === 1) { sj(0.25); co(-4); home(-3); }
    else { home(8); co(-4); sj(-0.1); }
    s._sceneText = `${["회사에 남았다. 팀장이 내 이름을 한 번 더 불렀다.", J.go, "본가로 갔다. 아버지가 케이크 초를 두 번 껐다."][i] || ""}${i !== 1 && act ? ` ${J.miss}` : ""}\n\n다 가지려는 사람은 다 놓친다. 무엇을 내려놓을지 고르는 것도 실력이다.`;
    return out;
  }
  if (sc?.obk === "jug") {
    const ks = Array.isArray(sc.jk) ? sc.jk : Object.keys(JUG), k = ks[i]; // 12-05 jk: 장면에 실린 공 차례(퇴사한 판은 넷). 예전 저장의 장면에는 없다
    V.jugK = k || "all"; // 12-05 묶음 2: 「포기를 배우다」 셋째 장이 읽는다
    if (!k) { s.mental = cl(s.mental - 4, 0, 100); s._sceneText = `다 쥐고 버티기로 했다. 손목이 시큰하다. 공은 다음 달에도 ${ks.length === 4 ? "네" : "다섯"} 개다.`; return ["멘탈 −4"]; }
    V.jug = { k, n: OBX.jugN };
    s._sceneText = `${jo(JUG[k], "을", "를")} 석 달 내려놓기로 했다. 손이 하나 비자 숨이 트인다. 대신 내려놓은 쪽은 조금씩 식어 간다. 포기가 숫자로 남는다.`;
    return [`석 달 동안 다음 달 행동력 +${OBX.jugAp}`, `${JUG[k]}: 석 달 동안 조금씩 떨어져요`];
  }
  return out;
}
// 달 마감(xMonth 맨 앞): 저글링 석 달 효과 → 새 장면(세 갈래 길·저글링). 새 장면을 넣었으면 true(그달 다른 조연 장면은 쉰다)
function obMonth(s, notes, scenes) {
  if (!s.ob) return false; const V = st(s), nt = s.t + 1, act = s.sj?.active || [];
  if (V.jug?.n > 0) { const k = V.jug.k; V.jug.n--; s.apNext = (s.apNext || 0) + OBX.jugAp;
    const L = { co: () => { if (s.co?.quit || s.co?.fired) return ""; s.co.perf = cl(s.co.perf - 4, 0, 100); s.co.boss = cl(s.co.boss - 2, 0, 100); return "회사 성과 −4 · 팀장 호감 −2"; },
      home: () => { if (s.fam?.spouse) { s.fam.happy = cl(s.fam.happy - 4, 0, 100); return "가족 행복 −4"; } s.mental = cl(s.mental - 2, 0, 100); return "멘탈 −2"; },
      sj: () => { const a = jobCash(s, -0.12, `내려놓은 투잡(${obxOf(s, obxJob(s)).jugOff})`); return a ? `투잡 수입 −12%(−${won(-a)})` : ""; },
      ppl: () => { let n = 0; for (const x of Object.values(s.rel || {})) if (!x.spouse && (x.aff || 0) > 10) { x.aff = Math.max(10, x.aff - 1.5); n++; } return n ? `인연 ${n}명 호감 −1.5` : ""; },
      body: () => { s.st.body = cl((s.st.body || 0) - 1.5, 1, 999); syncSta(s); return "체력 −1.5"; } }[k];
    const l = L ? L() : ""; notes.push(`${jo(JUG[k], "을", "를")} 내려놓은 달: 다음 달 행동력 +${OBX.jugAp}${l ? ` · ${l}` : ""}${V.jug.n ? ` (${V.jug.n}달 더)` : " (이번 달까지)"}`);
    if (!V.jug.n) delete V.jug; }
  if (!act.length) return false;
  const t0 = s.flags?.questDone ?? nt - 1; // 투잡을 시작한 달(sj.js start)
  const emp = !(s.co?.quit || s.co?.fired), dec = (n) => calAt(s, n - 1) === 12; // n개월 차가 12월인가(calAt 은 0부터 세는 달) // 12-05: 12월(연말 결산 달)에는 만들지 않는다 · 퇴사한 판은 '회사에 남는다'가 없어 세 갈래 길을 내지 않는다
  if (V.obX == null && emp && nt >= Math.max(OBX.crossFrom, t0 + 1) && nt < OBX.jugFrom && !dec(nt)) {
    const short = (s.ap || 0) <= 1 || nt >= Math.max(OBX.crossTo, t0 + 2) || nt + 1 >= OBX.jugFrom || dec(nt + 1); // 행동력을 거의 다 쓴 달, 아니면 창의 마지막 달(다음 달이 12월·저글링 달이면 이번 달이 마지막)
    if (short) { V.obX = nt; scenes.push(obCrossScene(s)); return true; }
  }
  if (V.obJ == null && !V.jug && nt >= OBX.jugFrom && nt <= OBX.jugTo && (nt === OBX.jugFrom || OBX.peak.includes(calAt(s, nt)))) { V.obJ = nt; scenes.push(obJugScene(s)); return true; }
  return false;
}
// 12-05 묶음 2: 「포기를 배우다」 셋째 장 · 내려놓은 것. 저글링을 본 판(xr.obJ)에 35개월 차 마감(3년째 11월)에 한 번. 저글링에서 고른 것(xr.jugK)에 따라 글이 셋으로 갈린다.
//   1회차는 3년 결산 바로 앞, 2회차는 같은 달. 그림은 저글링 화보를 다시 쓴다. 저장 칸: xr.jugK(co·home·sj·ppl·body·all, 예전 저장은 없음) · xr.obG(셋째 장을 본 달)
OBX.g3 = 35;
const JUG3 = { co: "work", sj: "work", home: "ppl", ppl: "ppl", body: "body", all: "body" };
export function obG3Scene(s, k) {
  const T = X.cal?.jug3 || {}, g = JUG3[k] || "body", P = T[g] || {}, four = !!(s.co?.quit || s.co?.fired);
  const lead = g === "body" ? (P.lead || {})[k === "body" || k === "all" ? k : "none"] || "" : "";
  const text = String((g === "ppl" && k === "home" ? String(P.text || "").replace(/^[^.]*\./, "집에 가는 길을 자꾸 미뤘던 때다.") : P.text) || "").replace("{lead}", lead).replace(/\{balls\}/g, four ? "네" : "다섯").replace(/\{jn(?::(을))?\}/g, (_, j) => (j ? jo(JUG[k] || "몸", "을", "를") : JUG[k] || "몸"));
  return { kind: "story", tag: "포기를 배우다", title: T.title || "내려놓은 것", obImg: obImg(s, "tr_2_juggle"), pace: "keep", stem: "etc", choices: [{ t: P.b || "수첩을 덮는다", eff: {}, text: "" }], text };
}
function obG3(s, scenes) {
  const V = st(s), nt = s.t + 1;
  if (!s.ob || V.obJ == null || V.obG != null || nt < OBX.g3 || s.t > 35 || s.over) return;
  V.obG = nt; scenes.push(obG3Scene(s, V.jugK));
}
export function xMonth(s, r, notes, scenes) {
  if (s.over) return; const V = st(s), nt = s.t + 1;
  obG3(s, scenes); // 다른 조연 장면을 막지 않는다
  if (obMonth(s, notes, scenes)) return;
  if (hintMonth(s, scenes)) return;
  if (nagMonth(s, notes, scenes)) return;
  if (burnMonth(s, scenes)) return;
  // 닉네임 이야기: 유래 질문 → 작은 소동 → 본부장의 딸
  if (s.cs?.open && s.cs.nick === "nick" && CS.nickOf(s) && s.sj.active.includes("cs") && nt - V.nkT >= XB.nickGap) {
    const employed = !(s.co?.quit || s.co?.fired);
    const k = !V.nk.why && (s.cs.clients || 0) >= 3 ? "why" : !V.nk.gag && V.nk.why && (employed || !gagCo(CS.nickOf(s))) && (s.cs.reviews || 0) >= 8 ? "gag" : !V.nk.boss && V.nk.gag && employed && (s.cs.lv || 1) >= 2 ? "boss" : null;
    if (k && r.chance(XB.nickP)) { const sc = nickScene(s, k); if (sc) { V.nk[k] = nt; V.nkT = nt; scenes.push(sc); return; } }
  }
  if (nt < XB.from || nt - V.lastT < XB.gap) return;
  const C = (X.cross || []).filter((c) => !V.done[c.x] && jobLive(s, c.job) && !(c.niche && !(s.cs?.niches || [s.cs?.niche]).includes(c.niche)) /* 12-06 상품이 박힌 고객 장면(예: 은행원 6년 차 이직)은 그 상품을 할 때만 */ && !(c.x === "x01" || c.x === "x02" || c.x === "x03" ? s.co?.quit || s.co?.fired || (s.co?.cid || "first") !== "first" : false) /* 12-06 첫 회사를 떠나면 옛 회사 글은 alum.js(x0) 로 */ && PL.crossOk(s, c.x) && !((c.x === "x04" || c.x === "x05") && !FIT.need1(s, "parents")) /* 12-13 댓글 다는 부모님 */ && !(c.x === "x06" && !["oneroom", "wolse2", "jeonse"].includes(s.house?.type)) /* 12-13 집주인 할머니는 세 사는 집만 */);
  if (!C.length || !r.chance(Math.min(0.2, XB.p * C.length))) return;
  const c = r.pick(C); V.done[c.x] = nt; V.lastT = nt; scenes.push(crossScene(s, c));
}
// ───────── 인물별 개인 사건(11-24) ─────────
// 그 사람의 취향·직업과 이어진 행동을 하면 같이 하게 된다(data/person_ev.json). 조건: 아는 사이 + 호감 20 이상 + 그 행동.
// 확률 25%, 한 사람에 12개월에 한 번, 한 달에 하나만. 효과는 작게(호감 +3~5, 능력치 +0.3~0.8).
export const PE = { p: 0.25, aff: 20, gap: 12 };
const PE_BY = {}; // 행동 id → 사건들
for (const e of GEN.PERSON_EV || []) for (const a of e.acts || []) (PE_BY[a] = PE_BY[a] || []).push(e);
const CO_ACT = new Set(["office_chat", "co_lunch", "network_lunch", "overtime", "work_hard", "company_dinner"]);
// 12-14 공통 글 묶음 손보기(자료 묶음 표는 그대로 두고 엔진에서 거른다): 키즈카페·푹 쉬기·내가 하는 강의·전단 돌리기는 그 사람 글만(산책·수강생 글이 안 맞음)
const PE_GRP_X = { kids_play: "", rest: "", cs_lecture: "", cs_seminar: "", cs_flyer: "" };
const PE_POOL_NO = { drink: /칵테일|바 테이블/, drink_fancy: /포장마차|어묵|편의점 앞/, company_dinner: /포장마차|어묵|칵테일|바 테이블/ }; // 포차에 칵테일, 루프탑·회식에 포장마차 글이 나오던 것
const PE_OWN_FIRST = new Set(["drink", "drink_fancy"]), PE_OWN_DRINK = /술|잔|맥주|포차|건배|안주|소주/;
export function personEvent(s, r, actId, arg) {
  const L = PE_BY[actId]; if (!L || !L.length) return null; const V = st(s); if (V.peT === s.t) return null;
  const C = L.filter((e) => { const x = s.rel?.[e.who]; if (!x || !CHAR[e.who] || (x.aff || 0) < PE.aff) return false; if (x.gone != null || (x.exT != null && !x.lover && !x.spouse)) return false; /* 12-14 떠난 사람·헤어진 사람과는 같이 하지 않는다 */ { const H = s.hl?.[e.who]; if (H && (H.home || H.away === -1 || typeof H.away === "string" || H.away > s.t)) return false; } /* 11-25 멀리 떠난 히로인과는 같이 할 수 없다 */ if (x.pe !== undefined && s.t - x.pe < PE.gap) return false; if (actId === "hb_go" && !(e.hb || []).includes(arg)) return false; if (e.nolove && (x.lover || x.spouse)) return false; if (FIT.isCoWorker(e.who) && !FIT.mateOf(s, e.who) && (CO_ACT.has(actId) || e.mate || FIT.staleCo(s, e.who, e.text))) return false; /* 12-13 옛 회사 사람과 사무실 안 장면을 안 만든다 */ return true; });
  if (!C.length || !r.chance(PE.p)) return null;
  const e = r.pick(C), c = CHAR[e.who], x = s.rel[e.who]; x.pe = s.t; V.peT = s.t;
  // 12-03 반복 줄이기: 처음엔 그 사람 글, 그 뒤엔 그 사람 글과 행동 묶음 공통 글(extras.json peCommon) 가운데 바로 전과 다른 것(저장 칸 rel[id].peL)
  const PC = X.peCommon; let grp = actId in PE_GRP_X ? PE_GRP_X[actId] : PC?.acts?.[actId] || PC?.def; // 12-14 장소가 안 맞는 묶음은 쓰지 않는다
  if (grp === "office" && !FIT.mateOf(s, e.who)) grp = PC.def; // 12-03 QA: 회사 사람이 아니면 '같은 회사' 글을 쓰지 않는다
  const pool = (grp && PC?.pool?.[grp]) || [], pNo = PE_POOL_NO[actId];
  const ownOk = (e.acts || [])[0] === actId || !PE_OWN_FIRST.has(actId) || PE_OWN_DRINK.test(e.text || ""); // 12-14 술자리로 고른 행동에 키즈카페·경기 날 글이 나오던 것: 술 글이 아니면 공통 술 글로
  const Kc = pool.map((_, i) => "c" + i).filter((k) => !(pNo && pNo.test(pool[+k.slice(1)] || "")) && !((x.spouse || x.lover) && /영상 통화|좋아한다는 동네 서점/.test(pool[+k.slice(1)] || "")));
  let text = e.text;
  if (!ownOk && Kc.length) { const K2 = Kc.filter((k) => k !== x.peL), k = r.pick(K2.length ? K2 : Kc); x.peL = k; text = peFill(c.name, pool[+k.slice(1)]); }
  else if (x.peL !== undefined && Kc.length) { const K = ["own", ...Kc].filter((k) => k !== x.peL), k = r.pick(K); x.peL = k; if (k !== "own") text = peFill(c.name, pool[+k.slice(1)]); }
  else x.peL = "own";
  return { kind: "event", who: e.who, expr: "smile", tag: "같이", title: `${jo(c.name, "과", "와")} 함께`, text, onChoose: "x_pe", choices: [{ t: "좋은 시간이었다", eff: e.eff || {}, text: "" }] };
}
// ───────── 본가와 부모님(11-24) ─────────
// 본가에 다녀오면 부모님이 나오는 짧은 장면이 뜬다(data/extras.json visit). 같은 장면이 연달아 나오지 않게 한다.
// 12-03 반복 줄이기: 본가 글 24줄 + 결혼하면 배우자 줄(visitSp) + 아이가 있으면 아이 줄(visitKid). 최근 8번 나온 줄은 다시 고르지 않는다(저장 칸 xr.visitR) · 12-05 묶음 3: 줄마다 제목이 따로 있다
export function visitScene(s, r) {
  const L = X.visit || []; if (!L.length) return null; const V = st(s);
  const sp = s.fam?.spouse && CHAR[s.fam.spouse] ? CHAR[s.fam.spouse].name : null, kids = (s.fam?.kids || []).filter((k) => (s.t - (k.born ?? s.t)) / 12 < 10); // 12-03 QA: 아이 줄은 열 살 밑 아이가 있을 때만(놀이터·낮잠)
  const P = L.map((t, i) => ["b" + i, t]);
  if (sp) (X.visitSp || []).forEach((t, i) => P.push(["s" + i, t]));
  if (kids.length) (X.visitKid || []).forEach((t, i) => P.push(["k" + i, t]));
  const R = Array.isArray(V.visitR) ? V.visitR : [], C = P.filter(([k]) => !R.includes(k)), [k, t0] = r.pick(C.length ? C : P);
  V.visitR = [...R, k].slice(-8); delete V.visitI;
  const kid = kids.length ? r.pick(kids).name : "";
  const t = t0.replace(/\{sp\}/g, sp || "").replace(/\{kid\}/g, kid).replace(/\{부모\}/g, s.me?.gender === "F" ? "엄마" : "아빠");
  const ti = (k[0] === "s" ? X.visitSpT : k[0] === "k" ? X.visitKidT : X.visitT)?.[+k.slice(1)]; // 12-05 묶음 3: 글마다 제목(extras.json visitT · visitSpT · visitKidT, 같은 차례). 없으면 예전 제목
  return { kind: "story", tag: "본가", title: ti || "본가에 다녀왔다", text: fill(s, t), bg: "parents", choices: [{ t: "잘 먹고 간다", eff: {}, text: "" }] };
}
// 마흔·마흔다섯의 잔소리(대표 결정 11-24, 2회차부터): 마흔에 연인도 배우자도 없으면, 마흔다섯에 배우자가 없으면 본가 장면이 뜨고
// 그 뒤 석 달 동안 달마다 멘탈 −4·다음 달 행동력 −1(부모님의 걱정 전화)
export const NAG = { ages: [40, 45], months: 3, mental: -4, ap: -1 };
export function nagScene(s, a) {
  const N = X.nag?.[a]; if (!N) return null;
  return { kind: "event", tag: "부모님", title: N.title, text: fill(s, N.text), spk: N.spk, bg: "parents", expr: "sad", onChoose: "x_nag", once: "big", stem: "ppl",
    warn: { head: a === NAG.ages[0] ? "마흔, 아직 혼자" : "마흔다섯, 아직 혼자", sub: `부모님의 걱정이 ${NAG.months}달 간다 · 달마다 멘탈 −${-NAG.mental} · 행동력 −${-NAG.ap}` }, choices: N.choices.map((ch) => fillCh(s, ch)) };
}
function nagMonth(s, notes, scenes) {
  if (RD.isR1(s)) return false; const V = st(s), nt = s.t + 1; if (!FIT.need1(s, "parents")) V.nagLeft = 0; V.nag = V.nag || {}; const nagging = V.nagLeft > 0;
  if (V.nagLeft > 0) { V.nagLeft--; s.mental = Math.max(0, s.mental + NAG.mental); s.apNext = (s.apNext || 0) + NAG.ap; notes.push(`부모님의 걱정 전화: 멘탈 −${-NAG.mental} · 다음 달 행동력 −${-NAG.ap}${V.nagLeft ? ` (${V.nagLeft}달 더)` : " (이번 달까지)"}`); }
  const age = (s.startAge || 27) + nt / 12, lover = Object.values(s.rel || {}).some((x) => x.lover);
  for (const a of NAG.ages) {
    if (V.nag[a] !== undefined || age < a || age >= a + 1 || !FIT.need1(s, "parents")) continue; V.nag[a] = nt;
    const single = a === NAG.ages[0] ? !lover && !s.fam?.spouse : !s.fam?.spouse; if (!single) continue;
    const sc = nagScene(s, a); if (!sc) continue; V.nagLeft = NAG.months; (V.nagF = V.nagF || {})[a] = nt; scenes.push(sc); return true; // nagF: 잔소리를 실제로 본 달(12-05 묶음 2 달력이 마흔 생일·마흔다섯과 겹치지 않게 읽는다)
  }
  // 공허함(대표 결정 11-25, 2회차부터): 마흔다섯부터 연인도 배우자도 없으면 달마다 스태미너 회복 −5(core.js bodyMonth 가 emptyHp 를 읽는다)·멘탈 −2.
  // 연인이 생기면 그 달에 사라진다. 잔소리 벌점(석 달)이 도는 동안은 겹치지 않게 쉰다. 글은 차례대로 돌려 쓴다(엔진 난수를 안 쓴다)
  if (age >= EMPTY.from && !nagging && !(typeof process !== "undefined" && process.env?.NOEMPTY)) { // NOEMPTY=1: 봇으로 공허함 유무를 견줄 때
    if (!lover && !s.fam?.spouse) {
      V.emp = (V.emp || 0) + 1; s.mental = Math.max(0, s.mental + EMPTY.mental);
      const L = X.empty || [], eff = `공허함: 스태미너 회복 −${EMPTY.rec} · 멘탈 −${-EMPTY.mental}`;
      if ((V.emp - 1) % EMPTY.gap === 0) notes.push(L.length ? `${L[Math.floor((V.emp - 1) / EMPTY.gap) % L.length]} ${eff}(연인이 생기면 사라져요)` : eff); // 12-01 밤샘: 효과는 달마다, 알림은 석 달에 한 줄(마흔다섯부터 매달 같은 줄이 쌓이던 것)
    } else if (V.emp) { V.emp = 0; notes.push("현관에 신발이 두 켤레다. 공허함이 가셨다."); }
  }
  return false;
}
export const EMPTY = { from: 45, rec: 5, mental: -2, gap: 3 };
export const emptyHp = (s) => (s?.xr?.emp > 0 ? EMPTY.rec : 0);
// 시험용: 조연 id 또는 닉네임 이야기 종류로 장면을 바로 만든다
export function demo(s, key) { if (/^jug3/.test(key)) return obG3Scene(s, key.slice(4) || "body"); if (/^yc/.test(key)) return CAL.demo(s, key.slice(2)); if (/^nag/.test(key)) return nagScene(s, +key.slice(3)); if (key === "visit") return visitScene(s, { pick: (a) => a[0] }); if (/^burn/.test(key)) return burnScene(s, key.slice(4)); const c = (X.cross || []).find((x) => x.x === key); if (c) return crossScene(s, c); return nickScene(s, key); }
export const roster = () => (X.chars || []).map((c) => ({ id: c.id, name: c.name, role: c.role, job: c.job, also: c.also }));
