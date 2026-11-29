// 취업컨설팅 첨삭 책상 화면(11-28, 스위치 CSDESK_ON). 엔진은 engine/cs.js 의 deskView · deskInfo · deskPrices · deskBurstInfo, 조작은 CS.setPolicy(S, "desk:…").
// ui.js 가 부르는 것: deskWin(S, api) 책상 창 · deskBoard(S) 보드 칸(이어 보기 · 내 가격표 · 문의 막대 · 손에 익은 처방 · 합격 노트) · chanNote(S, 키) 채널 칸의 '터짐' 조건 한 줄
// 클래스 이름은 a6desk- 로 시작한다(사이트 공통 CSS 와 겹치지 않게).
import * as D from "./engine/defs.js";
import * as CS from "./engine/cs.js";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = (v) => `${(Math.round((v || 0) * 10) / 10).toLocaleString("ko-KR")}만`;
const CSS = `
.a6desk-top{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline;font-size:14px}
.a6desk-top b{color:var(--gold)}
.a6desk-why{margin-top:2px}
.a6desk-slots{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0 2px}
.a6desk-slots i{width:18px;height:18px;border-radius:5px;border:1px solid var(--line);background:var(--panel2);font-style:normal}
.a6desk-slots i.c2{background:var(--blue);border-color:var(--blue);opacity:.75}
.a6desk-slots i.on{background:var(--gold);border-color:var(--gold)}
.a6desk-slots i.miss{background:var(--panel3);border-color:var(--muted)}
.a6desk-card{margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--line);min-width:0}
.a6desk-card.hit{border-color:var(--gold)}
.a6desk-who{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:baseline}
.a6desk-who b{font-size:14px}
.a6desk-meta{font-size:12px;color:var(--muted);margin-top:2px;line-height:1.5}
.a6desk-meta em{font-style:normal;color:var(--gold);font-weight:700}
.a6desk-head{display:inline-block;margin-top:8px;font-size:11.5px;padding:1px 8px;border-radius:6px;background:var(--panel3);color:var(--fg)}
.a6desk-head.none{color:var(--muted);opacity:.7;border:1px dashed var(--line);background:transparent}
.a6desk-q{margin:6px 0 0;padding:8px 10px;border-left:3px solid var(--line);background:rgba(0,0,0,.18);border-radius:0 8px 8px 0;font-size:13px;line-height:1.65;word-break:keep-all;overflow-wrap:anywhere}
.a6desk-q.fix{border-left-color:var(--gold)}
.a6desk-p{margin-top:8px;font-size:12.5px}
.a6desk-p b{font-size:15px}
.a6desk-rx{display:grid;grid-template-columns:1fr;gap:6px;margin-top:8px}
.a6desk-rx button{padding:10px 8px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--fg);font-size:13px;font-weight:700;min-height:42px}
.a6desk-rx button:active{border-color:var(--gold)}
.a6desk-sub{display:flex;gap:8px;align-items:center;margin-top:6px}
.a6desk-link{background:none;border:0;color:var(--muted);font-size:12px;text-decoration:underline;padding:4px 0}
.a6desk-rest{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:12.5px}
.a6desk-rest:first-child{border-top:0}
.a6desk-rc{display:flex;gap:8px;align-items:baseline;padding:5px 0;border-top:1px solid var(--line);font-size:13px}
.a6desk-rc:first-child{border-top:0}
.a6desk-rc span{flex:1;min-width:0}
.a6desk-sum{display:flex;justify-content:space-between;margin-top:6px;padding-top:8px;border-top:2px solid var(--line);font-weight:900}
.a6desk-bar{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px}
.a6desk-bar>span{flex:none;width:64px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6desk-bar>div{flex:1;min-width:0;height:8px;border-radius:5px;background:var(--panel2);overflow:hidden}
.a6desk-bar>div>i{display:block;height:100%;background:var(--blue);border-radius:5px}
.a6desk-bar>b{flex:none;width:34px;text-align:right}
.a6desk-ms{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.a6desk-ms span{font-size:11.5px;padding:2px 8px;border-radius:999px;background:var(--panel2);color:var(--muted);white-space:nowrap}
.a6desk-ms span.auto{background:rgba(245,192,78,.15);color:var(--gold)}
.a6desk-pt{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line);font-size:13px}
.a6desk-pt:first-child{border-top:0}
.a6desk-note{font-size:11.5px;color:var(--muted);margin-top:2px;flex-basis:100%}
`;
let cssDone = false;
function css() { if (cssDone || typeof document === "undefined") return; cssDone = true; if (document.getElementById("a6desk-css")) return; const st = document.createElement("style"); st.id = "a6desk-css"; st.textContent = CSS; document.head.appendChild(st); }

const headTag = (c) => (c.head === undefined ? (c.kind === "essay" || !c.kind ? `<span class="a6desk-head none">본문 발췌</span>` : "") : c.head ? `<span class="a6desk-head">소제목 · ${esc(c.head)}</span>` : `<span class="a6desk-head none">소제목 없음</span>`);
const metaLine = (c) => `${esc(c.prod)} · <em>${won(c.price)}</em> · ${c.units}칸 · ${esc(c.via)}${c.wait ? ` · ${c.wait}달째 기다림` : ""}`;
function slotsHtml(v) {
  const L = []; for (let i = 0; i < v.c2u; i++) L.push("c2");
  for (const x of v.rec) for (let i = 0; i < Math.max(1, Math.round(x.use || 1)); i++) L.push(x.hit ? "on" : "miss");
  while (L.length < v.n) L.push("");
  return `<div class="a6desk-slots" aria-label="오늘 칸">${L.slice(0, Math.max(v.n, L.length)).map((k) => `<i class="${k}"></i>`).join("")}</div>`;
}
const todoCard = (c) => `<div class="a6desk-card" data-card="${c.id}"><div class="a6desk-who"><b>${esc(c.who)}</b></div><div class="a6desk-meta">${metaLine(c)}</div>
  ${headTag(c)}<div class="a6desk-q">${esc(c.text)}</div>
  <div class="a6desk-p muted">합격 가능성 <b>${c.p0}%</b> · 처방을 하나 고르세요</div>
  <div class="a6desk-rx">${c.opts.map((o) => `<button data-rx="${c.id}:${esc(o.k)}">${esc(o.n)}</button>`).join("")}</div>
  <div class="a6desk-sub"><button class="a6desk-link" data-tg="${c.id}">이 고객은 다음에 보기</button></div></div>`;
const doneCard = (x) => `<div class="a6desk-card ${x.hit ? "hit" : ""}" data-done="${x.id}"><div class="a6desk-who"><b>${esc(x.who)}</b><span class="tag ${x.hit ? "gold" : ""}">${x.auto ? `${esc(x.symN)} · 손에 익음(자동)` : x.hit ? "처방 적중" : "빗나감"}</span></div>
  <div class="a6desk-meta">${esc(x.prod)} · ${x.part ? "다음에 이어서 봐요" : `<em>+${won(x.pay)}</em>`}</div>
  <div class="a6desk-p">합격 가능성 ${x.p0}% → <b class="${x.hit ? "gold" : ""}">${x.p1}%</b>${x.hit ? "" : x.pick ? ` · 고른 처방 '${esc(x.pickN)}'` : " · 대충 봤어요"}</div>
  ${x.hit ? `<div class="a6desk-q fix">${esc(x.fix)}</div>` : `<div class="a6desk-q">${esc(x.text)}</div>`}
  <div class="tiny ${x.hit ? "good" : "bad"}" style="margin-top:6px">${esc(x.line)}</div>
  ${x.hit ? (x.learned ? `<div class="tiny gold" style="margin-top:4px">'${esc(x.symN)}'가 손에 익었어요. 다음부터는 누르지 않아도 적중이에요.</div>` : "") : `<div class="tiny muted" style="margin-top:4px">정답은 '${esc(x.symN)}'. ${esc(x.why)}</div>`}</div>`;
const restRow = (c, can) => `<div class="a6desk-rest"><b>${esc(c.who)}</b><span class="muted">${esc(c.prod)} · ${won(c.price)} · ${c.units}칸${c.wait ? ` · ${c.wait}달째` : ""}</span><span style="flex:1"></span>${can ? `<button class="btn sm" data-tg="${c.id}">오늘 보기</button>` : ""}</div>`;

function winHtml(S) {
  const v = CS.deskView(S); if (!v) return "";
  const full = !!(S.co?.quit || S.co?.fired), left = v.todo.length, usedTodo = v.todo.reduce((a, c) => a + c.units, 0), can = !v.end && usedTodo < v.rem;
  const top = `<div class="a6desk-top"><span>${full ? "오늘" : "오늘 저녁"} <b>${v.n}칸</b></span><span>대기 <b>${v.wait}명</b></span>${v.end ? "" : `<span>예상 <b>+${won(v.est)}</b></span>`}</div>
    <div class="tiny muted a6desk-why">${esc(v.why)}${v.c2n ? ` · 전략 고객 상담 ${v.c2u}칸(${v.c2n}명)` : ""}</div>${slotsHtml(v)}`;
  if (v.end) { // 영수증은 끝내기를 누른 뒤에만(마지막 처방의 결과를 보고 넘어가게)
    const hit = v.rec.filter((x) => x.hit && !x.auto).length, auto = v.rec.filter((x) => x.auto).length, miss = v.rec.filter((x) => !x.hit).length;
    return `<h2>오늘의 첨삭 영수증</h2>${top}
      <div class="a6desk-card">${v.rec.length ? v.rec.map((x) => `<div class="a6desk-rc"><span><b>${esc(x.who)}</b> <i class="tiny muted" style="font-style:normal">${esc(x.prod)} · ${x.auto ? "자동" : x.hit ? "적중" : "빗나감"}</i></span><b>${x.part ? "이어서" : "+" + won(x.pay)}</b></div>`).join("") : `<div class="small muted">오늘은 본 고객이 없어요.</div>`}
      <div class="a6desk-sum"><span>합계</span><span class="gold">+${won(v.sum)}</span></div></div>
      <div class="tiny muted" style="margin-top:8px">적중 ${hit} · 자동 ${auto} · 빗나감 ${miss}${v.c2n ? ` · 전략 고객 ${v.c2n}명 상담` : ""}. 합격 발표는 한두 달 뒤에 와요.${v.wait ? ` 남은 대기 ${v.wait}명.` : ""}</div>${v.fz ? `<div class="tiny good" style="margin-top:4px">처방이 잘 맞았어요. 집중 첨삭 효과 ${v.fz}단계가 여섯 달 붙어요(합격↑ · 환불↓).</div>` : ""}
      ${v.rec.length ? `<details style="margin-top:8px"><summary class="tiny muted">오늘 본 서류 다시 보기 ▾</summary>${v.rec.map(doneCard).join("")}</details>` : ""}
      <button class="btn gold" style="width:100%;margin-top:12px;padding:12px" data-deskclose>책상 정리하기</button>`;
  }
  return `<h2>첨삭 책상 <button class="x" data-desklater aria-label="잠깐 덮기">✕</button></h2>${top}
    ${(v.order || []).map((id) => { const x = v.rec.find((r) => r.id === id); if (x) return doneCard(x); const c = v.todo.find((k) => k.id === id); return c ? todoCard(c) : ""; }).join("") /* 고른 자리에서 바로 결과가 보이게 순서를 지킨다 */}
    ${v.rest.length ? `<div class="sec" style="margin-top:12px">아직 줄 서 있는 고객</div><div class="a6desk-card" style="margin-top:6px">${v.rest.map((c) => restRow(c, can)).join("")}</div>` : ""}
    <button class="btn ${left ? "" : "gold"}" style="width:100%;margin-top:12px;padding:12px" data-deskend>${left ? `남은 ${left}명은 대충 보고 끝내기` : "오늘은 여기까지 · 영수증 보기"}</button>`;
}

// 책상 창. api = { openWin, closeWin, save, render, toast }
export function deskWin(S, api) {
  if (!D.CSDESK_ON || !CS.deskView || !CS.deskView(S)) return;
  css();
  // 11-29 깜빡임 고침: 처방 · 넣고 빼기 · 끝내기는 창을 새로 열지 않고 안쪽만 바꿔 그린다(등장 효과가 다시 돌지 않고 스크롤도 그대로)
  const bindWin = (w) => {
    const pol = (k) => { const r = CS.setPolicy(S, "desk:" + k); if (r && r.msg) api.toast([], r.msg); api.save(); };
    w.querySelectorAll("[data-rx]").forEach((b) => b.onclick = () => { pol("rx:" + b.dataset.rx); draw(true); });
    w.querySelectorAll("[data-tg]").forEach((b) => b.onclick = () => { pol("tg:" + b.dataset.tg); draw(true); });
    w.querySelectorAll("[data-deskend]").forEach((b) => b.onclick = () => { pol("end"); draw(false); });
    w.querySelectorAll("[data-deskclose]").forEach((b) => b.onclick = () => { pol("close"); api.closeWin(); api.render(); });
    w.querySelectorAll("[data-desklater]").forEach((b) => b.onclick = () => { api.closeWin(); api.render(); });
  };
  const draw = (keep) => {
    const html = winHtml(S); if (!html) { api.closeWin(); return; }
    const old = typeof document !== "undefined" ? document.querySelector("#modal .win[data-a6desk]") : null;
    if (old) { const top = keep ? old.scrollTop : 0; old.innerHTML = html; bindWin(old); old.scrollTop = top; return; }
    api.openWin(html, (w) => { const nw = w.querySelector(".win"); if (nw) nw.setAttribute("data-a6desk", "1"); bindWin(w); }, true);
  };
  draw(false);
}

// 채널 칸의 '터짐' 조건 한 줄
export function chanNote(S, key) { if (!D.CSDESK_ON || !CS.deskBurstInfo || !S.cs?.open) return ""; css(); const I = CS.deskBurstInfo(S); return I[key] ? `<span class="a6desk-note">${esc(I[key])}</span>` : ""; }

// 보드 칸: 이어 보기 · 내 가격표 · 이번 달 문의(채널별 막대) · 손에 익은 처방 · 합격 노트
export function deskBoard(S) {
  if (!D.CSDESK_ON || !CS.deskInfo || !S.cs?.open) return "";
  css();
  const I = CS.deskInfo(S), P = CS.deskPrices(S), mx = Math.max(0.1, ...I.src.map((x) => x.v)), g = I.gl;
  const cont = I.open ? `<div class="card" style="border-color:var(--gold)"><div class="row"><b class="small">펴 놓은 첨삭 책상이 있어요</b><span class="grow"></span><button class="btn sm gold" data-deskopen>이어 보기</button></div><div class="tiny muted">달이 넘어가면 남은 고객은 대충 본 것으로 끝나요.</div></div>` : "";
  const price = `<div class="card a6desk"><h3>내 가격표 <small>지금 받는 값</small></h3>${P.length ? P.map((x) => `<div class="a6desk-pt"><span>${esc(x.n)}</span><b class="${x.light ? "" : "gold"}">${won(x.v)}</b></div>`).join("") : `<div class="tiny muted">아직 파는 상품이 없어요.</div>`}<div class="tiny muted" style="margin-top:6px">레벨 · 가격대 · 분야 · 시세가 다 곱해진 최종 금액이에요. 크멍으로 온 고객은 수수료 20%가 빠져요.</div></div>`;
  const lead = `<div class="card a6desk"><h3>이번 달 문의 <small>예상 ${(Math.round(I.leads * 10) / 10).toLocaleString("ko-KR")}건 · 결제 ${Math.round(I.conv * 100)}%</small></h3>
    ${I.src.length ? I.src.map((x) => `<div class="a6desk-bar"><span>${esc(x.k)}</span><div><i style="width:${Math.round(x.v / mx * 100)}%"></i></div><b>${x.v}</b></div>`).join("") : `<div class="tiny muted">유입 채널을 키우면 여기에 쌓여요.</div>`}
    ${g ? `<div class="tiny muted" style="margin-top:8px">쌓인 몫 ${(g.y ?? g.x).toFixed(1)}명분(이번 달 +${g.x.toFixed(1)}) → 새 고객 <b class="gold">${g.n}명</b>. 남은 <b>${g.c.toFixed(1)}명분</b>은 다음 달로 넘어가요. 채널을 키운 만큼 그대로 와요.</div>` : ""}</div>`;
  const auto = I.ms.filter((m) => m.auto).length;
  const ms = `<div class="card a6desk"><h3>손에 익은 처방 <small>${auto}/${I.ms.length} · 한 번에 ${I.slots.n}칸</small></h3><div class="a6desk-ms">${I.ms.map((m) => `<span class="${m.auto ? "auto" : ""}">${esc(m.n)} ${m.auto ? "자동" : `${m.c}/${m.need}`}</span>`).join("")}</div>
    <div class="tiny muted" style="margin-top:6px">같은 증상을 ${I.ms[0]?.need || 5}번 맞히면 누르지 않아도 적중이에요. 전형이 바뀌면 몇 개가 풀려요. 칸: ${esc(I.slots.why)}</div>
    ${I.notes.length ? `<details style="margin-top:6px"><summary class="tiny muted">합격 노트 · 최근 합격자 ${I.notes.length}명 ▾</summary>${I.notes.map((n) => `<div class="tiny" style="margin-top:4px">${esc(n.w)} <span class="muted">· ${esc(n.prod)} · ${n.rx ? `${esc(n.sym)} 적중` : "처방은 빗나갔지만 합격"}</span></div>`).join("")}<div class="tiny muted" style="margin-top:4px">합격자가 늘면 '소개' 문의가 쌓여요.</div></details>` : ""}</div>`;
  return cont + price + lead + ms;
}

// ───────── 11-29 컨설팅 보드 재정비(CSDESK_ON): 단계가 오르면 그제서야 칸이 나온다 ─────────
// 맨 위는 늘 "오늘 저녁 책상", 맨 아래는 늘 "다음 단계까지". 칸마다 항상 보이는 글은 한 줄, 나머지는 펼치기.
// h: ui.js 가 넘겨 주는 조각과 도우미({ head, actRow, actRows, more, meter, nick, nickN, niche, agency, f30, peak, grow, ads })
const CSS2 = `
.a6cs h3{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.a6cs h3 small{margin-left:auto}
.a6cs-new{font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;letter-spacing:.02em}
.a6cs-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6cs-lock{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6cs-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.a6cs-items b.ok{color:var(--green)}
.a6cs-steps{display:flex;gap:4px;margin:6px 0 2px}
.a6cs-steps span{flex:1;min-width:0;text-align:center;font-size:11.5px;padding:4px 2px;border-radius:8px;background:var(--panel2);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6cs-steps span.on{background:var(--gold);color:#1a1208;font-weight:800}
.a6cs-steps span.done{color:var(--fg)}
.a6cs-hint{font-size:12px;color:var(--fg);margin:4px 0 6px}
.a6cs-st1 .sl:not([data-sl="diag"]),.a6cs-st1 .c2f,.a6cs-st1 .c2f + .tiny,.a6cs-st1 [data-cspol^="c2:go:"]{display:none}
.a6cs-edit:not(.a6cs-more) > .card > .small + .tiny.muted,.a6cs-edit:not(.a6cs-more) > .card > .c2s ~ .tiny.muted{display:none}
.a6cs-fold:not(.a6cs-more) .card > .tiny.muted,.a6cs-fold:not(.a6cs-more) td > .tiny.muted{display:none}
.a6cs-box{margin-top:8px}
.a6cs-box > summary{font-size:12.5px;color:var(--muted);padding:8px 2px;cursor:pointer}
@keyframes a6cs-unlock{0%{opacity:0;transform:scale(.94);box-shadow:0 0 0 0 rgba(245,192,78,.0)}45%{opacity:1;transform:scale(1.02);box-shadow:0 0 0 3px rgba(245,192,78,.55)}100%{opacity:1;transform:none;box-shadow:0 0 0 0 rgba(245,192,78,0)}}
[data-a6fx]{animation:a6cs-unlock .9s ease-out both}
@media (prefers-reduced-motion: reduce){[data-a6fx]{animation:none}}
`;
let css2Done = false;
function css2() { if (css2Done || typeof document === "undefined") return; css2Done = true; if (document.getElementById("a6cs-css")) return; const st = document.createElement("style"); st.id = "a6cs-css"; st.textContent = CSS2; document.head.appendChild(st); }
const KEEP = {}; // 펼쳐 둔 접이 칸(다시 그려도 열린 채로)
export function keep(k, open) { if (open) KEEP[k] = 1; else delete KEEP[k]; }
export function board2(S, h) {
  if (!D.CSDESK_ON || !S.cs?.open) return "";
  css(); css2();
  const cs = S.cs, N = CS.deskNext(S), g = N.g, I = CS.deskInfo(S), P = CS.deskPrices(S), sl = I.slots, C = D.CS2_ON && CS.c2Top ? CS.c2Top(S, esc, won, 1) : null;
  const nw = (k) => (N.nw[k] ? ` <span class="a6cs-new">새로</span>` : ""), at = (k) => (N.nw[k] ? ` data-a6new="${k}"${N.fx ? ' data-a6fxw="1"' : ""}` : "");
  const card = (k, title, small, body) => `<div class="card a6desk a6cs"${at(k)}><h3><span>${title}</span>${nw(k)}${small ? `<small>${small}</small>` : ""}</h3>${body}</div>`;
  const box = (k, key, sum, body, open) => (body ? `<details class="more a6cs-box" data-a6keep="${key}"${at(k)}${KEEP[key] || open ? " open" : ""}><summary>${sum}${nw(k)} ▾</summary><div class="more-b">${body}</div></details>` : "");
  const r1 = (v) => (Math.round(v * 10) / 10).toLocaleString("ko-KR");
  // 1) 오늘 저녁 책상
  const Q = [...cs.queue].sort((a, b) => (b.wait || 0) - (a.wait || 0) || a.id - b.id); let rem = sl.n, est = 0; for (const q of Q) { if (rem <= 0) break; if (q.left <= rem) est += q.price; rem -= Math.min(rem, q.left); }
  const late = cs.queue.filter((q) => q.wait >= 1).length, auto = I.ms.filter((m) => m.auto).length;
  const ms = `<div class="a6desk-ms">${I.ms.map((m) => `<span class="${m.auto ? "auto" : ""}">${esc(m.n)} ${m.auto ? "자동" : `${m.c}/${m.need}`}</span>`).join("")}</div><div class="a6cs-one">같은 증상을 ${I.ms[0]?.need || 5}번 맞히면 누르지 않아도 적중이에요. 전형이 바뀌면 몇 개가 풀려요.</div>`;
  const desk = card("desk", "오늘 저녁 책상", `${sl.n}칸 · 대기 ${cs.queue.length}명${est ? ` · 예상 +${won(est)}` : ""}`,
    `${I.open ? `<button class="btn gold" style="width:100%;margin-top:4px" data-deskopen>펴 놓은 책상 이어 보기</button>` : `<div class="acts" style="padding:0">${h.actRow("cs_work", undefined, "첨삭하러 가기")}</div>`}
    <div class="a6cs-one">${late ? `<b class="bad">${late}명이 오래 기다렸어요.</b> ` : ""}${N.focus ? `집중 첨삭 효과 ${N.focus}달 남음 · ` : ""}칸: ${esc(sl.why)}</div>
    ${h.more(`손에 익은 처방 ${auto}/${I.ms.length}${g >= 2 && N.tmpl < 3 ? " · 책상 넓히기" : ""}`, (g >= 2 && N.tmpl < 3 ? `<div class="acts" style="padding:0 0 8px">${h.actRow("cs_template", undefined, `첨삭 템플릿 만들기 (${N.tmpl.toFixed(1)}/3) · 다 만들면 +1칸`)}</div>` : "") + ms)}`);
  // 2) 전략 고객(3단계부터)
  const strat = g >= 3 && C ? card("strat", "전략 고객", `${C.n}명${C.wait ? ` · 대기 ${C.wait}` : ""}`,
    `${C.cases ? `<div class="c2l">${C.cases}</div>` : `<div class="a6cs-one">${C.any ? "지금 맡은 전략 고객이 없어요. 문의는 값과 평판을 따라 와요." : "종합컨설팅 고객이 오면 여기에 떠요."}</div>`}
    ${C.cases ? `<div class="a6cs-one">고객을 누르면 전략을 짜요. 달마다 상담은 책상 칸에서 같이 나가요.</div>` : ""}${h.more("인원과 최근 결과", (C.cap ? `<div class="row wrap" style="gap:4px">${C.cap}</div>` : "") + (C.log || ""))}`) + (C.edit || "") : "";
  // 3) 들어온 제안(4단계부터)
  const offer = (g >= 4 || C?.lect) && C ? card("offer", "들어온 제안", "", C.lect || `<div class="a6cs-one">지금은 들어온 강의 제안이 없어요.</div>`) : "";
  // 4) 내 상품
  const prod = card("prod", "내 상품", g >= 2 ? "" : "지금은 저가로만",
    `${P.length ? P.map((x) => `<div class="a6desk-pt"><span>${esc(x.n)}</span><b class="${x.light ? "" : "gold"}">${won(x.v)}</b></div>`).join("") : `<div class="a6cs-one">아직 파는 상품이 없어요.</div>`}${C?.ease || ""}
    ${g >= 2 && C ? `<div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-cspol="c2:view:shop">값 바꾸기 ${C.shopOn ? "▴" : "▾"}</button></div>` : `<div class="a6cs-one">후기와 고객이 쌓이면 값을 올려 받을 수 있어요.</div>`}
    ${g >= 3 && cs.lv >= 3 ? h.more("포지션 추가", h.niche) : ""}`) + (g >= 2 && C?.shopOn ? `<div class="a6cs-fold">${C.shop}<button class="a6desk-link" data-a6more>설명 보기 ⓘ</button></div>` : "");
  // 5) 이번 달 문의(1단계) / 고객 모으기(2단계부터)
  const mx = Math.max(0.1, ...I.src.map((x) => x.v)), gl = I.gl;
  const bars = `${I.src.map((x) => `<div class="a6desk-bar"><span>${esc(x.k)}</span><div><i style="width:${Math.round(x.v / mx * 100)}%"></i></div><b>${x.v}</b></div>`).join("")}${gl ? `<div class="a6cs-one">쌓인 몫 ${(gl.y ?? gl.x).toFixed(1)}명분 → 새 고객 ${gl.n}명. 남은 ${gl.c.toFixed(1)}명분은 다음 달로 넘어가요.</div>` : ""}`;
  const tile = (k, n, v, act, lab, note = "") => `<div class="ch"><b>${n}</b><span class="v">${v}</span>${note}<button class="btn sm" data-act="${act}">${lab}</button></div>`;
  const tiles = g >= 2 ? `<div class="chs">${tile("kmong", "크멍", cs.ch.kmong.on ? `상세페이지 ${Math.round(cs.ch.kmong.q)} · 수수료 20%` : "입점 전", "cs_kmong", `${cs.ch.kmong.on ? "상세페이지 개선" : "입점"} ⚡1`)}${tile("blog", "네이바 블로그", `글 ${cs.ch.blog.posts}개 · 검색 지수 ${Math.round(cs.ch.blog.idx)}`, "cs_blog", "글쓰기 ⚡1", chanNote(S, "blog"))}${tile("soomgo", "숨꼬", "견적 보내면 바로 고객", "cs_soomgo", "견적 ⚡1")}${g >= 3 ? tile("insta", "인별그램", `팔로워 ${cs.ch.insta.f.toLocaleString()}`, "cs_insta", "카드뉴스 ⚡1", chanNote(S, "insta")) + tile("kakao", "카카우 오픈채팅", `${cs.ch.kakao.m.toLocaleString()}명`, "cs_kakao", "방 운영 ⚡1") + tile("yt", "너튜브", `구독자 ${cs.ch.youtube.subs.toLocaleString()} · 영상 ${cs.ch.youtube.videos}`, "cs_youtube", "영상 ⚡2", chanNote(S, "yt")) : ""}</div>` : "";
  const lead1 = `${r1(I.leads)}건`, srcLine = I.src.slice(0, 3).map((x) => `${esc(x.k)} ${x.v}`).join(" · ");
  const adsOn = g >= 4 || !!cs.agency || cs.ads > 0; // 예전 저장: 계약이나 광고비가 있으면 단계와 상관없이 끊을 수 있게
  const gather = g < 2 ? card("lead", "이번 달 문의", lead1, `<div class="a6cs-one">${srcLine || "아직 문의가 없어요."}${gl ? ` → 새 고객 <b class="gold">${gl.n}명</b>` : ""}</div>`)
    : card("gather", "고객 모으기", `문의 ${lead1} · 성수기 ${h.peak}월`, `${tiles}<div class="a6cs-one">채널을 키운 만큼 문의가 쌓여요. 결제는 ${Math.round(I.conv * 100)}%쯤.</div>
      ${h.more("채널별 문의", bars)}${g >= 3 ? h.more("무료 특강", `<div class="acts" style="padding:0">${h.actRow("cs_seminar")}</div>`) : ""}${adsOn ? h.more("광고 · 대행", (h.ads || "") + (h.agency || "")) : ""}`);
  const adsCard = g < 2 && adsOn ? card("ads", "광고 · 대행", "", (h.ads || "") + (h.agency || "")) : "";
  // 6) 판 키우기 · 7) 본업으로 가려면(4단계부터)
  const grow = g >= 4 ? card("grow", "판 키우기", `명성 ${Math.round(S.fame || 0)}`, `<div class="acts" style="padding:0">${h.grow || ""}</div>${cs.vod.income ? `<div class="a6cs-one good">VOD·전자책 자동 판매 월 ${won(cs.vod.income)}</div>` : ""}${C?.chan ? h.more("채널 넓히기", C.chan) : ""}`) : "";
  const full = g >= 4 && C?.full ? card("full", "본업으로 가려면", "", C.full.replace("<b>본업으로 가려면</b>", "").replace("<br>", "")) : "";
  // 8) 접어 두는 것: 합격 장부 · 방법론 카드(3단계부터) / 운영 원칙(4단계 또는 사건이 온 뒤)
  const notes = I.notes.length ? I.notes.map((n) => `<div class="tiny" style="margin-top:4px">${esc(n.w)} <span class="muted">· ${esc(n.prod)} · ${n.rx ? `${esc(n.sym)} 적중` : "처방은 빗나갔지만 합격"}</span></div>`).join("") : `<div class="tiny muted">${N.pass ? "책상에서 처방한 합격부터 여기에 적혀요." : "아직 합격 기록이 없어요."}</div>`;
  const book = g >= 3 && C ? box("book", "book", `합격 장부 · 방법론 카드 ${C.cards}/${C.cardsAll}`, `<div class="tiny"><b>합격 누적 ${N.pass}명</b> · 후기 ${N.rev}개 · 합격 사례집 ${C.notes}장</div>${notes}<div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-cspol="c2:view:deck">방법론 카드와 사례집 ${C.deckOn ? "▴" : "▾"}</button></div>${C.deckOn ? C.deck : ""}`, C.deckOn) : "";
  const rule = (g >= 4 || cs.formSeen || cs.cold?.on || cs.cold?.warned) && h.f30 ? box("rule", "rule", "운영 원칙 · AI와 전형 변화", h.f30) : "";
  // 9) 다음 단계까지(늘 맨 아래)
  const X = N.next, next = `<div class="card a6desk a6cs"><h3><span>${X ? `다음 ${g < 4 ? "단계" : "목표"}: ${esc(X.name)}` : "끝 단계예요"}</span><small>지금 ${g}단계 · ${esc(N.name)}</small></h3>
    ${X ? `${h.meter(N.pct, 100, "var(--gold)")}<div class="a6cs-items">${X.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now.toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}</b></span>`).join("")}</div>${X.wait ? `<div class="a6cs-one"><b class="good">조건 충족</b> · ${X.wait}달 뒤 열려요</div>` : ""}<div>${X.locks.map((n) => `<span class="a6cs-lock">🔒 ${esc(n)}</span>`).join("")}</div>` : `<div class="a6cs-one">열 수 있는 것은 다 열었어요.</div>`}
    ${h.more(`Lv${N.lv} 「${esc(N.lvN)}」 · 합격 ${N.pass}명 · 활동명 ${esc(h.nickN || "")}`, `<div class="tiny muted">후기 ${N.rev}개 · 고객 ${N.clients}명 · 결제 ${Math.round(I.conv * 100)}%</div>${h.nick || ""}`)}</div>`;
  return `${h.head || ""}${C?.css || ""}${desk}${strat}${offer}${prod}${gather}${adsCard}${grow}${full}${book}${rule}${next}`;
}
// 조사 노트(켠 상태): 예전 규칙 글 네 줄을 지금 규칙으로 바꿔 보여 준다. 끈 상태 글(data/sj_tips.json)은 그대로
const TIPS2 = { 1: ["첫 단계", "개업하면 지인 소개로 문의가 와요. 저녁마다 책상에서 첨삭해 후기 10개, 고객 20명부터 채워요."], 2: ["채널", "이름이 알려지면(2단계) 크멍·블로그·숨꼬가 열려요. 인별·오픈채팅·너튜브는 종합컨설팅을 시작한 뒤예요."], 4: ["실력과 가격", "가격보다 실력이 낮으면 환불과 혹평이 나와요. 책상에서 처방을 잘 맞히면 여섯 달 동안 합격이 늘고 환불이 줄어요."], 5: ["마케팅 대행", "광고와 대행은 브랜드 단계(4단계)부터예요. 월 60~100만. 취업을 아는 곳인지, 이직을 아는 곳인지 등급부터 봐요."] };
export function tips(T) { if (!D.CSDESK_ON || !T?.tips || T.tips.length < 6) return T; return { ...T, tips: T.tips.map((x, i) => TIPS2[i] || x) }; }
