// 12-20 바이브코딩 내 앱 BM 캔버스 묶음 A(스위치 D.VB_BM_ON, 끄기 VBBM=0 · 주소 -vbbmoff)
//   대표 "내 앱 만드는 재미를 좀" · "BM(비즈니스모델)구조 설계하는 것을 좀 잡아주도록해 누굴타겟으로 뭘, 어디에 올려서 어떻게" → "묶음 A부터"
//   다섯 칸: 누구에게(WHO) · 무엇을(PROBS) · 어디에 올려(CH, 새) · 어떻게 벌고(PAYS) · 어떻게 알릴까(PR, 새)
//   궁합: 누구 × 어디(FIT, 고정·상식) ±10 · 운 폭 ±20 → ±14 · 고객 인터뷰(vb_iv)로 누구 × 무엇 궁합 단서
//   대표 "앱 아이콘 같은거나 그 앱스토어에 올리는거 … 뿌듯함을 주면 좋을듯" · "앱에 만들면서 나오는 비용도 챙겨주고~ 앱스토어 등록비나 이런거"
//   → 아이콘(색·그림, 디자이너 맡기기) · 장터 화면(이름 바꾸기 · 별점 · 리뷰) · 채널 비용(장터 등록비·연회비 · 도메인 · 입점비)
//   저장: 앱 A.ch · A.pr · A.frM(무료 체험 남은 달) · A.ic = { c, g, d } · s.vibe.iv = { "누구:문제": 궁합 0~4 } · s.vibe.ivT(인터뷰한 달) · s.vibe.reg = { 채널: 등록한 달 }
//   이 파일은 vibe.js 를 가져오지 않는다(서로 가져오면 초기화 순서가 꼬인다). 이름표·궁합 함수는 부르는 쪽이 넘긴다
import * as D from "../defs.js";
import { jo, won } from "../core.js";

export const on = () => !!D.VB_BM_ON;
export const CH = {
  store: { n: "앱 장터", tip: "심사가 있다. 대박이 나면 크게 터진다" },
  web: { n: "웹사이트", tip: "심사 없이 바로 연다. 장터 몫이 없지만 찾아오는 사람이 적다(한도 ×0.85)", rev: 1.1, u0: 0.8 },
  plat: { n: "업종 플랫폼 입점", tip: "그 업종 사람이 모인 곳. 첫 사용자가 많고 덜 떠난다. 플랫폼 몫 10%", rev: 0.9, u0: 1.6, churn: -0.01 },
  direct: { n: "직접 납품·영업", tip: "한 곳씩 계약한다. 쓰는 곳은 적고 한 곳 값은 크다", cap: 0.3, arpu: 3, u0: 0.5, churn: -0.02 },
  msg: { n: "메신저 채널 봇", tip: "링크가 빨리 돈다. 만들기 한 칸 덜. 결제가 번거로워 돈은 덜 걷힌다", rev: 0.85, buzz: 15, need: -1, risk: 0.01 },
};
export const PR = {
  log: { n: "개발 일지 연재", tip: "개발 평판이 높을수록 첫 사용자가 는다. 망해도 글은 남는다" },
  meet: { n: "업계 모임 입소문", tip: "내가 고른 도메인 사람들에게 돌린다. 도메인이 맞으면 크게 는다" },
  syn: { n: "내 다른 투잡으로", tip: "인별 팔로워와 다른 투잡 손님에게 알린다" },
  ad: { n: "광고비 쓰기", tip: "낸 만큼 첫 사용자가 온다. 늘 통하지만 남는 게 적다" },
  free: { n: "무료 체험 이벤트", tip: "첫 사용자 ×1.5. 대신 첫 석 달 매출이 절반" },
};
// 채널 비용(만 원, 물가 pi 를 곱한다): 장터 개발자 등록(한 번) + 연회비 · 웹 도메인(해마다) · 업종 플랫폼 입점비(앱마다 한 번)
export const FEE = { store: { reg: 4, yr: 13, n: "앱 장터 개발자 등록비", yn: "앱 장터 연회비" }, web: { yr: 2, n: "도메인 등록비", yn: "도메인 연장비" }, plat: { app: 10, n: "업종 플랫폼 입점비" } };
export const ICON = { design: 15, colors: 8 };
export const K = { fit: 10, luck: { sd: 6, lo: -14, hi: 14 }, ad: 50, adU: [10, 25], free: 1.5, frM: 4 /* 출시 다음 달부터 석 달 */, msgCut: 0.2 };
// 누구 × 어디 궁합(고정): [잘 맞음, 안 맞음]
export const FIT = {
  academy: ["plat", "msg"], fit: ["plat", "direct"], shop: ["plat", "direct"], salon: ["plat", "web"], mfg: ["direct", "msg"], fin: ["msg", "plat"], retail: ["msg", "store"],
  edu: ["store", "direct"], med: ["direct", "msg"], realty: ["direct", "store"], content: ["store", "direct"], public: ["web", "store"], food: ["plat", "web"], logi: ["web", "msg"], biz: ["store", "plat"],
};
export const chFit = (who, ch) => (FIT[who]?.[0] === ch ? 1 : FIT[who]?.[1] === ch ? -1 : 0);
export const chOf = (A) => (CH[A?.ch] ? A.ch : A?.web ? "web" : "store");
const cK = (A, k, d) => (on() && A?.ch ? CH[A.ch]?.[k] ?? d : d);
// 엔진 쪽 손잡이(꺼져 있거나 BM 이 없는 앱이면 모두 그대로)
export const capK = (A) => cK(A, "cap", 1);
export const revK = (A, pay) => (on() && A?.ch ? (A.ch === "msg" && pay !== "sub" && pay !== "iap" ? 1 : CH[A.ch]?.rev ?? 1) * (CH[A.ch]?.arpu ?? 1) * (A.frM > 0 ? 0.5 : 1) : 1);
export const churnD = (A) => cK(A, "churn", 0);
export const needD = (pick) => (on() && CH[pick?.ch] ? CH[pick.ch].need || 0 : 0);
export const reviewed = (A) => !on() || !A?.ch || A.ch === "store";
export const cards = () => ({ ch: Object.entries(CH).map(([k, x]) => ({ k, n: x.n, tip: x.tip })), pr: Object.entries(PR).map(([k, x]) => ({ k, n: x.n, tip: x.tip })) });
export const picked = (pick) => !on() || (!!CH[pick?.ch] && !!PR[pick?.pr]);
// 기획 점수 칸: 누구 × 어디
export function score(pick, add) { if (!on() || !CH[pick?.ch] || !pick?.who) return; add("chf", "누구 × 어디 궁합", chFit(pick.who, pick.ch) * K.fit); }
// 출시 달: 알리기 · 채널이 첫 사용자 · 화제를 바꾼다. 돌려주는 글 한 줄(장면 본문에 붙인다)
export function atLaunch(s, r, A, ctx) {
  if (!on() || !A?.ch) return "";
  const V = s.vibe, c = CH[A.ch] || {}, re = !!A.bmUp, p = re ? null : A.pr, pi = ctx.pi; const fee = re ? "" : launchFee(s, A, pi, ctx.expense); A.bmUp = 1; /* QA 12-20: 방향 틀기 뒤 다시 출시 땐 비용·알리기를 다시 안 한다 */ let u = A.users * (c.u0 || 1), b = (A.buzz || 0) + (c.buzz || 0), line = "";
  if (p === "log") { u *= 1 + (V.rep || 0) / 100; b += Math.round((V.rep || 0) / 10); V.rep = Math.min(100, (V.rep || 0) + 1); line = `개발 일지에 연재한 제작기를 보고 들어온 사람들이 있다.`; }
  else if (p === "meet") { const du = ctx.domU(A.dom); if (A.dom && du > 0) { u = u * (1 + du / 100) + 5; b += 15; line = `업계 단톡방에 링크를 돌렸다. "이거 우리 업계 사람이 만든 거래요."`; } else { u *= 0.9; line = `모임에 가서 말을 꺼냈지만 다들 다른 업종이었다.`; } }
  else if (p === "syn") { const f = s.ins?.f || 0, n = ctx.otherJobs; const add = Math.min(50, Math.round(f / 50000)) + 6 * Math.min(2, n); if (add > 0) { u += add; b += 8; line = f >= 50000 ? `인별에 올린 소개 영상에서 링크를 눌러 들어온 사람이 ${add}명.` : `다른 투잡 손님들에게 먼저 써 보라고 권했다.`; } else { u *= 0.9; line = `알릴 데가 마땅치 않았다.`; } }
  else if (p === "ad") { const cost = Math.round(K.ad * pi); ctx.expense(cost); u += r.int(K.adU[0], K.adU[1]); b += 10; line = `광고비 ${jo(won(cost), "을", "를")} 썼다. 들어온 만큼은 들어왔다.`; }
  else if (p === "free") { u *= K.free; b += 10; A.frM = K.frM; line = `첫 석 달 무료. 가입은 쏟아지는데 통장은 조용하다.`; }
  if (A.ic?.d) b += 5; /* 디자이너가 만든 아이콘 */
  A.users = Math.max(1, Math.round(u)); A.buzz = Math.min(80, Math.round(b)); A.best = Math.max(A.best || 0, A.users);
  return [line, fee].filter(Boolean).join("\n");
}
// 달마다(앱마다): 무료 체험 끝 · 메신저 정책 변경
export function tick(s, r, A, notes) {
  if (!on() || !A?.ch) return;
  if (A.frM > 0 && --A.frM === 0) notes.push(`'${A.nm}' 무료 체험이 끝났다. 이제 돈이 들어온다`);
  if (A.ch === "msg" && r.chance(CH.msg.risk)) { const lost = Math.round(A.users * K.msgCut); A.users -= lost; if (lost > 0) notes.push(`메신저 정책이 바뀌어 '${A.nm}' 봇 링크가 한동안 막혔다. 사용자 ${lost}명이 떠났다`); }
}
// 쪽박 글 · 출시 알림(채널마다)
export const flopW = (A) => ({ store: "앱 장터 검색 첫 페이지에 이름이 없다.", web: "공유한 링크는 단톡방 두 곳에서 멈췄다.", plat: "업종 플랫폼 목록 맨 아래 칸에 걸려 있다.", direct: "보낸 소개서에 답장이 두 통 왔다.", msg: "봇 링크는 단톡방 두 곳에서 멈췄다." }[chOf(A)]);
export const upMsg = (A) => (on() && A?.ch ? { store: "앱 장터에 올렸다. 이제 사람들이 정한다.", web: "주소를 열었다. 이제 사람들이 정한다.", plat: "업종 플랫폼에 올렸다. 이제 사장님들이 정한다.", direct: "첫 계약서를 보냈다. 이제 써 본 사람들이 정한다.", msg: "단톡방에 봇 링크를 걸었다. 이제 사람들이 정한다." }[chOf(A)] : null);
// 출시 장면의 '어디에 떴나' 한 구절
export function where(A) {
  const ch = chOf(A);
  return { store: "앱 장터 1위에 올랐다", web: "검색 첫 줄에 떴다", plat: "업종 플랫폼 추천 칸 맨 위에 걸렸다", direct: "소개에 소개를 타고 업계에 퍼졌다", msg: "단톡방마다 공유되며 퍼졌다" }[ch];
}
// BM 한 줄: "학원 원장에게 출석부를, 업종 플랫폼에 올려, 월 구독 2만 원에, 업계 모임 입소문으로."
const PAYL = { sub: (p) => `월 구독 ${p}만 원에`, once: () => "한 번 구매로", ad: () => "무료 + 광고로", iap: () => "무료 + 기능 결제로" };
const PRL = { log: "개발 일지 연재로", meet: "업계 모임 입소문으로", syn: "내 다른 투잡으로 알려서", ad: "광고비를 써서", free: "무료 체험으로" };
export function line(A, whoN, probW) {
  if (!on() || !A?.ch || !CH[A.ch]) return "";
  return `${whoN}에게 ${jo(probW, "을", "를")}, ${CH[A.ch].n}에 올려, ${(PAYL[A.pay] || PAYL.sub)(A.price || 2)}, ${PRL[A.pr] || "입소문으로"}.`;
}
// 고객 인터뷰: who 한 명에게 아직 안 물은 문제 둘의 궁합 단서. fitOf(who, prob) → 0 찰떡 ~ 4 상극
const SAY = {
  good: ["\"{p}요? 이거 있으면 당장 쓰죠. 지금 종이에 적어요.\"", "\"{p} 때문에 매일 밤 30분씩 버려요. 돈 내고라도 쓰고 싶어요.\""],
  mid: ["\"{p}… 있으면 좋긴 한데, 지금도 그럭저럭 해요.\"", "\"{p}요? 남들이 쓰면 저도 써 볼게요.\""],
  bad: ["\"{p}는 그냥 엑셀로 해요. 그건 잘 모르겠네.\"", "\"{p}요? 그건 저희 일이랑 별로 상관없어요.\""],
};
export const ivLeft = (s, who, probs) => probs.filter((p) => s.vibe?.iv?.[`${who}:${p}`] === undefined).length; /* QA 12-20 */
export const ivMark = (ft) => (ft == null ? "" : ft <= 1 ? "good" : ft >= 3 ? "bad" : "mid");
export function interview(s, r, who, probs, fitOf, whoN, probN) {
  const V = s.vibe; V.iv = V.iv || {}; V.ivT = s.t;
  const left = probs.filter((p) => V.iv[`${who}:${p}`] === undefined), pick = r.shuffle ? r.shuffle(left.slice()).slice(0, 2) : left.slice(0, 2);
  if (!pick.length) return { lines: [`${whoN}에게는 물어볼 만큼 다 물어봤다`], msg: "이제 고르기만 하면 된다." };
  const out = pick.map((p) => { const ft = fitOf(who, p); V.iv[`${who}:${p}`] = ft; const L = SAY[ivMark(ft)]; return L[r.int(0, L.length - 1)].replace("{p}는", jo(probN(p), "은", "는")).replace("{p}", probN(p)); });
  return { lines: [`${whoN} 인터뷰`, ...out], msg: "들은 말은 기획 카드에 표시해 뒀다." };
}

export const chFee = (s, A, pi, expense) => launchFee(s, A, pi, expense); /* 12-21 묶음 B: 채널 갈아타기 비용 */
// 출시 비용: 처음 쓰는 채널이면 등록비(+연회비), 업종 플랫폼은 앱마다 입점비. 돌려주는 글 한 줄
function launchFee(s, A, pi, expense) {
  const V = s.vibe, F = FEE[A.ch]; if (!F) return ""; V.reg = V.reg || {}; const L = [];
  if (F.app) { const v = Math.round(F.app * pi); expense(v, F.n); L.push(`${F.n} ${won(v)}`); }
  else if (V.reg[A.ch] == null) { V.reg[A.ch] = s.t; let v = 0; if (F.reg) { const x = Math.round(F.reg * pi); v += x; expense(x, F.n); L.push(`${F.n} ${won(x)}`); } if (F.yr) { const x = Math.round(F.yr * pi); v += x; expense(x, F.reg ? F.yn : F.n); L.push(`${F.reg ? F.yn : F.n} ${won(x)}`); } }
  return L.length ? `출시 비용: ${L.join(" · ")}.` : "";
}
// 달마다(한 번): 연회비·도메인 연장(그 채널에 올린 앱이 있을 때만)
export function monthV(s, apps, expense, notes) {
  if (!on()) return; const V = s.vibe, pi = s.pi || 1; for (const [ch, t0] of Object.entries(V.reg || {})) { const F = FEE[ch]; if (!F?.yr || t0 == null || s.t <= t0 || (s.t - t0) % 12) continue; if (!apps.some((A) => chOf(A) === ch)) continue; const v = Math.round(F.yr * pi); expense(v, F.yn); notes.push(`바이브코딩: ${F.yn} ${won(v)}`); }
}
// 기획 창에 보일 출시 비용 어림
export function feeLine(s, ch, pr) {
  const ad = pr === "ad" ? ` · 광고비 ${won(Math.round(K.ad * (s.pi || 1)))}` : ""; return feeBase(s, ch) + ad; /* QA 12-20: 광고비도 미리 */
}
function feeBase(s, ch) {
  const F = FEE[ch], pi = s.pi || 1, done = s.vibe?.reg?.[ch] != null; if (!F) return "출시 비용 없음";
  if (F.app) return `${F.n} ${won(Math.round(F.app * pi))}`;
  if (done) return F.yr ? `이미 등록 · ${F.yn} 해마다 ${won(Math.round(F.yr * pi))}` : "이미 등록";
  return [F.reg ? `${F.n} ${won(Math.round(F.reg * pi))}` : "", F.yr ? `${F.reg ? F.yn : F.n} ${won(Math.round(F.yr * pi))}(해마다)` : ""].filter(Boolean).join(" + ");
}
// 아이콘: 색 8 · 그림(문제 그림 + 공통 다섯). 없으면 앱 id 로 정한다
export const GLY = ["main", "star", "bolt", "heart", "leaf", "smile"];
const h = (str) => { let x = 2166136261; for (const ch of String(str)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
export const iconOf = (A) => ({ c: A?.ic?.c ?? h(`${A?.id}:${A?.nm}`) % ICON.colors, g: GLY.includes(A?.ic?.g) ? A.ic.g : "main", d: !!A?.ic?.d });
export function setIcon(A, c, g) { const o = iconOf(A); A.ic = { c: Number.isInteger(c) && c >= 0 && c < ICON.colors ? c : o.c, g: GLY.includes(g) ? g : o.g, ...(o.d ? { d: 1 } : {}) }; return { ok: true, msg: "아이콘을 바꿨어요" }; }
export function designIcon(s, A, expense) { if (A.ic?.d) return { ok: false, msg: "이미 디자이너가 만든 아이콘이에요" }; const v = Math.round(ICON.design * (s.pi || 1)); if ((s.cash || 0) < v) return { ok: false, msg: "현금이 모자라요" }; expense(v); const o = iconOf(A); A.ic = { c: o.c, g: o.g, d: 1 }; A.buzz = Math.min(80, (A.buzz || 0) + 5); return { ok: true, msg: `디자이너에게 아이콘을 맡겼다(${won(v)}). 장터에서 눈에 확 띈다` }; }
export function rename(A, nm) { nm = String(nm ?? "").replace(/\s+/g, " ").trim(); if (nm.length < 2 || nm.length > 16) return { ok: false, msg: "이름은 2~16자예요" }; A.nm = nm; A.nmU = 1; return { ok: true, msg: `앱 이름을 ${jo(`'${nm}'`, "으로", "로")} 바꿨어요` }; }
// 장터 화면 숫자: 별점 · 리뷰 수
export function rating(A) { const b = { hit: 4.8, buzz: 4.5, meh: 4.0, flop: 3.1 }[A?.vd] ?? 4.0; return Math.max(2.5, Math.min(4.9, Math.round((b + Math.min(0.2, (A.upd || 0) * 0.04) + Math.min(0.15, (A.ft || []).filter((x) => !x.paid).length * 0.05) - Math.min(0.3, (A.cmp || 0) * 0.1) - Math.min(0.4, (A.clN || 0) * 0.1) - Math.max(0, (A.churn || 0.06) - 0.06) * 3) * 10) / 10)); }
export const reviewN = (A) => Math.max(1, Math.round((A?.best || A?.users || 0) * 0.08 * (1 + 0.25 * Math.min(4, A?.rvB || 0))));
