// 12-13 장소·상황 맞춤 대사. 대표 "장소, 사람, 내 상황, 그 사람 상황, 우리 나이에 맞춰서 대사가 변경"
//   누른 칸(장소) × 관계로 첫마디 틀을 고르고(data/place_talk.json places.<장소>.open), 내 상황·그 사람 상황·나이 고리를 한두 줄 끼운다(hooks).
//   보기 셋 = 그 장소 이야기(좋음) · 무난 · 장소에 안 맞는 말(나쁨). 일 얘기를 좋아하는 회사 사람(야망·열정)에게는 회사 얘기가 좋은 보기다.
//   말투: 연인·동갑 동기/친구는 서로 반말, 나보다 세 살 넘게 어리고 호감 45 넘은 사이에는 나만 반말(대표 결정 12-13).
//   회사 안 칸은 예전 역할 대사(role_talk)를 쓰고, 밖에서 만난 적이 있으면 그 장소 이야기(back)로 말을 건다.
import * as GEN from "../gen/data.js";
import * as WL from "./wedline.js"; // 12-21 결혼한 뒤 다른 이성의 첫마디
const PT = GEN.PLACE_TALK || {};
// 12-16 대표 "취미에서 사람 질문하고 답이 맞지 않는다": 그 사람이 물으면 보기 셋은 그 질문의 대답이고, 어느 대답이 좋은지는 그 사람 성격(core.js TALK_STYLE)이 정한다. 스위치 defs.js PT_QA_ON
const PQA = GEN.PLACE_QA || {}, HQA = GEN.HOOK_QA || {}, MAN = GEN.TALK_MANNER || {};
const STY = ["솔직", "다정", "농담", "진지"], QA_MEM = 6; // QA_MEM: 같은 사람에게 되풀이하지 않는 질문 수(rel[id].pq)
const WORKY = /야망|열정/;
const ONLINE = new Set(["app", "chat", "market"]);
const hashN = (str) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const batchim = (w) => { const ch = String(w).charCodeAt(String(w).length - 1); return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 > 0; };
const voc = (w) => `${w}${batchim(w) ? "아" : "야"}`;
const given = (s) => { const nm = String(s.me.name || "나"); return /^[가-힣]{3}$/.test(nm) ? nm.slice(1) : /^(남궁|황보|제갈|선우|독고|사공|서문)[가-힣]{2}$/.test(nm) ? nm.slice(2) : /^[가-힣]{4}$/.test(nm) ? nm.slice(1) : nm; }; // 12-14 네 글자 이름도(core.js splitName 과 같은 규칙)

export const has = (k) => !!PT.places?.[k];
export const nameOf = (k) => PT.places?.[k]?.n || "";
// 누른 칸 → 대사 장소 열쇠. 회사 안 칸은 "office", 대사가 없는 칸은 null(예전 대사)
// 12-14 그 사람 사정으로 거르기: 키즈카페 대사는 그 사람도 아이가 있을 때만(아이 없는 미혼 20대가 "애들 같이 놀리자" 하던 것) · 장소 주인(키즈카페 사장·중개사·트레이너·센터 직원·포차 사장)은 손님 대사를 쓰지 않는다
//   · 멘토링 모임의 학생·취준생은 멘토 말투 대사를 쓰지 않는다. 걸리면 null → 예전 말 걸기(그 사람 인사말)로
const OWNER = { kids: /키즈카페/, realty: /공인중개|중개사|관리사무소|관리소장/, gym: /트레이너|헬스장|PT/, center: /취업지원센터|컨설턴트/, pub: /포차|포장마차/ };
const PARENT = /싱글대디|싱글맘|아이 아빠|아이 엄마|애 아빠|애 엄마|육아|학부모/; // "건물주 딸"은 부모가 아니다
const STUDENT = /학생|취준|준비생|과대|휴학|새내기|학년|졸업반|복학/;
const isParent = (c) => !!c && ((c.single === false && (c.age || 0) >= 30) || PARENT.test(`${c.job || ""} ${c.tagline || ""}`));
const who = (c, key) => { if (!c) return true; if (OWNER[key]?.test(c.job || "")) return false; if (key === "kids" && !isParent(c)) return false; if (key === "hb_mentor" && STUDENT.test(c.job || "")) return false; return true; };
// 대답을 기다리는 말인가. 인사에 섞인 물음표("어?"·"맞죠?"·"왔어요?"·"여기서 보네요?")는 질문으로 보지 않고, 물음표가 없어도 "들려줘요"·"좀 봐 줘"는 질문으로 본다
const HI = /^(?:…?(?:어|야|오|아)?|맞[죠지]|왔어요?|왔냐|오셨어요|너도 왔어|늦었네|오늘도 (?:왔|나왔|오셨)(?:네요|어요)|.*(?:보|만나|뵙|마주치)네요)\?$/, WANT = /(?:들려 ?줘|말해 ?줘|얘기 좀 (?:해|들)|좀 봐 ?줘|알려 ?줘요?\.|물어보는 거)/;
export const sentOf = (t) => (String(t || "").match(/[^.?!…]+[.?!…]*["'”’)]*|[.?!…]+/g) || []).map((x) => x.trim()).filter(Boolean);
const askSent = (x, call) => { let y = String(x).replace(/^\([^)]*\)\s*/, ""); for (const c of [call, "{call}"]) if (c) y = y.split(c).join("").trim(); y = y.replace(/^[,!.\s]+/, "").replace(/^(?:어|야|오|아)[,.!]?\s+/, "").replace(/^[,!.\s]+/, ""); return WANT.test(y) || (/\?/.test(y) && !HI.test(y.replace(/\s+\?/, "?"))); };
export const isAsk = (t, call) => sentOf(t).some((x) => askSent(x, call));
// 질문을 뗀 앞부분("지우 씨, 또 보네요."). 남는 말이 없으면 빈칸
export const beforeAsk = (t) => { const L = sentOf(t), i = L.findIndex((x) => askSent(x)); const o = (i < 0 ? L : L.slice(0, i)).join(" "); return o.replace(/\{call\}/g, "").replace(/[^가-힣]/g, "").length >= 4 ? o : ""; };
const stateOf = (L) => { const a = (L || []).filter((t) => !isAsk(t)); return a.length ? a : (L || []).map(beforeAsk).filter(Boolean); }; // 질문이 아닌 줄(없으면 질문을 뗀 인사만)
const JON = /(?:요|니다|죠|세요)(?=[.?!~…,"'\s]|$)|니까(?=[.?!~…"']|$)/; export const isJon = (t) => JON.test(String(t || "")); // 존댓말인가
// 성격별 몸짓 한 줄(data/talk_manner.json). 온라인 칸은 답장 모양으로
export function manner(r, c, q, online) {
  const P = c?.personality || [], G = MAN.groups || {}, ks = Object.keys(G).filter((k) => (G[k].p || []).some((w) => P.includes(w))), g = G[ks.length ? r.pick(ks) : MAN.def] || null, L = g?.[(online ? "on" : "q") + q];
  return L?.length ? r.pick(L) : "";
}
const mixMan = (re, man, r) => { const m = /^("[^"]*")(?:\s+(\S[\s\S]*))?$/.exec(re); if (!man || !m) return re; if (m[2] && /"/.test(m[2])) return re; return m[2] && !r.chance(0.6) ? re : `${m[1]} ${man}`; }; // 이미 몸짓이 있으면 덧붙이지 않고 바꾼다(열에 여섯). 뒤에 말이 더 있으면(따옴표) 그대로 둔다
export function keyOf(s, sp, D, id, CH) { if (!sp) return null; if (D.SPOTS[sp]?.loc === "office") return "office"; if (sp === "kids" && !(s.fam?.kids || []).length) return null; if (id && CH && !who(CH[id], sp)) return null; /* 12-14 */ if (sp === "parents" && !((s.fam?.parents ?? 100) > 0)) return null; return has(sp) ? sp : null; } // 12-13 QA: 키즈카페 대사는 부모 전제 · 본가는 부모님이 계셔야

export function relKind(s, id, X) {
  const c = X.CHAR[id], x = s.rel[id] || {}, d = X.charAge(s, c) - X.ageNow(s);
  if (x.lover || x.spouse) return "lover";
  if (/동기/.test(c.job || "") && Math.abs(d) <= 1) return "pal";
  if (!!c.rank || X.FIT.isCoWorker(id)) { if (X.CT.sameCo(s, id)) return "co"; if (X.CT.everMate(s, id)) return "exco"; } // 12-13 QA: 같이 다닌 적 없는 회사 사람은 그냥 아는 사람

  if (c.senior && d >= 0) return "mentor"; // 12-14 나보다 어린 선배형 인물(c014·c047)은 선배 말투를 쓰지 않는다
  if (Math.abs(d) <= 1 && (x.aff || 0) >= 45) return "pal";
  return "plain";
}
function callOf(s, id, kind, key, X) {
  const c = X.CHAR[id], x = s.rel[id] || {}, g = given(s), d = X.charAge(s, c) - X.ageNow(s);
  if (kind === "lover" && X.jonOf?.(id)) return `${g} 씨`; // 12-21 사귀어도 존댓말을 쓰는 사람
  if (kind === "pal" || kind === "lover") return voc(g);
  if (kind === "co" || kind === "exco") return c.rank === "junior" ? "선배" : X.callName(s, c); // 12-13 QA: 후배는 역할 대사처럼 '선배'
  if (d <= -8) return (x.aff || 0) >= 45 ? (c.gender === "F" ? (s.me.gender === "F" ? "언니" : "오빠") : (s.me.gender === "F" ? "누나" : "형")) : "선배님";
  return key.startsWith("hb_") ? `${g} 님` : `${g} 씨`;
}
const fill = (t, m) => String(m.fork ? m.fork(t) : t || "").replace(/\{call\}/g, m.call).replace(/\{name\}/g, m.name).replace(/\{rank\}/g, m.rank).replace(/\{place\}/g, m.place);
const hookL = (k, ban, r) => { const H = PT.hooks?.[k]; const L = H && (ban ? H.b || H.y : H.y); return L?.length ? r.pick(L) : ""; };

// 끼울 고리: 내 상황(가장 센 것 하나) + 그 사람 상황·나이(하나)
function hooksOf(s, r, id, kind, key, X) {
  const c = X.CHAR[id], hobby = key.startsWith("hb_"), hid = hobby ? key.slice(3) : null, quit = s.co.quit || s.co.fired, me = [], th = [];
  if (kind !== "lover") {
    if (hobby && s.hb?.cnt) { const lv = X.SJ.hbLv(s, hid); if (lv >= X.SJ.HB_KNOWALL) me.push("me_hbHead"); else if (lv >= X.SJ.HB_LEAD) me.push("me_hbStaff"); else if ((s.hb.cnt[hid] || 0) <= 1) me.push("me_hbNew"); }
    if (quit && kind === "exco") me.push((s.sj.active || []).length ? "me_boss" : "me_quit");
    if (!quit && (s.co.rank || 0) >= 1 && (s.co.yrsRank || 0) < 1 && (kind === "co" || kind === "exco" || kind === "pal")) me.push("me_promo");
    if ((s.ins?.f || 0) >= 10000) me.push("me_igBig");
    if (kind !== "co" && !quit && (s.sj.active || []).length) me.push("me_sj");
    if (s.fam?.marriedT != null && s.t - s.fam.marriedT < 12) me.push("me_newlywed");
    if ((s.fam?.kids || []).some((k) => s.t - k.born < 24)) me.push("me_baby");
    if (Object.entries(s.rel).some(([k, y]) => y.lover && k !== id)) me.push("me_lover");
  }
  
  if (kind === "exco") th.push(quit ? "th_leftMe" : "th_oldCo");
  if (hobby && (s.hb.cnt[hid] || 0) <= 3 && hashN(id + hid) % 3 === 0) th.push("th_regular");
  const d = Math.abs(X.charAge(s, c) - X.ageNow(s)); if (d === 12 && s.t - (s.rel[id]?.met ?? s.t) >= 1 && r.chance(0.3)) th.push("age_tti"); // 12-14 처음 만난 날엔 띠 얘기를 안 한다
  const out = [];
  if (me.length && r.chance(0.7)) out.push(me[0]);
  if (th.length && r.chance(out.length ? 0.35 : 0.6)) out.push(th[0]);
  return out;
}

// 장소 대사 장면. 대사가 없는 장소면 null(예전 대사로)
export function scene(s, r, id, key, X) {
  const P = PT.places?.[key], c = X.CHAR[id], x = s.rel[id]; if (!P || !c || !x) return null;
  if (X.D.PT_QA_ON) return sceneQ(s, r, id, key, X); // 12-16
  const kind0 = relKind(s, id, X), seen = (x.pa || {})[key] || 0, kind = kind0 === "co" && !seen ? "co1" : kind0;
  const d = X.charAge(s, c) - X.ageNow(s), theyBan = (kind === "lover" && !X.jonOf?.(id)) || kind === "pal", meBan = theyBan || kind === "lover" || (kind === "plain" && d <= -3 && (x.aff || 0) >= 45);
  const m = { call: callOf(s, id, kind0, key, X), name: c.name, rank: X.D.RANKS[s.co.rank || 0]?.n || "", place: P.n, fork: (t) => X.FIT.fork(s, String(t || "")) };
  const working = !(s.co.quit || s.co.fired), work = working && kind0 === "co" && !ONLINE.has(key) && WORKY.test((c.personality || []).join(" ")); // 12-14 온라인 칸(앱·단톡·마켓)에선 일 좋아하는 동료 몸짓 대사를 안 쓴다 // 12-13 QA: 일 얘기는 지금 동료에게만
  const openL = (kind === "lover" && X.jonOf?.(id) && P.open?.lover_p) || P.open?.[kind] || P.open?.plain || []; // 12-21 사귀어도 존댓말인 연인
  const wlh = WL.hello(s, id); let open = wlh && r.chance(0.6) ? wlh : work && PT.workFan?.open?.length && r.chance(0.4) ? r.pick(PT.workFan.open) : openL.length ? r.pick(openL) : ""; // 12-21 QA: 장소 말 걸기에도 결혼한 뒤 인사
  const life = X.HL.isAway?.(s, id) ? "" : X.HL.cur(s, id, "hello"); // 12-13 QA: 히로인 근황(그 사람 말투)은 덧붙이지 않고 첫마디를 그것으로
  const hks = life ? [] : hooksOf(s, r, id, kind0, key, X), hk = hks.map((h) => hookL(h, theyBan, r)).filter(Boolean);
  if (life) open = life; else if (hks.includes("me_hbNew")) open = ""; // 새내기 고리는 단골용 첫마디와 안 맞는다
  open = [open, ...hk].filter(Boolean).map((t) => fill(t, m)).join(" ");
  const fit = (o, q) => ({ t: fill(meBan ? o.tb || o.t : o.t, m), re: fill(theyBan ? o.rb || o.re : o.re, m), q });
  const good = P.good || [], mid = P.mid || [], bad = P.bad || [], wb = bad.filter((o) => o.k === "work"), nb = bad.filter((o) => o.k !== "work");
  if (!good.length || !mid.length || !bad.length) return null;
  let opts;
  const badL = working ? bad : nb.length ? nb : bad; // 회사를 나왔으면 회사 얘기 보기는 안 쓴다
  if (work && wb.length) { const w = fit(r.pick(wb), 2); const fr = PT.workFan?.[theyBan ? "rb" : "re"]; if (fr?.length) w.re = fill(r.pick(fr), m); opts = [w, fit(r.pick(mid), 1), fit(r.pick(nb.length ? nb : bad), 0)]; }
  else opts = [fit(r.pick(good), 2), fit(r.pick(mid), 1), fit(r.pick(badL), 0)];
  // 좋아하는 것 이야기(예전 말 걸기의 재미)도 가끔 무난한 보기 자리에 — 연애 쪽 '좋아하는 것 알아내기'가 끊기지 않게
  if (!theyBan && kind0 !== "lover" && c.likes?.length && r.chance(0.3)) { const lk = r.pick(c.likes); const L = X.TRE.like; opts[1] = { t: meBan ? `"${lk} 좋아해? 나도 요즘 관심 생겼어."` : `"${lk} 좋아하세요? 저도 요즘 관심 생겼어요."`, re: `${String(L?.length ? r.pick(L) : `"어, 그거 진짜 좋아하는데! 어떻게 알았어요?"`).replace(/\{lk\}/g, lk).replace(/\{n\}/g, c.name)}${/^(app|chat|market)$/.test(key) ? "" : " 눈이 반짝였다."}`, q: 2, lk }; }
  const order = opts.map((o) => [o, r.range(0, 1)]).sort((a, b) => a[1] - b[1]).map((z) => z[0]);
  const base = 3 + s.st.charm / 25;
  x.pa = { ...(x.pa || {}), [key]: seen + 1 }; x.pl = key; x.plT = s.t; if (!x.pm) x.pm = key; // 만난 곳 기록(인물 창 '만난 곳'·회사에서 다시 볼 때)
  return { kind: "event", who: id, expr: x.aff >= 45 ? "smile" : "neutral", tag: "대화", title: `${c.name}에게 말 걸기`, pt: key, onChoose: "talk_pick",
    text: `${open ? `{${id}}"${open}" ` : ""}무슨 얘기를 할까? (어디서 만났는지 떠올려 보세요)`, tq: order.map((o) => o.q),
    choices: order.map((o) => ({ t: o.t, eff: { aff: o.q === 2 ? Math.round(base + 4) : o.q === 1 ? Math.round(base) : -1, mental: o.q === 2 ? 2 : 0 }, text: o.re, ...(o.lk && X.D.LOVE_TENSION_ON ? { lvLearn: ["l", o.lk] } : {}) })) };
}
// 12-16 질문·대답이 맞는 장소 장면: 그 사람이 물으면(장소 질문 PLACE_QA · 상황 고리 질문 HOOK_QA) 보기 셋 = 성격 말투의 대답(좋음) · 다른 말투(무난, 성격이 둘이면 둘째 성격) · 비껴간 말(나쁨).
//   묻지 않으면 질문이 아닌 첫마디만 쓰고 예전처럼 내가 이야기를 꺼낸다. 반응 = 대답에 이어지는 한마디 + 성격별 몸짓. 한 장면에 질문은 하나만.
const okQ = (o, ban) => !!(o && (ban ? o.qb || o.q : o.q) && STY.every((k) => o.a?.[k]?.t && o.a[k].re) && o.a?.off?.t);
function pickQ(L, rec, r) { // 최근에 물은 것은 뺀다. 다 물었으면 가장 오래된 것(바로 앞 것만 남았으면 안 묻는다)
  const a = L.filter((o) => !rec.includes(o.id)); if (a.length) return r.pick(a);
  const b = L.slice().sort((p, q) => rec.indexOf(p.id) - rec.indexOf(q.id))[0]; return b && rec[rec.length - 1] !== b.id ? b : null;
}
const WORKQ = /회사|업무|회의|야근|보고서|팀장/, AGAIN = /지난번|지난주|저번|지난달|또 |이번에도|오늘도|늘 |평소|그때|도 (?:나)?왔/;
function sceneQ(s, r, id, key, X) {
  const P = PT.places[key], c = X.CHAR[id], x = s.rel[id], on = ONLINE.has(key);
  const kind0 = relKind(s, id, X), seen = (x.pa || {})[key] || 0, kind = kind0 === "co" && !seen ? "co1" : kind0;
  const d = X.charAge(s, c) - X.ageNow(s), theyBan = (kind === "lover" && !X.jonOf?.(id)) || kind === "pal", meBan = theyBan || kind === "lover" || (kind === "plain" && d <= -3 && (x.aff || 0) >= 45);
  const m = { call: callOf(s, id, kind0, key, X), name: c.name, rank: X.D.RANKS[s.co.rank || 0]?.n || "", place: P.n, fork: (t) => X.FIT.fork(s, String(t || "")) };
  const working = !(s.co.quit || s.co.fired), work = working && kind0 === "co" && !on && WORKY.test((c.personality || []).join(" "));
  const good = P.good || [], mid = P.mid || [], bad = P.bad || [], wb = bad.filter((o) => o.k === "work"), nb = bad.filter((o) => o.k !== "work");
  if (!good.length || !mid.length || !bad.length) return null;
  const rec = x.pq || [], sty = X.styleOf(c);
  const life0 = X.HL.isAway?.(s, id) ? "" : X.HL.cur(s, id, "hello"), life = life0 && r.chance(0.45) ? (isAsk(life0) ? beforeAsk(life0) : life0) : ""; // 히로인 근황은 절반 못 되게(늘 그 줄만 나오면 장소 질문이 안 나온다)
  const hks = life ? [] : hooksOf(s, r, id, kind0, key, X), newbie = hks.includes("me_hbNew");
  let qa = null, pre = "";
  for (const h of hks) { // 상황 고리: 질문이면 고리 전용 대답이 있을 때만, 아니면 첫마디 앞에 한 줄
    const L = (HQA[h] || []).filter((o) => okQ(o, theyBan) && !rec.includes(o.id) && (!o.rel || o.rel.includes(kind)));
    if (!qa && !pre && L.length && r.chance(0.6)) { qa = r.pick(L); continue; }
    const H = PT.hooks?.[h], S = ((theyBan ? H?.b || H?.y : H?.y) || []).filter((t) => !isAsk(t)); if (!pre && !qa && S.length) pre = r.pick(S);
  }
  if (!qa && !life && r.chance(0.85)) {
    let L = (PQA[key] || []).filter((o) => okQ(o, theyBan) && (!o.rel || o.rel.includes(kind)) && !((newbie || !seen) && AGAIN.test(theyBan ? o.qb || o.q : o.q)));
    if (work || !working) { const n = L.filter((o) => !WORKQ.test(o.a.off.t)); if (n.length > 1) L = n; } // 일 좋아하는 동료에게는 회사 얘기가 식은 말이 아니고, 회사를 나왔으면 회사 얘기가 안 맞는다
    qa = pickQ(L, rec, r);
  }
  const fit = (o, q, ban = theyBan) => ({ t: fill(meBan ? o.tb || o.t : o.t, m), re: fill(ban ? o.rb || o.re : o.re, m), q });
  const add = (re, q) => mixMan(re, manner(r, c, q, on), r); /* 몸짓은 한 줄만: re 에 몸짓이 이미 있으면 바꾸거나 그대로 */
  let open, opts;
  if (qa) {
    let q = String((theyBan ? qa.qb || qa.q : qa.q) || ""); const CL = /^(\([^)]*\)\s*)?\{call\}(?=[,!.\s])[,!.]?\s*/; /* 12-16 QA: {call}도·{call}? 로 시작하면 옮기지 않는다 */
    open = pre && CL.test(q) ? `${/\{call\}/.test(pre) ? pre : `{call}, ${pre}`} ${q.replace(CL, "$1")}` : [pre, q].filter(Boolean).join(" "); // 부르는 말은 한 번만
    const sub = sty.sub && sty.sub !== sty.fit ? sty.sub : r.pick(STY.filter((k) => k !== sty.fit));
    opts = [[sty.fit, 2], [sub, 1], ["off", 0]].map(([k, q2]) => { const o = fit(qa.a[k], q2); o.re = add(o.re, q2); o.k = k; return o; });
    x.pq = [...rec, qa.id].slice(-QA_MEM);
  } else {
    const S = stateOf((kind === "lover" && X.jonOf?.(id) && P.open?.lover_p) || P.open?.[kind] || P.open?.plain), W = (PT.workFan?.open || []).filter((t) => !isAsk(t));
    open = life || [pre, newbie ? "" : work && W.length && r.chance(0.4) ? r.pick(W) : S.length ? r.pick(S) : ""].reverse().filter(Boolean).join(" ");
    const ban = life ? !isJon(life) : theyBan, badL = working ? bad : nb.length ? nb : bad, g = (o, q) => { const z = fit(o, q, ban); z.re = mixMan(z.re, manner(r, c, q, on), r); return z; };
    if (work && wb.length) { const w = fit(r.pick(wb), 2, ban), fr = PT.workFan?.[ban ? "rb" : "re"]; if (fr?.length) w.re = fill(r.pick(fr), m); opts = [w, g(r.pick(mid), 1), g(r.pick(nb.length ? nb : bad), 0)]; }
    else opts = [g(r.pick(good), 2), g(r.pick(mid), 1), g(r.pick(badL), 0)];
    if (!ban && kind0 !== "lover" && c.likes?.length && r.chance(0.6)) { const lk = r.pick(c.likes), L = X.TRE.like; opts[1] = { t: meBan ? `"${lk} 좋아해? 나도 요즘 관심 생겼어."` : `"${lk} 좋아하세요? 저도 요즘 관심 생겼어요."`, re: add(String(L?.length ? r.pick(L) : `"어, 그거 진짜 좋아하는데! 어떻게 알았어요?"`).replace(/\{lk\}/g, lk).replace(/\{n\}/g, c.name), 2), q: 2, lk }; } // 질문 장면에는 안 나오므로 나올 때 조금 더 자주(0.3 → 0.6)
  }
  open = fill(open, m);
  const order = opts.map((o) => [o, r.range(0, 1)]).sort((a, b) => a[1] - b[1]).map((z) => z[0]), base = 3 + s.st.charm / 25;
  x.pa = { ...(x.pa || {}), [key]: seen + 1 }; x.pl = key; x.plT = s.t; if (!x.pm) x.pm = key;
  return { kind: "event", who: id, expr: x.aff >= 45 ? "smile" : "neutral", tag: "대화", title: `${c.name}에게 말 걸기`, pt: key, onChoose: "talk_pick", ...(qa ? { qa: qa.id, qk: order.map((o) => o.k) } : {}), /* qk: 보기마다 말투(시험·QA용) */
    text: `${open ? `{${id}}"${open}" ` : ""}${qa ? "뭐라고 답할까? (어떤 사람인지 떠올려 보세요)" : "무슨 얘기를 할까? (어디서 만났는지 떠올려 보세요)"}`, tq: order.map((o) => o.q),
    choices: order.map((o) => ({ t: o.t, eff: { aff: o.q === 2 ? Math.round(base + 4) : o.q === 1 ? Math.round(base) : -1, mental: o.q === 2 ? 2 : 0 }, text: o.re, ...(o.lk && X.D.LOVE_TENSION_ON ? { lvLearn: ["l", o.lk] } : {}) })) };
}
// 회사 안에서: 밖에서 만난 적이 있으면(6달 안) 그 장소 이야기로 말을 건다
export function backOpen(s, r, id, X) {
  const x = s.rel[id]; if (!x?.pl || s.t - (x.plT ?? -99) > 6 || !r.chance(0.4)) return null;
  let L = PT.places?.[x.pl]?.back; if (X.D.PT_QA_ON) L = (L || []).filter((t) => !isAsk(t)); if (!L?.length) return null; // 12-16 회사 대사의 보기는 이 줄에 답하지 않으므로 묻지 않는 줄만
  return fill(r.pick(L), { call: X.callName(s, X.CHAR[id]), name: X.CHAR[id].name, rank: "", place: PT.places[x.pl].n });
}
