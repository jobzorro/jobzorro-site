// 12-06 장소 '단골 장부'(설계 docs/plan_1206/places.md · 대표 결정 13~21: 1·2·3단계 전부, 온라인 핀은 뺌)
//   1단계: 장소마다 다녀간 달을 센다(행동·느낌표·거기 선 사람에게 말 걸기·홈 '바로 하기' 행동, 장소마다 달 1).
//          등급 넷(아는 얼굴 3 · 단골 10 · 터줏대감 24 · 오랜 단골 40달, 연차 문 2·5·10년). 등급마다 장면 한 편(data/places.json → gen PLACES).
//          주인이 있는 다섯 곳(포차·헬스장·카페·부동산·오피스 상권)은 '아는 얼굴'부터 주인이 늘 선다(ui.js residOf).
//   2단계: 단골부터 '단골 부탁'(지도 그 장소 칸에서만 · 행동력 1 · 장소마다 달 한 번 · 느낌표 수에는 안 셈). 효과는 비율·나이에 비례.
//   3단계: 장소 연표(달력 빈 해에 장소가 바뀌는 장면, yrcal.js calMonth) · 오랜 단골 장소 기억(결산·엔딩·우리 집 추억 벽).
// 반복 규칙과 따로 논다: 등급 장면·연표·부탁은 SCENES 밖이고 id 가 loc_<장소>_<번호> 꼴이 아니다(reg_<장소>_<n> · tl_<장소>_<n>).
//   pickLocScene·rollBangs·danRest·DAN_CAP·LOC_N 을 안 거친다. 난수(s.rs)는 안 쓴다(봇 숫자가 흔들리지 않게).
// 저장 s.reg = { <장소>: { n 다녀간 달 · t 마지막으로 센 달 · g 등급 0~4 · sg 장면을 띄운 등급 · ask 부탁 쓴 달 · gt 등급이 오른 달들 · ex 시험 본 연차 · ep 시험 합격 수 · tip 급매 귀띔 · x 고른 갈래 },
//                _tl: { <장소>: 연표 단계 0~3 }, _nx: 이어서 띄울 등급 장면의 장소, _gone: { <장소>: 주인이 떠난 달 }, _gm: 등급 장면을 띄운 마지막 달 }
// 12-06 QA: 등급 장면은 한 달에 한 편(_gm). 연차 문이 열리는 달에 여러 곳이 한꺼번에 올라도 나머지는 다음 방문에 뜬다
import * as GEN from "../gen/data.js";
import * as D from "./defs.js";
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, jo, won, log, applyEff, addAff, ensureRel, ageNow, openScene } from "./core.js";
import * as HL from "./heroine.js";
import * as SJ from "./sj.js";
import * as AL from "./alum.js"; // 12-06 옛 동료(oldMates)
import { hashStr } from "./rng.js";

const P = () => GEN.PLACES || { places: {} };
const PL = () => P().places || {};
// 등급 문턱(가안, 설계 6-2): m 다녀간 달 · y 연차 문(그 연차부터)
export const GR = [{ n: "처음", m: 0, y: 1 }, { n: "아는 얼굴", m: 3, y: 1 }, { n: "단골", m: 10, y: 2 }, { n: "터줏대감", m: 24, y: 5 }, { n: "오랜 단골", m: 40, y: 10 }];
export const ASK = { g: 2, mul: [0, 0, 1, 1.25, 1.5], tipM: 12 }; // 부탁은 단골(2)부터 · 등급별 효과 배수 · 급매 귀띔은 12달 안에 쓴다
// 지도 장소(spot) → 단골 장부 장소. 우리 집·본가·온라인·회사·취미는 세지 않는다
export const SPOT = { gym: "gym", cafe: "cafe", library: "library", pub: "pub", realty: "realty", gate: "univ", center: "univ", studyst: "univ", popup: "hot", rooftop: "hot", gallery: "hot", alley: "officest", cowork: "officest", apt: "newtown", kids: "newtown" };
export const KEYS = ["pub", "gym", "cafe", "library", "realty", "univ", "hot", "officest", "newtown"];
// 주인이 서는 자리(spot → 조연). 오피스 상권은 점심 골목 = 헤드헌터, 공유오피스 = 대학 동기
const OWN_AT = { pub: "x12", gym: "x13", cafe: "x11", realty: "x07", alley: "x09", cowork: "x10" };
const OWNER = { pub: "x12", gym: "x13", cafe: "x11", realty: "x07", officest: "x09" };
// 11년 차 달력 소식(yrcal newsRow)과 겹치는 조연: 그 소식은 주인이 떠나는 글이라, 단골 장부가 그 사람을 맡은 판(아는 얼굴 이상)에는 내지 않는다
const NEWS_OWN = { x12: "pub", x13: "gym", x11: "cafe" };
const YR = (t) => Math.floor((t ?? 0) / 12) + 1;
const out = (s) => !!(s.co?.quit || s.co?.fired);
const REQ = { out: (s) => out(s), emp: (s) => !out(s), married: (s) => !!s.fam?.spouse, single: (s) => !s.fam?.spouse, kids: (s) => (s.fam?.kids || []).length > 0, nokids: (s) => !(s.fam?.kids || []).length, kids6: (s) => oldKid(s) >= 6, kids7: (s) => oldKid(s) >= 7 };
const oldKid = (s) => Math.max(-1, ...(s.fam?.kids || []).map((k) => (s.t - k.born) / 12)); // 12-13 첫째 나이(자전거·영어 학원 글)
const reqOk = (s, q) => [].concat(q || []).every((k) => (REQ[k] ? REQ[k](s) : true));
const pickV = (s, o) => { const v = (o?.v || []).find((x) => reqOk(s, x.req)); return v ? { ...o, ...v, v: undefined } : o; };
const hn = (str) => hashStr(String(str)) >>> 0;

export const placeOf = (spotId) => SPOT[spotId] || null;
export const nameOf = (k) => PL()[k]?.n || k;
const book = (s) => (s.reg = s.reg && typeof s.reg === "object" ? s.reg : {});
export const recOf = (s, k) => { const B = book(s); return (B[k] = B[k] || { n: 0, t: -1, g: 0, sg: 0, ask: -1 }); };
export const gradeOf = (s, k) => s?.reg?.[k]?.g || 0;
export const gone = (s, k) => s?.reg?._gone?.[k] != null;
const ownerOf = (s, k) => (OWNER[k] && !gone(s, k) ? OWNER[k] : null);
const unlocked = (s, k) => { if (k !== "newtown") return true; const rg = D.REGIONS.find((r) => r.id === "newtown"); try { return !rg?.unlock || !!rg.unlock(s); } catch (e) { return true; } };
// 지금 다녀간 달 수·연차로 오를 수 있는 등급
function gradeFor(s, n) { let g = 0; for (let i = 1; i < GR.length; i++) if (n >= GR[i].m && YR(s.t) >= GR[i].y) g = i; return g; }

// ───────── 다녀간 달 세기 ─────────
// spotId 의 장소에 이번 달 1을 센다. 등급이 오르면 오른 등급을 적는다. 돌려주는 값: 띄울 등급 장면(없으면 null) — 장면은 부른 쪽이 연다(act) 또는 이어 띄운다(chain)
export function visit(s, spotId) {
  const k = placeOf(spotId); if (!k || !s || s.over) return null;
  const R = recOf(s, k);
  if (R.t !== s.t) { R.n = (R.n || 0) + 1; R.t = s.t; }
  const g = gradeFor(s, R.n);
  if (g > (R.g || 0)) { for (let i = (R.g || 0) + 1; i <= g; i++) (R.gt = R.gt || {})[i] = s.t; R.g = g; if (g >= 4) { R.mt = s.t; try { log(s, `오랜 단골 · ${nameOf(k)}: ${memOf(s, k)}`, "life"); } catch (e) {} } }
  return nextScene(s, k);
}
// 아직 안 띄운 등급 장면(등급 순서대로 하나씩). 주인이 떠난 장소는 주인 장면을 건너뛴다
function nextScene(s, k) {
  const R = recOf(s, k), X = PL()[k]; if (!X) return null;
  if (book(s)._gm === s.t) return null; // 이번 달엔 이미 한 편 띄웠다
  while ((R.sg || 0) < (R.g || 0)) {
    const g = (R.sg || 0) + 1, sc = X.grade?.[g - 1];
    if (!sc || (X.owner && gone(s, k)) || (k === "newtown" && !unlocked(s, k))) { R.sg = g; continue; }
    return gradeScene(s, k, g);
  }
  return null;
}
export function gradeScene(s, k, g) {
  const X = PL()[k], sc0 = X?.grade?.[g - 1]; if (!sc0) return null;
  const sc = pickV(s, sc0), own = ownerOf(s, k);
  return { kind: "event", tag: `단골 장부 · ${GR[g].n}`, id: sc0.id, title: sc.title, text: sc.text, ...(own ? { spk: own, expr: "smile" } : {}), bg: sc.bg || X.bg || "street", onChoose: "pl_g", plk: k, plg: g, pace: "keep", choices: (sc.choices || []).map((c) => ({ ...c, eff: c.eff || {} })) };
}
// 장소 행동(act) 뒤: 장면이 이미 있으면 그 장면 뒤에 이어 띄우고(chain), 없으면 돌려준다(act 가 연다)
export function afterVisit(s, spotId, hasScene) {
  const sc = visit(s, spotId); if (!sc) return null;
  if (hasScene) { book(s)._nx = sc.plk; return null; }
  recOf(s, sc.plk).sg = sc.plg; book(s)._gm = s.t; return sc;
}
// 느낌표·말 걸기처럼 그 자리에서 장면이 열리는 길: 등급 장면은 그 장면 다음에
export function chain(s, spotId) { const sc = visit(s, spotId); if (sc) book(s)._nx = sc.plk; }
// choose() 끝(s.pending 을 비운 뒤)에 부른다: 이어 띄울 등급 장면이 있으면 연다
export function afterChoose(s) {
  const B = s?.reg, k = B?._nx; if (!k) return; delete B._nx;
  if (s.pending || s.over || s.ended) return;
  const sc = nextScene(s, k); if (!sc) return;
  recOf(s, k).sg = sc.plg; book(s)._gm = s.t; openScene(s, sc);
}
// 말 걸기: 그 사람이 이번 달 서 있는 자리
export function spotOfPerson(s, id) { for (const [sp, L] of Object.entries(s.spot || {})) if ((L || []).includes(id)) return sp; return null; }

// 등급 장면을 고른 뒤
export function chooseGrade(s, r, i, okv, sc) {
  const k = sc.plk, g = sc.plg, X = PL()[k], R = recOf(s, k), L = [];
  if (k === "cafe" && g === 4) R.x = i; // 2호점(0) / 한 곳(1)
  if (g === ASK.g && X?.ask) L.push(`단골 부탁이 열렸어요: ${X.ask.n} · 지도의 ${X.n}에서만`);
  if (g === 3 && X?.ask) L.push(`${X.ask.n} 효과가 한 칸 올랐어요`);
  if (g === 4) L.push(`장소 기억 · ${memOf(s, k)}`, "우리 집 추억 벽에 걸렸어요");
  return L;
}

// ───────── 주인 상주(ui.js residOf) ─────────
export function residAt(s, spotId) {
  const id = OWN_AT[spotId], k = placeOf(spotId); if (!id || !k) return [];
  return gradeOf(s, k) >= 1 && !gone(s, k) ? [id] : [];
}
// 등급에 따라 바뀌는 꼬리표(없으면 조연 기본 꼬리표)
export function roleAt(s, id) {
  const g = (k) => gradeOf(s, k);
  if (id === "x11") return g("cafe") >= 2 ? "카페 사장" : g("cafe") >= 1 ? "주말 알바" : "";
  if (id === "x13") return g("gym") >= 3 ? "관장" : "";
  if (id === "x12") return g("pub") >= 4 ? "주말 사장님" : "";
  return "";
}

// ───────── 단골 부탁(2단계) ─────────
// 이번 달 쓸 수 있는 부탁 목록 [{ k, n, pn }]. 지도에서만 보인다(ui.js). 느낌표 수에는 안 센다
export function avail(s) {
  if (!s || s.over || s.ended) return [];
  const L = [];
  for (const k of KEYS) {
    const R = s.reg?.[k], X = PL()[k]; if (!R || !X?.ask || (R.g || 0) < ASK.g || R.ask === s.t || !unlocked(s, k)) continue;
    if (k === "library" && R.ex === YR(s.t)) continue; // 시험은 해마다 한 번
    L.push({ k, n: X.ask.n, pn: X.n, d: X.ask.d });
  }
  return L;
}
export function canAsk(s, k) {
  if (!s || s.over || s.ended) return "지금은 못 해요";
  const R = s.reg?.[k], X = PL()[k]; if (!X?.ask) return "없는 부탁";
  if (!R || (R.g || 0) < ASK.g) return "단골이 되면 열려요";
  if (R.ask === s.t) return "이번 달엔 이미 부탁했어요";
  if (k === "library" && R.ex === YR(s.t)) return "올해 시험은 이미 봤어요";
  if (s.pending) return "장면을 먼저 끝내세요";
  if ((s.ap || 0) < 1) return "행동력이 부족해요";
  return null;
}
// 부탁 누름: 행동력 1 · 그달 그 장소 1(다녀간 달) · 장면을 연다(고른 뒤 효과는 chooseAsk)
export function ask(s, k) {
  const why = canAsk(s, k); if (why) return { ok: false, msg: why };
  const R = recOf(s, k), X = PL()[k], g = R.g, own = ownerOf(s, k), A = X.ask;
  s.ap -= 1; R.ask = s.t; s.stat = s.stat || {}; s.stat.regAsk = (s.stat.regAsk || 0) + 1;
  if (R.t !== s.t) { R.n = (R.n || 0) + 1; R.t = s.t; } // 부탁도 그 장소에 다녀간 달로 센다(등급 장면은 다음 방문에)
  const line = X.owner && gone(s, k) ? A.gone || A.lines[0] : A.lines[Math.min(A.lines.length, Math.max(1, g - 1)) - 1];
  const base = { kind: "event", tag: `단골 부탁 · ${GR[g].n}`, title: A.n, text: line, ...(own ? { spk: own, expr: "smile" } : {}), bg: X.bg || "street", onChoose: "pl_ask", plk: k, plg: g };
  let choices = [{ t: A.ok || "고맙다고 한다", eff: {}, text: "" }];
  if (k === "pub") {
    const G = pubGuests(s);
    choices = [...G.map((id) => ({ t: `${jo(CHAR[id].name, "을", "를")} 부른다`, eff: {}, text: "", gid: id })), { t: "오늘은 혼자 마신다", eff: {}, text: "" }];
    if (!G.length) base.text += "\n\n부를 사람이 아직 없다. 오늘은 구석 자리에 혼자 앉는다.";
  }
  if (k === "library") {
    const dc = Math.min(90, 40 + 8 * (R.ep || 0)), E = A.exams || [];
    choices = E.map((e) => ({ t: e.t, check: { stat: e.st, dc }, ok: { text: e.ok, eff: {} }, ng: { text: e.ng, eff: {} }, ex: e.st }));
  }
  const sc = { ...base, choices };
  // 12-08 A-2 R2: 선택지가 하나뿐인 부탁(포차 손님 부르기 · 도서관 시험 빼고)은 같은 장소·같은 등급 세 번째부터 장면 없이 영수증 한 줄로. 저장 R.an{등급: 부탁 횟수}
  if (k !== "pub" && k !== "library" && choices.length === 1) {
    const an = (R.an = R.an || {}); an[g] = (an[g] || 0) + 1;
    if (an[g] >= ASK_FOLD) {
      const L = chooseAsk(s, null, 0, null, sc) || []; s._sceneText = null;
      const line = `단골 부탁 · ${X.n} ${A.n}${L.length ? " · " + L.slice(0, 2).join(" · ") : ""}`;
      (s.month?.notes || []).push(line);
      return { ok: true, lines: L, msg: `늘 하던 대로 ${A.n}` };
    }
  }
  return { ok: true, scene: openScene(s, sc), lines: [] };
}
export const ASK_FOLD = 3; // 같은 장소·등급 몇 번째 부탁부터 한 줄로
// 옛 동료를 부를 자리(회사 인물 개편 '옛 동료'가 생기면 여기서 떠난 회사 사람 id 를 돌려준다. 지금은 빈 목록)
export function oldMates(s) { try { return AL.oldMates(s); } catch (e) { return []; } } // 12-06 떠난 회사의 가까운 동료(alum.js, 깊은·가까운 인연, 오래 못 본 순)
// 구석 자리에 부를 사람: 옛 동료(최대 1) + 아는 사람 가운데 호감 10 이상, 오래 못 본 순으로 셋. 배우자·멀리 떠난 사람은 빼고
export function pubGuests(s) {
  const ok = (id) => CHAR[id] && s.rel?.[id] && !s.rel[id].spouse && !(() => { try { return HL.isHidden(s, id); } catch (e) { return false; } })();
  const om = oldMates(s).filter(ok).slice(0, 1);
  const L = Object.keys(s.rel || {}).filter((id) => ok(id) && !om.includes(id) && (s.rel[id].aff || 0) >= 10).sort((a, b) => (s.rel[b].aff || 0) - (s.rel[a].aff || 0)).slice(0, 6).sort((a, b) => (s.rel[a].last ?? 0) - (s.rel[b].last ?? 0));
  return [...om, ...L].slice(0, 3);
}
const OTHER_CO = ["대기업 기획팀은 요즘 보고서를 한 장으로 줄이는 중이래요.", "금융권은 연말 평가 전에 사람을 안 뽑아요. 봄을 노리세요.", "중견 제조사는 사람이 모자라 경력 공고가 길게 떠 있어요.", "공기업은 올해도 필기 커트라인이 올랐대요.", "스타트업 몇 곳이 투자 끊겨 조용히 사람을 줄이고 있어요."];
// 부탁 장면을 고른 뒤: 장소마다 효과(등급 배수 m, 나이·연차 비례). 돌려주는 값 = 결과 줄
export function chooseAsk(s, r, i, okv, sc) {
  const k = sc.plk, g = sc.plg || 2, m = ASK.mul[g] || 1, X = PL()[k], R = recOf(s, k), ch = sc.choices?.[i] || {}, L = [], age = ageNow(s);
  const eff = (e) => L.push(...applyEff(s, e));
  if (k === "pub") {
    if (ch.gid && CHAR[ch.gid]) { const id = ch.gid, x = ensureRel(s, id), gN = addAff(s, id, Math.round(2 * m)); /* 12-06 봇: 호감 +4~6 은 사람 흉내 봇 순자산 +12%의 대부분이라(포차를 빼면 +2%) +2~3 으로 내림 */ x.last = s.t; x.meetN = (x.meetN || 0) + 1; x.meetT = s.t; L.push(`${CHAR[id].name} 호감 +${gN}`); eff({ mental: Math.round(2 * m), cash: -4, cashAs: "약속·데이트" }); s._sceneText = `${jo(CHAR[id].name, "이", "가")} 삼십 분 만에 왔다. 구석 자리에서 잔이 두 번 비었다. 회사 얘기는 처음 십 분뿐이었다.`;  try { if (AL.groupOf(s, id)) { const st = AL.stageScene(s, id, "pub"); if (st) (s.sceneQ = s.sceneQ || []).unshift(st); } } catch (e) { console.warn(e); } } // 12-06 QA: 옛 동료를 불렀으면 옛 동료 포차 장면(alum stage.pub)을 하나 더
    else { eff({ mental: Math.round(5 * m), cash: -2, cashAs: "생활 활동비" }); s._sceneText = "구석 자리에 혼자 앉았다. 계란말이가 말없이 나왔다. 하루가 천천히 접혔다."; }
  } else if (k === "gym") { // 몸 점검: 나이가 들수록 크게(체력 0.4 + 30세 넘은 해마다 0.03, 스태미너 최대치의 5%)
    const b = Math.round((0.4 + 0.03 * Math.max(0, age - 30)) * m * 10) / 10; eff({ stat: { body: b } }); // 12-06 봇: 0.8 + 0.05에서 내림
    const h = Math.round((s.hpMax || 100) * 0.05 * m); eff({ hp: h });
  } else if (k === "cafe") { // 구석 자리 맡기: 이번 달 투잡 행동 두 번 효과 +15%(터줏대감 +20 · 오랜 단골 +25). 12-06 봇(사람 흉내 순자산 +13%)으로 두 번 내림
    const x = Math.round((0.05 + 0.05 * g) * 100) / 100; s.buff = s.buff || {}; s.buff.reg = Math.max(s.buff.reg || 0, x); s.buff.regN = 2; eff({ cash: -1, cashAs: "생활 활동비" });
    L.push((s.sj?.active || []).length ? `이번 달 투잡 행동 두 번 효과 +${Math.round(x * 100)}%` : "투잡을 시작하면 이 자리가 일터가 돼요");
    if (!(s.sj?.active || []).length) eff({ stat: { write: 0.6 * m } });
  } else if (k === "library") { // 시험 접수: 해마다 한 번. 붙으면 그 능력치 한 덩어리 + 커리어 + 이력서 한 줄(헤드헌터 제안 확률)
    R.ex = YR(s.t); eff({ cash: -5, cashAs: "생활 활동비" });
    if (okv) { R.ep = (R.ep || 0) + 1; eff({ stat: { [ch.ex || "num"]: 2 * m, career: 0.5 * m } }); if (!out(s)) { s.co.resume = Math.min(100, (s.co.resume || 0) + 4); L.push("이력서 +4 · 헤드헌터 제안 확률 +"); } L.push(`자격 시험 합격 ${R.ep}번째`); }
    else eff({ mental: -2 });
  } else if (k === "realty") { // 급매 귀띔: 다음 내 집 매수·파티룸 매물 한 번 −3~5%(12달 안)
    const p = [0, 0, 0.03, 0.04, 0.05][g] || 0.03; R.tip = { p, t: s.t }; eff({ stat: { num: 0.5 } }); L.push(`급매 귀띔 · 다음 집 매수나 파티룸 매물 하나 −${Math.round(p * 100)}% (${ASK.tipM}달 안)`);
  } else if (k === "univ") { // 특강 섭외: 특강료 (5 + 커리어×0.1)만 × 등급 배수(개강 달 3·9월 ×1.5, 12-06 봇으로 두 번 내림) + 컨설팅 후기
    const kg = s.cal === 3 || s.cal === 9 ? 1.5 : 1, fee = Math.round((5 + 0.1 * (s.st.career || 0)) * m * kg);
    eff({ cash: fee, cashAs: "특강료", stat: { talk: 0.5 * m } }); if (SJ.isActive(s, "cs")) eff({ cs_rep: 1 }); if (kg > 1) L.push("개강 달이라 강의장이 꽉 찼다");
  } else if (k === "hot") { // 팝업 미리 보기: 이번 철 감각 + 이번 달 투잡 행동 한 번 +10%
    eff({ stat: { mkt: 0.8 * m, sense: 0.6 * m } }); s.buff = s.buff || {}; s.buff.pop = Math.max(s.buff.pop || 0, 0.1); if ((s.sj?.active || []).length) L.push("이번 달 투잡 행동 한 번 효과 +10%");
  } else if (k === "officest") { // 커피챗: 이력서 열어 두기(헤드헌터 제안 확률 +5·6·8, 12-06 봇으로 두 번 내림) + 다른 회사 분위기 한 줄
    if (!out(s)) { const rv = Math.round(5 * m); s.co.resume = Math.min(100, (s.co.resume || 0) + rv); L.push(`이력서 +${rv} · 헤드헌터 제안 확률 +`); } else if (SJ.isActive(s, "cs")) eff({ cs_rep: 1 });
    eff({ stat: { career: 0.4 * m } }); L.push(OTHER_CO[hn(`${s.seed}|oc|${s.t}`) % OTHER_CO.length]);
  } else if (k === "newtown") { // 단지 커뮤니티 글: 아이가 있으면 가족 행복, 없으면 동네 손님(이번 달 투잡 행동 한 번 +20%)
    if ((s.fam?.kids || []).length) eff({ family: Math.round(5 * m), mental: 2 });
    else { s.buff = s.buff || {}; s.buff.pop = Math.max(s.buff.pop || 0, 0.1); eff({ stat: { num: 0.4 * m } }); if ((s.sj?.active || []).length) L.push("동네 손님 · 이번 달 투잡 행동 한 번 효과 +10%"); }
  }
  return L;
}
// 급매 귀띔(부동산): 지금 쓸 수 있는 할인율(0 = 없음). use = 쓰고 지운다
export function tip(s, use) {
  const T = s?.reg?.realty?.tip; if (!T) return 0;
  if (s.t - T.t > ASK.tipM) { delete s.reg.realty.tip; return 0; }
  if (use) delete s.reg.realty.tip; return T.p || 0;
}
// 파티룸 매물을 본 뒤(act pr_search): 귀띔이 있으면 새로 뜬 매물 하나의 월세·보증금·권리금을 깎는다
export function tipListings(s, before) {
  const p = tip(s, false); if (!p || !s.pr?.listings) return null;
  const L = s.pr.listings.find((l) => !before.has(l.id)); if (!L) return null; tip(s, true);
  L.rent = Math.round(L.rent * (1 - p)); L.dep = Math.round(L.dep * (1 - p) / 100) * 100; L.key = Math.round((L.key || 0) * (1 - p) / 10) * 10; L.tip = p;
  return `급매 귀띔 · 매물 하나 월세·권리금 −${Math.round(p * 100)}%`;
}

// ───────── 장소 기억(3단계) ─────────
export const memOf = (s, k) => PL()[k]?.mem || nameOf(k);
// 오랜 단골이 된 장소들(가장 오래 다닌 순)
export function mems(s) { return KEYS.filter((k) => gradeOf(s, k) >= 4).sort((a, b) => (s.reg[b].n || 0) - (s.reg[a].n || 0)).map((k) => ({ k, n: nameOf(k), t: s.reg[k].mt ?? s.reg[k].gt?.[4], line: memOf(s, k) })); }
// 연말 결산: 올해 오랜 단골이 된 곳
export function yearMem(s, t0) { return mems(s).filter((x) => x.t != null && x.t >= t0 && x.t <= s.t).map((x) => x.line); }
// 엔딩 뒷이야기: 오랜 단골 기억 셋까지
export function epis(s) { return mems(s).slice(0, 3).map((x) => x.line); }
// 장부 요약(우리 집 추억 벽 · 장소 창): [{ k, n, g, gn, m, next }]
export function ledger(s) {
  return KEYS.filter((k) => (s.reg?.[k]?.n || 0) > 0 && unlocked(s, k)).map((k) => { const R = s.reg[k], g = R.g || 0, nx = GR[g + 1]; return { k, n: nameOf(k), g, gn: GR[g].n, m: R.n || 0, next: nx ? { gn: nx.n, m: nx.m, y: nx.y } : null }; });
}
export function lineOf(s, k) {
  const R = s?.reg?.[k] || { n: 0, g: 0 }, g = R.g || 0, nx = GR[g + 1];
  const head = g ? `단골 장부 · ${GR[g].n}` : "단골 장부", m = `다녀간 달 ${R.n || 0}`;
  if (!nx) return `${head} · ${m}`;
  const yLock = YR(s.t) < nx.y && (R.n || 0) >= nx.m;
  return `${head} · ${m}/${nx.m}${yLock ? ` · ${nx.y}년 차부터 ${nx.n}` : ` · 다음 ${nx.n}`}`;
}

// ───────── 장소 연표(3단계): 달력(yrcal.js)이 '넣을 것 없음'인 해 · 4년 차 · 23년 차 ─────────
// 장소마다 세 막(4·9·14년 차부터). 다녀간 달이 많은 곳부터. 장면은 달 마감 줄(pace keep)
export const TL = { y: [4, 9, 14] };
export function tlStage(s, k) { return s?.reg?._tl?.[k] || 0; }
export function calScene(s, y) {
  const C = KEYS.filter((k) => (PL()[k]?.tl || []).length && unlocked(s, k)).map((k) => ({ k, st: tlStage(s, k) })).filter((x) => x.st < PL()[x.k].tl.length && y >= TL.y[x.st]);
  if (!C.length) return null;
  C.sort((a, b) => (s.reg?.[b.k]?.n || 0) - (s.reg?.[a.k]?.n || 0) || a.st - b.st || (hn(`${s.seed}|tl|${a.k}`) % 97) - (hn(`${s.seed}|tl|${b.k}`) % 97));
  const { k, st } = C[0], X = PL()[k], sc0 = X.tl[st], sc = pickV(s, sc0);
  const B = book(s); B._tl = B._tl || {}; B._tl[k] = st + 1;
  return { kind: "event", tag: `동네가 변했다 · ${X.n}`, id: sc0.id, title: sc.title, text: sc.text, bg: sc.bg || X.bg || "street", onChoose: "pl_tl", plk: k, choices: (sc.choices || [{ t: "계속", eff: {}, text: "" }]).map((c) => ({ ...c, eff: c.eff || {} })) };
}
// 장소 창에 보일 '요즘 이 거리' 한 줄(연표 단계)
export function tlNote(s, k) { const st = tlStage(s, k); return st ? PL()[k]?.tl?.[st - 1]?.note || "" : ""; }

// ───────── 다른 장치와 맞물림 ─────────
// 11년 차 달력 소식: 주인이 떠나는 소식(포차·트레이너·동기)은 그 장소 장부가 그 사람을 맡았으면 내지 않는다
export function newsOk(s, key) { const k = NEWS_OWN[key]; return !k || gradeOf(s, k) < 1; }
// 그 소식을 보여 줬으면 주인이 떠난 것으로 적는다(그 뒤 그 장소엔 주인이 안 서고 주인 장면은 건너뛴다)
export function newsShown(s, key) { const k = NEWS_OWN[key]; if (!k) return; const B = book(s); (B._gone = B._gone || {})[k] = s.t; }
// 겹치는 역할 사건(extras.js xMonth): 떠난 주인의 사건은 안 낸다. 동기(x11) "한 달 살기" 사건은 카페에서 동기를 만난 뒤(아는 얼굴부터)에는 안 낸다(가게를 비울 수 없다)
export function crossOk(s, x) {
  const k = { x12: "pub", x13: "gym", x11: "cafe" }[x]; if (!k) return true;
  if (gone(s, k)) return false;
  return !(x === "x11" && gradeOf(s, "cafe") >= 1);
}
// 시험 주소(#auto…-place): 장소 하나를 등급 g 로(다녀간 달·연차 문을 맞춘다)
export function demoSet(s, k, g) { const R = recOf(s, k); R.n = Math.max(R.n || 0, GR[g]?.m || 0); R.g = g; R.sg = g; R.t = s.t; R.gt = R.gt || {}; for (let i = 1; i <= g; i++) R.gt[i] = R.gt[i] ?? s.t; if (g >= 4) R.mt = R.mt ?? s.t; }
// 연말 결산 '오래 다닌 곳': 올해 등급이 오른 장소(가장 높이 오른 등급 하나씩) · 오랜 단골이면 장소 기억
export function yearLines(s, t0) {
  const L = [];
  for (const k of KEYS) { const R = s?.reg?.[k]; if (!R?.gt) continue; let g = 0; for (const [gi, t] of Object.entries(R.gt)) if (t >= t0 && t <= s.t && +gi > g) g = +gi; if (g) L.push({ g, line: g >= 4 ? memOf(s, k) : `${nameOf(k)} · ${GR[g].n}${g === ASK.g && PL()[k]?.ask ? ` (단골 부탁 「${PL()[k].ask.n}」)` : ""}` }); }
  return L.sort((a, b) => b.g - a.g).slice(0, 3).map((x) => x.line);
}
