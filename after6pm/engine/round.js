// 회차 구조(12-03 대표 확정: 3년 갈림길). 첫 3년(27~30세, 36달)을 살고 3년 결산에서 고른다.
// - 첫 3년: 판 변화(wave.js)·파티룸 컨셉 위기(prwave.js) 없음, 연애·결혼 잠김(고백 직전까지만). 30세에 결산.
// - 등급: 역량·자산·인연 세 갈래를 1회차 표본 안의 순위 점수로 바꿔 1/3씩 더한 종합 순위(engine/grade_table.js). S 상위 5% · A 30% · B 60% · C.
// - 갈림길 가. 이어 간다(s.rdCont): 같은 인생으로 50세까지. 잠긴 것이 다 열리고 특성 하나를 고른다. 회차 수는 1 그대로.
// - 갈림길 나. 돌아간다: 등급에 따라 보상 하나 + 기억 하나를 골라 2회차(27세)로. 2회차는 처음부터 다 열려 있다. 다시 살기는 계정당 한 번(store.js restartUsed).
// - 3회차부터 특전: 안 가 본 길 조건 완화 · 판 변화 예고 더 일찍 · 지난 판 인연 한 명.
// - 예전 저장(s.ob 없음, 3월 시작): 11-26 규칙 그대로 만 5년(32세) 결산, 순자산 금액 등급(grades).
// - 더 예전 구조(11-23): 1회차 27~34세 '맛보기' 7년에 강제 결산. 이제 쓰지 않는다.
import * as GTB from "./grade_table.js";
import * as D from "./defs.js"; // 12-20 3·4회차 특전 스위치(R34_ON)·특전 카드 값. defs.js 는 아무것도 불러오지 않는다
export const RD = {
  start: 27, r1End: 30, r1End5: 32, end: 50,
  grades: [["S", 25000], ["A", 19000], ["B", 12000]], // 예전 저장(5년 결산) 전용: 5년 시점 순자산(만원) 이상. 아니면 C
  reward: { S: { cash: 3000, statUp: 3 }, A: { cash: 1500, statUp: 0 }, B: { cash: 500, statUp: 0 } }, // 더 예전 저장(7년 결산으로 끝낸 판)의 2회차 보상
  pick: { S: { cash: 2000, stat3: 4 }, A: { cash: 1000, stat3: 3 }, B: { cash: 500, stat3: 2 } }, // 12-03 돌아갈 때 보상 하나: 종잣돈 / 가장 많이 쓴 능력치 셋 +n / 특성 하나(등급과 상관없이 한 장). C는 B 보상
  r3: { reqCut: 10, preMore: 6, slot: 0 }, // 투잡 칸 +1 은 뺐다(대표 결정 11-23: 밸런스를 가장 크게 흔든다)
};
if (typeof process !== "undefined" && process.env?.RDB) Object.assign(RD, JSON.parse(process.env.RDB)); // 봇 시험용
export const roundOf = (s) => Math.max(1, s?.ng?.n || 1);
export const isR1 = (s) => roundOf(s) <= 1 && !!s?.rd && !s?.rdCont && !(typeof process !== "undefined" && process.env?.NOR1);
export const isR3 = (s) => roundOf(s) >= 3;
export const r1Yrs = (s) => (s?.ob ? 3 : 5); // 첫 판 결산까지 햇수(예전 저장은 5년)
export const r1Name = (s) => (s?.ob ? "3년" : "만 5년"); // 문구용: "연애는 3년 결산 뒤에 열려요"
export const endAgeOf = (s) => (isR1(s) ? (s?.ob ? RD.r1End : RD.r1End5) : RD.end);
export const loveOpen = (s) => !isR1(s); // 연애·결혼은 첫 3년이 지나면(이어 가기·2회차부터)
// 12-03 1회차 첫 3년(순위 판)에는 행동력 아이템(광고 +1 · 에너지 드링크)을 못 쓴다. 상점·설정 묶음이 이 이름으로 가져다 쓴다
export const rankLock = (s) => !!s?.ob && isR1(s) && (s?.t ?? 0) < 36; // 12-03 QA: 예전 저장(s.ob 없음)에는 걸지 않는다
export const atFork = (s) => !!s && s.ended === "age" && isR1(s) && !s.forkBack && !s.recorded; // recorded: 예전(7년 결산)에 이미 끝내고 기록한 판은 예전 결말 화면 그대로 // 갈림길에 서 있다(고르기 전)
export function pickOf(grade) { const g = grade === "C" || !RD.pick[grade] ? "B" : grade; return { ...RD.pick[g], as: g, rescued: grade === "C" }; }
export function gradeOf(nw) { for (const [g, v] of RD.grades) if (nw >= v) return g; return "C"; } // 예전 저장(5년 결산)의 순자산 등급
// 12-03 세 갈래 종합 순위: raw = { cap: 능력치 상위 3개 합, nw: 순자산, ppl: 인연 수 } → { sc, tot, top, g } (core.js rankNow 가 raw 를 만든다)
export const rankOf = (raw) => GTB.rankOf(raw);
export const GT = GTB.GT, AXIS_N = GTB.AXIS_N, setGradeTable = GTB.setGradeTable;
// 2회차 시작 보상: C는 구원의 손길로 B 보상
export function rewardOf(grade) { const g = grade === "C" || !RD.reward[grade] ? "B" : grade; return { ...RD.reward[g], as: g, rescued: grade === "C" }; }
// 3회차 특전
export const reqCut = (s) => (isR3(s) ? RD.r3.reqCut : 0);
export const preMore = (s) => (isR3(s) ? RD.r3.preMore : 0);
export const slotMore = (s) => (isR3(s) ? RD.r3.slot : 0);
// 12-20 3·4회차 특전 보강(대표 "가, 나, 다, 라 다해줘"). 스위치 D.R34_ON(기본 켬. 끄기: 봇 R34=0 · 주소 -r34off). 손잡이 시험: 봇 RD34='{"own":0.12}'
// 가. 지난 장부(3회차~): 같은 투잡을 다시 고르면 지난 인생의 제자·멘티·단골 가운데 몇 명이 첫해에 찾아온다(engine/r34.js)
// 나. 직접 뛴 돈 인정 +(4회차~): 파이어 목표를 깎을 때 직접 뛴 돈을 쳐 주는 몫 INV2.fire.own 0.08 → own
// 다. 투자 일기(3회차~): 지난 인생에서 본 투자 사건이면 장면 아래에 그때 고른 것과 결과 한 줄(engine/r34.js)
// 라. 검소한 습관(4회차~): 생활비 × frugal. '종잣돈' 특전(생활비 −7%)과 겹치면 둘을 합쳐 frugalCap 까지만
export const isR4 = (s) => roundOf(s) >= 4;
RD.r34 = { own: 0.11, frugal: 0.95, frugalCap: 0.9, back: { min: 3, max: 5, win: 12, late: 6, trust: 60, trial: 0.3 } };
if (typeof process !== "undefined" && process.env?.RD34) { const P = JSON.parse(process.env.RD34); for (const k of Object.keys(P)) { if (P[k] && typeof P[k] === "object") Object.assign(RD.r34[k], P[k]); else RD.r34[k] = P[k]; } }
export const r34On = () => !!D.R34_ON;
export const backOn = (s) => r34On() && isR3(s); // 가
export const diaryOn = (s) => r34On() && isR3(s); // 다
export const ownOf = (s, base) => (r34On() && isR4(s) ? Math.max(base, RD.r34.own) : base); // 나
export function thriftOf(s) { // 라: 생활비 배율(1 = 그대로)
  if (!r34On() || !isR4(s)) return 1;
  const seed = (s?.me?.perks || []).includes("p_seed") ? D.CARD("p_seed")?.m?.livingMult ?? 0.93 : 1;
  return Math.max(RD.r34.frugal, RD.r34.frugalCap / seed);
}
// 화면 글: 이번 회차에 따라오는 것(그 회차에 닿은 뒤에만 보여 준다)
export function perkList(n) {
  const L = [];
  if (n >= 3) L.push(["안 가 본 길", `판 변화에서 지난 인생에 안 가 본 길은 조건이 ${RD.r3.reqCut} 낮다`], ["업계 소식", `판 변화 소식이 ${RD.r3.preMore}달 먼저 들린다`], ["지난 판 인연", "지난 인생에서 가까웠던 사람 한 명과 아는 사이로 시작한다"]);
  if (n >= 3 && D.R34_ON) L.push(["지난 장부", "같은 투잡을 다시 고르면 지난 인생의 제자·멘티·단골이 첫해에 찾아온다"], ["투자 일기", "지난 인생에서 본 투자 사건이면 그때 고른 것과 결과가 한 줄 남아 있다"]);
  if (n >= 4 && D.R34_ON) L.push(["직접 뛴 돈 인정", "투잡으로 직접 번 돈이 파이어 목표를 조금 더 깎는다"], ["검소한 습관", `생활비 −${Math.round((1 - RD.r34.frugal) * 100)}% ('종잣돈'과 겹치면 합쳐서 −${Math.round((1 - RD.r34.frugalCap) * 100)}%까지)`]);
  return L;
}
