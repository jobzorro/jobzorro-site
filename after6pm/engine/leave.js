// 12-19 주인공 본인 육아휴직(대표 "회사는 육아휴직 1년, 대기업은 1년 · 공기업은 1년 6개월 · 스타트업은 6개월 만에 돌아간다, 돈도 그에 맞춰서")
// - 누가: 여자 주인공이 회사에 다니는 채로 아이를 낳으면 본인이 쉰다(남편은 쉬지 않는다). 회사에 안 다니면 휴직 없음. 남자 주인공 판은 아내가 쉰다(spouse.js, 기간은 아내 직장 갈래).
// - 기간(달): 대기업 12 · 금융 12 · 중견 12 · 공기업 18 · 스타트업 6 · 그 밖 12 · 임원(1년 계약)은 출산휴가 석 달만.
// - 돈(만 원, 물가 안 곱함 = 배우자 휴직·나라 지원금과 같은 관례. 바탕은 core.salary 그대로):
//     1~3달째 출산휴가: 월급 그대로 · 그 뒤 육아휴직 급여: 석 달 최대 250 → 석 달 최대 200 → 여섯 달 급여의 80%·최대 160 → 열두 달이 지나면 무급
//     대기업·금융은 육아휴직 첫 석 달(4~6달째)을 회사가 월급만큼 채워 준다. 공기업 16~18달째는 무급. 스타트업은 6달째에 끝난다.
// - 휴직 중: 회사 일 의무 0 · 회사 행동·회식·회사 느낌표·회사 사건·헤드헌터·겸업 발각·구조조정·희망퇴직 없음 · 직급 행동력 감소 없음(더 주지는 않는다). 투잡은 할 수 있다.
//     12월에 휴직 중이면 그해 평가가 없다(인상·성과급·승진 햇수·점수가 안 쌓인다).
// - 복직(마지막 휴직 달 마감): 성과를 다시 시작(스타트업 35 · 그 밖 50), 눈치 0, 대기업·금융·중견은 다음 연말 평가 B 이하(co.capB), 공기업은 불이익 없음. 회사 유형마다 복직 글이 다르다.
// 저장: s.co.leave = { from 첫 휴직 달, to 복직하는 달, k 그때 회사 유형, cid 그때 회사 } (복직하면 지운다) · s.co.lvN 휴직한 횟수 · s.co.lvY 12월에 휴직 중이라 평가가 없던 해. 없으면 휴직 아님(예전 저장 그대로).
// 난수: 안 쓴다. 스위치 D.BABY_LEAVE_ON(끄면 예전과 같다: 남편이 12달 쉰다).
import * as D from "./defs.js";
import { log, salary } from "./core.js";

export const LEAVE = {
  months: { big: 12, fin: 12, mid: 12, public: 18, startup: 6 }, def: 12, exec: 3, // 회사 유형별 달 수 · 그 밖 · 임원
  mat: 3, // 출산휴가(월급 그대로)
  steps: [[3, 250, 1], [6, 200, 1], [12, 160, 0.8]], // 육아휴직 몇 달째까지 · 상한(만) · 급여의 몇 배. 열두 달이 지나면 무급
  keep: { big: 3, fin: 3 }, // 회사 보전: 육아휴직 첫 몇 달을 월급 그대로
  back: { big: { perf: 50, capB: 1 }, fin: { perf: 50, capB: 1 }, mid: { perf: 50, capB: 1 }, public: { perf: 50 }, startup: { perf: 35 } }, // 복직 달 성과 · 다음 평가 B 이하
  lock: ["co_lunch", "co_project", "co_resume", "work_hard", "overtime", "office_chat", "company_dinner", "apply_job"], // 휴직 중 못 하는 회사 행동
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const working = (s) => !!s?.co && !(s.co.quit || s.co.fired);
const cidOf = (s) => s.co?.cid || "first";
// 휴직 기록(시작 전·중). 회사를 옮기거나 나왔으면 없는 것으로 본다
export const box = (s) => { const L = s?.co?.leave; return D.BABY_LEAVE_ON && L && typeof L === "object" && working(s) && (L.cid || "first") === cidOf(s) ? L : null; };
export const on = (s) => { const L = box(s); return !!L && s.t >= L.from && s.t < L.to; };
export const lockWhy = (s, id) => (LEAVE.lock.includes(id) && on(s) ? "휴직 중이에요" : null);
export const monthsFor = (s) => (D.RANKS[s.co?.rank]?.exec ? LEAVE.exec : LEAVE.months[s.co?.type] ?? LEAVE.def);
// 휴직 m 달째(1부터)에 들어오는 돈
export function payAt(k, m, sal) {
  if (m <= LEAVE.mat) return { amt: sal, label: "출산휴가 급여" };
  const q = m - LEAVE.mat; if (q <= (LEAVE.keep[k] || 0)) return { amt: sal, label: "육아휴직 급여" };
  const st = LEAVE.steps.find((x) => q <= x[0]); if (!st) return { amt: 0, label: "육아휴직 급여" };
  return { amt: Math.round(Math.min(st[1], sal * st[2])), label: "육아휴직 급여" };
}
// 이번 달 월급 대신 들어오는 돈(휴직 중이 아니면 null). core.js endMonth 의 월급 줄이 부른다
export function pay(s) { if (!on(s)) return null; const L = s.co.leave; return payAt(L.k, s.t - L.from + 1, salary(s)); }
// 가족·회사 화면 한 줄
export function statLine(s) { if (!on(s)) return ""; const L = s.co.leave, m = s.t - L.from + 1; return `${m <= LEAVE.mat ? "출산휴가" : pay(s).amt ? "육아휴직" : "무급 휴직"} · ${L.to - s.t}달 남음`; }

const PAY_N = {
  big: "다음 석 달은 회사가 월급만큼 채워 주고, 그 뒤 석 달 최대 200만 · 마지막 석 달 최대 160만",
  fin: "다음 석 달은 회사가 월급만큼 채워 주고, 그 뒤 석 달 최대 200만 · 마지막 석 달 최대 160만",
  mid: "석 달 최대 250만 · 다음 석 달 200만 · 그 뒤 160만",
  public: "석 달 최대 250만 · 다음 석 달 200만 · 그 뒤 여섯 달 160만 · 마지막 석 달은 무급",
  startup: "석 달 최대 250만",
};
// 아이가 태어난 달(kids.js birth, 여자 주인공 판): 다음 달부터 휴직. 알림 한 줄을 돌려준다. 회사에 안 다니거나 인수인계 중이면 휴직 없음
export function onBirth(s) {
  if (!D.BABY_LEAVE_ON || !working(s) || s.co.move) return "";
  const co = s.co, months = monthsFor(s), k = co.type;
  co.leave = { from: s.t + 1, to: s.t + 1 + months, k, cid: cidOf(s) };
  if ((co.waitPost ?? -1) > s.t) co.waitPost += months; // 대기발령은 쉬는 동안 멈춘다
  log(s, "출산휴가와 육아휴직에 들어갔다.", "work");
  if (months <= LEAVE.mat) return `출산휴가를 쓴다(${months}달). 그동안 월급은 그대로 나오고 회사 일은 쉰다`;
  return `출산휴가 석 달에 이어 육아휴직을 쓴다(모두 ${months}달). 석 달은 월급이 그대로 나오고, 그 뒤로는 육아휴직 급여가 들어온다: ${PAY_N[k] || PAY_N.mid}. 그동안 회사 일은 쉰다`;
}

const BACK_T = {
  big: (m) => `${m}달 만의 출근. 사원증은 그대로 찍히고 자리도 그대로다. 다만 맡던 일은 옆자리 동료 이름으로 돌아가고 있다. 인사 면담은 짧았다. "올해는 적응부터 하시죠."`,
  fin: (m) => `${m}달 만의 출근. 인사팀이 내민 종이에는 전에 있던 곳이 아니라 다른 본부 이름이 적혀 있다. 새 자리 모니터에는 실적표가 먼저 떠 있다. 숫자는 쉬는 동안에도 쉬지 않았다.`,
  mid: (m) => `${m}달 만의 출근. 자리는 그대로인데 모니터 옆 화분만 바뀌었다. 팀장이 커피를 건네며 말했다. "왔네. 이번 분기는 천천히 따라와요."`,
  public: (m) => `${m}달 만의 출근. 순환 배치로 부서가 바뀌어 있다. 새 자리 서랍에는 앞사람이 두고 간 업무 편람이 들어 있다. 호봉은 쉬기 전 그대로 이어진다. 누구도 왜 이렇게 오래 쉬었느냐고 묻지 않는다.`,
  startup: (m) => `${m}달 만의 출근. 자리는 그대로다. 일은 그대로가 아니다. 메신저에는 안 읽은 알림이 네 자리 숫자로 쌓여 있고, 내가 만들던 화면은 두 번 갈아엎어져 있다. 대표가 지나가며 말했다. "딱 맞춰 왔네요. 오늘 회의부터 들어와요."`,
};
function back(s, notes, scenes) {
  const co = s.co, L = co.leave, B = LEAVE.back[L.k] || LEAVE.back.mid, m = L.to - L.from;
  co.perf = B.perf; co.eye = 0; if (B.capB) co.capB = true; co.lvN = (co.lvN || 0) + 1; delete co.leave;
  const tail = `성과 ${B.perf}에서 다시 시작${B.capB ? " · 다음 연말 평가 B 이하" : ""}`;
  scenes.push({ kind: "story", tag: "회사", title: "복직", text: `${(BACK_T[L.k] || BACK_T.mid)(m)} (${tail})`, choices: [{ t: "계속", eff: {}, text: "" }] });
  notes.push(`휴직이 끝났다 · ${tail}`);
  log(s, "휴직을 마치고 회사로 돌아갔다.", "work");
}
// 휴직 중인 달의 회사 처리(core.js companyMonth 가 맨 위에서 부르고 나머지를 건너뛴다)
export function month(s, notes, scenes) {
  const co = s.co, L = co.leave;
  co.eye = clamp((co.eye || 0) - 2, 0, 100); // 회사에 없으니 눈치는 식는다
  if (s.cal === 12) { co.lvY = s.year; notes.push("휴직 중이라 올해 연말 평가는 없다"); } // lvY: 연말 결산 화면의 평가 줄(yearend.js)
  if (s.t + 1 >= L.to) back(s, notes, scenes);
}
// 12-20 대표 지시 "휴직 들어갈 때, 좋다 육아와 투잡에 집중해야겠다! 라고 말하는 이벤트": 휴직 첫날 아침 장면(core.js monthStart 가 부른다. 난수 안 씀)
//   여자 주인공 = 휴직 첫 달(co.leave.from) 머리에 한 번(co.leave.hi 로 표시) · 남자 주인공 = 육아휴직을 쓰기로 고른 다음 달 머리에 한 번(flags.parental_leave: '육아휴직 고민' 1년 · '육아휴직은 누가?' 내가 쓴다).
//   몇 번째 휴직인지(여자 = 마친 휴직 lvN + 1 · 남자 = 이 장면을 본 적이 있나 seen.lv_hi)로 글이 조금 다르다. 고르는 것: 아이(가족 +5 · 멘탈 +2) · 투잡(다음 달 행동력 +1 · 스태미너 −2). 휴직 규칙은 그대로
const HI_TX = {
  F: [
    (m) => `알람이 울리지 않는 아침이다. 출입증은 서랍 속에 있다. 메신저도 조용하다. 옆에서 아기가 작게 뒤척인다. 앞으로 ${m}, 회사 일은 쉰다.`,
    (m) => `두 번째 휴직의 첫 아침. 이번엔 하루가 어떻게 흘러갈지 안다. 젖병 소독기 버튼은 손이 먼저 찾는다. 큰아이가 동생 이불을 덮어 주겠다며 낑낑댄다. 앞으로 ${m}.`,
    (m) => `또 휴직 첫날이다. 현관의 작은 신발이 또 늘었다. 아침은 전쟁인데, 이제 전쟁에도 순서가 있다. 등원, 밥, 수유. 앞으로 ${m}.`,
  ],
  M: [
    () => `휴직 첫날 아침. 셔츠 대신 수유 쿠션을 들었다. 회사 메신저 알림은 꺼 두었다. 아기가 내 손가락을 꽉 쥔다. 생각보다 힘이 세다.`,
    () => `두 번째 휴직의 첫 아침. 기저귀 가방 싸는 데 이제 3분이면 된다. 지난번엔 30분이 걸렸다. 유모차 바퀴 소리만 들어도 어디가 덜컹거리는지 안다.`,
  ],
};
export function hello(s, push = true) { /* push false = 시험 주소용(줄에 넣지 않고 돌려만 준다) */
  if (!D.BABY_LEAVE_ON || !s || s.over || s.ended) return null;
  const L = box(s), sjOn = (s.sj?.active || []).length > 0; let g = null, n = 0, m = 0;
  if (L && s.t === L.from && !L.hi) { L.hi = 1; g = "F"; n = s.co.lvN || 0; m = L.to - L.from; m = m === 3 ? "석 달" : `${m}달`; }
  else if (!L && s.me?.gender !== "F" && working(s) && s.flags?.parental_leave === s.t - 1 && s.seen?.lv_hi !== s.t) { g = "M"; n = s.seen?.lv_hi != null ? 1 : 0; }
  if (!g) return null;
  const T = HI_TX[g], body = T[Math.min(n, T.length - 1)](m);
  const sc = { kind: "event", tag: "가족", id: "lv_hi", title: "휴직 첫날 아침", pace: "keep", text: `${body}\n\n창문을 열고 숨을 크게 들이마셨다. "좋다! 육아와 투잡에 집중해야겠다!"\n\n그래도 이번 휴직, 마음을 먼저 둘 곳은?`,
    choices: [{ t: "아이 곁에 마음을 둔다", eff: { family: 5, mental: 2 }, text: (s.fam?.kids?.length || 0) >= 2 ? "투잡 알림은 꺼 두었다. 큰아이와 작은아이 사이에 누워 낮잠을 같이 잤다. 셋 다 코를 골았다." : "투잡 알림은 꺼 두었다. 아기 낮잠 시간에 같이 잤다. 둘 다 코를 골았다." },
      { t: sjOn ? "낮잠 시간은 투잡에 쓴다" : "낮잠 시간에 투잡을 알아본다", eff: { ap: 1, hp: -2 }, text: sjOn ? "아기가 잠든 40분. 노트북을 무릎에 올렸다. 키보드 소리를 죽이느라 손끝에 힘이 들어갔다." : "아기가 잠든 40분. 휴대폰으로 투잡 후기를 읽었다. 저장한 글이 열두 개가 됐다." }] };
  s.seen = s.seen || {}; s.seen.lv_hi = s.t;
  if (push) (s.sceneQ = Array.isArray(s.sceneQ) ? s.sceneQ : []).push(sc);
  return sc;
}
// 시험용(kids.js demo → #auto18-wed-kid_leave · kid_back): 지금 바로 휴직을 시작한다 / 복직 장면을 만든다
export function demo(s, kind) {
  if (!working(s)) return null;
  if (kind === "back") { s.co.leave = { from: s.t - monthsFor(s) + 1, to: s.t + 1, k: s.co.type, cid: cidOf(s) }; const sc = [], nt = []; month(s, nt, sc); return sc[0] || null; }
  const ln = onBirth(s); if (s.co.leave) { s.co.leave.from = s.t; s.co.leave.to = s.t + monthsFor(s); } const hi = hello(s, false); /* 12-20 휴직 첫날 아침도 이어서 */ return ln ? [{ kind: "story", tag: "회사", title: "휴직", text: ln, choices: [{ t: "계속", eff: {}, text: "" }] }, hi].filter(Boolean) : null;
}
