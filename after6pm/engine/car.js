// After 6PM 12-15 자동차(대표 확정 시안 v2 + 12-15 추가 지시 "차는 웬만하면 사게, 없으면 힘들게, 중고도, 10년 되면 바꾸기")
// - 차 26대(국산 9 · 외제차 7 · 슈퍼카 10, 전기차 7) + 캠핑 트레일러. 표와 글은 data/car.json(GEN.CAR). 돈은 물가 1배 만원, 실제로는 그 판 물가(s.pi)를 곱한다.
// - 한 번에 한 대. 탈것 칸(s.eq.ride)에 낀 차만 효과(장비 칸 B안). 모든 차 행동력 +1(1회차 첫 3년 = 순위 판은 0, 다른 효과는 붙음). 미니밴은 아이가 있으면 +1 더.
// - 새 차 또는 중고(1~8년 된 연식). 값 = 새 차값 × (1 − 해마다 깎임)^(지난 달/12)(12-15 QA: 달 단위로 깎인다. 연식 표시는 해 단위), 중고로 살 때 × 0.92. 차 나이는 산 날이 아니라 연식부터 센다(그래서 중고는 10년이 빨리 온다).
// - 달 유지비 없음(기름·정비는 교통비와 퉁). 보험료는 살 때 그해 남은 달 몫을 바로 내고(1월에 사면 12/12), 그 뒤 12월마다 다음 해 1년 치를 미리 낸다. 팔아도 돌려받지 않는다. 사고를 보험으로 막으면 다음 해 보험료 ×1.1.
// - 차값은 순자산·파이어에 넣지 않는다. 그냥 팔면 남은 값의 85%, 바꿀 때(보상 판매)는 90%(12-15 QA: 사서 바로 팔아 남는 돈이 없게). 트레일러도 같다.
// - 트레일러는 '차 뒤' 칸(s.eq.tow). 끌 수 있는 차(tow)를 탈것 칸에 꼈을 때만 효과.
// - 차가 없으면 삶이 무거울수록 불이익(lifeW): 결혼·아이·나이·이동 많은 투잡. 1회차 첫 3년과 혼자 사는 20대 초반엔 거의 0. 미리 알리지 않고 일어난 뒤 한 줄.
// - 사건: 첫 차 받는 날(살 때) · 접촉 사고 · 주차 딱지 · 겨울 방전(내연기관만) · 전기차 넷(충전소 줄·충전 자리 다툼·겨울 주행거리·충전기 고장) · 고장(연식이 오랠수록 잦음) · 10년·12년·15년 '바꿀 때가 됐다'
//   아이: 새벽 진통 · 카시트 · 한밤 응급실(famev.js k_fever) · 등원 라이드 · 첫 가족 여행 · 운전 가르치기
// - 저장 s.car = { id 지금 차 · my 연식 달(s.t 기준, 새 차면 산 달) · t 산 달 · first {id,t} 처음 산 차 · tr {id,my,t} 트레일러 · ask 10년 이벤트를 물은 나이 ·
//                 sur 다음 보험료 할증(1.1) · dv0 운전 연차 기준(0달 때 연차, 새 판 3 = 아버지 차 경력) · ins30 서른 보험료 줄을 쓴 표시 · shop 상점을 열 차례(1) · ev {사건: 달} · kl [진통 본 아이 born] · ks 카시트 본 아이 born · ry 등원 본 해 · trip · teach · bat 방전 본 겨울 · jr 사원 외제차 장면 본 차(산 달) · dTr 트럭 첫 데이트 · hT 지난달 집 종류 · abT 트레일러×에어씨앤씨 줄 }
// - 끄기(견주기용): node CAROFF=1 → 차 표가 비고(예전 중고차 틀) 불이익·사건 없음. 손잡이 NOCARX='{"k":1.3}'
// 난수는 판 씨앗 해시(엔진 난수를 안 건드림). 이 파일은 round.js·rng.js·gen/data.js 만 읽는다.
import * as RD from "./round.js";
import { hashStr } from "./rng.js";
import * as GEN from "../gen/data.js";
const ENV = (typeof process !== "undefined" && process.env) || {};
export const ON = !ENV.CAROFF;
const EQON = !ENV.EQOFF;
const J = GEN.CAR || {};
export const RULE = { used: [1, 8], usedCut: 0.92, trade: 0.9, sell: 0.85, ask: [10, 12, 15], ...(J.rule || {}) };
export const CARS = ON ? J.cars || [] : [];
export const CBY = Object.fromEntries(CARS.map((c) => [c.id, c]));
export const isTrailer = (id) => CBY[id]?.g === "트레일러";
export const isCar = (id) => !!CBY[id] && !isTrailer(id);
export const CAR_IDS = CARS.filter((c) => !isTrailer(c.id)).map((c) => c.id);
export const TR_IDS = CARS.filter((c) => isTrailer(c.id)).map((c) => c.id);
// 차 없는 불이익 손잡이(봇으로 맞춘 값). k 는 전체 배수
export const NOCAR = { k: 1, fare: 60, risk: 0.2, ship: 0.06, cost: 0.05, fam: 0.2, hpKid: 2, hpKid2: 3, taxiP: 0.08, taxi: 4, kidP: 0.1, visit: 0.4, date: 0.6 };
if (ENV.NOCARX) Object.assign(NOCAR, JSON.parse(ENV.NOCARX));
export const MOBILE = ["carwash", "petsit", "buying", "ucafe", "chicken", "pr"]; // 이동 많은 투잡(출장 세차·펫시팅·구매대행·무인카페·치킨·파티룸)
const ADD = new Set(["clSat", "monthMental", "hpRec", "convBonus", "promoBonus", "ucHp"]); // 더하는 키(나머지는 곱)

export const pi = (s) => Math.max(1, s?.pi || 1);
const r10 = (v) => Math.round(v / 10) * 10;
const hu = (s, tag) => (hashStr(`${s.seed}:car2:${tag}:${s.t}`) % 100000) / 100000;
const pick = (s, L, tag) => (L && L.length ? L[hashStr(`${s.seed}:carl2:${tag}:${s.t}`) % L.length] : "");
const jo = (w, a, b) => { const c = String(w || "").charCodeAt(String(w || "").length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
const cl = (x) => Math.max(0, Math.min(100, x));
const kidsIn = (s, y0, y1) => (s.fam?.kids || []).filter((k) => { const a = ((s.t ?? 0) - k.born) / 12; return a >= y0 && a < y1; });

export function ens(s) {
  if (!s) return {}; if (!s.car || typeof s.car !== "object") s.car = {};
  if (s.car.dv0 == null) s.car.dv0 = Math.max(3, Math.floor(s.age ?? 27) - 20) - Math.floor((s.t ?? 0) / 12); else if (!Number.isInteger(s.car.dv0)) s.car.dv0 = Math.floor(s.car.dv0); // 12-15 QA: s.age 는 소수라 내림(작업본 시험 저장에 남은 소수도 고친다) // 예전 저장: 20세부터 운전했다고 보고(최소 3년) 거꾸로 채운다. 새 판은 core.js newGame 이 3
  // 예전 저장의 중고차(생활 아이템 car, 1,500만) → H사 준중형 세단 5년 된 것(남은 값이 비슷하다)
  if (ON && s.items?.car !== undefined) { const t0 = s.items.car; delete s.items.car; if (s.eq?.ride === "car") delete s.eq.ride;
    if (!curId(s)) { s.items.h_sedan = t0; Object.assign(s.car, { id: "h_sedan", my: t0 - 60, t: t0, ask: 0 }); s.car.first = s.car.first || { id: "h_sedan", t: t0 }; if (s.eq && !s.eq.ride) s.eq.ride = "h_sedan"; } }
  return s.car;
}
export const curId = (s) => { const id = s?.car?.id; return id && isCar(id) && s.items?.[id] !== undefined ? id : null; };
export const trId = (s) => { const id = s?.car?.tr?.id; return id && isTrailer(id) && s.items?.[id] !== undefined ? id : null; };
export const hasCar = (s) => !!curId(s);
const wornId = (s, k, id) => !!id && (!EQON || s.eq?.[k] === id);
export const carOn = (s) => wornId(s, "ride", curId(s)); // 탈것 칸에 낀 차가 있다
export const towOn = (s) => carOn(s) && !!CBY[curId(s)]?.tow && wornId(s, "tow", trId(s));
export const ageY = (s, my) => Math.max(0, Math.floor(((s.t ?? 0) - (my ?? s.t ?? 0)) / 12));
export const ageF = (s, my) => Math.max(0, ((s.t ?? 0) - (my ?? s.t ?? 0)) / 12); // 값 계산용(달 단위)
export const carAge = (s) => (curId(s) ? ageY(s, s.car.my) : 0);
// 연식(달력 연도). s.year·s.cal 이 없으면 null
export const modelYear = (s, my) => (s.year == null || s.cal == null ? null : Math.floor((s.year * 12 + s.cal - 1 - ((s.t ?? 0) - my)) / 12));
export const yearTag = (s, id) => { const my = id && id === curId(s) ? s.car.my : id && id === trId(s) ? s.car.tr.my : null; const y = my == null ? null : modelYear(s, my); return y == null ? "" : `${String(y).slice(-2)}년식`; };
// 값: 지금 물가의 새 차값 × (1 − 깎임)^나이(해, 소수 = 달 단위). 중고로 살 때는 0.92 더
export const value = (s, id, age) => { const c = CBY[id]; return c ? r10(c.p * pi(s) * Math.pow(1 - c.dep, Math.max(0, age))) : 0; };
export const priceOf = (s, id, age = 0) => (age > 0 ? r10(value(s, id, age) * RULE.usedCut) : value(s, id, 0));
export const curValue = (s) => (curId(s) ? value(s, curId(s), ageF(s, s.car.my)) : 0);
export const trValue = (s) => (trId(s) ? value(s, trId(s), ageF(s, s.car.tr.my)) : 0);
export const sellOf = (s, which = "car") => Math.round((which === "tow" ? trValue(s) : curValue(s)) * RULE.sell); // 그냥 팔 때 받는 돈
export const tradeOf = (s, id) => Math.round((isTrailer(id) ? trValue(s) : curValue(s)) * RULE.trade); // 이 물건을 사면 넘기는 지금 것의 값
const ownerOf = (id) => (isTrailer(id) ? "tow" : "ride");

// 사기(core.js buyCar 가 돈 기록). 지금 차(또는 트레일러)는 보상 판매로 넘긴다
export function buy(s, id, age = 0) {
  ens(s); const c = CBY[id]; if (!ON || !c) return { ok: false, msg: "없는 차예요" };
  age = Math.max(0, Math.min(RULE.used[1], Math.floor(age || 0)));
  const tr = isTrailer(id), old = tr ? trId(s) : curId(s), oldAge = old ? (tr ? ageY(s, s.car.tr.my) : carAge(s)) : 0;
  if (old === id && oldAge === age) return { ok: false, msg: "지금 타는 차예요" };
  const cost = priceOf(s, id, age), back = old ? Math.round((tr ? trValue(s) : curValue(s)) * RULE.trade) : 0, need = cost - back, ins = insPart(s, id);
  if ((s.cash || 0) < need + ins) return { ok: false, msg: `현금이 ${Math.ceil(need + ins - (s.cash || 0)).toLocaleString()}만 원 모자라요` };
  if (old) drop(s, old);
  s.cash -= need + ins; const my = (s.t ?? 0) - age * 12, first = !tr && !s.car.first;
  if (tr) s.car.tr = { id, my, t: s.t }; else { Object.assign(s.car, { id, my, t: s.t, ask: 0, shop: 0 }); if (first) s.car.first = { id, t: s.t }; }
  s.items = s.items || {}; s.items[id] = s.t; s.eq = s.eq || {}; s.eq[ownerOf(id)] = id;
  const lines = [`${c.n} · ${age ? `${age}년 된 중고` : tr ? "새것" : "새 차"} ${cost.toLocaleString()}만`]; if (back) lines.push(`타던 것 보상 판매 +${back.toLocaleString()}만`);
  if (!tr && RD.rankLock(s)) lines.push("순위 판에서는 행동력이 붙지 않아요");
  if (tr && !(carOn(s) && CBY[curId(s)]?.tow)) lines.push("끌 수 있는 차 뒤에 달아야 효과가 붙어요");
  if (first && J.ins?.first) lines.push(J.ins.first.replace("{fa}", s.flags?.parentGone != null ? "가족" : "아버지").replace("{y}", String(drvYears(s))));
  if (ins) lines.push(`보험료 ${ins.toLocaleString()}만(올해 남은 ${13 - (s.cal || 1)}달 몫 · 다음부터 12월에 1년 치 ${insOne(s, id).toLocaleString()}만)`);
  return { ok: true, cost, back, need, ins, lines, title: tr ? "트레일러를 받은 날" : first ? "첫 차 받는 날" : "새 차 받는 날", text: c.first, cg: `car_first_${id}`, msg: `${c.n} 샀어요` };
}
function drop(s, id) { delete s.items[id]; for (const k in s.eq || {}) if (s.eq[k] === id) delete s.eq[k]; if (isTrailer(id)) delete s.car.tr; else { s.car.id = null; s.car.ask = 0; } }
// 팔기: 남은 값의 85%(RULE.sell) · 보상 판매(0.9)는 buy 에서만. 보험료는 돌려주지 않는다. 돌려준 돈은 core.js 가 기록한다
export function sell(s, which = "car", rate = RULE.sell) {
  ens(s); const id = which === "tow" ? trId(s) : curId(s); if (!id) return { ok: false, msg: "팔 차가 없어요" };
  const v = Math.round((which === "tow" ? trValue(s) : curValue(s)) * rate); drop(s, id); s.cash += v;
  return { ok: true, cash: v, lines: [`${CBY[id].n} 팔았다 +${v.toLocaleString()}만`], msg: `${CBY[id].n} 팔았어요` };
}

// 행동력: 낀 차 +1(순위 판 0) · 미니밴은 13세 미만 아이가 있으면 +1 더
export function apOf(s) { if (!ON || !carOn(s) || RD.rankLock(s)) return 0; const c = CBY[curId(s)]; return 1 + (c.kidAp && kidsIn(s, 0, 13).length ? c.kidAp : 0); }
// 차 없는 무게 0~1(× NOCAR.k). 1회차 첫 3년·차가 있으면 0
export function lifeW(s) {
  if (!ON || !s || RD.rankLock(s) || hasCar(s)) return 0;
  let w = 0; const age = s.age ?? 27;
  if (s.fam?.spouse) w += 0.35;
  if (kidsIn(s, 0, 13).length) w += 0.5;
  w += age >= 36 ? 0.5 : age >= 33 ? 0.35 : age >= 30 ? 0.2 : 0; // 30대 중반으로 갈수록 무겁게(봇 첫 측정에서 차를 사면 오히려 손해라 올림)
  if ((s.sj?.active || []).some((j) => MOBILE.includes(j))) w += 0.3;
  return Math.min(1, w) * NOCAR.k;
}
const scaleM = (m, x) => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, ADD.has(k) ? v * x : 1 + (v - 1) * x]));
export function penM(s, w = lifeW(s)) {
  if (w <= 0) return null; const N = NOCAR, m = { cwRisk: 1 + N.risk * w, psRisk: 1 + N.risk * w, byShip: 1 + N.ship * w, prCost: 1 + N.cost * w, chFamTire: 1 + N.fam * w };
  if (w >= 0.5) m.ucHp = 1;
  if (kidsIn(s, 0, 13).length) m.hpRec = -Math.round((kidsIn(s, 0, 7).length || (s.fam?.kids || []).length >= 2 ? N.hpKid2 : N.hpKid) * N.k);
  return m;
}
// items.js itemMods 가 부른다
export function mods(s) {
  if (!ON || !s) return []; ens(s); const out = [];
  if (carOn(s)) { const c = CBY[curId(s)], ap = apOf(s); out.push({ m: ap ? { ...(c.m || {}), apBonus: ap } : c.m || {} }); }
  if (towOn(s)) out.push({ m: scaleM(CBY[trId(s)].m, CBY[curId(s)].towX || 1) });
  const pm = penM(s); if (pm) out.push({ m: pm });
  return out;
}
// 1년 보험료(지금 물가, 1만 원 단위 · 화면과 청구가 같은 값) · monthlySpend 에는 12로 나눈 몫
// 12-15 대표 "30세 넘으면 싸지고, 아버지 차 같이 운전한 연차로": 1년 보험료 = 기본(c.ins) × 나이(30세 미만 1.2) × 운전 연차(0~2년 1.15 · 3~5년 1 · 6년+ 0.9) × 사고 할증(보험 처리한 다음 해 1.1)
export const INS = { young: 1.2, drv: [[2, 1.15], [5, 1], [99, 0.9]], sur: 1.1 };
export const drvYears = (s) => Math.max(0, Math.floor((s?.car?.dv0 ?? 3) + Math.floor((s?.t ?? 0) / 12))); // 차가 없는 해에도 쌓인다(아버지 차·렌트)
export const insX = (s) => ((s?.age ?? 27) < 30 ? INS.young : 1) * INS.drv.find(([y]) => drvYears(s) <= y)[1] * (s?.car?.sur || 1);
export const insOne = (s, id) => (CBY[id] ? Math.round(CBY[id].ins * (isTrailer(id) ? 1 : insX(s)) * pi(s)) : 0); // 1년 보험료(상점 표시 = 12월 청구)
export const insPart = (s, id) => Math.round(insOne(s, id) * (13 - (s?.cal || 1)) / 12); // 살 때 내는 그해 남은 달 몫(1월 12/12 · 12월 1/12)
export function insOf(s) { const id = curId(s), t = trId(s); return (id ? insOne(s, id) : 0) + (t ? insOne(s, t) : 0); }
export const spend = (s) => (ON && s?.car ? Math.round(insOf(s) / 12) : 0);
// 화면 설명
export function desc(s, id) {
  const c = CBY[id]; if (!c) return ""; const L = [c.plus];
  if (!isTrailer(id)) L.push(RD.rankLock(s) ? "순위 판에서는 행동력이 붙지 않아요" : "행동력 +1");
  if (id === curId(s) || id === trId(s)) { const v = id === curId(s) ? curValue(s) : trValue(s); L.push(`지금 값 ${v.toLocaleString()}만`); }
  L.push(`1년 보험료 ${insOne(s, id).toLocaleString()}만`); if (c.minus) L.push(c.minus);
  return L.filter(Boolean).join(" · ");
}
// 상점 목록(cards_ui.js): 그룹·값(연식별)
export function shopList(s) { ens(s); return CARS.map((c) => ({ ...c, prices: [0, ...range(RULE.used[0], RULE.used[1])].map((a) => ({ age: a, price: priceOf(s, c.id, a), year: modelYear(s, (s.t ?? 0) - a * 12) })), trade: tradeOf(s, c.id), own: c.id === curId(s) || c.id === trId(s) })); }
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// 부모님 뵙기(core.js act → items.carVisit): 차가 있으면 효과 +30%(차마다 par) · 없으면(무게가 있을 때) −20%
export function visit(s, res) {
  if (!ON || !res || s.flags?.parentGone != null || !(s.fam?.parents > 0)) return; const L = (res.lines = res.lines || []);
  if (carOn(s)) { const x = 2 * ((CBY[curId(s)].par || 1.3) - 1), ax = Math.abs(x), g = Math.sign(x) * (Math.floor(ax) + (hu(s, "par") < ax % 1 ? 1 : 0)); if (g < 0) { s.fam.parents = cl(s.fam.parents + g); L.push(`부모님이 차를 낯설어하셨다 · 부모님 건강 ${g}`); } if (g > 0) { s.fam.parents = cl(s.fam.parents + g); s.mental = cl((s.mental || 0) + g); L.push(`차로 다녀왔다 · 부모님 건강 +${g} · 멘탈 +${g}`); const l = pick(s, J.drive?.parents, "p"); if (l) res.msg = `${res.msg || ""} ${l}`.trim(); } return; }
  const w = lifeW(s); if (w > 0 && hu(s, "parn") < NOCAR.visit * Math.min(1, w)) { s.fam.parents = cl(s.fam.parents - 1); s.mental = cl((s.mental || 0) - 1); res.msg = `${res.msg || ""} ${J.nocar?.parents || ""}`.trim(); L.push("부모님 건강 −1 · 멘탈 −1"); }
}
// 데이트·여행(core.js personAct → items.carDrive): 호감 조금 더 / 차가 없으면 가끔 −1
export function drive(s, kind, rel) {
  if (!ON || !rel || (kind !== "date" && kind !== "trip")) return "";
  if (carOn(s) && kind === "date" && ["h_truck", "h_etruck"].includes(curId(s)) && !s.car.dTr && J.ev?.more?.dateTruck) { s.car.dTr = s.t; rel.aff = cl((rel.aff || 0) + 2); return `${J.ev.more.dateTruck} 호감 +2`; } // 12-15 트럭으로 간 첫 데이트(한 번)
  if (carOn(s)) { const x = 3 * ((CBY[curId(s)].date || 1.2) - 1) * (kind === "trip" ? 1.5 : 1), g = Math.floor(x) + (hu(s, "date") < x % 1 ? 1 : 0); if (!g) return ""; rel.aff = cl((rel.aff || 0) + g); return `${pick(s, J.drive?.[kind], kind) || "차로 다녀왔다."} 호감 +${g}`; }
  const w = lifeW(s); if (w > 0 && hu(s, "daten") < NOCAR.date * Math.min(1, w)) { rel.aff = cl((rel.aff || 0) - 1); return `${J.nocar?.date || ""} 호감 −1`; }
  return "";
}
// 한밤 응급실(famev.js k_fever '응급실로 달린다'): 차가 있으면 스태미너 −8 → −4 · 다음 달 행동력 −1 없음 / 없으면 택시비 5만 더
export function erEff(s, e, M) {
  if (!ON) return e; if (carOn(s)) { const { ap, ...x } = e; return { ...x, hp: Math.round((e.hp || 0) / 2) }; }
  return lifeW(s) > 0 ? { ...e, cash: (e.cash || 0) - M(s, 5), hp: (e.hp || 0) - 2 } : e;
}
export const erText = (s, t) => (!ON ? t : carOn(s) ? `${J.kid?.er?.car || ""} ${t}`.trim() : lifeW(s) > 0 ? `${J.kid?.er?.none || ""} ${t}`.trim() : t);

// 달마다(items.monthItems → core.js endMonth). C.pay(이름, 만원) 지출 · C.inc(이름, 만원) 수입
export function month(s, notes, scenes, C = {}) {
  if (!ON || !s) return; ens(s); const id = curId(s), c = id && CBY[id], P = pi(s), E = (s.car.ev = s.car.ev || {}), pay = C.pay || ((n, v) => { s.cash -= v; }), inc = C.inc || ((n, v) => { s.cash += v; });
  const fill = (t) => String(t || "").replace(/\{carul\}/g, c ? jo(c.n, "을", "를") : "차를").replace(/\{car\}/g, c ? c.n : "차");
  let sc = 0; const scene = (x) => { if (sc || scenes.some((y) => y?.tag === "차" || y?.tag === "아이·차")) return false; sc = 1; scenes.push(x); return true; };
  // 1) 12월: 다음 해 보험료를 미리(살 때 그해 몫은 냈다)
  if (s.cal === 12) { const v = insOf(s); if (v) { pay("자동차 보험", v); notes.push(`내년 자동차 보험 1년 치 ${v.toLocaleString()}만`); if ((s.age ?? 27) >= 30 && !s.car.ins30 && curId(s)) { s.car.ins30 = 1; if (J.ins?.age30) notes.push(J.ins.age30); } else if ((s.age ?? 27) >= 30) s.car.ins30 = 1; } s.car.sur = 1; } // 할증은 한 해 고지에만
  // 2) 트레일러 대여(쉬는 달, 끌 수 있는 차 뒤에 달았을 때)
  if (towOn(s) && hu(s, "rent") < 0.5) { const bnb = (s.sj?.active || []).includes("airbnb"), v = Math.round((CBY[trId(s)].rent || 0) * P * (bnb ? 1.5 : 1)); if (v) { inc("트레일러 대여", v); if (bnb && !s.car.abT && J.ev?.more?.trailerBnb) { s.car.abT = s.t; notes.push(`${J.ev.more.trailerBnb} +${v.toLocaleString()}만`); } } } // 12-15 에어씨앤씨 하는 판은 숙소처럼 1.5배
  // 3) 낀 차 사건
  if (id && carOn(s)) {
    const age = carAge(s), X = J.ev || {}, repX = c.repX || 1;
    // 10년·12년·15년: 바꿀 때가 됐다(연식부터 센 나이)
    const a = (RULE.ask || []).filter((x) => age >= x && (s.car.ask || 0) < x).pop();
    if (a && X.old) { const o = X.old, firstCar = s.car.first?.id === id && s.car.first?.t === s.car.t, y = modelYear(s, s.car.my);
      if (scene({ kind: "event", tag: "차", onChoose: "car_ch", car: { k: "old", age }, title: o.title, text: fill(o.text).replace("{km}", String(Math.round(age * 1.4))).replace("{y}", y == null ? "" : String(y)).replace("{age}", String(age)),
        choices: [{ t: o.swap, swap: 1, eff: {}, text: o.swapT }, { t: o.keep, eff: { mental: 2 }, text: firstCar ? `${o.keepT} ${o.keepFirst}` : o.keepT }] })) s.car.ask = a; }
    // 접촉 사고(2~3년에 한 번 꼴)
    if ((s.t ?? 0) - (E.crash ?? -99) >= 18 && hu(s, "crash") < 0.03 && X.crash) { const k = X.crash, v = r10(60 * P * repX * (c.safe || 1));
      if (scene({ kind: "event", tag: "차", onChoose: "car_ch", car: { k: "crash", v }, title: k.title, text: fill(k.text) + (c.safe ? ` ${k.safe}` : ""),
        choices: [{ t: k.ins, eff: { mental: -1 }, text: k.insT }, { t: `${k.own}(${v.toLocaleString()}만)`, eff: { cash: -v, cashAs: "차 수리", mental: -1 }, text: k.ownT }] })) E.crash = s.t; }
    // 주차 딱지
    if (!c.noTicket && (s.t ?? 0) - (E.tk ?? -99) >= 4 && hu(s, "tk") < 0.08 * (c.ticketX || 1)) { E.tk = s.t; const v = Math.round(4 * P); pay("주차 딱지", v); notes.push((pick(s, X.ticket, "tk") || "주차 딱지 {v}만 원.").replace("{v}", v.toLocaleString())); }
    // 겨울 방전: 내연기관 차만(겨울에 한 번쯤, 오래된 차일수록)
    if (!c.ev && [12, 1, 2].includes(s.cal)) { const wy = s.cal === 12 ? s.year : (s.year ?? 0) - 1; if (E.bat !== wy && hu(s, "bat") < 0.1 + 0.02 * age) { E.bat = wy; const job = s.co && !s.co.quit && !s.co.fired && !s.co.retired; if (job) s.co.perf = cl((s.co.perf || 0) - 2); notes.push(job ? `${X.battery} 회사 성과 −2` : String(X.battery || "").replace(/ ?보험 출동을 기다리다 지각했다\./, " 보험 출동을 한 시간 기다렸다.")); } }
    // 12-15 대표 "전기차는 방전 말고 전기차 특유의 문제": 충전소 줄 · 충전 자리 다툼(화해 한 번) · 겨울 주행거리 · 충전기 고장
    if (c.ev && X.evx) { const V = X.evx, hp = (d) => { s.hp = Math.max(0, (s.hp || 0) - d); };
      if ((s.t ?? 0) - (E.q ?? -99) >= 5 && hu(s, "evq") < 0.07) { E.q = s.t; const hol = [1, 9].includes(s.cal); hp(hol ? 3 : 2); notes.push(`${hol ? V.queueH : V.queue} 스태미너 −${hol ? 3 : 2}`); }
      else if ((s.t ?? 0) - (E.fg ?? -99) >= 10 && hu(s, "evf") < 0.08 * (c.seats >= 7 ? 1.5 : 1)) { const peace = (E.fgN || 0) >= 1 && !E.pc; E.fg = s.t; E.fgN = (E.fgN || 0) + 1; if (peace) { E.pc = s.t; s.mental = cl((s.mental || 0) + 2); notes.push(`${V.peace} 멘탈 +2`); } else { s.mental = cl((s.mental || 0) - 2); notes.push(`${V.fight} 멘탈 −2`); } }
      else if ([12, 1, 2].includes(s.cal) && (s.t ?? 0) - (E.wr ?? -99) >= 2 && hu(s, "evw") < 0.15) { E.wr = s.t; hp(1); notes.push(`${V.winter} 스태미너 −1`); }
      else if ((s.t ?? 0) - (E.br ?? -99) >= 24 && hu(s, "evb") < 0.025) { E.br = s.t; const v = Math.round(10 * P); pay("충전기 고장", v); notes.push(`${V.broken} ${v.toLocaleString()}만`); } }
    // 고장: 5년 넘은 차부터, 10년 넘으면 더 잦고 비싸다
    if (age >= 5 && (s.t ?? 0) - (E.fix ?? -99) >= 5 && hu(s, "fix") < 0.006 * (age - 4) * (age >= 10 ? 1.6 : 1)) { E.fix = s.t; const v = r10(25 * P * repX * (1 + Math.max(0, age - 10) * 0.15)) || 10; pay("차 수리", v); notes.push(`${pick(s, X.fix, "fix")} 수리비 ${v.toLocaleString()}만`); }
    // 12-15 시안 v2 장면(일어난 달에만 한 줄)
    const MO = X.more || {};
    // 사원이 탄 대형 세단·외제차: 그 차로 처음 출근한 달 한 번
    if (MO.junior && s.co && !s.co.quit && !s.co.fired && !s.co.retired && (s.co.rank || 0) === 0 && (c.g !== "국산" || id === "g_large") && s.car.jr !== s.car.t) { s.car.jr = s.car.t; s.co.perf = cl((s.co.perf || 0) - 2); s.mental = cl((s.mental || 0) + 1); notes.push(`${fill(MO.junior)} 회사 성과 −2 · 멘탈 +1`); }
    // 하이퍼카 반나절 충전: 한 번
    if (MO.hyper && id === "r_hyper" && !E.hc && hu(s, "hc") < 0.2) { E.hc = s.t; s.hp = Math.max(0, (s.hp || 0) - 3); s.mental = cl((s.mental || 0) + 2); notes.push(`${MO.hyper} 스태미너 −3 · 멘탈 +2`); }
    // 트럭으로 이사: 집이 바뀐 달
    const hT = s.house?.type; if (s.car.hT !== undefined && hT && s.car.hT !== hT && MO.move && ["h_truck", "h_etruck", "t_cyber"].includes(id)) { const v = r10(50 * P); inc("아낀 이사비", v); notes.push(`${fill(MO.move)} +${v.toLocaleString()}만`); }
  }
  if (s.house?.type) s.car.hT = s.house.type;
  // 4) 아이와 차
  const K = J.kid || {}, kids = s.fam?.kids || [], lock = RD.rankLock(s), have = carOn(s), w = lifeW(s);
  for (const k of kids) {
    const am = (s.t ?? 0) - k.born;
    if (am === 0 && !(s.car.kl || []).includes(k.born) && K.labor && (have || w > 0)) { const L = K.labor, sp = have && c.seats <= 2.5;
      if (scene({ kind: "event", tag: "아이·차", title: L.title, text: L.text, choices: [{ t: L.go, eff: have ? (sp ? { family: 8, mental: 2 } : { mental: 3, family: 5 }) : { cash: -Math.round(5 * P), cashAs: "택시비", mental: -2, family: 3 }, text: have ? (sp ? L.sports : L.car) : L.none }] })) (s.car.kl = s.car.kl || []).push(k.born); }
    if (am === 1 && s.car.ks !== k.born && have && K.seat) { s.car.ks = k.born; const S2 = K.seat;
      if (c.seats <= 2.5) scene({ kind: "event", tag: "아이·차", onChoose: "car_ch", car: { k: "seat" }, title: S2.title, text: `${S2.text} ${fill(S2.no)}`, choices: [{ t: S2.keep, eff: { family: -4 }, text: S2.keepT }, { t: S2.swap, swap: 1, eff: {}, text: S2.swapT }] });
      else if (c.seats <= 4 || c.id === "j_off") notes.push(`${S2.text} ${S2.tight}`); else { s.fam.happy = cl((s.fam.happy || 0) + 3); notes.push(`${S2.text} ${S2.ok} 가족 +3`); } }
  }
  // 등원 라이드: 1.5~7세 아이, 해마다 3월에 한 번
  if (s.cal === 3 && kidsIn(s, 1.5, 7).length && s.car.ry !== s.year && K.ride && !lock) { s.car.ry = s.year;
    if (have) { s.fam.happy = cl((s.fam.happy || 0) + 3); const sp = s.fam.spouse && s.rel?.[s.fam.spouse]; if (sp) sp.aff = cl((sp.aff || 0) + 4); notes.push(`${K.ride.car} 가족 +3${sp ? " · 배우자 호감 +4" : ""}`); }
    else if (w > 0) { s.hp = Math.max(0, (s.hp || 0) - 3); notes.push(`${K.ride.none} 스태미너 −3`); } }
  // 첫 가족 여행: 3~10세 아이, 한 번(여름)
  if ([7, 8].includes(s.cal) && !s.car.trip && kidsIn(s, 3, 10).length && K.trip && hu(s, "trip") < 0.5) { const T = K.trip, camp = have && (c.id === "v_camp" || towOn(s));
    if (scene({ kind: "event", tag: "아이·차", title: T.title, text: T.text, choices: [{ t: T.go, eff: camp ? { family: 8, mental: 4 } : have ? { family: 6, mental: 2 } : { cash: -Math.round(20 * P), cashAs: "가족 여행", family: 4 }, text: camp ? T.camp : have ? T.car : T.none }] })) s.car.trip = s.t; }
  // 운전 가르치기: 아이가 19세가 된 해, 차가 있을 때 한 번
  if (have && !s.car.teach && kids.some((k) => (s.t ?? 0) - k.born >= 228) && K.teach) { const T = K.teach, firstCar = s.car.first?.id === id && s.car.first?.t === s.car.t;
    if (scene({ kind: "event", tag: "아이·차", title: T.title, text: T.text, choices: [{ t: T.go, eff: { family: 6, mental: 3 }, text: firstCar ? `${T.car} ${T.first}` : T.car }] })) s.car.teach = s.t; }
  // 5) 차가 없어서 생긴 일(일어난 뒤 한 줄)
  if (w > 0) {
    { const v = Math.round(NOCAR.fare * Math.min(1, w) * P); if (v > 0) pay("교통비(차 없음)", v); } // 택시·카셰어링·장 보기 배달비(달 지출 줄에만 남는다)
    if (hu(s, "taxi") < NOCAR.taxiP * Math.min(1, w)) { const v = Math.round(NOCAR.taxi * P); pay("택시비", v); notes.push((pick(s, J.nocar?.late, "late") || "택시비 {v}만 원.").replace("{v}", v.toLocaleString())); }
    if (kidsIn(s, 0, 13).length && hu(s, "kidn") < NOCAR.kidP) notes.push(pick(s, J.nocar?.kid, "kid"));
  }
}
// 장면 선택(core.js SCENE_FN.car_ch): 사고 보험 → 다음 해 보험료 ×1.1 · 바꾼다 → 상점을 연다(s.car.shop). 새 차를 사면 지금 차는 보상 판매(90%), 안 사면 그대로 탄다
export function choose(s, i, sc) {
  ens(s); const k = sc?.car?.k, ch = sc?.choices?.[i] || {}, out = { lines: [], cash: 0 };
  if (k === "crash" && i === 0) s.car.sur = INS.sur; // 보험 처리 → 다음 해 고지 ×1.1, 그 뒤 풀림
  if (ch.swap && curId(s)) s.car.shop = 1; // 12-15 QA: 여기서 90%로 팔면 그냥 팔기(85%)보다 싸게 빠지는 구멍
  return out;
}

// ───── 봇(sim/balance_bot.mjs) ─────
// 처음엔 중고 경차·준중형, 아이가 생기면 미니밴·SUV, 돈이 많아지면 투잡에 맞는 슈퍼카. 10년 이벤트는 돈이 되면 바꾼다
const SUPER_OF = { insta: "m_super", webnovel: "m_super", vibe: "m_super", club: "d_gwagon", pr: "l_super", ucafe: "l_super", chicken: "l_super", carwash: "l_super", buying: "l_super", cs: "b_gt", tutoring: "b_gt", tarot: "b_gt", airbnb: "r_luxury", petsit: "d_gwagon" };
export function botWant(s, nw, spend) {
  const kids = kidsIn(s, 0, 13).length, cur = curId(s), act = s.sj?.active || [];
  if (nw > 300000 * pi(s)) { const sp = SUPER_OF[act[0]] || "p_sports"; if (!(kids && CBY[sp].seats <= 2.5)) return [sp, 3]; }
  if (kids) return [nw > 60000 * pi(s) ? "s_suv" : "k_van", 3];
  if (act.some((j) => ["carwash", "buying", "ucafe", "chicken", "pr"].includes(j)) && !cur) return ["h_truck", 4];
  return [nw > 20000 * pi(s) ? "h_sedan" : "k_mini", nw > 20000 * pi(s) ? 3 : 6];
}
export function botBuy(s, nw, spend, buyFn, avail = s.cash) {
  if (!ON || (s.t ?? 0) < 12) return null; ens(s);
  const cur = curId(s), [id, age] = botWant(s, nw, spend); if (cur === id && !s.car.shop) return null;
  if (cur && !s.car.shop) { const kids = kidsIn(s, 0, 13).length, c = CBY[cur]; const better = (kids && !c.kidAp && c.id !== "s_suv" && CBY[id].seats >= 5) || (CBY[id].g === "슈퍼카" && c.g !== "슈퍼카"); if (!better) return null; }
  const need = priceOf(s, id, age) - (cur ? tradeOf(s, id) : 0); if ((avail || 0) < need + spend * 6) return null;
  return buyFn(id, age);
}
export function botPick(s, sc) { const k = sc?.car?.k; if (k === "crash") return (sc.car.v || 0) > 100 * pi(s) ? 0 : 1; if (k === "old" || k === "seat") { const sw = sc.choices.findIndex((c) => c.swap); return (s.cash || 0) + (s.invest || 0) > 3000 * pi(s) + 6 * 300 ? sw : 1 - sw; } return 0; }
