// 12-17 에어씨앤씨 사업형 화면(스위치 AB_BIZ_ON): 숙소 카드에 낡음 막대 · 옆 숙소 · 손보기 · 바꾸기 · 지금 넘기면 얼마 · 넘기기.
// ui.js pgAirbnb 의 숙소 카드가 card() 를 꽂고, bind() 가 버튼을 붙인다. 숫자는 엔진(engine/jobs/abnb_biz.js) 그대로.
// 전용 클래스는 a6bz- 로 시작(사이트 공통과 겹치지 않게).
// 시험 주소: #auto18-abnb-airbnb-abzdemo (낡은 숙소·옆 숙소·테마가 붙은 카드) · -abzoffer 를 더 붙이면 '숙소 넘겨받고 싶다는 연락' 장면
import * as BZ from "../engine/jobs/abnb_biz.js";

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
let cssDone = false;
const css = () => { if (cssDone || typeof document === "undefined") return; cssDone = true; const el = document.createElement("style"); el.id = "a6bz-css"; el.textContent = CSS; document.head.appendChild(el); };

export function card(c, u) {
  if (!BZ.on() || !u || u.regT != null) return "";
  css();
  const { S, esc, won } = c, k = BZ.card(S, u), lv = k.wear >= 70 ? "hi" : k.wear >= 40 ? "mid" : "";
  const sub = [
    k.fixing ? "<b class=\"dn\">손보는 중</b> · 이번 달 예약 절반" : "",
    !k.fixing && k.freshLeft ? `<b class="up">새 단장</b> ${k.freshLeft}달 남음 · 예약 +${Math.round(BZ.AB_BIZ.fix.freshOcc * 100)}%` : "",
    k.thmLeft ? `<b class="up">테마 '${esc(k.cur || "")}'</b> ${k.thmLeft}달 남음 · 예약 +${k.thmX}%` : k.cur ? `테마 '${esc(k.cur)}'` : "",
    k.riv ? `문 연 뒤 같은 골목에 숙소 <b class="dn">+${k.riv}곳</b> · 예약 −${k.rivPct}%` : "",
    k.mk ? `동네 공유숙박이 늘어 예약 −${k.mk}%` : "",
  ].filter(Boolean).join(" · ");
  const q = k.q, sale = q.key > 0 ? `<span>지금 넘기면 <b class="v">${won(q.total)}</b><span class="a6bz-sub" style="display:block;margin:0">보증금 ${won(q.dep)} + 권리금 ${won(q.key)}(최근 6달 평균 이익 ${won(q.avg)} × ${q.mo}달${q.ill ? " × 미등록 0.6" : ""})</span></span>`
    : `<span>지금 넘기면 <b class="v">${won(q.total)}</b><span class="a6bz-sub" style="display:block;margin:0">보증금만 · 권리금 없음(${esc(q.why || "")})</span></span>`;
  return `<div class="a6bz" data-a6bz="${esc(u.id)}">
    <div class="a6bz-h"><b>낡음</b><span class="a6bz-bar" role="meter" aria-label="낡음" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${k.wear}"><i class="${lv}" style="width:${Math.max(2, k.wear)}%"></i></span><span class="a6bz-n"><b class="${lv === "hi" ? "bad" : ""}">${k.wear}</b>/100${k.hit >= 1 ? ` · 매출 −${k.hit}%` : ""}</span></div>
    ${sub ? `<div class="a6bz-sub">${sub}</div>` : ""}
    <div class="a6bz-btns"><button class="btn sm" data-abzfix="${esc(u.id)}" ${k.fixWhy ? `disabled title="${esc(k.fixWhy)}"` : ""}>손보기 ${won(k.fix)}</button><button class="btn sm" data-abzthm="${esc(u.id)}" ${k.thmWhy ? `disabled title="${esc(k.thmWhy)}"` : ""}>테마 바꾸기 ${won(k.thm)}</button></div>
    <div class="a6bz-sale">${sale}<button class="btn sm danger" data-abzsell="${esc(u.id)}">넘기기</button></div>
  </div>`;
}

export function bind(c) {
  if (typeof document === "undefined" || !BZ.on()) return;
  const { S, save, render, toast, openWin, closeWin, won, esc } = c, U = (id) => S.ab.units.find((x) => x.id === id), done = (r) => { closeWin(); toast(r.lines || [], r.msg); save(); render(); };
  document.querySelectorAll("#app [data-abzfix]").forEach((b) => b.onclick = () => {
    const u = U(b.dataset.abzfix); if (!u) return; const k = BZ.card(S, u);
    openWin(`<h2>${esc(u.name)} 손볼까요? <button class="x" data-close>✕</button></h2><div class="a6bz-sum">도배·욕실 실리콘·매트리스·침구를 새로 해요.<br>낡음 <b>${k.wear}</b> → 0 · 값 <b>${won(k.fix)}</b><br>이번 달은 공사로 예약이 절반, 끝나면 ${BZ.AB_BIZ.fix.fresh}달 동안 '새 단장'으로 예약 +${Math.round(BZ.AB_BIZ.fix.freshOcc * 100)}%.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn gold grow" data-yes>손보기</button></div>`,
      (w) => w.querySelector("[data-yes]").onclick = () => done(BZ.fix(S, u.id)));
  });
  document.querySelectorAll("#app [data-abzthm]").forEach((b) => b.onclick = () => {
    const u = U(b.dataset.abzthm); if (!u) return; const k = BZ.card(S, u);
    openWin(`<h2>${esc(u.name)} 테마 바꾸기 <button class="x" data-close>✕</button></h2><div class="small muted">소품·조명·침구 색을 바꾸고 사진을 다시 찍어요. 값 <b>${won(k.thm)}</b> · ${BZ.AB_BIZ.thm.mo}달 동안 예약이 더 차요. 전에 해 본 테마는 덜 들어요.</div>
      <div class="a6bz-pick">${k.themes.map((t) => `<button data-th="${t.k}" ${t.cur ? "disabled" : ""}><b>${esc(t.n)}</b> · 예약 +${t.gain}%${t.cur ? " · 지금 테마" : t.used ? " · 해 본 테마" : ""}<small>${esc(t.d)}</small></button>`).join("")}</div>
      <div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button></div>`,
      (w) => w.querySelectorAll("[data-th]").forEach((x) => x.onclick = () => done(BZ.theme(S, u.id, x.dataset.th))));
  });
  document.querySelectorAll("#app [data-abzsell]").forEach((b) => b.onclick = () => {
    const u = U(b.dataset.abzsell); if (!u) return; const q = BZ.quote(S, u), y = Math.floor((u.months || 0) / 12), m = (u.months || 0) % 12;
    openWin(`<h2>${esc(u.name)} 넘길까요? <button class="x" data-close>✕</button></h2><div class="a6bz-sum">받는 돈 <b>${won(q.total)}</b> = 보증금 ${won(q.dep)}${q.key > 0 ? ` + 권리금 ${won(q.key)}` : " (권리금 없음)"}<br>${y ? `${y}년 ` : ""}${m}달 운영 · 손님 ${(u.stays || 0).toLocaleString()}팀 · 그동안 남긴 돈 ${won(Math.round(u.cum || 0))}</div><div class="small muted" style="margin-top:6px">가구·계정·후기는 인수자에게 넘어가요. 세팅비는 돌려받지 않아요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn danger grow" data-yes>넘기기</button></div>`,
      (w) => w.querySelector("[data-yes]").onclick = () => { const r = BZ.sell(S, u.id); closeWin(); save(); render(); openWin(`<h2>${q.key > 0 ? "숙소를 넘겼다" : "숙소를 정리했다"} <button class="x" data-close>✕</button></h2><div class="a6bz-sum">${esc(r.sum || "")}<br>받은 돈 <b>${won((r.dep || 0) + (r.key || 0))}</b></div><div class="row" style="margin-top:12px"><button class="btn gold grow" data-close>확인</button></div>`); });
  });
}

// 시험 주소용: 숙소 하나를 낡고 옆 숙소가 생긴 몇 년 차로 맞춘다. offer 면 '넘겨받고 싶다는 연락' 장면을 돌려준다
export function demo(S, offer, mk) {
  if (!BZ.on() || !S.ab) return null;
  if (!S.ab.units.length) mk?.("hongdae");
  const u = S.ab.units[0]; if (!u) return null;
  delete u.regT; u.banned = 0; u.months = Math.max(u.months || 0, 50); u.stays = Math.max(u.stays || 0, 160); u.reviews = Math.max(u.reviews || 0, 90); u.rating = 4.78; u.boomOff = true;
  u.wear = 72; u.wSeen = 50; u.rivN = 2; u.hist = [140, 120, 135, 110, 150, 125]; u.cum = Math.max(u.cum || 0, 5200);
  u.thm = "korea"; u.thmS = S.t - 2; u.thmT = S.t + 4; u.thmX = 0.13; u.thmH = ["korea"];
  if (!u.last) u.last = { occ: 0.66, rev: 420, cost: 290, nights: 20, foreign: 70, stays: 7 };
  return offer ? BZ.demoOffer(S) : null;
}
