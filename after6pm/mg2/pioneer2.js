// 미니게임 2탄(pioneer2) "클래스 진행": 취미 개척(12-18 4묶음). 원데이 클래스(pn_class)를 할 때 1년에 두 번 나온다(ui.js MGJ ← 엔진 플러그인 mg).
// 수강생 여섯 명. 🐢 천천히 배우는 사람 · 🚶 보통 · 🐇 빨리 배우는 사람이 섞여 있다. 아래 속도 버튼으로 반 전체 빠르기를 고른다.
// 속도가 너무 빠르면 🐢 쪽이 😵 벅차하고, 너무 느리면 🐇 쪽이 😴 지루해한다. 그 사람을 톡 하면 옆에서 도와준다(그동안 진도는 잠깐 멈춘다).
// ❓ 질문은 사라지기 전에 톡. 다섯 단계를 끝내면 바로 끝(남은 시간만큼 조금 더). 점수 = 수강생 만족 · 진도 · 질문 답하기.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, rint, pick, shuffle, clamp, RM } from "../mg.js";
const HB = { vibe: ["💻", "바이브코딩 모임"], scent: ["🌿", "나만의 향 만들기"], boulder: ["🧗", "도심 볼더링 산책"], bgmake: ["🎲", "보드게임 직접 만들기"], zine: ["📮", "한 장짜리 동네 신문"], brew: ["🍶", "집에서 술 빚기"], impro: ["🎭", "직장인 즉흥연기"], plant: ["🪴", "희귀 식물 들이고 나누기"] }; // pioneer1.js 와 같은 표(미니게임 파일은 따로 받으므로 서로 부르지 않는다)

// 취미마다 클래스 다섯 단계
const STEPS = {
  vibe: ["아이디어 정하기", "AI에게 말 걸기", "화면 만들기", "고치기", "친구에게 보내기"],
  scent: ["향 맡아 보기", "향료 고르기", "섞기", "병에 담기", "이름 붙이기"],
  boulder: ["몸 풀기", "발 디딤 보기", "첫 코스", "어려운 코스", "기념 사진"],
  bgmake: ["규칙 정하기", "카드 그리기", "말 만들기", "한 판 해 보기", "규칙 고치기"],
  zine: ["이야기 고르기", "제목 짓기", "손글씨", "오려 붙이기", "복사해 나누기"],
  brew: ["쌀 씻기", "고두밥 찌기", "누룩 섞기", "항아리 담기", "맛보기"],
  impro: ["이름 게임", "몸 풀기", "두 사람 장면", "단체 장면", "소감 나누기"],
  plant: ["흙 고르기", "잎 자르기", "꽂기", "물 주기", "이름표 달기"],
  _: ["인사", "시범 보기", "따라 하기", "다듬기", "사진 찍기"],
};
const FACES = ["c010", "c013", "c020", "c028", "c031", "c037", "c039", "c044", "c052", "c054", "c055", "c057", "c061", "c063"];
const SPD = { 1: ["🐢", "천천히"], 2: ["🚶", "보통"], 3: ["🐇", "빨리"] };
const RATE = { 1: 100 / 50, 2: 100 / 31, 3: 100 / 23 }; // 반 속도별 진도(100 = 다섯 단계 끝) / 초
const LOST = 0.2, BORED = 0.16, DRAIN = 7, Q_GAP = [3.4, 5.4], Q_T = 4.4, SEC = 48, HELP = 0.3; // 벅참·지루함이 차는 빠르기 · 못 챙기면 만족이 깎이는 빠르기(초당) · 질문 간격 · 질문 기다림 · 판 시간 · 도와주는 동안 진도 멈춤(초)
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 }, exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const QS = ["이거 맞게 한 거예요?", "여기서 왜 이렇게 해요?", "집에서도 할 수 있어요?", "재료는 어디서 사요?", "한 번만 다시 보여 주세요!", "이거 망한 거 아니죠?"];

// 반 구성: 보통이 많고, 판마다 🐢·🐇 쪽으로 조금 기운다
export function classOf() { const lean = rint(3); return shuffle([1, 2, 2, 3, lean === 0 ? 1 : lean === 2 ? 3 : 2, rint(3) + 1]); }

const CSS = `
.a6pn2{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:7px;background:radial-gradient(ellipse at 50% 0%,#3d3557,#141427 75%);user-select:none;-webkit-user-select:none;overflow:hidden;touch-action:manipulation}
.a6pn2-p{flex:0 0 auto;background:#fff8ea;color:#2a2230;border-radius:12px;padding:6px 8px 7px;box-shadow:0 3px 8px #0006}
.a6pn2-p>b{display:flex;justify-content:space-between;font-size:12.5px;font-weight:900;gap:6px}
.a6pn2-p>b span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6pn2-p>b small{flex:0 0 auto;font-size:11px;color:#7a6c80}
.a6pn2-sg{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:5px}
.a6pn2-sg div{position:relative;height:20px;border-radius:6px;background:#e9e2f2;overflow:hidden;font-size:9.5px;font-weight:800;line-height:20px;text-align:center;color:#5a4f66;white-space:nowrap;text-overflow:ellipsis;letter-spacing:-.3px;padding:0 1px}
.a6pn2-sg div i{position:absolute;inset:0;background:#7be3a6;transform-origin:left;transform:scaleX(0)}
.a6pn2-sg div span{position:relative}
.a6pn2-sg div.now{outline:2px solid #f0b43a;outline-offset:-1px;color:#2a2230}
.a6pn2-g{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:6px;background:linear-gradient(#4a3a5c,#2c2440);border:1px solid #6e5a8a;border-radius:14px;padding:6px}
.a6pn2-s{position:relative;min-height:0;border-radius:11px;background:#23263f;border:2px solid #59608f;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;-webkit-tap-highlight-color:transparent}
.a6pn2-s .f{position:absolute;inset:0 0 26px;background:0 0/300% auto no-repeat}
.a6pn2-s .k{position:absolute;left:3px;top:2px;font-size:15px;filter:drop-shadow(0 1px 1px #000a)}
.a6pn2-s .sat{position:relative;height:5px;margin:0 5px 3px;border-radius:3px;background:#0006;overflow:hidden}
.a6pn2-s .sat i{display:block;height:100%;background:#7be3a6;transform-origin:left}
.a6pn2-s .sat.low i{background:#ff8a7a}
.a6pn2-s b{position:relative;font-size:10.5px;font-weight:800;color:#dfe3ff;text-align:center;line-height:16px;background:#0008;white-space:nowrap}
.a6pn2-s .bb{position:absolute;right:2px;top:2px;min-width:34px;height:34px;border-radius:17px;background:#fff;color:#222;font-size:21px;line-height:34px;text-align:center;box-shadow:0 2px 6px #0008;display:none}
.a6pn2-s.lost{border-color:#ff8a7a}.a6pn2-s.lost .bb.l{display:block;background:#ffe1dc}
.a6pn2-s.bored{border-color:#7fb4ff}.a6pn2-s.bored .bb.b{display:block;background:#dfeaff}
.a6pn2-s.ask{border-color:#ffd166}.a6pn2-s.ask .bb.q{display:block;background:#fff3c4;animation:a6pn2bob .6s ease-in-out infinite alternate}
.a6pn2-s.ask .bb.l,.a6pn2-s.ask .bb.b{display:none}
.a6pn2-s.hint{box-shadow:0 0 0 3px #ffd166}
@keyframes a6pn2bob{to{transform:translateY(-3px)}}
.a6pn2-tip{flex:0 0 auto;min-height:34px;font-size:12.5px;line-height:1.4;color:#e8eaf6;background:#0008;border:1px solid #2c3150;border-radius:10px;padding:5px 9px}
.a6pn2-tip b{color:#ffe066}
.a6pn2-tip.ok{border-color:#3cbf7a}.a6pn2-tip.ng{border-color:#ff5a6a}
.a6pn2-tut{display:inline-block;font-size:10.5px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:6px;padding:1px 6px;margin-right:5px}
.mg .a6pn2-sp{padding:9px 2px;font-size:14px;line-height:1.15}
.mg .a6pn2-sp small{display:block;font-size:10.5px;font-weight:700;opacity:.8}
.mg .a6pn2-sp.on{background:#f0b43a!important;color:#2a1a00;border-color:#ffd166!important}
@media (prefers-reduced-motion:reduce){.a6pn2-s.ask .bb.q{animation:none}}
`;

export const GAME = {
  key: "pioneer2", base: "pioneer", n: "클래스 진행", desc: "돈 내고 배우러 온 여섯 명! 빠르기를 맞추고 질문을 받아 원데이 클래스를 끝까지 이끌어요", jc: "#ffb86b",
  how: ["처음엔 <b>리허설</b>로 한 번 해 보고 시작해요. 수강생마다 배우는 빠르기가 달라요. <b>🐢 천천히 · 🚶 보통 · 🐇 빨리</b>.",
    "아래 <b>속도 버튼</b>으로 반 전체 빠르기를 골라요. 너무 빠르면 <b>😵 벅참</b>, 너무 느리면 <b>😴 지루함</b>이 떠요. 그 사람을 <b>톡</b> 하면 옆에서 챙겨요.",
    "<b>❓ 질문</b>은 사라지기 전에 톡! 챙기는 동안은 진도가 잠깐 멈춰요. 시간 안에 <b>다섯 단계</b>를 끝내요."],
  steps: () => [["🐢🐇", "빠르기 맞추기"], ["😵", "톡 해서 챙기기"], ["❓", "질문 받기"]],
  css: CSS,
  run(host, ez, finish, skill, opts = {}) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.pioneer2;
    const ctx = opts.ctx || {}, hk = HB[ctx.hb] ? ctx.hb : ctx.old ? "_" : pick(Object.keys(HB)), hb = HB[hk] || ["🎟️", ctx.hn || "취미"], nm = ctx.nm || hb[1], STP = STEPS[hk] || STEPS._;
    const ezf = 1 + (ez - 1) * 0.5, sec = SEC * ezf, qT = Q_T * ezf;
    const F = frame(host, "pioneer2", "클래스 진행", "", "", [1, 2, 3].map((p) => `<button class="mg-btn a6pn2-sp" data-p="${p}">${SPD[p][0]} ${SPD[p][1]}<small>${p === 1 ? "꼼꼼히" : p === 2 ? "알맞게" : "쭉쭉"}</small></button>`).join(""));
    const face = shuffle(FACES), sp = classOf(), ST = sp.map((v, i) => ({ sp: v, f: face[i], lost: 0, bored: 0, sat: 80, st: "", q: 0, qT: 0 }));
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6pn2"><div class="a6pn2-p"><b><span>${hb[0]} 「${nm}」 원데이 클래스</span><small data-pc>0%</small></b><div class="a6pn2-sg">${STP.map((s) => `<div><i></i><span>${s}</span></div>`).join("")}</div></div>
      <div class="a6pn2-g">${ST.map((x, i) => `<div class="a6pn2-s" data-i="${i}" role="button" aria-label="${SPD[x.sp][1]} 배우는 수강생"><div class="f" style="background-image:url(img/body/${x.f}.webp);background-position:${exPos("neutral")}"></div><span class="k">${SPD[x.sp][0]}</span><span class="bb l">😵</span><span class="bb b">😴</span><span class="bb q">❓</span><div class="sat"><i></i></div><b>${SPD[x.sp][1]} 배움</b></div>`).join("")}</div><div class="a6pn2-tip"></div></div>`);
    const IN = F.stage.querySelector(".a6pn2"), tip = IN.querySelector(".a6pn2-tip"), CE = [...IN.querySelectorAll(".a6pn2-s")], SG = [...IN.querySelectorAll(".a6pn2-sg div")], pc = IN.querySelector("[data-pc]"), SPB = [...F.foot.querySelectorAll("[data-p]")];
    let phase = "wait", over = false, tm = null, raf = 0, pace = 2, prog = 0, hold = 0, nextQ = 0, t0 = 0, lastT = 0, qa = 0, qm = 0, helps = 0, stepNow = -1, tut = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const say = (h, cls = "") => { tip.className = "a6pn2-tip " + cls; tip.innerHTML = h; };
    const now = () => performance.now() / 1000;
    const setPace = (p) => { pace = p; SPB.forEach((b) => b.classList.toggle("on", +b.dataset.p === p)); };
    SPB.forEach((b) => (b.onclick = () => { if (over || phase === "wait") return; if (+b.dataset.p !== pace) { setPace(+b.dataset.p); SFX.tick(); vib(6); } if (phase === "tut" && tut === 3) tutStep(4); }));
    const look = (x, i) => {
      const el = CE[i]; el.classList.toggle("lost", x.st === "lost"); el.classList.toggle("bored", x.st === "bored"); el.classList.toggle("ask", !!x.q);
      const ex = x.q ? "surprised" : x.st === "lost" ? "sad" : x.st === "bored" ? "angry" : x.sat >= 70 ? "smile" : "neutral";
      if (x.ex !== ex) { x.ex = ex; el.querySelector(".f").style.backgroundPosition = exPos(ex); }
      const bar = el.querySelector(".sat"); bar.firstChild.style.transform = `scaleX(${clamp(x.sat / 100, 0, 1)})`; bar.classList.toggle("low", x.sat < 45);
    };
    const drawProg = () => { SG.forEach((el, k) => { el.firstChild.style.transform = `scaleX(${clamp((prog - k * 20) / 20, 0, 1)})`; el.classList.toggle("now", phase !== "end" && Math.floor(prog / 20) === k); }); pc.textContent = `${Math.round(clamp(prog, 0, 100))}%`; };
    // 사람을 톡: 질문 먼저, 그다음 벅참·지루함
    const tap = (i) => {
      if (over || (phase !== "play" && phase !== "tut")) return; const x = ST[i], el = CE[i];
      if (x.q) { x.q = 0; x.sat = Math.min(100, x.sat + 4); hold = Math.max(hold, HELP * 0.7); if (phase === "play") qa++; F.hit(el, 1, "#ffd166"); F.float(el, "답했어요", ""); }
      else if (x.st) { const was = x.st; x.st = ""; x.lost = 0; x.bored = 0; x.sat = Math.min(100, x.sat + 3); hold = Math.max(hold, HELP); if (phase === "play") helps++; F.hit(el, 1, was === "lost" ? "#ff8a7a" : "#7fb4ff"); F.float(el, was === "lost" ? "다시 보여 줌" : "심화 과제", ""); }
      else { SFX.tick(); return; }
      el.classList.remove("hint"); look(x, i);
      if (phase === "tut") tutStep(tut + 1);
    };
    CE.forEach((el, i) => el.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(i); }));
    // ── 리허설: 벅찬 사람 톡 → 질문 톡 → 속도 버튼. 진도는 안 간다 ──
    const tutStep = (n) => {
      tut = n; CE.forEach((el) => el.classList.remove("hint"));
      if (n === 1) { const i = ST.findIndex((x) => x.sp === 1) >= 0 ? ST.findIndex((x) => x.sp === 1) : 0; ST[i].st = "lost"; look(ST[i], i); CE[i].classList.add("hint"); say(`<span class="a6pn2-tut">리허설 1/3</span><b>😵 벅찬 사람</b>이 있어요. 그 사람을 <b>톡</b> 해서 옆에서 다시 보여 줘요.`); if (auto) later(() => tap(i), 400); }
      else if (n === 2) { const i = ST.findIndex((x) => x.sp === 3) >= 0 ? ST.findIndex((x) => x.sp === 3) : 1; ST[i].q = 1; ST[i].qT = 99; look(ST[i], i); CE[i].classList.add("hint"); say(`<span class="a6pn2-tut">리허설 2/3</span><b>❓ 질문</b>이 왔어요. 사라지기 전에 <b>톡</b>!`, "ok"); if (auto) later(() => tap(i), 400); }
      else if (n === 3) { const c = [1, 2, 3].map((p) => ST.filter((x) => x.sp === p).length); say(`<span class="a6pn2-tut">리허설 3/3</span>오늘 반은 🐢 ${c[0]} · 🚶 ${c[1]} · 🐇 ${c[2]}명. 아래 <b>속도 버튼</b>으로 반 빠르기를 골라 봐요.`, "ok"); if (auto) later(() => SPB[1].click(), 400); }
      else { ST.forEach((x, i) => { x.st = ""; x.q = 0; x.lost = x.bored = 0; look(x, i); }); say(`<span class="a6pn2-tut">리허설</span>좋아요! 이제 진짜 클래스예요. 빠르기는 중간에 바꿔도 돼요.`, "ok"); phase = "wait"; later(startPlay, auto ? 300 : 1500); }
    };
    const startPlay = () => {
      phase = "play"; SFX.whoosh(); t0 = lastT = now(); nextQ = t0 + 2.2; prog = 0; drawProg();
      say(`「${nm}」 클래스 시작! <b>${STP[0]}</b>부터 해요.`); tm = timer(sec, F.bar, () => end(true)); loop();
    };
    const loop = () => {
      if (over || !host.isConnected) return; const t = now(), dt = Math.min(0.1, t - lastT); lastT = t;
      if (hold > 0) hold -= dt; else prog += RATE[pace] * dt;
      const sn = Math.min(4, Math.floor(prog / 20)); if (sn !== stepNow) { if (stepNow >= 0) { SFX.ding(stepNow); F.burst(SG[stepNow], "#7be3a6", RM() ? 2 : 8); } stepNow = sn; if (prog < 100) { F.msg(`${sn + 1}단계 · ${STP[sn]}`); say(`${sn + 1}단계 <b>${STP[sn]}</b>. 빠르기는 중간에 바꿔도 돼요.`); } }
      ST.forEach((x, i) => {
        const d = pace - x.sp;
        if (!x.st) { if (d > 0) x.lost += d * LOST * dt / ezf; else if (d < 0) x.bored += -d * BORED * dt / ezf; else { x.lost = Math.max(0, x.lost - 0.15 * dt); x.bored = Math.max(0, x.bored - 0.15 * dt); }
          if (x.lost >= 1) { x.st = "lost"; tone(420, 0.08, "triangle", 0.06, -120); } else if (x.bored >= 1) { x.st = "bored"; tone(300, 0.1, "sine", 0.05, -60); } }
        else x.sat -= DRAIN * dt;
        if (x.q && t > x.qT) { x.q = 0; x.sat -= 10; qm++; F.float(CE[i], "질문을 놓쳤어요", "bad"); }
        x.sat = clamp(x.sat, 0, 100); look(x, i);
      });
      if (t >= nextQ) { const free = ST.map((x, i) => (x.q ? -1 : i)).filter((i) => i >= 0); if (free.length) { const i = pick(free); ST[i].q = 1; ST[i].qT = t + qT; SFX.pop(); F.float(CE[i], pick(QS), ""); look(ST[i], i); if (auto === "good") later(() => tap(i), 500); } nextQ = t + Q_GAP[0] + rnd() * (Q_GAP[1] - Q_GAP[0]); }
      if (auto === "good") ST.forEach((x, i) => { if (x.st && !x.wait) { x.wait = 1; later(() => { x.wait = 0; tap(i); }, 450); } });
      drawProg(); F.sc.textContent = `${stepNow + 1}/5단계`;
      if (prog >= 100) return end(false);
      raf = requestAnimationFrame(loop);
    };
    const end = (timeUp) => {
      if (over) return; over = true; phase = "end"; cancelAnimationFrame(raf); const left = tm ? clamp(tm.left() / sec, 0, 1) : 0; if (tm) tm.stop(); if (!host.isConnected) return;
      prog = clamp(prog, 0, 100); drawProg(); SPB.forEach((b) => (b.disabled = true));
      const sat = ST.reduce((a, x) => a + x.sat, 0) / ST.length / 100, done = prog / 100, qs = qa + qm ? qa / (qa + qm) : 1, happy = ST.filter((x) => x.sat >= 60).length;
      const score = clamp(0.55 * sat + 0.3 * done + 0.15 * qs + (done >= 1 ? 0.05 * left : 0), 0, 1);
      ST.forEach((x, i) => { x.st = ""; x.q = 0; look(x, i); CE[i].querySelector(".f").style.backgroundPosition = exPos(x.sat >= 60 ? "smile" : "sad"); });
      say(timeUp ? `시간이 다 됐어요. <b>${STP[Math.min(4, stepNow)]}</b>에서 마무리했어요.` : `다섯 단계 끝! 다들 만든 걸 들고 사진을 찍었어요.`, score >= 0.6 ? "ok" : "ng");
      if (done >= 1) { SFX.stamp(); CE.forEach((el, i) => setTimeout(() => { if (host.isConnected && ST[i].sat >= 60) F.burst(el, "#ffd166", RM() ? 2 : 6); }, 100 + i * 110)); }
      const extra = [happy < ST.length ? `아쉬워한 수강생 ${ST.length - happy}명. 빠르기가 안 맞았거나 오래 혼자였어요.` : "여섯 명 모두 웃으며 돌아갔어요. 후기가 기대돼요.", qm ? `놓친 질문 ${qm}개.` : ""].filter(Boolean).join("<br>");
      setTimeout(() => { if (host.isConnected) finish(score, `만족한 수강생 <b>${happy}/${ST.length}</b> · 진도 ${Math.round(done * 100)}%`, extra, [["수강생 만족", sat], ["진도", done], ["질문 답하기", qs]]); }, 1400);
    };
    setPace(2); drawProg(); ST.forEach((x, i) => look(x, i));
    say(`오늘 수강생은 여섯 명. 머리 위 그림이 배우는 빠르기예요.`);
    later(() => { if (opts.retry) startPlay(); else { phase = "tut"; tutStep(1); } }, 500);
  },
};
