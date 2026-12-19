// 취미 개척 3묶음 화면(12-17). pioneer_ui.js 보드에 붙는다: 나만의 기술 카드 · 첫 세 명 카드 · 관심 회원(기존 인물) 카드. 얼굴을 누르면 인물 창(data-char)
// 스위치 PN3_ON 이 꺼지면 아무것도 그리지 않는다. 클래스 이름은 a6pn3- 로 시작한다(사이트 공통 CSS와 안 겹치게)
// 시험 주소: #auto18-pioneer-pnst3 뒤에 -pnfan · -pnfanknown · -pnextrole · -pnf3 · -pnlove · -pnfate_teacher|rival|wed|fade · -pntech · -pntech2
import * as PN from "../engine/jobs/pioneer.js";
import * as P2 from "../engine/jobs/pioneer2.js";
import * as P3 from "../engine/jobs/pioneer3.js";

const X3 = P3.X3;
export const on = (c) => !!c.D.PN3_ON;
export function css() {
  if (typeof document === "undefined" || document.getElementById("a6pn3-css")) return;
  const st = document.createElement("style"); st.id = "a6pn3-css";
  st.textContent = `.a6pn3-f{width:26px;height:26px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:5px;background:var(--panel2)}
.a6pn3-row{display:flex;gap:8px;align-items:center;margin-top:6px;padding:7px 9px;border-radius:10px;background:var(--panel2);font-size:13px;border:0;color:inherit;width:100%;text-align:left}
.a6pn3-row .fc{width:38px;height:38px;flex:none;border-radius:50%;overflow:hidden;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px}.a6pn3-row .fc img{width:100%;height:100%;object-fit:cover}
.a6pn3-row .q{flex:1;min-width:0}.a6pn3-row .q i{display:block;font-style:normal;font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis}
.a6pn3-tag{flex:none;font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid var(--line);color:var(--muted)}.a6pn3-tag.g{border-color:var(--gold);color:var(--gold)}.a6pn3-tag.b{border-color:var(--red);color:var(--red)}.a6pn3-tag.ok{border-color:var(--green);color:var(--green)}
.a6pn3-tk{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.a6pn3-tk div{border-radius:10px;padding:7px;font-size:12px;border:1px dashed var(--line);color:var(--muted);min-height:44px}.a6pn3-tk div.on{border:1px solid var(--gold);color:inherit;background:rgba(255,196,80,.10)}.a6pn3-tk b{display:block;font-size:12.5px}`;
  document.head.appendChild(st);
}
const relW = (v) => (v >= 80 ? "든든함" : v >= 60 ? "가까움" : v >= 40 ? "보통" : v >= 25 ? "서먹함" : "식는 중");
const faceOf = (c, id) => { try { return c.face ? c.face(id) : null; } catch (e) { return null; } };
const fc = (c, id, nm) => { const f = id && c.E.CHAR[id] ? faceOf(c, id) : null; return `<span class="fc">${f ? `<img src="${f}" alt="">` : c.esc(String(nm || "?").slice(-2, -1) || "?")}</span>`; };

// 나만의 기술(실력 막대 아래)
export function tech(c) {
  if (!on(c)) return ""; const { S, esc } = c, T = S.pioneer; if (!T?.x3) return "";
  const L = P3.techList(S), cell = (i) => { const j = T.x3.tech?.[i], t = j != null ? L[i]?.[j] : null; return t ? `<div class="on"><b>✦ ${esc(t.n)}</b>${esc(P3.techD(S, t))}</div>` : `<div><b>🔒 ${i + 1}번째 기술</b>실력 '${esc(PN.cellOf(PN.SKILL_CELLS, X3.TECH_AT[i]))}'</div>`; };
  return `<div class="card"><div class="row"><b>나만의 기술</b><span class="grow"></span><span class="tiny muted">${Object.keys(T.x3.tech || {}).length}/3</span></div><div class="tiny muted">이 분야에서 나만 하는 것. 실력이 칸을 넘을 때 하나씩 고른다.</div><div class="a6pn3-tk">${[0, 1, 2].map(cell).join("")}</div></div>`;
}
// 첫 세 명 + 관심 회원(기존 인물)
export function people(c) {
  if (!on(c)) return ""; const { S, esc } = c, T = S.pioneer; if (!T?.x3) return "";
  const f3 = P3.f3Of(S), ext = Object.keys(T.ext || {}).filter((id) => P2.memOf(S, id) && !f3.some((x) => x.cid === id));
  const fateTag = (x, m) => { const R = x.cid ? S.rel?.[x.cid] : null; if (R?.spouse) return `<span class="a6pn3-tag g">배우자</span>`; if (R?.lover) return `<span class="a6pn3-tag g">연인</span>`; /* 12-17 QA: 지금 관계 기준 */ const k = (x.fate === "love" ? null : x.fate) || (m ? null : "fade"), L = { teacher: "g", wed: "ok", love: "g", rival: "b", fade: "", stay: "ok" }; return k ? `<span class="a6pn3-tag ${L[k] || ""}">${esc(X3.FATE_N[k])}</span>` : `<span class="a6pn3-tag">함께하는 중</span>`; };
  const f3Card = f3.length ? `<div class="card"><div class="row"><b>첫 세 명</b><span class="grow"></span><span class="tiny muted">이 취미의 첫 수강생</span></div>
    ${f3.map((x) => { const m = P3.f3Mem(S, x), rr = m && P2.roleOf(S, m.id), lv = x.cid && S.rel?.[x.cid]; return `<button class="a6pn3-row" ${x.cid && c.E.CHAR[x.cid] ? `data-char="${x.cid}"` : ""}>${fc(c, x.cid, x.nm)}<span class="q"><b>${esc(x.nm)}</b> <span class="tiny muted">${esc(x.job || "")}</span><i>${esc(x.line || "")}${m ? ` · 모임 사이 ${relW(m.rel)}` : ""}${rr ? ` · ${esc(P2.X.ROLES[rr[1]].n)}` : ""}${lv ? ` · 호감 ${Math.round(lv.aff)}` : ""}</i></span>${fateTag(x, m)}</button>`; }).join("")}</div>` : "";
  const extCard = ext.length ? `<div class="card"><div class="row"><b>관심 회원</b><span class="grow"></span><span class="tiny muted">${ext.length}명 · 누르면 인물 창</span></div><div class="tiny muted">이 취미 얘기를 듣고 찾아온 아는 얼굴들. 단골처럼 운영진도 맡길 수 있다.</div>
    ${ext.map((id) => { const m = P2.memOf(S, id), ch = c.E.CHAR[id], rr = P2.roleOf(S, id), a = S.rel?.[id]?.aff; return `<button class="a6pn3-row" data-char="${id}">${fc(c, id, ch.name)}<span class="q"><b>${esc(ch.name)}</b> <span class="tiny muted">${esc(ch.job || "")}</span><i>${esc(P2.X.TRAIT[m.tr]?.n || "")} · 모임 사이 ${relW(m.rel)}${a != null ? ` · 호감 ${Math.round(a)}` : ""}${m.gi ? " · 두 번째 모임" : ""}</i></span>${rr ? `<span class="a6pn3-tag g">${esc(P2.X.ROLES[rr[1]].n)}</span>` : ""}</button>`; }).join("")}</div>` : "";
  return f3Card + extCard;
}
// 시험 주소
export function demo(c, h) { return P3.demo3(c.S, h, c.E.R ? c.E.R(c.S) : null); }
