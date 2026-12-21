// 12-08 가족 개편(대표 결정 docs/family_v1/(26-12-08) 가족개편_결정과자료꼴_v1.md): 아이가 '숫자'에서 '우리 가족'으로.
// - 출산 흐름: 배우자 '아이 원하는 정도'(want 원함 · half 반반 · careful 신중) → 아이 이야기 → 시도(달마다 내 나이별 확률) → 10달째 난임 장면 → 두 줄 → 초음파 → 출산 → 이름 짓기.
//   최대 3명. 쌍둥이 1.5%(아이가 0·1명일 때만 → 3명을 넘지 않는다). 셋째가 태어나면(쌍둥이로 셋이 돼도) 몇 달 뒤 '여기까지' 장면 → plan "done", 그 뒤 아이 이야기 없음.
//   임신 시작은 내 나이 44세 전. 아이 문제로는 이혼까지 가지 않는다(서운함 한 번이 끝).
// - 아이: 배우자마다 아이 후보 셋(data/kids/sp/<id>.json → GEN.KIDS.sp, 도구 tools/make_kid_sp.py). 성향 12가지(GEN.KIDS.types, 없으면 아래 기본값).
//   단계 baby 0~1 · tod 2~5 · child 6~11 · teen 12~. 단계마다 얼굴(web/img/kid/<키>.webp 2×2칸) · 말 · 사건이 바뀐다.
// - 사건: GEN.KIDS.events(data/kids/events.json). 아이마다 한 번. mile(이정표)은 그 나이 구간에서 꼭, 나머지는 무작위. famev.js 의 k_ 사건은 events.json 에 "fv:" 로 옮겨지면 거기서 빠진다.
// 저장: s.fam.plan(undefined·now·later·none·done) · s.fam.kd{ sp 지금 배우자, due 다음 아이 이야기 달, w{차례: 배우자가 원함 1/0}, tryT 시도 시작 달, ivf, ivfAsk, sad, reask, reasked,
//   twin, preg 임신 정보{g:[..], sl:[..], us 초음파 봤나, pn 몇 번째 임신}, doneT, a44, last 마지막 아이 사건 달, lastG, c40, fcg[본 가족 화보], pn }
//   s.fam.kids[i] = { id, born, name, g, sp, slot, type, face, face2, log:[{t,k,n}], seen{사건id: 달}, named, st 마지막으로 알린 단계 }
// 난수: 엔진 r 은 시도(임신 굴림)·무작위 사건에만. 배정(이름 후보·성별·성향)은 판 씨앗 해시.
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as SYN from "./syn.js";
import * as LOVE from "./love.js";
import * as SPO from "./spouse.js";
import { CHAR, jo, log, addMoney, kidAidScene, addAff } from "./core.js";
import { hashStr } from "./rng.js";
import * as CAR from "./car.js"; // 12-15 한밤 응급실 차 갈래
import * as LVE from "./leave.js"; // 12-19 여자 주인공 본인 육아휴직

// ───────── 손잡이 ─────────
export const KID = {
  max: 3, ageMax: 44, // 최대 아이 수 · 이 나이(내 나이) 전에만 임신 시작
  p: [[35, 0.25], [38, 0.18], [41, 0.12], [44, 0.07]], // [이 나이 미만, 달마다 임신 확률]
  ivfX: 1.7, ivfAt: 10, ivfCost: 300, // 난임 시술 배율 · 시도 몇 달째에 장면 · 비용(만, 물가 곱)
  twin: 0.015, preg: 10, // 쌍둥이 확률(아이 0·1명일 때만) · 임신 기간(달)
  talk: { want: [4, 9], half: [9, 18], careful: [15, 24] }, // 결혼 뒤 첫 아이 이야기까지(달)
  next: { want: [1, 0.95, 0.7], half: [1, 0.85, 0.4], careful: [0.9, 0.6, 0.15] }, // 배우자가 첫째·둘째·셋째를 원할 확률
  gap: [12, 24], doneAfter: [3, 6], // 출산 뒤 다음 이야기까지 · 셋째 뒤 '여기까지'까지(달)
  ev: { p: 0.14, gap: 3, mileGap: 2 }, // 무작위 아이 사건 달 확률 · 아이 사건 사이 최소 달 · 이정표 사이 최소 달(구간이 끝나 가면 무시)
  apCap: 4, motiveCap: 3, // 아이가 가져가는 행동력 합계 상한 · 아이 보며 힘내기 상한
};
export const STAGES = [{ k: "baby", n: "아기", from: 0 }, { k: "tod", n: "유아", from: 2 }, { k: "child", n: "어린이", from: 6 }, { k: "teen", n: "십대", from: 12 }];
export const WISH_N = { want: "아이를 빨리 갖고 싶어 한다", half: "생기면 좋겠다고 한다", careful: "아이 문제엔 신중하다" };
// 성향 기본값(GEN.KIDS.types 가 없거나 빈 칸일 때)
const TYPES0 = {
  prank: ["개구쟁이", "😜", "나 잡아 봐라!", "{k은} 열여섯에 첫 알바비로 내 생일 케이크를 샀다. 촛불은 몰래 쉰 개를 꽂았다."],
  chatter: ["수다쟁이", "🗣️", "있잖아, 있잖아", "{k은} 학교 방송부 아나운서가 됐다. 저녁 식탁의 뉴스도 여전히 {k} 담당이다."],
  neat: ["꼼꼼이", "📏", "이거 순서 틀렸어", "{k은} 내 투잡 장부를 보더니 칸을 새로 짜 줬다. 그 뒤로 장부가 한 번도 안 틀렸다."],
  artist: ["그림쟁이", "🎨", "이 색 예쁘지?", "{k이} 그린 우리 가족 그림은 아직 거실에 걸려 있다. 나만 머리가 크게 그려져 있다."],
  sporty: ["달리기 대장", "🏃", "한 판 더!", "{k은} 체육대회 계주 마지막 주자였다. 결승선에서 나를 찾아 손을 흔들었다."],
  bookworm: ["책벌레", "📚", "근데 왜?", "{k은} '왜?'를 아직도 묻는다. 요즘은 내가 대답을 못 하면 같이 찾아본다."],
  sweet: ["애교쟁이", "🥰", "{me} 최고", "{k은} 아직도 현관에서 나를 안아 준다. 키는 이제 나보다 크다."],
  stubborn: ["고집쟁이", "😤", "싫어. 내가 할 거야.", "{k은} 자기 길을 끝내 자기가 골랐다. 그 고집이 누구를 닮았는지는 모두가 안다."],
  grownup: ["의젓이", "🧸", "내가 동생 볼게", "{k은} 내가 야근하는 밤마다 동생들 숙제를 봐 줬다. 고맙다는 말은 아직 다 못 했다."],
  maker: ["발명가", "🔧", "이거 고쳐 볼까?", "{k은} 고장 난 건 뭐든 뜯어본다. 지난주엔 내 투잡 장비를 고쳐 놓았다."],
  merchant: ["꼬마 사장", "💰", "이거 얼마야?", "{k은} 중학교 바자회에서 매출 1등을 했다. 비결을 물으니 '{me} 보고 배웠지'란다."],
  shy: ["수줍이", "🌷", "(고개를 끄덕인다)", "{k은} 말 대신 쪽지를 남긴다. 냉장고 문에는 그 쪽지가 백 장쯤 붙어 있다."],
};
export const TYPE_KEYS = Object.keys(TYPES0);
const LINES0 = { // 성향 글이 없을 때 쓰는 기본 말(아기는 행동 묘사)
  baby: ["손가락을 꽉 쥐고 놓지 않는다.", "눈이 마주치자 잇몸을 보이며 웃었다.", "\"아부부, 바!\" 무언가를 열심히 설명한다.", "발가락을 입에 넣으려고 애쓴다."],
  tod: ["{me}, 이거 봐! 이거!", "나 혼자 할 수 이써!", "{sp}가 그랬는데, 비밀이야.", "오늘 칭찬 스티커 받아써."],
  child: ["{me}, 하늘은 왜 파래? 진짜로 왜?", "오늘 받아쓰기 다 맞았어. 진짜야.", "{me}는 회사 끝나고 또 일하러 가?", "나 커서 {me}처럼 사장님 할래."],
  teen: ["응. (휴대폰에서 눈을 안 뗀다)", "알아서 할게. 근데… 고마워.", "{me}, 오늘 늦어? 밥 같이 먹을까 해서.", "그거 나도 해 볼래. 투잡."],
};
const NAMES0 = { F: ["하윤", "서아", "지아", "하린", "서윤", "지우", "수아", "아린", "채아", "다온", "윤슬", "나은", "예린", "소율", "시아", "이서", "가은", "유나", "하은", "로아"], M: ["도윤", "이준", "시우", "하준", "서준", "은우", "지호", "건우", "유준", "선우", "로운", "이안", "도하", "시온", "한결", "태오", "우진", "주원", "준서", "민재"] };
const OLD_G = { 하린: "F", 서아: "F", 유나: "F", 지안: "F", 도윤: "M", 이준: "M", 시우: "M", 건우: "M" }; // 예전 아이 이름표
const STAT_T = { talk: "chatter", write: "bookworm", sense: "artist", mkt: "merchant", hands: "maker", num: "neat", charm: "sweet", career: "grownup", body: "sporty" };

// ───────── 작은 도우미 ─────────
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hn = (x) => hashStr(String(x)) >>> 0;
const hf = (x) => (hn(x) % 100000) / 100000;
const K = () => GEN.KIDS || {};
const typesD = () => K().types || {};
const M = (s, x) => { const v = x * SYN.pi(s); return Math.abs(v) < 50 ? Math.max(1, Math.round(Math.abs(v))) * Math.sign(v) : Math.round(v / 10) * 10; }; // famev.js 와 같은 물가 반영
const jong = (w) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
export const callOf = (k) => (k ? (jong(k.name) ? k.name + "이" : k.name) : "아기"); // 부르는 꼴: 하린이 · 서아
const spFar = (s) => { const H = s.hl?.[s.fam.spouse]; return !!H && H.away != null && (H.away === -1 || typeof H.away === "string" || H.away > s.t); };
const together = (s) => !!s.fam?.spouse && !spFar(s);
const meCall = (s) => (s.me?.gender === "F" ? "엄마" : "아빠"), spCall = (s) => (s.me?.gender === "F" ? "아빠" : "엄마");
const nmOf = (s) => CHAR[s.fam?.spouse]?.name || "배우자";
export const ageOf = (s, k) => (s.t - k.born) / 12;
export function stageIdx(age) { let i = 0; for (let j = 0; j < STAGES.length; j++) if (age >= STAGES[j].from) i = j; return i; }
export const stageOf = (s, k) => STAGES[stageIdx(ageOf(s, k))];
const kd = (s) => { const f = s.fam; if (!f.kd || typeof f.kd !== "object") f.kd = {}; if (f.kd.sp !== f.spouse) { f.kd = { sp: f.spouse || null, pn: f.kd.pn || 0 }; if (f.plan !== "done" || (f.kids || []).length < KID.max) f.plan = undefined; } return f.kd; }; // 12-08 QA: 재혼하면 지난 배우자와 정한 계획(여기까지 포함)은 풀린다. 아이가 셋이면 그대로
const spKids = (s, sp) => (s.fam.kids || []).filter((k) => k.sp === sp);
export function typeInfo(t) { const T = typesD()[t] || {}, Z = TYPES0[t] || TYPES0.sweet; return { k: t, name: T.name || Z[0], emoji: T.emoji || Z[1], habit: T.habit || Z[2] }; }
function spData(id) { return (K().sp || {})[id] || null; }
export function wishOf(id) { const d = spData(id); if (d?.wish && KID.talk[d.wish]) return d.wish; const m = GEN.MARRY?.types?.[id]; return m === "eager" ? "want" : m === "slow" || m === "never" ? "careful" : "half"; }
const pOf = (age) => { for (const [a, p] of KID.p) if (age < a) return p; return 0; };

// ───────── 자리표 채우기 ─────────
export function fill(s, t, k, extra = {}) {
  if (t == null) return "";
  const sib = k ? (s.fam.kids || []).filter((x) => x !== k && x.named !== false).sort((a, b) => Math.abs(a.born - k.born) - Math.abs(b.born - k.born))[0] : null;
  const c = callOf(k), sn = nmOf(s), sc = sib ? callOf(sib) : "";
  const V = { "{k이}": jo(c, "이", "가"), "{k은}": jo(c, "은", "는"), "{k을}": jo(c, "을", "를"), "{k과}": jo(c, "과", "와"), "{k의}": c + "의", "{k}": c, "{name}": k?.name || "아기",
    "{me}": meCall(s), "{sp}": spCall(s), "{spn이}": jo(sn, "이", "가"), "{spn은}": jo(sn, "은", "는"), "{spn과}": jo(sn, "과", "와"), "{spn}": sn,
    "{child}": k?.g === "M" ? "아들" : "딸", "{sib이}": sc ? jo(sc, "이", "가") : "", "{sib은}": sc ? jo(sc, "은", "는") : "", "{sib}": sc, ...extra };
  let x = String(t); for (const [a, b] of Object.entries(V)) x = x.split(a).join(b); // 긴 자리표({k이})가 짧은 것({k})보다 먼저 온다
  return x;
}

// ───────── 아이 만들기 ─────────
function archFace(spId, g, slot) {
  const c = CHAR[spId] || {}, L = c.look || {}, sk = L.skin === "s1" ? "a" : L.skin === "s2" ? "b" : L.skin ? "c" : "b";
  const hc = L.hairColor, hr = hc === "black" || !hc ? "k" : hc === "ash" || hc === "blonde" ? "l" : "w";
  return `p_${g}_${sk}_${hr}_${((hn(spId + "|kf") + slot - 1) % 3) + 1}`;
}
function myTopType(s) { const st = s.st || {}; const k = Object.keys(STAT_T).filter((q) => typeof st[q] === "number").sort((a, b) => st[b] - st[a])[0]; return STAT_T[k] || null; }
function namePool(s, g, sp) { const L = NAMES0[g] || NAMES0.F; const st = hn(`${s.seed}|${sp}|nm${g}`) % L.length; return [0, 1, 2].map((i) => L[(st + i * 7) % L.length]); }
// 12-14 인물 이름(성 뺀 이름 포함). 아이 이름 후보에서 뺀다
let TAKEN = null;
function takenNames() { if (TAKEN) return TAKEN; TAKEN = new Set(); for (const c of Object.values(CHAR)) { const n = String(c?.name || ""); if (!/^[가-힣]{2,5}$/.test(n)) continue; TAKEN.add(n); TAKEN.add(/^(남궁|황보|제갈|선우|독고|사공|서문)/.test(n) && n.length >= 4 ? n.slice(2) : n.length >= 3 ? n.slice(1) : n); } return TAKEN; }
// slot 자리 아이의 설계(이름 후보·성별·성향·얼굴). 배우자 자료가 있으면 그대로, 없으면(예전 배우자 'ex'·자료 없는 사람) 씨앗으로
export function plan(s, sp, slot) {
  const d = spData(sp)?.kids?.find((x) => x.slot === slot) || null, h = `${s.seed}|${sp}|${slot}`;
  const g = d?.g === "M" || d?.g === "F" ? d.g : hf(h + "g") < 0.5 ? "F" : "M";
  const used = new Set([...(s.fam.kids || []).map((k) => k.name), ...takenNames()]); // 12-14 다른 인물 이름(서윤=c001 등)과 겹치는 후보는 뺀다
  let names = (d?.names || []).filter((n) => /^[가-힣]{1,4}$/.test(n) && !used.has(n)); if (names.length < 3) names = [...names, ...namePool(s, g, sp + slot).filter((n) => !used.has(n) && !names.includes(n))].slice(0, 3);
  if (names.length < 3) { const L = NAMES0[g] || NAMES0.F, i0 = hn(`${s.seed}|${sp}${slot}|nm2`) % L.length; for (let i = 0; i < L.length && names.length < 3; i++) { const n = L[(i0 + i) % L.length]; if (!used.has(n) && !names.includes(n)) names.push(n); } } // 12-14 겹침을 빼고도 셋을 채운다
  if (!names.length) names = namePool(s, g, sp + slot); // 다 겹치면 예전처럼
  const sibT = new Set((s.fam.kids || []).filter((k) => k.sp === sp).map((k) => k.type));
  let type = d?.type && TYPE_KEYS.includes(d.type) ? d.type : TYPE_KEYS[hn(h + "t") % TYPE_KEYS.length];
  const heroine = !!(GEN.HEROINE || {})[sp], mine = myTopType(s); // 배우자 기질 + 내 능력치 섞기(히로인 아이는 그림과 맞춰 그대로)
  if (!heroine && mine && !sibT.has(mine) && hf(h + "mine") < 0.3) type = mine;
  else if (!heroine && typesD().merchant?.pick?.side && (s.sj?.active?.length || 0) > 0 && !sibT.has("merchant") && hf(h + "side") < 0.15) type = "merchant"; // types.json pick.side: 투잡 하는 집에 꼬마 사장이 조금 더
  const face2 = CHAR[sp] ? archFace(sp, g, slot) : `p_${g}_b_k_${(slot % 3) + 1}`;
  return { g, names, type, face: d?.face || face2, face2, habit: d?.habit || null, lines: d?.lines || null };
}
function newKid(s, sp, slot, fx) {
  const P = { ...plan(s, sp, slot), ...(fx || {}) }, n = 1 + (s.fam.kids || []).reduce((m, k) => Math.max(m, +String(k.id || "k0").slice(1) || 0), 0);
  return { id: "k" + n, born: s.t, name: P.names[0], g: P.g, sp, slot, type: P.type, face: P.face, face2: P.face2, log: [{ t: s.t, k: "born" }], seen: {}, named: false, st: 0, cand: P.names.slice(0, 3) }; // cand: 이름 후보(지은 뒤 지운다)
}
// 예전 저장의 아이({born, name}) → 새 꼴. 불러올 때(core.js fillState) 한 번
export function fix(s) {
  const f = s.fam; if (!f || !Array.isArray(f.kids)) return;
  const ks = f.kids.slice().sort((a, b) => a.born - b.born), cnt = {};
  ks.forEach((k, i) => {
    if (!k.id) k.id = "k" + (i + 1);
    if (!k.sp) k.sp = f.spouse && f.marriedT != null && k.born >= f.marriedT ? f.spouse : "ex";
    cnt[k.sp] = (cnt[k.sp] || 0) + 1; if (!k.slot) k.slot = cnt[k.sp];
    if (!k.g) k.g = OLD_G[k.name] || (hf(`${s.seed}|${k.id}|g`) < 0.5 ? "F" : "M");
    if (!k.type || !k.face) { const P = plan(s, k.sp, k.slot); if (!k.type) k.type = P.type; if (!k.face) { k.face = k.g === P.g ? P.face : P.face2.replace(/^p_[FM]_/, `p_${k.g}_`); k.face2 = P.face2.replace(/^p_[FM]_/, `p_${k.g}_`); } }
    if (!k.face2) k.face2 = k.face;
    if (!Array.isArray(k.log)) k.log = [{ t: k.born, k: "born" }];
    if (!k.seen || typeof k.seen !== "object") k.seen = {};
    if (k.named === undefined) k.named = true;
    if (k.st === undefined) k.st = stageIdx(ageOf(s, k));
  });
  if (f.kids.length >= KID.max && f.plan !== "done") f.plan = "done";
}

// ───────── 얼굴·말 (화면이 쓴다) ─────────
const imgs = () => new Set(GEN.KID_IMG?.kid || []);
export function faceKey(s, k) { const I = imgs(); if (k.face && I.has(k.face)) return k.face; if (k.face2 && I.has(k.face2)) return k.face2; return null; }
export const hasCg = (key) => (GEN.KID_IMG?.kidcg || []).includes(key);
function linesFor(s, k, st) {
  const P = spData(k.sp)?.kids?.find((x) => x.slot === k.slot), T = typesD()[k.type]?.lines?.[st] || [];
  const own = k.sp && P && P.type === k.type ? P.lines?.[st] || [] : [];
  const hasSib = (s.fam.kids || []).length > 1;
  const L = [...own, ...T].map((x) => (typeof x === "string" ? x : x && x.t && (!x.sib || hasSib) ? x.t : null)).filter(Boolean);
  return L.length ? L : LINES0[st];
}
// 이번 달 이 아이의 한마디(같은 달엔 같은 말). 아기는 행동 묘사
export function sayOf(s, k, salt = "") { const st = stageOf(s, k).k, L = linesFor(s, k, st); return fill(s, L[hn(`${s.seed}|${k.id}|${s.t}|${salt}`) % L.length], k); }
export function habitOf(s, k) { const P = spData(k.sp)?.kids?.find((x) => x.slot === k.slot); return fill(s, (P && P.type === k.type && P.habit) || typeInfo(k.type).habit, k); }
// 화면용 묶음
export function view(s) {
  const f = s.fam || {}, D0 = kd(s), kids = (f.kids || []).slice().sort((a, b) => a.born - b.born);
  return { spouse: f.spouse || null, wish: f.spouse ? wishOf(f.spouse) : null, plan: f.plan || null, trying: D0.tryT != null && f.pregnant == null,
    preg: f.pregnant != null ? { left: Math.max(0, f.pregnant - s.t), twin: !!D0.twin, g: D0.preg?.g || null, known: !!D0.preg?.us } : null,
    kids: kids.map((k) => { const a = ageOf(s, k), si = stageIdx(a); return { k, id: k.id, name: k.name, age: Math.floor(a + 1e-9), months: s.t - k.born, stage: STAGES[si], si, face: faceKey(s, k), type: typeInfo(k.type), say: sayOf(s, k), habit: habitOf(s, k), mine: k.sp === f.spouse }; }),
    canPlan: !!f.spouse && f.plan !== "done" && (f.kids || []).length < KID.max && s.age < KID.ageMax };
}
export function kidById(s, id) { return (s.fam?.kids || []).find((k) => k.id === id) || null; }
const LOG_N = { born: "태어났다", st1: "유아가 됐다", st2: "어린이가 됐다", st3: "십대가 됐다", named: "이름을 지었다", play: "같이 놀았다" };
export function logOf(s, k) { return (k.log || []).map((x) => ({ t: x.t, age: Math.max(0, Math.floor((x.t - k.born) / 12)), text: x.n || LOG_N[x.k] || x.k })); }

// ───────── 행동력·비용 (core.js 가 부른다) ─────────
export function apTake(s) { const a = (s.fam.kids || []).reduce((n, k) => { const y = ageOf(s, k); return n + (y < 1 ? 3 : y < 7 ? 2 : y < 13 ? 1 : 0); }, 0); return Math.min(KID.apCap, a); }
export function motive(s) { const n = (s.fam.kids || []).length; if (!n) return 0; return Math.min(KID.motiveCap, Math.min(3, n) + ((s.flags.familyThisMonth ?? -9) >= s.t - 1 ? 1 : 0)); }
export const SIB_CUT = [1, 0.9, 0.8]; // 둘째·셋째는 물려 쓰는 것이 많아 비용이 준다

// ───────── 계획(가족 화면 '아이 계획' 줄) ─────────
export function setPlan(s, v) {
  const f = s.fam, D0 = kd(s), n = (f.kids || []).length;
  if (!f.spouse) return { ok: false, msg: "배우자가 있어야 아이 계획을 세울 수 있어요" };
  if (f.plan === "done" || n >= KID.max) return { ok: false, msg: "우리 가족은 이걸로 충분하다고 정했어요" };
  if (v === "now") {
    if (s.age >= KID.ageMax) return { ok: false, msg: `임신은 ${KID.ageMax}세 전까지만 시작할 수 있어요` };
    if (f.pregnant != null) return { ok: false, msg: "아기를 기다리는 중이에요" };
    if (D0.tryT != null) return { ok: true, msg: "이미 아이를 기다리는 중이에요" };
    if (spWants(s, n)) { f.plan = "now"; D0.tryT = s.t; log(s, "아이를 갖기로 했다.", "life"); return { ok: true, msg: `${nmOf(s)}도 같은 마음이었다. 이번 달부터 아이를 기다린다` }; }
    return { ok: true, msg: "", sc: persuadeScene(s) };
  }
  if (v === "later") { f.plan = "later"; D0.tryT = null; D0.due = s.t + 12; return { ok: true, msg: "1년 뒤에 다시 이야기하기로 했다" }; }
  if (v === "none") { f.plan = "none"; D0.tryT = null; const L = []; if (wishOf(f.spouse) === "want" && !D0.sad) { D0.sad = 1; D0.reask = s.t + 12; f.happy = clamp(f.happy - 6, 0, 100); L.push("가족 행복 −6"); } return { ok: true, msg: ["지금 이대로가 좋다고 정했다", ...L].join(" · ") }; }
  return { ok: false, msg: "" };
}
function spWants(s, n) { const D0 = kd(s), w = (D0.w = D0.w || {}); if (w[n] === undefined) w[n] = hf(`${s.seed}|${s.fam.spouse}|want${n}`) < (KID.next[wishOf(s.fam.spouse)] || KID.next.half)[Math.min(n, 2)] ? 1 : 0; return !!w[n]; }

// ───────── 장면 글(출산 흐름, 12-08 엔진 담당) ─────────
const ev = (o) => ({ kind: "event", tag: "우리 가족", pace: "keep", stem: "ppl", who: undefined, ...o });
export function stale(s, sc) { if (sc?.onChoose === "kd_name") return false; return !s.fam?.spouse || (sc?.kdSp !== undefined && sc.kdSp !== s.fam.spouse); } // 12-08 QA: 미뤄진 아이 장면이 이혼·재혼 뒤에 뜨지 않게(core.js famStale). 이름 짓기는 늘 남긴다
function talkScene(s, n, kind) {
  const nm = nmOf(s), I = jo(nm, "이", "가"), w = wishOf(s.fam.spouse), k1 = (s.fam.kids || []).slice().sort((a, b) => a.born - b.born)[0];
  let title = n === 0 ? "아이 이야기" : n === 1 ? "둘째 이야기" : "셋째 이야기", text;
  if (kind === "reask") { title = "한 번만 더"; text = `조카 돌잔치에서 돌아오는 차 안. ${I} 창밖을 보다가 말했다. "지난번 얘기, 한 번만 더 해도 돼? 아직 마음이 남아 있어서."`; }
  else if (n === 0) text = w === "want" ? `저녁 설거지를 하던 ${I} 고무장갑을 낀 채 돌아섰다. "있잖아, 나 우리 닮은 아이 보고 싶어. 되도록 빨리." 말끝에 웃음이 묻어 있었다.`
    : w === "careful" ? `${I} 머그잔을 두 손으로 감싸고 한참 망설였다. "아이 얘기… 나 아직 조금 무서워. 그래도 당신 생각은 듣고 싶어."`
    : `주말 아침, ${I} 놀이터 쪽 창밖을 보다가 말했다. "우리도 언젠가는 아이 있으면 좋겠다. 당신은 어때?"`;
  else if (n === 1) text = `첫째를 재우고 나온 ${I} 거실 바닥에 앉았다. "${k1 ? jo(callOf(k1), "이", "가") : "아이가"} 혼자 노는 거 보면… 동생 있으면 좋겠다 싶어. 둘째, 어때?"`;
  else text = `아이 둘이 잠든 방문을 살며시 닫고 ${I} 속삭였다. "미쳤다고 해도 돼. 나… 하나 더 보고 싶어."`;
  const careful0 = n === 0 && w === "careful" && kind !== "reask";
  const c0 = careful0 ? { t: "천천히, 둘이 같이 해 보자고 한다", check: { stat: "talk", dc: 30 }, ok: { text: "\"당신이랑이면 해 볼 수 있을 것 같아.\" 잔을 내려놓고 내 손을 잡았다.", eff: { family: 8 } }, ng: { text: "\"조금만… 조금만 더 생각해 볼게.\" 대신 그날은 같이 오래 산책을 했다.", eff: { family: 3 } } }
    : { t: n === 2 ? "그래, 우리 셋째 가 보자" : "그래, 우리 가져 보자", eff: { family: 8 }, text: w === "want" && n === 0 ? "\"진짜지?\" 고무장갑 낀 손으로 나를 안았다. 등이 축축해졌다. 좋았다." : "손가락을 걸었다. 달력 귀퉁이에 작은 하트가 하나 생겼다." };
  return ev({ who: s.fam.spouse, expr: "blush", title, text, onChoose: "kd_talk", kdN: n, kdKind: kind || "", choices: [c0,
    { t: "1년만 더 지금처럼 지내자", eff: { family: w === "want" ? -2 : 0 }, text: "\"그래, 1년. 대신 그동안 실컷 놀자.\" 여행 앱을 바로 켰다." },
    { t: n === 0 ? "우리 둘이면 충분하지 않을까" : "지금 우리면 충분해", eff: {}, text: w === "want" ? "\"…그래.\" 웃었지만 그날 밤 조금 오래 뒤척였다." : "\"응, 지금도 좋아.\" 소파에 나란히 기대 드라마를 마저 봤다." }] });
}
function persuadeScene(s) {
  const nm = nmOf(s), n = (s.fam.kids || []).length;
  return ev({ who: s.fam.spouse, expr: "neutral", title: "내가 먼저 꺼낸 이야기", text: `식탁에서 내가 먼저 말을 꺼냈다. "우리… ${n ? "아이 하나 더" : "아이"} 생각해 볼래?" ${jo(nm, "이", "가")} 숟가락을 내려놓고 나를 봤다.`, onChoose: "kd_pers",
    choices: [{ t: "왜 그런 마음이 들었는지 천천히 이야기한다", check: { stat: "talk", dc: 40 }, ok: { text: "\"그렇게까지 생각했구나.\" 한참 듣던 얼굴이 풀렸다. \"해 보자, 우리.\"", eff: { family: 6 } }, ng: { text: "\"지금은 자신이 없어. 조금만 기다려 줘.\" 대신 내 손을 꼭 잡았다.", eff: { family: 2 } } },
      { t: "당신 마음이 먼저야. 기다릴게", eff: { family: 4 }, text: "\"고마워.\" 그 말에 나도 마음이 편해졌다." }] });
}
function ivfScene(s) {
  const nm = nmOf(s), c = M(s, KID.ivfCost), n = (s.fam.kids || []).length;
  return ev({ who: s.fam.spouse, expr: "sad", title: "열 달째 한 줄", text: `달력에 동그라미만 열 개째다. ${jo(nm, "이", "가")} 테스트기를 조용히 휴지통에 넣고 애써 웃었다. "요즘은 병원 도움 받는 사람도 많대. 우리도… 가 볼까?"`, onChoose: "kd_ivf",
    choices: [{ t: `같이 병원에 가 본다(${c}만)`, cost: c, eff: { cash: -c, cashAs: "난임 병원", hp: -6, mental: -4, family: 4 }, text: "검사, 주사, 기다림. 대기실에서 서로 손을 꽉 잡고 있었다. 다음 달부터 가능성이 높아진다." },
      { t: "조급해하지 말고 조금 더 기다리자", eff: { mental: 2, family: 2 }, text: "\"그래, 서두르지 말자.\" 그날 저녁엔 오랜만에 둘이 영화를 봤다." },
      { t: n ? "지금 우리 가족이면 충분해" : "둘이어도 우리는 가족이야", eff: { family: 5, mental: 3 }, text: "\"응. 지금 우리도 충분히 좋은 가족이야.\" 그 말에 둘 다 조금 울었다." }] });
}
function twoLineScene(s) {
  const nm = nmOf(s), n = (s.fam.kids || []).length;
  if (pgOn() && meF(s)) return ev({ who: s.fam.spouse, expr: "blush", title: "두 줄", text: n ? `이번엔 웃음부터 났다. 화장실 선반 위 테스트기에 선명한 두 줄. 사진을 찍어 ${nm}에게 보냈다. 답장은 느낌표 열 개와 한 줄이었다. "우리 가족, 한 명 더."` : `화장실 문을 잠그고 삼 분을 셌다. 테스트기에 선명한 두 줄. 문을 열자 ${jo(nm, "이", "가")} 서 있었다. 말보다 먼저 테스트기를 내밀었다. 머릿속에 기쁨과 계산기가 동시에 켜졌다.`, onChoose: "kd_x", // 12-19 여자 주인공판(내가 임신한다)
    choices: [{ t: "일을 줄이고 몸부터 챙긴다", eff: { family: 10, mental: 5, ap: -1 }, text: "병원은 늘 둘이 갔다. 초음파 속 작은 심장 소리에 둘 다 울었다.", x: { famTime: 1 } },
      { t: "태어나기 전에 바짝 벌어 둔다", eff: { cash: M(s, 150), cashAs: "출산 전 부업", hp: -8, family: 2 }, text: `통장은 든든해졌다. 밤늦게 돌아와 누우면 ${jo(nm, "이", "가")} 내 배에 손을 얹고 하루 이야기를 들려줬다.` }] });
  return ev({ who: s.fam.spouse, expr: "blush", title: "두 줄", text: n ? `이번엔 둘 다 웃음부터 났다. 화장실 선반 위 테스트기에 선명한 두 줄. ${jo(nm, "이", "가")} 테스트기를 사진으로 찍어 두었다. "우리 가족, 한 명 더."` : `화장실에서 ${jo(nm, "이", "가")} 나를 불렀다. 목소리가 떨렸다. 테스트기에 선명한 두 줄. 머릿속에 기쁨과 계산기가 동시에 켜졌다.`, onChoose: "kd_x",
    choices: [{ t: "일을 줄이고 곁에 있는다", eff: { family: 10, mental: 5, ap: -1 }, text: "병원은 늘 둘이 갔다. 초음파 속 작은 심장 소리에 둘 다 울었다.", x: { famTime: 1 } },
      { t: "태어나기 전에 바짝 벌어 둔다", eff: { cash: M(s, 150), cashAs: "출산 전 부업", hp: -8, family: 2 }, text: "통장은 든든해졌다. 밤늦게 돌아오면 배 위에 손을 얹고 하루 이야기를 했다." }] });
}
function usScene(s) {
  const nm = nmOf(s), P = kd(s).preg || {}, G = P.g || [], tw = G.length > 1, gw = (g) => (g === "M" ? "아들" : "딸");
  const what = tw ? (G[0] === G[1] ? `${gw(G[0])} 쌍둥이` : "딸 하나, 아들 하나") : gw(G[0]);
  return ev({ who: s.fam.spouse, expr: "smile", title: tw ? "심장이 두 개" : "초음파", text: tw ? `${jo(nm, "과", "와")} 나란히 앉은 진료실. 의사가 화면을 한참 보더니 웃었다. "어… 심장이 두 개네요. 쌍둥이예요. ${what}." ${jo(nm, "이", "가")} 내 팔을 꽉 잡았다.` : `${jo(nm, "과", "와")} 나란히 앉은 진료실. 화면 속 작은 심장이 콩콩 뛴다. 의사가 웃으며 말했다. "${what}이네요. 아주 씩씩해요."`, onChoose: "kd_x",
    choices: [{ t: tw ? "태명을 둘 짓자" : "태명을 짓자", eff: { family: 5, mental: 3 }, text: tw ? "'콩이'와 '팥이'. 이름부터 사이가 좋다." : "태명은 '콩콩이'. 둘이 동시에 같은 이름을 말해서 한참 웃었다.", x: { famTime: 1 } },
      { t: "벌써 육아용품 목록을 짠다", eff: { mental: 2, stat: { num: 0.3 } }, text: `표가 세 장이 됐다. ${jo(nm, "이", "가")} 웃으며 고개를 저었다. "아기 오기 전에 당신부터 지치겠다."` }] });
}
// ───────── 12-19 임신 화보 3단계(스위치 D.BABY_LEAVE_ON) ─────────
// 남은 달 7 이하 · 5 이하(초음파 장면에 그림만) · 2 이하. 첫 임신은 셋 다, 그 뒤 임신은 마지막 것만 다시.
// 그림: 아내판 = 개인 컷 img/lv/<id>_preg1~3.webp(lvCut, 본 것은 s.lvSeen → 앨범) · 여자 주인공판 = img/kidcg/pg_<얼굴>_1~3.webp(obImg) · 출산 날 pg_<얼굴>_birth.
// 그림이 없으면(빌드 목록 LV_CUTS·KID_IMG 에 없으면) 글 장면만 뜬다. 본 단계는 s.fam.kd.preg.ph(0~3)
const pgOn = () => !!D.BABY_LEAVE_ON;
const meF = (s) => s.me?.gender === "F";
const pgKey = (s, k) => { const av = /^pF\d+$/.test(s.me?.avatar || "") ? s.me.avatar : "pF1", key = `pg_${av}_${k}`; return hasCg(key) ? `img/kidcg/${key}.webp` : null; }; // 얼굴을 안 고른 판은 화면과 같이 첫 얼굴(pF1)
const firstPreg = (s) => (meF(s) ? (s.fam.kids || []).length === 0 : spKids(s, s.fam.spouse).length === 0);
function pgArt(s, sc, n) {
  if (!sc) return sc;
  if (meF(s)) { const p = pgKey(s, n); if (p && !sc.obImg) sc.obImg = p; return sc; }
  const sp = s.fam.spouse, p = LOVE.cutPath(sp, "preg" + n); if (!p || sc.lvCut) return sc;
  s.lvSeen = s.lvSeen || {}; if (s.lvSeen[`${sp}_preg${n}`] == null) s.lvSeen[`${sp}_preg${n}`] = s.t;
  sc.lvCut = p; return sc;
}
function pregScene(s, n) {
  const nm = nmOf(s), I = jo(nm, "이", "가"), F = meF(s), kn = (s.fam.kids || []).length, K1 = (s.fam.kids || []).filter((k) => k.named !== false).sort((a, b) => a.born - b.born)[0];
  const work = !(s.co?.quit || s.co?.fired), c = M(s, 30), c2 = M(s, 5);
  if (n === 1) return ev({ who: F ? undefined : s.fam.spouse, expr: "smile", title: "입덧", kdSp: s.fam.spouse, onChoose: "kd_x",
    text: F ? `${work ? "출근길 지하철에서 손잡이를 잡고 눈을 감았다. 속이 울렁거려 두 정거장 먼저 내렸다." : "아침부터 속이 울렁거려 밥 냄새도 맡기 힘들다."} 집에 와 거울 앞에 옆으로 서 본다. 아직 아무 티도 안 난다. 그런데 손은 자꾸 배로 간다.`
      : `${I} 식탁 건너편에서 초음파 사진을 내밀었다. 아직 콩알만 한 점 하나다. "냄새 때문에 밥은 못 먹겠는데, 이건 자꾸 보게 돼." 헐렁한 니트 위로 한 손이 배에 가 있었다.`,
    choices: F ? [{ t: "오늘은 일찍 눕는다", eff: { hp: 4, mental: 2 }, text: "눕자마자 잠들었다. 알람은 평소보다 삼십 분 늦게 맞췄다." },
      { t: `먹을 수 있는 걸 찾아 쟁여 둔다(${c2}만)`, cost: c2, eff: { cash: -c2, cashAs: "입덧 간식", mental: 3, family: 2 }, text: "크래커와 탄산수. 겨우 찾은 조합을 한 상자 사 두었다." }]
      : [{ t: "먹을 수 있는 걸 찾아 온 동네를 돈다", eff: { hp: -3, family: 6, mental: 2 }, text: "새벽 한 시에 구한 건 복숭아 통조림이었다. 반 통을 비우고 잠든 얼굴을 한참 봤다.", x: { famTime: 1 } },
        { t: "집안일을 내가 다 맡는다", eff: { ap: -1, family: 5 }, text: "설거지, 빨래, 분리수거. 다음 달은 손이 조금 모자라겠다. 그래도 괜찮다." }] });
  const sib = kn && K1 ? ` ${jo(callOf(K1), "이", "가")} 가방 맨 위에 제 인형을 하나 넣어 두었다.` : "";
  return ev({ who: F ? undefined : s.fam.spouse, expr: "smile", title: "출산 가방", kdSp: s.fam.spouse, onChoose: "kd_x",
    text: F ? `거울 속 배가 이제 발끝을 가린다. 양말은 앉아서 신는다. 현관 옆에는 다 싼 가방이 놓여 있다.${sib}${work ? " 회사 인수인계 문서는 어제 넘겼다." : ""} 남은 건 기다리는 일뿐이다.`
      : `아기 방 바닥에 가방이 열려 있다. ${I} 배냇저고리를 개다가 허리를 짚고 돌아봤다. 배가 이제 발끝을 가린다.${sib} "가방은 다 쌌는데, 마음은 아직 덜 쌌어."`,
    choices: F ? [{ t: `남은 준비물을 채운다(${c}만)`, cost: c, eff: { cash: -c, cashAs: "출산 준비", family: 4, mental: 2 }, text: "기저귀, 손수건, 카시트. 목록에 줄이 다 그어졌다." },
      { t: "오늘은 아무것도 안 한다", eff: { hp: 5, mental: 3 }, text: "소파에 누워 태동을 셌다. 왼쪽 갈비뼈 아래가 단골 자리다." }]
      : [{ t: `남은 준비물을 같이 채운다(${c}만)`, cost: c, eff: { cash: -c, cashAs: "출산 준비", family: 5, mental: 2 }, text: "기저귀, 손수건, 카시트. 목록에 줄이 다 그어졌다.", x: { famTime: 1 } },
        { t: "병원 가는 길을 같이 걸어 본다", eff: { family: 4, mental: 3 }, text: "천천히 걸어 십오 분. 돌아오는 길에 붕어빵을 나눠 먹었다.", x: { famTime: 1 } }] });
}
// 임신 중 달마다: 단계 화보 장면(초음파 단계는 month 의 초음파 줄이 그림만 붙인다)
function pregStage(s, scenes) {
  const f = s.fam, P = kd(s).preg; if (!pgOn() || !P || f.pregnant == null) return;
  const left = f.pregnant - s.t;
  if (P.ph == null) P.ph = left <= 2 ? 3 : left <= 5 ? 2 : left <= 7 ? 1 : 0; // 예전 저장(임신 중에 저장된 판): 지난 단계는 건너뛴다
  const home = meF(s) || together(s); // 아내판은 같이 사는 달에만(주말부부 달은 건너뛴다)
  if (P.ph < 1 && left <= 7) { P.ph = 1; if (home && firstPreg(s)) scenes.push(pgArt(s, pregScene(s, 1), 1)); }
  if (P.ph < 3 && left <= 2) { P.ph = 3; if (home) scenes.push(pgArt(s, pregScene(s, 3), 3)); }
}
function nameScene(s, k, i, n) {
  const nm = nmOf(s), P = plan(s, k.sp, k.slot), L = (k.cand || P.names).slice(0, 3), gw = k.g === "M" ? "아들" : "딸";
  k.cand = L;
  return ev({ who: s.fam.spouse, expr: "smile", now: true, title: n > 1 ? `이름 짓기 · ${i === 0 ? "먼저 나온 아이" : "동생"}` : "이름 짓기", text: `${jo(nm, "이", "가")} ${gw}을 안고 수첩을 펼쳤다. 몇 달 동안 둘이 적어 둔 이름들. "얼굴 보니까 알겠어. 이 아이는… 어떤 이름이 좋을까?"`, onChoose: "kd_name", kidName: { id: k.id, names: L },
    choices: [...L.map((x) => ({ t: x, eff: {}, text: `"${x}." 불러 보니 아이가 내 손가락을 꽉 쥐었다.` })), { t: "내가 직접 지을래", custom: true, eff: {}, text: "오래 생각해 둔 이름을 불러 주었다. 아이가 하품을 했다. 마음에 든다는 뜻이다." }] });
}
function doneScene(s) {
  const nm = nmOf(s);
  return ev({ who: s.fam.spouse, expr: "smile", title: "여기까지", text: `셋째를 겨우 재운 밤. 거실은 장난감 지뢰밭이다. ${jo(nm, "이", "가")} 블록 하나를 밟고 비명을 삼키더니 소파에 털썩 앉았다. "우리… 이제 셋 키우기도 바쁘다, 그치?" 둘 다 웃음이 터졌다.`, onChoose: "kd_done",
    choices: [{ t: "응, 우리 다섯이 딱 좋아", eff: { family: 6, mental: 4 }, text: "손을 잡고 아이 방을 들여다봤다. 고른 숨소리가 셋. 이걸로 충분하다.", x: { famTime: 1 } },
      { t: "\"다음 생엔 넷?\" 하고 농담한다", eff: { family: 6, mental: 4 }, text: "\"다음 생에 다시 물어봐.\" 베개가 날아왔다. 웃다가 둘 다 소파에서 잠들었다.", x: { famTime: 1 } }] });
}
function famPhotoScene(s, key) {
  const nm = nmOf(s), K1 = (s.fam.kids || []).slice().sort((a, b) => a.born - b.born)[0];
  return ev({ who: s.fam.spouse, expr: "smile", title: "올해의 가족사진", obImg: `img/kidcg/${key}.webp`, text: `사진관 의자에 ${jo(nm, "이", "가")} 앉고 아이들이 그 옆에 섰다. 사진사가 "자, 다 같이 김치!" 하자 ${K1 ? jo(callOf(K1), "이", "가") : "아이가"} "치즈!" 하고 외쳤다. 세 번을 다시 찍었다.`, onChoose: "kd_x",
    choices: [{ t: "거실에 크게 걸자", eff: { cash: -M(s, 20), cashAs: "가족사진", family: 6, mental: 3 }, text: "현관에서 제일 잘 보이는 자리에 걸었다. 손님이 오면 다들 그 앞에서 멈춘다.", x: { famTime: 1 } },
      { t: "휴대폰 배경 화면으로", eff: { family: 4, mental: 2 }, text: "회의 중에 화면이 켜질 때마다 웃음이 난다." }] });
}
function slot46Scene(s) { // 40대 달력 46세 자리(cal40 kidslot)에 아이 사건 자료가 없을 때
  const K1 = (s.fam.kids || []).slice().sort((a, b) => a.born - b.born)[0]; if (!K1) return null;
  const teen = ageOf(s, K1) >= 12;
  return ev({ title: teen ? "열여섯의 밤 산책" : "둘만의 토요일", text: teen ? fill(s, "{k이} 웬일로 먼저 말했다. \"{me}, 편의점 갈 건데 같이 갈래?\" 아파트 단지를 두 바퀴 도는 동안 {k은} 학교 이야기를 조금, 친구 이야기를 많이 했다.", K1) : fill(s, "{k이} 달력에 동그라미를 쳐 두었다. '{me}랑 둘만 노는 날.' 오늘은 투잡도 회사도 없다.", K1), onChoose: "kd_ev", kid: K1.id, evId: "kd_46",
    choices: [{ t: "끝까지 듣기만 한다", eff: { family: 8, mental: 5 }, text: fill(s, "헤어질 때 {k이} 말했다. \"{me}, 다음에 또 가자.\" 그 한마디로 한 해가 다 괜찮아졌다.", K1), x: { famTime: 1 } },
      { t: "내 이야기도 하나 꺼낸다", check: { stat: "talk", dc: 35 }, ok: { text: fill(s, "투잡 첫 달 망한 이야기에 {k이} 배를 잡고 웃었다. \"{me}도 그랬어?\"", K1), eff: { family: 8, mental: 4 }, x: { famTime: 1 } }, ng: { text: "잔소리처럼 들렸나 보다. 그래도 끝까지 같이 걸었다.", eff: { family: 3 } } }] });
}

// ───────── 달마다(core.js peopleMonth 의 가족 줄에서) ─────────
// 결혼한 동안: 아이 이야기·시도·임신·출산·'여기까지'
export function month(s, r, scenes, notes) {
  const f = s.fam; if (!f.spouse) return; const D0 = kd(s), n = (f.kids || []).length;
  // 출산
  if (f.pregnant != null && s.t >= f.pregnant) return birth(s, r, scenes, notes);
  if (f.pregnant != null) { // 임신 중: 5달쯤 남았을 때 초음파
    if (D0.preg && !D0.preg.us && f.pregnant - s.t <= 5) { D0.preg.us = 1; const U = !D0.twin && (K().events || []).find((e) => e?.id === "ke_ultra" && e.choices?.length);
      const pk = U && { pre: true, id: "pre", name: "", g: D0.preg.g?.[0] || "F", type: D0.preg.ty?.[0] || "sweet", sp: f.spouse, slot: D0.preg.sl?.[0] || 1, born: f.pregnant, seen: {} };
      const sc = U && together(s) ? evScene(s, U, pk) : null; const us = sc ? { ...sc, tag: "우리 가족 · 초음파", pace: "keep" } : usScene(s); // 글 담당의 ke_ultra(쌍둥이는 엔진 장면)
      if (pgOn()) { D0.preg.ph = Math.max(D0.preg.ph || 0, 2); if (firstPreg(s) && (meF(s) || together(s))) pgArt(s, us, 2); } // 12-19 임신 화보 2단계: 초음파 장면에 그림만 붙인다
      scenes.push(us); }
    try { pregStage(s, scenes); } catch (e) { console.warn("[임신 화보]", e); } // 12-19 임신 화보 1·3단계
    return;
  }
  if (f.plan === "done") return;
  if (n >= KID.max) { if (D0.doneT != null && s.t >= D0.doneT) { scenes.push(doneScene(s)); D0.doneT = null; } else if (D0.doneT == null) f.plan = "done"; return; }
  if (spFar(s)) { if (D0.tryT != null) D0.tryT++; if (D0.due != null) D0.due++; return; } // 12-21 배우자가 멀리 있는 동안은 아이 시도·아이 이야기를 멈춘다(돌아오면 이어서)
  // 시도 중
  if (D0.tryT != null) {
    if (s.age >= KID.ageMax) { D0.tryT = null; if (!D0.a44) { D0.a44 = 1; notes.push(n ? `마흔넷. 아이 계획은 여기까지 하기로 했다. 지금 우리 아이들이면 충분하다.` : `마흔넷. 아이 계획은 여기서 내려놓기로 했다. 둘이서도 충분히 가족이다.`); } return; }
    const m = s.t - D0.tryT;
    if (m >= KID.ivfAt && !D0.ivfAsk) { D0.ivfAsk = 1; scenes.push(ivfScene(s)); return; }
    if (r.chance(Math.min(0.6, pOf(s.age) * (D0.ivf ? KID.ivfX : 1)))) { conceive(s, KID.preg - 1); scenes.push(twoLineScene(s)); }
    return;
  }
  if (s.age >= KID.ageMax) return;
  // 첫 이야기 날짜
  if (D0.due == null && !D0.tTalk) { const L = KID.talk[wishOf(f.spouse)] || KID.talk.half; D0.due = (f.marriedT ?? s.t) + L[0] + (hn(`${s.seed}|${f.spouse}|due`) % (L[1] - L[0] + 1)); if ((s.flags.noKidUntil ?? -1) > D0.due) D0.due = s.flags.noKidUntil; }
  // 미뤘던 '우리 둘이면'에 한 번 더(원하는 배우자만)
  if (f.plan === "none") { if (D0.reask != null && !D0.reasked && s.t >= D0.reask) { D0.reasked = 1; scenes.push(talkScene(s, n, "reask")); } return; }
  if (D0.due != null && s.t >= D0.due) { D0.due = null; D0.tTalk = s.t; if (n === 0 || spWants(s, n)) scenes.push(talkScene(s, n)); }
}
export function conceive(s, months) {
  const f = s.fam, D0 = kd(s), n = (f.kids || []).length; if (f.pregnant != null || n >= KID.max) return false;
  f.pregnant = s.t + months; D0.tryT = null; D0.pn = (D0.pn || 0) + 1;
  const tw = n <= 1 && hf(`${s.seed}|twin|${D0.pn}|${s.t}`) < KID.twin, sl = spKids(s, f.spouse).length + 1, sls = tw ? [sl, sl + 1] : [sl];
  const pl = sls.map((x) => plan(s, f.spouse, x)); // 임신하는 순간 자리·성별·성향·얼굴이 정해진다(초음파 사건이 {child}·성향 줄을 쓴다)
  D0.twin = tw ? 1 : 0; D0.preg = { g: pl.map((x) => x.g), sl: sls, ty: pl.map((x) => x.type), fc: pl.map((x) => [x.face, x.face2]), us: 0, pn: D0.pn, ...(pgOn() ? { ph: 0 } : {}) };
  return true;
}
// 장면 '두 줄'(scenes.json life_pregnancy)이 아이 없는 판에 뜰 수 있는지: 계획을 접었거나 나이가 넘었으면 안 뜬다
export const surpriseOk = (s) => !!s.fam?.spouse && s.fam.pregnant == null && !(s.fam.kids || []).length && !["none", "done"].includes(s.fam.plan) && s.age < KID.ageMax;
function birth(s, r, scenes, notes) {
  const f = s.fam, D0 = kd(s), P = D0.preg || { sl: [spKids(s, f.spouse).length + 1] };
  f.pregnant = null; const born = [];
  P.sl.slice(0, KID.max - f.kids.length).forEach((sl, i) => { const fx = {}; if (P.g?.[i]) fx.g = P.g[i]; if (P.ty?.[i]) fx.type = P.ty[i]; if (P.fc?.[i]) { fx.face = P.fc[i][0]; fx.face2 = P.fc[i][1]; }
    const k = newKid(s, f.spouse, sl, fx); if (i === 0 && P.seen) for (const [q, v] of Object.entries(P.seen)) { k.seen[q] = v; k.log.push({ t: v, k: "ev", n: q === "ke_ultra" ? "초음파로 처음 만났다" : "태어나기 전" }); } f.kids.push(k); born.push(k); });
  D0.preg = null; D0.twin = 0;
  if (s.seen.life_postpartum !== undefined && !s.flags.ppUsed) s.flags.ppUsed = s.t; else { const c = 300 * born.length; s.cash -= c; addMoney(s, "exp", "출산·산후조리", c); }
  f.happy = clamp(f.happy + 20, 0, 100);
  const n = f.kids.length, nm = nmOf(s), tw = born.length > 1;
  const sjOn = (s.sj?.active || []).length > 0, lost = sjOn ? "투잡에 쓰던 시간" : "잠자던 시간"; // 12-13 투잡이 없는 판
  const text = tw ? `새벽 네 시, 울음소리가 두 번 났다. ${pgOn() && meF(s) ? `${jo(nm, "이", "가")} 내 손을 잡고 울다가 웃었다.` : `${jo(nm, "이", "가")} 지친 얼굴로 웃었다.`} "한 번에 둘이야, 우리." ${lost}이 통째로 사라졌다. 그런데 이상하게 힘이 난다.`
    : n === 1 ? `새벽 3시 수유, 새벽 5시 기저귀. ${lost}이 사라졌다. 그런데 이상하게 힘이 난다.`
    : n === 2 ? `둘째가 왔다. 첫째가 까치발로 침대를 들여다보며 속삭였다. "내 동생이야?" 손이 두 배로 바빠졌다. 웃음도 두 배다.`
    : `셋째. 이제 식탁 의자가 다섯 개다. ${jo(nm, "이", "가")} 아기를 안고 말했다. "얘 얼굴 좀 봐. 형아·누나 다 닮았어."`;
  { const kc = n === born.length && D.LOVE_TENSION_ON ? LOVE.cutFor(s, f.spouse, "kid") : null; const bp = pgOn() && meF(s) ? pgKey(s, "birth") : null; // 12-19 여자 주인공 출산 날 화보(img/kidcg/pg_<얼굴>_birth.webp, 없으면 지금 공통 화보)
    scenes.push({ kind: "story", title: "아이가 태어났다", text, choices: [{ t: "계속", eff: {}, text: "" }], ...(kc ? { lvCut: kc, who: f.spouse } : {}), ...(bp ? { obImg: bp, obOnly: 1, tag: "우리 가족" } : {}) }); }
  born.forEach((k, i) => scenes.push(nameScene(s, k, i, born.length)));
  log(s, tw ? "쌍둥이가 태어났다." : `${n === 1 ? "첫째" : n === 2 ? "둘째" : "셋째"}가 태어났다.`, "life");
  try { const ln = pgOn() && meF(s) ? LVE.onBirth(s) : SPO.onBirth(s); if (ln) notes.push(ln); } catch (e) { console.warn(e); } // 12-19 여자 주인공 판은 본인이 쉰다(회사에 안 다니면 휴직 없음 · 남편은 쉬지 않는다)
  { const A = D.KID_AID; let amt = 0; for (let j = n - born.length; j < n; j++) amt += A.birth[Math.min(j, A.birth.length - 1)] || 0;
    if (amt) { s.cash += amt; addMoney(s, "inc", "출산 지원금", amt); }
    if (n === born.length) notes.push(`나라 지원: 출산 지원금 +${amt}만 · 부모 급여 달마다 ${A.parent[0]}만(첫돌까지, 그다음 한 해는 ${A.parent[1]}만) · 아동 수당 달마다 ${A.child}만(${A.childTo}세 전까지)`);
    if (n >= 3 && n - born.length < 3) notes.push(`${n - born.length < 2 ? "다자녀 가구가 됐다 · " : "셋째 "}출산 지원금 +${amt}만 · 다자녀 수당 달마다 ${A.multi3 ?? A.multi}만${n - born.length < 2 ? "(막내가 " + A.multiTo + "세가 될 때까지)" : "으로 오른다"}`); // 12-08 QA: 쌍둥이로 1→3명이면 둘째 장면(40만) 대신 이 알림
    else if (n >= 2 && n - born.length < 2) scenes.push(kidAidScene(s, amt)); }
  if (n >= KID.max) { D0.doneT = s.t + KID.doneAfter[0] + (hn(`${s.seed}|done`) % (KID.doneAfter[1] - KID.doneAfter[0] + 1)); f.plan = undefined; }
  else { f.plan = undefined; D0.due = s.t + KID.gap[0] + (hn(`${s.seed}|gap|${n}`) % (KID.gap[1] - KID.gap[0] + 1)); D0.ivf = false; D0.ivfAsk = 0; D0.tTalk = 0; }
}

// ───────── 아이가 자란다(결혼 여부와 상관없이 달마다) ─────────
export function grow(s, r, scenes, notes) {
  const f = s.fam; if (!f || !(f.kids || []).length) return;
  for (const k of f.kids) { const si = stageIdx(ageOf(s, k)); if (k.st === undefined) k.st = si; if (si > k.st) { k.st = si; (k.log = k.log || []).push({ t: s.t, k: "st" + si }); if (k.named !== false) notes.push(`${jo(callOf(k), "이", "가")} ${STAGES[si].n}가 됐어요 · 성장 앨범 ${si + 1}/4`); } }
  if (s.over || s.ended) return;
  if (!together(s)) { if (D.LGD_ON && f.spouse && spFar(s)) evMonth(s, r, scenes, true); return; } // 12-08 묶음 D: 주말부부(배우자가 멀리)여도 배우자 없이 되는 아이 사건은 뜬다(이정표가 판의 35% 아이-달에서 멈추던 것)
  famPhoto(s, scenes);
  evMonth(s, r, scenes);
}
function famPhoto(s, scenes) { // 히로인 가족 화보: 둘째 3세쯤(f_<id>_2) · 셋째 2세쯤(f_<id>_3)
  const f = s.fam, D0 = kd(s), sp = f.spouse, mine = spKids(s, sp).sort((a, b) => a.born - b.born); D0.fcg = D0.fcg || [];
  for (const [n, a] of [[2, 3], [3, 2]]) { const key = `f_${sp}_${n}`; if (mine.length >= n && !D0.fcg.includes(key) && hasCg(key) && ageOf(s, mine[n - 1]) >= a && !scenes.some((x) => x && x.obImg)) { D0.fcg.push(key); scenes.push(famPhotoScene(s, key)); return; } }
}
export function movedFam() { const o = new Set(); for (const e of K().events || []) { for (const id of [String(e?.from || ""), String(e?.id || "")]) if (id.startsWith("fv:")) { const b = id.slice(3); o.add(b.startsWith("k_") ? b : "k_" + b); } } return o; } // events.json 의 from "fv:k_*"(또는 id 가 "fv:")
// scenes.json 의 아이 장면과 같은 해에 겹치지 않게(글 담당 2 요청): 짝지은 장면을 12달 안에 봤으면 이 사건은 안 뜨고, 이 사건을 봤으면 그 장면이 안 뜬다
const SCN_PAIR = { life_kid_fever: "ke_k_fever", life_daycare: "ke_k_daycare", life_school_entry: "ke_k_school", life_academy: "ke_k_academy", life_kid_exam: "ke_k_exam", life_teen: "ke_k_teen" };
const PAIR_SCN = Object.fromEntries(Object.entries(SCN_PAIR).map(([a, b]) => [b, a]));
const evRecent = (s, eid) => (s.fam?.kids || []).some((k) => k.seen?.[eid] !== undefined && s.t - k.seen[eid] < 12);
export function sceneBlock(s, sid) { const e = SCN_PAIR[sid]; return !!e && evRecent(s, e); } // core.js sceneOk 가 부른다
const scnRecent = (s, eid) => { const sid = PAIR_SCN[eid]; if (!sid) return false; const v = s.seen?.[sid]; return typeof v === "number" && s.t - v < 12; };
const youngerOf = (s, k) => (s.fam.kids || []).filter((x) => x !== k && x.born > k.born && x.named !== false).sort((a, b) => a.born - b.born)[0] || null;
const evOk = (s, e, k) => {
  const a = ageOf(s, k), st = STAGES.findIndex((x) => x.k === e.stage), lo = e.age?.[0] ?? (st >= 0 ? STAGES[st].from : 0), hi = e.age?.[1] ?? (st >= 0 && STAGES[st + 1] ? STAGES[st + 1].from : 99);
  if (a < lo || a >= hi) return false; if (k.seen?.[e.id] !== undefined) return false; if (k.named === false) return false; if (scnRecent(s, e.id)) return false;
  if (e.older || e.sibYoung != null) { const y = youngerOf(s, k); if (!y) return false; if (e.sibYoung != null && ageOf(s, y) >= +e.sibYoung) return false; }
  if (Array.isArray(e.cal) && e.cal.length && !e.cal.includes(s.cal)) return false;
  if (D.LGD_ON && Array.isArray(e.mustCal) && e.mustCal.length && !e.mustCal.includes(s.cal)) return false; // 12-08 묶음 D: 수능은 11월
  for (const nd of e.need || []) { if (nd === "side" && !((s.sj?.active?.length || 0) > 0 || (s.lastSide ?? 0) > 0)) return false; if (nd === "sib" && (s.fam.kids || []).length < 2) return false; if (nd === "married" && !together(s)) return false; if ((nd === "work" || nd === "emp") && (s.co?.quit || s.co?.fired)) return false; if (nd === "parents" && !FIT.need1(s, "parents")) return false; }
  return true;
};
// 12-08 묶음 D(LGD_ON): 새 사건 ke_d_*(끄면 뺀다) · must [나이, 나이] = 그 나이 창에서 이정표처럼 꼭(사춘기 13세 · 수능 18세) · far = 주말부부 달(배우자 자리표 {sp…}·need married 사건은 뺀다)
const isD = (e) => /^ke_d_/.test(e?.id || "");
const mustIn = (s, e, k) => { if (!D.LGD_ON || !Array.isArray(e.must)) return false; const a = ageOf(s, k); return a >= e.must[0] && a < e.must[1]; };
const SPX = new WeakMap(); const needSp = (e) => { if (!e || typeof e !== "object") return false; let v = SPX.get(e); if (v === undefined) { v = /\{spn?[^{}]{0,2}\}/.test(JSON.stringify(e)); SPX.set(e, v); } return v; }; // 배우자 자리표({sp}·{spn}·{sp이}…)가 든 사건·까톡
// 12-08 QA: 달이 정해진 꼭 사건(수능 11월·고입 3월)은 창 안에 그 달이 이번이 마지막이면 간격(mileGap)을 건너뛴다
function calLast(s, e, leftY) {
  if (!D.LGD_ON) return false; const C = Array.isArray(e.mustCal) && e.mustCal.length ? e.mustCal : Array.isArray(e.cal) ? e.cal : []; if (!C.length) return false;
  for (let m = 1; m <= Math.floor(leftY * 12); m++) if (C.includes(((s.cal - 1 + m) % 12) + 1)) return false;
  return true;
}
function evMonth(s, r, scenes, far = false) {
  const D0 = kd(s), E0 = (K().events || []).filter((e) => e && e.id && e.stage !== "preg" && Array.isArray(e.choices) && e.choices.length && (D.LGD_ON || !isD(e)) && !(far && needSp(e)));
  const soft0 = scenes.some((x) => x && (/^kd_/.test(x.onChoose || "") || x.kidChat || x.onChoose === "fam_x")); // 가벼운 가족 장면이 이미 있는 달
  if (scenes.some((x) => x && (x.onChoose === "kd_name" || x.title === "아이가 태어났다" || x.title === "이혼" || x.kind === "wedding"))) return;
  if (soft0 && !D.LGD_ON) return; // 12-08 QA 묶음 D: 켜져 있으면 그달이 마지막인 꼭 사건(고입 3월·수능 11월)만은 가족 장면이 있어도 낸다(아래 last)
  const kids = (s.fam.kids || []).slice().sort((a, b) => a.born - b.born), since = s.t - (D0.last ?? -99);
  // 40대 달력 46세 자리(cal40.js 20년 차 kidslot): 그해 아이 큰일 하나
  if (!soft0 && s.c40?.b?.[20] === "kidslot" && !D0.c40) { D0.c40 = 1; const L = []; for (const k of kids) for (const e of E0) if (e.good !== false && evOk(s, e, k)) L.push([e, k]); const p = L.sort((a, b) => (b[0].mile ? 1 : 0) - (a[0].mile ? 1 : 0))[0]; const sc = p ? evScene(s, p[0], p[1]) : slot46Scene(s); if (sc) { sc.pace = "keep"; scenes.push(sc); return; } }
  // 이정표: 구간에 들어온 아이부터(구간이 끝나 가면 간격 무시)
  const miles = []; for (const k of kids) for (const e of E0) if ((e.mile || mustIn(s, e, k)) && evOk(s, e, k)) { const hi = e.mile ? e.age?.[1] ?? 99 : e.must[1]; miles.push([e, k, hi - ageOf(s, k), calLast(s, e, hi - ageOf(s, k))]); }
  if (miles.length) { miles.sort((a, b) => (b[3] ? 1 : 0) - (a[3] ? 1 : 0) || a[2] - b[2]); const [e, k, left, last] = miles[0]; if (soft0 && !last) return; if (since >= KID.ev.mileGap || left < 0.25 || last) { const sc = evScene(s, e, k); if (sc) { scenes.push(sc); /* 12-08 QA: 그달이 마지막인 꼭 사건이 둘이면(큰아이 고입·작은아이 중학교 입학이 같은 3월) 하나 더 낸다 */ const m2 = last && miles.slice(1).find((m) => m[3] && m[1] !== k && evOk(s, m[0], m[1])); if (m2) { const sc2 = evScene(s, m2[0], m2[1]); if (sc2) scenes.push(sc2); } return; } } }
  if (soft0 || since < KID.ev.gap || scenes.length >= 3) return; if (chatMonth(s, r, scenes, far)) return; if (!r.chance(KID.ev.p)) return;
  const pairs = []; for (const k of kids) for (const e of E0) if (!e.mile && !mustIn(s, e, k) && evOk(s, e, k)) { let w = +e.w || 1; if (D0.lastG !== undefined && !!e.good !== !!D0.lastG) w *= 1.6; pairs.push([[e, k], w]); }
  if (!pairs.length) return; const [e, k] = r.weighted(pairs); const sc = evScene(s, e, k); if (sc) scenes.push(sc);
}
// 십대 아이 까톡(types.json teenChats, 키 kt_<성향>_<번호>): 12세부터, 아이마다 편마다 한 번, 달 8%·사이 6달
const KCH = { p: 0.08, gap: 6, q: { 2: [4, 1], 1: [2, 0], 0: [-2, -1] }, ignore: [-3, -1] };
function chatMonth(s, r, scenes, far = false) { // 12-08 QA: 주말부부 달(far)에는 배우자({sp…})가 나오는 까톡을 뺀다
  const D0 = kd(s); if (s.t - (D0.chT ?? -99) < KCH.gap || scenes.some((x) => x && (x.tag || "").startsWith("까톡")) || !r.chance(KCH.p)) return false;
  const L = []; for (const k of s.fam.kids || []) { if (ageOf(s, k) < 12 || k.named === false) continue; for (const c of typesD()[k.type]?.teenChats || []) if (c?.k && Array.isArray(c.opts) && c.opts.length && k.seen?.[c.k] === undefined && !((c.need || []).includes("emp") && (s.co?.quit || s.co?.fired)) && !(c.cal && !c.cal.includes(s.cal)) && !(far && needSp(c))) L.push([k, c]); }
  if (!L.length) return false; const [k, c] = r.pick(L); D0.chT = s.t; (k.seen = k.seen || {})[c.k] = s.t;
  const F = (q) => fill(s, q, k), E = (a) => ({ family: a[0], mental: a[1] });
  scenes.push({ kind: "event", tag: "까톡 · 우리 아이", title: `${k.name} · ${c.time || "밤 10:30"}`, text: (c.msg || []).map(F).join("\n"), kidChat: k.id, noLead: true, kdSp: s.fam.spouse, onChoose: "kd_x", pace: "soft", stem: "ppl",
    choices: [...c.opts.map((o) => ({ t: F(o.t), eff: E(KCH.q[o.q] || KCH.q[1]), text: F(o.re), ...(o.q === 2 ? { x: { famTime: 1 } } : {}) })), { t: "답하지 않는다", eff: E(KCH.ignore), text: c.ignore ? F(c.ignore) : "읽고 답하지 않았다." }] });
  (k.log = k.log || []).push({ t: s.t, k: "ev", n: "까톡을 보냈다" }); return true;
}
const MOMENT = [["walk", /walk|걸음/], ["dol", /dol/], ["daycare", /daycare|kinder/], ["school", /school|entry|입학/], ["sports", /sports|undong|race/], ["show", /show|recital|play_?stage/], ["bday", /bday|birth/], ["trip", /trip|travel|camp/]];
// 아이 사건 글의 따옴표 말은 꼬리표가 없으면 바탕 글로 둔다({지문}). 대화창이 사회자·의사 말을 배우자나 이름이 비슷한 인물 말풍선으로 그리지 않게. 배우자 말로 그리려면 글에 {인물id}"…" 꼬리표
const nar = (t) => String(t || "").replace(/(\{[^{}]+\})?("[^"\n]*"|“[^”\n]*”)/g, (m, tag, q) => (tag ? m : "{지문}" + q));
const effM = (s, e, add) => { if (!e && !add) return {}; const o = { ...(e || {}) }; if (typeof o.cash === "number") o.cash = M(s, o.cash); if (o.item && s.items?.[o.item] !== undefined) delete o.item; // 이미 가진 기념품은 다시 안 준다
  if (o.aff) { o.spAff = o.aff; delete o.aff; } // 12-08 QA: 아이 사건 장면엔 who 가 없어 호감이 연인에게 붙던 것 → 배우자에게(kd_ev 가 준다)
  if (add) for (const [q, v] of Object.entries(add)) { if (q === "stat" && v && typeof v === "object") { o.stat = { ...(o.stat || {}) }; for (const [a, b] of Object.entries(v)) o.stat[a] = (o.stat[a] || 0) + b; } else if (typeof v === "number") o[q] = (o[q] || 0) + (q === "cash" ? M(s, v) : v); }
  return o; };
export function evScene(s, e, k) {
  const D0 = kd(s), pre = !!k.pre, y = e.older ? youngerOf(s, k) : null, yc = y ? callOf(y) : "";
  const X = y ? { "{sib이}": jo(yc, "이", "가"), "{sib은}": jo(yc, "은", "는"), "{sib}": yc } : {}, F = (q) => fill(s, q, k, X);
  let text = nar(F(e.text)); const tl = e.typeLine?.[k.type]; if (tl) text += " " + nar(F(tl));
  const ch = (e.choices || []).map((c) => c.check ? { t: F(c.t), check: c.check, ok: { ...(c.ok || {}), text: nar(F(c.ok?.text)), eff: effM(s, c.ok?.eff) }, ng: { ...(c.ng || {}), text: nar(F(c.ng?.text)), eff: effM(s, c.ng?.eff) } }
    : { t: F(c.t), eff: effM(s, c.eff, c.typeEff?.[k.type]), text: nar(F(c.text)), ...(c.x ? { x: c.x } : {}), ...(c.eff?.cash < 0 ? { cost: -M(s, c.eff.cash) } : {}) });
  if (e.id === "ke_k_fever" && ch[0] && !ch[0].check) { const ef = CAR.erEff(s, ch[0].eff, M); ch[0] = { ...ch[0], eff: ef, text: CAR.erText(s, ch[0].text), ...(ef.cash < 0 ? { cost: -ef.cash } : {}) }; } // 12-15 한밤 응급실: 차가 있으면 덜 지치고, 없으면 택시비
  if (!ch.length) return null;
  D0.last = s.t; D0.lastG = e.good ? 1 : 0;
  if (pre) { (D0.preg.seen = D0.preg.seen || {})[e.id] = s.t; } else { k.seen = k.seen || {}; k.seen[e.id] = s.t; (k.log = k.log || []).push({ t: s.t, k: "ev", n: F(e.title) }); }
  let ob = null; const mm = MOMENT.find(([, re]) => re.test(e.id)); if (mm) { if (["dol", "daycare", "school", "bday"].includes(mm[0])) { const a = `m_${mm[0]}_${k.g === "M" ? 2 : 1}`; ob = hasCg(a) ? a : null; } /* 12-08 확정: 돌·어린이집·입학·생일은 아이 성별을 따른다(_1 딸 · _2 아들), 나머지는 아무거나 */ else { const ix = (hn(`${s.seed}|${k.id}|${mm[0]}`) % 2) + 1, a = `m_${mm[0]}_${ix}`, b = `m_${mm[0]}_${3 - ix}`; ob = hasCg(a) ? a : hasCg(b) ? b : null; } }
  return { kind: "event", tag: e.mile ? "우리 아이 · 이정표" : "우리 아이", title: fill(s, e.title, k), text, onChoose: "kd_ev", noLead: true, kdSp: s.fam.spouse, kid: pre ? null : k.id, evId: e.id, pace: e.mile || (D.LGD_ON && e.must) ? "keep" : "soft", stem: "ppl", ...(ob ? { obImg: `img/kidcg/${ob}.webp` } : {}), choices: ch };
}

// ───────── 선택 처리(core.js SCENE_FN 에 등록) ─────────
const famX = (s, x) => { const out = []; if (!x) return out; if (x.par && s.fam.parents > 0) { const b = s.fam.parents; s.fam.parents = clamp(b + x.par, 1, 100); const d = Math.round(s.fam.parents - b); if (d) out.push(`부모님 건강 ${d > 0 ? "+" : ""}${d}`); } if (x.visit && s.fam.parents > 0) { s.fam.lastVisit = s.t; out.push("부모님을 뵀다"); } if (x.famTime) { s.flags.familyThisMonth = s.t; if ((s.fam.kids || []).length) out.push("가족과 보낸 달(아이 보며 힘내기 +1)"); } return out; };
const xOf = (sc, i, okv) => { const ch = sc?.choices?.[i]; if (!ch) return null; return ch.check ? (okv ? ch.ok?.x : ch.ng?.x) : ch.x; };
export const KD_CHOOSE = {
  kd_talk(s, r, i, okv, sc) {
    if (!s.fam.spouse) return []; const D0 = kd(s), n = sc.kdN ?? (s.fam.kids || []).length;
    if (i === 0 && okv !== false) { if (s.age >= KID.ageMax) return ["임신은 44세 전까지만 시작할 수 있어요"]; s.fam.plan = "now"; D0.tryT = s.t; (D0.w = D0.w || {})[n] = 1; log(s, n ? "아이를 한 명 더 갖기로 했다." : "아이를 갖기로 했다.", "life"); return ["이번 달부터 아이를 기다린다 · 나이에 따라 몇 달이 걸릴 수 있다"]; }
    if (i === 0) { s.fam.plan = "later"; D0.due = s.t + 6; return ["반년 뒤에 다시 이야기하기로 했다"]; }
    if (i === 1) { s.fam.plan = "later"; D0.due = s.t + 12; return ["1년 뒤에 다시 이야기한다 · 가족 화면 '아이 계획'에서 먼저 꺼낼 수도 있어요"]; }
    s.fam.plan = "none"; const L = []; if (wishOf(s.fam.spouse) === "want" && !D0.sad && sc.kdKind !== "reask") { D0.sad = 1; D0.reask = s.t + 12; s.fam.happy = clamp(s.fam.happy - 6, 0, 100); L.push("가족 행복 −6 · 서운함이 조금 남았다"); } return L;
  },
  kd_pers(s, r, i, okv) { const D0 = kd(s); if (i === 0 && okv) { s.fam.plan = "now"; D0.tryT = s.t; (D0.w = D0.w || {})[(s.fam.kids || []).length] = 1; return ["이번 달부터 아이를 기다린다"]; } s.fam.plan = "later"; D0.due = s.t + (i === 0 ? 6 : 12); return [i === 0 ? "반년 뒤에 다시 이야기한다" : "1년 뒤에 다시 이야기한다"]; },
  kd_ivf(s, r, i) { const D0 = kd(s); if (i === 0) { D0.ivf = true; return ["다음 달부터 임신 확률이 오른다"]; } if (i === 1) return []; D0.tryT = null; s.fam.plan = (s.fam.kids || []).length ? "done" : "none"; return [(s.fam.kids || []).length ? "아이 계획을 여기서 마무리했다" : "아이 계획을 내려놓았다"]; },
  kd_name(s, r, i, okv, sc) {
    const k = kidById(s, sc.kidName?.id); if (!k) { delete s._kidName; return []; }
    let nm = sc.kidName.names?.[i]; if (sc.choices?.[i]?.custom) { const v = String(s._kidName || "").trim(); nm = /^[가-힣]{1,4}$/.test(v) ? v : sc.kidName.names[0]; }
    { const used = new Set((s.fam.kids || []).filter((x) => x !== k).map((x) => x.name)); if (used.has(nm)) nm = [...(sc.kidName.names || []), ...namePool(s, k.g, k.sp + k.slot + 'b')].find((x) => !used.has(x)) || nm; } // 12-08 QA: 형제와 같은 이름 막기
    delete s._kidName; k.name = nm || k.name; k.named = true; delete k.cand; (k.log = k.log || []).push({ t: s.t, k: "named", n: `이름: ${k.name}` });
    log(s, `아이 이름은 ${k.name}.`, "life"); return [`${typeInfo(k.type).emoji} ${k.name} · ${typeInfo(k.type).name} 기질이 보인다`];
  },
  kd_done(s, r, i, okv, sc) { s.fam.plan = "done"; kd(s).tryT = null; log(s, "아이는 셋으로 충분하다고 둘이 정했다.", "life"); return ["아이 계획: 여기까지", ...famX(s, xOf(sc, i, okv))]; },
  kd_ev(s, r, i, okv, sc) { const ch = sc?.choices?.[i], e = ch ? (ch.check ? (okv ? ch.ok?.eff : ch.ng?.eff) : ch.eff) : null, out = []; if (e?.spAff && s.fam.spouse && CHAR[s.fam.spouse]) { const g = addAff(s, s.fam.spouse, e.spAff); out.push(`${CHAR[s.fam.spouse].name} 호감 ${g >= 0 ? "+" : ""}${Math.round(g)}`); } return [...out, ...famX(s, xOf(sc, i, okv))]; },
  kd_x(s, r, i, okv, sc) { return famX(s, xOf(sc, i, okv)); },
};

// ───────── 놀아 주기(아이 창 단추) ─────────
export function play(s, id) {
  const k = kidById(s, id); if (!k) return { ok: false, msg: "" };
  if (k.playT === s.t) return { ok: false, msg: `이번 달은 이미 ${jo(callOf(k), "과", "와")} 놀았어요` };
  if ((s.ap || 0) < 1) return { ok: false, msg: "행동력이 모자라요" };
  s.ap -= 1; k.playT = s.t; s.fam.happy = clamp(s.fam.happy + 4, 0, 100); s.mental = clamp((s.mental || 0) + 2, 0, 100); s.flags.familyThisMonth = s.t;
  const st = stageOf(s, k).k, W = { baby: "배 위에 올려놓고 비행기를 태웠다.", tod: "블록 탑을 쌓고 무너뜨리기를 스무 번 했다.", child: "놀이터에서 술래잡기. 술래는 계속 나였다.", teen: "같이 떡볶이를 먹으러 갔다. 계산은 내가, 메뉴는 아이가." };
  (k.log = k.log || []).push({ t: s.t, k: "play" });
  return { ok: true, msg: `${callOf(k)}: ${W[st]}`, lines: ["가족 행복 +4", "멘탈 +2", "가족과 보낸 달(힘내기 +1)"], say: sayOf(s, k, "play") };
}

// ───────── 50세 엔딩 뒷이야기 ─────────
export function endLines(s) { return (s.fam?.kids || []).slice().sort((a, b) => a.born - b.born).map((k) => { const T = typesD()[k.type]?.end50, L = Array.isArray(T) && T.length ? T : [TYPES0[k.type]?.[3] || "{k은} 오늘도 씩씩하다."]; return fill(s, L[hn(`${s.seed}|${k.id}|end`) % L.length], k); }); }
// 회차를 넘는 '우리 아이' 앨범: meta.kidAlbum{ 배우자id: { 자리: { n 이름, g, f 얼굴 키, s [본 단계] } } }
export function albumOut(s, m) { if (!m || !(s?.fam?.kids || []).length) return; const A = (m.kidAlbum = m.kidAlbum || {}); for (const k of s.fam.kids) { if (!k.sp || k.sp === "ex") continue; const B = (A[k.sp] = A[k.sp] || {}), o = (B[k.slot] = B[k.slot] || { s: [] }); o.n = k.name; o.g = k.g; o.f = faceKey(s, k) || k.face; o.t = k.type; const si = stageIdx(ageOf(s, k)); o.s = [...new Set([...(o.s || []), ...STAGES.slice(0, si + 1).map((x) => x.k)])]; } }

// ───────── 시험 주소(#auto18-kid…) ─────────
// kind: birth(이번 달 출산) · twin(쌍둥이 출산) · third(셋째 출산 → 몇 달 뒤 '여기까지') · done(여기까지 장면) · talk(아이 이야기) · ivf · stage<0~3>(아이 셋을 그 단계 나이로) · ev(사건 하나)
export function demo(s, kind) {
  const f = s.fam; if (!f.spouse) return null; const D0 = kd(s);
  const mk = (n, ages) => { f.kids = []; for (let i = 0; i < n; i++) { const k = newKid(s, f.spouse, i + 1); k.born = s.t - Math.round((ages[i] ?? 0) * 12); k.named = true; k.st = stageIdx(ageOf(s, k)); k.log = [{ t: k.born, k: "born" }]; f.kids.push(k); } };
  if (kind === "talk") return talkScene(s, (f.kids || []).length);
  if (kind === "ivf") return ivfScene(s);
  if (kind === "done") { mk(3, [6, 3, 0.4]); return doneScene(s); }
  if (kind === "birth" || kind === "twin" || kind === "third") {
    if (kind === "third") mk(2, [5, 2]); else f.kids = [];
    f.pregnant = null; conceive(s, 0); if (kind === "twin") { D0.twin = 1; const sl = spKids(s, f.spouse).length + 1; D0.preg.sl = [sl, sl + 1]; D0.preg.g = D0.preg.sl.map((x) => plan(s, f.spouse, x).g); }
    if (kind === "third") { D0.twin = 0; D0.preg.sl = [3]; D0.preg.g = [plan(s, f.spouse, 3).g]; }
    f.pregnant = s.t; const sc = [], nt = []; birth(s, null, sc, nt); return sc; // 바로 태어난다(장면 목록: 출산 → 이름 짓기 …)
  }
  if (kind === "ultra") { f.kids = []; f.pregnant = null; D0.twin = 0; conceive(s, 5); D0.preg.us = 0; const sc = [], nt = []; month(s, { chance: () => false }, sc, nt); return sc[0] || null; }
  if (kind === "chat") { mk(2, [13.5, 10]); f.plan = "done"; const sc = []; kd(s).chT = -99; chatMonth(s, { chance: () => true, pick: (L) => L[0] }, sc); return sc[0] || null; }
  { const mp = /^preg([123])$/.exec(kind || ""); if (mp) { const n = +mp[1]; f.kids = []; f.pregnant = null; D0.twin = 0; conceive(s, [0, 7, 5, 2][n]); // 12-19 임신 화보 시험: #auto18-wed-kid_preg1 · preg2 · preg3
    if (n === 2) { D0.preg.us = 0; const sc = []; month(s, { chance: () => false }, sc, []); return sc[0] || null; } D0.preg.ph = n; return pgArt(s, pregScene(s, n), n); } }
  if (kind === "leave" || kind === "back") return LVE.demo(s, kind); // 12-19 주인공 육아휴직 시작 · 복직 장면: #auto18-wed-kid_leave · kid_back
  const m = /^stage([0-3])$/.exec(kind || ""); if (m) { const a = STAGES[+m[1]].from; mk(3, [a + 3.5, a + 1.5, a + 0.3]); f.plan = "done"; return null; }
  const me = /^ev_(ke_[a-z0-9_]+)$/.exec(kind || ""); if (me) { const e = (K().events || []).find((q) => q.id === me[1]); if (!e) return null; const lo = e.age?.[0] ?? 0; if (!(f.kids || []).length || e.need?.includes("sib")) mk(e.older || e.need?.includes("sib") ? 2 : 1, e.older ? [lo + 0.3, Math.min(lo, 1)] : [lo + 0.05, Math.max(0, lo - 2)]); for (const k of f.kids) k.born = s.t - Math.round(((k === f.kids[0] ? lo + 0.05 : Math.min(lo, 1) - 0.2)) * 12); f.kids.forEach((k) => { k.seen = {}; k.st = stageIdx(ageOf(s, k)); }); return evScene(s, e, f.kids[0]); }
  if (kind === "ev") { if (!(f.kids || []).length) mk(2, [1, 0.2]); const E0 = (K().events || []).filter((e) => e?.choices?.length); for (const k of f.kids) for (const e of E0) if (evOk(s, e, k)) return evScene(s, e, k); return slot46Scene(s); }
  return null;
}
