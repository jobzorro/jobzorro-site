// 12-15 타로 상담 주제 RPG(설계안 12-14 '타로 성장 틀 안 v1', 대표 12-14 "전부 추천대로 가자 천천히 만들어줘").
// 숨김 스위치 TR_RPG_ON(node: TR_RPG=1 · 브라우저: 주소 꼬리 -trrpg). 끄면 이 파일의 어떤 함수도 상태를 건드리지 않는다(tarot.js 가 스위치를 보고 부른다).
// 데이터와 순수 함수만 둔다. 난수를 쓰지 않는다(판 씨앗 해시 u01 · 정해진 비율 나누기). 상태 바꾸기는 tarot.js 에서.
// 묶음 1: 상담 주제 7 · 꼬리표 35(금기 3) · 손님 유형 6 · 부스 장소 10 · 간판 주제 · 첫 주제 장면 '어떤 고민부터 받을까'.
import { hashStr } from "./rng.js";
export const TR_RPG_ON = (typeof process !== "undefined" && process.env?.TR_RPG === "1") || (typeof location !== "undefined" && /-trrpg/.test(location.hash || ""));

// ───────── 상담 주제 7 ─────────
// kind: st 꾸준형 · tr 철따라형 · mi 틈새형. lead·unit = 간판 주제일 때 문의·단가 배율(진로·금전은 지금 전문 분야 값 그대로) · dr 감정 소모(연애 ×1.15 는 지금 값)
// b = 문의 속 기본 비율(합 1) · leg = 끈 판의 전문 분야 셋 가운데 가까운 것(끈 채 불러오면 이 값으로 읽는다)
// tags: 세부 고민 5개(! = 금기: 카드로 답하지 않는 질문. 주제로 키우지 않고 경험치도 없다)
export const TOPICS = {
  love: { n: "연애", kind: "st", lead: 1.05, unit: 0.95, dr: 1.15, b: 0.22, leg: "love", tags: ["썸", "고백 타이밍", "소개팅", "권태기", "결혼 고민"] },
  reunion: { n: "재회", kind: "mi", lead: 0.9, unit: 1.1, dr: 1.3, b: 0.12, leg: "love", tags: ["상대 속마음", "연락 올까", "이별 이유", "재회 타이밍", "새 사람 생겼나"] },
  career: { n: "진로·이직", kind: "tr", lead: 0.9, unit: 1.25, dr: 1.0, b: 0.16, leg: "career", tags: ["이직 타이밍", "면접 결과", "퇴사 고민", "진로 전환", "연봉 협상"] },
  money: { n: "금전·사업", kind: "tr", lead: 0.85, unit: 1.3, dr: 1.05, b: 0.11, leg: "money", tags: ["부업", "가게 계약", "동업", "이사·집", "!빌려준 돈"] },
  rel: { n: "인간관계", kind: "st", lead: 0.95, unit: 0.95, dr: 1.05, b: 0.15, leg: "love", tags: ["직장 상사", "친구 손절", "가족 갈등", "명절", "!소송"] },
  exam: { n: "시험·학업", kind: "tr", lead: 0.7, unit: 1.0, dr: 0.9, b: 0.1, leg: "career", tags: ["수능", "자격증", "공무원 시험", "편입·유학", "합격 발표"] },
  mind: { n: "마음", kind: "mi", lead: 0.8, unit: 1.1, dr: 1.2, b: 0.14, leg: "love", tags: ["번아웃", "불안", "자존감", "올해의 나", "!건강 걱정"] },
};
export const TOPIC_KEYS = Object.keys(TOPICS);
export const topicN = (k) => TOPICS[k]?.n || "";
export const KIND_N = { st: "꾸준형", tr: "철따라형", mi: "틈새형" };
export const TAG_N = TOPIC_KEYS.reduce((a, k) => a + TOPICS[k].tags.length, 0); // 35
export const TABOO = TOPIC_KEYS.flatMap((k) => TOPICS[k].tags.filter((t) => t[0] === "!").map((t) => t.slice(1))); // 빌려준 돈 · 소송 · 건강 걱정
export const tagN = (t) => (t[0] === "!" ? t.slice(1) : t);
// 끈 판의 전문 분야(love·career·money) → 주제(끈 저장을 켜서 불러올 때)
export const LEG_TOPIC = { love: "love", career: "career", money: "money" };

// ───────── 손님 유형 6 ─────────
// b 기본 비율(합 1) · sp 찰떡 스프레드(묶음 3) · d 어떤 손님
export const TYPES = {
  first: { n: "첫 손님", b: 0.4, sp: "three", d: "한 번 와 보는 손님" },
  fun: { n: "재미형", b: 0.18, sp: "one", d: "친구 따라·부스 손님" },
  anx: { n: "불안형", b: 0.14, sp: "rel", d: "같은 걸 자꾸 묻는 손님" },
  conf: { n: "확인형", b: 0.12, sp: "horse", d: "답을 정해 온 손님" },
  dec: { n: "결정형", b: 0.11, sp: "ab", d: "둘 중 하나를 고르는 손님" },
  big: { n: "큰손형", b: 0.05, sp: "celtic", d: "사업가·통화를 길게" },
};
export const TYPE_KEYS = Object.keys(TYPES);
// 12-15 손님 유형별 효과(설계안 표 '효과(가정)'). 그달 문의 속 그 유형 비율만큼 걸린다(상담 세트 setMix 에서 섞는다).
// p 건당 값 · v 한 번에 읽는 양 · rev 후기 · dr 멘탈 소모 · re 단골 재문의 · miss 빗나감 감점 · buzz 단정 말투 입소문 · share 결과가 돌아오는 몫
// 측정 손잡이 TRTYPE='{"k":0}'(k = 효과 크기 배수, 0 이면 효과 없음)
export const TYPE_G = { k: 1, fx: {
  first: { rev: 0.1 }, // 단골 전환 기본값, 후기 +
  fun: { p: 0.8, v: 1.2 }, // 건당 값 ×0.8, 한 번에 더 읽는다(설계안 '+1건'을 읽는 양 ×1.2 로)
  anx: { dr: 0.3, re: 0.5 }, // 다시 묻기 ×1.5, 멘탈 소모 ×1.3
  conf: { miss: 0.5, buzz: 0.3 }, // 빗나가면 악평 ×1.5, 단정 말투를 좋아한다(단정일 때 입소문 +30%)
  dec: { share: 0.5 }, // 적중 결과가 빨리 돌아온다(×1.5)
  big: { p: 1.5, miss: 1 }, // 건당 값 ×1.5, 엇나가면 항의 큼(감점 ×2)
} };
try { const K = typeof process !== "undefined" && process.env?.TRTYPE; if (K) Object.assign(TYPE_G, JSON.parse(K)); } catch { /* 기본값 */ }
// 그 유형 효과 하나(배수 꼴은 1 둘레로, 더하기 꼴은 0 둘레로 k 만큼)
export const typeFx = (t, key) => { const v = TYPE_G.fx[t]?.[key]; if (v === undefined) return key === "p" || key === "v" ? 1 : 0; return key === "p" || key === "v" ? 1 + (v - 1) * TYPE_G.k : v * TYPE_G.k; };
export const typeN = (k) => TYPES[k]?.n || "";
// 주제마다 많이 오는 손님(기본 비율에 곱한다)
export const TOPIC_TYPE = {
  love: { fun: 1.6, first: 1.2 }, reunion: { anx: 2.5, conf: 1.3 }, career: { dec: 2, conf: 1.4, big: 1.2 }, money: { big: 2.5, dec: 1.6 },
  rel: { anx: 1.6, conf: 1.4 }, exam: { conf: 2, dec: 1.3 }, mind: { first: 1.4, anx: 1.5 },
};

// ───────── 부스 장소 10(게임 지도의 장소 이름) ─────────
// cut 장소 몫(지금 부스 수수료 20% 기준. 북카페 협업 15%·내 파티룸·상담실 0 은 그대로 위에서 덮는다) · ty 많이 오는 손님 · tp 잘 나오는 주제
export const SPOTS = {
  popup: { n: "팝업 거리", cut: 0.2, ty: { fun: 2 }, tp: ["love", "mind"] },
  cafe: { n: "동네 카페", cut: 0.15, ty: { first: 2 }, tp: ["mind", "rel"] },
  gate: { n: "대학가 정문 앞", cut: 0.2, ty: { fun: 1.6, conf: 1.6 }, tp: ["exam", "love"] },
  alley: { n: "점심 골목", cut: 0.2, ty: { dec: 2.2 }, tp: ["career", "rel"] },
  rooftop: { n: "루프탑 바", cut: 0.25, ty: { big: 2.5, fun: 1.5 }, tp: ["love", "reunion"] },
  cowork: { n: "공유오피스", cut: 0.2, ty: { big: 2.5, dec: 1.6 }, tp: ["money", "career"] },
  apt: { n: "아파트 단지", cut: 0.15, ty: { anx: 2 }, tp: ["exam", "rel"] },
  studyst: { n: "스터디카페", cut: 0.15, ty: { conf: 2.2 }, tp: ["exam"] },
  pub: { n: "동네 포차", cut: 0.2, ty: { anx: 2, fun: 1.4 }, tp: ["reunion", "rel"] },
  party: { n: "내 파티룸", cut: 0, ty: { fun: 2 }, tp: ["love", "mind"], syn: 1 }, // 파티룸 × 타로 시너지가 있을 때만
};
export const SPOT_KEYS = Object.keys(SPOTS);
export const spotN = (k) => SPOTS[k]?.n || "";

// ───────── 손잡이(측정용 덮어쓰기: TRRPG_K='{"focusW":2.5}') ─────────
export const TR_RPG = {
  focusW: 3, // 간판 주제가 문의 비율에서 받는 무게(기본 비율 × 3 → 그 주제가 절반 안팎)
  spotW: 3, // 부스 장소의 잘 나오는 주제 무게
  taboo: 0.04, // 문의 가운데 금기 질문(건강·빌려준 돈·소송) 비율
  bigN: 3, // 같은 장소 이만큼째 부스부터 큰손형이 두 배
  focusGap: 3, // 간판 주제는 석 달에 한 번 바꾼다(바이브 간판과 같음)
  recent: 3, // 간판 이미지: 최근 몇 달 유료 리딩을 보나(묶음 4)
  bot: { first: 1 }, // 측정 봇만 쓰는 값
};
try { const K = typeof process !== "undefined" && process.env?.TRRPG_K; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) TR_RPG[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...TR_RPG[k], ...o[k] } : o[k]; } } catch { /* 손잡이 글이 깨졌으면 기본값 */ }

// ───────── 상태(s.tarot.rpg) ─────────
// v 꼴 번호 · focus 간판 주제(null = 아직) · f0 첫 주제 · pk 첫 주제 장면을 봤다(1) · fT 간판을 바꾼 달 · old 끈 채 키운 저장에서 옮겨 왔다(1)
// n{주제: 읽은 수(무료+유료)} · pd{주제: 유료로 읽은 수} · ty{유형: 읽은 수} · tb 금기 질문에 선을 그은 수 · pr{주제: 주제를 골라 쓴 연습 노트 수}
// fa·ta{주제·유형: 나누고 남은 몫} · sp{장소: 부스 수} · mx{주제: 이번 달 문의 비율} · tm{유형: 이번 달 문의 비율} · m3[{주제: 유료 수}] 최근 달 유료 리딩(간판 이미지용, 묶음 4) · mc{주제: 이번 달 유료 수}
// 묶음 2(v2): gxp{주제: 경험치} · wl{주제: {n 넘은 벽, m{r 인연·e 경험·b 공부} 재료, nb 벽 앞 연습 노트 수, re 다시 붙는 달, f 막힌 수}} · hit·mis{주제: 적중·빗나감}
//   vd·bk{t 달, n 수} 이달 영상·주제 책 · pe 합평 간 달 · pt 벽 돌파 포인트 · wf 벽 실패 수 · lk{job·h_취미: 1} 본업·취미 연결을 줬나 · jY 강의 제안 받은 해
export function rpgInit() { return { v: 4, focus: null, f0: null, pk: 0, fT: -99, old: 0, n: {}, pd: {}, ty: {}, tb: 0, pr: {}, sp: {}, fa: {}, ta: {}, mx: null, tm: null, m3: [], mc: {},
  gxp: {}, wl: {}, hit: {}, mis: {}, vd: { t: -1, n: 0 }, bk: { t: -1, n: 0 }, pe: -1, pt: 0, wf: 0, lk: {}, jY: 0,
  sets: [{ d: "b", p: "three", t: null }], dk: { b: 1 }, cbN: {}, cb: {}, hint: {}, cbL: {}, pN: 0,
  tr: { c1: null, c2: null, got: {}, sp: 0, uh: 0, q1: -99, q2: -99 }, du: { b: 1 }, b2: -1, lt: {} }; } // 묶음 3(v3): sets 상담 세트 칸 · dk 가진 덱 · cbN 명조합별 읽은 손님 · cb 조합 도감 · hint 받은 힌트 · cbL 주제별 힌트 받음 · pN 합평 수
// v4(12-15 묶음 5-2·6): tr 스킬 트리(tree.js 꼴 + uh 이해도 등급 · q1·q2 전직 장면 낸 달) · du{덱: 1} 리딩에 써 본 덱 · b2 두 번째 부스 한 달 · lt 10년 뒤(mo 주제 섞기가 생긴 달 · mx 섞은 상품 · nt 새 주제 · dw 내 손 덱 그린 수 · do 덱 그리기가 생긴 달) // 묶음 3(v3): sets 상담 세트 칸 · dk 가진 덱 · cbN 명조합별 읽은 손님 · cb 조합 도감 · hint 받은 힌트 · cbL 주제별 힌트 받음 · pN 합평 수
// 판 씨앗 해시 0~1(난수 흐름을 건드리지 않는다)
export const u01 = (key) => (hashStr(String(key)) % 100000) / 100000;
export const hashInt = (key, lo, hi) => lo + (Math.floor(u01(key) * (hi - lo + 1)) % (hi - lo + 1));

// 비율 맞추기(합 1). 0 아래는 0
export function norm(w) { const t = Object.values(w).reduce((a, b) => a + Math.max(0, b), 0) || 1; const o = {}; for (const k of Object.keys(w)) o[k] = Math.max(0, w[k]) / t; return o; }
// n 건을 비율대로 정수로 나눈다(큰 나머지부터, 같으면 앞 키). 난수를 쓰지 않는다
export function split(n, sh) {
  const ks = Object.keys(sh), out = {}; n = Math.max(0, Math.round(n || 0)); if (!ks.length || !n) return out;
  let left = n; const rem = [];
  for (const k of ks) { const x = n * sh[k], f = Math.floor(x); out[k] = f; left -= f; rem.push([k, x - f]); }
  rem.sort((a, b) => b[1] - a[1]); for (let i = 0; i < left; i++) out[rem[i % rem.length][0]]++;
  for (const k of ks) if (!out[k]) delete out[k];
  return out;
}
// 나누기 + 남은 몫 이월(acc 에 소수점을 쌓아 다음 번에 쓴다): 적은 건수를 자주 나눠도 오래 보면 비율대로 간다(늘 같은 주제만 받지 않게). 난수 안 씀
export function splitAcc(n, sh, acc) {
  const ks = Object.keys(sh), out = {}; n = Math.max(0, Math.round(n || 0)); if (!ks.length || !n) return out;
  let left = n; for (const k of ks) { const x = n * sh[k] + (acc[k] || 0), f = Math.max(0, Math.floor(x)); out[k] = f; acc[k] = x - f; left -= f; }
  while (left > 0) { const k = ks.reduce((a, b) => ((acc[b] ?? 0) > (acc[a] ?? 0) ? b : a)); out[k]++; acc[k] -= 1; left--; }
  while (left < 0) { const k = ks.filter((x) => out[x] > 0).reduce((a, b) => ((acc[b] ?? 0) < (acc[a] ?? 0) ? b : a)); out[k]--; acc[k] += 1; left++; }
  for (const k of ks) { if (!out[k]) delete out[k]; acc[k] = Math.round(acc[k] * 1000) / 1000; }
  return out;
}
// 이번 달 문의 속 주제 비율: 기본 비율 × 간판 무게(× 주제 달력·붐 무게는 묶음 4에서 extra 로 들어온다)
export function topicMix(R, extra) {
  const w = {}; for (const k of TOPIC_KEYS) w[k] = TOPICS[k].b * (R?.focus === k ? TR_RPG.focusW : 1) * (extra?.[k] ?? 1);
  return norm(w);
}
// 주제 비율 → 손님 유형 비율(주제마다 많이 오는 손님) · 장소가 있으면 장소 손님을 곱한다
export function typeMix(mx, spot, bigX) {
  const w = {}; for (const t of TYPE_KEYS) w[t] = 0;
  for (const k of Object.keys(mx || {})) { const A = TOPIC_TYPE[k] || {}, tw = norm(Object.fromEntries(TYPE_KEYS.map((t) => [t, TYPES[t].b * (A[t] || 1)]))); for (const t of TYPE_KEYS) w[t] += mx[k] * tw[t]; }
  const S = SPOTS[spot]; if (S) for (const t of Object.keys(S.ty)) w[t] *= S.ty[t];
  if (bigX) w.big *= 2;
  return norm(w);
}
// 부스 손님의 주제 비율: 그 장소의 잘 나오는 주제 × spotW
export function spotMix(spot) { const S = SPOTS[spot] || SPOTS.popup, w = {}; for (const k of TOPIC_KEYS) w[k] = TOPICS[k].b * (S.tp.includes(k) ? TR_RPG.spotW : 1); return norm(w); }
// 가장 많이 읽은 주제(같으면 TOPICS 순서)
export const topTopic = (R, by = "n") => TOPIC_KEYS.filter((k) => (R?.[by]?.[k] || 0) > 0).sort((a, b) => R[by][b] - R[by][a])[0] || null;
// 이번 달 문의 한 줄: "불안형 9 · 결정형 7 · …"(많은 순 셋)
export function typeLine(tm, q) { const c = split(q, tm || {}); return TYPE_KEYS.filter((t) => c[t]).sort((a, b) => c[b] - c[a]).slice(0, 3).map((t) => `${typeN(t)} ${c[t]}`).join(" · "); }
export function topicLine(mx, q) { const c = split(q, mx || {}); return TOPIC_KEYS.filter((k) => c[k]).sort((a, b) => c[b] - c[a]).slice(0, 3).map((k) => `${topicN(k)} ${c[k]}`).join(" · "); }

// ───────── 첫 주제 '어떤 고민부터 받을까'(2단계 무료 신청 DM 장면 e02 바로 뒤) ─────────
export const FIRST = [
  { k: "love", t: "썸·고백 고민부터", text: "\"이 사람이 저한테 관심 있는 걸까요?\" 같은 질문 다섯 개를 골라 답장을 썼다." },
  { k: "reunion", t: "헤어진 사람 이야기부터", text: "\"그 사람 마음이 궁금해요.\" 열네 개 가운데 아홉 개가 이 말이었다. 그 아홉부터 펼쳤다." },
  { k: "career", t: "이직·퇴사 고민부터", text: "\"이직할까요?\" 매일 회사에서 듣는 말이라 손이 먼저 갔다." },
  { k: "mind", t: "요즘 지친 사람부터", text: "\"그냥 요즘 다 힘들어요.\" 카드 석 장을 펴 놓고 질문보다 이야기를 먼저 들었다." },
];
export function firstScene() {
  return { kind: "event", tag: "타로", title: "어떤 고민부터 받을까", onChoose: "tr_rpg", trRpg: "first", best: [],
    text: "DM 열네 개를 다시 읽었다. 연애, 헤어진 사람, 회사, 그냥 지친 마음. 다 받을 수는 없다. 오늘은 어떤 고민부터 읽을까.",
    choices: FIRST.map((x) => ({ t: `${x.t} (${topicN(x.k)})`, eff: {}, text: x.text })) };
}
// 봇: 판 씨앗 해시로 고른다(난수 흐름을 건드리지 않는다)
export const firstBotPick = (seed) => Math.floor(u01(`${seed}:trfirst`) * FIRST.length) % FIRST.length;

// ───────── 12-15 묶음 2: 주제 Lv1~10 · 세 번의 벽(Lv3·6·9 앞, 웹소설과 같은 눈금) · 주제 책·동료 리더 합평·상담 영상 · 본업·취미 연결 ─────────
// 숫자 손잡이는 TR_G 한 곳(측정용 덮어쓰기: TRG='{"xp":{"peer":12}}'). 엔진(tarot.js)은 읽기만 한다.
export const TR_G = {
  lvXp: [0, 30, 80, 150, 300, 520, 820, 1250, 2600, 4500], // 그 단계까지 모아야 하는 주제 경험치(누적). Lv1~8 은 웹소설 묶음 2 눈금 그대로(설계안) · 12-15 Lv9 1800→2600 · Lv10 2500→4500(봇 2회차 Lv10 도달 100% → 20~30%대, 코디네이터 지시)
  lvN: ["카드 암기", "뜻 읽기", "질문 듣기", "감 잡음", "단골 생김", "노련", "간판", "소문난", "거장", "대가"],
  wallAt: [3, 6, 9], // 이 단계에서 경험치가 멈춘다
  xp: { paid: 0.5, free: 0.3, hit: 3, miss: 1, note: 4, booth: 6, book: 8, peer: 10, video: 2, wall: 40, link: 30 }, // 유료 1건 · 무료 1건 · 적중 · 빗나감 · 연습 노트(주제) · 부스 · 주제 책 · 합평 · 영상 · 벽 돌파 · 본업·취미(Lv2 문턱까지)
  per: { video: 2, book: 2 }, // 영상·책은 달 2번(합평은 달 1번)
  rev: 0.05, upTo: 3, // Lv1~3: 그 주제 리딩 후기 +5%/단계(Lv3까지만)
  lv5: 0.06, lv7: 1.05, lv8: { hit: 0.03, miss: 0.5 }, // Lv5 그 주제 문의 +6%(상한 뒤) · Lv7 그 주제 건당 값 ×1.05 · Lv8~ 적중 +3%p · 빗나감 평판 감점 절반
  lecture: 40, // Lv10 '대가': 해마다 11월 강의·방송 제안(만 원 × 물가, 두 주제까지)
  wall: { dc: [50, 38], tier: 10, re: 3, f2: 30, f3: 500, notes: 3 }, // 판정 난이도(재료 2칸 50 · 3칸 38, 벽마다 +10, 말빨·감각 둘 다 같은 난이도) · 막히면 석 달 · 두 번째 벽: 그 주제 적중 30번 · 세 번째: 그 주제 유료 500건 · 연습 노트 세 번 = 공부 재료
  bot: { video: 2 }, // 측정 봇(rpgBot)만 쓰는 값: 달마다 영상 수
};
try { const K = typeof process !== "undefined" && process.env?.TRG; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) TR_G[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...TR_G[k], ...o[k] } : o[k]; } } catch { /* 손잡이 글이 깨졌으면 기본값 */ }
export const gLvRaw = (x) => { const L = TR_G.lvXp; let n = 0; for (let i = 0; i < L.length; i++) if ((x || 0) >= L[i]) n = i + 1; return n; };
export const wallN = (R, k) => R?.wl?.[k]?.n || 0;
export const capLv = (n) => (n >= 3 ? 10 : TR_G.wallAt[n]);
export const gxpCap = (n) => (n >= 3 ? Infinity : TR_G.lvXp[TR_G.wallAt[n]]);
export const gLv = (R, k) => Math.max(1, Math.min(gLvRaw(R?.gxp?.[k] || 0), capLv(wallN(R, k))));
export const atWall = (R, k) => { const n = wallN(R, k); return n < 3 && (R?.gxp?.[k] || 0) >= gxpCap(n); };
export const maxLv = (R) => TOPIC_KEYS.reduce((a, k) => Math.max(a, (R?.gxp?.[k] || 0) > 0 ? gLv(R, k) : 1), 1);
export const lvName = (n) => TR_G.lvN[Math.max(1, Math.min(10, n)) - 1];
export const lvBar = (R, k) => { const L = gLv(R, k); if (L >= 10) return null; const a = TR_G.lvXp[L - 1], b = TR_G.lvXp[L]; return [Math.min(b, R.gxp[k] || 0) - a, b - a]; };
// 경험치 쌓기(벽 앞에서 멈춘다). 실제로 오른 양을 돌려준다
export function addXp(R, k, n) { if (!TOPICS[k] || !(n > 0)) return 0; const a = R.gxp[k] || 0, b = Math.min(gxpCap(wallN(R, k)), Math.max(a, a + n)); R.gxp[k] = Math.round(b * 10) / 10; return R.gxp[k] - a; }
// 이번 달 문의 비율 가운데 Lv 가 n 이상인 주제의 몫(단계 힘을 문의 전체에 나눠 건다)
export const shareAt = (R, n) => TOPIC_KEYS.reduce((a, k) => a + (gLv(R, k) >= n ? R?.mx?.[k] || 0 : 0), 0);
// 첫 벽(3→4): 주제마다 다름. rel 인연 · spot 경험(그 장소 부스) · bk 공부 · st 둘째 선택지 판정 능력치 · stT 둘째 선택지 · x 벽 장면 글 · ok/okN 넘었을 때(둘째/첫째 선택지)
export const TR_WALL = {
  love: { n: "듣고 싶은 말의 벽", rel: "결혼한 오랜 친구", spot: "rooftop", bk: "연애 심리 책", st: "sense", stT: "손님 눈이 무엇을 기다리는지 먼저 본다",
    x: "\"그래서 고백하면 돼요, 안 돼요?\" 같은 질문이 오늘만 세 번째다. 카드는 '기다림'인데, 손님 눈은 '된다'를 기다린다.",
    ok: "손님 눈을 보다가 카드를 덮었다. \"된다, 안 된다 말고 고백한 다음 날을 같이 그려 봐요.\" 손님이 처음으로 웃었다.", okN: "\"'된다'는 말이 듣고 싶으신 거죠.\" 먼저 그 말을 꺼내니 손님이 고개를 끄덕였다. 그다음 카드 이야기는 훨씬 쉽게 들어갔다." },
  reunion: { n: "미련의 벽", rel: "이별을 오래 겪은 단골", spot: "pub", bk: "애착 심리 책", st: "sense", stT: "같은 질문 다섯 번의 기록을 처음부터 다시 본다",
    x: "같은 손님이 다섯 번째로 묻는다. \"그 사람 연락 올까요?\" 다섯 번 다 달 카드 역방향이었다. 이번엔 뭐라고 해야 하나.",
    ok: "다섯 번의 기록을 나란히 놓으니 질문이 조금씩 바뀌어 왔다. '올까요'에서 '기다려도 될까요'로. 그 변화부터 짚어 주었다.", okN: "\"이번엔 그 사람 말고 손님 이야기를 볼게요.\" 카드는 같았는데 손님이 먼저 울었다. 다음 달 질문은 '연락 올까요'가 아니었다." },
  career: { n: "회사 모르는 리더의 벽", rel: "회사 동기·선배", spot: "alley", bk: "직무 책", st: "write", stT: "채용 단계를 한 장으로 정리해 둔다",
    x: "\"처우 협의 전에 한 장만요.\" 그게 채용의 몇 번째 단계인지 모른다. 펜타클 8을 펴 놓고 말이 안 나온다.",
    ok: "서류부터 입사까지 단계를 종이 한 장에 적어 책상에 붙였다. 다음 손님이 '처우 협의'라고 하자 손이 먼저 그 칸을 짚었다.", okN: "\"지금 어느 단계예요?\" 먼저 물었다. 손님 대답을 따라가니 카드가 짚을 자리가 보였다." },
  money: { n: "책임의 벽", rel: "부동산 사장님", spot: "cowork", bk: "장사 책", st: "write", stT: "리딩마다 '결정은 손님 몫' 한 줄을 붙인다",
    x: "손님이 카드 사진을 찍었다. \"이 카드 믿고 가게 계약할게요.\" 펜타클 10이 갑자기 무겁다.",
    ok: "리딩 끝에 '계약 전에 볼 것 세 가지'를 적어 보냈다. 손님이 그 세 가지를 들고 부동산에 다시 갔다.", okN: "\"카드는 흐름이고 계약서는 숫자예요.\" 둘을 나눠 말하니 손님이 계약서를 다시 꺼냈다." },
  rel: { n: "편들기의 벽", rel: "본가 가족", spot: "cafe", bk: "관계 심리 책", st: "sense", stT: "상대 쪽 자리에 카드를 한 장 더 놓는다",
    x: "\"제 상사가 이상한 거 맞죠?\" 세 번을 듣고 나니 상사 쪽 이야기가 궁금해졌다. 카드는 소드 5.",
    ok: "상사 자리에 카드를 한 장 더 펼쳤다. 손님이 한참 보다가 \"그 사람도 위에서 깨지고 있겠네요\" 했다.", okN: "\"맞다, 아니다 말고 내일 아침 회의를 같이 그려 봐요.\" 편 대신 길을 보니 말이 술술 나왔다." },
  exam: { n: "발표 날의 벽", rel: "스터디카페 수험생", spot: "studyst", bk: "수험 심리 책", st: "sense", stT: "결과보다 마지막 한 달을 읽는다",
    x: "합격자 발표 날. '붙는다'고 읽어 준 손님 셋 가운데 한 명에게서만 연락이 없다.",
    ok: "그날부터 시험 리딩은 결과 대신 마지막 한 달을 읽었다. 떨어진 손님이 다음 해에 다시 찾아왔다.", okN: "연락 없는 손님에게 짧게 적어 보냈다. \"결과와 상관없이 그동안 버틴 시간은 남아요.\" 일주일 뒤 답장이 왔다." },
  mind: { n: "떠안음의 벽", rel: "상담심리를 공부하는 친구", spot: "cafe", bk: "상담 입문서", st: "write", stT: "통화 끝에 할 말을 미리 적어 둔다",
    x: "통화 60분 가운데 카드 이야기는 5분이었다. 끊고 나니 내 마음이 비어 있다. 어디까지 들어야 할까.",
    ok: "통화 끝에 할 말을 적어 두었다. \"오늘은 여기까지 들을게요. 다음엔 이 카드부터.\" 끊고 나서도 마음이 비지 않았다.", okN: "\"제가 들을 수 있는 건 30분이에요.\" 먼저 말하니 손님도 할 말을 골라 왔다. 둘 다 덜 지쳤다." },
};
// 두 번째 벽(6→7)과 세 번째 벽(9→10). {F} = 주제 이름
export const TR_WALL2 = [
  null,
  { n: "빗나감의 벽", x: "{F} 리딩 적중 기록이 서른 번을 넘었다. 그런데 빗나간 한 번이 계속 떠오른다. \"재회할 수 있다면서요.\" 캡처 속 내 문장이 아직 눈에 남아 있다.", ok: "빗나간 리딩들을 한 장씩 다시 읽었다. 틀린 건 카드가 아니라 단정한 문장이었다. 다음 리딩부터 '가능성'과 '조건'을 따로 적었다.",
    okN: "동료 리더에게 빗나간 리딩을 그대로 보여 줬다. \"여기서 손님 말을 안 들었네.\" 한 줄 지적에 서른 번의 적중보다 많이 배웠다." },
  { n: "이름의 벽", x: "{F} 리딩만 오백 건이 넘었다. 옆 상담사가 사주를 얹은 세트 상담을 내놓았다. 손님들이 묻는다. \"거기랑 뭐가 달라요?\"", ok: "오백 건의 기록에서 손님들이 고맙다고 한 문장만 모았다. 그 문장들이 내 상담 소개 첫 줄이 됐다. 그 뒤로 \"거기랑 뭐가 달라요\"는 다시 오지 않았다.",
    okN: "\"저는 카드 세 장으로 한 시간 들어요.\" 그 한 줄을 소개에 걸었다. 찾아오는 손님이 달라졌다." },
];
export const wallName = (k, n) => (n === 0 ? TR_WALL[k]?.n : TR_WALL2[n]?.n) || "벽";
// 재료 이름. 첫 벽: r 인연 · e 경험 · b 공부. 두·세 번째 벽: f 그 주제 적중·유료 수 · r 인연(동료 리더 합평) · b 공부
export const matName = (k, n, m) => (n === 0 ? { r: TR_WALL[k]?.rel, e: `${spotN(TR_WALL[k]?.spot)} 부스`, b: `${TR_WALL[k]?.bk} 또는 연습 노트 ${TR_G.wall.notes}번` } : { f: n === 1 ? `${topicN(k)} 적중 ${TR_G.wall.f2}번` : `${topicN(k)} 유료 ${TR_G.wall.f3}건`, r: "동료 리더 합평", b: "주제 책·연습 노트" })[m] || "";
// 본업·취미 → 주제(그 주제 Lv2 로 시작). 회사원은 진로, 와인 모임은 연애, 글쓰기 모임은 마음, 타로 원데이 클래스는 간판(없으면 연애)
export const JOB_LINK = "career";
export const HOBBY_LINK = { wine: "love", write: "mind", tarot: "*" };
// 판정 확률(core chk 와 같은 식). 벽 장면 추천은 확률이 높은 쪽
export const chkP = (st, stat, dc) => Math.max(0.05, Math.min(0.95, 0.5 + ((st?.[stat] ?? 30) - dc) / 40));

// ───────── 12-15 묶음 3: 덱 6 · 스프레드 7 · 상담 세트 칸 · 명조합 38 · 조합 도감 · 힌트 ─────────
// 덱과 스프레드는 리딩마다 고르지 않는다. '상담 세트' 칸(덱 + 스프레드 + 쓸 손님 유형)을 두고, 칸에 없는 유형은 첫 칸(기본 세트)으로 읽는다.
// 돈: 스프레드는 한 번에 읽는 양(v) × 건당 값(p) 이 0.9~0.96(쓰리 카드만 1) → 스프레드만 바꿔서는 안 는다. 찰떡 손님(fit)이면 ×1.04, 명조합이면 더.
export const DECKS = {
  b: { n: "기본 덱", d: "78장. 적중·후기 기본값", cost: 0 },
  o: { n: "오라클 카드", d: "짧은 문장과 위로. 적중 기록에 넣지 않는다", cost: 2, safe: 1 },
  e: { n: "36장 사건 카드", d: "'언제·누가'가 구체적. 결과가 빨리 돌아온다", cost: 2, fast: 1 },
  w: { n: "옛 목판 덱", d: "숫자 카드에 그림이 없다. 감각 50부터 건당 값 ×1.05", cost: 4, hobby: "tarot" },
  l: { n: "한정판 덱", d: "사진이 잘 받는다. 부스 단골 +", cost: 3 },
  m: { n: "내 손 덱", d: "직접 그린 덱. 단골 전환 +", cost: 0, own: 1 },
};
export const DECK_KEYS = Object.keys(DECKS);
// 12-15 덱 고유 효과(설계안 '성격'). 그 덱으로 읽은 손님 비율만큼 걸린다(setMix 의 덱 비율). 옛 목판 덱은 setFx 안(감각 50부터 건당 값 ×1.05)
// o 오라클: 적중 기록에 넣지 않는다(빗나가도 안전, 맞혀도 입소문 없음) · e 사건 카드: 결과가 빨리 돌아오고(×1.5) 빗나가면 감점 ×1.3
// l 한정판: 세트에 있으면 부스 팔로워 +20% · 오늘의 카드 팔로워 +10% · m 내 손 덱: 단골 전환 +10%(그 덱 비율만큼) · 굿즈 판매(묶음 6)
export const DECK_G = { e: { share: 0.5, miss: 0.3 }, l: { booth: 0.2, card: 0.1 }, m: { reg: 0.1 } };
try { const K = typeof process !== "undefined" && process.env?.TRDECK; if (K) Object.assign(DECK_G, JSON.parse(K)); } catch { /* 기본값 */ }
export const SPREADS = {
  one: { n: "원 카드", c: 1, v: 1.5, p: 0.6, lv: 2, fit: ["fun"] },
  three: { n: "쓰리 카드", c: 3, v: 1, p: 1, lv: 3, fit: ["first"] },
  ab: { n: "양자택일", c: 5, v: 0.8, p: 1.15, lv: 3, fit: ["dec"] },
  rel: { n: "관계 펼치기", c: 6, v: 0.75, p: 1.25, lv: 4, fit: ["anx"] },
  horse: { n: "말굽", c: 7, v: 0.7, p: 1.3, lv: 4, fit: ["first", "conf"] },
  celtic: { n: "켈틱 크로스", c: 10, v: 0.6, p: 1.6, lv: 4, fit: ["big"] },
  year: { n: "열두 달", c: 12, v: 1, p: 1, lv: 3, peak: 1, fit: [] }, // 대목 패키지를 만든 달(11~1월)에만. 값은 지금 대목 패키지 그대로
};
export const SPREAD_KEYS = Object.keys(SPREADS);
export const SET_G = { slots: [1, 2, 3], fit: 1.04, cb3: { unit: 1.08, reg: 1.15, hit: 0.03 }, cb2: { unit: 1.03 }, dexN: 10, oldW: { sense: 50, unit: 1.05 }, hintLv: 4, buzz2: 2 }; // 칸 수(3단계·4단계·브랜드) · 찰떡 · 명조합 셋·둘 · 도감에 적히는 손님 수 · 옛 목판 덱 · 힌트 단계 · 붐 주제 명조합 입소문 ×2
try { const K = typeof process !== "undefined" && process.env?.TRSET; if (K) Object.assign(SET_G, JSON.parse(K)); } catch { /* 기본값 */ }
// 명조합 38: [id, 이름, 주제, 덱, 스프레드, 손님 유형]. 인생이 바뀌어도 같다
export const TR_COMBOS = [
  ["t01", "썸 신호 읽기", "love", "o", "one", "fun"], ["t02", "고백 타이밍", "love", "e", "ab", "dec"], ["t03", "소개팅 전날", "love", "b", "three", "first"], ["t04", "권태기 진단", "love", "w", "rel", "anx"], ["t05", "결혼 앞 마지막 점검", "love", "b", "celtic", "dec"], ["t06", "커플 동반 리딩", "love", "l", "rel", "fun"],
  ["t07", "그 사람 속마음", "reunion", "b", "rel", "anx"], ["t08", "연락 올까요 달력", "reunion", "e", "horse", "conf"], ["t09", "이별 복기", "reunion", "w", "three", "first"], ["t10", "놓아주기 한 장", "reunion", "o", "one", "anx"], ["t11", "재회냐 새 출발이냐", "reunion", "o", "ab", "anx"],
  ["t12", "이직 A냐 B냐", "career", "b", "ab", "dec"], ["t13", "최종 면접 결과", "career", "e", "three", "conf"], ["t14", "퇴사 각 재기", "career", "w", "horse", "anx"], ["t15", "출근길 한 장", "career", "b", "one", "fun"], ["t16", "커리어 5년 지도", "career", "w", "celtic", "big"], ["t17", "연봉 협상 전날", "career", "e", "one", "conf"],
  ["t18", "가게 계약 전 점검", "money", "b", "celtic", "big"], ["t19", "부업 하나 더?", "money", "w", "ab", "dec"], ["t20", "동업 궁합", "money", "w", "rel", "big"], ["t21", "이번 달 지갑", "money", "e", "one", "fun"], ["t22", "신년 총운 패키지", "money", "b", "year", "first"],
  ["t23", "상사와의 거리", "rel", "b", "rel", "conf"], ["t24", "단톡방 손절 고민", "rel", "o", "three", "anx"], ["t25", "명절 앞 가족", "rel", "w", "rel", "first"], ["t26", "친구 결혼식 갈까", "rel", "l", "ab", "dec"], ["t27", "새 팀 첫인상", "rel", "e", "three", "fun"],
  ["t28", "수능 응원 세 장", "exam", "l", "three", "anx"], ["t29", "합격 발표 주간", "exam", "e", "horse", "dec"], ["t30", "재수냐 취업이냐", "exam", "b", "horse", "dec"], ["t31", "자격증 공부 리듬", "exam", "o", "horse", "first"],
  ["t32", "번아웃 쉼표", "mind", "o", "three", "first"], ["t33", "올해의 나", "mind", "b", "year", "big"], ["t34", "자존감 거울", "mind", "w", "one", "first"], ["t35", "생일 리딩", "mind", "l", "horse", "fun"], ["t36", "새벽 두 시 통화", "mind", "o", "celtic", "anx"],
  ["t37", "연말 커플 운", "love", "l", "year", "fun"], ["t38", "내 손으로 그린 한 장", "mind", "m", "one", "first"],
].map(([id, n, f, d, p, t]) => ({ id, n, f, d, p, t }));
export const CB_BY = Object.fromEntries(TR_COMBOS.map((c) => [`${c.d}|${c.p}|${c.t}`, c]));
export const cbOf = (d, p, t) => CB_BY[`${d}|${p}|${t}`] || null;
// 조합 별: 3 = 명조합 · 2 = 셋 중 둘이 어떤 명조합과 맞음 · 0
export function cbStar(d, p, t) { if (cbOf(d, p, t)) return 3; return TR_COMBOS.some((c) => (c.d === d) + (c.p === p) + (c.t === t) >= 2) ? 2 : 0; }
export const defSet = () => ({ d: "b", p: "three", t: null });
// 세트 효과(그 유형 손님에게): 읽는 양 · 건당 값 · 단골 전환 · 적중
export function setFx(set, t, st, deckOk) {
  const S = SPREADS[set.p] || SPREADS.three, d = deckOk ? set.d : "b", star = cbStar(d, set.p, t), fit = S.fit.includes(t);
  const old = d === "w" && (st?.sense ?? 0) >= SET_G.oldW.sense ? SET_G.oldW.unit : 1;
  return { v: S.v, p: S.p * (fit ? SET_G.fit : 1) * old * (star === 3 ? SET_G.cb3.unit : star === 2 ? SET_G.cb2.unit : 1), reg: star === 3 ? SET_G.cb3.reg : 1, hit: star === 3 ? SET_G.cb3.hit : 0, star, cb: star === 3 ? cbOf(d, set.p, t) : null };
}
export const starTx = (n) => (n === 3 ? "★★" : n === 2 ? "★☆" : "☆☆");

// ───────── 12-15 묶음 4: 주제 달력 · 주제 붐 · 경쟁 몰림 ─────────
// 큰 물결: 지금 달력(SEASON)은 그대로. 그 위에 주제 달력(문의 속 주제 비율만 바뀐다, 총 문의는 그대로). 간판이 있으면 간판 주제 달력의 절반만큼 총 문의가 출렁인다.
// 작은 파도: 주제 붐. 다섯 달 묶음마다 판 씨앗 해시로 한 번(80%), 1~3달. 첫 달 내 몫 +48% · 둘째 달 +18%(경쟁 몰림) · 셋째 달 ×0.92. 11~1월 대목에는 경쟁을 붙이지 않는다.
// 붐은 일어난 달에만 알린다(미리 알리지 않는다).
export const TOPIC_CAL = { love: [0.9, 1.2, 1.1, 1.1, 1.2, 1.0, 1.1, 1.0, 0.9, 1.0, 1.2, 1.3], reunion: [1.1, 0.9, 0.9, 1.0, 1.0, 1.0, 1.1, 1.3, 1.2, 1.0, 0.9, 1.1], career: [1.3, 1.2, 1.3, 1.2, 0.9, 0.9, 0.9, 0.9, 1.2, 1.1, 0.9, 1.0],
  money: [1.5, 1.0, 0.9, 0.9, 1.0, 1.0, 0.9, 0.9, 0.9, 1.0, 1.0, 1.3], rel: [1.0, 1.3, 0.9, 1.2, 1.0, 0.9, 0.9, 0.9, 1.3, 1.0, 0.9, 1.0], exam: [1.2, 0.9, 0.8, 0.8, 0.8, 1.0, 0.9, 0.9, 1.0, 1.3, 1.6, 1.0], mind: [1.1, 1.0, 1.0, 0.9, 1.0, 1.0, 1.0, 1.0, 1.0, 1.1, 1.1, 1.2] };
export const BOOMS = [
  { k: "breakup", n: "이별 사연 예능 붐", f: ["reunion", "love"], t: "anx", x: "이별 사연 예능이 화제다. 재회 문의가 갑자기 늘었다." },
  { k: "layoff", n: "구조조정 뉴스", f: ["career"], t: "dec", x: "구조조정 기사가 쏟아졌다. '지금 옮겨도 될까요' 문의가 몰린다." },
  { k: "sidejob", n: "부업 열풍", f: ["money"], t: "big", x: "부업 열풍이다. 가게·동업 상담 문의가 늘었다." },
  { k: "drama", n: "드라마 속 타로 장면", f: ["love", "reunion", "career", "money", "rel", "exam", "mind"], t: "fun", x: "드라마에 타로 장면이 나왔다. 처음 보는 손님이 많아졌다." },
  { k: "exam", n: "시험 경쟁률 기사", f: ["exam"], t: "conf", x: "시험 경쟁률 기사가 돌았다. 발표 주간 문의가 늘었다." },
  { k: "holiday", n: "명절 단톡방 손절 글", f: ["rel"], t: "anx", x: "명절 단톡방 손절 글이 퍼졌다. 가족·친구 관계 문의가 늘었다." },
  { k: "burnout", n: "번아웃 유행어", f: ["mind"], t: "first", x: "'번아웃'이 유행어가 됐다. 마음 상담 문의가 늘었다." },
];
export const BOOM_G = { every: 5, p: 0.8, len: [1, 3], my: [1.48, 1.18, 0.92], peak: [1.48, 1.3, 1.15], mixW: 1.5, typeW: 1.6, calLead: 0.5 };
try { const K = typeof process !== "undefined" && process.env?.TRBOOM; if (K) Object.assign(BOOM_G, JSON.parse(K)); } catch { /* 기본값 */ }
// 달 평균(주제 기본 비율로 가중)이 1이 되게 나눈 주제 달력
export function calOf(k, cal) { const m = (cal || 1) - 1, avg = TOPIC_KEYS.reduce((a, x) => a + TOPICS[x].b * TOPIC_CAL[x][m], 0); return TOPIC_CAL[k][m] / avg; }
// 그 달(t)의 붐: { b 붐, a 몇 달째(0부터) } 또는 null. 판 씨앗 해시라 난수를 안 쓴다
export function boomAt(seed, t) {
  const G = BOOM_G, blk = Math.floor(t / G.every), u = u01(`${seed}:trb${blk}`); if (u >= G.p) return null;
  const st = blk * G.every + Math.floor(u01(`${seed}:trbo${blk}`) * 2), len = G.len[0] + Math.floor(u01(`${seed}:trbl${blk}`) * (G.len[1] - G.len[0] + 1));
  if (t < st || t >= st + len) return null; return { b: BOOMS[Math.floor(u01(`${seed}:trbk${blk}`) * BOOMS.length)], a: t - st };
}
// 이번 달 주제 비율에 곱할 값(달력 × 붐)
export function monthExtra(seed, t, cal) { const o = {}, B = boomAt(seed, t); for (const k of TOPIC_KEYS) o[k] = calOf(k, cal) * (B && B.b.f.includes(k) ? BOOM_G.mixW : 1); return o; }
// 붐이 내 문의에 주는 몫(주제 비율 가중) · 간판 달력
export function boomLead(mx, seed, t, cal) { const B = boomAt(seed, t); if (!B || !mx) return 1; const L = [11, 12, 1].includes(cal) ? BOOM_G.peak : BOOM_G.my, m = L[Math.min(B.a, L.length - 1)]; return 1 + B.b.f.reduce((a, k) => a + (mx[k] || 0), 0) * (m - 1); }
export const calLead = (focus, cal) => (focus && TOPICS[focus] ? 1 + BOOM_G.calLead * (calOf(focus, cal) - 1) : 1);

// ───────── 12-15 묶음 5: 칭호(주제 21 + 특별 8) · 간판 이미지 · 1차·2차 전직(방향 넷) ─────────
// 주제 칭호: 그 주제 Lv5 '잘 보는 집' · Lv7 '전문' · Lv10 '의 대가'. 간판 주제 칭호가 그 주제 새 문의·단골 전환을 올린다.
// 간판 이미지: 최근 3달 유료 리딩 중 한 주제가 60% 넘으면 '굳는 중', 그 주제 '전문' 칭호가 붙으면 '굳음'(먼 주제 문의 ×0.85 · 먼 주제 후기 ×0.8).
// 전직: 4단계가 된 달(또는 그 뒤 첫 조용한 달) 방향 하나 · 브랜드 + 어느 주제 Lv5 면 2차. 효과는 스킬 트리(tr_tree.js, 묶음 5-2)에서 포인트로 찍는다.
export const TTL_G = { lv: [5, 7, 10], lead: [0.08, 0.15, 0.2], reg: [1.1, 1.2, 1.25], imgShare: 0.6, far: { lead: 0.85, rev: 0.8 } };
export const topicTitle = (k, i) => [`${topicN(k)} 잘 보는 집`, `${topicN(k)} 전문`, `${topicN(k)}의 대가`][i];
export const NEAR = { love: ["reunion", "rel"], reunion: ["love", "mind"], career: ["money", "exam"], money: ["career"], rel: ["love", "mind", "career"], exam: ["career", "mind"], mind: TOPIC_KEYS.filter((k) => k !== "mind") };
export const isFar = (f, k) => !!f && k !== f && !(NEAR[f] || []).includes(k) && f !== "mind";
// 특별 칭호: [id, 이름, 얻는 법 글(얻은 뒤에만 보인다), 판정]
export const SP_TITLES = [
  ["two", "두 우물 리더", "두 주제 Lv5", (R) => TOPIC_KEYS.filter((k) => gLv(R, k) >= 5).length >= 2],
  ["five", "뭐든 보는 집", "다섯 주제 Lv5", (R) => TOPIC_KEYS.filter((k) => gLv(R, k) >= 5).length >= 5],
  ["line", "선 밖의 질문을 돌려보낸 사람", "카드로 답하지 않는 질문에 선을 그은 것 20번", (R) => (R.tb || 0) >= 20],
  ["dex", "조합 도감 절반", "명조합 19개", (R) => Object.keys(R.cb || {}).length >= 19],
  ["reg", "단골 100명", "단골 100명", (R, T) => (T.regulars || 0) >= 100],
  ["surf", "붐 서퍼", "간판 주제 붐 첫 달 세 번", (R) => (R.bs1 || 0) >= 3],
  ["deck", "덱 다섯 벌", "덱 다섯 벌", (R) => Object.keys(R.dk || {}).length >= 5],
  ["hit", "날짜를 맞히는 사람", "한 주제 적중 100번", (R) => TOPIC_KEYS.some((k) => (R.hit?.[k] || 0) >= 100)],
];
// 방향(상담형·예언형·콘텐츠형·가게형)과 1·2차 전직 장면은 tr_tree.js(데이터)와 tarot.js clsScene(묶음 5-2) 으로 옮겼다.

// ───────── 12-15 묶음 6: 10년 뒤(주제 섞기 · 새 주제 · 내 손 덱). 조건이 맞는 달에 그때 생기고, 화면에 미리 알리지 않는다 ─────────
// 숫자 손잡이 LATE_G(측정용 TRLATE='{"mixLv":7}'). 난수를 쓰지 않는다(운의 폭은 판 씨앗 해시 정규값 zOf).
export const LATE_G = {
  yrs: 120, // 타로를 시작하고 이만큼 달
  mixLv: 7, // 두 주제가 이 단계(주제 섞기)
  share: 0.15, unit: 1.15, vol: 0.4, // 섞은 상품: 그달 유료 리딩의 몫 · 건당 값 · 운의 폭(설계안 ×1.6, 평균 1을 지키는 꼴 exp(vz − v²/2))
  flopZ: -1.28, flopRep: 10, flopGap: 3, // 망함: 정규값이 이보다 낮은 달(10%) · 평판 −10 · 석 달에 한 번
  ntReg: 10, ntYr: 12, regP: 0.08, // 새 주제: 섞은 상품으로 단골 10명(시작 1년 안) 또는 섞은 주제에 붐 · 섞은 손님의 단골 전환
  mk0: 0.4, mkUp: 36, cp: [4, 8], cpUp: 0.08, cpMax: 2, lead: 0.12, orig: 0.1, // 새 주제 시장 40% → 3년에 100% · 따라 하는 상담사 4~8달 뒤 달 +8%(2배까지) · 문의 +12% × 시장 ÷ √몰림 · 원조 건당 값 +10%
  deck: { n: 12, used: 4, sense: 70, senseTree: 60 }, // 내 손 덱: 그리기 12번 · 써 본 덱 넷 · 감각 70(트리 '내 덱 준비' 60)
  goods: { base: 2, perFol: 5000, price: 2.5, decay: 0.03, lo: 0.45 }, // 내 손 덱 굿즈: 달 (2 + 팔로워/5천)개 × 2.5만, 달마다 3%씩 식고 45% 밑으로는 안 내려감
};
try { const K = typeof process !== "undefined" && process.env?.TRLATE; if (K) { const o = JSON.parse(K); for (const k of Object.keys(o)) LATE_G[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...LATE_G[k], ...o[k] } : o[k]; } } catch { /* 기본값 */ }
// 판 씨앗 해시 정규값(상자-뮐러, 난수 흐름을 건드리지 않는다)
export const zOf = (key) => { const a = Math.max(1e-5, u01(`${key}:a`)), b = u01(`${key}:b`); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
// 섞은 상품 이름 · 새 주제 이름 셋(두 주제 짝, 키는 TOPIC_KEYS 순서)
export const MIX_NAMES = {
  "love|reunion": ["다시 시작하는 연애", ["두 번째 연애 운", "헤어진 뒤 1년", "다시 만난 사람"]],
  "love|career": ["커플 이직 상담", ["커플 이직 운", "사내 연애 운", "맞벌이 궁합"]],
  "love|money": ["결혼 자금 운", ["결혼 자금 운", "신혼집 운", "커플 통장 궁합"]],
  "love|rel": ["상견례 운", ["상견례 운", "양가 궁합", "친구 소개 운"]],
  "love|exam": ["시험 끝나고 연애", ["캠퍼스 연애 운", "합격 뒤 연애 운", "스터디 썸"]],
  "love|mind": ["나를 아끼는 연애", ["연애 쉬는 해", "혼자여도 괜찮은 해", "연애 번아웃"]],
  "reunion|career": ["헤어진 뒤 이직", ["헤어지고 떠나는 운", "퇴사 후 재회", "새 도시 운"]],
  "reunion|money": ["돈 문제로 헤어진 뒤", ["갈라선 동업 운", "정리하는 돈 운", "다시 일어서는 해"]],
  "reunion|rel": ["멀어진 친구 다시", ["멀어진 친구 운", "화해 타이밍", "옛 동료 재회"]],
  "reunion|exam": ["재수와 재회", ["재도전 운", "두 번째 시험 운", "다시 붙는 해"]],
  "reunion|mind": ["놓아주는 연습", ["놓아주는 해", "미련 정리 운", "마음 정리 달력"]],
  "career|money": ["퇴사 후 1년 자금", ["퇴사 후 1년", "창업 첫해 운", "프리랜서 운"]],
  "career|rel": ["새 팀 적응", ["새 팀 궁합", "상사 궁합", "이직 첫 석 달"]],
  "career|exam": ["자격증 이직", ["자격증 이직 운", "늦깎이 시험 운", "전직 준비 운"]],
  "career|mind": ["번아웃 이직", ["쉬어 가는 이직", "번아웃 퇴사 운", "안식년 운"]],
  "money|rel": ["동업 궁합", ["동업 궁합", "가족 돈 문제", "계모임 운"]],
  "money|exam": ["시험 비용 운", ["유학 자금 운", "학원비 운", "장학금 운"]],
  "money|mind": ["돈 걱정 내려놓기", ["돈 불안 상담", "소비 습관 운", "부자 마음 운"]],
  "rel|exam": ["스터디 궁합", ["스터디 궁합", "룸메이트 궁합", "조별 과제 운"]],
  "rel|mind": ["사람 피로 상담", ["사람 피로 운", "혼자의 해", "관계 정리 달력"]],
  "exam|mind": ["시험 불안 다독이기", ["시험 불안 상담", "합격 전날 마음", "공부 번아웃"]],
};
export const mixKey = (a, b) => { const i = TOPIC_KEYS.indexOf(a), j = TOPIC_KEYS.indexOf(b); return i <= j ? `${a}|${b}` : `${b}|${a}`; };
export const mixName = (a, b) => MIX_NAMES[mixKey(a, b)]?.[0] || `${topicN(a)} × ${topicN(b)}`;
export const ntNames = (a, b) => MIX_NAMES[mixKey(a, b)]?.[1] || [mixName(a, b)];
// 새 주제 시장(0.4 → 1, 3년) · 따라 하는 상담사 몰림(1 → 2)
export const ntMarket = (nt, t) => Math.min(1, LATE_G.mk0 + (1 - LATE_G.mk0) * Math.max(0, t - nt.t) / LATE_G.mkUp);
export const ntCrowd = (nt, t) => (t - nt.t < nt.cpA ? 1 : Math.min(LATE_G.cpMax, 1 + LATE_G.cpUp * (t - nt.t - nt.cpA + 1)));
