// 1회차 3년 결산 순위 환산표(12-03 대표 확정: 역량·자산·인연 세 갈래 종합 순위로 등급).
// 갈래마다 1회차 표본 안의 분위값 21개(0·5·10…100%)를 두고, 내 값이 몇 % 자리인지(0~100점, 상위 10%면 90점) 직선 보간한다.
// 세 점수를 1/3씩 더한 종합 점수를 tot 표로 다시 '상위 n%'로 바꾸고, 기준선 cut 으로 S(상위 5%)·A(30%)·B(60%)·C.
// 이 파일 아래 GT 는 sim/grade_table.mjs 가 봇으로 다시 쓴다(손으로 고치지 말 것). 서버 기준선은 setGradeTable 로 덮어쓴다.
// ── 자동 생성 시작 ──
export const GT = {"v":"2026-12-03 봇 100판(36달)","n":100,"cap":[239,253,255,257,262,264,268,269,271,274,275,277,278,281,283,286,288,289,293,299,313],"nw":[-2604,3497,4982,5382,5922,6088,6182,6370,6501,6585,6728,6938,7074,7162,7430,7631,8214,8627,9027,9760,10955],"ppl":[2,4,5,5,6,6,6,6,6,6,6,7,7,7,7,7,7,7,8,8,10],"tot":[17.8,28.6,32.3,34.5,38.6,41.9,43.5,44,45.9,47.4,50.4,51.6,53.5,55.8,56.5,61.7,62.7,66.3,70.5,72.2,76.2],"cut":{"S":72.2,"A":56.5,"B":45.9}};
// ── 자동 생성 끝 ──

export const AXES = ["cap", "nw", "ppl"];
export const AXIS_N = { cap: "역량", nw: "자산", ppl: "인연" };
// 표 하나에서 값 v 의 순위 점수(0~100). 같은 값이 여러 칸이면(인연처럼 띄엄띄엄한 값) 그 칸들의 가운데 점수
export function pctOf(T, v) {
  if (!Array.isArray(T) || T.length < 2 || !isFinite(v)) return 50;
  const n = T.length - 1, step = 100 / n;
  if (v < T[0]) return 0; if (v > T[n]) return 100;
  let lo = -1, hi = -1; for (let i = 0; i <= n; i++) if (T[i] === v) { if (lo < 0) lo = i; hi = i; }
  if (lo >= 0) return ((lo + hi) / 2) * step;
  for (let i = 0; i < n; i++) if (v > T[i] && v < T[i + 1]) return (i + (v - T[i]) / (T[i + 1] - T[i])) * step;
  return 50;
}
const top = (sc) => Math.max(1, Math.min(99, Math.round(100 - sc))); // 상위 n%(1% 아래는 1%, 12-03 QA: 맨 아래도 "상위 100%"가 아니라 99%)
export function gradeOfTot(tot, cut = GT.cut) { return tot >= cut.S ? "S" : tot >= cut.A ? "A" : tot >= cut.B ? "B" : "C"; }
// raw = { cap, nw, ppl } → { raw, sc: 갈래 점수, tot: 종합 점수, top: 갈래·종합 상위 n%, g: 등급, v: 표 이름 }
export function rankOf(raw) {
  const sc = {}; for (const k of AXES) sc[k] = Math.round(pctOf(GT[k], +raw?.[k] || 0) * 10) / 10;
  const tot = Math.round(((sc.cap + sc.nw + sc.ppl) / 3) * 10) / 10;
  const tp = { tot: top(pctOf(GT.tot, tot)) }; for (const k of AXES) tp[k] = top(sc[k]);
  return { raw: { cap: Math.round(+raw?.cap || 0), nw: Math.round(+raw?.nw || 0), ppl: +raw?.ppl || 0 }, sc, tot, top: tp, g: gradeOfTot(tot), v: GT.v };
}
// 서버가 주는 기준선 받아 쓰기(지금은 서버 자리가 없어 부르는 곳 없음). 꼴이 맞는 칸만 바꾸고, 바꿨으면 true
export function setGradeTable(o) {
  if (!o || typeof o !== "object") return false;
  const ok = (T) => Array.isArray(T) && T.length >= 2 && T.every((x, i) => isFinite(x) && (i === 0 || x >= T[i - 1]));
  let ch = false; for (const k of [...AXES, "tot"]) if (ok(o[k])) { GT[k] = o[k].slice(); ch = true; }
  if (o.cut && ["S", "A", "B"].every((k) => isFinite(o.cut[k]))) { GT.cut = { S: +o.cut.S, A: +o.cut.A, B: +o.cut.B }; ch = true; }
  if (ch) { GT.v = String(o.v || "서버"); GT.n = +o.n || GT.n; }
  return ch;
}
