// 타로 보드 화면: 상담 큐(문의)·멘탈·단계 조건이 한눈에. 규약: engine/jobs/README.md
import * as TR from "../engine/jobs/tarot.js";
import { s2Card } from "../goal_ui.js"; // 12-08 묶음 C: 끝 단계 뒤 '다음 목표' 칸(책 내기)
import { bigAsk } from "../ask_ui.js"; // 12-05 2차: 큰돈·되돌릴 수 없는 일 확인 창 규칙
import * as TRU from "./tarot_rpg_ui.js"; // 12-15 상담 주제 RPG 화면(숨김 스위치 TR_RPG_ON 일 때만 부른다)

const MON = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표

export default {
  key: "tarot", ic: "spark", bg: "tarot", sjBg: "tarot", fullBg: "tarot",
  icons: { tr_read: "msg", tr_practice: "book", tr_card: "cam", tr_booth: "users", tr_kit: "pen", tr_agent: "brief" },
  tile: (S) => (S.tarot.lv >= 2 ? `Lv${S.tarot.lv} · 문의 ${S.tarot.queue}건` : `연습 노트 ${S.tarot.notes}/20`),
  side: (S) => `타로 Lv${S.tarot.lv}${S.tarot.brand ? " 브랜드" : ""}`,
  quick: (S) => { const T = S.tarot; if (T.agent) return null; if (T.lv === 1 && T.notes < 20) return "tr_practice"; if (T.queue > 0 || T.lv === 1) return "tr_read"; return "tr_card"; },
  cine: {
    tr_lv2: ["home", "타로"], tr_paid: ["online", "타로"], tr_lv3: ["online", "타로"], tr_lv4: ["cafe", "타로"], tr_lv5: ["tarot", "타로"],
    tr_brand: ["popup", "타로"], tr_heavy: ["home", "타로"],tr_end_wait: ["tarot", "타로 엔딩"], tr_end_goods: ["popup", "타로 엔딩"], tr_end_witch: ["home", "타로 엔딩"],
  },
  auto(c) { const T = c.S.tarot; Object.assign(T, { notes: 22, free: 10, reviews: 11, lv: 3, follow: 900, regulars: 3, rep: 45, queue: 12 }); TRU.auto(c); /* 12-15 주제 RPG 시험(-trrpg-trsc_…) */ },
  page(c) {
    if (TR.STG_ON) return stagePage(c); // 12-01 보드 단계화(끄면 아래 예전 보드 그대로)
    const { S, esc, won, boardHead, actRow, meter } = c, T = S.tarot, L = T.last;
    const lvn = TR.LV[T.lv - 1], nx = TR.nextNeed(S), nextLv = T.lv < 5 ? TR.LV[T.lv] : null;
    const unit = TR.unitPrice(S), cap = TR.capPerRead(S), dr = TR.drainPer(S);
    const mCol = S.mental < 30 ? "var(--red)" : S.mental < 50 ? "var(--gold)" : "var(--green)";
    const tags = [T.niche ? `<span class="tag purple">${esc(TR.NICHES[T.niche].n)} 전문</span>` : "", T.brand ? '<span class="tag gold">브랜드</span>' : "", T.agent ? '<span class="tag blue">위탁 중</span>' : "", T.room !== "none" ? `<span class="tag green">${T.room === "lease" ? "상담실" : "주말 공간"}</span>` : ""].join("");
    // 단계 점
    const dots = TR.LV.map((x, i) => `<span class="tag ${i < T.lv ? "gold" : ""}" style="font-size:12px">${i + 1}</span>`).join("");
    const steps = nx.length ? `<div class="steps">${nx.map((x) => { const ok = x.cur >= x.goal; return `<div class="${ok ? "done" : ""}"><span class="ck">${ok ? "✓" : ""}</span><span class="grow">${esc(x.n)} <b>${x.goal === 1 ? (ok ? "정함" : "아직") : `${Math.min(x.cur, x.goal).toLocaleString()}/${x.goal.toLocaleString()}${x.u || ""}`}</b></span></div>`; }).join("")}</div>` : '<div class="small good">모든 단계 완료. 이제 지키는 일만 남았다.</div>';
    const seas = TR.SEASON.map((v, i) => `<i class="${i === S.cal - 1 ? "now" : v >= 1.2 ? "pk" : ""}" style="height:${Math.round(v / 1.8 * 100)}%"></i>`).join("");
    const U = TR.undFx(S), pix = TR.priceIx(S); // 11-28 업의 이해도 효과(스위치가 꺼져 있으면 U.on 이 false 라 예전 그대로)
    const pbtn = TR.priceList(S).map((p, i) => `<button class="${pix === i ? "on" : ""}" data-trprice="${i}"><b>${p.n}</b>${i === 3 ? " " + UTAG : ""}<span class="tiny muted">단가 ×${p.m}${p.d ? " · " + p.d : ""}</span></button>`).join("");
    const nbtn = Object.entries(TR.NICHES).map(([k, n]) => `<button class="${T.niche === k ? "on" : ""}" data-trniche="${k}" ${T.lv < 4 ? "disabled" : ""}><b>${esc(n.n)}</b><span class="tiny muted">${esc(n.d)}</span></button>`).join("");
    const tog = (k, on, n, d, lock) => `<button class="${on ? "on" : ""}" data-trtog="${k}" ${lock ? "disabled" : ""}><b>${n} ${on ? "켬" : "끔"}</b><span class="tiny muted">${d}</span></button>`;
    // f30: 적중 기록부 · 매일 오는 손님 · 대목 패키지(조건이 있을 때만)
    const F = TR.TR_F30, hn = T.hitN + T.missN, hr = hn ? Math.round(T.hitN / hn * 100) : 0;
    const f30 = T.lv >= 3 ? `<div class="card"><h3>적중 기록부 <small>${hn ? `맞힘 ${T.hitN} · 빗나감 ${T.missN} · ${hr}%` : "아직 결과 없음"}</small></h3>
      <div class="pick">${[1, 2, 0].map((k) => `<button class="${(T.style ?? 1) === k ? "on" : ""}" data-trstyle="${k}"><b>${esc(F.style[k].n)}</b><span class="tiny muted">${esc(F.style[k].d)}</span></button>`).join("")}</div>
      ${T.buzzH >= 1 ? `<div class="tiny good" style="margin-top:4px">적중 입소문: 문의 +${Math.round(T.buzzH)}%</div>` : ""}
      ${T.hv ? `<div class="row small" style="margin-top:8px;background:var(--panel2);border-radius:8px;padding:6px 8px"><span class="grow">매일 오는 손님 ${T.hv.m}달째 · 멘탈 −${Math.min(F.heavy.drainMax, Math.round((F.heavy.drain + F.heavy.drainUp * T.hv.m) * 10) / 10)}/달</span><button class="btn sm" data-trcut="1">선 긋기</button></div>` : ""}
      ${TR.peakOn(S) ? `<div class="tiny gold" style="margin-top:6px">신년 운세 패키지 판매 중: 한 번에 ×${F.peak.cap} · 단가 ×${F.peak.unit}</div>` : ""}
      <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">자세히 ▾</summary><div class="tiny muted" style="margin-top:4px">읽은 리딩 일부는 맞았는지 결과가 돌아와요. 말투마다 효과는 위 단추에 적힌 대로예요. 10월엔 11·12·1월 대목 준비를 정해요.</div></details></div>` : "";
    const rooms = [["none", "온라인만", "고정비 0"], ["hourly", "주말 공간 대여", "월 12만 · 단가 +10%"], ["lease", "상담실 계약", "보증금 500·인테리어 300 · 월세 55 · 단가 +30%"]];
    return `${boardHead("tarot")}
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:linear-gradient(180deg,rgba(14,16,32,.15),rgba(14,16,32,.92)),url(img/bg_tarot.webp) center/cover;min-height:150px;padding:12px;display:flex;flex-direction:column;justify-content:flex-end">
        <div class="row wrap" style="gap:4px">${dots}<span class="grow"></span>${tags}</div>
        <h3 style="margin:6px 0 2px">타로 <small>Lv${T.lv} ${esc(lvn.n)}</small></h3>
        <div class="tiny" style="color:#ddd">"카드보다 상담이 본업." 손님은 카드가 아니라 들어 줄 사람을 찾아온다.</div>
      </div>
      <div style="padding:10px 12px">
        <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(T.hist.at(-1) || 0) >= 0 ? "good" : "bad"}">${won(T.hist.at(-1) || 0)}</div></div>
          <div><div class="k">평판</div><div class="v gold">${Math.round(T.rep)}</div></div>
          <div><div class="k">팔로워</div><div class="v">${Math.round(T.follow).toLocaleString()}</div></div>
          <div><div class="k">단골 · 재구매</div><div class="v">${T.regulars}명 · ${T.rebuy}%</div></div></div>
        ${U.pro ? `<div class="tiny muted" style="margin-top:6px">${UTAG} 손님이 단골로 남을 확률 +${Math.round((TR.TR_UND.reg - 1) * 100)}% · 단골의 재문의 +${Math.round((TR.TR_UND.rep - 1) * 100)}%</div>` : ""}
        <div class="sec" style="margin-top:8px">${nextLv ? `다음 단계 Lv${T.lv + 1} ${esc(nextLv.n)}` : T.brand ? "타로 브랜드 완성" : "브랜드 완성 조건"}</div>
        ${steps}
        <details style="margin-top:4px"><summary class="tiny muted" style="cursor:pointer">${nextLv ? "열리는 것" : T.brand ? "엔딩 조건" : "열리는 것"} 자세히 ▾</summary><div class="tiny muted">${nextLv ? `${esc(nextLv.open)}` : T.brand ? "재구매 30%·월 매출 200만 1년 → '예약 대기 3주의 리더' / 키트·굿즈가 상담을 넘으면 '카드 굿즈 브랜드'" : "매출 +, 부스가 워크숍으로, 굿즈 단가 +, 구독 상한 +"}</div></details>
      </div>
    </div>
    <div class="card"><h3>이번 달 상담 <small>${T.lv < 3 ? "무료 연습" : `건당 ${won(unit)}${T.tail ? " + 꼬리 질문" : ""}`}</small></h3>
      <div class="kv"><div><div class="k">${T.lv < 3 ? "무료 신청" : "대기 문의"}</div><div class="v ${T.queue >= 10 ? "bad" : T.queue ? "gold" : ""}">${T.lv === 1 ? "지인" : T.queue + "건"}</div></div>
        <div><div class="k">이번 달 읽음</div><div class="v">${T.served}건</div></div>
        <div><div class="k">한 번에</div><div class="v">약 ${cap}건</div></div>
        <div><div class="k">건당 멘탈</div><div class="v bad">−${(Math.round(dr * 100) / 100).toFixed(2)}</div></div></div>
      <div class="row small" style="margin-top:8px"><span>멘탈 <b style="color:${mCol}">${Math.round(S.mental)}</b></span><span class="grow"></span><span class="tiny muted">30 아래면 행동력 −2 · 0이면 번아웃</span></div>
      ${meter(S.mental, 100, mCol)}
      <div class="acts" style="padding:0;margin-top:8px">${actRow("tr_read", undefined, T.lv < 3 ? "무료 리딩 (후기 모으기)" : T.lv >= 4 ? "리딩·통화 상담" : "텍스트 리딩")}</div>
      ${L ? `<div class="tiny muted" style="margin-top:6px">지난달 문의 ${L.leads}건 · 읽음 ${L.served}건 · 매출 ${won(L.inc)}</div>` : ""}
      <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">문의 시즌: 연말·연초 몰림, 2월 정적 · 지금 ${S.cal}월 ▾</summary>
      <div class="season" style="height:36px">${seas}</div>
      <div class="season-l" style="font-size:12px">${MON.map((m) => `<span>${m}</span>`).join("")}</div>
      <div class="tiny muted" style="margin-top:6px">그달 안 읽은 문의는 40%만 예약 대기로 넘어가고 나머지는 떠나요(평판 −). 재능마켓 수수료 ${T.brand ? 10 : 18}%${T.room === "lease" ? "(상담실 대면은 절반)" : ""}.</div></details>
    </div>
    ${f30}
    ${T.lv >= 3 ? `<div class="card"><h3>가격과 운영</h3>
      <div class="pick">${pbtn}</div>
      ${U.on && !U.deep ? `<div class="tiny muted" style="margin-top:4px;opacity:.7">잠김 · 업의 이해도 장인(1,000점)부터 '${TR.TR_UND.deep.n}'(단가 ×${TR.TR_UND.deep.m})이 열려요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : ""}
      ${T.lv < 4 ? "" : `<div class="sec" style="margin-top:8px">전문 분야 ${T.niche ? "" : '<span class="bad small">· Lv5 조건</span>'}</div>
      <div class="pick">${nbtn}</div>`}
      <div class="sec" style="margin-top:8px">상담 방식</div>
      <div class="pick">${tog("boundary", T.boundary, "상담 범위 안내문", "30분·질문 3개: 멘탈 소모 −35%, 문의 −8%")}${T.lv < 4 ? "" : tog("tail", T.tail, "꼬리 질문 3,000원", "리딩당 수입 +, 평판 조금 −")}${T.lv < 4 && !T.subOn ? "" : tog("sub", T.subOn, "월 구독 리딩", `월 3.5만 · 지금 ${T.subs}명 · 리포트마다 멘탈 −`)}</div>
      ${T.lv < 4 ? '<div class="tiny muted" style="margin-top:6px;opacity:.6">잠김 · Lv4에 열려요: 전문 분야 3개 · 꼬리 질문 · 월 구독</div>' : ""}
    </div>` : ""}
    ${T.lv >= 4 ? `<div class="card"><h3>저절로 들어오는 돈 <small>${won(TR.autoOf(S))}/월</small></h3>
      <div class="kv"><div><div class="k">구독</div><div class="v">${T.subs}명</div></div><div><div class="k">리딩 키트</div><div class="v">${T.kits}개</div></div><div><div class="k">키트 작업</div><div class="v">${T.kitProg}%</div></div>${T.bot ? '<div><div class="k">챗봇 상품</div><div class="v">월 6만</div></div>' : ""}</div>
      ${T.kitProg ? meter(T.kitProg, 100, "var(--purple)") : ""}
      ${T.lv >= 5 ? `<div class="sec" style="margin-top:8px">상담 공간</div><div class="pick">${rooms.map(([k, n, d]) => `<button class="${T.room === k ? "on" : ""}" data-trroom="${k}"><b>${n}</b><span class="tiny muted">${d}</span></button>`).join("")}</div>` : ""}
    </div>` : ""}
    <div class="acts" style="padding:0">${actRow("tr_practice")}${actRow("tr_card")}${actRow("tr_booth", undefined, T.brand ? "'타로의 밤' 워크숍" : "플리마켓·카페 부스")}${T.lv >= 4 ? actRow("tr_kit") : ""}${T.lv >= 4 || T.agent ? actRow("tr_agent", undefined, T.agent ? "위탁 해지" : "후배 리더에게 위탁(투잡 칸 +1)") : ""}</div>`;
  },
  bind(c) {
    const done = (res) => { if (res && res.msg) c.toast([], res.msg); c.save(); c.render(); };
    c.q("[data-trprice]", (el) => { TR.setPrice(c.S, +el.dataset.trprice); done({ msg: `가격: ${TR.priceList(c.S)[TR.priceIx(c.S)].n}` }); });
    c.q("[data-trniche]", (el) => done(TR.setNiche(c.S, el.dataset.trniche)));
    // 12-05 2차 확인 창 규칙(ask_ui.js): 월 구독을 끄면 지금 구독자가 모두 0명이 된다(되돌릴 수 없음) → 구독자가 있을 때만 묻는다
    c.q("[data-trtog]", (el) => { const k = el.dataset.trtog, T = c.S.tarot, go2 = () => done(TR.toggle(c.S, k)); if (k !== "sub" || !T.subOn || !(T.subs > 0)) return go2();
      bigAsk(c, { title: "월 구독을 끌까요?", desc: "구독을 끝내면 지금 구독자가 모두 떠나요.", lose: `구독자 ${T.subs}명 · 월 ${c.won(Math.round(T.subs * 3.5 * (c.S.pi || 1)))}`, note: "다시 켜면 0명부터 모아요.", irreversible: true, danger: true, yes: "구독 끝내기", onYes: go2 }); });
    c.q("[data-trstyle]", (el) => done(TR.setStyle(c.S, +el.dataset.trstyle)));
    c.q("[data-trcut]", () => done(TR.cutHeavy(c.S)));
    // 12-05 2차 확인 창 규칙: 상담실 계약(보증금 + 인테리어 · 달마다 월세)과 계약 해지(인테리어값은 못 돌려받음). 금액은 엔진 TR.setRoom · 월 정산과 같은 식. 엔진이 거절할 때는 창 없이 거절 글 그대로
    c.q("[data-trroom]", (el) => { const k = el.dataset.trroom, S = c.S, T = S.tarot, pi = S.pi || 1, won = c.won, go2 = () => done(TR.setRoom(S, k)), dep = Math.round(500 * pi), all = Math.round(800 * pi), rent = Math.round(55 * pi);
      if (k === T.room || (!T.brand && T.lv < 5 && k !== "none")) return go2();
      if (k === "lease") { if (S.cash < all) return go2(); return bigAsk(c, { title: "상담실을 계약할까요?", cost: all, costNote: `보증금 ${won(dep)} · 인테리어 ${won(all - dep)}`, monthly: `월세 ${won(rent)}`, back: `해지하면 보증금 ${won(dep)}`, note: "인테리어값은 해지해도 못 돌려받아요. 단가 +30%.", yes: "계약하기", onYes: go2 }); }
      if (T.room === "lease") return bigAsk(c, { title: "상담실 계약을 끝낼까요?", back: `보증금 ${won(dep)}`, lose: `상담실(인테리어 ${won(all - dep)}) · 단가 +30%`, note: "다시 계약하면 보증금과 인테리어값을 또 내요.", irreversible: true, danger: true, yes: "해지하기", onYes: go2 });
      go2(); });
    if (TRU.on(c.S)) TRU.bind(c); // 12-15 상담 주제 RPG
    if (TR.STG_ON) {
      document.querySelectorAll("[data-trnew]").forEach((el) => el.addEventListener("pointerdown", () => { for (const k of el.dataset.trnew.split(",")) TR.stageSeen(c.S, k); el.querySelectorAll(".trx-new").forEach((x) => x.remove()); c.save(); }, { once: true }));
      if (UL && c.E.openScene) { const sc = UL; UL = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } // 시험 주소 -trul: 해금 장면
    }
  },
};

// ───────── 12-01 보드 단계화(TR_STAGE_ON) ─────────
// 단계 = 타로 Lv(1 친구 봐주기 → 2 온라인 무료 상담 → 3 단골 상담가 → 4 전문 상담가 → 5 상담실). 그 단계에서 쓰는 칸만 보이고, 열릴 칸은 '다음 단계' 카드에 🔒 이름만.
// 클래스는 trx- 로 시작(사이트 공통과 겹치지 않게). 시험 주소: #auto18-tarot-trst1 ~ -trst5 (-trul 을 더 붙이면 해금 장면부터)
let UL = null, DEMO = false;
function css() {
  if (typeof document === "undefined" || document.getElementById("trx-css")) return;
  const st = document.createElement("style"); st.id = "trx-css";
  st.textContent = `
.trx-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;vertical-align:middle;margin-left:4px}
.trx-one{font-size:12px;color:var(--muted);margin-top:5px;word-break:keep-all;line-height:1.45}
.trx-items{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12px;color:var(--muted)}
.trx-items b{color:var(--text)}.trx-items b.ok{color:var(--green)}
.trx-lock{display:inline-block;font-size:12px;color:var(--muted);border:1px dashed var(--line,rgba(255,255,255,.2));border-radius:999px;padding:1px 8px;margin:6px 4px 0 0;word-break:keep-all}
.trx-stg .acts{padding:0;margin-top:8px}
.trx-stg details{margin-top:6px}`;
  document.head.appendChild(st);
}
function stagePage(c) {
  css();
  const { S, esc, won, boardHead, actRow, meter } = c, T = S.tarot, L = T.last;
  if (!DEMO && typeof location !== "undefined") { const sm = /^#auto\d+.*-trst([1-5])/.exec(location.hash || ""); if (sm) { DEMO = true; UL = TR.stageTest(S, +sm[1], /-trul\b/.test(location.hash)); } }
  const N = TR.stageNext(S), g = N.g, NX = N.next;
  const nw = (k) => (N.nw[k] ? '<span class="trx-new">새로</span>' : ""), at = (...ks) => { const L2 = ks.filter((k) => N.nw[k]); return L2.length ? ` data-trnew="${L2.join(",")}"` : ""; };
  const unit = TR.unitPrice(S), cap = TR.capPerRead(S), dr = TR.drainPer(S);
  const mCol = S.mental < 30 ? "var(--red)" : S.mental < 50 ? "var(--gold)" : "var(--green)";
  const RP = TRU.on(S); // 12-15 상담 주제 RPG(끄면 아래 예전 그대로)
  const tags = [T.niche ? (RP ? TRU.nicheTag(S, esc) : `<span class="tag purple">${esc(TR.NICHES[T.niche].n)} 전문</span>`) : "", T.brand ? '<span class="tag gold">브랜드</span>' : "", T.agent ? '<span class="tag blue">위탁 중</span>' : "", T.room !== "none" ? `<span class="tag green">${T.room === "lease" ? "상담실" : "주말 공간"}</span>` : ""].join("");
  const dots = TR.STG_N.slice(1).map((x, i) => `<span class="tag ${i < g ? "gold" : ""}" style="font-size:12px">${i + 1}</span>`).join("");
  // 1) 머리: 지금 단계와 핵심 숫자(단계마다 늘어난다)
  const kv = g <= 2 ? `<div class="kv"><div><div class="k">후기</div><div class="v">${Math.floor(T.reviews)}개</div></div>${g >= 2 ? `<div><div class="k">팔로워</div><div class="v">${Math.round(T.follow).toLocaleString()}</div></div>` : `<div><div class="k">연습 노트</div><div class="v">${T.notes}건</div></div>`}</div>`
    : `<div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${(T.hist.at(-1) || 0) >= 0 ? "good" : "bad"}">${won(T.hist.at(-1) || 0)}</div></div><div><div class="k">평판</div><div class="v gold">${Math.round(T.rep)}</div></div><div><div class="k">팔로워</div><div class="v">${Math.round(T.follow).toLocaleString()}</div></div><div><div class="k">단골 · 재구매</div><div class="v">${T.regulars}명 · ${T.rebuy}%</div></div></div>`;
  const U = TR.undFx(S);
  const hero = `<div class="card" style="padding:0;overflow:hidden">
      <div style="background:linear-gradient(180deg,rgba(14,16,32,.15),rgba(14,16,32,.92)),url(img/bg_tarot.webp) center/cover;min-height:${g <= 2 ? 110 : 140}px;padding:12px;display:flex;flex-direction:column;justify-content:flex-end">
        <div class="row wrap" style="gap:4px">${dots}<span class="grow"></span>${tags}</div>
        <h3 style="margin:6px 0 2px">타로 <small>${g}단계 · ${esc(N.name)}</small></h3>
        <div class="tiny" style="color:#ddd">${g === 1 ? "카드 뜻보다 사람 얼굴을 먼저 읽는 연습부터." : "\"카드보다 상담이 본업.\" 손님은 들어 줄 사람을 찾아온다."}</div>
      </div>
      <div style="padding:10px 12px">${kv}${U.pro && g >= 3 ? `<div class="tiny muted" style="margin-top:6px">${UTAG} 단골로 남을 확률 +${Math.round((TR.TR_UND.reg - 1) * 100)}% · 재문의 +${Math.round((TR.TR_UND.rep - 1) * 100)}%</div>` : ""}</div></div>`;
  // 2) 이번 달 상담
  const mental = `<div class="row small" style="margin-top:8px"><span>멘탈 <b style="color:${mCol}">${Math.round(S.mental)}</b></span><span class="grow"></span><span class="tiny muted">30 아래면 행동력 −2 · 0이면 번아웃</span></div>${meter(S.mental, 100, mCol)}`;
  const main = g === 1 ? `<div class="card trx-stg"><h3>오늘 할 일 · 친구 봐주기</h3>
      <div class="trx-one">연습 노트로 카드 뜻을 익히고, 노트 5건부터 친구에게 무료로 읽어 줘요. 후기가 쌓여요.</div>
      ${mental}
      <div class="acts">${actRow("tr_practice")}${actRow("tr_read", undefined, "친구 무료 리딩")}</div></div>`
    : g === 2 ? `<div class="card trx-stg"${at("main", "card")}><h3>이번 달 무료 상담${nw("main")}</h3>
      <div class="kv"><div><div class="k">무료 신청(DM)</div><div class="v ${T.queue ? "gold" : ""}">${T.queue}건</div></div><div><div class="k">이번 달 읽음</div><div class="v">${T.served}건</div></div><div><div class="k">한 번에</div><div class="v">약 ${cap}건</div></div></div>
      <div class="trx-one">신청은 팔로워가 많을수록 늘어요. 오늘의 카드로 모아요.</div>
      ${mental}
      <div class="acts">${actRow("tr_read", undefined, "무료 리딩 (후기 모으기)")}${actRow("tr_card")}</div></div>`
    : `<div class="card trx-stg"${at("main")}><h3>이번 달 상담${nw("main")} <small>건당 ${won(unit)}${T.tail ? " + 꼬리 질문" : ""}</small></h3>
      <div class="kv"><div><div class="k">대기 문의</div><div class="v ${T.queue >= 10 ? "bad" : T.queue ? "gold" : ""}">${T.queue}건</div></div><div><div class="k">이번 달 읽음</div><div class="v">${T.served}건</div></div><div><div class="k">한 번에</div><div class="v">약 ${cap}건</div></div><div><div class="k">건당 멘탈</div><div class="v bad">−${(Math.round(dr * 100) / 100).toFixed(2)}</div></div></div>
      ${mental}
      <div class="acts">${actRow("tr_read", undefined, T.lv >= 4 ? "리딩·통화 상담" : "텍스트 리딩")}</div>
      ${L ? `<div class="tiny muted" style="margin-top:6px">지난달 문의 ${L.leads}건 · 읽음 ${L.served}건 · 매출 ${won(L.inc)}</div>` : ""}
      <details><summary class="tiny muted" style="cursor:pointer">문의 시즌: 연말·연초 몰림, 2월 정적 · 지금 ${S.cal}월 ▾</summary>
      <div class="season" style="height:36px">${TR.SEASON.map((v, i) => `<i class="${i === S.cal - 1 ? "now" : v >= 1.2 ? "pk" : ""}" style="height:${Math.round(v / 1.8 * 100)}%"></i>`).join("")}</div>
      <div class="season-l" style="font-size:12px">${MON.map((m) => `<span>${m}</span>`).join("")}</div>
      <div class="tiny muted" style="margin-top:6px">그달 안 읽은 문의는 40%만 예약 대기로 넘어가고 나머지는 떠나요(평판 −). 재능마켓 수수료 ${T.brand ? 10 : 18}%${T.room === "lease" ? "(상담실 대면은 절반)" : ""}.</div></details></div>`;
  // 3) 다음 단계
  const nextS = `<div class="card trx-stg"><h3>${NX ? `다음 단계: ${esc(NX.name)}` : T.brand ? "타로 브랜드 완성" : "브랜드까지"} <small>지금 ${g}단계</small></h3>
      ${NX ? `${meter(N.pct, 100, "var(--gold)")}<div class="trx-items">${NX.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.need === 1 ? (x.ok ? "정함" : "아직") : `${Math.min(x.now, x.need).toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}${x.u || ""}`}</b></span>`).join("")}</div><div>${NX.locks.map((n) => `<span class="trx-lock">🔒 ${esc(n)}</span>`).join("")}</div>`
        : T.brand ? `<div class="trx-one">재구매 30%·월 매출 200만을 1년 지키면 '예약 대기 3주의 리더', 키트·굿즈가 상담을 넘으면 '카드 굿즈 브랜드'.</div>`
        : `<div class="trx-items">${TR.nextNeed(S).map((x) => `<span>${esc(x.n)} <b class="${x.cur >= x.goal ? "ok" : ""}">${Math.min(Math.round(x.cur), x.goal).toLocaleString("ko-KR")}/${x.goal.toLocaleString("ko-KR")}${x.u || ""}</b></span>`).join("")}</div><div class="trx-one">브랜드가 되면 매출 +, 부스가 워크숍으로, 굿즈 단가 +, 구독 상한 +.</div>`}</div>`;
  // 4) 적중 기록부(첫 말투 장면을 본 뒤에)
  const F = TR.TR_F30, hn = T.hitN + T.missN, hr = hn ? Math.round(T.hitN / hn * 100) : 0;
  const f30 = g >= 3 && (T.styleSeen || hn || T.hv || TR.peakOn(S)) ? `<div class="card trx-stg"><h3>적중 기록부 <small>${hn ? `맞힘 ${T.hitN} · 빗나감 ${T.missN} · ${hr}%` : "아직 결과 없음"}</small></h3>
      <div class="pick">${[1, 2, 0].map((k) => `<button class="${(T.style ?? 1) === k ? "on" : ""}" data-trstyle="${k}"><b>${esc(F.style[k].n)}</b><span class="tiny muted">${esc(F.style[k].d)}</span></button>`).join("")}</div>
      ${T.buzzH >= 1 ? `<div class="tiny good" style="margin-top:4px">적중 입소문: 문의 +${Math.round(T.buzzH)}%</div>` : ""}
      ${T.hv ? `<div class="row small" style="margin-top:8px;background:var(--panel2);border-radius:8px;padding:6px 8px"><span class="grow">매일 오는 손님 ${T.hv.m}달째 · 멘탈 −${Math.min(F.heavy.drainMax, Math.round((F.heavy.drain + F.heavy.drainUp * T.hv.m) * 10) / 10)}/달</span><button class="btn sm" data-trcut="1">선 긋기</button></div>` : ""}
      ${TR.peakOn(S) ? `<div class="tiny gold" style="margin-top:6px">신년 운세 패키지 판매 중: 한 번에 ×${F.peak.cap} · 단가 ×${F.peak.unit}</div>` : ""}
      <details><summary class="tiny muted" style="cursor:pointer;display:inline-block">자세히 ▾</summary><div class="tiny muted" style="margin-top:4px">읽은 리딩 일부는 맞았는지 결과가 돌아와요. 말투마다 효과는 위 단추에 적힌 대로예요. 10월엔 11·12·1월 대목 준비를 정해요.</div></details></div>` : "";
  // 5) 가격과 운영(3단계부터, 4단계에 전문 분야·꼬리 질문·구독)
  const pix = TR.priceIx(S), tog = (k, on, n, d) => `<button class="${on ? "on" : ""}" data-trtog="${k}"><b>${n} ${on ? "켬" : "끔"}</b><span class="tiny muted">${d}</span></button>`;
  const priceS = g >= 3 ? `<div class="card trx-stg"${at("price", "niche")}><h3>가격과 운영${nw("price")}</h3>
      <div class="pick">${TR.priceList(S).map((p, i) => `<button class="${pix === i ? "on" : ""}" data-trprice="${i}"><b>${p.n}</b>${i === 3 ? " " + UTAG : ""}<span class="tiny muted">단가 ×${p.m}${p.d ? " · " + p.d : ""}</span></button>`).join("")}</div>
      ${U.on && !U.deep ? `<div class="tiny muted" style="margin-top:4px;opacity:.7">잠김 · 업의 이해도 장인(1,000점)부터 '${TR.TR_UND.deep.n}'(단가 ×${TR.TR_UND.deep.m})이 열려요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : ""}
      ${g >= 4 ? `<div class="sec" style="margin-top:8px">${RP ? "간판 주제" : "전문 분야"}${nw("niche")}${T.niche ? "" : ' <span class="bad small">· 다음 단계 조건</span>'}</div>${RP ? TRU.nichePick(c) : `<div class="pick">${Object.entries(TR.NICHES).map(([k, n]) => `<button class="${T.niche === k ? "on" : ""}" data-trniche="${k}"><b>${esc(n.n)}</b><span class="tiny muted">${esc(n.d)}</span></button>`).join("")}</div>`}` : ""}
      <div class="sec" style="margin-top:8px">상담 방식</div>
      <div class="pick">${tog("boundary", T.boundary, "상담 범위 안내문", "30분·질문 3개: 멘탈 소모 −35%, 문의 −8%")}${g >= 4 ? tog("tail", T.tail, "꼬리 질문 3,000원", "리딩당 수입 +, 평판 조금 −") : ""}${g >= 4 || T.subOn ? tog("sub", T.subOn, "월 구독 리딩", `월 3.5만 · 지금 ${T.subs}명 · 리포트마다 멘탈 −`) : ""}</div></div>` : "";
  // 6) 저절로 들어오는 돈(4단계) · 상담 공간(5단계)
  const rooms = [["none", "온라인만", "고정비 0"], ["hourly", "주말 공간 대여", "월 12만 · 단가 +10%"], ["lease", T.room === "lease" ? "상담실 계약 중" : "상담실 계약", T.room === "lease" ? `월세 ${won(Math.round(55 * (S.pi || 1)))}/월 · 단가 +30%` : `보증금 ${won(Math.round(500 * (S.pi || 1)))}·인테리어 ${won(Math.round(800 * (S.pi || 1)) - Math.round(500 * (S.pi || 1)))} · 월세 ${won(Math.round(55 * (S.pi || 1)))} · 단가 +30%`] /* 12-05 2차: 월세를 적는다. 계약한 뒤에는 '계약 중 · 월세' */];
  const kitS = g >= 4 ? `<div class="card trx-stg"${at("kit", "room")}><h3>저절로 들어오는 돈${nw("kit")} <small>${won(TR.autoOf(S))}/월</small></h3>
      <div class="kv"><div><div class="k">구독</div><div class="v">${T.subs}명</div></div><div><div class="k">리딩 키트</div><div class="v">${T.kits}개</div></div><div><div class="k">키트 작업</div><div class="v">${T.kitProg}%</div></div>${T.bot ? '<div><div class="k">챗봇 상품</div><div class="v">월 6만</div></div>' : ""}</div>
      ${T.kitProg ? meter(T.kitProg, 100, "var(--purple)") : ""}
      ${g >= 5 ? `<div class="sec" style="margin-top:8px">상담 공간${nw("room")}</div><div class="pick">${rooms.map(([k, n, d]) => `<button class="${T.room === k ? "on" : ""}" data-trroom="${k}"><b>${n}</b><span class="tiny muted">${d}</span></button>`).join("")}</div>` : ""}</div>` : "";
  // 7) 다른 할 일(열린 것만)
  const more = [g >= 2 ? actRow("tr_practice") : "", g >= 3 ? actRow("tr_card") : "", g >= 3 ? actRow("tr_booth", undefined, T.brand ? "'타로의 밤' 워크숍" : "플리마켓·카페 부스") : "", g >= 4 ? actRow("tr_kit") : "", g >= 4 || T.agent ? actRow("tr_agent", undefined, T.agent ? "위탁 해지" : "후배 리더에게 위탁(투잡 칸 +1)") : ""].join("");
  const moreNw = g >= 3 && (N.nw.booth || N.nw.kit) ? '<span class="trx-new">새로</span>' : "";
  const moreS = more ? `<div class="sec"${at("booth", "kit")}>다른 할 일${moreNw}</div><div class="acts" style="padding:0">${more}</div>` : "";
  return `${boardHead("tarot")}${hero}${main}${RP ? TRU.topicCard(c, g) : ""}${nextS}${NX ? "" : s2Card(S, "tarot", esc)}${f30}${priceS}${kitS}${moreS}`;
}
