// 12-06 이직·회사 인물 개편 1차(설계 docs/plan_1206/company_people.md v3 · 자료 꼴 docs/plan_1206/formats/)
//   두 벌(종류마다 A·B) · 이직 최대 2번(move.js) · 지금 회사 사람 집합 · 회사 전환(A-4 인정 규칙) · 회사 밖 새 얼굴 6명(V-3) · 맞이 9갈래(V-4) · 지인 추천(H-2).
//   자료: gen TEAM{type:{mood,A:[id],B:[id]}} · TEAMX[id]{out,bye,boss3,greet,refer,keep,watch,vibe,us} · FRAGX[id]{meet,meetAlt,greet} · MOVE(data/move.json).
//   인물 자료(CHARS)의 새 사람은 c.team(종류)·c.set(A·B)을 갖고 c.co 는 없다(첫 회사 사람 표시와 섞이지 않게).
// 난수: s.rs 를 안 쓴다(seed·달·열쇠로 고정된 해시). 기존 봇 숫자가 이 파일 때문에 흔들리지 않게(place.js 와 같은 규칙).
// 저장: s.cos = { hist:[{cid,type,set,name,from,to,why}], sets:{<type>:{A,B,ord}}, out:[{id,t,done,wait}] } · s.co.cid · s.co.newT · s.co.buddy
//   (s.cos 는 배열이 아니라 객체: 배열에 속성을 달면 JSON 저장에서 사라진다)
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import { CHAR, jo, log, ensureRel, addAff, fixCoSpots, sasuOf } from "./core.js";
import { stageOf } from "./love.js";
import { isR1 } from "./round.js";
import * as PL from "./place.js";
import * as SJ from "./sj.js";
import { hashStr } from "./rng.js";
import * as SEAT from "./coseat.js"; // 12-08 묶음 D: 두 번째 재취업부터 첫 출근 머리줄

// ───────── 손잡이(한곳) ─────────
// 대표 답을 기다리는 결정 넷은 Q 에 모았다(추천값으로 둠). 바꾸면 그대로 따라간다.
export const Q = {
  pubHH: false, // ① 공기업은 헤드헌터 제안이 오지 않고 직접 지원(공고)으로만 간다(추천). true 면 제안 목록에도 넣는다
  r1Out: "friend", // ② 1회차(연애 잠김)의 회사 밖 새 얼굴: "friend" 친구·동료로만 연다(추천) · "off" 안 연다 · "all" 그대로
  appTeam: false, // ③ 소개팅 앱 후보에 새 연애 인물 32명을 넣지 않는다(추천)
  byeAt: "team", // ④ 새 회사 사람의 송별 한마디는 팀 파일 bye 칸(추천). alum.json 에는 공통 틀 + 첫 회사 15명
};
export const CO_MOVE = {
  aff0: 0, buddy: 10, // 새 회사 사람 호감 시작 · 온보딩 버디
  affK: 0.7, affM: 6, affMFriend: 3, // 경력직 텃세: 입사 6달(친구 맞이면 3달) 동안 동료 호감 오름 ×0.7
  boss0: 30, bossK: 0.7, proveM: 12, // 팀장 호감 시작 · 검증 기간 12달 동안 팀장 호감 오름 ×0.7
  gradeZ: -0.5, gradeCapA: true, // 입사 첫 해 평가 z −0.5, 최고 A
  eye0: 10, payUp: 1.12, payCap: 1.3, ptsKeep: 1, // 눈치 시작 · 이직 연봉 +12%(누적 최대 1.3배, 12-07 대표 "이직 연봉 손봐": 1.15→1.12, 2회차 60판 파이어 39.0→38.2%) · 승진 점수·연차 들고 감(12-06 대표 "추천대로")
  ref: { good: 8, zero: 0, bad: -5 }, // 평판 조회 → 새 팀장 호감
  greet: { met: 5, know: 8, friend: 0, refer: 0, bossFriend: 3, referBoss: 6, referBadAff: -10 }, // 맞이 효과(V-4)
  alumMoveP: 0.4, // 12-06 QA2: 깊은 인연 옛 동료가 다른 회사로 옮겨 가 있을 확률(사람마다 한 번) → "우리 회사 와라" 초대 길
  secretP: 0.03, secretEye: 6, // 12-06 QA: 같은 회사 연인·배우자를 비밀로 하면 달마다 3% 들킴(눈치 +6, 그 뒤 공개)
  outN: 6, outY0: 2, outY1: 8, outWait: 24, altPlace: "hot", altVisits: 1, // 회사 밖 새 얼굴: 판마다 6명 · 2~8년 차 · 투잡 손님 길이 안 맞으면 24달까지 기다림
  referAff: 40, referGap: 12, // 지인 추천 "우리 회사 자리 났어": 호감 40+ · 판 전체 12달에 하나
  bannedNames: ["사성전자", "KP궁민은행", "스크하이닉스", "엘쥐전자", "모레투자증권"], // 기존 연애 인물 회사(c004·c011·c061·c082·c099)는 벌 회사 이름에서 뺀다(N6) · 12-06 대표: 류현석(c061) 현재자동차 → 스크하이닉스
  // 12-06 대표 "인물들 회사 다 박아버리고": 두 벌 회사 이름 고정표(판마다 무작위 → 고정). 첫 회사 이름과 같으면 그 벌만 alt 순서대로 다른 이름(같은 종류 · bannedNames · 고정 이름 둘 · 첫 회사 빼고)
  fixed: { big: { A: "현재자동차", B: "한와솔루션" }, fin: { A: "신안은행", B: "하니은행" }, mid: { A: "코웨어", B: "오뚝이" }, public: { A: "대한철도공사", B: "대한토지주택공사" }, startup: { A: "홍당무", B: "토쓰" } }, // fin A = 본점 부서 · B = 영업점(팀 자료 mood 그대로)
  alt: { big: ["포스크", "CZ제일제당", "롯대쇼핑"], fin: ["우리들은행", "사성증권", "사성생명", "현재카드"], mid: ["한셈", "농신", "동완F&B", "대승"], public: ["대한전력공사", "국민튼튼보험공단", "인청국제공항공사"], startup: ["유신사", "야놀까", "마켓걸리", "직빵"] },
  fixOld: true, // 예전 저장: 아직 안 본 벌 이름만 고정표로 바꾼다(아래 fixOldSets). false 면 예전 저장은 그대로
};
export const TYPES = ["big", "fin", "mid", "public", "startup"];
const ROLE_RANK = { boss: 4, sasu: 2, senior: 3, peer: 1, junior: 0 }; // 직급 글자를 못 읽을 때의 어림

// ───────── 자료 읽기 ─────────
const TEAM = () => GEN.TEAM || {};
export const TX = (id) => (GEN.TEAMX || {})[id] || {};
export const FX = (id) => (GEN.FRAGX || {})[id] || {};
const MOVE = () => GEN.MOVE || {};
export const isTeam = (c) => !!c?.team;
export const cidOf = (type, set) => `${type}:${set}`;
export const teamIds = (type, set) => (TEAM()[type]?.[set] || []).filter((id) => CHAR[id]);
const u01 = (s, tag) => (hashStr(`${s.seed}|ct|${tag}`) >>> 0) / 4294967296;
const pickH = (s, tag, L) => (L.length ? L[Math.floor(u01(s, tag) * L.length)] : null);
const working = (s) => !(s.co?.quit || s.co?.fired);
const yrOf = (t) => Math.floor((t ?? 0) / 12) + 1;

// ───────── 글 채우기(자리표 · 받침 조사) ─────────
// {me} {n} {co} {nowco} {kind} {rank} {name} {job} {boss} {place} {line} {hint} {who} {m} — 없는 값은 그대로 둔다.
// 이름 자리({n}·{who}·{boss}) 바로 뒤 조사는 받침에 맞춘다: 이/가 · 은/는 · 을/를 · 과/와 · 아/야 · 이다/다 · 이었/였 · 이에요/예요 · 이라/라
const NAMEY = new Set(["n", "who", "boss", "me"]);
function fixJo(w, rest) {
  const m = rest.match(/^(이었|이에요|이라|이다|이|가|은|는|을|를|과|와|아|야)/); if (!m) return w + rest;
  const p = m[1], tail = rest.slice(p.length), bat = jo(w, "1", "0").endsWith("1");
  if (p === "이었") return w + (bat ? "이었" : "였") + tail;
  if (p === "이에요") return w + (bat ? "이에요" : "예요") + tail;
  if (p === "이라") return w + (bat ? "이라" : "라") + tail;
  if (p === "이다") return w + (bat ? "이다" : "다") + tail;
  if (p === "이" || p === "가") { if (/^[다라었에여]/.test(tail)) return w + (bat ? "이" : "") + tail; return w + (bat ? "이" : "가") + tail; }
  const P = { 은: ["은", "는"], 는: ["은", "는"], 을: ["을", "를"], 를: ["을", "를"], 과: ["과", "와"], 와: ["과", "와"], 아: ["아", "야"], 야: ["아", "야"] }[p];
  return w + (bat ? P[0] : P[1]) + tail;
}
export function fill(s, text, V = {}) {
  let t = String(text ?? "");
  const vals = { me: s?.me?.name || "나", nowco: s?.co?.name || "", rank: D.RANKS[s?.co?.rank]?.n || "", job: D.JOBS?.[s?.me?.job]?.n || "", ...V };
  // 1) 꼬리표 꼴 {n이} → {n}이
  t = t.replace(/\{(n|who|boss)(이|은|을|과|의|에게|아)\}/g, "{$1}$2");
  // 2) 자리표
  t = t.replace(/\{(me|n|co|nowco|kind|rank|name|job|boss|place|line|hint|who|m)\}([가-힣]{0,3})/g, (m0, k, rest) => {
    const v = vals[k]; if (v == null || v === "") return m0;
    return NAMEY.has(k) ? fixJo(String(v), rest) : String(v) + rest;
  });
  return t;
}

// ───────── 판 시작: 벌 고정 ─────────
// 종류마다 회사 이름 둘(고정표 CO_MOVE.fixed)과 두 벌의 순서를 고정한다. 첫 회사 이름과 같은 벌만 alt 로 바꾼다
export function fixedName(ty, st, first, taken = []) {
  const F = CO_MOVE.fixed[ty] || {}, own = F[st];
  const bad = (n) => !n || n === first || CO_MOVE.bannedNames.includes(n) || taken.includes(n);
  if (!bad(own)) return own;
  const alt = (CO_MOVE.alt[ty] || []).concat(D.COMPANY_TYPES[ty]?.names || []).filter((n) => n !== F.A && n !== F.B);
  return alt.find((n) => !bad(n)) || own || D.COMPANY_TYPES[ty]?.n;
}
export function initCos(s) {
  if (s.cos && typeof s.cos === "object" && !Array.isArray(s.cos) && s.cos.sets) return s.cos;
  const first = s.co?.name || "", sets = {};
  for (const ty of TYPES) {
    const A = fixedName(ty, "A", first, [CO_MOVE.fixed[ty]?.B]), B = fixedName(ty, "B", first, [A]);
    sets[ty] = { A, B, ord: u01(s, `set|${ty}|o`) < 0.5 ? ["A", "B"] : ["B", "A"] };
  }
  s.cos = { hist: [{ cid: "first", type: s.co?.type || "mid", set: null, name: first, from: s.t ?? 0, to: null, why: "start" }], sets, out: [], fx: 1 };
  if (s.co) s.co.cid = s.co.cid || "first";
  planOut(s);
  return s.cos;
}
// 12-06 예전 저장(무작위 이름 벌): 한 번만, '아직 플레이어가 못 본 벌'만 고정표 이름으로 바꾼다.
//   못 본 벌 = 다닌 적 없음(hist) · 지금 지원·인수인계·제안 카드 대상 아님 · 지난 탈락 회사 아님 · 그 이름이 판 기록(log)에 한 번도 안 나옴
//   하나라도 걸리면 그 벌은 예전 이름 그대로(이미 본 이름이 바뀌어 헷갈리지 않게)
export function fixOldSets(s) {
  const C = s.cos; if (!C?.sets || C.fx) return 0;
  C.fx = 1; if (!CO_MOVE.fixOld) return 0;
  const first = s.co?.name || "", used = new Set((C.hist || []).map((h) => h.cid)), v = s.co?.mv || {};
  const live = [v.to, v.pend, v.last, s.co?.move?.to, s._offer, s._offerP].filter(Boolean);
  const logTxt = (s.log || []).map((x) => x.text || "").join(" | ");
  const seen = (ty, st, n) => used.has(cidOf(ty, st)) || live.some((o) => (o.type === ty && o.set === st) || o.name === n) || (n && logTxt.includes(n));
  let n = 0;
  for (const ty of TYPES) {
    const S = C.sets[ty]; if (!S) continue;
    for (const st of ["A", "B"]) {
      const old = S[st]; if (seen(ty, st, old)) continue;
      const other = S[st === "A" ? "B" : "A"], want = fixedName(ty, st, first, [other, ...(st === "A" ? [CO_MOVE.fixed[ty]?.B] : [])].filter((x) => x && x !== CO_MOVE.fixed[ty]?.[st]));
      if (want && want !== old && want !== other) { S[st] = want; n++; }
    }
  }
  return n;
}
// 예전 저장: 벌을 지금 고정하고, 회사 밖 새 얼굴은 지금 연차 뒤로만. 이미 2번 넘게 이직한 판은 더 못 옮긴다(사람은 그대로)
export function ensureCos(s) {
  if (!s || !s.co) return;
  if (!s.cos || Array.isArray(s.cos) || !s.cos.sets) { delete s.cos; initCos(s); }
  else if (!s.cos.fx) fixOldSets(s); // 12-06 고정표 이전 저장
  if (!s.co.cid) s.co.cid = "first";
  if (s.co.mvN == null) { const n = (s.log || []).filter((x) => /환승 이직했다|다시 입사했다/.test(x.text || "")).length; s.co.mvN = Math.min(2, n); }
}

// ───────── 지금 회사 사람 ─────────
export const nowCid = (s) => (working(s) ? s.co?.cid || "first" : null);
export function isNowMate(s, id) {
  const c = CHAR[id], cid = nowCid(s); if (!c || !cid) return false;
  if (c.hire && !(s.co.hired || []).includes(id)) return false;
  if ((s.rel?.[id]?.avoidT ?? -1) > s.t) return false; // 12-06 QA: 전 연인 '6달 덜 마주친다'(회사 자리·회사 대사·동료 목록에서 빠짐)
  if (c.team) return cidOf(c.team, c.set) === cid;
  if (cid !== "first") return false; // 첫 회사 사람(c.co · 회사에 나오는 'office' 사람)은 첫 회사에 다닐 때만
  return !!(c.co || (c.hangouts || []).includes("office"));
}
// 12-13 장소 대사: 그 사람이 속한 회사(cid)와, 내가 다닌 적이 있는지(QA: 안 다닌 회사 사람이 '옛 회사 사람'으로 나왔다)
export function charCid(id) { const c = CHAR[id]; if (!c) return null; if (c.team) return cidOf(c.team, c.set); return c.co || (c.hangouts || []).includes("office") ? "first" : null; }
export function sameCo(s, id) { const c = CHAR[id], k = charCid(id), now = nowCid(s); return !!k && k === now && !(c.hire && !(s.co.hired || []).includes(id)); } // 덜 마주치는 기간(avoidT)이어도 같은 회사면 true
export function everMate(s, id) { const k = charCid(id); return !!k && (s.cos?.hist || []).some((h) => h.cid === k); }
// 이번 회사 사람 목록(첫 회사면 지금 규칙 그대로)
export function teamNow(s) {
  const cid = nowCid(s); if (!cid) return [];
  if (cid === "first") return (s.cast || []).filter((id) => isNowMate(s, id));
  const [ty, st] = cid.split(":"); return teamIds(ty, st).filter((id) => (s.cast || []).includes(id));
}
const FIRST_BOSS = () => Object.values(CHAR).find((c) => c.co && c.rank === "boss")?.id;
export function bossOf(s) {
  const cid = s.co?.cid || "first"; if (cid === "first") return FIRST_BOSS();
  const [ty, st] = cid.split(":"); return teamIds(ty, st).find((id) => CHAR[id].rank === "boss" && TX(id).us !== false) || null;
}
export function sasuNow(s) {
  const cid = s.co?.cid || "first"; if (cid === "first") return sasuOf(s);
  const [ty, st] = cid.split(":"); return teamIds(ty, st).find((id) => CHAR[id].rank === "sasu") || null;
}
export const inFirst = (s) => working(s) && (s.co?.cid || "first") === "first"; // 첫 회사 재직 중(사수 섬씽 줄기·신입 입사·조연 x01~x03)
// 회사 이야기 단계(arc)를 이어 갈 수 있나: 연애 아닌 회사 사람은 지금 회사 사람일 때만. 새 연애 인물은 회사와 상관없이(글이 중립)
export function arcOk(s, id) {
  const c = CHAR[id]; if (!c) return false;
  if (c.team) return c.roles?.includes("romance") ? true : isNowMate(s, id);
  if (c.co || (c.hangouts || []).includes("office")) return isNowMate(s, id); // 12-13 첫 회사 옆 팀 사람(고은지 · 임재원 · 나윤호 · 함정민)도 회사를 떠나면 탕비실 이야기를 안 띄운다
  return true;
}
// 사내 연애 벽·귀띔은 같은 회사일 때만
export const wallOn = (s, id) => isNowMate(s, id);

// ───────── 직급 비교(내가 더 높을 때) ─────────
export function rankIdxOf(c) {
  const j = `${c?.job || ""}`;
  for (const [re, v] of [[/전무/, 6], [/상무|본부장/, 5], [/부장|팀장|지점장|처장|실장|대표/, 4], [/차장|수석/, 3], [/과장|책임/, 2], [/대리|선임/, 1], [/사원|주임|인턴|신입/, 0]]) if (re.test(j)) return v;
  return ROLE_RANK[c?.rank] ?? 1;
}
// 역할 대사: 이 사람 직급보다 내가 같거나 높으면 '내가 더 높을 때' 한 벌을 쓴다(팀장은 빼고)
export function aboveTalk(s, id) {
  const c = CHAR[id]; if (!c?.team || c.rank === "boss") return null;
  if ((s.co?.rank ?? 0) < rankIdxOf(c)) return null;
  return MOVE().above?.[c.rank] || null;
}

// ───────── 텃세·검증 기간 ─────────
export const newcomer = (s) => (s.co?.cid || "first") !== "first" && s.co?.newT != null;
export function affMul(s, id) { // core.js addAff 가 곱한다(오를 때만)
  if (!newcomer(s) || !isNowMate(s, id)) return 1;
  const m = s.co.friendIn ? CO_MOVE.affMFriend : CO_MOVE.affM;
  return s.t - s.co.newT < m ? CO_MOVE.affK : 1;
}
export const bossMul = (s) => (newcomer(s) && s.t - s.co.newT < CO_MOVE.proveM ? CO_MOVE.bossK : 1); // core.js bossUp
export function gradeAdj(s) { // core.js grade: 입사 첫 해 z −0.5 · 최고 A
  if (!newcomer(s) || s.t - s.co.newT >= 12) return { z: 0, capA: false };
  return { z: CO_MOVE.gradeZ, capA: CO_MOVE.gradeCapA };
}

// ───────── 어느 회사로 가나(벌 고르기) ─────────
const usedCids = (s) => new Set((s.cos?.hist || []).map((h) => h.cid));
// 관계 이름(맞이 갈래와 같다): spouse · lover · some · ex · refer · guest · friend · know · met · null(모름)
export function relKind(s, id) {
  const x = s.rel?.[id]; if (!x) return null;
  if (x.spouse) return "spouse"; if (x.lover) return "lover";
  if (x.exT != null) return "ex";
  try { if (stageOf(s, id) === "crush") return "some"; } catch (e) {}
  if (x.referBy) return "refer";
  if (x.metBy === "guest" || x.client) return "guest";
  return x.aff >= 40 ? "friend" : x.aff >= 20 ? "know" : "met";
}
const knownW = { spouse: 9, lover: 8, some: 6, ex: 3, refer: 7, guest: 2, friend: 5, know: 4, met: 0 };
// 이 종류로 갈 때의 벌: ① 아직 안 간 벌 가운데 아는 사람(호감 20+·연인·배우자·전 연인·추천인)이 있는 벌 ② 없으면 판 시작에 섞은 순서
export function setFor(s, type) {
  initCos(s);
  const used = usedCids(s), cand = (s.cos.sets[type]?.ord || ["A", "B"]).filter((st) => !used.has(cidOf(type, st)));
  if (!cand.length) return null;
  let best = null;
  for (const st of cand) for (const id of teamIds(type, st)) {
    const k = relKind(s, id), w = knownW[k] || 0; if (!w) continue;
    if (!best || w > best.w || (w === best.w && (s.rel[id].aff || 0) > (s.rel[best.id].aff || 0))) best = { st, id, w };
  }
  return best ? { set: best.st, who: best.id } : { set: cand[0], who: null };
}
// 제안·지원 대상 하나 { type, set, name, who }. types 를 안 주면 갈 수 있는 종류 전부(공기업은 Q.pubHH 일 때만 제안에)
export function offerFor(s, tag, types) {
  initCos(s);
  const L = (types || TYPES.filter((t) => t !== "public" || Q.pubHH)).map((ty) => ({ ty, f: setFor(s, ty) })).filter((x) => x.f);
  if (!L.length) return null;
  const known = L.filter((x) => x.f.who);
  const pick = known.length && u01(s, `known|${tag}`) < 0.6 ? pickH(s, `ok|${tag}`, known) : pickH(s, `any|${tag}`, L);
  return { type: pick.ty, set: pick.f.set, name: s.cos.sets[pick.ty][pick.f.set], who: pick.f.who };
}
// 12-06 대표 "그 회사들만": 직접 지원 목록 = 아직 안 간 벌 전부(종류 5 × A·B = 최대 10곳, 지금·지난 회사 빼고). 아는 사람은 가장 가까운 한 명
export function applyList(s) {
  initCos(s); const used = usedCids(s), L = [];
  for (const ty of TYPES) for (const st of ["A", "B"]) {
    const cid = cidOf(ty, st); if (used.has(cid)) continue;
    let who = null, w0 = 0;
    for (const id of teamIds(ty, st)) { const w = knownW[relKind(s, id)] || 0; if (w && (w > w0 || (w === w0 && (s.rel[id].aff || 0) > (s.rel[who].aff || 0)))) { who = id; w0 = w; } }
    L.push({ cid, type: ty, set: st, name: s.cos.sets[ty][st], mood: TEAM()[ty]?.mood?.[st] || "", who, w: w0 });
  }
  return L;
}
export const nameFor = (s, type, set) => (initCos(s), s.cos.sets[type]?.[set] || D.COMPANY_TYPES[type]?.n || "");
// 제안 카드에 붙이는 한 줄
export function knownLine(s, to) { return to?.who && CHAR[to.who] ? `${jo(CHAR[to.who].name, "이", "가")} 다니는 회사다.` : ""; }

// ───────── 회사 전환(합격 → 인수인계 달 → 달 마감) ─────────
// to = { type, set, name, who } · why "move"(이직) · "rejob"(재취업) · "boom"(부메랑) · onLeave(s, oldCid, mates) = alum.js 가 옛 동료를 적는다
// 돌려주는 값: 새 회사 첫 달에 띄울 장면들(첫 출근 + 맞이 하나)
export function switchCo(s, to, why = "move", opt = {}) {
  initCos(s);
  const co = s.co, oldCid = co.cid || "first", mates = teamNow(s);
  const H = s.cos.hist, last = H[H.length - 1]; if (last && last.to == null) last.to = s.t;
  const cid = to.cid === "first" ? "first" : cidOf(to.type, to.set); // 12-06 QA: 첫 회사로 돌아가면 cid "first"(set 이 없어 big:null 이 되던 것)
  H.push({ cid, type: to.type, set: to.set, name: to.name, from: s.t, to: null, why });
  s.fullJob = null; // 12-12 회사에 다시 다니면 전업이 아니다(전업 혜택·'투잡 전업' 표시가 그대로 남던 것)
  if (typeof opt.onLeave === "function") { try { opt.onLeave(s, oldCid, mates); } catch (e) { console.warn(e); } }
  // A-4 인정 규칙
  const oldType = co.type;
  co.type = to.type; co.name = to.name; co.cid = cid; co.newT = s.t; co.friendIn = false;
  co.quit = false; co.fired = false; co.retired = false; co.pip = 0; delete co.exitT;
  co.pay = 0; co.eye = CO_MOVE.eye0; co.warns = 0; co.perf = 50; co.remote = 0; co.discipline = 0;
  delete co.seatPay; if (s.seat) delete s.seat.lead; // 12-08 QA 묶음 D: 보직·파견 수당과 팀장 보직은 그 회사에서만
  delete co.waitPost; delete co.waitFrom; delete co.leave; /* 12-19 회사를 옮기면 육아휴직 기록은 끝 */ co.waveNo = 0; delete co.waveLayT; delete co.waveT; co.capB = false; co.capC = false; if (co.mv) delete co.mv.counter; // 12-06 QA2: 대기발령·버틴 횟수·평가 상한·카운터오퍼 표시는 그 회사 것(이직·재취업·부메랑 모두 여기를 거친다)
  co.boss = Math.max(0, Math.min(100, CO_MOVE.boss0 + (co.ref?.boss || 0)));
  co.pts = Math.floor((co.pts || 0) * CO_MOVE.ptsKeep); co.yrsRank = Math.floor((co.yrsRank || 0) * CO_MOVE.ptsKeep); co.gradesHere = []; co.workDone = 0; // 승진 점수·직급 연차: ptsKeep 배만 들고 간다(12-06 ③ 확정 1 = 다 들고 감, 계획 첫 값은 0). 12-06 ② 봇: 1(다 들고 감)이면 순자산 −18.9% → −10.8%, 0.5면 −16.4%
  if (why === "move") { // 12-06 ②: "연봉 N% 인상"(payUp) 약속대로 지금 연봉 기준으로 올린다(예전엔 새 회사 종류 기본급에 곱해 금융권→스타트업이면 오히려 깎였다). 누적 상한은 지금까지 다닌 종류 가운데 높은 기본급 기준
    const p0 = D.COMPANY_TYPES[oldType]?.pay || 0, p1 = D.COMPANY_TYPES[to.type]?.pay || p0 || 1, f0 = p0 * (co.payBoost || 1);
    const up = CO_MOVE.payUp * (1 + (opt.payPlus || 0)), byType = Math.min(CO_MOVE.payCap, (co.payBoost || 1) * up), byNow = Math.min(CO_MOVE.payCap * Math.max(p0, p1) / p1, (f0 * up) / p1);
    co.payBoost = Math.max(byType, byNow); // 올라가는 이직은 새 회사 기본급 쪽, 내려가는 이직은 지금 연봉 쪽 중 큰 값
  }
  if (why === "boom") co.rank = Math.min(4, (co.rank || 0) + 1);
  delete co.party; delete co.move;
  try { fixCoSpots(s); } catch (e) { console.warn(e); }
  // 새 팀을 등장 인물에 넣는다(관계는 0부터 = 모르는 사이. 아는 사람은 그대로)
  const ids = cid === "first" ? teamNow(s) : teamIds(to.type, to.set); // 첫 회사로 돌아가면 그때 사람들(이미 등장 인물)
  for (const id of ids) if (!(s.cast || []).includes(id)) s.cast.push(id);
  const sc = [];
  const F = MOVE().first?.[to.type]?.[to.set]; if (F) { const x = moveScene(s, F, { co: to.name, kind: D.COMPANY_TYPES[to.type]?.n }, "ct_first"); let lead = ""; try { lead = SEAT.firstLead(s, why); } catch (e) { lead = ""; } if (lead) x.text = lead + " " + x.text; sc.push(x); } // 12-08 묶음 D: 세 번째 첫 출근부터(두 번째 재취업부터) 머리줄 한 줄
  // 맞이: 아는 사람 가운데 가장 가까운 한 명(여럿이면 나머지는 첫 주 한 줄)
  const known = ids.map((id) => ({ id, k: relKind(s, id) })).filter((x) => x.k).sort((a, b) => (knownW[b.k] || 0) - (knownW[a.k] || 0) || (s.rel[b.id].aff || 0) - (s.rel[a.id].aff || 0));
  if (known[0]) { const g = greetScene(s, known[0].id, known[0].k); if (g) sc.push(g); }
  for (const x of known.slice(1, 3)) addAff(s, x.id, 2);
  // 온보딩 버디: 아는 사이(20+)가 있으면 그 사람, 없으면 또래
  const bud = known.find((x) => ["know", "friend", "refer", "lover", "spouse", "some"].includes(x.k))?.id || ids.find((id) => CHAR[id].rank === "peer" && TX(id).us !== false) || null;
  if (bud) { const x = ensureRel(s, bud); x.aff = Math.max(x.aff || 0, CO_MOVE.buddy); co.buddy = bud; }
  const verb = why === "rejob" ? "다시 입사했다" : why === "boom" ? "다시 돌아갔다" : "환승 이직했다";
  log(s, `${jo(to.name, "으로", "로")} ${verb}.`, "work");
  return sc;
}

// ───────── 맞이(V-4) ─────────
// 틀 MOVE.greet[k] + 그 사람 줄({line}: 연애 32명은 FRAGX.greet.some·lover·spouse·ex, 나머지는 TEAMX.greet.met·know·friend·guest, 추천인은 TEAMX.refer.in)
function lineOf(s, id, k) {
  const F = FX(id).greet || {}, T = TX(id);
  let v = ["some", "lover", "spouse", "ex"].includes(k) ? F[k] : k === "refer" ? T.refer?.in : (T.greet || {})[k];
  if (v == null && k === "refer") v = (T.greet || {}).friend;
  if (v == null && ["some", "lover", "spouse", "ex"].includes(k)) v = (T.greet || {}).friend;
  if (Array.isArray(v)) v = v[Math.floor(u01(s, `gl|${id}|${s.t}`) * v.length)];
  return v || GREET_LINE[k] || GREET_LINE.met;
}
// 맞이 줄이 없는 사람(연애 32명 밖 62명)의 공통 줄
const GREET_LINE = { met: "세상 좁네요. 여기서 또 보네요.", know: "잘됐다. 모르는 거 있으면 저한테 먼저 물어봐요.", friend: "온다는 얘기 듣고 기다렸어요. 첫 점심은 제가 살게요.",
  refer: "이력서 넣은 보람 있네요. 이제 실력으로 보여 줘요.", guest: "회사에서는 처음 보는 사이로 해요. 괜찮죠?", some: "여기서는 모르는 척해요. 나중에 연락할게요.", lover: "출근 첫날 축하해요. 회사에서는 존댓말이에요.", spouse: "점심은 같이 먹어도 되죠? 다른 팀이니까.", ex: "잘 지냈어요? 일은 일이니까, 잘해 봐요." };
export function greetScene(s, id, k) {
  const T = MOVE().greet?.[k]; if (!T || !CHAR[id]) return null;
  const line = lineOf(s, id, k);
  const sc = moveScene(s, T, { n: CHAR[id].name, co: s.co.name, line, place: placeName(s) }, "ct_greet");
  return { ...sc, who: id, ctk: k };
}
const placeName = (s) => { const j = (s.sj?.active || [])[0] || s.fullJob || Object.keys(s.sj?.found || {})[0]; return (j && D.SIDEJOBS[j]?.n) || "가게"; }; // 12-06 QA: 지금 투잡이 없으면 본잡·지난 투잡, 그것도 없으면 '가게'
// 맞이를 고른 뒤(SCENE_FN.ct_greet): V-4 효과. 돌려주는 값 = 영수증 줄
export function chooseGreet(s, r, i, okv, sc) {
  const id = sc.who, k = sc.ctk, ch = sc.choices?.[i] || {}, L = [], G = CO_MOVE.greet, x = id && ensureRel(s, id);
  if (!x) return L;
  if (k === "met") { L.push(`${CHAR[id].name} 호감 +${addAff(s, id, G.met)}`); }
  if (k === "know") { L.push(`${CHAR[id].name} 호감 +${addAff(s, id, G.know)}`, "온보딩 버디"); s.co.buddy = id; }
  if (k === "friend") { s.co.friendIn = true; s.co.buddy = id; s.co.boss = Math.min(100, s.co.boss + G.bossFriend); L.push("온보딩 버디", `텃세 ${CO_MOVE.affMFriend}달`, `팀장 호감 +${G.bossFriend}`); }
  if (k === "refer") { s.co.refBy = id; L.push(`팀장 호감 +${G.referBoss}(추천)`); s.co.boss = Math.min(100, s.co.boss + G.referBoss); }
  if (k === "guest") { if (ch.key === "ask") { x.keep = (x.aff || 0) >= 60 ? 1 : 0; if (x.keep) L.push("투잡 비밀을 지켜 주기로 했다"); else { s.co.eye = Math.min(100, s.co.eye + 5); L.push("회사 눈치 +5"); } } else { s.co.eye = Math.min(100, s.co.eye + 5); L.push("회사 눈치 +5"); } }
  if (k === "some") { x.coHide = ch.key === "hide" ? 1 : 0; L.push(ch.key === "hide" ? "회사에서는 모르는 척" : "아는 사이라고만"); }
  if (k === "lover" || k === "spouse") { x.coOpen = ch.key === "secret" ? 0 : 1; if (x.coOpen) { s.co.eye = Math.min(100, s.co.eye + 5); L.push("공개 · 회사 눈치 +5"); } else L.push(`비밀 · 달마다 ${Math.round(CO_MOVE.secretP * 100)}%쯤 들킬 수 있다`); }
  { const x2 = greetMore(s, id, k, x); if (x2) (s.sceneQ = s.sceneQ || []).unshift(x2); } // 12-06 V-4 덧붙는 고비(금융권·공기업 손님 맞이 · 공기업 부부 사원)
  if (k === "ex") { s.co.eye = Math.min(100, s.co.eye + 3); L.push("회사 눈치 +3"); if (ch.key === "avoid") { x.avoidT = s.t + 6; L.push("6달 동안 회사에서 덜 마주친다"); } else x.exHi = s.t; }
  return L;
}

// 12-06 V-4 덧붙는 고비: 금융권·공기업에서 투잡 손님을 다시 만났는데 비밀 약속이 안 됐으면 준법 점검 한 번, 공기업 부부 사원은 순환 근무 한 번
function greetMore(s, id, k, x) {
  const ty = s.co?.type, n = CHAR[id]?.name || "";
  if (k === "guest" && (ty === "fin" || ty === "public") && !x.keep) return { kind: "event", tag: "회사", expr: "neutral", pace: "keep", title: "겸업 점검표", onChoose: "ct_first",
    text: `입사 둘째 주, ${ty === "fin" ? "준법감시" : "감사"}팀이 신규 입사자 겸업 점검표를 돌린다. '퇴근 뒤 영리 활동' 칸 앞에서 펜이 멈춘다. 복도 끝에서 ${jo(n, "이", "가")} 이쪽을 한 번 보고 지나간다.`,
    choices: [{ t: "칸을 채워 정직하게 신고한다", eff: { stat: { career: 0.2 } }, text: "담당자가 서류를 넘겨보다 고개를 든다. \"규정 안이면 괜찮아요. 근무 시간에만 안 하시면요.\" 마음이 한결 가볍다." },
      { t: "일단 비워 두고 낸다", check: { stat: "talk", dc: 45 }, ok: { text: "점검표는 그대로 통과했다. 대신 한동안 사내 메신저 알림이 울릴 때마다 심장이 먼저 뛴다.", eff: {} }, ng: { text: "\"이 칸 비어 있네요?\" 다시 불려 가 설명했다. 회사 눈치가 한 칸 올라갔다.", eff: { eye: 6 } } }] };
  if (k === "spouse" && ty === "public") return { kind: "event", tag: "회사", expr: "neutral", pace: "keep", title: "순환 근무 명단", onChoose: "ct_first",
    text: `인사 발령 예고. 부부가 같은 기관이면 한 사람은 지역 순환 근무 1순위라는 소문이 돈다. 저녁 식탁에서 ${jo(n, "이", "가")} 숟가락을 내려놓는다. "누가 갈지 정해 두자."`,
    choices: [{ t: "내가 먼저 손을 든다", eff: { mental: -3, family: 2 }, text: "\"주말마다 올라올게.\" 다행히 이번 명단에선 빠졌다. 그래도 손을 든 기억은 둘 다 오래 간직한다." },
      { t: "이번엔 버텨 보자고 한다", eff: { mental: 2 }, text: "명단은 다른 팀에서 채워졌다. 다음 발령까지는 같은 구내식당이다." }] };
  return null;
}
// ───────── 장면 꼴(move.json·alum.json 장면 → 게임 장면) ─────────
export function moveScene(s, T, V, onChoose, extra = {}) {
  const f = (t) => fill(s, t, V);
  return {
    kind: "event", id: T.k, tag: extra.tag || "회사", title: f(T.title), text: f(T.text), expr: T.expr || "neutral", onChoose, pace: extra.pace || "keep", ...extra,
    choices: (T.choices || [{ t: "계속", text: "" }]).map((c) => {
      const o = { t: f(c.t), key: c.key, eff: c.eff || {}, text: f(c.text || "") };
      if (c.check) { o.check = c.check; o.ok = { text: f(c.ok?.text || ""), eff: c.ok?.eff || {} }; o.ng = { text: f(c.ng?.text || ""), eff: c.ng?.eff || {} }; }
      return o;
    }),
  };
}

// ───────── 회사 밖 새 얼굴(V-3) ─────────
// 판 시작에 이성 연애 인물 가운데 6명을 골라 2~8년 차에 나눠 둔다(해마다 약 1명). 예전 저장은 지금 연차 뒤로만
export function planOut(s) {
  if (!s.cos) return;
  const g = s.me?.gender, pool = Object.values(CHAR).filter((c) => c.team && c.roles?.includes("romance") && c.gender !== g && !s.rel?.[c.id]).map((c) => c.id);
  const ord = pool.map((id) => ({ id, h: u01(s, `out|${id}`) })).sort((a, b) => a.h - b.h).map((x) => x.id);
  const y0 = Math.max(CO_MOVE.outY0, yrOf(s.t) + 1), span = Math.max(2, CO_MOVE.outY1 - y0 + 1), n = Math.min(CO_MOVE.outN, ord.length, span * 2); // 12-06 QA: 늦은 예전 저장도 2년 이상에 나누고 한 해 2명까지
  s.cos.out = ord.slice(0, n).map((id, i) => ({ id, t: (y0 - 1 + Math.floor((i * span) / Math.max(1, n))) * 12 + Math.floor(u01(s, `outm|${id}`) * 12), done: 0 }));
  s.cos.spare = ord.slice(n); // 손님 길이 끝내 안 맞으면 다음 사람으로
}
// 12-06 QA: 비밀로 한 같은 회사 연인·배우자(coOpen 0)는 달마다 secretP 로 들킨다 → 눈치 +secretEye · 공개로 바뀜(장면 한 장)
function secretMonth(s, scenes) {
  if (!working(s)) return;
  for (const id of Object.keys(s.rel || {})) {
    const x = s.rel[id]; if (x.coOpen !== 0 || !(x.lover || x.spouse) || !isNowMate(s, id)) continue;
    if (u01(s, `sec|${id}|${s.t}`) >= CO_MOVE.secretP) continue;
    x.coOpen = 1; s.co.eye = Math.min(100, (s.co.eye || 0) + CO_MOVE.secretEye);
    const n = CHAR[id]?.name || "";
    scenes.push({ kind: "event", tag: "회사", who: id, expr: "blush", pace: "keep", title: "들켰다", onChoose: "ct_first",
      text: `퇴근길 엘리베이터 앞. ${jo(n, "과", "와")} 나란히 서 있는데 옆 팀 사람이 웃으며 말한다. "두 분, 다들 알아요. 비밀인 줄 아는 건 두 분뿐이에요." 다음 날 팀 단톡방이 조용히 시끄럽다.`,
      choices: [{ t: "이제 숨기지 않기로 한다", eff: {}, text: `공개가 됐다. 회사 눈치 +${CO_MOVE.secretEye}.` }] });
    return;
  }
}
// 그 사람이 지금 만날 수 있나: 이미 아는 사이 · 같은 회사가 됨 → 끝. 투잡 손님 길은 그 투잡을 할 때(아니면 meetAlt · 24달 기다림). 장소 주인이 이어 주는 7명은 그 장소 단골(등급 2)부터
const OWN_PLACE = { x12: "pub", x11: "cafe", x07: "realty", x09: "officest", x10: "officest" };
function meetReady(s, o) {
  const c = CHAR[o.id], T = TX(o.id).out || {}; if (!c) return "drop";
  if (s.rel?.[o.id]) return "drop";
  if (T.date && (s.fam?.spouse || Object.values(s.rel || {}).some((x) => x.lover))) return FX(o.id).meetAlt ? "alt" : "wait"; // 12-13 소개팅 자리는 혼자일 때만
  if (T.by && OWN_PLACE[T.by]) { try { if (PL.gradeOf(s, OWN_PLACE[T.by]) < 2) return "wait"; } catch (e) { return "wait"; } }
  if (T.place === "guest") {
    const jobs = T.jobs || [];
    if (jobs.some((j) => SJ.isActive(s, j))) return "meet";
    if (FX(o.id).meetAlt && (s.reg?.[CO_MOVE.altPlace]?.n || 0) >= CO_MOVE.altVisits) return "alt"; // 12-06 투잡이 안 맞으면 성숲길(hot)에 한 번이라도 가 봤을 때 그곳에서 만난다(tfb07·tmb09·tsb08)
    return "wait";
  }
  return "meet";
}
// 달 마감(core.js endMonth, 회사 처리 뒤): 이번 달 열 사람이 있으면 첫 만남 장면 하나
export function outMonth(s, scenes) {
  secretMonth(s, scenes);
  if (!s.cos?.out?.length || s.over || s.ended) return;
  if (isR1(s) && Q.r1Out === "off") return;
  for (const o of s.cos.out) {
    if (o.done || s.t < o.t) continue;
    const st = meetReady(s, o);
    if (st === "drop") { o.done = -1; continue; }
    if (st === "wait") { o.wait = (o.wait || 0) + 1; if (o.wait >= CO_MOVE.outWait) { o.done = -1; const nx = (s.cos.spare || []).shift(); if (nx) s.cos.out.push({ id: nx, t: s.t + 1, done: 0 }); } continue; }
    const F = FX(o.id), T = st === "alt" ? F.meetAlt : F.meet; if (!T) { o.done = -1; continue; }
    const c = CHAR[o.id], by = TX(o.id).out?.by;
    const sc = moveScene(s, { ...T, k: `ct_out_${o.id}` }, { co: nameFor(s, c.team, c.set), n: c.name }, "ct_meet", { tag: "새 얼굴", pace: "keep" });
    scenes.push({ ...sc, who: o.id, ...(by && OWN_PLACE[by] ? { spk: by } : {}), ctPath: st === "alt" ? "alt" : TX(o.id).out?.place || "" });
    o.done = s.t; return; // 한 달에 한 명
  }
}
// 첫 만남을 고른 뒤(SCENE_FN.ct_meet): 아는 사이가 된다. 회사 밖에서 만난 사람은 사내 연애 벽 없이 보통 사람 규칙(heart 열림)
export function chooseMeet(s, r, i, okv, sc) {
  const id = sc.who; if (!id || !CHAR[id]) return [];
  const x = ensureRel(s, id); x.heart = x.heart ?? s.t; x.metBy = sc.ctPath === "guest" ? "guest" : "out"; x.last = s.t;
  if (!(s.cast || []).includes(id)) s.cast.push(id);
  if (isR1(s) && Q.r1Out === "friend") x.r1Friend = 1; // 1회차: 친구·동료로만(연애 잠김은 round.js loveOpen 이 이미 막는다. 표시만)
  return [`${jo(CHAR[id].name, "과", "와")} 아는 사이가 됐다`];
}

// ───────── 지인 추천 "우리 회사 자리 났어"(V-3·H-2) ─────────
// 다른 회사 사람(새 인물) 가운데 호감 40+ · 아직 안 물은 사람 · 그 사람 회사로 아직 안 갔고 이직 횟수가 남았을 때. 판 전체 12달에 하나
// 12-06 QA: 그 사람이 지금 다니는 '다른 회사'(내가 안 다닌 곳 · 공기업은 직접 지원만이라 뺌). 없으면 null
export function otherCoOf(s, id) {
  const c = CHAR[id]; if (!c || isNowMate(s, id)) return null;
  const used = usedCids(s);
  if (c.team) { if (c.team === "public") return null; const cid = cidOf(c.team, c.set); if (!used.has(cid)) return { type: c.team, set: c.set, name: nameFor(s, c.team, c.set), who: id }; }
  // 12-06 QA2: 옛 동료가 다른 회사로 옮겨 갔다(옛 동료 장부 s.alum[id].moved · 사람마다 한 번 해시로 정함, 확률 CO_MOVE.alumMoveP). 내가 다닌 회사·공기업은 빼고 종류·벌을 고른다
  const e = s.alum?.[id]; if (!e || typeof e !== "object") return null;
  if (e.moved === undefined) {
    if (u01(s, `amv|${id}`) >= CO_MOVE.alumMoveP) e.moved = 0;
    else { const L = TYPES.filter((t) => t !== "public").flatMap((t) => ["A", "B"].map((st) => [t, st])).filter(([t, st]) => !used.has(cidOf(t, st))); const p = L[Math.floor(u01(s, `amv2|${id}`) * L.length)]; e.moved = p ? { type: p[0], set: p[1] } : 0; }
  }
  if (!e.moved || used.has(cidOf(e.moved.type, e.moved.set))) return null;
  return { type: e.moved.type, set: e.moved.set, name: nameFor(s, e.moved.type, e.moved.set), who: id, moved: 1 };
}
export function referMonth(s, scenes, canStart, okTypes) { // okTypes: 12-13 회사 밖이면 공백에 맞는 칸만(move.js gapTypes)
  if (!working(s) && !s.co?.quit) return;
  if (s.t - (s.cos?.refT ?? -99) < CO_MOVE.referGap) return;
  if (typeof canStart === "function" && !canStart(s)) return;
  const used = usedCids(s);
  const C = Object.keys(s.rel || {}).filter((id) => { const c = CHAR[id], x = s.rel[id]; return c?.team && c.team !== "public" && !x.refAsk && (x.aff || 0) >= CO_MOVE.referAff && !used.has(cidOf(c.team, c.set)) && (working(s) || typeof okTypes !== "function" || okTypes(s).includes(c.team)) && !isNowMate(s, id) && TX(id).refer?.ask; });
  if (!C.length) return;
  const id = C.sort((a, b) => (s.rel[b].aff || 0) - (s.rel[a].aff || 0))[0], c = CHAR[id];
  s.rel[id].refAsk = s.t; s.cos.refT = s.t;
  const co = nameFor(s, c.team, c.set);
  scenes.push({ kind: "event", tag: "지인 추천", who: id, expr: "smile", title: `${c.name}의 연락`, text: fill(s, `${c.name}에게서 까톡이 왔다. "${TX(id).refer.ask}" ${co} ${D.COMPANY_TYPES[c.team]?.n || ""} 자리다.`), onChoose: "ct_refer", pace: "keep",
    ctTo: { type: c.team, set: c.set, name: co, who: id },
    choices: [{ t: "추천해 달라고 한다", key: "yes", eff: {}, text: "\"이력서 보내요. 내 이름 걸고 넣을게요.\"" }, { t: "지금은 괜찮다고 한다", key: "no", eff: {}, text: "\"알겠어요. 자리 또 나면 말할게요.\"" }] });
}
