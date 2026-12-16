// 12-16 무인카페 진열 구성 · 점검 갈래 · 관리 대행 부탁 · 상권 지도 화면(스위치 UC_SHELF_ON). ui.js pgUcafe 가 부른다. 엔진은 engine/ucafe_shelf.js(UC.SH).
// 점수는 보여 주지 않는다. 보이는 것은 팔린 수 · 남은 수 · 빈 날 · 놓인 달 수 · 흔적 글뿐이다. 지도에는 이미 일어난 일과 지금 값만 적는다(뜰 동네 · 생길 가게 · 다음 조건은 적지 않는다).
// 전용 클래스는 ucsh- 로 시작(사이트 공통 · 단계 화면 uc- 와 겹치지 않게)
import * as UC from "../engine/ucafe.js";
import * as D from "../engine/defs.js";
import * as SYN from "../engine/syn.js";
import { MAP } from "../map_data.js";

const SH = UC.SH;
const CSS = `
.ucsh-box{margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--panel2)}
.ucsh-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px}
.ucsh-h > b{flex:0 0 auto}
.ucsh-h > .ucsh-sp{flex:1}
.ucsh-g{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;font-size:12.5px;margin-top:4px;align-items:baseline}
.ucsh-g > span:nth-child(odd){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ucsh-k{font-size:11.5px;color:var(--muted);margin-top:6px}
.ucsh-clue{font-size:12px;line-height:1.5;margin-top:6px;padding-left:8px;border-left:2px solid var(--gold);word-break:keep-all}
.ucsh-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}
.ucsh-ask{display:flex;gap:4px;flex-wrap:wrap}
.ucsh-ask button.on{border-color:var(--gold);color:var(--gold);font-weight:800}
.ucsh-map{position:relative;width:100%;max-width:360px;margin:6px auto 0;aspect-ratio:${MAP.w || 2}/${MAP.h || 3};background-size:cover;background-position:center;border-radius:10px;overflow:hidden;background-color:var(--panel2)}
.ucsh-pin{position:absolute;transform:translate(-50%,-100%);font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--text);white-space:nowrap;cursor:pointer}
.ucsh-pin.mine{background:var(--gold);color:#1a1208;border-color:var(--gold)}
.ucsh-pin.past{opacity:.55}
.ucsh-pin.none{opacity:.8;font-weight:600}
.ucsh-cmp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.ucsh-cmp > div{padding:8px;border-radius:8px;background:var(--panel2);font-size:12.5px;line-height:1.6;word-break:keep-all}
.ucsh-pick{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.ucsh-pick button{text-align:left}
`;
function css() { if (typeof document === "undefined" || document.getElementById("ucsh-css")) return; const st = document.createElement("style"); st.id = "ucsh-css"; st.textContent = CSS; document.head.appendChild(st); }
const on = () => !!SH?.on?.();
const num = (n) => Math.round(n || 0).toLocaleString("ko-KR");
const ymOf = (S, t) => { const k = S.year * 12 + (S.cal - 1) - (S.t - t); return `${Math.floor(k / 12)}년 ${(((k % 12) + 12) % 12) + 1}월`; };
const dur = (m) => (Math.floor(m / 12) ? `${Math.floor(m / 12)}년 ` : "") + `${m % 12}달`;
const ageTxt = (a) => (a >= 2 ? ` · ${a}달째` : a === 1 ? " · 처음 놓음" : "");
const PIN = { apt: "home", univ: "univ", office: "office", academy: "library", newtown: "newtown" }; // web/map_data.js 핀 자리
const mapSeason = (S) => (S.cal === 12 ? "xmas" : S.cal <= 2 ? "winter" : S.cal <= 5 ? "spring" : S.cal <= 8 ? "summer" : "fall");

// 매장 카드의 점검 단추: 직접이면 셋(청소 · 기계 · 진열), 대행 중이면 '들러 보기' 하나(진열 · 흔적)
export function focusBtns(c, st) {
  if (!on()) return ""; const U = c.S.uc;
  if (U.agent) return `<button class="btn sm" data-act="uc_check" data-arg="${st.id}:shelf">들러 보기 ⚡1</button>`;
  return ["clean", "mach", "shelf"].map((a) => `<button class="btn sm" data-act="uc_check" data-arg="${st.id}:${a}">${SH.ARM_N[a].replace(" 점검", "")} ⚡1</button>`).join("");
}
// 매장 카드 안 진열 칸: 지난달 팔린 수 · 남은 수 · 흔적 · 바꾸기 단추
export function shelfBox(c, st) {
  if (!on() || !st) return ""; css(); const { S, esc } = c, V = SH.view(S, st); if (!V) return "";
  const L = st.last, line = (x) => {
    const r = x.k === "D" ? (x.sold == null ? "-" : `${num(x.sold)}잔`) : x.sold == null ? "-" : x.empty ? `${num(x.sold)}개 팔림` : `${num(x.sold)}개 팔림 · ${num(x.left)}개 남음`;
    const tag = [x.empty ? `<b class="bad">다 팔림 · ${SH.daysTxt(x.empty)} 빈 칸</b>` : "", x.waste ? `<span class="muted">버림 ${num(x.waste)}개</span>` : "", x.copied ? `<span class="muted">옆 가게도 놓음</span>` : ""].filter(Boolean).join(" · ");
    return `<span>${esc(x.n)}<span class="muted">${ageTxt(x.age)}</span></span><span>${r}${tag ? " · " + tag : ""}</span>`; };
  const g = (k) => (V[k].length ? `<div class="ucsh-k">${SH.KIND_N[k]} ${V[k].length}칸</div><div class="ucsh-g">${k === "D" ? `<span>아메리카노 <span class="muted">· 늘 첫 칸</span></span><span>${V.am == null ? "-" : num(V.am) + "잔"}</span>` : ""}${V[k].map(line).join("")}</div>` : "");
  const clues = V.clues.filter((x) => S.t - x.t <= 6).slice(0, 2).map((x) => `<div class="ucsh-clue"><span class="muted">흔적 · ${ymOf(S, x.t)}</span> ${esc(x.text)}</div>`).join("");
  const sw = V.left.n > 0 ? `<button class="btn sm gold" data-ucshw="${st.id}">칸 바꾸기 (${V.left.n}칸)</button>` : "";
  const agentTip = S.uc.agent && V.left.ag > 0 ? `<div class="tiny gold" style="margin-top:6px">철이 바뀌었다. 대행에게 진열표를 보낼 수 있다(매장마다 두 칸)</div>` : "";
  const money = L && (L.sn != null || L.ws != null) ? `<span class="tiny muted">간식 판매 ${c.won(L.sn || 0)} · 버린 것 ${c.won(L.ws || 0)}</span>` : V.rt == null ? `<span class="tiny muted">다음 달부터 팔린 수가 보여요</span>` : "";
  return `<div class="ucsh-box"><div class="ucsh-h"><b>진열</b>${money}<span class="ucsh-sp"></span>${sw}</div>${g("D")}${g("S")}${g("C")}${clues}${agentTip}</div>`;
}
// 보드: 직접이면 '지난달처럼', 대행 중이면 '이번 달 부탁'
export function boardRow(c) {
  if (!on()) return ""; css(); const { S } = c, U = S.uc; if (!U.stores.length) return "";
  if (U.agent) { const k = SH.askOf(U);
    return `<div class="card"><div class="ucsh-h"><b>이번 달 부탁</b><span class="tiny muted">관리 대행이 매장마다 하는 일 하나. 효과는 내가 직접 할 때보다 작아요</span></div>
      <div class="ucsh-ask" style="margin-top:6px">${["clean", "mach", "shelf"].map((a) => `<button class="btn sm${a === k ? " on" : ""}" data-ucask="${a}">${SH.ARM_N[a].replace(" 점검", "")}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">${k === "clean" ? "청소: 별점이 조금 더 올라요" : k === "mach" ? "기계: 잔 수가 조금 늘고 고장이 덜 나요" : "진열: 석 달에 한 번, 가장 많이 남은 칸 하나를 무난한 것으로 바꿔 놓아요"}</div></div>`; }
  const P = SH.lastPlan(S); if (!P.length) return "";
  const by = {}; for (const [sid, a] of P) { const nm = String(U.stores.find((x) => x.id === sid)?.name || "").split(" ")[0]; (by[nm] = by[nm] || {})[a] = (by[nm][a] || 0) + 1; }
  const sum = Object.entries(by).map(([nm, o]) => `${nm} ${Object.entries(o).map(([a, n]) => `${SH.ARM_N[a].replace(" 점검", "")} ${n}`).join(" · ")}`).join(" / ");
  return `<div class="ucsh-row"><button class="btn sm" data-ucsame="1">지난달처럼 ⚡${P.length}</button><span class="tiny muted">${c.esc(sum)}</span></div>`;
}
// 상권 지도: 매장이 두 곳이 되거나 처음 매장을 넘긴 달부터
export function mapCard(c) {
  if (!on() || !SH.mapOn(c.S)) return ""; css(); const { S, esc, won } = c, U = S.uc, FM = U.fmap || [];
  const file = MAP.files?.[mapSeason(S)] || "";
  const pins = Object.keys(D.UC_AREAS).map((ak) => {
    const p = MAP.pins?.[PIN[ak]]; if (!p) return "";
    const mine = U.stores.filter((x) => x.ak === ak), past = FM.filter((x) => x.ak === ak);
    const cls = mine.length ? "mine" : past.length ? "past" : "none", lab = mine.length ? mine.map((x) => String(x.name).split(" ")[0]).join("·") : D.UC_AREAS[ak].n.replace(" 단지 상가", "").replace(" 1층", "");
    return `<button type="button" class="ucsh-pin ${cls}" style="left:${p[0]}%;top:${p[1]}%" data-ucpin="${ak}">${mine.length ? "☕ " : ""}${esc(lab)}</button>`; }).join("");
  const oldN = Math.max(0, (U.moves || 0) - FM.length);
  return `<div class="card"><div class="ucsh-h"><b>동네 지도</b><span class="tiny muted">핀을 누르면 그 동네 기록</span></div>
    <div class="ucsh-map" style="background-image:url(${file})">${pins}</div>
    <div class="tiny muted" style="margin-top:6px">지나온 자리 <b>${FM.length + oldN}곳</b>${oldN && FM.length ? `(그 전에 넘긴 매장 ${oldN}곳 포함)` : oldN ? `(그 전에 넘긴 매장 ${oldN}곳)` : ""} · 받은 권리금 합계 <b>${won(Math.max(0, U.keySum || 0))}</b></div></div>`;
}
function pinHtml(c, ak) {
  const { S, esc, won } = c, U = S.uc, A = D.UC_AREAS[ak], FM = (U.fmap || []).filter((x) => x.ak === ak), mine = U.stores.filter((x) => x.ak === ak);
  const best = Object.entries(U.best?.[ak] || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => SH.item(id)?.n).filter(Boolean);
  const wait = UC.leftWait(S, ak), lst = (U.listings || []).filter((l) => l.ak === ak).sort((a, b) => a.rent - b.rent)[0];
  const rows = [];
  for (const st of mine) { const q = UC.saleQuote(S, st); rows.push(`<div><b>이 매장 · ${esc(st.name)}</b><br>최근 6달 평균 이익 <b class="${UC.avg6(st) >= 0 ? "good" : "bad"}">${won(Math.round(UC.avg6(st)))}</b><br>지금 넘기면 받는 돈 ${won(q.total)}<br>문 연 뒤 생긴 경쟁 ${UC.rivalN(st)}곳 · ★${(st.rating || 0).toFixed(2)}</div>`); }
  const sl = lst ? (() => { const fake = { size: lst.size, id: "_", ak }, N = SH.slots(S, fake); return `<div><b>보던 자리 · ${lst.size}평</b><br>월세 ${won(lst.rent)} · 경쟁 ${lst.comp}곳<br>진열 칸 음료 ${N.D} · 간식 ${N.S} · 냉장 ${N.C}</div>`; })() : "";
  const past = FM.map((x) => { const m = Math.max(1, x.t1 - x.t0); return `<div class="ucsh-k">넘긴 자리 · ${esc(x.n)}</div><div class="small">${ymOf(S, x.t0)}~${ymOf(S, x.t1)} · ${dur(m)} · 그 자리에서 번 돈 <b>${won(x.cum)}</b> · ${x.key >= 0 ? `권리금 ${won(x.key)}` : `철거비 ${won(-x.key)}`}<br>그때 달 평균 이익 ${won(Math.round(x.cum / m))} · 있는 동안 옆에 생긴 가게 ${x.rv}곳${x.top?.length ? ` · 잘 나갔던 것 ${x.top.map((id) => SH.item(id)?.n).filter(Boolean).join(" · ")}` : ""}</div>`; }).join("");
  const lastT = FM.reduce((a, x) => Math.max(a, x.t1), -1);
  const btn = wait > 0 ? `<div class="tiny muted" style="margin-top:8px">넘긴 지 ${lastT >= 0 ? S.t - lastT : UC.UC_CH.sale.block - wait}달</div>` : `<div class="row" style="margin-top:10px"><button class="btn sm" data-act="uc_search" data-arg="${ak}">${esc(A.n)} 자리 보기 ⚡1</button></div>`;
  return `<h2>${esc(A.n)} <button class="x" data-close>✕</button></h2>
    <div class="small muted">${esc(D.UC_SHELF?.areaRead?.[ak] || A.tip || "")} · 월세 ${A.rent[0]}~${A.rent[1]}만(10평) · 손님 값 민감도 ${UC.UC_PRICE.on ? UC.elLabel(UC.UC_PRICE.el[ak] ?? UC.UC_PRICE.def) : "보통"}</div>
    ${rows.length || sl ? `<div class="ucsh-cmp">${rows.join("")}${sl}</div>` : ""}
    ${best.length ? `<div class="ucsh-k">이 동네에서 잘 나갔던 것(놓아 본 것만)</div><div class="small">${best.map(esc).join(" · ")}</div>` : ""}
    ${past}${FM.length ? `<div class="tiny muted" style="margin-top:6px">단골은 가게마다 달라요. 그때 잘 나갔던 것은 참고만.</div>` : ""}
    ${mine.length ? "" : btn}`;
}
// 칸 바꾸기 창: 칸을 고르면 같은 종류에서 놓을 수 있는 것이 나온다
function swapHtml(c, sid, pk) {
  const { S, esc } = c, st = S.uc.stores.find((x) => x.id === sid); if (!st) return "";
  const V = SH.view(S, st), clue = V.clues.find((x) => x.t === S.t);
  const head = `<h2>${esc(st.name)} 진열 바꾸기 <button class="x" data-close>✕</button></h2><div class="small">이번 달 바꿀 수 있는 칸 <b class="gold">${V.left.n}</b>${V.left.ag ? ` <span class="tiny muted">(대행 진열표 ${V.left.ag})</span>` : ""}</div>${clue ? `<div class="ucsh-clue">흔적: ${esc(clue.text)}</div>` : ""}`;
  if (!pk) {
    const b = (x) => `<button class="btn" data-ucslot="${x.k}:${x.i}" ${V.left.n > 0 ? "" : "disabled"}><b>${esc(x.n)}</b> <span class="tiny muted">${SH.KIND_N[x.k]}${x.sold != null ? ` · 지난달 ${num(x.sold)}${x.k === "D" ? "잔" : `개 팔림 · ${num(x.left)}개 남음`}` : ""}${ageTxt(x.age)}</span></button>`;
    return `${head}<div class="ucsh-k">바꿀 칸을 고르세요</div><div class="ucsh-pick">${[...V.D, ...V.S, ...V.C].map(b).join("")}</div>`;
  }
  const [k, i] = pk.split(":"), cur = st.sh[k]?.[+i], best = st.shB || {}, ar = S.uc.best?.[st.ak] || {};
  const cand = SH.candidates(S, st, k).map((id) => `<button class="btn" data-ucput="${k}:${i}:${id}"><b>${esc(SH.item(id).n)}</b> <span class="tiny muted">${k === "D" ? "음료" : `${num(Math.round(SH.item(id).p * SYN.pi(S) / 100) * 100)}원`}${best[id] ? ` · 이 매장 한 달 최고 ${num(best[id])}${k === "D" ? "잔" : "개"}` : ar[id] ? ` · 이 동네 한 달 최고 ${num(ar[id])}${k === "D" ? "잔" : "개"}` : " · 처음 놓아 봄"}</span></button>`).join("");
  return `${head}<div class="ucsh-k">${esc(SH.item(cur)?.n || "")} 자리에 놓을 것</div><div class="ucsh-pick">${cand || '<div class="tiny muted">더 놓을 수 있는 것이 없어요</div>'}<button class="btn" data-ucslot="">← 칸 다시 고르기</button></div>`;
}
export function swapWin(c, sid, pk) {
  css(); c.openWin(swapHtml(c, sid, pk), (w) => {
    w.querySelectorAll("[data-ucslot]").forEach((b) => b.onclick = () => swapWin(c, sid, b.dataset.ucslot || null));
    w.querySelectorAll("[data-ucput]").forEach((b) => b.onclick = () => { const [k, i, id] = b.dataset.ucput.split(":"); const r = SH.swap(c.S, sid, k, +i, id); c.toast([], r.msg); c.save(); c.render(); const st = c.S.uc.stores.find((x) => x.id === sid); if (r.ok && st && SH.swapsLeft(c.S, st).n > 0) swapWin(c, sid); else if (r.ok) c.closeWin(); });
  });
}
export function bind(c) {
  if (typeof document === "undefined" || !on()) return;
  const q = (sel, f) => document.querySelectorAll("#app " + sel).forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); f(el); }));
  q("[data-ucshw]", (el) => swapWin(c, el.dataset.ucshw));
  q("[data-ucask]", (el) => { const r = SH.setAsk(c.S, el.dataset.ucask); if (r.ok) c.toast([], r.msg); c.save(); c.render(); });
  q("[data-ucpin]", (el) => { css(); c.openWin(pinHtml(c, el.dataset.ucpin), (w) => w.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => { c.closeWin(); c.doAct(b.dataset.act, b.dataset.arg); })); });
  q("[data-ucsame]", () => { // 지난달 고른 갈래를 그대로. 행동력이 모자라거나 장면이 뜨면 거기서 멈춘다
    const S = c.S, lines = []; let n = 0, last = null;
    for (const [sid, a] of SH.lastPlan(S)) { const arg = sid + ":" + a; if (S.pending || c.E.canAct(S, "uc_check", arg)) break; const r = c.E.act(S, "uc_check", arg); if (!r.ok) break; n++; last = r; lines.push(...(r.lines || []).filter((l) => /점검|흔적/.test(l))); }
    if (!n) { c.toast([], "행동력이 모자라요"); return; }
    c.after({ ...last, lines: lines.slice(-8), msg: `지난달처럼 점검 ${n}번` });
  });
}
