// 12-17 투잡 수입 곡선 네 갈래(대표 "투잡이 쭉 비슷하게 벌거나, 처음에 잘벌다가 시장이 힘들어져서 점점 줄어드는 것, 잘돼서 팔고 나가는 사업, 명성과 실력이 올라가서 돈버는 투잡" · "현실성은 가미되면 좋은데, 다 기분좋게")
//   하락형 투잡의 '시장 온도'. 시작한 달부터 hold 달까지 up → 그 뒤 tau 달마다 남은 몫이 1/e 로 줄어 lo(바닥)에 가까워진다. 바닥 밑으로는 안 내려간다(기분 좋게: 줄어도 바닥이 있다)
//   설계 문서: docs/design/(26-12-17) 투잡_수입곡선_네갈래_설계_v1.html · 측정: raw/balance/261216_stage/
//   끄기: 봇 CURVE=0 · 주소 -curveoff (defs.js CURVE_ON). 투잡별 손잡이 덮어쓰기: CV_<투잡>=JSON (봇 시험용)
import * as D from "./defs.js";
const ENV = typeof process !== "undefined" ? process.env || {} : {};
export const CURVE = {
  // 바이브코딩: AI 붐 초반엔 할 줄 아는 사람이 적어 단가가 높고, 만드는 사람이 늘며 외주 · 유지보수 · 구독 값이 내려간다
  vibe: { on: true, up: 1.6, hold: 18, tau: 48, lo: D.VB_OWN_ON ? 0.7 : 0.9 }, /* 12-20 VB_OWN_ON: 내 앱 매출은 곡선 밖, 남의 일 바닥 0.7(외주만 하는 봇 400판 파이어 18%) */ /* 12-20 대표 "바이브코딩 너무 떨어졌는데 25~30으로": 바닥 0.6 → 0.9(2회차 800판 파이어 15 → 27.5% · 파산 0 · 10년 차 한 달 투잡 수입 271 → 366만). 예전: 2회차 봇 60판: 한 달 남는 돈 1년 차 61 · 2~3년 283 · 4~5년 284 · 6~10년 182 · 11~15년 169 · 16년~ 145만, 파이어 37%(끔 32%) · 파산 0. up 3.3 · lo 0.35 는 2~3년 665만에 회사를 그만둔 봇이 단가가 내려가며 파산 47% — 봉우리를 낮게, 바닥을 높게 */
};
for (const k of Object.keys(CURVE)) if (ENV["CV_" + k]) Object.assign(CURVE[k], JSON.parse(ENV["CV_" + k]));
export const curveOn = (job) => !!D.CURVE_ON && !!CURVE[job]?.on;
export function ageOf(s, job) { const t0 = s.mk?.t0?.[job] ?? s.sj?.rp?.[job]?.t0; return typeof t0 === "number" ? Math.max(0, (s.t || 0) - t0) : 0; }
export function heatAt(job, a) { const C = CURVE[job]; if (!curveOn(job)) return 1; if (a <= C.hold) return C.up; return C.lo + (C.up - C.lo) * Math.exp(-(a - C.hold) / C.tau); }
export const heat = (s, job) => heatAt(job, ageOf(s, job));
// 해마다 한 번, 일어난 일만 한 줄(예고 없음). T: { hold(y), down(y, pct), floor(y) } · 저장 o.cvY(마지막으로 적은 해)
export function yearNote(s, job, o, notes, T) { if (!curveOn(job) || !o) return; const a = ageOf(s, job), y = Math.floor(a / 12); if (y < 1 || a % 12 !== 0 || (o.cvY || 0) >= y) return; o.cvY = y;
  const h0 = heatAt(job, a - 12), h1 = heatAt(job, a), C = CURVE[job]; if (h1 >= h0 - 0.001) { notes.push(T.hold(y)); return; }
  const pct = Math.round((1 - h1 / h0) * 100); notes.push(pct <= 3 || h1 <= C.lo * 1.08 ? T.floor(y) : T.down(y, pct)); }
