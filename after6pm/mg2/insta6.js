// 미니게임(insta6) "이건 공구 물량 각": 인별그램 공동구매를 여는 때에 나오는 어림 판(12-19 미니게임 페이즈).
// 공구 예고 글에 달린 반응 셋(값 묻는 쪽지 · "사고 싶어요" 댓글 · 저장)이 올라가다 멈춘다. 반응마다 주문으로 이어지는 비율이 다르다(쪽지 2건에 1개 · 댓글 5개에 1개 · 저장 20개에 1개).
// − ＋ 와 막대로 준비할 물량을 10개 단위로 정하고 '공구 열기'. 주문이 차오른다. 모자라면 품절 항의 댓글, 남으면 재고 상자.
// 상품을 바꿔 세 판. 둘째 판에는 소식 하나, 셋째 판에는 소식 둘이 붙는다(가격 얘기 댓글 = 댓글 주문 절반 · 지난 후기 = 저장 주문 두 배 · 배송비 = 저장 주문 없음 · 단골 쪽지 = 쪽지 주문 두 배).
// 점수: 판마다 주문과 준비 물량의 차이가 5% 안이면 만점, 그 밖은 벌어진 만큼 깎는다(모자란 쪽을 더 깎는다). 세 판 평균.
// opts.ctx: { item }  item = 첫 판 상품 이름(없으면 아무거나)
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

const N = 3, STEP = 10, MAXQ = 200, SEC = [9, 10, 11];
const ROWS = ["d", "c", "s"];
const RATE = { d: 2, c: 5, s: 20 };
const ROW = { d: ["✉️ 값 묻는 쪽지", "2건에 1개", "쪽지"], c: ["💬 \"사고 싶어요\"", "5개에 1개", "댓글"], s: ["🔖 저장", "20개에 1개", "저장"] };
// 뒤 판에 붙는 소식. on = 어느 반응에 걸리나 · m = 그 반응의 주문에 곱하는 값 · w = 풀이에 붙는 낱말
const MODS = {
  price: { on: "c", m: 0.5, ic: "💸", fx: "댓글 주문 절반", w: "절반", t: ["\"가격이 좀…\" 댓글이 많아요", "\"좀 비싸네요\" 댓글이 줄줄이", "댓글 절반이 가격 얘기예요"] },
  review: { on: "s", m: 2, ic: "⭐", fx: "저장 주문 두 배", w: "두 배", t: ["지난 공구 후기가 좋았어요", "지난번 후기 사진이 돌아요", "\"저번 거 잘 써요\" 후기가 떴어요"] },
  ship: { on: "s", m: 0, ic: "🚚", fx: "저장 주문 없음", w: "없음", t: ["이번엔 배송비가 따로 붙어요", "배송비 공지에 저장만 해요", "\"배송비 별도네…\" 저장만 해요"] },
  fan: { on: "d", m: 2, ic: "💌", fx: "쪽지 주문 두 배", w: "두 배", t: ["단골이 보낸 쪽지가 많아요", "\"이번에도 두 개요\" 쪽지가 많아요", "쪽지마다 \"가족 것까지요\""] },
};
const ITEMS = {
  "향초 세트": "🕯️", "무드 담요": "🧶", "디퓨저": "🌿", "단백질 바": "🍫", "요가 매트": "🧘", "폼롤러": "💪", "수제 밀키트": "🍲", "드립백 커피": "☕", "수제 그래놀라": "🥣",
  "무드등": "💡", "패브릭 포스터": "🖼️", "원목 트레이": "🪵", "노트북 거치대": "💻", "다이어리": "📔", "모니터 받침대": "🖥️", "압축 파우치": "🎒", "여행용 멀티탭": "🔌", "접이식 캐리어": "🧳",
  "수제 간식": "🦴", "고양이 스크래처": "🐱", "산책 리드줄": "🐕", "니트 가디건": "🧥", "가죽 카드지갑": "👛", "실크 스카프": "🧣",
};
const CAP = ["이거 공구 열면 살 사람?", "다음 주에 공구 열어요. 살 사람 손!", "수량은 반응 보고 정할게요!", "써 보고 반해서 공구 엽니다", "예고만 올렸는데 벌써 반응이…", "공구 열까 말까, 댓글로 알려 줘요"];
const SHORT = ["품절이요? 저는요? 😭", "알림 맞춰 놨는데 벌써 끝났어요?", "재입고 언제예요…", "결제창에서 튕겼어요 ㅠㅠ", "1분 늦었는데 품절이라니요", "저 쪽지도 보냈는데요!", "다음엔 넉넉히요 제발", "새로고침만 열 번 했어요"];
const OVER = ["남은 상자가 방 한쪽에 쌓였어요", "남은 상자는 내 돈으로 떠안아요", "택배 상자가 현관을 막았어요", "재고랑 다음 달까지 같이 살아요", "상자 위에 상자, 그 위에 또 상자"];
const DONE = ["마지막 한 개까지 주인을 찾았어요", "못 산 사람도 남은 상자도 없어요", "상자가 딱 맞게 다 나갔어요", "송장 뽑는 손이 가벼워요"];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const num = (v) => Math.round(v).toLocaleString("ko-KR");

// 한 판 점수: 차이가 주문의 5% 안이면 1. 그 밖은 벌어진 만큼 깎는다(모자라면 더 많이)
function scoreOf(q, act) {
  const rel = Math.abs(q - act) / Math.max(1, act);
  return rel <= 0.05 ? 1 : clamp(1 - (rel - 0.05) * (q < act ? 3.6 : 2.8), 0, 1);
}
// 한 판 숫자: 반응 수(끝자리가 살짝 어긋난 어림용 숫자) · 반응별 주문 · 실제 주문 act · 10개 단위 정답 T
function mkRound(mods) {
  const mul = { d: 1, c: 1, s: 1 }; mods.forEach((k) => (mul[MODS[k].on] = MODS[k].m));
  let base = { d: 60, c: mul.c < 1 ? 200 : 150, s: 400 };
  for (let k = 0; k < 80; k++) {
    const dT = STEP * (1 + rint(mul.d > 1 ? 3 : 4)), cT = mul.c < 1 ? 20 * (1 + rint(3)) : STEP * (1 + rint(5)), sT = STEP * (1 + rint(4));
    const T = dT * mul.d + cT * mul.c + sT * mul.s; if (T < 40 || T > 160) continue;
    base = { d: dT * RATE.d, c: cT * RATE.c, s: sT * RATE.s };
    const cnt = { d: base.d + rint(5) - 2, c: base.c + rint(9) - 4, s: base.s + rint(31) - 15 }, R = fill(cnt, mul, mods);
    if (Math.abs(R.act - T) / R.act <= 0.045) return { ...R, T };
  }
  const R = fill(base, mul, mods); return { ...R, T: R.act };
}
function fill(cnt, mul, mods) {
  const ord = {}; let act = 0;
  ROWS.forEach((r) => { ord[r] = Math.round((cnt[r] / RATE[r]) * mul[r]); act += ord[r]; });
  return { cnt, ord, act, mul, mods };
}

const CSS = `
.a6ig6{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#4a3350,#17131f 78%);overflow:auto;user-select:none;-webkit-user-select:none}
.a6ig6-post{flex:0 0 auto;display:flex;align-items:center;gap:9px;background:linear-gradient(#fffefb,#f6eef3);color:#1d1d22;border-radius:12px;padding:6px 9px;box-shadow:0 4px 14px #0009}
.a6ig6-post .th{flex:0 0 auto;width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:26px;line-height:1;background:linear-gradient(135deg,#ffd9ec,#ffe9c7)}
.a6ig6-post .w{flex:1;min-width:0;line-height:1.3}
.a6ig6-post small{display:block;font-size:11px;font-weight:800;color:#b0508a}
.a6ig6-post b{display:block;font-size:15px;word-break:keep-all}
.a6ig6-post span{display:block;font-size:12px;color:#6a6f88;word-break:keep-all}
.a6ig6.m2 .a6ig6-post span{display:none}
.a6ig6-rx{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.a6ig6-rx div{min-width:0;background:#0d1020cc;border:1px solid #4a3a55;border-radius:11px;padding:5px 3px;text-align:center;color:#f0e9f6;line-height:1.25}
.a6ig6-rx small{display:block;font-size:11px;font-weight:800;color:#d9c6e6;white-space:nowrap}
.a6ig6-rx b{display:block;font-size:23px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.a6ig6-rx b.run{color:#ffb3d9}
.a6ig6-rx em{display:block;font-style:normal;font-size:11px;font-weight:800;color:#ffe066;white-space:nowrap}
.a6ig6-rx div.dn{border-color:#8ff0bf}
.a6ig6-rx div.dn em{color:#8ff0bf}
.a6ig6-rx div.dn.md{border-color:#ff8fc8}
.a6ig6-rx div.dn.md em{color:#ffb3d9}
.a6ig6-md{flex:0 0 auto;display:flex;flex-direction:column;gap:4px}
.a6ig6-md:empty{display:none}
.a6ig6-md div{display:flex;align-items:center;gap:6px;background:#2a1d33;border:1px dashed #ff8fc8;border-radius:10px;padding:4px 8px;font-size:12px;color:#f6eaf3;line-height:1.3;animation:a6ig6md .3s ease-out}
.a6ig6-md span{flex:1;min-width:0;word-break:keep-all}
.a6ig6-md b{flex:0 0 auto;font-size:11px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:7px;padding:2px 7px;white-space:nowrap}
@keyframes a6ig6md{from{transform:translateY(6px);opacity:.4}}
@keyframes a6ig6in{from{transform:translateY(8px);opacity:0}}
.a6ig6-res{flex:1 1 auto;min-height:88px;display:flex;flex-direction:column;gap:4px;overflow:hidden;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:6px 9px;color:#c9cde6;font-size:12.5px;line-height:1.4}
.a6ig6-res.ok{border-color:#3cbf7a}.a6ig6-res.so{border-color:#e0a030}.a6ig6-res.ng{border-color:#ff5a6a}
.a6ig6-tip{word-break:keep-all}
.a6ig6-tip b{color:#fff;font-size:13.5px}
.a6ig6-tip u{text-decoration:none;color:#ffe7a0;font-weight:800}
.a6ig6-bar{flex:0 0 auto;position:relative;height:14px;margin:4px 0;border-radius:7px;background:#1d2238}
.a6ig6-bar i{position:absolute;top:0;bottom:0;left:0;width:0;border-radius:7px;background:linear-gradient(90deg,#3cbf7a,#8ff0bf)}
.a6ig6-bar i.o{border-radius:0 7px 7px 0;background:linear-gradient(90deg,#ff5a6a,#ff9aa5)}
.a6ig6-bar u{position:absolute;top:-4px;bottom:-4px;left:0;width:3px;margin-left:-1px;border-radius:2px;background:#ffe066;box-shadow:0 0 0 1px #0008;transition:left .12s}
.a6ig6-fb{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start;align-items:center;min-height:22px;overflow:hidden}
.a6ig6-fb span{box-sizing:border-box;height:22px;font-size:12px;font-weight:700;line-height:16px;white-space:nowrap;border-radius:10px 10px 10px 2px;padding:3px 8px;background:#3a1f2a;color:#ffd0d6;word-break:keep-all;animation:a6ig6in .25s ease-out both}
.a6ig6-fb span.ok{background:#17382a;color:#b9f5d6}
.a6ig6-fb span.bx{background:#33290f;color:#ffe7a0}
.a6ig6-fb i{font-style:normal;height:22px;font-size:17px;line-height:22px;animation:a6ig6dr .25s ease-out both}
@keyframes a6ig6dr{from{transform:translateY(-12px);opacity:0}}
.a6ig6-st{flex:0 0 auto;display:flex;flex-direction:column;gap:3px}
.a6ig6-num{display:flex;align-items:baseline;gap:8px;justify-content:center;color:#fff}
.a6ig6-num small{font-size:11.5px;color:#d9c6e6;font-weight:800}
.a6ig6-num b{font-size:26px;font-weight:900;color:#ffe066;text-shadow:0 2px 0 #0009;font-variant-numeric:tabular-nums}
.a6ig6-sl{display:flex;align-items:center;gap:6px}
.a6ig6-sl button{flex:0 0 auto;width:48px;height:44px;border-radius:12px;background:#2a1d33!important;border:1px solid #6a4a7a!important;color:#fff!important;font-size:22px;font-weight:900}
.a6ig6-sl button:active{transform:translateY(2px)}
.a6ig6-sl input{flex:1;min-width:0;height:44px;accent-color:#ff8fc8;touch-action:pan-y}
.a6ig6-sl input:disabled,.a6ig6-sl button:disabled{opacity:.5}
@media (prefers-reduced-motion:reduce){.a6ig6-md div,.a6ig6-fb span,.a6ig6-fb i{animation:none}.a6ig6-bar u{transition:none}}
@media (max-height:680px){.a6ig6{gap:5px;padding:6px}.a6ig6-post .th{width:38px;height:38px;font-size:22px}.a6ig6-rx b{font-size:20px}.a6ig6-num b{font-size:22px}.a6ig6-res{min-height:80px}}
`;

export const GAME = {
  key: "insta6", base: "insta", n: "이건 공구 물량 각", desc: "예고 글에 달린 반응을 보고 공구 물량을 어림해 정해요", jc: "#ff8fc8",
  how: ["공구 예고 글의 <b>반응</b>이 올라가다 멈춰요. <b>쪽지 2건에 1개 · 댓글 5개에 1개 · 저장 20개에 1개</b>꼴로 주문이 들어와요.",
    "<b>− ＋</b>로 준비할 물량을 <b>10개 단위</b>로 정하고 <b>공구 열기</b>! 모자라면 품절 항의가, 남으면 재고 상자가 쌓여요.",
    "상품을 바꿔 <b>세 번</b> 해요. 뒤 판에는 <b>가격 얘기 댓글</b>이나 <b>지난 공구 후기</b> 같은 소식이 붙어요. 적힌 만큼 주문이 줄거나 늘어요."],
  steps: () => [["👀", "반응 읽기"], ["🎚️", "물량 정하기"], ["📦", "공구 열기!"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.insta6;
    const X = (opts && opts.ctx) || {}, ezf = 1 + (ez - 1) * 0.5;
    const first = typeof X.item === "string" && X.item.trim() ? X.item.trim().slice(0, 18) : "";
    const names = shuffle(Object.keys(ITEMS).filter((n) => n !== first)), items = (first ? [first, ...names] : names).slice(0, N);
    const mk = shuffle(Object.keys(MODS)), m3 = mk.slice(1), m3b = m3.find((k) => MODS[k].on !== MODS[m3[0]].on);
    const modsOf = [[], [mk[0]], [m3[0], m3b]], caps = shuffle(CAP);
    const F = frame(host, "insta6", "이건 공구 물량 각", "", "", `<button class="mg-btn gold" data-go disabled>공구 열기</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6ig6"><div class="a6ig6-post"><div class="th"></div><div class="w"><small></small><b></b><span></span></div></div>
      <div class="a6ig6-rx">${ROWS.map((r) => `<div data-r="${r}"><small>${ROW[r][0]}</small><b>0</b><em>${ROW[r][1]}</em></div>`).join("")}</div>
      <div class="a6ig6-md"></div>
      <div class="a6ig6-res"><div class="a6ig6-tip"></div><div class="a6ig6-bar"><i class="f"></i><i class="o"></i><u></u></div><div class="a6ig6-fb"></div></div>
      <div class="a6ig6-st"><div class="a6ig6-num"><small>준비할 물량</small><b></b></div>
      <div class="a6ig6-sl"><button data-d="-${STEP}" aria-label="${STEP}개 줄이기">−</button><input type="range" min="0" max="${MAXQ}" step="${STEP}" value="0" aria-label="준비할 물량"><button data-d="${STEP}" aria-label="${STEP}개 늘리기">＋</button></div></div></div>`);
    const IN = F.stage.querySelector(".a6ig6"), th = IN.querySelector(".a6ig6-post .th"), pw = IN.querySelector(".a6ig6-post .w"), md = IN.querySelector(".a6ig6-md");
    const cell = {}; ROWS.forEach((r) => { const e = IN.querySelector(`[data-r="${r}"]`); cell[r] = { e, b: e.querySelector("b"), em: e.querySelector("em") }; });
    const resBox = IN.querySelector(".a6ig6-res"), tip = IN.querySelector(".a6ig6-tip"), barF = IN.querySelector(".a6ig6-bar .f"), barO = IN.querySelector(".a6ig6-bar .o"), barU = IN.querySelector(".a6ig6-bar u"), fb = IN.querySelector(".a6ig6-fb");
    const numB = IN.querySelector(".a6ig6-num b"), sl = IN.querySelector("input"), steps = [...IN.querySelectorAll("[data-d]")], go = F.foot.querySelector("[data-go]");
    let ri = -1, R = null, phase = "wait", over = false, tm = null, sec = 1; const res = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const every = (fn, ms) => { const iv = setInterval(() => { if (over || !host.isConnected || fn() === false) clearInterval(iv); }, ms); };
    const lock = (v) => { sl.disabled = v; steps.forEach((b) => (b.disabled = v)); };
    const pc = (v) => `${(clamp(v / MAXQ, 0, 1) * 100).toFixed(1)}%`;
    const show = () => { const q = +sl.value; numB.textContent = `${q}개`; barU.style.left = pc(q); };
    const paint = (cur, q) => { barF.style.width = pc(Math.min(cur, q)); barO.style.left = pc(q); barO.style.width = pc(Math.max(0, cur - q)); };
    const live = () => phase === "count" || phase === "play";
    sl.addEventListener("input", () => { if (live()) { show(); SFX.tick(); } });
    steps.forEach((b) => (b.onclick = () => { if (!live()) return; sl.value = clamp(+sl.value + +b.dataset.d, 0, MAXQ); show(); SFX.tok(); }));
    const next = () => {
      ri++; if (ri >= N) return end();
      R = mkRound(modsOf[ri]); R.item = items[ri]; phase = "count"; lock(false); go.disabled = true; IN.classList.toggle("m2", R.mods.length > 1);
      th.textContent = ITEMS[R.item] || "🛍️";
      pw.innerHTML = `<small>공구 예고 ${ri + 1}/${N}</small><b>${esc(R.item)}</b><span>"${caps[ri % caps.length]}"</span>`;
      ROWS.forEach((r) => { cell[r].e.className = ""; cell[r].b.textContent = "0"; cell[r].b.classList.add("run"); cell[r].em.textContent = ROW[r][1]; });
      md.innerHTML = R.mods.map((k) => `<div>${MODS[k].ic}<span>${pick(MODS[k].t)}</span><b>${MODS[k].fx}</b></div>`).join("");
      resBox.className = "a6ig6-res"; tip.innerHTML = "반응이 올라가는 중이에요…"; fb.innerHTML = ""; fb.style.maxHeight = ""; sl.value = 0; show(); paint(0, 0);
      F.sc.textContent = `${ri + 1}/${N}판`; F.bar.style.transform = "scaleX(1)"; SFX.whoosh();
      // 반응 숫자가 올라가다 멈춘다(쪽지 → 댓글 → 저장 순으로)
      const t0 = performance.now(), D = RM() ? 350 : 1300, dur = { d: D * 0.6, c: D * 0.8, s: D }; let k = 0;
      every(() => {
        const t = performance.now() - t0; let done = true;
        ROWS.forEach((r) => { const p = clamp(t / dur[r], 0, 1), e = 1 - (1 - p) * (1 - p); cell[r].b.textContent = num(R.cnt[r] * e); cell[r].b.classList.toggle("run", p < 1); if (p < 1) done = false; });
        if (!done) { if (k++ % 3 === 0) SFX.tick(); return true; }
        play(); return false;
      }, 50);
    };
    const play = () => {
      phase = "play"; go.disabled = false; SFX.snap();
      tip.innerHTML = R.mods.length ? "소식까지 셈해서 물량을 정하고 <b>공구 열기</b>!" : "물량을 정하고 <b>공구 열기</b>를 눌러요";
      sec = SEC[ri] * ezf; tm = timer(sec, F.bar, () => submit(true));
      if (auto) later(() => { sl.value = clamp(auto === "good" ? R.T : auto === "short" ? R.T - 20 : auto === "over" ? R.T + 30 : ri % 2 ? MAXQ : 0, 0, MAXQ); show(); submit(false); }, 800);
    };
    const submit = (timeUp) => {
      if (phase !== "play") return; phase = "lock"; lock(true); go.disabled = true;
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      if (!host.isConnected) return; /* 그만하기로 창이 닫힌 뒤 */
      const q = +sl.value, act = R.act, d = q - act, rel = Math.abs(d) / act, v = scoreOf(q, act), spd = clamp(left / sec, 0, 1);
      const plain = ROWS.reduce((a, r) => a + R.cnt[r] / RATE[r], 0); /* 소식을 빼고 셈한 주문 */
      res.push({ v, val: v * (0.94 + 0.06 * spd), d, rel, spd, q, act, item: R.item, ord: R.ord, mods: R.mods, skip: R.mods.length > 0 && Math.abs(q - plain) < Math.abs(q - act) });
      // 주문이 차오른다
      const t0 = performance.now(), D = RM() ? 300 : 850; let last = -1; SFX.whoosh();
      every(() => {
        const p = clamp((performance.now() - t0) / D, 0, 1), cur = Math.round(act * p);
        paint(cur, q); tip.innerHTML = `<b>공구 열림!</b> 주문 <u>${cur}개</u> · 준비 ${q}개`;
        const s = Math.floor(p * 8); if (s !== last) { last = s; tone(520 + s * 60, 0.04, "triangle", cur > q ? 0.03 : 0.06); }
        if (p < 1) return true;
        verdict(q, act, d, rel, v, timeUp); return false;
      }, 40);
    };
    const verdict = (q, act, d, rel, v, timeUp) => {
      ROWS.forEach((r) => { const m = R.mods.find((k) => MODS[k].on === r); cell[r].e.className = m ? "dn md" : "dn"; cell[r].em.textContent = `${m ? MODS[m].w + " " : ""}→ ${R.ord[r]}개`; });
      const tu = timeUp ? "(시간 초과) " : "", so = v >= 0.6 ? "so" : "ng";
      const say = (cls, h) => { resBox.className = "a6ig6-res " + cls; tip.innerHTML = `${h} 주문 <u>${act}개</u> · 준비 ${q}개`; fb.innerHTML = ""; fb.style.maxHeight = ""; };
      const rows = () => { const n = clamp(Math.floor((resBox.getBoundingClientRect().bottom - fb.getBoundingClientRect().top - 3) / 26), 1, 3); fb.style.maxHeight = `${n * 26 - 4}px`; return n; }; /* 남는 높이에 들어가는 줄 수 */
      if (rel <= 0.05) {
        say("ok", `<b>${tu}완판! 딱 맞았어요</b><br>`); rows();
        fb.innerHTML = `<span class="ok">🎉 ${d > 0 ? `남은 ${d}개는 내가 써요` : d < 0 ? `${-d}명만 다음 공구로 모셔요` : pick(DONE)}</span>`;
        F.hit(numB, 2, "#ffd166"); SFX.stamp(); if (!RM()) F.burst(numB, "#ffd166", 14);
      } else if (d < 0) {
        say(so, `<b>${tu}품절!</b> <u>${-d}개</u>가 모자라요<br>`); const n = rows();
        fb.innerHTML = shuffle(SHORT).slice(0, clamp(Math.ceil(rel * 6), 1, Math.min(3, n + 1))).map((t, i) => `<span style="animation-delay:${i * 0.18}s">${t}</span>`).join("");
        if (v >= 0.6) { tone(400, 0.12, "triangle", 0.1, -120); vib(15); } else F.miss(resBox);
      } else {
        say(so, `<b>${tu}재고!</b> <u>${d}개</u>가 남아요<br>`); const n = rows(), nb = clamp(Math.ceil(d / STEP), 1, 10);
        fb.innerHTML = Array.from({ length: nb }, (_, i) => `<i style="animation-delay:${i * 0.07}s">📦</i>`).join("") + (n > 1 ? `<span class="bx" style="animation-delay:${nb * 0.07}s">${pick(OVER)}</span>` : "");
        if (v >= 0.6) { tone(400, 0.12, "triangle", 0.1, -120); vib(15); } else F.miss(resBox);
      }
      later(next, 2300);
    };
    go.onclick = () => submit(false);
    const end = () => {
      phase = "end"; lock(true); go.disabled = true; F.bar.style.transform = "scaleX(0)";
      const avg = (f) => res.reduce((a, r) => a + f(r), 0) / Math.max(1, res.length);
      const score = clamp(avg((r) => r.val), 0, 1), exact = res.filter((r) => r.rel <= 0.05).length, sh = res.filter((r) => r.rel > 0.05 && r.d < 0).length, ov = res.filter((r) => r.rel > 0.05 && r.d > 0).length;
      const extra = res.filter((r) => r.rel > 0.05).map((r) => `<div>${esc(r.item)}<br><s>준비 ${r.q}개</s> <em>주문 ${r.act}개</em><small>쪽지 ${r.ord.d} + 댓글 ${r.ord.c} + 저장 ${r.ord.s}${r.mods.length ? " · " + r.mods.map((k) => MODS[k].fx).join(" · ") : ""}<br>${r.skip ? "소식을 빼고 셈했어요. 적힌 만큼 줄이거나 늘려요" : r.d < 0 ? "쪽지는 2건에 1개꼴이에요. 쪽지가 많으면 넉넉히 잡아요" : "저장은 20개에 1개뿐이에요. 숫자가 커도 주문은 적어요"}</small></div>`).join("");
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, `물량 적중 <b>${exact}/${N}</b>번${sh ? ` · 품절 ${sh}번` : ""}${ov ? ` · 재고 ${ov}번` : ""}`, extra, [["딱 맞춘 물량", exact / N], ["어림 정확도", avg((r) => r.v)], ["결정 속도", avg((r) => r.spd)]]); }, 500);
    };
    show(); tip.innerHTML = "예고 글을 올렸어요. 반응을 지켜봐요";
    later(next, 350);
  },
};
