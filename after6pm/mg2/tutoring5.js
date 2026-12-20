// 미니게임(tutoring5) "쌤 그대로 갈게요": 화상과외 2월 진급 면담 장면의 첫 선택지(수업안을 새로 짜서 보여 준다)에 붙는 판(12-20 재미 재검토 5번 ②, 규칙 engine/jobs/tutoring.js MG5).
// 진급을 앞둔 학생의 어머니가 다섯 마디를 한다(가끔 학생이 끼어든다). 말마다 '속뜻'을 셋 가운데서 고른다(말 그대로 읽은 것 · 다른 걱정 · 진짜 걱정).
// 맞히면 메모에 그 걱정 표시가 붙는다. 다섯 마디가 끝나면 가장 큰 걱정(세 번 나온 것)에 맞는 제안을 넷 가운데 하나만 한다.
// opts.ctx: { stu 학생 이름, hi 1 = 고등학교에 올라감, dur 같이 한 기간 글 }
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

// 걱정 다섯 갈래: 이름 · 메모 표시 · 속뜻 두 벌 · 마지막 제안
const CAT = {
  grade: { n: "성적", e: "📈", m: ["뒤처질까 봐 걱정이에요", "성적이 오를지 불안해요"], p: "첫 학기 진도표를 한 장으로 보여 드린다" },
  env: { n: "친구", e: "👫", m: ["혼자 다른 길이라 불안해요", "친구들과 멀어질까 걱정이에요"], p: "같은 학교 선배 제자 이야기를 들려 드린다" },
  cost: { n: "비용", e: "💸", m: ["수업료가 부담돼요", "들인 돈만큼 남는지 궁금해요"], p: "교재는 내가 만들고 값은 그대로 둔다" },
  kid: { n: "아이 마음", e: "💭", m: ["아이 마음을 알고 싶어요", "아이가 지쳤을까 걱정이에요"], p: "아이와 따로 10분 이야기해 본다" },
  care: { n: "관리", e: "📋", m: ["더 꼼꼼히 봐 줬으면 해요", "관리받는 느낌이 필요해요"], p: "매주 숙제 점검표를 보내 드린다" },
};
// 말 [걱정, 하는 사람(m 엄마 · k 학생), 말, 말 그대로 읽은 것, 속뜻을 따로 쓸 때]
const LINES = [
  ["grade", "m", "요즘 애들은 벌써 고등 수학을 두 바퀴 돌았대요.", "진도를 두 배로 빼 달라는 말"],
  ["grade", "m", "이번 겨울 방학이 제일 중요하다고들 하더라고요.", "방학 수업을 늘려 달라는 말"],
  ["grade", "m", "지난 시험 점수 보고 저는 솔직히 좀 놀랐어요.", "시험이 어려웠다는 말"],
  ["grade", "m", "학원은 들어갈 때 레벨 테스트부터 본대요.", "레벨 테스트를 봐 달라는 말"],
  ["env", "m", "다들 역 앞 큰 학원 상담을 받았대요.", "학원 위치를 알려 주는 말"],
  ["env", "m", "{이름}만 집에서 화면으로 하잖아요.", "화면이 작다는 말"],
  ["env", "m", "{학교} 가면 친구들끼리 학원에서 만난대요.", "학원 시간표가 궁금하다는 말"],
  ["env", "m", "단톡방에서 학원 얘기만 나오면 저는 할 말이 없어요.", "단톡방이 시끄럽다는 말"],
  ["cost", "m", "학원은 교재비까지 다 들어 있다던데요.", "교재를 바꿔 달라는 말"],
  ["cost", "m", "동생도 내년부터 뭘 시켜야 해서요.", "동생도 가르쳐 달라는 말"],
  ["cost", "m", "요즘 장 보러 가면 다 올랐더라고요.", "물가 이야기일 뿐"],
  ["cost", "m", "학원은 형제 할인이 있다더라고요.", "할인 제도를 알려 주는 말"],
  ["kid", "m", "얘가 요즘 방에서 말이 없어요.", "방이 조용하다는 말"],
  ["kid", "m", "학교 끝나고 학원까지 가면 밤 10시래요.", "시간표를 알려 주는 말"],
  ["kid", "k", "…저는 아무 데나 괜찮아요.", "어디든 상관없다는 말", "바뀌는 게 사실 무서워요"],
  ["kid", "k", "쌤 수업은… 질문하기는 편해요.", "질문이 많다는 말", "쌤이랑 계속하고 싶어요"],
  ["care", "m", "학원은 매일 숙제 검사를 해 준대요.", "숙제를 늘려 달라는 말"],
  ["care", "m", "저는 회사 다니느라 숙제를 봐 줄 틈이 없어요.", "회사가 바쁘다는 말"],
  ["care", "m", "학원은 결석하면 바로 문자가 온대요.", "문자 기능 이야기"],
  ["care", "m", "지난달엔 무슨 수업을 했는지 저는 하나도 몰랐어요.", "수업이 어려웠다는 말"],
];
const MOMS = ["c007", "c016", "c036", "c003"];
const NAMES = ["서윤", "지호", "하린", "도윤", "예린", "시우", "유나", "준서"];
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const N = 5;

const CSS = `
.a6t5{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#203a3a,#10171f 72%);overflow:auto}
.a6t5-op{flex:0 0 auto;display:flex;align-items:center;gap:9px;min-height:74px;background:#0d1a1e;border:1px solid #28464a;border-radius:12px;padding:6px 9px;color:#e6f2ef;transition:border-color .2s}
.a6t5-op .p{flex:0 0 auto;width:44px;height:58px;border-radius:9px;background:#2d4a48 0 0/300% 346.15% no-repeat;display:flex;align-items:center;justify-content:center;font-size:30px}
.a6t5-op div.w{flex:1;min-width:0;line-height:1.42}
.a6t5-op small{display:block;font-size:11px;font-weight:800;color:#8fb8b2}
.a6t5-op b{display:block;font-size:14px;word-break:keep-all}
.a6t5-op.ok{border-color:#3cbf7a}.a6t5-op.ng{border-color:#ff5a6a}
.a6t5-lt{flex:0 0 auto;height:5px;border-radius:3px;background:#22343a;overflow:hidden}
.a6t5-lt i{display:block;height:100%;width:100%;background:#7fe0c0;transform-origin:left;transition:transform .1s linear}
.a6t5-memo{flex:0 0 auto;display:flex;align-items:center;gap:6px;background:linear-gradient(#fffef6,#f3eedc);color:#2a2620;border-radius:10px;padding:6px 9px;box-shadow:0 3px 10px #0008}
.a6t5-memo small{flex:0 0 auto;font-size:11px;font-weight:900;color:#7a6f50}
.a6t5-memo span{flex:1;min-width:0;display:flex;gap:5px;justify-content:flex-end}
.a6t5-memo span i{font-style:normal;width:30px;height:30px;border-radius:8px;background:#e6e0cb;display:flex;align-items:center;justify-content:center;font-size:17px}
.a6t5-memo span i.x{background:#f3d3d3;color:#b3261e;font-size:15px;font-weight:900}
.a6t5-memo span i.on{animation:a6t5pop .3s ease-out}
.a6t5-q{flex:0 0 auto;font-size:12px;font-weight:800;color:#bfe9df;text-align:center;margin-top:2px}
.a6t5-ch{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:6px}
.a6t5-ch button{min-height:46px;background:linear-gradient(#fffdf7,#f1ecdf)!important;color:#2a2620!important;border:0!important;border-radius:10px;padding:7px 10px;font-size:13.5px;font-weight:800;line-height:1.35;word-break:keep-all;text-align:left;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007;animation:a6t5in .25s ease-out both}
.a6t5-ch button:active{transform:translateY(2px)}
.a6t5-ch button.ok{background:linear-gradient(#e6fff0,#c9f5dc)!important}
.a6t5-ch button.ng{background:linear-gradient(#ffe9ec,#ffd0d6)!important}
.a6t5-ch button:disabled{box-shadow:none;opacity:.85}
.a6t5-ch button em{font-style:normal;margin-right:6px}
@keyframes a6t5in{from{transform:translateY(8px);opacity:0}}
@keyframes a6t5pop{from{transform:scale(.4)}}
@media (max-height:640px){.a6t5-ch button{min-height:42px;font-size:12.5px;padding:5px 8px}.a6t5-op{min-height:62px}}
`;

export const GAME = {
  key: "tutoring5", base: "tutoring", n: "쌤 그대로 갈게요", desc: "진급을 앞둔 학생 어머니의 말에서 속뜻을 읽고, 가장 큰 걱정에 맞는 제안을 해요",
  how: ["진급을 앞둔 학생의 <b>어머니</b>가 한마디씩 해요. 가끔 <b>학생</b>도 끼어들어요.", "말 그대로가 아니라 <b>속뜻</b>을 셋 중에서 골라요. 맞히면 메모에 그 <b>걱정 표시</b>가 붙어요. 머뭇거리면 그 말은 놓쳐요.", "다섯 마디가 끝나면 <b>가장 큰 걱정</b>에 맞는 제안을 하나만 해요. 메모에 가장 많이 붙은 표시가 힌트예요."],
  steps: () => [["👂", "말 듣기"], ["💭", "속뜻 고르기"], ["📝", "하나만 제안"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.tutoring5;
    const X = (opts && opts.ctx) || {}, stu = String(X.stu || pick(NAMES)), hi = !!X.hi, sch = hi ? "고등학교" : "중학교";
    const ezf = 1 + (ez - 1) * 0.5, LT = 6.2 * ezf, FT = 8.5 * ezf, sec = 46 * ezf;
    const fill = (t) => t.replaceAll("{이름}", stu).replaceAll("{학교}", sch);
    // 판 만들기: 가장 큰 걱정 하나(세 마디) + 다른 걱정 둘(한 마디씩)
    const keys = shuffle(Object.keys(CAT)), main = keys[0], side = keys.slice(1, 3), none = keys[3];
    const take = (c, n) => shuffle(LINES.filter((l) => l[0] === c)).slice(0, n);
    let order = shuffle([...take(main, 3), ...side.map((c) => take(c, 1)[0])]);
    if (order[0][0] === main && order[1][0] === main && order[2][0] === main) order = [order[0], order[3], order[1], order[4], order[2]]; /* 같은 걱정 셋이 줄줄이 나오지 않게 */
    const rounds = order.map(([c, who, say, lit, m]) => {
      const right = m || pick(CAT[c].m), other = pick(CAT[pick(Object.keys(CAT).filter((k) => k !== c))].m);
      return { c, who, say: fill(say), opts: shuffle([{ t: right, ok: 1 }, { t: lit, ok: 0 }, { t: other, ok: 0 }]) };
    });
    const props = shuffle([main, ...side, none]);
    const momK = pick(MOMS), title = X.name || "쌤 그대로 갈게요";
    const F = frame(host, "tutoring5", title);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6t5"><div class="a6t5-op"><div class="p"></div><div class="w"><small></small><b></b></div></div>
      <div class="a6t5-lt"><i></i></div>
      <div class="a6t5-memo"><small>📝 속뜻 메모</small><span>${Array.from({ length: N }, () => "<i></i>").join("")}</span></div>
      <div class="a6t5-q"></div><div class="a6t5-ch"></div></div>`);
    const IN = F.stage.querySelector(".a6t5"), op = IN.querySelector(".a6t5-op"), opP = op.querySelector(".p"), opS = op.querySelector("small"), opT = op.querySelector("b");
    const ltI = IN.querySelector(".a6t5-lt i"), memo = [...IN.querySelectorAll(".a6t5-memo span i")], qE = IN.querySelector(".a6t5-q"), chE = IN.querySelector(".a6t5-ch");
    let ri = 0, hits = 0, late = 0, fin = 0, phase = "wait", over = false, tm = null, lt = null, ltT0 = 0, ltLen = 0, ltRaf = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const face = (who, ex) => {
      if (who === "k") { opP.style.backgroundImage = "none"; opP.textContent = "🧒"; opS.textContent = `${stu} · 화면 구석에서`; }
      else { opP.textContent = ""; opP.style.backgroundImage = `url(img/body/${momK}.webp)`; opP.style.backgroundPosition = exPos(ex || "neutral"); opS.textContent = `${stu} 어머니`; }
    };
    const ltStop = () => { clearTimeout(lt); cancelAnimationFrame(ltRaf); lt = null; };
    const ltGo = (len, onEnd) => {
      ltStop(); ltT0 = performance.now(); ltLen = len * 1000; ltI.style.transform = "scaleX(1)";
      const loop = () => { if (over || !host.isConnected) return; const k = clamp(1 - (performance.now() - ltT0) / ltLen, 0, 1); ltI.style.transform = `scaleX(${k})`; if (k > 0) ltRaf = requestAnimationFrame(loop); };
      ltRaf = requestAnimationFrame(loop); lt = setTimeout(() => { if (!over && host.isConnected) onEnd(); }, ltLen);
    };
    const btns = () => [...chE.querySelectorAll("button")];
    const ask = () => {
      if (phase === "end") return; if (ri >= N) return final();
      const R = rounds[ri]; face(R.who, "neutral"); op.className = "a6t5-op"; opT.textContent = `"${R.say}"`;
      qE.textContent = `${ri + 1}/${N} · 이 말의 속뜻은?`;
      chE.innerHTML = R.opts.map((o, k) => `<button data-k="${k}" style="animation-delay:${k * 0.06}s">${o.t}</button>`).join("");
      btns().forEach((b) => (b.onclick = () => pickLine(+b.dataset.k)));
      phase = "play"; F.sc.textContent = `${hits}/${N}`;
      ltGo(LT, () => pickLine(-1));
      if (auto) later(() => { const k = auto === "bad" ? R.opts.findIndex((o) => o.t !== undefined && !o.ok) : R.opts.findIndex((o) => o.ok); pickLine(k); }, 800);
    };
    const pickLine = (k) => {
      if (phase !== "play") return; phase = "lock"; ltStop();
      const R = rounds[ri], o = R.opts[k], B = btns(); B.forEach((b) => (b.disabled = true));
      const good = !!o?.ok, slot = memo[ri];
      if (k < 0) { late++; opT.textContent = R.who === "k" ? `"…아니에요."` : `"…선생님, 듣고 계세요?"`; }
      if (good) { hits++; B[k].classList.add("ok"); op.className = "a6t5-op ok"; if (R.who !== "k") opP.style.backgroundPosition = exPos("smile"); slot.textContent = CAT[R.c].e; slot.title = CAT[R.c].n; F.hit(B[k], 1, "#7fe0c0"); }
      else { if (k >= 0) B[k].classList.add("ng"); const r = R.opts.findIndex((x) => x.ok); if (B[r]) B[r].classList.add("ok"); op.className = "a6t5-op ng"; if (R.who !== "k") opP.style.backgroundPosition = exPos("sad"); slot.textContent = "✕"; slot.className = "x"; F.miss(k >= 0 ? B[k] : null); }
      slot.classList.add("on"); ri++; F.sc.textContent = `${hits}/${N}`;
      later(ask, good ? 900 : 1300);
    };
    const final = () => {
      if (phase === "end") return; face("m", "neutral"); op.className = "a6t5-op"; opT.textContent = `"그래서 선생님은, ${sch} 가서도 어떻게 해 주실 건데요?"`;
      qE.textContent = "가장 큰 걱정에 맞는 제안 하나";
      chE.innerHTML = props.map((c, k) => `<button data-k="${k}" style="animation-delay:${k * 0.06}s">${CAT[c].p}</button>`).join("");
      btns().forEach((b) => (b.onclick = () => pickFinal(+b.dataset.k)));
      phase = "fin"; ltGo(FT, () => pickFinal(-1));
      if (auto) later(() => pickFinal(auto === "bad" ? props.indexOf(none) : props.indexOf(main)), 900);
    };
    const pickFinal = (k) => {
      if (phase !== "fin") return; phase = "lock"; ltStop();
      const c = props[k], B = btns(); B.forEach((b) => (b.disabled = true));
      fin = c === main ? 1 : side.includes(c) ? 0.05 : 0;
      if (k >= 0) B[k].classList.add(fin === 1 ? "ok" : "ng"); if (fin !== 1 && B[props.indexOf(main)]) B[props.indexOf(main)].classList.add("ok");
      if (fin === 1) { op.className = "a6t5-op ok"; opP.style.backgroundPosition = exPos("smile"); opT.textContent = `"…그거예요. 제가 걱정한 게 딱 그거였어요."`; SFX.end(); if (!RM()) F.burst(B[k], "#7fe0c0", 12); }
      else { op.className = "a6t5-op ng"; opP.style.backgroundPosition = exPos("sad"); opT.textContent = k < 0 ? `"…생각해 보시고 연락 주세요."` : `"그것도 좋은데요… 제가 걱정한 건 그게 아니라서요."`; tone(200, 0.22, "sawtooth", 0.1, -60); vib(30); }
      end(false);
    };
    const end = (timeUp) => {
      if (over) return; const left = tm ? tm.left() : 0; if (tm) tm.stop(); ltStop(); phase = "end";
      if (!host.isConnected) return;
      const spd = clamp(left / sec, 0, 1);
      const score = clamp(0.02 + 0.12 * hits + (fin === 1 ? 0.3 : fin) + (fin === 1 && hits >= 4 ? 0.08 * spd : 0), 0, 1);
      const line = timeUp ? `시간이 다 갔어요 · 속뜻 <b>${hits}/${N}</b>` : `속뜻 <b>${hits}/${N}</b> · ${fin === 1 ? "<b>가장 큰 걱정</b>을 짚었어요" : "제안이 <b>빗나갔어요</b>"}`;
      const extra = `<div>가장 큰 걱정: ${CAT[main].e} ${CAT[main].n}<small>세 번 나온 걱정이에요. 맞는 제안: ${CAT[main].p}</small></div>${late ? `<div>놓친 말 ${late}마디<small>머뭇거리면 어머니가 다음 말로 넘어가요</small></div>` : ""}`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["속뜻 읽기", hits / N], ["제안", fin === 1 ? 1 : fin > 0 ? 0.3 : 0], ["말 놓치지 않기", clamp(1 - late / 3, 0, 1)]]); }, 1100);
    };
    face("m", "neutral"); opT.textContent = `"선생님, ${sch} 가면 다들 큰 학원으로 옮긴다던데요…"`; qE.textContent = `${stu}${X.dur ? ` · ${X.dur} 같이 했어요` : ""}`;
    later(() => { tm = timer(sec, F.bar, () => end(true)); SFX.whoosh(); ask(); }, 1300);
  },
};
