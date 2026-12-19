// 12-06 전업 준비도 · 평일 수요(설계 docs/plan_1206/formats/fullprep.md, 대표 지시)
//   본업이 된 달(BIG.isFull 이 처음 참)에 투잡마다 준비도(0~100: 이익·운영 기간·마케팅·손님 자산 각 25)를 잰다.
//   평일 수요 = start + (1 − start) × 준비도/100. 환승 조건(quitReady.ok)을 채우고 나왔으면 최소 readyMin. 달마다 grow 씩 찬다.
//   손해: 본업인 동안 그 투잡의 남은 이익 × (1 − 평일 수요) × hit → 장부 "평일 손님 부족"(지출). 자리는 market.js marketMonth 투잡별 정리 줄.
//   컨설팅(skip)은 자기 '본업 준비'(cs.js c2FullReady)를 그대로 쓰고 이 손해는 받지 않는다(이중 벌 금지).
//   첫 주 장면(평일 수요 < scene): 준비도 3벌. "평일 대책을 세운다"면 이번 달 대책 하나를 행동력 없이.
//   행동 fp_act(arg "<job>:<0|1|2>"): 투잡 묶음(공간·방문·온라인)마다 대책 셋. 돈은 판정 없이, 나머지는 마케팅·말빨 판정.
//   난수는 해시(hard40 과 같은 꼴)라 본업이 아닌 판의 난수 흐름은 그대로다.
// 저장 s.fp = { prep:{job}, wk:{job}, t0, last:{job:{t,i}}, loss:{job}, free, rq } · 재취업하면 지운다
import * as SYN from "./syn.js";
import * as D from "./defs.js";
import { addMoney, log, quitReady } from "./core.js";
import * as PL from "./place.js";
import * as SJ from "./sj.js";
import { hashStr } from "./rng.js";

export const FULLPREP = { on: true, w: [25, 25, 25, 25], start: 0.25, readyMin: 0.6, grow: 0.03, hit: 0.5, scene: 0.9, act: { ap: 2, gain: [0.08, 0.18], money: [30, 80], again: 0.5, mkt: 0.5, mgain: 0.12 }, skip: ["cs"], apOut: 2, hitG: {}, hitJ: {} }; // 12-06 대표 "나머진 추천대로 40% 언더로": hitG 투잡 묶음(space·visit·online)별 손해 세기 · hitJ 투잡별(묶음보다 먼저). 없으면 hit // 12-06 대표 "전업하면 그냥 +2로 고정": 회사를 나와 있으면(퇴사·해고·희망퇴직) 행동력은 늘 +apOut(2). 회사 일이 빠져 평일을 쓸 수 있는 몫. 예전 저장도 같다
export const LOSS_LABEL = "평일 손님 부족", ACT_LABEL = "평일 수요 대책";

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const u01 = (s, tag) => (hashStr(`${s.seed}|fp|${tag}`) >>> 0) / 4294967296;
const pick = (s, tag, a) => a[Math.floor(u01(s, tag) * a.length) % a.length];
const out = (s) => !!(s.co?.quit || s.co?.fired);
const jn = (job) => D.SIDEJOBS[job]?.n || job;
export const skip = (job) => FULLPREP.skip.includes(job);
export const isOn = (s) => FULLPREP.on && out(s) && !!s.sj?.active?.length;
const st = (s) => (s.fp = s.fp || { prep: {}, wk: {}, t0: null, last: {}, loss: {} });

// ── 투잡 묶음 · 대책 셋(k: money 돈 · mkt 마케팅 판정 · talk 말빨 판정) ──
export const GROUP = { pr: "space", airbnb: "space", ucafe: "space", chicken: "space", carwash: "visit", petsit: "visit", tutoring: "visit", tarot: "visit", buying: "online", insta: "online", vibe: "online", webnovel: "online", club: "meet" }; // 12-16 취미 모임은 전용 묶음 meet(온라인 묶음의 '광고 집행'·'평일 업로드·라이브 시간표'가 모임에 뜨던 것). 손해 세기(hitOf)는 묶음 값이 없으면 기본값이라 그대로다
if (D.PIONEER_ON && D.PN4_ON) GROUP.pioneer = "meet"; // 12-18 취미 개척: 취미 모임과 같은 meet 묶음(모임·클래스로 사람을 모은다)
export const groupOf = (job) => GROUP[job] || "online";
export const hitOf = (job) => FULLPREP.hitJ?.[job] ?? FULLPREP.hitG?.[groupOf(job)] ?? FULLPREP.hit; // 평일 손님 부족 세기
{ const E = typeof process !== "undefined" ? process.env || {} : {}; if (E.FPHG) { const o = JSON.parse(E.FPHG); if (o.hitG) FULLPREP.hitG = { ...FULLPREP.hitG, ...o.hitG }; if (o.hitJ) FULLPREP.hitJ = { ...FULLPREP.hitJ, ...o.hitJ }; } } // 봇 시험용 덮어쓰기
export const MEAS = {
  space: [
    { k: "money", n: "평일 할인·기업 제휴", d: "평일 낮 할인과 근처 회사 법인 요금을 건다",
      ok: ["평일 낮 30% 할인 배너를 걸었다. 화요일 예약이 두 건 들어왔다. 할인 손님도 손님이다.", "근처 회사 총무팀에 법인 요금표를 보냈다. 목요일 오후 예약이 잡혔다. 평일 칸이 하나 찼다."] },
    { k: "mkt", n: "지도·리뷰 정비", d: "지도 앱 사진·영업시간·리뷰 답글을 손본다",
      ok: ["지도 앱 사진 12장을 새로 올리고 리뷰 40개에 답글을 달았다. '평일엔 조용해서 좋아요' 후기가 맨 위로 올라왔다.", "영업시간 칸에 '평일 낮 여유'라고 적었다. 그게 검색어가 됐다. 조용한 곳 찾는 사람은 생각보다 많다."],
      ng: ["사진은 올렸는데 하필 흐린 날 찍었다. 조회수만 조금 늘었다.", "리뷰 답글을 달다가 오래된 별점 2점을 다시 읽었다. 고칠 것만 늘었다."] },
    { k: "talk", n: "근처 회사·학교 제휴 영업", d: "명함 들고 근처 회사·학교를 돈다",
      ok: ["명함 30장을 들고 오피스 상권을 돌았다. 한 팀장이 평일에 쓸 곳을 찾던 중이었다. 평일 정기 손님이 생겼다.", "근처 학교 행정실에 제휴를 물었다. 된다고 했다. 수요일마다 바빠졌다."],
      ng: ["안내 데스크에서 \"메일로 주세요\"를 다섯 번 들었다. 메일은 아직 답이 없다.", "제휴 얘기는 잘 됐는데 결재가 다음 분기란다. 회사 다닐 때 그 말을 내가 했었다."] },
  ],
  visit: [
    { k: "money", n: "평일 낮 전용 상품", d: "평일 낮에만 파는 짧고 싼 상품을 만든다",
      ok: ["'평일 낮 40분 상품'을 만들었다. 재택하는 사람들이 점심시간에 불렀다.", "평일 오전 전용 가격을 붙였다. 첫 주에 세 건. 주말만 차던 달력에 칸이 생겼다."] },
    { k: "mkt", n: "아파트·맘카페 홍보", d: "단지 게시판·동네 카페에 후기와 쿠폰을 올린다",
      ok: ["단지 맘카페에 첫 이용 쿠폰을 올렸다. 댓글이 \"평일 낮도 돼요?\"로 가득했다. 된다.", "엘리베이터 게시판 전단 한 장이 단톡방에 퍼졌다. 같은 동에서만 네 건."],
      ng: ["홍보 글이 광고로 신고돼 내려갔다. 동네 카페는 규칙이 회사보다 엄하다.", "쿠폰은 나갔는데 다들 주말에 쓰겠단다. 평일은 여전히 조용하다."] },
    { k: "talk", n: "기업·기관 B2B 제안", d: "회사 복지·기관 프로그램으로 묶어 제안한다",
      ok: ["복지 담당자와 20분 통화했다. 직원 복지몰에 한 줄 올라갔다. 평일 예약이 꾸준히 들어온다.", "문화센터에 평일 오전 프로그램으로 제안했다. 다음 달 시간표에 이름이 실렸다."],
      ng: ["제안서는 \"검토해 보겠습니다\"에서 멈췄다. 그 말의 뜻은 회사에서 배웠다.", "담당자가 바뀌었다. 처음부터 다시 설명해야 한다."] },
  ],
  online: [
    { k: "money", n: "광고 집행", d: "평일 낮 시간대에 광고비를 몰아 쓴다",
      ok: ["평일 오전 10시부터 오후 4시까지만 광고를 걸었다. 클릭 단가가 주말의 반이다.", "광고 문구를 '점심시간 5분이면 끝'으로 바꿨다. 평일 반응이 따라 올라왔다."] },
    { k: "mkt", n: "평일 업로드·라이브 시간표", d: "평일 고정 업로드·라이브 시간을 정해 알린다",
      ok: ["화·목 저녁 8시 고정 라이브를 공지했다. 셋째 주부터 같은 아이디들이 들어왔다.", "평일 아침 7시 업로드를 한 달 지켰다. 출근길 손님이 생겼다."],
      ng: ["고정 시간을 정했는데 둘째 주에 내가 늦었다. 시청자가 먼저 알았다.", "알림은 갔는데 다들 회의 중이었다. 평일 낮은 남의 회사 시간이다."] },
    { k: "talk", n: "협업·제휴", d: "비슷한 판의 사람과 묶어서 판다",
      ok: ["비슷한 규모로 하는 사람과 묶음 기획을 열었다. 서로 손님을 바꿔 가졌다.", "협업 제안 DM 열 통 가운데 두 통에 답이 왔다. 한 번 해 보자는 말이 제일 반갑다."],
      ng: ["협업 얘기는 즐거웠는데 정산 방식에서 멈췄다. 숫자는 회사에서도 늘 마지막에 싸운다.", "답장이 \"다음에 꼭\"이었다. 다음은 대개 오지 않는다."] },
  ],
  meet: [ // 12-16 취미 모임 전용(차례는 다른 묶음과 같다: 돈 · 마케팅 판정 · 말빨 판정)
    { k: "money", n: "평일 체험 모임", d: "처음 오는 사람을 위한 평일 저녁 체험 모임을 연다(다과값은 내가 낸다)",
      ok: ["평일 저녁 체험 모임을 열었다. 다과값은 내가 냈다. 여섯 명이 왔고 둘이 남았다.", "수요일 저녁을 '처음 오는 날'로 정했다. 퇴근길에 들른 사람이 다음 주에 친구를 데려왔다."] },
    { k: "mkt", n: "평일 정기 모임 시간표", d: "평일 고정 요일과 시간을 정해 동네 게시판과 단톡방에 알린다",
      ok: ["화·목 저녁 8시 고정 모임을 공지했다. 셋째 주부터 같은 얼굴들이 왔다.", "평일 아침 7시 번개를 한 달 지켰다. 출근 전 회원이 생겼다."],
      ng: ["고정 요일을 정했는데 둘째 주에 내가 늦었다. 회원들이 먼저 와서 문 앞에 서 있었다.", "공지는 올렸는데 다들 야근이었다. 평일 저녁은 남의 회사 시간이다."] },
    { k: "talk", n: "다른 모임·동네 가게 제휴", d: "근처 모임·공방·가게와 평일 모임을 같이 연다",
      ok: ["근처 다른 모임과 연합 모임을 열었다. 평일 저녁 자리가 찼다.", "동네 공방에 제휴 모임을 제안했다. 한 번 해 보자는 말이 제일 반갑다."],
      ng: ["제휴 얘기는 즐거웠는데 회비를 어떻게 나눌지에서 멈췄다. 숫자는 회사에서도 늘 마지막에 싸운다.", "답장이 \"다음에 꼭\"이었다. 다음은 대개 오지 않는다."] },
  ],
};

// 12-06 QA: 투잡에 안 맞는 묶음 글은 투잡별 글로 바꿔 쓴다(대책 번호 → 성공 글 둘)
export const MEAS_J = {
  pr: { 0: ["평일 낮 30% 할인 배너를 걸었다. 화요일 대관이 두 건 들어왔다. 할인 손님도 손님이다.", "근처 회사 총무팀에 법인 요금표를 보냈다. 목요일 오후 회의 예약이 잡혔다. 커피값은 덤이다."],
    2: ["명함 30장을 들고 오피스 상권을 돌았다. 한 팀장이 분기 워크숍 장소를 찾던 중이었다. 평일 정기 대관이 생겼다.", "학교 행정실에서 동아리 모임 장소로 써도 되냐고 물었다. 된다고 했다. 수요일마다 시끄러워졌다."] },
  airbnb: { 0: ["평일 2박 할인을 걸었다. 화요일 체크인이 두 건 들어왔다. 할인 손님도 손님이다.", "근처 회사 출장 담당에게 법인 숙박 요금표를 보냈다. 목요일 출장자 예약이 잡혔다."],
    2: ["근처 병원·대학 행정실을 돌았다. 학회 손님 숙소를 찾던 참이었다. 평일 예약이 생겼다.", "근처 공사 현장 사무소에서 한 달 장기 숙박을 물었다. 된다고 했다. 평일 방이 찼다."] },
  ucafe: { 0: ["평일 낮 아메리카노 할인 배너를 걸었다. 화요일 오후 손님이 눈에 띄게 늘었다.", "근처 회사 총무팀에 단체 음료 쿠폰을 제안했다. 목요일마다 쿠폰 손님이 들어온다."],
    2: ["명함 30장을 들고 오피스 상권을 돌았다. 한 팀장이 회의 다과를 찾던 중이었다. 평일 단체 주문이 생겼다.", "학교 앞 학원 원장님이 수업 사이 학생들 쉬는 곳으로 쓰자고 했다. 평일 오후가 북적인다."] },
  chicken: { 0: ["평일 점심 한 마리 세트를 걸었다. 화요일 주문이 두 건 늘었다. 할인 손님도 손님이다.", "근처 회사 총무팀에 야근 간식 단체 요금표를 보냈다. 목요일 저녁 단체 주문이 잡혔다."],
    2: ["명함 30장을 들고 오피스 상권을 돌았다. 한 팀장이 회식 장소를 찾던 중이었다. 평일 단체 예약이 생겼다.", "학교 행정실에서 행사 간식으로 스무 마리를 물었다. 된다고 했다. 수요일 주방이 바빠졌다."] },
  carwash: { 2: ["근처 회사 주차장 관리팀과 통화했다. 직원 차량 평일 세차를 묶어 받기로 했다.", "렌터카 지점에 평일 정기 세차를 제안했다. 다음 달부터 화·목 고정이 잡혔다."] },
  petsit: { 2: ["복지 담당자와 20분 통화했다. 직원 복지몰 반려동물 돌봄 칸에 한 줄 올라갔다. 평일 예약이 꾸준히 들어온다.", "동물병원에 입원 뒤 방문 돌봄으로 제안했다. 원장님이 평일 손님을 소개해 주기 시작했다."] },
  buying: { 0: ["평일 오전 10시부터 오후 4시까지만 광고를 걸었다. 클릭 단가가 주말의 반이다.", "광고 문구를 '점심시간 5분이면 끝'으로 바꿨다. 평일 주문이 따라 올라왔다."],
    2: ["비슷한 규모 셀러와 묶음 기획전을 열었다. 서로 손님을 바꿔 가졌다.", "협업 제안 DM 열 통 가운데 두 통에 답이 왔다. 한 번 해 보자는 말이 제일 반갑다."] },
  webnovel: { 1: ["화·목 저녁 8시 고정 연재를 공지했다. 셋째 주부터 같은 아이디가 첫 댓글을 단다.", "평일 아침 7시 연재를 한 달 지켰다. 출근길 독자가 생겼다."],
    2: ["비슷한 장르 작가와 서로의 연재를 소개하는 글을 올렸다. 평일 조회수가 같이 올랐다.", "협업 제안 쪽지 열 통 가운데 두 통에 답이 왔다. 한 번 해 보자는 말이 제일 반갑다."] },
  vibe: { 1: ["화·목 저녁 8시 업데이트 공지를 고정했다. 셋째 주부터 같은 사용자들이 먼저 들어왔다.", "평일 아침 7시 개발 일지를 한 달 지켰다. 출근길 사용자가 생겼다."] },
};
if (D.PIONEER_ON && D.PN4_ON) MEAS_J.pioneer = { // 12-18 취미 개척: 모임 글 대신 클래스·워크숍 글
  0: ["평일 저녁 '처음 해 보는 날'을 열었다. 재료값은 내가 냈다. 일곱 명이 왔고 셋이 클래스를 신청했다.", "근처 회사 동호회에 평일 저녁 체험을 열어 줬다. 다음 주에 단체 문의가 들어왔다."],
  1: ["화·목 저녁 8시를 고정 클래스로 정해 알렸다. 셋째 주부터 같은 얼굴들이 왔다.", "평일 아침 7시 짧은 시연 영상을 한 달 올렸다. 출근길에 본 사람들이 문의를 남겼다."],
  2: ["근처 회사 교육 담당에게 평일 낮 워크숍을 제안했다. 다음 달 일정표에 이름이 실렸다.", "문화센터에 평일 오전 강좌로 제안했다. 은퇴하신 분들로 첫 반이 찼다."] };
export const okOf = (job, i) => MEAS_J[job]?.[i] || MEAS[groupOf(job)]?.[i]?.ok || [];

// ── 준비도 네 칸 ──
function hist(s, job) {
  const H = s.hist || [];
  if (job === "pr") return H.map((h) => h.pr); if (job === "cs") return H.map((h) => h.cs);
  if (job === "airbnb") return s.ab?.hist || []; if (job === "ucafe") return s.uc?.hist || [];
  if (job === "insta") return H.map((h) => h.ig ?? h.side); // 12-06 QA: 인별 몫(hist.ig, core.js 기록). ig 가 없는 예전 기록만 투잡 합
  return H.map((h) => h.px?.[job] || 0);
}
export function blackRun(s, job) { const a = hist(s, job); let n = 0; for (let i = a.length - 1; i >= 0 && n < 12; i--) { if ((a[i] || 0) > 0) n++; else break; } return n; }
export const lastProfit = (s, job) => Math.max(0, +(hist(s, job).at(-1) || 0));
export function parts(s, job) {
  const W = FULLPREP.w, c1 = (x) => clamp(+x || 0, 0, 1);
  const mo = Math.max(0, s.t - SJ.backT0(s, job));
  const reg = PL.KEYS.filter((k) => PL.gradeOf(s, k) >= 2).length;
  const g = Math.max((s.ins?.f || 0) / 5000, blackRun(s, job) / 12, reg / 3);
  return [
    { k: "profit", n: "이익", v: c1(s.yearX) * W[0], max: W[0], need: "연말 결산 투잡 이익 ≥ 연봉" },
    { k: "run", n: "운영 기간", v: c1(mo / 24) * W[1], max: W[1], need: `그 투잡 24달 · 지금 ${mo}달` },
    { k: "mkt", n: "마케팅", v: c1((s.st?.mkt || 0) / 60) * W[2], max: W[2], need: `마케팅 60 · 지금 ${Math.round(s.st?.mkt || 0)}` },
    { k: "guest", n: "손님 자산", v: c1(g) * W[3], max: W[3], need: "팔로워 5천 · 흑자 12달 연속 · 단골 장소 3곳 중 하나" },
  ];
}
export const prepOf = (s, job) => Math.round(parts(s, job).reduce((a, x) => a + x.v, 0));
const startOf = (s, prep, ready) => { const F = FULLPREP, v = F.start + (1 - F.start) * prep / 100; return +clamp(ready ? Math.max(F.readyMin, v) : v, 0, 1).toFixed(3); };

// ── 매달(market.js marketMonth 맨 앞) ──
export function month(s, notes, scenes) {
  if (!FULLPREP.on) return;
  if (!out(s)) { if (s.fp) delete s.fp; return; } // 회사로 돌아가면 기록을 지운다. 다시 나오면 그때 다시 잰다
  if (!s.sj?.active?.length) return;
  const S = st(s);
  // 12-06 QA 막을 것 1: 나온 달 표시(o0)가 없다 = 이 기능 전에 이미 나와 있던 판(예전 저장). 지금 하는 투잡은 다 찬 것으로 두고 장면도 안 낸다
  if (S.o0 == null && S.t0 == null) { S.old = 1; S.t0 = s.t; for (const job of s.sj.active) if (!skip(job)) S.wk[job] = 1; return; }
  const firstM = S.t0 == null; if (firstM) S.t0 = s.t;
  const ready = !!S.rq || quitReady(s).ok;
  for (const k of Object.keys(S.wk)) if (!s.sj.active.includes(k)) { delete S.wk[k]; delete S.prep[k]; delete S.loss[k]; }
  let first = null;
  for (const job of s.sj.active) {
    if (skip(job)) continue;
    if (S.wk[job] == null) { // 처음 재는 투잡: 본업이 된 달이면 '본업 첫 주', 그 뒤에 새로 연 투잡이면 '새 투잡 첫 주'(12-06 QA 고칠 것 3 · 추천안: 손해는 그대로, 행동력 첫해는 다시 걸지 않음)
      const p = prepOf(s, job); S.prep[job] = p; S.wk[job] = startOf(s, p, firstM && ready); if (!firstM) (S.nw = S.nw || {})[job] = s.t;
      if (S.wk[job] < FULLPREP.scene && (!first || S.wk[job] < S.wk[first])) first = job;
      log(s, `${firstM ? "본업 시작" : "새 투잡"} · ${jn(job)} 준비도 ${p} · 평일 수요 ${Math.round(S.wk[job] * 100)}%`, "work"); }
    else S.wk[job] = +Math.min(1, S.wk[job] + FULLPREP.grow).toFixed(3);
  }
  if (first && scenes) scenes.push(weekScene(s, first));
}
// 투잡별 정리 줄(market.js): rem = 라이벌·시장·부대비용까지 반영한 남은 이익
export function lossOf(s, job, rem) {
  if (!FULLPREP.on || !(rem > 0) || skip(job) || !isOn(s)) return 0;
  const w = s.fp?.wk?.[job]; if (w == null || w >= 1) return 0;
  return Math.round(rem * (1 - w) * hitOf(job));
}
export function settle(s, job, rem) {
  const a = lossOf(s, job, rem); const S = s.fp; if (S) (S.loss = S.loss || {})[job] = a;
  if (a > 0) { s.cash -= a; addMoney(s, "exp", LOSS_LABEL, a); }
  return a;
}
// 퇴사할 때 적어 둔다(환승 조건을 채웠는지). core.js quitCompany
export function onQuit(s, ok) { if (!FULLPREP.on) return; st(s).rq = !!ok; markOut(s); }

// ── 첫 주 장면 ──
const WEEK_G = { space: "화요일 오후 2시, 예약표가 비어 있다.", visit: "평일 낮 예약 알림이 한 번도 안 울렸다.", online: "평일 낮 알림이 조용하다." };
const WEEK_GJ = { ucafe: "화요일 오후 2시, 매장에 손님이 한 명도 없다.", chicken: "화요일 오후 2시, 배달 앱 주문이 한 건도 없다.", airbnb: "화요일 밤, 방이 전부 비어 있다.", buying: "평일 낮 주문 알림이 조용하다.", insta: "평일 낮 협찬 문의 메일함이 조용하다.", vibe: "평일 낮 결제 알림이 조용하다.", webnovel: "평일 낮 조회수 그래프가 바닥에 붙어 있다.", club: "평일 저녁 모임 신청이 조용하다." };
if (D.PIONEER_ON && D.PN4_ON) WEEK_GJ.pioneer = "평일 낮 클래스 문의가 한 건도 없다."; // 12-18 취미 개척
const WEEK = {
  hi: ["그래도 준비해 둔 게 있다. 단골 몇 명에게 평일 쿠폰을 보냈다. 오후 4시에 첫 답장이 왔다.", "예상한 일이다. 회사 다니며 모아 둔 손님 명단을 꺼냈다. 이번 주는 이걸로 버틴다."],
  mid: ["주말엔 꽉 찼는데 평일은 다른 가게 같다. 회사 다닐 땐 평일 낮을 본 적이 없다.", "휴대폰만 세 번 새로 고쳤다. 주말 장사와 평일 장사는 다른 일이었다."],
  lo: ["사직서 낸 지 엿새. 통장도 조용하고 알림도 조용하다. 덜 준비하고 나온 값이다.", "회사에서는 월요일이 싫었다. 지금은 월요일에 손님이 없는 게 싫다."],
  loFired: ["회사에서 나오라는 말을 들은 지 엿새. 통장도 조용하고 알림도 조용하다. 준비할 틈 없이 본업이 됐다.", "회사에서는 월요일이 싫었다. 지금은 월요일에 손님이 없는 게 싫다."], // 12-06 QA: 해고·권고사직
  loRetire: ["위로금 입금 알림 뒤로 온 알림이 없다. 평일 낮이 이렇게 긴 줄 몰랐다.", "명함을 반납한 지 엿새. 이제 내 이름 석 자로 손님을 모아야 한다."], // 12-06 QA: 희망퇴직·명예퇴직
  newHi: ["새 판이지만 맨손은 아니다. 본업 단골에게 소개 쿠폰을 돌렸다. 오후에 첫 답장이 왔다.", "본업 경험이 있어 순서는 안다. 이번 주는 아는 손님부터 부른다."],
  newMid: ["간판은 달았는데 평일 손님은 다시 모아야 한다. 첫 가게 때가 떠오른다.", "본업 손님과 이 판 손님은 다른 사람들이었다. 평일 칸이 비어 있다."],
  newLo: ["새로 연 판이라 아는 손님이 없다. 평일 낮은 처음부터 다시다.", "처음 하는 일은 늘 평일이 먼저 조용하다. 입소문을 기다린다."],
};
export function weekScene(s, job) {
  const p = s.fp?.prep?.[job] ?? 0, w = s.fp?.wk?.[job] ?? 1, nw = s.fp?.nw?.[job] != null, t0 = p >= 70 ? "hi" : p >= 40 ? "mid" : "lo";
  const tier = nw ? "new" + t0[0].toUpperCase() + t0.slice(1) : t0 === "lo" && s.co?.retired ? "loRetire" : t0 === "lo" && s.co?.fired ? "loFired" : t0;
  const loss = Math.round((1 - w) * hitOf(job) * 100);
  return { kind: "story", tag: "평일 수요", title: `${nw ? "새 투잡" : "본업"} 첫 주 · ${jn(job)} 평일 손님`, onChoose: "fp", fpJob: job,
    text: `${WEEK_GJ[job] || WEEK_G[groupOf(job)]} ${pick(s, "wk|" + job + "|" + s.t, WEEK[tier])}\n(준비도 ${p} · 평일 수요 ${Math.round(w * 100)}% · 이익 −${loss}%. 달마다 입소문으로 ${Math.round(FULLPREP.grow * 100)}%p씩 차요)${nw ? "" : `
${apLine(s)}`}`,
    choices: [
      { t: "평일 대책을 세운다 (이번 달 대책 하나 행동력 없이)", eff: {}, text: "수첩에 평일 손님 찾는 법 세 줄을 적었다. 하나는 이번 주에 바로 해 본다." },
      { t: "일단 주말 장사로 버틴다", eff: {}, text: "주말에 몰아서 번다. 평일은 입소문을 기다린다." },
    ] };
}
export function choose(s, r, i, okv, sc) { if (i !== 0) return []; const S = st(s); S.free = s.t; return [`이번 달 '${ACT_LABEL}' 하나는 행동력 없이(투잡 보드·바로 하기)`]; }

// ── 행동 fp_act ──
export function targets(s) { // 대책을 쓸 수 있는 투잡
  if (!isOn(s) || !s.fp) return [];
  return s.sj.active.filter((j) => !skip(j) && s.fp.wk?.[j] != null && s.fp.wk[j] < 1);
}
export const apOf = (s) => (s.fp?.free === s.t ? 0 : FULLPREP.act.ap);
export const costOf = (s, job) => Math.max(5, Math.round((FULLPREP.act.money[0] + (FULLPREP.act.money[1] - FULLPREP.act.money[0]) * u01(s, `cost|${job}|${s.t}`)) * SYN.pi(s) / 5) * 5);
const parse = (arg) => { const [job, i] = String(arg ?? "").split(":"); return { job, i: +i }; };
export const pOf = (s, k) => clamp(0.3 + (s.st?.[k] || 0) / 150, 0.3, 0.9); // 마케팅·말빨이 높을수록 판정이 쉽다
const why0 = (s, arg) => can(s, arg);
export function can(s, arg) {
  if (!FULLPREP.on) return "지금은 없는 행동이에요";
  if (!isOn(s)) return "회사를 나와 투잡이 본업일 때 써요";
  const T = targets(s); if (!T.length) return s.fp ? "평일 수요가 다 찼어요" : "본업 첫 달 마감 뒤부터 써요";
  if (arg === undefined) return T.some((j) => s.fp.last?.[j]?.t !== s.t) ? null : "이번 달 대책은 다 세웠어요(투잡마다 한 번)";
  const { job, i } = parse(arg), m = MEAS[groupOf(job)]?.[i];
  if (!T.includes(job) || !m) return "그 투잡은 대책이 필요 없어요";
  if (s.fp.last?.[job]?.t === s.t) return "이 투잡은 이번 달 대책을 세웠어요";
  if (m.k === "money" && s.cash < costOf(s, job)) return `돈이 모자라요(${costOf(s, job)}만)`;
  return null;
}
export function act(s, arg) {
  if (arg === undefined || arg === null || arg === "") { arg = botArg(s, 1); if (!arg) return { lines: [], msg: "지금 세울 평일 대책이 없어요" }; } // 12-06 QA: 인자 없이 불러도(봇처럼) 알아서 고른다
  const S = st(s), { job, i } = parse(arg), m = MEAS[groupOf(job)]?.[i], A = FULLPREP.act;
  if (!m || why0(s, arg)) return { lines: [], msg: why0(s, arg) || "그 대책은 없어요" };
  if (S.free === s.t) S.free = null;
  const again = S.last?.[job]?.i === i;
  let ok = true, gain, line;
  if (m.k === "money") { const c = costOf(s, job); s.cash -= c; addMoney(s, "exp", ACT_LABEL, c); gain = A.mgain; line = `비용 −${c}만`; } // 돈 대책은 판정 없이 mgain
  else { const p = pOf(s, m.k); ok = u01(s, `act|${job}|${i}|${s.t}`) < p; gain = ok ? A.gain[1] : A.gain[0]; line = `${m.k === "mkt" ? "마케팅" : "말빨"} 판정 ${ok ? "성공" : "실패"}(${Math.round(p * 100)}%)`; }
  if (again) gain *= A.again;
  gain = +gain.toFixed(3);
  const w0 = S.wk[job] ?? 1; S.wk[job] = +Math.min(1, w0 + gain).toFixed(3); (S.last = S.last || {})[job] = { t: s.t, i };
  if (s.st && s.st.mkt !== undefined) s.st.mkt = Math.min(D.STAT_MAX || 200, s.st.mkt + A.mkt);
  log(s, `${ACT_LABEL} · ${jn(job)} '${m.n}'`, "work");
  const txt = pick(s, `tx|${job}|${i}|${s.t}`, ok ? okOf(job, i) : m.ng || okOf(job, i));
  return { lines: [line, `${jn(job)} 평일 수요 ${Math.round(w0 * 100)}% → ${Math.round(S.wk[job] * 100)}%${again ? " (같은 대책 연달아 · 효과 절반)" : ""}`, `마케팅 +${A.mkt}`], msg: txt };
}
// 고르기 창(ui.js)·봇이 쓰는 목록
export function options(s) {
  return targets(s).map((job) => ({ job, n: jn(job), wk: s.fp.wk[job], done: s.fp.last?.[job]?.t === s.t, last: s.fp.last?.[job]?.i,
    list: MEAS[groupOf(job)].map((m, i) => ({ i, n: m.n, d: m.d, k: m.k, p: m.k === "money" ? 1 : pOf(s, m.k), cost: m.k === "money" ? costOf(s, job) : 0, why: can(s, `${job}:${i}`) })) }));
}
// 봇: 본업이고 평일 수요 < bot 이면 기대 효과가 큰 대책(같은 대책 연달아는 피한다)
export function botArg(s, lim = 0.7) {
  for (const o of options(s)) {
    if (o.done || o.wk >= lim) continue;
    const A = FULLPREP.act; let best = null, bv = -1;
    for (const x of o.list) { if (x.why) continue; const ev = (x.k === "money" ? A.mgain : x.p * A.gain[1] + (1 - x.p) * A.gain[0]) * (o.last === x.i ? A.again : 1); if (ev > bv) { bv = ev; best = x.i; } }
    if (best != null) return `${o.job}:${best}`;
  }
  return null;
}

// ── 화면 ──
export function line(s, job) { // 투잡 보드 머리 한 줄
  if (!isOn(s) || skip(job)) return "";
  const w = s.fp?.wk?.[job]; if (w == null || w >= 1) return "";
  const l = s.fp.loss?.[job] || 0;
  return `평일 수요 ${Math.round(w * 100)}%${l ? ` · 손님 부족 −${l.toLocaleString()}만` : ""}`;
}
// 퇴사 전 미리 보기: 지금 나가면 투잡마다 평일 수요 몇 %로 시작하나 + 빈 칸
export function preview(s) {
  if (!FULLPREP.on) return [];
  const ready = quitReady(s).ok;
  return (s.sj?.active || []).filter((j) => !skip(j)).map((job) => { const P = parts(s, job), p = Math.round(P.reduce((a, x) => a + x.v, 0)); return { job, n: jn(job), prep: p, wk: startOf(s, p, ready), ready, empty: P.filter((x) => x.v < x.max - 0.5).map((x) => ({ n: x.n, v: Math.round(x.v), max: x.max, need: x.need })) }; });
}
// 12-06 대표(2차): 회사를 나와 있으면 행동력 +apOut(2) 고정(첫해 +3 → +5 구조는 없앰). core.js calcApMax 가 나온 동안 더한다
//   나온 달 표시(o0, markOut)는 평일 수요 쪽(예전 저장 가르기)에만 쓴다
export function markOut(s) { if (!FULLPREP.on || !out(s)) return; const S = st(s); if (S.o0 == null) S.o0 = s.t ?? 0; }
export const apOut = (s) => FULLPREP.apOut;
const AP_LINE = { quit: "회사 일이 빠져 평일 낮을 쓸 수 있게 됐다", fired: "출근할 곳은 없어졌지만 평일을 통째로 쓸 수 있다", retire: "명함은 반납했지만 평일이 내 것이 됐다" };
export const exitKind = (s) => (s.co?.retired ? "retire" : s.co?.fired ? "fired" : "quit");
export function apLine(s) { if (!out(s)) return ""; return `${AP_LINE[exitKind(s)]} · 행동력 +${FULLPREP.apOut}`; } // 화면 한 줄(나온 동안)
export const apQuitLine = () => `회사 일이 빠져 평일을 쓸 수 있다: 행동력 +${FULLPREP.apOut}`; // 퇴사 전·퇴사 알림
export function quitLine(s) { const L = preview(s); return L.length ? `지금 나가면 평일 수요 ${L.map((x) => `${x.n} ${Math.round(x.wk * 100)}%`).join(" · ")}로 시작` : ""; }
