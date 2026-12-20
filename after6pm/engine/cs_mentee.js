// 12-19 취업컨설팅 멘티 장부(대표 "다 추천대로 가자", 설계 docs/design/(26-12-19) 취업컨설팅_개선안_v1.html)
// 손님에게 이름과 사정을 붙여 가벼운 기록 한 줄로 남긴다. 이 기록이 문의함 · 소개 · 재방문 · 멘티 목록과 케어 · 후기 화면 · 채널 화면의 재료다.
// 스위치 D.CS_MENTEE_ON(기본 켬. 끄기: 봇 CSMT=0 · 주소 -csmtoff). 끄면 이 파일의 함수는 아무 일도 안 하고, cs.js 는 예전 길 그대로 간다.
// 난수: 엔진 난수(r)를 쓰지 않는다. 판 씨앗으로 따로 굴린다(u01). 그래서 봇이 케어를 안 하면 엔진 난수 흐름이 그대로다.
// 저장: s.cs.mt = { v, seq, L[멘티], gone[떠난 문의], sq[달 끝에 낼 장면], sour[쓴소리], po{채널별 올린 것}, rvU[쓴 후기 틀], auto, refNext, refT, cr{t,n}, rp{t,n} } · s.cs.c2.inbox[문의함]
//       글은 저장하지 않는다. 후기 · 제목은 번호만 적고 화면에서 다시 만든다(인별 게시물 engine/igpost.js 와 같은 방식).
// 멘티 한 줄: id · n 이름 · g 성별 · k("c2" 전략 고객 | "dk" 책상 손님) · f 분야 · tr 등급 · pk 사람 유형 · co 회사 유형 · j 직무 · si 사정 번호 · t0 받은 달 · t 결과 달 · r(0 진행 · 1 합격 · −1 불합격)
//            · bl 막힌 곳 · per 눈높이 설득(1 · −1) · w[붙은 곳] · ap 지원 수 · fc 탈락 횟수 · cn 챙긴 횟수 · ct 챙긴 달 · cb 재도전 가산 · rd 재도전 판정 달 · rt 재도전 합격 달
//            · ref 소개해 준 멘티 · rel 관계 · refN 소개한 수 · from 예전 기록 · back 다시 온 달 · bk 재방문 예약 · rv 후기 틀 번호 · rs 별 · rvt 후기 달 · rp 답글(말투 1~3) · rpt 답글 달 · ml 밥 산 달
import * as D from "./defs.js";
import * as GEN from "../gen/data.js";
import * as C2D from "./cs_data.js";
import * as SYN from "./syn.js";
import { hashStr as fnv } from "./rng.js";
import { addMoney, won } from "./core.js"; /* 서로 불러 쓰므로 함수 안에서만 쓴다 */

export const ON = !!D.CS_MENTEE_ON;
const NODE = typeof process !== "undefined" && !!process.versions?.node && typeof document === "undefined";
const ENV = (typeof process !== "undefined" && process.env) || {};
// 손잡이(봇 맞추기: 환경변수 CSMTB='{"care":{"base":0.14}}')
// 12-19 2차(대표 "제자 더 늘려줘"): 책상 손님도 결과가 나면 모두 장부에 이름으로 남는다. 예전처럼 달 deskKeep 명만 '정식'(재방문 예약 · 재도전 · 안부 후기 +1)이고
//   나머지는 가벼운 줄(lt)이다: 목록 · 후기 · 소개에는 나오지만 숫자 효과가 붙지 않아 밸런스는 그대로다. 장부는 cap 명까지, 손볼 일이 끝난 오래된 사람은 live 명이 넘으면 짧은 글 한 줄(M.Z)로 줄여 둔다.
export const BAL = {
  cap: 500, live: 100, deskKeep: 3, inbox: 4,
  care: { per: 3, mo: 2, gap: 6, base: 0.18, near: 0.08, far: 0.05, nearMo: 6, max: 2, win: 24, rev: 0.8, hi: 0.35, third: 0.35 }, // 케어: ⚡1에 per 명 · 달 mo 번 · 같은 사람 gap 달에 한 번 · 재도전 base + 챙김(탈락 nearMo 달 안 near, 그 뒤 far, max 번까지) · 탈락 뒤 win 달까지 · 붙으면 후기 rev · 안부 받은 합격자 후기 +hi
  ref: { base: 0.04, per: 0.015, max: 0.16, gap: 4, mo: 12, moRep: 18, keep: 3, pb: 0.05, meal: 6, mealRev: 0.3 }, // 소개: 달마다 base + 안부 받은 합격 멘티 한 명에 per(mo 달 · 답글을 달았으면 moRep 달), 많아야 max · 사건 사이 gap 달 · 설득 +pb · 밥값 meal 만
  back: { fail: 0.1, desk: 0.08, care: 0.1, lo: 36, hi: 60, hear: 0.1, total: 0.35 }, // 재방문: 불합격자 fail · 책상에서 붙인 신입 desk · 안부를 받은 합격자 +care · lo~hi 달 뒤 · "이번엔 내 말 듣는 거다?" 설득 +hear
  failRev: 0.15, reply: { mo: 3 }, sour: { keep: 12, again: 0.4 }, post: { keep: 30, recent: 6, th: { essay: 4, itv: 4, move: 4, pub: 3, chan: 3, season: 2 } },
};
if (ENV.CSMTB) { try { const o = JSON.parse(ENV.CSMTB); for (const k of Object.keys(o)) { if (BAL[k] && typeof BAL[k] === "object") Object.assign(BAL[k], o[k]); else BAL[k] = o[k]; } } catch (e) {} }

// ───────── 자료 ─────────
const NM = () => GEN.CS_PEOPLE || {}, TX = () => GEN.CS_PTEXT || {}, RV = () => GEN.CS_REVIEWS || {}, PO = () => GEN.CS_POSTS || {};
export const ready = () => ON && !!(NM().f && NM().m && NM().sur);
const mix = (str) => { let h = fnv(String(str)); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
const hsh = (s, key) => mix(`${s.seed}:mt:${key}`);
const u01 = (s, key) => hsh(s, key) / 4294967296;
const pickH = (L, h) => (L && L.length ? L[h % L.length] : null);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const pi = (s) => SYN.pi(s);
export const of = (s) => { const cs = s.cs; if (!cs.mt || typeof cs.mt !== "object") cs.mt = { v: 1, seq: 0, L: [], gone: [], sq: [], sour: [], po: {}, rvU: [] }; const M = cs.mt; for (const k of ["L", "gone", "sq", "sour", "rvU"]) if (!Array.isArray(M[k])) M[k] = []; if (!M.po || typeof M.po !== "object") M.po = {}; return M; };
export const has = (s) => ON && !!s?.cs?.mt;
// 짧은 꼴(M.Z): 손볼 일이 끝난 오래된 사람을 "번호|이름|…" 한 줄로 줄여 둔다. 목록 · 후기 화면은 풀어서 읽고(peek · all), 고칠 일이 생기면 byId 가 장부(M.L)로 되돌린다
const PK = ["id", "n", "g", "k", "f", "r", "t", "j", "co", "pk", "si", "bl", "lt", "rv", "rs", "rvt", "rc", "km", "sub", "w", "rt", "per", "ap", "lf", "rp", "rpt", "cn", "ref", "rel", "refN", "from", "back", "ml", "cbk", "tr", "fc", "w0"]; /* 자주 있는 칸을 앞에(빈칸이 덜 남게). 순서를 바꾸면 예전 짧은 꼴이 깨진다 */
const PKS = new Set(["n", "g", "k", "f", "j", "sub", "co", "pk", "bl", "rel", "tr"]);
const zs = (v) => String(v).replace(/[|~]/g, "/");
export function pack(m) { const a = PK.map((k) => { const v = m[k]; if (v === undefined || v === null) return ""; if (k === "w") return Array.isArray(v) ? v.map(zs).join("~") : ""; return zs(v); }); while (a.length && a[a.length - 1] === "") a.pop(); return a.join("|"); }
export function unpack(z) { const a = String(z).split("|"), m = {}; for (let i = 0; i < a.length && i < PK.length; i++) { const v = a[i], k = PK[i]; if (v === "") continue; if (k === "w") m.w = v.split("~"); else if (PKS.has(k)) m[k] = v; else { const x = +v; m[k] = Number.isFinite(x) ? x : v; } } m.z = 1; return m; }
const zId = (z) => +String(z).slice(0, String(z).indexOf("|"));
const zOf = (M) => (Array.isArray(M?.Z) ? M.Z : []);
export function all(s) { const M = s?.cs?.mt; if (!M) return []; const Z = zOf(M); return Z.length ? [...Z.map(unpack), ...M.L] : M.L; } // 오래된 사람이 앞
export const peek = (s, id) => { if (!has(s)) return null; const M = s.cs.mt; const m = M.L.find((x) => x.id === +id); if (m) return m; const z = zOf(M).find((x) => zId(x) === +id); return z ? unpack(z) : null; };
export const byId = (s, id) => { if (!has(s)) return null; const M = s.cs.mt; const m = M.L.find((x) => x.id === +id); if (m) return m; const Z = zOf(M), i = Z.findIndex((x) => zId(x) === +id); if (i < 0) return null;
  const w = unpack(Z[i]); delete w.z; Z.splice(i, 1); let j = M.L.findIndex((x) => x.id > w.id); if (j < 0) j = M.L.length; M.L.splice(j, 0, w); return w; }; // 짧은 꼴에서 깨워 장부로 되돌린다(번호 순 자리에)
// 문의함을 직접 고르나(화면 기본) · 온 순서대로 자동으로 받나(봇 · 시험 · 설정에서 켠 사람)
export const manual = (s) => { if (!ON || !s?.cs) return false; const a = s.cs.mt?.auto; return a === 0 || (a === undefined && !NODE); };
export function setAuto(s, v) { const M = of(s); M.auto = v ? 1 : 0; return { ok: true, msg: v ? "문의는 온 순서대로 자동으로 받아요" : "문의는 문의함에서 직접 골라요" }; }

// 조사: {키}{이/가} 꼴과 {키} 를 채운다
const bat = (w) => { const ch = String(w ?? "").replace(/[\s"'」』)\]]+$/, "").slice(-1), c = ch.charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28; if (/[0-9]/.test(ch)) return "013678".includes(ch) ? (ch === "1" || ch === "7" || ch === "8" ? 8 : 1) : 0; if (/[A-Za-z]/.test(ch)) return /[LMNR]/i.test(ch) ? (/[LR]/i.test(ch) ? 8 : 1) : 0; return 0; };
export function fill(text, v) {
  return String(text ?? "").replace(/\{(\w+)\}\{([^/{}]*)\/([^{}]*)\}/g, (_, k, a, b) => { const w = v[k] ?? ""; const f = bat(w); return w + (a === "으로" ? (f && f !== 8 ? a : b) : f ? a : b); }).replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? v[k] : ""));
}
const NUMK = ["", "한", "두", "석", "넉", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열한", "열두"];
const monK = (n) => (n >= 1 && n <= 12 ? NUMK[n] + " 달" : n + "달");
const SEAS = ["겨울", "겨울", "봄", "봄", "봄", "여름", "여름", "여름", "가을", "가을", "가을", "겨울"];
const calOf = (s, t) => ((((s.cal - 1 - (s.t - t)) % 12) + 12) % 12) + 1;
function agoOf(s, t, season = true) { const d = Math.max(0, s.t - t), y = Math.round(d / 12), se = season ? " " + SEAS[calOf(s, t) - 1] : ""; if (d < 5) return d <= 1 ? "지난달" : `${monK(d)} 전`; if (y <= 0) return "올해" + (season ? se : " 초"); if (y === 1) return "작년" + se; if (y === 2) return "재작년" + se; return `${y}년 전${se}`; }
const yrsOf = (s, t) => Math.max(1, Math.round((s.t - t) / 12));
const mask = (n) => String(n || "").slice(0, 1) + "○○";

// ───────── 이름 ─────────
let _used = null, _sur = null;
function usedNames() { if (_used) return _used; _used = new Set(); for (const c of GEN.CHARS || []) { const n = String(c?.name || ""); if (!n) continue; _used.add(n); _used.add(n.length >= 3 ? n.slice(1) : n); } for (const n of NM().ban || []) _used.add(n); return _used; }
function surList() { if (_sur) return _sur; _sur = []; for (const [n, w] of NM().sur || [["김", 1]]) for (let i = 0; i < w; i++) _sur.push(n); return _sur; }
export function nameFor(s, key) {
  const N = NM(), U = usedNames(), S0 = surList(), live = new Set((s.cs?.mt?.L || []).map((m) => m.n)); for (const z of zOf(s.cs?.mt)) live.add(String(z).split("|", 2)[1]);
  for (const c of s.cs?.c2?.inbox || []) if (c.nm) live.add(c.nm);
  for (const q of s.cs?.queue || []) if (q.nm) live.add(q.nm);
  let out = null;
  for (let k = 0; k < 24; k++) { const h = hsh(s, `nm:${key}:${k}`), g = h & 1 ? "f" : "m", L = (g === "f" ? N.f : N.m) || ["하윤"], gv = L[(h >>> 1) % L.length], n = S0[(h >>> 13) % S0.length] + gv; out = { n, g }; if (!U.has(n) && !U.has(gv) && !live.has(n)) return out; }
  return out;
}

// ───────── 사람 꼴 읽기 ─────────
const JOBN = (j) => C2D.JOBS[j]?.n || "";
const CO_RV = { hq: "대기업 본사", aff: "대기업 계열사", midm: "중견 제조사", fin: "금융권", foreign: "외국계", retail: "유통 대기업", it: "IT 플랫폼 회사", startup: "스타트업" };
const DK_BL = { lead: "vague", title: "vague", fact: "vague", one: "three", motive: "praise", ai: "ai", intent: "intent", first: "blank", case: "mute", link: "intent" };
const JOB_WORD = [["기획", "plan"], ["재무", "fin"], ["회계", "fin"], ["인사", "hr"], ["구매", "buy"], ["영업", "sales"], ["마케팅", "mkt"], ["MD", "md"], ["PM", "pm"]];
export const jobOfWho = (w) => { for (const [n, k] of JOB_WORD) if (String(w || "").includes(n)) return k; return null; };
const isMove = (m) => m.f === "move" || m.f === "career";
const isPub = (m) => m.f === "public";
const kindOf = (m) => (isMove(m) ? "move" : isPub(m) ? "pub" : "new");
export const KIND_N = { new: "신입", move: "이직", pub: "공기업" };
const pkN = (m) => C2D.PEOPLE[m.pk]?.n || (isMove(m) ? "경력 이직" : isPub(m) ? "공기업 준비생" : m.f === "interview" ? "면접 준비" : "신입 지원자");
function whereOf(m, won) { // 지원한 곳 · 붙은 곳
  const co = won && m.w ? m.w[0] : m.co, j = won && m.w ? m.w[1] : m.j;
  if (isPub(m)) return C2D.ORGS[co]?.n || "공기업";
  const cn = C2D.COS[co]?.n || "", jn = m.sub || JOBN(j);
  return [cn, jn].filter(Boolean).join(" ") || (m.wd || pkN(m));
}
const jobLine = (m) => (isPub(m) ? "공기업" : m.sub || JOBN(m.w?.[1] ?? m.j) || (m.f === "interview" ? "면접" : ""));
function sitPick(s, key, bl, pk, j) { // j: 직무(사정에 j 가 적혀 있으면 그 직무 사람에게만 붙는다)
  const L = TX().sit || []; if (!L.length) return -1; const jOk = (x) => !x.j || !x.j.length || (!!j && x.j.includes(j)), E = L.map((x, i) => [x, i]).filter(([x]) => jOk(x));
  let c = E.filter(([x]) => x.bl.includes(bl) && (!pk || x.pk.includes(pk)));
  if (!c.length) c = E.filter(([x]) => x.bl.includes(bl));
  if (!c.length && pk) c = E.filter(([x]) => x.pk.includes(pk));
  if (!c.length) return -1;
  return c[hsh(s, `sit:${key}`) % c.length][1];
}
const sitOf = (m) => (TX().sit || [])[m.si] || null;

// 12-20 3회차 특전 '지난 장부': 판 끝에 다음 인생으로 넘길 멘티(붙은 사람 · 후기 · 소개 많은 순, 많아야 5명). 찾아오는 쪽은 cs.js ledBack
export function ledRec(s) {
  if (!ready() || !s?.cs?.mt) return null; const out = [], seen = new Set();
  const L = all(s).filter((m) => m.r === 1 && m.n && !m.lt).sort((a, b) => (b.rv !== undefined ? 1 : 0) - (a.rv !== undefined ? 1 : 0) || (b.refN || 0) - (a.refN || 0) || (b.t || 0) - (a.t || 0));
  for (const m of L) { if (seen.has(m.n)) continue; seen.add(m.n); out.push({ n: m.n, g: m.g, f: m.f, w: whereOf(m, true) }); if (out.length >= 5) break; }
  return out.length ? out : null;
}
// ───────── 장부에 올리기 ─────────
// 문의가 온 순간(문의함 카드에 이름 · 사정이 보여야 한다): 사례 c 에 이름 · 사정 번호를 붙인다
export function inq(s, c, old) {
  if (!ready()) return c; const nm = old ? { n: old.n, g: old.g } : nameFor(s, "c" + c.id);
  c.nm = nm.n; c.ng = nm.g; c.si = sitPick(s, "c" + c.id, c.bl?.[0]?.k, c.pk, c.job); return c;
}
// 계약된 순간: 장부에 '진행 중'으로 올린다
export function onCase(s, c) {
  if (!ready() || c.mi) return null; const M = of(s), old = c.mid ? byId(s, c.mid) : null;
  if (!c.nm) inq(s, c, old);
  const m = { id: ++M.seq, n: c.nm, g: c.ng, k: "c2", f: c.f, tr: c.tier, pk: c.pk, co: c.co, t0: s.t, r: 0, cid: c.id };
  if (c.job) m.j = c.job; if (c.sub) m.sub = c.sub; if (c.si >= 0) m.si = c.si;
  if (c.rf) { m.ref = c.rf; if (c.rl) m.rel = c.rl; }
  if (old) { m.from = old.id; old.back = s.t; delete old.bk; if (old.r < 0) m.fb = 1; }
  M.L.push(m); c.mi = m.id; trim(s); return m;
}
// 전략 고객의 결과. win: 1 합격 · −1 끝(불합격 · 환불) · 0 무료 재도전으로 남음 · −2 중간에 떠남
export function onResult(s, c, win, o = {}) {
  if (!ready()) return; const M = of(s), m = M.L.find((x) => x.cid === c.id || x.id === c.mi); if (!m) return;
  if (win === 0) { m.fc = (m.fc || 0) + 1; m.w0 = (m.w0 || 0) + 1; return; }
  m.r = win > 0 ? 1 : -1; m.t = s.t; delete m.cid;
  if (c.bl?.[0]?.k) m.bl = c.bl[0].k; if (c.per === "ok") m.per = 1; else if (c.per === "fail") m.per = -1;
  if (o.co) m.w = o.job ? [o.co, o.job] : [o.co]; if (o.apps) m.ap = o.apps; if (o.card) m.fx = o.card;
  if (win === -2) m.lf = 1;
  if (win > 0) { M.passT = s.t; if (o.rv) setReview(s, m); }
  else { m.fc = (m.fc || 0) + 1; if (win === -1 && !o.refund && u01(s, `frv:${m.id}`) < BAL.failRev) setReview(s, m, "failthx");
    if (o.pen > 0) sour(s, win === -2 ? "blunt" : "fail", { mid: m.id, pen: o.pen }); }
  if (win === -1 && !isMove(m) && m.tr !== "mini" && s.cs.c2 && u01(s, `fbk:${m.id}`) < BAL.back.fail) { m.bk = 1; s.cs.c2.back.push({ t: s.t + BAL.back.lo + (hsh(s, `fbt:${m.id}`) % (BAL.back.hi - BAL.back.lo + 1)), side: 0, mid: m.id }); }
}
// 책상 손님: 결과가 난 사람은 모두 장부에 남는다. 그 가운데 deskKeep 명(직접 처방을 고른 사람 먼저, 떨어진 사람 한 명 포함)이 예전과 같은 정식 줄이고, 나머지는 가벼운 줄(lt)
// 인물(아는 사람) 손님은 인물 이야기 쪽에 남으니 장부에는 수만 센다(kw)
export function onDesk(s, o, ok, rv) { if (!ready() || o.qi === undefined) return; if (o.who) { const M = of(s); M.kw = (M.kw || 0) + 1; return; } (s._mtD = s._mtD || []).push({ o, ok, rv }); }
const DK_PK = { newgrad: ["lib", "lib", "mid", "long", "parent"], interview: ["lib", "mid", "mid", "long"], career: ["mv3", "mv3", "mv7", "shift"], public: ["pub"] };
const DK_CO = ["aff", "aff", "midm", "midm", "retail", "it", "hq", "fin", "foreign"], DK_J = ["plan", "sales", "mkt", "hr", "fin", "buy", "md", "pm", "plan", "sales", "mkt"];
export function deskFlush(s) {
  const L = s._mtD; delete s._mtD; if (!ready() || !L?.length) return; const M = of(s);
  L.sort((a, b) => (b.o.dk ? 1 : 0) - (a.o.dk ? 1 : 0) || (b.rv ? 1 : 0) - (a.rv ? 1 : 0) || (b.ok ? 1 : 0) - (a.ok ? 1 : 0));
  const P = L.filter((x) => x.ok), F = L.filter((x) => !x.ok), K = [...P.slice(0, F.length ? BAL.deskKeep - 1 : BAL.deskKeep), ...F.slice(0, 1)]; for (const x of [...P, ...F]) if (K.length < BAL.deskKeep && !K.includes(x)) K.push(x); /* 떨어진 사람도 한 명은 남긴다(다시 챙길 사람) */
  for (const x of L) { const { o, ok, rv } = x, main = K.includes(x);
    const nm = o.nm ? { n: o.nm, g: o.ng } : nameFor(s, "d" + o.qi), wd = o.wd || o.dk?.w || "", bl = DK_BL[o.dk?.sy] || (o.ni === "career" ? "nonum" : "vague"), h = hsh(s, `dkp:${o.qi}`);
    const m = { id: ++M.seq, n: nm.n, g: nm.g, k: "dk", f: o.ni || "newgrad", t: s.t, r: ok ? 1 : -1, bl }; if (main) { m.pd = o.prod; m.t0 = s.t; }
    const j = jobOfWho(wd) || (o.ni === "public" ? null : DK_J[(h >>> 4) % DK_J.length]);
    if (j) m.j = j; if (o.km) m.km = 1; if (o.dk && main) m.rx = o.dk.rx ? 1 : 0; if (o.sub) m.sub = o.sub; if (!ok) m.fc = 1; if (!main) m.lt = 1;
    m.pk = main ? (o.ni === "career" ? "mv3" : o.ni === "public" ? "pub" : "lib") : pickH(DK_PK[o.ni] || DK_PK.newgrad, h); if (o.ni !== "public") m.co = DK_CO[(h >>> 9) % DK_CO.length]; m.si = sitPick(s, "d" + o.qi, bl, m.pk, j);
    M.L.push(m);
    if (ok && rv) setReview(s, m); else if (!ok && u01(s, `frv:${m.id}`) < BAL.failRev) setReview(s, m, "failthx"); /* 후기 글은 화면에만 남는다(숫자는 cs.js 가 이미 셌다) */
    if (main && ok && o.ni !== "career" && o.prod !== "coach" && s.cs.c2 && u01(s, `dbk:${m.id}`) < BAL.back.desk) { m.bk = 1; s.cs.c2.back.push({ t: s.t + BAL.back.lo + (hsh(s, `dbt:${m.id}`) % (BAL.back.hi - BAL.back.lo + 1)), side: 0, mid: m.id }); }
  }
  trim(s);
}
export function deskTag(s, q) { if (!ready()) return; const nm = nameFor(s, "d" + q.id); q.nm = nm.n; q.ng = nm.g; }
// 손볼 일이 끝났나: 결과가 났고 · 재방문 예약 · 재도전 · 소개가 안 걸렸고 · 다시 챙길 수 있는 동안(탈락 뒤 win 달)이 지났고 · 1년 넘게 안 챙겼고 · 결과가 1년(가벼운 줄은 석 달) 넘게 지난 사람
function settled(s, M, m) {
  if (m.r === 0 || m.bk || m.rd !== undefined || M.refNext?.by === m.id || m.cid !== undefined) return false;
  if (m.r < 0 && !m.lt && !m.lf && s.t - (m.t ?? 0) <= BAL.care.win) return false;
  if (m.ct !== undefined && s.t - m.ct <= Math.max(BAL.ref.moRep, BAL.care.gap)) return false;
  return s.t - (m.rt || m.t || 0) > (m.lt ? 3 : 12); /* 가벼운 줄은 손볼 일이 없어 석 달 뒤면 줄인다 */
}
// 상한: ① 장부(M.L)가 live 명을 넘으면 손볼 일이 끝난 오래된 사람부터 짧은 꼴로 줄인다 ② 모두 합쳐 cap 명을 넘으면 짧은 꼴에서 오래된 사람부터 지운다
//   (후기도 소개도 없는 사람 먼저) ③ 그래도 넘으면 예전 순서(케어가 끝난 불합격자 → 후기 · 소개 없는 합격자 → 책상 손님 → 전략 고객)로 장부에서 지운다.
// 진행 중 · 재도전 대기 · 재방문 예약 · 소개가 걸린 사람은 지우지 않는다. 지워진 사람은 목록 맨 아래 '이름 없이 남은 옛 손님' 수로 남는다.
function trim(s) {
  const M = of(s);
  if (M.L.length > BAL.live) { const c = M.L.filter((m) => settled(s, M, m)).sort((a, b) => (a.rt || a.t || 0) - (b.rt || b.t || 0) || a.id - b.id).slice(0, M.L.length - BAL.live);
    if (c.length) { const set = new Set(c.map((m) => m.id)); M.Z = [...zOf(M), ...c.sort((a, b) => a.id - b.id).map(pack)]; M.L = M.L.filter((m) => !set.has(m.id)); } }
  let over = M.L.length + zOf(M).length - BAL.cap;
  if (over > 0 && zOf(M).length) { const Z = M.Z, sc = Z.map((z, i) => { const m = unpack(z); return [i, m.rv === undefined && !m.refN ? 0 : 1, m.rt || m.t || 0, m.id]; }).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    const kill = new Set(sc.slice(0, over).map((x) => x[0])); M.Z = Z.filter((z, i) => !kill.has(i)); over = M.L.length + M.Z.length - BAL.cap; }
  if (over <= 0) return;
  const sc = (m) => { if (m.r === 0 || m.bk || m.rd || M.refNext?.by === m.id) return 99; if (m.r < 0) return s.t - (m.t ?? 0) > BAL.care.win ? 0 : 50; if (m.rv === undefined && !m.refN) return 10; return m.k === "dk" ? 20 : 30; };
  const c = M.L.map((m) => [m, sc(m)]).filter((x) => x[1] < 99).sort((a, b) => a[1] - b[1] || (a[0].rt || a[0].t || 0) - (b[0].rt || b[0].t || 0) || a[0].id - b[0].id);
  const kill = new Set(c.slice(0, over).map((x) => x[0].id)); if (kill.size) M.L = M.L.filter((m) => !kill.has(m.id));
}
// 목록 합계 맞추기: 그 사람이 합격 · 불합격 수에 몇 번 들어갔나(무료 재도전으로 한 번 더 센 것 w0 포함 · 중간에 떠난 사람은 안 셌다)
const ocOf = (m) => (m.lf ? 0 : m.r !== 0 ? 1 : 0) + (m.w0 || 0);

// ───────── ① 문의함 ─────────
export function left(s, c) { // 석 달을 기다리다 떠났다
  if (!ready()) return; const M = of(s); M.gone.unshift({ n: c.nm || "", t: s.t, j: c.f === "public" ? "공기업" : c.sub || JOBN(c.job), pk: c.pk, ...(c.rf ? { rf: c.rf } : {}), ...(c.mid ? { bk: 1 } : {}) }); if (M.gone.length > 4) M.gone.length = 4;
  if (c.rf) { const a = byId(s, c.rf); if (a) { a.cn = 0; delete a.ct; } } // 소개받은 사람을 못 받았다: 소개해 준 멘티의 케어 효과가 처음으로 돌아간다
  if (c.mid) { const a = byId(s, c.mid); if (a) delete a.bk; }
}
const LV_N = () => C2D.PT?.names || [];
export function inboxView(s, H) { // H: cs.js 가 넘겨주는 { free(tier), sell(f, tier), dueT(c), gap(c), ptStage(pk), fee(c) }
  if (!ready() || !s.cs.c2) return null; const c2 = s.cs.c2, M = of(s), IB = c2.inbox || [], T = TX();
  const cards = IB.map((c) => { const sit = (T.sit || [])[c.si], w = s.t - c.iq, g = H.gap(c), st = H.ptStage(c.pk), free = H.free(c.tier) > 0 && H.sell(c.f, c.tier), by = c.rf ? peek(s, c.rf) : null, old = c.mid ? peek(s, c.mid) : null;
    const ask = (T.ask || {})[c.pk] || [], say = w >= 2 ? pickH(T.wait, hsh(s, `w:${c.id}`)) : sit ? sit.say + (ask.length && hsh(s, `a:${c.id}`) % 3 === 0 ? " " + pickH(ask, hsh(s, `a2:${c.id}`)) : "") : pickH(ask, hsh(s, `a2:${c.id}`)) || "";
    const chips = []; if (c.f !== "public" && c.tier !== "mini") chips.push(g >= 2 ? ["눈높이 한참 높음", "bad"] : g >= 1 ? ["눈높이 높음", "warn"] : ["눈높이 맞음", "ok"]);
    chips.push(st > 0 ? [`유형 노트 '${LV_N()[st - 1] || ""}'`, "ok"] : ["처음 보는 유형 · 배울 것 많음", ""]); chips.push([`결과 ${calOf(s, s.t - (H.dueT(c) - s.t)) /* 받는 달 기준 */}월`, ""]);
    return { id: c.id, n: c.nm || "새 문의", line: [c.f === "public" ? C2D.ORGS[c.co]?.n : `${c.sub || JOBN(c.job)} · ${C2D.COS[c.co]?.n || ""}`, C2D.PEOPLE[c.pk]?.n].filter(Boolean).join(" · "), fee: c.fee, tierN: C2D.TIER_N[c.tier], fN: C2D.FIELDS[c.f]?.n || "", say, chips, free, wait: w, by: by ? by.n : "", back: old ? { yrs: yrsOf(s, old.t ?? old.t0), won: old.r > 0 } : null, due: H.dueT(c) };
  });
  for (const x of cards) x.chips[x.chips.length - 1][0] = `결과 ${(((s.cal - 1 + (x.due - s.t)) % 12) + 12) % 12 + 1}월`;
  return { on: true, man: manual(s), cards, gone: M.gone.filter((g) => s.t - g.t <= 1), max: BAL.inbox };
}

// ───────── ⑤ 후기 ─────────
const RV_LEN = { km: ["s", "m"], bl: ["m", "l"] };
const chOf = (s, m) => (m.k === "dk" && (m.km || s.cs.ch?.kmong?.on) ? "km" : m.k === "dk" && !(s.cs.ch?.blog?.posts > 0) ? "km" : m.k === "dk" ? (hsh(s, `rch:${m.id}`) % 3 ? "km" : "bl") : "bl");
function rvCat(s, m, force) { if (force) return force; if (m.rt) return "retry"; if (m.from) return "back"; if (m.ref && hsh(s, `rc:${m.id}`) % 2 === 0) return "ref"; return kindOf(m); }
export function setReview(s, m, force) {
  const L = RV().rv || []; if (!L.length || m.rv !== undefined) return false; const M = of(s), cat = rvCat(s, m, force), ch = chOf(s, m), lens = RV_LEN[ch];
  const idx = (f) => L.map((x, i) => [x, i]).filter(([x, i]) => x.cat === cat && f(x, i)).map(([, i]) => i);
  let c = idx((x, i) => lens.includes(x.len) && !M.rvU.includes(i)); if (!c.length) c = idx((x, i) => !M.rvU.includes(i));
  if (!c.length) { M.rvU = M.rvU.filter((i) => L[i]?.cat !== cat); c = idx((x) => lens.includes(x.len)); if (!c.length) c = idx(() => true); } // 그 갈래를 다 썼으면 다시 돈다
  if (!c.length) return false;
  m.rv = c[hsh(s, `rv:${m.id}`) % c.length]; m.rs = L[m.rv].st || 5; m.rvt = s.t; m.rc = ch === "km" ? 1 : 0; M.rvU.push(m.rv); return true;
}
function rvVars(s, m) {
  const R = RV(), h = (k) => hsh(s, `rvv:${m.id}:${k}`), old = m.from ? peek(s, m.from) : null, jk = isPub(m) ? "pub" : (m.w?.[1] ?? m.j) || ["plan", "sales", "mkt", "hr"][h("j") % 4];
  const co = m.w?.[0] ?? m.co ?? ["aff", "midm", "retail", "it", "hq"][h("co") % 5], sit = sitOf(m), fixL = R.fix?.[m.bl] || R.fix?.vague || [""];
  const yr = m.pk === "mv7" ? 7 + (h("y") % 4) : m.from && old ? yrsOf(s, old.t ?? old.t0) + (old.r > 0 ? 0 : 1) : 3 + (h("y") % 3);
  return { job: jobLine(m) || JOBN(jk) || "기획", co: CO_RV[co] || "중견 제조사", org: C2D.ORGS[m.w?.[0] ?? m.co]?.n || "공공기관", n: 8 + (h("n") % 28), apps: m.ap || 4 + (h("ap") % 21),
    sit: sit?.rv || "", fix: pickH(fixL, h("fx")) || "", jobbit: pickH(R.job?.[jk] || R.job?.plan, h("jb")) || "", yrs: `${yr}년 차`, ago: old ? `${yrsOf(s, old.t ?? old.t0)}년 전` : "몇 년 전", rel: m.rel || "지인", mon: monK(clamp((m.rt || s.t) - (m.t || s.t), 1, 24)) };
}
const tidy = (t) => String(t).replace(/[ \t]{2,}/g, " ").replace(/^\s+|\s+$/g, "");
function rvBy(s, m) { const k = kindOf(m), jl = jobLine(m), res = m.r > 0 ? (m.rt ? "재도전 합격" : m.from ? "다시 온 멘티" : `${isPub(m) ? C2D.ORGS[m.w?.[0] ?? m.co]?.n || "공기업" : CO_RV[m.w?.[0] ?? m.co] || ""} 합격`.trim()) : m.r < 0 ? "아쉬운 결과" : "진행 중"; return [mask(m.n), [jl, k === "move" ? rvVars(s, m).yrs : k === "new" ? "신입" : ""].filter(Boolean).join(" "), res].filter(Boolean).join(" · "); }
function replyOpts(s, key, grp) { const R = RV().reply?.[grp] || RV().reply?.pass || {}; return ["warm", "plain", "wit"].map((tone, i) => ({ i, tone, t: pickH(R[tone] || [""], hsh(s, `rp:${key}:${tone}`)) || "" })); }
const rpGrp = (cat) => (["failthx", "retry", "back"].includes(cat) ? cat : "pass");
const rpLeft = (s) => { const M = of(s); return Math.max(0, BAL.reply.mo - (M.rp?.t === s.t ? M.rp.n : 0)); };
function rpUse(s) { const M = of(s); if (M.rp?.t !== s.t) M.rp = { t: s.t, n: 0 }; M.rp.n++; }
// 후기 창: ch = "km"(크멍, 별점과 짧은 후기) | "bl"(블로그, 긴 합격 수기 댓글)
export function reviews(s, ch) {
  if (!ready() || !s.cs.mt) return { list: [], n: 0, star: 0, left: 0 }; const M = of(s), L = RV().rv || [], out = [];
  for (const m of all(s)) { if (m.rv === undefined || !L[m.rv] || (m.rc ? "km" : "bl") !== ch) continue; const X = L[m.rv], v = rvVars(s, m), o = replyOpts(s, "m" + m.id, rpGrp(X.cat));
    out.push({ key: "m" + m.id, t: m.rvt ?? m.t, st: m.rs || X.st, title: tidy(fill(X.title, v)), body: tidy(fill(X.body, v)) + (m.ml ? " (덧붙임) 소개한 사람도 보냈습니다." : ""), by: rvBy(s, m), cat: X.cat, isNew: s.t - (m.rvt ?? m.t) <= 1, reply: m.rp ? o[m.rp - 1]?.t : "", opts: m.rp ? [] : o, help: 3 + (hsh(s, `hp:${m.id}`) % 9) + (m.rp ? 6 : 0) + Math.min(20, Math.floor((s.t - (m.rvt ?? m.t)) / 3)) }); }
  if (ch === "km") for (const x of M.sour) { const c = L.map((r, i) => [r, i]).filter(([r]) => r.cat === "sour" && r.why === x.why), X = (c.length ? c[x.i % c.length] : [null])[0]; if (!X) continue; const m = x.mid ? peek(s, x.mid) : null, v = m ? rvVars(s, m) : { job: "", co: "", n: 12, apps: 8 };
    const sr = RV().sour || {}, k = hsh(s, `sr:${x.t}:${x.i}`);
    out.push({ key: "s" + x.id, t: x.t, st: x.fix ? Math.min(5, X.st + 2) : X.st, title: tidy(fill(X.title, v)), body: tidy(fill(X.body, v)) + (x.fix ? " (고침) 다시 봐 주셔서 별을 고칩니다." : ""), by: [m ? mask(m.n) : mask(nameFor(s, "s" + x.id).n), m ? jobLine(m) : "", "진행 중"].filter(Boolean).join(" · "), cat: "sour", isNew: s.t - x.t <= 1, sour: 1,
      reply: x.rp ? pickH(x.rp === 1 ? sr.sorry : sr.again, k) || "" : "", opts: x.rp ? [] : [{ i: 0, tone: "sorry", t: pickH(sr.sorry, k) || "" }, { i: 1, tone: "again", t: pickH(sr.again, k) || "", note: "다음 달 행동력 −1" }], help: 1 + (k % 5) }); }
  out.sort((a, b) => b.t - a.t || (a.key < b.key ? 1 : -1));
  const good = out.filter((x) => !x.sour || x.st >= 3), star = out.length ? out.reduce((a, x) => a + x.st, 0) / out.length : 0;
  return { list: out, n: out.length, star: Math.round(star * 10) / 10, left: rpLeft(s), good: good.length };
}
export function reply(s, key, i) {
  if (!ready()) return { ok: false, msg: "" }; const M = of(s); if (rpLeft(s) <= 0) return { ok: false, msg: `답글은 한 달에 ${BAL.reply.mo}개까지 달아요` };
  if (String(key)[0] === "s") { const x = M.sour.find((q) => "s" + q.id === key); if (!x || x.rp) return { ok: false, msg: "" }; rpUse(s); x.rp = +i === 1 ? 2 : 1;
    if (x.rp === 1) { const v = Math.round((x.pen || 0) / 2 * 100) / 100; s.cs.reviews += v; return { ok: true, msg: `사과하고 이유를 설명했어요${v ? ` · 후기 +${v}` : ""}` }; }
    s.apNext = (s.apNext || 0) - 1; if (u01(s, `sa:${x.id}`) < BAL.sour.again) { x.fix = 1; s.cs.reviews += x.pen || 0; return { ok: true, msg: `한 번 더 봐 주기로 했어요(다음 달 행동력 −1). 별점이 고쳐졌어요${x.pen ? ` · 후기 +${x.pen}` : ""}` }; }
    return { ok: true, msg: "한 번 더 봐 주기로 했어요(다음 달 행동력 −1). 별점은 그대로예요" }; }
  const m = byId(s, String(key).slice(1)); if (!m || m.rv === undefined || m.rp) return { ok: false, msg: "" };
  rpUse(s); m.rp = clamp(+i + 1, 1, 3); m.rpt = s.t; return { ok: true, msg: "답글을 달았어요" };
}
// 쓴소리: 지금도 생기는 환불 · 혹평 · 취소에 글만 붙인다(새 벌점 없음). why: blunt · late · price · miss · fail
export function sour(s, why, o = {}) { if (!ready()) return; const M = of(s); M.sourSeq = (M.sourSeq || 0) + 1; M.sour.unshift({ id: M.sourSeq, t: s.t, why, i: hsh(s, `so:${M.sourSeq}`) % 60, pen: Math.round((o.pen || 0) * 100) / 100, ...(o.mid ? { mid: o.mid } : {}) }); if (M.sour.length > BAL.sour.keep) M.sour.length = BAL.sour.keep; }

// ───────── ④ 멘티 목록 · 케어 ─────────
// 누구를 어떻게 챙길 수 있나: "re" 다시 챙기기(불합격 · 24달 안) · "hi" 안부 · null(진행 중이거나 여섯 달 안에 이미 챙김)
export function careKind(s, m) {
  if (!m || m.r === 0) return null; const C = BAL.care; if (m.ct !== undefined && s.t - m.ct < C.gap) return null;
  if (m.r < 0) return !m.lf && !m.lt && s.t - m.t <= C.win && !m.rd && (m.cr || 0) < C.max ? "re" : "hi";
  return "hi";
}
const careLeft = (s) => { const M = of(s); return Math.max(0, BAL.care.mo - (M.cr?.t === s.t ? M.cr.n : 0)); };
export function careWhy(s, arg) {
  if (!ready() || !s.cs.open) return "아직 챙길 멘티가 없어요"; const M = of(s);
  if (!all(s).some((m) => careKind(s, m))) return "지금 챙길 멘티가 없어요";
  if (careLeft(s) <= 0) return `멘티 챙기기는 한 달에 ${BAL.care.mo}번까지예요`;
  if (arg !== undefined && arg !== null && arg !== "") { const ids = String(arg).split(",").map(Number).filter(Boolean); if (!ids.length || ids.length > BAL.care.per) return `한 번에 ${BAL.care.per}명까지 골라요`; if (ids.some((id) => !careKind(s, peek(s, id)))) return "지금은 챙길 수 없는 멘티가 섞여 있어요"; }
  return null;
}
function nextSeason(s) { for (let d = 1; d <= 12; d++) if ([4, 10].includes(((s.cal - 1 + d) % 12) + 1)) return s.t + d; return s.t + 6; }
export function careBest(s, n = BAL.care.per) { // 고르지 않고 눌렀을 때 · 봇: 갓 떨어진 사람부터, 그다음 후기를 안 쓴 합격자
  const M = of(s), sc = (m) => { const k = careKind(s, m); if (!k) return -1; return k === "re" ? 100 - (s.t - m.t) + (s.t - m.t <= BAL.care.nearMo ? 50 : 0) : m.r > 0 ? (m.rv === undefined ? 40 : 20) - Math.min(15, (m.cn || 0) * 5) - Math.min(10, (s.t - m.t) / 12) : 5; };
  return all(s).map((m) => [m, sc(m)]).filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1] || b[0].id - a[0].id).slice(0, n).map((x) => x[0].id);
}
export function careAct(s, arg) {
  const M = of(s), T = TX(), C = BAL.care, ids = (arg ? String(arg).split(",").map(Number).filter(Boolean) : careBest(s)).slice(0, C.per), lines = []; let say = "";
  if (M.cr?.t !== s.t) M.cr = { t: s.t, n: 0 }; M.cr.n++;
  for (const id of ids) { const m = byId(s, id), k = careKind(s, m); if (!k) continue; const v = { who: m.n, yr: `${yrsOf(s, m.t)}년 차` };
    m.cn = (m.cn || 0) + 1; m.ct = s.t;
    if (k === "re") { m.cr = (m.cr || 0) + 1; m.cb = Math.round(((m.cb || 0) + (s.t - m.t <= C.nearMo ? C.near : C.far)) * 100) / 100; m.rd = nextSeason(s); const x = pickH(T.care?.fail, hsh(s, `cf:${m.id}:${s.t}`));
      lines.push(`${m.n}: 다시 챙겼어요. ${((m.rd - s.t + s.cal - 1) % 12) + 1}월 발표에 다시 넣기로 했어요`); if (x && !say) say = `${fill(x.me, v)}\n\n${fill(x.re, v)}`;
      if ((m.fc || 1) >= 3 && u01(s, `th:${m.id}:${s.t}`) < C.third) M.sq.push({ k: "third", mid: m.id }); }
    else if (m.r > 0) { const x = pickH(T.care?.pass, hsh(s, `cp:${m.id}:${s.t}`)); let ex = "";
      if (m.rv === undefined && u01(s, `crv:${m.id}:${s.t}`) < C.hi && setReview(s, m)) { if (!m.lt) s.cs.reviews += 1; ex = " · 후기를 남겨 줬어요"; } /* 가벼운 줄(lt)은 글만 남고 후기 수는 그대로(밸런스) */
      if (m.k === "c2" && m.f === "total" && !m.bk && !m.back && !m.cbk && s.cs.c2) { m.cbk = 1; if (u01(s, `cbk:${m.id}`) < BAL.back.care / (1 - BAL.back.total)) { m.bk = 1; s.cs.c2.back.push({ t: Math.max(s.t + 6, m.t + BAL.back.lo + (hsh(s, `cbt:${m.id}`) % (BAL.back.hi - BAL.back.lo + 1))), side: 0, mid: m.id }); } }
      lines.push(`${m.n}: 안부를 물었어요${ex}`); if (x && !say) say = `${fill(x.me, v)}\n\n${fill(x.re, v)}`; }
    else { lines.push(`${m.n}: 안부를 물었어요`); const x = pickH(T.care?.fail, hsh(s, `cf:${m.id}:${s.t}`)); if (x && !say) say = `${fill(x.me, v)}\n\n${fill(x.re, v)}`; }
  }
  if (!lines.length) return { ok: false, msg: "챙길 멘티가 없어요" };
  return { lines, msg: say || "메시지 창을 열고 이름을 하나씩 눌렀다." };
}
const stateOf = (s, m) => (m.r === 0 ? "진행 중" : m.rd ? "재도전 준비 중" : m.r > 0 ? "합격" : m.lf ? "중간에 떠남" : "불합격");
function rowOf(s, m) {
  const k = careKind(s, m), d = m.r === 0 ? "" : agoOf(s, m.rt || m.t, false), sit = sitOf(m), bits = [];
  if (m.r === 0) bits.push(`${agoOf(s, m.t0, false)}부터 맡는 중`); else bits.push(`${d} ${m.rt ? "재도전 합격" : m.r > 0 ? "합격" : m.lf ? "떠남" : "탈락"}`);
  if (m.r < 0 && m.per === -1) bits.push("눈높이를 못 옮김"); else if (m.r !== 0 && sit) bits.push(sit.tag);
  if (m.rv !== undefined) bits.push(`후기 ★${m.rs || 5}`); if (m.refN) bits.push(`소개 ${m.refN}명`); if (m.cn) bits.push(`${m.r > 0 ? "안부" : "챙김"} ${m.cn}번`);
  if (m.rd) bits.push(`${((m.rd - s.t + s.cal - 1) % 12) + 1}월에 다시 넣기로 함`); if (m.back) bits.push("다시 옴"); if (m.from) bits.push("예전 멘티"); if (m.ref) { const a = peek(s, m.ref); if (a) bits.push(`${a.n} 소개`); }
  return { id: m.id, n: m.n, kind: kindOf(m), r: m.r, st: stateOf(s, m), line: [m.r > 0 && m.w ? whereOf(m, true) : whereOf(m, false), isMove(m) ? "이직" : isPub(m) ? "" : pkN(m)].filter(Boolean).join(" · "), sub: bits.join(" · "), care: k, wait: !k && m.r !== 0 && m.ct !== undefined ? BAL.care.gap - (s.t - m.ct) : 0, t: m.rt || m.t || m.t0 };
}
export function listView(s, flt = {}) {
  if (!ready() || !s.cs.mt) return null; const M = of(s), cs = s.cs, P = all(s), all0 = P.map((m) => rowOf(s, m)), all1 = all0;
  const cnt = { all: all1.length, new: 0, move: 0, pub: 0, p: 0, f: 0, ing: 0 }; for (const x of all1) { cnt[x.kind]++; if (x.r > 0) cnt.p++; else if (x.r < 0) cnt.f++; else cnt.ing++; }
  let L = all1; if (flt.kind) L = L.filter((x) => x.kind === flt.kind); if (flt.r !== undefined && flt.r !== null) L = L.filter((x) => x.r === flt.r);
  L.sort((a, b) => (a.r === 0 ? 0 : 1) - (b.r === 0 ? 0 : 1) || (b.care ? 1 : 0) - (a.care ? 1 : 0) || (b.t || 0) - (a.t || 0));
  const p = cs.passes || 0, f = cs.fails || 0, kw = M.kw || 0, old = Math.max(0, p + f - kw - P.reduce((a, m) => a + ocOf(m), 0)); /* old: 이름 없이 남은 옛 손님(장부가 생기기 전 · 시험 단계 · 상한에서 지워진 사람) · kw: 인물 손님 */
  return { rows: L, cnt, pass: p, fail: f, rate: p + f ? Math.round(p / (p + f) * 100) : 0, left: careLeft(s), per: BAL.care.per, mo: BAL.care.mo, can: all1.some((x) => x.care), old, kw };
}

// ───────── ② 소개 · ③ 재방문 장면 ─────────
function refP(s) { const M = of(s), R = BAL.ref; let n = 0; for (const m of M.L) if (m.r > 0 && m.ct !== undefined && s.t - m.ct <= (m.rp ? R.moRep : R.mo)) n++; return Math.min(R.max, R.base + R.per * n); }
function refPick(s) { const M = of(s), c = M.L.filter((m) => m.r > 0 && s.t - (m.rt || m.t) >= 2 && !m.from); if (!c.length) return null; const w = c.map((m) => (m.cn >= 2 ? 3 : m.cn === 1 ? 2 : 1)); let x = u01(s, `rfw:${s.t}`) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < c.length; i++) { x -= w[i]; if (x <= 0) return c[i]; } return c[c.length - 1]; }
// 새 전략 문의가 생긴 순간(cs.js c2Leads): 소개가 걸려 있으면 그 문의 한 건에 소개 꼬리표를 붙인다(문의 수는 늘지 않는다)
export function newInq(s, c) {
  if (!ready()) return; const M = of(s), N = M.refNext; if (!N || c.back || c.tier === "mini") return;
  const a = byId(s, N.by); M.refNext = null; if (!a) return;
  const rels = TX().ref || [], rl = rels.length ? rels[hsh(s, `rl:${c.id}`) % rels.length] : null;
  c.rf = a.id; c.pb = BAL.ref.pb; if (rl) { c.rl = rl.relN; c.rli = rels.indexOf(rl); } a.refN = (a.refN || 0) + 1; M.refT = s.t; M.sq.push({ k: "ref", cid: c.id, by: a.id });
}
export function backSq(s, b, c, mode) { if (!ready()) return; const M = of(s); if (mode === "no") { if (s.t - (M.noT ?? -99) < 12) return; M.noT = s.t; } /* 이직 상담을 안 여는 판: 연락 장면은 한 해에 한 번만 */ M.sq.push({ k: "back", mid: b.mid || 0, cid: c ? c.id : 0, mode, side: b.side ? 1 : 0 }); }
// 장부에 없는 예전 고객이 돌아왔다(스위치를 켜기 전의 예약): 그 사람 한 줄을 지어 올린다
export function ghost(s) { const M = of(s), nm = nameFor(s, "g" + s.t + ":" + M.seq), m = { id: ++M.seq, n: nm.n, g: nm.g, k: "c2", f: "total", tr: "std", pk: "lib", co: ["aff", "midm", "retail"][hsh(s, `gc:${M.seq}`) % 3], j: ["sales", "plan", "mkt", "hr"][hsh(s, `gj:${M.seq}`) % 4], t0: s.t - 52, t: s.t - 48, r: 1, bl: "vague" }; m.si = sitPick(s, "g" + m.id, "vague", "lib"); m.w = [m.co, m.j]; M.L.push(m); return m; }
const findCase = (s, cid) => { const c2 = s.cs.c2; if (!c2 || !cid) return [null, ""]; const a = (c2.inbox || []).find((c) => c.id === cid); if (a) return [a, "in"]; const b = c2.cases.find((c) => c.id === cid); return b ? [b, "on"] : [null, ""]; };
const SC = (ev, title, text, choices, mt, bg) => ({ kind: "event", tag: "컨설팅", title, text, onChoose: "cs_ev", ev, mt, bg: bg || "cowork", best: [], choices: choices.map(([t, tx]) => ({ t, eff: {}, text: tx || "" })) });
function refScene(s, q, H) {
  const [c, at] = findCase(s, q.cid), a = peek(s, q.by), L = TX().ref || []; if (!c || !a || !L.length) return null;
  const X = L[c.rli ?? 0] || L[0], sit = (TX().sit || [])[c.si], v = { who: a.n, ago: agoOf(s, a.rt || a.t), where: whereOf(a, true), yr: `${yrsOf(s, a.rt || a.t) + 1}년 차`, new: c.nm, newjob: c.f === "public" ? "공기업" : c.sub || JOBN(c.job), newsit: sit?.tag || "서류에서 계속 떨어짐" };
  const free = at === "in" && H.free(c.tier) > 0, meal = Math.round(BAL.ref.meal * pi(s)), ch = [];
  if (at === "in") { ch.push([fill(X.ok, v) + (free ? "" : " (문의함에)"), fill(X.ok_t, v), free ? "take" : "keep"]); ch.push([fill(X.later, v), fill(X.later_t, v), "keep"]); } else ch.push([fill(X.ok, v), fill(X.ok_t, v), "keep"]);
  ch.push([`${fill(X.meal, v)} (−${won(meal)})`, fill(X.meal_t, v), "meal"]);
  return SC("mt_ref", X.title, fill(X.text, v), ch, { cid: c.id, by: a.id, ops: ch.map((x) => x[2]), meal });
}
function backScene(s, q, H) {
  const m = q.mid ? peek(s, q.mid) : null; if (!m) return null; const [c, at] = findCase(s, q.cid), B = TX().back || {}, won0 = m.r > 0, L = won0 ? B.pass : B.fail; if (!L?.length) return null;
  const X = L[hsh(s, `bk:${m.id}`) % L.length], sit = sitOf(m), v = { who: m.n, ago: agoOf(s, m.rt || m.t), yrs: `${yrsOf(s, m.rt || m.t)}년`, oldsit: sit?.tag || "", oldwhere: whereOf(m, won0), fixn: C2D.TAGS?.[(RVFIX[m.bl] || "head")] || "두괄식·소제목" };
  const ch = [];
  if (q.mode !== "no" && !c) return null; /* 장면이 밀리는 사이에 문의함에서 떠났다 */
  if (q.mode === "no") ch.push([fill(X.no, v), fill(X.no_t, v), "no"]);
  else { const free = at === "in" && H.free(c.tier) > 0;
    if (at === "on" || free) ch.push([fill(X.take, v), fill(X.take_t, v), at === "on" ? "keep" : "take"]);
    if (!won0 && X.hear && (at === "on" || free)) ch.push([fill(X.hear, v), fill(X.hear_t, v), at === "on" ? "hear" : "hear+take"]);
    if (at === "in") ch.push([fill(X.wait, v), fill(X.wait_t, v), "keep"]); }
  return SC("mt_back", X.title, fill(X.text, v), ch, { cid: c ? c.id : 0, mid: m.id, ops: ch.map((x) => x[2]) });
}
const RVFIX = { nojob: "narrow", high: "rate", mute: "dig", vague: "head", three: "one", ai: "deai", noapply: "volume", praise: "motive", intent: "intent", blank: "mock", nonum: "number", quitfirst: "stay", pncs: "ncs", ptime: "speed", pblind: "blind", pall: "orgpick", pint: "orgint" };
function thirdScene(s, q) { const m = peek(s, q.mid), L = TX().third || []; if (!m || !L.length) return null; const X = L[hsh(s, `th:${m.id}:${s.t}`) % L.length], v = { who: m.n }; return SC("mt_third", X.title, fill(X.text, v), [[fill(X.a, v), fill(X.a_t, v)], [fill(X.b, v), fill(X.b_t, v)]], { mid: m.id }); }
// 장면 고르기(cs.js csEvChoose 가 넘긴다). H: { free, take(c) }
export function choose(s, i, H) {
  const sc = s.pending, q = sc?.mt || {}, op = q.ops?.[i] || "", out = [], [c, at] = findCase(s, q.cid);
  if (sc.ev === "mt_third") { s.mental = clamp(s.mental - 2, 0, 100); out.push("멘탈 −2"); return out; }
  if (op === "meal") { const a = byId(s, q.by); s.cash -= q.meal; addMoney(s, "exp", "경조사·모임", q.meal); out.push(`돈 −${won(q.meal)}`); if (a) { a.ml = s.t; a.ct = s.t; a.cn = (a.cn || 0) + 1; if (a.rv === undefined && setReview(s, a)) { s.cs.reviews += 1; out.push(`${a.n}: 후기를 남겨 줬어요`); } else { s.cs.reviews += BAL.ref.mealRev; out.push(`${a.n}: 후기에 한 줄을 더 썼어요`); } } return out; }
  if (op.includes("hear") && c) { c.pb = (c.pb || 0) + BAL.back.hear; out.push("이번에는 설득이 조금 쉬워요"); }
  if (op.includes("take") && c && at === "in") { const r = H.take(c); if (r) out.push(`${c.nm} · ${C2D.FIELDS[c.f]?.n || ""} ${C2D.TIER_N[c.tier]}으로 받았어요`); }
  else if (op === "keep" && c && at === "in") out.push(`${c.nm}: 문의함에 올려 뒀어요`);
  return out;
}

// ───────── ⑥⑦ 채널에 올린 것 ─────────
const CHK = { blog: "bl", yt: "yt", ig: "ig" };
function ctxTags(s) { const cs = s.cs, c2 = cs.c2, t = new Set(["any", "doc", "mid"]); if ([2, 3, 4].includes(s.cal)) t.add("s3"); if ([8, 9, 10].includes(s.cal)) t.add("s9");
  if (cs.niches?.includes("interview") || (c2 && Object.keys(c2.open || {}).length)) t.add("itv"); if (cs.niches?.includes("career") || (c2 && Object.keys(c2.open || {}).some((k) => k.startsWith("move")))) t.add("move");
  if (cs.niches?.includes("public") || (c2 && Object.keys(c2.open || {}).some((k) => k.startsWith("public")))) t.add("pub"); if (s.era?.ai || cs.c2?.aiSeen) t.add("ai"); if ((cs.dk?.sg || 1) < 2) t.add("itv");
  const m = cs.dk?.m || {}, top = Object.entries({ head: m.lead || 0, sub: m.title || 0, num: m.fact || 0, one: m.one || 0, motive: m.motive || 0 }).sort((a, b) => b[1] - a[1])[0]; return { t, rx: top && top[1] > 0 ? top[0] : "" }; }
const NEED = ["s3", "s9", "move", "pub", "ai", "itv"], AUTO = ["pass", "live", "back"], RXT = ["head", "sub", "num", "one", "motive", "vol"];
export function post(s, chan, o = {}) { // chan: blog · yt · ig. o.auto: pass · live · back(그달 한 일에서 저절로). 돌려주는 값: 제목
  if (!ready()) return ""; const L = PO()[chan] || []; if (!L.length) return ""; const M = of(s), k = CHK[chan], F = (M.po[k] = M.po[k] || []), C = ctxTags(s), used = new Set(F.map((x) => x[1]));
  const seq = (M.poN = (M.poN || 0) + 1), okT = (x) => { const tg = x.tag || []; if (o.auto) return tg.includes(o.auto); if (tg.some((g) => AUTO.includes(g))) return false; return !tg.some((g) => NEED.includes(g) && !C.t.has(g)) || tg.includes("any"); };
  let c = L.map((x, i) => [x, i]).filter(([x, i]) => okT(x) && !used.has(i)); if (!c.length) { const rec = new Set(F.slice(0, 10).map((x) => x[1])); c = L.map((x, i) => [x, i]).filter(([x, i]) => okT(x) && !rec.has(i)); } /* 다 한 번씩 썼으면 최근 열 개만 피한다 */
  if (!c.length) c = L.map((x, i) => [x, i]).filter(([x]) => okT(x)); if (!c.length) return "";
  const w = c.map(([x]) => { const tg = x.tag || []; return 1 + (tg.includes("s3") || tg.includes("s9") ? 3 : 0) + (C.rx && tg.includes(C.rx) ? 2 : 0) + (tg.some((g) => ["move", "pub", "ai"].includes(g)) ? 1 : 0) + (tg.some((g) => RXT.includes(g)) ? 0.5 : 0); });
  let x = u01(s, `po:${seq}`) * w.reduce((a, b) => a + b, 0), pk = c[c.length - 1]; for (let i = 0; i < c.length; i++) { x -= w[i]; if (x <= 0) { pk = c[i]; break; } }
  let th = 0; if (chan !== "ig") { const key = pk[0].th || "chan", n = BAL.post.th[key] || 1, rec = new Set(F.slice(0, BAL.post.recent).map((y) => y[2])); for (let j = 0; j < n; j++) { th = `${key}_${((hsh(s, `pt:${seq}`) + j) % n) + 1}`; if (!rec.has(th)) break; } }
  const row = [s.t, pk[1], th, hsh(s, `pc:${seq}`) % 12]; if (o.auto) row.push("a"); else if (o.burst) row.push("b"); F.unshift(row); if (F.length > BAL.post.keep) F.length = BAL.post.keep; return pk[0].t;
}
export function burst(s, chan) { const F = s.cs?.mt?.po?.[CHK[chan]]; if (ON && F?.[0] && F[0][0] === s.t && F[0].length < 5) F[0].push("b"); }
const fmtAgo = (s, t) => { const d = s.t - t; return d <= 0 ? "이번 달" : d < 12 ? `${d}달 전` : `${Math.floor(d / 12)}년 전`; };
export function chanView(s, chan) {
  if (!ready()) return null; const cs = s.cs, M = of(s), k = CHK[chan], F = M.po[k] || [], L = PO()[chan] || [], CM = (PO().cm || []).filter((x) => (x.ch || []).includes(chan));
  const base = chan === "yt" ? Math.max(30, (cs.ch.youtube.subs || 0) * 0.9 + 120) : chan === "ig" ? Math.max(20, (cs.ch.insta.f || 0) * 0.08 + 12) : Math.max(15, (cs.ch.blog.idx || 0) * 6 + 40);
  const posts = F.map((r, i) => { const X = L[r[1]] || { t: "" }, h = mix(`${s.seed}:pv:${k}:${r[0]}:${r[1]}`), age = s.t - r[0], fl = r[4] || "", v = Math.round(base * (0.35 + (h % 100) / 60) * (0.5 + Math.min(1.5, age / 4)) * (fl === "b" ? 6 : 1));
    return { i, t: X.t, s: X.s || "", len: X.len || "", th: r[2] ? `csch_${r[2]}` : "", band: r[3] % 6, pos: r[3] >= 6 ? 1 : 0, views: v, like: Math.round(v * (0.05 + (h % 7) / 100)), save: Math.round(v * (0.02 + (h % 5) / 100)), ago: fmtAgo(s, r[0]), isNew: age <= 0, auto: fl === "a", burst: fl === "b" }; });
  const ment = M.L.filter((m) => m.r > 0), cms = [];
  for (let i = 0; i < Math.min(3, F.length ? 3 : 0, CM.length); i++) { const X = CM[mix(`${s.seed}:cm:${k}:${F[0][0]}:${i}`) % CM.length]; if (cms.some((y) => y.t === X.t)) continue; if (X.k === "mentee" && !ment.length) continue; cms.push({ who: X.k === "mentee" ? mask(ment[mix(`${s.seed}:cmm:${F[0][0]}:${i}`) % ment.length].n) : X.who, t: X.t, me: X.k === "mentee" }); }
  const head = chan === "yt" ? `구독자 ${(cs.ch.youtube.subs || 0).toLocaleString("ko-KR")} · 영상 ${Math.max(cs.ch.youtube.videos || 0, posts.length)}` : chan === "ig" ? `팔로워 ${(cs.ch.insta.f || 0).toLocaleString("ko-KR")}` : `글 ${Math.max(cs.ch.blog.posts || 0, posts.length)}개 · 검색 지수 ${Math.round(cs.ch.blog.idx || 0)}`;
  return { chan, head, posts, cms, total: chan === "yt" ? cs.ch.youtube.videos || 0 : chan === "blog" ? cs.ch.blog.posts || 0 : posts.length };
}

// 달 시작(cs.js 의 문의 처리 바로 뒤): 이번 달에 온 소개 · 재방문을 그달 첫 장면으로 세운다(한 달에 하나, 나머지는 달 마감이나 다음 달로)
export function startScenes(s, H) {
  if (!ready()) return; const M = of(s), rest = []; let put = 0;
  for (const q of M.sq) { if (put || q.k === "third") { rest.push(q); continue; } let sc = null; try { sc = q.k === "ref" ? refScene(s, q, H) : backScene(s, q, H); } catch (e) { console.warn("[멘티 장부]", e); } if (sc) { (s.sceneQ = s.sceneQ || []).push(sc); put = 1; M.scT = s.t; } }
  M.sq = rest;
}
export const _t = { refScene, backScene, thirdScene, rvVars, trim, sitPick }; // 시험용(sim/qa/t_csmentee1219.mjs)
// ───────── 달 마감(cs.js month 가 부른다) ─────────
export function month(s, notes, scenes, H) {
  if (!ready() || !s.cs.open) return; const M = of(s), T = TX(), C = BAL.care, cs = s.cs;
  // 재도전 판정(무료. 붙으면 불합격 1이 합격 1로 옮겨 간다)
  for (const m of M.L) if (m.rd !== undefined && m.rd <= s.t) { delete m.rd; const p = C.base + Math.min(m.cb || 0, C.near * C.max), v = { who: m.n };
    if (u01(s, `rt:${m.id}:${s.t}`) < p) { m.r = 1; m.rt = s.t; cs.passes = (cs.passes || 0) + 1; cs.fails = Math.max(0, (cs.fails || 0) - 1); if (Array.isArray(cs.passHist) && cs.passHist.length) cs.passHist[cs.passHist.length - 1]++; if (u01(s, `rtv:${m.id}`) < C.rev) { delete m.rv; if (setReview(s, m, "retry")) cs.reviews += 1; } notes.push("컨설팅 · " + fill(pickH(T.retry?.pass, hsh(s, `rtl:${m.id}:${s.t}`)) || "{who}: 다시 넣은 서류가 붙었다.", v)); }
    else { m.fc = (m.fc || 1) + 1; notes.push("컨설팅 · " + fill(pickH(T.retry?.fail, hsh(s, `rtl:${m.id}:${s.t}`)) || "{who}: 이번에도 아쉽게 멈췄다.", v)); } }
  // 소개 판정(달마다 한 번): 걸리면 다음에 오는 전략 문의 한 건이 소개로 온 사람이 된다
  if (M.refNext && s.t - M.refNext.t >= BAL.ref.keep) M.refNext = null;
  if (!M.refNext && s.cs.c2 && s.t - (M.refT ?? -99) >= BAL.ref.gap && u01(s, `rf:${s.t}`) < refP(s)) { const a = refPick(s); if (a) M.refNext = { by: a.id, t: s.t }; }
  // 그달 한 일에서 저절로 생기는 글(달 1개. 숫자 효과 없음)
  const hadSc = M.scT === s.t || M.sq.some((q) => q.k === "ref" || q.k === "back");
  if (M.passT === s.t && (cs.ch.youtube.videos || 0) > 0) post(s, "yt", { auto: "pass" }); else if ([3, 9].includes(s.cal) && (cs.ch.youtube.videos || 0) > 0) post(s, "yt", { auto: "live" }); else if (hadSc && (cs.ch.blog.posts || 0) > 0) post(s, "blog", { auto: "back" }); else if (M.passT === s.t && (cs.ch.insta.f || 0) > 0 && (M.po.ig || []).length) post(s, "ig", { auto: "pass" });
  // 장면: 한 달에 하나(나머지는 다음 달로, 여섯 달까지). 세 번째 탈락 장면은 그달에 다른 장면이 둘 이상 섰으면 미룬다
  const Q = M.sq; M.sq = []; let put = 0;
  for (const q of Q) { if (put || (q.k === "third" && scenes.length >= 2)) { if ((q.w = (q.w || 0) + 1) <= 6) M.sq.push(q); continue; } put = 1; let sc = null; try { sc = q.k === "ref" ? refScene(s, q, H) : q.k === "back" ? backScene(s, q, H) : thirdScene(s, q); } catch (e) { console.warn("[멘티 장부]", e); } if (sc) scenes.push(sc); }
  if (M.gone.length && M.gone[0].t === s.t && manual(s)) notes.push(`컨설팅: 문의함에서 기다리던 ${M.gone.filter((g) => g.t === s.t).map((g) => g.n).join(" · ")}님이 다른 곳으로 갔어요`);
}

// ───────── 봇(sim/balance_bot.mjs): CSCARE=n 이면 달마다 n번 챙긴다(cs_care 행동) · CSREPLY=1 이면 답글을 단다 ─────────
export function bot(s) { // 후기 답글(행동력 0). 챙기기는 봇이 cs_care 행동으로 한다
  if (!ready() || !s.cs.open || !s.cs.mt) return;
  for (const ch of ["km", "bl"]) for (const x of reviews(s, ch).list) { if (rpLeft(s) <= 0) return; if (x.opts.length) reply(s, x.key, 0); }
}
// 시험 · 화면 확인용: 장부를 조금 채운다(주소 -csmtdemo)
export const HOOK = {}; /* cs.js 가 채운다: demo(시험 주소에서 문의함에 문의 몇 장 넣기) */
export function demo(s, H) {
  if (!ready()) return; const M = of(s), jobs = Object.keys(C2D.JOBS), cos = Object.keys(C2D.COS), pks = ["lib", "mid", "long", "mv3", "shift", "parent"];
  for (let i = 0; i < 14; i++) { const nm = nameFor(s, "demo" + i), pk = pks[i % pks.length], mv = pk === "mv3", m = { id: ++M.seq, n: nm.n, g: nm.g, k: i % 3 ? "c2" : "dk", f: mv ? "move" : i % 7 === 6 ? "public" : i % 3 ? "total" : "newgrad", tr: "std", pk: i % 7 === 6 ? "pub" : pk, co: i % 7 === 6 ? "infra" : cos[i % cos.length], j: jobs[i % jobs.length], t0: s.t - 3 - i * 3, t: s.t - 1 - i * 3, r: i % 3 === 1 ? -1 : 1, bl: ["vague", "three", "praise", "nonum", "mute", "intent"][i % 6] };
    m.si = sitPick(s, "demo" + i, m.bl, m.pk); m.w = [m.co, m.j]; if (m.r < 0) m.fc = 1; if (i % 3 === 0) m.km = 1; M.L.push(m); if (m.r > 0 || i % 2) setReview(s, m, m.r < 0 ? "failthx" : undefined); }
  if (typeof location !== "undefined" && /-csmtmany/.test(location.hash || "")) { const nis = ["newgrad", "newgrad", "newgrad", "interview", "career", "career", "public"]; /* 시험 주소 -csmtmany: 지난 몇 년의 책상 손님 160명을 더 채운다(긴 목록 · 짧은 꼴 · 더 보기 확인) */
    for (let i = 0; i < 160; i++) { const ni = nis[i % nis.length], nm = nameFor(s, "many" + i), h = hsh(s, `many:${i}`), ok = h % 5 !== 0, bl = ["vague", "three", "praise", "ai", "intent", "blank", "mute", "nonum"][h % 8], pk = pickH(DK_PK[ni], h >>> 3), j = ni === "public" ? null : DK_J[(h >>> 6) % DK_J.length];
      const m = { id: ++M.seq, n: nm.n, g: nm.g, k: "dk", f: ni, t: s.t - 2 - Math.floor(i / 4), r: ok ? 1 : -1, bl, pk, lt: 1 }; if (j) m.j = j; if (ni !== "public") m.co = DK_CO[(h >>> 9) % DK_CO.length]; m.si = sitPick(s, "many" + i, bl, pk, j); M.L.push(m); if (ok ? h % 10 < 7 : h % 10 < 2) setReview(s, m, ok ? undefined : "failthx"); }
    M.L.sort((a, b) => a.t - b.t || a.id - b.id); trim(s); }
  sour(s, "blunt", { pen: 0.6 }); sour(s, "late", { pen: 0.5 });
  for (const ch of ["blog", "yt", "ig"]) for (let i = 0; i < 6; i++) { post(s, ch); const F = M.po[CHK[ch]]; F[0][0] = s.t - i * 2; }
  M.po.bl?.reverse(); M.po.yt?.reverse(); M.po.ig?.reverse(); if (M.po.yt?.[1]) M.po.yt[1].push("b");
  try { HOOK.demo?.(s); } catch (e) { console.warn("[멘티 장부 시험]", e); }
}
