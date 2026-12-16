// 12-06 연애·결혼 인물 × 투잡 시너지(설계 docs/plan_1206/formats/lovesyn.md, 대표 지시)
//   인물마다 잘 맞는 투잡 둘(data/love_syn.json → gen LOVE_SYN). 호감 50이면 인물 카드에 드러나고(혜택 없음),
//   연애 중이면 응원 부스트(그 투잡 이익 +date) · 결혼하면 부부 부스트(+wed) + 필살기(행동 ls_skill, 행동력 1, cd 달마다 한 번).
//   그 투잡을 하고 있을 때만 효과가 난다. 헤어지거나 이혼하면 부스트·진행 중인 필살기 효과가 모두 사라진다.
//   돈(부스트·boost)은 market.js 투잡별 정리 줄(시장·부대비용·평일 손님 부족 뒤 남은 이익)에 곱한다 → 장부 "♥ 배우자·연인 시너지"(수입).
//   cut 은 market.js sideCut 에서 부대비용을 줄인다. ap 는 core.js calcApMax 에 더한다. demand 는 평일 수요(fullprep.js)를 채운다.
//   난수는 안 쓴다.
// 저장 s.ls = { cd:{"id:job": 다시 쓸 수 있는 달}, buf:[{id,job,k,v,t0,n}] }
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as SYN from "./syn.js";
import { CHAR, addMoney, log, jo, applyEff } from "./core.js";
import * as FP from "./fullprep.js";

export const LSYN = { on: true, date: 0.05, wed: 0.10, cd: 12, cdBoth: 9, boost: [0.4, 3], cut: [0.10, 12], demand: 0.25, lump: 2, ap: [2, 3], fix: [1, 50], know: 50 };
export const LABEL = "♥ 배우자·연인 시너지";
export const KINDS = ["boost", "cut", "demand", "fix", "lump", "ap"];
export const KIND_N = { boost: "이익 +40% · 3달", cut: `부대비용 −10${D.CUT_U} · 12달`, demand: "평일 수요 +25%p", fix: "수리·사고 한 번 공짜 + 별점·후기", lump: "큰 건 하나(이익 2달 치)", ap: "다음 3달 행동력 +2" };

// 12-06 QA: 필살기 설명을 실제 효과에 맞춘다. fix 는 투잡별(파티룸 별점 · 컨설팅 후기 · 나머지 수리비 대신 + 멘탈), demand 는 지금 평일 수요를 채울 수 없으면(재직 중 · 컨설팅 · 다 참) boost 로 바뀐다
export function kindText(s, job, k) {
  if (k === "fix") return job === "pr" ? "수리·사고 한 번 공짜(지난달 이익만큼) + 별점 +0.1" : job === "cs" ? "사고 수습 한 번 공짜(지난달 이익만큼) + 후기(평판 +2)" : "수리비 대신 내 줌(지난달 이익만큼) + 멘탈 +2";
  if (k === "demand") { if (FP.skip(job)) return KIND_N.boost; if (!s) return `${KIND_N.demand} (회사 다니는 중이면 ${KIND_N.boost})`; return demandOk(s, job) ? KIND_N.demand : `${KIND_N.boost} (본업 초반 평일 수요가 비면 ${KIND_N.demand})`; }
  return KIND_N[k] || "";
}
const demandOk = (s, job) => { const w = s.fp?.wk?.[job]; return !FP.skip(job) && FP.isOn(s) && w != null && w < 1; };
let OVR = null;
export function setData(o) { OVR = o || null; } // 시험(sim)용 임시 자료
const data = () => OVR || GEN.LOVE_SYN || {};
const jn = (job) => D.SIDEJOBS[job]?.n || job;
const nm = (id) => CHAR[id]?.name || "그 사람";
const act = (s, job) => !!s.sj?.active?.includes(job);
const st = (s) => (s.ls = s.ls || { cd: {}, buf: [] });

export const synOf = (id) => (data()[id] || []).filter((x) => x && D.SIDEJOBS[x.job]);
export const has = (id) => synOf(id).length > 0;
// 지금 연인·배우자(바람 상대는 빼고). 배우자가 먼저
export function partner(s) {
  const sp = s.fam?.spouse; if (sp && s.rel?.[sp]?.spouse) return { id: sp, wed: true };
  for (const [id, x] of Object.entries(s.rel || {})) if (x.lover && !x.affair) return { id, wed: false };
  return null;
}
const live = (s, b, P) => !!P && b.id === P.id && P.wed && act(s, b.job);
const onNow = (s, b) => s.t >= b.t0 && s.t < b.t0 + b.n;
// 그 투잡 이익에 더하는 비율(응원·부부 부스트 + 필살기 boost)
export function pctOf(s, job) {
  if (!LSYN.on || !act(s, job)) return 0;
  const P = partner(s); if (!P || !synOf(P.id).some((x) => x.job === job)) return 0;
  let v = P.wed ? LSYN.wed : LSYN.date;
  for (const b of s.ls?.buf || []) if (b.k === "boost" && b.job === job && live(s, b, P) && onNow(s, b)) v += b.v;
  return v;
}
export function cutOf(s, job) { // market.js sideCut: 부대비용 −v
  if (!LSYN.on || !s.ls?.buf?.length) return 0; const P = partner(s); let v = 0;
  for (const b of s.ls.buf) if (b.k === "cut" && b.job === job && live(s, b, P) && onNow(s, b)) v += b.v;
  return v;
}
export function apOf(s) { // core.js calcApMax: 필살기 다음 달부터 n달
  if (!LSYN.on || !s.ls?.buf?.length) return 0; const P = partner(s); let v = 0;
  for (const b of s.ls.buf) if (b.k === "ap" && b.id === P?.id && P?.wed && s.t > b.t0 && s.t <= b.t0 + b.n) v += b.v;
  return v;
}
// 투잡별 정리 줄(market.js). rem = 남은 이익
export function settle(s, job, rem) {
  const p = pctOf(s, job); if (!(rem > 0) || !p) return 0;
  const a = Math.round(rem * p); if (a > 0) { s.cash += a; addMoney(s, "inc", LABEL, a); }
  return a;
}
export function month(s) { // 끝난 효과 정리(저장이 커지지 않게)
  const L = s.ls; if (!L) return;
  if (L.buf?.length) L.buf = L.buf.filter((b) => s.t <= b.t0 + b.n + 1);
}

// ── 필살기(행동 ls_skill, arg = 투잡 키) ──
export const both = (s, id) => { const L = synOf(id); return L.length >= 2 && L.every((x) => act(s, x.job)); }; // 찰떡 부부
export const cdOf = (s, id) => (both(s, id) ? LSYN.cdBoth : LSYN.cd);
export function skills(s) { // 지금 배우자의 필살기 목록
  const P = partner(s); if (!LSYN.on || !P?.wed) return [];
  return synOf(P.id).filter((x) => x.skill).map((x) => { const key = `${P.id}:${x.job}`, at = s.ls?.cd?.[key] ?? -1; return { id: P.id, who: nm(P.id), job: x.job, jn: jn(x.job), n: x.skill.n || "필살기", k: KINDS.includes(x.skill.k) ? x.skill.k : "boost", on: act(s, x.job), wait: Math.max(0, at - s.t), why: whyOf(s, P.id, x.job), kn: kindText(s, x.job, KINDS.includes(x.skill.k) ? x.skill.k : "boost") }; });
}
function whyOf(s, id, job) {
  if (!act(s, job)) return `${jo(jn(job), "을", "를")} 하고 있어야 해요`;
  const at = s.ls?.cd?.[`${id}:${job}`]; if (at != null && at > s.t) return `${at - s.t}달 뒤에 다시 쓸 수 있어요`;
  return null;
}
export function can(s, arg) {
  if (!LSYN.on) return "지금은 없는 행동이에요";
  const P = partner(s); if (!P?.wed) return "결혼한 뒤에 열려요";
  const L = skills(s); if (!L.length) return "필살기가 없어요";
  if (arg === undefined) return L.some((x) => !x.why) ? null : (L.find((x) => x.on)?.why || L[0].why);
  const x = L.find((y) => y.job === arg); if (!x) return "그 투잡 필살기가 없어요";
  return x.why;
}
export function use(s, arg) {
  if (arg === undefined || arg === null || arg === "") { arg = botArg(s); if (!arg) return { lines: [], msg: can(s) || "지금 쓸 필살기가 없어요" }; } // 12-06 QA: 인자 없이 불러도 알아서 고른다
  { const w = can(s, arg); if (w) return { lines: [], msg: w }; }
  const P = partner(s), x = synOf(P.id).find((y) => y.job === arg), K = x.skill, k = KINDS.includes(K.k) ? K.k : "boost", job = arg, S = st(s), pi = SYN.pi(s);
  S.cd[`${P.id}:${job}`] = s.t + cdOf(s, P.id);
  const lines = [], add = (kk, v, n) => S.buf.push({ id: P.id, job, k: kk, v, t0: s.t, n });
  let kk = k;
  if (k === "demand") { const w = s.fp?.wk?.[job]; if (demandOk(s, job)) { s.fp.wk[job] = +Math.min(1, w + LSYN.demand).toFixed(3); lines.push(`${jn(job)} 평일 수요 ${Math.round(w * 100)}% → ${Math.round(s.fp.wk[job] * 100)}%`); } else kk = "boost"; } // 회사 다니는 중·이미 다 찼으면 boost 로
  if (kk === "boost") { add("boost", LSYN.boost[0], LSYN.boost[1]); lines.push(`${jn(job)} 이익 +${Math.round(LSYN.boost[0] * 100)}% · ${LSYN.boost[1]}달`); }
  if (kk === "cut") { add("cut", LSYN.cut[0], LSYN.cut[1]); lines.push(`${jn(job)} 부대비용 −${Math.round(LSYN.cut[0] * 100)}${D.CUT_U} · ${LSYN.cut[1]}달`); }
  if (kk === "ap") { add("ap", LSYN.ap[0], LSYN.ap[1]); lines.push(`다음 ${LSYN.ap[1]}달 행동력 +${LSYN.ap[0]}`); }
  if (kk === "lump" || kk === "fix") {
    const mul = kk === "lump" ? LSYN.lump : LSYN.fix[0], floor = Math.round((kk === "lump" ? 100 : LSYN.fix[1]) * pi);
    const v = Math.max(floor, Math.round(FP.lastProfit(s, job) * mul)); s.cash += v; addMoney(s, "inc", LABEL, v);
    lines.push(kk === "lump" ? `큰 건 하나 +${v.toLocaleString()}만` : `수리비·사고 처리 아낌 +${v.toLocaleString()}만`);
    if (kk === "fix") lines.push(...applyEff(s, job === "pr" ? { pr_rating: 0.1 } : job === "cs" ? { cs_rep: 2 } : { mental: 2 }));
  }
  log(s, `${nm(P.id)}의 필살기 '${K.n}' (${jn(job)})`, "love");
  const cd = cdOf(s, P.id);
  return { lines: [...lines, K.res ? String(K.res) : "", `다시 쓰기까지 ${cd}달${cd === LSYN.cdBoth ? " (찰떡 부부)" : ""}`].filter(Boolean), msg: String(K.x || `${jo(nm(P.id), "이", "가")} 소매를 걷었다.`) };
}
export function botArg(s) { const L = skills(s).filter((x) => !x.why); return L.length ? L[0].job : null; }

// ── 화면 ──
// 인물 카드: 호감 know 이상이거나 연인·배우자면 두 칸
export function card(s, id) {
  const L = synOf(id); if (!LSYN.on || !L.length) return null;
  const x = s.rel?.[id]; if (!x || !(x.aff >= LSYN.know || x.lover || x.spouse)) return null;
  const P = partner(s), mine = P?.id === id, wed = mine && P.wed;
  return L.map((y) => {
    const on = act(s, y.job), at = s.ls?.cd?.[`${id}:${y.job}`];
    const now = !mine ? "연애하면 응원 +5% · 결혼하면 +10%와 필살기" : !on ? `${jo(jn(y.job), "을", "를")} 하면 ${wed ? "+10%" : "+5%"}` : wed ? `${nm(id)}의 손 +${Math.round(LSYN.wed * 100)}%` : `${nm(id)}의 응원 +${Math.round(LSYN.date * 100)}%`;
    return { job: y.job, jn: jn(y.job), why: y.why || "", cheer: mine && !wed ? y.cheer || "" : "", on, now, skill: y.skill ? { n: y.skill.n, k: y.skill.k, kn: kindText(s, y.job, y.skill.k), open: wed, wait: at != null && at > s.t ? at - s.t : 0 } : null };
  });
}
// 투잡 보드 머리 한 줄: "♥ ○○ +10%"
export function boardLine(s, job) { const p = pctOf(s, job); if (!p) return ""; const P = partner(s); return `♥ ${nm(P.id)} +${Math.round(p * 100)}%`; }
// 투잡 탐색 꼬리표(아직 안 하는 투잡): "♥ ○○와 잘 맞음"
export function exploreTag(s, job) {
  if (!LSYN.on || act(s, job)) return ""; const P = partner(s);
  if (!P || !synOf(P.id).some((x) => x.job === job)) return "";
  return `♥ ${jo(nm(P.id), "과", "와")} 잘 맞음`;
}
