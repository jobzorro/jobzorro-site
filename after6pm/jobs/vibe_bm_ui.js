// 12-20 바이브코딩 내 앱 BM 묶음 A 화면: 앱 아이콘 · 장터 화면 · 기획 창의 '어디에 올리나'·'어떻게 알리나' 칸 · 고객 인터뷰 표시
//   대표 "앱 아이콘 같은거나 그 앱스토어에 올리는거? … 너무 밋밋하니까 그런거라도 있어서 뭔가 뿌듯함을 주면 좋을듯" · "비용도 챙겨주고~ 앱스토어 등록비나 이런거"
//   클래스 이름은 a6bm- 로 시작한다(사이트 공통 CSS 와 겹치지 않게)
import * as VB from "../engine/jobs/vibe.js";

const BM = () => VB.BM;
export const on = () => !!VB.BM?.on?.();
const COL = [["#ff8a7a", "#e8433a"], ["#ffb35c", "#ef6c12"], ["#ffd84d", "#f0a300"], ["#7fe08a", "#2c9a48"], ["#62b6ff", "#1f6fd1"], ["#a98bff", "#6a46d8"], ["#ff8fbf", "#d63a78"], ["#5f6870", "#22272c"]];
const P = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = {
  rsv: P("M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 4v4M16 4v4M9 15l2 2 4-4"),
  att: P("M8 4h8v3H8zM7 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-1M9 13l2 2 4-4"),
  settle: P("M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16zM8.5 9l2 6 1.5-4 1.5 4 2-6M8 12h8"),
  stock: P("M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"),
  review: P("M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 7.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z"),
  report: P("M5 19V13M10.5 19V9M16 19V5M4 19h16"),
  bot: P("M7 8h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM12 4v4M9.5 12.5v.5M14.5 12.5v.5M10 15.5h4"),
  sms: P("M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7l8.5 6 8.5-6"),
  cal: P("M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z"),
  crm: P("M12 5.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7zM5 20c1.2-4 12.8-4 14 0"),
  quiz: P("M9 9.2a3 3 0 1 1 4.4 2.6c-1 .6-1.4 1.2-1.4 2.4M12 17.5v.2"),
  star: P("M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"),
  bolt: P("M13 3L6 13h5l-1 8 7-10h-5z"),
  heart: P("M12 19s-7-4.4-7-9.3A3.9 3.9 0 0 1 12 7a3.9 3.9 0 0 1 7 2.7C19 14.6 12 19 12 19z"),
  leaf: P("M6 18C6 10 11 5 19 5c0 8-5 13-13 13zM6 18l7-7"),
  smile: P("M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16zM9 10v.3M15 10v.3M8.5 14c2 2.2 5 2.2 7 0"),
};
const GN = { main: "앱 그림", star: "별", bolt: "번개", heart: "하트", leaf: "잎", smile: "웃음" };
// 아이콘 SVG(px 크기). 디자이너가 만든 아이콘은 빛 번짐과 테두리가 붙는다
export function iconSVG(A, px = 40) {
  const I = BM().iconOf(A), [a, b] = COL[I.c] || COL[0], g = I.g === "main" ? G[A?.prob] || G.star : G[I.g] || G.star, id = `a6bmg${I.c}`;
  return `<svg class="a6bm-ic" width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="0.5" y="0.5" width="23" height="23" rx="5.4" fill="url(#${id})"/>${I.d ? `<ellipse cx="9" cy="5" rx="9" ry="4.2" fill="#fff" opacity=".22"/><rect x="1.2" y="1.2" width="21.6" height="21.6" rx="4.8" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".6"/>` : ""}<g transform="translate(2.4 2.4) scale(.8)">${g}</g></svg>`;
}
function css() {
  if (typeof document === "undefined" || document.getElementById("a6bm-css")) return; const st = document.createElement("style"); st.id = "a6bm-css";
  st.textContent = `.a6bm-ic{flex:none;border-radius:22%;box-shadow:0 1px 3px rgba(0,0,0,.25);vertical-align:middle}
.a6bm-st{display:flex;flex-direction:column;gap:12px}.a6bm-hd{display:flex;gap:12px;align-items:center}.a6bm-hd .grow{min-width:0}.a6bm-nm{font-weight:900;font-size:18px;line-height:1.25;overflow-wrap:anywhere}
.a6bm-by{font-size:12px;opacity:.7}.a6bm-bd{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.a6bm-get{flex:none;border-radius:99px;padding:6px 14px;font-weight:800;background:#1f6fd1;color:#fff;border:0;opacity:.95}
.a6bm-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center;border-block:1px solid rgba(128,128,128,.25);padding:8px 0}.a6bm-nums b{display:block;font-size:16px}.a6bm-nums span{font-size:11px;opacity:.7}
.a6bm-shots{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px}.a6bm-shot{flex:none;width:96px;height:170px;border-radius:12px;scroll-snap-align:start;padding:10px 8px;display:flex;flex-direction:column;gap:6px;align-items:center;color:#fff}
.a6bm-shot i{display:block;width:100%;height:9px;border-radius:5px;background:rgba(255,255,255,.55)}.a6bm-shot i.s{width:60%}.a6bm-shot i.b{height:34px;background:rgba(255,255,255,.3)}
.a6bm-line{font-weight:700;line-height:1.5}.a6bm-rv{border-radius:10px;padding:8px 10px;background:rgba(128,128,128,.12);font-size:13px}.a6bm-rv b{color:#f0a300;letter-spacing:1px}
.a6bm-cols{display:flex;flex-wrap:wrap;gap:6px}.a6bm-cols button{width:34px;height:34px;border-radius:9px;border:2px solid transparent;padding:0}.a6bm-cols button.on{border-color:currentColor}
.a6bm-gl{display:flex;flex-wrap:wrap;gap:6px}.a6bm-gl button{display:flex;align-items:center;gap:4px;padding:4px 8px 4px 4px;border-radius:9px}.a6bm-gl button.on{outline:2px solid currentColor}
.a6bm-iv{font-size:11px;font-weight:700;margin-left:4px}.a6bm-iv.good{color:#2c9a48}.a6bm-iv.bad{color:#e8433a}.a6bm-iv.mid{opacity:.7}
.a6bm-fee{font-size:12px;opacity:.85;margin-top:4px}
.a6bm-sec{display:flex;flex-direction:column;gap:4px}.a6bm-sec>b{font-size:13px}.a6bm-ft{display:flex;flex-wrap:wrap;gap:4px}.a6bm-ms{display:flex;gap:8px;align-items:baseline;font-size:13px}.a6bm-ms span{opacity:.7;font-size:12px}`;
  document.head.appendChild(st);
}
const LAB = { store: ["앱 장터", "받기"], web: ["웹사이트", "열기"], plat: ["업종 플랫폼", "입점 중"], direct: ["납품 소개서", "계약 문의"], msg: ["메신저 채널", "채널 추가"] };
const VDN = { hit: "대박", buzz: "입소문", meh: "조용한 출시", flop: "쪽박" };
const RV = {
  hit: (w) => [`"${w}인데 이거 없으면 이제 일이 안 돼요."`, `"동료한테 벌써 세 명이나 깔아 줬어요."`],
  buzz: (w) => [`"아는 ${w}가 추천해서 깔았는데 꽤 좋네요."`, `"알림 기능만 조금 더 빨라지면 완벽해요."`],
  meh: (w) => [`"있으면 쓰는데, 아직 손에 익지는 않아요."`, `"${w}한테 필요한 기능이 하나 빠졌어요."`],
  flop: () => [`"가입하다가 멈췄어요. 뭘 하는 앱인지 잘 모르겠어요."`, `"설치는 했는데 아직 안 열어 봤어요."`],
};
const stars = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
// 장터 화면 창
export function storeWin(c, A, open = false) {
  if (!A) return; css(); const { S, esc, won } = c, I = BM().iconOf(A), ch = BM().chOf(A), L = LAB[ch] || LAB.store, rt = BM().rating(A), whoN = VB.WHO[A.who]?.n || "사장님", pay = A.pay || "sub";
  const price = pay === "ad" ? "무료" : pay === "iap" ? "무료 · 앱 안 결제" : pay === "once" ? `${A.price || 2}만 원` : `월 ${A.price || 2}만 원`;
  const line = VB.bmLine ? VB.bmLine(A) : "", rv = (RV[A.vd] || RV.meh)(whoN), [a, b] = COL[I.c] || COL[0];
  const shot = (k) => `<div class="a6bm-shot" style="background:linear-gradient(160deg,${a},${b})">${k === 0 ? iconSVG(A, 34) : ""}<i class="${k === 1 ? "b" : ""}"></i><i class="s"></i><i></i><i class="${k === 2 ? "b" : "s"}"></i><i></i></div>`;
  c.openWin(`<h2>${esc(L[0])} 화면 <button class="x" data-close>✕</button></h2><div class="a6bm-st">
    <div class="a6bm-hd">${iconSVG(A, 72)}<div class="grow"><div class="a6bm-nm">${esc(A.nm || "내 앱")}</div><div class="a6bm-by">만든 사람: 나 · ${esc(VB.PROBS[A.prob]?.n || "업무")}</div>
      <div class="a6bm-bd"><span class="tag">${esc(BM().CH[ch]?.n || L[0])}</span><span class="tag gold">${esc(price)}</span>${A.vd ? `<span class="tag">${esc(VDN[A.vd] || "")}</span>` : ""}</div></div><span class="a6bm-get">${esc(L[1])}</span></div>
    <div class="a6bm-nums"><div><b>${rt.toFixed(1)}</b><span>${stars(rt)}</span></div><div><b>${BM().reviewN(A).toLocaleString("ko-KR")}</b><span>리뷰</span></div><div><b>${(A.users || 0).toLocaleString("ko-KR")}</b><span>사용자</span></div><div><b>${(A.best || A.users || 0).toLocaleString("ko-KR")}</b><span>최고 사용자</span></div></div>
    <div class="a6bm-shots">${[0, 1, 2].map(shot).join("")}</div>
    ${line ? `<div class="a6bm-line">${esc(line)}</div>` : ""}
    ${B2sec(A, esc)}
    ${rv.map((x, i) => `<div class="a6bm-rv"><b>${stars(Math.max(1, Math.min(5, rt + (i ? -0.6 : 0.2))))}</b> ${esc(x)}</div>`).join("")}
    <details${open ? " open" : ""}><summary><b>꾸미기</b> · 이름 · 아이콘</summary><div class="a6bm-st" style="margin-top:8px">
      <div class="row" style="gap:6px"><input id="a6bm-name" class="grow" maxlength="16" value="${esc(A.nm || "")}" aria-label="앱 이름" style="font-size:16px;padding:8px;min-width:0"><button class="btn sm" data-a6bmname>이름 바꾸기</button></div>
      <div class="a6bm-cols">${COL.map(([x, y], i) => `<button class="${I.c === i ? "on" : ""}" data-a6bmc="${i}" aria-label="색 ${i + 1}" style="background:linear-gradient(135deg,${x},${y})"></button>`).join("")}</div>
      <div class="a6bm-gl">${BM().GLY.map((g) => `<button class="btn sm ${I.g === g ? "on" : ""}" data-a6bmg="${g}">${iconSVG({ ...A, ic: { c: I.c, g, d: I.d } }, 24)}${esc(GN[g])}</button>`).join("")}</div>
      <div class="row" style="gap:6px"><span class="grow small">${I.d ? "디자이너가 다듬은 아이콘이에요." : `디자이너에게 맡기면 아이콘이 반짝이고, 장터에서 눈에 띄어요(화제 +5).`}</span>${I.d ? "" : `<button class="btn sm gold" data-a6bmd>디자이너에게 맡기기 · ${won(Math.round(BM().ICON.design * (S.pi || 1)))}</button>`}</div>
    </div></details>
    <div class="row"><button class="btn grow" data-close>닫기</button></div></div>`, (w) => {
    const again = (r) => { if (r?.msg) c.toast([], r.msg); c.closeWin(); c.save(); c.render(); storeWin(c, (S.vibe.apps || []).find((x) => x.id === A.id) || A, true); };
    w.querySelectorAll("[data-a6bmc]").forEach((b2) => { b2.onclick = (e) => { e.stopPropagation(); again(VB.appIcon(S, A.id, +b2.dataset.a6bmc, I.g)); }; });
    w.querySelectorAll("[data-a6bmg]").forEach((b2) => { b2.onclick = (e) => { e.stopPropagation(); again(VB.appIcon(S, A.id, I.c, b2.dataset.a6bmg)); }; });
    const nb = w.querySelector("[data-a6bmname]"); if (nb) nb.onclick = (e) => { e.stopPropagation(); const r = VB.appRename(S, A.id, w.querySelector("#a6bm-name")?.value); if (r.ok === false) { c.toast([], r.msg); return; } again(r); };
    const db = w.querySelector("[data-a6bmd]"); if (db) db.onclick = (e) => { e.stopPropagation(); const r = VB.appDesign(S, A.id); if (r.ok === false) { c.toast([], r.msg); return; } again(r); };
  });
}
// 12-21 묶음 B: 장터 화면의 '만든 기능' · '이정표'(일어난 것만)
const B2 = () => VB.BM2;
export const b2on = () => !!B2()?.on?.();
const moTxt = (m) => (m <= 0 ? "출시한 달" : m >= 12 ? `출시 ${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}달` : ""} 만에` : `출시 ${m}달 만에`);
export function B2sec(A, esc) {
  if (!b2on()) return ""; const F = B2().ftList(A), M = B2().msList(A), q = A.fq;
  const ft = F.length || q ? `<div class="a6bm-sec"><b>만든 기능</b><div class="a6bm-ft">${F.map((x) => `<span class="tag${x.paid ? " gold" : ""}">${esc(x.f)}${x.paid ? " · 유료" : ""}</span>`).join("")}${q ? `<span class="tag">${esc(q.f)} · 만드는 중 ${Math.min(q.d, q.n)}/${q.n}</span>` : ""}</div></div>` : "";
  const ms = M.length ? `<div class="a6bm-sec"><b>이정표</b>${M.map((x) => `<div class="a6bm-ms">🏁 <b>${esc(x.n)}</b><span>${moTxt(x.mo)}</span></div>`).join("")}</div>` : "";
  return ft + ms;
}
// 12-21 묶음 B: 앱 카드 한 줄(만드는 중인 요청 기능 · 만든 기능 수)
export function b2line(A, esc) {
  if (!b2on()) return ""; const q = A.fq, n = (A.ft || []).length;
  if (!q && !n) return ""; return `<div class="a6vb-one">${q ? `요청 기능 '${esc(q.f)}' ${Math.min(q.d, q.n)}/${q.n} · 기능 업데이트로 채워요` : ""}${q && n ? " · " : ""}${n ? `만든 기능 ${n}개` : ""}</div>`;
}
// 12-21 묶음 B: BM 한 칸 바꾸기 창(어디에 올리나 · 어떻게 돈을 받나)
export function chgWin(c, A) {
  if (!A || !b2on()) return; css(); const { S, esc } = c, CH = BM().CH, P = VB.PAYS, sel = { kind: null, v: null }, cur = BM().chOf(A);
  const chip = (kind, k, n, on2) => `<button class="a6vb-chip${on2 ? " on" : ""}" data-a6bmk="${kind}" data-v="${esc(k)}"${on2 ? " disabled" : ""}>${esc(n)}${on2 ? "<small>지금</small>" : ""}</button>`;
  c.openWin(`<h2>'${esc(A.nm || "내 앱")}' BM 바꾸기 <button class="x" data-close>✕</button></h2><div class="a6bm-st">
    <div class="small">한 칸만 바꿀 수 있어요. 옮기는 사이 사용자 일부가 떠나요.</div>
    <div class="a6vb-lab"><b>어디에 올리나</b></div><div class="a6vb-chips">${Object.keys(CH).map((k) => chip("ch", k, CH[k].n, k === cur)).join("")}</div>
    <div class="a6vb-lab"><b>어떻게 돈을 받나</b></div><div class="a6vb-chips">${Object.keys(P).map((k) => chip("pay", k, P[k].n, k === A.pay)).join("")}</div>
    <div class="a6bm-fee" data-a6bmfee>바꿀 칸을 하나 골라요</div>
    <div class="row" style="gap:6px"><button class="btn grow" data-close>그만두기</button><button class="btn gold grow" data-a6bmgo disabled style="opacity:.5">이렇게 바꾼다</button></div></div>`, (w) => {
    const go = w.querySelector("[data-a6bmgo]"), fee = w.querySelector("[data-a6bmfee]");
    w.querySelectorAll("[data-a6bmk]").forEach((b2) => { b2.onclick = (e) => { e.stopPropagation(); sel.kind = b2.dataset.a6bmk; sel.v = b2.dataset.v; w.querySelectorAll("[data-a6bmk]").forEach((x) => x.classList.toggle("on", x === b2 || (x.disabled && x.dataset.a6bmk !== sel.kind && ((x.dataset.a6bmk === "ch" && x.dataset.v === cur) || (x.dataset.a6bmk === "pay" && x.dataset.v === A.pay))))); fee.textContent = sel.kind === "ch" ? `옮길 때 드는 돈: ${BM().feeLine(S, sel.v).replace(/^출시 비용 없음$/, "따로 없음")} · 사용자 ${Math.round(B2().K.chgLose * 100)}%쯤 이탈` : `가격표가 바뀌어 사용자 ${Math.round(B2().K.payLose * 100)}%쯤 이탈`; go.disabled = false; go.style.opacity = ""; }; });
    go.onclick = (e) => { e.stopPropagation(); if (!sel.kind) return; const r = VB.appChange(S, A.id, sel.kind, sel.v); if (r.ok === false) { c.toast([], r.msg); return; } c.closeWin(); c.toast(r.lines || [], r.msg); c.save(); c.render(); };
  });
}
// 12-21 묶음 B: 기획 창 이름 칸(비우면 자동 이름)
export const nameRow = () => (b2on() ? `<div class="a6vb-lab"><b>앱 이름</b><span>비워 두면 알아서 지어요 · 2~16자</span></div><input data-vbnm maxlength="16" placeholder="예: 척척 출석부" aria-label="앱 이름" style="font-size:16px;padding:8px;width:100%;box-sizing:border-box">` : "");
// 기획 창: 새 두 칸(어디에 올리나 · 어떻게 알리나)
export function planRows(cards, esc, S) {
  if (!cards.ch) return ""; css();
  const chip = (kind, x) => `<button class="a6vb-chip" data-vbpk="${kind}" data-k="${esc(x.k)}" title="${esc(x.tip || "")}">${esc(x.n)}</button>`;
  return `<div class="a6vb-lab"><b>어디에 올리나</b><span data-vbchtip>누구냐에 따라 맞는 곳이 달라요</span></div><div class="a6vb-chips">${cards.ch.map((x) => chip("ch", x)).join("")}</div><div class="a6bm-fee" data-vbfee></div>
    <div class="a6vb-lab"><b>어떻게 알리나</b><span data-vbprtip>첫 달 사용자가 달라져요</span></div><div class="a6vb-chips">${cards.pr.map((x) => chip("pr", x)).join("")}</div>`;
}
// 인터뷰 버튼(누구 줄 아래)
export const ivRow = () => `<div class="row" style="margin:4px 0 2px;gap:6px"><span class="grow tiny muted" data-vbivtip>누구를 고르면 그 사람에게 직접 물어볼 수 있어요</span><button class="btn sm" data-vbiv disabled style="opacity:.5">고객 인터뷰 ⚡1</button></div>`;
// 골랐을 때 글·표시를 고친다
export function onPick(w, S, pick, cards, kind, c) {
  if (!cards.ch) return; const $ = (q) => w.querySelector(q);
  if (kind === "ch" || kind === "sk") { const webSk = (cards.sk?.[pick.prob] || []).some((x) => x.k === pick.sk && x.web); if (webSk && pick.ch === "store") { pick.ch = "web"; w.querySelectorAll('[data-vbpk="ch"]').forEach((x) => x.classList.toggle("on", x.dataset.k === "web")); c?.toast?.([], "웹·노코드로 만든 앱은 웹사이트에 올려요"); } }
  if (kind === "ch") { const x = cards.ch.find((y) => y.k === pick.ch); if (x) $("[data-vbchtip]").textContent = x.tip; }
  if ((kind === "ch" || kind === "sk" || kind === "pr") && pick.ch) $("[data-vbfee]").textContent = `출시 비용: ${BM().feeLine(S, pick.ch, pick.pr)}`; /* QA 12-20: 스택이 웹을 강제할 때·광고비도 */
  if (kind === "pr") { const x = cards.pr.find((y) => y.k === pick.pr); if (x) $("[data-vbprtip]").textContent = x.tip; }
  if (kind === "who" || kind === "init") ivDraw(w, S, pick);
}
export function ivDraw(w, S, pick) {
  const iv = S.vibe?.iv || {}, b = w.querySelector("[data-vbiv]"), tip = w.querySelector("[data-vbivtip]");
  w.querySelectorAll('[data-vbpk="prob"]').forEach((el) => { el.querySelector(".a6bm-iv")?.remove(); const m = pick.who ? VB.ivMark(S, pick.who, el.dataset.k) : ""; if (m) el.insertAdjacentHTML("beforeend", `<span class="a6bm-iv ${m}">${m === "good" ? "써 보고 싶대요" : m === "bad" ? "별로래요" : "그럭저럭"}</span>`); });
  if (!b) return; const left = pick.who && VB.BM?.ivLeft ? VB.BM.ivLeft(S, pick.who, [...w.querySelectorAll('[data-vbpk="prob"]')].map((x) => x.dataset.k)) : 1, why = pick.who ? (S.vibe.ivT === S.t ? "이번 달 인터뷰는 했어요" : left === 0 ? "그 사람에게는 다 물어봤어요" : "") : "누구를 고르면 그 사람에게 직접 물어볼 수 있어요", ok = pick.who && !why && (S.ap || 0) >= 1;
  b.disabled = !ok; b.style.opacity = ok ? "" : ".5"; if (tip) tip.textContent = why || `${VB.WHO[pick.who]?.n || ""}에게 무엇이 불편한지 묻는다 · 문제 두 장에 표시`;
}
