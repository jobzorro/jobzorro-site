// 취업컨설팅 보드: 진입(포지션·활동명·첫 후기·판매 채널) → 마케팅 채널 → 문의·전환 → 처리 용량 → 합격·후기 → 소개
import * as D from "./defs.js";
import * as SYN from "./syn.js";
import * as BIG from "./big.js";
import { CHAR, addMoney, applyEff, helperPower, helpers, mod, won, log, eyeMult, ensureRel, isRomanceable, addAff, gainStat, giveBrk, R, pushUnl, jo, clientOk, clientCareer, heartOpen } from "./core.js";
import * as RD from "./round.js"; // 12-06 연애 잠금(1회차): '고객에서 인연으로'도 연애가 열린 회차에만
import { isTaken } from "./love.js"; // 12-06 경쟁자에게 놓친 사람은 다시 인연으로 세우지 않는다
import { jobEvent } from "./pr.js";
import * as SJ from "./sj.js"; // 초반 고생 배율(ramp)
import { EXTRAS } from "../gen/data.js";
import * as DKD from "./cs_desk_data.js"; // 11-28 첨삭 책상 자료(스위치 CSDESK_ON 이 켜졌을 때만 쓴다)
import * as C2D from "./cs_data.js"; // 11-27 처방형 개편 자료(스위치 CS2_ON 이 켜졌을 때만 쓴다) // 닉네임 다섯 개와 그 이야기(data/extras.json, 11-24)
import * as RPG from "./cs_rpg.js"; // 12-14 직무 RPG 묶음 1 자료(직군 17·세부 직무 136·Lv·벽·손잡이). 스위치 CS_RPG_ON 이 꺼져 있으면 아무 데서도 안 읽힌다
export { CS_RPG_ON } from "./cs_rpg.js";
import * as MT from "./cs_mentee.js"; // 12-19 멘티 장부(스위치 CS_MENTEE_ON 이 꺼져 있으면 아래 고리가 모두 건너뛴다 = 예전과 글자까지 같다)
export { MT };
if (MT.ON && D.ACTIONS && !D.ACTIONS.cs_care) { D.ACTIONS.cs_care = { n: "멘티 챙기기", sn: "멘티 챙기기", track: "일", ap: 1, hp: 2, desc: "멘티 목록에서 세 명까지 골라 메시지를 보낸다. 떨어진 멘티는 다음 공채에 다시 넣을 힘이 생기고, 붙은 멘티는 후기와 소개로 돌아온다. 한 달에 두 번." }; if (D.ACT_SN) D.ACT_SN.cs_care = "멘티 챙기기"; }
if (RPG.CS_RPG_ON && D.ACTIONS && !D.ACTIONS.cs_jstudy) D.ACTIONS.cs_jstudy = { n: "직무 공부", sn: "직무 공부", track: "일", ap: 1, hp: 3, desc: "직군 하나를 골라 현직자 인터뷰 · JD 10개 해부 · 직무 책 가운데 하나(달 1번)" }; // 12-14 스위치를 켤 때만 등록

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 11-21 밸런스(10개 투잡 공통 비교, 기획 jobconsult.json: 중위 월 200만·p95 1,500만·1:1 한계 연 3억).
// 원래: 문의 수 상한 없음 → 합격·후기·소개가 서로 키워 회사 다니며 3년 차 월 1,000만, 전업 5년 차 월 9,000만까지 폭주.
// 지금: 한 달 문의는 시장 크기(leadCap, 전업이면 ×fullCapX)에 가까워질수록 덜 는다. 소개는 refMax 까지만 쌓인다.
// 무료 특강 신청자는 후기 semRev 개까지만 늘어난다(원래 후기 수에 비례해 끝없이: 후기 1,600개면 특강 한 번에 100명+).
export const CS_BAL = { leadCap: 7, fullCapX: 2, refMax: 6, semRev: 60 };
// v4.28 특이 요소(f30): 합격 보장·환불 정책 / 후기의 개인정보 / 기관 강의 입찰. 효과 크기는 여기 숫자만 바꾸면 된다
export const CS_F30 = {
  // 합격 보장: conv 결제 전환 +, lead 문의 배수, back 불합격 때 돌려주는 비율(판매 당시 정책 기준)
  guar: {
    0: { n: "보장 없음", conv: 0, lead: 1, back: 0, d: "불합격해도 환불 없음" },
    50: { n: "불합격 50% 환불", conv: 0.07, lead: 1.12, back: 0.5, d: "결제 ↑ · 불합격이면 절반 돌려줌" },
    100: { n: "불합격 전액 환불", conv: 0.13, lead: 1.25, back: 1, d: "결제 크게 ↑ · 시즌이 나쁘면 환불 폭탄" },
  },
  guarRev: 10, // 후기 10개부터 '경쟁자가 보장을 걸었다' 장면
  // 후기 가림: ap 합격 후기를 올린 달의 다음 달 행동력 −, risk 후기 1개당 논란 확률, rev 후기 효과 배수
  mask: {
    full: { n: "꼼꼼히 가림", ap: 1, risk: 0, rev: 1, d: "회사·학교·질문까지 · 합격 달마다 행동력 −1" },
    name: { n: "이름만 가림", ap: 0, risk: 0.03, rev: 1, d: "보통 · 가끔 회사가 비친다" },
    raw: { n: "그대로 올림", ap: 0, risk: 0.08, rev: 1.25, d: "후기 효과 +25% · 논란 위험 큼" },
  },
  leak: { gap: 6, cash: 100, rev: [2, 4, 6], kmong: 15 }, // 논란 최소 간격(달)·위로금·후기 감소(사과/해명 실패/버팀)·크멍 상세 감소
  // 기관 강의 입찰: 대학 강의(cs_lecture)를 한 번이라도 한 뒤, 예산 시즌(cal)에 공고. n회 × 회당(CS_LECT 강의료 × mult)
  bid: { p: 0.3, gap: 6, cal: [2, 3, 8, 9], n: 4, mult: 1.3, dc: 45, eveDc: 55, eveMult: 0.6, days: 4, leaveMax: 15, overEye: 6 },
};
const ORGS = ["지방 국립대 커리어센터", "구청 청년 일자리센터", "공공기관 신입 교육", "고용센터 청년 프로그램", "도서관 취업 아카데미"];
const employedCs = (s) => !(s.co?.quit || s.co?.fired);
// 11-25 히든 길 '경력 이직 컨설턴트' 위기(hidden.js HID_RISK.cs: 현직 정보로 상담한다는 말이 회사에 돌았다) 동안: 헤드헌터 소개가 끊기고 경력 이직 단가 ×price
export const CS_HID = { price: 0.7 };
const csHidPause = (s) => s.hid?.j?.cs?.open !== undefined && s.hid.j.cs.pause > s.t;
// ───────── 11-27 챌린지(대표 재설계): 합격 실적 기준 · 채용 한파(문의 ↑ 환불 ↑, 뒤에 문의 감소) · AI로 고가 문의 감소 · 전형 변화 ─────────
// 세기 손잡이(환경변수 CSK): 고가 문의 감소폭(prem) · 자소서 수요 감소폭(form) · 한파 환불 증가폭(cold.refund·failRef·guarUp)에 곱한다
const CSK = (typeof process !== "undefined" && +process.env.CSK) || 0.5; // 11-27 한파 뒤 벌점을 합격률 기준으로 바꾼 뒤 봇 2회차 600판: 0.5 → 파이어 32.5%(한파 없는 판 35.0%). 파이어율은 고가 감소보다 한파의 환불·합격률에 더 민감하다
export const CS_CH = {
  k: CSK,
  // 합격 실적 기준(11-26 대표 결정 그대로): from 달부터 '평소 속도 대비 최근 1년'. 꾸준하면 벌점 0, dryFrom 달째부터 쉬면 깎인다
  // 기준(평소 1년) = tol × max(최근 keep 달의 연평균, bestW × 가장 좋았던 12달). r = 최근 12달 합격 ÷ 기준. 벌점 = pen × (1 − r) + dryPen × 쉰 정도. 바닥 floor
  // 11-27 한파와의 관계(대표 결정: 합격률 기준): 한파 중에는 벌점 없음. 한파가 끝난 달부터 postLen 달 동안 r = 한파에 받은 고객의 합격률 ÷ 한파 직전 평소 합격률.
  // 벌점 = postPen × (postTol − r)(0 밑이면 0, 최대 postMax) × 회복(끝난 뒤 낸 합격자가 평소 postRec 달 치에 이르면 0) × 풀림(마지막 postFade 달). 결과 난 고객이 postMinN 명 미만이면 절반. 평소 벌점과는 큰 것만
  live: { from: 36, win: 12, keep: 36, tol: 0.7, bestW: 0.6, decay: 0.995, pen: 0.17, dryPen: 0.11, dryFrom: 7, dryRamp: 3, dryMin: 8, min: 3, grace: 12, floor: 0.7, postLen: 18, postFade: 6, postPen: 2.5, postTol: 0.99, postMax: 0.2, postMinN: 6, postRec: 10 },
  // 채용 한파: 첫 시작 first 달 사이, 그 뒤 시작 간격 gap 달, 길이 len 달, warn 달 전에 뉴스 예고
  // lead 신입 쪽 문의 +(w: 분야별 무게, 경력 이직은 그대로) · conv 결제 전환 + · pass 합격률 − · refund 환불 요구 확률 +(× k) · failRef 한파에 판 고객이 떨어졌을 때 환불 요구 확률(× k), failBack 그때 돌려주는 비율 · guarUp 합격 보장 환불 비율 +(× k)
  cold: { first: [66, 96], gap: [48, 72], len: [12, 18], warn: 6, lead: 0.25, conv: 0.04, w: { newgrad: 1, public: 1, interview: 1, career: 0 }, pass: 0.05, refund: 0, failRef: 0.3, failBack: 0.5, guarUp: 0.3, freezePass: 0.08, monoGap: 4 },
  // AI가 늘어 비싼 상품부터 안 팔린다: warn 달에 예고, from 달부터 가격대별로 해마다 perYear(× k)씩, 최대 max(× k). conv: 결제 전환에는 이만큼만
  // 버티는 길: 실력이 가격 기준을 over 만큼 넘으면 shield 의 절반, 합격 실적이 살아 있으면(r) 나머지 절반까지 덜 맞는다
  prem: { warn: 38, from: 72, perYear: { low: 0, mid: 0.012, high: 0.03, ultra: 0.048 }, max: { low: 0, mid: 0.09, high: 0.21, ultra: 0.3 }, cap: 0.8, conv: 0.3, shield: 0.5, over: 30 },
  // 전형 변화: warn 달에 예고, from 달부터 자소서 수요가 해마다 perYear(× k)씩 최대 max(× k)까지 새 전형으로 옮겨 간다(w: 분야별 무게)
  // 전형 대응도(0~100)만큼만 새 전형 수요를 받는다. 다 따라가면 bonus 만큼 더 번다. 새 전형 연구 +study~study+2, 새 전형 고객 합격 +passGain, shift 달마다 shiftCut 깎임
  form: { warn: 42, from: 72, perYear: 0.04, max: 0.4, cap: 0.7, w: { newgrad: 1, public: 0.7, interview: 0, career: 0 }, bonus: 0.05, study: 8, passGain: 1.5, shift: [24, 36], shiftCut: 20, target: 80 },
};
if (typeof process !== "undefined" && process.env?.CSCH) { const o = JSON.parse(process.env.CSCH); for (const k of Object.keys(o)) Object.assign(CS_CH[k], o[k]); } // 봇 시험용
// 합격 실적: 최근 1년 합격을 평소 1년(기준)과 견준다. phase: ""(평소) · "cold"(한파 중, 벌점 없음) · "after"(한파 뒤, 한파 직전 기준과 견줌)
export function liveStat(s) {
  const cs = s.cs, L = CS_CH.live, h = cs.passHist || [], sum = (a) => a.reduce((x, y) => x + y, 0);
  const recent = sum(h.slice(-L.win)), avg = h.length ? sum(h) / h.length * 12 : 0;
  let usual = L.tol * Math.max(avg, L.bestW * (cs.passBest || 0));
  let z = 0; for (let i = h.length - 1; i >= 0 && !h[i]; i--) z++; // 합격자 없이 지나간 달 수
  const on = s.t >= L.from && usual >= L.min && h.length >= L.grace;
  let r = usual > 0 ? Math.min(1, recent / usual) : 1;
  const dry = on && usual >= L.dryMin && z >= L.dryFrom ? Math.min(1, (z - L.dryFrom + 1) / L.dryRamp) : 0;
  let pen = on ? L.pen * (1 - r) + L.dryPen * dry : 0, phase = "";
  const cd = cs.cold;
  if (cd?.on) { pen = 0; phase = "cold"; }
  const cr = coldRate(s);
  if (cd && !cd.on && cd.n > 0 && cd.end != null && !cd.healed && cr.ok && s.t >= cd.end && s.t - cd.end < L.postLen) {
    const fade = Math.min(1, (L.postLen - (s.t - cd.end)) / L.postFade), need = Math.max(L.postMinN, (cd.base || 0) * L.postRec / 12), rec = Math.min(1, (cd.pp || 0) / need);
    const p2 = Math.min(L.postMax, L.postPen * Math.max(0, L.postTol - cr.r)) * (cr.n < L.postMinN ? 0.5 : 1) * (1 - rec) * fade;
    if (p2 > pen && p2 >= 0.005) { pen = p2; phase = "after"; r = cr.r; }
  }
  return { recent, usual: Math.round(usual), z, r, on: on || phase === "after", dry, phase, total: cs.passes || 0, mult: Math.max(L.floor, 1 - pen), cold: cr };
}
// 이번(또는 지난) 한파에 받은 고객의 합격률과 한파 직전 평소 합격률. ok: 견줄 수 있음
export function coldRate(s) {
  const cd = s.cs?.cold, n = (cd?.cp || 0) + (cd?.cf || 0), rate = n ? (cd.cp || 0) / n : 0, base = cd?.rate0 || 0;
  return { n, rate, base, r: base > 0 && n > 0 ? Math.min(1.2, rate / base) : 1, ok: base > 0 && n > 0 };
}
function coldCnt(s, p, f) { const cd = s.cs.cold; if (!cd) return; cd.cp = (cd.cp || 0) + p; cd.cf = (cd.cf || 0) + f; }
export const coldOn = (s) => !!s.cs?.cold?.on;
const coldW = (k) => CS_CH.cold.w[k] ?? 1;
// 한파 동안 그 분야 문의 배수(신입 쪽은 늘어난다) · 합격률 감소 · 환불 요구 배수
function coldLeadRaw(k) { return 1 + CS_CH.cold.lead * coldW(k); }
export function coldLead(s, k) { return coldOn(s) ? coldLeadRaw(k) : 1; }
// 시대 사건 '한파(freeze)'가 이미 합격률을 깎고 있으면 둘 중 큰 것만 남게 한다
function coldPass(s, niche) { if (!coldOn(s) || niche === "career") return 0; const C = CS_CH.cold; return Math.max(0, C.pass - (s.era?.freeze ? C.freezePass : 0)); }
const coldRefund = (s, niche) => (coldOn(s) && niche !== "career" ? 1 + CS_CH.cold.refund * CS_CH.k : 1);
// AI로 고가 문의 감소: 지금 내 가격대의 감소폭(cut)과 덜 맞는 이유(sk 실력 · lv 합격 실적, 각 0~1)
export function premStat(s) {
  if (D.CS2_ON) return { k: LP(s), raw: 0, max: 0, sk: 0, lv: 0, sh: 0, cut: 0, perYear: 0 }; // 새 구조: 자소서에는 고가가 없고, 비싼 값은 사람 손이 필요한 전략 상품에만 있다. 가격대로 깎이지 않는다
  const cs = s.cs, P = CS_CH.prem, k = cs.price || "low", K = CS_CH.k, yrs = Math.max(0, (s.t - P.from) / 12);
  const max = Math.min(P.cap, (P.max[k] || 0) * K), raw = Math.min(max, (P.perYear[k] || 0) * K * yrs);
  const sk = clamp((skill(s) - priceNeed(s)) / P.over, 0, 1), st = liveStat(s), lv = st.on ? clamp(st.r, 0, 1) : 0, sh = P.shield * (sk + lv) / 2;
  return { k, raw, max, sk, lv, sh, cut: raw * (1 - sh), perYear: (P.perYear[k] || 0) * K };
}
// 전형 변화: f 자소서에서 빠진 수요 비율 · a 전형 대응도 · open 예고를 본 뒤(연구 가능)
export function formStat(s) {
  const cs = s.cs, F = CS_CH.form, K = CS_CH.k, yrs = Math.max(0, (s.t - F.from) / 12), max = Math.min(F.cap, F.max * K);
  return { f: Math.min(max, F.perYear * K * yrs), max, a: clamp(cs.form?.a || 0, 0, 100), open: !!cs.formSeen, target: F.target };
}
function formX(s, k) { const F = CS_CH.form, st = formStat(s), fw = st.f * (F.w[k] || 0), a = st.a / 100; return fw ? 1 - fw * (1 - a) + F.bonus * (fw / st.max) * a : 1; }
// 새로 온 고객이 새 전형(직무 과제·역량 검사·포트폴리오) 고객인지
function formNew(s, r, k) { const F = CS_CH.form, st = formStat(s), fw = st.f * (F.w[k] || 0), a = st.a / 100; return fw > 0 && a > 0 && r.chance(fw * a / Math.max(0.05, formX(s, k))); }
function formGain(s, v) { const cs = s.cs; cs.form = cs.form || { a: 0 }; cs.form.a = clamp((cs.form.a || 0) + v, 0, 100); }
// 그 분야 문의 배수: AI 대세(신입 쪽 감소)와 고가 문의 감소는 둘 중 큰 것만, 거기에 전형 변화와 한파를 곱한다
function nicheX(s, k) { return Math.min(aiCut(s, k), 1 - premStat(s).cut) * formX(s, k) * coldLead(s, k); }
// 새 행동 '새 전형 연구'(행동력 1): 보드 버튼 data-cspol="f:study" → setPolicy 가 부른다
export function studyForm(s) {
  const cs = s.cs, F = CS_CH.form;
  if (!cs.open) return { ok: false, msg: "개업 후 가능" };
  if (!cs.formSeen) return { ok: false, msg: "아직 전형이 바뀌지 않았어요" };
  if ((s.ap || 0) < 1) return { ok: false, msg: "행동력이 부족해요" };
  if ((cs.form?.a || 0) >= 100) return { ok: false, msg: "지금 전형은 다 따라잡았어요" };
  const g = F.study + (s.st.career >= 100 ? 2 : s.st.career >= 50 ? 1 : 0); s.ap -= 1; formGain(s, g); gainStat(s, "career", 0.2, "cs_form");
  return { ok: true, msg: `새 전형 연구: 전형 대응도 +${g} (지금 ${Math.round(cs.form.a)})` };
}
// 독백 장면. note: [계속]을 누른 뒤 작은 줄로 보이는 숫자 안내(csEvChoose 의 ch_note)
const chStory = (tag, title, text, bg, note) => ({ kind: "story", tag, title, text, bg, onChoose: "cs_ev", ev: "ch_note", chNote: note || [], choices: [{ t: "계속", eff: {}, text: "" }] });
const COLD_MONO = {
  guar: ["보장을 걸어 둔 값", "합격 보장 문구는 내가 썼다. 그때는 자신이 있었다.\n\n지금은 불합격 연락이 올 때마다 통장부터 연다. 약속은 약속이다. 다만 이 겨울이 얼마나 갈지 모르겠다."],
  refund: ["환불 문자를 받은 밤", "밤 11시에 문자가 왔다. \"결국 떨어졌어요. 환불 되나요?\"\n\n답장을 쓰다 지웠다. 자리가 없었다는 말은 변명처럼 들릴 것이다. 내 첨삭이 모자랐던 건지, 자리가 모자랐던 건지 나도 모르겠다."],
  nopass: ["합격 소식이 뜸한 주", "이번 주에는 합격 문자가 한 통도 없다. 일은 지난달보다 많이 했다.\n\n첨삭 파일은 쌓이는데 후기 칸은 그대로다. 열심히 한 것과 붙여 준 것은 다른 일이다."],
  busy: ["문의함이 꽉 찼다", "문의 알림이 아침부터 울린다. 다들 급하다. 급한 사람은 값을 오래 묻지 않는다.\n\n돈은 들어온다. 그런데 이 사람들을 어디로 보내야 하나. 공고 목록은 여전히 짧다."],
};
const FORM_SHIFT = [
  "작년에 정리해 둔 과제 유형이 올해는 안 나왔다. 역량 검사 방식도 바뀌었다고 한다.\n\n따라잡았다 싶으면 한 칸씩 달아난다. 다시 풀어 보는 수밖에 없다.",
  "합격시킨 고객에게 물었더니 올해는 발표까지 시켰다고 한다. 내 자료에는 없는 얘기다.\n\n공부해 둔 것이 낡는 속도가 빨라졌다. 자소서만 보던 때가 편했다.",
  "포트폴리오를 내라는 공고가 문과 직무에도 붙기 시작했다. 양식도 회사마다 다르다.\n\n작년 자료를 열어 봤다. 절반은 다시 써야 한다.",
];
// 달 마감(month)에서 부른다: 달마다 합격 수 기록, 예고 장면들, 한파 예고·시작·진행·끝·회복, 전형 변화
function chMonth(s, r, pass, notes, scenes, fail = 0) {
  const cs = s.cs, L = CS_CH.live, C = CS_CH.cold, P = CS_CH.prem, F = CS_CH.form, K = CS_CH.k;
  if (!cs.passHist) { cs.passHist = []; cs.passT0 = s.t; } // 예전 저장: 지금부터 쌓는다
  cs.passHist.push(pass); if (cs.passHist.length > L.keep) cs.passHist.shift();
  if (!cs.failHist) cs.failHist = []; cs.failHist.push(fail); if (cs.failHist.length > L.keep) cs.failHist.shift(); // 11-27 합격률용: 달마다 불합격 수
  if (cs.cold && !cs.cold.on && cs.cold.end != null && s.t >= cs.cold.end) cs.cold.pp = (cs.cold.pp || 0) + pass; // 한파 뒤에 낸 합격자(회복)
  cs.passBest = Math.max(cs.passHist.slice(-L.win).reduce((a, b) => a + b, 0), (cs.passBest || 0) * (cs.cold?.on ? 1 : L.decay)); // 가장 좋았던 12달(조금씩 잊힌다. 한파 중에는 멈춤)
  if (cs.open && s.t >= L.from && !cs.liveSeen) { cs.liveSeen = true; scenes.push(chStory("컨설팅", "\"작년 합격 사례는 없나요?\"", "상담을 문의하던 사람이 후기 목록을 한참 내리다 묻는다. \"작년 합격 사례는 없나요? 예전 건 좀…\"\n\n답을 고르는 사이 채팅방에서 나갔다. 틀린 말은 아니다. 나라도 작년 것부터 찾아봤을 것이다.", "consult", ["이제부터 최근 1년 합격 실적을 평소와 견줘요", "꾸준히 내면 벌점이 없어요. 쉬면 문의와 결제가 줄어요"])); }
  // ① AI로 고가 문의 감소: 예고 → 본 장면
  if (cs.open && s.t >= P.warn && !cs.premSeen && D.CS2_ON) { cs.premSeen = true; scenes.push(chStory("컨설팅", "\"AI한테 물어보니\"", "상담을 문의하던 사람이 묻는다. \"AI한테 물어보니 이 정도는 나오던데, 자소서 첨삭에 이 값을 내야 하나요?\"\n\n바로 답하지 못했다. 맞춤법과 구조라면 AI도 한다. 자소서를 비싸게 팔 수 없는 이유다. 비싼 값은 AI가 못 하는 일에만 붙는다. 그 사람이 어디에 넣어야 붙는지, 그걸 어떻게 납득시키는지.", "consult", ["자기소개서는 보통 가격까지만 팔아요", "종합·이직·공기업 같은 사람별 전략은 AI 때문에 줄지 않아요"])); }
  if (cs.open && s.t >= P.warn && !cs.premSeen) { cs.premSeen = true; scenes.push(chStory("컨설팅", "\"AI한테 물어보니\"", "상담을 문의하던 사람이 묻는다. \"AI한테 물어보니 이 정도는 나오던데, 180만 원 값을 하나요?\"\n\n바로 답하지 못했다. 맞춤법과 구조라면 AI도 한다. 내가 주는 것이 그것뿐이라면 저 말이 맞다. 비싼 상품부터 설명이 길어지겠다.", "consult", ["7년 차부터 가격대가 높을수록 문의와 결제가 줄어요", "실력이 가격 기준을 넉넉히 넘거나 합격 실적이 살아 있으면 덜 맞아요"])); }
  if (cs.open && s.t >= P.from && !cs.premOn && !scenes.length && premStat(s).perYear > 0) { cs.premOn = true; const ps = premStat(s); scenes.push(chStory("컨설팅", "비싼 것부터 안 팔린다", "견적을 보내면 답이 없다. 싼 상품 문의는 그대로인데 비싼 쪽만 조용하다.\n\n값을 내릴까. 아니면 AI가 못 주는 것을 더 분명히 보여 줘야 하나. 합격시킨 사람들 말고는 내세울 것이 없다.", "consult", [`${D.CS_PRICE[ps.k].n} 가격대: 문의 해마다 −${Math.round(ps.perYear * 100)}%, 최대 −${Math.round(ps.max * 100)}%`, "저가는 줄지 않아요", "실력과 합격 실적으로 절반까지 덜 맞아요"])); }
  // ② 전형 변화: 예고 → 본 장면 → 2~3년마다 또 바뀜
  if (!cs.form) cs.form = { a: 0, n: 0 };
  const fm = cs.form;
  if (cs.open && s.t >= F.warn && !cs.formSeen) { cs.formSeen = true; scenes.push(chStory("뉴스", "자소서가 없는 전형", "뉴스 자막이 지나간다. '대형 그룹, 자소서 폐지하고 직무 과제 전형 도입.'\n\n한 곳뿐이다. 아직은. 그런데 내가 파는 것은 자소서다. 과제 전형은 나도 풀어 본 적이 없다.", "home", ["7년 차부터 자소서 수요가 해마다 조금씩 새 전형으로 옮겨 가요", "컨설팅 화면의 [새 전형 연구]로 전형 대응도를 올려 두세요"])); }
  if (cs.open && s.t >= F.from + 2 && cs.formSeen && !cs.formOn && !scenes.length) { cs.formOn = true; scenes.push(chStory("컨설팅", "묻는 것이 달라졌다", "이번 시즌 공고를 훑었다. 자소서 칸이 없는 공고가 눈에 띄게 늘었다. 과제, 역량 검사, 포트폴리오.\n\n문의하는 사람은 그대로 있다. 다만 묻는 것이 달라졌다. \"과제 전형도 봐 주시나요?\" 본 적이 없다고는 말하지 못했다.", "consult", [`자소서 수요 해마다 −${Math.round(F.perYear * K * 100)}%, 최대 −${Math.round(Math.min(F.cap, F.max * K) * 100)}%`, `전형 대응도 ${Math.round(fm.a)}: 대응도만큼만 새 전형 문의를 받아요`])); }
  if (s.t >= F.from) {
    if (fm.shiftT == null) fm.shiftT = Math.max(s.t, F.from) + r.int(F.shift[0], F.shift[1]);
    else if (s.t >= fm.shiftT) { fm.shiftT = s.t + r.int(F.shift[0], F.shift[1]); fm.a = Math.max(0, (fm.a || 0) - F.shiftCut); fm.n = (fm.n || 0) + 1; if (D.CSDESK_ON) dkShake(s, notes); if (D.CS2_ON && cs.c2) cs.c2.und = Math.max(0, (cs.c2.und || 0) * (1 - B2.und.shift)); if (cs.open) scenes.push(chStory("컨설팅", "전형이 또 바뀌었다", FORM_SHIFT[fm.n % FORM_SHIFT.length], "consult", [`전형 대응도 −${F.shiftCut} (지금 ${Math.round(fm.a)})`, "새 전형 연구로 다시 따라가야 해요"])); }
  }
  // 채용 한파
  if (!cs.cold) cs.cold = { at: Math.max(r.int(C.first[0], C.first[1]), s.t + r.int(C.warn + 2, 30)), len: r.int(C.len[0], C.len[1]), warned: false, on: false, n: 0 };
  const cd = cs.cold, up = Math.round(C.lead * 100), pp = Math.round(C.pass * 100);
  if (!cd.on && !cd.warned && s.t >= cd.at - C.warn) {
    cd.warned = true;
    if (cs.open) scenes.push(chStory("뉴스", "대기업 공채 축소", "저녁 뉴스 자막이 지나간다. '주요 대기업, 신입 공채 절반으로 줄인다.'\n\n문의함이 바빠지겠다. 반가워야 하는데, 반갑지가 않다. 자리가 줄면 내가 붙여 줄 수 있는 사람도 준다.", "home", [`약 ${Math.max(1, cd.at - s.t)}달 뒤 채용 한파`, `신입 쪽 문의 +${up}% · 합격률 −${pp}%p`, "환불 요구가 늘어요. 합격 보장을 걸어 뒀다면 더 아파요"]));
  }
  if (!cd.on && s.t >= cd.at) {
    const h = cs.passHist; cd.on = true; cd.end = s.t + cd.len; cd.n = (cd.n || 0) + 1; cd.healed = false; cd.hurt = false; cd.monoT = s.t; cd.monoK = "";
    cd.base = Math.max(h.length ? h.reduce((a, b) => a + b, 0) / h.length * 12 : 0, h.length >= L.win ? h.slice(-L.win).reduce((a, b) => a + b, 0) * 0.8 : 0); // 한파 직전의 평소 1년 합격자 수(회복 속도의 기준)
    { const hp = h.reduce((a, b) => a + b, 0), hf = (cs.failHist || []).reduce((a, b) => a + b, 0); cd.rate0 = hp + hf >= 10 && (cs.failHist || []).length >= 6 ? hp / (hp + hf) : (cs.passes || 0) + (cs.fails || 0) >= 10 ? cs.passes / (cs.passes + cs.fails) : 0; cd.cp = 0; cd.cf = 0; cd.pp = 0; } // 한파 직전 평소 합격률(고정) · 한파 고객 합격·불합격 · 한파 뒤 합격자
    if (cs.open) { scenes.push(chStory("컨설팅", "채용 한파가 왔다", "채용 한파가 왔다. 문의는 오히려 늘었다. 다들 돈을 주고서라도 붙어야 하니까.\n\n다만, 잘 보낼 자신이 조금 떨어진다. 일단 서류라도 붙여야 면접에서 승부를 볼 텐데…", "consult", [`채용 한파 약 ${cd.len}달`, `신입 쪽 문의 +${up}% · 합격률 −${pp}%p · 환불 요구 ↑`, "떨어지는 사람이 많으면 한파 뒤에 문의가 빠져요"])); log(s, "채용 한파가 시작됐다.", "work"); }
  } else if (cd.on && s.t >= cd.end) {
    cd.on = false; cd.warned = false; cd.at += r.int(C.gap[0], C.gap[1]); if (cd.at < s.t + C.warn + 2) cd.at = s.t + r.int(C.gap[0], C.gap[1]); cd.len = r.int(C.len[0], C.len[1]);
    const st = liveStat(s), d = Math.round((1 - st.mult) * 100);
    if (d >= 3) cd.hurt = true; else cd.healed = true;
    const rateChip = st.cold && st.cold.ok ? `한파 합격률 ${Math.round(st.cold.rate * 100)}% · 평소 ${Math.round(st.cold.base * 100)}%` : "한파 때 결과가 난 신입 고객이 적어 합격률을 따지지 않았어요"; // 11-27 QA: 고객 0명·기록 부족이면 '0% · 평소 0%'가 나왔다
    if (cs.open) { scenes.push(cd.hurt
      ? chStory("컨설팅", "한파가 지나갔다", "한파가 지나갔다. 문의함이 조용하다.\n\n그 겨울에 붙여 준 사람이 적었다. 후기를 못 모았으니 당연한 일이다. 다시 한 명씩 붙여 보내는 수밖에 없다.", "consult", [rateChip, `문의와 신뢰 −${d}%`, "합격자를 내면 회복돼요"])
      : chStory("컨설팅", "한파가 지나갔다", "버텼다. 붙은 사람보다 못 붙여 준 사람 이름이 더 오래 남는다.\n\n그래도 그 겨울에 붙여 보낸 사람들이 후기를 남겨 줬다. 문의함은 조용해지지 않았다.", "consult", [rateChip, (st.cold && st.cold.ok ? "한파에도 합격률을 지켜 내서 문의가 빠지지 않았어요" : "문의는 빠지지 않았어요")])); log(s, "채용 한파가 끝났다.", "work"); }
  } else if (cd.on && cs.open && !scenes.length && s.t - (cd.monoT ?? (cd.monoT = s.t)) >= C.monoGap) {
    // 한파 진행 중 독백(돌려 쓴다): 보장 환불 → 환불 요구 → 합격 뜸함 → 문의 몰림
    const cand = [cs.guar && cs.gRefN ? "guar" : "", cs.refunds || cs.coldRefM ? "refund" : "", pass === 0 ? "nopass" : "", "busy", "nopass", "refund"].filter(Boolean), k = cand.find((x) => x !== cd.monoK) || "busy", m = COLD_MONO[k];
    cd.monoT = s.t; cd.monoK = k; scenes.push(chStory("컨설팅", m[0], m[1], k === "busy" ? "consult" : "home", [`채용 한파 ${Math.max(0, cd.end - s.t)}달 남음`]));
  }
  // 한파 뒤 회복(배율이 1로 돌아온 달)
  if (!cd.on && cd.hurt && !cd.healed) { const st = liveStat(s); if (st.mult >= 0.995) { cd.healed = true; cd.hurt = false; if (cs.open && st.phase !== "after" && s.t - (cd.end ?? s.t) < L.postLen) scenes.push(chStory("컨설팅", "다시 합격 문자가 온다", "다시 합격 문자가 온다. 후기 칸이 채워진다.\n\n문의함도 따라서 시끄러워졌다. 겨울에 못 붙여 준 이름들은 지워지지 않는다. 그래도 다음 사람은 붙여 보냈다.", "consult", ["한파 뒤 문의 감소가 풀렸어요"])); } }
  if (cs.open && s.cal === 1) {
    const st = liveStat(s), d = Math.round((1 - st.mult) * 100);
    if (d >= 5) notes.push(st.phase === "after" ? `컨설팅: 한파 때 합격률이 ${Math.round(st.cold.rate * 100)}%로 내려가 후기가 덜 모였어요. 문의와 신뢰 −${d}%. 합격자를 내면 회복돼요.` : `컨설팅: 최근 1년 합격 ${st.recent}명 · 평소 1년 ${st.usual}명${st.z >= L.dryFrom ? ` · ${st.z}달째 합격자 없음` : ""}. 최근 실적이 평소만 못해 문의와 신뢰가 ${d}% 줄었어요. 다시 합격자를 내면 돌아와요.`);
    if (cd.on) notes.push(`컨설팅: 채용 한파 ${Math.max(0, cd.end - s.t)}달 남았어요. 문의는 몰리지만 떨어지는 사람이 많으면 한파 뒤에 문의가 빠져요.`);
    const ps = premStat(s); if (ps.cut >= 0.05) notes.push(`컨설팅: AI가 늘어 ${D.CS_PRICE[ps.k].n} 가격대 문의가 ${Math.round(ps.cut * 100)}% 줄었어요. 저가는 줄지 않고, 실력과 합격 실적이 받쳐 주면 덜 맞아요.`);
    const fs = formStat(s); if (fs.f >= 0.05 && fs.a < fs.target) notes.push(`컨설팅: 자소서 수요가 ${Math.round(fs.f * 100)}% 새 전형으로 옮겨 갔어요. 전형 대응도 ${Math.round(fs.a)}. 새 전형 연구로 따라가면 되찾아요.`);
  }
  cs.coldRefM = 0;
}
export function init() {
  return { open: false, niche: null, niches: [], nick: null, price: "low", reviews: 0, passes: 0, fails: 0, clients: 0, friends: 0,
    queue: [], outcomes: [], ch: { kmong: { on: false, q: 0 }, blog: { posts: 0, idx: 0, lastT: -99 }, insta: { f: 0 }, youtube: { subs: 0, videos: 0 }, kakao: { m: 0 } },
    ads: 0, template: 0, vod: { prog: 0, n: 0, income: 0 }, lv: 1, offers: 0, refer: 0, revHist: [], monthRev: 0, leads: 0, conv: 0, src: {}, evT: -99, groupT: -1, seminarT: -1, seq: 0, newThisMonth: 0,
    guar: 0, mask: "name", maskSeen: false, guarSeen: false, leakT: -99, leakN: 0, lectN: 0, bidT: -99, leave: 0, gRef: 0, gRefN: 0, gRefAll: 0 };
}
export const entrySteps = (s) => {
  const cs = s.cs;
  return [
    { k: "career", n: "직무 지식(커리어 20 이상)", done: s.st.career >= 20, hint: "스터디카페에서 커리어 공부" },
    { k: "niche", n: "포지션 정하기", done: !!cs.niche, hint: "컨설팅 화면에서 고르기" },
    { k: "nick", n: "활동명 정하기(실명/닉네임)", done: !!cs.nick, hint: "실명은 신뢰↑ 눈치↑" },
    { k: "friends", n: "지인 무료 첨삭으로 첫 후기 3개", done: cs.reviews >= 3, hint: `지금 후기 ${Math.floor(cs.reviews)}개` },
    { k: "channel", n: "판매 채널 열기(크멍 입점 또는 블로그 첫 글)", done: cs.ch.kmong.on || cs.ch.blog.posts > 0, hint: "온라인 → 크멍 / 집 → 블로그" },
  ];
};
export function setNiche(s, k) { const n = D.NICHES[k]; if (!n) return { ok: false }; if (n.req.career && s.st.career < n.req.career) return { ok: false, msg: `커리어 ${n.req.career} 필요` }; if (n.req.years && s.co.years < n.req.years) return { ok: false, msg: `회사 경력 ${n.req.years}년 필요` };
  if (D.CS2_ON) { const why = c2NicheWhy(s, k); if (why) return { ok: false, msg: why }; }
  if (!s.cs.niche) { s.cs.niche = k; s.cs.niches = [k]; return { ok: true, msg: `포지션: ${D.CS2_ON ? c2NicheN(k) : n.n}` }; }
  if (s.cs.niches.includes(k)) return { ok: false, msg: "이미 하고 있음" };
  if (s.cs.lv < 3) return { ok: false, msg: "포지션 추가는 Lv3부터" };
  if (k === "career" && (s.cs.passes || 0) < D.CS_CAREER_PASS) return { ok: false, msg: `경력 이직은 합격자 ${D.CS_CAREER_PASS}명부터(지금 ${s.cs.passes || 0}명)` }; // v4.28 히든 길
  s.cs.niches.push(k); return { ok: true, msg: `포지션 추가: ${D.CS2_ON ? c2NicheN(k) : n.n}` };
}
// 닉네임(11-24): 정해 둔 다섯 개 중에서 고른다(s.cs.nickK). 숫자 효과는 같고, 닉네임마다 작은 이야기가 따라온다(engine/extras.js)
export const NICKS = (EXTRAS && EXTRAS.nicks) || [];
export const nickOf = (s) => (s.cs?.nick === "nick" ? NICKS.find((n) => n.k === s.cs.nickK) || null : null);
export const nickName = (s) => nickOf(s)?.n || "";
export function setNick(s, k, nk) {
  s.cs.nick = k;
  if (k === "nick") { if (nk && NICKS.some((n) => n.k === nk)) s.cs.nickK = nk; else if (!nickOf(s)) s.cs.nickK = NICKS[0]?.k; }
  return { ok: true, msg: k === "real" ? "실명으로 활동: 신뢰 +, 회사 눈치 ×1.4" : `닉네임 '${nickName(s)}'${((w) => { const ch = w.charCodeAt(w.length - 1), f = (ch - 0xac00) % 28; return f && f !== 8 ? "으로" : "로"; })(nickName(s) || "가")} 활동` };
}
export function setPrice(s, k) { const p = D.CS_PRICE[k];
  if (D.CS2_ON) { if (!p) return { ok: false, msg: "" }; if (k === "ultra") return { ok: false, msg: "최고가는 종합·이직·공기업에만 있어요" }; if (D.CSDESK_ON && k !== "low" && s.cs.open && deskStage(s) < 2) return { ok: false, msg: "보통 가격은 2단계 「이름 알리기」부터 받을 수 있어요" }; if (k === "high" && !s.cs.niches.includes("interview")) return { ok: false, msg: "자기소개서는 보통까지만 팔아요. 프리미엄은 면접부터예요" }; if (p.req && s.cs.reviews < p.req) return { ok: false, msg: `후기 ${p.req}개부터` }; s.cs.price = k; return { ok: true, msg: k === "high" ? "가격: 면접 프리미엄(사람별 간이 전략) · 자기소개서는 보통" : `가격: ${C2D.TIER_N[k]}` }; } if (p.req && s.cs.reviews < p.req) return { ok: false, msg: `후기 ${p.req}개부터` }; s.cs.price = k; return { ok: true, msg: `가격: ${p.n}` }; }
// ───────── 11-25 대표: 마케팅 대행 ─────────
// 표준 가격부터는 마케팅 대행이 꼭 필요하다(SEO 최적화 + 블로그·인별 주 4회 발행). 저가일 땐 없어도 된다.
// 대행사 다섯 곳, 월 60·80·100만(물가 반영). 취업(신입 자소서·면접·공기업)과 이직(경력 이직)을 얼마나 아는지 등급이 따로다.
// 등급은 그 분야 문의에 곱한다. 표준 이상인데 대행이 없으면 문의가 크게 준다(none). 커리어노트 마케팅에는 브랜드 마케터 서다인이 있다(사건 셋)
export const CS_AGENCY = {
  list: {
    cn: { n: "커리어노트 마케팅", fee: 80, job: "A", move: "B", d: "취업 카페 운영진 출신이 차린 곳. 신입 검색어는 꿰고 있다. 담당은 브랜드 마케터 서다인", mk: 1 },
    fj: { n: "퍼스트잡 컴퍼니", fee: 100, job: "S", move: "A", d: "현직 인사담당자 출신 에디터가 직접 쓴다. 비싸다" },
    hs: { n: "하이어링 스튜디오", fee: 80, job: "B", move: "A", d: "헤드헌터 고객이 많아 경력 이직 글에 강하다" },
    tb: { n: "탑블로그랩", fee: 60, job: "B", move: "C", d: "체험단 출신. 신입 검색어는 아는데 이직은 모른다" },
    gb: { n: "글밭 콘텐츠", fee: 60, job: "C", move: "B", d: "글은 매일 올라오는데 취업을 모른다. 가끔 엉뚱한 글이 나간다", oops: 0.1 },
  },
  grade: { S: 1.25, A: 1.12, B: 1, C: 0.85 }, none: 0.55, per: 4, // per: 주 몇 회 발행
};
export const agOf = (s) => CS_AGENCY.list[s.cs?.agency] || null;
export const agFee = (s) => { const a = agOf(s); return a ? Math.round(a.fee * SYN.pi(s)) : 0; };
export const agNeed = (s) => (s.cs.price !== "low" || (D.CS2_ON && c2Any(s))) && !(D.CSDESK_ON && s.cs.open && (deskStage(s) < 4 || s.t - (dkOf(s).s4t ?? -99) < DESK_BAL.agGrace)); /* 11-29 보드 재정비: 광고·대행은 4단계부터(오른 뒤 agGrace 달은 봐준다) */ // 표준부터(새 구조: 전략 상품을 팔아도)
export function agGrade(s, k) { const a = agOf(s); if (!a) return null; return s.cs.agency === "cn" && s.cs.agGone && k !== "career" ? "B" : k === "career" ? a.move : a.job; }
export function agMult(s, k) { const a = agOf(s); if (!a) return agNeed(s) ? CS_AGENCY.none : 1; return CS_AGENCY.grade[agGrade(s, k)] * (s.cs.agOops === s.t ? 0.8 : 1) * (s.cs.agBoost && s.t <= s.cs.agBoost.until ? 1 + s.cs.agBoost.x : 1); }
export function setAgency(s, id) {
  if (id && !CS_AGENCY.list[id]) return { ok: false, msg: "없는 대행사예요" };
  const was = s.cs.agency; s.cs.agency = id || null; if (id && id !== was) { s.cs.agT = s.t; s.cs.agMk = 0; }
  return { ok: true, msg: id ? `마케팅 대행: ${CS_AGENCY.list[id].n} (월 ${won(agFee(s))}, 주 ${CS_AGENCY.per}회)` : D.CSDESK_ON ? "마케팅 대행 해지. 브랜드 단계에서는 문의가 크게 줄어요" : "마케팅 대행 해지. 표준 가격부터는 문의가 크게 줄어요" };
}
export const agLine = (a, s) => `${a.n} · 월 ${s ? won(Math.round(a.fee * SYN.pi(s))) : a.fee + "만"} · 취업 ${a.job} · 이직 ${a.move}`; // 12-05 전체 점검 ②-8: s 를 넘기면 실제 청구액(물가 반영, agFee 와 같은 식)으로 쓴다. 안 넘기면 예전처럼 기준 값
export function agencyScene(s) {
  const L = Object.entries(CS_AGENCY.list);
  return { kind: "event", tag: "투잡", title: "마케팅 대행사를 고를 때", onChoose: "cs_ag", ag: "pick", bg: "cowork", best: [], noLead: true /* 12-12 글의 "헤드헌터 고객"을 사람으로 읽어 무대에 세우던 것 */,
    text: `${D.CSDESK_ON ? "이름이 알려지자 문의가 같은 급의 다른 코치들 쪽으로 흩어진다." : "가격을 표준으로 올리자 문의가 같은 값의 다른 코치들 쪽으로 흩어진다."} 혼자 블로그 하나로는 검색 첫 장에 못 남는다. 대행사 다섯 곳에서 제안서가 왔다. 모두 SEO와 블로그·인별을 주 ${CS_AGENCY.per}회 올려 준다. 다른 건 취업과 이직을 얼마나 아느냐다.\n\n${L.map(([, a]) => `· ${a.n}: ${a.d}`).join("\n")}`,
    choices: [...L.map(([k, a]) => ({ t: agLine(a, s) /* 12-12 견줄 것(월 값·취업·이직 등급)을 선택지에 */, eff: {}, text: `${jo(a.n, "과", "와")} 계약했다. 다음 달부터 글이 올라간다.` })), { t: "아직은 직접 한다", eff: { mental: -1 }, text: D.CSDESK_ON ? "밤마다 블로그를 붙잡기로 했다. 이 단계에서는 문의가 반쯤 줄 것이다." : "밤마다 블로그를 붙잡기로 했다. 표준 가격에서는 문의가 반쯤 줄 것이다." }] };
}
// 서다인(커리어노트 마케팅 브랜드 마케터) 사건 셋: 계약 다음 달 첫 미팅 · 4달째 제목 다툼 · 9달째 이직 고민
const MK_EV = [
  { at: 1, title: "커리어노트 마케팅 · 첫 미팅", text: "회의실에 들어온 담당자가 명함을 내민다. 브랜드 마케터 서다인. 노트북을 열자마자 내 블로그 글 세 개를 띄운다. {서다인}\"글은 좋은데 검색어가 없어요. 취준생은 '자소서 잘 쓰는 법'이 아니라 '대기업 인사팀 자소서 첫 문장'을 쳐요.\"",
    choices: [{ t: "합격 후기를 숫자로 정리해 넘긴다", eff: { stat: { mkt: 0.5 } }, text: "{서다인}\"이거예요. 숫자는 거짓말을 안 하거든요.\" 첫 달 글 열두 편의 제목이 그 자리에서 정해졌다.", mk: { lead: 0.05, n: 3 } }, { t: "말투만은 내 걸로 해 달라고 한다", eff: { stat: { write: 0.4 } }, text: "{서다인}\"좋아요. 대표님 말투 샘플 다섯 개만 주세요.\" 서다인이 녹음기를 켰다." }] },
  { at: 4, title: "제목 하나로 싸웠다", text: "서다인이 보낸 이번 주 제목은 '이 자소서 첫 문장, 인사팀은 3초 만에 버립니다'. 조회수는 오르는데 댓글에 '낚시'가 섞이기 시작했다. {서다인}\"솔직히 이런 게 클릭돼요. 대표님 결정이에요.\"",
    choices: [{ t: "자극적이어도 간다, 클릭이 먼저다", eff: { mental: -1 }, text: "문의가 확 늘었다. 그만큼 '생각보다 별거 없네요' 후기도 섞였다.", mk: { lead: 0.1, n: 3, rev: -1 } }, { t: "제목은 담백하게, 대신 사례를 앞에", eff: { stat: { write: 0.5 } }, text: "{서다인}\"알겠어요. 대신 사례는 제가 골라요.\" 늘어나는 속도는 느려도 후기가 단단해졌다.", mk: { rev: 1 } }] },
  { at: 9, title: "서다인의 고민", text: "미팅 끝에 서다인이 노트북을 덮는다. {서다인}\"대표님, 사적인 거 하나만요. 대기업 브랜드팀에서 연락이 왔어요. 연봉이 지금의 1.5배예요. 근데 여기서 대표님 같은 분들 키우는 게 재밌기도 하고요.\"",
    choices: [{ t: "가라고, 경력기술서를 같이 봐 준다", eff: { stat: { career: 0.5 } }, text: "두 주 뒤 까톡이 왔다. '붙었어요. 후임한테 대표님 건 특별히 부탁해 놨어요.' 새 담당자는 아직 서툴다. 대신 서다인이 지인 셋을 소개해 줬다.", mk: { leave: 1, refer: 3 } }, { t: "남으면 좋겠다고 솔직히 말한다", eff: {}, text: "{서다인}\"그 말 듣고 싶었나 봐요.\" 서다인은 남았다. 대신 다음 달부터 대행비가 월 10만 원 오른다.", mk: { stay: 1 } }] },
];
export function setAds(s, v) { s.cs.ads = clamp(Math.round(v), 0, 300); }
function checkOpen(s, notes) { if (!s.cs.open && entrySteps(s).every((x) => x.done)) { s.cs.open = true; if (D.CSDESK_ON) { const dk = dkOf(s); dk.sg = 1; dk.sn = 1; } notes?.push("취업컨설팅 개업! 다음 달부터 문의가 들어온다"); log(s, "취업컨설팅을 정식으로 시작했다.", "work"); return true; } return false; }

export function can(s, id, arg) {
  const cs = s.cs;
  if (D.CSDESK_ON) { const w = dkLockWhy(s, id); if (w) return w; } // 11-29 보드 재정비: 단계가 올라야 열리는 행동
  if (id === "cs_friend") { if (!cs.niche) return "포지션을 먼저 정하세요"; if (cs.friends >= 8) return "지인은 이제 다 봐줬다"; return null; }
  if (["cs_blog", "cs_insta", "cs_kakao", "cs_kmong", "cs_youtube", "cs_flyer"].includes(id)) { if (!cs.niche) return "포지션을 먼저 정하세요"; return null; }
  if (id === "cs_work") { if (!cs.queue.length && !(D.CS2_ON && !D.CSDESK_ON && c2Due(s))) return "대기 고객이 없어요"; return null; } // 12-10 책상 판: 첨삭은 대기 고객만(전략 고객 상담은 cs_c2up)
  if (id === "cs_c2up") return D.CS2_ON && c2Due(s) ? null : "이번 달 상담할 전략 고객이 없어요";
  if (id === "cs_soomgo") return cs.open ? null : "개업 후 가능";
  if (id === "cs_seminar") { if (!cs.niche) return "포지션을 먼저 정하세요"; if (cs.reviews < 5) return "후기 5개부터"; if (cs.seminarT === s.t) return "이번 달엔 이미 했어요"; return null; }
  if (id === "cs_lecture") return D.CS2_ON && c2LectOn() ? "강의 제안은 컨설팅 화면에서 값을 보고 골라요" : cs.offers > 0 ? null : `강의 섭외가 와야 해요(후기 ${D.CS_LECT.rev}개 또는 커리어센터 인연)`;
  if (id === "cs_focus") return !cs.queue.length ? "대기 고객이 없어요" : cs.focusH === focusHalf(s) ? `집중 첨삭은 상·하반기에 한 번씩이에요. 지금 효과가 ${focusLeft(s)}달 남았어요` : null;
  if (id === "cs_template") return !cs.open ? "개업 후 가능" : cs.template >= 3 ? "템플릿 완성" : null;
  if (id === "cs_group") { if (!cs.niche) return "포지션을 먼저 정하세요"; if (!(cs.ch.kakao.m >= 150 || cs.reviews >= 25)) return "오픈채팅 150명 또는 후기 25개"; const w = grpWait(s); if (w > 0) return `다음 기수 모집은 ${w}달 뒤예요`; return null; }
  if (id === "cs_vod") return cs.reviews < 20 ? "후기 20개부터" : null;
  if (id === "cs_jstudy") return rpgStudyWhy(s, arg); // 12-14 직무 RPG
  if (id === "cs_care") return MT.ON ? MT.careWhy(s, arg) : "지금은 할 수 없어요"; // 12-19 멘티 장부
  return null;
}
// 컨설팅 × 파티룸: 내 공간에서 하면 효과 +30%, 강의·세미나룸·교육장이면 +60%
function roomBoost(s) { if (!SYN.on(s, "cs_room")) return 1; return s.pr.rooms.some((x) => x.status === "open" && ["lecture", "edu", "study"].includes(x.concept)) ? 1.6 : 1.3; }
// 실력 = 핵심 능력과 커리어의 평균. 가격 단계(레벨 보너스 포함)가 요구하는 실력보다 낮으면 환불·혹평
// AI 대세(11-23): 신입 취업 쪽(자소서·공기업·면접) 문의는 해가 갈수록 줄어든다. 경력 이직은 줄지 않고, 강의를 다닌 만큼 덜 줄어든다
export const CS_AI = { from: 9, perYear: 0.07, floor: 0.4, w: { newgrad: 1, public: 1, interview: 0.6, career: 0 }, lectPer: 0.02, lectMax: 0.1, priceW: 0.35, lectFeeW: 1, lectOfferW: 0.4 }; // lectOfferW: 취업 특강 섭외도 덜 들어오는 정도 // lectFeeW: 강의료도 같이 내려가는 정도(취업 특강 예산이 줄어서) // priceW: 단가도 같이 내려가는 정도(AI 첨삭이 싸져서)
export function aiCut(s, k) { // 그 분야 문의 배수(1 = 그대로)
  if (typeof process !== "undefined" && process.env?.CSAI) Object.assign(CS_AI, JSON.parse(process.env.CSAI)); // 봇 시험용
  const yrs = Math.max(0, s.t / 12 - aiFrom(s)), w = k === "interview" && s.wv?.cs?.path === "b" ? 0 : CS_AI.w[k] ?? 1; // 면접 전문(길 B)을 고르면 면접 코칭은 줄지 않는다
  const cut = Math.min(1 - CS_AI.floor, yrs * CS_AI.perYear) * w * (1 - Math.min(CS_AI.lectMax, (s.cs.lectN || 0) * CS_AI.lectPer));
  return 1 - cut;
}
// 지금 내 분야 평균으로 본 감소 폭(%) · 0이면 영향 없음
// AI 대세가 시작되는 해(11-23): 판마다 8~10년 차 사이(wave.js 가 s.wv._at.cs 에 달 수로 정한다). 아직 안 정해졌으면 기본값
export function aiFrom(s) { const m = s.wv?._at?.cs; return typeof m === "number" ? m / 12 : CS_AI.from; }
export function aiDrop(s) { const ks = s.cs.niches || []; if (!ks.length) return 0; return Math.round((1 - ks.reduce((a, k) => a + aiCut(s, k), 0) / ks.length) * 100); }
export function skill(s) { const k = D.NICHES[s.cs.niche || "newgrad"].stat; return Math.round(s.st[k] * 0.7 + s.st.career * 0.3); } // v4.25: 분야 능력치(대개 글쓰기) 비중을 높임
export function priceNeed(s) { return D.CS_PRICE_NEED[D.CS2_ON ? c2ConvKey(s) : s.cs.price] + (s.cs.lv >= 4 ? 20 : 0) + (s.cs.lv >= 5 ? 15 : 0); }
export const gap = (s) => priceNeed(s) - skill(s);
function capacity(s, boost) { return (2 + Math.floor(s.st.write / 35) + Math.floor(s.cs.template)) * boost * BIG.fullCap(s); }

// ───────── 12-10 그룹 스터디 기수제 ─────────
const GRP = C2D.GRP, POIS = (lam, k) => { let p = Math.exp(-lam), c = p; for (let i = 1; i <= k; i++) { p *= lam / i; c += p; } return Math.min(1, c); }; // P(X ≤ k)
export function grpOf(s) { const cs = s.cs; if (!cs.grp) cs.grp = { tp: "essay", sz: "m", fe: "mid", n: 0, stu: 0, t: -99, fail: 0, last: null }; return cs.grp; }
const grpLvI = (n) => { let i = 0; GRP.lv.forEach((L, k) => { if (n >= L.at) i = k; }); return i; };
function grpWait(s) { const g = grpOf(s); return Math.max(0, g.t + (g.fail ? GRP.retry : GRP.gap) - s.t); }
const grpSeason = (tp, cal) => { const T = GRP.topics[tp]; return T.peak.includes(cal) ? "peak" : T.off.includes(cal) ? "off" : "mid"; };
function grpExp(s, o = {}) { // 기대 지원자 · 1인 회비 · 정원
  const cs = s.cs, g = grpOf(s), P = GRP.pull, tp = o.tp || g.tp, sz = GRP.sizes[o.sz || g.sz], fe = GRP.fees[o.fe || g.fe], L = GRP.lv[grpLvI(g.n)], se = grpSeason(tp, s.cal);
  const base = P.base + Math.min(cs.ch.kakao.m, P.kakaoCap) / P.kakao + Math.min(cs.reviews, P.revCap) / P.rev + (s.fame || 0) / P.fame;
  const lam = base * GRP.season[se] * fe.pull * L.pull * roomBoost(s), per = Math.max(1, Math.round(GRP.topics[tp].fee * sz.x * fe.x * L.price * SYN.pi(s)));
  return { lam, per, cap: sz.cap, se, base };
}
export function grpInfo(s) {
  const cs = s.cs; if (!cs?.open) return null; const g = grpOf(s), E = grpExp(s), li = grpLvI(g.n), L = GRP.lv[li], N = GRP.lv[li + 1];
  const q = (pp) => { let k = 0; while (k < E.cap && POIS(E.lam, k) < pp) k++; return k; }, lo = q(0.1), hi = Math.max(lo, q(0.9)); // 열에 여덟은 이 사이
  const close = POIS(E.lam, GRP.min - 1), full = 1 - POIS(E.lam, E.cap - 1);
  const topics = Object.entries(GRP.topics).map(([k, T]) => ({ k, n: T.n, d: T.d, se: grpSeason(k, s.cal), on: g.tp === k }));
  const sizes = Object.entries(GRP.sizes).map(([k, Z]) => ({ k, n: Z.n, cap: Z.cap, on: g.sz === k, per: grpExp(s, { sz: k }).per }));
  const fees = Object.entries(GRP.fees).map(([k, F]) => ({ k, n: F.n, on: g.fe === k, per: grpExp(s, { fe: k }).per }));
  return { g, E, lo, hi, close, full, rev: [lo < GRP.min ? 0 : lo * E.per, hi * E.per], lv: L, lvI: li, next: N ? { n: N.n, left: N.at - g.n, price: Math.round((N.price / L.price - 1) * 100), pull: Math.round((N.pull / L.pull - 1) * 100) } : null, topics, sizes, fees, wait: grpWait(s), why: can(s, "cs_group") };
}
function grpSet(s, k, v) {
  const g = grpOf(s), M = { tp: GRP.topics, sz: GRP.sizes, fe: GRP.fees }; if (!M[k] || !M[k][v]) return { ok: false, msg: "" };
  g[k] = v; return { ok: true, msg: "" };
}
function grpOpen(s, r) {
  const cs = s.cs, g = grpOf(s), E = grpExp(s), T = GRP.topics[g.tp], Z = GRP.sizes[g.sz], app = r.poisson(E.lam), n = Math.min(Z.cap, app);
  g.t = s.t;
  if (n < GRP.min) { g.fail = 1; g.last = { t: s.t, tp: g.tp, app, n: 0, closed: 1 }; return { lines: [`${T.n} 지원 ${app}명 · ${GRP.min}명이 안 돼 폐강`, "다음 달에 다시 모집할 수 있어요"], msg: g.n ? "공지를 올렸는데 조용했다. 시즌을 잘못 골랐나." : "첫 모집 공고. 알림이 거의 안 울렸다." }; }
  g.fail = 0; const li0 = grpLvI(g.n), fee = n * E.per; g.n++; g.stu += n; g.last = { t: s.t, tp: g.tp, app, n, fee, per: E.per, wait: Math.max(0, app - Z.cap) };
  s.cash += fee; addMoney(s, "inc", "컨설팅", fee); cs.monthRev += fee; cs.clients += n; cs.groupT = s.t;
  for (let i = 0; i < n; i++) cs.outcomes.push({ t: s.t + r.int(1, 3), p: passProb(s, "edit") + GRP.pass + Z.pass - coldPass(s, cs.niche), who: null, price: E.per, prod: "group" });
  cs.reviews += n * GRP.rev; const li1 = grpLvI(g.n), up = li1 > li0 ? GRP.lv[li1] : null;
  if (up) log(s, `그룹 스터디가 '${up.n}' 단계가 됐다`, "work");
  return { lines: [`${g.n}기 ${T.n} ${n}명 모집${app > Z.cap ? ` · 대기 ${app - Z.cap}명` : ""}`, `회비 1인 ${won(E.per)} · +${won(fee)}`, up ? `그룹 스터디 '${up.n}': 회비 +${Math.round((up.price / GRP.lv[li0].price - 1) * 100)}% · 모집 +${Math.round((up.pull / GRP.lv[li0].pull - 1) * 100)}%` : "", `다음 기수 모집은 ${GRP.gap}달 뒤`].filter(Boolean), msg: app > Z.cap ? "마감 공지를 올렸는데도 '다음 기수는 언제예요?' 문의가 왔다." : "단톡방 이름을 '" + g.n + "기'로 바꿨다. 첫 주 과제는 두괄식 한 문장." };
}
// 강의 경험(횟수): 강의 횟수 + 그룹 스터디 기수 × 2
export function lectInfo(s) {
  const cs = s.cs, a = cs.lectN || 0, b = s.cs.grp?.n || 0, x = a + b * C2D.LECT_LV.grp, LV = C2D.LECT_LV.lv; let i = 0; LV.forEach((L, k) => { if (x >= L.at) i = k; });
  return { x, a, b, i, L: LV[i], N: LV[i + 1] || null };
}
export function act(s, r, id, arg, boost = 1) {
  const cs = s.cs, ch = cs.ch;
  const lines = [];
  const viral = (p) => r.chance(p * mod(s, "viralMult", 1));
  if (id === "cs_jstudy") return rpgStudy(s, arg); // 12-14 직무 RPG(스위치를 켤 때만 등록된 행동)
  if (id === "cs_care") return MT.careAct(s, arg); // 12-19 멘티 장부: 멘티 챙기기(엔진 난수를 쓰지 않는다)
  if (id === "cs_friend") {
    cs.friends++;
    const ok = r.chance(clamp(0.5 + (s.st.write - 30) / 40, 0.15, 0.95));
    cs.reviews += ok ? 1 : 0.4; gainStat(s, "write", 0.3);
    const opened = checkOpen(s, lines);
    return { lines: [ok ? "후기 +1 (\"선배 덕분에 서류 붙었어요\")" : "후기 +0.4 (\"음... 고마워요\")", ...lines], msg: "후배 자소서 4문항. 두괄식부터 다시 잡았다." + (opened ? " 이제 진짜 시작이다." : "") };
  }
  if (id === "cs_focus") {
    const sc = clamp(+arg || 0, 0, 3); cs.focus = sc; cs.focusT = s.t; cs.focusH = focusHalf(s); let cap = capacity(s, boost) + sc; let done = 0, earned = 0;
    while (cap > 0 && cs.queue.length) { const q = cs.queue[0]; const use = Math.min(cap, q.left); q.left -= use; cap -= use; if (q.left <= 0) { cs.queue.shift(); done++; earned += finishClient(s, r, q); } }
    if (sc === 3) cs.reviews += 1; gainStat(s, D.NICHES[cs.niche].stat, 0.4 * (sc + 1));
    return { lines: [`첨삭 실력 ${sc}/3`, `고객 ${done}명 완료 +${won(earned)}`, sc >= 2 ? `${FOCUS.months}달 동안 합격률 +, 환불 위험 −` : sc ? `${FOCUS.months}달 동안 합격률 조금 +` : "대충 봤다는 느낌이 남았다", sc === 3 ? "후기 +1" : ""].filter(Boolean), msg: sc === 3 ? "\"선생님 진짜 사람이 봐 준 느낌이에요.\"" : sc ? "고칠 건 고쳤다. 아쉬운 데도 있다." : "고객이 고개를 갸웃했다." };
  }
  if (id === "cs_c2up" && D.CS_HANDS_ON) { const mg = MT.ON && boost !== 1 && s.mgT?.cs === s.t && cs.mgU !== s.t ? clamp(boost, 0.7, 1.5) : 1; if (MT.ON && s.mgT?.cs === s.t) cs.mgU = s.t; /* 12-19 큰 일(미니게임)을 상담으로 넘긴 달: 그 한 번의 상담 손이 ×0.7~1.5. 그달의 큰 일은 한 번만 쓴다(cs.mgU) */
    const x = c2UpOne(s, mg), ap = c2UpAp(s); gainStat(s, "talk", 0.2); return { lines: [...(mg > 1 ? ["큰 일을 넘긴 달이라 이번 상담은 더 많이 챙겼어요"] : mg < 1 ? ["큰 일에 치여 이번 상담은 덜 챙겼어요"] : []), x.n ? `전략 고객 ${x.n}명 이번 달 상담 끝` : "최고가 고객 상담 절반", ap ? `이번 달 남은 상담 ⚡${ap}` : "이번 달 상담을 다 챙겼어요"], msg: x.n ? "이번 주에 넣은 곳과 다음 주에 넣을 곳을 같이 짚었다." : "두 시간 통화로 절반을 왔다. 남은 절반은 모의 면접이다." }; } // 12-16 고객마다 손이 든다
  if (id === "cs_c2up") { const x = c2Upkeep(s, 1e9); gainStat(s, "talk", 0.2); return { lines: [`전략 고객 ${x.n}명 이번 달 상담`, "못 챙긴 달이 쌓이지 않아요"], msg: x.n >= 4 ? `통화 ${x.n}건을 몰아서 했다. "이번 주에 어디 넣으셨어요?"만 ${x.n}번.` : "이번 주에 넣은 곳과 다음 주에 넣을 곳을 같이 짚었다." }; } // 12-10 대표 "첨삭 한 번에 되기도 하고 안 되기도": 전략 고객 상담을 책상에서 떼어 한 번에
  if (id === "cs_work" && MT.ON && s.mgT?.cs === s.t) cs.mgU = s.t; /* 12-19 그달의 큰 일을 첨삭에 썼으면 상담에는 다시 안 붙는다 */
  if (id === "cs_work" && D.CSDESK_ON) return deskOpen(s, r, boost); // 11-28 첨삭 책상: 칸 수가 먼저 보이고 고객마다 처방을 고른다
  if (id === "cs_work") {
    let cap = capacity(s, boost); let done = 0, earned = 0; const names = [];
    let c2n = 0; if (D.CS2_ON) { const x = c2Upkeep(s, cap); cap = x.cap; c2n = x.n; } // 전략 고객 이번 달 상담부터
    while (cap > 0 && cs.queue.length) {
      const q = cs.queue[0]; const use = Math.min(cap, q.left); q.left -= use; cap -= use;
      if (q.left <= 0) { cs.queue.shift(); done++; earned += finishClient(s, r, q); if (q.who) names.push(CHAR[q.who].name); }
    }
    gainStat(s, D.NICHES[cs.niche].stat, 0.5 + mod(s, "workGrow", 0), "cs_work"); /* v4.28c 곡선·월 상한을 거친다 */
    s.mental = clamp(s.mental + mod(s, "csWorkMental", 0), 0, 100);
    return { lines: [c2n ? `전략 고객 ${c2n}명 이번 달 상담` : "", `고객 ${done}명 완료`, `+${won(earned)}`, cs.queue.length ? `남은 대기 ${cs.queue.length}명` : "대기 0명"].filter(Boolean), msg: names.length ? `${names.join(", ")}님 자료도 끝냈다.` : "밤 12시, 첨삭 파일 이름에 '_최종_진짜최종'." };
  }
  if (id === "cs_blog") {
    ch.blog.posts++; ch.blog.lastT = s.t;
    let g = (2 + s.st.write / 25) * mod(s, "blogMult", 1) * boost * (1 + helperPower(s, "cs_writer") * 0.3);
    if (D.CSDESK_ON) { const bv = dkBurst(s, "blog"); if (bv) { g += bv; lines.push(`공채 시즌 글 3편 완성 → 검색 상위 노출! 검색 지수 +${bv}`); } } else
    if (viral(0.03)) { g += 15; lines.push("검색 상위 노출! 방문자 폭증"); }
    ch.blog.idx += g; gainStat(s, "write", 0.2); s.mental = clamp(s.mental + mod(s, "soloMental", 0), 0, 100);
    checkOpen(s, lines);
    const bMsg = r.pick(["「자소서 두괄식, 첫 문장이 전부다」", "「면접관이 지원동기를 묻는 진짜 이유」", "「중고신입, 경력은 이렇게 쓴다」", "「공기업 NCS 자소서 3가지 함정」"]), bT = MT.ON ? MT.post(s, "blog", { burst: lines.some((x) => x.includes("상위 노출")) }) : ""; /* 12-19 멘티 장부: 올린 글의 제목을 적어 둔다(블로그 화면) */
    return { lines: [`블로그 글 ${ch.blog.posts}개 · 검색 지수 ${Math.round(ch.blog.idx)}`, ...lines], msg: bT ? `「${bT}」` : bMsg };
  }
  if (id === "cs_insta") {
    let g = (15 + (s.st.sense + s.st.mkt) / 4) * mod(s, "snsMult", 1) * boost * (1 + helperPower(s, "cs_design") * 0.3);
    if (D.CSDESK_ON) { const bv = dkBurst(s, "insta"); if (bv) { g += bv; lines.push(`넉 달 연속 연재 → 릴스 터짐! 팔로워 +${bv}`); } } else
    if (viral(0.04)) { g += 500; lines.push("릴스 터짐! 팔로워 +500"); }
    ch.insta.f += Math.round(g); gainStat(s, "mkt", 0.4); gainStat(s, "sense", 0.2);
    const iT = MT.ON ? MT.post(s, "ig", { burst: lines.some((x) => x.includes("터짐")) }) : "";
    return { lines: [`팔로워 ${ch.insta.f.toLocaleString()}`, ...lines], msg: iT ? `카드뉴스 8장. 첫 장은 「${iT}」. 이 한 줄만 30분 고민했다.` : "카드뉴스 8장. 첫 장 제목만 30분 고민했다." };
  }
  if (id === "cs_youtube") {
    ch.youtube.videos++;
    let g = (20 + s.st.talk * 2) * Math.exp(0.6 * r.normal()) * mod(s, "snsMult", 1) * boost * (1 + helperPower(s, "cs_video") * 0.5);
    if (D.CSDESK_ON) { const bv = dkBurst(s, "yt"); if (bv) { g += bv; lines.push(`시리즈 5편 완성 → 알고리즘 탔다! 구독자 +${bv.toLocaleString("ko-KR")}`); } } else
    if (viral(0.05)) { g += 3000; lines.push("알고리즘 탔다! 구독자 +3,000"); }
    ch.youtube.subs += Math.round(g); gainStat(s, "talk", 0.5); gainStat(s, "charm", 0.3);
    const e = applyEff(s, { eye: 6 }); lines.push(...e);
    const yT = MT.ON ? MT.post(s, "yt", { burst: lines.some((x) => x.includes("알고리즘")) }) : "";
    return { lines: [`구독자 ${ch.youtube.subs.toLocaleString()}`, ...lines], msg: yT ? `「${yT}」 썸네일에 얼굴이 크게 나왔다.` : "\"면접관 출신이 알려주는...\" 썸네일에 얼굴이 크게 나왔다." };
  }
  if (id === "cs_kakao") {
    const g = Math.round((12 + s.st.talk / 5) * mod(s, "kakaoMult", 1) * boost);
    ch.kakao.m += g; gainStat(s, "talk", 0.3);
    return { lines: [`오픈채팅 ${ch.kakao.m.toLocaleString()}명 (+${g})`], msg: "\"오늘 공고 정리\" 공지를 올렸다. 알림이 300개." };
  }
  if (id === "cs_kmong") {
    if (!ch.kmong.on) { ch.kmong.on = true; ch.kmong.q = Math.round(25 + (s.st.sense + s.st.mkt) / 4); checkOpen(s, lines); return { lines: ["크멍 입점 완료", `상세페이지 품질 ${ch.kmong.q}`, ...lines], msg: "같은 카테고리에 후기 300개짜리 판매자가 줄지어 있다. 내 상품은 7페이지." }; }
    ch.kmong.q = clamp(ch.kmong.q + (5 + s.st.sense / 20) * mod(s, "kmongMult", 1) * boost * (1 + helperPower(s, "cs_design") * 0.3), 0, 200);
    return { lines: [`상세페이지 품질 ${Math.round(ch.kmong.q)}`], msg: "합격 후기 캡처를 상세페이지 맨 위로 올렸다." };
  }
  if (id === "cs_soomgo") { const n = D.CSDESK_ON ? dkGauge(s, "soomgo", 1.6 * boost + Math.exp(-1.6 * boost), 1) : Math.max(1, r.poisson(1.6 * boost)); for (let i = 0; i < n; i++) addClient(s, r, "숨꼬"); return { lines: [`견적 수락 ${n}명`, `대기 ${cs.queue.length}명`], msg: "견적 10개를 보내고 답장을 기다렸다." }; }
  if (id === "cs_flyer") {
    const n = D.CSDESK_ON ? dkGauge(s, "flyer", 1.1 * boost) : r.poisson(1.1 * boost); for (let i = 0; i < n; i++) addClient(s, r, "대학가");
    return { lines: [n ? `상담 신청 ${n}명` : "오늘은 반응 없음"], msg: "스터디 모집 게시판 옆에 작은 포스터를 붙였다." };
  }
  if (id === "cs_seminar") {
    const room = roomBoost(s); cs.seminarT = s.t; const semX = (3 + Math.min(cs.reviews, CS_BAL.semRev) / 15) * mod(s, "lectureMult", 1) * boost * room, n = D.CSDESK_ON ? dkGauge(s, "sem", semX + (2 + semX) * Math.exp(-semX), 2) : Math.max(2, r.poisson(semX));
    for (let i = 0; i < n; i++) addClient(s, r, "특강");
    cs.reviews += 1; if (cs.nick === "real") applyEff(s, { eye: 3 });
    return { lines: [`특강 참석자 중 ${n}명 상담 신청`, "후기 +1", room > 1 ? `내 파티룸에서 진행 ×${room}` : ""].filter(Boolean), msg: room > 1 ? "내 파티룸에 의자 30개를 깔았다. 대관료 0원." : "질문이 끝나지 않았다. 마이크를 내려놓으니 9시 반." };
  }
  if (id === "cs_lecture") {
    cs.offers--; const L = D.CS_LECT, fee = Math.round((L.fee + skill(s) * L.perSkill + (s.fame || 0) * L.perFame) * SYN.pi(s) * mod(s, "lectureMult", 1) * (1 - aiDrop(s) / 100 * CS_AI.lectFeeW)); /* 11-23 AI 대세: 특강 예산도 준다 */ /* v4.27 실력·명성만큼 강의료 */ s.cash += fee; addMoney(s, "inc", "강의료", fee); cs.monthRev += fee;
    cs.refer += 1; cs.lectN = (cs.lectN || 0) + 1; applyEff(s, { eye: 3 });
    return { lines: [`강의료 +${won(fee)}`, "신뢰 +, 소개 +", giveBrk(s, "talk", "강의 섭외")], msg: "대학 커리어센터 2시간 특강. 학생 80명." };
  }
  if (id === "cs_template") { cs.template = Math.min(3, cs.template + 0.5); return { lines: [`템플릿 ${cs.template.toFixed(1)}/3${Math.floor(cs.template) ? ` · 고객 처리 용량 +${Math.floor(cs.template)}` : ""}`], msg: "자주 쓰는 첨삭 코멘트 40개를 정리했다." }; }
  if (id === "cs_group") return grpOpen(s, r); // 12-10 기수제: 석 달에 한 번 모집 판정
  if (id === "cs_vod") {
    cs.vod.prog += 25 * mod(s, "vodMult", 1) * boost; s.mental = clamp(s.mental + mod(s, "vodMental", 0), 0, 100);
    if (cs.vod.prog >= 100) { cs.vod.prog = 0; cs.vod.n++; cs.vod.income += Math.round(30 + cs.reviews * 0.6 + cs.ch.youtube.subs / 250); log(s, `VOD·전자책 ${cs.vod.n}호 출시`, "work"); return { lines: [`${cs.vod.n}호 출시! 매달 약 ${won(cs.vod.income)} 자동 판매`], msg: "\"자소서 한 권으로 끝내기\" 표지를 올렸다." }; }
    return { lines: [`제작 ${Math.round(cs.vod.prog)}%`], msg: "녹화 버튼을 누르고 같은 말을 세 번 했다." };
  }
  return null;
}

// 고객
function prodPick(s, r, niche) {
  const pk = !D.CS2_ON && D.CS_PRODUCTS.pkg.req(s.cs); // 새 구조: 패키지는 종합컨설팅(전략 고객)으로 옮겨 갔다
  const w = { newgrad: [["edit", 0.65], ["coach", 0.2], ["pkg", 0.15]], public: [["edit", 0.65], ["coach", 0.2], ["pkg", 0.15]], interview: [["coach", 0.75], ["edit", 0.1], ["pkg", 0.15]], career: [["edit", 0.4], ["coach", 0.2], ["pkg", 0.4]] }[niche];
  let p = r.weighted(w); if (p === "pkg" && !pk) p = niche === "interview" ? "coach" : "edit"; return p;
}
function priceOf(s, prod, niche) { const b = D.CS_PRODUCTS[prod].price * (D.CS_HANDS_ON && D.CSDESK_ON ? B2.lightFee[clamp(s.cs.dk?.sg || 1, 1, 4) - 1] : 1) /* 12-16 단계가 오르면 가벼운 첨삭도 사람은 줄고 값은 오른다 */ * D.NICHES[niche].priceF * (1 - (1 - aiCut(s, niche)) * CS_AI.priceW) * D.CS_PRICE[D.CS2_ON ? c2LightKey(s, niche) : s.cs.price].mult * (D.CS2_ON ? c2Price(s, "essay", "light") : 1) * (s.cs.lv >= 4 ? 1.3 * mod(s, "csLv4Price", 1) : 1) * (s.cs.lv >= 5 ? 1.25 : 1) * (niche === "career" && csHidPause(s) ? CS_HID.price : 1); return Math.round(b * 10) / 10; }
function addClient(s, r, src) {
  const cs = s.cs; const niche = r.pick(cs.niches); const prod = prodPick(s, r, niche);
  if (D.CS2_ON && c2Client(s, r, niche, prod)) return; // 이직은 종합만 · 면접 프리미엄은 간이 전략 고객
  let who = null;
  if (r.chance(0.25)) { const c = s.cast.filter((id) => !s.rel[id]?.client && clientOk(s, id, { board: "consult", niche })); if (c.length) who = r.pick(c); } // 12-06 고객 거르개: 연인·배우자·전 연인 빼고, 상품(신입·공기업·면접 = 취준생 · 경력 이직 = 경력자)과 처지·나이가 맞는 사람만
  if (who) { if (!s.rel[who]) s.rel[who] = { aff: 8, stage: 0, met: s.t, last: s.t, lover: false, spouse: false, helper: null, helperOk: false, talks: {}, loverSince: null, client: true }; else s.rel[who].client = true; }
  cs.queue.push({ id: ++cs.seq, prod, niche, left: D.CS_PRODUCTS[prod].unit, units: D.CS_PRODUCTS[prod].unit, price: priceOf(s, prod, niche), wait: 0, who, src, kmong: src === "크멍", nf: formNew(s, r, niche) ? 1 : 0 });
  if (rpgLive(s)) rpgTagLight(s, cs.queue[cs.queue.length - 1]); // 12-14 직무 RPG: 직군·세부 직무 꼬리표(고정 씨앗 굴림이라 난수 흐름은 그대로)
  if (D.CSDESK_ON) dkVia(s, r, cs.queue[cs.queue.length - 1], src);
  if (MT.ON && !who) MT.deskTag(s, cs.queue[cs.queue.length - 1]); // 12-19 멘티 장부: 손님 이름(판 씨앗 굴림이라 난수 흐름은 그대로)
  cs.newThisMonth++;
}
// 12-20 3회차 특전 '지난 장부'(engine/r34.js 가 부른다): 지난 인생에 붙여 보낸 멘티가 첫해에 첨삭 손님으로 찾아온다. 이름은 그대로(장부에도 같은 이름으로 남는다), 값·상품은 보통 손님과 같다
export const ledReady = (s) => !!s?.cs?.open && (s.cs.niches || []).length > 0;
export function ledBack(s, p) {
  const cs = s.cs; if (!ledReady(s) || !p?.n) return null; const r = R(s);
  const f = p.f === "move" || p.f === "total" ? "career" : p.f, niche = cs.niches.includes(f) ? f : cs.niches[0], prod = prodPick(s, r, niche);
  cs.queue.push({ id: ++cs.seq, prod, niche, left: D.CS_PRODUCTS[prod].unit, units: D.CS_PRODUCTS[prod].unit, price: priceOf(s, prod, niche), wait: 0, who: null, src: "문의", kmong: false, nf: formNew(s, r, niche) ? 1 : 0, ...(MT.ON ? { nm: p.n, ng: p.g } : {}) });
  const q = cs.queue[cs.queue.length - 1]; if (rpgLive(s)) rpgTagLight(s, q); if (D.CSDESK_ON) dkVia(s, r, q, "문의"); cs.newThisMonth = (cs.newThisMonth || 0) + 1;
  return `취업컨설팅: ${p.n} 님의 문의가 들어왔다. 지난 인생에서 ${p.w || "원하던 곳"}에 붙여 보낸 사람이다. 이번 생에선 처음 보는 얼굴인데, 자소서 첫 줄이 그때와 똑같다`;
}
function passProb(s, prod) {
  const st = s.st[D.NICHES[s.cs.niche].stat];
  let p = 0.27 + (s.cs.focus > 0 ? 0.05 * s.cs.focus : 0) + (st - 50) / 180 + (s.st.career - 40) / 300 + clamp(((s.st.lang || 0) - 50) / 1000, 0, 0.04) + helperPower(s, "cs_hr") * 0.08 + mod(s, "passBonus", 0) + s.cs.template * 0.015 + (prod === "pkg" ? 0.15 : 0);
  if (s.cs.aiCheck) p += 0.02;
  if (s.era.freeze) p -= 0.08; if (s.era.ai && prod === "edit") p -= 0.03;
  return clamp(p, 0.08, 0.85);
}
function finishClient(s, r, q) {
  const cs = s.cs; let pay = q.price;
  if (q.kmong) { const fee = Math.round(pay * (s.era.fee ? 0.25 : 0.2) * 10) / 10; addMoney(s, "exp", "컨설팅 광고·수수료", fee); s.cash -= fee; }
  s.cash += pay; addMoney(s, "inc", "컨설팅", pay); cs.monthRev += pay; cs.clients++;
  if (D.SIDECOST_ON) { if (q.kmong) cs.mKm = (cs.mKm || 0) + pay; if (q.niche === "interview") cs.mMock = (cs.mMock || 0) + 1; } // 12-16 항목별 부대비용(sidecost.js): 크멍으로 받은 돈 · 끝낸 면접 고객
  const g = gap(s); if (g > 0 && r.chance(Math.min(0.45, g / 70) * (cs.focus > 0 ? 0.4 : 1) * coldRefund(s, q.niche))) { const back = Math.round(pay * r.range(0.5, 1)); s.cash -= back; addMoney(s, "exp", "환불", back); cs.monthRev -= back; cs.reviews = Math.max(0, cs.reviews - 0.6); s.mental = Math.max(0, s.mental - 3); cs.refunds = (cs.refunds || 0) + 1; cs.refundAll = (cs.refundAll || 0) + 1; if (MT.ON) MT.sour(s, "price", { pen: 0.6 }); }
  cs.outcomes.push({ ...(D.CSDESK_ON && q.rx !== undefined ? { dk: { w: dkWho(s, q), sy: dkLine(s, q).sym, rx: q.rx } } : {}), t: s.t + r.int(1, 3), p: Math.max(0.05, passProb(s, q.prod) - coldPass(s, q.niche) + dkAdj(q)), who: q.who, price: q.price, prod: q.prod, g: q.prod === "vip" ? 0 : cs.guar || 0, cold: coldOn(s) && q.niche !== "career" ? 1 : 0, nf: q.nf ? 1 : 0 }); // f30: 판매 당시 합격 보장
  if (q.fam && rpgLive(s)) rpgFinish(s, q, cs.outcomes[cs.outcomes.length - 1]); // 12-14 직무 RPG: 책상 경험치 · 직군 Lv 만큼 합격 확률 · 발표 때 셀 직군
  if (MT.ON) { const o = cs.outcomes[cs.outcomes.length - 1]; o.qi = q.id; o.ni = q.niche; if (q.kmong) o.km = 1; if (q.nm) { o.nm = q.nm; o.ng = q.ng; } if (D.CSDESK_ON && !q.who) o.wd = dkLine(s, q).who; } // 12-19 멘티 장부: 결과가 나오면 장부에 올릴 재료
  if (q.who) s.rel[q.who].aff = clamp(s.rel[q.who].aff + 6, 0, 100);
  return pay;
}

// 집중 첨삭(11-24 대표 결정): 매달 하던 퀴즈를 상·하반기에 한 번씩만. 대신 한 번 한 효과(합격률 +·환불 −)가 여섯 달 간다.
export const FOCUS = { months: 6 };
export const focusHalf = (s) => s.year * 2 + (s.cal >= 7 ? 1 : 0);
export const focusLeft = (s) => (s.cs?.focusT == null ? 0 : Math.max(0, FOCUS.months - (s.t - s.cs.focusT)));
export function monthStart(s, r) {
  const cs = s.cs; cs.monthRev = 0; if (D.SIDECOST_ON) { cs.mKm = 0; cs.mMock = 0; } cs.newThisMonth = 0; cs.refunds = 0; if (focusLeft(s) <= 0) cs.focus = 0; cs.gRef = 0; cs.gRefN = 0;
  if (s.cal === 1) cs.leave = 0; // 연차는 해마다 새로
  const G = CS_F30.guar[cs.guar || 0] || CS_F30.guar[0];
  if (!cs.open) { cs.leads = 0; return; }
  const ch = cs.ch;
  const src = {
    크멍: ch.kmong.on ? (1.2 + Math.sqrt(cs.reviews) * 0.8) * (ch.kmong.q / 50) : 0,
    블로그: ch.blog.idx / 10,
    인별: ch.insta.f / 400 + (SYN.on(s, "insta_cs") ? (s.ins?.f || 0) / 1000 * 0.3 : 0),
    너튜브: ch.youtube.subs / 300,
    오픈채팅: ch.kakao.m / 100,
    광고: Math.sqrt(cs.ads) * 0.7 * mod(s, "adsMult", 1) * (D.CSDESK_ON ? adEff(s) : 1), /* 11-30 광고 창: 방식에 따른 효율 */
    소개: cs.refer,
    헤드헌터: cs.niches.includes("career") && !csHidPause(s) ? helperPower(s, "cs_headhunter") * 2.5 : 0,
  };
  const LV = liveStat(s);
  const seas = cs.niches.reduce((a, k) => a + (s.era.rolling ? 1 : D.NICHES[k].season[s.cal - 1]) * D.NICHES[k].demand * nicheX(s, k) /* 11-27 AI 대세·고가 문의 감소(큰 것만) × 전형 변화 × 채용 한파 */ * agMult(s, k) /* 11-25 마케팅 대행 등급 */, 0) / Math.max(1, cs.niches.length) * (1 + 0.35 * (cs.niches.length - 1));
  let mult = 0.58 * BIG.fullLead(s) * seas * (s.era.winter && !coldOn(s) ? 0.9 : 1) /* 채용 한파 중에는 문의가 몰린다 */ * LV.mult /* 11-26 살아 있는 실적 */ * mod(s, "leadMult", 1) * (s.era.ai && cs.niche === "newgrad" ? 0.85 : 1) * (s.era.freeze && !coldOn(s) ? 1.2 : 1) /* 채용 한파와 겹치면 한 번만 */ * SJ.ramp(s, "cs") * SJ.skillRamp(s, "cs") * G.lead; // v4.25b 배우는 기간 · f30 합격 보장
  cs.liveX = LV.mult;
  let leads = 0; cs.src = {};
  for (const [k, v] of Object.entries(src)) leads += v * mult; const frL = D.CSDESK_ON ? dkFriend(s) : 0; leads += frL; // 11-29 지인 소개: 1단계에는 채널 없이도 들어온다(2단계부터 서서히 준다)
  // 시장 포화: 문의가 상한(cap)에 가까워질수록 덜 는다
  const cap = CS_BAL.leadCap * (BIG.isFull(s) ? CS_BAL.fullCapX : 1) * (1 + (s.fame || 0) / 100), raw = leads;
  leads = cap * (1 - Math.exp(-raw / cap));
  if (rpgLive(s)) leads *= rpgLeadX(s); // 12-14 직무 RPG: 직군 Lv5 문의 보너스(cs_rpg.js lead5)를 상한 뒤에 곱한다(상한도 같이 오른다. 상한에 막혀 효과가 사라지지 않게)
  const sat = raw > 0 ? leads / raw : 1;
  for (const [k, v] of Object.entries(src)) cs.src[k] = Math.round(v * mult * sat * 10) / 10;
  if (frL > 0) cs.src["지인 소개"] = Math.round(frL * sat * 10) / 10;
  cs.leads = leads;
  const trust = D.COMPANY_TYPES[s.co.type].trust * (s.co.quit || s.co.fired ? 0.6 : 1) + (Math.min(0.35, cs.reviews / 80) + Math.min(0.2, cs.passes / 150)) * LV.mult + (cs.nick === "real" ? 0.06 : 0) + cs.lv * 0.02;
  cs.trust = trust;
  cs.conv = clamp(0.17 + trust * 0.35 + (s.st.talk - 40) / 250 + clamp(((s.st.charm || 0) - 40) / 800, -0.03, 0.06) + D.CS_PRICE[D.CS2_ON ? c2ConvKey(s) : cs.price].conv + mod(s, "convBonus", 0) + (SYN.on(s, "grad_cs") ? 0.04 : 0) + G.conv, 0.05, 0.8);
  cs.conv *= 1 - premStat(s).cut * CS_CH.prem.conv; // 11-27 AI: 비싼 상품은 결제 전환도 조금 준다
  if (coldOn(s) && cs.niches.some((k) => k !== "career")) cs.conv = Math.min(0.85, cs.conv + CS_CH.cold.conv); // 11-27 채용 한파: 돈을 주고서라도 붙어야 하니 결제도 는다
  const leadX = leads * cs.conv * (D.CS2_ON ? c2Dem(s, "essay", "light").d : 1) * (D.CS_HANDS_ON ? (D.CURVE_ON ? B2.lightUp : B2.light)[clamp(deskStage(s), 1, 4) - 1] : 1) * (D.CS2_ON ? bzX(s, "light") : 1) /* 12-16 단계가 오르면 가벼운 첨삭은 줄고 위 상품으로 옮겨 간다 */, n = D.CSDESK_ON ? dkGauge(s, "lead", leadX) : r.poisson(leadX); // 처방형: 가벼운 상품도 내 값이 시세보다 비싸면 덜 온다
  const kmShare = leads ? src.크멍 * mult / leads : 0;
  const seq0 = cs.seq;
  for (let i = 0; i < n; i++) addClient(s, r, r.chance(kmShare) ? "크멍" : "문의");
  if (s.big?.vip && !D.CS2_ON) { const v = r.poisson((s.fame || 0) / 45 * (BIG.isFull(s) ? 1 : 0.3)); for (let i = 0; i < v; i++) cs.queue.push({ id: ++cs.seq, prod: "vip", niche: cs.niches.includes("career") ? "career" : cs.niche, left: 6, units: 6, price: Math.round(450 * (1 + (s.fame || 0) / 100) * SYN.pi(s)), wait: 0, who: null, src: "VIP" }); }
  cs.newThisMonth = n;
  if (D.CS2_ON) c2Leads(s, r, rpgLive(s) ? LV.mult * rpgLeadX(s) : LV.mult, G); // 전략 상품 문의(값·평판에 따라) · 12-14 직무 RPG Lv5 문의 +
  if (D.CSDESK_ON) { if (D.CS2_ON) adStrat(s, r); adRec(s, seq0, mult * sat * mod(s, "adsMult", 1)); } // 11-30 광고가 전략 상품 문의에도 닿는다 → 지난달 광고 성적(실제 들어온 문의 · 결제 · 매출)
}

export function month(s, r, notes, scenes) {
  const cs = s.cs, ch = cs.ch;
  checkOpen(s, notes);
  if (!cs.niche) return 0;
  if (cs.open && s.cal === 1) { const d = aiDrop(s); if (d >= 5) notes.push(`컨설팅: AI 자소서가 대세라 신입 취업 쪽이 줄면서 내 문의가 예전보다 ${d}% 줄었어요. ${D.CS2_ON ? (c2Any(s) ? "종합·이직·공기업 같은 사람별 전략 문의는 그대로예요." : "사람별 전략(종합컨설팅)으로 올라가는 게 가장 확실해요. 강의는 버팀목이지만 강의료와 섭외도 같이 줄어요.") : cs.niches.includes("career") ? "경력 이직 쪽은 그대로예요." : "경력 이직으로 넓히는 게 가장 확실해요. 강의는 버팀목이지만 강의료와 섭외도 같이 줄어요."}`); }
  // 조력자 공동 코치: 자동 처리(수익 60%)
  if (D.CSDESK_ON && cs.dk?.ses) deskEnd(s, true); /* 11-30 QA B-1: 열어 둔 책상부터 끝낸다(대기 달수·취소보다 먼저). 안 고른 처방은 [끝내기]와 같게 */
  let coach = helperPower(s, "cs_coach") * 3;
  if (D.CS2_ON && coach > 0) coach = c2Coach(s, coach, notes); // 공동 코치: 합격 사례집에 있는 조합의 전략 고객만 대신 본다
  let auto = 0;
  while (coach > 0 && cs.queue.length) { const q = cs.queue[0]; const use = Math.min(coach, q.left); q.left -= use; coach -= use; if (q.left <= 0) { cs.queue.shift(); const p = finishClient(s, r, q); const share = Math.round(p * 0.4); s.cash -= share; addMoney(s, "exp", "공동 코치 몫", share); auto++; } }
  if (auto) notes.push(`공동 코치가 고객 ${auto}명 처리`);
  // 대기 고객
  let cancel = 0;
  for (const q of cs.queue) { q.wait++; if (q.who && !clientOk(s, q.who, { board: "consult" })) q.who = null; } // 12-06 QA: 줄 서 있는 동안 연인이 됐거나 지금 회사 사람이 되면 이름 없는 고객으로
  cs.queue = cs.queue.filter((q) => { if (q.wait >= 2) { cancel++; if (r.chance(0.3)) { cs.reviews = Math.max(0, cs.reviews - 0.5); if (MT.ON) MT.sour(s, "late", { pen: 0.5 }); } return false; } return true; });
  if (cancel) notes.push(`컨설팅: 기다리다 지친 고객 ${cancel}명 취소(나쁜 후기 위험)`);
  // 결과(합격 발표)
  const due = cs.outcomes.filter((o) => o.t <= s.t); cs.outcomes = cs.outcomes.filter((o) => o.t > s.t);
  let pass = 0, fail = 0, posted = 0, leak = false;
  const MK = CS_F30.mask[cs.mask || "name"] || CS_F30.mask.name;
  const RS = { L: [], etc: 0 };
  for (const o of due) {
    const okP = r.chance(o.p); if (D.CSDESK_ON) dkOut(s, o, okP, RS);
    if (okP && o.fam && rpgLive(s)) rpgWin(s, o.fam, o.sub, 0); // 12-14 직무 RPG: 직군 합격 수 · 세부 직무 ★
    if (okP) { pass++; cs.passes++; if (o.dp) cs.reviews += DESK_BAL.deep.rev; /* 12-21 깊게 고친 손님 */ if (o.cold) coldCnt(s, 1, 0); if (o.nf) formGain(s, CS_CH.form.passGain); if (pass <= 3) gainStat(s, "career", 0.15, "cs_pass"); const rvd = r.chance(0.7); if (rvd) { cs.reviews += MK.rev; posted++; if (r.chance(MK.risk)) leak = true; } if (MT.ON) MT.onDesk(s, o, true, rvd); cs.refer = Math.min(CS_BAL.refMax, cs.refer + 0.25 * mod(s, "referMult", 1)); if (o.who) { s.rel[o.who].aff = clamp(s.rel[o.who].aff + 12, 0, 100); notes.push(`${CHAR[o.who].name}: "최종 합격했어요!!"`); } }
    else if (o.g) { fail++; cs.fails++; if (o.cold) coldCnt(s, 0, 1); cs.reviews += 0.15; const back = Math.round(o.price * Math.min(1, (CS_F30.guar[o.g]?.back || 0) * (o.cold ? 1 + CS_CH.cold.guarUp * CS_CH.k : 1)) * 10) / 10; /* 한파에 판 보장 상품: 약속보다 더 돌려 달라고 한다 */ if (back > 0) { s.cash -= back; addMoney(s, "exp", "환불", back); cs.monthRev -= back; cs.gRef += back; cs.gRefN++; cs.gRefAll = (cs.gRefAll || 0) + back; } } // f30 합격 보장 환불
    else { fail++; cs.fails++; if (o.cold) coldCnt(s, 0, 1); cs.reviews += 0.15; if (o.cold && r.chance(Math.min(0.6, CS_CH.cold.failRef * CS_CH.k))) { const bk = Math.round(o.price * CS_CH.cold.failBack * 10) / 10; s.cash -= bk; addMoney(s, "exp", "환불", bk); cs.monthRev -= bk; cs.reviews = Math.max(0, cs.reviews - 0.3); cs.coldRefM = (cs.coldRefM || 0) + 1; cs.coldRefN = (cs.coldRefN || 0) + 1; cs.coldRefAll = (cs.coldRefAll || 0) + bk; } /* 한파: 떨어진 고객의 환불 요구 */ if (o.prod === "pkg" && r.chance(0.2)) { s.cash -= Math.round(o.price * 0.5); addMoney(s, "exp", "환불", Math.round(o.price * 0.5)); notes.push("불합격 패키지 고객 50% 환불"); } }
    if (MT.ON && !okP) MT.onDesk(s, o, false, false);
  }
  if (MT.ON) MT.deskFlush(s); // 12-19 멘티 장부: 이번 달 결과가 난 책상 손님 가운데 몇 명을 장부에 올린다
  if (D.CS2_ON) { const x = c2Month(s, r, notes, scenes, pass); pass += x.pass; fail += x.fail; } // 전략 고객 결과(지원 깔때기)
  if (pass + fail) notes.push(`합격 발표: 합격 ${pass} · 불합격 ${fail}`);
  if (D.CSDESK_ON) { dkOutNotes(s, RS, notes); dkMonth(s, notes, scenes); }
  if (cs.coldRefM) notes.push(`채용 한파: 불합격 고객 ${cs.coldRefM}명이 환불을 요구했어요`);
  if (cs.gRefN) notes.push(`합격 보장 환불 ${cs.gRefN}건 −${won(cs.gRef)}`);
  if (posted && MK.ap) { s.apNext -= MK.ap; notes.push(`합격 후기 ${posted}개 꼼꼼히 가리기: 다음 달 행동력 −${MK.ap}`); }
  cs.refer *= 0.85;
  chMonth(s, r, pass, notes, scenes, fail); // 11-26 챌린지: 실적 기록 · 한파
  // 채널 감소
  if (ch.blog.lastT < s.t) ch.blog.idx = Math.max(0, ch.blog.idx - 1.5);
  ch.blog.idx *= 0.995; ch.insta.f = Math.round(ch.insta.f * 0.995); ch.kakao.m = Math.round(ch.kakao.m * 0.997);
  // 광고비
  if (cs.ads && cs.open) { if (D.CSDESK_ON) adPay(s, notes); else { s.cash -= cs.ads; addMoney(s, "exp", "컨설팅 광고·수수료", cs.ads); } }
  // VOD
  if (cs.vod.income) { const v = Math.round(cs.vod.income); s.cash += v; addMoney(s, "inc", "VOD·전자책", v); cs.vod.income *= 0.985; }
  // 실명 활동 노출
  if (cs.open && cs.nick === "real") s.co.eye = clamp(s.co.eye + 1 * eyeMult(s) / 1.4, 0, 100);
  // 강의 섭외
  if (D.CS2_ON && c2LectOn()) c2LectMonth(s, r, notes, scenes); // 11-28 강의 개편: 제안이 건별로 온다
  else if (cs.open && (cs.reviews >= D.CS_LECT.rev || helpers(s, "cs_lecture").length) && cs.offers < D.CS_LECT.maxOffers && r.chance((D.CS_LECT.p + helperPower(s, "cs_lecture") * 0.15) * (1 - aiDrop(s) / 100 * CS_AI.lectOfferW))) { cs.offers++; notes.push("대학 커리어센터에서 강의 섭외가 왔다"); }
  // 레벨
  cs.revHist.push(Math.round(cs.monthRev)); if (cs.revHist.length > 24) cs.revHist.shift();
  const last3 = cs.revHist.slice(-3);
  let lv = 1;
  if (cs.reviews >= 10 && cs.clients >= 20) lv = 2;
  if (lv === 2 && cs.passes >= 5 && ch.blog.posts >= 30) lv = 3;
  if (lv === 3 && cs.passes >= 30 && last3.length === 3 && last3.every((x) => x >= 200)) lv = 4;
  if (lv === 4 && cs.passes >= 100 && (ch.youtube.subs >= 10000 || cs.vod.n >= 2)) lv = 5;
  if (lv > cs.lv) { cs.lv = lv; notes.push(`컨설팅 Lv${lv} 「${D.CS_LEVELS[lv - 1].n}」`); log(s, `컨설팅 Lv${lv} 「${D.CS_LEVELS[lv - 1].n}」`, "work"); }
  if (cs.refunds) notes.push(`컨설팅 환불 ${cs.refunds}건(가격 대비 실력 ${skill(s)}/${priceNeed(s)})`);
  let f30Id = null;
  if (cs.stalk && s.t >= cs.stalk && r.chance(0.6)) { cs.stalk = 0; scenes.push(csEv(s, r, "stalker2")); }
  else if (cs.open && (f30Id = f30Pick(s, r, leak, pass))) { const sc = csEv(s, r, f30Id); if (sc) { cs.ev2T = s.t; scenes.push(sc); } } // f30 특이 요소 장면
  else if (cs.open && s.t - (cs.ev2T ?? -99) >= 2 && r.chance(0.4)) { const sc = csEvent(s, r, pass, fail); if (sc?._note) { cs.ev2T = s.t; notes.push(sc._note); } else if (sc) { cs.ev2T = s.t; scenes.push(sc); } } // 12-21 한 줄로 접힌 환불 요구
  // 사건 카드
  if (cs.open && s.t - cs.evT >= 3 && r.chance(0.3)) { const ev = jobEvent(s, r, "jobconsult"); if (ev) { cs.evT = s.t; scenes.push(ev); } }
  // 11-25 마케팅 대행: 대행비, 표준 이상인데 대행이 없으면 고르는 장면, 담당자 사건, 엉뚱한 글
  let agCost = 0;
  if (cs.open && cs.agency) { agCost = agFee(s) + (cs.agency === "cn" && cs.agStay ? Math.round(10 * SYN.pi(s)) : 0); s.cash -= agCost; addMoney(s, "exp", "마케팅 대행", agCost); }
  if (cs.open && agNeed(s) && !cs.agency && cs.agAsk == null) { cs.agAsk = s.t; scenes.push(agencyScene(s)); }
  else if (cs.open && agNeed(s) && !cs.agency && s.t % 3 === 0) notes.push(D.CSDESK_ON ? "컨설팅: 마케팅 대행이 없어 문의가 반쯤 줄었어요(보드의 고객 모으기에서 대행사를 고를 수 있어요)" : "컨설팅: 마케팅 대행이 없어 표준 가격 문의가 반쯤 줄었어요(보드에서 대행사를 고를 수 있어요)");
  if (cs.open && cs.agency === "cn" && !cs.agGone && !scenes.length) { const k = cs.agMk || 0, e = MK_EV[k]; if (e && s.t - (cs.agT ?? s.t) >= e.at) { cs.agMk = k + 1; scenes.push({ kind: "event", tag: "투잡", title: e.title, text: e.text, onChoose: "cs_ag", ag: "mk", agK: k, bg: "cowork", best: [], choices: e.choices.map((c) => ({ t: c.t, eff: c.eff, text: String(c.text || "").replace("월 10만 원", `월 ${won(Math.round(10 * SYN.pi(s)))}`) /* 12-12 실제 청구액(물가 반영) */ })) }); } }
  const AGX = agOf(s); if (cs.open && AGX?.oops && !scenes.length && r.chance(AGX.oops)) scenes.push({ kind: "event", tag: "투잡", title: "엉뚱한 글이 올라갔다", onChoose: "cs_ag", ag: "oops", bg: "cowork", best: [], text: `${AGX.n}가 올린 이번 주 글 제목은 '취업 잘 되는 MBTI 순위 TOP 5'. 내 이름이 박혀 있다. 댓글에 '컨설턴트가 이런 글을?'이 달렸다.`, choices: [{ t: "당장 내리고 대행사에 항의한다", eff: { mental: -2 }, text: "글은 내려갔다. 다음 달 문의는 조금 빠질 것이다." }, { t: "그냥 둔다, 조회수는 조회수다", eff: {}, text: "조회수는 올랐다. 문의 전환은 안 됐다." }] });
  if (rpgLive(s)) rpgMonth(s, notes, scenes); // 12-14 직무 RPG: 본업 직군 경험치 · 이공계 직군 손님 · Lv 알림 · 벽 장면(다른 장면 판정 뒤에 둔다)
  if (MT.ON) MT.month(s, notes, scenes, mtH(s)); // 12-19 멘티 장부: 재도전 결과 · 소개 판정 · 소개/재방문 장면(다른 장면이 없을 때만)
  const profM = cs.monthRev - (cs.ads || 0) - (D.CSDESK_ON ? adFeeOf(s) : 0) - agCost; if (D.CS2_ON) c2Ease(s, profM, notes); // 11-28 넘어온 저장 완충(예전 단골 정리 수입)은 컨설팅 수입 기록(hist.cs)에 넣지 않는다 → 본업 신호 판정에 안 들어간다
  return profM;
}
// 11-25 대행사 장면 선택(core.js SCENE_FN.cs_ag)
export function agChoose(s, sc, i) {
  const cs = s.cs;
  if (sc?.ag === "pick") { const k = Object.keys(CS_AGENCY.list)[i]; if (!k) return ["대행 없이 간다"]; return [setAgency(s, k).msg]; }
  if (sc?.ag === "oops") { cs.agOops = s.t + 1; return ["다음 달 문의 −20%"]; }
  if (sc?.ag === "mk") { const m = MK_EV[sc.agK]?.choices?.[i]?.mk || {}, out = [];
    if (m.lead) { cs.agBoost = { x: m.lead, until: s.t + (m.n || 3) }; out.push(`문의 +${Math.round(m.lead * 100)}% (${m.n || 3}달)`); }
    if (m.rev) { cs.reviews = Math.max(0, cs.reviews + m.rev); out.push(`후기 ${m.rev > 0 ? "+" : ""}${m.rev}`); }
    if (m.leave) { cs.agGone = 1; out.push("서다인이 떠났다: 커리어노트 마케팅 취업 등급 A → B"); }
    if (m.refer) { cs.refer = (cs.refer || 0) + m.refer; out.push(`소개 +${m.refer}`); }
    if (m.stay) { cs.agStay = 1; out.push(`서다인이 남았다: 대행비 월 +${won(Math.round(10 * SYN.pi(s)))}`); }
    return out; }
  return [];
}

// ───────── 컨설팅 사건: 진상·환불·스토킹·연애·가격 대비 실력 ─────────
// 12-06 '고객에서 인연으로'에 설 수 있는 사람(대표 "연인이 고객으로 나와 삐졌다"): 내가 미혼이고 지금 연인이 없을 때, 연애가 열린 회차에만.
//   컨설팅 고객 인물(customer.board consult) 가운데 고객 거르개(clientOk)를 지나고 내가 하는 상품과 처지가 맞는 사람 · 회사 사람·놓친 사람 빼고. 실제로 내 고객이었던 사람(rel.client)이 있으면 그 사람들 가운데서
function romPool(s) {
  if (s.fam?.spouse || !RD.loveOpen(s) || Object.values(s.rel || {}).some((x) => x.lover || x.spouse)) return [];
  const ns = s.cs.niches?.length ? s.cs.niches : [s.cs.niche].filter(Boolean);
  const L = (s.cast || []).filter((id) => { const c = CHAR[id]; return c && !c.rank && isRomanceable(s, c) && heartOpen(s, id) && !isTaken(s, id) && ns.some((n) => clientOk(s, id, { board: "consult", niche: n })); });
  const past = L.filter((id) => s.rel[id]?.client); return past.length ? past : L;
}
function csEvent(s, r, pass, fail) {
  const cs = s.cs, L = [];
  L.push([3, "jinsang"]); if (fail > 0) L.push([3 * coldRefund(s, cs.niche), "refund"]); if (gap(s) > 0) L.push([4, "overprice"]);
  if (cs.nick === "real" || cs.ch.youtube.subs > 2000 || cs.ch.insta.f > 3000) L.push([1.2, "stalker"]);
  if (romPool(s).length) L.push([1.5, "romance"]); // 11-24 회사 사람(사수 포함)은 면접 코칭 손님으로 나오지 않는다 · 12-06 romPool(연인이 있으면 안 뜬다)
  L.push([2, "ai"]); if (!(s.co.quit || s.co.fired)) L.push([1.5, "colleague"]); L.push([1.5, "blame"]); L.push([1.5, "parent"]); L.push([2, "ghost"]); L.push([1.5, "puff"]); // 11-23 컨설팅 고유 골치: 대필 요구 · 스펙 부풀리기
  if (pass > 0) L.push([2, "great"]); if (s.mental < 45) L.push([2, "heavy"]); L.push([1, "noshow"]);
  const tot = L.reduce((a, x) => a + x[0], 0); let x = r.next() * tot; let id = L[0][1];
  for (const [w, k] of L) { x -= w; if (x <= 0) { id = k; break; } }
  if (id === "refund") { const f = refundFold(s, r); if (f) return { _note: f }; } // 12-21 같은 해 두 번째 환불 요구부터는 한 줄
  return csEv(s, r, id);
}
// ───────── 12-21 재미 손질: '불합격 환불 요구'(판당 9번, 많게는 19번) ─────────
// 글 네 벌 · 그해 처음 온 요구는 장면, 같은 해 두 번째부터는 그해 고른 대로 한 줄(환불액이 커도). 저장 s.cs.rfY = { y 해, i 고른 번호, n 그해 횟수 }
// 전액 환불을 골랐는데 돈이 모자라면 장면으로 연다. 규정대로 거절은 장면과 같은 판정(말빨 50)을 굴린다
const RF_X = [
  "최종 불합격한 고객. \"돈 아까워요. 전액 환불 안 해 주면 크멍에 후기 쓸게요.\"",
  "서류는 같이 붙였던 고객이 면접에서 떨어졌다. 까톡이 길다. \"선생님 말대로 했는데 떨어졌잖아요. 환불해 주세요. 안 되면 후기에 다 쓸 거예요.\"",
  "밤 11시, 크멍 메시지. \"최종에서 떨어졌어요. 이 돈이면 학원을 다녔겠죠. 전액 돌려주세요.\" 내가 고친 첨삭본 캡처가 첨부돼 있다.",
  "불합격한 고객의 어머니에게서 전화가 왔다. \"우리 애는 떨어졌는데 돈은 다 받으셨네요?\" 수화기 너머로 고객이 말리는 소리가 들린다.",
];
const RF_N = ["전액 환불", "규정대로 거절", "무료 재첨삭 약속"];
const rfPrice = (s) => Math.round(D.CS_PRODUCTS.edit.price * D.CS_PRICE[LP(s)].mult * (s.cs.lv >= 4 ? 1.3 : 1) * 10);
function refundDo(s, i, ok, out) { // 장면 선택과 한 줄 처리가 같은 결과
  const cs = s.cs, P = rfPrice(s);
  if (i === 0) { s.cash -= P * 2; addMoney(s, "exp", "환불", P * 2); out.push(`돈 −${won(P * 2)}`); }
  else if (i === 1) { if (!ok) { cs.reviews = Math.max(0, cs.reviews - 3); out.push("후기 -3"); cs.ch.kmong.q = Math.max(0, cs.ch.kmong.q - 10); out.push("크멍 분쟁, 상세페이지 품질 −10"); } else out.push("규정을 차분히 설명했다. 고객이 수긍했다"); }
  else { s.apNext -= 2; cs.reviews = Math.max(0, cs.reviews + 1); out.push("후기 +1"); out.push("다음 달 행동력 −2"); }
}
export function refundFold(s, r) { /* 12-22 시험용으로 내보냄 */
  const cs = s.cs, Y = cs.rfY; if (!Y || Y.y !== s.year || !(Y.i >= 0 && Y.i <= 2)) return null;
  if (Y.i === 0 && s.cash < rfPrice(s) * 2) return null;
  const ok = Y.i === 1 ? r.chance(Math.max(0.05, Math.min(0.95, 0.5 + ((s.st?.talk ?? 30) - 50) / 40))) /* 12-22 QA: core 의 chk 는 내보내지 않는 함수라 같은 식을 여기 둔다(ReferenceError 로 달이 멈추던 것) */ : null, out = []; refundDo(s, Y.i, ok, out); Y.n = (Y.n || 1) + 1;
  return `컨설팅: 불합격 환불 요구(올해 ${Y.n}번째) · 지난번처럼 ${RF_N[Y.i]}${Y.i === 1 ? (ok ? " · 수긍" : " · 분쟁") : ""} · ${out.join(" · ")}`;
}
function csEv(s, r, id) {
  const cs = s.cs, P = Math.round(D.CS_PRODUCTS.edit.price * D.CS_PRICE[LP(s)].mult * (cs.lv >= 4 ? 1.3 : 1) * 10);
  const E = (title, text, choices, extra = {}) => ({ kind: "event", tag: "컨설팅", title, text, onChoose: "cs_ev", ev: id, choices, ...extra });
  const c = (t, chk) => (chk ? { t, check: chk, ok: { text: "", eff: {} }, ng: { text: "", eff: {} } } : { t, eff: {}, text: "" });
  if (id === "jinsang") return E("진상 고객", "새벽 2시, 고객 까톡 47개. \"선생님 이거 내일 마감인데 전체 다 다시 써 주세요. 추가금은 없는 거죠?\"", [c("정중하게 선을 긋는다", { stat: "talk", dc: 45 }), c("밤새 다 해 준다 (스태미너 −15, 멘탈 −8)"), c(`환불하고 끝낸다 (−${won(P)})`)]);
  if (id === "refund") return E("불합격 환불 요구", RF_X[(s.t + (cs.rfY?.n || 0)) % RF_X.length], [ /* 12-21 글 네 벌 */c(`전액 환불한다 (−${won(P * 2)})`), c("규정대로 거절한다", { stat: "talk", dc: 50 }), c("다음 시즌 무료 재첨삭을 약속한다 (다음 달 행동력 −2)")]);
  if (id === "overprice") return E("가격값 못 한다는 후기", `크멍 후기: "${D.CS_PRICE[LP(s)].n} 가격 받고 맞춤법만 봐 줌. 비추." 지금 실력 ${skill(s)}, 이 가격이 요구하는 실력 ${priceNeed(s)}.`, [c("가격을 한 단계 내린다"), c("실력으로 메운다 (다음 달 행동력 −2, 핵심 능력 +5)"), c("그냥 둔다 (후기 −2)")]);
  if (id === "stalker") return E("선 넘는 고객", `합격시켜 준 고객이 ${employedCs(s) ? "퇴근길에 회사 앞에" : "저녁마다 집 앞 골목에"} 서 있었다. DM 하루 50개. "선생님은 제 인생의 은인이에요. 우리 운명 아닐까요?"`, [c("단호하게 차단한다 (멘탈 −6, 다시 올 수 있음)"), c(employedCs(s) ? "경찰에 신고한다 (멘탈 −3, 회사에 소문)" : "경찰에 신고한다 (멘탈 −3)"), c("좋게 타이른다", { stat: "talk", dc: 55 })]);
  if (id === "stalker2") return E("또 나타났다", `차단했던 그 사람이 새 계정으로 크멍 상담을 신청했다. ${employedCs(s) ? "회사 로비에서" : "집 앞 편의점에서"} 내 이름을 부르는 소리가 들린다.`, [c("경찰에 신고하고 접근금지 신청 (−50만, 멘탈 −5)"), c("이사 가고 활동명을 바꾼다 (−300만, 오픈채팅 −30%)")]);
  if (id === "romance") { const P = romPool(s); if (!P.length) return null; const who = r.pick(P); s._csWho = who; return E("고객에서 인연으로", `${clientCareer(CHAR[who]) ? "이직 상담을" : "면접 코칭을"} 받던 ${CHAR[who].name}님이 합격 소식과 함께 물었다. "선생님, 축하 저녁 제가 사도 될까요?"`, [c("좋아요, 가요 (인연 시작, 호감 +25)"), c("고객과는 선을 긋는다 (신뢰 +)")], { who }); }
  if (id === "ai") return E("AI 탐지에 걸렸다", "고객 자소서가 기업 AI 탐지기에 걸렸다는 연락이 왔다. 내가 첨삭한 문단이다.", [c("내가 직접 다시 쓴다 (다음 달 행동력 −1)"), c("고객이 AI를 썼다고 한다 (후기 −2)"), c("'AI 티 점검' 단계를 만든다", { stat: "write", dc: 50 })]);
  if (id === "ghost") return E("\"그냥 다 써 주세요\"", "마감 이틀 전, 고객 메시지. \"첨삭 말고 선생님이 처음부터 써 주시면 안 돼요? 두 배 드릴게요. 제 경험은 메모로 보낼게요.\" 메모는 세 줄이다.", [c("대필은 안 한다고 하고, 30분 통화로 경험을 끌어낸다", { stat: "talk", dc: 45 }), c(`두 배 받고 써 준다 (+${won(P * 2)})`), c("소제목과 첫 문장만 잡아 주고 본인이 채우게 한다 (다음 달 행동력 −1)")]);
  if (id === "puff") return E("\"6개월로 써 주세요\"", "고객 이력서를 보다 멈췄다. 인턴 3개월이 6개월로, 프로젝트 '참여'가 '총괄'로 바뀌어 있다. \"다들 이 정도는 한다던데요. 문장만 다듬어 주세요.\"", [c("사실대로 돌려놓게 하고, 3개월에 한 일을 숫자로 살린다", { stat: "write", dc: 45 }), c(`못 본 척 문장만 다듬는다 (+${won(P)})`), c("증명서와 다르면 합격이 취소된다고만 알려 준다")]);
  if (id === "colleague") return E("회사 후배가 고객으로", "같은 회사 후배가 크멍으로 상담을 신청했다. 프로필 사진만 봐도 안다. 후배는 아직 모르는 것 같다.", [c(`받는다 (+${won(P * 2)}, 회사 눈치 +8)`), c("정중히 거절한다")]);
  if (id === "blame") return E("저격글", "블로그에 \"그 컨설턴트, 첨삭이 다 복붙\"이라는 글이 올라왔다. 댓글이 달리기 시작했다.", [c("근거를 들어 반박글을 쓴다", { stat: "write", dc: 50 }), c("무시한다 (블로그 지수 −8%)")]);
  if (id === "parent") return E("어머니가 대신 상담을", "고객 어머니가 매일 전화한다. \"우리 애는 대기업 가야 해요. 공기업은 안 돼요.\" 정작 본인은 공기업을 원한다.", [c(`어머니 뜻대로 진행한다 (+${won(P)}, 멘탈 −6)`), c("본인과만 이야기한다", { stat: "talk", dc: 45 })]);
  if (id === "great") return E("대박 합격 후기", "고객이 대기업 최종 합격! 인별에 \"이분 아니었으면 못 붙었어요\" 후기를 올렸다. 팔로워 2만 명 계정이다.", [c("감사 인사를 남긴다 (후기 +3, 소개 +1)")]);
  if (id === "heavy") return E("감정이 넘어온다", "불합격한 고객이 밤 11시에 울면서 전화했다. \"저 이제 뭐 해야 해요?\" 내 마음도 같이 가라앉는다.", [c("끝까지 들어 준다 (멘탈 −6, 소개 +0.5)"), c("상담 시간은 지킨다고 말한다 (멘탈 −1)")]);
  // ───── f30 특이 요소 장면 ─────
  if (id === "f30_guar") { cs.guarSeen = true; const pp = Math.round(passProb(s, "edit") * 100), G = CS_F30.guar; return E("합격 보장 전쟁", `같은 카테고리 판매자가 '불합격 시 전액 환불'을 걸었다. 내 문의가 눈에 띄게 줄었다. 지금 내 고객 합격률은 약 ${pp}%. 보장을 걸면 결제는 늘지만, 떨어진 만큼 돌려줘야 한다.`, [c("보장 없이 실력으로 간다(지금대로)"), c(`불합격 50% 환불을 건다 (결제 +${Math.round(G[50].conv * 100)}%p)`), c(`전액 환불로 맞불 (결제 +${Math.round(G[100].conv * 100)}%p)`)]); }
  if (id === "f30_mask") { cs.maskSeen = true; return E("첫 합격 후기 캡처", "고객이 최종 합격 문자 캡처를 보내왔다. \"후기로 써 주셔도 돼요!\" 그런데 회사 이름, 고객 이름, 면접 질문까지 다 보인다.", [c("이름만 가리고 올린다"), c("회사·학교·질문까지 꼼꼼히 가린다 (합격 달마다 행동력 −1)"), c("고객이 괜찮대서 그대로 올린다 (후기 효과 +25%, 논란 위험)")]); }
  if (id === "f30_leak") { const K = CS_F30.leak, m = Math.round(K.cash * SYN.pi(s)); cs.leakT = s.t; cs.leakN = (cs.leakN || 0) + 1; s._csF30 = { cash: m }; return E("후기 속 개인정보", "취준 커뮤니티에 글이 올라왔다. \"이 컨설턴트 후기 캡처에 합격자 회사랑 이름 다 보임.\" 고객에게 전화가 왔다. \"회사 사람들이 다 알아요…\"", [c(`즉시 내리고 사과, 앞으로 꼼꼼히 가린다 (위로금 −${won(m)}, 후기 −${K.rev[0]})`), c("모자이크해서 다시 올리고 해명글을 쓴다", { stat: "write", dc: 50 }), c(`동의받은 거라며 버틴다 (후기 −${K.rev[2]}, 크멍 상세 −${K.kmong})`)]); }
  if (id === "f30_bid") {
    const B = CS_F30.bid, L = D.CS_LECT, emp = employedCs(s), left = Math.max(0, B.leaveMax - (cs.leave || 0));
    const per = Math.round((L.fee + skill(s) * L.perSkill + (s.fame || 0) * L.perFame) * SYN.pi(s) * mod(s, "lectureMult", 1) * B.mult * (1 - aiDrop(s) / 100 * CS_AI.lectFeeW)), tot = per * B.n, org = ORGS[(s.t + (cs.lectN || 0)) % ORGS.length];
    cs.bidT = s.t; s._csBid = { tot, org };
    const ch = [c("이번엔 넘긴다"), c(emp ? `연차 ${B.days}일 쓰고 제안 PT를 한다` : "제안 PT를 준비한다", { stat: "talk", dc: B.dc })];
    if (emp) ch.push(c(`저녁·주말 강의로 바꿔 제안 (강의료 ×${B.eveMult}, 연차 0)`, { stat: "charm", dc: B.eveDc }));
    return E("기관 강의 입찰", `${org} 취업 특강 ${B.n}회 입찰 공고가 떴다. 회당 ${won(per)}, 모두 ${won(tot)}. ${emp ? `강의는 평일 오후 2시. 올해 남은 연차 ${left}일.` : "회사를 안 다니니 시간은 문제없다."} 대학 강의 ${cs.lectN || 0}번 해 본 이력이 무기다.`, ch);
  }
  if (id === "noshow") return E("노쇼", "면접 코칭 예약 시간, 고객이 30분째 안 온다. 까톡도 안 읽는다. 다음 날 \"죄송해요, 환불 되나요?\"", [c("노쇼 규정대로 환불 안 한다 (후기 −1 위험)"), c(`그냥 환불해 준다 (−${won(P)})`)]);
  return null;
}
export function csEvChoose(s, i, ok) {
  const cs = s.cs, id = s.pending?.ev, out = [];
  if (id === "rpg_wall") return rpgWallChoose(s, i); // 12-14 직무 RPG 벽 장면
  if (MT.ON && String(id).startsWith("mt_")) return MT.choose(s, i, mtH(s)); // 12-19 멘티 장부: 소개 · 재방문 · 세 번째 탈락 장면
  if (id === "c2_lectbig") return c2LectBigChoose(s, i); // 11-28 대형 토크콘서트 제안(간다 / 거절)
  if (id === "ch_note") return [...(s.pending?.chNote || [])]; // 11-27 독백 장면 아래 작은 안내 줄
  const P = Math.round(D.CS_PRODUCTS.edit.price * D.CS_PRICE[LP(s)].mult * (cs.lv >= 4 ? 1.3 : 1) * 10);
  const cash = (v, k) => { s.cash += v; addMoney(s, v > 0 ? "inc" : "exp", k, Math.abs(v)); out.push(`돈 ${v > 0 ? "+" : "−"}${won(Math.abs(v))}`); };
  const ment = (v) => { s.mental = clamp(s.mental + v, 0, 100); out.push(`멘탈 ${v > 0 ? "+" : ""}${v}`); };
  const rev = (v) => { cs.reviews = Math.max(0, cs.reviews + v); out.push(`후기 ${v > 0 ? "+" : ""}${v}`); };
  if (id === "jinsang") { if (i === 0) { if (ok) ment(-2); else { rev(-2); ment(-5); out.push("별점 테러"); } } else if (i === 1) { s.hp = clamp(s.hp - 15, 0, s.hpMax); ment(-8); rev(0.5); out.push("스태미너 −15"); } else { cash(-P, "환불"); ment(2); } }
  if (id === "refund") { refundDo(s, i, ok, out); cs.rfY = cs.rfY?.y === s.year ? { ...cs.rfY, i, n: (cs.rfY.n || 1) + 1 } : { y: s.year, i, n: 1 }; } // 12-21 같은 결과 · 그해 고른 것을 적어 둔다
  if (id === "overprice") { if (i === 0) { const ks = ["low", "mid", "high", "ultra"]; const k = ks[Math.max(0, ks.indexOf(cs.price) - 1)]; cs.price = k; out.push(`가격을 '${D.CS_PRICE[k].n}' 단계로`); } else if (i === 1) { s.apNext -= 2; out.push(`${D.STATS[D.NICHES[cs.niche].stat]} +${gainStat(s, D.NICHES[cs.niche].stat, 5).toFixed(1)}`, "다음 달 행동력 −2"); } else rev(-2); }
  if (id === "stalker") { if (i === 0) { ment(-6); if (R(s).chance(0.4)) cs.stalk = s.t + 3; } else if (i === 1) { ment(-3); if (employedCs(s)) out.push(...applyEff(s, { eye: 5 })); } else { if (ok) out.push("\"...죄송해요. 선을 넘었네요.\""); else { ment(-12); cs.stalk = s.t + 2; out.push("오히려 더 집착하기 시작했다"); } } }
  if (id === "stalker2") { if (i === 0) { cash(-50, "법률 비용"); ment(-5); } else { cash(-300, "이사 비용"); cs.ch.kakao.m = Math.round(cs.ch.kakao.m * 0.7); out.push("오픈채팅 −30%"); } }
  if (id === "romance") { const who = s._csWho; if (who) { ensureRel(s, who); if (i === 0) { out.push(`${CHAR[who].name} 호감 +${addAff(s, who, 25)}`); s.rel[who].last = s.t; } else { addAff(s, who, 5); cs.refer += 0.3; out.push("소개 +"); } } }
  if (id === "ai") { if (i === 0) { s.apNext -= 1; rev(0.5); out.push("다음 달 행동력 −1"); } else if (i === 1) rev(-2); else { if (ok) { cs.aiCheck = true; out.push("이제부터 합격률 +2%p(AI 티 점검)"); } else { s.apNext -= 1; out.push("만들다 말았다. 다음 달 행동력 −1"); } } }
  if (id === "colleague") { if (i === 0) { cash(P * 2, "컨설팅"); out.push(...applyEff(s, { eye: 8 })); } else out.push("\"아, 네... 알겠습니다.\""); }
  if (id === "ghost") {
    if (i === 0) { if (ok) { rev(1); cs.refer += 0.3; out.push("소개 +0.3", "고객이 자기 이야기를 처음으로 말로 했다. 그대로 받아 적게 했다"); } else { ment(-2); out.push("\"그럼 써 주는 데로 갈게요.\" 결제가 취소됐다"); } }
    else if (i === 1) { cash(P * 2, "컨설팅"); if (R(s).chance(0.5)) { rev(-2); out.push("면접관이 자소서 내용을 묻자 고객이 답을 못 했다"); } else out.push("서류는 붙었다. 면접은 고객 혼자 들어간다"); }
    else { s.apNext -= 1; rev(0.5); out.push("다음 달 행동력 −1"); }
  }
  if (id === "puff") {
    if (i === 0) { if (ok) { rev(1); out.push("3개월 동안 처리한 건수를 세어 넣었다. 6개월보다 세 보였다"); } else { out.push("\"그럼 저만 손해잖아요.\" 고객이 환불을 요구했다"); cash(-P, "환불"); } }
    else if (i === 1) { cash(P, "컨설팅"); if (R(s).chance(0.3)) { rev(-2); ment(-4); out.push("입사 서류 검증에서 걸려 합격이 취소됐다. 고객은 내 이름을 댔다"); } else out.push("아무 일도 없었다. 이번에는"); }
    else { if (R(s).chance(0.5)) { rev(0.5); out.push("고객이 직접 3개월로 돌려놨다"); } else out.push("고객은 그대로 냈다. 내 손은 떠났다"); }
  }
  if (id === "blame") { if (i === 0) { if (ok) { cs.ch.blog.idx += 5; out.push("반박글이 더 많이 읽혔다, 블로그 지수 +5"); } else { cs.ch.blog.idx *= 0.9; rev(-1); out.push("불난 집에 부채질, 블로그 지수 −10%"); } } else { cs.ch.blog.idx *= 0.92; out.push("블로그 지수 −8%"); } }
  if (id === "parent") { if (i === 0) { cash(P, "컨설팅"); ment(-6); } else { if (ok) { rev(1); out.push("본인이 원하는 공기업으로. 고객이 고맙다고 했다"); } else { out.push("어머니가 화를 내며 환불을 요구했다"); cash(-P, "환불"); } } }
  if (id === "great") { rev(3); cs.refer += 1; out.push("소개 +1"); }
  if (id === "heavy") { if (i === 0) { ment(-6); cs.refer += 0.5; out.push("소개 +0.5"); } else ment(-1); }
  if (id === "f30_guar") { cs.guar = [0, 50, 100][i] ?? 0; out.push(`합격 보장: ${CS_F30.guar[cs.guar].n}`); if (cs.guar) out.push("불합격 고객에게 판매 때 약속한 만큼 돌려줘요"); }
  if (id === "f30_mask") { cs.mask = ["name", "full", "raw"][i] || "name"; out.push(`후기 가림: ${CS_F30.mask[cs.mask].n}`); }
  if (id === "f30_leak") {
    const K = CS_F30.leak, kq = () => { cs.ch.kmong.q = Math.max(0, cs.ch.kmong.q - K.kmong); out.push(`크멍 상세 −${K.kmong}`); };
    if (i === 0) { cash(-(s._csF30?.cash || K.cash), "위로금"); rev(-K.rev[0]); cs.mask = "full"; out.push("후기 가림: 꼼꼼히 가림"); }
    else if (i === 1) { if (ok) { rev(-1); out.push("해명이 받아들여졌다"); } else { rev(-K.rev[1]); kq(); } }
    else { rev(-K.rev[2]); ment(-4); kq(); }
    s._csF30 = null;
  }
  if (id === "f30_bid") {
    const B = CS_F30.bid, b = s._csBid || { tot: 0 }; s._csBid = null;
    if (i === 0) out.push("다음 공고를 기다린다");
    else if (!ok) { ment(-3); out.push("탈락. 제안서는 다음에 다시 쓸 수 있다"); }
    else {
      const eve = i === 2, tot = Math.round(b.tot * (eve ? B.eveMult : 1));
      cash(tot, "강의료"); cs.refer += 1; cs.lectN = (cs.lectN || 0) + B.n; cs.offers = Math.min(D.CS_LECT.maxOffers, (cs.offers || 0) + 1);
      out.push(`낙찰! 특강 ${B.n}회`, "소개 +1 · 다른 기관 섭외 +1", giveBrk(s, "talk", "기관 강의"));
      if (eve) { s.hp = clamp(s.hp - 6, 0, s.hpMax); out.push("스태미너 −6(주말 강의)"); }
      else if (employedCs(s)) { cs.leave = (cs.leave || 0) + B.days; out.push(`연차 ${B.days}일 사용(올해 ${cs.leave}/${B.leaveMax}일)`); if (cs.leave > B.leaveMax) out.push("연차가 모자라 반차·조퇴로 메웠다", ...applyEff(s, { eye: B.overEye })); }
    }
  }
  if (id === "noshow") { if (i === 0) { if (R(s).chance(0.5)) rev(-1); else out.push("고객이 수긍했다"); } else cash(-P, "환불"); }
  return out;
}
export function passive(s) { return Math.round(s.cs.vod.income || 0); }
export function todos(s) {
  const cs = s.cs, t = [];
  if (D.CSDESK_ON && cs.open && cs.dk?.adAsk) t.push({ lv: 1, text: "컨설팅 광고 방식을 정해 주세요", go: "cs" });
  if (D.CSDESK_ON && cs.open && adLosing(s)) t.push({ lv: 1, text: `컨설팅 광고가 최근 석 달을 합치면 손해예요(월 ${won(cs.ads + adFeeOf(s))})`, go: "cs" }); /* 11-30 QA B-2 */
  if (!cs.open && cs.niche) { const st = entrySteps(s).find((x) => !x.done); if (st) t.push({ lv: 1, text: `컨설팅 개업 준비: ${st.n}`, go: "cs" }); }
  if (cs.queue.length) { const units = cs.queue.reduce((a, q) => a + q.left, 0); const ap = Math.ceil(units / (D.CSDESK_ON ? deskSlots(s, 1).n : capacity(s, 1))); const late = cs.queue.filter((q) => q.wait >= 1).length; t.push({ lv: late ? 2 : 1, text: `컨설팅 대기 고객 ${cs.queue.length}명(행동 ${ap}번)${late ? ` · ${late}명은 이번 달 안 하면 취소` : ""}`, go: "cs" }); }
  if (cs.open && cs.ch.blog.posts && s.t - cs.ch.blog.lastT >= 2 && !(D.CSDESK_ON && deskStage(s) < 2)) t.push({ lv: 0, text: `블로그 ${s.t - cs.ch.blog.lastT}개월째 글 없음(검색 지수 하락 중)`, go: "cs" });
  if (cs.open && [2, 8].includes(s.cal) && !(D.CSDESK_ON && deskStage(s) < 2)) t.push({ lv: 1, text: `다음 달 ${s.cal === 2 ? "상반기" : "하반기"} 공채: 문의 폭증 대비(템플릿·코치)`, go: "cs" });
  if (cs.open && (cs.cold?.on || cs.cold?.warned)) t.push({ lv: 0, text: cs.cold.on ? `채용 한파 ${Math.max(0, cs.cold.end - s.t)}달 남음: 문의는 몰린다, 합격률과 환불을 챙기기` : `채용 한파 예고: 약 ${Math.max(1, cs.cold.at - s.t)}달 뒤${cs.guar ? " · 합격 보장을 다시 보기" : ""}`, go: "cs" });
  { const fs = formStat(s); if (cs.open && fs.open && fs.a < fs.target && (fs.f > 0 || s.t >= CS_CH.form.from - 12)) t.push({ lv: fs.f >= 0.1 && fs.a < 40 ? 1 : 0, text: `전형 대응도 ${Math.round(fs.a)}: 새 전형 연구(행동 1번)`, go: "cs" }); }
  if (cs.offers && !(D.CSDESK_ON && cs.open && deskStage(s) < 4)) t.push({ lv: 1, text: `강의 섭외 ${cs.offers}건 대기`, go: "cs" });
  if (D.CS2_ON) c2Todos(s, t);
  if (D.CS2_ON && c2LectOn() && s.cs.c2?.lect?.length) t.push({ lv: 1, text: `강의 제안 ${s.cs.c2.lect.length}건(값 보고 고르기)`, go: "cs" });
  return t;
}

// ───────── f30 특이 요소: 장면 고르기 · 보드 조작 · 보드 칸 · 시험 ─────────
function f30Pick(s, r, leak, pass) {
  const cs = s.cs, B = CS_F30.bid;
  if (leak && s.t - (cs.leakT ?? -99) >= CS_F30.leak.gap) return "f30_leak";
  if (!cs.guarSeen && cs.reviews >= CS_F30.guarRev && r.chance(0.5)) return "f30_guar";
  if (!cs.maskSeen && pass > 0) return "f30_mask";
  if (!(D.CS2_ON && c2LectOn()) && (cs.lectN || 0) >= 1 && cs.reviews >= D.CS_LECT.rev && B.cal.includes(s.cal) && s.t - (cs.bidT ?? -99) >= B.gap && r.chance(B.p)) return "f30_bid";
  return null;
}
export const passRate = (s) => passProb(s, "edit");
// 보드 버튼: "g:50"(합격 보장) · "m:full"(후기 가림)
export function setPolicy(s, key) {
  const cs = s.cs, [k, v] = String(key).split(":");
  if (D.CS2_ON && k === "c2") return c2Do(s, String(key).split(":").slice(1));
  if (D.CSDESK_ON && k === "desk") return deskDo(s, String(key).split(":").slice(1));
  if (k === "grp") return grpSet(s, v, String(key).split(":")[2]); // 12-10 그룹 스터디: 주제·정원·회비
  if (k === "rpg") return rpgPol(s, String(key).split(":").slice(1)); // 12-14 직무 RPG: 간판 직군 · 채용 설명회 영상
  if (k === "mt") return MT.ON ? mtDo(s, String(key).split(":").slice(1)) : { ok: false, msg: "" }; // 12-19 멘티 장부: 문의함 받기 · 보내기 · 자동 받기 · 후기 답글
  if (D.CS2_ON && k === "p") return setPrice(s, v);
  if (k === "g" && CS_F30.guar[+v]) { cs.guar = +v; cs.guarSeen = true; return { ok: true, msg: `합격 보장: ${CS_F30.guar[+v].n}${+v ? " (이번 달부터 파는 상품에 적용)" : ""}` }; }
  if (k === "f" && v === "study") return studyForm(s); // 11-27 새 전형 연구(행동력 1)
  if (k === "m" && CS_F30.mask[v]) { cs.mask = v; cs.maskSeen = true; return { ok: true, msg: `후기 가림: ${CS_F30.mask[v].n}` }; }
  return { ok: false, msg: "" };
}
// 컨설팅 보드 '운영 원칙' 칸(ui.js pgCS 가 부른다). 조건을 가질 때만 보인다
// 11-26 챌린지 칸: 살아 있는 실적 · 채용 한파(f30Box 앞에 붙는다)
function chBox(S) {
  const cs = S.cs, L = CS_CH.live, C = CS_CH.cold, P = CS_CH.prem, F = CS_CH.form, K = CS_CH.k, cd = cs.cold, st = liveStat(S);
  const stage = cd?.on ? "on" : cd?.warned ? "warn" : "";
  if (S.t < L.from - 6 && !stage) return "";
  const ks = cs.niches?.length ? cs.niches : ["newgrad"], coldX = stage === "on" ? ks.reduce((a, k) => a + coldLeadRaw(k), 0) / ks.length : 1, x = st.mult * coldX;
  const up = Math.round(C.lead * 100), pp = Math.round(C.pass * 100), rf = Math.round(C.refund * K * 100), d = Math.round((1 - st.mult) * 100);
  const cr = st.cold, crTxt = cr.ok ? ` 이번 한파 합격률 ${Math.round(cr.rate * 100)}% (평소 ${Math.round(cr.base * 100)}%)` : cr.base > 0 ? ` 평소 합격률 ${Math.round(cr.base * 100)}%` : "";
  const why = st.phase === "cold" ? `지금은 문의가 몰려요. 떨어지는 사람이 많으면 한파 뒤에 문의가 빠져요.${crTxt}`
    : st.phase === "after" ? `한파 때 합격률이 ${Math.round(cr.rate * 100)}%로 내려가 후기가 덜 모였어요(평소 ${Math.round(cr.base * 100)}%). 문의 −${d}%. 합격자를 내면 회복돼요.`
    : S.t < L.from ? "4년 차부터 최근 1년 합격을 평소와 견줘요. 꾸준히 내면 벌점이 없어요. 쉬면 깎여요." : !st.on ? "아직 벌점이 없어요. 꾸준히 내면 벌점이 없어요. 쉬면 깎여요." : d < 1 ? "꾸준히 내면 벌점이 없어요. 쉬면 깎여요. 지금은 벌점 0이에요." : `${st.dry > 0 ? `${st.z}달째 합격자가 없어요. ` : ""}최근 1년 합격이 평소만 못해 문의와 신뢰가 ${d}% 줄었어요. 다시 합격자를 내면 돌아와요.`;
  const cold = stage === "on" ? `<div class="tiny bad" style="margin-top:8px"><span class="tag">채용 한파</span> 진행 중 · 남은 ${Math.max(0, cd.end - S.t)}달 · 신입 쪽 문의 +${up}% · 합격률 −${pp}%p · 떨어진 고객 ${Math.round(Math.min(0.6, C.failRef * K) * 100)}%가 환불 요구${rf ? ` · 실력 부족 환불 +${rf}%` : ""}</div>`
    : stage === "warn" ? `<div class="tiny bad" style="margin-top:8px"><span class="tag">한파 예고</span> 약 ${Math.max(1, cd.at - S.t)}달 뒤 채용 한파 · 문의는 늘고 합격률은 내려가요</div>` : "";
  const tip = stage ? `<div class="tiny muted" style="margin-top:4px">한파는 일은 많은데 뒤가 무서운 시기예요. 붙여 주지 못하면 환불 요구가 오고${cs.guar ? ", 걸어 둔 합격 보장은 약속보다 더 돌려 달라는 말까지 나와요" : ", 합격 보장을 걸면 더 아파요"}. 경력 이직은 한파를 타지 않아요.</div>` : "";
  const liveCard = `<div class="card"><h3>살아 있는 실적 <small>문의 ×${x.toFixed(2)}</small></h3><div class="kv"><div><div class="k">최근 1년 합격</div><div class="v ${st.on && st.r < 1 && st.phase !== "cold" ? "bad" : ""}">${st.recent}명</div></div><div><div class="k">평소 1년(기준)</div><div class="v">${st.usual}명</div></div><div><div class="k">지금 문의 배율</div><div class="v ${x < 0.95 ? "bad" : x > 1.02 ? "good" : ""}">×${x.toFixed(2)}</div></div></div>
    <div class="tiny muted" style="margin-top:6px">${why}</div>${cold}${tip}</div>`;
  // AI와 전형 변화
  if (!cs.premSeen && !cs.formSeen) return liveCard;
  const ps = premStat(S), fs = formStat(S), pc = Math.round(ps.cut * 100), fc = Math.round(fs.f * 100), a = Math.round(fs.a), pn = D.CS_PRICE[ps.k].n;
  const lostPct = Math.round(ks.reduce((s0, k) => s0 + (1 - formX(S, k)), 0) / ks.length * 100);
  const shWhy = [ps.sk >= 0.5 ? "실력이 가격 기준을 넉넉히 넘어요" : "", ps.lv >= 0.99 ? "합격 실적이 살아 있어요" : ""].filter(Boolean);
  const premLine = D.CS2_ON ? "자기소개서는 AI 때문에 비싸게 못 팔아요(보통까지만). 종합·이직·공기업 같은 사람별 전략은 가격대로 깎이지 않아요." : S.t < P.from ? `7년 차부터 가격대가 높을수록 문의와 결제가 줄어요(저가는 그대로). 지금 가격대: ${pn}.`
    : ps.perYear <= 0 ? `${pn} 가격대는 AI 때문에 줄지 않아요.`
    : `${pn} 가격대 문의 −${pc}%(해마다 −${Math.round(ps.perYear * 100)}%, 최대 −${Math.round(ps.max * 100)}%). ${shWhy.length ? `${shWhy.join(", ")}: 원래 −${Math.round(ps.raw * 100)}%에서 덜 맞는 중이에요.` : "실력이 가격 기준을 넉넉히 넘거나 합격 실적이 살아 있으면 절반까지 덜 맞아요."}`;
  const formLine = !cs.formSeen ? "" : S.t < F.from ? "7년 차부터 자소서 수요가 해마다 조금씩 새 전형(직무 과제·역량 검사·포트폴리오·직무 면접)으로 옮겨 가요. 미리 연구해 두면 그대로 받아요."
    : `자소서 수요 −${fc}%가 새 전형으로 옮겨 갔어요. 대응도만큼만 받아요. 지금 내 문의 ${lostPct > 0 ? `−${lostPct}%` : lostPct < 0 ? `+${-lostPct}%` : "±0%"}. 전형은 2~3년마다 또 바뀌어 대응도가 ${F.shiftCut} 깎여요.`;
  const bar = cs.formSeen ? `<div class="tiny muted" style="margin-top:8px">전형 대응도 ${a}/100</div><div class="meter"><i style="width:${a}%;background:${a >= fs.target ? "var(--green)" : "var(--blue)"}"></i></div>
    <div class="pick" style="margin-top:6px"><button data-cspol="f:study"><b>새 전형 연구 ⚡1</b><span class="tiny muted">대응도 +${F.study}~${F.study + 2} · 새 전형 고객을 합격시켜도 올라요</span></button></div>` : "";
  return liveCard + `<div class="card"><h3>AI와 전형 변화 <small>${pn}</small></h3><div class="kv"><div><div class="k">내 가격대 문의</div><div class="v ${pc >= 5 ? "bad" : ""}">${pc ? "−" + pc + "%" : "그대로"}</div></div><div><div class="k">자소서 수요</div><div class="v ${fc >= 5 ? "bad" : ""}">${fc ? "−" + fc + "%" : "그대로"}</div></div><div><div class="k">전형 대응도</div><div class="v ${a >= fs.target ? "good" : ""}">${a}</div></div></div>
    <div class="tiny muted" style="margin-top:6px">${premLine}</div>${formLine ? `<div class="tiny muted" style="margin-top:4px">${formLine}</div>` : ""}${bar}</div>`;
}
export function f30Box(S, esc, won) { const cs = S.cs; if (!cs.open) return ""; return chBox(S) + f30Core(S, esc, won); }
function f30Core(S, esc, won) {
  const cs = S.cs;
  const showG = cs.guarSeen || cs.reviews >= CS_F30.guarRev, showM = cs.maskSeen || cs.passes > 0, showL = (cs.lectN || 0) > 0;
  const drop = aiDrop(S), a = drop >= 5 ? `<div class="tiny bad" style="margin-top:8px">AI 대세: 내 ${D.CS2_ON ? "가벼운 상품(자소서·면접) " : ""}문의 −${drop}%(신입 취업 쪽이 해마다 더 줄어요). ${D.CS2_ON ? "사람별 전략(종합·이직·공기업) 문의는 줄지 않아요" : "경력 이직은 줄지 않아요"}. 강의는 버팀목이지만 강의료와 섭외도 같이 줄어요.</div>` : "";
  if (!showG && !showM && !showL && !a) return "";
  const pp = Math.round(passProb(S, "edit") * 100), G = CS_F30.guar[cs.guar || 0];
  const btn = (attr, on, n, d) => `<button class="${on ? "on" : ""}" data-cspol="${attr}"><b>${esc(n)}</b><span class="tiny muted">${esc(d)}</span></button>`;
  const g = showG ? `<div class="sec" style="margin-top:0">합격 보장 <span class="tiny muted">· 내 고객 합격률 약 ${pp}%</span></div>
    <div class="pick">${Object.entries(CS_F30.guar).map(([k, x]) => btn(`g:${k}`, (cs.guar || 0) === +k, x.n, x.d)).join("")}</div>
    ${G.back ? `<div class="tiny ${cs.gRefN ? "bad" : "muted"}" style="margin-top:4px">불합격하면 약 ${100 - pp}% 고객에게 ${Math.round(G.back * 100)}% 환불${cs.gRefAll ? ` · 지금까지 −${won(Math.round(cs.gRefAll))}` : ""}</div>` : ""}` : "";
  const m = showM ? `<div class="sec" style="margin-top:8px">합격 후기 가림 <span class="tiny muted">${cs.leakN ? `· 논란 ${cs.leakN}번` : ""}</span></div>
    <div class="pick">${Object.entries(CS_F30.mask).map(([k, x]) => btn(`m:${k}`, (cs.mask || "name") === k, x.n, x.d)).join("")}</div>` : "";
  const l = showL ? `<div class="tiny muted" style="margin-top:8px">강의 ${cs.lectN}회${employedCs(S) ? ` · 올해 연차 ${cs.leave || 0}/${CS_F30.bid.leaveMax}일` : ""} · 기관 입찰은 2·3·8·9월 예산 시즌에 와요</div>` : "";
  return `<div class="card"><h3>운영 원칙 <small>${esc(G.n)}</small></h3>${g}${m}${l}${a}
    <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">자세히 ▾</summary><div class="tiny muted" style="margin-top:4px">합격 보장은 결제를 늘리지만, 채용 한파처럼 시즌이 나쁘면 불합격이 몰려 환불도 몰려요. 실력(합격률)이 높을수록 남는 장사예요. 후기를 대충 가리면 회사·이름이 비쳐 논란이 터질 수 있어요. 대학 강의를 한 번 하면 기관 특강 입찰 공고가 오고, 평일 강의는 연차를 써야 해요.</div></details></div>`;
}
// 시험(#autoN-cs-f30guar|f30mask|f30leak|f30bid): 장면을 바로 만든다
export function f30Scene(s, r, what) {
  const cs = s.cs; if (!cs.niche) setNiche(s, "newgrad"); cs.open = true; cs.lectN = Math.max(1, cs.lectN || 0); cs.reviews = Math.max(cs.reviews, 12);
  const id = { guar: "f30_guar", mask: "f30_mask", leak: "f30_leak", bid: "f30_bid" }[what];
  return id ? csEv(s, r, id) : null;
}

// ═════════ 11-27 처방형 개편: 가격대별 상품 + 사람별 합격 전략(스위치 defs.js CS2_ON) ═════════
// 싼 상품(자기소개서 저가~보통 · 면접 저가~보통)은 위 흐름 그대로다. 비싼 상품(면접 프리미엄 · 종합 · 이직 · 공기업)은 고객 한 명 한 명이 "전략 고객"(s.cs.c2.cases)이 된다.
// 전략 고객: 지원자 카드(막힌 곳 × 사람 × 성향, 일부 ???) × 목표(회사 유형 × 직무) → 방법론 카드로 칸을 채운다 → 눈높이 설득 → 결과 달에 지원 깔때기가 확률로 굴러간다 → 합격 사례집.
// 자료는 cs_data.js 에만 있다. 상태는 s.cs.c2 하나에만 둔다(스위치가 꺼져 있으면 만들지도 읽지도 않는다).
export { C2D };
const B2 = C2D.C2_BAL;
// 12-16 대표 "단계가 오를수록 위로 올라가는 게 맞아, 대신 인원은 줄어들어": 인원을 줄인 만큼 프리미엄·최고가 값을 올린다(표준은 그대로). 봇 시험: CSFEE='[1.3,1.5]'
if (!D.CS_HANDS_ON) B2.fullReq.cases = 5; // 끈 판은 예전 조건
const FEE_X = (() => { const v = !D.CS_HANDS_ON ? [1, 1] : typeof process !== "undefined" && process.env?.CSFEE ? JSON.parse(process.env.CSFEE) : B2.feeX; return { prem: v[0], top: v[1] }; })();
const TOP0 = Object.fromEntries(Object.entries(C2D.FIELDS).filter(([, F]) => F.price?.top).map(([k, F]) => [k, [F.price.top[0], F.price.top[4]]])); // 문의 곡선은 처음 값 눈금(300~)으로 본다
if (D.CS_LECT2_ON) for (const [k, o] of Object.entries(B2.fee2)) Object.assign(C2D.FIELDS[k].price, o);
else for (const F of Object.values(C2D.FIELDS)) for (const t of ["prem", "top"]) if (F.price?.[t] && FEE_X[t] !== 1) F.price[t] = F.price[t].map((x) => Math.round(x * FEE_X[t] / 5) * 5);
if (typeof process !== "undefined" && process.env?.CS2B) { const o = JSON.parse(process.env.CS2B); for (const k of Object.keys(o)) { if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) && B2[k] && typeof B2[k] === "object" && !Array.isArray(B2[k])) Object.assign(B2[k], o[k]); else B2[k] = o[k]; } } // 봇 시험용
const C2CARD = Object.fromEntries(C2D.CARDS.map((c) => [c.id, c]));
const c2Interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const [x0, y0] = tb[i - 1], [x1, y1] = tb[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return tb[tb.length - 1][1]; };
// 가볍게 파는 상품의 가격대. 스위치가 꺼져 있으면 지금 가격대 그대로
function LP(s) { if (!D.CS2_ON) return s.cs.price; const p = s.cs.price || "low", iv = s.cs.niches.includes("interview"); return p === "ultra" ? (iv ? "high" : "mid") : p === "high" && !iv ? "mid" : p; }
function c2LightKey(s) { const p = LP(s); return p === "high" ? "mid" : p; } // 가벼운 상품은 보통까지(면접 프리미엄은 전략 고객으로 간다)
function c2ConvKey(s) { const p = LP(s); return p === "high" && s.cs.niche !== "interview" ? "mid" : p; }
const c2NicheN = (k) => ({ newgrad: "자기소개서", interview: "면접", public: "공기업컨설팅", career: "이직컨설팅" }[k] || k);
function c2NicheWhy(s, k) {
  const cs = s.cs; if (cs.niches.includes(k) || (k !== "public" && k !== "career")) return "";
  if (!cs.niche) return `${c2NicheN(k)}은 종합만 있어요. 자기소개서나 면접으로 시작해 합격 실적을 쌓으면 열려요`;
  if (!c2Std(s)) return `${c2NicheN(k)}은 종합컨설팅이 열린 뒤에 열 수 있어요(${c2Gate(s, "total", "std").why.join(" · ")})`;
  return "";
}
// 예전 저장의 컨설팅 달 수: 월별 기록(s.hist)에서 컨설팅 수입이 처음 잡힌 달부터. 기록이 없으면 합격 기록을 시작한 달 · 합격자 · 후기 수로 어림한다(합격 한 명 · 후기 하나를 한 달로 본다)
function c2OpenMo(s) { const cs = s.cs, h = (s.hist || []).find((x) => (x.cs || 0) !== 0), a = h && h.t !== undefined ? s.t - h.t + 1 : 0, b = cs.passT0 !== undefined ? s.t - cs.passT0 : 0, c = Math.min(s.t || 0, Math.max(cs.passes || 0, Math.floor(cs.reviews || 0))); return Math.max(0, Math.round(a > 0 ? a : Math.max(b, c))); }
// 넘어온 뒤 새 규칙으로 12달이 차기 전에는 예전 수입으로 본업 신호를 띄우지 않는다: 연말 신호(yearend.js)는 s.fullAsk 보다 높은 단계만 묻으므로 그동안만 올려 두었다가 돌려놓는다
// 11-28 넘어온 저장 완충: 예전 규칙으로 하던 판이 새 구조로 넘어오면 수입이 한 번에 꺾인다(이직 길 월 1,629만 → 657만).
// 넘어온 달(c2.migT) 직전 12달의 컨설팅 월평균(예전 규칙, s.hist)과 새 규칙 수입(넘어온 뒤 최근 12달 평균)의 차이를 '예전 단골 정리 수입'으로 메운다.
// 넘어온 달 100% → mo 달에 걸쳐 0 으로 곧게 준다. 차이가 월 min 만 미만이면 주지 않는다. 물가 반영 없음. 컨설팅을 접으면 끝. 처음부터 새 규칙으로 한 판(migT 없음)은 아무 일도 없다(주사위도 안 쓴다).
const C2_EASE = { mo: 24, min: 50, base: 12, need: 3, key: "예전 단골 정리 수입" };
function c2EaseHist(s) { const h = s.hist || [], n = h.length; return h.map((x, i) => ({ t: x.t !== undefined ? x.t : s.t - (n - i), cs: x.cs || 0 })); }
function c2Ease(s, prof, notes) {
  const cs = s.cs, c2 = cs.c2, K = C2_EASE; if (!c2 || c2.migT === undefined) return; const z = c2.ez || (c2.ez = {}); if (z.end) return;
  const H = c2EaseHist(s), k = s.t - c2.migT;
  if (z.b === undefined) { const o = H.filter((x) => x.t < c2.migT && x.t >= c2.migT - K.base); z.b = o.length >= K.need ? Math.round(o.reduce((a, x) => a + x.cs, 0) / o.length) : 0; }
  if (k >= K.mo || !cs.open || !(s.sj?.active || []).includes("cs") || z.b < K.min) { /* 접으면 끝: 접은 뒤에도 cs.open 은 checkOpen 이 다시 켜므로 하고 있는 투잡 목록으로 본다 */ if (z.on) notes.push("컨설팅: 예전 단골 정리가 끝났어요. 이제부터는 새 상품 수입만 들어와요"); z.end = 1; z.v = 0; return; }
  const nw = [...H.filter((x) => x.t >= c2.migT && x.t < s.t).slice(-(K.base - 1)).map((x) => x.cs), prof], gap = z.b - nw.reduce((a, x) => a + x, 0) / nw.length;
  const v = gap >= K.min ? Math.round(gap * (1 - k / K.mo)) : 0; z.v = Math.max(0, v); if (z.v <= 0) return;
  s.cash += z.v; addMoney(s, "inc", K.key, z.v);
  if (!z.on) { z.on = 1; notes.push(`컨설팅: 상품 구성이 바뀌어 예전 단골을 정리하는 동안 '${K.key}'이 들어와요(이번 달 +${won(z.v)}). ${K.mo - k}달에 걸쳐 조금씩 줄어요`); }
}
function c2EaseLine(S, wonF) { const c2 = S.cs.c2, z = c2?.ez; if (!z || z.end || !z.on || c2.migT === undefined) return ""; if (!(z.v > 0)) return ""; const m = Math.max(0, C2_EASE.mo - (S.t - c2.migT)); return `<div class="tiny" style="margin-top:6px"><span class="tag gold">${C2_EASE.key} +${wonF(z.v || 0)} · 앞으로 ${m}달</span> <span class="muted">예전 규칙 때 수입과의 차이를 메워 줘요. 달마다 줄어요.</span></div>`; }
function c2MigTick(s) { const c2 = c2of(s); if (c2.migT === undefined) return; if (s.t < c2.migT + 11 && !BIG.isFull(s)) { if (c2.askHold === undefined) c2.askHold = s.fullAsk || 0; s.fullAsk = 9; } else if (c2.askHold !== undefined) { s.fullAsk = c2.askHold; delete c2.askHold; } }
export function c2of(s) {
  const cs = s.cs;
  if (!cs.c2) {
    cs.c2 = { v: 1, cards: {}, notes: {}, cases: [], wait: [], seq: 0, open: {}, sell: {}, topP: { total: 2, public: 2, move: 2 }, sp: {}, spAll: 0, ui: {}, back: [], log: [], st: { n: 0, rev: 0, ref: 0, win: 0, lose: 0, left: 0 },
      und: cs.open ? (cs.passes || 0) * B2.und.light + Math.min(120, cs.reviews || 0) * (B2.und.k ?? 1) : 0, undBase: Math.max(0, Math.round((typeof process !== "undefined" && +process.env?.UNDBASE) || +s.ng?.und?.cs || 0)), stage: 1 }; // und: 이번 생에 쌓은 업의 이해도 · undBase: 전생에서 가져온 점수(회차 넘기기가 s.ng.und.cs 에 넣어 준다)
    if (cs.open && (cs.passes || 0) >= 3) { cs.c2.migT = s.t; cs.c2.mo = c2OpenMo(s); } // 11-28 예전 저장(이미 합격자가 있는 채로 새 구조에 처음 들어옴): 넘어온 달을 적고, 컨설팅 햇수는 개업한 달부터 센다
    if (cs.open && ["high", "ultra"].includes(cs.price) && cs.niches.some((k) => k !== "interview" && k !== "career")) cs.c2.grant = 1; // 예전 저장: 자소서를 고가로 팔던 사람은 종합 표준이 열린 채로 넘어온다
    c2Cards(s);
  }
  return cs.c2;
}
const c2Key = (f, tier) => f + ":" + tier;
const c2NoteN = (c2) => Object.values(c2.notes).filter((n) => n.win).length;
// 관문: 그 분야·등급을 팔 수 있나. 능력치(글쓰기·말빨 가운데 높은 쪽)와 업의 이해도를 둘 다 채워야 한다. why: 모자란 것
export function c2Gate(s, f, tier) {
  const cs = s.cs, c2 = c2of(s), G = B2.gate[tier], why = [], st = Math.floor(Math.max(s.st.write || 0, s.st.talk || 0)), u = undV(s);
  if (D.CSDESK_ON && cs.open && deskStage(s) < 2) return { ok: false, why: ["2단계 「이름 알리기」(후기 10개 · 고객 20명)"] }; // 11-29 종합이 2단계보다 먼저 열리지 않게
  if (tier === "mini") { if (!cs.niches.includes("interview")) why.push("면접 포지션"); if (cs.reviews < G.rev) why.push(`후기 ${G.rev}개(지금 ${Math.floor(cs.reviews)})`); if ((s.st.talk || 0) < G.stat) why.push(`말빨 ${G.stat}(지금 ${Math.floor(s.st.talk || 0)})`); if (u < G.und) why.push(`업의 이해도 ${G.und}(지금 ${u})`); if (LP(s) !== "high") why.push("가격을 면접 프리미엄으로"); return { ok: !why.length, why }; }
  const F = C2D.FIELDS[f];
  if (F.niche && !cs.niches.includes(F.niche)) why.push(f === "move" ? `이직 포지션(커리어 ${D.NICHES.career.req.career} · 회사 ${D.NICHES.career.req.years}년 · 합격 ${D.CS_CAREER_PASS}명 · Lv3)` : `공기업 포지션(커리어 ${D.NICHES.public.req.career} · Lv3)`);
  if (D.CSDESK_ON && cs.open && tier === "std" && c2.open[c2Key(f, tier)] === undefined && s.t - (dkOf(s).s2t ?? -99) < DESK_BAL.s2Wait) why.push(`2단계에 오른 ${DESK_BAL.s2Wait}달 뒤부터(지금 ${s.t - (dkOf(s).s2t ?? -99)}달째)`); /* 11-29 대표 확정: 2단계를 석 달은 지내고 3단계가 열린다 */ if (D.CSDESK_ON && tier === "std" && c2.open[c2Key(f, tier)] === undefined && (cs.passes || 0) < DESK_BAL.s3Pass) why.push(`합격 ${DESK_BAL.s3Pass}명(지금 ${cs.passes || 0})`); /* 11-29 2단계를 건너뛰지 않게 */
  if (tier === "std" && c2.grant) return { ok: !why.length, why };
  if (st < G.stat) why.push(`글쓰기나 말빨 ${G.stat}(지금 ${st})`); if (u < G.und) why.push(`업의 이해도 ${G.und}(지금 ${u})`);
  if (G.yrs && (c2.mo || 0) < G.yrs * 12) why.push(`컨설팅 ${G.yrs}년 차부터(지금 ${Math.floor((c2.mo || 0) / 12) + 1}년 차)`);
  return { ok: !why.length, why };
}
// ── 업의 이해도(세차·컨설팅·과외 공통 꼴). 상한 없이 쌓인다: 합격 사례가 주, 일한 기간은 보조. 전형이 바뀌면 조금 빠진다 ──
const undV = (s) => Math.round((s.cs.c2?.und || 0) + (s.cs.c2?.undBase || 0));
function undAdd(s, v) { const c2 = c2of(s), U = B2.und, g = v / (1 + (c2.und || 0) / U.slow); c2.und = (c2.und || 0) + g; return g; }
// 11-28 공통 카드: 등급과 업계 상위 %는 engine/und.js 의 공통 사다리가 계산한다(여기 고유 등급은 없앴다). 아래 둘은 공통 카드에 넣는 컨설팅 글
export function c2UndFoot(s) { const v = undV(s), G = B2.gate, L = [[G.std.und, "종합컨설팅 표준"], [G.mini.und, "면접 프리미엄"], [G.prem.und, "프리미엄"], [B2.fullReq.und, "본업 조건"], [G.top.und, "최고가"]].sort((x, y) => x[0] - y[0]), n = L.find((x) => v < x[0]); return n ? `다음 문턱: ${n[1]} ${n[0].toLocaleString("ko-KR")}점(${(n[0] - v).toLocaleString("ko-KR")}점 남음)` : "상품 문턱을 모두 넘었어요"; }
export function c2UndHow() { const U = B2.und, W = U.win; return `고객이 합격할 때마다 쌓여요. 자기소개서·면접 +${U.light}, 면접 프리미엄 +${W.mini}, 표준 +${W.std}, 프리미엄 +${W.prem}, 최고가 +${W.top}(일한 달마다 +${U.month}). 눈높이 차이가 큰 고객, 채용 한파 때의 합격은 더 크게 오르고, 그 분야·등급의 첫 합격은 ${U.first}배예요. 점수가 쌓일수록 천천히 오르고, 전형이 바뀌면 ${Math.round(U.shift * 100)}% 빠져요.`; }
export function understanding(s) {
  if (!D.CS2_ON || !s.cs?.niche) return null;
  const c2 = c2of(s), v = undV(s);
  return { v, stage: c2.stage || 1, sub: `합격 사례집 ${c2NoteN(c2)}건`, name: "업의 이해도", base: c2.undBase || 0 };
}
const UND_MONO = {
  3: ["이제는 사람이 어렵다", "지원자 서류를 받으면 어디가 막혔는지 금방 보인다. 어디에 넣어야 붙는지도 안다. 사례집을 넘기면 비슷한 사람이 꼭 있다.\n\n컨설팅 자체는 더 어렵지 않다. 어려운 것은 그다음이다. 눈높이를 못 내리는 사람, 연락이 끊기는 사람, 떨어지고 나서 돈 얘기를 꺼내는 사람. 일이 사람 관리로 넘어왔다."],
};
function undMonth(s, lightPass, notes, scenes) {
  const c2 = c2of(s), U = B2.und;
  undAdd(s, U.month + lightPass * U.light);
  const st = c2.stage || 1, to = c2.open["total:std"] === undefined ? 1 : undV(s) >= U.stage3 ? 3 : 2;
  if (to > st) { c2.stage = to; if (to === 3 && scenes) scenes.push(chStory("컨설팅", UND_MONO[3][0], UND_MONO[3][1], "consult", ["업의 이해도가 깊어졌어요", "합격 사례집에 있는 조합은 전략이 저절로 채워져요", "이제 승부는 설득과 고객 관리예요"])); }
}
const c2Std = (s) => !!c2of(s).open["total:std"] || c2Gate(s, "total", "std").ok;
const c2Tiers = (f) => (f === "interview" ? ["mini"] : ["std", "prem", "top"]);
const c2All = () => [["interview", "mini"], ...C2D.STRAT.flatMap((f) => c2Tiers(f).map((t) => [f, t]))];
export function c2Sell(s, f, tier) { const c2 = c2of(s), k = c2Key(f, tier); if (c2.off || c2.sell[k] === 0) return false; return tier === "mini" ? c2Gate(s, f, tier).ok : !!c2.open[k] && (!C2D.FIELDS[f].niche || s.cs.niches.includes(C2D.FIELDS[f].niche)); }
export const c2Any = (s) => !!s.cs.c2 && (s.cs.c2.cases.length > 0 || (!s.cs.c2.off && Object.keys(s.cs.c2.open).length > 0));
// 관문이 열린 달을 적어 둔다(한 번 열리면 닫히지 않는다). 첫 관문에서는 "고민이 달라졌다" 장면
function c2Latch(s, notes, scenes) {
  const cs = s.cs, c2 = c2of(s);
  for (const f of C2D.STRAT) for (const tier of c2Tiers(f)) {
    const k = c2Key(f, tier); if (c2.open[k] !== undefined || !c2Gate(s, f, tier).ok) continue;
    c2.open[k] = s.t;
    if (k === "total:std" && scenes) scenes.push(chStory("컨설팅", "값이 달라지면 고민이 달라진다", "\"자소서만 봐 주지 말고, 붙을 때까지 같이 가 주시면 안 돼요?\"\n\n후기 목록 아래에 그런 문의가 달리기 시작했다. 값을 불러 봤다. 첨삭 열 번 값이다. 상대는 망설이지 않았다.\n\n가격이 비싸지니 고민해야 하는 게 달라졌다. 문장을 고치는 일이 아니다. 이 사람이 어디에 넣어야 붙는지, 그걸 본인이 받아들이게 하는 일이다.", "consult", ["종합컨설팅(표준)이 열렸어요", "고객마다 막힌 곳과 눈높이가 달라요. 방법론 카드로 합격 전략을 짜요", "자기소개서·면접은 지금처럼 가볍게 팔아요"]));
    else if (notes) notes.push(`컨설팅: ${C2D.FIELDS[f].n} ${C2D.TIER_N[tier]} 등급을 팔 수 있어요${tier === "top" ? ". 값은 직접 정해요(비쌀수록 드물게 와요)" : ""}`);
    if (scenes || notes) log(s, `${C2D.FIELDS[f].n} ${C2D.TIER_N[tier]} 등급이 열렸다.`, "work");
  }
}
// 동시에 맡는 인원(등급마다 따로). full: 본업일 때 값을 보고 싶으면 true
export function c2Cap(s, tier, full) { const fl = full ?? BIG.isFull(s), half = full === undefined && fl && !c2FullOk(s), CP = D.CS_HANDS_ON ? B2.stgCap[deskStage(s) >= 4 ? 4 : 3] : B2.cap, E0 = D.CS_LECT2_ON && deskStage(s) >= 4 ? B2.full2.emp[tier] : CP.emp[tier], F0 = D.CS_LECT2_ON && deskStage(s) >= 4 ? B2.full2.cap[tier] : CP.full[tier]; return (fl ? (half ? Math.round(E0 + (F0 - E0) * B2.fullHalf) : F0) : E0) + (tier === "mini" && s.wv?.cs?.path === "b" ? B2.pathB : 0); }
// 강의·출강(11-28): 제안이 건별로 온다(단건 · 연속 · 대형). 값과 드는 행동력을 보고 갈지 정한다. 거절해도 벌점은 없다
const c2LectOn = () => !!B2.lect.on;
const c2LectBigScene = (o) => ({ kind: "story", tag: "컨설팅", title: "대형 토크콘서트", text: `대형 토크콘서트 무대에 서 달라는 연락이 왔다. 강의료 ${won(o.fee)}에 인지도도 오른다. 준비에 더 힘을 들여야 해 행동력 2가 든다. 갈까요?`, bg: "consult", onChoose: "cs_ev", ev: "c2_lectbig", lid: o.t, choices: [{ t: "간다 (행동력 2)", eff: {}, text: "" }, { t: "거절", eff: {}, text: "" }] });
function c2LectBigChoose(s, i) { const L0 = c2of(s).lect || [], k = L0.findIndex((o) => o.k === "big" && o.t === s.pending?.lid); if (k < 0) return ["제안 기한이 지났어요"];
  if (i === 1) return [c2LectDo(s, k, false).msg]; if ((s.ap || 0) < L0[k].ap) return ["지금은 행동력이 모자라요", "제안은 컨설팅 화면 카드에 남겨 뒀어요(기한 안에 답하기)"]; return [c2LectDo(s, k, true).msg]; }
function c2LectMonth(s, r, notes, scenes) {
  const cs = s.cs, c2 = c2of(s), L = B2.lect; if (!cs.open) return; if (D.CS_LECT2_ON) missTick(s, notes, scenes); c2.lect = (c2.lect || []).filter((o) => s.t - o.t <= L.keep); if (D.CSDESK_ON && deskStage(s) < 4) return; /* 11-29 강의 제안은 4단계부터(남아 있던 제안은 기한이 되면 정리된다) */
  if (D.CS_LECT2_ON) lectAgMonth(s, r, notes, scenes);
  if (cs.offers > 0) { for (let i = 0; i < cs.offers && c2.lect.length < L.maxQ; i++) c2.lect.push(c2LectNew(s, r, "one")); cs.offers = 0; } // 예전 저장의 섭외 대기는 단건 제안으로 옮긴다
  if (typeof location !== "undefined" && /-c2lecttest/.test(location.hash || "") && !c2.lect.length) { for (const k of ["one", "series", "big"]) c2.lect.push(c2LectNew(s, r, k)); if (scenes) scenes.push(c2LectBigScene(c2.lect[2])); return; } // 시험(#auto..-cs-cs2on-c2lecttest): 세 종류 제안과 대형 장면을 바로 만든다
  if (D.CS_LECT2_ON) return; // 섭외는 위 강의 대행사 갈래로만 온다
  const fame = s.fame || 0, full = BIG.isFull(s), aiX = 1 - aiDrop(s) / 100 * CS_AI.lectOfferW;
  const LX = lectInfo(s).L, p = Math.min(L.max * LX.p, ((cs.reviews < L.rev0 ? L.early : L.base + L.rev * Math.min(1, cs.reviews / L.revAt) + fame / L.fameDiv) + helperPower(s, "cs_lecture") * 0.1) * LX.p) * aiX; /* 12-10 강의 경험 단계: 많이 한 사람에게 더 자주 온다 */
  for (const pp of [p, p * L.two]) { if (c2.lect.length >= L.maxQ || !r.chance(pp)) break;
    const k = full && fame >= L.bigFame && r.chance(L.bigP) ? "big" : (cs.lectN || 0) >= L.seriesLect && cs.reviews >= L.seriesRev && r.chance(Math.min(L.seriesMax, L.seriesP + fame / L.seriesFame)) ? "series" : "one";
    const o = c2LectNew(s, r, k); c2.lect.push(o); if (k === "big" && scenes) scenes.push(c2LectBigScene(o)); notes.push(`컨설팅: 강의 제안이 왔어요 - ${k === "big" ? "대형 토크콘서트" : k === "series" ? `${o.n}회 연속 강의` : "특강"} ${won(o.fee)}(행동력 ${o.ap})`); }
}
// 12-16 저녁 강의 두 갈래(CS_LECT2_ON). via: ag 업체 섭외(업체 몫을 떼고 받는다) · go 직접 구한 강의. day: 평일 낮(회사를 다니면 못 간다)
const L2 = B2.lect2;
export const bzX = (s, k) => (D.CS_LECT2_ON && s.cs?.c2?.bz > 0 ? 1 + L2.bz[k] * Math.min(L2.bz.max, s.cs.c2.bz) : 1); // 강의 인지도 → 문의 배수
function missOf(c2) { if (!c2.ms) c2.ms = { n: 0, w: 0, ln: 0, lw: 0, all: 0, allW: 0, h: [] }; return c2.ms; } // 이번 달 놓친 손님 수·금액 · 강의 수·금액 · 누적 · 지난 12달
function missAdd(s, f, tier) { if (!D.CS_LECT2_ON) return; const M = missOf(c2of(s)), v = c2Fee(s, f, tier); M.n++; M.w += v; M.all++; M.allW += v; }
export function missSum(s) { const M = s.cs?.c2?.ms; if (!M) return { n: 0, w: 0, ln: 0, lw: 0, m: 0 }; return M.h.reduce((a, x) => ({ n: a.n + x[0], w: a.w + x[1], ln: a.ln + x[2], lw: a.lw + x[3], m: a.m + 1 }), { n: 0, w: 0, ln: 0, lw: 0, m: 0 }); }
const MISS_SAY = [
  ["퇴근길 문자 세 통", "\"혹시 이번 달에 자리 있을까요?\" \"지인 소개로 연락드려요.\" \"면접이 다음 주예요.\" 회의가 끝나고 휴대폰을 보니 점심에 온 문자였다. 셋 다 이미 다른 곳을 찾았다고 했다."],
  ["거절하는 게 일이 됐다", "이번 주에 쓴 답장을 세어 봤다. \"죄송하지만 지금은 자리가 없습니다.\" 일곱 통이다. 엑셀 보고서를 만드는 동안 종합컨설팅 한 달 치가 지나갔다."],
  ["낮 두 시의 전화", "대학 취업센터 담당자가 세 번째로 전화했다. \"평일 낮만 되시면 매 학기 부탁드리고 싶은데요.\" 회의실 문을 열고 들어가며 다음에 연락드리겠다고 했다. 팀장이 시계를 봤다."],
];
function missTick(s, notes, scenes) { // 달마다 한 번: 지난 12달 줄에 넣고, 누적이 쌓이면 장면 하나(회사를 다니는 동안만)
  const c2 = c2of(s), M = missOf(c2); if (M.n + M.ln > 0) notes.push(`컨설팅: ${[M.n ? `자리가 없어 돌려보낸 전략 문의 ${M.n}명(${won(Math.round(M.w))}어치)` : "", M.ln ? `평일 낮이라 못 간 강의 ${M.ln}건(${won(Math.round(M.lw))})` : ""].filter(Boolean).join(" · ")}`);
  M.h.push([M.n, Math.round(M.w), M.ln, Math.round(M.lw)]); if (M.h.length > 12) M.h.shift(); M.n = M.w = M.ln = M.lw = 0;
  const k = M.sc || 0; if (scenes && !BIG.isFull(s) && employedCs(s) && k < MISS_SAY.length && M.all >= L2.see[k]) { M.sc = k + 1; const y = missSum(s); scenes.push(chStory("컨설팅", MISS_SAY[k][0], MISS_SAY[k][1], "consult", [`지난 ${y.m}달 동안 놓친 전략 문의 ${y.n}명 · ${won(y.w)}어치`, ...(y.ln ? [`못 간 평일 강의 ${y.ln}건 · ${won(y.lw)}`] : [])])); }
}
function lectFeeBase(s, r) { const L = B2.lect, cs = s.cs, fame = s.fame || 0; return (r.range(L2.lo, L2.hi) + fame * L.fame + Math.min(cs.reviews, L.revCap) * L.revW) * SYN.pi(s) * mod(s, "lectureMult", 1) * (1 - aiDrop(s) / 100 * CS_AI.lectFeeW) * lectInfo(s).L.fee; }
function lectAgMonth(s, r, notes, scenes) { // 강의 대행사: 홍보와 모객은 업체가 하고 몫을 떼어 간다
  const cs = s.cs, c2 = c2of(s), L = B2.lect, fame = s.fame || 0, full = BIG.isFull(s), LX = lectInfo(s).L;
  c2.bz = Math.round((c2.bz || 0) * L2.bz.keep * 100) / 100; if (!(c2.bz > 0.05)) c2.bz = 0;
  const p = Math.min(L2.agMax, (L2.agP + fame / L2.agFame + helperPower(s, "cs_lecture") * 0.1) * LX.p) * (1 - aiDrop(s) / 100 * CS_AI.lectOfferW);
  for (const pp of [p, p * 0.5, p * 0.25]) { if (!r.chance(pp)) break;
    const k = full && fame >= L.bigFame && r.chance(L.bigP) ? "big" : (cs.lectN || 0) >= L.seriesLect && cs.reviews >= L.seriesRev && r.chance(Math.min(L.seriesMax, L.seriesP + fame / L.seriesFame)) ? "series" : "one";
    const n = k === "series" ? r.int(4, 5) : 1, g = k === "big" ? r.range(L.bigLo, L.bigHi) * SYN.pi(s) * LX.fee : lectFeeBase(s, r) * (k === "series" ? L.seriesX * n / 4.5 : 1), gross = Math.max(5, Math.round(g / 5) * 5), fee = Math.max(1, Math.round(gross * (1 - L2.cut)));
    const day = k === "big" ? 0 : r.chance(L2.dayP) ? 1 : 0, org = r.pick(C2D.LECT_ORGS);
    if (day && employedCs(s)) { const M = missOf(c2); M.ln++; M.lw += fee; continue; } // 회사에 있는 시간: 못 간다
    if (c2.lect.length >= L.maxQ) continue;
    const o = { k, n, ap: k === "one" ? 1 : 2, fee, gross, via: "ag", day, org, t: s.t }; c2.lect.push(o);
    if (!c2.agSeen) { c2.agSeen = 1; if (scenes) scenes.push(chStory("컨설팅", "강의 대행사 '강단이음'", "\"선생님 후기 보고 연락드렸어요. 섭외랑 홍보는 저희가 다 합니다. 선생님은 오셔서 강의만 하시면 돼요.\" 계약서 셋째 줄에 작게 적혀 있다. 강의료의 35%는 대행사 몫.", "consult", ["강의 섭외가 업체를 통해 들어와요", "직접 구하면 떼이는 몫이 없어요(행동력이 들어요)"])); }
    if (k === "big" && scenes) scenes.push(c2LectBigScene(o)); notes.push(`컨설팅: 강의 섭외 - ${k === "big" ? "대형 토크콘서트" : k === "series" ? `${o.n}회 연속 강의` : "특강"} ${won(gross)} 중 내 몫 ${won(fee)}`); }
}
// 직접 구하기: 마케팅과 명성이 받쳐 줘야 답이 온다
export function lectGoP(s) { const G = L2.go, cs = s.cs; return clamp(G.base + G.mk * Math.min(1, (cs.leads || 0) / G.mkAt) + G.ch * c2ChanN(s) + G.fame * (s.fame || 0) / 100 + ((s.st.talk || 0) - 40) / G.talk, G.min, G.max); }
export const lectGoWhy = (s) => (!D.CS_LECT2_ON || !s.cs?.open || deskStage(s) < 4 ? "x" : c2of(s).lgT === s.t ? "이번 달에는 이미 돌렸어요" : (s.ap || 0) < 2 ? "행동력 2가 필요해요" : null);
function lectGo(s) {
  const why = lectGoWhy(s); if (why) return { ok: false, msg: why === "x" ? "" : why }; const c2 = c2of(s), r = R(s), p = lectGoP(s); c2.lgT = s.t; s.ap -= 1;
  if (!r.chance(p)) { gainStat(s, "talk", 0.2); return { ok: true, msg: r.pick(["제안서를 열두 곳에 보냈다. 읽음 표시 넷, 답장은 없었다.", "담당자가 물었다. \"강의 영상 있으세요?\" 검색해도 나오는 게 별로 없었다.", "\"이번 학기는 강사가 다 정해졌어요.\" 명함만 두고 나왔다."]) + " (행동력 1만 썼어요)" }; }
  s.ap -= 1; const gross = Math.max(5, Math.round(lectFeeBase(s, r) * L2.go.mult / 5) * 5), cost = Math.round(L2.go.cost * SYN.pi(s)); s.cash -= cost; addMoney(s, "exp", "컨설팅 광고·수수료", cost);
  return lectPaid(s, { k: "one", n: 1, ap: 0, fee: gross, via: "go", org: r.pick(C2D.LECT_ORGS) }); }
function lectPaid(s, o) { // 강의를 마쳤다: 돈 + 인지도(명성·문의) + 소개
  const cs = s.cs, c2 = c2of(s), key = o.k === "one" ? o.via : o.k; s.cash += o.fee; addMoney(s, "inc", "강의료", o.fee); cs.monthRev += o.fee; c2.lectSt = c2.lectSt || { n: 0, sum: 0 }; c2.lectSt.n++; c2.lectSt.sum += o.fee; c2.lectSt[o.via] = (c2.lectSt[o.via] || 0) + 1;
  const before = cs.lectN || 0; cs.lectN = before + o.n; const f = Math.round((L2.fame[key] || 0.3) * (1 - (s.fame || 0) / 130) * 10) / 10; s.fame = clamp((s.fame || 0) + f, 0, 100); c2.bz = Math.min(L2.bz.max, Math.round(((c2.bz || 0) + (L2.bz[key] || 0.7)) * 100) / 100);
  const rf = o.k === "one" ? (before % 2 === 0 ? 1 : 0) : 2; cs.refer += rf; if (o.k === "series") cs.reviews += 1; applyEff(s, { eye: o.k === "one" ? 2 : 4 });
  return { ok: true, msg: `${o.k === "big" ? "대형 토크콘서트 무대에 섰어요" : o.k === "series" ? `${o.n}회 연속 강의를 마쳤어요` : o.via === "go" ? `직접 잡은 ${o.org} 특강을 하고 왔어요` : "특강을 하고 왔어요"}. 강의료 ${won(o.fee)}${o.gross ? `(업체 몫 ${won(o.gross - o.fee)} 뺌)` : ""} · 명성 +${f} · 강의를 본 사람들의 문의 ×${bzX(s, "strat").toFixed(2)}${rf ? ` · 소개 +${rf}` : ""}` };
}
function c2LectNew(s, r, k) {
  const L = B2.lect, cs = s.cs, fame = s.fame || 0, x = SYN.pi(s) * mod(s, "lectureMult", 1) * (1 - aiDrop(s) / 100 * CS_AI.lectFeeW) * lectInfo(s).L.fee; /* 12-10 강의 경험 단계만큼 강의료 + */
  const one = (r.range(L.lo, L.hi) + fame * L.fame + Math.min(cs.reviews, L.revCap) * L.revW) * (BIG.isFull(s) && fame >= L.fullFame ? L.fullX : 1), n = k === "series" ? r.int(4, 5) : 1;
  const fee = k === "big" ? r.range(L.bigLo, L.bigHi) : k === "series" ? one * L.seriesX * n / 4.5 : one;
  return { k, n, ap: k === "one" ? 1 : 2, fee: Math.max(1, Math.round(fee * x / 5) * 5), org: r.pick(C2D.LECT_ORGS), t: s.t };
}
function c2LectDo(s, i, yes) {
  const c2 = c2of(s), cs = s.cs, o = (c2.lect || [])[+i]; if (!o) return { ok: false, msg: "" };
  if (!yes) { c2.lect.splice(+i, 1); return { ok: true, msg: "이번 강의는 정중히 거절했어요." }; }
  if ((s.ap || 0) < o.ap) return { ok: false, msg: `행동력 ${jo(o.ap, "이", "가")} 필요해요` };
  if (D.CS_LECT2_ON) { if (o.day && employedCs(s)) return { ok: false, msg: "평일 낮 강의예요. 회사에 있는 시간이라 못 가요" }; s.ap -= o.ap; c2.lect.splice(+i, 1); return lectPaid(s, o.via ? o : { ...o, via: "ag" }); }
  s.ap -= o.ap; c2.lect.splice(+i, 1); s.cash += o.fee; addMoney(s, "inc", "강의료", o.fee); cs.monthRev += o.fee; c2.lectSt = c2.lectSt || { n: 0, sum: 0 }; c2.lectSt.n++; c2.lectSt.sum += o.fee;
  const before = cs.lectN || 0; cs.lectN = before + o.n;
  if (o.k === "big") { s.fame = clamp((s.fame || 0) + B2.lect.bigFameUp, 0, 100); cs.refer += 2; applyEff(s, { eye: 4 }); return { ok: true, msg: `대형 토크콘서트 무대에 섰어요. 강의료 ${won(o.fee)} · 명성 +${B2.lect.bigFameUp} · 소개 +2` }; }
  if (o.k === "series") { cs.refer += 2; cs.reviews += 1; applyEff(s, { eye: 4 }); return { ok: true, msg: `${o.n}회 연속 강의를 마쳤어요. 강의료 ${won(o.fee)} · 소개 +2 · 후기 +1` }; }
  const rf = before % 2 === 0 ? 1 : 0; cs.refer += rf; applyEff(s, { eye: 2 }); return { ok: true, msg: `특강을 하고 왔어요. 강의료 ${won(o.fee)}${rf ? " · 소개 +1" : ""}` };
}
function lectLine(S) { const I = lectInfo(S); return `<div class="tiny muted" style="margin-top:4px">강의 경험 <b>${I.x}회</b>(강의 ${I.a}회${I.b ? ` · 그룹 스터디 ${I.b}기 ×${C2D.LECT_LV.grp}` : ""}) · <b>${I.L.n}</b>${I.N ? ` · 다음 '${I.N.n}'까지 ${I.N.at - I.x}회: 제안 ×${I.N.p}, 강의료 +${Math.round((I.N.fee - 1) * 100)}%` : " · 제안이 가장 자주 와요"}</div>`; }
// 강의 칸(12-16): 업체 섭외와 직접 구하기를 나란히 보여 준다
function lect2Card(S, esc, wonF) {
  const c2 = c2of(S), L0 = c2.lect || [], emp = employedCs(S), p = Math.round(lectGoP(S) * 100), why = lectGoWhy(S), st = c2.lectSt || {}, y = missSum(S), G = L2.go, lv = (v) => (v >= 0.8 ? "good" : v >= 0.4 ? "" : "bad");
  const mk = Math.min(1, (S.cs.leads || 0) / G.mkAt), fm = (S.fame || 0) / 100;
  const rows = L0.map((o, i) => `<div class="tiny" style="margin-top:8px">${esc(o.k === "big" ? "대형 토크콘서트 무대. 준비에 힘이 더 들어요." : o.k === "series" ? `${o.org} ${o.n}회 연속 강의` : `${o.org} 특강`)} <span class="tag">${o.day ? "평일 낮" : "저녁·주말"}</span><div><b>${wonF(o.fee)}</b>${o.gross ? ` <span class="muted">강의료 ${wonF(o.gross)} − 업체 몫 ${wonF(o.gross - o.fee)}</span>` : ""}</div><div class="row wrap" style="gap:4px;margin-top:3px"><button class="btn sm gold" data-cspol="c2:lect:${i}:1">간다 ⚡${o.ap}</button><button class="btn sm" data-cspol="c2:lect:${i}:0">거절</button><span class="tag">${Math.max(1, B2.lect.keep + 1 - (S.t - o.t))}달 안에 답하기</span></div></div>`).join("");
  return `<div><b>업체 섭외</b> <span class="tiny muted">홍보는 업체가 해요. 강의료의 ${Math.round(L2.cut * 100)}%를 떼고 받아요.</span></div>${rows || `<div class="a6cs-one">이번 달에 갈 수 있는 섭외가 없어요.</div>`}${emp && y.ln ? `<div class="tiny bad" style="margin-top:4px">지난 ${y.m}달 동안 평일 낮이라 못 간 강의 ${y.ln}건 · ${wonF(y.lw)}</div>` : ""}
    <div style="margin-top:10px"><b>직접 구하기</b> <span class="tiny muted">떼이는 몫이 없어요. 마케팅과 명성이 받쳐 줘야 답이 와요.</span></div>
    <div class="tiny" style="margin-top:3px">성사 <b>${p}%</b> · 마케팅 <b class="${lv(mk)}">${Math.round(mk * 100)}</b> · 명성 <b class="${lv(fm)}">${Math.round(S.fame || 0)}</b> · 채널 <b>${c2ChanN(S)}개</b></div>
    <button class="btn sm gold" style="margin-top:4px" data-cspol="c2:lectgo" ${why ? "disabled" : ""}>${why ? esc(why) : "제안서 돌리고 강의하기 ⚡2"}</button>${why ? "" : `<div class="tiny muted">답이 없으면 ⚡1만 써요.</div>`}
    ${c2.bz > 0 ? `<div class="tiny good" style="margin-top:8px">강의를 본 사람들의 문의 ×${bzX(S, "strat").toFixed(2)} <span class="muted">(강의를 쉬면 달마다 식어요)</span></div>` : ""}${st.n ? `<div class="tiny muted">지금까지 강의 ${st.n}번(업체 ${st.ag || 0} · 직접 ${st.go || 0}) · ${wonF(st.sum)}</div>` : ""}`;
}
export function missLine(S, wonF) { // 놓친 손님 줄(전략 고객 칸 · 본업 칸)
  if (!D.CS_LECT2_ON || !S.cs?.c2) return ""; const y = missSum(S); if (!y.m || !(y.n + y.ln)) return ""; const emp = employedCs(S);
  return `<div class="tiny ${emp ? "bad" : "muted"}" style="margin-top:6px">지난 ${y.m}달 동안 ${[y.n ? `자리가 없어 돌려보낸 문의 ${y.n}명(${wonF(y.w)}어치)` : "", y.ln ? `평일 낮이라 못 간 강의 ${y.ln}건(${wonF(y.lw)})` : ""].filter(Boolean).join(" · ")}</div>`;
}
export function lectCard(S, esc, wonF) { if (D.CS_LECT2_ON) return lect2Card(S, esc, wonF) + lectLine(S); return (c2LectHtml(S, esc, wonF) || `<div class="a6cs-one">지금은 들어온 강의 제안이 없어요. 강의와 그룹 스터디를 할수록 더 자주 와요.</div>`) + lectLine(S); }
function c2LectHtml(S, esc, wonF) { const L0 = c2of(S).lect || []; if (!c2LectOn() || !L0.length) return "";
  return `<div style="margin-top:8px"><b>강의 제안</b> <span class="tiny muted">값을 보고 골라요. 거절해도 불이익은 없어요.</span>${L0.map((o, i) => `<div class="tiny" style="margin-top:6px">${esc(o.k === "big" ? `대형 토크콘서트. ${wonF(o.fee)}에 인지도도 오른다. 준비에 더 힘을 들여야 해 행동력 2가 든다. 갈까요?` : o.k === "series" ? `${o.org}의 ${o.n}회 연속 강의. ${o.n}번이나 가야 해서 행동력이 2 든다. 강의료는 회당 ${o.fee % o.n ? "약 " : ""}${wonF(Math.round(o.fee / o.n))} × ${o.n}회. 할까요?` : `${o.org}에서 특강 요청이 왔다. 강의료 ${wonF(o.fee)}. 갈까요?`)}${o.k === "series" ? ` <span class="muted" style="font-size:.9em">모두 ${wonF(o.fee)}</span>` : ""}<div class="row wrap" style="gap:4px;margin-top:3px"><button class="btn sm gold" data-cspol="c2:lect:${i}:1">${o.k === "series" ? "한다" : "간다"} ⚡${o.ap}</button><button class="btn sm" data-cspol="c2:lect:${i}:0">거절</button><span class="tag">${Math.max(1, B2.lect.keep + 1 - (S.t - o.t))}달 안에 답하기</span></div></div>`).join("")}</div>`; }
// 채널 넓히기(11-28): 새 채널을 열고(돈·행동력·준비 달) 식지 않게 돌본다. 채널 수와 상태가 본업 문의의 천장을 정한다
const c2Ch = (s) => { const c2 = c2of(s); return (c2.ch = c2.ch || {}); };
const c2ChLive = (s, id) => { const x = c2of(s).ch?.[id]; return x && s.t >= x.on ? x.heat : 0; };
export function c2ChanX(s, f, tier) { const K = B2.chan; let sum = 0; for (const [id, CH] of Object.entries(C2D.CHANNELS)) { const h = c2ChLive(s, id); if (h > 0) sum += CH.w * h * (CH.fit?.[f] ?? CH.fit?.[tier] ?? 1); } return BIG.isFull(s) ? clamp(K.base - K.ai * c2AiG(s) + sum, K.min, K.max) : 1 + K.emp * sum; }
export const c2ChanN = (s) => Object.keys(C2D.CHANNELS).filter((id) => c2ChLive(s, id) >= B2.chan.live).length;
const c2ChSee = (s, id) => !C2D.CHANNELS[id].at || (c2of(s).mo || 0) >= C2D.CHANNELS[id].at;
function c2ChanTick(s, notes, scenes) { const c2 = c2of(s), ch = c2.ch || {}; for (const [id, x] of Object.entries(ch)) if (s.t >= x.on) x.heat = Math.max(0, Math.round((x.heat - (C2D.CHANNELS[id]?.decay ?? B2.chan.decay)) * 100) / 100);
  for (const [id, CH] of Object.entries(C2D.CHANNELS)) if (CH.at && c2ChSee(s, id) && !(D.CSDESK_ON && deskStage(s) < 4) && !(c2.chSeen || {})[id]) { c2.chSeen = c2.chSeen || {}; c2.chSeen[id] = 1; if ((c2.mo || 0) > CH.at + 1 && !(D.CSDESK_ON && s.t - (dkOf(s).s4t ?? -99) <= 1)) continue; /* 예전 저장: 이미 나온 채널은 조용히 목록에 넣는다. 12-05: 책상 판은 채널 목록이 4단계 「판 키우기」에만 있어, 알림도 4단계가 된 뒤에 띄운다(전엔 24·30달에 알림만 뜨고 보드엔 없었다) */ notes.push(`컨설팅: 새 채널이 생겼어요 - ${CH.n}(${D.CSDESK_ON ? "판 키우기" : "상품과 가격"} → 채널 넓히기)`); if (scenes) scenes.push(chStory("컨설팅", `새 채널: ${CH.n}`, CH.say, "consult", [`${jo(CH.n, "이", "가")} 채널 목록에 생겼어요`, CH.d])); } }
function c2ChanDo(s, op, id) {
  const CH = C2D.CHANNELS[id], ch = c2Ch(s); if (!CH || !c2ChSee(s, id)) return { ok: false, msg: "" };
  if (op === "chopen") { if (ch[id]) return { ok: false, msg: "" }; if (D.CSDESK_ON && deskStage(s) < 4) return { ok: false, msg: "채널 넓히기는 4단계 「브랜드」부터 열려요" }; if (CH.need && !s.cs.niches.includes(CH.need)) return { ok: false, msg: "이직 포지션이 있어야 해요" }; const cost = Math.round(CH.cost * SYN.pi(s)); if (s.cash < cost) return { ok: false, msg: `준비 비용 ${won(cost)}이 모자라요` }; if ((s.ap || 0) < CH.ap) return { ok: false, msg: `행동력 ${jo(CH.ap, "이", "가")} 필요해요` };
    s.ap -= CH.ap; s.cash -= cost; addMoney(s, "exp", "채널 준비", cost); ch[id] = { on: s.t + CH.prep, heat: 1 }; return { ok: true, msg: `${CH.n} 준비를 시작했어요. ${CH.prep}달 뒤부터 문의가 와요.` }; }
  const c0 = ch[id]; if (!c0 || s.t < c0.on) return { ok: false, msg: "" }; if ((s.ap || 0) < 1) return { ok: false, msg: "행동력 1이 필요해요" }; s.ap -= 1; c0.heat = 1; return { ok: true, msg: `${jo(CH.n, "을", "를")} 다시 돌봤어요. 식었던 문의가 돌아와요.` };
}
function c2ChanHtml(S, esc, W) { const ch = c2of(S).ch || {}, full = BIG.isFull(S), x0 = c2ChanX(S, "total", "std"), K = B2.chan;
  const rows = Object.entries(C2D.CHANNELS).filter(([id]) => c2ChSee(S, id)).map(([id, CH]) => { const c0 = ch[id], prep = c0 && S.t < c0.on, st = !c0 && CH.need && !S.cs.niches.includes(CH.need) ? `<span class="tag red">이직 포지션이 있어야 열 수 있어요</span>` : !c0 ? `<button class="btn sm" data-cspol="c2:chopen:${id}">열기 ${W(CH.cost)} · ⚡${CH.ap} · 준비 ${CH.prep}달</button>` : prep ? `<span class="tag">준비 중 · ${c0.on - S.t}달 남음</span>` : `<span class="tag ${c0.heat >= K.live ? "" : "red"}">${c0.heat >= 0.8 ? "잘 도는 중" : c0.heat >= K.live ? "식는 중" : "식었어요"} ${Math.round(c0.heat * 100)}%</span> <button class="btn sm" data-cspol="c2:chtend:${id}">돌보기 ⚡1</button>`;
    return `<div style="margin-top:6px"><b>${esc(CH.n)}</b> ${st}<div class="tiny muted">${esc(CH.d)}</div></div>`; }).join("");
  return `<div style="margin-top:10px"><b>채널 넓히기</b> <span class="tiny muted">새 채널 ${c2ChanN(S)}개 굴리는 중 · ${full ? `지금 문의는 본업 자리의 ${Math.round(x0 * 100)}%쯤` : `본업이 되면 지금 채널로는 자리의 ${Math.round(clamp(K.base - K.ai * c2AiG(S) + (x0 - 1) / K.emp, K.min, K.max) * 100)}%쯤만 차요`}</span><div class="tiny muted">부업 때 하던 마케팅(블로그·인별·후기·소개·강의)만으로는 본업 자리의 절반쯤만 차요. 새 채널을 두세 개 뚫어야 가득 차요. 채널은 내버려 두면 식어요.${c2AiG(S) > 0 ? " AI가 지어낸 후기와 저가 경쟁자 때문에 예전 채널의 힘이 줄고 있어요." : ""}</div>${rows}</div>`; }
// 본업으로 가려면: 최고가가 열림 · 업의 이해도 · 합격 사례집 · 후기 · 맡고 있는 전략 고객 · 최근 1년 컨설팅 수입이 월급보다 많음
export function c2FullReady(s) {
  const Q = B2.fullReq, c2 = c2of(s), u = undV(s), nn = c2NoteN(c2), h = (s.hist || []).slice(-Q.mo), inc = h.reduce((a, x) => a + (x.cs || 0), 0), sal = h.reduce((a, x) => a + (x.sal || 0), 0);
  const list = [{ n: "최고가 상품이 열림", ok: C2D.STRAT.some((f) => c2.open[f + ":top"] !== undefined) }, { n: `업의 이해도 ${Q.und}`, ok: u >= Q.und, now: u }, { n: `합격 사례집 ${Q.notes}건`, ok: nn >= Q.notes, now: nn }, { n: `후기 ${Q.rev}개`, ok: s.cs.reviews >= Q.rev, now: Math.floor(s.cs.reviews) },
    { n: `맡고 있는 전략 고객 ${Q.cases}명`, ok: c2.cases.length >= Q.cases, now: c2.cases.length }, { n: `새 채널 ${Q.chan}개 굴리는 중`, ok: c2ChanN(s) >= Q.chan, now: c2ChanN(s) }, { n: `최근 1년 컨설팅 수입이 월급의 ${Math.round((Q.pay ?? 1) * 100)}% 이상`, ok: h.length >= Q.mo && inc >= sal * (Q.pay ?? 1) && (c2.migT === undefined || s.t >= c2.migT + 11), pay: 1 }];
  return { ok: list.every((x) => x.ok), list };
}
const c2FullOk = (s) => c2of(s).fullOk !== 0;
function c2FullTick(s) { const c2 = c2of(s); if (!BIG.isFull(s)) { delete c2.fullOk; return; } const R0 = c2FullReady(s); if (c2.fullOk === undefined) c2.fullOk = R0.ok ? 1 : 0; else if (c2.fullOk === 0 && R0.list.every((x) => x.ok || x.pay)) { c2.fullOk = 1; log(s, "컨설팅: 본업 준비가 다 찼다. 인원 상한이 다 열렸다.", "work"); } }
function c2FullLine(S, esc) { const c2 = c2of(S), full = BIG.isFull(S), R0 = c2FullReady(S), mk = (x) => `<span class="${x.ok ? "good" : "muted"}">${x.ok ? "✔" : "✘"} ${esc(x.n)}${x.ok || x.now === undefined ? "" : `(지금 ${x.now})`}</span>`;
  if (full) return c2.fullOk === 0 ? `<div class="tiny bad" style="margin-top:6px">준비가 덜 된 채 본업이 됐어요. 인원은 절반만 더 열리고 본업 문의도 덜 와요. 채우면 다 열려요: ${R0.list.filter((x) => !x.ok && !x.pay).map(mk).join(" · ")}</div>` : "";
  if (!Object.keys(c2.open).length) return "";
  const capUp = D.CS_LECT2_ON && deskStage(S) >= 4 ? `<div class="tiny" style="margin-top:6px">지금 자리: 표준 ${c2Cap(S, "std", false)} · 프리미엄 ${c2Cap(S, "prem", false)} · 최고가 ${c2Cap(S, "top", false)}명</div><div class="tiny">본업이면: 표준 ${c2Cap(S, "std", true)} · 프리미엄 <b class="gold">${c2Cap(S, "prem", true)}</b> · 최고가 <b class="gold">${c2Cap(S, "top", true)}</b>명, 상담 한 번(⚡1)에 두 배를 챙기고 평일 낮 강의도 가요</div>${missLine(S, won)}` : "";
  return capUp + `<div class="tiny" style="margin-top:6px"><b>본업으로 가려면</b> ${R0.ok ? `<span class="good">준비가 됐어요</span>` : ""}<br>${R0.list.map(mk).join("<br>") /* 12-01 한 문단으로 이어져 읽기 힘들던 것: 한 줄에 하나씩 */}<br><span class="muted">다 채우기 전에 퇴사해도 막지는 않지만, 본업 인원이 절반만 더 열리고 문의가 모자라요.</span></div>`; }
// 봇: 본업으로 가는 때. FULLAT=N 이면 컨설팅 N년 차에(준비가 덜 됐어도), 아니면 준비가 다 찼을 때
export function c2FullGo(s) { if (!D.CS2_ON || !s.cs?.c2) return false; const at = typeof process !== "undefined" ? process.env?.FULLAT : undefined; return at !== undefined && at !== "" ? (s.cs.c2.mo || 0) >= +at * 12 : c2FullReady(s).ok; }
const c2Cnt = (c2, tier) => c2.cases.filter((c) => c.tier === tier).length;
const c2Free = (s, tier) => c2Cap(s, tier) - c2Cnt(c2of(s), tier);
// 값(오늘 값, 만원)과 실제 받는 돈(물가 반영)
// 내 가격: 오토(기본)와 직접 정하기. 직접이면 등급마다 다섯 칸에서 고른다(c2.topP: 최고가는 분야 이름, 표준·프리미엄은 "분야:등급", 자기소개서·면접은 "light"). 값은 오늘 값(물가는 받을 때 곱한다)
const c2PKey = (f, tier) => (tier === "top" ? f : tier === "light" || tier === "mini" ? "light" : f + ":" + tier);
const c2PIdx = (s, f, tier) => clamp(c2of(s).topP[c2PKey(f, tier)] ?? 2, 0, 4);
export const c2IsAuto = (s) => c2of(s).pMan !== 1;
const c2StepP = (f, tier, i) => (tier === "light" ? B2.pstep[i] : tier === "mini" ? Math.round(B2.miniFee * B2.pstep[i]) : C2D.FIELDS[f].price[tier][i]);
// 오토가 잡는 값: 한두 달 늦은 시세 × 보수적인 배수. 실력 웃돈은 덜 받는다. 문의가 끊길 값은 부르지 않는다
export function c2AutoP(s, f, tier) {
  const A = B2.autoP, am = c2of(s).am?.[f + ":" + tier] ?? 1, sh = c2Shift(s), k = am * (1 + (sh - 1) * A.skill) * (BIG.isFull(s) ? A.fullLow ?? A.low : A.low); /* 본업이면 오토 값도 조금 더 받는다(11-28 마감) */
  if (tier === "light") return Math.round(clamp(k, B2.pstep[0], B2.pstep[4]) * 100) / 100;
  if (tier === "mini") return Math.round(B2.miniFee * clamp(k, B2.pstep[0], B2.pstep[4]));
  const R = C2D.FIELDS[f].price[tier];
  if (tier === "top") return Math.round(clamp((R[0] + (R[2] - R[0]) * Math.min(1, (sh - 1) / A.topAt)) * am, R[0], R[4]) / 5) * 5;
  return Math.round(clamp(R[2] * k, R[0], R[4]) / 5) * 5;
}
function c2AutoTick(s) { const c2 = c2of(s), L = B2.autoP.lag; c2.am = c2.am || {}; c2.mo = (c2.mo ?? (s.cs.passT0 !== undefined ? Math.max(0, s.t - s.cs.passT0) : 0)) + 1; const each = (f, tr) => { const k = f + ":" + tr, x = c2Mkt(s, f, tr).x; c2.am[k] = Math.round(((c2.am[k] ?? x) * (1 - L) + x * L) * 1000) / 1000; }; each("essay", "light"); each("interview", "mini"); for (const f of C2D.STRAT) for (const tr of c2Tiers(f)) each(f, tr); }
export function c2Price(s, f, tier, idx) { if (idx === undefined && c2IsAuto(s)) return c2AutoP(s, f, tier); return c2StepP(f, tier, clamp(idx ?? c2PIdx(s, f, tier), 0, 4)); }
// AI 고비의 세기(0~1): 기존 AI 대세 시작보다 pre 년 앞서 조금씩, ramp 년에 걸쳐 다 찬다
export function c2AiG(s) { const A = B2.ai; return clamp((s.t / 12 - (aiFrom(s) - A.pre)) / A.ramp, 0, 1); }
const C2_AI_SC = [null,
  ["AI가 문 앞까지 왔다", "상담 온 취준생이 노트북을 돌려 보였다. \"이거 AI가 써 준 건데 그냥 내면 안 돼요?\" 문장은 매끈한데 누구 이야기인지 알 수 없다. 옆자리 사람 것과 바꿔도 모를 글이다. 무료 AI 취업 코치 광고도 눈에 띄기 시작했다. 아직은 조짐이다.", ["AI 고비가 시작돼요(해마다 조금씩 세져요)", "AI로 써 온 서류는 통과율이 내려가요 → 서류 칸에 'AI 티 걷어내기'", "표준 등급 시세가 조금씩 내려가요. 프리미엄·최고가는 버텨요"]],
  ["AI와 같이 살기", "기업이 AI 면접과 AI 서류 평가를 들였다. 고객은 상담 중에 \"AI는 이렇게 말하던데요\"라고 되묻는다. 후기 게시판에는 AI가 지어낸 합격 후기가 넘친다. 반대로 눈높이 설득, 멘탈 관리, 면접 실전, 이직 협상은 여전히 사람을 찾는다. 위로 올라가야 산다.", ["AI 면접·AI 서류 평가: 면접 칸에 'AI 면접 대비'가 없으면 효과가 줄어요(새 전형 연구로 얻어요)", "설득이 어려워져요. 같은 회사 유형 합격 사례집이 있으면 그대로예요", "후기의 힘이 줄고 표준 고객의 환불 시비가 늘어요", "프리미엄·최고가 시세는 올라요"]]];
function c2AiScene(s, notes, scenes) { const c2 = c2of(s), to = s.t / 12 >= aiFrom(s) ? 2 : c2AiG(s) > 0 ? 1 : 0; if (to > (c2.aiSeen || 0)) { c2.aiSeen = to; const S0 = C2_AI_SC[to]; if (scenes) scenes.push(chStory("컨설팅", S0[0], S0[1], "consult", S0[2])); else notes.push("컨설팅: " + S0[2][0]); } }
// 시세: 그 분야·등급의 요즘 시장 값(오늘 값). 시즌 · 채용 한파 · AI · 경쟁 컨설턴트로 움직인다. x: 평소 대비 배수 · why: 화면에 보일 까닭
export function c2Mkt(s, f, tier) {
  const M = B2.mkt, nk = f === "move" ? "career" : f === "public" ? "public" : f === "interview" ? "interview" : "newgrad", why = [], pc = (v) => (v > 0 ? "+" : "−") + Math.abs(Math.round(v * 100)) + "%"; let x = 1;
  if (f !== "move" && !s.era?.rolling && M.seasonM.includes(s.cal)) { x += M.season; why.push(`공채 시즌 ${pc(M.season)}`); }
  if (coldOn(s) && f !== "move") { x += M.cold; why.push(`채용 한파로 문의가 몰려요 ${pc(M.cold)}`); }
  const ai = c2AiG(s) * (M.ai[tier] ?? 0); if (Math.abs(ai) > 0.005) { x -= ai; why.push(ai > 0 ? `무료 AI 취업 코치가 퍼졌어요 ${pc(-ai)}` : `사람 손이 필요한 일이라 값이 올라요 ${pc(-ai)}`); }
  if (tier === "light") { const a2 = (1 - aiCut(s, "newgrad")) * CS_AI.priceW; if (a2 > 0.005) why.push(`AI로 자기소개서 시세가 ${Math.round(a2 * 100)}% 내려와 있어요`); }
  const cp = M.comp * Math.sin((s.t / M.compT + Math.max(0, C2D.STRAT.indexOf(f)) * 0.23) * 2 * Math.PI); x += cp; if (Math.abs(cp) > 0.02) why.push(cp > 0 ? `경쟁 컨설턴트들이 값을 올렸어요 ${pc(cp)}` : `경쟁 컨설턴트 할인 경쟁 ${pc(cp)}`);
  const b0 = tier === "light" ? 1 : tier === "mini" ? B2.miniFee : C2D.FIELDS[f].price[tier][2];
  return { v: b0 * x, x, why };
}
export function c2Shift(s) { const H = B2.shift, g = (v, [dv, w]) => w * Math.min(1, v / dv); return 1 + g(undV(s), H.und) + g(s.cs.passes || 0, H.pass) + g(s.cs.reviews || 0, H.rev); }
// 수요: q0 = 내 값 ÷ 시세 · q = 실력으로 민 뒤의 비율 · d = 문의 배수(최고가는 한 달 문의 명수 그 자체)
const topOld = (f, p) => { if (!D.CS_LECT2_ON) return p / FEE_X.top; const T = C2D.FIELDS[f].price.top, O = TOP0[f]; return O[0] + (p - T[0]) * (O[1] - O[0]) / (T[4] - T[0]); }; // 새 값 칸 → 처음 값 칸
export function c2Dem(s, f, tier, idx) {
  const P = c2Price(s, f, tier, idx), M = c2Mkt(s, f, tier), sh = c2Shift(s), q0 = P / M.v, q = q0 / sh, Q = B2.dem;
  if (q >= Q.cut) return { q0, q, d: 0 };
  if (tier === "top") return { q0, q, d: B2.topA * Math.exp(-B2.topK * (topOld(f, P / (M.x * sh)) - 300)) };
  return { q0, q, d: Math.min(Q.max, Math.exp(-Q.e * (q - 1))) };
}
const c2Feel = (n) => (n >= 1 ? "많음" : n >= 0.45 ? "보통" : n >= 0.12 ? "드묾" : "거의 없음"), c2FeelD = (dd) => (dd >= 1.25 ? "많음" : dd >= 0.75 ? "보통" : dd >= 0.35 ? "드묾" : "거의 없음");
function c2Fee(s, f, tier) { return Math.round(c2Price(s, f, tier) * SYN.pi(s) * (f === "move" && csHidPause(s) ? CS_HID.price : 1) * (tier === "mini" && s.cs.lv >= 4 ? 1.3 : 1)); }
// 평판(0.3~1.3): 합격 사례집 · 후기 · 명성 · 전략 고객 합격
export function c2Rep(s) { const R0 = B2.rep, cs = s.cs, c2 = c2of(s), f = (v, [d, w]) => w * Math.min(1, v / d); return Math.min(R0.max, R0.base + f(c2NoteN(c2), R0.notes) + f(cs.reviews, R0.rev) * (1 - B2.ai.rev * c2AiG(s)) + f(s.fame || 0, R0.fame) + f(undV(s), R0.und)); }
// 한 달 문의(명). flat: 시즌·한파 같은 그달 사정을 빼고 본 평소 값(화면용)
export function c2Rate(s, f, tier, o = {}) {
  const cs = s.cs, F = C2D.FIELDS[f], nk = F.niche || (cs.niche && cs.niche !== "career" ? cs.niche : "newgrad");
  const dm = c2Dem(s, f, tier, o.idx).d, base = (tier === "top" ? dm * D.sideK("csTop") : B2.rate[tier] * dm * (tier === "prem" ? D.sideK("csPrem") : tier === "std" ? D.sideK("csStd") : 1));
  let x = base * F.dem * BIG.fullLead(s) * (BIG.isFull(s) && c2FullOk(s) ? B2.fullX : 1) * (f === "move" && tier === "top" && s.big?.vip ? B2.vipX : 1) * c2ChanX(s, f, tier) * c2Rep(s) * clamp(skill(s) / B2.need[tier], 0.5, 1.1) * (B2.mk[0] + (1 - B2.mk[0]) * Math.min(1, (cs.leads || 0) / B2.mk[1])) * agMult(s, nk);
  x *= bzX(s, "strat"); // 12-16 강의 인지도
  if (!o.flat) x *= (0.6 + 0.4 * (s.era?.rolling ? 1 : D.NICHES[nk].season[s.cal - 1])) * coldLead(s, nk) * (o.lv ?? 1) * (o.g ?? 1);
  return x;
}
// 12-19 멘티 장부 고리: 장부(cs_mentee.js)가 자리 · 결과 달을 물을 때 쓰는 손잡이, 문의함에서 받기 · 보내기
const mtH = (s) => ({ free: (tier) => c2Free(s, tier), sell: (f, tier) => c2Sell(s, f, tier), dueT: (c) => c2DueT(s, { int: (a) => a }, c.f, c.co, c.tier), gap: (c) => (c.f === "public" || c.tier === "mini" ? 0 : c2Gap(c.co, c.job, c.spec)), ptStage: (pk) => ptStage(s, pk), take: (c) => c2Accept(s, c.id).ok });
export const mtHandle = mtH;
function c2Take(s, c) { const cs = s.cs, c2 = c2of(s), fee = c.fee; c2.cases.push(c); s.cash += fee; addMoney(s, "inc", "컨설팅", fee); cs.monthRev += fee; cs.clients++; c2.st.n++; c2.st.rev += fee; if (MT.ON) MT.onCase(s, c); if (c.f === "move" || c.bl?.some((b) => b.k === "quitfirst")) mgEv8(s, c); /* 12-20 이직 멘티 · '퇴사부터 하려는' 멘티가 들어온 달 → 미니게임 cs8 */ }
export function c2Accept(s, id) {
  const c2 = c2of(s), c = (c2.inbox || []).find((x) => x.id === +id); if (!c) return { ok: false, msg: "" };
  if (!c2Sell(s, c.f, c.tier)) return { ok: false, msg: "지금은 그 상품을 팔지 않아요" };
  if (c2Free(s, c.tier) <= 0) return { ok: false, msg: `${C2D.TIER_N[c.tier]} 자리가 꽉 찼어요. 자리가 나면 받을 수 있어요` };
  c2.inbox.splice(c2.inbox.indexOf(c), 1); c.t0 = s.t; c.due = c2DueT(s, R(s), c.f, c.co, c.tier); delete c.iq; ptApply(s, c); c2Take(s, c); s.cs.newThisMonth++;
  return { ok: true, msg: `${c.nm || "새 고객"} · ${C2D.FIELDS[c.f].n} ${C2D.TIER_N[c.tier]} · +${won(c.fee)}` };
}
function mtDo(s, a) {
  const c2 = D.CS2_ON ? c2of(s) : null, op = a[0];
  if (op === "take") return c2 ? c2Accept(s, a[1]) : { ok: false, msg: "" };
  if (op === "pass" && c2) { const c = (c2.inbox || []).find((x) => x.id === +a[1]); if (!c) return { ok: false, msg: "" }; c2.inbox.splice(c2.inbox.indexOf(c), 1); if (D.CS_LECT2_ON) missAdd(s, c.f, c.tier); MT.left(s, c); MT.of(s).gone.shift(); return { ok: true, msg: `${c.nm || "문의"}: 정중히 다른 곳을 권했어요` }; }
  if (op === "auto") { const r0 = MT.setAuto(s, +a[1]); if (c2 && +a[1]) for (const c of [...(c2.inbox || [])]) c2Accept(s, c.id); return r0; }
  if (op === "reply") return MT.reply(s, a[1], +a[2]);
  return { ok: false, msg: "" };
}
function mtLeads(s, r, lvMult, G) { // 스위치를 켰을 때의 전략 문의(끄면 아래 c2Leads 예전 길)
  const cs = s.cs, c2 = c2of(s), man = MT.manual(s), IB = (c2.inbox = c2.inbox || []), cap = MT.BAL.inbox;
  for (const c of [...IB]) if (s.t - c.iq >= B2.waitMo || !c2Sell(s, c.f, c.tier)) { IB.splice(IB.indexOf(c), 1); if (D.CS_LECT2_ON) missAdd(s, c.f, c.tier); MT.left(s, c); } // 석 달을 기다리다 다른 곳으로 갔다
  if (D.CS_LECT2_ON) for (const w of c2.wait) if (s.t - w.t >= B2.waitMo) missAdd(s, w.f, w.tier);
  c2.wait = c2.wait.filter((w) => s.t - w.t < B2.waitMo);
  if (man) { for (const w of [...c2.wait]) { c2.wait.splice(c2.wait.indexOf(w), 1); if (IB.length < cap && c2Sell(s, w.f, w.tier)) c2New(s, r, w.f, w.tier, { hold: 1 }).iq = w.t; } } // 자동으로 받다가 직접 고르기로 바꿨다: 기다리던 사람이 문의함 카드가 된다
  else { for (const c of [...IB]) if (c2Free(s, c.tier) > 0 && c2Accept(s, c.id).ok) { /* 직접 고르다가 자동으로 바꿨다: 자리가 나는 대로 받는다 */ }
    for (const w of [...c2.wait]) if (c2Free(s, w.tier) > 0 && c2Sell(s, w.f, w.tier)) { c2.wait.splice(c2.wait.indexOf(w), 1); c2New(s, r, w.f, w.tier); cs.newThisMonth++; } }
  for (const b of [...c2.back]) if (b.t <= s.t) { // 예전 멘티가 이직하려고 돌아온다. 자리가 없어도 조용히 사라지지 않는다(문의함에 남거나 석 달까지 다시 온다)
    const old = (b.mid && MT.byId(s, b.mid)) || (b.mid ? null : MT.ghost(s)), drop = () => c2.back.splice(c2.back.indexOf(b), 1);
    if (!old) { drop(); continue; } b.mid = old.id;
    const sellT = ["std", "prem", "top"].filter((t) => c2Sell(s, "move", t)), tier = [...sellT].reverse().find((t) => c2Free(s, t) > 0);
    if (!sellT.length) { drop(); delete old.bk; MT.backSq(s, b, null, "no"); continue; } // 이직 상품을 아직 안 판다: 연락만 받는다
    if (man) { drop(); const c = c2New(s, r, "move", tier || sellT[0], { back: 1, hold: 1, old }); MT.backSq(s, b, c, "in"); log(s, `${old.n}${jo(old.n, "이", "가")} 이직 상담으로 다시 연락해 왔다.`, "work"); continue; }
    if (tier) { drop(); const c = c2New(s, r, "move", tier, { back: 1, old }); cs.newThisMonth++; MT.backSq(s, b, c, "on"); log(s, `${old.n}${jo(old.n, "이", "가")} 이직 상담으로 돌아왔다${b.side ? "(계열사에서 사내 이동에 성공했다고 한다)" : ""}.`, "work"); continue; }
    b.w = (b.w || 0) + 1; if (b.w >= B2.waitMo) { drop(); delete old.bk; MT.of(s).gone.unshift({ n: old.n, t: s.t, j: "이직", pk: "mv3", bk: 1 }); log(s, `${old.n}${jo(old.n, "이", "가")} 자리를 기다리다 다른 곳으로 갔다.`, "work"); } else b.t = s.t + 1;
  }
  for (const f of C2D.STRAT) for (const tier of c2Tiers(f)) {
    if (!c2Sell(s, f, tier)) continue;
    const n = r.poisson(c2Rate(s, f, tier, { lv: lvMult, g: G.lead }));
    for (let i = 0; i < n; i++) {
      if (man) { if (IB.length < cap) c2New(s, r, f, tier, { hold: 1, lead: 1 }); else { c2.lost = (c2.lost || 0) + 1; missAdd(s, f, tier); } }
      else if (c2Free(s, tier) > 0) { c2New(s, r, f, tier, { lead: 1 }); cs.newThisMonth++; } else if (c2.wait.filter((w) => w.tier === tier).length < B2.waitMax) c2.wait.push({ f, tier, t: s.t }); else { c2.lost = (c2.lost || 0) + 1; missAdd(s, f, tier); }
    }
  }
  MT.startScenes(s, mtH(s)); // 이번 달에 온 소개 · 재방문 장면
}
function c2Leads(s, r, lvMult, G) {
  const cs = s.cs, c2 = c2of(s); if (c2.off) { c2.wait = []; if (c2.inbox) c2.inbox = []; return; }
  if (MT.ON) return mtLeads(s, r, lvMult, G);
  if (D.CS_LECT2_ON) for (const w of c2.wait) if (s.t - w.t >= B2.waitMo) missAdd(s, w.f, w.tier); // 기다리다 다른 곳으로 간 사람
  c2.wait = c2.wait.filter((w) => s.t - w.t < B2.waitMo);
  for (const w of [...c2.wait]) if (c2Free(s, w.tier) > 0 && c2Sell(s, w.f, w.tier)) { c2.wait.splice(c2.wait.indexOf(w), 1); c2New(s, r, w.f, w.tier); cs.newThisMonth++; }
  for (const b of [...c2.back]) if (b.t <= s.t) { // 예전에 붙여 보낸 사람이 이직하려고 돌아온다
    c2.back.splice(c2.back.indexOf(b), 1); const tier = ["top", "prem", "std"].find((t) => c2Sell(s, "move", t) && c2Free(s, t) > 0);
    if (tier) { const c = c2New(s, r, "move", tier, { back: 1 }); c.pk = "mv3"; cs.newThisMonth++; log(s, `예전에 붙여 보낸 고객이 이직 상담으로 돌아왔다${b.side ? "(계열사에서 사내 이동에 성공했다고 한다)" : ""}.`, "work"); }
  }
  for (const f of C2D.STRAT) for (const tier of c2Tiers(f)) {
    if (!c2Sell(s, f, tier)) continue;
    const n = r.poisson(c2Rate(s, f, tier, { lv: lvMult, g: G.lead }));
    for (let i = 0; i < n; i++) { if (c2Free(s, tier) > 0) { c2New(s, r, f, tier); cs.newThisMonth++; } else if (c2.wait.filter((w) => w.tier === tier).length < B2.waitMax) c2.wait.push({ f, tier, t: s.t }); else { c2.lost = (c2.lost || 0) + 1; missAdd(s, f, tier); } }
  }
}
// 가벼운 고객 흐름에서 갈라지는 것: 이직 포지션은 종합만(가벼운 상품 없음) · 면접 프리미엄 가격이면 면접 고객은 간이 전략 고객
function c2Client(s, r, niche, prod) {
  if (niche === "career") return !c2of(s).off && c2of(s).open["move:std"] !== undefined; // 이직 전략 상품이 아직 안 열린 예전 저장은 가벼운 상품 그대로
  if (niche === "interview" && prod === "coach" && LP(s) === "high" && c2Sell(s, "interview", "mini") && c2Free(s, "mini") > 0 && r.chance(B2.miniP)) { c2New(s, r, "interview", "mini"); s.cs.newThisMonth++; return true; }
  return false;
}
const c2Gap = (co, job, spec) => C2D.COS[co].bar + (C2D.JOBS[job]?.comp || 0) - spec;
function c2DueT(s, r, f, co, tier) {
  const U = B2.dur; if (f === "interview") return s.t + r.int(U.mini[0], U.mini[1]); if (BIG.isFull(s)) return s.t + U.full; // 본업이면 한 사람을 두 달에 끝낸다(상시 지원으로 돌린다)
  const ta = tier === "top" ? U.topAdd || 0 : 0; if (f === "move") return s.t + U.move + ta;
  if (s.era?.rolling || (f !== "public" && C2D.COS[co]?.roll)) return s.t + U.roll + ta;
  for (let d = U.min + ta; d < 14; d++) if ((tier === "std" ? U.calStd : U.cal).includes(((s.cal - 1 + d) % 12) + 1)) return s.t + d;
  return s.t + 6;
}
function c2New(s, r, f, tier, opt = {}) {
  const cs = s.cs, c2 = c2of(s), pub = f === "public", mini = tier === "mini";
  const pool = Object.keys(C2D.PEOPLE).filter((k) => C2D.PEOPLE[k].f.includes(mini ? "mini" : f)), pk = r.pick(pool), P = C2D.PEOPLE[pk];
  const spec = Math.round((r.range(P.spec[0], P.spec[1]) + (tier === "top" ? 0.3 : 0)) * 2) / 2;
  const co = pub ? r.pick(Object.keys(C2D.ORGS)) : r.pick(P.co); let job = pub ? null : r.pick(Object.keys(C2D.JOBS).filter((k) => !C2D.COS[co].no?.includes(k)));
  const rf = rpgLive(s) ? rpgC2Fam(s, pub ? null : co, c2.seq + 1) : null; if (rf && !pub && RPG.CS_RPG.c2job) job = RPG.FAM[rf].j8; // 12-14 직무 RPG: 직군을 고르고 판정용 직무를 거기에 맞춘다(뽑기 수는 그대로)
  let cand = (pub ? C2D.PUB_BL : P.bl).filter((k) => !mini || ["int", "both"].includes(C2D.BLOCKS[k].at));
  if (mini && cand.length < 2) cand = ["intent", "blank", "mute"];
  const nb = tier === "std" || mini ? 2 : 3, ks = [];
  while (ks.length < nb && cand.length) { const k = r.pick(cand); cand = cand.filter((x) => x !== k); ks.push(k); }
  if (!pub && !mini && c2Gap(co, job, spec) >= 1 && r.chance(0.8)) { ks.pop(); ks.unshift("high"); }
  const hp = (tier === "top" ? 0.65 : 0.5) * (1 - Math.min(B2.und.seeMax, (c2.undBase || 0) / B2.und.see)), bl = ks.map((k, i) => ({ k, h: i > 0 && k !== "high" && r.chance(hp) ? 1 : 0 })), st = formStat(s), fee0 = c2Fee(s, f, tier), au = D.CSDESK_ON ? adUpFee(s, tier, fee0) : 0, fee = fee0 + au; /* 11-30 광고로 문의가 넘치면 그 등급 값을 더 받는다 */
  const c = { id: ++c2.seq, f, tier, fee, q: Math.round(c2Dem(s, f, tier).q0 * 100) / 100, t0: s.t, due: c2DueT(s, r, f, co, tier), pk, spec, co, job, bl, tmp: r.pick(Object.keys(C2D.TEMPERS)), tmpH: r.chance(0.55 * (1 - Math.min(B2.und.seeMax, (c2.undBase || 0) / B2.und.see))) ? 1 : 0, plan: {}, diag: 0, set: 0, per: null, miss: 0, up: 1, g: cs.guar || 0, cold: coldOn(s) && f !== "move" ? 1 : 0,
    nf: !pub && f !== "move" && st.f > 0 && r.chance(Math.min(0.6, st.f * 2.5 + (co === "it" ? 0.2 : 0))) ? 1 : 0, retry: 0, nint: mini ? r.int(1, 3) : 0, back: opt.back ? 1 : 0 }; if (au) c.au = au;
  c2Known(s, c); ptApply(s, c); // 12-10 고객 유형 노트
  if (rf) rpgC2Post(s, c, rf); // 12-14 직무 RPG: 직군·세부 직무 꼬리표, Lv4 면 가려진 막힌 곳 하나가 처음부터 보인다
  if (MT.ON) { if (opt.back) c.pk = "mv3"; if (opt.old) c.mid = opt.old.id; MT.inq(s, c, opt.old); if (opt.lead) MT.newInq(s, c); if (opt.hold) { c.iq = s.t; (c2.inbox = c2.inbox || []).push(c); return c; } } // 12-19 멘티 장부: 이름 · 사정 · 소개 꼬리표. 직접 고르는 판이면 문의함에 올려 두고 돈은 받을 때 받는다
  c2Take(s, c);
  return c;
}
// ───────── 12-10 고객 유형 노트: 같은 유형을 많이 볼수록 보이는 것이 늘고, 끝에는 추천 전략이 채워진 채로 온다 ─────────
export function ptOf(s) { const c2 = c2of(s); if (!c2.pt) { c2.pt = {}; const ng = s.ng?.csPt; if (ng) for (const [k, v] of Object.entries(ng)) if (C2D.PEOPLE[k] && v > 0) c2.pt[k] = { x: Math.floor(v * C2D.PT.carry), w: 0, n: 0, cd: {}, ng: Math.floor(v * C2D.PT.carry) }; } return c2.pt; }
export const ptStageX = (x) => C2D.PT.at.filter((a) => x >= a).length;
export const ptStage = (s, pk) => ptStageX(ptOf(s)[pk]?.x || 0);
function ptApply(s, c) {
  const st = ptStage(s, c.pk); if (st >= 1) c.tmpH = 0; if (st >= 2) for (const b of c.bl) b.h = 0;
  if (st >= 3) { c.diag = 1; c2Fill(s, c, () => 1, 0); c.pre = 2; } // 합격 사례집 조합(c.pre 1, 목표 칸이 비어 있음)도 목표까지 채워 확인만 남긴다
}
function ptAdd(s, c, win, notes) {
  const P = ptOf(s), o = (P[c.pk] = P[c.pk] || { x: 0, w: 0, n: 0, cd: {} }), st0 = ptStageX(o.x);
  o.x += win ? C2D.PT.win : C2D.PT.lose; o.n++; if (win) { o.w++; for (const id of Object.values(c.plan).flat()) if (C2CARD[id]) o.cd[id] = (o.cd[id] || 0) + 1; }
  const st1 = ptStageX(o.x); if (st1 > st0 && notes) { notes.push(`컨설팅: 고객 유형 노트 「${C2D.PEOPLE[c.pk].n}」 '${C2D.PT.names[st1 - 1]}' · ${C2D.PT.fx[st1 - 1]}`); log(s, `고객 유형 노트: ${C2D.PEOPLE[c.pk].n} '${C2D.PT.names[st1 - 1]}'`, "work"); }
}
export function ptEndRec(s) { const P = s.cs?.c2?.pt; if (!P) return null; const o = {}; for (const [k, v] of Object.entries(P)) if (v.x > 0) o[k] = v.x; return Object.keys(o).length ? o : null; }
// 추천 전략 채우기: 지금 보이는 것으로 가장 잘 붙는 카드 묶음(진단 칸 빼고)
function c2Fill(s, c, rnd, err) {
  const pickBest = (slot, cap) => {
    const hand = c2Hand(s, c, slot); c.plan[slot] = [];
    for (let i = 0; i < cap; i++) {
      const rest = hand.filter((cd) => !c.plan[slot].includes(cd.id)); if (!rest.length) break;
      let best = null, bv = -1;
      if (rnd() < err) best = rest[Math.floor(rnd() * rest.length)];
      else for (const cd of rest) { c.plan[slot].push(cd.id); let v = c2Eval(s, c, { known: true, assume: "ok" }).p; if (slot === "goal" && cd.per !== undefined) { const pp = c2PerP(s, c) ?? 1; v = pp * v + (1 - pp) * c2Eval(s, c, { known: true, assume: "fail" }).p - 0.02; } c.plan[slot].pop(); if (v > bv + 1e-9) { bv = v; best = cd; } }
      if (!best) break; if (i > 0 && rnd() >= err) { const cur = c2Eval(s, c, { known: true, assume: "ok" }).p; if (bv <= cur + 0.002) break; } c.plan[slot].push(best.id);
    }
  };
  for (const sl of c2Slots(c)) { if (sl.id === "diag") continue; pickBest(sl.id, sl.cap[c.tier]); }
  for (const sl of c2Slots(c)) if (sl.id !== "diag" && sl.id !== "mind" && !(c.plan[sl.id] || []).length) { const h = c2Hand(s, c, sl.id)[0]; if (h) c.plan[sl.id] = [h.id]; else c.auto = 1; }
}
const PT_CSS = `<style>.a6pt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:6px}.a6pt{border:1px solid var(--line);border-radius:10px;padding:7px 8px;display:flex;flex-direction:column;gap:3px;font-size:12px;min-width:0}.a6pt b{font-size:13px}.a6pt .m{height:6px;border-radius:9px;background:var(--line);overflow:hidden}.a6pt .m i{display:block;height:100%;background:var(--gold)}.a6pt.z{opacity:.6}</style>`;
export function ptHtml(S, esc) {
  if (!D.CS2_ON || !S.cs?.c2) return ""; const P = ptOf(S), A = C2D.PT.at, ks = Object.keys(C2D.PEOPLE).sort((a, b) => (P[b]?.x || 0) - (P[a]?.x || 0));
  const card = (k) => { const o = P[k] || { x: 0, w: 0, n: 0, cd: {} }, st = ptStageX(o.x), lo = st ? A[st - 1] : 0, hi = A[st], pct = hi ? Math.round(((o.x - lo) / (hi - lo)) * 100) : 100;
    const best = Object.entries(o.cd || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => C2CARD[id]?.n).filter(Boolean);
    return `<div class="a6pt${o.x ? "" : " z"}"><b>${esc(C2D.PEOPLE[k].n)}</b><span class="muted">${st ? C2D.PT.names[st - 1] : "아직"} · 경험 ${o.x}${o.ng ? ` <span class="gold">(지난 인생 ${o.ng})</span>` : ""}</span><div class="m"><i style="width:${Math.max(4, pct)}%"></i></div><span>${st ? `"${esc(C2D.PT_TIPS[k][st - 1])}"` : `<span class="muted">이 유형을 몇 명 더 만나면 감이 와요.</span>`}</span>${best.length ? `<span class="muted">잘 붙은 카드: ${esc(best.join(" · "))} · 합격 ${o.w}/${o.n}</span>` : o.n ? `<span class="muted">합격 ${o.w}/${o.n}</span>` : ""}${hi ? `<span class="muted">다음 '${C2D.PT.names[st]}'까지 ${hi - o.x}</span>` : ""}</div>`; };
  return `${PT_CSS}<div class="tiny muted">고객 결과가 나올 때마다 그 유형 경험이 쌓여요(합격 +${C2D.PT.win} · 불합격 +${C2D.PT.lose}). ${A.map((a, i) => `<b>${C2D.PT.names[i]}</b>(${a}) ${C2D.PT.fx[i]}`).join(" · ")}. 다음 회차엔 경험의 절반을 가져가요.</div><div class="a6pt-g">${ks.map(card).join("")}</div>`;
}
// 후반(시기 3): 합격 사례집에 있는 조합이면 가려진 것이 보이고, 그때 쓴 카드로 칸이 채워진다. 남는 일은 설득과 관리다
function c2Known(s, c) {
  const c2 = c2of(s); if ((c2.stage || 1) < 3) return; const N = c2.notes[c2NoteKey(c, { co: c.co, job: c.job })]; if (!N?.win) return;
  for (const b of c.bl) b.h = 0; c.tmpH = 0; c.diag = 1; c.pre = 1;
  for (const sl of c2Slots(c)) { if (sl.id === "goal") continue; c.plan[sl.id] = (N.cards || []).filter((id) => C2CARD[id]?.slot === sl.id && c2.cards[id] && c2Usable(c, C2CARD[id])).slice(0, sl.cap[c.tier]); }
}
// 그 고객에게 쓰는 칸 · 그 칸에 쓸 수 있는 카드
export const c2Slots = (c) => (c.f === "public" ? C2D.SLOTS_PUB : C2D.SLOTS).filter((sl) => (sl.cap[c.tier] || 0) > 0);
export function c2Usable(c, cd) { if (cd.f === "pub" && c.f !== "public") return false; if (cd.f === "biz" && c.f === "public") return false; if (cd.f === "move" && c.f !== "move") return false; if (cd.only && c.co !== cd.only) return false; return true; }
export const c2Hand = (s, c, slot) => C2D.CARDS.filter((cd) => cd.slot === slot && c2of(s).cards[cd.id] && c2Usable(c, cd));
const c2Lv = (c2, id) => { const w = c2.cards[id]?.w || 0; return 1 + (w >= B2.lvAt[0] ? 1 : 0) + (w >= B2.lvAt[1] ? 1 : 0); };
function c2PlanCards(c, assume) { const res = c.per ?? assume ?? "ok", out = []; for (const [slot, ids] of Object.entries(c.plan)) for (const id of ids || []) { const cd = C2CARD[id]; if (!cd) continue; if (slot === "goal" && cd.per !== undefined && res === "fail") continue; out.push(cd); } return out; }
// 설득 결과에 따른 실제 목표(mix: 절반만 넘어왔다)
export function c2Target(c, assume) {
  const g = (c.plan.goal || []).map((id) => C2CARD[id]).find((x) => x && x.to), res = c.per ?? assume ?? "ok";
  if (!g || res === "fail") return { co: c.co, job: c.job, mix: 0 };
  let co = c.co, job = c.job;
  if (g.to === "down") co = (c.f === "public" ? C2D.ORGS : C2D.COS)[c.co].down; else if (g.to === "aff") co = c.co === "hq" ? "aff" : c.co; else if (g.to === "job") { job = C2D.JOBS[c.job].comp > 0 ? "buy" : "sales"; if (C2D.COS[co]?.no?.includes(job)) job = "sales"; }
  return { co, job, mix: res === "half" ? 1 : 0 };
}
const c2NoteKey = (c, T) => (c.f === "public" ? "org:" + T.co : c.tier === "mini" ? "mini:" + c.co : T.co + ":" + T.job);
// 지원 깔때기 계산. known: 내가 아는 것만으로(가려진 막힌 곳은 뺀다, 화면 미리보기) · assume: 설득 결과를 이렇게 가정
export function c2Eval(s, c, o = {}) {
  const c2 = c2of(s), pub = c.f === "public", mini = c.tier === "mini", cards = c2PlanCards(c, o.assume), tags = new Set(cards.flatMap((x) => x.tags)), T = c2Target(c, o.assume), E = B2.eff;
  const rl = c.fam && rpgLive(s) ? rpgLvC(s, c, T) : null; // 12-14 직무 RPG: 직군 Lv 에 따른 효율·서류 배율·저절로 맞는 꼬리표(끈 판은 null)
  const eff = clamp(E[0] + E[1] * skill(s) / B2.need[c.tier], E[2], E[3]) * (c2.notes[c2NoteKey(c, T)]?.win ? 1 + B2.note : 1) * (rl ? rl.eff : 1);
  const bls = c.bl.filter((b) => !(o.known && b.h)), has = (slot) => (c.plan[slot] || []).length > 0, left = [];
  const resid = (k) => { const fx = cards.filter((cd) => cd.tags.some((t) => C2D.BLOCKS[k].fix.includes(t))); return fx.length ? 1 - B2.lvFix[Math.max(...fx.map((cd) => c2Lv(c2, cd.id))) - 1] : 1; };
  const pen = (at) => bls.reduce((a, b) => { const BL = C2D.BLOCKS[b.k]; if (BL.at !== at && !(BL.at === "both" && (at === "doc" || at === "int"))) return a; const rs = resid(b.k); if (rs >= 1 && !left.includes(b.k)) left.push(b.k); return a * (1 - BL.pen * rs); }, 1);
  const want = pub ? [C2D.ORGS[T.co].iv, "jdmatch", "blind"] : [...C2D.COS[T.co].want, C2D.JOBS[T.job]?.want].filter(Boolean);
  const mOf = (slots) => { const m = new Set(cards.filter((cd) => slots.includes(cd.slot)).flatMap((cd) => cd.tags).filter((t) => want.includes(t))); if (rl?.want && slots.includes("doc")) m.add(rl.want); return Math.min(B2.matchMax, m.size); }; // 12-14 Lv8: 직무 꼬리표 하나가 저절로 맞은 것으로
  const nfX = c.nf ? (tags.has("newform") ? 0.85 + 0.15 * Math.min(1, formStat(s).a / CS_CH.form.target) : B2.nf) : 1, coldX = c.cold ? B2.cold : 1, TB = B2.taboo, O = B2.ops;
  const blank = c.bl.some((b) => b.k === "blank" && !(o.known && b.h)), tmp = o.known && c.tmpH ? null : C2D.TEMPERS[c.tmp];
  let intP = (B2.intBase + B2.intSpec * (c.spec - 3)) * pen("int") * (1 + B2.match * eff * mOf(["int", "mind"])) * (has("int") ? 1 : B2.empty) * (tags.has("pressure") ? (blank ? TB.press : TB.pressOk) : 1) * (tmp?.weak && tags.has(tmp.weak) ? TB.script : 1) * (tags.has("calm") ? TB.calm : 1) * (c.nf && !mini ? (tags.has("aiint") ? 1.05 : 0.95) : 1) * (c.f !== "move" && !tags.has("aiint") ? 1 - B2.ai.int * c2AiG(s) : 1);
  intP = clamp(intP, 0.02, 0.8);
  const ghost = tmp?.need && !tags.has(tmp.need), missX = Math.max(0.4, 1 - O.miss * (c.miss || 0));
  if (mini) { const apps = c.nint || 1, p = Math.min(B2.pMax, 1 - Math.pow(1 - intP, apps)); return { mini: 1, apps, docP: 1, wr: 1, intP, p, eff, left, T, exp: [apps, apps, apps * intP] }; }
  let apps, docP, wr = 1;
  if (pub) {
    const OG = C2D.ORGS[T.co], pall = c.bl.some((b) => b.k === "pall" && !(o.known && b.h)) && resid("pall") >= 1;
    apps = (B2.pubApps + (tags.has("orgpick") ? 1 : 0) + (pall ? 3 : 0)) * (ghost ? O.ghost : 1) * missX;
    docP = clamp(B2.pubDoc * pen("doc") * (1 + B2.match * eff * mOf(["diag", "goal", "doc"])) * (has("doc") ? 1 : B2.empty) * (rl ? rl.doc : 1), 0.03, 0.9);
    const boost = eff * ((tags.has("ncs") ? 0.8 : 0) + (tags.has("ncs2") ? 0.6 : 0) + (tags.has("speed") ? (OG.w === "psat" ? 0.8 : 0.3) : 0) + (tags.has("major") && OG.w === "major" ? 0.9 : 0));
    let base = c2Interp(B2.wrBase, OG.bar - c.spec - boost + (OG.w === "major" && !tags.has("major") ? 0.5 : 0));
    if (T.mix) base = B2.per.mix * base + (1 - B2.per.mix) * c2Interp(B2.wrBase, C2D.ORGS[c.co].bar - c.spec - boost);
    wr = clamp(base * pen("wr") * (has("ncs") ? 1 : B2.empty) * coldX, 0.01, 0.85);
  } else {
    const PP = C2D.PEOPLE[c.pk];
    let base = c2Interp(B2.docBase, c2Gap(T.co, T.job, c.spec)); if (T.mix) base = B2.per.mix * base + (1 - B2.per.mix) * c2Interp(B2.docBase, c2Gap(c.co, c.job, c.spec));
    docP = clamp(base * pen("doc") * (1 + B2.match * eff * mOf(["diag", "goal", "doc", "ops"])) * (has("doc") ? 1 : B2.empty) * nfX * coldX * (tags.has("volume") && !ghost ? O.volDoc : 1) * (tags.has("ref") ? O.refDoc : 1) * (c.f !== "move" && !tags.has("deai") ? 1 - B2.ai.doc * c2AiG(s) : 1) * (rl ? rl.doc : 1), 0.005, 0.8);
    apps = PP.apps * pen("apps") * (tags.has("volume") && !ghost ? O.volume : 1) * (tags.has("season") ? O.season : 1) * (tags.has("deadline") ? O.deadline : 1) * (ghost ? O.ghost : 1) + (tags.has("open") ? O.open : 0) + (tags.has("hunter") ? O.hunter : 0) + (tags.has("ref") ? O.ref : 0);
    apps = Math.min(O.max, apps * missX);
  }
  apps = Math.max(1, apps);
  const p = Math.min(B2.pMax, 1 - Math.pow(1 - docP * wr * intP, apps));
  return { pub: pub ? 1 : 0, apps, docP, wr, intP, p, eff, left, T, exp: pub ? [apps, apps * docP, apps * docP * wr, apps * docP * wr * intP] : [apps, apps * docP, apps * docP * intP] };
}
// 설득 확률(목표를 바꾸는 카드를 넣었을 때만). null 이면 설득이 필요 없다
export function c2PerP(s, c) {
  const g = (c.plan.goal || []).map((id) => C2CARD[id]).find((x) => x && x.per !== undefined); if (!g) return null;
  const P = B2.per, c2 = c2of(s), tags = new Set(Object.values(c.plan).flat().flatMap((id) => C2CARD[id]?.tags || [])), T = C2D.TEMPERS[c.tmp], tgt = c2Target(c, "ok");
  const noteCo = Object.entries(c2.notes).some(([k, n]) => n.win && (k.startsWith(tgt.co + ":") || k === "org:" + tgt.co));
  const p = P.base + (s.st.talk - P.talk[0]) / P.talk[1] + P.trust * Math.min(1, s.cs.trust || 0) - g.per + (tags.has("rate") ? P.rate : 0) + (noteCo ? P.note : 0) + (T.want && tags.has(T.want) ? 0 : T.per)
    + (c.pk === "parent" ? (tags.has("family") ? P.family : P.parent) : 0) + (c.cold ? P.cold : 0) + (c.retry ? P.retry : 0) + (c.back ? 0.1 : 0) + (c.pb || 0) /* 12-19 소개로 온 사람 · "이번엔 내 말 듣는 거다?" */ - (noteCo ? 0 : B2.ai.per * c2AiG(s));
  return clamp(p, P.min, P.max);
}
function c2Drop(s, c) { const c2 = c2of(s); c2.cases = c2.cases.filter((x) => x !== c); if (c2.ui.id === c.id) c2.ui.id = 0; }
function c2Refund(s, c, frac) { const cs = s.cs, c2 = c2of(s), back = Math.round(c.fee * frac); if (back <= 0) return 0; s.cash -= back; addMoney(s, "exp", "환불", back); cs.monthRev -= back; cs.refunds = (cs.refunds || 0) + 1; cs.refundAll = (cs.refundAll || 0) + 1; c2.st.ref += back; return back; }
const c2Who = (c) => (MT.ON && c.nm ? `${c.nm}(${C2D.FIELDS[c.f].n} ${C2D.TIER_N[c.tier]} · ${C2D.PEOPLE[c.pk].n})` : `${C2D.FIELDS[c.f].n} ${C2D.TIER_N[c.tier]} 고객(${C2D.PEOPLE[c.pk].n})`);
// 진단: 진단 칸의 카드를 쓴다. 가려진 것이 드러난다. 직설 카드를 팩트를 못 견디는 사람에게 쓰면 떠난다
function c2Diag(s, c) {
  if (c.diag) return { ok: false, msg: "이미 진단했어요" };
  const ids = c.plan.diag || [], cds = ids.map((id) => C2CARD[id]).filter(Boolean), ap = cds.reduce((a, x) => a + (x.ap || 0), 0);
  if (!cds.length) return { ok: false, msg: "진단 칸에 카드를 넣어요" };
  if ((s.ap || 0) < ap) return { ok: false, msg: "행동력이 부족해요" };
  s.ap -= ap;
  const T = C2D.TEMPERS[c.tmp], soft = (c.plan.mind || []).some((id) => C2CARD[id]?.tags.includes("soft"));
  if (T.taboo && cds.some((x) => x.tags.includes(T.taboo)) && !soft) {
    const back = c2Refund(s, c, B2.fail.leave); s.cs.reviews = Math.max(0, s.cs.reviews - B2.fail.rev); c2of(s).st.left++; if (MT.ON) MT.onResult(s, c, -2, { pen: B2.fail.rev }); c2Drop(s, c); s.mental = Math.max(0, s.mental - 3);
    log(s, `${c2Who(c)}이 상담 도중 떠났다.`, "work");
    return { ok: true, gone: 1, msg: `"그런 말 들으려고 온 게 아니에요." ${T.n}이었어요. 고객이 떠났어요. 환불 −${won(back)} · 후기 −${B2.fail.rev}` };
  }
  const out = []; let n = 0;
  for (const cd of cds) for (const rv of cd.rev || []) {
    if (rv === "tmp") { if (c.tmpH) { c.tmpH = 0; out.push(`성향: ${T.n}`); } continue; }
    for (const b of c.bl) { if (!b.h) continue; const at = C2D.BLOCKS[b.k].at; if (rv === "bl" || (rv === "bl1" && n === 0) || (rv === "int" && ["int", "both"].includes(at)) || (rv === "doc" && ["doc", "both", "apps"].includes(at)) || (rv === "wr" && at === "wr")) { b.h = 0; n++; out.push(`막힌 곳: ${C2D.BLOCKS[b.k].n}`); } }
  }
  c.diag = 1;
  return { ok: true, msg: out.length ? `진단: ${out.join(" · ")}` : "진단: 새로 드러난 것은 없어요" };
}
// 전략 확정: 진단(아직이면) → 눈높이 설득 판정 → 결과 달까지 그대로 간다
function c2Go(s, c) {
  if (c.set) return { ok: false, msg: "이미 전략을 정했어요. 결과가 나오거나 전형이 바뀌면 다시 짜요" };
  const need = c2Slots(c).filter((sl) => sl.id !== "diag" && sl.id !== "mind" && !(c.plan[sl.id] || []).length);
  if (need.length && !c.auto) return { ok: false, msg: `빈 칸이 있어요: ${need.map((x) => x.n).join(" · ")}` };
  if (!c.diag) { if ((c.plan.diag || []).length) { const d = c2Diag(s, c); if (!d.ok || d.gone) return d; } else c.diag = 1; }
  const p = c2PerP(s, c); let msg = "전략을 정했어요. 결과 달까지 달마다 상담만 챙기면 돼요";
  if (p != null) {
    const g = (c.plan.goal || []).map((id) => C2CARD[id]).find((x) => x && x.per !== undefined), u = R(s).next();
    c.per = u < p ? "ok" : u < p + B2.per.half ? (g.to ? "half" : "ok") : "fail";
    const T = c2Target(c), nm = c.f === "public" ? C2D.ORGS[T.co].n : `${C2D.COS[T.co].n} ${c2JobN(c, T.job)}`;
    msg = c.per === "ok" ? `설득 성공: "${g.to ? nm + "부터 넣어 볼게요" : "해 볼게요"}." 전략대로 가요` : c.per === "half" ? `절반만 넘어왔어요: "원래 가려던 곳도 몇 곳은 넣을게요."` : `설득 실패: "그래도 저는 원래대로 할래요." 「${g.n}」 없이 가요. 떨어지면 환불 요구가 올 수 있어요`;
    if (c.per === "fail") s.mental = Math.max(0, s.mental - 1);
  }
  c.set = 1; c.setT = s.t; c.replan = 0; c.auto = 0;
  return { ok: true, msg };
}
// 화면 버튼(data-cspol="c2:…")
function c2Do(s, a) {
  const c2 = c2of(s), [op, x, y, z] = a, c = c2.cases.find((q) => q.id === +x);
  if (op === "open") { c2.ui.id = c2.ui.id === +x ? 0 : +x; return { ok: true, msg: "" }; }
  if (op === "chopen" || op === "chtend") return c2ChanDo(s, op, x);
  if (op === "lect") return c2LectDo(s, x, y === "1");
  if (op === "lectgo") return lectGo(s);
  if (op === "goall") { const L = c2.cases.filter((q) => !q.set && q.pre === 2); let n = 0; for (const q of L) { const g = c2Go(s, q); if (g.ok && !g.gone) n++; } return { ok: n > 0, msg: n ? `추천대로 ${n}명 전략을 확정했어요` : "확정할 고객이 없어요" }; }
  if (op === "pm") { // 오토 ↔ 직접 정하기. 직접으로 바꾸는 순간에는 오토가 잡고 있던 값에 가장 가까운 칸에서 시작한다
    const man = x === "1"; if (man === !c2IsAuto(s)) return { ok: true, msg: "" };
    if (man) { const snap = (f, tr) => { const a0 = c2AutoP(s, f, tr); let bi = 0, bd = 1e9; for (let i = 0; i < 5; i++) { const dv = Math.abs(c2StepP(f, tr, i) - a0); if (dv < bd) { bd = dv; bi = i; } } c2.topP[c2PKey(f, tr)] = bi; }; snap("essay", "light"); for (const f of C2D.STRAT) for (const tr of c2Tiers(f)) snap(f, tr); c2.pMan = 1; }
    else delete c2.pMan;
    return { ok: true, msg: man ? "이제 값을 직접 정해요. 잘 맞추면 오토보다 더 벌고, 잘못 부르면 덜 벌어요." : "값을 오토에 맡겼어요. 시세보다 조금 낮게, 보수적으로 잡아요." };
  }
  if (op === "pr") { // 내 가격: 행동력 0, 한 달에 한 번
    const tier = y, i = clamp(+z || 0, 0, 4), key = c2PKey(x, tier); if (c2IsAuto(s) || (tier !== "light" && !C2D.FIELDS[x]?.price?.[tier])) return { ok: false, msg: "" };
    c2.pT = c2.pT || {}; if ((c2.topP[key] ?? 2) === i) return { ok: true, msg: "" }; if (c2.pT[key] === s.t) return { ok: false, msg: "값은 한 달에 한 번만 바꿀 수 있어요. 다음 달에 다시 정해요." };
    c2.topP[key] = i; c2.pT[key] = s.t; const dm = c2Dem(s, x, tier);
    return { ok: true, msg: `${tier === "light" ? "자기소개서·면접" : C2D.FIELDS[x].n + " " + C2D.TIER_N[tier]} 값을 시세의 ${Math.round(dm.q0 * 100)}%로 정했어요${dm.d <= 0 ? ". 이 값이면 문의가 끊겨요" : ""} (이번 달부터 들어오는 고객에게 적용)` };
  }
  if (op === "view") { c2.ui[x] = c2.ui[x] ? 0 : 1; return { ok: true, msg: "" }; }
  if (op === "sell") { const k = c2Key(x, y); c2.sell[k] = c2.sell[k] === 0 ? 1 : 0; return { ok: true, msg: `${C2D.FIELDS[x]?.n || ""} ${C2D.TIER_N[y] || ""}: ${c2.sell[k] === 0 ? "받지 않음" : "받음"}` }; }
  if (op === "top") { if (!C2D.FIELDS[x]?.price) return { ok: false, msg: "" }; c2.topP[x] = clamp(+y || 0, 0, 4); return { ok: true, msg: `${C2D.FIELDS[x].n} 최고가: ${won(Math.round(c2Price(s, x, "top") * SYN.pi(s)))} (이번 달부터 들어오는 고객에게 적용)` }; }
  if (op === "off") { c2.off = c2.off ? 0 : 1; return { ok: true, msg: c2.off ? "사람별 전략 상품을 받지 않아요. 가벼운 상품만 팔아요" : "사람별 전략 상품을 다시 받아요" }; }
  if (!c) return { ok: false, msg: "" };
  if (op === "pick") {
    if (c.set) return { ok: false, msg: "이미 정한 전략이에요" }; if (y === "diag" && c.diag) return { ok: false, msg: "진단은 이미 했어요" };
    const sl = c2Slots(c).find((q) => q.id === y), cd = C2CARD[z]; if (!sl || !cd || cd.slot !== y || !c2.cards[z] || !c2Usable(c, cd)) return { ok: false, msg: "" };
    const L = (c.plan[y] = c.plan[y] || []); if (L.includes(z)) L.splice(L.indexOf(z), 1); else { L.push(z); while (L.length > sl.cap[c.tier]) L.shift(); }
    return { ok: true, msg: "" };
  }
  if (op === "diag") return c2Diag(s, c);
  if (op === "go") return c2Go(s, c);
  if (op === "rec") { if (c.set) return { ok: false, msg: "이미 정한 전략이에요" }; if (ptStage(s, c.pk) < 2) return { ok: false, msg: "이 유형은 아직 패턴이 안 보여요" }; c2Fill(s, c, () => 1, 0); return { ok: true, msg: `「${C2D.PEOPLE[c.pk].n}」 노트대로 칸을 채웠어요. 바꿀 카드만 바꾸고 확정해요` }; }
  return { ok: false, msg: "" };
}
// 방법론 카드 얻기: 사는 것이 아니라 쌓는 것(합격·불합격 사례, 강의, 블로그, 템플릿, 새 전형 연구)
function c2Cards(s, notes) {
  const cs = s.cs, c2 = cs.c2, got = [];
  for (const cd of C2D.CARDS) {
    if (c2.cards[cd.id]) continue; const g = cd.get || {};
    const ok = g.start || (g.pass && (cs.passes || 0) >= g.pass) || (g.sp && (c2.spAll || 0) >= g.sp) || (g.fail && (cs.fails || 0) >= g.fail) || (g.lect && (cs.lectN || 0) >= g.lect) || (g.blog && cs.ch.blog.posts >= g.blog) || (g.tmpl && cs.template >= g.tmpl) || (g.form && (cs.form?.a || 0) >= g.form) || (g.career && cs.niches.includes("career")) || (g.pub && cs.niches.includes("public")) || (g.rev && cs.reviews >= g.rev);
    if (ok) { c2.cards[cd.id] = { w: 0, t: s.t }; if (!g.start) got.push(cd.n); }
  }
  if (notes && got.length && !(D.CSDESK_ON && deskStage(s) < 3)) notes.push(got.length <= 3 ? `컨설팅: 방법론 카드 ${jo(got.map((n) => `「${n}」`).join(" "), "을", "를")} 얻었어요` : `컨설팅: 방법론 카드 ${got.length}장을 얻었어요(「${got[0]}」 등)`); // 12-05 전체 점검 ①-3: 책상 판은 카드를 보는 「합격 장부」가 3단계에 열린다. 그 전에 얻은 카드는 조용히 모으고 3단계 해금 달에 한 번 알린다(dkStageTick). 한 장일 때 빠지던 조사도 붙였다
}
// 달마다 상담: 처리 용량에서 전략 고객 몫을 먼저 쓴다
export const c2Due = (s) => D.CS2_ON && !!s.cs.c2 && s.cs.c2.cases.some((c) => !c.up);
// 12-16 달마다 드는 손: 결과가 날 때까지 고객마다 표준 1 · 프리미엄 2 · 최고가 4손(⚡1 = 2손). 하다 만 몫(c.hd)은 그달 안에 이어진다. 결과가 가까운 고객부터
const c2HandLeft = (c) => Math.max(0, (B2.hands[c.tier] || 1) - (c.hd || 0));
const handPer = (s) => (D.CS_LECT2_ON && BIG.isFull(s) ? B2.full2.per : B2.hands.per); // 본업은 하루 종일이라 ⚡1 로 더 챙긴다
export const c2UpAp = (s) => (!D.CS_HANDS_ON ? (c2Due(s) ? 1 : 0) : Math.ceil(c2of(s).cases.filter((c) => !c.up).reduce((a, c) => a + c2HandLeft(c), 0) / handPer(s)));
function c2UpOne(s, k = 1) { let h = k === 1 ? handPer(s) : Math.max(1, Math.round(handPer(s) * k)), n = 0, part = 0; for (const c of c2of(s).cases.filter((x) => !x.up).sort((a, b) => a.due - b.due || a.id - b.id)) { if (h <= 0) break; const u = Math.min(h, c2HandLeft(c)); h -= u; c.hd = (c.hd || 0) + u; if (c2HandLeft(c) <= 0) { c.up = 1; delete c.hd; n++; } else part++; } return { n, part }; }
function c2Upkeep(s, cap) { let n = 0; for (const c of c2of(s).cases) { if (c.up) continue; const u = B2.units[c.tier]; if (cap >= u || (n === 0 && cap > 0)) { cap = Math.max(0, cap - u); c.up = 1; n++; } } return { cap, n }; }
function c2Coach(s, coach, notes) { const c2 = c2of(s); let n = 0; for (const c of c2.cases) { if (c.up || !c.set) continue; const u = B2.units[c.tier]; if (coach >= u && c2.notes[c2NoteKey(c, c2Target(c))]?.win) { coach -= u; c.up = 1; n++; } } if (n) notes.push(`공동 코치가 전략 고객 ${n}명의 이번 달 상담을 맡았어요(합격 사례집에 있는 조합만)`); return coach; }
// 달 마감: 카드 · 관문 · 못 챙긴 상담 · 결과 달이 된 고객의 지원 깔때기
function c2Month(s, r, notes, scenes, lightPass = 0) {
  const cs = s.cs, c2 = c2of(s); let pass = 0, fail = 0;
  if (!cs.open) return { pass, fail };
  c2AutoTick(s); c2MigTick(s); c2ChanTick(s, notes, scenes); c2FullTick(s); c2Cards(s, notes); c2Latch(s, notes, scenes); c2AiScene(s, notes, scenes); undMonth(s, lightPass, notes, scenes);
  let auto = 0, miss = 0;
  for (const c of c2.cases) {
    if (!c.set && s.t - (c.retryT ?? c.t0) >= B2.auto) { c.auto = 1; c.diag = 1; c.set = 1; c.setT = s.t; c.per = null; auto++; }
    if (!c.up) { c.miss = (c.miss || 0) + 1; miss++; }
    c.up = 0; delete c.hd; if (c.tmpH && s.t - c.t0 >= 2) c.tmpH = 0; // 두 달 지내 보면 성향은 드러난다
  }
  if (auto) notes.push(`컨설팅: 전략을 못 짠 고객 ${auto}명은 기본 상담만으로 가요(합격 가능성이 낮아요)`);
  if (miss) notes.push(`컨설팅: 이번 달 상담을 못 챙긴 전략 고객 ${miss}명(지원 수가 줄어요)`);
  for (const c of c2.cases.filter((q) => q.due <= s.t && q.set)) { const w = c2Resolve(s, r, c, notes); if (w > 0) pass++; else if (w < 0) fail++; }
  return { pass, fail };
}
function c2Resolve(s, r, c, notes) {
  const cs = s.cs, c2 = c2of(s), ev = c2Eval(s, c), bin = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (r.chance(p)) k++; return k; }, F = B2.fail, W = B2.win, T = ev.T;
  const apps = Math.max(1, Math.round(ev.apps)), d = ev.mini ? apps : bin(apps, ev.docP), w = ev.pub ? bin(d, ev.wr) : d, o = bin(w, ev.intP), key = c2NoteKey(c, T);
  const fun = ev.mini ? `면접 ${apps}곳 → 합격 ${o}` : ev.pub ? `지원 ${apps} → 서류 ${d} → 필기 ${w} → 합격 ${o}` : `지원 ${apps} → 서류 ${d} → 합격 ${o}`;
  const where = c.f === "public" ? C2D.ORGS[T.co].n : c.tier === "mini" ? C2D.COS[T.co].n : `${C2D.COS[T.co].n} ${c2JobN(c, T.job)}`, MK = CS_F30.mask[cs.mask || "name"] || CS_F30.mask.name;
  const N = (c2.notes[key] = c2.notes[key] || { n: 0, win: 0, f: c.f }); N.n++; ptAdd(s, c, o >= 1, notes);
  c2.log.unshift({ t: s.t, f: c.f, tier: c.tier, pk: c.pk, where, fun, win: o >= 1 ? 1 : 0, per: c.per }); if (c2.log.length > 8) c2.log.pop();
  if (o >= 1) {
    cs.passes++; c2.st.win++; if (c.tier !== "mini") { c2.spAll = (c2.spAll || 0) + 1; c2.sp[c.f] = (c2.sp[c.f] || 0) + 1; }
    if (c.fam && rpgLive(s)) rpgWin(s, c.fam, c.sub, RPG.CS_RPG.xp.win); // 12-14 직무 RPG: 전략 고객 합격 +25
    N.win++; N.t = s.t; N.cards = Object.values(c.plan).flat().filter((id) => C2CARD[id]); for (const id of N.cards) if (c2.cards[id]) c2.cards[id].w = (c2.cards[id].w || 0) + 1;
    if (c.cold) coldCnt(s, 1, 0); if (c.nf) formGain(s, CS_CH.form.passGain); gainStat(s, "career", 0.15, "cs_pass");
    { const U = B2.und, hard = c.f === "public" || c.tier === "mini" ? 0 : Math.max(0, c2Gap(c.co, c.job, c.spec)); undAdd(s, U.win[c.tier] * (1 + U.gap * Math.min(3, hard)) * (c.cold ? U.cold : 1) * (N.win === 1 ? U.first : 1)); }
    { const rvd = r.chance(0.8); if (rvd) cs.reviews += MK.rev * W.rev[c.tier]; if (MT.ON) MT.onResult(s, c, 1, { rv: rvd, co: T.co, job: T.job, apps }); }
    cs.refer = Math.min(CS_BAL.refMax, cs.refer + W.refer * mod(s, "referMult", 1)); if (W.fame[c.tier]) s.fame = clamp((s.fame || 0) + W.fame[c.tier], 0, 100);
    if (c.f === "total" && r.chance(W.backP)) { c2.back.push({ t: s.t + r.int(W.back[0], W.back[1]), side: (c.plan.goal || []).includes("g_side") && c.per === "ok" ? 1 : 0 }); if (MT.ON && c.mi) { c2.back[c2.back.length - 1].mid = c.mi; const m = MT.byId(s, c.mi); if (m) m.bk = 1; } }
    notes.push(`${c2Who(c)} 합격! ${where} · ${fun}${N.win === 1 ? " · 합격 사례집에 새 장" : ""}${c.per === "ok" && c.bl.some((b) => b.k === "high") ? " · 눈높이를 옮긴 것이 통했어요" : ""}`);
    c2Drop(s, c); return 1;
  }
  cs.fails++; c2.st.lose++; if (c.cold) coldCnt(s, 0, 1); cs.reviews += 0.15;
  if (c.fam && rpgLive(s)) rpgXp(s, c.fam, RPG.CS_RPG.xp.lose); // 12-14 직무 RPG: 전략 고객 불합격 +10
  const quitLeft = c.bl.some((b) => b.k === "quitfirst") && ev.left.includes("quitfirst");
  let line = `${c2Who(c)} 전부 탈락. ${where} · ${fun}`;
  if (c.g && CS_F30.guar[c.g]?.back) { const back = c2Refund(s, c, Math.min(1, CS_F30.guar[c.g].back * (c.cold ? 1 + CS_CH.cold.guarUp * CS_CH.k : 1))); cs.gRef += back; cs.gRefN++; cs.gRefAll = (cs.gRefAll || 0) + back; line += ` · 합격 보장 환불 −${won(back)}`; if (MT.ON) MT.onResult(s, c, -1, { refund: 1, apps }); c2Drop(s, c); notes.push(line); return -1; }
  const pr = F.ref + (c.per === "fail" ? F.perFail : 0) + F.tier[c.tier] + (quitLeft ? F.quitRef : 0) + Math.max(0, (c.q || 1) - 1) * B2.dem.exp + (c.tier === "std" ? B2.ai.ref * c2AiG(s) : 0) + (c.cold ? Math.min(0.6, CS_CH.cold.failRef * CS_CH.k) : 0) + (c.auto ? 0.15 : 0);
  if (r.chance(Math.min(0.9, pr))) {
    const bk = F.back[c.tier], back = c2Refund(s, c, Array.isArray(bk) ? r.range(bk[0], bk[1]) : bk); cs.reviews = Math.max(0, cs.reviews - F.rev * (1 + Math.max(0, (c.q || 1) - 1) * B2.dem.expRev)); if (MT.ON) MT.onResult(s, c, -1, { refund: 1, apps, pen: F.rev * (1 + Math.max(0, (c.q || 1) - 1) * B2.dem.expRev) }); s.mental = Math.max(0, s.mental - (c.tier === "top" ? 5 : 3));
    if (c.cold) { cs.coldRefN = (cs.coldRefN || 0) + 1; cs.coldRefAll = (cs.coldRefAll || 0) + back; }
    line += ` · 환불 요구 −${won(back)}${c.per === "fail" ? "(원하는 대로만 넣고 떨어진 뒤예요)" : ""}`; c2Drop(s, c); notes.push(line); return -1;
  }
  if (!c.retry && c.tier !== "mini" && r.chance(F.retry)) { // 무료 재도전: 자리는 그대로 차지하고, 전략을 다시 짠다
    c.retry = 1; c.retryT = s.t; c.set = 0; c.per = null; c.auto = 0; c.miss = 0; c.up = 1; c.cold = coldOn(s) && c.f !== "move" ? 1 : 0; c.due = c2DueT(s, r, c.f, c.co, c.tier); for (const b of c.bl) b.h = 0; c.tmpH = 0;
    if (c.plan.goal) c.plan.goal = []; line += " · 다음 시즌에 다시 해 보기로 했어요(전략을 다시 짜요)"; if (MT.ON) MT.onResult(s, c, 0); notes.push(line); return -1;
  }
  if (MT.ON) MT.onResult(s, c, -1, { apps });
  c2Drop(s, c); notes.push(line); return -1;
}
function c2Todos(s, t) {
  const c2 = s.cs.c2; if (!c2 || !s.cs.open) return;
  const need = c2.cases.filter((c) => !c.set).length, up = c2.cases.filter((c) => !c.up && (c.set || D.CS_HANDS_ON)).length; // 12-16 상담은 전략을 아직 안 짠 고객에게도 든다
  if (need) t.push({ lv: 2, text: `합격 전략을 짜야 하는 고객 ${need}명(미루면 기본 상담만으로 가요)`, go: "cs" });
  if (up) t.push({ lv: 1, text: `전략 고객 ${up}명 이번 달 상담(${D.CSDESK_ON ? (D.CS_HANDS_ON ? `전략 고객 상담 ⚡${c2UpAp(s)}` : "전략 고객 상담 버튼, 한 번에 모두") : "고객 첨삭·코칭 버튼"})`, go: "cs" });
}
// 판 변화(wave.js)가 읽는 것: 길 A = 사람별 전략(종합·이직·공기업)으로 올라간 사람
export const c2PathA = (s) => !!s.cs?.c2 && Object.keys(s.cs.c2.open).length > 0 && !s.cs.c2.off;
export function c2Wave(s) {
  const g = c2Gate(s, "total", "std"), on = c2PathA(s), G = B2.gate.std;
  return { on, a: `(길 A 사람별 전략: 종합·이직·공기업 문의는 줄지 않아요. 종합컨설팅은 글쓰기나 말빨 ${G.stat}·업의 이해도 ${G.und}부터 열려요. ${on ? "이미 열었어요" : g.why.length ? `모자란 것: ${g.why.join(" · ")}` : "조건은 다 채웠어요"})`,
    b: "(길 B 면접 전문: 면접 문의가 줄지 않고, 면접 프리미엄(간이 전략)을 동시에 " + B2.pathB + "명 더 맡아요. 다만 면접에는 최고가가 없어요",
    text: "취준생 열에 아홉이 AI로 자소서를 쓴다. 기업은 AI로 서류를 거른다. 커뮤니티에는 \"첨삭 받을 돈으로 구독료 낸다\"는 글이 돈다. 자소서 첨삭은 해마다 줄어들 판이다. 사람 손이 끝까지 남는 곳은 사람마다 전략을 짜 주는 일이다. 어디에 넣어야 붙는지, 그걸 어떻게 납득시키는지. 강의는 당분간 버팀목이 된다.",
    ch0: ["사람별 전략 쪽으로 올라갈 준비를 한다", "합격 사례를 다시 정리했다. 누가 어디에 어떻게 붙었는지. 이건 AI가 대신 못 한다."], bDone: "면접 전문으로 자리 잡았어요. 면접 문의는 AI 대세에도 줄지 않고, 면접 프리미엄을 " + B2.pathB + "명 더 맡아요" };
}
// 봇·시험용: 성실하지만 완벽하지 않은 전략(err: 칸마다 엉뚱한 카드를 고를 확률). rnd: 0~1 난수 함수
export function c2BotPlan(s, c, rnd, err = 0.15) {
  if (c.set) return null; const c2 = c2of(s);
  if (!c.diag) { // 진단: 드러내 주는 카드를 먼저(행동력이 되면). 직설 카드는 성향을 알 때만 피한다
    const T = C2D.TEMPERS[c.tmp], hand = c2Hand(s, c, "diag").filter((cd) => (cd.ap || 0) <= (s.ap || 0)), cap = c2Slots(c).find((x) => x.id === "diag")?.cap[c.tier] || 0;
    const sc = (cd) => (cd.rev || []).length * 2 + (cd.tags.includes("rate") ? 1.5 : 0) - (cd.tags.includes("blunt") ? (!c.tmpH && T.taboo === "blunt" ? 99 : 1.2) : 0) + rnd() * 0.5;
    c.plan.diag = hand.sort((a, b) => sc(b) - sc(a)).slice(0, cap).filter((cd) => sc(cd) > -50).map((cd) => cd.id);
    if (!c.tmpH && T.taboo === "blunt" && c2.cards.m_soft) c.plan.mind = ["m_soft"];
    const d = (c.plan.diag || []).length ? c2Diag(s, c) : (c.diag = 1, { ok: true }); if (d.gone) return d;
  }
  if (c.pre === 2) return c2Go(s, c); // 12-10 유형 노트 '눈 감고도': 채워진 추천 전략을 그대로 확인
  c2Fill(s, c, rnd, err);
  return c2Go(s, c);
}
// ── 화면(ui.js pgCS 맨 위에 붙는다). 모든 버튼은 data-cspol="c2:…" → setPolicy ──
export function c2Top(S, esc, wonF, P) { // P: 11-29 보드 재정비(CSDESK_ON) — 조각으로 돌려준다
  if (!D.CS2_ON || !S.cs.open) return ""; const cs = S.cs, c2 = c2of(S), pi = SYN.pi(S), W = (v) => wonF(Math.round(v * pi)), full = BIG.isFull(S);
  const b = (key, html, cls = "", dis = false) => `<button class="${cls}" data-cspol="c2:${key}"${dis ? " disabled" : ""}>${html}</button>`;
  const tagN = (t) => `<span class="tag ${C2D.RISK.includes(t) ? "red" : ""}">${esc(C2D.TAGS[t] || t)}</span>`, pct = (x) => (x < 0.1 ? (x * 100).toFixed(1) : Math.round(x * 100)) + "%";
  const stdG = c2Gate(S, "total", "std"), anyOpen = Object.keys(c2.open).length > 0, miniG = c2Gate(S, "interview", "mini");
  const css = `<style>.row:has(> [data-cprice]),.row:has(> [data-cprice]) + .tiny{display:none}.c2s{display:flex;flex-direction:column;gap:6px}.c2s .sl{background:var(--panel2);border-radius:10px;padding:7px 8px}.c2s .sl>b{font-size:12.5px}.c2c{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:5px;margin-top:5px}.c2c button{background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:6px 7px;text-align:left;font-size:12px;display:flex;flex-direction:column;gap:2px;min-width:0}.c2c button.on{border-color:var(--gold);background:rgba(245,192,78,.12)}.c2c button:disabled{opacity:.55}.c2l{display:flex;flex-direction:column;gap:4px}.c2l button{background:var(--panel2);border:1px solid var(--line);border-radius:9px;padding:6px 8px;text-align:left;font-size:12.5px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.c2l button.on{border-color:var(--gold)}.c2f{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center;margin-top:6px}.c2f div{background:var(--panel2);border-radius:10px;padding:6px 2px;min-width:0}.c2f .v{font-weight:900;font-size:15px}.c2f .k{font-size:11px;color:var(--muted)}.c2t{width:100%;border-collapse:collapse;font-size:12px}.c2t td{padding:4px 3px;border-top:1px solid var(--line);vertical-align:top}</style>`;
  // ① 전략 고객
  const capLine = (anyOpen ? ["std", "prem", "top"] : []).concat(miniG.ok || c2Cnt(c2, "mini") ? ["mini"] : []).map((t) => `<span class="tag">${C2D.TIER_N[t]} ${c2Cnt(c2, t) > c2Cap(S, t) ? `${c2Cnt(c2, t)}명(자리 ${c2Cap(S, t)})` : `${c2Cnt(c2, t)}/${c2Cap(S, t)}명`}${full ? "" : ` · 본업이면 ${c2Cap(S, t, true)}명까지`}</span>`).join(" ");
  const left = (c) => Math.max(0, c.due - S.t), caseBtn = (c) => { const T = c2Target(c), want = c.f === "public" ? C2D.ORGS[c.co].n : c.tier === "mini" ? C2D.COS[c.co].n + " 면접" : `${C2D.COS[c.co].n} ${c2JobN(c, c.job)}`;
    return b(`open:${c.id}`, `${MT.ON && c.nm ? `<b>${esc(c.nm)}</b><span>${esc(C2D.FIELDS[c.f].n)} ${C2D.TIER_N[c.tier]} · ${esc(C2D.PEOPLE[c.pk].n)} · ${esc(want)}${c.rf && MT.byId(S, c.rf) ? ` · ${esc(MT.byId(S, c.rf).n)} 소개` : ""}${c.mid ? " · 다시 온 멘티" : ""}</span>` : `<b>${esc(C2D.FIELDS[c.f].n)} ${C2D.TIER_N[c.tier]}</b><span>${esc(C2D.PEOPLE[c.pk].n)} · ${esc(want)}</span>`}<span class="tag ${!c.set ? "gold" : ""}">${!c.set ? (c.retry ? "재도전 · 전략 다시" : c.pre === 2 ? "추천 전략 준비됨 · 확인만" : "전략 필요") : c.auto ? "기본 상담만" : `결과 ${left(c)}달 뒤`}</span>${c.set && !c.up ? `<span class="tag red">이번 달 상담 전</span>` : ""}`, c2.ui.id === c.id ? "on" : ""); };
  const gateTxt = !anyOpen ? `<div class="tiny muted" style="margin-top:6px">종합컨설팅은 자기소개서·면접 합격 실적이 쌓이면 열려요. ${stdG.why.length ? `모자란 것: ${esc(stdG.why.join(" · "))}` : "다음 달에 열려요"}</div>` : "";
  const waitN = c2.wait.length, lastLog = c2.log.slice(0, 3).map((L) => `<div class="tiny ${L.win ? "good" : "muted"}">${L.win ? "합격" : "탈락"} · ${esc(C2D.FIELDS[L.f].n)} ${C2D.TIER_N[L.tier]} · ${esc(L.where)} · ${esc(L.fun)}</div>`).join("");
  const head = `<div class="card"><h3>사람별 합격 전략 <small>전략 고객 ${c2.cases.length}명${waitN ? ` · 대기 ${waitN}` : ""}</small></h3>
    <div class="tiny muted">싼 상품은 지금처럼 가볍게 팔아요. 비싼 상품부터는 고객마다 막힌 곳과 눈높이를 읽고 전략을 짜요. 전략은 새 고객이 올 때와 떨어진 뒤에만 짜고, ${D.CS_HANDS_ON ? "결과가 날 때까지 달마다 [전략 고객 상담]으로 챙겨요." : `평소 달은 ${D.CSDESK_ON ? "[전략 고객 상담]" : "[고객 첨삭·코칭]"} 한 번이면 돼요.`}</div>
    ${capLine ? `<div class="row wrap" style="gap:4px;margin-top:6px">${capLine}</div>` : ""}${c2EaseLine(S, wonF)}${c2FullLine(S, esc)}${c2LectHtml(S, esc, wonF)}${gateTxt}
    ${c2.cases.length ? `<div class="c2l" style="margin-top:8px">${c2.cases.map(caseBtn).join("")}</div>` : anyOpen ? `<div class="tiny muted" style="margin-top:6px">지금 맡은 전략 고객이 없어요. 문의는 값과 평판(합격 사례집·후기·명성)에 따라 와요.</div>` : ""}
    ${lastLog ? `<div style="margin-top:6px">${lastLog}</div>` : ""}
    <div class="row wrap" style="gap:6px;margin-top:8px">${b("view:shop", `상품과 가격 ${c2.ui.shop ? "▴" : "▾"}`, "btn sm")}${b("view:deck", `방법론 카드 ${Object.keys(c2.cards).length}/${C2D.CARDS.length} · 사례집 ${c2NoteN(c2)}장 ${c2.ui.deck ? "▴" : "▾"}`, "btn sm")}</div></div>`;
  // ② 전략 짜기
  let edit = ""; const c = c2.cases.find((q) => q.id === c2.ui.id);
  if (c) {
    const pub = c.f === "public", mini = c.tier === "mini", P = C2D.PEOPLE[c.pk], T = C2D.TEMPERS[c.tmp], CO = pub ? C2D.ORGS[c.co] : C2D.COS[c.co], tg = c2Target(c, "ok"), TC = pub ? C2D.ORGS[tg.co] : C2D.COS[tg.co];
    const say = c.retry ? "\"이번에는 선생님 말대로 해 볼게요.\"" : pub ? `"${esc(CO.n)}만 준비하고 있어요."` : mini ? `"${esc(CO.n)} 면접이 ${c.nint}곳 잡혔어요."` : `"${esc(CO.n)} ${esc(c2JobN(c, c.job))}만 넣을 거예요."`;
    const chips = c.bl.map((x) => (x.h ? `<span class="tag">??? (아직 모름)</span>` : `<span class="tag ${x.k === "high" ? "red" : "gold"}">${esc(C2D.BLOCKS[x.k].n)}</span>`)).join(" ");
    const ev = c2Eval(S, c, { known: true, assume: c.per ? undefined : "ok" }), evF = c.per ? null : c2Eval(S, c, { known: true, assume: "fail" }), pp = c.set ? null : c2PerP(S, c), note = c2.notes[c2NoteKey(c, tg)];
    const wantTags = pub ? [CO.iv] : [...TC.want, C2D.JOBS[tg.job]?.want].filter(Boolean);
    const slots = c2Slots(c).map((sl) => { const hand = c2Hand(S, c, sl.id), chosen = c.plan[sl.id] || [], lock = c.set || (sl.id === "diag" && c.diag);
      const cardsH = lock ? (chosen.length ? chosen.map((id) => `<span class="tag gold">${esc(C2CARD[id].n)}</span>`).join(" ") : `<span class="tiny muted">비워 둠</span>`)
        : `<div class="c2c">${hand.map((cd) => b(`pick:${c.id}:${sl.id}:${cd.id}`, `<b>${esc(cd.n)}${c2Lv(c2, cd.id) > 1 ? ` <span class="tiny gold">★${c2Lv(c2, cd.id)}</span>` : ""}</b><span class="tiny muted">${esc(cd.d)}</span><span>${cd.tags.map(tagN).join(" ")}${cd.ap ? ` <span class="tag">⚡${cd.ap}</span>` : ""}${cd.per !== undefined ? ` <span class="tag">설득 필요</span>` : ""}</span>`, chosen.includes(cd.id) ? "on" : "")).join("") || `<span class="tiny muted">이 칸에 쓸 카드가 아직 없어요</span>`}</div>`;
      return `<div class="sl" data-sl="${sl.id}"><b>${esc(sl.n)}</b> <span class="tiny muted">카드 ${sl.cap[c.tier]}장까지${sl.id === "diag" && c.diag ? " · 진단함" : ""}</span>${lock ? `<div style="margin-top:4px">${cardsH}</div>` : cardsH}</div>`; }).join("");
    const fn = ev.mini ? [["면접", ev.exp[0]], ["합격", ev.exp[2]]] : ev.pub ? [["지원", ev.exp[0]], ["서류", ev.exp[1]], ["필기", ev.exp[2]], ["면접 통과", ev.exp[3]]] : [["지원", ev.exp[0]], ["서류 통과", ev.exp[1]], ["면접 통과", ev.exp[2]]];
    const funnel = `<div class="c2f" style="grid-template-columns:repeat(${fn.length + 1},1fr)">${fn.map(([k, v]) => `<div><div class="v">${v >= 10 ? Math.round(v) : v.toFixed(1)}</div><div class="k">${k}</div></div>`).join("")}<div><div class="v ${ev.p >= 0.5 ? "good" : ev.p < 0.2 ? "bad" : "gold"}">${pct(ev.p)}</div><div class="k">합격 가능성</div></div></div>`;
    const hid = c.bl.some((x) => x.h) || c.tmpH;
    const perLine = c.per ? `<div class="tiny ${c.per === "ok" ? "good" : c.per === "fail" ? "bad" : "gold"}" style="margin-top:4px">설득 ${c.per === "ok" ? "성공: 전략대로 가요" : c.per === "half" ? "절반: 원래 가려던 곳도 몇 곳 넣어요" : "실패: 본인이 원하는 대로만 넣어요"}</div>` : pp != null ? `<div class="tiny gold" style="margin-top:4px">설득이 필요해요 · 넘어올 확률 약 ${pct(pp)}${evF ? ` · 실패하면 합격 가능성 ${pct(evF.p)}` : ""}. 근거가 힘이 돼요: 통과율 숫자, 같은 회사 유형의 합격 사례, 쌓인 신뢰.</div>` : "";
    edit = `<div class="card" style="border-color:var(--gold)"><h3>${esc(C2D.FIELDS[c.f].n)} ${C2D.TIER_N[c.tier]} <small>${wonF(c.fee)} · 결과 ${left(c)}달 뒤</small></h3>
      <div class="small"><b>${esc(P.n)}</b> · 스펙 ${"★".repeat(Math.floor(c.spec))}${c.spec % 1 ? "☆" : ""} <span class="tiny muted">(${c.spec}/5)</span> · 성향 ${c.tmpH ? "???" : `<b>${esc(T.n)}</b>`}</div>
      <div class="tiny muted" style="margin-top:2px">${say}${!c.tmpH ? ` · ${esc(T.d)}` : ""}</div>
      <div class="row wrap" style="gap:4px;margin-top:6px">${chips}</div>
      <div class="tiny muted" style="margin-top:6px">${pub ? `목표 기관: <b>${esc(TC.n)}</b> · 필기 ${esc(C2D.W_N[TC.w])} · 합격선 ${TC.bar}` : `목표: <b>${esc(TC.n)}${mini ? "" : " " + esc(c2JobN(c, tg.job))}</b>${mini ? "" : ` · 요구 스펙 ${(TC.bar + C2D.JOBS[tg.job].comp).toFixed(1)}`}`} · ${esc(TC.tip)}</div>
      ${wantTags.length ? `<div class="tiny muted" style="margin-top:2px">여기서 알아주는 것: ${wantTags.map(tagN).join(" ")}</div>` : ""}
      ${c.nf ? `<div class="tiny bad" style="margin-top:2px">새 전형(과제·역량 검사·포트폴리오)이 낀 곳이에요. 새 전형 카드가 없으면 서류 통과율이 깎여요.</div>` : ""}${c.cold ? `<div class="tiny bad" style="margin-top:2px">채용 한파에 받은 고객이에요. 통과율이 내려가 있어요. 눈높이 설득은 조금 쉬워요.</div>` : ""}
      ${(() => { const st = ptStage(S, c.pk); return st ? `<div class="tiny gold" style="margin-top:2px">유형 노트 '${C2D.PT.names[st - 1]}': ${esc(C2D.PT_TIPS[c.pk][st - 1])}${c.pre === 2 && !c.set ? " · <b>추천 전략을 채워 뒀어요. 이대로 확정만 누르면 돼요</b>" : ""}</div>` : ""; })()}
      ${note?.win ? `<div class="tiny good" style="margin-top:2px">합격 사례집: 이 조합 합격 ${note.win}번. 그때 쓴 카드: ${esc((note.cards || []).map((id) => C2CARD[id]?.n).filter(Boolean).join(" · "))}</div>` : ""}
      <div class="c2s" style="margin-top:8px">${slots}</div>
      ${funnel}<div class="tiny muted" style="margin-top:4px">${hid ? "가려진 것(???)이 있어 실제는 이보다 낮을 수 있어요. 진단 카드로 드러내요. " : ""}${ev.left.length ? `아직 못 푼 곳: ${esc(ev.left.map((k) => C2D.BLOCKS[k].n).join(" · "))}` : c.set ? "" : "드러난 막힌 곳은 다 풀었어요."}</div>${perLine}
      ${c.set ? `<div class="tiny muted" style="margin-top:6px">${c.auto ? "전략 없이 기본 상담만으로 가고 있어요." : "전략을 정했어요."} 결과 달에 지원한 곳마다 서류·면접이 확률로 굴러가요.${c.miss ? ` 상담을 ${c.miss}달 못 챙겼어요.` : ""}</div>` : `<div class="row wrap" style="gap:6px;margin-top:8px">${!c.diag && (c.plan.diag || []).length ? b(`diag:${c.id}`, `진단하기${(c.plan.diag || []).reduce((a, id) => a + (C2CARD[id].ap || 0), 0) ? ` ⚡${(c.plan.diag || []).reduce((a, id) => a + (C2CARD[id].ap || 0), 0)}` : ""}`, "btn sm") : ""}${c.pre !== 2 && ptStage(S, c.pk) >= 2 ? b(`rec:${c.id}`, "추천 전략 채우기", "btn sm") : ""}${b(`go:${c.id}`, c.pre === 2 ? "이대로 확정" : "전략 확정", "btn sm gold")}</div>`}</div>`;
  }
  if (D.CSDESK_ON && P && edit && c) edit = dkEditWrap(S, c, edit);
  // ③ 상품과 가격
  let shop = "";
  if (c2.ui.shop) {
    const rep = c2Rep(S), lk = LP(S), lightBtn = (k, n) => `<button class="btn sm ${lk === k || (k === "mid" && lk === "mid") ? (lk === k ? "gold" : "") : ""}" data-cspol="p:${k}">${n}</button>`;
    const row = (f) => { const F = C2D.FIELDS[f]; return `<tr><td><b>${esc(F.n)}</b></td><td>${c2Tiers(f).map((t) => { const g = c2Gate(S, f, t), open = c2.open[c2Key(f, t)] !== undefined, on = c2Sell(S, f, t);
        if (!open) return `<div class="tiny muted">${C2D.TIER_N[t]} ${W(F.price[t][0])}~${W(F.price[t][4])} · 잠김: ${esc(g.why.join(" · ") || "다음 달에 열려요")}</div>`;
        const M = c2Mkt(S, f, t), cur = c2PIdx(S, f, t), dm = c2Dem(S, f, t), lock = c2.pT?.[c2PKey(f, t)] === S.t, au = c2IsAuto(S);
        return `<div style="margin-bottom:8px">${b(`sell:${f}:${t}`, `${C2D.TIER_N[t]} ${W(c2Price(S, f, t))} · ${on ? "받는 중" : "안 받음"}`, `btn sm ${on ? "gold" : ""}`)} <span class="tiny muted">시세 ${W(M.v)} · ${au ? `오토가 잡은 값 ${W(c2Price(S, f, t))}(시세의 ${Math.round(dm.q0 * 100)}%) · 보수적으로 잡아요` : `내 값은 시세의 ${Math.round(dm.q0 * 100)}% · 오토라면 ${W(c2AutoP(S, f, t))}`} · 문의 ${c2Feel(c2Rate(S, f, t, { flat: 1 }))}</span>${au ? "" : `<div class="row wrap" style="gap:4px;margin-top:4px">${F.price[t].map((p, i) => b(`pr:${f}:${t}:${i}`, `${W(p)}<span class="tiny muted"> ${c2Feel(c2Rate(S, f, t, { flat: 1, idx: i }))}</span>`, `btn sm ${cur === i ? "gold" : ""}`, lock && cur !== i)).join("")}</div>`}${M.why.length ? `<div class="tiny muted">시세: ${esc(M.why.join(" · "))}</div>` : ""}</div>`; }).join("")}</td></tr>`; };
    shop = `<div class="card"><h3>상품과 가격 <small>평판 ×${rep.toFixed(2)}</small></h3>
      <table class="c2t"><tr><td style="width:84px"><b>자기소개서</b></td><td><div class="row wrap" style="gap:4px"><button class="btn sm ${lk === "low" ? "gold" : ""}" data-cspol="p:low">저가</button><button class="btn sm ${lk !== "low" ? "gold" : ""}" data-cspol="p:mid">보통</button></div><div class="tiny muted">고가가 없어요. AI가 깎는 쪽이라 비싸게 못 팔아요.</div></td></tr>
      <tr><td><b>면접</b></td><td><div class="row wrap" style="gap:4px"><span class="tag">저가·보통은 자기소개서와 같이 움직여요</span><button class="btn sm ${lk === "high" ? "gold" : ""}" data-cspol="p:high">프리미엄 ${W(c2Price(S, "interview", "mini"))}</button></div><div class="tiny muted">프리미엄부터 사람별 간이 전략(진단·면접·멘탈 칸). ${miniG.ok ? "" : `모자란 것: ${esc(miniG.why.join(" · "))}`}</div></td></tr>
      <tr><td><b>값 정하기</b></td><td>${(() => { const au = c2IsAuto(S), M = c2Mkt(S, "essay", "light"), cur = c2PIdx(S, "essay", "light"), dm = c2Dem(S, "essay", "light"), lock = c2.pT?.light === S.t, pc = (x) => (Math.abs(x - 1) < 0.005 ? "평소 값" : (x > 1 ? "+" : "−") + Math.abs(Math.round((x - 1) * 100)) + "%");
        return `<div class="row wrap" style="gap:4px">${b("pm:0", "오토", `btn sm ${au ? "gold" : ""}`)}${b("pm:1", "직접", `btn sm ${au ? "" : "gold"}`)}</div><div class="tiny muted">${au ? "오토는 시세보다 조금 낮게, 한두 달 늦게 따라가요. 문의가 끊길 일은 없지만 잘 맞춘 값보다 덜 벌어요." : "직접 정하면 잘 맞춘 만큼 더 벌고, 잘못 부르면 오토보다 못 벌어요. 값은 한 달에 한 번 바꿀 수 있어요."}</div>
        <div class="tiny" style="margin-top:6px"><b>자기소개서·면접</b> <span class="muted">${au ? `오토가 잡은 값: 평소 값${Math.abs(c2Price(S, "essay", "light") - 1) < 0.005 ? " 그대로" : `보다 ${Math.abs(Math.round((c2Price(S, "essay", "light") - 1) * 100))}% ${c2Price(S, "essay", "light") > 1 ? "비싸게" : "싸게"}`} · 요즘 시세(${Math.round(M.x * 100)}%)와 견주면 ${Math.round(dm.q0 * 100)}%` : `내 값은 요즘 시세(평소의 ${Math.round(M.x * 100)}%)와 견주면 ${Math.round(dm.q0 * 100)}% · 오토라면 평소 값 대비 ${pc(c2AutoP(S, "essay", "light"))}`} · 문의 ${c2FeelD(dm.d)}</span></div>${au ? "" : `<div class="row wrap" style="gap:4px;margin-top:4px">${B2.pstep.map((x, i) => b(`pr:essay:light:${i}`, `${pc(x)}<span class="tiny muted"> ${c2FeelD(c2Dem(S, "essay", "light", i).d)}</span>`, `btn sm ${cur === i ? "gold" : ""}`, lock && cur !== i)).join("")}</div>`}${M.why.length ? `<div class="tiny muted">시세: ${esc(M.why.join(" · "))}</div>` : ""}`; })()}</td></tr>
      ${D.CSDESK_ON && P && deskStage(S) < 3 ? "" : C2D.STRAT.map(row).join("")}</table>${D.CSDESK_ON && P ? "" : c2ChanHtml(S, esc, W)}
      <div class="tiny muted" style="margin-top:6px">값은 오늘 값에 물가를 곱해 보여요. 같은 등급이면 이직 &gt; 종합 &gt; 공기업 순서로 비싸요. 등급은 값의 범위이고, 값은 시세를 보고 그 안에서 맞춰요. 시세보다 싸면 문의가 늘지만 남는 게 적고 자리가 금방 차요. 비싸면 줄고, 많이 비싸면 끊겨요. 업의 이해도·합격 실적·후기가 높으면 더 받아도 와요(지금은 시세의 ${Math.round(c2Shift(S) * 100)}%까지 평소만큼). 비싸게 받을수록 떨어졌을 때 환불 요구와 악평이 세요.</div>
      <div class="tiny muted" style="margin-top:4px">동시에 맡는 인원은 등급마다 따로 세요. 회사를 다닐 때 표준 ${c2Cap(S, "std", false)} · 프리미엄 ${c2Cap(S, "prem", false)} · 최고가 ${c2Cap(S, "top", false)}명, 본업이면 ${c2Cap(S, "std", true)} · ${c2Cap(S, "prem", true)} · ${c2Cap(S, "top", true)}명까지. 최고가 고객이 떨어지면 환불 요구가 크게 와요.</div>
      <div style="margin-top:6px${D.CSDESK_ON && P && deskStage(S) < 3 ? ";display:none" : ""}">${b("off", c2.off ? "사람별 전략 상품 다시 받기" : "사람별 전략 상품 받지 않기(가벼운 상품만)", "btn sm")}</div></div>`;
  }
  // ④ 방법론 카드와 합격 사례집
  let deck = "";
  if (c2.ui.deck) {
    const SL = [...C2D.SLOTS, C2D.SLOTS_PUB[2]], getTxt = (g) => Object.entries(g || {}).map(([k, v]) => (k === "career" || k === "pub" ? C2D.GET_N[k] : `${C2D.GET_N[k] || k} ${v}`)).join(" · ");
    const bySlot = SL.map((sl) => { const L = C2D.CARDS.filter((cd) => cd.slot === sl.id); return `<div class="sl"><b>${esc(sl.id === "ncs" ? "NCS 필기 계획(공기업)" : sl.n)}</b><div style="margin-top:4px">${L.map((cd) => (c2.cards[cd.id] ? `<div class="tiny"><b>${esc(cd.n)}</b>${c2Lv(c2, cd.id) > 1 ? ` <span class="gold">★${c2Lv(c2, cd.id)}</span>` : ""} <span class="muted">${esc(cd.d)}</span></div>` : `<div class="tiny muted">잠김 · ${esc(cd.n)} · ${esc(getTxt(cd.get))}</div>`)).join("")}</div></div>`; }).join("");
    const notesH = Object.entries(c2.notes).filter(([, n]) => n.win).map(([k, n]) => { const [a, j] = k.split(":"), nm = a === "org" ? C2D.ORGS[j]?.n : a === "mini" ? (C2D.COS[j]?.n || "") + " 면접" : `${C2D.COS[a]?.n || a} ${C2D.JOBS[j]?.n || ""}`; return `<div class="tiny"><b>${esc(nm || k)}</b> 합격 ${n.win}/${n.n} <span class="muted">${esc((n.cards || []).map((id) => C2CARD[id]?.n).filter(Boolean).join(" · "))}</span></div>`; }).join("");
    deck = `<div class="card"><h3>방법론 카드 <small>사는 것이 아니라 쌓는 것</small></h3><div class="tiny muted">합격·불합격 사례, 강의, 블로그 글, 첨삭 템플릿, 새 전형 연구로 얻어요. 합격시킨 전략에 쓴 카드는 단단해져요(★2는 3번, ★3은 10번).</div><div class="c2s" style="margin-top:6px">${bySlot}</div>
      <div class="sec" style="margin-top:10px">합격 사례집 <span class="tiny muted">· 같은 조합이 다시 오면 카드가 더 잘 먹히고, 같은 회사 유형이면 설득 근거가 돼요</span></div>${notesH || `<div class="tiny muted">아직 없어요. 전략 고객을 한 명 붙이면 그 조합이 한 장 남아요.</div>`}</div>`;
  }
  if (D.CSDESK_ON && P) return { css, edit, shop, deck, n: c2.cases.length, wait: waitN, cap: capLine, cases: c2.cases.map(caseBtn).join(""), due: c2.cases.filter((q) => !q.up).length, dueAp: c2UpAp(S), pre: c2.cases.filter((q) => !q.set && q.pre === 2).length, pt: ptHtml(S, esc), log: lastLog, gate: gateTxt, full: c2FullLine(S, esc), lect: c2LectHtml(S, esc, wonF), ease: c2EaseLine(S, wonF), chan: c2ChanHtml(S, esc, W), shopOn: !!c2.ui.shop, deckOn: !!c2.ui.deck, cards: Object.keys(c2.cards).length, cardsAll: C2D.CARDS.length, notes: c2NoteN(c2), any: anyOpen };
  return css + head + edit + shop + deck;
}
// 새 구조의 포지션 고르기(ui.js pgCS 의 포지션 칸을 갈아 끼운다)
export function c2NicheCards(S, esc) {
  const cs = S.cs, row = (k, sub) => { const n = D.NICHES[k], on = cs.niches.includes(k), why = on ? "" : c2NicheWhy(S, k); return `<button class="${on ? "on" : ""}" data-niche="${k}"><b>${esc(c2NicheN(k))}</b><span class="tiny muted">${esc(sub)}</span><span class="tiny muted">${why ? esc(why) : `조건 커리어 ${n.req.career}${n.req.years ? ` · 경력 ${n.req.years}년` : ""}`}</span></button>`; };
  return `<div class="pick">${row("newgrad", "저가 ~ 보통 · 가볍게 · 핵심 능력 글쓰기")}${row("interview", "저가 ~ 프리미엄 · 핵심 능력 말빨")}${row("public", "종합만 · NCS 필기와 기관별 유형")}${row("career", "종합만 · 값이 가장 비싸요")}</div><div class="tiny muted" style="margin-top:4px">종합컨설팅은 포지션이 아니에요. 자기소개서·면접 합격 실적이 쌓이면 저절로 열려요.</div>`;
}
// 봇·점검용 요약
export function c2Info(s) { const c2 = s.cs?.c2; if (!c2) return null; return { open: Object.keys(c2.open), cases: c2.cases.length, cards: Object.keys(c2.cards).length, notes: c2NoteN(c2), sp: c2.spAll || 0, st: c2.st, rep: +c2Rep(s).toFixed(2) }; }
// 봇 정책(sim/balance_bot.mjs 가 달마다 한 번 부른다). 환경변수: CS2PATH=cheap(싼 상품만) · CS2ADD=public,career,interview(포지션 넓히기) · CS2TOP=0~4(최고가 칸 고정) · CS2ERR(전략을 틀릴 확률) · CS2OFF=std,prem(그 등급은 안 받음)
export const c2TopOpen = (s) => D.CS2_ON && !!s.cs?.c2 && C2D.STRAT.some((f) => s.cs.c2.open[f + ":top"] !== undefined);
export function c2Bot(s, rnd) {
  if (!D.CS2_ON || !s.cs.open) return; const c2 = c2of(s), env = (typeof process !== "undefined" && process.env) || {};
  if (env.CS2PATH === "cheap") { c2.off = 1; if (s.cs.price !== "low") s.cs.price = "low"; if (s.cs.agency) setAgency(s, null); return; } // 싼 상품만: 저가로, 대행 없이
  if (env.CS2PATH === "mini") { if (!s.cs.niches.includes("interview")) setNiche(s, "interview"); for (const f of C2D.STRAT) for (const t of c2Tiers(f)) c2.sell[c2Key(f, t)] = 0; if (s.cs.niches.includes("interview") && s.cs.price !== "high") setPrice(s, "high"); } // 자소서 + 면접 프리미엄(간이 전략)까지만
  for (const k of (env.CS2ADD || "").split(",").filter(Boolean)) if (!s.cs.niches.includes(k)) setNiche(s, k);
  for (const t of (env.CS2OFF || "").split(",").filter(Boolean)) for (const f of C2D.STRAT) c2.sell[c2Key(f, t)] = 0;
  if (c2LectOn() && c2.lect?.length) { const pi = SYN.pi(s), thr = (BIG.isFull(s) ? 60 : s.cs.lv >= 3 ? 30 : 15) * pi; // 강의 제안(보통 수준): 행동력 하나에 이만큼은 돼야 간다. 나머지는 거절
    for (let i = c2.lect.length - 1; i >= 0; i--) { const o = c2.lect[i]; if (o.fee / o.ap >= thr) { if ((s.ap || 0) >= o.ap + 1) c2LectDo(s, i, true); } /* 행동력이 하나는 남을 때만 간다(초반에 남김없이 가면 컨설팅 일이 밀려 첫 5년이 더 나빠졌다) */ else c2LectDo(s, i, false); } }
  if (D.CS_LECT2_ON && env.CSGO !== "0" && !lectGoWhy(s) && lectGoP(s) >= 0.45 && (s.ap || 0) >= 3) lectGo(s); // 12-16 직접 강의: 될 만하고 행동력이 남을 때
  if (env.CSMODE === "full" && env.CSCHAN !== "0" && c2TopOpen(s)) { // 본업 길(보통 수준): 최고가가 열리면 새 채널을 하나씩 뚫고, 식으면 돌본다. CSCHAN=0 이면 채널을 안 넓힌다
    const ch = c2Ch(s), ids = ["chat", "thready", "linkon", "tube", "hunter", "univ", "news", "book"];
    for (const id of ids) if (ch[id] && s.t >= ch[id].on && ch[id].heat < 0.6) c2ChanDo(s, "chtend", id);
    if (!ids.some((id) => ch[id] && s.t < ch[id].on)) { const id = ids.find((k) => !ch[k] && c2ChSee(s, k) && !(C2D.CHANNELS[k].need && !s.cs.niches.includes(C2D.CHANNELS[k].need))); if (id && s.cash > C2D.CHANNELS[id].cost * SYN.pi(s) * 4) c2ChanDo(s, "chopen", id); }
  }
  if (env.CSPRICE === "best") { // 잘 맞추는 직접: 달마다 시세·시즌·실력 웃돈을 다 읽고, 자리가 도는 만큼만 받으면서 가장 많이 남는 칸을 고른다
    c2.pMan = 1; const fullB = BIG.isFull(s), fsN = (tr) => Math.max(1, C2D.STRAT.filter((f) => c2Sell(s, f, tr)).length);
    const pick = (f, tr) => { const thr = c2Cap(s, tr) / (fullB ? B2.dur.full : 4.5) / fsN(tr); let bi = 0, bv = -1; for (let i = 0; i < 5; i++) { const v = c2StepP(f, tr, i) * Math.min(thr, c2Rate(s, f, tr, { idx: i })); if (v > bv + 1e-9) { bv = v; bi = i; } } return bi; };
    for (const f of C2D.STRAT) for (const tr of c2Tiers(f)) if (c2Sell(s, f, tr)) c2.topP[c2PKey(f, tr)] = pick(f, tr);
    let bi = 2, bv = -1; for (let i = 0; i < 5; i++) { const v = B2.pstep[i] * c2Dem(s, "essay", "light", i).d; if (v > bv + 1e-9) { bv = v; bi = i; } } c2.topP.light = bi;
  }
  if (env.CSPRICE === "manual" && (s.cal === 1 || c2.botP !== BIG.isFull(s))) { // 직접 정하는 길(보통 수준): 해마다(그리고 본업이 된 달에) 평소 시세에 실력만큼 얹은 값에 가장 가까운 아래 칸으로. 기본은 오토라 아무것도 안 한다
    c2.botP = BIG.isFull(s); c2.pMan = 1; const near = (f, tr) => { const tgt = c2StepP(f, tr, 2) * c2Shift(s) * 1.02; let bi = 0; for (let i = 0; i < 5; i++) if (c2StepP(f, tr, i) <= tgt) bi = i; return bi; };
    c2.topP.light = near("essay", "light"); for (const f of C2D.STRAT) for (const tr of c2Tiers(f)) c2.topP[c2PKey(f, tr)] = tr === "top" && env.CS2TOP !== undefined ? +env.CS2TOP : near(f, tr);
  }
  for (const c of [...c2.cases]) if (!c.set) c2BotPlan(s, c, rnd, +(env.CS2ERR ?? 0.15));
}

// ───────── 11-28 첨삭 책상(스위치 CSDESK_ON, 기본 끔) ─────────
// 대표 "운으로 모이는 것 같다 · 클릭만 하면 첨삭이 된다 · 몇 명인지 돈이 얼마인지 제각각". 그래서:
//   1) 첨삭 버튼(cs_work)은 책상을 편다. 칸 수가 먼저 보이고, 고객마다 서류 한 줄을 보고 처방을 하나 고른다(적중 +hit · 빗나감 +miss, 기본값은 down 만큼 내림)
//   2) 같은 증상을 need 번 맞히면 손에 익어 자동 처방. 전형이 바뀌면 몇 개가 풀린다
//   3) 문의 수는 주사위(포아송) 대신 게이지(소수 누적). 누가 오는지만 주사위
//   4) 글·카드뉴스·영상의 '터짐'은 확률 대신 조건(기대값은 같게: 그동안 올린 편 수 × 예전 확률 × 예전 보너스)
//   5) 합격 발표에 이유 한 줄, 합격 노트, 소개가 누구에게서 왔는지 · 6) 내 가격표
// 상태는 s.cs.dk 하나(없으면 만들어 쓴다). 전략 고객(c2)은 건드리지 않는다(상담이 쓰는 칸만 같이 보여 준다).
export const DESK_BAL = { hit: 0.15, miss: 0.05, down: 0.12, base: 3, fullX: 10 / 3, writeAt: 160, botHit: 0.7, deep: { p: 0.05, rev: 0.5 }, // deep: 12-21 손에 익은 처방 손님 '깊게 고치기'(칸 하나 더 · 합격 +5%p · 붙으면 후기 +0.5)
  soft: { blog: [0.03, 15, 60], insta: [0.04, 500, 40], yt: [0.05, 3000, 30] }, blogNeed: 3, instaNeed: 4, ytNeed: 5, notes: 12 };
if (typeof process !== "undefined" && process.env?.DESKB) { const o = JSON.parse(process.env.DESKB); for (const k of Object.keys(o)) DESK_BAL[k] = o[k]; } // 봇 시험용 값 덮어쓰기
const DK_LINE = Object.fromEntries(DKD.LINES.map((l) => [l.id, l]));
const DK_VIA = { 크멍: "크멍에서 결제", 블로그: "블로그 글 보고 옴", 인별: "인별 카드뉴스 보고 옴", 너튜브: "너튜브 영상 보고 옴", 오픈채팅: "오픈채팅방에서 옴", 광고: "광고 보고 옴", 소개: "합격자 소개", 헤드헌터: "헤드헌터 소개", 숨꼬: "숨꼬 견적", 대학가: "스터디 골목 전단", 특강: "특강 듣고 신청", 중고신입: "지난 고객이 다시 옴", 문의: "검색하다 문의" };
export function dkOf(s) { const cs = s.cs; if (!cs.dk) cs.dk = { m: {}, g: {}, bu: {}, pn: [], st: { hit: 0, miss: 0, auto: 0 } }; return cs.dk; }
const dkAiOn = (s) => !!s.era?.ai || s.t / 12 >= aiFrom(s) - 3; // AI 로 쓴 서류가 돌기 시작하면 'AI 문체' 증상이 나온다
const dkAuto = (s, sym) => (dkOf(s).m[sym] || 0) >= DKD.DESK.need;
const dkKind = (q) => (q.prod === "coach" || q.niche === "interview" ? "interview" : "essay");
// 고객에게 증상(예문 한 줄)을 붙인다. 주사위를 쓰지 않고 고객 번호로 고른다(예전 저장의 줄 선 고객도 책상에 나올 때 붙는다)
function dkLine(s, q) {
  if (q.fam && RPG.CS_RPG_ON) return rpgLine(s, q); // 12-14 직무 RPG: 직군 꼬리표가 붙은 고객은 그 직군 예문(보강 30줄 포함)에서
  if (q.sy && DK_LINE[q.sy]) return DK_LINE[q.sy];
  const kind = dkKind(q), ai = dkAiOn(s), all = DKD.LINES.filter((l) => DKD.SYMPTOMS[l.sym].kind === kind && (ai || l.sym !== "ai"));
  // 12-06 대표 "취업 컨설팅인데 연차 높은 사람이 고객으로": 경력 이직 상품은 '○년 차 이직자' 줄만, 신입·공기업·면접 상품은 취준생·신입 줄만(면접 줄은 고객 칸이 없어 '이직' 글자로 가른다)
  const car = (l) => (kind === "essay" ? l.niche === "career" : /이직/.test(l.who)), pub = (l) => /공기업|공단|공공/.test(l.who), side = all.filter((l) => car(l) === (q.niche === "career"));
  const same = side.filter((l) => (kind === "essay" ? q.niche === "interview" || l.niche === q.niche : q.niche === "public" ? pub(l) : q.niche === "newgrad" ? !pub(l) : true)), pool = same.length >= 6 ? same : side.length ? side : all;
  const h = Math.abs(Math.imul((q.id || 1) * 31 + String(s.seed || "").length * 7 + 11, 2654435761)) >>> 0;
  const l = pool[h % pool.length]; q.sy = l.id; return l;
}
export const dkLineOf = (s, q) => dkLine(s, q); // 12-06 시험용(sim/qa/t_client.mjs): 줄 선 고객에게 붙는 증상 줄
const dkWho = (s, q) => (q.who && CHAR[q.who] ? `${CHAR[q.who].name}님` : MT.ON && q.nm ? `${q.nm} · ${dkLine(s, q).who}` : dkLine(s, q).who); /* 12-19 멘티 장부: 줄 선 손님에게도 이름 */
function dkOpts(s, q) { const l = dkLine(s, q), a = [l.sym, ...l.wrong], k = (q.id || 0) % 3; return [a[k], a[(k + 1) % 3], a[(k + 2) % 3]].map((x) => ({ k: x, n: DKD.SYMPTOMS[x].n })); }
// 합격 가능성: 지금 식(passProb)에서 down 만큼 내리고, 처방이 맞으면 +hit · 빗나가면 +miss. 처방 없이 끝난 고객(공동 코치 · 집중 첨삭)은 예전 그대로
const dkAdj = (q) => (!D.CSDESK_ON || q.rx === undefined ? 0 : (q.rx ? DESK_BAL.hit : DESK_BAL.miss) - DESK_BAL.down);
const dkP = (s, q, rx) => Math.max(0.05, passProb(s, q.prod) - coldPass(s, q.niche) + (rx === undefined ? -DESK_BAL.down : (rx ? DESK_BAL.hit : DESK_BAL.miss) - DESK_BAL.down));
// 오늘 볼 수 있는 칸: 3칸에서 시작해 템플릿 완성 · Lv4 · 글쓰기로 한 칸씩. 본업이면 하루를 다 쓴다. 소수는 다음 책상으로 넘긴다
export function deskSlots(s, boost = 1, peek = true) {
  const cs = s.cs, dk = dkOf(s), B = DESK_BAL, why = [`기본 ${B.base}칸`]; let b = B.base;
  if (Math.floor(cs.template) >= 3) { b++; why.push("템플릿 완성 +1"); } if (cs.lv >= 4) { b++; why.push("Lv4 +1"); } if ((s.st.write || 0) >= B.writeAt) { b++; why.push(`글쓰기 ${B.writeAt} +1`); }
  let x = b; if (BIG.isFull(s)) { x = Math.round(b * B.fullX); why.push("본업이라 하루 종일"); }
  const n = Math.max(1, Math.round(x * boost)); if (n > x) why.push(`집중 +${n - x}칸`); else if (n < x) why.push(`지쳐서 −${x - n}칸`); // 12-10 소수 넘기기를 없앴다: 같은 조건이면 늘 같은 칸
  if (!peek && dk.cf) delete dk.cf;
  return { n, why: why.join(" · ") };
}
function dkDefault(s, ses) { const cs = s.cs; let rem = ses.rem; const L = [...cs.queue].sort((a, b) => (b.wait || 0) - (a.wait || 0) || a.id - b.id); for (const q of L) { if (rem <= 0) break; ses.pick.push(q.id); rem -= Math.min(rem, q.left); } }
function deskOpen(s, r, boost) {
  const cs = s.cs, dk = dkOf(s); if (dk.ses) deskEnd(s, true);
  const sl = deskSlots(s, boost, false); const cap = sl.n, c2n = 0; // 12-10 전략 고객 상담은 따로(cs_c2up). 책상 칸은 대기 고객만
  const ses = (dk.ses = { n: sl.n, why: sl.why, c2n, c2u: sl.n - cap, rem: cap, pick: [], rec: [], sum: 0, t: s.t });
  dkDefault(s, ses);
  for (const id of [...ses.pick]) { const q = cs.queue.find((x) => x.id === id); if (q && (q.rx !== undefined || dkAuto(s, dkLine(s, q).sym))) dkRx(s, id, "auto"); } // 지난번에 보다 만 고객은 이어서 · 손에 익은 증상은 누르지 않아도 적중
  gainStat(s, D.NICHES[cs.niche].stat, 0.5 + mod(s, "workGrow", 0), "cs_work");
  s.mental = clamp(s.mental + mod(s, "csWorkMental", 0), 0, 100);
  const left = ses.pick.filter((id) => !ses.rec.some((x) => x.id === id)).length;
  return { desk: true, lines: [`오늘 ${sl.n}칸`, c2n ? `전략 고객 상담 ${ses.c2u}칸` : "", left ? `처방을 고를 고객 ${left}명` : ses.rec.length ? `손에 익은 처방으로 ${ses.rec.length}명 완료 +${won(ses.sum)}` : "볼 고객이 없어요"].filter(Boolean), msg: "책상에 서류를 펼쳤다." };
}
// 처방 하나: sym 이 정답이면 적중. "auto" 는 손에 익은 증상, null 은 대충 봄(빗나감)
function dkRx(s, id, sym) {
  const cs = s.cs, dk = dkOf(s), ses = dk.ses; if (!ses || ses.end) return { ok: false, msg: "" };
  const q = cs.queue.find((x) => x.id === id); if (!q || !ses.pick.includes(id) || ses.rec.some((x) => x.id === id)) return { ok: false, msg: "" };
  if (ses.rem <= 0) return { ok: false, msg: "오늘은 칸이 다 찼어요" };
  const l = dkLine(s, q), S0 = DKD.SYMPTOMS[l.sym], first = q.rx === undefined, auto = first ? sym === "auto" : !!q.ra, hit = first ? auto || sym === l.sym : !!q.rx;
  const p0 = dkP(s, q), who = dkWho(s, q);
  if (first) { q.rx = hit ? 1 : 0; if (auto) q.ra = 1; if (hit && !auto) dk.m[l.sym] = (dk.m[l.sym] || 0) + 1; dk.st[auto ? "auto" : hit ? "hit" : "miss"]++; }
  const p1 = dkP(s, q, q.rx), use = Math.min(ses.rem, q.left); q.left -= use; ses.rem -= use;
  let pay = 0, part = 0; if (q.left <= 0) { cs.queue = cs.queue.filter((x) => x !== q); pay = finishClient(s, R(s), q); const o = cs.outcomes[cs.outcomes.length - 1]; if (o) o.dq = q.id; /* 12-21 깊게 고치기가 찾는 표 */ } else part = 1;
  const pk = (a) => a[(id + s.t) % a.length], learned = hit && !auto && dkAuto(s, l.sym);
  ses.rec.push({ ad: q.via === "광고" ? 1 : 0, id, who, prod: D.CS_PRODUCTS[q.prod]?.n || "컨설팅", pay, use, part, hit: hit ? 1 : 0, auto: auto ? 1 : 0, sym: l.sym, pick: sym && !auto ? sym : null, p0: Math.round(p0 * 100), p1: Math.round(p1 * 100), line: hit ? pk(S0.hit) : pk(S0.miss), learned: learned ? 1 : 0, fix: l.fix, text: l.text, head: l.head });
  ses.sum = Math.round((ses.sum + pay) * 10) / 10;
  return { ok: true, msg: "" };
}
// 12-21 재미 손질: 손에 익어 자동으로 끝난 손님을 '깊게 고치기'. 칸을 하나 더 쓰고 합격 가능성 +5%p, 붙으면 후기 +0.5.
//   기본(아무것도 안 누름)이 '빨리 끝내기'로 예전 자동과 같은 결과다. 봇은 누르지 않는다. 남은 칸이 없으면 줄 선 고객을 하나 빼야 한다
function dkDeep(s, id) {
  const cs = s.cs, ses = dkOf(s).ses; if (!ses || ses.end) return { ok: false, msg: "" };
  const x = ses.rec.find((y) => y.id === id); if (!x || !x.auto || x.part || x.deep) return { ok: false, msg: "" };
  const used = ses.pick.filter((p) => !ses.rec.some((y) => y.id === p)).reduce((a, p) => a + (cs.queue.find((q) => q.id === p)?.left || 0), 0);
  if (ses.rem - used < 1) return { ok: false, msg: "남은 칸이 없어요. 줄 선 고객을 한 명 빼면 깊게 볼 수 있어요" };
  const K = DESK_BAL.deep, o = cs.outcomes.find((y) => y.dq === id);
  ses.rem -= 1; x.deep = 1; x.use = (x.use || 1) + 1; if (o) { o.p = Math.min(0.95, o.p + K.p); o.dp = 1; } x.p1 = Math.min(95, x.p1 + Math.round(K.p * 100));
  x.line = ["손에 익은 처방 뒤에 하나를 더 봤다. 고객이 처음으로 '아' 하고 소리를 냈다.", "빨간 줄 대신 질문을 세 개 적어 보냈다. 답장이 길게 왔다.", "같은 증상이어도 이 사람만의 이유가 있었다. 그 한 줄을 찾았다."][(id + s.t) % 3];
  dkOf(s).st.deep = (dkOf(s).st.deep || 0) + 1;
  return { ok: true, msg: "" };
}
function dkToggle(s, id) {
  const cs = s.cs, ses = dkOf(s).ses; if (!ses || ses.end) return { ok: false, msg: "" };
  if (ses.rec.some((x) => x.id === id)) return { ok: false, msg: "이미 본 고객이에요" };
  const i = ses.pick.indexOf(id); if (i >= 0) { ses.pick.splice(i, 1); return { ok: true, msg: "" }; }
  const q = cs.queue.find((x) => x.id === id); if (!q) return { ok: false, msg: "" };
  const used = ses.pick.filter((p) => !ses.rec.some((x) => x.id === p)).reduce((a, p) => a + (cs.queue.find((x) => x.id === p)?.left || 0), 0);
  if (used >= ses.rem) return { ok: false, msg: "남은 칸이 없어요. 다른 고객을 먼저 빼 주세요" };
  ses.pick.push(id); if (q.rx !== undefined || dkAuto(s, dkLine(s, q).sym)) dkRx(s, id, "auto");
  return { ok: true, msg: "" };
}
// 책상 끝내기: 고르지 않은 고객은 대충 본 것으로(빗나감) 끝낸다. close 면 영수증까지 치운다
function deskEnd(s, close) {
  const dk = dkOf(s), ses = dk.ses; if (!ses) return { ok: false, msg: "" };
  if (!ses.end) { for (const id of [...ses.pick]) if (!ses.rec.some((x) => x.id === id) && ses.rem > 0) dkRx(s, id, null); ses.end = 1; dkFocus(s, ses); }
  if (close) delete dk.ses;
  return { ok: true, msg: "" };
}
function deskDo(s, a) {
  const [op, id, sym] = a;
  if (op === "ad") return adDo(s, id, sym); // 11-30 광고 창: desk:ad:<self|ag|off>:<금액>
  if (op === "rx") return dkRx(s, +id, DKD.SYMPTOMS[sym] ? sym : null);
  if (op === "tg") return dkToggle(s, +id);
  if (op === "dp") return dkDeep(s, +id); // 12-21 깊게 고치기
  if (op === "end") return deskEnd(s, false);
  if (op === "close") return deskEnd(s, true);
  if (op === "seen") { const dk = dkOf(s); if (dk.nw) { delete dk.nw[id]; if (!Object.keys(dk.nw).length) delete dk.nw; } return { ok: true, msg: "" }; }
  if (op === "fx") { delete dkOf(s).fx; return { ok: true, msg: "" }; }
  if (op === "skip") { dkOf(s).sk = +id; return { ok: true, msg: "" }; }
  return { ok: false, msg: "" };
}
// 봇: 손에 익지 않은 증상은 botHit 확률로 맞힌다
export function deskBot(s, rnd) { const dk = s.cs?.dk, ses = dk?.ses; if (!ses) return; for (const id of [...ses.pick]) { if (ses.rec.some((x) => x.id === id)) continue; const q = s.cs.queue.find((x) => x.id === id); if (!q) continue; const l = dkLine(s, q); dkRx(s, id, rnd() < DESK_BAL.botHit ? l.sym : l.wrong[0]); } deskEnd(s, true); }
// 화면용: 지금 펴 놓은 책상
export function deskView(s) {
  const cs = s.cs, dk = dkOf(s), ses = dk.ses; if (!ses) return null;
  const card = (q) => { const l = dkLine(s, q); return { ...(q.sub && RPG.CS_RPG_ON ? { sub: q.sub, famN: RPG.FAM[q.fam]?.n } : {}), id: q.id, who: dkWho(s, q), prod: D.CS_PRODUCTS[q.prod]?.n || "컨설팅", price: q.price, units: q.left, wait: q.wait || 0, via: q.ref ? `${q.ref} 합격자가 후배를 소개` : DK_VIA[q.via || q.src] || DK_VIA.문의, kind: dkKind(q), head: l.head, text: l.text, opts: dkOpts(s, q), p0: Math.round(dkP(s, q) * 100), prog: q.rx !== undefined ? 1 : 0 }; };
  const done = new Set(ses.rec.map((x) => x.id)), todo = ses.pick.filter((id) => !done.has(id)).map((id) => cs.queue.find((x) => x.id === id)).filter(Boolean);
  const rec = ses.rec.map((x) => ({ ...x, symN: DKD.SYMPTOMS[x.sym].n, pickN: x.pick ? DKD.SYMPTOMS[x.pick].n : "", why: DKD.SYMPTOMS[x.sym].why, canDeep: x.auto && !x.part && !x.deep && !ses.end ? 1 : 0 })); // canDeep: 12-21
  return { n: ses.n, why: ses.why, c2n: ses.c2n, c2u: ses.c2u, rem: ses.rem, end: ses.end ? 1 : 0, fz: ses.fz || 0, wait: cs.queue.length, est: Math.round(todo.reduce((a, q) => a + q.price, 0) * 10) / 10, sum: ses.sum, todo: todo.map(card), rest: cs.queue.filter((q) => !ses.pick.includes(q.id)).map(card), rec, order: ses.pick.slice() };
}
// 문의 게이지: 기대값을 쌓아 두고 정수만큼만 온다(0.6명은 다음으로 넘어간다)
function dkGauge(s, key, x, min = 0) { const dk = dkOf(s), y = (dk.g[key] || 0) + Math.max(0, x), n = Math.max(min, Math.floor(y + 1e-9)); dk.g[key] = Math.round((y - n) * 1000) / 1000; if (key === "lead") dk.gl = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, n, c: dk.g[key] }; return n; }
// 새 고객이 어느 채널에서 왔는지(누가 오는지는 주사위 그대로): 이번 달 채널별 문의 몫으로 고른다. 소개면 최근 합격자 이름표를 붙인다
function dkVia(s, r, q, src) {
  const cs = s.cs, dk = dkOf(s); let via = src;
  if (src === "문의") { const w = Object.entries(cs.src || {}).filter(([k, v]) => k !== "크멍" && v > 0); if (w.length) via = r.weighted(w); }
  q.via = via; if (via === "소개" && dk.pn.length) q.ref = dk.pn[dk.pn.length - 1 - ((q.id || 0) % Math.min(3, dk.pn.length))].w;
  dkLine(s, q);
}
// '터짐'을 조건으로: 블로그는 공채 시즌 전(1~2월 · 7~8월)에 시즌 글 3편, 카드뉴스는 넉 달 연속 연재, 영상은 시리즈 5편
// 보너스 = 그동안 올린 편 수(상한 있음) × 예전 확률 × 예전 보너스 → 기대값이 예전과 같다
function dkBurst(s, key) {
  const dk = dkOf(s), B = DESK_BAL, bu = (dk.bu[key] = dk.bu[key] || { n: 0, c: 0 }), [p, amt, cap] = B.soft[key], vm = mod(s, "viralMult", 1); bu.n++;
  let go = false;
  if (key === "blog") { const w = [1, 2].includes(s.cal) ? s.year + "a" : [7, 8].includes(s.cal) ? s.year + "b" : ""; if (w) { if (bu.w !== w) { bu.w = w; bu.c = 0; bu.d = 0; } bu.c++; if (bu.c >= B.blogNeed && !bu.d) { bu.d = 1; go = true; } } }
  else if (key === "insta") { if (bu.t !== s.t) { bu.c = bu.t === s.t - 1 ? bu.c + 1 : 1; bu.t = s.t; } if (bu.c >= B.instaNeed) { bu.c = 0; go = true; } }
  else { bu.c++; if (bu.c >= B.ytNeed) { bu.c = 0; go = true; } }
  if (!go) return 0;
  const v = Math.min(bu.n, cap) * p * amt * vm; bu.n = 0; return key === "blog" ? Math.round(v * 10) / 10 : Math.round(v);
}
export function deskBurstInfo(s) {
  const dk = dkOf(s), B = DESK_BAL, bu = dk.bu, inWin = [1, 2, 7, 8].includes(s.cal), w = [1, 2].includes(s.cal) ? s.year + "a" : s.year + "b", bc = inWin && bu.blog?.w === w ? bu.blog.c : 0, bd = inWin && bu.blog?.w === w && bu.blog.d;
  return { blog: bd ? "시즌 글 3편 완성 · 상위 노출 받음" : inWin ? `공채 시즌 글 ${bc}/${B.blogNeed}편 → 검색 상위 노출` : "1~2월 · 7~8월에 시즌 글 3편을 쓰면 검색 상위 노출",
    insta: `연재 ${bu.insta && (bu.insta.t === s.t || bu.insta.t === s.t - 1) ? bu.insta.c : 0}/${B.instaNeed}달 연속 → 릴스 터짐(한 달 거르면 처음부터)`, yt: `시리즈 ${bu.yt?.c || 0}/${B.ytNeed}편 → 알고리즘 탐` };
}
// 합격 발표 이유 한 줄: 처방한 고객마다 무엇을 짚었고 어떻게 됐는지
function dkOut(s, o, ok, RS) {
  const d = o.dk; if (!d) { RS.etc++; return; }
  const S0 = DKD.SYMPTOMS[d.sy], res = o.prod === "coach" ? "면접 합격" : o.prod === "edit" ? "서류 합격" : "합격";
  const text = ok ? (d.rx ? `${d.w}: ${S0.n} 처방 적중 → ${res}` : `${d.w}: 처방은 빗나갔지만 ${res}`) : d.rx ? `${d.w}: ${S0.n} 처방은 맞았지만 불합격` : `${d.w}: '${S0.n}'를 못 짚어 줌 → 불합격`;
  RS.L.push({ text, pri: ok === !!d.rx ? 0 : 1 });
  if (ok) { const dk = dkOf(s); dk.pn.push({ t: s.t, w: d.w, sy: d.sy, rx: d.rx, prod: o.prod }); if (dk.pn.length > DESK_BAL.notes) dk.pn.shift(); }
}
function dkOutNotes(s, RS, notes) { const L = RS.L.sort((a, b) => a.pri - b.pri), show = L.slice(0, 3), more = L.length - show.length + RS.etc; if (!show.length) return; notes.push(`컨설팅 합격 발표 · ${show.map((x) => x.text).join(" / ")}${more > 0 ? ` 외 ${more}명` : ""}`); }
// 전형이 바뀌면 손에 익었던 처방 몇 개가 풀린다 · AI 서류가 돌기 시작하면 새 증상이 열린다
function dkShake(s, notes) { const dk = dkOf(s), K = DKD.DESK, L = Object.keys(DKD.SYMPTOMS).filter((k) => (dk.m[k] || 0) >= K.need); if (!L.length) return; const n0 = s.cs.form?.n || 0, out = []; for (let i = 0; i < K.shake && L.length; i++) { const k = L.splice((n0 + i * 3) % L.length, 1)[0]; dk.m[k] = K.back; out.push(DKD.SYMPTOMS[k].n); } notes.push(`컨설팅: 전형이 바뀌어 손에 익었던 처방이 풀렸어요(${out.join(" · ")}). ${K.need - K.back}번 더 맞히면 다시 자동이에요`); }
function dkMonth(s, notes, scenes) {
  dkStageTick(s, notes, scenes);
  const cs = s.cs, dk = dkOf(s); if (dk.ses) deskEnd(s, true);
  if (cs.open && !dk.ai && dkAiOn(s)) { dk.ai = 1; notes.push("컨설팅: AI로 쓴 자기소개서가 늘었어요. 책상에 새 증상 'AI 문체 걷어 내기'가 나와요"); }
  // 내 가격표: 레벨이나 가격대가 바뀌어 값이 달라지면 알려 준다
  if (cs.open) { const T = deskPrices(s), key = cs.lv + ":" + LP(s), old = dk.pt; if (old && old.key !== key) { const ch = T.filter((x) => x.light && old.v[x.n] !== undefined && Math.round(old.v[x.n]) !== Math.round(x.v)).map((x) => `${x.n} ${won(old.v[x.n])} → ${won(x.v)}`); if (ch.length) notes.push(`컨설팅 가격표가 바뀌었어요: ${ch.slice(0, 3).join(" · ")}`); } dk.pt = { key, v: Object.fromEntries(T.map((x) => [x.n, x.v])) }; }
}
// 내 가격표: 지금 내 값을 최종 금액으로(가벼운 상품은 분야별, 전략 상품은 팔고 있는 것만)
export function deskPrices(s) {
  const cs = s.cs, T = [];
  for (const k of cs.niches || []) { if (D.CS2_ON && k === "career") continue; if (k !== "interview") T.push({ n: `${D.NICHES[k].n.replace(" 자소서", "")} 자소서 첨삭`, v: priceOf(s, "edit", k), light: 1 }); }
  { const k = (cs.niches || []).includes("interview") ? "interview" : cs.niche; if (k && !(D.CS2_ON && k === "career")) T.push({ n: "면접 코칭", v: priceOf(s, "coach", k), light: 1 }); }
  if (D.CS2_ON && cs.c2) for (const key of Object.keys(cs.c2.open)) { const [f, tier] = key.split(":"); if (c2Sell(s, f, tier)) T.push({ n: `${C2D.FIELDS[f]?.n || f} ${C2D.TIER_N[tier] || tier}`, v: c2Fee(s, f, tier) }); }
  return T;
}
// 보드용: 손에 익은 처방 줄 · 이번 달 문의 게이지 · 합격 노트
// 12-11 카드에 보이는 칸 수도 이번 달 버프(카페 · 코워킹 · 단골 · 인기)를 넣어 센다. core.js 행동 boost 와 같은 식(미니게임 결과는 하기 전이라 뺌)
const deskBoost = (s) => 1 + (s.buff?.cafe ? 0.3 : 0) + (s.buff?.cowork ? 0.5 : 0) + (s.buff?.regN > 0 ? s.buff.reg || 0 : 0) + (s.buff?.pop || 0);
export function deskInfo(s) {
  const cs = s.cs, dk = dkOf(s), K = DKD.DESK, ai = dkAiOn(s);
  const ms = Object.entries(DKD.SYMPTOMS).filter(([k]) => ai || k !== "ai").map(([k, v]) => ({ k, n: v.n, kind: v.kind, c: Math.min(K.need, dk.m[k] || 0), need: K.need, auto: (dk.m[k] || 0) >= K.need }));
  const src = Object.entries(cs.src || {}).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v }));
  return { open: !!dk.ses, ms, src, leads: cs.leads || 0, conv: cs.conv || 0, gl: dk.gl || null, st: dk.st, notes: dk.pn.slice(-6).reverse().map((x) => ({ t: x.t, w: x.w, sym: DKD.SYMPTOMS[x.sy]?.n || "", rx: x.rx, prod: D.CS_PRODUCTS[x.prod]?.n || "" })), slots: deskSlots(s, deskBoost(s), true) };
}
// 시험 훅(주소 -desktest, 스위치가 켜졌을 때만): 대기 고객 여섯 · 손에 익은 증상 둘 · 이번 달 발표될 결과 넷을 만들어 책상과 합격 발표를 바로 볼 수 있게 한다
export function deskTest(s) { if (!D.CSDESK_ON || !s.cs?.open) return; const cs = s.cs, dk = dkOf(s), r = R(s); let k = 0; while (cs.queue.length < 6 && k++ < 40) addClient(s, r, ["문의", "숨꼬", "특강", "문의"][k % 4]); for (const q of cs.queue) q.wait = q.id % 2; const syms = [...new Set(cs.queue.map((q) => dkLine(s, q).sym))]; if (syms[0]) dk.m[syms[0]] = DKD.DESK.need; if (syms[1]) dk.m[syms[1]] = DKD.DESK.need - 1; const L = DKD.LINES.filter((l) => l.niche !== "interview"); [[1, 1.1], [0, -1], [1, 1.1], [0, 1.1]].forEach(([rx, p], i) => { const l = L[(s.t * 7 + i * 11) % L.length]; cs.outcomes.push({ dk: { w: l.who, sy: l.sym, rx }, t: s.t, p, who: null, price: 7, prod: "edit", g: 0, cold: 0, nf: 0 }); }); if (cs.src) cs.src["소개"] = Math.max(cs.src["소개"] || 0, 0.8); }
// ───────── 11-29 컨설팅 보드 재정비(CSDESK_ON): 네 단계 ─────────
// 1 첨삭 선배(개업) → 2 이름 알리기(후기 10 · 고객 20 = Lv2) → 3 종합 컨설턴트(종합 표준이 열림) → 4 브랜드(프리미엄이 열림 또는 Lv4)
// 지난 달 수가 아니라 지금 상태로 판정하고, 한번 오른 단계는 내려가지 않는다(dk.sg). dk.sn: 해금 장면을 본 단계 · dk.s2t: 2단계가 된 달 · dk.nw: '새로' 표시가 남은 칸 · dk.fx: 보드 해금 효과를 아직 안 보여 줌 · dk.sk: 진단을 건너뛴 전략 고객
DK_VIA["지인 소개"] = "지인이 소개해 줌";
Object.assign(DESK_BAL, { s1: 6, s1Fade: 6, s3Pass: 5, focus: 1, agGrace: 6, s2Wait: 3 }, D.SIDECOST_ON ? { s2Wait: 12, s3Pass: 10 } : {} /* 12-16 대표 "전체 컨설팅 진입시점을 좀 늦춰줘": 종합은 이름 알리기 1년 뒤 · 합격 10명부터 */, (typeof process !== "undefined" && process.env?.DESKB2 ? JSON.parse(process.env.DESKB2) : {}));
export function deskStage(s) {
  const cs = s.cs; if (!D.CSDESK_ON || !cs?.open) return 0; const dk = dkOf(s), ks = Object.keys(cs.c2?.open || {});
  let g = 1;
  if (cs.lv >= 2 || (cs.reviews >= 10 && cs.clients >= 20)) g = 2;
  if (ks.length || cs.c2?.cases?.length) g = Math.max(g, 3);
  if (cs.lv >= 4 || ks.some((k) => /:(prem|top)$/.test(k))) g = 4;
  if (dk.sg === undefined) { // 처음 재는 판(새 개업 · 예전 저장): 지금 상태가 곧 단계. 이미 홍보를 하던 저장은 2단계로 본다. 해금 장면은 몰아서 띄우지 않는다
    const ch = cs.ch; if (g === 1 && (ch.insta.f > 0 || ch.kakao.m > 0 || ch.youtube.videos > 0 || ch.blog.posts >= 5 || cs.clients >= 5)) g = 2;
    dk.sg = g; dk.sn = g; if (g >= 2) dk.s2t = s.t - 99; if (g >= 4) dk.s4t = s.t - 99;
  } else if (g > dk.sg) { if (dk.sg < 2) dk.s2t = s.t; if (g >= 4) dk.s4t = s.t; dk.sg = g; }
  return dk.sg;
}
function dkLockWhy(s, id) {
  const need = D.CSDESK_LOCK[id]; if (!need) return null; const cs = s.cs;
  if (need === 9) return "집중 첨삭은 첨삭 책상에서 해요(처방을 잘 맞히면 같은 효과가 붙어요)";
  if (!cs.open) return id === "cs_kmong" || id === "cs_blog" ? null : cs.niche ? "개업하고 단계가 오르면 열려요" : null; // 개업 준비에는 입점 · 첫 글만
  return deskStage(s) < need ? `${need}단계 「${D.CSDESK_STAGE[need]}」부터 열려요` : null;
}
export const deskLocked = (s, id) => !!(D.CSDESK_ON && dkLockWhy(s, id));
// 지인 소개 문의: 1단계에는 그대로, 2단계가 되면 s1Fade 달에 걸쳐 0 으로(값을 올리면 소개만으로는 모자라진다)
function dkFriend(s) { const cs = s.cs; if (!cs.open) return 0; const g = deskStage(s), dk = dkOf(s), B = DESK_BAL; return g >= 2 ? B.s1 * clamp(1 - (s.t - (dk.s2t ?? -99)) / B.s1Fade, 0, 1) : B.s1; }
// 집중 첨삭을 책상으로 합침: 반기에 한 번, 직접 고른 처방이 둘 이상인 책상에서 (적중 − 빗나감)만큼(최대 3) 여섯 달 효과
function dkFocus(s, ses) { const cs = s.cs; if (!DESK_BAL.focus || cs.focusH === focusHalf(s)) return; const man = ses.rec.filter((x) => !x.auto); if (man.length < 2) return; const sc = clamp(man.filter((x) => x.hit).length - man.filter((x) => !x.hit).length, 0, 3); if (sc <= 0) return; cs.focus = sc; cs.focusT = s.t; cs.focusH = focusHalf(s); ses.fz = sc; }
const DK_UNLOCK = {
  2: { t: "후기 10개, 고객 20명. 이름이 조금 알려졌다.", L: [["고객 모으기", "크멍·블로그·숨꼬로 직접 모아요", "gather"], ["보통 가격", "값을 올려 받을 수 있어요", "prod"], ["첨삭 템플릿", "다 만들면 책상이 한 칸 늘어요", "desk"]] },
  3: { t: "종합컨설팅이 열렸다. 이제 사람마다 합격 전략을 짠다.", L: [["전략 고객", "사람마다 진단하고 카드를 골라요", "strat"], ["새 채널 셋", "인별 · 오픈채팅 · 너튜브가 열려요", "gather"], ["합격 장부", "합격 기록과 방법론 카드", "book"], ["광고", "방식과 금액을 골라 문의를 사요", "ad"]] },
  4: { t: "프리미엄이 열렸다. 이름이 값이 되는 단계다.", L: [["들어온 제안", "강의 제안이 건별로 와요", "offer"], ["판 키우기", "VOD · 스터디 · 채널 넓히기", "grow"], ["마케팅 대행", "「고객 모으기」 칸에서 대행사를 골라요", "gather"], ["본업으로 가려면", "조건을 채우면 길이 열려요", "full"]] }, // 12-05 전체 점검 ②-10: 마케팅 대행은 '판 키우기'가 아니라 '고객 모으기' 접힘에 있다(cs_desk_ui.js)
};
function dkStageTick(s, notes, scenes) {
  const cs = s.cs; if (!cs.open) return; let g = deskStage(s); const dk = dkOf(s);
  if ((dk.sn || 1) >= g) return; const now = g; g = (dk.sn || 1) + 1; dk.sn = g; const U = DK_UNLOCK[g]; if (!U) return; /* 한 달에 두 단계를 건너뛰면 다음 달에 이어서 */
  const t0 = g === 4 && !Object.keys(cs.c2?.open || {}).some((k) => /:(prem|top)$/.test(k)) ? "컨설팅 Lv4가 됐다. 이름이 값이 되는 단계다." : U.t;
  dk.nw = { ...(dk.nw || {}), ...Object.fromEntries(U.L.map((x) => [x[2], 1])) }; dk.fx = g;
  notes.push(`컨설팅 ${g}단계 「${D.CSDESK_STAGE[g]}」 해금: ${U.L.map((x) => x[0]).join(" · ")}`); log(s, `컨설팅 ${g}단계 「${D.CSDESK_STAGE[g]}」에 올랐다.`, "work");
  if (g === 3 && D.CS2_ON) { const n = C2D.CARDS.filter((cd) => !cd.get?.start && cs.c2?.cards?.[cd.id]).length; if (n) notes.push(`컨설팅: 지금까지 모은 방법론 카드 ${n}장을 「합격 장부」에서 볼 수 있어요`); } // 12-05 전체 점검 ①-3: 1~2단계에 얻은 카드를 장부가 열리는 달에 한 번 알린다(새 저장 항목 없음: 해금 장면을 본 단계 dk.sn 이 3이 되는 달)
  if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title: `${g}단계 · ${D.CSDESK_STAGE[g]} 해금`, text: t0 + "\n\n" + U.L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "consult", onChoose: "cs_ev", ev: "ch_note", chNote: [], dkUnlock: g, choices: [{ t: "확인", eff: {}, text: "" }] });
}
// 다음 단계까지: 채울 것(지금/기준)과 열릴 칸 이름(내용은 숨긴다)
export function deskNext(s) {
  const cs = s.cs, g = deskStage(s), G = B2.gate, st = Math.floor(Math.max(s.st.write || 0, s.st.talk || 0)), u = D.CS2_ON ? undV(s) : 0, it = (n, now, need) => ({ n, now: Math.floor(now), need, ok: now >= need });
  const top = D.CS2_ON && C2D.STRAT.some((f) => cs.c2?.open?.[f + ":top"] !== undefined);
  const N = g === 1 ? { name: D.CSDESK_STAGE[2], items: [it("후기", cs.reviews, 10), it("고객", cs.clients, 20)], locks: ["고객 모으기", "보통 가격"] }
    : g === 2 ? { name: D.CSDESK_STAGE[3], items: [it("합격", cs.passes || 0, DESK_BAL.s3Pass), it("글쓰기나 말빨", st, G.std.stat), it("업의 이해도", u, G.std.und)], locks: ["전략 고객", "새 채널 셋", "합격 장부", "광고"] }
    : g === 3 ? { name: D.CSDESK_STAGE[4], items: [it("글쓰기나 말빨", st, G.prem.stat), it("업의 이해도", u, G.prem.und)], locks: ["들어온 제안", "판 키우기", "본업으로 가려면"] }
    : !top ? { name: "최고가 상품", items: [it("글쓰기나 말빨", st, G.top.stat), it("업의 이해도", u, G.top.und), it("컨설팅 햇수", Math.floor((cs.c2?.mo || 0) / 12) + 1, G.top.yrs)], locks: ["최고가 상품"] } : null;
  if (N && g === 2 && N.items.every((x) => x.ok)) { const w = DESK_BAL.s2Wait - (s.t - (dkOf(s).s2t ?? -99)); if (w > 0) N.wait = w; } // 조건을 다 채웠는데 석 달이 안 지났으면 남은 달을 보여 준다
  const pct = N ? Math.round(N.items.reduce((a, x) => a + Math.min(1, x.now / x.need), 0) / N.items.length * 100) : 100;
  const dk = dkOf(s);
  return { g, name: D.CSDESK_STAGE[g], next: N, pct, nw: { ...(dk.nw || {}) }, fx: dk.fx || 0, lv: cs.lv, lvN: D.CS_LEVELS[cs.lv - 1].n, focus: cs.focus > 0 ? focusLeft(s) : 0, tmpl: cs.template, rev: Math.floor(cs.reviews), pass: cs.passes, clients: cs.clients };
}
// 전략 짜기 창을 세 걸음으로: 진단 → 카드 고르기 → 확정. 긴 설명은 접어 둔다(화면 쪽 CSS a6cs-)
function dkEditWrap(S, c, html) {
  const dk = dkOf(S), hasDiag = c2Hand(S, c, "diag").length > 0, st = c.set ? 3 : c.diag || dk.sk === c.id || !hasDiag ? 2 : 1;
  const bar = `<div class="a6cs-steps">${["진단", "카드 고르기", "확정"].map((n, i) => `<span class="${i + 1 === st ? "on" : i + 1 < st ? "done" : ""}">${i + 1} ${n}</span>`).join("")}</div><div class="a6cs-hint">${["진단 카드를 골라 막힌 곳부터 드러내요.", "막힌 곳마다 카드를 고르고 합격 가능성을 봐요.", "전략을 정했어요. 달마다 상담만 챙기면 돼요."][st - 1]}</div>`;
  const tail = `<div class="row wrap" style="gap:10px;margin-top:6px">${st === 1 ? `<button class="a6desk-link" data-cspol="desk:skip:${c.id}">진단 없이 카드 고르기로</button>` : ""}<button class="a6desk-link" data-a6more>설명 보기 ⓘ</button></div>`;
  const i = html.lastIndexOf("</div>");
  return `<div class="a6cs-edit a6cs-st${st}">${html.slice(0, i).replace("</h3>", "</h3>" + bar)}${tail}</div></div>`;
}
// 시험 훅(주소 -stage2 · -stage3 · -stage4, 뒤에 -unlock 을 붙이면 해금 장면부터): 그 단계의 화면을 바로 볼 수 있게 상태를 맞춘다. 스위치가 켜졌을 때만
export function deskTestStage(s, g, unlock) {
  if (!D.CSDESK_ON || !s.cs?.open) return null; const cs = s.cs, dk = dkOf(s), c2 = c2of(s), r = R(s);
  const ptT = typeof location !== "undefined" && (location.hash || "").match(/-pt(\d+)/); // 시험(#auto18-cs-deskon-stage4-pt40): 고객 유형 노트 경험을 미리 채운다(상담 전 고객도 둔다)
  if (ptT) { const P = ptOf(s); Object.keys(C2D.PEOPLE).forEach((k, i) => { const v = Math.max(0, +ptT[1] - i * 6); P[k] = { x: v, w: Math.round(v / 4), n: Math.round(v / 2), cd: { d_talk: 3, o_dead: 2, m_call: 1 } }; }); }
  if (g >= 2) { cs.reviews = Math.max(cs.reviews, 12 + (g - 2) * 14); cs.clients = Math.max(cs.clients, 24 + (g - 2) * 30); cs.passes = Math.max(cs.passes || 0, 6 + (g - 2) * 8); cs.lv = Math.max(cs.lv, 2); cs.ch.kmong.on = true; }
  if (g >= 3) { s.st.write = Math.max(s.st.write, 60); c2.undBase = Math.max(c2.undBase || 0, 40); if (c2.open["total:std"] === undefined) c2.open["total:std"] = s.t; while (c2.cases.length < (ptT ? 4 : 2)) c2New(s, r, "total", "std"); if (ptT) c2.cases.forEach((c, i) => { if (i % 2) c.up = 0; }); }
  if (g >= 4) { s.st.write = Math.max(s.st.write, 110); c2.undBase = Math.max(c2.undBase || 0, 360); if (c2.open["total:prem"] === undefined) c2.open["total:prem"] = s.t; cs.lv = Math.max(cs.lv, 3); }
  dk.sg = unlock ? g - 1 : g; dk.sn = dk.sg; if (dk.sg >= 2 && dk.s2t === undefined) dk.s2t = s.t - 99; delete dk.nw; delete dk.fx;
  if (unlock) { const sc = []; dkStageTick(s, [], sc); return sc[0] || null; }
  deskStage(s); return null;
}
// ───────── 11-30 광고 창(CSDESK_ON): 보드에서 금액을 바꾸지 않는다. 방식 둘(직접 운영 · 광고 대행사) + 지난달 성적 ─────────
// cs.adm: "self" 직접 운영 | "ag" 광고 대행사(광고 집행만 맡는 곳. 4단계의 마케팅 대행과 다르다). dk.ad: 최근 3달 성적 · dk.adPaid: 지난달 낸 돈(다음 달 성적과 묶는다) · dk.adK: 광고 문의 어림 계수 · dk.adAsk: 예전 저장에서 옮겨 와 방식을 물어야 함
export const DESK_AD = Object.assign({ fee: 0.15, need: 50, agEff: 1, effDiv: 70, effMin: 0.7, effMax: 1.4, steps: [0, 30, 50, 100, 200, 300], cpm: 1000, ctrAg: 1.2, ctrDiv: 58, ctrMin: 0.8, ctrMax: 1.7, keep: 3, good: 1.5, sK: 0.09, sRep: 1, upPer: 0.08, upMax: 0.2, upKeep: 0.8, upFull: 1 }, (typeof process !== "undefined" && process.env?.DESKAD ? JSON.parse(process.env.DESKAD) : {}));
const adMkt = (s) => Math.floor(s.st.mkt || 0);
const adInsta = (s) => (s.cs.ch.insta.f || 0) > 0 || (s.ins?.f || 0) > 0;
function adSelfWhy(s) { const A = DESK_AD, why = []; if (adMkt(s) < A.need) why.push(`마케팅 ${A.need}(지금 ${adMkt(s)})`); if (!adInsta(s)) why.push("인별그램 계정"); return why; }
const adEffOf = (s, mode) => (mode === "self" ? clamp(adMkt(s) / DESK_AD.effDiv, DESK_AD.effMin, DESK_AD.effMax) : DESK_AD.agEff);
function adEff(s) { return s.cs.ads > 0 ? adEffOf(s, s.cs.adm || "ag") : 1; }
const adFree = (s) => !!s.cs.agency; /* 11-30 마케팅 대행을 쓰는 동안은 광고 대행사 수수료 면제 */
const adFeeOf = (s) => (s.cs.adm === "ag" && s.cs.ads > 0 && !adFree(s) ? Math.round(s.cs.ads * DESK_AD.fee) : 0);
// 11-30 광고 → 전략 상품(종합컨설팅 등) 문의. 전략 상품을 팔고 있을 때만. 금액의 제곱근에 비례해 큰돈일수록 한 명에 드는 돈이 커진다
const adStratItems = (s) => { if (!D.CS2_ON || !s.cs.c2 || c2of(s).off) return []; const L = []; for (const f of C2D.STRAT) for (const tier of c2Tiers(f)) if (c2Sell(s, f, tier)) { const w = c2Rate(s, f, tier, { flat: 1 }); if (w > 0) L.push([f + ":" + tier, w]); } return L; };
const adStratRate = (s, mode, amt) => (amt > 0 && adStratItems(s).length ? Math.sqrt(amt) * DESK_AD.sK * adEffOf(s, mode) * mod(s, "adsMult", 1) * Math.min(DESK_AD.sRep, c2Rep(s)) : 0);
// 11-30 A안: 자리가 없어 못 받은 광고 문의는 그 등급에 '넘친 수요'로 쌓인다(dk.adO, 달마다 upKeep 배로 식는다). 쌓인 만큼 새 계약 값을 더 받는다(한 건에 upPer, 최대 upMax)
const adUpOf = (s, tier) => { const o = s.cs.dk?.adO?.[tier] || 0; return o > 0 && tier !== "mini" ? Math.min(DESK_AD.upMax, o * DESK_AD.upPer * Math.min(1, c2Cap(s, tier, false) / Math.max(1, c2Cap(s, tier))) * (BIG.isFull(s) ? DESK_AD.upFull : 1)) : 0; }; /* 본업으로 자리가 늘면 같은 문의로는 덜 넘친다(회사 다닐 때 자리 수 기준) */
function adUpFee(s, tier, fee0) { const u = adUpOf(s, tier); if (!(u > 0)) return 0; const add = Math.round(fee0 * u), dk = dkOf(s), U = (dk.adU = dk.adU || { n: 0, rev: 0, u: 0 }); U.n++; U.rev += add; U.u = Math.max(U.u, u); return add; }
function adStrat(s, r) {
  const cs = s.cs, dk = dkOf(s); delete dk.adS;
  if (dk.adO) { for (const k of Object.keys(dk.adO)) { dk.adO[k] = Math.round(dk.adO[k] * DESK_AD.upKeep * 100) / 100; if (dk.adO[k] < 0.05) delete dk.adO[k]; } if (!Object.keys(dk.adO).length) delete dk.adO; }
  if (!(cs.ads > 0)) return; const items = adStratItems(s), rate = adStratRate(s, cs.adm || "ag", cs.ads); if (!(rate > 0)) return;
  const S0 = { l: Math.round(rate * 100) / 100, n: 0, rev: 0, ms: 0 }, n = r.poisson(rate);
  for (let i = 0; i < n; i++) { const [f, tier] = r.weighted(items).split(":"); if (c2Free(s, tier) > 0) { const c = c2New(s, r, f, tier); if (c) { c.ad = 1; S0.n++; S0.rev += (c.fee || 0) - (c.au || 0); } cs.newThisMonth++; } else { S0.ms++; const O = (dk.adO = dk.adO || {}); O[tier] = Math.round(((O[tier] || 0) + 1) * 100) / 100; } }
  dk.adS = S0;
}
const adCtr = (mode, mkt) => (mode === "self" ? clamp(mkt / DESK_AD.ctrDiv, DESK_AD.ctrMin, DESK_AD.ctrMax) : DESK_AD.ctrAg);
// 예전 저장(광고비만 있고 방식이 없음): 조건이 되면 직접, 아니면 대행사로. 나가는 돈이 늘지 않게 대행사는 수수료만큼 광고비를 줄인다
function adFix(s, notes) {
  const cs = s.cs; if (!(cs.ads > 0) || cs.adm) return; const dk = dkOf(s);
  if (!adSelfWhy(s).length) cs.adm = "self"; else { cs.adm = "ag"; if (!adFree(s)) cs.ads = Math.max(5, Math.floor(cs.ads / (1 + DESK_AD.fee) / 5) * 5); }
  dk.adAsk = 1; notes?.push(`컨설팅: 광고는 이제 방식을 골라요. 지금은 ${cs.adm === "self" ? "직접 운영" : "광고 대행사"}(월 ${won(cs.ads + adFeeOf(s))})로 옮겨 뒀어요. 보드의 광고 칸에서 정해 주세요`);
}
function adPay(s, notes) {
  const cs = s.cs; adFix(s, notes); const fee = adFeeOf(s);
  s.cash -= cs.ads; addMoney(s, "exp", "광고비", cs.ads); if (fee) { s.cash -= fee; addMoney(s, "exp", "광고 대행 수수료", fee); }
  const dk = dkOf(s), w = cs.adm === "ag" && adFree(s) ? 1 : 0; if (w && !dk.adW) notes?.push("컨설팅: 마케팅 대행을 쓰는 중이라 광고 대행사 수수료가 없어요"); if (w) dk.adW = 1; else delete dk.adW;
  dk.adPaid = { a: cs.ads, f: fee, m: cs.adm, k: adMkt(s), w };
}
// 달 시작: 지난달 낸 광고비와 이번에 실제로 광고 몫으로 들어온 문의 · 결제 · 매출을 묶어 적는다(꾸민 숫자가 아니라 엔진이 센 값)
function adRec(s, seq0, k) {
  const cs = s.cs, dk = dkOf(s), A = DESK_AD; dk.adK = Math.round(k * 1000) / 1000; const P = dk.adPaid, S2 = dk.adS || { l: 0, n: 0, rev: 0, ms: 0 }, U = dk.adU || { n: 0, rev: 0, u: 0 }; delete dk.adPaid; delete dk.adS; delete dk.adU; if (!P || !(P.a > 0)) return;
  const mine = cs.queue.filter((q) => q.id > seq0 && q.via === "광고"), imp = P.a * A.cpm, clk = Math.round(imp * adCtr(P.m, P.k) / 100);
  dk.ad = [...(dk.ad || []), { t: s.t, m: P.m, a: P.a, f: P.f, k: P.k, w: P.w || 0, ll: cs.src?.["광고"] || 0, ...(D.CS2_ON ? ((dm) => ({ dq: Math.round(dm.q0 * 100), dd: Math.round(dm.d * 100) / 100 }))(c2Dem(s, "essay", "light")) : {}), imp, clk, lead: Math.round(((cs.src?.["광고"] || 0) + S2.l) * 10) / 10, pay: mine.length + S2.n, p2: S2.n, ms: S2.ms, r2: S2.rev, un: U.n, ur: U.rev, up: Math.round(U.u * 100), rev: Math.round((mine.reduce((x, q) => x + q.price, 0) + S2.rev + U.rev) * 10) / 10 }].slice(-A.keep);
}
// QA B-2: 광고를 켠 채 최근 석 달 합계가 손해이고 현금이 줄고 있을 때(설정을 바꾼 뒤 석 달은 다시 본다)
function adLosing(s) { const cs = s.cs, dk = cs.dk; if (!(cs.ads > 0) || !dk?.ad || dk.ad.length < DESK_AD.keep) return false; const H = dk.ad.slice(-3); if (H.some((h) => h.t <= (dk.adChg ?? -99))) return false; if (H.reduce((x, h) => x + h.rev, 0) >= H.reduce((x, h) => x + h.a + h.f, 0)) return false; const hs = s.hist || [], c0 = hs.length > 3 ? hs[hs.length - 4].cash : null; return s.cash < 0 || (s.loans || []).some((l) => l.n === "신용대출" && l.amt > 0) || (c0 != null && s.cash < c0); }
function adDo(s, mode, amt) {
  const cs = s.cs, A = DESK_AD, dk = dkOf(s); if (!cs.open) return { ok: false, msg: "개업한 뒤에 할 수 있어요" };
  if (mode === "off") { cs.ads = 0; delete dk.adAsk; dk.adChg = s.t; return { ok: true, msg: "광고를 껐어요" }; }
  const v = +amt; if (!["self", "ag"].includes(mode) || !(A.steps.includes(v) || (v > 0 && v === cs.ads))) return { ok: false, msg: "" }; /* 예전 저장에서 옮겨 온 금액(칸에 없는 값)은 바꾸기 전까지 그대로 둘 수 있다 */
  if (mode === "self") { const w = adSelfWhy(s); if (w.length) return { ok: false, msg: "직접 운영은 아직 안 돼요: " + w.join(" · ") }; }
  if (cs.adm !== mode || cs.ads !== v) dk.adChg = s.t; cs.adm = mode; cs.ads = v; delete dk.adAsk;
  return { ok: true, msg: v ? `광고: ${mode === "self" ? "직접 운영" : "광고 대행사"} · 월 ${won(v + adFeeOf(s))}${mode === "ag" ? (adFree(s) ? "(마케팅 대행 중이라 수수료 없음)" : `(수수료 ${won(adFeeOf(s))} 포함)`) : ""}` : "광고를 껐어요" };
}
// 화면용: 지금 설정 · 두 방식의 조건과 효율 · 금액별 어림 · 최근 3달 성적
export function adInfo(s) {
  const cs = s.cs; if (!D.CSDESK_ON || !cs?.open) return null; const A = DESK_AD, dk = dkOf(s), why = adSelfWhy(s), K = (dk.adK ?? 0.5), mkt = adMkt(s);
  const free = adFree(s), est = (mode, amt) => { const fee = mode === "ag" && !free ? Math.round(amt * A.fee) : 0; return { lead: Math.round(Math.sqrt(amt) * 0.7 * adEffOf(s, mode) * K * 10) / 10, lead2: Math.round(adStratRate(s, mode, amt) * 10) / 10, fee, cost: amt + fee }; };
  const hist = (dk.ad || []).map((h) => { const cost = h.a + h.f, x = cost > 0 ? h.rev / cost : 0; return { ...h, cost, ctr: h.imp ? h.clk / h.imp * 100 : 0, l2c: h.clk ? h.lead / h.clk * 100 : 0, c2p: h.lead ? Math.min(100, h.pay / h.lead * 100) : 0, cac: h.pay ? cost / h.pay : null, x, ago: s.t - h.t, verdict: x >= A.good ? "good" : x >= 1 ? "even" : "bad" }; });
  return { show: deskStage(s) >= 3 || cs.ads > 0 || !!dk.adAsk, up: ["std", "prem", "top"].map((k) => [k, Math.round(adUpOf(s, k) * 100)]).filter((x) => x[1] > 0), upMax: Math.round(A.upMax * 100), on: cs.ads > 0, ads: cs.ads || 0, mode: cs.adm || null, fee: adFeeOf(s), total: (cs.ads || 0) + adFeeOf(s), steps: A.steps, feeR: A.fee, free, dem: D.CS2_ON ? ((dm) => ({ q: Math.round(dm.q0 * 100), d: Math.round(dm.d * 100) / 100 }))(c2Dem(s, "essay", "light")) : null, losing: adLosing(s), strat: adStratItems(s).length > 0, need: A.need, mkt, good: A.good,
    self: { ok: !why.length, why, eff: adEffOf(s, "self"), ctr: adCtr("self", mkt) }, ag: { ok: true, eff: A.agEff, ctr: A.ctrAg }, est, hist, last: hist.length && hist[hist.length - 1].ago <= 0 ? hist[hist.length - 1] : null, ask: !!dk.adAsk, conv: cs.conv || 0 };
}

// ───────── 12-14 직무 RPG 묶음 1(스위치 CS_RPG_ON · 자료와 손잡이는 cs_rpg.js) ─────────
// 직군 17개마다 Lv1~10 · 벽 3개. 고객(책상 손님·전략 고객)마다 직군과 세부 직무 꼬리표가 붙는다. 경험치는 책상 처리 · 전략 고객 결과 · 본업 · 직무 공부 · 채용 설명회 영상에서.
// 직군 표에는 손님을 한 번이라도 받은 직군과 본업 직군만 줄이 생긴다. 이공계 6직군은 그 직군 현직자를 알거나 본업이 그쪽일 때만 손님이 온다.
// 굴림은 모두 고정 씨앗(판 씨앗 + 고객 번호)이라 켠 판에서도 게임 난수 흐름을 거의 건드리지 않는다. 꺼진 판은 이 묶음을 한 줄도 타지 않는다.
const RK = RPG.CS_RPG;
export const rpgLive = (s) => RPG.CS_RPG_ON && D.CSDESK_ON && D.CS2_ON && !!s?.cs?.open;
const rHome = (s) => RPG.JOB_FAM[s.me?.job] || "plan";
const rKey = (s) => String(s.seed ?? "") + (RK.salt || ""); // salt: 측정용(같은 설정에서 굴림만 바꿔 흔들림을 잰다)
function rpgAdopt(s, R) { // 예전 저장(스위치를 끈 채 하던 컨설팅): 지난 합격 사례로 직군 경험치를 채운다. 그 경험치까지의 벽은 넘은 것으로
  const cs = s.cs, c2 = cs.c2 || {}, X = RK.xp, home = rHome(s), add = (f, v) => { if (RPG.FAM[f] && v > 0) R.x[f] = (R.x[f] || 0) + v; };
  for (const [k, n] of Object.entries(c2.notes || {})) { const [a, j] = k.split(":"), f = a === "org" ? "pub" : a === "mini" ? home : RPG.J8_FAM[j]; if (!f) continue; add(f, (n.win || 0) * X.win + Math.max(0, (n.n || 0) - (n.win || 0)) * X.lose); R.fp[f] = (R.fp[f] || 0) + (n.win || 0); }
  const lp = Math.max(0, (cs.passes || 0) - (c2.st?.win || 0)), sp = ["plan", "sales", "mkt", ...((cs.niches || []).includes("public") ? ["pub"] : [])], dw = sp.reduce((a, f) => a + RPG.FAM[f].dem, 0);
  add(home, lp * 1.25); R.fp[home] = (R.fp[home] || 0) + Math.round(lp / 2);
  for (const f of sp) { add(f, lp * 1.25 * RPG.FAM[f].dem / dw); R.fp[f] = (R.fp[f] || 0) + Math.round(lp / 2 * RPG.FAM[f].dem / dw); }
  if (employedCs(s)) add(home, c2OpenMo(s) * X.homeM);
  for (const f of Object.keys(R.x)) { R.x[f] = Math.round(R.x[f] * 10) / 10; let wb = 0; while (wb < 3 && R.x[f] >= RPG.capOf(wb)) wb++; R.wb[f] = wb; R.seen[f] = R.seen[f] ?? s.t; R.lvS[f] = RPG.lvOf(R.x[f], wb); }
  R.old = 1;
}
export function rpgOf(s) {
  const cs = s.cs; if (cs.rpg) return cs.rpg;
  const R = (cs.rpg = RPG.rpgInit(s.t)), home = rHome(s);
  if ((cs.passes || 0) > 0 || Object.keys(cs.c2?.notes || {}).length) rpgAdopt(s, R);
  R.x[home] = Math.max(R.x[home] || 0, RK.xp.home0); R.seen[home] = R.seen[home] ?? s.t; R.lvS[home] = Math.max(R.lvS[home] || 1, RPG.lvOf(R.x[home], R.wb[home] || 0));
  return R;
}
export const rpgLv = (R, f) => RPG.lvOf(R.x[f] || 0, R.wb[f] || 0);
const rOpen = (s, R, f) => !RPG.FAM[f].pio || R.po[f] !== undefined || rHome(s) === f;
function famW(s, R, f, c2) { const F = RPG.FAM[f], P = RK.pick; if (!F || !rOpen(s, R, f)) return 0; return F.dem * (c2 ? 1 : (R.focus === f ? P.focus : 1) * (rHome(s) === f ? P.home : 1)) * (1 + P.lvW * (rpgLv(R, f) - 1)); } // c2: 전략 고객은 간판·본업 가중 없이(합격 사례가 한 직무에 몰려 효율이 겹치지 않게)
function famPick(s, R, fams, key, c2) { const L = [...new Set(fams)].filter((f) => RPG.FAM[f]); return RPG.wPick(L, L.map((f) => famW(s, R, f, c2)), RPG.u01(`${rKey(s)}:${key}`)) || L[0] || null; }
const subPick = (s, f, key) => { const L = RPG.FAM[f].subs; return L[Math.floor(RPG.u01(`${rKey(s)}:sub:${key}`) * L.length)]; };
function rSeen(s, R, f) { if (R.seen[f] === undefined) { R.seen[f] = s.t; (R.newSeen = R.newSeen || []).push(f); } R.n[f] = (R.n[f] || 0) + 1; }
// 첨삭 책상 예문 고르기(dkLine 과 같은 갈래) · 켠 판은 보강 30줄을 더한다
function dkPoolOf(s, q) {
  const kind = dkKind(q), ai = dkAiOn(s), all = [...DKD.LINES, ...RPG.LINES].filter((l) => DKD.SYMPTOMS[l.sym].kind === kind && (ai || l.sym !== "ai"));
  const car = (l) => (kind === "essay" ? l.niche === "career" : /이직/.test(l.who)), pub = (l) => /공기업|공단|공공/.test(l.who), side = all.filter((l) => car(l) === (q.niche === "career"));
  const same = side.filter((l) => (kind === "essay" ? q.niche === "interview" || l.niche === q.niche : q.niche === "public" ? pub(l) : q.niche === "newgrad" ? !pub(l) : true));
  return same.length >= 6 ? same : side.length ? side : all;
}
function rpgLine(s, q) {
  if (q.sy && (DK_LINE[q.sy] || RPG.LINE[q.sy])) return DK_LINE[q.sy] || RPG.LINE[q.sy];
  const pool = dkPoolOf(s, q), mine = pool.filter((l) => RPG.lineFam(l) === q.fam), P = mine.length ? mine : pool;
  const h = Math.abs(Math.imul((q.id || 1) * 31 + String(s.seed || "").length * 7 + 11, 2654435761)) >>> 0, l = P[h % P.length]; q.sy = l.id; return l;
}
function rpgTagLight(s, q) { // 책상 손님: 그 손님에게 맞는 예문이 있는 직군 가운데서 고른다
  const R = rpgOf(s), fams = q.niche === "public" ? ["pub"] : dkPoolOf(s, q).map(RPG.lineFam).filter(Boolean), f = famPick(s, R, fams, `L${q.id}`) || rHome(s);
  q.fam = f; q.sub = subPick(s, f, `L${q.id}`); rSeen(s, R, f);
}
function rpgC2Fam(s, co, id) { // 전략 고객: 공기업 분야는 공기업·공공, 나머지는 그 회사 유형에 있는 직군 가운데서
  const R = rpgOf(s); if (co === null) return "pub";
  return famPick(s, R, RPG.FAM_KEYS.filter((f) => RPG.FAM[f].j8 && !C2D.COS[co]?.no?.includes(RPG.FAM[f].j8)), `C${id}`, 1);
}
function rpgC2Post(s, c, f) {
  const R = rpgOf(s); c.fam = f; c.sub = subPick(s, f, `C${c.id}`); rSeen(s, R, f);
  if (RK.see4 && rpgLv(R, f) >= 4) { const b = c.bl.find((x) => x.h); if (b) { b.h = 0; c.rpgSee = 1; } } // Lv4: 가려진 막힌 곳 하나가 처음부터 보인다
}
export const c2JobN = (c, j) => (c?.sub && j === c.job && RPG.CS_RPG_ON ? c.sub : C2D.JOBS[j].n); // 전략 고객 목표 칸에 세부 직무 이름
function rpgLvC(s, c, T) { const R = rpgOf(s), L = rpgLv(R, c.fam), E = RK.eff; return { eff: 1 + E.per * Math.min(E.max, L - 1), doc: L >= 7 ? RK.doc7 : 1, want: RK.want8 && L >= 8 && T.job === c.job ? C2D.JOBS[c.job]?.want || null : null }; }
function rpgFinish(s, q, o) { // 책상 손님을 다 본 순간: 경험치 +2(적중 +1), 합격 확률에 직군 Lv, 발표 때 셀 직군
  const R = rpgOf(s), L = rpgLv(R, q.fam), E = RK.light; rpgXp(s, q.fam, RK.xp.desk + (q.rx ? RK.xp.hit : 0));
  o.p = Math.min(0.95, o.p * (1 + E.per * Math.min(E.max, L - 1)) * (L >= 7 ? RK.light7 : 1)); o.fam = q.fam; o.sub = q.sub;
}
function rpgWin(s, f, sub, xp) {
  const R = rpgOf(s); if (!RPG.FAM[f]) return; R.fp[f] = (R.fp[f] || 0) + 1;
  if (sub) { R.sp[sub] = (R.sp[sub] || 0) + 1; if (R.sp[sub] === RK.star) (R.newStar = R.newStar || []).push(sub); }
  if (xp) rpgXp(s, f, xp);
}
export function rpgXp(s, f, v) {
  const R = rpgOf(s); if (!RPG.FAM[f] || !(v > 0)) return 0;
  const wb = R.wb[f] || 0, cap = RPG.capOf(wb), x0 = R.x[f] || 0, x = Math.min(cap, x0 + v * RK.xp.k);
  R.x[f] = Math.round(x * 10) / 10;
  if (x >= cap && R.hitF[`${f}:${wb}`] === undefined) { R.hitF[`${f}:${wb}`] = s.t; R.bump = (R.bump || 0) + 1; }
  return x - x0;
}
const selfX = (R, f) => { const L = rpgLv(R, f); return L <= 3 ? 1 : L <= 6 ? 0.6 : 0.3; }; // 혼자 하는 공부(직무 공부·영상)는 '실무 감'까지가 제일 잘 늘고, 그 뒤는 고객이 키운다
export function rpgLeadX(s) { // Lv5 이상 직군이 차지하는 문의 몫만큼 +10%
  const R = rpgOf(s); let a = 0, b = 0; for (const f of RPG.FAM_KEYS) { const w = famW(s, R, f); b += w; if (rpgLv(R, f) >= 5) a += w; }
  return b > 0 ? 1 + RK.lead5 * a / b : 1;
}
const contactOf = (s, f) => { const F = RPG.FAM[f]; if (rHome(s) === f) return "회사 사람"; if ((s.cs.ch?.kakao?.m || 0) >= RK.contactKakao) return "현직자 오픈채팅방"; const id = Object.keys(s.rel || {}).find((k) => CHAR[k] && F.ce.test(CHAR[k].job || "")); return id ? CHAR[id].name : null; };
const rVisible = (s, R) => RPG.FAM_KEYS.filter((f) => R.seen[f] !== undefined || rHome(s) === f);
const wallMats = (s, f) => { const m = RPG.FAM[f].w1.mats; return rHome(s) === f ? ["work", m[0], m[1]] : m.slice(0, 3); };
const matOk = (s, R, f, k) => k === "work" || !!R.m[f]?.[k];
const atWall = (R, f) => (R.wb[f] || 0) < 3 && (R.x[f] || 0) >= RPG.capOf(R.wb[f] || 0);
function rpgMonth(s, notes, scenes) {
  const R = rpgOf(s), home = rHome(s), X = RK.xp;
  R.seen[home] = R.seen[home] ?? s.t;
  if (employedCs(s)) rpgXp(s, home, X.homeM); // 회사 본업 직군은 다니는 달마다 조금씩
  for (const F of RPG.FAMS) if (F.pio && R.po[F.k] === undefined && (home === F.k || Object.keys(s.rel || {}).some((k) => CHAR[k] && F.ce.test(CHAR[k].job || "")))) R.po[F.k] = s.t; // 이공계: 그 직군 현직자를 알게 된 달부터 손님이 온다(알리지 않는다)
  for (const f of R.newSeen || []) if (f !== home) notes.push(`컨설팅: ${RPG.FAM[f].n} 손님이 처음 왔다. 직군 표에 '${RPG.FAM[f].n}' 줄이 생겼다`);
  for (const sub of R.newStar || []) notes.push(`컨설팅: '${sub}' 합격자가 ${RK.star}명이 됐다. 이 직무에 ★ 하나`);
  R.newSeen = []; R.newStar = [];
  for (const f of rVisible(s, R)) { const L = rpgLv(R, f); if (L > (R.lvS[f] || 1)) { R.lvS[f] = L; notes.push(`컨설팅 직군: ${RPG.FAM[f].n} Lv${L} 「${RPG.LV_N[L - 1]}」`); if (L >= 4) log(s, `컨설팅 ${RPG.FAM[f].n} Lv${L} 「${RPG.LV_N[L - 1]}」`, "work"); } }
  if (scenes.some((x) => x.ev === "rpg_wall")) return;
  const L0 = rVisible(s, R).filter((f) => atWall(R, f)).sort((a, b) => (R.x[b] || 0) - (R.x[a] || 0));
  for (const f of L0) { const sc = wallScene(s, R, f); if (sc) { scenes.push(sc); break; } }
}
function wallScene(s, R, f) {
  const F = RPG.FAM[f], wb = R.wb[f] || 0, fp = R.fp[f] || 0, W = RK.wall;
  if (wb === 0) {
    if (!wallMats(s, f).every((k) => matOk(s, R, f, k)) || (R.wr[f] ?? -1) > s.t) return null;
    const okI = RPG.u01(`${rKey(s)}:w1:${f}:${R.wr[f] ?? 0}`) < 0.5 ? 0 : 1, ch = [{ t: F.w1.ok, eff: {}, text: "" }, { t: F.w1.no, eff: {}, text: "" }];
    if (okI) ch.reverse();
    return { kind: "event", tag: "컨설팅", title: F.w1.n, text: `${F.w1.say}\n\n${wallMats(s, f).map((k) => RPG.MAT_N[k]).join(", ")}. 모은 것이 책상 위에 있다. 오늘은 무엇부터 고칠까.`, bg: "consult", onChoose: "cs_ev", ev: "rpg_wall", fam: f, wall: 1, okI, choices: ch };
  }
  const WF = (t) => String(t).replace(/\{F\}/g, F.n).replace(/\{P\}/g, fp); // 12-21 둘째·셋째 벽 글은 직군 묶음 여섯 벌(cs_rpg.js WALL_X)
  if (wb === 1 && fp >= W.case) { const X = RPG.wallX(f, 2); return { kind: "story", tag: "컨설팅", title: `${F.n} · 사례의 벽`, text: WF(X.x), bg: "consult", onChoose: "cs_ev", ev: "rpg_wall", fam: f, wall: 2, okI: 0, choices: [{ t: X.c, eff: {}, text: "" }] }; }
  if (wb === 2 && fp >= W.master) { const X = RPG.wallX(f, 3); return { kind: "story", tag: "컨설팅", title: `${F.n} · 대가의 벽`, text: WF(X.x), bg: "consult", onChoose: "cs_ev", ev: "rpg_wall", fam: f, wall: 3, okI: 0, choices: [{ t: X.c, eff: {}, text: "" }] }; }
  return null;
}
function rpgWallChoose(s, i) {
  const sc = s.pending || {}, f = sc.fam, R = rpgOf(s), F = RPG.FAM[f]; if (!F) return [];
  if ((sc.wall || 0) !== (R.wb[f] || 0) + 1) return []; // 12-14 QA: 지난 벽 장면이 남아 있으면 다음 벽을 건너뛰지 않게
  if (sc.wall === 1 && i !== sc.okI) { R.wr[f] = s.t + RK.wall.retry; return [`${F.w1.n}을 아직 못 넘었다`, "말이 꼬였다. 모은 재료는 책상에 그대로 있다"]; } // 12-14 QA: 예고 문구('석 달 뒤') 뺌
  R.wb[f] = Math.min(3, (R.wb[f] || 0) + 1); R.pts = (R.pts || 0) + 1; delete R.m[f]; delete R.wr[f];
  const g = rpgXp(s, f, RK.xp.wall), name = sc.wall === 1 ? F.w1.n : sc.title;
  log(s, `컨설팅: ${name}을 넘었다`, "work");
  return [`${name}을 넘었다`, `${F.n} 경험치 +${Math.round(g)}`];
}
export function rpgWallPick(s, sc, rnd) { return sc.wall === 1 ? (rnd() < RK.botHit ? sc.okI : 1 - sc.okI) : 0; } // 봇(sim/cs): 첫 벽에서 70%는 맞는 말
function rpgStudyArg(s, R, arg) {
  let [f, k] = String(arg ?? "").split(":"); if (!RPG.FAM[f]) f = R.focus && RPG.FAM[R.focus] ? R.focus : rHome(s);
  if (!["int", "jd", "book"].includes(k)) k = wallMats(s, f).find((m) => ["int", "jd", "book"].includes(m) && !matOk(s, R, f, m) && (m !== "int" || contactOf(s, f))) || "jd";
  return [f, k];
}
function rpgStudyWhy(s, arg) {
  if (!rpgLive(s)) return "컨설팅을 연 뒤에 할 수 있어요";
  const R = rpgOf(s), [f, k] = rpgStudyArg(s, R, arg);
  if (R.jT === s.t) return "직무 공부는 달에 한 번이에요";
  if (!rVisible(s, R).includes(f)) return "그 직군 손님을 받아 본 뒤에 할 수 있어요";
  if (k === "int" && !contactOf(s, f)) return `${RPG.FAM[f].n} 현직자를 아직 몰라요(현직자 오픈채팅방 ${RK.contactKakao}명이면 찾을 수 있어요)`;
  return null;
}
const STUDY_MSG = { int: (F, who) => `${who === "회사 사람" ? "회사 선배" : who === "현직자 오픈채팅방" ? "현직자 오픈채팅방에서 만난 사람" : who}에게 ${F.n} 일을 물었다. "공고에 없는 게 진짜 일이에요." 받아 적은 것이 노트 두 장.`, jd: (F) => `${F.n} 채용공고 열 개를 펴 놓고 겹치는 말에 형광펜을 그었다. 세 번 이상 나온 말이 그 직무의 진짜 요구 역량이다.`, book: (F) => `${F.n} 직무 책 한 권을 다 읽었다. 고객 서류에 쓸 단어가 열 개쯤 늘었다.` };
function rpgStudy(s, arg) {
  const R = rpgOf(s), [f, k] = rpgStudyArg(s, R, arg), F = RPG.FAM[f], who = contactOf(s, f);
  R.jT = s.t; R.m[f] = R.m[f] || {}; R.m[f][k] = 1;
  const lines = [];
  if (k === "book") { const c = Math.round(RK.bookCost * SYN.pi(s) * 10) / 10; s.cash -= c; addMoney(s, "exp", "컨설팅 공부", c); lines.push(`책값 −${won(c)}`); }
  const g = rpgXp(s, f, RK.xp.study[k] * selfX(R, f));
  lines.unshift(`${F.n} · ${RPG.MAT_N[k]}`, g > 0 ? `경험치 +${Math.round(g * 10) / 10}` : "벽에 막혀 경험치는 더 쌓이지 않는다");
  gainStat(s, "career", 0.2, "cs_jstudy");
  return { lines, msg: STUDY_MSG[k](F, who) };
}
function rpgPol(s, a) {
  if (!rpgLive(s)) return { ok: false, msg: "컨설팅을 연 뒤에 할 수 있어요" };
  const R = rpgOf(s), [k, f] = a;
  if (k === "focus") { if (f && !rVisible(s, R).includes(f)) return { ok: false, msg: "표에 있는 직군만 고를 수 있어요" }; R.focus = f || null; return { ok: true, msg: f ? `간판 직군: ${RPG.FAM[f].n}. 이 직군 손님이 더 자주 와요` : "간판 직군을 내렸어요" }; }
  if (k === "vid") {
    if (!RPG.FAM[f] || !rVisible(s, R).includes(f)) return { ok: false, msg: "표에 있는 직군만 볼 수 있어요" };
    if (R.vT !== s.t) { R.vT = s.t; R.vN = 0; } if (R.vN >= RK.vidMax) return { ok: false, msg: `채용 설명회 영상은 달에 ${RK.vidMax}번까지예요` };
    R.vN++; R.m[f] = R.m[f] || {}; R.m[f].video = 1; const g = rpgXp(s, f, RK.xp.video * selfX(R, f));
    return { ok: true, msg: `${RPG.FAM[f].n} 채용 설명회 영상을 봤다${g > 0 ? ` · 경험치 +${Math.round(g * 10) / 10}` : ""}` };
  }
  return { ok: false, msg: "" };
}
// 화면(cs_desk_ui.js)에 넘기는 직군 표
export function rpgView(s) {
  if (!rpgLive(s)) return null;
  const R = rpgOf(s), home = rHome(s), vis = rVisible(s, R);
  const rows = vis.map((f) => {
    const F = RPG.FAM[f], wb = R.wb[f] || 0, x = R.x[f] || 0, L = rpgLv(R, f), nx = L < 10 ? RPG.XPN[L] : null, lo = RPG.XPN[L - 1], wall = atWall(R, f);
    const w = !wall ? null : wb === 0 ? { n: F.w1.n, mats: wallMats(s, f).map((k) => ({ k, n: RPG.MAT_N[k], ok: matOk(s, R, f, k), can: k === "video" || k === "work" ? null : rpgStudyWhy(s, `${f}:${k}`) })), wait: Math.max(0, (R.wr[f] ?? -1) - s.t) } : wb === 1 ? { n: "사례의 벽", need: `${F.n} 합격 ${R.fp[f] || 0}/${RK.wall.case}` } : { n: "대가의 벽", need: `${F.n} 합격 ${R.fp[f] || 0}/${RK.wall.master}` };
    return { k: f, n: F.n, L, lvN: RPG.LV_N[L - 1], x: Math.round(x), pct: nx ? Math.round(100 * (x - lo) / (nx - lo)) : 100, nx, fp: R.fp[f] || 0, cl: R.n[f] || 0, home: f === home, focus: R.focus === f, wall: w, stars: F.subs.filter((u) => (R.sp[u] || 0) >= RK.star).length, subs: F.subs.filter((u) => R.sp[u] > 0).map((u) => ({ n: u, c: R.sp[u] })) };
  }).sort((a, b) => b.L - a.L || b.x - a.x);
  const vl = R.vT === s.t ? RK.vidMax - R.vN : RK.vidMax;
  return { rows, focus: R.focus, study: R.jT !== s.t, vidLeft: vl, stars: rows.reduce((a, r) => a + r.stars, 0), subN: RPG.SUB_N, homeN: RPG.FAM[home].n, contact: (f) => contactOf(s, f) };
}
// 봇(sim/cs/cs_rpg_bot.mjs 가 공용 봇 컨설팅 봇 맨 앞에 끼운다): 본업 직군을 간판으로, 영상은 벽 재료가 빈 직군 → 간판,
// 직무 공부는 경험치 위 두 직군만: 첫 벽 재료가 빈 직군을 먼저, 아니면 간판 직군이 '실무 감' 밑일 때, 아니면 벽 바로 앞(Lv3)인 직군을 달에 한 번. 스위치가 꺼져 있으면 rnd 를 건드리지 않고 false.
export function rpgBot(s, tryA, rnd, c) {
  if (!rpgLive(s)) return false;
  const R = rpgOf(s), vis = rVisible(s, R);
  if (!c.csr) {
    c.csr = 1;
    if (R.focus === null) R.focus = rHome(s); // 간판은 본업 직군(가장 잘 아는 직무). 판마다 본업이 달라 주력 직군이 고르게 퍼진다
    const needV = vis.slice().sort((a, b) => (R.x[b] || 0) - (R.x[a] || 0)).slice(0, 2).filter((f) => atWall(R, f) && (R.wb[f] || 0) === 0 && wallMats(s, f).includes("video") && !matOk(s, R, f, "video"));
    for (const f of needV.slice(0, RK.vidMax)) rpgPol(s, ["vid", f]);
    if (R.focus && !atWall(R, R.focus) && rpgLv(R, R.focus) <= 3) rpgPol(s, ["vid", R.focus]);
  }
  if (!c.csrJ && R.jT !== s.t && s.ap >= 2) {
    c.csrJ = 1;
    const top2 = vis.slice().sort((a, b) => (R.x[b] || 0) - (R.x[a] || 0)).slice(0, 2); // 봇은 경험치 위 두 직군만 공부한다(주력·둘째)
    for (const f of top2.filter((f) => atWall(R, f) && (R.wb[f] || 0) === 0)) { const k = wallMats(s, f).find((m) => ["int", "jd", "book"].includes(m) && !matOk(s, R, f, m) && (m !== "int" || contactOf(s, f))); if (k && tryA(s, "cs_jstudy", `${f}:${k}`)) return true; }
    const f = R.focus && !atWall(R, R.focus) && rpgLv(R, R.focus) <= 3 ? R.focus : top2.find((g) => !atWall(R, g) && rpgLv(R, g) === 3); // 간판이 '실무 감' 밑이면 간판, 아니면 벽 바로 앞(Lv3)인 직군
    if (f) { const k = contactOf(s, f) ? "int" : "jd"; if (tryA(s, "cs_jstudy", `${f}:${k}`)) return true; }
  }
  return false;
}
// 측정·시험용 요약(sim/cs). 상태는 읽기만 한다
export function rpgStat(s) {
  const R = s.cs?.rpg; if (!R) return null;
  const vis = RPG.FAM_KEYS.filter((f) => R.seen[f] !== undefined || rHome(s) === f), lv = vis.map((f) => rpgLv(R, f)).sort((a, b) => b - a);
  const byX = vis.map((f) => [f, Math.round(R.x[f] || 0), R.n[f] || 0, R.fp[f] || 0]).sort((a, b) => b[1] - a[1]);
  return { byX, rows: vis.length, lv, bump: R.bump || 0, bumpF: new Set(Object.keys(R.hitF || {}).map((k) => k.split(":")[0])).size, walls: Object.values(R.wb).reduce((a, b) => a + b, 0), stars: Object.values(R.sp).filter((v) => v >= RK.star).length, pio: Object.keys(R.po).length, focus: R.focus, t0: R.t0, old: R.old || 0 };
}

// ───────── 12-19 새 미니게임 셋(공용 장치 engine/mg_phase.js · 약속 docs/design/(26-12-19) 미니게임_공용장치_메모.md) ─────────
// cs7 성과 숫자 캐기(이직 상품을 연 뒤) · cs9 1:1:1 배치(종합컨설팅을 연 뒤) · cs11 후배 첨삭 검수술(끝 단계 뒤 후배를 키우는 동안). 모두 그해 큰 일 두 판에 섞인다.
// 멘티 장부 스위치(CS_MENTEE_ON)를 끄면 셋 다 안 나온다(끈 판은 예전과 같게). 대성공 뒤 '선택지 한 장'은 얻는 것과 드는 것이 같이 있고(돈은 바로 안 준다), 아쉬움 뒤 '되묻는 장면'은 작은 값만. 이름은 멘티 장부에 사람이 있으면 그 이름으로.
const mgWho = (s, pred, d) => { const L = MT.ON && s.cs?.mt ? s.cs.mt.L.filter(pred) : []; return L.length ? L[L.length - 1].n : d; };
const mgRev = (s, v) => { s.cs.reviews = Math.max(0, s.cs.reviews + v); return [`컨설팅 후기 +${v}`]; };
const mgJr = (s) => { const G = s.s2g?.cs; return !!G && G.in != null && !(G.fin != null && !G.run); };
MT.HOOK.demo = (s) => { /* 시험 주소(-csmtdemo): 문의함에 문의 석 장(소개 한 장 포함)을 넣어 화면을 본다 */
  if (!D.CS2_ON || !s.cs?.c2 || !MT.manual(s)) return; const c2 = c2of(s), r = R(s), IB = (c2.inbox = c2.inbox || []);
  const sell = []; for (const f of Object.keys(C2D.FIELDS || {})) for (const t of ["std", "prem", "top"]) if (c2Sell(s, f, t)) sell.push([f, t]);
  for (let i = 0; i < 3 && sell.length && IB.length < MT.BAL.inbox; i++) { const [f, t] = sell[(i * 2) % sell.length]; if (i === 1) { const M = MT.of(s), by = M.L.find((m) => m.r > 0); if (by) { M.refNext = { by: by.id, t: s.t }; } } c2New(s, r, f, t, { hold: 1, lead: 1 }).iq = s.t - i; }
};
const MG_CS = {
  cs7: { job: "cs", kind: "pool", tag: "이직 의뢰",
    when: (s) => MT.ON && D.CS2_ON && !!s.cs?.open && Object.keys(s.cs.c2?.open || {}).some((k) => k.startsWith("move:")),
    head: () => "이직 의뢰인의 경력기술서가 왔다. 숫자가 한 줄도 없다",
    card(s) { const w = mgWho(s, (m) => m.f === "move", "의뢰인");
      return { title: "\"저희 팀 동료 것도요\"", bg: "consult", text: `${w}의 메시지가 왔다. "숫자를 넣고 나니 제 경력이 처음으로 한눈에 보였어요. 같이 일하는 동료도 이직을 고민하는데, 질문 목록만이라도 받을 수 있을까요?"`,
        choices: [{ t: "질문 목록을 정리해 보낸다 (다음 달 행동력 −1)", eff: { ap: -1, stat: { career: 0.5, write: 0.3 } }, text: "질문 열두 개를 한 장에 정리했다. '몇 건을, 얼마 동안, 그래서 얼마나'가 뼈대다.", run: (s2) => mgRev(s2, 0.5) },
          { t: "지금 맡은 사람에게 집중한다", eff: {}, text: "\"동료분은 준비되면 직접 문의 주세요.\" 답장을 보내고 다음 서류를 열었다." }] }; },
    ask(s) { const w = mgWho(s, (m) => m.f === "move", "의뢰인");
      return { title: "\"숫자가 기억이 안 나요\"", bg: "consult", text: `${w}의 답장이 왔다. "3년 전 프로젝트라 정확한 숫자가 기억이 안 납니다. 그냥 '크게 개선했다'고 쓰면 안 될까요?"`,
        choices: [{ t: "그때 쓴 보고서 제목부터 같이 떠올려 본다 (스태미너 −3)", eff: { hp: -3, stat: { talk: 0.3 } }, text: "통화 30분. 보고서 제목이 나오자 건수가 따라 나왔다. 대략이라도 숫자는 숫자다." },
          { t: "다음 상담에서 캐기로 한다 (멘탈 −1)", eff: { mental: -1 }, text: "빈칸에 노란 표시를 해 두었다. 숫자 없는 문장은 면접에서 다시 물린다." }] }; },
    news: "경력기술서의 빈 문장에서 처음으로 숫자를 캐냈다." },
  cs9: { job: "cs", kind: "pool", tag: "경험 배치",
    when: (s) => MT.ON && D.CS2_ON && !!s.cs?.open && Object.keys(s.cs.c2?.open || {}).some((k) => k.startsWith("total:")),
    head: () => "멘티가 경험 정리표를 들고 왔다. 문항마다 무엇을 넣을지 정해야 한다",
    card(s) { const w = mgWho(s, (m) => m.f === "total" || m.f === "newgrad", "멘티");
      return { title: "\"스터디에도 보여 줘도 돼요?\"", bg: "consult", text: `${w}${jo(w, "이", "가")} 배치표를 사진으로 찍어 보냈다. "역량 하나에 경험 하나라고 하니까 뭘 빼야 할지 보여요. 스터디 친구들한테도 이 표를 보여 줘도 될까요?"`,
        choices: [{ t: "빈 표를 한 장으로 만들어 준다 (다음 달 행동력 −1)", eff: { ap: -1, stat: { career: 0.5, write: 0.3 } }, text: "역량 · 경험 · 문항 세 칸짜리 빈 표를 만들어 보냈다. 스터디 단체방에 올라갔다고 한다.", run: (s2) => mgRev(s2, 0.5) },
          { t: "지금 표를 끝까지 채우는 게 먼저라고 한다", eff: {}, text: "\"합격하고 나서 돌려요.\" 답장에 웃는 얼굴이 왔다." }] }; },
    ask(s) { const w = mgWho(s, (m) => m.f === "total" || m.f === "newgrad", "멘티");
      return { title: "\"쓸 경험이 없어요\"", bg: "consult", text: `${w}의 메시지다. "표를 채우다 보니 저는 쓸 만한 경험이 없는 것 같아요. 다들 인턴도 하고 공모전도 나갔는데요."`,
        choices: [{ t: "아르바이트 얘기부터 다시 물어본다 (스태미너 −3)", eff: { hp: -3, stat: { talk: 0.3 } }, text: "편의점 발주 얘기가 20분 만에 나왔다. 반복되는 작은 일도 사건이 있으면 경험이다." },
          { t: "오늘은 여기까지 하자고 한다 (멘탈 −1)", eff: { mental: -1 }, text: "표의 빈칸 세 개는 다음 주 숙제로 남았다." }] }; },
    news: "역량 하나에 경험 하나, 문항 하나를 처음으로 끝까지 맞춰 놓았다." },
  cs11: { job: "cs", kind: "pool", tag: "후배 검수",
    when: (s) => MT.ON && !!s.cs?.open && mgJr(s),
    head: () => "후배가 첨삭한 자소서가 올라왔다. 내보내기 전에 한 번 본다",
    card: () => ({ title: "후배가 먼저 물어 왔다", bg: "consult", text: "검수 메모를 받은 후배가 답했다. \"헛짚은 데를 보니까 제가 문장이 아니라 단어만 보고 있었네요. 다음 주에 제가 첨삭한 걸 옆에서 한 번만 같이 봐 주실 수 있을까요?\"",
      choices: [{ t: "한 건을 같이 본다 (다음 달 행동력 −1)", eff: { ap: -1, stat: { talk: 0.5, career: 0.4 } }, text: "후배 옆에 앉아 한 건을 끝까지 같이 봤다. 내가 왜 그 문장을 짚는지 말로 설명하는 건 처음이었다.", run: (s2) => mgRev(s2, 0.5) },
        { t: "검수 메모로 충분하다고 한다", eff: {}, text: "\"메모대로만 해도 돼요.\" 후배는 메모를 책상 앞에 붙여 두었다." }] }),
    ask: () => ({ title: "후배가 내보낸 첨삭", bg: "consult", text: "후배가 맡은 고객에게서 문의가 왔다. \"첨삭받은 대로 고쳤는데, 고친 문장이 오히려 더 어색한 것 같아요.\" 내가 놓친 코멘트다.",
      choices: [{ t: "내가 다시 봐서 보낸다 (스태미너 −4)", eff: { hp: -4 }, text: "문장 두 개를 다시 고쳐 보냈다. 후배에게는 어디가 달라졌는지 표시해 넘겼다." },
        { t: "후배에게 다시 보게 한다 (멘탈 −1)", eff: { mental: -1, stat: { talk: 0.2 } }, text: "후배가 한 시간 만에 고쳐 왔다. 이번에는 문장 전체를 읽고 짚었다." }] }),
    news: "후배가 단 첨삭 코멘트를 처음으로 검수했다." },
};
// mg_phase.js 를 맨 위에서 불러오면 읽는 순서가 꼬인다(화상과외 · 펫시팅과 같은 까닭) → 다 읽힌 뒤에 불러와 넣는다. 시험에서는 await CS.mgReady 뒤에 본다
// ── 12-20 cs8 환승 이직술(재미 재검토 5번 ②): 이직 상담 멘티나 '퇴사부터 하려 함'이 걸린 멘티(중고신입 · 이직)를 받은 달 끝에 사건 장면이 선다(한 해 한 번까지). 멘티 장부 스위치(CS_MENTEE_ON)가 켜져 있을 때만 ──
// 대성공 · 성공 → 그 멘티의 설득이 조금 쉬워진다(c.pb + CS8_MG.great · good. 다시 온 멘티가 "이번엔 내 말 듣는 거다?" 때 받는 값과 같은 꼴). 보통 · 아쉬움 · 건너뛰기는 지금 그대로. 저장 항목은 따로 없다.
export const CS8_MG = { great: 0.1, good: 0.05 };
let MGPm = null;
function mgEv8(s, c) { if (!MGPm || !MT.ON || !D.CS2_ON) return; const P = C2D.PEOPLE[c.pk], role = `${(P?.n || "").replace(/\s*이직$/, "")} ${C2D.JOBS[c.job]?.n || ""}`.trim(); MGPm.event(s, "cs8", { job: "cs", cid: c.id, n: c.nm || "", role }, s.year); }
const mg8Case = (s, d) => { const c2 = s.cs?.c2; return c2 ? [...(c2.cases || []), ...(c2.inbox || [])].find((x) => x.id === d?.cid) || null : null; };
const mg8Pb = (s, d, v, L) => { const c = mg8Case(s, d); if (!c || !v) return; c.pb = (c.pb || 0) + v; L.push(`${c.nm || d.n || "멘티"}: 설득이 조금 쉬워요`); };
MG_CS.cs8 = { job: "cs", kind: "ev", stat: "career", tag: "이직 고민", name: () => "환승 이직술",
  head: (s, d) => `${d.n || "멘티"}의 이직 고민`, sub: (s, d) => `${d.role ? d.role + " · " : ""}언제 지원하고, 언제 사표를 낼지 같이 정해야 한다.`,
  gain: "타이밍을 잘 잡아 주면 이 멘티의 설득이 조금 쉬워져요. 못 잡아도 지금보다 나빠지지 않아요. 건너뛰면 보통 결과예요.",
  ctx: (s, d) => ({ n: d.n || "", role: d.role || "" }),
  scene: (s, d) => { const n = d.n || "멘티"; return { title: `${n}의 이직 고민`, bg: "consult",
    text: `이직 상담을 맡은 ${jo(n, "이", "가")} 묻는다. "언제 지원하고, 언제 사표를 내야 할까요? 솔직히 내일이라도 그만두고 싶어요." 메모장에는 성과급 나오는 달과 마감 달이 적혀 있다.`,
    yes: "멘티의 달력을 펴고 같이 따져 본다", no: "원칙만 짧게 알려 준다", noText: "\"환승 이직이에요. 붙고 나서 내세요.\" 한 줄 답장을 보냈다." }; },
  great: (s, d, L) => mg8Pb(s, d, CS8_MG.great, L), good: (s, d, L) => mg8Pb(s, d, CS8_MG.good, L),
  said: (s, d, t) => ({ great: "공고 많은 달에 지원하고, 처우가 정해진 뒤 성과급까지 받고 사표를 내는 달력이 나왔다. 멘티가 달력을 사진으로 찍어 갔다.", good: "지원할 달은 정했다. 사표 낼 달은 처우를 보고 다시 정하기로 했다.", mid: "달력은 같이 봤는데 날짜가 자꾸 어긋났다. 원칙만 다시 적어 줬다.", fail: "달력이 엉켰다. 멘티는 \"일단 그만두고 생각할래요\"라며 전화를 끊었다." }[t] || ""),
  card(s, d) { const n = d.n || "멘티";
    return { title: "\"이 달력, 동기들한테도요\"", bg: "consult", text: `${n}의 메시지가 왔다. "달력에 지원 달이랑 사표 달을 적어 두니 마음이 놓여요. 회사 동기 단톡방에도 이 표 올려도 될까요?"`,
      choices: [{ t: "빈 달력 표를 만들어 준다 (다음 달 행동력 −1)", eff: { ap: -1, stat: { career: 0.4, write: 0.3 } }, text: "공고 시즌 · 성과급 · 처우 칸을 넣은 빈 달력을 보냈다. 단톡방에 올라갔다고 한다.", run: (s2) => mgRev(s2, 0.5) },
        { t: "지금은 상담에 집중하자고 한다", eff: {}, text: "\"합격하고 나서 올려요.\" 답장에 웃는 얼굴이 왔다." }] }; },
  ask(s, d) { const n = d.n || "멘티";
    return { title: "\"그냥 이번 달에 낼래요\"", bg: "consult", text: `${n}의 메시지다. "저 그냥 이번 달에 사표 내면 안 될까요? 너무 지쳐서요. 쉬면서 준비할게요."`,
      choices: [{ t: "퇴근 후 통화로 붙잡는다 (스태미너 −3)", eff: { hp: -3, stat: { talk: 0.3 } }, text: "한 시간 통화했다. '합격, 처우, 그다음 사표.' 세 줄을 메모장에 적게 했다." },
        { t: "본인 뜻에 맡긴다 (멘탈 −1)", eff: { mental: -1 }, text: "\"공백이 길어지면 꼭 연락 주세요.\" 답장은 오지 않았다." }] }; },
  news: "이직 멘티와 처음으로 지원 달과 사표 달을 같이 정했다.",
  demo: (s) => { const c = (s.cs?.c2?.cases || []).find((x) => x.f === "move"); return c ? { job: "cs", cid: c.id, n: c.nm || "멘티", role: "" } : { job: "cs", n: "민재", role: "5년 차 마케팅" }; } };
export const mgReady = import("./mg_phase.js").then((M) => { MGPm = M; for (const [k, v] of Object.entries(MG_CS)) M.reg(k, v); return true; }).catch(() => false);
