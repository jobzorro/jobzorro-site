// 12-06 회사 2차·3차(설계 company_people.md B·C·D·G·H-6, 글 data/alum.json → gen ALUM)
//   2차 송별: 합격 → 인수인계 한 달(s.co.move) → 송별(B-2 최대 3명 + 사수) · 팀장 세 갈래(B-3) · 평판 조회 · 송별회 · 떠나는 길별(B-4) → 달 마감에 회사 전환
//   3차 인연: 옛 동료 세 등급(깊은 인연 60+ · 가까운 동료 35~59 · 아는 사이) · 관계 내림 · 연차별 사건(C-2) · 투잡 손님(D) · 소문(G) · 옛 동료 무대(place.js oldMates) · 연말 한 줄
// 난수: s.rs 를 안 쓴다(seed·달·열쇠 해시). 저장: s.alum{id:{cid,from,tier,aff0,last,promise,pDone,evT,jobs{},inv,boom}} · s.alum._ (판 전체: evT·chatT·x0·used) · s.rum{cid:단계, _t} · s.flags.boom{cid:달} · s.co.move · s.co.ref
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, jo, log, addAff, applyEff, workNeed, quitCompany, netWorth, clientOk } from "./core.js";
import * as CT from "./coteam.js";
import * as MVJ from "./move.js";
import * as SJ from "./sj.js";
import { hashStr } from "./rng.js";

// ───────── 손잡이 ─────────
export const AL = {
  on: true,
  byeMin: 45, byeMax: 3, // 송별: 호감 45+ 가운데 최대 3명(+ 사수 따로)
  byeEff: { thanks: 4, smile: 1, promise: 0 },
  counterM: 24, counterBoss: 10, // 카운터오퍼로 남은 뒤 24달 안에 다시 떠나면 팀장 호감 −10 · 평판 조회 한 칸 나쁘게
  boss: { hold: 60, go: 40 }, // 팀장 갈래: co.boss 60+ 붙잡기 · 40~59 가서 잘해라 · 그 아래 냉담 (12-06 ②: 70·50 이면 봇 판 떠날 때 팀장 호감 중앙값 46 이라 냉담 62%·붙잡기 8%였다)
  stay: { pay: 1.06, pts: 1, aff: 5, again: 24, againBoss: -10 }, // 카운터오퍼 수락: 월급 ×1.06 · 승진 점수 +1 · 팀장 인물 호감 +5 · 2년 안에 또 이직 판정 들어가면 팀장 −10
  goAff: 3, useNg: -8, usePay: 0.05,
  party: { go: 3, skip: -3 },
  tier: { deep: 60, near: 35 }, decay: { to: 30, months: 12, acqCap: 15, lostM: 6 },
  gap: { ev: 1, per: 12, chat: 5, chatMax: 5 }, // 사건: 판 전체 한 달에 하나 · 한 사람 12달에 하나 · 까톡은 5달에 하나, 판 전체 5편까지(12-06 ②: 2달 간격은 판당 9편쯤이라 많았고, 6달은 봇 300판 평균 3.9편이라 5달로)
  promiseM: 6, boomM: [24, 48],
  rum: { gap: 6, max: 6, react: { deep: 4, near: 2, bad: 0, hold: 5, go: 4, cold: 3 }, laughEye: 6 },
  // 대표 답 대기(옛 팀장이 대표 자리를 제안하는 소문 3단계 al_rumor_s3_4): "advisor" 가게는 지키고 옛 회사 자문 1년(추천) · "none" 뿌듯함만 · "join" 진짜 복귀(임원)
  ceo: { path: "advisor", fee: 150, months: 12, fame: 3 },
  lecture: { fame: 30, fee: [60, 150] },
  x0: { from: 12, gap: 12 },
};
const A = () => GEN.ALUM || {};
const u01 = (s, tag) => (hashStr(`${s.seed}|al|${tag}`) >>> 0) / 4294967296;
const pickH = (s, tag, L) => (L?.length ? L[Math.floor(u01(s, tag) * L.length)] : null);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const working = (s) => !(s.co?.quit || s.co?.fired);
// 봇 시험용 셈(환경 변수 ALSTAT=1 일 때만, 게임에는 영향 없음): 떠날 때 팀장 호감·갈래·고른 것·까톡 수를 끝에 찍는다
const ALS = typeof process !== "undefined" && process.env?.ALSTAT ? { leave: 0, bossV: [], br: {}, pick: {}, chat: 0, runs: new Set(), ev: {}, rum: 0, why: {} } : null;
if (ALS) process.on("exit", () => { const v = ALS.bossV.sort((a, b) => a - b), q = (f) => v.length ? v[Math.floor((v.length - 1) * f)] : "-"; console.error("ALSTAT " + JSON.stringify({ leave: ALS.leave, why: ALS.why, bossP25: q(0.25), bossMed: q(0.5), bossP75: q(0.75), br: ALS.br, pick: ALS.pick, chatPerRun: +(ALS.chat / Math.max(1, ALS.runs.size)).toFixed(1), runs: ALS.runs.size, ev: ALS.ev, rum: ALS.rum })); });
const book = (s) => (s.alum = s.alum && typeof s.alum === "object" ? s.alum : {});
const meta = (s) => (book(s)._ = book(s)._ || { evT: -99, chatT: -99, x0: {}, used: {} });
const ppl = (s) => Object.keys(book(s)).filter((k) => k !== "_" && CHAR[k] && s.rel?.[k] && !CT.isNowMate(s, k)); // 12-06 QA: 부메랑으로 돌아간 회사 사람은 다시 지금 동료
const cidName = (s, cid) => (s.cos?.hist || []).find((h) => h.cid === cid)?.name || "";
const coKind = (s, cid) => (cid === "first" ? (s.cos?.hist?.[0]?.type || s.co?.type) : cid.split(":")[0]);
const roleOf = (c) => (c.team ? (CT.TX(c.id).us === false ? "other" : c.rank || "peer") : c.rank === "boss" ? "boss" : c.rank === "sasu" ? "sasu" : c.rank === "senior" ? "senior" : c.rank === "junior" ? "junior" : c.rank ? "peer" : "other");

// 장면 하나(alum.json 꼴) → 게임 장면
// 12-14 글 속 부모 낱말을 성별에 맞춘다: 팀장 자녀 글(팀장 성별) · 옛 동료 아이 글(그 사람 성별). "아빠"가 여성 팀장에게도 나오던 것
const PAR_BOSS = new Set(["al_guest_tutoring_2", "al_guest_cs_2"]), PAR_WHO = new Set(["al_rumor_s3_6"]);
const momOf = (T) => JSON.parse(JSON.stringify(T).replace(/아빠/g, "엄마").replace(/아버지/g, "어머니"));
const ageOf = (s, id) => (CHAR[id]?.age || 0) + Math.floor((s.t || 0) / 12);
const parentOk = (s, id) => CHAR[id]?.single === false && ageOf(s, id) >= 33; // 아이가 있을 만한 사람(기혼 · 서른셋 이상)
function sc(s, T, V = {}, extra = {}) {
  if (!T) return null;
  const bid = extra.alCid ? CT.bossOf({ ...s, co: { ...s.co, cid: extra.alCid } }) : CT.bossOf(s); // 옛 동료 장면의 {boss}는 그 옛 회사 팀장
  if ((PAR_BOSS.has(T.k) && CHAR[bid]?.gender === "F") || (PAR_WHO.has(T.k) && CHAR[extra.who]?.gender === "F")) T = momOf(T); // 12-14
  if (CHAR[extra.who]?.gender === "F" && JSON.stringify(T).includes("넥타이")) T = JSON.parse(JSON.stringify(T).replace(/넥타이가 비뚤다/g, "옷깃이 비뚤다").replace(/넥타이를 반쯤 푼/g, "재킷을 벗어 든").replace(/넥타이/g, "사원증 줄")); // 12-14 여성 옛 동료에게 넥타이 묘사
  return CT.moveScene(s, T, { co: V.co ?? s.co?.name, boss: CHAR[bid]?.name || "팀장", place: (s.sj?.active || []).map((j) => D.SIDEJOBS[j]?.n).filter(Boolean)[0] || D.SIDEJOBS[s.fullJob]?.n || "투잡", ...V }, extra.onChoose || "al_x", { tag: extra.tag || "옛 동료", pace: "keep", ...extra });
}
// 까톡 꼴(keep.chat) → 장면(까톡 창 연결 전까지는 장면으로 띄운다)
function chatScene(s, C, id, V = {}) {
  if (!C) return null; const n = CHAR[id]?.name || "";
  const cid = book(s)[id]?.cid, bid = cid ? CT.bossOf({ ...s, co: { ...s.co, cid } }) : null;
  const f = (t) => CT.fill(s, t, { n, boss: CHAR[bid]?.name || "팀장", ...V });
  return { kind: "event", id: C.k, tag: "옛 동료 까톡", who: id, expr: "smile", title: `${n}의 까톡 · ${C.time || ""}`, text: (C.msg || []).map(f).join("\n"), onChoose: "al_chat", pace: "soft",
    choices: (C.opts || []).map((o) => ({ t: f(o.t), eff: { aff: o.q === 2 ? 3 : o.q === 1 ? 1 : -1 }, text: f(o.re) })) };
}

// ───────── 2차: 인수인계 달 ─────────
// 본잡 전환·환승 퇴사도 한 달 인수인계(core.js full_ev 자리에서 부른다)
export function startFull(s, job) {
  if (s.co.move && s.co.move.why !== "full") return [`${s.co.move.to?.name || "새 회사"} 인수인계 중이라 본잡 얘기는 다음에`]; // 12-06 QA: 합격한 회사가 말없이 사라지지 않게
  const L = MVJ.cancel(s) ? ["진행 중이던 지원은 접었다"] : []; // 12-06 QA: 본잡을 고르면 이직 판정을 끊는다
  s.co.move = { to: null, at: s.t + 1, why: "full", job }; return [...L, `다음 달 말 퇴사 · 마지막 달까지 인수인계`];
}
// 팀장 갈래(co.boss · 지원이 샜으면 한 칸 나쁘게)
function bossBranch(s) {
  const b = s.co?.boss || 0; let k = b >= AL.boss.hold ? 0 : b >= AL.boss.go ? 1 : 2;
  if (s.co?.move?.leak) k = Math.min(2, k + 1);
  return ["hold", "go", "cold"][k];
}
// 송별 대상: 지금 회사 사람 가운데 호감 45+ 낮은 순 최대 3명 · 사수 따로 · 연인·배우자는 빼고(까톡 한 편). 없으면 가장 높은 1명(solo)
function byeList(s) {
  const mates = CT.teamNow(s).filter((id) => !s.rel[id]?.lover && !s.rel[id]?.spouse && s.rel[id]);
  const sasu = CT.sasuNow(s), boss = CT.bossOf(s);
  const L = mates.filter((id) => id !== sasu && id !== boss && (s.rel[id].aff || 0) >= AL.byeMin).sort((a, b) => s.rel[a].aff - s.rel[b].aff).slice(-AL.byeMax);
  const withSasu = sasu && s.rel[sasu] && mates.includes(sasu) ? [sasu] : [];
  if (!L.length && !withSasu.length) { const top = mates.filter((id) => id !== boss).sort((a, b) => s.rel[b].aff - s.rel[a].aff)[0]; return top ? { solo: top, L: [] } : { L: [] }; }
  return { L: [...L, ...withSasu] };
}
function byeScene(s, id, full) {
  const c = CHAR[id], B = A().bye || {}, by = B.by?.[id];
  const T = by || B.common?.[roleOf(c)] || B.common?.other; if (!T) return null;
  const line = CT.TX(id).bye || "", x = sc(s, T, { n: c.name, line: line ? `"${line.replace(/^"|"$/g, "")}"` : "" }, { onChoose: "al_bye", who: id, tag: "송별" });
  const tail = [];
  if ((s.rel[id].aff || 0) >= AL.tier.deep && B.deep?.length) tail.push(CT.fill(s, pickH(s, `deep|${id}`, B.deep), { n: c.name }));
  if (full && B.full?.length) tail.push(CT.fill(s, pickH(s, `full|${id}`, B.full), { n: c.name }));
  if (tail.length) x.text += "\n\n" + tail.join("\n");
  return x;
}
// 달 마감(core.js endMonth, 회사 처리 뒤 · move.js 뒤). 인수인계 달이면 송별 장면, 마지막 달이면 송별회 + 회사 전환
// onSwitch(s, scenes) = core.js 가 회사 전환 뒤 할 일(장소 고치기 등). 돌려주는 값 없음(장면은 scenes 에)
export function month(s, notes, scenes) {
  if (!AL.on) return; if (ALS) ALS.runs.add(s.seed);
  const m = s.co?.move;
  if (m) {
    const full = m.why === "full";
    if (working(s)) { const gap = Math.max(0, workNeed(s) - (s.co.workDone || 0)); m.hand = (m.hand ?? 1) && gap === 0 ? 1 : 0; }
    if (!m.bye && working(s)) { // 첫 인수인계 달: 송별 + 팀장
      m.bye = s.t;
      { const ct = MVJ.mvOf(s).counter; if (ct != null && !full && s.t - ct < AL.counterM) { s.co.boss = Math.max(0, (s.co.boss || 0) - AL.counterBoss); m.again = 1; notes.push(`붙잡았는데 또 떠난다 · 팀장 호감 −${AL.counterBoss} · 평판 조회 한 칸 나쁘게`); } } // 12-06 QA: 카운터오퍼로 남고 2년 안에 다시 떠나면
      if (ALS) { ALS.leave++; ALS.bossV.push(Math.round(s.co.boss || 0)); const b = bossBranch(s); ALS.br[b] = (ALS.br[b] || 0) + 1; ALS.why[m.why] = (ALS.why[m.why] || 0) + 1; }
      const { L, solo } = byeList(s);
      if (solo) { const x = sc(s, A().bye?.solo, { n: CHAR[solo].name }, { onChoose: "al_bye", who: solo, tag: "송별" }); if (x) scenes.push(x); }
      for (const id of L) { const x = byeScene(s, id, full); if (x) scenes.push(x); }
      const k = bossBranch(s), T = A().boss?.[full ? "full" : "move"]?.[k], bid = CT.bossOf(s);
      const line = bid === "c101" ? A().boss?.c101?.[k] : CT.TX(bid).boss3?.[k];
      const x = sc(s, T, { n: CHAR[bid]?.name || "팀장", line: line || "" }, { onChoose: "al_boss", who: bid, tag: "송별", alk: k, best: [] });
      if (x) { if (k === "hold" && full && !permitOk(s)) x.choices = x.choices.filter((c) => c.key !== "permit"); scenes.push(x); }
      notes.push(m.at > s.t ? "인수인계 중 · 다음 달 말 퇴사" : "인수인계 마지막 달");
    }
    if (s.t >= m.at) finish(s, notes, scenes);
    return;
  }
  decay(s);
  thirdMonth(s, notes, scenes);
}
const permitOk = (s) => !!s.h2?.p?.tf?.open; // 겸업 허가 부탁은 히든 길 TF 가 열린 판만(alum.json needs)
// 인수인계 끝: 평판 조회 · 송별회 · 회사 전환(이직) 또는 퇴사(본잡)
function finish(s, notes, scenes) {
  const m = s.co.move, full = m.why === "full";
  if (!working(s) && !full) { const to = m.to; delete s.co.move; s.co.ref = { k: "zero", boss: 0, t: s.t }; const sc2 = CT.switchCo(s, to, m.why === "boom" ? "boom" : "rejob"); s.co.mvN = (s.co.mvN || 0) + 1; scenes.push(...sc2); return; } // 12-06 회사를 나온 뒤 재취업: 송별·평판·인수인계 줄 없이 바로 출근
  const k = m.bk || bossBranch(s);
  // 평판 조회(B-3): 붙잡기·가서 잘해라 = 좋음, 냉담 = 인수인계를 채웠으면 0 아니면 나쁨. 인수인계를 못 채우면 한 칸 나쁘게
  let r = k === "cold" ? (m.hand ? "zero" : "bad") : "good"; if (!m.hand && r === "good") r = "zero"; if (m.useNg) r = "zero"; if (m.again) r = r === "good" ? "zero" : "bad";
  s.co.ref = { k: r, boss: CT.CO_MOVE.ref[r] ?? 0, t: s.t };
  meta(s).party = CT.teamNow(s).filter((id) => s.rel[id] && !s.rel[id].spouse);
  notes.push(CT.fill(s, A().hand?.[m.hand ? "clean" : "loose"] || ""));
  const P = A().party?.[s.co.type]; if (P && working(s)) { const x = sc(s, P, {}, { onChoose: "al_party", tag: "송별회" }); if (x) scenes.push(x); }
  if (m.boomOk) { book(s); s.flags.boom = s.flags.boom || {}; s.flags.boom[s.co.cid || "first"] = s.t; const B = sc(s, A().exit?.boom_open, {}, { onChoose: "al_x" }); if (B) scenes.push(B); }
  if (full) {
    const res = quitCompany(s, { quiet: 1 }); if (!res.ok) { delete s.co.move; notes.push(res.msg); return; }
    s.fullJob = m.job; s.moments = s.moments || {}; s.moments.quit = s.t; onLeave(s, s.co.cid || "first", CT.teamNow({ ...s, co: { ...s.co, quit: false } }));
    const F = sc(s, A().exit?.full_team, {}, { onChoose: "al_x" }); if (F) scenes.push(F);
    log(s, `${jo(D.SIDEJOBS[m.job]?.n || "투잡", "을", "를")} 본잡으로. 회사를 나왔다.`, "work"); delete s.co.move; return;
  }
  const to = m.to; delete s.co.move;
  const sc2 = CT.switchCo(s, to, m.why === "rejob" ? "rejob" : m.why === "boom" ? "boom" : "move", { onLeave, payPlus: m.payPlus || 0 });
  s.co.mvN = (s.co.mvN || 0) + 1;
  const R = A().ref?.[r]; if (R) notes.push(CT.fill(s, R));
  scenes.push(...sc2);
}
// 송별 장면을 고른 뒤(SCENE_FN.al_bye): thanks 호감 +4 · smile +1 · promise '밥 한번' 약속(6달 안 약속 만남)
export function chooseBye(s, r, i, okv, scn) {
  const id = scn.who, k = scn.choices?.[i]?.key, L = []; if (!id || !s.rel[id]) return L;
  const v = AL.byeEff[k] || 0; if (v) L.push(`${CHAR[id].name} 호감 +${addAff(s, id, v)}`);
  if (k === "promise" && s.co.move) { s.co.move.promise = [...(s.co.move.promise || []), id]; L.push(`${jo(CHAR[id].name, "과", "와")} 밥 한번 약속`); } // 12-06 ②: 팀장 붙잡기로 남아 move 가 지워진 뒤면 약속을 만들지 않는다(빈 move 가 남아 송별이 다시 뜨던 것)
  return L;
}
// 팀장 장면을 고른 뒤(SCENE_FN.al_boss)
export function chooseBoss(s, r, i, okv, scn) {
  const k = scn.choices?.[i]?.key, m = s.co.move, bid = scn.who, L = []; if (!m) return L;
  if (ALS) { const kk = scn.alk + ":" + (k || i); ALS.pick[kk] = (ALS.pick[kk] || 0) + 1; }
  m.bk = scn.alk;
  if (k === "stay") {
    if (m.why === "full") { s.flags.fullWait = s.t + 12; L.push("1년 더 다니며 준비한다 · 본잡 신호는 내년에"); }
    else { s.co.payIdx = (s.co.payIdx || 1) * AL.stay.pay; s.co.pts = (s.co.pts || 0) + AL.stay.pts; if (bid && s.rel[bid]) L.push(`${CHAR[bid].name} 호감 +${addAff(s, bid, AL.stay.aff)}`); MVJ.mvOf(s).counter = s.t; L.push(`남았다 · 연봉 +${Math.round((AL.stay.pay - 1) * 100)}% · 승진 점수 +${AL.stay.pts}`, `${AL.counterM / 12}년 안에 또 떠나면 팀장 호감 −${AL.counterBoss}`); }
    delete s.co.move; return L;
  }
  if (k === "go") { m.boomOk = 1; if (bid && s.rel[bid]) L.push(`${CHAR[bid].name} 호감 +${addAff(s, bid, AL.goAff)}`); L.push("\"문은 열어 둘게\" · 부메랑 자격"); }
  if (k === "use") { if (okv) { m.payPlus = AL.usePay; L.push(`새 회사 월급 +${Math.round(AL.usePay * 100)}% 더`); } else { m.useNg = 1; if (bid && s.rel[bid]) addAff(s, bid, AL.useNg); L.push(`팀장 서운 · 호감 ${AL.useNg} · 평판 조회 0`); } }
  if (k === "permit") { delete s.co.move; s.co.eye = 0; L.push("겸업 허가 · 회사에 남는다"); }
  return L;
}
// 송별회(SCENE_FN.al_party): 첫 선택지 = 간다(같이 간 사람 +3), 아니면 가까운 동료 −3
export function chooseParty(s, r, i) {
  const ids = (meta(s).party || []).filter((id) => s.rel[id]); delete meta(s).party;
  const v = i === 0 ? AL.party.go : AL.party.skip; let n = 0;
  for (const id of ids) if (i === 0 || (s.rel[id].aff || 0) >= AL.tier.near) { addAff(s, id, v); n++; }
  return n ? [`송별회 · ${n}명 호감 ${v > 0 ? "+" : ""}${v}`] : [];
}

// ───────── 떠난 뒤: 옛 동료 등록과 관계 내림(A-4) ─────────
export function onLeave(s, cid, mates) {
  const B = book(s), prom = s.co?.move?.promise || [];
  for (const id of mates || []) {
    const x = s.rel[id]; if (!x || x.spouse) continue;
    const deep = (x.aff || 0) >= AL.tier.deep || x.lover || x.helperOk || x.exT != null || s.flags?.bestfriend && x.bf;
    const tier = deep ? "deep" : (x.aff || 0) >= AL.tier.near ? "near" : "acq";
    B[id] = { cid, from: s.t, tier, aff0: x.aff || 0, last: x.last ?? s.t, promise: prom.includes(id) ? s.t : null };
    if (tier === "acq") x.aff = Math.min(x.aff || 0, AL.decay.acqCap);
  }
}
function decay(s) {
  for (const id of ppl(s)) {
    const e = book(s)[id], x = s.rel[id];
    if ((x.last ?? -1) > (e.last ?? -1)) { e.last = x.last; e.touch = s.t; } // 연락(까톡 답·만남)으로 내림이 멈춘다
    if (e.tier === "near") {
      if ((x.aff || 0) >= AL.tier.deep) { e.tier = "deep"; continue; }
      if (s.t - (e.touch ?? e.from) >= 1 && x.aff > AL.decay.to) x.aff = Math.max(AL.decay.to, x.aff - Math.max(0.5, (e.aff0 - AL.decay.to) / AL.decay.months));
    } else if (e.tier === "acq" && s.t - e.from >= AL.decay.lostM) e.lost = 1;
  }
}
// 옛 동료 무대(place.js oldMates): 깊은 인연·가까운 동료, 오래 못 본 순
export function oldMates(s) { return ppl(s).filter((id) => ["deep", "near"].includes(book(s)[id].tier) && !s.rel[id].spouse).sort((a, b) => (s.rel[a].last ?? 0) - (s.rel[b].last ?? 0)); }
// 포차 구석 자리로 옛 동료를 불렀을 때 장면 글(stage.pub) · 오피스 상권(stage.officest)
export function stageScene(s, id, where = "pub") {
  const L = A().stage?.[where] || [], M = meta(s); M.used.stage = (M.used.stage || 0) + 1;
  const T = L[(M.used.stage - 1) % Math.max(1, L.length)]; const e = book(s)[id];
  return sc(s, T, { n: CHAR[id]?.name || "", co: e ? cidName(s, e.cid) : "" }, { onChoose: "al_x", who: id });
}
export const groupOf = (s, id) => { const e = book(s)[id]; return e && !CT.isNowMate(s, id) ? { cid: e.cid, name: cidName(s, e.cid), lost: !!e.lost } : null; }; // 사람들 창 "옛 회사 · ○○" 묶음

// ───────── 3차: 연차별 사건(C-2) · 손님(D) · 소문(G) ─────────
function thirdMonth(s, notes, scenes) {
  const M = meta(s);
  rumorMonth(s, notes, scenes);
  if (s.t - M.evT < AL.gap.ev || scenes.some((x) => x?.tag === "옛 동료" || x?.tag === "소문")) return;
  const C = [];
  for (const id of ppl(s)) {
    const e = book(s)[id], x = s.rel[id], m = s.t - e.from; if (e.lost || s.t - (e.evT ?? -99) < AL.gap.per) continue;
    const V = { n: CHAR[id].name, co: cidName(s, e.cid) }, fr = clientOk(s, id); // 12-13 배우자·연인·전 연인은 남처럼 말하는 옛 동료 장면에서 뺀다
    if (e.promise != null && !e.pDone && m <= AL.promiseM) C.push([9, id, "promise", pickH(s, `pr|${id}`, [...(A().promise?.pub || []), ...(A().promise?.alley || [])]), V]);
    if (m >= 6 && m < 24) {
      const g = guestFor(s, id); if (g) C.push([5, id, "guest", g, V]);
      if (e.tier === "deep" && !e.inv && MVJ.canStart(s) && working(s) && CT.otherCoOf(s, id)) C.push([3, id, "invite", pickH(s, `iv|${id}`, A().reunion?.invite), V]);
      if (e.tier !== "acq" && fr && u01(s, `fam|${id}|${Math.floor(s.t / 6)}`) < 0.35) C.push([2, id, "fam", famPick(s, id), V]);
    }
    if (m >= 24 && m < 60 && e.tier === "deep" && fr) {
      const sk = e.seenK || {}; // 12-06 QA: 사업·경쟁·동업 장면은 같은 사람이면 종류마다 한 번
      if (working(s) && !sk.biz) C.push([2, id, "biz", pickH(s, `bz|${id}`, A().reunion?.biz), V]);
      if ((s.sj?.active || []).length && !sk.rival) C.push([1, id, "rival", pickH(s, `rv|${id}`, A().reunion?.rival), V]);
      if (s.fullJob && !sk.partner) C.push([2, id, "partner", pickH(s, `pt|${id}`, A().reunion?.partner), V]);
    }
    const boomT = s.flags?.boom?.[e.cid];
    if (boomT != null && !M.used["boom" + e.cid] && s.t - boomT >= AL.boomM[0] && s.t - boomT <= AL.boomM[1] && CT.bossOf({ ...s, co: { ...s.co, cid: e.cid } }) === id && MVJ.movesLeft(s) > 0 && !MVJ.busy(s)) C.push([6, id, working(s) ? "boomerang" : "back", pickH(s, `bm|${id}`, working(s) ? A().reunion?.boomerang : A().after?.back), V]);
  }
  const pick = C.filter((c) => c[3]).sort((a, b) => b[0] - a[0] || u01(s, `ev|${a[1]}|${s.t}`) - u01(s, `ev|${b[1]}|${s.t}`))[0];
  if (pick) {
    const [, id, kind, T, V] = pick, e = book(s)[id];
    const x = sc(s, T, V, { onChoose: "al_ev", who: id, alKind: kind, alCid: e.cid, tag: "옛 동료" }); if (x) { scenes.push(x); if (ALS) ALS.ev[kind] = (ALS.ev[kind] || 0) + 1; e.evT = s.t; M.evT = s.t; if (kind === "promise") e.pDone = 1; if (kind === "invite") e.inv = 1; if (kind === "biz" || kind === "rival" || kind === "partner") (e.seenK = e.seenK || {})[kind] = s.t; if (kind === "guest") (e.jobs = e.jobs || {})[x.alJob = pick[3]._job] = s.t; if (kind === "boomerang" || kind === "back") M.used["boom" + e.cid] = 1; return; }
  }
  // 까톡(AL.gap.chat 달에 하나 · 판 전체 chatMax 편까지, 12-06 ② 5달·5편): 첫 회사 사람은 그 사람 글 먼저, 아니면 공통 30편을 돌려 쓴다
  if (s.t - M.chatT >= AL.gap.chat && (M.chatN || 0) < AL.gap.chatMax) {
    const id = ppl(s).filter((k) => book(s)[k].tier !== "acq" && !book(s)[k].lost && clientOk(s, k) && s.t - (s.rel[k].last ?? 0) >= 2).sort((a, b) => (s.rel[a].last ?? 0) - (s.rel[b].last ?? 0))[0];
    if (id) {
      const own = (A().keep?.by?.[id] || []).filter((c) => FIT.ok(s, c.need, id)), i0 = M.used["k" + id] || 0, all = (A().keep?.chat || []).filter((c) => FIT.ok(s, c.need, id));
      const C1 = i0 < own.length ? own[i0] : all[(M.used.kc = (M.used.kc || 0) + 1) % Math.max(1, all.length)];
      if (i0 < own.length) M.used["k" + id] = i0 + 1;
      const x = chatScene(s, C1, id, { co: cidName(s, book(s)[id].cid) }); if (x) { scenes.push(x); M.chatT = s.t; M.chatN = (M.chatN || 0) + 1; if (ALS) ALS.chat++; }
    }
  }
  x0Month(s, scenes);
}
function famPick(s, id) { const F = A().fam || {}, c = CHAR[id], a = ageOf(s, id); const rom = c?.roles?.includes("romance") && c?.single !== false, k = !clientOk(s, id) ? null : pickH(s, `fk|${id}|${s.t}`, rom ? ["promo", "sad"] /* 12-13 연애할 수 있는 사람이 청첩장을 보내지 않게 */ : [...(c?.single !== false && a < 40 ? ["wed"] : []), ...(a < 46 ? ["baby"] : []), "promo", "promo", "sad"]); /* 12-14 기혼·마흔 넘은 사람은 청첩장, 마흔여섯 넘은 사람은 돌잔치를 보내지 않는다 */ const L = (F[k] || []).filter((x) => !(x.needs && /내 결혼식/.test(x.needs) && !s.fam?.wedT) && !(x.k === "al_fam_baby_3" && c?.gender !== "F") /* 12-14 출산 휴가는 여성만 */); return pickH(s, `fm|${id}|${s.t}`, L); }
// 옛 동료가 내 투잡 손님으로(D): 하고 있는 투잡 · 한 사람 투잡마다 한 번
// 12-06 고객 거르개: 연인·배우자·전 연인은 옛 동료 손님으로 안 온다. 글의 호칭이 맞는 사람만(alum.json guest 의 need: junior "옛 후배" · senior "옛 선배" · notboss 글에 팀장님이 따로 나온다)
const elderOf = (s, id) => { const c = CHAR[id]; if (["boss", "sasu", "senior"].includes(c?.rank)) return true; if (["junior", "peer"].includes(c?.rank)) return false; return (c?.age || 0) > Math.floor((s.startAge ?? 27) + 1e-9); };
const guestFit = (s, id, T) => T?.cal && !T.cal.includes(s.cal) ? false : T?.k === "al_guest_buying_2" && !parentOk(s, id) ? false /* 12-14 '그 사람의 아이' 글은 아이가 있을 만한 사람만 */ : !T?.need ? true : T.need === "old40" ? (s.startAge ?? 27) + s.t / 12 >= 40 : (T.need === "junior" ? !elderOf(s, id) : T.need === "senior" ? elderOf(s, id) : T.need === "notboss" ? CHAR[id]?.rank !== "boss" : true);
function guestFor(s, id) {
  const e = book(s)[id]; if (e.tier === "acq" || !clientOk(s, id)) return null;
  const fit = (j) => (A().guest?.[j] || []).filter((T) => guestFit(s, id, T));
  const jobs = (s.sj?.active || []).filter((j) => fit(j).length && !(e.jobs || {})[j]); if (!jobs.length) return null;
  const j = pickH(s, `gj|${id}|${s.t}`, jobs), T = pickH(s, `gs|${id}|${j}`, fit(j));
  return T ? { ...T, _job: j } : null;
}
// 조연 x01~x03 "옛 회사 본부장·인사팀장·대표": 첫 회사를 떠난 뒤 12달부터, 12달에 하나
function x0Month(s, scenes) {
  const M = meta(s); if ((s.co?.cid || "first") === "first" && working(s)) return;
  const left = (s.cos?.hist || [])[0]?.to; if (left == null || s.t - left < AL.x0.from || s.t - (M.x0.t ?? -99) < AL.x0.gap) return;
  const k = ["x01", "x02", "x03"].find((x) => !M.x0[x]); if (!k) return;
  const x = sc(s, A().x0?.[k], { co: cidName(s, "first") }, { onChoose: "al_x", spk: k, tag: "옛 회사" }); if (x) { scenes.push(x); M.x0[k] = s.t; M.x0.t = s.t; }
}
// 옛 동료 사건을 고른 뒤(SCENE_FN.al_ev)
export function chooseEv(s, r, i, okv, scn) {
  const k = scn.choices?.[i]?.key, kind = scn.alKind, id = scn.who, L = [];
  if (id && s.rel[id]) s.rel[id].last = s.t;
  if (kind === "invite" && i === 0) { const to = CT.otherCoOf(s, id); /* 12-06 QA: 그 사람이 지금 다니는 다른 회사만(없으면 초대 없음) · to.who = 초대한 사람 */ if (!to) L.push("그 회사 자리는 이미 찼다고 한다"); else if ((s.rel[id].referBy = id)) { const res = MVJ.start(s, "refer", to); L.push(res.ok ? `${to.name} 추천 지원 · 서류 결과는 이번 달 말` : res.msg); } }
  if ((kind === "boomerang" || kind === "back") && k === "back") { const cid = scn.alCid, h = (s.cos?.hist || []).find((x) => x.cid === cid); if (h) { if (MVJ.busy(s)) { L.push("다른 회사 지원이 진행 중이라 지금은 못 돌아간다"); return L; } const to = { type: h.type, set: h.set, name: h.name, who: id, cid: h.cid }; s.co.move = { to, at: working(s) ? s.t + 1 : s.t, why: "boom" }; L.push(`${h.name} 복귀 확정${working(s) ? " · 다음 달 말까지 인수인계" : ""}`); /* 12-06 ②: 다니는 중이면 인수인계 한 달 */ } }
  if (kind === "guest") L.push(...guestEff(s, scn.alJob));
  return L;
}
// 투잡 손님 효과(alum.json needs 의 D 표): 기존 효과 키로 넣는다
function guestEff(s, j) {
  const E = { pr: { prs_buzz: 1, cash: 40, cashAs: "파티룸 단체 예약" }, cs: { cs_rep: 2 }, ucafe: { ucs_buzz: 1 }, chicken: { cash: 30, cashAs: "단체 주문" }, airbnb: { abs_nb: 1 }, tutoring: { tu_lead: 1 }, webnovel: { wn_fans: 1, ...(working(s) ? { eye: 2 } : {}) }, tarot: { tr_booth: 1 }, carwash: { cw_cust: 1 }, buying: { by_star: 1, cash: 50, cashAs: "판촉물 대량 주문" }, petsit: { ps_tr: 1 }, club: { sj_int: { club: 1 } }, vibe: { vb_rep: 1, cash: 120, cashAs: "사내 툴 외주" }, insta: { ins_fp: 1 } }[j];
  return E ? applyEff(s, E) : [];
}

// ───────── 소문(G) ─────────
// 잘나감 세 단계: 1 퇴사 6달 + 투잡 이익이 월급 이상(어림: 회사 종류·직급 월급) 또는 / 2 명성 30 / 3 명성 55 · 히든 길 · 순자산 10억 · 파이어
export function level(s) {
  const fame = s.fame || 0, nw = (() => { try { return netWorth(s); } catch (e) { return 0; } })();
  if (fame >= 55 || nw >= 100000 || s.fire || (s.h2?.n || 0) > 0) return 3;
  if (fame >= 30) return 2;
  const pay = (D.COMPANY_TYPES[s.co?.type]?.pay || 300) * (D.RANKS[s.co?.rank]?.pay || 1);
  return (s.lastSide || 0) >= pay ? 1 : 0;
}
function rumorMonth(s, notes, scenes) {
  const R = (s.rum = s.rum && typeof s.rum === "object" ? s.rum : {}); if (s.cal === 12 || s.t - (R._t ?? -99) < AL.rum.gap || (R._n || 0) >= AL.rum.max) return;
  const cids = [...new Set(ppl(s).map((id) => book(s)[id].cid))].filter((cid) => cid !== s.co?.cid || !working(s));
  if (!cids.length) return;
  if (working(s)) { // 이직만 한 판: 회사 커리어 소문(승진·S) 1·2단계만, 옛 회사 하나에 두 번까지 · 투잡이 잘되면 겸업 조마조마
    const ev = s.co.lastEval, career = ev && ev.year === s.year && (ev.promo || ev.g === "S") && s.co.cid !== "first";
    const side = level(s) >= 1 && (s.sj?.active || []).length;
    for (const cid of cids) {
      const n = R["j" + cid] || 0; if (n >= 2) continue;
      const pool = (A().rumor?.job || []).filter((x, i) => (career ? i < 3 && i !== 2 : side ? i >= 3 : false));
      const T = pickH(s, `rj|${cid}|${s.t}`, pool); if (!T) continue;
      const who = teller(s, cid); if (!who) continue;
      const x = sc(s, T, { n: CHAR[who].name, who: CHAR[who].name, co: cidName(s, cid) }, { onChoose: "al_rum", who, tag: "소문", expr: "smile", alCid: cid }); if (!x) continue;
      scenes.push(x); R["j" + cid] = n + 1; R._t = s.t; R._n = (R._n || 0) + 1; return;
    }
    return;
  }
  const lv = level(s); if (!lv) return;
  for (const cid of cids) {
    const cur = R[cid] || 0; if (cur >= lv) continue;
    const st = cur + 1, who = teller(s, cid); if (!who) continue;
    let pool = A().rumor?.["s" + st] || [];
    const holdBoss = s.flags?.boom?.[cid] != null; // 붙잡던 팀장(문을 열어 둔 팀장) 판
    pool = pool.filter((x) => !(x.k === "al_rumor_s3_4" && !holdBoss));
    pool = pool.filter((x) => (!x.req || FIT.ok(s, x.req)) && ((!x.need && x.k !== "al_rumor_s3_6") || rumFit(s, who, x.need, x)) && !(D.PT_QA_ON && RUM_NEED[x.k] && !(RUM_NEED[x.k] === "pal" ? CHAR[who]?.rank === "peer" || /동기/.test(CHAR[who]?.job || "") : rumFit(s, who, RUM_NEED[x.k], x)))); if (!pool.length) continue; // 12-13 내 가게 소문은 가게가 있을 때만, 글의 노릇(후배·동기·팀장 아님)에 맞는 사람만
    const T = st === 3 && holdBoss && pool.find((x) => x.k === "al_rumor_s3_4") ? pool.find((x) => x.k === "al_rumor_s3_4") : pickH(s, `rs|${cid}|${st}`, pool.filter((x) => x.k !== "al_rumor_s3_4"));
    const x = sc(s, T, { n: CHAR[who].name, who: CHAR[who].name, co: cidName(s, cid) }, { onChoose: "al_rum", who, tag: "소문", expr: "smile", alCid: cid, alSt: st }); if (!x) continue;
    const rk = reactKind(s, who, cid), line = pickH(s, `rr|${cid}|${st}`, A().react?.[rk]);
    if (line && D.PT_QA_ON) { const t0 = String(x.text || "").trim(); if (rk !== "bad" && !RUM_NOREACT.has(T.k) && !/[?？]["”]?$/.test(t0) && !t0.includes(String(line).replace(/^"|"$/g, ""))) x.text += "\n\n" + (/^"/.test(line) ? `${jo(CHAR[who].name, "이", "가")} 덧붙였다. ` : "") + CT.fill(s, line, { n: CHAR[who].name }); } /* 12-16 반응 줄은 말한 사람을 밝히고, 그 사람이 없는 소문·묻는 말로 끝나는 소문·깎아내리는 반응(bad)에는 붙이지 않는다 */
    else if (line) x.text += "\n\n" + CT.fill(s, line, { n: CHAR[who].name });
    x.alReact = rk; scenes.push(x); if (ALS) ALS.rum++; R[cid] = st; R._t = s.t; R._n = (R._n || 0) + 1; return;
  }
}
// 소문을 전하는 사람: 그 회사의 깊은 인연 > 가까운 동료
// 12-16 소문 반응을 붙이지 않는 글: 전하는 사람이 그 자리에 없거나 직접 말하지 않는다(엿들은 무리·처음 보는 손님·팀장 전화·홍보팀 메일·엘리베이터)
const RUM_NOREACT = new Set(["al_rumor_s1_4", "al_rumor_s2_3", "al_rumor_s2_4", "al_rumor_s3_2", "al_rumor_s3_4", "al_rumor_s3_5"]);
// 12-16 반말로 전하는 소문은 같은 연차 동료만, 팀장 얘기를 전하는 소문은 팀장이 아닌 사람만(PT_QA_ON)
const RUM_NEED = { al_rumor_s1_1: "pal", al_rumor_s2_1: "pal", al_rumor_s3_1: "pal", al_rumor_s3_6: "pal", al_rumor_s2_2: "notboss" };
const rumFit = (s, id, need, T) => { if (T?.k === "al_rumor_s3_6" && !parentOk(s, id)) return false; /* 12-14 '옛 동료의 아이' 숙제 */ const k = CHAR[id]?.rank; return need === "notboss" ? k !== "boss" : need === "peer" ? !["boss", "sasu", "senior"].includes(k) : need === "junior" ? !elderOf(s, id) : true; };
function teller(s, cid) { return ppl(s).filter((id) => clientOk(s, id) && book(s)[id].cid === cid && book(s)[id].tier !== "acq").sort((a, b) => (book(s)[a].tier === "deep" ? 0 : 1) - (book(s)[b].tier === "deep" ? 0 : 1) || s.rel[b].aff - s.rel[a].aff)[0] || null; }
function reactKind(s, who, cid) {
  const bid = CT.bossOf({ ...s, co: { ...s.co, cid } });
  if (who === bid) return s.flags?.boom?.[cid] != null ? "hold" : (s.co?.ref?.k === "bad" ? "cold" : "go");
  const x = s.rel[who]; if ((x.aff || 0) < 25) return "bad";
  return book(s)[who]?.tier === "deep" ? "deep" : "near";
}
// 소문을 고른 뒤(SCENE_FN.al_rum): 반응별 멘탈 · 재직 중 투잡 소문(hush 호감 −1 / laugh 눈치 +6) · 3단계 대표 자리 제안(AL.ceo.path)
export function chooseRum(s, r, i, okv, scn) {
  const k = scn.choices?.[i]?.key, L = [], id = scn.who;
  if (scn.alReact) { const v = AL.rum.react[scn.alReact] || 0; if (v) { s.mental = clamp((s.mental ?? 50) + v, 0, 100); L.push(`옛 회사에 소문이 났다 · 멘탈 +${v}`); } }
  if (k === "hush" && id && s.rel[id]) { addAff(s, id, -1); L.push(`${CHAR[id].name} 호감 −1`); }
  if (k === "laugh" && working(s)) { s.co.eye = clamp((s.co.eye || 0) + AL.rum.laughEye, 0, 100); L.push(`회사 눈치 +${AL.rum.laughEye}`); }
  if (scn.id === "al_rumor_s3_4" && i === 1) L.push(...ceoOffer(s, scn.alCid));
  if (scn.alSt === 3) { s.moments = s.moments || {}; s.moments.rumor3 = s.moments.rumor3 ?? s.t; } else if (scn.alSt) { s.moments = s.moments || {}; s.moments["rumor" + scn.alSt] = s.moments["rumor" + scn.alSt] ?? s.t; }
  return L;
}
// 대표 자리 제안에서 "생각할 시간"을 고른 판(대표 답 대기 · 추천 advisor): 가게는 지키고 옛 회사 자문 1년(달마다 자문료 · 명성)
function ceoOffer(s, cid) {
  if (AL.ceo.path === "none") return [];
  if (AL.ceo.path === "advisor") { s.flags.advisor = { cid, until: s.t + AL.ceo.months, fee: AL.ceo.fee }; s.fame = (s.fame || 0) + AL.ceo.fame; return [`${cidName(s, cid)} 자문 ${AL.ceo.months}달 · 달마다 ${AL.ceo.fee}만 원 · 명성 +${AL.ceo.fame}`]; }
  return ["(진짜 복귀 길은 대표 결정 뒤에 연다)"];
}
// 자문료(core.js endMonth 수입 자리에서 부른다)
export function advisorPay(s) { const a = s.flags?.advisor; if (!a || s.t >= a.until) return 0; return a.fee; }

// ───────── 떠나는 길별 장면(B-4) ─────────
// kind: early_mate · early_boss(선퇴사) · fired_box(해고·희망퇴직) · fired_sorry(권고사직) · early_retire(희망퇴직 손 든 날) · quit_team(환승 퇴사)
export function exitScenes(s, kind) {
  const out = [], mates = CT.teamNow({ ...s, co: { ...s.co, quit: false, fired: false } }).filter((id) => s.rel[id] && !s.rel[id].spouse).sort((a, b) => s.rel[b].aff - s.rel[a].aff), top = mates[0];
  const add = (k, who) => { const x = sc(s, A().exit?.[k], { n: who ? CHAR[who].name : "" }, { onChoose: k === "early_boss" ? "al_early" : "al_x", who: who || undefined, tag: "퇴사" }); if (x) out.push(x); };
  if (kind === "early") { if (top) add("early_mate", top); add("early_boss", CT.bossOf(s)); }
  else if (kind === "fired") { if (top) add("fired_box", top); }
  else if (kind === "sorry") { add("fired_sorry", CT.bossOf(s)); if (top) add("fired_box", top); }
  else if (kind === "retire") add("early_retire", top);
  else if (kind === "quit") add("quit_team", top);
  if (kind !== "early") onLeave(s, s.co?.cid || "first", mates);
  return out;
}
// 12-06 QA: 퇴사 버튼·해고·권고사직·희망퇴직·임원 퇴임으로 나가도 송별 한 장 + 옛 동료 장부(core.js endMonth 가 이달 회사 처리 뒤에 부른다)
// wasW = 이달 처음에 다니고 있었나 · s.co.exitK = 퇴사 버튼(quitCompany)이 남긴 표시 · 본잡 인수인계로 나간 달은 finish 가 이미 장부를 적었다
export function exitCheck(s, wasW, scenes) {
  const k0 = s.co?.exitK; if (s.co) delete s.co.exitK;
  if (!AL.on || working(s) || s.co?.move) return;
  if (s.moments?.quit === s.t && s.fullJob) return;
  const k = k0 || (wasW ? (s.co.retired ? "retire" : s.co.fired ? "fired" : "quit") : null); if (!k) return;
  scenes.push(...exitScenes(s, k));
}
// 선퇴사 팀장 경고(SCENE_FN.al_early): 첫 선택지 = 사직서를 거둔다(재직을 이어 간다)
export function chooseEarly(s, r, i) {
  if (i === 0) { s.co.quit = false; s.co.fired = false; return ["사직서를 거둬들였다 · 재직을 이어 간다"]; }
  onLeave(s, s.co?.cid || "first", CT.teamNow({ ...s, co: { ...s.co, quit: false } })); return [];
}

// ───────── 본잡 뒤(C-3) · 연말 ─────────
// 사내 강연 초청(명성 30+, 한 번) · 법인 고객(바이브·구매대행·세차) — 달 마감 3차 사건과 같은 간격
export function afterMonth(s, scenes) {
  if (working(s) || !s.fullJob) return;
  const M = meta(s); if (s.t - M.evT < AL.gap.ev) return;
  const first = cidName(s, "first");
  if (!M.used.lec && (s.fame || 0) >= AL.lecture.fame) { const T = pickH(s, `lec|${s.t}`, A().after?.lecture); const fw = teller(s, "first") || CT.bossOf({ ...s, co: { ...s.co, cid: "first" } }); const x = sc(s, T, { co: first, n: CHAR[fw]?.name || "옛 팀장" }, { onChoose: "al_lec", tag: "옛 회사", alCid: "first", ...(CHAR[fw] ? { who: fw } : {}) }); if (x) { scenes.push(x); M.used.lec = s.t; M.evT = s.t; return; } }
  if (!M.used.corp && (s.sj?.active || []).some((j) => ["vibe", "buying", "carwash"].includes(j))) { const T = pickH(s, `corp|${s.t}`, A().after?.corp); const bw = teller(s, "first"); /* 12-12 담당자 이름({n})을 넘긴다 */ const x = sc(s, T, { co: first, n: CHAR[bw]?.name || "옛 동료" }, { ...(CHAR[bw] ? { who: bw } : {}), onChoose: "al_x", tag: "옛 회사", alJob: (s.sj.active || []).find((j) => ["vibe", "buying", "carwash"].includes(j)) }); if (x) { scenes.push(x); M.used.corp = s.t; M.evT = s.t; } }
}
export function chooseLecture(s) { const c = Math.round(AL.lecture.fee[0] + u01(s, `lf|${s.t}`) * (AL.lecture.fee[1] - AL.lecture.fee[0])); return applyEff(s, { cash: c, cashAs: "강연료", fame: 1 }); }
// 연말 결산 "올해 옛 동료" 한 줄(올해 사건이 있던 옛 동료가 있을 때)
export function yearLines(s, t0) {
  const ids = ppl(s).filter((id) => (book(s)[id].evT ?? -99) >= t0 || (s.rel[id].last ?? -99) >= t0); if (!ids.length) return [];
  const id = ids.sort((a, b) => s.rel[b].aff - s.rel[a].aff)[0];
  return [CT.fill(s, pickH(s, `yr|${s.year}`, A().year || []), { n: CHAR[id].name, co: cidName(s, book(s)[id].cid) })].filter(Boolean);
}
