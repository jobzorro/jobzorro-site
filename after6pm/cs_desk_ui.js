// 취업컨설팅 첨삭 책상 화면(11-28, 스위치 CSDESK_ON). 엔진은 engine/cs.js 의 deskView · deskInfo · deskPrices · deskBurstInfo, 조작은 CS.setPolicy(S, "desk:…").
// ui.js 가 부르는 것: deskWin(S, api) 책상 창 · deskBoard(S) 보드 칸(이어 보기 · 내 가격표 · 문의 막대 · 손에 익은 처방 · 합격 노트) · chanNote(S, 키) 채널 칸의 '터짐' 조건 한 줄
// 클래스 이름은 a6desk- 로 시작한다(사이트 공통 CSS 와 겹치지 않게).
import { plain as tagOff } from "./engine/extras.js"; // 12-06 QA: 말풍선 꼬리표({지문}·{나}·{인물 id})는 대화창 밖 글에서 뗀다(ui.js esc 와 같은 함수)
import * as D from "./engine/defs.js";
import * as CS from "./engine/cs.js";
import { s2Card } from "./goal_ui.js"; // 12-08 묶음 C: 끝 단계 뒤 '다음 목표' 칸(후배 양성)
import * as MTU from "./cs_mentee_ui.js"; // 12-19 멘티 장부: 문의함 · 멘티 목록 칸, 채널 칸의 [보기] 단추(스위치 CS_MENTEE_ON 이 꺼져 있으면 모두 빈 글)

const esc = (t) => tagOff(String(t ?? "")).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
.a6desk-head{display:inline-block;margin-top:8px;font-size:12px;padding:1px 8px;border-radius:6px;background:var(--panel3);color:var(--fg)}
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
.a6desk-ms span{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--panel2);color:var(--muted);white-space:nowrap}
.a6desk-ms span.auto{background:rgba(245,192,78,.15);color:var(--gold)}
.a6desk-pt{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line);font-size:13px}
.a6desk-pt:first-child{border-top:0}
.a6desk-note{font-size:12px;color:var(--muted);margin-top:2px;flex-basis:100%}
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
const todoCard = (c) => `<div class="a6desk-card" data-card="${c.id}"><div class="a6desk-who"><b>${esc(c.who)}</b>${c.sub ? `<span class="cs3-chip" title="${esc(c.famN || "")}">${esc(c.sub)}</span>` : ""}</div><div class="a6desk-meta">${metaLine(c)}</div>
  ${headTag(c)}<div class="a6desk-q">${esc(c.text)}</div>
  <div class="a6desk-p muted">합격 가능성 <b>${c.p0}%</b> · 처방을 하나 고르세요</div>
  <div class="a6desk-rx">${c.opts.map((o) => `<button data-rx="${c.id}:${esc(o.k)}">${esc(o.n)}</button>`).join("")}</div>
  <div class="a6desk-sub"><button class="a6desk-link" data-tg="${c.id}">이 고객은 다음에 보기</button></div></div>`;
const doneCard = (x) => `<div class="a6desk-card ${x.hit ? "hit" : ""}" data-done="${x.id}"><div class="a6desk-who"><b>${esc(x.who)}</b><span class="tag ${x.hit ? "gold" : ""}">${x.auto ? `${esc(x.symN)} · 손에 익음(자동)` : x.hit ? "처방 적중" : "빗나감"}</span></div>
  <div class="a6desk-meta">${esc(x.prod)} · ${x.part ? "다음에 이어서 봐요" : `<em>+${won(x.pay)}</em>`}</div>
  <div class="a6desk-p">합격 가능성 ${x.p0}% → <b class="${x.hit ? "gold" : ""}">${x.p1}%</b>${x.hit ? "" : x.pick ? ` · 고른 처방 '${esc(x.pickN)}'` : " · 대충 봤어요"}</div>
  ${x.hit ? `<div class="a6desk-q fix">${esc(x.fix)}</div>` : `<div class="a6desk-q">${esc(x.text)}</div>`}
  ${x.canDeep ? `<div class="a6desk-sub" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="tiny muted">빨리 끝냈어요(칸 1).</span><button class="btn sm" data-dp="${x.id}">깊게 고치기 · 칸 1 더 · 합격 +${Math.round((CS.DESK_BAL?.deep?.p || 0.05) * 100)}%p · 붙으면 후기 +</button></div>` : x.deep ? `<div class="tiny gold" style="margin-top:4px">깊게 고쳤어요(칸 2).</div>` : ""}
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
      <div class="a6desk-card">${v.rec.length ? v.rec.map((x) => `<div class="a6desk-rc"><span><b>${esc(x.who)}</b> <i class="tiny muted" style="font-style:normal">${esc(x.prod)} · ${x.auto ? (x.deep ? "자동 · 깊게" : "자동") : x.hit ? "적중" : "빗나감"}${x.ad ? " · 광고로 옴" : ""}</i></span><b>${x.part ? "이어서" : "+" + won(x.pay)}</b></div>`).join("") : `<div class="small muted">오늘은 본 고객이 없어요.</div>`}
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
    w.querySelectorAll("[data-dp]").forEach((b) => b.onclick = () => { pol("dp:" + b.dataset.dp); draw(true); }); // 12-21 깊게 고치기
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
.a6cs-new{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--gold);color:#1a1208;letter-spacing:.02em}
.a6cs-one{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.5;word-break:keep-all}
.a6cs-lock{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);margin:4px 4px 0 0;white-space:nowrap}
.a6cs-items{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;margin-top:6px}
.a6cs-items b.ok{color:var(--green)}
.a6cs-steps{display:flex;gap:4px;margin:6px 0 2px}
.a6cs-steps span{flex:1;min-width:0;text-align:center;font-size:12px;padding:4px 2px;border-radius:8px;background:var(--panel2);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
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
.a6cs .btn.gold .tiny{color:inherit!important;opacity:.8}
@media (prefers-reduced-motion: reduce){[data-a6fx]{animation:none}}
`;
let css2Done = false;
function css2() { if (css2Done || typeof document === "undefined") return; css2Done = true; if (document.getElementById("a6cs-css")) return; const st = document.createElement("style"); st.id = "a6cs-css"; st.textContent = CSS2; document.head.appendChild(st); }
const KEEP = {}; // 펼쳐 둔 접이 칸(다시 그려도 열린 채로)
// 12-10 그룹 스터디: 석 달에 한 번 기수를 연다. 주제(시즌 궁합) · 정원 · 회비를 고르면 예상 모집과 폐강 위험이 바로 보인다
const SE_N = { peak: "성수기", mid: "보통", off: "비수기" };
function grpCard(S, h) {
  const I = CS.grpInfo ? CS.grpInfo(S) : null; if (!I) return ""; const g = I.g, pc = (x) => Math.round(x * 100);
  const pick = (k, list, lab) => `<div class="row wrap" style="gap:4px;margin-top:4px">${list.map((o) => `<button class="btn sm ${o.on ? "gold" : ""}" data-cspol="grp:${k}:${o.k}">${lab(o)}</button>`).join("")}</div>`;
  const last = g.last ? `<div class="a6cs-one">지난 모집(${g.last.t === S.t ? "이번 달" : `${S.t - g.last.t}달 전`}): ${g.last.closed ? `지원 ${g.last.app}명이라 <b class="bad">폐강</b>` : `${g.n}기 ${g.last.n}명 · <b class="good">+${won(g.last.fee)}</b>${g.last.wait ? ` · 대기 ${g.last.wait}명` : ""}`}</div>` : "";
  const nx = I.next ? `<div class="a6cs-one">다음 단계 '${esc(I.next.n)}'까지 <b>${I.next.left}기</b> · 회비 +${I.next.price}% · 모집 +${I.next.pull}%</div>` : `<div class="a6cs-one good">가장 높은 단계예요. 모집이 가장 잘 되고 회비도 가장 높아요.</div>`;
  const body = `<div class="small"><b>주제</b> <span class="tiny muted">지금 ${S.cal}월</span></div>${pick("tp", I.topics, (o) => `${esc(o.n)} <span class="tiny ${o.se === "peak" ? "good" : o.se === "off" ? "bad" : "muted"}">${SE_N[o.se]}</span>`)}
    <div class="small" style="margin-top:6px"><b>정원</b></div>${pick("sz", I.sizes, (o) => `${esc(o.n)} ${o.cap}명 <span class="tiny muted">1인 ${won(o.per)}</span>`)}
    <div class="small" style="margin-top:6px"><b>회비</b></div>${pick("fe", I.fees, (o) => `${esc(o.n)} <span class="tiny muted">1인 ${won(o.per)}</span>`)}
    <div class="a6cs-one" style="margin-top:8px">모집 <b>${I.lo === I.hi ? `${I.lo}명` : `${I.lo}~${I.hi}명`}</b> 예상(대개 이 안) · 정원 ${I.E.cap} · 폐강 위험 <b class="${I.close >= 0.3 ? "bad" : ""}">${pc(I.close)}%</b> · 예상 수입 <b class="gold">${I.rev[0] === I.rev[1] ? won(I.rev[0]) : `${won(I.rev[0])}~${won(I.rev[1])}`}</b>${I.full >= 0.5 ? ` · 정원이 찰 가능성 ${pc(I.full)}%` : ""}</div>
    <div class="acts" style="padding:4px 0 0">${h.actRow("cs_group", undefined, I.wait ? `다음 모집 ${I.wait}달 뒤` : "모집 공고 내기")}</div>${last}${nx}
    ${h.more("그룹 스터디 자세히", `<div class="tiny muted">석 달에 한 번 기수를 열어요(폐강하면 다음 달에 다시). 지원자는 오픈채팅·후기·명성이 많을수록, 주제가 시즌에 맞을수록, 회비가 낮을수록 늘어요. ${C2D_MIN}명이 안 되면 폐강이에요. 기수를 운영할수록 단계가 올라 회비가 비싸지고 모집이 잘 돼요. 한 기수는 강의 경험 2회로 쳐서 강의 제안도 더 자주 와요.</div>`)}`;
  return `<div class="card a6desk a6cs"><h3><span>그룹 스터디</span><small>${g.n}기 운영 · 수강생 ${g.stu}명 · ${esc(I.lv.n)}</small></h3>${body}</div>`;
}
const C2D_MIN = 3;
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
  const Q = [...cs.queue].sort((a, b) => (b.wait || 0) - (a.wait || 0) || a.id - b.id); let rem = sl.n, est = 0, fin = 0; for (const q of Q) { if (rem <= 0) break; if (q.left <= rem) { est += q.price; fin++; } rem -= Math.min(rem, q.left); }
  const late = cs.queue.filter((q) => q.wait >= 1).length, auto = I.ms.filter((m) => m.auto).length;
  const ms = `<div class="a6desk-ms">${I.ms.map((m) => `<span class="${m.auto ? "auto" : ""}">${esc(m.n)} ${m.auto ? "자동" : `${m.c}/${m.need}`}</span>`).join("")}</div><div class="a6cs-one">같은 증상을 ${I.ms[0]?.need || 5}번 맞히면 누르지 않아도 적중이에요. 전형이 바뀌면 몇 개가 풀려요.</div>`;
  const desk = card("desk", "오늘 저녁 책상", `${sl.n}칸 · 대기 ${cs.queue.length}명${est ? ` · 예상 +${won(est)}` : ""}`,
    `${I.open ? `<button class="btn gold" style="width:100%;margin-top:4px" data-deskopen>펴 놓은 책상 이어 보기</button>` : `<div class="acts" style="padding:0">${h.actRow("cs_work", undefined, cs.queue.length ? `첨삭하러 가기 · ${sl.n}칸 · ${fin}명${est ? ` +${won(est)}` : ""}` : "첨삭하러 가기")}</div>`}
    <div class="a6cs-one">${late ? `<b class="bad">${late}명이 오래 기다렸어요.</b> ` : ""}${N.focus ? `집중 첨삭 효과 ${N.focus}달 남음 · ` : ""}칸: ${esc(sl.why)}</div>
    ${h.more(`손에 익은 처방 ${auto}/${I.ms.length}${g >= 2 && N.tmpl < 3 ? " · 책상 넓히기" : ""}`, (g >= 2 && N.tmpl < 3 ? `<div class="acts" style="padding:0 0 8px">${h.actRow("cs_template", undefined, `첨삭 템플릿 만들기 (${N.tmpl.toFixed(1)}/3) · 다 만들면 +1칸`)}</div>` : "") + ms)}`);
  // 2) 전략 고객(3단계부터)
  const strat = g >= 3 && C ? card("strat", "전략 고객", `${C.n}명${C.wait ? ` · 대기 ${C.wait}` : ""}`,
    `${C.cases ? `<div class="c2l">${C.cases}</div>` : `<div class="a6cs-one">${C.any ? "지금 맡은 전략 고객이 없어요. 문의는 값과 평판을 따라 와요." : "종합컨설팅 고객이 오면 여기에 떠요."}</div>`}
    ${C.due || C.pre ? `<div class="acts" style="padding:6px 0 0">${C.due ? h.actRow("cs_c2up", undefined, D.CS_HANDS_ON ? `이번 달 상담 · 남은 ${C.due}명 ⚡${C.dueAp}` : `이번 달 상담 ${C.due}명 한 번에`) : ""}</div>${C.pre ? `<button class="btn sm gold" style="width:100%;margin-top:6px" data-cspol="c2:goall">추천대로 모두 확정 (${C.pre}명)</button>` : ""}` : ""}${CS.missLine ? CS.missLine(S, won) : ""}
    ${C.cases ? `<div class="a6cs-one">고객을 누르면 전략을 짜요. ${D.CS_HANDS_ON ? "결과가 날 때까지 달마다 상담이 들어요. " + (D.CS_LECT2_ON && (S.co.quit || S.co.fired) ? "본업이라 ⚡1로 프리미엄 두 명이나 최고가 한 명을 챙겨요." : "표준 두 명에 ⚡1 · 프리미엄 한 명에 ⚡1 · 최고가 한 명에 ⚡2예요.") : "달마다 상담은 [전략 고객 상담] 한 번으로 모두 챙겨요."} 첨삭 책상 칸은 쓰지 않아요.</div>` : ""}${h.more("인원과 최근 결과", (C.cap ? `<div class="row wrap" style="gap:4px">${C.cap}</div>` : "") + (C.log || ""))}${C.pt ? box("strat", "ptnote", "고객 유형 노트 · 이런 사람은 이렇게", C.pt) : ""}`) + (C.edit || "") : "";
  // 3) 들어온 제안(4단계부터)
  const offer = (g >= 4 || C?.lect) && C ? card("offer", "들어온 제안", "", CS.lectCard ? CS.lectCard(S, esc, won) : C.lect || `<div class="a6cs-one">지금은 들어온 강의 제안이 없어요.</div>`) : "";
  const grp = g >= 4 ? grpCard(S, h) : ""; // 12-10 그룹 스터디 기수제
  // 4) 내 상품
  const prod = card("prod", "내 상품", g >= 2 ? "" : "지금은 저가로만",
    `${P.length ? P.map((x) => `<div class="a6desk-pt"><span>${esc(x.n)}</span><b class="${x.light ? "" : "gold"}">${won(x.v)}</b></div>`).join("") : `<div class="a6cs-one">아직 파는 상품이 없어요.</div>`}${C?.ease || ""}
    ${g >= 2 && C ? `<div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-cspol="c2:view:shop">값 바꾸기 ${C.shopOn ? "▴" : "▾"}</button></div>` : `<div class="a6cs-one">후기와 고객이 쌓이면 값을 올려 받을 수 있어요.</div>`}
    ${g >= 3 && cs.lv >= 3 ? h.more("포지션 추가", h.niche) : ""}`) + (g >= 2 && C?.shopOn ? `<div class="a6cs-fold">${C.shop}<button class="a6desk-link" data-a6more>설명 보기 ⓘ</button></div>` : "");
  // 5) 이번 달 문의(1단계) / 고객 모으기(2단계부터)
  const mx = Math.max(0.1, ...I.src.map((x) => x.v)), gl = I.gl;
  const bars = `${I.src.map((x) => `<div class="a6desk-bar"><span>${esc(x.k)}</span><div><i style="width:${Math.round(x.v / mx * 100)}%"></i></div><b>${x.v}</b></div>`).join("")}${gl ? `<div class="a6cs-one">쌓인 몫 ${(gl.y ?? gl.x).toFixed(1)}명분 → 새 고객 ${gl.n}명. 남은 ${gl.c.toFixed(1)}명분은 다음 달로 넘어가요.</div>` : ""}`;
  const tile = (k, n, v, act, lab, note = "") => `<div class="ch"><b>${n}</b><span class="v">${v}</span>${note}<button class="btn sm" data-act="${act}">${lab}</button>${MTU.tileBtn(S, k)}</div>`;
  const tiles = g >= 2 ? `<div class="chs">${tile("kmong", "크멍", cs.ch.kmong.on ? `상세페이지 ${Math.round(cs.ch.kmong.q)} · 수수료 20%` : "입점 전", "cs_kmong", `${cs.ch.kmong.on ? "상세페이지 개선" : "입점"} ⚡1`)}${tile("blog", "네이바 블로그", `글 ${cs.ch.blog.posts}개 · 검색 지수 ${Math.round(cs.ch.blog.idx)}`, "cs_blog", "글쓰기 ⚡1", chanNote(S, "blog"))}${tile("soomgo", "숨꼬", "견적 보내면 바로 고객", "cs_soomgo", "견적 ⚡1")}${g >= 3 ? tile("insta", "인별그램", `팔로워 ${cs.ch.insta.f.toLocaleString()}`, "cs_insta", "카드뉴스 ⚡1", chanNote(S, "insta")) + tile("kakao", "카카우 오픈채팅", `${cs.ch.kakao.m.toLocaleString()}명`, "cs_kakao", "방 운영 ⚡1") + tile("yt", "너튜브", `구독자 ${cs.ch.youtube.subs.toLocaleString()} · 영상 ${cs.ch.youtube.videos}`, "cs_youtube", "영상 ⚡2", chanNote(S, "yt")) : ""}</div>` : "";
  const lead1 = `${r1(I.leads)}건`, srcLine = I.src.slice(0, 3).map((x) => `${esc(x.k)} ${x.v}`).join(" · ");
  const agOn = g >= 4 || !!cs.agency; // 예전 저장: 대행 계약이 있으면 단계와 상관없이 끊을 수 있게(광고는 따로 광고 칸)
  const gather = g < 2 ? card("lead", "이번 달 문의", lead1, `<div class="a6cs-one">${srcLine || "아직 문의가 없어요."}${gl ? ` → 새 고객 <b class="gold">${gl.n}명</b>` : ""}</div>`)
    : card("gather", "고객 모으기", `문의 ${lead1} · 성수기 ${h.peak}월`, `${tiles}<div class="a6cs-one">채널을 키운 만큼 문의가 쌓여요. 결제는 ${Math.round(I.conv * 100)}%쯤.</div>
      ${h.more("채널별 문의", bars)}${g >= 3 ? h.more("무료 특강", `<div class="acts" style="padding:0">${h.actRow("cs_seminar")}</div>`) : ""}${agOn ? h.more("마케팅 대행", h.agency || "") : ""}`);
  const adsCard = adCard(S, nw("ad"), at("ad")) + (g < 2 && agOn ? card("ads", "마케팅 대행", "", h.agency || "") : ""); // 11-30 광고는 따로 뺀 칸(요약 한 줄 + 설정)
  // 6) 판 키우기 · 7) 본업으로 가려면(4단계부터)
  const grow = g >= 4 ? card("grow", "판 키우기", `명성 ${Math.round(S.fame || 0)}`, `<div class="acts" style="padding:0">${h.grow || ""}</div>${cs.vod.income ? `<div class="a6cs-one good">VOD·전자책 자동 판매 월 ${won(cs.vod.income)}</div>` : ""}${C?.chan ? h.more("채널 넓히기", C.chan) : ""}`) : "";
  const full = g >= 4 && C?.full ? card("full", "본업으로 가려면", "", C.full.replace("<b>본업으로 가려면</b>", "").replace("<br>", "")) : "";
  // 8) 접어 두는 것: 합격 장부 · 방법론 카드(3단계부터) / 운영 원칙(4단계 또는 사건이 온 뒤)
  const notes = I.notes.length ? I.notes.map((n) => `<div class="tiny" style="margin-top:4px">${esc(n.w)} <span class="muted">· ${esc(n.prod)} · ${n.rx ? `${esc(n.sym)} 적중` : "처방은 빗나갔지만 합격"}</span></div>`).join("") : `<div class="tiny muted">${N.pass ? "책상에서 처방한 합격부터 여기에 적혀요." : "아직 합격 기록이 없어요."}</div>`;
  const book = g >= 3 && C ? box("book", "book", `합격 장부 · 방법론 카드 ${C.cards}/${C.cardsAll}`, `<div class="tiny"><b>합격 누적 ${N.pass}명</b> · 후기 ${N.rev}개 · 합격 사례집 ${C.notes}장</div>${notes}<div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-cspol="c2:view:deck">방법론 카드와 사례집 ${C.deckOn ? "▴" : "▾"}</button></div>${C.deckOn ? C.deck : ""}`, C.deckOn) : "";
  const rule = (g >= 4 || cs.formSeen || cs.cold?.on || cs.cold?.warned) && h.f30 ? box("rule", "rule", "운영 원칙 · AI와 전형 변화", h.f30) : "";
  // 9) 다음 단계까지(늘 맨 아래)
  const X = N.next, next = `<div class="card a6desk a6cs"><h3><span>${X ? `다음 ${g < 4 ? "단계" : "목표"}: ${esc(X.name)}` : "끝 단계예요"}</span><small>지금 ${g}단계 · ${esc(N.name)}</small></h3>
    ${X ? `${h.meter(N.pct, 100, "var(--gold)")}<div class="a6cs-items">${X.items.map((x) => `<span>${esc(x.n)} <b class="${x.ok ? "ok" : ""}">${x.now.toLocaleString("ko-KR")}/${x.need.toLocaleString("ko-KR")}</b></span>`).join("")}</div>${X.wait ? `<div class="a6cs-one"><b class="good">조건 충족</b> · 이 단계에서 ${CS.DESK_BAL.s2Wait - X.wait}/${CS.DESK_BAL.s2Wait}달</div>` : ""}` : `<div class="a6cs-one">열 수 있는 것은 다 열었어요.</div>`}
    ${h.more(`Lv${N.lv} 「${esc(N.lvN)}」 · 합격 ${N.pass}명 · 활동명 ${esc(h.nickN || "")}`, `<div class="tiny muted">후기 ${N.rev}개 · 고객 ${N.clients}명 · 결제 ${Math.round(I.conv * 100)}%</div>${h.nick || ""}`)}</div>`;
  const jobT = CS.rpgView ? rpgCard(S, h, box) : ""; // 12-14 직무 RPG 직군 표(스위치를 켤 때만. 접힌 칸 하나)
  const mtC = MTU.cards(S, g); // 12-19 멘티 장부: 문의함(전략 고객 아래) · 멘티 목록
  return `${h.head || ""}${C?.css || ""}${desk}${strat}${mtC.inbox}${mtC.list}${jobT}${offer}${grp}${prod}${gather}${adsCard}${grow}${full}${book}${rule}${next}${X ? "" : s2Card(S, "cs", esc)}`;
}
// ───────── 12-14 직무 RPG 직군 표(스위치 CS_RPG_ON). 엔진은 engine/cs.js rpgView · 조작은 data-cspol="rpg:…" 와 cs_jstudy 행동 ─────────
// 손님을 받아 본 직군과 본업 직군만 줄이 있다. 벽에 부딪힌 직군만 벽 칸을 연다. 미리 알리는 말은 쓰지 않는다.
const CSS_RPG = `
.cs3-chip{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:11px;background:var(--panel3);color:var(--muted);border:1px solid var(--line);vertical-align:1px}
.cs3-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
.cs3-row:first-child{border-top:0}
.cs3-n{font-size:13px;min-width:0}
.cs3-n b{margin-right:4px}
.cs3-lv{font-size:12px;color:var(--gold);white-space:nowrap}
.cs3-bar{grid-column:1/-1;height:6px;border-radius:4px;background:var(--panel3);overflow:hidden}
.cs3-bar i{display:block;height:100%;background:var(--gold)}
.cs3-bar.wall i{background:var(--muted)}
.cs3-sm{grid-column:1/-1;font-size:11px;color:var(--muted)}
.cs3-wall{grid-column:1/-1;margin-top:4px;padding:8px 10px;border-radius:10px;background:var(--panel2);border:1px dashed var(--line)}
.cs3-mats{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px}
.cs3-mats span{font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid var(--line)}
.cs3-mats span.ok{border-color:var(--gold);color:var(--gold)}
.cs3-btns{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.cs3-subs{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.cs3-subs span{font-size:11px;padding:1px 6px;border-radius:6px;background:var(--panel3)}
.cs3-subs span.st{color:var(--gold)}
`;
let cssRpgDone = false;
function cssRpg() { if (cssRpgDone || typeof document === "undefined") return; cssRpgDone = true; if (document.getElementById("a6cs3-css")) return; const st = document.createElement("style"); st.id = "a6cs3-css"; st.textContent = CSS_RPG; document.head.appendChild(st); }
function rpgRow(V, x, h) {
  const tags = `${x.home ? `<span class="cs3-chip">본업</span>` : ""}${x.focus ? `<span class="cs3-chip">간판</span>` : ""}`;
  const W = x.wall;
  const wall = !W ? "" : W.mats ? `<div class="cs3-wall"><b>${esc(W.n)}</b><div class="cs3-mats">${W.mats.map((m) => `<span class="${m.ok ? "ok" : ""}">${m.ok ? "✓ " : ""}${esc(m.n)}</span>`).join("")}</div>
      ${W.wait ? `<div class="tiny muted">한 번 막혔다. 재료를 붙든 채 다시 볼 때를 기다리는 중</div>` : W.mats.every((m) => m.ok) ? `<div class="tiny good">재료가 다 모였다</div>` : ""}
      <div class="cs3-btns">${W.mats.filter((m) => !m.ok && m.k !== "work").map((m) => (m.k === "video" ? (V.vidLeft > 0 ? `<button class="btn sm" data-cspol="rpg:vid:${x.k}">${esc(m.n)} 보기</button>` : "") : h.actRow("cs_jstudy", `${x.k}:${m.k}`, esc(m.n)))).join("")}</div></div>`
    : `<div class="cs3-wall"><b>${esc(W.n)}</b><div class="tiny muted">${esc(W.need)}</div></div>`;
  const subs = x.subs.length ? `<div class="cs3-subs">${x.subs.map((u) => `<span class="${u.c >= 3 ? "st" : ""}">${u.c >= 3 ? "★" : ""}${esc(u.n)} ${u.c}</span>`).join("")}</div>` : "";
  return `<div class="cs3-row"><div class="cs3-n"><b>${esc(x.n)}</b>${tags}</div><span class="cs3-lv">Lv${x.L} 「${esc(x.lvN)}」</span>
    <div class="cs3-bar ${W ? "wall" : ""}"><i style="width:${x.pct}%"></i></div>
    <div class="cs3-sm">경험치 ${x.x}${x.nx ? `/${x.nx}` : ""} · 손님 ${x.cl}명 · 합격 ${x.fp}명${x.stars ? ` · ★${x.stars}` : ""}${x.focus ? ` · <button class="a6desk-link" data-cspol="rpg:focus:">간판 내리기</button>` : ` · <button class="a6desk-link" data-cspol="rpg:focus:${x.k}">간판으로</button>`}</div>${wall}${subs ? `<div class="cs3-sm">${subs}</div>` : ""}</div>`;
}
function rpgCard(S, h, box) {
  const V = CS.rpgView(S); if (!V || !V.rows.length) return "";
  cssRpg();
  const top = V.rows.slice(0, 3), rest = V.rows.slice(3), wallN = V.rows.filter((x) => x.wall).length, best = V.rows[0];
  const free = V.rows.find((x) => !x.wall && x.L <= 3) || V.rows[0];
  const sk = (V.rows.find((x) => x.focus) || free).k, vid = V.vidLeft > 0 ? `<button class="btn sm" data-cspol="rpg:vid:${sk}">채용 설명회 영상 (${V.vidLeft})</button>` : ""; // 12-14 QA: 영상 단추는 직무 공부를 해도 남김 · ⚡ 겹침 뺌
  const study = V.study ? `<div class="cs3-btns">${h.actRow("cs_jstudy", `${sk}:jd`, "직무 공부 · JD 10개 해부")}${vid}</div>` : `<div class="tiny muted" style="margin-top:6px">이번 달 직무 공부는 했다</div>${vid ? `<div class="cs3-btns">${vid}</div>` : ""}`;
  const body = `${top.map((x) => rpgRow(V, x, h)).join("")}${rest.length ? h.more(`나머지 직군 ${rest.length}개`, rest.map((x) => rpgRow(V, x, h)).join("")) : ""}${study}
    <div class="a6cs-one">같은 직군 손님을 볼수록 그 직군 눈이 트인다. 세부 직무 합격 3명이면 ★ (${V.stars}/${V.subN})${V.focus ? "" : " · 간판 직군을 정하면 그 직군 손님이 더 온다"}</div>`;
  return box("rpg", "rpg", `직군 표 · ${V.rows.length}개 직군 · ${esc(best.n)} Lv${best.L}${wallN ? ` · 벽 ${wallN}` : ""}`, body, false);
}
// 조사 노트(켠 상태): 예전 규칙 글 네 줄을 지금 규칙으로 바꿔 보여 준다. 끈 상태 글(data/sj_tips.json)은 그대로
const TIPS2 = { 1: ["첫 단계", "개업하면 지인 소개로 문의가 와요. 저녁마다 책상에서 첨삭해 후기 10개, 고객 20명부터 채워요."], 2: ["채널", "이름이 알려지면(2단계) 크멍·블로그·숨꼬가 열려요. 인별·오픈채팅·너튜브는 종합컨설팅을 시작한 뒤예요."], 4: ["실력과 가격", "가격보다 실력이 낮으면 환불과 혹평이 나와요. 책상에서 처방을 잘 맞히면 여섯 달 동안 합격이 늘고 환불이 줄어요."], 5: ["마케팅 대행", "마케팅 대행은 브랜드 단계(4단계)부터예요(광고는 3단계부터 광고 칸에서). 월 60~100만. 취업을 아는 곳인지, 이직을 아는 곳인지 등급부터 봐요."] };
export function tips(T) { if (!D.CSDESK_ON || !T?.tips || T.tips.length < 6) return T; return { ...T, tips: T.tips.map((x, i) => TIPS2[i] || x) }; }

// ───────── 11-30 광고 창: 보드에는 한 줄 요약과 [설정]만. 금액은 창에서 [이대로 정하기]를 눌러야 바뀐다 ─────────
const CSS3 = `
.a6cs-adm{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.a6cs-adm button{display:flex;flex-direction:column;justify-content:flex-start;text-align:left;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--fg);font:inherit;min-width:0}
.a6cs-adm button b{display:block;font-size:14px}
.a6cs-adm button span{display:block;font-size:12px;color:var(--muted);margin-top:3px;line-height:1.45;word-break:keep-all}
.a6cs-adm button.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset}
.a6cs-adm button.no{opacity:.5}
.a6cs-adm button .bad{color:var(--red,#ff6b6b)}
.a6cs-ads{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.a6cs-ads button{flex:1 0 28%;padding:9px 4px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--fg);font:inherit;font-size:13.5px}
.a6cs-ads button.on{background:var(--gold);color:#1a1208;font-weight:800;border-color:var(--gold)}
.a6cs-adf{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:4px 0;border-top:1px solid var(--line)}
.a6cs-adf:first-of-type{border-top:0}
.a6cs-adf i{font-style:normal;color:var(--muted);font-size:12px;margin-left:4px}
.a6cs-adt{display:grid;grid-template-columns:auto 1fr 1fr 1fr 1fr;gap:2px 8px;font-size:12px;margin-top:8px;color:var(--muted)}
.a6cs-adt b{color:var(--fg);font-weight:600}
.a6cs-adv{margin-top:8px;font-size:13px;line-height:1.5;word-break:keep-all}
`;
let css3Done = false;
function css3() { if (css3Done || typeof document === "undefined") return; css3Done = true; if (document.getElementById("a6cs-ad-css")) return; const st = document.createElement("style"); st.id = "a6cs-ad-css"; st.textContent = CSS3; document.head.appendChild(st); }
const AD_N = { self: "직접 운영", ag: "광고 대행사" };
const n0 = (v) => Math.round(v).toLocaleString("ko-KR"), n1 = (v) => (Math.round(v * 10) / 10).toLocaleString("ko-KR");
// 보드의 광고 칸: 요약 한 줄 + [설정]
export function adCard(S, nwTag = "", attr = "") {
  const A = CS.adInfo ? CS.adInfo(S) : null; if (!A || !A.show) return ""; css(); css3();
  const sum = A.on ? `월 ${won(A.total)} · ${AD_N[A.mode] || "방식 미정"}${A.fee ? ` <span class="muted">(수수료 ${won(A.fee)} 포함)</span>` : A.mode === "ag" && A.free ? ` <span class="muted">(마케팅 대행 중이라 수수료 없음)</span>` : ""}` : "광고 꺼짐";
  const last = A.last ? `<div class="a6cs-one">지난달: 문의 ${n1(A.last.lead)}건 · 결제 ${A.last.pay}명${A.last.p2 ? `(종합 ${A.last.p2}명)` : ""} · 쓴 돈의 <b class="${A.last.verdict === "bad" ? "bad" : A.last.verdict === "good" ? "good" : ""}">${n1(A.last.x)}배</b></div>` : A.on ? `<div class="a6cs-one">다음 달부터 성적이 나와요.</div>` : "";
  return `<div class="card a6desk a6cs"${attr}><h3><span>광고</span>${nwTag}</h3><div class="row" style="gap:8px;align-items:center"><div class="grow small">${sum}</div><button class="btn sm" data-adopen>설정</button></div>${A.losing ? `<div class="a6cs-one"><b class="bad">최근 석 달을 합치면 손해예요.</b> [설정]에서 금액을 줄이거나 꺼 보세요.</div>` : ""}${A.ask ? `<div class="a6cs-one"><b class="bad">광고 방식을 정해 주세요.</b> 예전 광고비를 지금 방식으로 옮겨 뒀어요.</div>` : ""}${last}</div>`;
}
let adSel = null;
function adHtml(S) {
  const A = CS.adInfo(S); if (!A) return ""; if (!adSel) adSel = { mode: A.mode && (A.mode !== "self" || A.self.ok) ? A.mode : A.self.ok ? "self" : "ag", amt: A.on ? A.ads : 0 };
  const odd = A.on && !A.steps.includes(A.ads) ? A.ads : 0; /* 예전 저장에서 옮겨 온 금액: 바꾸기 전까지 그대로 */
  if (!A.steps.includes(adSel.amt) && adSel.amt !== odd) adSel.amt = A.steps.reduce((a, b) => (Math.abs(b - adSel.amt) < Math.abs(a - adSel.amt) ? b : a), 0);
  const H = A.hist, L = H[H.length - 1], whyLow = (dq, dd) => (dd != null && dd < 0.7 ? `<div class="tiny" style="margin-top:6px"><b class="bad">값이 시세보다 높아 자소서·면접 문의가 결제로 덜 이어져요</b>(지금 시세의 ${dq}% · 결제가 평소의 ${Math.round(dd * 100)}%). 광고는 종합 문의 쪽으로 보거나 [값 바꾸기]를 봐요.</div>` : "");
  const vd = (h) => (h.verdict === "good" ? `<b class="good">남는 광고</b>예요. 쓴 돈의 ${n1(h.x)}배를 벌었어요.` : h.verdict === "even" ? `본전 근처예요(쓴 돈의 ${n1(h.x)}배). 금액이나 방식을 바꿔 가며 보세요.` : `<b class="bad">손해 보는 광고</b>예요(쓴 돈의 ${n1(h.x)}배). 금액을 줄이거나 방식을 바꿔 보세요.`);
  const perf = L ? `<div class="a6desk-card"><div class="row" style="flex-wrap:wrap;gap:2px 8px"><b class="grow" style="white-space:nowrap;flex:1 0 auto">${L.ago <= 0 ? "지난달 광고 성적" : `${L.ago + 1}달 전 광고 성적`}</b><span class="tiny muted">${AD_N[L.m]} · 쓴 돈 ${won(L.cost)}${L.f ? ` (광고비 ${won(L.a)} + 수수료 ${won(L.f)})` : L.w ? " (마케팅 대행 중이라 수수료 없음)" : ""}</span></div>
      <div style="margin-top:6px"><div class="a6cs-adf"><span>노출</span><b>${n0(L.imp)}회</b></div><div class="a6cs-adf"><span>클릭 <i>클릭률 ${n1(L.ctr)}%</i></span><b>${n0(L.clk)}회</b></div><div class="a6cs-adf"><span>문의(DB) <i>클릭의 ${(Math.round(L.l2c * 100) / 100).toLocaleString("ko-KR")}%</i></span><b>${n1(L.lead)}건</b></div><div class="a6cs-adf"><span>결제(새 고객) <i>자소서·면접 ${L.pay - (L.p2 || 0)}명 · 종합 ${L.p2 || 0}명</i></span><b>${L.pay}명</b></div><div class="a6cs-adf"><span>광고로 번 매출</span><b class="gold">${won(L.rev)}</b></div></div>
      <div class="a6cs-adv">한 사람 데려오는 데 <b>${L.cac == null ? "–" : won(L.cac)}</b> · ${vd(L)}</div>
      ${H.length > 1 ? `<div class="a6cs-adt"><span></span><span>쓴 돈</span><span>클릭률</span><span>결제</span><span>몇 배</span>${H.map((h) => `<span>${h.ago <= 0 ? "지난달" : `${h.ago + 1}달 전`}</span><b>${won(h.cost)}</b><b>${n1(h.ctr)}%</b><b>${h.pay}명</b><b>${n1(h.x)}배</b>`).join("")}</div>` : ""}
      ${L.ll >= 1 ? whyLow(L.dq, L.dd) : ""}${L.ms || L.ur ? `<div class="a6cs-adv" style="font-size:12.5px">${L.ms ? `자리가 차서 못 받은 종합 문의 <b>${L.ms}건</b>` : "앞선 달에 넘친 종합 문의가 남아 있어요"}${L.ur ? ` → 새 계약 ${L.un}건을 값 <b class="good">+${L.up}%</b>까지 올려 받음 · 그만큼 매출 <b class="gold">+${won(L.ur)}</b>` : " → 쌓이면 다음 계약부터 값을 더 받아요"}</div>` : ""}<div class="tiny muted" style="margin-top:6px">광고로 온 자소서·면접 고객과 종합컨설팅 같은 전략 고객의 계약 금액, 문의가 넘쳐서 더 받은 값만 센 값이에요. 광고가 없어도 받았을 계약 금액과 후기·소개는 빠져 있어요.</div></div>`
    : A.on ? `<div class="a6desk-card small muted">다음 달부터 성적이 나와요. 노출 → 클릭 → 문의 → 결제 → 매출을 달마다 적어요.</div>` : "";
  const mb = (k, title, lines, ok) => `<button class="${adSel.mode === k ? "on" : ""} ${ok ? "" : "no"}" data-adm="${k}" ${ok ? "" : "aria-disabled=\"true\""}><b>${title}</b>${lines.map((x) => `<span>${x}</span>`).join("")}</button>`;
  const E = A.est(adSel.mode, adSel.amt);
  return `<h2>광고 설정 <button class="x" data-close>✕</button></h2><div class="small muted">금액은 여기서 [이대로 정하기]를 눌러야 바뀌어요. 닫으면 그대로예요.</div>${perf}
    <div class="a6cs-adm">${mb("self", "직접 운영", [`마케팅 ${A.need} · 인별그램 계정 필요`, A.self.ok ? `효율 ×${A.self.eff.toFixed(2)} (마케팅 ${A.mkt}, 오를수록 좋아져요)` : `<b class="bad">모자란 것: ${esc(A.self.why.join(" · "))}</b>`, "수수료 없음"], A.self.ok)}${mb("ag", "광고 대행사에 맡김", ["조건 없음", `효율 ×${A.ag.eff.toFixed(2)} 고정`, A.free ? `<b class="good">마케팅 대행 중이라 수수료 없음</b>` : `수수료 ${Math.round(A.feeR * 100)}%가 따로 나가요`, "광고 집행만 맡아요. 채널을 맡는 마케팅 대행을 쓰는 동안은 수수료가 면제돼요"], true)}</div>
    <div class="small" style="margin-top:12px"><b>한 달 광고비</b></div><div class="a6cs-ads">${A.steps.map((v) => `<button class="${adSel.amt === v ? "on" : ""}" data-adamt="${v}">${v ? won(v) : "0 (끔)"}</button>`).join("")}${odd ? `<button class="${adSel.amt === odd ? "on" : ""}" data-adamt="${odd}" style="flex-basis:100%">지금 ${won(odd)}(예전 금액)</button>` : ""}</div>
    <div class="a6cs-adv">${adSel.amt ? `예상 문의 ${A.strat ? `자소서·면접 <b>+${n1(E.lead)}건</b> · 종합 <b>+${n1(E.lead2)}명</b>` : `<b>+${n1(E.lead)}건</b>`}/달 · 실제 나가는 돈 <b class="gold">월 ${won(E.cost)}</b>${E.fee ? ` <span class="muted">(광고비 ${won(adSel.amt)} + 수수료 ${won(E.fee)})</span>` : adSel.mode === "ag" && A.free ? ` <span class="muted">(마케팅 대행 중이라 수수료 없음)</span>` : ""}` : "광고를 하지 않아요. 나가는 돈 0."}</div>${adSel.amt && A.dem ? whyLow(A.dem.q, A.dem.d) : ""}${A.strat ? "" : `<div class="tiny muted">지금은 자소서·면접 문의만 와요. 종합컨설팅을 열면 광고가 종합 문의도 데려와요.</div>`}
    ${A.strat ? `<div class="tiny muted">종합 자리가 차 있으면 넘친 문의만큼 새 계약 값을 더 받아요(최대 +${A.upMax}%). 광고를 끄면 천천히 돌아와요.${A.up.length ? ` 지금 ${A.up.map(([k, v]) => ({ std: "표준", prem: "프리미엄", top: "최고가" }[k]) + " +" + v + "%").join(" · ")}` : ""}</div>` : ""}<div class="tiny muted">금액을 올릴수록 문의 한 건에 드는 돈이 커져요. 지금: ${A.on ? `${AD_N[A.mode]} · 월 ${won(A.total)}` : "꺼짐"}</div>
    <button class="btn gold" style="width:100%;margin-top:12px;padding:12px" data-adgo>이대로 정하기</button>
    ${A.on ? `<button class="btn" style="width:100%;margin-top:8px" data-adoff>광고 끄기</button>` : ""}`;
}
export function adWin(S, api) {
  if (!D.CSDESK_ON || !CS.adInfo || !CS.adInfo(S)) return; css(); css3(); adSel = null;
  const bind = (w) => {
    w.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => api.closeWin());
    w.querySelectorAll("[data-adm]").forEach((b) => b.onclick = () => { if (b.classList.contains("no")) { api.toast([], "직접 운영은 조건을 채워야 고를 수 있어요"); return; } adSel.mode = b.dataset.adm; draw(); });
    w.querySelectorAll("[data-adamt]").forEach((b) => b.onclick = () => { adSel.amt = +b.dataset.adamt; draw(); });
    w.querySelectorAll("[data-adgo]").forEach((b) => b.onclick = () => { const r = CS.setPolicy(S, adSel.amt ? `desk:ad:${adSel.mode}:${adSel.amt}` : "desk:ad:off"); if (r?.msg) api.toast([], r.msg); if (r?.ok) { api.save(); api.closeWin(); api.render(); } });
    w.querySelectorAll("[data-adoff]").forEach((b) => b.onclick = () => { const r = CS.setPolicy(S, "desk:ad:off"); if (r?.msg) api.toast([], r.msg); api.save(); api.closeWin(); api.render(); });
  };
  const draw = () => { const old = typeof document !== "undefined" ? document.querySelector("#modal .win[data-a6ad]") : null; const html = adHtml(S); if (old) { const top = old.scrollTop; old.innerHTML = html; bind(old); old.scrollTop = top; return; } api.openWin(html, (w) => { w.querySelector(".win")?.setAttribute("data-a6ad", "1"); bind(w); }); };
  draw();
}
