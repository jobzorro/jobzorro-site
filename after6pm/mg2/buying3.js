// 미니게임(buying3) "언제 결제해요?": 구매대행 환율이 크게 뛴 달의 사건 판(12-20 미니게임 페이즈 · 재미 재검토 5번 ②. 규칙은 engine/jobs/buying.js 의 reg("buying3")).
// 해외 매입 결제 네 건을 이번 주 안에 치러야 한다. 환율은 뛴 채로 한 주가 시작해 조금씩 제자리로 돌아오려 한다. 날마다 아침 뉴스가 오를지 내릴지 귀띔한다(열에 여덟은 맞다).
// 조작: 누르기만. '지금 결제'를 누르면 마감이 가장 빠른 건이 지금 환율로 결제된다. 마감 날까지 안 누르면 마감에 몰려 급행 수수료를 문다.
// 한 주 = 닷새 × 일곱 칸(한 칸 0.95초, ez 면 더 길게). 한 판 35~40초.
// 점수: 건마다 '그 건 마감까지 가장 비쌀 때 ~ 가장 쌀 때' 사이 어디서 샀나(0~1)의 평균 q 로 (q − 0.35) / 0.55, 마감 급행 한 건에 −0.15(12-20 화면 시험: 아무것도 안 누르면 0.4 / 보통이라 0.1 → 0.15, 이제 0.2 / 아쉬움).
//   모의 3천 판: 다 아는 사람 1 · 뉴스대로 내릴 날 끝에 사는 사람 0.6~0.7 · 아무 때나 0.35 · 시작하자마자 다 0.15 · 아무것도 안 누름 0.05 안팎.
// opts.ctx: { job, fx(지금 환율 배율, 1 = 1,340원), up(이번 달 오른 %), items[이름] } 없어도 돈다. 자동 조작 window.__mgdbg.buying3 = "good" | "bad"
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, SFX, tone, vib, rnd, pick, shuffle, clamp, RM } from "../mg.js";

const DAYS = 5, TPD = 7, T = DAYS * TPD, TICK = 0.95, DL = [13, 20, 27, 34], FEE = 0.15;
const DR = 4, NS = 3, RV = 0.08, ACC = 0.85;
const DAY = ["월", "화", "수", "목", "금"];
const NEWS = {
  1: ["해외 큰 은행이 금리를 올릴 거래요", "수입 대금 결제가 몰리는 날이래요", "해외 증시가 밤새 출렁였대요", "달러를 사려는 사람이 늘었대요", "원자재 값이 또 올랐대요"],
  "-1": ["수출 실적이 좋게 나왔대요", "외국 돈이 국내 주식으로 들어온대요", "당국이 환율을 지켜본다고 했대요", "무역 흑자가 났대요", "해외 금리가 그대로래요"],
  0: ["큰 발표가 없는 날이래요", "다들 주말을 기다리는 분위기래요", "어제와 비슷할 거래요"],
};
const HINT = { 1: "📈 오를 듯", "-1": "📉 내릴 듯", 0: "➖ 조용할 듯" };
const ITEMS = ["캠핑 의자 묶음", "원목 도마", "향초 세트", "무선 키보드", "아기 턱받이", "등산 양말", "필기구 세트", "유리 밀폐용기", "목 베개", "실내 화분"];
const won = (v) => Math.round(v).toLocaleString("ko-KR");

const CSS = `
.a6b3{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#1d3038,#0e161c 70%);overflow:auto}
.a6b3-nw{flex:0 0 auto;display:flex;align-items:center;gap:8px;min-height:48px;background:#0b1418;border:1px solid #284650;border-radius:12px;padding:5px 10px;color:#e4f2f4}
.a6b3-nw .d{flex:0 0 auto;width:34px;height:34px;border-radius:9px;background:#20414b;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#9fe6f0}
.a6b3-nw .w{flex:1;min-width:0;line-height:1.35}
.a6b3-nw small{display:block;font-size:11px;font-weight:800;color:#8fb3ba;word-break:keep-all}
.a6b3-nw b{display:block;font-size:13px;word-break:keep-all}
.a6b3-nw b em{font-style:normal;color:#ffd166}
.a6b3-nw.on{animation:a6b3fl .45s ease-out}
@keyframes a6b3fl{from{background:#24505c}}
.a6b3-ch{position:relative;flex:0 0 auto;background:linear-gradient(#fbfefe,#eaf2f2);border-radius:12px;padding:4px 6px 2px;box-shadow:0 4px 14px #0009}
.a6b3-ch svg{display:block;width:100%;height:112px}
.a6b3-rt{position:absolute;right:9px;top:5px;text-align:right;line-height:1.1}
.a6b3-rt b{font-size:21px;font-weight:900;color:#1d2a2e}
.a6b3-rt small{display:block;font-size:11.5px;font-weight:800}
.a6b3-rt small.up{color:#c0281f}.a6b3-rt small.dn{color:#1f8a52}
.a6b3-av{position:absolute;left:9px;top:6px;font-size:10.5px;font-weight:800;color:#6c8086}
.a6b3-od{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.a6b3-od div{min-width:0;background:#13232a;border:1px solid #2c4a54;border-radius:10px;padding:5px 4px;text-align:center;color:#d8ecef;line-height:1.3}
.a6b3-od small{display:block;font-size:10.5px;font-weight:800;color:#8fb3ba;white-space:nowrap}
.a6b3-od b{display:block;font-size:11.5px;font-weight:800;word-break:keep-all;overflow-wrap:anywhere}
.a6b3-od i{display:block;font-style:normal;font-size:11px;font-weight:900;color:#9aa9ad}
.a6b3-od div.due{border-color:#ffb84d;animation:a6b3du .6s ease-in-out infinite alternate}
@keyframes a6b3du{to{background:#3a2e14}}
.a6b3-od div.pd{border-color:#3cbf7a;background:#123024}.a6b3-od div.pd i{color:#7ff0b4}
.a6b3-od div.fe{border-color:#ff5a6a;background:#33161b}.a6b3-od div.fe i{color:#ff9aa4}
.a6b3-tip{flex:1 1 auto;min-height:0;text-align:center;font-size:11.5px;line-height:1.35;color:#9fbac0;word-break:keep-all}
.mg-buying3 .mg-foot .mg-btn{width:100%;min-height:50px;font-size:16px}
@media (max-height:640px){.a6b3-ch svg{height:92px}.a6b3-nw{min-height:42px}}
`;

// 한 주 환율: 뛴 채로 시작해 제자리(m)로 돌아오려 하고, 날마다 흐름(tr)이 얹힌다. 뉴스는 열에 여덟 맞다
function week(base, jump) {
  const m = base, x = [], news = []; let v = base + jump;
  for (let d = 0; d < DAYS; d++) {
    const tr = pick([1, -1, 1, -1, 0]), sh = rnd() < ACC ? tr : tr === 0 ? pick([1, -1]) : 0;
    news.push({ tr, sh, t: pick(NEWS[sh]) });
    for (let k = 0; k < TPD; k++) { v += tr * DR + (m - v) * RV + (rnd() * 2 - 1) * NS; x.push(Math.round(v)); }
  }
  return { x, news };
}

export const GAME = {
  key: "buying3", base: "buying", n: "언제 결제해요?", desc: "환율이 뛴 주, 아침 뉴스와 그래프를 보고 해외 매입 결제 네 건을 쌀 때 치러요",
  how: ["이번 주 안에 해외 매입 <b>결제 네 건</b>을 치러요. 건마다 <b>마감 요일</b>이 있어요.", "날마다 <b>아침 뉴스</b>가 환율이 오를지 내릴지 귀띔해요. 열에 여덟은 맞아요. 뛴 환율은 조금씩 <b>제자리로</b> 돌아오려 해요.", "<b>지금 결제</b>를 누르면 마감이 가장 빠른 건이 지금 환율로 나가요. 마감까지 안 누르면 <b>급행 수수료</b>가 붙어요."],
  steps: () => [["📰", "아침 뉴스"], ["📉", "쌀 때 기다리기"], ["💳", "지금 결제!"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.buying3;
    const X = (opts && opts.ctx) || {}, fx = clamp(Number.isFinite(+X.fx) && +X.fx > 0 ? +X.fx : 1, 0.7, 1.4), base = Math.round(1340 * fx / 10) * 10;
    const up = clamp(Number.isFinite(+X.up) ? +X.up : 2.5, 1, 8), jump = Math.round(clamp(base * up / 100 * 0.6, 14, 30));
    const W = week(base, jump), x = W.x, tick = TICK * (1 + (Math.max(1, ez || 1) - 1) * 0.5) * 1000;
    const names = shuffle((Array.isArray(X.items) && X.items.length ? X.items.map(String) : []).concat(shuffle(ITEMS))).slice(0, 4);
    const ord = DL.map((d, i) => ({ d, nm: names[i] || ITEMS[i], usd: pick([800, 1000, 1200, 1500, 1800]), at: -1, fee: false }));
    const lo = base - 40, hi = base + jump + 30, Y = (v) => 104 - ((clamp(v, lo, hi) - lo) / (hi - lo)) * 96, Xp = (t) => 6 + (t / (T - 1)) * 288;
    const F = frame(host, "buying3", X.name || "언제 결제해요?", "", "", `<button class="mg-btn gold" data-go disabled>💳 지금 결제</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6b3"><div class="a6b3-nw"><div class="d">월</div><div class="w"><small>월요일 아침 뉴스</small><b>시장이 열리기를 기다리는 중…</b></div></div>
      <div class="a6b3-ch"><svg viewBox="0 0 300 108" preserveAspectRatio="none">${[1, 2, 3, 4].map((d) => `<line x1="${Xp(d * TPD - 0.5)}" y1="2" x2="${Xp(d * TPD - 0.5)}" y2="106" stroke="#d3dfe0" stroke-width="1"/>`).join("")}<line class="av" x1="0" x2="300" y1="0" y2="0" stroke="#7d9aa0" stroke-width="1" stroke-dasharray="4 3"/><polyline points="" fill="none" stroke="#2a7fd4" stroke-width="2.4" stroke-linejoin="round"/><g class="pd"></g><circle r="3.6" fill="#2a7fd4" cx="-9" cy="-9"/></svg>
        <span class="a6b3-av"></span><div class="a6b3-rt"><b>${won(x[0])}원</b><small></small></div></div>
      <div class="a6b3-od">${ord.map((o) => `<div><small>${DAY[Math.floor(o.d / TPD)]} 마감</small><b>${o.nm}</b><i>$${o.usd.toLocaleString("en-US")}</i></div>`).join("")}</div>
      <div class="a6b3-tip">뛴 환율은 조금씩 제자리로 돌아오려 해요. 뉴스가 '내릴 듯'인 날은 기다려 봐요.</div></div>`);
    const IN = F.stage.querySelector(".a6b3"), nw = IN.querySelector(".a6b3-nw"), nwD = nw.querySelector(".d"), nwS = nw.querySelector("small"), nwB = nw.querySelector("b"), svg = IN.querySelector("svg"), pl = svg.querySelector("polyline"), dot = svg.querySelector("circle"), avL = svg.querySelector("line.av"), pdG = svg.querySelector("g.pd");
    const rtB = IN.querySelector(".a6b3-rt b"), rtS = IN.querySelector(".a6b3-rt small"), avT = IN.querySelector(".a6b3-av"), odE = [...IN.querySelectorAll(".a6b3-od > div")], tip = IN.querySelector(".a6b3-tip"), go = F.foot.querySelector("[data-go]");
    let t = -1, over = false, phase = "wait", sum = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const best = DL.map((d) => { const w = x.slice(0, d + 1); return w.indexOf(Math.min(...w)); }), worst = DL.map((d) => { const w = x.slice(0, d + 1); return w.indexOf(Math.max(...w)); });
    const left = () => ord.filter((o) => o.at < 0).length;
    const paint = () => {
      const pts = []; for (let k = 0; k <= t; k++) pts.push(`${Xp(k).toFixed(1)},${Y(x[k]).toFixed(1)}`);
      pl.setAttribute("points", pts.join(" ")); if (t >= 0) { dot.setAttribute("cx", Xp(t)); dot.setAttribute("cy", Y(x[t])); }
      const av = t >= 0 ? sum / (t + 1) : x[0]; avL.setAttribute("y1", Y(av)); avL.setAttribute("y2", Y(av)); avT.textContent = `이번 주 평균 ${won(av)}원`;
      const v = x[Math.max(0, t)], dv = t > 0 ? v - x[t - 1] : 0; rtB.textContent = `${won(v)}원`; rtS.className = dv > 0 ? "up" : dv < 0 ? "dn" : ""; rtS.textContent = dv > 0 ? `▲${dv}` : dv < 0 ? `▼${-dv}` : "–";
      const d = Math.floor(Math.max(0, t) / TPD);
      ord.forEach((o, i) => { const e = odE[i]; e.classList.toggle("due", o.at < 0 && Math.floor(o.d / TPD) === d && t >= 0); });
      go.textContent = left() ? `💳 지금 결제 (남은 ${left()}건)` : "💳 결제 끝"; F.sc.textContent = `${4 - left()}/4건`;
    };
    const pay = (fee) => {
      const o = ord.find((y) => y.at < 0); if (!o) return; o.at = t; o.fee = !!fee; const i = ord.indexOf(o), e = odE[i];
      e.classList.remove("due"); e.classList.add(fee ? "fe" : "pd"); e.querySelector("i").textContent = `${won(x[t])}원${fee ? " 급행" : ""}`;
      pdG.insertAdjacentHTML("beforeend", `<circle r="4.2" cx="${Xp(t)}" cy="${Y(x[t])}" fill="${fee ? "#e0483f" : "#1f9a5c"}" stroke="#fff" stroke-width="1.4"/>`);
      if (fee) { F.miss(e); tip.textContent = `${o.nm} 마감이라 급행으로 결제됐어요. 수수료가 붙었어요.`; }
      else { const w = x.slice(0, o.d + 1), mx = Math.max(...w), mn = Math.min(...w), q = mx === mn ? 1 : (mx - x[t]) / (mx - mn); if (t < o.d) { tip.textContent = `${o.nm} 결제 · ${won(x[t])}원`; } else tip.textContent = `${o.nm} 마감 날에 결제했어요`; if (q >= 0.7) F.hit(e, 1, "#5fe0a0"); else SFX.snap(); }
      paint();
    };
    go.onclick = () => { if (phase !== "play" || !left()) return; pay(false); if (!left()) { go.disabled = true; later(() => end(), 700); } };
    const step = () => {
      if (phase === "end") return;
      if (t >= 0) for (const o of ord) if (o.at < 0 && o.d === t) pay(true); /* 마감 칸이 지나면 급행 */
      if (!left()) return end();
      t++; if (t >= T) return end();
      sum += x[t];
      if (t % TPD === 0) { const d = t / TPD, N = W.news[d]; nwD.textContent = DAY[d]; nwS.textContent = `${DAY[d]}요일 아침 뉴스`; nwB.innerHTML = `${N.t} → <em>${HINT[N.sh]}</em>`; nw.classList.remove("on"); void nw.offsetWidth; nw.classList.add("on"); SFX.whoosh(); if (d > 0) tip.textContent = ord.some((o) => o.at < 0 && Math.floor(o.d / TPD) === d) ? `오늘 마감인 건이 있어요. ${DAY[d]}요일 장이 끝나기 전에 결제해요.` : "쌀 때까지 기다려도 돼요."; }
      else SFX.tick();
      paint();
      if (auto) { const want = ord.filter((o, i) => o.at < 0 && (auto === "good" ? best[i] : worst[i]) === t).length; for (let k = 0; k < want; k++) go.onclick(); }
      if (phase === "play") later(step, tick);
    };
    const end = () => {
      if (phase === "end") return; phase = "end"; go.disabled = true; if (!host.isConnected) return;
      for (const o of ord) if (o.at < 0) { o.at = Math.min(T - 1, o.d); o.fee = true; }
      const qs = ord.map((o) => { const w = x.slice(0, o.d + 1), mx = Math.max(...w), mn = Math.min(...w); return mx === mn ? 1 : (mx - x[o.at]) / (mx - mn); });
      const q = qs.reduce((a, b) => a + b, 0) / 4, nFee = ord.filter((o) => o.fee).length, score = clamp((q - 0.35) / 0.55 - FEE * nFee, 0, 1);
      const paid = ord.reduce((a, o) => a + o.usd * x[o.at], 0) / ord.reduce((a, o) => a + o.usd, 0), avg = x.reduce((a, b) => a + b, 0) / T;
      const save = ord.reduce((a, o) => a + o.usd * (avg - x[o.at]), 0) / 10000;
      if (!RM() && score >= 0.85) F.burst(rtB, "#ffd166", 12);
      SFX.end();
      const line = `평균 <b>${won(paid)}원</b>에 결제 · 이번 주 가장 쌀 때 <b>${won(Math.min(...x))}원</b>`;
      const extra = `<div>${save >= 0.05 ? `주 평균보다 ${save.toFixed(1)}만 원쯤 덜 냈어요` : save <= -0.05 ? `주 평균보다 ${(-save).toFixed(1)}만 원쯤 더 냈어요` : "주 평균과 비슷하게 냈어요"}<small>${nFee ? `마감에 몰린 ${nFee}건은 급행 수수료가 붙었어요` : q < 0.6 ? "뉴스가 '내릴 듯'인 날 오후까지 기다리면 더 싸요" : "뛴 환율이 내려오는 날을 잘 골랐어요"}</small></div>`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["싸게 산 정도", clamp(q, 0, 1)], ["마감 지키기", 1 - nFee / 4]]); }, 800);
    };
    paint();
    later(() => { phase = "play"; go.disabled = false; step(); }, 900);
  },
};
