// 웹소설 투잡 화면 플러그인. 규약은 engine/jobs/README.md
// 보드: 소문 줄 + 새 작품 기획(장르·소재·주인공·독자층 칩) → 기획 완성도 연출 → 내 작품 카드(조합·단계별 반응·고쳐 쓰기) + 공모전 + 서재(책등) + 작가 노트 + 엔딩 길
import * as WN from "../engine/jobs/webnovel.js";
import { bigAsk } from "../ask_ui.js"; // 12-05 2차: 큰돈·되돌릴 수 없는 일 확인 창 규칙
import * as FX from "../fx.js"; // 읽기만: 소리 설정(get().sound)
import { boardCard as undBoardCard } from "../und_ui.js"; // 11-30 보드 두 가지: 커진 보드에서 공통 '업의 이해도' 카드를 맨 위가 아니라 작품 카드 아래에
const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표

const pct = (x) => `${Math.round(x * 100)}%`;
const n0 = (x) => Math.round(x || 0).toLocaleString();
const sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v);
// data-act 버튼(이유가 있으면 흐리게 + data-why)
function actBtn(c, id, arg, label, cls = "") {
  const why = c.E.canAct(c.S, id, arg), a = c.D.ACTIONS[id];
  return `<button class="btn sm ${cls}" data-act="${id}"${arg !== undefined ? ` data-arg="${c.esc(arg)}"` : ""}${why ? ` data-why="${c.esc(why)}" style="opacity:.5"` : ""}>${c.esc(label)} ⚡${a.ap}</button>`;
}
// 새 CSS 는 모두 wn- 접두사. 한 번만 넣는다
const WN_CSS = `
.wn-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
.wn-chip{background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:6px 10px;font-size:12.5px;color:var(--fg);min-height:32px;max-width:100%;line-height:1.2}
.wn-chip.on{border-color:var(--gold);background:rgba(245,192,78,.14);color:var(--gold2);font-weight:800}
.wn-chip.lock{opacity:.45}
.wn-chip.life{border-style:dashed;border-color:var(--green)}
.wn-chip.life.on{border-style:solid;border-color:var(--gold)}
.wn-chip small{font-size:12px;color:var(--muted);margin-left:3px}
.wn-lab{font-size:12px;color:var(--muted);margin-top:10px;display:flex;gap:6px;align-items:baseline}
.wn-lab b{color:var(--fg);font-size:13px}
.wn-title{width:100%;box-sizing:border-box;background:var(--panel2);border:1px solid var(--gold);border-radius:10px;padding:9px 10px;color:var(--gold2);font-size:15px;font-weight:800;font-family:inherit}
.wn-ed{background:var(--panel2);border-left:3px solid var(--gold);border-radius:6px;padding:7px 9px;font-size:12.5px;margin-top:8px}
.wn-rum{font-size:12.5px;padding:3px 0;color:var(--fg)}
.wn-rum::before{content:"› ";color:var(--muted)}
.wn-cmt{font-size:12.5px;background:var(--panel2);border-radius:8px;padding:5px 8px;margin-top:4px}
.wn-parts{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:12.5px;margin-top:6px}
.wn-parts .v{font-weight:800;text-align:right}
.wn-score{font-size:34px;font-weight:900;color:var(--gold);line-height:1}
.wn-shelf{display:flex;flex-wrap:wrap;align-items:flex-end;gap:3px;padding:8px 6px 0;border-bottom:4px solid var(--panel3);min-height:96px}
.wn-book{writing-mode:vertical-rl;text-orientation:mixed;border:0;border-radius:3px 3px 0 0;padding:6px 3px;font-size:12px;font-weight:700;color:#14162a;width:26px;max-height:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:inherit}
.wn-book.drop{opacity:.55;transform:rotate(4deg);transform-origin:bottom left}
.wn-book.rev{box-shadow:0 0 0 2px var(--gold)}
.wn-ov{position:fixed;inset:0;z-index:9999;background:rgba(9,10,22,.97);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px 16px;box-sizing:border-box;overflow:auto;color:var(--fg)}
.wn-ov .wn-box{width:100%;max-width:360px;text-align:center}
.wn-ov .wn-cap{font-size:12px;color:var(--muted);letter-spacing:.08em}
.wn-ov .wn-ttl{font-size:16px;font-weight:800;color:var(--gold2);margin:4px 0 14px;word-break:keep-all}
.wn-think{position:relative;height:120px;margin:0 auto 8px;width:200px}
.wn-desk{position:absolute;left:20px;right:20px;bottom:14px;height:6px;border-radius:3px;background:var(--panel3)}
.wn-head{position:absolute;left:50%;bottom:20px;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:var(--panel3);border:2px solid var(--line);animation:wn-shake .28s infinite alternate}
.wn-head::before,.wn-head::after{content:"";position:absolute;top:-8px;width:8px;height:26px;border-radius:4px;background:var(--panel3);border:2px solid var(--line)}
.wn-head::before{left:-6px;transform:rotate(-28deg)} .wn-head::after{right:-6px;transform:rotate(28deg)}
.wn-q{position:absolute;bottom:70px;font-weight:900;color:var(--gold);opacity:0;animation:wn-pop .9s forwards}
.wn-sw{position:absolute;bottom:52px;width:6px;height:9px;border-radius:50% 50% 60% 60%;background:var(--blue);opacity:0;animation:wn-drip .7s infinite}
.wn-ball{position:absolute;bottom:20px;width:16px;height:16px;border-radius:45% 55% 50% 60%;background:#d8d8e6;border:1px dashed #8a8ca6;opacity:0;animation:wn-toss .5s forwards}
.wn-num{font-weight:900;color:var(--gold);line-height:1;transition:font-size .18s,color .18s;font-variant-numeric:tabular-nums}
.wn-num small{font-size:.4em;color:var(--muted);margin-left:2px}
.wn-bar{height:12px;border-radius:7px;background:var(--panel3);overflow:hidden;margin:10px 0 4px;position:relative}
.wn-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--gold),var(--gold2));transition:width .22s ease-out}
.wn-bar.over i{background:linear-gradient(90deg,var(--gold),#fff,var(--pink))}
.wn-list{min-height:150px;text-align:left;margin-top:8px}
.wn-row{display:flex;justify-content:space-between;font-size:13px;padding:2px 4px;opacity:0;transform:translateY(6px);animation:wn-in .2s forwards}
.wn-row b{font-variant-numeric:tabular-nums}
.wn-row.luck{font-size:15px;font-weight:800;border-top:1px dashed var(--line);margin-top:4px;padding-top:6px}
.wn-row.luck.roll b{color:var(--gold2)}
.wn-word{font-size:24px;font-weight:900;margin-top:10px;opacity:0;transform:scale(.6);animation:wn-burst .35s forwards;word-break:keep-all}
.wn-flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;animation:wn-fl .5s}
.wn-skip{position:fixed;bottom:14px;left:0;right:0;text-align:center;font-size:12px;color:var(--muted)}
@keyframes wn-shake{from{transform:translateX(-2px) rotate(-3deg)}to{transform:translateX(2px) rotate(3deg)}}
@keyframes wn-pop{0%{opacity:0;transform:translateY(8px) scale(.5)}40%{opacity:1;transform:translateY(-6px) scale(1.2)}100%{opacity:.85;transform:translateY(-12px) scale(1)}}
@keyframes wn-drip{0%{opacity:0;transform:translateY(0)}30%{opacity:.9}100%{opacity:0;transform:translateY(16px)}}
@keyframes wn-toss{0%{opacity:0;transform:translate(0,-50px) rotate(0)}100%{opacity:1;transform:translate(0,0) rotate(200deg)}}
@keyframes wn-in{to{opacity:1;transform:none}}
@keyframes wn-burst{60%{opacity:1;transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}
@keyframes wn-fl{0%{opacity:.85}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.wn-head,.wn-q,.wn-sw,.wn-ball,.wn-row,.wn-word{animation:none;opacity:1;transform:none}}
`;
function css() { if (typeof document === "undefined" || document.getElementById("wn-css")) return; const el = document.createElement("style"); el.id = "wn-css"; el.textContent = WN_CSS; document.head.appendChild(el); }
const SPINE = ["#f5c04e", "#6aa8ff", "#5fe0a0", "#ff7eb6", "#b48cff", "#ff9f5a", "#9ee0e6", "#e6d39e"];
const hue = (str) => { let h = 0; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return SPINE[h % SPINE.length]; };
const scoreCls = (sc) => (sc > 100 ? "pink" : sc >= 80 ? "gold" : sc >= 55 ? "good" : sc > 35 ? "" : "bad");

// ───────── 소리: WebAudio 로 직접. 게임의 소리 설정이 꺼져 있으면 안 낸다 ─────────
let AC = null;
function soundOn() { try { return !!FX.get().sound; } catch (e) { return false; } }
function tone(f, d = 0.12, type = "triangle", vol = 0.12, at = 0) {
  if (!soundOn() || typeof window === "undefined") return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
    const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* 소리가 안 나도 연출은 간다 */ }
}
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568]; // 한 단계씩 올라가는 음
const ding = (i, down) => { const f = SCALE[Math.min(SCALE.length - 1, i)]; tone(down ? f * 0.5 : f, 0.16, down ? "sine" : "triangle", 0.13); if (!down) tone(f * 2, 0.1, "sine", 0.05, 0.03); };
const tick = () => tone(1800, 0.025, "square", 0.04);
function fanfare(sc) {
  if (sc > 100) { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.28, "triangle", 0.15, i * 0.09)); [1047, 1319, 1568].forEach((f) => tone(f, 0.9, "sawtooth", 0.05, 0.6)); }
  else if (sc >= 80) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, "triangle", 0.14, i * 0.1));
  else if (sc <= 35) [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "sine", 0.12, i * 0.16));
  else tone(659, 0.2, "triangle", 0.1);
}

// ───────── 기획 완성도 연출(화면 전체). 누르면 건너뛴다 ─────────
function planResultHtml(c, p, big) {
  const { esc } = c, P = p.parts || [];
  return `<div class="${big ? "wn-num" : "wn-score"}" ${big ? `style="font-size:${p.score > 100 ? 76 : 64}px;${p.score > 100 ? "color:var(--pink)" : p.score <= 35 ? "color:var(--red)" : ""}"` : ""}>${p.score}<small style="font-size:.4em;color:var(--muted)">점</small></div>
    <div class="${big ? "wn-word" : ""} ${scoreCls(p.score)}" style="${big ? "" : "font-weight:900;font-size:16px;margin-top:4px"}">${esc(WN.scoreWord(p.score))}</div>
    <div class="wn-parts" style="text-align:left">${P.map((x) => `<span class="${x.id === "luck" ? "gold" : "muted"}">${esc(x.n)}</span><span class="v ${x.v > 0 ? "good" : x.v < 0 ? "bad" : "muted"}">${sgn(x.v)}</span>`).join("")}</div>
    <div class="wn-ed" style="text-align:left"><span class="tiny muted">편집자</span><br>"${esc(WN.editorSay(p))}"</div>
    <div class="tiny muted" style="margin-top:6px">완성도 50점이 보통(독자 상한 1배), 80점 1.6배, 100점 2.4배. 지금 이 기획은 약 <b class="gold">${p.mult}배</b>.</div>`;
}
const planBtns = () => `<div class="row" style="margin-top:12px;gap:6px"><button class="btn grow" data-wnscrap>엎고 다시 기획</button><button class="btn gold grow" data-wnstart>이대로 연재 시작</button></div><div class="tiny muted" style="margin-top:4px">엎으면 비축분 절반·피로 +8, 이번 달은 다시 못 짜요.</div>`;
function planActions(c, root, close) {
  const fin = (r) => { close && close(); c.save(); c.render(); if (r?.msg) c.toast([], r.msg); };
  const a = root.querySelector("[data-wnstart]"), b = root.querySelector("[data-wnscrap]");
  if (a) a.onclick = (e) => { e.stopPropagation(); fin(WN.startPlan(c.S)); };
  if (b) b.onclick = (e) => { e.stopPropagation(); fin(WN.scrapPlan(c.S)); };
}
function playReveal(c) {
  const p = c.S.webnovel.plan; if (!p || typeof document === "undefined" || document.querySelector(".wn-ov")) return;
  WN.planSeen(c.S); c.save();
  const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ov = document.createElement("div"); ov.className = "wn-ov";
  const timers = []; let done = false;
  const later = (ms, fn) => timers.push(setTimeout(() => { if (!done) fn(); }, ms));
  const close = () => { done = true; timers.forEach(clearTimeout); ov.remove(); };
  const result = (quiet) => {
    if (done) return; done = true; timers.forEach(clearTimeout);
    ov.innerHTML = `<div class="wn-box"><div class="wn-cap">기획 완성도</div><div class="wn-ttl">'${c.esc(p.title)}'</div>${planResultHtml(c, p, true)}${planBtns()}</div>${p.score > 100 && !reduce ? '<div class="wn-flash"></div>' : ""}`;
    planActions(c, ov, () => ov.remove());
    if (!quiet) fanfare(p.score);
  };
  document.body.appendChild(ov);
  if (reduce) return result(true);
  // 1) 머리를 쥐어뜯는 1초
  ov.innerHTML = `<div class="wn-box"><div class="wn-cap">기획 중…</div><div class="wn-ttl">'${c.esc(p.title)}'</div>
    <div class="wn-think"><div class="wn-desk"></div><div class="wn-head"></div>
      <span class="wn-q" style="left:62px;font-size:20px;animation-delay:.05s">?</span><span class="wn-q" style="left:96px;font-size:28px;animation-delay:.3s">?</span><span class="wn-q" style="left:132px;font-size:18px;animation-delay:.55s">?</span>
      <i class="wn-sw" style="left:68px;animation-delay:.1s"></i><i class="wn-sw" style="left:128px;animation-delay:.4s"></i>
      <i class="wn-ball" style="left:28px;animation-delay:.2s"></i><i class="wn-ball" style="left:44px;bottom:22px;animation-delay:.5s"></i><i class="wn-ball" style="left:150px;animation-delay:.75s"></i><i class="wn-ball" style="left:36px;bottom:34px;animation-delay:.95s"></i></div>
    <div class="tiny muted">${c.esc(WN.comboTag(p))}</div></div><div class="wn-skip">화면을 누르면 건너뛰어요</div>`;
  ov.onclick = (e) => { if (!done && !e.target.closest("button")) result(); };
  [0, 260, 520, 780].forEach((ms) => later(ms, () => tone(180 + Math.random() * 60, 0.05, "square", 0.03))); // 원고지 구기는 소리
  // 2) 요소가 하나씩 더해진다
  later(1150, () => {
    const parts = p.parts.filter((x) => x.id !== "luck"), luck = p.parts.find((x) => x.id === "luck") || { n: "운", v: 0 };
    ov.querySelector(".wn-box").innerHTML = `<div class="wn-cap">기획 완성도</div><div class="wn-ttl">'${c.esc(p.title)}'</div><div class="wn-num" style="font-size:40px">0<small>점</small></div><div class="wn-bar"><i></i></div><div class="wn-list"></div>`;
    const num = ov.querySelector(".wn-num"), bar = ov.querySelector(".wn-bar"), fillEl = bar.querySelector("i"), list = ov.querySelector(".wn-list");
    let cur = 0;
    const show = (v) => { const sv = Math.max(0, v); num.firstChild.nodeValue = String(sv); num.style.fontSize = `${Math.round(40 + Math.min(110, sv) * 0.36)}px`; num.style.color = sv > 100 ? "var(--pink)" : sv <= 20 ? "var(--muted)" : ""; fillEl.style.width = `${Math.min(100, sv)}%`; bar.classList.toggle("over", sv > 100); };
    const STEP = 430;
    parts.forEach((x, i) => later(i * STEP, () => { cur += x.v; show(cur); list.insertAdjacentHTML("beforeend", `<div class="wn-row"><span>${c.esc(x.n)}</span><b class="${x.v > 0 ? "good" : x.v < 0 ? "bad" : "muted"}">${sgn(x.v)}</b></div>`); ding(i, x.v < 0); }));
    // 3) 운 룰렛: 빠르게 돌다 느려지고, 멈춘 뒤 한 박자 쉬었다가 결과
    const t0 = parts.length * STEP + 250;
    later(t0, () => {
      list.insertAdjacentHTML("beforeend", `<div class="wn-row luck roll"><span>${c.esc(luck.n.replace("(신들림)", ""))}</span><b>+?</b></div>`);
      const b = list.querySelector(".luck b"), base = cur; let at = 0, gap = 45;
      for (let k = 0; k < 26; k++) { at += gap; gap = Math.min(260, gap * 1.11); later(at, () => { const v = Math.round(-18 + Math.random() * 60); b.textContent = sgn(v); show(base + v); tick(); }); }
      later(at + 320, () => { b.textContent = sgn(luck.v); b.className = luck.v > 0 ? "good" : luck.v < 0 ? "bad" : "muted"; list.querySelector(".luck").classList.remove("roll"); if (luck.n !== "운") list.querySelector(".luck span").textContent = luck.n; cur = base + luck.v; show(cur); tone(luck.v >= 0 ? 1319 : 220, 0.22, "triangle", 0.14); });
      later(at + 320 + 750, () => { done = false; result(); });
    });
  });
}

export default {
  key: "webnovel", ic: "pen", bg: "library", sjBg: "library", fullBg: "home",
  icons: { wn_new: "spark", wn_scout: "book", wn_write: "pen", wn_plot: "book", wn_reader: "msg", wn_contest: "chart", wn_lunch: "brief", wn_lecture: "mega", ...(WN.WN_RPG_ON ? { wn_try: "pen", wn_read: "book", wn_meet: "msg" } : {}) },
  tile: (S) => { const W = S.webnovel, w = W?.work; return w ? `${w.ep}화 · 독자 ${n0(w.fans)}` : W?.plan ? `기획 완성도 ${W.plan.score}` : W?.done ? `완결 ${W.done}질` : "새 작품 기획"; },
  side: (S) => `웹소설 Lv${S.webnovel?.lv || 1}`,
  quick: (S) => (S.webnovel?.work ? "wn_write" : null), // 새 작품 기획은 고를 것이 많아 작업실(보드)에서 한다
  defaultArg: (S, id) => (id === "wn_new" ? "plan" : undefined),
  cine: {
    wn_first: ["home", "웹소설"], wn_wall: ["library", "웹소설"], wn_paid: ["desk", "웹소설"], wn_done: ["library", "웹소설"], wn_plag: ["desk", "웹소설"],
    wn_ip: ["gallery", "원작자"], wn_steady: ["desk", "성실한 완결 작가"], wn_ghost: ["home", "20화의 유령"],
  },
  auto(c) { const S = c.S, noNew = /wnplan|wnrpg/.test(location.hash); if (WN.rpgOn(S) && /wnrpg/.test(location.hash)) wnRpgTest(c); if (!noNew) { WN.newWork(S, c.E.R(S), "hyun"); S.webnovel.bank = 30; }
    if (WN.LEN_ON && /-wn(ask|drag|sfin|long)/.test(location.hash)) wnLenTest(c); // 12-16 작품 길이 · 이어 쓰기 시험
    else if (WN.S2_ON && /-wns2/.test(location.hash)) wnS2Test(c); // 12-01 시리즈 2부 시험(#auto3-webnovel-wns2 · -wns2run · -wns2fin)
    else if (WN.STG_ON) wnStageTest(c); // 11-30 보드 두 가지 시험(-wnstg 와 함께): -wnplan 시작 보드 · -wns1 커진 보드(해금은 본 것으로) · -wnul 해금 장면 · -wnmerge 1화 업로드 화보와 합친 해금 · -wndone 완결 뒤 다음 작품 기획
    if (location.hash.includes("-wnstg")) { S.st.write = Math.max(S.st.write, 70); S.hb.joined.includes("write") || S.hb.joined.length >= 2 || c.SJ.hbJoin(S, "write"); }
    const m = location.hash.match(/f30([a-z]+)/); if (m) setTimeout(() => { const sc = m[1] === "out" ? WN.outSceneTest(c.S, c.E.R(c.S)) : WN.f30Scene(c.S, c.E.R(c.S), m[1]); if (sc) { c.E.openScene(c.S, sc); const pk = location.hash.match(/pick([0-9])/); if (pk) { c.E.choose(c.S, +pk[1]); c.save(); c.render(); } else c.afterRes({}); } }, 900); }, // 장면 시험(#auto3-webnovel-f30deal|f30plag|f30edit|f30out) · 기획 화면 시험(#auto3-webnovel-wnplan)
  page(c) {
    css();
    if (WN.STG_ON) return page2(c);
    if (rpgOn(c.S) && !c.S.webnovel.work && !c.S.webnovel.plan) return `${c.boardHead("webnovel", undefined, WN.prepNow(c.S) ? WN.prepTip(c.S) : undefined)}${c.S.webnovel.rpg.made >= WN.RP.need ? rpgPlanCard(c) : ""}${rpgCard(c)}`; // 12-14 RPG(예전 보드일 때도 습작기·컨셉 노트) · 11-30 보드 두 가지(스위치 WN_STAGE_ON). 꺼져 있으면 아래 예전 보드 그대로
    const { S, esc, won, boardHead, actRow, meter } = c, W = S.webnovel, w = W.work, L = W.last || {};
    const nx = WN.lvNeed(S), lvN = WN.LEVELS[W.lv].n, last = W.hist.at(-1) || 0, working = !(S.co.quit || S.co.fired);
    const head = `${boardHead("webnovel")}<div class="card"><h3>웹소설 <small>Lv${W.lv} ${esc(lvN)}</small></h3>
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${last > 0 ? "good" : last < 0 ? "bad" : ""}">${won(last)}</div></div>
      <div><div class="k">충성 독자</div><div class="v gold">${n0(w?.fans)}명</div></div>
      <div><div class="k">비축분</div><div class="v ${w && W.bank < W.sched ? "bad" : "good"}">${W.bank}화</div></div></div>
      <div class="row small" style="margin-top:8px"><span>연재 피로</span><span class="grow"></span><b class="${W.tired >= 70 ? "bad" : ""}">${Math.round(W.tired)}/100</b>${W.tired >= 70 ? '<span class="tag red" style="margin-left:4px">품질 −</span>' : ""}</div>
      ${meter(W.tired, 100, W.tired >= 70 ? "var(--red)" : "var(--blue)")}
      ${nx ? `<div class="small" style="margin-top:8px">다음 <b class="gold">Lv${nx.lv} ${esc(nx.n)}</b> · ${esc(nx.need)}</div>${meter(nx.prog, 1, "var(--gold)")}` : `<div class="small good" style="margin-top:8px">최고 단계 IP 작가. 작법 강의가 열렸어요.</div>`}
      <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">연재·유료 전환 규칙 자세히 ▾</summary><div class="tiny muted">필명으로 쓰는 직장인 작가. 매달 연재 주기만큼 비축분이 빠져나가요. 모자라면 펑크, 독자가 빠져요. 50화 + 매니지먼트 계약이면 유료(한 화 100원, 플랫폼·회사 떼고 작가 몫 약 42원). ${WN.LEN_ON ? "기획할 때 고른 길이만큼 쓰면 완결(단편은 유료 계약 없이 이력만)" : "100화면 완결"}, 완결작은 인세가 조금씩 계속 들어와요.</div></details></div>`;
    // 독자 게시판 소문(유행 힌트. 열에 일곱만 맞는다)
    const rum = WN.rumors(S);
    const rumor = rum.length ? `<div class="card"><h3>독자 게시판 소문 <small>다 맞지는 않아요</small></h3>${rum.map((x) => `<div class="wn-rum">${esc(x)}</div>`).join("")}</div>` : "";
    const hand = WN.hand(S), lifeK = new Set(hand.life.map((x) => x.k));
    const subChip = (k, on, attr) => `<button class="wn-chip ${on ? "on" : ""} ${lifeK.has(k) ? "life" : ""}" ${attr}="${k}">#${esc(WN.SUBS[k].n)}${lifeK.has(k) ? "<small>내 경험</small>" : ""}</button>`;
    let body;
    if (w) {
      const G = WN.GENRES[w.g] || WN.GENRES.hyun, need = WN.needNow(S), lack = Math.max(0, need - W.bank);
      const sched = Object.entries(WN.SCHED).sort((a, b) => (+a[0] || 99) - (+b[0] || 99)).map(([k, v]) => `<button class="btn sm ${+k === W.sched ? "gold" : ""}" data-wnsched="${k}">${v.n}${+k ? ` ${k}화` : ""}</button>`).join("");
      const tr = WN.trendOf(S, w), isNew = w.sc !== undefined;
      // 조합과 단계별 반응
      const stage = isNew ? `<div class="sec" style="margin-top:8px">기획과 반응</div>
        <div class="row small"><span>기획 완성도 <b class="${scoreCls(w.sc)}">${w.sc}점</b> · ${esc(WN.scoreWord(w.sc))}</span><span class="grow"></span>${w.shape ? `<span class="tag ${/대박/.test(w.shape) ? "gold" : /쪽박/.test(w.shape) ? "red" : ""}">${esc(w.shape)}${w.s50 ? "" : "?"}</span>` : `<span class="tag">${w.ep < 5 ? "5화에 첫 반응" : "20화에 윤곽"}</span>`}</div>
        ${tr.hot ? `<div class="tiny good">#${esc(WN.SUBS[w.sub].n)} 유행을 타는 중 · 독자 유입 ×${WN.WN_CH.trend.hot}</div>` : ""}${tr.cold ? `<div class="tiny bad">${esc(G.n)} 장르가 식는 중 · 독자 유입 ×${WN.WN_CH.trend.cold}</div>` : ""}
        ${w.rev ? `<div class="tiny gold">역주행! 독자 상한 ×${w.rev}</div>` : w.steady && !WN.isShort(w) ? `<div class="tiny muted">꾸준히 쓰는 중 · ${w.rv40 ? (w.rv70 ? "완결 때" : "70화에") : "40화에"} 역주행 판정</div>` : ""}
        ${w.grow > 0 ? `<div class="tiny good">필력으로 만회 중 +${Math.round(w.grow * 100)}%</div>` : ""}${w.lazy ? `<div class="tiny bad">'연중 작가' 딱지: 첫 독자가 줄었어요</div>` : ""}
        ${(w.react || []).length ? `<details ${w.ep < 20 ? "open" : ""}><summary class="tiny muted" style="cursor:pointer">5화 첫 댓글 ▾</summary>${w.react.map((x) => `<div class="wn-cmt">${esc(x)}</div>`).join("")}</details>` : ""}
        <details><summary class="tiny muted" style="cursor:pointer">완성도 내역 ▾</summary><div class="wn-parts">${(w.parts || []).map((x) => `<span class="muted">${esc(x.n)}</span><span class="v ${x.v > 0 ? "good" : x.v < 0 ? "bad" : "muted"}">${sgn(x.v)}</span>`).join("")}</div></details>` : `<div class="tiny muted" style="margin-top:6px">예전 방식으로 시작한 작품이에요(평범 궁합). 다음 작품부터 조합 기획을 해요.</div>`;
      const rwWhy = WN.canRework(S), UF = WN.undFx(S), keepPct = Math.round(WN.reworkKeep(S) * 100); // 11-28 업의 이해도 효과(스위치가 꺼져 있으면 예전 그대로 60%)
      const rwCards = [...hand.rand, ...hand.life.map((x) => x.k)].filter((k) => k !== w.sub), rwHint = (v, t, cls) => { const L = rwCards.filter((k) => WN.reworkHint(S, k) === v); return L.length ? `<span class="${cls}">${t} ${L.map((k) => `#${esc(WN.SUBS[k].n)}`).join(" ")}</span>` : ""; };
      const rw = isNew && !w.rw ? `<details class="more" ${W.rwAsk && !rwWhy ? "open" : ""}><summary>고쳐 쓰기 · 소재 한 장 교체 ▾</summary><div class="more-b"><div class="tiny muted">소재를 바꿔 궁합을 다시 봐요(운과 독자층 결과는 그대로). 독자 ${keepPct}% 유지, 비축분 절반, 한 달 휴재. 작품에 한 번만.${rwWhy ? ` <b class="bad">${esc(rwWhy)}</b>` : ""}</div>
        <div class="wn-chips">${rwCards.map((k) => subChip(k, false, "data-wnrw")).join("")}</div>
        ${UF.pro && w.sc !== undefined && rwCards.length ? `<div class="tiny" style="margin-top:5px;line-height:1.7" data-wnund="rw">${UTAG} 독자 유지 ${Math.round(WN.WN_CH.rework.keep * 100)} → ${keepPct}% · 바꾸면 궁합이 ${[rwHint(1, "나아질 듯", "good"), rwHint(0, "비슷할 듯", "muted"), rwHint(-1, "나빠질 듯", "bad")].filter(Boolean).join(" · ")}</div>` : UF.on && !UF.pro ? `<div class="tiny muted" style="margin-top:5px;opacity:.7">업의 이해도 전문(600점)부터 어느 소재가 나을지 보여요. 지금 ${Math.round(UF.v).toLocaleString()}점</div>` : ""}
        <div class="row" style="margin-top:6px">${actBtn(c, "wn_scout", undefined, "취재 · 카드 다시 뽑기")}</div></div></details>` : "";
      body = `<div class="room"><div class="body">
        <div class="row"><div class="grow" style="min-width:0"><div class="nm">'${esc(w.n)}'</div>
          <div class="tiny"><span class="tag">${esc(G.n)}</span>${isNew ? `<span class="tag">#${esc(WN.SUBS[w.sub]?.n || "")}</span><span class="tag">${esc(WN.PROS[w.pro]?.n || "")}</span><span class="tag">${esc(WN.AUDS[w.aud]?.n || "")}</span>` : ""}${lenTagH(c, w)}${w.paid ? '<span class="tag gold">유료 연재</span>' : '<span class="tag">무료 연재</span>'}${w.mgmt && !w.indie ? '<span class="tag green">매니지먼트</span>' : ""}${WN.DEAL_N[w.deal] ? `<span class="tag gold">${WN.DEAL_N[w.deal]}</span>` : ""}${w.indie ? '<span class="tag">혼자 연재</span>' : ""}${w.cover ? '<span class="tag">표지</span>' : ""}${W.ai ? '<span class="tag blue">AI 도구</span>' : ""}</div></div>
          <div style="text-align:right"><div class="gold" style="font-weight:900">${w.ep}/${w.goal}화</div><div class="tiny muted">${w.paid ? "51화부터 유료" : w.mgmt ? "50화에 유료 전환" : WN.isShort(w) ? "무료로 끝까지" : "계약 전"}</div></div></div>
        ${meter(w.ep, w.goal, "var(--gold)")}
        <div class="kv" style="margin-top:6px"><div><div class="k">연독률</div><div class="v ${w.retain < 0.82 ? "bad" : "good"}">${pct(w.retain)}</div></div>
          <div><div class="k">지난달 새 독자</div><div class="v ${(L.newF || 0) < 0 ? "bad" : ""}">${(L.newF || 0) >= 0 ? "+" : ""}${n0(L.newF)}명</div></div>
          <div><div class="k">지난달 연재 수익</div><div class="v">${won(L.rev || 0)}</div></div></div>
        ${w.adv > 0 ? `<div class="small" style="margin-top:6px">선인세 회수 중 <b class="bad">${won(Math.round(w.adv))}</b> 남음 <span class="tiny muted">· 다 갚아야 연재 수익이 들어와요</span></div>` : ""}${w.exT > 0 ? `<div class="tiny gold">메인 배너 노출 ${w.exT}달 남음</div>` : ""}
        ${WN.DEAL_N[w.deal] || w.indie ? `<details style="margin-top:4px"><summary class="tiny muted" style="cursor:pointer">계약 방식 자세히 ▾</summary><div class="tiny muted">독점: 선인세와 메인 배너(6달 노출 ×1.25, 그 뒤 ×1.08). 선인세만큼은 연재 수익에서 먼저 깎여요. 기다리면 무료: 독자 유입 ×1.3, 한 명당 결제 ×0.72. 비독점: 결제 ×1.18, 노출 ×0.9, 업로드 관리 피로 +4/달. 혼자 연재: 작가 몫 55%, 노출 ×0.88, 피로 +3/달, 편집자 없음.</div></details>` : ""}
        ${stage}
        <div class="sec" style="margin-top:8px">연재 주기</div>
        <div class="row wrap" style="gap:4px">${sched}</div>
        <div class="small" style="margin-top:6px">${need ? `이번 달 <b>${need}화</b> 올려요 · 비축 <b class="${lack ? "bad" : "good"}">${W.bank}화</b>${lack ? ` → <b class="bad">${lack}화 모자람(펑크 위험)</b>` : " · 넉넉해요"}` : `휴재 중: 독자가 매달 7%쯤 빠지고, 피로가 크게 풀려요${W.resume ? (W.rwBack ? " · 고쳐 쓰는 중, 다음 달 다시 연재" : ` · 비축 10화가 모이면 다시 연재(지금 ${W.bank}화)`) : ""}`}</div>
        <details><summary class="tiny muted" style="cursor:pointer">주기별 차이 자세히 ▾</summary><div class="tiny muted">주 5회는 노출 +22%지만 피로·멘탈이 크게 깎여요. 회사 다니면서 주 5회면 매달 스태미너 −3.</div></details>
        <div class="row wrap" style="margin-top:8px;gap:4px">${actBtn(c, "wn_write", undefined, `원고 쓰기 +${WN.writeEps(S)}화`, "gold")}${actBtn(c, "wn_plot", undefined, "플롯 다듬기")}${actBtn(c, "wn_reader", undefined, "독자 소통")}</div>
        <div class="row wrap" style="margin-top:6px;gap:4px"><button class="btn sm" data-wnai="1">${W.ai ? "AI 도구 해지" : `AI 도구 월 ${won(Math.round(5 * (S.pi || 1)))}`}</button>${w.cover ? "" : `<button class="btn sm" data-wncover="1">표지 ${won(Math.round(15 * (S.pi || 1)))}</button>` /* 12-05 엔진과 같은 식(물가) */}${w.ep >= WN.finFrom(w) && w.goal > w.ep ? `<button class="btn sm" data-wnfin="1">조기 완결</button>` : ""}</div>
        ${rw}
        <details class="more"><summary>접고 새로 쓰기 · 더 보기 ▾</summary><div class="more-b"><div class="row"><span class="grow tiny muted">지금 작품을 접어요. 독자의 20~35%가 다음 작품으로 따라와요${W.drops >= WN.WN_CH.drop.lazyFrom - 1 ? " · 또 접으면 '연중 작가' 딱지" : ""}. 누르면 한 번 더 물어봐요.</span><button class="btn sm danger" data-wndrop="1">연재 중단</button></div></div></details>
      </div></div>`;
    } else if (W.plan) {
      const p = W.plan;
      body = `<div class="card"><h3>기획 완성도 <small>'${esc(p.title)}'</small></h3><div class="tiny muted">${esc(WN.comboTag(p))}</div>
        <div style="text-align:center;margin-top:8px">${planResultHtml(c, p, false)}</div>${planBtns()}</div>`;
    } else {
      const d = WN.draftOf(S), lockWhy = c.E.canAct(S, "wn_new", "plan");
      const chips = (obj, cur, attr, lab) => Object.entries(obj).map(([k, v]) => `<button class="wn-chip ${k === cur ? "on" : ""}" ${attr}="${k}" title="${esc(v.tip || "")}">${esc(lab ? lab(k, v) : v.n)}</button>`).join("");
      const G = WN.GENRES[d.g], ga = G.aud;
      body = `<div class="card"><h3>새 작품 기획 <small>${WN.LEN_ON ? "다섯 가지를 골라요" : "네 가지를 골라요"}</small></h3>
        <div class="tiny muted">${W.carry ? `접은 작품 독자 ${n0(W.carry)}명이 따라와요.` : W.pen ? `필명 팬 ${n0(W.pen)}명 중 절반이 새 작품으로 따라와요.` : "필명 팬 0명. 1화부터 맨땅이에요."} 어떤 조합이 터질지는 이번 인생에서 써 봐야 알아요.</div>
        <div class="wn-lab"><b>큰 장르</b><span>${esc(G.tip)}</span></div>
        <div class="wn-chips">${Object.entries(WN.GENRES).map(([k, v]) => { const open = WN.genreOpen(S, k); if (!open) return ""; /* 12-19 아직 못 쓰는 장르는 보여 주지 않는다(조건 예고 금지) */ return `<button class="wn-chip ${k === d.g ? "on" : ""} ${open ? "" : "lock"}" ${open ? `data-wng="${k}"` : `data-wnlock="Lv${v.lv} ${esc(WN.LEVELS[v.lv].n)}부터 열려요"`}>${esc(v.n)}${open ? "" : `<small>Lv${v.lv}</small>`}</button>`; }).join("")}</div>
        <div class="tiny muted" style="margin-top:3px">속도 ${"●".repeat(Math.max(1, Math.round(G.rate * 14)))} · 크기 ${"●".repeat(Math.max(1, Math.round(G.cap * 4)))} · 기본 독자층 ${ga === "m" ? "남성향" : ga === "f" ? "여성향" : "가리지 않음"}</div>
        <div class="wn-lab"><b>세부 장르·소재</b><span>이번에 떠오른 ${hand.rand.length + hand.life.length}장</span></div>
        <div class="wn-chips">${hand.rand.map((k) => subChip(k, k === d.sub, "data-wns")).join("")}${hand.life.map((x) => subChip(x.k, x.k === d.sub, "data-wns")).join("")}</div>
        ${hand.life.length ? `<div class="tiny good" style="margin-top:3px">내 경험 카드: ${hand.life.map((x) => `#${esc(WN.SUBS[x.k].n)}(${esc(x.why)})`).join(" · ")} · 겪어 본 소재는 완성도가 올라요</div>` : ""}
        <div class="row" style="margin-top:6px">${actBtn(c, "wn_scout", undefined, "취재 · 카드 다시 뽑기")}${W.scouted ? '<span class="tiny good" style="margin-left:6px">취재해 둠 · 완성도 +</span>' : ""}</div>
        <div class="wn-lab"><b>주인공</b><span>${esc(WN.PROS[d.pro].tip)}</span></div>
        <div class="wn-chips">${chips(WN.PROS, d.pro, "data-wnp")}</div>
        <div class="wn-lab"><b>노리는 독자</b><span>${d.aud === "b" ? "터지면 크고, 어중간해지기 쉬워요" : ga !== "x" && d.aud !== ga ? "역발상: 대부분 손해, 드물게 크게 터져요" : "무난한 선택"}</span></div>
        <div class="wn-chips">${chips(WN.AUDS, d.aud, "data-wna")}</div>
        ${lenRow(c, d)}<div class="wn-lab"><b>제목</b><span>고쳐 써도 돼요</span></div>
        <div class="row" style="gap:6px"><input class="wn-title grow" data-wntitle maxlength="40" value="${esc(d.title)}"><button class="btn sm" data-wnti="${d.ti + 1}">다른 제목</button></div>
        <div class="wn-ed"><span class="tiny muted">편집자</span><br>"${esc(WN.editorHint(S, d))}"</div>
        ${(() => { const U = WN.undFx(S), h = WN.readerHint(S, d); return h ? `<div class="wn-ed" data-wnund="plan"><span class="tiny muted">독자 반응 예고</span> ${UTAG}<br><b class="${h.lv === "bad" ? "bad" : h.lv === "good" ? "good" : ""}">${esc(h.text)}</b></div>` : U.on ? `<div class="tiny muted" style="margin-top:6px;opacity:.7">업의 이해도 숙련(300점)부터 확정하기 전에 독자 반응 예고가 보여요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : ""; })()}
        <div class="row" style="margin-top:10px"><button class="btn gold grow" data-act="wn_new" data-arg="plan"${lockWhy ? ` data-why="${esc(lockWhy)}" style="opacity:.5"` : ""}>기획 확정 ⚡1</button></div>
        <div class="tiny muted" style="margin-top:4px">확정하면 기획 완성도가 나와요. 조합 궁합이 절반, 그다음이 운, 그리고 필력·경험·유행·컨디션.</div></div>`;
    }
    // 공모전·투고·점심·강의
    const mx = Math.max(...WN.SEASON);
    const onC = WN.CONTEST_M.includes(S.cal), nextC = WN.CONTEST_M.find((m) => m > S.cal) || WN.CONTEST_M[0];
    const contest = `<div class="card"><h3>노블리 공모전 <small>지금 ${S.cal}월 · ${onC ? '<b class="gold">시즌 중</b>' : `다음 ${nextC}월`}</small></h3>
      <details><summary class="tiny muted" style="cursor:pointer">공모전 5·6·10·11월 · 읽는 양 차트 ▾</summary>
      <div class="season" style="height:36px">${WN.SEASON.map((v, i) => `<i class="${i + 1 === S.cal ? "now" : ""} ${WN.CONTEST_M.includes(i + 1) ? "pk" : ""}" style="height:${Math.round(v / mx * 100)}%"></i>`).join("")}</div>
      <div class="season-l" style="font-size:12px">${WN.SEASON.map((_, i) => `<span>${i + 1}</span>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">막대 = 독자가 읽는 양(방학·연휴에 많이 읽어요). 진한 달 = 공모전 시즌(5·6·10·11월). 참가하면 두 달 노출 ×1.5, 수상하면 상금 100~500만 + 매니지먼트 계약. 시즌이 아니면 매니지먼트에 투고(30화부터).</div></details></div>
      <div class="acts" style="padding:0">${actRow("wn_contest")}${working ? actRow("wn_lunch") : ""}${W.lv >= 5 ? actRow("wn_lecture") : ""}</div>`;
    // 내 서재: 책등으로 쌓인다
    const tails = W.works.reduce((a, x) => a + (x.tail || 0), 0), from = Math.max(0, W.works.length - 28);
    const shelf = W.works.length || W.ip ? `<div class="card"><h3>내 서재 <small>완결 ${W.done}질${W.shN ? ` · 단편 ${W.shN}편` : ""} · 유료 ${W.paidDone}질${(W.awards || []).length ? ` · 수상 ${W.awards.length}` : ""}</small></h3>
      <div class="wn-shelf">${W.works.slice(from).map((x, i) => `<button class="wn-book ${x.done ? "" : "drop"} ${x.rev ? "rev" : ""}" data-wnbook="${from + i}" style="background:${hue(x.n)};height:${Math.round(60 + Math.min(60, Math.sqrt(x.peak || 0) * 1.6))}px" title="${esc(x.n)}">${esc(x.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:6px">책등을 누르면 성적이 나와요. 기울어진 책 = 접은 작품, 금테 = 역주행. 완결작 인세 합계 월 ${won(Math.round(tails))}(매달 4%씩 줄어요)${W.ip ? ` · 2차 판권 ${W.ip}건${W.ipPay.left ? `, 원작료 월 ${won(W.ipPay.amt)} × ${W.ipPay.left}개월 남음` : ""}` : ""}</div>
      ${(W.awards || []).length ? `<div class="tiny gold" style="margin-top:4px">${W.awards.slice(-4).map((a) => `${a.y} ${esc(a.n)}`).join(" · ")}</div>` : ""}</div>` : "";
    // 작가 노트: 이번 인생에서 써 본 조합과 완성도
    const notes = (W.note || []).slice(-12).reverse();
    const note = notes.length ? `<div class="card"><details><summary style="cursor:pointer;list-style:none;min-height:40px;display:flex;align-items:center"><h3 style="display:inline;margin:0">작가 노트 <small>써 본 조합 ${W.note.length}개 · 자세히 ▾</small></h3></summary>
      <div class="tiny muted" style="margin:4px 0">이번 인생의 궁합표는 이번 인생에만 통해요. 궁합 점수가 높았던 짝을 기억해 두세요.</div>
      ${notes.map((x) => `<div class="small" style="padding:4px 0;border-bottom:1px solid var(--line)"><b class="${scoreCls(x.sc)}">${x.sc}점</b> ${esc(WN.GENRES[x.g]?.n || "")} × #${esc(WN.SUBS[x.sub]?.n || "")} × ${esc(WN.PROS[x.pro]?.n || "")}${x.rw ? ' <span class="tag">고쳐 씀</span>' : ""}
        <div class="tiny muted">장르 궁합 <b class="${x.gf >= 20 ? "good" : x.gf <= 2 ? "bad" : ""}">${sgn(x.gf)}</b> · 주인공 궁합 <b class="${x.pf >= 12 ? "good" : x.pf <= 1 ? "bad" : ""}">${sgn(x.pf)}</b> · ${esc(WN.AUDS[x.aud]?.n || "")} <b class="${x.av >= 10 ? "good" : x.av < 0 ? "bad" : ""}">${sgn(x.av)}</b> · '${esc(x.n)}'</div></div>`).join("")}</details></div>` : "";
    // 엔딩 길 3개
    const ghostLeft = W.t0 === null || W.t0 === undefined ? 36 : Math.max(0, 36 - (S.t - W.t0));
    const ends = `<div class="card"><details><summary style="cursor:pointer;list-style:none;min-height:40px;display:flex;align-items:center"><h3 style="display:inline;margin:0">작가의 길 <small>엔딩 3개 · 자세히 ▾</small></h3></summary><div style="margin-top:6px">
      <div class="small"><b class="${W.ip ? "good" : "gold"}">원작자</b> · 2차 판권(웹툰화) 계약 1건 <span class="tiny muted">${W.ip ? "달성" : W.lv >= 4 ? "완결작이 커지면 제안이 와요" : "Lv4 완결 작가부터 제안"}</span></div>
      <div class="small" style="margin-top:4px"><b class="${W.done >= 3 && working ? "good" : "gold"}">성실한 완결 작가</b> · 완결 3질 + 회사 유지 <span class="tiny muted">${Math.min(3, W.done)}/3질${working ? "" : " · 회사를 나왔어요"}</span></div>
      <div class="small" style="margin-top:4px"><b class="${W.maxEp >= 20 ? "muted" : "bad"}">20화의 유령</b> · 3년 동안 20화를 못 넘김 <span class="tiny muted">${W.maxEp >= 20 ? "벗어났어요" : `${ghostLeft}개월 남음 · 지금 최대 ${W.maxEp}화`}</span></div>
      <div class="tiny muted" style="margin-top:6px">연재를 시작한 작가 열에 예닐곱은 10화도 못 채워요. 연 3천만 원 넘게 버는 작가는 5%가 안 돼요.</div></div></details></div>`;
    return head + rumor + body + contest + shelf + note + ends;
  },
  bind(c) {
    rpgBind(c); // 12-14 장르 RPG(켜져 있을 때만)
    const done = (msg) => { c.save(); c.render(); if (msg) c.toast([], msg); };
    const W = c.S.webnovel;
    c.q("[data-wnsched]", (el) => { WN.setSched(c.S, +el.dataset.wnsched); done(`연재 주기: ${WN.SCHED[+el.dataset.wnsched].n}`); });
    c.q("[data-wnai]", () => { const on = WN.toggleAi(c.S); done(on ? "AI 집필 도구 구독(월 5만): 원고 +25%" : "AI 도구 해지"); });
    c.q("[data-wncover]", () => { const r = WN.buyCover(c.S); done(r.msg); });
    // 12-05 2차 확인 창 규칙: 조기 완결은 한 번 정하면 못 되돌린다(목표 화수가 지금 화수로 굳고 연독률이 내려간다) → 먼저 묻는다
    c.q("[data-wnfin]", () => { const w = c.S.webnovel.work, go2 = () => { const r = WN.finishNow(c.S); done(r.msg); }; if (!w || w.ep < WN.finFrom(w)) return go2();
      bigAsk(c, { title: "조기 완결할까요?", desc: `'${w.n || ""}' ${w.ep}화에서 끝내요. 다음 달 정산 때 완결돼요.`, lose: `남은 ${Math.max(0, (w.goal || 0) - w.ep)}화 분량(목표 ${w.goal}화)${w.ext ? "" : " · 연독률 −6%p"}`, note: w.ext ? "기획했던 이야기는 이미 다 썼어요." : "급하게 끝내면 '용두사미' 소리를 들을 수 있어요.", irreversible: true, danger: true, yes: "완결한다", onYes: go2 }); });
    c.q("[data-wndrop]", () => c.openWin(`<h2>연재를 중단할까요? <button class="x" data-close>✕</button></h2><div class="small">'${c.esc(c.S.webnovel.work?.n || "")}' ${c.S.webnovel.work?.ep || 0}화에서 멈춰요. 비축분은 버리고, 독자의 20~35%만 다음 작품으로 따라와요. 서재에는 기울어진 책으로 남아요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>계속 쓴다</button><button class="btn danger grow" data-wnyes>중단한다</button></div>`, (w) => { w.querySelector("[data-wnyes]").onclick = () => { const r = WN.dropWork(c.S); c.closeWin(); done(r.msg); }; }));
    // 기획 칩
    c.q("[data-wng]", (el) => { WN.setDraft(c.S, { g: el.dataset.wng, aud: "" }); done(); });
    c.q("[data-wns]", (el) => { WN.setDraft(c.S, { sub: el.dataset.wns }); done(); });
    c.q("[data-wnp]", (el) => { WN.setDraft(c.S, { pro: el.dataset.wnp }); done(); });
    c.q("[data-wnlen]", (el) => { WN.setDraft(c.S, { len: el.dataset.wnlen }); done(); }); // 12-16 작품 길이
    c.q("[data-wna]", (el) => { WN.setDraft(c.S, { aud: el.dataset.wna }); done(); });
    c.q("[data-wnsame]", () => { const p = W.works[W.works.length - 1]; if (p) WN.setDraft(c.S, Object.fromEntries(["g", "pro", "aud"].filter((k) => p[k]).map((k) => [k, p[k]]))); done(); }); // 11-30 지난 작품과 같은 장르로 이어 쓰기
    c.q("[data-wnti]", (el) => { WN.setDraft(c.S, { ti: +el.dataset.wnti }); done(); });
    c.q("[data-wnlock]", (el) => c.toast([], el.dataset.wnlock));
    if (typeof document !== "undefined") document.querySelectorAll("[data-wntitle]").forEach((el) => { el.onclick = (e) => e.stopPropagation(); el.onchange = () => { WN.setDraft(c.S, { title: el.value.trim().slice(0, 40) }); c.save(); }; });
    // 고쳐 쓰기
    c.q("[data-wnrw]", (el) => { const why = WN.canRework(c.S); if (why) return c.toast([], why); const k = el.dataset.wnrw;
      c.openWin(`<h2>고쳐 쓸까요? <button class="x" data-close>✕</button></h2><div class="small">소재를 <b class="gold">#${c.esc(WN.SUBS[k].n)}</b>(으)로 바꿔요. 제목도 바뀌어요. 독자 ${Math.round(WN.reworkKeep(c.S) * 100)}% 유지, 비축분 절반, 한 달 휴재. 이 작품에서는 한 번만 할 수 있어요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만둔다</button><button class="btn gold grow" data-wnyes>고쳐 쓴다</button></div>`, (w) => { w.querySelector("[data-wnyes]").onclick = () => { const r = WN.rework(c.S, k); c.closeWin(); if (r.ok) { c.S.webnovel.rwAsk = 0; fanfare(r.to >= r.from ? Math.max(60, r.to) : 30); } done(r.msg); }; }); });
    // 서재 책등
    c.q("[data-wnbook]", (el) => { const x = c.S.webnovel.works[+el.dataset.wnbook]; if (!x) return;
      c.openWin(`<h2>'${c.esc(x.n)}' <button class="x" data-close>✕</button></h2>
        <div class="tiny"><span class="tag ${x.done ? "green" : "red"}">${x.done ? "완결" : "연중"}</span>${x.len && (x.len !== "m" || x.ext) && WN.WN_LEN[x.len] ? `<span class="tag">${WN.WN_LEN[x.len].n}${x.ext ? " · 이어 씀" : ""}</span>` : ""}${x.paid ? '<span class="tag gold">유료</span>' : ""}${x.rev ? '<span class="tag gold">역주행</span>' : ""}${x.ser ? `<span class="tag gold">시리즈 ${x.ser}부${x.serOk ? "" : " · 판정 못 넘음"}</span>` : ""}</div>
        <div class="small" style="margin-top:6px">${c.esc(WN.comboTag(x))}</div>
        <div class="kv" style="margin-top:8px"><div><div class="k">화수</div><div class="v">${x.ep}화</div></div><div><div class="k">최고 독자</div><div class="v gold">${n0(x.peak)}명</div></div><div><div class="k">번 돈</div><div class="v">${c.won(x.earn || 0)}</div></div></div>
        <div class="kv" style="margin-top:6px"><div><div class="k">평점</div><div class="v">${x.star ? `★${x.star}` : "–"}</div></div><div><div class="k">기획 완성도</div><div class="v">${x.sc !== undefined && x.sc !== null ? `${x.sc}점` : "–"}</div></div><div><div class="k">지금 인세</div><div class="v">${x.tail ? `월 ${c.won(Math.round(x.tail))}` : "–"}</div></div></div>
        ${x.line ? `<div class="wn-cmt" style="margin-top:8px"><span class="tiny muted">독자 한 줄 평</span><br>${c.esc(x.line)}</div>` : ""}`); });
    // 기획 결과 카드(연출을 이미 본 뒤)와 완성도 연출
    if (typeof document !== "undefined") { const card = document.querySelector("[data-wnstart]")?.closest(".card"); if (card) planActions(c, card); }
    if (W.plan && !W.plan.seen && !c.S.pending) playReveal(c);
    if (WN.STG_ON && typeof document !== "undefined") document.querySelectorAll("#app [data-wnnew]").forEach((el) => el.addEventListener("pointerdown", () => { WN.stageSeen(c.S, el.dataset.wnnew); el.querySelectorAll(".wn2-new").forEach((x) => x.remove()); el.removeAttribute("data-wnnew"); c.save(); }, { once: true })); // 11-30 '새로' 표시: 누르면 사라진다
  },
};

// ───────── 12-16 작품 길이(WN.LEN_ON): 기획 카드의 길이 칩(지금 고를 수 있는 것만) · 작품 카드 꼬리표 ─────────
function lenRow(c, d) {
  if (!WN.LEN_ON) return ""; const { S, esc } = c, L = WN.WN_LEN, k0 = L[d.len] ? d.len : "m";
  return `<div class="wn-lab"><b style="white-space:nowrap">작품 길이</b><span>${esc(L[k0].tip)}</span></div>
      <div class="wn-chips">${WN.lenOpen(S).map((k) => `<button class="wn-chip ${k === k0 ? "on" : ""}" data-wnlen="${k}">${esc(L[k].n)}<small>${L[k].ep}화</small></button>`).join("")}</div>${S.webnovel.clap > 1 ? `<div class="tiny good" style="margin-top:3px">지난 작품을 반응이 좋을 때 끝내서 첫 독자가 ×${S.webnovel.clap}로 따라와요</div>` : ""}`;
}
const lenTagH = (c, w) => (WN.LEN_ON && !w.ser && (w.ext || WN.lenOf(w) !== "m") ? `<span class="tag${w.ext ? " blue" : ""}">${c.esc(WN.lenTag(w))}</span>` : "");
// 시험 상태(#auto3-webnovel-wnask · -wnasks · -wnaskl 이어 쓰기 장면(중편·단편·장편) · -wndrag 늘어진다는 말 · -wnsfin 단편 완결 · -wnlong 장편까지 고를 수 있는 기획 카드)
function wnLenTest(c) {
  const S = c.S, h = location.hash, m = h.match(/-wn(ask|drag|sfin|long)([sl]?)/); if (!m) return; if (S.sj.active.includes("pr")) c.SJ.stop(S, "pr"); S.sj.tipNew = [];
  if (WN.STG_ON) { WN.stg(S); S.webnovel.stg = { big: 1, sn: 1, lv: 5 }; }
  if (m[1] === "long") { const W = S.webnovel; if (!W.work) WN.newWork(S, c.E.R(S), "hyun"); W.works.push({ n: "퇴근하면 레벨 업", g: "hyun", sub: W.work.sub, pro: W.work.pro, aud: W.work.aud, ep: 100, peak: 620, paid: true, tail: 12, t: S.t, done: true, star: 4.2, len: "m" }); W.done = 1; W.paidDone = 1; W.lv = 4; W.pen = 248; W.clap = WN.WN_LEN.ext.clap.first; W.work = null; W.plan = null; W.draft = null; S.ap = Math.max(S.ap, 4); return; }
  const sc = WN.lenTest(S, c.E.R(S), m[1], m[1] === "sfin" ? "s" : m[2] || "m"); S.ap = Math.max(S.ap, 4); if (sc) setTimeout(() => { c.E.openScene(S, sc); c.afterRes({}); }, 900);
}

// 11-30 보드 두 가지 시험 상태(auto 에서 부른다. 스위치가 켜져 있을 때만)
function wnStageTest(c) {
  const S = c.S, W = S.webnovel, h = location.hash; if (S.sj.active.includes("pr") && /-wn(s1|ul|merge|done)|-wnplan/.test(h)) { c.SJ.stop(S, "pr"); S.sj.tipNew = []; } // 파티룸 조사 노트가 보드 위에 뜨지 않게
  if (/-wndone/.test(h) && W.work) { const w = W.work; Object.assign(w, { ep: 96, goal: 100, fans: 620, peak: 640 }); W.bank = 20; W.maxEp = 96; W.bestFans = 640; }
  if (/-wns1|-wndone/.test(h) && W.work) { WN.stg(S); W.stg = { big: 1, sn: 1, lv: W.lv }; }
  if (/-wnul|-wnmerge/.test(h) && W.work) setTimeout(() => { WN.stg(S); W.stg.sn = 0; const sc = []; WN.stageTick(S, [], sc); if (!sc[0]) return;
    if (/-wnmerge/.test(h)) { const M = c.D.MOMENTS.find((m) => m.key === "wn_first"); if (M) { sc.push({ kind: "story", title: M.title, text: M.lines[0], cine: M.key, choices: [{ t: "계속", eff: {}, text: "" }] }); c.E.mergeUnlock(sc); } }
    c.E.openScene(S, sc[0]); c.afterRes({}); }, 900);
}
// ───────── 11-30 보드 두 가지(WN.STG_ON, 대표 "추천대로 2단계") ─────────
// 시작 보드(연재 전): 맨 위 "오늘 할 일"(새 작품 기획) → 맨 아래 "다음 단계까지"(막대 + 채울 것 + 🔒 커진 보드에 열릴 칸 이름).
// 커진 보드(첫 연재부터): 맨 위 요약 한 줄(지난달 수익 · 비축분 · 주의할 것 하나) → 연재 중 작품(핵심 숫자 한 줄 + 오늘 할 행동, 나머지는 펼치기)
//   → 공모전·투고(Lv2부터 또는 이미 냈으면) → 소문 · 서재 · 작가 노트(조건이 될 때만) → 작가의 길(접힘) → 다음 단계까지.
// 같은 숫자는 한 곳에만: 지난달 수익과 비축분은 요약 줄에만. 숫자(돈·독자)는 엔진 그대로다.
const WN2_CSS = `
.wn2-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;margin-left:6px;vertical-align:middle}
.wn2-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.wn2-h > b{font-size:14.5px}
.wn2-h > span{flex:1;min-width:0;text-align:right}
.wn2-h > span.wn2-new{flex:0 0 auto}
.wn2-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.wn2-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.wn2-items b.ok{color:var(--green)}
.wn2-sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;font-size:13px}
.wn2-sum .wn2-warn{flex-basis:100%;font-size:12.5px;font-weight:700}
.wn2-core{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;margin-top:6px}
.wn2-same{margin-top:8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px}
.wn2-box > summary{font-size:12.5px;color:var(--muted);padding:6px 2px;cursor:pointer;min-height:24px;list-style:none}.wn2-box > summary::-webkit-details-marker{display:none}
`;
function css2() { if (typeof document === "undefined" || document.getElementById("wn2-css")) return; const el = document.createElement("style"); el.id = "wn2-css"; el.textContent = WN2_CSS; document.head.appendChild(el); }
const fold = (sum, body, open) => (body ? `<details class="wn2-box"${open ? " open" : ""}><summary>${sum} ▾</summary>${body}</details>` : "");

// ───────── 12-01 시리즈 2부(WN.S2_ON): 마지막 단계 뒤 다음 목표. 숫자는 엔진 WN_S2 그대로 ─────────
// 연재 중 작품 카드의 '연독 판정' 한 칸(시리즈 작품만)
function s2Line(w) {
  if (!w?.ser) return ""; const S2 = w.ser, keep = Math.round(WN.WN_S2.keep * 100), j = S2.ok !== undefined;
  const rt = j && S2.rt ? Math.round(S2.rt * 100) : S2.base > 0 ? Math.round(w.fans / S2.base * 100) : 100;
  return `<span>연독 판정 <b class="${j ? (S2.ok ? "good" : "bad") : rt >= keep ? "good" : "bad"}">${rt}%</b> <span class="tiny muted">${j ? (S2.ok ? "판정 통과" : "판정 못 넘음") : `첫 독자 대비 · 20화에 ${keep}%`}</span></span>`;
}
// 연재가 없을 때 새 작품 기획 위에: 이을 작품이 있으면 '시리즈 N부' 카드
function s2Card(c) {
  const { S, esc } = c, W = S.webnovel, C2 = W.plan ? null : WN.s2Cand(S); if (!C2) return "";
  const X = WN.WN_S2, why = c.E.canAct(S, "wn_new", "s2"), base = WN.baseTitle(C2.x.n);
  return `<div class="card"><div class="wn2-h"><b>시리즈 ${C2.p}부 · '${esc(base)}'</b></div>
    <div class="tiny muted">${C2.p > 2 ? `${C2.p - 1}부 판정 통과` : "히트작을 잇는다"} · ${esc(WN.comboTag(C2.x))} · 1부와 같은 조합</div>
    <div class="wn2-items"><span>따라올 1부 독자 <b class="ok">${n0(WN.s2Carry(C2.x))}명</b></span><span>자기 복제 감점 <b class="ok">없음</b></span><span>연재 피로 <b>+${X.tired}/달</b></span></div>
    <div class="tiny muted" style="margin-top:4px">20화에 연독 판정: 독자가 첫 독자의 ${Math.round(X.keep * 100)}% 밑이면 독자가 ${Math.round((1 - X.fail) * 100)}% 더 빠지고 시리즈는 그 부로 끝. 넘기고 완결하면 ${C2.p < X.maxP ? `${C2.p + 1}부나 ` : ""}외전·굿즈.</div>
    <div class="row" style="margin-top:6px"><button class="btn gold grow" data-act="wn_new" data-arg="s2"${why ? ` data-why="${esc(why)}" style="opacity:.5"` : ""}>${C2.p}부 기획 확정 ⚡1</button></div></div>`;
}
// 시험 상태(#auto3-webnovel-wns2 이을 작품이 생긴 보드 · -wns2run 2부 12화 · -wns2fin 2부 완결 장면)
function wnS2Test(c) {
  const S = c.S, h = location.hash, mode = /-wns2fin/.test(h) ? "fin" : /-wns2run/.test(h) ? "run" : undefined;
  if (S.sj.active.includes("pr")) c.SJ.stop(S, "pr"); S.sj.tipNew = []; // 조사 노트가 보드 위에 뜨지 않게
  if (WN.STG_ON) { WN.stg(S); S.webnovel.stg = { big: 1, sn: 1, lv: 5 }; }
  const sc = WN.s2Test(S, c.E.R(S), mode); S.ap = Math.max(S.ap, 4);
  if (sc) setTimeout(() => { c.E.openScene(S, sc); c.afterRes({}); }, 900);
}
function page2(c) {
  css2();
  const { S, esc, won, boardHead, actRow, meter } = c, W = S.webnovel, w = W.work, T = WN.stg(S), big = !!T.big, nwm = T.nw || {};
  const nw = (k) => (nwm[k] ? '<span class="wn2-new">새로</span>' : ""), at = (k) => (nwm[k] ? ` data-wnnew="${k}"` : "");
  const working = !(S.co.quit || S.co.fired), last = W.hist.at(-1) || 0, hand = WN.hand(S), lifeK = new Set(hand.life.map((x) => x.k));
  const subChip = (k, on, attr) => `<button class="wn-chip ${on ? "on" : ""} ${lifeK.has(k) ? "life" : ""}" ${attr}="${k}">#${esc(WN.SUBS[k].n)}${lifeK.has(k) ? "<small>내 경험</small>" : ""}</button>`;
  const ghostLeft = W.t0 === null || W.t0 === undefined ? 36 : Math.max(0, 36 - (S.t - W.t0));

  // ── 11-30 QA: 완결(또는 접은) 뒤 다음 작품 기획은 짧게. 장르·주인공·독자는 지난 작품 그대로 미리 채우고(바꾸려면 펼치기),
  //    늘 보이는 칸은 '이어 쓰기' 한 줄 · 소재 · 제목 + 확정 버튼. 편집자 한마디·독자 반응 예고·소문·완성도 설명은 확정 버튼 위 한 줄 접기. 돈·행동 규칙은 그대로 ──
  const prev = !w && W.works.length ? W.works[W.works.length - 1] : null;
  const prevD = prev ? Object.fromEntries(["g", "pro", "aud"].filter((k) => prev[k]).map((k) => [k, prev[k]])) : null; // 예전 방식 작품은 장르만 있을 수 있다
  if (big && prev && !W.plan && !W.draft) WN.setDraft(S, prevD); // 처음 열 때만 지난 선택으로(화면 상태라 난수·돈에 닿지 않는다)
  const planNext = (d, lockWhy, G, ga, chips, h, rum) => {
    const same = Object.entries(prevD).every(([k, v]) => d[k] === v), gOpen = WN.genreOpen(S, prev.g);
    const audWhy = d.aud === "b" ? "터지면 크고, 어중간해지기 쉬워요" : ga !== "x" && d.aud !== ga ? "역발상: 대부분 손해, 드물게 크게 터져요" : "무난한 선택";
    const pick = `<div class="wn-lab"><b>큰 장르</b><span>${esc(G.tip)}</span></div>
      <div class="wn-chips">${Object.entries(WN.GENRES).filter(([k]) => WN.genreOpen(S, k) || k === d.g).map(([k, v]) => `<button class="wn-chip ${k === d.g ? "on" : ""}" data-wng="${k}">${esc(v.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:3px">속도 ${"●".repeat(Math.max(1, Math.round(G.rate * 14)))} · 크기 ${"●".repeat(Math.max(1, Math.round(G.cap * 4)))} · 기본 독자층 ${ga === "m" ? "남성향" : ga === "f" ? "여성향" : "가리지 않음"}</div>
      <div class="wn-lab"><b>주인공</b><span>${esc(WN.PROS[d.pro].tip)}</span></div>
      <div class="wn-chips">${chips(WN.PROS, d.pro, "data-wnp")}</div>
      <div class="wn-lab"><b>노리는 독자</b><span>${esc(audWhy)}</span></div>
      <div class="wn-chips">${chips(WN.AUDS, d.aud, "data-wna")}</div>`;
    const line = `${esc(G.n)} · ${esc(WN.PROS[d.pro].n)} · ${esc(WN.AUDS[d.aud].n)}`;
    const top = `<div class="wn2-same">${same ? `<span class="small">✓ <b>지난 작품과 같은 장르로 이어 써요</b></span><div class="tiny muted">${line}</div>`
      : `<span class="small">지금 고른 것: <b>${line}</b></span>${gOpen ? `<button class="btn sm" data-wnsame="1" style="margin-left:6px">같은 장르로 이어 쓰기</button>` : ""}`}</div>
      <details class="wn2-box"><summary>다른 장르·주인공·독자로 바꾸기 ▾</summary>${pick}</details>`;
    const tips = [`<div class="wn-ed"><span class="tiny muted">편집자</span><br>"${esc(WN.editorHint(S, d))}"</div>`,
      h ? `<div class="wn-ed" data-wnund="plan"><span class="tiny muted">독자 반응 예고</span> ${UTAG}<br><b class="${h.lv === "bad" ? "bad" : h.lv === "good" ? "good" : ""}">${esc(h.text)}</b></div>` : "",
      rum.length ? `<div class="tiny muted" style="margin-top:6px">독자 게시판 소문 · 다 맞지는 않아요</div>${rum.map((x) => `<div class="wn-rum">${esc(x)}</div>`).join("")}` : "",
      `<div class="tiny muted" style="margin-top:6px">확정하면 기획 완성도가 나와요. 조합 궁합이 절반, 그다음이 운, 그리고 필력·경험·유행·컨디션. 어떤 조합이 터질지는 이번 인생에서 써 봐야 알아요.</div>`].join("");
    return `<div class="card"><div class="wn2-h"><b>다음 작품 기획</b><span class="tiny muted">${WN.LEN_ON ? "소재·길이·제목만 고르면 돼요" : "소재와 제목만 고르면 돼요"}</span></div>
      <div class="tiny muted">${W.carry ? `접은 작품 독자 ${n0(W.carry)}명이 따라와요.` : W.pen ? `필명 팬 ${n0(W.pen)}명 중 절반이 새 작품으로 따라와요.` : "필명 팬 0명. 1화부터 맨땅이에요."}</div>
      ${top}
      <div class="wn-lab"><b>세부 장르·소재</b><span>이번에 떠오른 ${hand.rand.length + hand.life.length}장</span></div>
      <div class="wn-chips">${hand.rand.map((k) => subChip(k, k === d.sub, "data-wns")).join("")}${hand.life.map((x) => subChip(x.k, x.k === d.sub, "data-wns")).join("")}</div>
      ${hand.life.length ? `<div class="tiny good" style="margin-top:3px">내 경험 카드: ${hand.life.map((x) => `#${esc(WN.SUBS[x.k].n)}(${esc(x.why)})`).join(" · ")} · 겪어 본 소재는 완성도가 올라요</div>` : ""}
      <div class="row" style="margin-top:6px">${actBtn(c, "wn_scout", undefined, "취재 · 카드 다시 뽑기")}${W.scouted ? '<span class="tiny good" style="margin-left:6px">취재해 둠 · 완성도 +</span>' : ""}</div>
      ${lenRow(c, d)}<div class="wn-lab"><b>제목</b><span>고쳐 써도 돼요</span></div>
      <div class="row" style="gap:6px"><input class="wn-title grow" data-wntitle maxlength="40" value="${esc(d.title)}"><button class="btn sm" data-wnti="${d.ti + 1}">다른 제목</button></div>
      ${fold(`편집자 한마디${h ? " · 독자 반응 예고" : ""}${rum.length ? " · 소문" : ""} · 완성도는 어떻게`, tips)}
      <div class="row" style="margin-top:6px"><button class="btn gold grow" data-act="wn_new" data-arg="plan"${lockWhy ? ` data-why="${esc(lockWhy)}" style="opacity:.5"` : ""}>기획 확정 ⚡1</button></div>
      ${lockWhy ? `<div class="small bad" style="margin-top:4px">${esc(lockWhy)}</div>` : ""}</div>`;
  };

  // ── 새 작품 기획(시작 보드의 "오늘 할 일", 커진 보드에서 연재가 없을 때) ──
  const planCard = () => {
    if (W.plan) { const p = W.plan, px = p.ser ? W.works[p.ser.i] : null; return `<div class="card"><h3>기획 완성도 <small>'${esc(p.title)}'</small></h3><div class="tiny muted">${esc(WN.comboTag(p))}</div>${px ? `<div class="tiny gold">시리즈 ${p.ser.p}부 · 1부 독자 ${n0(WN.s2Carry(px))}명이 따라와요 · 자기 복제 감점 없음</div>` : ""}<div style="text-align:center;margin-top:8px">${planResultHtml(c, p, false)}</div>${planBtns()}</div>`; }
    const d = WN.draftOf(S), lockWhy = c.E.canAct(S, "wn_new", "plan"), G = WN.GENRES[d.g], ga = G.aud;
    const chips = (obj, cur, attr) => Object.entries(obj).map(([k, v]) => `<button class="wn-chip ${k === cur ? "on" : ""}" ${attr}="${k}" title="${esc(v.tip || "")}">${esc(v.n)}</button>`).join("");
    const h = WN.readerHint(S, d), rum = WN.rumors(S);
    if (big && prev) return planNext(d, lockWhy, G, ga, chips, h, rum);
    return `<div class="card"><div class="wn2-h"><b>${big ? "다음 작품 기획" : "오늘 할 일 · 새 작품 기획"}</b><span class="tiny muted">${WN.LEN_ON ? "다섯 가지를 골라요" : "네 가지를 골라요"}</span></div>
      <div class="tiny muted">${W.carry ? `접은 작품 독자 ${n0(W.carry)}명이 따라와요.` : W.pen ? `필명 팬 ${n0(W.pen)}명 중 절반이 새 작품으로 따라와요.` : "필명 팬 0명. 1화부터 맨땅이에요."}</div>
      <div class="wn-lab"><b>큰 장르</b><span>${esc(G.tip)}</span></div>
      <div class="wn-chips">${Object.entries(WN.GENRES).filter(([k]) => WN.genreOpen(S, k) || k === d.g).map(([k, v]) => `<button class="wn-chip ${k === d.g ? "on" : ""}" data-wng="${k}">${esc(v.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:3px">속도 ${"●".repeat(Math.max(1, Math.round(G.rate * 14)))} · 크기 ${"●".repeat(Math.max(1, Math.round(G.cap * 4)))} · 기본 독자층 ${ga === "m" ? "남성향" : ga === "f" ? "여성향" : "가리지 않음"}</div>
      <div class="wn-lab"><b>세부 장르·소재</b><span>이번에 떠오른 ${hand.rand.length + hand.life.length}장</span></div>
      <div class="wn-chips">${hand.rand.map((k) => subChip(k, k === d.sub, "data-wns")).join("")}${hand.life.map((x) => subChip(x.k, x.k === d.sub, "data-wns")).join("")}</div>
      ${hand.life.length ? `<div class="tiny good" style="margin-top:3px">내 경험 카드: ${hand.life.map((x) => `#${esc(WN.SUBS[x.k].n)}(${esc(x.why)})`).join(" · ")} · 겪어 본 소재는 완성도가 올라요</div>` : ""}
      <div class="row" style="margin-top:6px">${actBtn(c, "wn_scout", undefined, "취재 · 카드 다시 뽑기")}${W.scouted ? '<span class="tiny good" style="margin-left:6px">취재해 둠 · 완성도 +</span>' : ""}</div>
      <div class="wn-lab"><b>주인공</b><span>${esc(WN.PROS[d.pro].tip)}</span></div>
      <div class="wn-chips">${chips(WN.PROS, d.pro, "data-wnp")}</div>
      <div class="wn-lab"><b>노리는 독자</b><span>${d.aud === "b" ? "터지면 크고, 어중간해지기 쉬워요" : ga !== "x" && d.aud !== ga ? "역발상: 대부분 손해, 드물게 크게 터져요" : "무난한 선택"}</span></div>
      <div class="wn-chips">${chips(WN.AUDS, d.aud, "data-wna")}</div>
      ${lenRow(c, d)}<div class="wn-lab"><b>제목</b><span>고쳐 써도 돼요</span></div>
      <div class="row" style="gap:6px"><input class="wn-title grow" data-wntitle maxlength="40" value="${esc(d.title)}"><button class="btn sm" data-wnti="${d.ti + 1}">다른 제목</button></div>
      <div class="wn-ed"><span class="tiny muted">편집자</span><br>"${esc(WN.editorHint(S, d))}"</div>
      ${h ? `<div class="wn-ed" data-wnund="plan"><span class="tiny muted">독자 반응 예고</span> ${UTAG}<br><b class="${h.lv === "bad" ? "bad" : h.lv === "good" ? "good" : ""}">${esc(h.text)}</b></div>` : ""}
      ${rum.length ? fold("독자 게시판 소문 · 다 맞지는 않아요", rum.map((x) => `<div class="wn-rum">${esc(x)}</div>`).join("")) : ""}
      <div class="row" style="margin-top:10px"><button class="btn gold grow" data-act="wn_new" data-arg="plan"${lockWhy ? ` data-why="${esc(lockWhy)}" style="opacity:.5"` : ""}>기획 확정 ⚡1</button></div>
      ${lockWhy ? `<div class="small bad" style="margin-top:4px">${esc(lockWhy)}</div>` : ""}
      ${fold("완성도는 어떻게 나와요", `<div class="tiny muted">확정하면 기획 완성도가 나와요. 조합 궁합이 절반, 그다음이 운, 그리고 필력·경험·유행·컨디션. 어떤 조합이 터질지는 이번 인생에서 써 봐야 알아요.</div>`)}</div>`;
  };

  // ── 다음 단계까지(늘 맨 아래) ──
  const X = WN.stageNext(S);
  const rules = fold("연재·유료 전환 규칙", `<div class="tiny muted">필명으로 쓰는 직장인 작가. 매달 연재 주기만큼 비축분이 빠져나가요. 모자라면 펑크, 독자가 빠져요. 50화 + 매니지먼트 계약이면 유료(한 화 100원, 플랫폼·회사 떼고 작가 몫 약 42원). ${WN.LEN_ON ? "기획할 때 고른 길이만큼 쓰면 완결(단편은 유료 계약 없이 이력만)" : "100화면 완결"}, 완결작은 인세가 조금씩 계속 들어와요.</div>`);
  const nextC = `<div class="card"${at("next")}><div class="wn2-h"><b>${X.name ? `${X.goal ? "다음 목표" : "다음 단계"}: ${esc(X.name)}` : "끝 단계예요"}</b>${nw("next")}${big ? "" : `<span class="tiny muted">지금 Lv${W.lv} ${esc(WN.LEVELS[W.lv].n)}</span>`}</div>
    ${X.name ? `${meter(X.pct, 100, "var(--gold)")}${X.items ? `<div class="wn2-items">${X.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.t ? esc(x.t) : `${x.now.toLocaleString()}/${x.need.toLocaleString()}`}</b></span>`).join("")}</div>` : `<div class="small" style="margin-top:4px">${esc(X.need)}</div>`}`
      : `<div class="small good" style="margin-top:4px">최고 단계 IP 작가. 작법 강의가 열렸어요.</div>`}
    ${!big && W.maxEp < 20 && ghostLeft <= 12 ? `<div class="small bad" style="margin-top:6px">20화의 유령까지 ${ghostLeft}개월 · 3년 안에 20화를 넘겨야 해요</div>` : ""}${rules}</div>`;

  const rpg = rpgOn(S), door = rpg && W.rpg.made >= WN.RP.need; // 12-14 장르 RPG(습작기 · 컨셉 노트)
  if (!big && rpg) return `<div data-a6und-off>${boardHead("webnovel", false, WN.prepNow(S) ? WN.prepTip(S) : undefined, true)}</div>${W.plan ? planCard() : door ? rpgPlanCard(c) + rpgCard(c, { fold: 1 }) : rpgCard(c)}${rpgWall(c)}${rpgGenre(c)}${rpgLate(c)}${rpgBook(c)}${nextC}`; // rpgWall·rpgGenre: 12-14 묶음 2(벽 앞일 때 · 첫 시험 연재 뒤)
  if (!big) return `<div data-a6und-off>${boardHead("webnovel", false, undefined, true)}</div>${planCard()}${nextC}`; // 시작 보드: 공통 '업의 이해도' 카드는 숨긴다(세차·바이브 1단계와 같게)

  // ── 커진 보드 ──
  // 1) 요약 한 줄: 지난달 수익 · 비축분 · 주의할 것 하나
  const need = w ? WN.needNow(S) : W.sched, lack = w ? Math.max(0, need - W.bank) : 0; // 12-16 단편 마지막 달은 남은 화수만
  const warn = w && need && lack ? { cls: "bad", t: `비축분이 ${lack}화 모자라요(이번 달 ${need}화 · 펑크 위험)` }
    : w && !need ? { cls: "bad", t: `휴재 중 · 독자가 매달 7%쯤 빠져요${W.resume ? (W.rwBack ? " · 고쳐 쓰는 중, 다음 달 다시 연재" : " · 비축 10화가 모이면 다시 연재") : " · 연재 주기에서 다시 시작"}` }
    : W.tired >= 70 ? { cls: "bad", t: `연재 피로 ${Math.round(W.tired)} · 원고 품질 −` }
    : w && w.adv > 0 ? { cls: "bad", t: `선인세 회수 중 ${won(Math.round(w.adv))} 남음 · 다 갚아야 연재 수익이 들어와요` }
    : w && w.ep < 20 && w.sc !== undefined ? { cls: "gold", t: `20화의 벽까지 ${20 - w.ep}화${w.ep < 5 ? " · 5화에 첫 반응" : ""}` }
    : W.maxEp < 20 && ghostLeft <= 12 ? { cls: "bad", t: `20화의 유령까지 ${ghostLeft}개월` }
    : w && W.lv < 2 && w.ep >= 20 ? { cls: "gold", t: `20화의 벽: 충성 독자 ${n0(Math.max(W.bestFans || 0, w.fans))}/50명` }
    : w && w.mgmt && !w.paid ? { cls: "gold", t: `50화에 유료 전환 · 지금 ${w.ep}화` }
    : w && !w.mgmt && W.lv >= 2 && w.ep >= 30 ? { cls: "gold", t: "매니지먼트 계약 전 · 공모전이나 투고로" }
    : !w ? { cls: "gold", t: "연재 중인 작품이 없어요 · 다음 작품을 기획해요" } : null;
  const sum = `<div class="card"${at("sum")}><div class="wn2-sum"><span>지난달 순이익 <b class="${last > 0 ? "good" : last < 0 ? "bad" : ""}">${won(last)}</b></span><span>비축 <b class="${lack ? "bad" : ""}">${W.bank}화</b></span>${rpg ? rpgFame(c) : ""}${nw("sum")}<span class="grow"></span><span class="tiny muted">Lv${W.lv} ${esc(WN.LEVELS[W.lv].n)}</span>${warn ? `<span class="wn2-warn ${warn.cls}">⚠ ${esc(warn.t)}</span>` : ""}</div></div>`;

  // 2) 연재 중 작품(핵심 숫자 한 줄 + 오늘 할 행동 · 나머지는 펼치기) 또는 다음 작품 기획
  let main;
  if (w) {
    const G = WN.GENRES[w.g] || WN.GENRES.hyun, L = W.last || {}, tr = WN.trendOf(S, w), isNew = w.sc !== undefined;
    const schedB = Object.entries(WN.SCHED).sort((a, b) => (+a[0] || 99) - (+b[0] || 99)).map(([k, v]) => `<button class="btn sm ${+k === W.sched ? "gold" : ""}" data-wnsched="${k}">${v.n}${+k ? ` ${k}화` : ""}</button>`).join("");
    const shapeTag = w.shape ? `<span class="tag ${/대박/.test(w.shape) ? "gold" : /쪽박/.test(w.shape) ? "red" : ""}">${esc(w.shape)}${w.s50 ? "" : "?"}</span>` : "";
    const sched = fold(`연재 주기 · ${esc(WN.SCHED[W.sched]?.n || "")}${need ? ` · 이번 달 ${need}화` : ""} · 피로 ${Math.round(W.tired)}`, `<div class="row wrap" style="gap:4px">${schedB}</div>
      <div class="row small" style="margin-top:8px"><span>연재 피로</span><span class="grow"></span><b class="${W.tired >= 70 ? "bad" : ""}">${Math.round(W.tired)}/100</b></div>${meter(W.tired, 100, W.tired >= 70 ? "var(--red)" : "var(--blue)")}
      <div class="tiny muted" style="margin-top:4px">주 5회는 노출 +22%지만 피로·멘탈이 크게 깎여요. 회사 다니면서 주 5회면 매달 스태미너 −3. 휴재하면 독자가 매달 7%쯤 빠지고 피로가 크게 풀려요.</div>`);
    const react = isNew ? fold(`독자 반응 · 기획 ${w.sc}점${tr.hot ? " · 유행 탐" : tr.cold ? " · 장르 식는 중" : ""}${w.rev ? " · 역주행" : ""}`, `<div class="row small"><span>기획 완성도 <b class="${scoreCls(w.sc)}">${w.sc}점</b> · ${esc(WN.scoreWord(w.sc))}</span><span class="grow"></span>${w.shape ? "" : `<span class="tag">${w.ep < 5 ? "5화에 첫 반응" : "20화에 윤곽"}</span>`}</div>
        <div class="tiny" style="margin-top:2px">${esc(WN.comboTag(w))} · 지난달 새 독자 <b class="${(L.newF || 0) < 0 ? "bad" : ""}">${(L.newF || 0) >= 0 ? "+" : ""}${n0(L.newF)}명</b></div>
        ${tr.hot ? `<div class="tiny good">#${esc(WN.SUBS[w.sub].n)} 유행을 타는 중 · 독자 유입 ×${WN.WN_CH.trend.hot}</div>` : ""}${tr.cold ? `<div class="tiny bad">${esc(G.n)} 장르가 식는 중 · 독자 유입 ×${WN.WN_CH.trend.cold}</div>` : ""}
        ${w.rev ? `<div class="tiny gold">역주행! 독자 상한 ×${w.rev}</div>` : w.steady && !WN.isShort(w) ? `<div class="tiny muted">꾸준히 쓰는 중 · ${w.rv40 ? (w.rv70 ? "완결 때" : "70화에") : "40화에"} 역주행 판정</div>` : ""}
        ${w.grow > 0 ? `<div class="tiny good">필력으로 만회 중 +${Math.round(w.grow * 100)}%</div>` : ""}${w.lazy ? `<div class="tiny bad">'연중 작가' 딱지: 첫 독자가 줄었어요</div>` : ""}
        ${(w.react || []).map((x) => `<div class="wn-cmt">${esc(x)}</div>`).join("")}
        <div class="wn-parts">${(w.parts || []).map((x) => `<span class="muted">${esc(x.n)}</span><span class="v ${x.v > 0 ? "good" : x.v < 0 ? "bad" : "muted"}">${sgn(x.v)}</span>`).join("")}</div>`)
      : fold("독자 반응", `<div class="tiny muted">예전 방식으로 시작한 작품이에요(평범 궁합). 다음 작품부터 조합 기획을 해요. 지난달 새 독자 ${(L.newF || 0) >= 0 ? "+" : ""}${n0(L.newF)}명</div>`);
    const rwWhy = WN.canRework(S), UF = WN.undFx(S), keepPct = Math.round(WN.reworkKeep(S) * 100);
    const rwCards = [...hand.rand, ...hand.life.map((x) => x.k)].filter((k) => k !== w.sub), rwHint = (v, t, cls) => { const L2 = rwCards.filter((k) => WN.reworkHint(S, k) === v); return L2.length ? `<span class="${cls}">${t} ${L2.map((k) => `#${esc(WN.SUBS[k].n)}`).join(" ")}</span>` : ""; };
    const rw = isNew && !w.rw && (!rwWhy || W.rwAsk) ? `<details class="wn2-box" ${W.rwAsk && !rwWhy ? "open" : ""}><summary>고쳐 쓰기 · 소재 한 장 교체 ▾</summary><div class="tiny muted">소재를 바꿔 궁합을 다시 봐요(운과 독자층 결과는 그대로). 독자 ${keepPct}% 유지, 비축분 절반, 한 달 휴재. 작품에 한 번만.${rwWhy ? ` <b class="bad">${esc(rwWhy)}</b>` : ""}</div>
      <div class="wn-chips">${rwCards.map((k) => subChip(k, false, "data-wnrw")).join("")}</div>
      ${UF.pro && rwCards.length ? `<div class="tiny" style="margin-top:5px;line-height:1.7" data-wnund="rw">${UTAG} 독자 유지 ${Math.round(WN.WN_CH.rework.keep * 100)} → ${keepPct}% · 바꾸면 궁합이 ${[rwHint(1, "나아질 듯", "good"), rwHint(0, "비슷할 듯", "muted"), rwHint(-1, "나빠질 듯", "bad")].filter(Boolean).join(" · ")}</div>` : ""}
      <div class="row" style="margin-top:6px">${actBtn(c, "wn_scout", undefined, "취재 · 카드 다시 뽑기")}</div></details>` : "";
    const manage = fold(`작품 관리 · ${w.paid ? "유료 연재" : "무료 연재"}${w.mgmt && !w.indie ? " · 매니지먼트" : ""}${W.ai ? " · AI 도구" : ""}`, `<div class="tiny">${isNew ? `<span class="tag">#${esc(WN.SUBS[w.sub]?.n || "")}</span><span class="tag">${esc(WN.PROS[w.pro]?.n || "")}</span><span class="tag">${esc(WN.AUDS[w.aud]?.n || "")}</span>` : ""}${w.mgmt && !w.indie ? '<span class="tag green">매니지먼트</span>' : ""}${WN.DEAL_N[w.deal] ? `<span class="tag gold">${WN.DEAL_N[w.deal]}</span>` : ""}${w.indie ? '<span class="tag">혼자 연재</span>' : ""}${w.cover ? '<span class="tag">표지</span>' : ""}${W.ai ? '<span class="tag blue">AI 도구</span>' : ""}</div>
      <div class="tiny muted" style="margin-top:4px">${w.paid ? "51화부터 유료" : w.mgmt ? "50화에 유료 전환" : WN.isShort(w) ? "단편은 유료 계약 없이 무료로 끝까지 올려요" : "매니지먼트 계약 전"}${w.adv > 0 ? ` · 선인세 회수 중 ${won(Math.round(w.adv))} 남음` : ""}${w.exT > 0 ? ` · 메인 배너 노출 ${w.exT}달 남음` : ""}</div>
      ${WN.DEAL_N[w.deal] || w.indie ? `<div class="tiny muted" style="margin-top:4px">독점: 선인세와 메인 배너(6달 노출 ×1.25, 그 뒤 ×1.08). 선인세만큼은 연재 수익에서 먼저 깎여요. 기다리면 무료: 독자 유입 ×1.3, 한 명당 결제 ×0.72. 비독점: 결제 ×1.18, 노출 ×0.9, 업로드 관리 피로 +4/달. 혼자 연재: 작가 몫 55%, 노출 ×0.88, 피로 +3/달, 편집자 없음.</div>` : ""}
      <div class="row wrap" style="margin-top:6px;gap:4px"><button class="btn sm" data-wnai="1">${W.ai ? "AI 도구 해지" : `AI 도구 월 ${won(Math.round(5 * (S.pi || 1)))}`}</button>${w.cover ? "" : `<button class="btn sm" data-wncover="1">표지 ${won(Math.round(15 * (S.pi || 1)))}</button>` /* 12-05 엔진과 같은 식(물가) */}${w.ep >= WN.finFrom(w) && w.goal > w.ep ? `<button class="btn sm" data-wnfin="1">조기 완결</button>` : ""}</div>
      <div class="row" style="margin-top:8px"><span class="grow tiny muted">접으면 독자의 20~35%가 다음 작품으로 따라와요${W.drops >= WN.WN_CH.drop.lazyFrom - 1 ? " · 또 접으면 '연중 작가' 딱지" : ""}.</span><button class="btn sm danger" data-wndrop="1">연재 중단</button></div>`);
    main = `<div class="card"${at("work")}><div class="row"><div class="grow" style="min-width:0"><div class="nm">'${esc(w.n)}'${nw("work")}</div>
        <div class="tiny"><span class="tag">${esc(G.n)}</span>${w.ser ? `<span class="tag gold">시리즈 ${w.ser.p}부</span>` : ""}${lenTagH(c, w)}${w.paid ? '<span class="tag gold">유료 연재</span>' : ""}${shapeTag}</div></div>
        <div style="text-align:right"><div class="gold" style="font-weight:900">${w.ep}/${w.goal}화</div></div></div>
      ${meter(w.ep, w.goal, "var(--gold)")}
      <div class="wn2-core"><span>독자 <b class="gold">${n0(w.fans)}명</b></span><span>연독률 <b class="${w.retain < 0.82 ? "bad" : "good"}">${pct(w.retain)}</b></span>${need ? "" : '<span class="bad">휴재 중</span>'}${s2Line(w)}</div>
      <div class="row wrap" style="margin-top:8px;gap:4px">${actBtn(c, "wn_write", undefined, `원고 쓰기 +${WN.writeEps(S)}화`, "gold")}${actBtn(c, "wn_plot", undefined, "플롯 다듬기")}${actBtn(c, "wn_reader", undefined, "독자 소통")}${working ? actBtn(c, "wn_lunch", undefined, "점심에 몰래") : ""}</div>
      ${react}${sched}${manage}${rw}</div>`;
  } else main = s2Card(c) + (rpg && !W.plan ? rpgPlanCard(c) + rpgCard(c, { fold: 1, open: !W.rpg.note.length }) : planCard());
  if (rpg) main += rpgWall(c) + (w ? rpgCard(c, { fold: 1 }) : "") + rpgGenre(c) + rpgLate(c) + rpgBook(c); // 연재 중에도 취재·컨셉 노트는 접힌 칸으로 · 12-14 묶음 2: 벽 카드(벽 앞일 때만, 펼친 채) · 장르 단계(접힌 칸) // 12-01 시리즈 다음 부(이을 작품이 있을 때만) 위에, 새 작품 기획은 그 아래

  // 3) 공모전·투고(Lv2부터, 또는 이미 냈거나 상을 받았으면) · 작법 강의(Lv5)
  const mx = Math.max(...WN.SEASON), onC = WN.CONTEST_M.includes(S.cal), nextCm = WN.CONTEST_M.find((m) => m > S.cal) || WN.CONTEST_M[0];
  const contest = W.lv >= 2 || W.contestSeason || (W.awards || []).length ? `<div class="card"${at("contest")}><div class="wn2-h"><b>공모전·투고</b>${nw("contest")}<span class="tiny muted">지금 ${S.cal}월 · ${onC ? '<b class="gold">시즌 중</b>' : `다음 ${nextCm}월`}</span></div>
    <div class="acts" style="padding:0">${actRow("wn_contest")}${W.lv >= 5 ? actRow("wn_lecture") : ""}</div>
    ${fold("공모전 5·6·10·11월 · 읽는 양 차트", `<div class="season" style="height:36px">${WN.SEASON.map((v, i) => `<i class="${i + 1 === S.cal ? "now" : ""} ${WN.CONTEST_M.includes(i + 1) ? "pk" : ""}" style="height:${Math.round(v / mx * 100)}%"></i>`).join("")}</div>
      <div class="season-l" style="font-size:12px">${WN.SEASON.map((_, i) => `<span>${i + 1}</span>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">막대 = 독자가 읽는 양(방학·연휴에 많이 읽어요). 진한 달 = 공모전 시즌. 참가하면 두 달 노출 ×1.5, 수상하면 상금 100~500만 + 매니지먼트 계약. 시즌이 아니면 매니지먼트에 투고(30화부터).</div>`)}</div>` : "";
  // 4) 소문: 연재 중에는 게시판 분위기가 막 바뀐 달에만(기획할 때는 기획 카드 안에)
  const rum = w && W.tr?.rum && W.tr.t0 >= S.t - 1 ? WN.rumors(S) : [];
  const rumor = rum.length ? `<div class="card"><div class="wn2-h"><b>독자 게시판 소문</b><span class="tiny muted">분위기가 바뀌었어요 · 다 맞지는 않아요</span></div>${rum.map((x) => `<div class="wn-rum">${esc(x)}</div>`).join("")}</div>` : "";
  // 5) 내 서재(쌓인 책이 있을 때) · 작가 노트(기획할 때, 또는 두 작품부터)
  const tails = W.works.reduce((a, x) => a + (x.tail || 0), 0), from = Math.max(0, W.works.length - 28);
  const shelf = W.works.length || W.ip ? `<div class="card"><h3>내 서재 <small>완결 ${W.done}질${W.shN ? ` · 단편 ${W.shN}편` : ""} · 유료 ${W.paidDone}질${(W.awards || []).length ? ` · 수상 ${W.awards.length}` : ""}</small></h3>
    <div class="wn-shelf">${W.works.slice(from).map((x, i) => `<button class="wn-book ${x.done ? "" : "drop"} ${x.rev ? "rev" : ""}" data-wnbook="${from + i}" style="background:${hue(x.n)};height:${Math.round(60 + Math.min(60, Math.sqrt(x.peak || 0) * 1.6))}px" title="${esc(x.n)}">${esc(x.n)}</button>`).join("")}</div>
    ${tails || W.ip ? `<div class="small" style="margin-top:6px">완결작 인세 월 <b>${won(Math.round(tails))}</b>${W.ip ? ` · 2차 판권 ${W.ip}건${W.ipPay.left ? `, 원작료 월 ${won(W.ipPay.amt)} × ${W.ipPay.left}개월` : ""}` : ""}</div>` : ""}
    ${fold("책등 보는 법", `<div class="tiny muted">책등을 누르면 성적이 나와요. 기울어진 책 = 접은 작품, 금테 = 역주행. 완결작 인세는 매달 4%씩 줄어요.</div>${(W.awards || []).length ? `<div class="tiny gold" style="margin-top:4px">${W.awards.slice(-4).map((a) => `${a.y} ${esc(a.n)}`).join(" · ")}</div>` : ""}`)}</div>` : "";
  const notes = (W.note || []).slice(-12).reverse();
  const note = notes.length && (!w || notes.length >= 2) ? `<div class="card"><details><summary style="cursor:pointer;list-style:none;min-height:40px;display:flex;align-items:center"><h3 style="display:inline;margin:0">작가 노트 <small>써 본 조합 ${W.note.length}개 · 자세히 ▾</small></h3></summary>
    <div class="tiny muted" style="margin:4px 0">이번 인생의 궁합표는 이번 인생에만 통해요. 궁합 점수가 높았던 짝을 기억해 두세요.</div>
    ${notes.map((x) => `<div class="small" style="padding:4px 0;border-bottom:1px solid var(--line)"><b class="${scoreCls(x.sc)}">${x.sc}점</b> ${esc(WN.GENRES[x.g]?.n || "")} × #${esc(WN.SUBS[x.sub]?.n || "")} × ${esc(WN.PROS[x.pro]?.n || "")}${x.rw ? ' <span class="tag">고쳐 씀</span>' : ""}
      <div class="tiny muted">장르 궁합 <b class="${x.gf >= 20 ? "good" : x.gf <= 2 ? "bad" : ""}">${sgn(x.gf)}</b> · 주인공 궁합 <b class="${x.pf >= 12 ? "good" : x.pf <= 1 ? "bad" : ""}">${sgn(x.pf)}</b> · ${esc(WN.AUDS[x.aud]?.n || "")} <b class="${x.av >= 10 ? "good" : x.av < 0 ? "bad" : ""}">${sgn(x.av)}</b> · '${esc(x.n)}'</div></div>`).join("")}</details></div>` : "";
  // 6) 작가의 길(접힘)
  const ends = `<div class="card"${at("ends")}><details><summary style="cursor:pointer;list-style:none;min-height:40px;display:flex;align-items:center"><h3 style="display:inline;margin:0">작가의 길${nw("ends")} <small>엔딩 3개 · 자세히 ▾</small></h3></summary><div style="margin-top:6px">
    <div class="small"><b class="${W.ip ? "good" : "gold"}">원작자</b> · 2차 판권(웹툰화) 계약 1건 <span class="tiny muted">${W.ip ? "달성" : W.lv >= 4 ? "완결작이 커지면 제안이 와요" : "Lv4 완결 작가부터 제안"}</span></div>
    <div class="small" style="margin-top:4px"><b class="${W.done >= 3 && working ? "good" : "gold"}">성실한 완결 작가</b> · 완결 3질 + 회사 유지 <span class="tiny muted">${Math.min(3, W.done)}/3질${working ? "" : " · 회사를 나왔어요"}</span></div>
    <div class="small" style="margin-top:4px"><b class="${W.maxEp >= 20 ? "muted" : "bad"}">20화의 유령</b> · 3년 동안 20화를 못 넘김 <span class="tiny muted">${W.maxEp >= 20 ? "벗어났어요" : `${ghostLeft}개월 남음 · 지금 최대 ${W.maxEp}화`}</span></div>
    <div class="tiny muted" style="margin-top:6px">연재를 시작한 작가 열에 예닐곱은 10화도 못 채워요. 연 3천만 원 넘게 버는 작가는 5%가 안 돼요.</div></div></details></div>`;
  const undC = undBoardCard(S, "webnovel");
  // 11-30 QA: 다음 작품을 기획할 때(연재 없음)는 서재·작가 노트를 아래쪽 접힌 칸 하나로 묶는다
  const lib = !w && (shelf || note) ? `<div class="card"><details class="wn2-box"><summary><b>내 서재${note ? " · 작가 노트" : ""}</b> · 완결 ${W.done}질${note ? ` · 써 본 조합 ${W.note.length}개` : ""} ▾</summary>${shelf.replace('<div class="card">', "<div>")}${note.replace('<div class="card">', '<div style="margin-top:6px">')}</details></div>` : shelf + note;
  const dex = rpg ? `<div class="card">${rpgDex(c)}</div>` : ""; // 12-14 조합 도감 n/40
  return `${boardHead("webnovel", false, undefined, true)}${sum}${main}${contest}${undC}${rumor}${!w ? "" : lib + dex}${ends}${!w ? lib + dex : ""}${nextC}`;
}

// ───────── 12-14 장르 RPG 묶음 1(WN.WN_RPG_ON · 주소 -wnrpg): 습작기 보드 · 취재 장소 창 · 조각 주머니 · 컨셉 노트 · 시험 연재 · 첫 화 문 · 조합 도감 ─────────
// 숫자는 엔진(WN.RP) 그대로. 새 CSS 는 wn3- 접두사. 예고 문구('열림'·'○년 뒤')는 쓰지 않는다.
const WN3_CSS = `
.wn3-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.wn3-cn{border:1px solid var(--line);border-radius:10px;padding:7px 9px;margin-top:6px}
.wn3-cn.sel{border-color:var(--gold);background:rgba(245,192,78,.08)}
.wn3-cn .t{font-weight:800;font-size:13.5px;word-break:keep-all;min-width:0;flex:1}
.wn3-st{color:var(--gold);font-size:12.5px;letter-spacing:1px;white-space:nowrap}
.wn3-pl{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}
.wn3-pl button{text-align:left;background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:8px 9px;color:var(--fg);font-family:inherit;min-height:56px}
.wn3-pl button b{display:block;font-size:13px;word-break:keep-all}
.wn3-pl button span{display:block;font-size:12px;color:var(--muted);margin-top:2px;word-break:keep-all}
.wn3-pl button[disabled]{opacity:.45}
.wn3-dex{display:grid;grid-template-columns:1fr 1fr;gap:3px 8px;font-size:12px;margin-top:6px}
.wn3-dex span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wn3-gls{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.wn3-gl{position:relative;display:flex;align-items:center;gap:6px;background:var(--panel2);border:1px solid var(--line);border-radius:9px;padding:7px 9px 9px;color:var(--fg);font-family:inherit;font-size:13px;text-align:left;min-height:40px;overflow:hidden}
.wn3-gl.on{border-color:var(--gold)}
.wn3-gl .n{font-weight:800;flex:1;min-width:0;word-break:keep-all}
.wn3-gl .l{font-size:12px;color:var(--gold2);white-space:nowrap}
.wn3-gl i{position:absolute;left:0;bottom:0;height:3px;background:var(--gold)}
.wn3-slots{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:8px}
.wn3-slot{border:1px dashed var(--line);border-radius:9px;padding:6px 7px;font-size:12px;min-height:54px;word-break:keep-all}
.wn3-slot b{display:block;font-size:12.5px}
.wn3-slot span{color:var(--muted)}
.wn3-slot.ok{border-style:solid;border-color:var(--green);background:rgba(80,200,120,.08)}
.wn3-nd{display:flex;gap:6px;font-size:12px;line-height:1.45;margin-top:4px;align-items:flex-start}
.wn3-nd>b{min-width:1.2em}
.wn3-nd>span{flex:1;min-width:0;word-break:keep-all}
.wn3-nd.off{color:var(--muted)}
.wn3-nd button{font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid var(--gold);background:var(--gold);color:#1a1408;white-space:nowrap;font-family:inherit;font-weight:800}
`;
function css3() { if (typeof document === "undefined" || document.getElementById("wn3-css")) return; const el = document.createElement("style"); el.id = "wn3-css"; el.textContent = WN3_CSS; document.head.appendChild(el); }
const rpgOn = (S) => WN.rpgOn(S);
const TRN = ["시험 전", "미지근", "싹"];
// 발견한 명조합만 이름이 보인다(모르는 조합은 아무 표시 없음)
function knownCombo(S, g, sub, pro) { const m = WN.comboMatch(g, sub, pro), R = S.webnovel.rpg; return m && m.n === 3 && WN.comboKnown(R, S.ng, m.c.id) ? m.c : null; } // 12-16 지난 인생에서 찾은 조합도 이름이 보인다
// 12-16 귀띔과 겹치는 컨셉이면 한 줄(귀띔으로 보인 칸까지만 말한다)
function hintTag(S, x) { const f = WN.hintFit(S.webnovel.rpg, S.ng, x.g, x.sub, x.pro); return f >= 3 ? ` · <b class="gold">귀띔 받은 조합 그대로예요</b>` : f === 2 ? ` · <span class="gold">귀띔과 장르·소재가 같아요</span>` : ""; }
function conLine(c, x) { const { esc, S } = c, R = S.webnovel?.rpg, lv = R && lvSeen(S) ? WN.gLv(R, x.g) : 0, fw = WN.fitWord(S, x.g, x.sub); return `${esc(WN.GENRES[x.g]?.n || "")}${lv ? `<small> Lv${lv}</small>` : ""} × #${esc(WN.SUBS[x.sub]?.n || "")} × ${esc(WN.PROS[x.pro]?.n || "")}${fw ? ` · <b class="${/찰떡|잘 맞음/.test(fw) ? "good" : /상극|어색/.test(fw) ? "bad" : "muted"}">${esc(fw)}</b>` : ""}`; } // 12-14 묶음 2: 장르 Lv(첫 시험 연재 뒤) · Lv4 찰떡·상극 / Lv8 장르×소재 궁합
const lvSeen = (S) => { const W = S.webnovel, R = W?.rpg; return !!R && (R.tries > 0 || !!W.work || !!(W.works || []).length); }; // 12-14 묶음 2: 장르 Lv 은 첫 시험 연재(또는 첫 작품) 뒤부터 보인다
// 12-16 묶음 3: 지금 뜬 장르 한 줄(뜬 뒤에만 보인다. 숫자·남은 달은 보여 주지 않는다)
function boomLine(c) { const R = c.S.webnovel.rpg, b = R?.bm; if (!b || !WN.GENRES[b.g]) return ""; return `<div class="tiny" style="margin-top:4px">요즘 뜨는 장르: <b class="gold">${c.esc(WN.GENRES[b.g].n)}</b> · ${c.esc(WN.boomWord(c.S.t - b.t0))}</div>`; }
// 취재 · 조각 주머니 · 컨셉 노트(습작기에는 맨 위 '오늘 할 일', 그 뒤에는 접힌 칸)
function rpgCard(c, o = {}) {
  css3();
  const { S, esc } = c, R = S.webnovel.rpg, P = WN.RP, door = R.made >= P.need, left = WN.scoutLeft(S), sel = R.sel || {};
  const scoutWhy = c.E.canAct(S, "wn_scout");
  const gs = Object.entries(R.bag.g).filter(([, n]) => n > 0), ss = Object.entries(R.bag.s).filter(([k, n]) => n > 0 && WN.SUBS[k]);
  const pg = gs.some(([k]) => k === sel.g) ? sel.g : gs[0]?.[0], ps = ss.some(([k]) => k === sel.sub) ? sel.sub : ss[0]?.[0], pp = WN.PROS[sel.pro] ? sel.pro : "grow";
  const chip = (attr, k, on, label, cls = "") => `<button class="wn-chip ${on ? "on" : ""} ${cls}" ${attr}="${esc(k)}">${label}</button>`;
  const bag = gs.length || ss.length ? `<div class="wn-lab"><b>조각 주머니</b><span>장르 ${gs.reduce((a, [, n]) => a + n, 0)} · 소재 ${ss.reduce((a, [, n]) => a + n, 0)}</span></div>
    <div class="wn-chips">${gs.map(([k, n]) => chip("data-wnpg", k, k === pg, `${esc(WN.GENRES[k].n)}${lvSeen(S) ? `<small>Lv${WN.gLv(R, k)}</small>` : ""}${n > 1 ? `<small>×${n}</small>` : ""}`)).join("")}</div>
    <div class="wn-chips">${ss.map(([k, n]) => chip("data-wnps", k, k === ps, `#${esc(WN.SUBS[k].n)}${R.rare[k] ? "★" : ""}${R.life[k] ? "<small>내 경험</small>" : ""}${n > 1 ? `<small>×${n}</small>` : ""}`, R.life[k] ? "life" : "")).join("")}</div>
    ${gs.length && ss.length ? `<div class="wn-lab"><b>주인공</b><span>${esc(WN.PROS[pp].tip)}</span></div><div class="wn-chips">${Object.entries(WN.PROS).map(([k, v]) => chip("data-wnpp", k, k === pp, esc(v.n))).join("")}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm gold grow" data-wnmk="1"${R.note.length >= WN.noteMax(S) ? ' style="opacity:.5"' : ""}>컨셉 만들기 · ${esc(WN.GENRES[pg].n)} × #${esc(WN.SUBS[ps].n)} × ${esc(WN.PROS[pp].n)}</button></div>` : `<div class="tiny muted" style="margin-top:4px">${gs.length ? "소재 조각이 하나 더 있어야 컨셉이 돼요." : "장르 조각이 하나 더 있어야 컨셉이 돼요."}</div>`}`
    : `<div class="tiny muted" style="margin-top:6px">주머니가 비었어요. 취재를 다녀오면 장르 조각과 소재 조각이 생겨요.</div>`;
  const note = R.note.length ? R.note.map((x) => { const kc = knownCombo(S, x.g, x.sub, x.pro), why = c.E.canAct(S, "wn_try", x.id);
    return `<div class="wn3-cn"><div class="wn3-row"><span class="t">'${esc(WN.conTitle(x))}'</span><span class="wn3-st">${WN.STAR(x.star)}</span></div>
      <div class="tiny muted">${conLine(c, x)}${kc ? ` · <b class="gold">★ 명조합 '${esc(kc.n)}'</b>` : ""}</div>
      <div class="wn3-row" style="margin-top:5px"><span class="tag ${x.tr === 2 ? "gold" : x.tr === 1 ? "" : "blue"}">${TRN[x.tr || 0]}</span><span class="grow"></span>
        ${x.tr ? "" : `<button class="btn sm" data-act="wn_try" data-arg="${x.id}"${why ? ` data-why="${esc(why)}" style="opacity:.5"` : ""}>시험 연재 ⚡1</button>`}<button class="btn sm" data-wncdel="${x.id}">지우기</button></div></div>`; }).join("")
    : `<div class="tiny muted" style="margin-top:6px">노트가 비었어요. 조각 두 개(장르 하나 + 소재 하나)에 주인공을 붙이면 컨셉 하나예요.</div>`;
  const firstWhy = !door ? c.E.canAct(S, "wn_new", "plan") : null;
  const body = `<div class="tiny muted">${door ? "새 작품은 컨셉 노트에서 골라요. 조각은 취재로 모아요." : "동네를 돌며 소재를 모으는 시기예요. 조회수도 돈도 아직 없어요."}</div>${boomLine(c)}
    <div class="wn3-row" style="margin-top:8px"><button class="btn sm gold" data-wnscout="1"${scoutWhy ? ` data-why="${esc(scoutWhy)}" style="opacity:.5"` : ""}>취재 가기 ⚡1</button><span class="tiny muted">이번 달 ${Math.max(0, left)}/${P.scout.perMonth}번 남음</span></div>
    ${bag}
    <div class="wn-lab"><b>컨셉 노트</b><span>${R.note.length}/${WN.noteMax(S)}칸${R.lost ? ` · 날린 컨셉 ${R.lost}` : ""}</span></div>
    ${note}
    <div class="tiny muted" style="margin-top:6px">시험 연재는 5화만 올려 반응을 봐요. 무반응이면 그 컨셉은 날아가요. 싹이 보이면 별이 하나 늘어요.</div>
    ${door ? "" : `<div class="row" style="margin-top:10px"><button class="btn grow" data-wnlocked="1" style="opacity:.5">🔒 첫 화 기획</button></div><div class="small bad" style="margin-top:4px">${esc(firstWhy || "")}</div>`}`;
  const head = door ? `컨셉 노트 ${R.note.length}/${WN.noteMax(S)} · 취재` : `오늘 할 일 · 습작기`;
  if (o.fold) return `<div class="card">${fold(`<b>${head}</b>${left > 0 ? ` · 취재 ${left}번 남음` : ""}`, body, o.open)}</div>`;
  return `<div class="card"><div class="wn2-h"><b>${head}</b><span class="tiny muted">만든 컨셉 ${Math.min(R.made, P.need)}/${P.need}</span></div>${c.meter(Math.min(R.made, P.need), P.need, "var(--gold)")}${body}</div>`;
}
// 컨셉 노트에서 고르는 기획(첫 화 문을 지난 뒤). 노리는 독자·제목은 지금처럼 고른다
function rpgPlanCard(c) {
  css3();
  const { S, esc } = c, R = S.webnovel.rpg, d = WN.draftOf(S);
  if (d.none) return `<div class="card"><div class="wn2-h"><b>새 작품 기획</b></div><div class="small bad">컨셉 노트가 비었어요. 취재로 조각을 모아 컨셉을 만들어요.</div></div>`;
  const lockWhy = c.E.canAct(S, "wn_new", "plan"), G = WN.GENRES[d.g], ga = G.aud, kc = knownCombo(S, d.g, d.sub, d.pro);
  const audWhy = d.aud === "b" ? "터지면 크고, 어중간해지기 쉬워요" : ga !== "x" && d.aud !== ga ? "역발상: 대부분 손해, 드물게 크게 터져요" : "무난한 선택";
  return `<div class="card"><div class="wn2-h"><b>새 작품 기획</b><span class="tiny muted">컨셉 하나 · 노리는 독자${WN.LEN_ON ? " · 길이" : ""} · 제목</span></div>
    <div class="tiny muted">${S.webnovel.carry ? `접은 작품 독자 ${n0(S.webnovel.carry)}명이 따라와요.` : S.webnovel.pen ? `필명 팬 ${n0(S.webnovel.pen)}명 중 절반이 새 작품으로 따라와요.` : "필명 팬 0명. 1화부터 맨땅이에요."}</div>${boomLine(c)}
    <div class="wn-lab"><b>컨셉</b><span>노트 ${R.note.length}칸</span></div>
    <div class="wn-chips">${R.note.map((x) => `<button class="wn-chip ${x.id === d.cid ? "on" : ""}" data-wncid="${x.id}">'${esc(WN.conTitle(x))}' <small>${WN.STAR(x.star)}${x.tr === 2 ? " 싹" : ""}</small></button>`).join("")}</div>
    <div class="tiny" style="margin-top:4px">${conLine(c, d)} · ${WN.STAR(d.star)}${kc ? ` · <b class="gold">★ 명조합 '${esc(kc.n)}'</b>` : hintTag(S, d)}</div>${(() => { const im = WN.imageOf(S); return im ? `<div class="tiny" style="margin-top:3px">필명 이미지: <b>${esc(WN.GENRES[im.g].n)} 작가</b>${im.lv === 1 ? " · 굳는 중" : ""}</div>` : ""; })() /* 12-14 묶음 2: 숫자 없이 한 줄 */}
    <div class="wn-lab"><b>노리는 독자</b><span>${esc(audWhy)}</span></div>
    <div class="wn-chips">${Object.entries(WN.AUDS).map(([k, v]) => `<button class="wn-chip ${k === d.aud ? "on" : ""}" data-wna="${k}">${esc(v.n)}</button>`).join("")}</div>${mixChips(c, d)}
    ${lenRow(c, d)}<div class="wn-lab"><b>제목</b><span>고쳐 써도 돼요</span></div>
    <div class="row" style="gap:6px"><input class="wn-title grow" data-wntitle maxlength="40" value="${esc(d.title)}"><button class="btn sm" data-wnti="${d.ti + 1}">다른 제목</button></div>
    <div class="wn-ed"><span class="tiny muted">편집자</span><br>"${esc(WN.editorHint(S, d))}"</div>${(() => { const h = WN.readerHint(S, d); return h ? `<div class="wn-ed" data-wnund="plan"><span class="tiny muted">독자 반응 예고</span> ${UTAG}<br><b class="${h.lv === "bad" ? "bad" : h.lv === "good" ? "good" : ""}">${esc(h.text)}</b></div>` : ""; })() /* 12-16 업의 이해도 숙련의 예고를 RPG 기획 카드에도(끈 카드와 같은 줄) */}
    <div class="row" style="margin-top:10px"><button class="btn gold grow" data-act="wn_new" data-arg="plan"${lockWhy ? ` data-why="${esc(lockWhy)}" style="opacity:.5"` : ""}>기획 확정 ⚡1</button></div>
    ${lockWhy ? `<div class="small bad" style="margin-top:4px">${esc(lockWhy)}</div>` : ""}</div>`;
}
// 12-16 묶음 F: 기획 카드의 '장르 섞기' 칩(조건이 된 뒤에만 그린다). 내가 연 장르는 붙인 이름으로 보인다
function mixChips(c, d) {
  const { S, esc } = c, R = S.webnovel.rpg, ML = WN.mixList(S, d.g); if (!ML.length) return "";
  return `<div class="wn-lab"><b>장르 섞기</b><span>운의 폭이 커져요. 빗나가면 필명 이미지가 흔들려요</span></div>
    <div class="wn-chips"><button class="wn-chip ${d.mx ? "" : "on"}" data-wnmx="">섞지 않음</button>${ML.map((k) => { const f = WN.nfOf(S, d.g, k); return `<button class="wn-chip ${d.mx === k ? "on" : ""}" data-wnmx="${k}">${f ? `${esc(f.n)}` : `+ ${esc(WN.GENRES[k].n)}`}<small>Lv${WN.gLv(R, k)}</small></button>`; }).join("")}</div>`;
}
// 12-16 묶음 G: 작가 수첩(스킬 트리 세 갈래 · 칭호). 포인트를 받았거나 칭호가 생긴 뒤에만 그린다. 찍을 수 있는 칸만 버튼
function rpgBook(c) {
  css3();
  const { S, esc } = c, V = WN.treeView(S), TL = WN.titleList(S); if (!V || (!V.pts && !TL.length)) return "";
  const X = V.st, open = new Set(V.open), on = WN.titleOn(S);
  const nd = (x) => { const got = X.got[x.id] === 1; return `<div class="wn3-nd${got ? "" : " off"}"><b>${got ? "✓" : "·"}</b><span><b>${esc(x.n)}</b> · ${esc(x.d)}</span>${open.has(x.id) ? `<button data-wntree="${x.id}">찍기</button>` : ""}</div>`; };
  const tree = V.pts ? `<div class="tiny muted">작가 단계가 오르고, 장르의 고비를 넘고, 완결이 쌓일 때마다 포인트가 생겨요. 갈래마다 앞 칸부터 찍어요(한 칸 ${V.def.cost.grp}점).</div>
    ${Object.values(V.def.groups).map((g) => `<div class="wn-lab"><b>${esc(g.n)}</b><span>${g.nodes.filter((x) => X.got[x.id] === 1).length}/${g.nodes.length}</span></div>${g.nodes.map(nd).join("")}`).join("")}` : "";
  const ttl = TL.length ? `<div class="wn-lab"><b>칭호</b><span>${TL.length}개 · 눌러서 내걸어요</span></div><div class="wn-chips">${TL.map((x) => `<button class="wn-chip ${on && on.id === x.id ? "on" : ""}" data-wnttl="${esc(x.id)}">${esc(x.n)}</button>`).join("")}</div>${on ? `<div class="tiny muted" style="margin-top:4px">'${esc(on.n)}' · ${esc(on.d)}</div>` : ""}` : "";
  return `<div class="card">${fold(`<b>작가 수첩</b>${V.pts ? ` · 포인트 ${V.free}/${V.pts}` : ""}${on ? ` · ${esc(on.n)}` : ""}`, tree + ttl, V.free > 0 && V.open.length > 0)}</div>`;
}
// 섞기 카드(접힌 칸): 섞은 작품 수 · 연재 중인 섞은 작품 · 내가 연 장르(이름 고치기)
function rpgLate(c) {
  const { S, esc } = c, W = S.webnovel, R = W.rpg, L = R.lt; if (!L || !L.seen) return "";
  const w = W.work && W.work.mx ? W.work : null, N = (g) => esc(WN.GENRES[g]?.n || "");
  const body = `<div class="tiny muted">섞은 작품을 쓰면 섞은 쪽 장르도 같이 자라요. 완결하면 그 장르 완결로도 쳐요.</div>
    <div class="tiny" style="line-height:1.7;margin-top:4px">섞은 작품 ${L.n}편${L.hit ? ` · 터진 작품 ${L.hit}` : ""}${L.flop ? ` · 쪽박 ${L.flop}` : ""}${w ? `<br>연재 중: '${esc(w.n)}' · <b>${esc(WN.mixName(S, w))}</b>` : ""}</div>
    ${L.nf.length ? `<div class="wn-lab"><b>내가 연 장르</b><span>이름은 고쳐도 돼요</span></div>${L.nf.map((f, i) => `<div class="tiny muted" style="margin-top:6px">${N(f.a)} × ${N(f.b)} · '${esc(f.w || "")}'에서 시작 · 이 장르 새 작품은 첫 독자 +${Math.round(WN.WN_LATE.born.fans * 100)}% · 결제 +${Math.round(WN.WN_LATE.born.pay * 100)}%</div>
      <div class="row" style="gap:6px;margin-top:3px"><input class="wn-title grow" data-wnnfin="${i}" maxlength="${WN.WN_LATE.born.nmax}" value="${esc(f.n)}"><button class="btn sm" data-wnnf="${i}">이름 고치기</button></div>`).join("")}` : ""}`;
  return `<div class="card">${fold(`<b>장르 섞기</b> · 섞은 작품 ${L.n}${L.nf.length ? ` · 내가 연 장르 ${L.nf.length}` : ""}`, body)}</div>`;
}
// 조합 도감 n/40(서재 아래). 빈 칸은 ???
function rpgDex(c) {
  const { S, esc } = c, R = S.webnovel.rpg, L = WN.WN_COMBOS, now = (x) => R.combos[x.id] !== undefined, old = (x) => !now(x) && WN.comboKnown(R, S.ng, x.id), got = L.filter(now).length, past = L.filter(old);
  const rc = (x, n) => `${esc(WN.GENRES[x.g].n)} × #${esc(WN.SUBS[x.sub].n)} × ${n >= 2 ? esc(WN.PROS[x.pro].n) : "?"}`; // 12-16 조합 한 줄(귀띔은 보인 칸까지만)
  const hints = L.filter((x) => R.cbH?.[x.id] && !WN.comboKnown(R, S.ng, x.id));
  return fold(`조합 도감 ${got}/${L.length}${past.length ? ` · 지난 인생 ${past.length}` : ""}`, `<div class="tiny muted">명조합으로 20화를 넘기면 여기에 적혀요.</div>
    ${hints.length ? `<div class="tiny" style="line-height:1.7;margin-top:4px"><b>귀띔</b><br>${hints.map((x) => `· ${rc(x, R.cbH[x.id])}`).join("<br>")}</div>` : ""}
    ${past.length ? `<div class="tiny" style="line-height:1.7;margin-top:4px"><b>지난 인생의 메모</b><br>${past.map((x) => `· ☆ ${esc(x.n)} <span class="muted">${rc(x, 2)}</span>`).join("<br>")}</div>` : ""}
    <div class="wn3-dex">${L.map((x) => now(x) ? `<span class="gold" title="${esc(conLine(c, x))}">★ ${esc(x.n)}</span>` : old(x) ? `<span title="${esc(conLine(c, x))}">☆ ${esc(x.n)}</span>` : `<span class="muted">???</span>`).join("")}</div>
    ${got ? `<div class="tiny muted" style="line-height:1.7;margin-top:4px">${L.filter(now).map((x) => `★ ${esc(x.n)} · ${rc(x, 2)}`).join("<br>")}</div>` : ""}`);
}
// 인지도 한 줄(무명 구간에만). 숫자 문턱은 보여 주지 않는다
function rpgFame(c) { const R = c.S.webnovel.rpg, f = Math.round(R.fame); return f >= 100 ? "" : `<span>인지도 <b class="${f >= 40 ? "good" : "gold"}">${f}</b> <span class="tiny muted">${c.esc(WN.FAME_N(f))}</span></span>`; }
// 취재 장소 고르기 창
function scoutWin(c) {
  const { S, esc } = c, R = S.webnovel.rpg, why = c.E.canAct(S, "wn_scout");
  if (why) return c.toast([], why);
  c.openWin(`<h2>어디로 취재 갈까요? <button class="x" data-close>✕</button></h2><div class="tiny muted">장소마다 잘 나오는 장르와 소재가 달라요. 이번 달 ${WN.scoutLeft(S)}번 남음 · ⚡1</div>
    <div class="wn3-pl">${WN.WN_PLACES.map((p) => { const open = WN.placeOpen(S, p), v = R.spot[p.id] || 0; return `<button data-wnpl="${p.id}"${open ? "" : " disabled"}><b>${esc(p.n)}</b><span>${p.g.map((g) => esc(WN.GENRES[g].n)).join(" · ")}</span><span>${open ? (v ? `다녀온 ${v}번${v >= 2 ? " · 단골" : ""}` : "처음") : "아직 못 가요"}</span></button>`; }).join("")}</div>`,
    (w) => w.querySelectorAll("[data-wnpl]").forEach((el) => { el.onclick = () => { if (el.disabled) return; c.closeWin(); c.doAct("wn_scout", el.dataset.wnpl); }; }));
}
function rpgBind(c) {
  if (!rpgOn(c.S)) return;
  const done = (msg) => { c.save(); c.render(); if (msg) c.toast([], msg); };
  c.q("[data-wnscout]", () => scoutWin(c));
  c.q("[data-wnpg]", (el) => { WN.setPick(c.S, { g: el.dataset.wnpg }); done(); });
  c.q("[data-wnps]", (el) => { WN.setPick(c.S, { sub: el.dataset.wnps }); done(); });
  c.q("[data-wnpp]", (el) => { WN.setPick(c.S, { pro: el.dataset.wnpp }); done(); });
  c.q("[data-wnmk]", () => { const R = c.S.webnovel.rpg, gs = Object.keys(R.bag.g).filter((k) => R.bag.g[k] > 0), ss = Object.keys(R.bag.s).filter((k) => R.bag.s[k] > 0 && WN.SUBS[k]), sel = R.sel || {};
    const r = WN.makeConcept(c.S, gs.includes(sel.g) ? sel.g : gs[0], ss.includes(sel.sub) ? sel.sub : ss[0], WN.PROS[sel.pro] ? sel.pro : "grow"); done(r.msg); });
  c.q("[data-wncdel]", (el) => { const x = c.S.webnovel.rpg.note.find((y) => y.id === +el.dataset.wncdel); if (!x) return;
    c.openWin(`<h2>컨셉을 지울까요? <button class="x" data-close>✕</button></h2><div class="small">'${c.esc(WN.conTitle(x))}'(${conLine(c, x)})를 노트에서 지워요. 조각은 돌아오지 않아요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만둔다</button><button class="btn danger grow" data-wnyes>지운다</button></div>`, (w) => { w.querySelector("[data-wnyes]").onclick = () => { const r = WN.dropConcept(c.S, x.id); c.closeWin(); done(r.msg); }; }); });
  c.q("[data-wncid]", (el) => { WN.setDraft(c.S, { cid: +el.dataset.wncid, aud: "", mx: null }); done(); });
  c.q("[data-wntree]", (el) => { const r = WN.treeTake(c.S, el.dataset.wntree); if (r.ok) done(r.msg); else c.toast([], r.msg); }); // 12-16 묶음 G: 작가 수첩 칸 찍기
  c.q("[data-wnttl]", (el) => { const r = WN.setTitle(c.S, el.dataset.wnttl); if (r.ok) done(r.msg); else c.toast([], r.msg); });
  c.q("[data-wnmx]", (el) => { WN.setDraft(c.S, { mx: el.dataset.wnmx || null }); done(); }); // 12-16 묶음 F: 장르 섞기
  c.q("[data-wnnf]", (el) => { const i = +el.dataset.wnnf, inp = document.querySelector(`[data-wnnfin="${i}"]`), r = WN.lateRename(c.S, i, inp ? inp.value : ""); if (r.ok) done(r.msg); else c.toast([], r.msg); });
  c.q("[data-wnlocked]", () => c.toast([], c.E.canAct(c.S, "wn_new", "plan") || ""));
  c.q("[data-wngg]", (el) => { WN.setPick(c.S, { gg: el.dataset.wngg }); done(); }); // 12-14 묶음 2: 장르 단계 카드에서 장르 고르기
  c.q("[data-wnvid]", (el) => { const r = WN.watchVideo(c.S, el.dataset.wnvid); if (r.ok) done(r.msg); else c.toast([], r.msg); }); // 영상 보기(행동력 없음)
}
// ───────── 12-14 묶음 2: 장르 단계 카드(접힘) · 벽 카드(벽 앞일 때만) ─────────
// 숫자는 엔진(WN.WN_G) 그대로. 단계 효과는 이미 생긴 것만 보여 준다(앞으로 생길 것은 적지 않는다).
function rpgGenre(c) {
  const { S, esc } = c, W = S.webnovel, R = W.rpg, G = WN.WN_G;
  const gs = Object.keys(R.gxp).filter((g) => WN.GENRES[g] && R.gxp[g] > 0).sort((a, b) => R.gxp[b] - R.gxp[a] || WN.gLv(R, b) - WN.gLv(R, a));
  if (!gs.length || !lvSeen(S)) return "";
  const fg = WN.focusG(S), sel = gs.includes(R.sel?.gg) ? R.sel.gg : gs.includes(fg) ? fg : gs[0], N = (g) => esc(WN.GENRES[g].n);
  const row = (g) => { const lv = WN.gLv(R, g), x = R.gxp[g], a = G.lvXp[lv - 1], b = lv >= 10 ? x : G.lvXp[lv], wall = WN.atWall(R, g), pc = lv >= 10 || wall ? 100 : Math.round((x - a) / Math.max(1, b - a) * 100);
    return `<button class="wn3-gl ${g === sel ? "on" : ""}" data-wngg="${g}"><span class="n">${N(g)}</span>${wall ? `<span class="tag red">${esc(WN.wallName(g, WN.wallN(R, g)))}</span>` : ""}<span class="l">Lv${lv} ${esc(G.lvN[lv - 1])}</span><i style="width:${pc}%"></i></button>`; };
  const lv = WN.gLv(R, sel), F = WN.fitSeen(S, sel), P = [];
  if (lv > 1) P.push(`기획 완성도 +${(Math.min(G.upTo, lv) - 1) * G.plan} · 컨셉 별점이 잘 나와요`);
  if (F && !F.all) P.push(`찰떡: ${F.good ? `#${esc(WN.SUBS[F.good].n)}` : "-"} · 상극: ${F.bad ? `#${esc(WN.SUBS[F.bad].n)}` : "-"}`);
  if (lv >= G.rumorLv) P.push("독자 게시판 소문이 더 잘 맞아요");
  if (lv >= 6) P.push(`${N(sel)} 연재는 화가 쌓여도 독자가 덜 빠져요(연독률 하락 −${Math.round(G.lv6.ret * 100)}%)`); // 12-16 Lv6 노련
  if (lv >= 7) P.push(`${N(sel)} 새 작품 첫 독자 +${Math.round(G.lv7.fans * 100)}% · 20화의 벽에 강해요`);
  if (F && F.all) P.push(`${N(sel)} × 소재 궁합이 다 보여요 · 고쳐 쓰기 독자 +${Math.round(G.lv8.keep * 100)}%p`);
  if (lv >= 9) P.push(`${N(sel)} 완결작 인세 +${Math.round(G.lv9.tail * 100)}%`); // 12-16 Lv9 거장
  if (lv >= 10) P.push(`${N(sel)} 공모전 심사를 맡아요(해마다 11월 심사료)`);
  if (WN.mnMul(S, sel) > 1) P.push(`내 작품 뒤로 ${N(sel)} 독자가 늘었어요(독자 상한 +${Math.round((WN.WN_MN.cap - 1) * 100)}%)`); // 12-16 마이너 장르 부흥
  const vWhy = WN.videoLeft(S) <= 0 ? `이번 달 작법 강의는 ${G.per.video}번 다 들었어요` : null, seenWall = gs.some((g) => (R.gxp[g] || 0) >= WN.gxpCap(0) || WN.wallN(R, g) > 0);
  const body = `<div class="tiny muted">연재 1화 +${G.xp.ep} · 완결 +${G.xp.fin} · 취재 +${WN.RP.scout.gxp} · 정독 +${G.xp.read} · 작법 강의 +${G.xp.video} · 합평회 +${G.xp.meet}${seenWall ? ". 단계마다 고비가 있어요. 재료를 모아 넘어요." : ""}</div>
    <div class="wn3-gls">${gs.slice(0, 8).map(row).join("")}</div>${gs.length > 8 ? `<div class="tiny muted" style="margin-top:3px">그 밖에 ${gs.slice(8).map(N).join(" · ")}</div>` : ""}
    <div class="wn-lab"><b>${N(sel)} Lv${lv} ${esc(G.lvN[lv - 1])}</b><span>경험치 ${Math.round(R.gxp[sel])}</span></div>
    ${P.length ? `<div class="tiny" style="line-height:1.7">${P.map((x) => `✓ ${x}`).join("<br>")}</div>` : ""}
    <div class="wn3-row" style="margin-top:8px">${actBtn(c, "wn_read", sel, `${WN.GENRES[sel].n} ${WN.WN_BTN.read}`)}<button class="btn sm" data-wnvid="${sel}"${vWhy ? ` data-why="${esc(vWhy)}" style="opacity:.5"` : ""}>${WN.WN_BTN.video} ${Math.max(0, WN.videoLeft(S))}/${G.per.video}</button>${actBtn(c, "wn_meet", sel, WN.WN_BTN.meet)}</div>`;
  return `<div class="card">${fold(`<b>장르 단계</b> · ${N(gs[0])} Lv${WN.gLv(R, gs[0])}${gs.length > 1 ? ` 외 ${gs.length - 1}개` : ""}`, body)}</div>`;
}
function rpgWall(c) {
  const { S, esc } = c, L = WN.wallsNow(S); if (!L.length) return "";
  const g = L[0], I = WN.wallInfo(S, g); if (!I) return "";
  const X = WN.WN_WALL[g], miss = (k) => I.slots.some((x) => x.k === k && !x.ok), btn = [];
  if (miss("r") && I.n !== 1) btn.push(actBtn(c, "wn_meet", g, WN.WN_BTN.meet));
  if (miss("r") && I.n === 1 && S.webnovel.work?.g === g) btn.push(actBtn(c, "wn_reader", undefined, "독자 소통"));
  if (miss("e")) btn.push(actBtn(c, "wn_scout", X.ex, `${WN.PLACE[X.ex]?.n || ""} 취재`));
  if (miss("b")) { btn.push(actBtn(c, "wn_read", g, WN.WN_BTN.read)); if (WN.videoLeft(S) > 0) btn.push(`<button class="btn sm" data-wnvid="${g}">${WN.WN_BTN.video}</button>`); }
  const st = I.ready ? (I.wait ? "한 번 막혔어요. 모은 재료는 남아 있어요." : "재료가 찼어요. 고비를 넘을 준비가 됐어요.") : I.n === 0 ? "재료 두 칸이 차면 고비에 도전해요. 세 칸이면 더 쉬워요." : "완결 칸과 한 칸 더가 차면 고비에 도전해요. 세 칸이면 더 쉬워요.";
  return `<div class="card"><div class="wn2-h"><b>${esc(WN.GENRES[g].n)} · ${esc(I.name)}</b><span class="tiny muted">재료 ${I.got}/3</span></div>
    <div class="tiny muted">경험치가 멈췄어요. ${esc(st)}</div>
    <div class="wn3-slots">${I.slots.map((x) => `<div class="wn3-slot ${x.ok ? "ok" : ""}"><b>${x.ok ? "✓" : "□"} ${esc(x.n)}</b><span>${esc(x.how)}</span></div>`).join("")}</div>
    ${btn.length && I.got < 3 ? `<div class="wn3-row" style="margin-top:8px">${btn.join("")}</div>` : ""}${L.length > 1 ? `<div class="tiny muted" style="margin-top:6px">고비 앞: ${L.slice(1).map((x) => esc(WN.GENRES[x].n)).join(" · ")}</div>` : ""}</div>`;
}
// 시험 상태(#auto3-webnovel-wnplan-wnrpg 습작기 시작 보드 · -wnrpg5 조각·컨셉 몇 개 · -wnrpg10 첫 화 문을 지난 보드 · 12-16 -wnpz0~5 · -wnrpgh · -wnwall2 · -wnwall3)
function wnRpgTest(c) {
  const S = c.S, W = S.webnovel, h = location.hash, r = c.E.R(S); if (!W.rpg) return;
  if (S.sj.active.includes("pr")) { c.SJ.stop(S, "pr"); S.sj.tipNew = []; }
  const n = /-wnrpg10/.test(h) ? 10 : /-wnrpg5/.test(h) ? 5 : 0; S.ap = Math.max(S.ap, 6);
  const R = W.rpg, pl = WN.openPlaces(S);
  for (let i = 0; i < n + 2; i++) { const p = pl[(i * 5) % pl.length]; R.bag.g[p.g[0]] = (R.bag.g[p.g[0]] || 0) + 1; R.bag.s[p.s[i % p.s.length]] = (R.bag.s[p.s[i % p.s.length]] || 0) + 1; R.spot[p.id] = (R.spot[p.id] || 0) + 1; }
  for (let i = 0; i < n; i++) { const gs = Object.keys(R.bag.g), ss = Object.keys(R.bag.s); WN.makeConcept(S, gs[i % gs.length], ss[i % ss.length], Object.keys(WN.PROS)[i % 7]); }
  if (R.note[0]) R.note[0].tr = 2; if (R.note[1]) R.note[1].tr = 1;
  if (n >= 10) { R.combos.c05 = S.t; } void r;
  if (/-wnrpgw/.test(h)) { R.tries = Math.max(1, R.tries); R.gxp.murim = WN.gxpCap(0); R.gxp.romance = 95; R.gxp.hyun = 40; R.wl.murim = { n: 0, m: { r: 1 }, re: 0 }; R.im = [{ g: "murim", t: S.t }, { g: "murim", t: S.t }]; R.made = Math.max(R.made, WN.RP.need); } // 12-14 묶음 2: 무협 '초식의 고비' 앞(재료 1칸) · 필명 이미지 굳는 중 · 첫 화 문은 지난 것으로(기획 카드의 이미지 줄 보기)
  // 12-16 시험: -wnpz0~5 습작기 장면 하나 · -wnrpgh 도감(귀띔 두 칸 · 지난 인생 하나 · 이번 판 하나) · -wnwall2 / -wnwall3 둘째·셋째 고비 장면(무협)
  const show = (sc) => setTimeout(() => { c.E.openScene(c.S, sc); c.afterRes({}); }, 900);
  const pz = h.match(/-wnpz([0-5])/); if (pz) show(WN.prepScene(S, `p${pz[1]}`));
  if (/-wnboom([0-9]+)?/.test(h)) { const bm = h.match(/-wnboom([0-9]+)?/); R.bm = { g: "hunter", t0: S.t - (+(bm[1] || 1)) }; R.bag.g.hunter = (R.bag.g.hunter || 0) + 1; } // 12-16 묶음 3 시험: -wnboom(1달째) · -wnboom4 · -wnboom7
  if (/-wnrpgh/.test(h)) { R.tries = Math.max(1, R.tries); R.cbH = { c01: 1, c05: 2 }; R.combos.c07 = S.t; S.ng = { ...(S.ng || {}), wnCb: ["c03"] }; R.gxp.murim = Math.max(R.gxp.murim || 0, 40); }
  // 12-16 묶음 F 시험: -wnlate 섞기 칸이 생긴 보드(무협 Lv7 · 로판 Lv5 · 첫 1화 11년 전) · -wnlate1 칸이 생기는 장면 · -wnlate2 이름 붙이는 장면 · -wnlate3 내가 연 장르가 있는 보드
  const lt = h.match(/-wnlate([0-9])?/); if (lt) { const k = +(lt[1] || 0); R.tries = Math.max(1, R.tries); R.made = Math.max(R.made, WN.RP.need); W.t0 = S.t - 132; W.maxEp = Math.max(W.maxEp || 0, 100);
    R.gxp.murim = WN.gxpCap(2) - 1; R.wl.murim = { n: 2, m: {}, re: 0 }; R.gxp.rofan = WN.gxpCap(1) - 1; R.wl.rofan = { n: 1, m: {}, re: 0 }; R.gxp.hunter = WN.gxpCap(1) - 1; R.wl.hunter = { n: 1, m: {}, re: 0 }; R.bag.g.murim = (R.bag.g.murim || 0) + 1; R.bag.s.sect = (R.bag.s.sect || 0) + 1; if (!R.note.some((x) => x.g === "murim")) WN.makeConcept(S, "murim", "sect", "grow");
    const cm = R.note.find((x) => x.g === "murim"); if (cm) WN.setDraft(S, { cid: cm.id, mx: k === 3 ? "rofan" : null }); R.lt.seen = S.t; if (k === 1) { R.lt.seen = 0; show(WN.lateScene(S)); R.lt.seen = S.t; }
    if (k === 2) show(WN.bornScene(S, { n: "화산파 막내의 사교계 데뷔", g: "murim", mx: "rofan" }));
    if (k === 3) { R.lt.n = 2; R.lt.hit = 1; R.lt.nf = [{ k: WN.pairKey("murim", "rofan"), n: WN.mixNames("murim", "rofan")[0], a: "murim", b: "rofan", t: S.t - 20, w: "화산파 막내의 사교계 데뷔" }]; } }
  if (/-wnmn/.test(h)) { R.tries = Math.max(1, R.tries); R.made = Math.max(R.made, WN.RP.need); R.gxp.sf = Math.max(R.gxp.sf || 0, 200); R.wl.sf = { n: 1, m: {}, re: 0 }; R.mn.sf = S.t - 2; R.sel = { ...(R.sel || {}), gg: "sf" }; R.ttl["mn:sf"] = S.t - 2; } // 12-16 마이너 장르 부흥 시험: -wnmn(SF 장르 단계 카드의 줄 · 칭호)
  // 12-16 묶음 G 시험: -wntree 작가 수첩(포인트 9 · 두 칸 찍음 · 칭호 넷)
  if (/-wntree/.test(h)) { R.tries = Math.max(1, R.tries); R.made = Math.max(R.made, WN.RP.need); W.lv = Math.max(W.lv || 1, 3); R.pt = Math.max(R.pt || 0, 6); W.done = Math.max(W.done || 0, 4); R.tr.got = { p1: 1, w1: 1 }; R.tr.sp = 2 * WN.WN_TREE.cost.grp;
    R.gxp.murim = Math.max(R.gxp.murim || 0, 900); R.wl.murim = { n: 2, m: {}, re: 0 }; R.gxp.rofan = Math.max(R.gxp.rofan || 0, 320); R.wl.rofan = { n: 1, m: {}, re: 0 }; R.ttl = { "g5:murim": S.t - 30, "g5:rofan": S.t - 9, two5: S.t - 9, "g7:murim": S.t - 2 }; }
  const wl = h.match(/-wnwall([23])/); if (wl) { const k = +wl[1] - 1; R.tries = Math.max(1, R.tries); R.made = Math.max(R.made, WN.RP.need); R.gxp.murim = WN.gxpCap(k); R.wl.murim = { n: k, m: { r: 1, b: 1 }, re: 0 }; for (let i = 0; i < (k === 1 ? 1 : 3); i++) W.works.push({ n: `시험 완결 ${i + 1}`, g: "murim", sub: "sect", pro: "grow", aud: "m", done: true, ep: 100, peak: 300, paid: false, tail: 0, t: S.t, ret: 0.8, sc: 60, m: 1, earn: 0, star: 3.5, line: "", rev: 0, pk: 0 }); const I = WN.wallInfo(S, "murim"); if (I) show(WN.wallScene(S, "murim", I)); }
}
