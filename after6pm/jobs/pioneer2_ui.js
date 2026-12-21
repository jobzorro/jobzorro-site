// 취미 개척 2묶음 화면(12-17). pioneer_ui.js 보드에 붙는다: 모임 탭(첫 모임 · 두 번째 모임) · 유행 카드 · 비슷한 모임 카드(원조의 증거) · 유명인 카드 · 운영진 카드 · 두 번째 모임 열기/만들기/보드
// 스위치 PN2_ON 이 꺼지면 아무것도 그리지 않는다. 클래스 이름은 a6pn2- 로 시작한다(사이트 공통 CSS와 안 겹치게)
// 시험 주소: #auto18-pioneer-pnst3 뒤에 -pnboom · -pncp · -pncptv · -pnce(_s003) · -pncreg · -pnrole · -pnroleon · -pntwo · -pntwo0 · -pnsplit
import * as PN from "../engine/jobs/pioneer.js";
import * as P2 from "../engine/jobs/pioneer2.js";

const X = P2.X;
let TAB = 0, PICK = null, MK2 = null, SHUT = false; // TAB: 보고 있는 모임 · PICK: 운영진 고르는 칸 "gi:role" · MK2: 두 번째 모임 이름 짓기(저장 안 함) · SHUT: 닫기 확인
export const on = (c) => !!c.D.PN2_ON;
export function css() {
  if (typeof document === "undefined" || document.getElementById("a6pn2-css")) return;
  const st = document.createElement("style"); st.id = "a6pn2-css";
  st.textContent = `.a6pn2-tabs{display:flex;gap:6px;margin:8px 0 2px}.a6pn2-tabs button{flex:1;min-width:0;padding:8px 6px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.a6pn2-tabs button.on{border-color:var(--gold);background:rgba(255,196,80,.14);font-weight:800}
.a6pn2-boom{border:1px solid var(--gold);background:linear-gradient(135deg,rgba(255,196,80,.16),transparent)}
.a6pn2-wave{display:flex;align-items:flex-end;gap:2px;height:30px;margin-top:6px}.a6pn2-wave i{flex:1;min-width:0;border-radius:2px 2px 0 0;background:var(--panel2)}.a6pn2-wave i.on{background:var(--gold)}.a6pn2-wave i.now{background:var(--red)}
.a6pn2-ev{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.a6pn2-ev span{font-size:11.5px;padding:2px 8px;border-radius:999px;border:1px solid var(--line);color:var(--muted)}
.a6pn2-role{display:flex;gap:8px;align-items:center;margin-top:6px;padding:7px 9px;border-radius:10px;background:var(--panel2);font-size:13px}.a6pn2-role .ic{font-size:20px;flex:none}.a6pn2-role .q{flex:1;min-width:0}.a6pn2-role .q i{display:block;font-style:normal;font-size:11.5px;color:var(--muted)}
.a6pn2-role button{flex:none;padding:5px 9px;border-radius:9px;border:1px solid var(--line);background:transparent;color:inherit;font-size:12px}.a6pn2-role button.g{border-color:var(--gold)}
.a6pn2-pick{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px 28px}.a6pn2-pick button{padding:6px 9px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font-size:12.5px;text-align:left}.a6pn2-pick button i{display:block;font-style:normal;font-size:11px;color:var(--muted)}.a6pn2-pick button.f1{border-color:var(--green)}.a6pn2-pick button.f-1{opacity:.7}
.a6pn2-mem{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.a6pn2-mem>span{font-size:12px;padding:4px 8px;border-radius:10px;background:var(--panel2)}.a6pn2-mem>span i{font-style:normal;color:var(--muted);margin-left:4px}
.a6pn2-rel{display:inline-block;width:38px;height:6px;border-radius:999px;background:rgba(255,255,255,.14);vertical-align:middle;margin-left:4px;overflow:hidden}.a6pn2-rel b{display:block;height:100%;background:var(--green)}
.a6pn2-ce{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.a6pn2-ce span{font-size:12px;padding:4px 9px;border-radius:999px;border:1px solid var(--line)}.a6pn2-ce span.on{border-color:var(--gold);color:var(--gold)}
.a6pn2-wk{display:flex;gap:6px;margin-top:6px}.a6pn2-wk i{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;border:1px dashed var(--line);color:var(--muted)}.a6pn2-wk i.on{border-style:solid;background:var(--green);color:#08110a;font-weight:900}`;
  document.head.appendChild(st);
}
const won1 = (c, v) => (v > 0 && v < 1 ? `${Math.max(1, Math.round(v * 10))}천 원` : c.won(v)); // 1만 밑은 천 원 단위(달 알림과 맞게)
const relW = (v) => (v >= 80 ? "든든함" : v >= 60 ? "가까움" : v >= 40 ? "보통" : v >= 25 ? "서먹함" : "식는 중");
const relBar = (v) => `<span class="a6pn2-rel"><b style="width:${Math.max(4, Math.min(100, v))}%;${v < 35 ? "background:var(--red)" : ""}"></b></span>`;

// 모임 탭: 두 번째 모임이 있을 때만
export function tabs(c) {
  if (!on(c)) return ""; const g1 = P2.g2(c.S), g0 = PN.grp(c.S); if (!g1?.hb) { TAB = 0; return ""; }
  const nm1 = g1.made ? `「${g1.nm}」` : `${PN.hobOf(g1)?.n || "둘째"} · 이름 짓기 전`;
  return `<div class="a6pn2-tabs"><button class="${TAB === 0 ? "on" : ""}" data-pn2tab="0">첫 모임 「${c.esc(g0.nm)}」</button><button class="${TAB === 1 ? "on" : ""}" data-pn2tab="1">${c.esc(nm1)}</button></div>`;
}
export const tab = () => TAB;

// 유행 카드: 유행 중(물결 막대) · 지난 유행 기록
function boomCard(c) {
  const { S, esc } = c, T = S.pioneer, B = T.bm; if (!B || (!B.on && !B.passed)) return "";
  if (B.on) {
    const H = X.BOOM[PN.grp(S).hb] || {}, a = S.t - B.on.t0, L = B.on.L, N = Math.min(24, L);
    const wave = Array.from({ length: N }, (_, i) => { const t = Math.round(i * L / N); return `<i class="${t < a ? "on" : t === a || (t > a && Math.round((i - 1) * L / N) < a) ? "now" : ""}" style="height:${Math.round(30 + 70 * (t < L * 0.3 ? 0.4 + 2 * t / L : t < L * 0.7 ? 1 : Math.max(0.3, 1 - (t - 0.7 * L) / (0.3 * L) * 0.7)))}%"></i>`; }).join("");
    return `<div class="card a6pn2-boom"><div class="row"><b>🌊 유행이 왔다</b><span class="grow"></span><span class="tiny">${B.on.tv ? "방송 탄 뒤" : "입소문"}</span></div>
      <div class="small" style="margin-top:4px">계기: ${esc(H.why || "")}</div><div class="a6pn2-wave">${wave}</div>
      <div class="tiny muted" style="margin-top:4px">문의가 몰리고 클래스가 금방 찬다. 유행은 언젠가 지나간다. 남는 건 진짜 하는 사람들.</div></div>`;
  }
  return `<div class="card"><div class="row"><b>🌊 지나간 유행</b><span class="grow"></span><span class="tiny muted">${B.passed}번 넘김</span></div><div class="tiny muted">유행이 지나도 이름은 남았다. 문의도 예전보다 조금 많다.</div></div>`;
}
// 비슷한 모임 카드: 운영자 · 지금 관계 · 원조의 증거
function cpCard(c) {
  const { S, esc } = c, T = S.pioneer, k = P2.cpNow(S); if (!k) { const gone = (T.cp?.L || []).filter((x) => x.gone).length; return gone ? `<div class="tiny muted" style="margin:6px 2px 0">원조를 지켜 냈다 · 간판 내린 비슷한 모임 ${gone}곳</div>` : ""; }
  const O = P2.originOf(S), mode = k.mode === "ally" ? ["연합", "good"] : k.mode === "duel" ? ["맞서는 중", "bad"] : k.mode === "watch" ? ["지켜보는 중", "muted"] : ["새로 생김", "muted"], pw = k.str >= 0.5 ? "셈" : k.str >= 0.25 ? "보통" : "약해지는 중";
  return `<div class="card"><div class="row"><b>👀 「${esc(k.nm)}」</b><span class="grow"></span><span class="tiny ${mode[1]}">${mode[0]}</span></div>
    <div class="tiny muted">운영자 ${esc(k.who)} 씨 · 기세 ${pw}${k.mode === "ally" ? " · 서로 사람을 조금씩 보내요" : " · 내 쪽 관심 보인 사람과 문의를 조금 가져가요"}</div>
    <div class="tiny" style="margin-top:6px"><b>원조의 증거</b></div><div class="a6pn2-ev">${O.L.map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>`;
}
// 유명인 카드
function ceCard(c) {
  const { S, esc } = c, T = S.pioneer, C = T.ce; if (!C?.n) return "";
  const L = X.CELEB.filter((k) => C.seen[k.id] != null), reg = C.reg ? P2.celebOf(C.reg) : null;
  return `<div class="card"><div class="row"><b>⭐ 다녀간 유명인</b><span class="grow"></span>${reg ? `<span class="tiny good">단골 레슨 중</span>` : ""}</div>
    <div class="a6pn2-ce">${L.map((k) => `<span class="${reg && reg.id === k.id ? "on" : ""}">${esc(k.job)} ${esc(k.nm)}</span>`).join("")}</div>
    ${reg ? `<div class="tiny muted" style="margin-top:6px">${esc(reg.nm)} 개인 레슨: 한 달에 두 번 · 레슨비 달 ${c.won(C.lastPay || P2.regPayOf(S))}쯤 · 스태미너 달마다 −${P2.P2B.ce.regHp}</div>` : ""}</div>`;
}
// 운영진 카드(모임마다)
function rolesCard(c, gi) {
  const { S, esc, won, E } = c, T = S.pioneer, g = T.groups[gi], ms = P2.membersOf(S, gi), lockG = gi === 0 && PN.stageOf(S) < P2.P2B.role.g;
  if (!g?.made) return "";
  if (!ms.length) return `<div class="card"><b>운영진</b><div class="tiny muted" style="margin-top:4px">모임에 자주 오는 단골이 생기면 이름이 붙어요. 단골에게 운영진을 맡길 수 있어요.</div></div>`;
  const row = (role) => {
    const R = X.ROLES[role], m = P2.holder(S, gi, role), key = `${gi}:${role}`, f = m ? P2.fitOf(m, role) : 0;
    const pick = PICK === key ? `<div class="a6pn2-pick">${ms.filter((x) => !m || x.id !== m.id).map((x) => { const ff = P2.fitOf(x, role), rr = P2.roleOf(S, x.id), why = E.canAct(S, "pn_role", `${gi}:${role}:${x.id}`); return `<button class="f${ff}" data-act="pn_role" data-arg="${gi}:${role}:${x.id}" ${why ? `data-why="${esc(why)}" style="opacity:.5"` : ""}>${esc(x.nm)} · ${esc(X.FIT_N[ff])}<i>${esc(X.TRAIT[x.tr]?.n || "")}${rr ? ` · 지금 ${esc(X.ROLES[rr[1]].n)}` : ""}</i></button>`; }).join("") || `<span class="tiny muted">맡길 단골이 없어요</span>`}</div>` : "";
    return `<div class="a6pn2-role"><span class="ic">${R.ic}</span><div class="q"><b>${esc(R.n)}</b> ${m ? `· ${esc(m.nm)} 씨 <span class="tiny ${f > 0 ? "good" : f < 0 ? "bad" : "muted"}">${esc(X.FIT_N[f])}</span>` : `<span class="tiny muted">비어 있음</span>`}<i>${esc(R.d)}</i></div>
      ${lockG ? "" : `<button class="g" data-pn2pick="${key}">${PICK === key ? "닫기" : m ? "바꾸기" : "맡기기"}</button>${m ? `<button data-act="pn_role" data-arg="${gi}:${role}:">비우기</button>` : ""}`}</div>${pick}`;
  };
  const pay = gi === 0 ? `<div class="row" style="margin-top:8px;gap:6px;align-items:center"><span class="small grow">수고비 <b>${T.pay ? "주는 중" : "안 줌"}</b> <span class="tiny muted">한 사람에 달 ${won(Math.round(P2.P2B.role.pay * c.SYN.pi(S)))}</span></span><button class="btn sm" data-act="pn_pay" data-arg="${T.pay ? "off" : "on"}">${T.pay ? "끄기" : "주기"}</button></div>` : "";
  return `<div class="card"><div class="row"><b>운영진</b><span class="grow"></span><span class="tiny muted">${lockG ? `${esc(PN.GR[P2.P2B.role.g])}부터 맡길 수 있어요` : "단골 성격에 맞는 자리를 주면 더 잘해요"}</span></div>
    ${Object.keys(X.ROLES).map(row).join("")}
    <div class="tiny" style="margin-top:8px"><b>단골</b></div><div class="a6pn2-mem">${ms.map((x) => { const rr = P2.roleOf(S, x.id), cid = x.ext ? x.id : x.cid, fs = c.D.PN3_ON && cid && E.CHAR[cid] && c.face ? c.face(cid) : null; /* 12-17 3묶음: 기존 인물·이름 붙은 단골은 얼굴 + 누르면 인물 창 */ return `<span${fs ? ` data-char="${cid}"` : ""}>${fs ? `<img class="a6pn3-f" src="${fs}" alt="">` : ""}${esc(x.nm)}<i>${esc(x.who || "")} · ${esc(X.TRAIT[x.tr]?.n || "")}${rr ? ` · ${esc(X.ROLES[rr[1]].n)}` : ""}</i> ${relBar(x.rel)} <i>${relW(x.rel)}</i></span>`; }).join("")}</div>${pay}</div>`;
}
// 두 번째 모임 열기 카드(첫 모임 보드 맨 아래)
function open2Card(c) {
  const { S, esc } = c, T = S.pioneer; if (P2.g2(S)?.hb) return "";
  const why = P2.open2Why(S); if (why && PN.stageOf(S) < P2.P2B.two.g) return "";
  const L = P2.cands2(S), nmOf = (k) => (/^old:/.test(k) ? c.D.HOBBIES[k.slice(4)]?.n : PN.HOBS[k]?.n) || k, icOf = (k) => (/^old:/.test(k) ? "🎟️" : PN.HOBS[k]?.ic || "✨");
  return `<div class="card"><div class="row"><b>모임 하나 더</b><span class="grow"></span><span class="tiny muted">${why ? esc(why) : "고르면 이름 짓기로"}</span></div>
    <div class="tiny muted">다른 취미로 모임을 하나 더 연다. 한 달에 ${P2.P2B.two.meets}번 · 참가비는 첫 모임보다 적다. 두 모임이 서로 손님을 조금 보낸다.</div>
    <div class="a6pn-chips" style="margin-top:6px">${L.map((k) => `<button data-act="pn_open2" data-arg="${esc(k)}" ${why ? `data-why="${esc(why)}" style="opacity:.5"` : ""}>${icOf(k)} ${esc(nmOf(k))}<i>${/^old:/.test(k) ? "다니던 취미" : "새로 개척"}</i></button>`).join("")}</div></div>`;
}
// 첫 모임 보드에 붙는 카드들
export const cardsTop = (c) => (on(c) ? `${boomCard(c)}${cpCard(c)}${ceCard(c)}` : "");
export const cardsLow = (c) => (on(c) ? `${rolesCard(c, 0)}${P2.holders(c.S).length ? c.actRow("pn_thanks", undefined, undefined, `고마움을 표시한다 · 회식비 ${c.won(P2.thxCost(c.S))} · 운영진과 사이 +`) : ""}${open2Card(c)}` : "");
// 두 번째 모임: 이름 짓기
function make2Card(c) {
  const { S, esc } = c, g = P2.g2(S), H = PN.hobOf(g);
  if (!MK2 || MK2.hb !== g.hb) { const L = H?.like || { w: "cafe", p: "work", m: "play" }; MK2 = { hb: g.hb, w: L.w || "cafe", p: L.p || "work", m: L.m || "play", nm: g.nm || "" }; }
  const grp = (k) => `<div class="a6pn-grp"><div class="k">${PN.WAYS[k].n}</div><div class="a6pn-chips">${Object.entries(PN.WAYS[k].L).map(([v, x]) => `<button class="${MK2[k] === v ? "on" : ""}" data-pn2way="${k}:${v}">${esc(x.n)}${H?.like?.[k] === v ? " ✨" : ""}<i>${esc(x.d)}</i></button>`).join("")}</div></div>`;
  return `<div class="card"><h3>${H?.ic || "✨"} ${esc(H?.n || "")} <small>두 번째 모임 이름 짓기</small></h3><div class="small">첫 모임과 다른 이름으로. 한 달에 ${P2.P2B.two.meets}번 모인다.</div>
    <div class="row" style="margin-top:10px;gap:8px;align-items:center"><input class="a6pn-name grow" data-pn2name maxlength="12" placeholder="${esc((H?.n || "").slice(0, 8))} 모임" value="${esc(MK2.nm)}"><span class="tiny muted" data-pn2len>${PN.cleanName(MK2.nm).length}/12</span></div>
    ${grp("w")}${grp("p")}${grp("m")}
    <button class="btn gold" style="width:100%;margin-top:12px" data-pn2make>이 이름으로 시작 <span class="tiny">⚡1</span></button>
    <button class="btn sm" style="width:100%;margin-top:6px" data-act="pn_close2" data-arg="yes">그만두기</button></div>`;
}
// 두 번째 모임 보드
export function board2(c) {
  const { S, esc, won, actRow } = c, T = S.pioneer, g = P2.g2(S); if (!g?.hb) { TAB = 0; return ""; }
  if (!g.made) return make2Card(c);
  const H = PN.hobOf(g), W = PN.WAYS, L = g.last, MW = P2.P2B.two.meets, used = T.rcT === S.t;
  const head = `<div class="card"><h3>「${esc(g.nm)}」 <small>두 번째 모임</small></h3>
    <div class="row wrap" style="gap:4px;margin-top:2px"><span class="tag">${H?.ic || ""} ${esc(H?.n || "")}</span><span class="tag">${esc(W.w.L[g.way.w].n)}</span><span class="tag">${esc(W.p.L[g.way.p].n)}</span><span class="tag">${esc(W.m.L[g.way.m].n)}</span>${g.old ? `<span class="tag">다니던 취미</span>` : ""}</div>
    <div class="tiny muted" style="margin-top:6px">등급은 첫 모임을 따라가요. 참가비는 첫 모임보다 적어요.</div></div>`;
  const meet = `<div class="card"><div class="row"><b>이번 달 모임</b><span class="grow"></span><span class="tiny muted">한 달 ${MW}번</span></div>
    <div class="a6pn2-wk">${Array.from({ length: MW }, (_, i) => `<i class="${i < g.meetM ? "on" : ""}">${i < g.meetM ? "✓" : i + 1}</i>`).join("")}</div>
    <div class="row" style="margin-top:10px"><b>모이는 사람 ${g.fans}명</b><span class="grow"></span><span class="tiny muted">한 번에 ${P2.cap2(S)}명까지</span></div>
    <div class="tiny muted" style="margin-top:4px">관심 보인 사람 ${g.fresh}명${L ? ` · 지난달 남은 사람 +${L.inN} · 나간 사람 −${L.outN}` : ""}${L && (L.x || L.y) ? ` · 첫 모임에서 온 관심 +${L.x} · 첫 모임으로 보낸 관심 +${L.y}` : ""}${L?.vc ? ` · 부모임장이 ${L.vc}번 대신 열었어요` : ""}</div></div>${actRow("pn_meet", "1", `「${g.nm}」 모임 열기`, "두 번째 모임을 한 번 연다")}${c.meetAllBtn ? c.meetAllBtn(c, "1") : ""}`;
  const rc = `<div class="card"><div class="row"><b>사람 모으기</b><span class="grow"></span><span class="tiny ${used ? "good" : "muted"}">${used ? `이번 달: ${esc(PN.RECRUIT[T.rcLast]?.n || "")} ✓` : "두 모임 합쳐 한 달에 카드 하나 ⚡1"}</span></div>
    <div class="a6pn-rc">${Object.entries(PN.RECRUIT).map(([k, x]) => { const why = c.E.canAct(S, "pn_recruit", "1:" + k); return `<button data-act="pn_recruit" data-arg="1:${k}" ${why ? `data-why="${esc(why)}" style="opacity:.5"` : ""}>${x.ic} <b>${esc(x.n)}</b><i>${esc(why && !used ? why : x.d)}</i></button>`; }).join("")}</div></div>`;
  const led = `<div class="card"><div class="kv"><div><div class="k">참가비(한 명)</div><div class="v">${won1(c, P2.fee2(S))}</div></div><div><div class="k">재료·자리(한 명)</div><div class="v bad">${P2.mat2(S) < 0.05 ? "거의 없음" : won1(c, P2.mat2(S))}</div></div><div><div class="k">지난달 남은 돈</div><div class="v ${L && L.profit < 0 ? "bad" : "good"}">${L ? won(L.profit) : "-"}</div></div></div></div>`;
  const shut = `<div class="card"><div class="row"><span class="small grow">모임 닫기 <span class="tiny muted">회원 일부는 첫 모임으로 와요</span></span>${SHUT ? `<button class="btn sm" data-act="pn_close2" data-arg="yes">정말 닫기</button><button class="btn sm" data-pn2shut="0">아니요</button>` : `<button class="btn sm" data-pn2shut="1">닫기</button>`}</div></div>`;
  return `${head}${meet}${rc}${led}${rolesCard(c, 1)}${shut}`;
}
export function bind(c) {
  if (typeof document === "undefined" || !on(c)) return;
  c.q("[data-pn2tab]", (el) => { TAB = +el.dataset.pn2tab || 0; PICK = null; SHUT = false; c.render(); });
  c.q("[data-pn2pick]", (el) => { PICK = PICK === el.dataset.pn2pick ? null : el.dataset.pn2pick; c.render(); });
  c.q("[data-pn2shut]", (el) => { SHUT = el.dataset.pn2shut === "1"; c.render(); });
  c.q("[data-pn2way]", (el) => { const [k, v] = el.dataset.pn2way.split(":"); MK2[k] = v; c.render(); });
  const inp = document.querySelector("[data-pn2name]"); if (inp) inp.addEventListener("input", () => { MK2.nm = inp.value; const w = document.querySelector("[data-pn2len]"); if (w) w.textContent = `${PN.cleanName(inp.value).length}/12`; });
  document.querySelectorAll('[data-act="pn_role"],[data-act="pn_open2"],[data-act="pn_close2"]').forEach((el) => el.addEventListener("pointerdown", () => after(el.dataset.act))); /* 누르기 직전에 고르는 칸·탭 정리(행동 뒤 다시 그릴 때 반영) */
  c.q("[data-pn2make]", () => { const nm = PN.cleanName(MK2.nm); if (nm.length < 2) return c.toast(["이름은 2~12자로 지어요"], ""); if (nm === PN.grp(c.S).nm) return c.toast(["첫 모임과 다른 이름으로 지어요"], ""); c.doAct("pn_make2", `${MK2.w}|${MK2.p}|${MK2.m}|${nm}`); });
}
// 행동 뒤 상태 정리(역할을 맡기면 고르는 칸을 닫는다 · 두 번째 모임을 열면 그 탭으로)
export function after(id) { if (id === "pn_role") PICK = null; if (id === "pn_open2") TAB = 1; if (id === "pn_close2") { TAB = 0; SHUT = false; } }
// 시험 주소
export function demo(c, h) { if (/-pntwo0?(?=-|$)/.test(h)) TAB = 1; return P2.demo2(c.S, h); }
