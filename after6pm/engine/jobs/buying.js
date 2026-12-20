// 해외 구매대행(11-27, 1단계): "상품값이 아니라 대신 해결해 주는 일로 번다." 주문이 늘수록 통장이 먼저 빈다. 재고는 없지만 돈이 묶인다.
// - 방식 네 단계(B.mode): 1 소개형(비교 글 → 소개비, 묶이는 돈 없음) → 2 주문 대행형(건당 수수료, 건당 4.7만이 2~6주 묶임) → 3 직접 매입형(재고로 판매) → 4 독점 공급형(본업화: 수입 유통사)
// - 이 투잡만의 규칙: 주문마다 날짜가 셋(주문 → 배송 → 입금). 그 사이 내 돈이 나가 있다. 운전자금(B.wc)이 바닥나면 주문을 못 넣는다. 환불 준비금(B.rsv)은 따로 둔다.
//   아이템(B.items)마다 마진·경쟁·반품률·인증 위험·유행 수명이 다르고, 숫자 능력치가 낮으면 범위로 흐리게 보인다. 유행은 식는다. 분야를 좁히면 규격 설명(B.spec)이 쌓여 반품이 준다.
//   환율(B.fx)이 달마다 움직인다. 견적을 보낸 달에 주문을 못 넣으면 다음 달 환율로 사야 한다.
// - 돈의 흐름: 현금 ↔ 운전자금·준비금은 옮기기(장부에 안 적음). 주문을 넣으면 운전자금에서 상품값이 나가고, 입금되면 상품값은 운전자금으로, 수수료는 현금으로 돌아온다.
// 돈 단위 만원. 규약: engine/jobs/README.md. 숫자는 BY_BAL 한곳에(봇 시험: 환경변수 BYK = 수입 전체 배율, BYB = JSON 덮어쓰기).
import * as D from "../defs.js";
import { addMoney, log, won, jo, creditRoom, addLoan, helperPower, CHAR, ensureRel, addAff, pushUnl, mod } from "../core.js"; // mod: 12-09 성향 카드 숨은 특성(byReach·byConv·byRet·byShip·byCert)
import * as SYN from "../syn.js";
import * as SJ from "../sj.js";
import * as DAY from "./buying_day.js"; // 12-12 낮의 일: 회사를 다니면 놓치고 본업이면 쉬운 일
import { noteOwn } from "../sidecost.js"; // 12-16 저녁: 판매비용 항목을 영수증에 풀어 보이기
import * as BZ from "./buying_biz.js"; /* 12-17 사업형: 운영 이익 배율 · 가게 낡음 · 손보기 · 바꾸기 · 넘기기(스위치 BY_BIZ_ON, 꺼지면 배율 1) */
import * as MGP from "../mg_phase.js"; // 12-20 미니게임 페이즈(사건 '언제 결제해요?'. 등록은 파일 맨 아래, 부르는 곳은 달 마감 사건 앞)
import * as UND from "../und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 0 · false)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const ENV = typeof process !== "undefined" ? process.env || {} : {};
export const BY_BAL = {
  k: 0.69 * D.sideK("buying") * (+ENV.BYK || 1), // 수입 전체 배율: 봇으로 맞춘 값 × 세기 손잡이 BYK(기본 1). 11-28 2단계(수수료 경쟁을 판 변화로 옮김 · 초반 고생 · 라이벌 · 히든 길 · 조력)를 넣고 0.75 → 0.69 로 다시 맞췄다(2회차 본업화 길 파이어율 28~33% 목표 · 부업만 길 12~15% 목표, 11-28 대표 결정). 0.05 차이에 파이어율이 8%p 안팎 움직이니 조심
  // ↑ 12-16 저녁(BY_FEE_ON): 0.69 로 뭉쳐 있던 31%를 이름 있는 판매비용(defs.js BY_FEE_ITEMS)으로 뗀다. 남는 몫은 kOf(갈래)로 읽는다. 표의 합이 0.31 이면 예전과 같다
  unit: 4.7, fee: 1.8, ovh: 0.35, retLoss: 2.6, leak: 0.05, // 건당 상품값 · 수수료 · 결제·포장 비용 · 반품 한 건 손실 · 장부를 안 맞춘 달에 새는 몫
  due: [0.3, 0.55], // 같은 달 입금 · 다음 달 입금(나머지는 두 달 뒤)
  click: [3, 8], ref: 0.2, postNeed: 10, postDecay: 0.97, regCost: 8, wc0: 100,
  slots: [1, 2, 3, 4], dem: [40, 80], life: [14, 36],
  capQ: 14, capO: 16, capCs: 40,
  squeeze: { from: 60, perYear: 0, floor: 0.35 }, // 큰 서비스들이 해마다 수수료를 내린다. 11-28 같은 이야기가 판 변화(wave.js WAVES.buying)로 옮겨 가서 여기는 0 으로 내렸다(예전 값: 6년 차부터 해마다 7%, 바닥 35%. 되돌리려면 perYear 0.07 + wave.js 의 buying 자료 빼기)
  fx: { sd: 0.025, back: 0.08, lo: 0.85, hi: 1.2 },
  ad: [0, 12, 30, 60], adX: [0, 0.15, 0.3, 0.5],
  staff: { wage: [0, 110, 160, 200], cover: 50, ship: 250, cap: [0, 1, 3, 8], hire: 60, quitP: 0.15, careEach: 2 }, // 한 명에 행동력 0.5(두 명에 1)
  m3: { need: 1500, star: 4.1, imp: 30, dep: 600, fit: 150, rent: 45, cert: 120, mult: 2.2, price: [1.35, 0.2], buy: 0.85, mkt: 0.12, pack: 0.15, lot: 2.5, self: 40 }, // 12-16 need 2600 → 1500(대표 승인 · 재미 검토 B1): 사람 흉내 근사 봇이 투잡 시작 뒤 직접 매입형까지 104달 → 65달(가운데). 낮출수록 일만 하는 봇이 여윳돈 없이 서둘러 들어가 파산이 는다(1500: 7.7% · 1800: 4.7% · 2600: 2.0%, 2회차 300판). 되돌리기: BYB='{"m3":{"need":2600}}'
  smug: { cost: 150, p: 0.1, fine: 300, mult: 1.3 },
  gate: { mo: 24, sold: 4000, star: 4.2, corpN: 3, corpCost: 60, corpMo: 2, corpDip: 0.6, cert: 500, certDc: 70, dep: 2500, flt: 600, dealDc: 75, trip: 150, retry: 3, rent: 120 },
  m4: { per: 83, team: 4, self: 2, flt: 300, back: 0.7, stockBack: 0.6, cap: [12, 30], renew: 36 }, // 거래처 한 곳의 월 이익 · 직원 한 명이 맡는 거래처 · 회사 다니는 동안/그만둔 뒤 거래처 상한
  ev: { p: 0.1, gap: 4 },
};
if (ENV.BYB) { const o = JSON.parse(ENV.BYB); for (const k of Object.keys(o)) BY_BAL[k] = typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...BY_BAL[k], ...o[k] } : o[k]; }
// ── 12-16 주문 대행형 안의 작은 단계 둘(대표 승인 · 재미 검토 B2 "긴 고원을 2~3년 단위로 끊는다"). 방식 번호(B.mode)와 보드 판(B.stg)은 그대로 두고, 누적 주문 건수로 열리는 해금만 더한다 ──
//   re 단골 주문서(누적 need 건): 달이 시작될 때 지난달 넣은 주문의 rate 만큼이 단골 몫으로 들어온다. 견적 없이 바로 확정(문의 수를 넘지 않는다 · 전환 판정 없음 · 그달 환율). 기한이 지나 취소돼도 별점은 안 깎인다
//   bx 묶음 배송(누적 need 건): 주문 넣기 한 번의 건수 ×cap · 배송 안내 한 번이 맡는 건수 ×cs(직원이 맡는 몫은 그대로)
//   저장: B.sub = { re: 열린 달, bx: 열린 달 }(없으면 아직 · −1 = 예전 저장에서 이미 넘어 있던 문턱) · B.reN 이번 달 들어온 단골 주문 · B.reAll 누적. 한 번 열리면 닫히지 않는다(등록을 잃어 소개형으로 내려가도 남는다)
//   예전 저장(B.sub 없음)은 처음 읽을 때 이미 넘은 문턱을 본 것으로 친다(장면 · '새로' 표시 없이 효과만). newMo: 보드 '새로' 표시가 남는 달. 끄기(봇 비교용): 환경변수 BYSUB=0 · 덮어쓰기 BYS=JSON
// ── 12-17 하락형 곡선(대표 "처음에 잘벌다가 시장이 힘들어져서 점점 줄어드는 것 … 다 기분좋게"): 시장 온도 heat 가 수수료 · 소개비 · 재고 마진 · 거래처 납품에 곱해진다 ──
//   시작한 달(mk.t0)부터 hold 달까지 up(블루오션) → to 달까지 곧게 내려가 lo(바닥)에서 멈춘다. 해가 바뀔 때 '같은 물건 파는 곳이 n곳 늘었다'처럼 일어난 일만 한 줄 적는다(예고 없음)
//   저장: B.cvY 마지막으로 적은 해(없으면 0). 끄기: BYCURVE=0 · 손잡이 BYCV=JSON
export const BY_CURVE = { on: false /* 12-17 봇: 이 투잡은 사다리(직접 매입 · 유통사 · 회사 넘기기)가 돈의 대부분이라 하락형으로 꺾이지 않는다. 기본 장사에만 걸면 후반은 그대로 600만+, 파이어 40 → 28%. 사업형으로 옮길지 대표 결정 전까지 끔. 켜 보기: BYCV='{"on":true}' */ && D.CURVE_ON, up: 2.4, hold: 30, to: 96, lo: 0.5, all: false }; /* all: 직접 매입 재고 마진 · 거래처 납품에도 곱할지. 12-17 봇: all 이면 큰 투자 뒤 마진이 반으로 줄어 파산 98% → 기본 장사(소개비 · 주문 대행 수수료)에만 건다. 사다리를 오르는 것이 '줄기 전에 갈아타는' 길 */ if (ENV.BYCV) Object.assign(BY_CURVE, JSON.parse(ENV.BYCV));
export const cvAge = (s) => { const t0 = s.mk?.t0?.buying ?? s.sj?.rp?.buying?.t0; return typeof t0 === "number" ? Math.max(0, (s.t || 0) - t0) : 0; };
export const heatAt = (a) => { const C = BY_CURVE; if (!C.on) return 1; if (a <= C.hold) return C.up; if (a >= C.to) return C.lo; return C.up + (C.lo - C.up) * (a - C.hold) / (C.to - C.hold); };
export const heat = (s) => heatAt(cvAge(s));
const heatBig = (s) => (BY_CURVE.all ? heat(s) : 1);
function cvNote(s, notes) { const B = s.buying; if (!BY_CURVE.on || !B || (B.mode || 0) < 2) return; const a = cvAge(s), y = Math.floor(a / 12); if (y < 1 || a % 12 !== 0 || (B.cvY || 0) >= y) return; B.cvY = y;
  const h0 = heatAt(a - 12), h1 = heatAt(a); if (h1 >= h0 - 0.001) { notes.push(`구매대행: 시작한 지 ${y}년. 아직 같은 물건 파는 곳이 적어서 한 건에 남는 돈이 넉넉해요.`); return; }
  const more = 6 + y * 3, pct = Math.round((1 - h1 / h0) * 100); notes.push(h1 <= BY_CURVE.lo + 0.001 ? `구매대행: 시작한 지 ${y}년. 같은 물건 파는 곳이 ${more}곳 늘었어요. 이제 남는 몫은 더 줄지 않고 이 선에서 버텨요.` : `구매대행: 시작한 지 ${y}년. 같은 물건 파는 곳이 ${more}곳 늘었어요. 한 건에 남는 몫이 작년보다 ${pct}% 줄었어요.`); }
export const BY_SUB = { on: ENV.BYSUB !== "0", re: { need: 300, rate: 0.6 }, bx: { need: 1000, cap: 1.5, cs: 1.5 }, newMo: 2 };
if (ENV.BYS) { const o = JSON.parse(ENV.BYS); for (const k of Object.keys(o)) BY_SUB[k] = typeof o[k] === "object" ? { ...BY_SUB[k], ...o[k] } : o[k]; } // 봇 시험용
// ── 12-16 지나간 아이템 성적표(재미 검토 B3): 아이템을 내린 뒤에만 한 장 적힌다(판 기간 · 판 건수 · 남긴 돈 · 반품 · 따라붙은 판매자 · 같은 분야를 이어 고른 횟수). 밸런스와 난수는 건드리지 않는다 ──
//   아이템마다 it.rc = { n 입금·판매된 건수, p 남긴 돈(수수료·판매 마진 − 결제·포장 − 반품 손실 − 버린 재고), r 반품 건수 } · it.t0 고른 달 · it.ch 같은 분야 몇 번째 · it.cpM 가장 많았던 판매자 수
//   B.rec = 지나간 아이템(최근 keep 장) · B.recN 지금까지 내린 수 · B.chain = { cat, n } 같은 분야를 이어 고른 횟수. 내린 뒤 들어온 입금·반품은 그 성적표에 더해진다. 끄기: BYREC=0
export const BY_REC = { on: ENV.BYREC !== "0", keep: 24 };
function recAdd(B, id, d) { if (!BY_REC.on || id == null) return; const it = (B.items || []).find((x) => x.id === id), T = it ? (it.rc = it.rc || { n: 0, p: 0, r: 0 }) : (B.rec || []).find((x) => x.id === id); if (!T) return; T.n = (T.n || 0) + (d.n || 0); T.p = (T.p || 0) + (d.p || 0); T.r = (T.r || 0) + (d.r || 0); if (d.x) T.x = (T.x || 0) + d.x; }
function recClose(s, it, why) { if (!BY_REC.on || !it) return; const B = s.buying, c = it.rc || {}; B.rec = [...(B.rec || []), { id: it.id, nm: it.n, cat: it.cat, t0: it.t0 ?? (s.t || 0) - (it.age || 0), t1: s.t || 0, n: c.n || 0, p: c.p || 0, r: c.r || 0, cp: Math.max(it.cpM || 0, sellers(it)), ch: it.ch || 0, why, ...(uOf(it) > 1 ? { u: it.u } : {}), ...(c.x ? { x: c.x } : {}), ...(it.adM ? { adM: it.adM, adC: Math.round(it.adC || 0), ad: it.adR ?? null } : {}) }].slice(-BY_REC.keep); B.recN = (B.recN || 0) + 1; }
export const recs = (B) => (BY_REC.on ? (B.rec || []).slice().reverse() : []); // 화면용: 최근에 내린 것부터
export function recTest(s) { const B = s.buying, t = s.t || 0, P = s.pi || 1; if (!BY_REC.on || !B) return; B.rec = [{ id: "IX1", nm: "방안 노트", cat: "문구", t0: t - 21, t1: t - 14, n: 96, p: 71 * P, r: 6, cp: 3, ch: 1, why: "swap" }, { id: "IX2", nm: "가죽 필통", cat: "문구", t0: t - 14, t1: t - 9, n: 41, p: -12 * P, r: 7, cp: 8, ch: 2, why: "cert" }, { id: "IX3", nm: "만년필 잉크", cat: "문구", t0: t - 9, t1: t - 1, n: 148, p: 133 * P, r: 5, cp: 6, ch: 3, why: "swap" }]; B.recN = 3; } // 시험 화면용(-byrec): 성적표 석 장
export function eveTest(s, r, o = {}) { // 시험 화면용(-byeve · -byduty · -bythinhi): 고가 아이템 하나 · 후보에 ×1·×3·×8 · 신상 광고 켬 · 성적표 · 지난달 판매비용
  const B = s.buying, P = pi(s), t = s.t || 0; if (!B || B.mode < 2) return null; B.done = Math.max(B.done || 0, BY_HI.from[8] + 40); for (const k of SUB_K) subOf(B)[k] = t - 9;
  const hi = (u, cat, i) => { const it = mkItem(s, r, cat, BY_HI.on ? u : 1); if (BY_HI.on && u > 1) it.n = HI_ITEMS[u][cat][i || 0][0]; return it; };
  const a = hi(3, "오디오", 1); Object.assign(a, { age: 2, t0: t - 2, ch: 1, rc: { n: 9, p: 14 * P, r: 1 }, cp: 1 }); delete a.see; if (BY_NEWAD.on) { B.adN = 1; a.adM = 1; a.adC = adNewCost(s); } B.items[B.items.length > 1 ? 1 : 0] = a; if (B.items[0] && B.items[0] !== a && BY_NEWAD.on) B.items[0].adR = 1;
  B.cands = [mkItem(s, r, "문구"), hi(3, "문구", 0), hi(8, "오디오", 0)]; B.cands[0].n = "방안 노트"; B.wc = Math.max(B.wc, 900 * P);
  recTest(s); if (B.rec?.length) { if (BY_NEWAD.on) { Object.assign(B.rec[0], { adM: 3, adC: 18 * P, ad: 1 }); Object.assign(B.rec[2], { adM: 3, adC: 18 * P, ad: 0 }); } if (BY_HI.on) Object.assign(B.rec[1], { nm: "금촉 만년필", u: 3 }); if (BY_FEE.on) for (const x of B.rec) x.x = Math.round(x.n * 0.55 * P); }
  if (BY_FEE.on) { B.last = B.last || { profit: 0, paidN: 0, paidFee: 0, retN: 0, ord: 0, soldM: 0, stockRev: 0, pro: null, clicks: 0, fx: B.fx }; const F = feeRows({ ord: 24 * P }); B.last.fee = F; B.last.feeT = Math.round(F.reduce((x, y) => x + y[1], 0)); }
  if (o.thin) { s.cash = Math.round(90 * P); B.wc = Math.round(60 * P); }
  if (o.duty && BY_HI.on) { const it = hi(8, "오디오", 0); B.orders.push({ id: "O" + (++B.oseq), it: it.id, nm: it.n, n: 2, out: 2 * unitCost(s, it), fee: 10 * P, t, due: t + 1, ret: 0.08, cat: it.cat, u: 8, hold: true }); return ev(s, { ...evPick("duty"), int: (x, y) => r.int(x, y) }); }
  return null;
}
const evPick = (id) => ({ pick: (L) => L.find((e) => e.id === id) || L[0] });
const SUB_K = ["re", "bx"];
export const subOf = (B) => { if (!B.sub) { B.sub = {}; for (const k of SUB_K) if ((B.done || 0) >= BY_SUB[k].need) B.sub[k] = -1; } return B.sub; };
export const subHas = (B, k) => !!BY_SUB.on && !!B && subOf(B)[k] != null; // 그 해금이 열렸나
export const subNew = (s, k) => { const B = s.buying, v = B && BY_SUB.on ? subOf(B)[k] : null; return v != null && v >= 0 && (s.t || 0) - v <= BY_SUB.newMo; }; // 보드 '새로' 표시(열린 달부터 newMo 달)
export const csCap = (B) => Math.round(BY_BAL.capCs * (subHas(B, "bx") ? BY_SUB.bx.cs : 1)); // 배송 안내 한 번이 맡는 건수
export const ordCap = (s) => Math.round((BY_BAL.capO + (s.st?.num || 0) / 10) * (subHas(s.buying, "bx") ? BY_SUB.bx.cap : 1)); // 주문 넣기 한 번의 건수(미니게임·주문 줄이기 배율 앞)
// ── 12-06 대표 "구매대행은 아이템변경을 잦게 해서 어려움주는걸로 풀자. 계속 아이템 발굴안하면 망하는 컨셉으로"(설계 docs/plan_1206/formats/buying_churn.md). 손잡이는 여기 한곳 ──
//   life 유행 수명(예전 BY_BAL.life [14, 36]) · short 마진 좋은 물건의 '짧은 수명' 꼴(예전 10~14) · see 흐리게 보이는 수명 범위
//   yr: 판 시작 from 년 차부터 수명이 해마다 cut 씩 짧아진다(바닥 floor) · min 수명 바닥
//   fresh 가게 신선도: 마지막으로 새 아이템을 고른 달(B.fresh)부터 grace 달까지는 그대로, 그 뒤 달마다 모든 아이템 문의 −per(바닥 floor). grace+warnAdd 달에 경고 · grace+redAdd 달에 빨간 글(장면). 12-06 QA: 경고 달을 grace 에 묶어 grace 를 바꿔도 "문의 −0%"가 안 나온다
//     live: 본업일 때 평일 수요 대책 '평일 업로드·라이브'(fullprep 온라인 묶음 liveI 번)를 쓴 달은 신선도 카운트 −live 달
//   cold 식은 재고(직접 매입형 from 단계부터): 유행이 tr 아래인 아이템 재고는 달마다 per 만큼 안 팔려 버린다(돌려받는 돈 없이 장부에 손실)
//   help 발굴 보조: 주문 대행형(mode) 이상에서 직원이 있으면 every 달에 한 번 후보 하나를 공짜로 가져온다 · sc 꺾임·이탈·떨이 장면 사이 쉬는 달
//   끄기(봇 비교용): 환경변수 BYCHURN=0 → 예전 규칙 그대로
export const BY_CHURN = { on: ENV.BYCHURN !== "0", life: [6, 15], short: [4, 7], see: [3, 17], // 12-06 대표 "수명은 조금 더 늘려서 30~35%": life [6,14] → [6,15](봇 200판 2·3회차 31.5%)
  yr: { from: 5, cut: 0.05, floor: 0.7 }, min: 3,
  fresh: { grace: 4, per: 0.1, floor: 0.3, warnAdd: 1, redAdd: 4, live: 1, liveI: 1 }, cold: { tr: 0.3, per: 0.15, from: 3 }, help: { every: 3, mode: 2 }, sc: { gap: 4, turn: 0.2 } };
if (ENV.BYCH) { const o = JSON.parse(ENV.BYCH); for (const k of Object.keys(o)) BY_CHURN[k] = typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...BY_CHURN[k], ...o[k] } : o[k]; } // 봇 시험용
export const churnOn = () => !!BY_CHURN.on;
export const lifeMul = (s) => { const Y = BY_CHURN.yr, yr = Math.floor((s?.t || 0) / 12) + 1; return churnOn() && yr >= Y.from ? Math.max(Y.floor, 1 - Y.cut * (yr - Y.from + 1)) : 1; }; // 5년 차 ×0.95 … 10년 차부터 ×0.7
export const fWarn = () => BY_CHURN.fresh.grace + Math.max(1, BY_CHURN.fresh.warnAdd); // 경고 달(감소가 시작된 달)
export const fRed = () => BY_CHURN.fresh.grace + Math.max(BY_CHURN.fresh.warnAdd + 1, BY_CHURN.fresh.redAdd); // 빨간 글 · 장면 달
export const freshAge = (s) => { const B = s.buying; return B?.fresh == null ? 0 : Math.max(0, (s.t || 0) - B.fresh); }; // 마지막 새 아이템이 몇 달 전인가
export const freshMul = (s) => { if (!churnOn()) return 1; const F = BY_CHURN.fresh; return Math.max(F.floor, 1 - F.per * Math.max(0, freshAge(s) - F.grace)); }; // 모든 아이템 문의 배율
export const coldOf = (B, it, t) => churnOn() && (B.mode || 0) >= BY_CHURN.cold.from && (it.stock || 0) > 0 && trend(it) < BY_CHURN.cold.tr && !(t != null && B.coldT != null && t < B.coldT); // 식은 재고인가(t: 지금 달. 예전 저장은 coldT 까지 유예)
export const LV_N = ["", "소개형", "주문 대행형", "직접 매입형", "수입 유통사"];
export const REGS = [["biz", "사업자", "사업자로 등록한다"], ["sell", "판매", "온라인으로 팔 수 있게 판매 등록을 한다"], ["cus", "통관", "통관에 쓸 등록을 한다(처리에 한 달쯤)"]];
export const UPS = [["imp", "수입 신고", "정식으로 들여와 팔겠다고 신고한다(처리에 한 달쯤)"], ["wh", "창고", "작은 창고를 빌리고 선반을 넣는다"], ["cert", "인증", "내가 들여와 팔 물건의 인증을 받는다"]];
export const GATES = [["corp", "법인 등록", "통관·판매 등록 세 가지를 법인 이름으로 다시 한다(세 번 + 처리에 두 달쯤)"], ["cert", "제품 인증", "직접 들여와 팔 물건은 내가 인증을 책임진다"], ["wh", "창고·재고 자금", "큰 창고와 첫 물량"], ["deal", "공급 계약", "해외 브랜드와 국내 공급 계약(외국어·말빨)"]];
const CATS = ["문구", "캠핑", "오디오", "주방", "공구", "러닝"];
const NAMES = { 문구: ["만년필 잉크", "방안 노트", "황동 샤프", "6공 다이어리 속지", "수채 색연필", "가죽 필통"], 캠핑: ["티타늄 컵", "초경량 팩", "접이식 화로", "랜턴 유리 갓", "알루미늄 테이블"], 오디오: ["이어폰 케이블", "턴테이블 바늘", "진공관", "헤드폰 패드", "스피커 받침"], 주방: ["무쇠 팬", "드립 주전자", "제빵 틀", "칼갈이 숫돌", "법랑 냄비"], 공구: ["정밀 드라이버", "목공 끌", "가죽 바늘", "모형 니퍼", "수평계"], 러닝: ["트레일 양말", "러닝 조끼", "무릎 밴드", "헤드램프", "물통 벨트"] };
// ── 12-16 저녁 대표 결정 셋. 숫자 손잡이는 이 세 객체(와 defs.js BY_FEE_ITEMS)에 다 있다 ──
// 1) 판매비용(BY_FEE_ON): 수입을 떼기 전 값으로 적고, 뗀 몫을 '구매대행 판매비용'으로 나란히 적는다. 통장에 남는 돈과 이익(profitOf)은 예전 ×0.69 와 같다(표의 합이 0.31 일 때)
const K0 = 0.69; export const BY_FEE = { on: D.BY_FEE_ON, items: D.BY_FEE_ITEMS.items, label: D.BY_FEE_ITEMS.label };
if (ENV.BYFE) for (const [k, v] of Object.entries(JSON.parse(ENV.BYFE))) { const it = BY_FEE.items.find((x) => x.k === k); if (it) Object.assign(it, v); } // 봇 시험용: BYFE='{"mkt":{"ord":0.1}}'
export const feeCut = (kind) => Math.round(BY_FEE.items.reduce((a, x) => a + (x[kind] || 0), 0) * 1e4) / 1e4; // 그 갈래 수입에서 떼는 비율 합
export const kOf = (kind) => { if (!BY_FEE.on) return BY_BAL.k; const c = feeCut(kind); return c === 0.31 ? BY_BAL.k : BY_BAL.k * (1 - c) / K0; }; // 떼고 남는 몫(건당 배율·봇 손잡이 포함)
const feeOf = (kind, net) => { if (!BY_FEE.on) return 0; const c = feeCut(kind); return net > 0 ? net * c / (1 - c) : 0; }; // 남는 돈에서 거꾸로 센, 뗀 돈
export const feeRows = (F) => { const R = []; for (const x of BY_FEE.items) { let v = 0; for (const [kind, c] of Object.entries(F || {})) { const T = feeCut(kind); if (T > 0) v += c * (x[kind] || 0) / T; } if (v >= 0.05) R.push([x.n, Math.round(v * 10) / 10]); } return R; }; // { 갈래: 뗀 돈 } → [[이름, 금액]]
// 2) 신상 광고(BY_NEWAD_ON): 새 아이템은 석 달 동안 광고가 x 배로 듣는다. B.adN = '신상에만' 광고 단계(0~3): 한 번 켜 두면 새 아이템마다 석 달만 걸고 저절로 꺼진다. 값은 신상 하나에 광고비(BY_BAL.ad) × share
//   석 달이 끝나면 한 번 갈린다(hit): 잘 풀린 아이템은 내릴 때까지 문의 ×up. 확률 = p + (1 − 경쟁) × comp + 단계 × lv(석 달을 다 못 채우면 그만큼 깎음)
export const BY_NEWAD = { on: D.BY_NEWAD_ON, mo: 3, x: 1.5, share: 0.9, hit: { p: 0.3, comp: 0.3, lv: 0.06, up: 1.05 } };
if (ENV.BYNA) { const o = JSON.parse(ENV.BYNA); for (const k of Object.keys(o)) BY_NEWAD[k] = typeof o[k] === "object" ? { ...BY_NEWAD[k], ...o[k] } : o[k]; } // 봇 시험용
// 3) 고가 품목(BY_HI_ON): 아이템의 단가 배율 it.u(1 · 3 · 8). 누적 주문 from[u] 건(8 은 직접 매입형부터도)을 넘으면 후보 셋 중 하나가 p 확률로 고가가 된다. 그중 x8 확률로 ×8
//   t[u]: fee 건당 수수료 · dem 문의 · ovh 결제·포장 · loss 반품 한 건 손실 · ret 반품률 더하기 · disp 건당 파손·분쟁 확률(물건값 × dispL 을 물어 준다) · hold 면세 한도를 넘겨 통관이 한 달 더 걸릴 확률 · pm 재고 판매 마진 폭 · pack 재고 포장 · w 누적 실적으로 치는 건수
//   thin: 고를 때 여윳돈 물음 기준. 주문 대행형은 한 달 물건값 × mo, 직접 매입형부터는 한 번 매입 값 × lot 보다 가진 돈이 적으면 묻는다
export const BY_HI = { on: D.BY_HI_ON, from: { 3: 300, 8: 1000 }, p: 0.5, x8: 0.35, dispL: 0.5, duty: 0.18,
  t: { 3: { fee: 1.9, dem: 0.55, ovh: 1.4, loss: 2.2, ret: 0.015, disp: 0.01, hold: 0, pm: 0.7, pack: 2, w: 2 }, 8: { fee: 4.2, dem: 0.3, ovh: 2, loss: 5, ret: 0.03, disp: 0.02, hold: 0.2, pm: 0.62, pack: 4, w: 3 } }, thin: { mo: 2.5, lot: 2.5 } };
if (ENV.BYHIJ) { const o = JSON.parse(ENV.BYHIJ); for (const k of Object.keys(o)) if (k === "t") for (const u of Object.keys(o.t)) Object.assign(BY_HI.t[u], o.t[u]); else BY_HI[k] = typeof o[k] === "object" ? { ...BY_HI[k], ...o[k] } : o[k]; } // 봇 시험용
const HI1 = { fee: 1, dem: 1, ovh: 1, loss: 1, ret: 0, disp: 0, hold: 0, pm: 1, pack: 1, w: 1 };
export const uOf = (x) => (BY_HI.on ? x?.u || 1 : 1); // 아이템 · 견적 · 주문의 단가 배율(없으면 1)
export const hiOf = (x) => BY_HI.t[uOf(x)] || HI1;
// 고가 품목 이름과 한 줄 설명. ×3 은 물건값 14만 안팎, ×8 은 38만 안팎인 물건만 적는다(위 NAMES 의 싼 물건에는 배율이 붙지 않는다)
export const HI_ITEMS = {
  3: { 문구: [["금촉 만년필", "펜촉이 휘어 오면 못 쓴다"], ["송아지 가죽 다이어리", "색이 사진과 다르다는 말이 잦다"], ["황동 제도기 세트", "한 개만 빠져도 세트가 아니다"]], 캠핑: [["경량 침낭", "부피가 커서 배송비가 무섭다"], ["빈티지 랜턴", "유리가 먼저 깨진다"], ["티타늄 식기 세트", "가벼운데 값은 안 가볍다"]], 오디오: [["오픈형 헤드폰", "귀에 안 맞는다는 반품이 온다"], ["포노 앰프", "전압이 달라 변압기를 같이 묻는다"], ["턴테이블 카트리지", "바늘 끝은 눈으로 못 살핀다"]], 주방: [["주물 냄비", "무겁고, 떨어뜨리면 깨진다"], ["핸드 커피 그라인더", "날 정렬을 따지는 사람들이 산다"], ["구리 냄비", "안 닦으면 색이 변한다고 먼저 알린다"]], 공구: [["토크 렌치", "눈금이 틀리면 끝이다"], ["수제 대패", "대팻날은 사람마다 기준이 다르다"], ["조각칼 열두 자루 세트", "통관에서 한 번씩 열어 본다"]], 러닝: [["트레일 러닝화", "발볼 때문에 교환이 많다"], ["러닝 배낭", "몸통 치수를 꼭 다시 묻는다"], ["카본 트레킹 폴", "휘면 바로 부러진다"]] },
  8: { 문구: [["한정판 만년필", "번호가 새겨진 물건이라 바꿔 줄 것이 없다"], ["수동 타자기", "활자 하나만 걸려도 되돌아온다"]], 캠핑: [["4인용 돔 텐트", "펴 보고 나서 반품이 온다"], ["접이식 장작 난로", "상자가 무릎까지 온다"]], 오디오: [["벨트 드라이브 턴테이블", "흔들리면 축이 틀어진다"], ["진공관 앰프", "진공관은 따로 싸야 한다"], ["북셸프 스피커", "두 짝 중 한 짝이 찌그러져 온다"]], 주방: [["반자동 커피 머신", "전압과 플러그부터 확인한다"], ["스탠드 믹서", "10킬로그램이 넘는다"]], 공구: [["소형 목선반", "받는 사람이 혼자 못 든다"], ["레이저 수평기", "떨어지면 눈금이 어긋난다"]], 러닝: [["GPS 러닝 시계", "열어 본 뒤에는 되팔 수 없다"], ["러닝 유모차", "바퀴 하나가 빠져 온 적이 있다"]] },
};
const hiBase = (n) => String(n || "").replace(/ · 판본 \d+$/, "");
export const hiDesc = (it) => (uOf(it) > 1 ? (HI_ITEMS[uOf(it)]?.[it.cat] || []).find((x) => x[0] === hiBase(it.n))?.[1] || "" : "");
export const unitCost = (s, x) => orderCost(s) * uOf(x); // 그 아이템 한 건의 물건값(지금 환율)
export const qMin = (s) => { const q = s.buying.q || []; return orderCost(s) * (q.length ? Math.min(...q.map(uOf)) : 1); }; // 기다리는 견적 가운데 가장 싼 한 건
export const hiOpen = (B, u) => BY_HI.on && (B.mode || 0) >= 2 && ((B.done || 0) >= BY_HI.from[u] || (u === 8 && B.mode >= 3)); // 후보에 섞여 나오나
function hiRoll(s, r) { const B = s.buying; if (!hiOpen(B, 3) || !r.chance(BY_HI.p)) return null; return { i: r.int(0, 2), u: hiOpen(B, 8) && r.chance(BY_HI.x8) ? 8 : 3 }; } // 이번 후보 셋 가운데 고가로 나올 자리(닫혀 있으면 난수를 쓰지 않는다)
export const hiNeed = (s, it) => Math.round(s.buying.mode >= 3 ? lotOf(s, { ...it, age: Math.max(it.age, 3) }).cost : it.dem * reach(s) * (1 - it.comp * 0.5) * conv(s, it) * unitCost(s, it)); // 이 아이템이 한 달(직접 매입형부터는 한 번 매입)에 묶는 물건값
export const hiThin = (s, it) => { if (uOf(it) <= 1) return false; const B = s.buying, T = BY_HI.thin, need = hiNeed(s, it); return B.mode >= 3 ? (s.cash || 0) + (s.invest || 0) < need * T.lot : (s.cash || 0) + (B.wc || 0) < need * T.mo; }; // 고가를 고르기에 여윳돈이 얇은가
// 신상 광고 읽기
export const isNew = (B, it) => { const a = (B.mode || 0) >= 3 ? 0 : 1; return BY_NEWAD.on && (B.adN || 0) > 0 && (B.mode || 0) >= 2 && it.age >= a && it.age < a + BY_NEWAD.mo; }; // 광고가 크게 듣는 석 달인가(주문 대행형은 문의가 들어오는 다음 달부터 센다)
export const adLv = (B, it) => Math.max(B.ad || 0, it && isNew(B, it) ? B.adN || 0 : 0); // 그 아이템에 걸리는 광고 단계
export const adNewCost = (s, lv) => { const A = BY_BAL, B = s.buying; return Math.max(0, A.ad[lv ?? (B.adN || 0)] - A.ad[B.ad || 0]) * BY_NEWAD.share * pi(s); }; // 신상 하나에 한 달 드는 돈(늘 켜 둔 광고가 있으면 그만큼 뺀다)
const adTerm = (s, it) => { const B = s.buying, n = it && isNew(B, it); return BY_BAL.adX[n ? adLv(B, it) : B.ad || 0] * (n ? BY_NEWAD.x : 1) * (byHelp(s, "by_fee") ? BY_HFX.ad : 1); };
const pi = (s) => SYN.pi(s);
const emp = (s) => !(s.co?.quit || s.co?.fired);
const taxHelp = (s) => (helperPower(s, "tax") || 0) > 0; // 세무사 조력자: 정산 대조를 대신 봐 준다
// 11-28 2단계 조력자: 하세온(물류) · 민도하(마켓 수수료·광고) · 채지후(규격·판본). 그 사람이 조력자가 되면(rel.helper) 켜진다. 봇 시험용 BYHELP=1 은 셋 다 켠 상한
export const BY_HELP = { by_ship: "c138", by_fee: "c139", by_eye: "c140" };
export const BY_HFX = { ship: 0.5, fee: 1.04, ad: 1.25, spec: 1.3, cert: 0.15 }; // 두 달 걸리는 입금 몫 ×0.5 · 주문 수수료 ×1.04 · 광고 효과 ×1.25 · 규격 설명 쌓임 ×1.3 · 스승을 만났으면 제품 인증 판정 +15%p
if (ENV.BYH) Object.assign(BY_HFX, JSON.parse(ENV.BYH)); /* 봇 시험용 */
export const byHelp = (s, eff) => (ENV.BYHELP || s.rel?.[BY_HELP[eff]]?.helper ? 1 : 0);
export const helpName = (eff, def) => CHAR[BY_HELP[eff]]?.name || def;
export const helpers = (s) => Object.keys(BY_HELP).filter((k) => byHelp(s, k)); // 화면용: 지금 켜진 조력
const eyeX = (s) => (byHelp(s, "by_eye") ? BY_HFX.spec : 1);
export const mentorMet = (s) => !!s.ms?.met?.buying; // 스승 방영숙을 만났나
// 첫 손님 후보(기존 인물 여섯): 첫 주문을 넣는 날, 아는 사람이 있으면 그중에서, 없으면 아무나 한 명이 첫 손님이 된다
const FIRST = [["c055", "만년필 잉크와 방안 노트"], ["c123", "수업용 문구"], ["c105", "키보드 키캡"], ["c059", "필름과 캠핑 컵"], ["c124", "드립 주전자"], ["c072", "목공 끌"]];

// ── 읽기 도우미(화면·봇도 쓴다) ──
export const tied = (B) => (B.orders || []).reduce((a, o) => a + o.out, 0); // 묶인 돈
export const inflight = (B) => (B.orders || []).reduce((a, o) => a + (o.kind ? 0 : o.n), 0);
export const inqAll = (B) => (B.items || []).reduce((a, it) => a + (it.inq || 0), 0);
export const quoted = (B) => (B.q || []).reduce((a, q) => a + q.n, 0);
export const slots = (B) => BY_BAL.slots[clamp((B.mode || 1) - 1, 0, 3)];
export const staffCap = (B) => BY_BAL.staff.cap[clamp((B.mode || 1) - 1, 0, 3)];
export const careNeed = (B) => Math.ceil((B.staff || 0) / BY_BAL.staff.careEach);
export const csNeed = (B) => Math.max(0, Math.ceil((inflight(B) + (B.shipLast || 0) * 0.3) / csCap(B) - 0.001) - Math.floor((B.staff || 0) * BY_BAL.staff.cover / BY_BAL.capCs)); // 12-16 묶음 배송: 내가 한 번에 맡는 건수만 늘어난다
export const upStep = (B) => UPS.findIndex(([k]) => !B.up?.[k]);
// 12-16 여윳돈이 얇을 때 직접 매입 준비를 한 번 묻는다(조율 담당 지시 · 문턱 1,500건으로 낮춘 뒤 서둘러 들어간 판의 파산을 막는다). 여윳돈 = 통장 + 투자, 기준 = cash × 물가. 화면(buying_ui.js ask)만 묻고 엔진의 행동은 그대로다. '그래도 준비한다'로 신고를 넣으면 B.upOk = 1 → 다시 안 묻는다. 끄기: BYTHIN=0 · 기준 덮어쓰기: BYT='{"cash":6000}'
export const BY_THIN = { on: ENV.BYTHIN !== "0", cash: 6000 }; if (ENV.BYT) Object.assign(BY_THIN, JSON.parse(ENV.BYT)); // cash 6000: 경고를 듣는 봇 2회차 300판 파산 — 5000: 5.3% · 6000: 3.0% · 8000: 3.3%(끔·경고 무시 7.7%). 3% 이하인 가장 낮은 값
export const upThin = (s) => { const B = s.buying; return !!BY_THIN.on && !!B && B.mode === 2 && !B.upOk && B.upT == null && upStep(B) === 0 && (s.cash || 0) + (s.invest || 0) < BY_THIN.cash * pi(s); }; // 지금 준비를 누르면 물음이 뜨나
export function thinTest(s) { const B = s.buying, P = pi(s); if (!B || B.mode !== 2) return; B.done = Math.max(B.done || 0, BY_BAL.m3.need + 20); B.rating = Math.max(B.rating || 0, BY_BAL.m3.star + 0.2); B.up = { imp: false, wh: false, cert: false }; B.upT = null; B.upOk = 0; s.cash = Math.min(s.cash, Math.round(1400 * P)); s.invest = Math.min(s.invest || 0, Math.round(900 * P)); } // 시험 화면용(-bythin): 문턱은 넘었고 여윳돈이 얇은 주문 대행형
export const gateStep = (B) => GATES.findIndex(([k]) => !B.g?.[k]);
export const dealerCap = (s) => (BZ.on() ? BZ.dealerCap(s, emp(s)) : BY_BAL.m4.cap[emp(s) ? 0 : 1]); /* 12-17 사업형: 거래처 상한을 낮춰 후반 몰빵을 누른다 */
export const m3Prog = (B) => (BZ.on() ? BZ.m3Prog(B) : { cur: B.done || 0, need: BY_BAL.m3.need }); /* 12-17 직접 매입형 문턱(사업형: 넘긴 뒤에는 그 뒤 주문만 세고 절반) */
export const dealerSelf = (s) => DAY.selfDl(s, BY_BAL.m4.self); // 내가 직접 맡는 거래처(12-12 회사를 나오면 낮에 돌 수 있어 늘어난다)
export const dealerX = (s) => DAY.perX(s); // 거래처 한 곳 이익 배율(본업)
export const dayLine = (s) => DAY.line(s);
export const DAYX = DAY;
export function trend(it) { const a = it.age, L = it.life; return a < 3 ? 0.5 + a / 6 : a <= L - 6 ? 1 : a <= L ? 1 - 0.8 * (a - (L - 6)) / 6 : 0.2 * 0.85 ** (a - L); }
export const cats = (B) => [...new Set((B.items || []).map((it) => it.cat))];
export const specOf = (B, cat) => B.spec?.[cat] || 0;
export function reach(s, it) { const B = s.buying; return clamp(0.3 + B.posts / 30 + (B.rating - 4.2) * 0.4 + adTerm(s, it) + (SYN.on(s, "by_insta") ? 0.05 : 0), 0.15, 1.4) * mod(s, "byReach", 1); }
export function conv(s, it) { const B = s.buying; return clamp(0.5 + specOf(B, it.cat) / 250 + (B.deep || 0) * 0.04 - it.comp * 0.25 + (B.cutT > s.t ? 0.2 : 0) + (B.rating - 4.3) * 0.2 + mod(s, "byConv", 0), 0.2, 0.9); }
export function retRate(s, it) { const B = s.buying; return it.ret * (1 - 0.6 * specOf(B, it.cat) / 100) * (cats(B).length <= 1 ? 0.85 : 1) * (1 - 0.05 * (B.deep || 0)) * mod(s, "byRet", 1); }
export const squeeze = (s) => { const Q = BY_BAL.squeeze; return clamp(1 - Math.max(0, s.t - Q.from) / 12 * Q.perYear, Q.floor, 1); };
export const orderCost = (s) => BY_BAL.unit * pi(s) * s.buying.fx; // 지금 한 건을 넣는 데 나가는 돈
export function wcNeed(s) { const B = s.buying; return Math.round(Math.max(BY_BAL.wc0 * pi(s), Math.max(B.best3 || 0, ...(B.ordU || [])) * orderCost(s) * 1.9)); } // 권장 운전자금: 최근 석 달 최대 건수의 1.9배치(고가는 단가 배율만큼 쳐서 센다: B.ordU)
export function rsvNeed(s) { const B = s.buying; return Math.round(Math.max(10 * pi(s), (B.orders || []).reduce((a, o) => a + (o.kind ? 0 : o.n * hiOf(o).loss), 0) * 0.09 * BY_BAL.retLoss * pi(s) * 1.5)); }
export function demandOf(s, it) { const B = s.buying; return it.dem * trend(it) * reach(s, it) * (BY_NEWAD.on && it.adR === 1 ? BY_NEWAD.hit.up : 1) * (1 - it.comp * 0.5) * (B.zeroT > s.t ? 0.8 : 1) * (B.narrowT > s.t ? 0.6 : 1) * cpDem(it, B) * freshMul(s) * BZ.demF(s); } // 한 달 문의 수(11-30 따라잡힘: 판매자가 붙으면 줄어든다. 꺼져 있으면 ×1)
export const shipCap = (B) => (B.mode >= 3 ? BY_BAL.m3.self + (B.staff || 0) * BY_BAL.staff.ship : BY_BAL.m3.self);
export const lotMin = (it) => (uOf(it) > 1 ? 3 : 10); // 한 번에 들이는 가장 적은 수
export function lotOf(s, it) { const A = BY_BAL; const qty = Math.max(lotMin(it), Math.round(demandOf(s, it) * conv(s, it) * A.m3.mult * A.m3.lot)); const each = A.unit * uOf(it) * pi(s) * s.buying.fx * A.m3.buy * DAY.buyX(s); return { qty, each, cost: Math.round(qty * each) }; }
export const stockVal = (B) => (B.items || []).reduce((a, it) => a + (it.stock || 0) * (it.cost || 0) * (trend(it) > 0.3 ? 0.7 : 0.3) * cpPrice(it, B), 0);
export const colOf = (s, o) => (o.t === s.t ? 1 : o.due > s.t ? 2 : 3); // 보드 칸: 1 주문·통관 → 2 배송 → 3 확정·정산 대기

// 11-28 업의 이해도 효과(스위치 UND_ON). 숙련(300): 후보의 반품률·인증 위험이 범위가 아니라 정확한 숫자로 보인다(보이는 것만 바뀐다). 장인(1,000): 새 분야 첫 아이템의 규격 설명이 spec0 에서 시작
export const BY_UND = { spec0: 10 }; // 봇 900판: 5 · 10 · 15 모두 파이어율 차이가 ±2%p 안(잡음 수준). 가운데 값으로 둔다
if (ENV.BYU) Object.assign(BY_UND, JSON.parse(ENV.BYU)); // 봇 시험용
export const undFx = (s) => ({ on: UND.jobs().includes("buying"), v: UND.score(s, "buying"), see: UND.at(s, "buying", UND.TH.숙련), entry: UND.at(s, "buying", UND.TH.장인) });
// 화면에 보여 줄 숫자(범위). it.see(흐리게 본 값)는 그대로 두고, 숙련부터 반품률·인증 위험만 정확한 값으로 바꿔 돌려준다
export function seeOf(s, it) {
  const v = it.see || { mg: [it.mg, it.mg], comp: [it.comp, it.comp], ret: [it.ret, it.ret], cert: [it.cert, it.cert], life: [it.life, it.life] };
  const und = !!it.see && UND.at(s, "buying", UND.TH.숙련), eye = !!it.see && !!byHelp(s, "by_eye"); // 11-28 채지후가 조력자면 유행 수명이 정확히 보인다(이해도 효과와 겹치지 않는 칸)
  return und || eye ? { ...v, ...(und ? { ret: [it.ret, it.ret], cert: [it.cert, it.cert], und: true } : {}), ...(eye ? { life: [it.life, it.life], eye: true } : {}) } : v;
}
export const newCat = (s, it) => !cats(s.buying).includes(it.cat) && (s.buying.spec?.[it.cat] || 0) < BY_UND.spec0; // 처음 들어가는 분야인가(장인 효과가 붙는 자리)

// ── 11-30 따라잡힘(스위치 D.BY_COPY_ON, 기본 끔). 꺼져 있으면 아래 함수는 모두 1 · 0 을 돌려주고 난수도 쓰지 않는다 ──
// 잘 팔리는 아이템(한 달 hot 건 이상이 두 달 넘게)에 같은 물건을 파는 판매자(it.cp)가 달마다 붙는다. 판매자가 늘수록 주문 수수료·재고 판매값·문의가 깎인다.
// 내버려 두면 열 달 안팎에 레드오션(판매자 red 명). 늦추는 길: 새 아이템으로 갈아타기 · 규격 설명이 쌓인 분야 · 분야 좁히기 · 인증(직접 매입·제품 인증) · 공급 계약(수입 유통사) · 장면에서 차별화.
// 선배가 넘겨준 아이템 · 단종품 사냥꾼 길이 열린 판은 더 천천히 붙는다. 예전 저장(cp 없음)은 0명 = 신선으로 읽는다.
export const BY_COPY = { hot: 5, need: 2, rate: 0.75, fee: 0.13, feeLo: 0.12, price: 0.055, priceLo: 0.5, dem: 0.04, demLo: 0.6, warn: 6, red: 8, gift: 0.4, hunt: 0.7, def: 0.8, leave: 0.4, cand: 0.4, m3def: 0.3, cdef: 0.3, m4def: 0.8, m3p: 0.15, m4p: 0, dcX: 1, dcMin: 30, dcDc: 50, dcDc3: 108, dcDc4: 122 }; // 12-01 2차: dcDc4(122)는 쓰이지 않음 — 수입 유통사에서는 따라잡힘 장면이 뜨지 않는다(지우지 않고 둔다. 시험 주소로 장면을 억지로 띄울 때만 읽힌다) // 12-01 직접 구성 짜기 기준을 단계별로: 직접 매입형 108 · 수입 유통사 122(봇 가운데 글쓰기 105 · 119에서 성공 약 42%) // 11-30 m3p 0.4 → 0.15(차별화 둘로 나눈 뒤 본업화 21.0 → 23.8%, 봇 600판). 11-30 차별화 둘로: dcX 돈 들여 차별화 비용 = 이 아이템이 지난 석 달 번 마진 × dcX(바닥 dcMin × 물가) · dcDc 직접 구성 짜기 글쓰기 판정 기준(예전 60) // 11-30 봇 600판씩 맞춘 값(2회차, 부업만 20 → 13% · 본업화 29 → 25%). m3def 직접 매입 인증 · cdef 제품 인증 · m4def 공급 계약(수입 유통사)이 붙는 속도를 줄이는 몫. m3p · m4p 직접 매입형 · 수입 유통사에서 판매자 한 명이 깎는 몫의 배율(재고를 쥐고 인증·계약으로 버틴다)
if (ENV.BYC) Object.assign(BY_COPY, JSON.parse(ENV.BYC)); // 봇 시험용
export const copyOn = () => !!D.BY_COPY_ON;
export const sellers = (it) => (copyOn() ? Math.floor(it.cp || 0) : 0); // 따라 들어온 판매자 수(나는 빼고)
const cpEff = (it, B) => (it.cp || 0) * ((B?.mode || 0) >= 4 ? BY_COPY.m4p : B?.mode === 3 ? BY_COPY.m3p : 1); // 깎이는 세기 = 판매자 수 × 단계 배율
export const cpFee = (it, B) => (copyOn() ? clamp(1 - BY_COPY.fee * cpEff(it, B), BY_COPY.feeLo, 1) : 1); // 주문 수수료 배율
export const cpPrice = (it, B) => (copyOn() ? clamp(1 - BY_COPY.price * cpEff(it, B), BY_COPY.priceLo, 1) : 1); // 재고 판매값 배율
export const cpDem = (it, B) => (copyOn() ? clamp(1 - BY_COPY.dem * cpEff(it, B), BY_COPY.demLo, 1) : 1); // 문의 배율
export const cpState = (it) => { const n = sellers(it); return n >= BY_COPY.red ? 2 : n >= 2 ? 1 : 0; }; // 0 신선 · 1 따라붙는 중 · 2 레드오션
export const CP_N = ["경쟁 없음", "따라붙는 중", "레드오션"];
export function cpDrop3(it, B) { const h = it.cpH || []; if (!h.length) return 0; return Math.round((cpFee(it, B) / h[0] - 1) * 100); } // 마진(수수료 배율)이 석 달 전보다 몇 % 변했나
export function cpDef(s, it) { // 따라 하기 어려운 정도(0~def): 붙는 속도를 그만큼 줄인다
  const B = s.buying; let d = (specOf(B, it.cat) / 100) * 0.3 + (B.deep || 0) * 0.05 + (B.mode >= 3 && B.up?.cert ? BY_COPY.m3def : 0) + (B.g?.cert ? BY_COPY.cdef : 0) + (B.mode >= 4 ? BY_COPY.m4def : 0) + (it.difT > s.t ? 0.35 : 0);
  return clamp(d, 0, BY_COPY.def);
}
const huntOpen = (s) => s.h2?.p?.by_hunt?.open !== undefined;
function copyMonth(s, r, notes, scenes) { // 달 끝: 이번 달 판매량으로 '잘 팔림' 줄을 세고, 판매자를 붙이고, 석 달 마진 기록을 남긴다
  const B = s.buying, C = BY_COPY;
  for (const it of B.items) {
    const mv = (it.mv || 0) / hiOf(it).dem; it.mv = 0; /* 12-16 고가 품목은 원래 주문 수가 적다: 그 품목 기준으로 잘 팔린 만큼 친다 */ it.pfH = [...(it.pfH || []), Math.round((it.pf || 0) * 10) / 10].slice(-3); it.pf = 0; // 11-30 이 아이템이 달마다 번 마진(돈 들여 차별화 비용)
    it.hot = mv >= C.hot ? (it.hot || 0) + 1 : Math.max(0, (it.hot || 0) - 1);
    if (B.mode >= 2 && (it.hot || 0) >= C.need) {
      const before = sellers(it), add = C.rate * (0.6 + it.comp) * Math.min(1.5, 0.5 + mv / 30) * (it.from ? C.gift : 1) * (huntOpen(s) ? C.hunt : 1) * (1 - cpDef(s, it)) * r.range(0.7, 1.3);
      it.cp = (it.cp || 0) + add; const n = sellers(it);
      if (n >= 1 && before < 1) notes.push(`구매대행: ${jo(it.n, "을", "를")} 따라 파는 곳이 생겼어요.`);
      if (n >= C.warn && !it.cpW && B.mode >= 4) it.cpW = 1; // 12-01 대표 결정: 수입 유통사(m4p 0)는 판매자가 마진을 못 깎으니 따라잡힘 장면을 띄우지 않는다
      else if (n >= C.warn && !it.cpW && (B.cpSc || 0) >= 2) { it.cpW = 1; B.cpSc = (B.cpSc || 0) + 1; const d = Math.max(0, -cpDrop3(it, B)), has = (B.cands || []).length; if (!has) genCands(s, r); notes.push(`구매대행: ${jo(it.n, "을", "를")} 파는 곳이 ${n + 1}곳${d ? `, 마진 −${d}%` : ""}. ${has ? "후보 목록에서 갈아탈 아이템을 골라요." : "새 후보 셋을 찾아 뒀어요(아이템에서 골라요)."}`); } // 12-01 대표 결정: 한 판 세 번째 따라잡힘부터는 장면 대신 알림 한 줄 + 장면의 추천(0번 "다음 아이템을 찾는다")과 같은 결과. B.cpSc = 이 판 따라잡힘 횟수(새 저장 항목, 없으면 0)
      else if (n >= C.warn && !it.cpW) { it.cpW = 1; B.cpSc = (B.cpSc || 0) + 1; if (!scenes.some((x) => x.kind === "event")) { s._byEv = { id: "copy", it: it.id }; scenes.push(copyScene(s, it)); } else { const d = Math.max(0, -cpDrop3(it, B)); notes.push(`구매대행: ${jo(it.n, "을", "를")} 파는 곳이 ${n + 1}곳이 됐어요. ${d ? `마진이 ${d}% 줄었어요. 갈아탈 때예요.` : "아직 마진은 그대로예요."}`); } } // 12-01 조사 · 마진이 안 줄었으면 "−0%" 대신
      if (n >= C.red && before < C.red) { notes.push(`구매대행: ${jo(it.n, "은", "는")} 레드오션이에요. ${cpFee(it, B) < 0.999 ? "팔아도 거의 남지 않아요." : "지금 방식에서는 마진이 그대로예요."}`); B.cpRed = [(B.cpRed?.[0] || 0) + it.age, (B.cpRed?.[1] || 0) + 1]; }
    } else if (trend(it) < C.leave && (it.cp || 0) > 0) it.cp *= 0.9; // 유행이 식으면 따라온 판매자도 빠진다
    it.cpH = [...(it.cpH || []), cpFee(it, B)].slice(-4); // 석 달 전 비교용(지금 포함 4칸)
  }
}
export const copyDc = (B) => ((B?.mode || 0) >= 4 ? BY_COPY.dcDc4 : (B?.mode || 0) >= 3 ? BY_COPY.dcDc3 : BY_COPY.dcDc); // 12-01 단계별 판정 기준
export function copyCost(s, it) { const v = (it.pfH || []).slice(-3).reduce((a, b) => a + b, 0); return Math.max(Math.round(BY_COPY.dcMin * pi(s)), Math.round(v * BY_COPY.dcX)); } // 돈 들여 차별화 비용: 지난 석 달 이 아이템이 번 마진(바닥 dcMin)
const CP_OPEN = [ // 12-01 "파는 곳이 N곳" 첫 문장 넷(아이템 번호로 고른다)
  (nm, n) => `${jo(nm, "을", "를")} 검색했다. 같은 사진, 같은 설명, 나보다 싼 값이 ${n}줄 떴다. 내 설명을 그대로 옮긴 곳도 있다.`,
  (nm, n) => `단골이 링크를 보냈다. "여기가 더 싸던데요?" ${nm}, 내 상세 설명 사진 그대로다. 같은 물건을 파는 곳이 ${n}곳 더 있다.`,
  (nm, n) => `${nm} 문의가 뚝 끊긴 주였다. 찾아보니 비교 글 아래 댓글마다 다른 상점 주소가 달려 있다. 따라 들어온 곳이 ${n}곳.`,
  (nm, n) => `${nm} 상세 페이지의 치수표 오타까지 똑같은 곳을 찾았다. 그런 곳이 ${n}곳이다. 값은 다들 나보다 몇천 원 싸다.`,
];
export function copyScene(s, it) {
  const n = sellers(it), cost = copyCost(s, it); s._byEv = { id: "copy", it: it.id, cost }; // 11-30 차별화를 둘로: 돈 들여(확실) · 직접 구성 짜기(글쓰기 판정)
  const d = Math.max(0, -cpDrop3(it, s.buying)), k = (parseInt(String(it.id).slice(1), 10) || 0) % CP_OPEN.length; // 12-01 한 판에 열 번 넘게 뜨는 장면이라 첫 문장을 아이템마다 바꾼다(난수를 쓰지 않는다)
  return { kind: "event", tag: "구매대행", best: [0], title: `파는 곳이 ${n + 1}곳`, text: `${CP_OPEN[k](it.n, n)} ${d ? `마진은 석 달 사이 ${d}% 줄었다.` : "마진은 아직 그대로지만, 따라오는 속도가 빠르다."} 이 아이템이 석 달 동안 남긴 돈은 ${won(Math.round((it.pfH || []).slice(-3).reduce((a, b) => a + b, 0)))}.`, onChoose: "by_ev",
    choices: [{ t: "다음 아이템을 찾는다", eff: {}, text: "해외 상점 목록을 처음부터 다시 열었다. 아직 아무도 안 파는 물건이 어딘가 있다." },
      { t: `돈 들여 차별화한다 (−${won(cost)})`, cost, eff: {}, text: "전문 촬영과 치수 실측표를 맡기고, 함께 쓰는 소모품을 한 상자로 묶었다. 따라 하려면 같은 돈을 써야 한다." },
      { t: "직접 구성을 짠다", check: { stat: "write", dc: copyDc(s.buying) }, ok: { text: "판본별 치수표와 함께 쓰는 소모품을 한 상자로 묶었다. 베껴 가기 어려운 설명이 됐다.", eff: { ap: -1 } }, ng: { text: "설명을 고쳐 올렸다. 다음 날 그대로 옮긴 글이 두 개 올라왔다.", eff: { ap: -1, mental: -2 } } },
      { t: "그냥 둔다", eff: {}, text: "다들 곧 지칠 거라고 생각했다." }] };
}
// ── 11-30 보드 두 가지(스위치 D.BY_STAGE_ON, 기본 끔): 시작 보드(소개형 · 주문 대행형) → 커진 보드(직접 매입형부터). 난수를 쓰지 않는다 ──
// B.stg = { sg 지금까지 오른 판(1·2), sn 해금 장면을 본 판 }. 예전 저장은 처음 읽을 때 지금 판으로 맞춰 해금 장면이 몰리지 않는다
export const STG_ON = () => !!D.BY_STAGE_ON;
const STG_U = { t: "창고에 첫 상자가 들어왔다. 이제 대신 사 주는 사람이 아니라 들여와 파는 사람이다.", L: [["재고 매입", "아이템을 두 달 반 치 들여와 팔아요. 유행이 식으면 안 팔려요"], ["본업화 관문", "관문 넷을 풀면 수입 유통사가 돼요"], ["커진 보드", "맨 위 요약 한 줄, 카드는 눌러서 펼쳐요"]] };
export const STG_LOCKS = STG_U.L.map((x) => x[0]);
export function stageOf(s) {
  const B = s.buying; if (!B) return 1; const g = B.mode >= 3 ? 2 : 1; if (!D.BY_STAGE_ON) return g;
  if (!B.stg) B.stg = { sg: g, sn: g }; else if (g > B.stg.sg) B.stg.sg = g;
  return B.stg.sg;
}
function stageTick(s, notes, scenes) {
  if (!D.BY_STAGE_ON || !s.buying) return; const g = stageOf(s), T = s.buying.stg;
  if ((T.sn || 1) >= g) return; T.sn = g;
  const title = `3단계 · ${LV_N[3]} 해금`, L = STG_U.L;
  notes.push(`구매대행 3단계 「${LV_N[3]}」 해금: ${L.map((x) => x[0]).join(" · ")}`);
  if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title, text: STG_U.t + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "dealing", once: "big", unl: { title, L: L.map((x) => [x[0], x[1]]) }, mergeCine: "by_shop", byUnlock: 3, choices: [{ t: "확인", eff: {}, text: "" }] });
}
export function stageTest(s, g, unlock) { // 시험 화면용(-byst3 · -byul): 그 판까지 본 것으로, unlock 이면 해금 장면을 돌려준다
  if (!D.BY_STAGE_ON || !s.buying) return null; s.buying.stg = { sg: g, sn: unlock ? 1 : g }; if (!unlock) return null; const sc = []; stageTick(s, [], sc); return sc[0] || null;
}
// 12-16 작은 단계 해금(단골 주문서 · 묶음 배송): 문턱을 넘은 달 끝에 한 번. 한 달에 하나씩. 장면은 보드 단계 스위치가 켜져 있을 때만(꺼져 있으면 알림 한 줄). 난수를 쓰지 않는다
const SUB_U = {
  re: { n: "단골 주문서", log: "단골 주문서를 만들었다.", t: "주문 표에 같은 이름이 세 번째 올라왔다. 이번에는 견적을 묻지 않고 지난번과 같은 것으로 달라고 했다. 단골 이름만 따로 적는 주문서를 만들었다.", d: () => `지난달 넣은 주문의 ${Math.round(BY_SUB.re.rate * 100)}%만큼이 단골 몫이에요. 견적 없이 바로 확정으로 들어와요` },
  bx: { n: "묶음 배송", log: "묶음 배송을 시작했다.", t: "주문 표가 한 화면을 넘겼다. 물류센터가 같은 날 들어온 상자를 한 번에 묶어 보내 주기로 했다. 통관 번호를 맞추는 줄은 그대로인데 송장은 절반이 됐다.", d: () => `주문 한 번에 넣는 건수 ×${BY_SUB.bx.cap} · 배송 안내 한 번이 맡는 건수 ×${BY_SUB.bx.cs}` },
};
export const SUB_N = Object.fromEntries(SUB_K.map((k) => [k, SUB_U[k].n]));
function subScene(k) { const U = SUB_U[k], title = `${U.n} 해금`, L = [[U.n, U.d()]]; return { kind: "story", tag: "해금", title, text: U.t + "\n\n" + `🔓 ${L[0][0]}: ${L[0][1]}`, bg: "online", once: "big", unl: { title, L }, mergeCine: "by_m40", byUnlock: k, choices: [{ t: "확인", eff: {}, text: "" }] }; } // mergeCine: 같은 달 화보 '월 40건'이 뜨면 그 화보에 합친다(core.js mergeUnlock)
function subTick(s, notes, scenes) {
  const B = s.buying; if (!BY_SUB.on || !B || B.mode < 2) return; const T = subOf(B);
  const k = SUB_K.find((x) => T[x] == null && (B.done || 0) >= BY_SUB[x].need); if (!k) return;
  T[k] = s.t; const U = SUB_U[k]; notes.push(`구매대행 「${U.n}」 해금: ${U.d()}`); log(s, `구매대행: ${U.log}`, "work");
  if (scenes && D.BY_STAGE_ON) pushUnl(scenes, subScene(k));
}
const uTag = (it) => (uOf(it) > 1 ? { u: uOf(it) } : {});
function reIn(s) { // 단골 주문서: 지난달 주문의 rate 만큼, 문의가 있는 아이템에서(마진 좋은 것부터) 견적 없이 확정으로
  const B = s.buying; B.reN = 0; if (!subHas(B, "re")) return 0;
  const H = B.ordH || []; let left = Math.round((H[H.length - 1] || 0) * BY_SUB.re.rate);
  for (const it of B.items.slice().sort((a, b) => b.mg * hiOf(b).fee - a.mg * hiOf(a).fee)) { if (left <= 0) break; if (it.stock > 0) continue; const n = Math.min(it.inq || 0, left); if (n <= 0) continue; it.inq -= n; left -= n; B.reN += n; B.q.push({ it: it.id, n, fxq: B.fx, t: s.t, re: 1, ...uTag(it) }); }
  B.reAll = (B.reAll || 0) + B.reN; return B.reN;
}
export function subTest(s, n, unlock) { // 시험 화면용(-bysub1 · -bysub2, -byul 을 붙이면 해금 장면부터): 그 해금이 막 열린 주문 대행형
  const B = s.buying; if (!BY_SUB.on || !B) return null; const k = SUB_K[clamp(n, 1, SUB_K.length) - 1];
  B.done = Math.max(B.done || 0, BY_SUB[k].need + 12); B.sub = {}; for (const x of SUB_K) { if (x === k) break; B.sub[x] = s.t - 14; } B.sub[k] = s.t;
  B.ordH = [18, 21, 22]; B.q = B.q.filter((q) => !q.re); const it0 = B.items.find((x) => !(x.stock > 0)); if (it0 && inqAll(B) < 16) it0.inq = 16; reIn(s); return unlock ? subScene(k) : null; // 시험 꼴: 문의가 모자라면 채워서 단골 주문이 보이게
}
function copyPickOut(B) { return B.items.slice().sort((a, b) => trend(a) * cpFee(a, B) - trend(b) * cpFee(b, B) || (a.stock || 0) - (b.stock || 0))[0]; } // 갈아탈 때 내리는 아이템: 가장 식었거나 따라잡힌 것
function mkItem(s, r, cat, u = 1) { // u: 단가 배율(고가 품목). 1 이면 난수 차례가 예전과 같다
  const B = s.buying, A = BY_BAL, mg = 0.7 + 0.7 * r.range(0, 1);
  const CH = churnOn() ? BY_CHURN : null, LF = CH ? CH.life : A.life; // 12-06 유행이 빨리 바뀐다(BY_CHURN)
  let comp = r.range(0.1, 0.7), ret = r.range(0.03, 0.1), cert = r.chance(0.2) ? r.range(0.08, 0.2) : r.range(0, 0.04), life = r.int(LF[0], LF[1]);
  if (mg > 1.1) { const f = r.int(0, 3); if (f === 0) comp = r.range(0.65, 0.9); else if (f === 1) ret = r.range(0.11, 0.17); else if (f === 2) cert = r.range(0.12, 0.25); else life = CH ? r.int(CH.short[0], CH.short[1]) : r.int(10, 14); } // 마진이 좋은 물건에는 흠이 하나 있다
  if (CH) life = Math.max(CH.min, Math.round(life * lifeMul(s))); // 해가 갈수록 유행이 짧아진다
  const H = u > 1 ? BY_HI.t[u] : HI1; ret = clamp(ret + H.ret, 0, 0.2);
  const e = clamp(0.55 - (s.st.num || 0) / 200, 0.04, 0.5); // 숫자가 낮을수록 흐리게 보인다
  const rng = (v, lo, hi) => { const w = (hi - lo) * e, a = r.range(0, 1); return [clamp(v - w * a, lo, hi), clamp(v + w * (1 - a), lo, hi)]; };
  return { id: "I" + (++B.seq), n: u > 1 ? r.pick(HI_ITEMS[u][cat])[0] : r.pick(NAMES[cat]), cat, mg, comp, ret, cert, life, dem: u > 1 ? Math.round(r.int(A.dem[0], A.dem[1]) * H.dem) : r.int(A.dem[0], A.dem[1]), ...(u > 1 ? { u } : {}), age: 0, inq: 0, stock: 0, cost: 0,
    see: { mg: rng(mg, 0.7, 1.4), comp: rng(comp, 0, 1), ret: rng(ret, 0, 0.2), cert: rng(cert, 0, 0.25), life: CH ? rng(life, CH.see[0], CH.see[1]) : rng(life, 10, 36) } };
}
const UND_NOTE = [[300, "이제 아이템을 찾을 때 반품률과 인증 위험이 범위가 아니라 정확한 숫자로 보여요."], [1000, "새 분야에 들어갈 때 규격 설명이 0이 아니라 10에서 시작해요."]];
function genCands(s, r) { const B = s.buying, own = cats(B), L = [], keep = (B.cands || []).filter((x) => x.help).slice(0, 1); /* 12-06 QA: 직원이 찾아 온 후보는 남긴다(합쳐서 4개) */ const pool = r.shuffle(CATS.slice()), HR = hiRoll(s, r); for (let i = 0; i < 3; i++) { const cat = own.length && i < 2 ? own[i % own.length] : pool[i], u = HR && HR.i === i ? HR.u : 1; let it = mkItem(s, r, cat, u), g = 0; const dup = (x) => L.some((y) => y.n === x.n) || keep.some((y) => y.n === x.n) || B.items.some((y) => y.n === x.n); while (dup(it) && g++ < 6) it = mkItem(s, r, cat, u); if (dup(it)) { let v = 2; const base = it.n; while (dup(it) && v < 9) it.n = `${base} · 판본 ${v++}`; } /* 12-01 같은 이름 아이템이 둘 뜨던 것: 이름 뒤에 판본을 붙인다(난수·분야는 그대로라 결과가 바뀌지 않는다) */ if (copyOn()) it.cp = r.chance(BY_COPY.cand) ? 0 : r.int(1, it.mg > 1.1 ? 5 : 3); /* 11-30 따라잡힘: 이미 파는 곳이 있는 후보 */ L.push(it); } B.cands = [...L, ...keep]; }
function oneCand(s, r) { const B = s.buying, own = cats(B), cat = own.length ? own[r.int(0, own.length - 1)] : r.pick(CATS); let it = mkItem(s, r, cat), g = 0; const dup = (x) => (B.cands || []).some((y) => y.n === x.n) || B.items.some((y) => y.n === x.n); while (dup(it) && g++ < 6) it = mkItem(s, r, cat); if (dup(it)) { let v = 2; const base = it.n; while (dup(it) && v < 9) it.n = `${base} · 판본 ${v++}`; } if (copyOn()) it.cp = r.chance(BY_COPY.cand) ? 0 : r.int(1, it.mg > 1.1 ? 5 : 3); it.help = 1; return it; } // 12-06 직원 발굴 보조: 내 분야에서 후보 하나(help 표시: 아이템 찾기에도 남는다)
function goodCand(s, r) { const B = s.buying; if ((B.cands || []).length >= 4) return false; const it = oneCand(s, r); it.mg = Math.max(it.mg, 1.05); it.comp = Math.min(it.comp, 0.3); it.cert = Math.min(it.cert, 0.03); it.cp = 0; it.see = { mg: [it.mg, it.mg], comp: [it.comp, it.comp], ret: [it.ret, it.ret], cert: [it.cert, it.cert], life: [it.life, it.life] }; B.cands = [...(B.cands || []), it]; return true; } // 12-12 낮에 간 박람회: 아직 아무도 안 파는 좋은 후보 하나(직접 봐서 숫자가 정확하다)
const freshNow = (s) => { const B = s.buying; B.fresh = s.t; B.frW = 0; }; // 12-06 새 아이템을 들였다: 신선도 회복
function addSpec(B, v) { const C = cats(B); for (const c of C) B.spec[c] = clamp((B.spec[c] || 0) + v / C.length, 0, 100); }
function star(B, v) { B.rating = clamp(B.rating + v, 3.0, 5); }
function payLoss(s, amt) { // 환불·손실: 준비금 → 운전자금 → 현금 차례로. 현금까지 가면 '늦은 환불'
  const B = s.buying; let left = amt, late = false; const a = Math.min(B.rsv, left); B.rsv -= a; left -= a; const b = Math.min(B.wc, left); B.wc -= b; left -= b; if (left > 0.5) { s.cash -= left; late = true; } return late;
}
function scrap(s, it) { const B = s.buying, v = Math.round((it.stock || 0) * (it.cost || 0)); if (v > 0) { addMoney(s, "exp", "구매대행 비용", v); B.mCost = (B.mCost || 0) + v; } it.stock = 0; it.gray = false; return v; } // 버리는 재고: 값은 살 때 이미 나갔으니 현금은 그대로, 장부에만 손실로 적는다
function revoke(s, why) { const B = s.buying; B.mode = 1; B.regN = 0; B.regT = null; B.q = []; B.revoked = (B.revoked || 0) + 1; if (B.dep) { s.cash += B.dep; B.dep = 0; } B.up = { imp: false, wh: false, cert: false }; B.upT = null; for (const it of B.items) { it.inq = 0; if (it.gray) scrap(s, it); } log(s, `구매대행 등록을 잃었다. ${why}`, "work"); } // 준비하던 창고 보증금은 돌려받는다(넣을 때처럼 장부에는 안 적는다)
export const HALT_MO = 3;
function punish(s, why) { // 걸렸을 때: 주문 대행형까지는 등록을 잃고 소개형으로. 직접 매입형부터는 방식·관문은 그대로 두고 석 달 판매 정지(true = 등록을 잃음)
  const B = s.buying; if (B.mode <= 2) { revoke(s, why); return true; }
  B.haltT = Math.max(B.haltT || 0, s.t + HALT_MO); B.halted = (B.halted || 0) + 1; B.q = []; for (const it of B.items) { it.inq = 0; if (it.gray) scrap(s, it); } log(s, `구매대행 판매가 석 달 멈췄다. ${why}`, "work"); return false;
}
function toMode2(s) { const B = s.buying; if (B.mode === 1 && B.regN >= 3 && B.regT == null && B.wc + tied(B) >= BY_BAL.wc0 * pi(s) - 0.5) { B.mode = 2; log(s, "구매대행: 주문 대행을 시작했다.", "work"); return true; } return false; }

// ── 12-06 아이템 회전(BY_CHURN): 장면 셋 · 달 처리 ──
const chOk = (s, scenes) => !scenes.some((x) => x.kind === "event") && s.t - (s.buying.chT ?? -99) >= BY_CHURN.sc.gap; // 장면을 띄워도 되나(다른 사건이 없고, 지난 회전 장면에서 쉬는 달이 지났다)
const CH_TURN = [ // 유행이 꺾였다(아이템 번호로 고른다)
  (nm) => `${nm} 문의 알림이 사흘째 조용하다. 비교 글 조회수는 지난달의 반이다. 검색창에 넣어 보니 연관 검색어 맨 위가 다른 물건으로 바뀌어 있다.`,
  (nm) => `단골이 묻는다. "요즘은 다들 다른 거 쓰던데요?" 링크를 눌러 보니 ${nm} 자리를 새 물건이 차지했다. 유행은 공지 없이 바뀐다.`,
  (nm) => `${nm} 후기 게시판에 새 글이 한 달째 없다. 같은 사람들이 이제는 다른 물건 사진을 올린다. 반년 전에는 여기가 제일 뜨거웠다.`,
];
const CH_GONE = [ // 단골이 다른 가게로(신선도 red 달)
  (m) => `단골 목록을 내려 봤다. 매달 들르던 아이디 몇이 ${m}달째 안 보인다. 찾아보니 신상품을 매주 올리는 가게에 후기를 남기고 있다.`,
  (m) => `"새로 들어온 거 없어요?" 같은 질문이 세 번 왔다. 마지막 새 상품이 ${m}달 전이다. 넷째 사람은 묻지 않고 떠났다.`,
];
const CH_DUMP = [ // 떨이 판매
  (nm, n) => `창고 구석에 ${nm} 상자가 ${n}개 쌓여 있다. 유행이 지나니 정가로는 아무도 안 산다. 들인 값만 생각하면 손이 안 나간다.`,
  (nm, n) => `${nm} 재고 ${n}개. 매달 상자 모서리가 조금씩 눌린다. 비슷한 가게들이 벌써 반값 떨이를 걸었다.`,
];
const ixOf = (id) => (parseInt(String(id).replace(/\D/g, ""), 10) || 0);
function churnTurn(s, it, notes, scenes) { // 유행이 20% 아래로 떨어진 달: 장면(쉬는 달이면 알림 한 줄)
  const B = s.buying; if (B.mode < 2 || !chOk(s, scenes)) return false;
  B.chT = s.t; s._byEv = { id: "turn", it: it.id };
  scenes.push({ kind: "event", tag: "구매대행", title: "유행이 꺾였다", text: CH_TURN[ixOf(it.id) % CH_TURN.length](it.n), onChoose: "by_ev", choices: [
    { t: "오늘 밤 다음 아이템을 찾는다", eff: {}, text: "샘플 링크 열두 개를 열어 놓고 새벽까지 비교했다. 셋이 남았다." },
    { t: "남은 문의만 받는다", eff: {}, text: "새 상품 없이 한 달을 더 갔다. 문의는 하루 한 건으로 줄었다." },
    ...(B.mode >= 3 ? [{ t: "단골에게 마지막 입고 공지를 보낸다", eff: {}, text: "\"이번이 마지막 입고예요.\" 공지에 단골 몇이 서둘러 주문을 넣었다." }] : [])] }); // 12-06 QA: 재고가 있는 직접 매입형부터
  return true;
}
function churnMonth(s, r, notes, scenes) {
  const B = s.buying, CH = BY_CHURN, F = CH.fresh;
  // 본업일 때 평일 업로드·라이브(fullprep 온라인 묶음 liveI 번)를 쓴 달: 신선도 카운트 −live 달
  const L = s.fp?.last?.buying; if (L && L.t === s.t && L.i === F.liveI && B.frL !== s.t && B.fresh != null) { B.frL = s.t; B.fresh = Math.min(s.t, B.fresh + F.live); notes.push("구매대행: 평일 라이브에서 소개한 물건이 새 상품처럼 읽혔어요(신선도 +1달)."); }
  // 식은 재고: 달마다 per 만큼 떨이로 빠진다. 처음 식은 달에는 떨이 장면
  for (const it of B.items) { if (!coldOf(B, it, s.t)) continue;
    if (!it.dump && chOk(s, scenes)) { it.dump = 1; B.chT = s.t; s._byEv = { id: "dump", it: it.id }; const v = Math.round(it.stock * (it.cost || 0)), back = Math.round(v * 0.4);
      scenes.push({ kind: "event", tag: "구매대행", title: "떨이 판매", text: CH_DUMP[ixOf(it.id) % CH_DUMP.length](it.n, it.stock) + `\n(남은 재고 값 ${won(v)} · 그대로 두면 달마다 ${Math.round(CH.cold.per * 100)}%씩 빠져요)`, onChoose: "by_ev", choices: [
        { t: `떨이로 한 번에 넘긴다 (+${won(back)})`, eff: {}, text: "반값 아래로 묶음을 걸었다. 이틀 만에 다 나갔다. 창고 한 칸이 비었다." },
        { t: "단골 주문에 사은품으로 끼워 보낸다", eff: {}, text: "주문 상자마다 하나씩 넣었다. \"덤이 더 좋아요\"라는 후기가 붙었다. 돈은 안 남았다." },
        { t: "값이 돌아오길 기다린다", eff: {}, text: "유행은 돌아온다고들 한다. 언제인지는 아무도 모른다." }] });
      continue; }
    it.dump = 1; const k = Math.min(it.stock, Math.max(1, Math.round(it.stock * CH.cold.per))), lost = Math.round(k * (it.cost || 0)); it.stock -= k; if (lost > 0) { addMoney(s, "exp", "구매대행 비용", lost); B.mCost = (B.mCost || 0) + lost; } B.coldL = (B.coldL || 0) + lost; recAdd(B, it.id, { p: -lost });
    notes.push(`구매대행: 식은 ${it.n} 재고 ${k}개가 안 팔려 버렸어요(손실 ${won(lost)}). 남은 재고 ${it.stock}개.`); }
  // 신선도: warn 달 경고 · red 달 장면(단골이 다른 가게로)
  const age = freshAge(s);
  if (B.mode >= 2 && B.items.length) {
    if (age >= fRed() && (B.frW || 0) < 2) { B.frW = 2;
      if (chOk(s, scenes)) { B.chT = s.t; s._byEv = { id: "gone" }; scenes.push({ kind: "event", tag: "구매대행", title: "단골이 다른 가게로", text: CH_GONE[s.t % CH_GONE.length](age) + `\n(문의 −${Math.round((1 - freshMul(s)) * 100)}% · 새 아이템을 고르면 바로 돌아와요)`, onChoose: "by_ev", choices: [
        { t: "오늘 밤 새 상품을 찾는다", eff: {}, text: "해외 신상 목록을 처음부터 다시 훑었다. 후보 셋을 골라 뒀다." },
        { t: "다음 달 신상 예고 글을 쓴다", check: { stat: "write", dc: 55 }, ok: { text: "\"다음 달 이것들이 들어옵니다.\" 예고 글에 알림 신청이 붙었다. 떠난 단골 몇이 돌아와 기다린다.", eff: {} }, ng: { text: "예고만 하고 물건이 없으니 댓글이 \"언제요?\"뿐이다.", eff: { mental: -2 } } },
        { t: "지금 상품으로 버틴다", eff: { mental: -1 }, text: "익숙한 물건이 편하다. 손님들은 그렇게 생각하지 않는다." }] }); }
      else notes.push(`구매대행: 마지막 새 상품이 ${age}달 전이에요. 단골이 다른 가게로 옮겨 가요(문의 −${Math.round((1 - freshMul(s)) * 100)}%).`); }
    else if (age >= fWarn() && !B.frW) { B.frW = 1; notes.push(`구매대행: 마지막 새 상품이 ${age}달 전이에요. 손님이 줄기 시작했어요(문의 −${Math.round((1 - freshMul(s)) * 100)}%). 새 아이템을 골라요.`); }
  }
  // 발굴 보조: 직원이 있으면 every 달에 한 번 후보 하나
  if (B.mode >= CH.help.mode && (B.staff || 0) >= 1 && s.t - (B.helpT ?? -99) >= CH.help.every && (B.cands || []).length < 4) { B.helpT = s.t; const it = oneCand(s, r); B.cands = [...(B.cands || []), it]; notes.push(`구매대행: 직원이 후보 하나를 찾아 왔어요(${it.cat} · ${it.n}). 아이템에서 골라요.`); }
}
function ev(s, r) {
  const B = s.buying, P = pi(s), A = BY_BAL, fl = B.orders.filter((o) => !o.kind && o.due >= s.t), hb = fl.find((o) => uOf(o) >= 8), tax = hb ? Math.round(A.unit * uOf(hb) * P * BY_HI.duty) : 0, n = r.int(3, 7), amt = Math.round(n * A.unit * P), gap = Math.round(Math.max(60 * P, tied(B) * 0.5));
  const L = [
    { id: "hold", ok: () => B.mode >= 2 && fl.length > 0, t: "통관이 멈췄다", x: `고객이 적어 준 통관 번호와 이름이 맞지 않는다. 물건 ${n}건이 세관에 서 있다. 고객은 답이 느리다. 배송 문의가 쌓인다.`,
      c: [{ t: "고객에게 번호를 다시 받는다", eff: {}, text: "까톡을 세 번 보냈다. 나흘 뒤에 답이 왔다. 배송은 2주 밀렸다." },
        { t: "내 통관 번호로 넣는다", eff: {}, text: "내 이름으로 넣자 그날 풀렸다. 남의 물건을 내 이름으로 들여온 셈이다." },
        { t: "반송한다", eff: {}, text: "물건은 돌아갔다. 반송비는 내가 냈다. 고객에게는 전액 돌려줬다." },
        ...(byHelp(s, "by_ship") ? [{ t: `${helpName("by_ship", "물류센터 담당")}에게 전화한다`, eff: {}, text: `새벽 2시에 전화를 받았다. "번호 끝 네 자리요." 상자는 선반에서 사흘을 기다렸고, 그사이 고객의 본인 번호가 왔다. 반송도 지연도 없었다.` }] : [])] },
    { id: "ret", ok: () => B.mode >= 2 && B.done >= 10, t: "반품이 왔다", x: `구멍 간격이 다른 판본이었다. ${n}건이 한꺼번에 돌아온다. 해외 판매자는 환불에 3주가 걸린다고 한다. 고객에게 돌려줄 돈은 ${won(amt)}.`,
      c: [{ t: "내 돈으로 사흘 안에 환불한다", eff: {}, text: "준비금에서 먼저 돌려줬다. 판매자 돈은 다음 달에 들어온다." },
        { t: "판매자 돈을 기다린다", eff: {}, text: "3주를 기다리게 했다. 기한을 넘겼고, 고객 둘이 신고를 넣었다." },
        { t: "교환을 권한다", check: { stat: "write", dc: 55 }, ok: { text: "판본 차이를 사진으로 설명했다. 대부분 교환을 골랐다. 재배송비만 들었다. 이번엔 계량·포장 작업대를 들여 판본과 무게를 확인하고 쌌다.", eff: { item: "by_bench" } }, ng: { text: "\"그냥 환불해 주세요.\" 설명이 길수록 답이 짧아졌다. 결국 환불했다.", eff: { mental: -3 } } }] },
    { id: "zero", ok: () => B.mode >= 2 && B.mode <= 3 && B.done >= 30, t: "수수료 0원 행사", x: `큰 직구 서비스가 수수료 0원 행사를 연다. 같은 물건을 저쪽은 수수료 없이 사 주고, 나는 건당 ${(A.fee * (BY_FEE.on ? A.k / K0 : A.k) * squeeze(s) * P).toFixed(1)}만 원쯤 받는다. 문의가 눈에 띄게 줄었다.`,
      c: [{ t: "수수료를 내린다", eff: {}, text: "여섯 달 동안 수수료를 절반 가까이 내렸다. 건수는 늘고 남는 건 없다." },
        { t: "분야를 더 좁힌다", eff: { item: "by_box" }, text: "잘 아는 분야만 남기고 규격 설명을 다시 썼다. 상품 촬영 박스를 들여 사진도 새로 찍었다. 석 달은 문의가 줄 것이다." },
        { t: "광고를 늘린다", eff: {}, text: "광고비를 한 단계 올렸다. 문의는 버텼다. 운전자금이 더 빨리 돈다." }] },
    { id: "toy", ok: () => B.mode >= 2, t: "인증 없는 물건 의뢰", x: `단골이 어린이 장난감 링크를 보냈다. "이거 열 개만요. 수수료는 세 배 드릴게요." 어린이가 쓰는 물건은 따로 확인할 것이 많다고 들었다. 나는 확인해 본 적이 없다.`,
      c: [{ t: "거절한다", eff: {}, text: "\"이건 제가 못 해 드려요.\" 단골은 아쉬워했다." },
        { t: "확인해 보고 답한다", eff: { ap: -1 }, text: "하루를 들여 알아봤다. 내가 책임질 수 없는 물건이라고 적어 보내고, 확인이 끝난 비슷한 물건을 찾아 줬다." },
        { t: "받는다", eff: {}, text: "열 건을 넣었다. 수수료는 컸다." }] },
    { id: "card", ok: () => B.mode === 2 && tied(B) > 50 * P && !B.fast, t: "카드값 날과 정산일이 어긋났다", x: `카드값은 12일에 빠진다. 마켓 정산은 25일이다. 그 사이 ${won(gap)}이 빈다. 주문은 계속 들어온다.`,
      c: [{ t: "주문을 2주 멈춘다", eff: {}, text: "공지를 올리고 2주를 쉬었다. 기다리던 견적 몇 건이 날아갔다." },
        { t: "대출로 메운다", eff: {}, text: `${won(gap)}을 빌려 운전자금에 넣었다. 이자가 붙는다.` },
        { t: "정산이 빠른 마켓으로 옮긴다", eff: {}, text: "수수료를 더 내는 대신 입금이 빨라졌다. 묶이는 기간이 줄었다." }] },
    { id: "duty", ok: () => B.mode === 2 && !!hb, t: "세금 고지서가 먼저 왔다", x: hb ? `${hb.nm} 한 건, 물건값이 ${won(Math.round(hb.out / hb.n))}이다. 이 값이면 면세 한도를 넘어 관세와 부가세가 따로 나온다. 고지서를 받은 고객이 전화를 걸어왔다. "이런 말은 못 들었는데요." 세금은 ${won(tax)}.` : "",
      c: [{ t: "설명 글의 세금 줄을 보여 주고 반씩 내자고 한다", check: { stat: "talk", dc: 55 }, ok: { text: "맨 아래 작은 글씨를 같이 읽었다. 고객이 먼저 한숨을 쉬었고, 반씩 내기로 했다. 그 줄을 맨 위로 올렸다.", eff: {} }, ng: { text: "\"그걸 왜 이제 말해요.\" 맞는 말이라 대답이 늦었다. 세금은 내가 냈다.", eff: { mental: -2 } } },
        { t: "이번에는 내가 낸다", eff: {}, text: "영수증을 찍어 보냈다. 이틀 뒤 후기에 사진이 네 장 붙었다." },
        { t: "주문을 물린다", eff: {}, text: "상자는 왔던 길로 돌아갔다. 돌아가는 배송비도 올 때만큼 든다." }] },
  ].filter((e) => e.ok());
  if (!L.length) return null;
  const e = r.pick(L); s._byEv = { id: e.id, n, amt, gap, ...(e.id === "duty" ? { o: hb.id, tax } : {}) };
  return { kind: "event", tag: "구매대행", title: e.t, text: e.x, onChoose: "by_ev", choices: e.c };
}

export default {
  key: "buying", prefix: "by_", hubName: "구매대행",
  init: () => ({ v: 1, mode: 1, posts: 0, postN: 0, regN: 0, regT: null, wc: 0, rsv: 0, adN: 0, ordU: [], fx: 1, fx0: 1, items: [], cands: [], seq: 0, spec: {}, deep: 0, q: [], orders: [], oseq: 0,
    rating: 4.4, done: 0, sold: 0, best: 0, best3: 0, mOrd: 0, csN: 0, bk: false, unbk: 0, ad: 0, staff: 0, hired: 0, care: 0, late: 0, dryM: 0, dry: false, revoked: 0, shady: 0,
    up: { imp: false, wh: false, cert: false }, upT: null, dep: 0, m3T: null, g: { corp: false, cert: false, wh: false, deal: false }, corpN: 0, corpT: null, dealT: 0, flt: 0, dl: 0, bh: 1, proT: null, renewT: null,
    cutT: 0, zeroT: 0, narrowT: 0, haltT: 0, pauseT: 0, fast: false, evT: -99, months: 0, cum: 0, hist: [], last: null, mRev: 0, mCost: 0, shipLast: 0, sub: {}, reN: 0, reAll: 0, rec: [], recN: 0 }),
  money: { inc: ["구매대행 수입"], exp: ["구매대행 비용", D.BY_FEE_ITEMS.label] },
  mg: { by_order: "num" }, // 미니게임 buying1 '통관 번호 맞추기'(mg2/buying1.js): 점수가 주문 넣기의 boost(×0.7~1.5 → 한 번에 넣는 건수). 건너뛰기 결과는 숫자 기준
  actions: {
    by_find: { n: "아이템 찾기·규격 확인", ap: 1, hp: 2, desc: "후보 셋이 나와요. 숫자가 높을수록 마진·반품률이 정확히 보여요", stat: { num: 0.4 } },
    by_pick: { n: "후보를 아이템으로 고르기", ap: 0, hp: 0, desc: "자리가 차 있으면 가장 식은 아이템과 바꿔요" },
    by_post: { n: "비교 글 쓰기", ap: 1, hp: 2, desc: "광고 대신 글로 손님을 모아요. 글은 달마다 조금씩 낡아요", stat: { write: 0.4 } },
    by_reg: { n: "등록 세 가지 진행", ap: 1, hp: 2, desc: "사업자 → 판매 → 통관. 다 마치고 운전자금 100만이 있으면 주문 대행을 시작해요" },
    by_fund: { n: "운전자금·준비금 넣기/빼기", ap: 0, hp: 0, desc: "현금과 구매대행 통장 사이를 옮겨요" },
    by_quote: { n: "견적 보내기", ap: 1, hp: 2, desc: "문의에 상품값·수수료·기한을 적어 보내요. 이번 달 환율로 묶여요", stat: { num: 0.2, write: 0.2 } },
    by_order: { n: "주문 넣기·통관 번호 확인", ap: 1, hp: 2, desc: "내 돈으로 먼저 결제해요. 건당 상품값이 2~6주 묶여요", stat: { num: 0.3, lang: 0.15 } },
    by_cs: { n: "배송 안내·문의 답하기", ap: 1, hp: 2, mental: -1, desc: "안 하면 반품이 늘고 별점이 내려가요", stat: { write: 0.3, lang: 0.2 } },
    by_book: { n: "정산 대조·장부", ap: 1, hp: 1, desc: "주문·카드·정산 내역을 맞춰요. 안 맞추면 새는 돈이 생겨요", stat: { num: 0.5 } },
    by_ad: { n: "광고 단계 바꾸기", ap: 0, hp: 0, desc: "문의가 늘지만 운전자금이 더 빨리 말라요" },
    by_hire: { n: "응대 직원 채용/내보내기", ap: 1, hp: 2, desc: "직원이 견적과 문의를 맡아요. 한 명에 '사람 챙기기' 행동력 0.5가 들어요" },
    by_care: { n: "사람 챙기기", ap: 1, hp: 2, mental: -1, desc: "면담·교육·실수 수습. 직원 두 명에 한 번. 안 하면 그만두거나 사고가 나요", stat: { talk: 0.3 } },
    by_up: { n: "직접 매입 준비", ap: 1, hp: 3, desc: "수입 신고 → 창고 → 인증. 마치면 재고를 들여와 팔 수 있어요" },
    by_buy: { n: "재고 매입", ap: 1, hp: 2, desc: "아이템 한 가지를 두 달 반 치 들여와요. 유행이 식으면 안 팔려요", stat: { num: 0.3 } },
    by_smug: { n: "개인 통관으로 재고 들이기", ap: 1, hp: 2, desc: "신고 없이 재고를 쌓아요. 빠르지만 걸리면 큰돈을 물고 등록까지 잃을 수 있어요" },
    by_gate: { n: "본업화 관문 풀기", ap: 1, hp: 3, desc: "법인 등록 → 제품 인증 → 창고·재고 자금 → 공급 계약" },
    by_sales: { n: "거래처 늘리기", ap: 1, hp: 3, desc: "국내 매장에 물건을 넣어요. 한 곳마다 첫 물량 값이 묶여요", stat: { talk: 0.4 } },
  },
  can(s, id, arg) {
    const B = s.buying, A = BY_BAL, P = pi(s), G = A.gate;
    const m2 = "주문 대행은 등록 세 가지와 운전자금 100만이 있어야 열려요";
    if (id === "by_pick") { if (!B.cands.length) return "먼저 아이템 찾기를 해요"; return B.cands[+(arg ?? 0)] ? null : "없는 후보예요"; }
    if (id === "by_reg") return B.regN >= 3 ? (B.mode === 1 && B.regT == null ? `등록은 끝났어요. 운전자금 ${won(A.wc0 * P)}을 넣으면 시작해요` : B.regT != null ? "통관 등록을 처리 중이에요" : "등록을 마쳤어요") : B.postN < A.postNeed ? `비교 글 ${A.postNeed}편을 쓴 뒤에 해요(지금 ${B.postN}편)` : s.cash < A.regCost * P ? "등록 비용이 모자라요" : null;
    if (id === "by_fund") { const m = /^([wr])([+-])(\d+)$/.exec(String(arg ?? "w+100")); if (!m) return "금액을 골라요"; const v = +m[3]; if (m[2] === "+") return s.cash < v ? "현금이 모자라요" : null; return (m[1] === "w" ? B.wc : B.rsv) < v - 0.5 ? "그만큼 들어 있지 않아요(묶인 돈은 못 빼요)" : null; }
    if (id === "by_quote") return B.mode < 2 ? m2 : B.haltT > s.t ? "판매 정지 중이에요" : inqAll(B) < 1 ? ((B.reN || 0) > 0 && B.q.some((q) => q.re) ? "남은 문의가 없어요. 단골 주문부터 넣어요" : "지금은 문의가 없어요. 비교 글을 쓰거나 아이템을 찾아요") : null;
    if (id === "by_order") return B.mode < 2 ? m2 : !B.q.length ? "먼저 견적을 보내요" : B.pauseT > s.t && B.mOrd > 0 ? "이번 달은 주문을 줄이기로 했어요" : B.wc < qMin(s) ? "운전자금이 바닥났어요. 입금을 기다리거나 운전자금을 넣어요" : null;
    if (id === "by_cs") return B.mode < 2 ? m2 : B.csN >= Math.max(1, csNeed(B)) ? "이번 달 응대는 충분해요" : inflight(B) + (B.shipLast || 0) < 1 ? "지금은 답할 문의가 없어요" : null;
    if (id === "by_book") return B.mode < 2 ? m2 : B.bk ? "이번 달 대조는 끝났어요" : null;
    if (id === "by_ad") return B.mode < 2 ? m2 : null;
    if (id === "by_hire") { if (arg === "-") return B.staff ? null : "직원이 없어요"; return B.mode < 2 ? m2 : B.staff >= staffCap(B) ? `지금 방식으로는 ${staffCap(B)}명까지예요` : B.best3 < 30 && B.mode === 2 ? "월 30건은 넘어야 사람을 쓸 만해요" : s.cash < A.staff.hire * P ? "채용 비용이 모자라요" : null; }
    if (id === "by_care") return !B.staff ? "직원이 없어요" : B.care >= careNeed(B) ? "이번 달은 다 챙겼어요" : null;
    if (id === "by_up") {
      if (B.mode < 2) return m2; if (B.mode > 2) return "이미 직접 매입을 하고 있어요";
      const m3p = m3Prog(B); if (m3p.cur < m3p.need || B.rating < A.m3.star) return `누적 ${m3p.need}건, 별점 ${A.m3.star} 이상이 되면 열려요(지금 ${m3p.cur}건 · ★${B.rating.toFixed(2)})`;
      if (B.upT != null) return "수입 신고를 처리 중이에요";
      const k = UPS[upStep(B)]?.[0], need = k === "wh" ? (A.m3.dep + A.m3.fit) * P : k === "cert" ? A.m3.cert * P : A.m3.imp * P; return s.cash < need ? `${won(need)}이 들어요` : null;
    }
    if (id === "by_buy") { if (B.mode < 3) return "수입 신고·창고·인증을 마쳐야 재고를 들일 수 있어요"; if (B.haltT > s.t) return "판매 정지 중이에요"; const it = B.items.find((x) => (arg ? x.id === arg : true) && trend(x) > 0.3); if (!it) return "들여올 만한 아이템이 없어요. 아이템을 찾아요"; return s.cash < lotOf(s, it).each * lotMin(it) ? "재고 살 돈이 모자라요" : null; }
    if (id === "by_smug") return B.mode !== 2 ? (B.mode < 2 ? m2 : "이제는 정식으로 들여올 수 있어요") : !B.items.length ? "아이템이 없어요" : s.cash < A.smug.cost * P ? `${won(A.smug.cost * P)}이 들어요` : null;
    if (id === "by_gate") {
      if (B.mode < 3) return "직접 매입형이 된 뒤에 열려요"; const gi = gateStep(B); if (gi < 0) return "관문을 모두 풀었어요";
      const gq = BZ.on() ? BZ.gateReq(B, G) : { mo: G.mo, sold: G.sold, cur: B.sold }; /* 12-17 사업형: 넘긴 뒤에는 조건이 절반 */
      if (!Object.values(B.g).some(Boolean) && !B.corpN && (s.t - (B.m3T ?? s.t) < gq.mo || gq.cur < gq.sold || B.rating < G.star)) return `직접 매입 ${gq.mo}달, 재고 판매 ${gq.sold}개, 별점 ${jo(G.star, "이", "가")} 되면 열려요(지금 ${s.t - (B.m3T ?? s.t)}달 · ${gq.cur}개 · ★${B.rating.toFixed(2)})`;
      const k = GATES[gi][0];
      if (k === "corp") return B.corpT != null ? `법인 등록을 처리 중이에요(${Math.max(1, B.corpT - s.t)}달 남음)` : s.cash < G.corpCost * P ? "등록 비용이 모자라요" : null;
      if (k === "cert") return s.cash < G.cert * P ? `인증에 ${won(G.cert * P)}이 들어요` : null;
      if (k === "wh") { const need = (G.dep + G.flt) * P; return s.cash + creditRoom(s) * 0.6 + 2000 < need ? `창고와 첫 물량에 ${won(need)}이 들어요` : null; }
      if (k === "deal") return B.dealT > s.t ? `브랜드의 답을 기다려요(${B.dealT - s.t}달 뒤 다시)` : s.cash < G.trip * P ? "출장비가 모자라요" : null;
    }
    if (id === "by_sales" && arg === "-") return B.mode >= 4 && B.dl > 0 ? null : "정리할 거래처가 없어요";
    if (id === "by_sales") return B.mode < 4 ? "수입 유통사가 된 뒤에 열려요" : B.dl >= dealerCap(s) ? (emp(s) ? `낮에 회사에 있어서 거래처는 ${dealerCap(s)}곳까지예요` : `거래처는 ${dealerCap(s)}곳까지예요`) : s.cash < A.m4.flt * P ? `거래처 한 곳의 첫 물량에 ${won(A.m4.flt * P)}이 들어요` : null;
    return null;
  },
  act(s, r, id, arg, boost = 1) {
    const B = s.buying, A = BY_BAL, P = pi(s), G = A.gate;
    const spend = (v) => { v = Math.round(v); s.cash -= v; addMoney(s, "exp", "구매대행 비용", v); B.mCost += v; return v; };
    if (id === "by_find") { genCands(s, r); addSpec(B, 4 * boost * eyeX(s)); return { lines: ["후보 셋을 찾았어요", cats(B).length ? "규격 설명 +" : "보드에서 하나를 골라요"], msg: r.pick(["샘플을 받아 자로 쟀다. 상세 설명의 치수와 2mm가 달랐다.", "해외 후기 삼백 개를 읽었다. 별 하나짜리부터 읽는다.", "같은 이름인데 판본이 셋이다. 구멍 간격이 다 다르다."]) }; }
    if (id === "by_pick") {
      const it = B.cands[+(arg ?? 0)]; B.cands = []; let out = null;
      if (B.items.length >= slots(B)) { out = copyOn() ? copyPickOut(B) : B.items.slice().sort((a, b) => trend(a) - trend(b) || (a.stock || 0) - (b.stock || 0))[0]; B.items = B.items.filter((x) => x !== out); if (copyOn()) B.cpSw = [(B.cpSw?.[0] || 0) + 1, (B.cpSw?.[1] || 0) + out.age]; } // 11-30 따라잡힘: 따라잡힌 아이템도 내릴 후보. 갈아탄 횟수·내린 아이템의 나이를 센다
      const outN = out?.stock || 0, lostV = out ? scrap(s, out) : 0; if (out) { if (lostV > 0) { out.rc = out.rc || { n: 0, p: 0, r: 0 }; out.rc.p -= lostV; } recClose(s, out, "swap"); } // 12-16 성적표: 내린 뒤에 적힌다(버린 재고 값은 남긴 돈에서 뺀다)
      const head = UND.at(s, "buying", UND.TH.장인) && newCat(s, it); // 11-28 이해도 장인: 새 분야는 규격 설명이 0이 아니라 spec0 에서 시작
      delete it.see; delete it.help; if (copyOn() && sellers(it) === 0) delete it.cp; B.items.push(it); B.spec[it.cat] = head ? BY_UND.spec0 : B.spec[it.cat] || 0;
      if (BY_REC.on) { B.chain = { cat: it.cat, n: B.chain?.cat === it.cat ? (B.chain.n || 0) + 1 : 1 }; it.t0 = s.t; it.ch = B.chain.n; it.rc = { n: 0, p: 0, r: 0 }; }
      delete it.adOn; delete it.adM; delete it.adR;
      const stale = churnOn() && freshAge(s) > BY_CHURN.fresh.grace; freshNow(s); B.pickN = (B.pickN || 0) + 1; // 12-06 신선도 회복 · 고른 횟수
      return { lines: [`새 아이템: ${it.cat} · ${it.n}`, ...(stale ? ["새 상품이 들어왔어요 · 문의가 다시 살아나요"] : []), ...(copyOn() ? [sellers(it) ? `이미 파는 곳 ${sellers(it)}곳에서 시작해요` : "아직 아무도 안 팔아요"] : []), ...(uOf(it) > 1 ? [`물건값이 한 건에 ${won(Math.round(unitCost(s, it)))}이에요`] : []), ...(BY_NEWAD.on && (B.adN || 0) > 0 ? ["신상 광고가 같이 걸려요"] : []), ...(head ? [`새 분야 · 규격 설명 ${BY_UND.spec0}에서 시작(업의 이해도 덕분)`] : []), ...(out ? [`${out.n}: 내렸어요${outN ? ` · 남은 재고 ${outN}개는 버렸어요(손실 ${won(lostV)})` : ""}`] : [])], msg: "잘 팔릴 물건보다, 내가 설명할 수 있는 물건을 골랐다." };
    }
    if (id === "by_post") { B.posts += boost * (1 + (s.st.write || 0) / 300); B.postN++; return { lines: [`비교 글 ${B.postN}편`, B.mode === 1 ? "소개비가 조금씩 들어와요" : "문의가 늘어요"], msg: r.pick(["세 나라 가격을 표로 만들었다. 배송비와 세금까지 넣으니 순서가 바뀌었다.", "\"직접 사면 얼마, 맡기면 얼마.\" 숨기지 않고 둘 다 적었다.", "판본별 구멍 간격을 사진으로 찍어 올렸다."]) }; }
    if (id === "by_reg") { const k = REGS[B.regN]; spend(A.regCost * P); B.regN++; if (k[0] === "cus") { B.regT = s.t + 1; return { lines: ["등록 3/3 · 통관 등록 신청", "처리에 한 달쯤 걸려요"], msg: "서류를 넣었다. 답은 다음 달에 온다." }; } return { lines: [`등록 ${B.regN}/3 · ${k[1]}`], msg: k[0] === "biz" ? (emp(s) ? "퇴근길에 신청을 넣었다. 회사에는 말하지 않았다." : "오전에 신청을 넣었다. 접수증을 사진으로 남겼다.") : "판매 등록 번호가 나왔다. 상점 맨 아래에 적었다." }; }
    if (id === "by_fund") { const m = /^([wr])([+-])(\d+)$/.exec(String(arg ?? "w+100")), v = +m[3], sg = m[2] === "+" ? 1 : -1, w = m[1] === "w"; s.cash -= sg * v; if (w) B.wc = Math.max(0, B.wc + sg * v); else B.rsv = Math.max(0, B.rsv + sg * v); const up = toMode2(s); return { lines: [`${w ? "운전자금" : "환불 준비금"} ${sg > 0 ? "+" : "−"}${won(v)}`, ...(up ? ["주문 대행을 시작해요", "아이템을 고르고 견적을 보내요"] : [])], msg: "" }; }
    if (id === "by_quote") {
      let cap = Math.round((A.capQ + (s.st.num || 0) / 8) * boost), sent = 0, got = 0;
      for (const it of B.items.slice().sort((a, b) => b.mg * hiOf(b).fee - a.mg * hiOf(a).fee)) { if (cap <= 0) break; if (it.stock > 0) continue; const n = Math.min(it.inq || 0, cap); if (n <= 0) continue; it.inq -= n; cap -= n; sent += n; const ok = Math.round(n * conv(s, it)); if (ok > 0) { got += ok; B.q.push({ it: it.id, n: ok, fxq: B.fx, t: s.t, ...uTag(it) }); } }
      return { lines: [`견적 ${sent}건 → 주문 확정 ${got}건`, "이번 달 안에 주문을 넣어야 지금 환율이에요"], msg: r.pick(["상품값, 해외 배송비, 세금, 수수료. 네 줄로 나눠 적었다.", "견적서 끝에 유효기한을 적었다. 환율은 기다려 주지 않는다."]) };
    }
    if (id === "by_order") {
      let cap = Math.round((A.capO + (s.st.num || 0) / 10) * boost * (B.pauseT > s.t ? 0.5 : 1) * (subHas(B, "bx") ? BY_SUB.bx.cap : 1)), put = 0, fee = 0, out = 0, reP = 0; let hold = 0, putU = 0, putW = 0; const each0 = orderCost(s), hf = byHelp(s, "by_fee") ? BY_HFX.fee : 1, two = (1 - A.due[0] - A.due[1]) * (byHelp(s, "by_ship") ? BY_HFX.ship : 1); // 11-28 조력: 수수료 조건 · 두 달 걸리는 입금 몫
      for (const q of B.q.slice()) { if (cap <= 0) break; const uq = uOf(q), H = hiOf(q), each = each0 * uq; const it = B.items.find((x) => x.id === q.it), n = Math.min(q.n, cap, Math.floor(B.wc / each)); if (n <= 0) { B.dry = true; if (uq > 1) continue; /* 비싼 건은 못 넣어도 싼 건은 넣는다 */ break; } const g = A.fee * H.fee * (it?.mg || 1) * (it ? cpFee(it, B) : 1) * P * kOf("ord") * squeeze(s) * (B.cutT > s.t ? 0.55 : 1) * (B.fast ? 0.92 : 1) * hf * BZ.kOrd(s), f = g - A.unit * uq * P * Math.max(-0.05, B.fx - q.fxq), x = n * feeOf("ord", g); q.n -= n; cap -= n; put += n; putU += n * uq; putW += n * H.w; if (q.re) reP += n; fee += n * f; if (it && copyOn()) { it.mv = (it.mv || 0) + n; it.pf = (it.pf || 0) + n * Math.max(0, f); } out += n * each; B.wc -= n * each; if (q.n <= 0) B.q = B.q.filter((x) => x !== q); else if (B.wc < each) B.dry = true;
        const u = r.range(0, 1), stop = H.hold > 0 && r.chance(H.hold), d = (B.fast ? (u < 0.6 ? 0 : 1) : u < A.due[0] ? 0 : u < 1 - two ? 1 : 2) + (stop ? 1 : 0); if (stop) hold += n; B.orders.push({ id: "O" + (++B.oseq), it: q.it, nm: it?.n || "주문", n, out: n * each, fee: n * f, t: s.t, due: s.t + d, ret: it ? retRate(s, it) : 0.08, cat: it?.cat, ...(x > 0 ? { x } : {}), ...(uq > 1 ? { u: uq } : {}), ...(stop ? { hold: true } : {}) }); }
      B.mOrd += put; B.mOrdU = (B.mOrdU || 0) + putU; B.done += putW; if (put && SYN.on(s, "by_night")) s.hp = Math.max(0, s.hp - 1); // 밤 11시 주문
      let fl = []; if (put && !B.first) { const L = FIRST.filter(([c]) => CHAR[c] && !s.rel?.[c]?.spouse && !s.rel?.[c]?.lover), kn = L.filter(([c]) => s.rel?.[c]), f = L.length ? r.pick(kn.length ? kn : L) : null; B.first = f ? f[0] : "-"; /* 11-28 첫 손님: 기존 인물 여섯 가운데 한 명 */
        if (f) { const nm = CHAR[f[0]].name; if (!s.cast.includes(f[0])) s.cast.push(f[0]); ensureRel(s, f[0]); addAff(s, f[0], 5); fl = [`첫 손님: ${nm} · ${f[1]}`, `${nm} 호감 +`]; log(s, `구매대행 첫 주문: ${nm}`, "work"); } }
      return { lines: [...fl, `주문 ${put}건${reP ? `(단골 ${reP}건)` : ""} · 상품값 ${won(Math.round(out))}이 묶였어요`, `받을 수수료 ${won(Math.round(fee))}${BY_FEE.on ? "(판매비용 뺀 값)" : ""}`, ...(hold ? [`면세 한도를 넘긴 ${hold}건은 통관이 한 달 더 걸려요`] : []), ...(B.dry ? ["운전자금이 모자라 남은 견적은 못 넣었어요"] : [])], msg: r.pick(["밤 11시, 통관 번호 열두 개를 이름과 하나씩 맞춰 봤다.", "결제 버튼을 누를 때마다 통장 숫자가 줄었다. 내 돈이 먼저 간다.", "주문 번호를 표에 옮겼다. 주문일, 도착 예정일, 입금 예정일."]) };
    }
    if (id === "by_cs") { B.csN++; addSpec(B, 2 * boost * eyeX(s)); star(B, 0.005 * boost); return { lines: [`응대 ${B.csN}/${Math.max(1, csNeed(B))}`, "규격 설명 +"], msg: r.pick(["\"지금 어디쯤인가요?\" 서른 번 받은 질문에 서른 번 답했다.", "배송 조회 화면을 캡처해 먼저 보냈다. 묻기 전에 알려 주면 문의가 준다.", "반품 조건을 원문으로 다시 읽었다. '개봉 전'이라는 말이 있었다."]) }; }
    if (id === "by_book") { B.bk = true; B.unbk = 0; return { lines: ["이번 달 정산을 맞췄어요"], msg: r.pick(["주문 표와 카드 내역, 정산 내역을 나란히 놓았다. 한 건이 빠져 있었다.", "수수료가 두 번 빠진 건을 찾았다. 문의를 넣었다."]) }; }
    if (id === "by_ad" && /^n[0-3]$/.test(String(arg ?? ""))) { B.adN = BY_NEWAD.on ? +String(arg)[1] : 0; return { lines: B.adN ? [`신상 광고 ${B.adN}단계 켬 · 신상 하나에 월 ${won(Math.round(adNewCost(s)))}`, "새 아이템마다 석 달만 걸고 저절로 꺼져요"] : ["신상 광고를 껐어요"], msg: "" }; }
    if (id === "by_ad") { B.ad = arg != null && arg !== "" ? clamp(+arg || 0, 0, 3) : ((B.ad || 0) + 1) % 4; return { lines: [`광고 ${B.ad}단계 · 월 ${won(A.ad[B.ad] * P)}`], msg: "" }; }
    if (id === "by_hire") { if (arg === "-") { spend(A.staff.wage[B.mode - 1] * P); B.staff--; B.care = Math.min(B.care, careNeed(B)); return { lines: [`직원 ${B.staff}명`, `한 달 치 월급 −${won(A.staff.wage[B.mode - 1] * P)}`], msg: "한 달 치 월급을 더 주고 보냈다." }; } spend(A.staff.hire * P); B.staff++; B.hired++; return { lines: [`직원 ${B.staff}/${staffCap(B)}명`, `월급 ${won(A.staff.wage[B.mode - 1] * P)} · 사람 챙기기 ${careNeed(B)}번 필요`], msg: "첫 주는 답변을 같이 썼다. \"모르면 모른다고 쓰세요.\"" }; }
    if (id === "by_care") { B.care++; return { lines: [`사람 챙기기 ${B.care}/${careNeed(B)}`], msg: r.pick(["지난달 잘못 나간 주문을 같이 되짚었다. 탓하지 않기로 먼저 말했다.", "한 명씩 밥을 먹었다. 가장 힘든 문의가 뭔지 들었다.", "반품 답변 문구를 같이 고쳤다."]) }; }
    if (id === "by_up") {
      const k = UPS[upStep(B)][0];
      if (k === "imp") { if (upThin(s)) B.upOk = 1; spend(A.m3.imp * P); B.upT = s.t + 1; return { lines: ["수입 신고를 넣었어요", "처리에 한 달쯤 걸려요"], msg: "이제부터는 '대신 사 주는 사람'이 아니라 '들여와 파는 사람'이다." }; }
      if (k === "wh") { const dep = Math.round(A.m3.dep * P); s.cash -= dep; B.dep = (B.dep || 0) + dep; spend(A.m3.fit * P); B.up.wh = true; return { lines: ["창고 계약", `보증금 ${won(dep)} · 월세 ${won(A.m3.rent * P)}`], msg: "열 평짜리 창고에 선반 여섯 개를 넣었다." }; }
      spend(A.m3.cert * P); B.up.cert = true; B.mode = 3; B.m3T = s.t; log(s, "구매대행: 직접 매입을 시작했다.", "work"); return { lines: ["인증 완료", "직접 매입형이 됐어요", "재고 매입이 열려요"], msg: "인증서 번호를 상세 설명 맨 위에 적었다." };
    }
    if (id === "by_buy") { const it = B.items.filter((x) => (arg ? x.id === arg : true) && trend(x) > 0.3).sort((a, b) => (a.stock || 0) / Math.max(1, demandOf(s, a)) - (b.stock || 0) / Math.max(1, demandOf(s, b)))[0], L = lotOf(s, it), qty = Math.min(L.qty, Math.floor(s.cash / L.each)), c = Math.round(qty * L.each); s.cash -= c; it.cost = ((it.stock || 0) * (it.cost || 0) + c) / ((it.stock || 0) + qty); it.stock = (it.stock || 0) + qty; it.gray = false; it.inq = 0; return { lines: [`${it.n} ${qty}개 입고`, `재고 값 ${won(c)}`, `유행 수명 ${Math.max(0, Math.round(it.life - it.age))}달 남음`], msg: r.pick(["상자 스무 개가 창고에 들어왔다. 이제 안 팔리면 내 몫이다.", "환율이 낮은 날을 골라 결제했다."]) }; }
    if (id === "by_smug") { const it = B.items.slice().sort((a, b) => trend(b) * b.mg - trend(a) * a.mg)[0], c = Math.round(A.smug.cost * P), each = A.unit * uOf(it) * P * B.fx * 0.9, qty = Math.max(1, Math.floor(c / each)); s.cash -= c; it.cost = ((it.stock || 0) * (it.cost || 0) + c) / ((it.stock || 0) + qty); it.stock = (it.stock || 0) + qty; it.gray = true; B.shady++; return { lines: [`${it.n} ${qty}개를 내 이름으로 들여왔어요`, "걸리면 큰돈을 물고 등록까지 잃을 수 있어요"], msg: "\"자가 사용\" 칸에 표시했다. 거짓말이다." }; }
    if (id === "by_gate") {
      const k = GATES[gateStep(B)][0];
      if (k === "corp") { spend(G.corpCost * P); B.corpN++; if (B.corpN < G.corpN) return { lines: [`법인 등록 ${B.corpN}/${G.corpN}`], msg: "개인 이름으로 했던 등록을 법인 이름으로 하나씩 다시 넣는다." }; B.corpT = s.t + G.corpMo; return { lines: [`법인 등록 ${G.corpN}/${G.corpN} · 처리에 ${G.corpMo}달쯤`, "명의를 옮기는 동안 판매가 줄어요"], msg: "상점 이름 옆에 '주식회사'가 붙을 예정이다." }; }
      if (k === "cert") { const ok = r.chance(clamp(0.5 + ((s.st.num || 0) - G.certDc) / 50 + (mentorMet(s) ? BY_HFX.cert : 0), 0.2, 0.95)); /* 11-28 스승 방영숙: 서류를 먼저 봐 준다 */ spend(G.cert * P * (ok ? 1 : 0.35)); if (!ok) return { lines: ["서류 보완 요청", "시험 성적서의 숫자가 안 맞았어요"], msg: "단위가 인치와 밀리미터로 섞여 있었다. 다시 넣는다." }; B.g.cert = true; return { lines: ["관문 2/4 · 제품 인증", ...(mentorMet(s) ? [`${CHAR.c137?.name || "스승"}이 서류를 먼저 봐 줬어요`] : [])], msg: "이제 이 물건에 문제가 생기면 내 책임이다. 그래서 값을 받을 수 있다." }; }
      if (k === "wh") { const dep = Math.round((G.dep - A.m3.dep) * P), flt = Math.round(G.flt * P), tot = dep + flt, lack = tot - s.cash; if (lack > 0) { addLoan(s, "사업자대출", lack + 100, 0.048); s.cash += lack + 100; } s.cash -= tot; B.dep += dep; B.flt += flt; B.g.wh = true; log(s, `구매대행: 큰 창고와 첫 물량 ${won(tot)}`, "work"); return { lines: ["관문 3/4 · 창고·재고 자금", `보증금 ${won(B.dep)} · 첫 물량 ${won(flt)}`, `월세 ${won(G.rent * P)}`], msg: "지게차가 들어오는 창고다. 보증금 숫자를 세 번 읽었다." }; }
      if (k === "deal") { spend(G.trip * P); const v = (s.st.lang || 0) * 0.6 + (s.st.talk || 0) * 0.4, ok = r.chance(clamp(0.5 + (v - G.dealDc) / 50, 0.15, 0.95)); if (!ok) { B.dealT = s.t + G.retry; return { lines: ["계약 불발", `${G.retry}달 뒤 다시 만나요`], msg: "\"반품 책임\" 조항을 내가 잘못 읽었다. 그쪽은 웃으며 다음에 보자고 했다." }; }
        B.g.deal = true; B.mode = 4; B.proT = s.t; B.renewT = s.t + A.m4.renew; B.dl = Math.max(B.dl, 2); const pro = BZ.onPro(s); /* 12-17 넘긴 회사의 옛 거래처 */ log(s, "해외 브랜드와 국내 공급 계약을 맺었다. 수입 유통사가 됐다.", "work"); return { lines: ["관문 4/4 · 공급 계약", "수입 유통사가 됐어요", "거래처 늘리기가 열려요", ...(pro ? [pro] : [])], msg: "계약서 서른 장을 원문으로 읽었다. 서명은 맨 마지막 장에 했다." }; }
    }
    if (id === "by_sales" && arg === "-") { const one = Math.min(B.flt, Math.round(A.m4.flt * P)), back = Math.round(one * A.m4.back), lossV = one - back; B.flt -= one; B.dl--; s.cash += back; if (lossV > 0) { addMoney(s, "exp", "구매대행 비용", lossV); B.mCost += lossV; } return { lines: [`거래처 ${B.dl}곳`, `묶인 물량 ${won(back)} 회수(손실 ${won(lossV)})`], msg: "남은 물건을 되가져왔다. 상자 모서리가 눌려 있었다." }; }
    if (id === "by_sales") { const v = ((s.st.talk || 0) + (s.st.lang || 0) * 0.5) / 1.5, ok = r.chance(clamp((0.55 + (v - 60) / 100) * boost * (emp(s) ? 0.7 : 1), 0.15, 0.95)); if (!ok) return { lines: ["이번에는 못 넣었어요"], msg: emp(s) ? "점심시간에 다녀왔다. 담당자는 자리에 없었다." : "\"다음 분기에 다시 얘기하시죠.\" 견본만 두고 나왔다." }; const f = Math.round(A.m4.flt * P); s.cash -= f; B.flt += f; B.dl++; return { lines: [`거래처 ${B.dl}곳`, `첫 물량 ${won(f)}이 묶였어요`], msg: "매장 선반 한 칸을 받았다. 가격표에 우리 회사 이름이 작게 들어간다." }; }
    return { lines: [], msg: "" };
  },
  choose: {
    by_day(s, r, i, ok) { return DAY.choose.by_day(s, r, i, ok, () => goodCand(s, r)); }, by_dayq: DAY.choose.by_dayq,
    by_bzoffer: (s, r, i, ok, sc) => BZ.CHOOSE.by_bzoffer(s, r, i, ok, sc), /* 12-17 사업형: 넘겨받고 싶다는 연락(buying_biz.js) */
    by_ev(s, r, i, ok) {
      const B = s.buying, A = BY_BAL, P = pi(s), E = s._byEv || {}, out = [], st = (v) => { star(B, v); out.push(`별점 ${v > 0 ? "+" : ""}${v.toFixed(2)}`); };
      const loss = (v) => { v = Math.round(v); const late = payLoss(s, v); addMoney(s, "exp", "구매대행 비용", v); B.mCost += v; out.push(`손실 −${won(v)}`); return late; };
      if (E.id === "hold") { const o = B.orders.filter((x) => !x.kind && x.due >= s.t).sort((a, b) => b.n - a.n)[0];
        if (i === 0) { if (o) { o.due += 1; o.hold = true; } st(-0.05); out.push("입금이 한 달 밀려요"); }
        else if (i === 1) { B.shady++; if (r.chance(0.25)) { const f = Math.round(150 * P); s.cash -= f; addMoney(s, "exp", "구매대행 비용", f); B.mCost += f; const lost = punish(s, "남의 물건을 내 통관 번호로 넣은 것이 문제가 됐다."); out.push(`문제가 됐어요 · 물어낸 돈 −${won(f)}`, lost ? "등록을 잃었어요. 등록 세 가지를 처음부터 다시 해요" : "석 달 동안 판매가 멈춰요(방식과 관문은 그대로예요)"); } else out.push("이번에는 넘어갔어요"); }
        else if (i === 3) { st(0.02); out.push("배송이 밀리지 않았어요"); }
        else { if (o) { const k = Math.min(o.n, E.n || 3), per = o.out / o.n; o.fee -= k * (o.fee / o.n); if (o.x) o.x -= k * (o.x / o.n); o.out -= k * per; o.n -= k; B.wc += k * per; if (o.n <= 0) B.orders = B.orders.filter((x) => x !== o); } loss((E.n || 3) * 1.2 * P); } }
      else if (E.id === "ret") { const amt = E.amt || 20;
        if (i === 0) { const late = payLoss(s, amt); B.orders.push({ id: "O" + (++B.oseq), kind: "rf", nm: "판매자 환불", n: E.n || 3, out: amt * 0.8, fee: 0, t: s.t, due: s.t + 1, ret: 0 }); addMoney(s, "exp", "구매대행 비용", Math.round(amt * 0.2)); B.mCost += Math.round(amt * 0.2); out.push(`먼저 환불 −${won(amt)}`, "판매자 돈은 다음 달에 80%가 돌아와요"); if (late) { out.push("준비금·운전자금이 모자라 현금에서 나갔어요"); } st(0.03); }
        else if (i === 1) { B.late += 2; st(-0.12); loss(amt * 0.2); out.push("신고 +2"); }
        else if (ok) { loss(amt * 0.25); st(0.02); } else { loss(amt * 0.45); st(-0.06); } }
      else if (E.id === "duty") { const o = B.orders.find((x) => x.id === E.o), tax = E.tax || 1;
        if (i === 0) { loss(ok ? tax * 0.5 : tax); if (ok) st(0.01); }
        else if (i === 1) { loss(tax); st(0.03); }
        else if (o) { const per = o.out / o.n; o.fee -= o.fee / o.n; if (o.x) o.x -= o.x / o.n; o.out -= per; o.n -= 1; B.wc += per * 0.8; if (o.n <= 0) B.orders = B.orders.filter((x) => x !== o); loss(per * 0.2); st(-0.04); out.push(`물건값 ${won(Math.round(per * 0.8))}은 돌려받았어요`); } }
      else if (E.id === "zero") { B.zeroT = s.t + 6; if (i === 0) { B.cutT = s.t + 6; out.push("여섯 달 동안 수수료 −45%, 주문 확정 +"); } else if (i === 1) { B.narrowT = s.t + 3; B.zeroT = s.t + 3; B.deep = Math.min(3, (B.deep || 0) + 1); addSpec(B, 15); out.push("석 달 동안 문의 −40%", "그 뒤로 반품이 줄고 주문 확정이 늘어요"); } else { B.ad = Math.min(3, (B.ad || 0) + 1); B.zeroT = s.t + 2; out.push(`광고 ${B.ad}단계 · 월 ${won(A.ad[B.ad] * P)}`); } }
      else if (E.id === "toy") { if (i === 0) st(0.01); else if (i === 1) { const c = Math.round(A.fee * 2 * P * A.k); s.cash += c; addMoney(s, "inc", "구매대행 수입", c); B.mRev += c; addSpec(B, 3); st(0.03); out.push(`대신 찾아 준 물건 수수료 +${won(c)}`); } else { const c = Math.round(A.fee * 3 * 10 * P * A.k); s.cash += c; addMoney(s, "inc", "구매대행 수입", c); B.mRev += c; out.push(`수수료 +${won(c)}`); B.shady++; if (r.chance(0.35)) { const f = Math.round(200 * P); s.cash -= f; addMoney(s, "exp", "구매대행 비용", f); B.mCost += f; B.haltT = Math.max(B.haltT || 0, s.t + HALT_MO); st(-0.15); out.push(`판매가 멈췄어요 · 물어낸 돈 −${won(f)}`, "석 달 동안 견적과 판매가 멈춰요"); } } }
      else if (E.id === "card") { if (i === 0) { B.pauseT = s.t + 2; st(-0.03); out.push("다음 달 주문 넣기가 절반으로 줄어요"); } else if (i === 1) { const g = E.gap || 100; addLoan(s, "사업자대출", g, 0.07); B.wc += g; out.push(`운전자금 +${won(g)} (대출)`); } else { B.fast = true; out.push("입금이 빨라져요(두 달 걸리는 주문이 없어져요)", "수수료 −8%"); } }
      else if (E.id === "copy") { const it = B.items.find((x) => x.id === E.it), dif = () => { it.cp = Math.max(0, (it.cp || 0) - 2); it.difT = s.t + 6; out.push("따라 파는 곳 −2 · 여섯 달 동안 덜 따라붙어요"); };
        if (i === 0) { genCands(s, r); out.push("후보 셋이 나왔어요. 아이템에서 골라요"); }
        else if (i === 1 && it) { const c = E.cost ?? copyCost(s, it); if (s.cash < c) out.push("현금이 모자라 못 했어요"); else { s.cash -= c; addMoney(s, "exp", "구매대행 비용", c); B.mCost += c; out.push(`차별화 비용 −${won(c)}`); dif(); } } // 11-30 돈 들여: 판정 없이 확실히
        else if (i === 2 && it) { if (ok) dif(); else { it.cp = Math.max(0, (it.cp || 0) - 0.5); out.push("따라 파는 곳이 조금 줄었어요"); } }
        else if (it) out.push(`${it.n}: 판매자가 계속 늘어요`); }
      else if (E.id === "turn") { const it = B.items.find((x) => x.id === E.it); if (i === 0) { genCands(s, r); out.push("후보 셋이 나왔어요. 아이템에서 골라요"); } else if (i === 2) { B.posts += 1; star(B, 0.02); out.push("비교 글 +1 · 별점 +0.02"); if (it && B.mode >= 2) { it.inq = (it.inq || 0) + Math.max(1, Math.round(demandOf(s, it) * 0.5)); out.push(`${it.n} 문의가 조금 늘었어요`); } } else out.push("유행은 계속 식어요"); }
      else if (E.id === "gone") { if (i === 0) { genCands(s, r); out.push("후보 셋이 나왔어요. 아이템에서 골라요"); } else if (i === 1 && ok) { B.fresh = Math.min(s.t, (B.fresh ?? s.t) + 2); out.push("신선도 +2달(예고 글)"); } else if (i === 1) out.push("다음 달까지 새 상품을 골라야 해요"); else out.push("손님이 계속 줄어요. 새 아이템을 고르면 돌아와요"); }
      else if (E.id === "dump") { const it = B.items.find((x) => x.id === E.it); if (it && it.stock > 0 && i < 2) { const v = Math.round(it.stock * (it.cost || 0)), n = it.stock; if (i === 0) { const back = Math.round(v * 0.4); s.cash += back; addMoney(s, "inc", "구매대행 수입", back); B.mRev += back; addMoney(s, "exp", "구매대행 비용", v); B.mCost += v; out.push(`재고 ${n}개 정리 · +${won(back)} (들인 값 ${won(v)})`); } else { addMoney(s, "exp", "구매대행 비용", v); B.mCost += v; star(B, 0.05); out.push(`재고 ${n}개 사은품으로 · 별점 +0.05`); } it.stock = 0; B.coldL = (B.coldL || 0) + v; recAdd(B, it.id, { p: (i === 0 ? Math.round(v * 0.4) : 0) - v }); } else if (it) out.push(`식은 재고는 달마다 ${Math.round(BY_CHURN.cold.per * 100)}%씩 빠져요`); }
      else if (E.id === "renew") { if (i === 0 && ok) { B.bh = clamp(B.bh + 0.05, 0.5, 1.15); out.push("공급 조건이 좋아졌어요"); } else if (i === 0) { B.bh = clamp(B.bh - 0.15, 0.5, 1.15); out.push("공급가가 올랐어요(거래처 이익 −)"); } else { B.bh = clamp(B.bh - 0.07, 0.5, 1.15); out.push("공급가가 조금 올랐어요"); } }
      return out;
    },
  },
  eff(s, e, out) { // 장면 전용 효과 키: by_star 별점 ± · by_wc 운전자금 ± · by_post 비교 글 +
    const B = s.buying; if (!B) return;
    if (e.by_star) { star(B, e.by_star); out.push(`구매대행 별점 ${e.by_star > 0 ? "+" : ""}${e.by_star.toFixed(2)}`); }
    if (e.by_wc) { B.wc = Math.max(0, B.wc + e.by_wc); out.push(`운전자금 ${e.by_wc > 0 ? "+" : "−"}${won(Math.abs(e.by_wc))}`); }
    if (e.by_post) { B.posts += e.by_post; out.push(`비교 글 +${e.by_post}`); }
  },
  monthStart(s, r) {
    const B = s.buying, A = BY_BAL;
    B.csN = 0; B.bk = false; B.care = 0; B.mOrd = 0; B.mOrdU = 0; B.mRev = 0; B.mCost = 0; B.dry = false;
    B.fx0 = B.fx; B.fx = clamp(B.fx + (1 - B.fx) * A.fx.back + A.fx.sd * r.normal(), A.fx.lo, A.fx.hi);
    const old = B.q.filter((q) => q.t < s.t - 1); if (old.length) { B.q = B.q.filter((q) => q.t >= s.t - 1); if (old.some((q) => !q.re)) star(B, -0.03); /* 12-16 단골 주문만 밀린 달은 별점 그대로 */ B.expired = old.reduce((a, q) => a + q.n, 0); } else B.expired = 0;
    if (!B.items.length && !B.cands.length) genCands(s, r); // 처음에는 지인이 물어본 물건 셋
    if (B.fresh == null) B.fresh = s.t; // 12-06 신선도(새 판 · 예전 저장): 지금 달부터 센다
    B.reN = 0;
    if (BY_NEWAD.on) for (const it of B.items) { const a = B.mode >= 2 && !(B.haltT > s.t) && isNew(B, it) && adLv(B, it) > 0 ? 1 : 0; if (a) it.adOn = 1; else delete it.adOn; } // 이번 달 문의에 광고가 실린 신상(광고비는 이 표시가 있는 달에만 나간다)
    if (B.mode >= 2 && !(B.haltT > s.t)) { const rmp = SJ.ramp(s, "buying"); let auto = (B.staff || 0) * A.staff.cover;
      for (const it of B.items) { if (it.stock > 0) { it.inq = 0; continue; } it.inq = Math.max(0, Math.round((it.inq || 0) * 0.3 + demandOf(s, it) * rmp * (1 + 0.15 * r.normal()))); }
      reIn(s); // 12-16 단골 주문서: 직원 견적보다 먼저(난수를 쓰지 않는다. 문의를 만드는 난수 차례는 예전 그대로)
      for (const it of B.items) { if (it.stock > 0) continue;
        if (auto > 0 && it.inq > 0) { const n = Math.min(it.inq, auto), ok = Math.round(n * conv(s, it)); it.inq -= n; auto -= n; if (ok > 0) B.q.push({ it: it.id, n: ok, fxq: B.fx, t: s.t, ...uTag(it) }); } } } // 직원이 견적을 먼저 보낸다
  },
  month(s, r, notes, scenes) {
    const B = s.buying, A = BY_BAL, P = pi(s), corpDip = B.corpT != null ? A.gate.corpDip : 1; let rev = 0, cost = 0, pool = 0; const FE = { ref: 0, ord: 0, stk: 0, dl: 0 }; // pool: 준비금·운전자금에서 이미 나간 손실(현금에서 다시 빼지 않는다)
    // 1) 소개비(소개형)
    if (B.mode === 1) { const it = B.items[0], n = Math.round(B.posts * r.range(A.click[0], A.click[1]) * (it ? 0.6 + 0.4 * trend(it) * it.mg : 0.5) * (1 + (s.st.write || 0) / 200) * SJ.ramp(s, "buying") * freshMul(s)); const v = n * A.ref * P * kOf("ref") * heat(s); rev += v; FE.ref += feeOf("ref", v); B.clicks = n; }
    // 2) 입금: 상품값은 운전자금으로, 수수료는 현금으로. 반품은 준비금에서
    const csLack = B.mode >= 2 ? Math.max(0, csNeed(B) - B.csN) : 0, noBook = B.mode >= 2 && !B.bk && !taxHelp(s); let paidN = 0, paidFee = 0, retN = 0, lateN = 0;
    for (const o of B.orders.slice()) { if (o.due > s.t) continue; B.orders = B.orders.filter((x) => x !== o); B.wc += o.out; if (o.kind) continue;
      const nr = Math.min(o.n, Math.max(0, Math.round(o.n * o.ret * (csLack ? 1.5 : 1) * (1 + 0.4 * r.normal())))), fee = o.fee * heat(s) * (1 - nr / o.n) * corpDip * (noBook ? 1 - A.leak : 1), H = hiOf(o), xc = (o.x || 0) * (1 - nr / o.n) * corpDip * (noBook ? 1 - A.leak : 1), dn = H.disp > 0 && r.chance(Math.min(0.9, H.disp * o.n)) ? 1 : 0, dv = dn ? A.unit * uOf(o) * P * BY_HI.dispL : 0, lossR = nr * A.retLoss * H.loss * P + dv; if (dn) notes.push(`구매대행: ${jo(o.nm, "이", "가")} 상한 채로 도착했어요. ${won(Math.round(dv))}을 물어 줬어요.`); FE.ord += xc;
      paidN += o.n; paidFee += fee; rev += fee; const ov = o.n * A.ovh * H.ovh * P * mod(s, "byShip", 1); cost += ov; retN += nr; recAdd(B, o.it, { n: o.n, p: fee - ov - lossR, r: nr, x: xc });
      if (lossR > 0) { const a = Math.min(B.rsv, lossR), b = Math.min(B.wc, lossR - a); B.rsv -= a; B.wc -= b; pool += a + b; if (lossR - a - b > 0.5) lateN += nr; cost += lossR; } // 준비금 → 운전자금 차례. 모자란 몫은 아래 정산에서 현금으로 나가고 '늦은 환불'이 된다
      if (o.cat) B.spec[o.cat] = clamp((B.spec[o.cat] || 0) + o.n / 20, 0, 100);
    }
    if (paidN) star(B, clamp((0.05 - retN / paidN) * 0.3, -0.03, 0.015));
    if (lateN) { B.late += 1; star(B, -0.08); notes.push(`구매대행: 환불 준비금이 모자라 ${lateN}건의 환불이 늦었어요. 신고가 들어왔어요.`); }
    if (csLack) { star(B, -0.05 * csLack); notes.push("구매대행: 배송 문의에 답을 못 했어요. 반품이 늘고 별점이 내려갔어요."); }
    if (noBook) { B.unbk++; if (paidN && Math.round(paidFee * A.leak / (1 - A.leak)) >= 1) /* 12-12 0만이면 줄을 안 낸다 */ notes.push(`구매대행: 정산을 안 맞춰 봤어요. 수수료 ${won(Math.round(paidFee * A.leak / (1 - A.leak)))}쯤이 샜어요.`); }
    // 3) 재고 판매(직접 매입 · 몰래 들인 재고)
    let ship = shipCap(B), soldM = 0, stockRev = 0, soldW = 0; const Ks = kOf("stk") * BZ.kStk(s); /* 12-17 사업형 재고 마진 배율 */
    if (!(B.haltT > s.t)) for (const it of B.items) { if (!(it.stock > 0)) continue; const n = Math.min(it.stock, ship, Math.round(demandOf(s, it) * conv(s, it) * (it.gray ? A.smug.mult : A.m3.mult) * (1 + 0.15 * r.normal()))); if (n <= 0) continue; ship -= n; it.stock -= n; soldM += n; const u = uOf(it), H = hiOf(it); soldW += n * H.w;
      const price = A.unit * u * P * (u > 1 ? A.m3.buy + (A.m3.price[0] - A.m3.buy + A.m3.price[1] * it.mg) * H.pm : A.m3.price[0] + A.m3.price[1] * it.mg) * cpPrice(it, B), net = price * (1 - A.m3.mkt) - A.m3.pack * H.pack * P - price * retRate(s, it) * 0.3 - it.cost, mk = n * Math.max(net, 0) * Ks * corpDip * heatBig(s), rv = n * (it.cost + Math.max(net, 0) * Ks * corpDip * heatBig(s) + Math.min(net, 0)), xc = feeOf("stk", mk); FE.stk += xc; if (copyOn()) { it.mv = (it.mv || 0) + n; it.pf = (it.pf || 0) + n * Math.max(net, 0) * Ks * corpDip; } stockRev += rv; rev += rv; cost += n * it.cost; pool += n * it.cost; recAdd(B, it.id, { n, p: rv - n * it.cost, x: xc });
      if (H.disp > 0 && r.chance(Math.min(0.9, H.disp * n))) { const v = it.cost * BY_HI.dispL; cost += v; recAdd(B, it.id, { p: -v }); notes.push(`구매대행: ${jo(it.n, "이", "가")} 배송 중에 상했어요. ${won(Math.round(v))}을 물어 줬어요.`); } } // 재고 값은 살 때 이미 나갔다(장부에는 팔릴 때 원가로 적는다)
    B.sold += soldW; B.shipLast = soldM;
    if (B.items.some((it) => it.gray && it.stock > 0) && r.chance(A.smug.p)) { const f = Math.round(A.smug.fine * P); cost += f; const lost = punish(s, "신고 없이 들여온 재고가 문제가 됐다."); notes.push(`구매대행: 개인 통관으로 들인 재고가 문제가 됐어요. ${won(f)}을 물어냈고 그 재고는 못 쓰게 됐어요. ${lost ? "등록도 잃었어요." : "석 달 동안 판매가 멈춰요."}`); }
    // 4) 수입 유통사: 거래처
    let pro = null;
    if (B.mode >= 4) { const M = A.m4, served = Math.min(B.dl, dealerSelf(s) + B.staff * M.team), dRev = Math.round(served * M.per * DAY.perX(s) * P * kOf("dl") * BZ.kDl(s) * BZ.dlF(s) * B.bh * heatBig(s) * (B.haltT > s.t ? 0.5 : 1) * (1 + 0.08 * r.normal())); /* 판매 정지 중에는 거래처 납품이 절반 */ rev += dRev; FE.dl += feeOf("dl", dRev); pro = { served, dRev };
      if (B.renewT != null && s.t >= B.renewT && !scenes.some((x) => x.kind === "event")) { B.renewT = s.t + M.renew; s._byEv = { id: "renew" }; scenes.push({ kind: "event", tag: "구매대행", title: "공급 계약 갱신", text: "브랜드 본사가 새 계약서를 보냈다. 공급가가 조금 올랐고, 최소 주문량 조항이 새로 생겼다. 서른 장이다.", onChoose: "by_ev", choices: [{ t: "조항을 원문으로 읽고 다시 협상한다", check: { stat: "lang", dc: 70 }, ok: { text: "최소 주문량을 분기 단위로 바꿨다. 공급가도 조금 깎았다.", eff: {} }, ng: { text: "내가 고친 문장이 오히려 불리한 뜻이었다. 그쪽 안대로 서명했다.", eff: { mental: -3 } } }, { t: "그대로 서명한다", eff: {}, text: "삼 년을 더 받았다. 조건은 그쪽이 정했다." }] }); } }
    // 5) 고정비: 광고 · 월급 · 창고
    if (B.mode >= 2 && B.ad) cost += A.ad[B.ad] * P;
    let adNew = 0; if (BY_NEWAD.on && B.mode >= 2 && !(B.haltT > s.t)) for (const it of B.items) { if (!isNew(B, it) || !adLv(B, it) || !(it.adOn || (B.mode >= 3 && (it.stock > 0 || it.mv > 0)))) continue; it.adM = (it.adM || 0) + 1; it.adL = Math.max(it.adL || 0, adLv(B, it)); const c = (B.adN || 0) > (B.ad || 0) ? adNewCost(s) : 0; if (c > 0) { adNew += c; cost += c; it.adC = (it.adC || 0) + c; recAdd(B, it.id, { p: -c }); } } // 12-16 신상 광고: 광고가 실린 신상 하나마다
    if (B.staff) { cost += B.staff * A.staff.wage[B.mode - 1] * P; const lack = Math.max(0, careNeed(B) - B.care); if (lack > 0) { let q = 0; for (let i = 0; i < Math.min(B.staff, lack * A.staff.careEach); i++) if (r.chance(A.staff.quitP)) q++; if (q) { B.staff = Math.max(0, B.staff - q); notes.push(`구매대행: 못 챙긴 사이 직원 ${q}명이 그만뒀어요.`); } else { notes.push("구매대행: 이번 달 사람 챙기기가 모자랐어요. 주문 실수가 나왔어요."); } star(B, -0.04 * lack); } }
    if (B.up.wh || B.g.wh) cost += (B.g.wh ? A.gate.rent : A.m3.rent) * P;
    // 6) 심사·등록
    if (B.regT != null && s.t >= B.regT) { B.regT = null; notes.push(toMode2(s) ? "구매대행: 통관 등록이 끝났어요. 주문 대행을 시작해요." : `구매대행: 등록 세 가지가 끝났어요. 운전자금 ${won(A.wc0 * P)}을 넣으면 주문 대행을 시작해요.`); }
    if (B.upT != null && s.t >= B.upT) { B.upT = null; B.up.imp = true; notes.push("구매대행: 수입 신고를 마쳤어요. 다음은 창고예요."); }
    if (B.corpT != null && s.t >= B.corpT) { B.corpT = null; B.g.corp = true; notes.push("구매대행: 법인 이름으로 등록 세 가지를 다시 마쳤어요. 관문 1/4."); log(s, "구매대행을 법인으로 옮겼다.", "work"); }
    // 7) 아이템: 유행·인증 위험·글이 낡는다
    B.posts *= A.postDecay; B.rating += (4.4 - B.rating) * 0.05;
    for (const it of B.items.slice()) { it.age++;
      if (BY_NEWAD.on && it.adM && it.adR == null && !isNew(B, it)) { const T = BY_NEWAD.hit; it.adR = r.chance(clamp(T.p + (1 - it.comp) * T.comp + (it.adL || 1) * T.lv, 0, 0.95) * Math.min(1, it.adM / BY_NEWAD.mo)) ? 1 : 0; delete it.adOn; notes.push(it.adR ? `구매대행: ${it.n} 신상 광고가 끝났는데도 찾는 사람이 이어져요(문의 +${Math.round((T.up - 1) * 100)}%).` : `구매대행: ${it.n} 신상 광고가 끝나자 문의도 같이 줄었어요.`); } /* 석 달이 끝난 달에 한 번 갈린다 */ if (BY_REC.on && copyOn()) it.cpM = Math.max(it.cpM || 0, sellers(it)); if (it.age === it.life - 6 && !churnOn()) notes.push(`구매대행: ${it.n}의 유행이 식기 시작했어요. 다음 아이템을 찾아 둬요.`); if (it.age === it.life + 1 && !(churnOn() && churnTurn(s, it, notes, scenes))) notes.push(`구매대행: ${jo(it.n, "은", "는")} 이제 거의 안 팔려요.`);
      if (B.mode >= 2 && B.mode < 3 && it.cert > 0.05 && r.chance(it.cert * 0.08 * mod(s, "byCert", 1))) { const f = Math.round(80 * P); cost += f; B.items = B.items.filter((x) => x !== it); it.rc = it.rc || { n: 0, p: 0, r: 0 }; it.rc.p -= f; recClose(s, it, "cert"); star(B, -0.1); notes.push(`구매대행: ${jo(it.n, "이", "가")} 인증 문제로 판매가 막혔어요. ${won(f)}을 물어냈어요.`); } }
    if (churnOn()) churnMonth(s, r, notes, scenes); // 12-06 아이템이 빨리 바뀐다(식은 재고 · 신선도 · 발굴 보조)
    if (copyOn()) copyMonth(s, r, notes, scenes); // 11-30 따라잡힘
    if (D.BY_BIZ_ON && (BZ.BY_BIZ.trial || 0) > 0 && cvAge(s) < 12) { const tc = Math.round(BZ.BY_BIZ.trial * P); s.cash -= tc; addMoney(s, "exp", "구매대행 비용", tc); B.mCost = (B.mCost || 0) + tc; if (!B.trS) { B.trS = 1; notes.push(`구매대행: 샘플을 사 보고 광고를 시험하느라 이번 달 ${won(tc)}이 나갔어요. 처음엔 다들 이렇게 배워요.`); } } /* 12-17 대표 "1년 차 거의 똔똔, 마이너스도 됨(−50까진 말고)": 첫 12달 샘플·광고 시험 비용 */
    cvNote(s, notes); /* 12-17 하락형: 해가 바뀔 때 한 줄 */
    subTick(s, notes, scenes); // 12-16 작은 단계 해금(단골 주문서 · 묶음 배송)
    if (D.BY_STAGE_ON) stageTick(s, notes, scenes); // 11-30 보드 두 가지(직접 매입형에 들어간 달에 해금 장면 한 번)
    if (B.mode >= 2 && B.q.length && B.dry) { B.dryM++; notes.push(`구매대행: 운전자금이 바닥나 견적 ${quoted(B)}건의 주문을 못 넣었어요. 다음 달에는 환율이 달라져요.`); }
    if (B.expired) notes.push(`구매대행: 기한이 지난 견적 ${B.expired}건이 취소됐어요.`);
    if (!B.gift && B.mode >= 2 && (s.sj?.rp?.buying?.sen || 0) >= 2 && B.items.length < slots(B)) { // 11-28 선배가 넘겨준 아이템: 경쟁·반품·인증 위험이 낮고 숫자를 다 적어 준다
      const cat = cats(B)[0] || "문구"; let it = mkItem(s, r, cat), g = 0; while (B.items.some((x) => x.n === it.n) && g++ < 6) it = mkItem(s, r, cat); if (B.items.some((x) => x.n === it.n)) { let v = 2; const base = it.n; while (B.items.some((x) => x.n === it.n) && v < 9) it.n = `${base} · 판본 ${v++}`; } /* 12-01 QA: 선배 아이템도 같은 이름이면 판본을 붙인다 */
      it.mg = Math.max(it.mg, 1); it.comp = Math.min(it.comp, 0.3); it.ret = Math.min(it.ret, 0.05); it.cert = 0; it.life = Math.max(it.life, 30); delete it.see; it.from = "c136"; if (BY_REC.on) { it.t0 = s.t; it.rc = { n: 0, p: 0, r: 0 }; } B.items.push(it); B.spec[it.cat] = B.spec[it.cat] || 0; B.gift = s.t + 1; freshNow(s);
      const nm = CHAR.c136?.name || "선배"; notes.push(`구매대행: ${nm} 선배가 단골 아이템 하나를 넘겨줬어요. ${it.cat} · ${it.n}. "제 단골이 찾던 물건인데 저는 문구만 해서요. 숫자는 다 적어 놨어요."`); log(s, `선배가 넘겨준 아이템: ${it.n}`, "work"); }
    DAY.month(s, r, notes, scenes, () => goodCand(s, r)); // 12-12 낮의 일(수입은 B.mRev 로 더해 이번 달 이익에 잡힌다)
    { const j = B.fx - (B.fx0 || B.fx), st = B.mode >= 4 && B.proT === s.t ? 4 : B.mode >= 3 && B.m3T === s.t ? 3 : 0; /* 12-20 미니게임 페이즈: 환율이 크게 뛴 달(지난 판에서 BY_MG3.gap 달 뒤부터) · 직접 매입형 · 수입 유통사가 된 달 */
      if (st || (B.mode >= 2 && j >= BY_MG3.jump && s.t - (+s.mgp?.once?.buying3 || -99) >= BY_MG3.gap)) MGP.event(s, "buying3", { job: "buying", st, fx: B.fx, fx0: B.fx0 || B.fx, up: Math.round(Math.max(0, j) * 1000) / 10, items: B.items.slice(0, 4).map((x) => x.n) }, s.t); }
    // 8) 사건
    if (s.t - B.evT >= A.ev.gap && r.chance(A.ev.p) && !scenes.some((x) => x.kind === "event")) { const sc = ev(s, r); if (sc) { B.evT = s.t; scenes.push(sc); } }
    // 9) 정산
    const feeT = Math.round(FE.ref + FE.ord + FE.stk + FE.dl), feeL = feeRows(FE); rev = Math.round(rev); cost = Math.round(cost); s.cash += rev - cost + pool; addMoney(s, "inc", "구매대행 수입", rev + feeT); addMoney(s, "exp", "구매대행 비용", cost); // rev 는 판매비용을 뗀 값. 장부에는 떼기 전 수입과 뗀 돈을 나란히 적는다(남는 돈은 같다)
    if (BY_FEE.on) { if (feeT > 0) addMoney(s, "exp", BY_FEE.label, feeT); noteOwn(s, BY_FEE.label, feeT > 0 ? feeL : []); }
    const profit = rev - cost + B.mRev - B.mCost; B.best = Math.max(B.best, B.mOrd); B.ordH = [...(B.ordH || []), B.mOrd].slice(-3); B.best3 = Math.max(...B.ordH); B.ordU = [...(B.ordU || []), B.mOrdU || 0].slice(-3);
    B.months++; B.cum += profit; B.last = { profit, paidN, paidFee: Math.round(paidFee), retN, ord: B.mOrd, soldM, stockRev: Math.round(stockRev), pro, clicks: B.clicks || 0, fx: B.fx, ...(BY_FEE.on ? { feeT, fee: feeL } : {}), ...(adNew ? { adNew: Math.round(adNew) } : {}) };
    B.hist.push(profit); if (B.hist.length > 24) B.hist.shift();
    BZ.month(s, r, notes, scenes); /* 12-17 사업형: 낡음 · 판 붐빔 한 줄 · 넘겨받고 싶다는 연락(꺼져 있으면 아무 일도 안 한다) */
    UND.fxNote(s, "buying", B, notes, UND_NOTE); // 11-28 이해도 문턱을 넘은 달에 한 줄(스위치가 꺼져 있으면 아무 일도 안 한다)
    return rev - cost;
  },
  value(s) { const B = s.buying; if (!B) return 0; if (BZ.on()) return BZ.value(s); /* 12-17 사업형: 지금 넘기면 받는 돈 */ const h = (B.hist || []).slice(-6), avg = h.length ? h.reduce((a, b) => a + b, 0) / h.length : 0; return Math.round((B.wc || 0) + (B.rsv || 0) + tied(B) + stockVal(B) + (B.dep || 0) + (B.flt || 0) * 0.85 + (B.mode >= 4 ? Math.max(0, avg) * 18 : B.mode === 3 ? Math.max(0, avg) * 6 : 0)); },
  passive(s) { const B = s.buying; if (!B || B.mode < 3 || !B.staff) return 0; const h = B.hist.slice(-6); return h.length ? Math.max(0, h.reduce((a, b) => a + b, 0) / h.length) * (B.mode >= 4 ? DAY.pasX(s, 0.6) : 0.3) : 0; },
  todos(s) {
    const B = s.buying, t = [], P = pi(s);
    if (B.mode === 1) { if (B.regN >= 3 && B.regT == null) t.push({ lv: 1, text: `구매대행: 운전자금 ${won(BY_BAL.wc0 * P)}을 넣으면 주문 대행을 시작해요` }); else if (B.postN >= BY_BAL.postNeed && B.regT == null) t.push({ lv: 1, text: `구매대행: 등록 세 가지 ${B.regN}/3` }); else if (B.postN < BY_BAL.postNeed) t.push({ lv: 0, text: `구매대행: 비교 글 ${B.postN}/${BY_BAL.postNeed}편` }); return t; }
    if (B.staff && B.care < careNeed(B)) t.push({ lv: 2, text: `구매대행: 사람 챙기기 ${B.care}/${careNeed(B)}` });
    if (B.q.length) t.push(B.wc < qMin(s) ? { lv: 2, text: `구매대행: 운전자금이 바닥났어요. 견적 ${quoted(B)}건이 기다려요` } : { lv: 2, text: `구매대행: 확정된 견적 ${quoted(B)}건의 주문을 넣어요(이번 달 환율${(B.reN || 0) > 0 && B.q.some((q) => q.re) ? ` · 단골 ${B.q.reduce((a, q) => a + (q.re ? q.n : 0), 0)}건 포함` : ""})` });
    if (inqAll(B) >= 5) t.push({ lv: 1, text: `구매대행: 문의 ${inqAll(B)}건에 견적을 보내요` });
    if (B.csN < csNeed(B)) t.push({ lv: 2, text: `구매대행: 배송 문의 답하기 ${B.csN}/${csNeed(B)}` });
    if (!B.bk && !taxHelp(s) && (B.orders.length || B.shipLast)) t.push({ lv: 1, text: "구매대행: 이번 달 정산 대조가 남았어요" });
    if (B.rsv < rsvNeed(s) * 0.6 && inflight(B) > 0) t.push({ lv: 1, text: `구매대행: 환불 준비금이 얇아요(권장 ${won(rsvNeed(s))})` });
    if (!B.items.length || B.items.every((it) => (churnOn() ? it.age >= 3 && trend(it) < 0.6 : it.age >= it.life - 6))) t.push({ lv: 1, text: "구매대행: 유행이 식어 가요. 다음 아이템을 찾아요" }); // 12-06 수명이 짧아져 '식기 시작'은 유행 60% 아래로 본다
    if (churnOn() && B.items.length && freshAge(s) >= fWarn()) t.push({ lv: freshAge(s) >= fRed() ? 2 : 1, text: `구매대행: 마지막 새 상품이 ${freshAge(s)}달 전이에요. 새 아이템을 골라요` }); // 12-06 신선도
    if (copyOn()) { const red = B.items.find((it) => cpState(it) === 2 && cpFee(it, B) < 0.999); if (red) /* 12-01 수입 유통사처럼 판매자가 마진을 못 깎는 방식이면 갈아타라고 하지 않는다 */ t.push({ lv: 1, text: `구매대행: ${jo(red.n, "은", "는")} 레드오션이에요. 새 아이템을 찾아요` }); }
    if (B.mode >= 3 && B.items.some((it) => trend(it) > 0.5 && !(it.stock > 0))) t.push({ lv: 1, text: "구매대행: 재고가 떨어진 아이템이 있어요" });
    return t;
  },
  stopNote: (s) => BZ.stopNote(s), /* 12-17 사업형: 접기 확인 창에 '넘기면 권리금' 한 줄 */
  onStart(s) { const B = s.buying; if (!B) return; B.fresh = s.t; B.frW = 0; }, // 12-06 QA: 처음 열 때 · 접었다 다시 열 때 신선도는 그 달부터 센다
  onStop(s) { // 접기: 통장·묶인 돈·보증금은 넣을 때처럼 장부 없이 현금으로 돌아온다. 거래처는 자동으로 정리되고 묶인 물량은 70%, 재고는 값의 60%쯤만 건진다(못 건진 몫은 손실로 적는다)
    const B = s.buying, M = BY_BAL.m4; if (!B) return; const pure = Math.round((B.wc || 0) + (B.rsv || 0) + tied(B) + (B.dep || 0)); s.cash += pure;
    const fltBack = Math.round((B.flt || 0) * M.back), fltLoss = Math.round(B.flt || 0) - fltBack; s.cash += fltBack; if (fltLoss > 0) addMoney(s, "exp", "구매대행 비용", fltLoss);
    const sv = Math.round(B.items.reduce((a, it) => a + (it.stock || 0) * (it.cost || 0), 0)), sGet = Math.round(stockVal(B) * M.stockBack); if (sv > 0) { s.cash += sGet; addMoney(s, "inc", "구매대행 수입", sGet); addMoney(s, "exp", "구매대행 비용", sv); }
    Object.assign(B, { wc: 0, rsv: 0, orders: [], q: [], dep: 0, flt: 0, staff: 0, dl: 0, ad: 0, adN: 0, mode: 1, up: { imp: false, wh: false, cert: false }, upT: null, g: { corp: false, cert: false, wh: false, deal: false }, corpN: 0, corpT: null, proT: null, renewT: null }); for (const it of B.items) { it.stock = 0; it.gray = false; it.inq = 0; } },
  migrate(s, T) { for (const k of ["posts", "postN", "regN", "wc", "rsv", "seq", "deep", "oseq", "done", "sold", "best", "best3", "mOrd", "csN", "unbk", "ad", "staff", "hired", "care", "late", "dryM", "revoked", "shady", "dep", "corpN", "dealT", "flt", "dl", "cutT", "zeroT", "narrowT", "haltT", "pauseT", "months", "cum", "mRev", "mCost", "shipLast", "adN"]) if (!Number.isFinite(T[k])) T[k] = 0; if (!Array.isArray(T.ordU)) T.ordU = []; /* 12-16 신상 광고 단계 · 석 달 주문 값(단가 배율) */ if (!(T.bh > 0)) T.bh = 1; if (!(T.fx0 > 0)) T.fx0 = T.fx > 0 ? T.fx : 1; if (!Number.isFinite(T.evT)) T.evT = -99; /* 11-28 예전 저장에 없는 숫자 항목 */
    if (!T.v) T.v = 1; T.items = T.items || []; T.cands = T.cands || []; T.orders = T.orders || []; T.q = T.q || []; T.hist = T.hist || []; T.spec = T.spec || {}; T.up = T.up || { imp: false, wh: false, cert: false }; T.g = T.g || { corp: false, cert: false, wh: false, deal: false }; if (!(T.fx > 0)) T.fx = 1; if (!(T.rating > 0)) T.rating = 4.4; if (!T.mode) T.mode = 1; if (!Number.isFinite(T.fresh)) { T.fresh = s?.t ?? 0; T.chT = s?.t ?? 0; T.coldT = (s?.t ?? 0) + 3; } if (!Number.isFinite(T.reN)) T.reN = 0; if (!Number.isFinite(T.reAll)) T.reAll = 0; if (!Array.isArray(T.rec)) T.rec = []; if (!Number.isFinite(T.recN)) T.recN = T.rec.length; subOf(T); /* 12-16 작은 단계: 예전 저장은 이미 넘은 문턱을 본 것으로(−1) */ /* 12-06 신선도: 예전 저장은 지금 달로(불러오자마자 벌 받지 않게). QA: 식은 재고는 석 달 유예 · 회전 장면은 넉 달 쉼 */ },
  milestones: [
    { key: "by_first", title: "첫 다섯 건", test: (s) => (s.buying?.done || 0) >= 5, lines: ["주문 다섯 건을 넣었다. 통장에서 내 돈이 먼저 나갔다.", "3주 뒤, 수수료 다섯 건이 한꺼번에 들어왔다."] },
    { key: "by_m40", title: "월 40건", test: (s) => (s.buying?.best || 0) >= 40, lines: ["한 달에 마흔 건을 넣었다.", "주문이 늘수록 통장이 먼저 비었다. 표에 입금 예정일 칸을 하나 더 만들었다."] },
    { key: "by_shop", title: "분야 상점", test: (s) => (s.buying?.mode || 0) >= 3, lines: ["창고에 첫 상자가 들어왔다.", "이제 대신 사 주는 사람이 아니다. 들여와 파는 사람이다."] },
    { key: "by_co", title: "수입 유통사", test: (s) => (s.buying?.mode || 0) >= 4, lines: ["해외 브랜드의 국내 공급 계약서에 서명했다.", "법인 통장에 처음으로 억 단위 숫자가 찍혔다. 대부분 물건값이다."] },
    { key: "by_end_co", end: true, kind: "good", epi: "수입 유통사는 지금도 돌아간다. 새 직원에게는 반품 조건부터 원문으로 읽게 한다.", title: "내 이름으로 들여오는 회사", test: (s) => (s.buying?.mode || 0) >= 4 && (s.buying.dl || 0) >= 8 && s.t - (s.buying.proT ?? s.t) >= 60, lines: ["공급 계약을 맺은 지 다섯 해가 지났다. 거래처는 여덟 곳을 넘었다.", "창고에는 내가 고른 물건만 들어온다."] },
    { key: "by_end_solo", end: true, kind: "good", epi: "회사로 키우지는 않았다. 밤 11시에 통관 번호를 맞추는 일은 지금도 내가 한다.", title: "밤 11시의 주문 표", test: (s) => { const B = s.buying; return !!B && B.mode <= 2 && !B.hired && B.months >= 120 && B.done >= 2000 && B.late <= 6 && !B.revoked; }, lines: ["혼자서 십 년, 이천 건을 넘겼다.", "큰돈은 아니었다. 환불이 늦은 적은 거의 없다."] },
    { key: "by_end_lost", end: true, kind: "bad", epi: "주문은 늘었는데 통장은 비어 있었다. 구매대행은 거기서 멈췄다.", title: "먼저 빈 통장", test: (s) => { const B = s.buying; return !!B && B.months >= 12 && ((B.revoked || 0) >= 1 || ((B.dryM || 0) >= 10 && (B.late || 0) >= 4)); }, lines: (s) => { const B = s?.buying || {}; return (B.dryM || 0) >= 10 && (B.late || 0) >= 4 ? ["운전자금이 바닥난 달이 열 번, 늦은 환불이 네 번을 넘었다.", "남은 것은 신고 내역과 못 넣은 견적이었다."] : ["판매 등록이 취소됐다. 세 가지를 처음부터 다시 넣을 힘이 남지 않았다.", "남은 것은 신고 내역과 못 넣은 견적이었다."]; } },
  ],
  synergy: [
    { id: "by_insta", kind: "good", n: "구매대행 × 인별", need: "구매대행 + 인별", desc: "개봉 사진이 비교 글을 읽게 해요(문의 +)", test: (s) => !!s.sj?.active?.includes("buying") && !!s.sj?.active?.includes("insta") },
    { id: "by_night", kind: "bad", n: "밤 11시 주문 × 회사", need: "구매대행 + 회사 다니는 중", desc: "해외 시간에 맞춰 밤에 주문을 넣어요. 주문을 넣은 달은 스태미너가 더 들어요", test: (s) => !!s.sj?.active?.includes("buying") && emp(s) && (s.buying?.mode || 0) >= 2 },
  ],
  traits: [ // 12-09 성향 카드 숨은 특성(구매대행을 시작하면 공개). 키는 위 reach·conv·retRate·정산(byShip)·인증 막힘(byCert)에서 읽는다
    { trait: "frugal", t: "포장재까지 아낀다: 구매대행 포장·결제 비용 −10%", m: { byShip: 0.9 } },
    { trait: "sheepherd", t: "상품 설명을 수십 번 고쳐 쓴다: 구매대행 구매 전환 +3%p", m: { byConv: 0.03 } },
    { trait: "cfo", t: "인증 서류부터 본다: 구매대행 인증 문제로 막힐 확률 −30%", m: { byCert: 0.7 } },
    { trait: "performance", t: "검색 광고를 돌린다: 구매대행 문의 +8%", m: { byReach: 1.08 } },
    { trait: "overseas", t: "현지 설명서를 그대로 읽는다: 구매대행 반품 −10%", m: { byRet: 0.9 } },
    { trait: "romantic", t: "후기만 보고 물건에 반한다: 구매대행 반품 +10%", m: { byRet: 1.1 } },
  ],
};

// ───────── 12-20 미니게임 페이즈 '언제 결제해요?'(mg2/buying3.js · 재미 재검토 5번 ②) ─────────
// 뜨는 때: 주문 대행형부터 환율이 한 달 새 BY_MG3.jump 이상 뛴 달(지난 판에서 BY_MG3.gap 달 뒤부터) + 직접 매입형 · 수입 유통사가 된 달. 한 해 판 수 한도는 mg_phase.js 가 본다. 난수를 쓰지 않는다.
// 대성공: 환율이 뛴 달이면 다음 달 환율에서 오른 몫의 BY_MG3.cut 만큼을 덜어 낸다(환율 위아래 끝 BY_BAL.fx 안). 단계가 오른 달이면 별점 +BY_MG3.star. 그 밖은 지금 그대로.
export const BY_MG3 = { jump: 0.045, gap: 36, cut: 0.4, star: 0.02 }; /* 12-20 봇: 3.5%·15달 → 판당 14번, 4.5%·24달 → 8.8번이라 36달 · 대성공 파이어 +10%p 라 덜어 내는 몫 0.5 → 0.4 */
const BY_MG3_ST = { 3: ["첫 재고 결제 주간", "창고에 들일 첫 물량 결제 네 건이 이번 주에 몰렸다. 환율은 날마다 흔들린다. 결제 버튼을 누르는 날이 곧 원가다."], 4: ["첫 공급 물량 결제 주간", "브랜드 본사에 보낼 첫 공급 물량 결제 네 건이 이번 주에 몰렸다. 액수가 크다. 하루 차이가 몇십만 원이다."] };
MGP.reg("buying3", {
  job: "buying", kind: "ev", stat: "num", tag: "환율", name: () => "언제 결제해요?",
  head: (s, d) => (d.st ? BY_MG3_ST[d.st][0] : "환율이 한 달 새 크게 뛰었다"),
  sub: (s, d) => (d.st ? "결제 네 건, 마감은 화·수·목·금이다." : `지난달보다 ${d.up || 3.5}% 올랐다. 이번 주 해외 매입 결제 네 건이 남았다.`),
  gain: "싸게 결제하면 오른 환율 부담을 덜어요. 못 해도 지금보다 나빠지지 않아요. 건너뛰면 보통 결과예요.",
  ctx: (s, d) => ({ fx: d.fx || 1, up: d.st ? 2.5 : d.up || 3.5, items: d.items || [] }),
  scene: (s, d) => ({ title: d.st ? BY_MG3_ST[d.st][0] : "환율이 뛰었다", bg: "dealing",
    text: d.st ? BY_MG3_ST[d.st][1] : `아침 뉴스 첫 줄이 환율이다. 한 달 새 ${d.up || 3.5}% 올랐다. 이번 주 안에 치러야 할 해외 매입 결제가 네 건 남았다. 오늘 다 치를 수도, 내려오길 기다릴 수도 있다.`,
    yes: "뉴스와 그래프를 보며 날을 고른다", no: "오늘 한꺼번에 결제한다", noText: "네 건을 한꺼번에 결제했다. 오른 만큼 원가가 올랐다." }),
  great(s, d, L) { const B = s.buying; if (!B) return;
    if (!d.st && d.fx > d.fx0 && (Math.abs(B.fx - d.fx) < 1e-9 || Math.abs((B.fx0 || 0) - d.fx) < 1e-9)) { B.fx = clamp(Math.round((B.fx - (d.fx - d.fx0) * BY_MG3.cut) * 10000) / 10000, BY_BAL.fx.lo, BY_BAL.fx.hi); L.push(`오른 환율 부담을 ${Math.round(BY_MG3.cut * 100)}% 덜었어요(이번 달 환율)`); } /* 장면은 달 마감 뒤(다음 달 환율이 이미 정해진 뒤)에 선다: 그 달 환율에서 오른 몫의 절반을 뺀다 */
    else if (d.st) { star(B, BY_MG3.star); L.push(`구매대행 별점 +${BY_MG3.star.toFixed(2)}`); } },
  said: (s, d, t) => ({ great: "'내릴 듯'인 날 오후까지 기다렸다가 결제했다. 뛴 환율이 내려온 자리에서 네 건을 다 치렀다.", good: "대부분 내려온 날에 치렀다. 한 건은 조금 일찍 눌렀다.", mid: "절반쯤은 비싼 날에 눌렀다. 주 평균쯤에 치렀다.", fail: "기다리다 마감에 몰렸다. 급행 수수료까지 붙었다." })[t] || "",
  card: (s) => { const c = Math.max(5, Math.round(10 * (SYN.pi(s) || 1) / 5) * 5); return { title: "거래 은행 담당자의 전화", bg: "dealing", text: "결제 날짜를 고르는 걸 지켜본 거래 은행 담당자가 전화했다. \"외화 결제가 잦으시네요. 다음 달에 환율 설명회가 있는데 오실래요? 자리값만 내시면 돼요.\"",
    choices: [{ t: `설명회에 간다 (−${won(c)} · 다음 달 행동력 −1)`, eff: { cash: -c, cashAs: "구매대행 비용", ap: -1, stat: { num: 0.6, lang: 0.3 } }, text: "두 시간 동안 그래프를 봤다. 결제 날짜를 정하는 기준이 하나 생겼다." }, { t: "지금 하던 대로 한다", eff: {}, text: "고맙다고 하고 전화를 끊었다." }] }; },
  ask: () => ({ title: "\"값 오르는 거예요?\"", bg: "online", text: "단골 손님 메시지다. \"환율 올랐다던데, 다음 주문부터 값 오르나요?\"",
    choices: [{ t: "사정을 적은 공지를 올린다 (멘탈 −1)", eff: { mental: -1 }, text: "\"이번 달은 그대로 받고, 다음 달에 다시 알려 드릴게요.\" 공지에 좋아요가 몇 개 붙었다." }, { t: "이번엔 그대로 받는다고만 답한다", eff: {}, text: "짧게 답했다. 손님은 알겠다고 했다." }] }),
  news: "해외 매입 결제 날짜를 처음으로 환율을 보며 골랐다.",
  demo: (s) => { const B = s.buying; return { job: "buying", st: 0, fx: B?.fx || 1.04, fx0: B?.fx0 || 1, up: 4, items: (B?.items || []).slice(0, 4).map((x) => x.n) }; },
});
