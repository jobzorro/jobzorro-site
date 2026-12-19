// 12-05 묶음 2(안 A) '있는 장치 달력': 1회차 3년이 지난 판(이어 간 판 · 2회차부터)에 4년 차 뒤 해마다 '올해 약속' 하나.
//   이미 있거나 잠든 장치(버닝 사건 · 히든 길 낌새 · 판 변화 · 가족 사건 · 나이 장면)를 연차에 못 박고, 빈 해에 새 글 몇 편을 더한다.
//   달 마감(core.js endMonth, 인생 장면 뒤)에 calMonth 가 그해 줄을 본다. 그해 일이 이미 저절로 일어났으면 'nat' 로 적고 넘긴다.
//   넣는 때: 그해 5번째 달 마감부터 11번째 달 마감까지(12월 = 연말 결산 달은 거른다). 넣은 장면은 pace keep(붐비면 미루되 버리지 않는다) · yrk(연차, 흐름 계측용).
//   글은 data/extras.json 의 cal. 엔진 난수(r)는 쓰지 않는다(판 씨앗 해시로 고른다).
// 저장 s.yrNew = { [연차]: 코드, e: 21년 차 결산에서 보여 준 '바꿀 수 있는 엔딩' 열쇠("-" = 없음) }
//   코드: burn 버닝 사건 · hint 히든 길 낌새 · rev 히든 길 조건 공개 · nat 그해 저절로 일어남 · news 동료·친구 소식 · fam 부모님 사건
//         bday 마흔 생일 · junior 후배 · ten 10·20년 특별 쪽 · end 엔딩 예고 · goal 홈 엔딩 목표 · none 넣을 것이 없었음
//         place 장소 연표(12-06 단골 장부: 넣을 것이 없던 해 · 4년 차 · 23년 차에 동네 장소가 바뀌는 장면, place.js calScene)
import * as GEN from "../gen/data.js";
import { CHAR, jo, won, netWorth, fireInfo, sasuOf } from "./core.js";
import * as RD from "./round.js";
import * as D from "./defs.js";
import * as SJ from "./sj.js";
import * as BIG from "./big.js";
import * as HD from "./hidden.js";
import * as H2 from "./hidden2.js";
import { famForce } from "./famev.js";
import * as PL from "./place.js"; // 12-06 장소 연표(빈 해 · 4년 차 · 23년 차) · 주인이 떠나는 소식은 단골 장부와 안 겹치게
import * as G45 from "./goal45.js"; // 12-08 45세 마지막 5년 목표: 고른 판은 홈 목표 줄 · 엔딩 예고가 그 목표를 읽는다
// 12-08 40대 달력(cal40.js)이 14~23년 차에 큰일·작은 일을 더 넣는다. 20년 차(46세) 아이 칸은 비워 둔다 /* 46세 아이 사춘기: 가족 개편에서 채움 */

const C = () => GEN.EXTRAS?.cal || {};
export const CAL = { from: 36, at: 4, last: 10, g22: 252 }; // 4년 차(t 36)부터 · 그해 5번째 달 마감부터 · 11번째 달 마감까지 · 22년 차 첫 달(t 252)
const YR = (t) => Math.floor(t / 12) + 1;
const hashN = (str) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const pickH = (s, tag, a) => (a.length ? a[hashN(`${s.seed || ""}|${s.ng?.n || 1}|${tag}`) % a.length] : null);
const JO = { 이: ["이", "가"], 은: ["은", "는"], 을: ["을", "를"], 과: ["과", "와"], 이다: ["이다", "다"], 으로: ["으로", "로"] };
const fillN = (t, key, n) => String(t || "").replace(new RegExp(`\\{${key}(?::(이|은|을|과|이다|으로))?\\}`, "g"), (_, k) => (k ? jo(n, JO[k][0], JO[k][1]) : n));
const out = (s) => !!(s.co?.quit || s.co?.fired);
const JN = (j) => D.SIDEJOBS[j]?.n || j;
const inY = (v, y) => v != null && v >= 12 * (y - 1) && v <= 12 * y; // 그해(마감 달 t 또는 고른 달 t+1)
const mk = (s, y, sc, stem) => ({ ...sc, pace: "keep", stem: stem || sc.stem || "etc", yrk: y });
const ok = (code, sc) => ({ code, sc });

// ───────── 연차 줄 ─────────
// 돌려주는 값: undefined = 아직(다음 달에 다시) · 문자열 = 적고 끝(장면 없음) · { code, sc } = 장면을 넣고 끝
const ROWS = {
  5: (s, y, mi) => (Object.values(s.xr?.burn || {}).some((v) => inY(v - 1, y)) ? "burn" : mi >= CAL.last ? fb(s, y) : undefined), // 버닝은 extras.js burnMonth 가 넣는다(이어 간 판 · 2회차 49~59달)
  6: (s, y, mi) => hintRow(s, y, mi, null),
  7: (s, y, mi) => revRow(s, y) || hintAny(s, y, null) || (mi >= CAL.last ? "none" : undefined),
  8: (s, y, mi) => (waveHit(s, y) ? "nat" : mi >= CAL.last ? "none" : undefined), // 8년 차는 판 변화 1차 예고가 엔진에 없다(2차만 예고). 봇 계측상 특전 카드가 거의 모든 판에 있어 메우지 않는다
  9: (s, y, mi) => waveRow(s, y, mi), 16: (s, y, mi) => waveRow(s, y, mi), 17: (s, y, mi) => waveRow(s, y, mi),
  11: (s, y) => newsRow(s, y),
  12: (s, y, mi) => hintRow(s, y, mi, ["long", "tf"]),
  13: (s, y, mi, scenes) => famRow(s, y, mi, scenes),
  14: (s, y) => bdayRow(s, y),
  15: (s, y, mi) => hintRow(s, y, mi, ["회차"]),
  18: (s, y) => juniorRow(s, y),
  19: (s, y, mi) => heirRow(s, y, mi),
  22: () => "goal",
  4: (s, y, mi) => (mi >= CAL.last ? placeRow(s, y) : undefined), 23: (s, y, mi) => (mi >= CAL.at + 2 ? placeRow(s, y) : undefined), // 12-06 장소 연표만 넣는 해
};
// 12-06 장소 연표: 장소마다 세 막(4·9·14년 차부터), 다녀간 달이 많은 장소부터. 없으면 none
function placeRow(s, y) { let sc = null; try { sc = PL.calScene(s, y); } catch (e) { console.warn("[달력 연표]", e); } return sc ? ok("place", mk(s, y, sc, "etc")) : "none"; }
export function calMonth(s, r, notes, scenes) {
  if (!s || RD.isR1(s) || s.over || s.ended || !s.sj || s.t < CAL.from || s.cal === 12) return;
  const y = YR(s.t), mi = s.t % 12, N = (s.yrNew = s.yrNew || {});
  if (N[y] !== undefined || !ROWS[y]) return;
  if (mi < CAL.at && y !== 22 && y !== 14) return; // 마흔 생일은 마흔이 된 달(14년 차 첫머리) 바로 뒤에
  BUSY = busyHints(s, scenes); // 12-06 QA: 그달 평소 낌새 굴림이 이미 줄에 넣은 길은 달력 후보에서 뺀다(같은 낌새 두 번)
  let res; try { res = ROWS[y](s, y, mi, scenes); } catch (e) { console.warn("[달력]", y, e); res = mi >= CAL.last ? "none" : undefined; } finally { BUSY = null; }
  if (res === undefined) return;
  if (res === "none" && y !== 4 && y !== 23) res = placeRow(s, y); // 12-06 넣을 것이 없던 해는 장소 연표로 메운다(다른 것이 있는 해와 안 겹친다)
  if (typeof res === "string") { N[y] = res; return; }
  N[y] = res.code; if (res.sc) scenes.push(res.sc);
}
// 줄에 이미 들어간 히든 길 낌새 장면의 열쇠("1:투잡" · "2:길"). 그달 장면(scenes) · 줄(sceneQ) · 미룬 장면(sceneLater) · 열린 장면(pending)
let BUSY = null;
function busyHints(s, scenes) {
  const o = new Set();
  for (const x of [...(scenes || []), ...(s.sceneQ || []), ...(s.sceneLater || []), s.pending]) { if (!x) continue; if (x.hd) o.add("1:" + x.hd); if (x.h2) o.add("2:" + x.h2); }
  return o;
}
// 넣을 것이 없을 때: 못 본 낌새 → 조건 공개 → 없음
function fb(s, y) { return hintAny(s, y, null) || revRow(s, y) || "none"; }
function hintSeenIn(s, y) {
  return Object.values(s.hid?.j || {}).some((x) => inY(x.seen, y)) || Object.values(s.h2?.p || {}).some((x) => inY(x.seen, y));
}
function hintRow(s, y, mi, pref) {
  if (hintSeenIn(s, y)) return "nat";
  return hintAny(s, y, pref) || (mi >= CAL.last ? revRow(s, y) || "none" : undefined);
}
// 못 본 낌새 하나(pref: 우선할 길 열쇠나 결 이름). 장면은 원래 낌새 장면 그대로(고르면 원래 처리)
function hintAny(s, y, pref, only) {
  let L = [...HD.hintCand(s).map((k) => ({ sys: 1, k, cat: "투잡" })), ...H2.h2HintCand(s).map((x) => ({ sys: 2, ...x }))];
  if (BUSY?.size) L = L.filter((x) => !BUSY.has(x.sys + ":" + x.k));
  if (pref) { const P = L.filter((x) => pref.includes(x.k) || pref.includes(x.cat)); if (P.length || only) L = P; }
  const x = pickH(s, "hint" + y, L); if (!x) return null;
  const sc = x.sys === 1 ? HD.hintFor(s, x.k) : H2.h2HintFor(s, x.k); if (!sc) return null;
  return ok("hint", mk(s, y, sc, "sj"));
}
// 7년 차: 히든 길 조건 하나 공개. 낌새를 본 길 가운데 아직 '???' 가 남은 길 → 없으면 하고 있는 투잡의 아직 못 본 길
// 같은 글이 되풀이되지 않게 한 판에 글 벌 수(5)까지만
function revRow(s, y) {
  const T = C().rev || {}, V = T.v || [], used = Object.values(s.yrNew || {}).filter((v) => v === "rev").length; if (used >= V.length) return null;
  const L = [...HD.revCand(s).map((x) => ({ sys: 1, ...x })), ...H2.h2RevCand(s).map((x) => ({ sys: 2, ...x }))].filter((x) => !((s.co?.quit || s.co?.fired) && ["tf", "vibe"].includes(x.k))); // 12-13 회사 안에서만 이루는 길
  const x = pickH(s, "rev" + y, L); if (!x) return null;
  const v = V[(used + hashN(`${s.seed || ""}|revl`)) % V.length]; // 글 다섯 벌을 차례로(한 판에 같은 글 두 번 없음)
  const text = String(v.text || "").replace("'{path}'라고", jo(`'${x.n}'`, "이라고", "라고")).replace("{path}", x.n) /* 12-12 받침 조사 */.replace("{cond}", x.t);
  return ok("rev", mk(s, y, { kind: "event", tag: "히든 길", title: v.title, text, bg: "home", onChoose: "yc_ev", ycK: "rev", ycS: x.sys, ycP: x.k, choices: [{ t: T.b || "수첩에 옮겨 적는다", eff: {}, text: "" }] }, "sj"));
}
// 판 변화(8·9·16·17년 차): 그해에 판 변화 예고·판 변화가 있었으면 nat(16년 차는 42세 나이 장면도). 없으면 열 번째 달에 낌새·조건 공개로 메운다
const waveHit = (s, y) => { const W = s.wv || {}; return Object.entries(W).some(([k, v]) => k[0] !== "_" && v && inY(v.t, y)) || Object.values(W._pre || {}).some((v) => inY(v, y)); };
function waveRow(s, y, mi) {
  if (waveHit(s, y)) return "nat"; // 나이 장면(37·42·46세)은 작은 장면이라 그해 몫으로 치지 않는다
  return mi >= CAL.last - 1 ? fb(s, y) : undefined;
}
// 11년 차: 동료·친구 소식(조연의 이직·창업·이사) 여섯 벌 가운데 하나
function newsRow(s, y) {
  const T = C().news || [], sid = sasuOf(s), sx = s.rel?.[sid], sasu = CHAR[sid] && sx && !sx.spouse && !sx.lover;
  const L = T.filter((n) => (n.req === "emp" ? !out(s) : n.req === "out" ? out(s) : true) && (!n.sasu || sasu) && PL.newsOk(s, n.spk)); // 12-06 포차·트레이너·동기가 떠나는 소식은 그 장소 단골 장부가 그 사람을 맡았으면(아는 얼굴 이상) 안 낸다
  const n = pickH(s, "news", L); if (!n) return fb(s, y);
  PL.newsShown(s, n.spk); // 떠나는 소식을 냈으면 그 장소 주인은 떠난 것으로 적는다
  return ok("news", mk(s, y, newsScene(s, n), "ppl"));
}
// 12-06 QA: 단골 장부 전 저장(s.reg 없음)에서 11년 차 소식을 이미 본 판 → 그때 고른 소식을 다시 계산해 떠난 주인을 적는다(불러올 때 core.js migrate). 그때 퇴사 여부는 지금 값으로 어림한다
export function newsGone(s) {
  if (s.reg || s.yrNew?.[11] !== "news") return;
  const T = C().news || [], sid = sasuOf(s), sx = s.rel?.[sid], sasu = CHAR[sid] && sx && !sx.spouse && !sx.lover;
  const n = pickH(s, "news", T.filter((n) => (n.req === "emp" ? !out(s) : n.req === "out" ? out(s) : true) && (!n.sasu || sasu)));
  s.reg = {}; if (n?.spk) { const t = s.t; s.t = 120; PL.newsShown(s, n.spk); s.t = t; }
}
function newsScene(s, n) {
  const nm = n.sasu ? CHAR[sasuOf(s)]?.name || "사수" : "", f = (t) => fillN(t, "n", nm);
  return { kind: "event", tag: "소식", title: n.title, text: f(n.text), ...(n.sasu ? { who: sasuOf(s), expr: "smile" } : { spk: n.spk }), bg: n.bg || "street", onChoose: "yc_ev", ycK: "news",
    choices: n.choices.map((c) => ({ t: f(c.t), eff: c.eff || {}, text: f(c.text) })) };
}
// 13년 차: 부모님 사건(famev 의 부모님 쪽) 시기 보장
function famRow(s, y, mi, scenes) {
  if (Object.entries(s.flags || {}).some(([k, v]) => k.startsWith("fe_p_") && inY(v, y))) return "nat";
  if (scenes.some((x) => x && /^fam_/.test(x.onChoose || ""))) return undefined;
  const sc = famForce(s, (a) => pickH(s, "fam" + y, a)); if (sc) return ok("fam", mk(s, y, sc, "ppl"));
  return mi >= CAL.last ? fb(s, y) : undefined;
}
// 14년 차: 마흔 생일. 마흔 잔소리(혼자인 판, extras.js nagMonth)를 이미 봤으면 그것이 그해 몫
// 14년 차: 마흔 생일(가족 있음 · 없음). 혼자인 판의 마흔 잔소리('생일 주말, 본가')를 봤으면 생일 당일 글에 '미역국은 주말에 본가에서' 한 줄만 붙고, 결혼 재촉은 넣지 않는다
function bdayRow(s, y) { return ok("bday", mk(s, y, bdayScene(s, s.fam?.spouse ? "fam" : "solo"), "ppl")); }
const nag40 = (s) => (s.fam?.parents || 0) > 0 && s.flags?.parentGone == null && (s.xr?.nagF?.[40] !== undefined || (s.xr?.nagLeft !== undefined && !s.xr?.nagF)); // 예전 저장: nagLeft 가 있으면 잔소리를 봤다
const kidAge = (s, k) => (s.t - k.born) / 12;
export function bdayScene(s, kind) {
  const B = (C().bday || {})[kind] || {}, me = s.me?.gender === "F" ? "엄마" : "아빠";
  let text = B.text || "";
  if (kind === "fam") {
    const sp = CHAR[s.fam?.spouse]?.name || "배우자", kids = (s.fam?.kids || []).slice().sort((a, b) => a.born - b.born), k = kids[0];
    const ka = k ? kidAge(s, k) : -1, kl = !k ? "" : ka >= 6 ? B.kid6 : ka >= 2 ? B.kid2 : B.kid0;
    text = fillN(text.replace("{kid}", kl ? "\n\n" + kl : ""), "sp", sp); text = fillN(text, "kn", k?.name || "").replace(/\{me\}/g, me).replace(/\{gp\}/g, s.me?.gender === "F" ? "할머니" : "할아버지");
    return { kind: "event", tag: "마흔", title: B.title, text, bg: "home", onChoose: "yc_ev", ycK: "bday", choices: (B.choices || []).map((c) => ({ t: c.t, eff: c.eff || {}, text: fillN(c.text, "sp", sp) })) };
  }
  const lid = Object.keys(s.rel || {}).find((id) => s.rel[id].lover && CHAR[id]), ln = lid ? CHAR[lid].name : "";
  text = text.replace("{lv}", ln ? "\n\n" + fillN(B.lover || "", "lv", ln) : "").replace("{nag}", nag40(s) ? " " + (B.nag || "") : "");
  return { kind: "event", tag: "마흔", title: B.title, text, bg: "home", onChoose: "yc_ev", ycK: "bday", choices: (B.choices || []).map((c) => ({ t: c.t, eff: c.eff || {}, text: c.text })) };
}
// 18년 차: 후배가 찾아온다. 컨설팅 제자(rel.mentee)가 있으면 그 사람이 온다(제자 결 히든 길 낌새로 이어짐)
function juniorRow(s, y) {
  const act = (s.sj?.active || []).slice().sort((a, b) => (s.sj.rp?.[a]?.t0 ?? 999) - (s.sj.rp?.[b]?.t0 ?? 999)), job = act[0];
  if (!job) return fb(s, y);
  return ok("junior", mk(s, y, juniorScene(s, job), "sj"));
}
export function juniorScene(s, job) {
  const J = C().junior || {}, ms = Object.keys(s.rel || {}).filter((id) => s.rel[id].mentee && CHAR[id] && !s.rel[id].spouse && !s.rel[id].lover).sort((a, b) => (s.rel[a].menteeT ?? 0) - (s.rel[b].menteeT ?? 0))[0];
  const who = job === "cs" && ms ? ms : null, n = who ? CHAR[who].name : J.anon || "후배 하나", t0 = s.sj?.rp?.[job]?.t0;
  const yrs = Math.max(1, Math.round((s.t - (t0 ?? s.t - 12)) / 12));
  const text = fillN(String(J.text || "").replace("{line}", (J.lines || {})[job] || J.line0 || "").replace("{y}", yrs), "n", n);
  const h2 = who && H2.h2HintCand(s).some((x) => x.k === "bd_mentee") ? "bd_mentee" : null;
  return { kind: "event", tag: "후배", title: J.title, text, ...(who ? { who, expr: "smile" } : {}), bg: { pr: "partyroom", cs: "consult", tarot: "tarot", chicken: "pub", ucafe: "ucafe", airbnb: "airbnb", club: "cafe" }[job] || "cafe", onChoose: "yc_ev", ycK: "junior", ycH2: h2,
    choices: (J.choices || []).map((c, i) => ({ t: c.t, eff: { ...(c.eff || {}), ...(who && i < 2 ? { aff: 3 } : {}) }, text: c.text })) };
}
// 19년 차: 아이가 있으면 물려받기(heir) 낌새, 없으면 마흔다섯 잔소리(혼자인 판) · 둘 다 아니면 메운다
function heirRow(s, y, mi) {
  if ((s.fam?.kids || []).length) { const h = hintAny(s, y, ["fam_heir"], true); if (h) return h; }
  if (inY(s.xr?.nagF?.[45], y)) return "nat"; // 마흔다섯 잔소리(nagF = 고른 달 t+1)는 18년 차 12월 마감 = 19년 차 첫머리에 뜬다
  return mi >= CAL.last ? fb(s, y) : undefined;
}

// ───────── 연말 결산(yearend.js yearScene 이 부른다) ─────────
const ENDN = { fire: "파이어", keepgo: "파이어 뒤에도 달린 인생", full: "전업으로 끝까지", family: "결혼하고 파이어", agefail: "결산까지 버틴 인생" };
export function yearCal(s) {
  if (!s || RD.isR1(s)) return null;
  const y = YR(s.t), N = (s.yrNew = s.yrNew || {}), res = {};
  if (y === 21 && N[y] === undefined) { const e = endPeek(s); res.end = e; N[y] = "end"; N.e = e.alt || "-"; res.yrk = y; } // 엔딩 예고를 먼저(내년에 올 것 22번 줄이 N.e 를 본다)
  const nx = nextLine(s, y + 1); if (nx) res.next = nx;
  if ((y === 10 || y === 20) && N[y] === undefined) { const t = tenData(s, y); if (t) { res.ten = t; N[y] = "ten"; res.yrk = y; } }
  return Object.keys(res).length ? res : null;
}
function nextLine(s, y) {
  const T = C().next || {}; if (y < 5 || y > 23) return "";
  if (y === 19 && (s.fam?.kids || []).length) return T["19k"] || T[19] || "";
  if (y === 22 && (!s.yrNew?.e || s.yrNew.e === "-")) return T["22n"] || ""; // 12-06 QA: 바꿀 수 있는 엔딩이 없으면 홈 목표 줄도 없다(엔딩 예고의 '끝까지 지키면 돼요'와 맞춘다)
  return T[y] || "";
}
const ymAt = (s, t) => { const a = s.year * 12 + (s.cal - 1) - (s.t - t); return `${Math.floor(a / 12)}년 ${(a % 12) + 1}월`; };
const nwAt = (s, t) => { const H = s.hist || []; let b = null; for (const h of H) { if (h.t > t) break; b = h; } return (b || H[0])?.nw ?? null; };
export function tenData(s, y) {
  const T = C().ten || {}, n = y === 20 ? 20 : 10, nw = Math.round(netWorth(s)), rows = [];
  const ta = Math.max(0, s.t - n * 12 + 1), ago = nwAt(s, ta); // 결산 달(12월)에서 n년 전 = n년 전 1월(새 판의 첫 달보다 앞으로 가지 않는다)
  if (ago != null) rows.push({ k: fillN(T.ago || "{n}년 전", "n", n), v: `${won(ago)} → ${won(nw)}`, sub: `${ymAt(s, ta)} 순자산 → 지금` });
  const rp = s.sj?.rp || {}, j0 = Object.keys(rp).filter((j) => typeof rp[j].t0 === "number").sort((a, b) => rp[a].t0 - rp[b].t0)[0];
  if (j0) { const t0 = rp[j0].t0, w = nwAt(s, t0); rows.push({ k: T.job || "첫 투잡을 시작한 달", v: `${ymAt(s, t0)} · ${JN(j0)}`, sub: w != null ? `그때 순자산 ${won(w)}` : "" }); }
  const id = Object.keys(s.rel || {}).filter((k) => CHAR[k] && s.rel[k].met != null).sort((a, b) => s.rel[a].met - s.rel[b].met)[0];
  if (id) { const x = s.rel[id]; rows.push({ k: T.ppl || "처음 만난 사람", v: `${CHAR[id].name} · ${ymAt(s, x.met)}`, sub: x.spouse ? "지금은 배우자" : x.lover ? "지금은 연인" : x.ex ? "지금은 연락이 끊겼다" : (x.aff || 0) >= 60 ? "지금도 가까운 사이" : "" }); }
  if (!rows.length) return null;
  return { n, head: fillN(T.head || "{n}년 전 오늘", "n", n), rows, line: (n === 20 ? T.l20 : T.l10) || "" };
}
// 21년 차 엔딩 예고: 지금대로면 닿을 엔딩 + 바꿀 수 있는 엔딩 하나와 조건
export function endPeek(s) {
  const fi = fireInfo(s), sp = !!s.fam?.spouse, full = BIG.isFull(s), end = RD.endAgeOf(s);
  let cur, why;
  if (s.fireAt) { cur = sp ? "family" : "keepgo"; why = `${s.fireAt}세에 파이어를 선언했고 ${end}세까지 달리는 중`; }
  else {
    const L = (s.yearLog || []).slice(-4), g = L.length >= 2 ? (L[L.length - 1].nw - L[0].nw) / (L.length - 1) : 0, left = Math.max(0, end - s.age), proj = fi.nw + Math.max(0, g) * left;
    cur = proj >= (fi.need ?? fi.target) ? "fire" : "agefail"; // 12-19 INV2: 투잡이 생활비를 덮어 내려간 목표
    why = `지금 순자산 ${won(Math.round(fi.nw))} · 최근 한 해 ${g >= 0 ? "+" : "−"}${won(Math.abs(Math.round(g)))} 속도면 ${end}세에 ${won(Math.round(proj))} (목표 ${won(Math.round(fi.need ?? fi.target))})`;
  }
  const alt = !s.fireAt ? (cur === "fire" ? (sp ? (full ? null : "full") : "family") : "fire") : sp ? (full ? null : "full") : "family";
  const gi = G45.info(s); if (gi && gi.k !== "fire") return { cur, curN: ENDN[cur], why, alt: gi.end, altN: G45.ENDN[gi.end] || gi.n, conds: gi.conds }; // 12-08: 45세에 고른 목표(반파이어 · 전업 투잡 · 가족 · 더 큰 파이어)가 '바꿀 수 있는 엔딩'
  return { cur, curN: ENDN[cur], why, alt, altN: alt ? ENDN[alt] : "", conds: alt ? endConds(s, alt) : [] };
}
function endConds(s, k) {
  const fi = fireInfo(s), end = RD.endAgeOf(s);
  if (k === "fire") return [{ t: `파이어 기준 채우기(지금 ${Math.round(Math.min(1, fi.ratio) * 100)}%)`, ok: fi.ratio >= 1 || !!s.fireAt }, { t: "파이어 선언", ok: !!s.fireAt }];
  if (k === "family") return [{ t: "파이어", ok: !!s.fireAt }, { t: "결혼", ok: !!s.fam?.spouse }];
  if (k === "full") return [{ t: "퇴사하고 투잡을 본업으로", ok: BIG.isFull(s) }, { t: `${end}세까지 이어 가기`, ok: s.ended === "age" }];
  return [];
}
// 22년 차부터 홈 목표 줄(goal_ui.js): 고른(보여 준) 엔딩 조건 n/m
export function endGoal(s) {
  if (s && !RD.isR1(s)) { const g = G45.goalLine(s); if (g) return g; } // 12-08: 45세에 목표를 골랐으면 그때부터 그 목표 n/m
  const e = s?.yrNew?.e; if (!e || e === "-" || RD.isR1(s) || s.t < CAL.g22 || !ENDN[e]) return null;
  const c = endConds(s, e); return { k: e, n: ENDN[e], conds: c, have: c.filter((x) => x.ok).length, m: c.length };
}

// ───────── 고른 뒤(core.js SCENE_FN.yc_ev) ─────────
export function choose(s, r, i, okv, sc) {
  if (sc?.ycK === "rev") { const l = sc.ycS === 1 ? HD.hidReveal(s, sc.ycP, 1) : H2.h2Reveal(s, sc.ycP, 1); return l ? [l] : []; }
  if (sc?.ycK === "junior" && sc.ycH2 && i < 2) { const l = H2.h2See(s, sc.ycH2, "후배"); return l ? [l, "보드에 '??? 히든 길' 한 줄이 생겼다"] : []; }
  return [];
}
// 시험(#auto18-xdemo-yc...): news1~6 · bdayfam · bdaysolo · junior<투잡>
export function demo(s, key) {
  if (/^news\d$/.test(key)) { const n = (C().news || [])[+key.slice(4) - 1]; return n ? mk(s, 11, newsScene(s, n), "ppl") : null; }
  if (key === "bdaynag") { const V = (s.xr = s.xr || {}); V.nagF = { ...(V.nagF || {}), 40: s.t }; return mk(s, 14, bdayScene(s, "solo"), "ppl"); }
  if (key === "bdayfam" || key === "bdaysolo") return mk(s, 14, bdayScene(s, key.slice(4)), "ppl");
  if (/^junior/.test(key)) return mk(s, 18, juniorScene(s, key.slice(6) || "pr"), "sj");
  return null;
}
