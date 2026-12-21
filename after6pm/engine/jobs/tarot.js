// 타로 보드: "카드보다 상담이 본업."
// 연습 노트 → 온라인 텍스트 리딩(재능마켓) → 플리마켓·카페 부스 → 단골과 예약 대기.
// 돈은 문의(큐)를 내가 직접 읽어야 들어온다. 연말·연초에 문의가 몰리고, 리딩마다 멘탈이 깎인다.
// 규약: engine/jobs/README.md
import * as D from "../defs.js";
import { addMoney, log, won, gainStat, mod, pushUnl, creditRoom, addLoan, jo } from "../core.js"; /* 12-22 jo: 전직 간판 조사 */
import * as SYN from "../syn.js";
import * as MGP from "../mg_phase.js"; // 12-19 미니게임 페이즈(논란 사건. 함수 안에서만 쓴다)
import * as SJ from "../sj.js"; // 초반 고생 배율(ramp)
import * as UND from "../und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 0 · false)
import * as TRR from "../tr_rpg.js"; // 12-15 상담 주제 RPG(숨김 스위치 TR_RPG_ON, 기본 꺼짐). 끄면 아래 rpg 줄은 모두 건너뛴다
import * as TREE from "../tree.js"; // 12-15 주제 RPG 묶음 5-2: 공통 스킬 트리 틀(찍기·반쯤 칸·효과 합)
import * as TT from "../tr_tree.js"; // 12-15 묶음 5-2: 타로 트리 데이터

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r1 = (x) => Math.round(x * 10) / 10;
const act = (s, k) => !!s.sj?.active?.includes(k);
const company = (s) => !(s.co?.quit || s.co?.fired);
export const rpgOn = (s) => TRR.TR_RPG_ON && !!s?.tarot?.rpg; // 12-15 상담 주제 RPG
// 12-15 묶음 5-2: 스킬 트리 효과(찍은 칸의 같은 키 합). 끈 판·트리 없는 판은 0 이라 모든 식이 그대로다. 키마다 읽는 곳은 한 곳(tr_tree.js KEYS)
export const tx = (s, k) => { const T = TRR.TR_RPG_ON ? s?.tarot?.rpg?.tr : null; return T ? TREE.fx(TT.TR_TREE, T, k) : 0; };
// 전문 분야 배율(lead·unit): 끈 판은 NICHES 그대로, 켠 판은 간판 주제(TOPICS) 값
const nicheX = (s, k) => { const T = s.tarot, f = rpgOn(s) ? T.rpg.focus : null; return f && TRR.TOPICS[f] ? TRR.TOPICS[f][k] : NICHES[T.niche][k]; };

// ───────── 단계(기획 데이터 levels) ─────────
// need = 그 단계에 오르는 조건, open = 그 단계에서 열리는 것
export const LV = [
  { n: "연습 노트의 리더", need: "시작", open: "덱 1개 · 연습 노트 · 지인 무료 리딩" },
  { n: "무료 리딩 이벤트", need: "연습 노트 20건", open: "오늘의 카드 채널 · 선착순 무료 리딩(DM)" },
  { n: "단골 있는 리더", need: "무료 리딩 10건 · 후기 10개", open: "유료 텍스트 리딩(1장 5천·3장 1만) · 플리마켓·카페 부스" },
  { n: "니치 전문 리더", need: "유료 누적 100건 · 재구매율 20%", open: "통화 상담(30분 3만) · 꼬리 질문 · 전문 분야 · 월 구독 · 리딩 키트 · 위탁" },
  { n: "타로 브랜드", need: "한 달 매출 150만 · 전문 분야 확정", open: "예약제 · 상담실 · 워크숍 · 굿즈" },
];
export const NICHES = {
  love: { n: "연애·재회", lead: 1.1, unit: 1.0, d: "문의 많음 · 감정 소모 큼" },
  career: { n: "퇴사·이직", lead: 0.9, unit: 1.25, d: "문의 적고 단가 높음 · 회사 경험이 무기" },
  money: { n: "금전·사업", lead: 0.85, unit: 1.3, d: "단가 최고 · 엇나가면 항의 큼" },
};
export const PRICES = [
  { n: "입문가", m: 0.7, d: "문의 +30%" },
  { n: "표준", m: 1, d: "" },
  { n: "프리미엄", m: 1.5, d: "후기·평판이 받쳐야 함" },
];
// 11-28 업의 이해도 효과(스위치 UND_ON). 전문(600): 손님이 단골로 남을 확률 ×reg · 단골의 재문의 ×rep. 장인(1,000): 가격 넷째 단계 '심층 리딩'이 열린다(평판이 받쳐야 문의가 남는다)
export const TR_UND = { reg: 1.1, rep: 1.05, deep: { n: "심층 리딩", m: 2, d: "평판이 높아야 문의가 남아요", lo: 0.3, hi: 0.7, per: 250 } };
if (typeof process !== "undefined" && process.env?.TRU) Object.assign(TR_UND, JSON.parse(process.env.TRU)); // 봇 시험용
export const undFx = (s) => ({ on: UND.jobs().includes("tarot"), v: UND.score(s, "tarot"), pro: UND.at(s, "tarot", UND.TH.전문), deep: UND.at(s, "tarot", UND.TH.장인) });
export const priceList = (s) => (UND.at(s, "tarot", UND.TH.장인) ? [...PRICES, TR_UND.deep] : PRICES);
export const priceIx = (s) => clamp(s.tarot.price | 0, 0, priceList(s).length - 1); // 장인에서 고른 넷째 단계는 스위치가 꺼지면 프리미엄으로 읽는다
// 달별 문의 배수: 연말·연초 몰림, 2월 정적
export const SEASON = [1.7, 0.65, 0.9, 0.95, 0.95, 0.9, 0.85, 0.9, 1.0, 1.05, 1.2, 1.8];
// 11-21 밸런스(10개 투잡 공통 비교, 기획 tarot.json: 중위 월 40만·p75 80만·p95 300만).
// 원래: 문의 상한 [6, 12, 34, 52, 80], 텍스트 평균 단가 0.8·통화 섞이면 1.4 → 3년 차 중앙 월 69만, 10년 차 201만.
export const TR_BAL = { leadCap: [6, 12, 30, 44, 66], unitText: 0.7, unitCall: 1.25 };
const LEAD_CAP = TR_BAL.leadCap;
// v4.28 특이 요소(f30). 효과 크기는 여기 숫자만 바꾸면 된다
export const TR_F30 = {
  // 매일 찾아오는 단골: 단골 reg명 이상·gap달 간격으로 등장. 계속 받으면 매달 pay건 × 단가, 멘탈 −(drain + drainUp×달수, 상한 drainMax), 가족 항의 확률 famP + famUp×달수
  heavy: { reg: 3, gap: 18 /* 12-02 10 → 18달(같은 손님 장면 반복) */, p: 0.35, pay: 16, drain: 2, drainUp: 0.4, drainMax: 8, cutRep: 3, refRep: 4, refMent: 3, famP: 0.04, famUp: 0.01, famRep: 8 },
  // 적중 기록부: 이번 달 읽은 건의 share 만큼 결과가 돌아온다. 맞히면 입소문(buzz, 문의 +%), 빗나가면 평판 −. 말투(style)마다 배수
  style: {
    0: { n: "애매하게", d: "빗나가도 안전 · 재방문 ↓", buzz: 0.4, miss: 0.3, lead: 0.93, churn: 1.4 },
    1: { n: "균형 있게", d: "가능성과 조건으로", buzz: 1, miss: 1, lead: 1, churn: 1 },
    2: { n: "단정적으로", d: "맞히면 입소문 ↑↑ · 빗나가면 악평", buzz: 1.7, miss: 1.8, lead: 1, churn: 0.85 },
  },
  hit: { share: 0.15, base: 0.45, perSense: 1 / 400, perRep: 1 / 500, lo: 0.3, hi: 0.78, buzzPer: 1.2, buzzMax: 25, decay: 0.8, missRep: 0.8, follow: 15 },
  // 수능·신년 운세 대목: 10월에 패키지 준비 결정 → 11·12·1월 문의 ×lead(수능 응원까지 하면 11월 ×suneung), 한 번에 읽는 양 ×cap, 단가 ×unit
  peak: { cost: 15, ap: [1, 2], cap: 1.5, unit: 1.2, lead: 1.15, suneung: 1.3 },
};
const pkOn = (s) => { const T = s.tarot; return !!T?.pk && [11, 12, 1].includes(s.cal) && s.t - T.pk.t <= 4; };
export const peakOn = pkOn;
const STREAMS = { inc: ["타로 상담료", "타로 부스", "타로 구독", "타로 키트·굿즈"], exp: ["타로 수수료", "타로 비용", "타로 상담실"] };

const DEF = () => ({
  v: 1, lv: 1, brand: false, notes: 0, free: 0, reviews: 0, paid: 0, reads: 0, regulars: 0, rep: 30, follow: 0,
  niche: null, price: 1, tail: false, boundary: false, subOn: false, subs: 0, kits: 0, kitProg: 0, kitAge: [],
  room: "none", agent: false, bot: false, empathy: false, series: false, partner: false,
  queue: 0, wait: 0, leads: 0, repeatLeads: 0, rebuy: 0, served: 0, gross: 0, cardN: 0, practN: 0, boothT: -99,
  waitM: 0, goodM: 0, peak: 0, witch: 0, bSeen: 0, seen: [], evT: -99, started: -1, months: 0,
  hist: [], kh: [], rh: [], last: null,
  hv: null, hvT: -99, style: 1, styleSeen: false, hitN: 0, missN: 0, buzzH: 0, pk: null, pkAsk: -99,
});

// ───────── 계산 도우미(화면에서도 씀) ─────────
export const callsOn = (T) => T.lv >= 4;
// ── 12-17 성장형(대표 "명성과 실력이 올라가서 돈버는 투잡"): 돈 받고 본 상담이 쌓일수록 1회 값이 오른다(lo → hi, n 건마다 남은 몫의 1/e). 초반은 덜 받고 후반은 더 받는다 ──
//   끄기: 봇 CURVE=0 · 주소 -curveoff. 손잡이 TRF=JSON. 저장 칸 없음(T.paid 를 읽는다)
export const TR_FAME = { on: D.CURVE_ON, lo: 0.5, hi: 1.3, n: 2000, cr: { on: true, from: 24, p: 0.05, gap: 14, mo: 4, k: 0.55 } }; /* 12-17 대표 "가격과 위기로 35~40%": hi 1.6 → 1.3 + 논란 바람 → 2회차 봇 80판 11 · 76 · 192 · 257 · 319 · 313만, 파이어 45 → 38%(hi 1.4 · 약한 바람은 34%) */ /* 12-17 cr: 논란 바람(타로 시작 24달 뒤부터, 달마다 p, 지난 바람 뒤 gap달 쉬고, mo달 동안 새 문의 × k · 단골은 그대로) */ /* 2회차 봇 60판: 11 · 82 · 209 · 294 · 371 · 364만, 파이어 42%(끔 16 · 119 · 207 · 237 · 260 · 237) */ if (typeof process !== "undefined" && process.env?.TRF) Object.assign(TR_FAME, JSON.parse(process.env.TRF));
export const crK = (T) => (TR_FAME.on && TR_FAME.cr?.on && (T?.crT || 0) > 0 ? TR_FAME.cr.k : 1);
export const fameK = (T) => (TR_FAME.on ? TR_FAME.lo + (TR_FAME.hi - TR_FAME.lo) * (1 - Math.exp(-(T?.paid || 0) / TR_FAME.n)) : 1);
export function unitPrice(s) {
  const T = s.tarot; if (T.lv < 3) return 0;
  const base = (callsOn(T) ? TR_BAL.unitCall : TR_BAL.unitText) * D.sideK("tarot", T.lv); // 텍스트 1장 0.5·3장 1.0 → 통화 30분 3만이 섞이면 평균(TR_BAL)
  return r1(base * priceList(s)[priceIx(s)].m * (T.niche ? nicheX(s, "unit") : 1) * (T.room === "lease" ? 1.3 : T.room === "hourly" ? 1.1 : 1) * (T.brand ? 1.25 : 1) * (pkOn(s) ? TR_F30.peak.unit + tx(s, "pkUnit") : 1) * SYN.pi(s) * fameK(T) * (rpgOn(s) ? rpgUnit(s) * setMix(s).p : 1)); // 묶음 3: 상담 세트(스프레드 건당 값 · 찰떡 · 명조합) // 12-15 주제 RPG: Lv7 그 주제 건당 값
}
export function capPerRead(s, boost = 1) {
  const T = s.tarot;
  return Math.max(1, Math.round((5 + (s.st.talk || 0) / 25) * boost * (callsOn(T) ? 0.75 + tx(s, "callV") : 1) * (s.fullJob === "tarot" ? 1.15 : 1) * (pkOn(s) ? TR_F30.peak.cap : 1) * (rpgOn(s) ? setMix(s).v : 1)) + tx(s, "cap")); // 12-15 주제 RPG 묶음 3: 스프레드 한 번에 읽는 양
}
export function drainPer(s) {
  const T = s.tarot;
  return (callsOn(T) ? 0.5 : 0.32) * (T.boundary ? 0.65 : 1) * (T.tail ? 1.15 : 1) * (rpgOn(s) && T.niche && TRR.TOPICS[T.rpg.focus] ? TRR.TOPICS[T.rpg.focus].dr : T.niche === "love" ? 1.15 : 1) * mod(s, "trDrain", 1) * (rpgOn(s) ? rpgDrain(s) : 1);
}
const feeRate = (T) => (T.brand ? 0.1 : 0.18) * (T.room === "lease" ? 0.5 : 1); // 재능마켓 수수료(대면 상담은 수수료 없음)
function priceDemand(s, T) { const p = priceIx(s), X = TR_UND.deep; return p === 0 ? 1.3 : p === 2 ? clamp(0.45 + T.rep / 180, 0.45, 1) : p === 3 ? clamp(X.lo + T.rep / X.per, X.lo, X.hi) : 1; }

// 다음 단계 조건 목록
export const autoOf = (s) => { const T = s.tarot || {}; return (T.last?.kit || 0) + Math.round((T.subs || 0) * 3.5 * SYN.pi(s)); }; // 12-12 보드의 "저절로 들어오는 돈" = 리딩 키트·챗봇(지난달) + 구독(전에는 구독이 빠졌다)
export function nextNeed(s) {
  const T = s.tarot;
  if (T.lv === 1) return [{ n: "연습 노트", cur: T.notes, goal: 20 }];
  if (T.lv === 2) return [{ n: "무료 리딩", cur: T.free, goal: 10 }, { n: "후기", cur: Math.floor(T.reviews), goal: 10 }];
  if (T.lv === 3) return [{ n: "유료 리딩 누적", cur: T.paid, goal: 100 }, { n: "재구매율", cur: T.rebuy, goal: 20, u: "%" }];
  if (T.lv === 4) return [{ n: "한 달 매출(만)", cur: Math.round(T.peak), goal: 150 /* 12-05 단계 속도(측정 담당 추천·대표 승인): 100 → 150 */ }, { n: "전문 분야", cur: T.niche ? 1 : 0, goal: 1 }];
  if (!T.brand) return [{ n: "예약 대기 5명 이상 연속(달)", cur: T.waitM, goal: 3 }, { n: "팔로워", cur: Math.round(T.follow), goal: 10000 + tx(s, "brandFol") }];
  return [];
}
function checkLv(s, out) {
  const T = s.tarot; let up = false;
  for (let g = 0; g < 5; g++) {
    const nn = nextNeed(s); if (!nn.length || !nn.every((x) => x.cur >= x.goal)) break;
    if (T.lv < 5) { T.lv++; up = true; out.push(`타로 Lv${T.lv} ${LV[T.lv - 1].n}!`, ...(D.TR_STAGE_ON ? [] : [`열림: ${LV[T.lv - 1].open}`])); /* 12-19 단계 보드가 켜져 있으면 같은 달 '○단계 해금' 알림이 같은 말을 한다 → 한 번만 */ log(s, `타로 Lv${T.lv} ${LV[T.lv - 1].n}`, "work"); if (T.lv === 4) T.subOn = true; }
    else { T.brand = true; up = true; out.push("타로 브랜드 완성! 예약제·상담실·워크숍·굿즈"); log(s, "타로 브랜드가 됐다. 예약 대기가 일상이다.", "work"); break; }
  }
  return up;
}

// ───────── 12-01 보드 단계화(TR_STAGE_ON, 대표 "9번 오케이") ─────────
// 단계 = 타로 Lv 그대로(1~5). 단계가 오르면 그제서야 보드에 칸이 나오고 해금 장면이 한 번 뜬다(같은 달 레벨업 화보와 합쳐짐).
// T.stg = { sg 오른 단계(내려가지 않음), sn 해금 장면을 본 단계, nw '새로' 표시가 남은 칸 }. 처음 재는 판(새 판 · 예전 저장)은 지금 단계까지 본 것으로 친다
// 엔진 숫자는 하나도 안 바꾼다(화면에 보이는 칸과 해금 장면만). 끄면(TRSTG=0 · 주소 -trstgoff) 예전 보드 그대로
export const STG_ON = D.TR_STAGE_ON;
export const STG_N = ["", "친구 봐주기", "온라인 무료 상담", "단골 상담가", "전문 상담가", "상담실"];
const STG_U = {
  2: { t: "'선착순 무료 리딩'을 올렸다. 모르는 사람이 DM을 보낸다.", L: [["이번 달 무료 상담", "DM으로 들어온 신청을 읽고 후기를 모아요", "main"], ["오늘의 카드", "카드 한 장에 문장 하나. 팔로워가 모여요", "card"]] },
  3: { t: "후기 열 개. 이제 돈을 받고 읽는다.", L: [["유료 리딩", "문의를 읽으면 돈이 들어와요. 그달 안 읽으면 대부분 떠나요", "main"], ["가격과 운영", "입문가·표준·프리미엄, 상담 범위 안내문", "price"], ["플리마켓·카페 부스", "주말 대면 상담. 단골이 잘 생겨요", "booth"]] },
  4: { t: "같은 이름이 매주 들어온다. 이제 내 분야를 정할 때다.", L: [["전문 분야", "연애·이직·금전 중 하나. 다음 단계 조건이에요", "niche"], ["꼬리 질문 · 월 구독", "리딩 하나에서 조금 더 버는 법", "price"], ["리딩 키트 · 위탁", "자는 동안 팔리는 키트, 후배에게 맡기기", "kit"]] },
  5: { t: "한 달 매출 150만. 프로필 첫 줄을 바꿨다.", L: [["상담 공간", "주말 공간 대여나 상담실 계약. 대면 단가가 올라요", "room"]] },
};
const STG_CINE = { 2: "tr_lv2", 3: "tr_lv3", 4: "tr_lv4", 5: "tr_lv5" }; // 같은 단계의 레벨업 화보(milestones)
export function stageOf(s) {
  const T = s.tarot; if (!T) return 0; const g = clamp(T.lv | 0, 1, 5); if (!D.TR_STAGE_ON) return g;
  if (!T.stg) T.stg = { sg: g, sn: g }; else if (g > T.stg.sg) T.stg.sg = g;
  return T.stg.sg;
}
export function stageTick(s, notes, scenes) { // 달이 넘어갈 때: 오른 단계마다 해금 장면을 차례로 한 번씩
  if (!D.TR_STAGE_ON || !s.tarot) return; const g = stageOf(s), G = s.tarot.stg;
  while ((G.sn || 0) < g) { const n = (G.sn = (G.sn || 0) + 1), U = STG_U[n]; if (!U) continue;
    G.nw = { ...(G.nw || {}), ...Object.fromEntries(U.L.map((x) => [x[2], 1])) };
    notes.push(`타로 ${n}단계 「${STG_N[n]}」 해금: ${U.L.map((x) => x[0]).join(" · ")}`);
    const title = `${n}단계 · ${STG_N[n]} 해금`, L = U.L.map((x) => [x[0], x[1]]);
    if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title, text: U.t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "tarot", once: "big", unl: { title, L }, mergeCine: STG_CINE[n], trUnlock: n, choices: [{ t: "확인", eff: {}, text: "" }] }); }
}
export function stageSeen(s, k) { const G = s.tarot?.stg; if (G?.nw?.[k]) { delete G.nw[k]; if (!Object.keys(G.nw).length) delete G.nw; } } // '새로' 표시를 누르면 지운다
export function stageNext(s) { // 다음 단계까지: 채울 것(지금/기준)과 열릴 칸 이름
  const T = s.tarot, g = stageOf(s), nn = g < 5 ? nextNeed(s) : [];
  const N = g < 5 ? { name: STG_N[g + 1], items: nn.map((x) => ({ n: x.n, u: x.u || "", now: Math.floor(x.cur), need: x.goal, ok: x.cur >= x.goal })), locks: STG_U[g + 1].L.map((x) => x[0]) } : null;
  const pct = N && N.items.length ? Math.round(N.items.reduce((a, x) => a + Math.min(1, x.now / x.need), 0) / N.items.length * 100) : 100;
  return { g, name: STG_N[g], next: N, pct, nw: { ...(T.stg?.nw || {}) } };
}
export function stageTest(s, g, unlock) { // 시험 화면용: 그 단계로 맞춘다(unlock 이면 바로 앞 단계까지만 본 것으로 두고 해금 장면을 돌려준다)
  if (!D.TR_STAGE_ON || !s.tarot) return null; const T = s.tarot;
  const P = { 1: { lv: 1, notes: 8, free: 2, reviews: 1 }, 2: { lv: 2, notes: 22, free: 4, reviews: 3, follow: 260, queue: 6 }, 3: { lv: 3, notes: 30, free: 10, reviews: 12, follow: 900, regulars: 3, rep: 45, queue: 12, paid: 12 }, 4: { lv: 4, notes: 40, free: 10, reviews: 40, follow: 3200, regulars: 9, rep: 58, queue: 18, paid: 140, rebuy: 24, subOn: true, subs: 2, kits: 1 }, 5: { lv: 5, notes: 50, free: 10, reviews: 80, follow: 6400, regulars: 16, rep: 66, queue: 24, paid: 420, rebuy: 31, subOn: true, subs: 4, kits: 2, niche: "career" } }[g];
  if (P) Object.assign(T, P);
  T.stg = { sg: unlock ? Math.max(1, g - 1) : g, sn: unlock ? Math.max(1, g - 1) : g };
  if (!unlock) return null; const sc = []; stageTick(s, [], sc); return sc[0] || null;
}

// ───────── 이벤트(기획 데이터 16개 + 타로 고유 골치 2개) ─────────
// 효과 숫자는 그때그때 계산. 복잡한 결과는 onChoose "tr_ev" 에서.
function evList(s) {
  const T = s.tarot, pi = SYN.pi(s), u = Math.max(1, unitPrice(s)), boothRev = Math.round(10 * 4 * pi * 0.8);
  return [
    { id: "e01", ph: "early", ok: () => T.months <= 2, t: "첫 덱 개봉", x: "3만 2천 원짜리 덱을 샀다. 78장. 메이저 아르카나 22장 이름만 외우는 데 일주일이 걸렸다. 탑 카드가 자꾸 나온다.",
      c: [{ t: "매일 한 장 뽑아 연습 노트에 기록", eff: { hp: -4, tr_notes: 6, stat: { sense: 1 } }, text: "노트 첫 장에 '탑: 무너져야 다시 짓는다'라고 적었다." },
          { t: "무료 영상 강의를 몰아 본다", eff: { ap: -1, tr_notes: 3, stat: { sense: 0.5 } }, text: "주말이 통째로 사라졌다. 뜻은 외웠는데 손이 안 따라간다." }] },
    { id: "e02", ph: "early", ok: () => T.lv === 2, t: "3명 무료 리딩", x: "인별에 '선착순 3명 무료 리딩'을 올렸다. 10분 만에 DM이 14개 왔다. 전부 \"그 사람 마음이 궁금해요\"다.",
      c: [{ t: "14명 모두 해 준다", eff: { hp: -10, mental: -4, tr_free: 8, tr_rev: 7 }, text: "새벽 2시까지 카드를 펼쳤다. 후기가 우르르 달렸다." },
          { t: "3명만 하고 후기를 꼭 받는다", eff: { tr_free: 3, tr_rev: 3, tr_q: 4 }, text: "나머지 11명에게 '다음 회차 우선 안내'를 보냈다." }] },
    { id: "e03", ph: "early", ok: () => T.lv >= 2 && T.lv <= 3 && !T.series, t: "카드 이미지 한 장", x: "\"이 카드를 뽑은 당신, 오늘은 한 걸음 물러서야 합니다.\" 카드 사진에 문장 하나를 얹어 올렸다. 저장 수 230.",
      c: [{ t: "매일 '오늘의 카드' 시리즈로 만든다", eff: { stat: { sense: 1 }, tr_follow: 180 }, text: "매일 아침 7시 업로드. 오늘의 카드 효과 +25%" },
          { t: "가끔만 올린다", eff: {}, text: "저장 수는 금방 잊혔다." }] },
    { id: "e04", ph: "early", ok: () => T.paid >= 1, t: "첫 유료 5,000원", x: "텍스트 리딩 첫 결제가 들어왔다. 5,000원. 질문은 \"이직할까요?\" 퇴사 고민은… 내 전문이다. " + (s.co?.quit || s.co?.fired ? "매일 하던 고민이니까." : "매일 하는 고민이니까."),
      c: [{ t: "정성 리딩에 카드 이미지 리포트까지", eff: { hp: -3, tr_reg: 1, tr_rep: 3 }, text: "\"이걸 5천 원에 받아도 돼요?\" 단골 1호가 생겼다." },
          { t: "템플릿 문구로 빠르게", eff: { hp: 2, tr_rep: 1 }, text: "10분 만에 끝. 손님은 '감사합니다' 한 줄." }] },
    { id: "e05", ph: "mid", ok: () => T.lv >= 3 && s.cal === 12, t: "12월 31일 밤", x: `연말이다. 신년운세 문의가 하루 40건 쌓였다.${company(s) ? " 본업 종무식 뒤풀이 중에 화장실에서 카드를 뽑고 있다." : ""}`,
      c: [{ t: "신년 특가 패키지로 다 받는다", eff: { tr_cash: Math.round(u * 30), hp: -15, mental: -8, ...(company(s) ? { eye: 4 } : {}), item: "tr_mood" }, text: "통장이 불었다. 번 돈으로 무드 조명부터 샀다. 새해 첫날은 기절해 있었다." },
          { t: "하루 10건 한정", eff: { tr_cash: Math.round(u * 10), hp: -4 }, text: "'마감' 공지를 올리니 오히려 문의가 더 왔다." }] },
    { id: "e06", ph: "mid", ok: () => T.lv >= 4, t: "꼬리 질문 3,000원", x: "리딩을 보낸 손님이 묻는다. \"그럼 그 사람은 언제 연락 올까요?\" 이번 주에만 꼬리 질문이 50개다.", on: true,
      c: [{ t: "꼬리 질문 3,000원 옵션을 만든다", eff: { tr_rep: -2 }, text: "\"돈 받고 하네…\" 투덜대도 결제는 한다. 리딩당 수입 +" },
          { t: "서비스로 답해 준다", eff: { tr_rep: 3, hp: -6 }, text: "\"선생님 너무 친절해요.\" 손목이 아프다." }] },
    { id: "e07", ph: "mid", ok: () => T.regulars >= 3 && T.lv >= 3, t: "단골 첫 정기권", x: "석 달째 매주 찾아오는 손님이 말했다. \"아예 한 달 단위로 봐 주실 수 있어요?\" 월 구독 리딩의 첫 손님이다.", on: true,
      c: [{ t: "월간 리딩 + 조언 리포트 구독 상품을 낸다", eff: { stat: { write: 1 } }, text: "구독 1명. 매달 리포트를 써야 한다." },
          { t: "건별 결제를 유지한다", eff: {}, text: "편하긴 하다. 대신 매달 처음부터." }] },
    { id: "e08", ph: "mid", ok: () => T.lv >= 3 && T.lv <= 4, t: "1,200명 중 한 명", x: "재능마켓에 '타로'를 검색하니 상담사가 1,200명이다. 모두 '연애운·금전운'을 판다. 내 상품은 3페이지 아래 묻혀 있다.", on: true,
      c: [{ t: "'퇴사·이직 전문 타로'로 자리 잡는다", eff: {}, text: company(s) ? "문의는 조금 줄고 단가는 오른다. 회사 다니는 게 무기가 됐다." : "문의는 조금 줄고 단가는 오른다. 회사에서 버틴 햇수가 무기가 됐다." },
          { t: "첫 5명 40% 할인으로 순위 올리기", eff: { tr_cost: Math.round(u * 5 * 0.4), tr_rev: 5 }, text: "후기 5개. 검색 순위가 1페이지로 올라왔다." }] },
    { id: "e09", ph: "mid", ok: () => T.lv >= 4, rep: true, t: "감정 쓰레기통", x: "통화 상담 60분 중 카드 얘기는 5분이었다. 나머지는 이별 이야기와 울음이었다. 전화를 끊고 한동안 멍했다.", on: true,
      c: [{ t: "상담 시간·범위 안내문을 만든다", eff: { mental: 6, tr_reg: -1 }, text: "\"30분, 질문 3개까지.\" 떠난 손님도 있다. 대신 내가 산다." },
          { t: "끝까지 들어 준다", check: { stat: "talk", dc: 45 }, ok: { text: "\"살 것 같아요.\" 긴 후기가 달렸다. 나는 녹초다.", eff: { tr_rep: 5, mental: -8 } }, ng: { text: company(s) ? "같이 울었다. 다음 날 출근길이 무거웠다." : "같이 울었다. 다음 날 아침이 무거웠다.", eff: { tr_rep: 2, mental: -14 } } }] },
    { id: "e10", ph: "late", ok: () => T.lv >= 4 && !T.partner, t: "북카페 팝업 부스", x: "동네 북카페 사장님이 제안했다. 주말 이틀 '타로의 밤' 부스. 30분 4만 원, 장소 수수료 20%. 사진 찍기 좋은 조명이 있다.", on: true,
      c: [{ t: "1인 예약 시 동행자 무료로 참여한다", eff: { tr_booth: boothRev, tr_reg: 3, tr_follow: 250, hp: -8, item: "tr_deck" }, text: "이틀 동안 20명. 부스에 맞춰 장만한 한정판 덱이 손님 사진마다 찍혔다. 동행자가 다음 손님이 됐다. 이 카페와 단골 협업 시작." },
          { t: "온라인에만 집중한다", eff: {}, text: "주말은 지켰다." }] },
    { id: "e11", ph: "late", ok: () => T.kits >= 1, t: "리딩 키트 출시", x: "자주 받는 질문 30개와 해석법을 정리해 노숀 키트로 만들었다. 19,000원. 자는 동안 7개가 팔렸다.", on: true,
      c: [{ t: "시리즈로 늘린다(이직·연애·관계)", eff: { hp: -4 }, text: "다음 키트 작업 절반이 끝났다." },
          { t: "하나로 끝낸다", eff: { tr_kit: Math.round(1.9 * 7 * pi) }, text: "부수입은 부수입대로 둔다." }] },
    { id: "e12", ph: "late", ok: () => T.lv >= 4 && !T.bot && !T.empathy, t: "AI 타로 앱", x: "\"AI가 3초 만에 카드를 해석해 드려요. 무료.\" 광고가 계속 뜬다. 문의가 눈에 띄게 줄었다. 그런데 단골 하나가 \"그래도 사람이 낫더라고요\" 하고 돌아왔다.", on: true,
      c: [{ t: "공감 상담을 전면에 내세운다", eff: { stat: { talk: 1 } }, text: "'카드보다 대화'. 단가를 지켰다." },
          { t: "AI 챗봇 자동 응답 상품을 만든다", eff: { stat: { num: 1 }, tr_rep: -3 }, text: "월 몇 만 원이 저절로 들어온다. 리뷰에 '기계 같아요'가 섞였다." }] },
    { id: "e13", ph: "crisis", ok: () => T.follow >= 1200, rep: true, t: "\"사기 아니에요?\"", x: "게시물에 댓글이 달렸다. \"이런 걸로 돈 받는 거 사기 아님?\" 좋아요가 80개다. 단골 하나가 언팔했다.",
      c: [{ t: "'심리적 조망 도구'라는 상담 철학을 정리해 공지", check: { stat: "write", dc: 40 }, ok: { text: "차분한 글에 '저장'이 쌓였다. 오히려 신뢰가 올랐다.", eff: { tr_rep: 3, mental: -2 } }, ng: { text: "변명처럼 읽혔다. 댓글이 더 달렸다.", eff: { tr_rep: -1, mental: -5 } } },
          { t: "댓글을 지운다", eff: { tr_rep: -4, tr_reg: -1 }, text: "캡처가 돌았다. '댓글 지우는 타로'." }] },
    { id: "e14", ph: "crisis", ok: () => T.paid >= 30, rep: true, t: "엇나간 리딩", x: "석 달 전 손님이 그때 리딩을 캡처해 보냈다. \"재회할 수 있다면서요. 그 사람 지난주에 결혼했대요.\" 리딩비를 돌려 달라고 한다. 캡처 속 내 문장은 '다시 닿을 가능성이 보여요'였다.",
      c: [{ t: "리딩비를 돌려주고 설명이 모자랐다고 사과한다", eff: { tr_cost: Math.round(u * 2), tr_rep: -1 }, text: "\"카드는 가능성이지 확정이 아니었어요. 제 설명이 부족했습니다.\" 답장은 '네' 한 글자였다." },
          { t: "환불 대신 지금 마음을 다시 읽어 주겠다고 한다", check: { stat: "talk", dc: 45 }, ok: { text: "한 시간 통화. 카드는 세 장만 뽑았다. \"사실 답은 알고 있었어요.\" 손님이 다음 달 예약을 잡았다.", eff: { tr_rep: 2, tr_reg: 1, mental: -3 } }, ng: { text: "\"또 카드로 넘어가시네요.\" 통화가 끊겼다. 타로 카페에 긴 글이 올라왔다.", eff: { tr_rep: -4, mental: -4 } } },
          { t: "카드는 가능성일 뿐이라며 거절한다", eff: { tr_rep: -6, mental: -3 }, text: "맞는 말이다. 맞는 말이 위로가 되는 날은 아니었다." }] },
    { id: "e15", ph: "crisis", ok: () => T.lv >= 3 && s.cal === 1 /* 11-25: 1월 달 마감에 만들어 2월이 시작될 때 뜬다. 전에는 2라서 3월에 떴다 */, t: "2월의 정적", x: "신년 특수가 끝났다. 2월 둘째 주 문의는 하루 1건. 지난달 번 돈으로 산 조명이 방 한구석에서 빛난다.",
      c: [{ t: "비수기용 니치 콘텐츠 시리즈를 올린다", eff: { hp: -4, tr_follow: 200, stat: { write: 0.5 } }, text: "'퇴근길 1장 리딩' 시리즈. 저장이 조금씩 쌓인다." },
          { t: "지인 추천 50% 할인권을 뿌린다", eff: { tr_cost: Math.round(5 * pi), tr_q: 6 }, text: "할인권 들고 친구의 친구가 왔다." }] },
    // 12-01(2차 10번): 보드의 상담 공간 칸과 같은 Lv5부터(전엔 Lv4 + 예약 대기 3명이면 떠서 보드보다 먼저 열렸다). 계약금 800만 × 물가를 돈 확인 없이 빼던 것 → 모자라면 신용대출(한도 안) 단추, 한도도 없으면 계약 단추를 뺀다
    ((lc, lack, room) => ({ id: "e16", ph: "crisis", ok: () => T.lv >= 5 && T.room === "none", t: "상담실 임대 유혹", x: `예약 대기가 생기자 작은 상담실을 얻을까 싶다. 보증금 ${won(Math.round(500 * pi))}, 인테리어 ${won(Math.round(300 * pi))}, 월세 ${won(Math.round(55 * pi))}.${company(s) ? " 평일엔 회사에 있어야 한다." : ""}${lack > 0 && room < lack ? ` 통장으로는 ${won(lc)}이 안 된다.` : ""}`, on: true,
      k: lack > 0 && room < lack ? ["hourly", "none"] : ["hourly", "lease", "none"],
      c: [{ t: "시간제 공간 대여로 주말만", eff: {}, text: "주말 대면 상담 시작. 단가 +10%, 월 대여비가 나간다." },
          ...(lack > 0 && room < lack ? [] : [{ t: lack > 0 ? `신용대출 ${won(lack)}을 받아 상담실을 계약한다` : `상담실을 계약한다 (−${won(lc)})`, eff: {}, text: "보증금·인테리어가 한 번에 나갔다. 대면 단가 +30%, 수수료 절반. 예약이 비면 월세가 아프다." }]),
          { t: "아직은 온라인으로", eff: {}, text: "고정비 0원의 평화." }] }))(Math.round(800 * pi), Math.round(800 * pi) - Math.floor(s.cash), Math.round(creditRoom(s))),
    // e17 '탕비실의 손님'(회사 사람에게 들킴)은 뺐다 → 들키는 장면은 engine/caught.js 가 투잡별로 맡는다
    { id: "e18", ph: "crisis", ok: () => T.paid >= 40 && T.follow >= 300, t: "캡처된 점괘", x: "손님이 내 리딩 전문을 캡처해 익명 게시판에 올렸다. 제목은 '이 타로 소름'. 댓글이 300개다. 그런데 리딩 안에 손님 전 애인의 직장과 이니셜이 그대로 있다. 당사자라는 사람이 DM을 보냈다. \"이거 내려 주세요.\"",
      c: [{ t: "손님에게 글을 내려 달라고 하고, 리딩마다 '공유 금지'를 붙인다", eff: { tr_rep: 2, tr_reg: -1 }, text: "글은 내려갔다. 손님은 \"홍보해 준 건데요\" 하고 서운해했다." },
          { t: "그대로 둔다. 문의가 몰려오는 중이다", eff: { tr_follow: 250, tr_q: 5, tr_rep: -4, mental: -3 }, text: "문의 알림이 밤새 울렸다. 그 DM에는 끝내 답하지 못했다." },
          { t: "당사자에게 사과하고 내 계정에 경위를 적는다", check: { stat: "write", dc: 42 }, ok: { text: "\"남의 이야기는 리딩 밖으로 나가지 않게 하겠습니다.\" 그 글이 다시 캡처돼 돌았다. 이번엔 좋은 쪽으로.", eff: { tr_rep: 3, mental: -2 } }, ng: { text: "사과문에 이니셜을 또 적어 버렸다. 급히 고쳤지만 본 사람은 봤다.", eff: { tr_rep: -2, mental: -4 } } }] },
    { id: "e19", ph: "mid", ok: () => T.lv >= 3 && T.paid >= 15, t: "카드로 답하면 안 되는 질문", x: "결제 알림과 함께 질문이 왔다. \"다음 주가 수술이에요. 받아도 될까요? 카드로 봐 주세요.\" 건강, 소송, 빌려준 돈. 이 셋은 카드로 답하지 않는 게 이 바닥 불문율이다.",
      c: [{ t: "\"그건 의사 선생님과 정하실 일이에요.\" 환불하고 응원 카드 한 장만 보낸다", eff: { tr_cost: Math.round(u), tr_rep: 3, mental: -1 }, text: "별 카드 사진에 '잘 다녀오세요'를 적어 보냈다. 한 달 뒤 퇴원했다는 후기가 달렸다." },
          { t: "카드는 뽑되 '결정은 병원에서'를 못 박는다", check: { stat: "talk", dc: 45 }, ok: { text: "\"수술 말고, 수술을 앞둔 마음을 볼게요.\" 손님은 그 말에 오히려 안심했다.", eff: { tr_rep: 2, tr_reg: 1, mental: -2 } }, ng: { text: "손님은 '탑' 카드만 기억했다. \"안 좋다는 거죠?\" 밤새 메시지가 왔다.", eff: { tr_rep: -3, mental: -5 } } },
          { t: "좋은 말만 골라 해 준다", eff: { tr_cash: Math.round(u), mental: -4 }, text: "\"잘 될 거예요.\" 결과가 나쁘면 이 문장은 내 책임이 된다. 일주일 동안 알림이 무서웠다." }] },
  ];
}
export const evListTest = (s) => evList(s); // 시험용(sim/local_tests/tr_stage_oldsave.mjs)
function pickEvent(s, r) {
  const T = s.tarot, L = evList(s).filter((e) => { try { return e.ok(); } catch (x) { return false; } });
  const fresh = L.filter((e) => !T.seen.includes(e.id));
  // 꼭 그때 나와야 하는 것: 첫 달 덱, 12월, 2월, 첫 결제
  const must = fresh.find((e) => ["e01", "e02", "e05", "e15", "e04"].includes(e.id));
  let e = must || null;
  if (!e && fresh.length && s.t - T.evT >= 1 && r.chance(0.3)) {
    const ord = { early: 0, mid: 1, crisis: 1, late: 2 }, lo = Math.min(...fresh.map((x) => ord[x.ph]));
    e = r.pick(fresh.filter((x) => ord[x.ph] <= lo + 1)); // 초반 이야기부터, 한 단계 뒤 것까지 섞어서
  }
  if (!e && !fresh.length && r.chance(0.05)) { const rp = L.filter((x) => x.rep); if (rp.length) e = r.pick(rp); }
  if (!e) return null;
  if (!T.seen.includes(e.id)) T.seen.push(e.id);
  T.evT = s.t; s._trEv = { id: e.id, ...(e.k ? { k: e.k } : {}) }; // k: 선택지가 그때그때 빠지는 장면(e16)의 단추 순서
  return { kind: "event", tag: "타로", title: e.t, text: e.x, ...(e.on ? { onChoose: "tr_ev" } : {}), ...(["e05", "e15"].includes(e.id) ? { now: true } : {}), choices: e.c }; // now: 글에 달이 박힌 장면(12월 31일 밤·2월의 정적)은 다음 달로 미루지 않는다(11-25. 미뤄져서 6월에 '2월의 정적'이 뜨던 것)
}

// ───────── 12-21 재미 손질: 이번 달 기억에 남는 손님(RPG 없이도, 대표 "추천대로 다 간다") ─────────
// 4단계부터, 그달 다른 타로 장면이 없으면 석 달에 한 번 손님 한 명. 고르기 셋: 단정한다(감각 판정) · 균형 있게 · 셋째 결(선 긋기 · 한 장 더 · 끝까지 듣기) 하나.
// 결과는 단골 · 후기 · 평판 · 멘탈 숫자로. 잘 풀린 손님은 1~2년 뒤 가끔 다시 온다(짝 장면). 끄기: 봇 TRGC=0
// 저장: T.gc = { t 지난 손님 달, s 본 손님 id[], r 한 바퀴 다 만난 횟수, b { id, at } 다시 올 손님 } (t_oldsave STRIP 에 'tarot.gc')
export const TR_GC = { on: !(typeof process !== "undefined" && process.env?.TRGC === "0"), lv: 4, gap: 3, back: 0.35, bk: [12, 24], dc: { firm: 45, more: 42 } };
const GC_FX = {
  firm: { ok: { tr_reg: 1, tr_rev: 3, tr_rep: 1, mental: -2 }, ng: { tr_rep: -2, mental: -4 } },
  bal: { tr_rev: 2, mental: -1 },
  line: { tr_rep: 1, mental: 3 },
  more: { ok: { tr_reg: 1, tr_rev: 2, mental: -3 }, ng: { tr_rep: -1, mental: -4 } },
  hear: { tr_reg: 1, tr_rev: 3, mental: -5 },
};
// k 고민 갈래(love · career · money · life) · who 손님 · say 손님 말 · card 뽑힌 카드 · f [단정 단추, 맞았을 때, 빗나갔을 때] · b [균형 단추, 결과] · t [셋째 결, 단추, 결과(, 안 풀렸을 때)] · back 다시 왔을 때 첫마디
const GC = [
  { id: "g01", n: "계단참에서 걸려 온 전화", k: "love", who: "점심시간, 회사 계단참에서 전화를 건 손님", say: "헤어진 지 석 달이에요. 먼저 연락해도 될까요?", card: "컵 5",
    f: ["\"지금은 연락하지 마세요.\" 못 박는다", "손님이 한참 말이 없다가 \"사실 그 말이 듣고 싶었어요\" 했다. 다음 달 예약이 잡혔다.", "\"그럼 평생 하지 말라는 거예요?\" 목소리가 높아졌다. 통화가 짧게 끝났다."],
    b: ["엎어진 잔 셋과 남은 잔 둘을 같이 짚는다", "\"남은 두 잔이 아직 서 있어요. 연락은 그 두 잔을 본 다음에요.\" 손님이 받아 적는 소리가 들렸다."],
    t: ["hear", "카드는 내려놓고 석 달 이야기를 끝까지 듣는다", "통화가 50분을 넘겼다. 카드 이야기는 마지막 5분뿐이었다. \"이제 좀 잘 수 있을 것 같아요.\""],
    back: "석 달 전 계단참에서 전화했던 손님이다. \"연락 안 했어요. 이번엔 제 얘기를 보러 왔어요.\"" },
  { id: "g02", n: "소리 지르는 팀장", k: "career", who: "입사 2년 차라는 손님", say: "팀장이 회의 때마다 저한테만 소리를 질러요. 버텨야 해요, 나가야 해요?", card: "소드 3",
    f: ["\"1년만 버티세요.\" 기한을 정해 준다", "\"1년이요. 달력에 적을게요.\" 손님이 처음으로 숨을 골랐다.", "\"버티라는 말은 엄마한테도 들어요.\" 답장이 거기서 끊겼다."],
    b: ["버틸 이유와 나갈 이유를 카드 두 장으로 나눠 본다", "왼쪽엔 연봉과 경력, 오른쪽엔 잠 못 드는 밤. 손님이 오른쪽 카드를 오래 봤다."],
    t: ["line", "\"소리 지르는 건 카드보다 신고 창구가 먼저예요\" 선을 긋는다", "사내 상담 창구와 노동 상담 번호를 같이 적어 보냈다. \"카드는 그다음에 봐요.\" 고맙다는 답이 왔다."],
    back: "\"팀장님이 다른 팀으로 갔어요. 이번엔 제 승진운 좀 봐 주세요.\" 목소리가 밝다." },
  { id: "g03", n: "길 건너 큰 빵집", k: "money", who: "동네 빵집 사장님", say: "길 건너에 큰 빵집 체인이 들어온대요. 가게를 내놔야 할까요?", card: "펜타클 4",
    f: ["\"버티세요. 동네 사람들은 사장님 빵을 압니다.\"", "사장님이 웃었다. \"그럼 단골 명단부터 다시 써 볼게요.\" 다음 달 쿠폰 시안을 들고 다시 왔다.", "석 달 뒤 그 가게 앞에 '임대' 종이가 붙었다는 후기가 달렸다. 별 두 개였다."],
    b: ["움켜쥔 동전 네 개를 짚으며 지킬 것과 내려놓을 것을 나눈다", "\"아침 식빵은 지키고, 케이크는 줄여 봐요.\" 사장님이 메뉴판 사진을 다시 찍어 보냈다."],
    t: ["more", "한 장 더 뽑아 '석 달 뒤'를 본다", "펜타클 6이 나왔다. \"나누는 가게가 살아요.\" 사장님은 시식대를 내놓기로 했다.", "탑이 나왔다. 사장님 얼굴이 굳었다. 괜히 한 장 더 뽑았다."],
    back: "빵집 사장님이 식빵 한 봉지를 들고 왔다. \"아직 버티고 있어요. 이번엔 직원 뽑는 운이요.\"" },
  { id: "g04", n: "혼자 산 지 1년", k: "life", who: "예순이 넘은 손님. 딸이 대신 예약했다", say: "남편 보내고 혼자 산 지 1년이에요. 이사를 갈까 싶은데.", card: "컵 6",
    f: ["\"딸 가까이로 가세요.\" 분명하게 말한다", "\"그래, 그게 맞겠지.\" 손님이 처음으로 웃었다. 딸이 따로 고맙다는 문자를 보냈다.", "\"내 집은 여기야.\" 손님이 고개를 저었다. 딸의 문자는 오지 않았다."],
    b: ["옛집과 새 동네를 한 장씩 놓고 같이 본다", "\"이 집에 남은 것과 새 동네에 생길 것을 적어 봐요.\" 손님이 수첩을 꺼냈다."],
    t: ["hear", "남편 이야기부터 끝까지 듣는다", "카드는 한 장만 뽑았다. 나머지 한 시간은 결혼식 사진 이야기였다. \"오랜만에 누가 들어 줬네.\""],
    back: "\"이사했어요. 딸네 옆 동으로.\" 손님이 새 동네 사진을 보여 줬다. \"이번엔 손주 운 좀 봐 줘요.\"" },
  { id: "g05", n: "식 두 달 전", k: "love", who: "결혼 날짜를 잡은 손님", say: "식이 두 달 남았는데 자꾸 다른 사람이 생각나요. 이거 그냥 불안한 거죠?", card: "연인",
    f: ["\"결혼 전 불안입니다. 지나가요.\" 단정한다", "\"그쵸? 그렇게 말해 줄 사람이 필요했어요.\" 손님이 청첩장 사진을 보냈다.", "손님은 대답 대신 한숨을 쉬었다. 그 한숨이 며칠 마음에 남았다."],
    b: ["'연인' 카드의 갈림길을 그대로 보여 준다", "\"이 카드는 고르는 카드예요. 누굴 고르든 고른 쪽을 보고 가는 거고요.\" 손님이 오래 말이 없었다."],
    t: ["line", "\"결혼할지 말지는 카드가 정해 줄 일이 아니에요\" 선을 긋는다", "\"그건 두 분이 정할 일이에요. 카드는 지금 마음만 볼게요.\" 손님이 고개를 끄덕였다."],
    back: "청첩장을 보냈던 손님이다. \"결혼했어요. 잘 살고 있고요. 이번엔 이사 날짜요.\"" },
  { id: "g06", n: "네 번째 시험", k: "career", who: "공무원 시험 네 번째라는 손님", say: "올해도 떨어지면 그만두려고요. 붙을까요?", card: "운명의 수레바퀴",
    f: ["\"이번엔 붙습니다.\" 힘주어 말한다", "\"진짜요?\" 손님 목소리가 떨렸다. 시험 날 아침에 '다녀오겠습니다' 문자가 왔다.", "합격자 발표 날, 손님은 아무 말도 보내지 않았다. 마음이 오래 무거웠다."],
    b: ["붙든 떨어지든 다음 한 해를 같이 그려 본다", "\"붙으면 이 길, 떨어지면 이 길. 어느 쪽이든 길이 있어요.\" 손님이 두 번째 길을 받아 적었다."],
    t: ["more", "한 장 더 뽑아 '시험 끝난 다음 날'을 본다", "태양이 나왔다. \"어느 쪽이든 그날은 밝아요.\" 손님이 크게 웃었다.", "소드 9가 나왔다. 잠 못 드는 밤 카드다. 손님이 조용해졌다."],
    back: "\"붙었어요!\" 첫 문장이 그거였다. \"이번엔 발령지 운이요. 바닷가였으면 좋겠어요.\"" },
  { id: "g07", n: "남은 돈 전부", k: "money", who: "코인으로 반년 치 월급을 날렸다는 손님", say: "지금 남은 거 다 넣으면 복구될까요? 카드로 봐 주세요.", card: "달",
    f: ["\"지금은 넣지 마세요.\" 잘라 말한다", "\"…네. 앱을 지울게요.\" 일주일 뒤 '진짜 지웠어요'라는 후기가 달렸다.", "\"선생님도 모르시잖아요.\" 손님은 리딩비만 내고 나갔다."],
    b: ["'달' 카드의 안개를 그대로 설명한다", "\"이 카드는 앞이 안 보일 때 나와요. 안 보일 땐 멈추는 게 길이에요.\" 손님이 한참 카드를 봤다."],
    t: ["line", "\"돈 넣을지는 카드로 답하지 않아요\" 선을 긋는다", "\"투자 결정은 카드 밖의 일이에요. 대신 지금 마음을 볼게요.\" 손님이 의외로 순순히 끄덕였다."],
    back: "반년 전 그 손님이다. \"빚 거의 다 갚았어요. 이번엔 이직이요. 진짜 일로요.\"" },
  { id: "g08", n: "닫힌 방문", k: "life", who: "중학생 딸을 둔 손님", say: "딸이 방문을 닫고 말을 안 해요. 제가 뭘 잘못한 걸까요?", card: "소드 시종",
    f: ["\"사춘기예요. 기다리시면 돌아옵니다.\" 못 박는다", "\"기다리면 되는 거죠?\" 손님 어깨가 내려갔다. 다음 달에 딸 이야기를 또 하러 왔다.", "\"기다리기만 하라고요?\" 손님은 더 답답해했다."],
    b: ["딸 쪽 카드와 엄마 쪽 카드를 나란히 놓는다", "\"따님은 말을 고르는 중이에요. 엄마는 질문을 고르는 중이고요.\" 손님이 그날 질문을 하나 줄이기로 했다."],
    t: ["hear", "딸이 어릴 때 이야기부터 끝까지 듣는다", "손님이 휴대폰 사진첩을 넘기며 한 시간을 이야기했다. 카드는 맨 끝에 한 장. \"말하고 나니 화가 좀 풀려요.\""],
    back: "\"딸이 먼저 떡볶이 먹으러 가자고 했어요.\" 손님 목소리가 들떠 있다. \"이번엔 제 운이요.\"" },
  { id: "g09", n: "세 번째 같은 질문", k: "love", who: "같은 질문을 세 번째 하는 손님", say: "그 사람, 저 좋아하는 거 맞죠? 지난번엔 '가능성'이라고 하셨잖아요.", card: "컵 시종",
    f: ["\"좋아합니다. 표현이 서툴 뿐이에요.\" 확답한다", "손님이 그날 밤 먼저 연락했다. 다음 주 후기 제목이 '선생님 말씀대로'였다.", "한 달 뒤 손님이 캡처를 보냈다. 그 사람의 연애 공개 글이었다."],
    b: ["지난 두 번의 리딩을 같이 다시 읽는다", "\"세 번 다 같은 카드가 나왔어요. 카드는 답을 했고, 이제 행동할 차례예요.\" 손님이 웃음을 터뜨렸다."],
    t: ["line", "\"같은 질문은 석 달에 한 번만 봐요\" 선을 긋는다", "원칙을 정중하게 적어 보냈다. 손님은 서운해했지만, 다음 달엔 다른 질문을 들고 왔다."],
    back: "세 번 같은 걸 묻던 손님이다. \"결국 제가 고백했어요. 사귀어요.\" 이번 질문은 '첫 여행 날짜'였다." },
  { id: "g10", n: "마흔의 카페", k: "career", who: "창업 준비 중이라는 마흔 살 손님", say: "회사 그만두고 카페를 차리려고요. 지금이 때일까요?", card: "펜타클 에이스",
    f: ["\"지금입니다.\" 등을 밀어 준다", "\"사직서 오늘 낼게요.\" 반년 뒤 가게 개업 사진이 왔다. 손님 단골들이 따라 예약했다.", "석 달 뒤 손님이 다시 연락했다. \"생각보다 너무 힘들어요. 왜 그때 그렇게 말하셨어요?\""],
    b: ["씨앗 카드 한 장으로 '언제'보다 '얼마나'를 본다", "\"때보다 준비 기간이에요. 1년 치 생활비부터 세어 봐요.\" 손님이 계산기를 켰다."],
    t: ["more", "한 장 더 뽑아 '1년 뒤 가게'를 본다", "펜타클 3이 나왔다. 같이 일하는 사람 카드다. \"혼자 말고 동업이요.\" 손님 눈이 반짝였다.", "펜타클 5가 나왔다. 손님이 카드 사진을 찍고 조용히 나갔다."],
    back: "카페를 차리겠다던 손님이다. \"아직 회사 다녀요. 대신 주말 플리마켓부터 해요.\" 이번엔 메뉴 이름을 봐 달란다." },
  { id: "g11", n: "나이 든 강아지의 수술", k: "life", who: "반려견이 아프다는 손님", say: "수술을 해야 하는데 나이가 많아요. 카드로 봐 주시면 안 될까요?", card: "별",
    f: ["\"괜찮을 거예요.\" 힘주어 말한다", "수술은 잘 끝났다. 손님이 침대에 누운 강아지 사진을 보냈다. \"덕분에 버텼어요.\"", "한 달 뒤 짧은 문자가 왔다. \"보냈어요.\" 그 문장 앞에서 한참 앉아 있었다."],
    b: ["'별' 카드로 결과 말고 오늘 할 일을 본다", "\"오늘은 같이 있어 주는 날이에요.\" 손님이 그날 회사에 반차를 냈다고 했다."],
    t: ["line", "\"수술은 수의사 선생님과 정하실 일이에요\" 선을 긋는다", "환불하고 응원 카드 한 장만 보냈다. 며칠 뒤 '잘 이겨냈어요'라는 사진이 왔다."],
    back: "강아지 사진이 먼저 왔다. 털이 다시 자랐다. \"이번엔 제 이직이요. 얘 병원비 벌어야죠.\"" },
  { id: "g12", n: "두 집 사이", k: "money", who: "전세 계약을 앞둔 신혼부부", say: "두 집 중에 어디가 좋을까요? 한 집은 싸고 한 집은 역 앞이에요.", card: "펜타클 2",
    f: ["\"역 앞 집이요.\" 바로 골라 준다", "\"그쵸, 저도 그 집이 끌렸어요.\" 계약하는 날 인증 사진이 왔다.", "\"남편은 싼 집이 좋대요.\" 부부가 그 자리에서 다퉜다. 리뷰에 '분위기 싸해짐'이 적혔다."],
    b: ["동전 두 개를 저글링하는 카드로 둘이 고르게 한다", "\"이 카드는 둘 다 쥘 수 없다는 뜻이 아니라, 무게를 재 보라는 뜻이에요.\" 부부가 장단점을 같이 적었다."],
    t: ["hear", "두 사람 이야기를 따로따로 끝까지 듣는다", "남편은 돈 이야기, 아내는 출퇴근 이야기. 듣다 보니 둘 다 '서로 덜 피곤하게'를 말하고 있었다. 부부가 웃었다."],
    back: "그 신혼부부다. \"그 집에서 잘 살아요.\" 이번엔 둘 다 웃는 얼굴로 '아기 운'을 물었다." },
  { id: "g13", n: "복직 한 달 전", k: "career", who: "번아웃으로 휴직 중이라는 손님", say: "복직이 다음 달인데, 돌아가면 또 무너질 것 같아요.", card: "소드 4",
    f: ["\"돌아가세요. 이번엔 다릅니다.\" 단정한다", "복직 첫 주에 손님이 문자를 보냈다. \"생각보다 괜찮아요. 그 말 붙잡고 왔어요.\"", "복직 둘째 주, 손님이 다시 휴직했다는 소식이 왔다. 그 말을 한 게 오래 걸렸다."],
    b: ["쉬는 기사 카드로 '돌아가는 방법'을 같이 짠다", "\"돌아가되, 처음 한 달은 야근 없이요.\" 손님이 팀장에게 보낼 문장을 같이 다듬었다."],
    t: ["line", "\"이건 상담 선생님과 꼭 같이 보세요\" 선을 긋는다", "\"카드는 거들 뿐이에요. 상담은 따로 받으셨으면 해요.\" 손님이 다음 주 상담 예약을 잡았다고 했다."],
    back: "휴직했던 손님이다. \"반년 버텼어요. 이번엔 진짜 이직 보려고요.\" 말투가 단단해졌다." },
  { id: "g14", n: "열 살 차이", k: "love", who: "열 살 많은 사람을 만난다는 손님", say: "부모님이 반대해요. 제가 고집을 부리는 걸까요?", card: "황제",
    f: ["\"고집이 아니라 마음입니다.\" 편을 들어 준다", "\"처음으로 누가 제 편을 들어 줬어요.\" 손님이 울먹였다. 단골 예약을 걸었다.", "\"그래도 부모님 말이 맞는 것 같기도 하고요.\" 손님 마음이 더 흔들려 보였다."],
    b: ["부모님 쪽 '황제' 카드와 내 쪽 카드를 같이 놓는다", "\"부모님은 지키려는 거고, 손님은 고르려는 거예요.\" 손님이 부모님께 쓸 편지 첫 줄을 적었다."],
    t: ["hear", "부모님 이야기부터 끝까지 듣는다", "한 시간 내내 아버지 이야기였다. 카드는 한 장. \"아빠도 무서운 거구나.\" 손님이 먼저 그렇게 말했다."],
    back: "\"부모님이 같이 밥 먹자고 하셨어요.\" 손님이 떨리는 목소리로 말했다. \"그날 운 좀 봐 주세요.\"" },
  { id: "g15", n: "3년째 못 받은 돈", k: "money", who: "친구에게 돈을 빌려준 손님", say: "3년째 못 받았어요. 받을 수 있을까요? 아니면 친구를 끊을까요?", card: "정의",
    f: ["\"받습니다. 올해 안에요.\" 못 박는다", "연말에 손님이 캡처를 보냈다. 입금 알림이었다. \"선생님 말 듣고 다시 말했어요.\"", "해가 바뀌어도 소식이 없었다. 손님이 '그 말 믿고 기다렸는데'라고 적었다."],
    b: ["'정의' 카드로 돈과 우정을 저울에 따로 단다", "\"돈은 서류로, 우정은 마음으로요. 둘을 한 접시에 담지 마세요.\" 손님이 차용증 이야기를 꺼냈다."],
    t: ["line", "\"빌려준 돈은 카드로 답하지 않아요\" 선을 긋는다", "\"받을지 말지는 법률 상담이 먼저예요. 저는 지금 마음만 볼게요.\" 손님이 오히려 후련해했다."],
    back: "돈을 빌려줬던 손님이다. \"반은 받았어요. 친구랑도 아직 봐요.\" 이번엔 내 집 마련 운이란다." },
  { id: "g16", n: "연봉이냐 사람이냐", k: "career", who: "이직 제안을 두 군데서 받은 손님", say: "연봉 높은 곳이랑 사람 좋은 곳이요. 뭘 골라야 하죠?", card: "검 2",
    f: ["\"사람 좋은 곳이요.\" 바로 짚어 준다", "\"마음은 이미 거기 있었어요.\" 손님이 그날 답장을 보냈다. 입사 첫날 사진이 왔다.", "\"연봉 차이가 천이에요.\" 손님이 고개를 갸웃했다. 리뷰에 '현실을 모르심'이 적혔다."],
    b: ["눈 가린 검 두 자루로 각각의 3년 뒤를 그린다", "\"3년 뒤 내 이력서에 어느 줄이 남을까요?\" 손님이 이력서 파일을 열었다."],
    t: ["more", "한 장 더 뽑아 '두 번째 해'를 본다", "펜타클 8이 나왔다. 손이 익는 카드다. \"배울 게 많은 쪽이요.\" 손님이 바로 알아들었다.", "컵 8이 나왔다. 떠나는 카드다. \"어디든 오래 못 있을 수도요.\" 손님이 표정을 굳혔다."],
    back: "이직 고민하던 손님이다. \"사람 좋은 데로 갔어요. 연봉도 올랐고요.\" 이번엔 팀장 승진운이다." },
  { id: "g17", n: "서울 8년", k: "life", who: "고향에 내려갈지 고민하는 손님", say: "서울 생활 8년째예요. 내려가면 지는 것 같아서요.", card: "바보",
    f: ["\"내려가세요. 지는 게 아니에요.\" 잘라 말한다", "\"그 말 기다렸나 봐요.\" 손님이 그 주에 부모님께 전화했다. 다음 달 고향 바다 사진이 왔다.", "\"8년이 아깝잖아요.\" 손님은 리딩이 끝나고도 한참 앉아 있었다."],
    b: ["'바보' 카드로 떠나는 것과 남는 것 둘 다 새 출발로 본다", "\"이 카드는 어느 쪽이든 첫걸음이에요.\" 손님이 '지는 것'이라는 말을 지웠다."],
    t: ["hear", "서울에 처음 왔던 날 이야기부터 듣는다", "고시원 창문 이야기, 첫 월급 이야기. 카드는 마지막에 한 장. \"8년 동안 잘 버텼네요, 저.\""],
    back: "고향 바다 사진 프로필로 바뀐 손님이다. \"내려와서 작은 가게 해요.\" 이번엔 가게 이름 운이란다." },
  { id: "g18", n: "도장 하나", k: "love", who: "이혼 서류를 들고 왔다는 손님", say: "도장만 찍으면 돼요. 그런데 손이 안 가요.", card: "컵 10",
    f: ["\"찍으세요. 새로 시작할 때입니다.\" 단정한다", "한 달 뒤 손님이 새 동네 사진을 보냈다. \"가벼워졌어요. 그때 그 말 덕분에요.\"", "\"선생님까지 그렇게 말하니 더 무서워요.\" 손님은 서류를 다시 가방에 넣었다."],
    b: ["'컵 10' 카드로 지키고 싶은 것과 지킬 수 있는 것을 나눈다", "\"지키고 싶은 건 아이들 얼굴이죠. 그건 도장과 상관없이 지킬 수 있어요.\" 손님이 조용히 울었다."],
    t: ["line", "\"이건 카드보다 변호사 상담이 먼저예요\" 선을 긋는다", "\"서류 일은 전문가와요. 오늘은 마음만 쉬다 가세요.\" 손님이 고맙다고 했다."],
    back: "이혼 서류를 들고 왔던 손님이다. \"정리했어요. 아이들이랑 잘 지내요.\" 이번 질문은 '나를 위한 1년'이었다." },
  { id: "g19", n: "몰래 여는 채널", k: "career", who: "영상 채널을 시작하려는 손님", say: "회사 몰래 채널을 열려고요. 잘될까요?", card: "마법사",
    f: ["\"잘됩니다. 1년 안에요.\" 확언한다", "1년 뒤 손님이 구독자 만 명 캡처를 보냈다. 그 영상에 내 계정이 태그돼 있었다.", "1년 뒤에도 구독자는 백 명이었다. 손님이 '왜 그때 확신하셨어요'라고 물었다."],
    b: ["'마법사' 카드의 도구 넷을 하나씩 짚는다", "\"카메라, 글, 시간, 꾸준함. 지금 없는 건 시간이네요.\" 손님이 주간 업로드 표를 만들었다."],
    t: ["more", "한 장 더 뽑아 '들킬 날'을 본다", "컵 3이 나왔다. 축하하는 카드다. \"들켜도 같이 웃을 사람들이에요.\" 손님이 마음을 놓았다.", "소드 7이 나왔다. 몰래 하는 카드다. 손님이 '그만둘까' 하며 한숨을 쉬었다."],
    back: "채널을 열었던 손님이다. \"구독자 천 명 됐어요.\" 이번엔 회사에 언제 말할지 봐 달란다." },
  { id: "g20", n: "엄마 생신", k: "life", who: "엄마와 3년째 연락을 끊은 손님", say: "엄마 생신이 다음 주예요. 연락해야 할까요?", card: "여황제",
    f: ["\"하세요. 올해는 하셔야 해요.\" 분명하게 말한다", "생신 다음 날 손님이 짧게 적었다. \"전화했어요. 엄마가 울었어요.\" 단골 예약이 잡혔다.", "\"그렇게 쉬운 일이 아니에요.\" 손님은 리딩을 다 듣지 않고 창을 닫았다."],
    b: ["'여황제' 카드로 엄마 쪽 마음과 내 쪽 마음을 따로 본다", "\"전화가 어려우면 문자 한 줄도 연락이에요.\" 손님이 보낼 문장을 같이 골랐다."],
    t: ["hear", "왜 연락을 끊었는지부터 끝까지 듣는다", "한 시간 반이 지났다. 카드는 한 장도 더 뽑지 않았다. \"처음으로 다 말했어요.\" 손님 목소리가 맑아졌다."],
    back: "엄마 생신을 묻던 손님이다. \"올해는 같이 밥 먹었어요.\" 이번엔 엄마 건강운을 봐 달란다. 웃으면서." },
  { id: "g21", n: "2호점", k: "money", who: "가게 두 번째 지점을 고민하는 사장님", say: "1호점이 잘돼요. 2호점 내도 될까요?", card: "완드 3",
    f: ["\"내세요. 지금이 기회예요.\" 밀어 준다", "반년 뒤 2호점 개업 떡이 택배로 왔다. 사장님 직원들까지 예약을 걸었다.", "2호점 이야기는 그 뒤로 없었다. 1호점 리뷰 별이 줄었다는 소식만 들렸다."],
    b: ["배를 기다리는 '완드 3'으로 사람부터 세어 본다", "\"가게보다 점장감이 먼저예요. 맡길 사람이 있어요?\" 사장님이 직원 이름을 하나 댔다."],
    t: ["more", "한 장 더 뽑아 '1호점의 1년 뒤'를 본다", "펜타클 10이 나왔다. 집안이 넉넉한 카드다. \"1호점이 뿌리예요. 뿌리가 튼튼해요.\" 사장님이 활짝 웃었다.", "펜타클 5가 나왔다. 사장님이 1호점 걱정을 늘어놓기 시작했다."],
    back: "2호점을 묻던 사장님이다. \"점장 키웠어요. 이제 진짜 냅니다.\" 이번엔 개업 날짜를 봐 달란다." },
  { id: "g22", n: "서른의 첫 연애", k: "love", who: "첫 연애를 시작했다는 서른 살 손님", say: "다들 늦었다고 해요. 이 사람이 마지막일까요?", card: "컵 2",
    f: ["\"좋은 사람입니다. 오래 가요.\" 확답한다", "1년 뒤 손님이 커플링 사진을 보냈다. \"그 말이 부적이었어요.\"", "석 달 뒤 손님이 짧게 적었다. \"헤어졌어요. 마지막이라면서요.\""],
    b: ["'컵 2' 카드로 '마지막'보다 '지금'을 본다", "\"늦은 연애는 없어요. 이 카드는 지금 둘이 마주 보고 있다는 뜻이에요.\" 손님이 웃었다."],
    t: ["hear", "연애 이야기를 처음부터 끝까지 듣는다", "첫 데이트 장소, 처음 잡은 손. 손님이 신나서 한 시간을 말했다. 듣는 쪽도 기분이 좋아졌다."],
    back: "첫 연애라던 손님이다. \"아직 만나요. 이번엔 그 사람 부모님 뵙는 날이요.\" 목소리가 떨린다." },
];
const GC_AGAIN = ["비슷한 사연이 또 들어왔다.", "이 고민은 올해만 벌써 몇 번째다. 그래도 이 손님에겐 처음이다.", "어디서 많이 들은 이야기다. 듣는 쪽이 익숙해도 말하는 쪽은 처음이다."]; /* 같은 사연이 두 번째로 올 때 머리글 */
function gcScene(s, r) {
  const T = s.tarot, G = (T.gc = T.gc || { t: -99, s: [] }), seen = G.s || (G.s = []);
  let L = GC.filter((x) => !seen.includes(x.id)); if (!L.length) { G.s = seen.slice(-8); G.r = (G.r || 0) + 1; L = GC.filter((x) => !G.s.includes(x.id)); } /* 다 만나면 최근 여덟 명만 빼고 다시(G.r 바퀴 수) */
  const nk = T.niche && L.some((x) => x.k === T.niche) && r.chance(0.5) ? L.filter((x) => x.k === T.niche) : L; /* 전문 분야 손님이 반쯤 */
  const g = r.pick(nk); G.s.push(g.id); G.t = s.t;
  const st = TR_F30.style[T.style ?? 1]?.n || "", D = TR_GC.dc;
  const third = g.t[0] === "more" ? { t: `${g.t[1]}`, check: { stat: "talk", dc: D.more }, ok: { text: g.t[2], eff: { ...GC_FX.more.ok } }, ng: { text: g.t[3] || g.t[2], eff: { ...GC_FX.more.ng } } }
    : { t: `${g.t[1]} (${g.t[0] === "line" ? "멘탈 +3" : "멘탈 −5 · 단골 +1"})`, eff: { ...GC_FX[g.t[0]] }, text: g.t[2] };
  const again = G.r > 0 ? `${GC_AGAIN[(G.s.length + G.r) % GC_AGAIN.length]} ` : "";
  return { kind: "story", tag: "타로", title: `이달의 손님 · ${g.n}`, onChoose: "tr_gc", gc: { id: g.id, k: ["firm", "bal", g.t[0]] }, bg: "tarot",
    text: `${again}${g.who}. "${g.say}" 펼친 카드는 '${g.card}'.${st ? ` 평소 말투는 '${st}'.` : ""}`,
    choices: [
      { t: g.f[0], check: { stat: "sense", dc: D.firm }, ok: { text: g.f[1], eff: { ...GC_FX.firm.ok } }, ng: { text: g.f[2], eff: { ...GC_FX.firm.ng } } },
      { t: `${g.b[0]} (후기 +2)`, eff: { ...GC_FX.bal }, text: g.b[1] },
      third,
    ] };
}
function gcBackScene(s, g) {
  return { kind: "story", tag: "타로", title: `다시 온 손님 · ${g.n}`, onChoose: "tr_gc", gc: { id: g.id, back: 1 }, bg: "tarot",
    text: g.back,
    choices: [{ t: "반갑게 맞고 이번 질문을 펼친다 (단골 +1)", eff: { tr_reg: 1, mental: 2 }, text: "\"그때 그 카드 기억나요?\" 손님이 먼저 물었다. 둘 다 기억하고 있었다." },
      { t: "지난번 리딩 기록부터 꺼내 같이 본다 (후기 +2)", eff: { tr_rev: 2, stat: { sense: 0.3 } }, text: "노트에 그날 적어 둔 세 줄을 읽어 줬다. 손님이 \"이걸 다 적어 두셨어요?\" 하고 놀랐다." }] };
}
// 달 끝(month): 다른 타로 장면이 없을 때만. 다시 올 손님이 먼저
function gcTick(s, r, scenes) {
  const T = s.tarot; if (!TR_GC.on || (T.lv || 0) < TR_GC.lv) return null;
  if (scenes.some((x) => x?.tag === "타로" || x?.kind === "event") || (s.sceneQ || []).some((x) => x?.tag === "타로")) return null;
  const G = (T.gc = T.gc || { t: -99, s: [] });
  if (s.t - (G.t ?? -99) < TR_GC.gap) return null;
  if (G.b && s.t >= G.b.at) { const g = GC.find((x) => x.id === G.b.id); delete G.b; if (g) { G.t = s.t; return gcBackScene(s, g); } }
  return gcScene(s, r);
}
function gcChoose(s, r, i, ok, sc) {
  const T = s.tarot, G = T?.gc, x = sc?.gc; if (!G || !x || x.back) return [];
  const k = x.k?.[i], good = (k === "firm" && ok) || (k === "more" && ok) || k === "hear" || k === "line";
  if (good && !G.b && r.chance(TR_GC.back)) G.b = { id: x.id, at: s.t + r.int(TR_GC.bk[0], TR_GC.bk[1]) }; /* 짝 장면은 일어난 뒤에만 보인다(미리 알리지 않는다) */
  return [];
}
export const gcTest = (s, back) => { const T = s.tarot; T.gc = T.gc || { t: -99, s: [] }; return back ? gcBackScene(s, GC[0]) : gcScene(s, { pick: (a) => a[0], chance: () => false, int: (a) => a }); }; // 시험용
export const GC_LIST = GC;

// ───────── 문의 만들기(달 시작) ─────────
function makeLeads(s, r) {
  const T = s.tarot;
  if (T.lv < 2) { T.queue = 0; T.leads = 0; T.repeatLeads = 0; return; }
  const seas = SEASON[(s.cal || 1) - 1] + (s.cal === 2 ? tx(s, "feb") : 0); // 12-15 트리 '2월 시리즈'(끈 판 +0)
  if (T.lv === 2) { // 무료 리딩 신청 DM
    T.leads = Math.round(clamp(3 + T.follow / 120, 3, 12) * (0.85 + 0.3 * r.range(0, 1)));
    T.queue = T.leads; T.repeatLeads = 0; T.wait = 0; if (rpgOn(s)) rpgLeads(s); return;
  }
  const base = [0, 0, 7, 11, 16][T.lv - 1] + T.follow / 300 + Math.min(14, T.reviews * 0.12);
  const rep = T.regulars * (0.7 + tx(s, "re")) * (rpgOn(s) && T.lv >= 3 ? setMix(s).re : 1) * (UND.at(s, "tarot", UND.TH.전문) ? TR_UND.rep : 1); // 11-28 이해도 전문: 단골이 조금 더 자주 다시 찾는다
  const mult = seas * priceDemand(s, T) * (0.7 + T.rep / 100 * 0.6) * (T.niche ? nicheX(s, "lead") : 1) * (SYN.on(s, "tr_insta") ? 1.12 + tx(s, "insta") : 1)
    * mod(s, "trLead", 1) * mod(s, "trMult", 1) /* 12-09 trMult(퍼포먼스 마케터·타로 덱·점집 분위기)는 전엔 아무 데서도 안 읽혔다 */ * (T.seen.includes("e12") ? (T.empathy ? 1.03 : T.bot ? 0.95 : 0.92 + tx(s, "ai")) : 1) * (T.room === "lease" ? 1.15 : 1) * (T.boundary ? 0.92 + tx(s, "bnd") : 1) * (s.era?.winter ? 0.95 : 1) * SJ.ramp(s, "tarot") * SJ.skillRamp(s, "tarot") * (1 + (T.buzzH || 0) / 100) * (TR_F30.style[T.style ?? 1]?.lead || 1) * (pkOn(s) ? TR_F30.peak.lead * (s.cal === 11 && T.pk.k === 2 ? TR_F30.peak.suneung : 1) : 1); // 유료 첫 달부터 초반 고생 · v4.25b 배우는 기간
  const cap = LEAD_CAP[T.lv - 1] * (T.brand ? 1.4 : 1) * (s.fullJob === "tarot" ? 1.25 : 1);
  const raw = (base * crK(T) + rep) * mult; /* 12-17 논란 바람: 새 문의만 준다 */
  const lead = cap * (1 - Math.exp(-raw / cap)) * (1 + 0.1 * r.normal());
  T.leads = Math.max(0, Math.round(lead * (rpgOn(s) ? rpgLeadPost(s) : 1))); // 12-15 주제 RPG: Lv5 그 주제 문의 +6%(상한 뒤, 끈 판 ×1)
  T.repeatLeads = Math.min(T.leads, Math.round(rep * mult * (T.leads / Math.max(1, raw))));
  T.rebuy = T.leads ? Math.round(T.repeatLeads / T.leads * 100) : 0;
  T.queue = Math.round(T.wait + T.leads); T.wait = 0;
  if (rpgOn(s)) rpgLeads(s); // 12-15 주제 RPG: 이번 달 문의의 주제·손님 유형 비율(난수 안 씀)
}

// ───────── 행동 ─────────
function doRead(s, r, boost) {
  const T = s.tarot, pi = SYN.pi(s), cap = capPerRead(s, boost);
  let n, lines = [];
  if (T.lv < 3) { // 무료 리딩(지인·선착순)
    n = T.lv === 1 ? Math.min(3, cap) : Math.min(T.queue, cap);
    if (T.lv >= 2) T.queue -= n;
    T.free += n; T.reads += n; T.reviews += n * (T.lv === 1 ? 0.55 : 0.8) * (boost > 1.1 ? 1.15 : 1) * (1 + tx(s, "freeRev"));
    T.rep = clamp(T.rep + n * 0.15 * (boost - 0.8), 0, 100);
    lines.push(`무료 리딩 ${n}건`, `후기 ${Math.floor(T.reviews)}개`);
  } else {
    n = Math.min(T.queue, cap); T.queue -= n;
    const unit = unitPrice(s), tail = T.tail ? n * 0.3 * 0.55 * pi : 0; // 꼬리 질문: 절반 넘게 붙는다
    const tip = boost >= 1.25 ? Math.round(n * unit * 0.08) : 0;
    const rev = Math.round(n * unit + tail + tip), fee = Math.round((n * unit + tail) * feeRate(T));
    s.cash += rev - fee; addMoney(s, "inc", "타로 상담료", rev); if (fee) addMoney(s, "exp", "타로 수수료", fee);
    T.paid += n; T.reads += n; T.gross += rev; T.reviews += n * 0.2 * (boost > 1.1 ? 1.2 : 1) * (rpgOn(s) ? setMix(s).rev : 1);
    T.rep = clamp(T.rep + n * 0.1 * (boost - 0.9), 0, 100);
    const p = clamp(0.03 + T.rep / 1500 + Math.max(0, boost - 1) * 0.08, 0.02, 0.15) * (UND.at(s, "tarot", UND.TH.전문) ? TR_UND.reg : 1) * (rpgOn(s) ? setMix(s).reg * ttlReg(s) * (1 + tx(s, "reg")) : 1); // 11-28 이해도 전문: 단골 전환 +10% · 12-15 명조합 단골 전환(난수 개수는 그대로)
    let nr = 0; for (let i = 0; i < n; i++) if (r.chance(p)) nr++; T.regulars += nr;
    lines.push(`리딩 ${n}건 +${won(rev)}`, ...(fee ? [`재능마켓 수수료 −${won(fee)}`] : []), ...(tip ? ["팁·후기 보너스"] : []), ...(nr ? [`단골 +${nr}`] : []));
  }
  const dr = Math.min(4, r1(n * drainPer(s)));
  s.mental = clamp(s.mental - dr, 0, 100); if (dr) lines.push(`멘탈 −${dr}`);
  T.served += n; gainStat(s, "talk", 0.3);
  if (rpgOn(s) && n > 0) lines.push(...rpgRead(s, n, T.lv >= 3)); // 12-15 주제 RPG: 읽은 문의를 주제·유형으로 센다
  const msg = T.lv < 3 ? r.pick(["친구가 카드를 보다가 갑자기 울었다. 카드는 핑계였다.", "\"너 이거 진짜 잘 맞는다?\" 연습이 칭찬으로 돌아왔다.", "3장 펼치기. 과거·현재·미래. 손님 표정이 먼저 답을 말했다."])
    : callsOn(T) ? r.pick(["통화 30분. 카드는 세 장, 질문은 열 개.", "\"그 사람 마음이요?\" 카드보다 손님 목소리를 먼저 들었다.", "밤 11시 통화. 끝나고 물 한 잔 마시고 멍하니 앉아 있었다."])
    : r.pick([s.co?.quit || s.co?.fired ? "저녁 지하철에서 텍스트 리딩 세 건. 카드 사진 찍고 답장." : "퇴근 지하철에서 텍스트 리딩 세 건. 카드 사진 찍고 답장.", "같은 '연인' 카드도 사람마다 다르게 읽힌다.", "\"이직할까요?\" 내가 매일 하던 질문이었다."]);
  return { lines, msg, n };
}

// ───────── f30 특이 요소 장면: 매일 찾아오는 단골 · 적중 기록부(말투) · 수능·신년 운세 대목 ─────────
function heavyScene(s) {
  const T = s.tarot, hv1 = (T.hvT ?? -99) < 0, H = TR_F30.heavy, rv = Math.round(H.pay * Math.max(0.5, unitPrice(s))); T.hvT = s.t; s._trF30 = { k: "ask" };
  return { kind: "event", tag: "타로", title: "매일 찾아오는 손님", onChoose: "tr_heavy", ...(hv1 ? { cine: "tr_heavy" } : {}), // 화보는 처음 한 번만
    text: `석 달째 하루에도 세 번씩 묻는 손님이 있다. 아침엔 "오늘 연락 올까요?", 점심엔 "지금은요?", 밤엔 "내일은요?" 이 손님만으로 한 달 ${won(rv)}. 그런데 답할수록 손님은 더 불안해진다.`,
    choices: [{ t: "하루 한 번, 주 3번까지로 선을 긋는다", eff: {}, text: "\"자주 보면 카드도 흐려져요.\" 손님은 잠시 서운해했다." },
      { t: "원하는 만큼 계속 받는다 (매달 돈 +, 멘탈이 점점 닳는다)", eff: {}, text: "알림이 울릴 때마다 카드를 섞었다." },
      { t: "상담센터를 권하고 리딩을 끊는다", eff: {}, text: "\"카드보다 이야기 들어 줄 사람이 필요해 보여요.\" 긴 침묵 뒤에 고맙다는 답이 왔다." }] };
}
function heavyFamScene(s) {
  const T = s.tarot, back = Math.round((T.hv?.sum || 0) / Math.max(1, T.hv?.m || 1)); s._trF30 = { k: "fam", back };
  return { kind: "event", tag: "타로", title: "손님 언니의 DM", onChoose: "tr_heavy",
    text: `모르는 계정에서 DM이 왔다. "동생이 월급 절반을 타로에 써요. 밤마다 선생님 답만 기다려요. 이게 상담이에요?" ${Math.max(1, T.hv?.m || 0)}달째 매일 오던 그 손님이다.`,
    choices: [{ t: `이번 달 리딩비를 돌려주고 끊는다 (−${won(back)})`, eff: {}, text: "환불하고 상담센터 번호를 보냈다. 마음 한쪽이 가벼워졌다." },
      { t: "성인이 선택한 일이라며 계속 받는다", eff: {}, text: "답장은 없었다. 대신 며칠 뒤 '의존 장사'라는 글이 돌았다." }] };
}
function styleScene(s) {
  const T = s.tarot; T.styleSeen = true;
  return { kind: "event", tag: "타로", title: "그래서 붙어요, 안 붙어요?", onChoose: "tr_style",
    text: `최종 면접을 본 손님이 카드를 보다 말고 묻는다. "흐름 말고요, 붙어요 안 붙어요?" 맞힌 리딩과 빗나간 리딩이 적중 기록부에 쌓인다. 지금까지 맞힘 ${T.hitN} · 빗나감 ${T.missN}.`,
    choices: [{ t: "가능성과 조건으로 말한다 (균형)", eff: {}, text: "\"면접에서 이 부분이 걸렸다면 확률은 반반이에요.\"" },
      { t: "\"붙습니다.\" 단정적으로 (맞히면 입소문, 빗나가면 악평)", eff: {}, text: "손님 눈이 반짝였다. 이제 결과만 남았다." },
      { t: "\"카드는 흐름만 보여 줘요.\" 애매하게 (안전, 재방문 ↓)", eff: {}, text: "손님은 고개를 끄덕였지만 뭔가 아쉬운 얼굴이었다." }] };
}
function peakScene(s) {
  const T = s.tarot, P = TR_F30.peak, c = Math.round(P.cost * SYN.pi(s)); T.pkAsk = s.t; s._trF30 = { cost: c };
  return { kind: "event", tag: "타로", title: "대목 준비", onChoose: "tr_peak",
    text: `달력을 넘겼다. 11월 수능, 12월·1월 신년운세. ${T.months >= 12 ? "작년엔 문의가 두 배로 몰려 절반을 놓쳤다." : "선배 리더들 말로는 이때 문의가 두 배로 몰려 절반은 놓친다고 한다."} 지금 '신년 운세 패키지'(정해진 스프레드·리포트 양식)를 만들어 두면 한 번에 더 많이, 더 비싸게 읽을 수 있다.`,
    choices: [{ t: "평소대로 그때그때 받는다", eff: {}, text: "준비는 없다. 몸으로 버티기로." },
      { t: `신년 운세 패키지를 만든다 (−${won(c)}, 다음 달 행동력 −${P.ap[0]})`, eff: {}, text: "'1년 치 흐름 12장 리포트' 양식이 완성됐다." },
      { t: `수능 응원 리딩까지 같이 (−${won(c * 2)}, 다음 달 행동력 −${P.ap[1]})`, eff: {}, text: "수험생 부모용 '시험 운 3장 리딩'도 만들었다. 11월이 기다려진다." }] };
}
function f30Event(s, r) {
  const T = s.tarot, H = TR_F30.heavy;
  if (T.hv && r.chance(H.famP + H.famUp * T.hv.m)) return heavyFamScene(s);
  if (T.lv >= 3 && s.cal === 10 && s.t - (T.pkAsk ?? -99) > 6) return peakScene(s);
  if (T.lv >= 3 && !T.styleSeen && T.paid >= 20) return styleScene(s);
  if (T.lv >= 3 && !T.hv && T.regulars >= H.reg && s.t - (T.hvT ?? -99) >= H.gap && r.chance(H.p)) return heavyScene(s);
  return null;
}
const F30_CHOOSE = {
  tr_heavy(s, r, i) {
    const T = s.tarot, H = TR_F30.heavy, o = s._trF30 || {}; s._trF30 = null;
    const rep = (v) => { T.rep = clamp(T.rep + v, 0, 100); return `타로 평판 ${v > 0 ? "+" : ""}${v}`; };
    if (o.k === "fam") {
      if (i === 0) { const b = o.back || 0; s.cash -= b; addMoney(s, "exp", "타로 비용", b); T.hv = null; return [`환불 −${won(b)}`, rep(2), "매일 오던 손님과 끝"]; }
      return [rep(-H.famRep), "계속 받는 중"];
    }
    if (i === 1) { T.hv = { m: 0, sum: 0 }; return ["매일 오는 손님: 매달 수입 +, 멘탈 −(점점 커져요)"]; }
    if (i === 2) { T.regulars = Math.max(0, T.regulars - 1); s.mental = clamp(s.mental + H.refMent, 0, 100); return [rep(H.refRep), `멘탈 +${H.refMent}`, "단골 −1"]; }
    return [rep(H.cutRep)];
  },
  tr_style(s, r, i) { const T = s.tarot; T.style = [1, 2, 0][i] ?? 1; return [`리딩 말투: ${TR_F30.style[T.style].n}`]; },
  tr_peak(s, r, i) {
    const T = s.tarot, P = TR_F30.peak, o = s._trF30 || {}; s._trF30 = null;
    if (!i) { T.pk = null; return []; }
    const c = (o.cost || P.cost) * i; s.cash -= c; addMoney(s, "exp", "타로 비용", c); s.apNext -= P.ap[i - 1]; T.pk = { k: i, t: s.t };
    return [`패키지 제작비 −${won(c)}`, `다음 달 행동력 −${P.ap[i - 1]}`, `11~1월: 한 번에 ×${P.cap} · 단가 ×${P.unit}${i === 2 ? " · 11월 수능 문의 ↑" : ""}`];
  },
};
export function setStyle(s, k) { const T = s.tarot; if (!TR_F30.style[k]) return { ok: false }; T.style = +k; T.styleSeen = true; return { ok: true, msg: `리딩 말투: ${TR_F30.style[k].n}` }; }
export function cutHeavy(s) { const T = s.tarot; if (!T.hv) return { ok: false }; T.hv = null; T.rep = clamp(T.rep + 1, 0, 100); return { ok: true, msg: "매일 오던 손님에게 선을 그었다(평판 +1)" }; }
// 시험(#autoN-tarot-f30heavy|f30fam|f30style|f30peak)
export function f30Test(s, r, what) {
  const T = s.tarot; Object.assign(T, { lv: Math.max(T.lv, 3), regulars: Math.max(T.regulars, 4), paid: Math.max(T.paid, 25), rep: Math.max(T.rep, 45) });
  if (what === "heavy") return heavyScene(s);
  if (what === "fam") { T.hv = { m: 5, sum: 5 * 12 }; return heavyFamScene(s); }
  if (what === "style") return styleScene(s);
  if (what === "peak") return peakScene(s);
  return null;
}

export default {
  key: "tarot", prefix: "tr_", hubName: "타로",
  init: () => (TRR.TR_RPG_ON ? { ...DEF(), rpg: TRR.rpgInit() } : DEF()), // 12-15 주제 RPG: 켠 판만 rpg 칸
  actions: {
    tr_read: { n: "리딩 상담", ap: 1, hp: 3, desc: "문의를 읽어 준다. 돈·후기·단골 +, 멘탈 −" },
    tr_practice: { n: "연습 노트", ap: 1, hp: 2, desc: "한 장 뽑고 해석 기록. 해석력·평판 +", stat: { sense: 0.4 } },
    tr_card: { n: "오늘의 카드 올리기", ap: 1, hp: 2, desc: "카드 이미지 + 문장 한 줄. 팔로워 +(같은 달 반복은 덜 오름)", stat: { sense: 0.3, write: 0.2 } },
    tr_booth: { n: "플리마켓·카페 부스", ap: 2, hp: 7, mental: -3, desc: "주말 대면 30분 4만. 장소 수수료 20%. 단골·팔로워 +", stat: { charm: 0.4 } },
    tr_kit: { n: "리딩 키트 만들기", ap: 1, hp: 3, desc: "질문·해석법을 묶어 디지털 키트로. 다 만들면 자는 동안 팔린다", stat: { write: 0.4 } },
    ...(TRR.TR_RPG_ON ? { tr_draw: { n: "내 손 덱 그리기", ap: 1, hp: 2, hide: 1, desc: "카드 78장을 직접 그린다", stat: { sense: 0.3 } } } : {}), // 12-15 주제 RPG 묶음 6(켤 때만, 생긴 판에서만 주제 카드에 보인다)
    tr_agent: { n: "후배 리더에게 위탁/해지", ap: 0, hp: 0, desc: "문의 70%를 대신 읽고 수익 40%를 가져가요(투잡 칸 +1)" },
    ...(TRR.TR_RPG_ON ? { tr_book: { n: "타로 해설서 펼치기", ap: 1, hp: 2, /* 12-21 재미 손질: 단추 이름을 타로 말로 */ desc: "고른 주제의 책을 읽는다. 그 주제 경험치 +8(달 2번)", stat: { sense: 0.2 } }, tr_peer: { n: "리더끼리 서로 카드 봐 주기", ap: 1, hp: 2, mental: -1, desc: "다른 리더와 서로의 리딩을 읽어 준다. 그 주제 경험치 +10(달 1번)", stat: { talk: 0.2 } } } : {}), // 12-15 주제 RPG 묶음 2(스위치를 켤 때만 있는 행동)
  },
  mg: { tr_read: "talk" },
  money: STREAMS,
  can(s, id) {
    const T = s.tarot;
    if (id === "tr_read") { if (T.agent) return "위탁 중엔 후배가 읽어요"; if (T.lv === 1 && T.notes < 5) return "연습 노트 5건부터"; if (T.lv >= 2 && T.queue <= 0) return "대기 문의가 없어요(오늘의 카드로 모아요)"; return null; }
    if (id === "tr_card") return T.lv < 2 ? "Lv2부터(연습 노트 20건)" : null;
    if (id === "tr_booth") { if (T.lv < 3) return "Lv3부터(유료 리딩을 시작해야)"; if (T.boothT === s.t && !(rpgOn(s) && tx(s, "bTwice") && T.rpg.b2 !== s.t)) return "이번 달 부스는 이미 했어요"; return null; }
    if (id === "tr_kit") { if (T.lv < 4) return "Lv4부터"; const kc = (T.brand ? 5 : 3) + tx(s, "kitCap"); if (T.kits >= kc) return `키트는 ${kc}개까지`; return null; }
    if (id === "tr_book" || id === "tr_peer") return rpgCan(s, id); // 12-15 주제 RPG 묶음 2
    if (id === "tr_draw") return drawCan(s); // 12-15 묶음 6
    if (id === "tr_agent") { if (T.agent) return SJ.slotLock(s, () => { T.agent = false; return () => { T.agent = true; }; }); return T.lv < 4 ? "Lv4부터(믿을 만한 후배가 생겨야)" : null; }
    return null;
  },
  act(s, r, id, arg, boost = 1) {
    const T = s.tarot, pi = SYN.pi(s), up = [];
    if (id === "tr_read") { const o = doRead(s, r, boost); checkLv(s, up); return { lines: [...o.lines, ...up], msg: o.msg }; }
    if (id === "tr_practice") {
      const g = Math.max(1, Math.round((4 + (s.st.sense || 0) / 20) * (SYN.on(s, "tr_class") ? 1.5 : 1) / (1 + T.practN * 0.4))) + tx(s, "note"); T.practN++;
      T.notes += g; if (T.lv >= 3) T.rep = clamp(T.rep + 0.8 / T.practN, 0, 100); gainStat(s, "talk", 0.2);
      if (rpgOn(s)) up.push(...rpgPractice(s, arg)); // 12-15 주제 RPG: 오늘 연습한 고민(주제)
      checkLv(s, up);
      return { lines: [`연습 노트 +${g}건 (${T.notes}건)`, ...(T.lv >= 3 ? ["해석 깊이 +"] : []), ...up], msg: r.pick(["오늘의 한 장: 은둔자. '혼자 있는 시간이 답을 준다.'", "역방향 컵 3. 친구들과의 약속이 깨지는 날? 실제로 깨졌다.", "카드 일기 한 페이지. 같은 카드가 어제와 다르게 보였다.", company(s) ? "펜타클 에이스. 월급날이었다. 우연이겠지." : "펜타클 에이스. 입금 알림이 울린 날이었다. 우연이겠지."]) };
    }
    if (id === "tr_card") {
      const g = Math.round((90 + (s.st.sense || 0) * 2.5 + (s.st.write || 0)) * (T.series ? 1.25 : 1) * (SYN.on(s, "tr_insta") ? 1.3 : 1) * Math.max(0.05, 1 - T.follow / (16000 + tx(s, "folCap"))) / (1 + T.cardN * (0.6 + tx(s, "cardDec"))) * boost * (0.8 + 0.4 * r.range(0, 1)));
      T.cardN++; const gx = rpgOn(s) ? Math.round(g * (tx(s, "follow") + deckFol(s, "card"))) : 0; T.follow = Math.max(0, T.follow + g + gx); // 12-15 주제 RPG 묶음 5: 콘텐츠형
      checkLv(s, up);
      return { lines: [`팔로워 +${g} (${Math.round(T.follow).toLocaleString()})`, ...up], msg: r.pick(["\"이 카드를 뽑은 당신, 오늘은 한 걸음 물러서야 합니다.\"", company(s) ? "출근 전 7시 업로드. 별 조명 아래 카드 한 장." : "아침 7시 업로드. 별 조명 아래 카드 한 장.", "'월요일 아침의 소드 8' 저장 수가 유독 높다. 다들 갇혀 있구나."]) };
    }
    if (id === "tr_booth") {
      if (rpgOn(s) && T.boothT === s.t) T.rpg.b2 = s.t; // 12-15 트리 '한 달 두 번 부스'
      T.boothT = s.t;
      const seas = Math.sqrt(SEASON[(s.cal || 1) - 1]), slots = clamp(Math.round((5 + (s.st.charm || 0) / 15 + T.rep / 20) * seas * (T.brand ? 1.3 + tx(s, "shopW") : 1) * (SYN.on(s, "tr_pr") ? 1.2 : 1) * (rpgOn(s) ? boothX(s) : 1)) + r.int(-1, 1), 3, 20 * (rpgOn(s) ? boothX(s, 1) : 1));
      const price = (T.brand ? 5 : 4) * pi, gross = Math.round(slots * price);
      const bs = rpgOn(s) ? boothSpot(s, arg) : null; // 12-15 주제 RPG: 부스 장소(장소 몫이 다르다. 협업·파티룸·상담실은 그대로)
      const feeR0 = SYN.on(s, "tr_pr") || T.room === "lease" ? 0 : T.partner ? 0.15 : bs ? TRR.SPOTS[bs].cut : 0.2, feeR = rpgOn(s) && feeR0 > 0 ? Math.max(0, feeR0 + tx(s, "bCut")) : feeR0, fee = Math.round(gross * feeR), cost = fee + Math.round(3 * pi);
      s.cash += gross - cost; addMoney(s, "inc", "타로 부스", gross); addMoney(s, "exp", "타로 비용", cost);
      const nr = Math.round(slots * (0.12 + tx(s, "bReg")) + (r.chance(0.5) ? 1 : 0)); T.regulars += nr; T.follow += rpgOn(s) ? Math.round(slots * 12 * (1 + deckFol(s, "booth"))) : slots * 12; T.reviews += slots * 0.3; T.reads += slots; T.gross += gross;
      T.rep = clamp(T.rep + 1, 0, 100);
      checkLv(s, up);
      const nm = T.brand ? "'타로의 밤' 워크숍" : SYN.on(s, "tr_pr") ? "내 파티룸 '타로의 밤'" : T.partner ? "북카페 부스" : bs ? `${TRR.spotN(bs)} 부스` : "플리마켓 부스";
      if (bs) up.push(...rpgBooth(s, bs, slots));
      if (rpgOn(s)) up.push(...boothKit(s)); // 12-15 트리 '키트 진열'
      return { lines: [`${nm} ${slots}명 +${won(gross)}`, fee ? `장소 수수료 −${won(fee)}` : "장소 수수료 0", `단골 +${nr}`, ...up], msg: r.pick(["줄이 생겼다. 동행자가 \"저도 볼래요\" 하고 앉았다.", "보라색 천, 촛불 조명, 카드 78장. 사진 찍는 사람이 더 많았다.", "8시간 앉아 있었더니 허리가 끊어질 것 같다. 그래도 얼굴 보고 하는 상담은 다르다."]) };
    }
    if (id === "tr_kit") {
      const g = Math.round((28 + (s.st.write || 0) / 3) * boost); T.kitProg += g;
      if (T.kitProg >= 100) { T.kitProg = 0; T.kits++; T.kitAge.push(0); checkLv(s, up); return { lines: [`리딩 키트 ${T.kits}호 출시!`, `${T.brand ? "굿즈 포함 " : ""}1개 ${T.brand ? "2.5" : "1.9"}만, 다음 달부터 팔려요`, ...up], msg: r.pick(["'이직 앞둔 당신을 위한 3장 스프레드' 노숀 키트 완성.", "PDF 32쪽. 내 연습 노트가 상품이 됐다."]) }; }
      return { lines: [`키트 작업 ${T.kitProg}%`], msg: "자주 받는 질문 30개를 정리 중. 답이 늘 비슷하다는 게 신기하다." };
    }
    if (id === "tr_book" || id === "tr_peer") return rpgStudy(s, id, arg); // 12-15 주제 RPG 묶음 2
    if (id === "tr_draw") return drawDeck(s); // 12-15 묶음 6
    if (id === "tr_agent") {
      T.agent = !T.agent;
      return { lines: [T.agent ? "위탁 계약: 문의 70%를 후배 리더가, 수익 40%를 가져가요" : "위탁 해지"], msg: T.agent ? "\"선생님 스타일대로 읽을게요. 어려운 손님은 넘길게요.\"" : "다시 내 목소리로 읽는다." };
    }
    return null;
  },
  monthStart(s, r) { const T = s.tarot; T.cardN = 0; T.practN = 0; T.served = 0; T.gross = 0; makeLeads(s, r); },
  onStart(s) {
    const T = s.tarot; if (T.started < 0) { T.started = s.t; const c = Math.round(3 * SYN.pi(s)); s.cash -= c; addMoney(s, "exp", "타로 비용", c); }
    stageOf(s); // 12-01 단계 기록 시작(스위치가 꺼져 있으면 아무 일도 안 한다)
    T.bSeen = s.burnouts || 0; T.queue = Math.max(T.queue, T.lv >= 2 ? 3 : 0);
  },
  onStop(s) {
    const T = s.tarot; T.agent = false;
    if (T.room === "lease") { const b = Math.round(500 * SYN.pi(s)); s.cash += b; addMoney(s, "inc", "타로 상담실 보증금", b); T.room = "none"; }
  },
  stopWhy: (s) => (s.tarot.agent ? "위탁을 먼저 해지하세요" : null),
  month(s, r, notes, scenes) {
    const T = s.tarot, pi = SYN.pi(s), M = s.month;
    T.months++;
    if (TR_FAME.on && TR_FAME.cr?.on && T.lv >= 3) { const C = TR_FAME.cr; /* 12-17 위기: 논란 바람 */
      if ((T.crT || 0) > 0) { T.crT--; if (T.crT === 0) notes.push("타로: 논란이 가라앉았어요. 새 문의가 다시 예전만큼 들어와요."); }
      else if (T.months >= C.from && T.months - (T.crM ?? -999) >= C.gap && r.chance(C.p)) { T.crT = C.mo; T.crM = T.months; T.crN = (T.crN || 0) + 1; const cv = (T.crN - 1 + (T.crM % 5)) % 5; /* 12-21 재미 손질: 퍼지는 글 다섯 벌(첫 번째 글은 판마다 다르다, 난수 안 씀) */ MGP.event(s, "tarot4", { job: "tarot", v: cv }); /* 12-19 미니게임 페이즈: 댓글 창에 직접 답하기 */ notes.push(`타로: ${MGP.crTx(cv).n}. 새 문의가 ${Math.round((1 - C.k) * 100)}%쯤 줄었어요. 단골은 그대로 찾아와요.`); }
    }
    if (TR_FAME.on && T.lv >= 3 && T.months % 12 === 0 && (T.paid || 0) > 0) { const pct = Math.round((fameK(T) / TR_FAME.lo - 1) * 100); if (pct >= 5) notes.push(`타로: 지금까지 돈 받고 본 상담 ${T.paid.toLocaleString("ko-KR")}건. 찾는 사람이 늘어 1회 값이 처음보다 ${pct}% 올랐어요.`); } /* 12-17 성장형: 오른 것은 눈에 보이게 */
    // 위탁: 후배가 남은 문의의 70%를 읽는다
    if (T.agent && T.lv >= 3 && T.queue > 0) {
      const n = Math.round(T.queue * 0.7), rev = Math.round(n * unitPrice(s) * 0.85), cut = Math.round(rev * (0.4 + tx(s, "agentCut"))), fee = Math.round(rev * feeRate(T));
      s.cash += rev - cut - fee; addMoney(s, "inc", "타로 상담료", rev); addMoney(s, "exp", "타로 수수료", cut + fee);
      T.queue -= n; T.paid += n; T.served += n; T.gross += rev;
      notes.push(`타로 위탁: 후배가 ${n}건 읽음(수익 40%${cut + fee >= 0.5 ? `·수수료 −${won(cut + fee)}` : ""})`);
    }
    // 남은 문의: 일부는 예약 대기로, 나머지는 떠난다
    if (T.lv >= 3) {
      const left = Math.max(0, T.queue), wait = Math.min(Math.round(left * 0.4), 6 + Math.round(T.regulars * 0.3)), lost = left - wait;
      T.wait = wait; T.queue = 0;
      // 평판은 '얼마나 제때·잘 읽어 줬나'를 향해 천천히 움직인다
      const ratio = T.served / Math.max(1, T.served + lost);
      const target = 30 + Math.min(25, (s.st.talk || 0) / 4) + ratio * 30 + (T.boundary ? 3 : 0) - (T.tail ? 5 : 0) + (T.empathy ? 5 : 0) - (T.bot ? 3 : 0) - (T.agent ? 6 : 0);
      T.rep = clamp(T.rep + (target - T.rep) * 0.2, 0, 100);
      if (lost >= 5) notes.push(`타로 문의 ${lost}건이 기다리다 떠났다(평판 −)`);
      T.waitM = T.wait >= 5 && T.rep >= 50 ? T.waitM + 1 : 0;
    } else { T.queue = 0; T.wait = 0; }
    // 단골 이탈
    T.regulars = Math.max(0, T.regulars - (T.regulars > 0 && r.chance(Math.min(1, T.regulars * 0.08 * (TR_F30.style[T.style ?? 1]?.churn || 1) * (rpgOn(s) ? Math.max(0.3, 1 + tx(s, "churn")) : 1))) ? Math.max(1, Math.round(T.regulars * 0.08)) : 0));
    // 구독
    if (T.subOn && T.lv >= 3) {
      const capS = 1 + T.lv + (T.brand ? 10 : 0) + tx(s, "subCap");
      if (T.regulars > 0) T.subs += (r.chance(clamp(T.regulars * 0.04 + (T.niche ? 0.1 : 0), 0, 0.9)) ? 1 : 0) + (T.regulars >= 12 && r.chance(0.4) ? 1 : 0);
      T.subs = Math.min(capS, T.subs); if (T.subs > 0 && r.chance(0.25)) T.subs--;
      if (T.subs > 0) { const rv = Math.round(T.subs * 3.5 * pi); s.cash += rv; addMoney(s, "inc", "타로 구독", rv); s.mental = clamp(s.mental - Math.min(4, T.subs * 0.25), 0, 100); T.gross += rv; }
    }
    // f30 매일 찾아오는 단골
    if (T.hv) {
      const H = TR_F30.heavy, rv = Math.round(H.pay * Math.max(0.5, unitPrice(s))), dm = Math.min(H.drainMax + tx(s, "hvMax"), Math.round((H.drain + H.drainUp * T.hv.m) * 10) / 10);
      s.cash += rv; addMoney(s, "inc", "타로 상담료", rv); T.gross += rv; s.mental = clamp(s.mental - dm, 0, 100); T.hv.m++; T.hv.sum = (T.hv.sum || 0) + rv;
      notes.push(`타로: 매일 오는 손님 ${T.hv.m}달째 +${won(rv)} · 멘탈 −${dm}`);
    }
    // f30 적중 기록부
    if (T.lv >= 3 && T.served > 0) {
      const Hc = TR_F30.hit, St = TR_F30.style[T.style ?? 1], n = Math.round(T.served * (rpgOn(s) ? hitShare(s) : Hc.share)); // 12-15 결과가 돌아오는 몫(트리·결정형·사건 카드 ↑, 오라클 몫은 기록에 안 셈)
      const p = clamp(Hc.base + (s.st.sense || 0) * Hc.perSense + (T.rep - 50) * Hc.perRep + (rpgOn(s) ? rpgHitP(s) + setMix(s).hit + tx(s, "eHit") * setMix(s).dsh.e : 0), Hc.lo, Hc.hi); // 12-15 주제 RPG: Lv8~ 그 주제 적중 +3%p
      let h = 0, m = 0; for (let i = 0; i < n; i++) if (r.chance(p)) h++; else m++;
      T.hitN += h; T.missN += m; if (rpgOn(s)) rpgHit(s, h, m, notes); // 12-15 주제 RPG: 적중·빗나감을 주제로 · 경험치
      T.buzzH = clamp((T.buzzH || 0) * Hc.decay + h * Hc.buzzPer * St.buzz * (rpgOn(s) ? rpgBuzzK(s) : 1), 0, Hc.buzzMax + tx(s, "buzzMax")); T.follow += Math.round(h * Hc.follow * St.buzz * (1 + tx(s, "hitFol"))) + (rpgOn(s) && h >= 2 ? tx(s, "live") : 0);
      if (m) T.rep = clamp(T.rep - m * Hc.missRep * St.miss * (rpgOn(s) ? rpgMissK(s) * rpgMissX(s) : 1), 0, 100); // 12-15 주제 RPG: Lv8~ 그 주제 빗나감 감점 절반
      if (h + m) notes.push(`타로 적중 기록: 맞힘 ${h} · 빗나감 ${m}${T.style === 2 && h >= 2 ? " · '그날 연락 온다' 캡처가 돌았다" : T.style === 2 && m >= 2 ? " · 빗나간 리딩 악평" : ""}`);
    } else T.buzzH = (T.buzzH || 0) * TR_F30.hit.decay;
    // 키트·굿즈(자동 판매)
    let kitRev = 0;
    if (T.kits) {
      const each = T.kitAge.map((a) => Math.min(25, (2.5 + T.follow / 2000) * Math.max(0.45, 1 - a * (0.03 + tx(s, "kitAge"))) * (0.85 + 0.3 * r.range(0, 1))));
      const sold = Math.round(each.reduce((a, b) => a + b, 0)); kitRev = Math.round(sold * (T.brand ? 2.5 : 1.9) * pi); // 12-15 가게형
      T.kitAge = T.kitAge.map((a) => a + 1);
    }
    if (T.bot) kitRev += Math.round(6 * pi);
    if (rpgOn(s)) kitRev += lateGoods(s); // 12-15 묶음 6: 내 손 덱 굿즈
    if (kitRev) { const f = Math.round(kitRev * 0.1); s.cash += kitRev - f; addMoney(s, "inc", "타로 키트·굿즈", kitRev); addMoney(s, "exp", "타로 수수료", f); T.gross += kitRev; }
    // 고정비
    const fix = Math.round(1 * pi) + (T.room === "hourly" ? Math.round(12 * pi) : 0);
    s.cash -= fix; addMoney(s, "exp", "타로 비용", fix);
    if (T.room === "lease") { const rent = Math.round(55 * pi * (1 + tx(s, "rent"))); s.cash -= rent; addMoney(s, "exp", "타로 상담실", rent); if (T.served < 20) notes.push(`상담실 예약률 미달(${T.served}건): 월세만 ${won(rent)} 나갔다`); }
    if (SYN.on(s, "tr_late")) s.hp = clamp(s.hp - 3, 0, s.hpMax);
    // 집계
    const sum = (o, ks) => ks.reduce((a, k) => a + (o[k] || 0), 0);
    const inc = sum(M.inc, STREAMS.inc), exp = sum(M.exp, STREAMS.exp), profit = inc - exp;
    const readRev = (M.inc["타로 상담료"] || 0) + (M.inc["타로 부스"] || 0) + (M.inc["타로 구독"] || 0);
    T.peak = Math.max(T.peak * 0.97, inc); // 최근 최고 매출(서서히 잊힌다)
    T.last = { leads: T.leads, served: T.served, inc, exp, profit, kit: kitRev, subs: T.subs, wait: T.wait };
    T.hist.push(Math.round(profit)); if (T.hist.length > 24) T.hist.shift();
    T.kh.push(kitRev); T.rh.push(readRev); if (T.kh.length > 12) T.kh.shift(); if (T.rh.length > 12) T.rh.shift();
    T.goodM = inc >= 200 * pi && T.rebuy >= 30 ? T.goodM + 1 : 0;
    // 번아웃(멘탈 0) 기록: 타로 하는 동안 생긴 것만
    const b = s.burnouts || 0; if (b > T.bSeen) { T.witch += b - T.bSeen; T.bSeen = b; }
    checkLv(s, notes);
    stageTick(s, notes, scenes); // 12-01 보드 단계화(스위치가 꺼져 있으면 아무 일도 안 한다)
    UND.fxNote(s, "tarot", T, notes, UND_NOTE); // 11-28 이해도 문턱을 넘은 달에 한 줄(스위치가 꺼져 있으면 아무 일도 안 한다)
    // 시즌 안내
    if (s.cal === 11 && T.lv >= 3) notes.push("타로: 다음 달부터 신년운세 시즌. 문의가 두 배 가까이 몰려요");
    const ev = f30Event(s, r) || (T.lv >= 1 ? pickEvent(s, r) : null); if (ev) scenes.push(ev);
    if (rpgOn(s)) rpgMonth(s, notes, scenes, !!ev); // 12-15 주제 RPG(끈 판은 건너뜀)
    const gc = ev ? null : gcTick(s, r, scenes); if (gc) scenes.push(gc); /* 12-21 재미 손질: 이번 달 기억에 남는 손님(4단계부터 석 달에 한 번 · 그달 RPG 장면이 있으면 다음에) */
    return profit;
  },
  value: (s) => (s.tarot?.room === "lease" ? Math.round(500 * SYN.pi(s)) : 0) + 3,
  passive(s) {
    const T = s.tarot; if (!T?.last) return 0;
    const auto = T.last.kit || 0;
    if (!T.agent) return Math.max(0, auto);
    const h = T.hist.slice(-6); return h.length ? Math.max(0, h.reduce((a, b) => a + b, 0) / h.length) : 0;
  },
  slot: (s) => !!s.tarot?.agent,
  todos(s) {
    const T = s.tarot, t = [];
    if (T.lv === 1 && T.notes < 20) t.push({ lv: 0, text: `타로 연습 노트 ${T.notes}/20` });
    if (!T.agent && T.lv >= 2 && T.queue > 0) t.push({ lv: T.queue >= 10 ? 2 : 1, text: `타로 문의 대기 ${T.queue}건(이번 달 안 읽으면 ${T.lv >= 3 ? "대부분 " : ""}떠나요)` });
    if (T.hv && s.mental < 45) t.push({ lv: 1, text: `매일 오는 손님 ${T.hv.m}달째: 선을 그을 때?` });
    if (pkOn(s)) t.push({ lv: 0, text: "신년 운세 패키지 판매 중(한 번에 더 많이 읽어요)" });
    if (s.mental < 30 && T.lv >= 3) t.push({ lv: 2, text: `멘탈 ${Math.round(s.mental)}: 리딩을 줄이고 쉬어요(감정 소진)` });
    if (T.kitProg > 0) t.push({ lv: 0, text: `리딩 키트 작업 ${T.kitProg}%` });
    return t;
  },
  eff(s, e, out) {
    const T = s.tarot, pi = SYN.pi(s);
    const money = (k, nm, v) => { if (!v) return; s.cash += v; addMoney(s, v > 0 ? "inc" : "exp", nm, Math.abs(v)); out.push(`${k} ${v > 0 ? "+" : "−"}${won(Math.abs(v))}`); if (v > 0) T.gross += v; };
    if (e.tr_cash) money("타로 수입", "타로 상담료", e.tr_cash);
    if (e.tr_booth) money("부스 수입", "타로 부스", e.tr_booth);
    if (e.tr_kit) money("키트 수입", "타로 키트·굿즈", e.tr_kit);
    if (e.tr_cost) { s.cash -= e.tr_cost; addMoney(s, "exp", "타로 비용", e.tr_cost); out.push(`타로 비용 −${won(e.tr_cost)}`); }
    if (e.tr_rep) { T.rep = clamp(T.rep + e.tr_rep, 0, 100); out.push(`타로 평판 ${e.tr_rep > 0 ? "+" : ""}${e.tr_rep}`); }
    if (e.tr_rev) { T.reviews += e.tr_rev; out.push(`타로 후기 +${e.tr_rev}`); }
    if (e.tr_free) { T.free += e.tr_free; T.reads += e.tr_free; out.push(`무료 리딩 +${e.tr_free}`); }
    if (e.tr_notes) { T.notes += e.tr_notes; out.push(`연습 노트 +${e.tr_notes}`); }
    if (e.tr_follow) { T.follow = Math.max(0, T.follow + e.tr_follow); out.push(`팔로워 ${e.tr_follow > 0 ? "+" : ""}${e.tr_follow}`); }
    if (e.tr_reg) { T.regulars = Math.max(0, T.regulars + e.tr_reg); out.push(`단골 ${e.tr_reg > 0 ? "+" : ""}${e.tr_reg}`); }
    if (e.tr_q) { if (T.lv >= 3) T.wait += e.tr_q; else T.queue += e.tr_q; out.push(`대기 문의 +${e.tr_q}`); }
  },
  choose: {
    ...F30_CHOOSE,
    tr_gc(s, r, i, ok, sc) { return gcChoose(s, r, i, ok, sc); }, /* 12-21 재미 손질: 이번 달 기억에 남는 손님 */
    tr_rpg(s, r, i, ok, sc) { return rpgChoose(s, r, i, ok, sc); }, // 12-15 주제 RPG 장면(첫 주제 · 벽 · 전직). 끈 판에서는 아무 일도 안 한다
    tr_ev(s, r, i, ok) {
      const T = s.tarot, ev = s._trEv?.id, ks = s._trEv?.k, pi = SYN.pi(s); s._trEv = null;
      if (ev === "e03" && i === 0) T.series = true;
      if (ev === "e06" && i === 0) { T.tail = true; return ["꼬리 질문 옵션 켜짐(리딩당 수입 +)"]; }
      if (ev === "e07" && i === 0) { T.subOn = true; T.subs = Math.max(1, T.subs); return [`월 구독 리딩 시작(1명 월 ${Math.round(3.5 * pi * 10) / 10}만)`]; }
      if (ev === "e08" && i === 0) { T.niche = "career"; if (rpgOn(s)) { T.rpg.focus = "career"; T.rpg.fT = s.t; } return ["전문 분야: 퇴사·이직(단가 +25%, 문의 −10%)"]; }
      if (ev === "e09" && i === 0) { T.boundary = true; return ["상담 범위 안내문(멘탈 소모 −35%)"]; }
      if (ev === "e10" && i === 0) { T.partner = true; T.boothT = s.t; return ["북카페 협업: 부스 수수료 15%"]; }
      if (ev === "e11" && i === 0) { if (T.kits >= (T.brand ? 5 : 3)) return ["키트는 이미 다 만들었어요"]; T.kitProg = Math.max(T.kitProg, 50); return ["다음 키트 50%"]; } // 12-01: 키트 상한에서 50%가 영영 남던 것
      if (ev === "e12") { if (i === 0) T.empathy = true; else T.bot = true; return [i === 0 ? "공감 상담: AI 앱 영향 없음" : "챗봇 상품: 월 6만 자동, 문의 −5%"]; }
      if (ev === "e16") {
        const key = (ks || ["hourly", "lease", "none"])[i];
        if (key === "hourly") { T.room = "hourly"; return ["시간제 공간 대여(월 12만, 단가 +10%)"]; }
        if (key === "lease") {
          const c = Math.round(800 * pi), lack = c - Math.floor(s.cash), out = [];
          if (lack > 0) { const a = Math.min(lack, Math.round(creditRoom(s))); if (a < lack) return [`돈이 모자라 계약하지 못했다(${won(c)} 필요)`]; addLoan(s, "신용대출", a, 0.065); s.cash += a; out.push(`신용대출 ${won(a)}`); } // 장면이 뜬 뒤 돈이 줄었을 때도 음수로 빼지 않는다
          s.cash -= c; addMoney(s, "exp", "타로 상담실", Math.round(300 * pi)); T.room = "lease"; return [...out, `상담실 계약: 인테리어 ${won(Math.round(300 * pi))} + 보증금 ${won(Math.round(500 * pi))}`, `월세 ${won(Math.round(55 * pi))}`];
        }
      }
      return [];
    },
  },
  migrate(s, T) { const d = DEF(); for (const k of Object.keys(d)) if (T[k] === undefined) T[k] = d[k]; if (!T.v) T.v = 1; if (TRR.TR_RPG_ON) rpgOf(s, T); else if (T.rpg) dropRpgScenes(s); }, // 12-15 주제 RPG: 켜면 예전 저장을 주제로 채우고, 끄면 남은 RPG 장면만 치운다(rpg 칸은 그대로 둔다)
  milestones: [
    { key: "tr_lv2", title: "노트 스무 장", test: (s) => s.tarot?.lv >= 2, lines: ["연습 노트 스무 장. 탑 카드 옆에 '다시 짓는다'고 적었다.", "이제 남의 카드를 펼칠 차례다. \"선착순 3명 무료 리딩.\""] },
    { key: "tr_lv3", title: "첫 손님의 후기", test: (s) => s.tarot?.lv >= 3, lines: ["\"처음 본 사람한테 이렇게 털어놓은 건 처음이에요.\"", "후기 열 개. 재능마켓에 '3장 리딩 1만 원'을 올렸다. 덱이 조금 무거워졌다."] },
    { key: "tr_paid", title: "5,000원의 무게", test: (s) => s.tarot?.paid >= 1, lines: ["알림: 결제 5,000원.", "커피 한 잔 값인데 손이 떨렸다. 누군가 내 말을 돈 내고 듣는다."] },
    { key: "tr_lv4", title: "단골이 생겼다", test: (s) => s.tarot?.lv >= 4, lines: ["매주 같은 시간에 같은 이름이 들어온다.", "\"선생님, 이번 주도요.\" 카드보다 그 사람 근황이 먼저 궁금하다."] },
    { key: "tr_lv5", title: "내 분야", test: (s) => s.tarot?.lv >= 5, lines: ["한 달 매출 150만. 프로필 첫 줄을 바꿨다.", "1,200명 중 한 명이 아니라, 이 고민엔 이 사람."] },
    { key: "tr_brand", title: "예약 대기", test: (s) => !!s.tarot?.brand, lines: ["예약 페이지에 '다음 가능일: 3주 뒤'가 떴다.", "팔로워 1만. 이제 카드가 아니라 내 이름을 보고 온다."] },
    { key: "tr_end_wait", end: true, kind: "good", epi: "타로 예약은 지금도 3주 뒤까지 차 있다. 카드보다 사람 얘기를 더 오래 듣는다.", title: "예약 대기 3주의 리더", test: (s) => { const T = s.tarot; if (!T) return false; if ((T.goodM || 0) >= 12) return true; const h = T.rh || []; return h.length >= 12 && h.reduce((a, b) => a + b, 0) / h.length >= 200 * (s.pi || 1) && (T.rebuy || 0) >= 30; }, /* 11-21: 연속 12달은 계절 탓에 거의 불가능 → 최근 12달 평균으로도 인정 */ lines: ["재구매율 30%, 월 매출 200만을 1년 동안 지켰다.", "카드를 뽑기 전에 다들 먼저 안부부터 묻는다."] },
    { key: "tr_end_goods", end: true, kind: "good", epi: "내가 그린 카드 덱이 팔린다. 리딩보다 택배 송장 뽑는 시간이 더 길다.", title: "카드 굿즈 브랜드", test: (s) => { const T = s.tarot; if (!T?.kh || T.kh.length < 12) return false; const k = T.kh.reduce((a, b) => a + b, 0), rd = T.rh.reduce((a, b) => a + b, 0); return k >= 150 + tx(s, "goodsEnd") && k > rd; }, lines: ["키트·굿즈 매출이 상담 매출을 넘었다.", "이제는 내가 만든 카드로 남들이 운을 점친다."] },
    { key: "tr_end_witch", end: true, kind: "bad", epi: "타로는 결국 내려놓았다. 남의 고민을 들어 주다 내 멘탈이 두 번 바닥났다.", title: "탈진한 마녀", test: (s) => (s.tarot?.witch || 0) >= 2, lines: ["멘탈 0. 두 번째다.", "남의 미래는 잘 보였는데, 내 내일은 보이지 않았다."] },
  ],
  perks: [
    { id: "p_tr_eye", n: "사람을 읽는 눈", line: "카드보다 표정이 먼저 보인다", pro: "타로 문의 +15%", m: { trLead: 1.15 }, got: "유료 리딩 1,000건 + 단골 60명", test: (s) => (s.tarot?.paid || 0) >= 1000 && (s.tarot?.regulars || 0) >= 60 },
    { id: "p_tr_calm", n: "선을 긋는 상담사", line: "들어 주되, 떠안지 않는다", pro: "리딩 멘탈 소모 −25%", m: { trDrain: 0.75 }, got: "리딩 1,500건 + 상담 범위 안내문 + 평판 79.5", test: (s) => (s.tarot?.reads || 0) >= 1500 + tx(s, "perkN") && !!s.tarot?.boundary && (s.tarot?.rep || 0) >= 79.5 },
  ],
  perkCine: { p_tr_eye: "tr_lv4", p_tr_calm: "tr_brand" },
  synergy: [
    { id: "tr_insta", kind: "good", n: "인별 × 타로", need: "인별그램 + 타로", desc: "'오늘의 카드'가 최고의 유입 채널: 팔로워 증가 +30%, 타로 문의 +12%", test: (s) => act(s, "tarot") && act(s, "insta") },
    { id: "tr_pr", kind: "good", n: "파티룸 × 타로", need: "운영 중인 파티룸 + 타로", desc: "'타로의 밤'을 내 파티룸에서: 부스 장소 수수료 0, 손님 +20%", test: (s) => act(s, "tarot") && act(s, "pr") && (s.pr?.rooms || []).some((x) => x.status === "open") },
    { id: "tr_class", kind: "good", n: "타로 클래스 × 타로", need: "취미 타로 원데이 클래스 + 타로", desc: "같이 배우는 사람들과 해석 연습: 연습 노트 +50%", test: (s) => act(s, "tarot") && (s.hb?.joined || []).includes("tarot") },
    { id: "tr_late", kind: "bad", n: "자정의 통화 상담 × 회사", need: "타로 Lv4 이상 + 회사 다니는 중", desc: "밤 11시 통화가 자정을 넘긴다: 매달 스태미너 −3", test: (s) => act(s, "tarot") && (s.tarot?.lv || 0) >= 4 && company(s) },
  ],
  traits: [
    { trait: "insider", t: "타로 손님이 친구를 데려온다(문의 +8%)", m: { trLead: 1.08 } },
    { trait: "homebody", t: "혼자 하는 텍스트 리딩이 편하다(멘탈 소모 −15%)", m: { trDrain: 0.85 } },
    { trait: "spotlight", t: "라이브 리딩 체질: 타로 문의 +8%", m: { trLead: 1.08 } }, // 12-09 컨설팅 '특강 +20%'를 여기로 옮김
    { trait: "earlybird", t: "밤 상담이 버겁다: 타로 멘탈 소모 +15%", m: { trDrain: 1.15 } },
  ],
  spots: { cafe: ["tr_practice"], market: ["tr_read"] },
};
// 화면에서 쓰는 조작
export function setPrice(s, v) { s.tarot.price = clamp(+v | 0, 0, priceList(s).length - 1); }
const UND_NOTE = [[600, "손님이 단골로 더 잘 남고, 단골이 더 자주 다시 찾아요."], [1000, "가격에 '심층 리딩'이 열렸어요(가격과 운영에서 골라요)."]];
export function setNiche(s, k) { const T = s.tarot; if (T.lv < 4) return { ok: false, msg: "전문 분야는 Lv4부터" }; if (rpgOn(s)) return setFocus(s, TRR.TOPICS[k] ? k : TRR.LEG_TOPIC[k] || k); if (!NICHES[k]) return { ok: false }; T.niche = k; return { ok: true, msg: `전문 분야: ${NICHES[k].n}` }; } // 12-15 주제 RPG: 켠 판은 간판 주제 일곱 가운데 하나
export function toggle(s, k) { const T = s.tarot; if (k === "tail") { if (T.lv < 4) return { ok: false, msg: "꼬리 질문은 Lv4부터" }; T.tail = !T.tail; return { ok: true, msg: T.tail ? "꼬리 질문 3,000원 켬" : "꼬리 질문 끔" }; } if (k === "boundary") { T.boundary = !T.boundary; return { ok: true, msg: T.boundary ? "상담 범위 안내문: 멘탈 소모 −35%, 문의 −8%" : "안내문 내림" }; } if (k === "sub") { if (T.lv < 4 && !T.subOn) return { ok: false, msg: "월 구독은 Lv4부터" }; T.subOn = !T.subOn; if (!T.subOn) T.subs = 0; return { ok: true, msg: T.subOn ? "월 구독 리딩 모집" : "구독 종료" }; } return { ok: false }; }
export function setRoom(s, k) {
  const T = s.tarot, pi = SYN.pi(s); if (!T.brand && T.lv < 5 && k !== "none") return { ok: false, msg: "상담실은 Lv5부터" };
  if (k === T.room) return { ok: false, msg: "이미 그렇게 하고 있어요" };
  const c = Math.round(800 * pi);
  if (k === "lease" && s.cash < c) return { ok: false, msg: `돈이 모자라요(${won(c)})` };
  if (T.room === "lease") { const b = Math.round(500 * pi); s.cash += b; addMoney(s, "inc", "타로 상담실 보증금", b); }
  if (k === "lease") { s.cash -= c; addMoney(s, "exp", "타로 상담실", Math.round(300 * pi)); }
  T.room = k; return { ok: true, msg: { none: "온라인만", hourly: "주말 시간제 공간 대여", lease: "상담실 계약(보증금 500 포함)" }[k] };
}

// ───────── 12-15 상담 주제 RPG(숨김 스위치 TR_RPG_ON, 기본 꺼짐) ─────────
// 데이터·순수 함수는 engine/tr_rpg.js. 여기 함수는 rpgOn(s) 일 때만 불린다(끈 판은 한 줄도 안 지나간다). 난수를 쓰지 않는다.
// 묶음 1: 문의에 주제·손님 유형 비율 · 읽은 문의를 주제·유형으로 세기 · 연습한 고민 · 부스 장소 · 간판 주제 · 첫 주제 장면
function rpgLeads(s) { // 묶음 4: 주제 달력 × 붐이 이번 달 주제 비율을, 붐이 몰고 오는 손님 유형이 유형 비율을 바꾼다(판 씨앗 해시, 난수 안 씀)
  const R = s.tarot.rpg, sd = s.seed ?? 0; R.mx = TRR.topicMix(R, TRR.monthExtra(sd, s.t, s.cal)); R.tm = TRR.typeMix(R.mx);
  const B = TRR.boomAt(sd, s.t); if (B) { R.tm[B.b.t] *= TRR.BOOM_G.typeW; R.tm = TRR.norm(R.tm); }
}
function rpgRead(s, n, paid) {
  const R = s.tarot.rpg, mx = R.mx || TRR.topicMix(R), tm = R.tm || TRR.typeMix(mx), c = TRR.splitAcc(n, mx, R.fa), y = TRR.splitAcc(n, tm, R.ta);
  for (const k of Object.keys(c)) { R.n[k] = (R.n[k] || 0) + c[k]; if (paid) { R.pd[k] = (R.pd[k] || 0) + c[k]; R.mc[k] = (R.mc[k] || 0) + c[k]; } }
  for (const t of Object.keys(y)) R.ty[t] = (R.ty[t] || 0) + y[t];
  let tb = 0; if (paid) { R.tf = (R.tf || 0) + n * TRR.TR_RPG.taboo; tb = Math.floor(R.tf); if (tb > 0) { R.tf -= tb; R.tb = (R.tb || 0) + tb; s.tarot.rep = clamp(s.tarot.rep + tb * 0.3, 0, 100); } } // 금기 질문(건강·빌려준 돈·소송)에는 선을 긋는다: 평판 + · 경험치 없음
  // 묶음 2: 경험치(유료 +0.5 · 무료 +0.3, 금기 몫은 뺀다) · Lv1~3 그 주제 후기 +5%/단계
  const G = TRR.TR_G, per = (paid ? G.xp.paid : G.xp.free) * (n > 0 ? Math.max(0, n - tb) / n : 1), rv0 = paid ? 0.2 : s.tarot.lv === 1 ? 0.55 : 0.8;
  let rv = 0; for (const k of Object.keys(c)) rv += c[k] * rv0 * (G.rev * (Math.min(G.upTo, TRR.gLv(R, k)) - 1) - (R.img === 2 && TRR.isFar(R.focus, k) ? 1 - TRR.TTL_G.far.rev : 0)); s.tarot.reviews = Math.max(0, s.tarot.reviews + rv); // 묶음 5: 간판이 굳으면 먼 주제 후기 ×0.8
  const up = xpMany(s, c, per); if (paid) up.push(...cbCount(s, y)); // 묶음 3: 명조합으로 읽은 손님 세기 · 조합 도감
  return [`읽은 고민: ${TRR.TOPIC_KEYS.filter((k) => c[k]).sort((a, b) => c[b] - c[a]).slice(0, 3).map((k) => `${TRR.topicN(k)} ${c[k]}`).join(" · ")}`, ...(tb ? [`카드로 답하지 않는 질문 ${tb}건에 선을 그었다 · 평판 +`] : []), ...up];
}
export const practiceTopic = (s, arg) => { const R = s.tarot?.rpg; return TRR.TOPICS[arg] ? arg : TRR.TOPICS[R?.ps] ? R.ps : R?.focus || "love"; };
function rpgPractice(s, arg) {
  const R = s.tarot.rpg, k = practiceTopic(s, arg); R.pr[k] = (R.pr[k] || 0) + 1; const out = [`연습한 고민: ${TRR.topicN(k)}`];
  if (TRR.atWall(R, k)) { const L = (R.wl[k] = R.wl[k] || { n: 0, m: {}, re: 0 }); L.nb = (L.nb || 0) + 1; if (L.nb >= TRR.TR_G.wall.notes) { const w = wallMat(s, k, "b"); if (w) out.push(w); } } // 묶음 2: 벽 앞에서 그 주제 연습 노트 세 번 = 공부 재료
  return [...out, ...xpLines(s, k, TRR.TR_G.xp.note)];
}
// 부스 장소: 고른 장소(R.bs) → 없으면 간판 주제가 잘 나오는 장소. 내 파티룸은 파티룸 × 타로가 있을 때만
const spotOk = (s, k) => !!TRR.SPOTS[k] && (!TRR.SPOTS[k].syn || SYN.on(s, "tr_pr"));
export function boothSpot(s, arg) {
  const R = s.tarot.rpg; if (SYN.on(s, "tr_pr")) return "party";
  if (spotOk(s, arg)) return arg; if (spotOk(s, R.bs)) return R.bs;
  const f = R.focus, L = TRR.SPOT_KEYS.filter((k) => !TRR.SPOTS[k].syn);
  return L.find((k) => TRR.SPOTS[k].tp[0] === f) || L.find((k) => TRR.SPOTS[k].tp.includes(f)) || "popup";
}
function rpgBooth(s, bs, slots) {
  const R = s.tarot.rpg; R.sp[bs] = (R.sp[bs] || 0) + 1;
  const mx = TRR.spotMix(bs), tm = TRR.typeMix(mx, bs, R.sp[bs] >= TRR.TR_RPG.bigN), c = TRR.splitAcc(slots, mx, R.fa), y = TRR.splitAcc(slots, tm, R.ta);
  for (const k of Object.keys(c)) R.n[k] = (R.n[k] || 0) + c[k]; for (const t of Object.keys(y)) R.ty[t] = (R.ty[t] || 0) + y[t];
  // 묶음 2: 부스 경험치 +6(그날 가장 많이 받은 고민) · 그 장소가 벽의 '경험' 재료인 주제
  const top = TRR.TOPIC_KEYS.filter((k) => c[k]).sort((a, b) => c[b] - c[a] || (R.focus === b) - (R.focus === a))[0], ex = [];
  for (const k of wallsNow(s)) if (TRR.wallN(R, k) === 0 && TRR.TR_WALL[k].spot === bs) { const w = wallMat(s, k, "e"); if (w) ex.push(w); }
  if (top) ex.push(...xpLines(s, top, TRR.TR_G.xp.booth));
  return [...rpgBoothLine(R, bs, c), ...ex];
}
const rpgBoothLine = (R, bs, c) => [`${TRR.spotN(bs)} 손님: ${TRR.TOPIC_KEYS.filter((k) => c[k]).sort((a, b) => c[b] - c[a]).slice(0, 3).map((k) => `${TRR.topicN(k)} ${c[k]}`).join(" · ")}${R.sp[bs] === TRR.TR_RPG.bigN ? " · 큰손 손님이 섞이기 시작했다" : ""}`];
function rpgMonth(s, notes, scenes, ev) {
  const T = s.tarot, R = T.rpg;
  if (!R.pk && (T.seen.includes("e02") || T.lv >= 3)) { R.pk = 1; if (T.lv === 2) scenes.push(TRR.firstScene()); } // 첫 주제: 무료 신청 DM 장면(e02) 바로 뒤
  R.m3.push(R.mc || {}); if (R.m3.length > TRR.TR_RPG.recent) R.m3.splice(0, R.m3.length - TRR.TR_RPG.recent); R.mc = {};
  rpgTick2(s, notes, scenes, ev); // 묶음 2: 본업·취미 연결 · 벽 장면(그달 타로 장면이 없을 때 하나) · Lv10 강의
  rpgTick3(s, notes); // 묶음 3: 지난 회차 조합 도감 · Lv4 힌트
  rpgTick5(s, notes, scenes, ev); // 묶음 5: 칭호 · 간판 이미지 · 전직(스킬 트리)
  lateTick(s, notes, scenes, ev); // 묶음 6: 10년 뒤(주제 섞기 · 새 주제 · 내 손 덱)
  if (T.lv >= 3) { const B = TRR.boomAt(s.seed ?? 0, s.t); if (B) { const nm = B.b.f.length > 2 ? "모든 주제" : B.b.f.map(TRR.topicN).join("·"); // 묶음 4: 붐은 일어난 달에만 적는다
    if (B.a === 0) { notes.push(`타로: ${B.b.x}`); log(s, `타로 ${B.b.n}`, "work"); R.bh = R.bh || {}; R.bh[B.b.k] = (R.bh[B.b.k] || 0) + 1; if (R.focus && B.b.f.includes(R.focus)) R.bs1 = (R.bs1 || 0) + 1; }
    else if (B.a === 1 && ![11, 12, 1].includes(s.cal)) notes.push(B.b.f.length > 2 ? "타로: 재능마켓 타로 상담사가 한 달 새 두 배로 늘었다" : `타로: 재능마켓 '${nm}' 상담사가 한 달 새 두 배로 늘었다`); } }
}
// 예전 저장(끈 채 키운 판)을 켜서 불러올 때: 유료 누적을 전문 분야 60% · 나머지 고르게 나누고, 간판은 전문 분야에서
function rpgAdopt(s, T) {
  const R = TRR.rpgInit(), f = T.niche ? TRR.LEG_TOPIC[T.niche] : null, add = (o, c) => { for (const k of Object.keys(c)) o[k] = (o[k] || 0) + c[k]; };
  const rest = Object.fromEntries(TRR.TOPIC_KEYS.filter((k) => k !== f).map((k) => [k, 1]));
  const pd = f ? { ...TRR.split(Math.round((T.paid || 0) * 0.6), { [f]: 1 }), ...{} } : {}; add(pd, TRR.split((T.paid || 0) - (pd[f] || 0), TRR.norm(f ? rest : Object.fromEntries(TRR.TOPIC_KEYS.map((k) => [k, TRR.TOPICS[k].b])))));
  R.pd = pd; add(R.n, pd); add(R.n, TRR.split(T.free || 0, TRR.norm(Object.fromEntries(TRR.TOPIC_KEYS.map((k) => [k, TRR.TOPICS[k].b])))));
  if ((T.paid || 0) + (T.free || 0) > 0) R.old = 1;
  for (const k of TRR.TOPIC_KEYS) { const x = (pd[k] || 0) * TRR.TR_G.xp.paid + ((R.n[k] || 0) - (pd[k] || 0)) * TRR.TR_G.xp.free; if (x > 0) TRR.addXp(R, k, x); } // 묶음 2: 쌓인 리딩을 경험치로(첫 벽 앞에서 멈춘다)
  R.focus = f || (T.lv >= 2 && R.old ? TRR.topTopic(R, "pd") || TRR.topTopic(R) : null); R.pk = T.seen?.includes("e02") || T.lv >= 3 ? 1 : 0;
  T.rpg = R;
}
function rpgOf(s, T) { if (!T.rpg) rpgAdopt(s, T); const R = T.rpg, z = TRR.rpgInit(); for (const k of Object.keys(z)) if (R[k] === undefined) R[k] = z[k];
  if ((R.v || 1) < 2) { for (const k of TRR.TOPIC_KEYS) { const x = (R.pd[k] || 0) * TRR.TR_G.xp.paid + Math.max(0, (R.n[k] || 0) - (R.pd[k] || 0)) * TRR.TR_G.xp.free; if (x > 0 && !(R.gxp[k] > 0)) TRR.addXp(R, k, x); } } // 묶음 1 저장(v1) → 읽은 수를 경험치로
  if (R.dir && !R.tr.c1 && TT.TR_TREE.dirs[R.dir]) { TREE.classUp1(TT.TR_TREE, R.tr, R.dir, R.dT ?? s.t); if (R.dir2) TREE.classUp2(TT.TR_TREE, R.tr, s.t); } // v3(묶음 5 전직만) → v4 트리 전직
  R.v = Math.max(R.v || 1, z.v); if (T.niche && !R.focus) R.focus = TRR.LEG_TOPIC[T.niche]; return R; }
function dropRpgScenes(s) { // 켠 채 떠 있던 주제 RPG 장면(첫 주제·벽·전직·새 주제)을 끈 판에서 치운다
  const no = (q) => typeof q?.onChoose === "string" && q.onChoose === "tr_rpg"; if (no(s.pending)) s.pending = null; for (const k of ["sceneQ", "sceneLater"]) if (Array.isArray(s[k])) s[k] = s[k].filter((q) => !no(q)); }
function rpgChoose(s, r, i, ok, sc) {
  if (!rpgOn(s)) return []; const T = s.tarot, R = T.rpg;
  if (sc?.trRpg === "first") { const x = TRR.FIRST[i] || TRR.FIRST[0]; R.f0 = x.k; if (!T.niche) { R.focus = x.k; R.fT = s.t; } return [`주로 받는 고민: ${TRR.topicN(x.k)}`]; }
  if (sc?.trRpg === "wall") return wallChoose(s, i, ok, sc); // 묶음 2
  if (sc?.trRpg === "dir" || sc?.trRpg === "cls2") return clsPick(s, i, sc); // 묶음 5·5-2: 1·2차 전직(스킬 트리)
  if (sc?.trRpg === "nt") return ntPick(s, i, sc); // 묶음 6: 새 주제 이름
  return [];
}
export const focusFree = (s) => { const R = s.tarot?.rpg; return !R?.focus || !s.tarot.niche || s.t - (R.fT ?? -99) >= TRR.TR_RPG.focusGap; };
// 간판 주제(4단계부터 전문 분야 자리, 그 전엔 '주로 받는 고민'). 석 달에 한 번
export function setFocus(s, k) {
  if (!rpgOn(s)) return { ok: false, msg: "" }; const T = s.tarot, R = T.rpg; if (!TRR.TOPICS[k]) return { ok: false, msg: "" };
  if (R.focus === k && (T.niche || T.lv < 4)) return { ok: false, msg: "이미 그 주제예요" };
  if (T.niche && !focusFree(s)) return { ok: false, msg: "간판을 바꾼 지 아직 석 달이 안 됐어요" };
  R.focus = k; R.fT = s.t; if (T.lv >= 4) T.niche = TRR.TOPICS[k].leg;
  return { ok: true, msg: T.lv >= 4 ? `간판 주제: ${TRR.topicN(k)}` : `주로 받는 고민: ${TRR.topicN(k)}` };
}
export function setPractice(s, k) { if (!rpgOn(s) || !TRR.TOPICS[k]) return { ok: false, msg: "" }; s.tarot.rpg.ps = k; return { ok: true, msg: `연습할 고민: ${TRR.topicN(k)}` }; }
export function setSpot(s, k) { if (!rpgOn(s) || !spotOk(s, k)) return { ok: false, msg: "" }; s.tarot.rpg.bs = k; return { ok: true, msg: `부스 장소: ${TRR.spotN(k)}` }; }
// 화면용 요약(읽기만)
export function rpgView(s) {
  if (!rpgOn(s)) return null; const T = s.tarot, R = T.rpg, q = Math.max(T.queue || 0, T.leads || 0);
  const lv = TRR.TOPIC_KEYS.filter((k) => (R.gxp[k] || 0) > 0).map((k) => ({ k, lv: TRR.gLv(R, k), bar: TRR.lvBar(R, k), wall: TRR.atWall(R, k) ? wallInfo(s, k) : null, hit: R.hit[k] || 0, mis: R.mis[k] || 0 })).sort((a, b) => (R.focus === b.k) - (R.focus === a.k) || b.lv - a.lv || (R.gxp[b.k] || 0) - (R.gxp[a.k] || 0));
  return { R, focus: R.focus, q, topics: R.mx ? TRR.topicLine(R.mx, q) : "", types: R.tm ? TRR.typeLine(R.tm, q) : "", spot: T.lv >= 3 ? boothSpot(s) : null, ps: practiceTopic(s), free: focusFree(s), lv, video: videoLeft(s), book: bookLeft(s), peer: peerLeft(s), pt: R.pt || 0, slots: setSlots(s), mix: T.lv >= 3 ? setMix(s) : null, boom: T.lv >= 3 ? TRR.boomAt(s.seed ?? 0, s.t) : null, ttl: ttlList(s), img: R.img || 0, dir: dirName(R), tree: treeView(s), late: lateView(s) };
}
// 측정 봇(sim/balance_bot.mjs 타로 봇 맨 앞 한 줄). 끄면 바로 false, 난수를 쓰지 않는다. 행동력이 드는 행동은 묶음 2부터
export function rpgBot(s, tryA, rnd, c) {
  if (!rpgOn(s) || !s.sj?.active?.includes("tarot") || s.pending) return false; const T = s.tarot, R = T.rpg;
  if (T.lv >= 4 && !T.niche) { let f = TRR.topTopic(R, "pd") || R.f0 || "love"; const X = TRR.TOPICS[f]; if (X.lead * X.unit < 0.95) f = TRR.u01(`${s.seed ?? 0}:trbf`) < 0.5 ? "career" : "love"; setFocus(s, f); }
  // 묶음 2: 영상은 간판 주제로 달 2번(행동력 없음) · 벽 앞이면 모자란 재료만 채운다(공부 = 책, 인연 = 합평, 경험 = 그 장소로 부스)
  treeBot(s); lateBot(s); // 묶음 5-2·6: 포인트 찍기 · 섞은 상품 고르기
  if (T.lv < 2) return false;
  if (drawCan(s) === null && tryA && (s.ap || 0) >= 2 && s.hp >= 30 && tryA(s, "tr_draw")) return true; // 묶음 6: 내 손 덱
  { const n = setSlots(s); if (n >= 2 && !R.sets[1]) setSet(s, 1, { d: "b", p: "rel", t: "anx" }); if (n >= 3 && !R.sets[2]) setSet(s, 2, { d: "b", p: "ab", t: "dec" }); } // 묶음 3: 덱은 사지 않고 기본 덱 명조합(그 사람 속마음 · 이직 A냐 B냐)
  const wk = wallsNow(s)[0], W = wk ? wallInfo(s, wk) : null, miss = (m) => !!W && !W.wait && W.slots.some((x) => x.k === m && !x.ok);
  if (miss("e")) R.bs = TRR.TR_WALL[wk].spot; else if (R.bs && W === null) delete R.bs;
  const vf = R.focus && !TRR.atWall(R, R.focus) ? R.focus : wk || R.focus; for (let k = 0; k < TRRB.video && videoLeft(s) > 0 && vf; k++) watchVideo(s, vf);
  if (W && !W.wait && tryA && (s.ap || 0) >= 2 && s.hp >= 30 && s.mental > 25) { if (miss("r") && peerLeft(s) && tryA(s, "tr_peer", wk)) return true; if (miss("b") && bookLeft(s) && tryA(s, "tr_book", wk)) return true; }
  return false;
}
const TRRB = TRR.TR_G.bot;
export const rpgPick = (s, sc) => (sc?.trRpg === "first" ? TRR.firstBotPick(s.seed ?? 0) : sc?.trRpg === "dir" ? (typeof process !== "undefined" && process.env?.TRTREE_DIR ? sc.best?.[0] ?? 0 : s.tarot.style === 2 ? 1 : [0, 0, 2, 3][Math.floor(TRR.u01(`${s.seed ?? 0}:trdir`) * 4)]) : Array.isArray(sc?.best) && sc.best.length ? sc.best[0] : 0);

// ───────── 12-15 주제 RPG 묶음 2: 주제 Lv1~10 · 세 번의 벽 · 주제 책·동료 리더 합평·상담 영상 · 본업·취미 연결 · 단계 힘 ─────────
// 숫자는 tr_rpg.js TR_G. 끈 판은 한 줄도 안 지나간다. 난수를 쓰지 않는다(벽 판정은 core 가 장면 선택지의 check 로 굴린다).
const TN = (k) => TRR.topicN(k);
const T0 = (s) => s.tarot.lv;
function gxpAdd(s, k, n) {
  const R = s.tarot?.rpg; if (!R || !TRR.TOPICS[k] || !(n > 0)) return [];
  const w0 = TRR.wallN(R, k), cap = TRR.gxpCap(w0), x0 = R.gxp[k] || 0, l0 = x0 > 0 ? TRR.gLv(R, k) : 0;
  TRR.addXp(R, k, n); const l1 = TRR.gLv(R, k), out = [];
  if (l0 && l1 > l0) { out.push(`${TN(k)} Lv${l1} ${TRR.lvName(l1)}`); log(s, `타로 ${TN(k)} 상담 Lv${l1} ${TRR.lvName(l1)}`, "work"); }
  if (x0 < cap && (R.gxp[k] || 0) >= cap) { out.push(`${TN(k)} '${TRR.wallName(k, w0)}' 앞에 섰다`); log(s, `타로 ${TN(k)} '${TRR.wallName(k, w0)}' 앞에 섰다`, "work"); }
  return out;
}
function xpLines(s, k, n) { const R = s.tarot.rpg, x0 = R.gxp[k] || 0, up = gxpAdd(s, k, n), d = Math.round(((R.gxp[k] || 0) - x0) * 10) / 10; return [d > 0 ? `${TN(k)} 경험치 +${d}` : `${TN(k)} 경험치는 벽 앞에서 멈춤`, ...up]; }
// 여러 주제에 나눠 주는 경험치(리딩). 줄은 Lv 오름·벽만
function xpMany(s, by, per) { const out = []; for (const k of Object.keys(by)) if (by[k] > 0) out.push(...gxpAdd(s, k, by[k] * per)); return out; }
// 단계 힘(이번 달 문의 비율로 나눠 건다)
function rpgUnit(s) { const R = s.tarot.rpg; return (1 + (TRR.TR_G.lv7 - 1) * TRR.shareAt(R, 7)) * lateUnit(s); } // 묶음 6: 새 주제 원조 건당 값
function rpgLeadPost(s) { const T = s.tarot, R = T.rpg, sd = s.seed ?? 0; rpgLeads(s); return treeLead(s) * lateLead(s) * (1 + TRR.TR_G.lv5 * TRR.shareAt(R, 5)) * (T.niche ? TRR.calLead(R.focus, s.cal) : 1) * TRR.boomLead(R.mx, sd, s.t, s.cal) * ttlLead(s); } // 묶음 4: 간판 달력 · 붐 몫 · 묶음 5: 칭호·간판 이미지
function rpgHitP(s) { return TRR.TR_G.lv8.hit * TRR.shareAt(s.tarot.rpg, 8); }
function rpgMissK(s) { return 1 - (1 - TRR.TR_G.lv8.miss) * TRR.shareAt(s.tarot.rpg, 8); }
// 적중·빗나감을 주제로 나눠 적고 경험치(맞힘 +3 · 빗나감 +1)
function rpgHit(s, h, m, notes) {
  const R = s.tarot.rpg, mx = R.mx || TRR.topicMix(R); R.ha = R.ha || {}; R.ma = R.ma || {};
  const hc = TRR.splitAcc(h, mx, R.ha), mc = TRR.splitAcc(m, mx, R.ma), up = [];
  for (const k of Object.keys(hc)) { R.hit[k] = (R.hit[k] || 0) + hc[k]; up.push(...gxpAdd(s, k, hc[k] * TRR.TR_G.xp.hit)); }
  for (const k of Object.keys(mc)) { R.mis[k] = (R.mis[k] || 0) + mc[k]; up.push(...gxpAdd(s, k, mc[k] * TRR.TR_G.xp.miss)); }
  if (up.length) notes.push(`타로: ${up.join(" · ")}`);
}
// 벽 재료 한 칸(그 주제가 벽 앞일 때만). 새로 채웠으면 한 줄. k: r 인연 · e 경험(첫 벽만) · b 공부
function wallMat(s, k, m) {
  const R = s.tarot.rpg; if (!TRR.TOPICS[k] || !TRR.atWall(R, k)) return null; const n = TRR.wallN(R, k);
  if (m === "e" && n !== 0) return null;
  const L = (R.wl[k] = R.wl[k] || { n: 0, m: {}, re: 0 }); L.m = L.m || {}; if (L.m[m]) return null; L.m[m] = 1;
  return `${TN(k)} '${TRR.wallName(k, n)}' 재료: ${TRR.matName(k, n, m)}`;
}
// 벽 카드: 세 칸 { k, n 재료 이름, how 채우는 법, ok } · ready 장면이 뜰 만큼 찼나 · wait 막힌 뒤 숨 고르는 중
export function wallInfo(s, k) {
  const R = s.tarot?.rpg; if (!R || !TRR.TOPICS[k] || !TRR.atWall(R, k)) return null;
  const n = TRR.wallN(R, k), L = R.wl[k] || {}, m = L.m || {}, W = TRR.TR_G.wall, need = n === 1 ? W.f2 : W.f3, done = n === 1 ? R.hit[k] || 0 : R.pd[k] || 0;
  const S = n === 0 ? [["r", "리더끼리 서로 카드 봐 주기"], ["e", `${TRR.spotN(TRR.TR_WALL[k].spot)}에서 부스`], ["b", `해설서 · 연습 노트 ${W.notes}번`]]
    : [["f", `${TN(k)} ${n === 1 ? "적중" : "유료 리딩"} ${Math.min(done, need)}/${need}`], ["r", "리더끼리 서로 카드 봐 주기"], ["b", `해설서 · 연습 노트 ${W.notes}번`]];
  const slots = S.map(([x, how]) => ({ k: x, n: TRR.matName(k, n, x), how, ok: x === "f" ? done >= need : !!m[x] }));
  const got = slots.filter((x) => x.ok).length;
  return { k, n, name: TRR.wallName(k, n), slots, got, ready: got >= 2 && (n === 0 || slots[0].ok), wait: (L.re || 0) > s.t, fails: L.f || 0 };
}
export const wallsNow = (s) => { const R = s.tarot?.rpg; return !R ? [] : Object.keys(R.gxp).filter((k) => TRR.TOPICS[k] && TRR.atWall(R, k)).sort((a, b) => (R.focus === b) - (R.focus === a) || R.gxp[b] - R.gxp[a]); };
function wallScene(s, k, I) {
  const G = TRR.TR_G.wall, n = I.n, X = n === 0 ? TRR.TR_WALL[k] : TRR.TR_WALL2[n], dc = G.dc[I.got >= 3 ? 1 : 0] + n * G.tier, F = (t) => t.replace(/\{F\}/g, TN(k));
  const st2 = n === 0 ? TRR.TR_WALL[k].st : "sense";
  const ng = [`손님이 고개를 끄덕이는데 눈은 딴 데를 봤다. 같은 '${TN(k)}' 질문에 같은 문장이 또 나왔다. 상담이 끝나고 덱을 섞다 말았다.`, /* 12-21 재미 손질: 벽마다 다른 실패 글(네 RPG 같은 뼈대였다) */
    "맞혔다는 후기보다 빗나갔다는 후기가 먼저 눈에 들어왔다. 다음 손님 앞에서 카드 이름이 잠깐 생각나지 않았다.",
    `예약 칸은 찼는데 내 리딩이 남의 리딩처럼 들렸다. 상담실 불을 끄고 한참 앉아 있었다.`][Math.min(2, n)];
  return { kind: "event", tag: "타로", title: `${TN(k)} · ${I.name}`, onChoose: "tr_rpg", trRpg: "wall", trF: k, trW: n, best: [TRR.chkP(s.st, st2, dc) > TRR.chkP(s.st, "talk", dc) ? 1 : 0], // 추천은 확률이 높은 판정 쪽
    text: `${F(X.x)}\n\n모아 둔 재료: ${I.slots.filter((y) => y.ok).map((y) => y.n).join(" · ")}`,
    choices: [
      { t: "손님에게 먼저 말을 건넨다", check: { stat: "talk", dc }, ok: { text: F(X.okN), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } },
      { t: n === 0 ? TRR.TR_WALL[k].stT : "카드보다 손님 쪽을 오래 본다", check: { stat: st2, dc }, ok: { text: F(X.ok), eff: { mental: 4 } }, ng: { text: ng, eff: { mental: -3 } } },
      { t: "덱을 한 달 쉬게 둔다", eff: {}, text: "덱을 천에 싸서 서랍에 넣었다. 다음 달엔 처음 산 날처럼 섞어 볼 것이다." }, /* 12-21 재미 손질: '한 달 더 묵혀 둔다'(네 RPG 같은 말) */
    ] };
}
function wallChoose(s, i, ok, sc) {
  const R = s.tarot.rpg, k = sc?.trF; if (!TRR.TOPICS[k] || !TRR.atWall(R, k) || TRR.wallN(R, k) !== sc.trW) return [];
  const L = (R.wl[k] = R.wl[k] || { n: 0, m: {}, re: 0 }), nm = TRR.wallName(k, L.n);
  if (i === 2) return ["덱을 한 달 쉬게 뒀다"];
  if (!ok) { L.re = s.t + TRR.TR_G.wall.re - 1; L.f = (L.f || 0) + 1; R.wf = (R.wf || 0) + 1; log(s, `타로 ${TN(k)} '${nm}'에 막혔다`, "work"); return [`${TN(k)} '${nm}'에 막혔다`, "모은 재료는 남았다"]; }
  L.n++; L.m = {}; L.nb = 0; L.re = 0; R.pt = (R.pt || 0) + 1; log(s, `타로 ${TN(k)} '${nm}'을 넘었다`, "work");
  return [`${TN(k)} '${nm}'을 넘었다`, `${TN(k)} Lv${TRR.gLv(R, k)} ${TRR.lvName(TRR.gLv(R, k))}`, ...gxpAdd(s, k, TRR.TR_G.xp.wall)];
}
// 주제 책 · 합평 · 영상의 주제: 고른 주제(arg) → 연습할 고민 → 간판 → 연애
export const studyTopic = (s, arg) => practiceTopic(s, arg);
const perM = (o, t) => (o && o.t === t ? o.n : 0);
export const bookLeft = (s) => { const R = s.tarot?.rpg; return R ? Math.max(0, TRR.TR_G.per.book - perM(R.bk, s.t)) : 0; };
export const videoLeft = (s) => { const R = s.tarot?.rpg; return R ? Math.max(0, TRR.TR_G.per.video + tx(s, "vid") - perM(R.vd, s.t)) : 0; };
export const peerLeft = (s) => (s.tarot?.rpg && s.tarot.rpg.pe !== s.t ? 1 : 0);
function rpgCan(s, id) {
  if (!rpgOn(s)) return "타로 상담 주제가 꺼져 있어요"; const T = s.tarot;
  if (T.lv < 2) return "무료 리딩을 시작한 뒤에";
  if (id === "tr_book" && !bookLeft(s)) return `해설서는 달 ${TRR.TR_G.per.book}번`;
  if (id === "tr_peer" && !peerLeft(s)) return "리더끼리 봐 주기는 달 1번";
  return null;
}
function rpgStudy(s, id, arg) {
  const R = s.tarot.rpg, k = studyTopic(s, arg), G = TRR.TR_G;
  if (id === "tr_book") { R.bk = { t: s.t, n: perM(R.bk, s.t) + 1 }; const w = wallMat(s, k, "b"); const lines = xpLines(s, k, G.xp.book); // 12-15 QA 3차: 감각 +0.2 는 행동 정의의 stat 이 올린다(여기서 또 올려 두 배가 되던 것)
    return { lines: [`${TN(k)} 해설서 한 권`, ...lines, ...(w ? [w] : [])], msg: k === "career" ? "채용 단계를 정리한 책. 처우 협의가 어디쯤인지 이제 안다." : k === "mind" ? "상담 입문서 한 장에 밑줄 세 줄. '듣는 사람도 쉬어야 한다.'" : "같은 카드도 질문이 바뀌면 다르게 읽힌다. 여백에 손님 질문을 적어 두었다." }; }
  R.pe = s.t; R.pN = (R.pN || 0) + 1; const w = wallMat(s, k, "r"); const lines = xpLines(s, k, G.xp.peer * (1 + tx(s, "peerXp"))); // 12-15 QA 3차: 말빨 +0.2 도 정의의 stat 한 번만
  const h = R.pN % 3 === 0 && T0(s) >= 3 ? cbHint(s, null) : null; // 묶음 3: 합평 세 번마다 조합 힌트
  return { lines: [`다른 리더와 ${TN(k)} 리딩을 서로 봐 줬다`, ...lines, ...(w ? [w] : []), ...(h ? [h] : [])], msg: "\"여기서 손님 말을 한 번 더 들었으면.\" 서로의 리딩을 읽어 주니 내 버릇이 보였다." };
}
// 상담 영상(행동력 없음, 달 2번)
export function watchVideo(s, arg) {
  if (!rpgOn(s) || s.tarot.lv < 2) return { ok: false, msg: "" }; if (!videoLeft(s)) return { ok: false, msg: `라이브 리딩 보기는 달 ${TRR.TR_G.per.video + tx(s, "vid")}번` };
  const R = s.tarot.rpg, k = studyTopic(s, arg); R.vd = { t: s.t, n: perM(R.vd, s.t) + 1 }; const lines = xpLines(s, k, TRR.TR_G.xp.video); // 12-15 트리 k2a 는 횟수만(경험치 두 배는 뺌)
  return { ok: true, msg: `${TN(k)} 다른 리더 라이브 리딩 · ${lines.join(" · ")}` };
}
// 본업·취미 연결(그 주제 Lv2 문턱까지)
function linkUp(s, k) { const R = s.tarot.rpg, need = TRR.TR_G.xp.link - (R.gxp[k] || 0); if (!(need > 0)) return null; gxpAdd(s, k, need); return `Lv${TRR.gLv(R, k)} ${TRR.lvName(TRR.gLv(R, k))}에서 시작`; }
function rpgTick2(s, notes, scenes, ev) {
  const T = s.tarot, R = T.rpg, G = TRR.TR_G;
  if (T.lv >= 2) {
    if (s.me?.job && !R.lk.job) { R.lk.job = 1; const L = linkUp(s, TRR.JOB_LINK); if (L) notes.push(`타로: 회사 생활 덕분에 ${TN(TRR.JOB_LINK)} 상담 ${L}`); }
    for (const h of s.hb?.joined || []) { let k = TRR.HOBBY_LINK[h]; if (k === "*") k = R.focus || "love"; if (k && !R.lk["h_" + h]) { R.lk["h_" + h] = 1; const L = linkUp(s, k); if (L) notes.push(`타로: ${D.HOBBIES[h]?.n || ""} 덕분에 ${TN(k)} 상담 ${L}`); } }
  }
  if (!ev && !scenes.some((x) => x?.onChoose === "tr_rpg")) for (const k of wallsNow(s)) { const I = wallInfo(s, k); if (I && I.ready && !I.wait) { (R.wl[k] = R.wl[k] || { n: 0, m: {}, re: 0 }).re = s.t + 1; scenes.push(wallScene(s, k, I)); break; } }
  if (s.cal === 11 && R.jY !== s.year) { const L = Object.keys(R.gxp).filter((k) => TRR.TOPICS[k] && TRR.gLv(R, k) >= 10); if (L.length) { R.jY = s.year; const fee = Math.round(G.lecture * Math.min(2, L.length) * SYN.pi(s)); s.cash += fee; addMoney(s, "inc", "타로 상담료", fee); notes.push(`타로: ${L.slice(0, 2).map(TN).join("·")} 상담 강의를 맡았다 · +${won(fee)}`); log(s, `타로 상담 강의 ${won(fee)}`, "work"); } }
}

// ───────── 12-15 주제 RPG 묶음 3: 상담 세트 칸 · 덱 · 명조합 · 조합 도감 · 힌트 ─────────
export const setSlots = (s) => { const T = s.tarot; return T.lv < 3 ? 0 : TRR.SET_G.slots[T.brand ? 2 : T.lv >= 4 ? 1 : 0]; };
const deckOk = (R, d) => !!R.dk?.[d];
export const spreadLv = (s, p) => (TRR.SPREADS[p]?.lv ?? 9) - (p === "rel" && tx(s, "spEarly") ? 1 : 0); // 트리 '스프레드 감'
const spreadOk = (s, p) => { const S = TRR.SPREADS[p]; return !!S && s.tarot.lv >= spreadLv(s, p) && (!S.peak || pkOn(s)); };
// 그 유형 손님을 읽는 세트(칸에 없으면 첫 칸). 열두 달은 대목 패키지 달이 아니면 쓰리 카드로 읽는다
export function setFor(s, t) {
  const R = s.tarot.rpg, n = setSlots(s), L = R.sets || [TRR.defSet()];
  let S = L[0]; for (let i = 1; i < Math.min(n, L.length); i++) if (L[i]?.t === t) { S = L[i]; break; }
  return spreadOk(s, S.p) ? S : { ...S, p: "three" };
}
// 이번 달 손님 유형 비율로 나눠 건 세트 효과(3단계 전엔 1). 12-15: 손님 유형·덱 고유 효과도 여기서 섞는다
const MIX0 = { v: 1, p: 1, reg: 1, hit: 0, dr: 1, re: 1, rev: 1, share: 1, miss: 1, buzz: 0, dsh: { b: 1, o: 0, e: 0, w: 0, l: 0, m: 0 } };
export function setMix(s) {
  const T = s.tarot, R = T.rpg; if (!R || T.lv < 3) return MIX0;
  const tm = R.tm || TRR.typeMix(R.mx || TRR.topicMix(R)); let v = 0, p = 0, reg = 0, hit = 0, dr = 0, re = 0, rev = 0, sh = 0, miss = 0, bz = 0; const dsh = { b: 0, o: 0, e: 0, w: 0, l: 0, m: 0 }, G = TRR.DECK_G;
  for (const t of TRR.TYPE_KEYS) { const w = tm[t] || 0; if (!w) continue; const S = setFor(s, t), d = deckOk(R, S.d) ? S.d : "b", f = TRR.setFx(S, t, s.st, d === S.d); dsh[d] += w;
    const tv = f.v * TRR.typeFx(t, "v"), tp = f.p * TRR.typeFx(t, "p") * (t === "big" ? 1 + tx(s, "bigP") : 1); // 12-15 손님 유형 효과 · 트리 '한 시간 상담'
    v += w * tv; p += w * tv * tp; reg += w * f.reg * (d === "m" ? 1 + G.m.reg : 1); hit += w * f.hit;
    dr += w * (1 + Math.max(0, TRR.typeFx(t, "dr") + (t === "anx" ? tx(s, "anxDr") : 0))); re += w * (1 + TRR.typeFx(t, "re")); rev += w * (1 + TRR.typeFx(t, "rev"));
    sh += w * (1 + TRR.typeFx(t, "share")) * (d === "e" ? 1 + G.e.share : 1) * (d === "o" ? 0 : 1); miss += w * (1 + TRR.typeFx(t, "miss")) * (d === "e" ? 1 + G.e.miss : 1); bz += w * TRR.typeFx(t, "buzz"); }
  return { v, p: v > 0 ? p / v : 1, reg, hit, dr, re, rev, share: sh, miss, buzz: bz, dsh }; // 건당 값은 읽는 양으로 가중 · 덱 비율 dsh(오라클 몫은 적중 기록에 안 셈)
}
function cbCount(s, y) {
  const R = s.tarot.rpg, out = [];
  for (const t of Object.keys(y)) { const S = setFor(s, t), f = TRR.setFx(S, t, s.st, deckOk(R, S.d)); if (y[t] > 0 && deckOk(R, S.d)) (R.du = R.du || {})[S.d] = 1; if (!f.cb) continue; const id = f.cb.id; R.cbN[id] = (R.cbN[id] || 0) + y[t]; // du: 리딩에 써 본 덱(묶음 6)
    if (!R.cb[id] && R.cbN[id] >= TRR.SET_G.dexN + tx(s, "dexN")) { R.cb[id] = 1; out.push(`조합 도감: '${f.cb.n}'`); log(s, `타로 조합 도감 '${f.cb.n}'`, "work"); } }
  return out;
}
// 힌트: 그 주제 Lv4 가 된 달 · 합평 세 번마다. 아직 안 적힌 명조합 하나(판 씨앗 해시 순서)
function cbHint(s, f) {
  const R = s.tarot.rpg, L = TRR.TR_COMBOS.filter((c) => (!f || c.f === f) && !R.cb[c.id] && !R.hint[c.id] && (c.d !== "m" || R.dk.m));
  if (!L.length) return null; const c = L.slice().sort((a, b) => TRR.u01(`${s.seed ?? 0}:h${a.id}`) - TRR.u01(`${s.seed ?? 0}:h${b.id}`))[0]; R.hint[c.id] = 1;
  return `조합 힌트 '${c.n}' · ${TRR.DECKS[c.d].n} × ??? × ${TRR.TYPES[c.t].n}`;
}
function rpgTick3(s, notes) {
  const R = s.tarot.rpg;
  if (!R.ngC && Array.isArray(s.ng?.trCb)) { R.ngC = 1; for (const id of s.ng.trCb) if (TRR.TR_COMBOS.some((c) => c.id === id)) R.cb[id] = 1; } // 지난 회차 조합 도감(공용 회차 기록 s.ng.trCb 가 있을 때)
  for (const k of TRR.TOPIC_KEYS) if (!R.cbL[k] && (R.gxp[k] || 0) > 0 && TRR.gLv(R, k) >= TRR.SET_G.hintLv) { R.cbL[k] = 1; const h = cbHint(s, k); if (h) notes.push(`타로: ${TRR.topicN(k)} Lv${TRR.SET_G.hintLv} · ${h}`); }
}
// 덱 사기(3단계부터). 옛 목판 덱은 타로 원데이 클래스를 다니면 거기서 받는다
export function buyDeck(s, d) {
  if (!rpgOn(s)) return { ok: false, msg: "" }; const T = s.tarot, R = T.rpg, X = TRR.DECKS[d];
  if (!X || X.own || R.dk[d]) return { ok: false, msg: "" }; if (T.lv < 3) return { ok: false, msg: "유료 리딩을 시작한 뒤에" };
  const free = X.hobby && (s.hb?.joined || []).includes(X.hobby), c = free ? 0 : Math.round(X.cost * SYN.pi(s) * (1 + tx(s, "deckCost")));
  if (c > 0 && s.cash < c) return { ok: false, msg: "돈이 모자라요" };
  if (c > 0) { s.cash -= c; addMoney(s, "exp", "타로 비용", c); } R.dk[d] = 1; log(s, `타로 덱 '${X.n}'`, "work");
  return { ok: true, msg: `${X.n}${c ? ` −${won(c)}` : " · 원데이 클래스에서 받았다"}` };
}
// 상담 세트 칸 고치기: i 칸 번호, o {d, p, t}. 첫 칸은 손님 유형 없음(나머지 손님 모두)
export function setSet(s, i, o) {
  if (!rpgOn(s)) return { ok: false, msg: "" }; const R = s.tarot.rpg, n = setSlots(s); if (!(i >= 0 && i < n)) return { ok: false, msg: "그 칸은 아직 없어요" };
  const cur = R.sets[i] || TRR.defSet(), d = o.d ?? cur.d, p = o.p ?? cur.p, t = i === 0 ? null : o.t !== undefined ? o.t : cur.t;
  if (!deckOk(R, d)) return { ok: false, msg: "그 덱은 아직 없어요" }; if (!TRR.SPREADS[p] || s.tarot.lv < spreadLv(s, p)) return { ok: false, msg: "그 스프레드는 아직 못 써요" };
  if (t !== null && !TRR.TYPES[t]) return { ok: false, msg: "" };
  while (R.sets.length <= i) R.sets.push({ d: "b", p: "three", t: null }); R.sets[i] = { d, p, t };
  const st = t ? TRR.cbStar(d, p, t) : 0;
  return { ok: true, msg: `상담 세트 ${i + 1}: ${TRR.DECKS[d].n} · ${TRR.SPREADS[p].n}${t ? ` · ${TRR.TYPES[t].n} ${TRR.starTx(st)}` : ""}` };
}

// ───────── 12-15 주제 RPG 묶음 5: 칭호 · 간판 이미지 · 전직 ─────────
// 12-15 묶음 5-2: 방향 효과는 스킬 트리 칸으로 옮겼다(방향을 고르는 것만으로는 효과가 없다). 예전 호출 자리를 위해 0 을 돌려준다
export function dirFx() { return 0; }
const dirName = (R) => { const c = R.tr?.c1, D = c ? TT.TR_TREE.dirs[c.d] : null; return D ? (R.tr.c2 ? D.c2 : D.c1) : null; };
const ttlIx = (R, k) => { const L = TRR.gLv(R, k), G = TRR.TTL_G.lv; return L >= G[2] ? 2 : L >= G[1] ? 1 : L >= G[0] ? 0 : -1; };
// 간판 주제 칭호: 그 주제 새 문의 +8·15·20% · 간판 이미지 '굳음'이면 먼 주제 문의 ×0.85
function ttlLead(s) {
  const R = s.tarot.rpg, f = R.focus, mx = R.mx || {}; let m = 1;
  if (f && s.tarot.niche) { const i = ttlIx(R, f); if (i >= 0) m *= 1 + (mx[f] || 0) * TRR.TTL_G.lead[i]; }
  if (R.img === 2) m *= 1 - TRR.TOPIC_KEYS.reduce((a, k) => a + (TRR.isFar(f, k) ? mx[k] || 0 : 0), 0) * (1 - TRR.TTL_G.far.lead);
  return m;
}
function ttlReg(s) { const R = s.tarot.rpg, f = R.focus; if (!f || !s.tarot.niche) return 1; const i = ttlIx(R, f); return i >= 0 ? 1 + (R.mx?.[f] || 0) * (TRR.TTL_G.reg[i] - 1) : 1; }
export function ttlList(s) {
  const R = s.tarot?.rpg; if (!R) return []; const out = [];
  for (const k of TRR.TOPIC_KEYS) { const i = ttlIx(R, k); if (i >= 0) out.push({ id: `${k}${i}`, n: TRR.topicTitle(k, i), main: k === R.focus }); }
  for (const [id, n] of TRR.SP_TITLES) if (R.ttl?.[id]) out.push({ id, n });
  return out;
}
function rpgTick5(s, notes, scenes, ev) {
  const T = s.tarot, R = T.rpg; R.ttl = R.ttl || {};
  for (const k of TRR.TOPIC_KEYS) { const i = ttlIx(R, k), id = `${k}${i}`; if (i >= 0 && !R.ttl[id]) { R.ttl[id] = 1; notes.push(`타로: 칭호 '${TRR.topicTitle(k, i)}'`); log(s, `타로 칭호 '${TRR.topicTitle(k, i)}'`, "work"); } }
  for (const [id, n, , ok] of TRR.SP_TITLES) if (!R.ttl[id] && ok(R, T)) { R.ttl[id] = 1; notes.push(`타로: 칭호 '${n}'`); log(s, `타로 칭호 '${n}'`, "work"); }
  // 간판 이미지(최근 3달 유료 리딩)
  const sum = {}; for (const m of R.m3 || []) for (const k of Object.keys(m)) sum[k] = (sum[k] || 0) + m[k];
  const tot = Object.values(sum).reduce((a, b) => a + b, 0), top = TRR.TOPIC_KEYS.filter((k) => sum[k]).sort((a, b) => sum[b] - sum[a])[0];
  const img0 = R.img || 0; R.img = tot >= 20 && top && sum[top] / tot > TRR.TTL_G.imgShare ? (top === R.focus && ttlIx(R, top) >= 1 ? 2 : 1) : 0;
  if (R.img === 2 && img0 < 2) notes.push(`타로: '${TRR.topicN(top)} 전문'이라는 말이 붙었다. 다른 고민 손님은 조금 망설인다`);
  // 1차 전직(4단계, 그달 다른 타로 장면이 없을 때) · 2차(브랜드 + 어느 주제 Lv5)
  treeTick(s, notes, scenes, ev); // 묶음 5-2: 이해도 등급 · 1차 전직(4단계) · 2차 전직(브랜드 + 어느 주제 Lv5) · 트리 끝칸 효과
}

// 시험 주소용(#auto18-tarot-trrpg-trsc_<first|wall|dir|rich>): 화면 확인에만 쓴다. 장면을 돌려주거나 상태를 채운다
export function rpgTestScene(s, k) {
  if (!rpgOn(s)) return null; const T = s.tarot, R = T.rpg; R.pk = 1; if (!T.seen.includes("e02")) T.seen.push("e02");
  if (k === "first") return TRR.firstScene();
  if (k === "dir") { T.lv = 4; R.dq = s.t; return clsScene(s, 1); }
  if (k === "cls2") { T.lv = 5; T.brand = true; if (!R.tr.c1) TREE.classUp1(TT.TR_TREE, R.tr, "couns", s.t - 3); R.tr.c2 = null; for (const id of ["b1", "c1a", "c1b"]) R.tr.got[id] = 1; R.tr.q2 = s.t; return clsScene(s, 2); }
  if (k === "nt") { const L = R.lt; L.mx = { a: "love", b: "career", t: s.t - 6, rg: 10, ra: 0, wy: s.t - 6, wc: 10, fl: -99, n: 0 }; L.nq = s.t; return ntScene(s); }
  const f = R.focus || "love"; R.focus = f; R.mx = TRR.topicMix(R, TRR.monthExtra(s.seed ?? 0, s.t, s.cal)); R.tm = TRR.typeMix(R.mx);
  if (k === "wall") { R.gxp[f] = TRR.gxpCap(0); R.wl[f] = { n: 0, m: { r: 1, b: 1 }, re: 0 }; const I = wallInfo(s, f); return I ? wallScene(s, f, I) : null; }
  if (k === "rich") { T.lv = 4; T.niche = TRR.TOPICS[f].leg; R.gxp[f] = TRR.TR_G.lvXp[6] + 40; R.wl[f] = { n: 2, m: {}, re: 0 }; R.gxp.career = TRR.gxpCap(0); R.wl.career = { n: 0, m: { r: 1 }, re: 0 }; R.gxp.mind = 60;
    R.dk = { b: 1, o: 1, e: 1 }; R.sets = [{ d: "b", p: "three", t: null }, { d: "b", p: "rel", t: "anx" }]; R.cb = { t03: 1, t07: 1 }; R.hint = { t12: 1 }; R.hit = { [f]: 34 }; R.tb = 6; R.sp = { popup: 2, cafe: 1 }; R.dq = s.t; if (!R.tr.c1) TREE.classUp1(TT.TR_TREE, R.tr, "couns", s.t - 2); for (const id of ["b1", "b2", "b3", "c1a", "c1b", "g1"]) R.tr.got[id] = 1; R.tr.sp = 6; R.pt = Math.max(R.pt || 0, 4); rpgTick5(s, [], [], true); return null; }
  if (k === "late") { T.lv = 5; T.brand = true; T.months = Math.max(T.months || 0, TRR.LATE_G.yrs); R.gxp.love = TRR.TR_G.lvXp[6] + 10; R.wl.love = { n: 2, m: {}, re: 0 }; R.gxp.career = TRR.TR_G.lvXp[6] + 10; R.wl.career = { n: 2, m: {}, re: 0 }; R.du = { b: 1, o: 1, e: 1, l: 1 }; s.st.sense = Math.max(s.st.sense || 0, 72); R.lt.mo = s.t; R.lt.do = s.t; R.lt.dw = 5; R.lt.mx = { a: "love", b: "career", t: s.t - 3, rg: 4, ra: 0, wy: s.t - 3, wc: 4, fl: -99, n: 3 }; R.lt.nt = { n: "커플 이직 운", a: "love", b: "career", t: s.t - 8, cpA: 5, i: 0 }; return null; }
  return null;
}

// ───────── 12-15 묶음 5-2: 손님 유형·덱 효과 · 스킬 트리(전직형) ─────────
// 멘탈 소모: 트리(심호흡·통화·대목) × 손님 유형(불안형 ×1.3, 트리 '불안형 다독이기')
function rpgDrain(s) { const T = s.tarot, c = s.cal; return Math.max(0.3, 1 + tx(s, "drain") + (callsOn(T) ? tx(s, "callDr") : 0) + ([11, 12, 1].includes(c) ? tx(s, "peakDr") : 0)) * setMix(s).dr; }
// 한정판 덱이 세트에 있으면 팔로워 +(부스 20% · 오늘의 카드 10%)
function deckFol(s, k) { const R = s.tarot?.rpg; if (!rpgOn(s) || !R.dk?.l || !(R.sets || []).slice(0, setSlots(s)).some((x) => x?.d === "l")) return 0; return TRR.DECK_G.l[k] || 0; }
// 부스 손님 배율(트리 '동행자 무료' · '방송 섭외' 10월 축제 두 배). top = 1 이면 손님 상한 배율만
function boothX(s, top) { const f = tx(s, "fest") && s.cal === 10 ? 2 : 1; return top ? f : (1 + tx(s, "bSlot")) * f; }
function boothKit(s) { const T = s.tarot, n = tx(s, "bKit"); if (!n || !T.kits) return []; const v = Math.round(n * (T.brand ? 2.5 : 1.9) * SYN.pi(s)); s.cash += v; addMoney(s, "inc", "타로 키트·굿즈", v); T.gross += v; return [`부스에 진열한 키트 ${n}개 +${won(v)}`]; }
// 적중 결과가 돌아오는 몫: (15% + 트리 '결과 받기') × 손님 유형(결정형 ×1.5) × 덱(사건 카드 ×1.5 · 오라클 0)
function hitShare(s) { return (TR_F30.hit.share + tx(s, "share")) * setMix(s).share; }
// 입소문: 단정 말투일 때 트리 '단정의 배짱'(×1.7 → ×1.9) · 확인형 손님(+30% × 비율)
function rpgBuzzK(s) { if (s.tarot.style !== 2) return 1; return (1 + tx(s, "sBuzz") / TR_F30.style[2].buzz) * (1 + setMix(s).buzz); }
// 빗나감 감점: 트리('캡처 관리' · 단정 '빗나감 복기') × 손님 유형(확인형 ×1.5 · 큰손형 ×2) × 사건 카드(×1.3)
function rpgMissX(s) { return Math.max(0.3, 1 + tx(s, "miss") + (s.tarot.style === 2 ? tx(s, "sMiss") / TR_F30.style[2].miss : 0)) * setMix(s).miss; }
// 트리 문의: '회사 복지 너머'(마음·인간관계) · '주제 시리즈'(간판 주제)
function treeLead(s) { const R = s.tarot.rpg, mx = R.mx || {}; return 1 + tx(s, "mindLead") * ((mx.mind || 0) + (mx.rel || 0)) + (R.focus ? tx(s, "serLead") * (mx[R.focus] || 0) : 0); }

// 스킬 트리: 공통 틀 tree.js + 타로 데이터 tr_tree.js. 상태는 s.tarot.rpg.tr(저장 v4).
// 포인트 = 보드 단계(2~5단계, 1점씩) + 주제 벽 돌파(rpg.pt) + 업의 이해도 등급(가장 높았던 등급) + 1·2차 전직(1점씩). 모두 다시 셀 수 있는 값이라 저장하지 않는다.
export const treeOn = (s) => rpgOn(s) && !!s.tarot.rpg.tr;
export function treePts(s) { const T = s.tarot, R = T?.rpg, X = R?.tr; if (!X) return 0; return Math.min(4, Math.max(0, (T.lv || 1) - 1)) + (R.pt || 0) + (X.uh || 0) + (X.c1 ? 1 : 0) + (X.c2 ? 1 : 0); }
export const treeFree = (s) => (treeOn(s) ? Math.max(0, treePts(s) - (s.tarot.rpg.tr.sp || 0)) : 0);
const KN = ["영", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
function clsScene(s, n) {
  const T = s.tarot, R = T.rpg, X = R.tr, D = TT.TR_TREE.dirs;
  if (n === 1) { const rec = TT.recDir(T), ks = TT.DIRS;
    return { kind: "event", tag: "타로", title: "어떤 리더가 될까", onChoose: "tr_rpg", trRpg: "dir", dirs: ks, best: [Math.max(0, ks.indexOf(rec))],
      text: `${TT.CLS_TXT.c1}\n\n상담 페이지 첫 줄에 쓸 이름을 고른다. 그 이름이 스킬 트리의 중심 덱이 되고, 다른 쪽은 곁들이는 카드처럼 ${KN[TT.TR_TREE.sub] || TT.TR_TREE.sub} 칸까지만 섞을 수 있다.`, /* 12-21 재미 손질: 타로 말로 */
      choices: ks.map((d) => ({ t: `${D[d].c1}(${D[d].n}) · ${TT.CLS_TXT.pick[d]}`, eff: {}, text: `상담 페이지 소개 첫 줄을 고쳤다. '${D[d].c1}'.` })) }; }
  const d = D[X.c1.d];
  return { kind: "event", tag: "타로", title: `상담실 새 간판 · ${d.c2}`, onChoose: "tr_rpg", trRpg: "cls2", best: [0], /* 12-21 재미 손질: 제목·본문을 타로 말로, 선택지 둘(효과는 같다) */
    text: `${TT.CLS_TXT.c2[X.c1.d]}\n\n문 옆 간판이 '${d.c1}'에서 ${jo(`'${d.c2}'`, "으로", "로")} 바뀐다. 스킬 트리에 2차판이 열렸다. 1차판에서 손에 익힌 칸은 새 덱에 옮겨 적듯 같은 자리에 반쯤 적힌 채 남는다.`,
    choices: [{ t: `${d.c2}${(d.c2.charCodeAt(d.c2.length - 1) - 0xac00) % 28 && (d.c2.charCodeAt(d.c2.length - 1) - 0xac00) % 28 !== 8 ? "으로" : "로"} 간다`, /* 12-15 QA 3차: 받침 있으면 '으로'(선생님으로) */ eff: {}, text: "예약 페이지 맨 위 소개 글을 새로 썼다." },
      { t: "단골들에게 먼저 새 간판 소식을 전한다", eff: {}, text: "단골 열 명에게 한 사람씩 메시지를 보냈다. \"그럴 줄 알았어요\"라는 답이 먼저 왔다." }] };
}
function clsPick(s, i, sc) {
  const R = s.tarot.rpg, X = R.tr, D = TT.TR_TREE.dirs; if (!X) return [];
  if (sc.trRpg === "dir") { if (X.c1) return []; const d = sc.dirs?.[i] || TT.DIRS[i] || TT.recDir(s.tarot); TREE.classUp1(TT.TR_TREE, X, d, s.t); R.dir = d; R.dT = s.t; log(s, `타로 1차 전직: ${D[d].c1}(${D[d].n})`, "work"); return [`1차 전직: ${D[d].c1}(${D[d].n})`, "스킬 포인트 +1"]; }
  if (X.c2 || !X.c1) return []; const h = TREE.classUp2(TT.TR_TREE, X, s.t); R.dir2 = 1; log(s, `타로 2차 전직: ${D[X.c1.d].c2}`, "work");
  return [`2차 전직: ${D[X.c1.d].c2}`, "스킬 포인트 +1", ...(h.length ? [`반쯤 찍힌 칸 ${h.length}개`] : [])];
}
function treeTick(s, notes, scenes, ev) {
  const T = s.tarot, R = T.rpg, X = R.tr; if (!X) return;
  const u = UND.score(s, "tarot"), un = Object.values(UND.TH).filter((x) => u >= x).length; if (un > (X.uh || 0)) X.uh = un;
  if (tx(s, "partner") && !T.partner && T.lv >= 4) { T.partner = true; notes.push("타로: 단골 카페 사장님이 부스 자리를 내줬다 · 부스 수수료 15%"); }
  if (s.cal === 12 && TREE.has(X, "g6") && R.mY !== s.year && T.regulars >= 5) { R.mY = s.year; notes.push(`타로: 단골 손님 모임 · ${T.regulars}명 가운데 여럿이 왔다`); }
  if (TREE.has(X, "c2b") && T.lv >= 3) { const v = Math.round(tx(s, "cls") * SYN.pi(s)); s.cash += v; addMoney(s, "inc", "타로 상담료", v); T.gross += v; } // 주말 클래스
  if (ev || scenes.some((x) => x?.onChoose === "tr_rpg")) return; // 그달 타로 장면이 있으면 다음 달로
  if (T.lv >= 4 && !X.c1 && s.t - (R.dq ?? -99) >= 3) { R.dq = s.t; scenes.push(clsScene(s, 1)); return; } // 장면이 안 골라진 채 지나갔으면 석 달 뒤 한 번 더
  if (X.c1 && !X.c2 && s.t > X.c1.t && T.brand && TRR.TOPIC_KEYS.some((k) => TRR.gLv(R, k) >= 5) && s.t - (X.q2 ?? -99) >= 3) { X.q2 = s.t; scenes.push(clsScene(s, 2)); }
}
// 화면에서 칸 찍기·주방향 바꾸기(행동력 없음). 2차 전직 뒤에는 주방향을 바꾸지 않는다(tree.js setDir)
export function treeTake(s, id) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 찍을 수 없어요" };
  const X = s.tarot.rpg.tr, h = TREE.find(TT.TR_TREE, id), r = TREE.take(TT.TR_TREE, X, id, treeFree(s));
  if (!r.ok) return { ok: false, msg: r.why === "pt" ? "스킬 포인트가 모자라요" : "지금은 찍을 수 없는 칸이에요" };
  return { ok: true, msg: `「${h.node.n}」 ${h.node.d}` };
}
export function treeDir(s, d) {
  if (!treeOn(s)) return { ok: false, msg: "지금은 바꿀 수 없어요" }; const X = s.tarot.rpg.tr;
  const r = TREE.setDir(TT.TR_TREE, X, d); if (!r) return { ok: false, msg: X.c2 ? "2차 전직 뒤에는 주방향을 바꾸지 않아요" : "그대로예요" };
  s.tarot.rpg.dir = d; const D = TT.TR_TREE.dirs[d]; return { ok: true, msg: `주방향: ${D.c1}(${D.n})${r.back.length ? ` · 옛 주방향 칸 ${r.back.length}개를 되돌려 포인트 +${r.refund}` : ""}` };
}
export function treeView(s) { if (!treeOn(s)) return null; const X = s.tarot.rpg.tr, f = treeFree(s); return { def: TT.TR_TREE, st: X, pts: treePts(s), free: f, open: TREE.open(TT.TR_TREE, X, f), sub: TREE.subUsed(TT.TR_TREE, X) }; }
function treeBot(s) { const X = s.tarot?.rpg?.tr; if (!X) return; const pref = TT.SUB_PREF[X.c1?.d] || []; for (let g = 0; g < 40; g++) { const id = TREE.botPick(TT.TR_TREE, X, treeFree(s), pref); if (!id) break; TREE.take(TT.TR_TREE, X, id, treeFree(s)); } }

// ───────── 12-15 묶음 6: 10년 뒤(주제 섞기 · 새 주제 · 내 손 덱). 숫자는 tr_rpg.js LATE_G ─────────
// 생기는 조건이 맞는 달에 알림 한 줄로만 처음 나온다(미리 보여 주지 않는다). 난수를 쓰지 않는다(운의 폭은 판 씨앗 해시 정규값).
const lvAt = (R, n) => TRR.TOPIC_KEYS.filter((k) => (R.gxp[k] || 0) > 0 && TRR.gLv(R, k) >= n);
export const mixOpts = (s) => { const R = s.tarot?.rpg; return R?.lt?.mo ? lvAt(R, TRR.LATE_G.mixLv) : []; };
function ownNeed(s) { const G = TRR.LATE_G.deck; return { used: Object.keys(s.tarot.rpg.du || {}).length >= G.used, sense: (s.st.sense || 0) >= (tx(s, "ownDeck") ? G.senseTree : G.sense) }; }
function lateTick(s, notes, scenes, ev) {
  const T = s.tarot, R = T.rpg, L = (R.lt = R.lt || {}), G = TRR.LATE_G, sd = s.seed ?? 0; if (T.lv < 3) return;
  const old = (T.months || 0) >= G.yrs;
  if (!L.mo && old && lvAt(R, G.mixLv).length >= 2) { L.mo = s.t; notes.push("타로: 두 주제 고민을 한꺼번에 들고 온 손님이 늘었다. 두 주제를 섞은 상담을 만들어 볼 수 있다"); log(s, "타로 주제 섞기", "work"); }
  if (!L.do && old && !R.dk.m) { const o = ownNeed(s); if (o.used && o.sense) { L.do = s.t; L.dw = L.dw || 0; notes.push("타로: 써 본 덱이 넷을 넘었다. 내 손으로 덱을 그려 볼 수 있다"); log(s, "타로 내 손 덱 그리기", "work"); } }
  const M = L.mx;
  if (M) { // 섞은 상품: 그달 유료 리딩의 몫을 섞은 상품으로 읽는다(운의 폭 ×1.6, 평균 1을 지키는 꼴)
    const paid = Object.values(R.m3[R.m3.length - 1] || {}).reduce((a, b) => a + b, 0), mr = Math.round(paid * G.share);
    if (mr > 0) { const z = TRR.zOf(`${sd}:trmx:${s.t}`), luck = Math.exp(G.vol * z - G.vol * G.vol / 2), v = Math.round(mr * unitPrice(s) * (G.unit * luck - 1));
      if (v > 0) { s.cash += v; addMoney(s, "inc", "타로 상담료", v); T.gross += v; } else if (v < 0) { s.cash += v; addMoney(s, "exp", "타로 비용", -v); }
      M.n = (M.n || 0) + mr; M.ra = (M.ra || 0) + mr * G.regP; const nr = Math.floor(M.ra); if (nr > 0) { M.ra -= nr; T.regulars += nr; M.rg = (M.rg || 0) + nr; if (s.t - (M.wy ?? M.t) >= 12) { M.wy = s.t; M.wc = 0; } M.wc = (M.wc || 0) + nr; }
      if (z < G.flopZ && s.t - (M.fl ?? -99) >= G.flopGap) { M.fl = s.t; T.rep = clamp(T.rep - G.flopRep, 0, 100); R.img = 0; notes.push(`타로: '${TRR.mixName(M.a, M.b)}'이 엇나갔다. "그래서 둘 중 뭘 보신 거예요?" · 평판 −${G.flopRep} · 간판이 흔들린다`); }
      else if (Math.abs(v) >= 1) notes.push(`타로: 섞은 상담 '${TRR.mixName(M.a, M.b)}' ${mr}건 ${v >= 0 ? "+" : "−"}${won(Math.abs(v))}`); }
    // 새 주제: 섞은 상품으로 1년에 단골 10명 · 또는 섞은 주제에 붐(그달 타로 장면이 없을 때, 석 달 간격)
    const B = TRR.boomAt(sd, s.t), boomHit = B && B.a === 0 && (B.b.f.includes(M.a) || B.b.f.includes(M.b));
    if (!L.nt && ((M.wc || 0) >= G.ntReg || boomHit) && !ev && !scenes.some((x) => x?.onChoose === "tr_rpg") && s.t - (L.nq ?? -99) >= 3) { L.nq = s.t; scenes.push(ntScene(s)); }
  }
  if (L.nt && s.t - L.nt.t === L.nt.cpA) notes.push(`타로: 재능마켓에 '${L.nt.n}' 상담이 하나둘 생겼다`);
}
function ntScene(s) { const M = s.tarot.rpg.lt.mx, ns = TRR.ntNames(M.a, M.b);
  return { kind: "event", tag: "타로", title: "새 주제", onChoose: "tr_rpg", trRpg: "nt", best: [0], text: `'${TRR.mixName(M.a, M.b)}'을 찾는 손님이 따로 생겼다. 검색창에 같은 말이 자꾸 들어온다. 이 고민에 이름을 붙이자.`,
    choices: ns.map((n) => ({ t: `'${n}'`, eff: {}, text: `상담 페이지에 '${n}' 칸을 새로 만들었다.` })) }; }
function ntPick(s, i, sc) { const R = s.tarot.rpg, L = R.lt, M = L.mx; if (!M || L.nt) return []; const ns = TRR.ntNames(M.a, M.b), n = ns[i] || ns[0];
  L.nt = { n, a: M.a, b: M.b, t: s.t, i: ns.indexOf(n), cpA: TRR.hashInt(`${s.seed ?? 0}:trcp`, TRR.LATE_G.cp[0], TRR.LATE_G.cp[1]) }; log(s, `타로 새 주제 '${n}'`, "work");
  return [`새 주제 '${n}' · '${n}'의 원조`, "시장 40%에서 시작"]; }
const ntX = (s) => { const L = s.tarot.rpg?.lt, N = L?.nt; if (!N) return 0; return TRR.LATE_G.lead * TRR.ntMarket(N, s.t) / Math.sqrt(TRR.ntCrowd(N, s.t)); };
function lateLead(s) { return 1 + ntX(s); }
function lateUnit(s) { const x = ntX(s); return x ? 1 + TRR.LATE_G.orig * x / (1 + x) : 1; }
function lateGoods(s) { const T = s.tarot, R = T.rpg, L = R.lt, G = TRR.LATE_G.goods; if (!R.dk?.m || !(L?.dT >= 0)) return 0; const a = s.t - L.dT; if (a < 1) return 0;
  return Math.round((G.base + (T.follow || 0) / G.perFol) * Math.max(G.lo, 1 - a * G.decay) * G.price * SYN.pi(s)); }
// 섞은 상품 고르기(행동력 없음). 둘 다 그 단계 주제여야 한다. 바꾸면 새 상품으로 처음부터
export function setMixProd(s, a, b) {
  if (!rpgOn(s)) return { ok: false, msg: "" }; const R = s.tarot.rpg, L = R.lt, o = mixOpts(s);
  if (!o.includes(a) || !o.includes(b) || a === b) return { ok: false, msg: "그 두 주제는 섞을 수 없어요" };
  if (L.mx && TRR.mixKey(L.mx.a, L.mx.b) === TRR.mixKey(a, b)) return { ok: false, msg: "이미 그 상품이에요" };
  L.mx = { a, b, t: s.t, rg: 0, ra: 0, wy: s.t, wc: 0, fl: -99, n: 0 }; return { ok: true, msg: `섞은 상담: '${TRR.mixName(a, b)}'` };
}
export function stopMix(s) { const L = s.tarot?.rpg?.lt; if (!rpgOn(s) || !L?.mx) return { ok: false, msg: "" }; L.mx = null; return { ok: true, msg: "섞은 상담을 접었다" }; }
export function setNtName(s, i) { const N = s.tarot?.rpg?.lt?.nt; if (!rpgOn(s) || !N) return { ok: false, msg: "" }; const ns = TRR.ntNames(N.a, N.b); if (!ns[i]) return { ok: false, msg: "" }; N.n = ns[i]; N.i = i; return { ok: true, msg: `새 주제 이름: '${N.n}'` }; }
function drawCan(s) { if (!rpgOn(s)) return "타로 상담 주제가 꺼져 있어요"; const R = s.tarot.rpg, L = R.lt || {}; if (!L.do || R.dk?.m) return "지금은 할 수 없어요"; return null; }
function drawDeck(s) { const R = s.tarot.rpg, L = R.lt, G = TRR.LATE_G.deck; L.dw = (L.dw || 0) + 1; gainStat(s, "write", 0.2);
  if (L.dw >= G.n) { R.dk.m = 1; L.dT = s.t; log(s, "타로 내 손 덱 완성", "work"); return { lines: ["내 손 덱 78장 완성", "상담 세트에 쓸 수 있다 · 굿즈로도 팔린다"], msg: "마지막 한 장은 '세계'. 처음 산 덱을 옆에 두고 그렸다." }; }
  return { lines: [`내 손 덱 ${L.dw}/${G.n}`], msg: ["메이저 카드 여섯 장. 선을 몇 번이나 다시 그렸다.", "컵 카드 열네 장. 물빛을 고르는 데 한 시간.", "검 카드. 날이 너무 날카로워 보여 조금 둥글렸다."][L.dw % 3] }; }
export function lateView(s) { const R = s.tarot?.rpg, L = R?.lt; if (!rpgOn(s) || !L || (!L.mo && !L.do && !L.nt)) return null;
  const N = L.nt; return { mo: !!L.mo, opts: mixOpts(s), mx: L.mx ? { ...L.mx, n0: TRR.mixName(L.mx.a, L.mx.b) } : null, nt: N ? { ...N, mk: Math.round(TRR.ntMarket(N, s.t) * 100), cp: Math.round(TRR.ntCrowd(N, s.t) * 10) / 10, names: TRR.ntNames(N.a, N.b) } : null,
    draw: L.do && !R.dk?.m ? { n: L.dw || 0, of: TRR.LATE_G.deck.n } : null, own: !!R.dk?.m }; }
function lateBot(s) { const R = s.tarot?.rpg, L = R?.lt; if (!L?.mo || L.mx) return; const o = mixOpts(s).sort((a, b) => (R.gxp[b] || 0) - (R.gxp[a] || 0)); if (o.length >= 2) setMixProd(s, o[0], o[1]); }
// 12-15 묶음 3 회차 기록(ui.js 판 끝): 조합 도감에 적힌 명조합을 meta.trCb 에 모아 다음 판 s.ng.trCb 로. 끈 판이면 null(그대로 둔다)
export function cbEndRec(s, prev) { if (!rpgOn(s)) return null; const ids = new Set(TRR.TR_COMBOS.map((c) => c.id)), A = new Set([...(Array.isArray(prev) ? prev : []), ...(s.ng?.trCb || []), ...Object.keys(s.tarot.rpg.cb || {})]); return [...A].filter((id) => ids.has(id)).sort(); }
