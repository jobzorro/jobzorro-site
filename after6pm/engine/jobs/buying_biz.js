// 12-17 구매대행 사업형 장치(스위치 BY_BIZ_ON, 대표 "구매대행은 사업형으로 옮겨줘" · "지속적인 투자, 적절할 때 엑시트, 변화주기가 필요한 투잡").
// 에어씨앤씨(abnb_biz.js)와 같은 꼴: 낡음 막대 · 손보기 · 바꾸기 · 지금 넘기면 얼마 · 넘기기 · 넘겨받고 싶다는 연락 · 넘긴 뒤 조금 들고 가기.
// - 운영 이익 배율(k): 주문 대행형 수수료 · 직접 매입형 재고 마진을 키워 4~10년 차 적자 골짜기를 메우고, 수입 유통사 거래처 상한(cap)을 낮춰 후반 몰빵을 누른다
// - 가게 낡음(B.bz.wear 0~100): 상세 페이지 사진·포장·물류 계약·거래처 진열대가 해마다 낡는다. 문의(주문·재고 판매)와 거래처 납품을 깎는다
// - 손보기: 낡음 0, 이번 달 정비로 문의·납품 ×half, 그 뒤 fresh 달 '새 단장' +up · 바꾸기(주력 채널 다섯): chn.mo 달 +up, 같은 걸 되풀이하면 덜 듣는다
// - 판이 붐빈다(mk): 구매대행을 시작한 지 from 달부터 해마다 yr 씩(max 까지) 문의·납품이 준다. 넘기거나 손봐도 이 몫은 남는다. 해가 바뀔 때 한 줄
// - 넘기기: 권리금 = 최근 6달 평균 이익 × 방식별 달 수(낡음·판 붐빔만큼 덜, 최소 min) + 통장·묶인 돈·보증금·물량·재고 값. 넘기면 소개형으로 돌아가되 등록 세 가지·규격 설명은 남고,
//   다음 직접 매입형·관문 문턱이 carry 만큼 낮아지고, 수입 유통사가 되면 옛 거래처 일부가 다시 찾아온다
// 저장 칸: B.bz = { wear, wSeen, fixN, fixT, fixW0, fixHalf, freshT, ch, chS, chT, chX, chH, r0, mkY, sold, keySum, offT, last, cy }. 스위치가 꺼져 있으면 모든 배율이 1 이고 이 칸을 만들지 않는다
// 손잡이(봇 시험: 환경변수 BYBZ='{"k":{"2":{"ord":2}}}')
import * as D from "../defs.js";
import { addMoney, log, won } from "../core.js";
import * as SYN from "../syn.js";

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const on = () => !!D.BY_BIZ_ON;
export const BY_BIZ = {
  trial: 15, // 12-17 첫 12달 샘플·광고 시험 비용(달마다 × 물가). 1년 차 +17 → 똔똔
  k: { 2: { ord: 2.6 }, 3: { ord: 2.4, stk: 2.6 }, 4: { ord: 2.4, stk: 2.6, dl: 1.3 } }, // 방식별 운영 이익 배율(주문 수수료 · 재고 마진 · 거래처 납품). 없는 칸은 1. 봇 80판: 배율 없이 거래처 상한만 낮추면 4~10년 차 적자 · 파이어 1%
  need: 1100, cap: [8, 14], // 직접 매입형 문턱(누적 주문) · 수입 유통사 거래처 상한(회사 다니는 동안 / 그만둔 뒤)
  wear: { base: 0.9, per: 0.006 }, // 달마다 낡음 += base + per × (이번 달 주문 + 재고 판매 + 거래처 × 5)(100까지)
  floor: 0.62, // 바닥: 손 놓고 버텨도 낡음 × 판 붐빔으로 62% 밑까지는 안 깎인다(봇: 손 놓은 판 16년~ −9만 → 적자로 안 가게. 거래처를 판 붐빔에서 반쯤 빼 주면 파이어 64%로 튀었다)
  hit: { dem: 0.18, dl: 0.15, pow: 1.6 }, // 낡음 100에서 문의 −18% · 거래처 납품 −15%(봇: 손 놓은 판 16년~ −20%였다 → 바닥을 남긴다). 중간은 (낡음/100)^pow 만큼
  fix: { cost: [0, 0, 120, 300, 700], half: 0.8, fresh: 6, up: 0.07 }, // 손보기 값(방식별 × 물가) · 정비하는 달 ×0.8 · 끝난 뒤 6달 +7%
  chn: { cost: [0, 0, 60, 150, 300], mo: 6, up: 0.13, same: 0.5, soonMo: 12, soon: 0.6, min: 0.03 }, // 바꾸기 값 · 6달 +13% · 해 본 채널은 한 번마다 ×0.5 · 12달 안에 또 바꾸면 ×0.6
  mk: { from: 108, yr: 0.055, max: 0.33 }, // 판이 붐빈다: 시작한 지 9년부터 해마다 −5.5%(−33%까지). 봇 160판: −45%까지면 16년~ 23만 · 파이어 14%, −28%(6년부터)면 후반이 안 꺾인다
  sale: { mo: [0, 0, 18, 30, 40], wearMo: 8, mkMo: 20, min: 6, run: 12, young: 24, youngX: 0.6, stock: 0.8, flt: 0.85, offerP: 0.025, offerGap: 10, offerRun: 24, offerStar: 4.3, offer: [1.1, 1.3] }, // 권리금 달 수(방식별 18·30·40, 봇 160판: 유통사 36달이면 파이어 31% · 43달 42% · 48달 46%) − 낡음 100이면 8달 − 판 붐빔 10%마다 2달(최소 6달). 이번 회사를 연 지 12달부터 · 2년 안 된 회사 ×0.6 · 재고는 들인 값의 80% · 거래처 물량 85%
  carry: { need: 0.5, gate: 0.5, dl: 0.25, dlMax: 4 }, // 넘긴 뒤 다음 직접 매입형 문턱·관문 조건 ×0.5 · 수입 유통사가 되면 옛 거래처의 25%(4곳까지)가 다시 찾아온다
};
if (typeof process !== "undefined" && process.env?.BYBZ) { const o = JSON.parse(process.env.BYBZ); for (const [k, v] of Object.entries(o)) { if (k === "k") { for (const [m, x] of Object.entries(v)) BY_BIZ.k[m] = { ...(BY_BIZ.k[m] || {}), ...x }; } else if (typeof v === "object" && !Array.isArray(v)) Object.assign(BY_BIZ[k], v); else BY_BIZ[k] = v; } }
export const BY_CHANS = {
  mall: { n: "큰 장터 기획전", d: "대형 장터 기획전 자리를 산다. 첫 화면에 걸리면 문의가 몰린다" },
  own: { n: "내 상점 새로 열기", d: "장터 수수료 없는 내 상점. 단골이 북마크해 둔다" },
  live: { n: "밤 10시 라이브", d: "물건을 직접 열어 보여 준다. 반품이 줄고 묻는 사람이 는다" },
  group: { n: "동호회 공동구매", d: "분야 카페에 한 번에 받는 주문. 손이 덜 간다" },
  abroad: { n: "해외 손님 받기", d: "국내에만 있는 물건을 바깥 손님에게. 환율이 오르면 반갑다" },
};

const pi = (s) => SYN.pi(s);
const bz = (s) => { const B = s.buying; if (!B.bz) B.bz = { wear: 0, r0: s.t, sold: 0, keySum: 0 }; return B.bz; };
const runAge = (s) => { const B = s.buying, z = B?.bz; return Math.max(0, (s.t || 0) - (z?.r0 ?? t0Of(s) ?? s.t)); }; // 이번 회사를 연 지 몇 달(넘긴 뒤에는 그 달부터)
export const wearOf = (s) => clamp(s.buying?.bz?.wear || 0, 0, 100);
const wx = (s) => Math.pow(wearOf(s) / 100, BY_BIZ.hit.pow);
const md = (s) => clamp(s.buying?.mode || 1, 1, 4);
export const fixCost = (s) => Math.round((BY_BIZ.fix.cost[md(s)] || 0) * pi(s) / 10) * 10;
export const chnCost = (s) => Math.round((BY_BIZ.chn.cost[md(s)] || 0) * pi(s) / 10) * 10;
export const chnLive = (s) => (s.buying?.bz?.chT ?? -1) > s.t;
export const freshLive = (s) => (s.buying?.bz?.freshT ?? -1) > s.t;
export function chnGain(s, k) { const K = BY_BIZ.chn, z = s.buying?.bz || {}, used = (z.chH || []).filter((x) => x === k).length, soon = z.chS != null && s.t - z.chS < K.soonMo; return Math.max(K.min, K.up * Math.pow(K.same, used) * (soon ? K.soon : 1)); }
// 판이 붐빈 몫(0~max). 구매대행을 처음 시작한 달(부대비용 기록 s.mk.t0.buying, 없으면 초반 고생 기록 s.sj.rp.buying.t0)부터 센다
const t0Of = (s) => s.mk?.t0?.buying ?? s.sj?.rp?.buying?.t0;
export function mkHit(s) { const K = BY_BIZ.mk, t0 = t0Of(s); if (!on() || typeof t0 !== "number") return 0; const y = Math.floor((s.t - t0 - K.from) / 12) + 1; return y > 0 ? Math.min(K.max, y * K.yr) : 0; }

// ── 정산에서 부르는 배율(스위치가 꺼져 있으면 1) ──
export function kOrd(s) { if (!on()) return 1; return BY_BIZ.k[md(s)]?.ord ?? 1; }
export function kStk(s) { if (!on()) return 1; return BY_BIZ.k[md(s)]?.stk ?? 1; }
export function kDl(s) { if (!on()) return 1; return BY_BIZ.k[md(s)]?.dl ?? 1; }
const boost = (s) => { const z = s.buying?.bz; if (!z) return 1; let f = 1; if (z.fixHalf) f *= BY_BIZ.fix.half; if (freshLive(s)) f *= 1 + BY_BIZ.fix.up; if (chnLive(s)) f *= 1 + (z.chX || 0); return f; };
export function demF(s) { if (!on() || !s.buying || (s.buying.mode || 1) < 2) return 1; return Math.max(BY_BIZ.floor, (1 - BY_BIZ.hit.dem * wx(s)) * (1 - mkHit(s))) * boost(s); } // 문의 배율(주문 대행 · 재고 판매). 낡음 × 판 붐빔은 floor 밑으로 안 내려간다
export function dlF(s) { if (!on() || !s.buying) return 1; return Math.max(BY_BIZ.floor, (1 - BY_BIZ.hit.dl * wx(s)) * (1 - mkHit(s))) * boost(s); } // 거래처 납품 배율
export const dealerCap = (s, emp) => BY_BIZ.cap[emp ? 0 : 1];
// 직접 매입형 문턱: 넘긴 적이 있으면 그 뒤 주문만 세고 문턱이 carry 만큼 낮다
export function m3Prog(B) { const cy = B.bz?.cy, need = Math.round(BY_BIZ.need * (cy ? BY_BIZ.carry.need : 1)); return { cur: Math.max(0, (B.done || 0) - (cy?.d0 || 0)), need }; }
export function gateReq(B, G) { const cy = B.bz?.cy, f = cy ? BY_BIZ.carry.gate : 1; return { mo: Math.round(G.mo * f), sold: Math.round(G.sold * f), cur: Math.max(0, (B.sold || 0) - (cy?.s0 || 0)) }; }

// ── 달 끝: 낡음이 쌓이고(50·80을 처음 넘을 때 한 줄), 해가 바뀌면 판 붐빔 한 줄, 다른 장면이 없으면 '넘겨받고 싶다는 연락' ──
const W_NOTE = { 2: ["상점 첫 화면 사진이 몇 해 전 그대로다. 포장 상자 글씨도 바랬다", "상세 페이지 틀이 낡아 보인다는 후기가 붙는다. 같은 물건인데 새로 연 가게 쪽을 누른다"],
  3: ["창고 선반이 휘고 포장 작업대 칼날이 무뎌졌다. 하루에 싸는 상자가 줄었다", "포장 실수 후기가 늘었다. 상세 페이지 사진은 첫 해 그대로다"],
  4: ["거래처 진열대의 우리 물건 자리가 구석으로 밀렸다. 영업 자료도 몇 해 전 것이다", "매장 담당자가 바뀌며 '요즘 새로 들어온 데' 이야기를 한다. 진열대 앞이 비어 간다"] };
export function month(s, r, notes, scenes) {
  if (!on()) return; const B = s.buying; if (!B || (B.mode || 1) < 2) return;
  const z = bz(s), W = BY_BIZ.wear, was = wearOf(s), vol = (B.mOrd || 0) + (B.last?.soldM || 0) + (B.mode >= 4 ? (B.dl || 0) * 5 : 0);
  if (z.fixHalf) { z.fixHalf = false; notes.push("구매대행: 손보기가 끝났어요. 새 단장 사진을 올렸어요."); }
  z.wear = Math.round(clamp(was + W.base + W.per * vol, 0, 100) * 10) / 10;
  const now = wearOf(s), seen = z.wSeen || 0, L = W_NOTE[clamp(B.mode, 2, 4)];
  if (now >= 80 && seen < 80) { z.wSeen = 80; notes.push(`구매대행: ${L[1]}(낡음 ${Math.round(now)} · 문의 −${Math.round(BY_BIZ.hit.dem * wx(s) * 100)}%). 손보기로 되돌릴 수 있어요.`); }
  else if (now >= 50 && seen < 50) { z.wSeen = 50; notes.push(`구매대행: ${L[0]}(낡음 ${Math.round(now)}).`); }
  const t0 = t0Of(s), h = mkHit(s); if (typeof t0 === "number" && h > 0 && (s.t - t0 - BY_BIZ.mk.from) % 12 === 0 && (z.mkY || 0) < h - 1e-9) { z.mkY = h; notes.push(`구매대행: 해외 물건을 대신 사 주는 곳이 또 늘었어요. 같은 손님을 더 여럿이 나눠 받아요(문의·납품 −${Math.round(h * 100)}%).`); }
  if (scenes.some((x) => x.kind === "event")) return;
  const K = BY_BIZ.sale; if (s.t - (z.offT ?? -99) < K.offerGap || runAge(s) < K.offerRun || (B.rating || 0) < K.offerStar || B.haltT > s.t) return;
  const q = quote(s); if (!(q.key > 0) || !r.chance(K.offerP)) return;
  const price = Math.round((q.asset + q.key * r.range(K.offer[0], K.offer[1])) / 10) * 10; z.offT = s.t;
  scenes.push(offerScene(s, q, price));
}

// ── 손보기 · 바꾸기 ──
export function canFix(s) { if (!on()) return "꺼져 있어요"; const B = s.buying; if (!B || B.mode < 2) return "주문 대행형부터 손볼 수 있어요"; if (B.bz?.fixHalf) return "이번 달에 이미 손보는 중이에요"; if (wearOf(s) < 15) return "아직 손볼 데가 거의 없어요"; return null; }
const FIX_T = { 2: "상세 페이지 틀·사진·포장 상자를 새로", 3: "상세 페이지 사진·창고 선반·포장 작업대를 새로", 4: "거래처 진열대·영업 자료·창고 선반을 새로" };
export function fix(s) {
  const why = canFix(s); if (why) return { ok: false, msg: why };
  const B = s.buying, c = fixCost(s); if (s.cash < c) return { ok: false, msg: `손보기 값 ${won(c)}이 모자라요` };
  const z = bz(s), w0 = Math.round(wearOf(s)); s.cash -= c; addMoney(s, "exp", "구매대행 비용", c); B.mCost = (B.mCost || 0) + c;
  z.fixW0 = w0; z.wear = 0; z.wSeen = 0; z.fixN = (z.fixN || 0) + 1; z.fixT = s.t; z.fixHalf = true; z.freshT = s.t + 1 + BY_BIZ.fix.fresh;
  log(s, `구매대행 손보기(${won(c)}): ${FIX_T[clamp(B.mode, 2, 4)]}`, "work");
  return { ok: true, msg: `손보기 ${won(c)}: 낡음 ${w0} → 0. 이번 달은 정비로 문의·납품 −${Math.round((1 - BY_BIZ.fix.half) * 100)}%, 끝나면 ${BY_BIZ.fix.fresh}달 동안 '새 단장' +${Math.round(BY_BIZ.fix.up * 100)}%`, lines: [`낡음 ${w0} → 0`, `새 단장 ${BY_BIZ.fix.fresh}달 +${Math.round(BY_BIZ.fix.up * 100)}%`] };
}
export function canChan(s, k) { if (!on()) return "꺼져 있어요"; const B = s.buying; if (!B || B.mode < 2) return "주문 대행형부터 바꿀 수 있어요"; if (k && !BY_CHANS[k]) return "없는 채널이에요"; const z = B.bz || {}; if (k && z.ch === k && chnLive(s)) return "지금 밀고 있는 채널이에요"; if (z.chS === s.t) return "이번 달에 이미 바꿨어요"; return null; }
export function chan(s, k) {
  const why = canChan(s, k); if (why) return { ok: false, msg: why };
  const B = s.buying, c = chnCost(s); if (s.cash < c) return { ok: false, msg: `바꾸기 값 ${won(c)}이 모자라요` };
  const z = bz(s), g = chnGain(s, k), used = (z.chH || []).includes(k);
  s.cash -= c; addMoney(s, "exp", "구매대행 비용", c); B.mCost = (B.mCost || 0) + c;
  z.ch = k; z.chS = s.t; z.chT = s.t + 1 + BY_BIZ.chn.mo; z.chX = g; (z.chH = z.chH || []).push(k); if (z.chH.length > 8) z.chH = z.chH.slice(-8);
  log(s, `구매대행 주력 채널 바꾸기: ${BY_CHANS[k].n}(${won(c)})`, "work");
  return { ok: true, msg: `주력 채널을 '${BY_CHANS[k].n}'으로(${won(c)}). ${BY_BIZ.chn.mo}달 동안 문의·납품 +${Math.round(g * 100)}%${used ? " · 전에 밀어 본 채널이라 덜 들어요" : ""}`, lines: [`${BY_CHANS[k].n}`, `${BY_BIZ.chn.mo}달 +${Math.round(g * 100)}%`] };
}

// ── 지금 넘기면 얼마 · 넘기기 ──
const avg6 = (B) => { const h = (B.hist || []).slice(-6); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; };
const tiedOf = (B) => (B.orders || []).reduce((a, o) => a + (o.out || 0), 0);
const stockOf = (B) => (B.items || []).reduce((a, it) => a + (it.stock || 0) * (it.cost || 0), 0);
export const N_SELL = (B) => ((B?.mode || 1) >= 3 ? "회사" : "상점");
export function quote(s) {
  const B = s.buying, K = BY_BIZ.sale, a = avg6(B), run = runAge(s);
  const stk = Math.round(stockOf(B) * K.stock), flt = Math.round((B.flt || 0) * K.flt), cashy = Math.round((B.wc || 0) + (B.rsv || 0) + tiedOf(B) + (B.dep || 0));
  const asset = cashy + stk + flt, base = { asset, cashy, stk, flt, key: 0, mo: 0, avg: Math.round(a), total: asset, run };
  if (!on()) return { ...base, why: "꺼져 있어요" };
  if ((B.mode || 1) < 2) return { ...base, why: "주문 대행형부터" };
  if (B.haltT > s.t) return { ...base, why: "판매 정지 중" };
  if (run < K.run) return { ...base, why: `문 연 지 ${K.run}달이 안 됨` };
  if (a <= 0) return { ...base, why: "최근 6달 적자" };
  const z = B.bz || {}, wq = z.fixT != null && s.t - z.fixT < 6 ? Math.max(wearOf(s), z.fixW0 || 0) : wearOf(s); // 손본 지 6달 안이면 손보기 전 낡음으로 값을 매긴다(넘기기 직전에 손봐서 권리금만 올리는 길 막기 · 새 단장 효과는 6달 이익에 들어간다)
  const mo = Math.max(K.min, (K.mo[md(s)] || 12) - K.wearMo * wq / 100 - K.mkMo * mkHit(s)) * (run >= K.young ? 1 : K.youngX);
  const key = Math.round(a * mo / 10) * 10;
  return { ...base, key, mo: Math.round(mo * 10) / 10, total: asset + key };
}
export const value = (s) => quote(s).total; // 순자산: 지금 넘기면 받는 돈
// 넘긴다. price: 장면에서 정한 값(자산 + 권리금 합). 돌려주는 sum 은 '그동안 번 돈 · 남긴 것 · 배운 것' 한 줄
export function sell(s, price) {
  if (!on()) return { ok: false, msg: "꺼져 있어요" };
  const B = s.buying, q = quote(s); if (!(q.key > 0) && price == null) return { ok: false, msg: `지금은 넘겨받겠다는 사람이 없어요(${q.why || "권리금 없음"})` };
  const key = price != null ? Math.max(0, price - q.asset) : q.key, mode0 = B.mode, nm = N_SELL(B), run = q.run, y = Math.floor(run / 12), m = run % 12, z = bz(s);
  const cum = Math.round((B.cum || 0) - (z.cum0 || 0)), spec = Object.entries(B.spec || {}).sort((a, b) => b[1] - a[1])[0], dl0 = B.dl || 0;
  // 장부: 묶인 돈·보증금은 넣을 때처럼 장부 없이 현금으로. 재고·물량은 값의 일부로 받고 못 받은 몫은 손실로. 권리금은 '양도'로 따로 적는다
  s.cash += q.cashy;
  const stkV = Math.round(stockOf(B)), fltV = Math.round(B.flt || 0); s.cash += q.stk + q.flt; if (q.stk > 0) addMoney(s, "inc", "구매대행 회사 양도 · 재고", q.stk); const lossV = stkV + fltV - q.stk - q.flt; if (stkV > 0) addMoney(s, "exp", "구매대행 회사 양도 · 재고", stkV); if (fltV - q.flt > 0) addMoney(s, "exp", "구매대행 회사 양도 · 재고", fltV - q.flt);
  if (key > 0) { s.cash += key; addMoney(s, "inc", "구매대행 회사 양도", key); }
  const dl = Math.min(BY_BIZ.carry.dlMax, Math.round(dl0 * BY_BIZ.carry.dl));
  Object.assign(B, { wc: 0, rsv: 0, orders: [], q: [], dep: 0, flt: 0, staff: 0, care: 0, dl: 0, ad: 0, mode: 1, regT: null, up: { imp: false, wh: false, cert: false }, upT: null, upOk: 0, m3T: null, g: { corp: false, cert: false, wh: false, deal: false }, corpN: 0, corpT: null, dealT: 0, proT: null, renewT: null, bh: 1, haltT: 0, pauseT: 0, fast: false, rating: 4.4, posts: (B.posts || 0) * 0.5, hist: [], ordH: [], best3: 0, ordU: [], shipLast: 0, dry: false, stg: B.stg ? { sg: 1, sn: Math.max(1, B.stg.sn || 1) } : B.stg });
  for (const it of B.items || []) { it.stock = 0; it.gray = false; it.inq = 0; }
  z.sold = (z.sold || 0) + 1; z.keySum = (z.keySum || 0) + key; z.wear = 0; z.wSeen = 0; z.fixHalf = false; z.freshT = null; z.chT = null; z.r0 = s.t; z.cum0 = B.cum || 0;
  z.cy = { t: s.t, d0: B.done || 0, s0: B.sold || 0, dl, lv: mode0 };
  const sum = `${nm} ${y ? `${y}년 ` : ""}${m}달 · 그동안 남긴 돈 ${won(cum)}${key > 0 ? ` + 권리금 ${won(key)}` : ""}${spec && spec[1] >= 1 ? ` · 남은 것: ${spec[0]} 규격 설명 ${Math.round(spec[1])}` : ""}`;
  z.last = { t: s.t, nm, mode: mode0, y, m, cum, key, asset: q.asset, dl: dl0 };
  log(s, `구매대행 ${nm + (nm === "상점" ? "을" : "를")} 넘겼다. 권리금 ${won(key)} · ${y}년 ${m}달 운영 · 그동안 남긴 돈 ${won(cum)}`, "work");
  const back = [`직접 매입형 문턱이 누적 주문 ${m3Prog(B).need.toLocaleString("ko-KR")}건으로 낮아졌어요(넘긴 뒤 주문부터 세요)`, ...(dl > 0 ? [`옛 거래처 ${dl}곳 연락처를 챙겼어요`] : [])];
  return { ok: true, key, asset: q.asset, sum, back, msg: `${nm} 넘김: 받은 돈 ${won(q.asset + key)}(권리금 ${won(key)})`, lines: [`받은 돈 ${won(q.asset + key)} = 묶인 돈·재고 ${won(q.asset)} + 권리금 ${won(key)}`, sum, "등록 세 가지와 규격 설명은 남아요. 운전자금을 넣으면 다시 주문 대행을 시작해요", ...back], lossV };
}
// 수입 유통사가 된 달(buying.js by_gate deal): 넘긴 회사의 옛 거래처 일부가 다시 찾아온다
export function onPro(s) { const B = s.buying, cy = B?.bz?.cy; if (!on() || !cy || !(cy.dl > 0) || cy.dlUsed) return null; cy.dlUsed = 1; B.dl = Math.max(B.dl || 0, 2 + cy.dl); return `옛 거래처 ${cy.dl}곳이 다시 찾아왔어요`; }

function offerScene(s, q, price) {
  const B = s.buying, nm = N_SELL(B), y = Math.floor(q.run / 12) + 1;
  return { kind: "event", tag: "구매대행", title: `${nm} 넘겨받고 싶다는 연락`, onChoose: "by_bzoffer", bzo: { price },
    text: `${y}년 차. ${B.mode >= 3 ? "같은 분야 수입사 대표가 점심을 먹자고 했다. \"창고, 거래처, 브랜드 계약까지 그대로 넘겨받고 싶어요.\"" : "단골 판매자 모임에서 개인 메시지가 왔다. \"후기 쌓인 상점 그대로 넘겨받고 싶어요. 계정이랑 거래처 목록 포함해서요.\""} 부른 값은 ${won(price)}. 그냥 넘기면 받는 값은 ${won(q.total)}이다.`,
    choices: [
      { t: `넘긴다 (${won(price)})`, eff: {}, text: "인수인계 표를 사흘 밤 동안 만들었다. 마지막 날 통장 숫자를 두 번 확인했다." },
      { t: "안 넘긴다", eff: {}, text: "\"아직은 제가 더 해 볼게요.\" 답장을 보내고 다음 달 주문 표를 열었다." },
      { t: "조금 더 불러 본다 (말빨)", check: { stat: "talk", dc: 50 }, ok: { text: "\"…좋아요, 그 값에 하죠.\" 상대가 먼저 계약서 양식을 보냈다.", eff: {} }, ng: { text: "\"그럼 다른 데 알아볼게요.\" 그 뒤로 답이 없다.", eff: {} } },
    ] };
}
export const CHOOSE = {
  by_bzoffer(s, r, i, ok, sc) {
    const o = sc?.bzo; if (!o || !s.buying || i === 1 || (i === 2 && !ok)) return [];
    const price = i === 2 ? Math.round(o.price * 1.15 / 10) * 10 : o.price, out = sell(s, price);
    return out.ok ? [`구매대행 ${out.sum}`, `받은 돈 +${won(price)}`, ...out.back] : [];
  },
};
// 시험용
export function demoOffer(s) { const q = quote(s); return offerScene(s, q, Math.round((q.asset + Math.max(q.key, 600) * 1.2) / 10) * 10); }
export const stopNote = (s) => { if (!on() || !s.buying) return ""; const q = quote(s); return q.key > 0 ? `접지 말고 넘기면 권리금 ${won(q.key)}을 더 받아요(보드의 '넘기기')` : ""; };

// ── 화면용 ──
export function card(s) {
  const B = s.buying, z = B.bz || {}, q = quote(s), w = Math.round(wearOf(s)), hit = Math.round((1 - (1 - BY_BIZ.hit.dem * wx(s))) * 100);
  return { on: on(), mode: B.mode, nm: N_SELL(B), wear: w, hit, hitDl: Math.round(BY_BIZ.hit.dl * wx(s) * 100), mk: Math.round(mkHit(s) * 100), q, run: q.run, fix: fixCost(s), fixWhy: canFix(s), chn: chnCost(s), chnWhy: canChan(s), cur: z.ch ? BY_CHANS[z.ch]?.n : null,
    chnLeft: chnLive(s) ? z.chT - s.t : 0, chnX: Math.round((z.chX || 0) * 100), freshLeft: freshLive(s) ? z.freshT - s.t : 0, fixing: !!z.fixHalf, sold: z.sold || 0, keySum: z.keySum || 0, last: z.last || null, cy: z.cy || null,
    chans: Object.entries(BY_CHANS).map(([k, c]) => ({ k, n: c.n, d: c.d, gain: Math.round(chnGain(s, k) * 100), used: (z.chH || []).includes(k), cur: z.ch === k && chnLive(s) })) };
}
