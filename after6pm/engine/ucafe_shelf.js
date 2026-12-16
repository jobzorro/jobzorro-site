// 12-16 무인카페 진열 구성 · 점검 갈래 · 상권 지도 기록(스위치 UC_SHELF_ON, 기본 켬. 끄기: 봇 UCSHELF=0 · 주소 -ucshelfoff). 손잡이와 품목 표는 defs.js 맨 끝 UC_SHELF.
// 무인이라 손님을 만날 수 없다. 점검하러 가서 남은 재고와 흔적으로 손님을 읽고, 몇 개 안 되는 칸을 그 동네 사람들이 좋아할 것으로 채운다.
// engine/ucafe.js 가 부른다(이 파일은 ucafe.js 를 부르지 않는다). 화면은 web/jobs/ucafe_shelf_ui.js.
// 난수: 게임 난수(r)를 한 번도 쓰지 않는다. 씨앗 · 매장 번호 · 달로 정한 값만 쓴다(스위치를 켜도 다른 사건의 난수 순서가 그대로).
// 저장(매장 st): sh {D 음료 칸, S 실온 칸, C 냉장 칸} · shR 지난달 판매 {t 달, c 월, cups, i {품목: [팔린 수, 남은 수, 빈 날]}} · shL 다음 달 채울 수 · shA 놓인 달 수 · shT 질림 · shB 품목별 한 달 최고 판매
//   rg 단골 성향 {l 좋아하는 것, d 안 찾는 것, t 정한 달} · cp 옆 가게가 따라 놓은 것 {i, t} · fo 이번 달 점검 갈래 {t, c, m, s} · foL 지난달 갈래 수 · shO 이번 달 바꿀 수 있는 칸 {t, n} · shG 대행 진열표 {t, n} · shC 흔적 [[달, 성향, 좋아함 1/안 찾음 0, 글 번호]] · shW 바꾼 기록 [[달, 뺀 것, 놓은 것]]
// 저장(s.uc): ask 대행 부탁(clean · mach · shelf) · fmap 넘긴 자리 [{ak, n, t0, t1, cum, key, rv, top}] · best {상권: {품목: 한 달 최고 판매}} · mapT 지도가 생긴 달
import * as D from "./defs.js";
import * as SYN from "./syn.js";

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const X = () => D.UC_SHELF;
export const on = () => !!D.UC_SHELF_ON;
export const item = (id) => X().items[id];
export const ARMS = ["clean", "mach", "shelf"];
export const ARM_N = { clean: "청소 점검", mach: "기계 점검", shelf: "진열 점검" };
export const KIND_N = { D: "음료", S: "간식", C: "냉장" };
const TAGS = () => Object.keys(X().tags);
export const seasonOf = (cal) => ([3, 4, 5].includes(cal) ? 0 : [6, 7, 8].includes(cal) ? 1 : [9, 10, 11].includes(cal) ? 2 : 3);
const AI = (ak) => Math.max(0, X().areas.indexOf(ak));
// 씨앗 · 매장 · 열쇠로 정한 0~1 값(게임 난수를 건드리지 않는다)
function hs(s, st, k) {
  const str = `${s.seed}|${st.id}|${st.t0 ?? ""}|${k}`; let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 2246822507); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const ro = (w) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00, b = c >= 0 && c < 11172 ? c % 28 : 0; return w + (b && b !== 8 ? "으로" : "로"); };
const KO_N =["", "하루", "이틀", "사흘", "나흘", "닷새", "엿새", "이레", "여드레", "아흐레", "열흘"];
export const daysTxt = (n) => KO_N[n] || `${n}일`;

// 매장 크기별 칸 수(아메리카노 칸은 따로 늘 있다). 디저트 냉장고를 들인 매장은 냉장 +1(최대 3)
export function slots(s, st) {
  const row = X().slots.find((x) => (st.size || 10) <= x[0]) || X().slots[X().slots.length - 1];
  const fridge = (s.sx?.ucafe?.dessert || []).includes(st.id) ? 1 : 0;
  return { D: row[1], S: row[2], C: Math.min(X().coldMax, row[3] + fridge) };
}
// 이 매장에서 놓을 수 있는 품목인가(얼음컵 · 조각 케이크는 이야기 장면에서 들여야 생긴다)
export function avail(s, st, id) {
  const it = item(id); if (!it) return false;
  if (it.lock === "ice") return !!s.sx?.ucafe?.icecup;
  if (it.lock === "cake") return (s.sx?.ucafe?.dessert || []).includes(st.id);
  return true;
}
const onShelf = (st) => (st.sh ? [...st.sh.D, ...st.sh.S, ...st.sh.C] : []);
function taste(s, st) { // 매장을 열 때 단골 성향: 좋아하는 것 둘(하나는 상권 쪽에서) · 안 찾는 것 하나
  const T = TAGS(), W = X().areaTags[st.ak] || T;
  const l = [...new Set([W[Math.floor(hs(s, st, "rg1") * W.length)], T[Math.floor(hs(s, st, "rg2") * T.length)]])];
  const rest = T.filter((x) => !l.includes(x));
  return { l, d: rest[Math.floor(hs(s, st, "rg3") * rest.length)], t: s.t };
}
// 진열이 없는 매장(새 매장 · 예전 저장 · 인수한 매장)은 본사 추천 진열로 채운다. 칸 수가 바뀌면(냉장고) 맞춘다
export function ensure(s, st) {
  if (!on() || !st) return; const N = slots(s, st), DEF = X().def;
  if (!st.sh || typeof st.sh !== "object") st.sh = { D: [], S: [], C: [] };
  for (const k of ["D", "S", "C"]) {
    let L = (Array.isArray(st.sh[k]) ? st.sh[k] : []).filter((id) => item(id)?.k === k && avail(s, st, id));
    L = [...new Set(L)].slice(0, N[k]);
    const want = k === "C" ? ["cake", ...DEF.C] : DEF[k];
    for (const id of [...want, ...Object.keys(X().items)]) { if (L.length >= N[k]) break; if (item(id).k === k && avail(s, st, id) && !L.includes(id)) L.push(id); }
    st.sh[k] = L;
  }
  if (!st.rg) st.rg = taste(s, st);
  if (!st.shL) st.shL = {};
}
// 칸 점수(화면에 안 보인다): 상권 · 계절 · 단골 성향 · 질림 · 옆 가게 따라 놓기
export function val(s, st, id, cal = s.cal) {
  const it = item(id), K = X().K; if (!it) return 0;
  let v = it.a[AI(st.ak)] * K.ak + it.se[seasonOf(cal)] * K.sk;
  const rg = st.rg; if (rg) { const w = it.tg.length === 1 ? 1 : K.two; for (const t of it.tg) { if (rg.l?.includes(t)) v += K.like * w; if (rg.d === t) v -= K.dis * w; } }
  v -= (st.shT?.[id] || 0) * (it.slow ? 0.5 : 1);
  if (st.cp && st.cp.i === id && s.t - st.cp.t < X().copy.m) v -= X().copy.v;
  return v;
}
export const pub = (st, id, cal) => { const it = item(id), K = X().K; return it ? it.a[AI(st.ak)] * K.ak + it.se[seasonOf(cal)] * K.sk : 0; }; // 상권 · 계절만(누구나 아는 몫)

// ───────── 점검 갈래 ─────────
const MSG = {
  clean: ["테이블 밑까지 닦고 쓰레기통을 비웠다. 바닥이 반짝인다.", "유리문 손자국을 지우고 컵 뚜껑을 채웠다.", "얼음통을 비우고 물때를 벗겼다. 매장 냄새부터 달라졌다."],
  mach: ["물때를 벗기니 추출 소리가 가라앉았다.", "그라인더 날을 털고 정수 필터 날짜를 확인했다.", "제빙기 배수구를 뚫고 우유 라인을 세척했다."],
  shelf: ["간식 칸 앞에 쪼그려 앉아 남은 것을 셌다.", "유통기한 지난 것을 빼고 칸을 다시 채웠다.", "쓰레기통과 냉장고 안을 보며 손님을 짐작했다."],
};
// 흔적: 거짓은 없다. 좋아하는 것(1)과 안 찾는 것(0)
export const CLUE = {
  sweet: [["쓰레기통에 시럽 봉지가 유난히 많다.", "설탕 스틱 통이 제일 먼저 비었다.", "버려진 컵 바닥마다 단 시럽이 고여 있다."], ["시럽 펌프 밑 받침이 한 달째 깨끗하다.", "단 음료 컵은 반쯤 남긴 채 버려져 있다."]],
  full: [["쓰레기통에 삼각김밥 포장지와 빵 봉지가 자주 보인다.", "아침 7시대 결제가 몰린다. 테이블에 김밥 은박지가 남아 있다.", "방명록에 '여기서 아침 때워요' 한 줄."], ["간식 칸 앞 바닥은 늘 깨끗하다. 손님들은 마시고 바로 나간다.", "테이블에 남은 것이라곤 빈 컵뿐이다."]],
  kid: [["키 작은 손자국이 냉장고 유리 아래쪽에만 찍혀 있다.", "의자 밑에서 색연필 한 자루가 나왔다.", "유모차 바퀴 자국이 입구에 겹겹이 나 있다."], ["키오스크 아래쪽 칸은 먼지가 그대로다.", "방명록 글씨가 모두 어른 글씨다."]],
  mild: [["디카페인 버튼 테두리만 닳아 있다.", "방명록에 '밤에도 마실 수 있는 거 있었으면' 한 줄.", "'샷 반만 되나요?' 쪽지가 키오스크 옆에 꽂혀 있다."], ["'더 진하게 안 되나요?' 쪽지가 꽂혀 있다.", "연한 맛 컵은 거의 그대로 남아 버려져 있다."]],
  cool: [["얼음통이 제일 먼저 바닥난다.", "빨대가 컵 뚜껑보다 두 배 빨리 떨어진다.", "창가 자리 컵마다 물기가 흥건하다. 다 얼음 음료다."], ["얼음통이 반 넘게 남은 채 녹아 있다.", "아이스 컵 줄이 거의 줄지 않았다."]],
  night: [["새벽 2시~4시 결제가 의외로 많다.", "콘센트 옆 자리에 에너지 음료 캔이 버려져 있다.", "두고 간 노트에 '시험 D-3'이 적혀 있다."], ["밤 11시가 넘으면 결제가 뚝 끊긴다.", "새벽 시간 CCTV는 내내 빈 화면이다."]],
};
export const clueText = (c) => CLUE[c?.[1]]?.[c[2] ? 0 : 1]?.[c[3]] || "";
function addClue(s, st, salt) {
  const rg = st.rg; if (!rg) return null;
  const like = hs(s, st, "ck" + salt) < 0.75 || !rg.d, tag = like ? rg.l[Math.floor(hs(s, st, "ct" + salt) * rg.l.length)] : rg.d;
  const L = CLUE[tag]?.[like ? 0 : 1]; if (!L) return null;
  const c = [s.t, tag, like ? 1 : 0, Math.floor(hs(s, st, "ci" + salt) * L.length)];
  st.shC = [c, ...(st.shC || [])].slice(0, 4); return c;
}
// 점검 뒤에 붙는 몫(ucafe.js act 가 지금 점검을 다 한 다음에 부른다). arm 이 없거나 모르는 값이면 청소(예전 부름)
export function focus(s, st, arm, U) {
  if (!on() || !st) return null; ensure(s, st);
  const a = ARMS.includes(arm) ? arm : "clean", k = a[0] === "c" ? "c" : a[0] === "m" ? "m" : "s";
  if (!st.fo || st.fo.t !== s.t) st.fo = { t: s.t, c: 0, m: 0, s: 0 };
  st.fo[k]++; const n = st.fo.c + st.fo.m + st.fo.s, lines = [];
  if (a === "clean") lines.push(st.fo.c <= 2 ? "청소 점검: 이번 달 별점이 조금 더 오른다" : "청소 점검: 이미 반짝인다");
  if (a === "mach") lines.push(st.fo.m <= 2 ? "기계 점검: 이번 달 고장 걱정이 줄었다" : "기계 점검: 이미 손봤다");
  if (a === "shelf") { st.shO = { t: s.t, n: (st.shO?.t === s.t ? st.shO.n : 0) + 2 }; lines.push(`진열 점검: 칸 ${st.shO.n}개까지 바꿀 수 있어요`); }
  const c = a === "shelf" || hs(s, st, "cp" + s.t + "#" + n) < X().focus.clueP ? addClue(s, st, s.t + "#" + n) : null;
  if (c) lines.push(`흔적: ${clueText(c)}`);
  const M = MSG[a]; return { lines, msg: M[Math.floor(hs(s, st, "msg" + s.t + "#" + n) * M.length)], clue: c };
}
export const setAsk = (s, k) => { if (!s.uc || !ARMS.includes(k)) return { ok: false }; s.uc.ask = k; return { ok: true, msg: `관리 대행 부탁: ${ARM_N[k].replace(" 점검", "")}` }; };
export const askOf = (U) => (ARMS.includes(U?.ask) ? U.ask : "clean");
const fo = (s, st) => (st.fo && st.fo.t === s.t ? st.fo : { c: 0, m: 0, s: 0 });
// 그달 별점 목표에 더하는 몫
export function starBonus(s, st, U) {
  if (!on()) return 0; const F = X().focus, f = fo(s, st);
  return (f.c >= 1 ? F.clean[0] : 0) + (f.c >= 2 ? F.clean[1] : 0) + (U.agent && askOf(U) === "clean" ? F.clean[0] * X().agent.k : 0);
}
// 그달 고장 확률 배율
export function brkMul(s, st, U) {
  if (!on()) return 1; const F = X().focus, f = fo(s, st);
  return f.m >= 1 ? F.brk : U.agent && askOf(U) === "mach" ? 1 - (1 - F.brk) * X().agent.k : 1;
}
// 잔 수 배율: 기본 0.92(간식 몫을 따로 셈) × 음료 칸 점수 × 기계 점검(낡은 기계 맛 깎임을 그달만 덜어 줌)
export function cupsMul(s, st, U, oldq = 0, quality = 1) {
  if (!on()) return 1; ensure(s, st);
  const K = X().K, F = X().focus, ag = U.agent ? X().agent.k : 1, f = fo(s, st);
  const DL = st.sh.D, A = DL.length ? DL.reduce((a, id) => a + val(s, st, id), 0) / DL.length : K.off;
  const shelfF = 1 + ag * clamp(K.kd * (A - K.off), K.lo, K.hi);
  const mk = f.m >= 1 ? 1 : U.agent && askOf(U) === "mach" ? X().agent.k : 0;
  const machF = 1 + (f.m >= 1 ? F.mach[0] : 0) + (f.m >= 2 ? F.mach[1] : 0) + (f.m < 1 && mk ? F.mach[0] * mk : 0);
  const oldF = mk && oldq > 0 && quality > 0.05 ? (quality + oldq * F.oldQ * mk) / quality : 1;
  return K.base * shelfF * machF * oldF;
}
// 그달 판매: 음료 칸이 나눠 가진 잔 수 · 간식 판매 · 자동 채움 · 버림. 돈은 만원(물가 반영). 매장 기록(shR · shL · shB)과 상권 기록(best)을 고친다
export function sales(s, st, cups, U) {
  if (!on()) return null; ensure(s, st);
  const K = X().K, pi = SYN.pi(s), ag = U.agent ? X().agent.k : 1, rec = {};
  let rev = 0, cost = 0, sn = 0, ws = 0;
  const DL = st.sh.D, w = DL.map((id) => Math.pow(K.grow, ag * val(s, st, id))), wt = w.reduce((a, b) => a + b, 0) || 1, other = cups * K.share;
  DL.forEach((id, i) => { const it = item(id), n = other * w[i] / wt; rec[id] = [Math.round(n), 0, 0]; rev += n * it.p; cost += n * (it.p - it.m); });
  for (const id of [...st.sh.S, ...st.sh.C]) {
    const it = item(id), lot = Math.max(1, st.shL[id] ?? K.lot0), cap = lot * K.cap;
    const u = cups * K.att * Math.pow(K.grow, ag * val(s, st, id)) * Math.pow(K.mRef / Math.max(100, it.m), K.mPow) * (0.9 + 0.2 * hs(s, st, "sn" + s.t + id));
    const sold = Math.round(Math.min(u, cap)), empty = u > cap ? Math.min(25, Math.round(30 * (1 - cap / u))) : 0, left = Math.max(0, Math.round(lot - sold));
    const rate = (X().K.waste.find((x) => it.life <= x[0]) || [0, 0.05])[1], wN = Math.round(left * rate);
    rec[id] = [sold, left, empty, wN];
    rev += sold * it.p; sn += sold * it.p; cost += (sold + wN) * (it.p - it.m); ws += wN * (it.p - it.m);
    st.shL[id] = Math.max(K.lotMin, Math.round(sold * K.lotUp));
  }
  const B = (st.shB = st.shB || {}), AB = ((U.best = U.best || {})[st.ak] = U.best[st.ak] || {});
  for (const [id, v] of Object.entries(rec)) { if (v[0] > (B[id] || 0)) B[id] = v[0]; if (v[0] > (AB[id] || 0)) AB[id] = v[0]; }
  st.shR = { t: s.t, c: s.cal, cups, i: rec };
  const f = (x) => x * pi / 10000;
  return { rev: Math.round(f(rev)), cost: Math.round(f(cost)), sn: Math.round(f(sn) * 10) / 10, ws: Math.round(f(ws) * 10) / 10 };
}
// 달 처음(청결을 잰 다음): 진열 채우기 · 단골 바뀜(미리 알리지 않는다) · 손이 많이 가는 품목의 청결 깎임
export function pre(s, st, U, notes) {
  if (!on()) return; ensure(s, st);
  const rg = st.rg;
  if (rg && st.months >= 3 && hs(s, st, "dr" + s.t) < 1 / X().drift) {
    const T = TAGS().filter((x) => !rg.l.includes(x) && x !== rg.d), nt = T[Math.floor(hs(s, st, "dn" + s.t) * T.length)];
    if (nt) { rg.l = [nt, ...rg.l.slice(1)]; rg.t = s.t; notes?.push(`${st.name}: 요즘 저녁 손님 얼굴이 많이 바뀌었다`); }
  }
  for (const id of st.sh.S) { const d = item(id)?.dirt || 0; if (d) st.clean = clamp((st.clean || 0) - d, 0, 100); }
}
// 달 끝: 질림 · 지난달 갈래 · 대행 부탁(진열) · 눈에 띄는 일 한 줄
export function post(s, st, U, notes) {
  if (!on()) return; const K = X().K, A = (st.shA = st.shA || {}), T = (st.shT = st.shT || {}), now = new Set(onShelf(st));
  for (const id of Object.keys(X().items)) {
    if (now.has(id)) { A[id] = (A[id] || 0) + 1; if (A[id] > K.t0) T[id] = Math.min(K.tmax, (T[id] || 0) + K.tr); }
    else { delete A[id]; if (T[id]) { T[id] = Math.max(0, T[id] - K.tr); if (!T[id]) delete T[id]; } }
  }
  const f = fo(s, st); if (f.c + f.m + f.s > 0) st.foL = { c: f.c, m: f.m, s: f.s }; else if (!U.agent) delete st.foL;
  delete st.fo; delete st.shO; delete st.shG;
  const R = st.shR?.i || {}, nm = st.name;
  if (U.agent && askOf(U) === "shelf" && s.t % X().agent.every === 0) { // 대행이 가장 많이 남은 칸 하나를 무난한 것으로
    const worst = [...st.sh.S, ...st.sh.C].map((id) => [id, R[id]?.[1] || 0]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])[0];
    if (worst) { const k = item(worst[0]).k, cand = candidates(s, st, k).sort((a, b) => pub(st, b, s.cal % 12 + 1) - pub(st, a, s.cal % 12 + 1))[0];
      if (cand) { const L = st.sh[k]; L[L.indexOf(worst[0])] = cand; st.shL[cand] = K.lot0; st.shW = [[s.t, worst[0], cand], ...(st.shW || [])].slice(0, 6); notes?.push(`${nm} [대행] "${jo(item(worst[0]).n, "이", "가")} ${worst[1]}개 남아서 ${ro(item(cand).n)} 바꿔 놨어요."`); } }
  }
  const so = Object.entries(R).filter(([, v]) => v[2] >= 3).sort((a, b) => b[1][2] - a[1][2])[0];
  const wa = Object.entries(R).filter(([, v]) => (v[3] || 0) >= 10).sort((a, b) => (b[1][3] || 0) - (a[1][3] || 0))[0];
  if (so) notes?.push(`${nm}: ${item(so[0]).n} ${so[1][0]}개, 다 팔려서 ${daysTxt(so[1][2])} 동안 빈 칸이었다`);
  else if (wa) notes?.push(`${nm}: 남은 ${item(wa[0]).n} ${wa[1][3]}개를 버렸다`);
}
// 옆에 가게가 생긴 달(ucafe.js 의 경쟁 입점): 그 가게가 내 가장 잘 팔리는 간식 하나를 같이 판다
export function copy(s, st, notes) {
  if (!on() || !st.sh) return; const R = st.shR?.i || {};
  const best = [...st.sh.S, ...st.sh.C].map((id) => [id, R[id]?.[0] || 0]).sort((a, b) => b[1] - a[1])[0];
  if (!best || !best[1]) return; st.cp = { i: best[0], t: s.t };
  notes?.push(`${st.name} 옆에 새로 연 가게도 ${jo(item(best[0]).n, "을", "를")} 놓았다. 그 칸 손님이 나뉜다`);
}
export function candidates(s, st, k) { const now = new Set(onShelf(st)); return Object.keys(X().items).filter((id) => item(id).k === k && !now.has(id) && avail(s, st, id)); }
// 이번 달 바꿀 수 있는 칸: 내가 진열 점검을 한 만큼 + 대행 중이면 철 바뀌는 달(3 · 6 · 9 · 12월) 진열표 두 칸
export function swapsLeft(s, st) {
  const U = s.uc || {}, own = st.shO?.t === s.t ? st.shO.n : 0;
  const ag = on() && U.agent && X().agent.months.includes(s.cal) ? (st.shG?.t === s.t ? st.shG.n : X().agent.swaps) : 0;
  return { own, ag, n: own + ag };
}
export function swap(s, sid, k, idx, id) {
  if (!on()) return { ok: false, msg: "" }; const st = s.uc?.stores?.find((x) => x.id === sid); if (!st) return { ok: false, msg: "매장이 없어요" }; ensure(s, st);
  const L = st.sh[k], it = item(id), left = swapsLeft(s, st);
  if (!L || idx < 0 || idx >= L.length) return { ok: false, msg: "없는 칸이에요" };
  if (!it || it.k !== k || !avail(s, st, id)) return { ok: false, msg: "그 칸에 놓을 수 없어요" };
  if (onShelf(st).includes(id)) return { ok: false, msg: "이미 놓여 있어요" };
  if (left.n <= 0) return { ok: false, msg: "이번 달은 더 못 바꿔요" };
  if (left.own > 0) st.shO = { t: s.t, n: left.own - 1 }; else st.shG = { t: s.t, n: left.ag - 1 };
  const from = L[idx]; L[idx] = id; st.shL[id] = X().K.lot0; st.shW = [[s.t, from, id], ...(st.shW || [])].slice(0, 6);
  return { ok: true, msg: `${st.name}: ${item(from).n} → ${item(id).n}` };
}
// 화면용 진열표(점수는 내보내지 않는다): 칸마다 품목 · 지난달 팔린 수 · 남은 수 · 빈 날 · 놓인 달 수
export function view(s, st) {
  if (!on() || !st) return null; ensure(s, st); const R = st.shR?.i || {}, A = st.shA || {};
  const row = (k) => st.sh[k].map((id, i) => ({ k, i, id, n: item(id).n, sold: R[id]?.[0] ?? null, left: k === "D" ? null : R[id]?.[1] ?? null, empty: R[id]?.[2] || 0, waste: R[id]?.[3] || 0, age: A[id] || 0, copied: st.cp?.i === id && s.t - st.cp.t < X().copy.m }));
  return { D: row("D"), S: row("S"), C: row("C"), am: st.shR ? Math.round((st.shR.cups || 0) * (1 - X().K.share)) : null, slots: slots(s, st), clues: (st.shC || []).map((c) => ({ t: c[0], text: clueText(c) })), left: swapsLeft(s, st), rt: st.shR?.t ?? null };
}
// '지난달처럼': 매장마다 지난달 고른 갈래를 그대로(진열 · 기계 · 청소 순)
export function lastPlan(s) { const out = []; for (const st of s.uc?.stores || []) { const L = st.foL; if (!L) continue; for (const [k, a] of [["s", "shelf"], ["m", "mach"], ["c", "clean"]]) for (let i = 0; i < (L[k] || 0); i++) out.push([st.id, a]); } return out; }

// ───────── 상권 지도 기록 ─────────
export function leave(s, st, q) { // 매장을 넘기는 순간(ucafe.js close)
  if (!on() || !st) return; const U = s.uc, B = st.shB || {};
  const top = Object.entries(B).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
  (U.fmap = U.fmap || []).push({ ak: st.ak, n: st.name, t0: st.t0 ?? s.t - (st.months || 0), t1: s.t, cum: Math.round(st.cum || 0), key: q?.key ?? 0, rv: st.rivalN ?? st.chain ?? 0, top });
  if (U.mapT == null) U.mapT = s.t;
}
export const mapOn = (s) => { const U = s.uc; return !!(on() && U && (U.mapT != null || U.stores.length >= 2 || (U.fmap || []).length || (U.moves || 0) > 0)); };
export function monthEnd(s) { const U = s.uc; if (!on() || !U) return; if (U.mapT == null && mapOn(s)) U.mapT = s.t; }

// ───────── 봇(sim/balance_bot.mjs): 흔적과 판매 기록을 보고 바꾼다 ─────────
// 볼 수 있는 것만 쓴다: 상권 · 계절 표, 흔적 글(성향), 판매 기록(팔린 수 · 남은 수 · 빈 날), 놓인 달 수, 따라 놓은 알림
const BM = new WeakMap();
const mem = (st) => { let m = BM.get(st); if (!m) BM.set(st, (m = { bel: {}, sh: -99, rt: null })); return m; };
function known(s, st) { const k = {}; for (const c of (st.shC || []).filter((c) => s.t - c[0] <= 24).slice().reverse()) k[c[1]] = c[2] ? 1 : -1; return k; }
function guess(s, st, id, cal, kn, age) {
  const it = item(id), K = X().K; let v = pub(st, id, cal); const w = it.tg.length === 1 ? 1 : K.two;
  for (const t of it.tg) { if (kn[t] === 1) v += K.like * w; if (kn[t] === -1) v -= K.dis * w; }
  v -= Math.min(K.tmax, Math.max(0, (age - K.t0) * K.tr)) * (it.slow ? 0.5 : 1);
  if (st.cp && st.cp.i === id && s.t - st.cp.t < X().copy.m) v -= X().copy.v; return v;
}
function learn(s, st) {
  const m = mem(st), R = st.shR; if (!R || m.rt === R.t) return; m.rt = R.t;
  const K = X().K, ag = s.uc.agent ? X().agent.k : 1, kn = known(s, st), lg = Math.log(K.grow), A = st.shA || {};
  const est = (id) => guess(s, st, id, R.c, kn, Math.max(0, (A[id] || 1) - 1));
  const DL = st.sh.D.filter((id) => R.i[id]?.[0] > 0);
  if (DL.length >= 2) { const Lg = DL.map((id) => Math.log(R.i[id][0]) / lg / ag), E0 = DL.map(est), mL = Lg.reduce((a, b) => a + b, 0) / DL.length, mE = E0.reduce((a, b) => a + b, 0) / DL.length;
    DL.forEach((id, i) => { m.bel[id] = (m.bel[id] || 0) * 0.3 + ((Lg[i] - mL) - (E0[i] - mE)) * 0.7; }); }
  for (const id of [...st.sh.S, ...st.sh.C]) { const v = R.i[id]; if (!v || !(R.cups > 0)) continue; const it = item(id), d = Math.max(1, v[0]) * 30 / Math.max(5, 30 - (v[2] || 0));
    const impl = Math.log(d / (R.cups * K.att * Math.pow(K.mRef / Math.max(100, it.m), K.mPow))) / lg / ag; m.bel[id] = (m.bel[id] || 0) * 0.3 + (impl - est(id)) * 0.7; }
  const now = new Set(onShelf(st)); for (const id of Object.keys(m.bel)) if (!now.has(id)) m.bel[id] *= 0.95;
}
export function botArm(s, st) {
  const m = mem(st), f = fo(s, st), season = [3, 6, 9, 12].includes(s.cal);
  if (f.s === 0 && (s.t - m.sh >= 3 || (season && s.t - m.sh >= 1))) return "shelf";
  if (f.m === 0 && ((st.mAge ?? st.months ?? 0) >= 48 || [7, 8].includes(s.cal))) return "mach";
  return "clean";
}
export function botVisit(s, st) { const m = mem(st); return !!st.broken || (s.t - m.sh >= 3 && ![3, 6, 9, 12].includes(s.cal)); } // 대행 중 '들러 보기': 고장 났거나 석 달 넘게 안 봤을 때(철 바뀌는 달은 진열표로)
export function botSwap(s, st) {
  if (!on() || !st) return 0; ensure(s, st); learn(s, st); const m = mem(st); m.sh = s.t;
  const kn = known(s, st), A = st.shA || {}, sc = (id) => guess(s, st, id, s.cal, kn, A[id] || 0) + (m.bel[id] || 0); let n = 0;
  while (swapsLeft(s, st).n > 0) {
    let best = null;
    for (const k of ["D", "S", "C"]) st.sh[k].forEach((o, i) => { for (const c of candidates(s, st, k)) { const g = sc(c) - sc(o); if (g > 0.5 && (!best || g > best[0])) best = [g, k, i, c]; } });
    if (!best || !swap(s, st.id, best[1], best[2], best[3]).ok) break; n++;
  }
  return n;
}
export function botMonth(s) { // 한 달에 한 번: 판매 기록 읽기 · 대행 부탁 · 대행 진열표
  if (!on() || !s.uc) return; const U = s.uc;
  for (const st of U.stores) { ensure(s, st); learn(s, st); }
  if (U.agent) { U.ask = U.stores.some((st) => (st.mAge ?? st.months ?? 0) >= 48) ? "mach" : "clean"; for (const st of U.stores) if (swapsLeft(s, st).ag > 0) botSwap(s, st); }
}
