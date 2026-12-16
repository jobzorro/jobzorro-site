// 12-05 2차(대표 승인): 큰돈·되돌릴 수 없는 일의 확인 창. 규칙은 하나다.
//   "현금 100만 이상이 한 번에 나가거나, 되돌릴 수 없는 일(접기·완결·계약·구독 전환으로 기존 것을 잃음)이면 확인 창을 띄운다.
//    창에는 나가는 돈 · 달마다 드는 돈 · 잃는 것 · (모자라면) 대출이 생긴다는 사실을 적는다."
//   100만 미만이고 되돌릴 수 있는 일에는 창을 띄우지 않는다(귀찮아지지 않게). 행동력·돈은 확인을 누른 뒤에만 나간다(onYes 안에서 원래 하던 일을 그대로 부른다).
// 틀은 기존 확인 창(숙소 정리 · 무인카페 양도 · 웹소설 연재 중단 · 투잡 접기)과 같다: 제목 + ✕ / 설명 / [취소] [확인]. CSS 는 style.css 맨 끝 .a6ask-
// 쓰는 곳: ui.js doAct(행동 단추 공통. 투잡 화면 플러그인의 ask(c, id, arg) · ui.js ASK_OLD) + 행동이 아닌 단추(숙소·무인카페 계약, 타로 상담실·구독, 과외 수업 마무리, 웹소설 조기 완결 등)
export const BIG = 100; // 만 원
export const needAsk = (o) => !!o && (!!o.irreversible || !!o.must || (o.cost || 0) >= BIG); // 12-16 must: 돈이 작아도 꼭 묻는 일(구매대행 직접 매입 준비 · 여윳돈이 얇을 때). no: 취소 단추 글
// 모자란 돈(현금이 0 아래로 내려가는 만큼). 대출이 실제로 어떻게 붙는지는 부르는 쪽이 loan 글로 적는다
export const lackOf = (S, cost) => Math.max(0, Math.round((cost || 0) - (S?.cash || 0)));
// 엔진의 큰돈 계약은 모자란 만큼 + 100만을 사업자대출(연 4.8%)로 빌린다(abnb·ucafe·petsit·carwash·buying 같은 식). 그 사실을 창에 적는 글. 안 모자라면 ""
export const loanText = (c, cost, name = "사업자대출") => { const l = lackOf(c.S, cost); return l > 0 ? `현금이 ${c.won(l)} 모자라요. ${name} ${c.won(l + 100)}이 생겨요(연 4.8%)` : ""; };
// c = { S, openWin, closeWin, esc, won }
// o = { title, desc?, cost?(만 · 한 번에 나가는 돈), costNote?(내역), monthly?(달마다 드는 돈 글), lose?(잃는 것 글), back?(돌려받는 것 글), loan?(대출 글), rows?([[이름, 값, 꼴]] 더 적을 줄), note?, yes?(단추 글), danger?, irreversible?, onYes }
export function bigAsk(c, o) {
  if (!needAsk(o)) return o.onYes();
  const { esc, won } = c, R = [];
  if (o.cost > 0) R.push(["나가는 돈", `−${won(Math.round(o.cost))}${o.costNote ? ` <small>(${esc(o.costNote)})</small>` : ""}`, "out", 1]);
  if (o.monthly) R.push(["달마다", o.monthly]);
  for (const r of o.rows || []) R.push(r);
  if (o.back) R.push(["돌려받는 것", o.back]);
  if (o.lose) R.push(["잃는 것", o.lose, "out"]);
  if (o.loan) R.push(["대출", o.loan, "loan"]);
  const note = [o.note, o.irreversible ? "되돌릴 수 없어요." : ""].filter(Boolean).join(" ");
  c.openWin(`<h2>${esc(o.title)} <button class="x" data-close>✕</button></h2>${o.desc ? `<div class="small">${esc(o.desc)}</div>` : ""}
    ${R.length ? `<div class="a6ask-l">${R.map(([k, v, cls, raw]) => `<div class="${cls || ""}"><span>${esc(k)}</span><b>${raw ? v : esc(v)}</b></div>`).join("")}</div>` : ""}
    ${note ? `<div class="a6ask-n">${esc(note)}</div>` : ""}
    <div class="row a6ask-r" style="margin-top:12px"><button class="btn grow" data-close>${esc(o.no || "취소")}</button><button class="btn ${o.danger ? "danger" : "gold"} grow" data-yes>${esc(o.yes || "확인")}</button></div>`,
  (w) => { w.querySelector("[data-yes]").onclick = () => { c.closeWin(); o.onYes(); }; });
}
