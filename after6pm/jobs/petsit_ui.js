// 방문 펫시팅 화면(11-24): 이번 달 방문 약속(달력 줄) · 가구별 신뢰 · 본업화 관문 다섯 · 돌봄 회사 운영
import P, { PS_BAL, LV_N, GATES, regulars, isPro, gateStep, gateOpen, gateNeed, staffCap, careNeed, careEach, homeCap, hardOpen, bigDog, undFx, PS_UND, STG_ON, STG_N, stageOf, stageNext, stageSeen, stageTest, placeCost } from "../engine/jobs/petsit.js";
import { loanText } from "../ask_ui.js"; // 12-05 2차: 큰돈 확인 창 규칙
import * as SPX from "../engine/jobs/petsit_species.js"; /* 12-19 종 일곱 갈래 · 돌봄 노트 · 문의 카드 · 직원에게 맡김(스위치 PS_SPECIES_ON, 꺼져 있으면 아래 SPX.ON 갈래가 안 돈다) */
import * as GEN from "../gen/data.js"; /* 종·준비물 그림이 있는지(ITEM_IMG). 없으면 글만 나온다 */
const UTAG0 = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표
const DTAG = '<span class="tag gold" style="font-size:12px">대형견 훈련사 덕분</span>'; // 12-02 태하진(조력 효과 ps_bigdog)
const UTAG = UTAG0;
const hardTag = (S) => { const u = undFx(S).skilled, d = bigDog(S); return d && u ? UTAG0 + " " + DTAG : d ? DTAG : UTAG0; };
const hardN = (S) => homeCap(S, true) - homeCap(S);
// ── 12-21 재미 손질 B-1 '한 번에' 단추: 같은 행동을 하나씩 누를 때와 똑같이(첫 번은 보통 길 c.doAct → 큰 일 미니게임·확인 창이 뜨면 거기서 멈춤, 둘째부터 엔진 E.act 를 차례로).
//   행동력·스태미너가 모자라거나 장면이 뜨면 거기까지만 하고 한 줄로 알린다. next() 는 다음 인자를 { a } 로, 더 없으면 null. cnt() 는 한 번 할 때마다 늘어나는 수
export function runAll(c, id, next, cnt, label) {
  const S = c.S, E = c.E; if (S.pending) return c.doAct(id);
  const first = next(); if (!first) return;
  const st0 = { ...S.st }, cash0 = S.cash, hp0 = S.hp, n0 = cnt();
  c.doAct(id, first.a);
  if (cnt() === n0 || S.pending) return; /* 미니게임 창 · 확인 창 · 장면이 떴거나 못 했다 */
  let why = null, last = null;
  for (let k = 0; k < 40; k++) { const x = next(); if (!x) break; why = E.canAct(S, id, x.a); if (why) break; const res = E.act(S, id, x.a); if (!res?.ok) { why = res?.msg || null; break; } last = res; if (S.pending) break; }
  const n = cnt() - n0, more = !!next(); if (n <= 1 && !last && !(why && more)) return; /* 하나만 했고 막힌 것도 없으면 첫 결과 그대로 */
  const up = Object.keys(S.st).map((k) => [k, Math.round(((S.st[k] || 0) - (st0[k] || 0)) * 10) / 10]).filter(([, v]) => v >= 0.1), N = c.D.STATS || {};
  const dc = Math.round(S.cash - cash0), left = more;
  const lines = [label(n), ...(dc ? [`돈 ${dc > 0 ? "+" : "−"}${c.won(Math.abs(dc))}`] : []), ...(hp0 > S.hp ? [`스태미너 −${Math.round(hp0 - S.hp)}`] : []), ...(up.length ? [`역량 ↑ ${up.map(([k, v]) => `${N[k] || k} +${v.toFixed(1)}`).join(" · ")}`] : []), ...(why && left ? [`${String(why).replace(/\(.*\)$/, "")} · 여기까지 했어요`] : [])];
  c.afterRes({ ok: true, lines, msg: last?.msg || "" });
}
function visitAll(c, hid) { const S = c.S; runAll(c, "ps_visit", () => { const h = S.petsit.homes.slice().sort((a, b) => (b.wk - b.done) - (a.wk - a.done) || b.trust - a.trust).find((x) => (hid ? x.id === hid : !(SPX.ON && x.dg)) && x.done < x.wk); return h ? { a: h.id } : null; }, () => S.petsit.homes.reduce((a, h) => a + (h.done || 0), 0), (n) => `방문 ${n}주를 한 번에 다녀왔어요`); }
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
.a6ps-stg .acts{padding:0;margin-top:6px}
.a6ps-pic{width:26px;height:26px;border-radius:8px;object-fit:cover;vertical-align:middle;margin-right:6px;flex:0 0 auto}
.a6ps-ck{font-size:12px;color:var(--muted);margin-top:5px;word-break:keep-all}.a6ps-ck b{color:var(--green);font-weight:700}.a6ps-ck i{font-style:normal;opacity:.6}
.a6ps-iq .tg{font-size:12px;border-radius:99px;padding:0 7px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}.a6ps-iq .tg.r{border-color:var(--gold);color:var(--gold)}.a6ps-iq .tg.n{border-color:var(--red);color:var(--red)}.a6ps-h .tg{white-space:nowrap}
.a6ps-iq{border:1px solid var(--line);border-radius:12px;padding:9px 11px;background:var(--panel2);margin-top:6px}
.a6ps-iq .nm{font-weight:700;font-size:13.5px}.a6ps-iq .say{font-size:12.5px;color:var(--muted);margin-top:4px;word-break:keep-all;line-height:1.45}
.a6ps-iq .row{gap:6px;margin-top:7px;flex-wrap:wrap}
.a6ps-nt{display:flex;align-items:center;gap:8px;margin-top:8px}.a6ps-nt .g{flex:1;min-width:0}.a6ps-nt .n{font-size:13px;font-weight:700}.a6ps-nt .n small{font-weight:400;color:var(--muted);margin-left:4px}
.a6ps-nt .bts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.a6ps-nt{align-items:flex-start;padding-top:8px;border-top:1px solid var(--line)}
.a6ps-nt .a6ps-pic{width:34px;height:34px;margin-right:0}
.a6ps-qs{display:flex;flex-direction:column;gap:6px;margin-top:10px}.a6ps-qs button{text-align:left;border:1px solid var(--line);border-radius:10px;padding:9px 11px;background:var(--panel2);font-size:14px}.a6ps-qs button.on{border-color:var(--gold);color:var(--gold);font-weight:700}.a6ps-qs button small{display:block;font-size:12px;color:var(--muted);font-weight:400;margin-top:2px}
.a6ps-nb{font-size:12px;border-radius:99px;padding:0 8px;border:1px solid var(--gold);color:var(--gold);background:transparent;margin-left:4px;white-space:nowrap;line-height:1.6;vertical-align:middle;cursor:pointer}
.a6ps-tw{display:flex;align-items:center;gap:10px;margin-top:2px}.a6ps-tw img{width:52px;height:52px;border-radius:12px;object-fit:cover;flex:0 0 auto}.a6ps-tw .t{font-size:13px;color:var(--muted);word-break:keep-all;line-height:1.45}.a6ps-tw .t b{color:var(--text,inherit);font-size:14px}
.a6ps-tl{list-style:none;margin:10px 0 0;padding:0;counter-reset:a6pstl;max-height:62vh;overflow-y:auto}
.a6ps-tl li{counter-increment:a6pstl;position:relative;padding:8px 4px 8px 26px;border-bottom:1px dashed var(--line);font-size:13.5px;line-height:1.5;word-break:keep-all}
.a6ps-tl li::before{content:counter(a6pstl);position:absolute;left:2px;top:8px;width:18px;text-align:right;font-size:12px;color:var(--gold);font-weight:700}
.a6ps-tl li.ev::after{content:"겪어 봄";margin-left:6px;font-size:11px;padding:0 6px;border-radius:99px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}`;
  document.head.appendChild(st);
}
export default {
  key: "petsit",
  icons: { ps_meet: "users", ps_accept: "door", ps_visit: "heart", ps_report: "pen", ps_promo: "spark", ps_edu: "book", ps_gate: "bld", ps_hire: "users", ps_care: "heart", ps_mpromo: "spark", ps_branch: "bld", ps_kit: "wrench", ps_dg: "users", ps_drop: "home" },
  ic: "heart", bg: "home", sjBg: "home", fullBg: "home",
  tile: (S) => (isPro(S) && S.petsit.g.staff ? `돌봄 회사 · 직원 ${S.petsit.staff}명` : `단골 ${regulars(S.petsit)}가구`),
  side: (S) => (isPro(S) && S.petsit.g.staff ? `돌봄 회사 · 직원 ${S.petsit.staff}명` : `펫시팅 · 단골 ${regulars(S.petsit)}가구`),
  quick: (S) => (S.petsit.staff && S.petsit.care < careNeed(S.petsit, S) ? "ps_care" : S.petsit.homes.some((h) => h.done < h.wk && !h.dg) ? "ps_visit" : S.petsit.inq >= 1 ? "ps_meet" : "ps_promo"),
  cine: { ps_first: ["home", "펫시팅"], ps_trust: ["home", "펫시팅"], ps_company: ["home", "펫시팅"], ps_end_co: ["home", "펫시팅 엔딩"], ps_end_solo: ["home", "펫시팅 엔딩"], ps_end_lost: ["home", "펫시팅 엔딩"], ps_sp_first: ["home", "펫시팅"], ps_sp_master: ["home", "펫시팅"] },
  page(c) {
    css();
    if (STG_ON && typeof location !== "undefined" && /^#auto\d+.*petsit/.test(location.hash || "") && c.S.petsit && !c.S.petsit._psdemo) { const m = /-psst(\d)/.exec(location.hash); if (m) { c.S.petsit._psdemo = 1; demoStage(c.S, +m[1]); if (SPX.ON) demoSp(c.S, +m[1]); UL = stageTest(c.S, +m[1], /-psul\b/.test(location.hash)); } } // 12-01 시험 주소: …-petsit-psst0 ~ -psst3 (-psul 을 더 붙이면 해금 장면부터)
    const { S, won, esc, actRow, meter, boardHead, jo } = c, C = S.petsit, L = C.last, B = PS_BAL, pro = isPro(S) && C.g.staff, cap = homeCap(S), U = undFx(S); // 11-28 업의 이해도 효과(스위치가 꺼져 있으면 예전 그대로)
    const left = C.homes.reduce((a, h) => a + (SPX.ON && h.dg ? 0 : Math.max(0, h.wk - h.done)), 0), gs = gateStep(C);
    const allBtn = left > 1 && C.homes.filter((h) => !(SPX.ON && h.dg) && h.done < h.wk).length > 1 ? ` <button class="btn sm gold" data-psall="" style="float:right">약속 모두 다녀오기 ⚡${left}</button>` : ""; /* 12-21 한 번에 단추(집이 둘 이상일 때) */
    const home = (h) => { const due = h.wk - h.done; return `<div class="a6ps-h ${due > 0 ? "due" : h.wk ? "ok" : ""}"><div class="row"><span class="nm grow">${esc(h.n)}${h.trust >= B.trust.regular ? '<span class="tg r">단골</span>' : ""}${h.pre ? "" : '<span class="tg n">사전 만남 안 함</span>'}${h.hard ? '<span class="tg r">까다로운 집</span>' : ""}${SPX.ON ? spTags(S, h) : ""}</span>${due > 1 && !(SPX.ON && h.dg) ? `<button class="btn sm" data-psall="${h.id}" style="margin-right:4px">${due}주 한 번에 ⚡${due}</button>` : ""}${due > 0 && !(SPX.ON && h.dg) ? `<button class="btn sm gold" data-act="ps_visit" data-arg="${h.id}">방문 ⚡1</button>` : ""}</div>
      <div class="row" style="margin-top:4px"><span class="tiny muted">신뢰 ${Math.round(h.trust)}</span><div class="grow">${meter(h.trust, 100, h.trust >= B.trust.regular ? "var(--gold)" : "var(--pink)")}</div></div>
      <div class="a6ps-dots">${h.wk ? Array.from({ length: h.wk }, (_, i) => `<i class="${i < h.done ? "d" : "b"}"></i>`).join("") + `<span class="tiny muted" style="margin-left:4px">이번 달 약속 ${h.done}/${h.wk}주</span>` : `<span class="tiny muted">이번 달은 예약이 없어요</span>`}</div>${SPX.ON ? spHome(c, h, pro) : ""}</div>`; };
    const gates = gateOpen(C) ? `<div class="card"><h3>본업화 관문 <small>${gs < 0 ? "모두 통과" : `${gs}/5` /* 12-05 통과한 수(아래 '다음 단계' 칸 · 알림과 같게) */}</small></h3><div class="tiny muted">방문 돌봄만으로는 벌이가 작아요. 관문 다섯을 풀면 돌봄 회사가 돼요(유치원·호텔·직원).</div>
      <div class="a6ps-g">${GATES.map(([k, n], i) => `<div class="${C.g[k] ? "on" : i === gs ? "cur" : ""}">${C.g[k] ? "✓ " : ""}${n}</div>`).join("")}</div>
      ${gs >= 0 ? `<div class="tiny" style="margin-top:6px"><b>${GATES[gs][1]}</b> · ${esc(GATES[gs][2])}${GATES[gs][0] === "cert" ? ` (${C.certN}/${B.gate.certN})` : GATES[gs][0] === "reg" && C.regT != null ? ` · 심사 ${Math.max(1, C.regT - S.t)}개월 남음` : ""}</div><div class="acts" style="padding:0;margin-top:6px">${SPX.ON && GATES[gs][0] === "ins" ? actRow("ps_gate", "basic", `기본 보장 · 월 ${won(Math.round(B.gate.ins[1] * (S.pi || 1)))} · 사고 손실의 절반을 덮어요`) + actRow("ps_gate", "full", `넓은 보장 · 월 ${won(Math.round(B.gate.ins[2] * (S.pi || 1)))} · 사고 손실의 대부분을 덮어요`) : actRow("ps_gate", undefined, `${GATES[gs][1]} 관문 풀기${gateAmt(S, C, won)}`)}</div>` : ""}</div>` : `<div class="card" style="padding:8px 12px"><div class="tiny muted">지금 단골 ${regulars(C)}가구예요. 혼자 도는 동안은 벌이가 작아요.</div></div>`;
    const proCard = pro ? `<div class="card"><h3>돌봄 회사 <small>${C.br + 1}호점 · 직원 ${C.staff}/${staffCap(C)}명</small></h3>
      <div class="kv"><div><div class="k">유치원 회원</div><div class="v">${C.mem}/${SPX.ON ? Math.min(C.staff * B.pro.per, B.pro.dem * ((C.br || 0) + 1)) : C.staff * B.pro.per}</div></div><div><div class="k">지난달 호텔</div><div class="v">${L?.pro?.nights ?? 0}박</div></div><div><div class="k">사람 챙기기</div><div class="v ${C.care >= careNeed(C, S) ? "good" : "bad"}">${C.care}/${careNeed(C, S)}</div></div></div>
      <div class="tiny muted" style="margin-top:4px">직원 ${careEach(S)}명에 한 번씩 챙겨야 해요${U.pro ? ` ${UTAG}` : ""}. 못 챙기면 그만두거나 사고가 나요. 월급 1인 ${won(Math.round(B.pro.wage * (S.pi || 1)))}.</div>${SPX.ON ? spCo(c) : ""}
      <div class="acts" style="padding:0;margin-top:6px">${actRow("ps_care", undefined, U.pro ? `사람 챙기기 (지금은 ${careEach(S)}명에 한 번)` : undefined)}${SPX.ON ? SPX.teachable(S).map((k) => actRow("ps_care", "t=" + k, `사람 챙기기 · ${jo(SPX.SPECIES[k].n, "을", "를")} 가르치기`)).join("") : ""}${actRow("ps_mpromo")}${actRow("ps_hire", undefined, `시터 채용 · ${won(Math.round(B.gate.hireCost * (S.pi || 1)))}`)}${actRow("ps_branch", undefined, (C.br || 0) < 2 ? `지점 늘리기 · ${won(Math.round(B.pro.branch[(C.br || 0) + 1] * (S.pi || 1)))}` : undefined)}</div></div>` : "";
    if (STG_ON) { // ── 12-01 보드 단계화: 단계가 오르면 그제서야 칸이 나온다(끈 상태는 아래 예전 보드 그대로) ──
      const N = stageNext(S), g = N.g, NX = N.next, nw = (...ks) => (ks.some((k) => N.nw[k]) ? '<span class="a6ps-new">새로</span>' : ""), at = (...ks) => { const K = ks.filter((k) => N.nw[k]); return K.length ? ` data-psnew="${K.join(",")}"` : ""; };
      const visited = C.homes.some((h) => h.done > 0);
      const kv = g >= 1 ? `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">가구</div><div class="v">${C.homes.length}/${cap}${U.skilled ? `<span class="tiny gold"> +${PS_UND.extra}</span>` : ""}</div></div><div><div class="k">단골</div><div class="v">${regulars(C)}</div></div><div><div class="k">별점</div><div class="v">★${C.rating.toFixed(2)}</div></div></div>`
        : `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">맡은 집</div><div class="v">${C.homes.length}/${cap}</div></div></div>`;
      const und = g >= 1 || U.skilled ? (U.skilled ? `<div class="a6ps-one">${UTAG} 까다로운 집(노령·대형) ${PS_UND.extra}곳 더 · 사고 수습 판정 −${PS_UND.dc}</div>` : U.on ? `` : "") : "";
      const top = `<div class="card a6ps-stg"${at("book")}><h3>${pro ? "돌봄 회사" : "방문 펫시팅"}${nw("book")} <small>${g}단계${g === 3 ? "" : ` · ${STG_N[g]}`}</small></h3>${kv}${und}
        <div class="a6ps-one">방문은 <b class="gold">약속</b>이에요. 안 가면 그 집 신뢰가 크게 깎여요.${g >= 1 ? " 명절·휴가철(1·2·7·8·9·12월)엔 예약이 몰려요." : ""}</div>
        ${SPX.ON && C.invest ? `<div class="a6ps-one">한 번 든 돈 <b>${won(C.invest)}</b>(영업장·지점) · 달마다 남는 돈 <b class="${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</b></div>` : ""}
        ${C.clash && left ? `<div class="a6ps-clash">이번 달은 회사 일이 방문 약속과 부딪칠 것 같아요.</div>` : ""}
        ${g === 0 && C.inq < 1 && C.homes.length < cap ? `<div class="a6ps-tip">처음엔 나를 아는 사람이 없어요. <b class="gold">동네 소개 글</b>을 쓰면 다음 달 문의가 와요.</div>` : ""}</div>`;
      const wk = `<div class="sec">이번 달 방문 약속 <span class="${left ? "bad" : "muted"} small">· 남은 ${left}주</span>${allBtn}</div>
        <div class="a6ps-wk">${C.homes.length ? C.homes.slice().sort((a, b) => (b.wk - b.done) - (a.wk - a.done) || b.trust - a.trust).map(home).join("") : `<div class="a6ps-one">아직 맡은 집이 없어요. 문의가 오면 사전 만남부터 가요.</div>`}</div>`;
      const inq = `<div class="card a6ps-stg" style="margin-top:10px"${at("acc", "edu")}><div class="row"><b>새 문의</b>${nw("acc", "edu")}<span class="grow"></span><span class="${C.inq >= 1 ? "gold" : "muted"}">${Math.floor(C.inq)}건</span></div>
        ${SPX.ON ? spCards(c, g) : ""}<div class="acts">${C.inq >= 1 && !(SPX.ON && spShown(S, g)) ? actRow("ps_meet") + (g >= 1 ? actRow("ps_accept") : "") : ""}${C.inq >= 1 && hardOpen(S) && !(SPX.ON && spShown(S, g)) ? `<div class="tiny muted" style="margin:2px 0 4px">${hardTag(S)} 기본 정원은 찼지만 까다로운 집 ${hardN(S)}곳은 더 받을 수 있어요. 방문 약속이 하나 더 늘어요.</div>` + actRow("ps_meet", "hard", "까다로운 집 사전 만남 (노령·대형)") : ""}${actRow("ps_promo")}${g >= 1 || visited ? actRow("ps_report") : ""}${g >= 1 ? actRow("ps_edu") : ""}</div></div>`;
      const noteS = SPX.ON && g >= 1 ? spNote(c, at("note"), nw("note")) : "";
      const gateS = g >= 2 || gateOpen(C) ? (gateOpen(C) ? gates.replace('<div class="card"><h3>본업화 관문', `<div class="card"${at("gate")}><h3>본업화 관문${nw("gate")}`)
        : `<div class="card"${at("gate")}><h3>본업화 관문${nw("gate")} <small>닫힘</small></h3><div class="tiny muted">단골이 ${gateNeed()}가구에 못 미쳐 관문이 닫혀 있어요. 지금 ${regulars(C)}가구예요.${C.certN ? ` 자격 공부 ${C.certN}/${B.gate.certN}은 그대로 남아 있어요.` : ""}</div></div>`) : ""; // 12-05 P4: 2단계에서 관문이 아직 닫혀 있으면 잠긴 칸으로 보여 준다
      const coS = proCard ? proCard.replace('<div class="card"><h3>돌봄 회사', `<div class="card"${at("co")}><h3>돌봄 회사${nw("co")}`) : "";
      const next = `<div class="card a6ps-stg" style="margin-top:10px"><h3>${NX ? `다음 단계: ${esc(NX.name)}` : "끝 단계예요"} <small>지금 ${g}단계 · ${esc(N.name)}</small></h3>
        ${NX ? `${meter(N.pct, 100, "var(--gold)")}<div class="a6ps-items">${NX.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now}/${x.need}</b></span>`).join("")}</div>` : `<div class="a6ps-one">열 수 있는 것은 다 열었어요.</div>`}</div>`;
      return `${boardHead ? boardHead("petsit") : ""}${top}${wk}${inq}${noteS}${gateS}${coS}${next}`;
    }
    return `${boardHead ? boardHead("petsit") : ""}<div class="card"><h3>${pro ? "돌봄 회사" : "방문 펫시팅"} <small>${LV_N[C.lv]}</small></h3>
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(L?.profit ?? 0) >= 0 ? "good" : "bad"}">${won(L?.profit ?? 0)}</div></div><div><div class="k">가구</div><div class="v">${C.homes.length}/${cap}${U.skilled ? `<span class="tiny gold"> +${PS_UND.extra}</span>` : ""}</div></div><div><div class="k">단골</div><div class="v">${regulars(C)}</div></div><div><div class="k">별점</div><div class="v">★${C.rating.toFixed(2)}</div></div></div>
      ${U.skilled ? `<div class="tiny muted" style="margin-top:6px">${UTAG} 까다로운 집(노령·대형) ${PS_UND.extra}곳 더 받을 수 있음 · 사고 수습 판정 난이도 −${PS_UND.dc}</div>` : U.on ? `` : ""}
      <div class="tiny muted" style="margin-top:6px">방문은 <b class="gold">약속</b>이에요. 안 가면 그 집 신뢰가 크게 깎여요. 명절·휴가철(1·2·7·8·9·12월)엔 예약이 몰려요.</div>
      ${C.clash && left ? `<div class="a6ps-clash">이번 달은 회사 일이 방문 약속과 부딪칠 것 같아요.</div>` : ""}</div>
    <div class="sec">이번 달 방문 약속 <span class="${left ? "bad" : "muted"} small">· 남은 ${left}주</span>${allBtn}</div>
    <div class="a6ps-wk">${C.homes.length ? C.homes.slice().sort((a, b) => (b.wk - b.done) - (a.wk - a.done) || b.trust - a.trust).map(home).join("") : `<div class="tiny muted">아직 맡은 집이 없어요. 소개 글을 쓰면 문의가 와요.</div>`}</div>
    <div class="card" style="margin-top:10px"><div class="row"><b>새 문의</b><span class="grow"></span><span class="${C.inq >= 1 ? "gold" : "muted"}">${Math.floor(C.inq)}건</span></div>
      <div class="acts" style="padding:0;margin-top:6px">${C.inq >= 1 ? actRow("ps_meet") + actRow("ps_accept") : ""}${C.inq >= 1 && hardOpen(S) ? `<div class="tiny muted" style="margin:2px 0 4px">${hardTag(S)} 기본 정원은 찼지만 까다로운 집 ${hardN(S)}곳은 더 받을 수 있어요. 방문 약속이 하나 더 늘어요.</div>` + actRow("ps_meet", "hard", "까다로운 집 사전 만남 (노령·대형)") : ""}${actRow("ps_promo")}${actRow("ps_report")}${actRow("ps_edu")}</div></div>
    ${gates}${proCard}`;
  },
  // 12-05 2차 확인 창 규칙(ask_ui.js · ui.js doAct 가 행동 전에 부른다): 큰돈이 나가는 관문·채용·지점은 나가는 돈 · 달마다 드는 돈 · (모자라면) 사업자대출을 먼저 보여 준다. 금액은 엔진 act 와 같은 식
  ask(c, id, arg) {
    const { S, won } = c, C = S.petsit, B = PS_BAL, G = B.gate, pi = S.pi || 1, wage = `월급 ${won(Math.round(B.pro.wage * pi))}(1인)`, hire = Math.round(G.hireCost * pi);
    if (id === "ps_gate") { const k = GATES[gateStep(C)]?.[0];
      if (k === "place") { const pc = placeCost(S), tot = pc.dep + pc.fit; return { title: "영업장을 계약할까요?", cost: tot, costNote: `보증금 ${won(pc.dep)} · 시설 ${won(pc.fit)}`, monthly: `월세 ${won(Math.round(G.rent * pi))}`, loan: loanText(c, tot), yes: "계약하기" }; }
      if (k === "staff") return { title: "첫 직원을 뽑을까요?", cost: hire, costNote: "채용비", monthly: wage, note: "뽑으면 돌봄 회사가 돼요.", yes: "채용하기" };
      return null; }
    if (id === "ps_drop") { const h = C.homes.find((x) => x.id === arg); return h ? { title: "이 집을 다른 시터에게 넘길까요?", desc: h.n, lose: `신뢰 ${Math.round(h.trust)}${h.trust >= B.trust.regular ? " · 단골" : ""}`, note: "자리 하나가 비어요.", irreversible: true, yes: "넘기기" } : null; }
    if (id === "ps_hire") return { title: "시터를 채용할까요?", cost: hire, costNote: "채용비", monthly: wage, yes: "채용하기" };
    if (id === "ps_branch") { const n = (C.br || 0) + 1, need = Math.round(B.pro.branch[n] * pi), r0 = Math.round(G.rent * B.pro.rentX[n - 1] * pi), r1 = Math.round(G.rent * B.pro.rentX[n] * pi); return { title: `${n + 1}호점을 낼까요?`, cost: need, costNote: "지점 여는 비용", monthly: `월세 ${won(r0)} → ${won(r1)}`, loan: loanText(c, need), yes: "지점 내기" }; }
    return null;
  },
  bind(c) {
    if (typeof document !== "undefined" && c.q) c.q("[data-psall]", (el) => visitAll(c, el.dataset.psall || null)); /* 12-21 방문 한 번에 */
    if (!STG_ON || typeof document === "undefined") return;
    document.querySelectorAll("[data-psnew]").forEach((el) => el.addEventListener("pointerdown", () => { for (const k of el.dataset.psnew.split(",")) stageSeen(c.S, k); el.querySelectorAll(".a6ps-new").forEach((x) => x.remove()); c.save(); }, { once: true })); // '새로' 표시: 그 칸을 누르면 사라진다
    if (SPX.ON) c.q("[data-psask]", (el) => askWin(c, el.dataset.psask, el.dataset.pshard === "1"));
    if (SPX.ON) c.q("[data-pstip]", (el) => tipWin(c, el.dataset.pstip)); /* 12-19 돌봄 노트 창 */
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

// ───────── 12-19 종 장치 화면(PS_SPECIES_ON) ─────────
const hasPic = (k) => (GEN.ITEM_IMG || []).includes(k);
const pic = (k) => (hasPic(k) ? `<img class="a6ps-pic" src="img/item/${k}.webp" alt="" onerror="this.remove()">` : "");
const spPic = (k) => pic("ps_sp_" + k), kitPic = (k) => pic("ps_kit_" + k);
const firstSeen = (S, k) => !SPX.SPECIES[k].base && SPX.stage(S, k) < 1;
const spShown = (S, g) => g >= 1 && SPX.cards(S).some((x) => S.petsit.inq >= 1 || x.ref); // 문의가 카드로 보이는가(0단계 · 카드가 없을 때는 예전 단추)
function spTags(S, h) { const k = SPX.spOf(h), g = SPX.stage(S, k); return (firstSeen(S, k) ? '<span class="tg n">처음 보는 종</span>' : !SPX.SPECIES[k].base && g >= 3 ? `<span class="tg r">${SPX.stgName(k, 3)}</span>` : "") + (h.ref ? '<span class="tg">소개</span>' : "") + (h.dg ? '<span class="tg r">직원 담당</span>' : "") + (S.petsit.sp?.[k] ? `<button class="a6ps-nb" data-pstip="${k}">📒 노트</button>` : ""); } /* 12-19 그 종 돌봄 노트로 바로 */
function spHome(c, h, pro) { // 집 카드 아래: 확인한 것 · 처음 보는 종 안내 · 직원에게 맡김
  const { S, esc } = c, k = SPX.spOf(h), SP = SPX.SPECIES[k], N = S.petsit.sp?.[k]; let o = "";
  if (!SP.base) { o += `<div class="a6ps-ck">확인한 것: ${SP.q.map((q, i) => ((h.ck || []).includes(i) ? `<b>${esc(q)} ✓</b>` : N?.kit && (SP.kit?.kq || []).includes(i) ? `${esc(q)} (준비물)` : `<i>${esc(q)} —</i>`)).join(" · ")}</div>`;
    if (firstSeen(S, k)) o += `<div class="a6ps-one">${esc(SP.n)} 노트: ${SPX.SP_STG[0]} · 방문 신뢰가 절반만 올라요. 공부하거나 몇 번 다녀오면 풀려요.</div>`; }
  if (S.petsit.homes.length >= homeCap(S, true) && SPX.cards(S).length && !c.E.canAct(S, "ps_drop", h.id)) o += `<div class="row" style="margin-top:6px"><span class="tiny muted grow">자리가 다 찼어요. 새 문의를 받으려면 한 집을 넘겨요.</span><button class="btn sm" data-act="ps_drop" data-arg="${h.id}">넘기기</button></div>`;
  if (pro) { const why = h.dg ? null : SPX.dgWhy(S, h);
    o += h.dg ? `<div class="row" style="margin-top:6px"><span class="tiny muted grow">직원이 가요. 신뢰는 절반만 오르고 남는 돈은 직원 몫을 빼요.</span><button class="btn sm" data-act="ps_dg" data-arg="${h.id}">다시 내가</button></div>`
      : why ? (SP.base || !SP.teach || SPX.teachable(S).includes(k) || SPX.taught(S, k) ? `<div class="tiny muted" style="margin-top:6px">${esc(why)}</div>` : "") /* 아직 가르칠 수 없는 종에는 '가르쳐야' 줄을 미리 보이지 않는다 */
      : `<div class="row" style="margin-top:6px"><span class="grow"></span><button class="btn sm" data-act="ps_dg" data-arg="${h.id}">직원에게 맡김</button></div>`; }
  return o;
}
function spCards(c, g) { // 문의 카드: 받을 집을 고른다. 처음 보는 종(손에 익기 전)은 '물어볼 것' 창을 거친다
  const { S, esc } = c, C = S.petsit; if (!spShown(S, g)) return "";
  const hard = hardOpen(S), pre = hard ? "hard|" : "", L = SPX.cards(S).filter((x) => C.inq >= 1 || x.ref);
  const one = (x) => { const SP = SPX.SPECIES[x.sp], nm = SP.base ? `${x.area} · ${x.hn}` : `${x.area} · ${x.an} '${x.pet}'`, n = SPX.askN(S, x.sp), arg = `${pre}k=${x.id}`, w1 = c.E.canAct(S, "ps_meet", arg), w2 = c.E.canAct(S, "ps_accept", arg), dis = (w) => (w ? ` data-why="${esc(String(w))}" style="opacity:.5"` : "");
    return `<div class="a6ps-iq"><div class="row" style="margin-top:0"><span class="nm grow">${spPic(x.sp)}${esc(nm)}${firstSeen(S, x.sp) ? '<span class="tg n" style="margin-left:4px">처음 보는 종</span>' : ""}${x.ref ? '<span class="tg r" style="margin-left:4px">소개</span>' : ""}</span></div>
      ${firstSeen(S, x.sp) && SP.ask ? `<div class="say">"${esc(SP.ask.replace("{동물}", x.an))}"</div>` : x.ref ? `<div class="say">"${esc(SP.n)} 보시는 분이라고 들었어요."</div>` : ""}
      <div class="row">${n < 3 && !w1 ? `<button class="btn sm gold" data-psask="${x.id}" data-pshard="${hard ? 1 : 0}">사전 만남 ⚡1</button>` : `<button class="btn sm gold" data-act="ps_meet" data-arg="${arg}"${dis(w1)}>사전 만남 ⚡1</button>`}<button class="btn sm" data-act="ps_accept" data-arg="${arg}"${dis(w2)}>만남 없이 받기</button></div></div>`; };
  return `<div class="a6ps-one">어느 집을 받을지 골라요. 문의 ${Math.floor(C.inq)}건까지 받을 수 있어요.${hard ? ` ${hardTag(S)} 기본 정원은 찼지만 까다로운 집 ${hardN(S)}곳은 더 받을 수 있어요.` : ""}</div>${L.map(one).join("")}`;
}
function askWin(c, id, hard) { // 사전 만남: 물어볼 것 셋 중 둘
  const S = c.S, x = SPX.cards(S).find((k) => k.id === id); if (!x) return; const SP = SPX.SPECIES[x.sp], n = SPX.askN(S, x.sp), N = S.petsit.sp?.[x.sp]; let sel = [];
  c.openWin(`<div id="a6ps-askw"></div>`, (w) => {
    const box = w.querySelector("#a6ps-askw"), esc = c.esc;
    const paint = () => {
      box.innerHTML = `<h2>사전 만남 <button class="x" data-close>✕</button></h2><div class="small"><b>${esc(`${x.area} · ${x.an} '${x.pet}'`)}</b></div>
        <div class="small muted" style="margin-top:4px">${esc(c.jo(SP.n, "은", "는"))} ${SPX.stage(S, x.sp) < 1 ? "처음 보는 종이에요." : "아직 손에 익지 않았어요."} 보호자와 만나는 동안 셋 중 ${n}개만 물어볼 시간이 있어요. 안 물어본 것은 가서 부딪쳐요.</div>
        <div class="a6ps-qs">${SP.q.map((q, i) => `<button data-psq="${i}" class="${sel.includes(i) ? "on" : ""}">${sel.includes(i) ? "✓ " : ""}${esc(q)}${N?.kit && (SP.kit?.kq || []).includes(i) ? `<small>준비물(${esc(SP.kit.n)})이 덮어 줘요</small>` : (N?.lr || []).some((e) => SP.ev.find((v) => v.id === e)?.q === i) ? "<small>지난번에 한 번 겪었어요</small>" : ""}</button>`).join("")}</div>
        <button class="btn gold" data-psgo style="width:100%;margin-top:12px" ${sel.length === n ? "" : "disabled"}>${sel.length === n ? `이 ${n}개를 묻고 맡기 ⚡1` : `${n - sel.length}개 더 골라요`}</button>`;
      box.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => c.closeWin()));
      box.querySelectorAll("[data-psq]").forEach((b) => (b.onclick = () => { const i = +b.dataset.psq; sel = sel.includes(i) ? sel.filter((v) => v !== i) : sel.length < n ? [...sel, i] : [...sel.slice(1), i]; paint(); }));
      const go = box.querySelector("[data-psgo]"); if (go) go.onclick = () => { if (sel.length !== n) return; c.closeWin(); c.doAct("ps_meet", `${hard ? "hard|" : ""}k=${id}|q=${sel.slice().sort().join("")}`); };
    };
    paint();
  });
}
function spNote(c, at, nw) { // 돌봄 노트: 만난 종만 나온다(아직 못 만난 종은 칸에 없다)
  const { S, esc, won, meter } = c, C = S.petsit, M = SPX.met(S), TH = SPX.PS_SP.th, P = S.pi || 1; if (!M.length) return "";
  const row = (k) => { const SP = SPX.SPECIES[k], N = C.sp[k], g = SPX.stgOf(N.x), nx = TH[g + 1], pr = SPX.premOf(S, k), cost = SP.kit ? Math.round(SP.kit.cost * P) : 0, wE = c.E.canAct(S, "ps_edu", "s=" + k), wK = SP.kit && !N.kit ? c.E.canAct(S, "ps_kit", k) : null, dis = (w) => (w ? ` data-why="${esc(String(w))}" style="opacity:.5"` : "");
    const nT = SPX.tipsOf(S, k).length, tb = nT ? `<button class="btn sm" data-pstip="${k}">📒 노트 펼치기 · ${nT}줄</button>` : "";
    return `<div class="a6ps-nt">${spPic(k)}<div class="g"><div class="n">${g >= 3 ? "" : esc(SP.n) + " · "}${esc(SPX.stgName(k, g))}<small>${nx ? `${Math.floor(N.x)}/${nx}` : ""}${pr > 0 ? ` · 값 덤 +${Math.round(pr * 100)}%` : ""}${N.tch ? " · 직원도 봐요" : ""}</small></div>${nx ? meter(N.x - TH[g], nx - TH[g], "var(--gold)") : meter(1, 1, "var(--gold)")}
      ${N.kit ? `<div class="tiny muted" style="margin-top:3px">${kitPic(k)}${esc(SP.kit.n)} · ${esc(SP.kit.d)}</div>` : ""}
      ${SP.base || (g >= 3 && (!SP.kit || N.kit)) ? (tb ? `<div class="bts">${tb}</div>` : "") : `<div class="bts">${tb}${g < 3 ? `<button class="btn sm" data-act="ps_edu" data-arg="s=${k}"${dis(wE)}>공부 ⚡1</button>` : ""}${SP.kit && !N.kit ? `<button class="btn sm" data-act="ps_kit" data-arg="${k}"${dis(wK)}>${kitPic(k)}${esc(SP.kit.n)} ${won(cost)}</button>` : ""}</div>${SP.kit && !N.kit ? `<div class="tiny muted" style="margin-top:3px">${esc(SP.kit.d)}</div>` : ""}`}</div></div>`; };
  const lr = M.flatMap((k) => (C.sp[k].lr || []).map((e) => SPX.SPECIES[k].ev?.find((v) => v.id === e)?.learn).filter(Boolean));
  return `<div class="card a6ps-stg" style="margin-top:10px"${at}><h3>돌봄 노트${nw} <small>만난 종 ${M.length}갈래</small></h3>
    <div class="a6ps-one">방문 한 주 +${SPX.PS_SP.pts.visit} · 사건을 잘 넘기면 +${SPX.PS_SP.pts.good} · 틀려도 +${SPX.PS_SP.pts.bad} · 그 종 공부 +${SPX.PS_SP.pts.study}. 손에 익으면 물어볼 것을 다 묻고, 전문이 되면 값을 더 받아요.</div>
    ${M.map(row).join("")}
    ${lr.length ? `<div class="a6ps-one">배운 것: ${lr.map((t) => `"${esc(t)}"`).join(" · ")}</div>` : ""}</div>`;
}
function tipWin(c, k) { // 돌봄 노트 창: 그 종 노트에 적힌 팁만(아직 안 적힌 줄은 수도 조건도 안 보인다)
  const S = c.S, SP = SPX.SPECIES[k], N = S.petsit?.sp?.[k], esc = c.esc; if (!SP || !N) return;
  const L = SPX.tipsOf(S, k), g = SPX.stgOf(N.x), img = hasPic("ps_sp_" + k) ? `<img src="img/item/ps_sp_${k}.webp" alt="" onerror="this.remove()">` : "";
  c.openWin(`<h2>${esc(SP.n)} 돌봄 노트 <button class="x" data-close>✕</button></h2>
    <div class="a6ps-tw">${img}<div class="t"><b>${esc(SPX.stgName(k, g))}</b><br>다니면서 적어 둔 것들이에요. 다녀오고, 겪고, 공부할수록 한 줄씩 늘어요.</div></div>
    <ol class="a6ps-tl">${L.map((t) => `<li${t.ev ? ' class="ev"' : ""}>${esc(t.t)}</li>`).join("")}</ol>`, (w) => { w.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => c.closeWin())); });
}
function spCo(c) { // 돌봄 회사 칸: 맡긴 집 · 직원이 볼 줄 아는 종
  const { S, esc } = c, C = S.petsit, T = SPX.met(S).filter((k) => SPX.taught(S, k)).map((k) => SPX.SPECIES[k].n);
  return `<div class="a6ps-one">맡긴 집 <b>${SPX.dgN(C)}/${SPX.dgCap(C)}</b> · 직원 한 명이 ${SPX.PS_SP.dg.per}집까지 가요.${T.length ? ` 직원이 볼 줄 아는 종: ${esc(T.join(" · "))}.` : ""} 손에 익은 종은 사람 챙기기 때 하나씩 가르칠 수 있어요.</div>`;
}
// 시험 화면(-psst1 ~ -psst3): 종 집 · 노트 · 문의 카드를 그 단계답게 채운다
function demoSp(S, g) {
  const C = S.petsit; SPX.migrate(S); C.sp = C.sp || {}; C.iq = []; C.iqSeq = 0;
  const N = (k, x, o = {}) => { SPX.noteOf(S, k, true); Object.assign(C.sp[k], { x, up: SPX.stgOf(x), cr: 0 }, o); delete C.sp[k].tp; SPX.noteOf(S, k); /* 팁은 맞춘 점수·배운 것만큼 다시 */ };
  const H = (n, k, an, pet, trust, wk, done, ck, o = {}) => C.homes.push({ id: "H" + (++C.seq), n: `${n} · ${an} '${pet}'`, sp: k, an, pet, ck, trust, pre: true, since: S.t - 3, wk, done, ...o });
  const K = (k, area, o) => C.iq.push({ id: "K" + (++C.iqSeq), sp: k, area, ...o });
  if (g < 1) return;
  N("cat", g >= 2 ? 31 : 9); N("dog", g >= 2 ? 14 : 4);
  if (g === 1) { H("단지 끝 동 3층", "small", "햄스터", "모찌", 44, 1, 0, [0, 2]); N("small", 1); K("cat", "신축 아파트 12층", { hn: "고양이 세 마리 집" }); K("small", "오래된 주택 2층", { an: "토끼", pet: "보리" }); }
  if (g === 2) { H("단지 끝 동 3층", "small", "햄스터", "모찌", 72, 1, 1, [0, 2]); H("오래된 주택 2층", "bird", "왕관앵무", "두부", 48, 1, 0, [0, 1]); N("small", 13, { lr: ["sm_lock"], kit: 1 }); N("bird", 2); N("fish", 6, { lr: ["fs_beg"] }); C.inq = 2.2; K("dog", "공원 옆 아파트", { hn: "말티즈 한 마리 집" }); K("fish", "복층 원룸", { an: "새우 수조", pet: "방울이네" }); K("bird", "역 앞 오피스텔", { an: "사랑앵무", pet: "콩이" }); }
  if (g === 3) { H("언덕 위 빌라", "rept", "레오파드게코", "모찌", 42, 1, 0, [0, 1]); H("복층 원룸", "exo", "고슴도치", "밤이", 55, 1, 0, [0, 2]); N("small", 34, { lr: ["sm_lock", "sm_eat"], kit: 1, tch: 1 }); N("bird", 15, { lr: ["bd_seed"] }); N("fish", 12, { lr: ["fs_beg"], kit: 1 }); N("rept", 1); N("exo", 5, { lr: ["ex_gap"] }); C.homes[1].dg = 1; C.inq = 1.3; K("cat", "신축 아파트 12층", { hn: "고양이 두 마리 집" }); K("exo", "역 앞 오피스텔", { an: "페럿", pet: "호두" }); C.invest = 4300; }
}
