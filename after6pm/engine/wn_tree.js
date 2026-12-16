// 12-16 웹소설 장르 RPG 묶음 G: 작가 수첩(스킬 트리 세 갈래)과 칭호 데이터. 공통 틀 engine/tree.js 의 손님(전직 없음). 스위치 WN_RPG 를 켤 때만 읽힌다.
// 트리: 전직이 없어 dirs 는 비우고, 갈래 셋(기획 · 집필 · 독자)을 groups 에 둔다. 갈래마다 다섯 칸 + 끝칸, 앞 칸부터 차례로 찍는다. 한 칸 2점(12-16 측정: 1점이면 판 끝에 87%가 18칸을 다 찍어 고를 것이 없었다. 2점이면 열 칸 안팎).
// 포인트(엔진 webnovel.js treePts): 작가 단계(2~5단계, 1점씩) + 장르 고비를 넘은 수(rpg.pt) + 완결 WN_TP.fin 질마다 1점. 저장하지 않고 매번 다시 센다.
// 효과 키는 엔진(webnovel.js)에서 읽는 곳이 하나씩이다(KEYS). 끈 판·트리 없는 판은 tx() 가 0 이라 모든 식이 그대로다.
// 칸 이름·설명은 고쳐도 되지만 id 는 바꾸지 않는다(저장의 got 에 옛 id 가 남는다).
// 12-16 측정(2회차 300판): 처음 값(원고 +10% · 수익 +3% · 인세 +10% …)에 열한 칸쯤 찍힌 판은 파이어율 31~34%(수첩 없는 판 28~29%)라 돈에 닿는 칸을 절반쯤으로 줄였다.

export const WN_TP = { lv: 4, fin: 4 }; // 작가 단계로 받는 점수 한도 · 완결 몇 질마다 1점
export const BOT_FIRST = typeof process !== "undefined" && process.env?.WNTREE_BOT ? process.env.WNTREE_BOT : null; // 측정용: 봇이 먼저 채울 갈래(plan · write · read). 없으면 세 갈래를 고르게

export const KEYS = {
  note: "noteMax 컨셉 노트 칸", fitFloor: "planScore 궁합 감점 없음", boom: "rpgStart 뜨는 장르를 탄 작품 크기", first: "rpgStart 새 작품 첫 독자", trial: "rpgTry 시험 연재 반응 점수", bornMax: "bornMax 내가 여는 장르 수",
  eps: "writeEps 원고 한 번에 쓰는 화수", punk: "month 펑크 난 달 독자 이탈", tired: "month 연재 피로", tail: "finish 완결작 인세", wallRe: "choose.wn_wall 고비 다시 도전까지 달 수", daily: "month 주 5회 연재 멘탈 소모",
  buzz: "act wn_reader 독자 소통 유입", paidKeep: "month 유료 전환 때 떠나는 독자", pay: "month 연재 수익", rev: "revCheck 역주행 확률", imOther: "rpgStart 다른 장르를 쓸 때 필명 이미지 손해", pen: "finish 완결 때 필명 팬",
};
const N = (id, n, d, fx, end) => ({ id, n, d, fx, ...(end ? { end: 1 } : {}) });

export const WN_TREE = {
  id: "webnovel",
  cost: { base: 1, grp: 2, s1: 1, s2: 1, half: 1 },
  sub: 0,
  base: [],
  groups: {
    plan: { n: "기획 노트", nodes: [
      N("p1", "메모장 세 권째", "컨셉 노트 +2칸", { note: 2 }),
      N("p2", "상극도 요리한다", "장르·주인공 궁합이 어긋나도 기획 감점이 없다", { fitFloor: 1 }),
      N("p3", "랭킹 새로고침", "뜨는 장르를 일찍 탄 작품이 3% 더 커진다", { boom: 0.03 }),
      N("p4", "제목이 절반", "새 작품 첫 독자 +5%", { first: 0.05 }),
      N("p5", "5화 안에 승부", "시험 연재 반응 +2", { trial: 2 }),
      N("p6", "장르를 짓는 사람", "내가 여는 장르 3 → 4개", { bornMax: 1 }, 1),
    ] },
    write: { n: "집필 근육", nodes: [
      N("w1", "하루 오천 자", "원고 한 번에 쓰는 화수 +5%", { eps: 0.05 }),
      N("w2", "펑크 공지 쓰는 법", "펑크 난 달 독자 이탈 −20%", { punk: -0.2 }),
      N("w3", "손목 보호대", "연재 피로 −5%", { tired: -0.05 }),
      N("w4", "완결까지 달린 독자", "완결작 인세 +5%", { tail: 0.05 }),
      N("w5", "덮었다 다시 편다", "고비에 막힌 뒤 다시 도전까지 3달 → 1달", { wallRe: -2 }),
      N("w6", "연재 괴물", "주 5회 연재의 멘탈 소모 3 → 2", { daily: 1 }, 1),
    ] },
    read: { n: "독자와의 거리", nodes: [
      N("r1", "답글 장인", "독자 소통 한 번의 유입 +10%", { buzz: 0.1 }),
      N("r2", "51화의 문턱", "유료 전환 때 떠나는 독자 25 → 22%", { paidKeep: -0.03 }),
      N("r3", "정주행 결제", "연재 수익 +2%", { pay: 0.02 }),
      N("r4", "숨은 명작 추천 글", "역주행 확률 +5%p", { rev: 0.05 }),
      N("r5", "필명이 장르", "다른 장르를 쓸 때 필명 이미지 손해 절반", { imOther: 0.5 }),
      N("r6", "완결 공지 아래의 줄", "완결 때 필명 팬 +5%", { pen: 0.05 }, 1),
    ] },
  },
  dirs: {},
};
if (typeof process !== "undefined" && process.env?.WNTREE) { const o = JSON.parse(process.env.WNTREE); for (const g of Object.values(WN_TREE.groups)) for (const x of g.nodes) for (const k of Object.keys(x.fx)) if (typeof o[k] === "number") x.fx[k] = o[k]; if (o.tp) Object.assign(WN_TP, o.tp); if (typeof o.cost === "number") WN_TREE.cost.grp = o.cost; } // 시험용(봇): WNTREE='{"pay":0,"eps":0}' 처럼 효과 값을 덮어쓴다

// ───────── 칭호 ─────────
// 고정 칭호: ok(v) 가 참이 되는 달에 얻는다. v = 엔진 titleFacts(s) 가 센 값. d = 얻은 까닭(얻은 뒤에만 보인다)
// 장르 칭호(g5·g7·g10:<장르>)와 시조 칭호(nf:<두 장르 키>)는 엔진이 이름을 만든다. 칭호에는 효과가 없다(볼거리).
export const WN_TITLES = [
  { id: "two5", n: "양손잡이 작가", d: "두 장르를 인기 단계까지 올렸다", ok: (v) => v.lv5 >= 2 },
  { id: "five5", n: "다섯 장르를 건넌 작가", d: "다섯 장르를 인기 단계까지 올렸다", ok: (v) => v.lv5 >= 5 },
  { id: "nomad", n: "장르 유목민", d: "여덟 장르로 연재했다", ok: (v) => v.genres >= 8 },
  { id: "lost30", n: "컨셉 서른 개를 날린 작가", d: "시험 연재에서 컨셉 서른 개가 무반응이었다", ok: (v) => v.lost >= 30 },
  { id: "day1000", n: "무명 1,000일", d: "첫 1화를 올리고 서른세 달을 계약 없이 썼다", ok: (v) => v.unsigned >= 33 },
  { id: "surf", n: "유행 서퍼", d: "뜨는 장르를 일찍 탄 작품이 세 편이다", ok: (v) => v.bU >= 3 },
  { id: "red", n: "끝물 생존자", d: "끝물에 올라탄 작품을 완결까지 끌고 갔다", ok: (v) => v.bD >= 1 },
  { id: "rev3", n: "역주행의 신", d: "묻혔던 작품이 세 번 다시 떠올랐다", ok: (v) => v.rev >= 3 },
  { id: "breaker", n: "장르 파괴자", d: "두 장르를 섞은 작품이 세 편이다", ok: (v) => v.mix >= 3 },
  { id: "combo5", n: "조합 수집가", d: "명조합 다섯 개를 도감에 적었다", ok: (v) => v.combos >= 5 },
  { id: "wall5", n: "고비를 넘는 사람", d: "장르의 고비를 다섯 번 넘었다", ok: (v) => v.walls >= 5 },
  { id: "fin10", n: "완결 열 질", d: "작품 열 편을 끝까지 썼다", ok: (v) => v.done >= 10 },
];
export const G_TITLE = { 5: (g) => `${g} 인기 작가`, 7: (g) => `${g} 장인`, 10: (g) => `${g} 대가` }; // 장르 Lv5 · 7 · 10
export const G_TITLE_D = { 5: "이 장르에서 이름이 돌기 시작했다", 7: "이 장르 독자는 필명만 보고 1화를 연다", 10: "이 장르 공모전 심사를 맡는다" };
