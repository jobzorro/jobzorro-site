// 12-01 에어씨앤씨 보드 단계화 화면(스위치 AB_STAGE_ON). ui.js pgAirbnb 가 부른다. 바이브·세차 단계 보드와 같은 꼴:
// 열린 칸만 보이고, 맨 아래 "다음 단계까지"(막대 + 채울 것 + 🔒 다음에 열릴 칸 이름). 숫자는 엔진 그대로, 칸을 숨기기만 한다.
// 예전 저장에서 이미 쓰는 것(성수기 가격을 고름 · 후기 이벤트 · 광고 단계를 정함 · 코호스트)은 단계와 상관없이 보인다.
// 전용 클래스는 a6ab- 로 시작(사이트 공통과 겹치지 않게)
import * as ABS from "../engine/jobs/abnb_stage.js";

const CSS = `
.a6ab-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;margin-left:6px;vertical-align:middle;white-space:nowrap}
.a6ab-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6ab-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6ab-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.a6ab-items b.ok{color:var(--green)}
.a6ab-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.a6ab-h > span{flex:1;min-width:0}
.a6ab-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:baseline;font-size:12.5px;padding:5px 8px;border-radius:8px;background:var(--panel2);margin-top:4px}
.a6ab-row > span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
function css() { if (typeof document === "undefined" || document.getElementById("a6ab-css")) return; const st = document.createElement("style"); st.id = "a6ab-css"; st.textContent = CSS; document.head.appendChild(st); }

// 이번 그림에서 보일 칸. 스위치가 꺼져 있으면 지금 라이브와 같다(다 보이고 새 칸 없음)
export function gate(S) {
  const A = S.ab;
  if (!ABS.on()) return { on: false, g: 4, ops: true, ad: true, deck: false };
  css(); const g = ABS.stageOf(S);
  return { on: true, g, ops: g >= 2 || !!A.peakSet || (A.revEv || "none") !== "none" || (A.clean || "self") !== "self" /* 12-05 청소 방식을 바꾼 판은 1단계에도 '청소·손님·이웃' 칸이 보여야 되돌린다 */, ad: g >= 2 || A.ad != null, deck: g >= 4 };
}
// '새로' 표시(누르면 사라진다)
export const nw = (S, k) => (ABS.on() && S.ab.stg?.nw?.[k] ? `<span class="a6ab-new" data-a6abnew="${k}">새로</span>` : "");
// 4단계: 숙소 성적표(모든 숙소 한눈에 + 코호스트가 굴린 최근 6달 평균)
export function deckCard(c) {
  const { S, esc, won } = c, A = S.ab; if (!A.units.length) return "";
  const rows = A.units.map((u) => { const L = u.last, p = L ? L.rev - L.cost : null; return `<div class="a6ab-row"><span>${esc(String(u.name || ""))}</span><span class="muted">${L ? `${Math.round(L.occ * 100)}% · ★${u.rating.toFixed(2)}` : "대기"}</span><b class="${p == null ? "muted" : p >= 0 ? "good" : "bad"}">${p == null ? "-" : won(p)}</b></div>`; }).join("");
  const sum = A.units.reduce((a, u) => a + (u.last ? u.last.rev - u.last.cost : 0), 0);
  return `<div class="card"><div class="a6ab-h"><span><b>숙소 성적표</b>${nw(S, "deck")}</span><span class="tiny muted" style="flex:0 1 auto">지난달 합계 <b class="${sum >= 0 ? "good" : "bad"}">${won(sum)}</b></span></div>${rows}<div class="a6ab-one">예약률 · 별점 · 지난달 순익. ${A.cohost ? `코호스트가 굴린 최근 6달 평균 ${won(Math.round(passiveOf(A)))}.` : ""}</div></div>`;
}
const passiveOf = (A) => { const h = A.hist.slice(-6); return h.length ? Math.max(0, h.reduce((a, b) => a + b, 0) / h.length) : 0; }; // abnb.js passive() 와 같은 셈
// 맨 아래 "다음 단계까지"
export function nextCard(c) {
  if (!ABS.on()) return ""; const { S, esc, meter } = c, X = ABS.next(S), N = X.next;
  return `<div class="card"><div class="a6ab-h"><span><b>${N ? `다음 단계: ${esc(N.name)}` : "끝 단계예요"}</b></span><span class="tiny muted" style="flex:0 1 auto">지금 ${X.g}단계 · ${esc(X.name)}</span></div>
    ${N ? `${meter(X.pct, 100, "var(--gold)")}<div class="a6ab-items">${N.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now}/${x.need}</b></span>`).join("")}</div><div>${N.locks.map((n) => `<span class="a6ab-lock">🔒 ${esc(n)}</span>`).join("")}</div>`
      : `<div class="a6ab-one">열 수 있는 칸은 다 열었어요. 숙소를 늘릴지, 정리할지는 내가 정해요.</div>`}</div>`;
}
export function bind(c) {
  if (typeof document === "undefined" || !ABS.on()) return;
  document.querySelectorAll("#app [data-a6abnew]").forEach((b) => { const el = (b.dataset.a6abnew === "tabs" && document.querySelector("#app .prtabs")) || b.closest("details, .card, .acts") || b; el.addEventListener("pointerdown", () => { ABS.seen(c.S, b.dataset.a6abnew); b.remove(); c.save(); }, { once: true }); });
}
// 시험 주소: #auto18-abnb-airbnb-abst1 ~ -abst4 (그 단계 상태로 맞춘다), -abul 을 더 붙이면 해금 장면부터. 돌려준 장면을 ui.js 가 띄운다
export function demo(S, g, unlock, mk) { // mk(rk): 숙소가 모자라면 시험용으로 하나 계약한다(ui.js 가 넘긴다)
  const A = S.ab; if (!ABS.on() || !A) return null;
  for (const rk of ["hongdae", "jongno", "seongsu"].slice(A.units.length, g >= 4 ? ABS.U4 : g >= 3 ? 2 : 1)) mk?.(rk); // 12-05 4단계는 숙소 3채
  if (!A.units.length) return null;
  for (const u of A.units) if (!u.last) u.last = { occ: 0.62, rev: 260, cost: 190, nights: 19, foreign: 70, stays: 7 }; // 시험 화면용 지난달 숫자
  if (g <= 2) { A.units = A.units.slice(0, 1); A.cohost = false; }
  if (g >= 3 && A.units.length < (g >= 4 ? ABS.U4 : 2)) return null;
  if (g === 3) A.cohost = false;
  if (g === 4) A.cohost = true;
  if (g === 1) { const u = A.units[0]; u.regT = null; u.boomOff = false; u.reviews = Math.min(u.reviews || 0, 2); A.peakSet = false; A.revEv = "none"; delete A.ad; }
  if (g >= 2) for (const u of A.units) { u.regT = null; u.reviews = Math.max(u.reviews || 0, 6); }
  return ABS.stageTest(S, g, unlock);
}
