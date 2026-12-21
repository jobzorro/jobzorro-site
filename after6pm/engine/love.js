// 연애·인연 확장(11-24): 두근두근 단계 · 연애 행동(선물 고르기·술 한잔·연락·산책·기념일·내 일 보여 주기) · 까톡 대화 이벤트 · 조력자 사건(큰 건·작은 호의·일손)
// - 1회차는 연애(고백·데이트·기념일)만 잠겨 있고 나머지는 열려 있다(대표 11-24).
// - 까톡은 행동력을 쓰지 않는다. 호감 50부터, 찾아가지 않아도 달 마감 때 온다.
// - 조력자 사건은 그 사람의 분야 투잡을 하고 있을 때만 온다.
import * as D from "./defs.js";
import * as GEN from "../gen/data.js";
import * as SJ from "./sj.js";
import * as RD from "./round.js";
import * as HL from "./heroine.js"; // 11-25 까톡의 인생 조건·인생 단계 인사말
import * as FIT from "./fit.js"; // 12-13 전수검사: 지금 사정에 맞는 글만
import { CHAR, addAff, addMoney, isRomanceable, heartOpen, viaDash, creditRoom, gainStat, log, jo, won, debt, salary } from "./core.js";
import { hashStr } from "./rng.js"; // 12-02 연애 1차: 긴장 묶음은 엔진 난수 대신 씨앗 해시를 쓴다(스위치를 꺼도 켜도 다른 사건의 난수 흐름을 건드리지 않게)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LV = {
  crush: 50, // 두근두근
  chat: { loverP: 0.8, crushP: 0.33, friendP: 0.14, max: 2, q: { 2: 5, 1: 2, 0: -1 }, ignore: -3, again: 14, streak: 3, spouseP: 0.25, againSp: 24 }, // 12-02 배우자 까톡(data/chats_spouse): 달마다 25%, 같은 편은 24달 뒤
  gift: { hit: 8, big: 12, ok: 3, miss: -4, price: [3, 10, 30] },
  drink: { aff: 6, cash: 6, hp: 6, min: 40 }, ping: { aff: 1.5 }, walk: { aff: 5, mental: 5, cash: 1 }, work: { aff: 5 },
  anniv: { ok: 10, miss: -8, cash: [5, 15], warn: 2 },
  hev: { gap: 4, p: { big: 0.1, small: 0.2, ap: 0.16 }, first: 3 },
};
const CHATS = GEN.CHATS || {}, FCHATS = GEN.FCHATS || [], HEV = (GEN.HELPER_EV || []).map((e) => ({ ...e, aff: Math.max(50, e.aff) })); // 11-24 투잡에 도움이 되는 사람인지는 호감 50부터 드러난다
const HEVP = GEN.HELPER_EV_P || {}; // 인물별로 다시 쓴 조력자 사건 글(11-24). 효과 숫자는 유형 사건(HEV)의 것을 쓴다
const chatsOf = (id) => [...(CHATS[id]?.chats || []), ...(HL.DEF[id]?.chats || []).filter((q) => q && q.k && q.msg?.length && q.opts?.length)]; // 11-25 히로인 자료(data/heroine/<id>.json chats)에 든 까톡도 같이 돈다
const box = (s) => (s.lv = s.lv || { chatT: -9, hevT: -9, fseen: {} });

// 관계 단계
export function stageOf(s, id) {
  const x = s.rel?.[id], c = CHAR[id]; if (!x || !c) return "none";
  if (x.spouse) return "spouse"; if (x.lover) return "lover";
  if (x.exT != null || x.gone != null) return x.aff >= 20 && x.gone == null ? "friend" : "known"; // 12-14 헤어진 사람은 두근두근으로 돌아가지 않는다(다시 만나는 길은 exback.js·히로인 재회만) · 떠난 사람
  if (D.LOVE_TENSION_ON && isTaken(s, id)) return x.aff >= 20 ? "friend" : "known"; // 12-02 놓친 사람(다른 사람과 사귄다)은 두근두근이 아니다
  if (lukeOf(s, id)) return "luke"; // 12-13 오래 말을 안 하면 뜨뜻미지근
  if (heartOpen(s, id) && x.aff >= LV.crush) return "crush"; // 11-24 회사 사람은 ◆가 ♥로 바뀐 뒤에만(core.js heartOpen)
  return x.aff >= 20 ? "friend" : "known";
}
export const STAGE_N = { spouse: "배우자", lover: "연인", crush: "두근두근", luke: "뜨뜻미지근", friend: "친한 사이", known: "아는 사이" };
export const isBig = (s, id) => ["spouse", "lover", "crush", "luke"].includes(stageOf(s, id)); // 큰 화면으로 여는 사람
// 만난 지 n개월 · 다음 기념일
export function sinceInfo(s, id) {
  const x = s.rel?.[id]; if (!x) return null; const t0 = x.loverSince ?? (x.spouse ? s.fam.marriedT : null); if (t0 == null || (!x.lover && !x.spouse)) return null;
  const m = Math.max(0, s.t - t0), nx = m < 3 ? 3 : (Math.floor(m / 12) + 1) * 12;
  return { months: m, label: m >= 12 ? `만난 지 ${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ""}` : `만난 지 ${m}개월`, next: nx, nextN: nx === 3 ? "100일" : `${nx / 12}주년`, left: nx - m, due: x.anv ? x.anv.n : null };
}

// ── 연애 행동. 돌려주는 값이 없으면(core.personAct 가) 원래 행동으로 넘어간다
const GIFT_ITEM = { 게임: "한정판 게임 타이틀", 맛집: "예약 어려운 식당 식사권", 책: "절판됐던 책 초판", 운동: "운동 가방과 수건 세트", 캠핑: "작은 캠핑 랜턴", 쇼핑: "백화점 상품권", 와인: "산지에서 온 와인 한 병", 여행: "여행 가이드북과 캐리어 택", 카페: "스페셜티 원두와 드리퍼", 영화: "영화 예매권과 팝콘 쿠폰", 음악: "턴테이블용 LP 한 장", 전시: "전시 얼리버드 티켓" };
const giftName = (k) => GIFT_ITEM[k] || `${k}에 어울리는 선물`;
const PLAIN = ["디저트 세트", "핸드크림", "작은 꽃다발", "비타민 세트"];
function giftScene(s, r, id) {
  const c = CHAR[id], like = c.likes?.length ? r.pick(c.likes) : null, dis = c.dislikes?.length ? r.pick(c.dislikes) : null, P = r.shuffle([...LV.gift.price]);
  const opts = r.shuffle([{ n: like ? giftName(like) : "손편지와 케이크", q: 2 }, { n: r.pick(PLAIN), q: 1 }, { n: dis ? giftName(dis) : "향이 센 디퓨저", q: dis ? 0 : 1 }]).map((o, i) => ({ ...o, price: P[i] }));
  return { kind: "event", who: id, expr: "smile", tag: "선물", title: `${c.name}에게 줄 선물`, onChoose: "lv_gift", gift: opts, text: `선물 가게에서 셋을 놓고 고민한다. ${jo(c.name, "이", "가")} 좋아하는 것과 싫어하는 것을 떠올려 본다. 값도 제각각이다.`,
    choices: [...opts.map((o) => ({ t: `${o.n} (${o.price}만)`, eff: {}, text: "" })), { t: "오늘은 그냥 나온다", eff: {}, text: "빈손으로 나왔다. 다음에 다시 보자." }] };
}
const DRINK_LINE = [
  (n) => `둘째 잔쯤에서 ${n}의 말이 느려졌다. 평소에는 안 하던 어릴 적 얘기가 나왔다. 듣기만 했는데 고맙다는 말을 들었다.`,
  (n) => `${jo(n, "이", "가")} 잔을 내려놓고 한참 창밖을 봤다. 요즘 제일 무서운 게 뭔지 말해 줬다. 나도 하나 말했다.`,
  (n) => `안주가 식는 줄도 몰랐다. ${n}의 웃음소리가 평소보다 반 톤 높았다. 막차 시간을 두 번 미뤘다.`,
  (n) => `${jo(n, "은", "는")} 취하면 솔직해지는 사람이었다. 내 투잡 얘기를 듣다가, 그게 부럽다고 했다. 처음 듣는 말이었다.`,
];
export function act(s, r, id, kind, arg) {
  const c = CHAR[id], x = s.rel?.[id]; if (!c || !x) return null;
  const need = (ap, cash) => (s.pending ? "장면을 먼저 끝내세요" : s.ap < ap ? "행동력이 부족해요" : cash && s.cash - cash < -creditRoom(s) ? "돈이 모자라요" : null);
  const pay = (ap, cash, label) => { s.ap -= ap; if (cash) { s.cash -= cash; addMoney(s, "exp", label || "약속·데이트", cash); } x.last = s.t; };
  const st = stageOf(s, id);
  if (kind === "giftpick") {
    if (x.gift === s.t) return { ok: false, msg: "이번 달엔 이미 선물했다" };
    if (x.giftLook === s.t) return { ok: false, msg: "이번 달엔 이미 둘러봤다. 다음 달에 다시" };
    if (s.pending) return { ok: false, msg: "장면을 먼저 끝내세요" };
    x.giftLook = s.t;
    return { ok: true, scene: giftScene(s, r, id), lines: [] };
  }
  if (kind === "drink") {
    if (x.aff < LV.drink.min) return { ok: false, msg: D.LOVE_TENSION_ON && isRomanceable(s, c) ? "아직 술 한잔할 사이가 아니에요(궁금해함 단계부터)" : `아직 술 한잔할 사이가 아니에요(호감 ${LV.drink.min})` }; // 12-02 연애 상대는 신호 단계로
    if (x.drinkT === s.t) return { ok: false, msg: "이번 달엔 이미 한잔했다" };
    const why = need(1, LV.drink.cash); if (why) return { ok: false, msg: why };
    pay(1, LV.drink.cash); x.drinkT = s.t; if ((x.lover || x.spouse) && !D.LOVE_TENSION_ON) x.dateT = s.t; s.hp = clamp(s.hp - LV.drink.hp, 0, s.hpMax); s.mental = clamp(s.mental + 3, 0, 100); // 12-02 켜면 술 한잔·연락은 데이트로 치지 않는다(12-02 QA: 주석 뒤에 묻혔던 스태미너·멘탈 줄을 앞으로)
    const g = addAff(s, id, LV.drink.aff), i = (x.drinkN = (x.drinkN || 0) + 1) % DRINK_LINE.length;
    return { ok: true, lines: [`호감 +${g}`, "멘탈 +3", `스태미너 −${LV.drink.hp}`], msg: DRINK_LINE[i](c.name) };
  }
  if (kind === "ping") {
    if (st === "friend" || st === "known") return { ok: false, msg: D.LOVE_TENSION_ON ? "두근두근(기다림 단계)부터 할 수 있어요" : "두근두근(호감 50)부터 할 수 있어요" };
    if (x.pingT === s.t) return { ok: false, msg: "이번 달엔 이미 연락했다" };
    if (s.pending) return { ok: false, msg: "장면을 먼저 끝내세요" };
    x.pingT = s.t; if ((x.lover || x.spouse) && !D.LOVE_TENSION_ON) x.dateT = s.t; const g = addAff(s, id, LV.ping.aff);
    return { ok: true, lines: [`호감 +${g}`, x.lover && !D.LOVE_TENSION_ON ? "이번 달은 얼굴을 못 봐도 서운해하지 않아요" : ""].filter(Boolean), msg: lukeOf(s, id) ? `${c.name}에게 짧게 안부를 보냈다. 답장은 다음 날 왔다. "${jonOf(id) ? "잘 지내요. 잘 지내죠?" : "잘 지내. 넌?"}" 그래도 이번엔 물음표가 붙어 있었다.` : `${c.name}에게 짧게 안부를 보냈다. 답장은 금방 왔다. "${HL.cur(s, id, "hello") || c.lines?.hello || "잘 지내요?"}"` };
  }
  if (kind === "walk" || kind === "showwork" || kind === "anniv") {
    if (!RD.loveOpen(s)) return { ok: false, msg: `연애는 ${RD.r1Name(s)} 결산 뒤에 열려요` }; // 12-03 첫 판 3년(예전 저장은 만 5년)
    if (!x.lover && !x.spouse) return { ok: false, msg: "연인이 아니에요" };
  }
  if (kind === "walk") {
    const why = need(1, LV.walk.cash); if (why) return { ok: false, msg: why };
    pay(1, LV.walk.cash); x.dateT = s.t; const g = addAff(s, id, LV.walk.aff); s.mental = clamp(s.mental + LV.walk.mental, 0, 100);
    return { ok: true, lines: [`호감 +${g}`, `멘탈 +${LV.walk.mental}`], msg: r.pick([`${jo(c.name, "과", "와")} 동네를 두 바퀴 돌았다. 편의점 아이스크림 하나를 나눠 먹었다. 돈은 거의 안 썼는데 제일 오래 웃었다.`, `집에서 영화를 틀어 놓고 반도 못 봤다. ${jo(c.name, "이", "가")} 먼저 잠들었다. 담요를 덮어 줬다.`, `${jo(c.name, "과", "와")} 한강까지 걸었다. 다리 밑에서 컵라면을 먹었다. 별 얘기 안 했는데 시간이 금방 갔다.`]) };
  }
  if (kind === "showwork") {
    if (!(s.sj?.active || []).length) return { ok: false, msg: "투잡을 하고 있을 때만 보여 줄 수 있어요" };
    if (x.workT === s.t) return { ok: false, msg: "이번 달엔 이미 같이 했다" };
    const why = need(1, 0); if (why) return { ok: false, msg: why };
    pay(1, 0); x.workT = s.t; x.dateT = s.t; const g = addAff(s, id, LV.work.aff); s.buff = s.buff || {}; s.buff.cafe = 1;
    const jn = D.SIDEJOBS[s.sj.active[0]]?.n || "투잡";
    return { ok: true, lines: [`호감 +${g}`, "다음 투잡 행동 효과 +30%"], msg: `${c.name}에게 ${jn} 일을 보여 줬다. 옆에서 보던 ${jo(c.name, "이", "가")} 팔을 걷었다. 둘이 하니 반나절 일이 두 시간에 끝났다.` };
  }
  if (kind === "anniv") {
    if (!x.anv) return { ok: false, msg: "이번 달에 챙길 기념일이 없어요" };
    const cash = x.anv.n === "100일" ? LV.anniv.cash[0] : LV.anniv.cash[1], why = need(1, cash); if (why) return { ok: false, msg: why };
    pay(1, cash, "기념일"); x.dateT = s.t; const nm = x.anv.n; x.anvDone = (x.anvDone || 0) + 1; delete x.anv; const g = addAff(s, id, LV.anniv.ok); s.mental = clamp(s.mental + 4, 0, 100);
    if (x.spouse) s.fam.happy = clamp(s.fam.happy + 6, 0, 100);
    log(s, `${jo(c.name, "과", "와")} ${nm}을 챙겼다.`, "love");
    return { ok: true, lines: [`${nm} · 호감 +${g}`, "멘탈 +4"], msg: `${nm}. 예약해 둔 식당 창가 자리에 앉았다. ${jo(c.name, "이", "가")} 달력 앱을 보여 줬다. 오늘 날짜에 하트가 그려져 있었다. 나만 기억한 게 아니었다.` };
  }
  return null;
}

// ── 달 마감: 기념일 · 까톡 · 조력자 사건
export function loveMonth(s, r, notes, scenes) {
  const B = box(s);
  // 기념일: 그 달에 챙기지 않으면 서운해한다
  for (const [id, x] of Object.entries(s.rel || {})) {
    if (!CHAR[id] || (!x.lover && !x.spouse)) { if (x.anv) delete x.anv; continue; }
    if (x.anv && x.anv.t <= s.t) { const g = addAff(s, id, LV.anniv.miss); notes.push(`${CHAR[id].name}: ${x.anv.n}을 그냥 넘겼다 · 호감 ${g}`); if (x.spouse) s.fam.happy = clamp(s.fam.happy - 5, 0, 100); delete x.anv; }
    const q = sinceInfo({ ...s, t: s.t + 1 }, id); // 다음 달 기준
    if (q && (q.months === 3 || (q.months > 0 && q.months % 12 === 0)) && !x.anv) { x.anv = { t: s.t + 1, n: q.months === 3 ? "100일" : `${q.months / 12}주년` }; notes.push(`${jo(CHAR[id].name, "과", "와")} 다음 달이 ${x.anv.n}이에요. 그 달 안에 챙겨야 해요`); }
  }
  chatMonth(s, r, scenes, B);
  helperMonth(s, r, scenes, B);
  if (D.LOVE_TENSION_ON) tensionMonth(s, r, notes, scenes); // 12-02 결혼 전 긴장 묶음
}
const isJon = (c) => /요[.?!~ ]|요$|니다|니까/.test( /* 12-14 "…있으십니까!" 말투(c110) */ `${c.lines?.hello || ""} ${c.lines?.gift || ""}`);
function chatScene(s, id, ch, friend) {
  const c = CHAR[id], Q = LV.chat.q, f = (x) => lvtFill(s, id, x); // 12-02 QA3: 자리표({me}·{n})를 채운다(배우자 까톡 2편에 {me}가 그대로 보이던 것)
  return { kind: "event", who: id, expr: "smile", tag: "까톡", chat: true, chatF: !!friend, title: `${c.name} · ${HL.chatTime(s, id, ch.time || "밤 10:30")}`, onChoose: "lv_chat", chatK: ch.k, text: (ch.msg || []).map(f).join("\n"),
    choices: [...ch.opts.map((o) => ({ t: f(o.t), eff: { aff: (o.q === 0 && !friend ? chatBadAff(s, id, ch.k) : null) ?? Q[o.q] ?? 0, mental: o.q === 2 ? 1 : 0 }, text: f(o.re), chatQ: o.q })), { t: "답하지 않는다", eff: { aff: friend ? -1 : LV.chat.ignore }, text: ch.ignore ? f(ch.ignore) : "읽고 답하지 않았다. 며칠 동안 연락이 없었다.", chatQ: -1 }] }; // 12-02 켜면 다툼·질투 까톡의 최악 답은 −6~−10
}
function chatMonth(s, r, scenes, B) {
  if (scenes.filter((q) => q.chat).length) return; let n = 0, nc = 0; const K = LV.chat; // 한 달에 연인 1편 + 두근두근 1편까지
  const ids = Object.entries(s.rel || {}).filter(([id, x]) => CHAR[id] && x.aff >= LV.crush && !x.affair && x.gone == null /* 12-14 떠난 사람 */).sort((a, b) => ((b[1].lover || b[1].spouse) ? 1 : 0) - ((a[1].lover || a[1].spouse) ? 1 : 0) || b[1].aff - a[1].aff);
  for (const [id, x] of ids) {
    if (n >= K.max) break; const c = CHAR[id], st = stageOf(s, id), love = st === "lover" || st === "spouse";
    if (st === "crush" && (s.fam?.spouse || Object.entries(s.rel).some(([q, y]) => q !== id && y.lover))) continue; /* 12-13 배우자·연인이 있으면 다른 사람의 두근두근 까톡은 안 온다 */ const dashed = false; // 12-12 사수도 두 번째 말 뒤에는 ♥라 두근두근 구간(st crush)이 생겼다. ◆인 동안에는 두근두근 까톡이 오지 않는다
    if (love || st === "crush" || dashed) {
      const sp = st === "spouse" && chatsOf(id).some((ch) => ch.when === "spouse"); // 12-02 배우자 까톡이 있는 사람은 결혼 뒤 그것(과 인생 사건 까톡)만, 없는 사람은 전처럼 연인 까톡
      const wOk = (ch) => sp ? ch.when === "spouse" || ch.when === "any" || (ch.when !== "crush" && !!(ch.hl || HL.DEF[id]?.chatHl?.[ch.k])) /* 12-02 QA3: 인생 사건 까톡(chats.json 의 chatHl 포함)은 결혼 뒤에도, 두근두근 까톡은 빼고 */ : love ? ch.when !== "crush" && ch.when !== "spouse" : ch.when !== "lover" && ch.when !== "spouse";
      const L = chatsOf(id).map((ch) => FIT.dressK(s, "chat", id, ch)).filter((ch) => ch && wOk(ch) && s.t - (x.chatSeen?.[ch.k] ?? -99) >= (sp ? K.againSp : K.again) && HL.chatOk(s, id, ch) && FIT.chatOk(s, id, ch)); // 11-25 hl 칸: 인생 사건 앞뒤로만 나오는 까톡
      const TM = L.filter((ch) => FIT.timed("chat", `${id}:${ch.k}`)); /* 12-13 때를 타는 까톡(결혼기념일·명절·백일)은 그달에 먼저 */ const hs = HL.chatStage(s, id, x); // 12-05 히로인은 확률 대신 단계마다 정해진 간격(heroine.js HLV.chat)
      if (!love && nc >= 1) continue; if (!L.length || !(hs ? HL.chatDue(s, id, hs) : r.chance(TM.length && love ? 0.8 : sp ? K.spouseP : love ? K.loverP : K.crushP))) continue; if (!love) nc++;
      const ch = r.pick(TM.length && love ? TM : L); (x.chatSeen = x.chatSeen || {})[ch.k] = s.t; scenes.push(chatScene(s, id, ch, false)); n++; if (hs) HL.chatDone(s, id);
    } else if (n === 0 && FCHATS.length && x.exT == null && r.chance(K.friendP)) {
      const tone = isJon(c) ? "jon" : "ban", P = c.personality || [];
      let L = FCHATS.filter((ch) => ch.tone === tone && (ch.k !== "army" || x.bond === "army") && s.t - (B.fseen[ch.k] ?? -99) >= 36 && FIT.friendOk(s, id, ch)); const fit = L.filter((ch) => (ch.fit || []).some((p) => P.includes(p))); if (fit.length) L = fit;
      if (!L.length) continue; const ch = r.pick(L); B.fseen[ch.k] = s.t; scenes.push(chatScene(s, id, ch, true)); n++;
    }
  }
}
// 조력자 사건: 그 사람의 분야 투잡을 하고 있을 때만
const jobOk = (s, board) => { const A = s.sj?.active || []; return board === "partyroom" ? A.includes("pr") : board === "consult" ? A.includes("cs") : board === "petsit" ? A.includes("petsit") : A.length > 0; }; // 12-02 펫시팅 조력자(태하진)는 펫시팅을 할 때만
export const helperGate = (c) => (c?.helper?.board === "partyroom" ? "파티룸을 할 때" : c?.helper?.board === "consult" ? "취업 컨설팅을 할 때" : c?.helper?.board === "petsit" ? "펫시팅을 할 때" : "투잡을 할 때");
export function helperTiers(s, id) { const c = CHAR[id], x = s.rel?.[id]; if (!c?.helper?.effect || c.helper.effect === "none") return null; return ["small", "ap", "big"].map((t) => { const e = HEV.find((q) => q.effect === c.helper.effect && q.tier === t); return e ? { tier: t, aff: e.aff - HL.hevCut(s, id), done: x?.hev?.[t] != null, on: jobOk(s, c.helper.board) } : null; }).filter(Boolean); }
function helperMonth(s, r, scenes, B) {
  if (!HEV.length || s.t - B.hevT < LV.hev.gap || s.t < LV.hev.first || scenes.some((q) => q.hev)) return;
  const C = [];
  for (const [id, x] of Object.entries(s.rel || {})) { const c = CHAR[id]; if (!c?.helper?.effect || !jobOk(s, c.helper.board) || HL.isHidden(s, id)) continue; for (const e of HEV) if (!(x.exT != null && !x.lover && !x.spouse) /* 12-13 헤어진 사람은 빼고 */ && e.effect === c.helper.effect && x.aff >= e.aff - HL.hevCut(s, id) && x.hev?.[e.tier] == null) C.push([id, e]); } // 11-25 히로인: 떠난 사람은 건너뛰고, 문턱을 낮춘 사람(hev)은 일찍 온다
  if (!C.length) return; const [id, e] = r.pick(C); if (!r.chance(LV.hev.p[e.tier] || 0.15)) return;
  const c = CHAR[id], x = s.rel[id], P = HEVP[id]?.[e.tier], pOk = P && Array.isArray(P.choices) && P.choices.length === e.choices.length && FIT.hevOk(s, id, e.tier, P) /* 12-13 같은 회사·재직 전제 글이 안 맞으면 공통 글로 */, fill = (t) => FIT.fork(s, String(t || "")).replace(/\{n\}/g, c.name), fx = (ef) => { if (!ef) return ef; const o = { ...ef }; if (o.boost && x.spouse) o.boost = { ...o.boost, pct: o.boost.pct * 1.2 }; return o; };
  (x.hev = x.hev || {})[e.tier] = s.t; B.hevT = s.t;
  scenes.push({ kind: "event", who: id, expr: "smile", tag: e.tier === "big" ? "인연 · 큰 건" : e.tier === "ap" ? "인연 · 일손" : "인연 · 호의", hev: e.id, onChoose: "lv_hev", once: "big", title: `${c.name} · ${pOk ? P.title : e.title}`, text: pOk ? P.text : fill(e.text),
    choices: e.choices.map((ch, i) => { const q = pOk ? P.choices[i] : null; return ch.check ? { t: q?.t || fill(ch.t), check: ch.check, ok: { text: q?.ok || fill(ch.ok?.text), eff: fx(ch.ok?.eff) }, ng: { text: q?.ng || fill(ch.ng?.text), eff: fx(ch.ng?.eff) } } : { t: q?.t || fill(ch.t), eff: fx(ch.eff), text: q?.text || fill(ch.text) }; }) });
}
export function helperDemo(s, tier) { // 화면 시험용
  for (const [id, x] of Object.entries(s.rel || {})) { const c = CHAR[id]; const e = HEV.find((q) => q.effect === c?.helper?.effect && q.tier === (tier || "big")); if (e) { const sc = []; x.aff = Math.max(x.aff, 80); const B = box(s); B.hevT = -99; const keep = s.sj.active; s.sj.active = [...new Set([...keep, "pr", "cs"])]; x.hev = {}; const r = { pick: () => [id, e], chance: () => true }; helperMonth(s, r, sc, B); s.sj.active = keep; return sc[0] || null; } }
  return null;
}
// 까톡 답 바꾸기: 지난 답의 호감 변화를 되돌리고 같은 까톡을 다시 연다
export function chatRedo(s, id) {
  const x = s.rel?.[id], L = x?.lastChat; if (!x || !L || L.q >= 2) return null;
  const ch = L.f ? FCHATS.find((q) => q.k === L.k) : chatsOf(id).find((q) => q.k === L.k); if (!ch) return null;
  x.aff = clamp(x.aff - L.d, 0, 100); delete x.lastChat; return chatScene(s, id, ch, L.f);
}
export function chatDemo(s, when) { for (const [id, x] of Object.entries(s.rel || {})) { const ch = (CHATS[id]?.chats || []).find((q) => q.when === (when || "crush")); if (ch) { x.aff = Math.max(x.aff, 60); return chatScene(s, id, ch, false); } } const id = Object.keys(CHATS).find((k) => CHAR[k]); if (!id) return null; return chatScene(s, id, CHATS[id].chats[0], false); }

export const LV_CHOOSE = {
  lv_hev(s, r, i, okv, sc) { touch(s, sc.who, sc, i); return []; },
  lv_gift(s, r, i, okv, sc) {
    const id = sc.who, x = s.rel[id], o = sc.gift?.[i]; if (!o) return [];
    if (s.cash - o.price < -creditRoom(s)) { s._sceneText = "지갑을 열어 보고 다시 내려놓았다. 이번 달은 무리다."; return ["돈이 모자라요"]; }
    s.cash -= o.price; addMoney(s, "exp", "선물", o.price); x.gift = s.t; x.last = s.t;
    const lw = D.LOVE_TENSION_ON ? (o.q === 2 ? learn(s, id, "l", (CHAR[id].likes || []).find((k) => giftName(k) === o.n)) : o.q === 0 ? learn(s, id, "d", (CHAR[id].dislikes || []).find((k) => giftName(k) === o.n)) : null) : null; // 12-02 선물 반응으로 알게 된다
    const G = LV.gift, v = o.q === 2 ? (o.price >= 30 ? G.big : o.price >= 10 ? G.hit : G.hit - 2) : o.q === 1 ? G.ok + (o.price >= 30 ? 2 : 0) : G.miss, g = addAff(s, id, v), n = CHAR[id].name;
    s._sceneText = o.q === 2 ? `${jo(n, "이", "가")} 포장을 풀다 멈췄다. "${CHAR[id].lines?.gift || "이걸 어떻게 알았어요?"}" 한참을 들여다봤다.` : o.q === 1 ? `${jo(n, "은", "는")} 고맙다고 했다. 무난한 선물에는 무난한 인사가 돌아온다.` : `${n}의 표정이 잠깐 굳었다. 고맙다는 말은 했지만 포장은 다시 닫혔다. 싫어하는 것을 골라 버렸다.`;
    return [`${o.n} −${o.price}만`, `${n} 호감 ${g >= 0 ? "+" : ""}${g}`, ...(lw ? [o.q === 2 ? `알게 됐다 · 좋아하는 것: ${lw}` : `알게 됐다 · 싫어하는 것: ${lw}`] : [])];
  },
  lv_chat(s, r, i, okv, sc) {
    const x = s.rel[sc.who], q = sc.choices[i]?.chatQ; if (!x) return [];
    x.lastChat = { k: sc.chatK, t: s.t, q: q ?? -1, d: sc.choices[i]?.eff?.aff || 0, f: !!sc.chatF }; // 까톡 답 바꾸기(돈 버는 자리)용
    if (D.LOVE_TENSION_ON && !sc.chatF) chatAfter(s, sc.who, sc.chatK, q); // 12-02 다툼·질투 까톡을 망치면 화해 장면
    if (q === 2) { x.chatGood = (x.chatGood || 0) + 1; if ((x.lover || x.spouse) && x.chatGood % LV.chat.streak === 0) { s.mental = clamp(s.mental + 5, 0, 100); return ["말이 잘 통하는 사이 · 멘탈 +5"]; } } else x.chatGood = 0;
    return [];
  },
};

// ═════════ 12-02 연애 1차 "결혼 전 긴장 묶음"(스위치 D.LOVE_TENSION_ON, 끄면 아래는 하나도 돌지 않는다) ═════════
// ① 마음 가리기: 연인 전 신호 6단계(sigOf) · 좋아함·싫어함은 만나면서 알게 됨(knownOf) · 결혼 성향은 연인 6개월 뒤
// ② 고백 타이밍: 사람마다 숨은 문턱 th(60~85). th−10 밑이면 진짜 거절(3달 냉각·호감 −8), th−10~th 는 확률, th 이상은 방식 궁합. 거절 연출(tease·shy·late)도 th 밑이면 30%는 진짜(다음 달에 안다)
//    설렘(65+)인데 6달 넘게 고백 안 하면 달마다 호감 −2(기다리다 지침)
// ③ 경쟁자: 연인 전 50+ 로 8달 넘게 끌면 등장(한 판에 한 명). 4달 안에 연인이 못 되면 놓침(친구로 남음, 연애 닫힘)
// ④ 연애 중: 연락하기는 데이트가 아니다. 1달 서운함 단서, 2달 위기. 위기 세 갈래(권태기·오해·질투) 단계 0~3, 3이면 이별(경고 두 번 뒤). 투잡 충돌 장면
// ⑤ 프러포즈 관문: 부모님 첫인사 → 돈 이야기 → 서로의 인생(사귄 지 8개월·호감 75부터 차례로). 셋 다 지나야 프러포즈. 실패하면 3~6달 냉각·반지값 절반
// 글: data/love_tension.json(GEN.LOVE_T, 공통) · data/love_person/<id>.json(GEN.LOVE_P, 인물별. 있으면 먼저 쓴다). 둘 다 없거나 덜 차도 기본 글로 돈다
// 상태: 사람마다 s.rel[id].tn, 판 전체 s.lvt(경쟁자 한 명). 없으면 만들어 쓴다(예전 저장도 그대로 열린다)
export const LVT = {
  cut: [15, 30, 50, 65, 80], blur: 4, sigN: ["관심 없음", "예의상", "궁금해함", "기다림", "설렘", "확신"],
  th: [60, 85], thB: [60, 80], thP: 5, gap: 10, cool: 3, real: -8, fake: 0.3, soft: -3, softCool: 2, minAff: 15, // 문턱: 씨앗으로 thB 안에서 고르고 성격으로 ±thP, th 안으로 자른다 · softCool: 대답을 미룬 뒤 다시 말할 수 있는 달(다음다음 달)
  late: { aff: 65, after: 6, cut: -2 },
  rival: { aff: 50, after: 8, p: 0.7, lateP: 0.25, left: 4, keep: 45, push: 3 }, // 지시서: 기다림(50+)으로 8달 넘게 · 기한 4달
  pre: { cut: 35, x: 0.35, cut2: 50, x2: 0.17 }, // 연인 전: 호감 35 넘으면 오르는 폭 x, 50(기다림) 넘으면 x2(감질맛)
  crisis: { gap: 2, goodGap: [4, 6] /* 12-02 '잘 넘긴' 대답으로 경고가 내려간 뒤 다음 위기까지 쉬는 달(저장 칸 rel[id].tn.cr.rest) */, bore: [12, 30], mis: 0.13, jeal: 0.06, jealEx: 0.09, eff: { good: 3, mid: -2, bad: -6 }, heal: 6, sore: -2, lastMid: 1 }, // lastMid: 마지막 위기에서 미지근한 답이 이별로 가는 몫
  clash: { gap: [8, 14], job: -8, date: 4, cash: 15 },
  gate: { months: 8, aff: 75, wait: 3, gap: 5, ok: 4, shaky: -6, debtX: 15000 }, // gap: 관문 하나를 넘고 다음 관문까지 쉬는 달
  prop: { aff: 75, cool: [3, 6], refund: 0.5 },
  ask: { p: 0.3, eff: { good: 4, mid: 1, bad: -3 } },
  story: { p: 0.45, eff: { good: 5, mid: 1, bad: -4 } },
  chat: { bad: [-6, -10] },
  wed: 6,
};
export const lvtOn = () => !!D.LOVE_TENSION_ON;
const LT = () => GEN.LOVE_T || {}, LPd = (id) => (GEN.LOVE_P || {})[id] || null;
const arrOk = (L) => Array.isArray(L) && L.length > 0;
// 12-05 말투 벌: 사귄 뒤 공통 글은 반말 벌이 바탕이고, 존댓말 인물이면 같은 자리의 존댓말 벌(_p)을 쓴다. 존댓말 벌이 없는 줄은 반말 벌 그대로(안전)
// 존댓말 인물: data/love_tension.json 의 jon 목록(연인 인사말 기준으로 가른 표). 연인 인사말이 없는 사람(바람 상대 등)은 첫인사(isJon)로 본다
export function jonOf(id) { const J = LT().jon; if (Array.isArray(J) && J.includes(id)) return true; if (!CHAR[id] || (GEN.LOVE_HELLO || {})[id]) return false; return isJon(CHAR[id]); }
const pv = (id, o, k) => (o && jonOf(id) && typeof o[k + "_p"] === "string" && o[k + "_p"] ? o[k + "_p"] : o?.[k]);
const JON_F = ["title", "text", "t", "textBad"];
function jonD(id, D0) { // 장면 한 편을 존댓말 벌로(title_p·text_p·choices[].t_p·text_p·textBad_p). 반말 인물이거나 벌이 없으면 그대로
  if (!D0 || !jonOf(id)) return D0;
  const sw = (o) => { if (!o || typeof o !== "object") return o; const q = { ...o }; for (const k of JON_F) if (typeof o[k + "_p"] === "string" && o[k + "_p"]) q[k] = o[k + "_p"]; return q; };
  const q = sw(D0); if (Array.isArray(D0.choices)) q.choices = D0.choices.map(sw); return q;
}
// 씨앗 해시 난수(0~1). 같은 판·같은 키면 늘 같은 값
const hr = (s, ...k) => hashStr(String(s.seed) + ":lvt:" + k.join(":")) / 4294967296;
// 12-03 hr 은 FNV 그대로라 마지막 글자(달)만 바뀌면 앞자리가 거의 같다(위기 글이 몇 번이고 같은 편). 새 고르기는 비트를 한 번 더 섞은 hmx 를 쓴다
const hmx = (s, ...k) => { let h = hashStr(String(s.seed) + ":lvt2:" + k.join(":")); h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const hpick = (s, L, ...k) => (arrOk(L) ? L[Math.floor(hr(s, ...k) * L.length)] : null);
const hpickJ = (s, id, name, ...k) => { const L = LT()[name]; if (!arrOk(L)) return null; const i = Math.floor(hr(s, ...k) * L.length), P = jonOf(id) ? LT()[name + "_p"] : null; return (Array.isArray(P) && typeof P[i] === "string" && P[i]) || L[i]; }; // 줄 묶음(sore·proposeFail): 같은 번째 줄의 존댓말 벌(<이름>_p)
const tnOf = (x) => (x.tn = x.tn || {});
const gbox = (s) => (s.lvt = s.lvt || {});
// 자리표: {n} {n:이} {n:은} {n:을} {n:과} {job} {me}
const JOP = { 이: ["이", "가"], 은: ["은", "는"], 을: ["을", "를"], 과: ["과", "와"] };
export function lvtFill(s, id, t) {
  const n = CHAR[id]?.name || "그 사람", jn = D.SIDEJOBS[(s.sj?.active || [])[0]]?.n || "투잡";
  return FIT.fork(s, String(t ?? "")).replace(/\{n(?::(이|은|을|과))?\}/g, (_, k) => (k ? jo(n, JOP[k][0], JOP[k][1]) : n)).replace(/\{job\}/g, jn).replace(/\{me\}/g, s.me?.name || "나");
}
// 숨은 문턱: 인생 씨앗과 성격으로(신중한 사람 높게, 직진형 낮게)
const SLOW = /신중|차분|꼼꼼|원칙|섬세|수줍|도도|과묵|깐깐|시크/, FAST = /직설|당당|열정|털털|발랄|유쾌|엉뚱|낙천|솔직/;
export function thOf(s, id) {
  const P = (CHAR[id]?.personality || []).join(" "), b = LVT.thB[0] + hr(s, "th", id) * (LVT.thB[1] - LVT.thB[0]);
  return Math.round(clamp(b + (SLOW.test(P) ? LVT.thP : 0) - (FAST.test(P) ? LVT.thP : 0), LVT.th[0], LVT.th[1]));
}
const lvOf = (a) => LVT.cut.filter((c) => a >= c).length;
export function isTaken(s, id) { if (!lvtOn()) return false; const x = s.rel?.[id]; if (!x?.tn?.lost || x.lover || x.spouse) return false; return !(HL.DEF[id] && s.hl?.[id]?.exRe != null); } // 놓친 사람(히로인은 재회 장면을 본 뒤 다시 열린다)
const romOk = (s, id) => { const c = CHAR[id], x = s.rel?.[id]; return !!c && !!x && isRomanceable(s, c) && !x.lover && !x.spouse && !x.affair; };
// 연인 전 호감이 오르는 폭(core.addAff 가 부른다). 꺼져 있으면 1
export function preMult(s, id) { if (!lvtOn()) return 1; const x = s.rel?.[id]; if (!x || x.lover || x.spouse || x.affair || (!heartOpen(s, id) && !(id === s.flags?.sasu && isRomanceable(s, CHAR[id]))) || x.aff < LVT.pre.cut) return 1; /* 12-12 ◆인 사수도 다른 연애 상대처럼 천천히 오른다(전에는 안 걸려 몇 배 빨랐다) */ return x.aff >= (LVT.pre.cut2 ?? 999) ? LVT.pre.x2 ?? LVT.pre.x : LVT.pre.x; }
const SIG0 = [["답장이 하루 뒤에 왔다. 읽음 표시는 금방 떴는데.", "인사만 하고 지나갔다."], ["답장은 오는데 짧다. \"네 ㅎㅎ\"", "물어보는 말에만 답한다."], ["가끔 질문이 돌아온다. \"그건 어땠어요?\"", "지난번 한 얘기를 기억하고 있었다."], ["답장이 금방 온다. 이모티콘이 하나씩 붙는다.", "주말 얘기를 슬쩍 물어본다."], ["먼저 \"뭐 해요?\"가 온다.", "헤어질 때 한 번 더 뒤돌아본다."], ["잘 자라는 까톡이 먼저 온다.", "내 일정을 나보다 잘 안다."]];
function sigLines(s, id, lv) { const P = LPd(id)?.sig?.[lv], T = LT().sig?.[lv]; return arrOk(P) ? P : arrOk(T) ? T : SIG0[lv]; }
// ═════════ 12-13 뜨뜻미지근(대표 지시: "하트인 상대는 호감이었다가 너무 오랫동안 대화하지 않으면 뜨뜻미지근한 관계") ═════════
// 대상: 연애가 되는 ♥ 상대 가운데 '기다림'(호감 50)까지 갔던 사람. 연인·배우자(따로 위기 규칙이 있다)·전 연인·놓친 사람·대답을 기다리는 사람·같이 일하는 조력자와 팀·멀리 떠난 사람은 빠진다.
// 대화 = 말 걸기 · 밥 · 술 · 선물 · 연락하기 · 까톡에 답하기. 달마다 마감(core.js peopleMonth)에서 본다: warn 달 귀띔 → gap 달 뜨뜻미지근(호감은 cap 까지 내려가고 고백·두근두근 까톡·경쟁자가 멈춘다).
// 풀기: 만난 달 2점 · 연락만 한 달 1점, need 점이면 식기 전 호감에서 back 만 뺀 자리로 돌아온다. 그대로 두면 달마다 1씩 빠져 end 밑에서 그냥 아는 사이가 된다.
// 저장: rel.tn.wm 가까웠던 적 · rel.tn.lkB 세기 시작한 달 · rel.tn.lk { t 식은 달, a 식기 전 호감, p 풀린 점수 } · s.lvt.lk0 이 규칙으로 처음 넘긴 달(예전 저장에서 한꺼번에 식지 않게)
export const LUKE = { on: !(typeof process !== "undefined" && process.env?.LUKE === "0"), n: "뜨뜻미지근", warm: 50, keep: 40, warn: 4, gap: 6, cap: 44, need: 3, back: 5, end: 30, soft: 12 /* 연애·결혼 중에는 이만큼만 내린다(친구로서 쌓은 호감까지 잃지 않게) */ };
export const lukeOf = (s, id) => (LUKE.on && lvtOn() ? (s.rel?.[id]?.lover || s.rel?.[id]?.spouse || s.rel?.[id]?.affair ? null : s.rel?.[id]?.tn?.lk || null) : null);
export const touch = (s, id, sc, i) => { const x = s.rel?.[id]; if (x && !/답하지 않|모른 척|답장을 미룬|읽고 만다/.test(sc?.choices?.[i]?.t || "")) tnOf(x).sp = s.t; }; // 만나거나 답했는데 last 를 안 적는 자리(점심·인생 사건 까톡·질문·조력자 사건·옛 동료 까톡)가 부른다(12-13 QA)
const spoke = (x) => Math.max(x.last ?? -99, x.tn?.sp ?? -99, x.pingT ?? -99, x.lastChat && x.lastChat.q >= 0 ? x.lastChat.t : -99); // 마지막으로 말을 나눈 달
const LUKE_SIG = ["까톡 창이 한참 아래로 내려가 있다. 올리는 데 손가락이 세 번 움직였다.", "답장은 온다. 다음 날에, 한 줄로.", "프로필 사진이 바뀐 걸 이제 알았다. 바뀐 지 석 달 됐단다.", "할 말이 없는 건 아닌데, 첫 줄을 뭐라고 쓸지 모르겠다.", "길에서 보면 반갑게 인사는 할 것 같다. 거기까지다.", "이모티콘이 사라졌다. 대신 마침표가 생겼다."];
const LUKE_THAW = ["답장에 물음표가 하나 붙었다. 다시 궁금해진 모양이다.", "오랜만이라 처음 5분은 어색했다. 나중 5분은 괜찮았다.", "예전 얘기를 하다가 같은 데서 웃었다."];
const LUKE_WARN = ["요즘 통 연락이 없었다. 마지막 까톡이 몇 달 전이다", "요즘 어떻게 지내는지 모르겠다. 물어본 지 오래됐다", "보려고 했는데 또 한 달이 지났다"];
const LUKE_BACK = ["다시 예전처럼 말이 길어졌다. 끊자는 말을 둘 다 안 했다", "답장이 금방 왔다. 예전 그 속도다", "헤어질 때 다음에 볼 날을 먼저 정했다"];
const LUKE_TX = [
  (n, j) => `${n}에게 줄 게 있어서 까톡 창을 찾았다. 안 보인다. 한참 내려가니 택배 알림 밑에 있었다.\n\n잘 지내냐고 보냈다. 답은 다음 날 왔다. ${j ? "\"네, 잘 지내요.\"" : "\"응, 잘 지내.\""} 되묻는 말은 없었다.`,
  (n, j) => `우연히 ${jo(n, "을", "를")} 봤다. 둘 다 반갑게 손을 들었다. 그다음 할 말이 떠오르지 않았다.\n\n${j ? "{나}\"바쁘시죠?\"" : "{나}\"바쁘지?\""} 그렇다고 했다. 대화는 거기서 끝났다. 예전에는 막차를 놓치던 사이다.`,
  (n) => `${n}의 프로필에 여행 사진이 올라왔다. 간다는 얘기를 못 들었다. 생각해 보니 물어본 적도 없었다.\n\n하트를 누를까 하다가 말았다. 누르면 몇 달 만의 연락이 하트 하나가 된다.`,
  (n, j) => `${n}의 이름이 휴대폰에 떴다. 잠깐 두근했다가 읽어 보니 단체 공지였다.\n\n따로 답장을 썼다. ${j ? "{나}\"아, 네! 감사해요.\"" : "{나}\"어, 고마워!\""} 느낌표가 붙었는데 멀게 들렸다.`,
];
const lukeLine = (s, id) => hpick(s, lukeOf(s, id)?.p ? LUKE_THAW : LUKE_SIG, "lks", id, s.t);
export function lukeScene(s, id) {
  const n = CHAR[id].name, T = LUKE_TX[Math.floor(hr(s, "lkx", id, s.t) * LUKE_TX.length)];
  return { kind: "event", who: id, expr: "neutral", tag: "사이가 식었다", title: `${n} · ${LUKE.n}`, text: T(n, jonOf(id)), onChoose: "lv_luke", best: [], choices: [
    { t: "미안하다고, 요즘 바빴다고 한다", eff: {}, text: "바빴다는 말은 사실이었다. 보내고 보니 다들 하는 말이기도 했다. 그래도 답장은 조금 길게 왔다." },
    { t: "이번 주에 보자고 한다", check: { stat: "charm", dc: 45 }, ok: { text: "날짜가 바로 잡혔다. 커피 한 잔에 두 시간이 갔다. 식은 건 커피였다.", eff: {} }, ng: { text: "\"이번 주는 좀 어려운데.\" 다음 주 얘기는 없었다.".replace("어려운데.", jonOf(id) ? "어려운데요." : "어려운데."), eff: { mental: -2 } } },
    { t: "그냥 둔다", eff: {}, text: "휴대폰을 뒤집어 놓았다. 사이는 보통 이렇게, 아무 일 없이 멀어진다." }] };
}
export function lukeMonth(s, notes, scenes) {
  if (!LUKE.on || !lvtOn()) return; const G = gbox(s); if (G.lk0 == null) G.lk0 = s.t;
  const quiet = !!s.fam?.spouse || Object.values(s.rel || {}).some((q) => q.lover), warn = []; // 만나는 사람이 있으면 조용히 식는다
  for (const [id, x] of Object.entries(s.rel || {})) {
    const c = CHAR[id], T0 = x.tn; if (!c) continue;
    if (x.lover || x.spouse || x.affair || x.exT != null || !romOk(s, id) || !heartOpen(s, id) || isTaken(s, id)) { if (T0?.lk) delete T0.lk; if (T0?.wm) delete T0.wm; continue; }
    if (x.aff < LUKE.warm && !T0?.wm && !T0?.lk) continue;
    const T = tnOf(x); if (x.aff >= LUKE.warm) T.wm = 1;
    const with2 = x.helper || (s.ab?.tm?.ids || []).includes(id);
    if (with2 && T.lk) { x.aff = clamp(Math.max(x.aff, T.lk.a - LUKE.back), 0, 100); delete T.lk; T.lkB = s.t; continue; } // 같이 일하게 된 사람은 바로 풀린다(12-13 QA: 영영 안 풀리던 것)
    if (!T.lk && (HL.isAway(s, id) || with2 || x.cfBack != null || T.rj)) { T.lkB = s.t; continue; }
    const m = s.t - Math.max(spoke(x), T.lkB ?? -99, G.lk0), K = T.lk;
    if (K) {
      if (spoke(x) >= s.t && K.t < s.t) { K.p += (x.last ?? -99) >= s.t ? 2 : 1;
        if (K.p >= LUKE.need) { x.aff = clamp(Math.max(x.aff, K.a - LUKE.back, LUKE.warm), 0, 100); delete T.lk; T.wm = 1; notes.push(`${c.name}: ${hpick(s, LUKE_BACK, "lkb", id, s.t)}`); log(s, `${jo(c.name, "과", "와")} 다시 가까워졌다.`, "love"); continue; } }
      if (x.aff < LUKE.end) { delete T.lk; delete T.wm; }
      continue;
    }
    if (!T.wm) continue; if (x.aff < LUKE.keep) { delete T.wm; continue; }
    if (m >= LUKE.gap) { T.lk = { t: s.t, a: Math.round(Math.max(x.aff, LUKE.warm)), p: 0 }; x.aff = quiet ? Math.max(Math.min(x.aff, LUKE.cap), x.aff - LUKE.soft) : Math.min(x.aff, LUKE.cap); if (s.lvt?.rv?.id === id) s.lvt.rv = null; /* 경쟁자도 멈춘다 */ delete T.s50; delete T.s65; delete T.late;
      if (!quiet) log(s, `${jo(c.name, "과", "와")} 뜨뜻미지근한 사이가 됐다.`, "love");
      if (!quiet && !scenes.some((q) => q.kind === "event" || BIGQ(q))) scenes.push(lukeScene(s, id)); else if (!quiet) notes.push(`${c.name}: 오래 말을 안 했더니 뜨뜻미지근한 사이가 됐다`); }
    else if (m === LUKE.warn && !quiet) warn.push(id);
  }
  if (warn.length) notes.push(`${CHAR[warn[0]].name}${warn.length > 1 ? ` 외 ${warn.length - 1}명` : ""}: ${hpick(s, LUKE_WARN, "lkw", s.t)}`);
}
// ── 화면 약속(엔진 → 화면). 꺼져 있거나 해당 없으면 null
export function sigOf(s, id) {
  if (!lvtOn()) return null; const x = s.rel?.[id]; if (!romOk(s, id) || isTaken(s, id) || !heartOpen(s, id)) return null; // 12-12 ◆인 회사 사람(사수 포함)은 마음 신호가 없다(전에는 처음부터 연애 상대처럼 신호가 떴다)
  if (lukeOf(s, id)) return { lv: 2, n: LUKE.n, blur: false, alt: null, line: lukeLine(s, id), late: false, luke: 1 };
  const a = x.aff, lv = lvOf(a), N = LVT.sigN;
  let alt = null; for (const c of LVT.cut) if (Math.abs(a - c) <= LVT.blur) { const o = a >= c ? LVT.cut.indexOf(c) : LVT.cut.indexOf(c) + 1; alt = N[o]; break; }
  const blur = !!alt && alt !== N[lv];
  const T = tnOf(x), late = T.late && T.late <= s.t, useLv = blur && hr(s, "sigb", id, s.t) < 0.5 ? N.indexOf(alt) : lv;
  const L = late && arrOk(LT().late) && hr(s, "sigl", id, s.t) < 0.6 ? LT().late : sigLines(s, id, useLv);
  const line = L ? lvtFill(s, id, hpick(s, L, "sig", id, s.t)) : null;
  return { lv, n: N[lv], blur, alt: blur ? alt : null, line, late: !!late };
}
export function knownOf(s, id) {
  if (!lvtOn()) return null; const x = s.rel?.[id], c = CHAR[id]; if (!x || !c) return null; const K = tnOf(x).kn || {};
  const wed = !!x.spouse || (!!x.lover && s.t - (x.loverSince ?? s.t) >= LVT.wed);
  return { likes: [...(K.l || [])], dislikes: [...(K.d || [])], notes: [...(K.n || [])], nL: (c.likes || []).length, nD: (c.dislikes || []).length, wed };
}
export function rivalOf(s, id) { if (!lvtOn()) return null; const R = s.lvt?.rv; if (!R || R.id !== id || s.rel?.[id]?.lover) return null; return { left: Math.max(0, R.end - s.t), how: R.how || "소문" }; }
export function crisisOf(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x?.lover || x.spouse) return null; const C = tnOf(x).cr || {}; return { lv: C.lv || 0, kind: C.kind || null }; }
export function soreOf(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x?.lover || x.spouse) return null; return Math.max(0, s.t - (x.dateT ?? x.last ?? s.t)); }
const GATES = [["parents", "부모님 첫인사"], ["money", "돈 이야기"], ["life", "서로의 인생"]];
function gateSt(s, id, k) { const x = s.rel[id], G = tnOf(x).g || {}; if (k === "life" && HL.DEF[id] && s.hl?.[id]) return { st: "ok" }; if (k === "parents" && [].concat(HL.DEF[id]?.gate?.parents || []).some((b) => s.hl?.[id]?.B?.[b] !== undefined)) return { st: "ok" }; /* 12-21 히로인 장면에서 이미 부모님을 만났으면 첫인사 관문은 통과 */ return G[k] || { st: "todo" }; } // 히로인은 그 사람의 갈림길(인생 사건, 프러포즈 때 먼저 뜬다)이 관문 ③을 대신한다
export function gatesOf(s, id) {
  if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x?.lover || x.spouse) return null;
  return GATES.map(([k, n]) => { const g = gateSt(s, id, k); return { k, n, st: g.st, at: g.st === "wait" || g.st === "fail" ? (g.t ?? s.t) + LVT.gate.wait : null }; });
}
export function gatesOpen(s, id) { const x = s.rel?.[id]; return !!x?.lover && s.t - (x.loverSince ?? s.t) >= LVT.gate.months && x.aff >= LVT.gate.aff; }
export function canPropose(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x?.lover || x.spouse) return false; return ((HL.isAway(s, id) && gatesOpen(s, id)) /* 12-21 멀리 있는 연인은 관문 장면이 안 오니 때가 되면 프러포즈할 수 있다 */ || gatesOf(s, id).every((g) => g.st === "ok")) && !((tnOf(x).pf ?? -1) > s.t); }
export function proposeCool(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; return x ? Math.max(0, (x.tn?.pf ?? 0) - s.t) : 0; }
export function confessCool(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x) return 0; return Math.max(0, (x.tn?.cool ?? 0) - s.t); }
// 연애 기질(12-02 대표 "위기도 성격 따라 다 다르게"): patience 서운함 한계 · jealous 질투 속도 · bore 권태기 · forgive 풀리는 속도
// 인물별 글(love_person temper)이 있으면 그것, 없으면 성격 태그로, 그것도 없으면 mid. 연애 4개월쯤 지나야 화면에 보인다(known)
const TMP = { patience: [["high", /성실|털털|낙천|여유|의리|차분/], ["low", /섬세|수줍|도도/]], jealous: [["fast", /섬세|도도|깐깐/], ["slow", /털털|낙천|시크|여유|무뚝뚝|의리/]], bore: [["easy", /엉뚱|유쾌|야망/], ["rare", /다정|성실|꼼꼼|의리/]], forgive: [["quick", /낙천|유쾌|털털|다정/], ["grudge", /도도|깐깐|단호|시크/]] };
const TMP_OK = { patience: ["high", "mid", "low"], jealous: ["fast", "mid", "slow"], bore: ["easy", "mid", "rare"], forgive: ["quick", "mid", "grudge"] };
export const TEMPER = { patience: { high: 4, mid: 3, low: 2 }, jealous: { fast: [1.5, 5], mid: [1, 6], slow: [0.3, 10] }, bore: { easy: [8, 20, 1], mid: [12, 30, 1], rare: [18, 36, 0.6] }, forgive: { quick: 6, mid: 9, grudge: 12 }, known: 4 }; // 12-02 대표 "서운함·질투 빠른 사람도 더 길게 쌓이게": 서운함 한계 1·2·3 → 2·3·4달, 질투 빠름 2.5배·2달 → 1.5배·5달
export function temperRaw(id) {
  const P = (CHAR[id]?.personality || []).join(" "), F = LPd(id)?.temper || {}, o = {};
  for (const k of Object.keys(TMP)) { const v = F[k]; o[k] = TMP_OK[k].includes(v) ? v : (TMP[k].find(([, re]) => re.test(P)) || ["mid"])[0]; }
  o.note = typeof F.note === "string" ? F.note : ""; return o;
}
export function temperOf(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; if (!x || !CHAR[id] || !isRomanceable(s, CHAR[id])) return null; return { ...temperRaw(id), known: !!x.spouse || (!!x.lover && s.t - (x.loverSince ?? s.t) >= TEMPER.known) }; }
const patOf = (s, id) => { const p = temperRaw(id).patience; return TEMPER.patience[p] + (p === "high" && hr(s, "pat", id, s.rel[id]?.loverSince ?? 0) < 0.5 ? 1 : 0); }; // high 는 4~5달
export function lateOf(s, id) { if (!lvtOn()) return null; const x = s.rel?.[id]; return !!(x?.tn?.late && x.tn.late <= s.t); }
// 좋아함·싫어함 알게 되기(약속·데이트·선물 반응·질문)
export function learn(s, id, kind, what) {
  if (!lvtOn()) return null; const x = s.rel?.[id], c = CHAR[id]; if (!x || !c) return null; const K = (tnOf(x).kn = x.tn.kn || { l: [], d: [] }); K.l = K.l || []; K.d = K.d || [];
  const L = kind === "d" ? K.d : K.l, src = kind === "d" ? c.dislikes || [] : c.likes || [];
  let w = what; if (w === "?") { /* "?" = 아직 모르는 것 하나를 고른다 */ const rest = src.filter((q) => !L.includes(q)); if (!rest.length) return null; w = rest[Math.floor(hr(s, "learn", id, s.t, L.length) * rest.length)]; }
  if (!w || L.includes(w) || !src.includes(w)) return null; L.push(w); return w;
}
const knows = (s, id, k, w) => !!s.rel?.[id]?.tn?.kn?.[k]?.includes(w);
export function knownLike(s, id, w) { return !lvtOn() || knows(s, id, "l", w); }
// 말 걸기·약속 때 그 사람이 꺼내는 말(인물별 talk 주제 돌려쓰기, 같은 줄 연달아 금지). 없으면 null
// 12-13 대표 "처음 본 애한테 고백하는 말을 한다": 줄마다 몇 단계부터 꺼내는지(data/line_gate.json → GEN.LINE_GATE {id: {"worry.0": "friend"|"crush"}}). 없으면 아무 때나
export function gateOk(s, id, key) { const m = (GEN.LINE_GATE || {})[id]?.[key]; if (!m) return true; const x = s.rel?.[id]; if (!x) return false; if (x.lover || x.spouse) return true; if (m === "friend") return (x.aff || 0) >= 20; if (m === "crush") return (x.aff || 0) >= LV.crush && heartOpen(s, id) && !isTaken(s, id); return false; }
export function talkLine(s, id, o) { // 12-16 o.noAsk: 묻는 줄은 빼고 { k: 주제, l: 글 } 로 준다(core.js plainTalkQ 가 주제에 맞는 대답을 고른다). 없으면 예전 그대로 글만
  if (!lvtOn()) return null; const P = LPd(id)?.talk, x = s.rel?.[id]; if (!P || !x) return null;
  const lv = x.lover || x.spouse, keys = Object.keys(P).filter((k) => arrOk(P[k]) && (k !== "us" || lv)); /* 12-13 사귀는 말은 연인·배우자만 */ if (!keys.length) return null; const T = tnOf(x), all = [];
  for (const k of keys) P[k].forEach((l, i) => { if (!FIT.staleCo(s, id, l) && gateOk(s, id, `${k}.${i}`) && !(o?.noAsk && /\?/.test(l.replace(/'[^']*'/g, "")))) all.push([k + i, l]); }); if (!all.length) return null;
  const pool = all.filter(([k]) => k !== T.tl && !(T.tk || []).includes(k)); const L = pool.length ? pool : all.filter(([k]) => k !== T.tl);
  const [k, l] = L[Math.floor(hr(s, "talk", id, s.t, (T.tk || []).length) * L.length)] || all[0];
  T.tl = k; T.tk = [...(T.tk || []), k].slice(-Math.max(1, all.length - 1)); return o ? { k: k.replace(/\d+$/, ""), l: lvtFill(s, id, l) } : lvtFill(s, id, l);
}
// 12-02 말 걸기 무난한 답: 그 사람 talk 글 가운데 하나(방금 꺼낸 말 avoid 는 빼고). 긴장 묶음이 꺼져 있어도 글이 있으면 쓴다. 없으면 null
export function talkAny(s, id, avoid) {
  const P = LPd(id)?.talk; if (!P || !s.rel?.[id]) return null;
  const lv = s.rel[id].lover || s.rel[id].spouse, all = Object.entries(P).filter(([k, v]) => arrOk(v) && (k !== "us" || lv)).flatMap(([k, v]) => v.filter((l, i) => gateOk(s, id, `${k}.${i}`))).filter((l) => !FIT.staleCo(s, id, l)).map((l) => lvtFill(s, id, l)).filter((l) => l && l !== avoid); if (!all.length) return null;
  return all[Math.floor(hr(s, "tany", id, s.t, s.rel[id].talks?.[s.t] || 0) * all.length)];
}
export function dateLine(s, id) { if (!lvtOn()) return null; const L = LPd(id)?.date, x = s.rel?.[id]; if (!arrOk(L) || !x) return null; const T = tnOf(x); let i = Math.floor(hr(s, "date", id, s.t) * L.length); if (L.length > 1 && i === T.dl) i = (i + 1) % L.length; T.dl = i; return lvtFill(s, id, L[i]); }

// ── core.js 가 넘겨 주는 손(이별·연인 되기 같은 core 안쪽 함수)
let H = {};
export function setHooks(o) { H = { ...H, ...o }; }
// 장면 꼴: 글 데이터 장면({id,title,text,choices:[{key,t,text}]})을 엔진 장면으로. eff 는 key 로 엔진이 정한다
export function mkScene(s, id, D0, o) {
  D0 = jonD(id, D0); // 12-05 말투 벌
  const c = CHAR[id], ch = (D0?.choices || []).filter((q) => q && q.t && q.key);
  if (!D0?.text || !ch.length) return null;
  const order = o.shuffle ? ch.map((q, i) => [q, hr(s, "sh", o.fn, id, s.t, i)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]) : ch;
  return { kind: "event", who: id, expr: o.expr || "neutral", tag: o.tag || "연애", best: [], title: `${c?.name || ""} · ${lvtFill(s, id, D0.title || o.title || "")}`, text: lvtFill(s, id, D0.text) + (o.add ? " " + o.add : ""), onChoose: o.fn, lvt: o.data || {},
    choices: order.map((q) => ({ t: lvtFill(s, id, q.t), key: q.key, eff: { ...(o.eff?.[q.key] || {}) }, text: lvtFill(s, id, q.text || ""), ...(q.textBad ? { textBad: lvtFill(s, id, q.textBad) } : {}) })) };
}
const D_CRISIS = {
  bore: { title: "요즘 우리", text: "{n:이} 휴대폰을 보다가 말했다. \"요즘 우리 좀 그렇지 않아? 만나도 각자 화면만 보는 것 같아.\"", text_p: "{n:이} 휴대폰을 보다가 말했다. \"요즘 우리 좀 그렇지 않아요? 만나도 각자 화면만 보는 것 같아요.\"", choices: [{ key: "good", t: "휴대폰을 엎어 두고 이번 주말 계획부터 같이 짠다", text: "오랜만에 둘이 같은 지도를 들여다봤다." }, { key: "mid", t: "\"다들 그렇대. 괜찮아\"", t_p: "\"다들 그렇대요. 괜찮아요\"", text: "{n:은} 고개를 끄덕였지만 표정은 그대로였다." }, { key: "bad", t: "\"피곤해서 그래. 나중에 얘기하자\"", t_p: "\"피곤해서 그래요. 나중에 얘기해요\"", text: "그날 밤 까톡은 오지 않았다." }] },
  misun: { title: "그 연락 누구야?", text: "늦은 밤 내 휴대폰에 알림이 연달아 떴다. 일 때문에 온 연락이었는데 {n:이} 화면을 봤다. \"이 시간에? 누군데?\"", text_p: "늦은 밤 내 휴대폰에 알림이 연달아 떴다. 일 때문에 온 연락이었는데 {n:이} 화면을 봤다. \"이 시간에요? 누군데요?\"", choices: [{ key: "good", t: "화면을 그대로 보여 주고 무슨 일인지 설명한다", text: "다 듣고 나서야 {n:이} 웃었다. \"미안, 괜히.\"", text_p: "다 듣고 나서야 {n:이} 웃었다. \"미안해요, 괜히.\"" }, { key: "mid", t: "\"일이야\" 하고 넘긴다", t_p: "\"일이에요\" 하고 넘긴다", text: "대화는 끝났지만 공기는 조금 남았다." }, { key: "bad", t: "\"뭘 그런 걸 신경 써?\"", t_p: "\"뭘 그런 걸 신경 써요?\"", text: "{n:은} 아무 말 없이 먼저 일어났다." }] },
  jeal: { title: "전 애인의 연락", text: "옛날 사람에게서 \"잘 지내?\" 한 줄이 왔다. 하필 {n:과} 같이 있을 때였다.", choices: [{ key: "good", t: "그 자리에서 답하지 않고 {n}에게 먼저 말한다", text: "{n:이} 잠깐 말이 없다가 손을 잡았다." }, { key: "mid", t: "짧게 답하고 화면을 끈다", text: "\"답은 했네.\" 한마디가 오래 남았다.", text_p: "\"답은 했네요.\" 한마디가 오래 남았다." }, { key: "bad", t: "몰래 답장을 보낸다", text: "그걸 {n:이} 봤다." }] },
};
const D_GATE = {
  parents: { title: "부모님 첫인사", text: "{n}의 부모님과 처음 밥을 먹는 날. 식당 문 앞에서 {n:이} 내 넥타이를 한 번 더 고쳐 줬다.", choices: [{ key: "ok", t: "긴장한 그대로 솔직하게 내 얘기를 한다", text: "아버님이 술잔을 채워 주셨다. 통과한 것 같다." }, { key: "delay", t: "\"아직 준비가 덜 됐다\"며 날을 미룬다", text: "{n:은} 괜찮다고 했다. 날짜는 석 달 뒤로 밀렸다." }, { key: "shaky", t: "잘 보이려고 하지 않은 말까지 보탠다", text: "돌아오는 차 안이 조용했다. \"그 얘긴 왜 했어?\"", text_p: "돌아오는 차 안이 조용했다. \"그 얘긴 왜 했어요?\"" }] },
  money: { title: "돈 이야기", text: "{n:이} 노트를 펼쳤다. \"우리 둘이 모은 돈 다 까 볼까? 빚이랑 투잡 수입까지.\"", text_p: "{n:이} 노트를 펼쳤다. \"우리 둘이 모은 돈 다 까 볼까요? 빚이랑 투잡 수입까지요.\"", choices: [{ key: "ok", t: "통장과 빚을 한 줄도 빼지 않고 적는다", text: "숫자가 다 적힌 노트를 둘이 한참 봤다. 생각보다 무섭지 않았다." }, { key: "delay", t: "\"다음 달에 정리해서 보여 줄게\"", t_p: "\"다음 달에 정리해서 보여 줄게요\"", text: "{n:은} 노트를 덮었다. 다음 달이 석 달이 됐다." }, { key: "shaky", t: "빚 한 줄은 빼고 적는다", text: "{n:은} 숫자를 보다가 고개를 들었다. 뭔가 비는 걸 아는 얼굴이었다." }] },
  life: { title: "서로의 인생", text: "{n:이} 조심스럽게 말했다. \"나 다른 도시로 가게 될 것 같아. 너는 어떻게 하고 싶어?\"", text_p: "{n:이} 조심스럽게 말했다. \"다른 도시로 가게 될 것 같아요. 어떻게 하고 싶어요?\"", choices: [{ key: "follow", t: "\"같이 가자. 방법은 찾으면 돼\"", t_p: "\"같이 가요. 방법은 찾으면 돼요\"", text: "{n:이} 한참 웃었다. 울면서." }, { key: "long", t: "\"장거리로 해 보자\"", t_p: "\"장거리로 해 봐요\"", text: "\"그래, 해 보자.\" 대답은 했는데 둘 다 자신은 없었다.", text_p: "\"그래요, 해 봐요.\" 대답은 했는데 둘 다 자신은 없었다." }, { key: "hold", t: "\"가지 말라고 하면 안 돼?\"", t_p: "\"가지 말라고 하면 안 돼요?\"", text: "{n:은} 대답 대신 내 손을 오래 잡고 있었다." }] },
  sideq: { title: "그 부업은 언제까지?", text: "상견례 자리. 국을 뜨시던 {n}의 아버님이 숟가락을 내려놓으셨다. \"그 부업은 언제까지 할 생각인가?\"", choices: [{ key: "proof", t: "숫자로 지금과 계획을 차분히 말씀드린다", text: "아버님이 고개를 끄덕이셨다. \"계획이 있으면 됐네.\"" }, { key: "cut", t: "\"결혼하면 줄일 생각입니다\"", text: "\"그래, 두고 보세.\" 대답은 반쯤 열려 있었다." }, { key: "stand", t: "\"평생 할 겁니다\"", text: "어머님이 {n}의 손을 꼭 잡으셨다. 식탁이 조용해졌다." }] },
};
const D_RIVAL = { id: "rv_def", title: "처음 보는 얼굴", text: "{n}의 인별에 처음 보는 사람과 찍은 사진이 올라왔다. 둘이 같은 컵을 들고 있다.", choices: [{ key: "push", t: "이번 주 안에 따로 보자고 한다", text: "답장은 바로 왔다. \"좋아요.\"" }, { key: "wait", t: "모른 척한다", text: "좋아요를 누르려다 말았다." }] };
const D_CLASH = { title: "급한 일과 약속", text: "{n:과} 오래전에 잡아 둔 저녁 약속. 출발하려는데 {job} 쪽에서 급한 연락이 왔다. 지금 안 가면 손님 하나를 놓친다.", choices: [{ key: "job", t: "\"미안, 오늘만\" 하고 일하러 간다", t_p: "\"미안해요, 오늘만요\" 하고 일하러 간다", text: "일은 잘 끝났다. 까톡 창은 조용했다." }, { key: "date", t: "일은 내일로 미루고 약속 장소로 간다", text: "{n:이} 먼저 와서 손을 흔들었다. 손님 하나는 다른 데로 갔다." }] };
const D_CLASH_CO = { title: "야근과 약속", text: "{n:과} 잡아 둔 저녁. 퇴근 10분 전에 팀장님이 불렀다. {지문}\"오늘 이거 끝내고 가지?\"" /* 12-06 {지문}: 팀장 말이 연인 말풍선으로 그려지지 않게 */, choices: [{ key: "job", t: "남아서 끝낸다", text: "보고서는 끝났다. 약속은 끝나 있었다." }, { key: "date", t: "\"내일 아침 일찍 하겠습니다\" 하고 나온다", text: "팀장님 표정이 조금 굳었다. 저녁은 따뜻했다." }] };
const EFF_CR = { good: { aff: LVT.crisis.eff.good, mental: 2 }, mid: { aff: LVT.crisis.eff.mid }, bad: { aff: LVT.crisis.eff.bad, mental: -3 } };
const EFF_GATE = { ok: { aff: LVT.gate.ok, mental: 3 }, delay: {}, shaky: { aff: LVT.gate.shaky, mental: -3 }, follow: { aff: LVT.gate.ok, mental: -2 }, long: { aff: -1 }, hold: {} };
const EFF_RV = { push: { aff: LVT.rival.push }, wait: {} };
const EFF_KEY = (E) => ({ good: { aff: E.good, mental: 1 }, mid: { aff: E.mid }, bad: { aff: E.bad } });
const EFF_CL = { job: { aff: LVT.clash.job, mental: -2 }, date: { aff: LVT.clash.date, mental: 3 } };

// 12-16 인물 글로 나오는 위기(질투·서운함)의 보기·제목. 공통 글의 보기는 그 글의 사정(내 휴대폰에 옛사람 연락·늦은 술자리)에 묶여 있어 인물 글과 어긋났다
const CR_P = {
  jeal: { title: "마음에 걸린 일", title_p: "마음에 걸린 일", choices: [
    { key: "good", t: "그 자리에서 솔직하게 터놓고 이야기한다", text: "{n:이} 한참 듣다가 고개를 끄덕였다. 표정이 한결 풀렸다. \"말해 줘서 다행이야.\"", text_p: "{n:이} 한참 듣다가 고개를 끄덕였다. 표정이 한결 풀렸다. \"말해 줘서 다행이에요.\"" },
    { key: "mid", t: "별일 아니라고 짧게 넘긴다", text: "\"응.\" 대답은 짧았다. 그날 저녁은 조금 조용했다.", text_p: "\"네.\" 대답은 짧았다. 그날 저녁은 조금 조용했다." },
    { key: "bad", t: "모른 척하고 화제를 돌린다", text: "{n:이} 대답은 했다. 눈은 다른 데 가 있었다." }] },
  misun: { title: "어긋난 하루", title_p: "어긋난 하루", choices: [
    { key: "good", t: "먼저 연락해서 서로 무슨 마음이었는지 다 이야기한다", text: "{n:이} 한참 말이 없다가 조금 웃었다. \"이렇게 말해 주니까 됐어.\"", text_p: "{n:이} 한참 말이 없다가 조금 웃었다. \"이렇게 말해 주니까 됐어요.\"" },
    { key: "mid", t: "미안하다고만 하고 다음에 얘기하자고 한다", text: "\"알았어.\" 대답은 했는데 그날 연락은 짧았다.", text_p: "\"알았어요.\" 대답은 했는데 그날 연락은 짧았다." },
    { key: "bad", t: "별일 아니라며 그냥 넘긴다", text: "{n:이} 더 묻지 않았다. 그게 더 마음에 걸렸다." }] },
};
function crisisScene(s, id, kind, stage) {
  if (HL.isAway(s, id)) { const F = (LT().crisisFar || []).filter((q) => q?.text && q.stage === stage); const b = F.length ? F[Math.floor(hmx(s, "crf", id, s.t) * F.length)] : null; if (b) { const sc = mkScene(s, id, b, { fn: "lv_crisis", tag: ["", "위기 · 경고 1", "위기 · 경고 2", "위기 · 마지막"][stage], expr: stage >= 3 ? "sad" : "neutral", eff: EFF_CR, shuffle: true, data: { kind: "misun", stage } }); if (sc) return sc; } } // 12-21 멀리 있는 연인: 통화·까톡으로 생기는 위기만
  const L = LT().crisis?.[kind], P0 = LPd(id)?.crisis?.[kind], P = P0 && FIT.loveOk(s, "crisis", id, kind, P0) ? P0 : null; let base = (arrOk(L) && (L[stage - 1] || L[L.length - 1])) || D_CRISIS[kind];
  // 12-03 반복 줄이기: 같은 단계 글이 여럿이면(1단계 5편) 돌린다. 그 사람 글(P)이 있으면 첫 위기는 P, 그 뒤엔 P와 공통 변형(원래 공통 1편 대신) 가운데 바로 전과 다른 편(저장 칸 rel[id].tn.crL[갈래])
  const SL = arrOk(L) ? L.filter((x) => x && x.stage === stage) : [];
  const usP = (b) => { const q = typeof P === "string" ? { ...b, text: P, ...(D.PT_QA_ON && CR_P[kind] ? CR_P[kind] : {}) } : { ...b, ...P }; delete q.text_p; if (typeof P !== "string" && P.title) delete q.title_p; return q; }; /* 12-16 질문·대답 맞추기: 질투·서운함은 인물 글의 사정이 제각각(내가 질투·상대가 늦음·말실수)이라 공통 보기(내 휴대폰·술자리)가 안 맞는다 → 어느 사정에도 맞는 보기·제목(CR_P) */ // 12-05 그 사람 글에는 공통 글의 존댓말 벌(text_p)을 덮지 않는다(선택지는 공통 것이라 벌을 탄다)
  if (SL.length > 1) {
    const x = s.rel?.[id], T = x ? tnOf(x) : {}, last = T.crL?.[kind];
    const keys = P && stage === 1 ? ["P", ...SL.slice(1).map((o) => o.id)] : SL.map((o) => o.id);
    let k = P && stage === 1 && last === undefined ? "P" : null;
    if (!k) { const K = keys.filter((q) => q !== last); k = K[Math.floor(hmx(s, "crs", id, kind, s.t) * K.length)] || keys[0]; }
    if (x) T.crL = { ...(T.crL || {}), [kind]: k };
    base = k === "P" ? usP(SL[0]) : SL.find((o) => o.id === k) || base;
  } else if (stage === 1 && P) base = usP(SL[0] || base);
  const tag = ["", "위기 · 경고 1", "위기 · 경고 2", "위기 · 마지막"][stage];
  return mkScene(s, id, base, { fn: "lv_crisis", tag, expr: stage >= 3 ? "sad" : "neutral", eff: EFF_CR, shuffle: true, data: { kind, stage } }) || mkScene(s, id, D_CRISIS[kind], { fn: "lv_crisis", tag, eff: EFF_CR, shuffle: true, data: { kind, stage } });
}
// 12-02 이별 한마디: 글이 이미 따옴표로 싸여 있으면(13명) 한 번 더 싸지 않는다(따옴표가 바탕 글에 남던 것). 글 속에 따옴표가 섞였으면 그대로 붙인다
function oneSay(s, id, one) { const t = one ? lvtFill(s, id, one).trim() : ""; if (!t) return ""; return /^["“][^"“”]*["”]$/.test(t) ? ` {${id}}${t}` : /["“]/.test(t) ? ` ${t}` : ` {${id}}"${t}"`; }
function breakupScene(s, id, kind) {
  const L = (LT().breakup || []).filter((b) => b && b.text && (!b.kind || b.kind === kind)), b = hpick(s, L, "bk", id, s.t), one = LPd(id)?.breakup;
  const n = CHAR[id]?.name || "그 사람";
  return { kind: "story", who: id, tag: "이별", title: b?.title ? lvtFill(s, id, pv(id, b, "title")) : `${n}와의 끝`, text: (b ? lvtFill(s, id, pv(id, b, "text")) : `${jo(n, "이", "가")} 말했다. 여기까지 하자고. 붙잡을 말이 떠오르지 않았다.`) + oneSay(s, id, one), choices: [{ t: "계속", eff: {}, text: "" }] };
}
export function crRaise(s, id, out, why) { // 위기 단계 올리기(위기 장면 밖에서는 2까지만. 3은 마지막 위기 장면에서만)
  const x = s.rel[id], C = (tnOf(x).cr = x.tn.cr || { lv: 0 }); const was = C.lv || 0;
  if (was >= 2) { C.force = s.t + 1; out?.push("다음 달, 피할 수 없는 대화가 온다"); return; }
  C.lv = was + 1; C.t = s.t; if (!C.kind) C.kind = why || "misun"; out?.push(`둘 사이 경고 ${C.lv}/2`);
}
export const LVT_CHOOSE = {
  lv_crisis(s, r, i, okv, sc) {
    const id = sc.who, x = s.rel[id], k = sc.choices[i]?.key, C = (tnOf(x).cr = x.tn.cr || { lv: 0 }), st = sc.lvt?.stage || 1; C.kind = sc.lvt?.kind || C.kind; C.t = s.t; delete C.force;
    const fg = temperRaw(id).forgive;
    delete C.rest; if (k === "good") { const G = LVT.crisis.goodGap; C.rest = G[0] + Math.floor(hr(s, "rest", id, s.t) * (G[1] - G[0] + 1)); C.lv = fg === "quick" ? 0 : Math.max(0, (C.lv || 0) - 1); return [C.lv ? `한 고비 넘겼다 · 경고 ${C.lv}/2` : "위기를 넘겼다"]; }
    if (k === "mid" && st >= 3 && hr(s, "lm", id, s.t) < LVT.crisis.lastMid) { C.lv = 3; H.endLove?.(s, id, "마지막 대화에서 붙잡지 못했다.", "crisis"); s.sceneQ.unshift(breakupScene(s, id, C.kind)); delete x.tn.cr; delete x.tn.g; return ["미지근한 대답은 마지막엔 통하지 않았다", "이별"]; }
    if (k !== "bad") return [];
    const up = fg === "grudge" && hr(s, "gr", id, s.t) < 0.5 ? 2 : 1;
    if (st >= 3 || (C.lv || 0) >= 2) { C.lv = 3; H.endLove?.(s, id, "위기를 넘기지 못했다.", "crisis"); s.sceneQ.unshift(breakupScene(s, id, C.kind)); delete x.tn.cr; delete x.tn.g; return ["이별"]; }
    if ((C.lv || 0) + up >= 3) { C.lv = 2; C.force = s.t + 1; return ["둘 사이 경고 2/2", "다음 달, 피할 수 없는 대화가 온다"]; }
    C.lv = (C.lv || 0) + up; return [`둘 사이 경고 ${C.lv}/2${up > 1 ? " (한 번에 두 칸)" : ""}`];
  },
  lv_rival(s, r, i, okv, sc) { const k = sc.choices[i]?.key; if (k === "push") touch(s, sc.who); if (k === "push") return ["마음을 굳힐 시간이 얼마 없다"]; return []; },
  lv_gate(s, r, i, okv, sc) {
    const id = sc.who, x = s.rel[id], G = (tnOf(x).g = x.tn.g || {}), gk = sc.lvt?.gate; let k = sc.choices[i]?.key; const out = [];
    if (gk === "money" && k === "ok" && debt(s) > LVT.gate.debtX * (s.pi || 1) && hr(s, "gm", id, s.t) < 0.35) { k = "delay"; s._sceneText = `${sc.choices[i].text} 그래도 빚 숫자를 본 ${jo(CHAR[id].name, "은", "는")} 조금 생각해 보자고 했다.`; }
    if (gk === "life") k = k === "follow" ? "ok" : k === "long" ? "delay" : hr(s, "gl", id, s.t) < 0.5 ? "ok" : "shaky";
    if (sc.lvt?.sq) { // 상견례 "그 부업은 언제까지?": 투잡이 잘되면(지난달 투잡 이익 ≥ 월급 절반) 점수, 크고 안되면 반대가 세다(textBad)
      const side = s.lastSide ?? 0, good = side >= salary(s) * 0.5, bad = !good && (side < 0 || (s.sj?.active || []).length >= 2 || hr(s, "gs", id, s.t) < 0.35), ch = sc.choices[i];
      if (bad && ch?.textBad) s._sceneText = ch.textBad;
      const K = { proof: good ? "ok" : bad ? "delay" : "ok", cut: bad ? "delay" : "ok", stand: good ? "ok" : bad ? "shaky" : "delay" }; k = K[k] || k;
      if (good && k === "ok") { addAff(s, id, 3); out.push("잘되는 부업이라 점수를 땄다"); } else if (bad) out.push("부업 얘기에 반대가 셌다"); }
    const key = gk === "parents" || sc.lvt?.sq ? "parents" : gk;
    if (k === "ok" && gk === "parents" && !sc.lvt?.sq && (s.sj?.active || []).length) { G.parents = { st: "todo", sq: 1, t: s.t }; const q = gateScene(s, id, "sideq"); if (q) { s.sceneQ.unshift(q); return out; } }
    if (k === "ok") { G[key] = { st: "ok", t: s.t }; out.push("관문 통과"); }
    else if (k === "delay") { G[key] = { st: "wait", t: s.t, n: (G[key]?.n || 0) + 1 /* 12-14 다시 찾은 횟수 */, ...(sc.lvt?.sq ? { sq: 1 } : {}) }; /* 12-02 QA: 상견례를 미루면 부모님 첫인사부터가 아니라 상견례만 다시 */ out.push(`${LVT.gate.wait}달 뒤 다시`); }
    else { G[key] = { st: "fail", t: s.t, n: (G[key]?.n || 0) + 1 }; crRaise(s, id, out, "misun"); out.push("흔들렸다"); }
    if (GATES.every(([g]) => gateSt(s, id, g).st === "ok")) { out.push("프러포즈를 할 수 있어요"); log(s, `${jo(CHAR[id].name, "과", "와")} 결혼 이야기를 할 준비가 됐다.`, "love"); }
    return out;
  },
  lv_clash(s, r, i, okv, sc) {
    const id = sc.who, x = s.rel[id], k = sc.choices[i]?.key, P = s.pi || 1, co = !!sc.lvt?.co, out = [];
    if (k === "job") { if (co) { s.co.perf = clamp(s.co.perf + 3, 0, 100); out.push("회사 성과 +3"); } else { const v = Math.round(LVT.clash.cash * P); s.cash += v; addMoney(s, "inc", "급한 투잡 일", v); out.push(`투잡 +${v}만`); } crRaise(s, id, out, "misun"); }
    else { x.dateT = s.t; if (co) { s.co.perf = clamp(s.co.perf - 2, 0, 100); out.push("회사 성과 −2"); } else { const v = Math.round(10 * P); s.cash -= v; addMoney(s, "exp", "투잡 일 미룸", v); out.push(`투잡 −${v}만`); } }
    return out;
  },
  lv_ask(s, r, i, okv, sc) {
    const id = sc.who, x = s.rel[id], k = sc.choices[i]?.key; touch(s, id, sc, i); (tnOf(x).aq = x.tn.aq || []).push(sc.lvt?.q);
    if (k === "good" && sc.lvt?.learn) { const w = learn(s, id, "l", "?"); const K = (x.tn.kn = x.tn.kn || { l: [], d: [] }); K.n = [...(K.n || []), sc.lvt.learn].slice(-8); return [w ? `알게 됐다 · 좋아하는 것: ${w}` : `알게 됐다 · ${sc.lvt.learn}`]; }
    return [];
  },
  lv_story(s, r, i, okv, sc) { // 막마다 고른 key 를 남긴다(tn.sk { S1: "good", … }). 나쁜 답이 두 막 연달아면 둘 사이 경고
    const x = s.rel[sc.who], T = tnOf(x), k = sc.choices[i]?.key, prev = sc.lvt?.prev; (T.st = T.st || []).push(sc.lvt?.k); (T.sk = T.sk || {})[sc.lvt?.k] = k; const out = [];
    if (k === "bad") { T.stBad = (T.stBad || 0) + 1; T.gHold = s.t + LVT.gate.wait; if (prev && T.sk[prev] === "bad") crRaise(s, sc.who, out, "bore"); if (canPropose(s, sc.who)) T.pf = Math.max(T.pf ?? 0, s.t + LVT.gate.wait); out.push("결혼 얘기는 조금 미뤄졌다"); } return out; }, // 나쁜 답이면 다음 관문(또는 프러포즈)이 석 달 밀린다
  lv_lost() { return []; },
  lv_makeup(s, r, i, okv, sc) { const k = sc.choices[i]?.key, out = []; if (k === "bad") crRaise(s, sc.who, out, sc.lvt?.kind || "misun"); return out; },
};
LV_CHOOSE.lv_luke = (s, r, i, ok, sc) => { // 12-13 뜨뜻미지근 장면: 먼저 말을 걸면 조금 풀린 채로 시작한다
  const x = s.rel?.[sc?.who], K = x?.tn?.lk; if (!K) return []; const n = CHAR[sc.who].name;
  if (i === 1 && ok) { K.p = 0; /* 그달 마감에 만난 2점이 붙는다(12-13 QA: 두 번 세던 것) */ x.last = s.t; return [`${n} · 다시 풀리는 중`]; }
  if (i === 0 || i === 1) { K.p = 1; return [`${n} · 아직은 어색하다`]; }
  return [`${n} · ${LUKE.n}`]; };
Object.assign(LV_CHOOSE, LVT_CHOOSE); // core.js 가 LV_CHOOSE 를 장면 처리로 건다(lv_crisis · lv_gate · lv_rival · lv_clash · lv_ask · lv_story · lv_makeup)
// 12-02 QA: 같은 달 대기열에 남은 연애 장면이 이별·연인 된 뒤에 뜨지 않게(core.js nextQueuedScene 이 건너뛴다)
const LOVER_FN = new Set(["lv_crisis", "lv_makeup", "lv_gate", "lv_clash", "lv_story"]);
export function lvStale(s, sc) {
  if (!D.LOVE_TENSION_ON || !sc || typeof sc.onChoose !== "string" || !sc.onChoose.startsWith("lv_") || !sc.who) return false;
  const x = s.rel?.[sc.who]; if (!x) return true;
  if (sc.onChoose === "lv_exback") return H.xbStale ? H.xbStale(s, sc) : false; // 12-13 돌아온 연인(exback.js)
  if (LOVER_FN.has(sc.onChoose)) return !x.lover;
  if (sc.onChoose === "lv_rival") return !!(x.lover || x.spouse || isTaken(s, sc.who));
  if (sc.onChoose === "lv_ask" && sc.lvt?.stage === "lover") return !x.lover && !x.spouse;
  return false;
}
// 12-14 관문에서 떨어져 다시 열 때 같은 글이 그대로 반복되던 것(한 연인에게 '부모님 첫인사' 23번): 두 번째부터는 다시 찾은 자리라는 한 줄을 앞에 붙이고, 공통 글은 다른 벌을 고른다
const GATE_AGAIN = { parents: ["두 번째 인사다. 지난번에 못 한 말부터 꺼내기로 했다.", "다시 본가 현관 앞에 섰다. 이번엔 손에 든 과일 상자가 덜 무겁다."], money: ["통장 얘기를 다시 꺼냈다. 지난번보다 숫자를 정리해 왔다.", "또 돈 얘기다. 이번엔 표를 한 장 뽑아 왔다."], life: ["그때 끝내지 못한 얘기를 다시 꺼냈다.", "같은 얘기를 또 꺼냈다. 이번엔 서로 조금 덜 날카롭다."] };
// 12-21 히로인 장면에 부모님 만남이 있으면(gate.parents) 사귄 지 30달까지는 공통 첫인사 대신 그 장면을 기다린다(그 뒤 공통 관문을 지나면 히로인 쪽 장면은 안 뜬다: heroine.js)
function parWait(s, id, x) { const P = [].concat(HL.DEF[id]?.gate?.parents || []); return P.length > 0 && !P.some((b) => s.hl?.[id]?.B?.[b] !== undefined) && s.t - (x.loverSince ?? s.t) < 30; }
const PAR_CALL = ["다시 영상통화를 걸었다. 이번엔 할 말을 종이에 적어 화면 밖에 붙여 뒀다.", "또 화면 앞에 앉았다. 지난번보다 조명이 밝은 자리로 옮겼다."];
function gateScene(s, id, k) {
  const sc = gateScene0(s, id, k), kk = k === "sideq" ? "parents" : k, n = gateSt(s, id, kk).n || (["wait", "fail"].includes(gateSt(s, id, kk).st) ? 1 : 0);
  if (sc && n >= 1 && k !== "sideq") { const L = kk === "parents" && /영상통화|화면 너머|화면 속/.test(sc.text || "") ? PAR_CALL : GATE_AGAIN[kk] || GATE_AGAIN.life; sc.text = `${L[(n - 1) % L.length]}\n${sc.text}`; if (sc.title && !/^다시/.test(sc.title)) sc.title = `다시 · ${sc.title}`; }
  return sc;
}
function gateScene0(s, id, k) {
  const P = LPd(id), T = LT().gate || {}, gn = gateSt(s, id, k === "sideq" ? "parents" : k).n || 0;
  let base = k === "parents" && P?.parents?.text ? P.parents : k === "life" && P?.life?.text ? P.life : hpick(s, (T[k] || []).filter((q) => q?.text && q.choices?.length), "gt", k, id, ...(gn ? [gn] : [])) || D_GATE[k];
  const add = k === "money" ? `내 빚 ${won(debt(s))}${(s.sj?.active || []).length ? `, 지난달 투잡 ${(s.lastSide ?? 0) >= 0 ? "" : "−"}${won(Math.abs(s.lastSide ?? 0))}` : ""}.` : k === "parents" && P?.parents?.line ? lvtFill(s, id, P.parents.line) : "";
  const eff = k === "life" ? EFF_GATE : EFF_GATE;
  if (D.PT_QA_ON && k === "parents" && add) { const sc = mkScene(s, id, base, { fn: "lv_gate", tag: "관문", expr: "neutral", eff, shuffle: true, title: (D_GATE.parents || {}).title, data: { gate: "parents", sq: 0 } }); if (sc) { sc.text = `${add}\n${sc.text}`; return sc; } } /* 12-16 부모님 소개 줄은 부모님 말(질문) 뒤 보기 바로 위가 아니라 장면 앞에 */
  return mkScene(s, id, base, { fn: "lv_gate", tag: "관문", expr: "neutral", eff, shuffle: true, add, title: (D_GATE[k === "sideq" ? "parents" : k] || {}).title, /* 12-02 QA: 인물 글 parents·life 에는 제목이 없어 "이름 · "로 비던 것 */ data: { gate: k === "sideq" ? "parents" : k, sq: k === "sideq" ? 1 : 0 } }) || mkScene(s, id, D_GATE[k], { fn: "lv_gate", tag: "관문", eff, shuffle: true, add, data: { gate: k === "sideq" ? "parents" : k, sq: k === "sideq" ? 1 : 0 } });
}
// 진짜 거절 대사 · 놓침 장면 · 화해 장면
export function rejectLine(s, id) { const L = LT().rejectReal; return lvtFill(s, id, hpick(s, L, "rj", id, s.t) || "\"고마워요. 근데 아직은… 친구로 있고 싶어요.\""); }
export function proposeFailLine(s, id) { return lvtFill(s, id, hpickJ(s, id, "proposeFail", "pf", id, s.t) || (jonOf(id) ? "\"아직은… 우리 조금 더 생각해 봐요.\"" : "\"아직은… 우리 조금 더 생각해 보자.\"")); }
function makeupScene(s, id, kind) {
  const D0 = (Array.isArray(LT().makeup) ? hpick(s, LT().makeup.filter((q) => q?.text && q.choices?.length), "mk", id, s.t) : LT().makeup?.[kind]) || { title: "다음 날", text: "어젯밤 까톡은 거기서 끊겼다. 아침에 {n}의 프로필 사진이 바뀌어 있었다.", choices: [{ key: "good", t: "먼저 전화해서 미안하다고 한다", text: "한참 신호가 가다가 받았다. \"…나도.\"" }, { key: "bad", t: "저쪽에서 먼저 연락하길 기다린다", text: "사흘 동안 아무도 먼저 연락하지 않았다." }] };
  return mkScene(s, id, D0, { fn: "lv_makeup", tag: "화해", eff: { good: { aff: 5 }, mid: { aff: 1 }, bad: { aff: -3 } }, shuffle: true, data: { kind } });
}
export function chatBadAff(s, id, k) { if (!lvtOn() || !/fight|jeal/.test(k || "")) return null; const B = LVT.chat.bad; return Math.round(B[0] + (B[1] - B[0]) * hr(s, "cb", id, s.t)); }
export function chatAfter(s, id, k, q) { if (!lvtOn() || q !== 0 || !/fight|jeal/.test(k || "") || !s.rel?.[id]?.lover) return; const sc = makeupScene(s, id, /jeal/.test(k) ? "jeal" : "misun"); if (sc) s.sceneQ.push(sc); }

// ── 달 마감(loveMonth 가 부른다). 켜져 있을 때만
const BIGQ = (q) => !!q && (q.kind === "year" || q.kind === "wedding" || !!q.cine || q.once === "big" || !!q.wd);
function tensionMonth(s, r, notes, scenes) {
  if (!RD.loveOpen(s)) return;
  const G = gbox(s), lovers = Object.entries(s.rel || {}).filter(([id, x]) => x.lover && !x.spouse && CHAR[id]);
  let main = null, extra = null; const busy = () => scenes.some(BIGQ);
  // 경쟁자 기한
  if (G.rv) { const x = s.rel[G.rv.id]; if (!x || x.lover || x.spouse || s.fam.spouse) { if (x?.lover) notes.push(`${CHAR[G.rv.id]?.name || "그 사람"} 곁의 그 사람 얘기는 쏙 들어갔다`); G.rv = null; } else if (HL.isAway(s, G.rv.id)) G.rv.end++; /* 12-21 멀리 있는 동안은 기한이 멈춘다 */ else if (s.t >= G.rv.end) { main = lostScene(s, G.rv.id); G.rv = null; } }
  // 연인 전: 늦음 · 거절 확인 · 경쟁자 등장
  const hasLover = lovers.length > 0;
  for (const [id, x] of Object.entries(s.rel || {})) {
    if (!romOk(s, id) || !heartOpen(s, id) || viaDash(s, id)) continue; const T = tnOf(x);
    if (T.rj && s.t >= T.rj.t) { const tp = T.rj.tp; delete T.rj; const L = LT().rejectFake?.[tp]; const g = addAff(s, id, LVT.real); notes.push(`${CHAR[id].name}: ${lvtFill(s, id, hpick(s, L, "rf", id, s.t) || (tp === "late" ? "한 달이 지나도 먼저 오는 연락은 없었다. 그날 그 얼굴은 정말 거절이었다." : "다시 만났을 때 그 사람은 조금 멀어져 있었다. 그날 거절은 진심이었다."))}`); }
    if (isTaken(s, id)) continue;
    if (HL.isAway(s, id)) { delete T.s50; delete T.s65; delete T.late; continue; } // 12-21 멀리 떠난 썸 상대는 늦음·경쟁자를 세지 않는다(돌아온 뒤 새로 센다)
    if (x.aff >= LVT.rival.aff) { if (T.s50 == null) T.s50 = s.t; } else if (x.aff < LVT.rival.aff - 5) delete T.s50;
    if (x.aff >= LVT.late.aff) { if (T.s65 == null) T.s65 = s.t; } else { delete T.s65; delete T.late; }
    const since = Math.max(T.s65 ?? 999, T.cfT ?? -99);
    if (T.s65 != null && s.t - since >= LVT.late.after && !hasLover && !s.fam.spouse) { if (!T.late) T.late = s.t; const g = addAff(s, id, LVT.late.cut); if ((s.t - T.late) % 3 === 0) notes.push(`${CHAR[id].name}: ${lvtFill(s, id, hpick(s, LT().late, "lt", id, s.t) || "요즘 답장이 조금 늦다. 기다리다 지친 걸까.")}`); }
    if (!G.rv && !main && !hasLover && !s.fam.spouse && T.s50 != null && s.t - T.s50 > LVT.rival.after && !T.rvDone) {
      if (hr(s, "rv", id, s.t) < LVT.rival.p + (T.late ? LVT.rival.lateP : 0)) { const sc = rivalScene(s, id); if (sc) { main = sc; T.rvDone = s.t; } }
    }
  }
  // 연인: 서운함·위기·관문·충돌·이야기
  for (const [id, x] of lovers) {
    const T = tnOf(x), C = (T.cr = T.cr || { lv: 0 }), far = HL.isAway(s, id) ? 1 : 0, dg = s.t - (x.dateT ?? x.last ?? s.t), m = s.t - (x.loverSince ?? s.t);
    const TP = temperRaw(id), BW = TEMPER.bore[TP.bore], JW = TEMPER.jealous[TP.jealous], PAT = patOf(s, id);
    if (T.boreAt == null) T.boreAt = hr(s, "bore0", id, x.loverSince ?? 0) >= BW[2] ? -1 : (x.loverSince ?? s.t) + BW[0] + Math.floor(hr(s, "bore", id, x.loverSince ?? 0) * (BW[1] - BW[0] + 1)); // -1: 권태기가 안 오는 사람(rare 의 40%)
    if (T.clashAt == null) T.clashAt = (x.loverSince ?? s.t) + LVT.clash.gap[0] + Math.floor(hr(s, "cl", id, x.loverSince ?? 0, 0) * (LVT.clash.gap[1] - LVT.clash.gap[0] + 1));
    if (C.lv > 0 && C.t != null && s.t - C.t >= TEMPER.forgive[TP.forgive] && dg < PAT) { C.lv--; C.t = s.t; notes.push(`${CHAR[id].name}: 요즘 다시 웃는 일이 많아졌다 · 경고 ${C.lv}/2`); }
    if (dg === Math.max(1, PAT - 1) + far && T.soreT !== s.t) { T.soreT = s.t; notes.push(`${CHAR[id].name}: ${lvtFill(s, id, hpickJ(s, id, "sore", "so", id, s.t) || (jonOf(id) ? "\"요즘 바쁘죠? 그냥… 얼굴 본 지 좀 된 것 같아서요.\"" : "\"요즘 바쁘지? 그냥… 얼굴 본 지 좀 된 것 같아서.\""))}`); }
    if (dg >= PAT + far) addAff(s, id, LVT.crisis.sore);
    if (main || busy()) continue;
    const gapOk = C.t == null || s.t - C.t >= (C.rest ?? LVT.crisis.gap); // 12-02 잘 넘긴 뒤엔 4~6달(C.rest)
    let kind = null;
    if (C.force != null && s.t >= C.force) kind = far ? "misun" : C.kind || "misun";
    else if (gapOk && dg >= PAT + far) kind = !far && T.boreAt >= 0 && s.t >= T.boreAt - 3 && !T.boreDone ? "bore" : "misun";
    else if (!far && gapOk && !T.boreDone && T.boreAt >= 0 && s.t >= T.boreAt) kind = "bore";
    else if (!far && gapOk && m >= Math.min(3, JW[1])) { const exN = Object.entries(s.rel).some(([o, y]) => o !== id && y.exT != null && CHAR[o] && isRomanceable(s, CHAR[o])); const busyJob = (s.sj?.active || []).length > 0 || (!s.co.quit && !s.co.fired); const u = hr(s, "cr", id, s.t); if (u < LVT.crisis.mis && busyJob) kind = "misun"; else if (m >= JW[1] && u > 1 - (exN ? LVT.crisis.jealEx : LVT.crisis.jeal) * JW[0]) kind = "jeal"; }
    if (kind) { const stage = Math.min(3, (C.lv || 0) + 1); if (kind === "bore") T.boreDone = s.t; const sc = crisisScene(s, id, kind, stage); if (sc) { C.t = s.t; C.kind = kind; main = sc; continue; } }
    // 관문
    if (far) { if (s.t >= T.clashAt) T.clashAt = s.t + 3; continue; } // 12-21 멀리 있는 연인: 관문·투잡 충돌·이야기·밤 컷은 돌아온 뒤로 미룬다
    if (gatesOpen(s, id) && (C.lv || 0) < 2 && !((T.gHold ?? -1) > s.t)) { const g = GATES.map(([k]) => [k, gateSt(s, id, k)]).find(([k, v]) => v.st !== "ok" && !(k === "parents" && parWait(s, id, x))); const lastOk = Math.max(-99, ...GATES.map(([k]) => gateSt(s, id, k)).filter((v) => v.st === "ok" && v.t != null).map((v) => v.t)); if (g && s.t - lastOk < LVT.gate.gap && !g[1].sq) { /* 관문 사이 쉬는 달 */ } else if (g && g[1].sq && !(s.sj?.active || []).length) { tnOf(x).g.parents = { st: "ok", t: s.t }; } else if (g && (g[1].st === "todo" ? !g[1].sq || s.t > (g[1].t ?? s.t) : s.t >= (g[1].t ?? s.t) + LVT.gate.wait) && !(g[0] === "life" && HL.DEF[id] && s.hl?.[id])) { const sc = gateScene(s, id, g[1].sq ? "sideq" : g[0]); if (sc) { main = sc; continue; } } }
    // 투잡 충돌
    if (s.t >= T.clashAt) { const jobs = s.sj?.active || [], co = !jobs.length && !s.co.quit && !s.co.fired; T.clashAt = s.t + LVT.clash.gap[0] + Math.floor(hr(s, "cl", id, s.t, 1) * (LVT.clash.gap[1] - LVT.clash.gap[0] + 1)); if (jobs.length || co) { const CL = LT().clash || {}, D0 = co ? CL.company || D_CLASH_CO : CL[jobs[0]] || D_CLASH; const sc = mkScene(s, id, D0, { fn: "lv_clash", tag: "투잡 vs 연애", eff: EFF_CL, shuffle: true, data: { co } }) || mkScene(s, id, co ? D_CLASH_CO : D_CLASH, { fn: "lv_clash", tag: "투잡 vs 연애", eff: EFF_CL, shuffle: true, data: { co } }); if (sc) { main = sc; continue; } } }
    // 연애 중 이야기(인물별 4막) · 사귄 지 12개월 밤 컷(셋째 막에서 이미 봤으면 없다)
    if (!extra) extra = storyScene(s, id, m);
    if (m >= 12 && !main && !extra?.lvCut && cutPath(id, "night") && s.lvSeen?.[id + "_night"] == null) { main = nightScene(s, id); if (main) continue; }
  }
  if (!extra && !main) { const nearL = lovers.filter(([q]) => !HL.isAway(s, q)); if (nearL.length || !lovers.length) extra = askScene(s, nearL); } // 12-21 멀리 있는 연인은 얼굴 보고 묻는 질문을 안 한다
  if (main) scenes.push(main);
  if (extra && scenes.filter((q) => q.kind === "event").length < 2) scenes.push(extra);
}
function rivalScene(s, id) {
  const L = (LT().rival || []).filter((q) => q?.text && q.choices?.length), D0 = hpick(s, L, "rvs", id, s.t) || D_RIVAL;
  const how = D0.how ? String(D0.how) : /insta|인별/.test(D0.id + D0.text) ? "인별" : /friend|친구/.test(D0.id + D0.title) ? "친구 말" : /rumor|소문|회사/.test(D0.id + D0.title) ? "소문" : "소문";
  const sc = mkScene(s, id, D0, { fn: "lv_rival", tag: "경쟁자", expr: "neutral", eff: EFF_RV, shuffle: true }); if (!sc) return null;
  gbox(s).rv = { id, t0: s.t, end: s.t + LVT.rival.left, how }; log(s, `${CHAR[id].name} 곁에 다른 사람이 보인다.`, "love"); return sc;
}
function lostScene(s, id) {
  const x = s.rel[id], c = CHAR[id]; if (!x || !c) return null; const T = tnOf(x); T.lost = s.t; x.aff = Math.min(x.aff, LVT.rival.keep); delete T.late; delete T.s50; delete T.s65;
  if (HL.DEF[id]) { x.exT = s.t; x.exKind = "lost"; } // 히로인: 재회 규칙으로 나중에 다시 열린다
  const L = (LT().rivalLost || []).filter((q) => q?.text), b = hpick(s, L, "rl", id, s.t), one = LPd(id)?.lost;
  log(s, `${jo(c.name, "이", "가")} 다른 사람과 사귀기 시작했다.`, "love"); s.mental = clamp(s.mental - 6, 0, 100);
  return { kind: "story", who: id, tag: "놓침", title: b?.title ? lvtFill(s, id, b.title) : `${c.name} · 놓친 사람`, text: (b ? lvtFill(s, id, b.text) : `${c.name}의 인별에 그 사람과 찍은 사진이 올라왔다. 설명은 하트 하나였다.`) + (one ? " " + lvtFill(s, id, one) : "") + " 우리는 친구로 남았다.", choices: [{ t: "계속", eff: { mental: 0 }, text: "" }] };
}
function storyScene(s, id, m) {
  const L = (LPd(id)?.story || []).map((q) => (q?.k ? FIT.dressK(s, "story", id, q) : q)).filter(Boolean); if (!arrOk(L)) return null; /* 12-13 회사를 나오면 회사 연인의 이야기는 퇴사 뒤 판(data/fit.json sub) */ const T = tnOf(s.rel[id]), done = T.st || [];
  const b = L.find((q) => q?.k && !done.includes(q.k) && FIT.loveOk(s, "story", id, q.k, q)); if (!b || !Array.isArray(b.at) || m < b.at[0]) return null;
  if (m <= b.at[1] && hr(s, "st", id, s.t) >= LVT.story.p) return null;
  const bi = L.indexOf(b), prev = bi > 0 ? L[bi - 1]?.k : null, pk = prev ? T.sk?.[prev] : null, pre = pk && b.pre?.[pk] ? lvtFill(s, id, b.pre[pk]) : ""; // 앞 막에서 고른 key 에 따른 한 줄(자료 pre: { good, mid, bad }, 없으면 없음)
  const sc = mkScene(s, id, b, { fn: "lv_story", tag: "우리 이야기", expr: "smile", eff: EFF_KEY(LVT.story.eff), shuffle: true, add: pre, data: { k: b.k, prev } });
  return withCut(sc, b.k === "S1" ? cutFor(s, id, "date") : b.k === "S3" ? cutFor(s, id, "night") : null); // 개인 컷: 첫 막은 데이트 컷, 셋째 막은 밤 컷
}
function askScene(s, lovers) {
  let id = lovers[0]?.[0] || null, stage = "lover";
  if (!id) { const c = Object.entries(s.rel || {}).filter(([q, x]) => romOk(s, q) && heartOpen(s, q) && !isTaken(s, q) && !lukeOf(s, q) && x.exT == null && x.gone == null /* 12-14 헤어진 사람에게 썸 질문 안 함 */ && x.aff >= LVT.cut[1] && LPd(q)?.ask).sort((a, b) => b[1].aff - a[1].aff)[0]; if (!c) return null; id = c[0]; stage = "some"; }
  const A = LPd(id)?.ask; if (!arrOk(A) || hr(s, "ask", id, s.t) >= LVT.ask.p) return null; const done = s.rel[id].tn?.aq || [];
  if (stage === "some" && s.fam?.spouse) return null; /* 12-13 기혼에게 썸 질문은 안 한다 */ const q = A.find((a) => a?.id && (a.stage || "some") === stage && !done.includes(a.id) && a.q && arrOk(a.choices) && FIT.loveOk(s, "ask", id, a.id, a)); if (!q) return null;
  const sc = mkScene(s, id, { title: stage === "lover" ? "갑자기 묻는 말" : "궁금한 게 있어요", text: q.q, choices: q.choices.map((c) => ({ key: c.key, t: c.t, text: c.re ?? c.text })) }, { fn: "lv_ask", tag: "질문", expr: "smile", eff: EFF_KEY(LVT.ask.eff), shuffle: true, data: { q: q.id, learn: q.learn || null, stage } });
  if (sc) sc.text = `{${id}}"${sc.text}"`; return sc;
}
// 연인 위기·이별(core.peopleMonth 의 연인 줄을 켰을 때 대신한다): 25 밑이면 "너는 늘 바빴어" 이별
export function loverDecayT(s, id, scenes) {
  const x = s.rel[id]; if (x.aff < 25) { H.endLove?.(s, id, jonOf(id) ? "\"늘 바빴잖아요.\" 이별 통보." : "\"너는 늘 바빴어.\" 이별 통보.", "busy"); scenes.push(breakupScene(s, id, "busy")); }
}
// 연인이 됐을 때(core.becomeLover 가 부른다)
export function onLover(s, id) { if (!lvtOn()) return; const x = s.rel[id], T = tnOf(x); delete T.late; delete T.s50; delete T.s65; delete T.rj; T.cr = { lv: 0 }; delete T.g; delete T.boreAt; delete T.boreDone; delete T.clashAt; delete T.pf; delete T.st; if (s.lvt?.rv?.id === id) s.lvt.rv = null; }
export const lvtRand = (s, ...k) => hr(s, ...k);
// ── 12-02 연애 개인 컷(web/img/lv/<id>_<cut>.webp · 목록 GEN.LV_CUTS). 파일이 있을 때만, 같은 컷은 한 판에 한 번
// 본 컷: s.lvSeen{ "c001_date": 본 달 } · 회차를 넘는 앨범: meta.lvAlbum{ c001: ["date", …] }(heroine.js metaOut 이 같이 적는다)
// 장면·행동 결과에 lvCut: "img/lv/c001_date.webp" 를 붙인다(화면은 lvCut 이 있으면 화보 cine 대신 이 그림)
export const LV_CUT_KINDS = ["date", "night", "wed", "preg1", "preg2", "preg3", "kid", "end50"]; // 12-19 임신 화보 3단계(preg1~3, 아내만. kids.js pgArt 가 붙인다)
export const cutPath = (id, cut) => (((GEN.LV_CUTS || {})[id] || []).includes(cut) ? `img/lv/${id}_${cut}.webp` : null);
export function cutFor(s, id, cut) { if (!lvtOn() || !id) return null; const p = cutPath(id, cut); if (!p) return null; const k = id + "_" + cut; s.lvSeen = s.lvSeen || {}; if (s.lvSeen[k] != null) return null; s.lvSeen[k] = s.t; return p; }
export function endCut(s) { const sp = s.fam?.spouse; if (!lvtOn() || !sp) return null; const p = cutPath(sp, "end50"); if (!p) return null; s.lvSeen = s.lvSeen || {}; if (s.lvSeen[sp + "_end50"] == null) s.lvSeen[sp + "_end50"] = s.t; return p; } // 50세 엔딩 화면의 배우자 컷(여러 번 불러도 같은 그림)
export function albumOut(s, m) { if (!m || !s?.lvSeen) return; const A = (m.lvAlbum = m.lvAlbum || {}); for (const k of Object.keys(s.lvSeen)) { const i = k.indexOf("_"), id = k.slice(0, i), cut = k.slice(i + 1); if (!LV_CUT_KINDS.includes(cut)) continue; A[id] = [...new Set([...(A[id] || []), cut])]; } }
const withCut = (sc, p) => (sc && p ? Object.assign(sc, { lvCut: p, cine: undefined }) : sc);
function nightScene(s, id) { const p = cutFor(s, id, "night"); if (!p) return null; const n = CHAR[id]?.name || "그 사람"; return { kind: "story", who: id, tag: "우리 이야기", title: `${n} · 1년`, text: `${jo(n, "과", "와")} 만난 지 1년. 늦은 밤 창가에서 ${jo(n, "이", "가")} 나를 한참 봤다. 무슨 생각을 하느냐고 물으니 그냥 웃었다.`, lvCut: p, choices: [{ t: "계속", eff: {}, text: "" }] }; }
export function wayOrder(s, id, n) { return [...Array(n).keys()].map((k) => [k, hr(s, "way", id, k)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); } // 고백 방식 순서(인생 씨앗 고정)
// 화면 시험용: 조건을 맞춰 긴장 묶음 장면을 하나 만든다. kind: ask · story(n=막 번호 1~4) · crisis(n=단계, arg 갈래) · gate(arg parents|money|life|sideq) · rival · lost · clash · makeup · night · breakup
export function lvtDemo(s, kind, id, n, arg) {
  if (!id || !CHAR[id]) id = Object.keys(GEN.LOVE_P || {}).find((k) => CHAR[k]) || Object.keys(CHAR).find((k) => isRomanceable(s, CHAR[k]));
  if (!id) return null; const x = s.rel[id] || (s.rel[id] = { aff: 0, stage: 0, met: s.t, last: s.t, lover: false, spouse: false, talks: {}, loverSince: null }); const T = tnOf(x);
  const lover = () => { if (!x.lover) { x.lover = true; x.loverSince = s.t - 10; x.dateT = s.t; x.heart = x.heart ?? s.t; } x.aff = Math.max(x.aff, 80); };
  if (kind === "ask") { x.aff = Math.max(x.aff, n === 2 ? 80 : 40); if (n === 2) lover(); T.aq = []; const sc = askScene(s, x.lover ? [[id, x]] : []); return sc; }
  if (kind === "story") { lover(); const L = LPd(id)?.story || []; const k = Math.max(1, Math.min(4, n || 1)); T.st = L.slice(0, k - 1).map((q) => q.k); x.loverSince = s.t - (L[k - 1]?.at?.[1] ?? 6); const save = LVT.story.p; LVT.story.p = 1; const sc = storyScene(s, id, s.t - x.loverSince); LVT.story.p = save; return sc; }
  if (kind === "crisis") { lover(); return crisisScene(s, id, arg || "bore", Math.max(1, Math.min(3, n || 1))); }
  if (kind === "gate") { lover(); return gateScene(s, id, arg || "parents"); }
  if (kind === "rival") { x.aff = Math.max(x.aff, 55); return rivalScene(s, id); }
  if (kind === "lost") { x.aff = Math.max(x.aff, 55); return lostScene(s, id); }
  if (kind === "clash") { lover(); const co = !(s.sj?.active || []).length; const CL = LT().clash || {}, D0 = co ? CL.company || D_CLASH_CO : CL[s.sj.active[0]] || D_CLASH; return mkScene(s, id, D0, { fn: "lv_clash", tag: "투잡 vs 연애", eff: EFF_CL, shuffle: true, data: { co } }); }
  if (kind === "makeup") { lover(); return makeupScene(s, id, arg || "misun"); }
  if (kind === "night") { lover(); delete (s.lvSeen || {})[id + "_night"]; return nightScene(s, id); }
  if (kind === "breakup") return breakupScene(s, id, arg || "bore");
  return null;
}
export function onConfessTry(s, id) { if (!lvtOn()) return; tnOf(s.rel[id]).cfT = s.t; }
