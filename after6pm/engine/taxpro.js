// 12-20 투잡 상식 · 세무사·노무사 사건(대표 "나머진 추천대로 해", 설계안 docs/design/(26-12-20) After6PM_투잡상식_세무노무_초안_v2.html)
// 스위치 D.TAXPRO_ON(기본 켬. 끄기: 봇 TAXPRO=0 · 주소 -taxprooff). 끄면 core.js 가 예전 세금 흐름(이익 × 11% · 월 기장료 15만 · 조사 ×1.45 · 눈치 +10)을 그대로 돈다.
// 판 안의 저장: s.tx = { v, cards{카드 id: 받은 달}, ev{짧은 사건 id: 본 달}, la(노무사 분기 A: rep|hrs|none), cm(겸업 발각 배수), soft(들켜도 주의로 끝나는 횟수),
//   path(세무사 분기 B: clean|hide|later), bT(B를 물은 달), hid(숨긴 세금 장부, 만원), auT·auK(세무조사 달·갈래 clean|hide|dodge), cutT(조사로 매출이 깎이는 마지막 달),
//   revY·lastRev(올해·작년 투잡 매출), corp{ t0, acct(법인 몫: 현금·투자 안에서 법인 것으로 쌓인 이익 장부), share(생활비로 꺼내는 몫), y·ly(올해·작년 법인 이익), fee }, cAsk·cRev(법인 상담 횟수·그때 매출),
//   emp·empT(직원을 4대보험으로 쓴 달), ins(4대보험 장면 본 달), insT(연말정산 발각 판정을 걸어 둔 달), noPay(무보수 대표), fakeT·oralT(위장 프리랜서·구두 계약 뒤탈 달), split(업무폰 분리), gen(일반과세 전환) }
// 난수: 게임 난수(r)는 장면 판정(choose)만 쓴다. 때·확률은 씨앗 해시로 정해 스위치를 켜도 다른 사건의 난수 차례가 그대로다.
import * as D from "./defs.js";
import * as REG from "./reg.js";
import * as SJ from "./sj.js";
import * as LVE from "./leave.js";
import { CARD, CARDS } from "./taxpro_data.js";
import { log, won, addMoney, mod, helpers, salary } from "./core.js"; // 서로 불러 쓰므로 함수 안에서만 쓴다

export const ON = D.TAXPRO_ON;
// 손잡이(봇 TXK='{"rates":[…]}' 로 바꿔 잴 수 있다)
export const TXK = {
  // 개인: 작년 투잡 이익 구간(만원)별 실효세율(지방세 포함, 월급과 합친 셈). 구간 경계 바로 위는 넘은 몫에 60%까지만 더 매겨 한 번에 뛰지 않게 한다
  //   설계안 표(12·18·27·33·38·42%)로 봇 측정(15갈래 × 80판, 2회차)을 하니 파이어율이 2%p 넘게 떨어져(예전 세금 11% 한 줄 대비) 지시대로 표를 낮췄다:
  //   12-20 5·7·11·13·15·17% → 파이어율 29.7 → 29.0%(−0.7%p). 설계안 표 ×0.5 는 27.6%(−2.1%p)였다
  br: [2000, 5000, 10000, 15000, 30000, Infinity], rates: [0.05, 0.07, 0.11, 0.13, 0.15, 0.17], edge: 0.6,
  pro: 0.8, hide: 0.6, // 세무사 성실 길 −20% · 누락 길 −40%(덜 낸 몫은 숨긴 세금 장부로)
  feeQ: 10, feeMay: 25, feeMayBig: 40, bigRev: 10000, // 개인 신고 수수료: 1·4·7·10월 10만 · 5월 25만(투잡 매출 1억 이상 40만)
  corpRev: 15000, corpFee: [[30000, 15], [50000, 18], [Infinity, 20]], corpSet: 200, corpLo: 0.04, corpHi: 0.08, corpCut: 20000, /* 12-20 개인 표를 설계안의 0.4배로 낮추며 법인세(설계안 10·20%)도 같은 0.4배로: 그대로 두면 법인이 늘 비싸 '법인으로 갈까요?'가 늘 '개인으로'가 됐다. 꺼낼 때 15.4%는 그대로 */ local: 1.1, div: 0.154, share: 0.2, nw: 0.9,
  aud: 2.2, audOk: 2.0, audNg: 2.6, audCut: 0.3, fix: 1.25, // 추징 배수 · 석 달 매출 −30% · 성실 길로 바꿀 때 지난 신고를 고쳐 내는 배수
  cmRep: 0.3, cmCond: 0.5, cmHrs: 0.7, cmSplit: 0.85, hrsLoss: 0.02,
  insP: { big: 0.5, fin: 0.6, mid: 0.45, startup: 0.4, public: 0.6 },
};
if (typeof process !== "undefined" && process.env?.TXK) { try { Object.assign(TXK, JSON.parse(process.env.TXK)); } catch (e) {} }

const hsh = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const hc = (s, k) => hsh(`${s.seed}:tx:${k}:${s.t}`) / 4294967296; // 0~1, 그달·그 일마다 정해진 값
const hInt = (s, k, lo, hi) => lo + (hsh(`${s.seed}:txi:${k}`) % (hi - lo + 1));
const yr = (s) => Math.floor((s.t || 0) / 12) + 1;
const atCo = (s) => !(s.co?.quit || s.co?.fired);
const hasSide = (s) => !!(s.pr?.rooms?.length || s.cs?.open || (s.sj?.active || []).length);
const SHOP = ["pr", "airbnb", "ucafe", "chicken"];
const shop = (s) => !!(s.pr?.rooms?.length || s.ab?.units?.length || s.uc?.stores?.length || SHOP.some((k) => SJ.isActive(s, k)));
const onLeave = (s) => { try { return LVE.on(s); } catch (e) { return false; } };
const pay = (s, n, v) => { v = Math.round(v); if (v <= 0) return 0; s.cash -= v; addMoney(s, "exp", n, v); return v; };
export const T = (s) => { if (!s.tx || typeof s.tx !== "object") s.tx = { v: 1, cards: {}, ev: {} }; s.tx.cards ||= {}; s.tx.ev ||= {}; return s.tx; };
const X = (s) => (s.tx && typeof s.tx === "object" ? s.tx : null);
export const chaeKnown = (s) => !!(s.flags?.mx_chae != null || s.flags?.mt_cy1 != null || s.flags?.mt_cy2 != null || X(s)?.path || X(s)?.cAsk);
const ngKnown = (s) => !!X(s)?.la;

// ── 세금 계산 ──
export function rateTax(P) {
  P = Math.max(0, P || 0); const { br, rates, edge } = TXK; let i = br.findIndex((b) => P <= b); if (i < 0) i = br.length - 1;
  const flat = P * rates[i]; if (i === 0) return flat;
  const pb = br[i - 1], pt = pb * rates[i - 1]; return Math.min(flat, pt + (P - pb) * edge);
}
export const corpTax = (p) => { p = Math.max(0, p || 0); return (Math.min(p, TXK.corpCut) * TXK.corpLo + Math.max(0, p - TXK.corpCut) * TXK.corpHi) * TXK.local; };
const corpFeeOf = (rev) => TXK.corpFee.find(([b]) => (rev || 0) < b)[1];
const mults = (s) => mod(s, "taxMult", 1) * (helpers(s, "tax").length ? 0.8 : 1) * (s.era?.tax ? 1.2 : 1);
// 법인으로 간 몫을 뺀 작년 개인 투잡 이익
const persBase = (s) => { const C = X(s)?.corp; return Math.max(0, (s.lastYearSide || 0) - Math.max(0, C ? (C.lyp ?? C.ly) || 0 : 0)); }; /* 12-20 QA: lastYearSide 는 이익 난 달만 더하므로 법인 쪽도 이익 난 달만(lyp) 뺀다 */
// 개인 vs 법인 계산표(그 판 작년 숫자)
export function compare(s) {
  const x = X(s) || {}, P = Math.max(0, s.lastYearSide || 0), rev = x.lastRev || 0, pro = !!s.taxPro, m = mults(s);
  const pTax = Math.round(rateTax(P) * m * (pro ? TXK.pro : 1)), pFee = pro ? TXK.feeQ * 4 + (rev >= TXK.bigRev ? TXK.feeMayBig : TXK.feeMay) : 0;
  const fee = corpFeeOf(rev), cFee = fee * 12, cTaxB = Math.round(corpTax(P - cFee)), cDiv = Math.round(P * TXK.share * TXK.div);
  return { P, rev, pro, pTax, pFee, pSum: pTax + pFee, fee, cFee, cTax: cTaxB, cDiv, cSum: cTaxB + cDiv + cFee, cFirst: cTaxB + cDiv + cFee + TXK.corpSet, keepIn: Math.round(P * (1 - TXK.share)) };
}

// ── 상식 카드 ──
export function give(s, id) { if (!ON || !CARD[id]) return; const x = T(s); if (x.cards[id] == null) x.cards[id] = s.t; }
const cardTxt = (id) => { const c = CARD[id]; if (!c) return ""; const n = CARDS.indexOf(c) + 1; return `\n\n📒 상식 카드 ${n} · ${c.t}\n${c.sum.map((l) => "· " + l).join("\n")}\n(투잡 상식 노트에 들어갔다)`; };
export function cards(s) { const x = X(s); if (!ON || !x) return []; return Object.entries(x.cards).sort((a, b) => a[1] - b[1]).map(([id]) => CARD[id]).filter(Boolean); }
// 노트의 '지금 내 상황' 한 줄
export function sitLine(s, id) {
  const x = X(s) || {}, P = s.lastYearSide || 0, C = x.corp;
  const L = {
    t_base: `작년 투잡 이익 ${won(P)} · 신고: ${C ? "법인(채 세무사 기장)" : s.taxPro ? "채 세무사가 맡음" : "직접"}`,
    t_corp: C ? `법인 몫 ${won(C.acct)} · 생활비로 꺼내는 몫 ${Math.round(C.share * 100)}%` : `개인사업자 · 작년 투잡 매출 ${won(x.lastRev || 0)}`,
    t_audit: `숨긴 세금 ${x.hid > 0 ? won(x.hid) : "없음"}`,
    t_clean: `숨긴 세금 ${x.hid > 0 ? won(x.hid) : "없음"} · 신고: ${s.taxPro || C ? "맡김" : "직접"}`,
    t_gan: `${x.gen || (x.lastRev || 0) >= 10400 ? "일반과세자" : "간이과세자"} · 작년 투잡 매출 ${won(x.lastRev || 0)}`,
    t_exp: `작년 투잡 이익 ${won(P)}`,
    t_hi: `월급 밖 소득(작년 투잡 이익) ${won(P)} · 2,000만 원 ${P > 2000 ? "넘음" : "안 넘음"}`,
    l_side: `겸직 신고 ${x.la === "rep" || x.rep ? "함" : "안 함"}${x.la === "hrs" ? " · 근무시간엔 투잡 연락 끊음" : ""}${atCo(s) ? ` · 회사 눈치 ${Math.round(s.co.eye || 0)}` : " · 회사 밖"}`,
    l_ins: `직원 4대보험 ${x.emp != null ? "있음" : "없음"}${C ? ` · 대표 급여 ${x.noPay ? "0원" : "정하지 않음"}` : ""}`,
    l_alba: `알바 계약 ${x.emp != null ? "서면·4대보험" : x.oralT != null || x.oralDone ? "구두" : "없음"}`,
    l_nc: atCo(s) ? `${s.co.name || "회사"} 다니는 중` : "회사 밖",
    l_msg: `업무폰·투잡폰 ${x.split ? "나눔" : "한 대"}`,
    l_fake: `프리랜서로 돌린 직원 ${x.fake ? "있었음" : "없음"}`,
  };
  return L[id] || "";
}

// ── 겸업 발각에 끼우는 셋(core.js companyMonth) ──
export function caughtMul(s) { const x = X(s); if (!ON || !x) return 1; return (x.cm || 1) * (x.split ? TXK.cmSplit : 1); }
// 들켜도 한 단계 덜: 남은 횟수가 있으면 이번 발각은 주의로 끝난다
export function soft(s, scenes, co) {
  const x = X(s); if (!ON || !x || !(x.soft > 0)) return false; x.soft--; co.eye = 30;
  scenes.push(ev(s, { title: "인사팀 면담, 그런데", tag: "노무", text: x.la === "hrs" || x.hrsSoft ? `인사팀에 불려 갔다. 투잡 이야기가 나왔다. 근무시간 기록을 다 뽑아 갔지만, 낮에 투잡 연락을 한 줄이 없었다. 인사팀장이 말했다. "본업에 지장은 없어 보이네요. 이번엔 주의로 하죠."` : `인사팀에 불려 갔다. 투잡 이야기가 나왔다. 서랍에서 겸직 신고서 사본을 꺼냈다. 인사팀장이 서류를 한참 보더니 말했다. "신고는 돼 있네요. 이번엔 주의로 하죠."`, choices: [{ t: "고개를 숙인다", eff: { mental: -2 }, text: "징계는 없었다. 대신 다음은 없다는 눈빛이었다." }] }));
  log(s, "겸업이 들켰지만 주의로 끝났다.", "work"); return true;
}
// 4대보험 장면에서 '그냥 가 볼게요': 다음 연말정산 달(1~2월)에 회사 눈치와 상관없이 한 번 따로 판정
export function insCatch(s, scenes) {
  const x = X(s); if (!ON || !x || x.insT == null || !atCo(s) || !hasSide(s) || s.t <= x.insT || (s.cal !== 1 && s.cal !== 2)) return false;
  x.insT = null; const p = TXK.insP[s.co.type] ?? 0.5; if (hc(s, "ins") >= p) return false;
  scenes.push(ev(s, { title: "연말정산 서류", tag: "노무", text: `연말정산 서류를 낸 다음 날, 급여 담당자가 자리로 왔다. "국민연금 보험료가 다른 사업장이랑 나뉘어 나오는데요. 혹시 따로 운영하시는 데 있어요?" 대답보다 표정이 먼저 나갔다.`, choices: [{ t: "인사팀 면담에 간다", eff: {}, text: "" }] }));
  return true;
}

// ── 장면 틀 ──
function ev(s, o) { return { kind: "event", best: [], ...o, onChoose: o.onChoose || "tx_any" }; }

// 4월 안내문(예전 tax_ev 와 같은 자리 · 수수료 글만 새 규칙)
function aprilScene(s) {
  s.taxAsk = (s.taxAsk || 0) + 1; s.taxAskT = s.t;
  const P = persBase(s), est = Math.round(rateTax(P) * mults(s));
  const taxOut = !atCo(s), taxMust = taxOut || P >= salary(s) * 12;
  return { kind: "event", tag: "세금", title: s.taxAsk > 1 ? "세무사 친구의 잔소리" : "종합소득세 신고 안내문", onChoose: "tx_apr", best: [],
    text: s.taxAsk > 1 ? `"작년 투잡 수입이 ${won(P)}? 그 정도면 혼자 하다 큰일 나." 경비 처리만 잘해도 세금이 확 준다고 한다.` : `국세청 안내문이 왔다. 작년 투잡 이익 ${won(P)}, 예상 세금 약 ${won(est)}. ${taxMust ? (taxOut ? "회사 그늘이 없으니 신고는 온전히 내 몫이다. " : "투잡 이익이 연봉만큼 커졌다. 이제는 조용히 넘어갈 크기가 아니다. ") : ""}5월까지 신고해야 한다. 영수증은 서랍 어딘가에…`,
    choices: [
      { t: "세무사에게 맡긴다 (신고하는 달에만 수수료)", eff: {}, text: "세무사가 빠진 경비와 공제를 챙겨 줬다. 수수료는 분기마다 한 번, 5월에 한 번." },
      { t: "홈택수로 직접 한다", check: { stat: "num", dc: 58 }, ok: { text: "밤새 영수증과 씨름했다. 제대로 냈다.", eff: { mental: -3 } }, ng: { text: "경비 항목을 잘못 넣었다. 가산세 10%가 붙는다.", eff: { mental: -5 } } },
      ...(taxMust ? [] : [{ t: "투잡은… 신고 안 해도 되겠지?", eff: {}, text: "회사원이라 그런지 아무 연락도 없었다. 휴." }]),
    ] };
}

// 노무사 분기 A
function laScene(s) {
  const ty = s.co.type, sh = shop(s);
  const rep = ty === "fin" ? { t: "\"겸직 신고서를 내겠습니다\"", check: { stat: "write", dc: 52 }, ok: { text: "인사팀 심사를 받았다. 투잡 규모와 시간을 적은 서류가 통과됐다. 이제 회사가 내 투잡을 안다. 대신 숨길 것도 없다.", eff: { eye: 5 } }, ng: { text: "심사는 통과했다. 대신 '투잡 규모를 줄일 것'이라는 조건이 붙었다. 이제 회사가 내 투잡을 안다.", eff: { eye: 5 } } }
    : ty === "public" ? { t: "\"겸직 허가를 신청하겠습니다\"", eff: { eye: 5 }, text: sh ? `허가 심사에서 심사위원이 물었다. "가게를 직접 운영하시는 건가요?" 직접 경영은 허가 대상이 아니다. 운영을 대리인에게 맡기는 조건으로 허가가 났다.` : "허가가 났다. 수익이 커지면 다시 신고하라는 조건이 붙었다. 이제 회사가 내 투잡을 안다." }
    : { t: "\"겸직 신고서를 내겠습니다\"", eff: { eye: 5 }, text: "인사팀에 신고서를 냈다. 사흘 뒤 승인 메일이 왔다. 업종이 겹치지 않아서다. 이제 회사가 내 투잡을 안다. 대신 숨길 것도 없다." };
  return ev(s, { title: "겸업금지, 어디까지 괜찮나", tag: "노무", cine: "tx_rule", onChoose: "tx_la", txCard: "l_side",
    text: `고은별이 이름 하나를 보냈다. {x11}"우리 과 선배인데, 투잡 하는 직장인 상담 전문이래." 퇴근하고 찾아간 상담실. 취업규칙 파일을 넘기던 남궁 노무사가 한 조항에서 멈춘다.\n\n남궁 노무사가 말한다. "겸업금지 조항이 있네요. 겁먹을 건 없어요. 이 조항을 어겼다는 사실만으로 징계가 정당해지지는 않습니다. 법원이 보는 건 세 가지예요."` + cardTxt("l_side"),
    choices: [rep,
      { t: "\"근무시간엔 투잡 연락을 끊겠습니다\"", eff: { mental: -1 }, text: "점심시간 말고는 투잡 알림을 껐다. 낮 문의 답장이 저녁으로 밀렸다. 기다리다 떠난 손님도 있다." },
      { t: "\"지금처럼 조용히 갈게요\"", eff: {}, text: `남궁 노무사가 고개를 끄덕였다. "그럼 최소한 회사 노트북으로는 하지 마세요. 그리고 직원 뽑기 전에 꼭 다시 오세요."` },
    ] });
}

// 세무사 분기 B
function bScene(s) {
  const x = T(s), again = x.path === "later", known = chaeKnown(s);
  const intro = again ? `5월이 또 다가온다. 채 세무사에게서 메시지가 왔다. "작년에 생각해 본다고 하셨죠. 올해는 정해요." 노트북을 들고 카페로 갔다. 홈택수 내역과 밤마다 정리한 엑셀 한 장.`
    : known ? `러닝 모임 끝나고 커피 한 잔. 채 세무사가 물었다. "근데 투잡 세금은 어떻게 하고 있어요?" 다음 주, 노트북을 들고 갔다. 홈택수에서 받은 카드·현금영수증 내역과, 밤마다 정리한 엑셀 한 장.`
      : `동기 하나가 세무사 연락처를 넘겨줬다. 프리랜서 세무사 채윤정, 동네 러닝 모임을 이끄는 사람이란다. 카페에서 처음 만난 채 세무사가 인사도 짧게 물었다. "투잡 세금은 어떻게 하고 있어요?" 노트북을 열었다. 홈택수에서 받은 카드·현금영수증 내역과, 밤마다 정리한 엑셀 한 장.`;
  return ev(s, { title: again ? "채 세무사의 두 번째 질문" : "노트북과 엑셀 한 장", tag: "세무", cine: again ? undefined : "tx_excel", onChoose: "tx_b", txCard: "t_base",
    text: intro + `\n\n채 세무사가 엑셀을 한참 내리더니 말한다. "정리는 잘하셨네요. 근데 이 줄은 경비가 아니고, 이 줄은 빠졌어요. 지금 고르세요. 제대로 갈지, 운에 맡길지."` + (again ? "" : cardTxt("t_base")),
    choices: [
      { t: `"제대로 가겠습니다" (분기마다 ${TXK.feeQ}만 · 5월 ${TXK.feeMay}만)`, eff: {}, text: `채 세무사가 노트북을 돌려 앉았다. "좋아요. 신고는 제가 해요. 수수료는 신고하는 달에만 받아요."` },
      { t: "\"현금 받은 건 좀 빼 주세요\"", eff: {}, text: `채 세무사가 노트북을 닫는다. "그건 제가 못 해요. 혼자 하세요."` },
      ...(again ? [] : [{ t: "\"좀 생각해 볼게요\"", eff: {}, text: `채 세무사가 어깨를 으쓱했다. "1년 뒤에 다시 물을게요. 그땐 '나중에'는 없어요."` }]),
    ] });
}

// 법인 상담
function corpScene(s) {
  const x = T(s), C = compare(s), again = (x.cAsk || 0) >= 1, corpFirst = C.cSum < C.pSum;
  const who = x.path === "hide" ? `채 세무사에게서 연락이 왔다. 지난번 일은 서로 꺼내지 않았다. 채 세무사가 작년 장부를 띄웠다. "매출이 1억 5천을 넘으셨죠? 이건 제대로 하면 합법적으로 줄어드는 얘기예요. 숫자로 보여 드릴게요."`
    : chaeKnown(s) ? `채 세무사가 작년 장부를 띄웠다. "매출이 1억 5천을 넘었어요. 이제 법인을 계산해 볼 때예요. 숫자로 보여 드릴게요."`
      : `매출이 커지자 세무사 사무실을 처음 찾았다. 프리랜서 세무사 채윤정. 채 세무사가 작년 장부를 띄웠다. "매출이 1억 5천을 넘었어요. 이제 법인을 계산해 볼 때예요. 숫자로 보여 드릴게요."`;
  const tbl = `\n\n[계산표 · 작년 숫자]\n투잡 매출 ${won(C.rev)} · 이익 ${won(C.P)} · 생활비로 꺼내 쓸 몫 ${Math.round(TXK.share * 100)}%\n개인으로: 종합소득세(월급과 합친 누진) 약 ${won(C.pTax)}${C.pro ? ` + 세무사 비용 ${won(C.pFee)} = 약 ${won(C.pSum)}` : " (혼자 신고)"}\n법인으로: 법인세 약 ${won(C.cTax)} + 꺼낼 때 세금 ${won(C.cDiv)} + 기장료 ${won(C.cFee)}(매달 ${C.fee}만) = 약 ${won(C.cSum)} · 첫해는 설립비 ${won(TXK.corpSet)}을 더해 약 ${won(C.cFirst)}\n꼭 알 것: 법인 통장 돈은 내 돈이 아니다. 남은 ${won(C.keepIn)}은 법인에 있고, 꺼낼 때 다시 세금.`;
  const cOpt = { t: `법인을 세운다 (기장료 매달 ${C.fee}만 · 설립비 ${won(TXK.corpSet)})`, eff: {}, text: "등기 서류에 도장을 찍었다. 법인 통장이 하나 생겼다. 이제 투잡 이익은 그 통장에 쌓인다.", key: "corp" };
  const pOpt = { t: again ? "개인으로 계속 간다" : "1~2년 더 개인으로", eff: {}, text: `"그럼 ${again ? "개인으로 가요. 장부는 계속 깔끔하게." : "1년 더 봐요."}" 채 세무사가 파일을 닫았다.`, key: "pers" };
  return ev(s, { title: again ? "법인, 다시 계산해 볼까요?" : "법인으로 갈까요?", tag: "세무", cine: again ? undefined : "tx_corp", onChoose: "tx_corp", txCard: "t_corp", txCmp: C,
    text: who + tbl + (again ? "" : cardTxt("t_corp")), choices: corpFirst ? [cOpt, pOpt] : [pOpt, cOpt] }); // 그 판 숫자로 싼 쪽이 위(봇도 위를 고른다)
}

// 4대보험 고지서
function insScene(s) {
  const x = T(s), C = x.corp, met = ngKnown(s);
  const intro = C ? `법인을 세운 지 1년. 대표 급여를 얼마로 할지 정할 때가 됐다. ${met ? "남궁 노무사에게 전화가 왔다." : "처음 찾아간 노무사 사무실, 남궁 노무사가 서류를 넘기다 말했다."} "대표 급여 넣으실 거예요? 그럼 지금부터가 진짜 조심할 때예요."`
    : `첫 직원 근로계약서에 도장을 찍고 사흘 뒤, ${met ? "남궁 노무사에게 전화가 왔다." : "지인이 소개해 준 남궁 노무사에게 전화가 왔다."} "혹시 4대보험 신고하셨어요? 그럼 지금부터가 진짜 조심할 때예요."`;
  const rep = x.la === "rep" || x.rep;
  return ev(s, { title: "4대보험 고지서", tag: "노무", onChoose: "tx_ins", txCard: "l_ins", text: intro + cardTxt("l_ins"),
    choices: [
      rep ? { t: "\"겸직 신고는 이미 했어요\"", eff: {}, text: `남궁 노무사: "잘하셨어요. 그럼 걱정할 게 하나 줄었네요."`, key: "rep" } : { t: "\"겸직 신고부터 하겠습니다\"", eff: { eye: 5 }, text: "인사팀에 겸직 신고서를 냈다. 이제 회사가 내 투잡을 안다. 대신 연금 통지서가 와도 놀랄 사람이 없다.", key: "rep" },
      C ? { t: "\"대표 급여는 0원으로 두겠습니다\"", eff: {}, text: "무보수 대표로 남았다. 들킬 길 하나가 닫혔다. 생활비로 꺼내는 돈은 배당으로만.", key: "nopay" }
        : { t: "\"직원 대신 프리랜서로 돌릴게요\"", eff: {}, text: `남궁 노무사가 말렸다. "일을 시키면서 프리랜서라고 부르면 나중에 한꺼번에 물어요." 그래도 계약서를 바꿨다.`, key: "fake" },
      { t: "\"그냥 가 볼게요\"", eff: {}, text: `"…그럼 연말정산 때 마음의 준비는 하세요." 남궁 노무사가 짧게 한숨을 쉬었다.`, key: "go" },
    ] });
}

// 짧은 상식 사건 여섯
const SHC = { gan: "t_gan", exp: "t_exp", hi: "t_hi", alba: "l_alba", nc: "l_nc", msg: "l_msg" };
const SHORT = {
  gan: { ok: (s, x) => (x.lastRev || 0) >= 8000 && (x.lastRev || 0) < 10400 && !x.gen, sc: (s) => ev(s, { title: "간이냐 일반이냐", tag: "세무", onChoose: "tx_gan", txCard: "t_gan",
    text: (chaeKnown(s) ? `채 세무사가 메시지를 보냈다. "올해 투잡 매출이 1억 근처예요. 간이과세 기준이 1억 400만 원이라 곧 넘어요. 미리 일반으로 바꿀지 정해요."` : "세무서 안내문 귀퉁이에 한 줄이 눈에 걸렸다. 간이과세 기준 1억 400만 원. 올해 투잡 매출이 그 근처다.") + cardTxt("t_gan"),
    choices: [{ t: "일반과세자로 미리 바꾼다", eff: { cash: -20, cashAs: "부가세 신고 준비", stat: { num: 1 } }, text: "세금계산서를 끊을 수 있게 됐다. 큰 거래처 담당자가 반겼다." }, { t: "간이로 버틴다", eff: {}, text: "넘으면 그때 바꾸기로 했다. 다음 해 7월이면 어차피 바뀐다." }] }) },
  exp: { ok: (s) => (s.lastYearSide || 0) >= 1500, sc: (s) => ev(s, { title: "이 결제, 경비 되나요?", tag: "세무", onChoose: "tx_exp", txCard: "t_exp",
    text: "카드 명세서를 넘기다 손이 멈췄다. 가족 여행 숙박비, 새 노트북, 주말 외식. 이걸 다 투잡 경비로 넣으면 세금이 줄어든다." + (s.taxPro ? ` 채 세무사가 노트북 줄만 남기고 물었다. "나머지는요?"` : "") + cardTxt("t_exp"),
    choices: [{ t: "사업과 관련 없는 건 뺀다", eff: { stat: { num: 1 } }, text: "노트북만 남기고 나머지는 지웠다. 깔끔하다.", key: "out" }, { t: "억지로라도 경비에 넣는다", eff: {}, text: "세금이 줄었다. 영수증 몇 장이 마음에 걸린다.", key: "in" }] }) },
  hi: { ok: (s) => s.cal === 11 && (s.lastYearSide || 0) > 2000, sc: (s) => { const a = Math.round(((s.lastYearSide || 0) - 2000) * 0.0709); return ev(s, { title: "건보료 고지서가 달라졌다", tag: "세무", onChoose: "tx_hi", txCard: "t_hi",
    text: "우편함에 건강보험 고지서가 따로 와 있었다. 회사로 간 게 아니라 나에게 온 것이다. 월급 말고 번 돈이 2,000만 원을 넘은 만큼 보험료가 붙었다." + cardTxt("t_hi"),
    choices: [{ t: `그대로 낸다 (${won(a)})`, eff: { cash: -a, cashAs: "건강보험료(소득월액)" }, text: "자동이체를 걸었다. 투잡이 커질수록 같이 커지는 숫자다." }, { t: "투잡 소득 시기를 조정해 본다", check: { stat: "num", dc: 55 }, ok: { text: "정산 시기를 나눠 조금 줄였다. 효과는 생각보다 작았다.", eff: { cash: -Math.round(a * 0.9), cashAs: "건강보험료(소득월액)" } }, ng: { text: "이리저리 맞춰 봤지만 그대로였다. 시간만 썼다.", eff: { cash: -a, cashAs: "건강보험료(소득월액)", mental: -2 } } }] }); } },
  alba: { ok: (s, x) => shop(s) && (s.lastYearSide || 0) >= 3000 && x.emp == null, sc: (s) => ev(s, { title: "알바 첫 출근", tag: "노무", onChoose: "tx_alba", txCard: "l_alba",
    text: `일손이 모자라 알바를 한 명 뽑았다. 첫 출근 날, 알바생이 물었다. "사장님, 근로계약서는 언제 써요?"` + cardTxt("l_alba"),
    choices: [{ t: "근로계약서·4대보험을 제대로 한다", eff: { cash: -150, cashAs: "알바 4대보험·주휴수당" }, text: "계약서 두 장에 도장을 찍었다. 4대보험 신고도 했다. 인건비가 생각보다 크다.", key: "paper" }, { t: "구두로 하자고 한다", eff: {}, text: `"그냥 믿고 가요." 알바생 표정이 애매했다.`, key: "oral" }] }) },
  nc: { min: 7, ok: (s) => !atCo(s) || (s.co?.newT != null && s.t - s.co.newT <= 2 && s.t > 2), sc: (s) => ev(s, { title: "경업금지 약정서", tag: "노무", onChoose: "tx_nc", txCard: "l_nc",
    text: (atCo(s) ? "새 회사 입사 서류 사이에 한 장이 끼어 있었다." : "회사를 나오며 받은 서류 뭉치 맨 아래에 한 장이 끼어 있었다.") + " 퇴사 뒤 2년간 같은 업종 금지. 대가에 대한 말은 한 줄도 없다." + cardTxt("l_nc"),
    choices: [{ t: "남궁 노무사에게 검토를 맡긴다 (30만)", eff: { cash: -30, cashAs: "노무사 검토료" }, text: `남궁 노무사가 펜슬로 밑줄을 그었다. "대가도 없고 범위도 넓어요. 효력 다툼이 큰 조항이에요. 지금 투잡은 걱정 마세요."` }, { t: "그냥 서명한다", eff: {}, text: "사인 한 줄. 사본은 서랍 속에 들어갔다." }] }) },
  msg: { ok: (s) => atCo(s) && (s.co.eye || 0) >= 40, sc: (s) => ev(s, { title: "메신저 기록이 남아 있다", tag: "노무", onChoose: "tx_msg", txCard: "l_msg",
    text: `옆자리 대리가 지나가며 말했다. "보안팀이 요즘 메신저 로그 본다던데요." 오늘 낮에만 투잡 손님과 메시지를 열네 번 주고받았다.` + cardTxt("l_msg"),
    choices: [{ t: "업무폰·투잡폰을 나눈다", eff: { cash: -10, cashAs: "투잡폰 개통", hp: -2 }, text: "휴대폰이 두 대가 됐다. 회사 책상 위엔 업무폰만 둔다.", key: "split" }, { t: "무시한다", eff: {}, text: "설마 보겠어." }] }) },
};

// 세무조사
function auditScene(s) {
  const x = T(s), amt = Math.round(x.hid || 0), hide = x.auK === "hide";
  return ev(s, { title: "대규모 세무조사", tag: "세무", cine: "tx_audit", onChoose: "tx_aud", txCard: "t_audit", txAmt: amt,
    text: `{지문}"국세청에서 나왔습니다. 최근 ${x.auK === "dodge" ? 7 : 5}년 치 매출 자료를 보겠습니다." 카드 매출, 계좌 입금, 플랫폼 정산 내역이 이미 다 맞춰져 있다.\n\n` + (hide ? `채 세무사에게 전화를 걸었다. 신호가 길다. "…그때 제가 노트북 닫았던 거 기억나세요?"` : chaeKnown(s) ? `채 세무사에게 전화를 걸었다. 한숨부터 들렸다. "신고를 아예 안 하셨으면 7년 치까지 봐요."` : `세무사 사무실 몇 곳에 전화를 돌렸다. 처음 통화가 된 채 세무사가 한숨부터 쉬었다. "신고를 아예 안 하셨으면 7년 치까지 봐요."`) + `\n\n덜 낸 세금 약 ${won(amt)}.` + cardTxt("t_audit"),
    choices: [{ t: `이제라도 세무사에게 맡긴다 (추징 약 ${won(amt * TXK.aud)})`, eff: { mental: -15 }, text: "채 세무사가 석 달 동안 조사관과 마주 앉았다. 고지서 숫자는 아낀 돈의 두 배가 넘었다. 그동안 투잡 손님도 줄었다.", key: "pro" },
      { t: "혼자 버텨 본다", check: { stat: "num", dc: 60 }, ok: { text: "밤마다 엑셀을 다시 맞췄다. 소명 몇 개가 받아들여졌다. 그래도 두 배는 토해 냈다.", eff: {} }, ng: { text: "소명서를 낼수록 빠진 매출이 더 나왔다. 고지서가 한 장 더 왔다.", eff: { mental: -20 } }, key: "self" }] });
}
function cleanScene(s) {
  const x = T(s), extra = Math.round((x.hid || 0) * TXK.aud), base = 30 + (hsh(`${s.seed}:txc`) % 41);
  return ev(s, { title: "조사 통지, 그런데", tag: "세무", cine: "tx_clean", onChoose: "tx_cln", txCard: "t_clean", txAmt: base + extra,
    text: `같은 해, 같은 통지서. 업종 전체를 훑는 조사란다. 채 세무사가 엑셀과 증빙 폴더를 열었다. 조사관은 이틀 만에 노트북을 덮었다. {지문}"깔끔하네요. 경비 하나만 빼겠습니다."${extra ? " 억지로 넣었던 경비 몇 줄은 그래도 잡혔다." : ""}\n\n돌아오는 길, 채 세무사가 웃었다. "이 맛에 신고 수수료 내는 거예요."` + cardTxt("t_clean"),
    choices: [{ t: "식은 커피로 건배한다", eff: { mental: 8 }, text: `추징 ${won(base + extra)}. 연말 결산에 '성실 사업자' 한 줄이 남았다.` }] });
}

// ── 선택 처리(core.js SCENE_FN 에 붙는다) ──
const C1 = (fn) => (s, r, i, okv, sc) => { if (sc?.txCard) give(s, sc.txCard); return fn ? fn(s, r, i, okv, sc) || [] : []; };
export const CHOOSE = {
  tx_any: C1(null),
  tx_apr: C1((s, r, i, ok) => { if (i === 0) { s.taxPro = true; log(s, "세무사에게 투잡 세금 신고를 맡겼다.", "money"); return [`세무사에게 신고를 맡김: 5월 세금 −${Math.round((1 - TXK.pro) * 100)}% · 신고하는 달에만 수수료`]; } if (i === 1 && !ok) { s.taxPen = 0.1; return ["가산세 +10%"]; } if (i === 2) { s.taxDodge = s.year; return ["…"]; } return []; }),
  tx_la: C1((s, r, i, ok) => { const x = T(s), sh = shop(s);
    if (i === 0) { x.la = "rep"; x.rep = 1; x.cm = (s.co.type === "fin" && !ok) || (s.co.type === "public" && sh) ? TXK.cmCond : TXK.cmRep; x.soft = (x.soft || 0) + 1; log(s, "회사에 겸직을 신고했다.", "work"); return [`겸업 발각 확률 ×${x.cm}`, "들켜도 한 번은 주의로"]; }
    if (i === 1) { x.la = "hrs"; x.hrsSoft = 1; x.cm = TXK.cmHrs; x.soft = (x.soft || 0) + 1; return [`겸업 발각 확률 ×${TXK.cmHrs}`, "들켜도 한 번은 주의로", "낮 응답이 늦어 투잡 손님 조금 −"]; }
    x.la = "none"; return []; }),
  tx_b: C1((s, r, i) => { const x = T(s); x.bT = s.t; const out = [];
    if (i === 0) { x.path = "clean"; s.taxPro = true; s.taxDodge = null; if (x.hid > 0) { const f = pay(s, "지난 종합소득세 고쳐 신고", x.hid * TXK.fix); out.push(`지난해 빠진 신고도 고쳐 냈다 −${won(f)}`); x.hid = 0; if (x.auK === "dodge") { x.auT = null; x.auK = null; } } if (x.auT == null) { x.auT = s.t + hInt(s, "auc", 36, 60); x.auK = "clean"; } log(s, "채 세무사에게 투잡 세금 신고를 맡겼다.", "money"); out.push(`5월 세금 −${Math.round((1 - TXK.pro) * 100)}% · 신고하는 달에만 수수료`); return out; }
    if (i === 1) { x.path = "hide"; s.taxPro = false; if (x.auT == null || x.auK === "clean") { x.auT = s.t + hInt(s, "auh", 36, 60); x.auK = "hide"; } return []; }
    x.path = "later"; return []; }),
  tx_corp: C1((s, r, i, ok, sc) => { const x = T(s), k = sc.choices[i]?.key; x.cAsk = (x.cAsk || 0) + 1; x.cRev = x.lastRev || 0;
    if (k !== "corp") return [];
    pay(s, "법인 설립비", TXK.corpSet); x.corp = { t0: s.t, acct: 0, share: TXK.share, y: 0, ly: 0, fee: corpFeeOf(x.lastRev) }; s.taxPro = true; log(s, "투잡을 법인으로 바꿨다.", "money");
    return [`법인 설립 −${won(TXK.corpSet)}`, `투잡 이익은 법인 몫으로 · 생활비로 꺼내는 몫 ${Math.round(TXK.share * 100)}%(꺼낼 때 15.4%)`, "법인 몫은 파이어 계산에 90%만"]; }),
  tx_ins: C1((s, r, i, ok, sc) => { const x = T(s), k = sc.choices[i]?.key; x.ins = s.t;
    if (k === "rep") { if (!(x.la === "rep" || x.rep)) { x.rep = 1; x.cm = Math.min(x.cm || 1, TXK.cmRep); x.soft = (x.soft || 0) + 1; return [`겸업 발각 확률 ×${TXK.cmRep}`]; } return []; }
    if (k === "nopay") { x.noPay = 1; return []; }
    if (k === "fake") { x.fake = 1; if (hc(s, "fake") < 0.6) x.fakeT = s.t + hInt(s, "fk", 12, 24); return []; }
    x.insT = s.t; return []; }),
  tx_gan: C1((s, r, i) => { if (i === 0) T(s).gen = 1; return []; }),
  tx_exp: C1((s, r, i, ok, sc) => { if (sc.choices[i]?.key !== "in") return []; const x = T(s), sv = Math.round((s.lastYearSide || 0) * 0.05 * (TXK.rates[2] || 0.27)); s.cash += sv; addMoney(s, "inc", "종합소득세 절감", sv); x.hid = (x.hid || 0) + sv; if (x.auT == null) { x.auT = s.t + hInt(s, "aue", 36, 60); x.auK = "hide"; } return [`세금 +${won(sv)} 덜 냄`]; }),
  tx_hi: C1(null),
  tx_alba: C1((s, r, i, ok, sc) => { const x = T(s); if (sc.choices[i]?.key === "paper") { x.emp = s.t; return []; } x.oralDone = 1; if (hc(s, "oral") < 0.5) x.oralT = s.t + hInt(s, "or", 12, 24); return []; }),
  tx_nc: C1(null),
  tx_msg: C1((s, r, i, ok, sc) => { if (sc.choices[i]?.key === "split") { T(s).split = 1; return [`겸업 발각 확률 ×${TXK.cmSplit}`]; } return []; }),
  tx_aud: C1((s, r, i, ok, sc) => { const x = T(s), amt = sc.txAmt || 0, k = i === 0 ? TXK.aud : ok ? TXK.audOk : TXK.audNg, v = pay(s, "세무조사 추징", amt * k);
    x.hid = 0; x.cutT = s.t + 3; x.audDone = s.t; if (i === 0 || x.path === "hide") { x.path = "clean"; s.taxPro = true; } log(s, `세무조사로 ${won(v)}을 추징당했다.`, "money");
    return [`세무조사 추징 −${won(v)}`, "석 달 동안 투잡 매출 −30%"]; }),
  tx_cln: C1((s, r, i, ok, sc) => { const x = T(s), v = pay(s, "세무조사 추징", sc.txAmt || 0); x.hid = 0; x.audDone = s.t; log(s, "세무조사를 깔끔하게 넘겼다. 성실 사업자.", "money"); return [`세무조사 추징 −${won(v)}`]; }),
  tx_fake: C1((s, r, i, ok, sc) => { const v = pay(s, "밀린 4대보험·퇴직금", sc.txAmt || 0); return [`−${won(v)}`]; }),
};

// ── 달마다: 세금(core.js 생활비 뒤, 예전 세금 자리) ──
export function taxMonth(s, r, notes, scenes) {
  const x = T(s), C = x.corp;
  // 수수료: 개인은 신고하는 달에만 · 법인은 매달 기장료
  if (C) { const f = C.fee || corpFeeOf(x.lastRev); pay(s, "법인 기장료", f); C.acct = Math.max(0, C.acct - f); }
  else if (s.taxPro && [1, 4, 7, 10].includes(s.cal) && (s.lastYearSide || 0) > 0) pay(s, "세무사 신고 수수료", TXK.feeQ);
  if (s.taxPro && s.cal === 5 && persBase(s) > 0) pay(s, "종합소득세 신고 수수료", (x.lastRev || 0) >= TXK.bigRev ? TXK.feeMayBig : TXK.feeMay);
  // 4월: 안내문(1~7년 차·분기 B 전) · 성실 길은 채 세무사의 미리 보기 한 줄
  if (s.cal === 4) {
    const P = persBase(s);
    if (s.taxPro && P > 0) notes.push(`${C ? "채 세무사" : x.path === "clean" ? "채 세무사" : "세무사"}의 올해 세금 미리 보기: 작년 투잡 이익 ${won(P)}, 5월 예상 약 ${won(rateTax(P) * mults(s) * TXK.pro)}`);
    else if (!s.taxPro && x.path !== "hide" && P >= (s.taxAsk ? 5000 : 2000) && (s.taxAskT ?? -99) < s.t - 6) scenes.push(Object.assign(aprilScene(s), { pace: "keep" }));
  }
  // 예전 저장·다른 투잡이 잡아 둔 조사(s.auditAt): 금액은 그대로, 회사 눈치는 안 오른다
  if (s.auditAt && s.t >= s.auditAt) { const amt = s.auditAmt || 0; s.auditAt = null; pay(s, "세무조사 추징", amt); scenes.push(ev(s, { title: "세무조사 통지", tag: "세무", text: `신고 안 한 투잡 수입이 잡혔다. 본세에 가산세까지 ${won(amt)} 추징. 통지서는 회사가 아니라 내 이름으로 왔다. 이제라도 세무사를 찾아야겠다.`, choices: [{ t: "계속", eff: {}, text: "" }] })); s.taxAsk = 0; s.taxAskT = -99; }
  // 5월 종합소득세(개인 몫)
  if (s.cal === 5) { const P = persBase(s); if (P > 0) {
    const tax = Math.round(rateTax(P) * mults(s) * (s.taxPro ? TXK.pro : 1) * (1 + (s.taxPen || 0))); s.taxPen = 0;
    if (s.taxDodge === s.year) { x.hid = (x.hid || 0) + tax; if (!atCo(s) && x.auT == null) { x.auT = s.t + hInt(s, "aud" + s.year, 12, 24); x.auK = "dodge"; } notes.push("종합소득세: 신고 안 함…"); }
    else if (x.path === "hide" && !s.taxPro) { const p = Math.round(tax * TXK.hide); x.hid = (x.hid || 0) + (tax - p); pay(s, "종합소득세", p); notes.push(`5월 종합소득세 ${won(p)}`); }
    else if (tax > 0) { pay(s, "종합소득세", tax); notes.push(`5월 종합소득세 ${won(tax)}`); }
  } }
  // 3월 법인세(작년 법인 이익)
  if (C && s.cal === 3 && C.ly > 0) { const p = C.ly - (C.fee || 15) * 12, t = Math.round(corpTax(p)); if (t > 0) { pay(s, "법인세", t); C.acct = Math.max(0, C.acct - t); notes.push(`3월 법인세 ${won(t)}`); } }
}

// 투잡 매출(만원): 장부의 투잡 수입 줄 + 플러그인 투잡 수입 줄(없으면 그 투잡 이익)
const INC = ["파티룸 매출", "컨설팅", "VOD·전자책", "강의료", "파티룸 강의료", "인별 수익", "에어씨앤씨 매출", "무인카페 매출", "파티룸 창업 컨설팅", "가맹비", "가맹 로열티", "AI 플랫폼 구독"];
function revOf(M, px) { let v = INC.reduce((a, k) => a + (M.inc[k] || 0), 0); for (const P of REG.JOBS) { if (px?.[P.key] === undefined) continue; v += P.money?.inc ? P.money.inc.reduce((a, k) => a + (M.inc[k] || 0), 0) : Math.max(0, px[P.key]); } return Math.max(0, v); }

// ── 달마다: 매출·법인 몫·장면(core.js 기록 단계, 그달 투잡 이익 side 가 정해진 뒤) ──
export function month(s, r, notes, scenes, side, px) {
  const x = T(s), M = s.month, rev = revOf(M, px), C = x.corp, w = atCo(s), y = yr(s);
  x.revY = (x.revY || 0) + rev;
  // 노무사 '근무시간 철칙' · 세무조사 석 달: 투잡 돈이 조금 샌다
  if (x.la === "hrs" && w && side > 0) pay(s, "낮 응답이 늦어 놓친 손님", side * TXK.hrsLoss);
  if (x.cutT != null && s.t <= x.cutT && side > 0) pay(s, "세무조사로 놓친 매출", Math.min(rev * TXK.audCut, side));
  // 법인 몫: 이익 가운데 정한 몫만 생활비로 꺼낸 셈(15.4%), 나머지는 법인 몫 장부에 쌓인다.
  //   돈은 현금·투자 안에 그대로 있어 투잡에 다시 쓸 수 있다(법인이 내는 셈). 파이어·순자산은 법인 몫의 10%(꺼낼 때 세금)를 뺀다.
  //   (처음엔 돈을 법인 계좌로 옮겼는데, 봇 측정에서 투잡을 키울 돈이 묶여 파이어율이 30.5 → 20.7% 로 떨어졌다)
  if (C) { C.y += side; if (side > 0) C.yp = (C.yp || 0) + side;
    if (side > 0) { const keep = side * C.share; C.acct += side - keep; pay(s, "배당 세금", keep * TXK.div); }
    else if (side < 0) C.acct = Math.max(0, C.acct + side);
    C.acct = Math.round(Math.max(0, Math.min(C.acct, (s.cash || 0) + Math.max(0, s.invest || 0)))); }
  if (s.cal === 12) { x.lastRev = Math.round(x.revY); x.revY = 0; if (C) { C.ly = Math.round(C.y); C.y = 0; C.lyp = Math.round(C.yp || 0); C.yp = 0; C.fee = corpFeeOf(x.lastRev); } }
  // 숨긴 세금이 있는데 회사를 나왔으면 조사가 잡힌다(예전 규칙: 회사 밖이면 1~2년)
  if (x.hid > 0 && x.auT == null && !w) { x.auT = s.t + hInt(s, "auq", 12, 24); x.auK = x.path === "hide" ? "hide" : "dodge"; }
  if (s.over || s.ended) return;
  let one = false; const push = (sc, pc = "keep") => { if (sc) { sc.pace ||= pc; scenes.push(sc); one = true; } }; /* 12-20 측정 뒤: 세무·노무 장면이 달마다 장면 상한(core.js paceScenes)을 먼저 차지해 다른 장면(전업 물음 등)을 밀어냈다 → 큰 분기는 keep(미뤄도 꼭), 짧은 상식은 soft */
  // 뒤탈·조사(때가 되면 꼭)
  if (x.auT != null && s.t >= x.auT) { const k = x.auK; x.auT = null; push(k === "clean" ? cleanScene(s) : (x.hid || 0) > 0 ? auditScene(s) : null); if (k !== "clean" && !(x.hid > 0)) x.auK = null; }
  if (!one && x.fakeT != null && s.t >= x.fakeT) { x.fakeT = null; const v = Math.round(300 + (s.lastYearSide || 0) * 0.02); push(ev(s, { title: "위장 프리랜서", tag: "노무", onChoose: "tx_fake", txCard: "l_fake", txAmt: v, text: "일을 그만둔 알바생이 노동청에 진정을 냈다. 프리랜서 계약서는 소용이 없었다. 출근 시간을 정해 주고 일을 시킨 기록이 다 남아 있었다." + cardTxt("l_fake"), choices: [{ t: "한꺼번에 물어 준다", eff: { mental: -5 }, text: `밀린 4대보험과 주휴수당, 퇴직금까지 ${won(v)}.` }] })); }
  if (!one && x.oralT != null && s.t >= x.oralT) { x.oralT = null; push(ev(s, { title: "알바생의 진정", tag: "노무", onChoose: "tx_fake", txAmt: 250, text: "그만둔 알바생이 노동청에 진정을 냈다. 근로계약서가 없었다. 밀린 주휴수당에 과태료까지 붙었다.", choices: [{ t: "물어 준다", eff: { mental: -3 }, text: `${won(250)}. 계약서 한 장 값이 이렇게 비쌌다.` }] })); }
  if (one || !hasSide(s) || scenes.length >= 3) return;
  // 법인 상담: 투잡 매출이 처음 1억 5천을 넘은 해의 다음 달(1월) · 한 번 미루면 매출이 더 클 때 한 번 더
  if (s.cal === 1 && !C && (x.lastRev || 0) >= TXK.corpRev && (!(x.cAsk) || (x.cAsk === 1 && (x.lastRev || 0) > (x.cRev || 0)))) return push(corpScene(s));
  // 4대보험 고지서: 직원을 4대보험으로 쓴 뒤 · 법인 1년 뒤(대표 급여)
  if (w && x.ins == null && !onLeave(s) && ((x.emp != null && s.t > x.emp) || (C && s.t >= C.t0 + 12))) return push(insScene(s));
  // 노무사 분기 A: 7~13년 차 · 회사 다님 · 육아휴직 중엔 쉼
  if (w && !x.la && y >= 7 && y <= 13 && !onLeave(s)) return push(laScene(s));
  // 세무사 분기 B: 8~13년 차 · 작년 투잡 이익 2,000만 이상 · 3월(4월 안내문 앞) · 법인이면 없음
  if (!C && s.cal === 3 && y >= 8 && y <= 13 && (s.lastYearSide || 0) >= 2000 && (!x.path || (x.path === "later" && s.t >= (x.bT || 0) + 12))) return push(bScene(s));
  // 짧은 상식 사건: 9~12년 차(경업금지는 7년 차부터), 상황이 맞을 때 · 한 판 한 번씩
  if (y > 13) return;
  for (const [k, E] of Object.entries(SHORT)) { if ((x.ev[k] != null && (x.cards[SHC[k]] != null || s.t - x.ev[k] < 6)) || y < (E.min || 9)) continue; /* 12-20 QA: 달 장면 상한에 밀려 못 본 상식은 여섯 달 뒤 다시 */ if (!E.ok(s, x)) continue; if (hc(s, "sh" + k) >= 0.25) continue; x.ev[k] = s.t; return push(E.sc(s), "soft"); }
}

// 파이어 판정·순자산: 법인 몫은 90%만 친다(꺼낼 때 세금 몫 10%를 뺀다)
export function nwAdd(s) { const C = ON && X(s)?.corp; return C ? -Math.round((C.acct || 0) * (1 - TXK.nw)) : 0; }
// 노트에서 생활비로 꺼내는 몫 바꾸기
export function setShare(s, v) { const C = X(s)?.corp; if (!C) return false; C.share = Math.max(0.1, Math.min(1, v)); return true; }
export const corpOf = (s) => (ON ? X(s)?.corp || null : null);

// ── 시험 주소(#auto…-txdemo_<열쇠>) ──
export function demo(s, k) {
  const x = T(s); s.lastYearSide = Math.max(s.lastYearSide || 0, k === "corp" ? 9000 : 4000); x.lastRev = Math.max(x.lastRev || 0, k === "corp" ? 16000 : k === "gan" ? 9500 : 6000);
  if (k === "la") return laScene(s); if (k === "b") return bScene(s); if (k === "b2") { x.path = "later"; return bScene(s); } if (k === "corp") return corpScene(s);
  if (k === "ins") { x.emp = s.t - 1; return insScene(s); } if (k === "inscorp") { x.corp = { t0: s.t - 12, acct: 3000, share: TXK.share, y: 0, ly: 0, fee: 15 }; return insScene(s); }
  if (k === "audit") { x.hid = 1440; x.auK = "hide"; x.path = "hide"; return auditScene(s); } if (k === "clean") { x.path = "clean"; return cleanScene(s); } if (k === "apr") return aprilScene(s);
  if (SHORT[k]) { if (k === "hi") s.cal = 11; if (k === "msg") s.co.eye = Math.max(s.co.eye || 0, 45); return SHORT[k].sc(s); }
  if (k === "note") { for (const c of CARDS) x.cards[c.id] = s.t; x.corp ||= { t0: s.t, acct: 4200, share: TXK.share, y: 0, ly: 0, fee: 15 }; return null; }
  return null;
}
