// 11-30 바이브코딩 보드 단계화 화면(스위치 VB_STAGE_ON 일 때만 vibe_ui.js 가 부른다). 컨설팅 v4.51.0 의 board2 와 같은 꼴:
// 맨 위 "만드는 중"(주 행동) → 일 받기 → (열린 칸) → 맨 아래 "다음 단계까지"(막대 + 채울 것 + 🔒 다음에 열릴 칸 이름).
// 숫자는 엔진 그대로. 칸을 숨기기만 하고, 예전 저장에서 이미 쓰는 것(계약 · 앱 · 하청 · 범위 설정)은 단계와 상관없이 보인다.
import * as VB from "../engine/jobs/vibe.js";
import * as BMU from "./vibe_bm_ui.js"; /* 12-20 내 앱 BM 묶음 A: 아이콘 · 장터 화면 · 기획 두 칸 */
import * as VBS from "../engine/jobs/vibe_stage.js";
import { boardCard as undBoardCard } from "../und_ui.js"; // 11-30 QA: 공통 '업의 이해도' 카드를 보드 맨 위가 아니라 2단계부터 일 받기 아래에

const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>';
const CSS = `
.a6vb-ttl{display:flex;align-items:center;gap:8px;padding:7px 10px;margin:0 0 8px;border:1px solid var(--gold);border-radius:10px;cursor:pointer;font-size:13px}
.a6vb-ttl b{flex:1;min-width:0;color:var(--gold);word-break:keep-all}.a6vb-ttl small{font-size:11.5px;color:var(--muted);white-space:nowrap}
.a6vb-ttls{display:flex;flex-direction:column;gap:4px;margin:-4px 0 8px}.a6vb-ttls button{all:unset;cursor:pointer;display:flex;gap:8px;align-items:baseline;padding:6px 10px;border:1px solid var(--line);border-radius:8px;font-size:12.5px}
.a6vb-ttls button.on{border-color:var(--gold)}.a6vb-ttls small{color:var(--muted);font-size:11.5px}
.a6vb-trh{font-size:12.5px;font-weight:800;margin:10px 0 4px}.a6vb-trh small{font-weight:400;color:var(--muted);margin-left:4px}
.a6vb-trl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.a6vb-trn{border:1px solid var(--line);border-radius:8px;padding:6px 8px;font-size:12px;line-height:1.4;word-break:keep-all;opacity:.62}
.a6vb-trn b{display:block;font-size:12.5px}.a6vb-trn small{color:var(--muted)}.a6vb-trn em{display:block;font-style:normal;font-size:11.5px;color:var(--blue);margin-top:2px;font-weight:700}
.a6vb-trn.on{opacity:1;border-color:var(--gold)}.a6vb-trn.on b::after{content:" ✓";color:var(--gold)}
.a6vb-trn.half{opacity:1;border-style:dashed;border-color:var(--gold)}.a6vb-trn.can{opacity:1;border-color:var(--blue);cursor:pointer}
.a6vb-trn.end b::before{content:"★ ";color:var(--gold)}
.a6vb-trsub{margin-top:4px}.a6vb-trsub > span{font-size:11.5px;color:var(--muted)}
.a6vb-trdir{display:flex;flex-wrap:wrap;gap:6px}.a6vb-trpt{font-style:normal;font-weight:800;color:var(--gold)}
.a6vb-nf{margin-top:8px;padding:8px 10px;border:1px solid var(--gold);border-radius:10px;font-size:12.5px;line-height:1.45;word-break:keep-all}.a6vb-nf b{color:var(--gold)}.a6vb-nf small{display:block;color:var(--muted);font-size:11.5px}
.a6vb-nfr{display:flex;gap:6px;margin-top:6px}.a6vb-nfr input{flex:1;min-width:0;background:transparent;color:inherit;border:1px solid var(--line);border-radius:8px;padding:5px 8px;font:inherit;font-size:12.5px}
.a6vb-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;margin-left:6px;vertical-align:middle}
.a6vb-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6vb-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6vb-lv{display:inline-block;font-size:11px;padding:0 6px;border-radius:999px;background:var(--blue);color:#fff;margin-left:4px;font-weight:800}.a6vb-slot{display:flex;gap:6px;align-items:baseline;font-size:12px;margin-top:2px}.a6vb-slot b.ok{color:var(--green)}
.a6vb-what{display:inline-block;font-size:12px;padding:1px 7px;border-radius:999px;border:1px solid var(--blue);color:var(--blue);margin:2px 4px 0 0;white-space:nowrap}
.a6vb-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.a6vb-items b.ok{color:var(--green)}
.a6vb-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.a6vb-h > span{flex:1;min-width:0}
.a6vb-head .a6und-dom{display:none}
.a6vb-box > summary{font-size:12.5px;color:var(--muted);padding:6px 2px;cursor:pointer;list-style:none}.a6vb-box > summary::-webkit-details-marker{display:none}
@keyframes a6vb-unlock{0%{opacity:0;transform:scale(.94)}45%{opacity:1;transform:scale(1.02);box-shadow:0 0 0 3px rgba(245,192,78,.55)}100%{opacity:1;transform:none;box-shadow:0 0 0 0 rgba(245,192,78,0)}}
[data-a6vbfx]{animation:a6vb-unlock .9s ease-out both}
@media (prefers-reduced-motion: reduce){[data-a6vbfx]{animation:none}}
/* 12-01 앱 공방: 앱 카드 여러 장 · 기획 창 · 앱 서랍 */
.a6vb-app{margin-top:8px}
.a6vb-app .nm{word-break:keep-all}
.a6vb-vd{display:inline-block;font-size:12px;font-weight:800;padding:1px 8px;border-radius:999px;border:1px solid var(--line);margin-right:4px;white-space:nowrap}
.a6vb-vd.flop{color:var(--red);border-color:var(--red)}
.a6vb-vd.meh{color:var(--muted)}
.a6vb-vd.buzz{color:var(--green);border-color:var(--green)}
.a6vb-vd.hit{color:#1a1208;background:linear-gradient(90deg,var(--gold),var(--gold2));border-color:var(--gold)}
.a6vb-vd.pop{animation:a6vb-pop .7s ease-out both}
@keyframes a6vb-pop{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.25);opacity:1}100%{transform:none}}
.a6vb-st{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px;font-size:12px;margin-top:6px}
.a6vb-st > div{display:flex;justify-content:space-between;gap:6px;min-width:0}
.a6vb-st span{color:var(--muted);white-space:nowrap}
.a6vb-st b{font-variant-numeric:tabular-nums;text-align:right;min-width:0;overflow-wrap:anywhere}
.a6vb-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
.a6vb-btns .grow{flex:1}
.a6vb-btns > [data-act]{margin-left:auto}
.a6vb-cost{font-size:12.5px;margin-top:8px}
.a6vb-cost b{color:var(--gold2)}
.a6vb-plan .a6vb-lab{font-size:12px;color:var(--muted);margin-top:10px;display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}
.a6vb-plan .a6vb-lab b{color:var(--fg);font-size:13px}
.a6vb-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
.a6vb-chip{background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:6px 10px;font-size:12.5px;color:var(--fg);min-height:32px;max-width:100%;line-height:1.2;font-family:inherit;cursor:pointer}
.a6vb-chip.on{border-color:var(--gold);background:rgba(245,192,78,.14);color:var(--gold2);font-weight:800}
.a6vb-chip.life{border-style:dashed;border-color:var(--green)}
.a6vb-chip.life.on{border-style:solid;border-color:var(--gold)}
.a6vb-chip small{font-size:12px;color:var(--muted);margin-left:3px}
.a6vb-chip i{font-style:normal;font-size:10px;font-weight:800;padding:0 4px;border-radius:4px;background:var(--blue);color:#0b1020;margin-left:3px}
.a6vb-sc{display:flex;align-items:baseline;gap:8px;margin-top:4px;flex-wrap:wrap}
.a6vb-sn{font-size:34px;font-weight:900;color:var(--gold);line-height:1;font-variant-numeric:tabular-nums;transition:color .2s}
.a6vb-sn.hot{color:var(--pink)} .a6vb-sn.cold{color:var(--muted)}
.a6vb-sn small{font-size:13px;color:var(--muted);margin-left:2px}
.a6vb-bump{animation:a6vb-bump .18s ease-out}
@keyframes a6vb-bump{50%{transform:scale(1.18)}}
.a6vb-bar{height:10px;border-radius:6px;background:var(--panel3);overflow:hidden;margin:8px 0 2px}
.a6vb-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--gold),var(--gold2));transition:width .2s ease-out}
.a6vb-parts{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:12.5px;margin-top:6px;min-height:18px}
.a6vb-parts .v{font-weight:800;text-align:right;font-variant-numeric:tabular-nums}
.a6vb-parts .in{animation:a6vb-in .25s ease-out both}
@keyframes a6vb-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
.a6vb-hint{display:inline-block;font-size:12px;font-weight:800;padding:2px 9px;border-radius:999px;border:1px solid var(--line)}
.a6vb-hint.good{color:#1a1208;background:var(--gold);border-color:var(--gold)}
.a6vb-hint.bad{color:var(--red);border-color:var(--red)}
.a6vb-drawer{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:10px 6px;margin-top:8px}
.a6vb-ico{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:0;color:var(--fg);font-family:inherit;cursor:pointer;min-width:0}
.a6vb-ico > b{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-size:20px;font-weight:900;color:#14162a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);position:relative}
.a6vb-ico > b.flop{filter:grayscale(.85);opacity:.6}
.a6vb-ico > b.hit::after{content:"★";position:absolute;top:-6px;right:-6px;font-size:13px;color:var(--gold);text-shadow:0 0 3px #000}
.a6vb-ico > span{font-size:10.5px;line-height:1.25;text-align:center;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}
@media (prefers-reduced-motion: reduce){.a6vb-vd.pop,.a6vb-bump,.a6vb-parts .in{animation:none}.a6vb-bar i{transition:none}}
`;
function css() { if (typeof document === "undefined" || document.getElementById("a6vb-css")) return; const st = document.createElement("style"); st.id = "a6vb-css"; st.textContent = CSS; document.head.appendChild(st); }
const more = (sum, body, cls = "") => (body ? `<details class="more ${cls}"><summary>${sum} ▾</summary><div class="more-b">${body}</div></details>` : "");

// ───────── 12-01 앱 공방(여러 앱). 엔진 약속(brief.md): maxApps · liveApps · mainApp · planCards · planScore · startApp · appCost · closeApp(s,id) · sellApp(s,id) · setAppPrice(s,id,v) · appLog ─────────
// 엔진이 아직 예전(V.app 하나)이면 그 앱을 한 장짜리 목록으로 보여 준다. 엔진 함수가 없으면 그 줄을 숨긴다.
export const VD = { flop: "쪽박", meh: "미지근", buzz: "입소문", hit: "대박" };
const fn = (k) => (typeof VB[k] === "function" ? VB[k] : null);
export function appsOf(S) {
  const V = S.vibe; if (Array.isArray(V.apps)) return V.apps;
  const A = V.app; if (!A) return [];
  return [{ ...A, id: "app", nm: A.nm || `${VB.INDS[A.ind]?.n || ""} 관리 앱`, st: "live", vd: A.vd || (A.users >= 80 ? "buzz" : "meh"), hold: A.live ? 0 : A.hold || 99, pay: A.pay || "sub", clW: A.clW || 0, clN: A.clN || 0, _old: 1 }];
}
const liveOf = (S) => (fn("liveApps") ? VB.liveApps(S) : appsOf(S).filter((a) => a.st === "live"));
export const maxAppsOf = (S) => (fn("maxApps") ? VB.maxApps(S) : 1);
export const mainAppOf = (S) => (fn("mainApp") ? VB.mainApp(S) : liveOf(S).slice().sort((a, b) => (b.users || 0) - (a.users || 0))[0] || null);
// 기획 카드 이름(앱 카드 꼬리표용): 엔진 표가 있으면 쓰고, 없으면 그 달 기획 카드 · 도메인 · 업종 이름에서 찾는다
function pname(S, kind, k) {
  if (!k) return "";
  const T = { who: VB.APP_WHO || VB.WHO, prob: VB.APP_PROB || VB.PROBS, pay: VB.APP_PAY || VB.PAYS }[kind];
  const t = T?.[k]; if (t) return typeof t === "string" ? t : t.n || "";
  if (kind === "pay") return { sub: "월 구독", once: "한 번 구매", buy: "한 번 구매", ad: "무료+광고", iap: "무료+기능 결제" }[k] || "";
  return VB.DOMS[k]?.n || VB.INDS[k]?.n || "";
}
const payKind = (S, A) => { const n = pname(S, "pay", A.pay); return A.pay === "ad" || /광고/.test(n) ? "ad" : A.pay === "once" || A.pay === "buy" || /구매/.test(n) ? "once" : A.pay === "iap" || /기능/.test(n) ? "iap" : "sub"; };
const PRICE_N = { sub: "한 달 구독료", once: "한 번 구매가", iap: "기능 결제가" };
// 앱 하나의 숫자(엔진: appCap · mrr · appAiCall · appValue 가 앱 객체를 받는다). 한 번 구매 앱은 이번 달 새 사용자 매출(onceM)을 더해 보여 준다
function appNums(S, A) {
  const pk = payKind(S, A), one = A.vd === "flop" || A.st === "flop";
  const cap = VB.appCap(S, A) || 0, rev = Math.round(((VB.mrr(S, A) || 0) + (A.onceM || 0)) * (VB.subK ? VB.subK(S) : 1)); /* 12-20 실제 들어오는 값(내 앱 배율·시장 온도 뒤) */
  const call = fn("appAiCall") ? Math.round((VB.appAiCall(S, A) || 0) * 10) / 10 : A.ai ? Math.round((A.users || 0) * 0.1 * (S.pi || 1) * 10) / 10 : 0;
  const val = fn("appValue") && !one ? VB.appValue(S, A) : null;
  const cw = A.clW || 0;
  return { pk, cap, rev, call, val, capCut: Math.round((1 - Math.pow(0.85, cw)) * 100), churnUp: Math.round(cw * 10) / 10 };
}
const vdTag = (A, pop) => (A.vd ? `<span class="a6vb-vd ${A.vd}${pop ? " pop" : ""}">${VD[A.vd] || ""}</span>` : A.hold > 0 ? '<span class="a6vb-vd meh">심사 중</span>' : ""); // 엔진: 심사 대기(hold) 동안 vd 는 null

// 이번 달 AI 비용 한 줄(코디 구독 · 작업 · 호출 나눠 보기). 엔진 appCost 가 없으면 코디 구독만
export function aiCostLine(c) {
  const { S, won } = c, C = fn("appCost") ? VB.appCost(S) : { tool: VB.toolCost(S), work: 0, call: 0, total: VB.toolCost(S) };
  const r = (v) => won(Math.round((v || 0) * 10) / 10);
  return `<details class="more a6vb-box a6vb-cost" data-vbcost><summary>이번 달 AI 비용 <b>${r(C.total)}</b> ▾</summary><div class="more-b"><div class="a6vb-st">
    <div><span>코디 구독</span><b>${r(C.tool)}</b></div><div><span>작업 사용량</span><b>${r(C.work)}</b></div><div><span>앱 AI 호출</span><b>${r(C.call)}</b></div><div><span>합계</span><b>${r(C.total)}</b></div></div>
    <div class="tiny muted" style="margin-top:4px">무료 체험은 처음 석 달만이에요. 그 뒤로는 기본 구독이 나가요. 만들기 한 칸마다 작업 사용량이 붙고, AI 기능 앱(상담봇·자동 보고서)은 사용자마다 호출비가 나가요.</div></div></details>`;
}

// 내 앱 카드(여러 장) + [새 앱 기획]
export function appsCard(c, { title = "내 앱", nw = "", at = "" } = {}) {
  const { S, esc, won, meter, D } = c, V = S.vibe, all = appsOf(S), on = all.filter((a) => a.st === "live" || a.st === "flop"), mx = maxAppsOf(S), live = liveOf(S);
  const building = V.projects.find((p) => p.own === "app");
  const upAp = D?.ACTIONS?.vb_build?.ap ?? 1;
  const cards = on.map((A) => {
    const n = appNums(S, A), who = pname(S, "who", A.who), prob = pname(S, "prob", A.prob), pay = pname(S, "pay", A.pay), fresh = A.t0 === S.t;
    const tags = [who && `<span class="tag">${esc(who)}</span>`, prob && `<span class="tag">${esc(prob)}</span>`, pay && `<span class="tag">${esc(pay)}</span>`, A.ai ? '<span class="tag">AI 기능</span>' : "", A.dom ? `<span class="tag ${fn("appIsDom") && VB.appIsDom(S, A) ? "green" : "gold"}">${esc(VB.DOMS[A.dom]?.n || "")}${fn("appIsDom") && VB.appIsDom(S, A) ? " 특화" : ""}</span>` : "", A.piv ? '<span class="tag">방향 튼 앱</span>' : "", A.hold > 0 ? `<span class="tag red">재심사 ${A.hold >= 99 ? "대기" : `${A.hold}달`}</span>` : "", A.noPay ? '<span class="tag red">바깥 결제</span>' : ""].filter(Boolean).join("");
    const stats = [`<div><span>사용자</span><b>${(A.users || 0).toLocaleString("ko-KR")}명</b></div>`, `<div><span>월 매출</span><b class="good">${won(n.rev)}</b></div>`,
      `<div><span>따라 만든 앱</span><b class="${A.clN ? "bad" : ""}">${A.clN ? `${A.clN}개${n.capCut ? ` −${n.capCut}%` : " · 대응 고르는 중"}` : "없음"}</b></div>`,
      A.ai ? `<div><span>AI 호출비</span><b class="bad">${won(n.call)}</b></div>` : `<div><span>최고 사용자</span><b>${(A.best || A.users || 0).toLocaleString("ko-KR")}명</b></div>`].join("");
    const price = n.pk === "ad" ? `<div class="tiny muted" style="margin-top:6px">무료 · 광고 수익(사용자는 많이, 돈은 적게)</div>`
      : `<div class="row wrap small" style="margin-top:6px"><span class="grow">${PRICE_N[n.pk]}</span><div class="stepper"><button data-vbprice="${esc(A.id)}:-0.5">−</button><b>${A.price}만</b><button data-vbprice="${esc(A.id)}:0.5">+</button></div></div>`;
    const flop = A.vd === "flop" || A.st === "flop", hold = A.hold > 0, spec = fn("canSpecApp") && VB.canSpecApp(S, A);
    return `<div class="room a6vb-app" data-vbappid="${esc(A.id)}"><div class="body"><div class="row"><div class="grow" style="min-width:0"><div class="nm" ${BMU.on() ? `data-vbstore="${esc(A.id)}" style="cursor:pointer;display:flex;gap:8px;align-items:center"` : ""}>${BMU.on() ? BMU.iconSVG(A, 34) : ""}<span>${vdTag(A, fresh)}${esc(A.nm || "내 앱")}</span></div><div class="tiny">${tags}</div></div></div>
      <div class="a6vb-st">${stats}</div>
      ${n.cap > 0 && !flop ? `${meter(A.users || 0, Math.max(1, n.cap), "var(--green)")}<div class="a6vb-one">지금 닿을 수 있는 사용자 약 ${n.cap.toLocaleString("ko-KR")}명${A.clN && n.capCut ? ` · 따라 만든 앱 탓에 한도 −${n.capCut}% · 해지 +${n.churnUp}%p` : ""}</div>` : ""}
      ${flop ? `<div class="a6vb-one">사용자가 한 자릿수예요. 접어도 되고, 그냥 두면 아주 가끔 역주행해요.</div>` : price}${BMU.b2line ? BMU.b2line(A, esc) : ""}
      <div class="a6vb-btns"><button class="btn sm danger" data-vbclose="${esc(A.id)}">접기</button>${flop || hold ? "" : `<button class="btn sm" data-vbsellapp="${esc(A.id)}">팔기${n.val ? ` · ${won(n.val)}` : ""}</button>`}${BMU.on() ? `<button class="btn sm" data-vbstore="${esc(A.id)}">${({ web: "웹 화면", plat: "플랫폼 화면", direct: "소개서 화면", msg: "봇 화면" })[A.ch || (A.web ? "web" : "")] || "장터 화면"}</button>` : ""}${fn("appChangeOk") && VB.appChangeOk(S, A) ? `<button class="btn sm" data-vbchg="${esc(A.id)}">BM 바꾸기</button>` : ""}<span class="grow"></span>${spec ? `<button class="btn sm" data-act="vb_build" data-arg="appdom:${esc(A.id)}">도메인 특화 ⚡${upAp}</button>` : ""}${flop || hold ? "" : `<button class="btn sm gold" data-act="vb_build" data-arg="${A._old ? "app" : `upd:${esc(A.id)}`}">기능 업데이트 ⚡${upAp}</button>`}</div>${hold ? `<div class="a6vb-one">앱 장터 심사 중이에요${A.hold >= 99 ? "" : `(${A.hold}달 남음)`}. 판정은 심사가 끝나면 나와요.</div>` : ""}</div></div>`;
  }).join("");
  const why = V.lv < 3 ? "지금은 외주 일만 받아요" : building ? `만드는 중인 앱이 있어요(${Math.min(building.done, building.need)}/${building.need}칸)` : live.length >= mx ? `운영 칸이 다 찼어요. 하나 접거나 팔면 새로 낼 수 있어요` : !fn("planCards") ? "새 기획 준비 중" : "";
  const rev = on.reduce((a, A) => a + appNums(S, A).rev, 0);
  const nAir = on.filter((A) => !(A.hold > 0) && A.vd !== "flop" && A.st !== "flop").length;
  const split = nAir >= 2 ? `<div class="a6vb-one">앱이 늘면 손이 나뉘어 앱마다 사용자 한도가 줄어요(지금 ${nAir}개).</div>` : "";
  const intro = on.length ? "" : `<div class="a6vb-one">사장님·실무자가 매달 쓰는 작은 앱. 대부분은 쪽박이고, 4~5개에 하나꼴로 터져요. 잘된 앱에는 따라 만든 앱이 붙어 결국 시드니, 다음 앱을 또 내야 해요.</div>`;
  return `<div class="card"${at}><div class="a6vb-h"><span><b>${title}</b>${nw}</span><span class="tiny muted" style="flex:0 1 auto;text-align:right">운영 ${live.length}/${mx}${on.length ? ` · 월 ${won(rev)}` : ""}</span></div>
    ${intro}${split}${cards}
    <div class="a6vb-btns"><span class="grow tiny ${why ? "muted" : ""}">${why ? esc(why) : "누구 · 문제 · 수익 세 칸을 골라요"}</span><button class="btn sm gold" data-vbplan="1"${why ? ` disabled style="opacity:.5"` : ""}>새 앱 기획</button></div></div>`;
}

// 앱 서랍: 낸 앱(V.appLog). 웹소설 서재의 책등 대신 폰 홈 화면의 앱 아이콘
const ICO_C = ["#f5c04e", "#6aa8ff", "#5fe0a0", "#ff7eb6", "#b48cff", "#ff9f5a", "#9ee0e6", "#e6d39e"];
const hue = (str) => { let h = 0; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ICO_C[h % ICO_C.length]; };
export function drawerCard(c) {
  const { S, esc } = c, L = S.vibe.appLog || []; if (!L.length) return "";
  const hit = L.filter((x) => x.vd === "hit").length;
  const icons = L.map((x, i) => `<button class="a6vb-ico" data-vblog="${i}">${BMU.on() ? `<b class="${x.vd || ""}" style="background:none;overflow:visible">${BMU.iconSVG(x, 40)}</b>` : `<b class="${x.vd || ""}" style="background:${hue(x.nm)}">${esc(String(x.nm || "앱").replace(/^내 앱:\s*/, "").slice(0, 1))}</b>`}<span>${esc(String(x.nm || "앱").replace(/^내 앱:\s*/, ""))}</span></button>`).join("");
  return `<div class="card"><details class="a6vb-box" data-vbdrawer><summary><b>앱 서랍</b> · 낸 앱 ${L.length}개 · 대박 ${hit}개 ▾</summary><div class="a6vb-drawer">${icons}</div>${BMU.b2on?.() && S.vibe.own?.free != null ? `<div class="a6vb-one" style="margin-top:6px">🏁 남의 일 없는 달 · 내 앱 매출이 처음으로 외주보다 많았던 달</div>` : ""}<div class="tiny muted" style="margin-top:6px">아이콘을 누르면 그 앱의 기록이 보여요.</div></details></div>`;
}
function logWin(c, i) {
  const { S, esc, won } = c, x = (S.vibe.appLog || [])[i]; if (!x) return;
  const mo = x.t0 === undefined || x.t0 === null ? null : Math.max(0, (x.t1 ?? S.t) - x.t0), dur = mo === null ? "" : mo >= 12 ? `${Math.floor(mo / 12)}년${mo % 12 ? ` ${mo % 12}달` : ""}` : `${mo}달`;
  const end = x.sold || x.soldFor ? `${won(x.sold || x.soldFor)}에 팔았어요` : x.st === "closed" || x.t1 !== undefined ? "접었어요" : "운영 중이에요";
  const row = (k, v) => (v ? `<div><span>${k}</span><b>${v}</b></div>` : "");
  c.openWin(`<h2>${esc(x.nm || "앱")} <button class="x" data-close>✕</button></h2>
    <div>${vdTag(x)}</div>
    <div class="a6vb-st" style="margin-top:8px">${row("누구", esc(pname(S, "who", x.who)))}${row("문제", esc(pname(S, "prob", x.prob)))}${row("수익", esc(pname(S, "pay", x.pay)))}${x.ch && VB.BM?.CH?.[x.ch] ? row("어디에", esc(VB.BM.CH[x.ch].n)) : ""}${row("최고 사용자", `${(x.best || 0).toLocaleString("ko-KR")}명`)}${row("운영", dur)}${row("판 값", x.sold || x.soldFor ? won(x.sold || x.soldFor) : "")}</div>
    ${BMU.B2sec ? `<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">${BMU.B2sec({ ...x, fq: null }, esc)}</div>` : ""}<div class="small" style="margin-top:8px">${esc(end)}</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>닫기</button></div>`);
}

// ───────── 새 앱 기획 창: 세 칸 카드 고르기 → 고를 때마다 점수가 하나씩 올라간다(웹소설 기획 완성도와 같은 맛) ─────────
let AC = null;
function tone(c, f, d = 0.12, type = "triangle", vol = 0.1) {
  try { if (!c.FX?.get?.().sound || typeof window === "undefined") return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {}
}
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
const sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(Math.round(v * 10) / 10);
const HINT = { "대박 예감": "good", "쪽박 경고": "bad" };
const qid = (s) => String(s).replace(/[^A-Za-z0-9_-]/g, ""); // 칸 id 는 영어 낱말(모듈 안 CSS 문자열이 전역 CSS 를 가려 CSS.escape 를 못 쓴다)
export function openPlan(c) {
  const S = c.S, { esc } = c; let cards = null;
  try { cards = VB.planCards(S); } catch (e) {}
  if (!cards?.who?.length || !cards?.prob?.length || !cards?.pay?.length) { c.toast([], "지금은 새 앱을 기획할 수 없어요"); return; }
  const pick = { who: null, prob: null, pay: null, ...(cards.sk ? { sk: null } : {}) }, reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let shown = 0, partsNow = {}, timers = [];
  const chip = (kind, x) => `<button class="a6vb-chip ${x.life ? "life" : ""}" data-vbpk="${kind}" data-k="${esc(x.k)}"${x.tip ? ` title="${esc(x.tip)}"` : ""}>${x.life ? "★ " : ""}${x.trend ? "🔥 " : ""}${esc(x.n)}${x.ai ? "<i>AI</i>" : ""}${x.life ? `<small>${esc(typeof x.life === "string" ? x.life : "내 인생")}</small>` : ""}</button>`;
  const lifeN = cards.who.filter((x) => x.life).length, trend = cards.prob.find((x) => x.trend);
  const UF = VB.undFx(S);
  const html = `<div class="a6vb-plan"><h2>새 앱 기획 <button class="x" data-close>✕</button></h2>
    <div class="tiny muted">운영 ${liveOf(S).length}/${maxAppsOf(S)} · 이번 달에 떠오른 카드예요. 다음 달이면 바뀌어요.</div>
    <div class="a6vb-sc"><span class="a6vb-sn cold" data-vbsn>0<small>점</small></span><span data-vbhint></span>${cards.sk ? `<span class="tiny" data-vbcb style="margin-left:8px"></span>` : ""}</div>
    <div class="a6vb-bar"><i data-vbbar></i></div>
    <div class="a6vb-parts" data-vbparts><span class="muted" data-vbempty style="grid-column:1/-1">칸을 고를 때마다 점수가 올라가요. 운은 만들기 시작할 때 굴려요.</span></div>
    <div class="a6vb-lab"><b>누구를 위한 앱</b><span>${lifeN ? `★ 인생 카드 ${lifeN}장 · 궁합이 좋을 때가 많아요` : "업종·도메인"}</span></div>
    <div class="a6vb-chips">${cards.who.map((x) => chip("who", x)).join("")}</div>${cards.ch ? BMU.ivRow() : ""}
    <div class="a6vb-lab"><b>무슨 문제를 푸나</b><span>${trend ? `🔥 올해 유행: ${esc(trend.n)}` : "AI 표시는 호출비가 붙어요"}</span></div>
    <div class="a6vb-chips">${cards.prob.map((x) => chip("prob", x)).join("")}</div>
    <div class="a6vb-lab"><b>어떻게 돈을 받나</b><span data-vbpaytip>광고형은 사용자 많고 돈은 적게</span></div>
    <div class="a6vb-chips">${cards.pay.map((x) => chip("pay", x)).join("")}</div>${BMU.planRows(cards, esc, S)}
    ${cards.sk ? `<div class="a6vb-lab"><b>무엇으로 만드나</b><span>웹·노코드는 심사 없이 웹에 바로 올려요</span></div><div class="a6vb-chips" data-vbskc><span class="tiny muted">문제를 고르면 카드가 나와요</span></div>` : ""}
    ${cards.mx ? `<div class="a6vb-lab"><b>분야 섞기</b><span>두 분야를 섞으면 운의 폭 ×${cards.vol} · 안 골라도 돼요</span></div><div class="a6vb-chips" data-vbmxc><span class="tiny muted">문제를 고르면 섞을 분야가 나와요</span></div>` : ""}
    ${BMU.nameRow ? BMU.nameRow() : ""}
    <div class="a6vb-btns" style="margin-top:12px"><span class="grow small" data-vbneed>${["세", "네", "다섯", "여섯"][(cards.sk ? 1 : 0) + (cards.ch ? 2 : 0)]} 칸을 다 고르면 작업 칸 수가 나와요</span></div>
    <div class="row" style="margin-top:6px;gap:6px"><button class="btn grow" data-close>그만두기</button><button class="btn gold grow" data-vbgo disabled style="opacity:.5">이걸로 만든다</button></div></div>`;
  c.openWin(html, (w) => {
    const $ = (s) => w.querySelector(s), sn = $("[data-vbsn]"), bar = $("[data-vbbar]"), parts = $("[data-vbparts]"), hint = $("[data-vbhint]"), go = $("[data-vbgo]");
    const later = (ms, f) => timers.push(setTimeout(f, ms));
    const showNum = (v) => { const x = Math.round(v); sn.firstChild.nodeValue = String(x); sn.classList.toggle("hot", x >= 80); sn.classList.toggle("cold", x <= 0); bar.style.width = `${Math.max(0, Math.min(100, x))}%`; sn.classList.remove("a6vb-bump"); void sn.offsetWidth; sn.classList.add("a6vb-bump"); };
    const full = () => !!(pick.who && pick.prob && pick.pay && (!cards.sk || pick.sk) && (!cards.ch || (pick.ch && pick.pr))); let lastR = null;
    const update = () => {
      timers.forEach(clearTimeout); timers = [];
      let r = null; try { r = VB.planScore(S, { ...pick }); } catch (e) { r = null; } lastR = r;
      if (!r) { if (full()) $("[data-vbneed]").textContent = "점수를 못 냈어요"; return; }
      // 새로 생기거나 바뀐 항목만 하나씩 더한다
      const P = (r.parts || []).filter((x) => x && x.v !== undefined), ch = P.filter((x) => partsNow[x.id] !== x.v);
      if (P.length) parts.querySelector("[data-vbempty]")?.remove();
      const gone = Object.keys(partsNow).filter((id) => !P.some((x) => x.id === id));
      gone.forEach((id) => { parts.querySelectorAll(`[data-pid="${qid(id)}"]`).forEach((el) => el.remove()); delete partsNow[id]; });
      const total = r.total ?? P.reduce((a, x) => a + x.v, 0), STEP = reduce ? 0 : 260;
      let base = shown - ch.reduce((a, x) => a + (partsNow[x.id] || 0), 0);
      ch.forEach((x, i) => later(i * STEP, () => {
        let el = parts.querySelector(`[data-pid="${qid(x.id)}"]`);
        const vcls = x.v > 0 ? "good" : x.v < 0 ? "bad" : "muted";
        if (!el) { parts.insertAdjacentHTML("beforeend", `<span class="muted in" data-pid="${esc(x.id)}">${esc(x.n)}</span><span class="v ${vcls} in" data-pid="${esc(x.id)}">${sgn(x.v)}</span>`); }
        else { const [a, b] = parts.querySelectorAll(`[data-pid="${qid(x.id)}"]`); a.textContent = x.n; b.textContent = sgn(x.v); b.className = `v ${vcls} in`; }
        partsNow[x.id] = x.v; base += x.v; shown = base; showNum(base); tone(c, SCALE[Math.min(SCALE.length - 1, Math.max(0, Math.round(base / 12)))] * (x.v < 0 ? 0.5 : 1), 0.14, x.v < 0 ? "sine" : "triangle");
      }));
      later(ch.length * STEP + (reduce ? 0 : 120), () => {
        shown = total; showNum(total);
        hint.innerHTML = r.hint && full() ? `<span class="a6vb-hint ${HINT[r.hint] || ""}">${esc(r.hint)}</span>${UF.on ? ` ${UTAG}` : ""}` : "";
        if (full() && r.hint === "대박 예감") tone(c, 1319, 0.25); else if (full() && r.hint === "쪽박 경고") tone(c, 220, 0.3, "sine");
        $("[data-vbneed]").innerHTML = full() ? `만들기 작업 <b>${r.need ?? "?"}칸</b>${cards.ch ? ` · 코디 사용량 약 ${c.won(Math.round((r.need || 0) * VB.VB_APP.ai.work * (S.pi || 1) * (S.vibe.aiX || 1)))}` : ""} · 다 만들면 출시 판정이 나와요` : `${["세", "네", "다섯", "여섯"][(cards.sk ? 1 : 0) + (cards.ch ? 2 : 0)]} 칸을 다 고르면 작업 칸 수가 나와요`;
        const cbEl = $("[data-vbcb]"); if (cbEl) cbEl.innerHTML = r.cb ? `${r.cb.nm ? `명조합 '${esc(r.cb.nm)}' ` : "조합 "}<b class="gold">${VB.VR.STARS2(r.cb.st)}</b>` : ""; // 12-15 묶음 4: 조합 별만(☆☆ · ★☆ · ★★)
        const ok = full() && r.done !== false; go.disabled = !ok; go.style.opacity = ok ? "" : ".5";
      });
    };
    const skC = $("[data-vbskc]"), skDraw = () => { if (!skC) return; const L = cards.sk[pick.prob] || []; if (!L.some((x) => x.k === pick.sk)) pick.sk = null; skC.innerHTML = L.map((x) => `<button class="a6vb-chip${pick.sk === x.k ? " on" : ""}" data-vbpk="sk" data-k="${esc(x.k)}">${esc(x.n)}<small>${x.web ? "웹 바로" : "앱 장터 심사"}</small></button>`).join(""); bindPk(skC); }; // 12-15 묶음 4: 스택 카드(문제마다 넷)
    const mxC = $("[data-vbmxc]"), mxDraw = () => { if (!mxC) return; const L = cards.mx[pick.prob] || []; if (!L.some((x) => x.k === pick.mx)) delete pick.mx; mxC.innerHTML = L.length ? L.map((x) => `<button class="a6vb-chip${pick.mx === x.k ? " on" : ""}" data-vbmx="${esc(x.k)}">+ ${esc(x.n)}</button>`).join("") : `<span class="tiny muted">이 문제의 분야로는 섞을 수 없어요</span>`; mxC.querySelectorAll("[data-vbmx]").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); pick.mx = pick.mx === b.dataset.vbmx ? undefined : b.dataset.vbmx; if (!pick.mx) delete pick.mx; mxDraw(); update(); }; }); }; // 12-15 묶음 6: 섞을 분야(다시 누르면 뺀다)
    const bindPk = (root) => root.querySelectorAll("[data-vbpk]").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.vbpk; pick[k] = b.dataset.k; w.querySelectorAll(`[data-vbpk="${k}"]`).forEach((x) => x.classList.toggle("on", x === b)); if (k === "pay") { const x = cards.pay.find((y) => y.k === pick.pay); if (x?.tip) $("[data-vbpaytip]").textContent = x.tip; } if (k === "prob") { skDraw(); mxDraw(); } BMU.onPick(w, S, pick, cards, k, c); if (k === "prob" || k === "who") BMU.ivDraw(w, S, pick); update(); }; });
    bindPk(w); BMU.onPick(w, S, pick, cards, "init", c);
    { const ivb = $("[data-vbiv]"); if (ivb) ivb.onclick = (e) => { e.stopPropagation(); if (!pick.who) return; c.closeWin(); c.doAct("vb_iv", pick.who); }; } /* 12-20 고객 인터뷰 */
    setTimeout(update, reduce ? 0 : 350); // 창이 열리면 기본기(기획서·실력·평판·경험) 줄부터 오른다
    go.onclick = (e) => { e.stopPropagation(); if (!full()) return; timers.forEach(clearTimeout); const nm = $("[data-vbnm]")?.value?.trim(); if (nm && VB.BM2 && !VB.BM2.cleanName(nm)) { c.toast([], "이름은 2~16자예요"); return; } const r = VB.startApp(S, { ...pick, ...(nm ? { nm } : {}) }); c.closeWin(); if (r?.msg) c.toast([], r.msg); c.save(); c.render(); };
  });
}

// 앱 칸 버튼(옛 보드 · 단계 보드 모두)
export function bindApps(c) {
  const S = c.S, done = (r) => { if (r?.msg) c.toast([], r.msg); c.save(); c.render(); };
  const findA = (id) => appsOf(S).find((a) => String(a.id) === String(id));
  c.q("[data-vbprice]", (el) => { const [id, d] = el.dataset.vbprice.split(":"), A = findA(id); if (!A) return; if (A._old) VB.setAppPrice(S, (A.price || 2) + +d); else { const r = VB.setAppPrice(S, A.id, (A.price || 2) + +d); if (r && r.ok === false && r.msg) c.toast([], r.msg); } c.save(); c.render(); });
  c.q("[data-vbplan]", () => openPlan(c));
  c.q("[data-vbstore]", (el) => BMU.storeWin(c, findA(el.dataset.vbstore))); /* 12-20 장터 화면 */
  c.q("[data-vblog]", (el) => logWin(c, +el.dataset.vblog));
  c.q("[data-vbchg]", (el) => BMU.chgWin(c, findA(el.dataset.vbchg))); /* 12-21 BM 한 칸 바꾸기 */
  c.q("[data-vbclose]", (el) => { const A = findA(el.dataset.vbclose); if (!A) return; c.openWin(`<h2>'${c.esc(A.nm || "내 앱")}' 접기</h2><div class="small">사용자 ${A.users || 0}명에게 종료 안내를 보내고 서버를 내려요. 매출과 서버비가 같이 사라져요. 앱 서랍에 기록으로 남아요. 되돌릴 수 없어요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만두기</button><button class="btn danger grow" data-vbyes>접기</button></div>`, (w) => { w.querySelector("[data-vbyes]").onclick = () => { c.closeWin(); done(A._old ? VB.closeApp(S) : VB.closeApp(S, A.id)); }; }); });
  c.q("[data-vbsellapp]", (el) => { const A = findA(el.dataset.vbsellapp); if (!A || !fn("sellApp")) { c.toast([], "아직 팔 곳이 없어요"); return; } const v = appNums(S, A).val; c.openWin(`<h2>'${c.esc(A.nm || "내 앱")}' 팔기</h2><div class="small">${v ? `지금 값 약 <b class="gold">${c.won(v)}</b>. ` : ""}사는 쪽이 사용자와 코드를 넘겨받고, 이 앱의 매출은 끊겨요. 앱 서랍에 판 값이 남아요. 되돌릴 수 없어요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만두기</button><button class="btn gold grow" data-vbyes>판다</button></div>`, (w) => { w.querySelector("[data-vbyes]").onclick = () => { c.closeWin(); done(VB.sellApp(S, A.id)); }; }); });
}

export function page(c) {
  css();
  const { S, esc, won, boardHead, actRow, meter } = c, V = S.vibe, UF = VB.undFx(S), G = VBS.stg(S), g = V.lv, X = VBS.next(S);
  const need = VB.fixNeed(S), sp = VB.speed(S), pi = S.pi || 1;
  const nw = (k) => (G.nw[k] ? '<span class="a6vb-new">새로</span>' : ""), at = (k) => (G.nw[k] ? ` data-a6vbnew="${k}"${G.fx ? ' data-a6vbfxw="1"' : ""}` : "");
  const card = (k, title, small, body) => `<div class="card"${k ? at(k) : ""}><div class="a6vb-h"><span><b>${title}</b>${k ? nw(k) : ""}</span>${small ? `<span class="tiny muted" style="flex:0 1 auto;text-align:right">${small}</span>` : ""}</div>${body}</div>`;
  // 보이는 칸(단계 또는 이미 쓰고 있는 것)
  const hasApp = appsOf(S).length > 0 || (V.appLog || []).length > 0, hasRet = V.rets.length > 0 || V.as > 0 || V.debt > 0 || need > 0 || V.agent; // 12-01 앱 공방: V.app 하나 → V.apps
  const showScope = g >= 2 || (V.scope || "std") !== "std";
  const showRet = g >= 2 || hasRet, showApp = hasApp || V.projects.some((p) => p.own === "app") || g >= 3, showAgent = g >= 4 || V.agent;
  const risk = (p) => (UF.pro && !p.own ? `<div class="tiny muted" style="margin-top:4px" data-vbund="risk">${UTAG} 범위가 늘 위험 달마다 ${Math.round(VB.creepP(S, p) * 100)}%${p.redo ? "" : ` · 재작업 위험 ${Math.round(VB.redoP(S, p) * 100)}%`}</div>` : "");

  // 1) 만드는 중(주 행동) + 코디 도구 · 공부는 펼치기
  const proj = V.projects.map((p) => `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(p.nm)}</div>
      <div class="tiny">${p.own ? `<span class="tag gold">${p.own === "app" ? "내 앱" : "내 일"}</span>` : `<span class="tag">${esc(VB.CH[p.ch]?.n || "")}</span><span class="tag ${p.due < 0 ? "red" : p.due <= 1 ? "gold" : ""}">${p.due < 0 ? `마감 ${-p.due}달 지남` : `마감 ${p.due}달`}</span>`}${p.dom ? `<span class="tag gold">${esc(VB.DOMS[p.dom]?.n || "")}</span>` : ""}${!p.own && VB.rpgOn(S) ? `<span class="a6vb-what">${esc(VB.whatChip(S, p))}</span>` : ""}${p.lock ? '<span class="tag red">검수 답 대기(다음 달 재작업)</span>' : p.redo ? '<span class="tag red">재작업 · 잔금 70%</span>' : ""}${p.spec ? '<span class="tag green">정의서 있음</span>' : ""}${p.vague ? '<span class="tag red">요구사항 모호</span>' : ""}${p.creep ? `<span class="tag">수정 요청 ${p.creep}번</span>` : ""}</div></div>
      <div style="text-align:right">${p.price ? `<div class="gold" style="font-weight:900">${won(p.price)}</div><div class="tiny muted">잔금 ${won(p.price - (p.dep || 0))}</div>` : '<div class="tiny muted">무보수</div>'}</div></div>
      ${meter(p.done, p.need, "var(--blue)")}
      <div class="row" style="margin-top:6px"><span class="small grow">진도 <b>${Math.min(p.done, p.need)}/${p.need}</b></span>${p.lock ? "" : `<button class="btn sm gold" data-act="vb_build" data-arg="${p.id}">코디로 만들기 ⚡1</button>`}</div></div></div>`).join("");
  const toolBtns = VB.TOOL.map((t, i) => `<button class="btn sm ${V.tool === i ? "gold" : ""}" data-vbtool="${i}">${esc(t.n)}<br><span class="tiny">월 ${won(Math.round(t.c * (V.tp || 1) * pi))} · 속도 ×${t.sp}</span></button>`).join("");
  const tool = more(`코디 도구 · ${esc(VB.TOOL[V.tool]?.n || "")} · 바꾸기`, `<div class="row wrap" style="gap:6px">${toolBtns}</div><div class="tiny muted" style="margin-top:4px">구독료는 수시로 바뀌어요${V.tp && V.tp !== 1 ? ` (지금 기본가의 ×${V.tp.toFixed(2)})` : ""}.${V.tqT > 0 ? ` 도구 상태 ×${V.tq} (${V.tqT}개월)` : ""} 무료는 느리고, 프로는 빠르지만 비싸요.</div>`, "a6vb-box");
  const study = more(`기술 이해 ${Math.round(V.tech)} · 공부하기`, `<div class="acts" style="padding:0">${actRow("vb_study")}</div>`, "a6vb-box");
  const nPaid = V.projects.filter((p) => !p.own).length;
  const build = card("build", "만드는 중", `외주 ${nPaid}/${VB.maxProj(S)}건`,
    `${proj || `<div class="a6vb-one">만들 게 없어요. 아래에서 의뢰를 맡으면 여기서 만들어요.</div>`}${proj ? `<div class="a6vb-one">만들기 한 번에 약 ${sp.toFixed(1)}칸. ${V.projects.some((p) => p.own === "auto") ? "이걸 끝내면 다음은 내 소개 사이트예요." : "마감이 가까운 것부터요."}</div>` : ""}${aiCostLine(c)}${tool}${study}`);

  // 2) 일 받기: 의뢰함 + 영업(열린 채널만) + 계약서 범위(2단계부터, 펼치기)
  const offers = V.offers.map((o) => { const ch = VB.CH[o.ch]; return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(o.nm)}</div>
      <div class="tiny"><span class="tag">${esc(ch.n)}</span>${o.dom ? `<span class="tag gold">내 도메인 · ${esc(VB.DOMS[o.dom]?.n || "")}</span>` : `<span class="tag">${esc(VB.INDS[o.ind]?.n || "")}</span>${VB.domOn(S) ? '<span class="tag">도메인 밖</span>' : ""}`}${VB.rpgOn(S) ? `<span class="a6vb-what">${esc(VB.whatChip(S, o))}</span>` : ""}${ch.fee ? `<span class="tag red">수수료 ${Math.round(ch.fee * 100)}%</span>` : ""}${o.bid ? `<span class="tag red">경쟁 견적 ${o.bid}곳 · 따낼 확률 ${Math.round(VB.winP(S, o) * 100)}%</span>` : ""}${o.exp <= 1 ? '<span class="tag red">답장 이번 달까지</span>' : ""}</div></div>
      <div style="text-align:right"><div class="gold" style="font-weight:900">${o.price ? won(o.price) : "무료"}</div><div class="tiny muted">작업 ${o.need}칸 · 마감 ${o.due}달</div></div></div>
      <div class="row" style="margin-top:6px"><span class="tiny muted grow">${o.price ? `착수금 ${won(Math.round(o.price * 0.3))} 바로` : "후기용 파일럿"}</span><button class="btn sm" data-vbdrop="${o.id}">거절</button><button class="btn sm gold" data-vbtake="${o.id}">${o.bid ? "견적 넣기" : "맡기"}</button></div>${risk(o)}</div></div>`; }).join("");
  const open = ([k, ch]) => !(V.lv < ch.lv || (k === "pkg" && !V.niche));
  const sell = Object.entries(VB.CH).filter(open).map(([k, ch]) => `<button class="btn sm" data-act="vb_sell" data-arg="${k}">${esc(ch.n)} ⚡1</button>`).join("");
  const sc = VB.scopeOf(S);
  const scope = showScope ? `<details class="more a6vb-box"${at("scope")}><summary>계약서 범위 · ${esc(sc.n)}${nw("scope")} ▾</summary><div class="more-b"><div class="row wrap" style="gap:6px">${Object.entries(VB.VB_F30.scope).map(([k, o]) => `<button class="btn sm ${(V.scope || "std") === k ? "gold" : ""}" data-vbscope="${k}">${esc(o.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">${esc(sc.tip)} (답장 ×${sc.win} · 수정 요청 ×${sc.creep})</div>${UF.pro ? `<div class="tiny muted" style="margin-top:6px" data-vbund="scope">${UTAG} 견적이 정확해져 수정 요청 ×${VB.VB_UND.creep} · 재작업 ×${VB.VB_UND.redo}. 의뢰마다 위험이 보여요.</div>` : ""}</div></details>` : "";
  const take = card("sell", "일 받기", `의뢰 ${V.offers.length}건`,
    `${offers || `<div class="a6vb-one">들어온 의뢰가 없어요. 영업으로 받아 와요.</div>`}
    <div class="row wrap" style="margin-top:8px;gap:6px">${sell}</div>
    ${boomLine(c)}${focusBox(c)}${more("채널과 시기", `<div class="tiny muted">1~3월(개업·신학기)과 연말에 의뢰가 많고, 7~8월은 조용해요.</div>` + Object.entries(VB.CH).filter(open).map(([, ch]) => `<div class="tiny muted">${esc(ch.n)}: ${esc(ch.tip)}</div>`).join(""), "a6vb-box")}${scope}`);

  // 3) 유지보수(2단계부터, 또는 이미 계약 · AS · 부채가 있으면)
  const domCnt = V.rets.filter((t) => VB.retIsDom(S, t)).length, outCnt = V.rets.length - domCnt;
  const rets = !showRet ? "" : card("ret", "유지보수", `계약 ${V.rets.length}/${VB.maxRets(S)}건 · 이번 달 <b class="${V.agent || V.fx >= need ? "good" : "bad"}">${V.agent ? "하청" : `${V.fx}/${need}칸`}</b>`,
    `<div class="row wrap tiny" style="margin-top:4px;gap:4px">${V.rets.map((t) => `<span class="tag ${VB.domOn(S) && !VB.retIsDom(S, t) ? "red" : "green"}">${esc(t.nm)} 월 ${won(Math.round(t.fee * VB.mHeat(S)))}${VB.retIsDom(S, t) && VB.retFee(S, t) > t.fee ? ` → 재계약 때 ${won(Math.round(VB.retFee(S, t) * VB.mHeat(S)))}` : ""}</span>`).join("")}${V.as > 0 ? `<span class="tag gold">무상 AS ${Math.ceil(V.as)}건</span>` : ""}${V.debt > 0 ? `<span class="tag red">기술 부채 ${V.debt}달</span>` : ""}</div>
    <div class="a6vb-one">${V.rets.length ? "건당 0.5칸, 내 앱 1칸 이상. 밀리면 계약이 끊기고 앱 사용자가 떠나요." : "아직 계약이 없어요. 납품하면 가끔 매달 맡기고 싶다는 곳이 생겨요."}</div>
    ${V.debt > 0 ? '<div class="tiny bad" style="margin-top:4px">예전 버전에 묶어 둔 코드: 유지보수 +1칸, 장애·해지 위험 ↑. 공부 한 번에 3달씩 줄어요.</div>' : ""}
    ${VB.domOn(S) ? more(`도메인 계약 ${domCnt}건 · 밖 ${outCnt}건${outCnt ? ` (해지 위험 +${Math.round(VB.retOutQuit(S) * 100)}%p)` : ""}`, `<div class="tiny muted">새 계약은 내 도메인 건 납품에서 나오고, 월 유지보수비는 ${VB.VB_CH.x.renew}달마다 재계약 때 이해도를 따라 올라요. 한 도메인에 ${VB.VB_CH.x.retPer[0]}건, 이해도 ${VB.VB_CH.x.hiU}부터 ${VB.VB_CH.x.retPer[1]}건(해지도 줄어요). 도메인 밖 계약은 해마다 해지 위험이 커져요.</div>`, "a6vb-box") : ""}
    ${V.agent || !(need > 0 || V.as > 0) ? "" : `<div class="acts" style="padding:0;margin-top:6px">${actRow("vb_fix")}</div>`}
    ${showAgent ? `<div class="acts" style="padding:0;margin-top:6px"${at("agent")}>${actRow("vb_agent", undefined, V.agent ? "하청 계약 해지" : "하청 개발자 계약(반복 수입 30% + 월 50만, 투잡 칸 +1)")}${nw("agent")}</div>` : ""}`);

  // 4) 내 앱(3단계부터, 또는 이미 있으면). 12-01 앱 공방: 앱 카드 여러 장 + 새 앱 기획 + 앱 서랍
  const app = !showApp ? "" : appsCard(c, { nw: nw("app"), at: at("app") }) + drawerCard(c);

  // 5) 도메인(시간으로 열린다: 3년 차 예고, 6년 차 본 사건). 이해도는 여기 한 곳에만(공통 카드의 도메인 막대는 숨김)
  const dm = V.dom || { pre: 0, on: 0, picks: [], u: {} }, DC = VB.VB_CH.dom;
  const domCard = !dm.pre ? "" : !dm.on ? card("", "도메인 <span class=\"tag\">예고</span>", "", `<div class="a6vb-one">발주처가 "업계를 아는 사람"을 찾기 시작했어요. 6년 차쯤 내 분야를 정해야 할 때가 와요.</div>`)
    : card("", `도메인 <small>${dm.picks.length}/${DC.max}</small>`, `손님 풀 ${Math.round(VB.domReach(S) * 100)}%`,
      `<div class="a6vb-one">고른 분야의 일은 이해도가 찰수록 제값을 받아요(100 = 단가 100%).</div>
      ${UF.top ? `<div class="tiny muted" style="margin-top:4px" data-vbund="out">${UTAG} 도메인 밖 문의가 덜 줄어요(−${Math.round(DC.outCut * 100)}% → −${Math.round(VB.domOutCut(S) * 100)}%)</div>` : ""}
      ${dm.picks.map((k) => { const u = dm.u[k] || 0, src = VB.domSources(S, k), gn = VB.domGain(S, k); return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(VB.DOMS[k].n)}</div><div class="tiny">이해도 <b>${Math.round(u)}</b>/100 · 지금 단가 <b class="${u >= 100 ? "good" : "gold"}">${Math.round(VB.domPriceMul(S, k) * 100)}%</b> · 달마다 +${gn.toFixed(1)}</div></div><button class="btn sm" data-vbdomswap="${k}">바꾸기</button></div>
        ${meter(u, 100, "var(--gold)")}
        ${more("오르는 길", `<div class="tiny">${src.map((x) => `<div class="${x.on ? "" : "muted"}">${x.on ? "✓" : "·"} ${esc(x.n)} <span class="muted">달마다 +${x.v}</span></div>`).join("")}<div>· 업계 모임 <span class="muted">한 번에 +${DC.meet[0]}~${DC.meet[1]}(${DC.meetGap}달에 한 번)</span></div><div>· 이 분야 일 납품 <span class="muted">건마다 +${DC.deliver}</span></div></div>`, "a6vb-box")}
        <div class="row" style="margin-top:6px"><span class="grow"></span><button class="btn sm gold" data-act="vb_meet" data-arg="${k}">업계 모임 ⚡1</button></div></div></div>`; }).join("")}
      ${dm.picks.length < DC.max ? `<div class="small" style="margin-top:6px">${dm.picks.length ? "한 분야 더 고를 수 있어요" : `내 분야를 고르세요. 고르기 전까지는 문의가 ${Math.round(VB.domReach(S) * 100)}%만 들어와요`}</div>
        <div class="row wrap" style="margin-top:6px;gap:6px">${VB.domSuggest(S).map((k) => `<button class="btn sm" data-vbdompick="${k}">${esc(VB.DOMS[k].n)}${VB.domGain(S, k) > 0 ? `<br><span class="tiny">달마다 +${VB.domGain(S, k).toFixed(1)}</span>` : ""}</button>`).join("")}</div>
        ${more("고르기 전에", '<div class="tiny muted">한 번 고르면 바꿀 때 쌓은 이해도가 사라져요. 내 회사·주변 사람·다른 투잡과 맞는 분야가 빨리 차요.</div>', "a6vb-box")}` : ""}`);

  // 6) 다음 단계까지(늘 맨 아래)
  const L = V.last, N = X.next, lvI = VB.LV[g];
  const nextC = `<div class="card"${at("next")}><div class="a6vb-h"><span><b>${N ? `다음 단계: ${esc(N.name)}` : "끝 단계예요"}</b>${nw("next")}</span><span class="tiny muted" style="flex:0 1 auto">지금 ${g}단계 · ${esc(lvI.n)}</span></div>
    ${N ? `${meter(X.pct, 100, "var(--gold)")}<div class="a6vb-items">${N.items.map((x) => `<span>${esc(x.n)}${x.n === "한 업종 사례" && N.ind ? `(${esc(VB.INDS[N.ind]?.n || "")})` : ""} <b class="${x.ok ? "ok" : ""}">${x.now.toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}${x.unit}</b></span>`).join("")}</div>`
      : `<div class="a6vb-one">열 수 있는 칸은 다 열었어요. 매각할지, 키울지, 퇴사할지는 내가 정해요.</div>`}
    ${more(`지난달 순이익 ${L ? won(L.profit) : "-"} · 평판 ${Math.round(V.rep)} · 후기 ${V.refs}건`, `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${L ? won(L.profit) : "-"}</div></div><div><div class="k">평판</div><div class="v gold">${Math.round(V.rep)}</div></div><div><div class="k">기술 이해</div><div class="v">${Math.round(V.tech)}</div></div><div><div class="k">후기</div><div class="v">${V.refs}건</div></div></div><div class="tiny muted" style="margin-top:4px">"${esc(lvI.line)}"</div>`, "a6vb-box")}</div>`;

  // 11-30 QA: 세차 · 과외처럼 1단계에서는 공통 이해도 카드를 숨기고(맨 위는 늘 "만드는 중"), 2단계부터 일 받기 아래에 둔다
  const undC = g >= 2 ? undBoardCard(S, "vibe") : "";
  return `<div class="a6vb-head"${undC ? "" : " data-a6und-off"}>${boardHead("vibe", false, undefined, true)}</div>${ttlBand(c)}${build}${fieldBox(c, card)}${treeCard(c, card)}${lateCard(c)}${take}${undC ? `<div class="a6vb-head">${undC}</div>` : ""}${domCard}${rets}${app}${nextC}`;
}

let fxT = 0;
// 12-15 분야 RPG 묶음 5(VB_RPG_ON): 칭호 띠 · 스킬 트리 카드. 아직 일어나지 않은 판(운영판)은 그리지 않는다. 찍을 수 있는 칸만 버튼
let trOpen = false, ttlOpen = false; // 펼침 상태는 화면에만 둔다(다시 그려도 그대로라 화면이 튀지 않는다)
function lateCard(c) { // 12-15 묶음 6: 10년 뒤(섞기가 생긴 뒤에만)
  const { S, esc } = c, X = VB.lateView(S); if (!X) return "";
  const nf = X.nf ? `<div class="a6vb-nf"><b>신분야 '${esc(X.nf.n)}'</b><small>${esc(VB.VR.fieldN(X.nf.a))} × ${esc(VB.VR.fieldN(X.nf.b))} · 시장 ${X.mk}%${X.cp ? " · 따라 하는 외주자가 늘었다" : " · 아직 나 혼자"} · 패키지 단가 +${X.pay}%</small>
    <div class="a6vb-nfr"><input data-vbnfname maxlength="${X.nmax}" value="${esc(X.nf.n)}" aria-label="신분야 이름"><button class="btn sm" data-vbnfgo>이름 바꾸기</button></div></div>` : "";
  return `<div class="card"><div class="a6vb-h"><span><b>분야 섞기</b></span><span class="tiny muted">섞은 앱 ${X.mn} · 섞은 패키지 ${X.pk}</span></div>${X.open ? `<div class="tiny muted">앱 기획 창에서 Lv7 두 분야를 섞을 수 있어요. 운의 폭 ×${X.vol}</div>` : ""}${nf}</div>`;
}
function ttlBand(c) {
  const { S, esc } = c, B = VB.titleBand(S); if (!B) return "";
  const cur = B.cur ? B.name(B.cur) : "칭호 띠를 내려 두었다";
  const list = ttlOpen ? `<div class="a6vb-ttls">${B.ids.map((id) => `<button class="${id === B.cur ? "on" : ""}" data-vbttlpick="${id}"><b>${esc(B.name(id))}</b><small>${esc(B.how(id))}</small></button>`).join("")}<button data-vbttlpick=""><b>띠 내리기</b><small>칭호를 걸지 않는다</small></button></div>` : "";
  return `<div class="a6vb-ttl" data-vbttl><span>🏷</span><b>${esc(cur)}</b><small>칭호 ${B.ids.length}개 ${ttlOpen ? "▴" : "▾"}</small></div>${list}`;
}
function treeCard(c, card) {
  const { S, esc } = c, X = VB.treeView(S); if (!X || (!X.pts && !X.st.c1)) return "";
  const D = X.def, T = X.st, m = T.c1 ? D.dirs[T.c1.d] : null, can = new Set(X.open), job = m ? (T.c2 ? m.c2 : m.c1) : "견습 바이브코더";
  const chip = (x, tier) => { const got = T.got[x.id] === 1, half = T.got[x.id] === 0.5, ok = can.has(x.id), cost = half ? D.cost.half : D.cost[tier];
    return `<div class="a6vb-trn${got ? " on" : half ? " half" : ok ? " can" : ""}${x.end ? " end" : ""}"${ok ? ` data-vbtree="${x.id}"` : ""}><b>${esc(x.n)}</b><small>${esc(x.d)}</small>${ok ? `<em>${cost}점${half ? " · 반쯤 찍힘" : ""}</em>` : half ? "<em>반쯤 찍힘</em>" : ""}</div>`; };
  const line = (L, tier) => `<div class="a6vb-trl">${L.map((x) => chip(x, tier)).join("")}</div>`;
  const others = m ? Object.keys(D.dirs).filter((k) => k !== T.c1.d) : [];
  const body = !trOpen ? "" : `
    <div class="a6vb-trh">견습</div>${line(D.base, "base")}
    ${m ? `<div class="a6vb-trh">1차판 · ${esc(m.n)}${m.c1 !== m.n ? ` <small>${esc(m.c1)}</small>` : ""}</div>${line(m.s1, "s1")}
    <div class="a6vb-trh">다른 방향 <small>${X.sub}/${D.sub}칸</small></div>${others.map((k) => `<div class="a6vb-trsub"><span>${esc(D.dirs[k].n)}</span>${line(D.dirs[k].s1, "s1")}</div>`).join("")}` : ""}
    ${m && T.c2 ? `<div class="a6vb-trh">운영판 · ${esc(m.n)} <small>${esc(m.c2)}</small></div>${line(m.s2, "s2")}${others.filter((k) => D.dirs[k].s2.some((x) => T.got[x.id])).map((k) => `<div class="a6vb-trsub"><span>${esc(D.dirs[k].n)}</span>${line(D.dirs[k].s2.filter((x) => T.got[x.id]), "s2")}</div>`).join("")}` : ""}
    ${Object.values(D.groups).filter((g) => !g.need || T[g.need]).map((g) => `<div class="a6vb-trh">${esc(g.n)}</div>${line(g.nodes, "grp")}`).join("")}
    ${m && !T.c2 ? `<div class="a6vb-trh">주방향 <small>바꾸면 옛 주방향 칸은 ${D.sub}칸까지 남고 나머지는 포인트로 돌아와요</small></div><div class="a6vb-trdir">${Object.keys(D.dirs).map((k) => `<button class="btn sm ${k === T.c1.d ? "gold" : ""}" ${k === T.c1.d ? "disabled" : `data-vbtrdir="${k}"`}>${esc(D.dirs[k].n)}</button>`).join("")}</div>` : ""}
    <div class="tiny muted" style="margin-top:6px">포인트는 보드 단계 · 분야 벽 · 업의 이해도 등급에서 생겨요. 행동력은 들지 않아요.</div>`;
  return `<div class="card"><div class="a6vb-h" data-vbtropen style="cursor:pointer"><span><b>스킬 트리 · ${esc(job)}</b></span><span class="tiny muted" style="flex:0 1 auto;text-align:right">${X.free ? `<em class="a6vb-trpt">포인트 ${X.free}</em> ` : ""}${trOpen ? "접기 ▴" : "펼치기 ▾"}</span></div>${body}</div>`;
}
// 12-15 분야 RPG(VB_RPG_ON): 간판 분야 — 그 분야 의뢰가 더 자주 온다. 행동력 없음
// 12-15 분야 RPG 묶음 3: 지금 붐 · 몰림 · 가격 붕괴 · 포트폴리오 이미지(지금 상태만, 다음 붐은 적지 않는다)
function boomLine(c) {
  const { S, esc } = c, R = S.vibe?.rpg; if (!VB.rpgOn(S)) return "";
  const X = VB.VR, b = X.boomNow(R, S.t), im = X.imageOf(R), L = [];
  if (b) { const cw = X.crowdOf(R, S.t, b.f); L.push(`요즘: <b>${esc(b.nm)}</b> · ${b.rev ? `${esc(X.fieldN(b.f))} 문의가 줄고 ${esc(X.fieldN(b.up))} 문의가 늘었어요` : `${esc(X.fieldN(b.f))} 의뢰가 많아요`} · ${b.a + 1}달째${b.rev ? "" : ((pm) => cw > 1 ? ` · 외주자가 몰려 ${esc(X.fieldN(b.f))} 재능마켓·공고 단가 ${pm >= 1 ? "+" : "−"}${Math.round(Math.abs(pm - 1) * 100)}%` : X.hotOf(R, S.t, b.f) > 1 ? ` · 막 뜬 붐이라 ${esc(X.fieldN(b.f))} 재능마켓·공고 단가 +${Math.round((pm - 1) * 100)}%` : "")(X.priceMul(R, S.t, b.f, "post") / (R.cr && R.cr.f === b.f && S.t < R.cr.t1 ? X.VB_BM.crash.mul : 1))}`); } // 묶음 7: 단가 식은 엔진과 같은 priceMul(붕괴는 아랫줄이 따로 말함)
  if (R.cr && S.t < R.cr.t1) L.push(`${esc(X.fieldN(R.cr.f))} 붐이 식은 뒤라 재능마켓·공고 견적이 −${Math.round((1 - X.VB_BM.crash.mul) * 100)}%예요`);
  if (im) L.push(`포트폴리오: ${esc(X.fieldN(im))} 전문 <span class="muted">(다른 분야 견적은 조금 덜 따요)</span>`);
  return L.length ? `<div class="tiny" style="margin:6px 0">${L.map((x) => `<div>${x}</div>`).join("")}</div>` : "";
}
// QA 12-15(묶음 3·4): 붐 줄 단가 %는 엔진(rpgOffer)과 같은 식(Lv7 ×1.05 · 0.6~1.1 묶음), 지인 채널은 몰림이 없어 '재능마켓·공고'로 밝힌다
// QA 12-15: 접힘 제목은 '간판 분야'로 고정(이름을 넣으면 바꿀 때 펼치기가 닫히고 화면이 튄다). 지금 간판은 안쪽 첫 줄
function focusBox(c) {
  const { S, esc } = c, R = S.vibe?.rpg; if (!VB.rpgOn(S)) return "";
  const F = VB.VR.FIELDS, cur = R.focus, fs = VB.VR.openFields(R);
  const done = fs.filter((f) => (R.fd[f] || 0) > 0).map((f) => `${esc(F[f].n)} ${R.fd[f]}건`).join(" · ");
  return more("간판 분야", `<div class="small" style="margin-bottom:6px">지금 간판: <b>${cur ? esc(F[cur].n) : "아직 없음"}</b></div><div class="row wrap" style="gap:6px">${fs.map((f) => `<button class="btn sm ${cur === f ? "gold" : ""}" data-vbfocus="${f}">${esc(F[f].n)}</button>`).join("")}</div>
    <div class="tiny muted" style="margin-top:4px">간판으로 내건 분야의 의뢰가 더 자주 들어와요. 의뢰마다 누구(업종)와 무엇(분야 · 기능)이 붙어요.${done ? ` 지금까지 ${done}.` : ""}${cur && !VB.focusFree(S) ? " 간판은 석 달에 한 번 바꿀 수 있어요. 아직 석 달이 안 됐어요." : ""}</div>`, "a6vb-box");
}
// 12-15 분야 RPG 묶음 2(VB_RPG_ON): 분야 Lv · 벽 · 공부 · 개발자 모임 · 기술 영상. 지금 상태만 보여 준다(앞으로 붙을 힘·남은 달은 적지 않는다)
function fieldBox(c, card) {
  const { S, esc, meter } = c, R = S.vibe?.rpg; if (!VB.rpgOn(S)) return "";
  const X = VB.VR, F = X.FIELDS, fs = Object.keys(R.gxp).filter((f) => F[f] && (R.gxp[f] || 0) > 0).sort((a, b) => (R.focus === b) - (R.focus === a) || (R.gxp[b] || 0) - (R.gxp[a] || 0));
  if (!fs.length) return "";
  const vl = VB.videoLeft(S), met = R.mt === S.t;
  const pw = (f) => { const L = X.gLv(R, f), G = X.VB_G, o = []; if (L >= 2) o.push(`만들기 속도 +${Math.round(G.spd * (Math.min(L, G.upTo) - 1) * 100)}%`); if (L >= 2) o.push("이 분야 의뢰가 더 자주 와요"); if (L >= 7) o.push("새 의뢰 단가가 조금 더"); if (L >= 10) o.push("해마다 출강·심사"); return o.join(" · "); };
  const btns = (f) => `<div class="row wrap" style="gap:6px;margin-top:6px"><button class="btn sm" data-act="vb_study" data-arg="${f}">코드 뜯어보기 ⚡1</button><button class="btn sm" data-act="vb_devm" data-arg="${f}"${met ? " disabled" : ""}>개발자 밋업 ⚡1</button><button class="btn sm" data-vbvid="${f}"${vl > 0 ? "" : " disabled"}>출시 회고 영상 ${vl}/${X.VB_G.per.video}</button></div>`;
  const wallBox = (f) => { const I = VB.wallInfo(S, f); if (!I) return "";
    const st = I.wait ? "한 번 막혔어요. 지금은 숨 고르는 중이에요. 모은 재료는 그대로 있어요." : I.ready ? "재료가 모였어요." : I.n === 0 ? "재료 세 칸 중 두 칸을 모으면 벽에 부딪칠 수 있어요." : "납품 칸과 한 칸 더를 모으면 벽에 부딪칠 수 있어요.";
    return `<div class="a6vb-box" style="margin-top:6px;padding:6px 8px;border:1px dashed var(--gold);border-radius:8px"><div class="small"><b>${esc(I.name)}</b> 앞에 섰어요 <span class="tiny muted">(경험치가 여기서 멈춰요)</span></div>
      ${I.slots.map((x) => `<div class="a6vb-slot"><b class="${x.ok ? "ok" : ""}">${x.ok ? "✓" : "·"}</b><span class="grow">${esc(x.n)} <span class="tiny muted">${esc(x.how)}</span></span></div>`).join("")}
      <div class="tiny ${I.ready && !I.wait ? "gold" : "muted"}" style="margin-top:4px">${st}</div></div>`; };
  const row = (f) => { const L = X.gLv(R, f), b = X.lvBar(R, f), p = pw(f);
    return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(F[f].n)}<span class="a6vb-lv">Lv${L}</span> <span class="tiny muted">${esc(X.lvName(L))}${R.focus === f ? " · 간판" : ""}</span></div>
      ${p ? `<div class="tiny muted">${p}</div>` : ""}</div><div class="tiny muted" style="text-align:right">납품 ${R.fd[f] || 0}건</div></div>
      ${b ? meter(b[0], b[1], X.atWall(R, f) ? "var(--gold)" : "var(--blue)") : ""}${wallBox(f)}${btns(f)}</div></div>`; };
  const top = fs.slice(0, 3), rest = fs.slice(3), dex = cbDexBox(c);
  return card("", "분야", `${vl > 0 ? `회고 영상 ${vl}번 남음` : "이번 달 회고 영상 다 봄"}${met ? " · 밋업 다녀옴" : ""}` /* 12-21 재미 손질: 단추 이름을 바이브 말로 */, top.map(row).join("") + (rest.length ? more(`다른 분야 ${rest.length}개`, rest.map(row).join(""), "a6vb-box") : "") + dex);
}
// 12-15 묶음 4: 조합 도감(찾은 것 · 힌트만 받은 것 · 나머지는 수만). 지금 아는 것만 보여 준다
function cbDexBox(c) {
  const { S, esc } = c, X = VB.VR, L = VB.cbDex(S); if (!L.length) return "";
  const W = (k) => VB.WHO[k]?.n || "", got = L.filter((x) => x.here || x.past), hin = L.filter((x) => !x.here && !x.past && x.h), left = L.length - got.length - hin.length;
  const line = (x) => `<div class="a6vb-slot"><b class="ok">★</b><span class="grow"><b>${esc(x.c.n)}</b> <span class="tiny muted">${esc(X.fieldN(x.c.f))} × ${esc(X.stackN(x.c.sk))} × ${esc(W(x.c.w))}${x.past && !x.here ? " · 지난 인생" : ""}</span></span></div>`;
  const hint = (x) => `<div class="a6vb-slot"><b>·</b><span class="grow">${esc(x.c.n)} <span class="tiny muted">${esc(X.fieldN(x.c.f))} × ${x.h.includes("s") ? esc(X.stackN(x.c.sk)) : "???"} × ${x.h.includes("w") ? esc(W(x.c.w)) : "???"}</span></span></div>`;
  return more(`조합 도감 ${got.length}/${L.length}`, `${got.map(line).join("")}${hin.map(hint).join("")}<div class="tiny muted" style="margin-top:4px">${left ? `아직 모르는 조합 ${left}개. ` : ""}분야 × 스택 × 고객이 셋 다 맞으면 앱 기획 점수 +${X.VB_CB.app[2]}, 둘이면 +${X.VB_CB.app[1]}. 외주는 유지보수 계약이 더 잘 붙어요.</div>`, "a6vb-box");
}
export function bind(c) {
  const S = c.S; if (typeof document === "undefined") return;
  { const on = (sel, f) => document.querySelectorAll(`#app ${sel}`).forEach((el) => { el.onclick = (e) => { e.stopPropagation(); f(el); }; }), done = (r) => { if (r?.msg) c.toast([], r.msg); if (r?.ok) c.save(); c.render(); }; // 12-15 묶음 5: 트리·칭호 띠
    on("[data-vbtropen]", () => { trOpen = !trOpen; c.render(); }); on("[data-vbttl]", () => { ttlOpen = !ttlOpen; c.render(); });
    on("[data-vbtree]", (el) => done(VB.treeTake(S, el.dataset.vbtree))); on("[data-vbtrdir]", (el) => done(VB.treeDir(S, el.dataset.vbtrdir)));
    on("[data-vbnfgo]", () => done(VB.nfRename(S, document.querySelector("#app [data-vbnfname]")?.value))); // 묶음 6: 신분야 이름(2~16자)
    on("[data-vbttlpick]", (el) => { ttlOpen = false; done(VB.treeTitle(S, el.dataset.vbttlpick || null)); }); }
  document.querySelectorAll("#app [data-a6vbnew]").forEach((el) => el.addEventListener("pointerdown", () => { VBS.seen(S, el.dataset.a6vbnew); el.querySelectorAll(".a6vb-new").forEach((x) => x.remove()); c.save(); }, { once: true }));
  if (document.querySelector("#app [data-a6vbfxw]") && !fxT) { // 해금 효과: 장면 · 창이 다 닫힌 뒤 한 번
    const go = () => { fxT = 0; const els = document.querySelectorAll("#app [data-a6vbfxw]"); if (!els.length) return; if (document.getElementById("modal")?.innerHTML || S.pending || S.sceneQ?.length || document.querySelector(".cine")) { fxT = setTimeout(go, 400); return; } els.forEach((el) => { el.removeAttribute("data-a6vbfxw"); el.setAttribute("data-a6vbfx", "1"); }); try { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) c.FX?.play?.("win"); } catch (e) {} VBS.fxDone(S); c.save(); };
    fxT = setTimeout(go, 450);
  }
}
