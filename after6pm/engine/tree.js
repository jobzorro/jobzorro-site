// 12-15 공통 스킬 트리 틀(인별 분야 RPG 묶음 5에서 처음 쓴다). 순수 함수만 둔다: 게임 상태(s)를 모르고, 난수도 쓰지 않는다.
// 투잡마다 트리 데이터(def)만 바꿔 끼운다. 포인트가 어디서 생기는지 · 전직이 언제 일어나는지는 그 투잡 엔진이 정한다(여기는 '찍기'만).
//
// def(트리 데이터) = {
//   id,                                   // 투잡 키(insta · cs · vibe · tarot · webnovel …)
//   cost: { base, grp, s1, s2, half },    // 칸 값(포인트). half = '반쯤 찍힌 칸'을 마저 찍는 값
//   sub,                                  // 부방향(주방향이 아닌 방향) 1차판에서 찍을 수 있는 칸 수. 0 이면 부방향 없음
//   base: [node],                         // 견습: 늘 찍을 수 있다(앞 칸부터 차례로)
//   groups: { k: { n, need?, nodes: [node] } }, // 공통 묶음(팬·협업 같은 것). 늘 찍을 수 있다. 웹소설처럼 방향이 없는 트리는 갈래 3개를 여기에 둔다
//                                         //   need = "c1" | "c2" 면 그 전직 뒤에만 찍는다(컨설팅의 방향 무관 경력판 같은 것). 화면은 need 가 안 찬 묶음을 그리지 않는다(예고 금지)
//   dirs: { k: { n, c1, c2, s1: [node], s2: [node] } }, // 방향. s1 = 1차판(1차 전직 뒤), s2 = 2차판(2차 전직 뒤). c1·c2 = 그 방향의 1·2차 직함
// }
// node = { id, n(이름), d(설명), fx: { 키: 값 }, end?(끝칸) } · 같은 방향의 s1[i] 와 s2[i] 는 짝이다(1차판에서 찍은 칸의 짝은 2차판에서 '반쯤 찍힌' 채 시작)
//   칸 이름·설명은 고쳐도 되지만 id 는 바꾸지 않는다(저장의 got 에 옛 id 가 포인트를 먹은 채 효과 없이 남는다)
//
// st(트리 상태, 투잡 저장 안에 둔다) = { c1: null | { d 주방향, t 달 }, c2: null | { t }, got: { 칸 id: 1 찍음 | 0.5 반쯤 }, sp: 쓴 포인트 }
//
// 다른 투잡이 들어오는 꼴(이번엔 데이터·연결 없음):
//   컨설팅 — 보드에서 방향을 고르는 단계 = 1차 전직(서류·면접·종합 전략·공기업), 경력 컨설턴트 = 2차 전직. 경력판은 방향과 상관없는 하나라
//            dirs[k].s2 를 비우고 groups.career = { need: "c2", nodes } 로 둔다. 공통 묶음은 두 칸짜리 둘.
//   바이브코딩 — 2단계 첫 외주 = 1차 전직(외주 장인·제품 메이커·자동화 컨설턴트·인디 게임), 2차 계기는 방향마다 다르다(c2 이름이 방향마다 다르고, 언제 classUp2 를 부를지는 엔진이 방향을 보고 정한다).
//   타로 — 4단계 = 1차 전직(상담형·예언형·콘텐츠형·가게형), 브랜드 완성 달 = 2차 전직.
//   웹소설 — 전직 없음(dirs 비움). 갈래 3개를 groups 에 두고 sub = 0. 포인트는 이미 쌓이는 W.rpg.pt 를 쓴다.

export const newState = () => ({ c1: null, c2: null, got: {}, sp: 0 });

// 칸 찾기: { node, tier: base|grp|s1|s2, line(같은 줄 칸 목록), i(줄 안 순서), dir?, grp? }
const IDX = new WeakMap(); // def → { id: 찾은 칸 } (효과를 자주 읽어서 한 번만 만든다)
export function find(def, id) {
  let M = IDX.get(def); if (!M) { M = {}; for (const x of all(def)) M[x.node.id] = find0(def, x.node.id); IDX.set(def, M); }
  return M[id] || null;
}
function find0(def, id) {
  const one = (L, tier, extra) => { const i = (L || []).findIndex((x) => x.id === id); return i >= 0 ? { node: L[i], tier, line: L, i, ...extra } : null; };
  let h = one(def.base, "base"); if (h) return h;
  for (const [k, g] of Object.entries(def.groups || {})) { h = one(g.nodes, "grp", { grp: k }); if (h) return h; }
  for (const [k, d] of Object.entries(def.dirs || {})) { h = one(d.s1, "s1", { dir: k }) || one(d.s2, "s2", { dir: k }); if (h) return h; }
  return null;
}
// 모든 칸(점검·화면용)
export function all(def) {
  const out = [];
  (def.base || []).forEach((node, i) => out.push({ node, tier: "base", i }));
  for (const [k, g] of Object.entries(def.groups || {})) g.nodes.forEach((node, i) => out.push({ node, tier: "grp", grp: k, i }));
  for (const [k, d] of Object.entries(def.dirs || {})) { d.s1.forEach((node, i) => out.push({ node, tier: "s1", dir: k, i })); (d.s2 || []).forEach((node, i) => out.push({ node, tier: "s2", dir: k, i })); }
  return out;
}
export const has = (st, id) => st?.got?.[id] === 1;
export const half = (st, id) => st?.got?.[id] === 0.5;
// 부방향 1차판에 찍은 칸 수
export const subUsed = (def, st) => Object.entries(def.dirs || {}).reduce((n, [k, d]) => n + (k === st?.c1?.d ? 0 : d.s1.filter((x) => has(st, x.id)).length), 0);

export function costOf(def, st, id) {
  const h = find(def, id); if (!h) return 99;
  if (half(st, id)) return def.cost.half;
  return def.cost[h.tier] ?? 1;
}
// 찍을 수 있나: { ok, why }. why 는 화면에 그대로 쓰지 않는다(예고 문구 금지라 화면은 찍을 수 있는 칸만 버튼으로 보여 준다)
export function can(def, st, id, free) {
  const h = find(def, id); if (!h || !st) return { ok: false, why: "none" };
  if (has(st, id)) return { ok: false, why: "got" };
  if (h.i > 0 && !has(st, h.line[h.i - 1].id)) return { ok: false, why: "order" }; // 앞 칸부터
  if (h.tier === "grp") { const nd = def.groups[h.grp]?.need; if (nd && !st[nd]) return { ok: false, why: nd }; } // 전직 뒤에만 열리는 묶음
  if (h.tier === "s1") {
    if (!st.c1) return { ok: false, why: "c1" };
    if (h.dir !== st.c1.d && subUsed(def, st) >= (def.sub || 0)) return { ok: false, why: "sub" };
  }
  if (h.tier === "s2") {
    if (!st.c2) return { ok: false, why: "c2" };
    if (h.dir !== st.c1?.d && !half(st, id)) return { ok: false, why: "sub" }; // 부방향 2차판은 반쯤 찍힌 칸만 마저 찍는다
  }
  if (costOf(def, st, id) > free) return { ok: false, why: "pt" };
  return { ok: true };
}
export function take(def, st, id, free) {
  const c = can(def, st, id, free); if (!c.ok) return c;
  const cost = costOf(def, st, id); st.got[id] = 1; st.sp = (st.sp || 0) + cost;
  const h = find(def, id); if (h.tier === "s1" && st.c2) { const y = def.dirs[h.dir].s2?.[h.i]; if (y && !st.got[y.id]) st.got[y.id] = 0.5; } // 12-15 QA: 2차 전직 뒤에 찍은 1차판 칸도 짝이 반쯤 찍힌다
  return { ok: true, cost };
}
// 1차 전직: 주방향을 정한다
export function classUp1(def, st, d, t) { if (st.c1 || !def.dirs?.[d]) return false; st.c1 = { d, t }; return true; }
// 주방향 바꾸기(1차 전직 뒤 ~ 2차 전직 전만). 옛 주방향 1차판은 부방향이 되므로, 부방향 한도(sub)를 넘는 몫은
// 앞 칸부터 남기고 나머지를 되돌려 쓴 포인트(sp)를 돌려준다. 새 주방향에 부방향으로 찍어 둔 칸은 그대로 주방향 칸이 된다.
// 돌려준 것: null(못 바꿈) | { back: [되돌린 칸 id], refund: 돌려준 포인트 }
export function setDir(def, st, d) {
  if (!st?.c1 || st.c2 || !def.dirs?.[d] || st.c1.d === d) return null;
  const o = def.dirs[st.c1.d]; st.c1.d = d;
  const mine = o.s1.filter((x) => has(st, x.id)).length; let room = Math.max(0, (def.sub || 0) - (subUsed(def, st) - mine)); const back = [];
  for (const x of o.s1) if (has(st, x.id)) { if (room > 0) room--; else { delete st.got[x.id]; back.push(x.id); } }
  const refund = back.length * (def.cost.s1 ?? 1); st.sp = Math.max(0, (st.sp || 0) - refund);
  return { back, refund };
}
// 2차 전직: 1차판에서 찍은 칸의 짝(2차판 같은 자리)이 '반쯤 찍힌' 채 넘어간다
export function classUp2(def, st, t) {
  if (st.c2 || !st.c1) return []; st.c2 = { t }; const out = [];
  for (const d of Object.values(def.dirs || {})) d.s1.forEach((x, i) => { const y = d.s2?.[i]; if (y && has(st, x.id) && !st.got[y.id]) { st.got[y.id] = 0.5; out.push(y.id); } });
  return out;
}
// 효과 읽기: 찍은 칸(반쯤 찍힌 칸은 빼고)의 같은 키 값을 더한다. 트리가 없으면 0
export function fx(def, st, key) {
  if (!st?.got) return 0; let v = 0;
  for (const id in st.got) { if (st.got[id] !== 1) continue; const h = find(def, id); const x = h?.node.fx?.[key]; if (typeof x === "number") v += x; }
  return v;
}
// 지금 찍을 수 있는 칸들(화면·봇)
export const open = (def, st, free) => all(def).filter((x) => can(def, st, x.node.id, free).ok).map((x) => x.node.id);
// 봇 규칙(간단): 견습 → 주방향 1차판 → 반쯤 찍힌 칸 → 주방향 2차판 → 공통 묶음 → 부방향 1차판(sub 칸까지). subPref = 부방향 고르는 순서
export function botPick(def, st, free, subPref = []) {
  const ok = (id) => can(def, st, id, free).ok, D = def.dirs || {}, m = st.c1 ? D[st.c1.d] : null;
  const seq = [...(def.base || []), ...(m ? m.s1 : [])].map((x) => x.id);
  for (const id of seq) if (ok(id)) return id;
  for (const id of Object.keys(st.got || {})) if (half(st, id) && ok(id)) return id;
  for (const x of m?.s2 || []) if (ok(x.id)) return x.id;
  for (const g of Object.values(def.groups || {})) for (const x of g.nodes) if (ok(x.id)) return x.id; // need 가 안 찬 묶음은 can 이 거른다
  for (const k of subPref) if (D[k] && k !== st.c1?.d) for (const x of D[k].s1) if (ok(x.id)) return x.id;
  return null;
}
// 데이터 점검(점검 도구용): 문제 목록(빈 배열이면 통과). keys = 엔진이 읽는 효과 키 목록
export function check(def, keys) {
  const P = [], ids = new Set(), K = keys ? new Set(keys) : null;
  for (const { node, tier } of all(def)) {
    if (!node.id || ids.has(node.id)) P.push(`칸 id 겹침·빈 값: ${node.id}`); ids.add(node.id);
    if (!node.n || !node.d) P.push(`이름·설명 없음: ${node.id}`);
    for (const k of Object.keys(node.fx || {})) { if (K && !K.has(k)) P.push(`엔진이 안 읽는 효과 키: ${node.id}.${k}`); if (typeof node.fx[k] !== "number") P.push(`효과 값이 숫자가 아님: ${node.id}.${k}`); }
    if (tier === "s2" && !node.fx) P.push(`2차판 칸 효과 없음: ${node.id}`);
  }
  for (const [k, d] of Object.entries(def.dirs || {})) {
    if (!d.n || !d.c1 || !d.c2) P.push(`방향 이름·직함 없음: ${k}`);
    if (d.s2 && d.s2.length !== d.s1.length) P.push(`1차판·2차판 칸 수가 다름: ${k}`);
    for (const L of [d.s1, d.s2 || []]) if (L.length && !L[L.length - 1].end) P.push(`끝칸 표시 없음: ${k}`);
    for (const L of [d.s1, d.s2 || []]) if (L.slice(0, -1).some((x) => x.end)) P.push(`끝칸이 줄 끝이 아님: ${k}`);
  }
  for (const [k, g] of Object.entries(def.groups || {})) if (g.need !== undefined && g.need !== "c1" && g.need !== "c2") P.push(`묶음 need 는 c1·c2 만: ${k}`);
  for (const k of ["base", "grp", "s1", "s2", "half"]) if (typeof def.cost?.[k] !== "number") P.push(`칸 값 없음: ${k}`);
  return P;
}
