// 12-15 타로 상담 주제 RPG 화면(숨김 스위치 TR_RPG_ON, 주소 꼬리 -trrpg). 끈 판은 tarot_ui.js 가 이 파일 함수를 부르지 않는다.
// 새 카드는 '주제' 하나(접힌 카드, 위 3줄). 나머지는 기존 카드 안에 한 줄씩. 클래스는 trr- 로 시작(사이트 공통과 겹치지 않게).
// 화면 글에 예고를 쓰지 않는다(열림 · 곧 · ○달 뒤 · 조건 미리 보여 주기 없음). 일어난 일과 지금 붙은 힘만.
import * as TR from "../engine/jobs/tarot.js";
import * as TRR from "../engine/tr_rpg.js";

export const on = (S) => TR.rpgOn(S);
function css() {
  if (typeof document === "undefined" || document.getElementById("trr-css")) return;
  const st = document.createElement("style"); st.id = "trr-css";
  st.textContent = `
.trr-card summary{cursor:pointer;list-style:none}.trr-card summary::-webkit-details-marker{display:none}
.trr-l{font-size:12px;color:var(--muted);margin-top:3px;word-break:keep-all;line-height:1.45}.trr-l b{color:var(--text)}
.trr-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.trr-chips button{font-size:12px;padding:3px 9px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.18));background:var(--panel2);color:var(--text)}
.trr-chips button.on{background:var(--purple,#7b5cff);border-color:transparent;color:#fff;font-weight:700}
.trr-chips button:disabled{opacity:.45}
.trr-sec{font-size:12px;font-weight:700;margin-top:10px}
.trr-tbl{display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;font-size:12px;margin-top:4px}.trr-tbl .m{color:var(--muted)}
.trr-lv{display:grid;grid-template-columns:auto 1fr auto;gap:3px 8px;align-items:center;font-size:12px;margin-top:4px}
.trr-bar{height:6px;border-radius:3px;background:var(--panel2);overflow:hidden}.trr-bar i{display:block;height:100%;background:var(--purple,#7b5cff)}
.trr-wall{border:1px dashed var(--line,rgba(255,255,255,.25));border-radius:10px;padding:8px 10px;margin-top:8px;font-size:12px}
.trr-wall .s{display:flex;gap:6px;margin-top:3px}.trr-wall .s b{min-width:1.2em}
.trr-tree{margin-top:6px}.trr-tree h4{font-size:12px;margin:8px 0 2px}.trr-nd{display:flex;gap:6px;font-size:12px;line-height:1.4;margin-top:3px;align-items:flex-start}.trr-nd>b{min-width:1.2em}.trr-nd.off{color:var(--muted)}.trr-nd.half>span{border-bottom:1px dashed var(--muted)}
.trr-nd button{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid transparent;background:var(--purple,#7b5cff);color:#fff;white-space:nowrap}`;
  document.head.appendChild(st);
}
const K = (k) => TRR.topicN(k);
// 머리 카드 꼬리표(전문 분야 자리)
export const nicheTag = (S, esc) => { const f = S.tarot.rpg?.focus; return S.tarot.niche && f ? `<span class="tag purple">${esc(K(f))} 간판</span>` : ""; };
// 가격과 운영 안의 '간판 주제'(4단계, 전문 분야 자리)
export function nichePick(c) {
  const { S, esc } = c, T = S.tarot, R = T.rpg, fr = TR.focusFree(S);
  return `<div class="pick">${TRR.TOPIC_KEYS.map((k) => { const X = TRR.TOPICS[k], cur = T.niche && R.focus === k; return `<button class="${cur ? "on" : ""}" data-trfocus="${k}"${!cur && !fr ? " disabled" : ""}><b>${esc(X.n)}</b><span class="tiny muted">${TRR.KIND_N[X.kind]} · 문의 ×${X.lead} · 단가 ×${X.unit}${X.dr > 1.1 ? " · 감정 소모 큼" : ""}</span></button>`; }).join("")}</div>${T.niche && !fr ? '<div class="tiny muted" style="margin-top:4px">간판은 석 달에 한 번 바꿀 수 있어요.</div>' : ""}`;
}
// '주제' 카드
export function topicCard(c, g) {
  css(); const { S, esc } = c, T = S.tarot, V = TR.rpgView(S); if (!V) return ""; const R = V.R;
  const tt = V.ttl?.length ? `<div class="trr-l">칭호 ${V.ttl.map((x) => (x.main ? `<b>${esc(x.n)}</b>` : esc(x.n))).join(" · ")}${V.dir ? ` · ${esc(V.dir)}` : ""}${V.img === 2 ? " · 간판이 굳었다" : V.img === 1 ? " · 간판이 굳는 중" : ""}</div>` : V.dir ? `<div class="trr-l">${esc(V.dir)}</div>` : ""; // 묶음 5(얻은 것만)
  const fl = V.focus ? `${T.niche ? "간판" : "주로 받는 고민"} <b>${esc(K(V.focus))}</b>` : "주로 받는 고민 <b>아직</b>";
  const l2 = g >= 2 && V.topics ? `<div class="trr-l">이번 달 문의 ${V.q}건 · ${esc(V.topics)}${V.boom ? ` · <b>${esc(V.boom.b.n)}</b>` : ""}</div>` : ""; // 붐은 일어나고 있는 달에만
  const l3 = g >= 3 && V.types ? `<div class="trr-l">손님 · ${esc(V.types)}</div>` : "";
  const chip = (attr, k, cur, n, dis) => `<button class="${cur ? "on" : ""}" ${attr}="${k}"${dis ? " disabled" : ""}>${esc(n)}</button>`;
  const prS = `<div class="trr-sec">오늘 연습할 고민</div><div class="trr-chips">${TRR.TOPIC_KEYS.map((k) => chip("data-trps", k, V.ps === k, K(k))).join("")}</div>`;
  const fcS = !T.niche && g <= 3 ? `<div class="trr-sec">주로 받는 고민</div><div class="trr-chips">${TRR.TOPIC_KEYS.map((k) => chip("data-trfocus", k, V.focus === k, K(k), V.focus && V.focus !== k && !V.free)).join("")}</div>` : "";
  const sp = g >= 3 ? `<div class="trr-sec">부스 장소</div><div class="trr-chips">${TRR.SPOT_KEYS.filter((k) => !TRR.SPOTS[k].syn || V.spot === k).map((k) => chip("data-trspot", k, V.spot === k, TRRspot(k, R))).join("")}</div><div class="trr-l">${esc(TRR.spotN(V.spot))}: 잘 나오는 고민 ${TRR.SPOTS[V.spot].tp.map(K).join("·")} · 장소 몫 ${Math.round(TRR.SPOTS[V.spot].cut * 100)}%</div>` : "";
  const rows = TRR.TOPIC_KEYS.filter((k) => R.n[k]).sort((a, b) => R.n[b] - R.n[a]);
  const tbl = rows.length ? `<div class="trr-sec">지금까지 읽은 고민</div><div class="trr-tbl">${rows.map((k) => `<span>${esc(K(k))}</span><span class="m">${esc(TRR.TOPICS[k].tags.filter((x) => x[0] !== "!").slice(0, 3).join(" · "))}</span><b>${R.n[k]}건</b>`).join("")}</div>` : "";
  const tb = R.tb ? `<div class="trr-l">카드로 답하지 않는 질문(${TRR.TABOO.join("·")})에 선을 그은 것 ${R.tb}번</div>` : "";
  const dex = Object.keys(R.sp || {}).length ? `<div class="trr-l">다녀온 부스 장소 ${Object.keys(R.sp).length}곳</div>` : "";
  // 묶음 2: 주제 Lv · 벽 · 공부
  const lvS = V.lv?.length ? `<div class="trr-sec">주제 단계</div><div class="trr-lv">${V.lv.map((x) => `<span>${esc(K(x.k))}${R.focus === x.k ? " ★" : ""}</span><span class="trr-bar"><i style="width:${x.bar ? Math.round((100 * x.bar[0]) / x.bar[1]) : 100}%"></i></span><b>Lv${x.lv} ${esc(TRR.lvName(x.lv))}</b>`).join("")}</div>` : "";
  const walls = (V.lv || []).filter((x) => x.wall).slice(0, 2).map((x) => { const W = x.wall; return `<div class="trr-wall"><b>${esc(K(x.k))} · ${esc(W.name)}</b>${W.wait ? ' <span class="muted">· 숨 고르는 중</span>' : ""}${W.slots.map((y) => `<div class="s"><b>${y.ok ? "✓" : "·"}</b><span>${esc(y.n)} <span class="muted">(${esc(y.how)})</span></span></div>`).join("")}</div>`; }).join("");
  const st = S.tarot.lv >= 2 ? `<div class="trr-sec">카드 공부 · ${esc(K(V.ps))}</div><div class="acts" style="padding:0">${c.actRow("tr_book", V.ps)}${c.actRow("tr_peer", V.ps)}</div><div class="trr-chips"><button data-trvid="${V.ps}"${V.video ? "" : " disabled"}>${esc(K(V.ps))} 다른 리더 라이브 리딩 보기 (이번 달 ${V.video}번 남음)</button></div>` : "";
  // 묶음 3: 상담 세트 칸 · 덱 · 조합 도감
  const sets = V.slots ? `<div class="trr-sec">상담 세트${V.mix ? ` <span class="muted">· 건당 값 ×${V.mix.p.toFixed(2)} · 읽는 양 ×${V.mix.v.toFixed(2)}</span>` : ""}</div>${Array.from({ length: V.slots }, (_, i) => { const X = R.sets[i] || { d: "b", p: "three", t: null }, st = X.t ? TRR.cbStar(X.d, X.p, X.t) : null;
    return `<div class="trr-l"><b>${i + 1}칸</b> ${esc(TRR.DECKS[X.d].n)} · ${esc(TRR.SPREADS[X.p].n)} · ${X.t ? `${esc(TRR.TYPES[X.t].n)} ${TRR.starTx(st)}` : "나머지 손님"}</div><div class="trr-chips">${TRR.DECK_KEYS.filter((d) => R.dk[d]).map((d) => `<button class="${X.d === d ? "on" : ""}" data-trset="${i}" data-k="d" data-v="${d}">${esc(TRR.DECKS[d].n)}</button>`).join("")}</div><div class="trr-chips">${TRR.SPREAD_KEYS.filter((p) => S.tarot.lv >= TR.spreadLv(S, p)).map((p) => `<button class="${X.p === p ? "on" : ""}" data-trset="${i}" data-k="p" data-v="${p}">${esc(TRR.SPREADS[p].n)} ${TRR.SPREADS[p].c}장</button>`).join("")}</div>${i ? `<div class="trr-chips">${TRR.TYPE_KEYS.map((ty) => `<button class="${X.t === ty ? "on" : ""}" data-trset="${i}" data-k="t" data-v="${ty}">${esc(TRR.TYPES[ty].n)}</button>`).join("")}</div>` : ""}`; }).join("")}
    ${TRR.DECK_KEYS.some((d) => !R.dk[d] && !TRR.DECKS[d].own) ? `<div class="trr-chips">${TRR.DECK_KEYS.filter((d) => !R.dk[d] && !TRR.DECKS[d].own).map((d) => `<button data-trdeck="${d}">${esc(TRR.DECKS[d].n)} 들이기 (${TRR.DECKS[d].cost}만)</button>`).join("")}</div>` : ""}
    <div class="trr-l">조합 도감 ${Object.keys(R.cb || {}).length}/${TRR.TR_COMBOS.length}${Object.keys(R.cb || {}).length ? ` · ${TRR.TR_COMBOS.filter((c) => R.cb[c.id]).map((c) => esc(c.n)).join(" · ")}` : ""}</div>${TRR.TR_COMBOS.filter((c) => R.hint?.[c.id] && !R.cb?.[c.id]).map((c) => `<div class="trr-l">힌트 '${esc(c.n)}' · ${esc(TRR.DECKS[c.d].n)} × ??? × ${esc(TRR.TYPES[c.t].n)}</div>`).join("")}` : "";
  const l4 = g >= 2 && V.lv?.length ? `<div class="trr-l">${V.lv.slice(0, 3).map((x) => `${esc(K(x.k))} Lv${x.lv}${x.wall && !x.wall.wait ? " · 벽 앞" : ""}`).join(" · ")}</div>` : "";
  return `<details class="card trr-card"><summary><h3 style="margin:0">주제 <small>▾</small></h3><div class="trr-l">${fl}</div>${l2}${l3}${l4}${tt}</summary>${lvS}${walls}${st}${sets}${lateS(c, V)}${prS}${fcS}${sp}${tbl}${tb}${dex}</details>${treeCard(c, V)}`;
}
// 12-15 묶음 5-2: 스킬 트리 카드(접힘). 1차 전직 전에는 견습·손님·동료만, 2차판은 2차 전직 뒤에만(미리 보여 주지 않는다). 찍을 수 있는 칸만 버튼
function treeCard(c, V) {
  const W = V.tree; if (!W) return ""; const { esc } = c, X = W.st, D = W.def.dirs, open = new Set(W.open);
  const nd = (x) => { const got = X.got[x.id] === 1, half = X.got[x.id] === 0.5, can = open.has(x.id);
    return `<div class="trr-nd${got ? "" : half ? " half" : " off"}"><b>${got ? "✓" : half ? "◐" : "·"}</b><span><b>${esc(x.n)}</b> · ${esc(x.d)}</span>${can ? `<button data-trtree="${x.id}">찍기</button>` : ""}</div>`; };
  const ln = (h, L) => `<h4>${esc(h)}</h4>${L.map(nd).join("")}`;
  const m = X.c1 ? D[X.c1.d] : null;
  const subs = m ? Object.keys(D).filter((k) => k !== X.c1.d).map((k) => ln(`${D[k].c1}(${D[k].n}) · 다른 방향`, D[k].s1)).join("") : "";
  const subs2 = m && X.c2 ? Object.keys(D).filter((k) => k !== X.c1.d).map((k) => { const L = D[k].s2.filter((x) => X.got[x.id] || open.has(x.id)); return L.length ? ln(`2차판 · ${D[k].c2}(${D[k].n}) · 다른 방향`, L) : ""; }).join("") : ""; // 12-15 QA 3차: 2차 전직 뒤 다른 방향 2차판의 반쯤 찍힌 칸·찍을 수 있는 칸도 그린다(엔진은 찍게 해 주는데 화면에 단추가 없던 것)
  const dirs = m && !X.c2 ? `<div class="trr-l">주방향 바꾸기(2차 전직 전까지)</div><div class="trr-chips">${Object.keys(D).map((k) => `<button class="${X.c1.d === k ? "on" : ""}" data-trdir="${k}">${esc(D[k].n)}</button>`).join("")}</div>` : "";
  return `<details class="card trr-card"><summary><h3 style="margin:0">스킬 트리 <small>▾</small></h3><div class="trr-l">포인트 ${W.pts} · 남은 <b>${W.free}</b>${m ? ` · ${esc(X.c2 ? m.c2 : m.c1)}` : ""}${m ? ` · 다른 방향 ${W.sub}/${W.def.sub}칸` : ""}</div></summary><div class="trr-tree">
    ${ln("견습", W.def.base)}${Object.values(W.def.groups).map((g) => ln(g.n, g.nodes)).join("")}${m ? ln(`1차판 · ${m.c1}`, m.s1) : ""}${m && X.c2 ? ln(`2차판 · ${m.c2}`, m.s2) : ""}${subs}${subs2}${dirs}</div></details>`;
}
// 12-15 묶음 6: 10년 뒤(생긴 뒤에만 보인다)
function lateS(c, V) {
  const L = V.late; if (!L) return ""; const { esc } = c; let h = `<div class="trr-sec">10년 뒤</div>`;
  if (L.mo) { const o = L.opts, pairs = []; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) pairs.push([o[i], o[j]]);
    h += `<div class="trr-l">${L.mx ? `섞은 상담 <b>'${esc(L.mx.n0)}'</b> · 지금까지 ${L.mx.n || 0}건 · 단골 ${L.mx.rg || 0}명` : "두 주제를 섞은 상담을 만들 수 있다"}</div><div class="trr-chips">${pairs.map(([a, b]) => `<button class="${L.mx && ((L.mx.a === a && L.mx.b === b) || (L.mx.a === b && L.mx.b === a)) ? "on" : ""}" data-trmix="${a}|${b}">${esc(TRR.mixName(a, b))}</button>`).join("")}${L.mx ? '<button data-trmix="-">섞은 상담 접기</button>' : ""}</div>`; }
  if (L.nt) h += `<div class="trr-l">새 주제 <b>'${esc(L.nt.n)}'</b>의 원조 · 시장 ${L.nt.mk}%${L.nt.cp > 1 ? ` · 따라 하는 상담사 ×${L.nt.cp}` : ""}</div><div class="trr-chips">${L.nt.names.map((n, i) => `<button class="${L.nt.n === n ? "on" : ""}" data-trnt="${i}">${esc(n)}</button>`).join("")}</div>`;
  if (L.draw) h += `<div class="trr-l">내 손 덱 ${L.draw.n}/${L.draw.of}장 묶음</div><div class="acts" style="padding:0">${c.actRow("tr_draw")}</div>`;
  else if (L.own) h += `<div class="trr-l">내 손 덱 완성 · 굿즈로도 팔린다</div>`;
  return h;
}
const TRRspot = (k, R) => `${TRR.spotN(k)}${R.sp?.[k] ? ` ${R.sp[k]}` : ""}`;
export function bind(c) {
  const done = (res) => { if (res && res.msg) c.toast([], res.msg); c.save(); c.render(); };
  c.q("[data-trfocus]", (el) => done(TR.setFocus(c.S, el.dataset.trfocus)));
  c.q("[data-trps]", (el) => done(TR.setPractice(c.S, el.dataset.trps)));
  c.q("[data-trspot]", (el) => done(TR.setSpot(c.S, el.dataset.trspot)));
  c.q("[data-trset]", (el) => done(TR.setSet(c.S, +el.dataset.trset, { [el.dataset.k]: el.dataset.v })));
  c.q("[data-trdeck]", (el) => done(TR.buyDeck(c.S, el.dataset.trdeck)));
  c.q("[data-trvid]", (el) => done(TR.watchVideo(c.S, el.dataset.trvid)));
  c.q("[data-trtree]", (el) => done(TR.treeTake(c.S, el.dataset.trtree))); // 묶음 5-2
  c.q("[data-trdir]", (el) => done(TR.treeDir(c.S, el.dataset.trdir)));
  c.q("[data-trmix]", (el) => { const v = el.dataset.trmix; done(v === "-" ? TR.stopMix(c.S) : TR.setMixProd(c.S, ...v.split("|"))); }); // 묶음 6
  c.q("[data-trnt]", (el) => done(TR.setNtName(c.S, +el.dataset.trnt)));
}
// 시험 주소: #auto18-tarot-trrpg-trsc_<first|wall|dir|rich|cls2|nt|late> (tarot_ui.js auto 에서 부른다)
export function auto(c) {
  if (!on(c.S) || typeof location === "undefined") return; const m = /-trsc_(first|wall|dir|rich|cls2|nt|late)(?=-|$)/.exec(location.hash || ""); if (!m) return;
  setTimeout(() => { const S = c.S; while (S.pending) c.E.choose(S, 0); const sc = TR.rpgTestScene(S, m[1]); c.render(); if (sc) { c.E.openScene(S, sc); c.afterRes({}); } }, 300);
}
