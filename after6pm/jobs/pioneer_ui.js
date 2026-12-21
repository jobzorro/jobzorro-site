// 취미 개척 보드(12-17 1묶음). 발굴(카드 셋 · 다니던 취미) → 창조(이름 · 어디서·누구랑·분위기) → 등급 보드(입문자 → 1호 전문가).
// 실력·이름값은 숫자를 숨기고 막대와 칸 이름만 보인다. 등급이 오르면 칸이 새로 나온다(club_ui.js 단계 보드 꼴). 클래스 이름은 a6pn- 로 시작한다(사이트 공통 CSS와 안 겹치게)
// 시험 주소: #auto18-pioneer(-pnst0~5 그 등급 · -pnul 해금 장면부터 · -pnmake 이름 짓기 화면 · -pnhb_<취미> · -pnold 다니던 취미 길 · -pnev_<사건 id> 그 사건 장면 · 4묶음 -pnmix · -pnmixmore · -pnmixed)
import * as PN from "../engine/jobs/pioneer.js";
import * as P3U from "./pioneer3_ui.js"; /* 12-17 3묶음: 나만의 기술 · 첫 세 명 · 관심 회원 */
import * as P4U from "./pioneer4_ui.js"; /* 12-18 4묶음: 섞은 일 카드 · 화보 배경 · 시험 주소 -pnmix */
import { runAll } from "./petsit_ui.js"; /* 12-21 '한 번에' 단추(하나씩 누를 때와 같은 길) */
import * as P2 from "../engine/jobs/pioneer2.js"; /* 12-21 두 번째 모임 한 달 횟수 */
import * as P2U from "./pioneer2_ui.js"; /* 12-17 2묶음: 모임 탭 · 유행 · 비슷한 모임 · 유명인 · 운영진 · 두 번째 모임 */

let MK = null, DEMO = false, UL = null; // MK: 창조 화면에서 고른 것(저장하지 않는다)
function css() {
  if (typeof document === "undefined" || document.getElementById("a6pn-css")) return;
  const st = document.createElement("style"); st.id = "a6pn-css";
  st.textContent = `.a6pn-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;vertical-align:middle}
.a6pn-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6pn-items{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12.5px;color:var(--muted)}.a6pn-items b.ok{color:var(--green)}
.a6pn-card{display:block;width:100%;text-align:left;margin-top:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:inherit}
.a6pn-card .a6pn-ic{font-size:26px;float:left;margin:0 10px 4px 0;line-height:1}.a6pn-card b{font-size:15px}
.a6pn-old{display:inline-block;margin:6px 6px 0 0;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font-size:13px}
.a6pn-grp{margin-top:10px}.a6pn-grp .k{font-size:12.5px;color:var(--muted);margin-bottom:4px}
.a6pn-chips{display:flex;flex-wrap:wrap;gap:6px}.a6pn-chips button{padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font-size:13px;text-align:left;max-width:100%}
.a6pn-chips button.on{border-color:var(--gold);background:rgba(255,196,80,.14)}.a6pn-chips button i{display:block;font-style:normal;font-size:11.5px;color:var(--muted)}
.a6pn-name{width:100%;box-sizing:border-box;font-size:17px;font-weight:800;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:inherit}
.a6pn-pv{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:10px}.a6pn-pv div{background:var(--panel2);border-radius:8px;padding:6px 4px;text-align:center;font-size:12px}.a6pn-pv b{display:block;font-size:13.5px}
.a6pn-bar{position:relative;height:12px;border-radius:999px;background:var(--panel2);overflow:hidden;margin-top:4px}.a6pn-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
.a6pn-bar s{position:absolute;top:0;bottom:0;width:2px;background:rgba(0,0,0,.35)}
.a6pn-cells{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:3px}.a6pn-cells span.on{color:var(--gold);font-weight:800}
.a6pn-wk{display:flex;gap:6px;margin-top:6px}.a6pn-wk i{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;border:1px dashed var(--line);color:var(--muted)}.a6pn-wk i.on{border-style:solid;background:var(--green);color:#08110a;font-weight:900}
.a6pn-ppl{display:flex;flex-wrap:wrap;gap:3px;margin-top:6px}.a6pn-ppl i{width:9px;height:9px;border-radius:50%;background:var(--gold)}.a6pn-ppl i.x{background:var(--panel2)}
.a6pn-rc{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:8px}.a6pn-rc button{text-align:left;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:inherit;font-size:13px}.a6pn-rc button i{display:block;font-style:normal;font-size:11.5px;color:var(--muted);margin-top:2px}.a6pn-rc button.used{border-color:var(--green)}
.a6pn-dev{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.a6pn-dev button{padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font-size:12.5px;text-align:left}.a6pn-dev button.on{border-color:var(--green);color:var(--green)}
.a6pn-tree{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.a6pn-tree.one{grid-template-columns:1fr}.a6pn-col .h{font-size:12.5px;font-weight:800;margin-bottom:4px}
.a6pn-cell{border-radius:10px;padding:6px 7px;margin-bottom:5px;font-size:12px;border:1px dashed var(--line);color:var(--muted);min-height:40px}.a6pn-cell b{display:block;font-size:12.5px}
.a6pn-cell.on{border:1px solid var(--green);background:rgba(80,200,120,.10);color:inherit}.a6pn-cell.nx{border:1px solid var(--gold)}.a6pn-cell i{font-style:normal;display:block;margin-top:2px;font-size:11.5px;color:var(--muted)}
.a6pn-op{display:flex;gap:8px;align-items:flex-start;margin-top:6px;padding:7px 9px;border-radius:10px;background:var(--panel2);font-size:13px}.a6pn-op .q{flex:1}.a6pn-op .q i{display:block;font-style:normal;font-size:11.5px;color:var(--muted)}
.a6pn-op button{flex:none;padding:5px 9px;border-radius:9px;border:1px solid var(--gold);background:transparent;color:inherit;font-size:12px}
.a6pn-bars{display:flex;align-items:flex-end;gap:3px;height:44px;margin-top:8px}.a6pn-bars i{flex:1;min-width:0;border-radius:3px 3px 0 0;background:var(--green)}.a6pn-bars i.neg{background:var(--red)}`;
  document.head.appendChild(st);
}
// 막대: 숫자 없이 칸 이름만
function bar(v, C, col) {
  const cur = PN.cellOf(C, v);
  return `<div class="a6pn-bar"><i style="width:${Math.max(2, Math.min(100, v))}%;background:${col}"></i>${C.slice(1).map(([a]) => `<s style="left:${a}%"></s>`).join("")}</div><div class="a6pn-cells">${C.map(([, n]) => `<span class="${n === cur ? "on" : ""}">${n}</span>`).join("")}</div>`;
}
function demoApply(c) {
  const h = (typeof location !== "undefined" && location.hash) || "", S = c.S, T = S.pioneer;
  S.storyQ = []; if (S.gc?.offers) S.gc.offers = []; /* 12-17 시험 주소: 시작 이야기·연말 카드 창이 보드를 덮지 않게 */
  const hk = (/-pnhb_([a-z]+)/.exec(h) || [])[1], old = /-pnold\b/.test(h);
  if (old) { for (const k of ["wine", "book"]) { S.hb.cnt[k] = Math.max(S.hb.cnt[k] || 0, 8); if (!S.hb.joined.includes(k) && S.hb.joined.length < 2) S.hb.joined.push(k); } }
  if (/-pnst0\b/.test(h)) { T.groups[0] = { ...T.groups[0], hb: null, old: null, made: false, nm: "", way: null }; T.g = 0; T.stg = { sg: 0, sn: 0 }; T.cand = null; PN.cards(S); return; }
  T.groups[0] = { ...T.groups[0], hb: null, old: null, made: false, nm: "", way: null, fans: 0, fresh: 0, meets: 0 }; T.g = 0; T.stg = { sg: 0, sn: 0 };
  const key = old ? "old:" + (PN.oldCards(S)[0] || "wine") : hk && PN.HOBS[hk] ? hk : null; if (key && !old && !PN.cards(S).includes(key)) T.cand = [key, ...PN.cards(S).filter((x) => x !== key)].slice(0, 3);
  if (/-pnmake\b/.test(h)) { PN.demo(S, 0, false, key || undefined); return; }
  const g = +((/-pnst([1-5])/.exec(h) || [])[1] || 3); UL = PN.demo(S, g, /-pnul\b/.test(h), key || undefined);
  const sc2 = c.D.PN2_ON ? P2U.demo(c, h) : null; /* 2묶음 시험(-pnboom · -pncp · -pnce · -pnrole · -pntwo …). 사건 글의 운영진 이름이 채워지게 사건보다 먼저 */
  const sc3 = c.D.PN3_ON ? P3U.demo(c, h) : null; /* 3묶음 시험(-pnfan · -pnfanknown · -pnextrole · -pnf3 · -pnlove · -pnfate_* · -pntech) */
  if (sc3 && !UL) UL = sc3;
  const sc4 = c.D.PN4_ON ? P4U.demo(c, h) : null; /* 4묶음 시험(-pnmix 10년 섞기 · -pnmixmore 다른 투잡 · -pnmixed 섞은 뒤) */
  if (sc4 && !UL) UL = sc4;
  const ev = (/-pnev_([a-z0-9_]+?)(?:-|$)/.exec(h) || [])[1]; if (ev && !UL) UL = PN.evScene(S, ev); /* 사건 장면 시험(-pnev_kicked 등) */
  if (sc2 && !UL) UL = sc2;
}
// ── 12-21 재미 손질 B-1: 이번 달 남은 모임을 한 번에 연다(첫 모임 "" · 두 번째 모임 "1"). 한 번 열 때와 똑같이 행동력·스태미너를 쓰고, 모자라면 되는 만큼만
const meetLeft = (c, arg) => { const S = c.S, T = S.pioneer; if (arg) { const g = T.groups?.[1]; return g?.made ? Math.max(0, (P2.P2B?.two?.meets || 0) - (g.meetM || 0)) : 0; } return Math.max(0, PN.meetsOf(S) - (T.meetM || 0)); };
export function meetAllBtn(c, arg) { const n = meetLeft(c, arg); if (n < 2 || c.E.canAct(c.S, "pn_meet", arg || undefined)) return ""; return `<div class="row" style="justify-content:flex-end;margin:-4px 0 8px"><button class="btn sm gold" data-pnall="${arg}">이번 달 모임 ${n}번 다 열기 ⚡${n}</button></div>`; }
export function meetAll(c, arg) { const S = c.S, T = S.pioneer, cnt = () => (arg ? T.groups?.[1]?.meetM || 0 : T.meetM || 0);
  runAll(c, "pn_meet", () => (meetLeft(c, arg) > 0 ? { a: arg || undefined } : null), cnt, (n) => `모임 ${n}번을 한 번에 열었어요`); }

export default {
  key: "pioneer", ic: "spark", bg: "studio", sjBg: "studio", fullBg: "studio",
  icons: { pn_up: "spark", pn_find: "search", pn_make: "pen", pn_meet: "users", pn_recruit: "mega", pn_practice: "wrench", pn_study: "book", pn_log: "cam", pn_fee: "coin", pn_class: "msg", pn_course: "book", pn_biz: "brief", pn_media: "video", pn_invest: "bld", pn_open2: "users", pn_make2: "pen", pn_close2: "users", pn_role: "users", pn_pay: "coin", pn_thanks: "msg" },
  tile: (S) => { const g = PN.grp(S); return !g?.hb ? "취미 고르기 전" : !g.made ? "이름 짓기 전" : `${PN.GR[S.pioneer.g || 1]} · ${g.fans}명`; },
  side: (S) => { const g = PN.grp(S); return g?.made ? `「${g.nm}」 ${PN.GR[S.pioneer.g || 1]}` : "취미 개척"; },
  quick: (S) => { const g = PN.grp(S), T = S.pioneer; if (!g?.made) return null; if (T.meetM < PN.PN_BAL.meets) return "pn_meet"; return T.g >= 3 && T.Q >= 1 ? "pn_class" : "pn_practice"; },
  cine: { pn_p3: ["studio", "취미 개척"], pn_p10: ["studio", "취미 개척"], pn_p30: ["studio", "취미 개척"], pn_p100: ["studio", "취미 개척"], ...P4U.CINE }, /* 12-18 4묶음 화보: 단계 넷 · 유행 · 유명인 · 섞기 · 엔딩 넷 */
  auto(c) { DEMO = false; },
  page(c) {
    css(); P2U.css(); P3U.css();
    if (typeof location !== "undefined" && /^#auto\d+.*[-_]pioneer\b/.test(location.hash || "") && !DEMO) { DEMO = true; demoApply(c); }
    const { S, esc, boardHead } = c, T = S.pioneer, g = PN.grp(S);
    if (!g?.hb) return boardHead("pioneer") + findCard(c);
    if (!g.made) return boardHead("pioneer") + makeCard(c);
    return board(c);
  },
  bind(c) {
    if (typeof document === "undefined") return;
    c.q("[data-pnway]", (el) => { const [k, v] = el.dataset.pnway.split(":"); MK[k] = v; c.render(); });
    const inp = document.querySelector("[data-pnname]"); if (inp) inp.addEventListener("input", () => { MK.nm = inp.value; const n = PN.cleanName(inp.value).length, w = document.querySelector("[data-pnlen]"); if (w) w.textContent = `${n}/12`; });
    c.q("[data-pnmake]", () => { const nm = PN.cleanName(MK.nm); if (nm.length < 2) return c.toast(["이름은 2~12자로 지어요"], ""); c.doAct("pn_make", `${MK.w}|${MK.p}|${MK.m}|${nm}`); });
    P2U.bind(c);
    c.q("[data-pnall]", (el) => meetAll(c, el.dataset.pnall || "")); /* 12-21 이번 달 모임 한 번에 */
    c.q("[data-pndisc]", () => { if (c.E.openScene) { c.E.openScene(c.S, PN.discScene(c.S)); c.render(); } });
    document.querySelectorAll("[data-pnnew]").forEach((el) => el.addEventListener("pointerdown", () => { PN.stageSeen(c.S, el.dataset.pnnew); el.querySelector(".a6pn-new")?.remove(); c.save(); }, { once: true }));
    if (UL && c.E.openScene) { const sc = UL; UL = null; c.E.openScene(c.S, sc); setTimeout(() => c.render(), 0); }
  },
};
// 내가 만든 세상: 업그레이드 나무(칸이 하나씩 채워진다 · 칸마다 한 줄 이야기) + 회원 의견 카드(골라 반영하면 그 갈래가 한 칸 자란다)
function world(c) {
  const { S, esc, won } = c, T = S.pioneer, TR = PN.treeOf(S), ks = Object.keys(TR), G = Math.max(1, T.g || 1), ops = T.ops || [];
  const col = (b) => { const n = PN.upN(S, b); return `<div class="a6pn-col"><div class="h">${PN.BR[b].ic} ${esc(PN.BR[b].n)}</div>${TR[b].map(([nm, st], i) => i < n ? `<div class="a6pn-cell on"><b>${esc(nm)}</b><i>${esc(st)}</i></div>` : i === n ? `<div class="a6pn-cell nx"><b>${esc(nm)}</b><i>${G < i + 1 ? "지금 등급에서는 여기까지" : ops.some((o) => o.b === b) ? `의견 있음 · ${won(PN.upCost(S, b))}` : "이 갈래 의견을 기다리는 중"}</i></div>` : "" /* 12-19 아직 먼 칸은 이름도 보여 주지 않는다 */).join("")}</div>`; };
  const opR = (o, i) => { const why = c.E.canAct(S, "pn_up", o.b); return `<div class="a6pn-op"><div class="q">"${esc(o.tx)}"<i>${esc(o.who)} · ${PN.BR[o.b].ic} ${esc(PN.BR[o.b].n)}</i></div><button data-act="pn_up" data-arg="${o.b}" ${why ? `data-why="${esc(why)}" style="opacity:.5"` : ""}>반영 ⚡1</button></div>`; };
  const done = ks.reduce((a, b) => a + PN.upN(S, b), 0), all = ks.reduce((a, b) => a + TR[b].length, 0);
  return `<div class="card"><div class="row"><b>내가 만든 세상</b><span class="grow"></span><span class="tiny muted">${done}/${all}칸</span></div>
    <div class="tiny muted">회원 의견을 반영할 때마다 한 칸씩 자라요. 너무 빨리 하면 돈이 마르고, 너무 미루면 회원들이 지루해해요.</div>
    <div class="a6pn-tree ${ks.length === 1 ? "one" : ""}">${ks.map(col).join("")}</div>
    ${ops.length ? `<div class="sec" style="margin-top:8px">회원 의견 ${ops.length}장${ops.length >= 3 ? ' <span class="tag red" style="font-size:11px">쌓이는 중</span>' : ""}</div>${ops.map(opR).join("")}` : `<div class="tiny muted" style="margin-top:6px">모임을 열면 회원 의견이 들어와요.</div>`}</div>`;
}
// 발굴: 카드 셋 + 다니던 취미
function findCard(c) {
  const { S, esc } = c, ks = PN.cards(S), olds = PN.oldCards(S);
  const card = (k) => { const H = PN.HOBS[k]; return `<button class="a6pn-card" data-act="pn_find" data-arg="${k}"><span class="a6pn-ic">${H.ic}</span><b>${esc(H.n)}</b> <span class="tag">${esc(H.tag)}</span><div class="small" style="margin-top:3px">"${esc(H.line)}"</div><div class="tiny" style="margin-top:3px;clear:both"><span class="good">강점</span> ${esc(H.pro)} · <span class="bad">약점</span> ${esc(H.con)}</div></button>`; };
  return `<div class="card"><h3>취미 개척 <small>무엇을 개척할까</small></h3><div class="small">${esc(PN.discText(S))}</div>
    <div class="tiny muted" style="margin-top:6px">세상에 없던 취미를 내가 만든다. 처음엔 재료값도 안 나온다. 실력과 이름이 쌓이면 클래스·키트·워크숍이 붙는다.</div>${ks.map(card).join("")}
    ${olds.length ? `<div class="sec" style="margin-top:12px">다니던 취미로 하기</div><div class="tiny muted">다들 아는 취미라 사람은 덜 막막하다. 대신 값을 올리기 어렵다.</div>${olds.map((k) => `<button class="a6pn-old" data-act="pn_find" data-arg="old:${k}">🎟️ ${esc(c.D.HOBBIES[k].n)}</button>`).join("")}` : ""}</div>`;
}
// 창조: 이름 + 방식 셋 + 미리 보기
function makeCard(c) {
  const { S, esc } = c, g = PN.grp(S), H = PN.hobOf(g);
  if (!MK || MK.hb !== g.hb) { const L = H.like || { w: "cafe", p: "work", m: "play" }; MK = { hb: g.hb, w: L.w, p: L.p, m: L.m, nm: g.nm || "" }; }
  const grp = (k) => `<div class="a6pn-grp"><div class="k">${PN.WAYS[k].n}</div><div class="a6pn-chips">${Object.entries(PN.WAYS[k].L).map(([v, x]) => `<button class="${MK[k] === v ? "on" : ""}" data-pnway="${k}:${v}">${esc(x.n)}${H.like?.[k] === v ? " ✨" : ""}<i>${esc(x.d)}</i></button>`).join("")}</div></div>`;
  const P = PN.preview(g.hb, !!g.old, MK);
  const ph = g.old ? H.n : { vibe: "퇴근코딩단", scent: "향 한 방울 클럽", boulder: "계단 탐험대", bgmake: "보드 공방", zine: "우리 동네 한 장", brew: "부엌 양조장", impro: "회의실 밖 무대", plant: "잎 한 장 교환소" }[g.hb] || "";
  return `<div class="card"><h3>${H.ic} ${esc(H.n)} <small>이름 짓기</small></h3><div class="small">${g.old ? "다니던 취미로 모임을 연다. 모임 이름부터 정하자." : "아직 세상에 이름이 없는 취미다. 이름은 내가 짓는다."}</div>
    <div class="row" style="margin-top:10px;gap:8px;align-items:center"><input class="a6pn-name grow" data-pnname maxlength="12" placeholder="${esc(ph)}" value="${esc(MK.nm)}"><span class="tiny muted" data-pnlen>${PN.cleanName(MK.nm).length}/12</span></div>
    ${grp("w")}${grp("p")}${grp("m")}
    ${P ? `<div class="a6pn-pv"><div>모이는 사람<b>${P.ppl}</b></div><div>참가비<b>${P.money}</b></div><div>실력 크는 속도<b>${P.skill}</b></div><div>이름 나는 속도<b>${P.fame}</b></div></div><div class="tiny muted" style="margin-top:4px">${H.like ? "✨ 표시는 이 취미와 잘 맞는 방식 · " : ""}${esc(P.fit)}</div>` : ""}
    <button class="btn gold" style="width:100%;margin-top:12px" data-pnmake>이 이름으로 시작 <span class="tiny">⚡1</span></button></div>`;
}
function board(c) {
  const { S, esc, won, boardHead, actRow, meter } = c, T = S.pioneer, g = PN.grp(S), H = PN.hobOf(g), W = PN.WAYS, N = PN.stageNext(S), G = Math.max(1, N.g), L = T.last;
  const nw = (k) => (N.nw[k] ? ` <span class="a6pn-new">새로</span>` : ""), at = (k) => (N.nw[k] ? ` data-pnnew="${k}"` : "");
  const old = !!g.old, offCo = !!(S.co?.quit || S.co?.fired);
  const head = `<div class="card"><h3>「${esc(g.nm)}」 <small>${G}단계 · ${esc(PN.GR[G])}</small></h3>
    <div class="row wrap" style="gap:4px;margin-top:2px"><span class="tag">${H.ic} ${esc(H.n)}</span><span class="tag">${esc(W.w.L[g.way.w].n)}</span><span class="tag">${esc(W.p.L[g.way.p].n)}</span><span class="tag">${esc(W.m.L[g.way.m].n)}</span>${old ? `<span class="tag ${offCo ? "good" : "gold"}">${offCo ? "본업" : "다니던 취미"}</span>` : ""}</div>
    <div class="small" style="margin-top:10px"><b>실력</b></div>${bar(T.skill, PN.SKILL_CELLS, "var(--green)")}
    <div class="small" style="margin-top:8px"><b>이름값</b></div>${bar(T.fame, PN.FAME_CELLS, "var(--gold)")}
    ${old && !offCo ? `<div class="tiny muted" style="margin-top:8px">다들 아는 취미라 저녁 부업으로는 값을 거의 못 받아요.</div>` : ""}</div>`;
  // 모임: 이번 달 네 번 · 모이는 사람
  const nextP = PN.PEOPLE_AT.find((x) => x > g.fans), shown = Math.min(60, Math.max(nextP || g.fans, g.fans));
  const MW = PN.meetsOf(S), meet = `<div class="card"><div class="row"><b>이번 주 모임</b><span class="grow"></span><span class="tiny muted">한 달 ${MW === 4 ? "네 번" : MW + "번"}</span></div>
    <div class="a6pn-wk">${Array.from({ length: MW }, (_, i) => i).map((i) => `<i class="${i < T.meetM ? "on" : ""}">${i < T.meetM ? "✓" : i + 1}</i>`).join("")}</div>
    <div class="row" style="margin-top:10px"><b>모이는 사람 ${g.fans}명</b><span class="grow"></span><span class="tiny muted">${nextP ? `${nextP}명까지 ${nextP - g.fans}명` : "백 명을 넘었다"}</span></div>
    <div class="a6pn-ppl">${Array.from({ length: shown }, (_, i) => `<i class="${i < g.fans ? "" : "x"}"></i>`).join("")}${g.fans > 60 ? `<span class="tiny muted">+${g.fans - 60}</span>` : ""}</div>
    <div class="tiny muted" style="margin-top:4px">관심 보인 사람 ${g.fresh}명${L ? ` · 지난달 남은 사람 +${L.inN} · 나간 사람 −${L.outN}` : ""}</div></div>${actRow("pn_meet")}${meetAllBtn(c, "")}`;
  // 모집 카드
  const used = T.rcT === S.t;
  const rc = `<div class="card"><div class="row"><b>사람 모으기</b><span class="grow"></span><span class="tiny ${used ? "good" : "muted"}">${used ? `이번 달: ${esc(PN.RECRUIT[T.rcLast]?.n || "")} ✓` : "한 달에 카드 하나 ⚡1"}</span></div>
    <div class="a6pn-rc">${Object.entries(PN.RECRUIT).map(([k, x]) => { const why = c.E.canAct(S, "pn_recruit", k); return `<button class="${used && T.rcLast === k ? "used" : ""}" data-act="pn_recruit" data-arg="${k}" ${why ? `data-why="${esc(why)}" style="opacity:.5"` : ""}>${x.ic} <b>${esc(x.n)}</b><i>${esc(why && !used ? why : x.d)}</i></button>`; }).join("")}</div></div>`;
  const grow = `<div class="sec" style="margin:10px 2px 0">실력 키우기</div>${actRow("pn_practice")}${actRow("pn_study")}${actRow("pn_log")}`;
  // 2단계: 장부 · 참가비 · 소품
  const fee = PN.feeOf(S), mat = PN.matOf(S);
  const ledger = G >= 2 ? `<div class="card"${at("fee")}><div class="kv"><div><div class="k">참가비(한 명)</div><div class="v">${won(fee)}</div></div><div><div class="k">재료·자리(한 명)</div><div class="v bad">${won(mat) === won(0) ? "거의 없음" : won(mat)}</div></div><div><div class="k">지난달 남은 돈</div><div class="v ${L && L.profit < 0 ? "bad" : "good"}">${L ? won(L.profit) : "-"}</div></div></div>
    <div class="row" style="margin-top:8px;gap:6px"><span class="small grow">참가비 단계${nw("fee")} <b>${(g.fi || 0) + 1}/3</b></span><button class="btn sm" data-act="pn_fee" data-arg="down">내리기</button><button class="btn sm" data-act="pn_fee" data-arg="up">올리기</button></div>
    ${G === 2 && (S.ng?.n || 1) <= 1 /* 12-22 1회차만 */ ? `<div class="tiny muted" style="margin-top:4px"${at("taste")}>맛보기 체험${nw("taste")}: 모임이 끝나면 몇 명이 한 명 ${won(PN.tastePx(S))}씩 내고 따로 배워 가요${T.tasteN ? ` · 지금까지 ${T.tasteN}명` : ""}</div>` : ""}
    <div class="tiny muted" style="margin-top:4px"${at("goods")}>소품 판매${nw("goods")}: 모이는 사람이 많을수록 조금씩 팔려요</div></div>`
    : `<div class="tiny muted" style="margin:6px 2px 0">참가비 ${won(fee)} · 재료·자리 ${won(mat)} · 지난달 남은 돈 <b class="${L && L.profit < 0 ? "bad" : ""}">${L ? won(L.profit) : "-"}</b></div>`;
  // 3단계: 클래스 · 사업 장치
  const cls = G >= 3 ? `<div class="card"${at("one")}><div class="row"><b>클래스${nw("one")}${nw("course")}</b><span class="grow"></span><span class="tiny">문의 <b>${Math.floor(T.Q)}명</b></span></div>
    <div class="tiny muted">원데이 한 명 ${won(PN.clsPrice(S))} · 한 번에 ${PN.clsSize(S)}명까지 · 수강생 누적 ${Math.floor(T.studs)}명</div></div>${actRow("pn_class")}${actRow("pn_course")}
    <div class="card"${at("dev")}><b>사업 장치${nw("dev")}</b><div class="a6pn-dev">${Object.entries(PN.DEV).map(([k, x]) => T.dev[k] ? `<button class="on" disabled>✓ ${esc(x.n)}</button>` : `<button data-act="pn_invest" data-arg="${k}">${esc(x.n)} <span class="tiny muted">${won(Math.round((x.cost + (x.dep || 0)) * c.SYN.pi(S)))}${x.rent ? ` · 월 ${won(Math.round(x.rent * c.SYN.pi(S)))}` : ""}</span><br><span class="tiny muted">${esc(x.d)}</span></button>`).join("")}</div></div>` : "";
  // 4단계: 키트 · 수료증 · 워크숍
  const biz = G >= 4 ? `<div class="card"${at("biz")}><div class="row"><b>키트 · 워크숍${nw("kit")}${nw("biz")}</b><span class="grow"></span><span class="tiny">회사 문의 <b>${Math.floor(T.wsQ)}건</b></span></div>
    <div class="tiny muted"${at("cert")}>나만의 키트가 달마다 팔려요 · 수료증으로${nw("cert")} 정규 과정 값 +15% · 워크숍 하루 ${won(PN.wsFee(S))}</div></div>${actRow("pn_biz")}` : "";
  const media = G >= 5 ? `<div class="card"${at("media")}><b>책·영상 · 자문${nw("media")}${nw("adv")}</b><div class="tiny muted">${T.bookOut ? "첫 책이 나왔다 · 인세가 달마다" : `원고 ${Math.min(PN.PN_BAL.book.need, Math.floor(T.bookP))}/${PN.PN_BAL.book.need}`} · 이름값이 높을수록 자문료</div></div>${actRow("pn_media")}` : "";
  const h = (T.hist || []).slice(-12), hm = Math.max(1, ...h.map((x) => Math.abs(x)));
  const hist = T.months >= 6 ? `<div class="card"><b>최근 ${h.length}달 남은 돈</b><div class="a6pn-bars">${h.map((x) => `<i class="${x < 0 ? "neg" : ""}" style="height:${Math.max(4, Math.round(Math.abs(x) / hm * 100))}%"></i>`).join("")}</div></div>` : "";
  const NX = N.next, nextS = NX ? `<div class="card"><h3>다음 등급: ${esc(NX.name)} <small>지금 ${esc(PN.GR[G])}</small></h3>${meter(NX.pct, 100, "var(--gold)")}<div class="a6pn-items">${NX.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.ok ? "✓" : x.now || "…"}</b></span>`).join("")}</div></div>` : "";
  if (P2U.tabs(c) && P2U.tab() === 1) return `${boardHead("pioneer")}${P2U.tabs(c)}${P2U.board2({ ...c, meetAllBtn })}`; /* 12-21 두 번째 모임에도 한 번에 단추 */ /* 2묶음: 두 번째 모임 탭 */
  return `${boardHead("pioneer")}${P2U.tabs(c)}${head}${P4U.mixCard(c)}${P2U.cardsTop(c)}${meet}${world(c)}${rc}${grow}${P3U.tech(c)}${ledger}${cls}${biz}${media}${hist}${P2U.cardsLow(c)}${P3U.people(c)}${nextS}`;
}
