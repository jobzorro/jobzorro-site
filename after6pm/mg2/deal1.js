// 미니게임(deal1) "도장 찍기 전": 재계약 자리에 붙는 사건 판(12-19 미니게임 페이즈 36번. 규칙 engine/mg_phase.js).
// 파티룸 · 무인카페 · 에어씨앤씨 월세 재계약과 치킨집 가맹 갱신이 한 틀을 쓴다. 이름과 패 글만 네 벌(opts.ctx.job).
// 상대가 한마디 할 때마다 그 말에 맞는 패를 한 장 낸다. 통하면 숫자가 한 칸 내려가고 참을성이 한 칸 준다. 안 통하면 참을성만 두 칸 준다.
// 참을성이 다 닳기 전에 '여기서 도장'. 다 닳으면 판이 깨져 처음 숫자로 돌아간다.
// opts.ctx: { job, name, from, to, steps[4], bin, goal, n }  bin = 숫자 대신 '통했다 칸'만 보여 주는 자리(두 칸 이상이면 통함) · n = 이번이 몇 번째 판(12-20)
// 12-20 고수 판(재미 재검토: 패가 대사 낱말과 바로 짝이 맞아 두 번째부터 쉽다)
//   다섯 번째 판부터: [대사] 상대가 돌려 말한다(패 낱말이 대사에 안 나온다. 카드마다 q2) · [패] 미끼 패 한 장이 섞인다 · [규칙] 미끼 패를 내면 참을성이 세 칸 준다
//   열 번째 판부터: 위에 더해 [대사] 여는 말이 "지난번에도 깎아 드렸죠" · [규칙] 참을성 다섯 칸 → 네 칸 · 시간 30초 → 25초
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

const SETS = {
  pr: { who: "건물주", open: "이번엔 좀 올려야겠어요.", done: "더는 못 깎아요. 도장 찍죠.", cards: [
    ["pay", "밀린 적 없는 월세", "요즘 월세 밀리는 세입자가 많아서 말이죠.", "지난달에 3층 때문에 은행을 두 번 갔어요."],
    ["mkt", "옆 건물 시세표", "이 동네 시세가 다 올랐어요.", "부동산에서 자꾸 전화가 와요. 다들 얼마 받는다고."],
    ["flow", "내가 늘린 유동인구", "1층 가게들이 장사가 안 된다고 난리예요.", "1층 사장님이 요즘 골목이 썰렁하대요."],
    ["sign", "밤새 켜 둔 간판", "밤에 건물이 너무 어두워서 걱정이에요.", "해 지면 우리 건물만 안 보인대요."],
    ["long", "5년 쓸 생각", "세입자가 자꾸 바뀌면 나도 피곤해요.", "도배 새로 하는 것도 이제 지겨워요."]], bait: ["mvx", "다른 데 알아본 견적서"] },
  ucafe: { who: "건물주", open: "이번엔 좀 올려야겠어요.", done: "더는 못 깎아요. 도장 찍죠.", cards: [
    ["pay", "하루도 안 밀린 자동이체", "월세 날짜를 어기는 가게가 많아요.", "말일마다 통장 들여다보는 게 일이에요."],
    ["mkt", "옆 상가 빈 칸 두 곳", "요즘 시세가 다 올랐다던데요.", "다른 건물은 다 올려 받았다던데요."],
    ["clean", "매일 닦는 가게 앞", "건물 앞이 지저분하다는 말이 나와요.", "윗집 사람이 컵 얘기를 또 했어요."],
    ["light", "24시간 켜진 불", "밤에 골목이 어두워서 민원이 와요.", "구청에서 밤길 얘기로 전화가 왔어요."],
    ["long", "기계 값만큼 오래 있을 가게", "금방 나갈 가게면 곤란해요.", "1년 만에 짐 빼는 곳을 많이 봤어요."]], bait: ["mvx", "다른 상가 알아본 견적서"] },
  airbnb: { who: "집주인", open: "이번엔 좀 올려야겠어요.", done: "더는 못 깎아요. 도장 찍죠.", cards: [
    ["pay", "밀린 적 없는 월세", "월세가 늦는 세입자 때문에 속을 썩었어요.", "예전 세입자는 달마다 사정이 있었어요."],
    ["mkt", "같은 층 시세표", "옆집은 더 받는다던데요.", "친구가 저보고 손해 보고 산대요."],
    ["care", "내 돈으로 고친 보일러", "집이 낡아서 수리비가 걱정이에요.", "겨울만 되면 전화 올까 봐 무서워요."],
    ["quiet", "민원 0건 기록", "손님이 드나들면 이웃이 싫어할 텐데요.", "엘리베이터에서 아랫집이 뭐라 하던데요."],
    ["long", "2년 더 쓸 생각", "세입자 새로 구하는 게 제일 귀찮아요.", "집 보여 주러 오는 것도 이제 힘들어요."]], bait: ["mvx", "다른 집 알아본 계약서"] },
  chicken: { who: "본사 담당자", open: "조건표는 본사 기준 그대로입니다.", done: "여기까지입니다. 서명하시죠.", cards: [
    ["sales", "지역 매출 순위표", "본사는 매출이 나오는 매장을 봅니다.", "위에서는 숫자 한 줄만 봐요."],
    ["rule", "위생 점검 만점", "요즘 위생 문제로 본사가 예민해요.", "지난달 다른 지역 뉴스 보셨죠?"],
    ["review", "별점 4.8 리뷰 묶음", "고객 불만이 본사로 바로 올라와요.", "상담실 전화가 요즘 쉬질 않아요."],
    ["order", "한 번도 안 어긴 발주", "발주를 건너뛰는 매장이 골치예요.", "물류차가 빈 차로 돌아오는 날이 있어요."],
    ["long", "간판 바꿀 생각 없음", "다른 브랜드로 갈아타는 점주가 늘었어요.", "요즘 옆 동네 매장들이 하나둘 다른 데로 가요."]], bait: ["mvx", "다른 브랜드 제안서"] },
};
const FACE = ["c088", "c096", "c004", "c036"];
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const pc = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}%`;
const PAT = 5, NEED = 3;
const PRO = { at: [5, 10], baitCost: 3, pat2: 4, sec2: 25, open2: { pr: "지난번에도 깎아 드렸죠. 이번엔 쉽지 않아요.", ucafe: "지난번에도 깎아 드렸죠. 이번엔 쉽지 않아요.", airbnb: "지난번에도 사정 봐 드렸잖아요. 이번엔 어려워요.", chicken: "지난번 조건이 특례였습니다. 이번엔 기준대로 갑니다." } }; // 12-20 고수 판(다섯 · 열 번째 판부터)

const CSS = `
.a6dk{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2b2a3c,#13151f 70%);overflow:auto}
.a6dk-op{flex:0 0 auto;display:flex;align-items:center;gap:9px;min-height:70px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:6px 9px;color:#e6e8f5}
.a6dk-op .p{flex:0 0 auto;width:44px;height:58px;border-radius:9px;background:#3a3048 0 0/300% 346.15% no-repeat}
.a6dk-op div.w{flex:1;min-width:0;line-height:1.4}
.a6dk-op small{display:block;font-size:11px;font-weight:800;color:#9aa0c0}
.a6dk-op b{display:block;font-size:13.5px;word-break:keep-all}
.a6dk-op.ok{border-color:#3cbf7a}.a6dk-op.ng{border-color:#ff5a6a}
.a6dk-mid{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:12px;padding:7px 11px;box-shadow:0 4px 14px #0009}
.a6dk-num{flex:1;min-width:0}
.a6dk-num small{display:block;font-size:11px;font-weight:800;color:#7a7f99}
.a6dk-num b{font-size:24px;font-weight:900;color:#b3261e;transition:color .2s}
.a6dk-num b.dn{color:#1f9a5c}
.a6dk-num s{font-size:12px;color:#9a9fb5;margin-left:5px}
.a6dk-pat{flex:0 0 auto;text-align:right;white-space:nowrap}
.a6dk-pat small{display:block;font-size:11px;font-weight:800;color:#7a7f99}
.a6dk-pat span{font-size:17px;letter-spacing:2px;color:#e0a030}
.a6dk-pat span i{font-style:normal;color:#cfd2df}
.a6dk-cd{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start}
.a6dk-cd button{position:relative;min-height:50px;background:linear-gradient(#fffdf7,#f1ecdf)!important;color:#2a2620!important;border:0!important;border-radius:10px;padding:7px 8px;font-size:13px;font-weight:800;line-height:1.35;word-break:keep-all;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007;animation:a6dkin .28s ease-out both}
.a6dk-cd button:last-child:nth-child(odd){grid-column:1/-1}
.a6dk-cd button:active{transform:translateY(2px)}
.a6dk-cd button.ok{background:linear-gradient(#e6fff0,#c9f5dc)!important;opacity:.75}
.a6dk-cd button.ng{background:linear-gradient(#ffe9ec,#ffd0d6)!important;opacity:.75}
.a6dk-cd button:disabled{box-shadow:none}
@keyframes a6dkin{from{transform:translateY(10px);opacity:0}}
@media (max-height:640px){.a6dk-cd button{min-height:42px;font-size:12.5px;padding:5px 7px}.a6dk-num b{font-size:21px}.a6dk-op{min-height:60px}}
`;

export const GAME = {
  key: "deal1", base: "pr", n: "도장 찍기 전", desc: "상대의 말에 맞는 패를 한 장씩 내고, 참을성이 닳기 전에 도장을 찍어요",
  how: ["상대가 <b>한마디</b> 할 때마다, 그 걱정을 풀어 줄 <b>패를 한 장</b> 내요.", "통하면 <b>숫자가 한 칸</b> 내려가고 참을성이 한 칸 줄어요. 안 통하면 참을성만 <b>두 칸</b> 줄어요.", "참을성이 다 닳기 전에 <b>여기서 도장</b>! 다 닳으면 판이 깨져 처음 숫자로 돌아가요."],
  steps: () => [["👂", "말 듣기"], ["🃏", "맞는 패 내기"], ["🔖", "도장!"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.deal1;
    const X = (opts && opts.ctx) || {}, set = SETS[X.job] || SETS.pr, bin = !!X.bin;
    const pn = Number.isFinite(+X.n) ? +X.n : 1, pro = pn >= PRO.at[1] ? 2 : pn >= PRO.at[0] ? 1 : 0, PATN = pro >= 2 ? PRO.pat2 : PAT; /* 12-20 고수 판 */
    const from = Number.isFinite(+X.from) ? +X.from : 6, to = Number.isFinite(+X.to) ? +X.to : 3;
    const stp = Array.isArray(X.steps) && X.steps.length === NEED + 1 ? X.steps : [0, 1, 2, 3].map((k) => +(from - ((from - to) * k) / NEED).toFixed(1));
    const base = set.cards.map(([k, t, q, q2]) => ({ k, t, q: pro && q2 ? q2 : q })), asks = shuffle(base.map((c) => c.k)).slice(0, NEED);
    const cards = shuffle(pro && set.bait ? [...base, { k: set.bait[0], t: set.bait[1], bait: 1 }] : base);
    const sec = (pro >= 2 ? PRO.sec2 : 30) * (1 + (ez - 1) * 0.5), title = (X.name || "도장 찍기 전") + (pro ? " · 고수 판" : "");
    const F = frame(host, "deal1", title, "", "", `<button class="mg-btn gold" data-go disabled>여기서 도장</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6dk"><div class="a6dk-op"><div class="p" style="background-image:url(img/body/${pick(FACE)}.webp)"></div><div class="w"><small>${set.who}</small><b></b></div></div>
      <div class="a6dk-mid"><div class="a6dk-num"><small>${bin ? "통한 패" : "지금 숫자"}</small><b></b><s></s></div><div class="a6dk-pat"><small>참을성</small><span></span></div></div>
      <div class="a6dk-cd">${cards.map((c, k) => `<button data-k="${c.k}" style="animation-delay:${k * 0.07}s" disabled>${c.t}</button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6dk"), op = IN.querySelector(".a6dk-op"), opP = op.querySelector(".p"), opT = op.querySelector("b"), numB = IN.querySelector(".a6dk-num b"), numS = IN.querySelector(".a6dk-num s"), patE = IN.querySelector(".a6dk-pat span");
    const btns = [...IN.querySelectorAll(".a6dk-cd button")], go = F.foot.querySelector("[data-go]");
    let hits = 0, miss = 0, pat = PATN, ri = 0, phase = "wait", over = false, tm = null, tup = false;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (v) => { btns.forEach((b) => { if (!b.classList.contains("ok") && !b.classList.contains("ng")) b.disabled = v; }); go.disabled = v; };
    const show = () => {
      if (bin) { numB.textContent = "■".repeat(hits) + "□".repeat(NEED - hits); numS.style.cssText = "text-decoration:none;display:block;margin:1px 0 0"; numS.textContent = X.goal ? `두 칸부터 ${X.goal}` : "두 칸부터 통해요"; }
      else { numB.textContent = pc(stp[hits]); numS.textContent = hits ? pc(stp[0]) : ""; }
      numB.classList.toggle("dn", hits > 0);
      patE.innerHTML = "●".repeat(Math.max(0, pat)) + `<i>${"○".repeat(Math.max(0, PATN - Math.max(0, pat)))}</i>`;
      F.sc.textContent = `${hits}/${NEED}칸`;
    };
    const ask = () => {
      const k = asks[ri], c = cards.find((x) => x.k === k);
      op.className = "a6dk-op"; opP.style.backgroundPosition = exPos(ri >= NEED ? "neutral" : hits ? "sad" : "neutral");
      opT.textContent = ri >= NEED ? `"${set.done}"` : `"${c.q}"`;
      phase = "play"; lock(false); if (tup) return stamp(true);
      if (auto) later(() => {
        if (auto === "break") return play(btns.find((b) => !b.disabled && b.dataset.k !== asks[ri]) || btns.find((b) => !b.disabled));
        if (auto === "bait") { const bb = btns.find((b) => !b.disabled && b.dataset.k === set.bait?.[0]); if (bb) return play(bb); }
        if (auto === "bad") return stamp(false);
        if (ri >= NEED) return stamp(false);
        play(btns.find((b) => b.dataset.k === asks[ri]));
      }, 600);
    };
    const play = (b) => {
      if (phase !== "play" || !b || b.disabled) return; phase = "lock"; lock(true);
      const good = ri < NEED && b.dataset.k === asks[ri];
      b.disabled = true; b.classList.add(good ? "ok" : "ng");
      if (good) { hits++; pat -= 1; op.className = "a6dk-op ok"; opP.style.backgroundPosition = exPos("surprised"); opT.textContent = "\"…그건 그렇네요.\""; F.hit(b, 1, "#5fe0a0"); SFX.ding(); }
      else { const bt = pro && set.bait && b.dataset.k === set.bait[0]; miss++; pat -= bt ? PRO.baitCost : 2; op.className = "a6dk-op ng"; opP.style.backgroundPosition = exPos("angry"); opT.textContent = bt ? "\"그럼 거기 가시든가요.\"" : ri >= NEED ? "\"그만하자니까요.\"" : "\"그 얘기가 아니잖아요.\""; F.miss(b); }
      ri++; show();
      if (pat <= 0) return later(() => end(true, false), 700);
      later(ask, 850);
    };
    const stamp = (timeUp) => { if (phase !== "play") { if (timeUp) tup = true; return; } phase = "lock"; lock(true); SFX.stamp(); if (!RM() && hits) F.burst(numB, "#ffd166", 10); end(false, timeUp); };
    btns.forEach((b) => (b.onclick = () => play(b)));
    go.onclick = () => stamp(false);
    const end = (broke, timeUp) => {
      const left = tm ? tm.left() : 0; if (tm) tm.stop(); phase = "end"; lock(true);
      if (!host.isConnected) return;
      const spd = clamp(left / sec, 0, 1);
      if (broke) { hits = 0; show(); op.className = "a6dk-op ng"; opP.style.backgroundPosition = exPos("angry"); opT.textContent = "\"없던 얘기로 하죠. 처음 숫자대로 갑니다.\""; tone(180, 0.25, "sawtooth", 0.1, -60); vib(40); }
      const score = broke ? 0.1 : clamp(0.25 + 0.235 * hits - 0.03 * miss + (hits === NEED ? 0.06 * spd : 0), 0, 1);
      const line = broke ? "판이 깨졌어요. <b>처음 숫자</b>대로" : bin ? `패 <b>${hits}장</b>이 통했어요${hits >= 2 ? "" : " · 두 장은 통해야 해요"}` : `<b>${pc(stp[0])}</b> → <b>${pc(stp[hits])}</b>에 도장${timeUp ? " (시간 초과)" : ""}`;
      const extra = broke ? `<div>참을성이 다 닳았어요<small>안 통한 패는 참을성을 두 칸${pro ? ", 미끼 패는 세 칸" : ""} 깎아요. 한 칸 남으면 도장부터 찍어요</small></div>` : hits < NEED && pat > 1 && ri < NEED ? `<div>참을성이 ${pat}칸 남았어요<small>한 장 더 낼 수 있었어요</small></div>` : pro && hits === NEED ? `<div>고수 판을 깔끔하게 넘겼어요<small>돌려 말한 걱정을 다 알아들었어요</small></div>` : "";
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["통한 패", hits / NEED], ["참을성 지키기", broke ? 0 : clamp(1 - miss / 2, 0, 1)], ["결정 속도", spd]]); }, broke ? 1300 : 800);
    };
    show(); opT.textContent = `"${pro >= 2 ? PRO.open2[X.job] || PRO.open2.pr : set.open}"`;
    if (pro) later(() => F.msg(pro >= 2 ? "고수 판 · 참을성 네 칸에 미끼 패 하나" : "고수 판 · 상대가 돌려 말해요. 미끼 패도 하나 있어요"), 200);
    later(() => { tm = timer(sec, F.bar, () => stamp(true)); SFX.whoosh(); ask(); }, pro ? 1700 : 900);
  },
};
