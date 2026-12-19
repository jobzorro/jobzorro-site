// 화상과외 보드: 주간 시간표(평일 저녁 타임) · 시범수업 문의 카드 · 학생 카드(학생 만족 vs 학부모 만족, 성적) · 단계 진행.
// 규약: engine/jobs/README.md
import * as TU from "../engine/jobs/tutoring.js";
import * as D from "../engine/defs.js";
import { bigAsk } from "../ask_ui.js"; // 12-05 2차: 큰돈·되돌릴 수 없는 일 확인 창 규칙
import { undCard as undCardC } from "../und_ui.js"; // 11-28 업의 이해도 공통 카드

const DAYS = ["월", "화", "수", "목", "금", "토"];
const SEAS_TIP = (cal) => (TU.examOf(cal) ? `${TU.examOf(cal)} 달: 수업 빠지면 성적에 바로 보여요` : TU.isVac(cal) ? "방학: 문의가 줄고 쉬는 학생이 생겨요" : TU.SEASON[cal - 1] >= 1.2 ? "시험 대비 시즌: 문의가 몰려요" : "보통 시즌");
const pct = (x) => `${Math.round(x)}`;

export default {
  key: "tutoring", ic: "video", bg: "online", fullBg: "online",
  icons: { tu_class: "video", tu_find: "search", tu_trial: "msg", tu_report: "pen", tu_make: "cam", tu_study: "book", tu_chan: "msg", tu_learn: "book" },
  tile: (S) => `학생 ${TU.heads(S)}명 · Lv${S.tutoring.lv}`,
  side: (S) => `화상과외 Lv${S.tutoring.lv}`,
  quick: (S) => (TU.needAp(S) > S.tutoring.ap ? "tu_class" : S.tutoring.leads.length ? "tu_trial" : "tu_find"),
  defaultArg: (S, id) => (id === "tu_trial" ? S.tutoring.leads[0]?.id : undefined),
  cine: {
    tu_first: ["home", "화상과외"], tu_far: ["online", "화상과외"], tu_lv3: ["apt", "화상과외"], tu_lv4: ["studyst", "화상과외"], tu_lv5: ["online", "화상과외"], tu_drop: ["home", "화상과외"], tu2_note: ["studyst", "화상과외"], tu2_solve: ["online", "화상과외"],
    tu_end_star: ["online", "화상과외 엔딩"], tu_end_local: ["home", "화상과외 엔딩"], tu_end_cash: ["home", "화상과외 엔딩"],
  },
  auto(c) { const m = TU.TUSTG && typeof location !== "undefined" && location.hash.match(/-tus([1-5])/); if (!m || +m[1] >= 3) TU.demoSetup(c.S); if (m) { const sc = TU.stgTest(c.S, +m[1], location.hash.includes("-tuunlock")); if (sc) TUL = sc; } }, // 11-30 QA: 해금 장면은 자동 진행(18달)이 끝난 뒤 보드를 처음 그릴 때 띄운다(여기서 S.pending 에 넣으면 자동 진행이 넘겨 버렸다). 11-30 단계화 시험: #auto18-tutoring-tustg-tus3(-tuunlock)

  page(c) {
    const { S, esc, won, boardHead, actRow, meter } = c, T = S.tutoring, L = T.last, lv = TU.LV[T.lv];
    const n = TU.needAp(S), u = TU.used(S), ua = TU.usedAll(S), mx = TU.maxOpen(S), net = T.hist.at(-1) ?? 0;
    // 1) 단계·요약
    const prog = T.lv < 5 ? TU.lvProgress(S).map(([t, a, b]) => `<div class="row small" style="gap:6px"><span style="min-width:96px">${esc(t)}</span><div class="grow">${meter(a, b, a >= b ? "var(--green)" : "var(--gold)")}</div><b class="${a >= b ? "good" : ""}" style="min-width:42px;text-align:right">${a}/${b}</b></div>`).join("") : '<div class="small good">마지막 단계예요. 엔딩: 그룹·자료 매출이 연봉을 넘으면 \'모니터 속 일타 선생\'.</div>';
    const head = `<div class="card"><h3>화상과외 <small>${T.lv}단계 · ${esc(lv.n)}</small></h3>
      <div class="kv"><div><div class="k">지난달 순이익</div><div class="v ${net >= 0 ? "good" : "bad"}">${won(net)}</div></div>
      <div><div class="k">정규 학생</div><div class="v">${TU.heads(S)}명</div></div>
      <div><div class="k">과외온 별점</div><div class="v gold">★ ${T.stars.toFixed(2)}</div></div>
      <div><div class="k">학부모 후기</div><div class="v">${T.reviews}개</div></div></div>
      <div class="tiny muted" style="margin:8px 0 4px">${T.lv < 5 ? `다음 ${T.lv + 1}단계 '${esc(TU.LV[T.lv + 1].n)}' 조건 · 열리는 것: ${esc(TU.LV[T.lv + 1].open)}` : ""}</div>${prog}
      <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">학부모·학생·수수료 규칙 자세히 ▾</summary><div class="tiny muted">돈 내는 고객은 학부모, 수업 듣는 고객은 학생. 둘 다 챙겨야 남아요. 화상이라 지방·섬·해외 학생도 받을 수 있어요(시공간 파괴). 과외온 학생은 수수료 ${Math.round(T.cut * 100)}%, 소개·직거래는 0%.</div></details></div>`;
    // 2) 시간표: 주 n타임(평일 저녁 1타임 = 1시간)
    const cells = []; for (const st of T.studs) for (let k = 0; k < st.wk; k++) cells.push(st);
    const cols = mx > 10 ? 6 : 5, rows = Math.ceil(mx / cols);
    let grid = "";
    for (let i = 0; i < rows * cols; i++) {
      const day = DAYS[i % cols], slot = Math.floor(i / cols), st = cells[i], open = i < T.open, inRange = i < mx;
      const lab = !inRange ? "" : st ? `${st.grp ? `${st.size}인반` : st.g}<br>${st.subj.slice(0, 4)}` : open ? "빈 타임" : "닫힘";
      const bg = !inRange ? "transparent" : st ? (st.pause ? "var(--panel3)" : st.grp ? "rgba(180,140,255,.22)" : st.par < 50 ? "rgba(255,107,127,.2)" : "rgba(106,168,255,.2)") : open ? "var(--panel2)" : "transparent";
      const bd = inRange ? (open ? "1px solid var(--line)" : "1px dashed var(--line)") : "none";
      grid += `<div style="min-width:0;background:${bg};border:${bd};border-radius:8px;padding:3px 2px;text-align:center;font-size:11px;line-height:1.25;min-height:34px;overflow:hidden;color:${st ? "var(--text)" : "var(--muted)"}">${slot === 0 && inRange ? `<div style="font-size:11px;color:var(--muted)">${day} ${8 + slot}시</div>` : inRange ? `<div style="font-size:11px;color:var(--muted)">${day} ${8 + slot}시</div>` : ""}${lab}</div>`;
    }
    const tt = `<div class="card"><h3>주간 시간표 <small>${ua}/${T.open}타임 · 상한 ${mx}</small></h3>
      <div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:4px">${grid}</div>
      <div class="row wrap small" style="margin-top:8px"><span>열어 둔 타임</span><div class="stepper"><button data-tuopen="-1">−</button><b>주 ${T.open}</b><button data-tuopen="1">+</button></div><span class="grow"></span><span class="tiny muted">${TU.employed(S) ? "6타임 넘으면 회사 눈치·체력 ↓" : "퇴사해서 낮 수업도 가능"}</span></div>
      ${!n ? "" : `<div class="row small" style="gap:6px;margin-top:6px"><span style="min-width:96px">이번 달 수업</span><div class="grow">${meter(n ? T.ap : 1, n || 1, T.ap >= n ? "var(--green)" : "var(--blue)")}</div><b class="${T.ap >= n ? "good" : "bad"}">${T.ap}/${n}</b></div>`}
      <div class="row wrap" style="margin-top:6px"><span class="tag ${TU.examOf(S.cal) ? "red" : TU.isVac(S.cal) ? "blue" : TU.SEASON[S.cal - 1] >= 1.2 ? "gold" : ""}">${S.cal}월</span><span class="tiny muted">${SEAS_TIP(S.cal)}</span></div></div>`;
    // 2-1) f30: 성적표 심판의 날 · 입시 결과 · 교습자 신고(조건이 있을 때만)
    const F = TU.TU_F30, nx = S.cal % 12 + 1, up = (T.ipUp ?? -1) > S.t, dn = (T.ipDown ?? -1) > S.t, g3 = T.studs.filter((x) => x.g === "고3").length;
    const fl = [];
    if (T.bst && TU.examOf(T.bst.cal)) fl.push(`<span class="tag gold">${esc(TU.examOf(T.bst.cal))} ${T.bst.k === "free" ? "무료 보강" : "유료 대비반"}</span>`);
    else if (TU.examOf(nx) && T.studs.length) fl.push(`<span class="tag red">다음 달 ${esc(TU.examOf(nx))}</span>`);
    if (up) fl.push(`<span class="tag green">대기 명단 ${T.ipUp - S.t}달 · 수업료 +${Math.round((F.ipsi.upFee - 1) * 100)}%</span>`);
    if (dn) fl.push(`<span class="tag red">소개 끊김 ${T.ipDown - S.t}달</span>`);
    if (g3) fl.push(`<span class="tag">고3 ${g3}명 · 2월 입시 결과</span>`);
    const lic = T.lic === 2 ? '<span class="tag red">미신고 · 적발 위험</span>' : "";
    const f30 = fl.length || T.lic === 2 ? `<div class="card"><div class="row wrap" style="gap:4px">${fl.join("")}${lic}<span class="grow"></span>${T.lic === 2 ? '<button class="btn sm" data-tulic="1">교습자 신고하기</button>' : ""}</div>
      <details style="margin-top:4px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">자세히 ▾</summary><div class="tiny muted" style="margin-top:4px">시험 달(4·6·10·12월)에 성적이 ${F.judge.refD}점 넘게 오르면 소개가 오고, ${-F.judge.leaveD}점 넘게 떨어지면 ${Math.round(F.judge.leaveP * 100)}% 확률로 학원으로 떠나요. 시험 전 달에 보강을 고를 수 있어요. 고3 입시 결과는 2월에 나와 1년 소개를 좌우해요. 교습자 신고를 안 하면 학생이 많을수록 과태료 위험이 커요.</div></details></div>` : "";
    // 2-2) 11-26 평가 방식: 지금 평가 방식 · 수업 적합도 · 개편 예고 · 학생 수요 추세
    const EV = TU.evalInfo(S), CHC = TU.TU_CH, popPct = Math.round(EV.pop * 100), fitCol = EV.fit >= 90 ? "var(--green)" : EV.fit >= 60 ? "var(--gold)" : "var(--red)";
    const canPrep = EV.fit >= 100 && EV.warn && EV.prep < CHC.prepMax;
    const evTip = EV.fit < 100 ? `적합도가 낮으면 성적이 덜 오르고 학부모 만족·소개·시범수업 전환이 줄고 이탈이 늘어요. '새 평가 연구' 한 번에 +${CHC.study[0]}~${CHC.study[1]}, 그냥 두면 달마다 +${CHC.drift}.`
      : EV.warn ? (canPrep ? `개편 전에 미리 연구해 두면 개편 때 적합도가 덜 떨어져요(한 번에 +${CHC.prep}, ${EV.prep}/${CHC.prepMax}).` : `미리 준비 ${EV.prep}/${CHC.prepMax} 완료. 개편이 오면 다시 연구하세요.`)
      : "지금은 수업이 평가에 잘 맞아요. 평가는 몇 해마다 바뀌고, 바뀌면 적합도가 뚝 떨어져요.";
    const I2 = TU.TU2 ? TU.tu2Info(S) : null; // 11-27 수업 적합도 = 지금 평가에 맞는 수업 노트 비율
    const evTipX = !I2 ? evTip : EV.fit < 100 ? `노트 ${I2.total}장(기본 ${I2.base.length}장 + 내 수업 노트 ${I2.notes.length}장) 가운데 ${I2.fresh}장이 지금 평가에 맞아요. 안 맞는 노트가 많으면 성적이 덜 오르고 소개·시범수업 전환이 줄어요. '새 평가 연구' 한 번에 여러 장을 다시 맞추고, 새 평가용 카드도 익혀요. 수업안의 연습 칸은 평가가 바뀌면 효과가 뒤집혀요.`
      : EV.warn ? (canPrep ? `개편 전에 미리 연구해 두면 개편 때 더 많은 노트가 이어져요(${EV.prep}/${CHC.prepMax}).` : `미리 준비 ${EV.prep}/${CHC.prepMax} 완료. 개편이 오면 노트를 다시 맞추세요.`)
      : `노트 ${I2.total}장(기본 ${I2.base.length}장 + 내 수업 노트 ${I2.notes.length}장)이 모두 지금 평가에 맞아요. 평가가 바뀌면 노트 일부가 낡고, 연습 칸 카드의 효과가 뒤집혀요.`;
    const evalCard = `<div class="card"><h3>평가 방식 <small>${esc(EV.name)}${EV.n ? ` · 개편 ${EV.n}번째` : ""}</small></h3>
      <div class="row small" style="gap:6px"><span style="min-width:96px">수업 적합도</span><div class="grow">${meter(EV.fit, 100, fitCol)}</div><b class="${EV.fit < 60 ? "bad" : EV.fit >= 90 ? "good" : ""}" style="min-width:42px;text-align:right">${EV.fit}${TU.TU2 ? "%" : "/100"}</b></div>
      ${EV.warn ? `<div class="row wrap" style="margin-top:6px;gap:4px"><span class="tag red">개편 예고 · 약 ${EV.left}달 뒤</span><span class="tiny muted">다음: ${esc(EV.nextName)}</span></div>` : ""}
      <div class="tiny muted" style="margin-top:6px">${evTipX}</div>
      ${EV.fit < 100 || canPrep ? `<div class="acts" style="padding:0;margin-top:6px">${actRow("tu_study", undefined, EV.fit < 100 ? `새 평가 연구 (적합도 ${EV.fit})` : `새 평가 연구 (미리 준비 ${EV.prep}/${CHC.prepMax})`)}</div>` : ""}
      <div class="tiny muted" style="margin-top:6px">학생 수요: 처음의 ${popPct}% · 학령인구가 줄어 문의가 해마다 약 ${(TU.popRate() * 100).toFixed(1)}%씩 줄어요.${EV.fee < 0.995 ? ` 학생이 줄어 수업료 시세도 −${Math.round((1 - EV.fee) * 100)}%.` : ""}</div></div>`;
    // 3) 행동·운영
    const hasSt = T.studs.length > 0;
    const ops = `<div class="acts" style="padding:0">${n ? actRow("tu_class", undefined, `화상 수업 (${T.ap}/${n})`) : ""}${actRow("tu_find")}${hasSt ? actRow("tu_report", undefined, T.repT === S.t ? "학부모 리포트(이번 달 보냄, 효과 작음)" : "학부모 리포트") : ""}${actRow("tu_make", undefined, T.lv >= 4 ? `자료·숏폼 만들기 (자료집 ${Math.min(100, T.rec)}%)` : "자료·숏폼 만들기")}</div>
      <div class="card"><div class="row wrap" style="gap:6px">
        <button class="btn sm ${T.ad ? "gold" : ""}" data-tuad="1">${T.ad ? "유료 광고 끄기" : `유료 광고 월 ${won(Math.round(20 * c.SYN.pi(S)))}`}</button>
        ${T.lv >= 4 ? (I2 && I2.grpWhy ? `<span class="tag" style="opacity:.75">소그룹반: ${esc(I2.grpWhy)}</span>` : `<button class="btn sm" data-tugrp="1" ${ua + 1 > T.open ? 'style="opacity:.5"' : ""}>4인 소그룹반 열기(1타임)</button>`) : '<span class="tag" style="opacity:.6">소그룹반: 4단계부터</span>'}
        ${T.lv >= (I2 && I2.full ? 4 : 5) ? `<button class="btn sm ${T.agent ? "gold" : ""}" data-tuagent="1">${T.agent ? "조교 계약 끝내기" : `조교 채용 월 ${won(Math.round(45 * c.SYN.pi(S)))}`}</button>` : T.lv === 4 ? '<span class="tag" style="opacity:.6">조교: 5단계부터</span>' : ""}
      </div><div class="tiny muted" style="margin-top:6px">프로필 ${Math.round(T.prof)}점 · 수업 준비도 ${T.prep} · 자료집 ${T.mats}권${T.autoRep ? " · 정기 리포트 중" : ""}${T.ai ? " · AI 채점" : ""}${T.series ? " · 출제경향 시리즈" : ""}</div></div>`;
    // 4) 시범수업 문의
    const leads = T.leads.length ? `<div class="sec">시범수업 문의 ${T.leads.length}건</div>${T.leads.map((l) => {
      const fee = TU.TU2 ? TU.leadFee(S, l) : TU.feeOf(S, { ...l, grp: false }), p = TU.trialP(S, l), full = ua + l.wk > T.open;
      return `<div class="room"><div class="body"><div class="row"><div class="grow" style="min-width:0"><div class="nm">${esc(TU.leadLabel(l))}</div>
        <div class="tiny"><span class="tag ${["isl", "ovs"].includes(l.reg) ? "purple" : ""}">${esc(TU.regName(l.reg))}</span> <span class="tag ${l.how === "ref" ? "green" : ""}">${esc(TU.howName(l.how))}</span> <span class="tag">주 ${l.wk}회</span> <span class="tag">${esc(l.mood)}</span></div>${TU.BOOK && TU.storyOf(l) ? `<div class="tiny" style="margin-top:3px">"${esc(TU.storyOf(l))}"</div>` : ""}</div>
        <div style="text-align:right"><div class="gold" style="font-weight:900">월 ${won(fee)}</div><div class="tiny muted">${TU.firstTrial && TU.firstTrial(S) ? "첫 수업은 성공" : `성공 ${Math.round(p * 100)}%`}</div></div></div>
        <div class="row"><span class="grow tiny muted">${full ? "시간표가 꽉 찼어요. 타임을 늘리세요" : l.how === "app" ? `과외온 수수료 ${Math.round(T.cut * 100)}%` : "수수료 없음"}${TU.BOOK ? TU.bookHints(S, l, true).map((x) => ` · ${esc(x)}`).join("") : ""}</span><button class="btn sm gold" data-act="tu_trial" data-arg="${esc(l.id)}">시범수업 ⚡1</button></div></div></div>`;
    }).join("")}` : "";
    // 5) 학생 카드
    const studs = T.studs.length ? `<div class="sec">정규 학생 ${TU.heads(S)}명${I2 && I2.open ? ` · 수업안 ${I2.n}/${I2.cap}명${I2.full ? "(본업)" : ` · 본업이면 ${I2.capFull}명까지`}` : ""}</div>${demHead(c)}${T.studs.map((st) => `<div class="room"><div class="body">
      <div class="row"><div class="grow" style="min-width:0"><div class="nm">${esc(TU.studLabel(st))}</div>
        <div class="tiny"><span class="tag ${["isl", "ovs"].includes(st.reg) ? "purple" : ""}">${esc(TU.regName(st.reg))}</span> <span class="tag ${st.how === "app" ? "" : "green"}">${esc(TU.howName(st.how))}</span> <span class="tag">${st.grp ? `${st.size}명 · 1타임` : `주 ${st.wk}회`}</span>${st.pause ? ' <span class="tag blue">방학 휴식</span>' : ""}${TU.BOOK && st.dj ? ' <span class="tag gold">제자</span>' : ""}</div></div>
        <div style="text-align:right"><div class="gold" style="font-weight:900">월 ${won(st.fee)}</div><div class="tiny muted">${TU.BOOK && !st.grp ? `${TU.durTxt(st.months)}째` : `${st.months}개월째`}${TU.TU2 && st.hr ? ` · 시간당 ${st.hr}만` : ""}</div></div></div>
      <div class="row small" style="gap:6px"><span style="min-width:64px">학생 만족</span><div class="grow">${meter(st.sat, 100, "var(--blue)")}</div><b style="min-width:26px;text-align:right">${pct(st.sat)}</b></div>
      <div class="row small" style="gap:6px"><span style="min-width:64px">학부모 만족</span><div class="grow">${meter(st.par, 100, st.par < 50 ? "var(--red)" : "var(--gold)")}</div><b class="${st.par < 50 ? "bad" : ""}" style="min-width:26px;text-align:right">${pct(st.par)}</b></div>
      <div class="row small"><span class="muted">${st.g === "성인" ? "시험 없음(성인)" : `성적 ${st.sc}점${st.last ? ` <b class="${st.last > 0 ? "good" : "bad"}">(${st.last > 0 ? "+" : ""}${st.last})</b>` : ""}`}</span><span class="grow"></span><button class="btn sm danger" data-tudrop="${esc(st.id)}">수업 마무리</button></div>${st.dm?.length ? `<div class="row small" style="gap:6px"><span class="grow tiny bad" style="min-width:0">요구 ${st.dm.length} · ${st.dm.map((x) => `"${esc(x)}"`).join(" ")}</span><button class="btn sm" data-tudem="${esc(st.id)}">선 긋기</button></div>` : ""}${TU.BOOK && TU.bookHints(S, st).length ? `<div class="tiny muted">${TU.bookHints(S, st).map(esc).join(" · ")}</div>` : ""}${TU.TU2 ? planRow(c, st) : ""}
    </div></div>`).join("")}` : '<div class="card tiny muted">아직 정규 학생이 없어요. 과외온에서 학생을 모집하고, 문의가 오면 시범수업을 하세요. 처음엔 메시지 200통에 1건 성사라는 말도 있어요.</div>';
    // 6) 지난달 정산
    const bill = L && (L.rev || L.mat) ? `<div class="card"><h3>지난달 정산 <small>${L.ex ? esc(L.ex) : ""}</small></h3><div class="kv">
      <div><div class="k">수업료</div><div class="v">${won(L.rev)}</div></div><div><div class="k">자료 판매</div><div class="v">${won(L.mat)}</div></div>
      <div><div class="k">수수료·비용</div><div class="v bad">−${won(L.cost)}</div></div><div><div class="k">수업 진행</div><div class="v ${L.q >= 100 ? "good" : "bad"}">${L.q}%</div></div></div>
      <div class="tiny muted" style="margin-top:6px">수업을 다 못 하면 수업료 일부를 환불·보강으로 미뤄요. 회사 마감 주간엔 한 타임이 펑크 날 수 있어요.</div></div>` : "";
    const bookC = TU.BOOK && (T.lv >= 3 || TU.bookInfo(S).out > 0 || TU.bookInfo(S).n > 0) ? bookCard(c) : ""; /* 12-19 제자 장부 */
    if (TU.TUSTG) return staged(c, { grid, cols, n, ua, mx, net, f30, leads, studs, L, EV, CHC, I2, evTipX, canPrep, popPct, fitCol, hasSt });
    return `${boardHead("tutoring")}${head}${TU.TU2 ? undCard(c) : ""}${tt}${TU.TU2 ? priceCard(c) : ""}${f30}${evalCard}${TU.TU2 ? bagCard(c) : ""}${ops}${TU.TU2 ? fullCard(c) : ""}${leads}${studs}${bookC}${bill}`;
  },

  bind(c) {
    const done = (msg) => { if (msg) c.toast([msg], ""); c.save(); c.render(); };
    c.q("[data-tuopen]", (el) => { TU.setOpen(c.S, c.S.tutoring.open + +el.dataset.tuopen); done(); });
    c.q("[data-tuad]", () => done(TU.toggleAd(c.S)));
    c.q("[data-tuagent]", () => done(TU.toggleAgent(c.S)));
    c.q("[data-tugrp]", () => done(TU.openGroup(c.S) ? "4인 소그룹반을 열었어요. 빈자리는 소개로 차요" : "빈 타임이 없어요. 타임을 먼저 늘리세요"));
    c.q("[data-tulic]", () => done(TU.doLicense(c.S)));
    // 12-05 2차 확인 창 규칙: '수업 마무리'는 이번 달 수업을 끝내는 것이 아니라 그 학생을 내보내는 일이다(되돌릴 수 없음) → 누구를 · 달마다 얼마를 잃는지 먼저 보여 준다
    c.q("[data-tudem]", (el) => done(TU.demLine(c.S, el.dataset.tudem)));
    c.q("[data-tudrop]", (el) => { const id = el.dataset.tudrop, st = c.S.tutoring.studs.find((x) => x.id === id), go2 = () => done(TU.dropStud(c.S, id)); if (!st) return go2();
      bigAsk(c, { title: `${TU.studLabel(st)} 수업을 그만둘까요?`, desc: "이번 달 수업을 끝내는 것이 아니에요. 이 학생을 더는 가르치지 않아요.", lose: `${TU.studLabel(st)} · 월 수업료 ${c.won(Math.round(TU.feeOf(c.S, st)))}`, note: "비는 타임은 새 문의로 다시 채워야 해요.", irreversible: true, danger: true, yes: "그만 가르친다", onYes: go2 }); });
    if (TU.TU2) bind2(c, done);
    if (TUL && c.E.openScene) { const sc = TUL; TUL = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); } // 시험 주소 -tuunlock: 해금 장면
    if (TU.TUSTG && typeof document !== "undefined") document.querySelectorAll("[data-tunew]").forEach((el) => el.addEventListener("pointerdown", () => { let ch = false; for (const k of el.dataset.tunew.split(",")) ch = TU.stgSeen(c.S, k) || ch; el.querySelectorAll(".tu-new").forEach((x) => x.remove()); if (ch) c.save(); }, { once: true }));
  },
};

// ───────── 11-27 처방형 개편: 수업안 화면(스위치 TU2_ON. 꺼져 있으면 아래는 불리지 않는다) ─────────
const TD = TU.TU2_DATA, cardBy = (id) => TD.CARDS.find((x) => x.id === id) || null;
const PB = { id: null, pick: {} }; // 지금 열어 둔 수업안 짜기(저장하지 않는 화면 상태)
const RE_N = { new: "새 학생", term: "학기 초", slump: "슬럼프 신호", eval: "평가 개편", next: "다음 막힌 곳" };
const EVK_N = { written: "지필", essay: "서술형", oral: "구술", proctor: "AI 감독 실기", project: "프로젝트", interview: "대학 면접", none: "시험 없음" };
const num = (v) => Math.round(v).toLocaleString("ko-KR");
const tagChip = (t, warn) => `<span class="tag ${warn ? "red" : TD.RISK.includes(t) ? "gold" : ""}" style="font-size:12px;padding:1px 5px">${TD.TAGS[t] || t}${warn ? " ✕" : ""}</span>`;
// 업의 이해도 게이지(세차·컨설팅·과외 공통 꼴)
function undCard(c) {
  const { S } = c, U = TU.understanding(S), I = TU.tu2Info(S), K = TD.TU2_BAL.und, r1 = (v) => Math.round(v * 10) / 10;
  const stN = ["", "초반: 수업 자체가 어려운 때(능력치가 가른다)", "중반: 학생마다 다른 수업안을 찾는 때(이해도가 가른다)", "후반: 수업안은 노트가 풀고, 사람 관리가 어려운 때"][U.stage];
  const how = `맞춘 수업안이 수업 노트로 남으면 +${r1(K.note)}(어려운 조합은 +${r1(K.note * K.hard)}), 같은 유형을 한 번 더 맞추면 +${r1(K.again)}, 시험에서 성적을 올린 학생마다 +${r1(K.up)}, 막힌 곳을 풀면 +${r1(K.solve)}(어려운 것은 +${r1(K.solve * K.hard)}), 가르친 달마다 +${K.month}. 점수가 쌓일수록 같은 일로 오르는 양은 줄어요. 평가가 바뀌어 노트가 낡으면 그 노트 몫의 ${Math.round(K.stale * 100)}%가 빠지고, 다시 맞추면 돌아와요.`;
  return undCardC(S, "tutoring", { foot: stN, how, extra: `<div class="tiny muted" style="margin-top:6px">내 수업 노트 ${I.notes.length}장 · 푼 막힌 곳 ${I.solved}개 · 수업 가방 카드 ${I.cards.length}장</div>` });
}
// 수업 가방: 가진 카드 · 익힐 교수법 · 살 도구 · 수업 노트
function bagCard(c) {
  const { S, esc, won, actRow } = c, I = TU.tu2Info(S), pi = c.SYN.pi(S);
  if (!I.open) return `<div class="card"><h3>수업 가방 <small>${I.from}단계부터</small></h3><div class="tiny muted">지금은 누구에게나 같은 수업을 해요. ${I.from}단계(시간당 ${TU.LV[I.from].hr}만)부터 새로 받는 학생에게는 학생별 수업안을 짭니다. 수업료가 오르면 고민해야 하는 것이 달라져요.</div></div>`;
  const bySlot = TD.SLOTS.map((sl) => `<div class="row wrap" style="gap:3px;margin-top:4px"><span class="tiny muted" style="min-width:30px">${sl.n}</span>${TD.CARDS.filter((x) => x.slot === sl.id && I.cards.includes(x.id)).map((x) => `<span class="tag ${x.kind === "tool" ? "purple" : ""}" style="font-size:12px">${esc(x.n)}</span>`).join("") || '<span class="tiny muted">없음</span>'}</div>`).join("");
  const L = TU.learnable(S), tools = TD.CARDS.filter((x) => x.kind === "tool" && !I.cards.includes(x.id) && TU.cardOk(S, x));
  const learn = L.length ? `<div class="sec" style="margin-top:8px">익힐 수 있는 교수법</div><div class="acts" style="padding:0">${L.slice(0, 4).map((x) => actRow("tu_learn", x.id, `${x.n} 연수 (${I.lp[x.id] || 0}/${x.lp || 1}) · ${TD.SLOTS.find((q) => q.id === x.slot).n} 칸`)).join("")}</div>${L.length > 4 ? `<div class="tiny muted">그 밖에 ${L.length - 4}장</div>` : ""}` : "";
  const buy = tools.length ? `<div class="sec" style="margin-top:8px">살 수 있는 도구</div><div class="row wrap" style="gap:6px">${tools.map((x) => `<button class="btn sm" data-tubuy="${x.id}">${esc(x.n)} ${won(Math.round(x.cost * pi))}</button>`).join("")}</div>` : "";
  const TR = (id) => TD.TRAITS.find((x) => x.id === id)?.n || id, BL = (id) => TD.BLOCKS.find((x) => x.id === id)?.n || id, PA = (id) => TD.PARENTS.find((x) => x.id === id)?.n || id;
  const notes = I.notes.length ? I.notes.slice(-12).map((n) => `<div class="tiny" style="margin-top:2px">${n.ev === (S.tutoring.evN || 0) ? "" : '<span class="tag red" style="font-size:12px">낡음</span> '}${esc(BL(n.b))} × ${esc(TR(n.tr))}${n.n > 1 ? ` (${n.n}번 확인)` : ""}</div>`).join("") : '<div class="tiny muted">아직 없어요. 수업안이 맞아 시험에서 성적이 오르면 노트로 남아요.</div>';
  const tabu = Object.keys(I.tabu).map((k) => { const [a, t] = k.split("|"), [kind, id] = a.split(":"); return `<div class="tiny" style="margin-top:2px"><span class="tag red" style="font-size:12px">금지</span> ${esc(kind === "tr" ? TR(id) : kind === "b" ? BL(id) : PA(id))} × ${esc(TD.TAGS[t] || t)}</div>`; }).join("");
  return `<div class="card"${TU.TUSTG ? nwAt(c, "bag") : ""}><h3>수업 가방${TU.TUSTG ? nwTag(c, "bag") : ""} <small>카드 ${I.cards.length}장 · 한 달 수업 시간 ${I.time}</small></h3>${bySlot}${learn}${buy}
    <details style="margin-top:8px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">수업 노트 ${I.notes.length}장 · 금지 기록 ${Object.keys(I.tabu).length}줄 ▾</summary>${notes}${tabu}</details></div>`;
}
// 학생 카드 아래에 붙는 수업안 요약
function planRow(c, st) {
  const { S, esc } = c, p = st.pl, T = S.tutoring, I = TU.tu2Info(S);
  if (!p) {
    if (st.grp) return `<div class="tiny muted">그룹반은 수업 노트를 묶은 반 공통 수업안으로 가요.</div>`;
    if (st.g === "성인" || !I.open) return "";
    return `<div class="row small"><span class="grow tiny muted">수업안 없는 수업 · 내 수업료의 ${I.cheapPct}%만 받아요</span><button class="btn sm" data-tuup="${esc(st.id)}" ${I.n >= I.cap ? 'style="opacity:.5"' : ""}>수업안 수업으로 올리기</button></div>`;
  }
  const BL = (id) => TD.BLOCKS.find((x) => x.id === id), tr = TD.TRAITS.find((x) => x.id === p.tr), pa = TD.PARENTS.find((x) => x.id === p.pa);
  const blocks = p.b.length ? p.b.map((id, i) => (p.hb[i] ? '<span class="tag">??? (아직 모름)</span>' : `<span class="tag blue">${esc(BL(id).n)}</span>`)).join(" ") : '<span class="tag green">막힌 곳이 다 풀렸어요</span>';
  const who = `<div class="tiny" style="margin-top:4px">${blocks}</div><div class="tiny" style="margin-top:3px"><span class="tag ${p.htr ? "" : "purple"}">${p.htr ? "성향 ???" : esc(tr.n)}</span> <span class="tag">${esc(pa.n)}</span></div>
    <div class="tiny muted" style="margin-top:3px">학부모가 바라는 것: ${esc(pa.wantN)} · 싫어하는 것: ${p.hh ? "???" : esc(pa.hateN)}</div>`;
  const plan = p.plan ? `<div class="tiny" style="margin-top:4px">${TD.SLOTS.map((sl) => `<span class="muted">${sl.n}</span> ${esc(cardBy(p.plan[sl.id])?.n || "비움")}`).join(" · ")}</div>` : '<div class="tiny bad" style="margin-top:4px">수업안이 아직 없어요. 짜기 전에는 싼 단계 수업료만 받아요.</div>';
  const sig = p.plan ? (p.sig ? `<div class="row wrap tiny" style="gap:4px;margin-top:4px"><span class="tag ${p.sig.hw < 45 ? "red" : p.sig.hw >= 75 ? "green" : ""}">숙제율 ${p.sig.hw}%</span><span class="tag">질문 ${p.sig.q}개</span><span class="tag ${p.sig.face === "굳음" || p.sig.face === "어두움" ? "red" : p.sig.face === "밝음" ? "green" : ""}">표정 ${p.sig.face}</span>${p.adapt ? '<span class="tag blue">적응 중</span>' : ""}</div>` : '<div class="tiny muted" style="margin-top:4px">중간 신호는 다음 달부터 보여요. 결과는 시험 달에 나와요.</div>') : "";
  const flag = p.shut ? '<span class="tag red">입을 닫음 · 걸린 칸을 바꾸세요</span>' : p.plan && p.re ? `<span class="tag gold">${RE_N[p.re] || ""}: 다시 짤 때</span>` : "";
  const lab = !p.plan ? "수업안 짜기" : p.re ? "수업안 다시 짜기" : "한 칸 바꾸기";
  return `<div style="min-width:0;max-width:100%;overflow-wrap:anywhere">${who}${plan}${sig}<div class="row wrap small" style="margin-top:4px">${flag}<span class="grow"></span><button class="btn sm ${!p.plan || p.shut ? "gold" : ""}" data-tuplan="${esc(st.id)}">${PB.id === st.id ? "닫기" : lab}</button></div>${PB.id === st.id ? builder(c, st) : ""}</div>`;
}
// 수업안 짜기: ① 진단(고르는 순간 가려진 칸이 열린다) → ② 개념 · 연습 · 숙제 · 소통 → 확정
function builder(c, st) {
  const { S, esc } = c, p = st.pl, I = TU.tu2Info(S), free = TU.freeWin(p);
  const own = (slot) => TD.CARDS.filter((x) => x.slot === slot && I.cards.includes(x.id) && TU.cardOk(S, x));
  if (free && !p.dxDone) {
    const hid = (p.htr ? 1 : 0) + (p.hb[1] ? 1 : 0) + (p.hh ? 1 : 0);
    return `<div style="margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:10px;min-width:0;max-width:100%;box-sizing:border-box"><div class="small"><b>① 진단</b> <span class="tiny muted">가려진 것 ${hid}개 · 깊이 볼수록 수업 시간을 써요</span></div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:6px">${own("dx").map((x) => `<button class="btn sm" style="display:block;width:100%;text-align:left;white-space:normal;min-width:0" data-tudx="${esc(st.id)}:${x.id}">${esc(x.n)} <span class="tiny muted">시간 ${x.t} · 가려진 것 ${x.rev}개 열기</span></button>`).join("")}
      <button class="btn sm" style="display:block;width:100%;text-align:left;white-space:normal;min-width:0" data-tudx="${esc(st.id)}:">진단 없이 바로 짠다 <span class="tiny muted">시간 0</span></button></div></div>`;
  }
  const tr = p.htr ? null : TD.TRAITS.find((x) => x.id === p.tr), b0 = TD.BLOCKS.find((x) => x.id === p.b[0]), pa = TD.PARENTS.find((x) => x.id === p.pa);
  const draft = { ...(p.dx && free ? { dx: p.dx } : !free && p.plan?.dx ? { dx: p.plan.dx } : {}), ...PB.pick };
  const warnOf = (t) => (tr && TU.tabuKnown(S, "tr", tr.id, t)) || (b0 && TU.tabuKnown(S, "b", b0.id, t)) || (!p.hh && pa.hate === t);
  const slots = ["cp", "pr", "hw", "cm"].map((sid) => { const sl = TD.SLOTS.find((x) => x.id === sid);
    return `<div style="margin-top:8px"><div class="small"><b>${sl.n}</b> <span class="tiny muted">${esc(sl.tip)}</span></div><div style="display:grid;grid-template-columns:minmax(0,1fr);gap:5px;margin-top:4px">${own(sid).map((x) => {
      const on = draft[sid] === x.id, ek = sid === "pr" ? (x.good.includes(I.evKind) ? '<span class="tag green" style="font-size:12px;padding:1px 5px">지금 평가에 맞음</span>' : x.bad.includes(I.evKind) ? '<span class="tag red" style="font-size:12px;padding:1px 5px">지금 평가엔 안 통함</span>' : "") : "";
      return `<button class="btn sm" style="display:block;width:100%;text-align:left;white-space:normal;min-width:0;line-height:1.6;${on ? "border:2px solid var(--gold);" : ""}" data-tupick="${sid}:${x.id}">${on ? '<b class="gold">✓</b> ' : ""}${esc(x.n)} <span class="tiny muted">시간 ${x.t}</span><br>${x.tags.map((t) => tagChip(t, warnOf(t))).join(" ")} ${ek}</button>`; }).join("")}</div></div>`; }).join("");
  const R = TU.matchOf(S, st, draft, true), used = TU.planT(draft), over = used > I.time;
  const est = R.m >= 0.75 ? ["잘 맞음", "good", "+5~12점"] : R.m >= 0.5 ? ["보통", "", "−2~+6점"] : ["어긋남", "bad", "−8~+1점"];
  const warn = [...R.shut.map((a) => `금기: ${TD.TAGS[a[2]]}`), ...(R.hate ? [`학부모가 싫어함: ${TD.TAGS[R.hate]}`] : [])];
  const hint = tr ? `<div class="tiny muted" style="margin-top:4px">${esc(tr.n)}: ${esc(tr.hint)}</div>` : '<div class="tiny muted" style="margin-top:4px">성향을 아직 몰라요. 모르는 채로 짜면 금기를 건드릴 수 있어요.</div>';
  const N = TU.noteOf(S, st), noteBtn = N && free ? `<button class="btn sm" data-tunote="${esc(st.id)}">노트대로 채우기${N.ev === (S.tutoring.evN || 0) ? "" : "(낡은 노트)"}</button>` : "";
  return `<div style="margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:10px;min-width:0;max-width:100%;box-sizing:border-box">
    <div class="small"><b>${free ? "② 수업안" : "한 칸 바꾸기"}</b> <span class="tiny muted">${free ? `진단: ${esc(cardBy(p.dx)?.n || "없음")}` : "평소에는 한 달에 한 칸만 바꿔요. 적응에 한 달 걸려요"}</span></div>${hint}
    <div class="tiny muted" style="margin-top:2px">${esc(b0 ? `${b0.n}: ${b0.memo}` : "막힌 곳이 다 풀렸어요. 기본기만 지켜도 돼요")}</div>${slots}
    <div class="row wrap small" style="gap:6px;margin-top:10px"><span class="${over ? "bad" : ""}">수업 시간 ${used}/${I.time}</span><span>예상 <b class="${est[1]}">${est[0]}</b> · 시험 ${est[2]}</span>${R.note ? '<span class="tag green">맞는 노트 있음</span>' : ""}</div>
    ${warn.length ? `<div class="tiny bad" style="margin-top:4px">${warn.map(esc).join(" · ")}</div>` : ""}
    <div class="tiny muted" style="margin-top:4px">가려진 것(???)은 예상에 들어 있지 않아요. 시험 날 운도 있어요.</div>
    <div class="row wrap" style="gap:6px;margin-top:8px">${noteBtn}<span class="grow"></span><button class="btn sm gold" data-tuset="${esc(st.id)}" ${over ? 'style="opacity:.5"' : ""}>${free ? "이 수업안으로 간다" : "이 칸을 바꾼다"}</button></div></div>`;
}
// 본업으로 가려면(체크 목록) · 모집 채널
function fullCard(c) {
  const { S, esc, meter, actRow } = c, I = TU.tu2Info(S), T = S.tutoring; if (T.lv < 3 && !TU.TUSTG) return "";
  const L = TU.fullCheck(S), CHS = TU.chanInfo(S), okN = L.filter((x) => x.ok).length, live = CHS.filter((x) => x.live).length;
  const rows = L.map((x) => `<div class="row small" style="gap:6px;margin-top:3px"><span class="${x.ok ? "good" : "muted"}" style="min-width:16px">${x.ok ? "✓" : "·"}</span><span class="grow" style="min-width:0">${esc(x.n)}</span><b class="${x.ok ? "good" : ""}">${num(x.now)} / ${num(x.need)}</b></div>`).join("");
  const lk = TU.TUSTG ? CHS.filter((x) => x.why) : []; // 11-30 단계화: 아직 못 여는 채널은 자물쇠 알약 + 설명은 펼치기
  const chans = CHS.filter((x) => !lk.includes(x)).map((x) => `<div style="margin-top:6px"><div class="row small" style="gap:6px"><span style="min-width:104px">${esc(x.n)}</span><div class="grow">${meter(x.heat, 100, x.live ? "var(--green)" : "var(--line)")}</div><b style="min-width:30px;text-align:right">${x.heat}</b></div>
    ${x.why ? `<div class="tiny muted">${esc(x.why)} · ${esc(x.tip)}</div>` : `<div class="acts" style="padding:0;margin-top:3px">${actRow("tu_chan", x.id, `${x.n} 다지기${x.live ? "" : " (식어 있음)"}`)}</div>`}</div>`).join("");
  return `<div class="card"${TU.TUSTG ? nwAt(c, "full") : ""}><h3>${I.full ? "본업 운영" : "본업으로 가려면"}${TU.TUSTG ? nwTag(c, "full") : ""} <small>${I.full ? `수업안 ${I.cap}/${I.capFull}명까지 열림` : `${okN}/${L.length} 채움`}</small></h3>${rows}
    ${TU.TUSTG && !I.full ? `<div class="tiny muted" style="margin-top:6px">다 채우기 전에 퇴사하면 문의가 모자라요.</div><details style="margin-top:2px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">자세히 ▾</summary><div class="tiny muted">다 채우기 전에 퇴사하면 본업 수업안 상한(${I.capFull}명)이 다 안 열려요. 본업은 낮 타임까지 채워야 해서 모집 채널을 넓혀야 차요.</div></details>` : `<div class="tiny muted" style="margin-top:6px">${I.full ? `본업 수업안 상한(${I.capFull}명)은 위 조건과 살아 있는 모집 채널(${live}/3)이 찬 만큼 열려요.` : `다 채우기 전에 퇴사하면 본업 수업안 상한(${I.capFull}명)이 다 안 열리고 문의가 모자라요. 본업은 낮 타임까지 채워야 해서 모집 채널을 넓혀야 차요.`}</div>`}
    ${I.full ? `<div class="row wrap" style="gap:6px;margin-top:8px">${TU.dayWhy(S) ? (TU.TUSTG ? `<span class="tu-lock" style="margin-top:0">🔒 낮 타임 종합반 · ${esc(TU.dayWhy(S))}</span>` : `<span class="tag" style="opacity:.75">낮 타임 종합반: ${esc(TU.dayWhy(S))}</span>`) : '<button class="btn sm" data-tuday="1">낮 타임 종합반 열기(1타임)</button>'}${T.studs.filter((x) => x.grp).map((x) => `<button class="btn sm ${x.ta ? "gold" : ""}" style="white-space:normal;min-width:0" data-tuta="${esc(x.id)}">${esc(TU.studLabel(x))} ${x.ta ? "· 조교 반(되찾기)" : "· 조교에게 넘기기"}</button>`).join("")}</div>` : ""}
    <div class="sec" style="margin-top:8px">모집 채널 <small class="muted">살아 있음 ${live}곳 · 방치하면 달마다 식어요</small></div>${chans}</div>`;
}
// 수업료: 시세 · 오토 | 직접 · 인상 통보
const PXD = { hr: null, t: -1 }; // 직접 정할 때 고르는 중인 값(저장하지 않는 화면 상태)
function priceCard(c) {
  const { S, esc } = c; if (PXD.t !== S.t) { PXD.hr = null; PXD.t = S.t; }
  const I0 = TU.priceInfo(S), I = !I0.auto && PXD.hr != null ? TU.priceInfo(S, PXD.hr) : I0, f = I.mk.f, w = I.pw, one = (v) => (Math.round(v * 10) / 10).toFixed(1);
  const sg = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v * 100))}%`, chip = (t, v, cls) => `<span class="tag ${cls || (v > 0.004 ? "green" : v < -0.004 ? "red" : "")}" style="font-size:12px">${t} ${sg(v)}</span>`;
  const chips = [`<span class="tag" style="font-size:12px">${S.tutoring.lv}단계 기준 ${one(I.mk.base)}만</span>`, chip("물가", f.pi - 1, " "), f.pop < 0.995 ? chip("학생 수 감소", f.pop - 1) : "", Math.abs(f.cmp) >= 0.005 ? chip("경쟁 선생·학원", f.cmp) : "", f.seas ? chip(f.seas > 0 ? "시험 대비 수요" : "방학·비수기", f.seas) : "", f.ref > 0.004 ? chip("평가 개편 불안", f.ref) : ""].join(" ");
  const pwL = [["업의 이해도", w.und], ["성적 상승 실적", w.ups], ["학부모 후기", w.rev], ["입시 전문·대기 명단 같은 이름값", w.flags]].filter((x) => x[1] > 0.004).map((x) => `${x[0]} ${sg(x[1])}`).join(" · ");
  const feelCls = I.feel === "많음" ? "green" : I.feel === "보통" ? "" : "red";
  const mode = `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" style="flex:1;min-width:0;${I.auto ? "border:2px solid var(--gold);" : ""}" data-tupxmode="auto">${I.auto ? '<b class="gold">✓</b> ' : ""}오토</button><button class="btn sm" style="flex:1;min-width:0;${I.auto ? "" : "border:2px solid var(--gold);"}" data-tupxmode="manual">${I.auto ? "" : '<b class="gold">✓</b> '}직접</button></div>`;
  const body = I.auto ? `<div class="row wrap" style="gap:6px;align-items:baseline;margin-top:8px"><span class="small">오토가 잡은 값</span><b class="gold" style="font-size:20px">시간당 ${one(I.hr)}만</b><span class="tiny muted">(시세의 ${I.pct}%)</span><span class="grow"></span><span class="tag ${feelCls}">문의 ${I.feel}</span></div>
      <div class="tiny muted" style="margin-top:4px">${TU.TUSTG ? "보수적으로 잡아요. 잘 맞춘 값보다 덜 벌어요." : "보수적으로 잡아요. 문의가 끊기지는 않지만 잘 맞춘 값보다 덜 벌어요. 시세가 급하게 움직이면(시험 달 · 방학 · 평가 개편) 한두 달 늦게 따라가요. 기존 학생 인상은 알아서 하지 않아요."}</div>`
    : `<div class="row wrap" style="gap:6px;align-items:baseline;margin-top:8px"><span class="small">${PXD.hr != null && PXD.hr !== I0.cur ? "이 값이라면" : "내 수업료"}</span><b class="gold" style="font-size:20px">시간당 ${one(I.hr)}만</b><span class="tiny muted">(시세의 ${I.pct}%)</span><span class="grow"></span><span class="tag ${feelCls}">문의 ${I.feel}</span></div>
      <div class="tiny muted" style="margin-top:4px">시범수업 전환 ${I.conv >= 1 ? "+" : "−"}${Math.abs(Math.round((I.conv - 1) * 100))}% · 오토라면 ${one(I.autoHr)}만 · 지금 정해 둔 값 ${one(I0.cur)}만</div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:6px">${[-0.5, -0.1, 0.1, 0.5].map((d) => `<button class="btn sm" style="min-width:0;padding-left:0;padding-right:0" data-tupxd="${d}">${d > 0 ? "+" : "−"}${Math.abs(d)}만</button>`).join("")}</div>
      <div class="row wrap" style="gap:6px;margin-top:6px"><span class="grow tiny muted">${I0.canSet ? "한 달에 한 번 · 새 학생부터 이 값" : "이번 달은 이미 바꿨어요"}</span><button class="btn sm gold" data-tupxset="1" ${!I0.canSet || PXD.hr == null || PXD.hr === I0.cur ? 'style="opacity:.5"' : ""}>이 값으로 정한다</button></div>`;
  const N = I0.notice, note = N.pending ? '<div class="tiny" style="margin-top:8px"><span class="tag blue">인상을 알렸어요 · 다음 달 정산 때 답이 와요</span></div>'
    : N.n ? `<div class="row wrap" style="gap:6px;margin-top:8px"><span class="grow tiny muted" style="min-width:0">지금 값보다 싸게 받는 기존 학생 ${N.n}명(평균 ${Math.round(N.g * 100)}% 낮음)${N.can ? ` · 알리면 한 명당 약 ${Math.round(N.risk * 100)}%가 그만둬요` : ` · 통보는 ${N.wait}달 뒤부터`}</span><button class="btn sm" data-tupxnote="1" ${N.can ? "" : 'style="opacity:.5"'}>인상 통보</button></div>` : "";
  return `<div class="card"${TU.TUSTG ? nwAt(c, "price") : ""}><h3>수업료${TU.TUSTG ? nwTag(c, "price") : ""} <small>시세 시간당 ${one(I.mk.v)}만 · 1:1 고등 기준</small></h3>
    <div class="row wrap" style="gap:4px">${chips}</div>
    <div class="tiny muted" style="margin-top:6px">내가 받을 만한 값 <b>${one(I.val)}만</b>${pwL ? ` (${esc(pwL)})` : " (아직 웃돈을 받을 실적이 없어요)"}</div>${mode}${body}${note}
    <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer;display:inline-block">값을 어떻게 정하나 ▾</summary><div class="tiny muted" style="margin-top:4px">${TU.TUSTG ? "오토는 문의가 끊기지 않게 잡아요. 시세가 급하게 움직이면(시험 달 · 방학 · 평가 개편) 한두 달 늦게 따라가고, 기존 학생 인상은 알아서 하지 않아요. " : ""}싸게 부르면 문의와 시범수업 전환이 늘지만 남는 것이 적고 타임이 금방 차요. 받을 만한 값보다 비싸게 부르면 문의가 줄고, 두 배 가까이 부르면 끊겨요. 업의 이해도 · 성적 상승 실적 · 후기가 쌓이면 더 불러도 문의가 줄지 않아요. 비싸게 받는 학생일수록 학부모 기대가 커서, 시험에서 성적이 안 오르면 항의와 환불이 세요. 학년 · 과목 · 지역에 따라 학생마다 값이 조금씩 달라요.</div></details></div>`;
}
function bind2(c, done) {
  c.q("[data-tuday]", () => done(TU.openDay(c.S)));
  c.q("[data-tuta]", (el) => done(TU.toggleTa(c.S, el.dataset.tuta)));
  c.q("[data-tupxmode]", (el) => { PXD.hr = null; done(TU.setPriceMode(c.S, el.dataset.tupxmode)); });
  c.q("[data-tupxd]", (el) => { const I = TU.priceInfo(c.S); PXD.t = c.S.t; PXD.hr = Math.round(Math.min(I.hi, Math.max(I.lo, (PXD.hr ?? I.cur) + +el.dataset.tupxd)) * 10) / 10; c.render(); });
  c.q("[data-tupxset]", () => { if (PXD.hr == null) return; const msg = TU.setPrice(c.S, PXD.hr); PXD.hr = null; done(msg); });
  c.q("[data-tupxnote]", () => done(TU.noticeRaise(c.S)));
  const S = c.S, find = (id) => S.tutoring.studs.find((x) => x.id === id);
  c.q("[data-tuplan]", (el) => { const id = el.dataset.tuplan, st = find(id); if (PB.id === id) { PB.id = null; PB.pick = {}; } else { PB.id = id; PB.pick = st?.pl?.plan ? Object.fromEntries(Object.entries(st.pl.plan).filter(([k]) => k !== "dx")) : {}; } c.render(); });
  c.q("[data-tudx]", (el) => { const [id, card] = el.dataset.tudx.split(":"); done(TU.diagnose(S, id, card || null)); });
  c.q("[data-tupick]", (el) => { const [slot, card] = el.dataset.tupick.split(":"); if (PB.pick[slot] === card) delete PB.pick[slot]; else PB.pick[slot] = card; c.render(); });
  c.q("[data-tunote]", (el) => { const st = find(el.dataset.tunote), N = st && TU.noteOf(S, st); if (N) { PB.pick = {}; for (const k of ["cp", "pr", "hw", "cm"]) if (N.plan[k] && TU.hasCard(S, N.plan[k])) PB.pick[k] = N.plan[k]; } c.render(); });
  c.q("[data-tuset]", (el) => {
    const id = el.dataset.tuset, st = find(id), p = st?.pl; if (!p) return;
    if (TU.freeWin(p)) { const had = p.plan, msg = TU.setPlan(S, id, PB.pick); if (p.plan !== had) { PB.id = null; PB.pick = {}; } return done(msg); }
    const diff = ["cp", "pr", "hw", "cm"].filter((k) => (p.plan[k] || "") !== (PB.pick[k] || ""));
    if (!diff.length) return done("바꾼 칸이 없어요");
    if (diff.length > 1) return done("평소에는 한 달에 한 칸만 바꿀 수 있어요");
    const before = p.chT, msg = TU.swapSlot(S, id, diff[0], PB.pick[diff[0]] || null); if (p.chT !== before) { PB.id = null; PB.pick = {}; } done(msg);
  });
  c.q("[data-tuup]", (el) => done(TU.upgrade(S, el.dataset.tuup)));
  c.q("[data-tubuy]", (el) => done(TU.buyTool(S, el.dataset.tubuy)));
}

// ───────── 11-30 보드 단계화(스위치 TU_STAGE_ON. 꺼져 있으면 아래는 불리지 않는다) ─────────
// 맨 위 '오늘 할 일' → 그 단계에 열린 칸 → 맨 아래 '다음 단계까지'. 클래스 이름은 tu- 로 시작한다
const STG_CSS = `<style>.tu-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;letter-spacing:.02em;margin-left:4px}
.tu-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.tu-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:6px 4px 0 0;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:top}
.tu-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}.tu-items b.ok{color:var(--green)}
.tu-stat{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12.5px;margin-top:8px}.tu-stat b{color:var(--gold)}
.tu-more>summary{cursor:pointer;display:inline-block;font-size:12px;color:var(--muted);margin-top:6px}</style>`;
let TUL = null; // 시험 주소(-tuunlock)로 만든 해금 장면: 보드를 그린 뒤 한 번 띄운다
let STG_N = null; // 이번에 그리는 보드의 '새로' 표시(그리는 동안만 쓴다)
const nwTag = (c, k) => (STG_N?.[k] ? '<span class="tu-new">새로</span>' : ""), nwAt = (c, ...ks) => { const L = ks.filter((k) => STG_N?.[k]); return L.length ? ` data-tunew="${L.join(",")}"` : ""; };
function staged(c, P) {
  const { S, esc, won, boardHead, actRow, meter } = c, T = S.tutoring, N = TU.stgInfo(S), sh = N.show, g = N.g, { n, ua, mx, EV, CHC, I2, L } = P; STG_N = N.nw;
  const more = (sum, body) => `<details class="tu-more"><summary>${sum} ▾</summary><div class="tiny muted" style="margin-top:4px">${body}</div></details>`;
  // 1) 오늘 할 일
  const left = Math.max(0, n - T.ap), late = T.studs.filter((x) => x.par < 50).length;
  const say = !T.studs.length && !T.leads.length ? "과외온에서 학생을 모집하세요. 문의가 오면 시범수업을 해요."
    : T.leads.length && ua < T.open ? `시범수업 문의 ${T.leads.length}건이 와 있어요. 아래에서 시범수업을 하세요.`
    : left ? `이번 달 수업이 ${left}번 남았어요.${TU.examOf(S.cal) ? ` ${TU.examOf(S.cal)} 달이라 빠지면 성적에 바로 보여요.` : ""}`
    : late ? `학부모 만족이 낮은 학생이 ${late}명 있어요. 리포트를 보내세요.` : "이번 달 수업은 다 했어요. 학생을 더 모집하거나 리포트를 보내요.";
  const mainA = [n ? actRow("tu_class", undefined, `화상 수업 (${T.ap}/${n})`) : "", actRow("tu_find"), sh.ops && P.hasSt ? actRow("tu_report", undefined, T.repT === S.t ? "학부모 리포트(이번 달 보냄, 효과 작음)" : "학부모 리포트") : "", g >= 4 ? actRow("tu_make", undefined, `자료·숏폼 만들기 (자료집 ${Math.min(100, T.rec)}%)`) : ""].join("");
  const restA = [!sh.ops && P.hasSt ? actRow("tu_report") : "", g < 4 ? actRow("tu_make") : ""].join("");
  const todo = `<div class="card"><h3>오늘 할 일 <small>${g}단계 · ${esc(N.name)}</small></h3><div class="tu-one">${esc(say)}</div>
    ${n ? `<div class="row small" style="gap:6px;margin-top:6px"><span style="min-width:96px">이번 달 수업</span><div class="grow">${meter(T.ap, n, T.ap >= n ? "var(--green)" : "var(--blue)")}</div><b class="${T.ap >= n ? "good" : "bad"}">${T.ap}/${n}</b></div>` : ""}
    <div class="acts" style="padding:0;margin-top:6px">${mainA}</div>
    <div class="tu-stat"><span>정규 학생 <b>${TU.heads(S)}명</b></span><span>과외온 별점 <b>★ ${T.stars.toFixed(2)}</b></span><span>학부모 후기 <b>${T.reviews}개</b></span></div>
    <details class="tu-more"><summary>${restA ? "그 밖의 행동 · 규칙" : "과외 규칙"} ▾</summary>${restA ? `<div class="acts" style="padding:0;margin-top:4px">${restA}</div>` : ""}<div class="tiny muted" style="margin-top:4px">돈 내는 고객은 학부모, 수업 듣는 고객은 학생. 둘 다 챙겨야 남아요. 화상이라 지방·섬·해외 학생도 받을 수 있어요. 과외온 학생은 수수료 ${Math.round(T.cut * 100)}%, 소개·직거래는 0%. 처음엔 메시지 200통에 1건 성사라는 말도 있어요.</div></details></div>`;
  // 2) 주간 시간표(이번 달 수업 막대는 '오늘 할 일'로 옮김)
  const tt = `<div class="card"><h3>주간 시간표 <small>${ua}/${T.open}타임 · 상한 ${mx}</small></h3>
    <div style="display:grid;grid-template-columns:repeat(${P.cols},minmax(0,1fr));gap:4px">${P.grid}</div>
    <div class="row wrap small" style="margin-top:8px"><span>열어 둔 타임</span><div class="stepper"><button data-tuopen="-1">−</button><b>주 ${T.open}</b><button data-tuopen="1">+</button></div><span class="grow"></span><span class="tag ${TU.examOf(S.cal) ? "red" : TU.isVac(S.cal) ? "blue" : TU.SEASON[S.cal - 1] >= 1.2 ? "gold" : ""}">${S.cal}월</span></div>
    <div class="tu-one">${esc(SEAS_TIP(S.cal))} · ${TU.employed(S) ? "6타임 넘으면 회사 눈치·체력 ↓" : "퇴사해서 낮 수업도 가능"}</div></div>`;
  // 3) 평가 방식: 한 줄 + 펼치기(수업 적합도는 여기에만)
  const evOne = EV.fit < 100 ? (I2 ? `노트 ${I2.total}장 가운데 ${I2.fresh}장이 지금 평가에 맞아요. 연구로 다시 맞추세요.` : "적합도가 낮으면 성적이 덜 올라요. 연구로 올리세요.") : EV.warn ? (P.canPrep ? `개편 전에 미리 연구해 두면 덜 떨어져요${TU.BOOK && D.TU_REAL_ON ? ". 개편 뒤 흔들리는 달도 짧아져요" : ""}(${EV.prep}/${CHC.prepMax}).` : `미리 준비 ${EV.prep}/${CHC.prepMax} 완료.`) : "지금은 수업이 평가에 잘 맞아요.";
  const evalCard = !sh.eval ? "" : `<div class="card"${nwAt(c, "eval")}><h3>평가 방식${nwTag(c, "eval")} <small>${esc(EV.name)}${EV.n ? ` · 개편 ${EV.n}번째` : ""}</small></h3>
    <div class="row small" style="gap:6px"><span style="min-width:96px">수업 적합도</span><div class="grow">${meter(EV.fit, 100, P.fitCol)}</div><b class="${EV.fit < 60 ? "bad" : EV.fit >= 90 ? "good" : ""}" style="min-width:42px;text-align:right">${EV.fit}${TU.TU2 ? "%" : "/100"}</b></div>
    ${EV.warn ? `<div class="row wrap" style="margin-top:6px;gap:4px"><span class="tag red">개편 예고 · 약 ${EV.left}달 뒤</span><span class="tiny muted">다음: ${esc(EV.nextName)}</span></div>` : ""}
    <div class="tu-one">${esc(evOne)}</div>
    ${EV.fit < 100 || P.canPrep ? `<div class="acts" style="padding:0;margin-top:6px">${actRow("tu_study", undefined, EV.fit < 100 ? `새 평가 연구 (적합도 ${EV.fit})` : `새 평가 연구 (미리 준비 ${EV.prep}/${CHC.prepMax})`)}</div>` : ""}
    ${more("평가와 노트 설명", `${P.evTipX} 학생 수요: 처음의 ${P.popPct}% · 학령인구가 줄어 문의가 해마다 약 ${(TU.popRate() * 100).toFixed(1)}%씩 줄어요.${EV.fee < 0.995 ? ` 학생이 줄어 수업료 시세도 −${Math.round((1 - EV.fee) * 100)}%.` : ""}`)}</div>`;
  // 4) 운영: 유료 광고(2단계) · 소그룹반(4단계) · 조교(5단계). 아직 안 열린 것은 보이지 않는다
  const grpB = !sh.grp || T.lv < 4 ? "" : I2 && I2.grpWhy ? `<div class="tu-one">소그룹반: ${esc(I2.grpWhy)}</div>` : `<button class="btn sm" data-tugrp="1" ${ua + 1 > T.open ? 'style="opacity:.5"' : ""}>4인 소그룹반 열기(1타임)</button>`;
  const agB = (sh.agent && T.lv >= (I2 && I2.full ? 4 : 5)) || T.agent ? `<button class="btn sm ${T.agent ? "gold" : ""}" data-tuagent="1">${T.agent ? "조교 계약 끝내기" : `조교 채용 월 ${won(Math.round(45 * c.SYN.pi(S)))}`}</button>` : "";
  const ops = !sh.ops ? "" : `<div class="card"${nwAt(c, "ops")}><h3>운영${nwTag(c, "ops")} <small>프로필 ${Math.round(T.prof)}점${T.mats ? ` · 자료집 ${T.mats}권` : ""}</small></h3><div class="row wrap" style="gap:6px">
    <button class="btn sm ${T.ad ? "gold" : ""}" data-tuad="1">${T.ad ? "유료 광고 끄기" : `유료 광고 월 ${won(Math.round(20 * c.SYN.pi(S)))}`}</button>${grpB.startsWith("<button") ? grpB : ""}${agB}</div>${grpB.startsWith("<div") ? grpB : ""}
    ${g >= 5 ? `<div class="tu-one"${nwAt(c, "mat")}>자료 판매${nwTag(c, "mat")} · 자료집 ${T.mats}권이 달마다 팔려요${L?.mat ? ` · 지난달 ${won(L.mat)}` : ""}</div>` : ""}
    ${T.autoRep || T.ai || T.series ? `<div class="tu-one">${[T.autoRep ? "정기 리포트 중" : "", T.ai ? "AI 채점" : "", T.series ? "출제경향 시리즈" : ""].filter(Boolean).join(" · ")}</div>` : ""}</div>`;
  // 5) 지난달 정산(순이익은 여기에만)
  const bill = sh.bill && L && (L.rev || L.mat) ? `<div class="card"${nwAt(c, "bill")}><h3>지난달 정산${nwTag(c, "bill")} <small>순이익 <b class="${P.net >= 0 ? "good" : "bad"}">${won(P.net)}</b>${L.ex ? ` · ${esc(L.ex)}` : ""}</small></h3><div class="kv">
    <div><div class="k">수업료</div><div class="v">${won(L.rev)}</div></div><div><div class="k">자료 판매</div><div class="v">${won(L.mat)}</div></div>
    <div><div class="k">수수료·비용</div><div class="v bad">−${won(L.cost)}</div></div><div><div class="k">수업 진행</div><div class="v ${L.q >= 100 ? "good" : "bad"}">${L.q}%</div></div></div>
    ${L.q < 100 ? '<div class="tu-one">수업을 다 못 하면 수업료 일부를 환불·보강으로 미뤄요.</div>' : ""}</div>` : "";
  // 6) 다음 단계까지
  const X = N.next, next = `<div class="card"><h3>${X ? `다음 단계: ${esc(X.name)}` : "끝 단계예요"} <small>지금 ${g}단계 · ${esc(N.name)}</small></h3>
    ${X ? `${meter(N.pct, 100, "var(--gold)")}<div class="tu-items">${X.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now.toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}</b></span>`).join("")}</div>`
      : `<div class="tu-one">열 수 있는 칸은 다 열었어요. 그룹·자료 매출이 연봉을 넘으면 '모니터 속 일타 선생' 엔딩이에요.</div>${TU.BOOK ? bookBar(c) : ""}`}</div>`;
  const studs = sh.studs && T.studs.length ? P.studs.replace('<div class="sec">', `<div class="sec"${nwAt(c, "studs")}>`).replace("</div>", `${nwTag(c, "studs")}</div>`) : "";
  const und = sh.und ? undCard(c).replace("<small>(수업 적합도)</small>", "").replace('class="card a6und"', `class="card a6und"${nwAt(c, "und")}`).replace("<h3>업의 이해도", `<h3>업의 이해도${nwTag(c, "und")}`) : "";
  const html = `${boardHead("tutoring")}${STG_CSS}${todo}${P.leads}${P.f30}${tt}${studs}${sh.book ? bookCard(c, `${nwAt(c, "book")}`, nwTag(c, "book")) : ""}${sh.price ? priceCard(c) : ""}${evalCard}${und}${sh.bag ? bagCard(c) : ""}${ops}${sh.full ? fullCard(c) : ""}${bill}${next}`;
  STG_N = null; return html;
}

// 12-19 제자 장부 칸: 제자 수(5단계면 수업료 배율과 막대) · 최근 세 줄 · 펼치면 장부 전체
function bookBar(c) { const B = TU.bookInfo(c.S); return `<div class="row small" style="gap:6px;margin-top:6px"><span style="min-width:64px">제자</span><div class="grow">${c.meter(Math.min(B.n, B.full), B.full, B.n >= B.full ? "var(--green)" : "var(--gold)")}</div><b style="min-width:54px;text-align:right">${B.n}/${B.full}명</b></div>`; }
function bookCard(c, attr = "", tag = "") {
  const { S, esc } = c, B = TU.bookInfo(S), row = (x) => `<div class="tiny" style="padding:3px 0;border-top:1px solid rgba(128,128,128,.18)">${x.dj ? '<span class="tag gold">제자</span> ' : ""}${esc(TU.bookRow(x))}</div>`;
  const top = B.lv5 ? `${B.yrs} 넘게 가르친 제자 <b>${B.n}/${B.full}명</b> · 수업료 <b class="gold">×${B.k.toFixed(2)}</b>${B.n < B.full ? " · 제자가 늘수록 수업료가 올라요" : ""}` : `${B.yrs} 넘게 가르친 제자 <b>${B.n}명</b>`;
  return `<div class="card"${attr}><h3>제자 장부${tag} <small>떠난 학생 ${B.out}명</small></h3><div class="small">${top}</div>
    ${B.now.length ? `<div class="tiny muted" style="margin-top:4px">지금 가르치는 제자: ${esc(B.now.join(" · "))}</div>` : ""}
    <div style="margin-top:6px">${B.rows.length ? B.rows.slice(0, 3).map(row).join("") : '<div class="tiny muted">아직 떠난 학생이 없어요. 학생이 떠나면 이름으로 한 줄이 남아요.</div>'}</div>
    ${B.rows.length > 3 ? `<details class="tu-more" style="margin-bottom:-4px"><summary>장부 펼치기 ▾</summary><div style="margin-top:4px">${B.rows.slice(3).map(row).join("")}</div></details>` : ""}</div>`;
}

// 12-16 요구사항 · 흔들리는 때 · 유명도 줄(학생 목록 머리)
function demHead(c) {
  const S = c.S, T = S.tutoring; if (!D.TU_REAL_ON) return ""; const n = TU.demSum(S), R = D.TU_REAL, L = [];
  if (TU.slumpOn(S)) L.push(`<div class="tiny bad">${c.esc(T.slump.why)}. ${T.slump.t - S.t}달 동안 새 문의가 줄고 그만두는 학생이 늘어요.</div>`);
  if (n) L.push(`<div class="tiny">학부모 요구 <b class="bad">${n}개</b>${TU.demAp(S) ? ` · 수업 행동력 +${TU.demAp(S)}` : ""} · 새 문의 −${Math.round(Math.min(R.dem.lamMax, n * R.dem.lam) * 100)}% <span class="muted">선을 그으면 요구가 사라지고 학부모 만족이 ${-R.dem.par} 내려가요.</span></div>`);
  if (T.lv >= 5 && !TU.BOOK) L.push(`<div class="tiny muted">유명도 ${Math.round(D.tuRen(T) * 100)}/100 · 후기와 별점이 쌓일수록 수업료가 올라요(지금 ×${D.tuK(T).toFixed(2)}).</div>`);
  return L.length ? `<div class="card" style="padding:10px 12px">${L.join("")}</div>` : "";
}
