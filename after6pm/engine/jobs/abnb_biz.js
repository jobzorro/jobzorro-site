// 12-17 에어씨앤씨 사업형 장치(스위치 AB_BIZ_ON, 대표 "지속적인 투자, 적절할 때 엑시트, 변화주기가 필요한 투잡").
// 낡음(숙소마다 0~100) · 손보기(리모델링: 낡음 0, 공사 달 예약 절반, 끝나면 '새 단장') · 바꾸기(테마: 몇 달 예약 +, 같은 걸 되풀이하면 덜 듣는다)
// · 옆 숙소(문 연 뒤 주변에 새로 생긴 숙소, 예약을 조금씩 깎는다) · 넘기기(운영권 양도: 보증금 + 권리금).
// 파티룸(pr.js 식상함·가구 교체·컨셉 변경·지점 양도)과 무인카페(ucafe.js UC_CH.sale 권리금·이 자리는 단물이 빠졌다)와 같은 느낌으로 맞췄다.
// 저장 칸: 숙소 u.wear · u.wSeen · u.fixN · u.fixT · u.fixHalf · u.freshT · u.thm · u.thmS · u.thmT · u.thmX · u.thmH · u.rivN · u.carryN / 보드 A.bz = { sold, keySum, offT, last, carry }
// 스위치가 꺼져 있으면 모든 배율이 1 이고 저장 칸도 안 만든다.
import * as D from "../defs.js";
import { addMoney, log, won } from "../core.js";
import * as SYN from "../syn.js";

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const on = () => !!D.AB_BIZ_ON;
// 손잡이(봇 시험: 환경변수 ABBZ='{"wear":{"base":0.8}}')
export const AB_BIZ = {
  wear: { base: 0.5, stay: 0.09, long: 0.05 }, /* 12-17 대표 "파티룸 수준 35~40%": 0.75 · 0.13 → 0.5 · 0.09, 손보기 값 ↓, 권리금 24 → 30달치. 2회차 봇 100판 −20 · 211 · 266 · 282 · 263 · 156만, 파이어 31 → 37%, 파산 1% */ // 달마다 낡음 += base + stay × 이번 달 단기 손님 팀 수 + long × 한 달 살기 팀 수(100까지)
  hit: { occ: 0.15, adr: 0.1, star: 0.2, pow: 1.7 }, // 낡음 100에서 예약 −15% · 받는 값 −10%(매출 약 −24%) · 별점 목표 −0.2. 중간은 (낡음/100)^pow 만큼(50까지는 거의 티가 안 난다)
  fix: { k: 0.35, lo: 200, hi: 600, half: 0.5, fresh: 6, freshOcc: 0.07 }, // 손보기 값 = 세팅비 × 집 등급 × k (300~900만) × 물가. 공사하는 달 예약 절반, 끝난 뒤 6달 '새 단장' 예약 +7%
  thm: { k: 0.18, lo: 100, hi: 300, mo: 6, occ: 0.13, same: 0.5, soonMo: 12, soon: 0.6, min: 0.03 }, // 바꾸기 값 = 세팅비 × 등급 × k (100~300만) × 물가. 6달 예약 +13%. 전에 써 본 테마는 한 번마다 ×0.5, 12달 안에 또 바꾸면 ×0.6
  riv: { p0: 0.006, up: 0.005, max: 3, occ: 0.03, from: 24 }, // 옆 숙소: 문 연 지 2년부터 달마다 p0 + up × 문 연 햇수 확률로 하나 늘고(3곳까지) 하나마다 예약 −3%
  mk: { from: 72, yr: 0.01, max: 0.06 }, // 동네 공유숙박이 늘어난다: 에어씨앤씨를 시작한 지 6년부터 해마다 모든 숙소 예약 −1%(−6%까지). 넘기거나 손봐도 이 몫은 남는다. 봇 80판: −2.5%/−15% 면 파이어 41.5 → 25%로 너무 셌다
  carry: { mo: 12, rev: 0.3, max: 40 }, // 넘긴 뒤 12달 안에 새 숙소를 열면 호스트 후기 30%(40개까지)를 들고 간다(첫 후기 5개 고생을 건너뛸 수 있다)
  sale: { mo: 30, wearMo: 8, perRiv: 3, min: 6, young: 0.5, ill: 0.6, offer: [1.1, 1.3], offerP: 0.03, offerGap: 10, offerM: 18 }, // 권리금 = 최근 6달 평균 이익 × (24달 − 낡음 100이면 8달 − 옆 숙소 1곳마다 3달, 최소 6달). 1년 안 된 숙소 ×0.5, 미등록 ×0.6
};
if (typeof process !== "undefined" && process.env?.ABBZ) { const o = JSON.parse(process.env.ABBZ); for (const [k, v] of Object.entries(o)) Object.assign(AB_BIZ[k], v); }
export const AB_THEMES = {
  minimal: { n: "하얀 미니멀", d: "흰 침구·원목 소품. 사진이 밝게 나와요" },
  retro: { n: "레트로 다방", d: "체크 커튼·턴테이블. 젊은 손님이 좋아해요" },
  korea: { n: "한국 감성", d: "자개 소품·한지 조명. 외국인 손님이 좋아해요" },
  family: { n: "가족 여행", d: "아기 침대·장난감 바구니. 가족 손님이 늘어요" },
  work: { n: "일하기 좋은 방", d: "큰 책상·모니터. 오래 머무는 손님이 좋아해요" },
};

const pi = (s) => SYN.pi(s);
const T_ = (u) => D.AB_TYPES[u.ty] || D.AB_TYPES.oneroom;
const G_ = (u) => D.AB_GRADE[D.AB_SEAS2_ON ? u.gr ?? 1 : 1] || { setup: 1 };
const base = (u) => (T_(u).setup || 600) * (G_(u).setup || 1);
export const wearOf = (u) => clamp(u.wear || 0, 0, 100);
const wx = (u) => Math.pow(wearOf(u) / 100, AB_BIZ.hit.pow);
export const fixCost = (s, u) => Math.round(clamp(base(u) * AB_BIZ.fix.k, AB_BIZ.fix.lo, AB_BIZ.fix.hi) * pi(s) / 10) * 10;
export const thmCost = (s, u) => Math.round(clamp(base(u) * AB_BIZ.thm.k, AB_BIZ.thm.lo, AB_BIZ.thm.hi) * pi(s) / 10) * 10;
export const thmLive = (s, u) => (u.thmT ?? -1) > s.t; // 바꾼 효과가 남아 있나(thmT = 끝나는 달)
export const freshLive = (s, u) => (u.freshT ?? -1) > s.t;
// 이 테마로 바꾸면 얼마나 더 차나(0~0.13)
export function thmGain(s, u, k) { const K = AB_BIZ.thm, used = (u.thmH || []).filter((x) => x === k).length, soon = u.thmS != null && s.t - u.thmS < K.soonMo; return Math.max(K.min, K.occ * Math.pow(K.same, used) * (soon ? K.soon : 1)); }

// 동네 공유숙박이 늘어난 몫(0~0.06). 에어씨앤씨를 처음 연 달(s.ab.t0)부터 센다
export function mkHit(s) { const K = AB_BIZ.mk, t0 = s.ab?.t0; if (!on() || t0 == null) return 0; const y = Math.floor((s.t - t0 - K.from) / 12) + 1; return y > 0 ? Math.min(K.max, y * K.yr) : 0; }
// ── 달 정산에서 부르는 배율(스위치가 꺼져 있으면 1) ──
export function occF(s, u) {
  if (!on()) return 1;
  const H = AB_BIZ.hit; let f = (1 - H.occ * wx(u)) * (1 - AB_BIZ.riv.occ * (u.rivN || 0)) * (1 - mkHit(s));
  if (u.fixHalf) f *= AB_BIZ.fix.half; // 손보는 달
  if (freshLive(s, u)) f *= 1 + AB_BIZ.fix.freshOcc;
  if (thmLive(s, u)) f *= 1 + (u.thmX || 0);
  return f;
}
export const revF = (u) => (on() ? 1 - AB_BIZ.hit.adr * wx(u) : 1); // 낡은 숙소는 깎아 줘야 팔린다(받는 값)
export const starHit = (u) => (on() ? AB_BIZ.hit.star * wx(u) : 0);
// 손님이 묵고 난 뒤: 낡음이 쌓이고, 옆 숙소가 생길 수 있다. 알림은 50·80을 처음 넘을 때 한 번씩
export function after(s, r, u, shortStays, longStays, notes) {
  if (!on()) return;
  const W = AB_BIZ.wear, was = wearOf(u);
  if (u.fixHalf) { u.fixHalf = false; notes.push(`${u.name}: 손보기 공사가 끝났다. 새 단장 사진을 올렸다`); }
  u.wear = Math.round(clamp(was + W.base + W.stay * shortStays + W.long * longStays, 0, 100) * 10) / 10;
  const now = wearOf(u), seen = u.wSeen || 0;
  if (now >= 80 && seen < 80) { u.wSeen = 80; notes.push(`${u.name}: 매트리스가 꺼지고 수건이 누레졌다. 후기에 '사진이랑 다르다'가 섞인다(낡음 ${Math.round(now)})`); }
  else if (now >= 50 && seen < 50) { u.wSeen = 50; notes.push(`${u.name}: 벽지 모서리가 들뜨고 샤워기 물줄기가 약해졌다(낡음 ${Math.round(now)})`); }
  const R = AB_BIZ.riv, y = Math.floor((u.months || 0) / 12);
  if ((u.rivN || 0) < R.max && (u.months || 0) >= R.from && r.chance(R.p0 + R.up * y)) { u.rivN = (u.rivN || 0) + 1; notes.push(`${u.name}: 같은 골목에 숙소가 하나 더 생겼다(문 연 뒤 +${u.rivN}곳 · 예약 −${Math.round(R.occ * u.rivN * 100)}%)`); }
}

// ── 손보기 · 바꾸기 ──
export function canFix(s, u) { if (!on()) return "꺼져 있어요"; if (!u) return "숙소가 없어요"; if (u.regT != null) return "등록이 끝난 뒤에 손볼 수 있어요"; if (u.fixHalf) return "이번 달에 이미 공사 중이에요"; if (wearOf(u) < 15) return "아직 손볼 데가 거의 없어요"; return null; }
export function fix(s, id) {
  const u = s.ab.units.find((x) => x.id === id), why = canFix(s, u); if (why) return { ok: false, msg: why };
  const c = fixCost(s, u); if (s.cash < c) return { ok: false, msg: `손보기 값 ${won(c)}이 모자라요` };
  const w0 = Math.round(wearOf(u)); s.cash -= c; addMoney(s, "exp", "에어씨앤씨 손보기", c); u.cum = (u.cum || 0) - c;
  u.wear = 0; u.wSeen = 0; u.fixN = (u.fixN || 0) + 1; u.fixT = s.t; u.fixHalf = true; u.freshT = s.t + 1 + AB_BIZ.fix.fresh;
  log(s, `${u.name} 손보기(${won(c)}): 도배·욕실 실리콘·매트리스·침구 새로`, "work");
  return { ok: true, msg: `${u.name} 손보기 ${won(c)}: 낡음 ${w0} → 0. 이번 달은 공사로 예약이 절반, 끝나면 ${AB_BIZ.fix.fresh}달 동안 '새 단장'으로 예약 +${Math.round(AB_BIZ.fix.freshOcc * 100)}%` };
}
export function canTheme(s, u, k) { if (!on()) return "꺼져 있어요"; if (!u) return "숙소가 없어요"; if (k && !AB_THEMES[k]) return "없는 테마예요"; if (u.regT != null) return "등록이 끝난 뒤에 바꿀 수 있어요"; if (k && u.thm === k) return "지금 쓰는 테마예요"; if (thmLive(s, u) && u.thmS === s.t) return "이번 달에 이미 바꿨어요"; return null; }
export function theme(s, id, k) {
  const u = s.ab.units.find((x) => x.id === id), why = canTheme(s, u, k); if (why) return { ok: false, msg: why };
  const c = thmCost(s, u); if (s.cash < c) return { ok: false, msg: `바꾸기 값 ${won(c)}이 모자라요` };
  const g = thmGain(s, u, k), used = (u.thmH || []).includes(k);
  s.cash -= c; addMoney(s, "exp", "에어씨앤씨 바꾸기", c); u.cum = (u.cum || 0) - c;
  u.thm = k; u.thmS = s.t; u.thmT = s.t + 1 + AB_BIZ.thm.mo; u.thmX = g; (u.thmH = u.thmH || []).push(k); if (u.thmH.length > 8) u.thmH = u.thmH.slice(-8);
  log(s, `${u.name} 테마 바꾸기: ${AB_THEMES[k].n}(${won(c)})`, "work");
  return { ok: true, msg: `${u.name}: '${AB_THEMES[k].n}'으로 바꿨다(${won(c)}). ${AB_BIZ.thm.mo}달 동안 예약 +${Math.round(g * 100)}%${used ? " · 전에 해 본 테마라 효과가 덜해요" : ""}` };
}

// ── 넘기기(운영권 양도) ──
const avg6 = (u) => { const h = (u.hist || []).slice(-6); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
export function quote(s, u) {
  const K = AB_BIZ.sale, a = avg6(u), dep = u.dep || 0;
  if (u.regT != null || u.banned > 0 || (u.months || 0) < 3 || a <= 0) return { dep, key: 0, mo: 0, avg: Math.round(a), total: dep, why: u.regT != null ? "등록 전" : u.banned > 0 ? "영업정지 중" : (u.months || 0) < 3 ? "문 연 지 석 달이 안 됨" : "최근 6달 적자" };
  const mo = Math.max(K.min, K.mo - K.wearMo * wearOf(u) / 100 - K.perRiv * (u.rivN || 0)) * ((u.months || 0) >= 12 ? 1 : K.young);
  const key = Math.round(a * mo * (u.reg === "illegal" ? K.ill : 1) / 10) * 10;
  return { dep, key, mo: Math.round(mo * 10) / 10, avg: Math.round(a), total: dep + key, ill: u.reg === "illegal" };
}
// 넘긴다(보증금 + 권리금). extra: 장면에서 더 받은 값(권리금에 더함). 넘긴 뒤 '그동안 번 돈·남긴 것' 한 줄을 돌려준다
export function sell(s, id, price) {
  const A = s.ab, u = A.units.find((x) => x.id === id); if (!u) return { ok: false, msg: "숙소가 없어요" };
  const q = quote(s, u), key = price != null ? Math.max(0, price - q.dep) : q.key;
  s.cash += q.dep; addMoney(s, "inc", "보증금 회수", q.dep);
  if (key > 0) { s.cash += key; addMoney(s, "inc", "에어씨앤씨 숙소 양도", key); }
  A.units = A.units.filter((x) => x !== u);
  const B = (A.bz = A.bz || { sold: 0, keySum: 0 }), y = Math.floor((u.months || 0) / 12), m = (u.months || 0) % 12, cum = Math.round(u.cum || 0);
  if (key > 0) { B.sold = (B.sold || 0) + 1; B.keySum = (B.keySum || 0) + key; const cr = Math.min(AB_BIZ.carry.max, Math.round((u.reviews || 0) * AB_BIZ.carry.rev)); if (cr > 0) B.carry = { t: s.t, rev: cr, rating: u.rating, name: u.name }; }
  const sum = `${u.name} ${y ? `${y}년 ` : ""}${m}달 · 손님 ${(u.stays || 0).toLocaleString()}팀 · 후기 ${u.reviews || 0}개 · 그동안 남긴 돈 ${won(cum)}${key > 0 ? ` + 권리금 ${won(key)}` : ""}`;
  B.last = { t: s.t, name: u.name, y, m, cum, key, inv: u.invested || 0, stays: u.stays || 0 };
  log(s, `${u.name} 넘김. 보증금 ${won(q.dep)}${key > 0 ? ` + 권리금 ${won(key)}` : ""} · ${y}년 ${m}달 운영 · 그동안 남긴 돈 ${won(cum)}`, "work");
  return { ok: true, key, dep: q.dep, sum, msg: key > 0 ? `${u.name} 넘김: 보증금 ${won(q.dep)} + 권리금 ${won(key)}` : `${u.name} 정리: 보증금 ${won(q.dep)} 회수`, lines: [key > 0 ? `보증금 ${won(q.dep)} + 권리금 ${won(key)}` : `보증금 ${won(q.dep)} 회수`, sum] };
}
// 새 숙소를 열 때(abnb.js contract): 넘긴 지 12달 안이면 호스트 후기 일부를 들고 간다
export function onOpen(s, u) {
  const B = s.ab.bz; if (!on() || !B?.carry) return null;
  const C = B.carry; delete B.carry; if (s.t - C.t > AB_BIZ.carry.mo) return null;
  u.reviews = (u.reviews || 0) + C.rev; u.carryN = C.rev; u.rating = clamp(Math.max(u.rating || 4.5, (C.rating || 4.6) - 0.1), 4.5, 4.85);
  log(s, `${u.name}: ${C.name}에서 받은 호스트 후기 ${C.rev}개를 소개 글에 걸었다`, "work");
  return `${C.name}에서 받은 호스트 후기 ${C.rev}개를 들고 왔어요`;
}
export const value = (s) => s.ab.units.reduce((a, u) => a + quote(s, u).total, 0);

// ── 숙소 넘겨받고 싶다는 연락(달 끝, 다른 장면이 없을 때) ──
export function month(s, r, notes, scenes, n0) {
  if (!on()) return;
  if (s.cal === 1 && s.ab.units.length) { const h = mkHit(s), y = Math.floor((s.t - s.ab.t0 - AB_BIZ.mk.from) / 12) + 1; if (h > 0 && y * AB_BIZ.mk.yr <= AB_BIZ.mk.max + 1e-9) notes.push(`동네에 공유숙박이 또 늘었다. 같은 손님을 더 여럿이 나눠 받는다(모든 숙소 예약 −${Math.round(h * 100)}%)`); }
  if (scenes.length > n0) return;
  const A = s.ab, K = AB_BIZ.sale, B = (A.bz = A.bz || { sold: 0, keySum: 0 });
  if (s.t - (B.offT ?? -99) < K.offerGap) return;
  const L = A.units.filter((u) => (u.months || 0) >= K.offerM && u.rating >= 4.5 && quote(s, u).key > 0);
  if (!L.length || !r.chance(K.offerP)) return;
  const u = r.pick(L), q = quote(s, u), price = Math.round((q.dep + q.key * r.range(K.offer[0], K.offer[1])) / 10) * 10; B.offT = s.t;
  scenes.push(offerScene(s, u, q, price));
}
function offerScene(s, u, q, price) {
  const y = Math.floor((u.months || 0) / 12) + 1;
  return { kind: "event", tag: "에어씨앤씨", title: "숙소 넘겨받고 싶다는 연락", onChoose: "ab_bzoffer", bz: { id: u.id, price },
    text: `${u.name}, ${y}년 차. 호스트 단톡방에서 개인 메시지가 왔다. "후기 ${u.reviews || 0}개짜리 숙소 그대로 넘겨받고 싶어요. 가구랑 계정 포함해서요." 보증금 포함 ${won(price)}. 그냥 넘기면 받는 값은 ${won(q.total)}이고, 처음 넣은 돈은 ${won(u.invested || 0)}였다.`,
    choices: [
      { t: `넘긴다 (${won(price)})`, eff: {}, text: "도어락 비밀번호를 바꿔 주고 열쇠 꾸러미를 건넸다. 통장 숫자를 두 번 확인했다." },
      { t: "안 넘긴다", eff: {}, text: "\"아직은 제가 더 해 볼게요.\" 답장을 보내고 다음 주 예약 달력을 열었다." },
      { t: "조금 더 불러 본다 (말빨)", check: { stat: "talk", dc: 50 }, ok: { text: "\"…좋아요, 그 값에 할게요.\" 상대가 먼저 계약서 양식을 보냈다.", eff: {} }, ng: { text: "\"그럼 다른 데 알아볼게요.\" 그 뒤로 답이 없다.", eff: {} } },
    ] };
}
export const CHOOSE = {
  ab_bzoffer(s, r, i, ok, sc) {
    const o = sc?.bz, u = o && s.ab.units.find((x) => x.id === o.id); if (!u) return [];
    if (i === 1 || (i === 2 && !ok)) return [];
    const price = i === 2 ? Math.round(o.price * 1.15 / 10) * 10 : o.price, out = sell(s, u.id, price);
    return [`${u.name} 넘김 +${won(price)}`, out.sum];
  },
};
// 시험용
export function demoOffer(s) { const u = s.ab.units[0]; if (!u) return null; const q = quote(s, u); return offerScene(s, u, q, Math.round((q.dep + Math.max(q.key, 300) * 1.2) / 10) * 10); }

// ── 화면용(숙소 카드): 낡음 막대·옆 숙소·지금 넘기면 얼마 ──
export function card(s, u) {
  const q = quote(s, u), w = Math.round(wearOf(u)), hitPct = Math.round((1 - (1 - AB_BIZ.hit.occ * wx(u)) * (1 - AB_BIZ.hit.adr * wx(u))) * 100);
  return { mk: Math.round(mkHit(s) * 100), wear: w, hit: hitPct, riv: u.rivN || 0, rivPct: Math.round(AB_BIZ.riv.occ * (u.rivN || 0) * 100), q, fix: fixCost(s, u), fixWhy: canFix(s, u), thm: thmCost(s, u), thmWhy: canTheme(s, u), cur: u.thm ? AB_THEMES[u.thm]?.n : null,
    thmLeft: thmLive(s, u) ? u.thmT - s.t : 0, thmX: Math.round((u.thmX || 0) * 100), freshLeft: freshLive(s, u) ? u.freshT - s.t : 0, fixing: !!u.fixHalf,
    themes: Object.entries(AB_THEMES).map(([k, t]) => ({ k, n: t.n, d: t.d, gain: Math.round(thmGain(s, u, k) * 100), used: (u.thmH || []).includes(k), cur: u.thm === k })) };
}
