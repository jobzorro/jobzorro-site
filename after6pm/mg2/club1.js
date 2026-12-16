// 미니게임(club1) "자리 배정": 취미 모임(12-16, 대표 "모임날마다 미니게임하지말고 큰 모임이 발생하면"). 큰 모임이 열릴 때만 나온다(jobs/club_mg_ui.js). 달마다 나오는 투잡 미니게임(ui.js MGJ)에는 끼지 않는다.
// 손님 아홉 명을 세 테이블에 앉힌다: 말 많은 사람은 테이블마다 한 명 · 처음 온 사람과 단골을 섞는다 · 관심사가 같은 사람끼리 붙인다 · 어색한 두 사람(💢)은 떼어 놓는다.
// 조작: 손님을 톡 → 자리를 톡(또는 끌어서 놓기). 앉은 사람도 다시 옮길 수 있다(자리가 차 있으면 서로 바꾼다). 다 앉히면 '모임 시작'으로 일찍 끝낸다.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만). deal · seatScore 는 시험(sim/qa/t_club1216e.mjs)도 쓴다.
import { frame, timer, SFX, tone, vib, shuffle, clamp, RM } from "../mg.js";

const TOPIC = [["🎬", "영화"], ["🏕️", "캠핑"], ["🍰", "빵집"], ["🐶", "강아지"], ["🎮", "게임"], ["📚", "책"]];
const FACES = ["c010", "c013", "c020", "c028", "c031", "c037", "c039", "c044", "c052", "c054", "c055", "c057", "c061", "c063"];
const TABLE = { _: ["창가 자리", "긴 테이블", "소파 자리"], travel: ["버스 앞줄", "버스 가운데", "버스 뒷줄"], run: ["앞 조", "가운데 조", "뒤 조"], soccer: ["스크린 앞", "가운데 자리", "뒷자리"], board: ["1번 판", "2번 판", "3번 판"], band: ["객석 앞줄", "객석 가운데", "객석 뒷줄"], book: ["창가 자리", "책장 옆", "긴 테이블"] };
const PT = { talk: 0.45, mix: 0.2, topic: 0.35, awk: 0.5 }, SEC = 38; // 테이블 점수 몫 · 시간(초)
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 }, exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const R = (n) => Math.floor(Math.random() * n), mixUp = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 한 판: 만점 자리(answer)를 먼저 만들고 섞는다. g = [{ talk 말 많음, neu 처음 온 사람, tp 관심사 번호, awk 어색한 사이 }], answer = 테이블마다 손님 번호 셋
export function deal() {
  const tp = mixUp(TOPIC.map((_, i) => i)), L = [], mix = R(3); // mix: 한 테이블만 혼자 남는 사람의 관심사가 옆 테이블과 같다(헷갈리게)
  for (let t = 0; t < 3; t++) { const lead = R(3), solo = R(3), nn = 1 + R(2), neu = mixUp([0, 1, 2]).slice(0, nn);
    for (let k = 0; k < 3; k++) L.push({ t, talk: k === lead, neu: neu.includes(k), tp: k === solo ? tp[t === mix ? (t + 1) % 3 : 3 + t] : tp[t], awk: false }); }
  const [a, b] = mixUp([0, 1, 2]); L[a * 3 + R(3)].awk = true; L[b * 3 + R(3)].awk = true;
  const g = mixUp(L), answer = [0, 1, 2].map((t) => g.map((x, i) => (x.t === t ? i : -1)).filter((i) => i >= 0));
  return { g: g.map(({ t, ...x }) => x), answer };
}
// 테이블 하나: { v 0~1, why 모자란 이유들 }
export function tableOf(d, ids) {
  const L = ids.map((i) => d.g[i]), n = L.length, why = []; if (!n) return { v: 0, why: ["아무도 안 앉았어요"] };
  const tk = L.filter((x) => x.talk).length, nw = L.filter((x) => x.neu).length, tpMax = Math.max(...L.map((x) => L.filter((y) => y.tp === x.tp).length)); let v = 0;
  if (tk === 1) v += PT.talk; else { why.push(tk ? "서로 말하려고 해요" : "말문을 틀 사람이 없어요"); }
  if (nw > 0 && nw < n) v += PT.mix; else why.push(nw ? "다 처음 본 사이예요" : "늘 보던 얼굴끼리예요");
  if (tpMax >= 2) v += PT.topic; else why.push("관심사가 제각각이에요");
  if (L.filter((x) => x.awk).length === 2) { v -= PT.awk; why.unshift("둘 사이가 어색해요"); }
  return { v: Math.max(0, Math.min(1, v)) * (n / 3), why };
}
export const seatScore = (d, tables) => tables.reduce((a, ids) => a + tableOf(d, ids).v, 0) / 3;

const CSS = `
.a6s1{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#3a2a35,#141427 72%);touch-action:none;user-select:none;-webkit-user-select:none}
.a6s1-t{flex:1 1 0;min-height:84px;max-height:124px;display:flex;align-items:stretch;gap:6px;background:linear-gradient(#5a3d2c,#3d2a20);border:1px solid #8a6448;border-radius:14px;padding:6px;box-shadow:inset 0 2px 0 #ffffff18,0 4px 10px #0007}
.a6s1-t .h{flex:0 0 74px;display:flex;flex-direction:column;justify-content:center;gap:2px;color:#ffe9cf;font-size:12px;font-weight:800;line-height:1.3;word-break:keep-all}
.a6s1-t .h i{font-style:normal;font-size:22px;line-height:1.1}
.a6s1-t .h small{font-size:11px;font-weight:700;color:#e8c9a8}
.a6s1-t.best{border-color:#ffd166;box-shadow:inset 0 0 0 1px #ffd166aa,0 4px 12px #0008}
.a6s1-t.bad .h small{color:#ffb3b3}
.a6s1-s{flex:1 1 0;min-width:0;display:flex;border-radius:11px;border:2px dashed #ffffff38;background:#0003;align-items:center;justify-content:center;color:#ffffff66;font-size:20px;font-weight:900}
.a6s1-s.full{border-style:solid;border-color:transparent;background:none}
.a6s1.pick .a6s1-s:not(.full){border-color:#ffd166;background:#ffd16622;color:#ffd166}
.a6s1-g{position:relative;width:100%;height:100%;min-height:76px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;border-radius:11px;background:#23263f;border:2px solid #59608f;color:#eef;overflow:hidden;padding:0 0 3px;cursor:pointer}
.a6s1-g.talk{border-color:#ff9f5a;background:#43302c}
.a6s1-g.on{outline:3px solid #ffd166;outline-offset:-1px}
.a6s1-g .f{flex:1 1 auto;width:100%;min-height:34px;background:0 0/190% auto no-repeat}
.a6s1-g b{font-size:11.5px;line-height:1.25;font-weight:900;white-space:nowrap}
.a6s1-g.talk b{color:#ffc08a}
.a6s1-g span{font-size:11.5px;line-height:1.25;font-weight:800;white-space:nowrap}
.a6s1-g.neu span{color:#9ff0b8}
.a6s1-g em{position:absolute;right:2px;top:1px;font-style:normal;font-size:15px}
.a6s1-g u{position:absolute;left:3px;top:1px;text-decoration:none;font-size:17px;filter:drop-shadow(0 1px 1px #000a)}
.a6s1-q{flex:0 0 auto;background:#0c0e1ccc;border:1px solid #2f3557;border-radius:14px;padding:5px 6px 6px}
.a6s1-q>small{display:block;font-size:11.5px;font-weight:800;color:#c9cde6;margin:0 2px 4px;min-height:16px}
.a6s1-ql{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;min-height:92px}
.a6s1-ql .a6s1-g{height:92px}
.a6s1-dr{position:absolute;z-index:99;width:66px;height:92px;pointer-events:none;opacity:.92;transform:translate(-50%,-62%) scale(1.05)}
@media (max-height:690px){.a6s1-t{min-height:74px}.a6s1-g{min-height:64px}.a6s1-ql{min-height:80px}.a6s1-ql .a6s1-g{height:80px}}
`;

export const GAME = {
  key: "club1", base: "club", n: "자리 배정", desc: "모임 시작 전, 손님 아홉 명을 세 테이블에 앉혀요", jc: "#ffb86b",
  how: ["<b>말 많은 사람</b>(주황)은 테이블마다 <b>딱 한 명</b>. 둘이면 부딪치고, 없으면 조용해요.", "<b>처음 온 사람</b>과 <b>단골</b>을 섞고, 왼쪽 위 <b>관심사 그림</b>이 같은 사람을 붙여요.", "<b>💢 두 사람</b>은 어색한 사이예요. 다른 테이블로! 손님을 톡, 자리를 톡. 끌어도 돼요."],
  steps: () => [["🗣️", "한 테이블에 한 명"], ["🌱", "처음 + 단골"], ["💢", "둘은 떼기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.club1;
    const d = deal(), kind = opts?.ctx?.kind, TN = TABLE[kind] || TABLE._, face = shuffle(FACES).slice(0, 9), pos = d.g.map(() => -1); // pos: −1 줄 · 테이블 × 3 + 자리
    const F = frame(host, "club1", "자리 배정", "", "", `<button class="mg-btn gold" data-go disabled>다 앉히면 시작</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6s1">${TN.map((n, t) => `<div class="a6s1-t" data-t="${t}"><div class="h"><i>🪑</i>${n}<small></small></div>${[0, 1, 2].map((k) => `<div class="a6s1-s" data-s="${t * 3 + k}"></div>`).join("")}</div>`).join("")}<div class="a6s1-q"><small></small><div class="a6s1-ql" data-q></div></div></div>`);
    const IN = F.stage.querySelector(".a6s1"), ql = IN.querySelector("[data-q]"), qs = IN.querySelector(".a6s1-q>small"), go = F.foot.querySelector("[data-go]"), T = [...IN.querySelectorAll(".a6s1-t")], S = [...IN.querySelectorAll(".a6s1-s")];
    let sel = -1, over = false, drag = null, moves = 0; const sec = SEC * (1 + (ez - 1) * 0.5), at = (p) => pos.indexOf(p), idsOf = (t) => [0, 1, 2].map((k) => at(t * 3 + k)).filter((i) => i >= 0), shown = [0, 0, 0];
    const chip = (i, ex) => { const g = d.g[i], tp = TOPIC[g.tp]; return `<div class="a6s1-g${g.talk ? " talk" : ""}${g.neu ? " neu" : ""}${sel === i ? " on" : ""}" data-g="${i}" role="button" aria-label="${g.talk ? "말 많은" : "조용한"} ${g.neu ? "처음 온" : "단골"} 손님, 관심사 ${tp[1]}${g.awk ? ", 어색한 사이" : ""}"><div class="f" style="background-image:url(img/body/${face[i]}.webp);background-size:300% auto;background-position:${exPos(ex || "neutral")}"></div><u>${tp[0]}</u>${g.awk ? "<em>💢</em>" : ""}<b>${g.talk ? "말 많음" : "조용"}</b><span>${g.neu ? "처음" : "단골"}</span></div>`; };
    const draw = () => {
      const q = pos.map((p, i) => (p < 0 ? i : -1)).filter((i) => i >= 0);
      ql.innerHTML = q.slice(0, 5).map((i) => chip(i)).join(""); qs.textContent = q.length ? `입구에서 기다리는 손님 ${q.length}명${q.length > 5 ? " · 앉히면 다음 손님이 와요" : ""}` : "다 앉았어요. 바꾸고 싶으면 손님을 눌러요";
      T.forEach((el, t) => { const ids = idsOf(t), r = tableOf(d, ids), done = ids.length === 3, best = done && r.v >= 0.999; el.classList.toggle("best", best); el.classList.toggle("bad", done && r.v < 0.5);
        el.querySelector(".h i").textContent = !ids.length ? "🪑" : !done ? "🙂" : best ? "😆" : r.v >= 0.6 ? "😊" : r.v >= 0.35 ? "😐" : "😬"; el.querySelector(".h small").textContent = done ? (best ? "분위기 최고" : r.why[0]) : "";
        if (best && !shown[t]) { shown[t] = 1; F.hit(el.querySelector(".h i"), 1, "#ffd166"); } else if (!best) shown[t] = 0;
        for (let k = 0; k < 3; k++) { const s = S[t * 3 + k], i = at(t * 3 + k); s.classList.toggle("full", i >= 0); s.innerHTML = i >= 0 ? chip(i, best ? "smile" : done && r.v < 0.35 ? "sad" : "neutral") : "＋"; } });
      IN.classList.toggle("pick", sel >= 0); go.disabled = over || q.length > 0; go.textContent = q.length ? `다 앉히면 시작 (${9 - q.length}/9)` : "모임 시작"; F.sc.textContent = `${9 - q.length}/9명`;
    };
    const put = (i, p) => { if (over || i < 0) return; const o = p >= 0 ? at(p) : -1; if (o === i) { sel = -1; return draw(); } if (o >= 0) pos[o] = pos[i]; pos[i] = p; sel = -1; moves++; SFX.tok(); vib(8); draw(); };
    const hitAt = (x, y) => { const e = document.elementFromPoint(x, y), s = e?.closest?.("[data-s]"), g = e?.closest?.("[data-g]"), q = e?.closest?.("[data-q]"); return { s: s && IN.contains(s) ? +s.dataset.s : null, g: g && IN.contains(g) ? +g.dataset.g : null, q: !!q }; };
    const drop = () => { if (drag?.el) drag.el.remove(); drag = null; };
    IN.addEventListener("pointerdown", (e) => { if (over || drag) return; const h = hitAt(e.clientX, e.clientY); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, g: h.g, el: null }; try { IN.setPointerCapture(e.pointerId); } catch (e2) {} });
    IN.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id || drag.g == null) return; if (!drag.el && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { const w = document.createElement("div"); w.className = "a6s1-dr"; w.innerHTML = chip(drag.g); IN.appendChild(w); drag.el = w; sel = drag.g; IN.classList.add("pick"); }
      if (drag.el) { const b = IN.getBoundingClientRect(); drag.el.style.left = e.clientX - b.left + "px"; drag.el.style.top = e.clientY - b.top + "px"; } });
    IN.addEventListener("pointercancel", () => { drop(); sel = -1; draw(); });
    IN.addEventListener("pointerup", (e) => { if (!drag || e.pointerId !== drag.id) return; const D0 = drag; drop(); if (over) return; const h = hitAt(e.clientX, e.clientY);
      if (D0.el) { if (h.s != null) put(D0.g, h.s); else if (h.q && pos[D0.g] >= 0) put(D0.g, -1); else { sel = -1; draw(); } return; } // 끌어서 놓기(줄에 놓으면 다시 줄로)
      if (sel >= 0 && h.s != null) return put(sel, h.s); if (h.g != null) { sel = sel === h.g ? -1 : h.g; SFX.tick(); return draw(); } if (sel >= 0) { sel = -1; draw(); } });
    const tm = timer(sec, F.bar, () => end(true));
    go.onclick = () => end(false);
    const end = (timeUp) => {
      if (over) return; over = true; const left = clamp(tm.left() / sec, 0, 1); tm.stop(); drop(); sel = -1; if (!host.isConnected) return; draw(); go.textContent = timeUp ? "시간이 다 됐어요" : "모임 시작";
      const RS = [0, 1, 2].map((t) => tableOf(d, idsOf(t))), avg = RS.reduce((a, r) => a + r.v, 0) / 3, n = pos.filter((p) => p >= 0).length, L = [0, 1, 2].map((t) => idsOf(t).map((i) => d.g[i]));
      RS.forEach((r, t) => setTimeout(() => { if (!host.isConnected) return; const i = T[t].querySelector(".h i"); if (r.v >= 0.6) { F.burst(i, "#ffd166", RM() ? 3 : 10); SFX.ding(t); } else tone(300, 0.14, "triangle", 0.1, -80); F.float(i, `${Math.round(r.v * 100)}점`, r.v >= 0.6 ? "" : "bad"); }, 250 + t * 450));
      const score = clamp(avg * (0.94 + 0.06 * left), 0, 1), sat = RS.filter((r) => r.v >= 0.999).length;
      const extra = RS.map((r, t) => (r.why.length ? `<div>${TN[t]}<br><em>${r.why.join(" · ")}</em></div>` : "")).join("");
      setTimeout(() => { if (host.isConnected) finish(score, `분위기 최고 <b>${sat}/3</b> 테이블 · ${n}명 앉힘`, extra, [["말문 트기", L.filter((x) => x.filter((g) => g.talk).length === 1).length / 3], ["처음 + 단골", L.filter((x) => x.some((g) => g.neu) && x.some((g) => !g.neu)).length / 3], ["관심사", L.filter((x) => x.some((g, i) => x.some((h, j) => j !== i && h.tp === g.tp))).length / 3]]); }, 1900);
    };
    draw(); F.msg("누구를 어디에 앉힐까요?");
    if (auto) { const A = auto === "good" ? d.answer : [[0, 1, 2], [3, 4, 5], [6, 7, 8]]; A.flat().forEach((i, p) => setTimeout(() => { if (!over && host.isConnected) put(i, p); }, 300 + p * 180)); if (auto !== "hold") setTimeout(() => { if (!over && host.isConnected) end(false); }, 2400); }
  },
};
