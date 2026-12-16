// 구매대행 '낮의 일'(12-12 대표 지시: "본업으로 안 가면 힘든 게 맞다 · 본업이면 쉬운데 아니면 힘든 일을 넣어 계속 본업으로 넘어갈 마음이 들게 · 본업으로 가면 더 큰 길이 열리는 느낌")
// - 세관·매장·박람회처럼 평일 낮에만 되는 일이 주문 대행형부터 가끔 온다.
//   회사를 다니면: 장면에서 고른다 — 반차(다 받지만 최근 1년에 낼수록 회사 성과·팀장 호감이 더 깎인다) · 점심시간에 뛴다(판정, 절반만) · 못 간다(놓친 돈이 장부에 쌓인다).
//   같은 일이 여덟 해 안에 또 오면 장면 대신 알림 한 줄(못 갔다).
//   회사를 나왔으면: 장면 없이 다녀온다. 더 자주 오고 다 받는다.
// - 놓친 낮이 쌓이면 '못 간 낮' 장면이 뜬다. 직접 매입형부터 비상금 여섯 달치가 있으면 그 자리에서 본업으로 갈 수 있다(core.js full_ev).
// - 본업 길: 나온 뒤 네 번 커진다(평일 오전 열 시 → 컨테이너 한 대 → 먼저 찾아온 브랜드 → 지도의 핀). 거래처는 내가 낮에 돌아 더 맡고 더 남는다.
// 저장: B.dy = { n 놓친 횟수, lost 놓친 돈, got 낮에 받은 횟수, sum 그 돈, half [반차 낸 달…], seen { 일: 달 }, t 마지막 달, ask 물어본 횟수, askN 그때의 놓친 횟수, askT, ft 나온 달, fs 본업 길 단계 }
// 숫자는 모두 여기(만원 × 물가). 봇 시험: BYDAY=0 끄기 · BYD=JSON 덮어쓰기
import { addMoney, log, won, monthlySpend, quitReady, mod, jo } from "../core.js";
import { bossN } from "../coseat.js";
import { waiting } from "../hard40.js";
const nar = (t) => String(t || "").replace(/(\{[^{}]+\})?("[^"\n]*")/g, (m, tag, q) => (tag ? m : "{지문}" + q)); // 담당자·세관 사람의 말은 바탕 글로(엉뚱한 인물 말풍선 막기)
const narSc = (q) => { q.text = nar(q.text); for (const c of q.choices) { c.text = nar(c.text); for (const k of ["ok", "ng"]) if (c[k]) c[k].text = nar(c[k].text); } return q; };
const ENV = typeof process !== "undefined" ? process.env || {} : {};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const BY_DAY = { on: ENV.BYDAY !== "0",
  k: 0.5, good: 1, // 걸린 돈 배율 · 박람회에서 좋은 후보를 주나
  p: 0.2, gap: 4, again: 96, // 회사를 다닐 때: 달마다 확률 · 쉬는 달 · 같은 일이 다시 장면으로 뜨기까지
  fp: 0.4, // 나온 뒤: 달마다 확률
  half: [3, 2], halfUp: 2, // 반차: 회사 성과 · 팀장 호감(최근 1년에 낸 횟수마다 halfUp 씩 더)
  lunch: 0.5, dc: [0, 0, 50, 75, 95], // 점심시간: 받는 몫 · 단계별 말빨 기준
  star: 0.03, ask: { every: 4, gap: 18, max: 5, mode: 3, emer: 6 },
  pas: 0.3, self: 3, per: 1, // 나온 뒤 내가 직접 맡는 거래처 · 거래처 한 곳 이익 배율
  stg: [{ mo: 2, mode: 2 }, { mo: 10, mode: 3, buy: 0.92 }, { mo: 24, mode: 4, per: 1.1 }, { mo: 44, mode: 4, dl: 12, per: 1.06 }] }; // 12-12 봇 100판: 배율을 다 빼면 본업이 병행보다 나빴다(파이어 7% · 28%). per 0.05 차이에 본업 파이어가 30%p 넘게 움직인다(저절로 들어오는 돈 문턱). 조심
if (ENV.BYD) { const o = JSON.parse(ENV.BYD); for (const k of Object.keys(o)) BY_DAY[k] = o[k]; if (o.sg !== undefined) for (const g of BY_DAY.stg) if (g.per) g.per = 1 + (g.per - 1) * o.sg; }
const emp = (s) => !(s.co?.quit || s.co?.fired);
const pi = (s) => s.pi || 1;
export const dy = (B) => { const d = (B.dy = B.dy || {}); for (const k of ["n", "lost", "got", "sum", "ask", "askN", "fs"]) if (!Number.isFinite(d[k])) d[k] = 0; d.half = d.half || []; d.seen = d.seen || {}; return d; };
export const halfN = (s) => (s.buying?.dy?.half || []).filter((t) => s.t - t < 12).length; // 최근 1년에 낸 반차
const fsOf = (s) => (BY_DAY.on && !emp(s) ? s.buying?.dy?.fs || 0 : 0);
// 거래처: 회사를 다니면 기본값 그대로, 나왔으면 내가 낮에 돈다
export const selfDl = (s, base) => (BY_DAY.on && !emp(s) ? BY_DAY.self : base);
export const perX = (s) => { if (!BY_DAY.on || emp(s)) return 1; let x = BY_DAY.per; for (let i = 0; i < fsOf(s); i++) x *= BY_DAY.stg[i].per || 1; return x; };
export const pasX = (s, base) => (BY_DAY.on && !emp(s) ? BY_DAY.pas : base); // 저절로 들어오는 몫: 내가 낮에 직접 도는 거래처는 쉬면 멈추는 돈이라 덜 친다
export const buyX = (s) => { let x = 1; for (let i = 0; i < fsOf(s); i++) x *= BY_DAY.stg[i].buy || 1; return x; }; // 컨테이너로 들이면 들이는 값이 내려간다

// 낮의 일. v: 단계(주문 대행형 · 직접 매입형 · 수입 유통사)마다 걸린 돈
const DAYS = [
  { k: "cus", from: 2, v: [30, 60, 110], n: "세관 서류", t: "세관은 여섯 시에 닫는다",
    x: "화요일 오후 두 시, 회의실. 모르는 번호로 문자가 왔다. 세관이다. 원본 서류를 오늘 안에 창구로 가져오면 바로 풀어 주고, 아니면 다음 주로 넘긴단다. 창구는 여섯 시에 닫고, 나는 여섯 시에 퇴근한다.",
    half: "{팀장}에게 병원에 간다고 했다. 세관 창구까지 한 시간, 서류 확인은 4분. 물건은 그날 풀렸다.", ok: "점심도 거르고 택시로 다녀왔다. 반은 오늘 풀렸고 반은 다음 주로 넘어갔다.", ng: "창구 앞 대기표가 31번이었다. 한 시에 회사로 돌아왔다. 서류는 아직 가방에 있다.", miss: "회의는 네 시 반에 끝났다. 물건은 일주일을 더 서 있었고, 기다리던 고객 몇이 취소했다.",
    note: "세관 서류 전화를 회의 중에 받지 못했어요", f: ["세관 창구에 오전 열 시에 다녀왔어요. 앞에 아무도 없었어요", "서류를 내자 그 자리에서 풀렸어요. 점심 전에 다 보냈어요"] },
  { k: "shop", from: 2, v: [45, 110, 220], n: "매장 전화", t: "두 시에 온 전화",
    x: "부재중 전화 세 통. 동네 편집 매장 담당자다. \"이번 주 매대가 하나 비어요. 오늘 낮에 견본 들고 오실 수 있어요?\" 문자가 온 시각은 두 시, 내가 읽은 시각은 여섯 시 십 분이다.",
    half: "반차를 내고 견본 상자를 들고 갔다. 담당자가 그 자리에서 수량을 적었다.", ok: "점심시간에 견본만 놓고 뛰어나왔다. 담당자가 매대의 반을 내줬다.", ng: "담당자도 점심을 먹으러 나가고 없었다. 견본에 명함을 끼워 두고 왔다. 연락은 안 왔다.", miss: "여섯 시에 다시 걸었다. 신호만 갔다. 그 매대에는 다른 가게 물건이 들어갔다.",
    note: "매장 담당자가 낮에 전화했는데 퇴근하고 봤어요. 자리는 다른 가게로 갔어요", f: ["매장에서 전화가 와서 한 시간 뒤에 견본을 들고 갔어요. 매대 하나를 받았어요", "오전에 매장 세 곳을 돌았어요. 담당자가 먼저 커피를 내줬어요"] },
  { k: "fair", from: 2, v: [20, 50, 90], cand: 1, n: "도매 박람회", t: "박람회는 수요일에 열린다",
    x: "해외 공방들이 모이는 도매 박람회. 수요일부터 금요일까지, 열 시에서 다섯 시. 일반인이 모르는 물건이 첫날에 다 나간다. 달력에는 수요일 열 시에 주간 회의가 있다.",
    half: "수요일 오후에 들어갔다. 구석 부스에서 아직 아무도 안 파는 물건을 찾았다.", ok: "점심시간 사십 분 동안 한 줄만 훑었다. 명함 다섯 장을 얻었다.", ng: "입구 줄이 길었다. 전시장 안은 못 보고 안내 책자만 들고 왔다.", miss: "토요일에 후기를 읽었다. 좋은 부스는 첫날 오전에 계약이 끝났다고 한다.",
    note: "평일에 열린 도매 박람회를 못 갔어요. 좋은 물건은 첫날 다 나갔대요", f: ["박람회 첫날 문 열 때 들어갔어요. 아무도 안 파는 물건을 찾았어요", "박람회에서 공방 주인과 점심을 먹었어요. 새 물건을 먼저 보여 줬어요"] },
  { k: "org", from: 2, v: [60, 120, 200], n: "단체 주문 설명회", t: "설명회는 평일 세 시",
    x: "학교에서 수업용 물건을 한꺼번에 산다고 한다. 한 건이 내 한 달 주문보다 크다. 조건은 하나, 목요일 세 시 설명회에 직접 올 것. 목요일 세 시에 나는 보고서를 쓰고 있을 예정이다.",
    half: "설명회에 온 사람은 셋이었다. 규격표를 그 자리에서 고쳐 냈고, 사흘 뒤 선정 문자가 왔다.", ok: "점심시간에 미리 가서 담당 선생님을 만났다. 절반은 내 쪽으로 돌려줬다.", ng: "담당 선생님은 수업 중이었다. 서류만 두고 왔고, 직접 온 곳이 가져갔다.", miss: "서류는 저녁에 메일로 보냈다. \"설명회에 안 오신 분은 제외됐습니다.\" 답은 한 줄이었다.",
    note: "평일 세 시 설명회에 못 가서 단체 주문을 놓쳤어요", f: ["세 시 설명회에 다녀왔어요. 단체 주문을 받았어요", "학교 담당자가 작년에 온 사람이라며 먼저 연락했어요. 단체 주문을 받았어요"] },
  { k: "truck", from: 3, v: [0, 70, 120], fee: 20, n: "입고 트럭", t: "트럭은 열 시에 온다",
    x: "창고 앞에 트럭이 섰다는 전화가 왔다. 오전 열 시. 상자를 세고 서명할 사람이 있어야 내린단다. 나는 회사 책상 앞이고, 창고까지는 한 시간 반이다.",
    half: "반차를 쓰고 달려갔다. 상자 셋이 젖어 있는 것을 서명하기 전에 찾았다. 물어낸 쪽은 운송 회사였다.", ok: "점심시간에 맞춰 달라고 사정했다. 기사님이 반만 내려 주고 갔다.", ng: "도착하니 트럭은 떠나고 없었다. 다음 배차는 일주일 뒤다.", miss: "트럭은 돌아갔다. 보관료가 붙었고, 일주일 동안 팔 물건이 없었다.",
    note: "입고 트럭이 오전에 왔다가 돌아갔어요. 보관료가 붙었어요", f: ["입고 트럭을 직접 맞았어요. 젖은 상자를 서명 전에 찾았어요", "오전에 들어온 상자를 오후에 다 올렸어요. 저녁에 주문이 붙었어요"] },
  { k: "rep", from: 3, v: [0, 90, 260], n: "브랜드 담당자 방문", t: "하루만 머무는 사람",
    x: "해외 브랜드 담당자가 서울에 하루 들른다. 비는 시간은 금요일 한 시부터 네 시까지. \"저녁은 비행기예요.\" 공급가를 얼굴 보고 얘기할 수 있는 날이 일 년에 하루다.",
    half: "호텔 로비에서 세 시간을 얘기했다. 공급가 표의 숫자 두 개가 바뀌었다.", ok: "점심시간에 호텔까지 뛰어가 이십 분을 얘기했다. 다음 물량의 값만 깎았다.", ng: "길이 막혔다. 로비에 도착하니 그 자리에 다른 수입상이 앉아 있었다.", miss: "\"다음에 봬요.\" 메일 한 줄을 남기고 담당자는 떠났다. 그날 다른 수입상과 점심을 먹었다고 한다.",
    note: "서울에 하루 들른 브랜드 담당자를 못 만났어요. 다른 수입상이 만났대요", f: ["브랜드 담당자와 창고를 같이 돌았어요. 공급가를 깎았어요", "담당자가 비행기 시간까지 내 창고에 있다가 갔어요. 다음 물량을 좋은 값에 잡았어요"] },
];
const valOf = (s, e) => Math.round((e.v[clamp((s.buying.mode || 2) - 2, 0, 2)] || e.v[2]) * BY_DAY.k * pi(s));
const pay = (s, v) => { v = Math.round(v); if (v <= 0) return 0; const B = s.buying; s.cash += v; addMoney(s, "inc", "구매대행 수입", v); B.mRev = (B.mRev || 0) + v; return v; };
const cost = (s, v) => { v = Math.round(v); if (v <= 0) return 0; const B = s.buying; s.cash -= v; addMoney(s, "exp", "구매대행 비용", v); B.mCost = (B.mCost || 0) + v; return v; };
const star = (B, v) => { B.rating = clamp(B.rating + v, 3, 5); };

// '못 간 낮' 장면: 놓친 낮이 네 번 쌓일 때마다(열여덟 달 쉼, 한 판 다섯 번). 글은 일어난 일만 적는다
const ASK = [
  (d) => `밤 열한 시, 달력에 못 간 낮을 검은 펜으로 칠해 봤다. ${d.n}칸이다. 옆에 값을 적었더니 ${won(d.lost)}이 나왔다.\n\n모두 근무 시간이었다.`,
  (d) => `창고 옆 칸을 쓰는 수입상이 묻는다. "낮에는 왜 한 번도 안 보여요?" 회사에 있다고 하니 고개를 끄덕인다. "그럼 좋은 물건은 저희가 가져갈게요."\n\n농담이었는데 웃지 못했다. 못 간 낮은 ${d.n}번, ${won(d.lost)}.`,
  (d, bn) => `회의실 창밖으로 컨테이너 트럭이 지나간다. ${jo(bn, "은", "는")} 다음 분기 계획을 말하고, 나는 창고 문 여는 시각을 생각한다.\n\n회의록 귀퉁이에 적어 둔 숫자: 못 간 낮 ${d.n}번, ${won(d.lost)}.`,
  (d) => `내가 놓친 매대에 다른 가게 물건이 놓여 있다. 같은 물건, 같은 상자. 그쪽 주인은 매일 아침 그 매장에 들른다고 한다.\n\n물건이 아니라 낮이 달랐다. 지금까지 ${d.n}번, ${won(d.lost)}.`,
  (d) => `반차 신청서를 쓰다가 멈췄다. 사유 칸에 적을 말이 떨어졌다. 병원, 은행, 집수리. 이미 다 썼다.\n\n못 간 낮이 ${d.n}번, ${won(d.lost)}. 사유는 늘 하나였다.`,
];
const askOk = [null, (s) => s.buying.mode >= 3, (s) => s.buying.mode >= 3, null, (s) => (dy(s.buying).half.length > 0)]; // 창고가 있을 때 · 반차를 낸 적이 있을 때만 맞는 글
const askText = (s, d) => { let i = Math.max(0, d.ask - 1) % ASK.length; for (let g = 0; g < ASK.length && askOk[i] && !askOk[i](s); g++) i = (i + 1) % ASK.length; return ASK[i](d, bossN(s)); };
export function askScene(s) {
  const B = s.buying, d = dy(B), A = BY_DAY.ask, have = s.cash + s.invest, mo = Math.max(1, monthlySpend(s)), m = Math.floor(have / mo), x = s.yearX || 0;
  const barred = mod(s, "quitLock", false) && !quitReady(s).ok, go = (B.mode || 0) >= A.mode && m >= A.emer && !barred; // 선퇴사 금지 성향은 환승 조건을 채워야 나온다
  const num = `(비상금은 생활비 ${Math.min(m, 999)}달 치${x >= 0.05 ? ` · 지난 결산의 투잡 이익은 연봉의 ${x.toFixed(1)}배` : ""})`;
  const sc = { kind: "event", tag: "구매대행", title: "못 간 낮", bg: "desk", byAsk: d.ask, text: `${askText(s, d)}\n\n${num}`, best: [] };
  if (!go) return { ...sc, onChoose: "by_dayq", choices: [
    { t: (B.mode || 0) < A.mode ? "장부를 한 번 더 펴 본다" : "창고 열쇠를 한번 만져 본다", eff: { mental: 2 }, text: (B.mode || 0) < A.mode ? "아직은 상자 몇 개짜리 가게다. 내 창고가 생기면 그때 다시 세어 보기로 했다." : m < A.emer ? "통장이 아직 얇다. 생활비 여섯 달 치를 먼저 모으기로 했다." : "선퇴사는 안 하기로 정해 둔 사람이다. 투잡이 연봉을 넘는 해까지 기다리기로 했다." },
    { t: "내일 출근 준비를 한다", eff: {}, text: "알람을 여섯 시 반에 맞췄다. 검은 칸은 다음 달에도 생길 것이다." }] };
  return { ...sc, onChoose: "full_ev", fullJob: "buying", choices: [
    { t: "회사를 나와 낮에 일한다", eff: {}, text: `사직서를 냈다. 마지막 달까지 인수인계는 깔끔하게. ${x >= 1 ? "" : "연봉만큼 벌던 건 아니다. 대신 낮이 생긴다. "}월급은 끊기고, 세관 창구가 문 여는 시각에 갈 수 있다.` },
    { t: "아직은 병행한다", eff: { mental: 2 }, text: "월급날을 세어 봤다. 한 해만 더 다니며 모으기로 했다. 퇴사 버튼은 회사 화면에 늘 있다." }] };
}

// 본업 길 네 장면(나온 뒤). 이미 일어난 일로만 적는다
const STG = [
  { t: "평일 오전 열 시", b: "창구 문이 열린다", x: "세관 창구에 내 앞으로 두 사람이 있다. 회사 다닐 때 한 달을 끌던 서류가 이십 분 만에 끝났다.\n\n돌아오는 길에 매장 두 곳에 들렀다. 담당자들이 같은 말을 했다. \"낮에도 오시네요?\" 네. 이제 낮에도 옵니다.", r: "별점 +0.05 · 거래처를 내가 직접 돌아요" },
  { t: "컨테이너 한 대", b: "문을 연다", x: "지금까지는 상자로 셌다. 오늘은 컨테이너로 센다. 봉인을 끊고 문을 여니 끝이 안 보인다.\n\n퇴근하고 밤 열한 시에 한 건씩 넣던 주문이 떠올랐다. 그때 일 년 치가 이 안에 다 들어 있다.", r: "한 번에 들여와 매입 값이 8% 내려갔어요" },
  { t: "먼저 찾아온 브랜드", b: "악수를 한다", x: "창고 앞에 낯선 차가 섰다. 해외 브랜드의 본사 사람이다. 삼 년 전 내 메일에 답을 안 하던 곳이다.\n\n\"국내에서 직접 매장을 도는 수입사를 찾고 있습니다. 다들 사장님 이름을 말하더군요.\" 이번에는 계약서를 그쪽이 들고 왔다.", r: "거래처 한 곳에서 남는 돈이 10% 늘었어요" },
  { t: "지도의 핀", b: "핀을 하나 더 꽂는다", x: "사무실 벽에 전국 지도를 붙였다. 납품하는 매장마다 핀을 꽂으니 바다 건너 섬까지 닿았다.\n\n새 직원이 묻는다. \"처음엔 어디서 시작하셨어요?\" 자취방 책상이라고 하니 안 믿는 눈치다.", r: "거래처 한 곳에서 남는 돈이 6% 늘었어요 · 명성 +3" },
];
export const stgScene = (i) => ({ kind: "story", tag: "본업 길", title: STG[i].t, text: `${STG[i].x}\n\n(${STG[i].r})`, bg: "dealing", once: "big", pace: "keep", choices: [{ t: STG[i].b, eff: {}, text: "" }] });

// 달 마감(buying.js month 8 앞). good(): 좋은 후보 하나를 더해 주는 함수
export function month(s, r, notes, scenes, good) {
  if (!BY_DAY.on) return; const B = s.buying; if (!B || B.mode < 2) return;
  const d = dy(B), free = () => !scenes.some((x) => x.kind === "event");
  if (emp(s)) {
    delete d.ft; if (waiting(s)) return; // 대기발령 중에는 회의실도 반차도 없다
    const A = BY_DAY.ask;
    if (!s.co?.move && s.cal !== 12 /* 나가기로 한 달 · 결산이 본업을 묻는 달은 쉰다 */ && d.ask < A.max && d.n - d.askN >= A.every && s.t - (d.askT ?? -99) >= A.gap && free()) { d.ask++; d.askN = d.n; d.askT = s.t; scenes.push(narSc(askScene(s))); return; }
    if (s.t - (d.t ?? -99) < BY_DAY.gap || !r.chance(BY_DAY.p)) return;
    const L = DAYS.filter((e) => B.mode >= e.from), nw = L.filter((e) => s.t - (d.seen[e.k] ?? -999) >= BY_DAY.again);
    if (nw.length && free()) { const e = r.pick(nw); d.t = s.t; d.seen[e.k] = s.t; scenes.push(narSc(dayScene(s, e))); return; }
    const e = r.pick(L), v = valOf(s, e); d.t = s.t; d.n++; d.lost += v; if (e.fee) cost(s, e.fee * pi(s)); star(B, -BY_DAY.star);
    notes.push(`구매대행: ${e.note}. 약 ${won(v)}을 놓쳤어요(못 간 낮 ${d.n}번째).`); return;
  }
  // 회사를 나온 뒤
  if (d.ft == null) d.ft = s.t;
  const G = BY_DAY.stg[d.fs], mo = s.t - d.ft;
  if (G && mo >= G.mo && B.mode >= G.mode && (B.dl || 0) >= (G.dl || 0) && !scenes.some((x) => x.kind === "event" || x.kind === "story")) {
    const i = d.fs++; if (i === 0) star(B, 0.05); if (i === 3) s.fame = (s.fame || 0) + 3; scenes.push(narSc(stgScene(i))); log(s, `구매대행 본업: ${STG[i].t}`, "work"); }
  if (!r.chance(BY_DAY.fp)) return;
  const e = r.pick(DAYS.filter((q) => B.mode >= q.from)), v = pay(s, valOf(s, e) * r.range(0.9, 1.2)); d.got++; d.sum += v; star(B, 0.01);
  if (e.cand && good && BY_DAY.good) good();
  notes.push(`구매대행: ${e.f[d.got % e.f.length]}(+${won(v)}).`);
}
export function dayScene(s, e) {
  if (typeof e === "string") e = DAYS.find((q) => q.k === e) || DAYS[0];
  const B = s.buying, v = valOf(s, e), n = halfN(s), H = BY_DAY.half, u = n * BY_DAY.halfUp; s._byDay = { k: e.k, v, n };
  return { kind: "event", tag: "평일 낮", bg: "desk", title: e.t, text: `${e.x}\n\n(걸린 돈 약 ${won(v)})`, onChoose: "by_day", best: [], choices: [
    { t: `${n ? `또 반차를 낸다(1년 새 ${n + 1}번째)` : "반차를 낸다"} · 회사 성과 −${H[0] + u} · ${bossN(s)} 호감 −${H[1] + u}`, eff: {}, text: `${e.half.split("{팀장}").join(bossN(s))}${n >= 2 ? ` ${jo(bossN(s), "은", "는")} 이번에는 이유를 묻지 않았다. 그게 더 무섭다.` : ""}` },
    { t: "점심시간에 뛰어갔다 온다", check: { stat: "talk", dc: BY_DAY.dc[clamp(B.mode, 2, 4)] }, ok: { text: e.ok, eff: {} }, ng: { text: e.ng, eff: { mental: -3 } } },
    { t: "자리를 못 비운다", eff: {}, text: e.miss }] };
}
export const demo = { day: (s) => narSc(dayScene(s, "shop")), ask: (s) => narSc(askScene(s)), road: () => narSc(stgScene(2)) }; // 시험 주소(화면 buying_ui.js)
export const choose = {
  by_day(s, r, i, ok, good) {
    const B = s.buying, d = dy(B), E = s._byDay || {}, e = DAYS.find((q) => q.k === E.k) || DAYS[0], v = E.v || valOf(s, e), out = [];
    const lose = (x, w) => { x = Math.round(x); d.n++; d.lost += x; out.push(`${w} 약 ${won(x)}(못 간 낮 ${d.n}번째)`); };
    if (i === 0) { const n = E.n ?? halfN(s), u = n * BY_DAY.halfUp, a = BY_DAY.half[0] + u, b = BY_DAY.half[1] + u; d.half = [...d.half.filter((t) => s.t - t < 12), s.t]; s.co.perf = clamp(s.co.perf - a, 0, 100); s.co.boss = clamp(s.co.boss - b, 0, 100); out.push(`구매대행 수입 +${won(pay(s, v))}`, `회사 성과 −${a} · ${bossN(s)} 호감 −${b}`); star(B, 0.02); if (e.cand && good && BY_DAY.good) out.push(good() ? "새 후보 하나를 찾았어요. 아이템에서 골라요" : "후보 네 자리가 이미 다 차 있어 명함만 받아 왔어요"); }
    else if (i === 1 && ok) { out.push(`구매대행 수입 +${won(pay(s, v * BY_DAY.lunch))}`); lose(v * (1 - BY_DAY.lunch), "놓친 돈"); s.hp = clamp(s.hp - 6, 0, s.hpMax); out.push("스태미너 −6"); }
    else { if (i === 1) { s.hp = clamp(s.hp - 6, 0, s.hpMax); out.push("스태미너 −6"); } if (e.fee) out.push(`보관료 −${won(cost(s, e.fee * pi(s)))}`); star(B, -BY_DAY.star); out.push(`별점 −${BY_DAY.star.toFixed(2)}`); lose(v, "놓친 돈"); }
    delete s._byDay; return out;
  },
  by_dayq() { return []; },
};
// 보드에 보일 한 줄(화면 buying_ui.js)
export function line(s) {
  if (!BY_DAY.on || !s.buying || s.buying.mode < 2) return null; const d = dy(s.buying);
  if (emp(s)) return { emp: 1, n: d.n, lost: d.lost, half: halfN(s) };
  return { emp: 0, got: d.got, sum: d.sum, n: d.n, lost: d.lost, fs: d.fs, names: STG.slice(0, d.fs).map((x) => x.t) };
}
