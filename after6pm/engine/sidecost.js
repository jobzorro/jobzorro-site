// 12-16 항목별 부대비용(대표 "디테일하게 설정해서 부대비용에 설득력을 … 현실화된 부대비용").
// 스위치 SIDECOST(defs SIDECOST_ON, 12-16 부터 기본 켜짐)를 켜면, 표(defs SIDE_ITEMS)가 있는 투잡(14개)은 이익에 비율을 곱해 떼던 것(SIDE_ADJ)을 멈추고
// 이름이 붙은 항목을 달마다 낸다. 항목은 세 꼴: fix 월 고정(배열이면 보드 단계별) · per 건당(아래 COUNT 가 세어 준다) · rate 매출 비례. 모두 물가를 따라간다.
//   - 순항·히든 길·연애·갈아타기의 "덜 뗀다"는 항목 합계를 그 비율만큼 덜 내는 것으로 바뀐다('단골·입소문' 수입은 없다. 12-16 대표 결정, defs SIDECOST_MODE).
//   - 이익이 0 이하인 달에도 낸다(구독은 손님이 없어도 나간다). 장부 이름은 SIDE_ITEMS[투잡].label, 항목별 금액은 영수증 sc 로 넘긴다.
// 장비 교체(defs SIDE_EQUIP): 감가를 달마다 떼는 대신 every 달마다 "바꿀 때가 됐다" 장면이 뜬다(새것·중고·버티기, 두 번 버티면 고장).
// market.js marketMonth 가 부른다. onChoose 이름은 "mk_equip"(MK_CHOOSE 에 합친다). 상태: s.mk.sc = { rv 후기 높은 물, eq{투잡: 다음 교체 달}, eqW{버틴 횟수}, add[[이름, 금액]], last{투잡: [[이름, 금액]]} }. 난수는 r 만.
import * as D from "./defs.js";
import * as SYN from "./syn.js";
import { addMoney, won, txPick } from "./core.js"; /* txPick: 12-21 장비 교체 글 여러 벌(판 씨앗 해시, 엔진 난수는 안 쓴다) */
import { deskStage } from "./cs.js"; // 컨설팅 보드 단계(1~4)

export const scOn = (job) => !!D.SIDECOST_ON && !!D.SIDE_ITEMS?.[job];
export const scLabels = () => Object.values(D.SIDE_ITEMS || {}).map((x) => x.label);
export const scSum = (M) => (D.SIDECOST_ON ? scLabels().reduce((a, k) => a + (M.exp?.[k] || 0), 0) : 0); // core.js 투잡 순수익에서 뺄 금액
const S = (s) => { if (!s.mk) s.mk = { evT: -99, seen: {}, list: [] }; return (s.mk.sc ||= { eq: {}, eqW: {} }); };
const r1 = (x) => Math.round(x * 10) / 10;
export const fixAt = (f, stage) => (Array.isArray(f) ? f[Math.max(0, Math.min(f.length, stage || f.length) - 1)] : f); // 월 고정 값: 배열이면 보드 단계별(단계를 모르면 마지막 값)

const inc = (s, k) => s.month?.inc?.[k] || 0;
function delta(s, k, now) { const N = (S(s).n ||= {}), prev = N[k] ?? now; N[k] = Math.max(prev, now); return Math.max(0, now - prev); } // 지난달보다 늘어난 수(처음 재는 달은 0)
// 투잡별 세는 것. 아직 영업 전이면 null(아무것도 안 낸다)
const COUNT = {
  cs(s) {
    const cs = s.cs, V = S(s); if (!cs) return null;
    const now = Math.floor(cs.reviews || 0), prev = V.rv ?? now; V.rv = Math.max(prev, now); // 후기는 논란으로 줄기도 한다: 가장 많았던 수를 넘을 때만 새 후기로 센다
    if (!cs.open) return null;
    const free = SYN.on(s, "cs_room"); // 내 파티룸에서 하면 대관료가 없다
    return { stage: D.CSDESK_ON ? deskStage(s) : 0, cases: cs.c2?.cases?.length || 0, rooms: free ? 0 : (cs.groupT === s.t ? 1 : 0) + (cs.seminarT === s.t ? 1 : 0), mocks: cs.mMock || 0,
      reviews: Math.max(0, now - prev), direct: Math.max(0, (s.month?.inc?.["컨설팅"] || 0) - (cs.mKm || 0)) };
  },
  tutoring(s) { const T = s.tutoring, n = T?.studs?.length || 0; return T && (n || T.reviews) ? { studs: n } : null; },
  insta(s) { const I = s.ins; if (!I) return null; const n = (I.posts || 0) + (I.reels || 0); return n ? { posts: delta(s, "ig", n), rev: inc(s, "인별 수익") } : null; },
  vibe(s) { const V = s.vibe; if (!V || !(V.delivered || V.apps?.length)) return null; return { appRev: inc(s, "바이브코딩 구독 매출"), hasApp: V.apps?.length ? 1 : 0, newApps: delta(s, "vb", V.appMade || 0) }; },
  tarot(s) { const T = s.tarot; return T && T.lv >= 3 && T.started >= 0 ? { booths: inc(s, "타로 부스") > 0 ? 1 : 0, lease: T.room === "lease" ? 1 : 0 } : null; }, // 유료 상담(3단계)부터
  webnovel(s) { const W = s.webnovel; return W && (W.work || W.works?.length) ? {} : null; },
  pr(s) { const n = (s.pr?.rooms || []).filter((x) => x.status === "open").length; return n ? { rooms: n, rev: inc(s, "파티룸 매출") } : null; },
  airbnb(s) { const L = (s.ab?.units || []).filter((u) => u.last); return L.length ? { units: L.length, stays: L.reduce((a, u) => a + (u.last.stays || 0), 0), rev: inc(s, "에어씨앤씨 매출") } : null; },
  ucafe(s) { const n = s.uc?.stores?.length || 0; return n ? { stores: n } : null; },
  chicken(s) { const n = s.chicken?.stores?.length || 0; return n ? { stores: n } : null; },
  petsit(s) { const C = s.petsit; return C && (C.homes?.length || C.g?.place) ? { visits: (C.homes || []).reduce((a, h) => a + (h.done || 0), 0), site: C.g?.place ? 1 : 0 } : null; },
  buying(s) { const B = s.buying; return B && B.mode >= 2 ? { orders: B.last?.ord || 0 } : null; }, // 주문 대행을 시작한 뒤부터
  carwash(s) { const C = s.carwash, L = C?.last; return C && (C.bases?.length || C.place) ? { runs: C.runs || 0, cars: (L?.mine || 0) + (L?.staffCars || 0) } : null; },
  pioneer(s) { const T = s.pioneer, g = T?.groups?.[0]; return g?.made ? { stage: T.g || 1, meets: T.last?.meets || 0, rev: ["참가비", "체험비", "소품", "클래스", "키트", "워크숍·강연", "책·영상·자문"].reduce((a, k) => a + inc(s, "취미 개척 " + k), 0) } : null; }, // 12-17 취미 개척
  club(s) { const C = s.club; return C?.kind && C.members ? { runs: C.last?.hosted || 0, members: C.members, helps: C.members > 20 ? (C.last?.hosted || 0) * Math.ceil((C.members - 20) / 10) : 0, rev: inc(s, "모임 회비") } : null; },
};

// 이번 달 항목별 금액 [[이름, 만원]]. 영업 전이면 빈 배열
export function sideItems(s, job) {
  const T = D.SIDE_ITEMS?.[job], C = T && COUNT[job]?.(s); if (!C) return [];
  const pi = SYN.pi(s), out = [];
  for (const it of T.items) {
    const v = it.fix !== undefined ? fixAt(it.fix, C.stage) * pi : it.per ? (C[it.per] || 0) * it.v * pi : it.rate ? (C[it.of] || 0) * it.rate : 0; // 매출 비례는 매출에 이미 물가가 들어 있다
    if (v >= 0.05) out.push([it.n, r1(v)]);
  }
  return out;
}

// 달 정산: 돈을 빼고 장부에 적는다. 돌려주는 것 = 이번 달 낸 합계
export function charge(s, job, disc) { // disc: 항목 합계를 이 비율만큼 덜 낸다(defs SIDECOST_MODE "disc" 일 때만 0 이 아니다)
  if (!scOn(job)) return 0;
  const V = S(s), L = sideItems(s, job).map(([n, v]) => [n, disc ? r1(v * (1 - disc)) : v]), tot = r1(L.reduce((a, [, v]) => a + v, 0));
  (V.last ||= {})[job] = [...L, ...(V.add?.[job] || [])]; if (V.add) delete V.add[job]; // 장면에서 낸 장비 교체비도 같은 달 영수증에 풀어 보인다
  if (tot > 0) { s.cash -= tot; addMoney(s, "exp", D.SIDE_ITEMS[job].label, tot); }
  return tot;
}

// 12-16 저녁: 투잡이 자기 달 정산에서 이름별로 뗀 돈(구매대행 판매비용). 돈은 그쪽에서 이미 뺐고 여기서는 영수증에 풀어 보일 것만 적어 둔다
export function noteOwn(s, label, L) { const V = S(s); (V.own ||= {})[label] = (L || []).filter(([, v]) => v >= 0.05).map(([n, v]) => [n, r1(v)]); }
export function ownRows(s, M, receipt) { for (const [k, L] of Object.entries(s.mk?.sc?.own || {})) if (M.exp[k] && L.length) (receipt.sc ||= {})[k] = L; }

// ── 장비 교체 ──
export const EQ_TEXT = {
  cs: {
    ask: ["노트북이 버벅인다", "화상 상담 중에 화면이 멈췄다. 멘티 얼굴이 굳은 채로 10초. 다시 접속하니 채팅창에 \"선생님, 끊겼어요\"가 세 줄 올라와 있다.\n\n자소서 파일 스무 개를 띄우면 팬이 비행기 소리를 낸다."],
    askV: [["팬 소리가 상담을 덮는다", "멘티가 말을 멈추고 물었다. \"선생님, 뒤에 청소기 돌리세요?\" 노트북 팬 소리였다.\n\n자소서 파일 하나를 여는 데 한참이 걸린다."], ["배터리가 20분을 못 간다", "카페에서 첨삭을 하다 화면이 어두워졌다. 충전기를 꽂을 자리를 찾아 세 번 자리를 옮겼다.\n\n산 지 몇 해 된 노트북이다."]],
    dead: ["노트북이 안 켜진다", "전원 버튼을 눌러도 화면이 까맣다. 충전기를 바꿔 꽂아도 그대로다.\n\n오늘 저녁 상담이 세 건이다."],
    new: "새 노트북은 조용하다. 파일 스무 개가 한 번에 열린다. 카드 명세서도 한 번에 열렸다.",
    used: "전 주인이 붙여 둔 스티커 자국이 남아 있다. 그래도 화면은 안 멈춘다.",
    wait: "받침대에 손선풍기를 붙였다. 팬 소리가 두 배가 됐다.",
  },
  tutoring: {
    ask: ["펜이 반 박자 늦다", "화면에 그은 선이 손보다 반 박자 늦게 따라온다. 학생이 물었다. \"쌤, 그거 6이에요 0이에요?\"\n\n태블릿을 산 지 벌써 몇 해다."],
    askV: [["화면에 금이 갔다", "필기하던 펜 끝이 금 위에서 자꾸 미끄러진다. 학생이 물었다. \"쌤, 화면에 거미줄 있어요.\""], ["충전이 반만 된다", "수업 두 개를 하고 나면 태블릿이 뜨끈하게 식어 간다. 세 번째 수업은 충전기에 묶인 채로 했다."]],
    dead: ["태블릿이 꺼졌다", "수업 시작 5분 전. 태블릿 화면에 세로줄이 가더니 꺼졌다. 다시 켜지지 않는다.\n\n오늘은 공책을 카메라에 비추며 버텼다."],
    new: "선이 손끝에 붙는다. 학생이 먼저 알아봤다. \"오, 쌤 글씨 예뻐졌다.\"",
    used: "모서리가 조금 찍혀 있다. 그래도 6은 6으로 써진다.",
    wait: "숫자를 크게 쓰기로 했다. 한 화면에 세 줄밖에 안 들어간다.",
  },
  insta: {
    ask: ["사진이 뿌옇다", "카페 창가에서 찍은 컷이 전부 뿌옇다. 렌즈를 닦아도 그대로다. 옆자리 사람은 같은 커피를 찍고 있는데 김까지 선명하다."],
    askV: [["초점이 자꾸 엇나간다", "음식 사진의 초점이 접시 뒤 벽지에 맞는다. 다섯 장을 찍으면 한 장이 겨우 쓸 만하다.\n\n협찬사가 원본 파일을 달라고 했다."], ["셔터가 한 박자 늦다", "웃는 얼굴을 찍으려는데 셔터가 늦게 눌린다. 사진 속 친구는 늘 웃기 직전이거나 웃은 직후다."]],
    dead: ["카메라가 떨어졌다", "셔터를 누르는데 소리가 이상했다. 렌즈가 들어간 채 나오지 않는다.\n\n협찬 촬영이 이틀 뒤다."],
    new: "커피 김이 한 올씩 찍힌다. 계정보다 커피가 더 잘 나왔다.",
    used: "전 주인이 찍은 고양이 사진 세 장이 남아 있었다. 잘 찍혀 있어서 믿음이 갔다.",
    wait: "뿌연 사진에 필터를 씌웠다. '감성'이라고 적었다.",
  },
  vibe: {
    ask: ["빌드가 안 끝난다", "버튼을 누르고 커피를 내려 왔는데 막대가 절반이다. 마셔도 절반이다. 노트북 바닥은 계란을 익힐 만큼 뜨겁다."],
    askV: [["팬이 이륙한다", "에디터 창 두 개에 브라우저 하나. 노트북 팬이 비행기처럼 돈다. 옆자리 사람이 이어폰을 꼈다."], ["저장할 때마다 멈춘다", "저장을 누르면 화면이 3초씩 얼어붙는다. 그 3초 동안 무엇을 고치려 했는지 잊는다."]],
    dead: ["노트북이 안 켜진다", "새벽에 저장을 누른 순간 화면이 꺼졌다. 전원을 눌러도 까맣다.\n\n납품은 모레다."],
    new: "막대가 한 번에 끝까지 찼다. 커피를 내릴 시간이 없어졌다.",
    used: "키보드 한 줄이 닳아 글자가 안 보인다. 어차피 안 보고 친다.",
    wait: "창을 절반 닫고 다시 눌렀다. 막대가 조금 더 성실해졌다.",
  },
  webnovel: {
    ask: ["'ㅇ'이 안 눌린다", "키보드의 'ㅇ'이 두 번에 한 번만 눌린다. 주인공이 \"아니\"라고 해야 할 자리에 \"ㅏ니\"라고 했다.\n\n이 노트북으로 쓴 글자가 백만 자가 넘는다."],
    askV: [["화면이 깜빡인다", "원고 창이 1초에 한 번씩 깜빡인다. 오래 보면 문장도 같이 깜빡이는 것 같다.\n\n이 노트북으로 쓴 화가 수백 화다."], ["자판이 끈적하다", "커피를 한 번 쏟은 뒤로 스페이스바가 끈적하게 올라온다. 띄어쓰기가 한 박자씩 늦는다."]],
    dead: ["노트북이 안 켜진다", "마감 세 시간 전, 화면이 꺼졌다. 원고는 다행히 올려 둔 데까지 남아 있다.\n\n나머지는 휴대폰으로 썼다. 엄지가 저리다."],
    new: "모든 자음이 제 몫을 한다. 첫 문장이 조용히 들어갔다.",
    used: "중고 노트북의 바탕화면에 '퇴사 계획'이라는 빈 폴더가 남아 있었다.",
    wait: "'ㅇ'이 적은 문장을 쓰기 시작했다. 문체가 바뀌었다는 댓글이 달렸다.",
  },
  carwash: {
    ask: ["물줄기가 가늘다", "고압 세척기 물줄기가 예전만 못하다. 휠에 붙은 흙이 그대로 있다. 옆에서 보던 손님이 말했다. \"그거 물총이에요?\""],
    askV: [["호스에서 물이 샌다", "고압 호스 이음새에서 물이 새어 신발이 다 젖었다. 테이프를 감았더니 테이프도 젖었다.\n\n손님 차 옆에 물웅덩이가 생겼다."], ["모터가 쉬었다 돈다", "세척기 모터가 돌다 멈추고, 쉬었다 다시 돈다. 그 사이 거품이 차 위에서 말라 간다.\n\n오늘 예약은 아직 네 대다."]],
    dead: ["세척기가 멈췄다", "지하 주차장에서 세척기가 큰 소리를 내고 멈췄다. 호스 끝에서 물이 한 방울 떨어졌다.\n\n예약이 두 대 더 남았다."],
    new: "첫 물줄기에 흙이 벽까지 날아갔다. 벽도 닦았다.",
    used: "소리는 크지만 물은 세다. 동네가 다 내가 온 걸 안다.",
    wait: "솔질을 두 배로 했다. 팔도 두 배로 아프다.",
  },
};
const askOf = (s, job, T) => { const L = [T.ask, ...(T.askV || [])].map((x, i) => ({ id: String(i), x })), v = L.length > 1 ? txPick(s, "eq_" + job, L) : L[0]; return v.x; }; /* 저장 s.txv["eq_<투잡>"] = 지난 벌 */
export function equipMonth(s, r, scenes) {
  if (!D.SIDECOST_ON) return;
  const V = S(s);
  for (const job of s.sj?.active || []) {
    const Q = D.SIDE_EQUIP?.[job], T = EQ_TEXT[job]; if (!Q || !T || !scOn(job) || !COUNT[job]?.(s)) continue;
    if (V.eq[job] === undefined) { V.eq[job] = s.t + r.int(Q.every[0], Q.every[1]); continue; }
    if (s.t < V.eq[job] || s.pending?.onChoose === "mk_equip" || s.sceneQ?.some((x) => x.onChoose === "mk_equip")) continue;
    const pi = SYN.pi(s), c1 = Math.round(Q.cost * pi / 10) * 10, c2 = Math.round(Q.used * pi / 10) * 10, dead = (V.eqW[job] || 0) >= Q.waitMax, label = D.SIDE_ITEMS[job].label;
    const [title, text] = dead ? T.dead : askOf(s, job, T); /* 12-21 재미 손질 B-3(다): 바꿀 때가 됐다는 글을 투잡마다 세 벌로 */
    V.eq[job] = s.t + 1; // 장면이 처리될 때 다음 달을 다시 정한다(닫지 못하고 넘어가도 다음 달에 또 뜨게)
    scenes.push({ kind: "event", tag: D.SIDEJOBS[job]?.n || job, title, text, onChoose: "mk_equip", eqJob: job, choices: [
      { key: "new", t: `새 ${Q.n}${((Q.n.charCodeAt(Q.n.length - 1) - 0xac00) % 28) % 8 ? "으로" : "로"} 바꾼다 (−${won(c1)})`, eff: { cash: -c1, cashAs: label, mental: 2 }, text: T.new },
      { key: "used", t: `중고로 바꾼다 (−${won(c2)})`, eff: { cash: -c2, cashAs: label }, text: T.used },
      ...(dead ? [] : [{ key: "wait", t: "조금 더 버틴다", eff: { mental: -3 }, text: T.wait }]),
    ] });
  }
}
export const SC_CHOOSE = {
  mk_equip(s, r, i, okv, sc) {
    const job = sc.eqJob, Q = D.SIDE_EQUIP?.[job], ch = sc.choices[i]; if (!Q || !ch) return [];
    const V = S(s), k = ch.key;
    if (k === "wait") { V.eqW[job] = (V.eqW[job] || 0) + 1; V.eq[job] = s.t + Q.wait; return []; }
    V.eqW[job] = 0; V.eq[job] = s.t + (k === "new" ? r.int(Q.every[0], Q.every[1]) : r.int(Q.usedEvery[0], Q.usedEvery[1]));
    ((V.add ||= {})[job] ||= []).push([`${Q.n} 교체`, -(ch.eff?.cash || 0)]);
    return [];
  },
};
