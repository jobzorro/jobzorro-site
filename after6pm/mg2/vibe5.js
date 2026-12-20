// 미니게임(vibe5) "이게 급해요?": 바이브코딩 유지보수 고객이 늘어난 단계의 사건 판(12-20 미니게임 페이즈 · 재미 재검토 5번 ②. 규칙은 engine/jobs/vibe.js 의 reg("vibe5")).
// 퇴근 뒤 메시지함에 유지보수 고객 메시지가 한 통씩 온다. 말투는 믿지 말고 내용을 본다.
//   🔥 오늘 밤: 돈 · 개인정보 · 로그인 · 주문 · 예약이 막힌 일(오늘 밤 칸은 다섯) · 📅 이번 주: 글자 · 색 · 사진 같은 작은 일 · ✋ 계약 밖: 새 기능(추가 견적)
//   "급해요!!!"로 시작해도 버튼 색이면 이번 주, "혹시… ㅎㅎ"로 시작해도 남의 주문이 보이면 오늘 밤. 오늘 밤 칸이 다 차면 🔥 를 못 누른다.
// 조작: 누르기만(버튼 셋). 메시지 열두 통, 한 통에 3.8초(ez 면 더 길게). 한 판 30~45초.
// 점수: 맞힌 무게(급한 일 1.5 · 나머지 1, 합 14.5) − 3.6 을 9.8 로 나눈다. 다 맞히면 1 · 작은 일 하나 틀리면 1 · 급한 일 하나 놓치면 0.96 · 급한 일 하나와 작은 일 하나면 0.86(대성공 끝) · 셋 틀리면 0.75~0.81 · 반쯤 0.37 · 아무렇게나 0.1 안팎.
// opts.ctx: { job, ind("academy"|"fit"|"shop"|"salon"), n(유지보수 고객 수) } 없어도 돈다. 자동 조작 window.__mgdbg.vibe5 = "good" | "bad"
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

const N_NOW = 5, N_WK = 5, N_EX = 2, N = N_NOW + N_WK + N_EX, CARD = 3.8, W = { now: 1.5, wk: 1, ex: 1 }, MAXP = N_NOW * 1.5 + N_WK + N_EX;
// 진짜 급한 일: [메시지, 까닭]. 말투는 느긋하다
const NOW = [
  ["혹시… 제 주문 내역에 다른 손님 이름이 보이는데 원래 그런가요? ㅎㅎ", "남의 개인정보가 보여요"],
  ["결제 버튼 누르면 하얀 화면만 나와요. 손님이 그냥 가셨어요.", "결제가 막히면 돈이 새요"],
  ["오늘따라 조용하네요. 어제부터 주문 알림이 하나도 안 와요.", "주문이 안 들어오는 거예요"],
  ["쿠폰이 0원으로 계속 발급돼요. 손님들이 엄청 좋아하세요 ㅎㅎ", "공짜로 돈이 새요"],
  ["비밀번호 없이도 관리자 화면이 열리던데, 편해서 좋네요.", "아무나 관리자가 돼요"],
  ["환불 한 번 눌렀는데 두 번 들어갔대요. 손님이 정직하셔서 다행이에요.", "환불이 두 번 나가요"],
  ["예약이 같은 시간에 두 분씩 잡혀요. 오늘 저녁 일곱 시도요.", "오늘 저녁 손님이 겹쳐요"],
  ["회원 가입 문자가 안 온대요. 새 손님들이 그냥 가시네요.", "새 손님이 못 들어와요"],
  ["사이트 주소를 누르면 이상한 광고 페이지로 넘어가요. 신기하죠?", "누가 사이트를 건드렸어요"],
  ["로그인하면 계속 첫 화면으로 돌아와요. 저만 그런가 해서요.", "아무도 못 들어와요"],
  ["손님 전화번호가 검색창에 그대로 뜨던데요. 찾기는 편하네요.", "남의 개인정보가 보여요"],
  ["주문서가 다른 가게로 가는 것 같아요. 옆 가게 사장님이 연락 주셨어요.", "주문이 엉뚱한 데로 가요"],
];
// 작은 일: [메시지, 까닭]. 말투만 급하다
const WEEK = [
  ["급해요!!! 메인 버튼 색이 너무 연해요 ㅠㅠ", "색은 이번 주에 해도 돼요"],
  ["큰일 났어요!! 로고가 왼쪽으로 살짝 가 있어요", "모양은 이번 주에 해도 돼요"],
  ["지금 당장요!!! '영업시간'을 '운영시간'으로 바꿔 주세요", "글자는 이번 주에 해도 돼요"],
  ["긴급!!! 첫 화면 사진을 더 밝은 걸로 바꿔 주세요", "사진은 이번 주에 해도 돼요"],
  ["진짜 급한데요, 글씨체가 좀 딱딱해 보여요", "글씨체는 이번 주에 해도 돼요"],
  ["빨리요!! 다음 달 휴무일 안내 날짜 좀요", "다음 달 일은 이번 주에 해도 돼요"],
  ["SOS!!! 메뉴 순서에서 대표 메뉴를 맨 위로요", "순서는 이번 주에 해도 돼요"],
  ["얼른요!!! 맨 아래 전화번호 글씨 조금만 크게요", "글자 크기는 이번 주에 해도 돼요"],
  ["난리 났어요!! 공지 글에 오타가 하나 있어요", "오타는 이번 주에 해도 돼요"],
  ["제발요!!! 버튼 모서리를 조금 더 둥글게요", "모양은 이번 주에 해도 돼요"],
];
// 계약 밖: [메시지, 까닭]
const EXTRA = [
  ["하는 김에 앱도 하나 만들어 주실 수 있죠? 간단하게요", "새로 만드는 건 추가 견적이에요"],
  ["포인트 적립 기능도 그냥 넣어 주세요. 유지보수잖아요", "새 기능은 추가 견적이에요"],
  ["옆 가게 사장님 홈페이지도 같이 봐 주세요. 제 친구예요", "다른 가게 일은 계약 밖이에요"],
  ["영어 페이지도 하나 있으면 좋겠어요. 금방 되죠?", "새 화면은 추가 견적이에요"],
  ["회원 등급제 넣어 주세요. 골드, 실버 이런 거요", "새 기능은 추가 견적이에요"],
  ["배달 기능 붙여 주세요. 다른 데는 다 있던데요", "새 기능은 추가 견적이에요"],
  ["사진 올리면 소식 글이 저절로 써지게 해 주세요", "새 기능은 추가 견적이에요"],
];
const WHO = {
  academy: ["새봄 수학학원 실장님", "한길 영어 원장님", "별빛 미술학원 선생님"],
  fit: ["달빛 필라테스 원장님", "숨 요가 실장님", "바른몸 센터 대표님"],
  shop: ["모퉁이 카페 사장님", "골목 국숫집 사장님", "오늘 베이커리 사장님"],
  salon: ["결 헤어 원장님", "손끝 네일 실장님", "봄날 미용실 사장님"],
};
const FACE = ["c095", "c029", "c060", "c018", "c043", "c014"];
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const BT = { now: "🔥 오늘 밤", wk: "📅 이번 주", ex: "✋ 계약 밖" };

const CSS = `
.a6v5{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#1f2a48,#0e1222 70%);overflow:auto}
.a6v5-top{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:6px 10px;color:#e6e8f5;font-size:12px;font-weight:800}
.a6v5-sl{display:flex;align-items:center;gap:4px;white-space:nowrap}
.a6v5-sl i{display:inline-block;width:17px;height:17px;border-radius:5px;border:2px solid #ff8a3d;background:transparent;transition:background .2s}
.a6v5-sl i.on{background:#ff8a3d}
.a6v5-left{white-space:nowrap;color:#9aa0c0}
.a6v5-msg{position:relative;flex:0 0 auto;display:flex;gap:9px;align-items:flex-start;min-height:118px;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:14px;padding:10px 11px;box-shadow:0 4px 14px #0009;animation:a6v5in .25s ease-out both}
@keyframes a6v5in{from{transform:translateY(10px);opacity:0}}
.a6v5-msg .p{flex:0 0 auto;width:44px;height:58px;border-radius:9px;background:#3a3048 0 0/300% 346.15% no-repeat}
.a6v5-msg .w{flex:1;min-width:0;line-height:1.45}
.a6v5-msg small{display:block;font-size:11px;font-weight:800;color:#6a6f88}
.a6v5-msg b{display:block;font-size:15px;font-weight:800;word-break:keep-all;overflow-wrap:anywhere}
.a6v5-msg.ok{box-shadow:0 0 0 3px #3cbf7a,0 4px 14px #0009}.a6v5-msg.ng{box-shadow:0 0 0 3px #ff5a6a,0 4px 14px #0009}
.a6v5-fb{flex:0 0 auto;min-height:20px;text-align:center;font-size:12.5px;font-weight:800;color:#aab0d0;word-break:keep-all}
.a6v5-fb.ok{color:#5fe0a0}.a6v5-fb.ng{color:#ff8a94}
.a6v5-lg{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px}
.a6v5-lg span{font-size:11px;font-weight:800;border-radius:7px;padding:3px 6px;background:#1a1f38;border:1px solid #333a60;color:#c9cde6;white-space:nowrap}
.a6v5-lg span.ok{border-color:#3cbf7a}.a6v5-lg span.ng{border-color:#ff5a6a;color:#ffb3ba}
.mg-vibe5 .mg-foot{display:flex;gap:6px}
.mg-vibe5 .mg-foot .mg-btn{flex:1;min-width:0;min-height:48px;padding:6px 4px;font-size:14px;white-space:nowrap}
.mg-vibe5 .mg-foot .mg-btn[data-a=now]{background:#e0642a!important;color:#fff!important}
.mg-vibe5 .mg-foot .mg-btn[data-a=wk]{background:#3d5bd9!important;color:#fff!important}
.mg-vibe5 .mg-foot .mg-btn[data-a=ex]{background:#5b5f78!important;color:#fff!important}
.mg-vibe5 .mg-foot .mg-btn:disabled{opacity:.4}
@media (max-height:640px){.a6v5-msg{min-height:100px}.a6v5-msg b{font-size:14px}.a6v5-msg .p{width:38px;height:50px}}
`;

export const GAME = {
  key: "vibe5", base: "vibe", n: "이게 급해요?", desc: "유지보수 고객 메시지를 읽고 오늘 밤 고칠 일 · 이번 주 일 · 계약 밖 일을 나눠요",
  how: ["유지보수 고객 메시지가 <b>한 통씩</b> 와요. 말투는 믿지 말고 <b>내용</b>을 봐요.", "돈 · 개인정보 · 로그인 · 주문이 막히면 <b>🔥 오늘 밤</b>. 글자 · 색 · 사진은 <b>📅 이번 주</b>. 새 기능은 <b>✋ 계약 밖</b>.", "<b>오늘 밤 칸은 다섯</b>뿐이에요. 작은 일을 넣으면 진짜 급한 일이 밀려요. 늦으면 그 메시지는 놓쳐요."],
  steps: () => [["📨", "메시지 읽기"], ["🔥", "급한 일 골라내기"], ["🛌", "오늘 밤 마감"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.vibe5;
    const X = (opts && opts.ctx) || {}, names = WHO[X.ind] || shuffle([...WHO.academy, ...WHO.fit, ...WHO.shop, ...WHO.salon]).slice(0, 4);
    const per = CARD * (1 + (Math.max(1, ez || 1) - 1) * 0.5); /* 머리의 시간 막대 = 이 메시지에 남은 시간 */
    const deck = shuffle([...shuffle(NOW).slice(0, N_NOW).map(([t, y]) => ({ a: "now", t, y })), ...shuffle(WEEK).slice(0, N_WK).map(([t, y]) => ({ a: "wk", t, y })), ...shuffle(EXTRA).slice(0, N_EX).map(([t, y]) => ({ a: "ex", t, y }))]);
    if (deck[0].a === "ex") deck.push(deck.shift()); /* 첫 통은 계약 밖이 아니게 */
    deck.forEach((c) => { c.who = pick(names); c.face = pick(FACE); });
    const F = frame(host, "vibe5", X.name || "이게 급해요?", "", "", ["now", "wk", "ex"].map((a) => `<button class="mg-btn" data-a="${a}" disabled>${BT[a]}</button>`).join(""));
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6v5"><div class="a6v5-top"><span class="a6v5-sl">오늘 밤 칸 ${"<i></i>".repeat(N_NOW)}</span><span class="a6v5-left"></span></div>
      <div class="a6v5-msg"><div class="p"></div><div class="w"><small></small><b>메시지함을 여는 중…</b></div></div><div class="a6v5-fb"></div><div class="a6v5-lg"></div></div>`);
    const IN = F.stage.querySelector(".a6v5"), slots = [...IN.querySelectorAll(".a6v5-sl i")], left = IN.querySelector(".a6v5-left"), box = IN.querySelector(".a6v5-msg"), boxP = box.querySelector(".p"), boxW = box.querySelector("small"), boxT = box.querySelector("b"), fb = IN.querySelector(".a6v5-fb"), lg = IN.querySelector(".a6v5-lg");
    const btns = [...F.foot.querySelectorAll("[data-a]")];
    let i = -1, used = 0, pts = 0, over = false, phase = "wait", tm = null, ct = 0, bumped = 0;
    const got = { now: 0, wk: 0, ex: 0 };
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (v) => btns.forEach((b) => (b.disabled = v || (b.dataset.a === "now" && used >= N_NOW)));
    const show = () => { slots.forEach((e, j) => e.classList.toggle("on", j < used)); left.textContent = `남은 메시지 ${Math.max(0, N - i - (phase === "play" ? 0 : 1))}통`; F.sc.textContent = `${got.now + got.wk + got.ex}/${N}`; };
    const next = () => {
      i++; if (i >= N) return end();
      const c = deck[i]; box.className = "a6v5-msg"; void box.offsetWidth; box.style.animation = "none"; void box.offsetWidth; box.style.animation = "";
      boxP.style.backgroundImage = `url(img/body/${c.face}.webp)`; boxP.style.backgroundPosition = exPos(c.a === "wk" ? "angry" : c.a === "now" ? "smile" : "blush");
      boxW.textContent = c.who; boxT.textContent = c.t; fb.className = "a6v5-fb"; fb.textContent = "";
      phase = "play"; lock(false); show(); SFX.pop();
      const my = ++ct; if (tm) tm.stop(); tm = timer(per, F.bar, () => { if (!over && host.isConnected && ct === my && phase === "play") answer(null); });
      if (auto) later(() => { if (ct !== my || phase !== "play") return; const ok = btns.find((b) => b.dataset.a === c.a && !b.disabled); answer(auto === "good" && ok ? c.a : (btns.find((b) => !b.disabled && b.dataset.a !== c.a) || btns[1]).dataset.a); }, 650);
    };
    const answer = (a) => {
      if (phase !== "play") return; phase = "lock"; lock(true); ct++;
      const c = deck[i], good = a === c.a; if (tm) tm.stop();
      if (a === "now") used++;
      if (good) { got[c.a]++; pts += W[c.a]; box.classList.add("ok"); fb.className = "a6v5-fb ok"; fb.textContent = `✓ ${c.y}`; F.hit(box, 1, "#5fe0a0"); }
      else {
        if (c.a === "now" && used >= N_NOW && a !== "now") bumped++;
        box.classList.add("ng"); fb.className = "a6v5-fb ng"; fb.textContent = a ? `✕ ${c.y} · ${BT[c.a]}` : `⌛ 놓쳤어요 · ${c.y}`; F.miss(box);
        if (c.a === "now") { tone(200, 0.18, "sawtooth", 0.08, -50); vib(30); }
      }
      lg.insertAdjacentHTML("beforeend", `<span class="${good ? "ok" : "ng"}">${good ? "✓" : "✕"} ${BT[c.a].split(" ")[0]} ${c.who.split(" ")[0]}</span>`);
      show(); later(next, good ? 650 : 1100);
    };
    btns.forEach((b) => (b.onclick = () => { if (!b.disabled) answer(b.dataset.a); }));
    const end = () => {
      if (phase === "end") return; phase = "end"; lock(true); if (tm) tm.stop(); ct++;
      if (!host.isConnected) return;
      const score = clamp((pts - 3.6) / (MAXP - 4.7), 0, 1), all = got.now + got.wk + got.ex;
      if (!RM() && score >= 0.85) F.burst(IN.querySelector(".a6v5-top"), "#ffd166", 12);
      SFX.end();
      const line = `급한 일 <b>${got.now}/${N_NOW}</b> 잡음 · 전체 <b>${all}/${N}</b> 맞힘`;
      const extra = bumped ? `<div>오늘 밤 칸이 먼저 찼어요<small>급하지 않은 일을 오늘 밤에 넣어서 진짜 급한 일 ${bumped}통이 밀렸어요</small></div>` : got.now < N_NOW ? `<div>말투가 느긋해도 급한 일이 있어요<small>돈 · 개인정보 · 로그인 · 주문이 막히면 오늘 밤이에요</small></div>` : got.wk < N_WK ? `<div>느낌표가 많다고 급한 건 아니에요<small>글자 · 색 · 사진은 이번 주에 해도 돼요</small></div>` : "";
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["급한 일 잡기", got.now / N_NOW], ["작은 일 미루기", got.wk / N_WK], ["계약 밖 거르기", got.ex / N_EX]]); }, 700);
    };
    show();
    later(() => { SFX.whoosh(); next(); }, 800);
  },
};
