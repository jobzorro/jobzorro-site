// 미니게임 1탄(pioneer1) "첫 모임 모으기": 취미 개척(12-18 4묶음). 원데이 클래스(pn_class)를 할 때 1년에 두 번 나온다(ui.js MGJ ← 엔진 플러그인 mg).
// 모집 글에 답한 사람들이 문 앞에 한 명씩 온다. 이번 모임 조건(⏰ 시간 · 분위기)에 맞고 딴 목적이 없는 사람만 자리 여덟 개에 모신다.
// 조작: 카드 아래 [모시기] · [다음에]. 기다리다 지친 사람은 돌아간다. 자리가 다 차면 바로 끝(남은 시간만큼 조금 더).
// 그림 파일은 사람 얼굴(img/body)만. 모임 이름·취미·분위기는 opts.ctx(mg_pick.js mgCtx)로 받고, 없으면(시험 화면) 아무거나.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, rint, pick, shuffle, clamp, RM } from "../mg.js";

export const HB = { vibe: ["💻", "바이브코딩 모임"], scent: ["🌿", "나만의 향 만들기"], boulder: ["🧗", "도심 볼더링 산책"], bgmake: ["🎲", "보드게임 직접 만들기"], zine: ["📮", "한 장짜리 동네 신문"], brew: ["🍶", "집에서 술 빚기"], impro: ["🎭", "직장인 즉흥연기"], plant: ["🪴", "희귀 식물 들이고 나누기"] };
const FACES = ["c010", "c013", "c020", "c028", "c031", "c037", "c039", "c044", "c052", "c054", "c055", "c057", "c061", "c063"];
const TIME = { eve: ["🌙", "평일 저녁"], wkd: ["☀️", "주말 낮"] };
const MOOD = { lab: ["🔬", "진지하게"], play: ["🎈", "가볍게"], duel: ["⚔️", "겨루기"], any: ["🙆", "뭐든 좋음"] };
// 답장 말: 시간 · 분위기 · 딴 목적(🚩 표시 없이 말로만 드러난다)
const SAY_T = { eve: ["퇴근하고 저녁엔 돼요", "평일 저녁이면 딱 좋아요", "저녁 7시 넘으면 언제든요"], wkd: ["평일은 야근이라 주말 낮만요", "주말 낮이면 갈게요", "토요일 오후면 좋아요"] };
const SAY_M = { lab: ["제대로 깊게 파 보고 싶어요", "기초부터 꼼꼼히 배우고 싶어요"], play: ["부담 없이 놀듯이 하고 싶어요", "웃으면서 하면 좋겠어요"], duel: ["누가 더 잘하나 겨뤄 보면 재밌겠어요", "순위 붙이면 불타는 편이에요"], any: ["뭐든 좋아요!", "분위기는 다 괜찮아요"] };
const FLAG = ["끝나고 제 보험 얘기 5분만 해도 되죠?", "단톡방에 제 쇼핑몰 링크 올려도 되죠?", "사실 제가 더 잘해요. 모임장 바꾸죠 ㅎㅎ", "취미는 잘 모르고 사람 구경하러요", "참가비 없으면 갈게요. 재료도 주시죠?", "제 강의 홍보지 좀 돌려도 될까요?"];
const WHY = { time: "시간이 안 맞아 두 번째부터 안 옴", mood: "분위기가 달라 내내 겉돎", flag: "딴 목적이라 분위기가 식음" };
const SEATS = 8, SEC = 42, PAT = 8, GAP = 1.5; // 자리 · 판 시간(초) · 기다리는 시간(초) · 새 사람 오는 간격(초)
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 }, exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };

// 한 사람: fit 맞음 여부, bad 안 맞는 까닭(time·mood·flag)
export function person(meet, want) {
  const ok = want == null ? rnd() < 0.5 : want === "fit", P = { time: meet.time, mood: rnd() < 0.3 ? "any" : meet.mood, flag: null, bad: null };
  if (!ok) { const b = typeof want === "string" && want !== "miss" ? want : pick(["time", "time", "mood", "mood", "flag"]); P.bad = b;
    if (b === "time") P.time = meet.time === "eve" ? "wkd" : "eve";
    else if (b === "mood") P.mood = pick(["lab", "play", "duel"].filter((m) => m !== meet.mood));
    else P.flag = pick(FLAG); }
  P.fit = !P.bad; P.say = P.flag ? `${pick(SAY_T[P.time])}. ${P.flag}` : `${pick(SAY_T[P.time])}. ${pick(SAY_M[P.mood])}`;
  return P;
}

const CSS = `
.a6pn1{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:7px;background:radial-gradient(ellipse at 50% 0%,#33405a,#141427 75%);user-select:none;-webkit-user-select:none;overflow:hidden}
.a6pn1-m{flex:0 0 auto;display:flex;align-items:center;gap:8px;background:#fff8ea;color:#2a2230;border-radius:12px;padding:6px 9px;box-shadow:0 3px 8px #0006}
.a6pn1-m>i{font-style:normal;font-size:26px;line-height:1}
.a6pn1-m>div{flex:1;min-width:0}
.a6pn1-m b{display:block;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6pn1-m small{display:block;font-size:11px;color:#6a5e70;font-weight:700}
.a6pn1-m p{display:flex;gap:4px;margin:3px 0 0}
.a6pn1-m em{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:900;background:#ffe39a;border:1px solid #e0b24a;border-radius:8px;padding:2px 6px;white-space:nowrap}
.a6pn1-st{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;background:linear-gradient(#5a3d2c,#3d2a20);border:1px solid #8a6448;border-radius:14px;padding:6px}
.a6pn1-s{position:relative;height:58px;border-radius:10px;border:2px dashed #ffffff38;background:#0003;display:flex;align-items:center;justify-content:center;color:#ffffff55;font-size:18px;font-weight:900;overflow:hidden}
.a6pn1-s.on{border:2px solid #7be3a6;background:#23263f}
.a6pn1-s.ng{border:2px solid #ff8a8a;background:#3a2430}
.a6pn1-s .f{position:absolute;left:50%;top:1px;width:46px;height:42px;margin-left:-23px;background:0 0/300% auto no-repeat}
.a6pn1-s small{position:absolute;left:0;right:0;bottom:0;font-size:9.5px;line-height:14px;color:#ffe9cf;background:#0009;text-align:center;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px}
.a6pn1-s.ng small{color:#ffc2c2}
.a6pn1-tip{flex:0 0 auto;min-height:34px;font-size:12.5px;line-height:1.4;color:#e8eaf6;background:#0008;border:1px solid #2c3150;border-radius:10px;padding:5px 9px}
.a6pn1-tip b{color:#ffe066}
.a6pn1-tip.ok{border-color:#3cbf7a}.a6pn1-tip.ng{border-color:#ff5a6a}
.a6pn1-tut{display:inline-block;font-size:10.5px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:6px;padding:1px 6px;margin-right:5px}
.a6pn1-q{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;align-items:stretch}
.a6pn1-c{position:relative;display:flex;flex-direction:column;gap:3px;min-width:0;background:#fffdf6;color:#23202a;border-radius:12px;padding:5px 5px 5px;box-shadow:0 3px 8px #0007;animation:a6pn1in .28s ease-out}
.a6pn1-c.gone{visibility:hidden;animation:none}
@keyframes a6pn1in{from{transform:translateY(18px);opacity:0}}
.a6pn1-c .f{flex:0 0 54px;width:66px;margin:0 auto;border-radius:10px;background:#e9e2f2 0 0/300% auto no-repeat}
.a6pn1-c .tg{display:flex;flex-wrap:wrap;gap:2px}
.a6pn1-c .tg span{font-size:10.5px;font-weight:900;border-radius:6px;padding:1px 4px;background:#eef1ff;border:1px solid #c9d1f2;white-space:nowrap}
.a6pn1-c p{flex:1 1 auto;margin:0;font-size:11.5px;line-height:1.32;font-weight:700;color:#3a3442;word-break:keep-all;overflow:hidden}
.a6pn1-c .pt{flex:0 0 4px;border-radius:3px;background:#0001;overflow:hidden}
.a6pn1-c .pt i{display:block;height:100%;background:#4fbf7f;transform-origin:left}
.a6pn1-c .pt.low i{background:#ff7a6a}
.a6pn1-c .bt{flex:0 0 auto;display:flex;gap:3px}
.mg .a6pn1-c .bt button{flex:1;min-height:38px;padding:0 2px;border-radius:9px;font-size:12.5px;font-weight:900;border:0}
.mg .a6pn1-c .bt .y{background:#2f9e63;color:#fff}
.mg .a6pn1-c .bt .n{background:#e7e3ee;color:#4a4458}
.a6pn1-c.hint{box-shadow:0 0 0 3px #ffd166,0 3px 8px #0007}
@media (max-height:690px){.a6pn1-s{height:50px}.a6pn1-s .f{width:40px;height:36px;margin-left:-20px}.a6pn1-c .f{flex-basis:44px;width:54px}.a6pn1-c p{font-size:11px}}
@media (prefers-reduced-motion:reduce){.a6pn1-c{animation:none}}
`;

export const GAME = {
  key: "pioneer1", base: "pioneer", n: "첫 모임 모으기", desc: "모집 글에 답장이 쏟아졌어요! 모임에 맞는 사람을 골라 자리 여덟 개를 채워요", jc: "#7be3a6",
  how: ["처음엔 <b>리허설</b>로 한 번 해 보고 시작해요. 위 카드가 이번 모임 조건이에요. <b>⏰ 시간</b>과 <b>분위기</b>를 봐요.",
    "문 앞 사람 카드에서 <b>시간이 맞고</b>, 분위기가 같거나 <b>🙆 뭐든 좋음</b>이면 <b>모시기</b>. 아니면 <b>다음에</b>.",
    "말을 끝까지 읽어요. <b>홍보·영업 같은 딴 목적</b>이 숨어 있으면 조건이 맞아도 <b>다음에</b>! 오래 두면 돌아가요."],
  steps: () => [["📋", "조건 보기"], ["🙋", "맞으면 모시기"], ["🙅", "딴 목적은 다음에"]],
  css: CSS,
  run(host, ez, finish, skill, opts = {}) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.pioneer1;
    const ctx = opts.ctx || {}, hb = HB[ctx.hb] || (ctx.old ? ["🎟️", ctx.hn || "취미 모임"] : pick(Object.values(HB))), nm = ctx.nm || hb[1];
    const meet = { time: pick(["eve", "wkd"]), mood: MOOD[ctx.m] && ctx.m !== "any" ? ctx.m : pick(["lab", "play", "duel"]) };
    const ezf = 1 + (ez - 1) * 0.5, sec = SEC * ezf, pat = PAT * ezf, online = ctx.w === "online";
    const F = frame(host, "pioneer1", "첫 모임 모으기");
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6pn1"><div class="a6pn1-m"><i>${hb[0]}</i><div><b>「${nm}」 첫 모임</b><p><em>${TIME[meet.time].join(" ")}</em><em>${MOOD[meet.mood].join(" ")}</em></p><small>${online ? "화상 칸" : "자리"} ${SEATS}개 · 맞는 사람만 모셔요</small></div></div>
      <div class="a6pn1-st">${Array.from({ length: SEATS }, (_, i) => `<div class="a6pn1-s" data-s="${i}">＋</div>`).join("")}</div><div class="a6pn1-tip"></div><div class="a6pn1-q">${[0, 1, 2].map((k) => `<div class="a6pn1-c gone" data-c="${k}"></div>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6pn1"), tip = IN.querySelector(".a6pn1-tip"), S = [...IN.querySelectorAll(".a6pn1-s")], C = [...IN.querySelectorAll(".a6pn1-c")];
    const face = shuffle(FACES), Q = [null, null, null], seat = []; // Q: 문 앞 세 칸 { P, t0, el } · seat: 앉은 사람 { P }
    const st = { good: 0, bad: 0, rejOk: 0, rejBad: 0, leftFit: 0, leftMis: 0 };
    let phase = "wait", over = false, tm = null, raf = 0, lastSpawn = -9, nFace = 0, tutI = 0, tutP = null;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const say = (h, cls = "") => { tip.className = "a6pn1-tip " + cls; tip.innerHTML = h; };
    const now = () => performance.now() / 1000;
    const fcss = (f, ex) => `background-image:url(img/body/${f}.webp);background-position:${exPos(ex)}`;
    const drawSeats = () => S.forEach((el, i) => { const x = seat[i]; el.className = "a6pn1-s" + (x ? (x.P.fit ? " on" : " ng") : ""); el.innerHTML = x ? `<div class="f" style="${fcss(x.f, x.P.fit ? "smile" : "sad")}"></div><small>${x.P.fit ? MOOD[x.P.mood][0] + " " + TIME[x.P.time][1] : x.P.bad === "flag" ? "딴 목적" : x.P.bad === "time" ? "시간 다름" : "분위기 다름"}</small>` : "＋"; });
    const card = (k, P) => {
      const el = C[k], f = face[nFace++ % face.length]; Q[k] = { P, f, t0: now(), el };
      el.className = "a6pn1-c"; void el.offsetWidth;
      el.innerHTML = `<div class="f" style="${fcss(f, "neutral")}"></div><div class="tg"><span>${TIME[P.time].join("")}</span><span>${MOOD[P.mood].join("")}</span></div><p>"${P.say}"</p>${phase === "play" ? `<div class="pt"><i></i></div>` : ""}<div class="bt"><button class="y" data-y>모시기</button><button class="n" data-n>다음에</button></div>`;
      el.querySelector("[data-y]").onclick = () => decide(k, true);
      el.querySelector("[data-n]").onclick = () => decide(k, false);
      SFX.pop();
    };
    const clearCard = (k) => { Q[k] = null; C[k].className = "a6pn1-c gone"; C[k].innerHTML = ""; };
    const decide = (k, yes) => {
      const q = Q[k]; if (!q || over || (phase !== "play" && phase !== "tut")) return; const P = q.P, el = q.el;
      if (yes) {
        if (seat.length >= SEATS) return;
        seat.push({ P, f: q.f }); drawSeats(); const sEl = S[seat.length - 1];
        if (P.fit) { F.hit(sEl, 1, "#7be3a6"); if (phase === "play") st.good++; } else { F.miss(sEl); F.float(sEl, WHY[P.bad].split(" ")[0], "bad"); if (phase === "play") st.bad++; }
      } else {
        if (!P.fit) { SFX.sweep(); vib(8); F.float(el, "정중히 거절", ""); if (phase === "play") st.rejOk++; } else { tone(330, 0.14, "triangle", 0.1, -90); F.float(el, "맞는 사람이었어요", "bad"); if (phase === "play") st.rejBad++; }
      }
      clearCard(k);
      if (phase === "tut") return tutAfter(P, yes);
      F.sc.textContent = `${seat.length}/${SEATS}자리`;
      if (seat.length >= SEATS) later(() => end(false), 350);
    };
    // ── 리허설: 세 사람(맞는 사람 · 시간 다른 사람 · 딴 목적). 시계는 안 간다 ──
    const TUT = ["fit", "time", "flag"];
    const tutNext = () => {
      if (tutI >= TUT.length) { phase = "wait"; seat.length = 0; drawSeats(); say(`<span class="a6pn1-tut">리허설</span>좋아요! 이제 진짜 답장이 쏟아져요. <b>자리 ${SEATS}개</b>를 맞는 사람으로 채워요.`); return later(startPlay, auto ? 300 : 1700); }
      phase = "tut"; tutP = person(meet, TUT[tutI]); card(1, tutP); C[1].classList.add("hint");
      say(`<span class="a6pn1-tut">리허설 ${tutI + 1}/3</span>${["모임 조건과 <b>시간</b>·<b>분위기</b>가 맞나요? 맞으면 <b>모시기</b>.", "이번엔 <b>⏰ 시간</b>을 잘 봐요. 안 맞으면 <b>다음에</b>.", "조건이 맞아도 <b>말 속 딴 목적</b>을 찾아요. 홍보·영업이면 <b>다음에</b>."][tutI]}`);
      if (auto) later(() => decide(1, auto === "good" ? tutP.fit : !tutP.fit), 400);
    };
    const tutAfter = (P, yes) => {
      const ok = yes === P.fit; tutI++;
      say(`<span class="a6pn1-tut">리허설</span>${ok ? "맞아요! " : ""}${P.fit ? "시간도 분위기도 맞는 사람이었어요." : P.bad === "time" ? "시간이 안 맞으면 첫 모임만 오고 사라져요." : "딴 목적이 있는 사람은 모임 분위기를 식혀요."}`, ok ? "ok" : "ng");
      later(tutNext, auto ? 250 : 1500);
    };
    const startPlay = () => {
      phase = "play"; SFX.whoosh(); say(`문 앞에 사람이 와요. <b>${TIME[meet.time][1]}</b> · <b>${MOOD[meet.mood][1]}</b>에 맞는 사람만!`);
      F.sc.textContent = `0/${SEATS}자리`; tm = timer(sec, F.bar, () => end(true)); lastSpawn = now() - GAP; loop();
    };
    const loop = () => {
      if (over || !host.isConnected) return; const t = now();
      Q.forEach((q, k) => { if (!q) return; const left = 1 - (t - q.t0) / pat, bar = q.el.querySelector(".pt"); if (bar) { bar.firstChild.style.transform = `scaleX(${clamp(left, 0, 1)})`; bar.classList.toggle("low", left < 0.35); }
        if (left <= 0) { if (q.P.fit) { st.leftFit++; F.float(q.el, "기다리다 갔어요", "bad"); } else { st.leftMis++; F.float(q.el, "돌아갔어요", ""); } tone(260, 0.1, "triangle", 0.07, -60); clearCard(k); } });
      if (t - lastSpawn >= GAP * (0.8 + rnd() * 0.5)) { const k = [1, 0, 2].find((i) => !Q[i]); if (k != null) { lastSpawn = t; card(k, person(meet)); if (auto) { const kk = k; later(() => decide(kk, auto === "good" ? Q[kk]?.P.fit : rint(2) === 0), 260); } } }
      raf = requestAnimationFrame(loop);
    };
    const end = (timeUp) => {
      if (over) return; over = true; cancelAnimationFrame(raf); const left = tm ? clamp(tm.left() / sec, 0, 1) : 0; if (tm) tm.stop(); if (!host.isConnected) return;
      Q.forEach((q, k) => q && clearCard(k));
      const full = st.good >= SEATS, seatQ = clamp((st.good - st.bad) / SEATS, 0, 1), dec = st.good + st.bad + st.rejOk + st.rejBad + st.leftFit, judge = dec ? (st.good + st.rejOk) / dec : 0, spd = full ? left : 0;
      const score = clamp(0.6 * seatQ + 0.3 * judge + 0.1 * spd, 0, 1);
      say(timeUp ? "모집 마감 시간이에요. 오늘 모인 사람들로 시작해요." : `자리가 다 찼어요! 「${nm}」 첫 모임 시작.`, score >= 0.6 ? "ok" : "ng");
      S.forEach((el, i) => setTimeout(() => { if (!host.isConnected || !seat[i]) return; if (seat[i].P.fit) F.burst(el, "#7be3a6", RM() ? 2 : 6); }, 120 + i * 90));
      if (st.good >= 6) SFX.stamp();
      const mis = st.rejOk + st.bad + st.leftMis, extra = [st.bad ? `안 맞는 사람 ${st.bad}명을 모셨어요. 모임 분위기가 조금 식었어요.` : "", st.rejBad ? `맞는 사람 ${st.rejBad}명을 돌려보냈어요.` : "", st.leftFit ? `기다리다 간 사람 ${st.leftFit}명.` : ""].filter(Boolean).join("<br>");
      later2(() => finish(score, `맞는 사람 <b>${st.good}/${SEATS}</b>자리 · 정중히 거절 ${st.rejOk}명`, extra, [["맞는 사람 모시기", clamp(st.good / SEATS, 0, 1)], ["딴 목적 거르기", mis ? st.rejOk / mis : 1], ["빠르게 채우기", spd]]), 1300);
    };
    const later2 = (fn, ms) => setTimeout(() => { if (host.isConnected) fn(); }, ms);
    drawSeats();
    later(() => (opts.retry ? startPlay() : tutNext()), 350);
  },
};
