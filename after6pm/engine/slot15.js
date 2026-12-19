// 12-15 투잡 칸 15년 잠금 · 새 도전(15년) · 갈아타기(5년) — 대표 지시 12-15, 라이브 규칙 변경(스위치 D.SLOT15_ON 기본 켬, 봇 측정용 SLOT15=0 · 주소 -slot15off)
// 대표 원문 요지: "15년까지 투잡 하나만. 조건(파이어 80% 안팎·15년, 재 보고 대표 결정 70%)을 채우면 '충분히 안착했으니 새 투잡에 도전해 더 벌어 보자' 이벤트(화보)로 다시 고르게.
//   모은 정보는 그대로 + 짬밥이 있으니 바로 스승을 만나 배운다." · "5년쯤 지나면 '다른 투잡으로 갈아타 볼까?' 이벤트, 갈아타면 약간의 특전."
// ── 잠금(sj.js slotLocked · slots): 도전을 고르기 전에는 투잡 1칸. 매니저·코호스트·하청 같은 +1 과 3회차 특전 +1 은 풀린 뒤에만 붙는다.
// ── 새 도전(onChoose sj_open2 → sj_pick2): 아래 OPEN 조건이 맞은 그 달(조용한 달, 12월 거름)에 장면. 예고 없음.
//    도전 → sj.u2 = { t } · 고르는 장면(이해도·궁합·선배 메모를 보여 줌) → 고르면 시작 + 그 투잡 스승을 바로 만난다(mentor.js veteranMeet: 4턴 질문,
//    이미 제자면 다시 찾아가는 장면) + 스승 특전(sj.js BOOST.m: 첫 24달 초반 고생 진행 ×1.25 · 경험 ×1.5 · 첫 손님 +5%p).
//    지금은 지킨다 → OPEN.again 달 뒤 조건이 맞으면 다시. 고르기를 미루면 투잡 탐색에서 직접 시작해도 그달 마감에 스승 장면(sj.u2.nj).
// ── 갈아타기(onChoose sj_swap): 잠금 중, 투잡 하나, 그 투잡 5년 안팎(SWAP.from~to 달)이고 **잘 안 될 때만**(12-15 밤 대표 "무조건 나오는게 아니라 잘안될때만"): 최근 12달 평균 이익도, 그 전 12달 평균 이익도
//    생활비의 30% 밑이고(2년 내리, 적자 포함), 1년 새 생활비의 10% 넘게 늘지도 않았을 때. 조용한 달에 장면. 2년을 보는 까닭: 방을 늘리거나 본업 관문에 돈을 넣은 해 하나는 투자지 부진이 아니다(펫시팅 영업장 4,300만). 같은 까닭으로 최근 1년 안에 큰돈을 넣은 달이 있으면 묻지 않는다(SWAP.capex).
//    뺀 것: "그 전 해보다 25% 줄었지만 생활비 밑"(웹소설·무인카페가 잘 벌면서도 걸림) · "궁합이 더 좋은 후보가 있음"(에어씨앤씨가 잘 되는데 걸림). 가운데 값은 써 봤다가 버림(웹소설처럼 몰아서 들어오는 투잡이 300판에 286번 걸림). 갈아탄다 → 지금 투잡 정리(가게는 양도·폐업 등 원래 엔진 함수, 컨설팅 대기 고객은 소개) → 새 투잡 시작 +
//    갈아타기 특전(sj.js BOOST.w: 준비 2/3 채움 · 첫 24달 진행 ×1.2 · 경험 ×1.25) + 12-16 넘겨받는 것(아래 CARRY: 정리금 · 새 투잡 부대비용 감면). 계속 판다 → SWAP.again 달 뒤 한 번 더(투잡마다 SWAP.ask 번까지).
// 저장 s.sj: u2 { t 푼 달, old 1, nj, mt } · u2a { n 물은 수, t 마지막으로 물은 달 } · swa { 투잡: [물은 수, 달] } · swN 갈아탄 수 · swT 마지막으로 갈아탄 달 · swF 마지막으로 접은 투잡 · swc { 새 투잡: { f 접은 투잡, t 갈아탄 달, m 접은 투잡을 한 달 수, cut 부대비용 감면 } }(12-16, 없으면 감면 없음)
//   sj.rp[투잡].mtr 스승 특전 시작 달 · .swp 갈아타기 특전 시작 달. 없으면 '아직'으로 읽는다(t_oldsave STRIP sj 에 넣음).
// 난수: 엔진 난수를 쓰지 않는다(스승 질문 장면만 원래처럼 r). 화면 글에 '열림·곧·○달 뒤' 같은 예고, 플레이어를 '당신'이라 부르는 말은 쓰지 않는다.
import * as D from "./defs.js";
import * as SJ from "./sj.js";
import * as PR from "./pr.js";
import * as AB from "./abnb.js";
import * as UC from "./ucafe.js";
import * as CHK from "./jobs/chicken.js";
import * as REG from "./reg.js";
import { CHAR, jo, won, log, fireInfo, monthlySpend, addMoney } from "./core.js";
import { veteranMeet, MENTOR_OF, banOf, metOf } from "./mentor.js";

// 파이어 진척 = 화면의 '파이어 n%'(fireInfo.ratio). 대표 말 80% 를 재 보니(2회차 봇 300판 × 14) 80% 면 16~58% 판이 46~48세에, 60% 면 31~86% 판이 45~47세에 열었다(판은 50세에 끝남)
// → 대표 12-15 "70%로 가자, 전체 밸런스 조정할 때 다시 언급해줘": 70%. 전체 밸런스 때 다시 볼 것(CHANGELOG 12-15)
export const OPEN = { t: 180, fire: 0.7, stable: 5, again: 12, max: 4 }; // 15년(게임 180달) · 파이어 진척 70% · 최근 6달 중 5달 흑자 · 지킨다면 12달 뒤 다시 · 고르는 장면 후보 수
if (typeof process !== "undefined" && process.env?.SLFIRE) OPEN.fire = +process.env.SLFIRE; // 봇 시험용
export const SWAP = { from: 54, to: 84, again: 24, ask: 2, stag: 0.3, grow: 0.1, capex: 5, max: 3, ageTo: 47 }; // 그 투잡 시작 54~84달 · 다시 묻기 24달 · 투잡마다 2번 · 잘 안 됨 문턱(최근 12달도 그 전 12달도 평균 이익 < 생활비의 30%) · capex: 최근 12달 안에 한 달 −생활비×5 넘는 지출이 있으면 투자한 해로 보고 묻지 않음 · grow: 1년 새 생활비의 10% 넘게 늘었으면 묻지 않음
// 12-15 대표 "초반에 부진한 투잡은 빼자": 원래 곡선이 5년 차 무렵에 부진한 투잡은 갈아타기를 묻지 않는다.
//   기준: 끈 봇(2회차 300판, 갈아타기 없음)에서 투잡 시작 54~84달의 최근 12달 이익·그 전 12달·생활비 중앙값이 위 정체 판정에 걸리는 투잡.
//   구매대행 a12 23만 · 생활비 179만(0.13, 판 중앙값이 정체인 판 100%) · 세차 −44만 · 180만(66%). 파티룸 187 · 206(0.91, 24%) · 펫시터 185 · 181(34%)은 걸리지 않아 남긴다
export const SWAP_SKIP = new Set(["buying", "carwash", "pr"]) /* 12-16 저녁 대표 "파티룸은 빼자" */;
if (D.PIONEER_ON && D.PN4_ON) SWAP_SKIP.add("pioneer"); // 12-18 취미 개척: 초반이 낮은 곡선(5년 무렵 부진이 정상)이고 10년 섞기 장면이 따로 있다
// 12-16 갈아타며 넘겨받는 것(대표 "밸런스는 추천대로": 갈아탄 판이 함정이 되지 않게). 장사를 5년 해 본 사람은 두 번째 장사를 덜 새게 굴린다.
//   pay · payTo: 정리금 = 접은 투잡을 한 달 수(payTo 달까지만 센다) × pay 만원 × 물가. 집기·비품을 처분하고 단골 명단·예약 채널을 넘긴 값(가게 양도금·보증금은 원래 엔진 함수가 따로 돌려준다)
//   cut: 새 투잡의 부대비용을 이만큼 덜 뗀다(market.js sideCut 이 s.sj.swc[투잡].cut 을 뺀다. 넘치면 장부 '단골·입소문' 수입, 다른 감면과 합쳐 기본값 −0.6 바닥은 그대로). 따라온 단골 + 새는 돈을 아는 눈. 그 투잡을 하는 동안 내내
//   재 본 것(2회차 봇 300판 가운데 갈아타기를 물은 판만, 같은 씨앗): 갈아탄 판이 낮은 까닭은 늦게 시작해서다(6~10년 차에 0에서 시작. 처음부터 한 판은 타로 19% · 컨설팅 33% · 세차 57%+).
//     초반 고생·배우는 기간을 통째로 없애도, 타로를 3단계에서 시작해도, 1억을 얹어도 파티룸 → 타로는 7~12%(잡음 안)라 BOOST.w(sj.js)는 그대로 두고 돈 쪽만 받친다.
//     이 값(30만 · −20%p)으로 파티룸에서 갈아탄 판의 파이어: 타로 7~10 → 9~12% · 컨설팅 11 → 18% · 세차 17 → 25%(계속 판 판 33%, 물은 판이 버티면 32%). 봇은 늘 타로로 가므로(SWTO 로 바꿔 잼) 기본 측정은 가장 낮은 쪽이다.
//     250만 · −60%p 면 타로가 22%(70% 선)까지 오르지만 컨설팅 43% · 세차 39%로 계속 판 판을 넘는다(갈아타기가 정답이 됨) → 쓰지 않음. 값을 바꾸려면 타로만 보지 말고 SWTO=cs·carwash 도 같이 잴 것
export const CARRY = { pay: 30, payTo: 96, cut: 0.2 };
if (typeof process !== "undefined" && process.env?.SWC) Object.assign(CARRY, JSON.parse(process.env.SWC)); // 봇 시험용(예: SWC='{"cut":0}')
const on = (s) => !!D.SLOT15_ON && !!s?.sj && !s.flags?.noProbation;
const N = (k) => D.SIDEJOBS[k]?.n || k;
const out_ = (s) => !!(s.co?.quit || s.co?.fired);
const ageAt = (s, t = s.t) => Math.floor((s.startAge ?? 27) + t / 12);

// ───────── 투잡 이익(만원/달) ─────────
function pfAt(s, job, h, i) {
  if (job === "pr") return h.pr || 0; if (job === "cs") return h.cs || 0; if (job === "insta") return h.ig || 0;
  if (job === "airbnb") return s.ab?.hist?.[i] ?? 0; if (job === "ucafe") return s.uc?.hist?.[i] ?? 0;
  return h.px?.[job] ?? 0;
}
export function jobAvg(s, job, n = 12, skip = 0) {
  const H = s.hist || [], L = [];
  // 에어씨앤씨·무인카페는 자기 hist 가 달마다 하나씩(끝에서부터 맞춘다)
  const own = job === "airbnb" ? s.ab?.hist : job === "ucafe" ? s.uc?.hist : null;
  for (let k = skip; k < skip + n; k++) {
    if (own) { const i = own.length - 1 - k; if (i < 0) break; L.push(own[i] || 0); continue; }
    const i = H.length - 1 - k; if (i < 0) break; L.push(pfAt(s, job, H[i], i));
  }
  return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
}
// 12-15 밤: 최근 n달 가운데 가장 나쁜 달(갈아타기: 큰돈을 넣은 해인지 본다)
function jobMin(s, job, n = 12) {
  const H = s.hist || [], own = job === "airbnb" ? s.ab?.hist : job === "ucafe" ? s.uc?.hist : null; let m = 0;
  for (let k = 0; k < n; k++) { const i = (own || H).length - 1 - k; if (i < 0) break; m = Math.min(m, own ? own[i] || 0 : pfAt(s, job, H[i], i)); }
  return m;
}
const stableSide = (s) => { const H = (s.hist || []).slice(-6); return H.length >= 6 && H.filter((h) => (h.side || 0) > 0).length >= OPEN.stable; };
const busy = (s, scenes) => s.cal === 12 || scenes.length >= 2 || scenes.some((x) => x && (x.cine || x.kind === "year" || x.kind === "wedding" || x.unl));
const yrsOf = (s, job) => Math.max(1, Math.round((s.t - SJ.backT0(s, job)) / 12));

// ───────── 후보: 이제까지 모은 정보(이해도·발견·궁합·선배 메모) ─────────
function cands(s, skip, max, minInt) {
  const sj = s.sj, memo = sj.memo || {};
  return Object.keys(D.SIDEJOBS).filter((k) => SJ.mainPlay(k) && !SJ.isActive(s, k) && k !== skip && (SJ.isFound(s, k) || (sj.int[k] || 0) >= minInt))
    .sort((a, b) => (SJ.isFound(s, b) ? 1 : 0) - (SJ.isFound(s, a) ? 1 : 0) || SJ.fit(s, b).v - SJ.fit(s, a).v || (sj.int[b] || 0) - (sj.int[a] || 0))
    .slice(0, max).map((k) => candOf(s, k));
}
const candOf = (s, k) => ({ k, n: N(k), v: SJ.isFound(s, k) ? 100 : Math.round(s.sj.int[k] || 0), g: SJ.fit(s, k).g, m: ((s.sj.memo || {})[k] || []).length });
const candLabel = (c, pre = "") => `${pre}${c.n} · 이해도 ${c.v}% · 궁합 ${c.g}${c.m ? ` · 메모 ${c.m}줄` : ""}`;

// ───────── 새 도전(15년) ─────────
export function openOk(s) {
  const sj = s.sj; if (!on(s) || !SJ.slotLocked(s) || s.over || s.ended) return false;
  if (s.t < OPEN.t || !(sj.active || []).length) return false;
  if (sj.u2a && s.t - sj.u2a.t < OPEN.again) return false;
  if (fireInfo(s).ratio < OPEN.fire || !stableSide(s)) return false;
  return cands(s, null, 1, 30).length > 0;
}
export function openScene(s) {
  const job = s.sj.active[0], y = yrsOf(s, job), t0 = SJ.backT0(s, job), fi = fireInfo(s), pct = Math.min(99, Math.round(fi.ratio * 100)), n = (s.sj.u2a?.n || 0);
  const again = n > 0;
  const text = again
    ? `${ageAt(s)}세. 서랍 속 메모장이 또 눈에 들어왔다. ${jo(N(job), "은", "는")} 여전히 알아서 굴러가고, 통장은 목표의 ${pct}%까지 왔다.\n\n지킬 만큼 지켰다. 이번엔 정말, 하나 더 해 볼까.`
    : `${ageAt(s)}세. ${N(job)} ${y}년 차.\n\n${t0 < s.t - 12 ? `${ageAt(s, t0)}살의 밤이 떠오른다. 메모장 하나 들고 ${N(job)} 이야기를 물으러 다니던 때. 그때는 하나도 벅찼다.\n\n` : ""}지금은 다르다. 손님은 알아서 오고, 장부는 눈 감고도 맞는다. 모은 돈은 파이어 목표의 ${pct}%. 충분히 안착했다.\n\n그렇다면 이번엔, 더 크게 벌어 볼 차례다.`;
  return { kind: "event", tag: "새 도전", title: again ? "다시, 그 메모장" : "한 번 더, 크게", cine: "sj_open2", pace: "keep", text, onChoose: "sj_open2", sl: { k: "open" },
    choices: [{ t: "도전한다 · 새 투잡을 하나 더 꾸린다", eff: { mental: 3 }, text: "" }, { t: "지금은 지킨다", eff: {}, text: "가진 것을 더 단단히 다지기로 했다. 메모장은 서랍에 다시 넣었다." }] };
}
// 12-18 취미 개척 10년 섞기(sj.u2.pn): pre = 먼저 보여 줄 투잡 키(그 취미와 잘 맞는 것). 이해도가 모자라도 앞에 세운다(고르면 sj_pick2 가 발견 처리)
function pickScene(s, pre) {
  const pn = !!s.sj?.u2?.pn, P = (Array.isArray(pre) ? pre : []).filter((k, i, a) => a.indexOf(k) === i && SJ.mainPlay(k) && !SJ.isActive(s, k));
  const L = [...P.map((k) => candOf(s, k)), ...cands(s, null, OPEN.max, 30).filter((c) => !P.includes(c.k))].slice(0, OPEN.max); if (!L.length) return null;
  const y = Math.max(1, Math.round(s.t / 12));
  if (pn) return { kind: "event", tag: "섞기", title: "무엇을 섞을까", text: "작업실 화이트보드 한가운데에 내가 만든 취미를 크게 적었다. 그 옆에 메모장 속 이름들을 하나씩 붙여 본다. 선이 바로 이어지는 것부터.\n\n하나를 고르면 그 일의 고수를 바로 찾아간다. 그동안 쌓은 이름이면 소개 한 줄로 충분하다.",
    onChoose: "sj_pick2", sl: { k: "pick", pn: 1, ks: L.map((c) => c.k) }, choices: [...L.map((c) => ({ t: candLabel(c), eff: {}, text: "" })), { t: "조금 더 생각한다", eff: {}, text: "" }] };
  return { kind: "event", tag: "새 도전", title: "무엇에 도전할까", text: `메모장에 적힌 이름들. 보고, 가 보고, 물어보며 모은 ${y}년 치 정보다. 이번엔 맨땅이 아니다.\n\n하나를 고르면 그 일의 고수를 바로 찾아간다. 그동안 쌓은 짬밥이면 소개 한 줄로 충분하다.`,
    onChoose: "sj_pick2", sl: { k: "pick", ks: L.map((c) => c.k) }, choices: [...L.map((c) => ({ t: candLabel(c), eff: {}, text: "" })), { t: "조금 더 생각한다", eff: {}, text: "" }] };
}
// 스승 특전 + 스승 장면. 장면은 돌려준다(부른 쪽이 줄에 넣는다)
function mentorOf(s, r, job) {
  const sj = s.sj, p = SJ.rp(s, job); if (p.mtr === undefined) p.mtr = s.t;
  if (sj.u2) { sj.u2.nj = job; sj.u2.mt = s.t; }
  const y = Math.max(1, Math.round(s.t / 12)), id = MENTOR_OF[job], c = id && CHAR[id];
  let sc = null; try { sc = veteranMeet(s, r, job, y); } catch (e) { console.warn("[새 도전 스승]", e); }
  if (sc) return sc;
  const ok = c && !s.rel?.[id]?.spouse && s.rel?.[id]?.gone == null;
  if (ok) { const ban = banOf(job);
    return { kind: "story", tag: "스승", who: id, expr: "smile", title: `${metOf(s, job) ? "스승을 다시 찾아갔다" : "스승을 찾아갔다"} · ${c.name}`, text: `${metOf(s, job) ? `${c.name}에게 오랜만에 연락했다. 예전에 ${N(job)} 이야기를 물으러 갔던 그 사람.` : `${c.name}에게 연락했다. 이 바닥에서 이름난 사람이다.`}\n\n{${id}}${ban ? `"드디어 하는구나. ${y}년 버틴 사람이면 기초는 건너뛰자. 처음부터 같이 보자."` : `"드디어 하는군요. ${y}년 버틴 사람이면 기초는 건너뛰어도 돼요. 처음부터 같이 봐요."`}\n\n그날 밤, 수첩 세 장이 빼곡해졌다.`, choices: [{ t: "계속", eff: { aff: 3 }, text: "" }] }; }
  return { kind: "story", tag: "스승", title: `고수를 찾아갔다 · ${N(job)}`, text: `${jo(N(job), "을", "를")} 10년 넘게 해 온 사람을 소개받았다. "${y}년 차시면 기초는 됐네요. 바로 본론 갈게요."\n\n두 시간 동안 수첩 세 장을 채웠다. 남들이 3년 걸려 배우는 걸 하룻밤에 들었다.`, choices: [{ t: "계속", eff: {}, text: "" }] };
}
const mtrLine = () => `스승의 가르침 · 첫 2년 배우는 속도 +${Math.round((SJ.BOOST.m.spd - 1) * 100)}% · 첫 손님 +${Math.round(SJ.BOOST.m.f0 * 100)}%p`;

// ───────── 갈아타기(5년) ─────────
const WIND = new Set(["pr", "airbnb", "ucafe", "chicken", "cs"]); // 정리할 것이 있는 투잡(원래 엔진 함수로 정리)
function windOk(s, job) { if (WIND.has(job)) return true; const P = REG.get(job); try { return !P?.stopWhy || !P.stopWhy(s); } catch (e) { return false; } }
function swapInfo(s) {
  const sj = s.sj, job = sj.active[0], t0 = SJ.backT0(s, job), m = s.t - t0, sp = Math.max(1, monthlySpend(s));
  const a12 = jobAvg(s, job, 12), p12 = jobAvg(s, job, 12, 12), low = SWAP.stag * sp, inv = jobMin(s, job, 12) < -SWAP.capex * sp, stag = !inv && a12 < low && p12 < low && a12 < p12 + SWAP.grow * sp; // 잘 안 될 때만: 2년 내리 생활비의 30%도 못 벌고 1년 새 크지도 않았다. 최근 1년 안에 큰돈을 넣은 달(한 달에 생활비의 5배 넘게 나감: 영업장·새 방·새 가게)이 있으면 투자한 해라 묻지 않는다
  const L = cands(s, job, SWAP.max, 50);
  return { job, m, a12: Math.round(a12), p12: Math.round(p12), sp: Math.round(sp), stag, L };
}
export function swapOk(s) {
  const sj = s.sj; if (!on(s) || !SJ.slotLocked(s) || s.over || s.ended || (sj.active || []).length !== 1 || s.fullJob) return false;
  if (ageAt(s) > SWAP.ageTo) return false;
  const job = sj.active[0], A = (sj.swa || {})[job] || [0, -999]; if (SWAP_SKIP.has(job)) return false;
  if (A[0] >= SWAP.ask || s.t - A[1] < SWAP.again || !windOk(s, job)) return false;
  const I = swapInfo(s); if (I.m < SWAP.from || I.m > SWAP.to + (A[0] ? SWAP.again : 0)) return false;
  return I.stag && I.L.length > 0 ? I : false;
}
export function swapScene(s, I) {
  const y = Math.max(1, Math.round(I.m / 12)), old = N(I.job);
  const why = I.a12 <= 0 ? `지난 1년, ${jo(old, "은", "는")} 남는 게 거의 없었다. 그 전 해도 다르지 않았다.` : `지난 1년 평균 한 달 ${won(I.a12)}. 그 전 해도 비슷했다. 늘지 않는다.`; // 12-15 밤: 잘 안 될 때만 묻는다('그럭저럭 굴러간다'·'그 전 해보다 줄었다' 갈래 없앰)
  const text = `밤 열한 시. ${old} ${y}년 차. 책상 위에 영수증이 쌓여 있다.\n\n${why}\n\n서랍에서 오래된 메모장을 꺼냈다. ${I.L.map((c) => c.n).join(", ")}. 예전에 적어 둔 이름들이 아직 거기 있다. ${old}에서 배운 것까지 들고 가면, 처음보다는 덜 헤맬 것이다.`;
  return { kind: "event", tag: "갈림길", title: "갈아타 볼까?", cine: "sj_swap", pace: "keep", text, onChoose: "sj_swap", sl: { k: "swap", job: I.job, ks: I.L.map((c) => c.k), a12: I.a12, sp: I.sp, stag: I.stag, m: I.m },
    choices: [...I.L.map((c) => ({ t: candLabel(c, "갈아탄다 → "), eff: {}, text: "" })), { t: `${jo(old, "을", "를")} 계속 판다`, eff: {}, text: "" }] };
}
function windDown(s, job) {
  const c0 = s.cash, L = [];
  try {
    if (job === "pr") for (const rm of [...(s.pr?.rooms || [])]) PR.closeRoom(s, rm.id);
    if (job === "airbnb") for (const u of [...(s.ab?.units || [])]) AB.close(s, u.id);
    if (job === "ucafe") for (const st of [...(s.uc?.stores || [])]) UC.close(s, st.id);
    if (job === "chicken") for (const st of [...(s.chicken?.stores || [])]) CHK.sellStore(s, st.id);
    if (job === "cs" && s.cs?.queue?.length) { L.push(`대기 고객 ${s.cs.queue.length}명은 아는 컨설턴트에게 소개했다`); s.cs.queue = []; }
  } catch (e) { console.warn("[갈아타기 정리]", e); }
  const d = Math.round(s.cash - c0); if (d) L.unshift(`${N(job)} 정리 ${d >= 0 ? "+" : "−"}${won(Math.abs(d))}`);
  return L;
}
// 12-16 넘겨받는 것: 정리금(현금) + 새 투잡 부대비용 감면. 돌려주는 것 = { L 결과 창 줄, txt 장면 글에 붙일 문단 } — 모두 일어난 뒤 기록
function carry(s, old, k, m) {
  const L = [], T = [], pay = Math.round(Math.min(CARRY.payTo, Math.max(0, m)) * CARRY.pay * (s.pi || 1) / 10) * 10, cut = Math.max(0, +CARRY.cut || 0);
  const shop = WIND.has(old) && old !== "cs"; // 가게가 있던 투잡(집기·비품) / 몸과 장비로 하던 투잡
  if (pay > 0) { s.cash += pay; addMoney(s, "inc", "투잡 정리금", pay); L.push(`${N(old)} 정리금 +${won(pay)} · ${shop ? "집기와 단골 명단을 넘겼다" : "장비와 자료를 넘겼다"}`); T.push(shop ? "집기와 비품은 중고로 넘겼고, 단골 명단은 자리를 이어받은 사람이 값을 치르고 가져갔다." : "쓰던 장비와 모아 둔 자료는 같은 일을 시작하는 후배가 값을 치르고 가져갔다."); }
  if (cut > 0) { (s.sj.swc = s.sj.swc || {})[k] = { f: old, t: s.t, m, cut }; L.push(`따라온 단골 · ${N(k)} 부대비용 −${Math.round(cut * 100)}${D.CUT_U}`); T.push(`단골 몇은 새 명함을 받아 갔다. "새로 하시는 것도 한번 볼게요."`); }
  return { L, txt: T.length ? `\n\n${T.join(" ")}` : "" };
}

// ───────── 달 마감(core.js endMonth 끝, 2부 목표·회사 자리 뒤) ─────────
export function month(s, r, notes, scenes) {
  if (!on(s) || s.over || s.ended) return;
  const sj = s.sj;
  // 1) 새 도전으로 연 칸에 투잡 탐색에서 직접 시작한 투잡: 그달 마감에 스승
  if (sj.u2 && !sj.u2.old && sj.u2.nj && sj.u2.mt == null && SJ.isActive(s, sj.u2.nj)) { const sc = mentorOf(s, r, sj.u2.nj); notes.push(mtrLine()); if (sc) scenes.push(sc); return; }
  if (!SJ.slotLocked(s) || busy(s, scenes)) return;
  if (openOk(s)) { sj.u2a = { n: (sj.u2a?.n || 0) + 1, t: s.t }; scenes.push(openScene(s)); return; }
  const I = swapOk(s); if (I) { const A = (sj.swa = sj.swa || {}); A[I.job] = [((A[I.job] || [0])[0] || 0) + 1, s.t]; scenes.push(swapScene(s, I)); }
}

// ───────── 선택(core.js SCENE_FN) ─────────
export const SL_CHOOSE = {
  sj_open2(s, r, i, okv, sc0) {
    const sj = s.sj, pn = !!(sc0?.sl?.pn || sj.u2?.pn); /* 12-18 취미 개척 10년 섞기: 장면 sl.pn(또는 미리 둔 u2.pn)이면 기록 글이 '섞기'로 */ if (i !== 0) return [pn ? "지금은 취미 하나에 집중" : "지금 투잡에 집중"];
    sj.u2 = { t: s.t, ...(pn ? { pn: 1 } : {}) }; sj.addT = s.t; // '투잡을 하나 더?' 장면은 이걸로 갈음
    log(s, pn ? "내가 만든 취미에 다른 일을 섞어 보기로 했다." : "15년을 지나 새 투잡에 도전하기로 했다.", "work");
    s._sceneText = pn ? "화이트보드에 선을 하나 그었다. 취미에서 다른 일로." : "메모장을 다시 폈다. 그동안 모아 둔 이름과 숫자들이 그대로 있었다.";
    const sc = pickScene(s, pn ? sc0?.sl?.pre : null); if (sc) s.sceneQ.unshift(sc);
    return [`투잡 칸 ${SJ.slots(s)}개`];
  },
  sj_pick2(s, r, i, okv, sc) {
    const k = sc?.sl?.ks?.[i];
    if (!k) { s._sceneText = "서두를 것 없다. 마음이 정해지면 그때 시작하자."; return ["투잡 탐색에서 언제든 시작할 수 있어요"]; }
    if (!SJ.isFound(s, k)) SJ.found(s, k, "메모장에서 다시 꺼냄");
    const res = SJ.start(s, k); if (!res.ok) { s._sceneText = res.msg; return []; }
    const nth = out_(s) ? "두 번째 일" : "세 번째 출근";
    s._sceneText = `${jo(N(k), "으로", "로")} 정했다. ${nth}이 생겼다. 전체 메뉴에 ${N(k)} 칸이 열렸다.`;
    const m = mentorOf(s, r, k); if (m) s.sceneQ.unshift(m);
    return [`${N(k)} 시작`, mtrLine(), ...(res.hid || []).map((x) => `숨은 특성: ${x}`)];
  },
  sj_swap(s, r, i, okv, sc) {
    const S = sc?.sl || {}, k = S.ks?.[i], old = S.job;
    if (!k || !old || !SJ.isActive(s, old)) { s._sceneText = "한 우물을 더 파 보기로 했다. 메모장은 다시 서랍으로."; return [`${N(old)} 계속`]; }
    const m0 = Math.max(0, s.t - Math.max(SJ.backT0(s, old), s.sj.onT?.[old] ?? -1e9)); // 12-16 QA: 접었다 다시 시작했으면 다시 시작한 달부터 // 접는 투잡을 한 달 수(정리하기 전에 잰다)
    const L = windDown(s, old), st = SJ.stop(s, old);
    if (!st.ok) { s._sceneText = `아직은 정리할 게 남았다. ${st.msg}`; return []; }
    if (!SJ.isFound(s, k)) SJ.found(s, k, "갈아타며");
    const res = SJ.start(s, k); if (!res.ok) { s._sceneText = res.msg; return L; }
    const p = SJ.rp(s, k); p.prep = Math.max(p.prep || 0, 2); p.swp = s.t;
    const CL = carry(s, old, k, m0);
    const sj = s.sj; sj.swN = (sj.swN || 0) + 1; sj.swT = s.t; sj.swF = old;
    log(s, `${jo(N(old), "을", "를")} 정리하고 ${jo(N(k), "으로", "로")} 갈아탔다.`, "work");
    s._sceneText = `${jo(N(old), "을", "를")} 정리했다. 새 명함을 팠다. ${N(k)}.\n\n${N(old)}에서 익힌 손님 다루는 법, 장부 보는 눈은 어디 가지 않는다.${CL.txt}`;
    return [...L, ...CL.L, `${N(k)} 시작`, `갈아타기 특전 · 준비 2/3 · 첫 2년 배우는 속도 +${Math.round((SJ.BOOST.w.spd - 1) * 100)}%`, ...(res.hid || []).map((x) => `숨은 특성: ${x}`)];
  },
};

// 12-18 취미 개척 10년 섞기 훅(A 담당 엔진이 부른다). 잠금을 '섞기'로 풀고(sj.u2 = { t, pn: 1 }) 기록을 남긴 뒤 고르는 장면을 돌려준다(부른 쪽이 줄에 넣는다).
//   pre = 먼저 보여 줄 투잡 키(그 취미와 잘 맞는 둘). 이미 풀린 판이면 기록 없이 고르는 장면만. 스위치가 꺼졌거나 잠금이 없는 판(SLOT15 끔·시험 판)이면 null
export function openMix(s, pre) {
  if (!(D.PIONEER_ON && D.PN4_ON) || !on(s)) return null; const sj = s.sj;
  if (!sj.u2) { sj.u2 = { t: s.t, pn: 1 }; sj.addT = s.t; log(s, "내가 만든 취미에 다른 일을 섞어 보기로 했다.", "work"); }
  return pickScene(s, pre);
}
// ───────── 봇(sim/balance_bot.mjs) ─────────
// 새 도전: 늘 도전하고 첫 후보(이해도·궁합 높은 순). 갈아타기: 최근 12달 평균 이익이 생활비의 30% 밑(파이어 전망이 낮음)일 때만 첫 후보로 갈아탄다
export function botPick(s, sc) {
  const S = sc.sl || {};
  if (sc.onChoose === "sj_open2") return 0;
  if (sc.onChoose === "sj_pick2") return 0;
  if (sc.onChoose === "sj_swap") { const go = S.a12 < SWAP.stag * S.sp, to = typeof process !== "undefined" ? process.env?.SWTO : null;
    if (go && to && S.ks?.length && to !== S.job && SJ.mainPlay(to)) S.ks[0] = to; // 봇 시험용 SWTO=<투잡>: 첫 후보 대신 그 투잡으로 갈아탄다(봇은 재려는 투잡과 타로만 찾아 둬서 늘 타로로 간다. 들이는 투잡에 따라 결과가 얼마나 다른지 잰다)
    return go ? 0 : sc.choices.length - 1; }
  return null;
}
// ───────── 시험(주소 #auto…-sl15open · -sl15swap · -sl15pick) ─────────
export function demo(s, kind) {
  s.flags.noProbation = false; delete s.sj.u2; delete s.sj.u2a; delete s.sj.swa;
  const job = s.sj.active[0] || "pr";
  while (s.sj.active.length > 1) s.sj.active.pop();
  for (const k of ["tarot", "webnovel", "cs"]) if (k !== job) SJ.found(s, k);
  if (kind === "swap") return swapScene(s, { job, m: 60, a12: 40, p12: 60, sp: monthlySpend(s), stag: true, L: cands(s, job, SWAP.max, 50) });
  if (kind === "pick") { s.sj.u2 = { t: s.t }; return pickScene(s); }
  return openScene(s);
}
