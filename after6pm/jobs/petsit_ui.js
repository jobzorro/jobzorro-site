// 방문 펫시팅 화면(11-24): 이번 달 방문 약속(달력 줄) · 가구별 신뢰 · 본업화 관문 다섯 · 돌봄 회사 운영
import P, { PS_BAL, LV_N, GATES, regulars, isPro, gateStep, gateOpen, gateNeed, staffCap, careNeed, careEach, homeCap, hardOpen, bigDog, undFx, PS_UND, STG_ON, STG_N, stageOf, stageNext, stageSeen, stageTest, placeCost } from "../engine/jobs/petsit.js";
import { loanText } from "../ask_ui.js"; // 12-05 2차: 큰돈 확인 창 규칙
const UTAG0 = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표
const DTAG = '<span class="tag gold" style="font-size:12px">대형견 훈련사 덕분</span>'; // 12-02 태하진(조력 효과 ps_bigdog)
const UTAG = UTAG0;
const hardTag = (S) => { const u = undFx(S).skilled, d = bigDog(S); return d && u ? UTAG0 + " " + DTAG : d ? DTAG : UTAG0; };
const hardN = (S) => homeCap(S, true) - homeCap(S);
// 12-05 2차: 돈이 드는 관문(영업장 · 첫 직원)은 단추에 금액을 적는다(엔진 act 와 같은 식)
const gateAmt = (S, C, won) => { const k = GATES[gateStep(C)]?.[0], pi = S.pi || 1; if (k === "place") { const pc = placeCost(S); return ` · ${won(pc.dep + pc.fit)}`; } return k === "staff" ? ` · ${won(Math.round(PS_BAL.gate.hireCost * pi))}` : ""; };

function css() {
  if (document.getElementById("a6ps-css")) return;
  const st = document.createElement("style"); st.id = "a6ps-css";
  st.textContent = `
.a6ps-wk{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.a6ps-h{border:1px solid var(--line);border-radius:12px;padding:9px 11px;background:var(--panel2)}
.a6ps-h.due{border-color:var(--red)}.a6ps-h.ok{border-color:var(--green)}
.a6ps-h .nm{font-weight:700;font-size:13.5px}.a6ps-h .tg{font-size:12px;border-radius:99px;padding:0 7px;border:1px solid var(--line);color:var(--muted);margin-left:4px}
.a6ps-h .tg.r{border-color:var(--gold);color:var(--gold)}.a6ps-h .tg.n{border-color:var(--red);color:var(--red)}
.a6ps-dots{display:flex;gap:4px;margin-top:5px}.a6ps-dots i{width:22px;height:8px;border-radius:5px;background:var(--line)}.a6ps-dots i.b{background:var(--red)}.a6ps-dots i.d{background:var(--green)}
.a6ps-g{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:8px}
.a6ps-g div{border:1px solid var(--line);border-radius:10px;padding:6px 2px;text-align:center;font-size:12px;color:var(--muted)}
.a6ps-g div.on{border-color:var(--green);color:var(--green)}.a6ps-g div.cur{border-color:var(--gold);color:var(--gold);font-weight:700}
.a6ps-clash{border:1px solid var(--red);border-radius:10px;padding:7px 10px;font-size:12.5px;color:var(--red);margin-top:8px}
.a6ps-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;margin-left:4px;vertical-align:middle}
.a6ps-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6ps-items{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12.5px;color:var(--muted)}.a6ps-items b.ok{color:var(--green)}
.a6ps-one{font-size:12px;color:var(--muted);margin-top:6px;word-break:keep-all;line-height:1.45}
.a6ps-tip{border:1px solid var(--gold);border-radius:10px;padding:8px 10px;font-size:13px;margin-top:8px;word-break:keep-all;line-height:1.45}
.a6ps-stg .acts{padding:0;margin-top:6px}`;
  document.head.appendChild(st);
}
export default {
  key: "petsit",
  icons: { ps_meet: "users", ps_accept: "door", ps_visit: "heart", ps_report: "pen", ps_promo: "spark", ps_edu: "book", ps_gate: "bld", ps_hire: "users", ps_care: "heart", ps_mpromo: "spark", ps_branch: "bld" },
  ic: "heart", bg: "home", sjBg: "home", fullBg: "home",
  tile: (S) => (isPro(S) && S.petsit.g.staff ? `돌봄 회사 · 직원 ${S.petsit.staff}명` : `단골 ${regulars(S.petsit)}가구`),
  side: (S) => (isPro(S) && S.petsit.g.staff ? `돌봄 회사 · 직원 ${S.petsit.staff}명` : `펫시팅 · 단골 ${regulars(S.petsit)}가구`),
  quick: (S) => (S.petsit.staff && S.petsit.care < careNeed(S.petsit, S) ? "ps_care" : S.petsit.homes.some((h) => h.done < h.wk) ? "ps_visit" : S.petsit.inq >= 1 ? "ps_meet" : "ps_promo"),
  cine: { ps_first: ["home", "펫시팅"], ps_trust: ["home", "펫시팅"], ps_company: ["home", "펫시팅"], ps_end_co: ["home", "펫시팅 엔딩"], ps_end_solo: ["home", "펫시팅 엔딩"], ps_end_lost: ["home", "펫시팅 엔딩"] },
  page(c) {
    css();
    if (STG_ON && typeof location !== "undefined" && /^#auto\d+.*petsit/.test(location.hash || "") && c.S.petsit && !c.S.petsit._psdemo) { const m = /-psst(\d)/.exec(location.hash); if (m) { c.S.petsit._psdemo = 1; demoStage(c.S, +m[1]); UL = stageTest(c.S, +m[1], /-psul\b/.test(location.hash)); } } // 12-01 시험 주소: …-petsit-psst0 ~ -psst3 (-psul 을 더 붙이면 해금 장면부터)
    const { S, won, esc, actRow, meter, boardHead } = c, C = S.petsit, L = C.last, B = PS_BAL, pro = isPro(S) && C.g.staff, cap = homeCap(S), U = undFx(S); // 11-28 업의 이해도 효과(스위치가 꺼져 있으면 예전 그대로)
    const left = C.homes.reduce((a, h) => a + Math.max(0, h.wk - h.done), 0), gs = gateStep(C);
    const home = (h) => { const due = h.wk - h.done; return `<div class="a6ps-h ${due > 0 ? "due" : h.wk ? "ok" : ""}"><div class="row"><span class="nm grow">${esc(h.n)}${h.trust >= B.trust.regular ? '<span class="tg r">단골</span>' : ""}${h.pre ? "" : '<span class="tg n">사전 만남 안 함</span>'}${h.hard ? '<span class="tg r">까다로운 집</span>' : ""}</span>${due > 0 ? `<button class="btn sm gold" data-act="ps_visit" data-arg="${h.id}">방문 ⚡1</button>` : ""}</div>
      <div class="row" style="margin-top:4px"><span class="tiny muted">신뢰 ${Math.round(h.trust)}</span><div class="grow">${meter(h.trust, 100, h.trust >= B.trust.regular ? "var(--gold)" : "var(--pink)")}</div></div>
      <div class="a6ps-dots">${h.wk ? Array.from({ length: h.wk }, (_, i) => `<i class="${i < h.done ? "d" : "b"}"></i>`).join("") + `<span class="tiny muted" style="margin-left:4px">이번 달 약속 ${h.done}/${h.wk}주</span>` : `<span class="tiny muted">이번 달은 예약이 없어요</span>`}</div></div>`; };
    const gates = gateOpen(C) ? `<div class="card"><h3>본업화 관문 <small>${gs < 0 ? "모두 통과" : `${gs}/5` /* 12-05 통과한 수(아래 '다음 단계' 칸 · 알림과 같게) */}</small></h3><div class="tiny muted">방문 돌봄만으로는 벌이가 작아요. 관문 다섯을 풀면 돌봄 회사가 돼요(유치원·호텔·직원).</div>
      <div class="a6ps-g">${GATES.map(([k, n], i) => `<div class="${C.g[k] ? "on" : i === gs ? "cur" : ""}">${C.g[k] ? "✓ " : ""}${n}</div>`).join("")}</div>
      ${gs >= 0 ? `<div class="tiny" style="margin-top:6px"><b>${GATES[gs][1]}</b> · ${esc(GATES[gs][2])}${GATES[gs][0] === "cert" ? ` (${C.certN}/${B.gate.certN})` : GATES[gs][0] === "reg" && C.regT != null ? ` · 심사 ${Math.max(1, C.regT - S.t)}개월 남음` : ""}</div><div class="acts" style="padding:0;margin-top:6px">${actRow("ps_gate", undefined, `${GATES[gs][1]} 관문 풀기${gateAmt(S, C, won)}`)}</div>` : ""}</div>` : `<div class="card" style="padding:8px 12px"><div class="tiny muted">단골 ${B.lv[B.gate.lv - 1]}가구가 되면 <b>본업화 관문</b>이 열려요(지금 ${regulars(C)}가구). 그 전까지 벌이는 작아요.</div></div>`;
    const proCard = pro ? `<div class="card"><h3>돌봄 회사 <small>${C.br + 1}호점 · 직원 ${C.staff}/${staffCap(C)}명</small></h3>
      <div class="kv"><div><div class="k">유치원 회원</div><div class="v">${C.mem}/${C.staff * B.pro.per}</div></div><div><div class="k">지난달 호텔</div><div class="v">${L?.pro?.nights ?? 0}박</div></div><div><div class="k">사람 챙기기</div><div class="v ${C.care >= careNeed(C, S) ? "good" : "bad"}">${C.care}/${careNeed(C, S)}</div></div></div>
      <div class="tiny muted" style="margin-top:4px">직원 ${careEach(S)}명에 한 번씩 챙겨야 해요${U.pro ? ` ${UTAG}` : ""}. 못 챙기면 그만두거나 사고가 나요. 월급 1인 ${won(Math.round(B.pro.wage * (S.pi || 1)))}.</div>
      <div class="acts" style="padding:0;margin-top:6px">${actRow("ps_care", undefined, U.pro ? `사람 챙기기 (지금은 ${careEach(S)}명에 한 번)` : undefined)}${actRow("ps_mpromo")}${actRow("ps_hire", undefined, `시터 채용 · ${won(Math.round(B.gate.hireCost * (S.pi || 1)))}`)}${actRow("ps_branch", undefined, (C.br || 0) < 2 ? `지점 늘리기 · ${won(Math.round(B.pro.branch[(C.br || 0) + 1] * (S.pi || 1)))}` : undefined)}</div></div>` : "";
    if (STG_ON) { // ── 12-01 보드 단계화: 단계가 오르면 그제서야 칸이 나온다(끈 상태는 아래 예전 보드 그대로) ──
      const N = stageNext(S), g = N.g, NX = N.next, nw = (...ks) => (ks.some((k) => N.nw[k]) ? '<span class="a6ps-new">새로</span>' : ""), at = (...ks) => { const K = ks.filter((k) => N.nw[k]); return K.length ? ` data-psnew="${K.join(",")}"` : ""; };
      const visited = C.homes.some((h) => h.done > 0);
      const kv = g >= 1 ? `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">가구</div><div class="v">${C.homes.length}/${cap}${U.skilled ? `<span class="tiny gold"> +${PS_UND.extra}</span>` : ""}</div></div><div><div class="k">단골</div><div class="v">${regulars(C)}</div></div><div><div class="k">별점</div><div class="v">★${C.rating.toFixed(2)}</div></div></div>`
        : `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">맡은 집</div><div class="v">${C.homes.length}/${cap}</div></div></div>`;
      const und = g >= 1 || U.skilled ? (U.skilled ? `<div class="a6ps-one">${UTAG} 까다로운 집(노령·대형) ${PS_UND.extra}곳 더 · 사고 수습 판정 −${PS_UND.dc}</div>` : U.on ? `<div class="a6ps-one" style="opacity:.7">잠김 · 업의 이해도 숙련(300점)부터 까다로운 집 한 곳 더 · 사고 수습이 쉬워져요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : "") : "";
      const top = `<div class="card a6ps-stg"${at("book")}><h3>${pro ? "돌봄 회사" : "방문 펫시팅"}${nw("book")} <small>${g}단계${g === 3 ? "" : ` · ${STG_N[g]}`}</small></h3>${kv}${und}
        <div class="a6ps-one">방문은 <b class="gold">약속</b>이에요. 안 가면 그 집 신뢰가 크게 깎여요.${g >= 1 ? " 명절·휴가철(1·2·7·8·9·12월)엔 예약이 몰려요." : ""}</div>
        ${C.clash && left ? `<div class="a6ps-clash">이번 달은 회사 일이 방문 약속과 부딪칠 것 같아요.</div>` : ""}
        ${g === 0 && C.inq < 1 && C.homes.length < cap ? `<div class="a6ps-tip">처음엔 나를 아는 사람이 없어요. <b class="gold">동네 소개 글</b>을 쓰면 다음 달 문의가 와요.</div>` : ""}</div>`;
      const wk = `<div class="sec">이번 달 방문 약속 <span class="${left ? "bad" : "muted"} small">· 남은 ${left}주</span></div>
        <div class="a6ps-wk">${C.homes.length ? C.homes.slice().sort((a, b) => (b.wk - b.done) - (a.wk - a.done) || b.trust - a.trust).map(home).join("") : `<div class="a6ps-one">아직 맡은 집이 없어요. 문의가 오면 사전 만남부터 가요.</div>`}</div>`;
      const inq = `<div class="card a6ps-stg" style="margin-top:10px"${at("acc", "edu")}><div class="row"><b>새 문의</b>${nw("acc", "edu")}<span class="grow"></span><span class="${C.inq >= 1 ? "gold" : "muted"}">${Math.floor(C.inq)}건</span></div>
        <div class="acts">${C.inq >= 1 ? actRow("ps_meet") + (g >= 1 ? actRow("ps_accept") : "") : ""}${C.inq >= 1 && hardOpen(S) ? `<div class="tiny muted" style="margin:2px 0 4px">${hardTag(S)} 기본 정원은 찼지만 까다로운 집 ${hardN(S)}곳은 더 받을 수 있어요. 방문 약속이 하나 더 늘어요.</div>` + actRow("ps_meet", "hard", "까다로운 집 사전 만남 (노령·대형)") : ""}${actRow("ps_promo")}${g >= 1 || visited ? actRow("ps_report") : ""}${g >= 1 ? actRow("ps_edu") : ""}</div></div>`;
      const gateS = g >= 2 || gateOpen(C) ? (gateOpen(C) ? gates.replace('<div class="card"><h3>본업화 관문', `<div class="card"${at("gate")}><h3>본업화 관문${nw("gate")}`)
        : `<div class="card"${at("gate")}><h3>본업화 관문${nw("gate")} <small>잠김</small></h3><div class="tiny muted">단골 ${gateNeed()}가구가 되면 열려요. 지금 ${regulars(C)}가구예요.${C.certN ? ` 자격 공부 ${C.certN}/${B.gate.certN}은 그대로 남아 있어요.` : ""}</div></div>`) : ""; // 12-05 P4: 2단계에서 관문이 아직 닫혀 있으면 잠긴 칸으로 보여 준다
      const coS = proCard ? proCard.replace('<div class="card"><h3>돌봄 회사', `<div class="card"${at("co")}><h3>돌봄 회사${nw("co")}`) : "";
      const next = `<div class="card a6ps-stg" style="margin-top:10px"><h3>${NX ? `다음 단계: ${esc(NX.name)}` : "끝 단계예요"} <small>지금 ${g}단계 · ${esc(N.name)}</small></h3>
        ${NX ? `${meter(N.pct, 100, "var(--gold)")}<div class="a6ps-items">${NX.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now}/${x.need}</b></span>`).join("")}</div><div>${NX.locks.map((n) => `<span class="a6ps-lock">🔒 ${esc(n)}</span>`).join("")}</div>` : `<div class="a6ps-one">열 수 있는 것은 다 열었어요.</div>`}</div>`;
      return `${boardHead ? boardHead("petsit") : ""}${top}${wk}${inq}${gateS}${coS}${next}`;
    }
    return `${boardHead ? boardHead("petsit") : ""}<div class="card"><h3>${pro ? "돌봄 회사" : "방문 펫시팅"} <small>${LV_N[C.lv]}</small></h3>
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">가구</div><div class="v">${C.homes.length}/${cap}${U.skilled ? `<span class="tiny gold"> +${PS_UND.extra}</span>` : ""}</div></div><div><div class="k">단골</div><div class="v">${regulars(C)}</div></div><div><div class="k">별점</div><div class="v">★${C.rating.toFixed(2)}</div></div></div>
      ${U.skilled ? `<div class="tiny muted" style="margin-top:6px">${UTAG} 까다로운 집(노령·대형) ${PS_UND.extra}곳 더 받을 수 있음 · 사고 수습 판정 난이도 −${PS_UND.dc}</div>` : U.on ? `<div class="tiny muted" style="margin-top:6px;opacity:.7">잠김 · 업의 이해도 숙련(300점)부터 까다로운 집을 한 곳 더 맡을 수 있고 사고 수습이 쉬워져요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : ""}
      <div class="tiny muted" style="margin-top:6px">방문은 <b class="gold">약속</b>이에요. 안 가면 그 집 신뢰가 크게 깎여요. 명절·휴가철(1·2·7·8·9·12월)엔 예약이 몰려요.</div>
      ${C.clash && left ? `<div class="a6ps-clash">이번 달은 회사 일이 방문 약속과 부딪칠 것 같아요.</div>` : ""}</div>
    <div class="sec">이번 달 방문 약속 <span class="${left ? "bad" : "muted"} small">· 남은 ${left}주</span></div>
    <div class="a6ps-wk">${C.homes.length ? C.homes.slice().sort((a, b) => (b.wk - b.done) - (a.wk - a.done) || b.trust - a.trust).map(home).join("") : `<div class="tiny muted">아직 맡은 집이 없어요. 소개 글을 쓰면 문의가 와요.</div>`}</div>
    <div class="card" style="margin-top:10px"><div class="row"><b>새 문의</b><span class="grow"></span><span class="${C.inq >= 1 ? "gold" : "muted"}">${Math.floor(C.inq)}건</span></div>
      <div class="acts" style="padding:0;margin-top:6px">${C.inq >= 1 ? actRow("ps_meet") + actRow("ps_accept") : ""}${C.inq >= 1 && hardOpen(S) ? `<div class="tiny muted" style="margin:2px 0 4px">${hardTag(S)} 기본 정원은 찼지만 까다로운 집 ${hardN(S)}곳은 더 받을 수 있어요. 방문 약속이 하나 더 늘어요.</div>` + actRow("ps_meet", "hard", "까다로운 집 사전 만남 (노령·대형)") : ""}${actRow("ps_promo")}${actRow("ps_report")}${actRow("ps_edu")}</div></div>
    ${gates}${proCard}`;
  },
  // 12-05 2차 확인 창 규칙(ask_ui.js · ui.js doAct 가 행동 전에 부른다): 큰돈이 나가는 관문·채용·지점은 나가는 돈 · 달마다 드는 돈 · (모자라면) 사업자대출을 먼저 보여 준다. 금액은 엔진 act 와 같은 식
  ask(c, id) {
    const { S, won } = c, C = S.petsit, B = PS_BAL, G = B.gate, pi = S.pi || 1, wage = `월급 ${won(Math.round(B.pro.wage * pi))}(1인)`, hire = Math.round(G.hireCost * pi);
    if (id === "ps_gate") { const k = GATES[gateStep(C)]?.[0];
      if (k === "place") { const pc = placeCost(S), tot = pc.dep + pc.fit; return { title: "영업장을 계약할까요?", cost: tot, costNote: `보증금 ${won(pc.dep)} · 시설 ${won(pc.fit)}`, monthly: `월세 ${won(Math.round(G.rent * pi))}`, loan: loanText(c, tot), yes: "계약하기" }; }
      if (k === "staff") return { title: "첫 직원을 뽑을까요?", cost: hire, costNote: "채용비", monthly: wage, note: "뽑으면 돌봄 회사가 돼요.", yes: "채용하기" };
      return null; }
    if (id === "ps_hire") return { title: "시터를 채용할까요?", cost: hire, costNote: "채용비", monthly: wage, yes: "채용하기" };
    if (id === "ps_branch") { const n = (C.br || 0) + 1, need = Math.round(B.pro.branch[n] * pi), r0 = Math.round(G.rent * B.pro.rentX[n - 1] * pi), r1 = Math.round(G.rent * B.pro.rentX[n] * pi); return { title: `${n + 1}호점을 낼까요?`, cost: need, costNote: "지점 여는 비용", monthly: `월세 ${won(r0)} → ${won(r1)}`, loan: loanText(c, need), yes: "지점 내기" }; }
    return null;
  },
  bind(c) {
    if (!STG_ON || typeof document === "undefined") return;
    document.querySelectorAll("[data-psnew]").forEach((el) => el.addEventListener("pointerdown", () => { for (const k of el.dataset.psnew.split(",")) stageSeen(c.S, k); el.querySelectorAll(".a6ps-new").forEach((x) => x.remove()); c.save(); }, { once: true })); // '새로' 표시: 그 칸을 누르면 사라진다
    if (UL && c.E.openScene) { const sc = UL; UL = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } // 시험 주소 -psul: 해금 장면
  },
};
// ───────── 12-01 보드 단계화 시험(-psst0 ~ -psst3): 그 단계의 그림이 나오게 상태를 맞춘다(시험 주소에서만) ─────────
let UL = null;
function demoStage(S, g) {
  const C = S.petsit; stageOf(S); const mk = (n, trust, wk, done, pre = true) => ({ id: "H" + (++C.seq), n, trust, pre, since: S.t - 6, wk, done });
  Object.assign(C, { g: { cert: false, place: false, reg: false, ins: false, staff: false }, staff: 0, care: 0, mem: 0, regT: null, ins: 0, br: 0, certN: 0, clash: 0 });
  if (g === 0) Object.assign(C, { homes: [mk("공원 옆 아파트 · 겁 많은 고양이 집", 46, 1, 0)], inq: 0, lv: 0, reviews: 2, edu: 0 });
  if (g === 1) Object.assign(C, { homes: [mk("언덕 위 빌라 · 노령묘 한 마리 집", 78, 2, 1), mk("역 앞 오피스텔 · 고양이 두 마리 집", 52, 1, 0), mk("복층 원룸 · 아기 고양이 집", 30, 0, 0, false)], inq: 1.2, lv: 1, reviews: 9 });
  if (g === 2) Object.assign(C, { homes: [mk("언덕 위 빌라 · 노령묘 한 마리 집", 88, 2, 2), mk("공원 옆 아파트 · 푸들 두 마리 집", 81, 1, 0), mk("신축 아파트 12층 · 시바견 한 마리 집", 74, 1, 1), mk("역 앞 오피스텔 · 고양이 두 마리 집", 55, 1, 0), mk("복층 원룸 · 아기 고양이 집", 40, 0, 0)], inq: 1.4, lv: 2, reviews: 31, certN: 0 }); // 12-05 P4: 2단계 시험 화면은 단골 3가구 · 관문 잠김(관문은 단골 6가구부터)
  if (g === 3) Object.assign(C, { homes: [mk("언덕 위 빌라 · 노령묘 한 마리 집", 92, 2, 2), mk("공원 옆 아파트 · 푸들 두 마리 집", 85, 1, 1), mk("신축 아파트 12층 · 시바견 한 마리 집", 80, 1, 0), mk("단지 끝 동 3층 · 고양이 세 마리 집", 76, 1, 0), mk("역 앞 오피스텔 · 고양이 두 마리 집", 58, 1, 0)], inq: 1.1, lv: 4, reviews: 140, g: { cert: true, place: true, reg: true, ins: true, staff: true }, ins: 2, staff: 2, care: 0, mem: 14, proT: S.t - 3 });
  C.last = { ...(C.last || {}), profit: [12, 38, 64, 420][g] ?? 0, pro: g === 3 ? { nights: 18 } : null };
}
