// 미니게임(tutoring4) "쌤 시간표 나왔어요": 화상과외 3단계부터, 시험이 한 달 안으로 다가온 달의 '큰 일'에 섞이는 판(12-19 미니게임 페이즈. 규칙 engine/mg_phase.js, 등록 engine/jobs/tutoring.js 맨 아래).
// 시험 전 보강 시간표 짜기. 월~토 저녁 두 타임(12칸)에 학생을 끼운다. 학생 카드를 누르고 → 빈 칸을 누른다. 채운 칸을 누르면 다시 뺀다.
// 규칙 셋: ① 그 학생이 되는 요일에만 ② 시험 날보다 앞에 ③ 보강이 두 번인 학생은 이틀 연속으로 잡지 않는다. 안 되는 칸은 이유가 뜨고 안 들어간다.
// 보강의 절반을 끼우면 '야근'이 한 칸을 막는다(그 칸에 학생이 있었으면 다시 손으로 돌아온다). 풀 수 있는 판만 낸다(숨은 정답을 먼저 만들고, 야근은 정답이 안 쓰는 칸에 떨어진다).
// 한 판 45초. 점수 = 보강을 다 받은 학생(시험이 가까울수록 무겁게) 0.85 + 다 끼우고 남은 시간 0.15. 한 명이라도 남기면 대성공은 없다.
// opts.ctx: { names: [학생 이름…] } (화상과외 제자 장부의 이름. 없으면 아래 NAMES)
// 창이 닫히거나 같은 자리에 다른 판이 새로 뜨면(F.root 가 떨어져 나가면) 멈춘다.
// 자동 조작 window.__mgdbg.tutoring4: good(다 끼움) · half(시험이 먼 학생 둘을 남김) · bad(한 번만 끼우고 끝)
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

const NAMES = ["지우", "서준", "하윤", "도윤", "예린", "민재", "수아", "태오", "유나", "시우", "채원", "준호", "다인", "건우"];
const DAYS = ["월", "화", "수", "목", "금", "토"], ROWS = ["7시", "9시"], NEXT = 6; /* 시험 날 6 = 다음 주 */
const exN = (e) => (e >= NEXT ? "다음 주" : `${DAYS[e]}요일`);
const WHY = { day: "그날은 안 되는 날이에요", late: "시험이 끝난 뒤예요", twice: "이틀 연속은 힘들대요", same: "같은 날 두 번은 안 돼요", busy: "야근이 잡힌 칸이에요" };

const CSS = `
.a6t4{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#1d3557,#0e1726 72%);overflow:auto}
.a6t4-top{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:18px;font-size:12px;font-weight:800;color:#bcd4ff}
.a6t4-top b{color:#fff}
.a6t4-g{flex:0 0 auto;display:grid;grid-template-columns:30px repeat(6,minmax(0,1fr));gap:4px}
.a6t4-g .h{font-size:12px;font-weight:900;color:#bcd4ff;text-align:center;align-self:center}
.a6t4-g .rw{font-size:11px;font-weight:800;color:#8fa8d6;align-self:center;text-align:center}
.a6t4-s{position:relative;min-height:44px;border-radius:9px;background:#18294a!important;border:1.5px dashed #3c588f!important;color:#fff!important;font-size:13px;font-weight:900;padding:0!important;line-height:1.15;word-break:keep-all}
.a6t4-s.can{border:2px solid #5fe0a0!important;background:#173d3a!important}
.a6t4-s.no{opacity:.38}
.a6t4-s.in{background:linear-gradient(#fffdf7,#f1e7d2)!important;color:#22304d!important;border:1.5px solid #cbb78f!important;box-shadow:0 2px 0 #9d8a63}
.a6t4-s.in small{display:block;font-size:9.5px;font-weight:800;color:#8a6a2c}
.a6t4-s.ot{background:repeating-linear-gradient(45deg,#3a2020,#3a2020 6px,#4a2626 6px,#4a2626 12px)!important;border:1.5px solid #a34b4b!important;color:#ffb3b3!important;font-size:11.5px}
.a6t4-s.pop{animation:a6t4pop .25s ease-out}
.a6t4-ls{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start}
.a6t4-c{display:block;width:100%;text-align:left;background:linear-gradient(#fffdf7,#f4ead8)!important;color:#22304d!important;border-radius:11px;padding:6px 9px!important;box-shadow:0 3px 0 #b89a6a,0 4px 10px #0007;line-height:1.3;border:2px solid transparent!important}
.a6t4-c b{font-size:14px;font-weight:900}
.a6t4-c .ex{float:right;font-size:11px;font-weight:900;color:#b3470f;background:#ffe6c7;border-radius:6px;padding:1px 5px}
.a6t4-c .ex.soon{color:#fff;background:#e2533c}
.a6t4-c em{display:block;font-style:normal;font-size:11.5px;font-weight:700;color:#5c6478;word-break:keep-all}
.a6t4-c .pp{display:inline-block;font-size:11px;font-weight:900;color:#2f6b3f;margin-left:4px}
.a6t4-c.on{border-color:#ffd166!important;box-shadow:0 0 0 2px #ffd166,0 4px 12px #000a}
.a6t4-c.done{background:linear-gradient(#e9fff1,#cdf5dd)!important;box-shadow:none;opacity:.85}
.a6t4-c:active{transform:translateY(2px)}
.a6t4-ok{min-height:44px;font-size:13.5px!important}
.a6t4-ok:disabled{opacity:.45}
@keyframes a6t4pop{from{transform:scale(.8)}}
@media (max-height:640px){.a6t4-s{min-height:38px}.a6t4-c{padding:4px 8px!important}.a6t4-c em{font-size:11px}}
`;

// 판 만들기: 숨은 정답(sol)을 먼저 놓고, 그 정답이 되도록 '되는 날'과 '시험 날'을 정한다
function deal(n, names) {
  for (let k = 0; k < 60; k++) {
    const need = shuffle(Array.from({ length: n }, (_, i) => (i < (n >= 6 ? 2 : 1) ? 2 : 1)));
    const slots = shuffle(Array.from({ length: 12 }, (_, i) => i)), used = new Set(), st = [];
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const sol = [];
      for (let j = 0; j < need[i]; j++) {
        const c = slots.find((x) => !used.has(x) && sol.every((y) => Math.abs(Math.floor(y / 2) - Math.floor(x / 2)) >= 2));
        if (c == null) { ok = false; break; }
        used.add(c); sol.push(c);
      }
      if (!ok) break;
      const days = sol.map((x) => Math.floor(x / 2)), last = Math.max(...days), ex = Math.min(NEXT, last + 1 + (Math.random() < 0.45 ? 1 : 0));
      const av = new Set(days), rest = shuffle([0, 1, 2, 3, 4, 5].filter((d) => !av.has(d)));
      for (let j = 0; j < (need[i] === 2 ? 1 : 2) && rest.length; j++) av.add(rest.pop());
      st.push({ nm: names[i], need: need[i], ex, av: [...av].sort((a, b) => a - b), sol, at: [] });
    }
    if (!ok) continue;
    const free = [...Array(12).keys()].filter((x) => !used.has(x)); if (!free.length) continue;
    st.sort((a, b) => a.ex - b.ex || b.need - a.need);
    return { st, free };
  }
  return null;
}

export const GAME = {
  key: "tutoring4", base: "tutoring", jc: "#7fb2ff", n: "쌤 시간표 나왔어요", desc: "시험 전 보강을 저녁 타임에 끼워 넣어요",
  how: ["<b>학생 카드</b>를 누르고, 초록색으로 뜨는 <b>빈 타임</b>을 눌러 보강을 끼워요. 채운 칸을 누르면 다시 빠져요.", "학생마다 <b>되는 요일</b>이 다르고, 보강은 <b>시험 날보다 앞</b>이어야 해요. 두 번 받는 학생은 <b>이틀 연속</b>으로 잡지 않아요.", "도중에 <b>야근</b>이 한 칸을 막아요. 시험이 가까운 학생부터 끼우고, 다 끼웠으면 <b>시간표 보내기</b>를 눌러요."],
  steps: () => [["🗓️", "학생 고르기"], ["🧩", "빈 타임에 끼우기"], ["📨", "시간표 보내기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.tutoring4;
    const ezf = 1 + (ez - 1) * 0.5, sec = 45 * ezf, n = ez > 1.25 ? 5 : 6;
    const given = (opts?.ctx?.names || []).filter((x) => typeof x === "string" && x), names = [...new Set([...shuffle(given), ...shuffle(NAMES)])].slice(0, n);
    const G = deal(n, shuffle(names)) || deal(5, shuffle(names)), ST = G.st, TOT = ST.reduce((a, x) => a + x.need, 0);
    const F = frame(host, "tutoring4", "쌤 시간표 나왔어요", "", "", `<button class="mg-btn a6t4-ok" data-ok disabled>📨 시간표 보내기</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6t4"><div class="a6t4-top"><b data-n></b><span data-hint></span></div>
      <div class="a6t4-g"><span></span>${DAYS.map((d) => `<span class="h">${d}</span>`).join("")}${ROWS.map((r, ri) => `<span class="rw">${r}</span>${DAYS.map((_, di) => `<button class="a6t4-s" data-i="${di * 2 + ri}"></button>`).join("")}`).join("")}</div>
      <div class="a6t4-ls">${ST.map((x, i) => `<button class="a6t4-c" data-c="${i}"></button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6t4"), nEl = IN.querySelector("[data-n]"), hint = IN.querySelector("[data-hint]"), okB = F.foot.querySelector("[data-ok]");
    const cell = [...IN.querySelectorAll(".a6t4-s")].sort((a, b) => +a.dataset.i - +b.dataset.i), card = [...IN.querySelectorAll(".a6t4-c")];
    const own = Array(12).fill(null); /* 칸 → 학생 번호 */
    let sel = null, ot = null, otDone = false, over = false, phase = "play", tm = null, t0 = 0, tEnd = 0, iv = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && F.root.isConnected) fn(); }, ms);
    const placed = () => own.filter((x) => x != null).length, full = (x) => x.at.length >= x.need;
    // 이 학생을 이 칸에 넣을 수 있나 → 안 되면 이유 키
    const why = (x, i) => { const d = Math.floor(i / 2); if (i === ot) return "busy"; if (!x.av.includes(d)) return "day"; if (d >= x.ex) return "late"; for (const y of x.at) { const dy = Math.floor(y / 2); if (dy === d) return "same"; if (Math.abs(dy - d) === 1) return "twice"; } return ""; };
    const draw = () => {
      const x = sel != null ? ST[sel] : null;
      cell.forEach((el, i) => {
        const o = own[i]; el.className = "a6t4-s" + (i === ot ? " ot" : o != null ? " in" : x && !full(x) ? (why(x, i) ? " no" : " can") : "");
        el.innerHTML = i === ot ? "야근" : o != null ? `${ST[o].nm}${ST[o].need > 1 ? "<small>보강</small>" : ""}` : "";
      });
      card.forEach((el, i) => { const s = ST[i];
        el.className = "a6t4-c" + (full(s) ? " done" : "") + (sel === i ? " on" : "");
        el.innerHTML = `<span class="ex${s.ex <= 2 ? " soon" : ""}">시험 ${exN(s.ex)}</span><b>${s.nm}</b><span class="pp">${full(s) ? "✓" : `${s.at.length}/${s.need}번`}</span><em>되는 날 ${s.av.map((d) => DAYS[d]).join(" · ")}</em>`; });
      const dn = ST.filter(full).length; nEl.textContent = `보강을 다 받은 학생 ${dn}/${ST.length}명`; F.sc.textContent = `${placed()}/${TOT}번`;
      hint.textContent = phase !== "play" ? "" : dn === ST.length ? "시간표를 보내요" : x ? (full(x) ? "다른 학생을 골라요" : "초록 칸에 끼워요") : "학생 카드를 눌러요";
      okB.disabled = phase !== "play" || !(dn === ST.length && otDone);
    };
    // 야근: 보강의 절반을 끼웠을 때 한 번. 숨은 정답이 안 쓰는 칸 가운데, 학생이 들어가 있는 칸이 먼저다
    const overtime = () => {
      if (otDone) return; otDone = true;
      const busy = G.free.filter((i) => own[i] != null), i = busy.length ? pick(busy) : pick(G.free); ot = i;
      const o = own[i]; if (o != null) { own[i] = null; ST[o].at = ST[o].at.filter((y) => y !== i); }
      F.msg(o != null ? `${DAYS[Math.floor(i / 2)]}요일 야근! ${ST[o].nm} 보강이 밀렸어요` : `${DAYS[Math.floor(i / 2)]}요일 ${ROWS[i % 2]}에 야근이 잡혔어요`);
      F.miss(cell[i]); tone(220, 0.18, "sawtooth", 0.05); draw();
    };
    const tapCard = (i) => { if (phase !== "play") return; sel = sel === i ? null : i; SFX.tok(); draw(); };
    const tapCell = (i) => {
      if (phase !== "play") return;
      if (i === ot) { F.msg(WHY.busy); return; }
      const o = own[i];
      if (o != null) { own[i] = null; ST[o].at = ST[o].at.filter((y) => y !== i); sel = o; SFX.tok(); draw(); return; }
      if (sel == null) { F.msg("학생 카드를 먼저 눌러요"); return; }
      const x = ST[sel]; if (full(x)) { F.msg(`${x.nm} 보강은 다 잡았어요`); return; }
      const w = why(x, i); if (w) { F.msg(`${x.nm}: ${WHY[w]}`); F.miss(cell[i]); return; }
      own[i] = sel; x.at.push(i); F.hit(cell[i], 1, "#5fe0a0"); vib(10);
      if (full(x)) { const nx = ST.findIndex((s) => !full(s)); sel = nx >= 0 ? nx : null; }
      draw(); cell[i].classList.add("pop");
      if (!otDone && placed() >= Math.ceil(TOT / 2)) later(overtime, 350);
    };
    cell.forEach((el, i) => (el.onclick = () => tapCell(i)));
    card.forEach((el, i) => (el.onclick = () => tapCard(i)));
    okB.onclick = () => end(false);
    const end = (timeUp) => {
      if (phase === "end") return; phase = "end"; if (tm) tm.stop(); clearInterval(iv); sel = null; draw();
      cell.forEach((el) => (el.disabled = true)); card.forEach((el) => (el.disabled = true));
      if (!F.root.isConnected) return;
      const wt = (x) => (x.ex <= 2 ? 1.5 : x.ex <= 4 ? 1.2 : 1), W = ST.reduce((a, x) => a + wt(x), 0), got = ST.filter(full), dn = got.length;
      const comp = got.reduce((a, x) => a + wt(x), 0) / W, soon = ST.filter((x) => x.ex <= 2), soonR = soon.length ? soon.filter(full).length / soon.length : 1;
      const left = timeUp ? 0 : clamp((tEnd - performance.now()) / (sec * 1000), 0, 1), tb = dn === ST.length ? clamp(left / 0.25, 0, 1) : 0;
      let score = clamp(0.85 * comp + 0.15 * tb, 0, 1);
      if (dn < ST.length) score = Math.min(score, 0.84); /* 한 명이라도 남기면 대성공은 없다 */
      const line = dn === ST.length ? `학생 <b>${ST.length}명</b>의 보강을 모두 시험 전에 끼웠어요` : `학생 <b>${ST.length}명</b> 중 <b>${dn}명</b>의 보강을 시험 전에 끼웠어요`;
      const extra = ST.filter((x) => !full(x)).slice(0, 3).map((x) => `<div>${x.nm} · 시험 ${exN(x.ex)}<small>보강 ${x.need - x.at.length}번을 못 끼웠어요${x.ex <= 2 ? ". 시험이 가까운 학생부터 잡아요" : ""}</small></div>`).join("");
      if (score >= 0.85) { SFX.stamp(); if (!RM()) F.burst(IN.querySelector(".a6t4-g"), "#ffd166", 12); }
      setTimeout(() => { over = true; if (!F.root.isConnected) return; finish(score, line, extra, [["보강을 다 받은 학생", dn / ST.length], ["시험이 가까운 학생", soonR], ["남은 시간", left]]); }, 700);
    };
    const tick = () => {
      if (!F.root.isConnected) { clearInterval(iv); if (tm) tm.stop(); return; }
      if (tEnd && performance.now() >= tEnd + 200) end(true); /* 화면이 가려져 시간 막대가 멈춰도 판은 끝난다 */
    };
    // 자동 조작: 숨은 정답대로 끼운다(야근은 정답 칸을 막지 않는다)
    function autoRun() {
      const skip = auto === "half" ? ST.slice().sort((a, b) => b.ex - a.ex).slice(0, 2) : [];
      const todo = []; ST.forEach((x, i) => { if (!skip.includes(x)) x.sol.forEach((c) => todo.push([i, c])); });
      const L = auto === "bad" ? todo.slice(0, 1) : todo; let k = 0;
      const step = () => {
        if (phase !== "play") return;
        const nx = L.find(([i, c]) => own[c] !== i);
        if (!nx || k++ > 40) { later(() => end(auto !== "good"), 500); return; }
        const [i, c] = nx; if (own[c] != null) tapCell(c); if (sel !== i) tapCard(i); if (sel !== i) tapCard(i); tapCell(c); later(step, 380);
      };
      later(step, 500);
    }
    draw();
    later(() => { t0 = performance.now(); tEnd = t0 + sec * 1000; tm = timer(sec, F.bar, () => end(true)); iv = setInterval(tick, 200); SFX.whoosh(); if (auto) autoRun(); }, 400);
  },
};
