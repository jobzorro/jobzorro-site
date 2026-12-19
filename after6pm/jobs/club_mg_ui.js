// 12-16 큰 모임 미니게임 창(대표 "모임날마다 미니게임하지말고 큰 모임이 발생하면", 스위치 D.CLUB_MG_ON). 엔진 규칙·효과는 engine/jobs/club.js CL_MG · bigMeet · mgEffect, 게임은 mg2/club1.js
// ui.js 장면 창에서 선택지를 누르면 먼저 offer() 를 부른다. 큰 모임을 여는 선택이면 창을 띄우고 true(고르기는 창이 끝난 뒤 go() 가 이어서 한다), 아니면 false(평소대로).
// 건너뛰기는 처음부터 있다. 건너뛰기 · 그만하기 · 오류 · 못 받음은 모두 보통 결과(점수를 안 넘긴다 = 엔진이 아무것도 더하지 않는다).
import * as CL from "../engine/jobs/club.js";
import * as CG from "../engine/jobs/club_guest.js";
import { mgRun, mgPrefetch, mgKeys, MG } from "../mg.js";
import * as MGP from "../engine/mg_phase.js"; // 12-19 미니게임 페이즈: 정기 모임 단계부터 새 게임(얼굴과 이름)이 섞인다

const KEY0 = "club1";
export function offer(S, sc, i, o) { // o: { openWin, closeWin, esc, meta, setMeta, record(키, 결과), go() }
  let b = null; try { b = CL.bigMeet(S, sc, i); } catch (e) { console.warn("[큰 모임]", e); }
  if (!b || !mgKeys("club").includes(KEY0)) return false;
  let KEY = KEY0; try { KEY = MGP.clubKey(S, KEY0); } catch (e) { KEY = KEY0; } if (!MG[KEY]) KEY = KEY0; /* 12-19 덜 해 본 게임 먼저(끄면 늘 자리 배정) */
  const PH = KEY !== KEY0 ? MGP.PHASE[KEY] : null, first = !!PH && MGP.firstTime(S, KEY);
  const ch = sc.choices?.[i]; if (ch?.lock || (ch?.cost > 0 && S.cash < ch.cost)) return false;
  mgPrefetch(KEY); const G = MG[KEY], done = (r) => { if (r) S._clMg = { score: r.score, grade: r.grade, ...(PH ? { name: G.n } : {}) }; else delete S._clMg; o.closeWin(); o.go(); };
  o.openWin(`<h2>${o.esc(G.n)} <span class="tag gold">${first ? "처음 해 보는 일" : "큰 모임"}</span></h2><div class="small"><b class="gold">${o.esc(b.t)}</b></div><div class="small muted" style="margin-top:4px">${PH ? o.esc(PH.sub(S)) : "손님이 벌써 문 앞에 와 있다. 누구를 어디에 앉히느냐로 오늘 분위기가 갈린다."}</div>
    <div class="tiny muted" style="margin-top:6px">${PH ? o.esc(PH.gain) : "잘 앉히면 만족도가 오르고 새 회원과 찬조금이 붙어요. 못 앉혀도 손해는 작아요. 건너뛰면 보통 결과예요."}</div>
    <div class="row" style="margin-top:12px"><button class="btn grow" data-cmskip>건너뛰기 (보통 결과)</button><button class="btn gold grow" data-cmplay>${PH ? "미니게임 하기" : "자리 배정 하기"}</button></div>`, (w) => {
    w.querySelector("[data-cmskip]").onclick = () => done(null);
    w.querySelector("[data-cmplay]").onclick = () => o.openWin(`<div class="mghost"></div><button class="mgquit" data-mgquit>그만하기 (보통 결과)</button>`, async (w2) => {
      let bail; const bailP = new Promise((res) => { bail = res; }), onErr = (e) => { try { console.warn("미니게임 오류", KEY, e?.error || e?.reason || e); } catch (e2) {} bail(null); };
      window.addEventListener("error", onErr); window.addEventListener("unhandledrejection", onErr); w2.querySelector("[data-mgquit]").onclick = () => bail(null);
      let r = null; try { r = await Promise.race([mgRun(KEY, w2.querySelector(".mghost"), { skill: Math.round(S.st?.charm || 0), avatar: S.me?.avatar || null, gender: S.me?.gender || "F", ctx: { kind: b.kind } }), bailP]); } catch (e) { console.warn("미니게임 오류", KEY, e); }
      window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onErr);
      if (!r || r.loadFail || !Number.isFinite(+r.score)) return done(null);
      try { const m = o.meta(); m.mgPlays = { ...(m.mgPlays || {}), club: ((m.mgPlays || {}).club || 0) + 1 }; o.setMeta(m); S.mgC = { ...(S.mgC || {}), [KEY]: ((S.mgC || {})[KEY] || 0) + 1 }; S.mgT = { ...(S.mgT || {}), club: S.t }; o.record(KEY, r); if (PH) MGP.played(S, KEY, { job: "club" }, r.score, r.grade); /* 12-19 처음 해 본 소식 · 다음 달 장면 예약 */ } catch (e) { console.warn("[큰 모임 기록]", e); } // mgT: 같은 달에 다른 투잡 미니게임이 또 뜨지 않게(ui.js mgDue)
      done(r);
    }, true, true);
  }, true, true);
  return true;
}
// 시험 주소(ui.js 가 부른다, #auto18-club 뒤에 붙인다): -clqt[_sig|_new|_out|_year] 분기 모임 장면(크게 열면 자리 배정 창) · -clmg 자리 배정 창까지 바로 · -clg_<R2·M2·R3·M3·K2·R4·M4·M5·R5·M6>[_갈래] 손님 장면(갈래 suk·ally·far·late·solo·heir·indep·brk)
export function demo(S, h) {
  const g = /-clg_([A-Za-z0-9]+(?:_[a-z]+)?)/.exec(h), q = /-cl(qt|mg)(?:_(sig|new|out|year))?(?=-|$)/.exec(h); if (!g && !q) return null;
  if (!S.club?.kind) Object.assign(S.club, { kind: "wine", members: 14, sat: 72, months: 9, last: { profit: 60 } });
  return g ? { sc: CG.demo(S, g[1]), i: null } : { sc: CL.qtScene(S, q[2] || "new"), i: q[1] === "mg" ? 0 : null };
}
