// 12-01 앱 공방: 3단계 "내 앱" 글, 4·5단계에 "앱 두 개 · 세 개" 칸을 더했다(엔진 maxApps 와 같다)
// 11-30 바이브코딩 보드 단계화(스위치 VB_STAGE_ON, 기본 끔). 컨설팅 v4.51.0 처럼 단계가 오를 때 칸이 열리고 해금 장면이 한 번 뜬다.
// 단계는 새로 만들지 않고 엔진의 V.lv(1 프롬프트 개발자 → 5 솔로프리너)를 그대로 쓴다. V.lv 는 내려가지 않는다.
// 저장 항목 V.stg = { sn: 해금 장면을 본 단계, nw: '새로' 표시가 남은 칸, fx: 보드 해금 효과를 아직 안 보여 줌 }
// 예전 저장(V.stg 가 없음)은 지금 단계까지 본 것으로 친다(장면을 몰아서 띄우지 않는다). 숫자(밸런스)는 건드리지 않는다.
import * as D from "../defs.js";
import { pushUnl } from "../core.js"; // 11-30 QA 3번: 달 마감 안 해금 장면은 core 가 모았다가 mergeUnlock 앞에서 넣는다(함수 안에서만 쓴다)

export const LV5_REC = (typeof process !== "undefined" && +process.env.VBLV5) || 325; // 12-02 4→5단계 "반복 수입 월 n만"(× 물가) 250 → 325만. 대박 앱 수익(hitPay)을 올리자 250이면 5단계 49%라 같이 올림. 봇 400판 5단계 5.0%
export const LV4_NET = 200; // 12-01 대표 결정: 3→4단계 "최근 3달 평균 순이익" 기준 250만 → 180만 → 200만(2차 뒤 다시 고름)(× 물가 pi). vibe.js 판정·목표 글도 이 값을 쓴다
export const NAMES = ["", "프롬프트 개발자", "첫 외주", "리테이너 보유자", "업종 전문가", "솔로프리너"];
// 단계마다 새로 열리는 칸: [이름, 한 줄, 칸 열쇠]. 장면 글은 제목 줄 + 열린 칸(최대 3줄) = 4줄 이내
export const UNLOCK = {
  2: { t: "남의 가게 예약 버튼이 내 코드가 됐다.", L: [["재능마켓", "건당 50~90만 외주를 받아요(수수료 20%)", "sell"], ["계약서 범위", "답장과 수정 요청 사이에서 골라요", "scope"], ["유지보수", "납품한 곳이 매달 맡겨요", "ret"]] },
  3: { t: "매달 들어오는 유지보수비가 생겼다.", L: [["개발 일지", "글을 올리면 큰 의뢰가 와요", "sell"], ["내 앱", "기획해서 낸다. 대부분 망하고 가끔 터진다", "app"], ["만드는 중 3건", "동시에 맡을 수 있는 의뢰가 하나 늘어요", "build"]] },
  4: { t: "한 업종이라면 눈 감고도 만든다.", L: [["업종 패키지", "한 업종 템플릿으로 건당 200~400만", "sell"], ["하청 개발자", "유지보수와 작업 일부를 맡겨요", "agent"], ["앱 두 개", "동시에 둘. 대신 손이 나뉘어 앱마다 사용자 한도가 줄어요", "app"]] },
  5: { t: "구독과 유지보수만으로 생활비가 된다.", L: [["유지보수 3건", "계약을 하나 더 들고 갈 수 있어요", "ret"], ["앱 세 개", "동시에 셋. 많이 낼수록 한 앱에 쏟는 손은 줄어요", "app"], ["독립 엔딩", "이 단계에서 회사를 나오면 솔로프리너 독립", "next"]] },
};
export const on = () => !!D.VB_STAGE_ON;
export function stg(s) { const V = s.vibe; if (!V.stg) V.stg = { sn: V.lv || 1, nw: {} }; if (!V.stg.nw) V.stg.nw = {}; return V.stg; }
// 달마다(엔진 month 끝): 오른 단계마다 해금 장면을 차례로 대기열에 넣는다
export function tick(s, scenes) {
  if (!on() || !s.vibe) return; const V = s.vibe, G = stg(s);
  while (G.sn < V.lv) { const g = ++G.sn, U = UNLOCK[g]; if (!U) continue; for (const x of U.L) G.nw[x[2]] = 1; G.fx = g; if (scenes) pushUnl(scenes, scene(g)); }
}
// 11-30 QA: 제목은 컨설팅과 같은 꼴(N단계 · 이름 해금, 투잡 이름 없이). once "big" = 한 달 장면 수 상한에서 뺀다. unl · mergeCine = 같은 달 레벨업 화보(vb_lv2~5)와 합치기(core.js mergeUnlock)
export function scene(g) { const U = UNLOCK[g], title = `${g}단계 · ${NAMES[g]} 해금`, L = U.L.map((x) => [x[0], x[1]]); return { kind: "story", tag: "해금", title, text: U.t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "cowork", once: "big", unl: { title, L }, mergeCine: `vb_lv${g}`, vbUnlock: g, choices: [{ t: "확인", eff: {}, text: "" }] }; }
export function seen(s, k) { const G = stg(s); delete G.nw[k]; }
export function fxDone(s) { delete stg(s).fx; }
// 다음 단계까지: 채울 것(지금/기준)과 🔒 열릴 칸 이름. 판정 식은 엔진 month 의 '단계 오르기'와 같다(pi 반영)
export function next(s) {
  const V = s.vibe, pi = s.pi || 1, h = V.hist.slice(-3), a3 = h.length ? h.reduce((a, b) => a + b, 0) / Math.max(3, h.length) : 0, bc = Object.entries(V.cases).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const it = (n, now, need, unit = "") => ({ n, now: Math.max(0, Math.floor(now)), need: Math.round(need), unit, ok: now >= need });
  const N = V.lv === 1 ? { items: [it("내 소개 사이트", V.site ? 1 : 0, 1), it("파일럿 후기", V.refs, 3)] }
    : V.lv === 2 ? { items: [it("최근 3달 평균 순이익", a3, 100 * pi, "만"), it("유지보수 계약", V.rets.length, 1)] }
    : V.lv === 3 ? { items: [it("한 업종 사례", bc[1], 3), it("최근 3달 평균 순이익", a3, LV4_NET * pi, "만")], ind: bc[0] }
    : V.lv === 4 ? { items: [it(`반복 수입 40%·월 ${Math.round(LV5_REC * pi)}만 이상 연속`, V.recStreak, 3, "달")] } : null;
  if (!N) return { g: V.lv, next: null, pct: 100 };
  N.name = NAMES[V.lv + 1]; N.locks = UNLOCK[V.lv + 1].L.map((x) => x[0]);
  return { g: V.lv, next: N, pct: Math.round(N.items.reduce((a, x) => a + Math.min(1, x.now / Math.max(1, x.need)), 0) / N.items.length * 100) };
}
