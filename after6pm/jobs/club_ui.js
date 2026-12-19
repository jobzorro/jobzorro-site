// 취미 모임 보드(달력형): 이번 달 모임 달력 → 회원 띠(8명·20명 눈금) → 회비·대관료·남는 돈. 규약: engine/jobs/README.md
// 12-01 보드 단계화(스위치 CB_STAGE_ON, 기본 켬): 1 소모임 = 달력·진행·모집·뒤풀이만 → 2 정기 모임(8명) 회원 띠·모임 장부 → 3 유료 커뮤니티(20명 + 연 지 6달) 회비 단계·부운영진 → 4 동네 브랜드(20명+ 12달. 12-05~12-15 에는 24달) 모임 연혁. 꺼져 있으면 예전 보드 그대로
import * as CL from "../engine/jobs/club.js";
import { s2Card } from "../goal_ui.js"; // 12-08 묶음 C: 끝 단계 뒤 '다음 목표' 칸(연합 행사 열기)

const DOW = ["월", "화", "수", "목", "금", "토", "일"];
const UTAG = '<span class="tag gold" style="font-size:12px">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표
let UL = null; // 시험 주소(-clul)로 만든 해금 장면: 보드를 그린 뒤 한 번 띄운다
function css() {
  if (typeof document === "undefined" || document.getElementById("a6cl-stg-css")) return;
  const st = document.createElement("style"); st.id = "a6cl-stg-css";
  st.textContent = `.a6cl-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;vertical-align:middle}
.a6cl-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6cl-items{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12.5px;color:var(--muted)}.a6cl-items b.ok{color:var(--green)}
.a6cl-bars{display:flex;align-items:flex-end;gap:3px;height:44px;margin-top:8px}.a6cl-bars i{flex:1;min-width:0;border-radius:3px 3px 0 0;background:var(--green)}.a6cl-bars i.neg{background:var(--red)}`;
  document.head.appendChild(st);
}
function demoBase(S) { // 시험용 모임(#auto18-club): 와인 모임 회원 14명
  S.hb.cnt.wine = Math.max(S.hb.cnt.wine || 0, 9); S.hb.cnt.book = Math.max(S.hb.cnt.book || 0, 7);
  Object.assign(S.club, { kind: "wine", members: 14, sat: 72, run: 2, months: 9, peak: 14, lv: 1, last: { members: 14, joined: 3, left: 1, rev: 112, cost: 75, profit: 37, hosted: 4, rent: 48, sat: 72, cap: 16 } });
}
// 시험 주소 -clst1 ~ -clst4: 그 단계의 상태로 맞춘다(-clul 을 더 붙이면 해금 장면부터). 스위치가 켜졌을 때만
function demoStage(S, g) {
  const C = S.club; if (!CL.STG_ON || !C.kind) return;
  if (g === 0) { Object.assign(C, { kind: null, members: 0, lv: 0, last: null }); return; } // 모임 만들기 전(종목 고르기)
  const m = [0, 5, 13, 22, 24][g] || C.members;
  Object.assign(C, { members: m, lv: g - 1, fullRun: g >= 4 ? 26 : g === 3 ? 3 : 0, peak: Math.max(C.peak || 0, m), months: [0, 2, 9, 16, 30][g], cum: [0, 20, 310, 980, 2650][g], run: g === 1 ? 1 : 2, sub: false });
  if (g >= 3) { C.kind = "board"; C.members = m; C.wait = g >= 4 ? 4 : 0; } // 와인 모임은 정원 16명이라 20명을 넘길 수 없다 → 보드게임 모임(정원 24)으로
  if (g >= 4) C.hist = [60, 72, 81, 64, 90, 95, 88, 102, 97, 110, 104, 118];
  C.last = { members: C.members, joined: g === 1 ? 2 : 3, left: 1, rev: Math.round(C.members * CL.feeOf(S)), cost: 40, profit: Math.round(C.members * CL.feeOf(S)) - 40, hosted: 4, rent: 48, sat: Math.round(C.sat), cap: CL.capOf(S) };
}
export default {
  key: "club", ic: "users", bg: "cafe", sjBg: "cafe", fullBg: "cafe",
  icons: { cl_open: "users", cl_host: "msg", cl_promo: "cam", cl_after: "glass", cl_fee: "coin", cl_sub: "brief", cl_partner: "door", cl_close: "door" },
  tile: (S) => (S.club.kind ? `${CL.KINDS[S.club.kind].n} · ${S.club.members}명` : "모임 만들기 전"),
  side: (S) => `취미 모임 ${S.club.members}명`,
  quick: (S) => (!S.club.kind ? "cl_open" : S.club.run < CL.CL_BAL.weeks - (S.club.sub ? 2 : 0) ? "cl_host" : "cl_promo"),
  cine: { cl_first: ["cafe", "취미 모임"], cl_full: ["cafe", "취미 모임"], cl_end_wait: ["cafe", "취미 모임 엔딩"], cl_end_empty: ["home", "취미 모임 엔딩"] },
  auto: (c) => demoBase(c.S),
  page(c) {
    // 12-01 시험 주소(#auto18-club): 자동 진행 동안 모임을 안 열어 회원이 다 빠져 "모임 만들기 전"으로 나오던 것 → 보드를 처음 그릴 때 시험용 모임을 다시 깐다(-clstN 이면 그 단계로)
    if (typeof location !== "undefined" && /^#auto\d+.*club/.test(location.hash || "") && c.S.club && !c.S.club.demoOff) { c.S.club.demoOff = 1; demoBase(c.S); const sm = CL.STG_ON && /-clst(\d)/.exec(location.hash || ""); if (sm) { demoStage(c.S, +sm[1]); UL = CL.stageTest(c.S, +sm[1], /-clul\b/.test(location.hash)); } }
    const { S, esc, won, boardHead, actRow } = c, C = S.club, B = CL.CL_BAL;
    if (CL.STG_ON) { css(); CL.stageOf(S); }
    if (!C.kind) {
      const ks = CL.myKinds(S);
      const pick = ks.length ? ks.map((k) => { const K = CL.KINDS[k]; return `<button class="btn" style="display:block;width:100%;text-align:left;margin-top:6px" data-act="cl_open" data-arg="${k}"><b>${esc(K.n)}</b> <span class="tiny gold">⚡1</span><div class="tiny muted">월 회비 ${won(CL.kindFee(S, k))} · 정원 ${K.cap}명 · ${esc(K.d)} · 다닌 횟수 ${S.hb.cnt[k] || 0}번</div></button>`; }).join("") : `<div class="small muted">모이는 취미(와인·독서·보드게임·러닝·밴드·사진·여행·축구 관람)를 ${B.need}번 넘게 다니면 열 수 있어요.</div>`;
      return `${boardHead("club")}<div class="card"><h3>취미 모임 <small>모임 만들기 전</small></h3><div class="small">다녀 본 취미 중에서 종목을 골라요. 같이 다니던 사람들이 첫 회원이 돼요.</div>${pick}</div>${SJ_PARTNER(c)}`;
    }
    const K = CL.KINDS[C.kind], L = C.last, cap = CL.capOf(S), fee = CL.feeOf(S), v = CL.venueOf(S), need = B.weeks - (C.sub ? 2 : 0);
    // 달력: 4주. 모임 요일(목)에 진행한 주는 채우고, 남은 주는 빈 칸
    const day = 3, weeks = [0, 1, 2, 3].map((w) => `<div class="a6cl-wk">${DOW.map((d, i) => { const meet = i === day, done = meet && (w < C.run || (C.sub && w >= 2)); return `<i class="${meet ? (done ? "on" : "meet") : ""}">${meet ? (done ? "✓" : w + 1) : ""}</i>`; }).join("")}</div>`).join("");
    const cal = `<div class="a6cl-cal"><div class="a6cl-wk hd">${DOW.map((d, i) => `<i class="${i === day ? "meet" : ""}">${d}</i>`).join("")}</div>${weeks}</div>`;
    // 회원 띠: 점 하나가 한 명. 8명·정기 모임 기준(20명. 정원이 그보다 작은 종목은 그 정원) 눈금
    const full = typeof CL.fullOf === "function" ? CL.fullOf(S) : B.full; // 12-05 2차: 엔진이 새로 내보낸 fullOf(= min(20, 그 종목 정원))를 쓴다. 함수가 없는 엔진이면 예전 값(20)
    const shown = Math.max(cap, 24), dots = Array.from({ length: shown }, (_, i) => `<i class="${i < C.members ? (L && i >= C.members - L.joined ? "new" : "in") : i < cap ? "" : "x"}${i === B.thin - 1 || i === full - 1 ? " tick" : ""}"></i>`).join("");
    const stage = C.members < B.thin ? `썰렁해요 · ${B.thin}명이 되면 입소문이 나요` : C.members < full ? `정기 모임 · ${full}명이 되면 대기 명단이 생겨요` : C.wait > 0 ? `대기 ${C.wait}명 · 회비를 올릴 수 있어요` : "꽉 찬 모임";
    const satCol = C.sat < 45 ? "var(--red)" : C.sat < 65 ? "var(--gold)" : "var(--green)";
    // 11-28 업의 이해도 효과(숙련 300): 탈퇴 조짐 · 정원 확대. 스위치가 꺼져 있으면 U.on 이 false 라 예전 그대로
    const U = CL.undFx(S), O = U.open ? CL.outlook(S) : null;
    const omen = O ? `<div class="tiny" style="margin-top:6px;padding:6px 8px;border-radius:8px;background:var(--panel2)">${UTAG} <b class="${O.lv === 2 ? "bad" : O.lv === 1 ? "gold" : "good"}">탈퇴 조짐: 이대로면 다음 달 약 ${O.n}명</b><span class="muted"> · ${O.why.length ? esc(O.why.join(" · ")) : "평소 수준이에요"}</span></div>` : U.on ? `<div class="tiny muted" style="margin-top:6px;opacity:.7">잠김 · 업의 이해도 숙련(300점)부터 탈퇴 조짐이 미리 보이고 정원이 늘어요. 지금 ${Math.round(U.v).toLocaleString()}점</div>` : "";
    const calCard = (sub) => `<div class="card"><h3>${esc(K.n)} <small>${sub}</small></h3>
      <div class="row" style="gap:10px;align-items:flex-start">${cal}<div class="grow"><div class="tiny muted">이번 달 진행</div><div style="font-size:22px;font-weight:900">${Math.min(B.weeks, C.run + (C.sub ? 2 : 0)) /* 12-05 엔진과 같은 셈(부운영진 몫을 더해도 4를 넘지 않는다) */}<span class="small muted">/${B.weeks}</span></div><div class="tiny muted" style="margin-top:6px">만족도</div><div style="font-size:18px;font-weight:900;color:${satCol}">${Math.round(C.sat)}</div>${C.sub ? '<div class="tiny blue" style="margin-top:4px">부운영진이 절반 진행</div>' : ""}</div></div>
      <div class="tiny muted" style="margin-top:8px">${C.run < need ? `이번 달 ${need - C.run}번 더 진행해야 해요. 빠지면 만족도가 내려가요.` : "이번 달 모임은 다 진행했어요."}</div>`;
    const feeRow = `<div class="row" style="margin-top:8px;gap:6px"><span class="small grow">회비 단계 <b>×${B.fees[C.fi ?? 1]}</b></span><button class="btn sm" data-act="cl_fee" data-arg="down">내리기</button><button class="btn sm" data-act="cl_fee" data-arg="up">올리기</button></div>`;
    const kv = `<div class="kv"><div><div class="k">월 회비</div><div class="v">${won(fee)}</div></div><div><div class="k">대관료</div><div class="v ${v === "rent" ? "bad" : "good"}">${v === "mine" ? "내 지점" : v === "none" ? "없음" : L ? won(L.rent) : won(Math.round(B.rentPer * B.weeks * c.SYN.pi(S)))}</div></div><div><div class="k">지난달 남은 돈</div><div class="v ${L && L.profit < 0 ? "bad" : "good"}">${L ? won(L.profit) : "-"}</div></div></div>`;
    const desc = `<div class="tiny muted" style="margin-top:4px">${esc(K.d)}${v === "rent" ? ". 파티룸 지점이 있으면 대관료가 0이 돼요" : ""}</div>`;
    if (CL.STG_ON) return staged(c, { K, L, cap, fee, v, dots, stage, omen, U, calCard, feeRow, kv, desc });
    return `${boardHead("club")}
    ${calCard(esc(CL.LV[C.lv].n))}
    </div>
    <div class="card"><div class="row"><b>회원 ${C.members}명</b><span class="grow"></span><span class="tiny muted">정원 ${cap}명${v === "mine" ? " · 내 파티룸" : ""}${U.open ? ` ${UTAG}` : ""}</span></div>
      <div class="a6cl-mem">${dots}</div><div class="tiny muted">${stage}${L ? ` · 지난달 +${L.joined} −${L.left}` : ""}</div>${omen}</div>
    <div class="card">${kv}
      ${feeRow}
      ${desc}</div>
    ${actRow("cl_host")}${actRow("cl_promo")}${actRow("cl_after")}${actRow("cl_sub", undefined, C.sub ? "부운영진 해제" : "부운영진 세우기")}${SJ_PARTNER(c)}
    <div class="row" style="margin-top:8px"><span class="grow"></span><button class="btn sm danger" data-act="cl_close">모임 접기</button></div>`;
  },
  // 12-05 2차 확인 창 규칙(ask_ui.js · ui.js doAct 가 행동 전에 부른다): 모임 접기는 되돌릴 수 없다(회원 · 모임 등급 · 구독과 선결제 설정이 모두 0으로)
  ask(c, id) {
    const C = c.S.club; if (id !== "cl_close" || !C?.kind) return null;
    return { title: "모임을 접을까요?", desc: "회원들에게 마지막 공지를 올리고 모임을 닫아요.", lose: `회원 ${C.members}명 · 모임 등급 · 정기 구독과 운영 설정`, note: "다시 열면 회원 0명부터 시작해요.", irreversible: true, danger: true, yes: "접는다" };
  },
  bind(c) {
    if (!CL.STG_ON || typeof document === "undefined") return;
    document.querySelectorAll("[data-clnew]").forEach((el) => el.addEventListener("pointerdown", () => { CL.stageSeen(c.S, el.dataset.clnew); el.querySelector(".a6cl-new")?.remove(); c.save(); }, { once: true })); // '새로' 표시: 그 칸을 누르면 사라진다
    if (UL && c.E.openScene) { const sc = UL; UL = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } // 시험 주소 -clul: 해금 장면
  },
};
// 12-01 단계 보드. 단계가 오르면 그제서야 칸이 나온다. 이미 쓰고 있던 설정(바꾼 회비 · 부운영진)은 단계와 상관없이 보인다(예전 저장)
function staged(c, P) {
  const { S, esc, won, boardHead, actRow, meter } = c, C = S.club, B = CL.CL_BAL, N = CL.stageNext(S), g = N.g, NX = N.next, L = P.L;
  const nw = (k) => (N.nw[k] ? ` <span class="a6cl-new">새로</span>` : ""), at = (k) => (N.nw[k] ? ` data-clnew="${k}"` : "");
  const one = `<div class="tiny muted" style="margin-top:4px">회원 <b>${C.members}</b>/${P.cap}명 · 월 회비 ${won(P.fee)} · 지난달 남은 돈 <b class="${L && L.profit < 0 ? "bad" : ""}">${L ? won(L.profit) : "-"}</b></div>`;
  const main = `${P.calCard(`${Math.max(1, g)}단계 · ${esc(CL.STG_N[Math.max(1, g)])}`)}${g < 2 ? one : ""}</div>`;
  // 2단계: 회원 띠 · 모임 장부
  const band = g >= 2 ? `<div class="card"${at("band")}><div class="row"><b>회원 ${C.members}명${nw("band")}</b><span class="grow"></span><span class="tiny muted">정원 ${P.cap}명${P.v === "mine" ? " · 내 파티룸" : ""}${P.U.open ? ` ${UTAG}` : ""}</span></div>
      <div class="a6cl-mem">${P.dots}</div><div class="tiny muted">${P.stage}${L ? ` · 지난달 +${L.joined} −${L.left}` : ""}</div>${P.omen}</div>` : C.members < B.thin && L ? `<div class="tiny muted" style="margin:6px 2px 0">${B.thin}명이 안 되면 입소문이 안 나고 나가는 사람이 많아요. 모집으로 채워요.</div>` : "";
  const feeOn = g >= 3 || (C.fi ?? 1) !== 1;
  const book = g >= 2 || feeOn ? `<div class="card"${at("book")}>${N.nw.book ? `<div class="small" style="margin-bottom:6px"><b>모임 장부</b>${nw("book")}</div>` : ""}${P.kv}${feeOn ? `<div${at("fee")}>${P.feeRow.replace("회비 단계 <b>", `회비 단계${nw("fee")} <b>`)}</div>` : ""}${P.desc}</div>` : "";
  const subOn = g >= 3 || C.sub;
  const sub = subOn ? `<div${at("sub")}>${N.nw.sub ? `<div class="small" style="margin:8px 2px 0"><b>부운영진</b>${nw("sub")}</div>` : ""}${actRow("cl_sub", undefined, C.sub ? "부운영진 해제" : "부운영진 세우기")}</div>` : "";
  // 4단계: 모임 연혁(보기만)
  const h = (C.hist || []).slice(-12), hm = Math.max(1, ...h.map((x) => Math.abs(x)));
  const hist = g >= 4 ? `<div class="card"${at("hist")}><h3>모임 연혁${nw("hist")}</h3><div class="kv"><div><div class="k">운영</div><div class="v">${C.months}달</div></div><div><div class="k">최고 회원</div><div class="v">${C.peak}명</div></div><div><div class="k">지금까지 남긴 돈</div><div class="v ${C.cum < 0 ? "bad" : "good"}">${won(Math.round(C.cum))}</div></div></div>
      <div class="a6cl-bars">${h.map((x) => `<i class="${x < 0 ? "neg" : ""}" style="height:${Math.max(4, Math.round(Math.abs(x) / hm * 100))}%"></i>`).join("")}</div><div class="tiny muted" style="margin-top:4px">최근 ${h.length}달 남은 돈</div></div>` : "";
  const nextS = NX ? `<div class="card"><h3>다음 단계: ${esc(NX.name)} <small>지금 ${Math.max(1, g)}단계</small></h3>${meter(N.pct, 100, "var(--gold)")}<div class="a6cl-items">${NX.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now}/${x.need}</b></span>`).join("")}</div><div>${NX.locks.map((n) => `<span class="a6cl-lock">🔒 ${esc(n)}</span>`).join("")}</div></div>` : "";
  return `${boardHead("club")}${main}${band}${book}${actRow("cl_host")}${actRow("cl_promo")}${actRow("cl_after")}${sub}${hist}${SJ_PARTNER(c)}${nextS || s2Card(S, "club", esc)}
    <div class="row" style="margin-top:8px"><span class="grow"></span><button class="btn sm danger" data-act="cl_close">모임 접기</button></div>`;
}
// 파티룸이 있으면: 모임방장 만나기(다른 모임 유치)
function SJ_PARTNER(c) {
  const { S, actRow } = c, n = (S.pr?.rooms || []).filter((x) => x.status === "open").length;
  if (!S.sj?.active?.includes("pr") || !n) return "";
  return `<div class="card"><div class="row"><b>내 파티룸에 유치한 모임</b><span class="grow"></span><b>${S.pr.partners || 0}/${n * CL.CL_BAL.partnerMax}</b></div><div class="tiny muted">대기업 파티룸 체인에 뺏긴 예약이 모임 하나마다, 내 모임 회원 10명마다 4분의 1씩 돌아와요(지금 ${Math.round(CL.prFill(S) * 100)}% 회복)</div></div>${actRow("cl_partner")}`;
}
