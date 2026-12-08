// 12-05 2차(B-2, 대표 승인): 홈의 "다음 목표 한 줄"을 메인 퀘스트 ⑨ 뒤에도 잇는다.
// 퀘스트 줄이 비면(⑨를 끝냈거나 다음 퀘스트 전) 지금 하는 투잡의 "다음 단계까지" 조건을 홈의 퀘스트 줄 자리에 보여 준다. 누르면 그 투잡 보드로.
// 보드마다 "다음 단계까지"를 만드는 코드가 달라서, 엔진이 이미 내보낸 값을 한 꼴로 읽는 함수 하나(stageGoal)를 둔다. 새 저장 항목 없음(읽기만 한다).
// - stageGoal(S, key, E) → { k, jn 짧은 이름, name 다음 단계 이름, items [{ n, now, need, u, ok, t? }], text?(숫자 대신 글), wait?, end(끝 단계) } 또는 null(값을 못 읽음)
// - homeLine(S, c, sub) → 홈 한 줄 HTML("" = 숨김). 투잡이 둘이면 먼저 시작한 것. 그 투잡이 끝 단계면 다음 투잡, 다 끝 단계면 히든 길 낌새(열리기 전) 한 줄, 그것도 없으면 숨긴다
// CSS 는 style.css 맨 끝 '홈 다음 목표 줄' 칸(.ob-sg). 줄 꼴은 퀘스트 줄(.ob-q)을 그대로 쓴다.
import * as D from "./engine/defs.js";
import * as SJ from "./engine/sj.js";
import * as SYN from "./engine/syn.js";
import * as PR from "./engine/pr.js";
import * as CS from "./engine/cs.js";
import * as INS from "./engine/insta.js";
import * as ABS from "./engine/jobs/abnb_stage.js";
import * as TR from "./engine/jobs/tarot.js";
import * as WN from "./engine/jobs/webnovel.js";
import * as TU from "./engine/jobs/tutoring.js";
import * as CH from "./engine/jobs/chicken.js";
import * as VBS from "./engine/jobs/vibe_stage.js";
import * as CL from "./engine/jobs/club.js";
import * as PS from "./engine/jobs/petsit.js";
import * as CW from "./engine/jobs/carwash.js";
import * as BY from "./engine/jobs/buying.js";
import { hidInfo } from "./engine/hidden.js";
import * as H2 from "./engine/hidden2.js";
import * as S2G from "./engine/s2goal.js"; // 12-08 묶음 C: 끝 단계 2부 목표(취미 모임·타로·파티룸·컨설팅)

// 홈 한 줄에 쓰는 짧은 이름(전체 이름은 D.SIDEJOBS[k].n)
export const SHORT = { pr: "파티룸", cs: "컨설팅", insta: "인별", airbnb: "숙소", ucafe: "무인카페", tarot: "타로", webnovel: "웹소설", tutoring: "과외", chicken: "치킨", vibe: "바이브코딩", club: "취미 모임", petsit: "펫시팅", carwash: "세차", buying: "구매대행" };
export const KEYS = Object.keys(SHORT);
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const I = (n, now, need, u = "") => { n = String(n); const m = u ? null : /^(.*\S)\s*(%|\(만\))$/.exec(n); if (m) { n = m[1]; u = m[2] === "%" ? "%" : "만"; } /* 이름 끝의 단위("재구매율 %" · "한 달 매출(만)")는 숫자 뒤로 */ return { n, now: num(now), need: num(need), u, ok: num(now) >= num(need) }; };
const END = { end: true, items: [] };
const G = (name, items, x) => ({ name: name || "", items: (items || []).filter(Boolean), ...(x || {}) });
// 엔진 단계 함수의 공통 꼴 { next: { name, items: [{ n, now, need, u|unit, won }] } }
const fromNext = (N) => (N && N.next ? G(N.next.name, N.next.items.map((x) => I(x.n, x.now, x.need, x.u || x.unit || (x.won ? "만" : ""))), N.next.wait ? { wait: N.next.wait } : null) : END);

const READ = {
  pr: (S) => (PR.STG_ON ? fromNext(PR.stageNext(S)) : null),
  cs: (S) => { // 책상 판(CSDESK_ON)은 책상 단계, 예전 판은 레벨 조건 글
    if (!S.cs.open) { const st = CS.entrySteps ? CS.entrySteps(S) : null; return st && st.length ? G("개업", [I("개업 준비", st.filter((x) => x.done).length, st.length)]) : null; } // 개업 전: 보드의 '개업 준비' 체크 수
    if (D.CSDESK_ON) { const N = CS.deskNext(S); return N.next ? fromNext(N) : END; }
    const L = D.CS_LEVELS[S.cs.lv]; return L ? G(`Lv${L.lv} ${L.n}`, [], { text: L.c }) : END;
  },
  insta: (S) => { const f = Math.floor(S.ins?.f || 0), lv = INS.lvOf(f), nx = D.INSTA_LV[lv]; return nx ? G(nx.n, [I("팔로워", f, nx.f, "명")]) : END; }, // 보드에는 '다음 단계' 칸이 없다. 등급표(INSTA_LV)의 다음 팔로워 수
  airbnb: (S) => (ABS.on() ? fromNext(ABS.next(S)) : null),
  ucafe: (S) => { const n = S.uc?.stores?.length || 0; return n >= 3 ? END : G(n ? `${n + 1}호점` : "첫 매장", [I("매장", n, n + 1, "곳")]); }, // 단계 칸이 없는 투잡: 매장 수(3곳 = 특전 '자동화 사장' · 엔딩 조건)
  tarot: (S) => fromNext(TR.stageNext(S)),
  webnovel: (S) => { const X = WN.stageNext(S); if (!X || !X.name) return END; return G(X.name, (X.items || []).map((x) => (x.t ? { n: x.n, t: x.t, ok: !!x.ok } : I(x.n, x.now, x.need))), { ...(X.items ? {} : { text: X.need || "" }), goal: !!X.goal }); },
  tutoring: (S) => { const T = S.tutoring; if (!T || T.lv >= 5) return END; return G(`Lv${T.lv + 1} ${TU.LV[T.lv + 1]?.n || ""}`, TU.lvProgress(S).map(([n, a, b]) => I(n, Math.floor(num(a)), b))); },
  chicken: (S, E) => { // 0단계(창업 전)는 엔진 stageNext, 가게를 연 뒤는 보드 요약 칸의 '다음 Lv' 조건(jobs/chicken_ui.js bigPage 와 같은 값)
    const N = CH.stageNext(S); if (N.next) return fromNext(N);
    const C = S.chicken, lv = C.lv, pi = S.pi || 1, st = C.stores || [], s1 = st[0]; if (lv >= 5 || !CH.LV[lv + 1]) return END;
    const best = st.length ? st.reduce((x, y) => (y.rating > x.rating ? y : x)) : null, last = C.hist?.at(-1) || 0, r2 = (v) => Math.round(num(v) * 100) / 100;
    const items = lv === 1 ? [I(`월매출 ${Math.round(CH.LV_K.r2 * pi).toLocaleString("ko-KR")}만 넘긴 달`, Math.min(3, Math.max(0, ...st.map((y) => y.revOk || 0))), 3), I("별점", r2(best?.rating), CH.LV2_STAR)]
      : lv === 2 ? [I("한 달 매출", Math.round(s1?.last?.rev || 0), Math.round(CH.LV_K.r3 * pi), "만"), I("순이익", Math.max(0, Math.round(C.hist?.at(-1) || 0)), Math.round(CH.LV_K.p3 * pi), "만")]
      : lv === 3 ? [I("1호점 투자금 70% 회수", Math.max(0, Math.round(s1?.cum || 0)), Math.round(CH.bepNeedOf(S, s1) * CH.LV_K.bep), "만")]
      : [...(CH.bepFull(S) ? [] : [I("1호점 회수", Math.max(0, Math.round(s1?.cum || 0)), Math.round(CH.bepNeedOf(S, s1)), "만")]), I("매장", st.length, 3, "곳"), I(CH.bepFull(S) ? "치킨 순이익" : "순이익", Math.max(0, Math.round(last)), Math.round((E?.salary ? E.salary(S) : 0) * 1.5), "만")]; // 12-05 2호점은 1호점 투자금을 다 찾은 뒤(그 전엔 회수 칸을 앞에, 두 줄 안에 들게 이름을 줄인다)
    return G(`Lv${lv + 1} ${CH.LV[lv + 1].n}`, items);
  },
  vibe: (S) => fromNext(VBS.next(S)),
  club: (S) => fromNext(CL.stageNext(S)),
  petsit: (S) => fromNext(PS.stageNext(S)),
  carwash: (S) => fromNext(CW.stageNext(S)),
  buying: (S) => { // 보드(jobs/buying_ui.js)의 '다음 단계' 칸과 같은 값
    const B = S.buying, A = BY.BY_BAL, pi = SYN.pi(S), m = B.mode || 1;
    if (m === 1) return G(BY.LV_N[2], [I("비교 글", Math.min(B.postN || 0, A.postNeed), A.postNeed, "편"), I("등록", B.regN || 0, 3), I("운전자금", Math.min(Math.round((B.wc || 0) + BY.tied(B)), Math.round(A.wc0 * pi)), Math.round(A.wc0 * pi), "만")]);
    if (m === 2) return G(BY.LV_N[3], [I("누적 주문", B.done || 0, A.m3.need, "건"), I("별점", Math.round(num(B.rating) * 100) / 100, A.m3.star), I("준비", ["imp", "wh", "cert"].filter((k) => B.up?.[k]).length, 3)]);
    if (m === 3) return G(BY.LV_N[4], [I("본업화 관문", BY.GATES.filter(([k]) => B.g?.[k]).length, BY.GATES.length)]);
    return END;
  },
};

// 14개 투잡 공통: 지금 하는 투잡의 "다음 단계까지" 값. 못 읽으면 null(홈 줄은 건너뛴다)
export function stageGoal(S, k, E) {
  const f = READ[k]; if (!f || !S || !S[k === "insta" ? "ins" : k === "airbnb" ? "ab" : k === "ucafe" ? "uc" : k]) return null;
  let g = null; try { g = f(S, E); } catch (e) { try { console.warn("[다음 목표 줄] 값을 못 읽음", k, e); } catch (e2) {} return null; }
  if (!g) return null;
  let s2 = null; if (g.end) { try { s2 = S2G.goal(S, k); } catch (e) { s2 = null; } } // 12-08 묶음 C: 끝 단계 뒤 목표(끝 단계 표시 end 는 그대로 둔다 — 흐름 계측이 읽는다)
  return { k, jn: SHORT[k] || D.SIDEJOBS[k]?.n || k, ...g, end: !!g.end, ...(s2 ? { s2 } : {}) };
}
// 끝 단계 뒤의 볼거리: 히든 길 낌새(아직 안 열린 것)
export function hidHint(S, k) {
  try { const h = hidInfo(S, k); if (h && !h.open) return { n: "히든 길", t: `낌새를 느꼈어요 · 조건 ${h.k}/${h.m}` }; } catch (e) {}
  try { for (const key of H2.boardKeys(S, k)) { const h = H2.h2Info(S, key); if (h && !h.open && !h.gone) return { n: "히든 길", t: `낌새를 느꼈어요 · 조건 ${h.k2}/${h.m}` }; } } catch (e) {}
  return null;
}
const fmt = (v) => (Number.isInteger(v) ? v.toLocaleString("ko-KR") : String(v));
// 한 줄 글: 못 채운 것을 앞에(좁은 화면에서 말줄임으로 잘리는 쪽이 이미 채운 것이 되게)
// 홈 줄은 좁다(360폭에서 한글 스무 자쯤) → 아직 못 채운 조건만 적고, 이름의 괄호 설명("정기 고객(고급은 두 명 몫)")은 뺀다. 다 채운 조건과 자세한 글은 보드에 있다
const nm = (n) => String(n).replace(/\s*\([^)]*\)/g, "").trim() || String(n);
const one = (x) => (x.t ? `${nm(x.n)} ${x.t}` : `${nm(x.n)} ${fmt(x.now)}/${fmt(x.need)}${x.u || ""}`);
export function goalText(g, all) {
  if (g.wait) return `조건을 다 채웠어요 · ${g.wait}달 뒤 열려요`;
  if (!g.items.length) return g.text || g.name || "";
  const un = g.items.filter((x) => !x.ok);
  if (all) return [...un, ...g.items.filter((x) => x.ok)].map(one).join(" · "); // 읽어 주는 글(aria)에는 다 적는다
  return un.length ? un.map(one).join(" · ") : "조건을 다 채웠어요";
}
// 홈에 보여 줄 투잡 하나: 먼저 시작한 순서(S.sj.active 차례)로 훑어 끝 단계가 아닌 첫 투잡. 다 끝 단계면 히든 길 낌새가 있는 첫 투잡
export function pick(S, E) {
  const act = (S?.sj?.active || []).filter((k) => READ[k]); let hint = null;
  for (const k of act) { const g = stageGoal(S, k, E); if (g && !g.end) return g; if (g?.s2 && !g.s2.done) return { k, jn: g.jn, name: g.s2.name, items: g.s2.items, goal: true, end: false, s2: true }; /* 12-08 묶음 C: 끝 단계 뒤 목표 */ if (g && g.end && !hint) { const h = hidHint(S, k); if (h) hint = { k, jn: g.jn, end: true, hid: h, items: [] }; } }
  return hint;
}
// 홈 한 줄. sub = 퀘스트 줄 아래에 붙는 작은 줄(퀘스트가 여섯 달 넘게 머물 때)
// 12-05 묶음 2(있는 장치 달력 22년 차): 21년 차 결산에서 보여 준 '바꿀 수 있는 엔딩'의 조건 n/m 을 홈 목표 줄 자리에 띄운다(engine/yrcal.js endGoal). 누르는 줄이 아니라 알림 줄
export function endLine(S, c) {
  let g = null; try { g = c.E?.CAL?.endGoal?.(S) || null; } catch (e) { g = null; } if (!g) return "";
  const left = g.conds.filter((x) => !x.ok).map((x) => x.t), body = left.length ? `조건 ${g.have}/${g.m} · 다음: ${left[0]}` : `조건 ${g.m}/${g.m} 다 채웠어요. 끝까지 지키면 돼요`; // 한 줄(말줄임)이라 남은 조건은 첫째만
  return `<div class="ob-q ob-sg ob-end" role="note" aria-label="${c.esc(`엔딩 ${g.n} ${body}`)}"><span class="ob-q-n ob-sg-ic">${c.ic ? c.ic("spark") : "▸"}</span><b>엔딩 「${c.esc(g.n)}」</b><span class="ob-q-g">${c.esc(body)}</span></div>`;
}
export function homeLine(S, c, sub) {
  if (!sub) { const el = endLine(S, c); if (el) return el; }
  const g = pick(S, c.E); if (!g) return "";
  const j = D.SIDEJOBS[g.k] || {}, head = g.hid ? g.hid.n : g.goal ? "다음 목표" : "다음 단계까지", body = g.hid ? g.hid.t : goalText(g);
  return `<button class="ob-q ob-sg${sub ? " ob-sg-sub" : ""}" data-obsg="${c.esc(g.k)}" aria-label="${c.esc(`${j.n || g.jn} ${head} ${g.hid ? body : goalText(g, true)}`)}"><span class="ob-q-n ob-sg-ic">${c.ic ? c.ic(j.ic || "spark") : "▸"}</span><b>${c.esc(g.jn)}</b><span class="ob-q-g">${c.esc(head)}: ${c.esc(body)}</span><i>›</i></button>`;
}
// 12-08 묶음 C: 보드의 '다음 목표' 칸(끝 단계에 닿은 4투잡). 시작 장면 전이면 "" · 이룬 뒤엔 한 줄 요약. 앞으로 올 일은 적지 않는다(지금 목표와 진행만)
export function s2Card(S, k, esc) {
  let g = null; try { g = S2G.goal(S, k); } catch (e) { g = null; } if (!g) return "";
  const e = esc || ((x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]));
  if (g.done) return `<div class="card s2g-card"><h3>${g.quit ? "내려놓은 목표" : "이룬 목표"}: ${e(g.name)} <small>${e(g.line)}</small></h3><div class="tiny muted">${e(g.desc)}</div></div>`;
  const it = g.items.map((x) => `<span class="small">${e(x.n)} <b class="${x.ok ? "good" : ""}">${x.t ? e(x.t) : `${fmt(x.now)}/${fmt(x.need)}${e(x.u)}`}</b></span>`).join("");
  return `<div class="card s2g-card"><h3>다음 목표: ${e(g.name)} <small>${g.pct}%</small></h3><div class="meter"><i style="width:${Math.max(0, Math.min(100, g.pct))}%;background:var(--gold)"></i></div><div class="row wrap" style="gap:4px 12px;margin-top:6px">${it}</div><div class="tiny muted" style="margin-top:6px">${e(g.desc)}</div></div>`;
}
