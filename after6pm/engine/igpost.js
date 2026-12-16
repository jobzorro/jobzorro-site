// 12-09 인별 게시물: 그림(web/img/ig) + 조합형 글(data/insta_posts.json → gen IG_POSTS).
// 올릴 때 pick() 이 피드 칸에 번호만 남긴다: p 사진 · c 글 씨앗 · tn 그때의 톤 · x 양념(없으면 칸 없음).
// 글·숫자·댓글은 view() 가 그 번호에서 다시 만든다(저장에 글 전체를 넣지 않는다).
// 고르는 난수는 엔진 난수(r)를 쓰지 않고 hashStr(판 씨앗 + ":ig:" + 달 + 번호) 만 쓴다 → 봇 숫자가 흔들리지 않는다.
import * as GEN from "../gen/data.js";
import { hashStr as fnv } from "./rng.js";
// FNV 값의 아래 자리가 고르지 않아(같은 댓글이 자꾸 뽑힘) 한 번 더 섞는다(murmur3 마무리)
const hashStr = (str) => { let h = fnv(str); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };

const DATA = () => GEN.IG_POSTS || null;
export const ON = () => !!(GEN.IG_POSTS && GEN.IG_POSTS.subj);
// 예전 피드 칸(그림 번호 없음)의 주제 아이콘 → 주제(insta.js TOPICS 의 ic 와 같다)
const IC_TOPIC = { "☀": "daily", "💪": "fit", "🍜": "food", "🛋": "space", "💼": "career", "✈": "travel", "🐾": "pet", "👗": "fashion" };
const pickOf = (L, h) => (L && L.length ? L[h % L.length] : null);
const isReel = (p) => String(p || "").startsWith("reel_"); // 12-10 릴스 첫 장면 그림(reel_<주제>_<n>)
const topicOf = (p) => String(p || "").replace(/^reel_/, "").split("_")[0];
const numOf = (p) => +String(p || "").replace(/^reel_/, "").split("_")[1] || 0;
const company = (s) => !(s.co?.quit || s.co?.fired);

// 12-10 대표 "연애 컷으로 해줘": 연인·배우자 글에 그 사람의 연애 개인 컷(img/lv/<id>_<컷>.webp, 1인칭)을 띄운다
const LV_IG = { lover: ["date", "night"], spouse: ["date", "night", "wed"] };
function lvPick(s, x, t, h, recentLv) {
  if (!LV_IG[x]) return null;
  const rel = s.rel || {}, id = x === "spouse" ? s.fam?.spouse : Object.keys(rel).filter((k) => rel[k]?.lover).sort((a, b) => (rel[b].aff || 0) - (rel[a].aff || 0))[0];
  const have = (GEN.LV_CUTS || {})[id]; if (!id || !Array.isArray(have)) return null;
  const ks = [...LV_IG[x]]; if (x === "spouse") { if ((s.fam?.kids || []).length) ks.push("kid"); if (ageAt(s, t) >= 46) ks.push("end50"); }
  let c = ks.filter((k) => have.includes(k)).map((k) => `${id}_${k}`); if (!c.length) return null;
  const fresh = c.filter((q) => !recentLv.has(q)); if (fresh.length) c = fresh;
  return c[h("lk") % c.length];
}
export const demoLvId = () => Object.keys(GEN.LV_CUTS || {}).find((id) => ["date", "wed"].every((k) => (GEN.LV_CUTS[id] || []).includes(k))) || null; // 시험 주소 _lv
const lvOk = (lv) => { if (!lv) return false; const i = lv.lastIndexOf("_"), id = lv.slice(0, i), k = lv.slice(i + 1); return ((GEN.LV_CUTS || {})[id] || []).includes(k); };

// 12-11 대표 "인별 셀카 추가, 여러모로, 전신샷 같은 것도": 얼굴 공개 컨셉이면 내 사진(img/me/<얼굴>_<종류>.webp)이 가끔 섞인다.
// 종류 sf 얼굴 셀카 · mirror 거울 전신 · ootd 길거리 전신 · travel 여행지 전신 · gym 운동 뒤 · desk 퇴근 후 책상. 주제에 맞는 종류만, 그림은 29세 무렵이라 41세까지만
const ME_K = { daily: ["sf", "mirror", "ootd"], fit: ["gym", "mirror", "sf"], food: ["sf", "desk"], space: ["mirror", "sf", "desk"], career: ["desk", "sf", "mirror"], travel: ["travel", "ootd", "sf"], pet: ["sf", "ootd"], fashion: ["ootd", "mirror", "sf"] };
const ME = { rate: 30, age: 41 };
function mePick(s, tp, t, h, recentMe) {
  const av = s.me?.avatar, have = (GEN.ME_PICS || {})[av]; if (!av || !Array.isArray(have) || ageAt(s, t) > ME.age) return null;
  const c = (ME_K[tp] || ["sf"]).filter((k) => have.includes(k)).map((k) => `${av}_${k}`).filter((q) => !recentMe.has(q)); // 가까운 8칸에 쓴 내 사진은 다시 안 쓴다
  return c.length ? c[h("mk") % c.length] : null;
}
const meOk = (me) => { if (!me) return false; const i = me.lastIndexOf("_"); return ((GEN.ME_PICS || {})[me.slice(0, i)] || []).includes(me.slice(i + 1)); };
export const demoMe = (s) => { const av = s.me?.avatar, have = (GEN.ME_PICS || {})[av] || []; return have.map((k) => `${av}_${k}`); }; // 시험 주소 _me
function okPic(D, s, p) { const m = D.pics?.[p]; if (!m) return false; return !m.g || m.g === (s.me?.gender === "M" ? "M" : "F"); }
function subjPics(D, tp) { const out = []; for (const x of D.subj[tp] || []) for (const n of x.p || []) { const k = `${tp}_${n}`; if (!out.includes(k)) out.push(k); } return out; }
// 12-10 릴스·브이로그 칸 첫 장면 후보: 그 주제의 reel_<주제>_<n>(그림 파일이 있는 것만, 번호 순)
function reelPics(D, tp) { const pre = `reel_${tp}_`; return Object.keys(D.pics || {}).filter((k) => k.startsWith(pre)).sort((a, b) => numOf(a) - numOf(b)); }
// 양념 후보: 다른 투잡 · 연인·배우자·아이 · 회사 다니는 판의 출근길·야근
function garCands(D, s, tp) {
  const G = D.gar || {}, fit = (k) => G[k] && (G[k].tp.includes("*") || G[k].tp.includes(tp)), out = [];
  for (const j of s.sj?.active || []) if (j !== "insta" && fit(j)) out.push(j);
  const rel = Object.values(s.rel || {});
  if (s.fam?.spouse) { if (fit("spouse")) out.push("spouse"); } else if (rel.some((x) => x.lover) && fit("lover")) out.push("lover");
  if ((s.fam?.kids || []).length && fit("kid")) out.push("kid");
  if (company(s)) { if (fit("commute")) out.push("commute"); if (fit("ot")) out.push("ot"); }
  return out;
}

// 12-13 자랑 글: 자랑거리(item:<물건> · beauty:<종류> · drink_fancy · date · trip)를 3달 동안 적어 둔다. 자랑 사진(brag) 중 src 가 맞는 것이 있을 때만
const BRAG = { keep: 3, rate: 75, rich: 3000, flex: 8 }; // keep 달 · rate 적어 둔 게 있을 때 자랑 글이 될 확률(%) · 현금 rich(만 원) 넘으면 맛집 플렉스 글 flex%
// 12-13 바로 올리기(꾸미기·취미·한잔): 그 자랑거리의 사진 하나(없으면 null). 최근 8칸에 쓴 사진은 피한다
export function bragOf(s, I, src) { const D = DATA(); if (!D?.brag) return null; const recent = new Set((I.feed || []).slice(0, 8).map((f) => f.p).filter(Boolean)); let c = D.brag.filter((b) => (b.src || []).includes(src) && okPic(D, s, b.p)); if (!c.length) return null; const c2 = c.filter((b) => !recent.has(b.p)); if (c2.length) c = c2; const h = (x) => fnv(`${I.seed}:up:${s.t}:${(I.feed || []).length}:${x}`); return { p: c[h("p") % c.length].p, c: h("c") % 100000, tn: I.cc?.tone, bg: 1 }; }
export const hasBrag = (src) => !!DATA()?.brag?.some((b) => (b.src || []).includes(src));
export const bragPic = (s, src, salt = 0) => { const D = DATA(); const c = (D?.brag || []).filter((b) => (b.src || []).includes(src) && okPic(D, s, b.p)); return c.length ? c[(fnv(`${s.seed}:pic:${src}:${s.t}:${salt}`) >>> 0) % c.length].p : null; };
// 12-15 아이템 자랑 한 칸: 자랑 사진 글(brag)이 있으면 그 글, 없으면 자랑 갈래 아무 사진 자리 + 아이템 갈래 글(itw·itg). it = 그림 이름(img/item/<it>.webp, 목록에 있을 때만 화면이 쓴다)
export function itemPost(s, I, src, key, name, grp) {
  const D = DATA(); if (!D?.brag?.length) return null; const own = bragOf(s, I, src); if (own) return { ...own, it: key };
  const c = D.brag.filter((b) => okPic(D, s, b.p)); if (!c.length) return null; const h = (x) => fnv(`${I.seed}:it:${s.t}:${src}:${x}`);
  return { p: c[h("p") % c.length].p, c: h("c") % 100000, tn: I.cc?.tone, bg: 1, it: key, itw: name, itg: grp };
}
export const itemCan = (src, key) => !!(GEN.ITEM_IMG || []).includes(key) || hasBrag(src); // 올릴 사진이 있나(아이템 그림 또는 자랑 사진)
export function note(I, t, src) { const D = DATA(); if (!D?.brag?.some((b) => (b.src || []).includes(src))) return; const q = (I.bq = (I.bq || []).filter((b) => t - b.t <= BRAG.keep && b.k !== src)); q.push({ k: src, t }); if (q.length > 4) q.shift(); }
function bragPick(D, s, I, h, recent) {
  const q = (I.bq || []).filter((b) => s.t - b.t <= BRAG.keep), ok = (src) => (D.brag || []).filter((b) => (b.src || []).includes(src) && okPic(D, s, b.p) && !recent.has(b.p));
  if (q.length && h("bq") % 100 < BRAG.rate) { const nt = q[q.length - 1], c = ok(nt.k); I.bq = q.filter((b) => b !== nt); if (c.length) return c[h("bg") % c.length]; }
  if ((s.cash || 0) >= BRAG.rich && h("fx") % 100 < BRAG.flex) { const c = ok("food"); if (c.length) return c[h("bg") % c.length]; }
  return null;
}
// 올릴 때: 피드 칸에 붙일 번호. 가까운 8칸과 같은 사진은 피한다
export function pick(s, I, k, fmtK, hid, brand) {
  const D = DATA(); if (!D || !I?.cc) return null;
  const n = (I.posts || 0) + (I.reels || 0) + (I.dealsDone || 0);
  const base = `${I.seed}:ig:${s.t}:${n}:${(I.feed || []).length}`, h = (x) => hashStr(base + ":" + x);
  const recent = new Set((I.feed || []).slice(0, 8).map((f) => f.p).filter(Boolean));
  let pool, tp = I.cc.topic, x = "", forced = null;
  if (k === "on" && !hid && fmtK !== "reels" && fmtK !== "vlog") { const bg = bragPick(D, s, I, h, recent); if (bg) return { p: bg.p, c: h("c") % 100000, tn: I.cc.tone, bg: 1 }; } // 12-13 자랑 글
  if (k === "ad" || hid) { const AB = brand ? (D.ad || []).filter((a) => a.brand === brand) : []; pool = (AB.length ? AB : (D.ad || []).filter((a) => !a.brand).length ? (D.ad || []).filter((a) => !a.brand) : D.ad || []).map((a) => a.p); } // 12-13 대표 "협찬 컨셉에 따라 2~3개씩": 그 브랜드 사진(없으면 브랜드 없는 사진)
  else if (k === "off") pool = (D.off || []).map((o) => o.p);
  else {
    if (k === "drift") tp = pickOf(D.driftNb?.[I.cc.topic], h("nb")) || tp;
    pool = subjPics(D, tp);
    const gc = garCands(D, s, tp);
    if (gc.length && h("gx") % 100 < 30) { x = gc[h("gp") % gc.length]; const gp = D.gar[x]?.p; if (gp && okPic(D, s, gp)) { if (recent.has(gp)) x = ""; else forced = gp; } }
  }
  pool = pool.filter((p) => okPic(D, s, p)); if (!pool.length) return null;
  let cand = pool.filter((p) => !recent.has(p));
  // 12-10 릴스·브이로그 칸은 릴스 첫 장면에서 먼저 고른다(가까운 8칸에 없는 것). 그 주제에 없거나 다 썼으면 예전처럼 일반 사진
  if ((fmtK === "reels" || fmtK === "vlog") && k !== "ad" && k !== "off" && !hid) { const rc = reelPics(D, tp).filter((p) => okPic(D, s, p) && !recent.has(p)); if (rc.length) cand = rc; }
  if (!cand.length) cand = pool;
  const out = { p: forced || cand[h("p") % cand.length], c: h("c") % 100000, tn: I.cc.tone };
  if (x) out.x = x;
  if (I.cc.face === "face" && k !== "ad" && k !== "off" && k !== "drift" && !hid && fmtK !== "reels" && fmtK !== "vlog" && h("me") % 100 < ME.rate) { // 12-11 내 사진
    const me = mePick(s, tp, s.t, h, new Set((I.feed || []).slice(0, 8).map((f) => f.me).filter(Boolean))); if (me) { out.me = me; delete out.x; x = ""; }
  }
  if (x && LV_IG[x] && h("lv") % 100 < 75) { const lv = lvPick(s, x, s.t, h, new Set((I.feed || []).slice(0, 8).map((f) => f.lv).filter(Boolean))); if (lv) out.lv = lv; } // 12-10 연애 컷
  return out;
}

// 예전 저장의 칸(p 없음)은 그 자리에서 결정적으로 채운다(저장은 고치지 않는다)
function fill(D, s, I, f, idx, tones) {
  if (f.p && D.pics?.[f.p]) return f;
  const c = hashStr(`${I.seed}:old:${f.t}:${f.g}:${f.k}:${f.fmt}:${f.col}:${f.hit ? 1 : 0}`) % 100000; // 칸 자리(idx)는 새 글이 쌓이면 바뀌므로 쓰지 않는다
  let tn = f.tn; if (!tn && tones) for (const [k, T] of Object.entries(tones)) if (T.col.some((x) => String(f.col || "").startsWith(x))) { tn = k; break; }
  tn = tn || I.cc?.tone || "film";
  let pool;
  if (f.k === "ad" || f.hid) pool = (D.ad || []).map((a) => a.p);
  else if (f.k === "off") pool = (D.off || []).map((o) => o.p);
  else pool = subjPics(D, IC_TOPIC[f.ic] || I.cc?.topic || "daily");
  pool = pool.filter((p) => okPic(D, s, p));
  return { ...f, p: pool[c % pool.length] || "daily_1", c, tn };
}

const fmtN = (n) => (n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + "만" : Math.round(n).toLocaleString());
const sub = (t, v) => String(t || "").replace(/\{w\}/g, v.w || "").replace(/\{k\}/g, v.k || v.w || "");

// 보여 줄 때: { src, filt, cap[], tags[], likes, cmts, saves, views, dur, best[{u,t,me}], first, res }
export function view(s, I, f, idx = 0, opt = {}) {
  const D = DATA(); if (!D || !f) return null;
  const v = fill(D, s, I, f, idx, opt.tones), R = (t) => hashStr(v.c + ":" + v.p + ":" + t); // 사진까지 섞는다(같은 씨앗이라도 사진이 다르면 숫자·댓글이 갈린다)
  const tn = D.tone[v.tn] ? v.tn : "film", T = D.tone[tn], tp = topicOf(v.p), num = numOf(v.p);
  const isAd = v.k === "ad" && !v.hid, isHid = !!v.hid, isOff = v.k === "off" && !isHid;
  const gender = s.me?.gender === "M" ? "M" : "F";
  let cap = [], tags = [], subj = null, acc = "", typoW = "";
  if (isAd || isHid) {
    const A = (D.ad || []).find((a) => a.p === v.p) || D.ad[0];
    const L = tn === "bmov" ? A.b : A.l;
    if (isAd) cap = [(D.adHead?.[tn] || "#광고 ") + pickOf(L, R("al")), pickOf(A.l, R("al2") + 1)];
    else cap = [pickOf(D.hid, R("hd")), pickOf(A.l, R("al"))];
    if (cap[0] === cap[1]) cap.pop();
    tags = isAd ? ["협찬", A.w.replace(/\s/g, "")] : ["일상", "추천", "요즘템"]; // 12-13 '광고' 대신 '협찬'
  } else if (isOff) {
    const O = (D.off || []).find((o) => o.p === v.p) || D.off[0];
    cap = tn === "black" ? [O.l[0]] : [...O.l];
    tags = ["일상", "기록"];
  } else {
    const RL = isReel(v.p) ? (D.reel?.[tp] || []).filter((x) => (x.r || []).includes(num)) : []; // 12-10 릴스 첫 장면은 그 장면 글(reel)에서
    const L = RL.length ? RL : tp === "brag" ? (D.brag || []).filter((x) => x.p === v.p) : (D.subj[tp] || []).filter((x) => (x.p || []).includes(num)); /* 12-13 자랑 글은 자랑 글에서 */
    subj = pickOf(L.length ? L : D.subj[tp], R("s")) || { w: "", k: "", l: [""], b: [""], t: [] };
    if (v.itw && v.itg && GEN.ITEM_BRAG?.[v.itg]) { const B = GEN.ITEM_BRAG[v.itg], w = (x) => String(x).split("{w}").join(v.itw); subj = { w: v.itw, k: v.itw, l: (B.l || [""]).map(w), b: (B.b || B.l || [""]).map(w), t: B.t || [] }; } // 12-15 아이템 자랑(자랑 사진 글이 없는 물건)
    const body = pickOf(tn === "bmov" ? subj.b : subj.l, R("l"));
    if (tn === "black") { cap = [sub(T.head[0], subj)]; const tl = pickOf(T.tail, R("tl")); if (tl) cap.push(tl); }
    else {
      cap = [sub(pickOf(T.head, R("hd")), subj), body];
      if (v.k === "drift") cap.unshift(pickOf(D.drift?.[tn], R("dr")));
      if (v.me && meOk(v.me) && D.meCap) { const k = v.me.slice(v.me.lastIndexOf("_") + 1); const co = company(s), okL = (L) => (L || []).filter((l) => co || !(D.meCap.coOnly || []).includes(l)); cap = [pickOf(okL(D.meCap[k]).length ? okL(D.meCap[k]) : okL(D.meCap.sf), R("mec"))]; /* 12-11 QA: 회사 나온 판엔 출근·야근·연차 줄을 뺀다 */ if (tn !== "black" && R("met") % 100 < 50) cap.push(pickOf(D.meCap.tail, R("mel"))); tags = [...(D.meCap.tags?.[k] || [])]; }
      else if (v.lv && lvOk(v.lv) && D.lvCap) { const k = v.lv.slice(v.lv.lastIndexOf("_") + 1), y = s.fam?.marriedT != null ? Math.floor((v.t - s.fam.marriedT) / 12) : 0, LC = (D.lvCap[k] || D.lvCap.date).filter((q) => !q.includes("{y}") || y >= 1); cap = [String(pickOf(LC, R("lvc"))).replace("{y}", String(y))]; if (tn !== "black" && R("lvt") % 100 < 45) cap.push(pickOf(D.lvCap.tail, R("lvl"))); tags = [...(D.lvCap.tags?.[k] || [])]; }
      else if (v.x && D.gar?.[v.x]) { const G = D.gar[v.x]; cap.push(pickOf(v.x === "spouse" && gender === "M" ? G.lm || G.l : G.l, R("gl"))); }
      else {
        const mo = monthAt(s, v.t), ss = mo === 1 ? "m1" : mo === 12 ? "m12" : mo <= 2 ? "winter" : mo <= 5 ? "spring" : mo <= 8 ? "summer" : mo <= 11 ? "fall" : "winter";
        if (R("sea") % 100 < 16) cap.push(pickOf(D.season?.[ss], R("sl")));
        else if (R("age") % 100 < 8) { const a = ageAt(s, v.t); cap.push(pickOf(D.age?.[a >= 40 ? "40" : a >= 30 ? "30" : "20"], R("agl"))); }
      }
      const tl = pickOf(T.tail, R("tl")); if (tl && R("lx") % 100 < (tn === "lux" ? 50 : 70)) cap.push(tl);
    }
    if (!(v.lv && lvOk(v.lv) && D.lvCap) && !(v.me && meOk(v.me) && D.meCap)) tags = [...(subj.t || [])];
  }
  // 가끔 일어나는 사고: 오타 · 새벽 감성 · 필터 깜빡(광고에는 없다)
  if (!isAd && !isHid) {
    const a = R("acc") % 100;
    if (a < 4) { for (const [from, to] of D.typo || []) { const i = cap.findIndex((l) => l && l.includes(from)); if (i >= 0) { cap[i] = cap[i].replace(from, to); typoW = to; acc = "typo"; break; } } }
    else if (a < 7 && !v.lv) { cap = [pickOf(D.dawn, R("dw"))]; acc = "dawn"; } // 12-10 연애 컷 사진엔 새벽 넋두리를 안 붙인다
    else if (a < 10) { cap.push(pickOf(D.nof, R("nf"))); acc = "nof"; }
  }
  cap = cap.filter(Boolean);
  // 해시태그: 소재 + 주제 묶음 + 톤. 블랙 1개 · 고급 2개 · 나머지 3~6개
  const isLv = !!(v.lv && lvOk(v.lv) && D.lvCap) || !!(v.me && meOk(v.me) && D.meCap); // 12-10 연애 컷 · 12-11 내 사진 글엔 주제(음식 등) 태그를 안 붙인다
  const pool = [...tags, ...((isAd || isHid || isLv) ? [] : D.tag?.[tp] || []), ...(T.tag || [])].filter((x, i, a) => x && a.indexOf(x) === i);
  const want = tn === "black" ? 1 : tn === "lux" ? 2 : 3 + (R("tn") % 4);
  const sorted = pool.map((x, i) => [x, i < 2 ? -1 : hashStr(v.c + x) % 1000]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  tags = acc === "dawn" ? [] : sorted.slice(0, want);
  // 숫자: 그 글의 실제 팔로워 증가(g)·터짐(hit)에서
  const u = (R("u") % 1000) / 1000, g = Math.max(0, f.g || 0);
  let likes = isAd || isHid ? Math.sqrt((I.f || 0) + 100) * 3 * (0.6 + 0.8 * u) : (g * 2.4 + 6) * (0.7 + 0.6 * u);
  if (f.hit) likes *= 1.6;
  if (tp === "brag") likes *= 1.25; // 12-13 자랑 글은 하트가 조금 더(화면 숫자만)
  likes = Math.max(1, Math.round(likes));
  const cmts = Math.round(likes * (f.hit ? 0.09 : 0.03 + 0.03 * u)) + (R("cm") % 3);
  const saves = Math.round(likes * (f.fmt === "info" ? 0.3 : 0.08) * (0.7 + 0.6 * u));
  const vid = f.fmt === "reels" || f.fmt === "vlog";
  const views = vid ? Math.round(likes * (8 + 6 * u)) : 0;
  const dur = f.fmt === "reels" ? `0:${String(15 + (R("d") % 45)).padStart(2, "0")}` : f.fmt === "vlog" ? `${3 + (R("d") % 10)}:${String(R("d2") % 60).padStart(2, "0")}` : "";
  const flop = !f.hit && !isAd && !isHid && likes < 45 && R("flp") % 100 < 55;
  // 베스트 댓글 1~2개
  const C = D.cmt || {}, best = [], nick = (i) => { let k = R("n" + i) % D.nick.length; while (best.some((b) => b.u === D.nick[k])) k = (k + 1) % D.nick.length; return D.nick[k]; };
  const add = (pool2, extra = {}) => { const t = pickOf(pool2, R("c" + best.length)); if (t && !best.some((b) => b.t === t)) best.push({ u: nick(best.length), t, ...extra }); };
  if (acc) add(C[acc]);
  if (f.hit) add(C.hit);
  else if (flop) { best.push({ me: 1, t: pickOf(C.flop, R("fl")).replace("{n}", String(vid ? views : likes * 3 + (R("fn") % 9))).replace("{l}", String(likes)) }); if (R("mom") % 3 === 0) best.push({ u: "엄마", t: pickOf(C.mom, R("mm")).replace("{child}", gender === "M" ? "아들" : "딸") }); }
  if (isAd) add(C.ad); else if (isHid) add(C.hid);
  if (v.me && meOk(v.me)) add(/_(mirror|ootd|travel)$/.test(v.me) ? [...(C.me || []), ...(C.meFull || [])] : C.me); // 12-11 내 사진엔 얼굴 댓글, 전신이면 착장 댓글도
  if (v.x === "lover" || v.x === "spouse") add(C.lover); else if (v.x === "kid") add(C.kid); else if (v.x === "commute" || v.x === "ot") add(C.work); else if (v.x) add(C.job);
  if (tp === "brag") add(C.brag); // 12-13 자랑 글엔 부러움·놀림 댓글
  if (best.length < 2) add(R("tt") % 2 && C[tn] ? C[tn] : C[tp] || C.any);
  if (best.length < 2) add(C.any);
  for (const b of best) if (b.t && b.t.includes("{t}")) b.t = b.t.split("{t}").join(typoW || "오타"); // 12-10 QA: 오타 댓글 자리표
  if (!isAd && !acc && best.length >= 2 && !best[1].me && best[1].u !== "엄마" && R("hate") % 100 < 10) best[1] = { u: nick(7), t: pickOf(C.hate, R("ht")) };
  best.length = Math.min(best.length, 2);
  best.forEach((b, i) => { b.h = b.me ? 0 : 1 + Math.round(likes * (i ? 0.004 : 0.012) * (1 + (R("bh" + i) % 5))); });
  const resK = f.hit ? "hit" : flop ? "flop" : isOff ? "off" : v.k === "drift" ? "drift" : "on";
  return { p: v.p, src: v.it && (GEN.ITEM_IMG || []).includes(v.it) ? `img/item/${v.it}.webp` /* 12-15 아이템 자랑 = 아이템 그림 */ : v.lv && lvOk(v.lv) ? `img/lv/${v.lv}.webp` : v.me && meOk(v.me) ? `img/me/${v.me}.webp` : `img/ig/${v.p}.webp`, lv: v.lv && lvOk(v.lv) ? v.lv : null, me: v.me && meOk(v.me) ? v.me : null, filt: acc === "nof" ? "none" : tn, tn, cap, tags, likes, cmts, saves, views, dur, vid, best, hit: !!f.hit, ad: isAd, hid: isHid, acc, res: pickOf(D.res?.[resK], R("res")), first: cap[0] || "" };
}
// 그 달의 달력 월·나이(core.js ageNow 와 같은 셈)
function monthAt(s, t) { const c0 = (((s.cal - 1 - s.t) % 12) + 12) % 12; return ((c0 + t) % 12) + 1; }
function ageAt(s, t) { const c0 = (((s.cal - 1 - s.t) % 12) + 12) % 12; return Math.floor((s.startAge ?? 27) + 1e-9) + Math.floor((c0 + t) / 12); }
export { fmtN };
