// 바이브코딩 보드: 의뢰함 → 만드는 중 → 유지보수 → 내 앱. 도구 구독 고르기, 다음 단계 조건.
import * as VB from "../engine/jobs/vibe.js";
import * as VBSU from "./vibe_stage_ui.js"; // 11-30 보드 단계화 화면(스위치 VB_STAGE_ON 일 때만)
import * as VBS from "../engine/jobs/vibe_stage.js";
import { CG } from "../gen/cg.js"; // 12-01 앱 공방: 대박 화보(vb_hit)는 새 그림 없이 '내 앱 출시' 그림을 같이 쓴다
const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표

const ICH = { friend: "users", market: "coin", post: "pen", pkg: "brief" };
if (CG && !CG.vb_hit && CG.vb_app) CG.vb_hit = CG.vb_app.slice(); // 그림 파일 목록(gen/cg.js)은 도구가 만드는 것이라 고치지 않고, 화면이 뜰 때 이름만 하나 더 건다
const liveN = (S) => VBSU.appsOf(S).filter((a) => a.st === "live"), mainA = (S) => VBSU.mainAppOf(S);

export default {
  key: "vibe", ic: "wrench", bg: "cowork", fullBg: "home",
  icons: { vb_build: "spark", vb_fix: "wrench", vb_sell: "mega", vb_study: "book", vb_meet: "users", vb_agent: "users" },
  tile: (S) => { const V = S.vibe, L = liveN(S); return L.length ? `앱 ${L.length}개 · ${L.reduce((a, x) => a + (x.users || 0), 0).toLocaleString("ko-KR")}명 · 유지보수 ${V.rets.length}` : `Lv${V.lv} · 진행 ${V.projects.length}건`; },
  side: (S) => `바이브코딩 Lv${S.vibe.lv}`,
  quick: (S) => { const V = S.vibe; if (VB.fixNeed(S) > V.fx && VB.fixNeed(S) - V.fx >= 1) return "vb_fix"; return V.projects.length || mainA(S) ? "vb_build" : "vb_sell"; },
  defaultArg(S, id) {
    const V = S.vibe;
    if (id === "vb_build") { const p = V.projects.slice().sort((a, b) => (a.own ? 1 : 0) - (b.own ? 1 : 0) || (a.due ?? 99) - (b.due ?? 99))[0]; const own = V.projects.find((x) => x.own && x.own !== "app"); const M = mainA(S); return (own || p)?.id || (M ? (M._old ? "app" : `upd:${M.id}`) : undefined); } // 12-01 앱 공방: 기능 업데이트는 "upd:<앱 id>"
    if (id === "vb_sell") return V.lv >= 4 && V.niche ? "pkg" : V.lv >= 3 ? "post" : V.lv >= 2 ? "market" : "friend";
    return undefined;
  },
  cine: {
    vb_auto: ["desk", "바이브코딩"], vb_lv2: ["cafe", "첫 외주"], vb_lv3: ["cowork", "리테이너"], vb_app: ["home", "내 앱 출시"], vb_store: ["desk", "앱 심사 거절"],
    vb_hit: ["home", "개발 터졌다"], vb_lv4: ["cowork", "업종 전문가"], vb_lv5: ["cowork", "솔로프리너"], vb_end_dev: ["home", "퇴근 후 1인 개발사"],
    vb_end_solo: ["cowork", "솔로프리너 독립"], vb_end_exit: ["rooftop", "엑싯의 맛"], vb_close: ["home", "문 닫기"],
  },
  // #auto18-vibe: 중반 상태로 시작해 보드를 다 보이게
  auto(c) { const V = c.S.vibe;
    if (/-vbapps/.test(location.hash)) setTimeout(() => vbAppsTest(c), 0);
    { const m = /-vbsc_(launch-(?:hit|buzz|meh|flop)|flop|server|clone|aiprice|pilot|wall|game|boom|cb|tree|cls1|cls2|late|nfsc|ago|flopq)(?=-|$)/.exec(location.hash); if (m) setTimeout(() => { const S = c.S; while (S.pending) c.E.choose(S, 0); const sc = VB.appTestScene(S, c.E.R(S), m[1]); c.render(); if (sc) { c.E.openScene(S, sc); c.afterRes({}); } }, 300); } // 12-01 앱 공방 장면 시험(#auto3-vibe-vbs4-vbsc_launch-hit · flop · server · clone · aiprice) // 12-01 앱 공방 시험: 앱 여러 장(#auto3-vibe-vbs5-vbapps). -vbplan 기획 창 · -vbhit 대박 화보 · -vbflop 쪽박만
    { const sg = location.hash.match(/-vbs([1-5])/); if (sg) { vbStageTest(c, +sg[1], /-vbunlock/.test(location.hash)); return; } } // 11-30 단계화 시험(#auto0-vibe-vbstg-vbs3, -vbunlock 을 붙이면 해금 장면부터). 스위치를 끄고 -vbs1 만 주면 예전 보드의 시작 화면
    Object.assign(V, { tool: 1, tech: 30, lv: 3, site: true, refs: 5, rep: 30, delivered: 4, projects: [], cases: { academy: 2, fit: 1, shop: 1, salon: 0 } }); V.rets.push({ id: "R90", nm: "학원 출결 앱", ind: "academy", fee: 35, t: 0 }); V.apps = [{ id: "A1", nm: "학원 출결 앱", who: "academy", prob: "att", pay: "sub", ai: false, st: "live", vd: "meh", users: 18, price: 2, buzz: 10, clW: 0, clN: 0, t0: 0, best: 18 }]; delete V.app; // 12-01 앱 공방: V.apps
    const m = location.hash.match(/f30([a-z]+)/); if (m) setTimeout(() => { const sc = VB.f30Scene(c.S, c.E.R(c.S), m[1]); if (sc) { c.E.openScene(c.S, sc); const pk = location.hash.match(/pick([0-9])/); if (pk) { c.E.choose(c.S, +pk[1]); c.save(); c.render(); } else c.afterRes({}); } }, 900); }, // 11-22 특이 요소 장면 시험(#auto3-vibe-f30scope|f30model|f30store)
  page(c) {
    if (c.D.VB_STAGE_ON) return VBSU.page(c); // 11-30 단계화(꺼져 있으면 아래 예전 보드 그대로)
    const { S, esc, won, boardHead, actRow, meter } = c, V = S.vibe, L = V.last, lv = VB.LV[V.lv], UF = VB.undFx(S); // UF: 11-28 업의 이해도 효과(스위치가 꺼져 있으면 on · pro · top 모두 false 라 예전 그대로)
    const [goal, prog] = VB.nextGoal(S), need = VB.fixNeed(S), sp = VB.speed(S);
    const toolBtns = VB.TOOL.map((t, i) => `<button class="btn sm ${V.tool === i ? "gold" : ""}" data-vbtool="${i}">${esc(t.n)}<br><span class="tiny">월 ${won(Math.round(t.c * (V.tp || 1) * (S.pi || 1)))} · 속도 ×${t.sp}</span></button>`).join("");
    const head = `${boardHead("vibe")}<div class="card"><h3>바이브코딩 <small>Lv${V.lv} ${esc(lv.n)}</small></h3>
      <div class="tiny muted">"${esc(lv.line)}"</div>
      <div class="kv" style="margin-top:6px"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${L ? won(L.profit) : "-"}</div></div>
        <div><div class="k">평판</div><div class="v gold">${Math.round(V.rep)}</div></div>
        <div><div class="k">기술 이해</div><div class="v">${Math.round(V.tech)}</div></div>
        <div><div class="k">후기</div><div class="v">${V.refs}건</div></div></div>
      <div class="small" style="margin-top:6px">다음 단계: ${esc(goal)}</div>${meter(prog * 100, 100, "var(--gold)")}
      <div class="tiny muted" style="margin-top:4px">풀린 것: ${esc(lv.unlock)}</div></div>
    <div class="card"><details><summary style="cursor:pointer"><span class="row" style="display:inline-flex;width:calc(100% - 16px);vertical-align:middle"><b class="grow">코디 도구 · ${esc(VB.TOOL[V.tool]?.n || "")}</b><span class="tiny muted">속도 ×${sp.toFixed(2)} · 바꾸기 ▾</span></span></summary>
      <div class="row wrap" style="margin-top:6px;gap:6px">${toolBtns}</div>
      <div class="tiny muted" style="margin-top:4px">구독료는 수시로 바뀌어요${V.tp && V.tp !== 1 ? ` (지금 기본가의 ×${V.tp.toFixed(2)})` : ""}.${V.tqT > 0 ? ` 도구 상태 ×${V.tq} (${V.tqT}개월)` : ""} 무료는 느리고, 프로는 빠르지만 비싸요.</div></details></div>
    <div class="card">${VBSU.aiCostLine(c)}</div>
    <div class="card"><div class="row"><b class="grow">계약서 범위</b><span class="tiny muted">답장 ×${VB.scopeOf(S).win} · 수정 요청 ×${VB.scopeOf(S).creep}</span></div>
      <div class="row wrap" style="margin-top:6px;gap:6px">${Object.entries(VB.VB_F30.scope).map(([k, o]) => `<button class="btn sm ${(V.scope || "std") === k ? "gold" : ""}" data-vbscope="${k}">${esc(o.n)}</button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">${esc(VB.scopeOf(S).tip)}</div>
      ${UF.pro ? `<div class="tiny muted" style="margin-top:6px" data-vbund="scope">${UTAG} 견적이 정확해져 수정 요청 ×${VB.VB_UND.creep} · 재작업 ×${VB.VB_UND.redo}. 의뢰마다 위험이 보여요.</div>` : UF.on ? `<div class="tiny muted" style="margin-top:4px;opacity:.7">업의 이해도 전문(600점)부터 의뢰마다 범위가 늘 위험이 보이고 수정 요청 · 재작업이 조금 줄어요. 지금 ${Math.round(UF.v).toLocaleString()}점</div>` : ""}</div>`;
    const risk = (p) => (UF.pro && !p.own ? `<div class="tiny muted" style="margin-top:4px" data-vbund="risk">${UTAG} 범위가 늘 위험 달마다 ${Math.round(VB.creepP(S, p) * 100)}%${p.redo ? "" : ` · 재작업 위험 ${Math.round(VB.redoP(S, p) * 100)}%`}</div>` : "");
    // 의뢰함
    const offers = V.offers.map((o) => { const ch = VB.CH[o.ch]; return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(o.nm)}</div>
      <div class="tiny"><span class="tag">${esc(ch.n)}</span>${o.dom ? `<span class="tag gold">내 도메인 · ${esc(VB.DOMS[o.dom]?.n || "")}</span>` : `<span class="tag">${esc(VB.INDS[o.ind]?.n || "")}</span>${VB.domOn(S) ? '<span class="tag">도메인 밖</span>' : ""}`}${ch.fee ? `<span class="tag red">수수료 ${Math.round(ch.fee * 100)}%</span>` : ""}${o.bid ? `<span class="tag red">경쟁 견적 ${o.bid}곳 · 따낼 확률 ${Math.round(VB.winP(S, o) * 100)}%</span>` : ""}${o.exp <= 1 ? '<span class="tag red">답장 이번 달까지</span>' : ""}</div></div>
      <div style="text-align:right"><div class="gold" style="font-weight:900">${o.price ? won(o.price) : "무료"}</div><div class="tiny muted">작업 ${o.need}칸 · 마감 ${o.due}달</div></div></div>
      <div class="row" style="margin-top:6px"><span class="tiny muted grow">${o.price ? `착수금 30% ${won(Math.round(o.price * 0.3))} 바로` : "후기·포트폴리오용 파일럿"}</span><button class="btn sm" data-vbdrop="${o.id}">거절</button><button class="btn sm gold" data-vbtake="${o.id}">${o.bid ? "견적 넣기" : "맡기"}</button></div>${risk(o)}</div></div>`; }).join("");
    // 만드는 중
    const proj = V.projects.map((p) => `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(p.nm)}</div>
      <div class="tiny">${p.own ? `<span class="tag gold">${p.own === "app" ? "내 앱" : "내 일"}</span>` : `<span class="tag">${esc(VB.CH[p.ch]?.n || "")}</span><span class="tag ${p.due < 0 ? "red" : p.due <= 1 ? "gold" : ""}">${p.due < 0 ? `마감 ${-p.due}달 지남` : `마감 ${p.due}달`}</span>`}${p.dom ? `<span class="tag gold">${esc(VB.DOMS[p.dom]?.n || "")}</span>` : ""}${p.lock ? '<span class="tag red">검수 답 대기(다음 달 재작업)</span>' : p.redo ? '<span class="tag red">재작업 · 잔금 70%</span>' : ""}${p.spec ? '<span class="tag green">정의서 있음</span>' : ""}${p.vague ? '<span class="tag red">요구사항 모호</span>' : ""}${p.creep ? `<span class="tag">수정 요청 ${p.creep}번</span>` : ""}</div></div>
      <div style="text-align:right">${p.price ? `<div class="gold" style="font-weight:900">${won(p.price)}</div><div class="tiny muted">잔금 ${won(p.price - (p.dep || 0))}</div>` : '<div class="tiny muted">무보수</div>'}</div></div>
      ${meter(p.done, p.need, "var(--blue)")}
      <div class="row" style="margin-top:6px"><span class="small grow">진도 <b>${Math.min(p.done, p.need)}/${p.need}</b> <span class="tiny muted">(한 번에 약 ${sp.toFixed(1)}칸)</span></span>${p.lock ? "" : `<button class="btn sm gold" data-act="vb_build" data-arg="${p.id}">코디로 만들기 ⚡1</button>`}</div></div></div>`).join("");
    // 유지보수
    const rets = `<div class="card"><div class="row"><b class="grow">유지보수·버그</b><span class="small">이번 달 <b class="${V.agent || V.fx >= need ? "good" : "bad"}">${V.agent ? "하청" : `${V.fx}/${need}`}</b></span></div>
      <div class="row wrap tiny" style="margin-top:4px;gap:4px">${V.rets.map((t) => `<span class="tag ${VB.domOn(S) && !VB.retIsDom(S, t) ? "red" : "green"}">${esc(t.nm)} 월 ${won(Math.round(t.fee * VB.mHeat(S)))}${VB.retIsDom(S, t) && VB.retFee(S, t) > t.fee ? ` → 재계약 때 ${won(Math.round(VB.retFee(S, t) * VB.mHeat(S)))}` : ""}</span>`).join("") || '<span class="muted">유지보수 계약 없음. Lv2부터 납품하면 가끔 계약을 원해요</span>'}${V.as > 0 ? `<span class="tag gold">무상 AS ${Math.ceil(V.as)}건</span>` : ""}${V.debt > 0 ? `<span class="tag red">기술 부채 ${V.debt}달</span>` : ""}</div>
      ${VB.domOn(S) ? `<div class="tiny" style="margin-top:4px">도메인 계약 <b>${V.rets.filter((t) => VB.retIsDom(S, t)).length}</b>건 / 도메인 밖 <b class="${V.rets.some((t) => !VB.retIsDom(S, t)) ? "bad" : ""}">${V.rets.filter((t) => !VB.retIsDom(S, t)).length}</b>건${V.rets.some((t) => !VB.retIsDom(S, t)) ? `(해지 위험 ↑ 달마다 +${Math.round(VB.retOutQuit(S) * 100)}%p)` : ""} <span class="muted">· 새 계약은 내 도메인 건 납품에서 나오고, 월 유지보수비는 ${VB.VB_CH.x.renew}달마다 재계약 때 이해도를 따라 올라요. 한 도메인에 ${VB.VB_CH.x.retPer[0]}건, 이해도 ${VB.VB_CH.x.hiU}부터 ${VB.VB_CH.x.retPer[1]}건(해지도 줄어요)</span></div>` : ""}
      ${V.debt > 0 ? '<div class="tiny bad" style="margin-top:4px">예전 버전에 묶어 둔 코드: 유지보수 +1칸, 장애·해지 위험 ↑. DB·API·보안 공부 한 번에 3달씩 줄어요.</div>' : ""}
      <details style="margin-top:4px"><summary class="tiny muted" style="cursor:pointer">계약 ${V.rets.length}/${VB.maxRets(S)}건 · 자세히 ▾</summary><div class="tiny muted">건당 0.5칸, 내 앱 1칸 이상. 밀리면 계약이 끊기고 앱 사용자가 떠나요.</div></details>
      ${V.agent ? "" : `<div class="acts" style="padding:0;margin-top:6px">${actRow("vb_fix")}</div>`}</div>`;
    // 내 앱(12-01 앱 공방: 앱 카드 여러 장 + 새 앱 기획 + 앱 서랍. 단계 보드와 같은 칸을 쓴다)
    const app = V.lv < 2 && !VBSU.appsOf(S).length ? "" : `${VBSU.appsCard(c)}${VBSU.drawerCard(c)}`;
    // 도메인(11-26): 예고 전에는 안 보인다. 6년 차 뒤 고르기·이해도 막대·오르는 길·지금 단가
    const dm = V.dom || { pre: 0, on: 0, picks: [], u: {} }, DC = VB.VB_CH.dom;
    const domCard = !dm.pre ? "" : !dm.on ? `<div class="card"><div class="row"><b class="grow">도메인</b><span class="tag">예고</span></div>
      <div class="tiny muted" style="margin-top:4px">발주처가 "업계를 아는 사람"을 찾기 시작했어요. 아직 수치는 그대로예요. 6년 차쯤 내 분야를 정해야 할 때가 와요.</div></div>`
      : `<div class="card"><div class="row"><b class="grow">도메인 <small>${dm.picks.length}/${DC.max}</small></b><span class="tiny muted">손님 풀 ${Math.round(VB.domReach(S) * 100)}%</span></div>
      <div class="tiny muted" style="margin-top:4px">분야 밖 문의는 크게 줄었어요. 고른 분야의 일은 이해도가 찰수록 제값을 받아요(이해도 100 = 단가 100%). 유지보수와 앱도 이해도를 따라가요.</div>
      ${UF.top ? `<div class="tiny muted" style="margin-top:4px" data-vbund="out">${UTAG} 도메인 밖 문의가 덜 줄어요(−${Math.round(DC.outCut * 100)}% → −${Math.round(VB.domOutCut(S) * 100)}%)</div>` : UF.on ? `<div class="tiny muted" style="margin-top:4px;opacity:.7">업의 이해도 장인(1,000점)부터 도메인 밖 문의가 덜 줄어요. 지금 ${Math.round(UF.v).toLocaleString()}점</div>` : ""}
      ${dm.picks.map((k) => { const u = dm.u[k] || 0, src = VB.domSources(S, k), g = VB.domGain(S, k); return `<div class="room"><div class="body"><div class="row"><div class="grow"><div class="nm">${esc(VB.DOMS[k].n)}</div><div class="tiny">이해도 <b>${Math.round(u)}</b>/100 · 지금 단가 <b class="${u >= 100 ? "good" : "gold"}">${Math.round(VB.domPriceMul(S, k) * 100)}%</b> · 달마다 +${g.toFixed(1)}</div></div><button class="btn sm" data-vbdomswap="${k}">바꾸기</button></div>
        ${meter(u, 100, "var(--gold)")}
        <div class="tiny" style="margin-top:4px">${src.map((x) => `<div class="${x.on ? "" : "muted"}">${x.on ? "✓" : "·"} ${esc(x.n)} <span class="muted">달마다 +${x.v}</span></div>`).join("")}<div>· 업계 모임 <span class="muted">한 번에 +${DC.meet[0]}~${DC.meet[1]}(${DC.meetGap}달에 한 번)</span></div><div>· 이 분야 일 납품 <span class="muted">건마다 +${DC.deliver}</span></div></div>
        <div class="row" style="margin-top:6px"><span class="grow"></span><button class="btn sm gold" data-act="vb_meet" data-arg="${k}">업계 모임 ⚡1</button></div></div></div>`; }).join("")}
      ${dm.picks.length < DC.max ? `<div class="small" style="margin-top:6px">${dm.picks.length ? "한 분야 더 고를 수 있어요(이해도는 따로 쌓여요)" : "내 분야를 고르세요. 고르기 전까지는 문의가 ${Math.round(VB.domReach(S) * 100)}%만 들어와요"}</div>
        <div class="row wrap" style="margin-top:6px;gap:6px">${VB.domSuggest(S).map((k) => `<button class="btn sm" data-vbdompick="${k}">${esc(VB.DOMS[k].n)}${VB.domGain(S, k) > 0 ? `<br><span class="tiny">달마다 +${VB.domGain(S, k).toFixed(1)}</span>` : ""}</button>`).join("")}</div>
        <div class="tiny muted" style="margin-top:4px">한 번 고르면 바꿀 때 쌓은 이해도가 사라져요. 내 회사·주변 사람·다른 투잡과 맞는 분야가 빨리 차요.</div>` : ""}</div>`;
    // 영업
    const isLock = ([k, ch]) => V.lv < ch.lv || (k === "pkg" && !V.niche);
    const nextLock = Object.entries(VB.CH).filter(isLock).sort((a, b) => a[1].lv - b[1].lv)[0]?.[0];
    const sell = Object.entries(VB.CH).filter((e) => !isLock(e) || e[0] === nextLock).map(([k, ch]) => { const lock = isLock([k, ch]); return `<button class="btn sm" data-act="vb_sell" data-arg="${k}" ${lock ? 'style="opacity:.45"' : ""}>${esc(ch.n)} ⚡1${lock ? `<br><span class="tiny">${V.lv < ch.lv ? `Lv${ch.lv}` : "전문 업종 먼저"}</span>` : ""}</button>`; }).join("");
    return `${head}
    <div class="sec">의뢰함 · ${V.offers.length}건</div>${offers || '<div class="card tiny muted">들어온 의뢰가 없어요. 아래 영업으로 받아 오세요.</div>'}
    <div class="card"><b>영업·견적 보내기</b><div class="row wrap" style="margin-top:6px;gap:6px">${sell}</div><div class="tiny muted" style="margin-top:4px">1~3월(개업·신학기)과 연말에 의뢰가 많고, 7~8월은 조용해요. 재능마켓은 수수료 20%에 해외 반값 견적과 싸워요.</div></div>
    ${domCard}
    ${proj ? `<div class="sec">만드는 중 · ${V.projects.filter((p) => !p.own).length}/${VB.maxProj(S)}건</div>${proj}` : ""}
    ${rets}${app}
    <div class="acts" style="padding:0">${actRow("vb_study")}${V.lv >= 4 || V.agent ? actRow("vb_agent", undefined, V.agent ? "하청 계약 해지" : "하청 개발자 계약(반복 수입 30% + 월 50만, 투잡 칸 +1)") : ""}</div>`;
  },
  bind(c) {
    if (c.D.VB_STAGE_ON) VBSU.bind(c);
    const done = (r) => { if (r?.msg) c.toast([], r.msg); c.save(); c.render(); };
    c.q("[data-vbtake]", (el) => done(VB.take(c.S, el.dataset.vbtake)));
    c.q("[data-vbdrop]", (el) => done(VB.drop(c.S, el.dataset.vbdrop)));
    c.q("[data-vbtool]", (el) => done(VB.setTool(c.S, +el.dataset.vbtool)));
    c.q("[data-vbscope]", (el) => done(VB.setScope(c.S, el.dataset.vbscope)));
    c.q("[data-vbfocus]", (el) => done(VB.setFocus(c.S, el.dataset.vbfocus))); // 12-15 분야 RPG 간판 분야(VB_RPG_ON 일 때만 버튼이 있다)
    c.q("[data-vbvid]", (el) => done(VB.watchVideo(c.S, el.dataset.vbvid))); // 12-15 분야 RPG 묶음 2 기술 영상(행동력 없음, VB_RPG_ON 일 때만 버튼이 있다)
    VBSU.bindApps(c); // 12-01 앱 공방: 가격 · 새 앱 기획 · 접기 · 팔기 · 앱 서랍(옛 보드 · 단계 보드 같이)
    const domName = (k) => VB.DOMS[k]?.n || "";
    c.q("[data-vbdompick]", (el) => { const k = el.dataset.vbdompick; c.openWin(`<h2>내 도메인: ${domName(k)}</h2><div class="small">${domName(k)} 분야를 내 도메인으로 정해요. 이해도 0에서 시작하고, 지금 이 분야 일의 단가는 ${Math.round(VB.domPriceMul(c.S, k) * 100)}%예요. 나중에 바꾸면 쌓은 이해도가 사라져요.</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만두기</button><button class="btn gold grow" data-vbyes>정하기</button></div>`, (w) => { w.querySelector("[data-vbyes]").onclick = () => { c.closeWin(); done(VB.pickDom(c.S, k)); }; w.querySelector("[data-close]").onclick = () => c.closeWin(); }); });
    c.q("[data-vbdomswap]", (el) => { const from = el.dataset.vbdomswap, u = Math.round(c.S.vibe.dom?.u?.[from] || 0); c.openWin(`<h2>도메인 바꾸기</h2><div class="small">${domName(from)} 이해도 ${u}이 사라지고, 새 분야는 0에서 시작해요. 되돌릴 수 없어요.</div><div class="row wrap" style="margin-top:10px;gap:6px">${VB.domSuggest(c.S).map((k) => `<button class="btn sm" data-vbto="${k}">${domName(k)}</button>`).join("")}</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>그만두기</button></div>`, (w) => { w.querySelectorAll("[data-vbto]").forEach((b) => { b.onclick = () => { c.closeWin(); done(VB.swapDom(c.S, from, b.dataset.vbto)); }; }); w.querySelector("[data-close]").onclick = () => c.closeWin(); }); });
  },
};
// 11-30 단계화 시험 상태: 그 단계에 막 오른 판(1단계는 새로 시작한 판 그대로). 파티룸은 멈추고 조사 노트는 비운다
function vbStageTest(c, g, unlock) {
  const S = c.S, V = S.vibe; if (S.sj.active.includes("pr")) c.SJ.stop(S, "pr"); S.sj.tipNew = [];
  if (g >= 2) Object.assign(V, { tool: 1, tech: 25, site: true, refs: 4, rep: 15, delivered: 3, projects: [{ id: "P91", ch: "market", ind: "shop", nm: "동네 꽃집 예약 페이지", price: 70, dep: 21, need: 4, done: 1.5, due: 3, creep: 0, mood: 0, spec: false, vague: false }], offers: [], cases: { academy: 1, fit: 1, shop: 1, salon: 0 }, hist: [60, 80, 95] });
  if (g >= 3) { Object.assign(V, { tech: 32, refs: 6, rep: 28, delivered: 6, cases: { academy: 2, fit: 1, shop: 2, salon: 0 }, hist: [150, 190, 210] }); V.rets = [{ id: "R90", nm: "학원 출결 앱", ind: "academy", fee: 35, t: S.t }]; }
  if (g >= 4) { Object.assign(V, { tool: 2, tech: 45, refs: 10, rep: 45, delivered: 12, niche: "academy", cases: { academy: 4, fit: 1, shop: 2, salon: 0 }, recStreak: 1 }); V.rets.push({ id: "R91", nm: "필라테스 회원 관리", ind: "fit", fee: 40, t: S.t }); V.apps = [{ id: "A1", nm: "학원 출결 앱", who: "academy", prob: "att", pay: "sub", ai: false, st: "live", vd: "buzz", users: 42, price: 2, buzz: 10, clW: 0, clN: 0, t0: S.t, best: 42 }]; delete V.app; }
  if (g >= 5) { Object.assign(V, { refs: 14, rep: 60, delivered: 18, recStreak: 3 }); V.apps[0].users = 95; V.apps[0].best = 95; V.rets.push({ id: "R92", nm: "학원 상담 예약", ind: "academy", fee: 45, t: S.t }); }
  if (g >= 2 && !V.offers.length) VB.makeOffer(S, c.E.R(S), g >= 4 ? "pkg" : g >= 3 ? "post" : "market");
  V.lv = g; if (!c.D.VB_STAGE_ON) return;
  V.stg = { sn: unlock ? g - 1 : g, nw: {} };
  if (unlock) { const sc = []; VBS.tick(S, sc);
    if (/-vbmerge/.test(location.hash) && sc[0]) { const M = c.D.MOMENTS.find((m) => m.key === sc[0].mergeCine); if (M) { sc.push({ kind: "story", title: M.title, text: M.lines[0], cine: M.key, choices: [{ t: "계속", eff: {}, text: "" }] }); c.E.mergeUnlock(sc); } } // 11-30 QA 시험: 같은 달 레벨업 화보에 해금을 합친 모습(#auto0-vibe-vbstg-vbs2-vbunlock-vbmerge)
    const fx = V.stg.fx; delete V.stg.fx; setTimeout(() => { if (sc[0]) { V.stg.fx = fx; c.E.openScene(S, sc[0]); c.afterRes({}); } }, 900); } // 효과는 장면을 닫은 뒤에 돌게
}
// 12-01 앱 공방 시험 상태(#auto3-vibe-vbs5-vbapps): 5단계 · 운영 앱 셋(대박 · 입소문+따라 만든 앱 · 쪽박) · 앱 서랍 다섯 개.
//   -vbplan: 기획 창을 열고 세 칸을 차례로 골라 점수 연출까지 · -vbhit: 대박 화보(장면을 직접 열어 본다) · -vbflop: 쪽박 앱 하나만(3단계)
function vbAppsTest(c) {
  const S = c.S, V = S.vibe, h = location.hash, t = S.t, ago = (n) => Math.max(0, t - n); // 기록 달이 음수가 되지 않게
  if (S.pending) { try { while (S.pending) c.E.choose(S, 0); } catch (e) {} }
  const one = /-vbflop/.test(h);
  Object.assign(V, { lv: one ? 3 : Math.max(V.lv, 5), tech: Math.max(V.tech, 50), rep: Math.max(V.rep, 55), site: true });
  V.projects = (V.projects || []).filter((p) => p.own !== "app");
  const A = (o) => ({ ai: false, buzz: 10, clW: 0, clN: 0, best: o.users, price: 2, ...o });
  V.apps = one ? [A({ id: "A7", nm: "미용실 리뷰 답글 도우미", who: "salon", prob: "review", pay: "sub", st: "flop", vd: "flop", users: 4, t0: t })]
    : [A({ id: "A5", nm: "필라테스 예약 상담봇", who: "fit", prob: "bot", pay: "sub", ai: true, st: "live", vd: "hit", users: 412, best: 430, price: 2.5, t0: ago(14), clW: 1.6, clN: 2 }),
      A({ id: "A6", nm: "학원 출결 알림", who: "academy", prob: "att", pay: "ad", st: "live", vd: "buzz", users: 138, price: 0, t0: ago(6), clW: 1, clN: 1 }),
      A({ id: "A7", nm: "미용실 리뷰 답글 도우미", who: "salon", prob: "review", pay: "once", st: "flop", vd: "flop", users: 4, price: 3, t0: t })];
  if (/-vbhold/.test(h) && V.apps[1]) Object.assign(V.apps[1], { vd: null, hold: 2, users: 0 }); // 심사 중 앱(-vbhold)
  delete V.app; S.mgT = { ...(S.mgT || {}), vibe: S.t }; // 이번 달 미니게임은 한 것으로(기능 업데이트를 눌러 볼 때 미니게임 창이 먼저 뜨지 않게)
  V.appLog = one ? [] : [{ nm: "동네 꽃집 재고 앱", who: "shop", prob: "stock", pay: "sub", vd: "flop", best: 6, t0: ago(40), t1: ago(34), st: "closed" },
    { nm: "학원 상담 예약", who: "academy", prob: "rsv", pay: "sub", vd: "meh", best: 31, t0: ago(30), t1: ago(18), st: "closed" },
    { nm: "물류 정산 자동 보고서", who: "logi", prob: "report", pay: "iap", vd: "buzz", best: 120, t0: ago(24), t1: ago(8), st: "sold", sold: 900 },
    { id: "A5", nm: "필라테스 예약 상담봇", who: "fit", prob: "bot", pay: "sub", vd: "hit", best: 430, t0: ago(14), st: "live" },
    { id: "A6", nm: "학원 출결 알림", who: "academy", prob: "att", pay: "ad", vd: "buzz", best: 138, t0: ago(6), st: "live" }, { id: "A7", nm: "미용실 리뷰 답글 도우미", who: "salon", prob: "review", pay: "once", vd: "flop", best: 4, t0: t, st: "flop" }];
  c.render();
  if (/-vbhit/.test(h)) setTimeout(() => { c.E.openScene(S, { kind: "event", tag: "바이브코딩", title: "개발 터졌다", cine: "vb_hit", text: "새벽에 깼더니 알림이 999+. '필라테스 예약 상담봇'이 앱 장터 1위에 올라 있었다. 하룻밤에 가입자가 몰렸다.", choices: [{ t: "계속", eff: {}, text: "" }] }); c.afterRes({}); }, 600);
  if (/-vbplan/.test(h)) setTimeout(() => { const b = document.querySelector("#app [data-vbplan]"); if (!b || b.disabled) { V.apps = V.apps.filter((a) => a.st !== "live" || a.vd === "hit"); c.render(); } VBSU.openPlan(c);
    const seq = /-vbplanman/.test(h) ? [] : ["who", "prob", "pay"]; seq.forEach((k, i) => setTimeout(() => { const el = document.querySelector(`#modal [data-vbpk="${k}"]`); el?.click(); }, 500 + i * 1500)); }, 600);
}
