// 12-03 온보딩 재설계(이야기 B): 여러 컷 이야기 화면.
// - playStoryQueue(S): S.storyQ 를 앞에서부터 비우며 차례로 보여 준다(돈 효과는 엔진이 이미 넣었다). 다 보면 끝난 Promise. 저장은 부르는 쪽(ui.js)이 한다
//     1회차가 아니면 "prologue" 는 버린다. 2회차부터 "bonga"·"pension" 은 짧은 판(3컷·2컷)
// - storyReplayMenu(): 본 이야기 다시 보기 창(게임 상태 없이도 열린다. 숫자는 그 이야기를 볼 때 저장한 값, 없으면 대기업 기준값)
// - playStory(key, nums, opt): 이야기 하나 바로 보기(시험·다시 보기용)
// 이 기기에만 저장(localStorage): a6_story_auto("1"=3초마다 자동 넘김, 설정 창이 켬) · a6_story_seen(본 이야기 키 배열) · a6_story_nums(이야기별 마지막 숫자)
// 키보드: → · Enter 다음, ← 이전, Esc 건너뛰기. 공통 CSS 와 겹치지 않게 클래스는 모두 sto- 로 시작하고 CSS 는 여기서 한 번 넣는다.
import { plain as tagOff } from "./engine/extras.js"; // 12-06 QA: 말풍선 꼬리표({지문}·{나}·{인물 id})는 대화창 밖 글에서 뗀다(ui.js esc 와 같은 함수)
import { buildStory, STORY_LIST, DEFAULT_NUMS } from "./engine/story/onboard.js";
import { storyNums } from "./engine/core.js";
import { roundOf } from "./engine/round.js";
import * as FX from "./fx.js";

const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
const LSJ = (k, d) => { try { const v = JSON.parse(LS(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
const autoOn = () => LS("a6_story_auto") === "1";
const snd = (k) => { try { FX.play(k); } catch (e) {} };

export function seenStories() { const a = LSJ("a6_story_seen", []); return Array.isArray(a) ? a : []; }
function markSeen(k) { const a = seenStories(); if (!a.includes(k)) { a.push(k); LS("a6_story_seen", JSON.stringify(a)); } }
const KEEP = ["sup", "sal", "liv", "rent", "left", "aunt", "homeN", "pen", "allow", "gender"];
function saveNums(k, n) {
  if (!n) return;
  const all = LSJ("a6_story_nums", {}), o = {};
  for (const f of KEEP) if (n[f] != null) o[f] = typeof n[f] === "number" ? Math.round(n[f]) : n[f];
  all[k] = o; all._last = o; LS("a6_story_nums", JSON.stringify(all));
}
function numsFor(k) { const all = LSJ("a6_story_nums", {}) || {}; return all[k] || all._last || { ...DEFAULT_NUMS }; }

// ───────── CSS(한 번만) ─────────
const CSS = `
.sto-ov{position:fixed;inset:0;z-index:9800;display:flex;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:radial-gradient(120% 80% at 50% 0%,#1d1840 0%,#0b0a14 55%,#05040b 100%);color:#F1EEFA;font-family:var(--sans,"Noto Sans KR",system-ui,sans-serif);-webkit-tap-highlight-color:transparent;animation:stoIn .35s ease}
.sto-ov *{box-sizing:border-box}
.sto-ov:focus{outline:none}
.sto-box{margin:auto;width:100%;max-width:640px;padding:max(14px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(14px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;min-width:0}
.sto-hd{text-align:center;padding:2px 8px 10px}
.sto-hd b{display:block;font-family:var(--disp,serif);font-style:italic;font-weight:900;font-size:24px;letter-spacing:.01em;line-height:1.2}
.sto-hd b i{font-style:italic;color:#F4C25A}
.sto-hd small{display:block;color:#9C96BC;font-size:12.5px;margin-top:2px}
.sto-auto{display:inline-block;margin-left:6px;font-size:12px;color:#F4C25A;border:1px solid #6E5418;border-radius:99px;padding:0 7px;vertical-align:1px}
.sto-pv{position:relative;width:100%;aspect-ratio:16/10;border-radius:14px;overflow:hidden;background:#15132A;border:1px solid #2B2742;box-shadow:0 14px 40px rgba(0,0,0,.55)}
.sto-pv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transform:scale(1);transition:transform 6s ease-out;animation:stoFade .5s ease}
.sto-pv.sto-zoom img{transform:scale(1.12)}
.sto-tag{position:absolute;left:10px;top:9px;max-width:calc(100% - 20px);font-size:12px;font-weight:700;letter-spacing:.06em;color:#F4C25A;background:rgba(8,6,20,.6);padding:3px 10px;border-radius:99px;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sto-chat{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-start;gap:6px;padding:38px 18px 12px;background:radial-gradient(circle at 50% 30%,#2a2552,#0e0c1f);animation:stoFade .5s ease}
.sto-chat>:first-child{margin-top:auto}
.sto-chat>:last-child{margin-bottom:auto}
.sto-from{font-size:12px;color:#B9B2DC}
.sto-bub{align-self:flex-start;background:#FFE35A;color:#1c1a12;border-radius:4px 16px 16px 16px;padding:9px 13px;font-size:15px;max-width:86%;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere;animation:stoPop .4s ease}
.sto-bub.sto-me{align-self:flex-end;background:#B6A6FF;color:#16112F;border-radius:16px 4px 16px 16px;animation-delay:.5s;animation-fill-mode:both}
.sto-tm{font-size:12px;color:#8d87ad}
.sto-unlock{position:absolute;inset:auto 0 0 0;padding:14px 10px;text-align:center;background:linear-gradient(transparent,rgba(5,4,15,.88))}
.sto-unlock b{display:inline-block;font-family:var(--disp,serif);font-weight:900;font-size:clamp(20px,6vw,32px);line-height:1.25;color:#F4C25A;text-shadow:0 0 18px rgba(244,194,90,.6);animation:stoPop .6s .25s ease both;word-break:keep-all}
.sto-cap{padding:14px 6px 4px;min-height:132px;text-align:center;font-size:15.5px;line-height:1.75;color:#E9E5F7;word-break:keep-all;overflow-wrap:anywhere;animation:stoFade .45s ease}
.sto-cap b{color:#F4C25A;font-weight:700}
.sto-who{display:block;font-size:12px;color:#9C96BC;margin-bottom:2px;letter-spacing:.04em}
.sto-ledger{display:inline-grid;grid-template-columns:auto auto;gap:2px 18px;text-align:left;margin-top:8px;max-width:100%;background:#17142B;border:1px solid #34305A;border-radius:10px;padding:8px 14px;font-size:13.5px;line-height:1.6;font-variant-numeric:tabular-nums;animation:stoPop .5s .2s ease both}
.sto-ledger span:nth-child(even){text-align:right;white-space:nowrap}
.sto-ledger .sto-neg{color:#FF9C9C}
.sto-ledger .sto-tot{border-top:1px solid #34305A;padding-top:3px;color:#F4C25A;font-weight:700}
.sto-ledger s{color:#9C96BC}
.sto-bar{display:flex;align-items:center;gap:8px;padding:12px 0 4px;flex-wrap:wrap}
.sto-dots{display:flex;gap:4px;flex:1 1 60px;min-width:0;flex-wrap:nowrap}
.sto-dots i{height:4px;flex:1 1 0;min-width:4px;max-width:22px;border-radius:9px;background:#34305A;transition:background .3s}
.sto-dots i.sto-on{background:#F4C25A}
.sto-btn{border:0;border-radius:12px;padding:11px 18px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;touch-action:manipulation}
.sto-next{background:linear-gradient(135deg,#F6C95A,#E8A23A);color:#1B1408;min-width:112px}
.sto-next:active{transform:translateY(1px)}
.sto-skip{background:transparent;color:#B9B2DC;border:1px solid #3A3560;padding:10px 14px;font-weight:600;font-size:14px}
.sto-btn:focus-visible{outline:2px solid #F4C25A;outline-offset:2px}
.sto-menu{margin:auto;width:100%;max-width:440px;padding:18px 14px}
.sto-menu h3{font-family:var(--disp,serif);font-style:italic;font-weight:900;font-size:24px;margin:0 0 4px;text-align:center}
.sto-menu p{margin:0 0 14px;text-align:center;color:#9C96BC;font-size:13px}
.sto-list{display:flex;flex-direction:column;gap:8px}
.sto-item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#17152A;border:1px solid #2B2742;border-radius:14px;padding:12px 14px;color:#F1EEFA;font:inherit;cursor:pointer}
.sto-item:hover:not(:disabled){border-color:#6E5418}
.sto-item:disabled{opacity:.45;cursor:default}
.sto-item .sto-ic{width:36px;height:36px;border-radius:10px;background:#221F38;display:grid;place-items:center;font-size:18px;flex:none}
.sto-item .sto-t{flex:1;min-width:0}
.sto-item .sto-t b{display:block;font-size:15px}
.sto-item .sto-t small{display:block;color:#9C96BC;font-size:12px}
.sto-item .sto-ch{color:#6E6890;font-size:18px}
.sto-close{display:block;width:100%;margin-top:14px;background:#17152A;color:#D9D4F0;border:1px solid #2B2742}
@keyframes stoIn{from{opacity:0}to{opacity:1}}
@keyframes stoFade{from{opacity:0}to{opacity:1}}
@keyframes stoPop{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
@media (max-width:520px){.sto-bub{font-size:14px;padding:8px 12px}.sto-cap{font-size:14.5px;min-height:150px;padding-top:12px}.sto-next{min-width:96px}.sto-hd b{font-size:21px}}
@media (max-height:640px){.sto-cap{min-height:0}.sto-hd{padding-bottom:6px}}
@media (prefers-reduced-motion:reduce){.sto-ov,.sto-ov *{animation:none!important;transition:none!important}}
`;
function ensureCss() {
  if (typeof document === "undefined" || document.getElementById("story-css")) return;
  const el = document.createElement("style"); el.id = "story-css"; el.textContent = CSS; document.head.appendChild(el);
}

// ───────── 컷 그리기 ─────────
const esc = (t) => tagOff(String(t ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function pvHTML(c) {
  const tag = c.tag ? `<span class="sto-tag">${c.tag}</span>` : "";
  if (c.chat) {
    const h = c.chat;
    return `<div class="sto-chat"><span class="sto-from">${h.from || "엄마"}</span><div class="sto-bub">${h.msg}</div><span class="sto-tm">${h.tm || "오후 6:02"}</span>${h.reply ? `<div class="sto-bub sto-me">${h.reply}</div>` : ""}</div>${tag}`;
  }
  return `<img src="${c.src}" alt="${esc(c.alt)}" decoding="async">${tag}${c.unlock ? `<div class="sto-unlock"><b>${c.unlock}</b></div>` : ""}`;
}
function ledgerHTML(rows) {
  if (!rows?.length) return "";
  return `<br><div class="sto-ledger">${rows.map(([k, v, cls]) => { const c = cls ? ` class="sto-${cls}"` : ""; return `<span${cls === "tot" ? c : ""}>${k}</span><span${c}>${v}</span>`; }).join("")}</div>`;
}

let playing = false;

// 이야기 하나 보기. st = buildStory 결과. opt.replay: 다시 보기(마지막 단추 "닫기" 그대로)
function showStory(st) {
  ensureCss();
  return new Promise((done) => {
    const N = st.cuts.length; let i = 0, timer = 0, closed = false;
    const ov = document.createElement("div");
    ov.className = "sto-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "이야기");
    ov.innerHTML = `<div class="sto-box"><div class="sto-hd"><b>${st.t}</b><small>${st.s}${autoOn() ? '<span class="sto-auto">⏩ 자동</span>' : ""}</small></div><div class="sto-pv"></div><div class="sto-cap" aria-live="polite"></div><div class="sto-bar"><div class="sto-dots">${st.cuts.map(() => "<i></i>").join("")}</div><button class="sto-btn sto-skip" type="button">건너뛰기</button><button class="sto-btn sto-next" type="button">다음 ›</button></div></div>`;
    const pv = ov.querySelector(".sto-pv"), cap = ov.querySelector(".sto-cap"), dots = [...ov.querySelectorAll(".sto-dots i")], nx = ov.querySelector(".sto-next"), sk = ov.querySelector(".sto-skip");
    const prevFocus = document.activeElement;
    function preload(k) { const c = st.cuts[k]; if (c?.src) { const im = new Image(); im.src = c.src; } }
    function show() {
      clearTimeout(timer);
      const c = st.cuts[i];
      pv.classList.remove("sto-zoom");
      pv.innerHTML = pvHTML(c);
      if (c.zoom) requestAnimationFrame(() => requestAnimationFrame(() => pv.classList.add("sto-zoom")));
      cap.innerHTML = (c.who ? `<span class="sto-who">${c.who}</span>` : "") + c.cap + ledgerHTML(c.ledger);
      cap.style.animation = "none"; void cap.offsetWidth; cap.style.animation = "";
      dots.forEach((d, k) => d.classList.toggle("sto-on", k <= i));
      const last = i === N - 1;
      nx.textContent = last ? "닫기" : "다음 ›";
      sk.style.visibility = last ? "hidden" : "";
      if (c.unlock) snd(/현금/.test(c.unlock) ? "coin" : "win");
      preload(i + 1);
      if (autoOn() && !last) timer = setTimeout(next, 3000);
    }
    function next() { if (closed) return; if (i >= N - 1) return close(); i++; snd("tap"); show(); }
    function prev() { if (closed || i <= 0) return; i--; show(); }
    function close() {
      if (closed) return; closed = true; clearTimeout(timer);
      document.removeEventListener("keydown", onKey, true);
      ov.remove();
      try { prevFocus?.focus?.(); } catch (e) {}
      done();
    }
    function onKey(e) {
      const k = e.key;
      if (k === "ArrowRight" || k === "Enter") { e.preventDefault(); e.stopPropagation(); next(); }
      else if (k === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); prev(); }
      else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    }
    nx.onclick = (e) => { e.stopPropagation(); next(); };
    sk.onclick = (e) => { e.stopPropagation(); close(); };
    pv.onclick = (e) => { e.stopPropagation(); next(); }; // 그림을 눌러도 다음
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(ov);
    snd("scene");
    show();
    ov.tabIndex = -1; try { ov.focus({ preventScroll: true }); } catch (e) {}
  });
}

// 이야기 하나 바로 보기(시험·다시 보기). nums 가 없으면 그 이야기를 볼 때 저장한 값 → 대기업 기준값
export function playStory(key, nums, opt = {}) {
  const st = buildStory(key, nums || numsFor(key), opt);
  return st ? showStory(st) : Promise.resolve();
}

// 대기열 재생: ui.js 가 새 게임 시작 뒤·달 넘김 뒤 부른다. 돌려주는 값 = 실제로 보여 준 이야기 수(0이면 저장할 것 없음… 대기열은 비웠을 수 있다)
export async function playStoryQueue(S) {
  if (!S || !Array.isArray(S.storyQ) || !S.storyQ.length || playing || typeof document === "undefined") return 0;
  playing = true; let shown = 0;
  try {
    while (S.storyQ.length) {
      const k = S.storyQ.shift();
      const r = (() => { try { return roundOf(S); } catch (e) { return 1; } })();
      if (k === "prologue" && r > 1) { markSeen(k); continue; } // 2회차부터 시작 스토리는 건너뛴다(다시 보기로는 볼 수 있다)
      let n = null; try { n = storyNums(S); } catch (e) { n = null; }
      const st = buildStory(k, n, { short: r > 1 });
      if (!st) continue;
      saveNums(k, n); markSeen(k);
      try { await showStory(st); } catch (e) { console.warn(e); }
      shown++;
    }
  } finally { playing = false; }
  return shown;
}

// 본 이야기 다시 보기 창(설정 창 "이야기 다시 보기"가 부른다)
export function storyReplayMenu() {
  if (typeof document === "undefined") return;
  ensureCss();
  document.querySelector(".sto-ov.sto-m")?.remove();
  const seen = seenStories();
  const ov = document.createElement("div");
  ov.className = "sto-ov sto-m"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "이야기 다시 보기");
  const any = STORY_LIST.some((x) => seen.includes(x.k));
  ov.innerHTML = `<div class="sto-menu"><h3>이야기 다시 보기</h3><p>${any ? "본 이야기를 다시 볼 수 있어요" : "아직 본 이야기가 없어요. 게임을 하면서 본 이야기가 여기에 모여요"}</p><div class="sto-list">${STORY_LIST.map((x) => { const ok = seen.includes(x.k); return `<button class="sto-item" type="button" data-sto="${x.k}"${ok ? "" : " disabled"}><span class="sto-ic">${ok ? x.ic : "🔒"}</span><span class="sto-t"><b>${x.n}</b><small>${ok ? x.d : "아직 안 본 이야기"}</small></span><span class="sto-ch">${ok ? "›" : ""}</span></button>`; }).join("")}</div><button class="sto-btn sto-close" type="button">닫기</button></div>`;
  const close = () => { document.removeEventListener("keydown", onKey, true); ov.remove(); };
  function onKey(e) { if (e.key === "Escape" && document.querySelectorAll(".sto-ov").length === 1) { e.preventDefault(); e.stopPropagation(); close(); } }
  ov.querySelector(".sto-close").onclick = close;
  ov.querySelectorAll("[data-sto]").forEach((b) => b.onclick = async () => {
    if (b.disabled) return;
    ov.style.visibility = "hidden";
    await playStory(b.dataset.sto, null, { short: false });
    ov.style.visibility = "";
  });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(ov);
  snd("tap");
}
