// 미니게임(cs9) "1:1:1 배치": 종합컨설팅 멘티의 자소서 문항 배치(12-19). 역량 하나에 경험 하나, 문항 하나.
// 문항·역량 짝 셋이 놓여 있고, 아래 경험 카드 6장(정답 3 + 스펙 함정 2 + 안 맞는 경험 1) 중 맞는 카드를 칸마다 한 장씩 놓는다.
// 조작: 카드 톡 → 칸 톡(칸 먼저 톡 → 카드 톡도 된다). 카드를 끌어 칸에 놓아도 된다. 찬 칸을 톡 하면 카드가 돌아온다. 다 놓으면 [확정].
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

// 멘티 10명분. r 세 줄 = [문항, 역량, 맞는 경험 카드, 왜 맞는지 한 줄], sp = 스펙 함정 두 장(점수·자격), off = [안 맞는 경험 카드, 그 경험이 보여 주는 것]
const MENTEES = [
  { tag: "마케팅 신입 · 유통 대기업", r: [["지원동기", "고객 읽기", "손님 150명 설문해 메뉴 교체", "설문으로 손님이 바라는 걸 알아낸 일"], ["협업 경험", "설득", "축제 부스 12곳 섭외", "망설이던 가게를 찾아가 돌려세운 일"], ["도전 경험", "끈기", "공모전 4번 낙방, 5번째 입상", "떨어져도 다시 낸 일"]], sp: ["토익 900점", "컴활 1급"], off: ["회비 장부 오류 9건 발견", "꼼꼼함"] },
  { tag: "영업 신입 · 중견 제조사", r: [["성격의 장점", "관계 쌓기", "단골 40명 이름 외워 재방문 늘림", "사람을 기억해 다시 오게 만든 일"], ["도전 경험", "설득", "거절한 사장님 3번 찾아가 납품", "안 된다던 사람을 돌려세운 일"], ["직무 역량", "숫자 감각", "원가표 만들어 마진 5%p 올림", "숫자로 따져 이익을 키운 일"]], sp: ["운전면허 1종 보통", "토익스피킹 레벨 7"], off: ["보고서 40쪽 오타 0건 검수", "꼼꼼함"] },
  { tag: "기획 신입 · IT 서비스 대기업", r: [["직무 역량", "분석력", "카페 3곳 매출 비교해 원인 정리", "자료를 모아 원인을 찾은 일"], ["도전 경험", "기획력", "학과 박람회 처음 열어 200명 모음", "없던 행사를 처음부터 짠 일"], ["협업 경험", "조율", "동아리 2곳 일정 다툼 중재", "서로 다른 두 쪽을 맞춘 일"]], sp: ["한국사 1급", "학점 4.2"], off: ["헬스장 회원권 하루 15건 판매", "판매력"] },
  { tag: "재무 신입 · 금융 대기업", r: [["직무 역량", "숫자 감각", "동아리 예산 600만 원 짜고 결산", "돈의 흐름을 숫자로 맞춘 일"], ["성격의 장점", "꼼꼼함", "보고서 60쪽에서 오타 23개 잡음", "작은 틀림을 끝까지 잡아낸 일"], ["협업 경험", "책임감", "빠진 조원 2명 몫까지 맡아 완주", "맡은 일을 끝까지 메운 일"]], sp: ["전산회계 1급", "토익 920점"], off: ["거리 공연 홍보로 관객 80명", "홍보력"] },
  { tag: "인사 신입 · 중견 유통사", r: [["지원동기", "듣는 힘", "후배 25명 고민 상담 일지 작성", "사람 이야기를 듣고 적어 둔 일"], ["협업 경험", "기준 세우기", "5인 조별 과제 역할표로 다툼 해결", "규칙을 정해 불만을 없앤 일"], ["직무 역량", "쉽게 설명하기", "신입 부원 교육 3회 직접 강의", "처음 온 사람을 가르친 일"]], sp: ["직업상담사 2급", "학점 4.0"], off: ["플리마켓 하루 매출 30만 원", "판매력"] },
  { tag: "구매 신입 · 자동차 부품 중견사", r: [["직무 역량", "비교 분석", "인쇄소 5곳 견적 비교해 20% 절약", "여러 곳을 견줘 싼 곳을 고른 일"], ["도전 경험", "협상", "대관료 80만→50만 원으로 깎음", "말로 값을 깎아 낸 일"], ["협업 경험", "일정 관리", "졸업 전시 6주 일정표로 마감 사수", "순서를 짜 마감을 지킨 일"]], sp: ["유통관리사 2급", "오픽 IH"], off: ["어린이 캠프 30명 인솔", "이끄는 힘"] },
  { tag: "MD 신입 · 패션 대기업", r: [["지원동기", "유행 읽기", "매장 20곳 돌며 잘 팔리는 옷 기록", "잘 팔리는 물건을 눈으로 본 일"], ["직무 역량", "숫자 감각", "중고 거래 60건 마진 장부 기록", "남는 돈을 숫자로 적은 일"], ["도전 경험", "실행력", "아이디어 2주 만에 굿즈로 판매", "생각을 바로 물건으로 만든 일"]], sp: ["컬러리스트 산업기사", "토익 880점"], off: ["기숙사 소음 다툼 6건 중재", "조율"] },
  { tag: "PM 신입 · IT 서비스 중견사", r: [["지원동기", "문제 찾기", "사용자 15명 만나 불편 정리", "쓰는 사람에게서 불편을 찾은 일"], ["직무 역량", "우선순위", "기능 12개 중 3개만 골라 출시", "덜 급한 걸 버리고 기한을 지킨 일"], ["협업 경험", "조율", "개발·디자인 4명 의견 차 중재", "서로 다른 말을 하나로 모은 일"]], sp: ["정보처리기사", "SQL 자격증"], off: ["카페 알바 2년, 지각 0번", "성실함"] },
  { tag: "마케팅 중고신입 · 화장품 중견사", r: [["직무 역량", "콘텐츠 만들기", "영상 40편 올려 구독자 5천 명", "직접 만들어 사람을 모은 일"], ["성격의 장점", "성과 측정", "광고 문구 2개 시험해 클릭 비교", "결과를 숫자로 견줘 본 일"], ["지원동기", "고객 읽기", "후기 300개 읽고 불만 유형 분류", "손님 말에서 불편을 읽어 낸 일"]], sp: ["검색광고마케터 1급", "토익 950점"], off: ["농촌 봉사 2주, 12명 조장", "이끄는 힘"] },
  { tag: "영업관리 신입 · 식품 대기업", r: [["지원동기", "현장 감각", "마트 15곳 돌며 진열 위치 조사", "발로 뛰어 매장을 본 일"], ["직무 역량", "숫자 감각", "분식집 3개월 매출 요일별 정리", "매출을 숫자로 쪼개 본 일"], ["협업 경험", "갈등 풀기", "알바 6명 근무표 다툼 해결", "부딪친 사람들 사이를 푼 일"]], sp: ["한자 2급", "오픽 AL"], off: ["독서 모임 3년, 책 90권 완독", "꾸준함"] },
];
const PER = 32; // 멘티 한 명에 주는 시간(초)

const CSS = `
.a6c9-in{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2a2540,#12152a 70%);overflow:auto;-webkit-touch-callout:none}
.a6c9-hd{flex:0 0 auto;display:flex;align-items:center;gap:8px;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:11px;padding:5px 9px;box-shadow:0 4px 14px #0009}
.a6c9-hd b{flex:1;min-width:0;font-size:13px;line-height:1.3;word-break:keep-all}
.a6c9-hd em{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:8px;padding:3px 7px;white-space:nowrap}
.a6c9-rs{flex:0 0 auto;display:flex;flex-direction:column;gap:5px}
.a6c9-r{display:flex;align-items:stretch;gap:6px;min-height:48px;cursor:pointer}
.a6c9-k{flex:0 0 37%;min-width:0;display:flex;flex-direction:column;justify-content:center;background:#20243d;border:1px solid #4a5280;border-radius:10px;padding:4px 8px;line-height:1.3}
.a6c9-k small{font-size:12px;font-weight:700;color:#aab0d0}
.a6c9-k b{font-size:13.5px;color:#ffe7a0;word-break:keep-all}
.a6c9-sl{flex:1;min-width:0;display:flex;align-items:center;border:1.5px dashed #4a5280;border-radius:10px;padding:4px 9px;background:#ffffff08;color:#8a90ad;font-size:12.5px;font-weight:700;line-height:1.35;word-break:keep-all}
.a6c9-r.f .a6c9-sl{border-style:solid;border-color:#cfc6b0;background:linear-gradient(#fffdf7,#f1ecdf);color:#2a2620;box-shadow:0 2px 0 #bdb39c}
.a6c9-rs.pk .a6c9-r:not(.f) .a6c9-sl,.a6c9-r.arm .a6c9-sl{border-color:#f5c04e;color:#f5c04e;animation:a6c9nx .9s ease-in-out infinite}
.a6c9-rs .a6c9-r.ov .a6c9-sl{border-style:solid;border-color:#8ff0bf;box-shadow:0 0 0 2px #8ff0bf}
.a6c9-r.pop .a6c9-sl{animation:a6c9pop .25s ease-out}
@keyframes a6c9nx{50%{border-color:#f5c04e55}}
@keyframes a6c9pop{0%{transform:scale(.94)}60%{transform:scale(1.03)}100%{transform:none}}
@keyframes a6c9in{from{transform:translateY(10px);opacity:0}}
.a6c9-hn{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr;gap:5px}
.mg .a6c9-c,.a6c9-gh{min-height:46px;text-align:left;padding:5px 8px;border-radius:10px;background:linear-gradient(#fffdf7,#f1ecdf);color:#2a2620;font-size:12.5px;font-weight:700;line-height:1.35;word-break:keep-all;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007}
.mg .a6c9-c{touch-action:none;animation:a6c9in .3s ease-out backwards}
.mg .a6c9-c.sel{background:linear-gradient(#fff3c4,#ffd978);box-shadow:0 0 0 2px #f5c04e,0 5px 12px #0008;transform:translateY(-2px)}
.mg .a6c9-c.used{visibility:hidden}
.mg .a6c9-c.drg{opacity:.3}
.a6c9-gh{position:absolute;z-index:8;display:flex;align-items:center;pointer-events:none;box-shadow:0 0 0 2px #f5c04e,0 12px 22px #000b}
.a6c9-in.rev .a6c9-r{flex-direction:column;gap:0;min-height:0;cursor:default;overflow:hidden;border-radius:10px;border:1.5px solid #3cbf7a;background:#e6fff0;color:#143524;animation:a6c9in .25s ease-out backwards}
.a6c9-in.rev .a6c9-r:nth-child(2){animation-delay:.12s}.a6c9-in.rev .a6c9-r:nth-child(3){animation-delay:.24s}
.a6c9-in.rev .a6c9-r.ng{border-color:#ff5a6a;background:#ffeef0;color:#3a1218}
.a6c9-in.rev .a6c9-k{flex:0 0 auto;flex-direction:row;align-items:baseline;justify-content:flex-start;gap:6px;border:0;border-radius:0;background:#1f9a5c;padding:2px 9px}
.a6c9-in.rev .a6c9-r.ng .a6c9-k{background:#d8404f}
.a6c9-in.rev .a6c9-k small{color:#fff;opacity:.9}
.a6c9-in.rev .a6c9-k b{color:#fff;font-size:13px}
.a6c9-in.rev .a6c9-sl{display:block;border:0;border-radius:0;background:none;box-shadow:none;color:inherit;padding:4px 9px 5px;animation:none}
.a6c9-sl i{font-style:normal;font-weight:900;margin-right:5px}
.a6c9-sl s{color:#b02a3a}
.a6c9-sl u{text-decoration:none;font-weight:900;color:#0f6a3c}
.a6c9-sl small{font-size:12px;font-weight:600;opacity:.85;margin-left:5px}
.a6c9-sl p{margin:1px 0 0}
.a6c9-hn.nt{display:block;background:#0d1020;border:1px solid #2c3150;border-radius:11px;padding:6px 10px;font-size:12.5px;line-height:1.45;color:#c9cde6;word-break:keep-all}
.a6c9-hn.nt b{color:#ffe7a0}
.a6c9-hn.nt div+div{margin-top:2px}
@media (prefers-reduced-motion:reduce){.mg .a6c9-c,.a6c9-in.rev .a6c9-r,.a6c9-r.pop .a6c9-sl,.a6c9-rs.pk .a6c9-r:not(.f) .a6c9-sl,.a6c9-r.arm .a6c9-sl{animation:none}}
`;

export const GAME = {
  key: "cs9", base: "cs", n: "1:1:1 배치", desc: "멘티의 경험 카드를 문항·역량 칸에 한 장씩 맞춰 놓아요",
  how: ["<b>문항 셋</b>과 그 직무가 바라는 <b>역량 셋</b>이 놓여 있어요. 아래는 멘티의 경험 카드예요.", "역량 하나에 <b>경험 하나, 문항 하나</b>. 카드를 톡, 칸을 톡. 같은 경험은 한 번만.", "<b>점수·자격 카드</b>는 함정이에요. 사건이 있는 경험만 정답!"],
  steps: () => [["🧩", "역량 셋 보기"], ["🃏", "경험 카드 놓기"], ["🚫", "스펙은 함정"]],
  css: CSS,
  run(host, ez, finish) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.cs9;
    const N = 2, ezf = 1 + (ez - 1) * 0.5, ms = shuffle(MENTEES).slice(0, N);
    const F = frame(host, "cs9", "1:1:1 배치", "", "", `<button class="mg-btn gold" data-go disabled>확정</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6c9-in"><div class="a6c9-hd"><b></b><em></em></div><div class="a6c9-rs"></div><div class="a6c9-hn"></div></div>`);
    const IN = F.stage.querySelector(".a6c9-in"), hdB = IN.querySelector(".a6c9-hd b"), hdE = IN.querySelector(".a6c9-hd em"), rs = IN.querySelector(".a6c9-rs"), hn = IN.querySelector(".a6c9-hn"), go = F.foot.querySelector("[data-go]");
    let mi = -1, M = null, phase = "wait", over = false, tm = null, sec = 1, selC = -1, selS = -1, drag = null, clickBlock = 0, revAt = 0; const res = [];
    const later = (fn, ms2) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms2);
    // 칸·카드 모양을 지금 상태에 맞춘다(요소는 다시 만들지 않는다. 끌기 도중에도 안전)
    const sync = () => {
      M.slot.forEach((k, s) => { const row = rs.children[s], sl = row.lastElementChild; row.classList.toggle("f", k >= 0); row.classList.toggle("arm", selS === s); sl.textContent = k >= 0 ? M.cards[k].t : "경험 카드 한 장"; });
      rs.classList.toggle("pk", selC >= 0);
      [...hn.children].forEach((b, k) => { b.classList.toggle("used", M.slot.includes(k)); b.classList.toggle("sel", selC === k); });
      go.disabled = M.slot.includes(-1);
    };
    const place = (k, s) => {
      const at = M.slot.indexOf(k); if (at >= 0) M.slot[at] = -1;
      M.slot[s] = k; selC = -1; selS = -1; SFX.snap(); vib(10); sync();
      const row = rs.children[s]; row.classList.remove("pop"); void row.offsetWidth; row.classList.add("pop");
    };
    const tapCard = (k) => { if (phase !== "play" || !M.cards[k] || M.slot.includes(k)) return; if (selS >= 0) return place(k, selS); selC = selC === k ? -1 : k; SFX.tok(); sync(); };
    const tapSlot = (s) => {
      if (phase !== "play" || !(s >= 0 && s < 3)) return;
      if (selC >= 0) return place(selC, s);
      if (M.slot[s] >= 0) { M.slot[s] = -1; selS = -1; SFX.pop(); sync(); return; }
      selS = selS === s ? -1 : s; SFX.tok(); sync();
    };
    hn.onclick = (e) => { if (performance.now() - clickBlock < 400) return; const b = e.target.closest("[data-c]"); if (b) tapCard(+b.dataset.c); };
    rs.onclick = (e) => { if (performance.now() - clickBlock < 400) return; const r = e.target.closest("[data-s]"); if (r) tapSlot(+r.dataset.s); };
    // 끌어 놓기: 12px 넘게 움직이면 카드가 손가락을 따라오고, 칸 위에서 떼면 놓인다. 안 움직였으면 톡으로 친다
    const slotAt = (x, y) => { const e = document.elementFromPoint(x, y), r = e && e.closest ? e.closest("[data-s]") : null; return r && rs.contains(r) ? +r.dataset.s : -1; };
    const dragOff = () => { const d = drag; drag = null; if (!d || !d.g) return false; d.g.remove(); d.b.classList.remove("drg"); [...rs.children].forEach((r) => r.classList.remove("ov")); clickBlock = performance.now(); return true; };
    const dragEnd = (e, drop) => {
      if (!drag || e.pointerId !== drag.id) return; const k = drag.k;
      if (!dragOff() || phase !== "play") return;
      const s = drop ? slotAt(e.clientX, e.clientY) : -1;
      if (s >= 0) place(k, s); else { selC = -1; sync(); }
    };
    hn.addEventListener("pointerdown", (e) => {
      if (phase !== "play" || (e.pointerType === "mouse" && e.button !== 0)) return; const b = e.target.closest("[data-c]"); if (!b) return;
      const k = +b.dataset.c; if (M.slot.includes(k)) return;
      dragOff(); drag = { k, b, id: e.pointerId, x0: e.clientX, y0: e.clientY, g: null };
    });
    IN.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (phase !== "play" || (e.pointerType === "mouse" && e.buttons === 0)) { dragOff(); return; }
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.g) {
        if (dx * dx + dy * dy < 144) return;
        const r = drag.b.getBoundingClientRect(), st = F.stage.getBoundingClientRect(), g = document.createElement("div");
        g.className = "a6c9-gh"; g.textContent = M.cards[drag.k].t; g.style.width = r.width + "px"; g.style.minHeight = r.height + "px"; g.style.left = r.left - st.left + "px"; g.style.top = r.top - st.top + "px";
        F.stage.appendChild(g); drag.g = g; drag.b.classList.add("drg"); try { drag.b.setPointerCapture(e.pointerId); } catch (er) {}
        selC = -1; selS = -1; sync(); SFX.tok();
      }
      drag.g.style.transform = `translate(${dx}px,${dy}px) rotate(-2deg)`;
      const s = slotAt(e.clientX, e.clientY); [...rs.children].forEach((r, i) => r.classList.toggle("ov", i === s));
    });
    IN.addEventListener("pointerup", (e) => dragEnd(e, true));
    IN.addEventListener("pointercancel", (e) => dragEnd(e, false));
    const next = () => {
      mi++; if (mi >= N) return end();
      const S = ms[mi];
      M = { S, slot: [-1, -1, -1], cards: shuffle([...S.r.map((x, i) => ({ t: x[2], role: i })), ...S.sp.map((t) => ({ t, role: "sp" })), { t: S.off[0], role: "off" }]) };
      phase = "deal"; selC = -1; selS = -1; dragOff(); IN.classList.remove("rev"); IN.scrollTop = 0;
      hdB.textContent = S.tag; hdE.textContent = `멘티 ${mi + 1}/${N}`;
      rs.innerHTML = S.r.map((x, s) => `<div class="a6c9-r" data-s="${s}"><div class="a6c9-k"><small>${x[0]}</small><b>${x[1]}</b></div><div class="a6c9-sl"></div></div>`).join("");
      hn.className = "a6c9-hn"; hn.innerHTML = M.cards.map((c, k) => `<button class="a6c9-c" data-c="${k}" style="animation-delay:${k * 0.06}s">${c.t}</button>`).join("");
      go.textContent = "확정"; sync();
      F.sc.textContent = `${mi + 1}/${N}명`; F.bar.style.transform = "scaleX(1)"; SFX.whoosh();
      if (mi === 0) F.msg("카드를 톡, 칸을 톡");
      later(() => { phase = "play"; sec = PER * ezf; tm = timer(sec, F.bar, () => judge(true)); if (auto) autoRun(); }, 650);
    };
    // 확정(또는 시간 초과): 칸마다 맞음·틀림과 왜 맞는지 한 줄
    const judge = (timeUp) => {
      if (phase !== "play") return; phase = "rev"; revAt = performance.now();
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      dragOff();
      if (!host.isConnected) return; // 그만하기로 창이 닫힌 뒤
      const S = M.S, spd = timeUp ? 0 : clamp(left / sec, 0, 1);
      const sl = M.slot.map((k, s) => { const c = k >= 0 ? M.cards[k] : null, v = !c ? 0 : c.role === s ? 1 : c.role === "sp" ? 0 : c.role === "off" ? 0.15 : 0.3; return { s, c, v, q: S.r[s][0], cap: S.r[s][1], ans: S.r[s][2], why: S.r[s][3] }; });
      const v = sl.reduce((a, x) => a + x.v, 0) / 3, nOk = sl.filter((x) => x.v === 1).length;
      res.push({ v, val: v * (0.9 + 0.1 * spd), spd, sl });
      selC = -1; selS = -1; rs.classList.remove("pk"); IN.classList.add("rev");
      sl.forEach((x) => {
        const row = rs.children[x.s], el = row.lastElementChild, ok = x.v === 1;
        const note = !x.c ? "칸을 비웠어요" : x.c.role === "sp" ? "점수·자격엔 사건이 없어요" : x.c.role === "off" ? `'${S.off[1]}' 쪽 경험이에요` : "다른 칸에 맞는 경험이에요";
        row.className = "a6c9-r " + (ok ? "ok" : "ng");
        el.innerHTML = ok ? `<i>✓</i>${x.ans}<small>${x.why}</small>` : `<i>✕</i><s>${x.c ? x.c.t : "빈칸"}</s><small>${note}</small><p><i>→</i><u>${x.ans}</u><small>${x.why}</small></p>`;
      });
      hn.className = "a6c9-hn nt";
      hn.innerHTML = `<div>${timeUp ? "⏰ 시간 초과 · " : ""}🚫 스펙 함정 <b>${S.sp.join(" · ")}</b>: 점수·자격엔 사건이 없어요.</div><div>↔ 안 맞는 경험 <b>${S.off[0]}</b>: '${S.off[1]}' 쪽 경험이에요.</div>`;
      if (nOk === 3) { F.hit(rs, 3, "#ffd166"); SFX.stamp(); if (!RM()) F.burst(rs, "#ffd166", 14); }
      else if (nOk === 2) F.hit(rs, 2, "#5fe0a0");
      else F.miss(rs);
      go.textContent = mi + 1 >= N ? "결과 보기" : "다음 멘티"; go.disabled = false;
      const my = mi; later(() => { if (mi === my) advance(); }, auto ? 300 : 9000);
    };
    const advance = () => { if (phase !== "rev") return; phase = "wait"; go.disabled = true; next(); };
    go.onclick = () => { if (phase === "play") { if (!M.slot.includes(-1)) judge(false); } else if (phase === "rev" && performance.now() - revAt > 600) advance(); };
    // 시험용 자동 진행: good 은 맞는 카드를, 그 밖은 스펙·안 맞는 카드를 놓고 확정한다
    const autoRun = () => {
      const want = auto === "good" ? [0, 1, 2].map((s) => M.cards.findIndex((c) => c.role === s)) : M.cards.map((c, k) => (typeof c.role === "number" ? -1 : k)).filter((k) => k >= 0);
      let s = 0; const step = () => { if (phase !== "play") return; if (s < 3) { tapCard(want[s]); tapSlot(s); s++; return later(step, 150); } judge(false); };
      later(step, 250);
    };
    const end = () => {
      phase = "end"; go.disabled = true; F.bar.style.transform = "scaleX(0)";
      const all = res.flatMap((r) => r.sl), right = all.filter((x) => x.v === 1).length, spec = all.filter((x) => x.c && x.c.role === "sp").length, n = Math.max(1, res.length);
      const score = clamp(res.reduce((a, r) => a + r.val, 0) / n, 0, 1);
      const extra = all.filter((x) => x.v < 1).slice(0, 4).map((x) => `<div>${x.q} · ${x.cap}<br><s>${x.c ? x.c.t : "빈칸"}</s> <em>${x.ans}</em><small>${x.why}</small></div>`).join("");
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, `딱 맞는 배치 <b>${right}/${N * 3}</b>칸 · 스펙 함정 ${spec}번`, extra, [["맞는 칸", right / (N * 3)], ["스펙 함정 피하기", 1 - spec / (N * 2)], ["빠르고 정확하게", res.reduce((a, r) => a + r.spd * r.v, 0) / n]]); }, 400);
    };
    later(next, 350);
    void tone; void rint; void pick;
  },
};
