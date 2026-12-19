// 프랜차이즈 치킨 보드: 매장 카드(배달퉁 별점·플레이스 순위·11% 막대·알바·점장), 창업 준비 체크리스트, 개인회생 위험 신호.
import * as CH from "../engine/jobs/chicken.js";
import * as BZ2U from "./biz2_ui.js"; // 12-17 사업형 공통 카드(낡음·손보기·신메뉴 바꾸기·지금 넘기면 얼마, 스위치 BIZ2_ON)
import { bigAsk } from "../ask_ui.js"; // 12-05 2차: 큰돈·되돌릴 수 없는 일 확인 창 규칙
import * as BR from "../engine/jobs/chbrand.js"; // 브랜드(11-23)
import { tycoonScene } from "../tycoon_ui.js"; // 12-05 보드 외관: 매장마다 거리 판 하나(0곳도 판 하나)
import { boardCard as undBoardCard } from "../und_ui.js"; // 11-30 커진 보드: 공통 '업의 이해도' 카드를 맨 위 요약 줄 아래(매장 카드 뒤)에

const pct = (v, t) => (t > 0 ? Math.round((v / t) * 100) : 0);
// 11-30 커지면 보드 바꾸기(CH_STAGE_ON): 치킨 보드 전용 클래스는 chx- 로 시작(사이트 공통과 겹치지 않게)
function chCss() {
  if (typeof document === "undefined" || document.getElementById("chx-css")) return;
  const st = document.createElement("style"); st.id = "chx-css";
  st.textContent = `.chx-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;letter-spacing:.02em;vertical-align:middle;margin-left:4px}
.chx-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.chx-items{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12.5px;color:var(--muted)}.chx-items b{color:var(--text,inherit)}.chx-items b.ok{color:var(--green)}
.chx-one{font-size:12px;color:var(--muted);margin-top:5px;word-break:keep-all;line-height:1.45}
.chx-steps{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:2px}.chx-steps span{white-space:nowrap}
.chx-sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;font-size:13px;margin-top:2px}.chx-sum b{font-weight:900}
.chx-stg details.more{margin-top:6px}.chx-stg .acts{padding:0;margin-top:6px}`;
  document.head.appendChild(st);
}
// 12-05 보드 외관: 위 거리 판 ↔ 매장 탭. 고른 매장 카드만 보인다(c.ui.chSel). 판을 먼저 만든다(시험 해시 tyc_ 가 매장을 만들 수 있어서)
const chSel = (c) => c.S.chicken.stores.find((x) => x.id === c.ui.chSel) || c.S.chicken.stores[0];
function chScene(c) {
  const html = tycoonScene(c.S, "chicken", { sel: chSel(c)?.id ?? null, onSel: (id) => { if (c.ui.chSel === id) return; c.ui.chSel = id; c.render(); } });
  c.ui.chSel = chSel(c)?.id ?? null; return html;
}
function chTabs(c) { const ss = c.S.chicken.stores, sl = chSel(c); return ss.length > 1 ? `<div class="prtabs" role="tablist" aria-label="매장">${ss.map((x, i) => `<button type="button" role="tab" class="${x === sl ? "on" : ""}" aria-selected="${x === sl}" data-chsel="${c.esc(x.id)}">${c.esc((String(x.name || "").match(/\d+호점$/) || [`${i + 1}호점`])[0])}</button>`).join("")}</div>` : ""; }
let UL = null, ulDone = false; // 시험 주소(-chul)로 만든 해금 장면: 보드를 그린 뒤 한 번 띄운다
// 커진 보드 맨 위 요약의 '주의할 것 한 가지'(먼저 걸리는 것 하나만)
function attn(c) {
  const { S, won } = c, C = S.chicken, ss = C.stores, d = CH.danger(S), n = (st) => CH.needAp(S, st) + (C.selfFill && !st.mgr ? 1 : 0);
  if (ss.length && d.lv >= 2) return { t: `위험 신호 '${d.n}'`, k: "bad" };
  const lowR = ss.filter((st) => st.months >= 1 && st.rating < 4.5).sort((a, b) => a.rating - b.rating)[0];
  if (lowR) return { t: `별점 위험 · ${lowR.name} ★${lowR.rating.toFixed(2)}`, k: "bad" };
  const loss = ss.find((st) => st.last && st.last.profit < 0); if (loss) return { t: `${loss.name} 적자 ${won(loss.last.profit)}`, k: "bad" };
  const cr = ss.find((st) => st.crew < st.crewNeed && !st.mgr); if (cr) return { t: `${cr.name} 알바 빈자리 ${cr.crewNeed - cr.crew}명`, k: "bad" };
  const ap = ss.find((st) => st.months >= 1 && st.ap < n(st)); if (ap) return { t: `${ap.name} 근무 ${Math.round(ap.ap * 10) / 10}/${n(ap)}`, k: "gold" };
  if (C.scandal) return { t: `본사 불매 ${C.scandal}달`, k: "bad" };
  if (C.costUp) return { t: `닭값 급등 ${C.costUp}달`, k: "bad" };
  const q = BR.areaInfo(S); if (ss.length && q?.left != null && q.left <= 3) return { t: `가맹 계약 갱신 ${Math.max(0, q.left)}개월 전`, k: "gold" };
  return { t: ss.length ? "챙길 것 없음" : "매장이 없어요", k: ss.length ? "good" : "muted" };
}
// 매출 100원이 어디로 가나: 재료·배달수수료·인건비·임차료·기타·남는 돈
function costBar(c, L) {
  const { esc } = c, t = Math.max(1, L.rev);
  // 11-27 현실화: 재료비 안의 본사 물류 마진, 배달 수수료와 배달비(점주 부담)를 따로 보여 준다. 예전 저장(L.hq 없음)은 예전처럼 다섯 칸
  const hq = L.hq || 0, rd = L.rider || 0, split = L.hq !== undefined;
  const parts = split ? [["재료 원가", L.mat - hq, "var(--orange)"], ["본사 물류", hq, "var(--gold)"], ["배달 수수료", L.fee - rd, "var(--pink)"], ["배달비", rd, "var(--red)"], ["인건", L.lab, "var(--blue)"], ["임차", L.rent, "var(--purple)"], ["기타", L.other, "var(--muted)"]].filter((x) => x[1] > 0)
    : [["재료", L.mat, "var(--orange)"], ["배달", L.fee, "var(--pink)"], ["인건", L.lab, "var(--blue)"], ["임차", L.rent, "var(--purple)"], ["기타", L.other, "var(--muted)"]];
  const left = L.rev - L.mat - L.fee - L.lab - L.rent - L.other;
  const seg = parts.map(([n, v, col]) => `<i title="${n}" style="display:block;height:100%;width:${Math.max(0, pct(v, t))}%;background:${col}"></i>`).join("");
  const lp = pct(left, t);
  return `<div style="display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--panel3);margin-top:6px">${seg}<i style="display:block;height:100%;width:${Math.max(0, lp)}%;background:var(--green)"></i></div>
    <div class="tiny muted" style="display:flex;flex-wrap:wrap;gap:2px 8px;margin-top:3px">${parts.map(([n, v]) => `<span>${esc(n)} ${pct(v, t)}%</span>`).join("")}<b class="${left >= 0 ? "good" : "bad"}">남는 돈 ${lp}%</b></div>`;
}

// 11-27 현실화: 손익 줄(본사 물류·배달 수수료·배달비·인건비를 돈으로) + 대출 원금을 낸 뒤 손에 남는 돈
function plLines(c, st, big) {
  const { won } = c, L = st.last; if (!L || L.hq === undefined) return "";
  const prin = L.prin || 0, hand = L.profit - prin;
  const ex = [L.waste ? `초보 로스 ${won(L.waste)}` : "", L.promo ? `오픈 행사비 ${won(L.promo)}` : "", L.ad ? `광고 분담금 ${won(L.ad)}` : ""].filter(Boolean).join(" · ");
  const und = L.und ? `<div class="tiny" style="margin-top:2px"><span class="tag gold">업의 이해도 덕분</span> 폐기·숨은 인건비 −${won(L.und)}</div>` : ""; /* 11-28 전문(600)부터 */
  if (big) return { hand: prin ? `<div class="row small" style="margin-top:4px"><span>창업대출 원금 −${won(prin)}</span><span class="grow"></span><span>손에 남는 돈 <b class="${hand >= 0 ? "good" : "bad"}">${won(hand)}</b></span></div>` : "", more: `<div>본사 물류 ${won(L.hq)} · 배달 수수료 ${won(L.fee - (L.rider || 0))} · 배달비 ${won(L.rider || 0)} · 인건비 ${won(L.lab)}${ex ? ` · ${ex}` : ""}</div>`, und }; // 11-30 커진 보드: 순익은 위 칸 한 곳에만. 원금을 낸 뒤 남는 돈만 한 줄
  return `<div class="tiny muted" style="margin-top:4px">본사 물류 ${won(L.hq)} · 배달 수수료 ${won(L.fee - (L.rider || 0))} · 배달비 ${won(L.rider || 0)} · 인건비 ${won(L.lab)}${ex ? ` · ${ex}` : ""}</div>${und}
    ${prin ? `<div class="row small" style="margin-top:2px"><span>순익 ${won(L.profit)} − 창업대출 원금 ${won(prin)}</span><span class="grow"></span><span>손에 남는 돈 <b class="${hand >= 0 ? "good" : "bad"}">${won(hand)}</b></span></div>` : ""}`;
}
// 11-27 현실화: 매장 나이 단계(오픈 효과 → 빠짐 → 자리 잡는 중 → 단골)와 자리 성적
function ageLine(c, st) {
  const { esc } = c, A = CH.ageInfo(st), col = { open: "gold", dip: "red", reg: "green" }[A.k] || "";
  const lk = st.luck === undefined ? "" : st.months >= 6 ? ` · 자리 성적 <b class="${st.luck >= 1 ? "good" : "bad"}">동네 평균 ${st.luck >= 1 ? "+" : "−"}${Math.abs(Math.round((st.luck - 1) * 100))}%</b>` : " · 자리 성적은 여섯 달 장사해 봐야 알아요";
  return `<div class="tiny" style="margin-top:6px"><span class="tag ${col}">${esc(A.n)}</span> <span class="muted">${esc(A.t)}</span>${lk}</div>${BZ2U.card(c, "chicken", st) /* 12-17 사업형 공통 카드(매장 카드 두 곳 모두 여기서) */}`;
}
function payLine(c, st) {
  const { S, won } = c, p = CH.payback(S, st);
  if (p.left <= 0) return `<div class="tiny good">투자금을 다 찾았어요. 이제부터 튀기는 닭은 내 몫이에요.</div>`;
  if (p.m == null) return `<div class="tiny ${st.months >= 6 ? "bad" : "muted"}">${st.months < 4 ? "투자금 회수 예상은 석 달 장사한 뒤에 보여요." : `지금 흐름(여섯 달 평균 월 ${won(p.avg)})으로는 투자금 회수가 안 돼요.`}</div>`;
  if (p.m > 120) return `<div class="tiny bad">지금 흐름(여섯 달 평균 월 ${won(p.avg)})으로는 투자금 회수에 10년이 넘게 걸려요.</div>`;
  return `<div class="tiny ${p.m > 60 ? "bad" : "muted"}">지금 흐름(여섯 달 평균 월 ${won(p.avg)})이면 투자금 회수까지 <b>약 ${p.m}달</b>${p.m >= 24 ? `(${(p.m / 12).toFixed(1)}년)` : ""}</div>`;
}

function dangerCard(c) {
  const { S, won } = c, d = CH.danger(S), C = S.chicken;
  const col = ["green", "gold", "red", "red"][d.lv];
  const tip = d.lv >= 3 ? "카드값을 3달 못 내면 개인회생(게임 끝)이에요. 가장 약한 매장 양수도·점장 해지·가격 조정을 지금 하세요."
    : d.lv === 2 ? (d.flow >= 0 && d.loss ? `통장은 아직 버티지만 매장 적자가 ${d.loss}달째예요. 적자 매장은 양수도 예상가를 보고, 근무·알바 빈자리부터 막으세요.` : "통장이 줄고 있어요. 적자 매장은 양수도 예상가를 보고, 근무·알바 빈자리부터 막으세요.")
    : d.lv === 1 ? "아직 버틸 만해요. 그래도 창업대출 원금이 매달 나가요." : "현금 흐름이 플러스예요. 이 흐름을 지키세요.";
  return `<div class="card" style="border:1px solid var(--${col === "gold" ? "gold" : col})"><div class="row"><b>개인회생 위험 신호</b><span class="grow"></span><span class="tag ${col}">${d.n}</span></div>
    <div class="kv"><div><div class="k">한 달 현금 흐름</div><div class="v ${d.flow >= 0 ? "good" : "bad"}">${d.flow >= 0 ? "+" : ""}${won(d.flow)}</div></div>
    <div><div class="k">버틸 수 있는 달</div><div class="v ${d.runway < 6 ? "bad" : ""}">${d.runway >= 99 ? (d.flow < 0 ? "99달+" : "∞") /* 12-05 돈이 줄고 있는데 ∞ 라고 쓰던 것 */ : `${Math.max(0, Math.round(d.runway))}달`}</div></div>
    <div><div class="k">창업대출 남음</div><div class="v">${won(d.loan)}</div></div><div><div class="k">카드값 연체</div><div class="v ${d.late ? "bad" : ""}">${d.late}/3달</div></div></div>
    <div class="tiny muted" style="margin-top:4px">월급+치킨 순익(3달 평균)−창업대출 원금 ${won(d.prin)}−생활비·이자. 빚 전체 ${won(d.debt)} · 남은 신용 한도 ${won(d.room)}${d.loss ? ` · 치킨 적자 ${d.loss}달째` : ""}${C.famDebt ? ` · 가족 빚 ${won(C.famDebt)}` : ""}</div>
    <div class="tiny ${d.lv >= 2 ? "bad" : "muted"}" style="margin-top:2px">${tip}</div></div>`;
}

// 상권 카드(11-23): 분석한 동네의 손님 구성·전망·브랜드 궁합, 계약 갱신까지 남은 달
function areaCard(c, inner) {
  const { S, esc } = c, q = BR.areaInfo(S); if (!q) return "";
  const pc = (f) => `${f >= 1 ? "+" : "−"}${Math.abs(Math.round((f - 1) * 100))}%`;
  const bar = (m) => `<div style="display:flex;height:10px;border-radius:5px;overflow:hidden;margin:3px 0">${m.map((v, i) => `<i style="width:${Math.round(v * 100)}%;background:${["#8db8f0", "#f0bd4a", "#b78cff", "#74c796"][i]}"></i>`).join("")}</div>`;
  const svT = (v) => v ? `${bar(v.mix)}<div class="tiny muted">${BR.SEGS.map((n, i) => `${n} ${Math.round(v.mix[i] * 100)}→${Math.round(v.next[i] * 100)}%`).join(" · ")} (지금→5년 뒤)</div>` : `<div class="tiny muted">상권 분석을 안 해서 손님 구성을 몰라요</div>`;
  const rows = (q.cands || []).map((x) => `<div style="margin-top:6px"><b class="small">${esc(x.n)}</b>${svT(x.sv)}</div>`).join("") + q.stores.map((x) => `<div style="margin-top:6px"><div class="row"><b class="small">${esc(x.name)} · ${esc(x.area)}</b><span class="grow"></span>${x.fit != null ? `<span class="tiny" style="color:${x.fit >= 1 ? "var(--green)" : "var(--red)"}">브랜드 궁합 ${pc(x.fit)}</span>` : ""}</div>${svT(x.sv)}</div>`).join("");
  if (!rows) return "";
  if (inner) return `<div style="margin-top:8px"><b>상권</b>${q.left != null ? ` · 가맹 계약 갱신까지 ${Math.max(0, q.left)}개월` : ""}</div>${rows}`; // 11-30 커진 보드: 평소에는 맨 위 '자세히' 안에
  return `<div class="card"><div class="row"><b>상권</b><span class="grow"></span>${q.left != null ? `<span class="tiny ${q.left <= 3 ? "bad" : "muted"}">가맹 계약 갱신까지 ${Math.max(0, q.left)}개월</span>` : ""}</div>${rows}${q.open && S.chicken.stores.length ? `<div class="tiny bad" style="margin-top:6px">계약 갱신이 다가와요. 지금 상권 분석을 할 수 있어요.</div>` : ""}</div>`;
}
function prepCard(c) {
  const { S, won, actRow, esc } = c, C = S.chicken;
  const steps = ["가맹 상담·정보공개서(14일 숙려)", "점주 교육(평일 닷새)", "견적·계약·오픈"];
  const qd = CH.quote(S, "deliv", C.disc), qh = CH.quote(S, "hall", C.disc), cap = CH.capacity(S);
  const row = (n, q) => `<div class="room"><div class="body"><div class="nm">${esc(n)}</div><div class="small">공시 창업비 ${won(q.notice)} + 숨은 공사비 ${won(q.extra)} + 임차보증금 ${won(q.dep)} + 권리금 ${won(q.key)}</div><div class="row small"><span>합계 <b class="gold">${won(q.total)}</b></span><span class="grow"></span><span class="${cap >= q.total + 300 ? "good" : "bad"}">${cap >= q.total + 300 ? "가능" : "자금 부족"}</span></div></div></div>`;
  return `<div class="card"><h3>창업 준비 <small>${C.step}/3</small></h3>
    ${steps.map((t, i) => `<div class="small" style="margin:2px 0">${i < C.step ? '<b class="good">✓</b>' : i === C.step ? '<b class="gold">▶</b>' : '<span class="muted">○</span>'} ${esc(t)}</div>`).join("")}
    <div class="tiny muted" style="margin-top:6px">정보공개서는 계약 14일 전에 받아야 해요(가맹거래사 동행 시 7일). 본사 공시 창업비는 5천만 원이지만 전기·가스·닥트·철거·소방·권리금이 붙어 실제는 2배가 넘어요. 모자라면 창업대출(최대 ${won(CH.LOAN_MAX)}, 5년 원금 상환) → 신용대출 순서로 빌려요.</div>
    <div class="tiny muted" style="margin-top:4px">오픈 효과는 석 달이면 빠져요. 그 뒤 한두 해는 주문이 줄고, 대출 원금까지 내면 남는 게 거의 없어요. 자리가 좋은지는 열어 봐야 알아요(상권 분석을 하면 아주 나쁜 자리는 피해요). 투자금 회수는 보통 2~4년이에요.</div>
    <div class="small" style="margin-top:6px">내 현금 ${won(Math.max(0, S.cash))} · 빌릴 수 있는 돈 포함 <b>${won(cap)}</b></div></div>
    ${C.step >= 2 ? row(CH.TYPES.deliv.n, qd) + row(CH.TYPES.hall.n, qh) : ""}
    ${areaCard(c)}<div class="acts" style="padding:0">${C.step === 0 && !C.brand ? actRow("ch_survey") : ""}${actRow("ch_prep", undefined, C.step === 0 && !C.pickA && !C.brand ? "부동산 발품 (자리 고르기)" : C.step === 0 && !C.brand ? "브랜드 고르기 (창업 박람회)" : ["가맹 상담 받기 (정보공개서)", "점주 교육 받기", "견적 받고 계약·오픈"][C.step])}</div>`;
}

function storeCard(c, st) {
  const { S, esc, won, meter } = c, C = S.chicken, L = st.last, T = CH.TYPES[st.type], n = CH.needAp(S, st) + (C.selfFill && !st.mgr ? 1 : 0);
  const sp = CH.sellPrice(S, st), cc = CH.closeCost(S, st), pr = Math.round(2.4 * (S.pi || 1) * st.price * 10000 / 100) * 100;
  const tags = [`<span class="tag">${esc(T.n)}</span>`, st.mgr ? '<span class="tag blue">점장</span>' : "", st.fam ? '<span class="tag pink">가족</span>' : "", st.app ? '<span class="tag green">자사 앱</span>' : "", st.inc ? '<span class="tag gold">인센티브</span>' : "", st.months === 0 ? '<span class="tag gold">공사 중</span>' : "", st.revEv ? '<span class="tag pink">리뷰 이벤트</span>' : "", st.revOff > 0 ? `<span class="tag red">이벤트 끊은 여파 ${st.revOff}달</span>` : "", st.freshM > 0 ? `<span class="tag green">새 단장 ${st.freshM}달</span>` : "", st.old ? '<span class="tag red">리뉴얼 거부</span>' : ""].join("");
  // 화면 정리(v4.31): 접힌 한 줄 = 치킨의 핵심(지난달 주문·배달퉁 별점). 매장이 1곳이면 처음부터 펼친다.
  const lowAp = st.months >= 1 && st.ap < n, crewLow = st.crew < st.crewNeed;
  const sum = `<span class="tjx-s1"><b>${esc(st.name)}</b>${st.months === 0 ? '<span class="tag gold">공사 중</span>' : ""}${st.mgr ? '<span class="tag blue">점장</span>' : ""}</span><span class="tjx-s2">${L ? `지난달 주문 <b>${L.orders.toLocaleString()}건</b> · <span class="gold">배달퉁 ★${st.rating.toFixed(2)}</span> · <b class="${L.profit >= 0 ? "good" : "bad"}">${won(L.profit)}</b>` : "다음 정산부터 주문이 들어와요"}${lowAp ? ` · <b class="bad">근무 ${Math.round(st.ap * 10) / 10}/${n}</b>` : ""}${crewLow ? ` · <b class="bad">알바 ${st.crew}/${st.crewNeed}</b>` : ""}</span>`;
  return c.fold("ch-" + st.id, sum, `<div class="body">
    <div class="row"><div class="grow"><div class="nm">${esc(st.name)}</div><div class="tiny muted">${esc(st.area)} · ${st.months}개월째</div><div class="tiny">${tags}</div></div>
      <div style="text-align:right"><div class="gold" style="font-weight:900">배달퉁 ★ ${st.rating.toFixed(2)}</div><div class="tiny">플레이스 <b class="${st.rank <= 5 ? "good" : st.rank >= 20 ? "bad" : ""}">${st.rank}위</b>/30</div></div></div>
    ${L ? `<div class="kv"><div><div class="k">월매출</div><div class="v">${won(L.rev)}</div></div><div><div class="k">주문</div><div class="v">${L.orders.toLocaleString()}건</div></div><div><div class="k">지난달 순익</div><div class="v ${L.profit >= 0 ? "good" : "bad"}">${won(L.profit)}</div></div></div>${costBar(c, L)}${plLines(c, st)}`
      : '<div class="tiny muted" style="margin-top:4px">이번 달은 공사·오픈 준비. 다음 정산부터 주문이 들어와요(첫 달은 반달 영업).</div>'}
    ${ageLine(c, st)}
    <div class="row small" style="margin-top:6px"><span>알바 <b class="${st.crew < st.crewNeed ? "bad" : "good"}">${st.crew}/${st.crewNeed}명</b></span><span class="grow"></span><span class="tiny muted">사기 ${Math.round(st.morale)}</span></div>
    ${meter(st.morale, 100, st.morale < 35 ? "var(--red)" : st.morale < 55 ? "var(--gold)" : "var(--green)")}
    <div class="row small" style="margin-top:4px"><span>입소문 ${Math.round(st.buzz)}</span><span class="grow"></span><span>튀김 품질 ${Math.round(st.fry * 100)}</span></div>
    <div class="row wrap" style="margin-top:6px"><span class="small">근무 <b class="${st.ap >= n ? "good" : "bad"}">${Math.round(st.ap * 10) / 10}/${n}</b></span><span class="grow"></span>
      <button class="btn sm gold" data-act="ch_shift" data-arg="${st.id}">근무 ⚡1</button><button class="btn sm" data-act="ch_crew" data-arg="${st.id}">알바 ⚡1</button><button class="btn sm" data-act="ch_market" data-arg="${st.id}">배달퉁 ⚡1</button></div>
    <div class="row wrap small" style="margin-top:6px"><span class="muted">한 마리</span><div class="stepper"><button data-chprice="${st.id}:-0.02">−</button><b>${pr.toLocaleString()}원</b><button data-chprice="${st.id}:0.02">+</button></div><span class="grow"></span>
      <button class="btn sm" data-act="ch_mgr" data-arg="${st.id}">${st.mgr ? "점장 해지" : "점장 고용"}</button></div>
    <div class="row wrap small" style="margin-top:6px"><span class="muted">배달앱 깃발</span><div class="stepper"><button data-chflag="${st.id}:-1">−</button><b>${st.flags ?? 2}개</b><button data-chflag="${st.id}:1">+</button></div><span class="tiny ${(st.rv ?? 2) > (st.flags ?? 2) ? "bad" : "muted"}">옆 가게 ${st.rv ?? 2}개 · 주문 ×${CH.flagMul(st).toFixed(2)}</span><span class="grow"></span>
      <button class="btn sm" data-chrev="${st.id}">${st.revEv ? "리뷰 이벤트 끄기" : "리뷰 이벤트 켜기"}</button></div>
    <div class="row wrap" style="margin-top:6px">
      ${C.lv >= 2 ? `<button class="btn sm" data-chtg="${st.id}:app">${st.app ? "자사 앱 끄기" : "자사 앱 할인 켜기"}</button>` : ""}
      ${C.lv >= 3 ? `<button class="btn sm" data-chtg="${st.id}:fam">${st.fam ? "가족 빼기" : "가족 투입"}</button><button class="btn sm" data-chtg="${st.id}:inc">${st.inc ? "인센티브 끄기" : "인센티브 켜기"}</button>` : ""}</div>
    <div class="row small" style="margin-top:8px"><span>투자금 회수 <b class="gold">${pct(Math.max(0, st.cum), st.invested)}%</b></span><span class="grow"></span><span class="tiny muted">누적 ${won(Math.round(st.cum))} / 투자 ${won(st.invested)}</span></div>
    ${meter(Math.max(0, st.cum), st.invested, "var(--gold)")}
    ${payLine(c, st)}
    ${st.months >= 1 ? `<details class="more"><summary>${BZ2U.on() ? "폐점" : "양수도·폐점"} · 더 보기 ▾</summary><div class="more-b"><div class="row wrap"><span class="grow tiny muted">매장을 넘기거나 닫아요. 누르면 한 번 더 물어봐요.</span>${BZ2U.on() ? "" /* 12-17 넘기기는 위 공통 카드에 */ : `<button class="btn sm" data-chsell="${st.id}">양수도 ${won(sp)}</button>`}<button class="btn sm danger" data-chclose="${st.id}">폐점${cc.pen ? `(위약금 ${won(cc.pen)})` : ""}</button></div></div></details>` : ""}
  </div>`, S.chicken.stores.length <= 1, "room", lowAp ? `<button class="btn sm" data-act="ch_shift" data-arg="${st.id}">근무 ⚡1</button>` : "");
}

// ───────── 11-30 커지면 보드 바꾸기(CH_STAGE_ON) ─────────
// 매장 카드(커진 보드): 접힌 한 줄 = 이름 · 순익(매장이 하나면 주문) · 별점. 펼친 본문에서 주문·별점·순익은 한 번씩만
function storeCardBig(c, st, nwOn) {
  const { S, esc, won, meter } = c, C = S.chicken, L = st.last, T = CH.TYPES[st.type], n = CH.needAp(S, st) + (C.selfFill && !st.mgr ? 1 : 0);
  const sp = CH.sellPrice(S, st), cc = CH.closeCost(S, st), pr = Math.round(2.4 * (S.pi || 1) * st.price * 10000 / 100) * 100, one = C.stores.length <= 1;
  const tags = [`<span class="tag">${esc(T.n)}</span>`, st.fam ? '<span class="tag pink">가족</span>' : "", st.app ? '<span class="tag green">자사 앱</span>' : "", st.inc ? '<span class="tag gold">인센티브</span>' : "", st.revEv ? '<span class="tag pink">리뷰 이벤트</span>' : "", st.revOff > 0 ? `<span class="tag red">이벤트 끊은 여파 ${st.revOff}달</span>` : "", st.freshM > 0 ? `<span class="tag green">새 단장 ${st.freshM}달</span>` : "", st.old ? '<span class="tag red">리뉴얼 거부</span>' : ""].join("");
  const lowAp = st.months >= 1 && st.ap < n, crewLow = st.crew < st.crewNeed;
  const mid = L ? (one ? `주문 <b>${L.orders.toLocaleString()}건</b>` : `<b class="${L.profit >= 0 ? "good" : "bad"}">${won(L.profit)}</b>`) : "";
  const sum = `<span class="tjx-s1"><b>${esc(st.name)}</b>${nwOn ? '<span class="chx-new">새로</span>' : ""}${st.months === 0 ? '<span class="tag gold">공사 중</span>' : ""}${st.mgr ? '<span class="tag blue">점장</span>' : ""}</span><span class="tjx-s2">${L ? `${mid} · <span class="gold">★${st.rating.toFixed(2)}</span>` : "다음 정산부터 주문이 들어와요"}${crewLow ? ` · <b class="bad">알바 ${st.crew}/${st.crewNeed}</b>` : ""}</span>`;
  const P = plLines(c, st, true) || { hand: "", more: "", und: "" };
  const body = `<div class="body">
    <div class="row"><div class="grow"><div class="nm">${esc(st.name)}</div><div class="tiny muted">${esc(st.area)} · ${st.months}개월째</div><div class="tiny">${tags}</div></div>
      <div style="text-align:right"><div class="gold" style="font-weight:900">배달퉁 ★ ${st.rating.toFixed(2)}</div><div class="tiny">플레이스 <b class="${st.rank <= 5 ? "good" : st.rank >= 20 ? "bad" : ""}">${st.rank}위</b>/30</div></div></div>
    ${L ? `<div class="kv"><div><div class="k">월매출</div><div class="v">${won(L.rev)}</div></div><div><div class="k">주문</div><div class="v">${L.orders.toLocaleString()}건</div></div>${one ? "" /* 매장이 하나면 순익은 맨 위 요약 한 곳에만 */ : `<div><div class="k">지난달 순익</div><div class="v ${L.profit >= 0 ? "good" : "bad"}">${won(L.profit)}</div></div>`}</div>${P.hand}${P.und}
      <details class="more"><summary>매출 100원이 어디로 · 비용 자세히 ▾</summary><div class="more-b tiny muted">${costBar(c, L)}${P.more}</div></details>`
      : '<div class="chx-one">이번 달은 공사·오픈 준비. 다음 정산부터 주문이 들어와요(첫 달은 반달 영업).</div>'}
    ${ageLine(c, st)}
    <div class="row small" style="margin-top:6px"><span>알바 <b class="${crewLow ? "bad" : "good"}">${st.crew}/${st.crewNeed}명</b></span><span class="grow"></span><span class="tiny muted">사기 ${Math.round(st.morale)}</span></div>
    ${meter(st.morale, 100, st.morale < 35 ? "var(--red)" : st.morale < 55 ? "var(--gold)" : "var(--green)")}
    <div class="row small" style="margin-top:4px"><span>입소문 ${Math.round(st.buzz)}</span><span class="grow"></span><span>튀김 품질 ${Math.round(st.fry * 100)}</span></div>
    <div class="row wrap" style="margin-top:6px"><span class="small">근무 <b class="${st.ap >= n ? "good" : "bad"}">${Math.round(st.ap * 10) / 10}/${n}</b></span><span class="grow"></span>
      <button class="btn sm gold" data-act="ch_shift" data-arg="${st.id}">근무 ⚡1</button><button class="btn sm" data-act="ch_crew" data-arg="${st.id}">알바 ⚡1</button><button class="btn sm" data-act="ch_market" data-arg="${st.id}">배달퉁 ⚡1</button></div>
    <div class="row wrap small" style="margin-top:6px"><span class="muted">한 마리</span><div class="stepper"><button data-chprice="${st.id}:-0.02">−</button><b>${pr.toLocaleString()}원</b><button data-chprice="${st.id}:0.02">+</button></div><span class="grow"></span>
      <button class="btn sm" data-act="ch_mgr" data-arg="${st.id}">${st.mgr ? "점장 해지" : "점장 고용"}</button></div>
    <div class="row wrap small" style="margin-top:6px"><span class="muted">배달앱 깃발</span><div class="stepper"><button data-chflag="${st.id}:-1">−</button><b>${st.flags ?? 2}개</b><button data-chflag="${st.id}:1">+</button></div><span class="tiny ${(st.rv ?? 2) > (st.flags ?? 2) ? "bad" : "muted"}">옆 가게 ${st.rv ?? 2}개 · 주문 ×${CH.flagMul(st).toFixed(2)}</span><span class="grow"></span>
      <button class="btn sm" data-chrev="${st.id}">${st.revEv ? "리뷰 이벤트 끄기" : "리뷰 이벤트 켜기"}</button></div>
    ${C.lv >= 2 ? `<div class="row wrap" style="margin-top:6px"><button class="btn sm" data-chtg="${st.id}:app">${st.app ? "자사 앱 끄기" : "자사 앱 할인 켜기"}</button>
      ${C.lv >= 3 ? `<button class="btn sm" data-chtg="${st.id}:fam">${st.fam ? "가족 빼기" : "가족 투입"}</button><button class="btn sm" data-chtg="${st.id}:inc">${st.inc ? "인센티브 끄기" : "인센티브 켜기"}</button>` : ""}</div>` : ""}
    <div class="row small" style="margin-top:8px"><span>투자금 회수 <b class="gold">${pct(Math.max(0, st.cum), st.invested)}%</b></span><span class="grow"></span><span class="tiny muted">누적 ${won(Math.round(st.cum))} / 투자 ${won(st.invested)}</span></div>
    ${meter(Math.max(0, st.cum), st.invested, "var(--gold)")}
    ${payLine(c, st)}
    ${st.months >= 1 ? `<details class="more"><summary>${BZ2U.on() ? "폐점" : "양수도·폐점"} · 더 보기 ▾</summary><div class="more-b"><div class="row wrap"><span class="grow tiny muted">매장을 넘기거나 닫아요. 누르면 한 번 더 물어봐요.</span>${BZ2U.on() ? "" /* 12-17 넘기기는 위 공통 카드에 */ : `<button class="btn sm" data-chsell="${st.id}">양수도 ${won(sp)}</button>`}<button class="btn sm danger" data-chclose="${st.id}">폐점${cc.pen ? `(위약금 ${won(cc.pen)})` : ""}</button></div></div></details>` : ""}
  </div>`;
  const f = c.fold("ch-" + st.id, sum, body, false, "room", lowAp ? `<button class="btn sm" data-act="ch_shift" data-arg="${st.id}">근무 ⚡1</button>` : "");
  return nwOn ? f.replace("<details ", `<details data-chnew="store" `) : f;
}
// 12-13 낮의 일(engine/jobs/dayjob.js): 회사를 다니면 못 간 낮과 놓친 돈, 나왔으면 낮에 다녀온 일과 본업 길. 빈 글이면 안 그린다
function dayLine(c) { const L = CH.DAYCH.lineText(c.S); if (!L) return ""; return `<div class="chx-one"><b>낮의 일</b> · ${c.esc(L)}</div>`; }
// 시작 보드(매장 열기 전): 오늘 할 일 · (견적) · (상권) · (위험 신호) · 다음 단계까지
function startPage(c) {
  const { S, won, actRow, esc, meter, boardHead } = c, C = S.chicken, N = CH.stageNext(S), NX = N.next;
  const steps = ["가맹 상담", "점주 교육", "견적·계약·오픈"];
  const label = C.step === 0 && !C.pickA && !C.brand ? "부동산 발품 (자리 고르기)" : C.step === 0 && !C.brand ? "브랜드 고르기 (창업 박람회)" : ["가맹 상담 받기 (정보공개서)", "점주 교육 받기", "견적 받고 계약·오픈"][C.step];
  const qd = CH.quote(S, "deliv", C.disc), qh = CH.quote(S, "hall", C.disc), cap = CH.capacity(S);
  const row = (n, q) => `<div class="room"><div class="body"><div class="nm">${esc(n)}</div><div class="small">공시 창업비 ${won(q.notice)} + 숨은 공사비 ${won(q.extra)} + 임차보증금 ${won(q.dep)} + 권리금 ${won(q.key)}</div><div class="row small"><span>합계 <b class="gold">${won(q.total)}</b></span><span class="grow"></span><span class="${cap >= q.total + 300 ? "good" : "bad"}">${cap >= q.total + 300 ? "가능" : "자금 부족"}</span></div></div></div>`;
  const brandL = C.brand ? `${esc(BR.name(S))}: ${esc(BR.f(S).tag)} · 올해 주문 ${BR.dem(S) >= 1 ? "+" : "−"}${Math.abs(Math.round((BR.dem(S) - 1) * 100))}% · 재료비 ${Math.round(BR.f(S).mat * 100)}%${BR.f(S).ad ? ` · 광고 분담금 ${(BR.f(S).ad * 100).toFixed(1)}%` : ""}<br>` : "";
  const today = `<div class="card chx-stg"><h3>오늘 할 일 · ${esc(steps[Math.min(2, C.step)])} <small>${esc(C.brand ? BR.name(S) : "브랜드 미정")}</small></h3>
    <div class="chx-steps">${steps.map((t, i) => `<span>${i < C.step ? '<b class="good">✓</b>' : i === C.step ? '<b class="gold">▶</b>' : '<span class="muted">○</span>'} ${esc(t)}</span>`).join("")}</div>
    <div class="chx-one">실제 창업비는 공시의 2배가 넘고, 투자금 회수는 보통 2~4년이에요.</div>
    <div class="acts">${C.step === 0 && !C.brand ? actRow("ch_survey") : ""}${actRow("ch_prep", undefined, label)}</div>
    <details class="more"><summary>정보공개서 · 숨은 비용 · 회수 기간 자세히 ▾</summary><div class="more-b tiny muted">${brandL}정보공개서는 계약 14일 전에 받아야 해요(가맹거래사 동행 시 7일). 본사 공시 창업비는 5천만 원이지만 전기·가스·닥트·철거·소방·권리금이 붙어 실제는 2배가 넘어요. 모자라면 창업대출(최대 ${won(CH.LOAN_MAX)}, 5년 원금 상환) → 신용대출 순서로 빌려요.<br>오픈 효과는 석 달이면 빠져요. 그 뒤 한두 해는 주문이 줄고, 대출 원금까지 내면 남는 게 거의 없어요. 자리가 좋은지는 열어 봐야 알아요(상권 분석을 하면 아주 나쁜 자리는 피해요). 투자금 회수는 보통 2~4년이에요.</div></details></div>`;
  const danger = C.loan > 0 && (() => { const d = CH.danger(S); return d.late > 0 || d.loss > 0 || d.flow < 0 || d.runway <= 6 || d.lv >= 2; })() ? dangerCard(c) : "";
  const next = `<div class="card chx-stg" style="margin-top:10px"><h3>다음 단계: ${esc(NX ? NX.name : CH.LV[1].n)} <small>지금 0단계 · ${esc(N.name)}</small></h3>
    ${meter(N.pct, 100, "var(--gold)")}<div class="chx-items">${(NX ? NX.items : []).map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.won ? `${won(x.now)}/${won(x.need)}` : `${x.now}/${x.need}`}</b></span>`).join("")}</div>
    <div class="chx-one">첫 매장을 여는 달에 보드가 커져요.</div><div>${(NX ? NX.locks : []).map((n) => `<span class="chx-lock">🔒 ${esc(n)}</span>`).join("")}</div></div>`;
  return `${boardHead("chicken")}${today}${C.step >= 2 ? row(CH.TYPES.deliv.n, qd) + row(CH.TYPES.hall.n, qh) : ""}${areaCard(c)}${danger}${next}`;
}
// 커진 보드(첫 매장부터): 요약 한 줄 · (위험 신호) · (상권: 분석이 열렸거나 갱신이 석 달 안) · 접힌 매장 카드 · (출점 · 법인 전환)
function bigPage(c) {
  const { S, esc, won, boardHead, actRow, meter } = c, C = S.chicken, LV = CH.LV, lv = C.lv, last = C.hist.at(-1) || 0, N = CH.stageNext(S), nw = N.nw;
  const st1 = C.stores[0], sal15 = Math.round((c.E.salary ? c.E.salary(S) : 0) * 1.5); let prog = 0;
  if (lv === 1) prog = st1 ? Math.min(1, (st1.revOk / 3) * 0.5 + Math.min(1, Math.max(0, (st1.rating - 4.4) / (CH.LV2_STAR - 4.4))) * 0.5) : 0;
  else if (lv === 2) prog = Math.min(1, (st1?.last?.rev || 0) / (CH.LV_K.r3 * (S.pi || 1)));
  else if (lv === 3) prog = st1 ? Math.min(1, Math.max(0, st1.cum) / Math.max(1, CH.bepNeedOf(S, st1) * CH.LV_K.bep)) : 0; // 12-05 단계 속도: 투자금 70%
  else if (lv === 4) prog = Math.min(1, C.stores.length / 3) * 0.5 + (sal15 > 0 ? Math.min(1, Math.max(0, last) / sal15) : 0) * 0.5; // 12-05 매장 수만 세어 막대가 꽉 차던 것: 순이익 조건(월급의 1.5배)도 반을 센다
  else prog = 1;
  const A = attn(c), q = BR.areaInfo(S), areaOn = BR.surveyOpen(S) || (q?.left != null && q.left <= 3);
  const brandL = C.brand || C.stores.length ? `${esc(BR.name(S))}: ${esc(BR.f(S).tag)} · 올해 주문 ${BR.dem(S) >= 1 ? "+" : "−"}${Math.abs(Math.round((BR.dem(S) - 1) * 100))}% · 재료비 ${Math.round(BR.f(S).mat * 100)}%${BR.f(S).ad ? ` · 광고 분담금 ${(BR.f(S).ad * 100).toFixed(1)}%` : ""} · 업계 ${BR.rank(S).findIndex((x) => x.k === BR.cur(S)) + 1}위<br><br>` : "";
  const rules = `${brandL}월매출에서 재료 47%(그 가운데 본사 물류 마진이 매출의 ${Math.round(CH.CH_REAL.hq * 100)}%쯤)·배달 수수료와 배달비 15~17%·인건비 17%·임차료 10%를 빼면 11% 남아요. 직접 튀기면 한 번에 인건비가 ${won(Math.round(CH.CH_REAL.self.save * (S.pi || 1)))} 줄고 별점이 올라요. 한 달에 ${CH.CH_REAL.self.hpFrom}번째부터는 몸이 상해요. 알바가 그만두면 그 빈자리는 내가 튀겨야 해요. 연말·여름이 성수기, 2월이 비수기. 매년 1월 최저임금이 올라요.<br>오픈 효과는 석 달이에요. 그 뒤 주문이 꺼졌다가 ${CH.CH_REAL.dip.end}달째까지 조금씩 돌아오고, ${Math.round(CH.CH_REAL.reg.from / 12)}년 차부터 단골이 붙어요. 첫 해는 대출 원금을 내면 남는 게 거의 없고, 투자금 회수는 보통 2~4년이 걸려요. ${Math.round(CH.CH_REAL.loyal.from / 12)}년을 넘긴 가맹점은 본사가 물류 단가를 내려 줘요(리뉴얼을 거부한 매장은 빼고).${C.stores.length ? `<br><br>깃발 하나에 월 ${won(Math.round(CH.CH_F30.flag.cost * (S.pi || 1)))}. 내 깃발 하나 = 주문 +3%(5개째부터 반), 옆 가게 깃발 하나 = −3%. 내가 더 꽂으면 옆 가게도 따라 꽂아요. 리뷰 이벤트는 별점 +0.12, 원가는 매출의 2%. 3달 넘게 하다 끊으면 4달 동안 별점이 내려가요. 가맹 5년마다 본사가 리뉴얼(배달형 2,500만·홀 4,000만)을 요구해요. 거부하면 1년 뒤 재계약이 거절될 수 있어요.` : ""}`;
  const top = `<div class="card chx-stg"${nw.sum ? ' data-chnew="sum"' : ""}><h3>${esc(BR.name(S))}${nw.sum ? '<span class="chx-new">새로</span>' : ""} <small>Lv${lv} ${esc(LV[lv].n)}</small></h3>
    <div class="chx-sum"><span>지난달 순익 <b class="${last >= 0 ? "good" : "bad"}">${won(last)}</b></span><span>매장 <b>${C.stores.length}/3곳</b></span><span class="${A.k}">${A.k === "good" || A.k === "muted" ? "" : "⚠ "}${esc(A.t)}</span></div>
    ${dayLine(c)}
    ${lv < 5 ? `<div class="small" style="margin-top:6px">다음 <b class="gold">Lv${lv + 1} ${esc(LV[lv + 1].n)}</b>: ${esc(String(LV[lv].need).replace("3,200만", won(Math.round(CH.LV_K.r2 * (S.pi || 1)))).replace("4,200만", won(Math.round(CH.LV_K.r3 * (S.pi || 1)))))}</div>${meter(prog * 100, 100, "var(--gold)")}${lv === 1 && C.stores.length ? (() => { const b = C.stores.reduce((x, y) => (y.rating > x.rating ? y : x)), rk = Math.max(...C.stores.map((y) => y.revOk || 0)); return `<div class="tiny muted" style="margin-top:3px">별점 <b>${b.rating.toFixed(2)}</b>/${CH.LV2_STAR.toFixed(2)} · ${won(Math.round(CH.LV_K.r2 * (S.pi || 1)))} 넘긴 달 <b>${Math.min(3, rk)}</b>/3, 같은 달에 둘 다${b.rating < CH.LV2_STAR ? ` · 별점은 근무 채우기 · 직접 튀기기 · 리뷰 이벤트로 올라요` : ""}</div>`; })() : ""}${lv === 4 ? `<div class="tiny muted" style="margin-top:3px">매장 <b>${C.stores.length}</b>/3곳 · 지난달 순익 <b>${won(last)}</b>${sal15 > 0 ? ` / 월급의 1.5배 ${won(sal15)}` : ""}</div>` : ""}` : `<div class="small good" style="margin-top:6px">치킨 3형제 완성. 법인 전환·본업 전환을 고를 수 있어요.</div>`}
    <details class="more"><summary>매출 100원 · 브랜드 · 상권 · 깃발 규칙 자세히 ▾</summary><div class="more-b tiny muted">${lv < 5 ? `Lv${lv + 1}에 열리는 것: ${esc(LV[lv + 1].open)}<br><br>` : ""}${rules}${C.stores.length && !areaOn ? areaCard(c, true) : ""}</div></details></div>`;
  const danger = (C.stores.length || C.loan > 0) && (() => { const d = CH.danger(S); return d.late > 0 || d.loss > 0 || d.flow < 0 || d.runway <= 6 || d.lv >= 2; })() ? dangerCard(c) : "";
  const area = C.stores.length && areaOn ? `${areaCard(c)}${BR.surveyOpen(S) ? `<div class="acts" style="padding:0">${actRow("ch_survey")}</div>` : ""}` : "";
  const sl = chSel(c), stores = sl ? chTabs(c) + storeCardBig(c, sl, !!nw.store && sl === C.stores[0]) : "";
  const grow = C.step >= 3 && !(C.stores.length && (lv < 4 || C.stores.length >= 3)) ? `<div class="acts" style="padding:0">${actRow("ch_prep", undefined, C.stores.length ? `${C.stores.length + 1}호점 출점 상담` : "다시 창업하기(견적·계약)")}</div>` : "";
  const corp = lv >= 5 && !C.corp ? `<div class="row" style="margin-top:6px"><span class="grow tiny muted">법인 전환: 세무 관리로 기타 비용이 줄어요</span><button class="btn sm gold" data-chcorp="1">법인 전환</button></div>` : "";
  const none = !C.stores.length ? `<div class="card tiny muted">매장이 없어요. 투잡 탐색에서 치킨을 접거나, 자금이 되면 다시 창업할 수 있어요.</div>` : "";
  const prep = C.step < 3 ? prepCard(c) : ""; // 커진 뒤에 창업 준비가 남은 판(이론상 없음. 예전 저장 대비)
  return `${boardHead("chicken", false, undefined, true)}${top}${danger}${prep}${area}${stores}${undBoardCard(S, "chicken")}${grow}${corp}${none}`;
}
// 시험 주소: -chs0 시작 보드(창업 준비 0단계 그대로) · -chs0q 견적 단계 · -chn3 매장 셋 · -chul 해금 장면(-chmerge 를 붙이면 같은 달 화보에 합친 모습)
function demoHash() { return typeof location !== "undefined" ? location.hash || "" : ""; }

export default {
  key: "chicken", ic: "coin", bg: "pub", sjBg: "pub",
  icons: { ch_survey: "search", ch_prep: "brief", ch_shift: "wrench", ch_market: "mega", ch_crew: "users", ch_mgr: "users" },
  tile: (S) => (S.chicken.stores.length ? `${S.chicken.stores.length}곳 · ★${S.chicken.stores[0].rating.toFixed(1)}` : ["상담 전", "교육 전", "오픈 전"][S.chicken.step] || "준비 중"),
  side: (S) => `치킨 Lv${S.chicken.lv}`,
  quick: (S) => (S.chicken.step < 3 ? "ch_prep" : S.chicken.stores.length ? "ch_shift" : null),
  defaultArg(S, id) { const ss = S.chicken.stores; if (!ss.length) return undefined; return [...ss].sort((a, b) => a.ap / CH.needAp(S, a) - b.ap / CH.needAp(S, b))[0].id; },
  fullBg: "pub",
  cine: { ch_sign: ["meeting", "가맹 계약"], ch_lv2: ["pub", "배달퉁 별점"], ch_lv3: ["dinner", "가족 경영"], ch_lv4: ["pub", "투자금 70% 회수"], ch_lv5: ["alley", "치킨 3형제"], ch_flag: ["alley", "깃발 전쟁"], ch_end_ceo: ["pub", "엔딩"], ch_end_hq: ["alley", "엔딩"], ch_end_exit: ["pub", "엔딩"] },
  auto(c) { const S = c.S, C = S.chicken, h = demoHash(); CH.stageOf(S); // 11-30 단계 기록을 매장 열기 전에 잡아 둔다(켠 상태에서만 남는다)
    if (/-chs0(?!q)/.test(h)) return; if (/-chs0q/.test(h)) { S.cash += 6000; C.step = 2; C.trained = true; return; } // 시작 보드 시험
    if (/-chn3/.test(h)) setTimeout(() => { const s0 = c.S.chicken.stores[0]; if (!s0) return; const K = c.S.chicken; K.lv = Math.max(K.lv, 4); for (let i = K.stores.length; i < 3; i++) { const x = JSON.parse(JSON.stringify(s0)); x.id = "K" + (++K.seq); x.name = s0.name.replace(/\d+호점$/, `${i + 1}호점`); x.mgr = i === 1; x.rating = i === 2 ? 4.38 : 4.72; x.months = i === 2 ? 5 : 9; if (x.last) x.last = { ...x.last, profit: i === 2 ? -120 : Math.round(x.last.profit * 0.8), orders: Math.round(x.last.orders * (i === 2 ? 0.7 : 0.9)) }; K.stores.push(x); } c.save(); c.render(); }, 0); // 매장 셋 화면 시험(복사본. 숫자는 그림용)
    S.cash += 6000; C.step = 2; C.trained = true; S.ap = Math.max(S.ap, 3); c.E.act(S, "ch_prep"); if (S.pending) c.E.choose(S, 1); const st = C.stores[0]; if (st) st.mgr = true;
    const m = location.hash.match(/f30([a-z]+)/); if (m) setTimeout(() => { const sc = CH.f30Scene(c.S, c.E.R(c.S), m[1]); if (sc) { c.E.openScene(c.S, sc); const pk = location.hash.match(/pick([0-9])/); if (pk) { c.E.choose(c.S, +pk[1]); c.save(); c.render(); } else c.afterRes({}); } }, 900); }, // 11-22 특이 요소 장면 시험(#auto3-chicken-f30flag|f30renew|f30deny|f30rev|f30trap)
  page(c) {
    if (CH.STG_ON) { // 11-30 커지면 보드 바꾸기: 시작 보드 → 커진 보드(끈 상태는 아래 예전 보드 그대로)
      chCss(); const h = demoHash();
      if (/-chul\b/.test(h) && c.S.chicken.stores.length && !ulDone) { ulDone = true; UL = CH.stageTest(c.S, true); if (UL && /-chmerge/.test(h)) { const M = c.D.MOMENTS.find((m) => m.key === UL.mergeCine); if (M) { const sc = [UL, { kind: "story", title: M.title, text: M.lines[0], cine: M.key, choices: [{ t: "계속", eff: {}, text: "" }] }]; c.E.mergeUnlock(sc); UL = sc[0]; } } }
      const sc = chScene(c); return sc + (CH.stageOf(c.S) >= 1 ? bigPage(c) : startPage(c));
    }
    const sc = chScene(c), { S, esc, won, boardHead, actRow, meter } = c, C = S.chicken, LV = CH.LV, lv = C.lv, last = C.hist.at(-1) || 0;
    const inv = C.stores.reduce((a, st) => a + st.invested, 0), cum = C.stores.reduce((a, st) => a + st.cum, 0);
    const nx = LV[Math.min(5, lv)];
    // 다음 단계까지 진행도
    const st1 = C.stores[0], sal15 = Math.round((c.E.salary ? c.E.salary(S) : 0) * 1.5);
    let prog = 0;
    if (lv === 0) prog = C.step / 3;
    else if (lv === 1) prog = st1 ? Math.min(1, (st1.revOk / 3) * 0.5 + Math.min(1, Math.max(0, (st1.rating - 4.4) / (CH.LV2_STAR - 4.4))) * 0.5) : 0;
    else if (lv === 2) prog = Math.min(1, (st1?.last?.rev || 0) / (CH.LV_K.r3 * (S.pi || 1)));
    else if (lv === 3) prog = st1 ? Math.min(1, Math.max(0, st1.cum) / Math.max(1, CH.bepNeedOf(S, st1) * CH.LV_K.bep)) : 0; // 12-05 단계 속도: 투자금 70%
    else if (lv === 4) prog = Math.min(1, C.stores.length / 3) * 0.5 + (sal15 > 0 ? Math.min(1, Math.max(0, last) / sal15) : 0) * 0.5; // 12-05 매장 수만 세어 막대가 꽉 차던 것: 순이익 조건(월급의 1.5배)도 반을 센다
    else prog = 1;
    return `${sc}${boardHead("chicken")}<div class="card"><h3>${esc(C.brand || C.stores.length || C.step ? BR.name(S) : "브랜드 미정")} <small>Lv${lv} ${esc(LV[lv].n)}</small></h3>
      ${C.brand || C.stores.length ? `<div class="tiny muted" style="margin:-4px 0 6px">${esc(BR.f(S).tag)} · 올해 주문 ${BR.dem(S) >= 1 ? "+" : "−"}${Math.abs(Math.round((BR.dem(S) - 1) * 100))}% · 재료비 ${Math.round(BR.f(S).mat * 100)}%${BR.f(S).ad ? ` · 광고 분담금 ${(BR.f(S).ad * 100).toFixed(1)}%` : ""} · 업계 ${BR.rank(S).findIndex((x) => x.k === BR.cur(S)) + 1}위</div>` : ""}
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${last >= 0 ? "good" : "bad"}">${won(last)}</div></div><div><div class="k">매장</div><div class="v">${C.stores.length}/3곳</div></div>
      <div><div class="k">회수</div><div class="v gold">${inv ? `${pct(Math.max(0, cum), inv)}%` : "-"}</div></div>${C.scandal ? `<div><div class="k">불매</div><div class="v bad">${C.scandal}달</div></div>` : ""}${C.costUp ? `<div><div class="k">닭값 급등</div><div class="v bad">${C.costUp}달</div></div>` : ""}</div>
      ${dayLine(c)}
      ${lv < 5 ? `<div class="small" style="margin-top:6px">다음 <b class="gold">Lv${lv + 1} ${esc(LV[lv + 1].n)}</b>: ${esc(nx.need)}</div>${meter(prog * 100, 100, "var(--gold)")}<div class="tiny muted">열리는 것: ${esc(LV[lv + 1].open)}</div>` : `<div class="small good" style="margin-top:6px">치킨 3형제 완성. 법인 전환·본업 전환을 고를 수 있어요.</div>`}
      <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">매출 100원이 어디로 가나 · 자세히 ▾</summary><div class="tiny muted">월매출에서 재료 47%(그 가운데 본사 물류 마진이 매출의 ${Math.round(CH.CH_REAL.hq * 100)}%쯤)·배달 수수료와 배달비 15~17%·인건비 17%·임차료 10%를 빼면 11% 남아요. 직접 튀기면 한 번에 인건비가 ${won(Math.round(CH.CH_REAL.self.save * (S.pi || 1)))} 줄고 별점이 올라요. 한 달에 ${CH.CH_REAL.self.hpFrom}번째부터는 몸이 상해요. 알바가 그만두면 그 빈자리는 내가 튀겨야 해요. 연말·여름이 성수기, 2월이 비수기. 매년 1월 최저임금이 올라요.<br>오픈 효과는 석 달이에요. 그 뒤 주문이 꺼졌다가 ${CH.CH_REAL.dip.end}달째까지 조금씩 돌아오고, ${Math.round(CH.CH_REAL.reg.from / 12)}년 차부터 단골이 붙어요. 첫 해는 대출 원금을 내면 남는 게 거의 없고, 투자금 회수는 보통 2~4년이 걸려요. ${Math.round(CH.CH_REAL.loyal.from / 12)}년을 넘긴 가맹점은 본사가 물류 단가를 내려 줘요(리뉴얼을 거부한 매장은 빼고).</div></details></div>
      ${(C.stores.length || C.loan > 0) && (() => { const d = CH.danger(S); return d.late > 0 || d.loss > 0 || d.flow < 0 || d.runway <= 6 || d.lv >= 2; })() ? dangerCard(c) : ""}
      ${C.step < 3 ? prepCard(c) : ""}
      ${C.step >= 3 && C.stores.length ? `${areaCard(c)}${BR.surveyOpen(S) ? `<div class="acts" style="padding:0">${actRow("ch_survey")}</div>` : ""}` : ""}
      ${chTabs(c)}${chSel(c) ? storeCard(c, chSel(c)) : ""}
      ${C.stores.length ? `<details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">깃발·리뷰 이벤트·리뉴얼 자세히 ▾</summary><div class="tiny muted">깃발 하나에 월 ${won(Math.round(CH.CH_F30.flag.cost * (S.pi || 1)))}. 내 깃발 하나 = 주문 +3%(5개째부터 반), 옆 가게 깃발 하나 = −3%. 내가 더 꽂으면 옆 가게도 따라 꽂아요. 리뷰 이벤트는 별점 +0.12, 원가는 매출의 2%. 3달 넘게 하다 끊으면 4달 동안 별점이 내려가요. 가맹 5년마다 본사가 리뉴얼(배달형 2,500만·홀 4,000만)을 요구해요. 거부하면 1년 뒤 재계약이 거절될 수 있어요.</div></details>` : ""}
      ${C.step >= 3 && !(C.stores.length && (lv < 4 || C.stores.length >= 3)) ? `<div class="acts" style="padding:0">${actRow("ch_prep", undefined, C.stores.length ? `${C.stores.length + 1}호점 출점 상담` : "다시 창업하기(견적·계약)")}</div>` : ""}
      ${lv >= 5 && !C.corp ? `<div class="row" style="margin-top:6px"><span class="grow tiny muted">법인 전환: 세무 관리로 기타 비용이 줄어요</span><button class="btn sm gold" data-chcorp="1">법인 전환</button></div>` : ""}
      ${C.step >= 3 && !C.stores.length ? `<div class="card tiny muted">매장이 없어요. 투잡 탐색에서 치킨을 접거나, 자금이 되면 다시 창업할 수 있어요.</div>` : ""}`;
  },
  bind(c) {
    const { q, save, render, toast, openWin, closeWin, won } = c;
    q("[data-chprice]", (el) => { const [id, d] = el.dataset.chprice.split(":"); CH.setPrice(c.S, id, +d); save(); render(); });
    q("[data-chflag]", (el) => { const [id, d] = el.dataset.chflag.split(":"); CH.setFlags(c.S, id, +d); save(); render(); });
    q("[data-chrev]", (el) => { const m = CH.toggleRev(c.S, el.dataset.chrev); save(); render(); if (m) toast([], m); });
    q("[data-chtg]", (el) => { const [id, k] = el.dataset.chtg.split(":"); CH.toggle(c.S, id, k); save(); render(); });
    q("[data-chsel]", (el) => { c.ui.chSel = el.dataset.chsel; render(); }); // 12-05 매장 탭 → 위 판도 그 매장으로
    // 12-05 2차 확인 창 규칙: 법인 전환은 300만(물가 반영)이 한 번에 나가고 되돌릴 수 없다. 금액은 엔진 CH.corp 와 같은 식
    q("[data-chcorp]", () => { const C = c.S.chicken, go2 = () => { const m = CH.corp(c.S); save(); render(); toast([], m); }; if (C.lv < 5 || C.corp) return go2();
      bigAsk(c, { title: "법인으로 전환할까요?", cost: Math.round(300 * (c.S.pi || 1)), costNote: "법인 전환 비용", note: "세무 관리로 기타 비용이 1.5%p 줄어요.", irreversible: true, yes: "전환하기", onYes: go2 }); });
    if (CH.STG_ON && typeof document !== "undefined") { // 11-30 '새로' 표시: 그 칸을 누르면 사라진다
      document.querySelectorAll("[data-chnew]").forEach((el) => el.addEventListener("pointerdown", () => { CH.stageSeen(c.S, el.dataset.chnew); el.querySelectorAll(".chx-new").forEach((x) => x.remove()); el.removeAttribute("data-chnew"); save(); }, { once: true }));
      if (UL && c.E.openScene) { const sc = UL; UL = null; c.E.openScene(c.S, sc); setTimeout(() => render(), 0); } // 시험 주소 -chul: 해금 장면
    }
    const confirm = (title, body, fn) => openWin(`<h2>${c.esc(title)}</h2><div class="small">${body}</div><div class="row" style="margin-top:12px"><button class="btn grow" data-close>취소</button><button class="btn gold grow" data-chyes>확인</button></div>`, (w) => { w.querySelector("[data-chyes]").onclick = () => { const lines = fn(); closeWin(); save(); render(); toast(lines, ""); }; });
    q("[data-chsell]", (el) => { const st = c.S.chicken.stores.find((x) => x.id === el.dataset.chsell); if (!st) return; const p = CH.sellPrice(c.S, st); confirm(`${st.name} 양수도`, `권리금 포함 약 <b class="gold">${won(p)}</b>에 넘겨요. 남은 창업대출 ${won(st.loan || 0)}은 바로 갚아요. 누적 순익 ${won(Math.round(st.cum))} + 양수도 ${won(p)} vs 투자 ${won(st.invested)}.`, () => CH.sellStore(c.S, st.id)); });
    q("[data-chclose]", (el) => { const st = c.S.chicken.stores.find((x) => x.id === el.dataset.chclose); if (!st) return; const cc = CH.closeCost(c.S, st); confirm(`${st.name} 폐점`, `가맹 계약 5년 안 폐점은 위약금 <b class="bad">${won(cc.pen)}</b>. ${cc.back >= 0 ? `원상복구비를 빼고 보증금 ${won(cc.back)}을 돌려받아요.` : `원상복구비까지 빼면 보증금으로 모자라 <b class="bad">${won(-cc.back)}</b>을 더 내요.`}${(st.loan || 0) > 0 ? ` 남은 창업대출 ${won(st.loan)}은 바로 갚아야 해요.` : ""} 양수도보다 거의 항상 손해예요.`, () => CH.closeStore(c.S, st.id)); });
  },
};
