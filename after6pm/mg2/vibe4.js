// 미니게임(vibe4) "이게 얼마예요?": 바이브코딩 2~4단계의 '큰 일'에 섞이는 판(12-19 미니게임 페이즈 13번. 규칙 engine/mg_phase.js).
// 의뢰인의 요구 여섯 줄이 나온다. 줄마다 품 칩(작음 1 · 중간 2 · 큼 3)을 고르고, 예산을 넘으니 '있으면 좋은 것' 한 줄을 ✂ 로 뺀 뒤 견적을 낸다.
// 품을 가르는 잣대: 겉만 바꾸면 작음 · 화면 하나를 새로 만들면 중간 · 돈·실시간·바깥 서비스가 끼면 큼. 말이 짧아도 큰 줄, 말이 길어도 작은 줄이 섞인다.
// 조작: 누르기만(칩 누르기 · 줄 글 누르기 = 빼기 · 견적 내기). 한 판 40초.
// opts.ctx: { job: "vibe" } 정도(안 써도 된다). 자동 조작 window.__mgdbg.vibe4 = "good" | "mid" | "bad"
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

const NM = ["안 고름", "작음", "중간", "큼"], MAXS = 18, SEC = 40;
// 꼭 있어야 하는 줄: [글, 까닭, 묶음]. 같은 묶음은 한 판에 한 줄만 나온다.
const BIG = [
  ["결제 붙이기", "돈이 오가면 카드·환불·영수증이 다 따라와요", "pay"],
  ["금방이죠? 정기 결제", "매달 돈이 저절로 나가게 하려면 품이 커요", "pay"],
  ["환불 처리", "돈을 되돌리는 길도 결제만큼 품이 들어요", "pay"],
  ["실시간 채팅", "글이 바로바로 떠야 해서 품이 커요", "chat"],
  ["지도 길 찾기", "바깥 지도 서비스를 이어 붙여야 해요", "map"],
  ["배달 위치 실시간 보기", "위치가 실시간으로 움직여야 해요", "map"],
  ["문자 본인 확인", "바깥 문자 서비스를 이어 붙여야 해요", "sms"],
  ["간단하죠? 다른 계정으로 간편 로그인", "바깥 계정 서비스를 이어 붙여야 해요", "login"],
];
const MID = [
  ["로그인 화면", "가입하고 들어오는 화면 하나예요", "login"],
  ["게시판", "글을 쓰고 보는 화면 하나예요", "board"],
  ["공지 올리는 화면", "글을 올리고 보여 주는 화면 하나예요", "board"],
  ["관리자 화면", "주문 목록을 보는 화면 하나예요", "admin"],
  ["후기 남기기", "별점과 한 줄을 저장하는 화면 하나예요", "review"],
  ["검색 창", "이름으로 찾아 보여 주는 화면 하나예요", "search"],
  ["찜 목록", "찜한 것을 모아 보는 화면 하나예요", "like"],
  ["문의 남기는 화면", "글을 받아 저장하는 화면 하나예요", "ask"],
  ["예약 신청 화면", "날짜를 골라 저장하는 화면 하나예요", "rsv"],
  ["알림 목록 화면", "새 소식을 모아 보는 화면 하나예요", "noti"],
];
const SML = [
  ["글씨 색 바꾸기", "색만 바꾸면 돼요", "color"],
  ["로고 갈아 끼우기", "그림 하나만 바꾸면 돼요", "logo"],
  ["버튼 둥글게", "모양만 바꾸면 돼요", "btn"],
];
// 말은 길어도 품은 작은 줄
const SML_LONG = [
  ["첫 화면 큰 글씨를 남색으로, 조금 더 굵게", "길게 말해도 색과 굵기만 바꾸면 돼요", "color"],
  ["버튼 이름을 '신청'에서 '신청하기'로 전부", "길게 말해도 글자만 바꾸면 돼요", "btn"],
  ["맨 아래에 가게 주소, 전화, 여는 시간 적기", "글자 몇 줄만 넣으면 돼요", "foot"],
  ["메뉴 순서를 소개, 가격, 후기, 문의로", "길게 말해도 순서만 바꾸면 돼요", "menu"],
  ["글씨를 어르신도 보기 편하게 한 단계 크게", "길게 말해도 크기만 바꾸면 돼요", "size"],
  ["가게 사진 세 장을 새로 찍은 걸로 바꾸기", "그림만 갈아 끼우면 돼요", "photo"],
];
// 있으면 좋은 것(빼도 되는 줄): [글, 품, 까닭, 묶음, 미루는 말]
const OPT = [
  ["되면 좋고요, 출석 도장 화면", 2, "도장을 저장하는 화면 하나예요", "stamp", "되면 좋고요"],
  ["시간 남으면, 어두운 화면 색도요", 1, "색만 바꾸면 돼요", "color", "시간 남으면"],
  ["나중에 해도 돼요. 손님끼리 실시간 채팅", 3, "글이 바로바로 떠야 해서 품이 커요", "chat", "나중에 해도 돼요"],
  ["없어도 되긴 한데, 생일 쿠폰 화면", 2, "쿠폰을 보여 주는 화면 하나예요", "coupon", "없어도 되긴 한데"],
  ["급하진 않아요. 지도 길 찾기", 3, "바깥 지도 서비스를 이어 붙여야 해요", "map", "급하진 않아요"],
  ["여유 되면, 눈 내리는 배경 그림", 1, "그림만 얹으면 돼요", "bg", "여유 되면"],
  ["욕심이지만, 포인트로 결제", 3, "돈처럼 쓰이면 결제만큼 품이 들어요", "pay", "욕심이지만"],
  ["다음에 해도 되는데, 인기 메뉴 순위 화면", 2, "순위를 보여 주는 화면 하나예요", "rank", "다음에 해도 되는데"],
];
// 의뢰인(바이브코딩 1탄의 가게 사장님들. 있던 그림)
const CLI = [["동네 빵집 사장님", "c095", "예약 앱"], ["골목 꽃집 사장님", "c029", "주문 앱"], ["헬스장 관장님", "c060", "회원 앱"], ["분식집 사장님", "c018", "주문 앱"], ["약국 약사님", "c043", "안내 앱"], ["단골 카페 사장님", "c014", "주문 앱"]];
const OPEN = [(b) => `예산은 품 ${b}까지예요. 다 되죠?`, (b) => `품 ${b}까지만 돼요. 이게 얼마예요?`, (b) => `금방이죠? 예산은 품 ${b}까지예요.`, (b) => `품 ${b} 안에서 부탁드려요. 다 되죠?`];
const SAY = {
  top: ["오, 견적이 딱 떨어지네요!", "줄마다 나눠 주니 믿음이 가요.", "좋아요, 이 견적으로 가요!"],
  mid: ["음, 몇 줄은 다시 봐야겠어요.", "생각보다 차이가 나네요.", "여긴 왜 이 값이에요?"],
  low: ["이게 이 값이라고요…?", "견적이 영 안 맞는데요.", "다른 데도 알아볼게요…"],
  must: ["그 줄은 꼭 있어야 하는데요…", "어, 그걸 빼면 가게를 못 열어요.", "그건 빼면 안 돼요…"],
  none: ["이대로면 예산을 넘는데요…", "다 넣으면 돈이 모자라요…"],
};
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };

const CSS = `
.a6v4{position:absolute;inset:0;display:flex;flex-direction:column;gap:4px;padding:7px 8px;background:radial-gradient(ellipse at 50% 0%,#232a4a,#101325 70%);overflow:auto}
.a6v4-cl{flex:0 0 auto;display:flex;align-items:center;gap:9px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:3px 9px;color:#e6e8f5}
.a6v4-cl .p{flex:0 0 auto;width:32px;height:42px;border-radius:8px;background:#3a3048 0 0/300% 346.15% no-repeat}
.a6v4-cl .w{flex:1;min-width:0;line-height:1.35}
.a6v4-cl small{display:block;font-size:11px;font-weight:800;color:#9aa0c0}
.a6v4-cl b{display:block;font-size:13px;word-break:keep-all}
.a6v4-cl.ok{border-color:#3cbf7a}.a6v4-cl.ng{border-color:#ff5a6a}.a6v4-cl.so{border-color:#e0a030}
.a6v4-mt{flex:0 0 auto;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:12px;padding:3px 10px 7px;box-shadow:0 4px 14px #0009}
.a6v4-mt .t{display:flex;align-items:baseline;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:800;color:#5a5f78;white-space:nowrap}
.a6v4-mt .t b{font-size:17px;font-weight:900;color:#2b3fae;margin-left:3px}
.a6v4-mt .t b.ov{color:#c0281f}
.a6v4-mt .t em{flex:1;min-width:0;text-align:center;font-style:normal;font-size:11.5px;color:#1f8a52;overflow:hidden;text-overflow:ellipsis}
.a6v4-mt .t em.ov{color:#c0281f}
.a6v4-ln{position:relative;height:9px;margin-top:4px;border-radius:99px;background:#d9d5c8}
.a6v4-ln i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:99px;background:#5b78e6;transition:width .2s,background .2s}
.a6v4-ln i.ov{background:#e0483f}
.a6v4-ln u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1.5px;border-radius:2px;background:#1d1d22}
.a6v4-lg{flex:0 0 auto;text-align:center;font-size:10.5px;line-height:1.3;color:#aab0d0;word-break:keep-all}
.a6v4-lg b{color:#dfe4ff}
.a6v4-rs{flex:1 0 auto;display:flex;flex-direction:column;gap:4px}
.a6v4-r{position:relative;flex:1 0 auto;min-height:41px;max-height:60px;display:flex;align-items:stretch;gap:5px;background:#1a1f38;border:1px solid #333a60;border-radius:10px;padding:3px;animation:a6v4in .25s ease-out both}
@keyframes a6v4in{from{opacity:0}}
.a6v4-tx{flex:1;min-width:0;display:flex;align-items:center;gap:6px;text-align:left;padding:0 2px 0 0;color:#eef0fb!important}
.a6v4-tx i{flex:0 0 auto;width:26px;align-self:stretch;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;border-radius:7px;background:#262c4e;border:1px dashed #56609a;color:#aab3e0}
.a6v4-tx span{flex:1;min-width:0;font-size:12.5px;font-weight:700;line-height:1.3;word-break:keep-all;overflow-wrap:anywhere}
.a6v4-r.cut{background:#231a24;border-color:#7a3a48}
.a6v4-r.cut .a6v4-tx span{text-decoration:line-through;opacity:.6}
.a6v4-r.cut .a6v4-tx i{background:#e0483f;border:1px solid #e0483f;color:#fff}
.a6v4-ch{flex:0 0 auto;display:flex;gap:3px}
.a6v4-ch button{position:relative;width:38px;min-height:33px;border-radius:8px;background:#262c4e!important;border:1px solid #4a5280!important;color:#c9cde6!important;font-size:11.5px;font-weight:800;line-height:1.15;padding:0}
.a6v4-ch button small{display:block;font-size:10px;font-weight:700;opacity:.7}
.a6v4-ch button:active{transform:translateY(1px)}
.a6v4-ch button.on{background:#7c9cff!important;border-color:#b9c8ff!important;color:#0d1330!important}
.a6v4-ch button.ok{background:#3cbf7a!important;border-color:#8ff0bf!important;color:#06281a!important}
.a6v4-ch button.hf{background:#e0a030!important;border-color:#ffd98a!important;color:#2a1a00!important}
.a6v4-ch button.ng{background:#e0483f!important;border-color:#ff9c96!important;color:#fff!important}
.a6v4-ch button.tr{box-shadow:0 0 0 2px #ffd166;border-color:#ffd166!important;color:#ffe7a0!important}
.a6v4-ch button.tr::after{content:"✓";position:absolute;right:-3px;top:-6px;width:14px;height:14px;border-radius:50%;background:#ffd166;color:#2a1a00;font-size:10px;line-height:14px;text-align:center}
.a6v4-r.r-ok{border-color:#3cbf7a}.a6v4-r.r-hf{border-color:#e0a030}.a6v4-r.r-ng{border-color:#ff5a6a}
.a6v4.need .a6v4-tx i{border-color:#ffd166;color:#ffd166;animation:a6v4pl .6s ease-in-out infinite alternate}
@keyframes a6v4pl{to{background:#4a3f1e}}
.a6v4.rv button:disabled{opacity:1!important}
.a6v4.rv .a6v4-ch button:not(.ok):not(.hf):not(.ng):not(.tr){opacity:.3!important}
.a6v4.rv .a6v4-tx i{opacity:.45}
.a6v4-tg{font-style:normal;position:absolute;left:34px;top:-9px;z-index:2;font-size:9.5px;font-weight:900;line-height:1;border-radius:6px;padding:2px 6px;color:#fff;background:#1f9a5c;box-shadow:0 2px 4px #0006}
.a6v4-tg.ng{background:#e0312f}
@media (max-height:640px){.a6v4-r{min-height:38px}.a6v4-ch button{min-height:32px}.a6v4-cl .p{width:30px;height:39px}.a6v4-tx span{font-size:12px}}
`;

// 한 판 짜기: 꼭 있어야 하는 다섯 줄 + 있으면 좋은 한 줄. 예산은 '있으면 좋은 줄'을 빼야만 들어온다.
function deal() {
  const o = pick(OPT), used = new Set([o[3]]), rows = [];
  const take = (pool, n, w, tag) => { for (const it of shuffle(pool)) { if (n <= 0) break; if (used.has(it[2])) continue; used.add(it[2]); rows.push({ t: it[0], w, y: it[1], opt: false, tag }); n--; } };
  const [nb, nm, ns] = pick([[2, 2, 1], [1, 2, 2], [2, 1, 2]]);
  take(BIG, nb, 3, "big"); take(SML_LONG, 1, 1, "long"); take([...SML, ...SML_LONG], ns - 1, 1, ""); take(MID, nm, 2, "");
  const must = rows.reduce((a, r) => a + r.w, 0), slack = o[1] >= 2 && rint(3) === 0 ? 1 : 0;
  rows.push({ t: o[0], w: o[1], y: o[2], opt: true, mk: o[4] });
  return { rows: shuffle(rows), budget: must + slack };
}
// 점수: 품 어림(맞으면 1, 한 칸 차이는 반) + 뺄 줄 + 빠르기 조금. 다섯 줄 이상 맞고 뺄 줄도 맞아야 0.85 를 넘는다.
function grade(rows, my, cut, spd) {
  const n = rows.length; let pts = 0, exact = 0;
  rows.forEach((r, i) => { const d = my[i] ? Math.abs(my[i] - r.w) : 9; if (d === 0) { pts += 1; exact++; } else if (d === 1) pts += 0.5; });
  const acc = pts / n, cutOk = cut >= 0 && rows[cut].opt ? 1 : 0, q = clamp((acc - 0.45) / 0.55, 0, 1);
  let score = 0.64 * q + 0.28 * cutOk * (0.5 + 0.5 * q) + 0.08 * spd * q;
  if (exact >= n - 1 && cutOk) score = Math.max(score, 0.86 + 0.04 * spd); else score = Math.min(score, 0.84);
  return { score: clamp(score, 0, 1), acc, exact, cutOk };
}

export const GAME = {
  key: "vibe4", base: "vibe", jc: "#7c9cff", n: "이게 얼마예요?", desc: "요구 여섯 줄의 품을 어림하고, 한 줄을 빼서 예산 안에 맞춰요",
  how: ["의뢰인의 요구 <b>여섯 줄</b>이 나와요. 줄마다 품을 <b>작음 · 중간 · 큼</b>으로 골라요.", "<b>겉만</b> 바꾸면 작음, <b>화면 하나</b>를 새로 만들면 중간, <b>돈 · 실시간 · 바깥 서비스</b>가 끼면 큼이에요. 말이 짧아도 큰 줄이 있어요.", "다 넣으면 <b>예산</b>을 넘어요. 미뤄도 된다고 한 줄의 <b>✂</b> 를 눌러 빼고 <b>견적 내기</b>!"],
  steps: () => [["📋", "줄마다 품 고르기"], ["✂️", "한 줄 빼기"], ["🧾", "견적 내기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.vibe4;
    const D = deal(), rows = D.rows, N = rows.length, budget = D.budget, optI = rows.findIndex((r) => r.opt), cli = pick(CLI);
    const sec = SEC * (1 + ((+ez || 1) - 1) * 0.5);
    const F = frame(host, "vibe4", "이게 얼마예요?", "", "", `<button class="mg-btn gold" data-go disabled>견적 내기</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6v4"><div class="a6v4-cl"><div class="p" style="background-image:url(img/body/${cli[1]}.webp)"></div><div class="w"><small>${cli[0]} · ${cli[2]}</small><b></b></div></div>
      <div class="a6v4-mt"><div class="t"><span><u data-ml style="text-decoration:none">내 어림</u><b data-my>0</b></span><em data-st></em><span>예산<b>${budget}</b></span></div><div class="a6v4-ln"><i></i><u style="left:${(budget / MAXS) * 100}%"></u></div></div>
      <div class="a6v4-lg"><b>작음</b> 겉만 · <b>중간</b> 화면 하나 · <b>큼</b> 돈·실시간·바깥 서비스</div>
      <div class="a6v4-rs">${rows.map((r, i) => `<div class="a6v4-r" data-i="${i}" style="animation-delay:${i * 0.06}s"><button class="a6v4-tx" aria-label="이 줄 빼기" disabled><i>✂</i><span>${r.t}</span></button><div class="a6v4-ch">${[1, 2, 3].map((w) => `<button data-w="${w}" disabled>${NM[w]}<small>${w}</small></button>`).join("")}</div></div>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6v4"), cl = IN.querySelector(".a6v4-cl"), clP = cl.querySelector(".p"), clT = cl.querySelector("b");
    const myB = IN.querySelector("[data-my]"), mlE = IN.querySelector("[data-ml]"), stE = IN.querySelector("[data-st]"), fill = IN.querySelector(".a6v4-ln i");
    const rowE = [...IN.querySelectorAll(".a6v4-r")], txE = rowE.map((e) => e.querySelector(".a6v4-tx")), chE = rowE.map((e) => [...e.querySelectorAll("[data-w]")]), go = F.foot.querySelector("[data-go]");
    const my = rows.map(() => 0); let cut = -1, phase = "wait", over = false, tm = null;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (v) => { txE.forEach((b) => (b.disabled = v)); chE.forEach((a) => a.forEach((b) => (b.disabled = v))); };
    const paint = () => {
      const unset = my.filter((w) => !w).length, sum = my.reduce((a, w, i) => a + (i === cut ? 0 : w), 0), ov = sum > budget;
      rowE.forEach((e, i) => { e.classList.toggle("cut", i === cut); chE[i].forEach((b) => b.classList.toggle("on", +b.dataset.w === my[i])); });
      myB.textContent = sum; myB.classList.toggle("ov", ov); fill.style.width = clamp(sum / MAXS, 0, 1) * 100 + "%"; fill.classList.toggle("ov", ov);
      stE.textContent = ov ? "예산을 넘어요" : unset ? "" : "예산 안이에요"; stE.classList.toggle("ov", ov);
      go.disabled = phase !== "play" || unset > 0 || cut < 0;
      go.textContent = unset ? `품 고르기 ${N - unset}/${N}` : cut < 0 ? "✂ 뺄 줄 하나를 골라요" : "견적 내기";
      F.sc.textContent = `${N - unset}/${N}줄`; IN.classList.toggle("need", phase === "play" && !unset && cut < 0);
    };
    const setW = (i, w) => {
      if (phase !== "play") return; my[i] = w; SFX.tok(); vib(8); paint();
    };
    const setCut = (i) => { if (phase !== "play") return; cut = cut === i ? -1 : i; SFX.snap(); vib(10); paint(); };
    rowE.forEach((e, i) => { txE[i].onclick = () => setCut(i); chE[i].forEach((b) => (b.onclick = () => setW(i, +b.dataset.w))); });
    const submit = (timeUp) => {
      if (phase !== "play") return; phase = "lock"; lock(true); go.disabled = true; IN.classList.remove("need"); IN.classList.add("rv");
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      if (!host.isConnected) return; /* 그만하기로 창이 닫힌 뒤 */
      const spd = clamp(left / sec, 0, 1), G = grade(rows, my, cut, spd), GAP = 200;
      SFX.stamp(); go.textContent = timeUp ? "시간 끝!" : "견적을 냈어요";
      rows.forEach((r, i) => later(() => {
        const d = my[i] ? Math.abs(my[i] - r.w) : 9, mine = chE[i][my[i] - 1], tru = chE[i][r.w - 1];
        chE[i].forEach((b) => b.classList.remove("on"));
        if (d === 0) { mine.classList.add("ok"); rowE[i].classList.add("r-ok"); SFX.ding(i); if (!RM()) F.burst(mine, "#5fe0a0", 5); }
        else { tru.classList.add("tr"); if (mine) mine.classList.add(d === 1 ? "hf" : "ng"); rowE[i].classList.add(d === 1 ? "r-hf" : "r-ng"); tone(d === 1 ? 400 : 190, 0.1, d === 1 ? "triangle" : "sawtooth", 0.09, -60); }
        if (r.opt) rowE[i].insertAdjacentHTML("beforeend", `<em class="a6v4-tg">빼도 돼요</em>`);
        else if (i === cut) rowE[i].insertAdjacentHTML("beforeend", `<em class="a6v4-tg ng">꼭 있어야 해요</em>`);
      }, 250 + i * GAP));
      later(() => {
        const real = rows.reduce((a, r, i) => a + (i === cut ? 0 : r.w), 0), ov = real > budget, top = G.score >= 0.85;
        mlE.textContent = "진짜 품"; myB.textContent = real; myB.classList.toggle("ov", ov); fill.style.width = clamp(real / MAXS, 0, 1) * 100 + "%"; fill.classList.toggle("ov", ov);
        stE.textContent = G.cutOk ? "예산 안에 들어와요" : cut < 0 ? "예산을 넘겨요" : "꼭 있어야 할 줄이 빠졌어요"; stE.classList.toggle("ov", !G.cutOk);
        const k = top ? "top" : cut < 0 ? "none" : !G.cutOk ? "must" : G.score >= 0.35 ? "mid" : "low";
        cl.className = "a6v4-cl " + (top ? "ok" : G.score >= 0.6 ? "so" : "ng"); clP.style.backgroundPosition = exPos(top ? "smile" : G.score >= 0.6 ? "neutral" : !G.cutOk ? "sad" : "angry");
        clT.textContent = `"${pick(SAY[k])}"`;
        if (top) { F.hit(cl, 2, "#ffd166"); if (!RM()) F.burst(myB, "#ffd166", 12); } else if (G.score < 0.6) F.miss(); else vib(15);
      }, 250 + N * GAP + 150);
      setTimeout(() => {
        over = true; phase = "end"; if (!host.isConnected) return;
        const bad = rows.map((r, i) => ({ r, w: my[i] })).filter((x) => x.w !== x.r.w);
        const extra = (G.cutOk ? "" : `<div>뺄 줄<br><s>${cut < 0 ? "안 고름" : rows[cut].t}</s> <em>${rows[optI].t}</em><small>"${rows[optI].mk}"처럼 미뤄도 된다고 한 줄을 빼요</small></div>`)
          + bad.map((x) => `<div>${x.r.t}<br><s>${NM[x.w]}</s> <em>${NM[x.r.w]}</em><small>${x.r.y}</small></div>`).join("");
        finish(G.score, `품 <b>${G.exact}/${N}줄</b> 맞힘 · 뺄 줄 <b>${G.cutOk ? "맞음" : cut < 0 ? "못 고름" : "틀림"}</b>${timeUp ? " (시간 초과)" : ""}`, extra, [["품 어림", G.acc], ["뺄 줄", G.cutOk], ["빠르기", spd]]);
      }, 250 + N * GAP + 1900);
    };
    go.onclick = () => submit(false);
    paint(); clP.style.backgroundPosition = exPos("neutral"); clT.textContent = `"${pick(OPEN)(budget)}"`;
    later(() => {
      phase = "play"; lock(false); paint(); tm = timer(sec, F.bar, () => submit(true)); SFX.whoosh();
      if (!auto) return;
      /* 시험용 자동 조작: good 은 다 맞히고, mid 는 세 줄만 맞히고, bad 는 다 틀리고 꼭 있어야 할 줄을 뺀다 */
      const want = (r, i) => (auto === "bad" ? (r.w === 1 ? 3 : 1) : auto === "mid" && i >= 3 ? (r.w === 3 ? 2 : r.w + 1) : r.w);
      rows.forEach((r, i) => later(() => setW(i, want(r, i)), 400 + i * 220));
      later(() => setCut(auto === "bad" ? rows.findIndex((r) => !r.opt) : optI), 400 + N * 220);
      later(() => submit(false), 400 + N * 220 + 350);
    }, 700);
  },
};
