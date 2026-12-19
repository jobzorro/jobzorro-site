// 해외 구매대행 화면(11-27, 1단계): 위에 운전자금·환불 준비금, 가운데에 주문 카드가 왼쪽에서 오른쪽으로 흘러가는 줄, 아래에 아이템·방식 단계·사람
import P, * as BY from "../engine/jobs/buying.js";
import { boardCard as undBoardCard } from "../und_ui.js"; // 11-30 커진 보드: 공통 '업의 이해도' 카드를 맨 위 요약 줄 아래(접힌 칸들 뒤)에

import { plain } from "../engine/extras.js";
import * as BZU from "./buying_biz_ui.js"; /* 12-17 사업형 상점·회사 상태 카드(스위치 BY_BIZ_ON) */ import { loanText } from "../ask_ui.js"; // 12-05 2차: 큰돈 확인 창 규칙
const A = BY.BY_BAL;
const esc = (t) => plain(String(t ?? "")).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m])); // 12-12 조력 칸(helpBox)·낮의 일 칸이 쓴다(전에는 없어서 조력자가 있으면 보드가 터질 수 있었다)
// 12-05 2차: '정리·내보내기' 단추 밑 글이 '늘리기·채용' 설명 그대로 나왔다(행동 설명이 한 벌뿐이라). 엔진이 실제로 하는 일로 바꿔 적는다. 막힌 이유가 나올 때는 그대로 둔다
const descAs = (c, html, id, text) => html.replace(`<div class="d">${c.esc(c.D.ACTIONS[id].desc)}</div>`, `<div class="d">${c.esc(text)}</div>`);
// 매입 단추에 적는 금액 · 확인 창 금액(엔진 by_buy 와 같은 식: 한 번 들이는 양과 지금 현금 가운데 작은 쪽)
const buyAmt = (S, it) => { const L = BY.lotOf(S, it), qty = Math.max(0, Math.min(L.qty, Math.floor(S.cash / L.each))); return { qty, cost: Math.round(qty * L.each) }; };
// 자리가 찼을 때 [고르기]로 내려가는 아이템(엔진 by_pick 과 같은 차례)
const pickOut = (B) => (B.items.length >= BY.slots(B) ? B.items.slice().sort(BY.copyOn() ? (a, b) => BY.trend(a) * BY.cpFee(a, B) - BY.trend(b) * BY.cpFee(b, B) || (a.stock || 0) - (b.stock || 0) : (a, b) => BY.trend(a) - BY.trend(b) || (a.stock || 0) - (b.stock || 0))[0] : null);
function css() {
  if (document.getElementById("by-css")) return;
  const st = document.createElement("style"); st.id = "by-css";
  st.textContent = `
.by-bank{display:flex;flex-direction:column;gap:7px;margin-top:6px}
.by-bar{height:10px;border-radius:6px;background:var(--line);overflow:hidden;display:flex}
.by-bar i{display:block;height:100%}.by-bar i.f{background:var(--green)}.by-bar i.t{background:var(--gold)}.by-bar i.r{background:var(--pink,#e58)}
.by-btns{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.by-btns .btn{padding:4px 8px;font-size:12px}
.by-flow{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:8px}
.by-col{min-width:0;border:1px solid var(--line);border-radius:10px;padding:4px 3px 5px;background:var(--panel2);min-height:92px}
.by-col h4{margin:0 0 4px;font-size:12px;font-weight:700;text-align:center;color:var(--muted);line-height:1.25;word-break:keep-all}
@media (max-width:370px){.by-col h4{min-height:30px;display:flex;align-items:center;justify-content:center}}
.by-col.in h4{color:var(--green)}
.by-c{border:1px solid var(--line);border-radius:7px;padding:3px 4px;margin-top:3px;font-size:12px;line-height:1.3;background:var(--panel,transparent);min-width:0}
.by-c b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:break-all;font-weight:600}
.by-go{display:flex;width:100%;gap:6px;align-items:center;text-align:left;background:none;border:0;color:inherit;font:inherit;font-size:12.5px;line-height:1.45;padding:0;margin-top:2px;min-height:40px;cursor:pointer}.by-go span{flex:1;min-width:0}.by-go i{font-style:normal;color:var(--muted);font-size:16px}
.by-c.q{border-style:dashed}.by-c.h{border-color:var(--red);color:var(--red)}.by-c.p{border-color:var(--green)}.by-c.o{border-color:var(--gold)}
.by-arrow{text-align:center;font-size:10.5px;color:var(--muted);margin-top:3px;letter-spacing:.5px}
.by-it{border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--panel2);margin-top:6px;min-width:0}
.by-it.dy{border-color:var(--red)}.by-it.cd{border-style:dashed}
.by-it .nm{font-weight:700;font-size:13.5px}.by-tg{font-size:12px;border-radius:99px;padding:0 7px;border:1px solid var(--line);color:var(--muted);margin-left:4px;white-space:nowrap}
.by-tg.r{border-color:var(--red);color:var(--red)}.by-tg.g{border-color:var(--gold);color:var(--gold)}
.by-st{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 10px;margin-top:5px;font-size:12px;color:var(--muted)}
.by-st b{color:var(--text,inherit);font-weight:600}
.by-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:8px}
.by-g div{border:1px solid var(--line);border-radius:10px;padding:6px 2px;text-align:center;font-size:12px;color:var(--muted);min-width:0}
.by-g div.on{border-color:var(--green);color:var(--green)}.by-g div.cur{border-color:var(--gold);color:var(--gold);font-weight:700}
.by-warn{border:1px solid var(--red);border-radius:10px;padding:7px 10px;font-size:12.5px;color:var(--red);margin-top:8px}
.by-cpl{margin-top:5px;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.by-cpl b{font-weight:600;color:var(--text,inherit)}.by-cpl.s1 b{color:var(--gold)}.by-cpl.s2 b{color:var(--red)}
.by-fold{padding:0}.by-fold>summary{list-style:none;cursor:pointer;padding:10px 12px;display:flex;gap:6px;align-items:baseline;min-width:0}.by-fold>summary::-webkit-details-marker{display:none}.by-fold>summary b{font-size:14px;white-space:nowrap}.by-fold>summary span{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}.by-fold>summary i{font-style:normal;color:var(--muted);font-size:12px}.by-fold[open]>summary i{transform:rotate(180deg)}.by-fold>.card{border:0;background:none;margin:0;padding:0 12px 10px;box-shadow:none}.by-fold>.card>h3{display:none}.by-one{font-size:12.5px;margin-top:5px;line-height:1.45}.by-sum{font-size:13px;line-height:1.5}.by-sum b.bad{color:var(--red)}.by-lock{display:inline-block;font-size:12px;color:var(--muted);border:1px dashed var(--line);border-radius:99px;padding:1px 8px;margin:4px 4px 0 0}.by-items{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted);margin-top:6px}.by-items b{color:var(--text,inherit)}.by-items b.ok{color:var(--green)}
.by-cells{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.by-cells i{width:14px;height:14px;border-radius:3px;background:var(--line)}.by-cells i.x{background:var(--red);opacity:.75}.by-day.on{border-color:var(--gold)}.by-road{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.by-road span{border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:2px 9px;font-size:12px}
.by-new{display:inline-block;font-size:12px;font-weight:800;padding:0 7px;border-radius:999px;background:var(--gold);color:#1a1208;vertical-align:middle}
.by-seg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:6px}.by-seg .btn{padding:6px 2px;font-size:12px;line-height:1.3;min-height:40px}.by-seg .btn.on{border-color:var(--gold);color:var(--gold);font-weight:700}.by-seg small{display:block;font-size:12px;font-weight:400;color:var(--muted)}.by-fee{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;font-size:12.5px;margin-top:4px}.by-fee b{text-align:right;font-weight:600}
.by-tg.cp0{border-color:var(--green);color:var(--green)}.by-tg.cp1{border-color:var(--gold);color:var(--gold)}.by-tg.cp2{border-color:var(--red);color:var(--red);font-weight:700}`;
  document.head.appendChild(st);
}
const mode3 = (B) => (B.mode || 0) >= 3;
const pct = (v) => Math.round(v * 100);
const rg = (a, f, unit = "") => { const x = f(a[0]), y = f(a[1]); return x === y ? `${x}${unit}` : `${x}~${y}${unit}`; }; // 흐리게 보이는 값은 범위로
const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표
// 12-06 가게 신선도 줄(BY_CHURN): 마지막 새 상품이 몇 달 전인가 · warn 달부터 경고 · red 달부터 빨간 글
const freshRow = (S, B) => { if (!BY.churnOn() || !B.items.length) return ""; const F = BY.BY_CHURN.fresh, W = BY.fWarn(), RD = BY.fRed(), a = BY.freshAge(S), cut = Math.round((1 - BY.freshMul(S)) * 100), left = Math.max(0, F.grace + 1 - a);
  return `<div class="by-one ${a >= RD ? "by-warn" : ""}" style="margin-top:6px">마지막 새 상품 <b class="${a >= RD ? "bad" : a >= W ? "gold" : "good"}">${a ? `${a}달 전` : "이번 달"}</b>${a >= RD ? ` · 단골이 다른 가게로 옮겨 간다 (문의 −${cut}%)` : a >= W ? ` · 손님이 줄기 시작했어요 (문의 −${cut}%)` : ` · ${left}달 뒤부터 손님이 줄어요`}</div>`; };
const stats = (S, it) => { const v = BY.seeOf(S, it); return `<div class="by-st"><span>마진 <b>×${rg(v.mg, (x) => x.toFixed(1))}</b></span><span>경쟁 <b>${rg(v.comp, pct, "%")}</b></span><span>반품률 <b>${rg(v.ret, pct, "%")}</b></span><span>인증 위험 <b>${rg(v.cert, pct, "%")}</b></span><span>유행 수명 <b>${rg(v.life, Math.round, "달")}</b></span></div>${v.und ? `<div class="tiny muted" style="margin-top:3px">${UTAG} 반품률 · 인증 위험이 정확히 보여요</div>` : ""}${v.eye ? `<div class="tiny muted" style="margin-top:3px"><span class="tag" style="font-size:12px">${esc(BY.helpName("by_eye", "조력자"))} 덕분</span> 유행 수명이 정확히 보여요</div>` : ""}`; };
// 11-28 2단계: 지금 켜진 조력(하세온·민도하·채지후)과 스승의 도움을 한 줄씩
const HELP_T = { by_ship: "두 달 걸리는 입금이 줄어요 · 통관이 멈추면 전화할 수 있어요", by_fee: "주문 수수료 +4% · 광고 효과 +25%", by_eye: "유행 수명이 정확히 보여요 · 규격 설명이 더 빨리 쌓여요" };
const helpBox = (S) => { const L = BY.helpers(S).map((k) => `<div class="tiny" style="margin-top:3px"><span class="tag" style="font-size:12px">조력 · ${esc(BY.helpName(k, "조력자"))}</span> ${HELP_T[k]}</div>`); if (BY.mentorMet(S)) L.push(`<div class="tiny" style="margin-top:3px"><span class="tag" style="font-size:12px">스승</span> 제품 인증 서류를 먼저 봐 줘요(판정 +15%p)</div>`); return L.length ? `<div style="margin-top:6px">${L.join("")}</div>` : ""; };

// 11-30 따라잡힘(스위치 BY_COPY_ON): 아이템 카드의 상태 꼬리표와 한 줄 · 후보의 신선도. 꺼져 있으면 빈 글
const cpTag = (it) => (BY.copyOn() ? `<span class="by-tg cp${BY.cpState(it)}">${BY.CP_N[BY.cpState(it)]}</span>` : "");
const cpLine = (it, B) => { if (!BY.copyOn()) return ""; const n = BY.sellers(it), d = BY.cpDrop3(it, B); return `<div class="by-cpl s${BY.cpState(it)}">따라 들어온 판매자 <b>${n}명</b> · 마진 지난 석 달 <b>${d < 0 ? `−${-d}%` : "그대로"}</b></div>`; };
// 12-12 낮의 일(buying_day.js): 회사를 다니면 못 간 낮과 놓친 돈, 나왔으면 낮에 받은 일과 본업 길. 이미 일어난 일만 적는다
const dayCard = (S, won) => { const L = BY.dayLine(S); if (!L) return ""; const B = S.buying;
  if (L.emp) { if (!L.n && !L.half) return ""; return `<div class="card by-day"><h3>못 간 낮 <small>회사 다니는 동안</small></h3><div class="kv"><div><div class="k">못 간 횟수</div><div class="v bad">${L.n}번</div></div><div><div class="k">놓친 돈</div><div class="v bad">${won(L.lost)}</div></div><div><div class="k">1년 새 반차</div><div class="v">${L.half}번</div></div></div>
    <div class="by-cells" aria-hidden="true">${"<i class=\"x\"></i>".repeat(Math.min(24, L.n))}</div><div class="tiny muted" style="margin-top:5px">세관·매장·박람회는 평일 낮에 열려요. 반차는 낼수록 팀장 눈치가 커져요.</div></div>`; }
  return `<div class="card by-day on"><h3>낮의 일 <small>본업</small></h3><div class="kv"><div><div class="k">낮에 받은 일</div><div class="v good">${L.got}번</div></div><div><div class="k">그 돈</div><div class="v good">${won(L.sum)}</div></div>${B.mode >= 4 ? `<div><div class="k">직접 도는 거래처</div><div class="v">${Math.min(B.dl || 0, BY.dealerSelf(S))}곳</div></div>` : ""}</div>
    ${L.names.length ? `<div class="by-road">${L.names.map((n, i) => `<span>${i + 1}. ${esc(n)}</span>`).join("")}</div>` : ""}${L.n ? `<div class="tiny muted" style="margin-top:5px">회사 다닐 때 못 간 낮은 ${L.n}번, ${won(L.lost)}이었어요.</div>` : ""}</div>`; };
// 12-16 주문 대행형 안의 작은 단계(단골 주문서 · 묶음 배송): 열린 것만 한 줄씩. 열린 달부터 두 달은 '새로' 꼬리표. 잠긴 것은 이름도 조건도 보이지 않는다
const subRow = (S, B) => { if (B.mode < 2) return ""; const nw = (k) => (BY.subNew(S, k) ? ' <span class="by-new">새로</span>' : ""), L = [];
  if (BY.subHas(B, "re")) L.push(`<div class="by-one"><b>${BY.SUB_N.re}</b>${nw("re")} · ${B.reN > 0 ? `단골 주문 <b class="good">${B.reN}건</b>이 견적 없이 확정으로 들어왔어요` : `이번 달은 단골 주문이 없어요(지난달 넣은 주문의 ${Math.round(BY.BY_SUB.re.rate * 100)}%가 단골 몫이에요)`}</div>`);
  if (BY.subHas(B, "bx")) L.push(`<div class="by-one"><b>${BY.SUB_N.bx}</b>${nw("bx")} · 주문 한 번에 약 ${BY.ordCap(S)}건 · 배송 안내 한 번에 ${BY.csCap(B)}건</div>`);
  return L.join(""); };
// 12-16 지나간 아이템 성적표: 내린 아이템만(끝난 뒤에만 적힌다). 최근 여덟 장, 접힌 채로. 한 장도 없으면 칸이 없다
const recBox = (S, B, won) => { const L = BY.recs(B); if (!L.length) return ""; const top = L.slice().sort((a, b) => b.p - a.p)[0], sg = (v) => `${v < 0 ? "−" : "+"}${won(Math.abs(Math.round(v)))}`;
  const one = (x) => `<div class="by-it"><div class="row"><span class="nm grow">${esc(x.nm)}<span class="by-tg">${esc(x.cat)}</span>${x.u > 1 ? `<span class="by-tg g">단가 ×${x.u}</span>` : ""}${x.adM ? (x.ad === 1 ? `<span class="by-tg cp0">신상 광고 · 잘 풀림</span>` : x.ad === 0 ? `<span class="by-tg">신상 광고 · 안 풀림</span>` : `<span class="by-tg">신상 광고 중에 내림</span>`) : ""}${x.ch >= 2 ? `<span class="by-tg g">같은 분야 ${x.ch}번째</span>` : ""}${x.why === "cert" ? `<span class="by-tg r">인증 문제로 내림</span>` : ""}</span></div>
    <div class="by-st"><span>판 기간 <b>${Math.max(1, x.t1 - x.t0)}달</b></span><span>판 건수 <b>${Math.round(x.n).toLocaleString("ko-KR")}건</b></span><span>남긴 돈 <b class="${x.p < 0 ? "bad" : "good"}">${sg(x.p)}</b></span><span>반품 <b>${Math.round(x.r)}건</b></span>${BY.copyOn() ? `<span>따라붙은 판매자 <b>${Math.round(x.cp)}곳</b></span>` : ""}${x.adC ? `<span>신상 광고비 <b>${won(x.adC)}</b></span>` : ""}${x.x >= 1 ? `<span>뗀 판매비용 <b>${won(Math.round(x.x))}</b></span>` : ""}</div></div>`;
  return `<details class="more" data-byrec="1"><summary>지나간 아이템 ${(B.recN || L.length).toLocaleString("ko-KR")}개${top && top.p > 0 ? ` · 가장 많이 남긴 것 ${esc(top.nm)}` : ""} ▾</summary><div class="more-b">${L.slice(0, 8).map(one).join("")}${L.length > 8 ? `<div class="tiny muted" style="margin-top:4px">최근 여덟 장만 보여요.</div>` : ""}</div></details>`; };
// 12-16 저녁 고가 품목(BY_HI) · 신상 광고(BY_NEWAD) · 판매비용(BY_FEE) 보임새
const hiTag = (it) => (BY.uOf(it) > 1 ? `<span class="by-tg g">단가 ×${BY.uOf(it)}</span>` : "");
const hiLine = (S, it, won, cand) => { if (BY.uOf(it) <= 1) return ""; const d = BY.hiDesc(it); return `<div class="by-one">한 건 물건값 <b class="gold">약 ${won(Math.round(BY.unitCost(S, it)))}</b>${cand ? ` · ${S.buying.mode >= 3 ? "한 번 들이면" : "한 달에"} 약 <b class="gold">${won(BY.hiNeed(S, it))}</b>이 묶여요` : ""}<div class="tiny muted">${d ? `${esc(d)}. ` : ""}건당 많이 남는 대신 주문이 적고, 파손·분쟁이 나면 크게 물어 줘요. 누적 실적은 한 건을 ${BY.hiOf(it).w}건으로 쳐요.</div></div>`; };
const adTag = (B, it) => { if (!BY.BY_NEWAD.on || (B.mode || 0) < 2) return ""; if (it.adR === 1) return `<span class="by-tg cp0">광고 뒤에도 찾아요</span>`; return BY.isNew(B, it) && BY.adLv(B, it) > 0 ? `<span class="by-tg g">신상 광고 중</span>` : ""; };
const adBox = (S, B, won) => { if (!BY.BY_NEWAD.on || B.mode < 2) return ""; const n = B.items.filter((it) => BY.isNew(B, it)).length, now = B.adN || 0;
  return `<div class="by-one" style="margin-top:8px"><b>신상에만 광고</b> · 새 아이템을 들이면 석 달만 걸고 저절로 꺼져요. 그동안은 광고 효과가 ${BY.BY_NEWAD.x}배예요.</div>
      <div class="by-seg">${[0, 1, 2, 3].map((v) => `<button class="btn sm ${v === now ? "on" : ""}" data-act="by_ad" data-arg="n${v}" aria-pressed="${v === now}">${v ? `${v}단계` : "끔"}<small>${v ? `신상 하나에 ${won(Math.round(BY.adNewCost(S, v)))}` : "0원"}</small></button>`).join("")}</div>
      <div class="tiny muted" style="margin-top:3px">${now ? (n ? `지금 광고가 걸린 신상 ${n}개${B.last?.adNew ? ` · 지난달 ${won(B.last.adNew)}` : ""}` : "지금은 신상이 없어서 돈이 안 나가요") : "아래의 늘 켜 두는 광고와 따로 움직여요"}</div>`; };
const feeBox = (B, won) => { const F = B.last?.fee; if (!BY.BY_FEE.on || !F?.length) return ""; return `<details class="more" data-byfee="1"><summary>지난달 판매비용 ${won(B.last.feeT)} ▾</summary><div class="more-b"><div class="by-fee">${F.map(([n, v]) => `<span>${esc(n)}</span><b>−${won(v)}</b>`).join("")}</div><div class="tiny muted" style="margin-top:4px">순이익은 이 돈을 빼고 남은 값이에요.</div></div></details>`; };
const overFund = (S, B, won) => (BY.BY_HI.on && B.mode >= 2 && BY.wcNeed(S) >= 500 * (S.pi || 1) ? `<button class="btn sm gold" data-act="by_fund" data-arg="w+500">운전자금 +500만</button>` : ""); // 고가 주문으로 권장액이 커지면 한 번에 넣는 단추
let EVEDEMO = false; // 12-16 저녁 시험 주소: #auto18-buying-byon-byeve(고가 후보 · 신상 광고 · 성적표 · 판매비용) · -byduty(세금 고지서 장면) · -bythinhi(여윳돈이 얇을 때 고가 고르기 물음)
function eveDemo(c) { EVEDEMO = true; const h = location.hash || ""; const sc = BY.eveTest(c.S, c.E.R(c.S), { thin: /-bythinhi\b/.test(h), duty: /-byduty\b/.test(h) }); if (sc) STGSC = sc; }
let THINDEMO = false; let SUBDEMO = false; // 12-16 시험 주소: #auto18-buying-byon-bysub1(단골 주문서가 막 열린 보드) · -bysub2(묶음 배송까지) · -byul 을 더 붙이면 해금 장면부터
function subDemo(c, n) { SUBDEMO = true; if (c.S.buying.mode < 2) return; if (/-byrec\b/.test(location.hash || "")) BY.recTest(c.S); STGSC = BY.subTest(c.S, n, /-byul\b/.test(location.hash || "")); }
let STGSC = null, STGDEMO = false; // 11-30 보드 두 가지 시험: #auto18-buying-bystg(시작 보드) · -byst3 직접 매입형 · -byst4 수입 유통사 · -byul 을 더 붙이면 해금 장면부터
function stgDemo(c, g) {
  const S = c.S, B = S.buying, R = c.E.R(S); STGDEMO = true; if (g < 3) return;
  Object.assign(B, { mode: g, up: { imp: true, wh: true, cert: true }, m3T: S.t - 26, done: Math.max(B.done, 2700), sold: 4300, rating: Math.max(B.rating, 4.3), dep: 600, staff: g >= 4 ? 3 : 1 }); B.upT = null;
  if (g >= 4) Object.assign(B, { g: { corp: true, cert: true, wh: true, deal: true }, proT: S.t - 5, renewT: S.t + 30, dl: 6, flt: 1800 });
  for (const it of B.items) if (BY.trend(it) > 0.3) { const L = BY.lotOf(S, it); it.stock = L.qty; it.cost = L.each; }
  STGSC = BY.stageTest(S, 2, /-byul\b/.test(location.hash || ""));
}
const OPENF = new Set(); // 11-30 커진 보드에서 펼쳐 둔 카드(다시 그려도 그대로)
// 12-06 아이템 회전 시험(#auto18-buying-bystg-byst3-byfresh5 · -byfresh8): 마지막 새 상품 n달 전 + 식은 재고 하나(유예 없음)
// 12-12 낮의 일 시험: #auto18-buying-byst3-byday(평일 낮 장면) · -byask(못 간 낮이 쌓인 장면) · -byst4-byroad(나온 뒤 · 본업 길)
let BZDEMO = false; function bzDemo(c) { BZDEMO = true; const h = location.hash || "", sc = BZU.demo(c.S, { offer: /-bybzoffer\b/.test(h), sold: /-bybzsold\b/.test(h) }); if (sc && sc.kind) STGSC = sc; } /* 12-17 시험 주소 -bybzdemo · -bybzoffer · -bybzsold(buying_biz_ui.js) */ let DAYDEMO = false;
function dayDemo(c, k) { const S = c.S, B = S.buying; DAYDEMO = true; B.dy = { n: 9, lost: 1840, got: 0, sum: 0, ask: 9, askN: 0, fs: 0, half: [S.t - 3], seen: {} };
  if (k === "road") { S.co.quit = true; S._fullFrom = S.t; Object.assign(B.dy, { got: 11, sum: 3260, fs: 4 }); }
  STGSC = BY.DAYX.demo[k](S); }
let FRDEMO = false;
function frDemo(c, n) { const S = c.S, B = S.buying; FRDEMO = true; if (!BY.churnOn() || !B.items.length) return; B.fresh = S.t - n; B.frW = n >= BY.fRed() ? 2 : 1; delete B.coldT; const it = B.items[0]; it.age = Math.max(it.age, it.life + 3); it.stock = Math.max(it.stock || 0, 24); it.cost = it.cost || BY.lotOf(S, it).each; it.dump = 1; }
let CPSC = null, CPDEMO = false; // 시험 주소(-bycpred)로 만든 장면: 보드를 그린 뒤 한 번 띄운다
// 11-30 따라잡힘 시험(#auto18-buying-bycopy): 처음 그릴 때 한 번, 아이템 둘을 새로 골라 첫째는 신선 · 둘째는 따라붙는 중, 후보는 신선 · 이미 파는 곳 섞어서. -bycpred 를 더 붙이면 레드오션 직전 장면부터
function cpDemo(c) {
  const S = c.S, B = S.buying, R = c.E.R(S); CPDEMO = true; if (B.mode < 2) return;
  B.items = []; P.act(S, R, "by_find"); P.act(S, R, "by_pick", "0"); P.act(S, R, "by_find"); P.act(S, R, "by_pick", "1"); P.act(S, R, "by_find");
  const [a, b] = B.items; a.cp = 0; a.age = 4; a.cpH = [1, 1, 1, 1]; b.cp = 3.4; b.hot = 4; b.age = 9; b.cpH = [0.94, 0.85, 0.76, BY.cpFee(b, B)];
  B.cands.forEach((it, i) => { it.cp = [0, 2, 5][i] ?? 0; });
  if (/-bycpred\b/.test(location.hash || "")) { b.cp = 6.3; b.cpH = [0.72, 0.6, 0.5, BY.cpFee(b, B)]; b.cpW = 1; b.pfH = [14, 12, 11].map((v) => Math.round(v * (S.pi || 1))); S._byEv = { id: "copy", it: b.id }; CPSC = BY.copyScene(S, b); if (/-bycppoor\b/.test(location.hash || "")) S.cash = Math.floor((S._byEv.cost || 30) / 2); } // 11-30 -bycppoor: 현금이 모자라 "돈 들여" 선택지가 흐린 모습
}
const cpCand = (it) => { if (!BY.copyOn()) return ""; const n = BY.sellers(it); return n ? `<span class="by-tg cp${n >= 3 ? 1 : 0}">이미 ${n}곳이 팔아요</span>` : `<span class="by-tg cp0">아직 아무도 안 팔아요</span>`; };

export default {
  key: "buying",
  icons: { by_find: "search", by_pick: "spark", by_post: "pen", by_reg: "brief", by_fund: "coin", by_quote: "msg", by_order: "coin", by_cs: "msg", by_book: "chart", by_ad: "mega", by_hire: "users", by_care: "heart", by_up: "bld", by_buy: "door", by_smug: "door", by_gate: "bld", by_sales: "users" },
  bg: "online", sjBg: "online", fullBg: "dealing",
  tile: (S) => (S.buying.mode >= 4 ? `수입 유통사 · 거래처 ${S.buying.dl}곳` : S.buying.mode >= 2 ? `${BY.LV_N[S.buying.mode]} · 진행 ${BY.inflight(S.buying)}건` : `비교 글 ${S.buying.postN}편`),
  side: (S) => `구매대행 · ${BY.LV_N[S.buying.mode]}`,
  quick: (S) => { const B = S.buying; return B.mode < 2 ? (B.postN >= A.postNeed && B.regN < 3 ? "by_reg" : "by_post") : B.staff && B.care < BY.careNeed(B) ? "by_care" : B.q.length ? "by_order" : BY.inqAll(B) >= 1 ? "by_quote" : B.csN < BY.csNeed(B) ? "by_cs" : !B.bk ? "by_book" : "by_post"; },
  defaultArg: (S, id) => (id === "by_fund" ? "w+100" : id === "by_pick" ? "0" : undefined),
  cine: { by_first: ["online", "구매대행"], by_m40: ["online", "구매대행"], by_shop: ["dealing", "구매대행"], by_co: ["dealing", "구매대행"], by_end_co: ["dealing", "구매대행 엔딩"], by_end_solo: ["online", "구매대행 엔딩"], by_end_lost: ["online", "구매대행 엔딩"] },
  auto(c) { // 시험 주소(#auto18-buying-byon): 주문 대행형 보드가 바로 보이게 꾸민다
    const S = c.S, B = S.buying, R = c.E.R(S); S.cash += 1500; Object.assign(B, { postN: 12, posts: 12, regN: 3, regT: null, mode: 2, wc: 600, rsv: 40, done: 60, best: 25, best3: 25 });
    P.act(S, R, "by_find"); P.act(S, R, "by_pick", "0"); P.act(S, R, "by_find"); P.act(S, R, "by_pick", "1"); P.monthStart(S, R); P.act(S, R, "by_quote"); P.act(S, R, "by_order");
    B.orders.forEach((o, i) => { if (i % 3 === 1) { o.t = S.t - 1; o.due = S.t + 1; } else if (i % 3 === 2) { o.t = S.t - 1; o.due = S.t; } }); P.monthStart(S, R); P.act(S, R, "by_find");
  },
  // 12-05 2차 확인 창 규칙(ask_ui.js · ui.js doAct 가 행동 전에 부른다): 100만 이상이 한 번에 나가는 일(매입 · 창고 · 인증 · 관문 · 거래처)과 되돌릴 수 없는 일(직원 내보내기 · 거래처 정리 · 자리가 찼을 때 고르기). 금액은 엔진 act 와 같은 식
  ask(c, id, arg) {
    const { S, won } = c, B = S.buying, Pi = S.pi || 1, G = A.gate, M = Math.round;
    if (id === "by_hire" && arg === "-") { const w = M(A.staff.wage[B.mode - 1] * Pi); return { title: "직원 한 명을 내보낼까요?", cost: w, costNote: "한 달 치 월급을 더 줘요", lose: `직원 1명(남는 사람 ${Math.max(0, B.staff - 1)}명) · 맡던 견적·문의 ${A.staff.cover}건`, irreversible: true, danger: true, yes: "내보낸다" }; }
    if (id === "by_hire") return { title: "응대 직원을 채용할까요?", cost: M(A.staff.hire * Pi), costNote: "채용비", monthly: `월급 ${won(M(A.staff.wage[B.mode - 1] * Pi))}(1인)`, yes: "채용하기" };
    if (id === "by_sales" && arg === "-") { const one = Math.min(B.flt, M(A.m4.flt * Pi)), back = M(one * A.m4.back); return { title: "거래처 한 곳을 정리할까요?", desc: "계약을 끝내고 남은 물건을 되가져와요.", back: `묶인 물량 ${won(back)}`, lose: `거래처 1곳(남는 곳 ${Math.max(0, B.dl - 1)}곳) · 물량 손실 ${won(one - back)}`, irreversible: true, danger: true, yes: "정리한다" }; }
    if (id === "by_sales") return { title: "거래처를 한 곳 늘릴까요?", desc: "성사되면 그 매장에 넣을 첫 물량 값이 묶여요. 못 넣으면 돈은 안 나가요.", cost: M(A.m4.flt * Pi), costNote: "성사되면 묶이는 첫 물량", yes: "제안하러 간다" };
    if (id === "by_up") { const k = BY.UPS[BY.upStep(B)]?.[0];
      if (k === "imp" && BY.upThin(S)) { const inv = M(S.invest || 0); return { must: true, title: "직접 매입 준비를 시작할까요?", desc: "직접 매입은 재고에 내 돈이 먼저 묶여요. 물건이 팔려야 돈이 돌아오고, 창고 월세는 그사이에도 나가요.", cost: M(A.m3.imp * Pi), costNote: "수입 신고 비용", rows: [["지금 통장", won(M(S.cash))], ...(inv > 0 ? [["투자해 둔 돈", won(inv)]] : [])], note: "지금 가진 돈으로는 들여온 물건이 한 번 안 팔리면 버티기 빠듯해요.", yes: "그래도 준비한다", no: "조금 더 모은다" }; } // 12-16 여윳돈이 얇으면 한 번 묻는다(BY_THIN). 조건 숫자는 적지 않는다
      if (k === "wh") { const dep = M(A.m3.dep * Pi), fit = M(A.m3.fit * Pi); return { title: "창고를 계약할까요?", cost: dep + fit, costNote: `보증금 ${won(dep)} · 선반 ${won(fit)}`, monthly: `월세 ${won(M(A.m3.rent * Pi))}`, yes: "계약하기" }; }
      if (k === "cert") return { title: "인증을 받을까요?", cost: M(A.m3.cert * Pi), costNote: "인증 비용", note: "인증이 끝나면 직접 매입형이 돼요. 재고를 들여와 팔아요.", yes: "인증 받기" };
      return { cost: M(A.m3.imp * Pi), title: "수입 신고를 넣을까요?", costNote: "신고 비용", yes: "신고하기" }; }
    if (id === "by_buy") { const it = B.items.filter((x) => (arg ? x.id === arg : true) && BY.trend(x) > 0.3).sort((a, b) => (a.stock || 0) / Math.max(1, BY.demandOf(S, a)) - (b.stock || 0) / Math.max(1, BY.demandOf(S, b)))[0]; if (!it) return null;
      const q = buyAmt(S, it), left = M(it.life - it.age); return { title: `${it.n} 재고를 들일까요?`, cost: q.cost, costNote: `${q.qty}개`, note: `${left <= 6 ? `유행이 ${Math.max(0, left)}달쯤 남았어요. ` : ""}안 팔린 재고는 내 손실이에요.`, yes: "매입하기" }; }
    if (id === "by_smug") return { title: "내 이름으로 들여올까요?", cost: M(A.smug.cost * Pi), costNote: "물건값", note: `정식 수입이 아니에요. 걸리면 벌금 약 ${won(M(A.smug.fine * Pi))}을 물고 등록까지 잃을 수 있어요.`, danger: true, yes: "들여온다" };
    if (id === "by_gate") { const k = BY.GATES[BY.gateStep(B)]?.[0];
      if (k === "corp") return { title: "법인 등록을 넣을까요?", cost: M(G.corpCost * Pi), costNote: "등록 비용", yes: "등록하기" };
      if (k === "cert") return { title: "제품 인증을 받을까요?", cost: M(G.cert * Pi), costNote: "인증 비용", note: "서류 보완 요청이 나오면 35%만 나가고 다시 넣어야 해요.", yes: "인증 받기" };
      if (k === "wh") { const dep = M((G.dep - A.m3.dep) * Pi), flt = M(G.flt * Pi), tot = dep + flt; return { title: "큰 창고를 계약하고 첫 물량을 들일까요?", cost: tot, costNote: `보증금 추가 ${won(dep)} · 첫 물량 ${won(flt)}`, monthly: `월세 ${won(M(G.rent * Pi))}`, loan: loanText(c, tot), yes: "계약하기" }; }
      if (k === "deal") return { title: "공급 계약을 맺으러 갈까요?", cost: M(G.trip * Pi), costNote: "출장비", note: `계약이 안 되면 출장비만 나가고 ${G.retry}달 뒤에 다시 만나요.`, yes: "출장 간다" };
      return null; }
    if (id === "by_pick") { const out = pickOut(B), it = B.cands[+(arg ?? 0)]; if (!it) return null;
      if (BY.hiThin(S, it)) { const inv = M(S.invest || 0), ov = out ? M((out.stock || 0) * (out.cost || 0)) : 0; return { must: true, title: `${c.jo(it.n, "을", "를")} 고를까요?`, desc: `한 건 물건값이 약 ${won(M(BY.unitCost(S, it)))}이에요. ${mode3(B) ? "재고를 들이는 값" : "주문마다 내 돈"}이 먼저 나가요.`, rows: [[mode3(B) ? "한 번 들이는 값" : "한 달에 묶이는 돈", `약 ${won(BY.hiNeed(S, it))}`], ["지금 통장", won(M(S.cash))], ...(mode3(B) ? (inv > 0 ? [["투자해 둔 돈", won(inv)]] : []) : [["운전자금", won(M(B.wc))]])], ...(out ? { lose: `${out.n}${out.stock ? ` · 남은 재고 ${out.stock}개(약 ${won(ov)})는 버려요` : ""}`, irreversible: true } : {}), note: "지금 가진 돈으로는 주문이 몰리는 달에 다 못 넣을 수 있어요.", yes: "그래도 고른다", no: "다른 것을 본다" }; } // 12-16 저녁: 고가 품목을 여윳돈이 얇을 때 고르면 한 번 묻는다(BY_HI.thin)
      if (!out) return null; const v = M((out.stock || 0) * (out.cost || 0));
      return { title: `${c.jo(out.n, "을", "를")} 내리고 바꿀까요?`, desc: `자리가 차 있어요. ${c.jo(`'${it.n}'`, "을", "를")} 올리면 가장 식은 아이템이 내려가요.`, lose: `${out.n}${out.stock ? ` · 남은 재고 ${out.stock}개(약 ${won(v)})는 버려요` : ""}`, irreversible: true, yes: "바꾼다" }; }
    return null;
  },
  bind(c) { if (typeof document !== "undefined") document.querySelectorAll("details[data-byf]").forEach((el) => el.addEventListener("toggle", () => { if (el.open) OPENF.add(el.dataset.byf); else OPENF.delete(el.dataset.byf); }));
    if (typeof document !== "undefined") document.querySelectorAll("[data-bygo]").forEach((el) => el.addEventListener("click", () => { const d = document.querySelector(`details[data-byf="${el.dataset.bygo}"]`); if (!d) return; d.open = true; OPENF.add(el.dataset.bygo); d.scrollIntoView({ behavior: "smooth", block: "start" }); })); // 12-05 할 일 줄 → 그 칸 펴기
    if (STGSC && c.E.openScene) { const sc = STGSC; STGSC = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } // 시험 주소 -byul: 해금 장면
    if (CPSC && c.E.openScene) { const sc = CPSC; CPSC = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } BZU.bind(c); /* 12-17 사업형 손보기·채널·넘기기 */ }, // 시험 주소 -bycpred: 레드오션 직전 장면
  page(c) {
    css();
    if (!CPDEMO && BY.copyOn() && typeof location !== "undefined" && /^#auto\d+.*buying.*bycopy/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) cpDemo(c); // 자동 진행이 끝난 뒤 처음 그릴 때
    if (!STGDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*(bystg|-byst\d)/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) stgDemo(c, +((/-byst(\d)/.exec(location.hash) || [])[1] || 0));
    if (!SUBDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*-bysub(\d)/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) subDemo(c, +/-bysub(\d)/.exec(location.hash)[1]);
    if (!EVEDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*-by(eve|duty|thinhi)\b/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) eveDemo(c);
    if (!THINDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*-bythin\b/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) { THINDEMO = true; BY.thinTest(c.S); } // 12-16 시험 주소 -bythin: 문턱은 넘었고 여윳돈이 얇은 보드('직접 매입 준비'를 누르면 물음)
    if (!DAYDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*-by(day|ask|road)/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) dayDemo(c, /-by(day|ask|road)/.exec(location.hash)[1]);
    if (STGDEMO && !FRDEMO && typeof location !== "undefined" && /-byfresh(\d+)/.test(location.hash || "")) frDemo(c, +/-byfresh(\d+)/.exec(location.hash)[1]); if (!BZDEMO && typeof location !== "undefined" && /^#auto\d+.*buying.*-bybz(demo|offer|sold)/.test(location.hash || "") && c.S.t >= +(/^#auto(\d+)/.exec(location.hash)[1])) bzDemo(c); /* 12-17 사업형 시험(보드 단계 시험 뒤에) */ // 12-06 회전 시험(직접 매입형 시험 뒤에)
    const { S, won, esc, actRow, boardHead, meter } = c, B = S.buying, L = B.last, Pi = S.pi || 1, mode = B.mode;
    const tied = BY.tied(B), wcAll = B.wc + tied, wcNeed = BY.wcNeed(S), rNeed = BY.rsvNeed(S), each = BY.orderCost(S), fxd = B.fx0 ? (B.fx / B.fx0 - 1) * 100 : 0;
    const head = `${boardHead("buying")}<div class="card"><h3>해외 구매대행 <small>${BY.LV_N[mode]}</small></h3>
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">이번 달 주문</div><div class="v">${B.mOrd || 0}건</div></div><div><div class="k">별점</div><div class="v">★${B.rating.toFixed(2)}</div></div><div><div class="k">환율</div><div class="v ${fxd > 0.5 ? "bad" : fxd < -0.5 ? "good" : ""}">${B.fx.toFixed(2)}${Math.abs(fxd) >= 0.5 ? (fxd > 0 ? " ▲" : " ▼") : ""}</div></div></div>
      ${B.haltT > S.t ? `<div class="by-warn">판매 정지 중이에요(${B.haltT - S.t}달 남음). 견적·재고 판매가 멈추고 거래처 납품은 절반이에요.</div>` : ""}
      <div class="tiny muted" style="margin-top:6px">${mode === 1 ? "지금은 <b>소개형</b>이에요. 비교 글에서 해외 상점으로 이어 주고 소개비를 받아요. 묶이는 돈이 없어요." : `주문 한 건마다 날짜가 셋이에요. <b class="gold">주문 → 배송 → 입금.</b> 그 사이 건당 ${won(each)}이 2~6주 묶여요. 주문이 늘수록 통장이 먼저 비어요.`}</div></div>`;
    // 통장: 운전자금(쓸 수 있는 돈 + 묶인 돈) · 환불 준비금
    const wmax = Math.max(wcAll, wcNeed, 1), bank = mode >= 2 || B.regN >= 3 || wcAll > 0 ? `<div class="card"><h3>구매대행 통장 <small>현금 ${won(S.cash)}</small></h3><div class="by-bank">
      <div><div class="row"><b class="small">운전자금</b><span class="grow"></span><span class="small"><span class="good">쓸 수 있는 ${won(B.wc)}</span> · <span class="gold">묶인 ${won(tied)}</span></span></div>
        <div class="by-bar"><i class="t" style="width:${tied / wmax * 100}%"></i><i class="f" style="width:${B.wc / wmax * 100}%"></i></div>
        <div class="tiny muted" style="margin-top:2px">지금 넣을 수 있는 주문 ${Math.max(0, Math.floor(B.wc / each))}건 · 권장 ${won(wcNeed)}</div></div>
      <div><div class="row"><b class="small">환불 준비금</b><span class="grow"></span><span class="small ${B.rsv < rNeed * 0.6 && BY.inflight(B) ? "bad" : ""}">${won(B.rsv)}</span></div>
        <div class="by-bar"><i class="r" style="width:${Math.min(100, B.rsv / Math.max(rNeed, 1) * 100)}%"></i></div>
        <div class="tiny muted" style="margin-top:2px">반품이 오면 여기서 먼저 돌려줘요. 모자라면 환불이 늦어 신고가 들어와요 · 권장 ${won(rNeed)}</div></div></div>
      <div class="by-btns"><button class="btn sm gold" data-act="by_fund" data-arg="w+100">운전자금 +100만</button>${overFund(S, B, won)}<button class="btn sm" data-act="by_fund" data-arg="w-100">−100만</button><button class="btn sm gold" data-act="by_fund" data-arg="r+30">준비금 +30만</button><button class="btn sm" data-act="by_fund" data-arg="r-30">−30만</button></div>
      ${B.dry || (mode >= 2 && B.q.length && B.wc < BY.qMin(S)) ? `<div class="by-warn">운전자금이 바닥났어요. 확정된 견적 ${BY.quoted(B)}건을 넣지 못하고 있어요.</div>` : ""}</div>` : "";
    // 주문이 흘러가는 줄
    const card = (cls, nm, sub) => `<div class="by-c ${cls}"><b>${esc(nm)}</b>${esc(sub)}</div>`;
    const cols = [[], [], [], [], []], nmOf = (id) => B.items.find((x) => x.id === id)?.n || "주문";
    for (const it of B.items) if ((it.inq || 0) > 0) cols[0].push(card("q", it.n, `문의 ${it.inq}건`));
    for (const q of B.q) cols[0].push(card(q.t < S.t ? "h" : "o", nmOf(q.it), `${q.re ? "단골" : "확정"} ${q.n}건${q.t < S.t ? " · 기한 임박" : ""}`));
    for (const o of B.orders) cols[BY.colOf(S, o)].push(card(o.hold ? "h" : o.kind ? "q" : "", o.nm, o.kind ? `${won(o.out)} 대기` : `${o.n}건 · ${won(o.out)}`));
    if (L?.paidN) cols[4].push(card("p", "지난달 입금", `${L.paidN}건 · 수수료 ${won(L.paidFee)}`)); if (L?.retN) cols[4].push(card("h", "반품", `${L.retN}건`));
    const CN = ["견적", "주문·<wbr>통관", "배송", "확정·<wbr>정산", "입금"]; // 12-05 좁은 화면(360)에서는 두 줄로(전에는 "주문·…"로 잘렸다)
    const flow = mode >= 2 ? `<div class="sec">주문이 흘러가는 줄 <span class="muted small">· 진행 ${BY.inflight(B)}건</span></div>
      <div class="by-flow">${cols.map((x, i) => `<div class="by-col ${i === 4 ? "in" : ""}"><h4>${CN[i]}</h4>${x.slice(0, 5).join("") || `<div class="tiny muted" style="text-align:center;margin-top:14px">–</div>`}${x.length > 5 ? `<div class="tiny muted" style="text-align:center">+${x.length - 5}</div>` : ""}</div>`).join("")}</div>
      <div class="by-arrow">내 돈이 나감 → → → 2~6주 → → → 돌아옴</div>${subRow(S, B)}${feeBox(B, won)}
      <div class="acts" style="padding:0;margin-top:8px">${actRow("by_quote")}${actRow("by_order")}${actRow("by_cs", undefined, `배송 안내·문의 답하기 (${B.csN}/${Math.max(BY.csNeed(B), 0)})`)}${actRow("by_book", undefined, B.bk ? "정산 대조·장부 (이번 달 끝)" : "정산 대조·장부")}</div>` : "";
    // 아이템
    const item = (it) => { const tr = BY.trend(it), left = Math.round(it.life - it.age), dying = BY.churnOn() ? it.age >= 3 && (tr < 0.6 || left <= 2) : left <= 6; /* 12-06 QA: 막 고른(오르는 중) 아이템은 빼기 */ /* 12-06 수명이 짧아져 유행 60% 아래부터 빨갛게 */ return `<div class="by-it ${dying ? "dy" : ""}"><div class="row"><span class="nm grow">${esc(it.n)}<span class="by-tg">${esc(it.cat)}</span>${hiTag(it)}${cpTag(it)}${adTag(B, it)}${dying ? `<span class="by-tg r">${left > 0 ? `유행 ${left}달 남음` : "유행 끝"}</span>` : ""}${it.stock > 0 ? `<span class="by-tg ${BY.coldOf(B, it, S.t) ? "r" : "g"}">${BY.coldOf(B, it, S.t) ? "식은 재고" : "재고"} ${it.stock}개</span>` : ""}</span>${mode >= 3 ? `<button class="btn sm gold" data-act="by_buy" data-arg="${it.id}">매입${tr > 0.3 && buyAmt(S, it).cost > 0 ? ` 약 ${won(buyAmt(S, it).cost)}` : ""} ⚡1</button>` : ""}</div>
      <div class="row" style="margin-top:4px"><span class="tiny muted">유행</span><div class="grow">${meter(tr, 1, dying ? "var(--red)" : "var(--gold)")}</div></div>${cpLine(it, B)}${hiLine(S, it, won)}${stats(S, it)}</div>`; };
    const U = BY.undFx(S); // 11-28 업의 이해도 효과(스위치가 꺼져 있으면 예전 그대로)
    const cand = (it, i) => `<div class="by-it cd"><div class="row"><span class="nm grow">${esc(it.n)}<span class="by-tg">${esc(it.cat)}</span>${hiTag(it)}${cpCand(it)}</span><button class="btn sm gold" data-act="by_pick" data-arg="${i}">고르기</button></div>${hiLine(S, it, won, 1)}${stats(S, it)}${U.entry && BY.newCat(S, it) ? `<div class="tiny muted" style="margin-top:3px">${UTAG} 새 분야 · 규격 설명 ${BY.BY_UND.spec0}에서 시작</div>` : ""}</div>`;
    const specs = Object.entries(B.spec || {}).filter(([, v]) => v >= 1).map(([k, v]) => `<span class="by-tg">${esc(k)} 규격 설명 ${Math.round(v)}</span>`).join("");
    const items = `<div class="card"><h3>아이템 <small>${B.items.length}/${BY.slots(B)}개</small></h3>
      <div class="tiny muted">${BY.copyOn() ? "잘 팔리면 따라 파는 곳이 붙어 마진이 깎여요. 갈아타거나 규격 설명·인증으로 버텨요." : (BY.churnOn() ? "유행은 몇 달이면 바뀌어요. 새 상품을 들이지 않으면 손님이 다른 가게로 가요. 한 분야로 좁히면 규격 설명이 쌓여 반품이 줄어요." : "유행에는 수명이 있어요. 식기 전에 다음 아이템을 찾아 둬요. 한 분야로 좁히면 규격 설명이 쌓여 반품이 줄어요.")}</div>
      ${freshRow(S, B)}${B.items.map(item).join("") || `<div class="tiny muted" style="margin-top:6px">아직 고른 아이템이 없어요.</div>`}${specs ? `<div style="margin-top:6px">${specs}</div>` : ""}${helpBox(S)}
      ${B.cands.length ? `<div class="sec" style="margin-top:10px">후보 셋 <span class="muted small">· 숫자 ${Math.round(S.st.num || 0)}${(S.st.num || 0) < 90 ? " (높을수록 정확히 보여요)" : ""}</span></div>${B.cands.map(cand).join("")}${U.on && !U.see ? (BY.STG_ON() ? `<span class="by-lock">🔒 정확한 반품률·인증 위험 · 이해도 숙련</span>` : `<div class="tiny muted" style="margin-top:4px;opacity:.7">잠김 · 업의 이해도 숙련(300점)부터 반품률과 인증 위험이 정확히 보여요. 지금 ${Math.round(U.v).toLocaleString()}점</div>`) : ""}${B.items.length >= BY.slots(B) ? `<div class="tiny muted" style="margin-top:4px">자리가 찼어요. 고르면 가장 ${BY.copyOn() ? "식었거나 따라잡힌" : "식은"} 아이템과 바뀌어요.</div>` : ""}` : ""}
      <div class="acts" style="padding:0;margin-top:8px">${actRow("by_find")}${actRow("by_post", undefined, `비교 글 쓰기 (${B.postN}편)`)}</div>${recBox(S, B, won)}</div>`;
    // 방식 네 단계
    const us = BY.upStep(B), gs = BY.gateStep(B);
    const next = mode === 1 ? `<div class="tiny" style="margin-top:6px"><b>주문 대행형으로</b> · 비교 글 ${Math.min(B.postN, A.postNeed)}/${A.postNeed}편 → 등록 세 가지 ${B.regN}/3${B.regT != null ? " (처리 중)" : ""} → 운전자금 ${won(A.wc0 * Pi)}</div>
        <div class="by-g" style="grid-template-columns:repeat(3,minmax(0,1fr))">${BY.REGS.map(([, n], i) => `<div class="${i < B.regN ? "on" : i === B.regN ? "cur" : ""}">${i < B.regN ? "✓ " : ""}${n} 등록</div>`).join("")}</div><div class="acts" style="padding:0;margin-top:6px">${actRow("by_reg")}</div>`
      : mode === 2 ? `<div class="tiny" style="margin-top:6px"><b>직접 매입형으로</b> · 누적 ${B.done}/${A.m3.need}건, 별점 ${A.m3.star} 이상. 그다음 수입 신고 → 창고 → 인증${B.upT != null ? " (신고 처리 중)" : ""}</div>
        <div class="by-g" style="grid-template-columns:repeat(3,minmax(0,1fr))">${BY.UPS.map(([k, n], i) => `<div class="${B.up[k] ? "on" : i === us ? "cur" : ""}">${B.up[k] ? "✓ " : ""}${n}</div>`).join("")}</div><div class="acts" style="padding:0;margin-top:6px">${actRow("by_up", undefined, us >= 0 ? `직접 매입 준비: ${BY.UPS[us][1]}` : undefined)}</div>
        <div class="tiny muted" style="margin-top:6px">개인 통관으로 재고를 쌓는 것은 구매대행이 아니에요. 할 수는 있지만 걸리면 큰돈을 물고 등록까지 잃을 수 있어요.</div><div class="acts" style="padding:0;margin-top:4px">${actRow("by_smug")}</div>`
      : mode === 3 ? `<div class="tiny" style="margin-top:6px"><b>본업화 관문 ${gs < 0 ? "모두 통과" : `${gs + 1}/4`}</b>${gs >= 0 ? ` · ${BY.GATES[gs][1]}: ${esc(BY.GATES[gs][2])}${BY.GATES[gs][0] === "corp" ? ` (${B.corpN}/${A.gate.corpN}${B.corpT != null ? " · 처리 중, 그동안 판매 −40%" : ""})` : ""}` : ""}</div>
        <div class="by-g">${BY.GATES.map(([k, n], i) => `<div class="${B.g[k] ? "on" : i === gs ? "cur" : ""}">${B.g[k] ? "✓ " : ""}${n}</div>`).join("")}</div><div class="acts" style="padding:0;margin-top:6px">${actRow("by_gate", undefined, gs >= 0 ? `관문 풀기: ${BY.GATES[gs][1]}` : undefined)}</div>`
      : `<div class="kv" style="margin-top:6px"><div><div class="k">거래처</div><div class="v">${B.dl}/${BY.dealerCap(S)}곳</div></div><div><div class="k">직원이 맡는 곳</div><div class="v ${B.dl > BY.dealerSelf(S) + B.staff * A.m4.team ? "bad" : "good"}">${Math.min(B.dl, BY.dealerSelf(S) + B.staff * A.m4.team)}곳</div></div><div><div class="k">묶인 물량</div><div class="v">${won(B.flt)}</div></div></div>
        <div class="tiny muted" style="margin-top:4px">직원 한 명이 거래처 ${A.m4.team}곳을 맡아요. ${S.co.quit || S.co.fired ? "" : `회사를 다니는 동안에는 거래처 ${A.m4.cap[0]}곳이 한계예요(그만두면 ${A.m4.cap[1]}곳).`}</div><div class="acts" style="padding:0;margin-top:6px">${actRow("by_sales")}${B.dl > 0 ? descAs(c, actRow("by_sales", "-", "거래처 한 곳 정리(계약 종료)"), "by_sales", `묶인 물량의 ${Math.round(A.m4.back * 100)}%만 돌려받고 거래처가 한 곳 줄어요`) : ""}</div>`;
    const stage = `<div class="card"><h3>방식 <small>${mode}/4단계</small></h3><div class="by-g">${[1, 2, 3, 4].map((m) => `<div class="${m < mode ? "on" : m === mode ? "cur" : ""}">${m < mode ? "✓ " : ""}${BY.LV_N[m]}</div>`).join("")}</div>${next}</div>`;
    // 사람·광고
    const people = mode >= 2 ? `<div class="card"><h3>사람과 광고 <small>직원 ${B.staff}/${BY.staffCap(B)}명</small></h3>
      <div class="kv"><div><div class="k">사람 챙기기</div><div class="v ${B.care >= BY.careNeed(B) ? "good" : "bad"}">${B.care}/${BY.careNeed(B)}</div></div><div><div class="k">월급(1인)</div><div class="v">${won(A.staff.wage[mode - 1] * Pi)}</div></div><div><div class="k">${BY.BY_NEWAD.on ? "늘 켜 둔 광고" : "광고"}</div><div class="v">${B.ad || 0}단계</div></div></div>
      <div class="tiny muted" style="margin-top:4px">직원 한 명이 견적·문의 ${A.staff.cover}건을 맡아요. 한 명에 '사람 챙기기' 행동력 0.5가 들어요. 광고는 문의를 늘리지만 운전자금이 더 빨리 말라요.</div>${adBox(S, B, won)}
      <div class="acts" style="padding:0;margin-top:6px">${B.staff ? actRow("by_care") : ""}${actRow("by_hire", undefined, "응대 직원 채용")}${B.staff ? descAs(c, actRow("by_hire", "-", "직원 한 명 내보내기"), "by_hire", `한 달 치 월급 ${won(A.staff.wage[mode - 1] * Pi)}을 더 주고 보내요. 맡던 견적·문의 ${A.staff.cover}건은 내 몫이 돼요`) : ""}${actRow("by_ad", undefined, `${BY.BY_NEWAD.on ? "늘 켜 두는 광고" : "광고 단계 바꾸기"} (지금 ${B.ad || 0} · 월 ${won(A.ad[B.ad || 0] * Pi)})`)}</div></div>` : "";
    if (BY.STG_ON()) { // ── 11-30 보드 두 가지(스위치 BY_STAGE_ON): 시작 보드(소개형 · 주문 대행형) → 커진 보드(직접 매입형부터). 끈 상태는 아래 예전 보드 그대로 ──
      const g = BY.stageOf(S) >= 2 && mode >= 3 ? 2 : 1, todo = (P.todos(S) || []).slice(0, g === 2 ? 2 : 3);
      const fold = (k, sum, sub, body) => (body ? `<details class="card by-fold" data-byf="${k}"${OPENF.has(k) ? " open" : ""}><summary><b>${sum}</b><span>${sub}</span><i>▾</i></summary>${body}</details>` : "");
      const todoS = todo.length ? todo.map((x) => `<div class="by-one">${x.lv >= 2 ? "❗" : "·"} ${esc(x.text.replace(/^구매대행: /, ""))}</div>`).join("") : `<div class="by-one muted">급한 일은 없어요.</div>`;
      const wcRow = mode >= 2 || B.regN >= 3 || wcAll > 0 ? `<div class="by-one">운전자금 <b class="good">${won(B.wc)}</b> · 묶인 <b class="gold">${won(tied)}</b> · 준비금 <b>${won(B.rsv)}</b></div><div class="by-bar" style="margin-top:4px"><i class="t" style="width:${tied / wmax * 100}%"></i><i class="f" style="width:${B.wc / wmax * 100}%"></i></div>
        <div class="by-btns"><button class="btn sm gold" data-act="by_fund" data-arg="w+100">운전자금 +100만</button>${overFund(S, B, won)}<button class="btn sm" data-act="by_fund" data-arg="w-100">−100만</button><button class="btn sm gold" data-act="by_fund" data-arg="r+30">준비금 +30만</button><button class="btn sm" data-act="by_fund" data-arg="r-30">−30만</button></div>` : "";
      const flowBody = (extra = "") => (mode >= 2 ? `<div class="card"><h3>주문 흐름</h3><div class="by-flow">${cols.map((x, i) => `<div class="by-col ${i === 4 ? "in" : ""}"><h4>${CN[i]}</h4>${x.slice(0, 5).join("") || `<div class="tiny muted" style="text-align:center;margin-top:14px">–</div>`}${x.length > 5 ? `<div class="tiny muted" style="text-align:center">+${x.length - 5}</div>` : ""}</div>`).join("")}</div><div class="by-arrow">내 돈이 나감 → 2~6주 → 돌아옴</div>${extra}</div>` : "");
      const ordActs = mode >= 2 ? `${actRow("by_quote")}${actRow("by_order")}${actRow("by_cs", undefined, `배송 안내·문의 답하기 (${B.csN}/${Math.max(BY.csNeed(B), 0)})`)}${actRow("by_book", undefined, B.bk ? "정산 대조·장부 (이번 달 끝)" : "정산 대조·장부")}` : `${actRow("by_post", undefined, `비교 글 쓰기 (${B.postN}편)`)}`;
      const peopleBody = mode >= 2 ? people : "";
      const peopleSub = `직원 ${B.staff}명 · ${BY.BY_NEWAD.on ? `신상 광고 ${B.adN ? `${B.adN}단계` : "끔"}${B.ad ? ` · 늘 켠 광고 ${B.ad}단계` : ""}` : `광고 ${B.ad || 0}단계`}${B.staff && B.care < BY.careNeed(B) ? " · 챙기기 남음" : ""}`;
      if (g === 1) { // 시작 보드: 오늘 할 일 · 아이템과 후보 · 다음 단계까지
        const N = mode === 1 ? { name: BY.LV_N[2], items: [["비교 글", Math.min(B.postN, A.postNeed), A.postNeed], ["등록", B.regN, 3], ["운전자금", Math.min(Math.round(wcAll), Math.round(A.wc0 * Pi)), Math.round(A.wc0 * Pi)]], locks: ["견적과 주문", "구매대행 통장", "주문 흐름"], act: actRow("by_reg") }
          : { name: BY.LV_N[3], items: [["누적 주문", B.done, A.m3.need], ["별점", +B.rating.toFixed(2), A.m3.star], ["준비", ["imp", "wh", "cert"].filter((k) => B.up[k]).length, 3]], locks: BY.STG_LOCKS, act: actRow("by_up", undefined, us >= 0 ? `직접 매입 준비: ${BY.UPS[us][1]}${B.upT != null ? " (신고 처리 중)" : ""}` : undefined) };
        const pct = Math.round(N.items.reduce((a, x) => a + Math.min(1, x[1] / x[2]), 0) / N.items.length * 100);
        const today = `<div class="card"><h3>오늘 할 일 <small>${mode}단계 · ${BY.LV_N[mode]}</small></h3>
          <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">이번 달 주문</div><div class="v">${B.mOrd || 0}건</div></div><div><div class="k">별점</div><div class="v">★${B.rating.toFixed(2)}</div></div>${mode >= 2 ? `<div><div class="k">환율</div><div class="v ${fxd > 0.5 ? "bad" : fxd < -0.5 ? "good" : ""}">${B.fx.toFixed(2)}${Math.abs(fxd) >= 0.5 ? (fxd > 0 ? " ▲" : " ▼") : ""}</div></div>` : ""}</div>
          ${B.haltT > S.t ? `<div class="by-warn">판매 정지 중이에요(${B.haltT - S.t}달 남음).</div>` : ""}${todoS}
          <div class="by-one muted">${mode === 1 ? "비교 글로 해외 상점에 이어 주고 소개비를 받아요. 묶이는 돈이 없어요." : `주문 → 배송 → 입금. 그 사이 건당 ${won(each)}이 2~6주 묶여요.`}</div>
          ${subRow(S, B)}${feeBox(B, won)}${wcRow}${B.dry || (mode >= 2 && B.q.length && B.wc < BY.qMin(S)) ? `<div class="by-warn">운전자금이 바닥났어요. 확정된 견적 ${BY.quoted(B)}건이 기다려요.</div>` : ""}
          <div class="acts" style="padding:0;margin-top:8px">${ordActs}</div></div>`;
        const nextS = `<div class="card"><h3>다음 단계: ${esc(N.name)} <small>${pct}%</small></h3>${meter(pct, 100, "var(--gold)")}<div class="by-items">${N.items.map((x) => `<span>${esc(x[0])} <b class="${x[1] >= x[2] ? "ok" : ""}">${x[1].toLocaleString("ko-KR")}/${x[2].toLocaleString("ko-KR")}</b></span>`).join("")}</div>
          <div class="acts" style="padding:0;margin-top:6px">${N.act}</div><div>${N.locks.map((n) => `<span class="by-lock">🔒 ${esc(n)}</span>`).join("")}</div>
          ${mode === 2 ? `<details class="more"><summary>개인 통관으로 재고 들이기 ▾</summary><div class="more-b tiny muted">구매대행이 아니에요. 걸리면 큰돈을 물고 등록까지 잃을 수 있어요.<div class="acts" style="padding:0;margin-top:4px">${actRow("by_smug")}</div></div></details>` : ""}</div>`;
        return `${boardHead("buying")}${today}${BZU.card(c)}${dayCard(S, won)}${items}${mode >= 2 ? fold("flow", "주문 흐름", `진행 ${BY.inflight(B)}건 · 묶인 ${won(tied)}`, flowBody()) + fold("people", "사람과 광고", peopleSub, peopleBody) : ""}${nextS}`;
      }
      // 커진 보드: 맨 위 요약 한 줄 · 오늘 할 일 두 줄, 나머지는 눌러야 펼쳐진다
      const stockN = B.items.reduce((a, it) => a + (it.stock || 0), 0), warnIt = BY.copyOn() ? B.items.find((it) => BY.sellers(it) >= BY.BY_COPY.warn) : null;
      const FA = BY.churnOn() && B.items.length ? BY.freshAge(S) : 0, warn = B.haltT > S.t ? `판매 정지 ${B.haltT - S.t}달 남음` : FA >= BY.fRed() ? `마지막 새 상품 ${FA}달 전` : warnIt ? `${BY.cpState(warnIt) === 2 ? "레드오션" : "레드오션 직전"}: ${warnIt.n}` : B.dry ? "운전자금 바닥" : B.items.find((it) => (BY.churnOn() ? BY.trend(it) < 0.5 : it.life - it.age <= 6) && it.stock > 0) ? `유행이 식는 재고: ${B.items.find((it) => (BY.churnOn() ? BY.trend(it) < 0.5 : it.life - it.age <= 6) && it.stock > 0).n}` : "";
      const todo2 = warnIt ? todo.filter((x) => !x.text.includes(warnIt.n)) : todo, goOf = (t) => (/챙기기/.test(t) ? "people" : /운전자금|준비금/.test(t) ? "bank" : /아이템|유행|레드오션|재고/.test(t) ? "items" : "flow"), todoS2 = todo2.length ? todo2.map((x) => `<button type="button" class="by-go" data-bygo="${goOf(x.text)}"><span>${x.lv >= 2 ? "❗" : "·"} ${esc(x.text.replace(/^구매대행: /, ""))}</span><i>›</i></button>`).join("") : ""; // 12-05 커진 보드: 할 일 줄을 누르면 그 행동이 든 칸이 펴진다(접힌 채로는 누를 것이 없었다) // 요약 줄과 같은 말은 빼고
      const top = `<div class="card"><h3>${BY.LV_N[mode]} <small>${mode}/4단계</small></h3>
        <div class="by-sum">지난달 순익 <b class="${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</b> · 재고 <b>${stockN.toLocaleString("ko-KR")}개</b>${warn ? ` · <b class="bad">⚠ ${esc(warn)}</b>` : ""}</div>${feeBox(B, won)}${todoS2}</div>`;
      const gateSub = mode >= 4 ? `거래처 ${B.dl}/${BY.dealerCap(S)}곳 · 묶인 물량 ${won(B.flt)}` : `${gs < 0 ? "모두 통과" : `${Math.max(0, gs)}/4 통과 · 다음 ${BY.GATES[gs][1]}`}`;
      return `${boardHead("buying", false, undefined, true)}${top}${BZU.card(c)}${dayCard(S, won)}${fold("items", "아이템", `${B.items.length}/${BY.slots(B)}개 · 재고 ${stockN.toLocaleString("ko-KR")}개${warnIt ? ` · ${warnIt.n} ${BY.CP_N[BY.cpState(warnIt)]}` : ""}`, items)}${fold("bank", "통장", `쓸 수 있는 ${won(B.wc)} · 묶인 ${won(tied)}`, bank)}${fold("flow", "주문 흐름", `진행 ${BY.inflight(B)}건 · 이번 달 ${B.mOrd || 0}건`, flowBody(`${subRow(S, B)}<div class="acts" style="padding:0;margin-top:8px">${ordActs}</div>`))}${fold("people", "사람과 광고", peopleSub, people)}${fold("gate", mode >= 4 ? "거래처" : "본업화 관문", gateSub, `<div class="card"><h3>-</h3>${next}</div>`)}${undBoardCard(S, "buying")}`;
    }
    return `${head}${BZU.card(c)}${dayCard(S, won)}${bank}${flow}${items}${stage}${people}`;
  },
};
