// After 6PM v4.25 · 성장 카드 고르기 · 카드팩 · 가방 화면
// ui.js 가 dctx()(S·save·render·toast·openWin·closeWin·esc·won) + E(엔진)를 넘긴다.
// - pickWin(ctx, next): S.gc.offers 맨 앞 카드 묶음을 뒤집어 보여 주고 1장 고르게 한다. 다 고르면 next()
// - bagTab(ctx)·bagBind(root, ctx, redraw): 12-14 나 화면 '가방' 칸(착용 중·장비·세트·소모품·최종·카드팩) · bagWin(ctx): 같은 몸통의 창(시험 주소용)
// - 광고 무료 팩: 12-05부터 ads.js rewarded("freePack")(보상형 광고 · 광고 없애기면 바로 · ID 전에는 지금처럼 '광고 자리' 막대). 하루 1개는 실제 날짜(localStorage, 실패해도 동작)
import * as GC from "./engine/cards.js";
import * as IT from "./engine/items.js";
import * as ADS from "./ads.js"; // 12-05 보상형 광고
import * as CAR from "./engine/car.js"; // 12-15 자동차 상점·연식
import * as INS from "./engine/insta.js"; import * as IGP from "./engine/igpost.js"; // 12-15 아이템 크게 보기 → 인별에 자랑하기
import { owned } from "./bm.js";

const AD_KEY = "a6_adpack_day";
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function adUsed() { try { return localStorage.getItem(AD_KEY) === today(); } catch (e) { return false; } }
function adMark() { try { localStorage.setItem(AD_KEY, today()); } catch (e) {} }
const GCOL = { c: "#9aa3b5", r: "#5aa8ff", h: "#b67bff", l: "#ffc43d" };
const CAT_IC = { gear: "🛠", final: "👑", memo: "💌", cons: "🧃", life: "🎒" };
const SRC_T = { year: ["연말 성장 카드", "올해를 마치며 카드 한 장을 골라요"], shard: ["조각 5개 완성", "모은 조각으로 카드 한 장을 골라요"], pack: ["카드팩", "다섯 장 중 한 장을 골라요"], ad: ["무료 카드팩", "다섯 장 중 한 장을 골라요"], test: ["카드", "한 장을 골라요"] };

function css() {
  if (document.getElementById("gccss")) return;
  const s = document.createElement("style"); s.id = "gccss";
  s.textContent = `.gc-h{font-size:12px;color:var(--muted,#9aa0b8);margin:2px 0 10px;line-height:1.5;word-break:keep-all}
.gc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;perspective:800px}
.gc-card{position:relative;font:inherit;color:#fff;text-align:left;border-radius:14px;padding:10px 8px 9px;min-height:150px;display:flex;flex-direction:column;gap:5px;cursor:pointer;border:2px solid var(--gc);background:linear-gradient(170deg,color-mix(in srgb,var(--gc) 30%,#151a2c),#11141f 70%);box-shadow:0 4px 14px #0006;animation:gcFlip .55s cubic-bezier(.2,.8,.3,1.2) both;transform-origin:50% 50%;overflow:hidden}
.gc-card:active{transform:scale(.97)}
.gc-card.l{box-shadow:0 0 18px #ffc43d88,0 4px 14px #0006}.gc-card.l::after{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,#fff0,#fff4,#fff0 30%);animation:gcSpin 3s linear infinite;pointer-events:none;mix-blend-mode:overlay}
.gc-card.h{box-shadow:0 0 12px #b67bff66,0 4px 14px #0006}
@keyframes gcFlip{0%{transform:rotateY(180deg) scale(.85);opacity:0;filter:brightness(2.5)}55%{opacity:1}100%{transform:none;filter:none}}@keyframes gcSpin{to{transform:rotate(1turn)}}
.gc-g{font-size:11px;font-weight:800;color:var(--gc);letter-spacing:.04em}.gc-ic{font-size:26px;line-height:1}
.gc-n{font-size:14px;font-weight:800;line-height:1.25;word-break:keep-all}.gc-d{font-size:11.5px;line-height:1.4;color:#cfd4ea;word-break:keep-all;flex:1}
.gc-lv{position:absolute;top:7px;right:7px;font-size:11px;font-weight:800;background:#000a;border-radius:999px;padding:1px 6px;color:#ffd25e}
.gc-res{margin-top:12px;border-radius:12px;padding:12px;background:#ffffff0d;font-size:13px;line-height:1.6}.gc-res b{color:var(--gold,#ffd25e)}
.gc-luck{display:inline-block;font-size:11px;font-weight:800;color:#2a1a00;background:var(--gold,#ffd25e);border-radius:999px;padding:1px 8px;margin-left:4px}
.bag-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}.bag-top div{background:#ffffff0b;border-radius:10px;padding:8px;text-align:center}.bag-top b{display:block;font-size:17px}.bag-top span{font-size:11px;color:var(--muted,#9aa0b8)}
.bag-tabs{display:flex;gap:5px;overflow-x:auto;padding-bottom:4px;margin:6px 0 8px;scrollbar-width:none}.bag-tabs button{flex:0 0 auto;font:inherit;font-size:12px;padding:6px 12px;min-height:40px;border-radius:999px;border:1px solid #ffffff26;background:none;color:inherit;cursor:pointer}.bag-tabs button.on{background:var(--gold,#ffd25e);color:#2a1a00;border-color:transparent;font-weight:800}
.bag-l{display:flex;flex-direction:column;gap:6px}.bag-i{display:flex;align-items:center;gap:8px;background:#ffffff0a;border-radius:12px;padding:8px 10px}.bag-i.no{opacity:.55}
.bag-i .ic{font-size:20px;width:26px;text-align:center;flex:0 0 auto}.bag-i .tx{flex:1;min-width:0}.bag-i .tx b{font-size:13px;display:block;word-break:keep-all}.bag-i .tx span{font-size:11.5px;color:var(--muted,#9aa0b8);display:block;line-height:1.4;word-break:keep-all}
.bag-i button{flex:0 0 auto;font:inherit;font-size:12px;font-weight:700;padding:7px 12px;min-height:40px;min-width:56px;border-radius:10px;border:0;background:var(--gold,#ffd25e);color:#2a1a00;cursor:pointer}.bag-i button:disabled{background:#ffffff1a;color:#ffffff80;cursor:default}
.bag-i em{font-style:normal;font-size:11px;color:#7fe3a5;flex:0 0 auto}
.bag-set{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.bag-set div{border-radius:10px;padding:7px 9px;background:#ffffff08;border:1px solid #ffffff14;font-size:11.5px;line-height:1.4;word-break:keep-all}.bag-set div.on{border-color:#7fe3a5;background:#7fe3a514}.bag-set b{font-size:12px;display:block}
.bag-pack{border-radius:14px;padding:12px;margin:8px 0;background:linear-gradient(135deg,#5aa8ff22,#b67bff22,#ffc43d22);border:1px solid #ffffff22}.bag-pack .row2{display:flex;gap:6px;margin-top:8px}.bag-pack .row2 button{flex:1;font:inherit;font-size:13px;font-weight:800;padding:10px 6px;border-radius:12px;border:0;cursor:pointer;background:var(--gold,#ffd25e);color:#2a1a00}.bag-pack .row2 button.ad{background:#ffffff1c;color:#fff}.bag-pack .row2 button:disabled{opacity:.45;cursor:default}
.tjx-bagmore{margin-top:8px}.tjx-bagmore>summary{list-style:none;cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0 12px;border:1px dashed #ffffff33;border-radius:12px;font-size:13px;font-weight:700;color:#cfd4ea}.tjx-bagmore>summary::-webkit-details-marker{display:none}.tjx-bagmore[open]>summary{margin-bottom:6px}
.bag-sec h3{margin-bottom:6px}.bag-wear{display:flex;flex-wrap:wrap;gap:5px}.bag-wear span{font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:#ffd25e22;border:1px solid #ffd25e55;color:#ffe9a8}
.bag-mini{font-size:11.5px;color:var(--muted,#9aa0b8);line-height:1.5;word-break:keep-all}
.bag-i em.off{color:var(--muted,#9aa0b8)}
.eq-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(96px,118px) minmax(0,1fr);gap:6px;align-items:stretch;margin-top:4px}
.eq-col{display:flex;flex-direction:column;gap:6px;min-width:0}
.eq-fig{position:relative;border-radius:14px;background:radial-gradient(ellipse at 50% 70%,#ffd25e22,#ffffff05 70%);overflow:hidden;min-height:236px;display:flex;align-items:flex-end;justify-content:center}
.eq-fig img{height:100%;max-height:250px;width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 6px 12px #0008)}.eq-fig .eq-ph{font-size:72px;align-self:center;opacity:.5}
.eq-c{font:inherit;color:inherit;text-align:left;display:flex;align-items:center;gap:6px;min-height:54px;padding:6px 7px;border-radius:12px;border:1px dashed #ffffff33;background:#ffffff06;cursor:pointer;min-width:0;flex:1}
.eq-c.on{border:1px solid #ffd25e77;background:#ffd25e14}.eq-c i{font-style:normal;font-size:18px;flex:0 0 auto;width:22px;text-align:center}
.eq-c span{display:flex;flex-direction:column;min-width:0;line-height:1.25}.eq-c b{font-size:11px;color:var(--muted,#9aa0b8);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.eq-c em{font-style:normal;font-size:11px;line-height:1.2;font-weight:700;word-break:keep-all;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;max-height:3.6em} /* 12-15 QA: 긴 이름은 3줄까지, 넘치면 말줄임 */.eq-c:not(.on) em{color:#ffffff66;font-weight:400}
.it-plate{background:#2b1d36;border-radius:9px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}.it-img{width:100%;height:100%;object-fit:contain;display:block}
.bag-i .ic.it-plate{width:40px;height:40px;font-size:20px}.eq-c i.it-plate{width:32px;height:32px;font-size:18px}[data-itbig]{cursor:zoom-in}
.it-cine .cimg{inset:7% 0 32% 0;background-size:contain;background-color:#2b1d36;animation:none}.it-cine .cimg::after{display:none}
.it-cine .cemo{position:absolute;inset:7% 0 32% 0;display:flex;align-items:center;justify-content:center;font-size:120px;background:#2b1d36}
.it-cine .it-x{position:absolute;z-index:9;top:calc(12px + env(safe-area-inset-top,0px));right:12px;width:44px;height:44px;border-radius:999px;border:1px solid #ffffff44;background:#0008;color:#fff;font:inherit;font-size:18px;cursor:pointer}
.it-cine .it-n{position:absolute;z-index:9;top:calc(22px + env(safe-area-inset-top,0px));left:0;right:0;text-align:center;font-size:12px;color:#ffffffaa;pointer-events:none}
.it-cine .ccap p small{display:block;font-size:12px;color:#ffe9c4;margin-top:2px}.it-cine .itb{margin-top:10px;align-self:flex-start;font:inherit;font-size:14px;font-weight:800;min-height:44px;padding:10px 16px;border-radius:12px;border:0;background:linear-gradient(135deg,#f58529,#dd2a7b,#8134af);color:#fff;cursor:pointer;opacity:0;animation:fadein .6s 1s forwards}.it-cine .itb:disabled{background:#ffffff22;color:#ffffffaa;cursor:default}
.eq-ride{display:flex;gap:6px;margin-top:6px}.eq-ride .eq-c{flex:1 1 0}.eq-yr{position:absolute;left:4px;bottom:3px;font-size:9.5px;font-weight:800;color:#ffd166;background:#0009;border-radius:5px;padding:0 4px;line-height:14px}.eq-c{position:relative}
@media (max-width:420px){.eq-wrap{grid-template-columns:minmax(0,1fr) minmax(80px,96px) minmax(0,1fr)}.eq-c{padding:6px 5px;gap:4px}.eq-c i.it-plate{width:28px;height:28px}}
.eq-ride .eq-c{gap:8px}.eq-yr{left:3px;font-size:9px;padding:0 3px} /* 12-15 연식 꼬리표가 차 이름을 덮지 않게 */
.car-g{margin:12px 0 4px;font-size:13px;font-weight:800;color:var(--mute,#b9a7b4)}.car-r{display:grid;grid-template-columns:48px minmax(0,1fr);gap:8px;padding:9px 0;border-bottom:1px solid #ffffff14}.car-r .ic{width:48px;height:48px;font-size:24px}.car-r b{font-size:14px}.car-r .f{display:block;font-size:11.5px;opacity:.7}.car-r .p{display:block;font-size:12px;margin-top:2px;line-height:1.45}.car-r .m{color:#ff9e86}.car-buy{grid-column:1/-1;display:flex;gap:6px;align-items:center}.car-buy select{flex:1 1 auto;min-width:0;font:inherit;font-size:13px;min-height:40px;border-radius:10px;padding:4px 6px;background:#ffffff10;color:inherit;border:1px solid #ffffff26}.car-buy button{flex:0 0 auto;min-height:40px;font-weight:800}.car-own{font-size:12px;padding:8px 10px;border-radius:10px;background:#ffd16618;margin:6px 0}.eq-set{margin-top:8px;display:flex;flex-wrap:wrap;gap:5px}.eq-set span{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:#7fe3a51a;border:1px solid #7fe3a566;color:#bff3d2;word-break:keep-all}
.ad-box{border:1px dashed #ffffff44;border-radius:14px;min-height:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:16px;background:#ffffff06}.ad-box b{font-size:13px;color:var(--gold,#ffd25e)}.ad-box span{font-size:12px;color:var(--muted,#9aa0b8)}
.ad-bar{width:80%;height:6px;border-radius:4px;background:#ffffff14;overflow:hidden}.ad-bar i{display:block;height:100%;width:0;background:var(--gold,#ffd25e);transition:width 2.4s linear}`;
  document.head.appendChild(s);
}
function faceOf(e) {
  if (e.k === "i") { const x = IT.BY[e.id]; return { g: e.g, ic: CAT_IC[x.cat] || "🎁", n: x.n, d: x.d, tag: x.cat === "final" ? "최종 아이템" : IT.CAT[x.cat] }; }
  const c = GC.BY[e.id]; return { g: c.g, ic: { c: "🎴", r: "💠", h: "🔮", l: "🌟" }[c.g], n: c.n, d: c.d, tag: GC.GRADE[c.g] + " 카드" };
}

// 카드 고르기 창. next: 다 고른 뒤 부를 함수
export function pickWin(ctx, next) {
  css();
  const { S, esc, save, openWin, closeWin } = ctx;
  const o = S.gc?.offers?.[0]; if (!o) return next && next();
  const [ttl, sub] = SRC_T[o.src] || SRC_T.test;
  const own = S.gc.own || {};
  const cards = o.list.map((e, i) => { const f = faceOf(e), lv = e.k === "c" ? own[e.id] || 0 : 0; return `<button class="gc-card ${f.g}" style="--gc:${GCOL[f.g]};animation-delay:${0.12 + i * 0.18}s" data-pick="${i}"><span class="gc-g">${esc(f.tag)}</span><span class="gc-ic">${f.ic}</span><span class="gc-n">${esc(f.n)}</span><span class="gc-d">${esc(f.d)}</span>${lv ? `<span class="gc-lv">${lv + 1}단계↑</span>` : e.k === "i" && IT.owned(S, e.id) && IT.BY[e.id].cat !== "cons" ? `<span class="gc-lv">조각</span>` : ""}</button>`; }).join("");
  openWin(`<h2>${esc(ttl)}${o.src === "year" && o.luck >= 0.35 ? `<span class="gc-luck">성적 보너스</span>` : ""}</h2>
    <div class="gc-h">${esc(sub)}. 같은 카드를 또 고르면 한 단계 강해져요(최대 3단계).${o.src === "year" ? " 올해 성적이 좋을수록 희귀 이상이 잘 나와요." : ""}${S.gc.offers.length > 1 ? ` 남은 카드 묶음 ${S.gc.offers.length - 1}개.` : ""}</div>${o.note ? `<div class="gc-res" style="margin:0 0 10px">💌 ${esc(o.note)}</div>` : ""}
    <div class="gc-grid">${cards}</div><div data-gcres></div>`, (w) => {
    w.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
      const r = GC.pick(S, 0, +b.dataset.pick); save();
      try { ctx.FX?.play("ok"); } catch (e) {}
      w.querySelectorAll("[data-pick]").forEach((x) => { x.disabled = true; if (x !== b) x.style.opacity = ".35"; });
      w.querySelector("[data-gcres]").innerHTML = `<div class="gc-res"><b>${esc(r.lines[0] || "")}</b>${r.lines.slice(1).map((l) => `<div>${esc(l)}</div>`).join("")}</div><button class="btn gold" style="width:100%;margin-top:10px;padding:12px" data-ok>${S.gc.offers.length ? "다음 카드 묶음" : "확인"}</button>`;
      w.querySelector("[data-ok]").onclick = () => { closeWin(); if (S.gc.offers.length) pickWin(ctx, next); else { ctx.render?.(); next && next(); } };
    });
  }, true, true);
}

// 광고 보고 무료 카드팩(12-05 ads.js). 보상이면 done(), 못 받으면 알림만(가방은 그대로 열려 있다)
async function adWin(ctx, done) {
  if (adUsed()) return; // 광고를 보는 사이 다른 데서 이미 받은 경우
  const r = await ADS.rewarded("freePack");
  if (r.ok) { if (r.via === "noAds") ctx.toast([], r.msg); return done(); }
  if (r.msg) ctx.toast([], r.msg);
}
function packOpen(ctx, free, back) {
  const { S, E, save, toast } = ctx;
  const res = GC.openPack(S, E.R(S), { free }, { creditRoom: E.creditRoom(S), addMoney: E.addMoney });
  if (!res.ok) { toast([], res.msg); return back(); }
  if (free) adMark();
  save(); pickWin(ctx, back);
}

// ───────── 가방(12-14 대표 승인: 나 화면 다섯째 칸 '가방') ─────────
// 칸 차례: 착용 중(생활·기념품) → 투잡 장비·세트 → 소모품(쓰기) → 최종 → 카드팩·조각. 나 화면 칸(bagTab)과 가방 창(bagWin, 시험 주소용)이 같은 몸통을 쓴다
// 아직 없는 장비·기념품·최종은 "???" 꼴(얻는 때를 미리 적지 않는다)
const UI_ST = { other: false, life: false, memo: false, sets: false, cards: false, home: false }; // 접기 상태(다시 그려도 유지, 저장 안 함)
const MYST = { gear: "투잡을 하다 보면 들이게 돼요", memo: "살다 보면 남는 물건이에요", final: "한 투잡을 끝까지 키운 사람에게 남는 물건이에요" };
function bagBody(ctx) {
  css();
  const { S, esc, won } = ctx; GC.ensure(S);
  const B = IT.bagInfo(S), g = S.gc, act = new Set(S.sj?.active || []), L = (c) => B.cats[c].list;
  const fold = (k, label, inner) => inner ? `<details class="tjx-bagmore" data-bagfold="${k}" ${UI_ST[k] ? "open" : ""}><summary>${label} ▾</summary><div class="bag-l">${inner}</div></details>` : "";
  const row = (x) => {
    const myst = !x.own && !x.cnt && (x.cat === "memo" || x.cat === "final" || (x.cat === "gear" && !B.gearOpen));
    const jn = x.job && !myst ? `${IT.jobN(x.job)} · ` : "";
    let right;
    if (x.cat === "cons") { const why = x.cnt ? IT.useWhy(S, x.id) : ""; right = x.cnt ? `<button data-use="${x.id}" ${why ? `disabled title="${esc(why)}"` : ""}>쓰기 ×${x.cnt}</button>` : x.price != null ? `<button data-buy="${x.id}">${won(x.price)}</button>` : `<em>선물·보상</em>`; }
    else if (x.own) right = x.slot ? (x.wn ? `<em>착용 중</em>` : `<em class="off">보관 중</em>`) : x.cat === "memo" ? `<em>집에 둠</em>` : `<em>갖고 있음</em>`; // 12-15 장비 칸: 칸이 있는 물건은 낀 것만 효과
    else if (myst) right = "";
    else right = x.price != null ? `<button data-buy="${x.id}">${won(x.price)}</button>` : "";
    const sub = myst ? MYST[x.cat] : x.cat === "cons" && x.cnt && IT.useWhy(S, x.id) ? `${x.d} · ${IT.useWhy(S, x.id)}` : x.cat === "life" && IT.BY[x.id]?.md ? IT.eqDesc(S, x.id) : x.d; // 12-15 낀 동안 효과가 있는 생활 물건은 사는 줄에도 '끼면 …'을 보인다(향수·전자책은 살 때 효과가 없어 줄이 비던 것)
    const icH = myst ? `<span class="ic">❔</span>` : IT.hasImg(x.id) || (x.own && x.cat !== "cons") ? `<span class="ic it-plate"${x.own && x.cat !== "cons" ? ` data-itbig="${x.id}"` : ""}>${pic(x.id, CAT_IC[x.cat])}</span>` : `<span class="ic">${CAT_IC[x.cat]}</span>`; // 12-15 그림 · 가진 것은 눌러 크게 보기
    return `<div class="bag-i ${x.own || x.cnt ? "" : "no"}">${icH}<div class="tx"><b>${myst ? "???" : esc(x.n)}</b><span>${esc(jn)}${esc(sub)}</span></div>${right}</div>`;
  };
  const sec = (t, sm, body) => `<div class="card bag-sec"><h3>${t}${sm ? ` <small>${sm}</small>` : ""}</h3>${body}</div>`;
  // 1) 12-15 사람 모양 장비 칸(대표 승인 시안): 내 몸 그림 둘레 칸 8개(장비는 ①②). 칸을 누르면 고르기 창(eqPick)
  const lifeBuy = L("life").filter((x) => !x.own && !(CAR.ON && x.id === "car")) /* 12-15 차는 탈것 칸의 차 상점에서 */, memoNo = L("memo").filter((x) => !x.own);
  const homeOwn = [...L("memo").filter((x) => x.own && !x.slot), ...L("life").filter((x) => x.own && !x.slot)];
  const eqN = IT.eqInfo(S).filter((c) => c.id).length;
  const s1 = sec("몸에 지닌 것", `${eqN}/${IT.SLOTS.length}칸`, `${eqPanel(ctx)}
    ${fold("home", `집에 둔 물건 ${homeOwn.length}개`, homeOwn.map(row).join(""))}${fold("life", `생활·자기계발 사기 ${lifeBuy.length}개`, lifeBuy.map(row).join(""))}${fold("memo", `아직 없는 기념품 ${memoNo.length}개`, memoNo.map(row).join(""))}`);
  // 2) 투잡 장비 · 세트
  const gear = L("gear").slice().sort((a, b) => (act.has(b.job) - act.has(a.job)) || (b.own - a.own));
  const gMine = gear.filter((x) => x.own || act.has(x.job)), gRest = gear.filter((x) => !(x.own || act.has(x.job)));
  const setsMine = B.sets.filter((x) => act.has(x.job) || x.have > 0), setsRest = B.sets.filter((x) => !(act.has(x.job) || x.have > 0));
  const setCell = (x) => `<div class="${x.on ? "on" : ""}"><b>${esc(x.jn)} · ${esc(x.n)}</b>${x.have}/${x.need} · ${esc(x.d)}${x.on ? " ✓" : ""}</div>`;
  const s2 = sec("투잡 장비 · 세트", `장비 ${B.cats.gear.have}/${B.cats.gear.all} · 세트 ${B.sets.filter((x) => x.on).length}/${B.sets.length}`,
    `${gMine.length ? `<div class="bag-l">${gMine.map(row).join("")}</div>` : `<div class="bag-mini">아직 가진 장비가 없어요.</div>`}${fold("other", `다른 투잡 장비 ${gRest.length}개`, gRest.map(row).join(""))}
    <div class="bag-mini" style="margin:10px 0 6px">한 투잡의 장비 2개를 장비 ①②에 함께 끼면 세트가 돼요.</div>${setsMine.length ? `<div class="bag-set">${setsMine.map(setCell).join("")}</div>` : ""}
    ${setsRest.length ? `<details class="tjx-bagmore" data-bagfold="sets" ${UI_ST.sets ? "open" : ""}><summary>다른 투잡 세트 ${setsRest.length}개 ▾</summary><div class="bag-set">${setsRest.map(setCell).join("")}</div></details>` : ""}`);
  // 3) 소모품
  const cons = L("cons").slice().sort((a, b) => (b.cnt > 0) - (a.cnt > 0));
  const s3 = sec("소모품", `${cons.reduce((a, x) => a + x.cnt, 0)}개 · 같은 것은 한 달에 하나`, `<div class="bag-l">${cons.map(row).join("")}</div>`);
  // 4) 최종: 가진 것 + 지금 하는 투잡의 것만
  const fin = L("final").filter((x) => x.own || (IT.F_JOBS[x.id] || []).some((k) => act.has(k)));
  const s4 = sec("최종", `${B.cats.final.have}/${B.cats.final.all}`, fin.length ? `<div class="bag-l">${fin.map(row).join("")}</div>` : `<div class="bag-mini">아직 없어요.</div>`);
  // 5) 카드팩 · 조각 · 성장 카드
  const pl = GC.packLeft(S), pp = GC.packPrice(S), ad = adUsed(), busy = g.offers.length > 0, my = GC.myCards(S);
  const cardRows = my.map((c) => `<div class="bag-i"><span class="ic" style="color:${GCOL[c.g]}">${{ c: "🎴", r: "💠", h: "🔮", l: "🌟" }[c.g]}</span><div class="tx"><b>${esc(c.n)} <span style="display:inline;color:${GCOL[c.g]}">${GC.GRADE[c.g]}${c.lv > 1 ? ` · ${c.lv}단계` : ""}</span></b><span>${esc(c.d)}${c.lv > 1 && c.m ? ` (효과 ${(1 + 0.25 * (c.lv - 1)).toFixed(2)}배)` : ""}</span></div></div>`).join("");
  const s5 = sec("카드팩 · 조각", `성장 카드 ${my.length} · 조각 ${g.shards}/${GC.SHARD_N}`,
    `${busy ? `<button class="btn gold" style="width:100%;padding:11px;margin-bottom:6px" data-gcpick>고를 카드가 ${g.offers.length}묶음 있어요</button>` : ""}
    <div class="bag-pack" style="margin-top:0"><b>카드팩</b> <span class="bag-mini">5장 중 1장</span>
      <div class="row2"><button data-pack ${pl <= 0 || busy ? "disabled" : ""}>${won(pp)} 사기 (올해 ${pl}/${GC.PACK.perYear})</button><button class="ad" data-adpack ${ad || busy ? "disabled" : ""}>${ad ? "오늘 무료 팩 받음" : owned("noAds") ? "무료 1팩 바로 받기" : "광고 보고 무료 1팩"}</button></div></div>
    <div class="bag-mini">연말 결산, 이벤트 조각 5개, 카드팩으로 모아요. 뽑힐 확률 일반 60% · 희귀 28% · 영웅 10% · 전설 2%.${g.guard ? ` 번아웃 막기 ${g.guard}번 남음.` : ""}</div>
    ${fold("cards", `내 성장 카드 ${my.length}장`, cardRows)}`);
  return `<div class="bag-top"><div><b>${B.total}/${B.totalAll}</b><span>모은 물건</span></div><div><b>${B.sets.filter((x) => x.on).length}/${B.sets.length}</b><span>세트</span></div><div><b>${cons.reduce((a, x) => a + x.cnt, 0)}</b><span>소모품</span></div></div>${s1}${s2}${s3}${s4}${s5}`;
}
// 12-15 아이템 그림: 빌드 목록(GEN.ITEM_IMG)에 있으면 그림, 없거나 못 불러오면 아이콘. 판 색 #2b1d36
const icOf = (id) => { const x = IT.BY[id]; return (x && CAT_IC[x.cat]) || "🎁"; };
function pic(id, fb = icOf(id)) { const src = IT.imgSrc(id); return src ? `<img class="it-img" src="${src}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${fb}'))">` : fb; }
// 크게 보기(대표 "큰 사진으로 볼 수 있고 인별그램은 자랑하기 가능하게"): 화보 창(.cine)과 같은 틀 · ✕·바깥 누르기·아래로 밀기로 닫기 · 좌우로 밀어 같은 목록의 다른 물건
//   아래 한 줄: 이름 · 효과 · 얻은 때(얻는 조건·예고 없음). 인별을 하는 판이면 '인별에 자랑하기'(insta.js itemBrag, 막히면 이유를 단추에)
function itemBig(ctx, id, list) {
  css(); const { S, esc, save, toast, E } = ctx; list = (list && list.length ? list : [id]).filter((k, i, a) => a.indexOf(k) === i); let i = Math.max(0, list.indexOf(id)), did = false;
  document.querySelector(".cine")?.remove(); const el = document.createElement("div"); el.className = "cine it-cine"; el.setAttribute("role", "dialog");
  const draw = () => {
    const k = list[i], inf = IT.bigInfo(S, k); if (!inf) return; const src = IT.bigSrc(k) || ((p) => (p ? `img/ig/${p}.webp` : null))(IGP.hasBrag("item:" + k) ? IGP.bragPic(S, "item:" + k) : null);
    const up = INS.upOn(S), why = up ? INS.itemBragWhy(S, k) : "";
    el.setAttribute("aria-label", inf.n);
    el.innerHTML = `${src ? `<div class="cimg cg" style="background-image:url(${src})"></div>` : `<div class="cemo">${icOf(k)}</div>`}<div class="cbar t"></div><div class="cbar b"></div>
      <div class="ctag">아이템${inf.state ? ` · ${esc(inf.state)}` : ""}</div>${list.length > 1 ? `<div class="it-n">${i + 1} / ${list.length}</div>` : ""}<button class="it-x" data-itx aria-label="닫기">✕</button>
      <div class="ccap">${inf.when ? `<span>${esc(inf.when)}</span>` : ""}<b>${esc(inf.n)}</b><p>${esc(inf.eff)}</p>${up ? `<button class="itb" data-itbrag ${why ? "disabled" : ""}>${why ? esc(why) : "인별에 자랑하기"}</button>` : ""}</div>`;
    el.querySelector("[data-itbrag]")?.addEventListener("click", (e) => { e.stopPropagation(); const r = INS.itemBrag(S, E.R(S), k); if (r.ok) { did = true; save(); try { ctx.FX?.play("ok"); } catch (er) {} } toast(r.lines || [], r.msg); draw(); });
  };
  const close = () => { if (!el.isConnected) return; el.classList.add("out"); setTimeout(() => { el.remove(); if (did) ctx.render?.(); }, 220); document.removeEventListener("keydown", key); };
  const go = (d) => { if (list.length < 2) return; i = (i + d + list.length) % list.length; draw(); };
  const key = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
  let t0 = null; el.addEventListener("touchstart", (e) => { const p = e.touches[0]; t0 = { x: p.clientX, y: p.clientY }; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (!t0) return; const p = e.changedTouches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y; t0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { el._sw = Date.now(); go(dx < 0 ? 1 : -1); } else if (dy > 70) { el._sw = Date.now(); close(); } });
  el.addEventListener("click", (e) => { if (Date.now() - (el._sw || 0) < 400) return; if (e.target.closest("[data-itbrag]")) return; close(); });
  document.addEventListener("keydown", key); draw(); document.body.appendChild(el); setTimeout(() => el.classList.add("ready"), 50);
}
// 12-15 차 상점(대표 "중고차는 연식 보고 싸게"): 20대 + 트레일러. 새 차 또는 1~8년 된 중고를 골라 산다. 지금 차는 남은 값의 90%로 보상 판매
//   끝나면 '첫 차 받는 날' 창(차마다 한 줄) → back(). 장면 '바꿀 때가 됐다'·카시트에서 바꾸기를 고르면 ui.js 가 이 창을 연다
export function carShop(ctx, back = () => {}, only = null) {
  css(); const { S, esc, openWin, closeWin, toast, save, E } = ctx; if (!CAR.ON) return back();
  const L = CAR.shopList(S).filter((c) => (only ? c.g === only : c.g !== "트레일러" || CAR.curId(S))), G = ["국산", "외제차", "슈퍼카", "트레일러"].filter((g) => L.some((c) => c.g === g));
  const cur = CAR.curId(S), trc = CAR.trId(S), opt = (c) => c.prices.map((x) => `<option value="${x.age}">${x.age ? `${x.age}년 된 중고${x.year ? `(${String(x.year).slice(-2)}년식)` : ""}` : c.g === "트레일러" ? "새것" : "새 차"} · ${x.price.toLocaleString()}만</option>`).join("");
  const row = (c) => `<div class="car-r"><span class="ic it-plate" data-itbig="${c.id}">${pic(c.id, c.ic)}</span><div><b>${esc(c.n)}</b>${c.own ? ` <em style="font-size:11px">타는 중</em>` : ""}<span class="f">${esc(c.feel)}</span><span class="p">${esc(c.plus)}${c.g !== "트레일러" ? (IT.carLocked(S) ? " · 순위 판에서는 행동력이 붙지 않아요" : " · 행동력 +1") : ""} · 1년 보험료 ${CAR.insOne(S, c.id).toLocaleString()}만${c.minus ? ` · <span class="m">${esc(c.minus)}</span>` : ""}</span></div>
    <div class="car-buy"><select data-carage="${c.id}" aria-label="${esc(c.n)} 연식">${opt(c)}</select><button class="btn" data-carbuy="${c.id}">사기</button></div></div>`;
  const own = cur || trc ? `<div class="car-own">${cur ? `지금 차 ${esc(CAR.CBY[cur].n)} · 지금 값 ${CAR.curValue(S).toLocaleString()}만(바꾸면 90% · 그냥 팔면 85%)` : ""}${cur && trc ? "<br>" : ""}${trc ? `트레일러 · 지금 값 ${CAR.trValue(S).toLocaleString()}만` : ""}</div>` : "";
  openWin(`<h2>🚗 ${only ? "트레일러" : "차 고르기"} <button class="x" data-close>✕</button></h2><div class="gc-h">현금 ${Math.round(S.cash).toLocaleString()}만 · 한 번에 한 대. 탈것 칸에 끼면 효과가 붙어요.</div>${own}
    ${G.map((g) => `<div class="car-g">${g}</div>${L.filter((c) => c.g === g).map(row).join("")}`).join("")}`, (w) => {
    w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { closeWin(); back(); });
    w.querySelectorAll("[data-itbig]").forEach((x) => x.onclick = (e) => { e.stopPropagation(); itemBig(ctx, x.dataset.itbig, [x.dataset.itbig]); });
    w.querySelectorAll("[data-carbuy]").forEach((b) => b.onclick = () => {
      const id = b.dataset.carbuy, age = +(w.querySelector(`[data-carage="${id}"]`)?.value || 0), r = E.buyCar(S, id, age);
      if (!r.ok) { toast([], r.msg); return; } save(); try { ctx.FX?.play("ok"); } catch (e) {} closeWin();
      openWin(`<h2>${esc(r.title)}</h2><div class="gc-h" style="font-size:15px;line-height:1.6">${esc(r.text || "")}</div><div class="bag-mini">${(r.lines || []).map(esc).join("<br>")}</div><button class="btn" style="width:100%;margin-top:12px;min-height:44px" data-close>확인</button>`, (w2) => w2.querySelectorAll("[data-close]").forEach((x) => x.onclick = () => { closeWin(); back(); }));
    });
  });
}
// 12-15 사람 모양 칸: 왼쪽 옷·손목·반지·향 · 가운데 지금 나이의 내 몸 그림(ui.js gcx meBody) · 오른쪽 장비 ①②·가방 속·품속 · 아래 탈것
function eqPanel(ctx) {
  const { S, esc } = ctx, by = Object.fromEntries(IT.eqInfo(S).map((c) => [c.k, c]));
  const cell = (k) => { const c = by[k]; return `<button class="eq-c${c.id ? " on" : ""}" data-eqslot="${k}" aria-label="${esc(c.n)} 칸">${c.id && IT.hasImg(c.id) ? `<i class="it-plate">${pic(c.id, c.ic)}</i>` : `<i>${c.id && IT.BY[c.id]?.ic ? IT.BY[c.id].ic : c.ic}</i>`}${c.id && IT.vehOf(c.id) && CAR.ON ? `<small class="eq-yr">${esc(CAR.yearTag(S, c.id))}</small>` : ""}<span><b>${esc(c.n)}</b><em>${c.x ? esc(c.x.n) : "비어 있음"}</em></span></button>`; };
  let src = null; try { src = ctx.meBody?.(); } catch (e) {}
  const on = IT.setsOn(S).map((j) => `<span>세트 ${esc(IT.SETS[j].n)}</span>`).join("");
  return `<div class="eq-wrap"><div class="eq-col">${["cloth", "wrist", "ring", "scent"].map(cell).join("")}</div><div class="eq-fig">${src ? `<img class="body" src="${src}" alt="나">` : `<div class="eq-ph">🧍</div>`}</div><div class="eq-col">${["gear1", "gear2", "bag", "pocket"].map(cell).join("")}</div></div><div class="eq-ride">${cell("ride")}${by.tow ? cell("tow") : ""}</div>${on ? `<div class="eq-set">${on}</div>` : ""}`;
}
// 고르기 창(아래에서 뜨는 창): 그 칸에 낄 수 있는 가진 물건 · 끼기 · 빼기. 행동력 없음. 끝나면 back()
function eqPick(ctx, k, back) {
  const { S, esc, openWin, closeWin, toast, save } = ctx, c = IT.SLOT_BY[k]; if (!c) return;
  const cur = IT.inCell(S, k), ok2 = c.gear ? (k === "gear1" ? "gear2" : "gear1") : null, other = ok2 ? IT.inCell(S, ok2) : null;
  const L = IT.candOf(S, k).slice().sort((a, b) => (b === cur) - (a === cur));
  const row = (id) => { const x = IT.BY[id]; return `<div class="bag-i"><span class="ic it-plate" data-itbig="${id}">${pic(id)}</span><div class="tx"><b>${esc(x.n)}</b><span>${esc(IT.eqDesc(S, id))}${id === other ? ` · ${esc(IT.SLOT_BY[ok2].n)} 칸에 낌` : ""}</span></div>${id === cur ? `<em>착용 중</em>` : `<button data-eqput="${id}">끼기</button>`}</div>`; };
  const done = (r) => { if (r.ok) { save(); try { ctx.FX?.play("ok"); } catch (e) {} } const ln = r.lines || []; toast(r.ok ? ln.slice(1) : [], r.ok && ln[0] ? ln[0] : r.msg); closeWin(); back(); };
  openWin(`<h2>${c.ic} ${esc(c.n)} <button class="x" data-close>✕</button></h2><div class="gc-h">낀 물건만 효과가 붙어요. 바꾸는 데 행동력은 들지 않아요.</div>
    ${L.length ? `<div class="bag-l">${L.map(row).join("")}</div>` : `<div class="bag-mini">이 칸에 낄 물건이 없어요.</div>`}
    ${cur ? `<button class="btn" style="width:100%;margin-top:10px;padding:11px;min-height:44px" data-equn>빼기</button>` : ""}
    ${CAR.ON && (k === "ride" || k === "tow") ? `<button class="btn" style="width:100%;margin-top:8px;padding:11px;min-height:44px" data-carshop>${k === "tow" ? "트레일러 보러 가기" : "차 보러 가기"}</button>${(k === "ride" ? CAR.curId(S) : CAR.trId(S)) ? `<button class="btn" style="width:100%;margin-top:8px;padding:11px;min-height:44px" data-carsell>팔기 · ${CAR.sellOf(S, k === "tow" ? "tow" : "car").toLocaleString()}만</button>` : ""}` : ""}`, (w) => {
    w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { closeWin(); back(); });
    w.querySelectorAll("[data-eqput]").forEach((b) => b.onclick = () => done(IT.equip(S, k, b.dataset.eqput)));
    w.querySelector("[data-equn]")?.addEventListener("click", () => done(IT.unequip(S, k)));
    w.querySelector("[data-carshop]")?.addEventListener("click", () => { closeWin(); carShop(ctx, back, k === "tow" ? "트레일러" : null); });
    w.querySelector("[data-carsell]")?.addEventListener("click", () => done(ctx.E.sellCar(S, k === "tow" ? "tow" : "car")));
    const L2 = [...w.querySelectorAll("[data-itbig]")].map((x) => x.dataset.itbig); w.querySelectorAll("[data-itbig]").forEach((x) => x.onclick = (e) => { e.stopPropagation(); itemBig(ctx, x.dataset.itbig, L2); });
  });
}
// root 안의 단추를 잇는다. redraw: 다시 그리기 · back: 카드 고르기가 끝난 뒤 돌아올 곳
export function bagBind(root, ctx, redraw, back = redraw) {
  if (!root) return;
  const { S, E, save, toast } = ctx;
  root.querySelectorAll("[data-bagfold]").forEach((d) => d.addEventListener("toggle", () => { UI_ST[d.dataset.bagfold] = d.open; }));
  root.querySelectorAll("[data-eqslot]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); eqPick(ctx, b.dataset.eqslot, back); }); // 12-15 장비 칸
  { const L = [...root.querySelectorAll("[data-itbig]")].map((x) => x.dataset.itbig); root.querySelectorAll("[data-itbig]").forEach((x) => x.onclick = (e) => { e.stopPropagation(); itemBig(ctx, x.dataset.itbig, L); }); } // 12-15 크게 보기
  root.querySelectorAll("[data-buy]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); const r = E.buyItem(S, b.dataset.buy); toast(r.lines || [], r.msg); if (r.ok) save(); redraw(); });
  root.querySelectorAll("[data-use]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); const r = IT.use(S, b.dataset.use); toast(r.lines || [], r.msg); if (r.ok) { if (S.gc.shards >= GC.SHARD_N) GC.addShard(S, E.R(S), 0); save(); } redraw(); });
  root.querySelector("[data-pack]")?.addEventListener("click", (e) => { e.stopPropagation(); packOpen(ctx, false, back); });
  root.querySelector("[data-adpack]")?.addEventListener("click", (e) => { e.stopPropagation(); adWin(ctx, () => packOpen(ctx, true, back)); });
  root.querySelector("[data-gcpick]")?.addEventListener("click", (e) => { e.stopPropagation(); pickWin(ctx, back); });
}
// 나 화면 '가방' 칸(ui.js pgMe 가 넣고, bind 뒤에 bagBind 를 부른다)
export function bagTab(ctx) { return `<div data-bagpane>${bagBody(ctx)}</div>`; }
// 가방 창(시험 주소 #auto…-gcbag 용. 게임 안 입구는 나 화면 '가방' 칸)
export function bagWin(ctx) {
  const { openWin, closeWin } = ctx;
  const draw = () => `<h2>가방 <button class="x" data-close>✕</button></h2>${bagBody(ctx)}`;
  const bind = (w) => { w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { closeWin(); ctx.render?.(); }); bagBind(w, ctx, () => re(w), () => bagWin(ctx)); };
  const re = (w) => { const win = w.querySelector(".win") || w; const st = win.scrollTop; win.innerHTML = draw(); bind(w); win.scrollTop = st; };
  openWin(draw(), bind);
}
