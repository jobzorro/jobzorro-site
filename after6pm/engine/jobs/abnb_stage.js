// 12-01 에어씨앤씨 보드 단계화(스위치 AB_STAGE_ON, 기본 켬. 대표 2차 9번 "오케이"). 바이브·세차처럼 단계가 오를 때 칸이 열리고 해금 장면이 한 번 뜬다.
// 단계는 새 숫자를 만들지 않고 이미 있는 진행으로 잰다: 1 빈방 한 칸(시작) → 2 숙소 하나 운영(어느 숙소든 후기 5개 · 검색 정상 노출) → 3 여러 채 호스트(숙소 2채) → 4 운영 맡기는 사장(코호스트 고용 + 숙소 3채. 12-05 전에는 코호스트만)
// 화면에서 칸을 숨기기만 한다(엔진 행동 · 돈 · 확률은 그대로). 그래서 스위치를 꺼도 켜도 봇 결과가 같다.
// 저장 항목 s.ab.stg = { sg: 오른 단계(내려가지 않음), sn: 해금 장면을 본 단계, nw: '새로' 표시가 남은 칸 }
// 예전 저장(stg 없음)은 처음 잴 때 지금 단계까지 본 것으로 친다(장면을 몰아서 띄우지 않는다).
import * as D from "../defs.js";
import { pushUnl, log } from "../core.js";

export const NAMES = ["", "빈방 한 칸", "숙소 하나 운영", "여러 채 호스트", "운영 맡기는 사장"];
// 단계마다 새로 열리는 칸: [이름, 한 줄, 칸 열쇠]. 장면 글은 제목 줄 + 열린 칸 = 4줄 이내
export const UNLOCK = {
  2: { t: "첫 숙소에 후기 5개가 쌓였다. 이제 검색에 제대로 뜬다.", L: [["운영 설정", "주변 숙소 가격표·후기 이벤트·청소 방식·한 달 살기", "ops"], ["광고", "검색 광고로 예약을 끌어와요", "ad"]] },
  3: { t: "숙소가 두 채가 됐다. 혼자 돌기엔 동선이 길다.", L: [["숙소 탭", "숙소마다 카드를 골라 봐요", "tabs"], ["코호스트", "매출 20%를 주고 청소·응대를 맡겨요(투잡 칸 +1)", "cohost"]] },
  4: { t: "숙소가 세 채. 청소와 응대는 코호스트가 한다. 나는 숫자를 본다.", L: [["숙소 성적표", "모든 숙소의 예약률·순익을 한눈에", "deck"]] },
};
export const on = () => !!D.AB_STAGE_ON;
// 12-05 긴 판 묶음 1(A1, 대표 "추천대로"): 4단계 = 코호스트 + 숙소 U4 채. 단계 값(stg.sg)은 오르기만 해서 이미 4단계인 저장은 그대로
export const U4 = 3;
const BOOM_N = 5; // abnb.js AB_ENTRY.boom.n 과 같은 값(순환 import 를 피하려고 여기서는 숫자로. 바뀌면 같이 바꾼다)
const settled = (u) => u.regT == null && (u.boomOff || (u.reviews || 0) >= BOOM_N); // 검색 노출이 정상이 된 숙소
export function stgNow(s) { const A = s.ab; if (!A) return 1; if (A.cohost && A.units.length >= U4) return 4; if (A.units.length >= 2) return 3; return A.units.some(settled) ? 2 : 1; }
export function stg(s) {
  const A = s.ab; if (!on() || !A) return null; const g = stgNow(s);
  if (!A.stg) { const g0 = A.cohost && g === 3 ? 4 : g; A.stg = { sg: g0, sn: g0 }; } // 12-05 단계 기록이 없는 예전 저장이 이미 코호스트를 두었으면(전 4단계 조건) 4단계로 연다
  else if (g > (A.stg.sg || 1)) A.stg.sg = g;
  return A.stg;
}
export const stageOf = (s) => { const T = stg(s); return T ? T.sg : 4; }; // 스위치가 꺼져 있으면 늘 다 열린 보드(지금 라이브와 같다)
// 달마다(엔진 month 끝): 오른 단계가 있으면 해금 장면을 한 번(한 달에 두 단계를 건너뛰면 열린 칸을 한 장면에 모은다)
export function tick(s, notes, scenes) {
  const T = stg(s); if (!T || (T.sn || 1) >= T.sg) return;
  const from = (T.sn || 1) + 1, g = T.sg; T.sn = g; const L = [];
  for (let k = from; k <= g; k++) for (const x of UNLOCK[k]?.L || []) { L.push(x); T.nw = { ...(T.nw || {}), [x[2]]: 1 }; }
  if (!L.length) return;
  if (notes) notes.push(`에어씨앤씨 ${g}단계 「${NAMES[g]}」 해금: ${L.map((x) => x[0]).join(" · ")}`);
  log(s, `에어씨앤씨 ${g}단계 「${NAMES[g]}」에 올랐다.`, "work");
  if (scenes) pushUnl(scenes, scene(g, L));
}
// 제목은 다른 단계 보드와 같은 꼴(N단계 · 이름 해금). once "big" = 한 달 장면 수 상한에서 뺀다
export function scene(g, L0) {
  const L = (L0 || UNLOCK[g].L).map((x) => [x[0], x[1]]), title = `${g}단계 · ${NAMES[g]} 해금`;
  return { kind: "story", tag: "해금", title, text: UNLOCK[g].t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "apt", once: "big", unl: { title, L }, abUnlock: g, choices: [{ t: "확인", eff: {}, text: "" }] };
}
export function seen(s, k) { const T = s.ab?.stg; if (T?.nw?.[k]) { delete T.nw[k]; if (!Object.keys(T.nw).length) delete T.nw; } }
// 다음 단계까지: 채울 것(지금/기준)과 🔒 열릴 칸 이름
export function next(s) {
  const A = s.ab, g = stageOf(s), it = (n, now, need) => ({ n, now: Math.max(0, Math.floor(now)), need, ok: now >= need });
  const live = A.units.filter((u) => u.regT == null), rv = live.reduce((m, u) => Math.max(m, u.boomOff ? BOOM_N : u.reviews || 0), 0);
  const N = g === 1 ? { items: A.units.length ? [it("숙소 후기(가장 많은 곳)", rv, BOOM_N)] : [it("첫 숙소 계약", 0, 1), it("숙소 후기", 0, BOOM_N)] }
    : g === 2 ? { items: [it("숙소", A.units.length, 2)] }
    : g === 3 ? { items: [it("숙소", A.units.length, U4), it("코호스트 고용", A.cohost ? 1 : 0, 1)] } : null;
  if (!N) return { g, name: NAMES[g], next: null, pct: 100 };
  N.name = NAMES[g + 1]; N.locks = UNLOCK[g + 1].L.map((x) => x[0]);
  return { g, name: NAMES[g], next: N, pct: Math.round(N.items.reduce((a, x) => a + Math.min(1, x.now / Math.max(1, x.need)), 0) / N.items.length * 100) };
}
// 시험 화면용: 그 단계까지 본 것으로(unlock 이면 바로 앞 단계까지만 본 것으로 두고 해금 장면을 돌려준다)
export function stageTest(s, g, unlock) {
  if (!on() || !s.ab) return null; s.ab.stg = { sg: g, sn: unlock ? Math.max(1, g - 1) : g };
  if (!unlock) return null; const sc = []; tick(s, [], sc); return sc[0] || null;
}
