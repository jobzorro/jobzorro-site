// 주변 사람(11-24): 사건 속에서 말하는 사람에게 얼굴과 이름을 준다.
//   · 조연 14명(본부장·인사팀장·대표·엄마·아빠·집주인…) = data/extras.json 의 chars. 인연 목록(CHAR)에는 안 들어간다.
//   · dialog(): 장면 글을 '바탕 글 / 누가 한 말 / 화면에 뜬 글(문자·단톡방)'로 나눈다. 화면(ui.js)이 대화창으로 그린다.
//   · 겹치는 역할: 조연마다 다른 투잡에서 손님·독자·거래처로 다시 만난다(cross). 한 사람에 한 번.
//   · 컨설팅 닉네임 이야기: 닉네임 다섯 개마다 유래 답·작은 소동 하나씩 + 본부장의 딸.
import * as GEN from "../gen/data.js";
const XD = GEN.EXTRAS;
import { CHAR, jo, won } from "./core.js";
import * as CS from "./cs.js";
import * as RD from "./round.js";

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
  for (const id of castIds(s, sc)) { const c = CHAR[id]; if (!c?.name || c.name.length < 2) continue; const p = lastHit([nameRe(c.name)], text); if (p >= 0 && (!best || p > best.p)) best = { p, id, kind: "char" }; }
  if (best && CHAR[best.id] && best.kind === "char" && !castIds(s, sc).includes(best.id) && best.id !== "c101") return null;
  return best;
}
const NAME_RE = {};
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
export function leadOf(s, sc, segs) {
  if (sc?.who && CHAR[sc.who]) return sc.who;
  if (sc?.spk && EXTRA[sc.spk]) return sc.spk;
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
const fill = (s, t) => String(t || "").replace(/\{자식\}/g, s.me.gender === "F" ? "딸" : "아들").replace(/\{nick\}/g, CS.nickName(s) || "").replace(/\{이에요\}/g, jo(CS.nickName(s) || "가", "이에요", "예요").slice((CS.nickName(s) || "가").length));
const fillCh = (s, ch) => ({ ...ch, t: fill(s, ch.t), text: fill(s, ch.text), ...(ch.ok ? { ok: { ...ch.ok, text: fill(s, ch.ok.text) } } : {}), ...(ch.ng ? { ng: { ...ch.ng, text: fill(s, ch.ng.text) } } : {}), eff: ch.eff || {} });
const JOB_BG = { pr: "partyroom", cs: "consult", airbnb: "airbnb", ucafe: "ucafe", tarot: "tarot", chicken: "pub", webnovel: "home", insta: "home", vibe: "home", tutoring: "home", club: "cafe", petsit: "apt", carwash: "apt" };
JOB_BG.buying = "home"; // 11-28 해외 구매대행
export function crossScene(s, c) { return { kind: "event", tag: "뜻밖의 얼굴", title: c.title, text: fill(s, c.text), spk: c.x, bg: c.bg || JOB_BG[c.job] || "street", expr: c.expr, onChoose: "x_cross", xk: c.x + c.job, choices: c.choices.map((ch) => fillCh(s, ch)) }; }
export function nickScene(s, kind) {
  const N = CS.nickOf(s); if (!N) return null; const E = X.nickEv || {};
  if (kind === "gag") return { kind: "event", tag: "닉네임", title: N.gag.title, text: fill(s, N.gag.text), onChoose: "x_nick", choices: N.gag.choices.map((ch) => fillCh(s, ch)) };
  if (kind === "boss") return { kind: "event", tag: "닉네임", title: E.boss.title, text: fill(s, E.boss.text), spk: "x01", bg: "meeting", expr: E.boss.expr, onChoose: "x_nick", choices: E.boss.choices.map((ch) => fillCh(s, ch)) };
  return { kind: "event", tag: "닉네임", title: E.why.title, text: fill(s, E.why.text), onChoose: "x_nick", choices: E.why.choices.map((ch, i) => fillCh(s, { ...ch, text: ch.text || N.why[i] })) };
}
// ───────── 버닝 이벤트(11-24) ─────────
// 1회차에만, 5년 차쯤(55개월 차부터) 하고 있는 투잡마다 한 번. 평소의 두 배를 버는 큰 건이 들어온다(전부 받으면 1,000만 안팎).
// 1회차는 투잡을 6개월 뒤에 고르게 되면서 석 달이 줄었다. 그만큼을 이 한 번으로 메운다(밸런스 보정). 2회차부터는 없다.
export const BURN = { from: 55, to: 78, gap: 3, cash: 1000, okX: 1.2, ngX: 0.8, halfX: 0.5, dc: 50, hp: -8, ap: -2 };
if (typeof process !== "undefined" && process.env?.BURNC) BURN.cash = +process.env.BURNC; // 봇 시험용
const amt = (x) => Math.round(BURN.cash * x / 10) * 10;
export function burnScene(s, job) {
  const b = (X.burn || []).find((q) => q.job === job); if (!b) return null;
  const A = { ok: amt(BURN.okX), ng: amt(BURN.ngX), half: amt(BURN.halfX) };
  const f = (t) => fill(s, t).replace(/\{ok\}/g, won(A.ok)).replace(/\{ng\}/g, won(A.ng)).replace(/\{half\}/g, won(A.half));
  return { kind: "event", tag: "버닝", title: b.title, text: f(b.text), burn: { head: b.title, sub: b.sub }, bg: JOB_BG[job], onChoose: "x_burn", xk: job, once: "big", choices: [
    { t: b.a, check: { stat: b.stat, dc: BURN.dc }, ok: { text: f(b.ok), eff: { cash: A.ok, cashAs: "버닝 이벤트", hp: BURN.hp, ap: BURN.ap } }, ng: { text: f(b.ng), eff: { cash: A.ng, cashAs: "버닝 이벤트", hp: BURN.hp - 2, mental: -3, ap: BURN.ap } } },
    { t: b.b, eff: { cash: A.half, cashAs: "버닝 이벤트", hp: -3 }, text: f(b.bText) },
    { t: b.c, eff: { mental: 4 }, text: f(b.cText) },
  ] };
}
function burnMonth(s, scenes) {
  if (!RD.isR1(s)) return false; const V = st(s), nt = s.t + 1; V.burn = V.burn || {};
  if (nt < BURN.from || nt > BURN.to || nt - (V.burnT ?? -99) < BURN.gap) return false;
  const job = (s.sj.active || []).find((j) => !V.burn[j] && jobLive(s, j) && (X.burn || []).some((q) => q.job === j)); if (!job) return false;
  const sc = burnScene(s, job); if (!sc) return false;
  V.burn[job] = nt; V.burnT = nt; scenes.push(sc); return true;
}
// 11-26 N회차를 미리 암시하는 장면 여섯(대표 결정: 가볍게 스치는 톤). 첫 5년 안에 한 번씩. 회차가 쌓이면 글이 달라진다.
// 꿈(여섯째)은 갈림길을 앞둔 첫 인생에만 나온다. 설명하지 않는다: 갈림길 화면에서 "아, 그게 이 얘기였구나" 하게.
const NTH = ["", "첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
export const nthLife = (n) => (NTH[n] ? `${NTH[n]} 번째` : `${n}번째`);
// 회차 시작 독백
export const startMono = (n) => n <= 1 ? "" : n === 2 ? "스물일곱. 첫 출근. …두 번째다." : n >= 5 ? `세는 걸 그만둘까 했는데, ${nthLife(n)}다.` : `이게 몇 번째지… ${nthLife(n)}. 이번엔 안 가 본 길로 간다.`;
const NOTE5 = ["이번엔 미루지 말 것.", "사람을 먼저 챙길 것.", "돈보다 시간을 볼 것.", "안 가 본 길로 갈 것.", "세는 걸 그만둘 것."];
const HINT5 = [
  { k: "sub", t: 1, tag: "출근길", title: "처음 타는 칸", bg: "street", b: "그냥 익숙한 기분이겠지",
    x: (n) => n <= 1 ? `출근길 지하철. 처음 타는 칸인데, 어디에 서야 편한지 몸이 먼저 안다. 세 번째 문 옆, 손잡이가 낮은 자리.\n\n…처음인데?` : `출근길 지하철. 세 번째 문 옆, 손잡이가 낮은 자리에 이미 서 있다. 몸이 먼저 왔다.\n\n처음이 아니다. ${nthLife(n)}다.` },
  { k: "yr", t: 10, tag: "새해", title: "한 번 살아 본 해", bg: "home", b: "기분 탓이다",
    x: (n) => n <= 1 ? `한 해가 갔다. 달력을 새것으로 바꿔 걸다가 손이 멈춘다.\n\n이상하게, 한 번 살아 본 해 같다.` : `한 해가 갔다. 달력을 새것으로 바꿔 건다.\n\n이 해는 지난번과 조금 달랐다. 달라지게 만든 건 나다.` },
  { k: "tarot", t: 28, tag: "점집", title: "길을 아는 사람", bg: "alley", b: "웃고 넘긴다",
    x: (n) => n <= 1 ? `회식 2차 가는 길, 누가 재미 삼아 들어가자고 한 타로 가게. 카드를 뒤집던 사람이 나를 한참 본다.\n\n"손님은 이 길을 처음 걷는 사람 같지가 않네요."` : n === 2 ? `그 타로 가게 앞을 또 지난다. 문을 열기도 전에 안에서 목소리가 난다.\n\n"또 오셨네요."` : `그 타로 가게. 주인은 카드를 뒤집지도 않는다.\n\n"이번엔 뭘 바꾸러 오셨어요?"` },
  { k: "senior", t: 38, tag: "선배", title: "한 번 더 살 수 있으면", bg: "rooftop", b: "저는… 잘 모르겠어요",
    x: (n) => n <= 1 ? `옥상에서 커피를 마시던 선배가 묻는다.\n\n"한 번 더 살 수 있으면 뭘 바꿀래요? 난 스물일곱으로 가면… 퇴근하고 뭐라도 하나 시작할 거예요."\n\n대답을 못 했다. 이미 하고 있다는 말이 이상하게 안 나왔다.` : `옥상에서 커피를 마시던 선배가 묻는다.\n\n"한 번 더 살 수 있으면 뭘 바꿀래요?"\n\n웃음이 먼저 나왔다. 그 질문, 전에도 들었다.` },
  { k: "note", t: 48, tag: "집", title: "쓴 기억이 없는 수첩", bg: "home", b: "서랍에 다시 넣는다",
    x: (n) => n <= 1 ? `서랍을 정리하다 수첩 하나가 나왔다. 쓴 기억이 없다. 첫 장에 내 글씨로 한 줄.\n\n"이번엔 미루지 말 것."` : `서랍 속 그 수첩. 줄이 늘어 있다.\n\n${NOTE5.slice(0, Math.min(NOTE5.length, n)).map((x) => `"${x}"`).join("\n")}\n\n맨 아래 줄은 잉크가 아직 새것이다.` },
  { k: "dream", t: 58, tag: "꿈", title: "스물일곱의 문 앞", bg: "home", b: "…잠이 안 온다", r1: true,
    x: () => `꿈을 꿨다. 스물일곱의 내가 첫 출근 날 문 앞에 서 있다. 넥타이가 삐뚤다. 문을 열기 전에 이쪽을 돌아본다.\n\n깨고 나서도 선명하다. 곧 만 5년이다.` },
];
function hintMonth(s, scenes) {
  if (s.rdCont || s.t > 60) return false; const V = st(s), nt = s.t + 1; V.h5 = V.h5 || {};
  const n = RD.roundOf(s), h = HINT5.find((x) => !V.h5[x.k] && nt >= x.t && nt <= x.t + 3 && (!x.r1 || RD.isR1(s))); if (!h) return false;
  V.h5[h.k] = nt; scenes.push({ kind: "story", tag: h.tag, title: h.title, text: h.x(n), bg: h.bg, choices: [{ t: h.b, eff: {}, text: "" }] }); return true;
}
export function xMonth(s, r, notes, scenes) {
  if (s.over) return; const V = st(s), nt = s.t + 1;
  if (hintMonth(s, scenes)) return;
  if (nagMonth(s, notes, scenes)) return;
  if (burnMonth(s, scenes)) return;
  // 닉네임 이야기: 유래 질문 → 작은 소동 → 본부장의 딸
  if (s.cs?.open && s.cs.nick === "nick" && CS.nickOf(s) && s.sj.active.includes("cs") && nt - V.nkT >= XB.nickGap) {
    const employed = !(s.co?.quit || s.co?.fired);
    const k = !V.nk.why && (s.cs.clients || 0) >= 3 ? "why" : !V.nk.gag && V.nk.why && (s.cs.reviews || 0) >= 8 ? "gag" : !V.nk.boss && V.nk.gag && employed && (s.cs.lv || 1) >= 2 ? "boss" : null;
    if (k && r.chance(XB.nickP)) { const sc = nickScene(s, k); if (sc) { V.nk[k] = nt; V.nkT = nt; scenes.push(sc); return; } }
  }
  if (nt < XB.from || nt - V.lastT < XB.gap) return;
  const C = (X.cross || []).filter((c) => !V.done[c.x] && jobLive(s, c.job) && !(c.x === "x01" || c.x === "x02" || c.x === "x03" ? s.co?.quit || s.co?.fired : false));
  if (!C.length || !r.chance(Math.min(0.2, XB.p * C.length))) return;
  const c = r.pick(C); V.done[c.x] = nt; V.lastT = nt; scenes.push(crossScene(s, c));
}
// ───────── 인물별 개인 사건(11-24) ─────────
// 그 사람의 취향·직업과 이어진 행동을 하면 같이 하게 된다(data/person_ev.json). 조건: 아는 사이 + 호감 20 이상 + 그 행동.
// 확률 25%, 한 사람에 12개월에 한 번, 한 달에 하나만. 효과는 작게(호감 +3~5, 능력치 +0.3~0.8).
export const PE = { p: 0.25, aff: 20, gap: 12 };
const PE_BY = {}; // 행동 id → 사건들
for (const e of GEN.PERSON_EV || []) for (const a of e.acts || []) (PE_BY[a] = PE_BY[a] || []).push(e);
export function personEvent(s, r, actId, arg) {
  const L = PE_BY[actId]; if (!L || !L.length) return null; const V = st(s); if (V.peT === s.t) return null;
  const C = L.filter((e) => { const x = s.rel?.[e.who]; if (!x || !CHAR[e.who] || (x.aff || 0) < PE.aff) return false; { const H = s.hl?.[e.who]; if (H && (H.home || H.away === -1 || typeof H.away === "string" || H.away > s.t)) return false; } /* 11-25 멀리 떠난 히로인과는 같이 할 수 없다 */ if (x.pe !== undefined && s.t - x.pe < PE.gap) return false; if (actId === "hb_go" && !(e.hb || []).includes(arg)) return false; return true; });
  if (!C.length || !r.chance(PE.p)) return null;
  const e = r.pick(C), c = CHAR[e.who]; s.rel[e.who].pe = s.t; V.peT = s.t;
  return { kind: "event", who: e.who, expr: "smile", tag: "같이", title: `${jo(c.name, "과", "와")} 함께`, text: e.text, onChoose: "x_pe", choices: [{ t: "좋은 시간이었다", eff: e.eff || {}, text: "" }] };
}
// ───────── 본가와 부모님(11-24) ─────────
// 본가에 다녀오면 부모님이 나오는 짧은 장면이 뜬다(data/extras.json visit). 같은 장면이 연달아 나오지 않게 한다.
export function visitScene(s, r) {
  const L = X.visit || []; if (!L.length) return null; const V = st(s);
  const C = L.filter((_, i) => i !== V.visitI), t = r.pick(C.length ? C : L); V.visitI = L.indexOf(t);
  return { kind: "story", tag: "본가", title: "본가에 다녀왔다", text: fill(s, t), bg: "parents", choices: [{ t: "잘 먹고 간다", eff: {}, text: "" }] };
}
// 마흔·마흔다섯의 잔소리(대표 결정 11-24, 2회차부터): 마흔에 연인도 배우자도 없으면, 마흔다섯에 배우자가 없으면 본가 장면이 뜨고
// 그 뒤 석 달 동안 달마다 멘탈 −4·다음 달 행동력 −1(부모님의 걱정 전화)
export const NAG = { ages: [40, 45], months: 3, mental: -4, ap: -1 };
export function nagScene(s, a) {
  const N = X.nag?.[a]; if (!N) return null;
  return { kind: "event", tag: "부모님", title: N.title, text: fill(s, N.text), spk: N.spk, bg: "parents", expr: "sad", onChoose: "x_nag", once: "big",
    warn: { head: a === NAG.ages[0] ? "마흔, 아직 혼자" : "마흔다섯, 아직 혼자", sub: `부모님의 걱정이 ${NAG.months}달 간다 · 달마다 멘탈 −${-NAG.mental} · 행동력 −${-NAG.ap}` }, choices: N.choices.map((ch) => fillCh(s, ch)) };
}
function nagMonth(s, notes, scenes) {
  if (RD.isR1(s)) return false; const V = st(s), nt = s.t + 1; V.nag = V.nag || {}; const nagging = V.nagLeft > 0;
  if (V.nagLeft > 0) { V.nagLeft--; s.mental = Math.max(0, s.mental + NAG.mental); s.apNext = (s.apNext || 0) + NAG.ap; notes.push(`부모님의 걱정 전화: 멘탈 −${-NAG.mental} · 다음 달 행동력 −${-NAG.ap}${V.nagLeft ? ` (${V.nagLeft}달 더)` : " (이번 달까지)"}`); }
  const age = (s.startAge || 27) + nt / 12, lover = Object.values(s.rel || {}).some((x) => x.lover);
  for (const a of NAG.ages) {
    if (V.nag[a] !== undefined || age < a || age >= a + 1) continue; V.nag[a] = nt;
    const single = a === NAG.ages[0] ? !lover && !s.fam?.spouse : !s.fam?.spouse; if (!single) continue;
    const sc = nagScene(s, a); if (!sc) continue; V.nagLeft = NAG.months; scenes.push(sc); return true;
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
export function demo(s, key) { if (/^nag/.test(key)) return nagScene(s, +key.slice(3)); if (key === "visit") return visitScene(s, { pick: (a) => a[0] }); if (/^burn/.test(key)) return burnScene(s, key.slice(4)); const c = (X.cross || []).find((x) => x.x === key); if (c) return crossScene(s, c); return nickScene(s, key); }
export const roster = () => (X.chars || []).map((c) => ({ id: c.id, name: c.name, role: c.role, job: c.job, also: c.also }));
