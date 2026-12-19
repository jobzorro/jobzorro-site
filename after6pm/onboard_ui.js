// 12-03 온보딩 재설계(온보딩 C): 해금 사다리 · 메인 퀘스트 ①~⑨ · "새로 열림" 카드 · 첫 달 화면 안내(5곳) · 지도의 투잡 골목.
// 새 규칙 판(S.ob)에만 쓴다. 예전 저장(S.ob 없음)은 이 파일을 거치지 않고 예전 화면 그대로.
// - 해금 사다리(시안 3번): 1~3달은 회사·몸·취미만. 아직 안 열린 화면·행동·지도 장소는 자물쇠 없이 숨긴다. 열리는 달에 "새로 열림" 카드 한 장.
// - 시험 판(flags.noProbation)은 사다리를 건너뛴다(예전 시험 주소가 그대로 돌게).
// 저장 칸: S.obq = { c: 행동 횟수(퀘스트용), done: { 퀘스트 번호: 끝낸 달 }, miss: { 번호: 지나간 달 } } · S.obU = "새로 열림" 카드를 보여 준 마지막 달 · S.obTour = 첫 달 안내를 봤다(1)
// CSS 클래스는 모두 ob- 로 시작한다(style.css 맨 끝 '온보딩 C' 칸).
import * as SJ from "./engine/sj.js";
import { TUT_ON } from "./engine/defs.js";

export const obOn = (S) => !!S?.ob && !S?.flags?.noProbation;
const T = (S) => S?.t ?? 0;

// ── 해금 사다리 ──
// 화면(전체 메뉴·아래 탭): 몇 달째(t)부터 보이나. 투잡 탐색은 엔진이 4개월 차에 sj.open 을 켠다
const PAGE_T = { people: 1, hobby: 2 };
export function pageOk(S, k) { if (!obOn(S)) return true; if (k === "sj") return !!S.sj?.open && T(S) >= SJ.OB.open; return T(S) >= (PAGE_T[k] ?? 0); } // 투잡 화면은 4개월 차 전에는 없다(취미에서 먼저 발견해도)
// 행동: 없는 것은 0(처음부터)
const ACT_T = { workout: 1, pt: 1, run_crew: 1, co_lunch: 1, office_chat: 1, course: 2, hb_go: 2, beauty: 2, drink: 2, drink_fancy: 2, exhibit: 2, trend_walk: 2, book_club: 2, cafe_work: 2, network_lunch: 2,
  visit_parents: 3, sj_youtube: 3, sj_report: 3, sj_visit: 4, univ_walk: 4, sj_interview: 5, sj_seminar: 5, sj_senior: 5, dating_app: 5, cowork: 5, sj_prep: 6, house_tour: 6, house_search: 6, co_project: 9, co_resume: 12 };
export function actOk(S, id) { if (!obOn(S)) return true; if (/^sj_/.test(id) && !pageOk(S, "sj")) return false; return T(S) >= (ACT_T[id] ?? 0); }
// 지도 핀(핀 이름 = map_data.js pins 의 키, 동네 장소는 loc)
const PIN_T = { home: 0, office: 0, gym: 1, library: 1, cafe: 2, pub: 2, hobby: 2, hotplace: 2, parents: 3, sjst: 4, univ: 4, officest: 5, online: 5, realty: 6, newtown: 12 };
export function pinOk(S, k) { if (!obOn(S)) return true; if (k === "sjst") return !!S.sj?.open && T(S) >= PIN_T.sjst; return T(S) >= (PIN_T[k] ?? 0); }
// 느낌표가 보이는 곳인가(숨긴 장소의 느낌표는 세지도 않는다). q = { rg, loc }
export function bangOk(S, q) { if (!obOn(S) || !q) return true; const rg = q.rg; if (rg === "company") return true; if (rg === "town") return pinOk(S, q.loc); return pinOk(S, rg === "hot" ? "hotplace" : rg); }
// 첫 달 홈의 '바로 하기'
export const FIRST_ACTS = ["work_hard", "overtime", "study", "rest"];
export const firstMonth = (S) => obOn(S) && T(S) === 0;

// "새로 열림" 카드(달마다 한 장). [이름, 한 줄, 아이콘]
const UNLOCK = {
  1: [["운동", "헬스장에서 운동해요. 체력이 곧 다음 달 행동력이에요", "gym"], ["동료와 점심", "회사 사람과 인연을 쌓아요", "users"], ["사람 화면", "만난 사람들이 여기에 모여요", "users"]],
  2: [["취미 모임", "지도의 호수 공원에서 하나 골라 가입해요", "music"], ["꾸미기 · 한잔", "매력과 멘탈을 챙겨요", "glass"], ["유료 강의", "돈을 내고 능력치를 빨리 올려요. 홈의 '기타' 칸에 있어요", "book"]],
  3: [["투잡 탐색", "너튜브·리포트로 어떤 투잡이 있는지 알아봐요", "search"], ["본가", "지도 아래 '지도 밖'의 '본가' 단추로 다녀올 수 있어요", "home"]],
  4: [["지도의 투잡 장소", "지도 '투잡 골목'에서 직접 가 보면 그 투잡 이해도가 올라요", "pin"]],
  5: [["선배·인터뷰·세미나", "해 본 사람에게 묻고, 선배를 찾아가 100%까지 파고들어요", "msg"], ["소개팅 앱", "썸까지는 갈 수 있어요", "heart"]],
  6: [["궁합 카드 · 준비하기", "이해도 100%인 투잡마다 내 역량과 얼마나 맞는지 보여 줘요", "spark"]],
  7: [["투잡 시작", "이해도 100%인 투잡을 시작할 수 있어요", "bolt"]],
  9: [["TF 프로젝트", "회사 성과와 커리어를 크게 올리는 프로젝트", "chart"]],
  12: [["두 번째 투잡 칸", "투잡을 하나 더 굴릴 수 있어요", "grid"], ["경력기술서", "열어 두면 헤드헌터 제안이 와요", "pen"]],
};
export function unlockList(S, t = T(S)) {
  const L = (UNLOCK[t] || []).slice();
  if (t === 7 && (S.sj?.active || []).length) return [["투잡 시작", "투잡을 시작했어요. 보드에서 키워 가요", "bolt"]]; // 12-05 이미 시작한 뒤에 "시작할 수 있어요"가 뜨던 것
  if (t === 12 && SJ.slotLocked(S)) return L.filter((x) => x[0] !== "두 번째 투잡 칸"); // 12-15 투잡 칸 잠금: 13개월 차 '두 번째 투잡 칸' 카드를 내지 않는다
  if (t === 3 && S.fam?.sup?.amt) L.push(["가계부 · 부모님 생활비", `매달 ${S.fam.sup.amt}만 원, 36개월 차까지 나가요`, "coin"]);
  return L;
}
export const unlockDue = (S) => obOn(S) && (S.obU ?? 0) < T(S);
// 12-05 2차(A-12): 13개월 차 카드(두 번째 투잡 칸)는 12월 마감 줄(평가·연말 결산·성장 카드·1월 고정 단막. 「저글링」은 12-05 흐름 개편으로 13~14개월 차 마감으로 옮겨졌다) 맨 끝에 바로 붙이지 않는다. 1월 홈이 먼저 보이고 한 박자 뒤에 따로 띄운다(ui.js obAfter 가 기다린다)
export const unlockHold = (S) => obOn(S) && T(S) === 12 && unlockList(S).length > 0;
// 카드를 보여 주고 닫히면 끝나는 Promise. 이번 달 목록이 비면 조용히 표시만 한다
export function unlockCard(c) {
  const { S } = c; const t = T(S), L = unlockList(S, t); S.obU = t; c.save();
  if (!L.length) return Promise.resolve();
  return new Promise((res) => {
    c.openWin(`<div class="ob-new"><div class="ob-new-k">${t + 1}개월 차</div><h2>새로 열림</h2><div class="ob-new-l">${L.map(([n, d, i]) => `<div><span class="ob-new-ic">${c.ic(i)}</span><span><b>${c.esc(n)}</b><small>${c.esc(d)}</small></span></div>`).join("")}</div>
      <button class="btn gold" style="width:100%;margin-top:14px;padding:12px" data-obok>좋아요</button></div>`, (w) => { w.querySelector("[data-obok]").onclick = () => { c.closeWin(); c.render(); res(); }; }, true, true);
  });
}

// ── 메인 퀘스트 ①~⑨(시안 3번 표) ──
const NUM = ["", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
const q0 = (S) => (S.obq = S.obq && typeof S.obq === "object" ? S.obq : { c: {}, done: {}, miss: {} }, S.obq.c = S.obq.c || {}, S.obq.done = S.obq.done || {}, S.obq.miss = S.obq.miss || {}, S.obq);
const cnt = (S, k) => q0(S).c[k] || 0;
// 퀘스트 횟수 세기: 행동이 성공했을 때 ui.js 가 부른다(id = 행동, talk 는 말 건 사람)
const NOTE = { work_hard: "work", overtime: "work", workout: "gym", pt: "gym", run_crew: "gym", hb_go: "hb", sj_youtube: "yt", sj_prep: "prep", co_lunch: "lunch" };
export function note(S, id, arg, E) {
  if (!obOn(S)) return; const Q = q0(S), k = NOTE[id];
  if (k) Q.c[k] = (Q.c[k] || 0) + 1;
  if ((id === "talk" || id === "co_lunch") && E && (id === "talk" ? arg === E.sasuOf(S) : true) && T(S) === 0) Q.c.sasu = (Q.c.sasu || 0) + 1;
}
const coMates = (S, E) => Object.keys(S.rel || {}).filter((id) => { const c = E.CHAR[id]; return c && (c.co || (c.hangouts || []).includes("office")) && id !== E.sasuOf(S); }).length;
const firstSide = (S) => { const t0 = S.flags?.questDone; return (S.hist || []).some((h) => (t0 == null || h.t >= t0) && (h.side || 0) > 0); };
// 각 퀘스트: from·to(이 달 안에 못 하면 지나간다, to 없으면 끝낼 때까지), goals = [이름, 지금, 목표, 갈 화면]
const QUESTS = [
  { n: 1, title: "첫 월급까지", from: 0, to: 0, goals: (S) => [["성과 내기", cnt(S, "work"), 3, "co"], ["사수에게 말 걸기", cnt(S, "sasu"), 1, "co"]], done: "이번 달 말, 첫 월급이 들어와요" },
  { n: 2, title: "몸이 자본", from: 1, to: 1, goals: (S, E) => [["운동", cnt(S, "gym"), 2, "map:town:gym"], ["동료 둘과 인연", coMates(S, E), 2, "co"]], hint: "체력이 곧 행동력이에요" },
  { n: 3, title: "수습 통과", from: 2, to: 2, goals: (S) => [["팀장 호감 55", Math.round(S.co?.boss || 0), 55, "co"], ["취미 모임 나가기", cnt(S, "hb"), 1, "hobby"]] },
  { n: 4, title: "먼저 자료를 찾자 1", from: 3, to: 3, goals: (S) => [["투잡 너튜브 보기", cnt(S, "yt"), 3, "sj"]] },
  { n: 5, title: "먼저 자료를 찾자 2", from: 4, to: 4, goals: (S) => [["투잡 장소 직접 가 보기", Object.keys(S.sj?.vis || {}).length, 3, "map:sjst"]] },
  { n: 6, title: "파고들기", from: 5, goals: (S) => [["이해도 100% 투잡", SJ.foundCount(S), 2, "sj"], ...(T(S) >= 6 ? [["준비하기", cnt(S, "prep"), 1, "sj"]] : [])], skip: (S) => (S.sj?.active || []).length > 0 },
  { n: 7, title: "첫 수입", from: 7, goals: (S) => [["투잡 시작", (S.sj?.active || []).length ? 1 : 0, 1, "sj"], ["투잡으로 첫 흑자 달 만들기", firstSide(S) ? 1 : 0, 1, (S.sj?.active || [])[0] || "sj"]], skip: (S) => !(S.sj?.active || []).length && (S.sj?.obAsk || 0) >= SJ.OB.ask },
  { n: 8, title: "숨통", from: 8, goals: (S) => [["투잡 월수입 50만", Math.max(0, Math.round(S.lastSide || 0)), 50, (S.sj?.active || [])[0] || "sj"]], skip: (S) => !(S.sj?.active || []).length },
  { n: 9, title: "비상금 모으기", from: 10, goals: (S, E) => { const need = Math.round(E.monthlySpend(S) * 6); return [["현금 여섯 달 치 생활비", Math.max(0, Math.round(S.cash)), need, "me"]]; }, hint: "여섯 달은 버틸 돈이 있어야 투자도 열려요" },
];
// 지금 퀘스트(없으면 null). 지나간 퀘스트는 miss 에 적는다
export function questNow(S, E) {
  if (!obOn(S)) return null; const Q = q0(S), t = T(S);
  for (const q of QUESTS) {
    if (Q.done[q.n] != null || Q.miss[q.n] != null) continue;
    if (q.to != null && t > q.to) { Q.miss[q.n] = t; continue; }
    if (q.skip && q.skip(S)) continue;
    if (t < q.from) return null;
    const G = q.goals(S, E);
    return { ...q, G, ok: G.every(([, v, need]) => v >= need) };
  }
  return null;
}
// 12-05 2차(B-2): 지금 퀘스트가 홈에 머문 달 수(앞 퀘스트를 끝낸·지나간 달과 from 가운데 늦은 쪽부터 센다. 새 저장 항목 없음). 여섯 달이 넘으면 홈이 투잡 '다음 단계까지' 줄을 같이 보여 준다
export function questStay(S, E) {
  const q = questNow(S, E); if (!q) return 0; const Q = q0(S); let from = q.from;
  for (const x of QUESTS) { if (x.n >= q.n) break; const d = Q.done[x.n] ?? Q.miss[x.n]; if (d != null) from = Math.max(from, d); }
  return Math.max(0, T(S) - from);
}
// 12-05 2차(A-11): 퀘스트 ⑦(첫 흑자 달)을 끝냈을 때 알림 띠 대신 작은 축하 창 한 장("새로 열림" 카드 틀 그대로)
export const firstSideAmt = (S) => { const t0 = S.flags?.questDone, h = (S.hist || []).find((x) => (t0 == null || x.t >= t0) && (x.side || 0) > 0); return Math.round(h ? h.side : S.lastSide || 0); };
export function firstCard(c, amt) {
  return new Promise((res) => {
    c.openWin(`<div class="ob-new ob-first"><div class="ob-new-k">퀘스트 ⑦ 첫 수입 완료</div><h2>첫 흑자 달</h2><div class="ob-first-n">+${c.esc(c.won(Math.max(0, amt)))}</div><div class="ob-first-s">그달 투잡 순이익</div>
      <div class="ob-first-t">월급 말고, 내 힘으로 처음 남긴 달이에요.</div><button class="btn gold" style="width:100%;margin-top:14px;padding:12px" data-obok>확인</button></div>`, (w) => { w.querySelector("[data-obok]").onclick = () => { c.closeWin(); c.render(); res(); }; }, true, true);
  });
}
// 끝낸 퀘스트가 있으면 적고 돌려준다(화면이 알림을 띄운다)
export function questTick(S, E) { const q = questNow(S, E); if (!q || !q.ok) return null; q0(S).done[q.n] = T(S); return q; }
// 홈 맨 위 한 줄: "① 첫 월급까지 — 성과 내기 2/3"
// 12-12 대표: 투잡 너튜브 단추는 "너튜브 보기" 퀘스트가 켜져 있고 아직 덜 채운 동안만 홈에 나온다(그 뒤엔 투잡 탭에서만)
export function ytDue(S, E) { try { return obOn(S) && !!questNow(S, E)?.G.some(([n, v, need]) => n === "투잡 너튜브 보기" && v < need); } catch (e) { return false; } }
export function questLine(S, E, esc) {
  const q = questNow(S, E); if (!q) return "";
  const g = q.G.find(([, v, need]) => v < need) || q.G[0], money = /만|현금/.test(g[0]) && g[2] >= 100;
  const prog = money ? `${Math.min(g[1], g[2]).toLocaleString()}/${g[2].toLocaleString()}만` : `${Math.min(g[1], g[2])}/${g[2]}`;
  return `<button class="ob-q" data-obq><span class="ob-q-n">${NUM[q.n]}</span><b>${esc(q.title)}</b><span class="ob-q-g">— ${esc(g[0])} ${prog}</span><i>›</i></button>`;
}
export function questWin(c) {
  const { S, E, esc } = c, q = questNow(S, E); if (!q) return;
  c.openWin(`<h2>${NUM[q.n]} ${esc(q.title)} <button class="x" data-close>✕</button></h2><div class="small muted">메인 퀘스트 ${q.n}/9${q.to != null ? ` · 이번 달 안에` : ""}${q.hint ? ` · ${esc(q.hint)}` : ""}</div>
    <div class="ob-qw">${q.G.map(([n, v, need, go]) => `<button class="${v >= need ? "ok" : ""}" data-obgo="${esc(go)}"><i>${v >= need ? "✓" : ""}</i><b>${esc(n)}</b><span>${Math.min(v, need).toLocaleString()}/${need.toLocaleString()}</span><em>›</em></button>`).join("")}</div>
    <div class="tiny muted" style="margin-top:8px">누르면 할 수 있는 곳으로 가요.</div>`, (w) => w.querySelectorAll("[data-obgo]").forEach((b) => b.onclick = () => { c.closeWin(); const g = b.dataset.obgo; if (g.startsWith("map:")) { const [r, sp] = g.slice(4).split(":"); return c.goMap(r, sp); } /* 12-17 지도 A(M5): map:지역:장소 */ c.go(g); }));
}

// ── 첫 달 화면 안내: 돈 · 능력치 · 행동력 · 퀘스트 · 다음 달(건너뛰기 있음) ──
const miniOn = () => { try { return localStorage.getItem("a6_stat_mini") === "1"; } catch (e) { return false; } }; // 12-04 홈 능력치 간략히(ui.js statMini 와 같은 값)
const TOUR = [
  [".top .assets", "돈", "현금·지난달 손익·순자산이에요. 누르면 가계부처럼 자세히 보여요."],
  [".os-stage:not(.os-automini) .os-hexbig, .os-automini .os-hexauto, .os-hexmini:not(.os-hexauto), .a6hx", "능력치", () => { const sm = miniOn() || !!document.querySelector(".os-automini"), drag = !!document.querySelector(".os-stage.os-canpan"); return "내 역량이에요. 행동을 하면 조금씩 올라요. " + (sm ? "누르면 능력치 창이 떠요." + (miniOn() ? " '펼치기'로 사진 위에 크게 볼 수 있어요." : "") : "누르면 '나' 화면으로 가요. '간략히'로 접으면 화면이 넓어져요.") + (drag ? " 사진을 위아래로 끌면 몸까지 볼 수 있어요." : ""); }], // 12-04 홈 능력치(펼침·간략히·작은 화면 자동 축소) · 끌기 문장은 끌기가 켜져 있을 때만
  [".top .apbar", "행동력", "한 달에 할 수 있는 일의 수예요. 행동마다 ⚡만큼 줄어요."],
  [".ob-q", "퀘스트", "이번 달에 할 일 하나예요. 누르면 어디서 하는지 알려 줘요."],
  ["[data-end]", "다음 달", "행동력을 다 쓰면 눌러요. 월급이 들어오고 한 달이 지나가요."],
];
export const tourDue = (S) => obOn(S) && T(S) === 0 && !S.obTour && (S.ng?.n || 1) <= 1;
export function tour(c) {
  const { S } = c; let i = 0; document.querySelector(".ob-tour")?.remove();
  const ov = document.createElement("div"); ov.className = "ob-tour"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "화면 안내"); document.body.appendChild(ov);
  const end = () => { ov.remove(); S.obTour = 1; c.save(); window.removeEventListener("resize", paint); if (TUT_ON) rulesCard(c); }; /* 12-17 화면 안내 끝(건너뛰어도) → 살아남는 규칙 한 장 */
  function paint() {
    const [sel, h, t0] = TOUR[i], t = typeof t0 === "function" ? t0() : t0, el = document.querySelector(sel);
    if (!el) { if (++i >= TOUR.length) return end(); return paint(); }
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight, below = r.top + r.height / 2 < vh / 2;
    ov.innerHTML = `<div class="ob-tour-hole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>
      <div class="ob-tour-box" style="${below ? `top:${Math.min(vh - 170, r.bottom + 14)}px` : `top:${Math.max(10, r.top - 160)}px`};left:${Math.max(12, Math.min(vw - 332, r.left + r.width / 2 - 160))}px">
        <div class="ob-tour-k">${i + 1}/${TOUR.length}</div><b>${c.esc(h)}</b><p>${c.esc(t)}</p>
        <div class="ob-tour-r"><button class="btn sm" data-obskip>건너뛰기</button><button class="btn sm gold" data-obnext>${i < TOUR.length - 1 ? "다음" : "시작하기"}</button></div></div>`;
    ov.querySelector("[data-obnext]").onclick = (e) => { e.stopPropagation(); if (++i >= TOUR.length) { end(); window.scrollTo(0, 0); } else paint(); };
    ov.querySelector("[data-obskip]").onclick = (e) => { e.stopPropagation(); end(); window.scrollTo(0, 0); };
  }
  window.addEventListener("resize", paint); paint();
}

// 12-17 튜토리얼 A(T1): 판이 끝나는 규칙 두 가지를 1회차 첫 달에 한 장으로. 설정 '안내 다시 보기'에서도 연다
export function rulesCard(c) {
  document.querySelector(".ob-tour")?.remove();
  const ov = document.createElement("div"); ov.className = "ob-tour tjx-rules"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "살아남는 규칙"); document.body.appendChild(ov);
  ov.innerHTML = `<div class="ob-tour-box tjx-rules-box"><div class="ob-tour-k">살아남는 규칙</div><b>이 인생이 끝나는 건 딱 두 가지예요</b>
    <ul><li><b>🔥 번아웃 3번</b><span>멘탈이 바닥나면 번아웃이 와요. 홈 멘탈 옆 ●●● 칸이 다 차면 끝. 멘탈 30 밑이면 쉬기부터.</span></li>
    <li><b>💳 카드값 연체 3달</b><span>현금이 모자라 카드값이 밀리면 연체가 쌓여요. 3달이면 개인회생. 비상금을 조금은 남겨 두세요.</span></li></ul>
    <p>회사에서 잘려도 인생은 계속돼요. 다만 투잡을 하면 회사가 눈치챌 수 있으니, 회사 일은 꼭 채우세요.</p>
    <div class="ob-tour-r"><button class="btn sm gold" data-obrules>알겠어요</button></div></div>`;
  ov.querySelector("[data-obrules]").onclick = (e) => { e.stopPropagation(); ov.remove(); };
}

// ── 지도의 투잡 골목(5개월 차부터): 투잡마다 장소 하나, 가 보면 이해도 + ──
export function sjStreet(c) {
  const { S, D, esc, ic, meter } = c, P = SJ.PLACES;
  const ks = Object.keys(P).filter((k) => SJ.mainPlay(k)).sort((a, b) => (SJ.isFound(S, a) - SJ.isFound(S, b)) || (S.sj.int[b] || 0) - (S.sj.int[a] || 0));
  const card = (k) => { const j = D.SIDEJOBS[k], it = Math.round(S.sj.int[k] || 0), f = SJ.isFound(S, k), been = S.sj.visT?.[k] === S.t, why = c.E.canAct(S, "sj_visit", k), n = S.sj.vis?.[k] || 0;
    return `<div class="ob-pl ${f ? "full" : ""}"><span class="ob-pl-ic">${ic(j.ic)}</span><div class="grow"><b>${esc(P[k][0])}</b><span class="tiny muted"> · ${esc(j.n)}${n ? ` · ${n}번 가 봄` : ""}</span>${meter(it, 100, f ? "var(--green)" : "var(--gold)")}<span class="tiny ${f ? "good" : "muted"}">이해도 ${it}%${f ? " · 후보" : ""}</span></div>
      ${f ? `<span class="tag">100%</span>` : `<button class="btn sm ${why ? "" : "gold"}" data-act="sj_visit" data-arg="${k}" ${why ? `data-why="${esc(why)}"` : ""}>${been ? "이번 달 ✓" : "가 보기 ⚡1"}</button>`}</div>`; };
  return `<div class="row"><button class="btn sm" data-region="">‹ 지도</button><b style="font-size:17px">투잡 골목</b><span class="tiny muted" style="margin-left:6px">한 곳에 한 달 한 번</span></div>
    <div class="card small" style="margin-top:8px;line-height:1.6">화면으로만 보면 모르지. 그 투잡을 하는 곳에 직접 가 보면 <b class="gold">이해도</b>가 올라요. 100%가 된 투잡만 <b>8개월 차부터</b> 시작할 수 있어요.</div>
    <div class="ob-pls">${ks.map(card).join("")}</div>`;
}
