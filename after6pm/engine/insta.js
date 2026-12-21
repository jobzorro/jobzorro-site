// 인별그램 v2(11-22): '매력으로 크는 투잡' → '컨셉을 설계하고 지키는 게임'.
// 성장 = 컨셉 일관성 × 트렌드와 맞음 × 업로드 리듬(약속·연속 기록) × 커뮤니티 온도(팬심·논란) × 숨은 수요·경쟁.
// 매력은 얼굴 공개 컨셉에서만 +10% 안팎. 감각은 '컨셉대로' 게시물의 일관성 상승 폭에만.
// 예전 칸(f, eng, posts, reels, niche, face, deals, gongN …)은 이야기 보강(story/insta.js)·엔딩·특전이 읽으므로 그대로 둔다.
import * as D from "./defs.js";
import { addMoney, log, gainStat, mod, applyEff, won, ensureRel, addAff, openScene, CHAR, jo } from "./core.js";
import * as SYN from "./syn.js";
import * as BIG from "./big.js";
import * as SJ from "./sj.js"; // 초반 고생 배율(ramp)
import { hashStr, makeRng } from "./rng.js";
import * as IT from "./items.js"; // 12-15 아이템 자랑(크게 보기 → 인별에 자랑하기)
import * as IGP from "./igpost.js"; // 12-09 게시물 그림·글(번호만 저장, 엔진 난수 안 씀)
import * as GEN from "../gen/data.js"; // 12-10 플랫폼 화면·유리한 점(IG_PLAT)
import * as UND from "./und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 0 · false)
import * as GG from "./iggong.js"; // 12-13 공동구매 고르기(제안 3건 · 회사 · 숨은 품질)
import * as CREW from "./igcrew.js"; // 12-13 인플루언서 이야기(찾아오는 사람·합방·싸우는 컨셉·모임)
import * as RPG from "./ig_rpg.js"; // 12-14 분야 RPG 묶음 1(스위치 IG_RPG_ON 이 꺼져 있으면 아무것도 읽지 않는다)
import * as TR from "./tree.js"; // 12-15 묶음 5: 공통 스킬 트리 틀(순수 함수)
import * as IGT from "./ig_tree.js"; // 12-15 묶음 5: 인별 트리 데이터·칭호
import * as IPL from "./insta_plat.js"; // 12-19 플랫폼 묶음: 올릴 글 후보(네 칸) · 플랫폼 적응 과제 · 글 화보(스위치 IG_PLAT_ON)
// 12-15 묶음 5: 찍은 트리 칸의 효과 합(스위치를 끄면 늘 0 → 아래 곱하기·더하기가 고치기 전과 같은 값)
const tx = (s, k) => { const T = IG_RPG_ON ? s.ins?.rpg?.tr : null; return T ? TR.fx(IGT.IG_TREE, T, k) : 0; };
const offCap = (s) => 4 + tx(s, "slots"); // 협찬함 칸(묶음 5 에이전시 계약 +2)
const gongK = (s) => 1 + tx(s, "gong"); // 공구 수익 배수(묶음 5)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const fmt = (n) => Math.round(n).toLocaleString();
const company = (s) => !(s.co?.quit || s.co?.fired);

// ───────── 컨셉 4축 ─────────
// d: 수요(더하기), c: 경쟁(더하기). 주제는 기본값, 나머지 축은 보정. 조합 보정(PAIRS)과 판마다 다른 숨은 값(±0.15)이 더해진다
export const TOPICS = {
  daily: { n: "일상", d: 1.0, c: 0.8, ic: "☀" },
  fit: { n: "운동", d: 1.2, c: 0.75, ic: "💪", hobby: ["run", "climb"] },
  food: { n: "맛집", d: 1.15, c: 0.7, ic: "🍜", hobby: ["cook", "wine"] },
  space: { n: "공간", d: 0.9, c: 0.45, ic: "🛋", job: "pr" },
  career: { n: "커리어", d: 0.78, c: 0.3, ic: "💼", job: "cs" },
  travel: { n: "여행", d: 1.1, c: 0.65, ic: "✈", hobby: ["travel", "camp"] },
  pet: { n: "반려동물", d: 1.05, c: 0.5, ic: "🐾" },
  fashion: { n: "패션", d: 1.25, c: 0.85, ic: "👗", hobby: ["photo"] },
};
// 12-14 분야 RPG 묶음 1(스위치를 켤 때만): 주제 이름 넓히기(커리어·재테크 · 패션·뷰티, 수요·경쟁 값은 그대로) · 촬영 행동 등록(defs.js 는 건드리지 않는다)
export const IG_RPG_ON = RPG.IG_RPG_ON;
export const rpgOn = (s) => IG_RPG_ON && !!s?.ins?.rpg;
if (IG_RPG_ON) {
  for (const [k, n] of Object.entries(RPG.TOPIC_RENAME)) if (TOPICS[k]) TOPICS[k].n = n;
  if (D.ACTIONS && !D.ACTIONS.in_shoot) D.ACTIONS.in_shoot = { n: "촬영", sn: "촬영", track: "일", ap: 1, hp: RPG.IG_RPG.shoot.hp, desc: "컨셉 분야 장소에서 찍는다(인별 앱에서는 장소를 고를 수 있다). 조각이 콘텐츠 카드가 되어 노트에 들어간다(달 2번)" }; // QA 2차: 홈 빠른 창은 장소 자동
  // 12-14 묶음 2: 분야 책(⚡1, 달 2번) · 분야 모임(⚡1, 달 1번). 레퍼런스 영상은 행동력이 없어 행동이 아니다(watchVideo)
  if (D.ACTIONS && !D.ACTIONS.in_book) D.ACTIONS.in_book = { n: "레퍼런스 사진집", sn: "사진집", /* 12-21 재미 손질: RPG 단추 이름을 인별 말로 */ track: "일", ap: 1, hp: 1, desc: "한 분야 책을 읽는다. 그 분야 경험치 +8(달 2번)" };
  if (D.ACTIONS && !D.ACTIONS.in_meet) D.ACTIONS.in_meet = { n: "같은 분야 계정 모임", sn: "계정 모임", track: "일", ap: 1, hp: 2, desc: "같은 분야 사람들을 만난다. 그 분야 경험치 +10(달 1번)" };
}
// col: 피드 9칸 색(이 톤으로 맞춰진다)
export const TONES = {
  pastel: { n: "파스텔", d: 0.05, c: 0.15, col: ["#f9d5e5", "#e3d5f9", "#d5f0f9", "#fbe7c6"] },
  film: { n: "필름 감성", d: 0.05, c: 0.05, col: ["#c9b79c", "#a68a64", "#d8cbb3", "#8c7a5b"] },
  black: { n: "블랙 미니멀", d: -0.05, c: -0.1, col: ["#1d1d1f", "#3a3a3c", "#e5e5e5", "#6e6e73"] },
  bmov: { n: "B급 유머", d: 0.1, c: -0.15, col: ["#ffe14d", "#ff7a59", "#7ce38b", "#59b8ff"] },
  lux: { n: "고급", d: 0, c: 0.05, col: ["#1f2a44", "#c8a96a", "#f3eee4", "#6b4f2a"] },
};
// ap·hp: 올리기 한 번의 품. g: 한 편의 크기. 릴스·브이로그는 크게 흔들린다(터질 수도)
export const FMTS = {
  photo: { n: "사진 카드", d: -0.05, c: 0, ap: 1, hp: 2, g: 1.0, vol: 0.25 },
  reels: { n: "릴스", d: 0.2, c: 0.15, ap: 2, hp: 5, g: 1.45, vol: 0.65 },
  info: { n: "정보 카드", d: 0, c: -0.1, ap: 1, hp: 3, g: 1.0, vol: 0.2, save: 1 },
  vlog: { n: "브이로그", d: 0.1, c: -0.05, ap: 2, hp: 6, g: 1.35, vol: 0.5, fan: 1 },
};
// g: 성장 배수(얼굴 공개는 매력으로 따로 계산), eye: 회사 눈치
export const FACES = {
  face: { n: "얼굴 공개", d: 0.05, c: 0.05, g: 1, eye: true },
  hand: { n: "손만", d: 0, c: 0, g: 1 },
  voice: { n: "목소리만", d: -0.02, c: -0.05, g: 0.98 },
  char: { n: "캐릭터", d: -0.05, c: -0.1, g: 0.96 },
};
// 잘 맞는 조합·안 맞는 조합 [축 값, 축 값, 수요, 경쟁]
const PAIRS = [
  ["career", "info", 0.18, 0], ["career", "bmov", 0.1, -0.05], ["career", "pastel", -0.1, 0],
  ["fit", "reels", 0.12, 0.15], ["fit", "pastel", 0.05, 0.1], ["fit", "voice", -0.08, 0],
  ["food", "film", 0.12, 0.05], ["food", "info", 0.08, -0.05], ["food", "black", -0.08, 0],
  ["space", "black", 0.12, 0], ["space", "photo", 0.08, 0], ["space", "bmov", -0.1, 0],
  ["pet", "bmov", 0.15, 0], ["pet", "reels", 0.1, 0.1], ["pet", "lux", -0.1, 0],
  ["fashion", "lux", 0.1, 0.1], ["fashion", "face", 0.1, 0.05], ["fashion", "char", -0.15, 0],
  ["travel", "vlog", 0.15, 0], ["travel", "film", 0.06, 0.05], ["travel", "info", 0.06, -0.05],
  ["daily", "vlog", 0.06, 0.05], ["daily", "pastel", 0, 0.1], ["bmov", "char", 0.08, -0.05], ["lux", "char", -0.1, 0],
];
// 업로드 약속: need = 한 달에 채울 '올리기' 수(올리기 한 번 = 한 주치 몰아 올리기), mult = 노출 배수, mental = 매달 멘탈
export const PLANS = {
  2: { n: "주 2회", need: 1, mult: 1.0, mental: 0, tire: 0 },
  3: { n: "주 3회", need: 2, mult: 1.15, mental: -1, tire: 1 },
  5: { n: "주 5회", need: 3, mult: 1.3, mental: -3, tire: 2 },
};
// 게시물 종류
export const POSTS = {
  on: { n: "컨셉대로", d: "일관성 +, 노출 그대로" },
  drift: { n: "살짝 벗어난 글", d: "일관성 −4, 가끔 의외의 반응" },
  off: { n: "완전 딴 얘기", d: "일관성 −12, 노출 ×0.6, 멘탈 +3" },
};
// 컨셉 수명: 컨셉을 정하고(비틀고) 지난 달 수
export const STAGES = [{ at: 0, n: "신선", m: 1.0 }, { at: 4, n: "성장", m: 1.2 }, { at: 16, n: "포화", m: 0.95 }, { at: 32, n: "식상", m: 0.72 }];
export const AXES = { topic: TOPICS, tone: TONES, fmt: FMTS, face: FACES };
const OLD_TOPIC = { daily: "daily", fit: "fit", food: "food", space: "space", career: "career", travel: "travel" };

// ───────── 유명인·핫플(인물은 data/chars_insta.json, 묶음 '인별') ─────────
// minF: 이 팔로워부터 연락이 온다. tp: 잘 맞는 주제(빈 배열 = 아무나)
export const CELEBS = {
  s001: { minF: 20000, tp: ["fashion", "daily", "food"], role: "톱 인플루언서" },
  s002: { minF: 60000, tp: [], role: "배우 겸 예능인" },
  s003: { minF: 6000, tp: ["food", "travel", "daily"], role: "스타 셰프" },
  s004: { minF: 3000, tp: ["fashion", "space", "travel", "daily", "pet"], role: "화보 포토그래퍼" },
  s005: { minF: 15000, tp: ["fit", "daily", "pet", "fashion"], role: "숏폼 크리에이터" },
  s006: { minF: 8000, tp: ["travel", "food", "career", "fit"], role: "여행 크리에이터" },
};
// 핫플: cine = 화보 키(배경은 insta_app.js CINE_BG)
export const HOTS = {
  roof: { n: "성숲길 루프톱 카페", tp: ["food", "daily", "fashion", "space"], cine: "in_hot_roof", cost: 6 },
  river: { n: "한강 노을 스팟", tp: ["daily", "fit", "travel", "pet"], cine: "in_hot_river", cost: 2 },
  popup: { n: "성숲길 팝업 거리", tp: ["fashion", "food", "career", "daily"], cine: "in_hot_popup", cost: 5 },
  gallery: { n: "서촌 골목 갤러리", tp: ["space", "career", "fashion", "travel"], cine: "in_hot_gallery", cost: 4 },
};

// ───────── 인별 특이 요소 3개(11-22, f30): 뒷광고 · 계정 정지와 부계정 · 오프라인 팬 모임 ─────────
// 효과 크기는 여기만 고치면 된다(밸런스 손잡이)
export const F30 = {
  // 뒷광고: 브랜드가 '광고' 표시를 빼 달라고 DM. 빼면 단가↑, 대신 life 달 동안 매달 들킬 수 있다
  ad: { askP: 0.15, askF: 2000, mul: 1.6, softMul: 1.25, softRisk: 0.4, walk: 0.35, catchP: 0.035, fBig: 50000, heat: 0.3, life: 18, fineK: 2.5, fineMin: 50, hideCtrv: 0.5, doubtW: 1.5 },
  // 계정 정지: hackRisk(수상한 링크·로그인 알림 무시)와 논란이 높을수록 잦다. 부계정은 본계정의 share 까지 따라 큰다
  ban: { w: 0.3, hackW: 2, ctrvW: 1, minF: 2000, appealDc: 45, okM: 1, ngM: 3, carry: 0.3, newKeep: 0.1, fanPerM: -3 },
  sub: { minF: 1000, share: 0.15, rate: 0.12, base: 10, mental: -1, tired: 0.5 },
  // 팬 모임: 팬심 minFan 이상·팔로워 minF 이상, gap 달에 한 번. 오는 사람 = √팔로워 × k × (팬심/70)² × (1 + 충성 팬 × loyalK)
  meet: { minFan: 70, minF: 3000, gap: 8, k: 0.22, loyalK: 0.04, faceK: 1.15, promise: 1.6, small: { seats: 20, cost: 10 }, big: { seats: 80, cost: 80, ticket: 2, minF: 8000 }, ok: 0.85, mid: 0.5, loyalEng: 0.0004 },
};

// ───────── 챌린지(11-26): 플랫폼 이사 · AI 계정 홍수 · 광고 표시 단속 ─────────
// 세기 손잡이 IGK(환경변수): 이사 때 잃는 팔로워 비율과 협찬 단가 하락폭에 곱한다. 기본 0.7 = 봇 400판에서 2회차 파이어율 약 32%(1.0 이면 약 25%)
const IGK = (typeof process !== "undefined" && +process.env.IGK) || 0.7;
const IGMV = typeof process !== "undefined" && process.env?.IGMV !== undefined ? +process.env.IGMV : 6; // 봇: 이사가 오면 이만큼(달) 버티다 갈아탄다(0 = 바로)
export const IG_CH = {
  k: IGK,
  // 플랫폼 이사: warnT 예고, firstT(+0~firstJit) 첫 이사, 그 뒤 gap±gapJit 달마다. 갈아타면 팔로워의 keepLo~keepHi 만 따라온다(감각·팬심이 높으면 위쪽)
  // 버티면 노출이 해마다 decayY 씩(달마다 나눠서, 최대 decayMax) 빠지고, 1년 늦을 때마다 따라오는 비율 −lateStep(최저 keepMin). 갈아탄 뒤 newM 달은 올리기 ⚡+newAp
  mv: { warnT: 36, firstT: 60, firstJit: 6, gap: 48, gapJit: 6, keepLo: 0.35, keepHi: 0.5, prep: 0.03, lateStep: 0.05, keepMin: 0.25, newM: 3, newAp: 1, decayY: 0.1, decayMax: 0.6, smallF: 500,
    v2: { first: 48, firstJit: 6, gap: 66, gapJit: 6, warn: 24, sim: { 2: 1 }, band: [0.65, 0.75], spBand: [0.85, 0.95], charm0: 40, charmR: 120 } }, /* 12-20 대표 "바운더리폭을 65~75이냐 85~95냐 이차이만 두고 매력에 기초해서": 보통 이사 65~75% · 비슷한 플랫폼(sim: 쇼릴 → 온에어)과 판 마지막 이사 85~95%, 띠 안의 자리는 매력(40 → 아래, 160 → 위). 이사 준비·트리 보너스는 띠 위를 못 넘고, 늦게 옮기면 띠 아래로 15%p까지 */ /* sim: { 옮겨 갈 대세: 비슷한 곳 } — 쇼릴(짧은 영상) → 온에어(라이브)는 둘 다 영상이라 90%(12-20 대표 "비슷한 플랫폼으로 이사는 90% 따라오는 거 하나") */ /* 12-20 IGMV2_ON: 인별 시작 48~54달 뒤 첫 이사, 그 뒤 60~72달마다, 예고는 첫 이사 24달 전, 판 마지막 이사는 90% */
  // AI 계정 홍수: t0 부터 협찬 단가가 해마다 perY, 최대 max 내려간다. '진짜 사람' 신뢰도 100 이면 하락폭 ×hi, 0 이면 ×lo. 팔로워 이탈은 신뢰도 100 → ×churnHi, 0 → ×churnLo
  ai: { t0: 72, perY: 0.05, max: 0.35, hi: 0.5, lo: 1.2, cap: 0.6, churnHi: 0.8, churnLo: 1.2 },
  // '진짜 사람' 신뢰도(0~100): onT 부터 움직인다. 얼굴·현장이 나온 달은 +(한 달 capM 까지), 올리기만 한 달 idle, 안 올린 달 none
  real: { init: 60, onT: 60, face: 2, vlog: 2, field: 5, meet: 10, meetBig: 14, meetNg: 3, dm: 1, capM: 12, idle: -1.5, none: -3, ban: -1, shootHp: 3 },
  // 광고 표시 단속: t0 부터 숨긴 광고가 들킬 확률 ×mul
  law: { t0: 48, mul: 1.5 },
};
// 대세(게임 안 가상의 이름). 0 = 지금의 사진 피드
export const PLATS = [
  { n: "사진 피드", d: "정사각형 사진과 캡션" },
  { n: "짧은 영상 '쇼릴'", d: "15초짜리 세로 영상" },
  { n: "라이브 '온에어'", d: "편집 없는 실시간 방송" },
  { n: "음성 방 '소곤'", d: "얼굴 없이 목소리로 모이는 방" },
  { n: "3D 공간 '룸인'", d: "내 방을 통째로 올리는 공간" },
  { n: "구독 편지 '레터함'", d: "아는 사람끼리만 받아 보는 글" },
];
export const platOf = (i) => PLATS[i] || { n: `새 물결 ${i - PLATS.length + 1}호`, d: "또 새로운 것" };
// 12-10 플랫폼마다 화면 한 벌과 유리한 점(data/insta_plat.json). 7번째 대세부터는 1~5벌을 돌려 쓴다. 봇 끄기 IGPLAT=0
const PLAT_OFF = typeof process !== "undefined" && process.env?.IGPLAT === "0";
export const PLAT_ON = () => !PLAT_OFF && !!GEN.IG_PLAT?.plats?.length;
export const plName = (i) => (i >= PLATS.length ? platOf(i).n : skinAt(i)?.word || platOf(i).n); // 7번째 대세부터는 '새 물결 n호'
export function skinAt(i) { const L = GEN.IG_PLAT?.plats; if (!L?.length) return null; const n = L.length; return L[i < n ? i : 1 + ((i - 1) % (n - 1))]; }
export const skinOf = (s) => (PLAT_ON() ? skinAt(s.ins?.pf?.at || 0) : null);
export const pfFx = (s) => skinOf(s)?.fx || {};
// 지금 있는 곳의 노출 배수(컨셉 축·일관성)
export function pfMul(s) {
  const F = pfFx(s), I = s.ins, cc = I?.cc; if (!cc) return 1;
  let m = (F.all || 1) * (F.fmt?.[cc.fmt] || 1) * (F.face?.[cc.face] || 1) * (F.topic?.[cc.topic] || 1) * (F.tone?.[cc.tone] || 1);
  if (F.consK) m *= clamp(1 + F.consK * ((I.cons ?? 70) - 70) / 30, 0.6, 1.4); // 룸인: 일관성 70 기준
  return clamp(m, 0.75, 1.25);
}
// 협찬 단가 배수(플랫폼 · 팬심)
export function pfPay(s) { const F = pfFx(s); return (F.pay || 1) * (F.payFan ? clamp(1 + F.payFan * ((s.ins?.fan ?? 50) - 50) / 50, 0.85, 1.15) : 1); }

// ───────── 상태 ─────────
export function init() {
  return { v: 2, f: 0, posts: 0, reels: 0, eng: 0.06, niche: null, face: false, lv: 1, deals: 0, monthRev: 0, postT: -1, gongT: -99, hist: [], dealsDone: 0,
    cc: null, cons: 50, plan: 3, streak: 0, bestStreak: 0, angry: 0, miss: 0, ccAge: 0, rbT: -99, fan: 40, ctrv: 5, tired: 0,
    feed: [], inbox: null, pile: 0, inbN: 0, dm: [], dmSeq: 0, offers: [], offSeq: 0, reveal: 0, hints: [], insT: -1,
    trend: null, seed: 0, rh: [], mo: null, ev: { seen: {}, t: -99 }, met: {}, hot: [], eraT: -99, brand: null, algoHit: null, fade: 0, scamClick: 0,
    hidAds: [], adHeat: 0, adPend: 0, ban: null, hackRisk: 0, sub: { f: 0, on: false }, meetT: -99, meetN: 0, loyal: 0,
    pf: null, real: IG_CH.real.init, rmV: 0, rmAct: 0, fsT: -99, ...(IG_RPG_ON ? { rpg: RPG.rpgInit() } : {}) }; // 챌린지(11-26): pf 는 ens 에서 판 시드로 채운다 · 12-14 rpg: 분야 RPG(스위치를 켤 때만)
}
// 챌린지 칸(예전 저장에도 채운다). pf: era 지금 대세 번호 · at 내가 있는 곳 · next 다음 이사 달 · holdT 버티기 시작한 달 · newM 갈아탄 뒤 고생 남은 달
function ensCh(s, I) {
  const M = IG_CH.mv, t = s.t || 0;
  if (!I.pf && D.IGMV2_ON) I.pf = { era: 0, at: 0, next: null, v2: 1, warn: 0, holdT: null, newM: 0, prep: 0, n: 0 }; /* 12-20 next 는 인별을 시작한 달을 알 때(chScene) 잡는다 */
  if (D.IGMV2_ON && I.pf && !I.pf.v2 && !I.pf.era) { I.pf.v2 = 1; I.pf.next = null; } /* 예전 저장: 아직 첫 이사 전이면 새 일정으로 다시 잡는다 */
  if (!I.pf) { const first = M.firstT + hashStr((I.seed || 7) + ":pf") % (M.firstJit + 1); I.pf = { era: 0, at: 0, next: Math.max(first, t + 6), warn: t > M.firstT ? 1 : 0, holdT: null, newM: 0, prep: 0, n: 0 }; }
  if (I.real === undefined) I.real = IG_CH.real.init;
  if (I.rmV === undefined) I.rmV = 0;
  if (I.fsT === undefined) I.fsT = -99;
}
// 특이 요소 칸(예전 저장에도 채운다)
function ensF30(I) {
  if (!Array.isArray(I.hidAds)) I.hidAds = [];
  if (I.adHeat === undefined) I.adHeat = 0;
  if (I.adPend === undefined) I.adPend = 0;
  if (I.ban === undefined) I.ban = null;
  if (I.hackRisk === undefined) I.hackRisk = 0;
  if (!I.sub) I.sub = { f: 0, on: false };
  if (I.meetT === undefined) I.meetT = -99;
  if (I.meetN === undefined) I.meetN = 0;
  if (I.loyal === undefined) I.loyal = 0;
}
export const banned = (s) => !!(s.ins?.ban && s.ins.ban.left > 0);
// 예전 저장 호환: niche → 주제, 나머지는 기본값. 모든 입구에서 부른다(가볍다)
export function ens(s) {
  const I = s.ins; if (!I) return null;
  if ((I.v || 1) < 2) {
    const d = init();
    for (const k of Object.keys(d)) if (I[k] === undefined && k !== "rpg") I[k] = d[k]; // 12-14 rpg 는 아래 rpgAdopt 가 게시물 수를 보고 채운다
    if (I.niche && !I.cc) I.cc = { topic: OLD_TOPIC[I.niche] || "daily", tone: "film", fmt: "photo", face: I.face ? "face" : "hand" };
    I.plan = 2; I.cons = I.niche ? 55 : 50; I.ccAge = I.niche ? 8 : 0; I.v = 2;
  }
  if (!I.seed) I.seed = hashStr(String(s.seed ?? s.rs?.v ?? 0) + (s.me?.name || "") + "ins") || 7; // 버그 10: 판 시드에서(난수 진행 상태는 달마다 달라진다)
  if (!I.ev) I.ev = { seen: {}, t: -99 };
  if (!I.met) I.met = {};
  ensF30(I);
  ensCh(s, I);
  if (IG_RPG_ON && !I.rpg) rpgAdopt(s, I); // 12-14 분야 RPG: 스위치를 끈 채 저장한 판
  else if (IG_RPG_ON && (I.rpg.v || 1) < 6) rpgFix(s, I); // 12-14 묶음 2: 묶음 1 꼴(v1) 저장 → v2(경험치는 첫 벽 앞에서 멈춘다) · 12-15 묶음 3: v3 칸 채움
  return I;
}
// ───────── 챌린지 계산(화면·봇도 쓴다) ─────────
export const holding = (s) => { const P = s.ins?.pf; return !!(P && P.at < P.era && P.holdT != null); };
export const holdM = (s) => (holding(s) ? Math.max(0, s.t - s.ins.pf.holdT) : 0);
// 버티는 동안의 노출 배수(해마다 10%씩, 달마다 나눠서)
export function pfReach(s) { const M = IG_CH.mv; return holding(s) ? Math.max(1 - M.decayMax, 1 - M.decayY * (holdM(s) + 1) / 12) : 1; }
// 지금 갈아타면 따라오는 팔로워 비율
export function moveKeep(s) {
  const I = s.ins, M = IG_CH.mv, P = I.pf || {}, tk = tx(s, "keep"); /* 12-15 묶음 5: 이사 준비성(효과 키는 여기 한 곳에서 읽는다) */
  if (D.IGMV2_ON) { const V = M.v2, sp = keepWhy(s), [lo, hi] = sp ? V.spBand : V.band, cq = clamp(((s.st?.charm || 0) - V.charm0) / V.charmR, 0, 1);
    return clamp(lo + (hi - lo) * cq + (P.prep ? M.prep : 0) + tk - M.lateStep * IGK * Math.floor(holdM(s) / 12), lo - 0.15, hi); }
  const q = clamp(0.5 * ((s.st?.sense || 0) - 30) / 60 + 0.5 * ((I.fan || 0) - 40) / 45, 0, 1);
  const keep = Math.max(M.keepMin, M.keepLo + (M.keepHi - M.keepLo) * q + (P.prep ? M.prep : 0) - M.lateStep * Math.floor(holdM(s) / 12));
  const kp = 1 - clamp((1 - keep) * IGK, 0.05, 0.9); return tk ? Math.min(0.95, kp + tk) : kp;
}
/* 12-20 IGMV2_ON: 85~95% 띠로 따라오는 이사 — "sim" 비슷한 플랫폼(쇼릴 → 온에어) · "last" 판 마지막 이사 · 아니면 null */
export function keepWhy(s) { const P = s.ins?.pf, V = IG_CH.mv.v2; if (!D.IGMV2_ON || !P || !(P.era > P.at)) return null; return V.sim[P.era] === P.at ? "sim" : P.last ? "last" : null;
}
export const realOn = (s) => s.t >= IG_CH.real.onT;
// 협찬 단가 하락폭(0~cap). 신뢰도가 방패
export function aiDrop(s) {
  const A = IG_CH.ai; if (s.t < A.t0) return 0;
  const raw = Math.min(A.max, A.perY * (s.t - A.t0 + 1) / 12), tf = A.lo - (A.lo - A.hi) * clamp(s.ins?.real ?? IG_CH.real.init, 0, 100) / 100;
  return clamp(raw * tf * IGK * (1 + tx(s, "ai")), 0, A.cap); // 12-15 묶음 5: AI와 다른 얼굴·출처가 있는 사람
}
export const mvShow = (s) => ({ late: +(IG_CH.mv.lateStep * IGK * 100).toFixed(1), min: D.IGMV2_ON && IG_CH.mv.v2 ? Math.round(((s && keepWhy(s) ? IG_CH.mv.v2.spBand[0] : IG_CH.mv.v2.band[0]) - 0.15) * 100) : Math.round((1 - (1 - IG_CH.mv.keepMin) * IGK) * 100) }); /* QA 12-20: 새 규칙이면 바닥 = 띠 아래 − 15%p(보통 50 · 비슷한 플랫폼·마지막 70) */ // 글에 쓰는 실제 값: 1년 늦을 때마다 줄어드는 %p, 따라오는 비율의 바닥
export const aiShow = () => ({ perY: +(IG_CH.ai.perY * IGK * 100).toFixed(1), max: Math.round(IG_CH.ai.max * IGK * 100) }); // 글에 쓰는 실제 하락폭(손잡이를 곱한 값, %)
export const payPct = (s) => Math.round((1 - aiDrop(s)) * 100);
// 신뢰도 올리기·내리기(한 달에 capM 까지만 오른다). onT 전에는 움직이지 않는다
function realAdd(s, v) {
  const I = s.ins, R = IG_CH.real; if (!v || !realOn(s)) return [];
  if (v > 0) { const room = Math.max(0, R.capM - (I.rmV || 0)); v = Math.min(v, room); I.rmAct = 1; if (v <= 0) return []; I.rmV = (I.rmV || 0) + v; }
  const b = I.real; I.real = clamp(I.real + v, 0, 100); const d = Math.round(I.real - b); if (!d) return [];
  return [`진짜 사람 신뢰도 ${d > 0 ? "+" : "−"}${Math.abs(d)} → ${Math.round(I.real)}`];
}
// 갈아타기(이사 장면의 선택, 또는 화면의 [갈아타기])
export function moveNow(s) {
  const I = ens(s), P = I?.pf, M = IG_CH.mv; if (!I?.cc) return { ok: false, msg: "컨셉부터", lines: [] };
  if (P.at >= P.era) return { ok: false, msg: "이미 대세에 있어요", lines: [] };
  if (banned(s)) return { ok: false, msg: "계정 정지 중에는 못 옮겨요", lines: [] };
  const keep = moveKeep(s), from = I.f, late = holdM(s);
  I.f = Math.round(from * keep); if (I.sub?.f) I.sub.f = Math.round(I.sub.f * keep);
  P.at = P.era; P.holdT = null; P.newM = M.newM; P.prep = 0; P.n = (P.n || 0) + 1; P.mvT = s.t; P.mvF = [from, I.f]; P.mvFT = s.t; // 12-10 이사 첫 화면의 팔로워 줄
  const nm = platOf(P.at).n, lines = [`${jo(nm, "으로")} 갈아탔다: 팔로워 ${fmt(from)} → ${fmt(I.f)}(${Math.round(keep * 100)}%가 따라왔다)`, `석 달은 올리기 ⚡+${M.newAp}(새 문법 익히기)`];
  if (IPL.IG_PLAT_ON) { IPL.adStart(s, P.at); const al = IPL.adAfterMove(s, plH(s)); if (al.length) { lines.pop(); lines.push(...al); } else if (IPL.adTarget(s) != null) lines.push(`적응 과제 ${IPL.adLeft(s)}개가 남았다`); } // 12-19 적응 과제(버티며 미리 다 했으면 바로 손에 익는다)
  log(s, `인별: 대세를 따라 ${jo(nm, "으로")} 옮겼다(팔로워 ${fmt(from)} → ${fmt(I.f)}${late >= 12 ? `, ${Math.floor(late / 12)}년 버틴 뒤` : ""})`, "work");
  return { ok: true, lines, msg: `${jo(nm, "으로")} 이사했다. 따라온 사람 ${Math.round(keep * 100)}%.` };
}
// 현장 촬영(⚡1, 한 달에 한 번): 얼굴·현장이 안 나오는 컨셉도 '진짜 사람' 신뢰도를 올릴 길
export function canShoot(s) {
  const I = ens(s); if (!I?.cc) return "컨셉부터";
  if (rpgOn(s)) return "현장 촬영은 '촬영'에 합쳐졌어요"; // 12-14 분야 RPG: 촬영(달 2번)이 신뢰도도 올린다
  if (!realOn(s)) return "아직은 필요 없어요";
  if (banned(s)) return "계정 정지 중이에요";
  if (I.fsT === s.t) return "현장 촬영은 한 달에 한 번";
  if (s.pending) return "먼저 열린 장면을 끝내요";
  if ((s.ap || 0) < 1) return "행동력이 모자라요";
  if ((s.hp || 0) <= IG_CH.real.shootHp) return "스태미너가 모자라요";
  return null;
}
export function fieldShoot(s) {
  const why = canShoot(s); if (why) return { ok: false, msg: why, lines: [] };
  const I = s.ins, R = IG_CH.real; s.ap -= 1; s.hp = clamp(s.hp - R.shootHp, 0, s.hpMax); I.fsT = s.t;
  const lines = realAdd(s, R.field); I.fan = clamp(I.fan + 1, 0, 100); lines.push("팬심 +1", `스태미너 −${R.shootHp}`);
  const where = { food: "가게 주방 앞", daily: "동네 골목", fit: "새벽 운동장", space: "공사 중인 방", travel: "기차역 승강장", pet: "산책길", fashion: "원단 시장", career: "퇴근길 지하철역" }[I.cc.topic] || "동네 골목";
  return { ok: true, lines, msg: `${where}에서 찍었다. 흔들린 화면, 바람 소리, 지나가는 사람. 꾸민 데가 없어서 사람 같다.` };
}
export function lvOf(f) { let i = 0; D.INSTA_LV.forEach((x, k) => { if (f >= x.f) i = k; }); return i + 1; }

// ───────── 숨은 수요·경쟁 ─────────
const h01 = (seed, str) => (hashStr(seed + ":" + str) % 10000) / 10000;
export const ccKey = (cc) => `${cc.topic}.${cc.tone}.${cc.fmt}.${cc.face}`;
// noise=false: 판마다 다른 숨은 값 없이(봇의 '감'·힌트용)
export function market(s, cc, noise = true) {
  const I = s.ins, T = TOPICS[cc.topic], to = TONES[cc.tone], fm = FMTS[cc.fmt], fa = FACES[cc.face];
  if (!T || !to || !fm || !fa) return { d: 1, c: 0.6 };
  let d = T.d + to.d + fm.d + fa.d, c = T.c + to.c + fm.c + fa.c;
  const set = new Set([cc.topic, cc.tone, cc.fmt, cc.face]);
  for (const [a, b, dd, dc] of PAIRS) if (set.has(a) && set.has(b)) { d += dd; c += dc; }
  if (noise && I) { const k = ccKey(cc), nz = IG_RPG_ON && I.rpg ? 0.3 * RPG.IG_G4.noise : 0.3; /* 12-15 분야 RPG 묶음 4: 명조합이 생긴 만큼 숨은 값 폭 절반 */ d += (h01(I.seed, k + "d") - 0.5) * nz; c += (h01(I.seed, k + "c") - 0.5) * nz; }
  if (I?.trend && cc.topic === I.trend.topic) { d += 0.15; c += 0.1; } // 유행 주제는 수요도 경쟁도 크다
  return { d: clamp(d, 0.45, 1.8), c: clamp(c, 0, 1) };
}
// 경쟁 → 크는 속도, 수요 → 천장
export const spF = (m) => clamp((1 - 0.75 * m.c) / 0.55, 0.5, 1.6);
export function grade(m) { const v = spF(m) * Math.sqrt(m.d); return v >= 1.3 ? "블루오션" : v >= 1.0 ? "해볼 만함" : v >= 0.8 ? "붐빔" : "레드오션"; }

export function stageOf(I) { let st = STAGES[0], i = 0; STAGES.forEach((x, k) => { if ((I.ccAge || 0) >= x.at) { st = x; i = k; } }); return { ...st, i }; }
// 주제가 내 취미·다른 투잡과 맞음 → 소재 걱정이 준다(품 −1)
export function topicFit(s) {
  const T = TOPICS[s.ins?.cc?.topic]; if (!T) return false;
  return !!((T.hobby && (s.hb?.joined || []).some((h) => T.hobby.includes(h))) || (T.job && s.sj?.active?.includes(T.job)));
}
export function postAp(s) { const I = s.ins, F = FMTS[I?.cc?.fmt] || FMTS.photo; return Math.max(1, F.ap - (topicFit(s) ? 1 : 0) - (I?.cc?.fmt === "reels" || I?.cc?.fmt === "vlog" ? tx(s, "apVid") : 0)) + (I?.pf?.newM > 0 ? IG_CH.mv.newAp : 0); } // 갈아탄 뒤 석 달은 품 +1
export function postHp(s) { const I = s.ins, F = FMTS[I?.cc?.fmt] || FMTS.photo; return Math.max(1, F.hp - (topicFit(s) ? 2 : 0) - tx(s, "hp")); } // 12-15 묶음 5: 첫 게시물의 용기

// 노출 배수(올리기 한 번)
export const REACH_K = { v: 0.31 }; // 전체 노출 배율(밸런스 손잡이)
export function reach(s) {
  const I = s.ins, cc = I.cc; if (!cc) return 0.5;
  const m = market(s, cc), st = stageOf(I);
  const consF = 0.5 + I.cons / 100;
  const hotF = (I.trend && cc.topic === I.trend.topic ? (IG_RPG_ON && I.rpg && I.rpg.trT >= 0 ? RPG.trendShare(s.t - I.rpg.trT) : 1.2) : 1) /* 12-15 분야 RPG 묶음 3: 유행 넉 달째부터 경쟁 몰림(1.2 ÷ √몰림) */ * (I.trend && cc.fmt === I.trend.fmt ? 1.1 : 1);
  const rhythm = (PLANS[I.plan] || PLANS[3]).mult * (1 + Math.min(0.45, I.streak * 0.03)) * (I.angry > 0 ? 0.5 : 1) * (I.miss ? 0.85 : 1);
  const temp = clamp(0.8 + I.fan / 250 - I.ctrv / 200, 0.55, 1.25);
  const faceF = cc.face === "face" ? (pfFx(s).noCharm ? 1 : clamp(1 + ((s.st.charm || 0) - 30) / 400, 1, 1.15)) : FACES[cc.face].g;
  const algoF = (s.era?.algo ? 0.55 : 1) * (I.algoHit && I.algoHit.fmt === cc.fmt && I.algoHit.until > s.t ? 0.5 : 1);
  const langF = clamp(1 + ((s.st.lang || 0) - 40) / 500, 0.95, 1.2);
  return REACH_K.v * consF * st.m * hotF * rhythm * temp * faceF * (topicFit(s) ? 1.1 : 1) * algoF * spF(m) * langF * mod(s, "instaMult", 1) * (s.ins?.cc?.topic === "fit" ? mod(s, "instaFit", 1) : 1) /* 12-09 체력왕: 운동 계정만 */ * (SYN.on(s, "insta_hobby") ? 1.2 : 1) * BIG.fullGrow(s) * pfReach(s) * pfMul(s) * (1 + tx(s, "reach")) * IPL.adMul(s); // 12-15 묶음 5: 트리 칸 · 12-19 서툰 문법(적응 과제를 안 끝낸 채 석 달이 지나면)
}
// 예전 이름 호환(다른 파일이 부를 수 있다)
export function grow(s) { ens(s); return reach(s); }
// 협찬비: 팔로워의 제곱근 × 참여율 × 물가
// 브랜드는 컨셉이 분명한 계정에 더 준다(일관성 0 → ×0.55, 50 → ×1, 90 → ×1.36)
export function dealPay(s) { const I = s.ins; return Math.round(D.sideK("insta", I.lv) * Math.max(5, Math.sqrt(I.f) * 0.2) * Math.sqrt(I.eng / 0.06) * clamp(0.55 + (I.cons ?? 50) * 0.009, 0.55, 1.45) * SYN.pi(s) * (1 + (s.fame || 0) / 250) * (1 - aiDrop(s)) * pfPay(s) * (1 + tx(s, "pay")) * ltPay(s)); } // 11-26: AI 계정 홍수(6년 차부터 단가 하락)
// 포화 곡선(천장은 계정 체질 kx × 컨셉 수요 d)
export const SAT_K = 30000;
export function sat(f, kx = 1) { const K = SAT_K * (kx || 1); return K / (K + Math.max(0, f)); }
function ensureKx(s, r) { const I = s.ins; if (!I.kx) I.kx = clamp(Math.exp(0.6 * r.normal()), 0.5, 3.5); }
const kxOf = (s) => (s.ins.kx || 1) * (s.ins.cc ? Math.pow(market(s, s.ins.cc).d, 1.5) : 1);
// 이벤트로 느는 팔로워: 비율 × 포화, 상한
function fGain(s, pct, cap, base = 0) { const I = s.ins; return Math.round(Math.min(cap, base + I.f * pct / 100 * sat(I.f, kxOf(s)))); }
function fLoss(s, pct) { const I = s.ins; const d = Math.round(I.f * pct / 100 * (0.4 + 0.6 * sat(I.f, kxOf(s)))); I.f = Math.max(0, I.f - d); return d; }
function addF(s, g) { const I = s.ins; I.f = Math.max(0, I.f + g); I.peak = Math.max(I.peak || 0, I.f); return g; }
// 한 달 업로드 수: 약속한 만큼은 온전히, 넘치면 30%
export function needOf(s) { return (PLANS[s.ins.plan] || PLANS[3]).need; }
export function upsThisMonth(s) { const I = s.ins; return I.upT === s.t ? I.upN || 0 : 0; }
export function upFactor(s) { return upsThisMonth(s) < needOf(s) ? 1 : 0.3; }
function countUp(s) { const I = s.ins; if (I.upT !== s.t) { I.upT = s.t; I.upN = 0; } I.upN++; }
const mo = (s) => { const I = s.ins; if (!I.mo || I.mo.t !== s.t) I.mo = { t: s.t, n: 0, g: 0, sv: 0, sh: 0, best: null }; return I.mo; };

// ───────── 컨셉 정하기·약속 ─────────
export function setConcept(s, cc) {
  const I = ens(s); const nc = { ...(I.cc || { topic: "daily", tone: "film", fmt: "photo", face: "hand" }), ...cc };
  for (const [ax, T] of Object.entries(AXES)) if (!T[nc[ax]]) return { ok: false, msg: "없는 컨셉" };
  if (!I.cc) { I.cc = nc; I.cons = 50; I.ccAge = 0; sync(I); return { ok: true, msg: `컨셉 확정: ${ccName(nc)}` }; }
  const ch = Object.keys(AXES).filter((ax) => I.cc[ax] !== nc[ax]); if (!ch.length) return { ok: true, msg: "그대로예요" };
  if (s.t - I.rbT < 3) return { ok: false, msg: "리브랜딩은 석 달에 한 번(아직 석 달이 안 됐어요)" }; // 12-15 묶음 5·6 QA: 예고 없는 말로(라이브에도 있던 것)
  const lines = []; I.rbT = s.t;
  if (ch.includes("topic")) { const im = IG_RPG_ON && I.rpg ? RPG.imgOf(I.rpg) : null, d = fLoss(s, (im ? RPG.IG_G3.img.rb[im.st] : 25) * (1 - tx(s, "topicKeep"))); /* 12-15 묶음 3: 계정 이미지가 굳을수록 더 떠난다(15 · 25 · 35%) */ if (im && im.st) lines.push(`${RPG.fieldN(im.f)} 계정으로 ${im.st >= 2 ? "굳어 있던" : "굳어 가던"} 터라 더 많이 떠났다`); I.cons = 35; I.ccAge = 0; I.fan = clamp(I.fan - 10, 0, 100); I.streak = Math.floor(I.streak / 2); lines.push(`주제를 바꿨다: 팔로워 −${fmt(d)}, 일관성 35`); if (lines.length > 1) lines.push(lines.shift()); }
  else { const d = IG_RPG_ON && I.rpg && RPG.gLv(I.rpg, I.cc.topic) >= 8 ? 0 : fLoss(s, 4 * ch.length); I.cons = clamp(I.cons - 12 * ch.length, 20, 100); /* 12-14 분야 RPG 묶음 2: 그 분야 Lv8 이면 같은 분야 안 리브랜딩에 팔로워 손해 없음 */ I.ccAge = Math.min(I.ccAge, 5); lines.push(`리브랜딩(${ch.map((a) => ({ tone: "톤", fmt: "포맷", face: "얼굴" })[a]).join("·")}): 팔로워 −${fmt(d)}, 일관성 ${Math.round(I.cons)}, 컨셉이 다시 '성장'으로`); }
  if (IG_RPG_ON && I.rpg && !ch.includes("topic") && RPG.gLv(I.rpg, I.cc.topic) >= 8) lines[0] = lines[0].replace("팔로워 −0, ", `팔로워 그대로(${RPG.fieldN(I.cc.topic)} Lv8), `);
  if (IG_RPG_ON && I.rpg?.lt?.mx && nc.topic !== I.rpg.lt.mx.a) { I.rpg.lt.mx = null; lines.push("분야 섞기를 멈췄다"); } // 12-15 묶음 6
  I.cc = nc; sync(I);
  return { ok: true, msg: lines.join(" · "), lines };
}
function sync(I) { I.niche = I.cc ? I.cc.topic : null; I.face = I.cc?.face === "face"; }
export function ccName(cc) { return cc ? `${TOPICS[cc.topic].n} × ${TONES[cc.tone].n} × ${FMTS[cc.fmt].n} · ${FACES[cc.face].n}` : "컨셉 없음"; }
export function setPlan(s, p) {
  const I = ens(s); p = +p; if (!PLANS[p]) return { ok: false, msg: "없는 약속" };
  if (p === I.plan) return { ok: true, msg: "그대로예요" };
  const down = p < I.plan; I.plan = p; if (down) I.streak = Math.floor(I.streak / 2);
  return { ok: true, msg: `업로드 약속 ${PLANS[p].n}${down ? " · 약속을 낮춰 연속 기록이 절반으로" : ""}` };
}
// 예전 함수(봇·시험이 부른다): 주제만 고르면 나머지 축은 기본값
export function setNiche(s, k) {
  const I = ens(s); const t = OLD_TOPIC[k] || (TOPICS[k] ? k : null); if (!t) return { ok: false };
  if (!I.cc) return setConcept(s, { topic: t, tone: "film", fmt: "photo", face: I.face ? "face" : "hand" });
  I.rbT = -99; return setConcept(s, { topic: t });
}
export function setFace(s, v) { const I = ens(s); if (!I.cc) { I.face = !!v; return { ok: true, msg: "" }; } I.cc.face = v ? "face" : "hand"; sync(I); return { ok: true, msg: v ? "얼굴 공개 컨셉: 매력이 조금 거들지만 회사가 알 수 있어요" : "얼굴 없는 컨셉: 조용히" }; }

// ───────── 인사이트: 볼수록 숨은 수요가 드러난다(한 달에 한 번) ─────────
// ───────── 11-28 업의 이해도 효과(스위치 UND_ON) ─────────
// 숙련(300): 인사이트를 볼 때 숨은 수요 힌트가 한 줄 더 나온다(다른 조합 하나 더. 정보만).
// 전문(600): 협찬 단가를 조금 더 받아 낸다(협찬함의 예상 금액과 실제 협찬비 ×1.04).
export const IG_UND = { pay: 1.04, keep: 6 }; // pay: 협찬 단가 배율(전문) · keep: 숙련부터 힌트를 이만큼 쌓아 둔다(그 전에는 4줄)
if (typeof process !== "undefined" && process.env?.IGUND) Object.assign(IG_UND, JSON.parse(process.env.IGUND)); // 봇 시험용 손잡이(예: IGUND='{"pay":1.08}')
export const undFx = (s) => ({ on: UND.jobs().includes("insta"), v: UND.score(s, "insta"), see: UND.at(s, "insta", UND.TH.숙련), pro: UND.at(s, "insta", UND.TH.전문) });
const UND_NOTE = [[300, "이제 인사이트를 볼 때 숨은 수요 힌트가 한 줄 더 보여요."], [600, "협찬 단가를 조금 더 받아 내요."]];
export function viewInsight(s) {
  const I = ens(s); if (!I.cc) return { ok: false, msg: "컨셉부터" };
  if (I.insT === s.t) return { ok: false, msg: "이번 달 인사이트는 이미 봤어요" };
  I.insT = s.t; I.reveal = Math.min(3, (I.reveal || 0) + 1);
  // 다른 조합 하나 힌트(판·달마다 정해진 것)
  const keys = Object.keys(TOPICS), tones = Object.keys(TONES), fmts = Object.keys(FMTS);
  const h = hashStr(I.seed + ":h" + s.t);
  const cc = { topic: keys[h % keys.length], tone: tones[(h >>> 4) % tones.length], fmt: fmts[(h >>> 8) % fmts.length], face: I.cc.face };
  const m = market(s, cc); I.hints = [{ cc, g: grade(m), d: +m.d.toFixed(2), c: +m.c.toFixed(2), t: s.t }, ...(I.hints || [])].slice(0, 4);
  if (UND.at(s, "insta", UND.TH.숙련)) { // 11-28 이해도 숙련: 다른 조합 하나 더(난수를 쓰지 않는다. 겹치면 다음 주제로 민다)
    const h2 = hashStr(I.seed + ":h2:" + s.t); let ti = h2 % keys.length; const c2 = { topic: keys[ti], tone: tones[(h2 >>> 4) % tones.length], fmt: fmts[(h2 >>> 8) % fmts.length], face: I.cc.face };
    for (let n = 0; n < keys.length && (I.hints || []).some((x) => ccKey(x.cc) === ccKey(c2)); n++) c2.topic = keys[++ti % keys.length];
    const m2 = market(s, c2); I.hints = [I.hints[0], { cc: c2, g: grade(m2), d: +m2.d.toFixed(2), c: +m2.c.toFixed(2), t: s.t, u: 1 }, ...I.hints.slice(1)].slice(0, IG_UND.keep);
  }
  return { ok: true, msg: `인사이트를 꼼꼼히 봤다 · 내 컨셉 정보 ${I.reveal}/3`, lines: [] };
}

// ───────── 댓글함(달마다 30초 판) ─────────
// 답 종류: warm 다정 · fun 유머 · explain 해명/답변 · firm 단호 · pin 고정 · hide 숨김 · block 차단 · dm DM 보기 · skip 무시
export const REPLY = { warm: "다정하게", fun: "유머로", explain: "해명·답변", firm: "단호하게", pin: "고정", hide: "숨김", block: "차단", dm: "DM 보기", skip: "무시" };
// 댓글 종류마다 고를 수 있는 것, 효과 [팬심, 논란, 참여(‱)]
export const CM = {
  praise: { n: "칭찬", opts: ["warm", "fun", "pin", "hide"], e: { warm: [3, 0, 3], fun: [2, 0, 3], pin: [4, 0, 2], hide: [-3, 0, -1], block: [-5, 2, -2], skip: [0, 0, -1], explain: [1, 0, 1], firm: [-2, 0, 0], dm: [1, 0, 0] } },
  ask: { n: "질문", opts: ["warm", "explain", "pin", "skip"], e: { warm: [3, 0, 3], explain: [2, 0, 5], pin: [3, 0, 4], fun: [1, 0, 2], skip: [-1, 0, -2], hide: [-2, 0, -1], block: [-4, 2, -2], firm: [-2, 1, 0], dm: [1, 0, 1] } },
  doubt: { n: "뒷광고 의심", opts: ["explain", "fun", "hide", "block"], e: { explain: [2, -4, 2], fun: [1, -2, 2], warm: [0, -1, 1], firm: [-1, 4, 0], hide: [-1, 3, 0], block: [-2, 5, -1], skip: [0, 2, 0], pin: [-2, 3, 0], dm: [0, 0, 0] }, risky: "fun" },
  hate: { n: "악플", opts: ["fun", "firm", "hide", "block"], e: { hide: [1, -3, 0], block: [0, -2, 0], fun: [2, -2, 2], firm: [-1, 5, 1], explain: [-1, 2, 0], warm: [0, -1, 0], skip: [-1, 3, 0], pin: [-5, 8, 1], dm: [0, 1, 0] }, risky: "fun", bad: { firm: "박제됐다" } },
  spam: { n: "스팸", opts: ["hide", "block", "skip"], e: { block: [1, 0, 1], hide: [1, 0, 0], skip: [-1, 0, -2], warm: [-1, 0, -1], fun: [-1, 0, -1], explain: [-1, 0, -1], firm: [0, 0, 0], pin: [-4, 1, -2], dm: [-1, 0, 0] } },
  deal: { n: "협찬 문의", opts: ["dm", "warm", "skip"], e: { dm: [0, 0, 1], warm: [1, 0, 0], skip: [0, 0, 0], block: [0, 0, 0], hide: [0, 0, 0], fun: [0, 0, 0], explain: [0, 0, 0], firm: [0, 0, 0], pin: [-2, 1, 0] } },
  cross: { n: "선 넘는 댓글", opts: ["firm", "fun", "hide", "block"], e: { block: [2, -3, 0], hide: [1, -2, 0], firm: [2, 1, 1], fun: [0, 2, 1], warm: [-2, 2, 0], explain: [-1, 1, 0], skip: [-2, 4, 0], pin: [-6, 9, 0], dm: [-1, 1, 0] }, risky: "fun" },
};
export const BEST = { praise: ["pin", "warm"], ask: ["explain", "pin", "warm"], doubt: ["explain"], hate: ["hide", "block", "fun"], spam: ["block", "hide"], deal: ["dm"], cross: ["block", "hide", "firm"] };
const HANDLE = ["coffee_lover", "주말엔산책", "dailyjjang", "익명123", "follow4follow", "brand_official", "mint_choco", "새벽감성", "운동하는곰", "집순이1호", "카메라든고양이", "노을사냥꾼", "퇴근길버스", "lunch_box", "오늘도야근", "pixel_cat", "밤산책러", "고구마라떼", "월요병환자", "누군가의팬"];
const CM_TX = {
  praise: ["여기 어디예요?? 저장했어요 😍", "피드 색감 미쳤다… 정주행 중", "이 계정 보고 퇴근길 버팀", "매번 올라오는 날만 기다려요", "볼 때마다 기분 좋아져요!", "와 이번 거 진짜 레전드"],
  ask: ["이거 어디서 사셨어요?", "보정은 어떤 걸로 해요?", "초보도 따라 할 수 있을까요?", "다음엔 뭐 올려 주세요?", "가격대가 어떻게 돼요?", "주말에 가도 사람 많아요?"],
  doubt: ["광고 아님? ㅋㅋ 요즘 다 뒷광고던데", "협찬 받고 좋다고 하는 거죠?", "이거 표기 안 하면 불법 아님?", "솔직히 돈 받았죠?"],
  hate: ["이게 왜 인기 있음?", "얼굴 보고 들어왔다가 실망", "이런 거 누가 봄 ㅋ", "컨셉 너무 억지 아님?", "어디서 본 것 같은데 따라 한 듯", "지루함. 언팔함"],
  spam: ["맞팔해요~ 팔로워 1만 명 늘려 드림", "부업으로 월 300! 프로필 링크 확인", "님 사진 도용 신고됨 → 링크 확인", "무료 이벤트 당첨! DM 주세요"],
  deal: ["협찬 제안 드려요! DM 확인 부탁드립니다", "브랜드 담당자입니다. 협업 문의 DM 드렸어요"],
  cross: ["어디 살아요? 동네 보이던데", "살 좀 찐 듯?", "회사 어디 다녀요? 찾아가 봄", "결혼은 했어요? 나이가?"],
};
function makeInbox(s, r, t) {
  const I = s.ins, f = I.f;
  const w = [["praise", 3], ["ask", 2], ["doubt", (I.dealsDone ? 1.2 : 0.4) + ((I.hidAds || []).length ? F30.ad.doubtW : 0)], ["hate", 0.8 + I.ctrv / 20], ["spam", 0.8 + Math.min(2, f / 15000)], ["deal", f >= 1000 ? 0.6 : 0], ["cross", 0.4 + (I.cc?.face === "face" ? 0.8 : 0)]];
  const n = 6 + (f >= 5000 ? 1 : 0) + (f >= 30000 ? 1 : 0);
  const list = []; const used = new Set();
  for (let i = 0; i < n; i++) {
    const k = r.weighted(w); let tx = r.pick(CM_TX[k]), g = 0; while (used.has(tx) && g++ < 6) tx = r.pick(CM_TX[k]); used.add(tx);
    list.push({ id: i, k, nm: k === "deal" ? "brand_official" : k === "spam" ? r.pick(["follow4follow", "money_up_77", "event_win"]) : r.pick(HANDLE), tx });
  }
  return { t, list, done: false, res: null, total: 6 + r.int(4, 30) + Math.round(Math.sqrt(f) / 6) };
}
// 자동 답(봇·시간 초과·버튼 없이 할 때): 말빨·경험이 높을수록 정답에 가깝다
export function autoPicks(s, r, smart = false) {
  const I = s.ins, L = I.inbox?.list || [], p = smart ? 0.85 : clamp(0.45 + (s.st.talk || 0) / 200 + (I.inbN || 0) * 0.02, 0.45, 0.9), out = {};
  let pinned = false;
  for (const c of L) { let a = r.chance(p) ? BEST[c.k][0] : r.pick(CM[c.k].opts); if (a === "pin") { if (pinned) a = BEST[c.k][1] || "warm"; pinned = true; } out[c.id] = a; }
  return out;
}
function resolveInbox(s, r, picks) {
  const I = s.ins, B = I.inbox; let fan = 0, ctrv = 0, eng = 0, pinned = 0; const res = [], lines = [];
  for (const c of B.list) {
    let a = picks?.[c.id] || "skip"; if (!CM[c.k].e[a]) a = "skip";
    if (a === "pin" && pinned++) a = "warm"; // 고정은 하나만
    let [df, dc, de] = CM[c.k].e[a]; let note = "";
    if (CM[c.k].risky === a) { const ok = r.chance(clamp(0.35 + (s.st.talk || 0) / 150, 0.35, 0.85)); if (!ok) { df = -1; dc = Math.abs(dc) + 3; note = "유머가 안 먹혔다"; } else note = "센스 있는 답글 박수"; }
    if (CM[c.k].bad?.[a] && dc > 0) note = CM[c.k].bad[a];
    if (c.k === "deal" && a === "dm") { addOffer(s, r, true); note = "협찬함에 제안 +1"; }
    if (a === "skip" && (c.k === "hate" || c.k === "cross")) note = "방치했더니 번졌다";
    if (a === "pin" && (c.k === "hate" || c.k === "cross")) note = "악플을 고정해 박제됐다";
    const lie = c.k === "doubt" && a === "explain" && (I.hidAds || []).length > 0; // 숨긴 광고가 있는데 "광고 아니에요" 해명 = 거짓말
    if (lie) { I.adHeat = (I.adHeat || 0) + 1; note = "숨긴 광고가 있는데 해명했다(들킬 위험 +)"; }
    fan += df; ctrv += dc; eng += de;
    const failed = note === "유머가 안 먹혔다", good = failed ? -1 : lie ? 0 : BEST[c.k].includes(a) || (CM[c.k].risky === a && note === "센스 있는 답글 박수") ? 1 : df - dc > 0 ? 0 : -1;
    res.push({ id: c.id, a, good, note });
  }
  fan = Math.round(fan * 0.6); ctrv = Math.round(ctrv * 0.7); // 한 판의 무게(밸런스 11-22)
  { const ib = tx(s, "inbox"); if (ib) { if (fan > 0) fan = Math.round(fan * (1 + ib)); if (eng > 0) eng *= 1 + ib; } } // 12-15 묶음 5: 댓글 장인
  I.fan = clamp(I.fan + fan, 0, 100); I.ctrv = clamp(I.ctrv + ctrv, 0, 100); I.eng = clamp(I.eng + eng / 1000, 0.02, 0.16); I.pile = 0; I.inbN = (I.inbN || 0) + 1;
  B.done = true; B.res = res; B.sum = { fan, ctrv, eng };
  const good = res.filter((x) => x.good > 0).length;
  lines.push(`댓글 ${res.length}개 중 잘 고른 것 ${good}개`, `팬심 ${fan >= 0 ? "+" : ""}${fan}`, ...(ctrv ? [`논란 ${ctrv > 0 ? "+" : ""}${ctrv}`] : []));
  if (res.some((x) => x.note === "박제됐다" || x.note === "악플을 고정해 박제됐다")) lines.push("박제 주의!");
  return lines;
}

// ───────── 협찬함 ─────────
const BRANDS = [
  ["비건 스킨케어 브랜드", "fashion"], ["홈트 밴드 스타트업", "fit"], ["동네 로스터리", "food"], ["가구 편집숍", "space"], ["온라인 강의 앱", "career"], ["캠핑 장비 브랜드", "travel"],
  ["펫푸드 브랜드", "pet"], ["디자이너 의류 브랜드", "fashion"], ["밀키트 회사", "food"], ["여행 가방 브랜드", "travel"], ["단백질 음료", "fit"], ["조명 가게", "space"], ["다이어리 문구점", "daily"],
  ["향초 공방", "daily"], ["러닝화 편집숍", "fit"], ["노트북 거치대 회사", "career"], ["고양이 모래 브랜드", "pet"], ["호텔 뷔페", "food"], ["대출 비교 앱", "any_bad"], ["다이어트 보조제", "any_bad"],
  // 12-13 대표 "자꾸 홈트 밴드 스타트업만 들어온다, 변경이 많아야": 주제마다 6~7곳으로(사진은 brand 이름으로 data/insta_posts.json ad)
  ["실버 액세서리 공방", "fashion"], ["스니커즈 편집숍", "fashion"], ["니치 향수 브랜드", "fashion"], ["비건 가죽 가방 브랜드", "fashion"],
  ["요가 매트 브랜드", "fit"], ["필라테스 스튜디오", "fit"], ["스마트 줄넘기 회사", "fit"], ["저당 그래놀라 브랜드", "fit"], ["폼롤러 회사", "fit"],
  ["동네 베이커리", "food"], ["수제 맥주 양조장", "food"], ["전통 디저트 가게", "food"], ["비건 레스토랑", "food"],
  ["러그 공방", "space"], ["식물 가게", "space"], ["수납 용품 브랜드", "space"], ["벽 선반 공방", "space"],
  ["기계식 키보드 브랜드", "career"], ["독서 앱", "career"], ["자격증 인강 회사", "career"], ["데스크 조명 회사", "career"],
  ["게스트하우스", "travel"], ["캠핑카 대여 회사", "travel"], ["트래블 파우치 브랜드", "travel"], ["지역 관광 협회", "travel"],
  ["반려견 수제 간식 가게", "pet"], ["펫 유모차 브랜드", "pet"], ["캣타워 공방", "pet"], ["반려동물 미용실", "pet"],
  ["텀블러 브랜드", "daily"], ["잠옷 브랜드", "daily"], ["필름 카메라 가게", "daily"], ["꽃 정기 구독", "daily"],
  ["고수익 부업 강의", "any_bad"],
];
const OFF_RECENT = 8; // 최근에 온 협찬 이 수만큼은 다시 안 온다(후보가 남아 있을 때)
function addOffer(s, r, fromCm = false) {
  const I = s.ins; if ((I.offers || []).length >= offCap(s)) return null;
  const mine = I.cc?.topic, fitP = 0.5 + (I.cons - 50) / 200 + (fromCm ? 0.1 : 0) + (IG_RPG_ON && I.rpg && mine && RPG.gLv(I.rpg, mine) >= 7 ? RPG.IG_G.lv7.fit : 0); // 12-14 묶음 2: 그 분야 Lv7 맞는 협찬 제안 +5%p(12-16 밸런스: 예전 +15%p, 숫자는 ig_rpg.js IG_G.lv7)
  const cands = r.chance(fitP) ? BRANDS.filter((b) => b[1] === mine) : BRANDS.filter((b) => b[1] !== mine);
  const hist = I.offHist || [], pool0 = cands.length ? cands : BRANDS, fresh = pool0.filter((x) => !hist.includes(x[0]) && !(I.offers || []).some((o) => o.nm === x[0]));
  const b = r.pick(fresh.length ? fresh : pool0); I.offHist = [b[0], ...hist].slice(0, OFF_RECENT);
  const fit = b[1] === mine, mul = fit ? 1.3 : b[1] === "any_bad" ? 1.1 : 0.75;
  const o = { id: ++I.offSeq, nm: b[0], cat: b[1], fit, mul, t: s.t };
  I.offers.push(o); I.deals = I.offers.length; return o;
}
// 이야기 보강(ins_deal 효과)이 I.deals 숫자만 바꿨을 때 목록을 맞춘다
function syncOffers(s, r) {
  const I = s.ins; I.offers = (I.offers || []).filter((o) => s.t - o.t <= 4);
  while ((I.deals || 0) > I.offers.length && I.offers.length < offCap(s)) addOffer(s, r);
  if ((I.deals || 0) < I.offers.length && I.dealsSyncT !== s.t) I.offers = I.offers.slice(0, Math.max(0, I.deals || 0));
  I.deals = I.offers.length;
}
export function offerPay(s, o) { return Math.round(dealPay(s) * (o?.mul || 1) * (s.ins.cc?.tone === "lux" ? 1.1 : 1) * (UND.at(s, "insta", UND.TH.전문) ? IG_UND.pay : 1)); } // 11-28 이해도 전문: 협찬 단가 ×1.04

// ───────── DM ─────────
// k: fan 팬 고민 · deal 진짜 협찬 · scam 사기 협찬 · revise 무리한 수정 요구 · celeb 유명인 연락
const DM_FAN = ["이직 준비 중인데 매일 피드 보면서 버텨요. 저도 할 수 있을까요?", "요즘 너무 지쳐서요… 꾸준히 하는 비결이 있어요?", "님 계정 보고 저도 시작했어요! 첫 게시물 봐 주실 수 있나요?", "혹시 처음에 팔로워 안 늘 때 어떻게 버티셨어요?"];
const DM_SCAM = [
  ["글로벌 뷰티 브랜드 파트너십", "협찬 확정입니다! 진행을 위해 보증금 30만 원 선입금 부탁드려요. 제품과 함께 돌려드립니다."],
  ["계정 인증 센터", "회원님 계정이 신고되었습니다. 24시간 안에 아래 링크로 로그인해 인증 코드를 입력하세요."],
  ["해외 앰배서더 모집", "앰배서더 선정! 전용 링크에서 카드 정보로 본인 확인만 하시면 됩니다."],
];
const DM_DEAL = ["안녕하세요, 브랜드 마케팅 담당자입니다. 계약서와 광고 표기 가이드 먼저 보내 드릴게요. 단가는 협의 가능합니다.", "피드 톤이 저희 제품이랑 잘 맞아서 연락드렸어요. 제품 제공 + 원고료, 계약서 드립니다."];
function addDm(s, r, k, extra = {}) {
  const I = s.ins; if ((I.dm || []).filter((d) => !d.done).length >= 4) return null;
  const id = ++I.dmSeq; let d;
  if (k === "fan") d = { k, from: r.pick(HANDLE), tx: r.pick(DM_FAN), ch: ["진심으로 길게 답한다", "고맙다고 짧게 답한다", "읽고 넘긴다"] };
  else if (k === "scam") { const [nm, tx] = r.pick(DM_SCAM); d = { k, from: nm, tx, ch: ["링크·입금 요청대로 한다", "공식 채널로 확인하고 신고한다", "무시한다"] }; }
  else if (k === "deal") { const b = r.pick(BRANDS.filter((x) => x[1] !== "any_bad")); d = { k, from: b[0], cat: b[1], tx: r.pick(DM_DEAL), ch: ["조건을 받아 본다(협찬함에 추가)", "정중히 거절한다"] }; }
  else if (k === "revise") d = { k, from: "협찬 브랜드 담당자", tx: "올려 주신 게시물이요, 제품을 더 크게, 문구는 저희 카피로 바꿔 주시고 컨셉 색감은 빼 주세요. 오늘 안에요!", ch: ["요구대로 다 고친다", "계약서 범위를 짚으며 조율한다", "컨셉은 못 바꾼다고 거절한다"] };
  else if (k === "hidead") { const o = (I.offers || []).find((x) => x.id === extra.oid); if (!o) return null; o.asked = 1; d = { k, oid: o.id, from: o.nm, tx: `이번 게시물은 '광고' 표시 없이 자연스럽게 가 주실 수 있을까요? 그러면 단가를 ${Math.round((F30.ad.mul - 1) * 100)}% 더 드릴게요. 다들 그렇게 해요 ㅎㅎ`, ch: [`표시를 뺀다(단가 +${Math.round((F30.ad.mul - 1) * 100)}%)`, "'광고' 표시는 꼭 넣는다고 답한다", `'제품 제공'만 작게 적는다(단가 +${Math.round((F30.ad.softMul - 1) * 100)}%)`] }; }
  else if (k === "celeb") { const c = CHAR[extra.who]; d = { k, who: extra.who, from: c?.name || "유명인", tx: extra.tx, ch: ["좋아요, 같이 찍어요!", "다음 기회에요"] }; }
  if (!d) return null;
  d.id = id; d.t = s.t; d.done = false; I.dm.push(d); return d;
}
const CELEB_TX = {
  s001: "피드 계속 보고 있었어요 :) 다음 달 성숲길에서 같이 촬영할래요? 제 팔로워들도 좋아할 것 같아요.",
  s002: "안녕하세요, 예능 촬영 팀 통해 계정 봤어요. 제 브이로그에 잠깐 출연해 주실래요? 부담 없이요!",
  s003: "셰프입니다. 제 가게 신메뉴를 계정 톤으로 담아 주실 분을 찾고 있었어요. 주방 구경 오실래요?",
  s004: "사진 찍는 사람이에요. 피드 색감이 좋아서요. 화보 테스트 촬영 같이 해 볼래요? 비용은 없어요.",
  s005: "숏폼 챌린지 같이 하실래요?? 제 쪽에서 먼저 올릴게요 ㅎㅎ",
  s006: "여행 채널 하는 사람입니다. 다음 여행 편에 '현지 친구'로 같이 나와 주실래요?",
};
export function dmAnswer(s, r, id, i) {
  const I = ens(s); const d = (I.dm || []).find((x) => x.id === +id && !x.done); if (!d) return { ok: false, msg: "없는 DM" };
  d.done = true; d.pick = i; const lines = []; let msg = "";
  if (d.k === "fan") {
    if (i === 0) { s.hp = clamp(s.hp - 2, 0, s.hpMax); I.fan = clamp(I.fan + 4, 0, 100); I.loyal = (I.loyal || 0) + 1; lines.push("팬심 +4", "충성 팬 +1", "스태미너 −2", ...realAdd(s, IG_CH.real.dm)); msg = "답장을 길게 썼다. 다음 날 그 사람이 내 글을 저장해 두었다고 했다."; }
    else if (i === 1) { I.fan = clamp(I.fan + 1, 0, 100); lines.push("팬심 +1"); msg = "\"고마워요! 힘내요\" 하트가 돌아왔다."; }
    else { I.fan = clamp(I.fan - 1, 0, 100); lines.push("팬심 −1"); msg = "읽음 표시만 남았다."; }
  } else if (d.k === "scam") {
    if (i === 0) {
      I.scamClick = (I.scamClick || 0) + 1;
      if (/입금/.test(d.tx)) { const c = Math.round(30 * SYN.pi(s)); s.cash -= c; addMoney(s, "exp", "인별 비용", c); lines.push(`사기: −${won(c)}`); msg = "보증금을 보내자 계정이 사라졌다. 사기였다."; }
      else { const lf = fLoss(s, 6); I.cons = clamp(I.cons - 6, 0, 100); I.hackRisk = (I.hackRisk || 0) + 1; lines.push(`계정 탈취 시도: 팔로워 −${fmt(lf)}`, "일관성 −6"); msg = "로그인하자마자 이상한 광고 글이 내 계정에 올라갔다. 한밤중에 비밀번호를 바꿨다."; }
    } else if (i === 1) { I.fan = clamp(I.fan + 1, 0, 100); lines.push("팬심 +1"); msg = "공식 채널에 물어보니 그런 제안은 없다고 했다. 신고 완료. 스토리에 사기 주의를 올렸더니 고맙다는 DM이 쏟아졌다."; }
    else msg = "조용히 삭제했다.";
  } else if (d.k === "deal") {
    if (i === 0) { const mine = I.cc?.topic; const fit = d.cat === mine; if ((I.offers || []).length < offCap(s)) { I.offers.push({ id: ++I.offSeq, nm: d.from, cat: d.cat, fit, mul: fit ? 1.35 : 1.05, t: s.t }); I.deals = I.offers.length; lines.push(`협찬함 +1(${fit ? "컨셉과 맞음" : "컨셉과 안 맞음"})`); } msg = "계약서가 메일로 왔다. 광고 표기 조항도 꼼꼼했다."; }
    else msg = "정중히 거절했다.";
  } else if (d.k === "revise") {
    if (i === 0) { I.cons = clamp(I.cons - 6, 0, 100); const c = Math.round(dealPay(s) * 0.2); s.cash += c; addMoney(s, "inc", "인별 수익", c); I.monthRev += c; lines.push("일관성 −6", `추가 원고료 +${won(c)}`); msg = "제품이 화면 반을 차지했다. 내 피드 같지 않다."; }
    else if (i === 1) { const ok = r.chance(clamp(0.35 + (s.st.talk || 0) / 140 + tx(s, "revise"), 0.35, 0.9)); if (ok) { I.fan = clamp(I.fan + 1, 0, 100); lines.push("조율 성공", "팬심 +1"); msg = "\"아, 계약서에 그렇게 돼 있었네요.\" 색감은 그대로 두기로 했다."; } else { I.cons = clamp(I.cons - 3, 0, 100); lines.push("조율 실패", "일관성 −3"); msg = "반쯤 고치는 걸로 끝났다."; } }
    else { I.cons = clamp(I.cons + 2, 0, 100); I.offers = (I.offers || []).slice(1); I.deals = I.offers.length; lines.push("일관성 +2", "협찬 하나가 취소됐다"); msg = "\"그럼 이번 건은 없던 걸로 하죠.\" 아깝지만 피드는 지켰다."; }
  } else if (d.k === "hidead") {
    const A = F30.ad, o = (I.offers || []).find((x) => x.id === d.oid);
    if (!o) msg = "그 제안은 이미 사라졌다.";
    else if (i === 0) { o.hid = 1; o.mul = +(o.mul * A.mul).toFixed(3); lines.push(`협찬함: ${o.nm} · 광고 표시 없이(단가 ×${A.mul})`); msg = "\"감사합니다! 그럼 자연스럽게요 :)\" 답장이 1초 만에 왔다. 마음 한쪽이 찜찜하다."; }
    else if (i === 1) { { const T = IG_RPG_ON ? I.rpg?.tr : null; if (T && T.rf >= 0) T.rf++; } if (r.chance(A.walk * (1 + tx(s, "walk")))) { I.offers = I.offers.filter((x) => x !== o); I.deals = I.offers.length; I.dealsSyncT = s.t; lines.push("협찬 하나가 취소됐다"); msg = "\"아… 그럼 이번엔 어렵겠네요.\" 읽씹. 그래도 발 뻗고 잔다."; } else { lines.push("협찬은 그대로"); msg = "\"네, 그럼 표시해 주세요.\" 생각보다 쉽게 끝났다."; } }
    else { o.hid = 2; o.mul = +(o.mul * A.softMul).toFixed(3); lines.push(`협찬함: ${o.nm} · '제품 제공'만 작게(단가 ×${A.softMul})`); msg = "캡션 맨 끝, 해시태그 사이에 작게. 이 정도면 괜찮겠지…?"; }
  } else if (d.k === "celeb") {
    const who = d.who; ensureRel(s, who); if (!s.cast.includes(who)) s.cast.push(who); I.met[who] = s.t;
    if (i === 0) { const sc = collabScene(s, r, who); if (s.pending) s.sceneQ.unshift(sc); else openScene(s, sc); return { ok: true, lines, msg: "약속을 잡았다." }; }
    addAff(s, who, 2); lines.push(`${CHAR[who]?.name || ""} 호감 +2`); msg = "\"그럼 다음에 꼭이요!\"";
  }
  return { ok: true, lines, msg };
}

// ───────── 행동 ─────────
export function can(s, id, arg) {
  const I = ens(s);
  if (!I.cc) return "인별 앱에서 컨셉부터 정하세요";
  if (banned(s)) return `계정 정지 중이에요(${I.ban.left}달 남음)`;
  if (IG_RPG_ON && I.rpg) { const w = rpgWhy(s, I, id, arg); if (w) return w; } // 12-14 분야 RPG: 촬영 조건 · 첫 게시물 문
  if (id === "in_deal" && !(I.offers || []).length && !(I.deals > 0)) return "협찬함이 비어 있어요";
  if (id === "in_engage") { if (!I.inbox || I.inbox.t !== s.t) return "아직 쌓인 댓글이 없어요(다음 달부터)"; if (I.inbox.done) return "이번 달 댓글함은 정리했어요"; }
  if (id === "in_gong" && I.f < 10000) return "팔로워 1만부터";
  if (id === "in_gong" && s.t - I.gongT < 3) return "공동구매는 3달에 한 번";
  if (id === "in_gsample") { if (I.f < 10000) return "팔로워 1만부터"; if (s.t - I.gongT < 3) return "공동구매는 3달에 한 번"; const o = GG.offers(s, I)[+arg]; if (!o) return "고를 제안이 없어요"; if (o.seen) return "이미 써 봤어요"; }
  return null;
}
// 12-13 대표 "뭐 사면 자랑질, 맛있는 거 먹으러 갔다고 자랑질": 자랑거리를 적어 두면 다음 인별 글 하나가 자랑 글이 된다(igpost.pick · 그림·글만, 숫자는 그대로)
export function bragNote(s, src) { if (s.ins && (s.sj?.active || []).includes("insta")) IGP.note(s.ins, s.t, src); }
function feedPush(s, k, g, hit, fmtK, hid, brand) {
  const I = s.ins, cc = I.cc, pal = TONES[cc.tone].col;
  const col = k === "on" ? pal[I.posts % pal.length] : k === "drift" ? pal[(I.posts + 1) % pal.length] + "aa" : k === "ad" ? "#ffd166" : "#4a90e2";
  const ig = IGP.pick(s, I, k, fmtK || cc.fmt, hid, brand); // 12-13 협찬 사진은 그 브랜드 것 // 12-09 p 사진 · c 글 씨앗 · tn 톤 · x 양념
  I.feed.unshift({ k, col, ic: k === "ad" ? "AD" : TOPICS[cc.topic].ic, fmt: fmtK || cc.fmt, g, hit: !!hit, t: s.t, ...(ig || {}) }); I.feed = I.feed.slice(0, 12);
}
export function act(s, r, id, arg, boost = 1) {
  const I = ens(s), lines = [];
  if (id === "in_shoot") return rpgShoot(s, r, arg); // 12-14 분야 RPG(스위치를 켤 때만 등록된 행동)
  if (IG_RPG_ON && id === "in_book") return rpgBook(s, r, arg); // 12-14 묶음 2: 분야 책
  if (IG_RPG_ON && id === "in_meet") return rpgMeet(s, r, arg); // 12-14 묶음 2: 분야 모임
  if (id === "in_post" || id === "in_reel") {
    ensureKx(s, r);
    const pc = id === "in_post" ? IPL.candOf(s, arg, plH(s)) : null; // 12-19 고른 후보 카드(c0~c2 · on = 0번). 끄면 null
    const kind = id === "in_reel" ? "drift" : pc ? pc.kind : POSTS[arg] ? arg : "on";
    const fk = id === "in_reel" ? "reels" : I.cc.fmt, F = FMTS[fk];
    const uf = upFactor(s); countUp(s); I.postT = s.t;
    if (fk === "reels" || fk === "vlog") I.reels++; else I.posts++;
    const kindM = kind === "off" ? 0.6 : 1;
    const mxOn = kind === "on" && mixOn(s), vv = F.vol * (mxOn ? RPG.IG_LATE.vol : 1), z = r.normal(); // 12-15 묶음 6: 섞은 글은 운의 폭 ×1.6(끄면 F.vol 그대로)
    let g = (25 + I.f * 0.012 * sat(I.f, kxOf(s))) * reach(s) * boost * F.g * kindM * uf * Math.exp(vv * z - vv * vv / 2);
    if (pc) g *= pc.mul; // 12-19 고른 칸의 노출 배수(0번 카드는 1)
    const cu = IG_RPG_ON && I.rpg ? mgCard(s, I, id, kind) || useCard(s, I, kind) : null; if (cu) g *= (1 + RPG.IG_RPG.card.per * cu.st) * (cu.w ? 1 + RPG.IG_G.mate.per : 1); // 12-14 분야 RPG: 노트의 콘텐츠 카드 한 장(노출 +3%/★, 12-16 밸런스: 예전 +5%/★ · 함께 찍은 카드 +5% 더 · 미니게임 대성공이면 ★3 인생샷 카드). 난수는 쓰지 않는다
    const imB = IG_RPG_ON && I.rpg ? RPG.imgOf(I.rpg) : null; // 12-15 묶음 3: 이 글을 올리기 전 계정 이미지
    if (IG_RPG_ON && I.rpg) g *= memePost(s, I, fk, cu, kind, g, lines);
    if (mxOn) g *= lateMul(s); // 12-15 묶음 6: 신분야 시장 ÷ √따라 하는 계정
    if (IG_RPG_ON && I.rpg) g *= comboPost(s, I, fk, cu, kind, lines); // 12-15 묶음 4: 명조합(카드 꼬리표 + 포맷·톤) 셋 ×1.10 · 둘 ×1.04 · 밈 꼬리표면 ×1.2 더 // 12-15 묶음 3: 밈을 탄 글(뜬 달 ×1.49 · 둘째 달 ×1.19 · 셋째 달 ×0.92 + 철 지난 밈 댓글)
    let hit = false, vir = false;
    if (kind === "drift" && r.chance(0.18)) { g *= 1.8; hit = true; lines.push("살짝 벗어난 글에 의외의 반응!"); }
    const vp = 0.025 * mod(s, "instaViral", 1) * (1 + (s.st.sense || 0) / 150) * (fk === "reels" || fk === "vlog" ? 1.6 : 1) * (I.cons >= 70 ? 1.3 : 1) * uf * (pfFx(s).viral || 1) * (1 + tx(s, "viral")); // 12-15 묶음 5: 9칸 퍼즐·무드 라이브
    if (r.chance(vp)) { g += 1500 + I.f * 0.12 * sat(I.f, kxOf(s)); I.kx = Math.min(3.5, I.kx * 1.02); hit = true; vir = true; lines.push("터졌다! 탐색 탭에 떴다"); }
    g = Math.round(g); addF(s, g);
    if (imB && imB.st >= 2 && (kind === "off" || (kind === "drift" && cu && cu.f !== imB.f && !RPG.isNear(imB.f, cu.f)) /* QA 2차: 굳은 분야(imB.f) 기준 */)) { const d = fLoss(s, RPG.IG_G3.img.far); lines.push(`"${RPG.fieldN(imB.f)} 계정이 왜 이걸?" 댓글 · 팔로워 −${fmt(d)}`); } // 12-15 묶음 3: 굳은 계정의 먼 분야 글
    // 일관성: 감각은 '컨셉대로'의 완성도에만
    const c0 = I.cons;
    if (kind === "on") I.cons = clamp(I.cons + (2.5 + (s.st.sense || 0) / 40) * (1 - I.cons / 130), 0, 100);
    else if (kind === "drift") { I.cons = clamp(I.cons + (pc ? IPL.K.drift : -4) + (pc?.two ? IPL.K.two : 0), 0, 100); s.mental = clamp(s.mental + 1, 0, 100); } // 12-19 형식·성격이 둘 다 다른 글은 일관성이 더 빠진다
    else { I.cons = clamp(I.cons - 12, 0, 100); s.mental = clamp(s.mental + 3, 0, 100); }
    if (IG_RPG_ON && I.rpg && kind === "on") I.cons = clamp(I.cons + RPG.IG_G.cons * RPG.lowLv(I.rpg, I.cc.topic) + tx(s, "cons"), 0, 100); /* 12-15 묶음 5: 톤 고정·룸인 액자 */ // 12-14 묶음 2: 분야 Lv1~3 컨셉대로 글의 일관성 +0.1/단계(12-16 밸런스: 예전 +0.3)
    if (id === "in_reel" && I.cc.fmt !== "reels") I.cons = clamp(I.cons - 2, 0, 100);
    lines.unshift(`팔로워 +${fmt(g)} → ${fmt(I.f)}`, `일관성 ${Math.round(I.cons)}(${I.cons >= c0 ? "+" : "−"}${Math.abs(Math.round(I.cons - c0))})`);
    if (IG_RPG_ON && I.rpg) lines.push(...rpgPosted(s, I, cu, kind, vir)); // 12-14 쓴 카드 · 첫 게시물 · 묶음 2 분야 경험치
    if (mxOn) lines.push(...mixPosted(s, I, z, vir)); // 12-15 묶음 6: 섞은 글 수 · 망함 · 신분야
    if (uf < 1) lines.push(`약속보다 더 올림: 효과 ${Math.round(uf * 100)}%`);
    else { const n = upsThisMonth(s), need = needOf(s); lines.push(n >= need ? `이번 달 약속 채움(${n}/${need})` : `이번 달 약속 ${n}/${need}`); }
    const M = mo(s); M.n++; M.g += g; M.sv += Math.round(g * (F.save ? 0.5 : 0.25) * (I.cons / 60)); M.sh += Math.round(g * (fk === "reels" ? 0.3 : 0.12)); if (!M.best || g > M.best.g) M.best = { g, kind, fk };
    if (F.save) I.eng = clamp(I.eng + 0.002, 0.02, 0.16);
    if (F.fan) I.fan = clamp(I.fan + 1, 0, 100);
    { const PF = pfFx(s); if (PF.fanPost) I.fan = clamp(I.fan + PF.fanPost, 0, 100); if (PF.realPost) lines.push(...realAdd(s, PF.realPost)); } // 12-10 온에어 팬심 · 레터함 신뢰도
    // '진짜 사람': 얼굴 공개 컨셉·브이로그(현장)는 올리기만 해도 달마다 한 번씩 오른다
    if (I.cc.face === "face" && I.rmFaceT !== s.t) { I.rmFaceT = s.t; lines.push(...realAdd(s, IG_CH.real.face)); }
    if (fk === "vlog" && I.rmVlogT !== s.t) { I.rmVlogT = s.t; lines.push(...realAdd(s, IG_CH.real.vlog)); }
    feedPush(s, kind, g, hit, pc ? pc.cell : fk);
    const px = pc ? IPL.posted(s, pc, vir, plH(s)) : id === "in_reel" && IPL.IG_PLAT_ON ? { lines: [], first: false, cg: IPL.cgPost("reels", I.cc.topic, hashStr(`${I.seed}:rl:${s.t}:${I.reels}`), { hit: vir, f: I.f, used: IPL.usedOf(I) })?.file } : null; // 12-19 고른 칸 기록 · 연습 글 · 화보
    if (px) { lines.push(...px.lines); if (I.feed[0]) { I.feed[0].cl = pc ? pc.cell : "reels"; if (px.cg) I.feed[0].cg = px.cg; }
      const ps = pc && px.scene ? IPL.postScene(pc, px.scene, plH(s), px.cg) : null; if (ps) { if (s.pending) s.sceneQ.push(ps); else openScene(s, ps); } } // 처음 올린 칸 · 터진 글은 화보 한 장
    if (FACES[I.cc.face].eye && company(s) && !pfFx(s).noEye) lines.push(...applyEff(s, { eye: fk === "reels" || fk === "vlog" ? 1.5 : 0.7 }));
    if (SYN.on(s, "insta_pr")) { for (const rm of s.pr.rooms) if (rm.status === "open") rm.buzz = Math.min(100, (rm.buzz || 0) + 2 + I.f / 4000); lines.push("파티룸 입소문 +"); }
    gainStat(s, fk === "reels" || fk === "vlog" ? "mkt" : "sense", 0.3);
    const msg = kind === "off" ? r.pick(["오늘은 그냥 먹은 라면을 올렸다. 마음은 편하다.", "컨셉이고 뭐고, 오늘은 내 얘기."]) : kind === "drift" ? r.pick(["평소랑 살짝 다른 걸 올려 봤다.", "늘 하던 것에서 반 발짝 옆으로."]) : r.pick(["필터 고르는 데 20분, 캡션 쓰는 데 40분.", "자연광 오후 4시. 오늘 사진은 건졌다.", "피드 9칸이 한 장처럼 이어졌다.", "\"저장각\" 한 장을 만들었다."]);
    let igm = null; try { igm = IGP.ON() && I.feed[0]?.p ? IGP.view(s, I, I.feed[0], 0)?.res : null; } catch (e) { igm = null; } // 12-09 알림 글은 게시물 글에서(위 r.pick 은 난수 차례를 지키려고 그대로 둔다)
    return { lines, msg: igm || msg };
  }
  if (id === "in_engage") {
    if (!I.inbox || I.inbox.t !== s.t || I.inbox.done) return { lines: ["정리할 댓글이 없어요"], msg: "" };
    const picks = arg && typeof arg === "object" ? arg : autoPicks(s, r);
    lines.push(...resolveInbox(s, r, picks)); gainStat(s, "talk", 0.3);
    const g = Math.round(I.f * 0.004 * sat(I.f, kxOf(s))) + 3; addF(s, g); lines.push(`팔로워 +${g}`);
    { const ef = pfFx(s).engFan; if (ef) { I.fan = clamp(I.fan + ef, 0, 100); lines.push(`팬심 +${ef}(손 든 사람에게 답함)`); } } // 12-10 소곤
    if (IG_RPG_ON && I.rpg) lines.push(...xpLines(s, I.cc.topic, RPG.IG_G.xp.inbox)); // 12-14 묶음 2: 댓글함 +2
    return { lines, msg: "댓글 하나하나에 답을 골랐다. 손가락이 아프다." };
  }
  if (id === "in_deal") {
    syncOffers(s, r);
    const [oid, how] = String(arg ?? "").split(":");
    const o = I.offers.find((x) => String(x.id) === oid) || I.offers.find((x) => x.fit) || I.offers[0]; if (!o) return { lines: ["협찬함이 비어 있어요"], msg: "" };
    I.offers = I.offers.filter((x) => x !== o); I.deals = I.offers.length; I.dealsSyncT = s.t; I.dealsDone++;
    // 뒷광고 약속을 했어도 올릴 때 '표시하고 올리기'(how=lab)를 고르면 원래 단가로 돌아간다
    let hid = o.hid || 0, mul = o.mul;
    if (hid && how === "lab") { mul = o.mul / (hid === 1 ? F30.ad.mul : F30.ad.softMul); hid = 0; lines.push("결국 '광고' 표시를 넣었다(원래 단가)"); }
    const pay = Math.round(offerPay(s, { ...o, mul }) * SJ.ramp(s, "insta") * SJ.skillRamp(s, "insta") * (IG_RPG_ON && I.rpg && o.fit && RPG.gLv(I.rpg, I.cc.topic) >= 7 ? RPG.IG_G.lv7.pay : 1)); // 12-14 묶음 2: 그 분야 Lv7 맞는 협찬 단가 ×1.03(다른 배율을 다 곱한 뒤, 12-16 밸런스: 예전 ×1.05)
    s.cash += pay; addMoney(s, "inc", "인별 수익", pay); I.monthRev += pay; lines.push(`협찬비 +${won(pay)}`);
    if (o.fit) { I.cons = clamp(I.cons - (tx(s, "fitCons") ? 0 : 1), 0, 100); I.eng = clamp(I.eng - 0.002, 0.02, 0.16); lines.push("컨셉과 맞는 협찬: 일관성 거의 그대로"); }
    else { const k = hid ? F30.ad.hideCtrv : 1, nc = 12 - tx(s, "nofit"); I.cons = clamp(I.cons - nc, 0, 100); I.fan = clamp(I.fan - Math.round(3 * k), 0, 100); I.ctrv = clamp(I.ctrv + Math.round((o.cat === "any_bad" ? 8 : 3) * k), 0, 100); I.eng = clamp(I.eng - 0.005, 0.02, 0.16); lines.push(`컨셉과 안 맞는 협찬: 일관성 −${nc}, 팬심 −${Math.round(3 * k)}`, hid ? "광고 표시가 없어 '광고충' 소리는 덜 들었다" : "\"광고충 됐네\" 댓글"); }
    if (IG_RPG_ON && I.rpg && o.fit) { const R = I.rpg, f = I.cc.topic; R.dl[f] = (R.dl[f] || 0) + 1; lines.push(...xpLines(s, f, RPG.IG_G.xp.spon)); } // 12-14 묶음 2: 맞는 협찬 +4 · 원조의 벽 재료(그 분야 협찬 수)
    if (hid) { I.hidAds.push({ t: s.t, p: F30.ad.catchP * (hid === 2 ? F30.ad.softRisk : 1), pay, nm: o.nm }); lines.push(`숨긴 광고 ${I.hidAds.length}건 · ${F30.ad.life}달 동안 들킬 수 있어요`); }
    countUp(s); I.postT = s.t; feedPush(s, hid ? "on" : "ad", 0, false, undefined, hid, o.nm); if (hid) I.feed[0].hid = 1; // 광고도 업로드 1회. 숨긴 광고는 피드에서 일반 글처럼 보인다
    if (hid) return { lines, msg: r.pick(["'#광고'가 없는 광고. 댓글에 \"어디 거예요?\"가 달릴 때마다 뜨끔하다.", "피드엔 평소 글처럼 섞였다. 통장엔 평소보다 두둑한 단가가 찍혔다."]) };
    return { lines, msg: o.fit ? r.pick(["내 피드 톤 그대로 담았다. 광고인데 저장이 많다.", "\"#광고\" 표시는 꼭 붙였다."]) : r.pick(["피드에 어울리지 않는 제품. 돈은 좋다.", "브랜드 담당자와 수정만 세 번."]) };
  }
  if (id === "in_gsample") { const o = GG.offers(s, I)[+arg]; o.seen = 1; return { lines: [`${o.item} 샘플 · 품질 ${GG.QN[o.q]}`], msg: o.q === "bad" ? "포장을 뜯자마자 알았다. 이건 아니다." : o.q === "good" ? "한 주 내내 써 봤다. 내가 먼저 사고 싶다." : "나쁘진 않다. 딱 값만큼이다." }; }
  if (id === "in_gong") { // 12-13 공동구매 고르기: 제안 3건 중 하나(arg = 번호). 인자가 없으면(봇) 컨셉 맞는 오래된 회사부터
    const L = GG.offers(s, I), k = arg != null && L[+arg] ? +arg : GG.defaultIdx(L), o = L[k];
    I.gongT = s.t; I.gongN = (I.gongN || 0) + 1;
    const rev = Math.round(Math.sqrt(I.f) * 1.2 * (I.eng / 0.06) * clamp(0.7 + I.fan / 150, 0.7, 1.4) * clamp(0.55 + I.cons * 0.009, 0.55, 1.45) * r.range(0.6, 1.4) * (s.era.winter ? 0.6 : 1) * (pfFx(s).gong || 1) * GG.mulOf(o) * gongK(s));
    s.cash += rev; addMoney(s, "inc", "인별 수익", rev); I.monthRev += rev; I.eng = clamp(I.eng - 0.01, 0.02, 0.16);
    const G = GG.GONG, dc = o.fit ? G.fitCons : G.nofitCons, df = o.fit ? G.fitFan : G.nofitFan; I.cons = clamp(I.cons + dc, 0, 100); I.fan = clamp(I.fan + df, 0, 100);
    I.gongRes = { t: s.t, q: o.q, co: o.co, cn: o.cn, item: o.item, rev, fit: o.fit ? 1 : 0 }; I.gq = null;
    if (o.fav && I.gongFav) I.gongFav.n = (I.gongFav.n || 1) + 1;
    log(s, `공동구매: ${o.item}(${o.cn}) +${won(rev)}`, "work");
    return { lines: [`공구 수익 +${won(rev)}`, o.fit ? `컨셉과 맞는 상품: 일관성 +${dc}, 팬심 +${df}` : `컨셉과 안 맞는 상품: 일관성 −${Math.abs(dc)}, 팬심 −${Math.abs(df)}`, "참여율 −1%p", "멘탈 −3", ...(IG_RPG_ON && I.rpg && o.fit ? xpLines(s, I.cc.topic, RPG.IG_G.xp.gong) : [])], /* 12-14 묶음 2: 맞는 공구 +8 */ msg: o.fit ? "내 피드 톤 그대로 담았다. 주문 알림이 멈추지 않는다." : "\"이 계정 이런 것도 팔아요?\" 댓글이 먼저 달렸다." };
  }
  return null;
}

// 12-13 바로 올리기(대표 "꾸미기 같은 건 인별에 올리는 거 선택할 수 있게", "러닝크루 이벤트에서 인별에 올린다 했는데 반영이 안 된다, 운동 인별는 운동, 다른 인별는 다른 취미", "아주 가끔 떡상하면 그 꾸민 곳에서 협찬이나 감사 인사")
//   src: beauty:<종류> · hobby:<취미> · drink:<장소>. 행동력은 안 쓰고 업로드 1회로 센다. 컨셉과 맞으면(운동 계정 × 러닝 등) 일관성 +1 · 팬심 +1, 안 맞으면 살짝 벗어난 글(일관성 −4).
//   아주 가끔(UP.boomP) 떡상: 팔로워가 뛰고, 다음 달에 그 가게·모임에서 협찬 제안이나 감사 인사가 온다.
export const UP = { boomP: 0.04, fitBoom: 1.5, fitCons: 1, offCons: -4, fan: 1, boom: { fp: 6, fcap: 4000, fan: 3 } };
const HB_FIT = { run: ["fit"], climb: ["fit"], soccer: ["fit"], cook: ["food"], wine: ["food"], travel: ["travel"], camp: ["travel"], lingo: ["travel"], photo: ["fashion", "space"], flower: ["space"], board: ["space"], book: ["career"], write: ["career"], code: ["career"], mentor: ["career"], band: [], tarot: [] };
export function upFits(s, src) { const I = s.ins, tp = I?.cc?.topic; if (!tp) return false; if (tp === "daily") return true; const [k, v] = String(src).split(":"); if (k === "hobby") return (HB_FIT[v] || []).includes(tp) || (TOPICS[tp]?.hobby || []).includes(v); if (k === "beauty") return tp === "fashion"; if (k === "drink") return tp === "food"; if (k === "item") return (IT_FIT[IT.slotOf(v) || IT.BY[v]?.cat] || []).includes(tp); return false; }
const IT_FIT = { cloth: ["fashion"], wrist: ["fashion"], ring: ["fashion"], scent: ["fashion"], bag: ["career"], gear: ["career"], ride: ["travel"], final: ["career"], memo: [], pocket: [], life: [] }; // 12-15 아이템 자랑이 컨셉과 맞는가(칸·갈래 → 주제)
export const bragPic = (s, src) => IGP.bragPic(s, src); // 결과 창 작은 화보
export const upOn = (s) => !!(s.ins?.cc && (s.sj?.active || []).includes("insta") && !banned(s)) && !(IG_RPG_ON && s.ins?.rpg && !RPG.gateDone(s.ins.rpg)); // 12-14 분야 RPG: 첫 게시물 전에는 바로 올리기도 없다
// 올릴까? 작은 장면(행동 결과 뒤에 뜬다). where = 가게·모임 이름(떡상 이벤트에 쓴다)
export function upScene(s, src, where, title, text) { if (!upOn(s) || !IGP.hasBrag(src)) return null; const fit = upFits(s, src);
  return { kind: "event", tag: "인별그램", title, text, onChoose: "ig_up", src, where, pic: IGP.bragPic(s, src), choices: [{ t: `인별에 올린다${fit ? " (컨셉과 맞음)" : ""}`, eff: {}, text: "" }, { t: "올리지 않고 나만 본다", eff: {}, text: "사진첩에만 남겼다. 이런 날도 있어야지." }], rec: 0 }; }
export function quickPost(s, r, src, where) {
  const I = ens(s); if (!upOn(s)) return [];
  const fit = upFits(s, src), out = [], ig = IGP.bragOf(s, I, src);
  countUp(s); I.postT = s.t; I.posts++; feedPush(s, fit ? "on" : "drift", 1, false); if (ig) Object.assign(I.feed[0], ig);
  if (fit) { I.cons = clamp(I.cons + UP.fitCons, 0, 100); I.fan = clamp(I.fan + UP.fan, 0, 100); out.push(`인별에 올렸다 · 컨셉과 맞음: 일관성 +${UP.fitCons}, 팬심 +${UP.fan}`); }
  else { I.cons = clamp(I.cons + UP.offCons, 0, 100); out.push(`인별에 올렸다 · 결이 조금 다른 글: 일관성 −${Math.abs(UP.offCons)}`); }
  if (IG_RPG_ON && I.rpg) { const R = I.rpg, f = I.cc.topic; if (fit) R.pc[f] = (R.pc[f] || 0) + 1; imPush(R, fit ? f : "x"); out.push(...xpLines(s, f, fit ? RPG.IG_G.xp.on : RPG.IG_G.xp.drift)); if (String(src).startsWith("beauty:")) { const m = wallMat(s, "fashion", "e"); if (m) out.push(m); } } // 12-14 묶음 2: 바로 올리기도 한 편 · 꾸미기는 패션·뷰티 첫 벽의 경험 재료
  if (r.chance(UP.boomP * (fit ? UP.fitBoom : 1))) { applyIg(s, r, UP.boom, {}, out); I.upBoom = { t: s.t, src, where: where || "" }; out.push("이 글이 떡상했다!"); log(s, `인별: ${where || "그날"} 사진이 떡상했다`, "work"); }
  return out;
}
// 12-15 아이템 자랑(대표 "인별그램은 자랑하기 가능하게, 우리 게임 일반적인 룰처럼"): 크게 보기 창의 '인별에 자랑하기'.
//   규칙은 바로 올리기(quickPost)와 같다: 행동력 없음 · 업로드 1회 · 컨셉과 맞으면 일관성·팬심 +, 안 맞으면 일관성 − · 가끔 떡상. 사진은 아이템 그림(없으면 자랑 사진)
//   막기: 물건 자랑은 한 달에 한 번(I.itUpT) · 최근 8칸(자랑 사진 겹침 막기와 같은 폭)에 있는 물건은 다시 못 올린다(feed 칸 itId)
export const ITEM_UP = { recent: 8 };
export function itemBragWhy(s, id) {
  if (!upOn(s)) return "인별그램을 하고 있지 않아요"; const I = ens(s), x = IT.BY[id];
  if (!x || !IT.owned(s, id) || x.cat === "cons") return "없는 물건이에요";
  if (!IGP.itemCan("item:" + id, IT.imgKey(id))) return "올릴 사진이 없어요";
  if (I.itUpT === s.t) return "이번 달에는 이미 물건 자랑을 했어요";
  if ((I.feed || []).slice(0, ITEM_UP.recent).some((f) => f.itId === id)) return "얼마 전에 자랑한 물건이에요";
  return "";
}
export function itemBrag(s, r, id) {
  const why = itemBragWhy(s, id); if (why) return { ok: false, msg: why };
  const I = ens(s), x = IT.BY[id], src = "item:" + id, key = IT.imgKey(id);
  const grp = IT.vehOf?.(id) ? "car" : x.cat === "gear" ? "gear" : x.cat === "memo" ? "memo" : x.cat === "final" ? "final" : "life";
  const lines = quickPost(s, r, src, x.n); const f = I.feed[0];
  if (f) { if (!IGP.hasBrag(src)) { const ig = IGP.itemPost(s, I, src, key, x.n, grp); if (ig) Object.assign(f, ig); } f.it = key; f.itId = id; }
  I.itUpT = s.t;
  return { ok: true, lines, msg: `인별에 ${x.n} 자랑 글을 올렸다` };
}
// 떡상 다음 달: 그 가게·모임에서 협찬 제안이나 감사 인사
function upBoomScene(s, r) {
  const I = s.ins, b = I.upBoom; if (!b || b.t >= s.t) return null; I.upBoom = null;
  const [k] = String(b.src).split(":"), w = b.where || (k === "hobby" ? "모임" : "그 가게"), shop = k !== "hobby", tp = k === "beauty" ? "fashion" : k === "drink" ? "food" : I.cc?.topic;
  if (shop && r.chance(0.5)) return EV("upboom", `${w}에서 온 DM`, `떡상한 그 사진을 본 ${w}에서 DM이 왔다. "저희 가게 태그해 주신 거 봤어요! 정식으로 협찬 한번 해 보실래요?"`, [
    { t: "조건을 받아 본다(협찬함에 추가)", eff: {}, ig: { upOffer: { nm: w, cat: tp } }, text: "계약서가 메일로 왔다. 내 사진이 그 가게 대문에 걸렸다." },
    C("정중히 사양한다", { fan: 2 }, "\"그냥 좋아서 올린 거예요.\" 그 말이 또 캡처돼 돌았다.")]);
  return EV("upboom", `${w}의 감사 인사`, shop ? `${w} 사장님이 직접 연락해 왔다. "사진 덕분에 손님이 늘었어요. 다음에 오시면 서비스로 모실게요!"` : `${w} 공식 계정이 내 사진을 퍼 갔다. 모임 단톡방에 "덕분에 가입 문의가 폭주예요!"가 올라왔다.`, [
    C("고맙다고 답하고 다시 들른다", shop ? { fan: 2, mental: 5 } : { fan: 3, mental: 4 }, shop ? "다음 방문, 사장님이 문 앞까지 나와 인사했다." : "다음 정모에 모르는 사람들이 내 아이디를 불렀다."),
    C("감사 인사를 스토리에 올린다", { fan: 3, fp: 2, fcap: 1500 }, "\"사장님 감동이에요\" 스토리에 하트가 쏟아졌다.")]);
}
// 12-13 공동구매 화면: 제안 3건 · 내 몫 예상(난수 빼고)
export const gongOffers = (s) => GG.offers(s, ens(s));
export const GONG = GG.GONG, GONG_QN = GG.QN;
export function gongEst(s, o) { const I = ens(s); return Math.round(Math.sqrt(I.f) * 1.2 * (I.eng / 0.06) * clamp(0.7 + I.fan / 150, 0.7, 1.4) * clamp(0.55 + I.cons * 0.009, 0.55, 1.45) * (s.era.winter ? 0.6 : 1) * (pfFx(s).gong || 1) * GG.mulOf(o) * gongK(s)); }
// 12-13 공동구매 다음 달: 좋음 = 재구매 요청(팬심 +5, 그 회사가 단골로 다시 온다) · 보통 = 무난 · 나쁨 = 불량 문의 장면(도매상이면 환불·논란이 먼저 붙는다)
function gongAfter(s, r, notes, scenes) {
  const I = s.ins, g = I.gongRes; if (!g || g.t >= s.t) return; I.gongRes = null;
  if (g.q === "good") { const gf = 5 + tx(s, "gongGood"); I.fan = clamp(I.fan + gf, 0, 100); I.gongFav = { cn: g.cn, co: g.co, n: I.gongFav?.cn === g.cn ? I.gongFav.n || 1 : 1 }; notes.push(`인별 공구 후기: "${g.item} 재구매 열어 주세요" 댓글 · 팬심 +${gf} · ${g.cn}와 다음에도 같이 하기로 했다`); return; }
  if (g.q === "mid") { notes.push(`인별 공구 후기: ${g.item}, 무난하게 지나갔다`); return; }
  if (g.co === "cheap") { const v = Math.round(g.rev * GG.GONG.refund * (1 + tx(s, "refund"))); s.cash -= v; addMoney(s, "exp", "인별 공구 환불", v); I.ctrv = clamp(I.ctrv + 15, 0, 100); I.fan = clamp(I.fan - 10, 0, 100); notes.push(`인별 공구 사고: ${g.item} 환불 −${won(v)} · 논란 +15 · 팬심 −10`); }
  if (I.gongFav?.cn === g.cn) I.gongFav = null;
  scenes.push(EV("gongbad", "공구 불량 문의", `${g.item}에서 불량이 나왔다는 DM이 하루 40개.${g.co === "cheap" ? " \"이거 도매 사이트에서 3분의 1 가격이던데요?\" 캡처까지 돈다." : " 샘플은 멀쩡했는데, 두 번째 물량이 문제였다."} 댓글창이 먼저 끓는다.`, [
    C("고정 공지로 교환·환불을 직접 안내한다", { hp: -6, fan: 4, ctrv: -4 }, "주말 내내 DM에 답했다. \"끝까지 책임지네\" 후기가 남았다."),
    C("\"회사에 문의하세요\"만 남긴다", { fan: -5, ctrv: 4, eng: -0.5 }, "틀린 말은 아니다. 다만 사람들은 내 얼굴을 보고 샀다."),
  ]));
}
// ───────── 장면(onChoose "ig_ev": 선택지의 ig 효과를 여기서 적용) ─────────
// ig 효과 키: cons fan ctrv(더하기) · fp(팔로워 %, 늘 때 포화) · fcap · fadd · eng(%p) · cash(인별 수익) · cost · plan · face · twist · switch · keep · algo · tired · brand · meet(인물 id) · aff · cine(뒤에 화보 장면) · offer · era
function applyIg(s, r, ig, sc, out) {
  const I = s.ins; if (!ig) return;
  { const b = {}; for (const k of ["eye", "hp", "mental", "ap"]) if (ig[k]) b[k] = ig[k]; if (Object.keys(b).length) out.push(...applyEff(s, b)); }
  if (ig.cons) { I.cons = clamp(I.cons + ig.cons, 0, 100); out.push(`일관성 ${ig.cons > 0 ? "+" : "−"}${Math.abs(ig.cons)}`); }
  if (ig.fan) { I.fan = clamp(I.fan + ig.fan, 0, 100); out.push(`팬심 ${ig.fan > 0 ? "+" : "−"}${Math.abs(ig.fan)}`); }
  if (ig.ctrv) { const cu = tx(s, "ctrvUp"), cv = cu && ig.ctrv > 0 ? Math.max(1, Math.round(ig.ctrv * (1 + cu))) : ig.ctrv; I.ctrv = clamp(I.ctrv + cv, 0, 100); out.push(`논란 ${cv > 0 ? "+" : "−"}${Math.abs(cv)}`); } // 12-15 묶음 5: 출처 달기
  if (ig.fp > 0) { const g = addF(s, fGain(s, ig.fp, ig.fcap || 4000, ig.fadd || 0)); out.push(`팔로워 +${fmt(g)} → ${fmt(I.f)}`); }
  if (ig.fp < 0) { const d = fLoss(s, -ig.fp); out.push(`팔로워 −${fmt(d)} → ${fmt(I.f)}`); }
  if (ig.eng) { I.eng = clamp(I.eng + ig.eng / 100, 0.02, 0.16); out.push(`참여율 ${ig.eng > 0 ? "+" : "−"}${Math.abs(ig.eng)}%p`); }
  if (ig.cash) { const v = Math.round(ig.cash); s.cash += v; addMoney(s, "inc", "인별 수익", v); I.monthRev += v; out.push(`인별 수익 +${won(v)}`); }
  if (ig.cost) { const v = Math.round(ig.cost); s.cash -= v; addMoney(s, "exp", "인별 비용", v); out.push(`비용 −${won(v)}`); }
  if (ig.plan) { const p = ig.plan; if (p !== I.plan) { I.plan = p; out.push(`업로드 약속 ${PLANS[p].n}`); } }
  if (ig.streak0) { I.streak = 0; out.push("연속 기록이 끊겼다"); }
  if (ig.streakHalf) { I.streak = Math.floor(I.streak / 2); out.push(`연속 기록 ${I.streak}달로`); }
  if (ig.tired !== undefined) I.tired = Math.max(0, ig.tired < 0 ? I.tired + ig.tired : ig.tired);
  if (ig.face) { I.cc.face = ig.face; sync(I); out.push(`얼굴: ${FACES[ig.face].n}`); }
  if (ig.twist) { const T = I.trend; if (T && I.cc.fmt !== T.fmt) { I.cc.fmt = T.fmt; out.push(`포맷을 ${jo(FMTS[T.fmt].n, "으로")}`); } else { const ks = Object.keys(TONES); I.cc.tone = ks[(ks.indexOf(I.cc.tone) + 1) % ks.length]; out.push(`톤을 ${jo(TONES[I.cc.tone].n, "으로")}`); } I.ccAge = Math.min(I.ccAge, 5); out.push("컨셉 수명이 다시 '성장'으로"); }
  if (ig.switch && I.trend) { I.cc.topic = I.trend.topic; I.ccAge = 0; I.cons = 40; sync(I); out.push(`주제를 ${jo(TOPICS[I.trend.topic].n, "으로")} 갈아탔다`, "일관성 40"); if (IG_RPG_ON && I.rpg?.lt?.mx && I.cc.topic !== I.rpg.lt.mx.a) { I.rpg.lt.mx = null; out.push("분야 섞기를 멈췄다"); } } // 12-15 묶음 5·6 QA: 트렌드 갈아타기도 섞기 끝
  if (ig.fmtTo) { I.cc.fmt = ig.fmtTo; I.ccAge = Math.min(I.ccAge, 5); out.push(`포맷을 ${jo(FMTS[ig.fmtTo].n, "으로")}`); }
  if (ig.algo) { I.algoHit = { fmt: I.cc.fmt, until: s.t + 7 }; out.push(`${FMTS[I.cc.fmt].n} 노출 반토막(반년)`); }
  if (ig.age !== undefined) I.ccAge = ig.age;
  if (ig.upOffer && (I.offers || []).length >= offCap(s)) { const old = I.offers.shift(); out.push(`협찬함이 꽉 차서 오래된 제안(${old.nm})을 정리했다`); } // 12-13 QA: 꽉 차 있으면 조용히 안 들어가던 것
  if (ig.upOffer && (I.offers || []).length < offCap(s)) { const fit = ig.upOffer.cat === I.cc?.topic; I.offers.push({ id: ++I.offSeq, nm: ig.upOffer.nm, cat: ig.upOffer.cat || "daily", fit, mul: fit ? 1.35 : 0.95, t: s.t }); I.deals = I.offers.length; out.push(`협찬함 +1(${ig.upOffer.nm}${fit ? " · 컨셉과 맞음" : ""})`); }
  if (ig.offer) for (let k = 0; k < ig.offer; k++) { const o = addOffer(s, r); if (o) out.push(`협찬함 +1(${o.nm})`); }
  if (ig.brand) { I.brand = { t0: s.t, lv: 1 }; out.push("내 브랜드 런칭!"); log(s, `인별 브랜드를 런칭했다(팔로워 ${fmt(I.f)})`, "work"); }
  if (ig.meet) { const w = ig.meet; ensureRel(s, w); if (!s.cast.includes(w)) s.cast.push(w); I.met[w] = s.t; const g = addAff(s, w, ig.aff ?? 6); if (g) out.push(`${CHAR[w]?.name || ""} 호감 ${g > 0 ? "+" : "−"}${Math.abs(g)}`); }
  if (ig.cw) CREW.apply(s, r, ig.cw, out, crewH(s));
  if (ig.cine) s.sceneQ.unshift(cineStory(s, ig.cine, ig.cineTitle || sc.title, ig.cineText || "", ig.meet || sc.who));
  if (ig.fade) I.fade = ig.fade;
  if (ig.hackRisk) I.hackRisk = (I.hackRisk || 0) + ig.hackRisk;
  // 챌린지(11-26): 진짜 사람 신뢰도 · 새 앱 미리 보기 · 갈아타기 · 버티기
  if (ig.real) out.push(...realAdd(s, ig.real));
  if (ig.rare && rpgOn(s)) out.push(...rpgRare(s, ig.rare)); // 12-14 분야 RPG: 핫플 오픈 = 그 장소 드문 조각 확정
  if (rpgOn(s) && (ig.cine === "in_collab" || ig.cw || ig.meetup)) out.push(...rpgBond(s, ig)); // 12-14 묶음 2: 콜라보·합방 +10 · 벽의 인연 재료(팬 모임·라이벌 장면도)
  if (rpgOn(s) && ig.mm) rpgMemeAns(s, ig.mm, out); // 12-15 묶음 3: 밈 붐 첫 장면의 고른 길
  if (ig.pfPrep) { I.pf.prep = 1; out.push(`새 앱 감 잡기: 이사 때 따라오는 팔로워 +${Math.round(IG_CH.mv.prep * 100)}%p`); }
  if (ig.mvGo) out.push(...moveNow(s).lines);
  if (ig.mvStay) out.push(`버티는 중: 노출이 해마다 ${Math.round(IG_CH.mv.decayY * 100)}%씩 빠져요`, "인별 화면에서 언제든 갈아탈 수 있어요");
  // 뒷광고 적발: 과징금(모든 선택 공통) + 환불
  if (ig.adFine) { const v = Math.round(ig.adFine); s.cash -= v; addMoney(s, "exp", "인별 비용", v); out.push(`과징금 −${won(v)}`); I.hidAds = []; I.adHeat = 0; I.adPend = 0; I.adCaught = (I.adCaught || 0) + 1; }
  // 계정 정지
  if (ig.ban) { I.ban = { left: ig.ban, t: s.t }; I.streak = 0; out.push(`계정 정지 ${ig.ban}달`); }
  if (ig.banSub) { const B = F30.ban, from = I.f, nf = Math.round((I.sub?.f || 0) + from * (I.fan / 100) * B.carry); I.f = nf; I.cons = clamp(I.cons - 10, 0, 100); I.sub = { f: 0, on: false }; I.ban = null; I.hackRisk = 0; I.streak = 0; out.push(`부계정으로 이사: 팔로워 ${fmt(from)} → ${fmt(nf)}`, "일관성 −10"); }
  if (ig.banNew) { const from = I.f; I.f = Math.round(from * F30.ban.newKeep); I.cons = 35; I.ccAge = 0; I.streak = 0; I.ban = null; I.hackRisk = 0; out.push(`새 계정: 팔로워 ${fmt(from)} → ${fmt(I.f)}`, "일관성 35"); }
  if (ig.meetup) out.push(...fanMeet(s, r, ig.meetup, sc));
}
// 팬 모임: 오는 사람(기대값). '갈게요'는 promise 배 부풀려 보인다
export function meetExpect(s) {
  const I = s.ins, M = F30.meet;
  return Math.sqrt(Math.max(0, I.f)) * M.k * Math.pow((I.fan || 0) / 70, 2) * (1 + (I.loyal || 0) * M.loyalK) * (I.cc?.face === "face" ? M.faceK : 1);
}
export function canMeet(s) {
  const I = s.ins, M = F30.meet; if (!I?.cc) return "컨셉부터";
  if (banned(s)) return "계정 정지 중";
  if (I.fan < M.minFan) return `팬심 ${M.minFan}부터(지금 ${Math.round(I.fan)})`;
  if (I.f < M.minF) return `팔로워 ${fmt(M.minF)}부터`;
  if (s.t - (I.meetT ?? -99) < M.gap) return `팬 모임은 ${M.gap}달에 한 번(지난 모임 뒤 아직 ${M.gap}달이 안 됐어요)`; // 12-15 묶음 5·6 QA: 예고 없는 말로(라이브에도 있던 것)
  return null;
}
function fanMeet(s, r, size, sc) {
  const I = s.ins, M = F30.meet, Z = M[size] || M.small, pi = SYN.pi(s), out = [];
  I.meetT = s.t; I.meetN = (I.meetN || 0) + 1;
  const cost = Math.round(Z.cost * pi); s.cash -= cost; addMoney(s, "exp", "인별 비용", cost); out.push(`대관비 −${won(cost)}`);
  const att = Math.max(0, Math.round(meetExpect(s) * r.range(0.55, 1.45))), seats = Z.seats, ratio = att / seats;
  I.lastMeet = { t: s.t, size, att: Math.min(att, seats), seats, ratio };
  const big = size === "big";
  if (big) { const tk = Math.round(Math.min(att, seats) * Z.ticket * pi * (1 + tx(s, "ticket"))); if (tk) { s.cash += tk; addMoney(s, "inc", "인별 수익", tk); I.monthRev += tk; out.push(`티켓 +${won(tk)}`); } }
  out.push(`온 사람 ${Math.min(att, seats)}/${seats}명`);
  if (ratio >= M.ok) {
    const lo = big ? 8 : 3; I.loyal += lo; I.fan = clamp(I.fan + (big ? 15 : 12), 0, 100); I.ctrv = clamp(I.ctrv - 5, 0, 100);
    const g = addF(s, fGain(s, big ? 6 : 3, big ? 8000 : 2500, big ? 200 : 50));
    out.push(`충성 팬 +${lo}`, `팬심 +${big ? 15 : 12}`, `팔로워 +${fmt(g)}`, ...realAdd(s, big ? IG_CH.real.meetBig : IG_CH.real.meet));
    s.sceneQ.unshift(cineStory(s, "in_fanmeet", big ? "꽉 찬 홀" : "첫 팬 모임", big ? `${seats}석이 다 찼다. 맨 앞줄 사람이 내 첫 게시물을 출력해 왔다.` : `작은 카페에 ${Math.min(att, seats)}명. 화면 속 아이디들이 얼굴이 됐다.`));
    sc && (sc._res = "ok");
  } else if (ratio >= M.mid) {
    I.loyal += 1; I.fan = clamp(I.fan + 5, 0, 100); out.push("충성 팬 +1", "팬심 +5", ...realAdd(s, IG_CH.real.meet));
    s.sceneQ.unshift(cineStory(s, null, "팬 모임 그날", `${seats}석에 ${Math.min(att, seats)}명. 빈자리가 조금 보였지만, 온 사람들은 끝까지 남아 사진을 찍고 갔다.`));
    sc && (sc._res = "mid");
  } else {
    I.fan = clamp(I.fan - 6, 0, 100); I.ctrv = clamp(I.ctrv + (big ? 20 : 12), 0, 100); s.mental = clamp(s.mental - 8, 0, 100);
    const d = fLoss(s, big ? 6 : 3); out.push("팬심 −6", `논란 +${big ? 20 : 12}`, "멘탈 −8", `팔로워 −${fmt(d)}`, "빈 의자 사진이 박제됐다", ...realAdd(s, IG_CH.real.meetNg));
    s.sceneQ.unshift(cineStory(s, null, "팬 모임 그날", `${seats}석에 ${Math.min(att, seats)}명. '갈게요!'라던 DM은 다 어디 갔을까. 누군가 찍은 빈 의자 사진이 "팬 모임 레전드"로 돌기 시작했다.`));
    sc && (sc._res = "ng");
  }
  return out;
}
function cineStory(s, key, title, text, who) { return { kind: "story", tag: "인별그램", ...(key ? { cine: key } : {}), title, text, ...(who ? { who } : {}), choices: [{ t: "계속", eff: {}, text: "" }] }; }
export const CHOOSE = {
  ig_up(s, r, i, ok, sc) { return i === 0 ? quickPost(s, r, sc.src, sc.where) : []; }, // 12-13 바로 올리기
  ig_ev(s, r, i, ok, sc) {
    const I = ens(s), out = [], ch = sc.choices[i] || {};
    const ig = ch.check ? (ok ? ch.ok?.ig : ch.ng?.ig) : ch.ig;
    applyIg(s, r, ig, sc, out);
    if (sc.ev === "era" && i === 0 && sc.big) { const k = s.sceneQ.findIndex((x) => x.cine === "in_era"); s.sceneQ.splice(k + 1, 0, brandScene(s)); }
    if (IG_RPG_ON && I.rpg && sc.ev === "cv_copy" && (i === 0 || (i === 1 && ok))) { const f = I.cc?.topic; if (f && I.rpg.cp[f] === undefined) { I.rpg.cp[f] = s.t; out.push(`${RPG.fieldN(f)} 카피 계정을 넘어섰다`); } } // 12-14 묶음 2: 원조의 벽 재료
    I.ev.t = s.t;
    return out;
  },
};
if (IG_RPG_ON) CHOOSE.ig_wall = (s, r, i, okv, sc) => rpgWallPick(s, r, i, okv, sc); // 12-14 묶음 2: 분야 벽 장면(스위치를 켤 때만 등록)
if (IG_RPG_ON) CHOOSE.ig_late = (s, r, i, okv, sc) => latePick(s, i, sc); // 12-15 묶음 6: 신분야 개척 · 10년 전 오늘
if (IG_RPG_ON) CHOOSE.ig_cls = (s, r, i, okv, sc) => clsPick(s, i, sc); // 12-15 묶음 5: 1·2차 전직 장면(스위치를 켤 때만 등록)
// 봇·시험용: 이 장면에서 무난한 선택(장면을 만들 때 rec 를 적어 둔다)
export function pickFor(s, sc) { if (typeof sc?.rec === "number") return sc.rec; return 0; }
const EV = (ev, title, text, choices, extra = {}) => ({ kind: "event", tag: "인별그램", ev, title, text, onChoose: "ig_ev", choices, ...extra });
const C = (t, ig, text = "") => ({ t, eff: {}, ig, text });
const CK = (t, stat, dc, ok, ng) => ({ t, check: { stat, dc }, ok: { text: ok[0], eff: {}, ig: ok[1] }, ng: { text: ng[0], eff: {}, ig: ng[1] } });

// 12-19 플랫폼 묶음(insta_plat.js)에 넘기는 손잡이와 화면이 부르는 것
export const IG_PLAT_ON = IPL.IG_PLAT_ON;
function plH(s) {
  return { fn: (cell) => FMTS[cell]?.n || cell, pn: (i) => plName(i), pi: (x) => SYN.pi(x), apply: (ig, out) => applyIg(s, null, ig, {}, out),
    // 적응 과제를 다 끝낸 날: 팬심·팔로워 조금 + 화보 장면
    done: (k, text) => { const I = s.ins, out = [`${plName(I.pf.at)}의 문법이 손에 익었다`]; I.fan = clamp(I.fan + IPL.K.famFan, 0, 100); const g = addF(s, fGain(s, IPL.K.famFp, 3000)); out.push(`팬심 +${IPL.K.famFan}`, `팔로워 +${fmt(g)}`);
      log(s, `인별: ${plName(I.pf.at)}에 자리를 잡았다`, "work");
      const sc = { kind: "story", tag: "인별그램", ...(IPL.cgHas(IPL.cgFit(k)) ? { cine: IPL.cgFit(k) } : {}), title: `${plName(I.pf.at)} · 손에 익다`, text, choices: [{ t: "계속", eff: {}, text: "" }] };
      if (s.pending) s.sceneQ.push(sc); else openScene(s, sc); return out; } };
}
export const postCands = (s) => (IPL.IG_PLAT_ON && ens(s)?.cc ? IPL.cands(s, plH(s)) : []);
export const adaptInfo = (s) => (IPL.IG_PLAT_ON && ens(s)?.cc ? IPL.adInfo(s, plH(s)) : null);
export const adaptWhy = (s, id, oi) => (banned(s) ? "계정 정지 중이에요" : IPL.adWhy(s, id, oi, plH(s)));
export function adaptDo(s, id, oi) { ens(s); if (banned(s)) return { ok: false, msg: "계정 정지 중이에요", lines: [] }; return IPL.adDo(s, id, oi, plH(s)); }
export const adaptRaw = (s) => IPL.adRaw(s);
export { IPL };

// 12-13 인플루언서 이야기에 넘기는 손잡이와 화면 행동(댓글 · 합방하자고 하기)
export const crewH = (s) => ({ EV, C, CK, won, pi: SYN.pi(s) });
export const crewList = (s) => (ens(s), CREW.ON() ? CREW.list(s) : []);
export const crewHi = (s, id) => CREW.hi(s, id);
export const crewAsk = (s, r, id) => (banned(s) ? { ok: false, msg: "계정 정지 중이에요" } : CREW.ask(s, r, id, (ig, out) => applyIg(s, r, ig, {}, out)));
export { CREW };
export const __addOffer = (s, r) => addOffer(s, r); // 시험용
export const __mixPostedTest = (s, z, vir) => (s.ins?.rpg?.lt?.mx ? mixPosted(s, s.ins, z, vir) : []); // 12-15 묶음 6 시험용(망함 · 신분야 조건)

function collabScene(s, r, who) {
  const c = CHAR[who], I = s.ins, u = Math.round(dealPay(s) * 0.4);
  const big = (CELEBS[who]?.minF || 0) >= 20000;
  return EV("collab", `콜라보 · ${c?.name || "유명인"}`, `${CELEBS[who]?.role ? CELEBS[who].role + " " : ""}${c ? jo(c.name, "과", "와") : "유명인과"} 촬영 날. 카메라가 돌기 전에 그가 내 피드를 넘겨 보며 말했다. "이 계정은 색이 분명해서 좋아요. 그거 지켜요."`, [
    C("내 컨셉 톤으로 같이 찍자고 제안한다", { meet: who, aff: 10, fp: big ? 14 : 10, fcap: big ? 12000 : 7000, fadd: 300, cons: 3, real: 6, cine: "in_collab", cineTitle: `${c ? jo(c.name, "과", "와") : "유명인과"} 한 컷`, cineText: "같은 프레임에 선 순간, 알림이 멈추지 않았다." }, "둘 다 만족한 컷이 나왔다."),
    C("상대 스타일에 맞춰 찍는다", { meet: who, aff: 12, fp: big ? 16 : 12, fcap: big ? 14000 : 8000, fadd: 300, cons: -8, real: 6, cine: "in_collab", cineTitle: `${c ? jo(c.name, "과", "와") : "유명인과"} 한 컷`, cineText: "그의 팬들이 내 계정으로 몰려왔다. 다만 피드가 조금 낯설다." }, "조회수는 컸다. 내 피드 같지는 않다."),
    C("사진 한 장만 남기고 사적인 대화를 나눈다", { meet: who, aff: 16, fp: 3, fcap: 2000, cash: 0 }, `"다음엔 일 얘기 말고 밥 먹어요." 연락처가 생겼다.`),
  ], { who, rec: 0 });
}
function brandScene(s) {
  const pi = SYN.pi(s), cost = Math.round(1500 * pi), one = Math.round(dealPay(s) * 6);
  return EV("brand", "내 브랜드 제안", `대박 이후 메일함이 터졌다. 한 회사는 '콜라보 한정판'을, 다른 회사는 '아예 내 이름의 브랜드'를 제안했다. 브랜드는 초기 비용 ${won(cost)}이 들지만 매달 팔린다.`, [
    C(`내 브랜드를 런칭한다(−${won(cost)})`, { cost, brand: 1, cine: "in_brand", cineTitle: "내 이름의 브랜드", cineText: "팝업 첫날, 줄 끝에 낯익은 아이디들이 서 있었다." }, "로고를 정하는 데만 한 달이 걸렸다."),
    C(`한정판 콜라보만 한다(+${won(one)})`, { cash: one, cons: -3 }, "48시간 만에 품절. 통장은 웃었다."),
    C("둘 다 사양하고 컨셉에 집중한다", { cons: 6, fan: 6 }, "\"돈보다 피드\" 스토리에 하트가 쏟아졌다."),
  ], { rec: s.cash > cost * 2 ? 0 : 1 });
}
// ───────── 특이 요소 장면 ─────────
// 오프라인 팬 모임(팬심 게이지 70+). 피드의 '팬 모임 열기' 버튼이나 이벤트로 열린다. onChoose ig_ev
export function fanMeetScene(s) {
  const I = s.ins, M = F30.meet, pi = SYN.pi(s), E = meetExpect(s), say = Math.max(3, Math.round(E * M.promise));
  const bigOk = I.f >= M.big.minF;
  const ch = [
    C(`작은 카페를 빌린다(${M.small.seats}석, −${won(Math.round(M.small.cost * pi))}, 스태미너 −6)`, { hp: -6, meetup: "small" }, "그날이 왔다."),
    ...(bigOk ? [C(`대관 홀을 잡는다(${M.big.seats}석, −${won(Math.round(M.big.cost * pi))}, 티켓 ${won(Math.round(M.big.ticket * pi))}, 스태미너 −10)`, { hp: -10, meetup: "big" }, "그날이 왔다.")] : []),
    C("온라인 Q&A로 대신한다", { fan: 5, eng: 0.4, real: 2 }, "질문이 300개 달렸다. 박제될 일은 없다."),
  ];
  // 무난한 선택: 기대 인원이 좌석을 넉넉히 채우면 그 크기, 아니면 온라인
  const rec = bigOk && E >= M.big.seats * 1.05 ? 1 : E >= M.small.seats * 1.05 ? 0 : ch.length - 1;
  return EV("fanmeet", "팬 모임 열까", `"한 번 만나요!" DM이 쌓였다. '갈게요!'라고 한 사람이 대략 ${say}명. 말만 하고 안 오는 사람도 있다는데… 팬심 ${Math.round(I.fan)} · 충성 팬 ${I.loyal || 0}명.`, ch, { rec, f30: "meet" });
}
// 계정 정지·해킹. 부계정이 있으면 이사 갈 수 있다
export function banScene(s) {
  const I = s.ins, B = F30.ban, hack = (I.hackRisk || 0) > 0, sf = I.sub?.f || 0, carry = Math.round(sf + I.f * (I.fan / 100) * B.carry);
  const ch = [
    CK(`이의 신청서를 쓴다(통과하면 ${B.okM}달, 안 되면 ${B.ngM}달 정지)`, "write", B.appealDc, [`"검토 결과 정지를 해제합니다." 한 달만 버티면 된다.`, { ban: B.okM }], [`자동 답장만 돌아왔다. "결정은 번복되지 않습니다."`, { ban: B.ngM }]),
    sf >= 100 ? C(`부계정으로 이사 간다(팔로워 ${fmt(I.f)} → 약 ${fmt(carry)})`, { banSub: 1 }, `부계정 프로필에 "본계정이 막혀서 이쪽으로 왔어요"를 올렸다. 아는 아이디들이 하나둘 따라왔다.`) : C(`새 계정을 판다(팔로워 ${fmt(I.f)} → ${fmt(Math.round(I.f * B.newKeep))})`, { banNew: 1 }, "0부터 다시. 그래도 컨셉은 머릿속에 있다."),
  ];
  const rec = sf >= I.f * 0.08 ? 1 : 0;
  return EV("ban", hack ? "계정을 뺏겼다" : "계정이 정지됐다", hack ? `아침에 일어나니 비밀번호가 바뀌어 있다. 내 계정엔 코인 광고가 줄줄이 올라왔고, 신고가 쌓여 결국 정지됐다. 팔로워 ${fmt(I.f)}명이 한순간에 멈췄다.` : `"커뮤니티 가이드 위반으로 계정이 정지되었습니다." 무엇을 어겼는지는 안 알려 준다. 신고가 몰린 탓인 듯하다. 팔로워 ${fmt(I.f)}명이 한순간에 멈췄다.${sf ? ` 키워 둔 부계정 팔로워는 ${fmt(sf)}명.` : " 부계정은 없다."}`, ch, { rec, f30: "ban" });
}
// 뒷광고 적발: 과징금은 어느 선택이든 낸다
export function adCaughtScene(s) {
  const I = s.ins, A = F30.ad, pi = SYN.pi(s), L = I.hidAds || [], sum = L.reduce((a, x) => a + (x.pay || 0), 0);
  const fine = Math.round(Math.max(A.fineMin * pi, sum * A.fineK));
  return EV("adcaught", "뒷광고 적발", `"광고 표시 없는 협찬" 제보가 들어갔다. 숨긴 광고 ${L.length}건이 한꺼번에 드러나 과징금 ${won(fine)}이 나왔다. 댓글창엔 예전 "광고 아니에요" 답글 캡처가 돈다.`, [
    C(`사과문 + 협찬비 ${won(sum)} 기부`, { adFine: fine, cost: sum, ctrv: 10, fan: -4, cons: -3 }, `변명 없이 사과했다. "그래도 인정은 하네" 댓글이 하나둘 달렸다.`),
    CK(`"표시 규정을 몰랐다"고 해명한다`, "talk", 55 + Math.round((I.adHeat || 0) * 5), ["어설프지만 받아들여졌다. 다음부턴 꼭 표시하기로.", { adFine: fine, ctrv: 15, fan: -6 }], [`"몰랐다는 사람이 '광고 아님'이라고 답했어요?" 2차 캡처가 돌았다.`, { adFine: fine, ctrv: 35, fan: -12, fp: -10 }]),
    C("잠수 탄다(한 달 쉼)", { adFine: fine, ctrv: 20, fp: -6, streak0: 1, mental: 4 }, "알림을 껐다. 돌아왔을 땐 다들 조금 잊은 듯했다. 다만 '그 사람'으로 기억된다."),
  ], { rec: 0, f30: "ad" });
}

// ───────── 챌린지 장면(11-26) ─────────
// 예고(3년 차): 가볍게. 미리 구경해 두면 이사 때 조금 더 따라온다
export function pfWarnScene(s) {
  const nx = platOf((s.ins.pf?.era || 0) + 1), kid = company(s) ? "막내" : "사촌 동생"; // 퇴사한 판은 회사 막내 대신 사촌 동생이 말한다
  return EV("pf_warn", "요즘 애들은 거기 안 본대요", `${company(s) ? "회사 막내가" : "사촌 동생이"} 내 계정을 보더니 말했다. "아, 인별 하세요? 요즘 애들은 거기 잘 안 봐요. 다들 ${nx.n} 봐요." ${nx.d}. 아직은 내 피드에 사람이 많다. 그래도 한두 해 뒤는 모른다.`, [
    C("새 앱을 깔아 구경해 둔다(스태미너 −2)", { hp: -2, pfPrep: 1 }, "한 시간 넘겨 봤다. 문법이 다르다. 그래도 뭐가 먹히는지는 조금 알겠다."),
    C("아직은 여기가 대세다", {}, `"유행은 돌고 돌아요." ${jo(kid, "은", "는")} 어깨만 으쓱했다.`),
  ], { rec: 0, ch: "warn" });
}
// 12-10 이사 장면에 붙는 한 줄: 대세가 된 곳에서 잘 먹히는 것(이미 온 대세만 말한다)
export function pfLine(i) { const K = PLAT_ON() ? skinAt(i) : null; if (!K?.good?.length) return ""; return ` 거기선 ${K.good.slice(0, 2).join(", ")}${K.bad?.length ? `. 대신 ${K.bad[0]}` : ""}.`; }
// 이사(IGMV2_ON: 인별 시작 4년쯤 뒤, 그 뒤 5~6년마다 · 끄면 5년 차 끝~6년 차, 그 뒤 약 4년마다): 지금 갈아탈까, 버틸까
export function pfMoveScene(s) {
  const I = s.ins, P = I.pf, M = IG_CH.mv, nw = platOf(P.era), old = platOf(P.at), keep = Math.round(moveKeep(s) * 100), again = P.era - P.at >= 2, why = keepWhy(s);
  return EV("pf_move", `대세가 바뀌었다 · ${nw.n}`, `${again ? `내가 ${old.n}에서 버티는 사이 대세가 또 바뀌었다. 이번엔 ${nw.n}.` : `탐색 탭이 조용하다. 사람들이 ${jo(nw.n, "으로")} 옮겨 갔다.`} ${nw.d}.${pfLine(P.era)} 브랜드 담당자도 "그쪽 계정은 없으세요?"라고 묻는다. 팔로워 ${fmt(I.f)}명 가운데 지금 옮기면 ${keep}%쯤 따라온다${why === "sim" ? `(${old.n}에서 보던 영상 그대로라 거의 다 넘어온다)` : why === "last" ? "(오래 봐 온 사람들이라 거의 다 따라온다)" : D.IGMV2_ON ? "(매력이 높을수록 많이)" : "(감각과 팬심이 높을수록 많이)"}.`, [
    C(`지금 갈아탄다(팔로워 약 ${keep}%${why ? "가" : "만"} 따라옴 · 석 달은 올리기 ⚡+${M.newAp})`, { mvGo: 1 }, `프로필 맨 위에 "이사 갑니다"를 고정했다. 따라온 사람도, 인사만 남긴 사람도 있다.`),
    C(`조금 더 버틴다(노출이 해마다 ${Math.round(M.decayY * 100)}%씩 빠짐 · 늦을수록 따라오는 비율 −${mvShow().late}%p)`, { mvStay: 1 }, "여기 남은 사람들도 있다. 다만 새로 오는 사람이 눈에 띄게 줄었다."),
  ], { rec: IGMV <= 0 ? 0 : 1, ch: "move", ...(IPL.IG_PLAT_ON && IPL.cgHas(IPL.cgMove(P.era)) ? { cine: IPL.cgMove(P.era) } : {}) }); // 12-19 대세가 바뀌는 화보
}
// AI 계정 홍수(6년 차): 협찬 단가가 해마다 내려간다. '진짜 사람' 신뢰도가 방패
export function aiFloodScene(s) {
  const I = s.ins, A = IG_CH.ai;
  return EV("ai_flood", "AI 계정 홍수", `협찬 메일의 단가가 조금 낮아졌다. 담당자가 덧붙였다. "요즘은 AI로 만든 가상 계정이 반값에 해 줘서요." 사진도, 캡션도, 댓글 답도 사람이 아니다. 아직은 단가를 깎는 정도다. 앞으로 협찬 단가는 해마다 ${aiShow().perY}%쯤, 많게는 ${aiShow().max}%까지 내려간다. 얼굴과 현장이 보이는 '진짜 사람' 계정은 절반만 깎인다(지금 신뢰도 ${Math.round(I.real)}).`, [
    C("얼굴과 현장을 더 보여 주기로 한다", { real: 4 }, "찍는 손, 걸어가는 뒷모습, 가게 사장님과 나눈 말. 꾸미지 않은 것부터 올렸다."),
    C("일단 지켜본다", {}, "피드는 평소대로. 협찬함 숫자만 조금 달라졌다."),
  ], { rec: 0, ch: "ai" });
}
// 한 달에 하나: 이사 → 예고 → AI 홍수 순으로 때가 된 것을 낸다(다른 장면과 겹치면 다음 달로)
function chScene(s, r, notes) {
  const I = s.ins, P = I.pf, M = IG_CH.mv;
  if (P.next == null) P.next = SJ.backT0(s, "insta") + M.v2.first + hashStr((I.seed || 7) + ":pf") % (M.v2.firstJit + 1); /* 12-20 IGMV2_ON: 인별을 시작한 달부터 센다 */
  if (s.t >= P.next) {
    const h = hashStr(I.seed + ":pf" + (P.era + 1));
    const G = D.IGMV2_ON ? M.v2 : M; P.era++; if (P.holdT == null) P.holdT = s.t; P.next = s.t + G.gap - G.gapJit + h % (2 * G.gapJit + 1); P.warn = 1;
    if (D.IGMV2_ON) P.last = P.next >= s.t + Math.round((D.END_AGE - (s.age || 27)) * 12) ? 1 : 0; /* 12-20 다음 이사가 50세 뒤면 이번이 판 마지막 이사 */
    if (I.f < M.smallF) { P.at = P.era; P.holdT = null; P.mvT = s.t; P.mvF = null; IPL.adSkip(s); notes.push(`인별: 대세가 ${jo(platOf(P.era).n, "으로")} 바뀌었다. 계정이 아직 작아 가볍게 옮겼다`); return null; }
    log(s, `인별: 대세가 ${jo(platOf(P.era).n, "으로")} 바뀌었다`, "work");
    IPL.adStart(s, P.era); // 12-19 새 대세의 적응 과제(버티는 동안 미리 할 수 있다)
    return pfMoveScene(s);
  }
  if (!P.warn && P.era === 0 && (D.IGMV2_ON ? s.t >= P.next - M.v2.warn : s.t >= M.warnT)) { P.warn = 1; return I.f >= 100 ? pfWarnScene(s) : null; }
  if (!I.aiT && s.t >= IG_CH.ai.t0) { I.aiT = s.t; if (I.f >= 1000) return aiFloodScene(s); notes.push("인별: AI 가상 계정이 협찬을 싸게 받아 간다. 협찬 단가가 해마다 조금씩 내려간다"); }
  return null;
}
// 달 마감: 신뢰도 오르내림 · 갈아탄 뒤 고생 달 · 단속 알림 · 버티는 중 알림
function chMonth(s, notes, posted) {
  const I = s.ins, P = I.pf, R = IG_CH.real, L = IG_CH.law;
  if (realOn(s)) {
    if (!I.rmAct) { const d = posted ? R.idle : R.none, b = I.real; I.real = clamp(I.real + d, 0, 100); if (Math.floor(b / 10) !== Math.floor(I.real / 10) && I.real < 50 && s.t >= IG_CH.ai.t0) notes.push(`인별: '진짜 사람' 신뢰도 ${Math.round(I.real)}. 얼굴·현장이 안 보여 AI 계정과 구분이 안 간다는 말이 나온다`); }
    I.rmV = 0; I.rmAct = 0;
  }
  if (P.newM > 0) { P.newM--; if (!P.newM) notes.push(IPL.adRaw(s) ? `인별: 올리기 품은 원래대로 돌아왔다. 다만 ${platOf(P.at).n}의 문법이 아직 서툴다(노출 −${Math.round((1 - IPL.K.raw) * 100)}%, 적응 과제 ${IPL.adLeft(s)}개 남음)` : `인별: ${platOf(P.at).n}의 문법이 손에 익었다(올리기 품이 원래대로)`); }
  if (!I.lawT && s.t >= L.t0) { I.lawT = s.t; notes.push(`인별: 광고 표시 단속이 세졌다. 숨긴 광고가 들킬 확률 ×${L.mul}`); }
  if (holding(s)) { const m = holdM(s); if (m > 0 && m % 12 === 0) notes.push(`인별: ${platOf(P.at).n}에서 버틴 지 ${m / 12}년. 노출 −${Math.round((1 - pfReach(s)) * 100)}%, 지금 갈아타면 ${Math.round(moveKeep(s) * 100)}%가 따라온다`); }
}

// 트렌드가 바뀔 때(6~12달마다)
export const TREND_SC_ST = 2, TREND_KEEP = { cons: 5, fan: 3 }; /* 12-21: 장면이 뜨는 컨셉 단계(2 = 포화) · 한 줄로 지나갈 때 값 */
const TREND_TI = ["새 물결", "탐색 탭이 바뀌었다", "알고리즘의 계절"];
const TREND_NOTE = [ /* 12-21 재미 손질: 내 피드와 결이 다른 유행은 한 줄로 */
  (h) => `요즘 탐색 탭은 '${h}' 판이다. 내 피드와는 결이 달라 구경만 했다.`,
  (h) => `'${h}' 게시물이 추천 칸을 덮었다. 저장만 몇 개 해 두고 내 피드로 돌아왔다.`,
  (h) => `팔로워 몇 명이 '${h}' 게시물에 나를 태그했다. 웃고 넘겼다.`,
  (h) => `이번 유행은 '${h}'. 내 피드 색과는 멀어서 이번 물결은 지나 보낸다.`,
];
function trendScene(s) {
  const I = s.ins, T = I.trend, st = stageOf(I), mine = I.cc.topic === T.topic;
  const hot = `${TOPICS[T.topic].n} × ${FMTS[T.fmt].n}`;
  const rec = mine ? 0 : st.i >= 3 ? 2 : st.i >= 2 ? 1 : 0;
  return EV("trend", mine ? "물이 들어온다" : TREND_TI[(T.n || 0) % TREND_TI.length], `요즘 탐색 탭이 온통 '${hot}'이다. 내 컨셉(${ccName(I.cc)})은 지금 '${st.n}' 단계. ${mine ? "물이 들어온다. 노를 저을 때다." : "지킬까, 비틀까, 갈아탈까."}`, mine ? [
    C("내 컨셉 그대로, 더 진하게 간다", { cons: 6, fan: 3 }, "피드가 한층 단단해졌다."),
    I.cc.fmt !== T.fmt ? C(`포맷만 ${jo(FMTS[T.fmt].n, "으로")} 맞춘다`, { twist: 1, cons: -4 }, "같은 주제, 새 그릇.") : C("톤만 살짝 바꿔 새로움을 준다", { twist: 1, cons: -4 }, "같은 그릇, 새 맛."), // 12-13 대표 "릴스를 하는데 포맷을 릴스로가 뜬다": 이미 같은 포맷이면 톤 비틀기(twist 처리도 같은 포맷이면 톤을 바꾼다)
  ] : [
    C("지킨다: 내 색은 내가 정한다", { cons: 5, fan: 3 }, "뚝심 있는 계정이라는 댓글이 달렸다."),
    C(`살짝 비튼다: ${I.cc.fmt !== T.fmt ? `포맷을 ${jo(FMTS[T.fmt].n, "으로")}` : "톤을 바꿔"}`, { twist: 1, cons: -8, fp: -3 }, "익숙한데 새롭다는 반응."),
    C(`갈아탄다: 주제를 ${jo(TOPICS[T.topic].n, "으로")}`, { switch: 1, fp: -18, fan: -8 }, "팔로워 일부가 떠났다. 대신 새 물결 위에 섰다."),
  ], { rec });
}

// 위기 6종 + 대박 + 인별 전용 이벤트
function evList(s, r) {
  const I = s.ins, f = I.f, pi = SYN.pi(s), u = Math.round(dealPay(s));
  const st = stageOf(I), cc = I.cc, hotK = Object.keys(HOTS).find((k) => HOTS[k].tp.includes(cc.topic)) || "roof";
  const celeb = Object.keys(CELEBS).find((id) => CHAR[id] && f >= CELEBS[id].minF && (!CELEBS[id].tp.length || CELEBS[id].tp.includes(cc.topic)) && s.t - (I.met[id] ?? -99) >= 10 && !(I.dm || []).some((d) => d.who === id && !d.done));
  const accM = s.sx?.insta?.months || 0, oldTx = accM >= 36 ? "3년 전 올린 글" : accM >= 12 ? `${Math.floor(accM / 12)}년 전 올린 글` : "계정을 막 열었을 때 올린 글"; // 계정 나이에 맞춘다
  const spot = { food: "카페", daily: "카페", fit: "헬스장", space: "쇼룸", travel: "게스트하우스 라운지", pet: "애견 카페", fashion: "편집숍", career: "스터디카페" }[cc.topic] || "카페";
  const L = [
    // ── 위기 ──
    { id: "cv_old", w: 0.4 + I.ctrv / 25, ok: () => f >= 1500 && I.ctrv >= 15, mk: () => EV("cv_old", "박제된 옛 게시물", `${oldTx} 캡처가 돌기 시작했다. 지금 컨셉과 정반대인 말. 논란 게이지 ${Math.round(I.ctrv)}. 댓글창이 빠르게 차오른다.`, [
      CK("사과문을 직접 쓴다", "write", 40 + Math.round(I.ctrv / 4), ["담백한 사과가 통했다. \"사람이 변할 수도 있지.\"", { ctrv: -20, fan: -2 }], ["변명처럼 읽혔다. 2차 캡처가 돌았다.", { ctrv: -6, fan: -6, fp: -4 }]),
      C("침묵하고 업로드를 이어 간다", { ctrv: -6, fp: -3, cons: 2 }, "한 달 지나자 조용해졌다. 몇몇은 떠났다."),
      CK("조목조목 반박한다", "talk", 55, ["논리에 팬들이 고개를 끄덕였다.", { ctrv: -10, fan: 6 }], ["싸움이 커졌다. 반박문까지 박제됐다.", { ctrv: 20, fp: -8, fan: -4 }]),
    ], { rec: (s.st.write || 0) >= 40 ? 0 : 1 }) },
    { id: "cv_copy", w: 0.8, ok: () => f >= 3000 && I.cons >= 60, mk: () => EV("cv_copy", "카피 계정", `내 피드를 그대로 베낀 계정이 나타났다. 톤, 구도, 캡션 말투까지. 그런데 그쪽이 더 빨리 큰다.`, [
      C("한 단계 더 진한 내 컨셉으로 차별화한다", { cons: 8, fan: 3, ap: -2 }, "따라 할 수 없는 디테일을 더했다. 다음 달 행동력이 조금 빠듯하다."),
      CK("콜라보를 제안해 끌어안는다", "talk", 45, ["\"원조 등판\" 콜라보가 화제가 됐다.", { fp: 8, fcap: 5000, fan: 3 }], ["읽씹당했다. 그쪽 팬들이 나를 '시샘한다'고 했다.", { ctrv: 6, fp: -2 }]),
      C("신고하고 기다린다", { ctrv: 2, fan: 1 }, "몇 주 뒤 계정이 비공개로 바뀌었다."),
    ], { rec: 0 }) },
    { id: "cv_algo", w: 0.6, ok: () => f >= 800 && !(I.algoHit && I.algoHit.until > s.t), mk: () => EV("cv_algo", "노출 축소 공지", `플랫폼이 '${FMTS[cc.fmt].n}' 노출을 줄인다고 발표했다. 반년쯤 내 게시물 도달이 반토막 날 수 있다.`, [
      C(`포맷을 ${jo(FMTS[cc.fmt === "reels" ? "photo" : "reels"].n, "으로")} 바꾼다`, { fmtTo: cc.fmt === "reels" ? "photo" : "reels", cons: -10 }, "새 포맷이 낯설다. 그래도 도달은 지켰다."),
      C("버틴다: 내 팬은 포맷이 아니라 나를 본다", { algo: 1, fan: 4 }, "도달은 줄었지만 남은 사람들은 더 끈끈해졌다."),
    ], { rec: I.fan >= 60 ? 1 : 0 }) },
    { id: "cv_tired", w: 5, force: () => I.tired >= 16, ok: () => I.tired >= 16, mk: () => EV("cv_tired", "나는 누구인가", `${(PLANS[I.plan] || PLANS[3]).n} 약속을 ${I.streak}달째 지키는 중. 새벽 2시, 캡션을 쓰다 멈췄다. 컨셉 속 나와 진짜 나 사이가 너무 멀다.`, [
      C("한 달 쉰다(연속 기록은 끊긴다)", { plan: 2, streak0: 1, tired: 0, fan: -2, mental: 15 }, "휴대폰을 서랍에 넣었다. 잠을 잤다."),
      C("약속을 한 단계 낮춘다", { plan: I.plan === 5 ? 3 : 2, streakHalf: 1, tired: -10, mental: 6 }, "주 2~3회면 숨이 쉬어진다."),
      C("버틴다", { tired: -4, mental: -8 }, "또 캡션을 썼다. 거울 속 얼굴이 낯설다."),
    ], { rec: s.mental < 45 ? 0 : 1 }) },
    // 11-23: '팀장이 내 릴스를 봤다'(cv_boss)는 뺐다. 회사에 들키는 장면은 engine/caught.js 가 투잡별로 맡는다. 그 자리에 인별만의 골치를 넣었다
    { id: "cv_rude", w: 0.8, ok: () => f >= 2000, mk: () => EV("cv_rude", "촬영 민폐 논란", `동네 커뮤니티에 사진이 올라왔다. ${spot} 통로에 삼각대를 펴고 조명까지 켠 내 뒷모습. 제목은 "요즘 인별 하는 사람들 왜 이래요". 댓글이 80개를 넘었다.`, [
      C("찾아가 사과하고, 앞으로 촬영은 허락받고 한다고 올린다(스태미너 −3)", { hp: -3, ctrv: -8, fan: 3, real: 2 }, "사장님이 사과 글에 직접 댓글을 달았다. \"다음엔 한가한 시간에 오세요.\""),
      CK("다른 손님은 안 찍혔다고 해명한다", "talk", 50, ["원본 영상을 올리자 분위기가 돌아섰다.", { ctrv: -4, fan: 2 }], ["\"통로 막은 건 맞잖아요.\" 해명 글까지 캡처돼 퍼졌다.", { ctrv: 15, fp: -5, fan: -4 }]),
      C("글이 묻히길 기다린다", { ctrv: 8, fp: -2 }, `글은 일주일 만에 묻혔다. 그 ${spot}에는 다시 못 간다.`),
    ], { rec: 0 }) },
    // ── 인별 전용 ──
    { id: "hot", w: 1.4, ok: () => f >= 300, mk: () => { const k = r.pick(Object.keys(HOTS).filter((x) => HOTS[x].tp.includes(cc.topic)).concat([hotK])); const H = HOTS[k], fitH = H.tp.includes(cc.topic), cost = Math.round(H.cost * pi); const meet = celeb && r.chance(0.35) ? celeb : null;
      return EV("hot", `핫플 오픈 · ${H.n}`, `${jo(H.n, "이", "가")} 요즘 난리다. 오픈 시간 전부터 줄이 섰다고 한다. ${fitH ? "내 컨셉이랑 딱 맞는 곳." : "내 컨셉이랑은 조금 결이 다르다."}`, [
        C(`촬영하러 간다(−${won(cost)}, 스태미너 −4)`, { cost, hp: -4, fp: fitH ? 6 : 3, fcap: 3500, fadd: 80, cons: fitH ? 3 : -3, real: 5, cine: H.cine, cineTitle: H.n, cineText: fitH ? "줄 서서 찍은 한 장이 오늘의 저장 1위가 됐다." : "예쁜 곳이었다. 내 피드에선 조금 튀었다.", ...(meet ? { meet, aff: 8 } : {}), ...(rpgOn(s) && RPG.HOT_SPOT[k] ? { rare: RPG.HOT_SPOT[k] } : {}) }, meet ? `줄 앞쪽에 ${jo(CHAR[meet].name, "이", "가")} 있었다. 눈이 마주쳐 인사를 나눴다.` : "사람에 치였지만 사진은 건졌다."),
        C("사람 빠지면 평일에 간다", { cons: 1 }, "한 주 늦게 갔다. 조용해서 좋았다."),
      ], { rec: 0, hot: k }); } },
    { id: "celeb", w: 1.2, ok: () => !!celeb, mk: () => { addDm(s, r, "celeb", { who: celeb, tx: CELEB_TX[celeb] }); return null; } },
    { id: "shoot", w: 0.7, ok: () => f >= 3000 && CHAR.s004 && s.t - (I.met.s004 ?? -99) >= 12 && ["fashion", "space", "travel", "daily", "pet", "food"].includes(cc.topic), mk: () => EV("shoot", "화보 촬영 제안", `화보 사진가 ${CHAR.s004.name}에게서 연락이 왔다. "피드 톤 그대로, 한 컷만 같이 만들어 봐요."`, [
      C("스튜디오에 간다(스태미너 −5)", { hp: -5, meet: "s004", aff: 10, fp: 7, fcap: 5000, fadd: 150, cons: 5, real: 5, cine: "in_shoot", cineTitle: "화보 한 컷", cineText: "셔터 소리 사이로 내 컨셉이 처음으로 '작품'이 됐다." }, "조명 아래 세 시간. 한 컷이 나왔다."),
      C("일정이 안 맞아 사양한다", { meet: "s004", aff: 2 }, "\"다음에 꼭 해요.\""),
    ], { who: "s004", rec: 0 }) },
    { id: "give", w: 0.8, ok: () => f >= 2000, mk: () => { const cost = Math.round(15 * pi); return EV("give", "팔로워 이벤트를 열까", `"팔로우 + 댓글 + 친구 태그" 선물 이벤트. 숫자는 확 늘겠지만, 선물만 받고 떠나는 사람도 많다.`, [
      C(`연다(−${won(cost)})`, { cost, fp: 6, fcap: 4000, fadd: 100, eng: -0.8, cons: -2 }, "팔로워는 늘었다. 참여율은 조금 묽어졌다."),
      C("기존 팬에게 손편지 추첨으로 대신한다", { cost: Math.round(cost / 3), fan: 6, eng: 0.5, real: 3 }, "\"이 계정은 진짜 사람이 하는구나.\""),
      C("안 한다", {}, "평소처럼 올렸다."),
    ], { rec: 1 }); } },
    { id: "chal", w: 1, ok: () => f >= 500 && !rpgOn(s) /* 12-15 묶음 3: 켜면 밈 붐의 첫 장면(memeScene)이 대신 */, mk: () => EV("chal", "챌린지 유행", `요즘 다들 같은 음악에 같은 동작을 올린다. 참여하면 노출은 좋겠지만 내 컨셉과는 상관없다.`, [
      C("그대로 따라 한다", { fp: 3, fcap: 2500, cons: -6 }, "평범하게 묻혔다."),
      CK("내 컨셉으로 비틀어 올린다", "sense", 45, ["\"이걸 이렇게 바꾸네\" 탐색 탭에 걸렸다.", { fp: 8, fcap: 6000, fadd: 120, cons: 3 }], ["어정쩡했다. 둘 다 아닌 게시물.", { cons: -3 }]),
      C("패스한다", { cons: 2 }, "유행은 2주 만에 지나갔다."),
    ], { rec: (s.st.sense || 0) >= 40 ? 1 : 2 }) },
    { id: "bigad", w: 0.7, ok: () => f >= 5000, mk: () => { const pay = Math.round(u * 3.5); return EV("bigad", "큰 협찬, 그런데", `단가가 평소의 세 배가 넘는 협찬(${won(pay)}). 문제는 제품이 내 컨셉과 정반대라는 것.`, [
      C(`받는다(+${won(pay)})`, { cash: pay, cons: -20, ctrv: 8, fan: -5 }, "돈은 들어왔다. '광고충' 댓글이 고정 1위가 됐다."),
      C("거절하고 이유를 스토리에 쓴다", { fan: 6, cons: 4 }, "\"이래서 믿고 본다\"는 DM이 왔다."),
    ], { rec: I.cons >= 70 ? 1 : 0 }); } },
    { id: "fanmeet", w: 0.8, ok: () => !canMeet(s), mk: () => fanMeetScene(s) },
    { id: "ban", w: F30.ban.w + (I.hackRisk || 0) * F30.ban.hackW + (I.ctrv >= 50 ? F30.ban.ctrvW : 0), ok: () => f >= F30.ban.minF && !I.ban, mk: () => banScene(s) },
    { id: "hack", w: 2, ok: () => (I.scamClick || 0) > 0, mk: () => { I.scamClick = 0; return EV("hack", "로그인 알림", "모르는 기기에서 로그인했다는 알림. 예전에 눌렀던 그 링크 때문인 것 같다.", [
      C("2단계 인증을 켜고 비밀번호를 다 바꾼다", { cons: -1 }, "한 시간 걸렸다. 마음이 놓였다."),
      C("귀찮아서 넘긴다", { fp: -10, ctrv: 5, hackRisk: 1 }, "다음 날 내 계정에 코인 광고가 올라갔다. 그 기기는 아직 로그인돼 있다."),
    ], { rec: 0 }); } },
    { id: "aicap", w: 0.6, ok: () => f >= 1500, mk: () => EV("aicap", "\"AI가 쓴 캡션 같아요\"", "요즘 캡션을 도구로 빨리 뽑았더니 댓글이 달렸다. \"말투가 사람 같지 않음.\"", [
      C("다시 직접 쓴다(스태미너 −3)", { hp: -3, cons: 3, fan: 2, real: 3 }, "느리지만 내 말투가 돌아왔다."),
      C("도구는 쓰되 마지막 문장은 내가 쓴다", { cons: 1 }, "티가 덜 났다."),
      C("신경 안 쓴다", { ctrv: 4, eng: -0.4, real: -5 }, "\"이 계정 영혼 없음\" 캡처가 돌았다."),
    ], { rec: 1 }) },
    { id: "dry", w: IG_RPG_ON && I.rpg ? dryW(I.rpg) : 0.8, ok: () => I.posts + I.reels >= 12 && st.i >= 1, mk: () => EV("dry", "소재가 바닥났다", "올릴 게 없다. 같은 구도, 같은 메뉴, 같은 하늘. 메모장의 아이디어 목록이 비었다.", [
      CK("취미·다른 투잡에서 소재를 찾는다", "sense", 40 - (topicFit(s) ? 15 : 0), ["새 시리즈를 찾았다. '이 사람은 소재가 끝이 없네.'", { cons: 4, fan: 2 }], ["억지로 짜낸 티가 났다.", { cons: -3 }]),
      C("살짝 벗어난 글로 숨을 돌린다", { cons: -5 }, "가볍게 올렸다. 마음도 가벼워졌다."),
    ], { rec: 0 }) },
    { id: "mutual", w: 0.8, ok: () => f >= 1000 && f < 50000, mk: () => EV("mutual", "비슷한 계정의 콜라보 제안", "결이 비슷한 계정에서 '서로 소개하기' 콜라보를 제안했다.", [
      C("같이 한다", { fp: 5, fcap: 2500, fadd: 60, cons: -1 }, "서로의 팬이 조금씩 섞였다."),
      C("컨셉이 흐려질까 봐 거절한다", { cons: 2 }, "혼자 가는 길."),
    ], { rec: 0 }) },
  ];
  return L;
}
// 대박: 시대의 컨셉(드물다). 일관성 80+ · 주제가 트렌드 · '성장' 단계
const eraBrk = (big, ev) => { if (big && ev.choices?.[0]) ev.choices[0].eff = { ...(ev.choices[0].eff || {}), brk: ["mkt", "sense"], stat: { charm: 2 } }; return ev; }; // v4.28 시대의 컨셉 = 돌파 계기
function eraJackpot(s, r) {
  const I = s.ins, T = I.trend; if (!T || !I.cc) return null;
  if (!(I.cons >= 80 - tx(s, "era") && I.cc.topic === T.topic && stageOf(I).i === 1 && I.f >= 2000 && s.t - I.eraT >= 36)) return null;
  if (!r.chance(0.08 * (I.cc.fmt === T.fmt ? 1.5 : 1))) return null;
  I.eraT = s.t; const big = r.chance(0.65);
  const g = big ? Math.round(Math.min(45000, 3000 + I.f * 0.6 * sat(I.f, kxOf(s)))) : Math.round(Math.min(9000, 800 + I.f * 0.25 * sat(I.f, kxOf(s))));
  const celeb = big ? "s001" : null;
  return eraBrk(big, EV("era", big ? "시대의 컨셉" : "반짝 유행", big ? `알고리즘과 시대가 동시에 내 피드를 가리켰다. '${ccName(I.cc)}'. 하루 만에 팔로워가 ${fmt(g)}명 늘었다. 톱 인플루언서 ${jo(CHAR[celeb]?.name || "누군가", "이", "가")} 내 게시물을 공유했다.` : `내 게시물이 한 주 동안 여기저기 퍼졌다. 팔로워 +${fmt(g)}. 그런데 다들 '그 게시물'만 기억한다.`, [
    C(big ? "이 순간을 즐긴다" : "흐름을 타 본다", { fadd: g, fp: 0.01, fcap: g, fan: big ? 8 : 2, cine: "in_era", cineTitle: big ? "시대의 컨셉" : "반짝 유행", cineText: big ? "알림 숫자가 멈추지 않았다. 내가 만든 컨셉이 시대의 언어가 됐다." : "모두가 그 한 장을 이야기했다. 나는 다음 장이 걱정됐다.", ...(celeb ? { meet: celeb, aff: 8 } : {}), ...(big ? {} : { fade: 3 }) }, big ? "협찬 메일 제목에 '브랜드 런칭'이라는 말이 처음 등장했다." : "한 달 뒤, 숫자는 조금씩 빠지기 시작했다."),
  ], { rec: 0, big, cine0: 1 }));
}
function pickEvent(s, r, scenes) {
  const I = s.ins; if (!I.cc) return null;
  if (scenes.some((sc) => sc && sc.kind === "event")) return null;
  const L = evList(s, r).filter((e) => { try { return e.ok(); } catch (x) { return false; } });
  const forced = L.find((e) => e.force && e.force());
  if (!forced && (s.t - I.ev.t < 2 || !r.chance(0.3))) return null;
  const fresh = L.filter((e) => s.t - (I.ev.seen[e.id] ?? -99) >= 10);
  const e = forced || (fresh.length ? r.weighted(fresh.map((x) => [x, x.w])) : null); if (!e) return null;
  I.ev.seen[e.id] = s.t; I.ev.t = s.t;
  const sc = e.mk(); return sc;
}

// ───────── 한 달 ─────────
export function month(s, r, notes, scenes = []) {
  const I = ens(s); if (!I.cc) return 0;
  ensureKx(s, r); const before = I.f;
  // 0) 계정 정지 중: 올리기·댓글·협찬이 멈춘다. 팔로워는 얼어 있고 팬심만 식는다(부계정을 키웠으면 거기서 근황을 올려 덜 식는다)
  UND.fxNote(s, "insta", I, notes, UND_NOTE); // 11-28 이해도 문턱을 넘은 달에 한 줄(스위치가 꺼져 있으면 아무 일도 안 한다)
  if (banned(s)) return banMonth(s, r, notes);
  if (I.ban && !(I.ban.left > 0)) { I.ban = null; notes.push("인별: 계정이 복구됐다! 다시 올릴 수 있어요"); }
  if (I.angry > 0) I.angry--;
  gongAfter(s, r, notes, scenes); // 12-13 지난 공구의 품질이 드러난다
  { const ub = upBoomScene(s, r); if (ub) scenes.push(ub); } // 12-13 바로 올리기 떡상 다음 달
  // 1) 업로드 약속
  const n = upsThisMonth(s), need = needOf(s), P = PLANS[I.plan] || PLANS[3];
  const grace = IG_RPG_ON && I.rpg ? rpgGrace(s, I.rpg) : false; // 12-14 분야 RPG: 첫 게시물 전 · 문이 열린 달은 약속을 따지지 않는다
  if (n >= need) { I.streak++; I.bestStreak = Math.max(I.bestStreak || 0, I.streak); I.miss = 0; if (P.mental) s.mental = clamp(s.mental + P.mental, 0, 100); I.tired += P.tire; }
  else if (grace) { /* 준비 중: 연속 기록·노출은 그대로 */ }
  else if (n === 0) { if (I.f > 200 || I.streak >= 2) notes.push("인별: 한 달을 쉬었다. 알고리즘의 신이 노하셨다(두 달간 노출 반토막)"); I.angry = 2; I.streak = 0; I.miss = 0; I.tired = Math.max(0, I.tired - 4); I.cons = clamp(I.cons - 3, 0, 100); }
  else { const sk = tx(s, "streak"); notes.push(`인별: 약속(${P.n}) 못 지킴 ${n}/${need} · 연속 기록 ${sk ? "절반" : "끊김"}`); I.streak = sk ? Math.floor(I.streak / 2) : 0; I.miss = 1; /* 12-15 묶음 5: 꾸준함 근육 */ I.tired = Math.max(0, I.tired - 1); }
  // 2) 팔로워 자연 변화(큰 계정일수록 이탈도 크다)
  const posted = I.postT === s.t;
  const AIc = IG_CH.ai, churnK = s.t >= AIc.t0 ? AIc.churnLo - (AIc.churnLo - AIc.churnHi) * clamp(I.real, 0, 100) / 100 : 1; // AI 홍수 뒤: 신뢰도가 높으면 덜 떠난다(50 = 그대로)
  I.f = Math.round(I.f * (posted ? 1 - (0.005 + 0.01 * I.f / (I.f + 60000)) * churnK : 0.97));
  if (I.fade > 0) { I.fade--; fLoss(s, 4); }
  if (!posted && before > 300) notes.push(`인별: 이번 달 게시물이 없어 팔로워 −${fmt(before - I.f)}`);
  // 3) 컨셉 수명·팬심·논란
  if (!grace || RPG.gateDone(I.rpg)) I.ccAge++; // 12-14 첫 게시물 전에는 컨셉 수명이 흐르지 않는다
  I.fan = clamp(I.fan + (I.cons >= 70 ? 1 : I.cons < 35 ? -2 : 0) + (posted ? 0 : -2) + (50 - I.fan) * 0.1 * (I.fan > 50 ? 1 - tx(s, "fanHold") : 1), 0, 100); // 팬심은 50 쪽으로 돌아온다(묶음 5: 팬 이름 붙이기·라이브 Q&A 는 높을 때 덜 식는다)
  I.ctrv = clamp(I.ctrv * 0.85 - 1, 0, 100);
  chMonth(s, notes, posted); // 챌린지(11-26)
  // 4) 댓글함: 안 열면 쌓인다
  if (I.inbox && I.inbox.t === s.t && !I.inbox.done) { I.pile = Math.min(4, (I.pile || 0) + 1); I.fan = clamp(I.fan - 2, 0, 100); notes.push(`인별: 댓글 ${I.inbox.total}개가 답 없이 쌓였다(참여율 −)`); }
  I.inbox = I.f >= 30 ? makeInbox(s, r, s.t + 1) : null;
  // 5) 참여율: 팬심이 높을수록, 쌓인 댓글이 많을수록
  const engBase = 0.035 + I.fan * 0.0006 - (I.pile || 0) * 0.004 + Math.min(0.006, (I.loyal || 0) * F30.meet.loyalEng); // 충성 팬(팬 모임)은 참여율을 받친다
  I.eng = clamp(I.eng + (engBase * mod(s, "instaSave", 1) * (1 + tx(s, "eng")) - I.eng) * 0.12, 0.02, 0.16); // 12-09 instaSave(감각파 카드 · 특전 저장되는 계정)는 전엔 안 읽혔다
  // 6) 협찬 제안·DM
  syncOffers(s, r);
  if (I.f >= 1000) { const lam = Math.min(2.5, I.f / 7000 * (I.eng / 0.06) * clamp(0.3 + I.cons / 80, 0.4, 1.3) * (s.era.winter ? 0.6 : 1) * pfReach(s) * (1 + tx(s, "offer"))); /* 컨셉이 흐린 계정엔 브랜드가 덜 온다. 대세를 떠난 곳엔 브랜드도 덜 온다 */ const k = r.poisson(lam); let a = 0; for (let i = 0; i < k; i++) if (addOffer(s, r)) a++; if (a) notes.push(`인별 협찬 제안 ${a}건(협찬함 ${I.offers.length})`); }
  I.dm = (I.dm || []).filter((d) => !d.done ? s.t - d.t <= 3 : s.t - d.t <= 1);
  if (I.f >= 300 && r.chance(0.35)) addDm(s, r, "fan");
  if (I.f >= 1500 && r.chance(0.22)) addDm(s, r, "scam");
  if (I.f >= 800 && r.chance(0.18)) addDm(s, r, "deal");
  if (I.dealsDone >= 1 && I.offers.length && r.chance(0.12)) addDm(s, r, "revise");
  // 뒷광고 제안: 협찬함에 있는(아직 안 물어본) 건 하나에 대해 '광고 표시 빼 주세요'
  if (I.f >= F30.ad.askF && r.chance(F30.ad.askP)) { const o = (I.offers || []).find((x) => !x.hid && !x.asked && x.cat !== "any_bad"); if (o) addDm(s, r, "hidead", { oid: o.id }); }
  // 부계정: 켜 두면 본계정의 share 까지 천천히 따라 큰다. 대신 매달 멘탈·피로
  subMonth(s, notes);
  // 숨긴 광고: 들킬까?
  const caught = adCheck(s, r);
  // 7) 내 브랜드: 매달 팔린다(팬심·참여율)
  if (I.brand) { const rev = Math.round(Math.sqrt(I.f) * 0.55 * (I.eng / 0.06) * clamp(I.fan / 60, 0.5, 1.5) * SYN.pi(s) * r.range(0.7, 1.3) * (1 + tx(s, "brand"))); s.cash += rev; addMoney(s, "inc", "인별 수익", rev); I.monthRev += rev; }
  { const ff = tx(s, "fixFee"); if (ff && I.f >= 1000 && I.postT === s.t) { const v = Math.round(dealPay(s) * ff); s.cash += v; addMoney(s, "inc", "인별 수익", v); I.monthRev += v; } } // 12-15 묶음 5: 장기 앰배서더(올린 달만)
  // 8) 트렌드: 6~12달마다 바뀐다
  let mine = caught ? adCaughtScene(s) : null; if (mine) { I.ev.t = s.t; I.adPend = 2; }
  if (!mine && !scenes.some((x) => x?.kind === "event")) { mine = chScene(s, r, notes); if (mine) I.ev.t = s.t; } // 챌린지: 예고·이사·AI 홍수
  if (!I.trend) I.trend = { topic: r.pick(Object.keys(TOPICS)), fmt: r.pick(Object.keys(FMTS)), next: s.t + r.int(6, 12), n: 0 };
  else if (!mine && s.t >= I.trend.next && !scenes.some((x) => x?.kind === "event")) {
    const T = I.trend; let tp = r.pick(Object.keys(TOPICS).filter((k) => k !== T.topic)); if (r.chance(0.25)) tp = I.cc.topic; // 가끔 내 주제에 물이 들어온다
    I.trend = { topic: tp, fmt: r.pick(Object.keys(FMTS).filter((k) => k !== T.fmt)), next: s.t + r.int(6, 12), n: (T.n || 0) + 1 };
    const N = I.trend; /* 12-21 재미 손질(판당 26번 → 20번): 유행이 내 주제나 포맷에 닿을 때 · 처음 바뀔 때 · 내 컨셉이 포화·식상일 때만 장면(고를 게 있을 때) */
    if (N.topic === I.cc.topic || N.fmt === I.cc.fmt || N.n <= 1 || stageOf(I).i >= TREND_SC_ST) { mine = trendScene(s); I.ev.t = s.t; }
    else { I.ev.t = s.t; const k = TREND_KEEP; I.cons = clamp(I.cons + k.cons, 0, 100); I.fan = clamp(I.fan + k.fan, 0, 100); /* 컨셉이 아직 싱싱할 땐 '지킨다'와 같은 값으로 한 줄(장면에서도 지키는 게 맞는 때) */
      notes.push(`인별: ${TREND_NOTE[N.n % TREND_NOTE.length](`${TOPICS[N.topic].n} × ${FMTS[N.fmt].n}`)} 일관성 +${k.cons} · 팬심 +${k.fan}`); } /* 사건 간격은 장면이 떴을 때와 같게 */
  }
  // 9) 대박·위기·이벤트(한 달에 장면 하나)
  if (!mine) mine = eraJackpot(s, r);
  if (!mine && !scenes.some((x) => x?.kind === "event")) { try { mine = CREW.month(s, r, crewH(s)); if (mine) I.ev.t = s.t; } catch (e) { console.warn("[인플루언서]", e); } }
  if (!mine) mine = pickEvent(s, r, scenes);
  if (mine) scenes.push(mine);
  if (IG_RPG_ON && I.rpg) rpgMeme(s, notes, scenes); // 12-15 분야 RPG 묶음 3: 유행 경쟁 몰림 · 밈 붐 · 붐 소문(분야 Lv5)
  if (IG_RPG_ON && I.rpg) rpgTick(s, notes, scenes); // 12-14 분야 RPG 묶음 2: 취미·투잡 연결 Lv2 · Lv4 인사이트 · 벽 장면 · Lv10 강의·심사
  // 10) 기록
  if (SYN.on(s, "face") && !pfFx(s).noEye) applyEff(s, { eye: 1.5 }); // 12-10 소곤: 얼굴 공개여도 회사 눈치 없음
  const lv = lvOf(I.f); if (lv > I.lv) { notes.push(`인별 ${D.INSTA_LV[lv - 1].n} 계정 달성!`); log(s, `인별 팔로워 ${fmt(I.f)}명, ${D.INSTA_LV[lv - 1].n} 계정`, "work"); }
  I.lv = Math.max(I.lv, lv); I.peak = Math.max(I.peak || 0, I.f);
  I.hist.push(I.f); if (I.hist.length > 36) I.hist.shift();
  const M = I.mo && I.mo.t === s.t ? I.mo : { n: 0, g: 0, sv: 0, sh: 0, best: null };
  I.rh.push({ t: s.t, f: I.f, n: M.n, g: M.g, sv: M.sv, sh: M.sh, best: M.best, cons: Math.round(I.cons) }); if (I.rh.length > 24) I.rh.shift();
  const rev = I.monthRev; I.monthRev = 0; return rev;
}
function subMonth(s, notes) {
  const I = s.ins, U = F30.sub; if (!I.sub?.on) return;
  const target = I.f * U.share; I.sub.f = Math.round(I.sub.f + Math.max(U.base, (target - I.sub.f) * U.rate));
  { const sm = tx(s, "subM"); s.mental = clamp(s.mental + (sm ? Math.min(0, U.mental + sm) : U.mental), 0, 100); } I.tired += U.tired; // 12-15 묶음 5: 부캐 운영
}
// 들키면 true. 한 번 들키면 숨긴 광고가 한꺼번에 드러난다(장면은 다른 장면과 겹쳐도 다음 달로 미뤄 꼭 띄운다)
function adCheck(s, r) {
  const I = s.ins, A = F30.ad;
  I.hidAds = (I.hidAds || []).filter((x) => s.t - x.t <= A.life);
  if (!I.hidAds.length) { I.adHeat = 0; I.adPend = 0; return false; }
  if (I.adPend === 1) return true;
  if (I.adPend === 2) return false; // 장면이 이미 나갔다(고르면 비워진다)
  let q = 1; for (const x of I.hidAds) q *= 1 - Math.min(0.9, x.p * (s.t >= IG_CH.law.t0 ? IG_CH.law.mul : 1) * (1 + I.f / A.fBig) * (1 + (I.adHeat || 0) * A.heat)); // 11-26: 4년 차부터 단속 강화
  if (r.chance(1 - q)) { I.adPend = 1; return true; }
  return false;
}
function banMonth(s, r, notes) {
  const I = s.ins, B = F30.ban; I.ban.left--;
  const subOn = I.sub?.on && I.sub.f > 0;
  I.fan = clamp(I.fan + (subOn ? Math.round(B.fanPerM / 3) : B.fanPerM), 0, 100); I.streak = 0; I.inbox = null; I.angry = 0; I.miss = 0;
  if (realOn(s)) { I.real = clamp(I.real + IG_CH.real.ban, 0, 100); I.rmV = 0; I.rmAct = 0; }
  if (I.sub?.on) subMonth(s, notes);
  notes.push(I.ban.left > 0 ? `인별: 계정 정지 중(${I.ban.left}달 남음)${subOn ? " · 부계정에서 근황을 올려 팬심이 덜 식었다" : " · 팬심이 식는다"}` : "인별: 계정이 복구됐다! 이번 달부터 다시 올릴 수 있어요");
  if (I.ban.left <= 0) I.ban = null;
  if (I.brand) { const rev = Math.round(Math.sqrt(I.f) * 0.55 * (I.eng / 0.06) * clamp(I.fan / 60, 0.5, 1.5) * SYN.pi(s) * r.range(0.5, 1.0)); s.cash += rev; addMoney(s, "inc", "인별 수익", rev); I.monthRev += rev; }
  I.hist.push(I.f); if (I.hist.length > 36) I.hist.shift();
  I.rh.push({ t: s.t, f: I.f, n: 0, g: 0, sv: 0, sh: 0, best: null, cons: Math.round(I.cons) }); if (I.rh.length > 24) I.rh.shift();
  const rev = I.monthRev; I.monthRev = 0; return rev;
}
// 부계정 켜기·끄기(앱 피드의 '부계정' 버튼)
export function setSub(s, on) {
  const I = ens(s); if (I.f < F30.sub.minF && on) return { ok: false, msg: `팔로워 ${fmt(F30.sub.minF)}부터 부계정을 키울 수 있어요` };
  I.sub.on = !!on; return { ok: true, msg: on ? `부계정 키우기 시작: 매달 멘탈 ${F30.sub.mental}, 본계정의 ${Math.round(F30.sub.share * 100)}%까지 천천히 따라 커요` : "부계정은 그대로 두고 더 키우지 않아요" };
}
export function todos(s) {
  const I = ens(s), t = [];
  if (!I.cc) t.push({ lv: 1, text: "인별 컨셉 정하기(앱 열기)", go: "insta" });
  else {
    const n = upsThisMonth(s), need = needOf(s);
    if (banned(s)) { t.push({ lv: 0, text: `인별 계정 정지 중(${I.ban.left}달)`, go: "insta" }); return t; }
    if (IG_RPG_ON && I.rpg && !RPG.gateDone(I.rpg)) t.push({ lv: 1, text: `인별 첫 게시물 준비: 촬영 ${I.rpg.n || 0}/${RPG.IG_RPG.gate}`, go: "insta" }); // 12-14 분야 RPG
    else if (n < need) t.push({ lv: n === 0 && I.f > 300 ? 2 : 1, text: `인별 약속 ${n}/${need}(${PLANS[I.plan].n})`, go: "insta" });
    if (I.inbox && I.inbox.t === s.t && !I.inbox.done) t.push({ lv: 1, text: `인별 댓글함 ${I.inbox.total}개`, go: "insta" });
    if ((I.dm || []).some((d) => !d.done)) t.push({ lv: 0, text: `인별 DM ${(I.dm || []).filter((d) => !d.done).length}개`, go: "insta" });
    if (I.offers?.length) t.push({ lv: 0, text: `인별 협찬함 ${I.offers.length}건`, go: "insta" });
    if (holding(s)) t.push({ lv: holdM(s) >= 12 ? 1 : 0, text: `인별 대세 이사: 버티는 중(노출 −${Math.round((1 - pfReach(s)) * 100)}%)`, go: "insta" });
    if (s.t >= IG_CH.ai.t0 && I.real < 40) t.push({ lv: 0, text: `인별 '진짜 사람' 신뢰도 ${Math.round(I.real)}(${rpgOn(s) ? "촬영" : "현장 촬영"}·팬 모임)`, go: "insta" });
  }
  return t;
}

// ───────── 12-14 분야 RPG 묶음 1(IG_RPG_ON): 촬영 장소 · 조각 → 콘텐츠 카드 · 노트 6칸 · 첫 게시물 문(촬영 3번) · 현장 촬영 합침 ─────────
// 흐름: 컨셉을 정하면 촬영(⚡1, 달 2번)으로 장소를 고른다 → 조각 1~2개(분야 + 꼬리표)가 그때 포맷과 묶여 카드(★1~3)가 된다 → 노트 6칸.
//   촬영 3번이면 첫 게시물을 올릴 수 있다(그 전에는 올리기·바로 올리기가 없고, 약속도 따지지 않는다).
//   올릴 때 컨셉 주제와 맞는 카드 중 별이 가장 높은 한 장을 쓴다(노출 +3%/★, 12-16 밸런스: 예전 +5%/★, 그 분야 경험치는 묶음 2). 카드가 없어도 올릴 수 있다.
//   5년 차(60달)부터 그달 첫 촬영은 예전 '현장 촬영'처럼 신뢰도 +5 도 준다(12-16 밸런스: 촬영만으로는 신뢰도 80까지, IG_RPG.shoot.realCap). 핫플 오픈 장면에서 찍으러 가면 그 장소의 드문 조각이 확정으로 들어온다.
// 저장: s.ins.rpg(꼴은 ig_rpg.js rpgInit). gxp(분야 경험치)·rare(장소 도감)의 효과는 아래 묶음 2(분야 Lv·벽).
export const RPGD = RPG; // 화면·시험이 데이터를 읽는 입구
// 12-15 묶음 3(QA): 홈 '투잡 활동' 빠른 창. 켜고 첫 게시물 전이면 촬영(장소는 컨셉 분야가 나오는 곳 중 덜 찍은 곳, 난수 없음)
export function quickIds(s) { return rpgOn(s) && s.ins.cc && !RPG.gateDone(s.ins.rpg) ? ["in_shoot"] : ["in_post", "in_reel"]; }
export function quickSpot(s) {
  const I = s.ins, R = I?.rpg; if (!R) return null; const tp = I.cc?.topic, kid = (s.fam?.kids || []).length > 0;
  const L = RPG.IG_SPOTS.filter((P) => spotOpen(s, P) && (P.ap || 1) === 1 && spotCost(s, P) <= (s.cash || 0));
  const share = (P) => { const T = RPG.spotTags(P, kid); return T.length ? T.filter((k) => RPG.fieldOf(k) === tp).length / T.length : 0; }; // QA 2차: 컨셉 분야 꼬리표 비율(우리 집처럼 섞인 곳은 뒤로)
  const fit = L.filter((P) => share(P) > 0);
  const tier = (P) => (share(P) >= 0.5 ? 1 : 0); // 절반 넘게 컨셉 분야인 곳 먼저, 그 안에서는 덜 찍은 곳 → 싼 곳
  return (fit.length ? fit : L).slice().sort((a, b) => tier(b) - tier(a) || (R.spot[a.id] || 0) - (R.spot[b.id] || 0) || spotCost(s, a) - spotCost(s, b))[0] || null;
}
export function spotOpen(s, P) {
  if (!P) return false; const kid = (s.fam?.kids || []).length > 0;
  if (P.kidOnly && !kid) return false;
  const sp = P.spot ? D.SPOTS[P.spot] : null; if (!sp) return !P.spot;
  const rg = (D.REGIONS || []).find((x) => x.id === sp.region); return !rg?.unlock || !!rg.unlock(s); // 지도에서 아직 안 열린 지역(신도시)은 못 간다
}
export const openSpots = (s) => RPG.IG_SPOTS.filter((P) => spotOpen(s, P));
export const shootLeft = (s) => RPG.shootLeft(s.ins?.rpg, s.t);
function rpgWhy(s, I, id, arg) {
  const R = I.rpg;
  if (id === "in_shoot") {
    if (RPG.shootLeft(R, s.t) <= 0) return `이번 달 촬영은 ${RPG.IG_RPG.shoot.perMonth}번 다 했어요`;
    const P = RPG.SPOT[arg] || (arg ? null : quickSpot(s)); if (!P) return "촬영 장소를 골라요"; // 12-15 묶음 3: 홈 빠른 창(장소 없이)이면 컨셉 분야 장소 중 하나
    if (!spotOpen(s, P)) return P.kidOnly ? "아이와 함께 가는 곳이에요" : "아직 갈 수 없는 곳이에요";
    if ((P.ap || 1) > (s.ap || 0)) return `행동력이 모자라요(${P.ap} 필요)`;
    if ((P.hp || 0) > 0 && (s.hp || 0) - P.hp < 1) return "스태미너가 모자라요";
    if (P.cost && (s.cash || 0) < spotCost(s, P)) return "돈이 모자라요"; // 12-15 묶음 3: 촬영비도 물가를 따른다
    return null;
  }
  if ((id === "in_post" || id === "in_reel") && !RPG.gateDone(R)) return `첫 게시물까지 촬영 ${RPG.gateLeft(R)}번 남았어요`;
  if (id === "in_book" || id === "in_meet") { // 12-14 묶음 2
    const f = RPG.FIELDS[arg] ? arg : focusF(s); if (!f) return "분야가 아직 없어요";
    if (id === "in_book" && bookLeft(s) <= 0) return `이번 달 사진집은 ${RPG.IG_G.per.book}번 다 넘겨 봤어요`;
    if (id === "in_meet" && R.mt === s.t) return "계정 모임은 한 달에 한 번이에요";
  }
  return null;
}
const mateOf = (s) => (s.fam?.spouse ? "배우자" : Object.values(s.rel || {}).some((x) => x?.lover) ? "연인" : null);
// 12-14 묶음 2: 분야 경험치. 벽 앞(다음 단계 문턱)에서 멈춘다. 돌려주는 값: Lv 오름 · 벽 앞에 섬 줄
function gxpAdd(s, f, v) {
  const R = s.ins?.rpg, G = RPG.IG_G; if (!R || !RPG.FIELDS[f] || !(v > 0)) return [];
  const w0 = RPG.wallN(R, f), cap = RPG.gxpCap(w0), x0 = R.gxp[f] || 0, l0 = RPG.gLv(R, f);
  R.gxp[f] = Math.max(x0, Math.min(cap, x0 + v)); const l1 = RPG.gLv(R, f), out = [], fn = RPG.fieldN(f);
  if (l1 > l0) { out.push(`${fn} Lv${l1} ${G.lvN[l1 - 1]}`); if (l1 >= 4) log(s, `인별 ${fn} Lv${l1} ${G.lvN[l1 - 1]}`, "work"); }
  if (x0 < cap && R.gxp[f] >= cap) { const wn = RPG.wallName(f, w0); out.push(`${fn} '${wn}' 앞에 섰다`); log(s, `인별 ${fn} '${wn}' 앞에 섰다`, "work"); }
  return out;
}
// 경험치 한 줄: 벽 앞이라 멈췄으면 그렇게 적는다(실제로 오른 만큼만)
function xpLines(s, f, v) { const R = s.ins?.rpg; if (!R || !RPG.FIELDS[f]) return []; const x0 = R.gxp[f] || 0, up = gxpAdd(s, f, v), d = Math.round((R.gxp[f] || 0) - x0); return [d > 0 ? `${RPG.fieldN(f)} 경험치 +${d}` : `${RPG.fieldN(f)} 경험치는 벽 앞에서 멈춤`, ...up]; }
// 노트에 카드 넣기. 꽉 차 있으면 별이 더 낮은 카드(같으면 오래된 것)와 바꾸고, 못 바꾸면 사진첩에만 남긴다
function noteAdd(R, c, lines) {
  const M = RPG.IG_RPG.noteMax;
  if (R.note.length < M) { R.note.push(c); return true; }
  const w = R.note.slice().sort((a, b) => a.st - b.st || a.t - b.t)[0];
  if (w && w.st < c.st) { R.note.splice(R.note.indexOf(w), 1, c); lines.push(`노트가 꽉 차 '${RPG.cardName(w)}' ${RPG.STAR(w.st)} 자리에 넣었다`); return true; }
  R.lost++; lines.push(`노트가 꽉 차 ${jo(`'${RPG.cardName(c)}'`, "은", "는")} 사진첩에만 남겼다`); return false;
}
function rpgShoot(s, r, arg) {
  const I = s.ins, R = I?.rpg, P = RPG.SPOT[arg] || (arg ? null : quickSpot(s)); if (!R || !P) return { lines: ["촬영 장소를 골라요"], msg: "" };
  const K = RPG.IG_RPG.shoot, lines = [], tp = I.cc?.topic;
  if (R.scT !== s.t) { R.scT = s.t; R.scN = 0; } R.scN++;
  const exAp = (P.ap || 1) - 1, exHp = Math.max(0, (P.hp ?? K.hp) - K.hp); // 행동력 1 · 스태미너 K.hp 는 core 가 이미 뺐다(여행만 더 든다)
  if (exAp) s.ap = Math.max(0, s.ap - exAp);
  if (exHp) { s.hp = clamp(s.hp - exHp, 0, s.hpMax); lines.push(`스태미너 −${exHp} 더`); }
  if (P.cost) { const v = spotCost(s, P); s.cash -= v; addMoney(s, "exp", "인별 비용", v); lines.push(`촬영비 −${won(v)}`); } // 12-15 묶음 3: 물가(pi)
  const v = R.spot[P.id] || 0; R.spot[P.id] = v + 1; R.n = (R.n || 0) + 1;
  const pool = RPG.spotTags(P, (s.fam?.kids || []).length > 0), pk = () => r.weighted(pool.map((k) => [k, RPG.fieldOf(k) === tp ? K.fitW : 1]));
  const ks = [pk()]; if (r.chance(K.sub2)) ks.push(pk());
  const rare = v >= K.rareFrom && !!P.rare && r.chance(R.rare[P.id] === undefined ? K.rareP : K.rareP2);
  if (rare) ks[0] = P.rare.t;
  const mate = mateOf(s), withM = mate && r.chance(0.3) ? mate : null, ss = RPG.seasonOf(s.cal), fm = I.cc?.fmt || "photo";
  const made = [];
  ks.forEach((k, j) => {
    const isR = rare && j === 0; let st = RPG.starOf(r.range(0, 1), s.st, RPG.IG_G.star3 * RPG.lowLv(R, RPG.fieldOf(k))); if (isR) st = Math.min(3, st + 1); // 묶음 2: 분야 Lv1~3 ★3 +3%p/단계
    const c = { id: ++R.seq, k, f: RPG.fieldOf(k), st, fm, sp: P.id, t: s.t, ...(k === "daily.season" ? { ss } : {}), ...(isR ? { rare: 1, rn: P.rare.n } : {}), ...(withM && j === 0 ? { w: withM } : {}) };
    if (noteAdd(R, c, lines)) made.push(c);
  });
  const xl = xpLines(s, RPG.fieldOf(ks[0]), K.gxp), wm = Object.keys(RPG.IG_WALL).filter((f) => RPG.IG_WALL[f].ex.includes(P.id)).map((f) => wallMat(s, f, "e")).filter(Boolean); // 묶음 2: 그 장소가 첫 벽의 경험 재료인 분야
  const out = [`${P.n} 촬영${v ? ` · ${v + 1}번째` : ""}`, ...made.map((c) => `콘텐츠 카드: ${RPG.FIELDS[c.f]?.n || ""} #${RPG.cardName(c)} ${RPG.STAR(c.st)}${c.w ? ` · ${jo(c.w, "과", "와")} 함께` : ""}`), ...xl, ...wm];
  if (rare && R.rare[P.id] === undefined) { R.rare[P.id] = s.t; out.push(`장소 도감: ${P.n} '${P.rare.n}'`); log(s, `인별: ${P.n}에서 ${jo(`'${P.rare.n}'`, "을", "를")} 찍었다`, "work"); }
  if (R.n === RPG.IG_RPG.gate) { R.open = s.t; out.push("첫 게시물을 올릴 준비가 됐다"); log(s, "인별: 촬영 세 번, 첫 게시물 준비를 마쳤다", "work"); }
  else if (R.n < RPG.IG_RPG.gate) out.push(`첫 게시물 준비 · 촬영 ${R.n}/${RPG.IG_RPG.gate}`);
  if (realOn(s) && I.fsT !== s.t) { I.fsT = s.t; const cap = K.realCap ?? 100, v = cap >= 100 ? IG_CH.real.field : Math.min(IG_CH.real.field, cap - (I.real ?? 0)); if (v > 0) out.push(...realAdd(s, v)); } /* 12-16 밸런스 손잡이: 촬영만으로는 신뢰도가 realCap 까지만 오른다(100 이면 예전과 같은 계산) */ // 예전 현장 촬영(한 달 1번)의 신뢰도 몫: 그달 첫 촬영에만(팬심 +1 은 뺐다: 달마다 쌓여 팬심이 10쯤 높게 머물러 파이어율이 뛰었다)
  return { lines: [...out, ...lines], msg: r.pick(P.L) };
}
// 핫플 오픈 장면에서 찍으러 가면: 그 장소 드문 조각 확정(난수 없음)
function rpgRare(s, spotId) {
  const I = s.ins, R = I.rpg, P = RPG.SPOT[spotId]; if (!R || !P?.rare) return [];
  const lines = [], st = (s.st?.sense || 0) >= 50 ? 3 : 2, c = { id: ++R.seq, k: P.rare.t, f: RPG.fieldOf(P.rare.t), st, fm: I.cc?.fmt || "photo", sp: P.id, t: s.t, rare: 1, rn: P.rare.n, hot: 1 };
  const ok = noteAdd(R, c, lines); lines.push(...xpLines(s, c.f, RPG.IG_RPG.shoot.gxp));
  if (R.rare[P.id] === undefined) { R.rare[P.id] = s.t; lines.unshift(`장소 도감: ${P.n} '${P.rare.n}'`); }
  return [...(ok ? [`드문 조각: ${RPG.FIELDS[c.f]?.n || ""} #${RPG.cardName(c)} ${RPG.STAR(c.st)}`] : []), ...lines];
}
// 올리기에 쓸 카드(컨셉대로 = 주제와 맞는 카드 · 살짝 벗어난 글 = 다른 분야 카드 · 내 얘기 = 안 쓴다). 노트에서 꺼낸다
function useCard(s, I, kind) {
  const R = I.rpg; if (!RPG.gateDone(R) || kind === "off" || !R.note.length) return null;
  const tp = I.cc?.topic, mb = mixOn(s) ? R.lt.mx.b : null, L = R.note.filter((c) => (kind === "on" ? c.f === tp || c.f === mb : c.f !== tp)); if (!L.length) return null; // 12-15 묶음 6: 섞는 중이면 섞은 분야 카드도
  const nr = (c) => (kind === "drift" && RPG.isNear(tp, c.f) ? 1 : 0); // 12-15 묶음 3: 살짝 벗어난 글은 가까운 분야 카드부터
  const ma = memeAge(s), mT = ma >= 0 && ma <= 1 ? RPG.MEME[R.mm.id].tags : [], mk = (c) => (mT.includes(c.k) ? 1 : 0); // 지금 뜬 밈에 맞는 카드부터(뜬 달·둘째 달)
  const cbk = (c) => { const m = RPG.comboOf(c.k, I.cc.fmt, I.cc.tone); return m && (RPG.comboKnown(R, s.ng, m.c.id) || R.cbH?.[m.c.id] !== undefined) ? m.n : 0; }; // 12-15 묶음 4: 아는 명조합(찾았거나 힌트)에 맞는 카드부터
  const c = L.sort((a, b) => nr(b) - nr(a) || mk(b) - mk(a) || cbk(b) - cbk(a) || b.st - a.st || a.t - b.t)[0]; R.note.splice(R.note.indexOf(c), 1); R.used = (R.used || 0) + 1; // 카드 경험치는 rpgPosted 가 준다
  return c;
}
function rpgPosted(s, I, c, kind, vir) {
  const R = I.rpg, out = [], G = RPG.IG_G, tp = I.cc?.topic;
  if (c) out.push(`${c.mg ? "미니게임 대성공 · 인생샷 카드" : "콘텐츠 카드"} #${RPG.cardName(c)} ${RPG.STAR(c.st)} · 노출 +${Math.round(RPG.IG_RPG.card.per * c.st * 100 + (c.w ? G.mate.per * 100 : 0))}%${c.w ? ` · ${jo(c.w, "과", "와")} 함께 찍은 사진` : ""}`);
  if (c?.w) s.mental = clamp(s.mental + G.mate.mental, 0, 100); // 12-14 묶음 2: 함께 찍은 카드(작게)
  // 12-14 묶음 2: 분야 경험치(컨셉대로 +2 · 살짝 벗어난 글 +1 · 카드 +1 · 터진 글 +10 · 미니게임 대성공 +10, 숫자는 IG_G). 같은 분야는 한 줄로
  const add = {}, put = (f, v) => { if (f && v > 0) add[f] = (add[f] || 0) + v; };
  if (kind === "on") { put(tp, G.xp.on); R.pc[tp] = (R.pc[tp] || 0) + 1; } else if (kind === "drift") put(tp, G.xp.drift);
  { const i0 = RPG.imgOf(R).st; imPush(R, kind === "on" ? tp : kind === "drift" && c ? c.f : "x"); const i1 = RPG.imgOf(R); if (i1.st > i0) out.push(`계정 이미지: ${RPG.fieldN(i1.f)} 계정(${RPG.IMG_N[i1.st]})`); } // 12-15 묶음 3
  if (c) put(c.f, c.mg ? G.xp.mg : RPG.IG_RPG.card.gxp);
  if (vir) put(tp, G.xp.viral);
  for (const f of Object.keys(add)) out.push(...xpLines(s, f, add[f]));
  if (R.p1 === null || R.p1 === undefined) { R.p1 = s.t; if (R.lt && R.lt.t0 < 0) { R.lt.t0 = s.t; R.lt.f0 = tp; } out.push("첫 게시물을 올렸다"); log(s, "인별: 첫 게시물을 올렸다", "work"); } // 12-15 묶음 6: 10년 전 오늘의 첫 게시물
  return out;
}
const rpgGrace = (s, R) => !RPG.gateDone(R) || R.open === s.t;
const dryW = (R) => { const W = RPG.IG_RPG.dryW, n = R.note.length; return n === 0 ? W.empty : n < 3 ? W.some : W.full; };
export function dropCard(s, id) { const R = s.ins?.rpg, i = R ? R.note.findIndex((c) => c.id === +id) : -1; if (i < 0) return { ok: false, msg: "그 카드가 노트에 없어요" }; const c = R.note.splice(i, 1)[0]; return { ok: true, msg: `노트에서 ${jo(`'${RPG.cardName(c)}'`, "을", "를")} 지웠다` }; }
// 예전 저장(스위치를 끈 채 저장한 판): 이미 게시물이 있으면 첫 게시물 문을 건너뛰고, 노트 3칸을 컨셉 주제 카드로 채우고, 분야 경험치를 게시물 수로 채운다
function rpgAdopt(s, I) {
  const R = I.rpg = RPG.rpgInit(), ups = (I.posts || 0) + (I.reels || 0);
  if (!(ups > 0 || (I.feed || []).length)) return;
  R.n = RPG.IG_RPG.gate; R.open = -1; R.p1 = -1; R.old = 1; R.tr.rf = -1; ltFill(s, I); // 끈 채 키운 계정: 광고 숨김 거절 기록 없음 · 묶음 6 첫 게시물 달 어림
  const tp = I.cc?.topic; if (!tp || !RPG.FIELDS[tp]) return;
  R.gxp[tp] = Math.min(RPG.gxpCap(0), ups * RPG.IG_G.xp.on); R.pc[tp] = ups; // 12-14 묶음 2: 올린 글 수로 경험치를 채우고 첫 벽 앞에서 멈춘다
  const tags = Object.keys(RPG.TAGS).filter((k) => RPG.TAGS[k].f === tp);
  for (let i = 0; i < RPG.IG_RPG.adopt.note; i++) { const h = hashStr(`${I.seed || 7}:igadopt:${i}`); R.note.push({ id: ++R.seq, k: tags[h % tags.length], f: tp, st: (h >>> 8) % 10 < 3 ? 2 : 1, fm: I.cc.fmt || "photo", sp: "home", t: s.t || 0, old: 1 }); }
}
// ───────── 12-14 분야 RPG 묶음 2(IG_RPG_ON): 분야 Lv1~10 · 세 번의 벽 · 분야 책·모임·레퍼런스 영상 · 취미·투잡 연결 Lv2 ─────────
// 경험치: 컨셉대로 1편 +2 · 살짝 벗어난 글 +1 · 카드 +1 · 터진 글 +10 · 촬영 +2 · 맞는 협찬 +2 · 맞는 공구 +8 · 댓글함 +1 · 합방·콜라보 +10 · 분야 모임 +10 · 분야 책 +8 · 영상 +2 · 벽 돌파 +40 · 미니게임 대성공 +10.
//   숫자는 ig_rpg.js IG_G(계획서 표 +3·+2·+6·+2·+4 는 봇에서 한 판 주력 Lv10 이 90%라 자주 생기는 것만 낮췄다).
// 벽(3→4 · 6→7 · 9→10): 문턱에서 경험치가 멈춘다. 첫 벽은 재료 세 칸 중 둘, 두·세 번째 벽은 앞 두 칸(글 수·협찬 + 팬 모임·합방·선배)을 채우면 달 마감에 벽 장면. 세 칸이면 판정이 쉽다. 판정에 지면 석 달 쉬고 다시.
// 단계 힘(그 분야 = 컨셉 주제): Lv1~3 일관성·★3 · Lv4 인사이트 정보 1/3 · Lv7 맞는 협찬 제안 +5%p·단가 ×1.03(12-16 밸런스: 예전 +15%p·×1.05) · Lv8 같은 분야 안 리브랜딩 팔로워 손해 없음 · Lv10 해마다 강의·심사.
// 장소 도감: 그 분야 드문 조각을 찍은 장소 한 칸마다 그 분야 벽 판정이 쉬워진다(두 칸까지). 미니게임 '인생샷 각' 대성공 → 그 게시물에 ★3 인생샷 카드.
const FN = (f) => RPG.fieldN(f);
// 취미·다른 투잡과 맞는 분야(TOPICS 의 hobby·job 연결 그대로. 육아는 연결 없음)
function fieldLinked(s, f) { const T = TOPICS[f]; return !!T && !!((T.hobby && (s.hb?.joined || []).some((h) => T.hobby.includes(h))) || (T.job && s.sj?.active?.includes(T.job))); }
// 묶음 1 꼴(v1) 저장 → v2: 새 칸을 채우고, 경험치는 첫 벽 앞에서 멈춘다
function rpgFix(s, I) {
  const R = I.rpg, v = R.v || 1; if (v >= 6) return; R.v = 6; // 12-15 묶음 6: v5 → v6 은 10년 뒤(lt)만 새로 // 12-15 묶음 4: v3 → v4 도 새 칸만 · 묶음 5: v4 → v5 는 트리(tr)만 새로(포인트는 지난 기록에서 다시 센다)
  const z = RPG.rpgInit(); for (const k of Object.keys(z)) if (R[k] === undefined) R[k] = z[k];
  if (v < 2) { // 12-15 묶음 3·4: v2 이상은 새 칸만 채운다
    for (const f of Object.keys(R.gxp || {})) R.gxp[f] = Math.min(RPG.gxpCap(RPG.wallN(R, f)), R.gxp[f] || 0);
    const tp = I.cc?.topic; if (tp && RPG.FIELDS[tp] && !R.pc[tp]) R.pc[tp] = (I.posts || 0) + (I.reels || 0);
  }
  if (v < 5 && R.tr) R.tr.rf = -1; // 묶음 5 QA: 광고 숨김 거절 기록이 없던 저장
  if (v < 6) ltFill(s, I); // 묶음 6: 첫 게시물 달을 지난 기록에서
  if (v < 4) for (const f of Object.keys(RPG.FIELDS)) if (RPG.gLv(R, f) >= RPG.IG_G4.hintLv) R.cbL[f] = 1; // QA 2차: 이미 Lv4 넘은 분야는 힌트를 받은 셈(불러온 첫 달 힌트 몰림 막기)
}
// 책·모임·영상을 고를 분야: 컨셉 주제(없으면 경험치가 가장 많은 분야)
export function focusF(s) { const I = s.ins, R = I?.rpg; if (!R) return null; const tp = I.cc?.topic; if (tp && RPG.FIELDS[tp]) return tp; return Object.keys(R.gxp || {}).filter((f) => RPG.FIELDS[f]).sort((a, b) => R.gxp[b] - R.gxp[a])[0] || null; }
const bump = (o, t) => ({ t, n: (o?.t === t ? o.n : 0) + 1 });
export const bookLeft = (s) => { const R = s.ins?.rpg; return !R ? 0 : RPG.IG_G.per.book - (R.bk?.t === s.t ? R.bk.n : 0); };
export const videoLeft = (s) => { const R = s.ins?.rpg; return !R ? 0 : RPG.IG_G.per.video - (R.vd?.t === s.t ? R.vd.n : 0); };
const MAT_N = (f, n, k) => (n === 0 ? { r: RPG.IG_WALL[f].rel, e: RPG.IG_WALL[f].exN, b: RPG.IG_WALL[f].bk } : n === 1 ? { f: `${FN(f)} 게시물 ${RPG.IG_G.posts2}편`, r: "팬 모임·합방", b: "책·영상" } : { f: `카피 계정 · ${FN(f)} 협찬`, r: "라이벌·선배", b: "책·영상" })[k] || "";
// 벽 재료 한 칸 채우기(그 분야가 벽 앞일 때만). 새로 채웠으면 한 줄. 정체기의 벽(두 번째)의 인연 칸은 분야 모임으로는 안 찬다(팬 모임·합방)
function wallMat(s, f, k, src) {
  const R = s.ins?.rpg; if (!R || !RPG.FIELDS[f] || !RPG.atWall(R, f)) return null; const n = RPG.wallN(R, f);
  if ((k === "e" && n !== 0) || k === "f" || (k === "r" && n === 1 && src === "meet")) return null;
  const L = (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }); L.m = L.m || {}; if (L.m[k]) return null; L.m[k] = 1;
  return `${FN(f)} '${RPG.wallName(f, n)}' 재료: ${MAT_N(f, n, k)}`;
}
// 벽 카드 정보: 세 칸 { k, n 이름, how 채우는 법, ok } · ready 장면이 뜰 만큼 찼나 · wait 판정에 진 뒤 숨 고르는 중 · rare 판정을 쉽게 하는 장소 도감 칸
export function wallInfo(s, f) {
  const R = s.ins?.rpg; if (!R || !RPG.FIELDS[f] || !RPG.atWall(R, f)) return null;
  const G = RPG.IG_G, n = RPG.wallN(R, f), L = R.wl[f] || {}, m = L.m || {}, X = RPG.IG_WALL[f];
  const fOk = n === 1 ? (R.pc[f] || 0) >= G.posts2 : n === 2 ? R.cp?.[f] !== undefined || (R.dl[f] || 0) >= G.deals3 : false;
  const S = n === 0 ? [["r", "계정 모임·합방"], ["e", `${X.exN} 촬영`], ["b", "사진집·남의 피드 훑기"]]
    : [["f", n === 1 ? `${FN(f)} 컨셉대로 올린 글 ${Math.min(R.pc[f] || 0, G.posts2)}/${G.posts2}편` : `카피 계정 장면을 넘기거나 ${FN(f)} 맞는 협찬 ${Math.min(R.dl[f] || 0, G.deals3)}/${G.deals3}건`], ["r", n === 1 ? "팬 모임·합방" : "분야 모임·합방"], ["b", "분야 책·레퍼런스 영상"]];
  const slots = S.map(([k, how]) => ({ k, n: MAT_N(f, n, k), how, ok: k === "f" ? fOk : !!m[k] }));
  const got = slots.filter((x) => x.ok).length;
  return { f, n, name: RPG.wallName(f, n), slots, got, rare: Math.min(G.wall.rareMax, RPG.rareN(R, f)), ready: n === 0 ? got >= 2 : slots[0].ok && slots[1].ok, wait: (L.re || 0) > s.t, fails: L.f || 0 };
}
// 지금 벽 앞인 분야(컨셉 주제 먼저, 그다음 경험치 많은 순)
export const wallsNow = (s) => { const I = s.ins, R = I?.rpg, tp = I?.cc?.topic; return !R ? [] : Object.keys(R.gxp || {}).filter((f) => RPG.FIELDS[f] && RPG.atWall(R, f)).sort((a, b) => (b === tp) - (a === tp) || R.gxp[b] - R.gxp[a]); };
function wallScene(s, f, W) {
  const G = RPG.IG_G, n = W.n, X = n === 0 ? RPG.IG_WALL[f] : RPG.IG_WALL2[n], dc = G.wall.dc[W.got >= 3 ? 1 : 0] + n * G.wall.tier - W.rare * G.wall.rare, F = (t) => t.replace(/\{F\}/g, FN(f));
  const ng = [`오늘은 올리기 버튼 위에서 손가락이 세 번 멈췄다. ${FN(f)} 피드를 쭉 내려 보니 내 사진만 남의 것 같았다. 임시 저장함에 넣었다.`, /* 12-21 재미 손질: 벽마다 다른 실패 글(네 RPG 같은 뼈대였다) */
    "반응 그래프를 띄워 놓고 밤을 새웠다. 숫자는 그대로였다. 오늘은 새벽 세 시에 앱을 지웠다가 아침에 도로 깔았다.",
    `내 예전 ${FN(f)} 게시물을 따라 한 계정이 나보다 '좋아요'가 많다. 오늘은 그 피드를 한참 넘기다 창을 닫았다.`][Math.min(2, n)];
  return { kind: "event", tag: "인별그램", title: `${FN(f)} · ${W.name}`, onChoose: "ig_wall", wf: f, best: [(s.st?.sense || 0) >= (s.st?.write || 0) ? 0 : 1], // 12-15 QA: 추천이 '묵혀 둔다'에 붙지 않게, 더 센 능력치 판정을 추천
   
    text: `${F(X.x)}\n\n모아 둔 재료: ${W.slots.filter((y) => y.ok).map((y) => y.n).join(" · ")}${W.rare ? ` · 장소 도감 ${W.rare}칸` : ""}`,
    choices: [
      { t: "사진을 처음부터 다시 고른다", check: { stat: "sense", dc }, ok: { text: F(X.ok), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } },
      { t: "캡션을 처음부터 다시 쓴다", check: { stat: "write", dc }, ok: { text: F(X.ok), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } },
      { t: "이번 달은 임시 저장함에 넣어 둔다", eff: {}, text: "초안 세 장을 임시 저장함에 넣었다. 다음 달엔 남의 눈으로 다시 볼 것이다." }, /* 12-21 재미 손질: '한 달 더 묵혀 둔다'(네 RPG 같은 말) */
    ] };
}
// 벽 장면 고른 뒤(CHOOSE.ig_wall): 0·1 판정 · 2 한 달 묵힘. 막히면 석 달 쉬고 다시(재료는 남는다)
function rpgWallPick(s, r, i, okv, sc) {
  const R = s.ins?.rpg, f = sc?.wf; if (!R || !RPG.FIELDS[f] || !RPG.atWall(R, f)) return [];
  const G = RPG.IG_G, L = (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }), nm = RPG.wallName(f, L.n);
  if (i === 2) return ["이번 달은 임시 저장함에 넣어 뒀다"];
  if (!okv) { L.re = s.t + G.wall.re; L.f = (L.f || 0) + 1; R.wf = (R.wf || 0) + 1; log(s, `인별 ${FN(f)} '${nm}'에 막혔다`, "work"); return [`${FN(f)} '${nm}'에 막혔다`, "모은 재료는 남았다"]; }
  L.n++; L.m = {}; L.re = 0; R.pt = (R.pt || 0) + 1; log(s, `인별 ${FN(f)} '${nm}'을 넘었다`, "work");
  const lv = RPG.gLv(R, f);
  return [`${FN(f)} '${nm}'을 넘었다`, `${FN(f)} Lv${lv} ${G.lvN[lv - 1]}`, ...xpLines(s, f, G.xp.wall)];
}
// 달 마감(month 끝): 취미·투잡 연결 Lv2 · Lv4 인사이트 정보 · 벽 장면(한 달에 하나) · Lv10 강의·심사
// ───────── 12-15 묶음 3: 밈 붐 · 유행 경쟁 몰림 · 붐 소문 · 계정 이미지 ─────────
// 밈 일정은 판 씨앗 + 달로 만든 따로 난수(엔진 난수 차례를 건드리지 않는다)
export const spotCost = (s, P) => Math.round((P?.cost || 0) * SYN.pi(s));
function imPush(R, f) { (R.im = R.im || []).push(f || "x"); if (R.im.length > RPG.IG_G3.img.n) R.im.splice(0, R.im.length - RPG.IG_G3.img.n); }
const mmRng = (s, k) => makeRng({ v: hashStr(`${s.ins.seed}:mm:${k}:${s.t}`) });
function mmPick(rr, R) { const L = RPG.IG_MEME.filter((m) => m.id !== R.mm?.id && m.id !== R.mmLast); return rr.pick(L.length ? L : RPG.IG_MEME).id; }
export const memeAge = (s) => { const R = s.ins?.rpg; return R?.mm && s.t >= R.mm.t0 && s.t <= R.mm.end ? s.t - R.mm.t0 : -1; }; // 12-15 QA 2차: t0 = 플레이어가 처음 보는 달(나이 0)
// 올린 글이 지금 밈을 탔으면 배율을 돌려준다(아니면 1). 셋째 달부터는 '철 지난 밈' 댓글(밈마다 한 번)
function memePost(s, I, fk, cu, kind, g, lines) {
  const R = I.rpg, a = memeAge(s); if (a < 0 || kind === "off") return 1;
  const M = RPG.MEME[R.mm.id]; if (!RPG.memeHit(M, fk, I.cc.topic, cu)) return 1;
  const m = RPG.memeShare(a); R.ms.ride++; R.ms.g += Math.round(g * (m - 1)); if (a === 0) R.ms.a0 = (R.ms.a0 || 0) + 1; if (!R.mm.rd) { R.mm.rd = 1; R.ms.rm = (R.ms.rm || 0) + 1; } // QA 2차: a0 뜬 달에 탄 글 · rm 탄 밈 수(기록만)
  lines.push(`'${M.n}'에 올라탄 글 · 노출 ${m >= 1 ? "+" : "−"}${Math.abs(Math.round((m - 1) * 100))}%`);
  if (a >= 2 && !R.mm.late) { const L = RPG.IG_G3.meme.late; R.mm.late = 1; R.ms.late++; I.cons = clamp(I.cons + L.cons, 0, 100); I.ctrv = clamp(I.ctrv + L.ctrv, 0, 100); lines.push(`"이거 철 지난 밈 아니에요?" 댓글 · 일관성 −${-L.cons} · 논란 +${L.ctrv}`); }
  return m;
}
function memeScene(s, M) {
  const R = s.ins.rpg, heard = R.mmH === M.id, dc = 45 - (heard ? RPG.IG_G3.rumor.dc : 0), st = M.tw || "sense";
  return EV("chal", "밈 붐", `${heard ? "귀띔받은 그 밈이 진짜로 떴다. " : ""}요즘 탐색 탭이 온통 '${M.n}'이다. 같은 음악, 같은 구도가 끝없이 올라온다. 따라 하면 노출은 좋겠지만, 내 컨셉과 어떻게 엮을지는 내 몫이다.`, [
    C("그대로 따라 한다", { fp: 3, fcap: 2500, cons: -6, mm: "copy" }, "평범하게 묻혔다."),
    CK("내 컨셉으로 비틀어 올린다", st, dc, ["\"이걸 이렇게 바꾸네\" 탐색 탭에 걸렸다.", { fp: 8, fcap: 6000, fadd: 120, cons: 3, mm: "tw" }], ["어정쩡했다. 둘 다 아닌 게시물.", { cons: -3, mm: "ng" }]),
    C("패스한다", { cons: 2, mm: "pass" }, "밈은 그대로 흘러갔다. 내 피드는 평소대로."),
  ], { rec: (s.st[st] || 0) >= dc - 5 ? 1 : 2 });
}
function rpgMemeAns(s, how, out) { const R = s.ins.rpg; if (how === "tw") R.ms.tw++; }
function rpgMeme(s, notes, scenes) {
  const I = s.ins, R = I.rpg, G3 = RPG.IG_G3, tp = I.cc?.topic, T = I.trend;
  if (T) { const k = `${T.topic}.${T.fmt}.${T.n || 0}`; if (R.trK !== k) { R.trK = k; R.trT = s.t + 1; } else if (tp === T.topic && s.t - R.trT === G3.trend.from - 2) notes.push(`인별: '${TOPICS[T.topic].n}' 유행에 비슷한 계정이 몰리기 시작했다`); }
  if (!RPG.gateDone(R)) return; // 첫 게시물 전에는 밈이 안 보인다
  // 12-15 QA 2차: 월말(s.t)에 처리하고 s.t++ 하므로 밈·유행은 다음 달(s.t + 1)을 첫 달로 잡는다. 끝난 밈은 마지막 달 월말에 지운다
  if (R.mm && s.t >= R.mm.end) { notes.push(`인별: ${jo(`'${RPG.MEME[R.mm.id].n}'`, "이", "가")} 탐색 탭에서 사라졌다`); R.mmLast = R.mm.id; R.mm = null; R.mmH = null; }
  if (R.mmNx < 0) { const rr = mmRng(s, "nx"); R.mmNx = s.t + rr.int(G3.meme.gap[0], G3.meme.gap[1]); R.mmQ = mmPick(rr, R); }
  const lv = tp && RPG.FIELDS[tp] ? RPG.gLv(R, tp) : 1;
  if (!R.mm && s.t === R.mmNx - 1 && lv >= G3.rumor.lv && R.mmQ) { // 분야 Lv5: 한 달 먼저 소문(맞을 때가 많다)
    const rr = mmRng(s, "rm"), acc = Math.min(G3.rumor.acc[1], G3.rumor.acc[0] + G3.rumor.step * (lv - G3.rumor.lv));
    R.mmH = rr.chance(acc) ? R.mmQ : rr.pick(RPG.IG_MEME.filter((m) => m.id !== R.mmQ)).id;
    notes.push(`인별: ${RPG.fieldN(tp)} 계정 단톡방에서 요즘 ${jo(`'${RPG.MEME[R.mmH].n}'`, "이", "가")} 돈다더라`);
  }
  if (!R.mm && s.t >= R.mmNx) {
    const rr = mmRng(s, "go"), id = R.mmQ || mmPick(rr, R), M = RPG.MEME[id], life = rr.int(G3.meme.life[0], G3.meme.life[1]);
    R.mm = { id, t0: s.t + 1, end: s.t + life, late: 0 }; R.ms.n++; R.mmNx = R.mm.end + rr.int(G3.meme.gap[0], G3.meme.gap[1]); R.mmQ = mmPick(rr, R);
    if (I.f >= G3.meme.fMin && M.f.includes(tp) && s.t - (R.mmSc ?? -99) >= G3.meme.scGap && !scenes.some((x) => x?.kind === "event" && x.tag === "인별그램")) { scenes.push(memeScene(s, M)); I.ev.t = s.t; R.mmSc = s.t; } // 장면은 내 분야 밈일 때만, 예전 챌린지 장면처럼 10달에 한 번까지
    else notes.push(`인별: 탐색 탭에 ${jo(`'${M.n}'`, "이", "가")} 돌기 시작했다${R.mmH === id ? "(단톡방에서 들은 그 밈)" : ""}`);
  }
}
// ───────── 12-15 묶음 4: 명조합 · 조합 도감 · 힌트 ─────────
// 조합 도감은 이번 판 R.cb 와 지난 인생 s.ng.igCb(회차 공용 기록 meta.igCb → 다음 판 시작 때 s.ng 로)를 합쳐 본다
function comboPost(s, I, fk, cu, kind, lines) {
  const R = I.rpg; if (kind === "off" || !cu) return 1;
  const m = RPG.comboOf(cu.k, fk, I.cc.tone); if (!m) return 1;
  const G4 = RPG.IG_G4, c = m.c; let x = m.n === 3 ? G4.c3 : G4.c2; R.cs[m.n === 3 ? "n3" : "n2"]++;
  const a = memeAge(s), mm = m.n === 3 && a >= 0 && a <= 1 && RPG.MEME[R.mm.id].tags.includes(cu.k); // QA 2차: 셋 맞음만
  if (mm) { x *= G4.meme; R.cs.mm++; }
  if (m.n === 3) { R.cbc[c.id] = (R.cbc[c.id] || 0) + 1; if (R.cb[c.id] === undefined && R.cbc[c.id] >= G4.find) { R.cb[c.id] = s.t; log(s, `인별 명조합 ${jo(`'${c.n}'`, "을", "를")} 찾았다`, "work"); lines.push(`조합 도감: ${jo(`'${c.n}'`, "이", "가")} 적혔다(#${RPG.tagName(c.k)} × ${FMTS[c.fmt].n} × ${TONES[c.tone].n})`); } }
  const kn = RPG.comboKnown(R, s.ng, c.id), pct = Math.round((x - 1) * 100);
  lines.push(`${kn ? `명조합 '${c.n}'` : "잘 맞는 조합"} ${RPG.STARS2(m.n - 1)} · 노출 +${pct}%${mm ? " · 지금 도는 밈까지 겹쳤다" : ""}`);
  return x;
}
// 힌트 하나: 그 분야에서 아직 모르는(이번 판·지난 인생 모두) · 힌트도 없는 조합 중 목록 앞의 것(난수 없음)
function cbHint(s, f) { const R = s.ins.rpg, c = RPG.IG_COMBOS.find((x) => x.f === f && !RPG.comboKnown(R, s.ng, x.id) && R.cbH[x.id] === undefined); if (c) R.cbH[c.id] = s.t; return c || null; }
// 다음 회차로 넘길 조합 도감(지난 기록 + 이번 판). 끈 판이면 null(기록을 그대로 둔다)
export function cbEndRec(s, prev) { if (!rpgOn(s)) return null; const A = new Set([...(Array.isArray(prev) ? prev : []), ...(s.ng?.igCb || []), ...Object.keys(s.ins.rpg.cb || {})]); return [...A].filter((id) => RPG.COMBO[id]).sort(); }
export function cbDex(s) { const R = s.ins?.rpg; if (!R) return []; return RPG.IG_COMBOS.map((c) => ({ c, here: R.cb?.[c.id] !== undefined, past: !!s.ng?.igCb?.includes?.(c.id), hint: R.cbH?.[c.id] !== undefined, n: R.cbc?.[c.id] || 0 })); }
function rpgTick(s, notes, scenes) {
  treeTick(s, notes, scenes); // 12-15 묶음 5: 포인트 재료·칭호·전직 장면
  { const R = s.ins.rpg; for (const f of Object.keys(RPG.FIELDS)) if (!R.cbL[f] && RPG.gLv(R, f) >= RPG.IG_G4.hintLv) { R.cbL[f] = 1; const h = cbHint(s, f); if (h) notes.push(`인별: ${FN(f)} Lv${RPG.IG_G4.hintLv} · 조합 힌트 '${h.n}' #${RPG.tagName(h.k)} × ${FMTS[h.fmt].n} × ???`); } } // 12-15 묶음 4
  const I = s.ins, R = I.rpg, G = RPG.IG_G, tp = I.cc?.topic;
  for (const f of Object.keys(RPG.FIELDS)) if (!R.hb[f] && fieldLinked(s, f)) { R.hb[f] = 1; if ((R.gxp[f] || 0) < G.xp.hobby) { R.gxp[f] = Math.min(RPG.gxpCap(RPG.wallN(R, f)), G.xp.hobby); const lv = RPG.gLv(R, f); notes.push(`인별: ${FN(f)} Lv${lv} ${G.lvN[lv - 1]} · 취미·투잡에서 쌓인 감`); } }
  if (tp && RPG.FIELDS[tp] && RPG.gLv(R, tp) >= 4 && (I.reveal || 0) < 1) I.reveal = 1; // Lv4: 내 컨셉 시장 정보 1/3 이 처음부터 보인다
  for (const f of wallsNow(s)) { const W = wallInfo(s, f); if (W && W.ready && !W.wait) { (R.wl[f] = R.wl[f] || { n: 0, m: {}, re: 0 }).re = s.t + 1; scenes.push(wallScene(s, f, W)); break; } }
  if (s.cal === 11 && R.jY !== s.year) {
    const L = Object.keys(R.gxp).filter((f) => RPG.FIELDS[f] && RPG.gLv(R, f) >= 10 - tx(s, "lecLv")); // 12-15 묶음 5: 강의 제안(Lv7부터)
    if (L.length) { R.jY = s.year; const nm = L.slice(0, 2).map(FN).join("·"), fee = Math.round(G.lecture * Math.min(2, L.length) * SYN.pi(s)); s.cash += fee; addMoney(s, "inc", "인별 수익", fee); I.monthRev += fee; notes.push(`인별: ${nm} 강의·심사 제안을 받았다 · +${won(fee)}`); log(s, `인별 ${nm} 강의·심사 +${won(fee)}`, "work"); }
  }
  lateTick(s, notes, scenes); // 12-15 묶음 6: 10년 뒤(분야 섞기 알림 · 따라 하는 계정 · 신분야 장면 · 10년 전 오늘)
  { const T = R.tr, bk = tx(s, "book"); if (T && bk && s.cal === 11 && T.bY !== s.year && Object.keys(RPG.FIELDS).some((f) => RPG.gLv(R, f) >= 10)) { T.bY = s.year; const fee = Math.round(G.lecture * IGT_BOOK * bk * SYN.pi(s)); s.cash += fee; addMoney(s, "inc", "인별 수익", fee); I.monthRev += fee; notes.push(`인별: 분야 책 인세 +${won(fee)}`); } } // 12-15 묶음 5: 분야 교과서
}
function rpgBook(s, r, arg) {
  const R = s.ins.rpg, f = RPG.FIELDS[arg] ? arg : focusF(s); R.bk = bump(R.bk, s.t); gainStat(s, "sense", 0.15);
  const up = xpLines(s, f, RPG.IG_G.xp.book), mat = wallMat(s, f, "b"), bk = `'${RPG.IG_WALL[f]?.bk || "책"}'`;
  return { lines: [`${FN(f)} 레퍼런스 사진집`, ...up, ...(mat ? [mat] : [])], msg: r.pick([`${bk}에서 밑줄 그은 문장을 캡션 메모장에 옮겼다.`, `도서관 구석에 ${FN(f)} 쪽 책을 세 권 쌓아 놓고 읽었다. 잘 저장되는 사진에는 이유가 있었다.`, `퇴근길 지하철에서 ${jo(bk, "을", "를")} 끝까지 봤다. 다음 사진의 구도가 떠올랐다.`]) };
}
function rpgMeet(s, r, arg) {
  const R = s.ins.rpg, f = RPG.FIELDS[arg] ? arg : focusF(s), n = RPG.wallN(R, f), at = RPG.atWall(R, f), X = RPG.IG_WALL[f]; R.mt = s.t; gainStat(s, "talk", 0.15);
  const up = xpLines(s, f, RPG.IG_G.xp.meet), mat = at ? wallMat(s, f, "r", "meet") : null;
  const msg = at && n === 0 ? `${jo(X.rel, "과", "와")} 오래 이야기를 나눴다. ${FN(f)} 사진에 쓸 말이 생겼다.` : at && n === 2 ? "이 분야를 오래 한 선배와 마주 앉았다. 요즘 뜨는 계정 이야기가 나오자 둘 다 말이 빨라졌다." : r.pick([`${FN(f)} 계정을 하는 사람들 모임에 나갔다. 서로 피드를 넘겨 보며 한참 웃었다.`, `${FN(f)} 쪽 사람들과 저녁을 먹었다. 요즘 뭐가 저장되는지 이야기가 끝나지 않았다.`]);
  return { lines: [`${FN(f)} 계정 모임`, ...up, ...(mat ? [mat] : [])], msg };
}
// 레퍼런스 영상(행동력 없음, 달 2번). 화면·봇에서 부른다
export function watchVideo(s, f) {
  const I = s.ins, R = I?.rpg; if (!R || !rpgOn(s) || !I.cc) return { ok: false, msg: "지금은 볼 수 없어요" }; f = RPG.FIELDS[f] ? f : focusF(s);
  if (!f) return { ok: false, msg: "분야가 아직 없어요" }; if (videoLeft(s) <= 0) return { ok: false, msg: `이번 달 영상은 ${RPG.IG_G.per.video}번 다 봤어요` };
  R.vd = bump(R.vd, s.t); const up = xpLines(s, f, RPG.IG_G.xp.video), mat = wallMat(s, f, "b");
  return { ok: true, msg: [`${FN(f)} 남의 피드 훑기`, ...up, ...(mat ? [mat] : [])].join(" · ") };
}
// 미니게임 '인생샷 각' 대성공(cards.js mgReward 가 rpg.mg 에 그달을 적는다) → 그 게시물에 ★3 인생샷 카드(노트에서 꺼내지 않는다)
function mgCard(s, I, id, kind) {
  const R = I.rpg; if (id !== "in_post" || R.mg !== s.t || kind === "off" || !RPG.gateDone(R)) return null;
  const tp = I.cc?.topic; if (!RPG.FIELDS[tp]) return null; R.mg = -1; R.used = (R.used || 0) + 1;
  const tags = Object.keys(RPG.TAGS).filter((k) => RPG.TAGS[k].f === tp);
  return { id: ++R.seq, k: tags[0], f: tp, st: 3, fm: I.cc.fmt || "photo", sp: "home", t: s.t, mg: 1, rn: "인생샷" };
}
// 콜라보·합방(+10) · 인플루언서 모임 · 팬 모임 · 라이벌 장면 → 컨셉 분야 벽의 인연 재료
function rpgBond(s, ig) {
  const I = s.ins, R = I.rpg, f = I.cc?.topic; if (!R || !RPG.FIELDS[f]) return [];
  const out = [], k = ig.cw?.k, big = ig.cine === "in_collab" || k === "live";
  if (big) out.push(...xpLines(s, f, RPG.IG_G.xp.collab));
  if (big) { const h = cbHint(s, f); if (h) out.push(`합방 상대가 '${h.n}' 이야기를 꺼냈다: #${RPG.tagName(h.k)} × ${FMTS[h.fmt].n} × ???`); } // 12-15 묶음 4: 합방에서 조합 힌트
  if (big || k === "moim" || k === "script" || k === "raw" || ig.meetup) { const m = wallMat(s, f, "r"); if (m) out.push(m); }
  return out;
}
// ───────── 12-15 묶음 5(IG_RPG_ON): 전직형 스킬 트리·칭호 ─────────
// 공통 틀 tree.js(찍기·반쯤 찍힌 칸·효과 합) + 인별 데이터 ig_tree.js. 상태는 s.ins.rpg.tr(저장 v5).
// 포인트 = 계정 단계(나노·마이크로·매크로·메가, 1점씩) + 분야 벽 돌파(rpg.pt) + 업의 이해도 등급(견습~명인, 1점씩, 가장 높았던 등급) + 1·2차 전직(1점씩).
//   모두 지난 기록에서 다시 셀 수 있는 값이라, 스위치를 끈 채 키운 계정도 켜고 불러오면 포인트가 채워진다.
// 1차 전직: 첫 게시물 뒤 나노(1천) → 장면에서 주방향 하나. 2차 전직(플랫폼판): 1차 전직 다음 달부터, 첫 플랫폼 이사를 따라간 뒤 + 어느 분야 Lv5.
// 칭호: 분야 Lv5·7·10 과 특별 칭호. 새로 받은 칭호를 프로필 위 칭호 띠에 건다(직접 고르면 그대로 둔다).
const IGT_BOOK = 1.5; // 분야 교과서 책 인세 = 강의·심사 한 번 값 × 1.5
export function treeOn(s) { return rpgOn(s) && !!s.ins?.rpg?.tr; }
export function treePts(s) {
  const I = s.ins, R = I?.rpg, T = R?.tr; if (!T) return 0;
  return Math.min(4, Math.max(0, Math.max(I.lv || 1, lvOf(I.f || 0)) - 1)) + (R.pt || 0) + (T.uh || 0) + (T.c1 ? 1 : 0) + (T.c2 ? 1 : 0);
}
export const treeFree = (s) => (treeOn(s) ? Math.max(0, treePts(s) - (s.ins.rpg.tr.sp || 0)) : 0);
const lv5Any = (R) => Object.keys(RPG.FIELDS).some((f) => RPG.gLv(R, f) >= 5);
const movedOnce = (I) => (I.pf?.n || 0) >= 1 || (I.pf?.at || 0) >= 1;
function treeTick(s, notes, scenes) {
  const I = s.ins, R = I.rpg, T = R.tr; if (!T) return;
  const u = UND.score(s, "insta"), un = Object.values(UND.TH).filter((x) => u >= x).length; if (un > (T.uh || 0)) T.uh = un;
  if ((I.hidAds || []).length || (I.adCaught || 0) > 0 || (I.offers || []).some((o) => o.hid)) T.hid = 1; // QA: 숨긴 광고가 지워진 예전 저장도 적발 기록·숨김 약속으로 잡는다
  T.rm = (I.real ?? 0) >= 90 ? (T.rm || 0) + 1 : 0; // 이어진 달 수
  if (I.cc?.fmt === "info" && I.mo?.t === s.t) T.sv = (T.sv || 0) + (I.mo.sv || 0);
  { const m = I.lastMeet; if (m && m.size === "big" && m.att >= m.seats) T.full = 1; }
  const nw = IGT.titlesNow(s, I, R, T).filter((id) => T.tt[id] === undefined);
  if (nw.length) { for (const id of nw) T.tt[id] = s.t; if (!T.tm) T.ts = nw[nw.length - 1]; const nm = nw.map((id) => IGT.titleName(id, R)); notes.push(`인별: 칭호 「${nm.join("」 「")}」`); log(s, `인별 칭호 「${nm.join("」 「")}」`, "work"); }
  if (scenes.some((x) => x?.onChoose === "ig_cls") || (s.sceneQ || []).some((x) => x?.onChoose === "ig_cls")) return;
  const again = (q) => q < 0 || s.t - q >= 3; // 장면이 밀려 사라졌으면 석 달 뒤 다시
  if (!T.c1 && RPG.gateDone(R) && Math.max(I.lv || 1, lvOf(I.f || 0)) >= 2 && again(T.q1)) { T.q1 = s.t; scenes.push(clsScene(s, 1)); return; }
  if (T.c1 && !T.c2 && s.t >= T.c1.t && movedOnce(I) && lv5Any(R) && again(T.q2)) { T.q2 = s.t; scenes.push(clsScene(s, 2)); }
}
function clsScene(s, n) {
  const I = s.ins, T = I.rpg.tr, D = IGT.IG_TREE.dirs;
  if (n === 1) {
    const rec = IGT.recDir(I), order = [rec, ...IGT.DIRS.filter((d) => d !== rec)];
    return { kind: "event", tag: "인별그램", title: "기다리는 사람이 생긴 계정" /* 12-22 설계 용어(1차 전직) 뺌 */, onChoose: "ig_cls", cls: 1, dirs: order, rec: 0, best: [0],
      text: `${IGT.CLS_TXT.c1}\n\n프로필 첫 줄에 들어갈 말을 고른다. 고른 쪽이 스킬 트리의 큰 줄기가 되고, 다른 쪽은 세 칸까지만 곁들일 수 있다.`, /* 12-21 재미 손질: 인별 말로 */
      choices: order.map((d) => ({ t: `${D[d].c1}(${D[d].n}) · ${IGT.CLS_TXT.pick[d]}`, eff: {}, text: `프로필 소개 첫 줄을 고쳐 썼다. '${D[d].c1}'.` })) };
  }
  const d = D[T.c1.d];
  return { kind: "event", tag: "인별그램", title: `판을 옮긴 계정 · ${d.c2}`, onChoose: "ig_cls", cls: 2, rec: 0, best: [0], /* 12-21 재미 손질: 제목·본문을 인별 말로, 선택지 둘(효과는 같다) */
    text: `${IGT.CLS_TXT.c2}\n\n프로필 첫 줄이 '${d.c1}'에서 ${jo(`'${d.c2}'`, "으로", "로")} 바뀐다. 스킬 트리에 플랫폼판이 열렸다. 예전 판에서 다져 둔 칸은 이삿짐처럼 같은 자리에 반쯤 풀린 채 와 있다.`,
    choices: [{ t: "새 판의 문법으로 첫 기획서를 다시 쓴다", eff: {}, text: "새 플랫폼의 문법으로 첫 기획서를 다시 썼다." },
      { t: "예전 베스트 아홉 장을 새 판에 맞게 다시 올린다", eff: {}, text: "옛 베스트 아홉 장을 새 비율로 다시 잘라 올렸다. 오래된 팔로워가 먼저 알아봤다." }] };
}
function clsPick(s, i, sc) {
  const I = s.ins, T = I?.rpg?.tr; if (!T) return []; const D = IGT.IG_TREE.dirs;
  if (sc?.cls === 1) { if (T.c1) return []; const d = sc.dirs?.[i] || sc.dirs?.[0] || IGT.recDir(I); TR.classUp1(IGT.IG_TREE, T, d, s.t); log(s, `인별 1차 전직: ${D[d].c1}(${D[d].n})`, "work"); return [`1차 전직: ${D[d].c1}(${D[d].n})`, "스킬 포인트 +1"]; }
  if (sc?.cls === 2) { if (T.c2 || !T.c1) return []; const h = TR.classUp2(IGT.IG_TREE, T, s.t), d = D[T.c1.d]; log(s, `인별 2차 전직: ${d.c2}`, "work"); return [`2차 전직: ${d.c2}`, "스킬 포인트 +1", ...(h.length ? [`반쯤 찍힌 칸 ${h.length}개`] : [])]; }
  return [];
}
// 화면에서 칸 찍기·주방향 바꾸기·칭호 고르기(행동력 없음)
export function treeTake(s, id) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 찍을 수 없어요" };
  const T = s.ins.rpg.tr, h = TR.find(IGT.IG_TREE, id), res = TR.take(IGT.IG_TREE, T, id, treeFree(s));
  if (!res.ok) return { ok: false, msg: res.why === "pt" ? "스킬 포인트가 모자라요" : "지금은 찍을 수 없는 칸이에요" };
  return { ok: true, msg: `「${h.node.n}」 ${h.node.d}` };
}
export function treeDir(s, d) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 바꿀 수 없어요" }; const T = s.ins.rpg.tr;
  const r = TR.setDir(IGT.IG_TREE, T, d); if (!r) return { ok: false, msg: T.c2 ? "2차 전직 뒤에는 주방향을 바꾸지 않아요" : "그대로예요" };
  const D = IGT.IG_TREE.dirs[d]; return { ok: true, msg: `주방향: ${D.n}(${D.c1})${r.back.length ? ` · 옛 주방향 칸 ${r.back.length}개를 되돌려 포인트 +${r.refund}` : ""}` };
}
export function treeTitle(s, id) { if (!treeOn(s)) return { ok: false, msg: "" }; const T = s.ins.rpg.tr; if (id && T.tt[id] === undefined) return { ok: false, msg: "아직 없는 칭호예요" }; T.ts = id || null; T.tm = 1; return { ok: true, msg: id ? `칭호 띠: ${IGT.titleName(id, s.ins.rpg)}` : "칭호 띠를 내렸어요" }; }
// 화면용 묶음
export function treeView(s) {
  if (!treeOn(s)) return null; const T = s.ins.rpg.tr;
  return { def: IGT.IG_TREE, st: T, pts: treePts(s), free: treeFree(s), open: TR.open(IGT.IG_TREE, T, treeFree(s)), sub: TR.subUsed(IGT.IG_TREE, T) };
}
export const titleBand = (s) => { if (!treeOn(s)) return null; const T = s.ins.rpg.tr, ids = Object.keys(T.tt || {}); if (!ids.length) return null; return { cur: T.ts && T.tt[T.ts] !== undefined ? T.ts : null, ids: ids.sort((a, b) => T.tt[a] - T.tt[b]), name: (id) => IGT.titleName(id, s.ins.rpg), how: IGT.titleHow }; };
function treeBot(s) {
  const T = s.ins?.rpg?.tr; if (!T) return; const pref = IGT.SUB_PREF[T.c1?.d] || [];
  for (let g = 0; g < 40; g++) { const id = TR.botPick(IGT.IG_TREE, T, treeFree(s), pref); if (!id) break; TR.take(IGT.IG_TREE, T, id, treeFree(s)); }
}
// ───────── 12-15 묶음 6(IG_RPG_ON): 10년 뒤 — 분야 섞기 · 신분야 개척 · 10년 전 오늘 ─────────
// 숫자는 ig_rpg.js IG_LATE. 상태는 s.ins.rpg.lt(저장 v6). 조건이 맞는 달에 그때 생기고, 화면에 미리 알리지 않는다.
// 장면(신분야 · 10년 전 오늘)은 그 달에 다른 사건 장면이 없을 때만 띄운다(판 변화·라이벌·히든 길·2부 목표 장면과 같은 달에 몰리지 않게).
const LT = () => RPG.IG_LATE;
// 첫 게시물 달·분야를 지난 기록에서(예전 저장): 첫 게시물 달이 있으면 그 달, 없으면 올린 글 수 ÷ 3달
function ltFill(s, I) {
  const R = I.rpg; if (!R) return; if (!R.lt) R.lt = RPG.ltInit(); const L = R.lt; if (L.t0 >= 0) return;
  const ups = (I.posts || 0) + (I.reels || 0);
  if (R.p1 !== null && R.p1 !== undefined && R.p1 >= 0) L.t0 = R.p1; else if (ups > 0) L.t0 = Math.max(0, (s.t || 0) - Math.ceil(ups / 3));
  if (L.t0 >= 0 && !L.f0) L.f0 = I.cc?.topic || null;
}
export const ltAge = (s) => { const L = s.ins?.rpg?.lt; return L && L.t0 >= 0 ? s.t - L.t0 : -1; };
const lv7s = (R) => Object.keys(RPG.FIELDS).filter((f) => RPG.gLv(R, f) >= LT().lv);
// 분야 섞기가 생겼나(컨셉 화면 칩): 인별 10년 + 컨셉 주제 Lv7 + 다른 분야 Lv7
export function mixOpen(s) {
  if (!rpgOn(s)) return false; const I = s.ins, R = I.rpg, tp = I.cc?.topic; if (!R.lt || !tp || !RPG.FIELDS[tp]) return false;
  return ltAge(s) >= LT().age && RPG.gLv(R, tp) >= LT().lv && lv7s(R).some((f) => f !== tp);
}
const mixOn = (s) => { if (!IG_RPG_ON) return false; const I = s.ins, M = I?.rpg?.lt?.mx; return !!M && I.cc?.topic === M.a; };
const nfLive = (s) => { const L = s.ins?.rpg?.lt; return !!(L?.nf && L.mx && L.nf.a === L.mx.a && L.nf.b === L.mx.b && s.ins.cc?.topic === L.mx.a); };
const lateMul = (s) => (nfLive(s) ? RPG.nfMul(s.ins.rpg.lt.nf, s.t) : 1);
const ltPay = (s) => (IG_RPG_ON && nfLive(s) ? 1 + LT().pay : 1); // 끄면 1(곱해도 값이 같다)
// 섞기 시작: 한 축 리브랜딩과 같은 값(그 분야 Lv8 이면 팔로워 손해 없음 · 석 달에 한 번)
export function mixStart(s, b, ka, kb) {
  if (!mixOpen(s)) return { ok: false, msg: "지금은 섞을 수 없어요" };
  const I = s.ins, R = I.rpg, L = R.lt, a = I.cc.topic, Z = LT().start;
  if (L.mx) return { ok: false, msg: "이미 섞는 중이에요" };
  if (!RPG.FIELDS[b] || b === a || RPG.gLv(R, b) < LT().lv) return { ok: false, msg: `섞을 분야는 Lv${LT().lv} 이상이어야 해요` };
  if (!RPG.TAGS[ka] || RPG.fieldOf(ka) !== a || !RPG.TAGS[kb] || RPG.fieldOf(kb) !== b) return { ok: false, msg: "두 분야 꼬리표를 하나씩 골라 주세요" };
  if (s.t - I.rbT < 3) return { ok: false, msg: "리브랜딩한 지 석 달이 안 됐어요(섞기도 리브랜딩)" };
  I.rbT = s.t; const d = RPG.gLv(R, a) >= 8 ? 0 : fLoss(s, Z.fp); I.cons = clamp(I.cons - Z.cons, 20, 100); I.ccAge = Math.min(I.ccAge, Z.age);
  L.mx = { a, b, ka, kb, t: s.t, n: 0 }; L.mxN = (L.mxN || 0) + 1;
  log(s, `인별 분야 섞기: #${RPG.tagName(ka)} × #${RPG.tagName(kb)}`, "work");
  return { ok: true, msg: `분야 섞기: #${RPG.tagName(ka)} × #${RPG.tagName(kb)} · 팔로워 ${d ? `−${fmt(d)}` : "그대로"} · 일관성 ${Math.round(I.cons)}` };
}
export function mixStop(s) { const L = s.ins?.rpg?.lt; if (!rpgOn(s) || !L?.mx) return { ok: false, msg: "섞는 중이 아니에요" }; L.mx = null; return { ok: true, msg: "분야 섞기를 멈췄다. 한 분야로 돌아간다" }; }
export function nfRename(s, nm) {
  const L = s.ins?.rpg?.lt; if (!rpgOn(s) || !L?.nf) return { ok: false, msg: "" };
  const v = String(nm || "").replace(/\s+/g, " ").trim(); if (v.length < 2 || v.length > RPG.IG_LATE.nmax) return { ok: false, msg: `이름은 2~${RPG.IG_LATE.nmax}자로 지어 주세요` };
  L.nf.n = v; return { ok: true, msg: `신분야 이름: '${v}'` };
}
// 화면용 묶음(섞기가 생기기 전에는 null)
export function mixView(s) {
  if (!rpgOn(s)) return null; const I = s.ins, R = I.rpg, L = R.lt; if (!L || (!mixOpen(s) && !L.mx && !L.nf)) return null;
  const nf = L.nf, live = nfLive(s);
  return { open: mixOpen(s), a: I.cc?.topic, bs: lv7s(R).filter((f) => f !== I.cc?.topic), mx: L.mx, nf, live, mn: L.mn || 0, cool: Math.max(0, 3 - (s.t - I.rbT)),
    mk: nf ? Math.round(RPG.nfMarket(s.t - nf.t) * 100) : 0, cp: nf ? RPG.nfCopy(nf, s.t) > 1 : false, mul: live ? +RPG.nfMul(nf, s.t).toFixed(2) : 1, pay: Math.round(LT().pay * 100), vol: LT().vol };
}
// 섞은 글 한 편: 수 · 섞은 분야 경험치 · 망함(석 달에 한 번까지) · 신분야 조건
function mixPosted(s, I, z, vir) {
  const R = I.rpg, L = R.lt, M = L.mx, Z = LT(), out = []; M.n++; L.mn = (L.mn || 0) + 1;
  out.push(`섞은 글 #${RPG.tagName(M.ka)} × #${RPG.tagName(M.kb)}`, ...xpLines(s, M.b, RPG.IG_G.xp.drift));
  if (z < Z.flop.z && s.t - (L.fl ?? -99) >= Z.flop.gap) {
    L.fl = s.t; I.cons = clamp(I.cons - Z.flop.cons, 0, 100); I.fan = clamp(I.fan - Z.flop.fan, 0, 100);
    for (let k = 0; k < Z.flop.wob; k++) imPush(R, "x");
    out.push(`섞은 글이 망했다: "이 계정 원래 뭐 하던 데예요?" · 일관성 −${Z.flop.cons} · 팬심 −${Z.flop.fan} · 계정 이미지가 흔들렸다`);
  }
  if (!L.nf && !L.nq && (vir || M.n >= Z.born.posts)) L.nq = 1;
  return out;
}
const busyMonth = (s, scenes) => scenes.some((x) => x?.kind === "event") || (s.sceneQ || []).some((x) => x?.kind === "event" && x.tag === "인별그램");
function lateTick(s, notes, scenes) {
  const I = s.ins, R = I.rpg, L = R.lt; if (!L) return;
  if (L.t0 < 0 && R.p1 !== null && R.p1 !== undefined && R.p1 >= 0) { L.t0 = R.p1; L.f0 = L.f0 || I.cc?.topic || null; }
  else if (L.t0 < 0 && (I.posts || 0) + (I.reels || 0) > 0) { L.t0 = s.t; L.f0 = L.f0 || I.cc?.topic || null; } // 12-15 묶음 5·6 QA: 글 0편으로 켠 계정도 첫 글 달부터
  if (L.mx && I.cc?.topic !== L.mx.a) { L.mx = null; notes.push("인별: 주제가 바뀌어 분야 섞기를 멈췄다"); } // 12-15 묶음 5·6 QA: 주제가 바뀌는 모든 길
  if (!L.seen && mixOpen(s)) { L.seen = 1; notes.push("인별: 컨셉 화면에 '분야 섞기'가 생겼다"); log(s, "인별: 분야 섞기", "work"); }
  if (L.nf && !L.nf.cpN && s.t >= L.nf.cp) { L.nf.cpN = 1; notes.push(`인별: '${L.nf.n}' 결로 올리는 계정이 하나둘 늘었다`); }
  if (busyMonth(s, scenes) || scenes.some((x) => x?.onChoose === "ig_late") || (s.sceneQ || []).some((x) => x?.onChoose === "ig_late")) return;
  if (L.nq && !L.nf && L.mx && s.t - (L.nqT ?? -99) >= 3) { L.nqT = s.t; scenes.push(nfScene(s)); return; }
  const age = ltAge(s), y = Math.floor(age / 12), y0 = Math.floor(LT().age / 12), ev = Math.max(1, LT().ago.every || 1), due = y0 + Math.floor((y - y0) / ev) * ev; // 12-16 밸런스: 해마다 → every 해마다(10·15·20년). 그해 내내 다른 장면에 밀렸으면 다음 조용한 달에 온다(제목은 그때 햇수)
  if (age >= LT().age && due > (L.ag || 0) && (R.p1 !== null && R.p1 !== undefined)) { L.ag = y; scenes.push(agoScene(s, y)); }
}
function nfScene(s) {
  const M = s.ins.rpg.lt.mx, nm = RPG.nfNames(M.ka, M.kb);
  return { kind: "event", tag: "인별그램", title: "신분야 개척", onChoose: "ig_late", lt: "nf", names: nm, rec: 0, best: [0],
    text: `#${RPG.tagName(M.ka)} × #${RPG.tagName(M.kb)}. 섞어 올린 글 아래에 처음 보는 말이 달렸다. "이런 계정 또 없어요? 이 장르 이름이 뭐예요?" 찾아봤다. 이 결로 올리는 계정은 나 하나다.\n\n이름을 붙이면 그게 이 분야의 이름이 된다.`,
    choices: nm.map((n) => ({ t: `${jo(`'${n}'`, "이라고", "라고")} 부른다`, eff: {}, text: `프로필 소개에 한 줄을 더했다. '${n}'.` })) };
}
// 12-16 밸런스: 올 때마다 다른 글(첫 번째 · 두 번째 · 세 번째부터). 본문 b(y 햇수, f 첫 게시물 분야 이름, mv 플랫폼을 옮긴 적) · 고른 뒤 글 r[다시 올린다, 나란히 올린다, 덮는다]
const AGO_TXT = [
  { b: (y, f) => `알림이 하나 떴다. "${y}년 전 오늘의 게시물을 돌아보세요." 첫 게시물이다. ${f ? `${f} 사진 한 장, ` : ""}지금 보면 서툰 캡션. 그날 좋아요를 눌러 준 아이디 몇 개는 아직도 낯익다.`,
    r: ["\"이때부터 봤어요\" 댓글이 줄줄이 달렸다.", "같은 구도, 다른 솜씨. 두 장 사이에 시간이 보였다.", "그날 밤 오랜만에 처음 계정을 만든 이유를 떠올렸다."] },
  { b: (y, f) => `알림이 또 떴다. "${y}년 전 오늘의 게시물을 돌아보세요." 그 첫 게시물이다. 이번에는 댓글 창부터 열어 봤다. 그때 댓글을 달던 아이디 가운데 몇은 프로필 사진이 비어 있고, 몇은 지금도 새 글마다 제일 먼저 온다.${f ? ` ${f} 사진 한 장으로 시작한 계정이 여기까지 왔다.` : ""}`,
    r: ["\"아직도 하시네요\" 오래된 아이디들이 댓글 창에 모였다.", "두 장을 붙여 놓으니 구도는 그대로인데 빛을 다루는 손이 달라져 있었다.", "휴대폰을 엎어 두고 그때 쓰던 캡션 말투를 한참 떠올렸다."] },
  { b: (y, f, mv) => `"${y}년 전 오늘의 게시물을 돌아보세요." 이 알림도 이제 낯설지 않다. 첫 게시물은 화질부터 요즘 것이 아니다. ${mv ? "플랫폼을 옮길 때마다 이 한 장은 빠뜨리지 않고 챙겨 왔다. " : ""}캡션 끝에 붙인 해시태그 다섯 개가 그 시절 그대로다.`,
    r: ["처음 보는 아이디들이 물었다. \"이게 첫 글이에요?\" 오래된 아이디들이 대신 답했다.", "나란히 놓은 두 장 아래에 \"이 계정이랑 같이 나이 먹었어요\"라는 댓글이 달렸다.", "저장만 눌러 두었다. 이 한 장은 다시 올리지 않아도 남는다."] },
];
function agoScene(s, y) {
  const I = s.ins, L = I.rpg.lt, f0 = L.f0, far = !!(f0 && I.cc?.topic && !RPG.isNear(f0, I.cc.topic)), A = LT().ago;
  const X = AGO_TXT[Math.min(AGO_TXT.length - 1, L.agN || 0)]; // 지금까지 본 수로 고른다
  return { kind: "event", tag: "인별그램", title: `${y}년 전 오늘`, onChoose: "ig_late", lt: "ago", far, rec: 0, best: [0],
    text: `${X.b(y, f0 ? RPG.fieldN(f0) : "", (I.pf?.n || 0) >= 1)}${far ? " 지금 계정과는 결이 꽤 다르다." : ""}`,
    choices: [
      { t: `그 글을 다시 올린다 ⚡${A.ap}`, eff: {}, text: X.r[0] },
      { t: `그때와 지금을 나란히 올린다 ⚡${A.ap}`, eff: {}, text: X.r[1] },
      { t: "혼자 보고 덮는다", eff: {}, text: X.r[2] },
    ] };
}
function latePick(s, i, sc) {
  const I = s.ins, L = I?.rpg?.lt; if (!L) return []; const A = LT().ago, out = [];
  if (sc?.lt === "nf") {
    if (L.nf || !L.mx) return []; const M = L.mx, n = sc.names?.[i] || sc.names?.[0] || RPG.nfNames(M.ka, M.kb)[0];
    const at = LT().cp.at, cp = s.t + at[0] + (hashStr(`${I.seed || 7}:nfcp`) % (at[1] - at[0] + 1));
    L.nf = { n, a: M.a, b: M.b, ka: M.ka, kb: M.kb, t: s.t, cp, cpN: 0 }; L.nq = 0; log(s, `인별 신분야 개척: '${n}'`, "work");
    return [`신분야 '${n}' · 시장 ${Math.round(LT().mk.from * 100)}%에서 시작`, `이 분야로 섞는 동안 협찬 단가 +${Math.round(LT().pay * 100)}%`];
  }
  if (sc?.lt === "ago") {
    L.agN = (L.agN || 0) + 1;
    if (i === 0 || i === 1) {
      s.ap = Math.max(0, (s.ap || 0) - A.ap); const fp = i === 0 ? A.fp : A.side.fp, g = addF(s, fGain(s, fp, A.fcap));
      out.push(`팔로워 +${fmt(g)}`); I.fan = clamp(I.fan + (i === 0 ? A.fan : A.side.fan), 0, 100); out.push(`팬심 +${i === 0 ? A.fan : A.side.fan}`);
      if (i === 0) { out.push(...realAdd(s, A.real)); if (sc.far) { I.ctrv = clamp(I.ctrv + A.ctrv, 0, 100); out.push(`그때 글이 지금 컨셉과 달라 캡처가 돌기 시작했다 · 논란 +${A.ctrv}`); } }
      else { I.cons = clamp(I.cons + A.side.cons, 0, 100); out.push(`일관성 +${A.side.cons}`); }
    } else { s.mental = clamp(s.mental + A.mental, 0, 100); out.push(`멘탈 +${A.mental}`); }
    return out;
  }
  return [];
}
function lateBot(s) {
  if (!LT().bot || !mixOpen(s)) return; const I = s.ins, R = I.rpg, L = R.lt; if (L.mx || s.t - I.rbT < 3) return;
  const a = I.cc.topic, b = lv7s(R).filter((f) => f !== a).sort((x, y) => (R.gxp[y] || 0) - (R.gxp[x] || 0))[0]; if (!b) return;
  const tagOf = (f) => { const c = {}; for (const x of R.note) if (x.f === f) c[x.k] = (c[x.k] || 0) + 1; return Object.keys(c).sort((p, q) => c[q] - c[p])[0] || `${f}.${Object.keys(RPG.FIELDS[f].tags)[0]}`; };
  mixStart(s, b, tagOf(a), tagOf(b));
}
// 봇(sim/balance_bot.mjs 인별 봇 맨 앞 한 줄): 첫 게시물 전에는 촬영, 그 뒤에는 이번 달 남은 약속만큼 맞는 카드가 없을 때만 촬영.
// 스위치가 꺼져 있으면 rnd 를 건드리지 않고 false(봇 출력이 그대로)
export function rpgBot(s, tryA, rnd, c) {
  if (!IG_RPG_ON || !s.sj?.active?.includes("insta") || s.pending) return false;
  const I = ens(s); if (!I?.cc || !I.rpg || banned(s)) return false;
  const R = I.rpg, tp = I.cc.topic;
  lateBot(s); // 12-15 묶음 6: 조건이 맞으면 분야 섞기(행동력·난수 안 씀)
  treeBot(s); // 12-15 묶음 5: 쌓인 포인트를 간단한 차례로 찍는다(행동력·난수 안 씀)
  // 12-14 묶음 2: 영상(행동력 없음)은 벽 앞 분야의 공부 칸이 비었으면 거기, 남으면 컨셉 분야(벽 앞이면 안 본다). 벽 앞이면 분야 모임 · 그 장소 촬영으로 재료를 모은다
  const wf = wallsNow(s)[0], W = wf ? wallInfo(s, wf) : null, miss = (k) => !!W && !W.wait && W.slots.some((x) => x.k === k && !x.ok);
  if (miss("b") && videoLeft(s) > 0) watchVideo(s, wf);
  for (let k = 0; k < RPG.IG_G.bot.video && videoLeft(s) > 0 && RPG.FIELDS[tp] && !RPG.atWall(R, tp); k++) watchVideo(s, tp);
  if (W && !W.wait && RPG.gateDone(R) && s.hp >= 30 && (upsThisMonth(s) >= needOf(s) || (s.ap || 0) >= postAp(s) + 1)) {
    if (miss("r") && W.n !== 1 && R.mt !== s.t && tryA(s, "in_meet", wf)) return true;
    if (miss("e") && RPG.shootLeft(R, s.t) > 0) { const P = RPG.IG_WALL[wf].ex.map((id) => RPG.SPOT[id]).find((x) => x && spotOpen(s, x) && (x.ap || 1) === 1 && spotCost(s, x) <= Math.max(0, (s.cash || 0) - 50)); if (P && tryA(s, "in_shoot", P.id)) return true; }
  }
  if (RPG.shootLeft(R, s.t) <= 0) return bookBot(s, tryA, tp);
  { const ma = memeAge(s), M = ma >= 0 && ma <= 1 ? RPG.MEME[R.mm.id] : null; // 12-15 묶음 3: 내 분야 밈이 뜨면(뜬 달·둘째 달) 그 꼬리표가 나오는 장소에서 한 번 더 찍는다
    if (M && M.tags.length && M.f.includes(tp) && R.note.length < RPG.IG_RPG.noteMax && s.hp >= 30 && (s.ap || 0) >= postAp(s) + 1 && !R.note.some((x) => M.tags.includes(x.k))) {
      const mt = openSpots(s).filter((P) => (P.ap || 1) === 1 && spotCost(s, P) <= Math.max(0, (s.cash || 0) - 50) && RPG.spotTags(P, (s.fam?.kids || []).length > 0).some((k) => M.tags.includes(k)));
      if (mt.length && tryA(s, "in_shoot", mt[Math.floor(rnd() * mt.length)].id)) return true; } }
  if (RPG.gateDone(R)) {
    const ups = upsThisMonth(s), need = needOf(s), have = R.note.filter((x) => x.f === tp).length;
    if (have >= Math.max(1, need - ups)) return bookBot(s, tryA, tp);
    if (ups < need && (s.ap || 0) < postAp(s) + 1) return false; // 올리기 행동력은 남긴다
    if (s.hp < 30) return false;
    if (R.note.length >= RPG.IG_RPG.noteMax) { const w = R.note.filter((x) => x.f !== tp).sort((a, b) => a.st - b.st || a.t - b.t)[0]; if (!w) return false; dropCard(s, w.id); } // 노트가 다른 분야 카드로 차면 별 낮은 것부터 지운다
  }
  const L = openSpots(s).filter((P) => (P.ap || 1) === 1 && spotCost(s, P) <= Math.max(0, (s.cash || 0) - 50));
  let fit = L.filter((P) => RPG.spotTags(P, (s.fam?.kids || []).length > 0).some((k) => RPG.fieldOf(k) === tp));
  if (RPG.IG_G4.botCb) { const cc = I.cc, A = RPG.IG_COMBOS.filter((c) => c.f === tp && c.tone === cc.tone && (c.fmt === cc.fmt || c.fmt === "reels")).map((c) => c.k), F2 = fit.filter((P) => RPG.spotTags(P, (s.fam?.kids || []).length > 0).some((k) => A.includes(k))); if (F2.length) fit = F2; } // 12-15 묶음 4 측정용(IGG4 botCb): 조합을 노리는 봇은 명조합 꼬리표가 나오는 장소로. 기본은 꺼짐
  const pick = (A) => A[Math.floor(rnd() * A.length)];
  const P = fit.length && rnd() < RPG.IG_RPG.bot.fit ? pick(fit) : L.length ? pick(L) : null; if (!P) return false;
  return tryA(s, "in_shoot", P.id);
}

// 12-15 묶음 7: 봇이 안 쓰던 '분야 책' — 이번 달 약속을 채웠고 행동력이 2 이상 남으면, 벽 앞이 아닌 컨셉 분야 책을 한 번(달 2번 한도 안)
function bookBot(s, tryA, tp) {
  const R = s.ins.rpg; if (!RPG.IG_G.bot.book || !RPG.FIELDS[tp] || RPG.atWall(R, tp) || bookLeft(s) <= 0) return false;
  if (upsThisMonth(s) < needOf(s) || (s.ap || 0) < 2 || s.hp < 50) return false;
  return tryA(s, "in_book", tp);
}

// ───────── 시뮬 봇용 자동 처리 ─────────
// 쓰는 법: 봇의 인별 차례마다 const a = INS.autoPlay(s, r, { smart: true }); if (a && tryA(s, a.id, a.arg)) return true;
//   - 처음 부를 때 컨셉·약속을 정하고, DM(공짜)은 그 자리에서 답한다. 할 행동 하나({ id, arg })를 돌려준다. 할 게 없으면 null.
//   - smart:false 는 컨셉을 막 고르고(숨은 수요 무시) 약속을 덜 지키는 봇.
//   - 장면 선택: sc.onChoose === "ig_ev" 이면 INS.pickFor(s, sc) 번호를 고른다.
export function autoPlay(s, r, opt = {}) {
  const I = ens(s), smart = opt.smart !== false;
  const rr = r || makeRng({ v: hashStr(s.t + ":" + I.posts + ":" + I.reels + ":" + I.seed) });
  if (!I.cc) {
    if (smart) setConcept(s, bestConcept(s));
    else setConcept(s, { topic: rr.pick(Object.keys(TOPICS)), tone: rr.pick(Object.keys(TONES)), fmt: rr.pick(Object.keys(FMTS)), face: rr.pick(Object.keys(FACES)) });
    setPlan(s, smart ? 3 : rr.pick([2, 3, 5]));
  }
  if (smart) { // 멘탈에 맞춰 약속 조절
    if (s.mental < 35 && I.plan > 2) setPlan(s, I.plan === 5 ? 3 : 2);
    else if (s.mental > 75 && I.plan === 2 && I.tired < 6) setPlan(s, 3);
    if (I.insT !== s.t) viewInsight(s);
  }
  for (const d of (I.dm || []).filter((x) => !x.done)) { // DM: 공짜로 그 자리에서
    const i = d.k === "fan" ? (s.hp > 30 ? 0 : 1) : d.k === "scam" ? (smart ? 1 : rr.chance(0.3) ? 0 : 1) : d.k === "deal" ? 0 : d.k === "revise" ? (smart ? 1 : 0) : d.k === "hidead" ? (smart ? 1 : rr.chance(0.5) ? 0 : 1) : d.k === "celeb" ? 0 : 0;
    dmAnswer(s, rr, d.id, i);
    if (s.pending) return null; // 콜라보 장면이 열렸다: 봇이 장면부터 처리
  }
  if (smart) { // 부계정: 계정이 커지고 멘탈 여유가 있으면 키운다
    if (!I.sub.on && I.f >= 10000 && s.mental >= 50) setSub(s, true);
    else if (I.sub.on && s.mental < 35) setSub(s, false);
  }
  if (banned(s)) return null;
  // 챌린지(11-26): 이사가 오면 IGMV 달(기본 6) 버티다 갈아탄다. 막 하는 봇은 1년 반 버틴다
  if (holding(s) && holdM(s) >= (opt.mvWait ?? (smart ? IGMV : 18))) moveNow(s);
  if (smart && IPL.IG_PLAT_ON && !s.pending) { IPL.adBot(s, plH(s)); if (s.pending) return null; } // 12-19 적응 과제(끝내면 화보 장면이 열린다)
  if (!can(s, "in_engage")) return { id: "in_engage", arg: smart ? autoPicks(s, rr, true) : undefined };
  if (upsThisMonth(s) < needOf(s) && !(smart === false && rr.chance(0.25))) return { id: "in_post", arg: smart || I.cons > 40 ? (smart ? IPL.botArg(s, plH(s)) : "on") : rr.pick(["on", "drift", "off"]) }; // 12-19 똑똑한 봇은 후보 카드를 고른다
  // 챌린지: 신뢰도가 낮으면 두 달에 한 번쯤 현장 촬영(약속을 채운 뒤, 행동력이 남을 때)
  if (smart && realOn(s) && I.real < 65 && s.t % 2 === 0 && upsThisMonth(s) >= needOf(s) && !canShoot(s)) fieldShoot(s);
  const fitO = (I.offers || []).find((o) => o.fit);
  if (fitO) return { id: "in_deal", arg: fitO.id };
  if ((I.offers || []).length && (!smart || I.cons >= 78)) return { id: "in_deal", arg: I.offers[0].id };
  if (!can(s, "in_gong")) return { id: "in_gong" };
  return null;
}
// 봇용: 피드의 '팬 모임 열기'를 대신 누를 때(조건이 되면 장면을 돌려준다. 봇은 열지 않아도 이벤트로 가끔 온다)
export function autoMeet(s) { return canMeet(s) ? null : fanMeetScene(s); }
// 숨은 값 없이 '감'으로 고르는 좋은 컨셉(내 취미·투잡·매력·회사 사정 반영)
export function bestConcept(s) {
  let best = null, bv = -1;
  for (const topic of Object.keys(TOPICS)) for (const tone of Object.keys(TONES)) for (const fm of Object.keys(FMTS)) for (const face of Object.keys(FACES)) {
    const cc = { topic, tone, fmt: fm, face }, m = market(s, cc, false); let v = spF(m) * Math.sqrt(m.d);
    const T = TOPICS[topic]; if ((T.hobby && (s.hb?.joined || []).some((h) => T.hobby.includes(h))) || (T.job && s.sj?.active?.includes(T.job))) v *= 1.1;
    if (face === "face") v *= company(s) ? 0.9 : 1 + Math.max(0, (s.st.charm || 0) - 40) / 400;
    if (FMTS[fm].ap > 1) v *= 0.85; // 품이 크면 약속 지키기 어렵다
    if (v > bv) { bv = v; best = cc; }
  }
  return best;
}

// ───────── 시험용(#auto6-instatest) ─────────
export function testInbox(s, r) { const I = ens(s); I.inbox = makeInbox(s, r, s.t); return I.inbox; }
export function testDm(s, r, k, oid) { const I = ens(s); if (k === "hidead") { if (!I.offers.length) addOffer(s, r); return addDm(s, r, k, { oid: oid ?? I.offers[0].id }); } if (k === "celeb") { const who = Object.keys(CELEBS).find((id) => CHAR[id]) || "s001"; return addDm(s, r, "celeb", { who, tx: CELEB_TX[who] }); } if (k === "revise" && !I.offers.length) addOffer(s, r); return addDm(s, r, k); }
// 특이 요소 시험: 장면 3종(팬 모임·정지·적발)을 강제로 만든다
export function testF30(s, r, k) {
  const I = ens(s);
  if (k === "meet") { I.f = Math.max(I.f, 12000); I.fan = Math.max(I.fan, 85); I.meetT = -99; return fanMeetScene(s); }
  if (k === "ban") { I.f = Math.max(I.f, 9000); return banScene(s); }
  if (k === "ad") { if (!I.hidAds.length) I.hidAds.push({ t: s.t, p: 1, pay: Math.round(dealPay(s) * F30.ad.mul), nm: "시험 브랜드" }); return adCaughtScene(s); }
  return null;
}
export function testScenes(s, r) {
  const I = ens(s); const keep = JSON.stringify({ ev: I.ev, scamClick: I.scamClick, tired: I.tired });
  I.tired = 20; I.scamClick = 1; if (!I.trend) I.trend = { topic: I.cc.topic, fmt: I.cc.fmt, next: s.t + 6, n: 0 };
  const out = evList(s, r).map((e) => { try { return e.mk(); } catch (x) { console.warn("[인별 시험]", e.id, x); return null; } }).filter(Boolean);
  out.push(trendScene(s), collabScene(s, r, "s003"), brandScene(s), adCaughtScene(s), pfWarnScene(s), pfMoveScene(s), aiFloodScene(s));
  const sv = { cons: I.cons, cc: { ...I.cc }, eraT: I.eraT }; I.cons = 90; I.cc.topic = I.trend.topic; I.ccAge = 6; I.eraT = -99; I.f = Math.max(I.f, 5000);
  let era = null; for (let g = 0; g < 200 && !era; g++) era = eraJackpot(s, r);
  Object.assign(I, { cons: sv.cons, cc: sv.cc }); sync(I); if (era) out.push(era);
  Object.assign(I, JSON.parse(keep));
  return out;
}
