// 12-21 바이브코딩 내 앱 BM 묶음 B(스위치 VB_BM2_ON, 끄기 VBBM2=0 · 주소 -vbbm2off): 대표 "묶음B도 이어서해줘"
//   ① 사용자 목소리 카드: 운영 중인 앱마다 2~3달에 한 장(기능 요청 · 불만 · 칭찬). 만든 기능은 '기능 업데이트'로 칸을 채운다
//   ② BM 한 칸 바꾸기: 1년에 한 번, 어디에 올리나 · 어떻게 돈을 받나 중 하나(쪽박 전용 '방향 틀기'는 그대로)
//   ③ 출시 전 이름 짓기(기획 창) · ④ 이정표(첫 유료 사용자 · 사용자 100명 · 월 매출 100만). 일어난 뒤에만 기록한다
import * as D from "../defs.js";
import { jo, won } from "../core.js";
import * as BM from "./vibe_bm.js";

export const on = () => !!D.VB_BM2_ON && BM.on();
export const K = {
  gap: [3, 4], /* QA 12-21: 목소리 카드 간격(판 전체로 3~4달에 한 장) */ app0: 2, /* 출시 뒤 첫 카드까지 */ ftN: [2, 3], /* 요청 기능 만들기 칸 */ fixN: 2,
  ftChurn: 0.008, ftChurnMax: 0.024, ftCap: 0.05, ftCapMax: 0.15, /* 만든 기능 하나: 해지 −0.8%p · 한도 +5%(셋까지) */
  paidRev: 0.08, paidMax: 3, cmpChurn: 0.006, /* 유료 기능 하나: 매출 +8%(셋까지) · 불만 하나: 해지 +0.6%p */
  badLose: 0.04, goodBuzz: 8, chgGap: 12, chgLose: 0.15, payLose: 0.1, msU: 100, msM: 100,
  goodGap: 24, goodNote: 2, pinU: 0.03, /* 12-21 재미 손질: 칭찬은 두 해에 한 번만 장면(그 밖은 한 줄 알림 · 화제 +2) · 장터 화면에 리뷰를 걸면 사용자 +3% */
};
const REQ = ["엑셀로 내보내기", "알림 문자 자동 발송", "직원 여러 명이 같이 쓰기", "월말 합계 보고서", "사진 첨부", "달력 보기", "메신저로 공유하기", "지난 기록 검색",
  "어두운 화면 모드", "자동 백업", "영수증 찍어서 입력", "예약 알림", "여러 지점 묶어 보기", "고객 명단 불러오기", "말로 입력하기", "인쇄용 양식"]; /* 12-21 재미 손질: 8 → 16 */
const BAD = [["로그인이 자꾸 풀려요", "로그인 유지"], ["화면이 너무 느려요", "속도 개선"], ["글씨가 작아서 안 보여요", "큰 글씨 모드"], ["저장한 게 사라졌어요", "자동 저장"], ["버튼이 어디 있는지 모르겠어요", "첫 화면 정리"]];
const GOOD = ["덕분에 퇴근이 30분 빨라졌어요.", "옆 가게 사장님한테도 알려 줬어요.", "이거 없을 땐 어떻게 일했나 몰라요.", "종이 장부를 드디어 버렸어요.",
  "엄마도 혼자 쓰세요. 그게 제일 신기해요.", "광고가 안 떠서 좋아요. 계속 이대로만요.", "월말 정산이 하루에서 한 시간이 됐어요.", "버튼이 딱 필요한 것만 있어서 좋아요.",
  "직원들한테 설명 안 했는데 다들 알아서 써요.", "업데이트할 때마다 뭐가 바뀌었는지 알려 줘서 고마워요.", "처음엔 반신반의했는데 석 달째 매일 켜요.", "만드신 분 밥 한번 사 드리고 싶어요."]; /* 12-21 재미 손질: 4 → 12 */
const GOOD_TAIL = ["캡처해서 휴대폰 사진첩에 넣어 뒀다.", "출근길에 두 번 더 읽었다.", "답글 창을 열어 놓고 한참 무슨 말을 쓸지 골랐다.", "별 다섯 개 옆에 사진도 한 장 붙어 있다. 실제로 쓰는 화면이다."];
const SAY_REQ = ["\"{f} 기능만 있으면 매일 쓸 것 같아요.\"", "\"혹시 {f}도 돼요? 돈 더 내라면 낼게요.\"", "\"다 좋은데 {f}가 없어서 아직 엑셀을 같이 써요.\""];

export const FEAT_ALL = () => [...REQ, ...BAD.map((x) => x[1])]; /* 12-21: 시험용(요청 · 불만 기능 전부) */
const live = (A) => A && A.st === "live" && !(A.hold > 0);
const nFt = (A, paid) => (A?.ft || []).filter((x) => !!x.paid === !!paid).length;
// 만든 기능 · 불만이 앱 숫자에 주는 값(vibe.js 한도 · 해지 · 매출에 곱하거나 더한다)
export const capK = (A) => (on() ? 1 + Math.min(K.ftCapMax, K.ftCap * nFt(A, false)) : 1);
export const churnD = (A) => (on() ? -Math.min(K.ftChurnMax, K.ftChurn * nFt(A, false)) + K.cmpChurn * (A?.cmp || 0) : 0);
export const revK = (A) => (on() ? 1 + K.paidRev * Math.min(K.paidMax, nFt(A, true)) : 1);

// 달 끝: 목소리 카드 한 장(그달 다른 사건·바이브 장면이 있으면 다음 달로)
const NOTICK = typeof process !== "undefined" && process.env?.VBVOICE === "0"; /* 시험용: 목소리 카드만 끈다(RPG 점검의 정해진 해 차례를 흔들지 않게) */
export function tick(s, r, scenes, apps, notes) {
  if (!on() || !s.vibe || NOTICK) return;
  if (scenes.some((x) => x?.kind === "event" || x?.tag === "바이브코딩") || (s.sceneQ || []).some((x) => x?.kind === "event" || x?.tag === "바이브코딩") || s.pending?.kind === "event") return;
  const V = s.vibe; if (s.t - (V.vcT ?? -99) < (V.vcG || K.gap[0])) return;
  const L = apps.filter((x) => live(x) && s.t - (x.lt ?? x.t0 ?? s.t) >= K.app0).sort((a, b) => (a.vcT ?? -99) - (b.vcT ?? -99)), A = L.find((x) => !x.fq) || L[0]; if (!A) return; /* 가장 오래 못 들은 앱부터 · 12-21 재미 손질: 요청 기능을 만드는 중인 앱은 건너뛴다(다른 앱이 없을 때만 그 앱) */
  V.vcT = A.vcT = s.t; V.vcG = r.int(K.gap[0], K.gap[1]);
  const reqOk = !A.fq && REQ.some((x) => !has(A, x)), badOk = !A.fq && BAD.some(([, f]) => !has(A, f));
  const w = r.range(0, 1), bad = 0.25 + 0.1 * Math.min(3, A.cmp || 0);
  if (reqOk && w < 0.45) scenes.push(reqScene(s, r, A));
  else if (badOk && w >= 0.45 && w < 0.45 + bad) scenes.push(badScene(s, r, A));
  else if (s.t - (V.gdT ?? -99) >= K.goodGap || !notes) { V.gdT = s.t; scenes.push(goodScene(s, r, A)); } /* 12-21 재미 손질(판당 40번 → 10번 안팎): 칭찬 장면은 두 해에 한 번 */
  else { A.buzz = Math.min(80, (A.buzz || 0) + K.goodNote); notes.push(`바이브코딩: ${jo(`'${A.nm}'`, "에", "에")} 별 다섯 개 리뷰. "${r.pick(GOOD)}" 화제 +${K.goodNote}`); } /* 나머지 칭찬은 한 줄 알림 */
}
const has = (A, f) => (A.ft || []).some((y) => y.f === f) || A.fq?.f === f; /* QA 12-21: 이미 만든 · 만드는 기능은 다시 안 나온다 */
/* QA 12-21: 사건(event)이 아닌 이야기(story)로 둬, 그달 라이벌 · 스승 · 손님 · 만남 · 히든 길 장면을 밀어내지 않는다 */
const sc0 = (s, A, x) => { s._vbX = { id: A.id }; return { kind: "story", tag: "바이브코딩", vbId: A.id, onChoose: "vb_voice", ...x }; };
function reqScene(s, r, A) {
  const f = r.pick(REQ.filter((x) => !has(A, x))), n = r.int(K.ftN[0], K.ftN[1]);
  return sc0(s, A, { title: "사용자 목소리: 기능 요청", vk: { k: "req", f, n },
    text: `${jo(`'${A.nm}'`, "의", "의")} 문의함에 글이 하나 올라왔다. ${r.pick(SAY_REQ).replace("{f}", f)} 비슷한 글에 공감이 몇 개 붙어 있다.`,
    choices: [
      { t: `만든다 (기능 업데이트 ${n}번 · 해지 ↓ · 한도 ↑)`, eff: {}, text: "요청 게시판에 '만드는 중' 딱지를 붙였다.", key: "build" },
      { t: `유료 기능으로 판다 (기능 업데이트 ${n}번 · 매출 ↑ · 불만이 쌓인다)`, eff: {}, text: "\"프리미엄 기능으로 준비 중입니다.\" 공감 수가 조금 줄었다.", key: "paid" },
      { t: "넘긴다", eff: {}, text: "좋은 생각이지만 지금은 손이 모자라다.", key: "pass" },
    ] });
}
function badScene(s, r, A) {
  const [say, f] = r.pick(BAD.filter(([, x]) => !has(A, x)));
  return sc0(s, A, { title: "사용자 목소리: 불만", vk: { k: "bad", f, n: K.fixN },
    text: `${jo(`'${A.nm}'`, "에", "에")} 별점 하나짜리 리뷰가 달렸다. "${say}" ${A.cmp ? "유료 기능 이야기도 섞여 있다. \"돈 받는 기능만 늘어요.\"" : "아래에 '저도요'가 두 개 붙었다."}`,
    choices: [
      { t: `고친다 (기능 업데이트 ${K.fixN}번 · 해지 ↓${A.cmp ? " · 불만 하나 풀림" : ""})`, eff: {}, text: "\"말씀하신 부분 고치고 있어요.\" 답글을 달았다.", key: "fix" },
      { t: "넘긴다 (사용자 조금 이탈)", eff: {}, text: "다른 사람은 잘만 쓰던데. 리뷰는 그대로 남았다.", key: "pass" },
    ] });
}
function goodScene(s, r, A) {
  const g = r.pick(GOOD), u = Math.max(2, Math.round((A.users || 0) * K.pinU));
  return sc0(s, A, { title: "사용자 목소리: 칭찬", vk: { k: "good", u },
    text: `${jo(`'${A.nm}'`, "에", "에")} 별 다섯 개짜리 리뷰가 달렸다. "${g}" ${A.fq ? `아래에 '${A.fq.f}' 소식도 기다린다는 말이 붙어 있다.` : GOOD_TAIL[(A.rvN = (A.rvN || 0) + 1) % GOOD_TAIL.length]}`,
    choices: [
      { t: `후기를 더 부탁한다 (화제 +${K.goodBuzz})`, eff: {}, text: "\"리뷰 하나만 남겨 주시면 큰 힘이 돼요.\" 몇 사람이 진짜로 남겨 줬다.", key: "rv" },
      { t: "고맙다고 답한다 (멘탈 +3)", eff: { mental: 3 }, text: "답글을 쓰다 혼자 웃었다.", key: "thx" },
      { t: `장터 화면 맨 위에 이 리뷰를 걸어 둔다 (사용자 +${u})`, eff: {}, text: "앱 소개 첫 장에 리뷰를 캡처해 넣었다. 처음 보는 사람이 '받기'를 누르는 일이 조금 늘었다.", key: "pin" },
    ] });
}
// 고르기(vibe.js choose.vb_voice 에서 부른다). 돌려주는 줄
export function pick(s, A, i, sc) {
  const v = sc?.vk || {}, k = sc?.choices?.[i]?.key; if (!A || !k) return [];
  if (k === "build" || k === "paid" || k === "fix") { A.fq = { f: v.f, n: v.n || K.fixN, d: 0, ...(k === "paid" ? { paid: 1 } : {}), ...(k === "fix" ? { fix: 1 } : {}) }; return [`'${v.f}' 만들기 0/${A.fq.n} · 앱 카드의 '기능 업데이트'로 채워요`]; }
  if (k === "pass" && v.k === "bad") { const lost = Math.round((A.users || 0) * K.badLose); A.users = Math.max(0, (A.users || 0) - lost); return lost ? [`사용자 ${lost}명이 떠났다`] : ["떠난 사람은 없었다"]; }
  if (k === "rv") { A.buzz = Math.min(80, (A.buzz || 0) + K.goodBuzz); A.rvB = (A.rvB || 0) + 1; return [`화제 +${K.goodBuzz}`]; }
  if (k === "pin") { const u = Math.max(0, Math.round(v.u || 0)); A.users = (A.users || 0) + u; A.best = Math.max(A.best || 0, A.users); return u ? [`사용자 +${u}명`] : []; } /* 12-21 재미 손질: 칭찬 셋째 결 */
  return [];
}
// '기능 업데이트' 한 번(vibe.js vb_build upd 에서 부른다): 요청 기능 칸을 채운다
export function featStep(s, A, u) {
  if (!on() || !A?.fq) return [];
  const q = A.fq; q.d = Math.round((q.d + Math.max(0.5, u)) * 10) / 10; if (q.d < q.n) return [`'${q.f}' ${Math.min(q.d, q.n)}/${q.n}`];
  A.ft = A.ft || []; A.ft.push({ f: q.f, t: s.t, ...(q.paid ? { paid: 1 } : {}) }); if (A.ft.length > 12) A.ft.shift(); delete A.fq;
  if (q.paid) A.cmp = (A.cmp || 0) + 1; else if (q.fix && A.cmp > 0) A.cmp--;
  return [q.paid ? `유료 기능 '${q.f}' 출시 · 매출 +${Math.round(K.paidRev * 100)}%` : `${jo(`'${q.f}'`, "을", "를")} 넣었다 · 해지 ↓ · 한도 ↑`];
}

// BM 한 칸 바꾸기: 1년에 한 번(이 앱 출시·지난 변경에서 12달). 버튼은 바꿀 수 있을 때만 보인다
export const chgOk = (s, A) => on() && live(A) && s.t - (A.bmT ?? A.lt ?? A.t0 ?? s.t) >= K.chgGap;
export function change(s, A, kind, v, ctx) {
  if (!chgOk(s, A)) return { ok: false, msg: "지금은 바꿀 수 없어요" };
  const out = []; if (!A.ch) { A.ch = BM.chOf(A); A.pr = A.pr || "log"; } /* 예전 앱(채널 없음)은 지금 채널로 보고 바꾼다 */
  if (kind === "ch") {
    if (!BM.CH[v] || v === A.ch) return { ok: false, msg: "다른 곳을 골라요" };
    if (v === "store" && ctx.webOnly) return { ok: false, msg: "웹·노코드로 만든 앱은 앱 장터에 못 올려요" };
    const from = BM.CH[A.ch].n; A.ch = v; A.web = v === "web"; const fee = BM.chFee(s, A, ctx.pi, ctx.expense);
    const lost = Math.round((A.users || 0) * K.chgLose); A.users = Math.max(0, (A.users || 0) - lost);
    const good = BM.FIT[A.who]?.[0] === v; A.buzz = Math.min(80, (A.buzz || 0) + (good ? 15 : 5));
    out.push(`${from} → ${BM.CH[v].n}`, ...(lost ? [`옮기다 사용자 ${lost}명 이탈`] : []), ...(fee ? [fee.replace("출시 비용", "옮기는 비용")] : []), ...(good ? ["딱 맞는 곳이다. 화제 +15"] : []));
  } else if (kind === "pay") {
    if (!ctx.PAYS[v] || v === A.pay) return { ok: false, msg: "다른 방식을 골라요" };
    const from = ctx.PAYS[A.pay]?.n || "전 방식"; A.pay = v; if (A.price == null) A.price = 2;
    const lost = Math.round((A.users || 0) * K.payLose); A.users = Math.max(0, (A.users || 0) - lost);
    out.push(`${from} → ${ctx.PAYS[v].n}`, ...(lost ? [`바뀐 가격표에 사용자 ${lost}명 이탈`] : []));
  } else return { ok: false, msg: "바꿀 칸을 골라요" };
  A.bmT = s.t; A.chg = (A.chg || 0) + 1;
  return { ok: true, lines: out, msg: `${jo(`'${A.nm}'`, "의", "의")} BM을 바꿨다. ${out[0]}` };
}

// 출시 전 이름: 2~16자(장터 화면 이름 바꾸기와 같은 규칙). 비우면 자동 이름
export const cleanName = (nm) => { const x = String(nm ?? "").replace(/\s+/g, " ").trim(); return x.length >= 2 && x.length <= 16 ? x : null; };

// 이정표: 달 끝 앱마다. 처음 넘은 달만 기록하고 알림 한 줄
const MSN = { pay1: (A) => (A.pay === "ad" ? "첫 광고 수익" : "첫 유료 사용자"), u100: () => "사용자 100명", m100: () => "월 매출 100만" };
const MSL = { pay1: (A) => (A.pay === "ad" ? "첫 광고 수익이 들어왔다" : "첫 유료 사용자가 생겼다"), u100: () => "사용자가 100명을 넘었다", m100: () => "월 매출이 100만을 넘었다" };
export function msTick(s, A, rev, notes) {
  if (!on() || !A || A.st !== "live") return;
  const old = !A.ms && s.t - (A.lt ?? A.t0 ?? s.t) >= 2; const M = (A.ms = A.ms || {}); /* QA 12-21: 예전 저장의 앱은 이미 넘은 것을 조용히 −1로(기록·알림 없음) */
  if (old) { if (rev > 0) M.pay1 = -1; if ((A.users || 0) >= K.msU || (A.best || 0) >= K.msU) M.u100 = -1; if (rev >= K.msM) M.m100 = -1; return; }
  const hit = (k, c) => { if (c && M[k] == null) { M[k] = s.t; notes.push(`이정표: '${A.nm}' ${MSL[k](A)}`); } };
  hit("pay1", rev > 0); hit("u100", (A.users || 0) >= K.msU); hit("m100", rev >= K.msM);
}
// 화면용: 이정표 줄(일어난 것만) · 만든 기능 줄
export function msList(A) {
  const M = A?.ms || {}, t0 = A?.t0 ?? 0;
  return Object.keys(MSN).filter((k) => M[k] != null && M[k] >= 0).sort((a, b) => M[a] - M[b]).map((k) => ({ k, n: MSN[k](A), mo: Math.max(0, M[k] - t0) }));
}
export const ftList = (A) => (A?.ft || []).map((x) => ({ f: x.f, paid: !!x.paid }));
