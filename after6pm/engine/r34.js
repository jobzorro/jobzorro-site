// 12-20 3·4회차 특전 보강 가운데 '가. 지난 장부'와 '다. 투자 일기'(대표 "3. 4회차는 가, 나, 다, 라 다해줘"). 나·라(숫자)는 round.js ownOf · thriftOf.
// 스위치 D.R34_ON(기본 켬. 끄기: 봇 R34=0 · 주소 -r34off). 끄면 아래 함수는 아무 일도 안 한다(기록도 안 남긴다).
// 회차 사이 저장: meta.led = { tutoring: [제자], cs: [멘티], petsit: [단골 집] } · meta.invDy = { 사건 id: [고른 번호, 순자산 변화(만원), 나중에 결과가 나는 선택이면 1] }
//   ui.js 가 판 끝(renderEnding)에 meta 에 적고, 다음 회차 시작(ngGiftsToStart)에 s.ng.led · s.ng.invDy 로 넘긴다.
// 판 안의 저장: s.rb = { 투잡: { t0 처음 찾아올 수 있던 달, n 찾아온 수, N 찾아올 수, done } } · s.invDy(이번 인생에서 본 투자 사건)
// 가. 같은 투잡을 다시 고르면 지난 인생의 사람 가운데 RD.r34.back.min~max 명이 첫해(win 달)에 하나씩 찾아온다. 자리가 없으면 기다렸다가 온다(late 달까지).
//     투잡마다 찾아오는 꼴: 과외 = 맨 앞 문의(소개 · 시범수업 전환 +trial) · 컨설팅 = 이름 붙은 첨삭 손님 · 펫시팅 = 사전 만남을 마친 단골 후보 집(신뢰 trust)
// 다. 지난 인생에서 본 투자 사건이면 장면 글 아래에 "지난 인생에선 '…'를 골랐다. …" 한 줄(3회차부터 · 일어난 일의 기록).
import * as D from "./defs.js";
import * as RD from "./round.js";
import * as SJ from "./sj.js";
import * as REG from "./reg.js";
import * as CS from "./cs.js";
import * as MT from "./cs_mentee.js";
import { log, won, jo } from "./core.js"; // 서로 불러 쓰므로 함수 안에서만 쓴다

export const JOBS = ["tutoring", "cs", "petsit"];
const TAG = { tutoring: "제자", cs: "멘티", petsit: "단골" };
const backFn = (k) => (k === "cs" ? CS.ledBack : REG.get(k)?.ledBack);
const recFn = (k) => (k === "cs" ? MT.ledRec : REG.get(k)?.ledRec);
const hsh = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const nmOf = (p) => String(p?.nm || p?.n || "");

// ── 가. 지난 장부 ──
// 판 끝: 이번 인생에 장부가 있는 투잡만 새로 적고, 안 한 투잡은 지난 기록을 그대로 둔다. 바뀐 게 없으면 null
export function ledEnd(s, old) {
  if (!D.R34_ON || !s) return null; const o = { ...(old && typeof old === "object" ? old : {}) }; let ch = 0;
  for (const k of JOBS) { const f = recFn(k); if (!f || !s[k]) continue; let L = null; try { L = f(s); } catch (e) { console.warn(e); } if (Array.isArray(L) && L.length) { o[k] = L; ch = 1; } }
  return ch ? o : null;
}
// 달마다(core.js endMonth, 투잡 달 마감 뒤): 하고 있는 투잡에 지난 장부가 있으면 차례가 된 사람이 찾아온다
export function backMonth(s, notes) {
  if (!RD.backOn(s)) return; const led = s.ng?.led; if (!led || typeof led !== "object") return;
  const B = RD.RD.r34.back;
  for (const k of JOBS) {
    const L = Array.isArray(led[k]) ? led[k].filter((p) => p && nmOf(p)) : null; if (!L?.length || !SJ.isActive(s, k)) continue;
    const fn = backFn(k); if (!fn) continue;
    const rb = (s.rb = s.rb && typeof s.rb === "object" ? s.rb : {});
    if (!rb[k]) rb[k] = { t0: s.t, n: 0, N: Math.min(L.length, B.min + (hsh(`${s.seed}:rb:${k}`) % (B.max - B.min + 1))) };
    const X = rb[k]; if (X.done) continue;
    if (X.n >= X.N || X.n >= L.length) { X.done = 1; continue; }
    const due = X.t0 + 1 + Math.floor((X.n * (B.win - 2)) / Math.max(1, X.N)); if (s.t < due) continue;
    let out = null; try { out = fn(s, L[X.n]); } catch (e) { console.warn(e); out = ""; }
    if (out === null || out === undefined) { if (X.n === 0) X.t0 = s.t; else if (s.t > X.t0 + B.win + B.late) X.done = 1; continue; } // 아직 받을 수 없다(개업 전 · 자리 없음): 첫 사람이면 시계를 미룬다
    X.n++; if (X.n >= X.N) X.done = 1;
    if (!out) continue; // 이미 와 있는 사람(같은 이름)
    notes.push(out);
    const nm = nmOf(L[X.n - 1]);
    log(s, k === "petsit" ? `지난 인생의 단골 집이 다시 연락해 왔다 · ${nm}` : `지난 인생의 ${TAG[k]} ${jo(nm, "이", "가")} 다시 찾아왔다`, "work");
  }
}
// 화면용: 이번 생에 찾아온 사람 수(없으면 null)
export function backInfo(s) { const rb = s?.rb; if (!rb) return null; const o = {}; for (const k of JOBS) if (rb[k]?.n) o[k] = rb[k].n; return Object.keys(o).length ? o : null; }

// ── 다. 투자 일기 ──
// 투자 사건을 고른 순간(core.js SCENE_FN.inv_ev): 고른 번호 · 그 자리에서 바뀐 순자산 · 몇 달 뒤 결과가 나는 선택인지
export function diaryRec(s, id, i, d, c) {
  if (!D.R34_ON || !s || !id) return;
  const o = (s.invDy = s.invDy && typeof s.invDy === "object" ? s.invDy : {});
  o[id] = [i, Math.round(d || 0), c?.reb ? 1 : 0];
}
// 판 끝: 이번 인생에서 본 사건만 덮어쓴다(안 본 사건은 더 예전 인생의 기록이 남는다)
export function diaryEnd(s, old) {
  if (!D.R34_ON || !s?.invDy || typeof s.invDy !== "object" || !Object.keys(s.invDy).length) return null;
  return { ...(old && typeof old === "object" ? old : {}), ...s.invDy };
}
// 장면 글 아래 한 줄. tOf(i) = 그 선택지 글
export function diaryLine(s, e, tOf) {
  if (!RD.diaryOn(s) || !e?.id) return ""; const x = s.ng?.invDy?.[e.id]; if (!Array.isArray(x)) return "";
  let t = ""; try { t = String(tOf(x[0]) || ""); } catch (er) { t = ""; }
  t = t.replace(/\s*\([^)]*\)\s*$/, "").trim(); if (!t) return "";
  const d = +x[1] || 0, res = d >= 1 ? `${jo(won(d), "을", "를")} 벌었다` : d <= -1 ? `${jo(won(-d), "을", "를")} 잃었다` : x[2] ? "결과는 몇 달 뒤에 났다" : "큰돈은 오가지 않았다";
  return `\n\n지난 인생에선 ${jo(`'${t}'`, "을", "를")} 골랐다. ${res}.`;
}
