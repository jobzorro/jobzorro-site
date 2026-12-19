// 미니게임 4탄(insta4) "이건 구도 맛집 각": 인별그램(12-19 플랫폼 묶음). 사진 피드·룸인처럼 그림이 먼저 보이는 곳에서 나온다(mg_pick.js).
// 같은 소재를 찍은 사진 석 장이 나란히 뜬다. 흠 없는 한 장만 톡. 흠은 네 가지:
//   ① 소재가 한가운데 박혔거나 가장자리에서 잘림(잘 찍은 사진은 소재가 3등분 선이 만나는 점에 있다) ② 수평이 기울었다 ③ 너무 어둡거나 하얗게 날아갔다 ④ 구석에 손가락이 걸렸다
// 8판. 판마다 제한 시간. 뒤로 갈수록 흠이 작아진다. 맞히면 그 사진이 내 피드(룸인이면 방 벽의 액자)에 붙는다.
// 그림 파일 없이 CSS 로 그린다(두 색 띠 = 수평선, 소재 이모지, 밝기 필터, 살구색 손가락). 소재·낱말은 opts.ctx(mg_pick.js mgCtx: plat·topic)로 받고, 없으면 아무거나.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, rint, pick, shuffle, clamp, RM } from "../mg.js";

const SUBJ = { food: ["🍜", "🍰", "☕"], pet: ["🐶", "🐱"], travel: ["🗼", "⛰️"], fit: ["🏃", "👟"], fashion: ["👗", "👜"], space: ["🛋️", "🪴"], career: ["💼", "📓"], daily: ["☀️", "🚲"] };
const INDOOR = { food: 1, fashion: 1, space: 1, career: 1 };
// 배경 두 띠 [위, 아래]. 바깥은 하늘·땅, 안은 벽·탁자
const TH = {
  out: [["linear-gradient(#8fd0ff,#d9f1ff)", "linear-gradient(#7cc47a,#4f9a57)"], ["linear-gradient(#ffb37a,#ffe0b0)", "linear-gradient(#5b6f9a,#3d4c73)"], ["linear-gradient(#a9c6ff,#e8efff)", "linear-gradient(#d9c9a8,#b9a57e)"]],
  in: [["linear-gradient(#f3e6d6,#e8d5bf)", "linear-gradient(#b98a62,#8f6645)"], ["linear-gradient(#dfe6ee,#c9d3df)", "linear-gradient(#f7f3ec,#ddd5c6)"], ["linear-gradient(#e9d9ee,#d8c3e0)", "linear-gradient(#6d5a7c,#51425e)"]],
};
const WHY = { center: "한가운데 박힘", cut: "가장자리에서 잘림", tilt: "수평이 기울었음", dark: "너무 어두움", bright: "하얗게 날아감", finger: "손가락이 걸림" };
const GROUPS = [["center", "cut"], ["tilt"], ["dark", "bright"], ["finger"]];
const CORNER = ["right", "left"];
const N = 8, SC = 1.32, T0 = 7, T1 = 5; // 판 수 · 기울여도 빈틈이 안 보이게 키우는 배수 · 첫 판·끝 판 제한 시간(초)
const iv = (v) => 50 + (v - 50) / SC; // 보이는 자리(%) → 키운 그림 안 자리(%)

// 잘 찍은 사진 한 장(소재는 3등분 선이 만나는 점, 수평선은 아래 3등분 선)
function good(em, th) { return { em, th, x: rnd() < 0.5 ? 33.3 : 66.7, y: 66.7, hz: 66.7, tilt: 0, br: 1, fin: 0, fc: "right", bad: null }; }
// 흠 하나 넣기. d = 0(첫 판) ~ 1(끝 판): 클수록 흠이 작다
export function flaw(P, kind, d) {
  P = { ...P, bad: kind };
  if (kind === "center") { P.x = 50; P.y = 50; P.hz = 50; }
  else if (kind === "cut") { const e = d > 0.6 ? 8 : 1; P.x = rnd() < 0.5 ? e : 100 - e; }
  else if (kind === "tilt") P.tilt = (rnd() < 0.5 ? -1 : 1) * (10 - 6 * d);
  else if (kind === "dark") P.br = 0.42 + 0.24 * d;
  else if (kind === "bright") P.br = 1.95 - 0.5 * d;
  else if (kind === "finger") { P.fin = 2.1 - 0.9 * d; P.fc = CORNER[rint(2)]; }
  return P;
}
// 한 판: 잘 찍은 한 장 + 흠이 서로 다른 두 장
export function roundOf(d, em, th, kinds) {
  const ks = kinds || shuffle(GROUPS).slice(0, 2).map((g) => g[rint(g.length)]);
  return shuffle([good(em, th), flaw(good(em, th), ks[0], d), flaw(good(em, th), ks[1], d)]);
}
const photo = (P, cls = "", guide = false) => `<div class="a6ig4-ph ${cls}"><div class="sc" style="transform:rotate(${P.tilt.toFixed(1)}deg) scale(${SC});filter:brightness(${P.br.toFixed(2)})${P.br > 1.2 ? " contrast(.72) saturate(.7)" : ""}"><i class="sky" style="height:${iv(P.hz).toFixed(1)}%;background:${P.th[0]}"></i><i class="gnd" style="top:${iv(P.hz).toFixed(1)}%;background:${P.th[1]}"></i><b style="left:${iv(P.x).toFixed(1)}%;top:${iv(P.y).toFixed(1)}%">${P.em}</b></div>${P.fin ? `<i class="fin" style="width:${P.fin.toFixed(2)}em;height:${P.fin.toFixed(2)}em;${P.fc}:-${(P.fin * 0.4).toFixed(2)}em;bottom:-${(P.fin * 0.4).toFixed(2)}em"></i>` : ""}${guide ? `<i class="gl"></i>` : ""}</div>`;

const CSS = `
.a6ig4{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#4a3350,#17131f 78%);user-select:none;-webkit-user-select:none;overflow:hidden}
.a6ig4-tip{flex:0 0 auto;min-height:38px;font-size:12.5px;line-height:1.4;color:#f0e9f6;background:#0008;border:1px solid #4a3a55;border-radius:10px;padding:5px 9px;word-break:keep-all}
.a6ig4-tip b{color:#ffe066}
.a6ig4-tip.ok{border-color:#3cbf7a}.a6ig4-tip.ng{border-color:#ff5a6a}
.a6ig4-tut{display:inline-block;font-size:10.5px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:6px;padding:1px 6px;margin-right:5px}
.a6ig4-row{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.a6ig4-ph{position:relative;aspect-ratio:4/5;border-radius:9px;overflow:hidden;background:#222;font-size:34px;border:3px solid #fff;box-shadow:0 3px 8px #0008;cursor:pointer;box-sizing:border-box}
.a6ig4-row .a6ig4-ph{animation:a6ig4in .25s ease-out}
@keyframes a6ig4in{from{transform:translateY(14px);opacity:0}}
.a6ig4-ph .sc{position:absolute;inset:0;transform-origin:50% 50%}
.a6ig4-ph .sky{position:absolute;left:0;right:0;top:0}
.a6ig4-ph .gnd{position:absolute;left:0;right:0;bottom:0}
.a6ig4-ph .sc b{position:absolute;font-size:1em;line-height:1;font-weight:400;transform:translate(-50%,-50%);filter:drop-shadow(0 2px 2px #0004)}
.a6ig4-ph .fin{position:absolute;border-radius:50%;background:radial-gradient(circle at 42% 38%,#f9cfb3,#e3a385 70%,#d18f73);filter:blur(.7px)}
.a6ig4-ph .gl{position:absolute;inset:0;pointer-events:none}
.a6ig4-ph .gl:before{content:"";position:absolute;top:0;bottom:0;left:33.33%;width:33.34%;border-left:1px dashed #fffc;border-right:1px dashed #fffc;box-sizing:border-box}
.a6ig4-ph .gl:after{content:"";position:absolute;left:0;right:0;top:33.33%;height:33.34%;border-top:1px dashed #fffc;border-bottom:1px dashed #fffc;box-sizing:border-box}
.a6ig4-ph small{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;line-height:17px;background:#000c;color:#ffc2c2;text-align:center;font-weight:800;white-space:nowrap;overflow:hidden}
.a6ig4-ph.good{border-color:#5fe0a0;box-shadow:0 0 0 3px #5fe0a077,0 3px 8px #0008}
.a6ig4-ph.good small{color:#b9f5cf}
.a6ig4-ph.bad{border-color:#ff7a8a}
.a6ig4-ph.dim{opacity:.6}
.a6ig4-h{flex:0 0 auto;display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:800;color:#e8dff0;margin-top:auto}
.a6ig4-h b{color:#ffe066}
.a6ig4-fd{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#fff;border-radius:12px;padding:6px}
.a6ig4-fd.room{background:linear-gradient(#e9ecff,#d3d8f5);gap:7px;padding:8px}
.a6ig4-c{position:relative;aspect-ratio:1;border-radius:4px;background:#ece7f0;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#b9aec4;font-size:15px;font-weight:900}
.a6ig4-fd.room .a6ig4-c{border:3px solid #8a6b4a;border-radius:3px;background:#f5f1ea;box-shadow:0 2px 3px #0003}
.a6ig4-c.x{background:#d9d3de;color:#9a8fa6}
.a6ig4-c .a6ig4-ph{position:absolute;inset:0;aspect-ratio:auto;border:0;border-radius:0;box-shadow:none;font-size:22px;cursor:default;animation:a6ig4pop .3s ease-out}
@keyframes a6ig4pop{from{transform:scale(.4);opacity:0}}
@media (max-height:690px){.a6ig4{gap:5px;padding:6px}.a6ig4-ph{font-size:30px}.a6ig4-row{padding:0 14px}.a6ig4-fd{padding:5px 34px}.a6ig4-fd.room{padding:6px 34px}.a6ig4-c .a6ig4-ph{font-size:18px}}
@media (prefers-reduced-motion:reduce){.a6ig4-row .a6ig4-ph,.a6ig4-c .a6ig4-ph{animation:none}}
`;

export const GAME = {
  key: "insta4", base: "insta", n: "이건 구도 맛집 각", desc: "사진 석 장 중 구도가 살아 있는 한 장만 골라 피드를 채워요", jc: "#ff8fc8",
  how: ["처음엔 <b>리허설</b>로 두 번 해 보고 시작해요. 같은 걸 찍은 사진 <b>석 장</b>이 떠요. 흠 없는 <b>한 장</b>만 톡!",
    "잘 찍은 사진은 소재가 <b>3등분 선이 만나는 점</b>에 있고 <b>수평</b>이 반듯해요. 한가운데 박히거나 가장자리에서 잘리면 흠이에요.",
    "<b>너무 어둡거나 하얗게 날아간</b> 사진, 구석에 <b>손가락</b>이 걸린 사진도 흠! 뒤로 갈수록 흠이 작아져요."],
  steps: () => [["🖼️", "석 장 보기"], ["📐", "구도·수평"], ["👆", "한 장만 톡"]],
  css: CSS,
  run(host, ez, finish, skill, opts = {}) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.insta4;
    const ctx = opts.ctx || {}, topic = SUBJ[ctx.topic] ? ctx.topic : pick(Object.keys(SUBJ)), room = ctx.plat === "room";
    const W = room ? { feed: "방 벽", unit: "액자", put: "벽에 걸었어요" } : { feed: "내 피드", unit: "칸", put: "피드에 올렸어요" };
    const ezf = 1 + (ez - 1) * 0.5, ths = TH[INDOOR[topic] ? "in" : "out"];
    const F = frame(host, "insta4", "이건 구도 맛집 각");
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6ig4"><div class="a6ig4-tip"></div><div class="a6ig4-row"></div><div class="a6ig4-h"><span>${W.feed}</span><span><b data-n>0</b>/${N}${room ? " 액자" : "장"}</span></div><div class="a6ig4-fd${room ? " room" : ""}">${Array.from({ length: N }, () => `<div class="a6ig4-c">＋</div>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6ig4"), tip = IN.querySelector(".a6ig4-tip"), row = IN.querySelector(".a6ig4-row"), cells = [...IN.querySelectorAll(".a6ig4-c")], nEl = IN.querySelector("[data-n]");
    const st = { ok: 0, spd: 0, run: 0, best: 0, miss: {} };
    let phase = "wait", over = false, tm = null, i = 0, cur = null, lock = true, T = T0, tutI = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const say = (h, cls = "") => { tip.className = "a6ig4-tip " + cls; tip.innerHTML = h; };
    const show = (L, guide) => {
      cur = L; lock = false;
      row.innerHTML = L.map((P) => photo(P, "", guide)).join("");
      [...row.children].forEach((el, k) => { el.onclick = () => tap(k); });
      SFX.pop();
    };
    // 고른 뒤: 흠 이름을 사진 아래에 띄운다
    const reveal = (k) => [...row.children].forEach((el, j) => { const P = cur[j]; el.classList.add(P.bad ? (j === k ? "bad" : "dim") : "good"); el.insertAdjacentHTML("beforeend", `<small>${P.bad ? WHY[P.bad] : "잘 찍은 사진"}</small>`); });
    const tap = (k) => {
      if (lock || over || !cur) return; lock = true;
      const P = k >= 0 ? cur[k] : null, hit = !!P && !P.bad, el = k >= 0 ? row.children[k] : null, gEl = row.children[cur.findIndex((x) => !x.bad)];
      const left = tm ? tm.left() : 0; if (tm) { tm.stop(); tm = null; }
      reveal(k);
      if (phase === "tut") {
        if (hit) { F.hit(el, 1, "#5fe0a0"); } else if (el) F.miss(el);
        say(`<span class="a6ig4-tut">리허설</span>${hit ? "맞아요! 소재가 <b>선이 만나는 점</b>에 있고 흠이 없어요." : `그 사진은 <b>${WHY[P.bad]}</b>. 초록 테두리가 잘 찍은 사진이에요.`}`, hit ? "ok" : "ng");
        tutI++; return later(tutNext, auto ? 250 : 1900);
      }
      const c = cells[i];
      if (hit) {
        st.ok++; st.run++; st.best = Math.max(st.best, st.run); st.spd += clamp(left / T, 0, 1);
        F.hit(el, 1, "#5fe0a0"); c.className = "a6ig4-c"; c.innerHTML = photo(P, "mini"); F.burst(c, "#ffd166", RM() ? 2 : 6);
        say(`좋아요! ${W.put}.`, "ok");
      } else {
        st.run = 0; const why = P ? P.bad : "time"; st.miss[why] = (st.miss[why] || 0) + 1;
        if (el) F.miss(el); else { F.miss(gEl); tone(260, 0.12, "triangle", 0.08, -60); }
        c.className = "a6ig4-c x"; c.textContent = "✕";
        say(P ? `그 사진은 <b>${WHY[P.bad]}</b>. 이번 ${W.unit}은 비워 둬요.` : `시간 초과! 이번 ${W.unit}은 비워 둬요.`, "ng");
      }
      nEl.textContent = st.ok; i++;
      later(i >= N ? end : next, auto ? 200 : hit ? 800 : 1400);
    };
    // ── 리허설: 두 번(수평·한가운데 → 밝기·손가락). 3등분 선이 보이고 시계는 안 간다 ──
    const TUT = [["tilt", "center"], ["dark", "finger"]];
    const tutNext = () => {
      if (tutI >= TUT.length) { phase = "wait"; row.innerHTML = ""; say(`<span class="a6ig4-tut">리허설</span>좋아요! 이제 선 없이 <b>${N}판</b>. 빨리 고를수록 점수가 높아요.`); return later(startPlay, auto ? 300 : 1700); }
      phase = "tut";
      say(`<span class="a6ig4-tut">리허설 ${tutI + 1}/${TUT.length}</span>${["<b>수평</b>이 반듯하고 소재가 <b>선이 만나는 점</b>에 있는 사진을 톡!", "이번엔 <b>밝기</b>와 구석의 <b>손가락</b>을 봐요. 흠 없는 한 장을 톡!"][tutI]}`);
      show(roundOf(0, pick(SUBJ[topic]), pick(ths), TUT[tutI]), true);
      if (auto) later(() => tap(auto === "good" ? cur.findIndex((x) => !x.bad) : cur.findIndex((x) => x.bad)), 300);
    };
    const startPlay = () => { phase = "play"; SFX.whoosh(); i = 0; next(); };
    const next = () => {
      const d = i / (N - 1); T = (T0 - (T0 - T1) * d) * ezf;
      F.sc.textContent = `${i + 1}/${N}판`;
      say(i === 0 ? "흠 없는 <b>한 장</b>만 톡! 구도 · 수평 · 밝기 · 손가락." : i === N - 1 ? "마지막 판! 흠이 아주 작아요." : d > 0.5 ? "흠이 작아졌어요. 잘 봐요." : "흠 없는 <b>한 장</b>만 톡!");
      show(roundOf(d, pick(SUBJ[topic]), pick(ths)), false);
      tm = timer(T, F.bar, () => tap(-1));
      if (auto) later(() => tap(auto === "good" ? cur.findIndex((x) => !x.bad) : cur.findIndex((x) => x.bad)), 260);
    };
    const end = () => {
      if (over) return; over = true; if (tm) tm.stop(); if (!host.isConnected) return;
      const acc = st.ok / N, spd = st.ok ? clamp(st.spd / st.ok / 0.6, 0, 1) : 0, run = st.best / N;
      const score = clamp(0.7 * acc + 0.2 * spd * acc + 0.1 * run, 0, 1);
      row.innerHTML = ""; say(st.ok >= 6 ? (room ? "방 벽이 한 장처럼 이어졌어요!" : "내 피드가 한 장처럼 이어졌어요!") : (room ? `방 벽에 액자 ${st.ok}개를 걸었어요.` : `내 피드에 ${st.ok}장을 올렸어요.`), score >= 0.6 ? "ok" : "ng");
      if (st.ok >= 6) SFX.stamp();
      const top = Object.entries(st.miss).sort((a, b) => b[1] - a[1])[0], extra = top ? (top[0] === "time" ? `시간 초과가 ${top[1]}번 있었어요.` : `가장 많이 속은 흠: <b>${WHY[top[0]]}</b> ${top[1]}번.`) : "한 장도 안 속았어요!";
      setTimeout(() => { if (host.isConnected) finish(score, `잘 찍은 사진 <b>${st.ok}/${N}</b>장 · 가장 긴 연속 ${st.best}장`, extra, [["흠 없는 사진 고르기", acc], ["빠르게 고르기", spd], ["연속으로 맞히기", run]]); }, auto ? 300 : 1200);
    };
    later(() => (opts.retry ? startPlay() : tutNext()), 350);
  },
};
