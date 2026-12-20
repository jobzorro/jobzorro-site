// 미니게임(carwash2) "입찰가 써 내기": 출장세차 '차량 관리 회사' 단계의 법인 계약 재입찰에 붙는 사건 판(12-19 미니게임 페이즈. 규칙 engine/mg_phase.js).
// 발주처 쪽지에서 무엇을 보는 곳인지 읽고(값 · 사고 없는 곳 · 약속한 날), 내 강점 카드 5장 중 맞는 3장을 고른다.
// 경쟁 두 곳의 지난번 값과 버릇으로 이번 값을 어림해, 대당 단가를 막대(− ＋ 100원씩)로 정하고 '써 내기'.
// 값을 보는 곳은 가장 싼 곳보다 낮아야 하고, 값을 덜 보는 곳은 강점이 다 맞으면 400원까지 높아도 된다. 너무 낮으면 남는 게 없다.
// opts.ctx: { cars: 달마다 대수, corp: 발주처 이름, see: "p" | "s" | "t" (시험용. 발주처가 보는 것을 정한다) }  없으면 지어낸 기본값
// opts.ctx.n = 이번이 몇 번째 판(12-20 고수 판)
//   다섯 번째 판부터: [대사] 쪽지가 돌려 말한다(NOTES2: 무엇을 보는지 낱말로 안 나온다) · [패] 안 맞는 패 한 장이 '그럴듯한 패'(LIKE: 좋아 보이지만 이 발주처가 안 보는 것) · [규칙] 딱 좋은 값 폭 400 → 300원
//   열 번째 판부터: 위에 더해 [대사] 옆 부서 쪽지가 한 장 더 붙는다(결재는 담당자 쪽지대로) · [패] 안 맞는 두 장이 다 그럴듯한 패 · [규칙] 시간 40 → 32초
// 자동 조작 window.__mgdbg.carwash2: "good"(석 장 + 딱 좋은 값) · "bad"(엉뚱한 패 + 높은 값) · "half"(두 장 + 좋은 값) · "low"(석 장 + 헐값)
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

const NOTES = {
  p: ["올해 차량 예산이 줄었어요. 견적서는 맨 아랫줄부터 볼게요.", "위에서 비용 줄이라는 말만 내려와요. 숫자가 제일 먼저 눈에 들어와요.", "세차는 어디나 비슷하잖아요. 결재는 표 한 장으로 끝내고 싶어요.", "지난 분기 관리비가 넘쳤어요. 이번엔 한 푼이라도 아껴야 해요."],
  s: ["지난달 임원 차 문짝이 긁혀서 난리가 났어요. 같은 일이 두 번은 없어야 해요.", "빌려 쓰는 차들이라 흠집 하나에도 반납 때 돈이 나가요. 그게 제일 무서워요.", "새 차로 싹 바꾼 지 석 달이에요. 누가 만지든 그대로 돌아와야 해요.", "주차장에서 접촉이 한 번 있었어요. 보고서 쓰느라 한 주를 날렸어요."],
  t: ["영업 차량이라 아침 여덟 시면 다 나가요. 그 전에 끝나 있어야 해요.", "지난 업체는 \"내일 갈게요\"를 세 번 했어요. 달력대로만 와 주면 돼요.", "월요일 아침마다 본사 손님이 와요. 전날 밤에 빠진 차가 있으면 안 돼요.", "차가 나가는 날이 정해져 있어요. 하루 밀리면 배차표를 다시 짜야 해요."],
};
const SEE = { p: "값을 봐요", s: "사고 없는 곳을 봐요", t: "약속한 날을 지키는 곳을 봐요" };
// 12-20 고수 판: 돌려 말하는 쪽지 · 그럴듯하지만 이 발주처가 안 보는 패 · 옆 부서 쪽지(다른 것을 말한다)
const NOTES2 = {
  p: ["결재판에 올라가는 건 표 맨 아래 한 칸이에요.", "팀장님이 올해는 '작년보다'라는 말만 하세요.", "견적서가 두꺼우면 오히려 안 읽혀요. 한 장이면 돼요.", "다른 데도 다 하는 일이잖아요. 차이는 결국 하나죠."],
  s: ["지난번 업체 때 보험사랑 통화만 일주일 했어요.", "반납 검수 날마다 제가 불려 가요.", "임원 차는 손대기 전에 사진부터 찍어 달래요.", "작년 사고 보고서가 아직도 제 서랍에 있어요."],
  t: ["저희 차는 아침 일곱 시 반에 시동이 걸려요.", "전 업체는 연락 없이 빠진 날이 있었어요.", "배차표를 짜는 게 제 일이에요. 빈칸이 생기면 안 돼요.", "본사 손님 오는 날은 전날 밤에 다 끝나 있어야 해요."],
};
const LIKE = { p: ["왁스 세 겹 고급 코팅", "실내 향균 풀 패키지", "전담 직원 두 명 배치"], s: ["10분 만에 끝내는 빠른 손", "한 번에 스무 대 몰아 닦기", "가장 싼 약품으로 맞춘 견적"], t: ["세차 뒤 무료 방향제", "값은 협의 가능", "새로 산 고압 세척기"] };
const SIDE = { p: "옆 부서 쪽지: \"차가 반짝여야 손님이 좋아해요.\"", s: "옆 부서 쪽지: \"아침마다 차가 제때 있어야 해요.\"", t: "옆 부서 쪽지: \"올해 예산이 빠듯하대요.\"" };
const PRO = { at: [5, 10], sweet: 300, sec2: 32 };
const CARDS = {
  p: ["대수 늘수록 깎는 단가표", "추가 요금 없는 견적서", "1년 단가 동결 약속", "약품 대량 구매 영수증", "두 대째부터 할인표"],
  s: ["무사고 3년 기록", "영업배상 보험 증서", "작업 전후 사진 보고", "흠집 없는 극세사 공정", "직원 안전 교육 수료증"],
  t: ["방문 일정 지킴 98%", "새벽 6시 출동 조", "비 오는 날 대체 일정표", "도착 알림 문자", "빠지면 채우는 교대 담당"],
  z: ["새로 뽑은 금박 명함", "직접 만든 로고 스티커", "세차 동호회 총무 경력", "왁스 향 열두 가지", "대표의 세차 사랑 이야기", "사무실 화분 관리 경험"],
};
const RIVALS = ["번쩍카케어", "물결손세차", "새벽광택", "뽀득차량관리", "말끔모터케어", "반들세차단"];
const LOW = ["늘 가장 싸게 내요.", "혼자 뛰어 값이 낮아요.", "새로 생겨 값으로 밀어요.", "전단지를 많이 돌려요."];
const HIGH = ["보험 서류가 두꺼워요.", "직원이 많은 곳이에요.", "큰 건물을 여럿 맡아요.", "오래돼 이름값이 있어요."];
const TREND = [[0, "이번에도 거의 같대요."], [0, "값은 잘 안 바꿔요."], [-200, "200원쯤 내린대요."], [-300, "300원쯤 내린대요."], [-500, "500원쯤 확 내린대요."], [200, "200원쯤 올린대요."], [300, "300원쯤 올린대요."]];
const CORPS = ["한빛물산", "솔마루상사", "누리봄유통", "다온길물류"];
// 가장 싼 경쟁 값보다 얼마까지 높아도 되는가(통한 강점 0~3장). p = 값을 보는 곳, q = 값을 덜 보는 곳
const ALLOW = { p: [-300, -200, -100, -100], q: [-500, -300, 100, 400] };
const CV = [0, 0.1, 0.5, 1], SWEET = 400, STEP = 100;
const won = (v) => `${Math.round(v).toLocaleString("ko-KR")}원`;
const man = (v) => { const a = Math.abs(v), m = Math.round(a / 10000); return `${v < 0 ? "−" : ""}${m ? m.toLocaleString("ko-KR") + "만 원" : won(a)}`; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// 판정: type 발주처가 보는 것, cnt 통한 강점 수, bid 내 값, L 가장 싼 경쟁 값, C 내 원가
// 뽑히려면 bid ≤ L + 여유. 뽑혔을 때 값 자리 pv 는 '받을 수 있던 가장 높은 값'에서 400원 안이면 1, 그 아래는 남는 돈 비율의 제곱
// 등급: 석 장 + 딱 좋은 값 = 대성공 · 두 장 + 좋은 값 = 성공 · 석 장인데 값이 어긋남(밀림 · 헐값) = 보통 · 강점이 덜 맞고 값도 어긋나면 아쉬움
function judge(type, cnt, bid, L, C, sweet = SWEET) {
  const allow = ALLOW[type === "p" ? "p" : "q"][cnt], d = bid - L, win = d <= allow, cv = CV[cnt], best = L + allow, under = best - bid, margin = bid - C;
  let pv = 0, score;
  if (!win) score = 0.05 + 0.33 * cv + (d - allow <= 200 ? 0.05 : 0);
  else if (margin <= 0) score = 0.1 + 0.2 * cv;
  else { pv = under <= sweet ? 1 : Math.pow(Math.max(0, Math.min(1, margin / Math.max(STEP, best - sweet - C))), 2); score = 0.1 + 0.28 * cv + pv * (0.3 + 0.32 * cv); }
  return { allow, d, win, cv, best, under, margin, pv, score: Math.max(0, Math.min(1, score)) };
}

const CSS = `
.a6cb{position:absolute;inset:0;display:flex;flex-direction:column;gap:5px;padding:7px;background:radial-gradient(ellipse at 50% 0%,#22344a,#10151f 70%);overflow:auto}
.a6cb-note{flex:0 0 auto;background:linear-gradient(#fff9d9,#f6ecb4);color:#2a2410;border-radius:3px 12px 12px 12px;padding:5px 10px;box-shadow:0 4px 12px #0008;line-height:1.35;animation:a6cbin .3s ease-out both}
.a6cb-note small{display:block;font-size:11px;font-weight:800;color:#8a7a3a}
.a6cb-note p{margin:0;font-size:12.5px;font-weight:700;word-break:keep-all}
.a6cb-rv{flex:0 0 auto;display:flex;flex-direction:column;background:#0d1020;border:1px solid #2c3150;border-radius:10px;padding:2px 9px;color:#c9cde6}
.a6cb-rv div{padding:3px 0;line-height:1.3;animation:a6cbin .3s ease-out both}
.a6cb-rv div+div{border-top:1px dashed #2c3150}
.a6cb-rv b{font-size:12.5px;color:#fff}
.a6cb-rv span{font-size:12px;font-weight:800;color:#ffe7a0;margin-left:7px;white-space:nowrap}
.a6cb-rv p{margin:0;font-size:12px;word-break:keep-all}
.a6cb-lb{flex:0 0 auto;font-size:11.5px;font-weight:800;line-height:1.25;color:#c9cde6;padding:0 2px}
.a6cb-lb b{color:#8fd0ff}
.a6cb-cd{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr;gap:5px}
.a6cb-cd button{position:relative;min-height:38px;background:linear-gradient(#fffdf7,#f1ecdf)!important;color:#2a2620!important;border:0!important;border-radius:10px;padding:5px 7px;font-size:12.5px;font-weight:800;line-height:1.3;word-break:keep-all;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007;animation:a6cbin .28s ease-out both}
.a6cb-cd button:last-child:nth-child(odd){grid-column:1/-1}
.a6cb-cd button:active{transform:translateY(2px)}
.a6cb-cd button.on{background:linear-gradient(#e2f3ff,#bfe0fb)!important;box-shadow:0 0 0 3px #4fb3ff,0 4px 10px #0007}
.a6cb-cd button.on::after{content:"✓";position:absolute;right:5px;top:-7px;width:18px;height:18px;line-height:18px;border-radius:50%;background:#2f8fe0;color:#fff;font-size:12px;font-weight:900;text-align:center}
.a6cb-cd button.ok{background:linear-gradient(#e6fff0,#c9f5dc)!important;box-shadow:0 0 0 3px #3cbf7a}
.a6cb-cd button.ok::after{background:#1f9a5c}
.a6cb-cd button.ng{background:linear-gradient(#ffe9ec,#ffd0d6)!important;box-shadow:0 0 0 3px #ff5a6a}
.a6cb-cd button.ng::after{content:"✕";background:#e0312f}
.a6cb-cd button.ms{box-shadow:0 0 0 2px #3cbf7a inset,0 3px 0 #bdb39c}
.a6cb-cd button:disabled{opacity:.92}
.a6cb-of{flex:0 0 auto;margin-top:auto;display:flex;flex-direction:column;gap:2px}
.a6cb-num{display:flex;align-items:baseline;gap:8px;justify-content:center;color:#fff;line-height:1.2}
.a6cb-num small{font-size:11.5px;color:#c9cde6;font-weight:800}
.a6cb-num b{font-size:22px;font-weight:900;color:#ffe066;text-shadow:0 2px 0 #0009}
.a6cb-sub{text-align:center;font-size:12px;font-weight:700;line-height:1.3;color:#c9cde6}
.a6cb-sub i{font-style:normal;font-weight:900;color:#8ff0bf}
.a6cb-sub i.neg{color:#ff8a94}
.a6cb-sl{display:flex;align-items:center;gap:6px}
.a6cb-sl button{flex:0 0 auto;width:44px;height:44px;border-radius:12px;background:#20243d!important;border:1px solid #4a5280!important;color:#fff!important;font-size:22px;font-weight:900}
.a6cb-sl button:active{transform:translateY(2px)}
.a6cb-sl input{flex:1;min-width:0;height:44px;accent-color:#f5c04e;touch-action:pan-y}
.a6cb-sl input:disabled,.a6cb-sl button:disabled{opacity:.5}
.a6cb-open{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:12px 10px;background:#0b0f1c;color:#e6e8f5;animation:a6cbfd .25s ease-out both}
.a6cb-open>small{text-align:center;font-size:12px;font-weight:800;color:#9aa0c0;letter-spacing:1px}
.a6cb-env{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px}
.a6cb-env div{position:relative;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:10px;padding:13px 3px 8px;text-align:center;box-shadow:0 4px 12px #000a;min-width:0}
.a6cb-env span{display:block;font-size:11.5px;font-weight:800;color:#6a6f88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6cb-env b{display:block;font-size:16px;font-weight:900;margin-top:3px;white-space:nowrap}
.a6cb-env div.me{background:linear-gradient(#fff6cf,#ffe08a)}
.a6cb-env div.me span{color:#7a5a00}
.a6cb-env div.op b{animation:a6cbpop .3s ease-out both}
.a6cb-env div.dim b,.a6cb-env div.dim span{opacity:.5}
.a6cb-env em{position:absolute;left:50%;top:-12px;transform:translateX(-50%) rotate(-6deg);font-style:normal;font-size:11.5px;font-weight:900;white-space:nowrap;border-radius:6px;padding:2px 7px;color:#fff;background:#b3261e;box-shadow:0 2px 5px #0008;animation:a6cbst .25s ease-out both}
.a6cb-env em.bk{background:#5d6380}
.a6cb-say{min-height:42px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:8px 10px;font-size:13.5px;font-weight:800;line-height:1.4;word-break:keep-all;text-align:center}
.a6cb-say.ok{border-color:#3cbf7a}.a6cb-say.so{border-color:#e0a030}.a6cb-say.ng{border-color:#ff5a6a}
.a6cb-say small{display:block;font-size:11.5px;font-weight:700;color:#9aa0c0;margin-top:2px}
.a6cb-chk{display:flex;flex-direction:column;gap:3px;font-size:12.5px;font-weight:700;min-height:60px}
.a6cb-chk span{display:block;word-break:keep-all}
.a6cb-chk i{font-style:normal;font-weight:900;margin-right:5px}
.a6cb-chk .ok i{color:#5fe0a0}.a6cb-chk .ng i{color:#ff8a94}.a6cb-chk .ng{color:#b9bdd3}
@keyframes a6cbin{from{transform:translateY(10px);opacity:0}}
@keyframes a6cbfd{from{opacity:0}}
@keyframes a6cbpop{from{transform:scale(1.5);opacity:0}}
@keyframes a6cbst{from{transform:translateX(-50%) rotate(-6deg) scale(1.7);opacity:0}}
@media (max-height:600px){.a6cb-lb{display:none}.a6cb-cd button{min-height:34px;font-size:12px;padding:3px 6px}.a6cb-num b{font-size:20px}.a6cb-note p{font-size:12px}}
@media (prefers-reduced-motion:reduce){.a6cb-note,.a6cb-rv div,.a6cb-cd button,.a6cb-open,.a6cb-env div.op b,.a6cb-env em{animation:none}}
`;

export const GAME = {
  key: "carwash2", base: "carwash", n: "입찰가 써 내기", desc: "발주처 쪽지를 읽고, 강점 석 장과 대당 값을 써 내요",
  how: ["<b>발주처 쪽지</b>에서 무엇을 보는 곳인지 읽고, 내 강점 카드 5장 중 <b>맞는 3장</b>을 골라요.", "경쟁 두 곳의 <b>지난번 값과 버릇</b>으로 이번 값을 어림해요. <b>가장 싼 곳보다 조금 낮게</b>, 내 원가보다는 넉넉히 높게 써요.", "값을 덜 보는 곳은 강점이 다 맞으면 <b>300원쯤 높아도</b> 통해요. 너무 낮으면 남는 게 없고, 높으면 밀려요."],
  steps: () => [["📝", "쪽지 읽기"], ["🃏", "강점 석 장"], ["✉️", "값 써 내기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.carwash2;
    const X = (opts && opts.ctx) || {};
    const pn = Number.isFinite(+X.n) ? +X.n : 1, pro = pn >= PRO.at[1] ? 2 : pn >= PRO.at[0] ? 1 : 0, sweet = pro ? PRO.sweet : SWEET; /* 12-20 고수 판 */
    const cars = Number.isFinite(+X.cars) && +X.cars > 0 ? Math.round(+X.cars) : pick([120, 160, 200]);
    const corp = (typeof X.corp === "string" && X.corp.trim()) || pick(CORPS);
    const type = NOTES[X.see] ? X.see : pick(["p", "s", "t"]), other = ["p", "s", "t"].filter((k) => k !== type);
    // 값: 내 원가 C, 경쟁 두 곳의 이번 값 now(가장 싼 값 L). 화면에는 지난번 값과 버릇만 보인다(이번 값 = 지난번 값 + 버릇 ± 100원)
    const C = 11000 + STEP * rint(21), L = C + 2400 + STEP * rint(9), names = shuffle(RIVALS).slice(0, 2);
    const mk = (now, lowSide, n) => { const [d, t] = pick(TREND), last = now - d - STEP * (rint(3) - 1); return { n, now, last, low: lowSide, t: `${pick(lowSide ? LOW : HIGH)} ${t}` }; };
    const rv = shuffle([mk(L, true, names[0]), mk(L + 300 + STEP * rint(13), false, names[1])]);
    const lowR = rv.find((r) => r.low), MIN = C - 400, MAX = Math.max(...rv.map((r) => Math.max(r.now, r.last))) + 500;
    // 패: 맞는 3장 + 안 맞는 2장(다른 것을 보는 곳에 맞는 패 · 상관없는 패)
    const zs = shuffle(CARDS.z), lk = shuffle(LIKE[type]), wrong0 = shuffle([pick(CARDS[other[0]]), pick(CARDS[other[1]]), zs[0], zs[1]]).slice(0, 2);
    const wrong = pro >= 2 ? lk.slice(0, 2) : pro ? [lk[0], wrong0[0]] : wrong0;
    const cards = shuffle([...shuffle(CARDS[type]).slice(0, 3).map((t) => ({ t, g: 1 })), ...wrong.map((t) => ({ t, g: 0 }))]);
    const sec = (pro >= 2 ? PRO.sec2 : 40) * (1 + (ez - 1) * 0.5), cn = esc(corp), title = (corp.length <= 7 ? `${cn} · 달 ${cars}대` : `달 ${cars}대 재입찰`) + (pro ? " · 고수 판" : "");
    const F = frame(host, "carwash2", title, "", "", `<button class="mg-btn gold" data-go disabled>써 내기</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6cb"><div class="a6cb-note"><small>${cn} 담당자의 쪽지</small><p>"${pick(pro ? NOTES2[type] : NOTES[type])}"</p>${pro >= 2 ? `<p style="margin-top:3px;font-size:11.5px;opacity:.75">${esc(SIDE[type])}</p>` : ""}</div>
      <div class="a6cb-rv">${rv.map((r, k) => `<div style="animation-delay:${0.15 + k * 0.12}s"><b>${r.n}</b><span>지난번 ${won(r.last)}</span><p>${r.t}</p></div>`).join("")}</div>
      <div class="a6cb-lb">내 강점 · <b>석 장</b>을 골라요</div>
      <div class="a6cb-cd">${cards.map((c, k) => `<button data-k="${k}" style="animation-delay:${0.4 + k * 0.07}s" disabled>${c.t}</button>`).join("")}</div>
      <div class="a6cb-of"><div class="a6cb-num"><small>써 낼 값 · 한 대에</small><b></b></div><div class="a6cb-sub">내 원가 ${won(C)} · 달마다 남는 돈 <i></i></div>
      <div class="a6cb-sl"><button data-d="-1" aria-label="100원 내리기" disabled>−</button><input type="range" min="${MIN}" max="${MAX}" step="${STEP}" value="${MAX}" aria-label="한 대 값" disabled><button data-d="1" aria-label="100원 올리기" disabled>＋</button></div></div></div>`);
    const IN = F.stage.querySelector(".a6cb"), btns = [...IN.querySelectorAll(".a6cb-cd button")], numB = IN.querySelector(".a6cb-num b"), subI = IN.querySelector(".a6cb-sub i");
    const sl = IN.querySelector("input"), stepB = [...IN.querySelectorAll("[data-d]")], go = F.foot.querySelector("[data-go]");
    let phase = "wait", over = false, tm = null;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const picked = () => btns.filter((b) => b.classList.contains("on"));
    const lock = (v) => { btns.forEach((b) => (b.disabled = v)); sl.disabled = v; stepB.forEach((b) => (b.disabled = v)); go.disabled = v || picked().length < 3; };
    const show = () => { const v = +sl.value, m = (v - C) * cars; numB.textContent = won(v); subI.textContent = man(m); subI.classList.toggle("neg", m <= 0); F.sc.textContent = `강점 ${picked().length}/3`; };
    const tap = (b) => {
      if (phase !== "play" || !b) return;
      if (!b.classList.contains("on") && picked().length >= 3) { F.msg("석 장까지만 낼 수 있어요"); tone(240, 0.08, "triangle", 0.08); return; }
      b.classList.toggle("on"); if (b.classList.contains("on")) SFX.snap(); else SFX.tok();
      go.disabled = picked().length < 3; show();
    };
    btns.forEach((b) => (b.onclick = () => tap(b)));
    sl.addEventListener("input", () => { if (phase === "play") { show(); SFX.tick(); } });
    stepB.forEach((b) => (b.onclick = () => { if (phase !== "play") return; sl.value = clamp(+sl.value + STEP * +b.dataset.d, MIN, MAX); show(); SFX.tok(); }));
    const submit = (timeUp) => {
      if (phase !== "play") return; phase = "lock"; lock(true);
      if (tm) tm.stop();
      if (!host.isConnected) return; /* 그만하기로 창이 닫힌 뒤 */
      const sel = picked(), isG = (b) => !!cards[+b.dataset.k].g, cnt = sel.filter(isG).length, bid = +sl.value, J = judge(type, cnt, bid, L, C, sweet);
      btns.forEach((b) => { if (b.classList.contains("on")) b.classList.add(isG(b) ? "ok" : "ng"); else if (isG(b)) b.classList.add("ms"); });
      const lose = !J.win, red = J.win && J.margin <= 0, thin = J.win && !red && J.pv < 0.8;
      const sayT = red ? "이 값이면 저희야 좋죠. 그런데 괜찮으시겠어요?" : lose ? (cnt === 3 ? "서류는 마음에 드는데, 값 차이가 커요." : type === "p" ? "더 낮게 쓴 곳이 있어요." : "값도 높고, 저희가 찾던 얘기가 아니에요.")
        : cnt === 3 ? (thin ? "이 값에 이 서류라니, 저희야 고맙죠." : type === "p" ? "숫자도 서류도 딱 저희가 찾던 거예요." : type === "s" ? "이 서류면 마음이 놓여요. 값도 괜찮고요." : "달력대로 와 줄 곳이네요. 값도 괜찮아요.")
        : cnt === 2 ? "값은 맞는데, 서류 한 장은 엉뚱했어요." : "값이 낮아서 넣어 두긴 할게요.";
      const cls = lose || red ? "ng" : cnt === 3 && !thin ? "ok" : "so";
      const envs = [...rv.map((r) => ({ n: r.n, v: r.now, low: r.low })), { n: "내 값", v: bid, me: 1 }];
      F.stage.insertAdjacentHTML("beforeend", `<div class="a6cb-open"><small>개봉${timeUp ? " (시간 초과)" : ""}</small>
        <div class="a6cb-env">${envs.map((e) => `<div class="${e.me ? "me" : ""}"><span>${e.n}</span><b>✉️</b></div>`).join("")}</div>
        <div class="a6cb-say"></div><div class="a6cb-chk"></div></div>`);
      const OP = F.stage.querySelector(".a6cb-open"), envE = [...OP.querySelectorAll(".a6cb-env div")], sayE = OP.querySelector(".a6cb-say"), chkE = OP.querySelector(".a6cb-chk");
      SFX.whoosh();
      envs.forEach((e, k) => later(() => { const el = envE[k]; el.classList.add("op"); el.querySelector("b").textContent = won(e.v); if (e.me) SFX.pop(); else tone(620 + k * 90, 0.06, "triangle", 0.08); }, 550 + k * 550));
      later(() => {
        const meE = envE[2], lowE = envE[envs.findIndex((e) => e.low)];
        if (lose) { lowE.insertAdjacentHTML("beforeend", `<em>맨 위</em>`); meE.insertAdjacentHTML("beforeend", `<em class="bk">밀림</em>`); meE.classList.add("dim"); F.miss(); }
        else { meE.insertAdjacentHTML("beforeend", `<em>맨 위</em>`); envE.slice(0, 2).forEach((e) => e.classList.add("dim")); if (cls === "ok") { SFX.stamp(); SFX.ding(2); vib(12); if (!RM()) F.burst(meE, "#ffd166", 14); } else if (cls === "so") { SFX.stamp(); vib(15); } else F.miss(); }
        sayE.className = "a6cb-say " + cls; sayE.innerHTML = `"${sayT}"<small>이 발주처는 ${SEE[type]}</small>`;
        chkE.innerHTML = sel.length ? sel.map((b) => `<span class="${isG(b) ? "ok" : "ng"}"><i>${isG(b) ? "✓" : "✕"}</i>${b.textContent}</span>`).join("") : `<span class="ng"><i>✕</i>강점을 한 장도 못 냈어요</span>`;
      }, 550 + 3 * 550 + 250);
      const line = red ? `원가보다 낮게 썼어요. 닦을수록 손해예요 · 통한 강점 <b>${cnt}/3</b>장` : lose ? `<b>${won(J.d - J.allow)}</b> 높아서 서류가 뒤로 밀렸어요 · 통한 강점 <b>${cnt}/3</b>장` : `한 대에 <b>${won(bid)}</b> · 통한 강점 <b>${cnt}/3</b>장${cls === "ok" ? " · 서류가 맨 위로" : ""}`;
      const missT = btns.filter((b) => !b.classList.contains("on") && isG(b)).map((b) => `<em>${b.textContent}</em>`).join(" · "), badT = sel.filter((b) => !isG(b)).map((b) => `<s>${b.textContent}</s>`).join(" · ");
      const exPrice = lose ? `<div>가장 싼 곳은 <em>${won(L)}</em>${lowR ? ` (${lowR.n})` : ""}<small>${type === "p" ? "값을 보는 곳이라 그보다 낮게 써야 했어요" : cnt === 3 ? "강점이 다 통해도 400원까지만 높게 봐 줘요" : "강점이 덜 통해서 값으로 밀렸어요"}</small></div>`
        : red ? `<div>내 원가는 ${won(C)}<small>남는 돈이 있어야 계약을 이어 가요</small></div>`
        : J.under > sweet ? `<div>${won(J.under)} 더 받을 수 있었어요<small>가장 싼 곳은 ${won(L)}. 달마다 ${man(J.under * cars)}을 덜 남겼어요</small></div>` : "";
      const exCard = cnt < 3 ? `<div>${badT}${badT && missT ? " → " : ""}${missT}<small>이 발주처는 ${SEE[type]}</small></div>` : "";
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(J.score, line, exCard + exPrice, [["강점 맞춤", cnt / 3], ["값 자리", J.win ? J.pv : 0]]); }, 550 + 3 * 550 + 250 + 1900);
    };
    go.onclick = () => submit(false);
    show();
    if (pro) later(() => F.msg(pro >= 2 ? "고수 판 · 쪽지가 두 장이에요. 결재는 담당자예요" : "고수 판 · 쪽지를 잘 읽어요. 그럴듯한 패가 섞였어요"), 200);
    later(() => {
      phase = "play"; lock(false); tm = timer(sec, F.bar, () => submit(true)); SFX.whoosh();
      if (auto) {
        const gs = btns.filter((b) => cards[+b.dataset.k].g), bs = btns.filter((b) => !cards[+b.dataset.k].g);
        const want = auto === "bad" ? [bs[0], bs[1], gs[0]] : auto === "half" ? [gs[0], gs[1], bs[0]] : gs, q = type === "p" ? "p" : "q";
        want.forEach((b, k) => later(() => tap(b), 500 + k * 350));
        later(() => { if (auto !== "bad") { sl.value = clamp(auto === "low" ? C + 300 : L + ALLOW[q][auto === "half" ? 2 : 3] - 200, MIN, MAX); show(); } }, 1700);
        later(() => submit(false), 2300);
      }
    }, 900);
  },
};
