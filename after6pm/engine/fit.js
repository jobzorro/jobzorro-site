// 12-13 전수검사: 글이 지금 사정에 맞는지 거르는 자리(대표 지시 "상황에 맞지 않게 이벤트가 뜨는 거").
//   조건표는 data/fit.json(GEN.FIT) 하나에 모은다. 글은 원래 자료에 두고, 여기에는 "언제 떠도 되나"와 "안 맞을 때 바꿀 낱말(sub)"만 적는다.
//   need 낱말(앞에 ! 는 반대, "a|b" 는 둘 중 하나): core.js reqHas 의 것 전부 + emp 재직 · mate 지금 같은 회사 사람 · nokid 아이 없음 · cal:5,6 달 · wedM 결혼기념일 달
//     · newwed 결혼 두 해 안 · lvM3 사귄 지 서너 달 · holi 명절 달 · spEmp 배우자가 회사원 · age:38-41 · kid:2-10 아이 나이
//   끄기: FIT=0 (견주기용)
import * as GEN from "../gen/data.js";
import { CHAR, reqHas } from "./core.js";
import * as CT from "./coteam.js"; import * as SPO from "./spouse.js";

const F = () => GEN.FIT || {};
const ON = !(typeof process !== "undefined" && process.env?.FIT === "0");
export const emp = (s) => !(s.co?.quit || s.co?.fired || s.co?.retired);
const inCal = (s, L) => L.includes(s.cal);
const near12 = (d) => d >= 11 && (d % 12 === 0 || (d + 1) % 12 === 0); // 달 마감 장면은 다음 달 첫머리에 읽는다
const coWorker = (c) => !!(c && (c.team || c.co || (c.hangouts || []).includes("office")));
export function need1(s, k, id) {
  if (k === "emp") return emp(s);
  if (k === "out") return !emp(s);
  if (k === "mate") return CT.isNowMate(s, id);
  if (k === "exmate") return coWorker(CHAR[id]) && !CT.isNowMate(s, id);
  if (k === "nokid") return !(s.fam?.kids || []).length && !s.fam?.pregnant;
  if (k === "wedM") return s.fam?.marriedT != null && near12(s.t - s.fam.marriedT);
  if (k === "newwed") return s.fam?.marriedT != null && s.t - s.fam.marriedT < 24;
  if (k === "lvM3") { const t = s.rel?.[id]?.loverSince; return t != null && s.t - t >= 2 && s.t - t <= 4; }
  if (k === "holi") return inCal(s, [1, 2, 9, 10]);
  if (k === "lvY") { const t = s.rel?.[id]?.loverSince; return t != null && near12(s.t - t); }
  if (k === "spEmp") return SPO.spEmp(s);
  if (k.startsWith("cal:")) return inCal(s, k.slice(4).split(",").map(Number));
  if (k.startsWith("age:")) { const [a, b] = k.slice(4).split("-").map(Number), g = (s.startAge || 27) + s.t / 12; return g >= a && g < b + 1; }
  if (k.startsWith("kid:")) { const [a, b] = k.slice(4).split("-").map(Number); return (s.fam?.kids || []).some((q) => { const g = (s.t - q.born) / 12; return g >= a && g <= b; }); }
  if (k.startsWith("rank<")) return emp(s) && (s.co.rank || 0) < +k.slice(5);
  return reqHas(s, k);
}
// 조건 목록이 다 맞나
export function ok(s, L, id) {
  if (!ON || !L) return true;
  for (const q of Array.isArray(L) ? L : [L]) { const neg = q[0] === "!", has = (neg ? q.slice(1) : q).split("|").some((k) => need1(s, k, id)); if (neg ? has : !has) return false; }
  return true;
}
const row = (g, key) => { const v = F()[g]?.[key]; return Array.isArray(v) ? { need: v } : v || null; };
// 조건표의 한 칸: 무리(chat · friend · story · ask · crisis · hev · arc · meet · pe) 와 열쇠로 묻는다
export const fits = (s, g, key, id) => ok(s, row(g, key)?.need, id);
export const timed = (g, key) => (row(g, key)?.need || []).some((q) => /^(wedM|holi|lvM3|cal:)/.test(q)); // 때를 타는 글(그 달에 먼저 고른다)
// 바꿀 낱말: 조건이 안 맞을 때 sub 가 있으면 그 글로 바꿔 쓴다. 없으면 null(안 띄운다)
const swap = (x, S) => (typeof x === "string" ? S.reduce((t, [a, b]) => t.split(a).join(b), x) : Array.isArray(x) ? x.map((y) => swap(y, S)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swap(v, S)])) : x);
export function dress(s, g, key, obj, id) { const R = row(g, key); if (!R || ok(s, R.need, id)) return obj; return R.sub ? swap(obj, R.sub) : null; }
export const canMeet = (s, id) => { const R = row("meet", id); return !R || ok(s, R.need, id) || !!R.sub; };
// 옛 회사 사람(지금 같은 회사가 아님)이 지금도 같은 회사인 것처럼 말하는 글인가
const CO_RE = /탕비실|구내식당|사내|우리 팀|같은 팀|옆 팀|그쪽 팀|옆자리|회의실|회의 때|회의록|결재|교차 평가|본부 |본부장|휴게실|우리 회사|같은 회사|이 회사|3층|복도에서|엘리베이터/;
export const staleCo = (s, id, text) => ON && coWorker(CHAR[id]) && !CT.isNowMate(s, id) && CO_RE.test(String(text || ""));
export const isCoWorker = (id) => coWorker(CHAR[id]);
export const FIT_ON = () => ON;
export const seminarOk = (s, id) => !coWorker(CHAR[id]) && canMeet(s, id) && !frozen(s, id); // 회사 밖 모임에서 처음 만날 수 있는 사람
// 학생·취준생은 내가 서른다섯을 넘기면 새로 만나지 않는다(그 나이 그대로라 어색하다)
const YOUNG = /학생|취준|준비생|과대|휴학|새내기|학년|인턴|졸업반|복학/; // 12-14 "○학년"·"인턴"·"복학생"도(c051·c024·c025·c110·c057)
export const frozen = (s, id) => ON && (s.startAge || 27) + s.t / 12 >= 35 && YOUNG.test(CHAR[id]?.job || "");
// 12-14 이미 아는 학생·취준생도 해가 지나면 졸업한다: 시작하고 GROW_Y 해가 지나면 직업 글·인사말을 졸업 뒤 꼴로("시각디자인과 4학년 · 42세"가 남던 것). 회사 사람(인턴 등)은 회사 규칙을 따른다
export const GROW_Y = 4;
export const grown = (s, c) => ON && !!c && !coWorker(c) && YOUNG.test(c.job || "") && (s?.t || 0) / 12 >= GROW_Y;
export function jobAged(s, c) { const j = String(c?.job || ""); if (!grown(s, c)) return j; const m = /([가-힣]+?과)\s*\d학년/.exec(j) || /\(([가-힣]+?과) 졸업\)/.exec(j); return m ? `회사원 · ${m[1]} 출신` : "회사원"; }
// 글 갈래: {co:회사 다닐 때|나온 뒤} · {sj:투잡 있을 때|없을 때} · {pa:부모님 계실 때|안 계실 때} · {sp:기혼|미혼} · {wi:겨울|다른 철}
export function fork(s, t) {
  if (typeof t !== "string" || t.indexOf("{") < 0) return t;
  return t.replace(/\{(co|sj|pa|sp|wi):([^|{}]*)\|([^{}]*)\}/g, (_, k, a, b) => ((k === "co" ? emp(s) : k === "sj" ? (s.sj?.active || []).length > 0 : k === "sp" ? !!s.fam?.spouse : k === "wi" ? inCal(s, [11, 12, 1, 2]) : need1(s, "parents")) ? a : b));
}
export const mateOf = (s, id) => CT.isNowMate(s, id);
// 인물 소개 줄의 직함: 옛 회사 사람에게 '우리 팀·우리 회사'를 붙이지 않는다
export function jobNow(s, c) { if (!coWorker(c)) return jobAged(s, c); /* 12-14 */ if (CT.isNowMate(s, c.id)) return c.job; return "옛 회사 " + String(c.job || "사람").replace(/^(우리 회사|우리 팀|회사)\s*/, ""); }
const sideOn = (s) => (s.sj?.active || []).length > 0;
const SIDE_RE = /투잡|부업/;
const chTxt = (ch) => (ch.msg || []).join(" ");
// 12-13 QA: 조건이 안 맞아도 대신 쓸 글(sub)이 있으면 바꾼 사본을 쓴다(회사 연인 까톡·이야기의 퇴사 뒤 판). 바꾼 사본에는 dressed 표시
export function dressK(s, g, id, o) { if (!ON || !o?.k) return o; const R = row(g, `${id}:${o.k}`); if (!R || ok(s, R.need, id)) return o; return R.sub ? { ...swap(o, R.sub), dressed: true } : o; }
// 연인·배우자·두근두근 까톡
export function chatOk(s, id, ch) {
  if (!ON) return true;
  if (!ch.dressed && !fits(s, "chat", `${id}:${ch.k}`, id)) return false;
  if (!sideOn(s) && (ch.k === "myjob" || SIDE_RE.test(chTxt(ch)))) return false;
  return !staleCo(s, id, chTxt(ch));
}
// 친구 까톡: 보낸 사람의 하는 일·나이에 맞는 글만(data/fit.json friend)
const FRIEND_SAL = new Set(["quit", "jobhop", "boss", "haircut", "foodie", "channel", "toast"]); // 12-14 회사 다니는 사람 전제 까톡(부장·사표·회사 화분): 자료 조건이 없으면 엔진이 회사원·나이 상한을 건다
export function friendOk(s, id, ch) {
  if (!ON) return true; const c = CHAR[id], R = row("friend", ch.k) || (FRIEND_SAL.has(ch.k) ? { salary: 1, age: [23, 58] } : null);
  if (!sideOn(s) && SIDE_RE.test(chTxt(ch))) return false;
  if (!R) return true; const age = (c?.age || 30) + s.t / 12, j = c?.job || "";
  if (R.shop && (coWorker(c) || !/사장|주인|점주|공방|카페|식당|포차|꽃집|베이커/.test(j))) return false;
  if (R.salary && !(coWorker(c) || /과장|팀장|대리|차장|부장|매니저|사원|주임|책임|선임|은행원|MD|PM|디자이너|기획|인사|재무|마케/.test(j))) return false;
  if (R.age && (age < R.age[0] || age > R.age[1])) return false;
  if (R.single === true && c?.single === false) return false;
  if (R.single === false && c?.single !== false) return false;
  return ok(s, R.need, id);
}
// 조력자 사건(호의·일손·큰 건)
export function hevOk(s, id, tier, P) { if (!ON) return true; if (!fits(s, "hev", `${id}:${tier}`, id)) return false; return !P || !staleCo(s, id, `${P.title || ""} ${P.text || ""} ${(P.choices || []).map((c) => [c.t, c.text, c.ok, c.ng].map((x) => (typeof x === "string" ? x : "")).join(" ")).join(" ")}`); }
// 연애 이야기 막 · 질문 · 위기
export function loveOk(s, g, id, k, o) {
  if (!ON) return true; if (!o?.dressed && !fits(s, g, `${id}:${k}`, id)) return false;
  const t = typeof o === "string" ? o : `${o?.title || ""} ${o?.text || ""} ${o?.q || ""} ${(o?.choices || []).map((c) => `${c.t || ""} ${c.text || ""} ${c.re || ""}`).join(" ")}`;
  if (!sideOn(s) && SIDE_RE.test(typeof o === "string" ? o : `${o?.text || ""} ${o?.q || ""}`)) return false;
  return !staleCo(s, id, t);
}
// 낱말 바꾸기만 하는 무리(mv 이직 글): 열쇠가 있으면 바꾼 사본을 준다
export function reword(T, g, key) { const S = ON && F()[g]?.[key]; return S ? { ...swap(T, S), k: T.k } : T; }
// 장면 하나를 통째로(core.js openScene 이 꺼낼 때 부른다): 제목·본문·선택지·결과 글의 갈래를 지금 사정으로 푼다
export function forkSc(s, sc) {
  const f = (t) => fork(s, t), g = (o) => (o ? { ...o, text: f(o.text) } : o);
  return { ...sc, title: f(sc.title), text: f(sc.text), ...(sc.choices ? { choices: sc.choices.map((c) => ({ ...c, t: f(c.t), text: f(c.text), ...(c.textBad ? { textBad: f(c.textBad) } : {}), ...(c.ok ? { ok: g(c.ok) } : {}), ...(c.ng ? { ng: g(c.ng) } : {}) })) } : {}) };
}
