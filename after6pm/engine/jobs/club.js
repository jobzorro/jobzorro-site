// 취미 모임(11-23): 회원이 회비를 내고 매주 한 번 모이는 모임을 내가 운영한다. "회원이 많을수록 잘되고, 내가 빠지면 흩어진다."
// 여는 조건: 모이는 취미(와인·독서·보드게임·러닝·밴드·사진·여행·축구 관람)를 6번 넘게 다녔을 것 → 그 달에 투잡으로 발견된다(idle).
// 종목은 다녀 본 취미 중에서 고른다. 내 파티룸에서 열면 대관료가 0이고 투잡 칸을 안 쓴다(slot). 파티룸 2차 길 B("내가 채운다")의 감소를 푼다(wave.js prFill).
// 돈 단위 만원. 규약: engine/jobs/README.md
import * as D from "../defs.js";
import { addMoney, log, won, gainStat, pushUnl, jo, mod } from "../core.js"; // mod: 12-09 성향 카드 숨은 특성(clJoin·clLeave·clSat)
import * as SYN from "../syn.js";
import * as SJ from "../sj.js";
import * as CG from "./club_guest.js"; // 12-16 손님 장면(모임 전용 라이벌·스승 글을 파티룸 줄기 사이에)
import * as UND from "../und.js"; // 11-28 업의 이해도 효과(함수 안에서만 쓴다. 스위치 UND_ON 이 꺼져 있으면 늘 0 · false)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// fee: 월 회비(1인) · per: 회원 1인당 드는 돈(다과·재료) · cap: 빌린 공간 정원 · top: 내 파티룸에서 열 때 한 모임이 커질 수 있는 끝(그 안에서 방 평수가 정원을 정한다) · keep: 잘 안 나가는 정도(이탈 배수) · venue: 대관이 필요한가 · sea: 붐비는 달(없으면 늘)
export const KINDS = {
  wine: { n: "와인 모임", fee: 10, per: 3.5, cap: 16, top: 45, keep: 0.8, venue: true, d: "회비가 높고 재료비도 크다. 회원이 잘 안 나간다" },
  book: { n: "독서 모임", fee: 4, per: 0.4, cap: 14, top: 45, keep: 0.75, venue: true, d: "돈은 적지만 유지가 쉽다" },
  board: { n: "보드게임 모임", fee: 5, per: 0.8, cap: 24, top: 50, keep: 1, venue: true, d: "인원을 많이 받을 수 있다" },
  run: { n: "러닝 크루", fee: 3, per: 0.3, cap: 40, keep: 1.1, venue: false, d: "장소가 필요 없다. 뒤풀이만 연다" },
  band: { n: "직장인 밴드", fee: 8, per: 1.5, cap: 12, top: 18, keep: 0.85, venue: true, d: "정원이 작다. 분기마다 발표회" },
  photo: { n: "사진 모임", fee: 5, per: 0.6, cap: 20, keep: 0.95, venue: false, d: "출사는 밖에서, 품평만 모여서" },
  travel: { n: "여행 모임", fee: 6, per: 1, cap: 20, keep: 1, venue: false, d: "분기마다 큰 여행" },
  soccer: { n: "축구 관람 모임", fee: 6, per: 2, cap: 30, top: 50, keep: 1.15, venue: true, sea: [8, 9, 10, 11, 12, 1, 2, 3, 4, 5], d: "시즌에만 붐빈다" },
};
// need: 취미를 몇 번 다녀야 열리나 · weeks: 한 달 모임 횟수 · rentPer: 빌린 공간 1회 대관료 · thin/full: 썰렁한 선·대기 명단이 생기는 선 · seed: 첫 회원(다닌 횟수당)
// wom: 입소문(회원 1명당 새 회원) · promo: 모집 한 번에 오는 사람 · leave: 기본 이탈 · thinLeave: 썰렁할 때 더 나감 · subPay: 부운영진 수고비 · feeStep: 회비 단계
// 12-05 긴 판 묶음 1(C4, 대표 "추천대로"): 3단계 유료 커뮤니티 = 정원 참 + 모임 연 지 stgM3 달 · 4단계 동네 브랜드 = 정원 찬 달 stgRun 달 이어서(전 12).
// 엔딩 「대기 명단이 있는 모임」은 그대로 12달(endRun. 대표 결정). 단계 값(C.stg.sg)은 오르기만 해서 이미 오른 저장은 내려가지 않는다
// 12-16 시계 줄이기(대표 "추천대로"): 12-15부터 모임은 파티룸 2차 고비(42~45세)에서만 시작해, 24달을 기다리면 4단계와 2부 목표를 50세 전에 못 본다 → stgRun 24 → 12.
//   엔딩(endRun 12)과 같은 달이 된다: 그달엔 엔딩 화보 한 장에 4단계 해금 줄(🔓 모임 연혁)이 붙어 뜬다(STG_CINE 4 → core.js mergeUnlock. 12-05 전과 같은 꼴). 화보를 이미 본 저장은 해금 장면만 뜬다
// 12-17 대표 "취미 모임은 이걸로 돈 벌기가 진짜 힘들어, 초반에 사람 많게 키우는 게 힘들고 돈을 찔끔찔끔": 새 회원 바탕(0.5)·모집·입소문을 줄이고 회비를 낮춘다. 스위치 CURVE_ON(끄면 전과 같음) · 봇 손잡이 CLS=JSON
export const CL_SLOW = { on: D.CURVE_ON, base: 0.3, promo: 0.6, wom: 0.7, fee: 0.45, prf: 1 }; /* prf: 내 모임 회원이 파티룸 2차 길 B 감소를 푸는 몫 배율 */ /* 2회차 봇 80판 모임만의 한 달 남는 돈: 전 239 · 350 · 339 · 324만 → 13 · 58 · 60 · 62만(회비 0.6 이면 58 · 128 · 135 · 131). 모임 판 파이어 40 → 33%는 먼저 하던 파티룸 몫 */ if (typeof process !== "undefined" && process.env?.CLS) Object.assign(CL_SLOW, JSON.parse(process.env.CLS));
const slw = (k) => (CL_SLOW.on ? CL_SLOW[k] : 1);
export const CL_STG = { stgM3: 6, stgRun: 12, endRun: 12 };
export const CL_BAL = { need: 6, weeks: 4, rentPer: 6, thin: 8, full: 20, seed: 0.5, wom: 0.05, promo: 1.2, leave: 0.045, thinLeave: 0.1, subPay: 25, subAt: 20, fees: [0.8, 1, 1.25, 1.5], after: 6, afterCost: 15, evP: 0.07, evGap: 10, partnerMax: 2, partnerDc: 55 };
// 12-16 정원은 평수로(대표 "파티룸 평수에 따라 정원이 차이나게"): 17평 20명 · 20평 26명 · 30평 45명 · 50평부터 80명(defs PR_SIZE.ppl), 종목마다 끝(top: 와인·독서 45 · 보드게임·축구 50 · 밴드 18).
//   전에는 방 크기 × 1.1 이되 종목 정원의 1.5배(와인 24명)에서 막혀, 방이 커도 정원이 거의 같았다
if (typeof process !== "undefined" && process.env?.CLB) Object.assign(CL_BAL, JSON.parse(process.env.CLB)); // 봇 시험용
export const LV = [
  { n: "첫 모임", need: "회원 8명" }, { n: "정기 모임", need: "회원 20명 + 모임 연 지 6달" }, { n: "대기 명단이 있는 모임", need: "회원 20명 이상을 12달" }, { n: "동네 커뮤니티", need: "끝까지 왔다" },
];
const pi = (s) => SYN.pi(s);
// 12-05 '정기 모임' 기준 인원: 20명. 정원이 그보다 작은 종목(밴드 12·독서 14·와인 16)은 그 종목 정원. 3단계·대기 명단 엔딩·부운영진이 모두 이 값을 본다
export const fullOf = (s) => { const K = KINDS[s?.club?.kind]; if (!K) return CL_BAL.full; const rm = K.venue ? myRoom(s) : null; return Math.min(CL_BAL.full, K.cap, rm ? Math.max(CL_BAL.thin, roomPpl(rm)) : 99); }; // 12-16 작은 내 파티룸(17평 아래)이면 그 방 정원
// 내가 열 수 있는 종목(다녀 본 취미)
export const myKinds = (s) => Object.keys(KINDS).filter((k) => (s.hb?.cnt?.[k] || 0) >= CL_BAL.need);
export const eligible = (s) => myKinds(s).length > 0;
// 12-15 파티룸 고비 '내 모임을 데려와 내가 채운다'(wave.js, 대표 "벽 넘는 데서 취미 모임을 파티룸으로"): 지금 다니는 취미 중 파티룸에 모일 수 있는 종목(대관이 필요한 종목).
//   모임장(취미 등급 4)이면 회원이 더 많이 따라오고 만족도도 높게 시작한다. 고르면 모임 투잡이 덤 칸으로 시작된다(sj.js SIDE_ONLY·dumSlot)
export const waveKinds = (s) => (s.hb?.joined || []).filter((k) => KINDS[k]?.venue).sort((a, b) => SJ.hbLv(s, b) - SJ.hbLv(s, a) || (s.hb.cnt[b] || 0) - (s.hb.cnt[a] || 0));
export function fromWave(s) {
  const k = waveKinds(s)[0], K = KINDS[k], C = s.club; if (!K || !C || C.kind) return null;
  const lead = SJ.hbLv(s, k) >= SJ.HB_KNOWALL, n0 = Math.round((s.hb.cnt[k] || 0) * CL_BAL.seed);
  C.kind = k; C.members = lead ? clamp(n0 + 4, 12, 16) : clamp(n0 + 2, 3, 10); C.sat = lead ? 75 : 65; C.months = 0;
  log(s, `${jo(K.n, "을", "를")} 내 파티룸으로 데려왔다. 첫 회원 ${C.members}명.`, "work");
  return { k, n: K.n, m: C.members, lead };
}
const myRoom = (s) => (SJ.isActive(s, "pr") ? (s.pr?.rooms || []).filter((x) => x.status === "open").sort((a, b) => b.size - a.size)[0] : null);
// 11-28 업의 이해도 효과(스위치 UND_ON). 숙련(300): 다음 달에 나갈 것 같은 회원 수와 까닭이 미리 보인다(outlook) · 정원 ×cap. 봇이 없는 투잡이라 정원 폭을 작게 잡았다
export const CL_UND = { cap: 1.1 };
if (typeof process !== "undefined" && process.env?.CLU) Object.assign(CL_UND, JSON.parse(process.env.CLU)); // 봇 시험용
export const undFx = (s) => ({ on: UND.jobs().includes("club"), v: UND.score(s, "club"), open: UND.at(s, "club", UND.TH.숙련) });
const roomTop = (K) => K.top || K.cap;
const roomPpl = (rm) => D.PR_SIZE.ppl(rm.size || 20); // 12-16 대표 "평수에 따라 정원이 차이나게. 30평 40~50명, 17평 20명"
export const capTop = (s) => { const K = KINDS[s.club?.kind], rm = myRoom(s); return !!(K && K.venue && rm && roomPpl(rm) >= roomTop(K)); }; // 방이 더 커도 정원이 안 늘어나는 모임인가(알림 글)
export function capOf(s) { const C = s.club, K = KINDS[C.kind]; if (!K) return 0; const rm = myRoom(s), base = !K.venue ? K.cap : rm ? Math.min(roomPpl(rm), roomTop(K)) : K.cap; /* 12-16 내 파티룸: 방에 들어가는 만큼(평수). 종목의 top 을 넘지 않는다 */ const v = UND.at(s, "club", UND.TH.숙련) ? Math.round(base * CL_UND.cap) : base; return K.venue && rm ? Math.min(v, roomPpl(rm)) : v; /* 자리를 잘 짜도 방보다 많이는 못 들어간다 */ }
// 탈퇴 조짐(숙련부터 화면에 보인다): 이번 달을 지금대로 마치면 나갈 것 같은 회원 수와 까닭. 아래 month() 의 만족도 · 이탈 식을 그대로 따른다(식을 고치면 여기도 같이). 값을 바꾸지 않는다
export function outlook(s) {
  const C = s.club, B = CL_BAL, K = KINDS[C.kind]; if (!K) return null;
  const hosted = Math.min(B.weeks, C.run + (C.sub ? 2 : 0)), q = hosted / B.weeks, cap = capOf(s), nextCal = s.cal, off = !!(K.sea && !K.sea.includes(nextCal));
  const sat = clamp(C.sat - (C.sat - 60 - mod(s, "clSat", 0)) * 0.08 + (q - 0.75) * 16 - (C.fi >= 2 ? (C.fi - 1) * 2 : 0) - (C.members > cap * 0.95 ? 2 : 0), 0, 100), thin = C.members < B.thin;
  const rate = (B.leave + (thin ? B.thinLeave : 0) + Math.max(0, 55 - sat) / 180 + (C.fi >= 2 ? (C.fi - 1) * 0.02 : 0)) * K.keep * (off ? 1.5 : 1) * mod(s, "clLeave", 1);
  const why = [];
  if (hosted < B.weeks) why.push(`진행 ${hosted}/${B.weeks}번`);
  if (sat < 55) why.push(`만족도 ${Math.round(sat)}(55 아래)`);
  if (thin) why.push(`${B.thin}명이 안 돼 썰렁함`);
  if (C.fi >= 2) why.push("회비가 높음");
  if (off) why.push("비시즌");
  if (C.members > cap * 0.95) why.push("자리가 비좁음");
  const base = B.leave * K.keep * mod(s, "clLeave", 1);
  return { n: Math.round(C.members * rate), rate, sat: Math.round(sat), why, lv: rate >= base * 2 ? 2 : rate > base * 1.2 ? 1 : 0 };
}
export const kindFee = (s, k) => { const K = KINDS[k]; return K ? Math.round(K.fee * CL_BAL.fees[1] * slw("fee") * pi(s) * 10) / 10 : 0; }; /* 12-17 QA: 모임 고르기 단추에 실제 회비 */
export const feeOf = (s) => { const C = s.club, K = KINDS[C.kind]; return K ? Math.round(K.fee * CL_BAL.fees[C.fi ?? 1] * slw("fee") * pi(s) * 10) / 10 : 0; };
export const venueOf = (s) => { const K = KINDS[s.club.kind]; return !K || !K.venue ? "none" : myRoom(s) ? "mine" : "rent"; };
// 파티룸 2차 길 B: 유치한 모임 하나마다, 내 모임 회원 10명마다 감소의 4분의 1이 풀린다
// 12-16 손잡이로 뺌(CL_PRF): part 유치한 모임 하나당 · mem 내 모임 회원 per 명마다(모임장 취미 하나 = per 명 몫) 풀리는 몫 · cap 다 합친 상한. 봇 시험: CLF='{"cap":0.5}'
export const CL_PRF = { part: 0.25, mem: 0.25, per: 10, cap: 1 };
if (typeof process !== "undefined" && process.env?.CLF) Object.assign(CL_PRF, JSON.parse(process.env.CLF));
export function prFill(s) { const F = CL_PRF, p = s.pr?.partners || 0, m = SJ.isActive(s, "club") && venueOf(s) === "mine" ? Math.floor((s.club?.members || 0) / F.per) : 0; return clamp(F.part * p + F.mem * slw("prf") * Math.max(m, hbHome(s)), 0, F.cap); }
// 12-15 대표 "취미 모임의 모임장 정도 되면 투잡이 아니더라도 시너지": 취미 등급 모임장(4)이고 그 취미가 파티룸과 이어지면(D.HOBBIES[id].jobs 에 pr — 러닝·사진·와인·보드게임·밴드·축구 관람)
// 내 파티룸이 열려 있을 때 그 모임 하나를 회원 10명 몫으로 친다(모임 투잡과 같은 크기, 투잡 칸·잠금과 상관없음). 모임 투잡을 내 파티룸에서 하면 둘 중 큰 쪽. 끄기(측정용): 봇 HBPR=0
const HBPR_OFF = typeof process !== "undefined" && process.env?.HBPR === "0";
export function hbLeads(s) { return (s.hb?.joined || []).filter((id) => SJ.hbLv(s, id) >= SJ.HB_KNOWALL && D.HOBBIES[id]?.jobs?.includes("pr")); }
export function hbHome(s) { return HBPR_OFF || !s.pr?.rooms?.some((rm) => rm.status === "open") ? 0 : hbLeads(s).length; }

// 12-01 모임을 접거나 멈출 때 한 모임에만 붙던 설정(부운영진 몫·선결제·회비 단계·연속 기록)을 지운다. 그래야 새로 연 모임이 옛 모임 것을 물려받지 않는다.
// mine = 내가 접었다 → 최고 회원 수도 지워 '빈 방의 모임장'(멈춘 모임 엔딩)이 안 뜨게 한다. 회원이 다 나가 멈춘 것은 기록을 남긴다
function clReset(C, mine) { Object.assign(C, { kind: null, members: 0, run: 0, promo: 0, after: 0, sub: false, wait: 0, share: false, prepay: false, leak: 0, fi: 1, fullRun: 0, lv: 0 }); delete C.qt; /* 12-16 분기 모임 차례는 새 모임에서 처음부터(사람 사건 본 것 기록 evS 는 남긴다) */ if (mine) C.peak = 0; }
// ───────── 12-01 보드 단계화(CB_STAGE_ON, 대표 "오케이") ─────────
// 단계는 이미 있는 진행 지표(C.lv: 회원 8명 · 20명(+ 연 지 6달) · 20명 넘는 달 12달. 12-05~12-15 에는 24달)로 판정한다: 0 모임 전 → 1 소모임(모임을 만듦) → 2 정기 모임(8명) → 3 유료 커뮤니티(20명) → 4 동네 브랜드(20명+ 12달)
// 한번 오른 단계는 내려가지 않는다(C.stg.sg. 회원이 빠지거나 모임을 접었다 다시 열어도). sn: 해금 장면을 본 단계 · nw: '새로' 표시가 남은 칸
// 처음 재는 판(새 판 · 예전 저장)은 지금 단계까지 본 것으로 친다. 화면만 바꾼다: 돈·확률·난수에 닿지 않는다(스위치가 꺼져 있으면 C.stg 도 만들지 않는다)
export const STG_ON = D.CB_STAGE_ON;
export const STG_N = ["모임 전", "소모임", "정기 모임", "유료 커뮤니티", "동네 브랜드"];
const STG_U = {
  2: { t: "회원이 여덟 명을 채웠다. 이제 한두 명이 빠져도 모임이 열린다.", L: [["회원 띠", "점 하나가 한 명. 8명·20명 눈금과 지난달 들고 난 사람", "band"], ["모임 장부", "회비·대관료·지난달 남은 돈", "book"]] },
  3: { t: (s) => (fullOf(s) < CL_BAL.full ? "정원이 다 찼다. 회비를 받는 만큼 모임도 내 손을 떠나 굴러가야 한다." : "단톡방이 스물을 넘었다. 회비를 받는 만큼 모임도 내 손을 떠나 굴러가야 한다."), L: [["회비 단계", "회비를 올리거나 내려요. 올리면 남는 돈이 늘고 나가는 사람도 늘어요", "fee"], ["부운영진", "모임 절반을 대신 진행해요(수고비)", "sub"]] },
  4: { t: (s) => (fullOf(s) < CL_BAL.full ? "정원이 꽉 찬 달이 한 해 이어졌다. 동네에서 이 모임 이름을 안다." : "스무 명 넘는 달이 한 해 이어졌다. 동네에서 이 모임 이름을 안다."), L: [["모임 연혁", "운영한 달 · 최고 회원 · 지금까지 남긴 돈 · 최근 12달 막대", "hist"]] },
};
const STG_CINE = { 2: "cl_first", 3: "cl_full", 4: "cl_end_wait" }; // 같은 조건의 화보(milestones). 같은 달에 뜨면 해금 장면을 화보에 합친다(core.js mergeUnlock)
const stgNow = (s) => { const C = s.club; return C.kind ? Math.min(4, (C.lv || 0) + 1) : 0; };
export function stageOf(s) {
  const C = s.club; if (!C) return 0; const g = stgNow(s); if (!D.CB_STAGE_ON) return g;
  if (!C.stg) C.stg = { sg: g, sn: g }; else if (g > C.stg.sg) C.stg.sg = g;
  return C.stg.sg;
}
export function stageTick(s, notes, scenes) { // 달이 넘어갈 때: 오른 단계마다 해금 장면을 차례로 한 번씩(1단계 소모임은 모임 만들기 결과가 대신한다)
  if (!D.CB_STAGE_ON || !s.club) return; const g = stageOf(s), T = s.club.stg;
  while ((T.sn || 0) < g) { const n = (T.sn = (T.sn || 0) + 1), U = STG_U[n]; if (!U) continue;
    T.nw = { ...(T.nw || {}), ...Object.fromEntries(U.L.map((x) => [x[2], 1])) };
    notes.push(`취미 모임 ${n}단계 「${STG_N[n]}」 해금: ${U.L.map((x) => x[0]).join(" · ")}`); log(s, `취미 모임 ${n}단계 「${STG_N[n]}」에 올랐다.`, "work");
    const title = `${n}단계 · ${STG_N[n]} 해금`, L = U.L.map((x) => [x[0], x[1]]);
    if (scenes) pushUnl(scenes, { kind: "story", tag: "해금", title, text: (typeof U.t === "function" ? U.t(s) : U.t) + "\n\n" + L.map((x) => `🔓 ${x[0]}: ${x[1]}`).join("\n"), bg: "cafe", once: "big", unl: { title, L }, mergeCine: STG_CINE[n], clUnlock: n, choices: [{ t: "확인", eff: {}, text: "" }] }); }
}
export function stageSeen(s, k) { const T = s.club?.stg; if (T?.nw?.[k]) { delete T.nw[k]; if (!Object.keys(T.nw).length) delete T.nw; } } // '새로' 표시를 누르면 지운다
export function stageNext(s) { // 다음 단계까지: 채울 것(지금/기준)과 열릴 칸 이름(내용은 숨긴다)
  const C = s.club, B = CL_BAL, g = stageOf(s), it = (nm, now, need) => ({ n: nm, now: Math.floor(now), need, ok: now >= need });
  const N = g <= 1 ? { name: STG_N[2], items: [it("회원", C.members || 0, B.thin)] } : g === 2 ? { name: STG_N[3], items: [it("회원", C.members || 0, fullOf(s)), it("모임 연 지", C.months || 0, CL_STG.stgM3)] } : g === 3 ? { name: STG_N[4], items: [it(fullOf(s) < B.full ? `정원 ${fullOf(s)}명을 채운 달(이어서)` : `${B.full}명 넘은 달(이어서)`, C.fullRun || 0, CL_STG.stgRun)] } : null;
  if (N) N.locks = STG_U[Math.max(2, g + 1)].L.map((x) => x[0]);
  const pct = N ? Math.round(N.items.reduce((a, x) => a + Math.min(1, x.now / x.need), 0) / N.items.length * 100) : 100;
  return { g, name: STG_N[g], next: N, pct, nw: { ...(C.stg?.nw || {}) } };
}
export function stageTest(s, g, unlock) { // 시험 화면용: 그 단계까지 본 것으로(unlock 이면 바로 앞 단계까지만 본 것으로 두고 해금 장면을 돌려준다). 스위치가 켜졌을 때만
  if (!D.CB_STAGE_ON || !s.club) return null; s.club.stg = { sg: unlock ? Math.max(0, g - 1) : g, sn: unlock ? Math.max(0, g - 1) : g };
  if (!unlock) return null; s.club.stg.sg = g; const sc = []; stageTick(s, [], sc); return sc[0] || null;
}
const UND_NOTE = [[300,"다음 달에 나갈 것 같은 회원 수와 까닭이 미리 보이고, 정원을 10% 더 받을 수 있어요."]];
function ev(s, r) {
  const C = s.club, P = pi(s), L = [
    { id: "villain", t: "분위기를 흐리는 회원", x: "한 회원이 모임마다 자기 얘기만 한다. 뒤풀이에서 다른 회원 둘이 조용히 말했다. \"그분 계속 나오면 저희는 좀…\"",
      c: [{ t: "회비를 돌려주고 내보낸다", eff: { cash: -Math.round(feeOf(s)), mental: -2 }, text: "어색한 통화였다. 단톡방이 한결 조용해졌다." },
        { t: "따로 불러 달랜다 (말빨 판정)", check: { stat: "talk", dc: 50 }, ok: { text: "\"제가 그랬나요?\" 다음 모임부터 무선 마이크를 돌려 가며 차례로 말하기로 했다. 그분도 말을 줄였다.", eff: { item: "cl_mic" } }, ng: { text: "\"모임장이 사람을 가려요?\" 단톡방에 긴 글이 올라왔다.", eff: { mental: -4 } } },
        { t: "그냥 둔다", eff: {}, text: "한 달 뒤 조용하던 회원 몇이 안 보인다." }] },
    { id: "couple", t: "회원끼리 사귀다 헤어졌다", x: `모임에서 만난 두 사람이 헤어졌다. 둘 다 계속 나오겠다고 한다. ${KINDS[C.kind]?.venue === false ? "모임 날 공기가 한결 무거워졌다." : "모임 날 방 온도가 2도쯤 내려갔다."}`,
      c: [{ t: "둘이 번갈아 나오게 일정을 짠다", eff: { hp: -3 }, text: "일정표를 다시 짰다. 둘은 서로 마주치지 않는다." },
        { t: "둘 다 붙잡는다 (매력 판정)", check: { stat: "charm", dc: 55 }, ok: { text: "따로 밥을 한 번씩 샀다. 둘 다 웃으며 나왔다.", eff: {} }, ng: { text: "둘 다 나갔다. 친구들도 따라 나갔다.", eff: { mental: -3 } } },
        { t: "모른 척한다", eff: {}, text: "둘 중 하나가 말없이 단톡방을 나갔다." }] },
    { id: "split", t: "부운영진이 독립하겠다고 한다", x: "일을 제일 많이 돕던 회원이 말했다. \"저도 모임 하나 만들어 보려고요. 몇 분이 같이 가신대요.\"",
      c: [{ t: "수익을 나누고 붙잡는다", eff: {}, text: "매달 회비의 일부를 떼어 주기로 했다. 그 사람이 남았다." },
        { t: "축하하며 보내 준다", eff: { mental: 2 }, text: "송별회를 열었다. 회원 셋 중 하나가 따라갔다." },
        { t: "막는다", eff: { mental: -3 }, text: "\"회원 명단은 두고 가세요.\" 그 말이 다른 모임장들 귀에 들어갔다." }] },
    { id: "freerider", t: "회비는 안 내고 뒤풀이만 온다", x: "정산을 해 보니 회비를 석 달째 안 낸 사람이 다섯이다. 뒤풀이 사진에는 다섯 다 있다.",
      c: [{ t: "선결제로 바꾼다", eff: { item: "cl_flag" }, text: "가입 문의가 조금 줄었다. 통장은 정확해졌다. 선결제 회원들과 모임 깃발을 세우고 단체 티를 맞췄다." },
        { t: "눈감는다", eff: {}, text: "사람이 많아 보이는 건 좋다. 남는 돈이 없다." }] },
  ];
  // 12-16 본 것 기록(C.evS {사건 id: 본 달}): 안 본 사건부터 뽑는다. 다 봤으면 가장 오래전에 본 것부터 다시. 난수는 예전처럼 한 번만 쓴다
  const pool = L.filter((y) => y.id !== "split" || C.members >= 15), S = (C.evS = C.evS || {});
  let fresh = pool.filter((y) => S[y.id] == null);
  if (!fresh.length) { const old = Math.min(...pool.map((y) => S[y.id])); fresh = pool.filter((y) => S[y.id] === old); }
  const e = r.pick(fresh); S[e.id] = s.t;
  s._clEv = { id: e.id };
  const best = { villain: [0], couple: [0], split: [] }[e.id]; // 12-05 '추천'은 진짜 효과(cl_ev) 기준으로: 내보낸다 · 요일을 옮긴다. 독립은 갈리는 선택이라 추천을 달지 않는다
  return { kind: "event", tag: "취미 모임", title: e.t, text: e.x, onChoose: "cl_ev", choices: e.c, ...(best ? { best } : {}) };
}
// ───────── 12-16 분기 모임(재미 검토 7-8 개선안 2, 대표 "추천대로") ─────────
// 종목 설명에만 있던 발표회 · 큰 여행 · 시음회를 석 달에 한 번 '이번 분기 모임' 장면으로. 선택지 둘(크게 연다 / 가볍게 한다), 종목마다 다른 글. 3단계 뒤 4단계 전의 빈 달을 메운다.
// 때: 회원 8명부터, 모임 연 지 from 달 뒤부터 gap 달마다. fastN 번을 봤거나 2부 목표 '연합 행사'가 시작된 뒤에는 slow 달에 한 번(같은 장면이 되풀이되지 않게, 2부 장면과 자리를 다투지 않게).
// 차례: 종목 행사(sig) → 신입 환영(new) → 바깥 모임(out) → 총회(year) → 다시 종목 행사. 한 해 한 번이 된 뒤에는 종목 행사만.
// 효과는 작게: 크게 = 돈 −(big 만 × 물가) · 스태미너 hp · 만족도 +sat[0] · 회원 +mem(정원까지) / 가볍게 = 만족도 +sat[1] · 멘탈 +1. 난수를 쓰지 않는다. 그달에 다른 사건이 있으면 다음 달로.
// 저장 C.qt = { n 본 횟수, t 마지막으로 본 달 }(없으면 '아직 안 봄'. t_oldsave STRIP club). 모임을 접으면 지운다
export const CL_QT = { from: 3, gap: 3, slow: 12, fastN: 6, big: 25, sat: [6, 3], mem: 2, hp: -4 };
if (typeof process !== "undefined" && process.env?.CLQ) Object.assign(CL_QT, JSON.parse(process.env.CLQ)); // 봇 시험용(끄기: CLQ='{"from":9999}')
// [제목, 본문, 크게 여는 선택지, 그 결과, 가볍게 하는 선택지, 그 결과]
const QT_SIG = {
  wine: ["분기 시음회", "한 지역 와인만 모아 놓고 마셔 보자는 말이 나왔다. 병을 제대로 갖추려면 회비로는 모자란다.", "여섯 병을 제대로 갖춘다", "라벨을 가리고 따랐다. 제일 싼 병이 일 등을 했다. 그날 사진을 보고 두 사람이 가입을 물었다.", "각자 한 병씩 들고 온다", "같은 병이 세 번 나왔다. 다들 웃었고, 세 병 다 비웠다."],
  book: ["작가와 만나는 밤", "이번에 읽은 책의 작가가 동네 서점 행사에 온다. 우리 모임에도 한 시간 들를 수 있다고 한다. 사례비가 든다.", "작가를 모신다", "작가가 회원들이 밑줄 친 문장을 하나씩 읽어 줬다. 서점 주인이 옆에서 모임 전단을 받아 갔다.", "우리끼리 낭독회를 한다", "한 사람이 한 쪽씩 소리 내어 읽었다. 목소리로 들으니 다른 책 같았다."],
  board: ["분기 대회", "석 달 동안 한 게임 기록을 모아 대회를 열자는 말이 나왔다. 상품이 있어야 판이 달아오른다.", "상품을 걸고 대회를 연다", "결승은 밤 열한 시에 끝났다. 우승자가 상품으로 받은 게임을 그 자리에서 뜯었다. 구경 왔던 친구 둘이 남았다.", "상품 없이 리그전만 한다", "칠판에 순위표를 적었다. 꼴찌가 제일 크게 웃었다."],
  run: ["단체 대회 출전", "다 같이 대회에 나가자는 말이 나왔다. 단체 참가비와 같은 색 티셔츠 값이 든다.", "단체로 대회에 나간다", "같은 티셔츠가 출발선에 줄지어 섰다. 결승선 사진이 모임 대표 사진이 됐다. 그 사진을 보고 두 사람이 따라 뛰겠다고 왔다.", "늘 뛰던 길을 길게 뛴다", "평소의 두 배를 뛰었다. 끝나고 편의점 앞에서 먹은 컵라면이 제일 맛있었다."],
  band: ["분기 발표회", "석 달 연습한 곡이 세 곡 모였다. 작은 공연장을 빌리면 친구와 가족을 부를 수 있다.", "공연장을 빌려 발표회를 연다", "객석 서른 석이 찼다. 둘째 곡에서 박자가 나갔는데 아무도 몰랐다. 객석에 있던 두 사람이 악기를 배우겠다고 했다.", "연습실에서 우리끼리 합주 발표를 한다", "휴대폰 한 대로 찍었다. 다시 보니 생각보다 들을 만했다."],
  photo: ["분기 사진전", "석 달 치 출사 사진이 쌓였다. 동네 카페 벽을 한 달 빌려 걸 수 있다. 인화와 액자 값이 든다.", "카페 벽에 사진전을 연다", "카페 손님이 사진 앞에 한참 서 있었다. 방명록에 '저도 찍고 싶어요'가 두 줄 적혔다.", "단톡방에서 품평회를 한다", "한 장씩 올리고 한 줄씩 말했다. 제일 말이 없는 회원 사진에 하트가 제일 많았다."],
  travel: ["분기 큰 여행", "이번 큰 여행 후보가 나왔다. 1박 2일, 버스를 대절하면 다 같이 갈 수 있다. 예약금은 모임장이 먼저 낸다.", "버스를 대절해 1박 2일로 간다", "버스 안에서 자기소개를 다시 했다. 돌아오는 길에는 다들 잤다. 사진첩을 본 두 사람이 다음 여행을 물었다.", "당일치기로 가까운 곳에 간다", "기차로 한 시간. 점심 먹고 걷고 돌아왔다. 아무도 지치지 않았다."],
  soccer: ["단체 관람의 날", "큰 경기가 다가온다. 화면이 큰 호프집을 통째로 빌리면 다 같이 볼 수 있다. 예약금이 든다.", "호프집을 통째로 빌린다", "골이 들어가자 모르는 사람끼리 껴안았다. 그날 들른 손님 둘이 단톡방에 들어왔다.", "평소 모이던 곳에서 본다", "화면은 작았고 목소리는 컸다. 졌지만 2차는 갔다."],
};
const QT_ALL = {
  new: ["신입 환영의 날", "요 몇 달 사이 들어온 회원이 꽤 된다. 아직 서로 이름을 다 모른다.", "환영 모임을 따로 연다", "이름표를 달고 둘씩 짝을 지었다. 신입 한 명이 친구를 데려와도 되느냐고 물었다.", "정기 모임 앞 10분을 자기소개로 쓴다", "한 사람에 한 문장씩. 생각보다 금방 끝났고, 생각보다 많이 웃었다."],
  out: ["바깥 모임", "늘 같은 자리에서만 모였다. 한 번쯤 밖에서 하자는 말이 나왔다.", "강이 보이는 옥상을 하루 빌린다", "평소 안 나오던 회원까지 왔다. 옆 테이블 사람이 무슨 모임이냐고 물었다.", "근처 공원에 돗자리를 편다", "돗자리 네 장. 바람이 좋아서 예정보다 한 시간 더 있었다."],
  year: ["모임 총회", "한 해에 한 번, 회비를 어디에 썼는지 밝히고 다음 계획을 정하는 날이다.", "식당을 빌려 총회 겸 잔치를 연다", "정산표를 화면에 띄우고 박수로 통과시켰다. 개근상을 받은 회원이 울컥했다. 구경 온 지인 둘이 가입을 물었다.", "단톡방 투표로 대신한다", "투표 세 건, 반대 없음. 십 분 만에 끝났다. 남는 시간에 평소 모임을 했다."],
};
const QT_ORDER = ["sig", "new", "out", "year"];
const qtSlow = (s) => (s.club?.qt?.n || 0) >= CL_QT.fastN || s.s2g?.club?.in != null;
export function qtDue(s) {
  const C = s.club, Q = CL_QT; if (!C?.kind || C.members < CL_BAL.thin || (C.months || 0) < Q.from) return false;
  return !C.qt || s.t - C.qt.t >= (qtSlow(s) ? Q.slow : Q.gap);
}
export function qtScene(s, force) { // force: 시험용(차례 이름을 바로 준다. 기록하지 않는다)
  const C = s.club, Q = CL_QT, slow = qtSlow(s), id = force || (slow ? "sig" : QT_ORDER[(C.qt?.n || 0) % QT_ORDER.length]), X = (id === "sig" ? QT_SIG[C.kind] : QT_ALL[id]) || QT_ALL.new;
  if (!force) C.qt = { n: (C.qt?.n || 0) + 1, t: s.t };
  const c = Math.max(5, Math.round(Q.big * pi(s) / 5) * 5);
  return { kind: "event", tag: "취미 모임", title: slow && !force ? `올해의 모임 · ${X[0].replace(/^분기 /, "")}` : `이번 분기 모임 · ${X[0]}`, text: X[1], bg: "cafe", onChoose: "cl_qt", clQt: id,
    choices: [{ t: `${X[2]} (−${won(c)})`, cost: c, eff: { cash: -c, cashAs: "모임 비용", hp: Q.hp }, text: X[3] }, { t: X[4], eff: { mental: 1 }, text: X[5] }] };
}

// ───────── 12-16 큰 모임 미니게임(대표 "모임날마다 미니게임하지말고 큰 모임이 발생하면", 스위치 D.CLUB_MG_ON) ─────────
// 큰 모임 = 분기 모임을 '크게 연다'로 고른 때 · 2부 목표 연합 행사 마무리 · 그다음 해 행사(판을 키운다·작년만큼) · 창립 멤버 송별회를 크게 · 모임 생일에 케이크를 사 간다. 평소 모임 진행에는 없다. 한 해 perYear 번까지.
// 화면(jobs/club_mg_ui.js)이 자리 배정 한 판(mg2/club1.js)의 점수를 s._clMg = { score 0~1, grade } 로 넣고 고르기를 부르면, 고르기 끝에서 mgEffect 가 '보통 결과'와의 차이만 더한다.
//   점수가 없으면(건너뛰기 · 그만하기 · 봇 · 스위치 끔) 아무 일도 안 한다 = 예전 값 그대로. 점수 0.5 가 보통이다.
// 손잡이: sat 만족도 ±(0점 −sat · 만점 +sat) · up 만점일 때 지난달 남은 돈의 몫 · down 0점일 때 몫 · best 이상이면 회원 +1 · 모집 효과 promo · low 아래면 회원 −1
// 저장 C.mg = { y 해, n 그해 한 판 수, tot 모두 }
export const CL_MG = { perYear: 4, sat: 3, up: 0.15, down: 0.05, best: 0.85, low: 0.2, promo: 0.5 };
export function bigMeet(s, sc, i) { // 이 선택이 큰 모임인가(미니게임 창을 띄울 자리). 아니면 null
  const C = s?.club; if (!D.CLUB_MG_ON || !C?.kind || !sc) return null;
  if (C.mg && C.mg.y === Math.floor(s.t / 12) && C.mg.n >= CL_MG.perYear) return null;
  const g = sc.s2g, hit = sc.onChoose === "cl_qt" ? i === 0 : sc.onChoose === "s2g" && g?.k === "club" ? (g.ph === "fin" ? !s.s2g?.club?.low : g.ph === "af" ? g.id === "again" && i <= 1 : g.ph === "yr" ? /^y_(move|bday)$/.test(g.id) && i === 0 : false) : false;
  return hit ? { t: String(sc.title || "").replace(/^(이번 분기 모임|올해의 모임) · /, ""), kind: C.kind, n: KINDS[C.kind].n } : null;
}
export function mgEffect(s) {
  const M = s._clMg, C = s.club, B = CL_MG, out = []; if (M === undefined) return out; delete s._clMg; if (!D.CLUB_MG_ON || !M || !C?.kind || !Number.isFinite(+M.score)) return out;
  const x = clamp(+M.score, 0, 1), k = (x - 0.5) * 2, y = Math.floor(s.t / 12); C.mg = { y, n: C.mg?.y === y ? C.mg.n + 1 : 1, tot: (C.mg?.tot || 0) + 1 };
  out.push(`${M.name || "자리 배정"} ${M.grade || "보통"}`); /* 12-19 다른 게임으로 한 판이면 그 이름(club_mg_ui.js 가 name 을 넣는다) */
  const v = Math.round(k * B.sat); if (v) { C.sat = clamp(C.sat + v, 0, 100); out.push(`만족도 ${v > 0 ? "+" : "−"}${Math.abs(v)}`); }
  if (x >= B.best) { C.promo = (C.promo || 0) + B.promo; out.push("입소문이 나서 다음 달 새 회원 +"); if (C.members < capOf(s)) { C.members++; C.peak = Math.max(C.peak || 0, C.members); out.push("회원 +1명"); } }
  else if (x < B.low && C.members > CL_BAL.thin) { C.members--; out.push("회원 −1명"); }
  const m = Math.round(Math.max(0, C.last?.profit || 0) * k * (k > 0 ? B.up : B.down));
  if (m) { s.cash += m; C.cum += m; addMoney(s, m > 0 ? "inc" : "exp", m > 0 ? "모임 회비" : "모임 비용", Math.abs(m)); out.push(m > 0 ? `그 자리에서 낸 찬조금 +${won(m)}` : `남은 음식값 −${won(-m)}`); }
  return out;
}
export const guestPick = (s, sc) => CG.botPick(s, sc); // 봇(sim/balance_bot.mjs)

export default {
  key: "club", prefix: "cl_", hubName: "취미 모임",
  init: () => ({ ...(D.CB_STAGE_ON ? { stg: { sg: 0, sn: 0 } } : {}), v: 1, kind: null, members: 0, sat: 60, run: 0, promo: 0, after: 0, fi: 1, lv: 0, sub: false, share: false, prepay: false, wait: 0, months: 0, fullRun: 0, peak: 0, cum: 0, evT: -99, hist: [], last: null }),
  money: { inc: ["모임 회비"], exp: ["모임 비용"] },
  actions: {
    cl_open: { n: "모임 만들기", ap: 1, hp: 3, desc: "다녀 본 취미 중에서 종목을 골라요. 같이 다니던 사람들이 첫 회원이 돼요" },
    cl_host: { n: "이번 주 모임 진행", ap: 1, hp: 4, mental: 1, desc: "한 달에 네 번. 빠지면 만족도가 내려가요. 말빨·매력 +", stat: { talk: 0.3, charm: 0.3 } },
    cl_promo: { n: "회원 모집", ap: 1, hp: 2, desc: "모임 소개 글과 지인 초대. 마케팅이 높을수록 많이 와요", stat: { mkt: 0.4 } },
    cl_after: { n: "뒤풀이 열기", ap: 1, hp: 5, mental: 3, desc: "만족도가 크게 올라요. 내 돈이 조금 들어요", stat: { charm: 0.4 } },
    cl_fee: { n: "회비 조정", ap: 0, hp: 0, desc: "올리면 남는 돈이 늘고 나가는 사람도 늘어요" },
    cl_sub: { n: "부운영진 세우기/해제", ap: 0, hp: 0, desc: "회원 20명부터(정원이 작은 모임은 정원이 차면). 모임 절반을 대신 진행해요(수고비)" },
    cl_partner: { n: "모임방장 만나기", ap: 1, hp: 3, desc: "다른 모임을 내 파티룸에 유치해요(매력 판정). 지점당 2개까지", stat: { charm: 0.3 } },
    cl_close: { n: "모임 접기", ap: 0, hp: 0, desc: "회원들에게 마지막 인사를 해요" },
  },
  can(s, id, arg) {
    const C = s.club, B = CL_BAL;
    if (id === "cl_open") return C.kind ? "이미 모임이 있어요" : !eligible(s) ? `모이는 취미를 ${B.need}번 넘게 다녀야 해요` : null;
    if (id === "cl_partner") { const n = (s.pr?.rooms || []).filter((x) => x.status === "open").length; return !SJ.isActive(s, "pr") || !n ? "파티룸 지점이 있어야 해요" : (s.pr.partners || 0) >= n * B.partnerMax ? "지점마다 2개까지예요" : null; }
    if (!C.kind) return "먼저 모임을 만들어요";
    if (id === "cl_host") return C.run >= B.weeks ? "이번 달 모임은 다 진행했어요" : null;
    if (id === "cl_sub") { const n = Math.min(B.subAt, fullOf(s)); return !C.sub && C.members < n ? `회원 ${n}명부터예요` : null; } // 12-05 정원이 20명보다 작은 모임은 정원이 차면
    return null;
  },
  act(s, r, id, arg, boost = 1) {
    const C = s.club, B = CL_BAL, P = pi(s);
    if (id === "cl_open") {
      const ks = myKinds(s), k = ks.includes(arg) ? arg : ks.sort((a, b) => (s.hb.cnt[b] || 0) - (s.hb.cnt[a] || 0))[0], K = KINDS[k];
      C.kind = k; C.members = clamp(Math.round((s.hb.cnt[k] || 0) * B.seed) + 2, 3, 10); C.sat = 65; C.months = 0;
      log(s, `${jo(K.n, "을", "를")} 만들었다. 첫 회원 ${C.members}명.`, "work");
      return { lines: [`${K.n} 시작 · 첫 회원 ${C.members}명`, `월 회비 ${won(feeOf(s))} · ${venueOf(s) === "mine" ? "내 파티룸에서" : K.venue ? "공간을 빌려서" : "장소 없이"}`], msg: "같이 다니던 사람들에게 먼저 말했다. \"제가 하나 만들어 보려고요.\"" };
    }
    if (id === "cl_host") { C.run++; C.sat = clamp(C.sat + 1 * boost, 0, 100); return { lines: [`이번 달 진행 ${C.run}/${B.weeks}`, "만족도 +"], msg: C.run === B.weeks ? "이번 달 모임을 한 번도 안 빠졌다." : "단톡방에 오늘 사진이 올라왔다." }; }
    if (id === "cl_promo") { C.promo += boost; return { lines: ["다음 달 새 회원 +"], msg: "모임 소개 글에 사진 세 장을 붙였다." }; }
    if (id === "cl_after") { const c = Math.round(B.afterCost * P); s.cash -= c; addMoney(s, "exp", "모임 비용", c); C.after++; C.sat = clamp(C.sat + B.after * boost, 0, 100); return { lines: [`돈 −${won(c)}`, "만족도 +"], msg: "2차까지 갔다. 다음 모임 참석 투표가 벌써 찼다." }; }
    if (id === "cl_fee") { C.fi = arg === "down" ? Math.max(0, (C.fi ?? 1) - 1) : arg === "up" ? Math.min(B.fees.length - 1, (C.fi ?? 1) + 1) : ((C.fi ?? 1) + 1) % B.fees.length; return { lines: [`월 회비 ${won(feeOf(s))}`], msg: C.fi >= 2 ? "공지를 올리고 한참 단톡방을 못 봤다." : "회비를 다시 정했다." }; }
    if (id === "cl_sub") { C.sub = !C.sub; return { lines: [C.sub ? `부운영진: 모임 절반을 대신 진행(월 ${won(Math.round(B.subPay * P))})` : "부운영진 해제"], msg: C.sub ? "제일 성실한 회원에게 열쇠를 맡겼다." : "다시 내가 다 한다." }; }
    if (id === "cl_partner") {
      const ok = r.chance(clamp(0.5 + ((s.st.charm || 0) - B.partnerDc) / 100, 0.15, 0.92) * Math.min(1.2, boost));
      if (ok) { s.pr.partners = (s.pr.partners || 0) + 1; log(s, "다른 모임을 내 파티룸에 유치했다.", "work"); return { lines: [`정기 모임 유치 ${s.pr.partners}개`, "그 지점의 평일 밤이 찼어요"], msg: "\"매주 화요일 저녁, 여기로 할게요.\" 모임방장이 일정표에 내 지점을 적었다." }; }
      return { lines: ["이번엔 못 잡았어요"], msg: "\"지금 쓰는 곳이 있어서요.\" 명함만 주고받았다." };
    }
    if (id === "cl_close") { const n = C.members; clReset(C, true); return { lines: ["모임을 접었어요"], msg: `회원 ${n}명에게 마지막 공지를 올렸다.` }; }
    return { lines: [], msg: "" };
  },
  choose: {
    cl_ev(s, r, i, ok) {
      const C = s.club, id = s._clEv?.id, out = [], lose = (f) => { const n = Math.min(C.members, Math.max(1, Math.round(C.members * f))); C.members -= n; out.push(`회원 −${n}명`); }, sat = (v) => { C.sat = clamp(C.sat + v, 0, 100); out.push(`만족도 ${v > 0 ? "+" : ""}${v}`); };
      if (id === "villain") { if (i === 0) { C.members = Math.max(0, C.members - 1); out.push("회원 −1명"); sat(6); } else if (i === 1) { if (ok) sat(5); else { sat(-8); lose(0.1); } } else { sat(-6); lose(0.12); } }
      else if (id === "couple") { if (i === 0) sat(2); else if (i === 1) { if (ok) sat(4); else lose(0.15); } else { lose(0.06); sat(-3); } }
      else if (id === "split") { if (i === 0) { C.share = true; out.push("회비의 15%를 나눠 줘요"); } else if (i === 1) { lose(0.33); sat(4); } else { sat(-10); lose(0.1); } }
      else if (id === "freerider") { if (i === 0) { C.prepay = true; out.push("선결제: 새 회원 −15%, 회비가 다 걷혀요"); } else { C.leak = 6; out.push("6달 동안 회비의 15%가 안 걷혀요"); } }
      return out;
    },
    cl_qt(s, r, i, okv, sc) { // 12-16 분기 모임: 0 크게 연다(만족도 · 새 회원) · 1 가볍게 한다(만족도 조금). 돈 · 스태미너 · 멘탈은 선택지 eff 가 처리한다
      const C = s.club, Q = CL_QT, out = []; if (!C?.kind) return out;
      const v = Q.sat[i] ?? 0; C.sat = clamp(C.sat + v, 0, 100); if (v) out.push(`만족도 +${v}`);
      if (i === 0) { const b = C.members; C.members = Math.min(Math.max(capOf(s), b), b + Q.mem); C.peak = Math.max(C.peak || 0, C.members); if (C.members > b) out.push(`회원 +${C.members - b}명`); else out.push("정원이 차 있어 새 회원은 못 받았다"); C.cum -= sc?.choices?.[0]?.cost || 0; /* 12-16 QA: 분기 모임에 쓴 돈도 '지금까지 남긴 돈'에서 뺀다 · 정원이 찼으면 그렇게 적는다 */ }
      out.push(...mgEffect(s)); return out;
    },
    cl_gst: (s, r, i, okv, sc) => CG.choose(s, r, i, okv, sc), // 12-16 손님 장면
  },
  slot: (s) => !!(s.club?.kind && SJ.isActive(s, "club") && myRoom(s)), // 내 파티룸에서 열면 투잡 칸을 안 쓴다
  idle(s, r, notes) { if (!D.SLOT15_ON && eligible(s) && !SJ.isFound(s, "club")) { SJ.found(s, "club", "취미에서"); notes.push("취미 모임을 오래 다니다 보니, 내가 하나 만들어도 되겠다는 생각이 들었다. (투잡 발견: 취미 모임)"); } }, // 12-15 새 규칙(SLOT15_ON)에선 취미에서 저절로 발견하지 않는다. 파티룸 고비에서만 얻는다(wave.js)
  month(s, r, notes, scenes) {
    const C = s.club, B = CL_BAL, P = pi(s), K = KINDS[C.kind];
    if (!K) { C.hist.push(0); if (C.hist.length > 24) C.hist.shift(); return 0; }
    const hosted = Math.min(B.weeks, C.run + (C.sub ? 2 : 0)), q = hosted / B.weeks, cap = capOf(s), fee = feeOf(s), season = K.sea && !K.sea.includes(s.cal) ? 0.4 : 1;
    // 만족도: 진행을 채우면 오르고 빠지면 내려간다. 비싼 회비는 깎는다
    C.sat = clamp(C.sat - (C.sat - 60 - mod(s, "clSat", 0)) * 0.08 + (q - 0.75) * 16 - (C.fi >= 2 ? (C.fi - 1) * 2 : 0) - (C.members > cap * 0.95 ? 2 : 0), 0, 100);
    // 새 회원: 모집 + 입소문(썰렁하면 입소문이 안 난다)
    const thin = C.members < B.thin, wom = thin ? 0 : C.members * B.wom * slw("wom") * (C.sat / 70);
    let join = ((CL_SLOW.on ? CL_SLOW.base : 0.5) + C.promo * B.promo * slw("promo") * (1 + (s.st.mkt || 0) / 200) + wom) * season * (1 + (s.st.charm || 0) / 400) * (C.prepay ? 0.85 : 1) * mod(s, "clJoin", 1) * (1 + 0.15 * r.normal());
    const leaveR = (B.leave + (thin ? B.thinLeave : 0) + Math.max(0, 55 - C.sat) / 180 + (C.fi >= 2 ? (C.fi - 1) * 0.02 : 0)) * K.keep * (season < 1 ? 1.5 : 1) * mod(s, "clLeave", 1);
    const leave = C.members * leaveR;
    const next = Math.round(C.members + Math.max(0, join) - leave);
    C.wait = next > cap ? Math.min(30, (C.wait || 0) + (next - cap)) : Math.max(0, (C.wait || 0) - 1);
    const peak0 = C.peak || 0; // 12-05 정원 알림: 정원이 처음 찬 달인지 보려고 갱신 전 최고 인원을 잡아 둔다
    C.members = clamp(next, 0, cap); C.peak = Math.max(C.peak, C.members);
    // 돈
    const paid = C.members * (C.leak > 0 ? 0.85 : 1); if (C.leak > 0) C.leak--;
    const rev = Math.round(paid * fee), v = venueOf(s);
    const rent = v === "rent" ? Math.round(B.rentPer * hosted * P) : 0;
    const cost = Math.round(rent + C.members * K.per * P + (C.sub ? B.subPay * P : 0) + (C.share ? rev * 0.15 : 0));
    s.cash += rev - cost; addMoney(s, "inc", "모임 회비", rev); addMoney(s, "exp", "모임 비용", cost);
    const profit = rev - cost; C.cum += profit; C.months++; C.fullRun = C.members >= fullOf(s) ? C.fullRun + 1 : 0;
    C.last = { members: C.members, joined: Math.round(Math.max(0, join)), left: Math.round(leave), rev, cost, profit, hosted, rent, sat: Math.round(C.sat), cap };
    C.lv = C.fullRun >= CL_STG.stgRun ? 3 : C.members >= fullOf(s) && C.months >= CL_STG.stgM3 ? 2 : C.members >= B.thin ? 1 : 0; // 12-05 C4: 3단계는 연 지 6달부터 · 4단계는 12달 이어서(12-16. 그 전 24달) // 12-05 정원이 20명보다 작은 종목은 정원이 차면 3단계(전에는 영영 못 올랐다)
    stageTick(s, notes, scenes); // 12-01 보드 단계화(스위치가 꺼져 있으면 아무 일도 안 한다)
    if (C.run < B.weeks - (C.sub ? 2 : 0)) notes.push(`취미 모임: 이번 달 모임을 ${B.weeks - hosted}번 못 열었어요. 만족도가 내려가요.`);
    if (thin && C.months >= 3) notes.push(`취미 모임: 회원이 ${B.thin}명이 안 돼 썰렁해요. 나가는 사람이 많아요.`);
    if (C.wait > 0 && C.members >= cap && (peak0 < cap || C.months % 6 === 0)) notes.push(`취미 모임: 정원이 찼어요. 대기 ${C.wait}명. ${capTop(s) ? (!D.CB_STAGE_ON || stageOf(s) >= 3 || (C.fi ?? 1) !== 1 ? "이 종목은 더 크게 모이기 어려워요. 회비를 올릴 수 있어요." : "이 종목은 더 크게 모이기 어려워요.") /* 12-16 종목 정원의 1.5배에 닿은 모임은 방을 키워도 안 늘어난다 */ : !D.CB_STAGE_ON || stageOf(s) >= 3 || (C.fi ?? 1) !== 1 ? "회비를 올리거나 더 큰 공간이 필요해요." : "더 큰 공간이 필요해요."}`); // 12-05 회비 버튼이 아직 없는 단계(1~2단계)에서는 회비 얘기를 뺀다(화면 조건과 같다)
    if (C.members === 0 && C.months >= 4) { notes.push("취미 모임: 회원이 아무도 안 남았어요. 모임이 멈췄어요."); clReset(C, false); }
    else if (qtDue(s) && !scenes.some((x) => x.kind === "event")) scenes.push(qtScene(s)); // 12-16 분기 모임(사람 사건보다 먼저. 그달엔 사람 사건을 내지 않는다)
    else if (C.members >= B.thin && s.t - C.evT >= B.evGap && r.chance(B.evP) && !scenes.some((x) => x.kind === "event")) { C.evT = s.t; scenes.push(ev(s, r)); }
    C.run = 0; C.promo = 0; C.after = 0;
    C.hist.push(profit); if (C.hist.length > 24) C.hist.shift();
    UND.fxNote(s, "club", C, notes, UND_NOTE); // 11-28 이해도 문턱을 넘은 달에 한 줄(스위치가 꺼져 있으면 아무 일도 안 한다)
    return profit;
  },
  late: (s, notes, scenes) => CG.month(s, notes, scenes), // 12-16 손님 장면: 그달 장면이 다 정해진 뒤(core.js)
  todos(s) { const C = s.club, B = CL_BAL, t = []; if (!C.kind) t.push({ lv: 1, text: "취미 모임: 종목을 골라 모임 만들기" }); else if (C.run < B.weeks - (C.sub ? 2 : 0)) t.push({ lv: C.run === 0 ? 2 : 1, text: `취미 모임: 이번 달 진행 ${C.run}/${B.weeks}` }); return t; },
  stopWhy: () => null,
  onStop(s) { const C = s.club; if (C) clReset(C, true); },
  migrate(s, T) { if (!T.v) T.v = 1; T.hist = T.hist || []; },
  milestones: [
    { key: "cl_first", title: "여덟 번째 회원", test: (s) => (s.club?.members || 0) >= 8, lines: (s) => [KINDS[s?.club?.kind]?.venue === false ? "출석을 부르다 처음으로 숫자를 다시 셌다." : "의자가 모자라 옆방에서 빌려 왔다.", "이제 한두 명이 빠져도 모임이 열린다."] },
    { key: "cl_full", title: "정기 모임", test: (s) => (s.club?.members || 0) >= fullOf(s), lines: (s) => [fullOf(s) < CL_BAL.full ? `단톡방 인원이 ${fullOf(s)}명, 정원이 찼다.` : "단톡방 인원이 스물을 넘었다.", "처음 보는 사람이 \"소개받고 왔어요\"라고 했다."] },
    { key: "cl_end_wait", end: true, kind: "good", epi: "내가 만든 모임은 지금도 매주 열린다. 대기 명단이 있다.", title: "대기 명단이 있는 모임", test: (s) => (s.club?.fullRun || 0) >= CL_STG.endRun, lines: (s) => [fullOf(s) < CL_BAL.full ? "정원이 꽉 찬 달이 열두 달 이어졌다." : "회원 스무 명 넘는 달이 열두 달 이어졌다.", "들어오려면 누가 나가길 기다려야 한다."] },
    { key: "cl_end_empty", end: true, kind: "bad", epi: "모임 단톡방에는 이제 나 혼자 남았다.", title: "빈 방의 모임장", test: (s) => (s.club?.peak || 0) >= 8 && !s.club?.kind && (s.club?.months || 0) >= 6 && (s.club?.members || 0) === 0, lines: ["한때 여덟 명이 넘던 모임이 멈췄다.", "마지막 공지에 읽음 표시가 하나도 안 붙었다."] },
  ],
  synergy: [
    { id: "cl_pr", kind: "good", n: "취미 모임 × 파티룸", need: "취미 모임 + 파티룸 지점", desc: "내 지점에서 열면 대관료 0, 투잡 칸을 안 써요", test: (s) => !!s.sj?.active?.includes("club") && !!s.sj?.active?.includes("pr") && (s.pr?.rooms || []).some((x) => x.status === "open") },
    { id: "cl_late", kind: "bad", n: "주 1회 모임 × 회사", need: "취미 모임 + 회사 다니는 중", desc: "매주 저녁을 비워야 해요: 한 달 행동력 4", test: (s) => !!s.sj?.active?.includes("club") && !(s.co.quit || s.co.fired) },
  ],
  traits: [ // 12-09 성향 카드 숨은 특성(취미 모임을 시작하면 공개). clSat 은 만족도가 돌아가는 기준(60)에 더한다
    { trait: "insider", t: "아는 사람이 아는 사람을 데려온다: 취미 모임 새 회원 +10%", m: { clJoin: 1.1 } },
    { trait: "kakaoowner", t: "단톡방 굴리는 법을 안다: 취미 모임 이탈 −15%", m: { clLeave: 0.85 } },
    { trait: "lecturer", t: "모임 진행이 매끄럽다: 취미 모임 만족도 +5", m: { clSat: 5 } },
    { trait: "copywriter", t: "모집 글 한 줄이 다르다: 취미 모임 새 회원 +8%", m: { clJoin: 1.08 } },
    { trait: "homebody", t: "모임 날 저녁이 버겁다: 취미 모임 이탈 +10%", m: { clLeave: 1.1 } },
  ],
  info: { inc: "회원 20명이면 월 60~120만", hours: "주 1회 저녁" },
};
