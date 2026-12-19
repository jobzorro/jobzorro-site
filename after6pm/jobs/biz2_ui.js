// 12-17 사업형 공통 카드(스위치 BIZ2_ON): 파티룸 지점 · 무인카페 매장 · 치킨집 매장에 에어씨앤씨 숙소 카드와 같은 모양
// — 낡음 막대 · 아랫줄(새 단장·바꾼 효과·이 자리 사정) · [손보기] [바꾸기] · 지금 넘기면 얼마 · [넘기기].
// 숫자는 엔진(engine/jobs/biz2.js) 그대로. 클래스는 에어씨앤씨 카드와 같은 a6bz- 를 쓴다(같은 모양. 사이트 공통 CSS 와 안 겹친다).
// 부르는 곳: ui.js roomCard(파티룸) · pgUcafe store(무인카페) · jobs/chicken_ui.js storeCard·storeCardBig(치킨). c 는 ui.js jctx() 문맥(S·esc·won·save·render·toast·openWin·closeWin).
// 버튼은 문서 전체에서 한 번만 붙인 클릭(잡기 단계)으로 받는다 → ui.js 의 bind 를 고치지 않아도 된다.
// 시험 주소: #auto18-pr-prone-bz2demo · #auto18-ucf-ucafe-ucst3-bz2demo(-bz2offer 면 '매장 넘겨받고 싶다는 연락') · #auto18-chicken-bz2demo
import * as BZ from "../engine/jobs/biz2.js";

const CSS = `
.a6bz{margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--panel2);border:1px solid var(--line)}
.a6bz-h{display:flex;align-items:center;gap:8px;font-size:13px}
.a6bz-h > b{white-space:nowrap}
.a6bz-bar{flex:1;min-width:60px;height:9px;border-radius:999px;background:rgba(127,127,127,.22);overflow:hidden}
.a6bz-bar i{display:block;height:100%;border-radius:999px;background:var(--green)}
.a6bz-bar i.mid{background:var(--gold)}
.a6bz-bar i.hi{background:var(--red)}
.a6bz-n{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12.5px}
.a6bz-sub{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6bz-sub b.up{color:var(--green)}
.a6bz-sub b.dn{color:var(--red)}
.a6bz-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.a6bz-sale{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:13px}
.a6bz-sale > span{flex:1;min-width:150px}
.a6bz-sale .v{color:var(--gold);font-weight:900}
.a6bz-pick{display:grid;gap:6px;margin-top:10px}
.a6bz-pick button{all:unset;box-sizing:border-box;cursor:pointer;display:block;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font-size:13px;line-height:1.45}
.a6bz-pick button[disabled]{opacity:.45;cursor:default}
.a6bz-pick button small{display:block;color:var(--muted);font-size:12px}
.a6bz-sum{margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--panel2);font-size:13px;line-height:1.55;word-break:keep-all}
`;
let cssDone = false, CTX = null, bound = false;
const css = () => { if (cssDone || typeof document === "undefined") return; cssDone = true; const el = document.createElement("style"); el.id = "a6b2-css"; el.textContent = CSS; document.head.appendChild(el); };
const JOB = { pr: "pr", ucafe: "uc", uc: "uc", chicken: "ch", ch: "ch" };
const list = (S, j) => (j === "pr" ? S.pr?.rooms : j === "uc" ? S.uc?.stores : S.chicken?.stores) || [];

// 카드 한 장(꺼져 있거나 문을 안 연 곳이면 빈 글)
export function card(c, job, x) {
  const j = JOB[job]; if (!BZ.on() || !x || !j) return "";
  if ((j === "pr" && x.status !== "open") || (j === "ch" && (x.months || 0) < 1)) return "";
  const k = BZ.card(c.S, j, x); if (!k) return "";
  css(); CTX = c; hook();
  const { esc, won } = c, lv = k.wear >= 70 ? "hi" : k.wear >= 40 ? "mid" : "", id = `${j}:${esc(x.id)}`;
  const sub = k.notes.map(([t, cl]) => (cl ? `<b class="${cl}">${esc(t)}</b>` : esc(t))).join(" · ");
  const S = k.sale, fixC = k.fix.costTxt || won(k.fix.cost);
  return `<div class="a6bz" data-a6b2="${id}">
    <div class="a6bz-h"><b>낡음</b><span class="a6bz-bar" role="meter" aria-label="낡음" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${k.wear}"><i class="${lv}" style="width:${Math.max(2, k.wear)}%"></i></span><span class="a6bz-n"><b class="${lv === "hi" ? "bad" : ""}">${k.wear}</b>/100${k.hit >= 1 ? ` · 매출 −${k.hit}%` : ""}</span></div>
    ${sub ? `<div class="a6bz-sub">${sub}</div>` : ""}
    <div class="a6bz-btns"><button class="btn sm" data-b2fix="${id}" ${k.fix.why ? `disabled title="${esc(k.fix.why)}"` : ""}>손보기 ${fixC}</button><button class="btn sm" data-b2swap="${id}" ${k.swap.why ? `disabled title="${esc(k.swap.why)}"` : ""}>${esc(k.swap.n)} ${won(k.swap.cost)}</button></div>
    <div class="a6bz-sale"><span>지금 넘기면 <b class="v">${won(S.total)}</b><span class="a6bz-sub" style="display:block;margin:0">${esc(S.detail)}</span></span><button class="btn sm danger" data-b2sell="${id}">${esc(S.lab)}</button></div>
  </div>`;
}

// 클릭: 문서 전체에 한 번(잡기 단계라 다른 버튼 처리가 전파를 막아도 받는다)
function hook() {
  if (bound || typeof document === "undefined") return; bound = true;
  document.addEventListener("click", (e) => {
    const b = e.target?.closest?.("[data-b2fix],[data-b2swap],[data-b2sell]"); if (!b || b.disabled || !CTX) return;
    e.stopPropagation(); e.preventDefault();
    const raw = b.dataset.b2fix || b.dataset.b2swap || b.dataset.b2sell, i = raw.indexOf(":"), j = raw.slice(0, i), id = raw.slice(i + 1);
    if (b.dataset.b2fix) fixWin(CTX, j, id); else if (b.dataset.b2swap) swapWin(CTX, j, id); else sellWin(CTX, j, id);
  }, true);
}
const one = (c, j, id) => list(c.S, j).find((x) => x.id === id);
const done = (c, r) => { c.closeWin(); c.toast(r.lines || [], r.msg); c.save(); c.render(); };

function fixWin(c, j, id) {
  const x = one(c, j, id); if (!x) return; const k = BZ.card(c.S, j, x), { esc, won } = c;
  c.openWin(`<h2>${esc(x.name)} 손볼까요? <button class="x" data-close>✕</button></h2><div class="a6bz-sum">${esc(k.fix.what)}<br>낡음 <b>${k.wear}</b> → 0 · 값 <b>${k.fix.costTxt ? esc(k.fix.costTxt) : won(k.fix.cost)}</b><br>${esc(k.fix.eff)}</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn gold grow" data-yes>손보기</button></div>`,
    (w) => w.querySelector("[data-yes]").onclick = () => done(c, BZ.fix(c.S, j, id)));
}
function swapWin(c, j, id) {
  const x = one(c, j, id); if (!x) return; const k = BZ.card(c.S, j, x), { esc, won } = c, pr = j === "pr";
  const row = (o) => `<button data-b2k="${esc(o.k)}" ${o.cur || o.lock ? "disabled" : ""}><b>${esc(o.n)}</b>${pr ? ` · ${won(o.cost)}` : ` · ${j === "uc" ? "잔 수" : "주문"} +${o.gain}%`}${o.cur ? " · 지금 쓰는 것" : o.lock ? "" : o.used ? (j === "ch" ? " · 전에 낸 메뉴" : " · 해 본 분위기") : ""}<small>${esc(o.lock || o.d)}</small></button>`;
  c.openWin(`<h2>${esc(x.name)} ${esc(k.swap.n)} <button class="x" data-close>✕</button></h2><div class="small muted">${esc(k.swap.head)}</div><div class="a6bz-pick">${k.swap.opts.map(row).join("")}</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button></div>`,
    (w) => w.querySelectorAll("[data-b2k]").forEach((el) => el.onclick = () => done(c, BZ.swap(c.S, j, id, el.dataset.b2k))));
}
function sellWin(c, j, id) {
  const x = one(c, j, id); if (!x) return; const k = BZ.card(c.S, j, x), S = k.sale, { esc, won } = c, shut = S.lab === "폐업";
  c.openWin(`<h2>${esc(x.name)} ${shut ? "폐업할까요?" : "넘길까요?"} <button class="x" data-close>✕</button></h2><div class="a6bz-sum">받는 돈 <b>${won(S.total)}</b><br>${esc(S.detail)}</div>${S.carry && !shut ? `<div class="small muted" style="margin-top:6px">${esc(S.carry)}</div>` : ""}<div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn danger grow" data-yes>${shut ? "폐업하기" : "넘기기"}</button></div>`,
    (w) => w.querySelector("[data-yes]").onclick = () => {
      const r = BZ.sell(c.S, j, id); c.closeWin(); c.save(); c.render(); if (!r.ok) return c.toast([], r.msg);
      c.openWin(`<h2>${r.closed ? `${BZ.NAME[j]}을 정리했다` : `${BZ.NAME[j]}을 넘겼다`} <button class="x" data-close>✕</button></h2><div class="a6bz-sum">${esc(r.sum || "")}<br>받은 돈 <b>${won(r.got || 0)}</b>${(r.lines || []).length ? `<br><span class="small muted">${r.lines.map(esc).join(" · ")}</span>` : ""}</div>${r.carry ? `<div class="small muted" style="margin-top:6px">${esc(r.carry)}</div>` : ""}<div class="row" style="margin-top:12px"><button class="btn gold grow" data-close>확인</button></div>`);
    });
}

// 시험 주소(ui.js): 첫 지점·매장을 낡은 몇 년 차로. 돌려준 장면(무인카페 -bz2offer)은 ui.js 가 띄운다
export function demo(S, h) {
  if (!BZ.on() || !h.includes("-bz2demo")) return null;
  const j = /-pr(one|n\d)/.test(h) || /[-_]pr(\b|$)/.test(h) ? "pr" : /ucafe/.test(h) ? "uc" : /chicken/.test(h) ? "ch" : null; if (!j) return null;
  S.cash = Math.max(S.cash, 6000); return BZ.demo(S, j, h.includes("-bz2offer"));
}
export const on = () => BZ.on();
