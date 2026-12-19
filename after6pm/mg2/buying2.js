// 미니게임(buying2) "한 상자에 다 넣기": 구매대행 묶음 배송이 열린 뒤 '큰 일'에 섞여 나오는 판(12-19 미니게임 페이즈 18번. 규칙 engine/mg_phase.js).
// 한 손님의 물건 6~8개를 상자 한 개(세로로 쌓는 줄 둘 × 네 칸)에 넣는다. 물건을 누르고 → 넣을 줄을 누르면 그 줄 맨 위에 쌓인다(끌기 없음). 맨 위 물건을 누르면 도로 꺼낸다.
// 지킬 것: ① 깨지는 물건 위(같은 줄)에 무거운 것을 올리지 않는다 ② 상자를 하나 더 쓰지 않는다 ③ 담은 무게가 5kg 선을 넘지 않는다.
// 다 넣으면 선을 넘는 판이 섞여 나온다. 그 판은 물건 하나를 '다음 배송으로 미루기' 칸에 빼 두는 것이 정답이다(안 넘는 판에서 미루면 못 넣은 것으로 친다).
// [테이프 붙이기] → 검사 네 줄 → 결과. 다 지켜야 대성공.
// opts.ctx: { job, n(6~8 물건 수), over(1 무게 넘는 판 · 0 안 넘는 판), set(물건 벌 번호 0~5) }  모두 없어도 된다(없으면 뽑는다).
// 자동 조작 window.__mgdbg.buying2: good(다 지킴) · bad(깨지는 것 위에 무거운 것, 나머지는 안 넣음) · crack(금 1건) · two(상자 둘) · half(반만 넣음) · over(안 미루고 다 넣음)
// 그림 파일 없음(DOM 만). mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

const LIM = 50, ROWS = 4, TWO_MAX = 4, SEC = 45; /* 무게는 0.1kg 단위 정수로 다룬다(50 = 5kg) */
const KG = (w) => (w / 10).toFixed(1);
const TAG = { f: "🥚 깨짐", h: "🧱 무거움", n: "보통" }, ICO = { f: "🥚 ", h: "🧱 ", n: "" }, RANK = { h: 0, n: 1, f: 2 };
// 물건 벌: [이름, 꼬리표(f 깨짐 · h 무거움 · n 보통), 가장 가벼울 때, 가장 무거울 때]. 이름은 다섯 글자 안쪽(칸에서 안 잘리게), 상표 이름 없음
const SETS = [
  { n: "집들이 선물", it: [["유리 디퓨저", "f", 3, 5], ["와인잔 세트", "f", 4, 6], ["도자기 컵", "f", 2, 4], ["유리 화병", "f", 4, 6], ["주물 냄비", "h", 13, 16], ["무쇠 팬", "h", 11, 14], ["돌 절구", "h", 12, 15], ["스텐 주전자", "h", 9, 11], ["행주 묶음", "n", 1, 3], ["나무 주걱", "n", 1, 2], ["앞치마", "n", 2, 3], ["실리콘 장갑", "n", 1, 3], ["식탁 매트", "n", 2, 4]] },
  { n: "캠핑 준비", it: [["랜턴 유리갓", "f", 2, 4], ["유리 물병", "f", 3, 5], ["유리 드리퍼", "f", 2, 4], ["캠핑 와인잔", "f", 2, 4], ["무쇠 그릴", "h", 13, 16], ["더치 오븐", "h", 13, 16], ["망치 세트", "h", 10, 13], ["화로대", "h", 11, 14], ["팩 묶음", "h", 9, 11], ["타프 줄", "n", 1, 3], ["방수 주머니", "n", 1, 2], ["접이 컵", "n", 1, 2], ["머리 전등", "n", 1, 3], ["양모 양말", "n", 1, 3]] },
  { n: "홈트 장비", it: [["유리 물병", "f", 3, 5], ["유리 체중계", "f", 4, 6], ["손거울", "f", 2, 4], ["향초 유리병", "f", 3, 5], ["아령 한 쌍", "h", 13, 16], ["케틀벨", "h", 12, 16], ["모래 조끼", "h", 10, 13], ["철 악력기", "h", 9, 11], ["모래 주머니", "h", 10, 12], ["줄넘기", "n", 1, 3], ["손목 밴드", "n", 1, 2], ["운동 수건", "n", 1, 3], ["요가 양말", "n", 1, 2], ["고무 밴드", "n", 1, 3]] },
  { n: "책상 꾸미기", it: [["유리 전등갓", "f", 3, 5], ["도자기 화분", "f", 4, 6], ["유리 액자", "f", 3, 5], ["향초 유리병", "f", 3, 5], ["대리석 받침", "h", 12, 15], ["철제 북엔드", "h", 10, 13], ["두꺼운 사전", "h", 12, 15], ["황동 문진", "h", 9, 11], ["포스터 통", "n", 1, 3], ["종이 테이프", "n", 1, 2], ["코르크 판", "n", 2, 4], ["천 포스터", "n", 1, 3], ["전구 줄", "n", 1, 3]] },
  { n: "커피 장비", it: [["유리 서버", "f", 3, 5], ["유리 드리퍼", "f", 2, 4], ["유리 계량컵", "f", 3, 5], ["찻잔 세트", "f", 4, 6], ["손 그라인더", "h", 10, 13], ["주물 주전자", "h", 13, 16], ["원두 봉지", "h", 10, 12], ["무쇠 받침", "h", 9, 12], ["종이 필터", "n", 1, 2], ["계량 스푼", "n", 1, 2], ["행주 묶음", "n", 1, 3], ["원두 집게", "n", 1, 2], ["나무 받침", "n", 2, 4]] },
  { n: "조카 선물", it: [["스노우볼", "f", 3, 5], ["유리 구슬통", "f", 3, 5], ["유리 저금통", "f", 3, 5], ["오르골", "f", 2, 4], ["나무 블록", "h", 12, 15], ["그림책 묶음", "h", 12, 15], ["점토 세트", "h", 10, 13], ["철제 기차", "h", 9, 12], ["색연필", "n", 1, 3], ["스티커 북", "n", 1, 2], ["인형 옷", "n", 1, 2], ["퍼즐 봉투", "n", 2, 3], ["털 인형", "n", 2, 4]] },
];
const ASK = ["한 상자로 부탁드려요. 깨지는 게 좀 있어요.", "배송비 아끼게 한 상자로 보내 주세요!", "유리가 섞여 있어요. 잘 부탁드려요.", "전부 한 번에 받고 싶어요. 한 상자로요!"];
const ASK_OV = ["세금만 안 붙게 해 주세요. 하나쯤은 다음에 받아도 돼요.", "무게가 넘치면 하나는 다음 배송으로 보내 주세요.", "5kg 선만 지켜 주세요. 급하지 않은 건 나중에 받을게요."];
const CRK = [(f, h) => `<b>${h}</b>에 눌려 <b>${f}</b>에 금이 가요.`, (f, h) => `<b>${f}</b> 위에 <b>${h}</b>! 금 가는 소리가 나요.`, (f, h) => `<b>${h}</b> 밑에 <b>${f}</b>! 못 버티고 금이 가요.`];
const OVL = ["무게 선을 넘었어요. 하나는 다음 배송으로 미뤄요.", "5kg 선을 넘었어요. 세금이 붙는 무게예요.", "저울이 선을 넘었어요. 묵직한 것 하나를 미뤄요."];
const DONE = ["다 들어갔어요. 테이프를 붙여요!", "딱 맞게 찼어요. 이제 테이프!", "빈틈없이 들어갔어요. 테이프를 붙여요."];
const TWO = ["상자가 둘이 됐어요. 배송비가 한 번 더 들어요.", "두 번째 상자를 꺼냈어요. 배송비가 더 들어요."];
const END_OK = ["한 상자, 금 하나 없이. 손님이 좋아하겠다.", "테이프까지 반듯하다. 이대로 보낸다.", "흔들어도 소리가 안 난다. 잘 들어갔다."];

const CSS = `
.a6bx{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:8px;background:linear-gradient(#141a2e,#0d1020);overflow:auto;color:#e8eaf6;touch-action:manipulation}
.a6bx-top{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;font-weight:800}
.a6bx-top span{color:#c9cde6;white-space:nowrap}
.a6bx-top em{font-style:normal;white-space:nowrap;font-size:11px;border-radius:99px;padding:1px 8px;background:#20243d;border:1px solid #3a4168;color:#c9cde6}
.a6bx-top em.ov{background:#4a1820;border-color:#ff5a6a;color:#ffd0d6}
.a6bx-g{flex:0 0 auto;display:flex;align-items:center;gap:7px;background:#0008;border:1px solid #2c3150;border-radius:10px;padding:2px 9px;font-size:11px;font-weight:800;color:#9ea3c0;white-space:nowrap}
.a6bx-g .bar{position:relative;flex:1;height:8px;border-radius:99px;background:#20243d}
.a6bx-g .bar i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:99px;background:#5fe0a0;transition:width .2s}
.a6bx-g .bar u{position:absolute;top:-4px;bottom:-4px;left:83.33%;width:2px;border-radius:2px;background:#ffd166}
.a6bx-g b{font-size:16px;font-weight:900;color:#ffe066}
.a6bx-g b small{font-size:11px;color:#c9cde6;font-weight:800}
.a6bx-g.ov{border-color:#ff5a6a}.a6bx-g.ov b{color:#ff8f9a}.a6bx-g.ov .bar i{background:#ff5a6a}
.a6bx-mid{flex:1 1 0;min-height:148px;max-height:250px;display:grid;grid-template-columns:1fr .38fr;gap:6px}
.a6bx-box{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:5px;border-radius:10px;background:linear-gradient(#c9a26a,#b0854a);box-shadow:inset 0 0 0 2px #8f6a38,0 4px 12px #0008;min-width:0}
.a6bx-col{display:flex;flex-direction:column;gap:3px;min-width:0;border-radius:7px;background:#6f5129;padding:3px;cursor:pointer;border:2px solid transparent}
.a6bx-col .st{flex:1 1 auto;min-height:0;display:flex;flex-direction:column-reverse;gap:3px}
.a6bx-col>small{font-size:10.5px;font-weight:800;color:#ffe9c4;text-align:center;line-height:1.3}
.a6bx-col.can{border-color:#ffd166;animation:a6bxcan .9s ease-in-out infinite}
.a6bx-col.can>small{color:#ffd166}
.a6bx-e{flex:1 1 0;min-height:26px;border-radius:6px;border:1px dashed #a88a58}
.a6bx-it{flex:1 1 0;min-height:26px;overflow:hidden;border-radius:6px;padding:0 4px;background:linear-gradient(#fffdf7,#f1ecdf);color:#2a2620;line-height:1.15;display:flex;flex-direction:column;justify-content:center;min-width:0;box-shadow:0 2px 0 #0004}
.a6bx-it b{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden}
.a6bx-it i{font-style:normal;font-size:9.5px;font-weight:800;color:#6a6f88;white-space:nowrap}
.a6bx-it u{text-decoration:none;color:#fff;background:#e0312f;border-radius:4px;padding:0 4px;margin-left:3px}
.a6bx-it.k-f,.mg .a6bx-t.k-f,.a6bx-s.k-f{background:linear-gradient(#f6fcff,#d8ecfb)}
.a6bx-it.k-h,.mg .a6bx-t.k-h,.a6bx-s.k-h{background:linear-gradient(#efe4d6,#d6c2a8)}
.a6bx-it.top{box-shadow:0 0 0 1.5px #fff8 inset,0 2px 0 #0004}
.a6bx-it.crk{background:linear-gradient(#ffe9ec,#ffc4cc);box-shadow:0 0 0 2px #ff5a6a inset}
.a6bx-it.in{animation:a6bxin .18s ease-out}
.a6bx-side{display:flex;flex-direction:column;gap:6px;min-width:0}
.a6bx-hold,.a6bx-two{flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:3px;border-radius:10px;border:2px dashed #4a5280;background:#161a30;padding:4px;cursor:pointer;text-align:center;overflow:hidden}
.a6bx-side small{display:block;font-size:10.5px;font-weight:800;color:#c9cde6;line-height:1.25;word-break:keep-all}
.a6bx-side small i{display:block;font-style:normal;font-weight:700;color:#8087aa;font-size:10px}
.a6bx-hold.can,.a6bx-two.can{border-color:#ffd166}
.a6bx-two.has{border-style:solid;border-color:#e0a030;background:#3a2a10}
.a6bx-two.has small{color:#ffe7a0}.a6bx-two.has small i{color:#d9b56a}
.a6bx-hold.has{border-style:solid;border-color:#7fb4e6}
.a6bx-s{border-radius:6px;padding:2px 3px;background:linear-gradient(#fffdf7,#f1ecdf);color:#2a2620;font-size:11px;font-weight:800;line-height:1.25;word-break:keep-all}
.a6bx-s i{display:block;font-style:normal;font-size:9.5px;color:#6a6f88}
.a6bx-two .a6bx-s{font-size:10.5px;padding:0 3px;white-space:nowrap;overflow:hidden}
.a6bx-tip{flex:0 0 auto;height:38px;display:flex;align-items:center;font-size:12px;line-height:1.35;background:#0008;border:1px solid #2c3150;border-radius:9px;padding:2px 9px;word-break:keep-all}
.a6bx-tip span{display:block}
.a6bx-tip b{color:#ffe066}
.a6bx-tip.ok{border-color:#3cbf7a}.a6bx-tip.ng{border-color:#ff5a6a}
.a6bx-tray{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.mg .a6bx-t{min-height:56px;min-width:0;border-radius:9px;padding:3px 2px;background:linear-gradient(#fffdf7,#f1ecdf);color:#2a2620;box-shadow:0 3px 0 #bdb39c;line-height:1.2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border:2px solid transparent}
.a6bx-t i{font-style:normal;font-size:10px;font-weight:800;color:#6a6f88;white-space:nowrap}
.a6bx-t i.g{color:#3a4168}
.a6bx-t b{font-size:11.5px;font-weight:800;word-break:keep-all;text-align:center}
.a6bx-t:active{transform:translateY(2px)}
.mg .a6bx-t.sel{border-color:#f0a020;box-shadow:0 0 0 2px #ffd166,0 3px 0 #bdb39c;transform:translateY(-3px)}
.mg .a6bx-t.out{background:none;box-shadow:none;border:1px dashed #3a4168}
.a6bx-t.out>*{visibility:hidden}
.a6bx-ck{grid-column:span 2;min-height:56px;border-radius:9px;background:#161a30;border:1px solid #2c3150;padding:5px 8px;display:flex;flex-direction:column;justify-content:center;gap:2px;font-size:11.5px;font-weight:800;color:#9ea3c0}
.a6bx-ck b{font-size:13.5px;color:#6f7699}
.a6bx-ck.ok{border-color:#3cbf7a}.a6bx-ck.ok b{color:#8ff0bf}
.a6bx-ck.ng{border-color:#ff5a6a}.a6bx-ck.ng b{color:#ff9aa5}
.a6bx-ck.ok,.a6bx-ck.ng{animation:a6bxin .2s ease-out}
.a6bx-box.tp::after{content:"";position:absolute;top:-3px;bottom:-3px;left:calc(50% - 5px);width:10px;border-radius:2px;background:repeating-linear-gradient(#f0e2b4f2 0 12px,#e6d39cf2 12px 24px);box-shadow:0 2px 4px #0006;transform-origin:top;animation:a6bxtp .45s ease-out both;pointer-events:none}
@keyframes a6bxin{from{transform:translateY(-12px);opacity:.3}}
@keyframes a6bxcan{50%{border-color:#ffd16655}}
@keyframes a6bxtp{from{transform:scaleY(0)}}
@media (max-height:700px){.a6bx{gap:4px;padding:6px 8px}.mg .a6bx-t,.a6bx-ck{min-height:48px}.a6bx-tip{height:34px;font-size:11.5px;line-height:1.3}}
@media (max-width:350px){.a6bx-mid{grid-template-columns:1fr .36fr}.a6bx-it b{font-size:10px;letter-spacing:-.4px}.a6bx-two .a6bx-s{font-size:9.5px}.a6bx-t b{font-size:11px}.a6bx-tip{font-size:11.5px}}
@media (prefers-reduced-motion:reduce){.a6bx *,.a6bx-box.tp::after{animation:none!important}}
`;

// 한 판의 물건: n개. over 면 다 넣었을 때 5kg 선을 0.4~0.9kg 넘고, 하나를 미루면 선 안으로 들어온다(미뤄서 풀리는 물건이 1개 이상, n−3개 이하)
function deal(n, over, si) {
  const S = SETS[si] || SETS[0], by = (k) => shuffle(S.it.filter((x) => x[1] === k));
  for (let g = 0; g < 400; g++) {
    const h = over ? 3 : 2 + rint(2), f = 2 + rint(2), z = n - h - f; if (z < 1 || z > 4) continue;
    const its = [...by("h").slice(0, h), ...by("f").slice(0, f), ...by("n").slice(0, z)].map(([nm, k, lo, hi]) => ({ nm, k, w: lo + rint(hi - lo + 1) }));
    const tot = its.reduce((s, x) => s + x.w, 0), d = tot - LIM;
    if (!over) { if (tot <= LIM && tot >= 30) return its; continue; }
    const okN = its.filter((x) => x.w >= d).length;
    if (d >= 4 && d <= 9 && okN >= 1 && okN <= n - 3) return its;
  }
  /* 못 뽑았을 때(거의 없다): 같은 벌에서 무게를 손으로 맞춘 한 판. 넘는 판은 여덟 개(5.6kg), 안 넘는 판은 n개(4.3kg 아래) */
  const nh = over ? 3 : 2, cut = (k, c) => S.it.filter((x) => x[1] === k).slice(0, c);
  return [...cut("h", nh).map((x, i) => [x, over ? [14, 13, 13][i] : 13 - i]), ...cut("f", 3).map((x) => [x, 4]), ...cut("n", 5 - nh).map((x) => [x, 2])].slice(0, over ? 8 : n).map(([x, w]) => ({ nm: x[0], k: x[1], w }));
}

export const GAME = {
  key: "buying2", base: "buying", n: "한 상자에 다 넣기", desc: "손님 물건을 깨지지 않게, 무게 선 안으로 한 상자에 맞춰 넣어요",
  how: ["아래 <b>물건</b>을 누르고 넣을 <b>줄</b>을 누르면 그 줄 맨 위에 쌓여요. <b>맨 위 물건</b>을 누르면 도로 꺼내요.",
    "🥚 <b>깨지는 물건</b> 위에 🧱 <b>무거운 것</b>을 올리면 금이 가요. 다 넣으면 <b>5kg 선</b>을 넘을 때는 물건 하나를 <b>다음 배송</b>으로 미뤄요.",
    "다 넣었으면 <b>테이프 붙이기</b>! 상자를 하나 더 쓰면 배송비가 더 들어요. 다 지켜야 대성공이에요."],
  steps: () => [["🧱", "무거운 것부터 바닥에"], ["🥚", "깨지는 건 맨 위로"], ["📦", "테이프 붙이기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.buying2;
    const X = (opts && opts.ctx) || {};
    const n0 = [6, 7, 8].includes(+X.n) ? +X.n : pick([8, 8, 8, 8, 7, 7, 6]), ovr = X.over != null ? !!+X.over : n0 >= 7 && rint(100) < 45, N0 = ovr ? Math.max(7, n0) : n0; /* 무게 넘는 판은 일곱 개부터 */
    const si = Number.isInteger(+X.set) && X.set !== "" && X.set != null && SETS[+X.set] ? +X.set : rint(SETS.length);
    const items = shuffle(deal(N0, ovr, si)).map((x, id) => ({ ...x, id, at: "tray" })), N = items.length;
    const total = items.reduce((s, x) => s + x.w, 0), need = total > LIM; /* need = 하나를 미뤄야 하는 판 */
    const sec = SEC * (1 + (ez - 1) * 0.5);
    const F = frame(host, "buying2", "한 상자에 다 넣기", "", "", `<button class="mg-btn gold" data-go disabled>테이프 붙이기</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6bx"><div class="a6bx-top"><span>📦 ${SETS[si].n} · ${N}개</span><em data-all></em></div>
      <div class="a6bx-g"><span>담은 무게</span><div class="bar"><i></i><u></u></div><b><span data-w>0.0</span><small> / ${LIM / 10}kg</small></b></div>
      <div class="a6bx-mid"><div class="a6bx-box"><div class="a6bx-col" data-c="0" role="button" aria-label="왼쪽 줄"><div class="st"></div><small></small></div><div class="a6bx-col" data-c="1" role="button" aria-label="오른쪽 줄"><div class="st"></div><small></small></div></div>
        <div class="a6bx-side"><div class="a6bx-hold" data-hold role="button" aria-label="다음 배송으로 미루기"><small>다음 배송으로 미루기</small><div class="st"></div></div><div class="a6bx-two" data-two role="button" aria-label="상자 하나 더"><small></small><div class="st"></div></div></div></div>
      <div class="a6bx-tip"><span></span></div><div class="a6bx-tray"></div></div>`);
    const IN = F.stage.querySelector(".a6bx"), box = IN.querySelector(".a6bx-box"), colE = [...IN.querySelectorAll(".a6bx-col")], holdE = IN.querySelector(".a6bx-hold"), twoE = IN.querySelector(".a6bx-two");
    const tip = IN.querySelector(".a6bx-tip"), tray = IN.querySelector(".a6bx-tray"), gE = IN.querySelector(".a6bx-g"), gW = IN.querySelector("[data-w]"), gBar = gE.querySelector(".bar i"), allE = IN.querySelector("[data-all]"), go = F.foot.querySelector("[data-go]");
    const cols = [[], []], two = []; let hold = null, sel = null, last = -1, phase = "wait", done = false, tm = null;
    const later = (fn, ms) => setTimeout(() => { if (!done && host.isConnected && IN.isConnected) fn(); }, ms); /* 창이 닫혔거나 다른 판이 이 자리에 들어온 뒤에는 돌지 않는다 */
    const say = (h, cls = "") => { tip.className = "a6bx-tip " + cls; tip.firstElementChild.innerHTML = h; };
    const wOf = (ids) => ids.reduce((s, id) => s + items[id].w, 0), wPack = () => wOf(cols[0]) + wOf(cols[1]) + wOf(two);
    // 금 간 물건: 깨지는 물건 → 같은 줄에서 그 위에 올라간 무거운 물건
    const cracks = () => { const m = new Map(); cols.forEach((a) => a.forEach((id, r) => { if (items[id].k !== "f") return; const hv = a.slice(r + 1).find((j) => items[j].k === "h"); if (hv != null) m.set(id, hv); })); return m; };
    const judge = () => {
      const cr = cracks(), nIn = cols[0].length + cols[1].length + two.length, holdOk = hold != null && need, left = N - nIn - (holdOk ? 1 : 0), wp = wPack(), ov = wp > LIM, n2 = two.length;
      return { cr, nIn, holdOk, left, wp, ov, n2, perfect: !left && !cr.size && !n2 && !ov };
    };
    const render = () => {
      const cr = cracks(), wp = wPack(), wa = total - (hold != null ? items[hold].w : 0), play = phase === "play";
      colE.forEach((e, c) => {
        const a = cols[c]; let h = "";
        for (let r = 0; r < ROWS; r++) { const x = a[r] != null ? items[a[r]] : null; h += x ? `<div class="a6bx-it k-${x.k}${r === a.length - 1 ? " top" : ""}${cr.has(x.id) ? " crk" : ""}${x.id === last ? " in" : ""}" data-i="${x.id}"><b>${ICO[x.k]}${x.nm}</b><i>${KG(x.w)}kg${cr.has(x.id) ? "<u>금!</u>" : ""}</i></div>` : `<div class="a6bx-e"></div>`; }
        e.querySelector(".st").innerHTML = h;
        const can = play && sel != null && a.length < ROWS; e.classList.toggle("can", can);
        e.lastElementChild.textContent = play && sel != null ? (can ? "여기에 쌓기" : "꽉 찼어요") : c ? "오른쪽 줄" : "왼쪽 줄";
      });
      holdE.classList.toggle("can", play && sel != null); holdE.classList.toggle("has", hold != null);
      holdE.querySelector(".st").innerHTML = hold != null ? `<div class="a6bx-s k-${items[hold].k}">${items[hold].nm}<i>${KG(items[hold].w)}kg</i></div>` : "";
      twoE.classList.toggle("can", play && sel != null && two.length < TWO_MAX); twoE.classList.toggle("has", two.length > 0);
      twoE.firstElementChild.innerHTML = `${two.length ? "둘째 상자" : "상자 하나 더"}<i>배송비 추가</i>`;
      twoE.querySelector(".st").innerHTML = two.map((id) => `<div class="a6bx-s k-${items[id].k}">${items[id].nm}</div>`).join("");
      if (phase !== "lock" && phase !== "end") tray.innerHTML = items.map((x) => `<button class="a6bx-t k-${x.k}${sel === x.id ? " sel" : ""}${x.at !== "tray" ? " out" : ""}" data-t="${x.id}"${x.at !== "tray" ? " disabled" : ""}><i class="g">${TAG[x.k]}</i><b>${x.nm}</b><i>${KG(x.w)}kg</i></button>`).join("");
      gW.textContent = KG(wp); gBar.style.width = clamp(wp / (LIM * 1.2), 0, 1) * 100 + "%"; gE.classList.toggle("ov", wp > LIM);
      allE.textContent = `다 넣으면 ${KG(wa)}kg`; allE.classList.toggle("ov", wa > LIM);
      F.sc.textContent = `${cols[0].length + cols[1].length + two.length}/${N}개`;
      last = -1;
    };
    // 넣거나 뺀 뒤의 한 줄 안내
    const note = (id, wBefore) => {
      const J = judge(), x = id != null ? items[id] : null, mine = x && x.k === "h" ? [...J.cr].filter(([, h]) => h === id) : [];
      if (mine.length) { tone(170, 0.2, "sawtooth", 0.1, -60); vib([25, 30, 25]); return say(pick(CRK)(items[mine[mine.length - 1][0]].nm, x.nm) + " 맨 위부터 꺼내요.", "ng"); }
      if (x && J.ov && wBefore <= LIM) { tone(260, 0.16, "triangle", 0.1, -80); vib(18); return say(pick(OVL), "ng"); }
      if (J.perfect) return say(pick(DONE), "ok");
      const rem = items.filter((y) => y.at === "tray").length;
      if (rem) return say(`남은 물건 <b>${rem}개</b>${J.cr.size ? " · 금 간 물건이 있어요" : J.ov ? " · 무게 선을 넘었어요" : ""}`, J.cr.size || J.ov ? "ng" : "");
      if (J.cr.size) return say("금 간 물건이 있어요. 맨 위부터 꺼내 다시 쌓아요.", "ng");
      if (J.ov) return say(pick(OVL), "ng");
      if (J.n2) return say("상자가 둘이에요. 줄을 다시 쌓으면 한 상자에 다 들어가요.", "ng");
      say("다 넣었으면 테이프를 붙여요.");
    };
    const tapItem = (id) => {
      if (phase !== "play") return; const x = items[id]; if (!x || x.at !== "tray") return;
      sel = sel === id ? null : id; SFX.tok(); render();
      say(sel != null ? `<b>${x.nm}</b>${x.k === "f" ? ", 깨지기 쉬워요." : x.k === "h" ? ", 묵직해요." : "."} 넣을 줄을 눌러요.` : "물건을 누르고, 넣을 줄을 눌러요.");
    };
    const back = (id, msg) => { items[id].at = "tray"; sel = id; SFX.tick(); render(); say(`꺼낸 물건: <b>${items[id].nm}</b>. ${msg}`); };
    const tapCol = (c, iid) => {
      if (phase !== "play") return; const a = cols[c];
      if (sel != null) {
        if (a.length >= ROWS) { tone(200, 0.1, "square", 0.06); return say("이 줄은 꽉 찼어요. 다른 줄에 넣어요.", "ng"); }
        const id = sel, wb = wPack(); a.push(id); items[id].at = "c" + c; sel = null; last = id; SFX.pop(); vib(8); render(); return note(id, wb);
      }
      if (!a.length || iid < 0) return say("아래에서 물건을 먼저 골라요.");
      if (iid !== a[a.length - 1]) return say("맨 위 물건부터 꺼낼 수 있어요.");
      back(a.pop(), "다시 넣을 곳을 눌러요.");
    };
    const tapHold = () => {
      if (phase !== "play") return;
      if (sel != null) { const id = sel; if (hold != null) items[hold].at = "tray"; hold = id; items[id].at = "hold"; sel = null; SFX.snap(); render(); return say(`<b>${items[id].nm}</b> · 다음 배송으로 미뤘어요.`); }
      if (hold == null) return say("미룰 물건을 먼저 골라요.");
      const id = hold; hold = null; back(id, "다시 넣을 곳을 눌러요.");
    };
    const tapTwo = () => {
      if (phase !== "play") return;
      if (sel != null) {
        if (two.length >= TWO_MAX) { tone(200, 0.1, "square", 0.06); return say("두 번째 상자도 꽉 찼어요.", "ng"); }
        const id = sel, first = !two.length, wb = wPack(); two.push(id); items[id].at = "two"; sel = null; SFX.pop(); render();
        if (first) { tone(260, 0.16, "triangle", 0.1, -80); vib(18); return say(pick(TWO), "ng"); }
        return note(id, wb);
      }
      if (!two.length) return say("상자를 하나 더 쓰면 배송비가 더 들어요. 넣을 물건을 먼저 골라요.");
      back(two.pop(), "다시 넣을 곳을 눌러요.");
    };
    IN.addEventListener("click", (e) => {
      if (phase !== "play") return;
      const t = e.target.closest("[data-t],[data-c],[data-hold],[data-two]"); if (!t || !IN.contains(t)) return;
      if (t.dataset.t != null) return tapItem(+t.dataset.t);
      if (t.dataset.c != null) { const it = e.target.closest("[data-i]"); return tapCol(+t.dataset.c, it ? +it.dataset.i : -1); }
      if (t.dataset.hold != null) return tapHold();
      tapTwo();
    });
    // 테이프 → 검사 네 줄 → 결과
    const tape = (timeUp) => {
      if (phase !== "play") return; const left = tm ? tm.left() : 0; if (tm) tm.stop();
      sel = null; phase = "lock"; go.disabled = true; render();
      if (!host.isConnected || !IN.isConnected) return; /* 그만하기로 창이 닫힌 뒤 */
      const J = judge(), spd = clamp(left / sec, 0, 1), any = J.nIn > 0, fr = items.filter((x) => x.k === "f"), nc = J.cr.size;
      const score = clamp(0.87 - J.left / N - [0, 0.22, 0.42, 0.6][Math.min(nc, 3)] - (J.n2 ? 0.18 + 0.03 * (J.n2 - 1) : 0) - (J.ov ? 0.2 : 0) + (J.perfect ? 0.13 : 0.05) * spd, 0.1 * (N - J.left) / N, 1); /* 넣은 만큼은 바닥 점수를 준다 */
      const rows = [
        ["📦 다 넣었나", !J.left, J.left ? `${J.left}개 남음` : J.holdOk ? `${J.nIn}개 + 미룸 1개` : `${N}개 모두`],
        ["🥚 깨지는 물건", any && !nc, !any ? "넣은 게 없어요" : nc ? `금 ${nc}건` : "금 0건"],
        ["🧾 상자 수", any && !J.n2, !any ? "넣은 게 없어요" : J.n2 ? "상자 둘" : "한 상자"],
        ["⚖️ 무게 선", any && !J.ov, !any ? "넣은 게 없어요" : `${KG(J.wp)}kg${J.ov ? " · 넘김" : ""}`],
      ];
      box.classList.add("tp"); SFX.scratch(0.35); say(timeUp ? "시간이 다 됐어요. 그대로 테이프를 붙였다." : "테이프를 붙였다. 송장 붙이기 전에 한 번 본다.");
      tray.innerHTML = rows.map(([n]) => `<div class="a6bx-ck"><span>${n}</span><b>…</b></div>`).join("");
      const cks = [...tray.children]; IN.scrollTop = IN.scrollHeight; /* 낮은 화면: 검사 줄이 보이게 게임 안에서만 내린다 */
      rows.forEach(([, ok, t], k) => later(() => { cks[k].classList.add(ok ? "ok" : "ng"); cks[k].lastElementChild.textContent = (ok ? "✓ " : "✕ ") + t; if (ok) SFX.ding(k); else { tone(210, 0.14, "sawtooth", 0.09, -50); vib(20); } }, 600 + k * 430));
      later(() => {
        if (J.perfect) { SFX.stamp(); if (!RM()) F.burst(box, "#ffd166", 14); return say(pick(END_OK), "ok"); }
        if (nc || J.left) F.miss(null); else { tone(400, 0.12, "triangle", 0.1, -120); vib(15); }
        say(nc ? "상자 안에서 금 가는 소리가 났다." : J.left ? "밖에 남은 물건이 있다. 손님에게 다시 연락해야 한다." : J.ov ? "무게 선을 넘겨 세금 고지서가 붙는다." : "상자가 둘이라 배송비가 한 번 더 든다.", "ng");
      }, 600 + rows.length * 430 + 80);
      const bits = [`상자에 <b>${J.nIn}개</b>`]; if (J.holdOk) bits.push("다음 배송 1개"); if (J.left) bits.push(`못 넣은 물건 ${J.left}개`); bits.push(`금 ${nc}건`); if (J.n2) bits.push("상자 둘"); bits.push(`${KG(J.wp)}kg${J.ov ? "(무게 선 넘김)" : ""}`);
      let extra = "";
      if (nc) { const [f, h] = [...J.cr][0]; extra += `<div><s>${items[f].nm} 위에 ${items[h].nm}</s>${nc > 1 ? ` 말고도 ${nc - 1}건` : ""}<small>무거운 것부터 바닥에 깔고, 깨지는 건 맨 위에 올려요</small></div>`; }
      if (J.left) extra += hold != null && !need ? `<div>미룬 물건: ${items[hold].nm}<small>다 넣어도 무게 선 안이었어요. 미룬 물건은 못 넣은 것으로 쳐요</small></div>` + (J.left > 1 ? `<div>밖에 남은 물건 ${J.left - 1}개<small>테이프를 붙이기 전에 다 넣어요</small></div>` : "") : `<div>밖에 남은 물건 ${J.left}개<small>테이프를 붙이기 전에 다 넣어요</small></div>`;
      if (J.ov) extra += `<div>담은 무게 <s>${KG(J.wp)}kg</s> <em>선 ${LIM / 10}kg</em><small>${KG(J.wp - LIM)}kg 넘는 물건 하나를 다음 배송으로 미루면 선 안으로 들어와요</small></div>`;
      if (J.n2) extra += `<div>상자를 둘로 나눴어요<small>배송비가 한 번 더 들어요. 한 상자에 다 들어가는 물건이었어요</small></div>`;
      const safe = fr.filter((x) => x.at !== "tray" && !J.cr.has(x.id) && (x.at !== "hold" || need)).length;
      setTimeout(() => { done = true; phase = "end"; if (!host.isConnected || !IN.isConnected) return; finish(score, bits.join(" · ") + (timeUp ? " (시간 끝)" : ""), extra, [["다 넣기", (N - J.left) / N], ["깨짐 막기", fr.length ? safe / fr.length : 1], ["상자 · 무게", any ? (J.n2 ? 0 : 0.5) + (J.ov ? 0 : 0.5) : 0]]); }, 600 + rows.length * 430 + 950);
    };
    go.onclick = () => tape(false);
    // 자동 조작(시험용)
    const runAuto = () => {
      const acts = [], put = (x, c) => acts.push(() => tapItem(x.id), () => tapCol(c, -1));
      let rest = items.slice(); const d = total - LIM;
      if (auto === "bad") [...rest.filter((x) => x.k === "f"), ...rest.filter((x) => x.k === "h")].forEach((x, i) => put(x, i % 2));
      else {
        if (d > 0 && auto !== "over") { const c = rest.filter((x) => x.w >= d).sort((p, q) => p.w - q.w)[0]; if (c) { acts.push(() => tapItem(c.id), () => tapHold()); rest = rest.filter((x) => x !== c); } }
        rest.sort((p, q) => RANK[p.k] - RANK[q.k] || q.w - p.w);
        if (auto === "crack") { const f = rest.find((x) => x.k === "f"), h = rest.find((x) => x.k === "h"); rest = rest.filter((x) => x !== f && x !== h); put(f, 0); put(h, 0); rest.forEach((x, i) => put(x, i < 2 ? 0 : 1)); }
        else {
          if (auto === "half") rest = rest.slice(0, Math.ceil(rest.length / 2));
          const spare = auto === "two" ? rest.pop() : null;
          rest.forEach((x, i) => put(x, i % 2));
          if (spare) acts.push(() => tapItem(spare.id), () => tapTwo());
        }
      }
      acts.push(() => tape(false));
      acts.forEach((fn, k) => later(fn, 500 + k * 230));
    };
    render(); say(`손님: "${pick(need ? ASK_OV : ASK)}"`);
    later(() => { phase = "play"; go.disabled = false; render(); SFX.whoosh(); tm = timer(sec, F.bar, () => tape(true)); if (auto) runAuto(); }, 350);
  },
};
