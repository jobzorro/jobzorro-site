// 미니게임(chicken4) "치킨은 전화 세 통": 치킨집 매장이 2곳 이상일 때 '큰 일'에 섞이는 판(12-19 미니게임 페이즈. 규칙 engine/mg_phase.js).
// 세 매장에서 전화가 한꺼번에 울린다. 받을 전화를 하나 누르고 → 내가 간다 · 점장에게 맡긴다 · 본사에 넘긴다 중 하나를 고른다.
// 기다리는 전화는 화 막대가 찬다(급함 11초 · 보통 16초 · 느긋 22초). 다 차면 끊긴다. 그래서 급한 전화부터 받아야 한다.
// 세 통을 끝내면 세 통이 한 번 더 온다(두 묶음, 모두 6통). 한 판 35초.
// 점수 = 맞는 처리 0.5 + 받을 때 남은 화 여유 0.2 + 급한 전화부터 받았나 0.3 − 끊긴 전화 0.08씩. 6통을 다 맞히고 순서도 맞아야 대성공.
// opts.ctx: { job: "chicken" } (쓰지 않는다. 없어도 돈다)
// 자동 조작 window.__mgdbg.chicken4: good(다 맞힘) · bad(순서 거꾸로 + 틀린 처리) · rev(처리는 맞고 순서만 거꾸로) · half(순서는 맞고 처리 절반만 맞음)
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

const STORES = ["달빛동점", "솔마루점", "은하역점", "버들골점", "새미골점", "구름재점", "노을길점", "바람골점"];
const KEYS = ["me", "mgr", "hq"];
const ACT = { me: ["🏃", "내가 간다"], mgr: ["📋", "점장에게 맡긴다"], hq: ["🏢", "본사에 넘긴다"] };
const WAS = { me: "내가 갈 일이었어요", mgr: "점장에게 맡길 일이었어요", hq: "본사에 넘길 일이었어요" };
const FILL = [11, 16, 22], RING = [0.3, 0.55, 0.95], NB = 2, TOT = NB * 3, DEC = NB * 2;
// u: 0 급함 · 1 보통 · 2 느긋 / a: 맞는 처리 / t: 사정 / ok: 맞게 넘겼을 때 / why: 틀렸을 때 이유
const INC = [
  { u: 0, a: "hq", t: "튀김기 불이 안 들어와요! 본사에서 빌려 준 기계인데 주문이 밀렸어요.", ok: "본사 수리 기사가 바로 출발했어요", why: "본사 장비는 본사 수리 접수가 제일 빨라요" },
  { u: 0, a: "hq", t: "배달 앱에 우리 매장이 '영업 종료'로 떠요! 본사 전산 오류래요.", ok: "본사 전산팀이 바로 풀어 줬어요", why: "앱 연결은 본사 전산팀만 풀 수 있어요" },
  { u: 0, a: "mgr", t: "저녁 알바가 안 나왔어요! 30분 뒤면 주문이 몰려요.", ok: "점장이 근무표를 돌려 자리를 메웠어요", why: "근무표는 점장이 제일 빨리 돌려요" },
  { u: 0, a: "mgr", t: "주방에서 알바 둘이 다퉈서 지금 주문이 멈췄어요!", ok: "점장이 둘을 떼어 놓고 주방을 다시 돌렸어요", why: "매장 안 사람 일은 곁에 있는 점장이 바로 풀어요" },
  { u: 0, a: "me", t: "손님이 \"사장 나오라고 해요\" 하면서 전화를 안 끊어요!", ok: "직접 전화해 사과했더니 화가 풀렸어요", why: "사장을 찾는 손님은 사장 목소리를 들어야 풀려요" },
  { u: 0, a: "me", t: "구청 위생 점검이 지금 나왔어요! 대표자 서명이 있어야 한대요.", ok: "달려가서 직접 서명했어요", why: "대표자 서명은 누가 대신 못 해요" },
  { u: 1, a: "hq", t: "오늘 닭이 절반만 들어왔어요. 본사 물류 차가 그냥 갔어요.", ok: "본사 물류가 저녁 전에 다시 보내 준대요", why: "본사 물류가 빠뜨린 건 본사가 채워요" },
  { u: 1, a: "hq", t: "계산대 화면에 새 메뉴 값이 틀리게 떠요. 본사에서 넣은 값이래요.", ok: "본사가 멀리서 값을 고쳐 줬어요", why: "계산대 메뉴판은 본사만 고칠 수 있어요" },
  { u: 1, a: "mgr", t: "양념 소스가 내일이면 떨어져요. 매장 발주를 깜빡했대요.", ok: "점장이 오늘 치 발주를 넣었어요", why: "매장 발주는 점장 일이에요" },
  { u: 1, a: "mgr", t: "배달 기사들이 포장이 늦다고 투덜대요. 포장 자리가 한 명뿐이에요.", ok: "점장이 포장 자리에 한 명을 더 세웠어요", why: "주방 자리 배치는 점장이 바꿔요" },
  { u: 1, a: "me", t: "점장이 그만두고 싶대요. 사장님과 직접 얘기하고 싶대요.", ok: "직접 만나 얘기를 끝까지 들었어요", why: "점장 속마음은 사장이 직접 들어야 해요" },
  { u: 1, a: "me", t: "단골 회사가 100마리 단체 주문 값을 사장님과 정하고 싶대요.", ok: "직접 통화해 값을 정했어요", why: "값을 깎아 주는 건 사장만 정할 수 있어요" },
  { u: 2, a: "hq", t: "다음 달 행사 포스터가 아직 안 왔어요. 본사에서 보내는 거래요.", ok: "본사가 이번 주 안에 보내 준대요", why: "행사 물품은 본사가 보내요" },
  { u: 2, a: "hq", t: "간판 글자 하나가 깜빡거려요. 본사에서 달아 준 간판이에요.", ok: "본사 시공팀이 다음 주에 오기로 했어요", why: "본사가 단 간판은 본사가 고쳐요" },
  { u: 2, a: "mgr", t: "마감 청소 점검표가 사흘째 비어 있어요.", ok: "점장이 오늘부터 챙기기로 했어요", why: "마감 점검은 점장이 챙겨요" },
  { u: 2, a: "mgr", t: "새 알바가 포장 순서를 자꾸 헷갈려요.", ok: "점장이 옆에서 다시 가르쳐 줬어요", why: "알바 교육은 점장 몫이에요" },
  { u: 2, a: "me", t: "건물주가 다음 주에 사장님 얼굴 좀 보재요.", ok: "다음 주에 직접 찾아가기로 했어요", why: "건물주는 사장이 직접 만나야 해요" },
  { u: 2, a: "me", t: "옆 가게 사장이 골목 행사를 같이 하재요. 사장님 생각을 묻네요.", ok: "주말에 직접 만나 얘기하기로 했어요", why: "가게 이름을 거는 일은 사장이 정해요" },
];

const CSS = `
.a6k4{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#4a2c14,#1a120c 72%);overflow:auto}
.a6k4-top{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:18px;font-size:12px;font-weight:800;color:#ffd9a0}
.a6k4-top b{color:#fff}
.a6k4-ls{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:6px}
.a6k4-c{position:relative;flex:1 1 0;min-height:68px;max-height:128px;display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:linear-gradient(#fffdf7,#f4ead8)!important;color:#2a2016!important;border-radius:12px;padding:6px 10px 12px;box-shadow:0 3px 0 #b89a6a,0 4px 10px #0008;overflow:hidden;animation:a6k4in .28s ease-out both}
.a6k4-c .ic{flex:0 0 auto;width:30px;font-size:23px;line-height:1;text-align:center}
.a6k4-c.ring .ic{animation:a6k4rg .55s linear infinite}
.a6k4-c .w{flex:1;min-width:0;display:block;line-height:1.36}
.a6k4-c .w b{display:block;font-size:13px;font-weight:900;color:#b3470f}
.a6k4-c .w em{display:block;font-style:normal;font-size:13px;font-weight:700;word-break:keep-all}
.a6k4-c .w small{display:block;font-size:11.5px;font-weight:700;color:#6c6253;word-break:keep-all}
.a6k4-c .br{position:absolute;left:0;right:0;bottom:0;height:7px;background:#e3d6bd}
.a6k4-c .br i{display:block;height:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ffb03b,#ff5a3a);transition:transform .1s linear}
.a6k4-c.hot{box-shadow:0 0 0 2px #ff5a3a,0 3px 0 #b89a6a,0 4px 10px #0008}
.a6k4-c.hot .br i{background:#ff3b3b}
.a6k4-c.on{box-shadow:0 0 0 3px #ffd166,0 4px 12px #000a}
.a6k4-c.on .br{background:#ffe9b0}
.a6k4-c:active{transform:translateY(2px)}
.a6k4-c.ok{background:linear-gradient(#e9fff1,#cdf5dd)!important;box-shadow:none;opacity:.9}
.a6k4-c.ng{background:linear-gradient(#ffecee,#ffd3d8)!important;box-shadow:none;opacity:.9}
.a6k4-c.gone{background:#3b3430!important;color:#c4b8aa!important;box-shadow:none}
.a6k4-c.gone .w b,.a6k4-c.gone .w small{color:#c4b8aa}
.a6k4-c.ok .br,.a6k4-c.ng .br,.a6k4-c.gone .br{opacity:.35}
.a6k4-do{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:54px;padding:5px 3px!important;font-size:12.5px!important;line-height:1.25;word-break:keep-all}
.a6k4-do i{font-style:normal;font-size:18px;line-height:1.1}
.a6k4-do:disabled{opacity:.45}
.a6k4-do.lit{background:#ffb03b!important;color:#2a1a00!important;border-color:#ffb03b!important}
@keyframes a6k4in{from{transform:translateY(10px);opacity:0}}
@keyframes a6k4rg{0%,100%{transform:rotate(0)}25%{transform:rotate(-16deg)}75%{transform:rotate(16deg)}}
@media (prefers-reduced-motion:reduce){.a6k4-c.ring .ic{animation:none}}
@media (max-height:640px){.a6k4-c{min-height:60px;padding:4px 9px 10px}.a6k4-c .w em{font-size:12.5px}.a6k4-do{min-height:48px}}
`;

export const GAME = {
  key: "chicken4", base: "chicken", jc: "#ffb03b", n: "치킨은 전화 세 통", desc: "세 매장 전화를 받을 순서와 맡길 사람을 정해요",
  how: ["세 매장에서 <b>전화가 한꺼번에</b> 울려요. 받을 전화를 하나 눌러요.", "사정을 읽고 <b>내가 간다 · 점장에게 맡긴다 · 본사에 넘긴다</b> 중에 골라요. 본사 장비·물류는 본사, 매장 안 일은 점장, 사장을 찾으면 내가 가요.", "기다리는 전화는 <b>화 막대</b>가 차올라요. 다 차면 끊겨요. <b>급한 전화부터</b> 받아요. 세 통을 끝내면 세 통이 더 와요."],
  steps: () => [["📞", "급한 전화부터"], ["🤔", "누가 풀지 고르기"], ["✅", "세 통 정리"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.chicken4;
    const ezf = 1 + (ez - 1) * 0.5, sec = 35 * ezf, stores = shuffle(STORES).slice(0, 3), used = new Set();
    const F = frame(host, "chicken4", "치킨은 전화 세 통", "", "", KEYS.map((k) => `<button class="mg-btn a6k4-do" data-a="${k}" disabled><i>${ACT[k][0]}</i>${ACT[k][1]}</button>`).join(""));
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6k4"><div class="a6k4-top"><b data-bn></b><span data-hint></span></div><div class="a6k4-ls"></div></div>`);
    const IN = F.stage.querySelector(".a6k4"), bn = IN.querySelector("[data-bn]"), hint = IN.querySelector("[data-hint]"), ls = IN.querySelector(".a6k4-ls"), dos = [...F.foot.querySelectorAll("[data-a]")];
    let calls = [], cur = null, bi = -1, phase = "wait", over = false, tm = null, tEnd = 0, iv = 0, hits = 0, done = 0, missed = 0; const log = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const now = () => performance.now(), left = (q) => q.dur - (now() - q.t0);
    const setDo = (on) => dos.forEach((b) => { b.disabled = !on; b.classList.toggle("lit", on); });
    const show = () => { F.sc.textContent = `${done + missed}/${TOT}통`; hint.textContent = phase !== "play" ? "" : cur ? "누가 풀지 골라요" : "받을 전화를 눌러요"; };
    // 한 묶음: 급함 · 보통 · 느긋 한 통씩. 맡길 곳이 셋 다 같지는 않게
    const deal = () => {
      let set = [];
      for (let k = 0; k < 30; k++) { set = [0, 1, 2].map((u) => pick(INC.filter((c) => c.u === u && !used.has(c)))); if (new Set(set.map((c) => c.a)).size >= 2) break; }
      set.forEach((c) => used.add(c)); return shuffle(set);
    };
    const nextBatch = () => {
      bi++; const st = shuffle(stores);
      calls = deal().map((c, i) => ({ c, store: st[i], st: "ring", t0: 0, dur: FILL[c.u] * 1000 * ezf, v: 0, ord: null, ok: false, pick: "", el: null }));
      ls.innerHTML = calls.map((q, i) => `<button class="a6k4-c ring" data-i="${i}" style="animation-delay:${i * 0.08}s"><span class="ic" style="animation-duration:${RING[q.c.u]}s">📞</span><span class="w"><b>${q.store}</b><em>${q.c.t}</em><small></small></span><span class="br"><i></i></span></button>`).join("");
      [...ls.children].forEach((el, i) => { const q = calls[i]; q.el = el; q.t0 = now(); el.onclick = () => take(q); });
      log.push(...calls); cur = null; phase = "play"; setDo(false); bn.textContent = bi ? "두 번째 세 통" : "첫 번째 세 통"; show();
      SFX.whoosh(); [0, 0.16, 0.5, 0.66].forEach((at) => tone(1250, 0.07, "square", 0.05, 0, at));
      if (!tm) { tm = timer(sec, F.bar, () => end(true)); tEnd = now() + sec * 1000; }
      if (auto) later(autoStep, 450);
    };
    // 화 막대. 다 차면 끊긴다(받고 있는 전화는 멈춘다)
    const tick = () => {
      if (!host.isConnected) { clearInterval(iv); if (tm) tm.stop(); return; }
      if (tEnd && now() >= tEnd + 200) return end(true); /* 화면이 가려져 시간 막대가 멈춰도 판은 끝난다 */
      if (phase !== "play") return;
      let cut = false;
      calls.forEach((q) => {
        if (q.st !== "ring") return; const a = clamp((now() - q.t0) / q.dur, 0, 1);
        q.el.querySelector(".br i").style.transform = `scaleX(${a})`; q.el.classList.toggle("hot", a >= 0.6);
        if (a < 1) return;
        q.st = "gone"; missed++; cut = true; q.el.disabled = true; q.el.className = "a6k4-c gone";
        q.el.querySelector(".ic").textContent = "📵"; q.el.querySelector("em").textContent = "기다리다 끊었어요"; q.el.querySelector("small").textContent = "화가 빨리 차는 전화였어요";
        F.miss(q.el);
      });
      if (cut) { show(); check(); }
    };
    const check = () => {
      if (phase !== "play" || !calls.every((q) => q.st === "done" || q.st === "gone")) return;
      phase = "gap"; setDo(false); show();
      if (bi + 1 >= NB) later(() => end(false), 800); else later(nextBatch, 900);
    };
    const take = (q) => {
      if (phase !== "play" || cur || q.st !== "ring") return;
      const wait = calls.filter((x) => x !== q && x.st === "ring"), lq = left(q);
      if (wait.length) q.ord = wait.every((x) => lq <= left(x) + 1000); /* 기다리는 전화 가운데 가장 급한 것을 받았나 */
      q.v = clamp(lq / q.dur / 0.35, 0, 1); q.st = "talk"; cur = q;
      q.el.classList.remove("ring", "hot"); q.el.classList.add("on"); q.el.querySelector(".ic").textContent = "🗣️";
      setDo(true); show(); SFX.tok(); vib(10);
    };
    const act = (a) => {
      if (phase !== "play" || !cur) return; const q = cur; cur = null;
      q.st = "done"; q.pick = a; q.ok = a === q.c.a; done++; q.el.disabled = true; q.el.classList.remove("on"); q.el.classList.add(q.ok ? "ok" : "ng");
      q.el.querySelector(".ic").textContent = q.ok ? "✅" : "❌";
      q.el.querySelector("em").textContent = q.ok ? q.c.ok : WAS[q.c.a]; q.el.querySelector("small").textContent = q.ok ? "" : q.c.why;
      if (q.ok) { hits++; F.hit(q.el, 1, "#5fe0a0"); } else F.miss(q.el);
      setDo(false); show(); check();
      if (auto && phase === "play") later(autoStep, 450);
    };
    dos.forEach((b) => (b.onclick = () => act(b.dataset.a)));
    function autoStep() {
      if (phase !== "play" || cur) return; const w = calls.filter((q) => q.st === "ring").sort((x, y) => left(x) - left(y)); if (!w.length) return;
      const q = auto === "bad" || auto === "rev" ? w[w.length - 1] : w[0], right = auto === "good" || auto === "rev" || (auto === "half" && done % 2 === 0);
      take(q); later(() => act(right ? q.c.a : KEYS.find((k) => k !== q.c.a)), 450);
    }
    const end = (timeUp) => {
      if (phase === "end") return; phase = "end"; if (tm) tm.stop(); clearInterval(iv); setDo(false); show();
      calls.forEach((q) => { q.el.disabled = true; q.el.classList.remove("ring"); });
      if (!host.isConnected) return;
      const ans = log.filter((q) => q.st === "done"), sum = (a, f) => a.reduce((s, q) => s + f(q), 0), ordN = log.filter((q) => q.ord === true).length;
      const H = hits / TOT, Mg = sum(ans.filter((q) => q.ok), (q) => q.v) / TOT, Mraw = sum(ans, (q) => q.v) / TOT, Og = log.filter((q) => q.ord === true && q.ok).length / DEC, Oraw = clamp(ordN / DEC, 0, 1);
      let score = clamp(0.5 * H + 0.2 * Mg + 0.3 * Og - 0.08 * missed, 0, 1);
      if (hits < TOT || Oraw < 0.75) score = Math.min(score, 0.84); /* 여섯 통을 다 맞히고 순서도 맞아야 대성공 */
      const rest = TOT - done - missed;
      const line = `전화 <b>${TOT}통</b> 중 <b>${hits}통</b>을 맞게 넘겼어요${missed ? ` · 끊긴 전화 ${missed}통` : ""}${timeUp && rest > 0 ? ` · 못 받은 전화 ${rest}통` : ""}`;
      const bad = log.filter((q) => q.st === "done" && !q.ok).slice(0, 3).map((q) => `<div>${q.store}<br><s>${ACT[q.pick][1]}</s> <em>${ACT[q.c.a][1]}</em><small>${q.c.why}</small></div>`).join("");
      const cutN = missed ? `<div>끊긴 전화 ${missed}통<small>화 막대가 빨리 차는 전화부터 받아요</small></div>` : "";
      const extra = bad + cutN || (Oraw < 0.75 ? `<div>급한 전화를 뒤로 미뤘어요<small>화 막대가 빨리 차는 전화가 먼저예요</small></div>` : "");
      if (score >= 0.85) { SFX.stamp(); if (!RM()) F.burst(ls, "#ffd166", 12); }
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["맞는 처리", H], ["급한 전화부터", Oraw], ["남은 화 여유", Mraw]]); }, 700);
    };
    show(); iv = setInterval(tick, 70);
    later(nextBatch, 500);
  },
};
