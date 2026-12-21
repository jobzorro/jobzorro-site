// 12-08 중심 줄기(대표 "라이벌 줄기, 스승 줄기 너무 재밌다. 추천대로 가자") — 결정 문서 docs/saga_v1/(26-12-08) 중심줄기_결정과자료꼴_v1.md
//   줄기 둘: 라이벌(R) · 스승(M). 이른 라이벌 등장(29~34)·스승 4턴(28~31)은 1막으로 그대로 두고, 줄기는 2막부터.
//   여는 때: 투잡이 '두각'에 닿은 달 = 지금까지 번 투잡 이익(이익 난 달만 더함)이 월급 × DK.m 달 치에 닿은 달(35세부터 해마다 DK.d 씩 낮아짐, 회사를 나왔으면 마지막 월급).
//     봇(사람 흉내 h2 168판)으로 맞춤: S=35 42% · 36~39 34% · 40 늦깎이 24%(대표 목표 35~45 / 30~40 / 나머지).
//     시작 나이 S 는 35~40 으로 묶는다 — 35 전 두각이면 35세에, 35~40 사이면 그달, 40까지 못 닿았어도 투잡을 하고 있으면 40세에 '늦깎이'(신인 라이벌이 중심).
//     투잡을 거의 안 한 판(투잡 이익이 난 달이 DK.minM 미만이거나 40세에 투잡이 없음)은 줄기가 없다.
//   막 시간표(S 기준): 2막 S · 3막 S+3(S=40 이면 42) · 4막 (3막+47)/2 반올림(45면 44) · 45세 B 장면 뒤 줄기 결말 방향 · 5막 47~48 · M6 48~49 · 엔딩 한 줄.
//   교차: 40세 마흔 생일(S=40 이면 시작 장면에 녹임) · 5막 스승의 은퇴식/장례 다음 달 라이벌과 마주침. 작은 낌새: 막 사이 반기마다 한 줄, 그달 새 장면이 없는 '조용한 달'에.
//   40대 달력(cal40.js)과: 줄기 막이 있는 해는 줄기 막이 그해 큰일 칸을 먼저 차지하고, 40대 달력의 큰일은 반기 작은 칸으로 내려간다(bigYear).
//   글은 data/saga/{rival,mentor,cross}.json(→ gen SAGA). 비어 있거나 일부만 있어도 돈다 — 맞는 글이 없으면 아래 FB(짧은 기본 글)를 쓴다.
//   새 인물 data/saga/people.json(c145 석재겸 · c146~c149 신인)은 tools/build.py 가 CHAR 에 넣는다(판의 무작위 인물 풀에는 안 들어감, c.saga).
// 저장 s.saga = { v, dk 두각 달, off 줄기 없음(이유), S 시작 나이, t0 연 달, late 늦깎이, job 주 투잡,
//   rv { id 인물 id|null, n 이름, shop, kind face|senior|rookie|lover, rx 라이벌 목록 id }, rk { id, n, shop } 신인, ms { id|null, n, age old|mid|young, met, need mentor|late|none },
//   R { a 지난 막, br 갈래, h [{a, t 제목, br, at 달}], win true|false|"co" }, M { 같은 꼴, v5 retire|funeral|keys, pupil 첫 제자, grade good|mid|odd },
//   pl { 열쇠(R2·M2·R3…·X40·X47·M6): 달 }, dn { 열쇠: 본 달 }, ht { R|M: 다음 낌새 달 }, hn { "R3": 쓴 낌새 수 }, hu [쓴 낌새 글 해시], e45 R|M|none(45세에 고른 결말 방향), q45 띄운 달 }
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as RD from "./round.js";
import { CHAR, jo, ensureRel, log } from "./core.js";
import { MENTOR_OF } from "./mentor.js";
import { SENIOR_RIVAL, RIVAL_WHO, callOf, profitOf, WORDS } from "./rival.js";
import * as SJ from "./sj.js";
import * as CLB from "./jobs/club.js"; // 12-08 3차: 취미 모임 종류 이름({myShop}). 함수 안에서만 읽는다(불러오는 차례가 돌아도 안전)
import { CG } from "../gen/cg.js";
import { hashStr } from "./rng.js";

// ───────── 손잡이 ─────────
export const DK = { m: 30, d: 0.08, lo: 0.2, from: 30, minM: 24 }; // 두각: 누적 투잡 이익 ≥ 월급 × m 달(35세 뒤 해마다 ×(1−d), 하한 lo) · 30세부터 본다 · 투잡 이익 난 달 minM 미만이면 줄기 없음
export const SG = { lateP: 70, s0: 35, s1: 40, late: 40, hintGap: 24 /* 12-21 라이벌·스승 낌새는 합쳐 2년에 한 번(판당 10~14번 → 3~4번) */, hintWait: 3, actLate: 4, cash: 300 }; // 시작 나이 범위 · 낌새 간격(달)·조용한 달 기다림 · 막이 붐벼 미뤄질 수 있는 달 · 한 장면 돈 상한(만)
const OLD = new Set(["c113", "c115", "c126", "c131", "c137"]); // 70대가 되는 스승(병환·장례 글은 이들만)
const YOUNG = new Set(["s001", "c117", "c119"]);
const MS_CALL = { c111: "대표님", c112: "대표님", c113: "대표님", c114: "대표님", c115: "사장님", c116: "원장님", c117: "작가님", c118: "선생님", c119: "대표님", c126: "원장님", c131: "사장님", c137: "관세사님", s001: "언니" };
export const ACT_N = { R: { 2: "첫 정면 승부", 3: "엇갈림", 4: "몰락과 찾아옴", 5: "마지막 승부", 6: "50세의 맞수" }, M: { 2: "스승의 부탁", 3: "독립 시험", 4: "스승의 고비", 5: "스승의 마지막 무대", 6: "내가 스승이 된다" } };
export const KIND_N = { face: "얼굴 라이벌", senior: "돌아온 선배", rookie: "20대 신인", lover: "연인 라이벌" };
export const BR_CODE = { suk: "숙적", ally: "동맹", far: "거리", buy: "인수", co: "동업", back: "재기", lover: "연인", side: "곁", late: "늦은제자", solo: "혼자", heir: "계승", indep: "독립", brk: "결별" }; // 시험 주소용

const hn = (str) => hashStr(String(str)) >>> 0;
const YR = (t) => Math.floor(t / 12) + 1;
const JN = (j) => D.SIDEJOBS[j]?.n || j || "투잡";
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const DATA = () => GEN.SAGA || {};
const PEOPLE = () => DATA().people || {};
const ageAt = (s, t) => (s.startAge || 27) + t / 12;
const tOfAge = (s, a, mi = 0) => Math.round((a - (s.startAge || 27)) * 12) + mi;
const onJob = (s, j) => !!s.sj?.active?.includes(j);
const pi = (s) => s.pi || 1;

export function st(s) { if (!s.saga || typeof s.saga !== "object") s.saga = { v: 1 }; const G = s.saga; G.dn = G.dn || {}; G.ht = G.ht || {}; G.hn = G.hn || {}; return G; }
export const isOpen = (s) => !!(s?.saga && s.saga.S && !s.saga.off);

// ───────── 두각 ─────────
// hist 한 줄 = { side, sal }. 처음부터 훑어 두각에 닿은 달(t)을 돌려준다(없으면 null). 예전 저장도 같은 함수로 합류한다
export function dkScan(s) {
  const h = s.hist || []; let cum = 0, sal = 0;
  for (let i = 0; i < h.length; i++) {
    cum += Math.max(0, +h[i].side || 0); if ((+h[i].sal || 0) > 50) sal = +h[i].sal;
    const a = h[i].age ?? ageAt(s, h[i].t ?? i); if (a < DK.from || sal <= 0) continue;
    const m = a < 35 ? DK.m : DK.m * Math.max(DK.lo, 1 - DK.d * (a - 35));
    if (cum >= m * sal) return h[i].t ?? i;
  }
  return null;
}
const sjMonths = (s) => (s.hist || []).filter((h) => (+h.side || 0) > 0).length;

// ───────── 사람 고르기 ─────────
function mainJob(s) {
  const L = (s.sj?.active || []).filter((j) => D.SIDEJOBS[j]); if (!L.length) return null;
  let b = L[0], bp = -1e9; for (const j of L) { let p = 0; try { p = profitOf(s, j) || 0; } catch (e) {} if (p > bp) { bp = p; b = j; } }
  return b;
}
const peopleOf = (role, job) => Object.entries(PEOPLE()).filter(([id, p]) => id.startsWith("c") && p && p.role === role && p.job === job && CHAR[id]).map(([id, p]) => ({ id, ...p }));
function rookieOf(s, job) { const p = peopleOf("rookie", job)[0]; return p ? { id: p.id, n: CHAR[p.id].name, shop: p.shop || "" } : { id: null, n: "스물다섯 살 신인", shop: job === "pioneer" && D.PN4_ON ? "새로 생긴 원데이 클래스" : `새로 문을 연 ${JN(job)}` }; } // 12-18 취미 개척은 가게가 아니라 클래스
function pickRival(s, job, late) {
  // ① 라이벌이 연인·배우자가 된 판
  for (const [id, x] of Object.entries(s.rel || {})) if (x?.rival && (x.lover || x.spouse) && CHAR[id]) { const rx = (s.rv?.list || []).find((q) => q.who === id); return { id, n: CHAR[id].name, shop: rx?.n || PEOPLE()[id]?.shop || "", kind: "lover", rx: rx?.id || null }; }
  if (late) { const k = rookieOf(s, job); return { ...k, kind: "rookie", rx: null }; }
  const L = (s.rv?.list || []).filter((x) => x.job === job);
  const okW = (w) => w && CHAR[w] && !s.rel?.[w]?.spouse && !s.rel?.[w]?.lover;
  // ② 투잡 얼굴 라이벌(인물이 있는 라이벌, 선배 출신이 아닌) — 구매대행은 석재겸(c145)
  // 12-08 3차: rival.js 목록에 인물이 없으면 people.json 의 role rival(구매대행 석재겸 c145 → rx by_big · 취미 모임 옥지선 c159 → rx 없음)
  // 12-18 취미 개척 4묶음: rival.js 라이벌 대신 2묶음의 '따라 하는 사람' 공하람(c163)이 줄기 라이벌이 된다(그가 내 모임을 따라 한 판만. 가게 이름 = 그가 차린 모임)
  if (job === "pioneer" && D.PIONEER_ON && D.PN4_ON) { const cp = (s.pioneer?.cp?.L || []).find((x) => x.who === CHAR.c163?.name); if (cp && okW("c163")) return { id: "c163", n: CHAR.c163.name, shop: cp.nm || "", kind: "face", rx: null }; }
  const pp = peopleOf("rival", job).find((p) => okW(p.id)), ppRx = pp ? Object.keys(RIVAL_WHO).find((k) => RIVAL_WHO[k] === pp.id) || null : null;
  const face = L.find((x) => x.st !== "gone" && okW(x.who) && !x.sen) || (pp ? { id: ppRx, who: pp.id, n: CHAR[pp.id].name } : null);
  if (face) return { id: face.who, n: CHAR[face.who].name, shop: PEOPLE()[face.who]?.shop || face.n || "", kind: "face", rx: face.id };
  // ③ 선배가 돌아온 라이벌(지금 있든 떠났든)
  const sw = RIVAL_WHO[SENIOR_RIVAL[job]], sx = L.find((x) => x.sen) || null;
  if (okW(sw)) return { id: sw, n: CHAR[sw].name, shop: sx?.n || "", kind: "senior", rx: SENIOR_RIVAL[job] };
  // ④ 인물 없는 라이벌이라도 있으면 그 가게
  const any = L.find((x) => x.st !== "gone") || L[0];
  if (any) return { id: null, n: callOf(any), shop: any.n || "", kind: "face", rx: any.id };
  // ⑤ 새 세대 신인
  const k = rookieOf(s, job); return { ...k, kind: "rookie", rx: null };
}
function pickMentor(s, job) {
  // 12-08 3차: mentor.js 에 스승이 없는 투잡(취미 모임)은 people.json 의 role mentor(c160 육만석). 이른 4턴 만남이 없어서 늘 '늦은 만남 기회'(late)로 시작한다 — 받으면 늦은 제자, 안 받으면 혼자. 나이 층은 band, 부르는 말은 call
  const pm = !MENTOR_OF[job] ? peopleOf("mentor", job)[0] || null : null;
  const id = MENTOR_OF[job] || pm?.id; const ok = !!(id && CHAR[id]);
  const met = ok && !pm && !!s.ms?.met?.[job];
  const age = pm ? (/^(old|mid|young)$/.test(pm.band || "") ? pm.band : "mid") : OLD.has(id) ? "old" : YOUNG.has(id) ? "young" : "mid";
  return { id: ok ? id : null, n: ok ? CHAR[id].name : "", age, met, need: met ? "mentor" : ok && pm ? "late" : ok && hn(`${s.seed}|sg|late`) % 100 < SG.lateP ? "late" : "none", ...(ok && pm ? { pp: 1 } : {}) }; // need: M2 글 조건(mentor 제자 · late 늦은 만남 기회 · none 기회도 없음) · pp: people.json 스승
}

// ───────── 막 시간표 ─────────
function plan(s) {
  const G = st(s), S = G.S, sd = s.seed, a3 = S >= 40 ? 42 : S + 3; let a4 = Math.round((a3 + 47) / 2); if (a4 >= 45) a4 = 44;
  const a5 = 47 + (hn(`${sd}|sg|a5`) % 2), mo = (k, lo, hi) => lo + (hn(`${sd}|sg|${k}`) % (hi - lo + 1));
  const P = {}, t0 = G.t0;
  P.R2 = t0; P.M2 = t0 + 2; // 2막: 두각 달에 라이벌, 두 달 뒤 스승
  const rFirst = hn(`${sd}|sg|ord`) % 2 === 0;
  P[rFirst ? "R3" : "M3"] = tOfAge(s, a3, mo("b3", 1, 3)); P[rFirst ? "M3" : "R3"] = tOfAge(s, a3, mo("s3", 5, 9));
  P[rFirst ? "M4" : "R4"] = tOfAge(s, a4, mo("b4", 1, 3)); P[rFirst ? "R4" : "M4"] = tOfAge(s, a4, mo("s4", 5, 9));
  P.M5 = tOfAge(s, a5, mo("b5", 1, 3)); P.X47 = P.M5 + 1; P.R5 = tOfAge(s, a5, mo("s5", 6, 9));
  P.M6 = tOfAge(s, Math.min(49, a5 + 1), mo("b6", 1, 3) + (a5 === 48 ? 4 : 0));
  if (S < 40 && t0 < tOfAge(s, 40)) P.X40 = tOfAge(s, 40, mo("x40", 0, 1));
  // 예전 저장에서 늦게 합류: 지난 막은 지금부터 차례로 넉 달씩 띄워 다시 놓는다(순서 유지)
  //   40대 중반에 합류하면 너무 몰리지 않게 지난 막 일부를 건너뛴다(41+ 마흔 생일 · 44+ 3막 · 46+ 4막, dn = −1)
  const now = Math.max(s.t, t0), RK = { R2: 2, M2: 2.1, X40: 2.5, R3: 3, M3: 3.1, R4: 4, M4: 4.1, M5: 5, X47: 5.1, R5: 5.2, M6: 6 }, age = ageAt(s, now);
  G.dn = G.dn || {}; const drop = (k) => { if (P[k] != null && P[k] < now) { delete P[k]; G.dn[k] = -1; } };
  if (age >= 41) drop("X40"); if (age >= 44) { drop("R3"); drop("M3"); } if (age >= 46) { drop("R4"); drop("M4"); }
  // 차례(12-08 QA): 지난 막이 지금으로 당겨져도 같은 줄기 앞 막을 앞지르지 않게(X47 은 M5 뒤 스승 줄기 차례)
  const v = {}, lastS = {};
  for (const k of Object.keys(P).sort((a, b) => RK[a] - RK[b])) { const sd = k === "X47" ? "M" : k[0] === "X" ? null : k[0]; let x = Math.max(P[k], now); if (sd && lastS[sd] != null) x = Math.max(x, lastS[sd] + 0.01); v[k] = x; if (sd) lastS[sd] = x; }
  const order = Object.keys(P).sort((a, b) => v[a] - v[b] || RK[a] - RK[b]); let last = -99;
  for (const k of order) { let t = Math.max(P[k], now); if (t - last < 2 && k !== "X47") t = last + 2; if (k === "X47") t = Math.max(t, last + 1); if ((t % 12) === 11) t++; P[k] = t; last = t; }
  G.pl = P;
}
// 40대 달력: 그해(연차 y)에 줄기 막이 있으면 true — 줄기 막이 그해 큰일 칸을 먼저 차지한다
export function bigYear(s, y) { const G = s?.saga; if (!G || !G.pl || G.off) return false; return Object.entries(G.pl).some(([k, t]) => YR(t) === y && !/^(R2|M2|X40)$/.test(k) || (YR(t) === y && G.late)); }

// ───────── 열기 ─────────
function open(s, late) {
  const G = st(s), job = mainJob(s); if (!job) { G.off = "nojob"; return false; }
  G.S = Math.max(SG.s0, Math.min(SG.s1, Math.floor(s.age))); G.ja = Math.floor(s.age) > SG.s1 ? Math.floor(s.age) : null; G.t0 = s.t; G.late = !!late; G.job = job; // ja: 예전 저장에서 41세+에 합류한 나이(카드 표시)
  G.rv = pickRival(s, job, late); G.ms = pickMentor(s, job);
  const rk = rookieOf(s, job); G.rk = G.rv.kind === "rookie" ? { id: G.rv.id, n: G.rv.n, shop: G.rv.shop } : rk;
  G.R = { a: 1, br: G.rv.kind === "lover" ? "연인" : null, h: [] }; G.M = { a: 1, br: null, h: [] };
  for (const id of [G.rv.id, G.rk.id]) if (id && CHAR[id]) { if (!s.cast.includes(id)) s.cast.push(id); const q = ensureRel(s, id); q.rival = true; }
  plan(s);
  // 12-08 대표: 줄기가 열렸다는 알림은 띄우지 않는다(일이 일어난 뒤 기록으로만 남긴다)
  return true;
}

// ───────── 자리표 ─────────
function V(s) {
  const G = s.saga || {}, rv = G.rv || {}, ms = G.ms || {}, rk = G.rk || {}, sn = SJ.ENTRY?.[G.job]?.who;
  const sp = s.fam?.spouse && CHAR[s.fam.spouse] ? CHAR[s.fam.spouse].name : "배우자";
  const myShop = G.job === "pr" ? s.pr?.rooms?.[0]?.name : G.job === "ucafe" ? s.uc?.stores?.[0]?.name : G.job === "club" ? CLB.KINDS?.[s.club?.kind]?.n || "내 모임" : G.job === "pioneer" && D.PN4_ON ? (s.pioneer?.groups?.[0]?.nm ? `「${s.pioneer.groups[0].nm}」` : "내 모임") : null; // 12-08 3차: 취미 모임은 모임 종류 이름(와인 모임·러닝 크루…, 받침이 갈려서 글에서는 조사를 바로 붙이지 않는다)
  return { rv: [rv.n || "그 사람", rv.id], rk: [rk.n || "신인", rk.id], ms: [ms.n || "스승", ms.id], sn: [sn && CHAR[sn] ? CHAR[sn].name : "선배", sn && CHAR[sn] ? sn : null], sp: [sp, s.fam?.spouse || null],
    rvShop: rv.shop || `${rv.n || "그 사람"}네 가게`, msCall: ms.id === "s001" && s.me?.gender === "M" ? "누나" : MS_CALL[ms.id] || PEOPLE()[ms.id]?.call || "선생님", job: JN(G.job), myShop: myShop || `내 ${JN(G.job)}`, age: String(Math.floor(s.age || 0)) };
}
export function fill(s, t) {
  let x = String(t ?? ""); if (!x) return x; const P = V(s);
  for (const k of ["rv", "rk", "ms", "sn", "sp"]) {
    const [n, id] = P[k];
    x = x.replace(new RegExp(`\\{${k}\\}(?=["“'])`, "g"), id ? `{${id}}` : "{지문}"); // {rv}"…" = 그 사람이 한 말(말풍선). 얼굴 없는 사람(이름 없는 신인 등)은 바탕 글로(12-08 QA: 꼬리표 없는 따옴표가 무대 주인 말풍선이 되던 것)
    x = x.split(`{${k}이}`).join(jo(n, "이", "가")).split(`{${k}은}`).join(jo(n, "은", "는")).split(`{${k}을}`).join(jo(n, "을", "를")).split(`{${k}과}`).join(jo(n, "과", "와")).split(`{${k}의}`).join(n + "의").split(`{${k}}`).join(n);
  }
  for (const k of ["rvShop", "msCall", "job", "myShop", "age"]) x = x.split(`{${k}}`).join(P[k]);
  return x;
}

// ───────── 글 고르기 ─────────
const kindOk = (s, x) => { const k = arr(x.kind); return !k.length || k.includes(s.saga.rv.kind); };
const ageOk = (s, x) => { const a = arr(x.age); return !a.length || a.includes(s.saga.ms.age); };
const brOk = (s, strand, x) => { const b = arr(x.br); return !b.length || b.includes(s.saga[strand].br); };
// 글 고르는 차례(글 담당 12-08): 갈래가 맞는 것만 → 투잡 전용 → 라이벌 종류·스승 나이가 맞는 공통 → 그 밖 공통. 전용 글이 그 갈래를 안 덮으면 공통으로 넘어간다
function cands(s, strand, act, list) {
  const G = s.saga, L0 = (list || []).filter((x) => x && x.strand === strand && +x.act === act && (x.job == null || x.job === G.job));
  let L = L0.filter((x) => { if (!brOk(s, strand, x)) return false;
    if (strand === "R" && !kindOk(s, x)) return false;
    if (strand === "R" && x.rx && !arr(x.rx).includes(G.rv.rx)) return false; // 12-08 rx: 그 라이벌(rival.js 목록 id)일 때만(세차 반짝콜 글이 결 광택 판에 붙던 것)
    if (strand === "M") { if (!ageOk(s, x)) return false; if (act === 2 && x.need && x.need !== G.ms.need) return false; if (act === 5 && !(G.ms.age === "old" && G.M.br === "결별") && /funeral|장례|부고|빈소/.test(`${x.id || ""} ${x.title || ""}`)) return false; } // 장례는 70대 스승의 결별 갈래만(대표 결정 ②)
    return true; });
  if (strand === "M" && G.M.br === "혼자") { const so = L.filter((x) => arr(x.br).includes("혼자")); if (so.length) L = so; } // 12-08 혼자 크는 길은 투잡 전용보다 '혼자' 글이 먼저(전용 M6가 M6_alone을 가리던 것)
  const spec = L.filter((x) => x.job === G.job); if (spec.length) L = spec; // 투잡 전용이 먼저
  const kd = L.filter((x) => arr(strand === "R" ? x.kind : x.age).length); if (kd.length) L = kd; // 라이벌 종류·스승 나이 글이 먼저
  const brs = L.filter((x) => arr(x.br).length); if (brs.length) L = brs; // 갈래 글이 먼저
  return L;
}
// 교차 장면(cross.json): when = bday40(마흔 생일) · late40(늦깎이 시작, act 2 kind rookie) · farewell(스승의 은퇴식·장례에서 라이벌과). br = { R: [..]|null, M: [..]|null }
const WHEN = { X40: "bday40", X47: "farewell", L40: "late40" };
const X47_BR = ["계승", "독립", "결별"];
const FILL5 = { 곁: "계승", 거리: "독립", 늦은제자: "독립" }; // 5막 전에 갈래가 아직 열려 있으면 채운다(12-08 QA)
const V5C = { funeral: "saga_funeral", keys: "saga_keys", retire: "saga_retire" }; // solo(혼자)·young(젊은 스승)은 화보 없음
function crossCands(s, key) {
  const G = s.saga, w = WHEN[key];
  let L = (DATA().scenes || []).filter((x) => x && /^(X|C|cross)$/i.test(x.strand || "") && (x.when ? x.when === w : String(x.act) === key.slice(1)) && (x.job == null || x.job === G.job)
    && ["R", "M"].every((k) => { const b = x.br && typeof x.br === "object" && !Array.isArray(x.br) ? x.br[k] : null; return !b || !b.length || b.includes(G[k].br); })
    && kindOk(s, x) && ageOk(s, x));
  const spec = L.filter((x) => x.job === G.job); if (spec.length) L = spec;
  const kd = L.filter((x) => arr(x.kind).length || arr(x.age).length); if (kd.length) L = kd;
  return L;
}
export const brShow = (b) => ({ 늦은제자: "늦은 제자", 늦은만남: "늦은 만남" })[b] || b; // 12-08 결과 줄 띄어쓰기(갈래 이름은 자료 키라 붙여 씀)
function pickScene(s, key) {
  const G = s.saga, strand = key[0], act = +key.slice(1);
  if (key === "X47") { // 스승의 마지막 무대에서 라이벌과(12-08 QA): 스승이 있고 갈래가 계승·독립·결별이며 맞는 글이 있을 때만. 혼자·젊은 스승은 건너뜀
    if (!G.ms.id || !X47_BR.includes(G.M.br)) return null;
    const L = crossCands(s, key); if (L.length) return L[hn(`${s.seed}|sg|${key}`) % L.length];
    if (G.ms.age === "young" || (DATA().scenes || []).some((x) => x && x.when === "farewell")) return null; // 자료가 있는데 맞는 글이 없으면 띄우지 않는다
    return FB.find((x) => x.id === (G.M.v5 === "funeral" ? "X47f" : "X47")) || null; }
  if (strand === "X" || strand === "L") { const L = crossCands(s, key); const P = L.length ? L : key === "L40" ? [] : FB.filter((x) => x.id === (key === "X47" && G.M.v5 === "funeral" ? "X47f" : key)); return P[hn(`${s.seed}|sg|${key}`) % (P.length || 1)] || null; }
  let L = cands(s, strand, act, DATA().scenes); if (!L.length) L = cands(s, strand, act, FB);
  return L.length ? L[hn(`${s.seed}|sg|${key}|${G[strand].br || ""}`) % L.length] : null;
}
const WHO = (s, strand) => { const G = s.saga; const id = strand === "R" ? G.rv.id : strand === "M" ? G.ms.id : G.rv.id; return id && CHAR[id] ? id : null; };
const CINE = { R4: "saga_rainnight", R5: "saga_stage", M6: "saga_pupil", X47: null };
function cineOf(s, key, d) { let k = d.cg ? "saga_" + d.cg : d.cine || CINE[key]; if (key === "M5" || key === "X47") k = (d.cg ? "saga_" + d.cg : d.cine) || (key === "X47" && s.saga.M.v5 === "keys" ? "saga_retire" : V5C[s.saga.M.v5]); /* X47 은 은퇴 자리라 계승이어도 은퇴식 화보 */ return k && CG[k]?.length ? k : undefined; }
// 화보 고르기(그림 담당 12-08): saga_stage_2(검은 정장 남자 둘)는 라이벌과 내가 둘 다 남자일 때만 · saga_funeral_1·2(남녀 한 쌍)는 연인 라이벌 갈래에서만, 그 밖엔 funeral_3
function cineFiles(s, k) {
  const L = CG[k] || []; let F = L;
  if (k === "saga_stage") F = L.filter((f) => !/_2\./.test(f) || (CHAR[s.saga.rv.id]?.gender === "M" && s.me?.gender === "M"));
  if (k === "saga_funeral" && s.saga.R.br !== "연인") F = L.filter((f) => /_3\./.test(f));
  return F.length && F.length !== L.length ? F : null;
}
const capEff = (s, e) => { const o = { ...(e || {}) }; if (typeof o.cash === "number") { const cap = SG.cash * pi(s); o.cash = Math.max(-cap, Math.min(cap, Math.round(o.cash * pi(s)))); } return o; };
function mkScene(s, key, d) {
  const G = s.saga, strand = key[0], late40 = key === "R2" && G.late && Math.floor(s.age) === 40 && d.when !== "late40";
  // 무대에 세울 사람: 글에 나오는 사람(자리표)으로. 줄기 주인 → 신인 → 상대 줄기 사람 차례
  const has = (k) => String(d.text || "").includes("{" + k), idOk = (id) => (id && CHAR[id] ? id : null);
  const own = strand === "M" ? (has("ms") ? idOk(G.ms.id) : null) : has("rv") || strand === "R" ? idOk(G.rv.id) : null;
  const who = d.who && CHAR[d.who] ? d.who : own || (has("rk") ? idOk(G.rk?.id) : null) || (strand !== "M" && has("ms") ? idOk(G.ms.id) : null) || (strand === "M" && has("rv") ? idOk(G.rv.id) : null);
  const rk = (key === "R5" && G.rk?.id && G.rk.id !== G.rv.id) ? G.rk.id : null;
  const ch = (d.choices && d.choices.length ? d.choices : [{ t: "계속", eff: {}, text: "" }]).map((c) => {
    const o = { t: fill(s, c.t), eff: capEff(s, c.eff), text: fill(s, c.text), to: c.to, x: c.x, win: c.win, grade: c.grade, pupil: c.pupil };
    if (c.check) { let dc = +c.check.dc || 45; const stat = c.check.stat === "q" ? WORDS[G.job]?.q || "sense" : c.check.stat; if (key === "R5" && G.e45 === "R") dc -= 8; o.check = { stat, dc }; o.ok = { ...(c.ok || {}), text: fill(s, c.ok?.text), eff: capEff(s, c.ok?.eff) }; o.ng = { ...(c.ng || {}), text: fill(s, c.ng?.text), eff: capEff(s, c.ng?.eff) }; }
    return o; });
  const pre = late40 ? "마흔. 남들은 정리할 나이라는데, 이제야 내 이름이 동네에 붙기 시작했다.\n" : key === "R2" && !G.late && Math.floor(s.age) === 40 ? "마흔 번째 생일이 지난 주였다. " : ""; // 예전 저장 41세+ 합류는 붙이지 않음
  const sc = { kind: "event", tag: strand === "R" ? "라이벌" : strand === "M" ? "스승" : "인연", title: fill(s, d.title), text: pre + fill(s, d.text), bg: d.bg || (strand === "M" ? "cafe" : "street"),
    onChoose: "saga", pace: "keep", stem: "ppl", yrk: YR(s.t), sg: key, sgId: d.id || key, choices: ch };
  if (who) { sc.who = who; sc.expr = d.expr || (strand === "R" && /숙적/.test(G.R.br || "") ? "angry" : "smile"); }
  if (rk) sc.sgRk = rk;
  const cn = cineOf(s, key, d); if (cn) { sc.cine = cn; const F = cineFiles(s, cn); if (F) sc.cineF = F; }
  return sc;
}

// ───────── 달마다(core.js endMonth, 40대 달력 바로 앞) ─────────
export function month(s, notes, scenes) {
  if (!s || RD.isR1(s) || s.over || s.ended || !s.sj) return;
  const G = st(s); if (G.off) return;
  if (!G.S) {
    if (s.age < DK.from) return;
    if (G.dk == null) G.dk = dkScan(s);
    const sjOk = sjMonths(s) >= DK.minM;
    if (G.dk != null && s.age >= SG.s0 && sjOk && mainJob(s)) open(s, false);
    else if (s.age >= SG.late) { if (sjOk && mainJob(s)) open(s, true); else G.off = sjOk ? "nojob" : "few"; }
    if (!G.S) return;
  }
  if (G.rv?.id) { const q = s.rel?.[G.rv.id], lv = !!(q?.lover || q?.spouse);
    if (G.rv.kind !== "lover" && lv) G.rv.kind = "lover"; // 줄기 중간에 연인이 된 라이벌
    else if (G.rv.kind === "lover" && !lv) { G.rv.kind = G.rv.id === RIVAL_WHO[SENIOR_RIVAL[G.job]] ? "senior" : "face"; if (G.R.br === "연인") G.R.br = "거리"; } } // 헤어지거나 이혼하면 연인 갈래를 내린다(12-08 QA)
  if (s.cal === 12) return; // 연말 결산 달은 거른다
  const busy = (scenes || []).some((x) => x && (x.yrk || x.pace === "keep"));
  for (const [k, t] of Object.entries(G.pl || {}).sort((a, b) => a[1] - b[1])) {
    if (G.dn[k] != null || s.t < t) continue;
    if (!ready(s, k)) { if (s.t - t > 24) G.dn[k] = -1; continue; } // 앞 막이 아직이면 기다린다(두 해가 지나면 건너뜀)
    if (busy && s.t - t < SG.actLate) return; // 붐비는 달은 미룬다(최대 넉 달)
    const sc = actScene(s, k); G.dn[k] = s.t; if (sc) { scenes.push(sc); space(s, k); return; }
  }
}
// 막을 띄운 달 뒤로 남은 막을 2달 이상 간격으로 민다(붐벼 미뤄진 막 뒤에 몰리지 않게, 12-08 QA). X47 은 M5 다음 달
function space(s, k0) { const G = s.saga; let last = s.t; for (const k of Object.keys(G.pl || {}).filter((q) => G.dn[q] == null).sort((a, b) => G.pl[a] - G.pl[b])) { let t = Math.max(G.pl[k], last + (k === "X47" && k0 === "M5" && last === s.t ? 1 : 2)); if (t % 12 === 11) t++; G.pl[k] = t; last = t; } }
// 앞 막을 봤어야 다음 막(같은 줄기). 교차는 줄기가 열려 있으면
function ready(s, k) { const G = s.saga; if (k[0] === "X") return k === "X47" ? G.dn.M5 != null && G.dn.M5 >= 0 : true; const a = +k.slice(1); if (a <= 2) return true; if (!(G.dn[k[0] + "2"] >= 0)) return false; if (k === "M6") return G.dn.M5 != null; const prev = k[0] + (a - 1); return G.dn[prev] != null; }
function actScene(s, k) {
  const G = s.saga;
  if (k === "M5") {
    if (G.ms.id && G.M.br !== "혼자" && G.M.br !== "결별") G.M.br = FILL5[G.M.br] || (X47_BR.includes(G.M.br) ? G.M.br : "독립"); // 곁→계승 · 거리·늦은제자·빈칸→독립
    G.M.v5 = G.M.br === "결별" && G.ms.age === "old" ? "funeral" : G.M.br === "혼자" || !G.ms.id ? "solo" : G.ms.age === "young" ? "young" : G.M.br === "계승" ? "keys" : "retire"; // 장례는 70대 스승의 결별 갈래만(대표 결정 ②)
  }
  if (k === "R2" && G.late && Math.floor(s.age) === 40) { const d0 = pickScene(s, "L40"); if (d0) return mkScene(s, "R2", d0); } // 늦깎이 시작 장면(cross.json late40)
  if (k[0] === "M" && !G.ms.id && +k.slice(1) >= 3 && +k.slice(1) <= 5 && !["혼자", "늦은제자"].includes(G.M.br)) G.M.br = "혼자";
  const d = pickScene(s, k); if (!d) return null;
  const sc = mkScene(s, k, d);
  if (k === "M5" && G.M.v5 === "funeral") { markGone(s, G.ms.id); if (sc.who === G.ms.id) sc.expr = "sad"; }
  if (k === "M5" && G.ms.id && G.M.v5 !== "solo") { const pen = (e) => ({ ...(e || {}), item: "m_pen" }); for (const c of sc.choices || []) { if (c.check) { if (c.ok) c.ok.eff = pen(c.ok.eff); if (c.ng) c.ng.eff = pen(c.ng.eff); } else c.eff = pen(c.eff); } } // 12-14 스승과의 마지막 만남: 기념품 '스승의 만년필'(어느 선택지든) // 12-14 스승 별세: 이 달부터 지도·말 걸기·사건·까톡·편지에서 뺀다
  return sc;
}
// 12-14 떠난 사람 표시(s.rel[id].gone = 별세한 달). 관계 목록에는 남고, 새 대사는 안 나온다(core.isGone 이 읽는다)
export function markGone(s, id) { if (!id || !CHAR[id]) return; const q = ensureRel(s, id); if (q.gone == null) q.gone = s.t; q.helper = null; q.lover = false; }
// 조용한 달(그달 장면 0)에 낌새 한 줄 — core.js 가 40대 달력 뒤에 부른다
export function quiet(s, scenes) {
  const G = s?.saga; if (!G || !G.S || G.off || s.over || s.ended || s.cal === 12 || (scenes || []).length) return;
  if (s.t - (G.hA ?? -99) < SG.hintGap) return; /* 12-21 두 줄기 합쳐 간격 */
  for (const strand of ["R", "M"]) {
    if (strand === "M" && G.ms?.id && s.rel?.[G.ms.id]?.gone != null) continue; // 12-14 떠난 스승의 '소식' 낌새는 없다
    const nx = nextKey(s, strand); if (!nx) continue; const tN = G.pl[nx], last = lastT(s, strand); if (last == null) continue;
    const due = G.ht[strand] ?? last + SG.hintGap; if (s.t < due || tN - s.t < 3) continue;
    const before = +nx.slice(1), hu = (G.hu = G.hu || []), L = hintsFor(s, strand, before, hu);
    G.ht[strand] = s.t + SG.hintGap; if (!L.length) continue;
    const t = L[hn(`${s.seed}|sgh|${strand}${before}|${hu.length}`) % L.length]; hu.push(hn(t) % 1e6); G.hn[strand + before] = (G.hn[strand + before] || 0) + 1;
    G.hA = s.t; scenes.push({ kind: "story", tag: strand === "R" ? "라이벌" : "스승", title: strand === "R" ? `${s.saga.rv.n}의 소식` : `${s.saga.ms.id ? s.saga.ms.n + "의 소식" : "혼자 크는 길"}`, text: fill(s, t), onChoose: "saga_h", pace: "soft", stem: "ppl", sg: "h" + strand + before, choices: [{ t: "계속", eff: {}, text: "" }] });
    return;
  }
}
const nextKey = (s, strand) => { const G = s.saga; return Object.keys(G.pl || {}).filter((k) => k[0] === strand && G.dn[k] == null).sort((a, b) => G.pl[a] - G.pl[b])[0] || null; };
const lastT = (s, strand) => { const G = s.saga; const L = Object.keys(G.dn).filter((k) => k[0] === strand && G.dn[k] >= 0).map((k) => G.dn[k]); return L.length ? Math.max(...L) : null; };
function hintsFor(s, strand, before, hu = []) { // 12-08 전용 낌새를 먼저 쓰고, 다 쓰면 공통 낌새로(전용이 공통을 다 가리던 것)
  const G = s.saga, cur = G[strand].br, ok = (x) => x && x.strand === strand && (x.before == null || +x.before === before) && (!arr(x.br).length || arr(x.br).includes(cur)) && (x.job == null || x.job === G.job) && (strand !== "R" || kindOk(s, x)) && (strand !== "R" || !x.rx || arr(x.rx).includes(G.rv.rx)) && (strand !== "M" || ageOk(s, x));
  const nu = (x) => x && x.t && !hu.includes(hn(x.t) % 1e6);
  let L = (DATA().hints || []).filter(ok).filter(nu); const spec = L.filter((x) => x.job === G.job); if (spec.length) L = spec;
  if (!L.length) L = FBH.filter(ok).filter(nu);
  return L.map((x) => x.t);
}

// 12-16 손님 장면(engine/jobs/club_guest.js): 중심 줄기가 파티룸인 판에서 취미 모임 전용 글을 빌려 쓴다. G = 줄기와 같은 꼴의 모임 쪽 기록(s.club.gs). 이 판의 줄기(s.saga)는 읽지도 바꾸지도 않는다. 전용 글(job = G.job)이 없으면 null
export function guestScene(s, G, key, edit) {
  const v = { ...s, saga: G }, L = cands(v, key[0], +key.slice(1), (DATA().scenes || []).filter((x) => x && x.job === G.job)); if (!L.length) return null;
  const d = L[hn(`${s.seed}|sgg|${key}|${G[key[0]].br || ""}`) % L.length]; return mkScene(v, key, edit ? edit(d) || d : d);
}
// ───────── 고르기 ─────────
export function pickOf(sc, i, okv) { const ch = sc?.choices?.[i]; if (!ch) return {}; const r = ch.check ? (okv ? ch.ok : ch.ng) || {} : ch, x = r.x ?? ch.x; return { to: r.to ?? ch.to, x, win: x?.win !== undefined ? x.win : r.win ?? ch.win, ok: ch.check ? !!okv : null, grade: ch.grade, pupil: !!(ch.pupil || r.pupil) }; }
function applyX(s, strand, X, out) {
  if (!X) return; const G = s.saga;
  if (X.rel && strand !== "M") { const rx = (s.rv?.list || []).find((q) => q.id === G.rv.rx && q.job === G.job); if (rx) rx.rel = Math.max(-100, Math.min(100, (rx.rel || 0) + X.rel)); if (G.rv.id && CHAR[G.rv.id]) { const q = ensureRel(s, G.rv.id); q.aff = Math.max(0, Math.min(100, (q.aff || 0) + Math.round(X.rel / 2))); } out.push(`${jo(G.rv.n, "과", "와")}의 사이 ${X.rel > 0 ? "+" : "−"}${Math.abs(X.rel)}`); }
  if (X.maff && G.ms.id && CHAR[G.ms.id]) { const q = ensureRel(s, G.ms.id); q.aff = Math.max(0, Math.min(100, (q.aff || 0) + X.maff)); out.push(`${G.ms.n} 호감 ${X.maff > 0 ? "+" : "−"}${Math.abs(X.maff)}`); }
  if (X.demand && G.job) { const v = Math.max(-5, Math.min(5, +X.demand)) / 100; if (!s.rv) s.rv = { since: {}, ema: {}, cap: {}, lastT: {}, evT: -99, seen: {}, mod: {}, hit: {}, list: [] }; s.rv.mod = s.rv.mod || {}; (s.rv.mod[G.job] = (s.rv.mod[G.job] || []).filter((m) => m.until > s.t)).push({ v, until: s.t + 12 }); out.push(`${JN(G.job)} 손님 ${v > 0 ? "+" : "−"}${Math.round(Math.abs(v) * 100)}% (12달)`); }
  if (X.bdr) { const rx = (s.rv?.list || []).find((q) => q.id === G.rv.rx && q.job === G.job); if (rx) { rx.fr = true; rx.rel = Math.max(rx.rel || 0, 30); } }
}
export const SAGA_CHOOSE = {
  saga: (s, r, i, okv, sc) => {
    const G = s.saga; if (!G || !sc?.sg) return [];
    const key = sc.sg, strand = key[0], act = +key.slice(1), P = pickOf(sc, i, okv), out = [];
    const toO = P.to && typeof P.to === "object" ? P.to : null; // 교차 장면의 to = { R: 갈래, M: 갈래 }
    if (toO) for (const k of ["R", "M"]) if (toO[k]) { G[k].br = toO[k]; out.push(`${k === "R" ? G.rv.n : G.ms.n || "나"} · ${brShow(toO[k])}`); }
    if (strand === "R" || strand === "M") {
      const S2 = G[strand]; if (P.to && !toO) S2.br = P.to; S2.a = Math.max(S2.a || 1, act);
      if (act === 2 && !S2.br) S2.br = strand === "R" ? "거리" : G.ms.need === "mentor" ? "거리" : G.ms.need === "late" && i === 0 ? "늦은제자" : "혼자"; // to 가 없는 2막: 갈래를 채운다
      if (strand === "M" && act === 2 && S2.br === "늦은제자" && G.ms.pp && G.ms.id && CHAR[G.ms.id]) { const q = ensureRel(s, G.ms.id); if (!q.master) { q.master = true; q.masterT = s.t; } } // 12-08 3차: people.json 스승은 늦은 제자가 되면 도감에 '스승'으로
      if (strand === "R" && act === 5) S2.win = P.win !== undefined && P.win !== null ? P.win : P.ok != null ? P.ok : i === 0; // true · false · "co"(함께)
      if (strand === "M" && act === 6) { if (P.pupil) S2.pupil = true; if (P.grade) S2.grade = P.grade; }
      S2.h.push({ a: act, t: sc.title, br: S2.br || null, at: s.t });
      applyX(s, strand, P.x, out);
      if (P.to && !toO) out.push(`${strand === "R" ? G.rv.n : G.ms.n || "나"} · ${brShow(P.to)}`);
      if (strand === "M" && act === 6 && P.pupil) out.push("첫 제자가 생겼다");
    } else { (G.xh = G.xh || []).push({ k: key, t: sc.title, at: s.t }); applyX(s, "X", P.x, out); }
    return out;
  },
  saga_h: () => [],
  saga_45: (s, r, i, okv, sc) => { const G = s.saga; if (!G) return []; const k = sc.choices?.[i]?.k || "none"; G.e45 = k; if (k === "M" && G.M.br === "결별" && G.ms.id) G.M.br = "독립"; else if (k === "M" && G.ms.id && G.M.br !== "혼자") G.M.br = "계승"; /* 결별이면 화해(독립)로 */ return [k === "R" ? `마지막 5년: ${jo(G.rv.n, "과", "와")}의 마지막 승부` : k === "M" ? (G.ms.id && G.M.br === "독립" && sc.choices?.[i]?.mend ? `마지막 5년: ${jo(G.ms.n, "과", "와")} 다시 이야기해 본다` : G.ms.id && G.M.br !== "혼자" ? `마지막 5년: ${G.ms.n}의 자리를 이어받는다` : "마지막 5년: 내 일을 물려줄 사람을 찾는다") : "마지막 5년: 흘러가는 대로"]; },
};

// ───────── 45세 B 장면 바로 뒤: 줄기 결말 방향(core.js SCENE_FN.g45 가 부른다) ─────────
export function after45(s) {
  const G = s?.saga; if (!G || !G.S || G.off || G.q45 != null || !(G.dn?.R2 >= 0)) return; G.q45 = s.t; // 줄기 2막을 아직 안 본 판(예전 저장 45세+ 합류)은 묻지 않는다
  const P = V(s), ch = [];
  ch.push({ t: `${jo(P.rv[0], "과", "와")} 마지막 승부를 본다`, k: "R", eff: { mental: 2 }, text: fill(s, `{나}"{age}세에 이걸 또 하네." 웃음이 났다. {rv}"마지막으로 한 번만 붙어 봐요. 이번엔 끝까지."`) });
  if (G.ms.id && G.M.br === "결별") ch.push({ t: `늦기 전에 ${P.ms[0]}에게 먼저 연락해 본다`, k: "M", mend: true, eff: { mental: 2 }, text: fill(s, `몇 년 만에 {ms}의 번호를 눌렀다. 신호가 세 번 가고 목소리가 들렸다. 사과는 못 했다. 대신 {나}"요즘 어떻게 지내세요"라고 물었다. 그걸로 시작이었다.`) });
  else if (G.ms.id && G.M.br !== "혼자") ch.push({ t: `${P.ms[0]}의 자리를 이어받는 5년으로`, k: "M", eff: { mental: 2 }, text: fill(s, `{ms}에게 전화를 걸었다. {나}"{msCall}, 장부 보는 법부터 다시 배울게요." 수화기 너머로 웃음소리가 들렸다.`) });
  else ch.push({ t: "내 일을 물려줄 사람을 찾는 5년으로", k: "M", eff: { mental: 2 }, text: fill(s, "혼자 배운 것들을 노트에 옮겨 적기 시작했다. 언젠가 누군가는 읽을 것이다.") });
  ch.push({ t: "누구와 끝낼지는 정하지 않는다", k: "none", eff: {}, text: "목표 하나면 충분하다. 나머지는 그때 가서." });
  s.sceneQ = s.sceneQ || []; s.sceneQ.unshift({ kind: "event", tag: "인연", title: "마지막 5년, 누구와 끝낼까", text: fill(s, `목표를 정하고 나니 두 사람이 떠올랐다. 십 년 가까이 {job} 판에서 부딪친 {rv}, 그리고 ${G.ms.id && G.M.br !== "혼자" ? "처음 길을 알려 준 {ms}" : "스승 없이 버틴 내 지난 시간"}.`), who: WHO(s, "R") || undefined, expr: "smile", onChoose: "saga_45", pace: "keep", stem: "ppl", yrk: YR(s.t), sg: "45", choices: ch });
}

// ───────── 화면용 ─────────
export function info(s) {
  const G = s?.saga; if (!G || !G.S || G.off) return null;
  const nR = nextKey(s, "R"), nM = nextKey(s, "M"), nx = [nR, nM].filter(Boolean).sort((a, b) => G.pl[a] - G.pl[b])[0] || null;
  const actN = (strand, a) => (a >= 2 ? ACT_N[strand][a] : "1막");
  return { job: G.job, jn: JN(G.job), S: G.ja || G.S, late: !!G.late,
    R: { n: G.rv.n, id: G.rv.id, kind: KIND_N[G.rv.kind] || "", a: G.R.a, an: actN("R", G.R.a), br: G.R.br || "" },
    M: { n: G.ms.id ? G.ms.n : "스승 없는 길", id: G.ms.id, a: G.M.a, an: G.M.a === 2 && !G.ms.met && G.ms.id ? "늦은 만남" : actN("M", G.M.a), br: G.M.br || "" },
    next: nx ? { k: nx, n: nx[0] === "X" ? (nx === "X40" ? "마흔 생일" : "스승의 마지막 무대에서 마주침") : ACT_N[nx[0]][+nx.slice(1)], age: Math.floor(ageAt(s, G.pl[nx])), who: nx[0] === "M" ? (G.ms.id ? G.ms.n : "") : G.rv.n } : null,
    past: [...G.R.h.map((x) => ({ s: "R", ...x })), ...G.M.h.map((x) => ({ s: "M", ...x })), ...(G.xh || []).map((x) => ({ s: "X", ...x }))].sort((a, b) => a.at - b.at).map((x) => ({ s: x.s, t: x.t, age: Math.floor(ageAt(s, x.at)), br: x.br || "" })),
    e45: G.e45 || null };
}
// 50세 엔딩 한 줄씩
// 엔딩 고르는 차례(글 담당 12-08): 라이벌 = ① 종류(kind)가 맞는 것 ② 갈래·승부(win)가 맞는 것 ③ 갈래 없고 win "co" 인 것. 5막 전이면 win null.
//   스승 = 갈래 · 첫 제자(pupil) · 나이(age)가 맞는 것. 교차 '내 사람들'(strand X, br {R,M}) 한 줄을 셋째로.
export function endLines(s) {
  const G = s?.saga; if (!G || !G.S || G.off) return [];
  const out = [], E = DATA().ends || [], pick = (L, k) => L[hn(`${s.seed}|sge|${k}`) % L.length];
  const spec = (L, f) => { const x = L.filter(f); return x.length ? x : L; };
  if ((G.R.a || 1) >= 2) {
    const W = (G.R.a || 1) >= 5 ? (G.R.win ?? null) : null, br = G.R.br;
    const by = (src) => { let L = spec(src.filter((x) => x && x.strand === "R" && kindOk(s, x)), (x) => arr(x.kind).length); const A = L.filter((x) => (!arr(x.br).length || arr(x.br).includes(br)) && (x.win === undefined ? true : x.win === W)); if (A.length) return spec(A, (x) => arr(x.br).length); return L.filter((x) => !arr(x.br).length && x.win === "co" && W !== null); };
    let L = by(E); if (!L.length) L = by(FBE.map((x) => ({ ...x, win: x.win === undefined ? undefined : x.win }))); if (!L.length) L = FBE.filter((x) => x.strand === "R" && !arr(x.br).length);
    if (L.length) out.push({ s: "R", t: fill(s, pick(L, "R").t), who: G.rv.id });
  }
  if ((G.M.a || 1) >= 2) {
    const br = G.M.br, pu = !!G.M.pupil, by = (src) => spec(src.filter((x) => x && x.strand === "M" && (!arr(x.br).length || arr(x.br).includes(br)) && (x.pupil == null || !!x.pupil === pu) && ageOk(s, x)), (x) => arr(x.age).length);
    let L = by(E); if (!L.length) L = by(FBE);
    if (L.length) out.push({ s: "M", t: fill(s, pick(L, "M").t), who: G.ms.id });
  }
  { const L = E.filter((x) => x && /^(X|C|cross)$/i.test(x.strand || "") && ["R", "M"].every((k) => { const b = x.br && typeof x.br === "object" && !Array.isArray(x.br) ? x.br[k] : null; return !b || !b.length || b.includes(G[k].br); }) && (x.pupil == null || !!x.pupil === !!G.M.pupil));
    const L2 = spec(L, (x) => x.br && (arr(x.br.R).length || arr(x.br.M).length)); if (L2.length && (G.R.a || 1) >= 2) out.push({ s: "X", t: fill(s, pick(L2, "X").t), who: null }); }
  return out;
}
// 봇: 고르는 갈래가 고르게 퍼지게(판 씨앗 해시)
export function botPick(s, sc) { const n = sc?.choices?.length || 1; if (sc?.onChoose === "saga_45") { const k = hn(`${s.seed}|sgb45`) % 3; return Math.min(n - 1, k); } return hn(`${s.seed}|sgb|${sc?.sg}`) % n; }

// ───────── 시험 주소(ui.js #auto18-saga_<열쇠>[_갈래][_종류]) ─────────
// 열쇠: R2~R5 · M2~M6 · X40 · X47 · 45(결말 방향) · card(카드만) · end(엔딩 줄) · late(늦깎이 시작) · open(그 나이에 열기)
// 갈래(BR_CODE): suk ally far buy co back lover side late solo heir indep brk · 종류: face senior rookie lover / old mid young / unmet(스승 못 만남, 늦은 만남 기회) · none(기회도 없음) · fun(장례) · pupil(첫 제자, end) · lose·co(5막 결과, end)
export function demo(s, code) {
  const p = String(code || "").split("_"), key = p[0], br = p.slice(1).map((x) => BR_CODE[x]).find(Boolean) || null, kind = p.find((x) => KIND_N[x]), age = p.find((x) => /^(old|mid|young)$/.test(x));
  const job = (s.sj?.active || []).filter((j) => D.SIDEJOBS[j]).slice(-1)[0] || mainJob(s) || "cs"; delete s.saga; const G = st(s); // 12-08 시험 주소의 투잡(#auto18-<키>)은 맨 뒤에 켜진다 — 이익 큰 투잡이 아니라 그걸 쓴다
  const A = /^[RM]\d$/.test(key) ? ({ 2: 36, 3: 40, 4: 43, 5: 47, 6: 48 })[+key[1]] : key === "X40" ? 40 : key === "X47" ? 47 : key === "45" ? 45 : key === "late" ? 40 : 46;
  const yt = Math.max(s.t, tOfAge(s, A, 2)); s.year = (s.year || 0) + Math.floor(Math.max(0, yt - s.t) / 12); s.t = yt; s.age = ageAt(s, s.t); s.cal = (s.t % 12) + 1;
  G.S = key === "late" ? 40 : 36; G.t0 = tOfAge(s, G.S, 1); G.late = key === "late" || kind === "rookie" && key === "R2"; G.job = job;
  G.rv = pickRival(s, job, G.late); if (kind && kind !== G.rv.kind) { if (kind === "rookie") G.rv = { ...rookieOf(s, job), kind: "rookie", rx: null }; else G.rv.kind = kind; }
  G.ms = pickMentor(s, job); if (age) G.ms.age = age; if (p.includes("unmet")) { G.ms.met = false; G.ms.need = p.includes("none") ? "none" : "late"; } else if (p.includes("none")) { G.ms.met = false; G.ms.need = "none"; } else if (G.ms.id && !G.ms.pp) { G.ms.met = true; G.ms.need = "mentor"; } /* 12-08 3차: people.json 스승(취미 모임)은 늘 늦은 만남 */
  G.rk = rookieOf(s, job); G.R = { a: 1, br: G.rv.kind === "lover" ? "연인" : null, h: [] }; G.M = { a: 1, br: null, h: [] };
  for (const id of [G.rv.id, G.rk.id]) if (id && CHAR[id]) { if (!s.cast.includes(id)) s.cast.push(id); ensureRel(s, id).rival = true; }
  const S = s.saga; plan(s);
  const a = /^[RM]\d$/.test(key) ? +key[1] : 6;
  for (const strand of ["R", "M"]) { const S2 = S[strand]; const upto = key[0] === strand ? a - 1 : key[0] === "X" || key === "45" || key === "card" || key === "end" ? 4 : Math.min(a - 1, 4); for (let k = 2; k <= upto; k++) { S2.h.push({ a: k, t: ACT_N[strand][k], br: null, at: s.t - (upto - k + 1) * 6 }); S.dn[strand + k] = s.t - (upto - k + 1) * 6; } S2.a = Math.max(1, upto); if (br && (key[0] === strand || (key[0] !== "R" && key[0] !== "M"))) { if ((strand === "R") === ["숙적", "동맹", "거리", "인수", "동업", "재기", "연인"].includes(br)) S2.br = br; } else if (upto >= 2 && !S2.br) S2.br = strand === "R" ? "거리" : S.ms.id ? "곁" : "혼자"; }
  if (p.includes("fun")) { S.ms.age = "old"; S.M.br = "결별"; }
  if (key === "end") { S.R.a = 5; S.R.win = p.includes("co") ? "co" : !p.includes("lose"); S.M.a = 6; if (p.includes("pupil")) S.M.pupil = true; return null; }
  if (key === "card") return null;
  if (key === "45") { S.q45 = null; after45(s); return s.sceneQ.shift(); }
  if (key === "late" || key === "open") { S.dn = {}; S.R.h = []; S.M.h = []; S.R.a = 1; S.M.a = 1; return actScene(s, "R2"); }
  if (key === "X47") { S.dn.M5 = s.t - 1; if (!p.includes("fun") && S.ms.id && !X47_BR.includes(S.M.br) && !p.includes("solo")) S.M.br = "독립"; S.M.v5 = p.includes("fun") ? "funeral" : S.M.br === "혼자" ? "solo" : S.ms.age === "young" ? "young" : S.M.br === "계승" ? "keys" : "retire"; if (S.M.v5 === "funeral") markGone(s, S.ms.id); } // 12-14 시험 길도 별세 표시
  return actScene(s, key);
}

// ───────── 기본 글(자료가 비었을 때만) ─────────
const C = (t, text, to, eff, x) => ({ t, text, ...(to ? { to } : {}), eff: eff || {}, ...(x ? { x } : {}) });
const FB = [
  { id: "R2_fb", strand: "R", act: 2, title: "정면 승부", text: `{rvShop} 앞에 '오픈 기념 반값' 현수막이 걸렸다. 같은 날 {rv이} {myShop}에 들렀다. {rv}"이 동네, 둘이 먹기엔 좁지 않아요?"`,
    choices: [C("정면으로 받아친다 — 같은 값으로 붙는다", `그날 밤 가격표를 새로 뽑았다. 이제 물러설 곳은 없다.`, "숙적", { mental: -2 }, { rel: -5 }), C("손님을 나눠 갖자고 제안한다", `{rv이} 잠시 말이 없다가 손을 내밀었다. "주말은 제가, 평일은 그쪽이 가져가죠."`, "동맹", { mental: 2 }, { rel: 6 }), C("신경 끄고 내 손님만 본다", `현수막은 한 달 뒤에 내려갔다. 내 단골 몇은 그대로 남았다.`, "거리", {})] },
  { id: "R2_lv", strand: "R", act: 2, kind: ["lover"], br: ["연인"], title: "집안 승부", text: `저녁상 앞에서 {rv이} 휴대폰을 내밀었다. 이번 달 매출표다. {rv}"내가 이겼어. 설거지는 그쪽."`,
    choices: [C("다음 달은 내가 이긴다고 받아친다", `둘이 웃다가 진지해졌다. 다음 달 매출표는 냉장고에 붙이기로 했다.`, "연인", { mental: 3 }, { rel: 4 }), C("숫자 말고 같이 볼 것을 찾자고 한다", `그날은 장부 대신 다음 여름 계획을 짰다.`, "연인", { family: 3 })] },
  { id: "R3_fb", strand: "R", act: 3, title: "엇갈림", text: `업계 모임에서 {rv을} 오랜만에 봤다. 명함이 바뀌어 있다. {rv}"요즘은 {rvShop}보다 다른 일이 더 바빠요." 눈 밑이 어둡다.`,
    choices: [C("술 한잔하자고 붙잡는다", `{rv이} 망설이다 따라왔다. 그날 처음으로 서로 망한 얘기를 했다.`, null, { mental: 2 }, { rel: 5 }), C("인사만 하고 지나친다", `등 뒤에서 {rv이} 누군가와 크게 웃었다. 괜히 신경이 쓰였다.`, null, {})] },
  { id: "R4_fb", strand: "R", act: 4, title: "비 오는 밤의 손님", text: `비 오는 밤, 문 닫을 무렵 {rv이} 찾아왔다. 우산도 없이. {rv}"가게, 정리하려고요. 그 전에… 한번은 얘기하고 싶었어요."`,
    choices: [C("손님과 장부를 넘겨받겠다고 한다", `{나}"제값은 쳐 드릴게요." {rv이} 고개를 끄덕였다. 젖은 장부가 탁자 위에 놓였다.`, "인수", { cash: -150 }, { demand: 4 }), C("같이 해 보자고 한다", `{나}"반반이요. 대신 싸우는 건 이제 손님 앞에서 말고." {rv이} 처음으로 크게 웃었다.`, "동업", { mental: 3 }, { rel: 10, bdr: true }), C("다시 일어나라고 등을 떠민다", `{나}"그쪽이 없으면 재미없어요." {rv이} 우산 하나를 빌려 갔다. 돌려받는 데 일 년이 걸렸다.`, "재기", { mental: 2 }, { rel: 6 })] },
  { id: "R5_fb", strand: "R", act: 5, title: "마지막 승부", text: `업계 행사 무대. 올해의 가게 투표 결선에 두 가게가 올랐다. {myShop}, 그리고 {rvShop}. 객석 맨 앞에 {rk이} 앉아 있다. 스무 살은 어려 보이는 얼굴이 웃는다. {rk}"두 분 다 이길 생각으로 왔어요, 저."`,
    choices: [{ t: "십 년 치 장부로 정면 승부한다", check: { stat: "talk", dc: 55 }, ok: { text: `마이크를 내려놓자 박수가 길게 이어졌다. {rv이} 무대 뒤에서 먼저 손을 내밀었다.`, eff: { mental: 6 }, win: true }, ng: { text: `결과는 {rv}의 이름이었다. 이상하게 분하지 않았다. {rv}"다음엔 그쪽이에요. 진짜로."`, eff: { mental: 2 } } },
      C("신인에게 무대를 넘겨 주자고 {rv}에게 말한다", `둘이 동시에 마이크를 내려놓았다. 객석의 신인이 놀란 얼굴로 일어났다.`, null, { mental: 4 }, { rel: 8 })] },
  { id: "R5_rk", strand: "R", act: 5, kind: ["rookie"], title: "마지막 승부", text: `업계 행사 무대. 올해의 가게 투표 결선에 두 가게가 올랐다. {myShop}, 그리고 {rvShop}. 무대 옆에서 {rk이} 웃으며 손을 흔든다. {rk}"선배님, 오늘은 안 봐드려요. 그동안 배운 거 다 쓸 거예요."`,
    choices: [{ t: "십 년 치 장부로 정면 승부한다", check: { stat: "talk", dc: 55 }, ok: { text: `박수가 길게 이어졌다. {rk이} 먼저 다가와 고개를 숙였다. {rk}"역시요. 다음엔 진짜 이길게요."`, eff: { mental: 6 }, win: true }, ng: { text: `결과는 {rk}의 이름이었다. 무대에서 내려오는 {rk이} 나를 보고 울먹였다. 이상하게 뿌듯했다.`, eff: { mental: 3 } } },
      C("결과보다 {rk}의 발표를 끝까지 들어 준다", `{rk}의 마지막 장표에 내 가게 사진이 있었다. '제가 이 일을 시작한 이유.'`, null, { mental: 5 }, { rel: 8 })] },
  { id: "M2_fb", strand: "M", act: 2, need: "mentor", title: "스승의 부탁", text: `오랜만에 {ms}에게서 연락이 왔다. {ms}"요즘 손이 모자라요. 한 달에 두 번, 내 손님 좀 봐 줄 수 있어요?"`,
    choices: [C("시간을 쪼개서라도 돕는다", `{ms}의 손님 장부는 생각보다 두꺼웠다. 배우는 게 더 많았다.`, "곁", { ap: -1, mental: 2 }, { maff: 8 }), C("지금은 내 것만으로 벅차다고 말한다", `{ms}"그럼요. 그게 맞아요." 목소리가 조금 쓸쓸했다.`, "거리", {}, { maff: -3 })] },
  { id: "M2_late", strand: "M", act: 2, need: "late", title: "늦은 만남", text: `업계 강연 뒤풀이 자리. 옆자리의 {ms이} 내 명함을 오래 봤다. {ms}"이 나이에 {job} 일을 이만큼 키운 사람은 드물어요. 혼자 했어요?"`,
    choices: [C("늦었지만 배우고 싶다고 청한다", `{ms이} 웃었다. "늦은 제자가 제일 무섭죠. 다음 주 화요일에 와요."`, "늦은제자", { mental: 3 }, { maff: 10 }), C("혼자 온 길을 계속 가겠다고 한다", `{ms}"그것도 길이에요. 대신 나중에 누가 물으면 잘 알려 줘요."`, "혼자", { mental: 1 })] },
  { id: "M2_solo", strand: "M", act: 2, need: "none", title: "혼자 크는 길", text: `{job} 일을 시작한 지 여러 해. 물어볼 사람 하나 없이 여기까지 왔다. 오늘도 검색창에 질문을 치다가 문득, 이 질문의 답을 아는 사람이 나라는 걸 알았다.`,
    choices: [C("내 방식을 노트에 적기 시작한다", `첫 장에 '틀렸던 것들'이라고 썼다. 금방 열 장이 찼다.`, "혼자", { mental: 2 })] },
  { id: "M3_fb", strand: "M", act: 3, title: "독립 시험", text: `{ms이} 내 가게를 처음으로 직접 보러 왔다. 한참을 둘러보더니 말했다. {ms}"이제 내 방식이 아니네요. 좋은 뜻이에요."`,
    choices: [C("{msCall} 방식을 이어 가겠다고 한다", `{ms이} 장부 한 권을 내밀었다. "그럼 이것도 가져가요."`, "계승", { mental: 2 }, { maff: 6 }), C("내 방식으로 가겠다고 한다", `{ms이} 고개를 끄덕였다. "그래야죠. 그게 독립이에요."`, "독립", { mental: 3 }, { maff: 2 }), C("요즘 {msCall} 방식은 낡았다고 말해 버린다", `{ms이} 아무 말 없이 일어섰다. 문 닫히는 소리가 오래 남았다.`, "결별", { mental: -3 }, { maff: -12 })] },
  { id: "M3_solo", strand: "M", act: 3, br: ["혼자"], title: "첫 질문", text: `{rk이} 메시지를 보냈다. {rk}"선배님, 하나만 여쭤봐도 될까요?" 혼자 십 년을 버틴 내게, 처음으로 질문이 왔다.`,
    choices: [C("길게 답장한다", `답장을 쓰는 데 한 시간이 걸렸다. 쓰고 나니 내가 뭘 아는지 보였다.`, "혼자", { mental: 3 }), C("짧게, 직접 부딪쳐 보라고만 한다", `{rk}"감사합니다!" 그 뒤로 연락이 없다. 잘하고 있겠지.`, "혼자", {})] },
  { id: "M4_fb", strand: "M", act: 4, title: "스승의 고비", text: `{ms}의 가게 불이 몇 주째 꺼져 있다. 수소문 끝에 들은 소식은 짧았다. '요즘 많이 힘드시대.'`,
    choices: [C("찾아가서 가게 일을 거든다", `{ms}"…왜 왔어요." 그러면서도 앞치마를 하나 더 꺼냈다.`, null, { ap: -1, mental: 1 }, { maff: 8 }), C("멀리서 손님 몇을 보내 드린다", `며칠 뒤 짧은 문자가 왔다. '고마워요. 티 나요.'`, null, { cash: -50 }, { maff: 4 })] },
  { id: "M4_solo", strand: "M", act: 4, br: ["혼자"], title: "혼자의 고비", text: `처음으로 크게 꺾였다. 물어볼 사람이 없다는 게 이렇게 무거운 줄 몰랐다. 노트를 펼치니 예전에 적어 둔 한 줄이 보였다. '버티는 것도 실력이다.'`,
    choices: [C("노트를 믿고 버틴다", `석 달 뒤, 숫자가 돌아왔다. 노트에 한 줄을 더 적었다.`, "혼자", { mental: 3 })] },
  { id: "M5_ret", strand: "M", act: 5, title: "은퇴식", text: `{ms}의 은퇴식. 작은 식당에 옛 손님과 제자들이 모였다. {ms}"다들 나보다 잘하니까, 이제 나는 구경만 할게요."`,
    choices: [C("건배사를 맡는다", `{나}"{msCall} 덕분에 여기까지 왔습니다." 잔이 부딪쳤다. {ms이} 처음으로 울었다.`, null, { mental: 5 }, { maff: 6 }), C("뒷자리에서 조용히 박수만 친다", `{ms이} 멀리서 나를 보고 고개를 끄덕였다. 그거면 충분했다.`, null, { mental: 3 })] },
  { id: "M5_keys", strand: "M", act: 5, title: "열쇠와 장부", text: `{ms이} 열쇠 꾸러미와 낡은 장부를 탁자에 올렸다. {ms}"이제 이건 그쪽 거예요. 손님들한텐 내가 말해 뒀어요."`,
    choices: [C("두 손으로 받는다", `장부 첫 장에 {ms}의 글씨로 적혀 있었다. '손님 이름을 먼저 외울 것.'`, null, { mental: 6 }, { maff: 8, demand: 3 })] },
  { id: "M5_fun", strand: "M", act: 5, age: ["old"], title: "부고 문자", text: `모르는 번호로 문자가 왔다. '{ms} 님께서 영면하셨기에 알려 드립니다.' 한참 휴대폰을 내려놓지 못했다. 마지막으로 본 게 언제였더라.`,
    choices: [C("검은 옷을 꺼내 빈소로 간다", `영정 사진 속 {ms이} 웃고 있다. 방명록에 이름을 쓰다 손이 멈췄다.`, null, { mental: -2 }, { maff: 5 }), C("그날 밤 가게 문을 조금 일찍 닫는다", `불 꺼진 가게에서 {ms}에게 배운 첫 일을 다시 해 봤다. 손이 기억하고 있었다.`, null, { mental: 1 })] },
  { id: "M5_solo", strand: "M", act: 5, br: ["혼자"], title: "혼자 만든 이름", text: `업계 잡지에서 연락이 왔다. '스승 없이 {job} 일을 일군 사람' 인터뷰. 기자가 물었다. {지문}"누구한테 배우셨어요?" 잠시 생각하다 답했다.`,
    choices: [C(`"손님들이요."`, `기사 제목이 그 말이 됐다. 단골들이 기사를 캡처해 보냈다.`, "혼자", { mental: 5 }), C(`"실수들이요."`, `기자가 웃었다. 그 말이 기사 맨 끝에 실렸다.`, "혼자", { mental: 4 })] },
  { id: "M6_fb", strand: "M", act: 6, title: "내가 스승이 된다", text: `{rk이} 찾아왔다. 손에 질문이 빼곡한 노트를 들고. {rk}"선배님, 저 좀 가르쳐 주세요. 진지하게요."`,
    choices: [C("첫 수업은 내일 아침이라고 말한다", `그날 밤 내 노트를 처음부터 다시 읽었다. ${"{ms}"}에게 배운 것, 혼자 배운 것이 섞여 있었다.`, null, { mental: 6 }), C("스스로 해 보고 오라고 돌려보낸다", `{rk이} 석 달 뒤 다시 왔다. 노트가 두 배로 두꺼워져 있었다. 이번엔 받아 줬다.`, null, { mental: 4 })] },
  { id: "M6_solo", strand: "M", act: 6, br: ["혼자", "늦은제자"], title: "내가 스승이 된다", text: `스승 없이 배운 사람에게도 제자가 생긴다. {rk이} 문 앞에 서 있다. {rk}"선배님 노트, 소문 듣고 왔어요."`,
    choices: [C("노트 첫 장을 펼쳐 준다", `'틀렸던 것들.' {rk이} 그 제목을 보고 웃었다. 나도 웃었다.`, null, { mental: 7 })] },
  { id: "X40", strand: "X", act: 40, title: "마흔 번째 생일", text: `마흔 번째 생일. 아침에 문자 두 통이 왔다. 하나는 {ms}, 하나는 {rv}. {ms}'생일 축하해요. 이제 진짜 어른이네.' {rv}'마흔 축하. 올해도 안 봐줌.'`,
    choices: [C("둘에게 같은 답장을 보낸다", `'올해도 잘 부탁합니다.' 둘 다 웃는 이모티콘을 보냈다.`, null, { mental: 4 }), C("{rv}에게만 따로 '나도'라고 보낸다", `답이 바로 왔다. 'ㅋㅋ'`, null, { mental: 3 }, { rel: 3 })] },
  { id: "X47", strand: "X", act: 47, title: "은퇴식에서 마주친 얼굴", text: `{ms}의 은퇴식 뒤풀이, 구석 자리에 {rv이} 앉아 있었다. {rv}"그쪽 스승님이 우리 가게에도 한 번 오셨었어요. 몰랐죠?"`,
    choices: [C("둘이 남아 잔을 비운다", `둘 다 {ms} 얘기만 했다. 이상하게 처음으로 편했다.`, null, { mental: 4 }, { rel: 6 }), C("고개만 끄덕이고 먼저 일어난다", `문을 나서며 돌아보니 {rv이} {ms과} 사진을 찍고 있었다.`, null, { mental: 1 })] },
  { id: "X47f", strand: "X", act: 47, title: "빈소 앞에서", text: `빈소 앞 계단에 {rv이} 앉아 있었다. 검은 넥타이가 어색하다. {rv}"한 번 뵌 적이 있어서요. 그쪽 얘기를 하시더라고요."`,
    choices: [C("옆에 앉는다", `둘이 한참 말이 없었다. 그러다 {rv이} 먼저 웃었다. "자랑하셨어요, 그쪽."`, null, { mental: 3 }, { rel: 8 })] },
];
const FBH = [
  { strand: "R", t: "{rvShop} 앞에 화환이 줄지어 섰다. 투자를 받았다는 소문이다." },
  { strand: "R", t: "단골 하나가 슬쩍 말했다. '저번에 {rvShop}도 가 봤어요. 거기도 괜찮던데요.'" },
  { strand: "R", t: "새벽 한 시, {rv}의 계정에 새 글이 올라왔다. 이 시간까지 일하는 사람이 나만은 아니었다." },
  { strand: "R", before: 5, t: "{rk이} 업계 단톡방에 처음 인사를 올렸다. '선배님들 많이 배우겠습니다!' 패기가 화면 밖까지 느껴진다." },
  { strand: "R", before: 4, t: "{rvShop} 불이 요즘 일찍 꺼진다. 무슨 일이 있는 걸까." },
  { strand: "M", t: "{ms}의 가게 앞을 지나다 창문 너머로 손을 흔들었다. {ms이} 돋보기를 올리며 웃었다." },
  { strand: "M", t: "{ms이} 짧은 문자를 보냈다. '요즘 잘하고 있다면서요. 소문 다 들어요.'" },
  { strand: "M", before: 4, t: "{ms}의 목소리가 전화기 너머로 조금 가라앉아 있었다. 괜찮다고는 했다." },
  { strand: "M", before: 5, t: "{ms이} 요즘 가게를 정리한다는 소문이 돈다. 직접 묻기가 조심스럽다." },
  { strand: "M", br: ["혼자"], t: "누군가 내 예전 글을 퍼 가서 '이 사람 방식대로 했더니 됐다'고 적었다. 모르는 사이에 누군가를 가르치고 있었다." },
  { strand: "M", br: ["혼자"], t: "혼자 배운 것들을 적은 노트가 세 권째다. 첫 권의 글씨가 낯설다." },
];
const FBE = [
  { strand: "R", br: ["숙적"], win: true, t: "{rv과}는 끝내 친구가 되지 않았다. 그래서 오십까지 지치지 않았다." },
  { strand: "R", br: ["숙적"], win: false, t: "마지막 승부는 {rv}의 것이었다. 그래도 그 덕에 오십까지 달렸다." },
  { strand: "R", br: ["동맹", "동업"], t: "{rv과} 나는 오십에 같은 간판 아래 있었다. 싸우던 시절 얘기가 제일 재밌는 안주다." },
  { strand: "R", br: ["인수"], t: "{rv}네 옛 단골들이 이제 내 가게로 온다. 가끔 {rv이} 손님으로 들른다." },
  { strand: "R", br: ["재기"], t: "다시 일어선 {rv은} 지금도 길 건너에 있다. 서로 '아직 안 죽었네' 하고 지나간다." },
  { strand: "R", br: ["연인"], t: "집에서도 밖에서도 맞수. {rv과}의 승부는 아마 평생 비길 것이다." },
  { strand: "R", br: ["거리"], t: "{rv과}는 끝까지 적당한 거리였다. 그 거리가 서로를 오래 버티게 했다." },
  { strand: "R", t: "{rv}, 그 맞수가 있어서 {job} 일은 끝까지 재미있었다." },
  { strand: "M", br: ["계승"], t: "{ms}의 장부는 이제 내 책상 위에 있다. 첫 장의 글씨는 그대로 두었다." },
  { strand: "M", br: ["독립", "곁", "거리"], t: "{ms}에게 배운 것 위에 내 것을 쌓았다. 이제 누가 물으면 둘 다 알려 준다." },
  { strand: "M", br: ["결별"], t: "{ms과}는 끝내 화해하지 못했다. 그래도 가르친 것은 손에 남았다." },
  { strand: "M", br: ["늦은제자"], t: "늦게 만난 {ms}. 짧았지만 내 일의 절반은 그 시간에 배웠다." },
  { strand: "M", br: ["혼자"], t: "스승 없이 온 길. 이제 내 노트를 들고 오는 사람이 있다." },
  { strand: "M", t: "{ms}에게 받은 것을 이제 {rk}에게 넘기고 있다." },
];
