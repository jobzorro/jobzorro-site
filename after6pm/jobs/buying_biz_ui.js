// 12-17 구매대행 사업형 화면(스위치 BY_BIZ_ON): 상점·회사 상태 카드 하나에 낡음 막대 · 새 단장/채널/판 붐빔 한 줄 · 손보기 · 주력 채널 바꾸기 · 지금 넘기면 얼마 · 넘기기.
// 에어씨앤씨 숙소 카드(abnb_biz_ui.js)와 같은 꼴. buying_ui.js 가 보드에 card() 를 꽂고 bind() 가 버튼을 붙인다. 숫자는 엔진(engine/jobs/buying_biz.js) 그대로.
// 전용 클래스는 bybz- 로 시작(사이트 공통·에어씨앤씨 a6bz- 와 겹치지 않게).
// 시험 주소: #auto18-buying-byon-bybzdemo (낡은 상점 · 채널 · 지금 넘기면 얼마) · -byst4-bybzdemo (수입 유통사) · -bybzoffer 를 더 붙이면 '넘겨받고 싶다는 연락' 장면 · -bybzsold 를 붙이면 넘긴 뒤 보드
import * as BZ from "../engine/jobs/buying_biz.js";

const CSS = `
.bybz{margin-top:8px}
.bybz-h{display:flex;align-items:center;gap:8px;font-size:13px}
.bybz-h > b{white-space:nowrap}
.bybz-bar{flex:1;min-width:60px;height:9px;border-radius:999px;background:rgba(127,127,127,.22);overflow:hidden}
.bybz-bar i{display:block;height:100%;border-radius:999px;background:var(--green)}
.bybz-bar i.mid{background:var(--gold)}
.bybz-bar i.hi{background:var(--red)}
.bybz-n{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12.5px}
.bybz-sub{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.bybz-sub b.up{color:var(--green)}
.bybz-sub b.dn{color:var(--red)}
.bybz-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.bybz-sale{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:13px}
.bybz-sale > span{flex:1;min-width:160px}
.bybz-sale .v{color:var(--gold);font-weight:900}
.bybz-pick{display:grid;gap:6px;margin-top:10px}
.bybz-pick button{all:unset;box-sizing:border-box;cursor:pointer;display:block;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font-size:13px;line-height:1.45}
.bybz-pick button[disabled]{opacity:.45;cursor:default}
.bybz-pick button small{display:block;color:var(--muted);font-size:12px}
.bybz-sum{margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--panel2);font-size:13px;line-height:1.55;word-break:keep-all}
`;
let cssDone = false;
const css = () => { if (cssDone || typeof document === "undefined") return; cssDone = true; const el = document.createElement("style"); el.id = "bybz-css"; el.textContent = CSS; document.head.appendChild(el); };
const eul = (nm) => nm + (nm === "상점" ? "을" : "를");
const ym = (n) => { const y = Math.floor(n / 12), m = n % 12; return `${y ? `${y}년 ` : ""}${m}달`; };

export function card(c) {
  const { S, esc, won } = c, B = S?.buying; if (!BZ.on() || !B) return "";
  css();
  const k = BZ.card(S), L = k.last;
  const lastRow = L ? `<div class="bybz-sub">지난번 넘긴 ${esc(L.nm)}: ${ym(L.y * 12 + L.m)} · 그동안 남긴 돈 ${won(L.cum)} · 권리금 <b class="up">${won(L.key)}</b>${k.sold > 1 ? ` · 지금까지 ${k.sold}번 넘김, 권리금 합계 ${won(k.keySum)}` : ""}</div>` : "";
  if ((B.mode || 1) < 2) return L ? `<div class="card bybz" data-bybz="1"><h3>넘긴 뒤 <small>${esc(eul(L.nm))} 넘겼어요</small></h3>${lastRow}<div class="bybz-sub">등록 세 가지와 규격 설명은 남았어요. 운전자금을 넣으면 다시 주문 대행을 시작해요. 직접 매입형 문턱은 누적 주문 ${(BZ.m3Prog(B).need).toLocaleString("ko-KR")}건(넘긴 뒤 주문부터)${k.cy?.dl > 0 && !k.cy.dlUsed ? ` · 챙겨 둔 옛 거래처 ${k.cy.dl}곳` : ""}.</div></div>` : "";
  const lv = k.wear >= 70 ? "hi" : k.wear >= 40 ? "mid" : "", poor = (v) => ((S.cash || 0) < v ? `${won(v)}이 모자라요(가진 돈 ${won(S.cash || 0)})` : null), fixWhy = k.fixWhy || poor(k.fix), chnWhy = k.chnWhy || poor(k.chn);
  const sub = [
    k.fixing ? "<b class=\"dn\">손보는 중</b> · 이번 달 문의·납품 −" + Math.round((1 - BZ.BY_BIZ.fix.half) * 100) + "%" : "",
    !k.fixing && k.freshLeft ? `<b class="up">새 단장</b> ${k.freshLeft}달 남음 · +${Math.round(BZ.BY_BIZ.fix.up * 100)}%` : "",
    k.chnLeft ? `<b class="up">주력 채널 '${esc(k.cur || "")}'</b> ${k.chnLeft}달 남음 · +${k.chnX}%` : "",
    k.mk ? `해외 물건을 대신 사 주는 곳이 늘어 <b class="dn">문의·납품 −${k.mk}%</b>` : "",
  ].filter(Boolean).join(" · ");
  const q = k.q, sale = q.key > 0 ? `<span>지금 넘기면 <b class="v">${won(q.total)}</b><span class="bybz-sub" style="display:block;margin:0">묶인 돈·재고 ${won(q.asset)} + 권리금 ${won(q.key)}(최근 6달 평균 이익 ${won(q.avg)} × ${q.mo}달)</span></span>`
    : `<span>지금 넘기면 <b class="v">${won(q.total)}</b><span class="bybz-sub" style="display:block;margin:0">묶인 돈·재고만 · 권리금 없음(${esc(q.why || "")})</span></span>`;
  return `<div class="card bybz" data-bybz="1"><h3>${esc(k.nm)} 상태 <small>문 연 지 ${ym(k.run)}</small></h3>
    <div class="bybz-h"><b>낡음</b><span class="bybz-bar" role="meter" aria-label="낡음" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${k.wear}"><i class="${lv}" style="width:${Math.max(2, k.wear)}%"></i></span><span class="bybz-n"><b class="${lv === "hi" ? "bad" : ""}">${k.wear}</b>/100${k.hit >= 1 ? ` · 문의 −${k.hit}%` : ""}${k.mode >= 4 && k.hitDl >= 1 ? ` · 납품 −${k.hitDl}%` : ""}</span></div>
    ${sub ? `<div class="bybz-sub">${sub}</div>` : ""}
    <div class="bybz-btns"><button class="btn sm" data-bybzfix="1" ${fixWhy ? `disabled title="${esc(fixWhy)}"` : ""}>손보기 ${won(k.fix)}</button><button class="btn sm" data-bybzchn="1" ${chnWhy ? `disabled title="${esc(chnWhy)}"` : ""}>주력 채널 바꾸기 ${won(k.chn)}</button></div>
    <div class="bybz-sale">${sale}<button class="btn sm danger" data-bybzsell="1" ${q.key > 0 ? "" : `disabled title="${esc(q.why || "")}"`}>넘기기</button></div>${lastRow}
  </div>`;
}

export function bind(c) {
  if (typeof document === "undefined" || !BZ.on()) return;
  const { S, save, render, toast, openWin, closeWin, won, esc } = c, done = (r) => { closeWin(); toast(r.lines || [], r.msg); save(); render(); };
  document.querySelectorAll("#app [data-bybzfix]").forEach((b) => b.onclick = () => {
    const k = BZ.card(S);
    openWin(`<h2>${esc(k.nm)} 손볼까요? <button class="x" data-close>✕</button></h2><div class="bybz-sum">${k.mode >= 4 ? "거래처 진열대·영업 자료·창고 선반을" : k.mode >= 3 ? "상세 페이지 사진·창고 선반·포장 작업대를" : "상세 페이지 틀·사진·포장 상자를"} 새로 해요.<br>낡음 <b>${k.wear}</b> → 0 · 값 <b>${won(k.fix)}</b><br>이번 달은 정비로 문의·납품 −${Math.round((1 - BZ.BY_BIZ.fix.half) * 100)}%, 그 뒤 ${BZ.BY_BIZ.fix.fresh}달 동안 '새 단장'으로 +${Math.round(BZ.BY_BIZ.fix.up * 100)}%.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn gold grow" data-yes>손보기</button></div>`,
      (w) => w.querySelector("[data-yes]").onclick = () => done(BZ.fix(S)));
  });
  document.querySelectorAll("#app [data-bybzchn]").forEach((b) => b.onclick = () => {
    const k = BZ.card(S);
    openWin(`<h2>주력 채널 바꾸기 <button class="x" data-close>✕</button></h2><div class="small muted">손님을 어디서 받을지 바꿔요. 값 <b>${won(k.chn)}</b> · ${BZ.BY_BIZ.chn.mo}달 동안 문의·납품이 늘어요. 전에 밀어 본 채널은 덜 들어요.</div>
      <div class="bybz-pick">${k.chans.map((t) => `<button data-ch="${t.k}" ${t.cur ? "disabled" : ""}><b>${esc(t.n)}</b> · +${t.gain}%${t.cur ? " · 지금 채널" : t.used ? " · 밀어 본 채널" : ""}<small>${esc(t.d)}</small></button>`).join("")}</div>
      <div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button></div>`,
      (w) => w.querySelectorAll("[data-ch]").forEach((x) => x.onclick = () => done(BZ.chan(S, x.dataset.ch))));
  });
  document.querySelectorAll("#app [data-bybzsell]").forEach((b) => b.onclick = () => {
    const k = BZ.card(S), q = k.q; if (!(q.key > 0)) return;
    openWin(`<h2>${esc(eul(k.nm))} 넘길까요? <button class="x" data-close>✕</button></h2><div class="bybz-sum">받는 돈 <b>${won(q.total)}</b> = 묶인 돈·재고 ${won(q.asset)} + 권리금 ${won(q.key)}<br>문 연 지 ${ym(q.run)} · 최근 6달 평균 이익 ${won(q.avg)}</div><div class="small muted" style="margin-top:6px">${k.mode >= 3 ? "창고·재고·거래처·직원·공급 계약" : "상점 계정·후기·단골"}은 인수자에게 넘어가요. 등록 세 가지와 규격 설명은 남아요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn danger grow" data-yes>넘기기</button></div>`,
      (w) => w.querySelector("[data-yes]").onclick = () => { const r = BZ.sell(S); closeWin(); save(); render(); if (!r.ok) { toast([], r.msg); return; } openWin(`<h2>${esc(eul(k.nm))} 넘겼다 <button class="x" data-close>✕</button></h2><div class="bybz-sum">${esc(r.sum || "")}<br>받은 돈 <b>${won((r.asset || 0) + (r.key || 0))}</b></div><div class="small muted" style="margin-top:6px">${(r.back || []).map(esc).join("<br>")}</div><div class="row" style="margin-top:12px"><button class="btn gold grow" data-close>확인</button></div>`); });
  });
}

// 시험 주소용: 몇 년 운영해 낡고 채널을 바꿔 둔 상점(또는 회사). offer 면 '넘겨받고 싶다는 연락' 장면을, sold 면 넘긴 뒤로 맞춘다
export function demo(S, opt = {}) {
  if (!BZ.on() || !S.buying) return null; const B = S.buying, P = S.pi || 1;
  if ((B.mode || 1) < 2) B.mode = 2;
  S.cash = Math.max(S.cash || 0, Math.round(3000 * P)); B.rating = Math.max(B.rating || 0, 4.5); B.hist = [190, 210, 175, 230, 205, 220].map((v) => Math.round(v * P * (B.mode >= 4 ? 1.5 : B.mode >= 3 ? 1.2 : 0.5))); B.cum = Math.max(B.cum || 0, Math.round(9800 * P));
  B.bz = { wear: 72, wSeen: 50, r0: S.t - 50, ch: "live", chS: S.t - 2, chT: S.t + 4, chX: 0.13, chH: ["live"], sold: 0, keySum: 0, cum0: 0 };
  if (opt.sold) { const r = BZ.sell(S); return r.ok ? { sold: r } : null; }
  return opt.offer ? BZ.demoOffer(S) : null;
}
