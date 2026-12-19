// 12-19 취업컨설팅 멘티 장부 화면(스위치 CS_MENTEE_ON). 엔진은 engine/cs_mentee.js(CS.MT), 조작은 CS.setPolicy(S, "mt:…") 와 cs_care 행동.
// cs_desk_ui.js 가 부르는 것: cards(S, h) 보드의 문의함 · 멘티 목록 칸 / tileBtn(S, 채널) 채널 칸의 [보기] 단추
// ui.js 가 부르는 것: click(S, 키, api) — 보드의 data-csm 단추(api: openWin · closeWin · save · render · toast · doAct)
// 후기 · 채널 창은 cs_feed_ui.js. 클래스 이름은 a6mt- 로 시작한다(사이트 공통 CSS 와 겹치지 않게).
import { plain as tagOff } from "./engine/extras.js";
import * as CS from "./engine/cs.js";
import * as FEED from "./cs_feed_ui.js";

const MT = CS.MT;
export const ON = !!MT?.ON;
const esc = (t) => tagOff(String(t ?? "")).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = (v) => `${(Math.round((v || 0) * 10) / 10).toLocaleString("ko-KR")}만`;
const CSS = `
.a6mt-iq{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--line);min-width:0}
.a6mt-iq.back{border-color:var(--gold)}
.a6mt-iqh{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline}
.a6mt-iqh b{font-size:14.5px}
.a6mt-iqh span{font-size:12px;color:var(--muted)}
.a6mt-iqh em{font-style:normal;font-size:12px;color:var(--gold);font-weight:700;margin-left:auto;white-space:nowrap}
.a6mt-say{margin:6px 0 0;padding:7px 10px;border-left:3px solid var(--line);background:rgba(0,0,0,.18);border-radius:0 8px 8px 0;font-size:13px;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere}
.a6mt-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.a6mt-chips span{font-size:11.5px;padding:1px 8px;border-radius:999px;background:var(--panel3);color:var(--fg);white-space:nowrap}
.a6mt-chips span.ok{color:var(--green)}
.a6mt-chips span.warn{color:var(--orange)}
.a6mt-chips span.bad{color:var(--red)}
.a6mt-chips span.gold{color:var(--gold)}
.a6mt-btns{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.a6mt-btns .muted{font-size:12px;margin-left:auto}
.a6mt-gone{font-size:12px;color:var(--muted);margin-top:8px;line-height:1.5}
.a6mt-link{background:none;border:0;color:var(--muted);font-size:12px;text-decoration:underline;padding:6px 0 0}
.a6mt-row{display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);min-width:0}
.a6mt-row:first-child{border-top:0}
.a6mt-row input{margin-top:3px;width:18px;height:18px;flex:none;accent-color:var(--gold)}
.a6mt-row .bx{width:18px;flex:none}
.a6mt-row .tx{min-width:0;flex:1}
.a6mt-row .nm{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:baseline}
.a6mt-row .nm b{font-size:14px}
.a6mt-row .nm span{font-size:12px;color:var(--muted)}
.a6mt-row .sub{font-size:12px;color:var(--muted);line-height:1.5;margin-top:1px;word-break:keep-all}
.a6mt-st{font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:var(--panel3);white-space:nowrap;flex:none}
.a6mt-st.p{color:var(--green)}
.a6mt-st.f{color:var(--red)}
.a6mt-st.i{color:var(--blue)}
.a6mt-st.c{color:var(--gold)}
.a6mt-sum{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px;margin:2px 0 8px}
.a6mt-sum b{color:var(--gold)}
.a6mt-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 4px}
.a6mt-tabs button{font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--fg)}
.a6mt-tabs button.on{border-color:var(--gold);color:var(--gold)}
.a6mt-foot{position:sticky;bottom:-18px;margin:10px -2px -4px;padding:10px 2px calc(6px + env(safe-area-inset-bottom,0px));background:linear-gradient(to top,var(--panel) 72%,transparent)}
.a6mt-foot button{width:100%}
.a6mt-foot .tiny{margin-top:4px;text-align:center}
.a6mt-mini{display:flex;gap:8px;align-items:baseline;padding:5px 0;border-top:1px solid var(--line);font-size:13px;min-width:0}
.a6mt-mini:first-child{border-top:0}
.a6mt-mini span{color:var(--muted);font-size:12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.a6mt-more{width:100%;margin-top:8px}
.a6mt-old{font-size:12px;color:var(--muted);padding:8px 0 2px;border-top:1px dashed var(--line);line-height:1.5}
.a6mt-open{margin-top:2px;background:none;border:0;color:var(--blue);font-size:12px;text-decoration:underline;padding:2px 0;text-align:left}
`;
let cssDone = false;
function css() { if (cssDone || typeof document === "undefined") return; cssDone = true; if (document.getElementById("a6mt-css")) return; const st = document.createElement("style"); st.id = "a6mt-css"; st.textContent = CSS; document.head.appendChild(st); }

// ───────── 보드 칸 ─────────
function inboxCard(S) {
  const V = MT.inboxView(S, CS.mtHandle(S)); if (!V) return "";
  if (!V.man) return V.cards.length || V.gone.length ? `<div class="card a6desk a6cs"><h3><span>문의함</span><small>온 순서대로 자동으로 받는 중</small></h3>${V.cards.length ? `<div class="a6cs-one">자리를 기다리는 문의 ${V.cards.length}건</div>` : ""}<button class="a6mt-link" data-csm="auto:0">문의를 직접 골라 받기</button></div>`
    : `<div class="card a6desk a6cs"><h3><span>문의함</span><small>온 순서대로 자동으로 받는 중</small></h3><button class="a6mt-link" data-csm="auto:0">문의를 직접 골라 받기</button></div>`;
  const one = (c) => `<div class="a6mt-iq${c.back ? " back" : ""}">
    <div class="a6mt-iqh"><b>${esc(c.n)}</b><span>${esc(c.line)}</span><em>${esc(c.fN)} ${esc(c.tierN)} · ${won(c.fee)}</em></div>
    ${c.say ? `<div class="a6mt-say">${esc(c.say)}</div>` : ""}
    <div class="a6mt-chips">${c.back ? `<span class="gold">${c.back.yrs}년 만에 다시 온 멘티</span>` : ""}${c.by ? `<span class="gold">${esc(c.by)} 소개</span>` : ""}${c.chips.map(([t, k]) => `<span class="${k}">${esc(t)}</span>`).join("")}</div>
    <div class="a6mt-btns"><button class="btn sm gold" data-csm="take:${c.id}"${c.free ? "" : " disabled"}>${c.free ? "받기" : "자리 없음"}</button><button class="btn sm" data-csm="pass:${c.id}">다른 곳 권하기</button><span class="muted">${c.wait >= 2 ? "이번 달이 지나면 다른 곳으로 가요" : c.wait === 1 ? "한 달째 기다리는 중" : "이번 달 문의"}</span></div></div>`;
  const gone = V.gone.length ? `<div class="a6mt-gone">${V.gone.map((g) => `${esc(g.n)}님은 ${esc(g.j ? g.j + " " : "")}다른 컨설턴트에게 갔어요.`).join(" ")}</div>` : "";
  return `<div class="card a6desk a6cs"><h3><span>문의함</span><small>${V.cards.length}/${V.max}장</small></h3>
    ${V.cards.length ? V.cards.map(one).join("") : `<div class="a6cs-one">지금은 기다리는 문의가 없어요. 문의는 값과 평판을 따라 와요.</div>`}${gone}
    <div class="a6cs-one">받고 싶은 사람을 골라요. 석 달 안에 못 받으면 다른 곳으로 가요.</div><button class="a6mt-link" data-csm="auto:1">온 순서대로 자동으로 받기</button></div>`;
}
const stCls = (x) => (x.st === "재도전 준비 중" ? "c" : x.r > 0 ? "p" : x.r < 0 ? "f" : "i");
function listCard(S) {
  const V = MT.listView(S); if (!V || !V.cnt.all) return "";
  const top = V.rows.slice(0, 3).map((x) => `<div class="a6mt-mini"><b>${esc(x.n)}</b><span>${esc(x.line)}</span><i class="a6mt-st ${stCls(x)}" style="font-style:normal">${esc(x.st)}</i></div>`).join("");
  return `<div class="card a6desk a6cs"><h3><span>멘티 목록</span><small>${V.cnt.all}명 · 합격 ${V.cnt.p} · 불합격 ${V.cnt.f}${V.cnt.ing ? ` · 진행 ${V.cnt.ing}` : ""}</small></h3>
    ${top}<button class="btn sm" style="width:100%;margin-top:8px" data-csm="list">멘티 목록 열기${V.can && V.left ? " · 챙길 사람이 있어요" : ""}</button>
    <div class="a6cs-one">메시지 한 번에 ${V.per}명까지 챙겨요. 이번 달 ${V.left}번 남았어요.</div></div>`;
}
export function cards(S, g) { if (!ON || !MT.ready() || !S.cs?.open) return { inbox: "", list: "" }; css(); let inbox = "", list = ""; try { inbox = g >= 3 && S.cs.c2 ? inboxCard(S) : ""; list = listCard(S); } catch (e) { console.warn("[멘티 장부 화면]", e); } return { inbox, list }; }
export function tileBtn(S, k) {
  if (!ON || !MT.ready() || !S.cs?.mt) return ""; css();
  try {
    if (k === "kmong") { const n = MT.reviews(S, "km").n; return n ? `<button class="a6mt-open" data-csm="feed:km">후기 ${n}개 보기</button>` : ""; }
    if (k === "blog") { const n = MT.reviews(S, "bl").n, p = (S.cs.mt.po?.bl || []).length; return n || p ? `<button class="a6mt-open" data-csm="chan:blog">내 블로그 보기${n ? ` · 수기 ${n}` : ""}</button>` : ""; }
    if (k === "insta") return (S.cs.mt.po?.ig || []).length ? `<button class="a6mt-open" data-csm="chan:ig">내 계정 보기</button>` : "";
    if (k === "yt") return (S.cs.mt.po?.yt || []).length ? `<button class="a6mt-open" data-csm="chan:yt">내 채널 보기</button>` : "";
  } catch (e) { console.warn("[멘티 장부 화면]", e); }
  return "";
}

// ───────── 멘티 목록 창 ─────────
const UI = { kind: "", r: null, sel: new Set(), lim: 50 }; /* lim: 목록에 그리는 사람 수(처음 50명, [더 보기]로 50명씩) */
function listHtml(S) {
  const V = MT.listView(S, { kind: UI.kind || undefined, r: UI.r }); if (!V) return "";
  for (const id of [...UI.sel]) if (!V.rows.some((x) => x.id === id && x.care)) UI.sel.delete(id);
  const tab = (k, v, n, cur) => `<button data-mtf="${k}:${v}" class="${cur ? "on" : ""}">${n}</button>`;
  const tabs = `<div class="a6mt-tabs">${tab("kind", "", `전체 ${V.cnt.all}`, !UI.kind)}${V.cnt.new ? tab("kind", "new", `신입 ${V.cnt.new}`, UI.kind === "new") : ""}${V.cnt.move ? tab("kind", "move", `이직 ${V.cnt.move}`, UI.kind === "move") : ""}${V.cnt.pub ? tab("kind", "pub", `공기업 ${V.cnt.pub}`, UI.kind === "pub") : ""}</div>
    <div class="a6mt-tabs">${tab("r", "", "모두", UI.r === null)}${tab("r", "1", `합격 ${V.cnt.p}`, UI.r === 1)}${tab("r", "-1", `불합격 ${V.cnt.f}`, UI.r === -1)}${V.cnt.ing ? tab("r", "0", `진행 중 ${V.cnt.ing}`, UI.r === 0) : ""}</div>`;
  const row = (x) => `<label class="a6mt-row">${x.care ? `<input type="checkbox" data-mid="${x.id}"${UI.sel.has(x.id) ? " checked" : ""}>` : `<span class="bx"></span>`}
    <div class="tx"><div class="nm"><b>${esc(x.n)}</b><span>${esc(x.line)}</span></div><div class="sub">${esc(x.sub)}${x.care ? ` · <b class="${x.care === "re" ? "gold" : ""}">${x.care === "re" ? "다시 챙길 수 있어요" : "안부를 물을 수 있어요"}</b>` : x.wait > 0 ? ` · ${x.wait}달 뒤에 다시 챙길 수 있어요` : ""}</div></div>
    <span class="a6mt-st ${stCls(x)}">${esc(x.st)}</span></label>`;
  const n = UI.sel.size, no = V.left <= 0;
  return `<h2>멘티 목록 <button class="x" data-close>✕</button></h2>
    <div class="a6mt-sum"><span>합격 <b>${V.pass}</b></span><span>불합격 <b>${V.fail}</b></span><span>합격률 <b>${V.rate}%</b></span><span class="muted">장부에 적힌 사람 ${V.cnt.all}명</span></div>${tabs}
    <div>${V.rows.length ? V.rows.slice(0, UI.lim).map(row).join("") : `<div class="tiny muted" style="padding:10px 0">여기에 해당하는 멘티가 없어요.</div>`}</div>
    ${V.rows.length > UI.lim ? `<button class="btn sm a6mt-more" data-mtmore>더 보기 · ${Math.min(50, V.rows.length - UI.lim)}명 더(남은 ${V.rows.length - UI.lim}명)</button>` : ""}
    ${!UI.kind && UI.r === null && (V.old || V.kw) ? `<div class="a6mt-old">${[V.kw ? `아는 사람 손님 ${V.kw}명(인물 이야기에 남아 있어요)` : "", V.old ? `이름 없이 남은 옛 손님 ${V.old}명` : ""].filter(Boolean).join(" · ")}</div>` : ""}
    <div class="a6mt-foot"><button class="btn gold" data-mtcare${!n || no ? " disabled" : ""}>${no ? "이번 달은 다 챙겼어요" : n ? `고른 ${n}명에게 메시지 보내기 ⚡1` : `챙길 사람을 골라요(${V.per}명까지)`}</button>
      <div class="tiny muted">떨어진 멘티는 다음 공채에 다시 넣을 힘이 생기고, 붙은 멘티는 후기와 소개로 돌아와요. 이번 달 ${V.left}/${V.mo}번</div></div>`;
}
function listWin(S, api) {
  css(); const max = MT.BAL.care.per;
  const bind = (w) => {
    w.querySelectorAll("[data-mtf]").forEach((b) => b.onclick = () => { const [k, v] = b.dataset.mtf.split(":"); if (k === "kind") UI.kind = v; else UI.r = v === "" ? null : +v; UI.lim = 50; draw(false); });
    w.querySelectorAll("[data-mtmore]").forEach((b) => b.onclick = () => { UI.lim += 50; draw(true); });
    w.querySelectorAll("input[data-mid]").forEach((c) => c.onchange = () => { const id = +c.dataset.mid; if (c.checked) { if (UI.sel.size >= max) { c.checked = false; api.toast([], `한 번에 ${max}명까지 골라요`); return; } UI.sel.add(id); } else UI.sel.delete(id); draw(true); });
    w.querySelectorAll("[data-mtcare]").forEach((b) => b.onclick = () => { const ids = [...UI.sel]; if (!ids.length) return; UI.sel.clear(); api.closeWin(); api.doAct("cs_care", ids.join(",")); });
    w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { api.closeWin(); });
  };
  const draw = (keep) => {
    const html = listHtml(S); if (!html) { api.closeWin(); return; }
    const old = typeof document !== "undefined" ? document.querySelector("#modal .win[data-a6mt]") : null;
    if (old) { const top = keep ? old.scrollTop : 0; old.innerHTML = html; bind(old); old.scrollTop = top; return; }
    api.openWin(html, (w) => { const nw = w.querySelector(".win"); if (nw) nw.setAttribute("data-a6mt", "1"); bind(w); });
  };
  draw(false);
}

// ───────── 보드 단추 ─────────
export function click(S, key, api) {
  if (!ON) return; const [k, v] = String(key).split(":");
  if (k === "list") { UI.sel.clear(); UI.lim = 50; return listWin(S, api); }
  if (k === "feed") return FEED.feedWin(S, v, api);
  if (k === "chan") return FEED.chanWin(S, v, api);
  const r = CS.setPolicy(S, "mt:" + key); if (r?.msg) api.toast([], r.msg); api.save(); api.render();
}
// 시험 주소(-csmtwin_list · -csmtwin_km · -csmtwin_bl · -csmtwin_yt · -csmtwin_ig · -csmtwin_blog): 그 창을 바로 연다
export function demoWin(S, hash, api) { const m = /-csmtwin_(\w+)/.exec(String(hash || "")); if (!ON || !m) return false; const k = m[1]; click(S, k === "list" ? "list" : k === "km" || k === "bl" ? "feed:" + k : "chan:" + k, api); return true; }
