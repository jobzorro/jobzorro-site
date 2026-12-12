// 12-12 에어씨앤씨 '같이 하는 사람들'(대표: "팀 만드는 거에 메리트를 주고, 그전에 인맥을 많이 만드는 걸 목표로 하는 특이한 투잡으로"). 스위치 AB_TEAM_ON
// 흐름: 첫 숙소 석 달 → 옆 골목 사장님 장면(사람부터 만들라는 말) → 호감 40 넘는 사람이 셋 모이면 팀 결성 장면 → 서로 돕는 사건 → 10년 함께하면 엔딩 카드.
// 팀이 하는 일: 청소할 일이 준다 · 꽉 찬 방의 손님을 넘겨준다 · 명의 부탁을 잘 들어주고 용돈도 덜 받는다 · 청소비가 조금 준다. 달마다 밥값이 든다.
// 저장 s.ab.tm = { hint: 사장님 장면 달, no: 미룬 달, t0: 결성 달, ids: [인물], st: "clean"|"guest", ev: 다음 사건 달, seen: [본 사건], wash: 공동 세탁실, n: 결성한 횟수 }. 없으면 처음부터 시작한다.
import * as D from "../defs.js";
import * as SYN from "../syn.js";
import * as HL from "../heroine.js";
import { CHAR, addMoney, addAff, applyEff, log, jo, won } from "../core.js";

export const TM = {
  hintM: 3, formM: 6, aff: 40, need: 3, max: 6, low: 25, noWait: 8,
  work: 0.1, workClean: 0.12, workMax: 0.65, // 한 사람마다 줄어드는 청소·관리 필요량 · '청소부터' 덤 · 상한
  occ: 0.01, occGuest: 0.03, // 한 사람마다 늘어나는 예약 · '손님부터' 덤
  wash: 0.1, per: 0.02, // 공동 세탁실 · 한 사람마다 줄어드는 청소비
  meal: 2, ask: 0.3, fee: 0.85, raise: 0.6, trouble: 0.5, // 달마다 밥값(한 사람) · 명의 부탁 성공 덤 · 용돈 · 해마다 인상 · 더 달라/빼 달라 확률
  gap: [8, 13], washCost: 300,
};
if (typeof process !== "undefined" && process.env?.ABTM) Object.assign(TM, JSON.parse(process.env.ABTM)); // 봇 시험용
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const P = (s, x) => Math.max(1, Math.round(x * SYN.pi(s)));
export const on = () => !!D.AB_TEAM_ON;
export const T = (s) => s.ab?.tm || null;
const gone = (x) => !x || (x.exT != null && !x.lover && !x.spouse); // 헤어진 사람(다시 사귀거나 결혼했으면 아니다)
const nm = (id) => CHAR[id]?.name || "";
export const ids = (s) => (on() && T(s)?.t0 != null ? (T(s).ids || []).filter((id) => CHAR[id] && s.rel[id]) : []);
export const size = (s) => ids(s).length;
export const isMate = (s, id) => ids(s).includes(id);
// 부탁해도 안 미안한 사람: 호감 40 이상. 헤어진 사람·멀리 떠난 사람·직장 상사는 뺀다
export function cands(s) {
  const me = new Set(ids(s));
  return Object.entries(s.rel || {}).filter(([id, x]) => CHAR[id] && !me.has(id) && x.aff >= TM.aff && !gone(x) && !x.affair && CHAR[id].rank !== "boss" && !HL.isAway(s, id)).sort((a, b) => b[1].aff - a[1].aff).map(([id]) => id);
}
// 아직 팀이 아니지만 조금만 더 가까워지면 되는 사람(보드에 얼굴로)
export function near(s) { const c = new Set(cands(s)), me = new Set(ids(s)); return Object.entries(s.rel || {}).filter(([id, x]) => CHAR[id] && !c.has(id) && !me.has(id) && !gone(x) && x.aff >= 15 && CHAR[id].rank !== "boss" && !HL.isAway(s, id)).sort((a, b) => b[1].aff - a[1].aff).map(([id]) => id); }
// ── 효과 ──
export function workF(s) { const n = size(s); return n ? 1 - Math.min(TM.workMax, n * TM.work + (T(s).st === "clean" ? TM.workClean : 0)) : 1; }
export function occF(s) { const n = size(s); return n ? 1 + n * TM.occ + (T(s).st === "guest" ? TM.occGuest : 0) : 1; }
export function cleanF(s) { const n = size(s); return n ? (1 - n * TM.per) * (T(s).wash ? 1 - TM.wash : 1) : 1; }
export const askAdd = (s, id) => (isMate(s, id) ? TM.ask : 0);
export const feeF = (s, id) => (isMate(s, id) ? TM.fee : 1);
export const raiseF = (s, id) => (isMate(s, id) ? TM.raise : 1);
export const troubleF = (s, id) => (isMate(s, id) ? TM.trouble : 1);
export const joinP = (s, id) => clamp(0.35 + ((s.rel[id]?.aff || 0) - TM.aff) / 80 + (s.st.talk || 0) / 300, 0.2, 0.95);

const list = (a) => a.map(nm).filter(Boolean).join(" · ");
const ev = (s, o) => ({ kind: "event", tag: "에어씨앤씨", bg: "airbnb", onChoose: "ab_tm", ...o });
export function hintScene() {
  return ev(null, { tm: "hint", once: "big", title: "옆 골목 숙소 사장님", text: "체크아웃 청소를 끝내고 이불 보따리를 안고 나오는데, 옆 골목 숙소 사장님이 똑같은 보따리를 안고 서 있었다. 그런데 그 집은 네 명이 나눠 들고 있었다.\n\n\"혼자 하시죠? 저도 2년은 혼자 했어요. 지금은 넷이 해요. 못 가는 날 대신 가 주고, 방이 꽉 차면 손님도 넘겨주고.\"", choices: [
    { t: "어떻게 모였는지 묻는다", eff: {}, text: "\"처음부터 일 얘기를 한 건 아니에요. 동기, 취미에서 만난 동생, 옆집 사람. 부탁해도 안 미안한 사이부터 만들었죠. 일은 그다음이에요.\" 사장님은 남는 수건 두 장을 얹어 주고 갔다." },
    { t: "아직은 혼자가 편하다고 한다", eff: {}, text: "\"그럴 때죠. 그래도 사람은 미리 만나 둬요. 급할 때 찾으면 늦어요.\" 사장님은 보따리를 고쳐 안고 골목을 내려갔다." },
  ] });
}
export function formScene(s) {
  const c = cands(s).slice(0, TM.need), again = (T(s).n || 0) > 0;
  return ev(s, { tm: "form", tmIds: c, who: c[0], once: "big", cine: "ab_team", title: again ? "다시 모인 옥상" : "옥상에 모인 열쇠", text: `${again ? "흩어졌던 자리에 다시 테이블을 폈다." : "저녁을 사겠다고 불렀는데 다들 정말로 왔다."} ${list(c)}. 숙소 얘기를 꺼내자 잠깐 조용했다가, ${jo(nm(c[0]), "이", "가")} 먼저 자기 열쇠를 테이블에 올려놓았다.\n\n"우리도 방 하나씩 해 볼까? 네가 바쁘면 내가 가고, 내가 바쁘면 네가 오고."\n\n열쇠가 하나둘 가운데로 모였다.`, choices: [
    { t: "같이 하자. 청소부터 돌아가며 하기로 한다", eff: {}, text: "당번표를 만들었다. 첫 주 당번은 나다. 혼자 세 시간 걸리던 방이 다 같이 붙으니 한 시간도 안 걸렸다. 이불 터는 소리보다 웃는 소리가 컸다." },
    { t: "같이 하자. 꽉 찬 날 손님부터 넘겨주기로 한다", eff: {}, text: "단톡방을 만들었다. \"이번 주 토요일 두 명, 받을 사람?\" 5분 만에 답이 왔다. 놓치던 손님이 이제 우리 중 누군가의 손님이 된다." },
    { t: "고맙지만 아직은 혼자 해 보겠다고 한다", eff: {}, text: "\"그래, 필요하면 말해.\" 다들 열쇠를 도로 주머니에 넣었다. 저녁은 맛있었다." },
  ] });
}
// 팀이 된 뒤의 사건. 본 것은 다시 안 나온다(여섯 개를 다 보면 조용히 이어진다)
const lk = (s, v) => (s.cash < P(s, v) ? { lock: `${won(P(s, v))}이 있어야 해요` } : {}); // 현금이 모자라면 잠근다(다른 선택지가 늘 있다)
const EV = {
  night: (s, a) => ({ title: "새벽 두 시, 대신 간 사람", text: `새벽 두 시에 손님 전화가 왔다. 보일러가 멈췄단다. 나는 기차로 두 시간 거리에 있었다. 단톡방에 올리자마자 ${jo(nm(a), "이", "가")} 답했다. "나 깼어. 지금 간다."\n\n아침에 별 다섯 개짜리 후기가 올라왔다. 주인보다 주인 친구가 더 친절했다고 적혀 있었다.`, choices: [
    { t: `제대로 된 저녁을 산다 (−${won(P(s, 10))})`, ...lk(s, 10), eff: {}, text: `${jo(nm(a), "은", "는")} 고기를 3인분 시켰다. "이 맛에 새벽에 가지." 다음에는 내가 갈 차례다.` },
    { t: "고맙다고 길게 적어 보낸다", eff: {}, text: "답장은 짧았다. \"야, 다음엔 네가 가.\" 그래서 다음 달에는 정말로 내가 갔다." }] }),
  money: (s, a) => ({ title: "누가 더 많이 했나", text: `${jo(nm(a), "이", "가")} 할 말이 있다며 남았다. "기분 나쁘게 듣지 마. 지난달에 청소를 나는 일곱 번, 너는 세 번 갔더라." 세어 보니 맞는 말이었다.`, choices: [
    { t: `밀린 몫만큼 바로 보낸다 (−${won(P(s, 30))})`, ...lk(s, 30), eff: {}, text: "\"이렇게까지 하라는 건 아니었는데.\" 그래도 얼굴이 풀렸다. 그날부터 당번표에 횟수를 적는 칸이 생겼다." },
    { t: "다음 달 당번을 두 배로 선다", eff: {}, text: "한 달 내내 이불을 털었다. 팔은 아팠지만 말은 다시 편해졌다." },
    { t: "그 정도는 서로 이해하자고 한다", eff: {}, text: `"…그래." ${jo(nm(a), "은", "는")} 더 말하지 않았다. 단톡방 답장이 조금 느려졌다.` }] }),
  full: (s, a) => ({ title: "열 명짜리 예약", text: `${jo(nm(a), "이", "가")} 전화했다. "대만에서 오는 가족이 열 명이래. 우리 방 하나로는 안 되는데, 네 방이랑 붙이면 되거든. 할래?"`, choices: [
    { t: "방을 붙여서 받는다", eff: {}, text: "방 세 개를 이틀 동안 같이 썼다. 할머니가 떠나는 날 모두에게 펑리수를 한 상자씩 안겼다." },
    { t: "다른 팀원에게 양보한다", eff: {}, text: "\"이번엔 네가 해. 지난번에 내가 받았잖아.\" 다음 날 단톡방에 커피 쿠폰이 올라왔다." }] }),
  sick: (s, a) => ({ title: "당번이 아픈 날", text: `${jo(nm(a), "이", "가")} 독감에 걸렸다. 체크아웃이 세 건, 체크인은 네 시다. "미안한데 오늘만…" 목소리가 다 쉬었다.`, choices: [
    { t: "내가 대신 다 돈다", eff: {}, text: "방 세 개를 돌고 죽까지 문 앞에 걸어 두고 왔다. 사흘 뒤 '살았다'는 문자가 왔다." },
    { t: `청소 업체를 불러 준다 (−${won(P(s, 18))})`, ...lk(s, 18), eff: {}, text: "업체가 세 시간 만에 끝냈다. 돈으로 막을 수 있는 날은 돈으로 막는 게 맞다." },
    { t: "나도 오늘은 어렵다고 한다", eff: {}, text: "결국 체크인이 한 시간 늦어졌다. 아무도 뭐라 하지 않았는데, 그게 더 걸렸다." }] }),
  wash: (s, a) => ({ title: "빨래방에서 나온 얘기", text: `빨래방에서 이불 여덟 채를 돌리다 ${jo(nm(a), "이", "가")} 계산기를 두드렸다. "우리가 빨래방에 쓰는 돈이면, 반지하 하나 얻어서 대형 세탁기 놓는 게 싸."`, choices: [
    { t: `공동 세탁실을 만든다 (내 몫 ${won(P(s, TM.washCost))})`, ...lk(s, TM.washCost), eff: {}, text: "대형 세탁기 두 대와 건조기 한 대. 문에는 당번표를 붙였다. 이불 냄새가 달라졌다는 후기가 하나 올라왔다." },
    { t: "빨래방을 계속 쓴다", eff: {}, text: "\"그래, 여기 믹스커피도 공짜고.\" 건조기가 다 돌 때까지 둘이 만화책을 봤다." }] }),
  leave: (s, a) => ({ title: "한 사람이 빠지겠다고 한다", text: `${jo(nm(a), "이", "가")} 먼저 만나자고 했다. "나 본업이 너무 바빠졌어. 폐 끼치기 전에 빠지는 게 맞는 것 같아." 열쇠를 만지작거리기만 하고 내려놓지는 못했다.`, choices: [
    { t: "당번을 빼 줄 테니 남아 달라고 한다", check: { stat: "talk", dc: 50 }, ok: { text: "\"…진짜 그래도 돼?\" 열쇠가 도로 주머니로 들어갔다. 한 달 뒤, 빼 준 당번 날에 제일 먼저 와 있었다.", eff: {} }, ng: { text: "\"고마운데, 그러면 내가 더 미안해.\" 열쇠가 테이블에 놓였다. 마지막 저녁은 다 같이 먹었다.", eff: {} } },
    { t: "웃으면서 보내 준다", eff: {}, text: "\"바쁜 거 끝나면 언제든 와.\" 떠나는 날 다들 나와서 손을 흔들었다. 숙소 일이 아니어도 볼 사람이다." }] }),
};
const ORDER = ["night", "full", "money", "wash", "sick", "leave"];
export function evScene(s, k, a) { const x = EV[k](s, a); return ev(s, { tm: k, tmA: a, who: a, ...(k === "full" ? { cine: "ab_teamday" } : {}), ...x }); }
function drop(s, id) { const M = T(s); M.ids = M.ids.filter((x) => x !== id); if (M.ids.length < 2) { const rest = M.ids.slice(); M.ids = []; M.t0 = null; M.no = s.t; log(s, "같이 하던 사람들이 흩어졌다.", "work"); return rest.length ? [`팀이 흩어졌어요. ${nm(rest[0])}도 각자 하기로 했어요`] : ["팀이 흩어졌어요"]; } return [`같이 하는 사람 ${M.ids.length}명`]; }

// 달마다(abnb.js month 끝). n0: 이번 달 에어씨앤씨 장면이 시작된 자리 — 다른 장면이 있으면 다음 달로 미룬다
export function tick(s, r, notes, scenes, n0) {
  if (!on()) return 0; const A = s.ab;
  if (A.tm?.t0 != null && A.tm.last != null && s.t - A.tm.last > 6) { Object.assign(A.tm, { t0: null, ids: [], no: s.t, last: null }); notes.push("숙소 일을 쉬는 동안 같이 하던 사람들은 각자의 일로 돌아갔다"); } // 숙소 없이 반년이 지나면 흩어진다
  if (!A.units.length) return 0;
  const M = (A.tm = A.tm || {}), free = scenes.length === n0; let cost = 0;
  if (M.t0 != null) {
    M.last = s.t;
    for (const id of (M.ids || []).slice()) { const x = s.rel[id]; if (gone(x) || x.aff < TM.low || HL.isAway(s, id)) { const L = drop(s, id); notes.push(`${jo(nm(id), "이", "가")} 숙소 일에서 빠졌다. ${L[0]}`); if (M.t0 == null) break; } else { x.last = s.t; if (s.t % 3 === 0) x.aff = clamp(x.aff + 1, 0, 100); } } // 같이 일하니 사이가 멀어지지 않는다
    if (M.t0 == null) return 0;
    cost = mealCost(s); s.cash -= cost; addMoney(s, "exp", "에어씨앤씨 비용", cost);
    if (free && s.t >= (M.ev ?? s.t + 1)) {
      const k = ORDER.find((x) => !(M.seen || []).includes(x) && !(A.cohost && (x === "money" || x === "sick")) /* 청소를 코호스트가 하면 당번 다툼은 없다 */ && (x !== "wash" || (s.t - M.t0 >= 24 && s.cash >= P(s, TM.washCost) * 2)) && (x !== "leave" || size(s) >= 3 && s.t - M.t0 >= 48));
      M.ev = s.t + r.int(TM.gap[0], TM.gap[1]);
      if (k) { (M.seen = M.seen || []).push(k); const L = ids(s), O = L.filter((id) => !s.rel[id].spouse); scenes.push(evScene(s, k, r.pick(O.length ? O : L))); } // 같이 사는 배우자는 사건 주인공으로 안 나온다
    }
    return -cost;
  }
  if (!free) return 0;
  const m0 = Math.max(...A.units.map((u) => u.months || 0));
  if (M.hint == null) { if (m0 >= TM.hintM) { M.hint = s.t; scenes.push(hintScene()); } return 0; }
  if (m0 >= TM.formM && (M.no == null || s.t - M.no >= TM.noWait) && cands(s).length >= TM.need) { M.no = s.t; scenes.push(formScene(s)); }
  return 0;
}
function fx(s) { return [...(s.ab.cohost ? [] : [`청소할 일 −${Math.round((1 - workF(s)) * 100)}%`]), `예약 +${Math.round((occF(s) - 1) * 100)}%`, `모임 밥값 월 −${won(mealCost(s))}`]; }
export const mealCost = (s) => P(s, TM.meal) * size(s);
export function choose(s, r, i, okv, sc) {
  const M = (s.ab.tm = s.ab.tm || {}), a = sc?.tmA, pay = (v) => { const c = P(s, v); s.cash -= c; addMoney(s, "exp", "에어씨앤씨 비용", c); return `−${won(c)}`; }, af = (id, v) => { const g = addAff(s, id, v); return g ? `${nm(id)} 호감 ${g > 0 ? "+" : ""}${Math.round(g)}` : ""; };
  let L = [];
  switch (sc?.tm) {
    case "hint": L = [`마음 맞는 사람 ${TM.need}명이 모이면 같이 할 수 있어요`]; break;
    case "form": {
      if (i === 2) { M.no = s.t; L = ["혼자 계속한다"]; break; }
      M.ids = (sc.tmIds || []).filter((id) => s.rel[id]); M.t0 = s.t; M.st = i === 0 ? "clean" : "guest"; M.n = (M.n || 0) + 1; M.last = s.t; M.ev = s.t + r.int(4, 7);
      log(s, `${M.ids.map(nm).slice(0, -1).join(", ")}${M.ids.length > 1 ? ", " : ""}${jo(nm(M.ids[M.ids.length - 1]), "과", "와")} 함께 숙소 팀을 결성했다.`, "work"); L = [`팀 결성: 나 · ${list(M.ids)}`, ...fx(s), "명의 부탁도 잘 들어줘요"]; break;
    }
    case "night": L = i === 0 ? [pay(10), af(a, 7)] : [af(a, 3)]; break;
    case "money": L = i === 0 ? [pay(30), af(a, 6)] : i === 1 ? [...applyEff(s, { hp: -8 }), af(a, 5)] : [af(a, -9)]; break;
    case "full": if (i === 0) { const v = P(s, 45); s.cash += v; addMoney(s, "inc", "에어씨앤씨 매출", v); L = [`+${won(v)}`, ...applyEff(s, { hp: -5 }), af(a, 3)]; } else L = ids(s).map((id) => af(id, 3)); break;
    case "sick": L = i === 0 ? [...applyEff(s, { hp: -9 }), af(a, 8)] : i === 1 ? [pay(18), af(a, 4)] : [af(a, -9)]; break;
    case "wash": if (i === 0) { L = [pay(TM.washCost)]; M.wash = s.t; L.push(`청소비 −${Math.round(TM.wash * 100)}%`); log(s, "팀 공동 세탁실을 만들었다.", "work"); } else L = [af(a, 3)]; break;
    case "leave": if (!isMate(s, a)) L = [af(a, 2), "이미 각자 하기로 했다"]; else if (i === 0 && okv) L = [af(a, 8), "팀에 남았다"]; else { const x = af(a, 4); L = [x, ...drop(s, a)]; } break;
  }
  return L.filter(Boolean);
}
// 보드에서 부르기(행동 ab_team)
export function can(s, id) { if (!on()) return "지금은 쓸 수 없어요"; if (T(s)?.t0 == null) return "같이 하는 사람들이 생기면 부를 수 있어요"; if (!s.ab.units.length) return "숙소를 먼저 열어야 해요"; if (size(s) >= TM.max) return `${TM.max}명이면 충분해요`; const C = cands(s); if (!C.length) return `호감 ${TM.aff}이 넘는 사람이 없어요`; if (id && !C.includes(id)) return "아직 부탁할 사이가 아니에요"; if (s.t - (T(s).callT ?? -99) < 2) return "지난번에 부른 지 얼마 안 됐어요"; return null; }
export function call(s, r, id) {
  const M = T(s), who = id && cands(s).includes(id) ? id : cands(s)[0]; M.callT = s.t;
  if (r.chance(joinP(s, who))) { M.ids.push(who); log(s, `${jo(nm(who), "이", "가")} 숙소 팀에 들어왔다.`, "work"); return { lines: [`${nm(who)} 합류`, ...fx(s)], msg: `"열쇠 하나 더 있어?" ${jo(nm(who), "이", "가")} 앞치마부터 챙겨 왔다.` }; }
  return { lines: [`${nm(who)}: 다음에`], msg: `"마음은 굴뚝같은데 이번 분기는 진짜 안 돼." ${jo(nm(who), "이", "가")} 미안해했다.` };
}
export const months = (s) => (size(s) ? s.t - T(s).t0 : 0);
// 시험 화면용: 아는 사람 n명을 만들어 둔다. k: 0 사장님 · 1 결성 · 2 팀이 된 보드 · 3~8 사건
export function demo(s, k, mk) {
  const M = (s.ab.tm = {}), L = (s.cast || []).filter((id) => CHAR[id] && CHAR[id].rank !== "boss").slice(0, 6); for (const id of L) { mk(id); s.rel[id].aff = 58 - L.indexOf(id) * 4; }
  if (k === 0) return hintScene(); M.hint = s.t; if (k === 1) return formScene(s);
  Object.assign(M, { t0: s.t - 14, ids: L.slice(0, 3), st: "clean", n: 1, ev: s.t + 6 }); return k === 2 ? null : evScene(s, ORDER[k - 3], L[0]);
}
