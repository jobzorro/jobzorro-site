// 미니게임 고르기(11-24): 플레이어가 그 투잡에서 고른 것(포지션·컨셉·길·설비)에 맞는 게임이 뜨게 한다.
// 전에는 투잡마다 1탄 → 2탄 → 3탄을 판 수로만 번갈아 냈다(면접 코칭을 골라도 첫 게임이 자소서 첨삭).
// 이 파일은 상태(s)를 읽기만 하고 난수를 쓰지 않는다. 같은 상태면 늘 같은 게임이 나온다.
//   mgPool(s, job, keys, arg)   → 지금 나올 수 있는 게임 목록(나오는 순서대로). keys = 그 투잡에 있는 게임 전부
//   mgChoose(s, job, keys, plays, arg) → 다음에 나올 게임 하나: 목록에서 이번 인생에 가장 덜 한 것(s.mgC), 같으면 앞의 것
//   mgCtx(s, job, arg)          → 게임 안 내용을 내 선택에 맞추는 값(예: 웹소설 장르). 게임은 opts.ctx 로 받는다
import { AB_REGIONS, CONCEPTS, NICHES, HOBBIES } from "./engine/defs.js";
import { IG_PLAT_ON, pkOf } from "./engine/insta_plat.js"; // 12-19 인별 플랫폼별 미니게임
import { poolKeys as mgpPool, isPhase as mgpIs } from "./engine/mg_phase.js"; // 12-19 미니게임 페이즈: 단계에 맞는 새 게임만 남긴다(끄면 새 게임은 다 빠진다)

// 판이 바뀐 뒤 갈아탄 길(a·b). 안 갈아탔으면 null
// (wave.js pathNow 와 같은 규칙. 컨설팅은 '면접 코칭 전문' = b 만 본다)
const pathOf = (s, job) => { const x = s?.wv?.[job]; if (!x) return null; if (job === "cs") return x.path === "b" ? "b" : null; return x.mode === "shift" ? x.path || "a" : null; };

// ───────── 취업컨설팅 ─────────
// 포지션(NICHES)마다 맡는 일이 다르다: 서류(신입 자소서·공기업) / 면접(면접 코칭) / 경력 이직.
// 종합(cs3 공고 중매술)과 '내가 안 고른 쪽' 게임은 컨설팅을 다 하게 됐을 때만 섞인다.
export const CS_MG = {
  side: { newgrad: "doc", public: "doc", interview: "itv", career: "car" },
  games: { doc: ["cs", "cs3"], itv: ["cs4", "cs5", "cs2"], car: ["cs6"] }, // 11-24 대표 결정: 서류 쪽에 공고 중매술(cs3)을 처음부터 섞는다(서류만 하면 게임이 하나뿐이던 것)
  all: ["cs3"], // 종합
  allLv: 4, // Lv4 「1:1 종합 컨설턴트」부터는 포지션을 안 늘렸어도 다 한다고 본다
};
// 지금 하는 쪽들(첫 포지션이 맨 앞)과 '컨설팅을 다 한다'는 판정
export function csSides(s) {
  const cs = s?.cs || {}, ns = (cs.niches && cs.niches.length ? cs.niches : [cs.niche]).filter(Boolean);
  let sides = [...new Set([cs.niche, ...ns].map((k) => CS_MG.side[k]).filter(Boolean))];
  if (!sides.length) sides = ["doc"];
  if (pathOf(s, "cs") === "b") sides = ["itv", ...sides.filter((x) => x !== "itv")]; // 판 변화에서 '면접 코칭 전문'을 고름
  const all = (sides.includes("doc") && sides.includes("itv")) || (cs.lv || 1) >= CS_MG.allLv;
  return { sides, all };
}
function csPool(s) {
  const { sides, all } = csSides(s), out = [];
  for (const k of sides) out.push(...CS_MG.games[k]);
  if (all) { out.push(...CS_MG.all); for (const k of ["doc", "itv"]) out.push(...CS_MG.games[k]); } // 경력 이직 게임은 그 포지션을 열었을 때만
  return [...new Set(out)];
}

// ───────── 다른 투잡: 게임마다 '맞음 1 · 보통 0 · 안 맞음 −1' ─────────
// 안 맞는 게임은 빼고, 맞는 게임을 앞에 둔다. 전부 안 맞으면(뺄 수 없으면) 원래 순서 그대로.
export const IG_MG = { feed: "insta4", short: "insta3", live: "insta2", audio: "insta5", room: "insta4", letter: "insta5" }; // 12-19 플랫폼 → 그곳의 미니게임(구도 고르기 · 칼박 숏폼 · 라방 · 첫 줄 고르기)
const IG_WORD = { feed: "인별그램", short: "쇼릴", live: "온에어", audio: "소곤", room: "룸인", letter: "레터함" };
const FIT = {
  // 인별: 1탄은 여행지 장관 촬영, 2탄은 라이브 방송, 3탄은 숏폼 편집
  // (얼굴 비공개 컨셉인데 2·3탄에 내 얼굴이 나오는 것은 게임을 고쳐야 해서 여기서는 못 고친다. 빼면 게임이 하나만 남는다)
  insta(s) {
    const cc = s?.ins?.cc; if (!cc) return {};
    const F = {
      insta: cc.topic === "travel" ? 1 : cc.topic === "daily" ? 0 : -1,
      insta2: pathOf(s, "insta") === "a" ? 1 : 0, // 길 A = 라이브·공동구매
      insta3: cc.fmt === "reels" || cc.fmt === "vlog" ? 1 : 0,
    };
    if (!IG_PLAT_ON) return { ...F, insta4: -1, insta5: -1 }; // 끄면 새 게임 둘은 안 나온다
    // 12-19 플랫폼별 미니게임: 지금 있는 곳의 게임이 맨 앞(2). 사진 피드에서는 컨셉 포맷에 맞는 게임이 섞이고, 이사한 뒤에는 다른 플랫폼 게임이 빠진다(컨셉 포맷이 맞으면 남는다)
    F.insta4 = cc.fmt === "photo" ? 1 : 0; F.insta5 = cc.fmt === "info" ? 1 : 0;
    const at = s.ins?.pf?.at || 0, home = IG_MG[pkOf(at)];
    if (at >= 1) for (const k of ["insta2", "insta3", "insta4", "insta5"]) if (k !== home && !(F[k] > 0)) F[k] = -1;
    if (home) F[home] = 2;
    return F;
  },
  // 무인카페: 1탄은 밤에 CCTV 로 지켜보는 게임. CCTV 를 단 24시간 매장이 있어야 맞다
  ucafe(s) {
    const st = s?.uc?.stores || []; if (!st.length) return {};
    return { ucafe: st.some((x) => x.cctv && x.night !== false) ? 1 : -1 };
  },
  // 바이브코딩: 3탄은 '떡상한 내 앱'. 내 앱이 있어야 맞다
  vibe(s, arg) {
    const app = (s?.vibe?.apps || []).some((A) => A.st === "live" || A.st === "flop"); // 12-01 앱 공방: 앱이 여러 개
    return { vibe3: !app ? -1 : arg === "app" || String(arg || "").startsWith("upd:") ? 1 : 0 };
  },
  // 치킨: 2탄은 배달 라이더. 길 A(홀·포장 중심)면 안 맞고 길 B(배달 전문)면 딱 맞다
  chicken(s) {
    const p = pathOf(s, "chicken");
    return { chicken2: p === "a" ? -1 : p === "b" ? 1 : 0 };
  },
  // 에어씨앤씨: 1·3탄은 외국인 손님 게임. 외국인이 적은 지역(부산·제주·경주)은 2탄(방 점검)을 먼저
  airbnb(s, arg) {
    const us = s?.ab?.units || []; if (!us.length) return {};
    const pickU = us.filter((u) => u.id === arg), list = pickU.length ? pickU : us;
    const f = list.reduce((a, u) => a + (AB_REGIONS[u.rk]?.foreign ?? 0.5), 0) / list.length, many = f >= 0.5 || pathOf(s, "airbnb") === "b"; // 길 B = 외국인 장기 손님 전문
    return many ? { airbnb: 1, airbnb3: 1 } : { airbnb2: 1 };
  },
  // 파티룸: 3탄은 밤 파티 소음. 조용한 컨셉(스터디·강의·교육장)과 키즈에는 안 맞는다
  pr(s, arg) {
    const rs = (s?.pr?.rooms || []).filter((x) => x.status === "open"); if (!rs.length) return {};
    const rm = rs.find((x) => x.id === arg) || rs[0], c = CONCEPTS[rm.concept]; if (!c) return {};
    const quiet = c.noisy <= 0.15 || rm.concept === "kids";
    return quiet ? { pr3: -1, pr2: 1 } : {};
  },
  // 타로: 2탄은 카페 상담실. 상담실을 구했으면 먼저
  tarot(s) { return s?.tarot?.room && s.tarot.room !== "none" ? { tarot2: 1 } : {}; },
};

export function mgPool(s, job, keys, arg) {
  keys = mgpPool(s, job, (keys || []).slice(), arg); /* 12-19 새 게임은 그 단계에 왔을 때만 */
  if (!s || !keys.length) return keys;
  try {
    if (job === "cs") { const p = csPool(s).filter((k) => keys.includes(k)); return p.length ? [...p, ...keys.filter((k) => mgpIs(k) && !p.includes(k)) /* 12-19 단계에 맞는 새 게임은 포지션 목록 뒤에 */] : keys; }
    const f = FIT[job] ? FIT[job](s, arg) || {} : {};
    const ok = keys.filter((k) => (f[k] || 0) >= 0);
    if (!ok.length) return keys;
    return ok.map((k, i) => [k, i]).sort((a, b) => (f[b[0]] || 0) - (f[a[0]] || 0) || a[1] - b[1]).map((x) => x[0]);
  } catch (e) { return keys; }
}
export function mgChoose(s, job, keys, plays = 0, arg) {
  let pool = mgPool(s, job, keys, arg);
  if (s) { const used = s.mgYr === s.year ? s.mgK || [] : []; pool = pool.filter((k) => !used.includes(k)); } // 11-24 대표 결정: 같은 미니게임은 1년에 한 번. 올해 이미 한 게임은 빼고, 남는 게 없으면 올해는 더 안 나온다
  if (!pool.length) return undefined;
  if (!s) return pool[plays % pool.length];
  const c = s.mgC || {};
  let best = pool[0];
  for (const k of pool) if ((c[k] || 0) < (c[best] || 0)) best = k;
  return best;
}

// 미니게임 시간 여유·건너뛰기 결과에 쓰는 능력치. 컨설팅은 첫 포지션의 능력치(자소서·공기업 글쓰기 / 면접 말빨 / 경력 이직 커리어)
export function mgSkillStat(s, job, stat) {
  try { if (job === "cs") return NICHES[s?.cs?.niche]?.stat || stat; } catch (e) {}
  return stat;
}

// 게임 안 내용 맞추기
const WN_GENRE = { hyun: "reg", rofan: "rof", murim: "mur" }; // 웹소설 엔진 장르 → 1탄(마감) 안 장르. 판타지는 게임에 없다
export function mgCtx(s, job) {
  try {
    if (job === "webnovel") { const g = WN_GENRE[s?.webnovel?.work?.g]; return g ? { genre: g } : {}; }
    if (job === "tutoring") { const T = s?.tutoring, nm = [...(T?.studs || []).filter((x) => !x.grp && x.nm).map((x) => x.nm), ...(T?.bk?.L || []).slice(-6).map((x) => x.nm)]; return nm.length ? { names: [...new Set(nm)] } : {}; } /* 12-19 제자 장부의 학생 이름('쌤 시간표 나왔어요'). 이름이 없으면(스위치 끔) 예전처럼 빈 값 */
    if (job === "cs") { const { sides, all } = csSides(s); return { side: sides[0], all }; }
    if (job === "insta") { const k = pkOf(s?.ins?.pf?.at || 0); return IG_PLAT_ON ? { plat: k, topic: s?.ins?.cc?.topic, word: IG_WORD[k] } : {}; } // 12-19 플랫폼·주제를 게임 안 낱말·소재에
    if (job === "pioneer") { const g = s?.pioneer?.groups?.[0]; return g?.hb ? { hb: g.old ? null : g.hb, old: g.old ? 1 : 0, hn: g.old ? HOBBIES[g.hb]?.n || "" : "", nm: g.nm || "", w: g.way?.w, m: g.way?.m } : {}; } // 12-18 취미 개척 미니게임: 모임 이름·취미·분위기
  } catch (e) {}
  return {};
}
