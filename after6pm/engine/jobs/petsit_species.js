// 펫시팅 종 장치(12-19 대표 "다 추천대로": 펫시팅 개선안 v1 안 B). 스위치 D.PS_SPECIES_ON(끄면 이 파일의 함수는 불리지 않는다).
// 종 일곱 갈래 · 종별 돌봄 노트 4단계 · 문의 카드 · 사전 만남 '물어볼 것 셋 중 둘' · 종 사건 · 준비물 · 직원에게 맡김 · 가르친 종 · 따라온 손님 · 다음 회차로 절반.
// 글과 숫자는 petsit_data.js. 이 파일은 petsit.js 를 가져오지 않는다(필요한 값은 인자로 받는다). core.js 함수는 함수 안에서만 쓴다.
// 저장 칸: petsit.sp{종: {x 점수, kit, tch 가르침, lr[] 배운 것(사건 id), cr 첫 고비(집 id · 0 = 끝), crT 첫 고비 기한, ng 지난 인생에서 가져온 점수, up 마지막으로 알린 단계, tp[] 돌봄 노트에 적힌 팁 번호(SP_TIP 순서)}} · petsit.iq[] 문의 카드 · petsit.iqSeq
//   petsit.spWin 첫 고비를 넘긴 달 · petsit.spFol 따라온 손님 덤 · petsit.dgX 믿고 맡기는 직원(맡길 집 +) · 집마다 sp 종 · an 동물 · pet 이름 · ck[] 확인한 것 · dg 직원에게 맡김 · ref 소개로 온 집
import * as D from "../defs.js";
import { jo, log } from "../core.js";
import { PS_SP, SPECIES, SP_STG, SP_ORDER, PET_N, SP_TXT, SP_TIP } from "./petsit_data.js";
export { PS_SP, SPECIES, SP_STG, SP_ORDER, SP_TXT, SP_TIP };

export const ON = D.PS_SPECIES_ON;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const DOG_RE = /견|강아지|말티즈|푸들|시바|닥스훈트/;
export const spOfName = (n) => (DOG_RE.test(String(n || "").replace("토끼와 고양이", "")) ? "dog" : "cat"); // 예전 집 이름에서 종을 읽는다(강아지 · 고양이뿐)
export const spOf = (h) => (h && SPECIES[h.sp] ? h.sp : spOfName(h?.n));
export const isBase = (h) => !!SPECIES[spOf(h)].base;
export const stgOf = (x) => { let g = 0; for (let i = 1; i < PS_SP.th.length; i++) if ((x || 0) >= PS_SP.th[i]) g = i; return g; };
const startPt = (s, k) => Math.max(SPECIES[k].base ? PS_SP.base : 0, Math.floor((s.ng?.psSp?.[k] || 0) * PS_SP.carry));
// 종 노트 한 칸. make 가 참이면 없을 때 만든다(만난 종만 칸이 생긴다 → 보드에는 만난 종만 나온다)
export function noteOf(s, k, make) {
  const C = s.petsit; if (!C || !SPECIES[k]) return null;
  if (!C.sp) { if (!make) return null; C.sp = {}; }
  if (!C.sp[k] && make) { const x = startPt(s, k), ng = Math.floor((s.ng?.psSp?.[k] || 0) * PS_SP.carry); C.sp[k] = { x, up: stgOf(x), ...(ng > 0 ? { ng } : {}) }; }
  const N = C.sp[k] || null; if (N && !Array.isArray(N.tp)) N.tp = tipSeed(N, k); /* 12-19 돌봄 노트 팁: 처음 만나면 기본 팁 · 예전 저장은 지금 점수·배운 것만큼 */
  return N;
}
// ── 돌봄 노트 팁(SP_TIP): 점수(a)가 되면 · 그 종 사건을 겪으면(ev) · 공부하면(앞당겨) 한 줄씩 적힌다. 적힌 줄만 보인다 ──
const TIPS = (k) => SP_TIP[k] || [];
function tipSeed(N, k) { const lr = N.lr || []; return TIPS(k).map((t, i) => ((t.a != null && t.a <= (N.x || 0)) || (t.ev && lr.includes(t.ev)) ? i : -1)).filter((i) => i >= 0); }
export const tipsOf = (s, k) => { const N = noteOf(s, k); return N ? N.tp.map((i) => TIPS(k)[i]).filter(Boolean) : []; };
export const tipTotal = (k) => TIPS(k).length;
function tipPut(s, k, i, lines) { const N = noteOf(s, k, true), T = TIPS(k)[i]; if (!N || !T || N.tp.includes(i)) return false; N.tp.push(i); const t = SP_TXT.tip(SPECIES[k].n, T.t); if (lines) lines.push(t); log(s, t, "work"); return true; }
function tipByPt(s, k, lines) { const N = noteOf(s, k, true); TIPS(k).forEach((t, i) => { if (t.a != null && t.a <= N.x) tipPut(s, k, i, lines); }); }
// 공부: 아직 안 적힌 점수 줄 가운데 가장 앞 줄 하나(사건 줄은 겪어야 적힌다)
export function tipStudy(s, k, lines) { if (!k || !SPECIES[k]) return false; const N = noteOf(s, k, true); let b = -1; TIPS(k).forEach((t, i) => { if (t.a != null && !N.tp.includes(i) && (b < 0 || t.a < TIPS(k)[b].a)) b = i; }); return b >= 0 ? tipPut(s, k, b, lines) : false; }
// 이름 없는 돌봄 교육: 만난 강아지·고양이 가운데 적힌 줄이 적은 쪽(같으면 고양이)
export const tipBase = (s) => ["cat", "dog"].filter((k) => s.petsit?.sp?.[k]).sort((a, b) => noteOf(s, a).tp.length - noteOf(s, b).tp.length)[0] || null;
export const ptOf = (s, k) => noteOf(s, k)?.x ?? startPt(s, k);
export const stage = (s, k) => stgOf(ptOf(s, k));
export const stgName = (k, g) => (g >= 3 ? `${SPECIES[k].n} 전문` : SP_STG[g]);
export const met = (s) => SP_ORDER.filter((k) => s.petsit?.sp?.[k]);
export const premOf = (s, k) => { const p = PS_SP.prem[k] || 0, g = stage(s, k); return p * PS_SP.premK * (g >= 3 ? 1 : g >= 2 ? 0.5 : 0); };
// 노트 점수를 더한다. 단계가 오르면 lines 에 한 줄(일어난 뒤 알림)
export function addPt(s, k, v, lines) {
  const N = noteOf(s, k, true); if (!N || !v) return 0; N.x = Math.round((N.x + v) * 10) / 10;
  const g = stgOf(N.x);
  if (g > (N.up ?? 0)) { N.up = g; const t = SPECIES[k].up?.[g - 1]; if (t) { if (lines) lines.push(t); log(s, t, "work"); } if (g >= 3 && !SPECIES[k].base && !s.petsit.spMs) s.petsit.spMs = s.t; /* 새로 배운 종이 처음 전문이 된 달(화보) */ }
  tipByPt(s, k, lines);
  return v;
}
export const fill = (t, h) => { const nm = h?.pet || "아이"; return String(t || "").replaceAll("{집}", h?.n || "단골 집").replaceAll("{이름은}", jo(nm, "은", "는")).replaceAll("{이름이}", jo(nm, "이", "가")).replaceAll("{이름을}", jo(nm, "을", "를")).replaceAll("{이름의}", nm + "의").replaceAll("{이름}", nm); };

// ── 문의 카드 ──
export function openSp(s, g, gate) { return SP_ORDER.filter((k) => { const o = SPECIES[k].open; return o != null && (o === "gate" ? gate : g >= o); }); }
function mkCard(s, r, k, areas, names, ref) {
  const C = s.petsit, S = SPECIES[k], c = { id: "K" + (C.iqSeq = (C.iqSeq || 0) + 1), sp: k, area: r.pick(areas) };
  if (S.base) { const L = names.filter((n) => spOfName(n) === k); c.hn = r.pick(L.length ? L : names); }
  else { c.an = r.pick(S.an); c.pet = r.pick(S.pets || PET_N); }
  if (ref) c.ref = 1;
  return c;
}
// 달이 넘어갈 때: 문의 수(inq)만큼 받을 수 있고, 카드는 그보다 한 장 더 보여 고르게 한다(많아야 cards 장). 첫 장은 늘 익숙한 종
export function mkCards(s, r, g, gate, areas, names) {
  const C = s.petsit, n = g >= 1 && C.inq >= 1 ? Math.min(PS_SP.cards, Math.floor(C.inq) + 1) : 0, /* 첫 방문 단계(0)에는 카드 없이 예전처럼 온 문의를 받는다 */ open = openSp(s, g, gate), out = [];
  for (let i = 0; i < n; i++) { const nw = i > 0 && open.length && r.chance(PS_SP.newP); out.push(mkCard(s, r, nw ? r.pick(open) : r.pick(["cat", "dog"]), areas, names)); }
  for (const k of open) if (stage(s, k) >= 3 && r.chance(PS_SP.refP)) out.push(mkCard(s, r, k, areas, names, true)); // 전문인 종은 소개 문의가 따로 온다(문의 수를 쓰지 않는다)
  C.iq = out;
}
export const cards = (s) => (s.petsit?.iq || []);
// 행동 인자: "hard" · "k=<카드 id>" · "q=<물어볼 것 번호들>" 을 | 로 잇는다. 카드가 없으면(0단계 · 봇) 예전처럼 문의 하나를 받는다
export function parseArg(s, arg) {
  const P = String(arg || "").split("|"), get = (p) => (P.find((x) => x.startsWith(p)) || "").slice(p.length), L = cards(s);
  let card = L.find((c) => c.id === get("k=")) || null;
  if (!card) card = (s.petsit.inq >= 1 ? L.find((c) => !c.ref) : null) || L.find((c) => c.ref) || null; /* 고르지 않고 누르면(홈 바로 하기 · 봇) 맨 앞 문의. 문의 수가 없으면 소개 문의만 */
  const qs = get("q=").split("").map(Number).filter((x) => x >= 0 && x <= 2);
  return { hard: P.includes("hard"), card, qs: qs.length ? [...new Set(qs)] : null };
}
export const askN = (s, k) => (SPECIES[k].base || stage(s, k) >= 2 ? 3 : 2); // 사전 만남에서 물어볼 수 있는 수
// 새 집에 종 정보를 붙인다(h 는 petsit.js newHome 이 만든 집). card 가 없으면 이름에서 읽는다
export function dress(s, r, h, card, pre, qs, hard, areas, hardNames) {
  const C = s.petsit; let k = card?.sp;
  if (card) {
    if (SPECIES[k].base) { const L = hard ? hardNames.filter((n) => spOfName(n) === k) : []; h.n = `${card.area} · ${L.length ? r.pick(L) : card.hn}`; }
    else { h.an = card.an; h.pet = card.pet; h.n = `${card.area} · ${hard ? "나이 든 " : ""}${card.an} '${card.pet}'`; }
    if (card.ref) { h.ref = 1; h.trust = clamp(h.trust + PS_SP.refTrust, 0, 100); }
    C.iq = (C.iq || []).filter((c) => c !== card);
  } else k = spOfName(h.n);
  h.sp = k; const n = askN(s, k);
  h.ck = !pre ? [] : n >= 3 ? [0, 1, 2] : (qs && qs.length ? qs : [0, 1]).slice(0, n);
  const N = noteOf(s, k, true);
  if (!SPECIES[k].base && N.cr === undefined) { N.cr = h.id; N.crT = s.t + PS_SP.crisis.mo; } // 그 종의 첫 집: 첫 고비가 석 달 안에 한 번 온다
  return h;
}

// ── 종 사건 ──
export const hasEv = (h) => !!SPECIES[spOf(h)].ev;
const kitCovers = (N, S, q) => !!N?.kit && (S.kit?.kq || []).includes(q);
// q 를 주면 그 '물어볼 것'과 짝인 사건(첫 고비: 안 물어본 것). 없으면 아무거나
export function spEvent(s, r, h, o = {}) {
  const k = spOf(h), S = SPECIES[k], N = noteOf(s, k, true), L = S.ev;
  const e = (o.q != null && L.find((x) => x.q === o.q)) || r.pick(L);
  const asked = (h.ck || []).includes(e.q), kit = kitCovers(N, S, e.q), knew = (N.lr || []).includes(e.id), dc = (stgOf(N.x) >= 1 ? PS_SP.evDc : 0) + (o.ud || 0);
  const map = [], ch = [];
  e.c.forEach((c, i) => {
    if (c.sure && !(asked || kit || knew)) return;
    map.push(i);
    if (c.check) ch.push({ t: c.t, check: { stat: c.check.stat, dc: c.check.dc - dc }, ok: { text: fill(c.ok.x, h), eff: {} }, ng: { text: fill(c.ng.x, h), eff: {} } });
    else { const byKit = !!c.sure && !asked && !knew && kit, why = !c.sure ? "" : asked ? " (사전 만남에서 물어 둠)" : knew ? " (지난번에 배움)" : " (준비물 덕분)"; ch.push({ t: (byKit && c.kt ? c.kt : c.t) + why, eff: {}, text: fill(byKit && c.kx ? c.kx : c.x, h) }); }
  });
  for (const i of N.tp || []) { const H = TIPS(k)[i]?.h; if (H && H[0] === e.id) { const j = map.indexOf(H[1]); if (j >= 0 && !/📒/.test(ch[j].t)) ch[j].t += " 📒노트"; } } /* 12-19 돌봄 노트에 적힌 대로(표시만, 숫자는 같다) */
  s._psEv = { id: "sp", h: h.id, sp: k, ev: e.id, map, first: o.first ? 1 : 0 };
  return { kind: "event", tag: "펫시팅", title: e.t, text: fill(e.x, h), onChoose: "ps_ev", best: [], choices: ch };
}
// 선택 결과: 그 집 신뢰 · 종 노트 · 배운 것. home 은 petsit.js 가 찾아 준다
export function spChoose(s, i, ok, h) {
  const E = s._psEv || {}, k = E.sp, S = SPECIES[k], e = S?.ev.find((x) => x.id === E.ev), out = []; if (!e) return out;
  const c = e.c[E.map?.[i] ?? i]; if (!c) return out;
  const R = c.check ? (ok ? c.ok : c.ng) : c, good = c.check ? !!ok : !c.bad, N = noteOf(s, k, true);
  if (h && R.tr) { h.trust = clamp(h.trust + R.tr, 0, 100); out.push(`그 집 신뢰 ${R.tr > 0 ? "+" : ""}${R.tr}`); }
  const pt = good ? PS_SP.pts.good : PS_SP.pts.bad; out.push(`${S.n} 노트 +${pt}`); addPt(s, k, pt, out);
  if (!(N.lr || []).includes(e.id)) { N.lr = [...(N.lr || []), e.id]; out.push(`배운 것: "${e.learn}"`); }
  TIPS(k).forEach((t, j) => { if (t.ev === e.id) tipPut(s, k, j, out); }); /* 12-19 그 사건을 겪고 노트에 한 줄 */
  if (N.cr && N.cr === E.h) N.cr = 0;
  if (good && !s.petsit.spWin) s.petsit.spWin = s.t;
  return out;
}
// 첫 고비가 올 달인가: 그 종의 첫 집이 남아 있고 기한이 됐거나(꼭), 그 전 달이면 확률로. 돌려주는 것: { h, q }
export function crisisDue(s, r, homes) {
  const C = s.petsit;
  for (const k of SP_ORDER) { const N = C.sp?.[k]; if (!N || !N.cr) continue;
    const h = homes.find((x) => x.id === N.cr); if (!h) { N.cr = 0; continue; }
    if (s.t < N.crT && !r.chance(PS_SP.crisis.p)) continue;
    const miss = [0, 1, 2].filter((q) => !(h.ck || []).includes(q)); N.cr = 0;
    return { h, q: miss.length ? r.pick(miss) : null };
  }
  return null;
}
export const fits = (y, h) => !ON || !y.sp || !h || y.sp.includes(spOf(h)); // 예전 사건 가운데 종이 맞는 것만(고양이가 숨는 사건은 고양이 집에)

// ── 방문 ── tk 신뢰 배율 · ta 신뢰 덤 · prem 값 덤 · g 내 방문에 쓰는 단가 단계
export function visitFx(s, h, g) {
  const k = spOf(h), S = SPECIES[k], N = noteOf(s, k, true), st = stgOf(N.x);
  return { k, st, tk: !S.base && st < 1 ? PS_SP.newTrust : 1, ta: N.kit ? PS_SP.kitTrust : 0, prem: premOf(s, k), g: PS_SP.coDirect ? Math.min(2, g) : g };
}
export const steady = (s, h) => !isBase(h) && stage(s, spOf(h)) >= 3; // 전문인 종의 집은 예약이 단골처럼 꾸준하다

// ── 직원에게 맡김 ──
export const taught = (s, k) => !!SPECIES[k].base || !!s.petsit?.sp?.[k]?.tch;
export const teachable = (s) => SP_ORDER.filter((k) => { const T = SPECIES[k].teach, N = s.petsit?.sp?.[k]; return T && N && !N.tch && stgOf(N.x) >= T.need; });
export const dgCap = (C) => (C.staff || 0) * PS_SP.dg.per + (C.dgX || 0);
export const dgN = (C) => C.homes.filter((h) => h.dg).length;
export function dgWhy(s, h) {
  const C = s.petsit, k = spOf(h);
  if (!C.g?.staff || !C.staff) return "직원이 있어야 맡길 수 있어요";
  if (!SPECIES[k].teach && !SPECIES[k].base) return `${SPECIES[k].n}은 내가 직접 가야 해요`;
  if (!taught(s, k)) return `${jo(SPECIES[k].n, "을", "를")} 직원에게 먼저 가르쳐야 해요(사람 챙기기)`;
  if (dgN(C) >= dgCap(C)) return `직원 ${C.staff}명이 ${dgCap(C)}집까지 맡아요`;
  return null;
}
export function dgTrim(C) { let n = dgCap(C); for (const h of C.homes) if (h.dg && --n < 0) delete h.dg; } // 직원이 줄면 넘치는 집은 다시 내가 간다

// ── 따라온 손님 · 회차 이월 ──
export function followSet(s) { const C = s.petsit, n = SP_ORDER.filter((k) => C.sp?.[k] && stgOf(C.sp[k].x) >= 3).length; C.spFol = Math.min(PS_SP.follow.max, n * PS_SP.follow.each); return n; }
export const followNow = (C, t) => (C.spFol && C.proT != null && t - C.proT < PS_SP.follow.mo ? C.spFol : 0);
export function endRec(s) { const C = s.petsit, o = {}; for (const k of SP_ORDER) { const x = C?.sp?.[k]?.x; if (x > 0 && !(SPECIES[k].base && x <= PS_SP.base)) o[k] = Math.min(PS_SP.th[3], Math.round(x)); /* 전문 문턱까지만 적는다 → 절반을 가져가도 '손에 익었다'에서 시작하고 전문은 다시 쌓는다 */ } return Object.keys(o).length ? o : null; } // 다음 회차로 넘길 노트(이번 판에 펫시팅을 안 했으면 null)

// 예전 저장(종이 없던 집): 이름에서 종을 읽고, 사전 만남을 한 집은 다 확인한 것으로
export function migrate(s) {
  const C = s.petsit; if (!C) return;
  for (const h of C.homes || []) { if (!h.sp) h.sp = spOfName(h.n); if (!h.ck) h.ck = h.pre ? [0, 1, 2] : []; noteOf(s, h.sp, true); }
  if (!Array.isArray(C.iq)) C.iq = [];
}
