// 11-30 바이브코딩 보드 단계화 화면(스위치 VB_STAGE_ON 일 때만 vibe_ui.js 가 부른다). 컨설팅 v4.51.0 의 board2 와 같은 꼴:
// 맨 위 "만드는 중"(주 행동) → 일 받기 → (열린 칸) → 맨 아래 "다음 단계까지"(막대 + 채울 것 + 🔒 다음에 열릴 칸 이름).
// 숫자는 엔진 그대로. 칸을 숨기기만 하고, 예전 저장에서 이미 쓰는 것(계약 · 앱 · 하청 · 범위 설정)은 단계와 상관없이 보인다.
import * as VB from "../engine/jobs/vibe.js";
import * as VBS from "../engine/jobs/vibe_stage.js";
import { boardCard as undBoardCard } from "../und_ui.js"; // 11-30 QA: 공통 '업의 이해도' 카드를 보드 맨 위가 아니라 2단계부터 일 받기 아래에

const UTAG = '<span class="tag gold" style="font-size:10.5px">업의 이해도 덕분</span>';
const CSS = `
.a6vb-new{font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;margin-left:6px;vertical-align:middle}
.a6vb-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6vb-lock{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6vb-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.a6vb-items b.ok{color:var(--green)}
.a6vb-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.a6vb-h > span{flex:1;min-width:0}
.a6vb-head .a6und-dom{display:none}
.a6vb-box > summary{font-size:12.5px;color:var(--muted);padding:6px 2px;cursor:pointer}
@keyframes a6vb-unlock{0%{opacity:0;transform:scale(.94)}45%{opacity:1;transform:scale(1.02);box-shadow:0 0 0 3px rgba(245,192,78,.55)}100%{opacity:1;transform:none;box-shadow:0 0 0 0 rgba(245,192,78,0)}}
[data-a6vbfx]{animation:a6vb-unlock .9s ease-out both}
@media (prefers-reduced-motion: reduce){[data-a6vbfx]{animation:none}}
`;
function css() { if (typeof document === "undefined" || document.getElementById("a6vb-css")) return; const st = document.createElement("style"); st.id = "a6vb-css"; st.textContent = CSS; document.head.appendChild(st); }
const more = (sum, body, cls = "") => (body ? `<details class="more ${cls}"><summary>${sum} ▾</summary><div class="more-b">${body}</div></details>` : "");

export function page(c) {
  css();
  const { S, esc, won, boardHead, actRow, meter } = c, V = S.vibe, UF = VB.undFx(S), G = VBS.stg(S), g = V.lv, X = VBS.next(S);
  const need = VB.fixNeed(S), sp = VB.speed(S), pi = S.pi || 1;
  const nw = (k) => (G.nw[k] ? '<span class="a6vb-new">새로</span>' : ""), at = (k) => (G.nw[k] ? ` data-a6vbnew="${k}"${G.fx ? ' data-a6vbfxw="1"' : ""}` : "");
  const card = (k, title, small, body) => `<div class="card"${k ? at(k) : ""}><div class="a6vb-h"><span><b>${title}</b>${k ? nw(k) : ""}</span>${small ? `<span class="tiny muted" style="flex:0 1 auto;text-align:right">${small}</span>` : ""}</div>${body}</div>`;
  // 보이는 칸(단계 또는 이미 쓰고 있는 것)
  const A = V.app, hasRet = V.rets.length > 0 || V.as > 0 || V.debt > 0 || need > 0 || V.agent;
  const showScope = g >= 2 || (V.scope || "std") !== "std";
  const showRet = g >= 2 || hasRet, showApp = !!A || V.projects.some((p) => p.own === "app") || g >= 3, showAgent = g >= 4 || V.agent;
  const risk = (p) => (UF.pro && !p.own ? `<div class="tiny muted" style="margin-top:4px" data-vbund="risk">${UTAG} 범위가 늘 위험 달마다 ${Math.round(VB.creepP(S, p) * 100)}%${p.redo ? "" : ` · 재작업 위험 ${Math.round(VB.redoP(S, p) * 100)}%`}</div>` : "");

  // 1) 만드는 중(주 행동) + 코디 도구 · 공부는 펼치기
  const proj = V.projects.map((p) => `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(p.nm)}</div>
      <div class="tiny">${p.own ? `<span class="tag gold">${p.own === "app" ? "내 앱" : "내 일"}</span>` : `<span class="tag">${esc(VB.CH[p.ch]?.n || "")}</span><span class="tag ${p.due < 0 ? "red" : p.due <= 1 ? "gold" : ""}">${p.due < 0 ? `마감 ${-p.due}달 지남` : `마감 ${p.due}달`}</span>`}${p.dom ? `<span class="tag gold">${esc(VB.DOMS[p.dom]?.n || "")}</span>` : ""}${p.lock ? '<span class="tag red">검수 답 대기(다음 달 재작업)</span>' : p.redo ? '<span class="tag red">재작업 · 잔금 70%</span>' : ""}${p.spec ? '<span class="tag green">정의서 있음</span>' : ""}${p.vague ? '<span class="tag red">요구사항 모호</span>' : ""}${p.creep ? `<span class="tag">수정 요청 ${p.creep}번</span>` : ""}</div></div>
      <div style="text-align:right">${p.price ? `<div class="gold" style="font-weight:900">${won(p.price)}</div><div class="tiny muted">잔금 ${won(p.price - (p.dep || 0))}</div>` : '<div class="tiny muted">무보수</div>'}</div></div>
      ${meter(p.done, p.need, "var(--blue)")}
      <div class="row" style="margin-top:6px"><span class="small grow">진도 <b>${Math.min(p.done, p.need)}/${p.need}</b></span>${p.lock ? "" : `<button class="btn sm gold" data-act="vb_build" data-arg="${p.id}">코디로 만들기 ⚡1</button>`}</div></div></div>`).join("");
  const toolBtns = VB.TOOL.map((t, i) => `<button class="btn sm ${V.tool === i ? "gold" : ""}" data-vbtool="${i}">${esc(t.n)}<br><span class="tiny">월 ${won(Math.round(t.c * (V.tp || 1) * pi))} · 속도 ×${t.sp}</span></button>`).join("");
  const tool = more(`코디 도구 · ${esc(VB.TOOL[V.tool]?.n || "")} · 바꾸기`, `<div class="row wrap" style="gap:6px">${toolBtns}</div><div class="tiny muted" style="margin-top:4px">구독료는 수시로 바뀌어요${V.tp && V.tp !== 1 ? ` (지금 기본가의 ×${V.tp.toFixed(2)})` : ""}.${V.tqT > 0 ? ` 도구 상태 ×${V.tq} (${V.tqT}개월)` : ""} 무료는 느리고, 프로는 빠르지만 비싸요.</div>`, "a6vb-box");
  const study = more(`기술 이해 ${Math.round(V.tech)} · 공부하기`, `<div class="acts" style="padding:0">${actRow("vb_study")}</div>`, "a6vb-box");
  const nPaid = V.projects.filter((p) => !p.own).length;
  const build = card("build", "만드는 중", `외주 ${nPaid}/${VB.maxProj(S)}건`,
    `${proj || `<div class="a6vb-one">만들 게 없어요. 아래에서 의뢰를 맡으면 여기서 만들어요.</div>`}${proj ? `<div class="a6vb-one">만들기 한 번에 약 ${sp.toFixed(1)}칸. 마감이 가까운 것부터요.</div>` : ""}${tool}${study}`);

  // 2) 일 받기: 의뢰함 + 영업(열린 채널만) + 계약서 범위(2단계부터, 펼치기)
  const offers = V.offers.map((o) => { const ch = VB.CH[o.ch]; return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(o.nm)}</div>
      <div class="tiny"><span class="tag">${esc(ch.n)}</span>${o.dom ? `<span class="tag gold">내 도메인 · ${esc(VB.DOMS[o.dom]?.n || "")}</span>` : `<span class="tag">${esc(VB.INDS[o.ind]?.n || "")}</span>${VB.domOn(S) ? '<span class="tag">도메인 밖</span>' : ""}`}${ch.fee ? `<span class="tag red">수수료 ${Math.round(ch.fee * 100)}%</span>` : ""}${o.exp <= 1 ? '<span class="tag red">답장 이번 달까지</span>' : ""}</div></div>
      <div style="text-align:right"><div class="gold" style="font-weight:900">${o.price ? won(o.price) : "무료"}</div><div class="tiny muted">작업 ${o.need}칸 · 마감 ${o.due}달</div></div></div>
      <div class="row" style="margin-top:6px"><span class="tiny muted grow">${o.price ? `착수금 ${won(Math.round(o.price * 0.3))} 바로` : "후기용 파일럿"}</span><button class="btn sm" data-vbdrop="${o.id}">거절</button><button class="btn sm gold" data-vbtake="${o.id}">맡기</button></div>${risk(o)}</div></div>`; }).join("");
  const open = ([k, ch]) => !(V.lv < ch.lv || (k === "pkg" && !V.niche));
  const sell = Object.entries(VB.CH).filter(open).map(([k, ch]) => `<button class="btn sm" data-act="vb_sell" data-arg="${k}">${esc(ch.n)} ⚡1</button>`).join("");
  const sc = VB.scopeOf(S);
  const scope = showScope ? `<details class="more a6vb-box"${at("scope")}><summary>계약서 범위 · ${esc(sc.n)}${nw("scope")} ▾</summary><div class="more-b"><div class="row wrap" style="gap:6px">${Object.entries(VB.VB_F30.scope).map(([k, o]) => `<button class="btn sm ${(V.scope || "std") === k ? "gold" : ""}" data-vbscope="${k}">${esc(o.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">${esc(sc.tip)} (답장 ×${sc.win} · 수정 요청 ×${sc.creep})</div>${UF.pro ? `<div class="tiny muted" style="margin-top:6px" data-vbund="scope">${UTAG} 견적이 정확해져 수정 요청 ×${VB.VB_UND.creep} · 재작업 ×${VB.VB_UND.redo}. 의뢰마다 위험이 보여요.</div>` : ""}</div></details>` : "";
  const take = card("sell", "일 받기", `의뢰 ${V.offers.length}건`,
    `${offers || `<div class="a6vb-one">들어온 의뢰가 없어요. 영업으로 받아 와요.</div>`}
    <div class="row wrap" style="margin-top:8px;gap:6px">${sell}</div>
    ${more("채널과 시기", `<div class="tiny muted">1~3월(개업·신학기)과 연말에 의뢰가 많고, 7~8월은 조용해요.</div>` + Object.entries(VB.CH).filter(open).map(([, ch]) => `<div class="tiny muted">${esc(ch.n)}: ${esc(ch.tip)}</div>`).join(""), "a6vb-box")}${scope}`);

  // 3) 유지보수(2단계부터, 또는 이미 계약 · AS · 부채가 있으면)
  const domCnt = V.rets.filter((t) => VB.retIsDom(S, t)).length, outCnt = V.rets.length - domCnt;
  const rets = !showRet ? "" : card("ret", "유지보수", `계약 ${V.rets.length}/${VB.maxRets(S)}건 · 이번 달 <b class="${V.agent || V.fx >= need ? "good" : "bad"}">${V.agent ? "하청" : `${V.fx}/${need}칸`}</b>`,
    `<div class="row wrap tiny" style="margin-top:4px;gap:4px">${V.rets.map((t) => `<span class="tag ${VB.domOn(S) && !VB.retIsDom(S, t) ? "red" : "green"}">${esc(t.nm)} 월 ${won(t.fee)}${VB.retIsDom(S, t) && VB.retFee(S, t) > t.fee ? ` → 재계약 때 ${won(VB.retFee(S, t))}` : ""}</span>`).join("")}${V.as > 0 ? `<span class="tag gold">무상 AS ${Math.ceil(V.as)}건</span>` : ""}${V.debt > 0 ? `<span class="tag red">기술 부채 ${V.debt}달</span>` : ""}</div>
    <div class="a6vb-one">${V.rets.length ? "건당 0.5칸, 내 앱 1칸 이상. 밀리면 계약이 끊기고 앱 사용자가 떠나요." : "아직 계약이 없어요. 납품하면 가끔 매달 맡기고 싶다는 곳이 생겨요."}</div>
    ${V.debt > 0 ? '<div class="tiny bad" style="margin-top:4px">예전 버전에 묶어 둔 코드: 유지보수 +1칸, 장애·해지 위험 ↑. 공부 한 번에 3달씩 줄어요.</div>' : ""}
    ${VB.domOn(S) ? more(`도메인 계약 ${domCnt}건 · 밖 ${outCnt}건${outCnt ? ` (해지 위험 +${Math.round(VB.retOutQuit(S) * 100)}%p)` : ""}`, `<div class="tiny muted">새 계약은 내 도메인 건 납품에서 나오고, 월 유지보수비는 ${VB.VB_CH.x.renew}달마다 재계약 때 이해도를 따라 올라요. 한 도메인에 ${VB.VB_CH.x.retPer[0]}건, 이해도 ${VB.VB_CH.x.hiU}부터 ${VB.VB_CH.x.retPer[1]}건(해지도 줄어요). 도메인 밖 계약은 해마다 해지 위험이 커져요.</div>`, "a6vb-box") : ""}
    ${V.agent || !(need > 0 || V.as > 0) ? "" : `<div class="acts" style="padding:0;margin-top:6px">${actRow("vb_fix")}</div>`}
    ${showAgent ? `<div class="acts" style="padding:0;margin-top:6px"${at("agent")}>${actRow("vb_agent", undefined, V.agent ? "하청 계약 해지" : "하청 개발자 계약(반복 수입 30% + 월 50만, 투잡 칸 +1)")}${nw("agent")}</div>` : ""}`);

  // 4) 내 앱(3단계부터, 또는 이미 있으면)
  const app = !showApp ? "" : A?.live ? card("app", `내 앱 <span class="tag gold">${esc(VB.INDS[A.ind]?.n || "")}</span>${A.focus ? '<span class="tag green">업종 특화</span>' : ""}${A.web ? '<span class="tag">웹 서비스</span>' : ""}${A.noPay ? '<span class="tag red">바깥 결제</span>' : ""}${V.bigFree > 0 ? '<span class="tag red">대형 플랫폼 무료 기능</span>' : ""}`, "",
    `<div class="kv"><div><div class="k">유료 사용자</div><div class="v">${A.users}명</div></div><div><div class="k">월 구독 매출</div><div class="v good">${won(VB.mrr(S))}</div></div><div><div class="k">해지율</div><div class="v ${(A.churn || 0) > 0.06 ? "bad" : ""}">${((A.churn || 0.06) * 100).toFixed(1)}%</div></div><div><div class="k">서버·DB</div><div class="v">${won(VB.appServer(S))}</div></div></div>
    ${meter(A.users, Math.max(1, VB.appCap(S)), "var(--green)")}<div class="a6vb-one">지금 닿을 수 있는 사용자 약 ${VB.appCap(S)}명</div>
    ${!VB.domOn(S) ? "" : VB.appIsDom(S) ? `<div class="tiny" style="margin-top:4px">앱: <b>${esc(VB.DOMS[A.dom]?.n || "")} 특화</b> · 이해도 ${Math.round(VB.domU(S, A.dom))} → 한도 ×${VB.appDomMul(S).toFixed(2)} · 구독료 상한 ${VB.appPriceMax(S)}만</div>`
      : `<div class="row" style="margin-top:4px"><span class="tiny grow">앱: <b class="bad">범용</b>(한도 −${Math.round((1 - VB.VB_CH.x.appOutCap) * 100)}% · 해지 +${Math.round(VB.VB_CH.x.appOutChurn * 100)}%p)${A.sp ? ` · 특화 ${A.sp}/${VB.VB_CH.x.spN}` : ""}</span>${VB.canSpecApp(S) ? '<button class="btn sm gold" data-act="vb_build" data-arg="appdom">도메인 특화 ⚡1</button>' : ""}</div>${more("특화하면", `<div class="tiny muted">${V.dom?.picks?.length ? `특화는 ${VB.VB_CH.x.spN}번 걸리고, 그동안 안 맞는 사용자가 조금 떠나요. 끝나면 한도가 이해도를 따라 올라요(이해도 0 = ×${VB.VB_CH.x.appLo}, 100 = ×${VB.VB_CH.x.appHi}, 구독료 상한도 ${VB.VB_CH.x.priceMax + VB.VB_CH.x.priceUp}만까지)` : "도메인을 먼저 고르면 특화할 수 있어요"}</div>`, "a6vb-box")}`}
    <div class="row wrap small" style="margin-top:6px"><span class="grow">한 달 구독료</span><div class="stepper"><button data-vbprice="-0.5">−</button><b>${A.price}만</b><button data-vbprice="0.5">+</button></div></div>
    <div class="row" style="margin-top:6px"><button class="btn sm danger" data-vbclose="1">문 닫기</button><span class="grow"></span><button class="btn sm gold" data-act="vb_build" data-arg="app">기능 업데이트 ⚡1</button></div>`)
    : A && !A.live ? card("app", `내 앱 <span class="tag red">재심사 대기</span>`, "", `<div class="a6vb-one">앱 장터 재심사 ${A.hold >= 99 ? "결정 대기" : `${A.hold}달 남음`} · 베타 신청 ${A.users}명이 기다려요.</div><div class="row" style="margin-top:6px"><span class="grow"></span><button class="btn sm danger" data-vbclose="1">문 닫기</button></div>`)
    : V.projects.some((p) => p.own === "app") ? "" : card("app", "내 앱(구독)", "", `<div class="a6vb-one">사장님들이 매달 1~3만 원 내고 쓰는 작은 앱. 50명 × 2만 원이면 월 100만.</div>${more("대신", '<div class="tiny muted">새벽 장애와 해지율이 따라와요. 만들기 6번이면 완성이고, 앱 장터 심사에서 떨어질 수도 있어요.</div>', "a6vb-box")}<div class="row" style="margin-top:6px"><span class="grow"></span><button class="btn sm gold" data-vbapp="1">내 앱 만들기 시작</button></div>`);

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
    ${N ? `${meter(X.pct, 100, "var(--gold)")}<div class="a6vb-items">${N.items.map((x) => `<span>${esc(x.n)}${x.n === "한 업종 사례" && N.ind ? `(${esc(VB.INDS[N.ind]?.n || "")})` : ""} <b class="${x.ok ? "ok" : ""}">${x.now.toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}${x.unit}</b></span>`).join("")}</div><div>${N.locks.map((n) => `<span class="a6vb-lock">🔒 ${esc(n)}</span>`).join("")}</div>`
      : `<div class="a6vb-one">열 수 있는 칸은 다 열었어요. 매각할지, 키울지, 퇴사할지는 내가 정해요.</div>`}
    ${more(`지난달 순이익 ${L ? won(L.profit) : "-"} · 평판 ${Math.round(V.rep)} · 후기 ${V.refs}건`, `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${L ? won(L.profit) : "-"}</div></div><div><div class="k">평판</div><div class="v gold">${Math.round(V.rep)}</div></div><div><div class="k">기술 이해</div><div class="v">${Math.round(V.tech)}</div></div><div><div class="k">후기</div><div class="v">${V.refs}건</div></div></div><div class="tiny muted" style="margin-top:4px">"${esc(lvI.line)}"</div>`, "a6vb-box")}</div>`;

  // 11-30 QA: 세차 · 과외처럼 1단계에서는 공통 이해도 카드를 숨기고(맨 위는 늘 "만드는 중"), 2단계부터 일 받기 아래에 둔다
  const undC = g >= 2 ? undBoardCard(S, "vibe") : "";
  return `<div class="a6vb-head"${undC ? "" : " data-a6und-off"}>${boardHead("vibe", false, undefined, true)}</div>${build}${take}${undC ? `<div class="a6vb-head">${undC}</div>` : ""}${domCard}${rets}${app}${nextC}`;
}

let fxT = 0;
export function bind(c) {
  const S = c.S; if (typeof document === "undefined") return;
  document.querySelectorAll("#app [data-a6vbnew]").forEach((el) => el.addEventListener("pointerdown", () => { VBS.seen(S, el.dataset.a6vbnew); el.querySelectorAll(".a6vb-new").forEach((x) => x.remove()); c.save(); }, { once: true }));
  if (document.querySelector("#app [data-a6vbfxw]") && !fxT) { // 해금 효과: 장면 · 창이 다 닫힌 뒤 한 번
    const go = () => { fxT = 0; const els = document.querySelectorAll("#app [data-a6vbfxw]"); if (!els.length) return; if (document.getElementById("modal")?.innerHTML || S.pending || S.sceneQ?.length || document.querySelector(".cine")) { fxT = setTimeout(go, 400); return; } els.forEach((el) => { el.removeAttribute("data-a6vbfxw"); el.setAttribute("data-a6vbfx", "1"); }); try { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) c.FX?.play?.("win"); } catch (e) {} VBS.fxDone(S); c.save(); };
    fxT = setTimeout(go, 450);
  }
}
