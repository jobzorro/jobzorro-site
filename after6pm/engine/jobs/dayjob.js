// 낮의 일 공통 엔진(12-13 대표 "낮의일은 추천대로 가자": 에어씨앤씨 → 파티룸 → 치킨집).
// 구매대행(buying_day.js)과 같은 뼈대를 투잡마다 데이터(data/day_jobs/<key>.json → GEN.DAY_JOBS)만 바꿔 쓴다.
// - 회사를 다니면: 평일 낮에만 되는 일이 가끔 온다. 장면에서 고른다 — 반차(다 받지만 최근 1년에 낼수록 회사 성과·팀장 호감이 더 깎인다) ·
//   점심시간에 뛴다(말빨 판정, 절반만) · 자리를 못 비운다(놓친 돈이 장부에 쌓인다). 같은 일이 여덟 해 안에 또 오면 알림 한 줄(못 갔다).
// - 놓친 낮이 쌓이면 '못 간 낮' 장면. 투잡이 어느 단계 이상이고 비상금 여섯 달치가 있으면 그 자리에서 본업으로(core.js full_ev).
// - 회사를 나왔으면: 장면 없이 다녀온다. 더 자주 오고 다 받는다. 본업 길 장면이 네 번 오고, 단계마다 투잡 이익 배율(perX)이 커진다.
// 저장: <투잡 상태>.dy = { n, lost, got, sum, half [반차 낸 달…], seen { 일: 달 }, t, ask, askN, askT, ft 나온 달, fs 본업 길 단계 }
// 봇 시험: DAYJOB=0 모두 끄기 · DAY_<키>=0 그 투잡만 끄기 · DAYN_<키>=JSON 숫자 덮어쓰기
import * as GEN from "../../gen/data.js";
import { log, won, monthlySpend, quitReady, mod, jo } from "../core.js";
import { bossN } from "../coseat.js";
import { waiting } from "../hard40.js";

const ENV = typeof process !== "undefined" ? process.env || {} : {};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const nar = (t) => String(t || "").replace(/(\{[^{}]+\})?("[^"\n]*")/g, (m, tag, q) => (tag ? m : "{지문}" + q)); // 손님·담당자 말은 바탕 글로(엉뚱한 인물 말풍선 막기)
const narSc = (q) => { q.text = nar(q.text); for (const c of q.choices || []) { c.text = nar(c.text); for (const k of ["ok", "ng"]) if (c[k]) c[k].text = nar(c[k].text); } return q; };
const emp = (s) => !(s.co?.quit || s.co?.fired);
const pi = (s) => s.pi || 1;
const DEF = { k: 0.5, p: 0.2, gap: 4, again: 96, fp: 0.4, half: [3, 2], halfUp: 2, lunch: 0.5, dc: [50, 75, 95], star: 0, ask: { every: 4, gap: 18, max: 5, lv: 1, emer: 6 }, per: 1 };

// cfg = { key 데이터 열쇠 · pre onChoose 접두사(예 "ab_") · tag 장면 꼬리표 · full 본업 전환 열쇠(alum.startFull) ·
//         get(s) → 투잡 상태(없으면 null) · lv(s) → 0·1·2 단계(낮의 일이 아직 없으면 −1) · pay(s, v) · cost(s, v) · star?(s, dv) · good?(s, r) · num 숫자 덮어쓰기 }
export function makeDay(cfg) {
  const C = { ...DEF, sg: 1, ...(cfg.num || {}), ask: { ...DEF.ask, ...(cfg.num?.ask || {}) } };
  if (ENV["DAYN_" + cfg.key]) Object.assign(C, JSON.parse(ENV["DAYN_" + cfg.key])); // 봇 시험: DAYN_<키>='{"k":0.4,"sg":0.5}' (sg = 본업 길 배율 줄이기)
  const on = () => ENV.DAYJOB !== "0" && ENV["DAY_" + cfg.key] !== "0";
  const Dt = () => GEN.DAY_JOBS?.[cfg.key] || {};
  const days = () => Dt().days || [], stgs = () => Dt().stg || [];
  const lv = (s) => { try { return cfg.get(s) ? cfg.lv(s) : -1; } catch (e) { return -1; } };
  const dy = (s) => { const B = cfg.get(s), d = (B.dy = B.dy && typeof B.dy === "object" ? B.dy : {}); for (const k of ["n", "lost", "got", "sum", "ask", "askN", "fs"]) if (!Number.isFinite(d[k])) d[k] = 0; d.half = Array.isArray(d.half) ? d.half : []; d.seen = d.seen || {}; return d; };
  const halfN = (s) => (cfg.get(s)?.dy?.half || []).filter((t) => s.t - t < 12).length;
  const valOf = (s, e) => Math.round((e.v[clamp(lv(s), 0, 2)] ?? e.v[2] ?? 0) * C.k * pi(s));
  const fsOf = (s) => (on() && !emp(s) && cfg.get(s) ? cfg.get(s).dy?.fs || 0 : 0);
  const star = (s, v) => { if (cfg.star && v) cfg.star(s, v); };
  const pay = (s, v) => { v = Math.round(v); return v > 0 ? cfg.pay(s, v) ?? v : 0; };
  const cost = (s, v) => { v = Math.round(v); return v > 0 ? cfg.cost(s, v) ?? v : 0; };
  const pre = cfg.pre, onDay = pre + "day", onAsk = pre + "dayq";

  // 본업 이익 배율: 나온 뒤 본업 길 단계마다 곱한다(회사를 다니면 1)
  function perX(s) { if (!on() || emp(s) || !cfg.get(s)) return 1; let x = C.per; const G = stgs(); for (let i = 0; i < fsOf(s); i++) x *= 1 + ((G[i]?.per || 1) - 1) * C.sg; return x; }

  function dayScene(s, e) {
    if (typeof e === "string") e = days().find((q) => q.k === e) || days()[0];
    const v = valOf(s, e), n = halfN(s), H = C.half, u = n * C.halfUp, bn = bossN(s); s["_" + pre + "day"] = { k: e.k, v, n };
    return { kind: "event", tag: "평일 낮", bg: e.bg || "desk", title: e.t, text: `${e.x}\n\n(걸린 돈 약 ${won(v)})`, onChoose: onDay, best: [], choices: [
      { t: `${n ? `또 반차를 낸다(1년 새 ${n + 1}번째)` : "반차를 낸다"} · 회사 성과 −${H[0] + u} · ${bn} 호감 −${H[1] + u}`, eff: {}, text: `${String(e.half).split("{팀장}").join(bn)}${n >= 2 ? ` ${jo(bn, "은", "는")} 이번에는 이유를 묻지 않았다. 달력만 봤다.` : ""}` },
      { t: "점심시간에 뛰어갔다 온다", check: { stat: "talk", dc: C.dc[clamp(lv(s), 0, 2)] }, ok: { text: e.ok, eff: {} }, ng: { text: e.ng, eff: { mental: -3 } } },
      { t: "자리를 못 비운다", eff: {}, text: e.miss }] };
  }
  function askScene(s) {
    const T = Dt().ask || {}, d = dy(s), A = C.ask, have = s.cash + (s.invest || 0), mo = Math.max(1, monthlySpend(s)), m = Math.floor(have / mo), x = s.yearX || 0;
    const barred = mod(s, "quitLock", false) && !quitReady(s).ok, go = lv(s) >= A.lv && m >= A.emer && !barred; // 선퇴사 금지 성향은 환승 조건을 채워야 나온다
    const L = T.t || [], ok = T.ok || [];
    let i = Math.max(0, d.ask - 1) % Math.max(1, L.length);
    for (let g = 0; g < L.length && ok[i] && !((ok[i] === "half" && d.half.length) || (ok[i] === "lv" && lv(s) >= 1)); g++) i = (i + 1) % L.length; // 반차를 낸 적이 있을 때 · 두 번째 단계부터 맞는 글
    const fill = (t) => String(t || "").split("{n}").join(d.n).split("{lost}").join(won(d.lost)).split("{팀장}").join(bossN(s));
    const num = `(비상금은 생활비 ${Math.min(m, 999)}달 치${x >= 0.05 ? ` · 지난 결산의 투잡 이익은 연봉의 ${x.toFixed(1)}배` : ""})`;
    const sc = { kind: "event", tag: cfg.tag, title: T.title || "못 간 낮", bg: "desk", text: `${fill(L[i])}\n\n${num}`, best: [] };
    if (!go) { const low = lv(s) < A.lv; return { ...sc, onChoose: onAsk, choices: [
      { t: low ? T.lowT || "장부를 한 번 더 펴 본다" : T.keyT || "가게 열쇠를 한번 만져 본다", eff: { mental: 2 }, text: low ? T.low || "아직은 작은 가게다. 더 커지면 그때 다시 세어 보기로 했다." : m < A.emer ? "통장이 아직 얇다. 여섯 달은 버틸 돈이 모이면 다시 생각하기로 했다." : "환승 조건부터 채우기로 했다. 나는 선퇴사는 안 하는 사람이다." },
      { t: "내일 출근 준비를 한다", eff: {}, text: "알람을 여섯 시 반에 맞췄다. 검은 칸은 다음 달에도 생길 것이다." }] }; }
    return { ...sc, onChoose: "full_ev", fullJob: cfg.full, choices: [
      { t: "회사를 나와 낮에 일한다", eff: {}, text: `사직서를 냈다. 마지막 달까지 인수인계는 깔끔하게. ${x >= 1 ? "" : "연봉만큼 벌던 건 아니다. 대신 낮이 생긴다. "}${T.go || "월급은 끊기고, 평일 낮이 내 것이 된다."}` },
      { t: "아직은 병행한다", eff: { mental: 2 }, text: "월급날을 세어 봤다. 한 해만 더 다니며 모으기로 했다. 퇴사 버튼은 회사 화면에 늘 있다." }] };
  }
  const stgScene = (i) => { const G = stgs()[i]; return { kind: "story", tag: "본업 길", title: G.t, text: `${G.x}\n\n(${G.r})`, bg: G.bg || "desk", once: "big", pace: "keep", choices: [{ t: G.b, eff: {}, text: "" }] }; };

  // 달 마감(투잡 month 안에서 부른다). good(): 좋은 일이 하나 더 붙는 날(투잡이 주면)
  function month(s, r, notes, scenes, good) {
    if (!on() || lv(s) < 0 || !days().length) return; const d = dy(s), L0 = lv(s);
    const free = () => !scenes.some((x) => x.kind === "event" || x.kind === "story");
    if (emp(s)) {
      delete d.ft; if (waiting(s)) return; // 대기발령 중에는 회의실도 반차도 없다
      const A = C.ask;
      if (!s.co?.move && s.cal !== 12 && d.ask < A.max && d.n - d.askN >= A.every && s.t - (d.askT ?? -99) >= A.gap && free()) { d.ask++; d.askN = d.n; d.askT = s.t; scenes.push(narSc(askScene(s))); return; }
      if (s.t - (d.t ?? -99) < C.gap || !r.chance(C.p)) return;
      const L = days().filter((e) => L0 >= (e.from || 0)); if (!L.length) return;
      const nw = L.filter((e) => s.t - (d.seen[e.k] ?? -999) >= C.again);
      if (nw.length && free()) { const e = r.pick(nw); d.t = s.t; d.seen[e.k] = s.t; scenes.push(narSc(dayScene(s, e))); return; }
      const e = r.pick(L), v = valOf(s, e); d.t = s.t; d.n++; d.lost += v; if (e.fee) cost(s, e.fee * pi(s)); star(s, -C.star);
      notes.push(`${cfg.tag}: ${e.note}. 약 ${won(v)}을 놓쳤어요(못 간 낮 ${d.n}번째).`); return;
    }
    if (d.ft == null) d.ft = s.t;
    const G = stgs()[d.fs], mo = s.t - d.ft;
    if (G && mo >= (G.mo || 0) && L0 >= (G.lv || 0) && free()) { const i = d.fs++; if (i === 3) s.fame = (s.fame || 0) + 3; scenes.push(narSc(stgScene(i))); log(s, `${cfg.tag} 본업: ${G.t}`, "work"); }
    if (!r.chance(C.fp)) return;
    const L = days().filter((q) => L0 >= (q.from || 0)); if (!L.length) return;
    const e = r.pick(L), v = pay(s, valOf(s, e) * r.range(0.9, 1.2)); d.got++; d.sum += v; star(s, C.star / 3);
    if (e.good && good) good(s, r);
    notes.push(`${cfg.tag}: ${e.f[d.got % e.f.length]}(+${won(v)}).`);
  }
  const choose = {
    [onDay](s, r, i, ok) {
      const d = dy(s), E = s["_" + pre + "day"] || {}, e = days().find((q) => q.k === E.k) || days()[0], v = E.v || valOf(s, e), out = [];
      const lose = (x, w) => { x = Math.round(x); d.n++; d.lost += x; out.push(`${w} 약 ${won(x)}(못 간 낮 ${d.n}번째)`); };
      if (i === 0) { const n = E.n ?? halfN(s), u = n * C.halfUp, a = C.half[0] + u, b = C.half[1] + u; d.half = [...d.half.filter((t) => s.t - t < 12), s.t]; s.co.perf = clamp(s.co.perf - a, 0, 100); s.co.boss = clamp(s.co.boss - b, 0, 100); out.push(`${cfg.tag} 수입 +${won(pay(s, v))}`, `회사 성과 −${a}`, `${bossN(s)} 호감 −${b}`); d.got++; d.sum += v; star(s, C.star / 3); }
      else if (i === 1 && ok) { out.push(`${cfg.tag} 수입 +${won(pay(s, v * C.lunch))}`); lose(v * (1 - C.lunch), "놓친 돈"); s.hp = clamp(s.hp - 6, 0, s.hpMax); out.push("스태미너 −6"); }
      else { if (i === 1) { s.hp = clamp(s.hp - 6, 0, s.hpMax); out.push("스태미너 −6"); } if (e.fee) out.push(`${e.feeN || "추가 비용"} −${won(cost(s, e.fee * pi(s)))}`); star(s, -C.star); lose(v, "놓친 돈"); }
      delete s["_" + pre + "day"]; return out;
    },
    [onAsk]() { return []; },
  };
  // 보드에 보일 한 줄
  function line(s) {
    if (!on() || lv(s) < 0) return null; const d = dy(s);
    if (emp(s)) return { emp: 1, n: d.n, lost: d.lost, half: halfN(s) };
    return { emp: 0, got: d.got, sum: d.sum, n: d.n, lost: d.lost, fs: d.fs, names: stgs().slice(0, d.fs).map((x) => x.t) };
  }
  const lineText = (s) => { const L = line(s); if (!L) return ""; return L.emp ? (L.n ? `못 간 낮 ${L.n}번 · ${won(L.lost)}${L.half ? ` · 1년 새 반차 ${L.half}번` : ""}` : "평일 낮에만 되는 일이 가끔 와요") : `낮에 다녀온 일 ${L.got}번 · ${won(L.sum)}${L.names.length ? ` · ${L.names.join(" → ")}` : ""}`; };
  const demo = { day: (s, k) => narSc(dayScene(s, k || days()[0]?.k)), ask: (s) => narSc(askScene(s)), road: (s, i = 0) => narSc(stgScene(i)) };
  for (const k of Object.keys(choose)) { const f = choose[k]; choose[k] = (s, ...a) => (cfg.get(s) ? f(s, ...a) : (delete s["_" + pre + "day"], [])); } // 12-13 QA: 투잡을 접은 뒤 남은 장면을 골라도 안 터지게
  return { C, on, dy, halfN, perX, month, choose, line, lineText, demo, dayScene, askScene, stgScene, valOf, onDay, onAsk };
}
