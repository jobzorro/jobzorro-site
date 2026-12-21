// 화상과외 투잡 엔진: "퇴근 후 화상 수업 두 타임."
// 과외 앱 '과외온' 프로필 → 첫 학생 → 성적이 오르고 소개 → 시간표가 꽉 참 → 소그룹반·자료 판매.
// 시험 기간엔 문의가 몰리고 방학엔 학생이 빠진다. 학부모(돈 내는 고객)와 학생(수업 듣는 고객)을 둘 다 챙겨야 한다.
// 최대 장점은 시공간 파괴: 지방·섬·해외 학생도 받는다. 현실 고생: 학부모 민원, 야근과 수업 겹침(펑크), 목 상함, 수수료.
// 규약: engine/jobs/README.md
import * as D from "../defs.js";
import { addMoney, log, won, gainStat, mod, salary, pushUnl, jo, R } from "../core.js";
import * as SYN from "../syn.js";
import * as SJ from "../sj.js"; // 초반 고생 배율(ramp)
import * as UND from "../und.js"; // 11-28 공통 등급 사다리(함수 안에서만 쓴다)
import { RD } from "../round.js"; /* 12-20 3회차 특전 값(RD.r34) */ import * as TD from "./tutoring_data.js"; // 11-27 수업안 자료(스위치 TU2_ON 이 켜졌을 때만 쓴다)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const K = "tutoring";
export const BOOK = !!D.TU_BOOK_ON; const BK = D.TU_BOOK; /* 12-19 제자 장부(아래 "제자 장부" 묶음). 꺼져 있으면 예전과 글자까지 같다 */

// ───────── 기준표 ─────────
// 단계(기획 데이터 levels). 시간당 수업료(만원)는 단계가 오를수록 오른다.
export const LV = [
  null,
  { n: "프로필만 있는 선생님", hr: 3, need: "시작", open: "과외온 프로필 등록, 소개글 작성" },
  { n: "첫 정규 학생", hr: 4, need: "시범수업 성공 1번 · 정규 학생 1명", open: "4주 정기수업, 수업료 시간당 4만" },
  { n: "학부모 단톡의 선생님", hr: 5, need: "정규 학생 5명 · 학부모 후기 5개", open: "시간당 5만, 소개 학생이 들어온다" },
  { n: "입시 전문 화상 강사", hr: 6, need: "정규 학생 8명 · 성적 상승 3건", open: "시간당 6만(입시 전문이면 7만 가까이), 소그룹반, 학부모 오픈채팅방" },
  { n: "화상과외 브랜드 선생님", hr: 7, need: "그룹 수강생 누적 20명 · 자료집 1개 출시", open: "자료집·녹화 보강 판매, 조교 채용" },
];
// 11-21 밸런스(10개 투잡 공통 비교, 기획 tutor.json: 중위 월 100만·p75 200만·p95 400만).
// 원래: 그룹반 1인당 1:1의 45%, 자료집 기본 판매 18만, 4·5단계 시급 6·7만 그대로 → 회사 다니며 10년 차 중앙 월 417만(기획 p95 수준).
// hrLate: 4·5단계 실제 받는 시급 배율(화면 안내 '시간당 6만'은 정가, 할인·결석 보강을 빼면 이만큼).
export const TU_BAL = { grp: 0.4, mat: 12, hrLate: 0.92 };
// v4.28 특이 요소(f30). 효과 크기는 여기 숫자만 바꾸면 된다
export const TU_F30 = {
  // 성적표 심판의 날: 시험 전 달 보강 결정(처음 first번은 꼭, 그 뒤엔 확률 p). pg = 시험 점수 진도 보너스(약 ×14점), 무료 = 학생당 스태미너·다음 달 행동력, 유료 = 월 수업료의 fee 비율을 더 받고 학부모 만족 par
  boost: { p: 0.4, first: 2, free: { pg: 0.35, hp: 2, hpMax: 14, ap: 1 }, paid: { pg: 0.2, fee: 0.3, par: -4 } },
  judge: { leaveD: -4, leaveP: 0.3, refD: 7, refP: 0.4 }, // 이만큼 떨어지면 학원으로(확률) · 이만큼 오르면 소개(확률)
  // 입시 결과(2월): 점수+학부모 만족 보정 ≥ big 대박, ≥ ok 선방. 대박이면 대기 명단(upM달: 문의 +upLam, 수업료 ×upFee), 불합격이 몰리면 소개 끊김(downM달: 소개 ×downRef, 문의 −downLam)
  ipsi: { big: 90, ok: 72, sd: 8, upM: 6, upM2: 12, upLam: 0.6, upFee: 1.08, downM: 8, downRef: 0.3, downLam: 0.4 },
  // 개인과외교습자 신고: minHeads 명부터 안내. 미신고면 달마다 학생 수 × p(상한 cap) 확률로 적발, 과태료 fine. 신고하면 수업료의 taxR 를 세금으로, 회사 눈치 eye, 시범수업 전환 +trust
  lic: { minHeads: 2, p: 0.004, cap: 0.05, fine: [150, 300], taxR: 0.03, eye: 4, trust: 0.04 },
};
// 11-26 챌린지 "시험의 종말": 평가 개편(수업 적합도) + 학령인구 감소. 효과 크기는 여기 숫자만 바꾸면 된다
// k = 종합 세기(적합도 벌점과 인구 감소율에 같이 곱한다). 봇으로 맞출 때는 환경변수 TUK 로 덮어쓴다
export const TU_CH = {
  k: 1,
  news: 24, // 첫 뉴스 장면(달)
  first: 48, gap: 30, jit: 4, warn: 6, // 첫 개편 달 · 개편 간격(±jit) · 예고는 몇 달 전
  drop: 45, dropEarly: 70, earlyT: 60, // 개편 때 적합도가 떨어지는 값(첫 5년 안이면 dropEarly 까지만)
  study: [12, 15], drift: 1, prep: 10, prepMax: 2, // 새 평가 연구 한 번 · 그냥 둘 때 달마다 · 예고 뒤 미리 연구(개편 충격 완화, 최대 횟수)
  // 적합도가 100에서 모자란 만큼(0~1)에 비례하는 벌점: 성적 진도 · 학부모 만족 목표 · 달 이탈 · 소개 · 시범수업 전환
  pg: 0.5, par: 20, churn: 0.04, ref: 0.8, trial: 0.5,
  pop: 0.025, popMin: 0.3, feePop: 0.5, // 문의가 해마다 줄어드는 비율 · 바닥 · 수업료 시세가 수요를 따라 내리는 정도(수요^feePop: 23년 뒤 수요 56%, 시세 75%)
  mood: [34, 62, 96, 130, 170, 215], moodP: 0.5, // 분위기 장면 여섯 개가 열리는 달 · 열린 뒤 달마다 나올 확률
};
const TUK = (typeof process !== "undefined" && +process.env.TUK) || TU_CH.k;
// 평가 방식 이름(0 = 처음). 7번째부터는 EVAL_MORE 를 돌려 쓴다
const EVAL = ["지필 시험(내신·수능)", "서술형 내신", "구술 평가", "AI 감독 실기", "프로젝트 평가", "대학 자체 면접", "시험 없는 시범학교"];
const EVAL_MORE = ["수시 개정 평가", "지역별 평가", "새 감독 AI 평가"];
export const evalName = (n) => (n < EVAL.length ? EVAL[n] : EVAL_MORE[(n - EVAL.length) % EVAL_MORE.length]);
const GRADES = ["초6", "중1", "중2", "중3", "고1", "고2", "고3"];
const GRADE_F = { 초6: 0.8, 중1: 0.85, 중2: 0.85, 중3: 0.9, 고1: 1, 고2: 1, 고3: 1.1, 성인: 0.95 };
// 시공간 파괴: 화상이라 어디 학생이든 받는다
const REGION = [
  { k: "seoul", n: "서울", w: 30, f: 1 },
  { k: "gg", n: "경기", w: 30, f: 1 },
  { k: "city", n: "지방 도시", w: 24, f: 0.95 },
  { k: "isl", n: "섬마을", w: 8, f: 0.9 },
  { k: "ovs", n: "해외(시차)", w: 8, f: 1.3 },
];
// 달별 문의 수요: 3~4·6·9~10월 시험 대비 몰림, 1·7·8월 방학 썰렁
export const SEASON = [0.7, 1.0, 1.35, 1.3, 0.9, 1.2, 0.75, 0.75, 1.35, 1.2, 1.0, 0.9];
const EXAM = { 4: "1학기 중간고사", 6: "1학기 기말고사", 10: "2학기 중간고사", 12: "2학기 기말고사" };
export const examOf = (cal) => EXAM[cal] || null;
const VACATION = [1, 7, 8];
export const isVac = (cal) => VACATION.includes(cal);

// ───────── 보조 ─────────
const T_ = (s) => s[K];
export const employed = (s) => !(s.co?.quit || s.co?.fired);
export const maxOpen = (s) => (employed(s) ? 10 : D.TU2_ON ? TD.TU2_BAL.fullX.open : 16); // 주 타임 상한: 회사 다니면 평일 저녁 5일 × 2타임
export const used = (s) => (T_(s)?.studs || []).reduce((a, x) => a + (x.pause || x.ta ? 0 : x.wk), 0); // ta: 조교가 맡는 반(11-28, 스위치 TU2_ON)
export const usedAll = (s) => (T_(s)?.studs || []).reduce((a, x) => a + (x.ta ? 0 : x.wk), 0); // 쉬는 학생 자리도 비워 둔다
export const heads = (s) => (T_(s)?.studs || []).reduce((a, x) => a + (x.grp ? x.size : 1), 0);
export const needAp = (s) => { const u = used(s); if (!u) return 0; const per = T_(s).agent ? 6 : 3; return Math.max(1, Math.ceil(u * (T_(s).ai ? 0.85 : 1) / per)) + demAp(s); };
// 12-16 저녁(D.TU_REAL): 학생마다 늘어나는 요구사항 · 흔들리는 때
const RL = D.TU_REAL;
export const DEM = ["주말에 한 번만 더 봐 주세요", "매주 진도표를 보내 주세요", "밤에도 질문에 답해 주세요", "다른 과목 숙제도 봐 주세요", "시간을 또 옮겨 주세요", "학교 프린트도 풀어 주세요"];
export const demSum = (s) => (D.TU_REAL_ON ? (T_(s)?.studs || []).reduce((a, x) => a + (x.dm?.length || 0), 0) : 0);
export const demAp = (s) => Math.floor(demSum(s) / RL.dem.ap);
export const slumpOn = (s) => !!D.TU_REAL_ON && (T_(s)?.slump?.t ?? -1) > s.t;
function slump(s, mo, why, notes) { if (!D.TU_REAL_ON) return; const T = T_(s), t = s.t + mo; if ((T.slump?.t ?? -1) < t) T.slump = { t, why }; if (notes) notes.push(`화상과외: ${why}. ${mo}달 동안 새 문의가 절반 밑으로 줄고 그만두는 학생이 늘어요`); }
export function demLine(s, id) { // 선 긋기: 이 학생의 요구를 정리한다
  const T = T_(s), st = T.studs.find((x) => x.id === id); if (!st?.dm?.length) return null; if (st.dmT === s.t) return "이번 달에는 이미 이야기했어요";
  const n = st.dm.length; st.dm = []; st.dmT = s.t; st.par = clamp(st.par + RL.dem.par, 0, 100);
  if (R(s).chance(RL.dem.gone * n)) { lose(s, st, null, null, "line"); return BOOK && st.nm ? `"그럼 저희는 여기까지 할게요." ${st.nm} 어머니가 수업을 그만뒀어요` : `"그럼 저희는 여기까지 할게요." ${studLabel(st)} 학부모가 그만뒀어요`; }
  return `${studNm(st)}: 수업 시간 안에서만 봐 드리기로 했어요 · 학부모 만족 ${RL.dem.par}`;
}
export const hourFee = (s) => { const T = T_(s); let h = LV[T.lv].hr * (T.lv >= 4 ? TU_BAL.hrLate : 1) * (T.exam ? 1.1 : 1) * (T.wait ? 1.08 : 1) * (T.feeUp ? 1.1 : 1) * ((T.ipUp || -1) > s.t ? TU_F30.ipsi.upFee : 1); if (s.me?.traits?.includes("nightconsult")) h *= 1.15; h *= feePop(s); return h * SYN.pi(s); };
// 수업 적합도(0~100): 평가 개편이 오면 떨어진다. fitGap = 모자란 정도(0~1) × 세기, fitMul = 벌점 배율
export const fitOf = (s) => T_(s)?.fit ?? 100;
const fitGap = (s) => clamp((100 - fitOf(s)) / 100, 0, 1) * TUK;
const fitMul = (s, c) => clamp(1 - c * fitGap(s), 0.2, 1);
// 학령인구: 문의가 해마다 줄어든다(처음 = 1)
export const popRate = () => Math.min(0.08, TU_CH.pop * TUK);
export const popF = (s) => Math.max(TU_CH.popMin, Math.pow(1 - popRate(), (s.t || 0) / 12));
// 학생이 줄면 선생끼리 값을 깎는다: 수업료 시세 = 수요^feePop (문의만 줄여서는 시간표가 계속 차서 봇 수입이 안 줄었다)
export const feePop = (s) => Math.pow(popF(s), TU_CH.feePop);
// 화면용: 지금 평가 방식 · 적합도 · 예고
export function evalInfo(s) {
  const T = T_(s), left = T.evNext == null ? null : T.evNext - s.t;
  return { n: T.evN || 0, name: evalName(T.evN || 0), fit: Math.round(fitOf(s)), warn: !!T.evWarn && left != null && left > 0, left, nextName: evalName((T.evN || 0) + 1), prep: T.evPrep || 0, pop: popF(s), fee: feePop(s) };
}
// 학생 한 명(또는 그룹 한 반) 월 수업료(만원)
export function feeOf(s, st) {
  const R = REGION.find((x) => x.k === st.reg) || REGION[0], K = D.tuK(T_(s)); // 12-16 단계가 오르면 수업료도 오른다
  if (st.grp) return Math.round(hrOf(s, st) * K * 4 * TU_BAL.grp * st.size * (st.ta ? TD.TU2_BAL.fullX.ta.share : 1) * 10) / 10; // 4인반: 1인당 1:1의 40%(TU_BAL)
  const hours = st.wk === 2 ? 6 : 4; // 주 2회는 할인(월 8회 = 6시간 값)
  const fee1 = Math.round(hrOf(s, st) * K * hours * (GRADE_F[st.g] || 1) * R.f * (st.subj === "코딩 기초" ? 1.15 : 1) * (TU2 ? planFeeF(s, st) : 1) * 10) / 10;
  return BOOK && (st.fz ?? -1) > s.t && st.fzF != null ? Math.min(fee1, st.fzF) : fee1; /* 12-19 진급 면담에서 한 해 묶은 수업료 */
}
const regionPick = (r) => { let x = r.range(0, 100); for (const R of REGION) { if ((x -= R.w) <= 0) return R.k; } return "seoul"; };
const regionN = (k) => (REGION.find((x) => x.k === k) || REGION[0]).n;
const regionS = (k) => regionN(k).replace(/\(.*\)$/, ""); // 12-05 문장 속 이름: 괄호 설명은 뺀다(해외(시차) → 해외)
function subjPick(s, r, g) {
  const T = T_(s);
  if (g === "성인") return SYN.on(s, "tu_vibe") && r.chance(0.5) ? "코딩 기초" : "영어 회화";
  return r.pick(T.mid ? ["수학", "수학", "영어", "과학"] : ["수학", "수학", "영어", "국어", "과학"]);
}
function gradePick(s, r) {
  const T = T_(s);
  if ((T.adult || SYN.on(s, "tu_vibe")) && r.chance(0.2)) return "성인";
  if (T.mid) return r.pick(["중1", "중2", "중3", "중2", "고1"]);
  if (T.exam) return r.pick(["고1", "고2", "고3", "고3", "중3"]);
  return r.pick(GRADES);
}
// 문의(시범수업 요청) 하나 만들기
function newLead(s, r, how) {
  const T = T_(s), g = gradePick(s, r);
  const L = { id: "L" + (++T.seq), t: s.t, g, subj: subjPick(s, r, g), reg: regionPick(r), wk: r.chance(0.25) ? 2 : 1, how, mood: r.pick(["꼼꼼", "급함", "까다로움", "느긋"]) };
  if (BOOK) nameLead(s, L);
  T.leads.push(L); if (T.leads.length > 5) T.leads.shift();
  return L;
}
export const leadLabel = (L) => (BOOK && L.nm ? `${L.nm} · ${L.g} ${L.subj}` : `${L.g} ${L.subj}`);
export const studLabel = (st) => (st.grp ? `${st.g} ${st.subj} ${st.size}인반` : BOOK && st.nm ? `${st.nm} · ${st.g} ${st.subj}` : `${st.g} ${st.subj}`);
export const studNm = (st) => (BOOK && st.nm && !st.grp ? st.nm : studLabel(st)); /* 12-19 문장 속에서 부르는 이름(꺼져 있으면 studLabel 그대로) */
export const regName = regionN;
const HOW = { app: "과외온", ref: "소개", dir: "직거래", sns: "영상 보고" };
export const howName = (k) => HOW[k] || k;

// 12-01 대표 결정: 이 판 첫 시범수업은 꼭 성공(배우는 기간 램프 때문에 1단계에서 몇 달 모집만 누르던 것). 새 저장 항목 없음(기존 T.trials 를 센다)
export const firstTrial = (s) => { const T = s.tutoring; return !!T && !(T.trials > 0) && !(T.studs || []).length; };
// 시범수업 성공 확률
export function trialP(s, L) {
  const T = T_(s);
  let p = 0.3 + (s.st.talk || 0) / 250 + T.prof / 500 + (L.how === "ref" ? 0.25 : L.how === "sns" ? 0.12 : 0) + T.conv;
  if (SYN.on(s, "tu_cs")) p += 0.1;
  if (SYN.on(s, "tu_mentor")) p += 0.05;
  if (T.lic === 1) p += TU_F30.lic.trust; // f30 교습자 신고증: 학부모 신뢰
  if (TU2 && T.lv >= B2.from && L.g !== "성인") p += B2.noteTrial * Math.min(1, studNotes(s) / 8); // 11-27 수업 노트가 쌓이면 시범수업에서 할 말이 생긴다
  p += mod(s, "tuTrust", 0); // 회사형 인간(defs 성향 카드 tuTrust): 학부모 신뢰 +5%p
  if (L.mood === "까다로움") p -= 0.1; if (L.rb) p += RD.r34.back.trial; /* 12-20 3회차 특전: 지난 인생의 제자는 시범수업이 수월하다 */
  if (L.g !== "성인") p *= fitMul(s, TU_CH.trial); // 11-26 평가 개편: 수업이 새 평가에 안 맞으면 전환이 준다
  if (TU2) { const cv = convF(xNow(s)); return clamp(p * cv, 0.15 * Math.min(1, cv), 0.92); } // 11-27 내 수업료가 받을 만한 값보다 비싸면 전환이 준다
  return clamp(p, 0.15, 0.92);
}
// 학생 등록
function enroll(s, r, L) {
  const T = T_(s);
  const st = { id: "S" + (++T.seq), g: L.g, subj: L.subj, reg: L.reg, wk: L.wk, how: L.how === "app" ? "app" : L.how === "ref" ? "ref" : "dir", grp: false, size: 1,
    sat: 60, par: 62, sc: L.g === "성인" ? 0 : r.int(55, 82), last: 0, pg: 0, pm: 0, months: 0, pause: false, joinT: s.t };
  if (BOOK) { if (!L.nm) nameLead(s, L); st.nm = L.nm; if (L.sy != null) st.sy = L.sy; if (st.sc && TD.STORIES[st.sy]?.b === "top" && st.sc < 80) st.sc = 80 + (st.sc % 6); st.sc0 = st.sc; st.g0 = st.g; } /* 12-19 이름 · 사연 · 처음 점수 */
  if (TU2 && T.lv >= B2.from && canPlanStud(st) && planned(s) < planCap(s)) { st.pl = makeCard(st, r, hidK(s)); st.pl.reT = s.t; if (BOOK) storyBlock(st); } // 11-27 수업안 학생
  if (TU2) st.hr = pxS(s).hr; // 11-27 새 학생은 지금 내 수업료로
  st.fee = feeOf(s, st);
  T.studs.push(st); T.leads = T.leads.filter((x) => x.id !== L.id); T.wins++; T.everMax = Math.max(T.everMax, heads(s));
  if (L.how === "ref") T.refN++;
  if (["isl", "ovs"].includes(st.reg)) T.far = (T.far || 0) + 1;
  return st;
}
function lose(s, st, why, notes, how) {
  const T = T_(s); T.studs = T.studs.filter((x) => x !== st); T.lost++;
  if (BOOK && !st.grp && st.nm) { /* 12-19 장부에 한 줄 · 알림은 이름으로 */
    if (how === "move" && st.reg === "ovs") how = "home"; bookOut(s, st, how);
    if (notes && why) notes.push(`화상과외: ${st.nm}(${st.g} ${st.subj} · ${regionS(st.reg)}) ${how === "home" ? "귀국 일정이 잡혀 그만둔다" : how === "par" && st.g === "성인" ? "수업을 그만두기로 했다(만족 낮음)" : why} · ${durTxt(st.months)} 다녔다`);
    return;
  }
  if (notes && why) notes.push(`화상과외: ${studLabel(st)}(${regionS(st.reg)}) ${why}`);
}
// 단계 오르기(내려가지는 않는다)
export function lvReady(s, lv) {
  const T = T_(s);
  if (lv === 2) return T.wins >= 1 && heads(s) >= 1;
  if (lv === 3) return heads(s) >= 5 && T.reviews >= 5 && !(TU2 && gateWhy(s, "plan", 0)); // 11-27 수업안 단계: 능력치 + 업의 이해도
  if (lv === 4) return heads(s) >= 8 && T.ups >= 3;
  if (lv === 5) return T.gtot >= 20 && T.mats >= 1;
  return false;
}
export function lvProgress(s) { // 다음 단계 조건 [글, 지금, 목표]
  const T = T_(s), nx = T.lv + 1;
  if (nx === 2) return [["시범수업 성공", T.wins, 1], ["정규 학생", heads(s), 1]];
  if (nx === 3) return [["정규 학생", heads(s), 5], ["학부모 후기", T.reviews, 5], ...(TU2 ? gateRow(s, "plan", 0) : [])];
  if (nx === 4) return [["정규 학생", heads(s), 8], ["성적 상승", T.ups, 3]];
  if (nx === 5) return [["그룹 수강생 누적", T.gtot, 20], ["자료집 출시", T.mats, 1]];
  return [];
}
function lvCheck(s, out) {
  const T = T_(s);
  while (T.lv < 5 && lvReady(s, T.lv + 1)) {
    T.lv++; T.lvT = s.t;
    out.push(`화상과외 ${T.lv}단계: ${LV[T.lv].n} (${LV[T.lv].open})`);
    log(s, `화상과외 ${T.lv}단계 '${LV[T.lv].n}'`, "work");
  }
}

// ───────── 이벤트 16개(기획 데이터 events) ─────────
// phase: early(1~2단계) · mid(2~3단계) · late(3단계~) · crisis(조건이 맞을 때)
function evList(s, r, rev) {
  const T = T_(s), pi = SYN.pi(s), sm = Math.max(3, Math.round(rev * 0.08));
  return [
    { id: "e01", ph: "early", ok: () => T.studs.length < 2 && T.msgs >= 3, t: "메시지 199통째",
      x: "과외온에서 학부모들에게 먼저 제안을 보냈다. 오늘로 199통째. " + (T.studs.length || T.leads.length ? "답장은 손에 꼽는다." : "답장은 0.") + " 캐시 잔액이 바닥을 보인다.",
      c: [{ t: "캐시를 충전해 계속 보낸다", eff: { cash: -Math.round(5 * pi), tu_lead: 1 }, text: "200통째에 답장이 왔다. \"시범수업 가능할까요?\"" },
          { t: "소개글을 학부모 시선으로 전면 수정", eff: { stat: { write: 0.8 }, tu_prof: 15 }, text: "'명문대 출신' 대신 '숙제 검사는 매일 사진으로'를 맨 위에 올렸다." }] },
    { id: "e02", ph: "early", ok: () => T.wins < 3, t: "시범수업 전화",
      x: "드디어 시범수업 요청 전화. 학부모와 통화가 잡혔다. 아이는 이차함수 단원에서 막혔다고 한다.",
      c: [{ t: "내 이력보다 아이 얘기를 30분 듣는다", eff: { stat: { talk: 0.6 }, tu_conv: 0.2, tu_lead: 1 }, text: "\"선생님은 얘기를 잘 들어 주시네요.\" 시범수업 날짜가 잡혔다." },
          { t: "학벌과 경력을 열심히 어필한다", eff: { tu_conv: 0.06, tu_lead: 1 }, text: "\"네… 일단 한번 볼게요.\" 목소리가 미지근했다." }] },
    { id: "e03", ph: "early", ok: () => T.studs.length >= 1 && T.wins <= 3, t: "30분 뒤의 전화",
      x: "시범수업이 끝나고 30분을 기다렸다가 학부모에게 전화했다. \"잘하는데, 계산 실수가 반복돼요. 이렇게 고쳐 볼게요.\"",
      c: [{ t: "칭찬과 보완점을 같이 말한다", eff: { tu_par: 12, tu_conv: 0.1, stat: { talk: 0.4 } }, text: "\"그걸 어떻게 30분 만에 보셨어요?\" 엄마의 목소리가 밝아졌다." },
          { t: "잘한다고만 말한다", eff: { tu_par: 3 }, text: "\"그럼 학원 안 다녀도 되겠네요?\" 대화가 이상하게 흘렀다." }] },
    { id: "e04", ph: "early", ok: () => T.prep < 15, t: "문제집 독학의 밤",
      x: "고등 수학 대표유형을 다시 풀고 있다. 고등학교 뒤로 처음 보는 미적분. 해설지를 옆에 펴 두고 설명할 수 있다는 게 화상과외의 유일한 위안이다.",
      c: [{ t: "주말 이틀을 문제집에 갈아 넣는다", eff: { hp: -10, tu_prep: 10 }, text: "대표유형 120문제. 손목이 시리다. 그래도 이제 막히지 않는다." },
          { t: "중학생 과목부터 받는다", eff: { tu_mid: 1, mental: 2 }, text: "과외온 프로필에 '중등 전문'을 걸었다. 문의가 조금 늘었다." }] },
    { id: "e05", ph: "mid", ok: () => employed(s) && used(s) >= 2, t: "야근과 수업 사이",
      x: "저녁 8시 수업인데 7시 40분에 팀장이 회의를 소집했다. 노트북 너머로 학생이 기다리고 있다.",
      c: [{ t: "학부모에게 연락해 시간을 옮긴다", eff: { tu_par: -6 }, text: "\"또요?\" 짧은 답장. 학생은 시간 바뀌는 걸 제일 싫어한다." },
          { t: "회의를 빠져나온다", eff: { eye: 8 }, text: "\"급한 일이 있어서요.\" 팀장의 눈썹이 올라갔다." }] },
    { id: "e06", ph: "mid", ok: () => T.lv >= 2 && T.studs.length >= 2, t: "첫 소개 학생",
      x: "학부모가 같은 반 엄마를 소개해 줬다. \"그 선생님 화상인데 꼼꼼하대.\" 광고비 0원으로 문의가 하나 늘었다.",
      c: [{ t: "소개해 준 가정에 한 회 무료 보강", eff: { cash: -Math.round(4 * pi), tu_ref: 1, tu_rev: 2, tu_par: 4 }, text: "엄마 단톡방에 내 이야기가 한 번 더 돌았다." },
          { t: "감사 문자만 보낸다", eff: { tu_ref: 1, tu_rev: 1 }, text: "\"별말씀을요~\" 이모티콘이 왔다." }] },
    { id: "e07", ph: "mid", ok: () => !T.feeUp && T.expo >= 0.99 && T.studs.some((x) => x.how === "app"), t: "앱 밖에서 하시죠",
      pre: () => { T.cut = Math.max(T.cut, 0.27); }, // 11-23: 수수료 인상(20→27%)은 예전 그대로 일어난다(밸런스 유지). 결정은 '직거래로 빠질까'
      x: `${T.cut < 0.25 ? "과외온이 이번 달부터 수수료를 27%로 올렸다. 소식은 학부모 단톡에 먼저 돌았다. " : ""}석 달 본 학생의 어머니가 문자를 보냈다. "선생님, 과외온이 ${Math.round(Math.max(T.cut, 0.27) * 100)}%나 떼 간다면서요. 다음 달부터는 계좌로 바로 드릴게요." 과외온 약관은 앱 밖 결제를 막는다. 걸리면 검색 노출이 깎인다.`,
      c: [{ t: "직거래로 돌린다 (수수료 0, 과외온 노출 −30%)", eff: { tu_direct: 1 }, text: "계좌이체로 바꿨다. 며칠 뒤 과외온에서 경고 메일이 왔고 검색 순위가 뚝 떨어졌다." },
          { t: "앱 결제를 지키고, 다음 달부터 수업료를 10% 올린다", eff: { tu_feeup: 1 }, text: "\"수수료는 제가 안고 갈게요. 대신 수업료를 조금 조정하겠습니다.\" 한 집이 고민해 보겠다고 했다." },
          { t: "약관대로 지금처럼 한다", eff: { tu_par: -2 }, text: "\"약관이 그래서요.\" 답장은 '네' 한 글자였다." }] },
    { id: "e08", ph: "mid", ok: () => !T.autoRep && T.studs.length >= 1, t: "한 달 피드백 문자",
      x: "첫 달이 지났다. 잘한 것, 약한 단원, 다음 달 계획을 정리해 학부모에게 문자를 보냈다. 답장이 길게 왔다.",
      c: [{ t: "매달 정기 리포트로 만든다", eff: { tu_auto: 1, tu_par: 6 }, text: "매달 말일은 리포트 쓰는 날. 스태미너는 들지만 재등록이 확 는다." },
          { t: "이번 한 번만 한다", eff: { tu_par: 6 }, text: "다음 달엔… 아마 바쁠 거다." }] },
    { id: "e09", ph: "mid", ok: () => !T.ai && T.lv >= 2, t: "AI 튜터 광고",
      x: "\"월 1만 9천 원, 24시간 AI 수학 선생님.\" 학부모 한 분이 광고를 캡처해 보내며 물었다. \"이거랑 뭐가 달라요?\"",
      c: [{ t: "동기부여·오답 관리가 강점이라고 설명", eff: { stat: { talk: 0.8 }, tu_par: 5, item: "tu_note" }, text: "\"AI는 애가 안 하면 그만이잖아요.\" 엄마가 먼저 결론을 냈다. 그날 밤 오답 노트 키트를 주문했다." },
          { t: "AI 교재를 수업에 끼워 넣어 효율화", eff: { tu_ai: 1, stat: { num: 0.5 } }, text: "숙제 채점을 AI에 맡겼다. 수업 준비가 15% 줄었다." }] },
    { id: "e10", ph: "late", ok: () => T.lv >= 3 && !T.series, t: "기말 출제경향 영상",
      x: "\"○○중 2학년 기말 수학 출제경향\" 1분짜리 영상을 올렸다. 조회수 3,200. 댓글에 상담 문의가 4개 달렸다.",
      c: [{ t: "시즌마다 학교별 시리즈로 만든다", eff: { hp: -8, tu_series: 1, tu_buzz: 25, item: "tu_pad" }, text: "판서 태블릿을 들였다. 시험 6주 전마다 영상 세 편. 시험 기간 문의가 눈에 띄게 늘었다." },
          { t: "한 번으로 만족한다", eff: { tu_buzz: 8 }, text: "조회수는 일주일 만에 멈췄다." }] },
    { id: "e11", ph: "late", ok: () => T.lv >= 4 && usedAll(s) >= T.open - 1, t: "소그룹반 개설",
      x: "평일 저녁 시간표가 꽉 찼다. 같은 학년 넷을 묶으면 한 시간에 네 명분을 받는다. 대신 한 명 한 명 봐 주기는 어렵다.",
      c: [{ t: "4인 그룹반 개설", eff: { tu_grp: 1 }, text: "화면에 얼굴 넷. 질문은 채팅으로 받기로 했다." },
          { t: "1:1 유지하고 대기 명단 운영", eff: { tu_wait: 1, tu_rev: 1 }, text: "\"대기 3번째세요.\" 대기 명단이 있다는 것만으로 단가를 올릴 수 있었다." }] },
    { id: "e12", ph: "late", ok: () => T.lv >= 3 && s.cal === 3 && !T.adult && !T.exam, t: "학생 수가 줄었다",
      x: "학년 초, 동네 학원 두 곳이 문을 닫았다는 소식. 학령인구가 줄고 있다. 내 학생도 졸업하면 끝이다.",
      c: [{ t: "성인 대상 과목(회화·코딩)으로 넓힌다", eff: { tu_adult: 1, stat: { lang: 0.6 } }, text: "퇴근한 직장인에게 영어 회화. 시험이 없어서 오히려 편하다." },
          { t: "입시 전문으로 단가를 높인다", eff: { tu_exam: 1 }, text: "프로필 제목을 '고등 내신·수능 전문'으로 바꿨다. 단가 +10%." }] },
    // 11-23 화상과외에서만 생기는 골치 4개
    { id: "e17", ph: "mid", ok: () => kids(s).some((x) => !x.grp) && !!examOf(s.cal % 12 + 1), t: "시험 범위가 바뀌었다",
      x: `${examOf(s.cal % 12 + 1) || "시험"} 3주 전, 학생이 가정통신문 사진을 보냈다. "쌤, 범위에 다음 단원까지 들어간대요." 한 달 동안 만든 대비 프린트 절반이 쓸모없어졌다.`,
      c: [{ t: "주말을 털어 새 범위 프린트를 다시 만든다", eff: { hp: -8, tu_prep: 4, tu_par: 5 }, text: "일요일 밤 11시, 새 프린트 42쪽을 보냈다. 어머니 답장: \"학원보다 빠르시네요.\"" },
          { t: "학교 필기를 받아 수업 중에 같이 푼다 (커리어 판정)", check: { stat: "career", dc: 45 }, ok: { text: "처음 보는 문제인데 그 자리에서 풀렸다. \"쌤은 원래 다 알아요?\"", eff: { tu_par: 4, tu_sat: 5 } }, ng: { text: "풀이가 중간에 막혔다. 화면 너머 침묵이 길었다.", eff: { tu_par: -5, mental: -2 } } },
          { t: "원래 범위만 확실히 한다", eff: { tu_par: -4 }, text: "\"새 단원은 학교 수업 잘 들어.\" 학생은 끄덕였지만 눈이 불안했다." }] },
    { id: "e18", ph: "mid", ok: () => kids(s).some((x) => !x.grp), t: "화면이 안 켜진다",
      x: "8시 수업인데 8시 10분에도 입장이 없다. 메신저의 숫자 1이 안 사라진다. 이번 달만 세 번째다. 화상은 방문을 두드릴 수도 없다.",
      c: [{ t: "학부모에게 바로 알린다", eff: { tu_par: 3, tu_sat: -6 }, text: "5분 뒤 화면이 켜졌다. 학생 뒤로 엄마 그림자가 지나갔다. 수업 내내 대답이 짧았다." },
          { t: "학생과 둘만의 규칙을 정한다 (말빨 판정)", check: { stat: "talk", dc: 45 }, ok: { text: "\"정시 입장 세 번이면 숙제 하루 면제.\" 그 뒤로 2분 먼저 들어온다.", eff: { tu_sat: 8 } }, ng: { text: "\"네네.\" 다음 주에도 화면은 안 켜졌다. 어머니가 먼저 알아챘다.", eff: { tu_par: -5 } } },
          { t: "결석으로 치고 넘어간다", eff: { tu_par: -3 }, text: "수업료는 그대로 들어왔다. 진도는 한 주 밀렸다." }] },
    { id: "e19", ph: "mid", ok: () => T.studs.length >= 2 && kids(s).some((x) => !x.grp), t: "동생도 맡길 테니",
      x: "학부모 전화. \"둘째도 선생님께 맡기려고요. 둘이 하면 좀 깎아 주시죠? 옆집은 형제 할인을 30% 받는대요.\"",
      c: [{ t: `동생 첫 달은 깎아 준다 (−${won(sm)})`, eff: { cash: -sm, tu_ref: 1, tu_par: 4 }, text: "문의 칸에 동생 이름이 올라왔다. 한번 깎은 값은 다시 올리기 어렵다." },
          { t: "정가를 지키고 이유를 설명한다 (말빨 판정)", check: { stat: "talk", dc: 50 }, ok: { text: "\"학년이 다르면 준비도 따로예요.\" 한참 듣더니 그대로 하기로 했다.", eff: { tu_ref: 1 } }, ng: { text: "\"생각해 볼게요.\" 통화가 짧게 끝났다.", eff: { tu_par: -4 } } },
          { t: "시간표가 찼다고 정중히 거절한다", eff: { mental: 1 }, text: "\"자리 나면 꼭 연락 주세요.\" 아쉬운 목소리였다." }] },
    { id: "e20", ph: "late", ok: () => T.lv >= 3 && T.studs.length >= 3, t: "녹화본이 돌아다닌다",
      x: "모르는 학생이 메시지를 보냈다. \"쌤 함수 강의 잘 봤어요!\" 가르친 적 없는 아이다. 누가 수업 화면을 녹화했고, 그 파일이 사촌에게, 사촌의 친구에게 갔다.",
      c: [{ t: "수업 안내문에 '녹화·공유 금지'를 넣는다", eff: { tu_par: -3, stat: { write: 0.4 } }, text: "안내문이 한 줄 늘었다. 한 어머니가 \"복습용인데요\" 하고 서운해했다." },
          { t: "녹화본 끝에 내 프로필을 붙여 홍보로 쓴다", eff: { mental: -2, tu_buzz: 12, tu_lead: 1 }, text: "어차피 도는 영상이면 명함이라도 붙인다. 공짜로 듣는 아이가 늘었고, 문의도 하나 왔다." },
          { t: "모른 척한다", eff: { mental: -3 }, text: "다음 수업부터 화면 구석의 녹화 표시가 자꾸 눈에 밟혔다." }] },
    // 위기(조건으로 따로 부른다)
    { id: "e14", ph: "crisis", ok: () => T.lv >= 2 && avgPar(s) < 58, t: "엄마 단톡의 소문",
      x: "그만둔 학생 어머니가 반 엄마 단톡에 한 줄을 남겼다고 한다. \"그 화상 선생님, " + (employed(s) ? "회사 다니면서 하는 거라" : "학생이 너무 많아서") + " 답이 늦어요.\" 틀린 말이 아니라 더 아프다. 그 얘기가 과외온 후기 칸까지 올라와 별점이 0.3 내려갔다.",
      pre: () => { T.stars = clamp(T.stars - 0.3, 2.5, 5); },
      c: [{ t: "학부모 모두에게 답장 시간 약속을 돌린다", eff: { mental: -3, tu_stars: 0.15, tu_par: 4 }, text: "\"질문은 밤 10시 전에 꼭 답합니다.\" 약속을 글로 박았다. 이제 지켜야 한다." },
          { t: "한 주 동안 학부모 참관 수업을 연다", eff: { hp: -6, tu_stars: 0.2, tu_rev: 2 }, text: "화면 구석에 어머니 얼굴이 하나씩 떴다. 평소보다 판서를 두 배로 했다. 후기가 두 개 붙었다." },
          { t: "소문은 수업으로 덮는다", eff: { tu_par: -3 }, text: "아무 말도 하지 않았다. 단톡은 내가 못 들어가는 방이다." }] },
    { id: "e15", ph: "crisis", ok: () => used(s) >= 7 && s.hp < 55, t: "목이 나갔다",
      x: `주 ${used(s)}시간 수업에 ${employed(s) ? "회사 회의까지" : "상담 전화까지"}. 아침에 목소리가 안 나온다. 오늘 수업이 세 개다.`,
      c: [{ t: "이번 주 전부 휴강하고 보강 약속", eff: { hp: 20, cash: -sm, tu_stars: -0.05, tu_par: -4 }, text: "꿀물과 도라지즙. 보강 일정 짜느라 주말이 사라졌다." },
          { t: "채팅과 판서로 버틴다", eff: { hp: -10, tu_stars: -0.05 }, text: "말 대신 판서로 수업했다. 학생이 웃었다. \"선생님 오늘 묵언 수행이에요?\"" }] },
    { id: "e16", ph: "crisis", ok: () => [12, 1].includes(s.cal) && T.yr >= 300 && !T.taxed, t: "현금 과외비와 연말정산",
      x: `학부모 몇 분이 계좌이체로 과외비를 보낸다. ${s.cal === 12 ? "연말이 다가오자" : "해가 바뀌자"} ${employed(s) ? "회사 동료가 묻는다. \"부업 소득 신고했어?\"" : "같이 과외하는 선생이 묻는다. \"과외 소득 신고했어?\""}`,
      c: [{ t: "종합소득세를 성실히 신고한다", eff: { cash: -Math.round(T.yr * 0.04), mental: 3, tu_tax: 1 }, text: "세금은 아깝지만 밤에 잠이 잘 온다." },
          { t: "그냥 둔다", eff: { tu_tax: 2 }, text: "계좌 내역은 남는다. 찜찜함도 남는다." }] },
  ];
}
const avgPar = (s) => { const L = T_(s).studs; return L.length ? L.reduce((a, x) => a + x.par, 0) / L.length : 70; };
export { avgPar };
const phaseOk = (T, ph) => (ph === "early" ? T.lv <= 2 : ph === "mid" ? T.lv >= 2 && T.lv <= 4 : ph === "late" ? T.lv >= 3 : false);
function mkScene(T, e) {
  if (e.pre) e.pre();
  T.seen[e.id] = (T.seen[e.id] || 0) + 1;
  return { kind: "event", tag: "화상과외", title: e.t, text: e.x, choices: e.c };
}
function tuEvent(s, r, rev) {
  const T = T_(s), L = evList(s, r, rev).filter((e) => e.ph !== "crisis" && phaseOk(T, e.ph) && e.ok());
  if (!L.length) return null;
  const fresh = L.filter((e) => !T.seen[e.id]);
  return mkScene(T, r.pick(fresh.length ? fresh : L));
}
const TU_CD = { e14: 6, e15: 6 }; // 12-02 같은 위기 사건 쉬는 달(저장 칸 tutoring.cdT[id] = 마지막으로 띄운 달, 없으면 쉬지 않는다)
function crisisEvent(s, r, rev, id) { const T = T_(s), cd = TU_CD[id]; if (cd && s.t - (T.cdT?.[id] ?? -99) < cd) return null; const e = evList(s, r, rev).find((x) => x.id === id); if (!(e && e.ok())) return null; if (cd) (T.cdT = T.cdT || {})[id] = s.t; const sc = mkScene(T, e); if (cd) sc.now = true; /* 쉬는 달이 있는 위기는 다음 달로 미루지 않는다(미루면 보이는 간격이 6달보다 짧아진다) */ return sc; }
// e13 성적이 떨어졌다: 시험 결과로 부른다(학생 지정)
function dropScene(s, st, from, to) {
  s._tuEv = { id: st.id };
  T_(s).seen.e13 = (T_(s).seen.e13 || 0) + 1;
  return { kind: "event", tag: "화상과외", title: "성적이 떨어졌다", onChoose: "tu_drop", ...(T_(s).seen.e13 === 1 ? { cine: "tu_drop" } : {}), // 화보는 처음 한 번만
    text: BOOK && st.nm ? `${st.nm}(${st.g} ${st.subj}) 시험 결과가 나왔다. ${from}점에서 ${to}점. ${st.nm} 어머니의 문자가 짧다. "이번 달까지만 할게요."` : `${studLabel(st)}(${regionS(st.reg)}) 시험 결과가 나왔다. ${from}점에서 ${to}점. 학부모의 문자가 짧다. "이번 달까지만 할게요."`,
    choices: [{ t: "오답 분석표를 만들어 설득 통화", check: { stat: "talk", dc: 45 }, ok: { text: "\"이렇게까지 봐 주시는 줄 몰랐어요.\" 한 달만 더 보기로 했다.", eff: { hp: -8 } }, ng: { text: "\"죄송하지만 학원으로 옮길게요.\"", eff: { hp: -8, mental: -3 } } },
      { t: "깔끔하게 보내 드린다", eff: { mental: -3 }, text: "마지막 수업에 \"그동안 감사했어요\"라고 학생이 먼저 말했다." }] };
}

// ───────── f30 특이 요소 장면: 성적표 심판의 날(보강) · 입시 결과 시즌 · 개인 과외 신고 ─────────
const kids = (s) => T_(s).studs.filter((x) => x.g !== "성인" && !x.pause);
function boostScene(s, nextCal) {
  const T = T_(s), B = TU_F30.boost, n = kids(s).length, hp = Math.min(B.free.hpMax, B.free.hp * n);
  const extra = Math.round(kids(s).reduce((a, x) => a + feeOf(s, x), 0) * B.paid.fee);
  T.seen.f30b = (T.seen.f30b || 0) + 1; s._tuF30 = { cal: nextCal, hp, extra };
  return { kind: "event", tag: "화상과외", title: "성적표 심판의 날 D-21", onChoose: "tu_boost",
    text: `다음 달은 ${examOf(nextCal)}. 학생 ${n}명. 학부모 단톡이 술렁인다. "선생님, 시험 전에 보강 안 해 주세요?" 성적이 오르면 소개가 오고, 떨어지면 학원으로 빠져나간다.`,
    choices: [{ t: "평소 진도대로 간다", eff: {}, text: "흔들리지 않고 하던 대로." },
      { t: `주말 무료 보강 (스태미너 −${hp}, 다음 달 행동력 −${B.free.ap})`, eff: {}, text: "토요일 오전, 화면 속 얼굴들이 졸린 눈을 비볐다." },
      { t: `유료 내신 대비반 (+${won(extra)}, 학부모 만족 ${B.paid.par})`, eff: {}, text: "\"대비반은 따로 받아요.\" 결제는 됐는데 답장이 짧다." }] };
}
function ipsiScene(s, r, notes) {
  const T = T_(s), I = TU_F30.ipsi, G = T.grads || []; T.grads = [];
  let big = 0, ok = 0, fail = 0; const nmL = [];
  for (const g of G) { const v = g.sc + (g.par - 60) / 5 + r.normal() * I.sd; if (v >= I.big) big++; else if (v >= I.ok) ok++; else fail++; if (BOOK) nmL.push(bookIpsi(s, g, v >= I.big ? "big" : v >= I.ok ? "ok" : "fail", notes)); }
  s._tuF30 = { big, ok, fail };
  const byNm = BOOK && nmL.length > 0 && nmL.every(Boolean); /* 12-19 이름으로 나오는 입시 결과 */
  const sum = byNm ? `작년 고3 ${G.length}명: ${nmL.join(" · ")}.` : `작년 고3 ${G.length}명: 대박 ${big} · 선방 ${ok} · 불합격 ${fail}.`;
  if (big >= 1) { T.ipUp = s.t + I.upM; return { kind: "event", tag: "화상과외", title: "입시 결과 발표", onChoose: "tu_ipsi",
    text: `정시 발표가 끝났다. ${sum} 합격한 학생 어머니가 떡을 보냈다. 학부모 단톡에서 '그 화상 선생님' 대기 명단 얘기가 나온다.`,
    choices: [{ t: `조용히 축하만 한다 (대기 명단 ${I.upM}달)`, eff: {}, text: "\"선생님 덕분이에요.\" 문자 한 통이면 충분했다." },
      { t: `합격 수기를 받아 홍보한다 (대기 명단 ${I.upM2}달)`, check: { stat: "talk", dc: 45 }, ok: { text: "\"우리 애 이야기가 도움이 된다면요.\" 수기가 프로필 맨 위에 올라갔다.", eff: {} }, ng: { text: "\"애가 그런 거 싫어해서요.\" 정중히 거절당했다.", eff: {} } }] }; }
  if (fail >= 1 && fail > big + ok) { T.ipDown = s.t + I.downM; slump(s, RL.slump.ipsi, "입시 결과가 나빴다"); return { kind: "event", tag: "화상과외", title: "입시 결과 발표", onChoose: "tu_ipsi",
    text: `정시 발표가 끝났다. ${sum} 소개해 주던 어머니들 단톡이 조용하다. 당분간 소개는 기대하기 어렵다(${I.downM}달).`,
    choices: [{ t: "받아들이고 내신 학생에 집중한다", eff: {}, text: "고3은 한 해 농사다. 다음 해를 준비했다." },
      { t: "재수생 무료 진로 상담을 돌린다 (스태미너 −10, 소개 끊김 절반)", eff: {}, text: "떨어진 학생들과 한 명씩 통화했다. 마음이 무겁지만 어머니들 반응이 달라졌다." }] }; }
  if (byNm && notes) notes.push(`화상과외 입시 결과: ${nmL.join(" · ")}`);
  return null; // 선방이 많으면 장면 없이 조용히 지나간다
}
function licScene(s, kind) {
  const T = T_(s), L = TU_F30.lic, pi = SYN.pi(s);
  if (kind === "ask") { T.licT = s.t; return { kind: "event", tag: "화상과외", title: "개인과외교습자 신고", onChoose: "tu_lic",
    text: `학생이 ${heads(s)}명이 됐다. 과외 카페 공지: "개인 과외도 교육청에 교습자 신고를 해야 합니다. 안 하면 과태료." ${employed(s) ? "신고하면 소득이 잡히고, 회사에 겸직이 알려질 수도 있다." : "신고하면 소득이 잡히고 세금이 붙는다."}`,
    choices: [{ t: `교육청에 신고한다 (수업료의 ${Math.round(L.taxR * 100)}% 세금${employed(s) ? `, 회사 눈치 +${L.eye}` : ""})`, eff: {}, text: "신고증이 나왔다. 학부모에게 영수증을 줄 수 있게 됐다." },
      { t: "일단 신고 없이 받는다 (적발되면 과태료)", eff: {}, text: "계좌이체 내역이 조금씩 쌓인다." }] }; }
  const fine = Math.round((L.fine[0] + (s.t % 7) / 6 * (L.fine[1] - L.fine[0])) * pi); s._tuF30 = { fine };
  return { kind: "event", tag: "화상과외", title: "과태료 고지서", onChoose: "tu_lic",
    text: `교육청에서 우편이 왔다. 미신고 개인 과외 신고가 들어왔다고 한다. 과태료 ${won(fine)}. 그만둔 학생 학부모가 신고했다는 소문이 돈다.`,
    choices: [{ t: `과태료를 내고 바로 신고한다 (−${won(fine)})`, eff: {}, text: "비싼 수업료를 냈다. 이제 떳떳하다." },
      { t: "사정을 적어 의견서를 낸다", check: { stat: "write", dc: 50 }, ok: { text: "처음이라 감경됐다. 과태료 절반.", eff: {} }, ng: { text: "받아들여지지 않았다.", eff: {} } }] };
}
function f30Scene(s, r, cal, notes) {
  const T = T_(s), L = TU_F30.lic, nx = cal % 12 + 1;
  if (cal === 2 && (T.grads || []).length) { const sc = ipsiScene(s, r, notes); if (sc) return sc; }
  if (T.lic === 2 && r.chance(Math.min(L.cap, L.p * heads(s)))) return licScene(s, "fine");
  if (!T.lic && T.lv >= 2 && heads(s) >= L.minHeads && s.t - (T.licT ?? -99) >= 6) return licScene(s, "ask");
  if (examOf(nx) && kids(s).length && ((T.seen.f30b || 0) < TU_F30.boost.first || r.chance(TU_F30.boost.p))) return boostScene(s, nx); // 처음 두 번은 꼭, 그 뒤엔 가끔
  return null;
}
// ───────── 11-26 챌린지 장면: 뉴스 · 평가 개편 · 분위기 ─────────
const CH_REFORM = [
  null,
  { t: "객관식이 사라졌다", x: "교육청 공문이 학부모 단톡에 돌았다. 다음 학기부터 중간·기말고사에서 객관식이 빠진다. 답안은 전부 교실에서 손으로 쓴다. AI가 대신 쓴 답을 가려낼 방법이 없어서라고 한다. 기출 문제집 세 권이 책장에서 조용해졌다.", d: "시험은 한 번 바뀌면 다음에도 바뀐다." },
  { t: "말로 푸는 시험", x: "서술형 답안도 통째로 외워 온다는 말이 나오자 학교가 방식을 또 바꿨다. 이제 학생은 교사 앞에서 풀이를 말로 설명한다. 5분, 질문 세 개. 문제를 맞히는 것과 설명하는 것은 다른 일이다.", d: "'시험 범위'라는 말이 점점 어색해진다." },
  { t: "감독은 AI", x: "평가실에 카메라와 감독 AI가 들어왔다. 학생은 정해진 시간 안에 문제를 풀고, 화면과 시선과 손이 전부 기록된다. 점수는 답이 아니라 풀이 과정에 매겨진다. 사람 채점자는 이의 신청 때만 나온다.", d: "AI를 막으려고 AI를 세웠다. 그 사이에 선 사람이 나다." },
  { t: "시험 날짜가 없다", x: "한 학기 성적이 프로젝트 하나로 정해진다. 주제를 정하고, 조사하고, 발표한다. 시험 날짜가 없으니 '시험 대비'라는 말을 팔 수가 없다. 학부모가 물었다. \"그럼 과외는 뭘 해 주는 거예요?\"", d: "대답을 준비하는 데 며칠이 걸렸다." },
  { t: "점수를 안 믿는 대학", x: "대학들이 내신과 수능 점수를 더는 믿지 않겠다고 했다. 입학은 학교마다 따로 보는 면접과 과제로 정한다. 방식은 학교마다 다르고 해마다 바뀐다. 기출이라는 것이 사라졌다.", d: "모두가 처음 보는 시험을 모두가 처음 준비한다." },
  { t: "시험 없는 학교", x: "시험을 아예 보지 않는 시범학교가 생겼다. 성적표 대신 교사가 쓴 기록이 나간다. 학생 어머니가 전화했다. \"우리 애 학교가 내년에 지정된대요. 그러면 과외는…\" 말끝이 흐려졌다.", d: "시험이 끝나 간다는 것을, 시험을 가르치는 사람이 제일 늦게 안다." },
];
const CH_REFORM_MORE = [
  { t: "또 바뀐다", x: "평가 지침이 또 바뀌었다. 지난번 지침을 익히는 데 걸린 시간보다 그것이 쓰인 시간이 짧았다. 공문 제목은 이번에도 '공정한 평가를 위한 개선안'이다.", d: "익숙해질 만하면 바뀐다. 이제는 그게 규칙이다." },
  { t: "지역마다 다른 평가", x: "올해부터 평가 방식을 지역이 따로 정한다. 화상이라 학생이 전국에 있으니, 준비할 것도 지역 수만큼이다. 섬마을 학생과 서울 학생이 서로 다른 것을 묻는다.", d: "어디 학생이든 받을 수 있다는 장점이 오늘은 짐이다." },
  { t: "감독 AI가 바뀌었다", x: "평가를 맡던 AI가 다른 것으로 교체됐다. 새 AI는 다른 것을 본다. 무엇을 보는지는 아무도 정확히 모른다. 학부모 단톡에는 추측만 돈다.", d: "나도 추측으로 가르친다." },
];
function reformScene(s, n, to) {
  const R = n < CH_REFORM.length ? CH_REFORM[n] : CH_REFORM_MORE[(n - CH_REFORM.length) % CH_REFORM_MORE.length];
  return { kind: "event", tag: "화상과외", title: `평가 개편: ${R.t}`,
    text: `${R.x} ${R.d} (평가 방식: ${evalName(n)} · ${FITN} ${Math.round(to)}${TU2 ? "%" : ""})`,
    choices: [{ t: `주말 내내 새 요강을 읽는다 (스태미너 −5, ${FITN} +8${TU2 ? "%p" : ""})`, eff: { hp: -5, tu_fit: 8 }, text: "요강 62쪽에 형광펜을 그었다. 반은 아직 '추후 안내'였다." },
      { t: "일단 하던 대로 수업한다", eff: { mental: -1 }, text: "판서는 그대로인데 학생의 질문이 달라졌다. \"쌤, 이거 이제 안 나온대요.\"" }] };
}
function newsScene() {
  return { kind: "event", tag: "화상과외", title: "답안의 절반",
    text: "저녁 뉴스 자막. \"기말고사 답안 절반이 AI 작성 의심. 학교, 과제를 교실 안 평가로 전환.\" 수업 10분 전에 학부모 문자가 왔다. \"선생님, 이제 뭘 대비해야 돼요?\"",
    choices: [{ t: "\"기본기는 안 바뀝니다\"라고 답한다", eff: {}, text: "보내 놓고 한참 화면을 봤다. 맞는 말인지는 나도 모른다." },
      { t: "\"저도 지켜보고 있어요\"라고 답한다", eff: {}, text: "\"네, 선생님도 모르시는군요.\" 틀린 말은 아니었다." }] };
}
const CH_MOOD = [
  { id: "m1", t: "숙제요? AI가요", x: "숙제 검사를 하다 물었다. \"이 풀이, 네가 쓴 거 맞아?\" 학생은 숨기지도 않았다. \"숙제요? AI가 다 써 줘요. 다들 그래요.\" 화면 너머 표정이 맑았다.",
    c: [{ t: "수업 시간에 같이 다시 푼다", eff: { mental: -1 }, text: "40분이 걸렸다. 숙제를 낸다는 것이 무슨 뜻인지 잠깐 생각했다." }, { t: "웃고 넘긴다", eff: { mental: 1 }, text: "\"그래도 시험장엔 AI가 없어.\" 말하고 나서, 정말 그런지 자신이 없었다." }] },
  { id: "m2", t: "간판을 내리는 학원", x: "퇴근길, 사거리 보습학원 앞에 사다리차가 서 있었다. 15년 걸려 있던 간판이 내려왔다. 유리문에는 '그동안 감사했습니다'. 올해 이 동네 초등학교 입학생은 한 반이라고 한다.",
    c: [{ t: "잠깐 서서 본다", eff: { mental: -2 }, text: "간판 자리에 색이 덜 바랜 네모가 남았다." }, { t: "걸음을 재촉한다", eff: { mental: -1 }, text: "8시 수업이 있다. 오늘은 있다." }] },
  { id: "m3", t: "수능 폐지 공청회", x: "뉴스 속보. 수능 폐지를 두고 공청회가 열렸다. 찬성 쪽은 \"AI 시대에 하루짜리 시험은 의미가 없다\"고 했고, 반대 쪽은 대안이 없다고 했다. 결론은 다음 회의로 넘어갔다.",
    c: [{ t: "끝까지 본다", eff: { mental: -1 }, text: "발표자 누구도 과외 선생 얘기는 하지 않았다. 당연한 일이다." }, { t: "끄고 수업 준비를 한다", eff: { mental: 1 }, text: "오늘 가르칠 단원은 오늘도 시험에 나온다. 아직은." }] },
  { id: "m4", t: "과외 무용론", x: "학부모 단톡방에 글 하나가 돈다고 학생 어머니가 캡처를 보냈다. \"평가가 이렇게 자주 바뀌는데 과외가 무슨 소용이냐.\" 공감이 스물세 개. 어머니는 덧붙였다. \"저는 그렇게 생각 안 해요, 선생님.\"",
    c: [{ t: "\"감사합니다\" 하고 답한다", eff: { mental: -1 }, text: "굳이 보내 주신 이유를 밤새 생각했다." }, { t: "답하지 않고 수업 자료를 고친다", eff: { mental: -2 }, text: "공감 스물세 개 중에 내 학부모가 몇인지 세지 않기로 했다." }] },
  { id: "m5", t: "십 년 뒤", x: "수업이 끝나고 노트북을 닫았다. 방이 조용하다. 내 일은 십 년 뒤에도 있을까. 시험이 없어지면 나는 무엇을 가르치는 사람일까. 답은 안 나오고 내일 수업은 8시다.",
    c: [{ t: "불을 끄고 눕는다", eff: { mental: -2 }, text: "천장을 오래 봤다." }, { t: "내일 수업 프린트를 한 장 더 만든다", eff: { mental: -1 }, text: "십 년 뒤는 모르겠고, 내일 것은 만들 수 있다." }] },
  { id: "m6", t: "예전 제자의 연락", x: "예전에 가르친 학생에게서 메시지가 왔다. \"선생님, 저 취업했어요. 그때 배운 문제는 하나도 기억 안 나요. 근데 모르는 걸 모른다고 말하는 건 선생님한테 배웠어요. 선생님한테 배운 건 시험이 아니었어요.\"",
    c: [{ t: "길게 답장을 쓴다", eff: { mental: 2 }, text: "썼다 지웠다 하다가 \"축하한다. 밥 사라.\"만 보냈다." }, { t: "메시지를 저장해 둔다", eff: { mental: 2 }, text: "힘든 날에 다시 읽으려고 맨 위에 고정했다." }] },
];
function moodScene(s, r) {
  const T = T_(s), C = TU_CH;
  if (!T.studs.length) return null; // 12-05 학생이 한 명도 없는 달에는 수업·학부모 얘기가 안 나온다
  const i = CH_MOOD.findIndex((m, k) => !T.seen[m.id] && s.t >= C.mood[k] && (m.id !== "m6" || (T.grads || []).length >= 1)); // m6 예전 제자: 졸업시킨 학생이 있을 때만
  if (i < 0 || !r.chance(C.moodP)) return null;
  const m = CH_MOOD[i]; T.seen[m.id] = 1;
  const mx = employed(s) ? m.x : m.x.replace("퇴근길, 사거리", "저녁 장을 보러 가는 길, 사거리");
  return { kind: "event", tag: "화상과외", title: m.t, text: BOOK && m.id === "m6" ? bookM6(s, mx) : mx, choices: m.c };
}
// 달마다 한 번: 적합도 회복 · 예고 · 개편. 장면이 있으면 돌려준다(없으면 null)
function evalTick(s, r, notes, room) {
  const T = T_(s), C = TU_CH;
  if (T.fit == null) T.fit = 100; if (T.evN == null) T.evN = 0;
  if (T.evNext == null) T.evNext = Math.max(C.first + r.int(-2, 2), s.t + C.warn + 1); // 예전 저장·늦게 시작한 사람도 예고부터 받는다
  if (T.fit < 100) { if (TU2) driftNotes(s); else T.fit = clamp(T.fit + C.drift, 0, 100); }
  if (s.t >= T.evNext) {
    const n = ++T.evN, to = Math.min(T.fit, (s.t < C.earlyT ? C.dropEarly : C.drop) + (T.evPrep || 0) * C.prep);
    T.fit = to; const pp0 = T.evPrep || 0; T.evPrep = 0; T.evWarn = false; T.evNext = s.t + C.gap + r.int(-C.jit, C.jit);
    const nc = TU2 ? reformNotes(s, to) : null; // 11-27 노트 가운데 일부만 새 평가로 이어진다
    notes.push(TU2 ? `화상과외: 평가 개편 '${evalName(n)}'. 수업 노트 가운데 ${T.fit}%만 새 평가에 맞는다. '새 평가 연구'로 노트를 다시 맞추고, 수업안의 연습 칸을 살피세요${nc.length ? ` · 새 카드가 풀렸다: ${nc.join(", ")}` : ""}` : `화상과외: 평가 개편 '${evalName(n)}'. 수업 적합도 ${Math.round(to)} · '새 평가 연구'로 올리세요`);
    if (BOOK && pp0 > 0) { const mo = shakeM(pp0); slump(s, mo, "평가가 바뀌어 학부모들이 학원으로 몰린다"); if (slumpOn(s)) notes.push(`화상과외: 평가가 바뀌어 학부모들이 학원으로 몰린다. 미리 연구해 둔 덕에 ${mo}달이면 지나간다`); } /* 12-19 준비가 통하는 흔들림 */
    else slump(s, RL.slump.reform, "평가가 바뀌어 학부모들이 학원으로 몰린다", notes);
    log(s, `화상과외 평가 개편 ${n}차 '${evalName(n)}'`, "work");
    return reformScene(s, n, TU2 ? T.fit : to);
  }
  if (!T.evWarn && s.t >= T.evNext - C.warn) { T.evWarn = true; notes.push(`화상과외: 교육청 예고. 약 ${T.evNext - s.t}달 뒤 평가 방식이 ${jo(`'${evalName(T.evN + 1)}'`, "으로", "로")} 바뀐다. 미리 '새 평가 연구'를 해 두면 ${BOOK ? "충격이 줄고 흔들리는 달도 짧아진다" : "충격이 준다"}`); }
  if (room && !T.seen.x01 && s.t >= C.news && T.studs.length >= 1) { T.seen.x01 = 1; return newsScene(); } // 장면 자리가 없으면 다음 달로 미룬다
  return null;
}
const F30_CHOOSE = {
  tu_boost(s, r, i) {
    const T = T_(s), B = TU_F30.boost, o = s._tuF30 || {}; s._tuF30 = null;
    if (i === 1) { T.bst = { cal: o.cal, k: "free" }; s.hp = clamp(s.hp - (o.hp || 0), 0, s.hpMax); s.apNext -= B.free.ap; return [`스태미너 −${o.hp || 0}`, `다음 달 행동력 −${B.free.ap}`, "시험 성적 +(보강)"]; }
    if (i === 2) { T.bst = { cal: o.cal, k: "paid" }; const v = o.extra || 0; s.cash += v; addMoney(s, "inc", "화상과외 수업료", v); for (const st of T.studs) st.par = clamp(st.par + B.paid.par, 0, 100); return [`대비반 수업료 +${won(v)}`, `학부모 만족 ${B.paid.par}`, "시험 성적 +(대비반)"]; }
    return [];
  },
  tu_ipsi(s, r, i, ok) {
    const T = T_(s), I = TU_F30.ipsi, o = s._tuF30 || {}; s._tuF30 = null;
    if (o.big >= 1) { if (i === 1 && ok) T.ipUp = s.t + I.upM2; const m = T.ipUp - s.t; return [`대기 명단 ${m}달: 문의 +, 수업료 +${Math.round((I.upFee - 1) * 100)}%`]; }
    if (i === 1) { s.hp = clamp(s.hp - 10, 0, s.hpMax); T.ipDown = s.t + Math.ceil(I.downM / 2); }
    return [`소개 끊김 ${Math.max(0, T.ipDown - s.t)}달: 소개 −${Math.round((1 - I.downRef) * 100)}%`, ...(i === 1 ? ["스태미너 −10"] : [])];
  },
  tu_lic(s, r, i, ok) {
    const T = T_(s), L = TU_F30.lic, o = s._tuF30; s._tuF30 = null;
    if (o?.fine) { const f = i === 1 && ok ? Math.round(o.fine / 2) : o.fine; s.cash -= f; addMoney(s, "exp", "화상과외 비용", f); T.lic = 1; const out = [`과태료 −${won(f)}`, "교습자 신고 완료"]; if (i === 1 && !ok) { s.mental = clamp(s.mental - 3, 0, 100); out.push("멘탈 −3"); } return out; }
    if (i === 0) return licOn(s);
    T.lic = 2; return ["미신고: 적발 위험(학생이 많을수록 ↑)"];
  },
};
function licOn(s) {
  const T = T_(s), L = TU_F30.lic; T.lic = 1; const out = ["교습자 신고 완료: 시범수업 전환 +" + Math.round(L.trust * 100) + "%p", `수업료의 ${Math.round(L.taxR * 100)}% 세금`];
  if (employed(s)) { s.co.eye = clamp(s.co.eye + L.eye, 0, 100); out.push(`회사 눈치 +${L.eye}`); }
  return out;
}
export function doLicense(s) { const T = T_(s); if (T.lic === 1) return "이미 신고했어요"; return licOn(s).join(" · "); }
// 시험(#autoN-tutoring-f30boost|f30ipsi|f30lic|f30fine)
export function f30Test(s, r, what) {
  const T = T_(s); if (!T.studs.length) demoSetup(s);
  if (what === "boost") return boostScene(s, 4);
  if (what === "ipsi") { T.grads = [{ sc: 95, par: 85 }, { sc: 70, par: 60 }, { sc: 60, par: 50 }]; return ipsiScene(s, r); }
  if (what === "ipsibad") { T.grads = [{ sc: 50, par: 40 }, { sc: 55, par: 45 }]; return ipsiScene(s, r); }
  if (what === "lic") return licScene(s, "ask");
  if (what === "fine") { T.lic = 2; return licScene(s, "fine"); }
  return null;
}

// ───────── 11-27 처방형 개편: 학생별 수업안(스위치 TU2_ON. 꺼져 있으면 아래는 하나도 불리지 않는다) ─────────
// 자료는 tutoring_data.js. 상태는 T.x2(가방·노트·금기 기록)와 학생의 st.pl(학생 카드·수업안). 둘 다 스위치가 켜졌을 때만 생긴다.
const B2 = TD.TU2_BAL, byId = (L, id) => L.find((x) => x.id === id) || null;
export const TU2 = !!D.TU2_ON;
export const TU2_DATA = TD;
const FITN = "수업 적합도"; // 스위치가 켜지면 값이 "지금 평가에 맞는 수업 노트 비율(%)"이 된다(업의 이해도의 부제)
// 난수 r 을 못 받는 자리(화면 조작)에서 쓰는 정해진 난수
function detR(seed) { let x = (Math.imul(seed | 0, 2654435761) >>> 0) || 1; const f = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296); return { chance: (p) => f() < p, pick: (a) => a[Math.floor(f() * a.length)], int: (a, b) => a + Math.floor(f() * (b - a + 1)) }; }
const allNotes = (X) => X.base.length + X.notes.length;
const freshN = (T, X) => X.base.filter((e) => e === (T.evN || 0)).length + X.notes.filter((n) => n.ev === (T.evN || 0)).length;
function syncFit(T, X) { T.fit = clamp(Math.round(100 * freshN(T, X) / Math.max(1, allNotes(X))), 0, 100); }
// 예전 저장(개편 전에 하던 과외)의 업의 이해도 어림. 한 수업 · 성적 상승 · 기간으로 채우고, 같은 기간을 새 규칙으로 한 선생의 가운데 값(봇 300판)을 넘지 않게 자른다. 막 시작한 판은 0
const UND_OLD = [[0, 0], [12, 1], [24, 21], [36, 170], [60, 494], [84, 736], [120, 1028], [180, 1368], [240, 1615]]; // [한 달 수, 그때 봇 가운데 값]
function undOld(T) {
  const m = T.mon || 0, lv = T.lv || 1; if (!(m > 0)) return 0;
  const lk = lv >= 4 ? 1 : lv === 3 ? 0.6 : 0.15; // 싼 단계만 한 선생은 덜 쌓였다
  const R = U2.month * m + lk * (U2.up * (T.ups || 0) + 3.2 * (T.classes || 0)), u = U2.soft * (Math.sqrt(1 + 2 * R / U2.soft) - 1); // addUnd 의 체감(soft)을 그대로 적용
  let cap = UND_OLD.at(-1)[1] + (m - 240) * 4; for (let i = 1; i < UND_OLD.length; i++) if (m <= UND_OLD[i][0]) { const [m0, v0] = UND_OLD[i - 1], [m1, v1] = UND_OLD[i]; cap = v0 + (v1 - v0) * (m - m0) / (m1 - m0); break; }
  return Math.max(0, Math.min(u, cap));
}
// 가방·노트 상태(없으면 만든다). 스위치를 끈 채 하던 저장은 적합도 숫자만큼 기본 노트를 맞춰 놓는다
// 예전 저장의 수업 도구 어림. 새 규칙 봇은 2년 차부터 도구 5개(가운데 값)를 들고 있다 → 그 0.8배인 4개까지, 싼 것부터. 돈은 빼지 않는다(예전 규칙으로 이미 번 것). 1년 안 된 판 · 새 판은 0개
function toolsOld(T) {
  const m = T.mon || 0, lv = T.lv || 1, n = Math.min(lv >= 3 ? 4 : 2, Math.floor(0.8 * 5 * clamp((m - 12) / 12, 0, 1)));
  return n > 0 ? TD.CARDS.filter((c) => c.kind === "tool" && (!c.ev || (T.evN || 0) >= c.ev)).sort((x, y) => x.cost - y.cost).slice(0, n).map((c) => c.id) : [];
}
function ensureX(T) {
  let X = T.x2;
  if (!X || !Array.isArray(X.cards) || !Array.isArray(X.notes) || !Array.isArray(X.base)) {
    const ev = T.evN || 0, n = TD.BASE_NOTES.length, ok = Math.round(clamp((T.fit ?? 100) / 100, 0, 1) * n);
    X = T.x2 = { v: 1, cards: TD.CARDS.filter((c) => c.start).map((c) => c.id), lp: {}, notes: [], base: TD.BASE_NOTES.map((_, i) => (i < ok ? ev : ev - 1)), tabu: {}, solved: 0, shutN: 0, dr: 0, grad3: 0 };
    const u0 = undOld(T); if (u0 > 0) X.und = Math.round(u0 * 10) / 10; // 예전 저장이면 한 만큼 채운다(새 판은 0 이라 그대로)
    for (const id of toolsOld(T)) if (!X.cards.includes(id)) X.cards.push(id);
  }
  if (!X.lp) X.lp = {}; if (!X.tabu) X.tabu = {};
  if (T.ai && !X.cards.includes("h_ai")) X.cards.push("h_ai"); // 예전부터 있던 'AI 채점 도입'은 AI 조교 숙제 확인 카드와 같은 것
  return X;
}
export const X2 = (s) => ensureX(T_(s));
// 노트 k 장을 지금 평가에 다시 맞춘다(기본 노트 먼저). 맞춘 장수를 돌려준다
function refit(s, k) {
  const T = T_(s), X = X2(s), ev = T.evN || 0; let n = 0;
  for (let i = 0; i < X.base.length && n < k; i++) if (X.base[i] !== ev) { X.base[i] = ev; n++; }
  for (const N of X.notes) { if (n >= k) break; if (N.ev !== ev) { N.ev = ev; n++; } }
  syncFit(T, X); return n;
}
// 평가 개편: 맞는 노트 가운데 to% 만 새 평가로 이어진다
function reformNotes(s, to) {
  const T = T_(s), X = X2(s), ev = T.evN || 0; let keep = Math.round(to / 100 * allNotes(X));
  for (let i = 0; i < X.base.length; i++) if (X.base[i] === ev - 1 && keep > 0) { X.base[i] = ev; keep--; }
  for (const N of X.notes) if (N.ev === ev - 1 && keep > 0) { N.ev = ev; keep--; }
  syncFit(T, X);
  for (const st of T.studs) if (st.pl?.plan) { st.pl.re = "eval"; st.pl.reT = s.t; st.pl.dxDone = false; }
  return TD.CARDS.filter((c) => c.ev === ev).map((c) => c.n);
}
export const studNotes = (s) => X2(s).notes.length;
export const planned = (s) => T_(s).studs.filter((x) => x.pl).length;
// 수업안으로 맡는 학생 상한: 비싼 단계일수록 적다. 회사를 그만두고 본업으로 하면 뚜렷이 커진다
export const planCapOf = (lv, full, agent) => (lv < B2.from ? 0 : (full ? B2.capFull : B2.cap)[Math.min(lv, 5) - B2.from] + (agent ? B2.capAgent : 0));
export const planCap = (s) => { const T = T_(s), a = planCapOf(T.lv, false, T.agent); return employed(s) ? a : a + Math.round((planCapOf(T.lv, true, T.agent) - a) * fullShare(s)); }; // 11-28 본업 상한은 체크 목록과 채널이 찬 만큼 열린다
export const planTime = (s) => B2.time + (T_(s).ai ? B2.timeAi : 0);
const wavePath = (s) => { const x = s.wv?.[K]; return x?.mode === "shift" ? x.path || "a" : null; };
const waveHit = (s, p) => { const x = s.wv?.[K + "2"]; return !!x && x.hit === p && x.mode !== "shift"; }; // 2차가 내 길을 쳤고 아직 갈아타지 않았다
export const cardOk = (s, c) => !c.ev || (T_(s).evN || 0) >= c.ev; // 평가 개편 뒤에 풀리는 카드
export const hasCard = (s, id) => X2(s).cards.includes(id);
const pickBlocks = (r, st) => { const pool = TD.BLOCKS.filter((b) => (b.id !== "top" || st.sc >= 78) && (b.id !== "gap" || st.sc < 85)); const a = r.pick(pool); let b = r.pick(pool), k = 0; while (b.id === a.id && k++ < 8) b = r.pick(pool); return b.id === a.id ? [a.id] : [a.id, b.id]; };
// 학생 카드 만들기: 막힌 곳 둘 · 성향 · 학부모. 일부는 가려진다
function makeCard(st, r, hk) {
  const b = pickBlocks(r, st), H = B2.hid, k = hk == null ? 1 : hk; // k: 전생의 감이 있으면 덜 가려진다
  return { b, hb: b.map((_, i) => i === 1 && r.chance(H.b2 * k)), tr: r.pick(TD.TRAITS).id, htr: r.chance(H.tr * k), pa: r.pick(TD.PARENTS).id, hh: r.chance(H.hate * k),
    plan: null, dxDone: false, adapt: 0, re: "new", reT: 0, prog: 0, shut: 0, ang: 0, sig: null, up: 0, m: null, chT: -1 };
}
const hidK = (s) => 1 / (1 + undBaseOf(s) / B2.und.baseHid);
const canPlanStud = (st) => !st.grp && st.g !== "성인";
// 싼 단계에서 받은 학생을 수업안 수업으로 올린다(화면 버튼)
export function upgrade(s, id) {
  const T = T_(s), st = T.studs.find((x) => x.id === id);
  if (!TU2 || !st || st.pl) return null;
  if (T.lv < B2.from) return `수업안은 ${B2.from}단계부터예요`;
  if (!canPlanStud(st)) return "그룹반과 성인 수강생은 수업안 없이 가요";
  if (planned(s) >= planCap(s)) return `수업안 학생은 지금 ${planCap(s)}명까지예요`;
  st.pl = makeCard(st, detR(s.t * 131 + T.seq * 17 + st.joinT), hidK(s)); st.pl.reT = s.t; if (BOOK) storyBlock(st);
  st.hr = Math.max(st.hr ?? 0, pxS(s).hr); // 수업안 수업으로 올리면서 값도 지금 내 수업료로 다시 맞춘다
  return `${studNm(st)}: 수업안 수업으로 올렸어요. 값은 지금 내 수업료로 다시 맞췄고, 수업안을 짜면 그 값을 그대로 받아요`;
}
const tagsOf = (plan) => { const S = new Set(); for (const k of Object.keys(plan || {})) { const c = byId(TD.CARDS, plan[k]); if (c) for (const t of c.tags) S.add(t); } return S; };
export const planT = (plan) => Object.values(plan || {}).reduce((a, id) => a + (byId(TD.CARDS, id)?.t || 0), 0);
const noteFor = (s, st) => { const p = st.pl; return X2(s).notes.find((n) => n.b === p.b[0] && n.tr === p.tr) || null; };
export const noteOf = (s, st) => (st.pl && !st.pl.htr ? noteFor(s, st) : null); // 성향을 알아야 노트를 찾아 쓴다
// 수업안이 얼마나 맞는가. known = 화면 예상용(가려진 것은 모르는 채로 계산)
export function matchOf(s, st, plan, known) {
  const p = st.pl, T = T_(s), tags = tagsOf(plan), has = (t) => tags.has(t);
  const b0 = byId(TD.BLOCKS, p.b[0]), b1 = p.b[1] && !(known && p.hb[1]) ? byId(TD.BLOCKS, p.b[1]) : null;
  const tr = known && p.htr ? null : byId(TD.TRAITS, p.tr), pa = byId(TD.PARENTS, p.pa);
  const cov = (b) => (b ? b.need.filter(has).length / b.need.length : 0);
  let S = b0 ? (b1 ? (cov(b0) + B2.b2w * cov(b1)) / (1 + B2.b2w) : cov(b0)) : 0.6; // 막힌 곳이 다 풀린 학생은 기본기만으로 간다
  if (tr && tr.good.some(has)) S += B2.goodAdd;
  const wp = wavePath(s); if (wp && B2.wave[wp].some(has)) S += B2.wave.add * (waveHit(s, wp) ? B2.wave.hitCut : 1);
  const pr = byId(TD.CARDS, plan?.pr), kind = TD.evKind(T.evN || 0);
  const E = !pr ? 0.3 : pr.good.includes(kind) ? 1 : pr.bad.includes(kind) ? 0 : 0.5;
  const hate = !!pa && !(known && p.hh) && has(pa.hate);
  const P = !pa ? 0.5 : hate ? 0 : pa.want.filter(has).length / pa.want.length;
  const shut = [...(tr ? tr.bad.filter(has).map((t) => ["tr", tr.id, t]) : []), ...(b0 ? b0.bad.filter(has).map((t) => ["b", b0.id, t]) : [])];
  const nt = noteFor(s, st), note = !!nt && nt.ev === (T.evN || 0) && !(known && p.htr);
  const m = clamp(B2.w.s * Math.min(1, S) + B2.w.e * E + B2.w.p * P + (note ? B2.noteAdd : 0), 0, 1);
  return { m, S: Math.min(1, S), E, P, shut, hate: hate ? pa.hate : null, tags, note, full: pa && P >= 1 ? pa.perk : null };
}
const slotIds = TD.SLOTS.map((x) => x.id);
function planWhy(s, plan) {
  for (const k of Object.keys(plan)) { const c = byId(TD.CARDS, plan[k]); if (!slotIds.includes(k) || !c || c.slot !== k) return "카드가 칸에 맞지 않아요"; if (!hasCard(s, c.id)) return `'${c.n}' 카드가 아직 없어요`; if (!cardOk(s, c)) return `'${c.n}'은 아직 쓸 수 없어요`; }
  if (planT(plan) > planTime(s)) return `한 달 수업 시간을 넘겨요(${planT(plan)}/${planTime(s)})`;
  return null;
}
export const freeWin = (p) => !p.plan || !!p.re; // 처음 · 학기 초 · 슬럼프 · 평가 개편 · 다음 막힌 곳: 통째로 다시 짜도 적응 기간이 없다
// 1) 진단: 고르는 순간 가려진 칸이 열린다. 이번 수업안에서는 바꿀 수 없다
export function diagnose(s, id, cardId) {
  const T = T_(s), st = T.studs.find((x) => x.id === id), p = st?.pl, c = byId(TD.CARDS, cardId);
  if (!TU2 || !p) return null;
  if (!freeWin(p)) return "진단은 수업안을 새로 짤 때만 해요";
  if (p.dxDone) return "이번 수업안의 진단은 이미 했어요";
  if (cardId && (!c || c.slot !== "dx" || !hasCard(s, c.id))) return "쓸 수 없는 진단 카드예요";
  p.dxDone = true; p.dx = c ? c.id : null;
  let n = c ? c.rev : 0; const out = [];
  if (n > 0 && p.htr) { p.htr = false; n--; out.push(`성향: ${byId(TD.TRAITS, p.tr).n}`); }
  if (n > 0 && p.hb[1]) { p.hb[1] = false; n--; out.push(`막힌 곳: ${byId(TD.BLOCKS, p.b[1]).n}`); }
  if (n > 0 && p.hh) { p.hh = false; n--; out.push(`학부모가 싫어하는 것: ${byId(TD.PARENTS, p.pa).hateN}`); }
  return c ? (out.length ? `${c.n} → ${out.join(" · ")}` : `${c.n}: 더 가려진 것은 없었어요`) : "진단 없이 바로 수업안을 짜요";
}
// 2) 수업안 확정(진단 칸은 diagnose 에서 정한 것)
export function setPlan(s, id, pick) {
  const T = T_(s), st = T.studs.find((x) => x.id === id), p = st?.pl;
  if (!TU2 || !p) return null;
  if (!freeWin(p)) return "지금은 한 칸만 바꿀 수 있어요";
  if (!p.dxDone) diagnose(s, id, null);
  const plan = {}; if (p.dx) plan.dx = p.dx; for (const k of ["cp", "pr", "hw", "cm"]) if (pick?.[k]) plan[k] = pick[k];
  const why = planWhy(s, plan); if (why) return why;
  const first = !p.plan; p.plan = plan; p.re = null; p.adapt = 0; p.dxDone = false; p.chT = s.t; st.fee = feeOf(s, st);
  return first ? `${studNm(st)} 수업안을 짰어요. 결과는 시험 달에 나와요` : `${studNm(st)} 수업안을 다시 짰어요`;
}
// 평소: 한 달에 한 칸만 바꾼다(적응에 한 달)
export function swapSlot(s, id, slot, cardId) {
  const T = T_(s), st = T.studs.find((x) => x.id === id), p = st?.pl;
  if (!TU2 || !p?.plan) return null;
  if (slot === "dx") return "진단은 수업안을 새로 짤 때만 바꿔요";
  if (p.chT === s.t) return "이번 달엔 이미 바꿨어요. 한 달에 한 칸만";
  const plan = { ...p.plan }; if (cardId) plan[slot] = cardId; else delete plan[slot];
  const why = planWhy(s, plan); if (why) return why;
  p.plan = plan; p.adapt = 1; p.chT = s.t;
  return `${TD.SLOTS.find((x) => x.id === slot)?.n} 칸을 바꿨어요. 적응에 한 달 걸려요`;
}
// 도구 사기(화면 버튼)
export function buyTool(s, id) {
  const c = byId(TD.CARDS, id);
  if (!TU2 || !c || c.kind !== "tool") return null;
  const X = X2(s);
  if (X.cards.includes(id)) return "이미 있어요";
  if (!cardOk(s, c)) return "아직 나오지 않은 도구예요";
  const v = Math.round(c.cost * SYN.pi(s)); if (s.cash < v) return `돈이 모자라요(${won(v)})`;
  s.cash -= v; addMoney(s, "exp", "화상과외 비용", v); X.cards.push(id);
  return `${c.n} 구입 −${won(v)}`;
}
export const learnable = (s) => TD.CARDS.filter((c) => c.kind === "skill" && !c.start && !hasCard(s, c.id) && cardOk(s, c));
const tabuKey = (a) => `${a[0]}:${a[1]}|${a[2]}`;
export const tabuKnown = (s, kind, id, tag) => !!X2(s).tabu[`${kind}:${id}|${tag}`];
function saveNote(s, st) {
  const T = T_(s), X = X2(s), p = st.pl; if (!p.b[0]) return false;
  const N = X.notes.find((n) => n.b === p.b[0] && n.tr === p.tr);
  if (N) { N.n = (N.n || 1) + 1; N.ev = T.evN || 0; N.plan = { ...p.plan }; N.t = s.t; }
  else { const hard = byId(TD.BLOCKS, p.b[0])?.hard, u0 = X.und || 0; addUnd(s, U2.note * (hard ? U2.hard : 1)); X.notes.push({ b: p.b[0], tr: p.tr, plan: { ...p.plan }, ev: T.evN || 0, n: 1, t: s.t, pt: Math.round((X.und - u0) * 10) / 10 }); }
  if (N) addUnd(s, U2.again);
  syncFit(T, X); return !N;
}
function shutScene(s, st, tr, card) {
  return { kind: "event", tag: "화상과외", title: "아이가 입을 닫았다",
    text: `${studLabel(st)} · ${tr.n}. ${tr.shut}\n\n수업 노트에 한 줄이 남았다. "${tr.n} × ${card} 금지."`,
    choices: [{ t: "수업안을 다시 본다", eff: { mental: -2 }, text: "그 칸을 바꿔야 한다. 바꿔도 마음이 열리는 데는 시간이 걸린다." }, { t: "한 달만 더 지켜본다", eff: { mental: -1 }, text: "숙제율 그래프가 바닥에 붙어 있다." }] };
}
function gateScene(s) {
  const T = T_(s), cap = planCap(s);
  return { kind: "event", tag: "화상과외", title: "수업료가 오르니 고민이 달라졌다",
    text: `시간당 ${LV[T.lv].hr}만 원을 받기 시작했다. 상담 전화에서 학부모가 물었다. "그 값이면 우리 애한테 맞춰서 해 주시는 거죠?" 지금까지는 누구에게나 같은 수업을 했다. 이제는 학생마다 막힌 곳이 다르고, 부모마다 바라는 것이 다르다. 값을 올렸으니 그만큼 고민해야 한다.\n\n(${B2.from}단계부터 새로 받는 학생은 '수업안'을 짭니다. 진단 · 개념 · 연습 · 숙제 · 소통 다섯 칸. 결과는 시험 달에 나와요. 수업안 학생은 지금 ${cap}명까지, 본업이면 ${planCapOf(T.lv, true, false)}명까지. 수업안 없이 받는 학생은 ${LV[B2.cheapLv].hr}만 원 기준 그대로예요.)`,
    choices: [{ t: "\"네, 아이부터 보고 짜겠습니다\"", eff: { stat: { talk: 0.4 } }, text: "말하고 나서 수업 가방을 열어 봤다. 판서, 유형 반복, 숫자 리포트. 아직 몇 장 없다." },
      { t: "\"수업은 똑같이 열심히 합니다\"", eff: {}, text: "\"아, 네…\" 전화가 짧게 끝났다. 열심히는 이제 기본이다." }] };
}
function gradScene(st) {
  return { kind: "event", tag: "화상과외", title: "오래 맡은 학생",
    text: `${BOOK && st.nm ? `${jo(st.nm, "이", "가")} 수능을 마쳤다. ${jo(st.subj, "을", "를")} ${(st.months || 0) >= 36 ? "3년 넘게" : "3년 가까이"} 가르쳤다.` : `${jo(st.subj, "을", "를")} ${(st.months || 0) >= 36 ? "3년 넘게" : "3년 가까이"} 가르친 학생이 수능을 마쳤다.`} 처음 화면에 뜬 얼굴은 중학생이었다. 그동안 막힌 곳이 몇 번 바뀌었고, 수업안도 그만큼 고쳐 썼다. 마지막 수업에 아이가 말했다. "쌤, 제 노트 버리지 마세요."`,
    choices: [{ t: "노트 맨 앞에 이름 대신 별표를 그린다", eff: { mental: 4 }, text: "다음에 비슷한 아이가 오면 이 장부터 펼칠 것이다." }, { t: "\"밥은 네가 사라\"", eff: { mental: 3 }, text: "웃는 얼굴이 화면에서 사라졌다. 저녁 8시 타임이 비었다." }] };
}
// 달마다: 수업안 학생 한 명의 이번 달 효과. 돌려주는 값을 정산 식이 쓴다
function planMonth(s, r, st, notes, scenes) {
  const T = T_(s), X = X2(s), p = st.pl, Z = { pg: 1, par: 0, churn: 0, churnMul: 1, sat: 0, pay: 1, ref: 1, why: null };
  if (!p.plan) { p.m = B2.noPlan; Z.pg = B2.pg[0] + B2.pg[1] * p.m; Z.par = B2.par * (p.m - B2.parMid); Z.churn = B2.churn * (B2.churnMid - p.m); p.sig = null; return Z; }
  const R = matchOf(s, st, p.plan, false), tr = byId(TD.TRAITS, p.tr), pa = byId(TD.PARENTS, p.pa); let m = R.m;
  if (p.adapt > 0) { m *= B2.adapt; p.adapt--; }
  if (p.re === "slump") { if (s.t - p.reT >= B2.slumpM) p.re = null; else m *= B2.slump; }
  if ((p.re === "term" || p.re === "next" || p.re === "eval") && s.t - p.reT >= 3) p.re = null; // 다시 짤 기회는 석 달 열려 있다
  // 금기: 학생이 입을 닫는다
  if (R.shut.length) {
    for (const a of R.shut) X.tabu[tabuKey(a)] = 1;
    if (!p.shut) {
      p.shut = 1; X.shutN = (X.shutN || 0) + 1; if (p.htr && R.shut.some((a) => a[0] === "tr")) p.htr = false;
      const a = R.shut[0], card = Object.values(p.plan).map((id) => byId(TD.CARDS, id)).find((c) => c && c.tags.includes(a[2]));
      if (a[0] === "tr" && !T.seen.tu2shut && scenes.length < 3) { T.seen.tu2shut = 1; scenes.push(shutScene(s, st, tr, card?.n || TD.TAGS[a[2]])); }
      else notes.push(`화상과외: ${BOOK && st.nm ? jo(st.nm, "이", "가") : `${studLabel(st)} 학생이`} 입을 닫았다. ${a[0] === "tr" ? tr.n : byId(TD.BLOCKS, a[1]).n} × '${card?.n || TD.TAGS[a[2]]}'. 수업안의 그 칸을 바꾸세요`);
    }
  } else if (p.shut && r.chance(B2.shut.heal)) { p.shut = 0; notes.push(`화상과외: ${BOOK && st.nm ? jo(st.nm, "이", "가") : `${studLabel(st)} 학생이`} 다시 카메라를 켰다`); }
  if (p.shut) { Z.sat += B2.shut.sat; m *= B2.shut.pg; Z.churn += B2.shut.churn; Z.why = "아이가 수업을 거부해 그만뒀다(금기를 건드림)"; }
  // 학부모 금기: 항의 · 환불
  if (R.hate) {
    X.tabu[`pa:${pa.id}|${R.hate}`] = 1; p.hh = false; Z.par += B2.hate.par; Z.churn += B2.hate.churn;
    if (!p.ang) { p.ang = 1; notes.push(BOOK && st.nm ? `화상과외: ${st.nm} 어머니의 항의. ${pa.angry} (${pa.n}: ${pa.hateN})` : `화상과외: ${studLabel(st)} 학부모 항의. ${pa.angry} (${pa.n}: ${pa.hateN})`); }
    if (pa.perk !== "norefund" && r.chance(B2.hate.refund)) { Z.pay = 0.5; notes.push(BOOK && st.nm ? `화상과외: ${st.nm} 어머니가 이번 달 수업료 절반을 돌려 달라고 했다` : `화상과외: ${studLabel(st)} 학부모가 이번 달 수업료 절반을 돌려 달라고 했다`); }
    if (!Z.why) Z.why = "학부모가 그만두기로 했다(싫어하는 것을 건드림)";
  } else p.ang = 0;
  p.m = m;
  Z.pg = B2.pg[0] + B2.pg[1] * m;
  Z.par += B2.par * (0.5 * R.P + 0.5 * m - B2.parMid);
  Z.churn += B2.churn * (B2.churnMid - m);
  if (R.note) Z.churnMul *= B2.noteStay;
  if (R.full === "stay") Z.churnMul *= B2.perk.stay;
  if (R.full === "ref") Z.ref = B2.perk.ref;
  if (R.full === "review" && r.chance(B2.perk.review)) { T.reviews++; T.stars = clamp(T.stars + 0.01, 2.5, 5); }
  if (!p.shut) p.prog += m;
  // 중간 신호: 숙제율 · 질문 수 · 표정(결과는 시험 달에 나온다)
  const hw = clamp(Math.round(35 + 55 * m + (R.tags.has("habit") ? 8 : 0) - (p.shut ? 40 : 0) + r.int(-6, 6)), 0, 100);
  const q = p.shut ? 0 : Math.max(0, tr.q + Math.round(4 * R.S) + r.int(-1, 1));
  p.sig = { hw, q, face: p.shut ? "굳음" : m >= 0.7 ? "밝음" : m >= 0.45 ? "보통" : "어두움", t: s.t };
  // 슬럼프 · 학기 초
  const s3 = undStage(s) === 3;
  if (s3) { Z.par -= B2.par * B2.s3.parMid; if (Z.pay < 1) Z.pay = B2.s3.refund; } // 후반: 이름값만큼 학부모 기대가 높고 환불도 크다
  if (!p.re && !p.shut && st.months >= 4 && r.chance(B2.slumpP * (s3 ? B2.s3.slump : 1))) { p.re = "slump"; p.reT = s.t; p.dxDone = false; notes.push(`화상과외: ${studNm(st)} 슬럼프 신호. 숙제율이 떨어지고 질문이 줄었다. 수업안을 다시 짤 때`); }
  if (!p.re && [3, 9].includes(s.cal)) { p.re = "term"; p.reT = s.t; p.dxDone = false; }
  return Z;
}
// 시험 날 흔들림: 시험 불안은 크게 흔들리고, 실전 긴장을 줄이는 카드가 그 폭을 줄인다
function examSd(st) {
  const p = st.pl, tags = tagsOf(p.plan), b = [p.b[0], p.b[1]].map((id) => byId(TD.BLOCKS, id)).find((x) => x?.sd);
  return 4 * (b && !tags.has("calm") ? b.sd : 1) * (tags.has("calm") ? 0.75 : 1);
}
// 시험 결과가 나온 뒤: 노트 · 막힌 곳 풀림 · 다음 막힌 곳
function planExam(s, r, st, d, notes) {
  const X = X2(s), p = st.pl; if (!p.plan || p.shut) { if (d >= 7) addUnd(s, U2.upLight); return; }
  if (d >= B2.noteD) addUnd(s, U2.up * (byId(TD.BLOCKS, p.b[0])?.hard ? U2.hard : 1)); // 성적을 올린 학생
  if (d >= B2.noteD && (p.m || 0) >= B2.noteM && p.b[0]) { const isNew = saveNote(s, st); /* 12-02 막힌 곳이 다 풀려 p.b[0] 이 비면 노트 알림을 만들지 않는다(undefined × …) */ notes.push(`화상과외: ${studNm(st)} +${d}점. 수업 노트에 ${isNew ? "새로 남겼다" : "한 번 더 확인했다"}: ${byId(TD.BLOCKS, p.b[0])?.n} × ${byId(TD.TRAITS, p.tr).n}`); }
  if (p.prog >= B2.solve && d >= 3 && p.b.length) {
    const done = byId(TD.BLOCKS, p.b.shift()); p.hb.shift(); p.prog = 0; X.solved = (X.solved || 0) + 1; if (BOOK) st.sv = (st.sv || 0) + 1;
    if (p.hb.length) p.hb[0] = false;
    if (done?.hard) p.up = Math.min(B2.upMax, (p.up || 0) + B2.hardUp);
    addUnd(s, U2.solve * (done?.hard ? U2.hard : 1));
    if (p.b.length < 2 && r.chance(0.7)) { const pool = TD.BLOCKS.filter((b) => !p.b.includes(b.id) && b.id !== done?.id && (b.id !== "gap" || st.sc < 85)); if (pool.length) { p.b.push(r.pick(pool).id); p.hb.push(p.b.length > 1 && r.chance(B2.hid.b2)); } }
    p.re = "next"; p.reT = s.t; p.dxDone = false;
    notes.push(`화상과외: ${studNm(st)}의 ${jo(`'${done?.n}'`, "이", "가")} 풀렸다.${done?.hard ? ` 어려운 조합을 풀어 수업료 +${Math.round(B2.hardUp * 100)}%를 받아들였다.` : ""} ${p.b[0] ? `다음 막힌 곳이 드러났다: ${byId(TD.BLOCKS, p.b[0]).n}. 수업안을 고칠 때` : "막힌 곳이 다 풀렸다"}`);
  }
}
// 그룹반 · 자료집은 학생 수업 노트가 쌓여야 연다
// ── 업의 이해도(세차·컨설팅·과외 공통 꼴). 점수는 상한 없이 쌓인다: 맞춘 수업안(노트) · 성적을 올린 학생 · 푼 막힌 곳 · 가르친 달.
// 뒤로 갈수록 덜 오르지만 멈추지 않는다. 평가 개편으로 노트가 낡으면 그 노트 몫의 일부가 빠지고, 다시 맞추면 돌아온다.
const U2 = B2.und;
function addUnd(s, x) { const X = X2(s); X.und = (X.und || 0) + x / (1 + (X.und || 0) / U2.soft); }
const undBaseOf = (s) => T_(s).undBase ?? s.ng?.und?.[K] ?? 0; // 전생에서 가져온 점수(회차 넘기기가 s.ng.und.tutoring 에 넣는다)
function undRaw(s) { // 반올림하지 않은 점수(문턱 비교용)
  const T = T_(s), X = X2(s), ev = T.evN || 0;
  const stale = X.notes.reduce((a, n) => a + (n.ev !== ev ? (n.pt || 0) : 0), 0) * U2.stale + X.base.filter((e) => e !== ev).length * U2.baseStale;
  return Math.max(0, undBaseOf(s) + Math.max(0, (X.und || 0) - stale));
}
const undScore = (s) => Math.round(undRaw(s));
const undGE = (s, need) => undRaw(s) + 0.2 >= need; // 문턱은 반올림 전 값으로 본다(작은 문턱 2.4 가 반올림에 뭉개지지 않게)
export const rankOf = (v) => UND.rankOf(v); // 11-28 등급과 업계 상위 %는 공통 사다리(engine/und.js)
export const undStage = (s) => { const T = T_(s); return T.lv < B2.from ? 1 : undGE(s, U2.s3) ? 3 : 2; };
export function understanding(s) {
  if (!TU2 || !T_(s)) return { v: 0, stage: 1, sub: `수업 적합도 ${Math.round(T_(s) ? fitOf(s) : 100)}`, name: "업의 이해도", rank: { n: "", i: 0, next: null, top: 100 }, base: 0 };
  const v = undScore(s);
  return { v, stage: undStage(s), sub: `수업 적합도 ${Math.round(fitOf(s))}%`, name: "업의 이해도", rank: rankOf(v), base: Math.round(undBaseOf(s)) };
}
// 해금 조건: 능력치 + 이해도 점수. g = TU2_BAL.gate 의 한 줄 { u, per, st: [능력치, 값] }, k = 이미 연 개수
const gateNeed = (g, k) => g.u + (g.per || 0) * (k || 0);
export function gateWhy(s, key, k) {
  const g = B2.gate[key], u = undScore(s), need = gateNeed(g, k), st = g.st ? Math.floor(s.st?.[g.st[0]] || 0) : 0;
  if (!undGE(s, need)) return `업의 이해도 ${Math.ceil(need)}점부터예요(지금 ${Math.min(u, Math.ceil(need) - 1)}점)`;
  if (g.st && st < g.st[1]) return `${D.STATS[g.st[0]]} ${g.st[1]}부터예요(지금 ${st})`;
  return null;
}
export const gateRow = (s, key, k) => { const g = B2.gate[key]; return [["업의 이해도", undGE(s, gateNeed(g, k)) ? Math.max(undScore(s), Math.ceil(gateNeed(g, k))) : Math.min(undScore(s), Math.ceil(gateNeed(g, k)) - 1), Math.ceil(gateNeed(g, k))], ...(g.st ? [[D.STATS[g.st[0]], Math.floor(s.st?.[g.st[0]] || 0), g.st[1]]] : [])]; };
export const grpWhy = (s) => gateWhy(s, "grp", T_(s).studs.filter((x) => x.grp).length);
export const matWhy = (s) => gateWhy(s, "mat", T_(s).mats);
export const agentWhy = (s) => gateWhy(s, "agent", 0);
// 화면용 요약
export function tu2Info(s) {
  const T = T_(s), X = X2(s);
  return { on: TU2, from: B2.from, open: T.lv >= B2.from, n: planned(s), cap: planCap(s), capFull: planCapOf(T.lv, true, T.agent), capNow: planCapOf(T.lv, false, T.agent), full: !employed(s),
    time: planTime(s), cards: X.cards, notes: X.notes, base: X.base, fresh: freshN(T, X), total: allNotes(X), tabu: X.tabu, solved: X.solved || 0, lp: X.lp, cheapHr: LV[B2.cheapLv].hr, cheapPct: Math.round(100 * B2.cheapCut * LV[B2.cheapLv].hr / (LV[T.lv].hr * (T.lv >= 4 ? TU_BAL.hrLate : 1))), hr: LV[T.lv].hr, grpWhy: grpWhy(s), matWhy: matWhy(s), agentWhy: agentWhy(s), stage: undStage(s), evKind: TD.evKind(T.evN || 0) };
}
// 수업료: 수업안 없이 받는 학생은 싼 단계 값 그대로. 수업안 학생은 그 단계 값에, 어려운 조합을 풀었거나 선행 압박 부모를 맞췄으면 조금 더
function planFeeF(s, st) {
  const T = T_(s); if (T.lv < B2.from || st.grp || st.g === "성인") return 1;
  const p = st.pl;
  if (p?.plan) return 1 + (p.up || 0) + (p.pa && p.b && matchOf(s, st, p.plan, false).full === "fee" ? B2.feeParent : 0);
  return B2.cheapCut * LV[B2.cheapLv].hr / (LV[T.lv].hr * (T.lv >= 4 ? TU_BAL.hrLate : 1));
}
// 문의 카드에 보여 줄 수업료: 수업안 학생으로 받을 자리가 있으면 그 단계 값
export const leadFee = (s, L) => feeOf(s, { ...L, grp: false, pl: TU2 && T_(s).lv >= B2.from && L.g !== "성인" && planned(s) < planCap(s) ? { plan: {}, up: 0 } : undefined });
// 수업하다 보면 노트가 조금씩 저절로 맞춰진다(예전의 '달마다 적합도 +1'과 같은 빠르기)
function driftNotes(s) {
  const X = X2(s), step = 100 / Math.max(1, allNotes(X)); X.dr = (X.dr || 0) + TU_CH.drift;
  while (X.dr >= step) { X.dr -= step; if (!refit(s, 1)) { X.dr = 0; break; } }
}
// 중학교·고등학교에 올라가면 과목 내용이 달라진다: 풀던 것은 처음부터, 새 막힌 곳이 하나 생긴다
function schoolUp(s, r, st, notes) {
  const p = st.pl; p.prog = 0;
  if (p.b.length < 2) { const pool = TD.BLOCKS.filter((b) => !p.b.includes(b.id) && (b.id !== "top" || st.sc >= 78) && (b.id !== "gap" || st.sc < 85)); if (pool.length) { p.b.push(r.pick(pool).id); p.hb.push(p.b.length > 1); } }
  if (p.plan) { p.re = "term"; p.reT = s.t; p.dxDone = false; }
  notes.push(BOOK && st.nm ? `화상과외: ${jo(st.nm, "이", "가")} ${jo(st.g, "으로", "로")} 올라갔다. 배우는 내용이 달라져 수업안을 다시 볼 때` : `화상과외: ${jo(studLabel(st), "으로", "로")} 올라갔다. 배우는 내용이 달라져 수업안을 다시 볼 때`);
}
// ── 11-28 본업 전용 수입원: 낮 타임 종합반 · 조교가 맡는 반 ──
const FX = B2.fullX;
export const dayWhy = (s) => { const T = T_(s); return employed(s) ? "회사를 다니는 동안은 낮 타임이 없어요" : T.lv < 4 ? "4단계부터예요" : !undGE(s, FX.day.u) ? `업의 이해도 ${FX.day.u}점부터예요` : T.studs.filter((x) => x.day).length >= FX.day.max ? `낮 타임 종합반은 ${FX.day.max}개까지예요` : usedAll(s) + 1 > T.open ? "빈 타임이 없어요. 타임을 먼저 늘리세요" : null; };
export function openDay(s) {
  if (!TU2) return null; const T = T_(s), w = dayWhy(s); if (w) return w;
  const st = { id: "S" + (++T.seq), g: "재수생", subj: "종합반", reg: "seoul", wk: 1, how: "dir", grp: true, day: true, size: 2, sat: 55, par: 60, sc: 65, last: 0, pg: 0, pm: 0, months: 0, pause: false, joinT: s.t, hr: pxS(s).hr };
  st.fee = feeOf(s, st); T.studs.push(st); T.gtot += 2; return `낮 타임 종합반을 열었어요(재수생·성인, ${FX.day.size}명까지). 빈자리는 문의로 차요`;
}
export function toggleTa(s, id) {
  if (!TU2) return null; const T = T_(s), st = T.studs.find((x) => x.id === id); if (!st || !st.grp) return null;
  if (st.ta) { if (usedAll(s) + st.wk > T.open) return "다시 맡을 빈 타임이 없어요"; delete st.ta; return "이 반을 다시 내가 맡아요"; }
  if (!T.agent) return "조교가 있어야 넘길 수 있어요"; if (employed(s)) return "조교 반은 본업일 때만 굴릴 수 있어요";
  if (T.studs.filter((x) => x.ta).length >= FX.ta.max) return `조교가 맡는 반은 ${FX.ta.max}개까지예요`;
  st.ta = 1; return `이 반을 조교에게 넘겼어요. 내 타임을 안 쓰고 수업료의 ${Math.round(FX.ta.share * 100)}%가 들어와요`;
}
// ── 11-28 본업으로 가려면(체크 목록) · 모집 채널 ──
const FU = B2.full, CH = B2.chan;
const chOf = (s) => { const X = X2(s); if (!X.ch) X.ch = {}; return X.ch; };
export const chanWhy = (s, c) => { const T = T_(s); return T.lv < (c.lv || CH.from) ? `${c.lv || CH.from}단계부터` : c.st && (s.st?.[c.st[0]] || 0) < c.st[1] ? `${D.STATS[c.st[0]]} ${c.st[1]}부터` : c.u && !undGE(s, c.u) ? `업의 이해도 ${c.u}점부터` : c.rev && T.reviews < c.rev ? `학부모 후기 ${c.rev}개부터` : c.mats && T.mats < c.mats ? `자료집 ${c.mats}권부터` : null; };
export const chanInfo = (s) => CH.list.map((c) => ({ ...c, heat: Math.round(chOf(s)[c.id] || 0), live: (chOf(s)[c.id] || 0) >= CH.live, why: chanWhy(s, c) }));
const chanLive = (s) => CH.list.filter((c) => (chOf(s)[c.id] || 0) >= CH.live).length;
const chanLam = (s) => CH.list.reduce((a, c) => a + CH.lam * Math.min(100, chOf(s)[c.id] || 0) / 100, 0);
export function fullCheck(s) {
  const T = T_(s), h = (T.hist || []).slice(-12), avg = h.length ? h.reduce((a, x) => a + x, 0) / h.length : 0, emp = employed(s), pay = emp ? salary(s) : 0;
  const L = [["단계", T.lv, FU.lv], ["업의 이해도", undScore(s), FU.und], ["수업 노트", X2(s).notes.length, FU.notes], ["학부모 후기", T.reviews, FU.rev], ["시간표 찬 정도(%)", Math.round(100 * usedAll(s) / Math.max(1, T.open)), Math.round(FU.fill * 100)], ...(emp ? [[`과외 월 순수입(12달 평균, 월급의 ${Math.round(FU.pay * 100)}% 이상)`, Math.round(avg), Math.round(pay * FU.pay)]] : [])];
  return L.map(([n, now, need]) => ({ n, now, need, ok: now >= need }));
}
export const fullGo = (s) => fullCheck(s).every((x) => x.ok);
// 연말 본잡 신호(yearend.js)용: 과외 신호는 공통 s.fullAsk 를 건드리지 않고 여기에만 적는다(거절하면 2년 뒤 다시 묻는다)
export const fullAskOk = (s) => TU2 && !!T_(s) && s.t - (X2(s).fullT ?? -99) >= 24 && fullGo(s);
export const fullAskMark = (s) => { X2(s).fullT = s.t; };
export const fullYear = (s) => { const T = T_(s), h = (T?.hist || []).slice(-12), sum = Math.round(h.reduce((a, x) => a + x, 0)), pay = Math.round(salary(s) * 12); return { sum, pay, pct: pay > 0 ? Math.round(100 * sum / pay) : 0 }; }; // 최근 1년 과외 순이익(과외만)과 연봉
const fullShare = (s) => { const L = fullCheck(s).slice(0, 4); return FU.chk * L.filter((x) => x.ok).length / L.length + (1 - FU.chk) * Math.min(1, chanLive(s) / FU.chN); }; // 본업 상한이 열린 몫(단계 · 이해도 · 노트 · 후기 + 채널)
function chanMonth(s) { const C = chOf(s); for (const k of Object.keys(C)) { C[k] = Math.max(0, C[k] - CH.cool); if (!C[k]) delete C[k]; } }
// ── 11-27 수업료 정하기(오토 | 직접). 시세 = 단계 기준값(LV.hr) × 물가 × 학생 수 × 경쟁 × (1 + 계절 + 개편). 받을 만한 값 = 시세 × (1 + 웃돈).
// 예전 hourFee 의 배율(입시 전문 · 대기 명단 · 인상 사건 · 입시 대박 · 밤 상담)은 값에 곱하지 않고 '웃돈'으로 들어간다: 그만큼 더 불러도 문의가 안 준다.
const PX = B2.px, r1 = (v) => Math.round(v * 10) / 10;
export function market(s) {
  const T = T_(s), P = ensureX(T).px || {}, base = LV[T.lv].hr * (T.lv >= 4 ? TU_BAL.hrLate : 1);
  const f = { pi: SYN.pi(s), pop: feePop(s), cmp: P.cmp || 0, seas: clamp((SEASON[(s.cal || 1) - 1] - 1) * PX.seas, -PX.seasMax, PX.seasMax), ref: P.refT != null && s.t - P.refT < PX.refM ? PX.refUp * (1 - (s.t - P.refT) / PX.refM) : 0 };
  const trend = base * f.pi * f.pop * (1 + f.cmp);
  return { base, trend, v: trend * (1 + f.seas + f.ref), f };
}
export function pricePower(s) {
  const T = T_(s), w = PX.pw;
  const flags = (T.exam ? w.exam : 0) + (T.wait ? w.wait : 0) + (T.feeUp ? w.feeUp : 0) + ((T.ipUp || -1) > s.t ? TU_F30.ipsi.upFee - 1 : 0) + (s.me?.traits?.includes("nightconsult") ? w.night : 0) + (!employed(s) ? FX.pw * fullShare(s) : 0); // 본업 선생: 낮에도 상담·보강이 된다
  const und = w.und * (1 - Math.exp(-undRaw(s) / w.undK)), ups = w.ups * Math.min(1, (T.ups || 0) / w.upsN), rev = w.rev * Math.min(1, (T.reviews || 0) / w.revN);
  return { flags, und, ups, rev, skill: w.base + und + ups + rev, all: flags + w.base + und + ups + rev };
}
const autoHr = (s) => { const m = market(s), p = pricePower(s); return m.v * PX.auto.k * (1 + p.flags + PX.auto.pw * p.skill); };
function pxS(s) { const X = X2(s); if (!X.px) X.px = { auto: true, hr: 0, cmp: 0, setT: -99, noteT: -99 }; if (!(X.px.hr > 0)) X.px.hr = r1(autoHr(s)); return X.px; }
const stampHr = (s, P) => { for (const st of T_(s).studs) if (st.hr == null) st.hr = P.hr; }; // 값을 바꾸기 전에: 아직 값이 안 적힌 학생(예전 저장 · 그룹반)은 지금 값으로 굳힌다
const hrOf = (s, st) => (TU2 ? st.hr ?? pxS(s).hr : hourFee(s));
const inqF = (x) => (x >= PX.inq.cut ? 0 : x <= 1 ? Math.min(PX.inq.loMax, 1 + PX.inq.lo * (1 - x)) : Math.exp(-PX.inq.hi * (x - 1)));
const convF = (x) => (x <= 1 ? 1 + PX.conv.lo * Math.min(0.5, 1 - x) : Math.max(PX.conv.min, 1 - PX.conv.hi * (x - 1)));
const feelOf = (k) => (k >= 1.1 ? "많음" : k >= 0.6 ? "보통" : k >= 0.25 ? "드묾" : "거의 없음");
const xNow = (s) => pxS(s).hr / (market(s).v * (1 + pricePower(s).all));
function noticeP(st, hr, valT) { const N = PX.notice, g = hr / (st.hr ?? hr) - 1; return g <= N.free ? N.min : clamp(N.min + (g - N.free) * N.k + Math.max(0, hr / valT - 1) * N.over - (st.par - 60) / 250, N.min, 0.85); }
// 화면·봇용: hr 을 주면 "이 값이라면"으로 본다
export function priceInfo(s, hr) {
  const P = pxS(s), m = market(s), p = pricePower(s), v = hr ?? P.hr, val = m.v * (1 + p.all), valT = m.trend * (1 + p.all), x = v / val, k = inqF(x);
  const below = T_(s).studs.filter((st) => (st.hr ?? P.hr) < P.hr * 0.995);
  return { auto: !!P.auto, hr: v, cur: P.hr, mk: m, pw: p, val, valT, pct: Math.round(100 * v / m.v), x, inq: k, conv: convF(x), feel: feelOf(k), autoHr: r1(autoHr(s)), canSet: P.setT !== s.t, lo: r1(m.trend * PX.min), hi: r1(m.trend * PX.max),
    notice: { n: below.length, pending: P.notice != null, can: P.notice == null && s.t - (P.noteT ?? -99) >= PX.notice.cool, wait: Math.max(0, PX.notice.cool - (s.t - (P.noteT ?? -99))),
      g: below.length ? below.reduce((a, st) => a + P.hr / (st.hr ?? P.hr) - 1, 0) / below.length : 0, risk: below.length ? below.reduce((a, st) => a + noticeP(st, P.hr, valT), 0) / below.length : 0 } };
}
export function setPriceMode(s, mode) {
  if (!TU2) return null; const P = pxS(s); P.auto = mode !== "manual";
  return P.auto ? "수업료를 오토에 맡겼어요. 시세를 보고 보수적으로 잡아요" : "수업료를 직접 정해요. 한 달에 한 번 바꿀 수 있어요";
}
export function setPrice(s, v) {
  if (!TU2) return null; const P = pxS(s), m = market(s);
  if (P.auto) return "오토일 때는 값을 직접 못 바꿔요. '직접'으로 바꾸세요";
  if (P.setT === s.t) return "수업료는 한 달에 한 번만 바꿀 수 있어요";
  const nv = r1(clamp(v, m.trend * PX.min, m.trend * PX.max)); if (nv === P.hr) return "지금 값과 같아요";
  stampHr(s, P); P.hr = nv; P.setT = s.t; return `내 수업료를 시간당 ${nv}만 원으로 정했어요. 새 학생부터 이 값이에요`;
}
// 기존 학생에게 인상 통보: 답은 다음 달 정산 때 온다(일부는 그만둔다)
export function noticeRaise(s) {
  if (!TU2) return null; const I = priceInfo(s), P = pxS(s);
  if (I.notice.pending) return "이미 알렸어요. 다음 달 정산 때 답이 와요";
  if (!I.notice.n) return "지금 값보다 싸게 받는 학생이 없어요";
  if (!I.notice.can) return `인상 통보는 ${PX.notice.cool}달에 한 번만 할 수 있어요(${I.notice.wait}달 뒤)`;
  P.notice = s.t; return `기존 학생 ${I.notice.n}명에게 인상을 알렸어요. 다음 달 정산 때 답이 와요`;
}
function noticeMonth(s, r, notes) {
  const T = T_(s), P = pxS(s); if (P.notice == null) return; delete P.notice; P.noteT = s.t;
  const valT = market(s).trend * (1 + pricePower(s).all); let ok = 0, out = 0;
  for (const st of [...T.studs]) {
    const h0 = st.hr ?? P.hr; if (h0 >= P.hr * 0.995) continue; const g = P.hr / h0 - 1;
    if (r.chance(noticeP(st, P.hr, valT))) { out++; if (st.grp && st.size > 1) { st.size--; st.hr = P.hr; } else lose(s, st, null, null, "price"); continue; }
    st.hr = P.hr; st.par = clamp(st.par - g * PX.notice.par, 0, 100); ok++;
  }
  notes.push(`화상과외 인상 통보: ${ok}명이 받아들였다${out ? ` · ${out}명은 그만뒀다` : ""}`);
}
// 비싸게 받을수록 학부모 기대가 크다(e = 그 학생 수업료 ÷ 받을 만한 값)
function pxExpect(s, st, valT) { const e = (st.hr ?? pxS(s).hr) / valT, E = PX.exp; return { e, par: e > 1 ? -E.par * (e - 1) : E.cheapPar * Math.min(0.3, 1 - e), churn: Math.max(0, e - 1) * E.churn }; }
function pxExam(s, r, st, d, notes, valT) {
  const e = (st.hr ?? pxS(s).hr) / valT, E = PX.exp; if (e <= 1.05 || d >= 3) return;
  st.par = clamp(st.par - E.exam * (e - 1), 0, 100);
  if (d <= -3 && r.chance(Math.min(0.8, (e - 1) * E.refund * (undStage(s) === 3 ? 1.3 : 1)))) { const back = Math.round(st.fee * 0.5); s.cash -= back; addMoney(s, "exp", "화상과외 비용", back); notes.push(`화상과외: ${BOOK && st.nm ? `${st.nm} 어머니의` : `${studLabel(st)} 학부모`} 항의. "이 값을 받으시는데 성적이 이게 뭔가요." 한 달 수업료 절반(${won(back)})을 돌려줬다`); }
}
// 달 끝: 평가 개편 표시 · 경쟁 · 오토가 값을 따라 잡는다
function pxTick(s, r, notes) {
  const T = T_(s), P = pxS(s); stampHr(s, P);
  if (P.evN !== (T.evN || 0)) { if (P.evN != null) P.refT = s.t; P.evN = T.evN || 0; }
  if (s.cal === 1 || P.cmpT == null) { const first = P.cmpT == null, was = P.cmpT ?? 0; P.cmpT = Math.round(r.range(-PX.cmp, PX.cmp) * 100) / 100;
    if (!first && P.cmpT - was <= -0.05) notes.push("화상과외 시세: 큰 학원이 온라인 강좌를 싸게 열었다. 올해 시세가 내려간다"); else if (!first && P.cmpT - was >= 0.05) notes.push("화상과외 시세: 근처에서 가르치던 선생 몇이 일을 접었다. 올해 시세가 오른다"); }
  P.cmp = Math.round(((P.cmp || 0) + clamp(P.cmpT - (P.cmp || 0), -PX.cmpStep, PX.cmpStep)) * 1000) / 1000;
  if (P.lv !== T.lv) { if (P.auto && P.lv != null) P.hr = r1(autoHr(s)); P.lv = T.lv; } // 단계가 오른 달은 오토도 바로 새 기준값으로 잡는다(늦게 따라가는 것은 시세가 흔들릴 때만)
  if (P.auto) P.hr = r1(P.hr + (autoHr(s) - P.hr) * PX.auto.lag);
}
function pxTodos(s) {
  const I = priceInfo(s), t = [];
  if (!I.auto && I.inq < 0.25) t.push({ lv: 2, text: `내 수업료가 시세의 ${I.pct}%: 문의가 ${I.feel}` });
  else if (!I.auto && I.x < 0.8) t.push({ lv: 0, text: `내 수업료가 받을 만한 값보다 싸요(시세의 ${I.pct}%)` });
  return t;
}
// 달마다 한 번: 경계를 넘는 달의 장면 · 판 변화 길에 딸린 카드
function tu2Tick(s, notes, scenes, r) {
  pxTick(s, r, notes); chanMonth(s);
  const T = T_(s), X = X2(s);
  if (T.lv >= B2.from && !T.seen.tu2gate && scenes.length < 3) { T.seen.tu2gate = 1; scenes.push(gateScene(s)); log(s, "화상과외: 수업료가 오르며 학생별 수업안을 짜기 시작했다", "work"); }
  if (T.last?.u) addUnd(s, U2.month); // 가르친 달
  const stg = undStage(s);
  if (X.stg && stg !== X.stg) notes.push(stg === 2 && X.stg === 1 ? "화상과외 [업의 이해도] 시기가 바뀌었다: 이제 수업 자체보다 '이 학생에게 맞는 수업안'을 찾는 것이 가른다" : stg === 3 ? `화상과외 [업의 이해도 ${undScore(s)}점] 시기가 바뀌었다: 노트가 있는 유형은 수업안이 저절로 짜인다. 이제 어려운 것은 사람이다(학부모 기대 · 환불과 항의 · 슬럼프 · 조교)` : "화상과외 [업의 이해도] 평가가 바뀌어 노트가 낡았다. 다시 학생마다 수업안을 찾아야 한다");
  X.stg = stg;
  if (stg === 3) for (const st of T.studs) { // 후반: 맞는 노트가 있으면 수업안이 저절로 짜인다
    const p = st.pl; if (!p || (p.plan && !p.re) || p.autoT === s.t) continue;
    const N = noteFor(s, st); if (!N || N.ev !== (T.evN || 0) || planWhy(s, N.plan)) continue;
    p.htr = false; p.autoT = s.t; p.dxDone = true; p.dx = N.plan.dx || null; const had = p.plan;
    setPlan(s, st.id, N.plan); if (p.plan !== had) notes.push(`화상과외: ${studNm(st)} 수업안이 노트대로 저절로 짜였다(${byId(TD.BLOCKS, p.b[0])?.n} × ${byId(TD.TRAITS, p.tr).n})`);
  }
  const wp = wavePath(s);
  if (wp && X.wg !== wp) { // 길 A 관리형 → 인증 사진·아이와 목표 정하기, 길 B 면접·논술 → 서술형 첨삭·구술 문답
    X.wg = wp; const got = [];
    for (const id of wp === "a" ? ["h_photo", "m_goal"] : ["r_essay", "r_oral"]) { const c = byId(TD.CARDS, id); if (c && !X.cards.includes(id)) { X.cards.push(id); delete X.lp[id]; got.push(c.n); } }
    if (got.length) notes.push(`화상과외: ${wp === "a" ? "관리형 과외로" : "면접·논술 전문으로"} 수업을 갈면서 교수법을 익혔다: ${got.join(", ")}. 이 길의 꼬리표 카드는 수업안에서 더 통한다`);
  }
}
function planTodos(s) {
  const T = T_(s), t = [], L = T.studs.filter((x) => x.pl);
  const a = L.filter((x) => !x.pl.plan).length, b = L.filter((x) => x.pl.shut).length, c = L.filter((x) => x.pl.plan && x.pl.re && !x.pl.shut).length;
  if (a) t.push({ lv: 2, text: `수업안 짜기: ${a}명(짜야 수업료가 올라요)` });
  if (b) t.push({ lv: 2, text: `입을 닫은 학생 ${b}명: 수업안의 그 칸 바꾸기` });
  if (c) t.push({ lv: 0, text: `수업안 다시 볼 때: ${c}명` });
  return t;
}
// 저장 이전: 스위치를 끈 채 하던 저장, 자료 파일에서 빠진 카드·유형이 들어 있는 저장도 열린다
function migrate2(T) {
  const X = ensureX(T), okC = (id) => !!byId(TD.CARDS, id);
  X.cards = X.cards.filter(okC); for (const c of TD.CARDS) if (c.start && !X.cards.includes(c.id)) X.cards.push(c.id);
  X.notes = X.notes.filter((n) => n && byId(TD.BLOCKS, n.b) && byId(TD.TRAITS, n.tr));
  for (const st of T.studs) {
    const p = st.pl; if (!p) continue;
    if (!Array.isArray(p.b) || !byId(TD.TRAITS, p.tr) || !byId(TD.PARENTS, p.pa) || st.grp) { delete st.pl; continue; }
    p.b = p.b.filter((id) => byId(TD.BLOCKS, id)); if (!Array.isArray(p.hb)) p.hb = []; p.hb = p.b.map((_, i) => !!p.hb[i]);
    if (p.plan) { for (const k of Object.keys(p.plan)) if (!okC(p.plan[k]) || !X.cards.includes(p.plan[k])) delete p.plan[k]; }
    if (p.prog == null) p.prog = 0;
  }
  syncFit(T, X);
}
// 시험 화면(#auto18-tutoring-tu2on)용: 수업안이 찬 모습
function demo2(s) {
  const T = T_(s), X = X2(s);
  for (const id of ["c_embed", "r_timer", "h_photo"]) if (!X.cards.includes(id)) X.cards.push(id);
  const L = T.studs.filter((x) => x.pl), set = [["gap", "slip", "pride", "ahead"], ["nohw", "slow", "quit", "proc"], ["anx", "rote", "quiet", "kid"], ["essay", "mute", "asker", "watch"]];
  L.forEach((st, i) => { const z = set[i % set.length]; Object.assign(st.pl, { b: [z[0], z[1]], hb: [false, i !== 1], tr: z[2], htr: i === 2, pa: z[3], hh: i % 2 === 0 }); });
  if (L[0]) { diagnose(s, L[0].id, "d_paper"); setPlan(s, L[0].id, { cp: "c_embed", pr: "r_wrong", hw: "h_daily", cm: "m_num" }); L[0].pl.sig = { hw: 82, q: 4, face: "밝음", t: s.t }; L[0].pl.m = 0.8; }
  if (L[1]) { diagnose(s, L[1].id, null); setPlan(s, L[1].id, { cp: "c_board", pr: "r_timer", hw: "h_vol", cm: "m_min" }); L[1].pl.shut = 1; L[1].pl.sig = { hw: 12, q: 0, face: "굳음", t: s.t }; X.tabu["tr:quit|push"] = 1; X.tabu["b:nohw|vol"] = 1; }
  X.notes.push({ b: "slip", tr: "rival", plan: { dx: "d_paper", cp: "c_pic", pr: "r_wrong", hw: "h_daily", cm: "m_num" }, ev: T.evN || 0, n: 2, t: s.t });
  syncFit(T, X);
}

// ───────── 12-19 제자 장부(스위치 D.TU_BOOK_ON. 꺼져 있으면 아래는 하나도 불리지 않는다) ─────────
// ① 학생에게 이름과 사연(문의 L.nm · L.sy → 학생 st.nm · st.sy · st.sc0 · st.g0) ② 떠난 학생이 장부에 한 줄(T.bk.L) ③ 5단계 이름값 = 제자 수(T.bk.n ÷ TU_BOOK.full, defs.js tuRen)
// ④ 주 2회 · 해외 · 들어주는 요구가 그만둘 확률을 바꾼다(bookChurn) ⑤ 2월 진급 면담(promoScene) · 미리 연구한 만큼 개편 뒤 흔들림이 짧다(shakeM)
// 제자: 3년(TU_BOOK.m 달)을 채운 달에 바로 센다(st.dj). 다니는 중에도 세고, 떠나도 줄지 않는다. 2년(TU_BOOK.ipM 달) 넘게 가르친 고3 이 입시에서 대박을 내면 3년이 안 됐어도 제자로 올린다.
const bkOf = (T) => { if (!T.bk || typeof T.bk !== "object") T.bk = { n: 0, L: [] }; if (!Array.isArray(T.bk.L)) T.bk.L = []; if (!(T.bk.n >= 0)) T.bk.n = 0; return T.bk; };
export const durTxt = (m) => { const y = Math.floor((m || 0) / 12), k = (m || 0) % 12; return y && k ? `${y}년 ${k}달` : y ? `${y}년` : `${k}달`; };
const shakeM = (p) => Math.max(BK.shakeMin, RL.slump.reform - BK.shakeCut * Math.max(0, p || 0));
function nameLead(s, L) { // 문의에 이름과 사연을 붙인다(지금 있는 학생·문의와 이름이 겹치지 않게). 판의 난수는 쓰지 않는다: 판 씨앗·문의 번호·달로 정한다(이름을 붙여도 판의 운이 달라지지 않게)
  let h = 0; for (const c of String(s.seed ?? "")) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; h = (h + (+String(L.id).replace(/\D/g, "") || 0) * 7919 + s.t * 131) | 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); const r = detR(h ^ (h >>> 16));
  const T = T_(s), U = new Set([...(T.studs || []), ...(T.leads || [])].map((x) => x.nm).filter(Boolean)), pool = TD.NAMES.filter((n) => !U.has(n));
  const bL = T.bk?.L || [], U2 = new Set(bL.slice(-24).map((x) => x.nm)), pool2 = pool.filter((n) => !U2.has(n)); /* 12-21 최근 떠난 학생 24명 이름도 피한다 */
  L.nm = r.pick(pool2.length ? pool2 : pool.length ? pool : TD.NAMES);
  const S = TD.STORIES.map((x, i) => [x, i]).filter(([x]) => (L.g === "성인" || L.g === "재수생") === !!x.adult && (!x.s || x.s === L.subj));
  const RC = Array.isArray(T.syR) ? T.syR : [], S2 = S.filter(([, i]) => !RC.includes(i)); /* 12-21 최근에 쓴 사연은 피한다(아이 16 · 성인 4) */
  if (S.length) { L.sy = r.pick(S2.length ? S2 : S)[1]; T.syR = [...RC.filter((i) => i !== L.sy), L.sy].slice(-(L.g === "성인" || L.g === "재수생" ? 4 : 16)); }
}
export const storyOf = (x) => (BOOK && x?.sy != null ? TD.STORIES[x.sy]?.x || "" : "");
function storyBlock(st) { // 사연에 적힌 막힌 곳이 학생 카드의 첫 막힌 곳이 된다
  const p = st.pl, b = TD.STORIES[st.sy]?.b; if (!p || !Array.isArray(p.b) || !b || !byId(TD.BLOCKS, b)) return;
  if ((b === "top" && st.sc < 78) || (b === "gap" && st.sc >= 85)) return;
  const i = p.b.indexOf(b); if (i === 0) return; if (i > 0) p.b[i] = p.b[0]; p.b[0] = b; if (!p.b.length) p.hb = []; p.hb[0] = false;
}
// 수능(고3 12월)까지 남은 달. 성인은 끝이 없다
export function bookLeft(s, x) {
  const i = GRADES.indexOf(x.g), cal = s.cal || 1; if (i < 0) return 999;
  return i >= GRADES.length - 1 ? 12 - cal : (12 - cal) + 12 * (GRADES.length - 1 - i - (cal <= 3 ? 1 : 0));
}
export const bookCan = (s, st) => BOOK && !st.grp && !st.dj && (st.months || 0) + bookLeft(s, st) >= BK.m; // 아직 제자가 아니고, 졸업 전에 3년을 채울 수 있는 학생
function bookChurn(st, churn) { // ④ 그만둘 확률
  let c = churn * (st.wk === 2 ? BK.wk2 : 1) + (st.reg === "ovs" ? BK.ovs : 0) - BK.dem * (st.dm?.length || 0);
  return Math.max(BK.min, c);
}
// 화면에 글로 보이는 성질(문의 카드 · 학생 카드)
export function bookHints(s, x, lead) {
  if (!BOOK || x.grp) return []; const out = [];
  if (x.wk === 2) out.push("주 2회라 오래 다녀요");
  if (x.reg === "ovs") out.push("해외라 귀국·이사로 떠나기 쉬워요");
  if (lead) { const left = bookLeft(s, x); if (left < 999) out.push(left <= 12 - (s.cal || 1) ? "올해 수능을 보고 졸업해요" : `수능까지 ${Math.max(1, Math.floor(left / 12))}년 남짓`); }
  else { if (x.dm?.length) out.push("요구를 들어주는 동안 덜 그만둬요"); if ((x.fz ?? -1) > s.t) out.push(`수업료 묶음 ${x.fz - s.t}달 남음`); }
  return out;
}
function bookUp(s, st, notes) { // 3년을 채운 달
  const T = T_(s), B = bkOf(T); st.dj = 1; B.n++; st.arQ = s.t; /* 12-21 줄기 장면 '3년' */
  if (notes) notes.push(`화상과외: ${jo(st.nm, "을", "를")} 가르친 지 ${durTxt(BK.m)}이 됐다. 제자 ${B.n}명${T.lv >= 5 ? ` · 수업료 ×${D.tuK(T).toFixed(2)}` : ""}`);
  if (B.n === 1) log(s, `화상과외 첫 제자 '${st.nm}'`, "work");
}
function bookOut(s, st, how) { // 떠날 때 장부에 한 줄
  const T = T_(s), B = bkOf(T), kid = st.g !== "성인" && st.g !== "재수생";
  B.L.push({ id: st.id, nm: st.nm, g0: st.g0 || st.g, g: st.g, subj: st.subj, m: st.months || 0, s0: kid ? st.sc0 ?? null : null, s1: kid ? st.sc : null, sv: st.sv || 0, how: how || "etc", t: s.t, dj: st.dj ? 1 : 0 });
  while (B.L.length > BK.keep) { const i = B.L.findIndex((x) => !x.dj); B.L.splice(i < 0 ? 0 : i, 1); }
}
export const bookRow = (x) => `${x.nm} · ${durTxt(x.m)} · ${x.subj}${x.s0 != null && x.s1 != null ? ` ${x.s0} → ${x.s1}` : ""} · ${TD.BOOK_OUT[x.how] || "수업을 마침"}${x.ip === "big" ? " · 입시 대박" : ""}`;
function bookIpsi(s, g, k, notes) { // 2월 입시 결과: 이름으로 · 대박이면 제자로
  if (!g.nm) return null; const T = T_(s), B = bkOf(T), row = B.L.find((x) => x.id === g.id);
  if (row) { row.ip = k; if (k === "big" && !row.dj && row.m >= BK.ipM) { row.dj = 1; B.n++; if (notes) notes.push(`화상과외: ${jo(durTxt(row.m), "을", "를")} 가르친 ${jo(g.nm, "이", "가")} 입시에서 대박을 냈다. 장부에 제자로 올렸다(제자 ${B.n}명${T.lv >= 5 ? ` · 수업료 ×${D.tuK(T).toFixed(2)}` : ""})`); } }
  return `${g.nm} ${k === "big" ? "대박" : k === "ok" ? "선방" : "불합격"}`;
}
function gradNote(s, st) { // 졸업 한 줄
  const T = T_(s), B = bkOf(T), long = (st.months || 0) >= BK.m, warm = st.par >= 70;
  const pool = TD.GRAD_LINES.filter((x) => (long ? x.long : warm ? x.warm : !x.long && !x.warm)), L = pool.length ? pool : TD.GRAD_LINES, line = L[((+String(st.id).replace(/\D/g, "") || 0) + s.t) % L.length].x;
  return `화상과외: ${jo(st.nm, "이", "가")} 수능을 보고 졸업했다. ${durTxt(st.months)}${st.sc0 != null ? `, ${st.subj} ${st.sc0} → ${st.sc}` : ""}. ${line}${warm ? " 어머니 문자: \"동생도 부탁드려요.\"" : ""} 장부에 한 줄이 늘었다${st.dj ? `(제자 ${B.n}명${T.lv >= 5 ? ` · 수업료 ×${D.tuK(T).toFixed(2)}` : ""})` : ""}`;
}
function bookM6(s, tx) { // 예전 제자의 연락: 장부에서 가장 오래 가르친 아이
  const row = bkOf(T_(s)).L.filter((x) => x.nm).sort((a, b) => b.m - a.m)[0];
  return row ? tx.replace("예전에 가르친 학생에게서", `${jo(durTxt(row.m), "을", "를")} 가르쳤던 ${row.nm}에게서`) : tx;
}
// ───────── 12-21 재미 손질: 오래 다닌 학생의 줄기(1년 반 슬럼프 → 3년 → 졸업 → 몇 년 뒤 연락). 판의 난수는 쓰지 않는다 ─────────
// 한 번에 한 학생만 따라간다(T.arF = 그 학생 id). 1년 반을 넘긴 학생 가운데 하나가 '내 학생'이 되고, 그 아이가 졸업하거나 떠나면 다음 학생으로(봇 80판에서 학생마다 다 붙이면 판당 70장면이라 줄였다)
// 저장: T.arF(따라가는 학생) · T.arSl(마지막 슬럼프 장면 달) · st.arS(슬럼프 장면을 본 학생) · st.arQ(3년을 채운 달) · T.arG(이번 12월 졸업 장면 후보) · T.arT(마지막 줄기 장면 달) · 장부 줄 row.k(졸업 때 고른 것) · row.ar(따라간 학생) · row.ct(연락 받음) · T.arC(마지막 연락 달) · T.syR(최근 사연)
const ARC_M = { sl: 18, slTo: 21, gap: 2, ctFrom: 24, ctTo: 48, ctGap: 12, newGap: 24 }; /* newGap: 새로 따라갈 학생은 지난 슬럼프 장면에서 2년 뒤부터 */
const arFill = (x, o) => String(x).replace(/\{N이\}/g, jo(o.nm, "이", "가")).replace(/\{N이에요\}/g, jo(o.nm, "이에요", "예요")).replace(/\{N\}/g, o.nm).replace(/\{D\}/g, durTxt(o.m)).replace(/\{SA\}/g, o.subj ? `${o.subj}${o.s0 != null && o.s1 != null ? ` ${o.s0}점 → ${o.s1}점` : ""}` : "");
const arPick = (L, k) => L[Math.abs(k) % L.length];
function arcScene(s) {
  const T = T_(s), A = TD.ARC; if (!A || T.lv < 2) return null;
  const mk = (k, title, x, o, C) => { T.arT = s.t; return { kind: "event", tag: "화상과외", title, onChoose: "tu_arc", ar: { k, id: o.id, row: o.row }, text: arFill(x, o), choices: C.map((c) => ({ t: arFill(c.t, o), eff: { ...(c.eff || {}) }, text: arFill(c.text, o) })) }; };
  const nid = (x) => +String(x?.id || "").replace(/\D/g, "") || 0;
  const g = T.arG; if (g && g.t === s.t) { T.arG = null; const row = (T.bk?.L || []).find((x) => x.id === g.id); if (row) row.ar = 1; return mk("gr", `${g.nm}의 마지막 수업`, arPick(A.gr.x, nid(g) + s.t), g, A.gr.c); }
  if (T.arF && !T.studs.some((x) => x.id === T.arF)) T.arF = null; /* 따라가던 학생이 떠났다 */
  if (s.t - (T.arT ?? -99) < ARC_M.gap) return null;
  const kid = (x) => x.g !== "성인" && x.g !== "재수생", one = (x) => !x.grp && x.nm;
  const q = T.arF && T.studs.find((x) => x.id === T.arF && x.arQ != null && !x.arD);
  if (q) { q.arD = 1; if (!kid(q)) T.arF = null; /* 성인은 3년 장면에서 끝 */ return mk("dj", `${q.nm} · 3년`, arPick(kid(q) ? A.dj.kid : A.dj.adult, nid(q)), { id: q.id, nm: q.nm, m: q.months, subj: q.subj, s0: q.sc0 ?? null, s1: q.sc ?? null }, A.dj.c); }
  const sl = T.arF || s.t - (T.arSl ?? -99) < ARC_M.newGap ? null : T.studs.filter((x) => one(x) && !x.arS && (x.months || 0) >= ARC_M.sl && (x.months || 0) <= ARC_M.slTo).sort((a, b) => a.sat - b.sat)[0];
  if (sl) { sl.arS = 1; T.arF = sl.id; T.arSl = s.t; return mk("sl", `${sl.nm} · ${durTxt(sl.months)}째`, arPick(kid(sl) ? A.sl.kid : A.sl.adult, nid(sl) + s.t), { id: sl.id, nm: sl.nm, m: sl.months }, A.sl.c); }
  if (s.t - (T.arC ?? -99) >= ARC_M.ctGap) {
    const row = (T.bk?.L || []).find((x) => x.ar && x.how === "grad" && x.nm && !x.ct && s.t - x.t >= ARC_M.ctFrom && s.t - x.t <= ARC_M.ctTo);
    if (row) { row.ct = 1; T.arC = s.t; const L = A.ct[row.k] || A.ct.call; return mk("ct", `${row.nm}에게서 온 연락`, arPick(L, nid(row) + s.t), { id: row.id, nm: row.nm, m: row.m, row: 1 }, A.ct.c); }
  }
  return null;
}
function arcChoose(s, i, sc) {
  const T = T_(s), a = sc?.ar; if (!a) return [];
  if (a.k === "ct") return [];
  if (a.k === "gr") { const row = (T.bk?.L || []).find((x) => x.id === a.id); const k = TD.ARC.gr.c[i]?.k || "call"; if (row) row.k = k; return []; } /* 멘탈은 선택지 eff 로 */
  const st = T.studs.find((x) => x.id === a.id); if (!st) return [];
  if (a.k === "sl") { const d = [[6, 0], [4, 2], [-1, 6]][i] || [0, 0]; st.sat = clamp(st.sat + d[0], 0, 100); st.par = clamp(st.par + d[1], 0, 100); return [`${st.nm}: ${d[0] ? `만족 ${d[0] > 0 ? "+" : ""}${d[0]}` : ""}${d[0] && d[1] ? " · " : ""}${d[1] ? `학부모 만족 +${d[1]}` : ""}`]; }
  if (a.k === "dj") { if (i === 1) { st.sat = clamp(st.sat + 3, 0, 100); return [`${st.nm}: 만족 +3`]; } return []; }
  return [];
}
// ⑤ 진급 면담: 중학교·고등학교에 올라가는 학생 가운데 가장 오래 다닌 아이
function promoScene(s) {
  const T = T_(s); if (T.lv < 3) return null;
  const st = T.studs.filter((x) => !x.grp && x.nm && ["초6", "중3"].includes(x.g) && (x.months || 0) >= BK.promoM).sort((a, b) => b.months - a.months)[0]; if (!st) return null;
  const hi = st.g === "중3", sch = hi ? "고등학교" : "중학교", g1 = hi ? "고1" : "중1", m = st.months, y = Math.floor(m / 12), dur = y >= 1 ? `${y}년${m % 12 >= 6 ? " 반" : ""}` : `${m}달`, nm = st.nm;
  s._tuPm = { id: st.id, hi: hi ? 1 : 0 }; T.seen.bkpm = (T.seen.bkpm || 0) + 1;
  return { kind: "event", tag: "화상과외", title: `${sch}에 올라가는 ${nm}`, onChoose: "tu_promo", pm: { id: st.id, hi: hi ? 1 : 0 }, /* 12-20 미니게임 tutoring5 가 읽는다 */
    text: `2월 마지막 주, ${nm} 어머니에게서 전화가 왔다. "선생님, ${sch} 가면 다들 큰 학원으로 옮긴다던데요. ${jo(nm, "은", "는")} ${jo(dur, "을", "를")} 선생님하고만 했잖아요. 이제 바꿔 줘야 하나 싶어서요." 화면 구석에서 ${jo(nm, "이", "가")} 듣고 있다.`,
    choices: [{ t: `${g1} 첫 학기 수업안을 새로 짜서 보여 준다 (다음 달 행동력 −1)`, eff: {}, text: "한 장짜리 계획표를 보냈다. 30분 뒤 답장이 왔다. \"1학기까지는 그대로 갈게요.\"" },
      { t: "수업료를 한 해 동안 올리지 않겠다고 한다", eff: {}, text: "\"그럼 한 해만 더 볼게요.\" 값은 묶였고 저녁 8시 타임은 지켰다." },
      { t: "학원 상담에 같이 가 준다 (학생이 떠남 · 소개 문의 +1)", eff: {}, text: `상담실에서 ${dur} 치 노트를 원장에게 넘겼다. 나오는 길에 어머니가 말했다. "동생은 선생님께 맡길게요."` }] };
}
function promoChoose(s, i, sc) {
  const T = T_(s), o = s._tuPm; s._tuPm = null; const st = T.studs.find((x) => x.id === o?.id); if (!st) return [];
  if (i === 0) { s.apNext = (s.apNext || 0) - 1; const L = [`${st.nm}: 그대로 다닌다`, "다음 달 행동력 −1"]; promoMg(s, sc, st, L); return L; }
  if (i === 1) { st.fzF = st.fee ?? feeOf(s, st); st.fz = s.t + BK.frz; return [`${st.nm}: 그대로 다닌다`, `수업료를 ${BK.frz}달 동안 월 ${won(st.fzF)}에 묶음`]; }
  const nm = st.nm; lose(s, st, null, null, o.hi ? "promoH" : "promoM"); newLeadDet(s, "ref"); return [`${nm}: 학원으로 옮김 · 장부에 한 줄`, "소개 문의 +1"];
}
// 화면용: 제자 장부 칸
export function bookInfo(s) {
  const T = T_(s), B = bkOf(T), now = T.studs.filter((x) => !x.grp && x.dj && x.nm);
  return { on: BOOK, n: B.n, full: BK.full, pct: Math.round(100 * Math.min(1, B.n / BK.full)), lv5: T.lv >= 5, k: D.tuK(T), rows: B.L.slice().reverse(), out: B.L.length, now: now.map((x) => x.nm), yrs: durTxt(BK.m) };
}
// 예전 저장: 학생·문의에 이름을 붙이고 장부는 빈 채로 시작한다
function migrateBook(T) {
  const first = !T.bk, B = bkOf(T), U = new Set([...T.studs, ...T.leads].map((x) => x.nm).filter(Boolean)); let k = 0;
  for (const x of [...T.studs, ...T.leads]) {
    if (x.grp) continue;
    if (!x.nm) { const d = detR((+String(x.id).replace(/\D/g, "") || 0) * 7919 + (x.joinT ?? x.t ?? 0) * 131 + (k++)), pool = TD.NAMES.filter((n) => !U.has(n)); x.nm = d.pick(pool.length ? pool : TD.NAMES); U.add(x.nm); }
    if (x.sat != null) { if (x.sc0 == null && x.g !== "성인") x.sc0 = x.sc; if (!x.g0) x.g0 = x.g; if (first && !x.dj && (x.months || 0) >= BK.m) { x.dj = 1; B.n++; } } /* 이미 3년 넘게 다니는 학생은 조용히 제자로 센다 */
  }
}
// 시험 화면(#auto18-tutoring)용: 장부에 줄이 있는 모습
function demoBook(s) {
  const T = T_(s), B = bkOf(T); if (B.L.length) return;
  B.L.push({ id: "D1", nm: "예준", g0: "중2", g: "중3", subj: "수학", m: 16, s0: 64, s1: 79, sv: 1, how: "move", t: s.t - 30, dj: 0 }, { id: "D2", nm: "서연", g0: "중1", g: "고1", subj: "영어", m: 37, s0: 71, s1: 88, sv: 2, how: "promoH", t: s.t - 14, dj: 1 }, { id: "D3", nm: "태윤", g0: "중2", g: "고3", subj: "수학", m: 62, s0: 58, s1: 93, sv: 4, how: "grad", t: s.t - 3, dj: 1, ip: "big" });
  B.n = Math.max(B.n, 2); const st = T.studs.find((x) => !x.grp); if (st && !st.dj) { st.months = Math.max(st.months, 38); st.dj = 1; B.n++; }
}

// ───────── 12-20 3회차 특전 '지난 장부'(engine/r34.js 가 부른다. 스위치 D.R34_ON · 제자 장부 BOOK 이 켜져 있을 때만) ─────────
// ledRec: 판 끝에 다음 인생으로 넘길 제자(장부 줄 + 지금 다니는 학생, 제자 먼저 · 오래 다닌 순, 많아야 5명). ledBack: 그 사람이 첫해에 문의로 찾아온다(맨 앞 줄 · 시범수업 전환 +RD.r34.back.trial)
export function ledRec(s) {
  const T = s?.[K]; if (!BOOK || !T) return null; const B = bkOf(T);
  const L = [...B.L, ...T.studs.filter((x) => !x.grp && x.nm).map((x) => ({ nm: x.nm, g0: x.g0 || x.g, subj: x.subj, m: x.months || 0, dj: x.dj ? 1 : 0 }))].filter((x) => x.nm && (x.m || 0) >= 3);
  const out = [], seen = new Set(); for (const x of L.sort((a, b) => (b.dj || 0) - (a.dj || 0) || (b.m || 0) - (a.m || 0))) { if (seen.has(x.nm)) continue; seen.add(x.nm); out.push({ nm: x.nm, g: x.g0 || x.g || "중2", subj: x.subj || "수학", m: x.m || 0, ...(x.dj ? { dj: 1 } : {}) }); if (out.length >= 5) break; }
  return out.length ? out : null;
}
export const ledReady = (s) => BOOK && !!s?.[K] && Array.isArray(s[K].leads);
export function ledBack(s, p) {
  const T = T_(s); if (!ledReady(s) || !p?.nm) return null;
  const g = GRADES.includes(p.g) || p.g === "성인" || p.g === "재수생" ? p.g : "중2", L = { id: "L" + (++T.seq), t: s.t, g, subj: p.subj || "수학", reg: ["gg", "city", "seoul"][T.seq % 3], wk: 1, how: "ref", mood: "느긋", rb: 1 };
  nameLead(s, L); L.nm = p.nm; T.leads.unshift(L); if (T.leads.length > 5) T.leads.pop();
  return `화상과외: 낯익은 이름이 문의에 떴다. ${p.nm}(${L.g} ${L.subj}). 지난 인생에서 ${durTxt(p.m || 0)} 가르친 아이다. 이번에도 어머니가 먼저 연락해 왔다`;
}
// ───────── 엔진 ─────────
export default {
  key: K, prefix: "tu_", hubName: "화상과외", ledRec, ledBack, /* 12-20 3회차 특전 지난 장부 */
  init: (s) => ({ ...(D.TU_STAGE_ON ? { sg: { sn: 1, nw: {}, op: {} } } : {}), v: 1, lv: 1, lvT: 0, studs: [], leads: [], seq: 0, open: 4, ap: 0, mgb: 1, prof: 20, conv: 0, stars: 4.3, reviews: 0, wins: 0, trials: 0, lost: 0, ups: 0, refN: 0,
    msgs: 0, prep: 0, cut: 0.2, expo: 1, buzz: 0, ad: false, agent: false, ai: false, autoRep: false, series: false, mid: false, adult: false, exam: false, wait: false, feeUp: false,
    rec: 0, mats: 0, matT: [], gtot: 0, bst: null, grads: [], ipUp: -1, ipDown: -1, lic: 0, licT: -99, classes: 0, rep: 0, repT: -99, taxed: 0, yr: 0, hist: [], last: null, seen: {}, evT: -99, mon: 0, streak: 0, low: 0, everMax: 0, far: 0, gm: [], started: false, rest: 0,
    fit: 100, evN: 0, evNext: null, evWarn: false, evPrep: 0, studyN: 0, // 11-26 평가 개편(TU_CH)
    ...(D.TU2_ON && ((typeof process !== "undefined" && +process.env?.UNDBASE) || s?.ng?.und?.[K]) ? { undBase: (typeof process !== "undefined" && +process.env?.UNDBASE) || s.ng.und[K] } : {}) }), // 11-27 전생에서 가져온 업의 이해도(봇 시험: UNDBASE). 새 게임은 init 뒤에 s.ng 가 붙으므로 값이 없으면 비워 두고 읽을 때 s.ng.und.tutoring 을 본다

  actions: {
    tu_class: { n: "화상 수업", ap: 1, hp: 4, desc: "이번 달 수업을 한다. 빠지면 펑크 · 학생 만족·성적 ↑" },
    tu_find: { n: "과외온 학생 모집", ap: 1, hp: 2, desc: "학부모에게 제안 메시지 40통(캐시 3만) · 시범수업 문의를 노린다" },
    tu_trial: { n: "시범수업", ap: 1, hp: 3, desc: "문의 온 학생과 1회 시범수업 · 말빨이 전환을 가른다" },
    tu_report: { n: "학부모 리포트", ap: 1, hp: 2, desc: "잘한 것·약한 단원·다음 달 계획 문자 · 학부모 만족·후기 ↑", stat: { write: 0.4 } },
    tu_make: { n: "자료·숏폼 만들기", ap: 1, hp: 4, desc: "출제경향 숏폼(문의 ↑) · 4단계부터 자료집 제작", stat: { write: 0.3 } },
    tu_study: { n: "새 평가 연구", ap: 1, hp: 2, desc: D.TU2_ON ? "바뀐 평가 방식을 공부해 수업 노트를 다시 맞추고 새 평가용 카드를 익힌다 · 수업 적합도 +" : `바뀐 평가 방식을 공부해 수업을 고친다 · 수업 적합도 +${TU_CH.study[0]}~${TU_CH.study[1]}` },
    ...(D.TU2_ON ? { tu_chan: { n: "모집 채널 다지기", ap: 1, hp: 2, desc: "학부모 설명회 · 맘카페 평판 · 자료집·영상 채널 · 학원 제휴 가운데 하나를 다진다 · 문의 ↑ · 방치하면 식는다", stat: { mkt: 0.3 } } } : {}), // 11-28 모집 채널
    ...(D.TU2_ON ? { tu_learn: { n: "교수법 연수", ap: 1, hp: 3, desc: "새 교수법 카드를 익힌다(수업 가방) · 카드마다 1~3번", stat: { career: 0.3 } } } : {}), // 11-27 수업안
  },
  mg: { tu_class: "career" }, // 건너뛰기 결과는 커리어(교과 지식) 기준. 미니게임 tutoring1~3: 졸지 마 학생아 · 풀이 순서 판서 · 학부모 상담 전화
  money: { inc: ["화상과외 수업료", "화상과외 자료 판매"], exp: ["화상과외 비용"] },
  spots: { home: ["tu_class"], studyst: ["tu_make"] },

  can(s, id, arg) {
    const T = T_(s);
    if (id === "tu_class") return used(s) ? null : "아직 수업할 학생이 없어요";
    if (id === "tu_trial") {
      const L = T.leads.find((x) => x.id === arg) || T.leads[0];
      if (!L) return "시범수업 문의가 없어요(학생 모집부터)";
      if (usedAll(s) + L.wk > T.open) return `시간표가 꽉 찼어요(주 ${T.open}타임). 타임을 늘리세요`;
      return null;
    }
    if (id === "tu_report") return T.studs.length ? null : "리포트를 보낼 학부모가 없어요";
    if (id === "tu_find" && T.leads.length >= 5) return "문의가 5건 쌓였어요. 시범수업부터";
    if (id === "tu_chan") { const c = CH.list.find((x) => x.id === arg) || CH.list.find((x) => !chanWhy(s, x)); if (!c) return `모집 채널은 ${CH.from}단계부터 하나씩 열려요`; const w = chanWhy(s, c); if (w) return `${c.n}: ${w}`; return (chOf(s)[c.id] || 0) >= 95 ? `${c.n}: 지금은 충분히 다졌어요` : null; }
    if (id === "tu_learn") { const L = learnable(s); if (!L.length) return "지금 익힐 수 있는 교수법은 다 익혔어요"; if (arg && !L.some((c) => c.id === arg)) return "익힐 수 없는 카드예요"; return null; }
    if (id === "tu_study" && fitOf(s) >= 100) {
      if (!T.evWarn) return "지금 평가 방식엔 수업이 잘 맞아요";
      if ((T.evPrep || 0) >= TU_CH.prepMax) return "미리 할 수 있는 준비는 다 했어요";
    }
    return null;
  },

  act(s, r, id, arg, boost = 1) {
    const T = T_(s), pi = SYN.pi(s); const out = [];
    if (id === "tu_class") {
      const n = needAp(s); T.ap = Math.round((T.ap + boost) * 10) / 10; T.mgb = Math.max(T.mgb, boost); T.classes++;
      for (const st of T.studs) st.sat = clamp(st.sat + 6 * boost * mod(s, "tuSat", 1), 0, 100);
      gainStat(s, "talk", 0.3);
      out.push(`이번 달 수업 ${T.ap}/${n}`, boost >= 1.15 ? "학생 집중도 최고: 만족·성적 +" : "학생 만족 +");
      lvCheck(s, out);
      return { lines: out, msg: r.pick(["\"카메라 켜 주세요~\" 오늘도 첫마디는 이거다.", employed(s) ? "퇴근하자마자 노트북을 열었다. 넥타이는 화면 밖에." : "저녁을 먹자마자 노트북을 열었다. 밥그릇은 화면 밖에.", "판서 펜이 미끄러졌다. 학생이 \"선생님 글씨 귀여워요\" 했다.", T.studs.some((x) => x.reg === "isl") ? "섬마을 학생 화면이 끊겼다. \"선생님, 여기 배가 지나가서요.\"" : "학생 화면이 끊겼다. \"선생님, 와이파이가 또 이래요.\"", T.studs.some((x) => x.grp) ? "8시 정각. 화면 속 네 개의 얼굴이 동시에 \"안녕하세요\"." : "8시 정각. 화면 속 얼굴이 손을 흔들며 \"안녕하세요\"."]) };
    }
    if (id === "tu_find") {
      const c = Math.round(3 * pi); s.cash -= c; addMoney(s, "exp", "화상과외 비용", c); T.msgs++;
      const p = clamp(0.2 + T.prof / 250 + (T.lv - 1) * 0.05 + (s.st.mkt || 0) / 400, 0.15, 0.7) * SEASON[s.cal - 1] * T.expo * SJ.ramp(s, "tutoring") * SJ.skillRamp(s, "tutoring") * (TU2 ? inqF(xNow(s)) : 1); // v4.25b 배우는 기간
      gainStat(s, "mkt", 0.3);
      if (r.chance(p)) { const L = newLead(s, r, "app"); return { lines: [`과외온 캐시 −${won(c)}`, `시범수업 문의: ${leadLabel(L)}(${regionS(L.reg)})`], msg: r.pick(["답장 알림! \"혹시 화상으로도 꼼꼼히 봐 주시나요?\"", `${regionS(L.reg)}에서 연락이 왔다. 화상이라 거리는 상관없다.`]) }; }
      return { lines: [`과외온 캐시 −${won(c)}`, "답장 없음"], msg: r.pick(["읽음 표시만 40개. 답장은 0.", "\"이미 선생님 구했어요.\" 그나마 답장이 온 게 이거다.", "소개글을 다시 봤다. 내가 학부모라도 안 고를 것 같다."]) };
    }
    if (id === "tu_trial") {
      const L = T.leads.find((x) => x.id === arg) || T.leads[0], first = firstTrial(s); T.trials++;
      const p = trialP(s, L) * (0.55 + 0.45 * SJ.ramp(s, "tutoring")); gainStat(s, "talk", 0.5); // 후기 없는 초반엔 시범수업 전환도 낮다
      if (r.chance(p) || first) { // 12-01 대표 결정: 첫 시범수업 한 번은 꼭 성공(난수는 예전처럼 한 번 쓴다)
        const st = enroll(s, r, L);
        out.push(`정규 학생 등록: ${studLabel(st)}`, `월 수업료 ${won(st.fee)}${st.how === "app" ? ` (과외온 수수료 ${Math.round(T.cut * 100)}%)` : ""}`);
        lvCheck(s, out);
        return { lines: out, msg: ["isl", "ovs"].includes(st.reg) ? `${regionS(st.reg)} 학생이다. "동네에 과외 선생님이 없어서요." 화상이라 가능한 인연.` : r.pick(["\"다음 주부터 정기로 할게요!\" 노트북 앞에서 혼자 박수를 쳤다.", "학생이 마지막에 \"오늘 처음으로 이해됐어요\" 했다. 그걸로 결정됐다."]) };
      }
      T.leads = T.leads.filter((x) => x.id !== L.id); T.conv = Math.max(0, T.conv - 0.05);
      return { lines: [`시범수업 불발(성공 확률 ${Math.round(p * 100)}%)`, "말빨 +"], msg: r.pick(["\"생각해 보고 연락드릴게요.\" 연락은 오지 않았다.", "학원이랑 고민하신단다. 30분 뒤에 전화할 걸 그랬다.", "\"선생님 좋은데 아이가 대면을 원해서요.\""]) };
    }
    if (id === "tu_report") {
      const again = T.repT === s.t, g = (again ? 4 : 12) * (1 + mod(s, "tuPar", 0) / 40); T.repT = s.t;
      for (const st of T.studs) st.par = clamp(st.par + g, 0, 100);
      let rv = 0; for (const st of T.studs) if (st.par >= 70 && r.chance(again ? 0.05 : 0.18)) rv++;
      T.reviews += rv; T.stars = clamp(T.stars + rv * 0.03, 2.5, 5);
      out.push(`학부모 만족 +${Math.round(g)}`); if (rv) out.push(`학부모 후기 +${rv}`);
      lvCheck(s, out);
      return { lines: out, msg: r.pick(["\"이번 달 잘한 것: 숙제 100%. 약한 단원: 도형. 다음 달: 기출 3회.\" 전송.", "답장에 하트가 세 개. 학부모는 숫자보다 '관심'을 산다.", "보내고 보니 밤 11시 반. 예약 전송을 배워야겠다."]) };
    }
    if (id === "tu_study") {
      T.studyN = (T.studyN || 0) + 1;
      if (fitOf(s) >= 100) { // 예고가 뜬 뒤 미리 연구: 개편 충격을 줄인다
        T.evPrep = (T.evPrep || 0) + 1;
        return { lines: [`다가올 개편 미리 준비 ${T.evPrep}/${TU_CH.prepMax}`, `개편 때 ${FITN} +${TU_CH.prep}${TU2 ? "%p" : ""}`, ...(BOOK && D.TU_REAL_ON && shakeM(T.evPrep) < shakeM(T.evPrep - 1) ? [`개편 뒤 흔들리는 달 ${shakeM(T.evPrep - 1)} → ${shakeM(T.evPrep)}달`] : [])], msg: r.pick(["교육청 설명회 자료를 내려받았다. 87쪽. 확정된 것은 날짜뿐이다.", "시범 운영 학교의 후기를 찾아 읽었다. 선생님들도 헤매고 있었다."]) };
      }
      if (TU2) { // 11-27 노트를 새 평가에 다시 맞춘다
        const g2 = r.int(TU_CH.study[0], TU_CH.study[1]), b2 = Math.round(fitOf(s)), k = refit(s, Math.max(1, Math.round(allNotes(X2(s)) * g2 / 100)));
        const nc = learnable(s).find((c) => c.ev), X = X2(s), ln = []; // 새 평가용 카드도 같이 익힌다
        if (nc) { X.lp[nc.id] = (X.lp[nc.id] || 0) + 1; if (X.lp[nc.id] >= (nc.lp || 1)) { X.cards.push(nc.id); delete X.lp[nc.id]; ln.push(`새 평가용 카드 ${jo(`'${nc.n}'`, "을", "를")} 익혔다`); } else ln.push(`새 평가용 카드 '${nc.n}' ${X.lp[nc.id]}/${nc.lp || 1}`); }
        return { lines: [`수업 노트 ${k}장을 새 평가에 다시 맞췄다`, `수업 적합도 ${b2}% → ${T.fit}%`, ...ln, T.fit >= 100 ? "노트를 다 맞췄다" : "아직 안 맞는 노트가 남았다"], msg: r.pick(["새 채점 기준표를 옆에 펴 놓고 노트를 한 장씩 고쳤다. 작년 풀이 절반에 줄을 그었다.", "바뀐 방식으로 모의 평가를 직접 풀어 봤다. 노트의 '이렇게 풀면 된다'가 이제는 틀린 말이었다.", "노트 맨 위에 날짜를 새로 적었다. 지난번 날짜가 아직 마르지도 않았다."]) };
      }
      const g = r.int(TU_CH.study[0], TU_CH.study[1]), b = Math.round(fitOf(s)); T.fit = clamp(fitOf(s) + g, 0, 100);
      return { lines: [`수업 적합도 ${b} → ${Math.round(T.fit)}`, T.fit >= 100 ? "새 평가에 수업을 다 맞췄다" : "아직 덜 맞는다"], msg: r.pick(["새 채점 기준표를 세 번 읽었다. 작년 프린트 절반을 지웠다.", "바뀐 방식으로 모의 평가를 직접 풀어 봤다. 나도 시간이 모자랐다.", "다른 선생님들이 올린 후기를 모았다. 다들 같은 데서 막혀 있다.", "수업 계획표를 처음부터 다시 짰다. 지난번에 다시 짠 지 얼마 안 됐다."]) };
    }
    if (id === "tu_chan") { // 11-28 모집 채널 다지기
      const c = CH.list.find((x) => x.id === arg) || CH.list.find((x) => !chanWhy(s, x)); if (!c) return null; const C = chOf(s), was = (C[c.id] || 0) >= CH.live;
      C[c.id] = Math.min(100, (C[c.id] || 0) + CH.up);
      return { lines: [`${c.n} ${Math.round(C[c.id])}/100${!was && C[c.id] >= CH.live ? " · 채널이 살아났다" : ""}`, "문의 ↑ · 달마다 조금씩 식는다"], msg: c.id === "fair" ? "평일 밤 아홉 시 온라인 설명회. 접속 열일곱 명. 질문은 전부 '우리 애는요'로 시작했다." : c.id === "cafe" ? "카페에 올라온 질문 글에 길게 답을 달았다. 광고 냄새가 나면 바로 신고당한다. 이름은 끝까지 안 적었다." : c.id === "tube" ? "자료집 맨 뒷장에 영상 주소를 넣었다. 영상 끝에는 자료집 이야기를 넣었다. 서로를 먹여 살린다." : "학원 원장과 커피를 마셨다. \"저희 반에 안 맞는 애들이 있어요. 선생님께 보낼게요.\" 수수료 이야기는 다음에 하기로 했다." };
    }
    if (id === "tu_learn") { // 11-27 교수법 연수: 익히는 카드
      const X = X2(s), L = learnable(s), c = L.find((x) => x.id === arg) || L[0]; if (!c) return null;
      X.lp[c.id] = (X.lp[c.id] || 0) + 1;
      if (X.lp[c.id] >= (c.lp || 1)) { X.cards.push(c.id); delete X.lp[c.id]; return { lines: [`교수법 ${jo(`'${c.n}'`, "을", "를")} 익혔다`, `수업 가방 ${X.cards.length}장`], msg: r.pick(["주말 연수 영상 여섯 시간. 마지막 과제는 내 수업을 찍어서 내는 것이었다.", "선배 선생님의 수업 녹화본을 세 번 돌려 봤다. 말을 줄이고 기다리는 시간이 길었다.", "배운 것을 다음 수업에 바로 써 봤다. 어색했지만 학생은 눈치채지 못했다."]) }; }
      return { lines: [`교수법 '${c.n}' 연수 ${X.lp[c.id]}/${c.lp || 1}`], msg: r.pick([(employed(s) ? "연수 자료를 출퇴근 지하철에서" : "연수 자료를 지하철에서") + " 읽었다. 반쯤은 이미 아는 얘기, 반쯤은 뜨끔한 얘기.", "이론은 알겠다. 내 학생 얼굴을 떠올리면 누구에게 쓸지가 어렵다."]) };
    }
    if (id === "tu_make") {
      T.buzz = clamp(T.buzz + 12 * (SYN.on(s, "tu_insta") ? 1.3 : 1), 0, 60);
      out.push("영상·자료 입소문 +");
      if (T.lv >= 4) {
        const g = Math.round(22 * (1 + (s.st.write || 0) / 120));
        T.rec += g; out.push(`자료집 제작 ${Math.min(100, T.rec)}%`);
        if (T.rec >= 100 && TU2 && matWhy(s)) { T.rec = 100; out.push(`자료집은 수업 노트를 묶은 것: ${matWhy(s)}`); } // 11-27 자료집은 노트를 묶은 것
        else if (T.rec >= 100) { T.rec = 0; T.mats++; T.matT.push(s.t); out.push(`자료집 ${T.mats}호 출시! 재능마켓에서 판매`); log(s, `화상과외 자료집 ${T.mats}호 출시`, "work"); lvCheck(s, out); return { lines: out, msg: "개념 정리 PDF와 녹화 보강 영상 묶음. 표지는 내가 만들었다. 촌스럽지만 정이 간다." }; }
      }
      return { lines: out, msg: r.pick(["\"중2 기말 함수 단원 3분 정리\" 숏폼을 올렸다.", "학교별 기출 경향을 표로 정리했다. 이게 진짜 무기다.", "조회수 412. 댓글 하나: \"선생님 과외 하세요?\""]) };
    }
    return null;
  },

  monthStart(s) { const T = T_(s); for (const st of T.studs) st.pause = false; },

  month(s, r, notes, scenes) {
    const T = T_(s), pi = SYN.pi(s), cal = s.cal;
    T.mon++;
    if (TU2) noticeMonth(s, r, notes); // 11-27 인상 통보의 답
    const pxV = TU2 ? market(s).trend * (1 + pricePower(s).all) : 0;
    // 1) 방학: 한 달 쉬는 학생
    if (isVac(cal)) for (const st of T.studs) if (!st.grp && st.g !== "성인" && r.chance(0.1)) { st.pause = true; notes.push(BOOK && st.nm ? `화상과외: ${st.nm} 어머니 "방학이라 한 달 쉴게요"` : `화상과외: ${studLabel(st)} "방학이라 한 달 쉴게요"`); }
    // 2) 수업 품질: 이번 달 수업 행동을 다 했는가
    const n = needAp(s), u = used(s);
    let q = n ? clamp(T.ap / n, 0, 1) : 1;
    if (T.rest) { q *= 0.7; T.rest = 0; }
    // 야근과 수업 겹침: 마감 주간이면 한 타임 펑크
    if (employed(s) && s.co.crunchM && u >= 2) { const st = r.pick(T.studs.filter((x) => !x.pause)); if (st) { st.par = clamp(st.par - 12, 0, 100); notes.push(`화상과외: 회사 마감 주간이라 ${studNm(st)} 수업 펑크(학부모 만족 −12)`); } }
    const talk = s.st.talk || 0, mgb = T.mgb || 1, gap = fitGap(s), pop = popF(s);
    // 3) 학생마다 정산
    let rev = 0, cutAmt = 0, grpRev = 0;
    for (const st of [...T.studs]) {
      st.months++;
      if (BOOK && !st.grp && st.nm && !st.dj && st.months >= BK.m) bookUp(s, st, notes); /* 12-19 3년을 채운 달: 제자 */
      if (st.pause) continue;
      if (TU2 && st.hr == null) st.hr = pxS(s).hr;
      const PE = TU2 ? pxExpect(s, st, pxV) : null; // 11-27 비싸게 받을수록 기대가 크다
      const fee = feeOf(s, st); st.fee = fee; const kid = st.g !== "성인"; // 11-26 평가 개편 벌점은 시험을 보는 학생에게만
      const P2 = TU2 && st.pl && kid && !st.grp ? planMonth(s, r, st, notes, scenes) : null; // 11-27 수업안 학생: 맞음 점수가 적합도 벌점 자리를 대신한다
      const got = Math.round(fee * (0.5 + 0.5 * q) * (P2 ? P2.pay : 1) * 10) / 10; // 못 한 수업은 환불·보강 미룸
      rev += got; if (st.how === "app") cutAmt += got * T.cut; if (st.grp) grpRev += got;
      // 학생 만족(수업 품질) · 학부모 만족(성적·소통)
      const satT = 35 + 45 * q + (mgb - 1) * 40 - (st.grp ? 10 : 0) + T.prep / 2;
      st.sat = clamp(st.sat + (satT - st.sat) * 0.4, 0, 100);
      if (P2) st.sat = clamp(st.sat + P2.sat, 0, 100);
      const parT = 25 + 40 * q + (st.sat - 50) * 0.25 + (T.autoRep ? 6 : 0) + (st.how === "ref" ? 4 : 0) + mod(s, "tuPar", 0) + (s.me?.traits?.includes("companyman") ? 4 : 0) + (P2 ? P2.par : kid ? -TU_CH.par * gap : 0) + (PE ? PE.par : 0);
      st.par = clamp(st.par + (parT - st.par) * 0.25, 0, 100);
      // 성적 진도
      st.pg += q * (0.8 + T.prep / 100 + talk / 200) * (st.grp ? 0.85 : 1) * (0.9 + 0.1 * mgb) * (P2 ? P2.pg : kid ? fitMul(s, TU_CH.pg) : 1); st.pm++;
      // 이탈: 학부모 만족이 낮을수록
      let churn = 0.015 + Math.max(0, 60 - st.par) / 120 + (1 - q) * 0.12 + (isVac(cal) ? 0.025 : 0) + (T.feeUp && T.feeUpT === s.t ? 0.06 : 0) + (P2 ? P2.churn : kid ? TU_CH.churn * gap : 0) + (PE ? PE.churn : 0);
      if (P2) churn = Math.max(0.004, churn * P2.churnMul);
      if (slumpOn(s)) churn += RL.slump.churn; // 12-16 흔들리는 때
      if (BOOK && !st.grp) churn = bookChurn(st, churn); /* 12-19 주 2회 · 해외 · 들어주는 요구 */
      if (D.TU_REAL_ON && !st.grp && kid && st.months >= 3 && (st.dm?.length || 0) < RL.dem.max && r.chance(RL.dem.p * (st.par < 60 ? 1.4 : 1))) { const d = r.pick(DEM.filter((x) => !(st.dm || []).includes(x))); (st.dm ||= []).push(d); notes.push(BOOK && st.nm ? `화상과외: ${st.nm} 어머니 "${d}" (요구 ${st.dm.length}개째)` : `화상과외: ${studLabel(st)} 학부모 "${d}"`); }
      if (s.me?.traits?.includes("lecturer")) churn *= 0.75; // 명강사: 재등록 +
      if (st.months >= 2 && r.chance(churn)) { const why0 = P2?.why ? P2.why : st.par < 50 ? "학부모가 그만두기로 했다(만족 낮음)" : r.pick(["학원으로 옮긴다고 한다", "이사·전학으로 그만둔다"]); lose(s, st, why0, notes, P2?.why ? (P2.why.includes("거부") ? "shut" : "hate") : st.par < 50 ? "par" : why0.includes("학원") ? "hagwon" : "move"); continue; }
      // 후기·소개
      if (st.par >= 70 && r.chance(T.autoRep ? 0.1 : 0.06)) { T.reviews++; T.stars = clamp(T.stars + 0.01, 2.5, 5); }
      if (T.lv >= 3 && st.par >= 75 && r.chance(0.05 * (slumpOn(s) ? RL.slump.ref : 1) * (st.grp ? 1.5 : 1) * mod(s, "tuRefer", 1) * ((T.ipDown || -1) > s.t ? TU_F30.ipsi.downRef : 1) * (kid ? fitMul(s, TU_CH.ref) : 1) * (P2 ? P2.ref : 1))) { newLead(s, r, "ref"); notes.push(BOOK && st.nm ? `화상과외: ${st.nm}${st.g === "성인" ? " 님이 직장 동료를" : " 어머니가 친구 엄마를"} 소개해 줬다` : `화상과외: ${studLabel(st)} 학부모가 친구 엄마를 소개해 줬다`); }
    }
    // 4) 시험 결과
    const ex = examOf(cal);
    if (ex) {
      let best = null, drop = null, nUp = 0, nDn = 0; const evd = new Set();
      const bst = T.bst && T.bst.cal === cal ? TU_F30.boost[T.bst.k] : null; T.bst = null; // f30 시험 전 보강
      for (const st of T.studs) {
        if (st.g === "성인" || !st.pm) continue;
        const avg = st.pg / st.pm + (bst ? bst.pg : 0); st.pg = 0; st.pm = 0;
        const d = clamp(Math.round((avg - 0.95) * 14 + r.normal() * (TU2 && st.pl?.plan && !st.grp ? examSd(st) : 4)), -15, 15), from = st.sc;
        st.sc = clamp(st.sc + d, 30, 100); st.last = d;
        if (TU2) pxExam(s, r, st, d, notes, pxV);
        if (TU2 && st.pl && !st.grp) planExam(s, r, st, d, notes); // 11-27 노트 · 막힌 곳 풀림
        else if (TU2 && d >= 7) addUnd(s, B2.und.upLight);
        evd.add(st); if (d >= TU_F30.judge.refD) nUp++; if (d <= TU_F30.judge.leaveD) nDn++;
        if (d >= 7) { T.ups++; st.par = clamp(st.par + 15, 0, 100); if (r.chance(0.4)) T.reviews++; if (!best || d > best.d) best = { st, d }; if (T.lv >= 3 && r.chance(0.35 * fitMul(s, TU_CH.ref))) newLead(s, r, "ref"); }
        else if (d <= -7) { st.par = clamp(st.par - 15, 0, 100); if (!drop || d < drop.d) drop = { st, d, from }; }
      }
      if (best && best.d >= 7) notes.push(`화상과외 ${ex}: ${studNm(best.st)} ${best.d > 0 ? "+" : ""}${best.d}점! 학부모 단톡에 캡처가 돌았다`);
      if (drop && scenes.length < 3) scenes.push(dropScene(s, drop.st, drop.from, drop.from + drop.d));
      // f30 성적표 심판의 날: 떨어진 학생은 학원으로, 오른 학생은 소개를 데려온다(3단계 전에도)
      const J = TU_F30.judge; let gone = 0, refs = 0; const goneNm = [];
      for (const st of [...T.studs]) {
        if (!evd.has(st) || st === drop?.st) continue;
        if (st.last <= J.leaveD && r.chance(J.leaveP)) { lose(s, st, null, null, "drop"); gone++; if (BOOK && st.nm) goneNm.push(st.nm); }
        else if (st.last >= J.refD && T.lv < 3 && r.chance(J.refP)) { newLead(s, r, "ref"); refs++; }
      }
      if (nDn >= 2 && nDn >= nUp) slump(s, RL.slump.exam, `${ex}에서 떨어진 학생이 더 많았다`, notes);
      if (nUp + nDn) notes.push(`화상과외 성적표 심판의 날: 오름 ${nUp} · 내림 ${nDn}${gone ? (goneNm.length === gone ? ` · 학원으로 ${goneNm.join("·")}` : ` · 학원으로 ${gone}명`) : ""}${refs ? ` · 소개 ${refs}건` : ""}${bst ? " (보강 효과)" : ""}`);
    }
    // 5) 학년 올라가기(3월) · 고3 졸업(12월 수능 뒤)
    if (TU2 && cal === 12) for (const st of T.studs) if (st.g === "고3" && !st.grp && st.pl?.plan && st.months >= 30) { const X = X2(s); X.grad3 = (X.grad3 || 0) + 1; if (!T.seen.tu2grad && scenes.length < 3) { T.seen.tu2grad = 1; scenes.push(gradScene(st)); } } // 11-27 3년 맡은 학생의 졸업
    if (cal === 12) for (const st of [...T.studs]) if (st.g === "고3" && !st.grp) { (T.grads = T.grads || []).push({ sc: st.sc, par: st.par, ...(BOOK && st.nm ? { id: st.id, nm: st.nm } : {}) }); if (BOOK && st.nm) { lose(s, st, null, null, "grad"); notes.push(gradNote(s, st)); if (T.arF === st.id) { T.arG = { t: s.t, id: st.id, nm: st.nm, m: st.months, subj: st.subj, s0: st.sc0 ?? null, s1: st.sc ?? null }; T.arF = null; } /* 12-21 따라가던 학생의 졸업 장면 */ } else lose(s, st, st.par >= 70 ? "수능 끝! 졸업. \"동생도 부탁드려요\"" : "수능이 끝나 졸업했다", notes); T.lost--; if (st.par >= 70 && T.lv >= 2) newLead(s, r, "ref"); }
    if (cal === 3) for (const st of T.studs) if (!st.grp) { const i = GRADES.indexOf(st.g); if (i >= 0 && i < GRADES.length - 1) st.g = GRADES[i + 1]; }
    if (TU2 && cal === 3) for (const st of T.studs) if (st.pl && !st.grp && ["중1", "고1"].includes(st.g) && st.months > 1) schoolUp(s, r, st, notes); // 11-27 학교급이 바뀌면 새 막힌 곳이 생긴다
    // 6) 그룹반 채우기(4단계): 빈자리는 소개·문의로 차오른다
    for (const st of T.studs) if (st.grp) { if (st.ta && !T.agent) delete st.ta; if (st.size >= 3 && r.chance(0.08)) st.size--; if (st.size < (st.day ? TD.TU2_BAL.fullX.day.size : 4) && r.chance(0.35 * SEASON[cal - 1] * pop)) { st.size++; T.gtot++; } }
    // 7) 자료집 판매(포화 곡선: 권수가 늘수록 한 권당 덜 팔린다)
    let mat = 0;
    if (T.mats) {
      const per = T.matT.reduce((a, t0) => a + 1 / (1 + (s.t - t0) / 24), 0) / (1 + 0.25 * (T.mats - 1));
      mat = Math.round(TU_BAL.mat * pi * per * SEASON[cal - 1] * clamp(0.6 + (T.stars - 4) * 0.8, 0.3, 1.4) * (1 + Math.min(1, T.reviews / 80)) * (SYN.on(s, "tu_insta") ? 1.15 : 1) * (TU2 && !employed(s) ? 1 + FX.mat * Math.min(100, chOf(s).tube || 0) / 100 : 1));
    }
    // 8) 비용: 과외온 수수료 · 툴 구독 · 광고 · 조교 · 자료 수수료
    const tool = Math.round(2 * pi), ad = T.ad ? Math.round(20 * pi) : 0, agent = T.agent ? Math.round(45 * pi) : 0, matCut = Math.round(mat * 0.2);
    const licTax = T.lic === 1 ? Math.round(rev * TU_F30.lic.taxR) : 0; // f30 교습자 신고: 소득이 잡힌다
    const cost = Math.round(cutAmt + tool + ad + agent + matCut + licTax);
    rev = Math.round(rev);
    s.cash += rev + mat - cost;
    if (rev) addMoney(s, "inc", "화상과외 수업료", rev);
    if (mat) addMoney(s, "inc", "화상과외 자료 판매", mat);
    addMoney(s, "exp", "화상과외 비용", cost);
    // 9) 몸과 회사: 저녁 수업은 체력과 눈치를 깎는다
    if (u) { s.hp = clamp(s.hp - Math.round(u * 0.7), 0, s.hpMax); if (u > 6) s.mental = clamp(s.mental - (u - 6), 0, 100); }
    if (T.autoRep && T.studs.length) s.hp = clamp(s.hp - 2, 0, s.hpMax);
    if (employed(s) && u > 6) s.co.eye = clamp(s.co.eye + 0.6 * (u - 6), 0, 100);
    if (SYN.on(s, "tu_late")) s.hp = clamp(s.hp - 3, 0, s.hpMax);
    // 10) 문의 들어오기(시즌·후기·별점·영상·광고). 지난 문의는 한 달 지나면 사라진다
    T.leads = T.leads.filter((L) => s.t - L.t < 2);
    const IP = TU_F30.ipsi, up = (T.ipUp || -1) > s.t, dn = (T.ipDown || -1) > s.t;
    const lam = (0.15 + (up ? IP.upLam : 0) - (dn ? IP.downLam : 0) + Math.min(1, T.reviews / 20) + (T.stars - 4.2) * 0.6 + T.buzz / 50 + (T.ad ? 0.8 : 0) + (T.lv >= 3 ? 0.3 : 0) + (T.series && [3, 5, 9, 11].includes(cal) ? 0.6 : 0))
      * SEASON[cal - 1] * T.expo * (SYN.on(s, "tu_insta") ? 1.2 : 1) * (T.exam ? 0.9 : 1) * pop * (TU2 ? inqF(xNow(s)) : 1) + (TU2 ? chanLam(s) * pop * inqF(xNow(s)) : 0); // 11-26 학령인구 감소 · 11-27 내 수업료
    const lamX = D.TU_REAL_ON ? lam * (slumpOn(s) ? RL.slump.lam : 1) * (1 - Math.min(RL.dem.lamMax, demSum(s) * RL.dem.lam)) : lam; // 12-16 흔들리는 때 · 요구를 들어주느라 모집할 시간이 없다
    let nIn = Math.floor(Math.max(0, lamX)) + (r.chance(Math.max(0, lamX) % 1) ? 1 : 0); nIn = Math.min(nIn, 3);
    for (let i = 0; i < nIn; i++) newLead(s, r, T.buzz > 15 && r.chance(0.4) ? "sns" : "app");
    if (nIn) notes.push(`화상과외: 시범수업 문의 ${nIn}건${SEASON[cal - 1] >= 1.2 ? "(시험 대비 시즌)" : ""}`);
    T.buzz = Math.max(0, T.buzz * 0.8);
    T.stars = clamp(T.stars + (clamp(3.9 + (avgPar(s) - 60) / 50, 3, 4.85) - T.stars) * 0.15, 2.5, 5);
    T.expo = Math.min(1, T.expo + 0.03);
    // 11) 기록
    const net = rev + mat - cost;
    T.last = { rev, mat, cost, cut: Math.round(cutAmt), q: Math.round(q * 100), n, u, ex };
    T.hist.push(net); if (T.hist.length > 24) T.hist.shift();
    T.gm.push(grpRev + mat); if (T.gm.length > 12) T.gm.shift();
    T.yr = cal === 1 ? net : T.yr + net;
    const h = heads(s); T.everMax = Math.max(T.everMax, h);
    T.streak = h >= 5 && h <= 8 ? T.streak + 1 : 0;
    T.low = h < 2 ? T.low + 1 : 0;
    T.ap = 0; T.mgb = 1;
    lvCheck(s, notes);
    if (TU2) tu2Tick(s, notes, scenes, r); // 11-27 경계를 넘는 달의 장면 · 판 변화 길에 딸린 카드
    // 12) 장면: 평가 개편(11-26) → 위기 → 단계 이벤트 → 분위기
    const rf = evalTick(s, r, notes, scenes.length < 3);
    if (rf && scenes.length < 3) scenes.push(rf);
    if (BOOK && cal === 2 && scenes.length < 3) { const pm = promoScene(s); if (pm) scenes.push(pm); } /* 12-19 진급 면담(해마다 2월, 한 명) */
    if (scenes.length < 3) {
      let sc = f30Scene(s, r, cal, notes);
      if (!sc && T.studs.length && r.chance(0.35)) sc = crisisEvent(s, r, rev, "e14") || crisisEvent(s, r, rev, "e15");
      if (!sc && [12, 1].includes(cal) && r.chance(0.5)) sc = crisisEvent(s, r, rev, "e16");
      if (!sc && employed(s) && s.co.crunchM && !T.seen.e05) sc = crisisEvent(s, r, rev, "e05");
      if (!sc && s.t - T.evT >= 2 && r.chance(T.mon <= 3 ? 0.4 : 0.16)) sc = tuEvent(s, r, rev);
      if (sc) { T.evT = s.t; scenes.push(sc); }
      else if (!rf) { const md = moodScene(s, r); if (md) scenes.push(md); }
    }
    if (TUSTG) stgTick(s, notes, scenes); // 11-30 보드 단계화: 해금 장면
    if (BOOK && scenes.length < 3) { const a = arcScene(s); if (a) scenes.push(a); } /* 12-21 오래 다닌 학생의 줄기 장면(난수를 쓰지 않아 앞의 장면 굴림은 그대로) */
    return net;
  },

  value: (s) => (s[K]?.started ? 10 : 0), // 노트북·웹캠·마이크 중고값
  passive(s) { const T = s[K]; if (!T || !T.mats) return 0; return Math.max(0, Math.round((T.last?.mat || 0) * 0.8)); }, // 자료집은 자는 동안에도 팔린다
  slot: (s) => !!s[K]?.agent,

  todos(s) {
    const T = T_(s), t = [], n = needAp(s);
    if (n && T.ap < n) t.push({ lv: T.ap < n / 2 ? 2 : 1, text: `화상 수업 ${T.ap}/${n}${examOf(s.cal) ? ` · ${examOf(s.cal)} 달` : ""}` });
    if (T.leads.length) t.push({ lv: 1, text: `시범수업 문의 ${T.leads.length}건` });
    if (!T.studs.length && !T.leads.length) t.push({ lv: 1, text: "과외온에서 학생 모집" });
    if (T.studs.length && avgPar(s) < 55 && T.repT !== s.t) t.push({ lv: 1, text: "학부모 만족이 낮아요: 리포트 보내기" });
    if (TU2) for (const x of [...planTodos(s), ...pxTodos(s)]) t.push(x); // 11-27 수업안
    if (fitOf(s) < 90) t.push({ lv: fitOf(s) < 60 ? 2 : 1, text: `${FITN} ${Math.round(fitOf(s))}${TU2 ? "%" : ""}: 새 평가 연구` });
    else if (T.evWarn && (T.evPrep || 0) < TU_CH.prepMax) t.push({ lv: 0, text: `평가 개편 예고(약 ${Math.max(0, (T.evNext ?? s.t) - s.t)}달 뒤): 미리 연구` });
    if (T.bst && examOf(T.bst.cal)) t.push({ lv: 0, text: `${examOf(T.bst.cal)} 대비 ${T.bst.k === "free" ? "무료 보강" : "유료 대비반"} 중` });
    return t;
  },

  onStart(s) {
    const T = T_(s); if (T.started) return; T.started = true;
    const c = Math.round(30 * SYN.pi(s)); s.cash -= c; addMoney(s, "exp", "화상과외 비용", c);
    T.leads = []; newLeadSafe(s);
  },
  onStop(s) { const T = T_(s); T.studs = []; T.leads = []; T.agent = false; T.ad = false; },
  stopWhy: (s) => (s[K]?.agent ? "조교 계약을 먼저 끝내세요" : null),

  // 장면 전용 효과 키
  eff(s, e, out) {
    const T = T_(s);
    if (e.tu_lead) { for (let i = 0; i < e.tu_lead; i++) newLeadDet(s, "app"); out.push(`시범수업 문의 +${e.tu_lead}`); }
    if (e.tu_ref) { for (let i = 0; i < e.tu_ref; i++) newLeadDet(s, "ref"); out.push(`소개 문의 +${e.tu_ref}`); }
    if (e.tu_prof) { T.prof = clamp(T.prof + e.tu_prof, 0, 100); out.push(`과외온 프로필 +${e.tu_prof}`); }
    if (e.tu_conv) { T.conv = clamp(T.conv + e.tu_conv, 0, 0.3); out.push(`시범수업 전환 +${Math.round(e.tu_conv * 100)}%p`); }
    if (e.tu_sat) { for (const st of T.studs) st.sat = clamp(st.sat + e.tu_sat, 0, 100); if (T.studs.length) out.push(`학생 만족 ${e.tu_sat > 0 ? "+" : ""}${e.tu_sat}`); }
    if (e.tu_par) { for (const st of T.studs) st.par = clamp(st.par + e.tu_par, 0, 100); if (T.studs.length) out.push(`학부모 만족 ${e.tu_par > 0 ? "+" : ""}${e.tu_par}`); }
    if (e.tu_rev) { T.reviews += e.tu_rev; out.push(`학부모 후기 +${e.tu_rev}`); }
    if (e.tu_stars) { T.stars = clamp(T.stars + e.tu_stars, 2.5, 5); out.push(`과외온 별점 ${e.tu_stars > 0 ? "+" : ""}${e.tu_stars}`); }
    if (e.tu_fit && TU2) { const k = refit(s, Math.max(1, Math.round(allNotes(X2(s)) * e.tu_fit / 100))); out.push(`수업 노트 ${k}장을 새 평가에 맞췄다(수업 적합도 ${T.fit}%)`); }
    else if (e.tu_fit) { T.fit = clamp(fitOf(s) + e.tu_fit, 0, 100); out.push(`수업 적합도 ${e.tu_fit > 0 ? "+" : ""}${e.tu_fit}`); }
    if (e.tu_prep) { T.prep = clamp(T.prep + e.tu_prep, 0, 30); out.push(`수업 준비도 +${e.tu_prep}`); }
    if (e.tu_mid) { T.mid = true; out.push("중등 전문: 중학생 문의가 늘어요"); }
    if (e.tu_direct) { let k = 0; for (const st of T.studs) if (st.how === "app") { st.how = "dir"; k++; } T.expo = 0.7; out.push(`직거래 전환 ${k}명(수수료 0)`, "과외온 노출 −30%"); }
    if (e.tu_feeup) { T.feeUp = true; T.feeUpT = s.t + 1; out.push(TU2 ? "받을 만한 값 +10%: 그만큼 더 불러도 문의가 줄지 않는다" : "수업료 +10%(다음 달 이탈 조금 ↑)"); }
    if (e.tu_auto) { T.autoRep = true; out.push("매달 정기 리포트: 학부모 만족 +, 매달 스태미너 −2"); }
    if (e.tu_ai) { T.ai = true; out.push("AI 채점 도입: 수업 준비 −15%"); }
    if (e.tu_series) { T.series = true; out.push("시즌마다 학교별 출제경향 시리즈"); }
    if (e.tu_buzz) { T.buzz = clamp(T.buzz + e.tu_buzz, 0, 60); out.push("영상 입소문 +"); }
    if (e.tu_grp) { const ok = openGroup(s); out.push(ok ? "4인 소그룹반 개설(1타임)" : TU2 && grpWhy(s) ? `반 공통 수업안을 만들기엔 아직 이르다. ${grpWhy(s)}` : "시간표에 빈 타임이 없어 다음에 열기로"); }
    if (e.tu_wait) { T.wait = true; out.push(TU2 ? "대기 명단: 받을 만한 값 +8%" : "대기 명단: 수업료 +8%"); }
    if (e.tu_adult) { T.adult = true; out.push("성인 회화·코딩 과목 열림"); }
    if (e.tu_exam) { T.exam = true; out.push(TU2 ? "입시 전문: 받을 만한 값 +10%, 고등 문의 위주" : "입시 전문: 수업료 +10%, 고등 문의 위주"); }
    if (e.tu_tax) {
      T.taxed = s.t;
      if (e.tu_tax === 2 && T.yr > 0 && !s.auditAt && hashChance(s, 0.35)) { s.auditAt = s.t + 6 + (s.t % 7); s.auditAmt = Math.round(T.yr * 0.15); }
      out.push(e.tu_tax === 1 ? "세금 신고 완료" : "세무 위험 ↑");
    }
  },
  choose: {
    ...F30_CHOOSE,
    tu_drop(s, r, i, ok) {
      const T = T_(s), st = T.studs.find((x) => x.id === s._tuEv?.id); s._tuEv = null;
      if (!st) return [];
      if (i === 0 && ok) { st.par = clamp(st.par + 20, 0, 100); return ["학생 유지", "학부모 만족 +20"]; }
      lose(s, st, null, null, "drop"); return [`${studNm(st)} 그만둠`];
    },
    tu_promo(s, r, i, v, sc) { return promoChoose(s, i, sc); }, /* 12-19 진급 면담 · 12-20 첫 선택지에 미니게임 tutoring5 */
    tu_arc(s, r, i, v, sc) { return arcChoose(s, i, sc); }, /* 12-21 오래 다닌 학생의 줄기 장면 */
  },
  migrate(s, T) { if (!T.v) T.v = 1; if (!Array.isArray(T.grads)) T.grads = []; for (const k of ["gm", "matT", "hist", "studs", "leads"]) if (!Array.isArray(T[k])) T[k] = []; if (!T.seen) T.seen = {};
    if (T.fit == null) T.fit = 100; if (T.evN == null) T.evN = 0; if (T.evNext === undefined) T.evNext = null; if (T.evPrep == null) T.evPrep = 0; if (T.evWarn == null) T.evWarn = false;
    if (TU2) { if (T.undBase == null) T.undBase = s.ng?.und?.[K] || 0; migrate2(T); } if (BOOK) migrateBook(T); }, // 11-26 평가 개편: 예전 저장은 적합도 100에서 시작, 개편 날짜는 다음 달 마감에 잡힌다

  // 단계 화보(성장 마일스톤) + 엔딩 3개
  milestones: [
    { key: "tu_first", title: "첫 정규 학생", test: (s) => (s[K]?.lv || 1) >= 2,
      lines: ["\"다음 주부터 정기로 할게요.\" 노트북을 닫고 한참 앉아 있었다.", "4주 수업 계획표를 처음으로 만들었다. 맨 위에 학생 이름 대신 '1번 학생'이라고 썼다."] },
    { key: "tu_far", title: "시공간 파괴", test: (s) => (s[K]?.far || 0) >= 1,
      lines: ["화면 너머로 파도 소리가 들렸다. 섬마을 학생이었다.", "\"동네엔 과외 선생님이 없어요.\" 화상이 아니면 만날 수 없던 학생이다."] },
    { key: "tu_lv3", title: "학부모 단톡의 선생님", test: (s) => (s[K]?.lv || 1) >= 3,
      lines: ["모르는 번호. \"○○ 엄마 소개로 연락드려요.\" 광고비 0원.", "학부모 단톡방에 내 이름이 '그 화상 선생님'으로 돌고 있었다."] },
    { key: "tu_lv4", title: "입시 전문 화상 강사", test: (s) => (s[K]?.lv || 1) >= 4,
      lines: [`시간당 ${LV[4].hr}만 원. 처음 ${LV[1].hr}만 원 받던 날이 생각났다.`, "평일 저녁 시간표가 빈칸 없이 찼다. 회사 캘린더보다 빽빽하다."] },
    { key: "tu_lv5", title: "화상과외 브랜드", test: (s) => (s[K]?.lv || 1) >= 5,
      lines: ["자료집 판매 알림이 새벽에도 울린다. 내가 자는 동안에도 누군가 내 설명을 듣고 있다.", "조교 면접 질문은 하나로 정해 뒀다. \"학생이 졸면 어떻게 깨워요?\""] },
    ...(D.TU2_ON ? [ // 11-27 수업안
      { key: "tu2_note", title: "첫 수업 노트", test: (s) => (s[K]?.x2?.notes?.length || 0) >= 1,
        lines: ["시험지 사진이 왔다. 지난번보다 열두 점이 올랐다. 석 달 전에 짠 수업안을 노트에 옮겨 적었다.", "다음에 비슷한 아이가 오면 처음부터 헤매지 않아도 된다. 노트 한 장의 값이다."] },
      { key: "tu2_solve", title: "막힌 곳 열 개", test: (s) => (s[K]?.x2?.solved || 0) >= 10,
        lines: ["\"성적이 안 올라요\"라는 말은 열 명이 하면 열 가지 뜻이었다.", "풀어 준 막힌 곳이 열 개가 됐다. 하나가 풀리면 그 뒤에 다음 것이 있었다."] },
    ] : []),
    // 엔딩 3개
    { key: "tu_end_star", end: true, kind: "good", epi: "화면 속 스무 명이 아직도 '선생님' 하고 인사한다. 자료집은 자는 동안에도 팔린다.", title: "모니터 속 일타 선생", test: (s) => { const T = s[K]; if (!T || T.lv < 5) return false; const g = (T.gm || []).reduce((a, b) => a + b, 0); return s.fullJob === K || (T.gm.length >= 12 && g >= Math.max(3000, salary(s) * 12)); },
      lines: ["그룹반과 자료집 매출이 회사 연봉을 넘었다.", "카메라 앞이 교실이 되었다. 오늘도 화면 속 스무 개의 얼굴이 인사한다."] },
    { key: "tu_end_local", end: true, kind: "good", epi: "학생 대여섯 명을 5년 넘게 꾸준히 봤다. 졸업한 제자가 동생을 맡기러 왔다.", title: "동네 화상 선생님", test: (s) => (s[K]?.streak || 0) >= 60,
      lines: ["정규 학생 대여섯 명을 5년째. 크게 벌진 않았지만 끊긴 적도 없다.", "졸업한 제자가 동생을 데려왔다. \"선생님, 얘도 수학 망했어요.\""] },
    { key: "tu_end_cash", end: true, kind: "bad", epi: "과외 앱 캐시만 태우고 정규 학생은 끝내 두 명을 넘지 못했다.", title: "캐시만 태운 선생님", test: (s) => (s[K]?.started && (s[K]?.low || 0) >= 12 && (s[K]?.everMax || 0) < 2),
      lines: ["보낸 메시지는 천 통, 받은 답장은 한 통.", "과외온 캐시 결제 내역을 보다 앱을 지웠다. 그래도 미적분은 다시 풀 줄 알게 됐다."] },
  ],
  perks: [
    { id: "p_tu_voice", n: "칠판 목소리", line: "졸던 학생도 내 목소리엔 고개를 든다", pro: "학생 만족 +25%", m: { tuSat: 1.25 }, got: "화상 수업 300번 + 성적 올린 학생 65명", test: (s) => (s[K]?.classes || 0) >= 300 && (s[K]?.wins || 0) >= 65 },
    { id: "p_tu_refer", n: "소개의 소개", line: "엄마들 단톡방이 내 광고판", pro: "소개 문의 +30%", m: { tuRefer: 1.3 }, got: "소개 학생 28명", test: (s) => (s[K]?.refN || 0) >= 28 },
  ],
  perkCine: { p_tu_voice: "tu_lv3", p_tu_refer: "tu_lv3" },
  synergy: [
    { id: "tu_cs", kind: "good", n: "취업컨설팅 × 화상과외", need: "취업컨설팅 + 화상과외", desc: "화상 1:1 상담 화법이 같다: 시범수업 전환 +10%p", test: (s) => !!s.sj?.active?.includes("cs") && !!s.sj?.active?.includes(K) },
    { id: "tu_insta", kind: "good", n: "인별그램 × 화상과외", need: "인별그램 + 화상과외", desc: "수업 인증·학부모 후기 계정: 신규 문의 +20%, 자료 판매 +15%", test: (s) => !!s.sj?.active?.includes("insta") && !!s.sj?.active?.includes(K) },
    { id: "tu_mentor", kind: "good", n: "멘토링 봉사 × 화상과외", need: "취준생 멘토링 봉사 + 화상과외", desc: "듣는 귀가 트였다: 시범수업 전환 +5%p", test: (s) => !!s.sj?.active?.includes(K) && (s.hb?.joined || []).includes("mentor") },
    { id: "tu_vibe", kind: "good", n: "바이브코딩 × 화상과외", need: "바이브코딩 + 화상과외", desc: "코딩 기초 과목이 열린다: 단가 +15%", test: (s) => !!s.sj?.active?.includes("vibe") && !!s.sj?.active?.includes(K) },
    { id: "tu_late", kind: "bad", n: "저녁 수업 × 회사", need: "화상과외 주 8타임 이상 + 회사 다니는 중", desc: "퇴근하자마자 수업: 매달 스태미너 −3", test: (s) => !!s.sj?.active?.includes(K) && employed(s) && used(s) >= 8 },
  ],
  traits: [
    { trait: "familyfirst", t: "학부모 마음을 안다: 화상과외 학부모 만족 +4", m: { tuPar: 4 } },
    { trait: "overseas", t: "영어 회화 수업도 맡는다: 화상과외 소개 +8%", m: { tuRefer: 1.08 } }, // 12-09 새 카드 해외파
  ],
};

// ───────── 보드에서 쓰는 조작(화면 플러그인이 부른다) ─────────
export function setOpen(s, v) { const T = T_(s); T.open = clamp(Math.round(v), Math.max(1, usedAll(s)), maxOpen(s)); }
export function toggleAd(s) { const T = T_(s); T.ad = !T.ad; return T.ad ? `유료 광고 켬: 월 ${won(Math.round(20 * SYN.pi(s)))}, 문의 +` : "유료 광고 끔"; }
export function toggleAgent(s) { const T = T_(s); if (T.lv < (TU2 && !employed(s) ? FX.agentLv : 5) && !T.agent) return "조교는 5단계부터"; if (TU2 && !T.agent && agentWhy(s)) return `조교에게 넘길 수업 노트가 모자라요. ${agentWhy(s)}`; if (T.agent) { const why = SJ.slotLock(s, () => { T.agent = false; return () => { T.agent = true; }; }); if (why) return why; } T.agent = !T.agent; return T.agent ? `조교 채용: 월 ${won(Math.round(45 * SYN.pi(s)))}, 채점·질문 응대${SJ.slotLocked(s) ? "" : "(투잡 칸 +1)"}` : "조교 계약 종료"; } // 12-15 투잡 칸 잠금 중엔 칸이 안 늘어 '칸 +1'을 말하지 않는다
export function openGroup(s) {
  const T = T_(s); if (T.lv < 4) return false; if (usedAll(s) + 1 > T.open) return false;
  if (TU2 && grpWhy(s)) return false; // 11-27 그룹반은 수업 노트를 묶은 반 공통 수업안으로 연다(능력치 + 업의 이해도)
  const st = { id: "S" + (++T.seq), g: T.exam ? "고2" : "중3", subj: "수학", reg: "seoul", wk: 1, how: "dir", grp: true, size: 2, sat: 55, par: 60, sc: 65, last: 0, pg: 0, pm: 0, months: 0, pause: false, joinT: s.t };
  st.fee = feeOf(s, st); T.studs.push(st); T.gtot += 2; return true;
}
export function dropStud(s, id) { const T = T_(s), st = T.studs.find((x) => x.id === id); if (!st) return null; lose(s, st, null, null, "me"); return BOOK && st.nm && !st.grp ? `${st.nm} 수업을 마무리했어요. 장부에 한 줄이 남았어요` : `${studLabel(st)} 수업을 마무리했어요`; }
// 시작 때 첫 문의 하나(멘토링·지인 소개 느낌). 난수 없이 정해진 학생
function newLeadSafe(s) { newLeadDet(s, "app"); }
function newLeadDet(s, how) {
  const T = T_(s), k = T.seq + s.t;
  const g = ["중2", "고1", "중3", "고2"][k % 4], subj = ["수학", "영어", "수학", "과학"][k % 4], reg = ["gg", "city", "seoul", "isl", "ovs"][k % 5];
  const L = { id: "L" + (++T.seq), t: s.t, g, subj, reg, wk: 1, how, mood: "꼼꼼" }; if (BOOK) nameLead(s, L);
  T.leads.push(L); if (T.leads.length > 5) T.leads.shift();
}
function hashChance(s, p) { return ((s.t * 9301 + 49297) % 233280) / 233280 < p; }
// 시험(#auto18-tutoring)용: 보드가 찬 모습을 보여 주는 상태. 게임에서는 부르지 않는다
// ───────── 11-30 보드 단계화(TU_STAGE_ON): 단계(T.lv 1~5)에 맞춰 보드 칸을 연다. 화면만 바꾸고 행동·숫자는 그대로 ─────────
// T.sg = { sn: 해금 장면을 본 단계, nw: '새로' 표시가 남은 칸, op: 한번 열린 칸(다시 안 닫힌다) }. 예전 저장은 지금 단계까지 본 것으로 친다(장면을 몰아 띄우지 않는다)
export const TUSTG = !!D.TU_STAGE_ON;
const STG_UNLOCK = {
  2: { t: "첫 정규 학생이 생겼다. 이제 달마다 수업이 돌아간다.", L: [["정규 학생", "학생 만족 · 학부모 만족 · 성적을 봐요", "studs"], ["수업료", "시세를 보고 오토나 직접으로 정해요", "price"], ["운영 · 지난달 정산", "유료 광고 · 학부모 리포트 · 지난달 정산", "ops"]] },
  3: { t: "학부모 단톡에 이름이 돈다. 값을 올렸으니 학생마다 맞춰야 한다.", L: [["수업 가방", "새로 받는 학생부터 수업안을 짜요", "bag"], ["업의 이해도", "맞춘 수업안이 실력으로 쌓여요", "und"], ["평가 방식", "평가가 바뀌면 수업을 다시 맞춰요", "eval"]] },
  4: { t: "입시 전문이라는 말이 붙었다. 혼자 가르치는 것 너머가 보인다.", L: [["소그룹반", "한 타임에 네 명을 가르쳐요", "ops"], ["모집 채널", "설명회 · 맘카페 · 영상 · 학원 제휴", "full"], ["본업으로 가려면", "조건을 채우면 길이 열려요", "full"]] },
  5: { t: "이름이 브랜드가 됐다. 수업 밖에서도 돈이 들어온다.", L: [["조교 채용", "수업 준비와 관리를 맡겨요", "ops"], ["자료 판매", "자료집 · 녹화 보강이 달마다 팔려요", "mat"]] }, // 11-30 QA: '새로'는 운영 칸의 자료 판매 줄에(2단계부터 있던 정산 칸이 아니라)
};
const STG_BOOK = { 3: ["제자 장부", "떠난 학생이 이름으로 한 줄씩 남아요", "book"], 5: ["제자 장부", "3년 넘게 가르친 제자가 늘수록 수업료가 올라요", "book"] }; /* 12-19 */
const stgL = (g) => [...(STG_UNLOCK[g]?.L || []), ...(BOOK && STG_BOOK[g] ? [STG_BOOK[g]] : [])].filter((x) => TU2 || !["price", "bag", "und", "full"].includes(x[2]));
function sgOf(T) { if (!T.sg || typeof T.sg !== "object") T.sg = { sn: T.lv || 1, nw: {}, op: {} }; if (!T.sg.nw) T.sg.nw = {}; if (!T.sg.op) T.sg.op = {}; return T.sg; }
function stgTick(s, notes, scenes) {
  const T = T_(s), G = sgOf(T);
  while ((G.sn || 1) < T.lv) { // 한 달에 두 단계를 건너뛰면 장면을 차례로 띄운다
    const g = (G.sn || 1) + 1; G.sn = g; const U = STG_UNLOCK[g], L = stgL(g); if (!U) continue;
    for (const x of L) G.nw[x[2]] = 1;
    if (notes) notes.push(`화상과외 ${g}단계 해금: ${L.map((x) => x[0]).join(" · ")}`);
    // 11-30 QA: 제목은 컨설팅과 같은 꼴(N단계 · 이름 해금). once "big" = 한 달 장면 수 상한에서 뺀다. unl · mergeCine = 같은 달 화보와 합치기(core.js mergeUnlock)
    const title = `${g}단계 · ${LV[g].n} 해금`, UL = L.map((x) => [x[0], x[1]]);
    if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title, text: U.t + "\n\n" + UL.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "online", once: "big", unl: { title, L: UL }, mergeCine: `tu_${g === 2 ? "first" : "lv" + g}`, tuUnlock: g, choices: [{ t: "확인", eff: {}, text: "" }] });
  }
}
// 보드가 쓰는 것: 지금 단계 · 보이는 칸 · '새로' 표시 · 다음 단계까지(채울 것 + 열릴 칸 이름)
export function stgInfo(s) {
  const T = T_(s), G = sgOf(T), g = T.lv, X = TU2 ? X2(s) : null, op = G.op;
  const now = { studs: g >= 2 || T.studs.length > 0, price: TU2 && (g >= 2 || X.px?.auto === false), ops: g >= 2 || !!T.ad, bill: g >= 2, bag: TU2 && g >= B2.from,
    und: TU2 && (g >= 3 || X.notes.length > 0), eval: g >= 3 || (T.evN || 0) > 0 || !!T.evWarn || fitOf(s) < 100, grp: g >= 4 || T.studs.some((x) => x.grp), agent: g >= 5 || !!T.agent || (TU2 && g >= 4 && !employed(s)),
    full: TU2 && (g >= 4 || !employed(s) || Object.values(X.ch || {}).some((v) => v > 0)), ...(BOOK ? { book: g >= 3 || bkOf(T).L.length > 0 || bkOf(T).n > 0 } : {}) };
  const show = {}; for (const k of Object.keys(now)) { if (now[k]) op[k] = 1; show[k] = !!op[k]; }
  const items = g < 5 ? lvProgress(s).map(([n, a, b]) => ({ n, now: Math.floor(a), need: b, ok: a >= b })) : [];
  const pct = items.length ? Math.round(items.reduce((a, x) => a + Math.min(1, x.now / Math.max(1, x.need)), 0) / items.length * 100) : 100;
  return { on: TUSTG, g, name: LV[g].n, show, nw: { ...G.nw }, next: g < 5 ? { name: LV[g + 1].n, items, locks: stgL(g + 1).map((x) => x[0]) } : null, pct };
}
export function stgSeen(s, k) { const G = sgOf(T_(s)); if (G.nw[k]) { delete G.nw[k]; return true; } return false; }
// 시험 훅(주소 -tus1 ~ -tus5, 뒤에 -tuunlock 을 붙이면 해금 장면부터): 그 단계의 화면을 바로 볼 수 있게 상태를 맞춘다. 스위치가 켜졌을 때만
export function stgTest(s, g, unlock) {
  if (!TUSTG) return null; const T = T_(s), fake = { chance: () => true, pick: (a) => a[0], int: (a) => a, range: () => 1, normal: () => 0 };
  const add = (n) => { while (T.studs.filter((x) => !x.grp).length < n) { if (!T.leads.length) newLeadDet(s, T.studs.length % 2 ? "ref" : "app"); const st = enroll(s, fake, T.leads[0]); st.par = 62 + (T.studs.length * 7) % 30; st.sat = 58 + (T.studs.length * 11) % 34; st.months = 2 + T.studs.length; } };
  if (g <= 1) { T.lv = 1; T.studs = []; T.leads = []; T.wins = 0; T.reviews = 0; T.ups = 0; T.open = 4; }
  if (g === 2) { T.lv = 2; T.studs = []; T.leads = []; T.open = 4; add(2); T.wins = 2; T.reviews = 1; T.ups = 0; newLeadDet(s, "app"); }
  if (g >= 3) { T.lv = Math.max(T.lv, 3); T.open = Math.max(T.open, 8); }
  if (g >= 4) { T.lv = Math.max(T.lv, 4); T.open = 10; add(8); T.reviews = Math.max(T.reviews, 14); T.ups = Math.max(T.ups, 5); T.wins = Math.max(T.wins, 10); }
  if (g >= 5) { T.lv = 5; T.gtot = Math.max(T.gtot, 22); T.mats = Math.max(T.mats, 1); }
  if (g >= 2) T.last = T.last || { rev: T.studs.reduce((a, x) => a + (x.fee || 0), 0), mat: 0, cost: 8, cut: 0, q: 100, n: T.studs.length };
  if (g >= 2 && !T.hist.length) T.hist.push((T.last.rev || 0) - (T.last.cost || 0));
  T.sg = { sn: unlock ? Math.max(1, g - 1) : g, nw: {}, op: {} };
  if (unlock) { const sc = []; stgTick(s, [], sc); return sc[0] || null; }
  return null;
}
export function demoSetup(s) {
  const T = T_(s); T.open = 8; T.lv = 3; T.reviews = 6; T.wins = 6; T.ups = 2; T.stars = 4.5; T.prof = 55;
  for (let i = 0; i < 6; i++) newLeadDet(s, i % 2 ? "ref" : "app");
  const fake = { chance: () => true, pick: (a) => a[0], int: (a) => a, range: () => 1, normal: () => 0 };
  for (let i = 0; i < 4; i++) { const st = enroll(s, fake, T.leads[0]); st.par = [80, 45, 70, 90][i]; st.sat = [75, 60, 85, 66][i]; st.months = 3 + i; st.last = [8, -7, 2, 0][i]; }
  if (TU2) demo2(s);
  if (BOOK) demoBook(s);
}

// ───────── 12-19 미니게임 '쌤 시간표 나왔어요'(web/mg2/tutoring4.js. 약속: docs/design/(26-12-19) 미니게임_공용장치_메모.md) ─────────
// 3단계부터, 시험(4·6·10·12월)이 한 달 안으로 다가온 달의 '큰 일'에 섞인다. 스위치 둘: D.MG_PHASE_ON(공용 장치) 과 제자 장부 BOOK. 어느 쪽이든 끄면 없는 것과 같다. 저장 항목은 따로 없다.
// 대성공 → 다음 달 '보강을 다 받은 집'의 소개 문의 한 장(받으면 스태미너가 든다) · 아쉬움 → 못 끼운 집의 "이번 달은 쉴게요"(작은 값만)
// 등록: mg_phase.js 를 이 파일 맨 위에서 불러오면(import … from) 읽는 순서가 바뀌어 jobs/index.js 가 이 파일보다 먼저 돌고 판이 안 열린다(mg_phase → reg.js → jobs/index.js → 아직 안 끝난 이 파일).
// 그래서 다 읽힌 뒤에 불러와 넣는다(맨 아래 import()). 등록은 판이 열리기 전에 끝난다.
const MG4_M = [3, 4, 5, 6, 9, 10, 11, 12];
const mg4Who = (s, hi) => { const L = (T_(s)?.studs || []).filter((x) => !x.grp && x.g !== "성인"); return L.sort((a, b) => (hi ? b.par - a.par : a.par - b.par))[0] || null; };
const mg4Mom = (st) => (!st ? "학부모" : BOOK && st.nm ? `${st.nm} 어머니` : `${studLabel(st)} 학부모`);
/* 게임 안 학생 이름은 web/mg_pick.js mgCtx 가 지금 학생·장부에서 뽑아 넘긴다 */
const MG4 = {
  job: K, kind: "pool", tag: "시험 전 보강",
  when: (s) => { const T = s?.tutoring; return BOOK && !!T && T.lv >= 3 && MG4_M.includes(s.cal) && T.studs.filter((x) => !x.grp).length >= 2; },
  head: () => "시험이 코앞이다. 보강 시간표를 짜야 한다",
  card(s) { const st = mg4Who(s, true), mom = mg4Mom(st);
    return { title: "보강을 다 받은 집에서 온 문자", bg: "online", text: `${mom}에게서 문자가 왔다. "시험 전에 시간을 맞춰 주셔서 감사해요. 같은 반 친구 엄마가 선생님 연락처를 물어보는데, 알려 드려도 될까요?"`,
      choices: [{ t: "알려 드리라고 한다 (소개 문의 +1 · 스태미너 −3)", eff: { hp: -3 }, text: "그날 저녁에 전화가 왔다. 30분을 통화했다.", run: (s2) => { newLeadDet(s2, "ref"); return ["화상과외 소개 문의 +1"]; } },
        { t: "지금 시간표로 충분하다고 한다", eff: {}, text: "\"마음만 받을게요.\" 답장을 보내고 다음 주 시간표를 닫았다." }] }; },
  ask(s) { const st = mg4Who(s, false), mom = mg4Mom(st), id = st?.id;
    const bump = (s2, v) => { const x = T_(s2)?.studs.find((y) => y.id === id); if (!x) return []; x.par = Math.max(0, Math.min(100, x.par + v)); return [`${studNm(x)} 학부모 만족 ${v > 0 ? "+" : ""}${v}`]; };
    return { title: "보강을 못 끼운 집", bg: "online", text: `${mom}에게서 문자가 왔다. "시험 전에 한 번 더 봐 주신다고 하셨는데 시간이 안 맞았네요. 이번 시험은 학원 특강으로 준비할게요."`,
      choices: [{ t: "토요일 아침에 한 번 더 봐 주겠다고 한다 (스태미너 −3)", eff: { hp: -3 }, text: "토요일 아침 타임을 하나 열었다. 답장이 왔다. \"그럼 부탁드릴게요.\"", run: (s2) => bump(s2, 4) },
        { t: "알겠다고 한다", eff: {}, text: "\"네, 시험 잘 보라고 전해 주세요.\" 시간표의 빈칸은 그대로 남았다.", run: (s2) => bump(s2, -4) }] }; },
  news: "시험 전 보강 시간표를 처음으로 직접 짰다.",
};
// ───────── 12-20 미니게임 '쌤 그대로 갈게요'(web/mg2/tutoring5.js, 재미 재검토 5번 ②) ─────────
// 2월 진급 면담(promoScene)의 첫 선택지 '수업안을 새로 짜서 보여 준다'에 붙는다(hook). 이 자리는 판정이 없어 결과(학생이 그대로 다님 · 다음 달 행동력 −1)는 늘 같다.
// 게임 점수는 그 위에 학부모 만족만 더한다: 대성공 +PROMO_MG.great · 성공 +good. 보통 · 아쉬움 · 건너뛰기는 지금 그대로. 대성공 → 다음 달 동생 시범 수업 제안 한 장 · 아쉬움 → 어머니의 되묻는 문자.
// 스위치: D.MG_PHASE_ON(공용 장치) · 제자 장부 BOOK. 저장 항목은 따로 없다(장면의 pm 은 그 장면에만 있다).
export const PROMO_MG = { great: 10, good: 5 };
let MGPm = null;
const PROMO_SAID = { great: "계획표를 보내자마자 전화가 왔다. \"제가 걱정한 게 딱 그거였어요. 고등학교 가서도 선생님이랑 할게요.\"", good: "한 장짜리 계획표를 보냈다. 30분 뒤 답장이 왔다. \"그 부분이 제일 마음에 걸렸어요. 1학기는 그대로 갈게요.\"" };
function promoMg(s, sc, st, L) {
  const M = MGPm; if (!M || !sc) return;
  M.okv(s, sc, 0, null); const A = s._mgpA; if (!A || A.key !== "tutoring5") return; /* 점수는 MGP.after 가 판 수 · 능력치 · 다음 달 장면으로 넘긴다 */
  const t = M.tierOf(+A.score), v = PROMO_MG[t] || 0;
  if (v) { st.par = clamp(st.par + v, 0, 100); L.push(`${st.nm} 학부모 만족 +${v}`); }
  if (PROMO_SAID[t]) s._sceneText = PROMO_SAID[t];
}
const pmStu = (s, d) => T_(s)?.studs.find((x) => x.id === d?.id) || null;
const MG5 = {
  job: K, kind: "ev", stat: "talk", tag: "진급 면담", name: () => "쌤 그대로 갈게요",
  head: (s, d) => `${d.stu || "학생"} 어머니와 진급 면담`,
  sub: (s, d) => `${d.hi ? "고등학교" : "중학교"}에 올라가는 ${d.stu || "학생"}. 어머니 말 속에 진짜 걱정이 숨어 있다.`,
  gain: "속뜻을 잘 읽으면 학부모 만족이 올라요. 못 읽어도 학생은 그대로 다녀요. 건너뛰면 보통 결과예요.",
  ctx: (s, d) => ({ stu: d.stu || "", hi: d.hi ? 1 : 0, dur: d.dur || "" }),
  hook(s, sc, i) { if (!BOOK || sc?.onChoose !== "tu_promo" || i !== 0 || !sc.pm) return null; const st = T_(s)?.studs.find((x) => x.id === sc.pm.id); return st ? { job: K, id: st.id, stu: st.nm || "", hi: sc.pm.hi ? 1 : 0, dur: durTxt(st.months) } : null; },
  card(s, d) { const nm = d.stu || "학생";
    return { title: "어머니가 먼저 꺼낸 말", bg: "online", text: `${nm} 어머니에게서 문자가 왔다. "${jo(nm, "이", "가")} 요즘 수업 얘기를 먼저 해요. 동생도 내년에 올라가는데, 그때 시범 수업 한 번 해 주실 수 있어요?"`,
      choices: [{ t: "시범 수업 자리를 잡아 둔다 (소개 문의 +1 · 다음 달 행동력 −1)", eff: { ap: -1 }, text: "저녁 8시 반 타임을 하나 비워 두었다.", run: (s2) => { newLeadDet(s2, "ref"); return ["화상과외 소개 문의 +1"]; } },
        { t: "지금 학생에게 집중한다", eff: {}, text: "\"그때 다시 연락 주세요.\" 답장을 보내고 다음 수업 자료를 열었다." }] }; },
  ask(s, d) { const nm = d.stu || "학생", id = d.id;
    const bump = (s2, v) => { const x = pmStu(s2, { id }); if (!x) return []; x.par = clamp(x.par + v, 0, 100); return [`${studNm(x)} 학부모 만족 ${v > 0 ? "+" : ""}${v}`]; };
    return { title: "\"계획표는 잘 봤어요\"", bg: "online", text: `${nm} 어머니에게서 문자가 왔다. "계획표는 잘 봤어요. 그런데 제가 걱정한 건 사실 다른 거였어요."`,
      choices: [{ t: "전화로 다시 이야기를 듣는다 (스태미너 −3)", eff: { hp: -3 }, text: "30분을 들었다. 진짜 걱정은 따로 있었다. 다음 리포트에 그 얘기부터 적기로 했다.", run: (s2) => bump(s2, 3) },
        { t: "다음 리포트 때 같이 답하겠다고 한다", eff: {}, text: "\"네, 다음 리포트 때 꼭 말씀드릴게요.\" 답장이 짧게 왔다.", run: (s2) => bump(s2, -3) }] }; },
  news: "진급 면담에서 처음으로 학부모 말의 속뜻을 읽었다.",
};
export const mgReady = import("../mg_phase.js").then((M) => { MGPm = M; M.reg("tutoring4", MG4); M.reg("tutoring5", MG5); return true; }).catch(() => false); /* 시험에서는 await TU.mgReady 뒤에 본다 */
