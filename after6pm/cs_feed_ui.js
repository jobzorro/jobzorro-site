// 12-19 취업컨설팅 후기 창 · 채널 창(스위치 CS_MENTEE_ON). 엔진은 engine/cs_mentee.js 의 reviews · reply · chanView.
// feedWin(S, "km"|"bl", api) 크멍 후기 / 블로그 합격 수기 · chanWin(S, "yt"|"ig"|"blog", api) 내 채널에 올린 것
// 글은 저장하지 않는다(번호만 저장하고 열 때마다 다시 만든다). 썸네일은 그림 위에 글자를 화면에서 얹는다(그림이 없으면 색 상자).
// 클래스 이름은 a6fd- 로 시작한다.
import { plain as tagOff } from "./engine/extras.js";
import * as CS from "./engine/cs.js";
import * as GEN from "./gen/data.js";

const MT = CS.MT;
const esc = (t) => tagOff(String(t ?? "")).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BAND = ["#f5c04e", "#ff7eb6", "#6aa8ff", "#5fe0a0", "#b48cff", "#ff9f5a"];
const CSS = `
.a6fd-top{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;font-size:13px;margin:0 0 8px}
.a6fd-top b{color:var(--gold);font-size:15px}
.a6fd-rv{padding:10px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--line);margin-top:8px;min-width:0}
.a6fd-rv.sour{border-color:rgba(255,107,127,.5)}
.a6fd-rvh{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline}
.a6fd-rvh b{font-size:14px;word-break:keep-all}
.a6fd-star{color:var(--gold);font-size:12px;letter-spacing:1px;white-space:nowrap}
.a6fd-star i{font-style:normal;color:var(--line)}
.a6fd-new{font-size:11px;font-weight:700;color:var(--pink);font-style:normal}
.a6fd-body{font-size:13px;line-height:1.7;margin-top:5px;word-break:keep-all;overflow-wrap:anywhere}
.a6fd-by{font-size:11.5px;color:var(--muted);margin-top:6px}
.a6fd-re{margin-top:8px;padding:7px 10px;border-left:3px solid var(--gold);background:rgba(245,192,78,.07);border-radius:0 8px 8px 0;font-size:12.5px;line-height:1.6;word-break:keep-all}
.a6fd-re b{display:block;font-size:11.5px;color:var(--gold)}
.a6fd-rpb{margin-top:8px}
.a6fd-opts{display:grid;gap:6px;margin-top:8px}
.a6fd-opts button{text-align:left;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--fg);font-size:12.5px;line-height:1.55;word-break:keep-all}
.a6fd-opts button:active{border-color:var(--gold)}
.a6fd-opts button em{display:block;font-style:normal;font-size:11px;color:var(--muted);margin-bottom:2px}
.a6fd-more{width:100%;margin-top:10px}
.a6fd-sec{font-size:13px;font-weight:700;margin:14px 0 2px}
.a6fd-yt{margin-top:10px;min-width:0}
.a6fd-th{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#23284a,#141731);background-size:cover;background-position:center}
.a6fd-th::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,9,20,.82) 0%,rgba(8,9,20,.35) 55%,rgba(8,9,20,0) 80%)}
.a6fd-th.r::after{background:linear-gradient(270deg,rgba(8,9,20,.82) 0%,rgba(8,9,20,.35) 55%,rgba(8,9,20,0) 80%)}
.a6fd-th .tt{position:absolute;z-index:1;top:50%;transform:translateY(-50%);left:5%;width:58%;font-weight:900;font-size:clamp(15px,5.2vw,25px);line-height:1.22;color:#fff;word-break:keep-all;text-shadow:0 2px 0 rgba(0,0,0,.55)}
.a6fd-th.r .tt{left:auto;right:5%;text-align:right}
.a6fd-th .tt mark{background:none;color:var(--a6fd-c)}
.a6fd-th .bar{position:absolute;z-index:1;left:0;bottom:0;height:6px;width:100%;background:var(--a6fd-c)}
.a6fd-th .len{position:absolute;z-index:2;right:6px;bottom:11px;font-size:11px;font-weight:700;background:rgba(0,0,0,.8);color:#fff;padding:1px 5px;border-radius:4px}
.a6fd-th .fl{position:absolute;z-index:2;left:6px;top:6px;font-size:11px;font-weight:700;background:var(--a6fd-c);color:#141731;padding:1px 6px;border-radius:4px}
.a6fd-yt .ti{font-size:13.5px;font-weight:700;line-height:1.45;margin-top:6px;word-break:keep-all}
.a6fd-yt .mt{font-size:11.5px;color:var(--muted);margin-top:1px}
.a6fd-bl{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);min-width:0}
.a6fd-bl:first-child{border-top:0}
.a6fd-bl .a6fd-th{width:112px;flex:none;border-radius:8px}
.a6fd-bl .a6fd-th .tt{font-size:11px;width:64%}
.a6fd-bl .a6fd-th .bar{height:3px}
.a6fd-bl .tx{min-width:0;flex:1}
.a6fd-bl .ti{font-size:13px;font-weight:700;line-height:1.45;word-break:keep-all}
.a6fd-bl .mt{font-size:11.5px;color:var(--muted);margin-top:2px}
.a6fd-ig{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px}
.a6fd-ig div{position:relative;aspect-ratio:1/1;border-radius:6px;padding:8px 7px;display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0;overflow:hidden;background:var(--a6fd-c);color:#141731}
.a6fd-ig div.dk{background:#1b1f3b;color:#fff;border:1px solid var(--a6fd-c)}
.a6fd-ig b{font-size:clamp(11px,3.4vw,14px);line-height:1.3;font-weight:900;word-break:keep-all}
.a6fd-ig span{font-size:10px;opacity:.8;line-height:1.3;word-break:keep-all}
.a6fd-ig i{position:absolute;left:6px;bottom:4px;font-style:normal;font-size:10px;opacity:.8}
.a6fd-cm{padding:6px 0;border-top:1px solid var(--line);font-size:12.5px;line-height:1.55;word-break:keep-all}
.a6fd-cm:first-child{border-top:0}
.a6fd-cm b{font-size:12px;margin-right:6px}
.a6fd-cm b.me{color:var(--gold)}
`;
let cssDone = false;
function css() { if (cssDone || typeof document === "undefined") return; cssDone = true; if (document.getElementById("a6fd-css")) return; const st = document.createElement("style"); st.id = "a6fd-css"; st.textContent = CSS; document.head.appendChild(st); }
const num = (v) => (v >= 10000 ? `${(Math.round(v / 1000) / 10).toLocaleString("ko-KR")}만` : v >= 1000 ? `${(Math.round(v / 100) / 10).toLocaleString("ko-KR")}천` : String(Math.round(v)));
const stars = (n) => `<span class="a6fd-star">${"★".repeat(n)}<i>${"★".repeat(Math.max(0, 5 - n))}</i></span>`;
const TONE = { warm: "따뜻하게", plain: "담백하게", wit: "위트 있게", sorry: "사과하고 이유를 설명한다", again: "한 번 더 봐 주겠다고 한다" };

// ───────── 후기 ─────────
const UI = { open: "", n: 20 };
function rvCard(x, left) {
  const rp = x.reply ? `<div class="a6fd-re"><b>내 답글</b>${esc(x.reply)}</div>`
    : !x.opts.length || left <= 0 ? ""
    : UI.open === x.key ? `<div class="a6fd-opts">${x.opts.map((o) => `<button data-rp="${x.key}:${o.i}"><em>${TONE[o.tone] || ""}${o.note ? ` · ${esc(o.note)}` : ""}</em>${esc(o.t)}</button>`).join("")}</div>`
    : `<button class="btn sm a6fd-rpb" data-rpopen="${x.key}">답글 달기</button>`;
  return `<div class="a6fd-rv${x.sour ? " sour" : ""}"><div class="a6fd-rvh">${stars(x.st)}<b>${esc(x.title)}</b>${x.isNew ? `<i class="a6fd-new">새 후기</i>` : ""}</div>
    <div class="a6fd-body">${esc(x.body)}</div><div class="a6fd-by">${esc(x.by)} · 도움돼요 ${x.help}</div>${rp}</div>`;
}
function rvList(S, ch) {
  const V = MT.reviews(S, ch), L = V.list.slice(0, UI.n);
  return { V, html: `${L.map((x) => rvCard(x, V.left)).join("")}${V.list.length > UI.n ? `<button class="btn sm a6fd-more" data-rvmore>후기 더 보기 (${V.list.length - UI.n}개)</button>` : ""}` };
}
function feedHtml(S, ch) {
  const { V, html } = rvList(S, ch), km = ch === "km";
  return `<h2>${km ? "크멍 · 내 서비스 후기" : "네이바 블로그 · 합격 수기"} <button class="x" data-close>✕</button></h2>
    <div class="a6fd-top"><span>${km ? "후기" : "수기"} <b>${V.n}</b>개</span>${V.n ? `<span>평점 <b>★ ${V.star.toFixed(1)}</b></span>` : ""}<span class="muted">답글 이번 달 ${V.left}개 남음</span></div>
    ${V.n ? html : `<div class="tiny muted" style="padding:10px 0">아직 올라온 ${km ? "후기" : "수기"}가 없어요. 합격 소식이 오면 여기에 쌓여요.</div>`}`;
}
function bindRv(w, S, api, draw) {
  w.querySelectorAll("[data-rpopen]").forEach((b) => b.onclick = () => { UI.open = b.dataset.rpopen; draw(true); });
  w.querySelectorAll("[data-rp]").forEach((b) => b.onclick = () => { const [key, i] = b.dataset.rp.split(":"); const r = CS.setPolicy(S, `mt:reply:${key}:${i}`); if (r?.msg) api.toast([], r.msg); UI.open = ""; api.save(); draw(true); });
  w.querySelectorAll("[data-rvmore]").forEach((b) => b.onclick = () => { UI.n += 20; draw(true); });
  w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { api.closeWin(); api.render(); });
}
function winLoop(api, mark, htmlOf, bind) {
  const draw = (keep) => {
    const html = htmlOf(); if (!html) { api.closeWin(); return; }
    const old = typeof document !== "undefined" ? document.querySelector(`#modal .win[${mark}]`) : null;
    if (old) { const top = keep ? old.scrollTop : 0; old.innerHTML = html; bind(old, draw); old.scrollTop = top; return; }
    api.openWin(html, (w) => { const nw = w.querySelector(".win"); if (nw) nw.setAttribute(mark, "1"); bind(w, draw); });
  };
  draw(false);
}
export function feedWin(S, ch, api) { if (!MT?.ON || !MT.ready()) return; css(); UI.open = ""; UI.n = 20; winLoop(api, "data-a6fd", () => feedHtml(S, ch === "bl" ? "bl" : "km"), (w, draw) => bindRv(w, S, api, draw)); }

// ───────── 채널 ─────────
const THUMBS = () => new Set(GEN.CS_THUMBS || []);
// 썸네일에 얹을 글: 제목의 앞 토막(물음표·쉼표·세로줄·괄호 앞까지). 너무 길면 띄어쓰기에서 자른다
function hook(t) { let x = String(t).split(/ \| | \(|\(|: /)[0].trim(); const q = x.indexOf("?"); if (q > 3 && q < x.length - 1) x = x.slice(0, q + 1); if (x.length > 22) { const c = x.lastIndexOf(",", 22); x = c > 6 ? x.slice(0, c) : x.slice(0, x.lastIndexOf(" ", 22) > 8 ? x.lastIndexOf(" ", 22) : 22); } return x; }
// 한 낱말(숫자가 든 낱말 먼저, 없으면 마지막 낱말)을 색으로 강조한다
function hookHtml(t) { const w = hook(t).split(" "), k = w.findIndex((x) => /\d/.test(x)), i = k >= 0 ? k : w.length - 1; return w.map((x, j) => (j === i ? `<mark>${esc(x)}</mark>` : esc(x))).join(" "); }
function thumb(p, small) {
  const has = p.th && THUMBS().has(p.th);
  return `<div class="a6fd-th${p.pos ? " r" : ""}" style="--a6fd-c:${BAND[p.band]};${has ? `background-image:url(img/csch/${p.th}.webp)` : `background:linear-gradient(${p.pos ? 225 : 135}deg,${BAND[p.band]}33,#141731 62%)`}"><div class="tt">${hookHtml(p.t)}</div><i class="bar"></i>${!small && p.len ? `<span class="len">${esc(p.len)}</span>` : ""}${!small && (p.isNew || p.burst) ? `<span class="fl">${p.burst ? "터진 영상" : "새 영상"}</span>` : ""}</div>`;
}
const cmHtml = (V) => (V.cms.length ? `<div class="a6fd-sec">최근 댓글</div><div>${V.cms.map((c) => `<div class="a6fd-cm"><b class="${c.me ? "me" : ""}">${esc(c.who)}${c.me ? " · 멘티" : ""}</b>${esc(c.t)}</div>`).join("")}</div>` : "");
function chanHtml(S, chan) {
  const V = MT.chanView(S, chan); if (!V) return ""; const none = `<div class="tiny muted" style="padding:10px 0">아직 올린 것이 없어요.</div>`;
  if (chan === "yt") return `<h2>너튜브 · 내 채널 <button class="x" data-close>✕</button></h2><div class="a6fd-top"><span>${esc(V.head)}</span></div>
    ${V.posts.length ? V.posts.map((p) => `<div class="a6fd-yt">${thumb(p)}<div class="ti">${esc(p.t)}</div><div class="mt">조회수 ${num(p.views)}회 · ${esc(p.ago)}</div></div>`).join("") : none}${cmHtml(V)}`;
  if (chan === "ig") return `<h2>인별그램 · 내 계정 <button class="x" data-close>✕</button></h2><div class="a6fd-top"><span>${esc(V.head)}</span><span class="muted">카드뉴스 ${V.posts.length}개</span></div>
    ${V.posts.length ? `<div class="a6fd-ig">${V.posts.map((p, i) => `<div class="${(p.band + i) % 3 === 0 ? "dk" : ""}" style="--a6fd-c:${BAND[p.band]}"><b>${esc(p.t)}</b>${p.s ? `<span>${esc(p.s)}</span>` : ""}<i>♥ ${num(p.like)}</i></div>`).join("")}</div>` : none}${cmHtml(V)}`;
  const R = rvList(S, "bl");
  return `<h2>네이바 블로그 · 내 블로그 <button class="x" data-close>✕</button></h2><div class="a6fd-top"><span>${esc(V.head)}</span></div>
    ${V.posts.length ? `<div>${V.posts.map((p) => `<div class="a6fd-bl">${thumb(p, true)}<div class="tx"><div class="ti">${esc(p.t)}</div><div class="mt">조회 ${num(p.views)} · ${esc(p.ago)}${p.burst ? " · 검색 상위에 뜬 글" : ""}</div></div></div>`).join("")}</div>` : none}${cmHtml(V)}
    ${R.V.n ? `<div class="a6fd-sec">합격 수기 ${R.V.n}개 <span class="muted" style="font-weight:400;font-size:12px">· 답글 이번 달 ${R.V.left}개 남음</span></div>${R.html}` : ""}`;
}
export function chanWin(S, chan, api) { if (!MT?.ON || !MT.ready()) return; css(); UI.open = ""; UI.n = 20; const c = ["yt", "ig", "blog"].includes(chan) ? chan : "blog"; winLoop(api, "data-a6fd", () => chanHtml(S, c), (w, draw) => bindRv(w, S, api, draw)); }
