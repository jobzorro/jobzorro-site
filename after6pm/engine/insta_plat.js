// 12-19 인별 플랫폼 묶음(대표 "플랫폼에 맞는 미니게임 · 플랫폼 적응 노력 · 올리는 글 화보를 풍성하게").
//   ① 올릴 글 후보 석 장: 형식(영상 / 사진·카드) × 성격(내용 위주 / 그림 위주) = 네 칸. 고른 칸에 따라 노출·일관성·화보가 갈린다.
//   ② 플랫폼 적응 과제: 대세가 바뀌면 과제 셋(연습 글 · 익히기 · 옛 팔로워). 다 하면 손에 익고, 안 하면 석 달 뒤부터 '서툰 문법'으로 노출이 깎인다.
//   ③ 글·플랫폼 화보(img/cg/igp_*) 고르기.
// 이 파일은 insta.js 를 부르지 않는다(서로 부르기 방지). 필요한 것은 insta.js 가 H 로 넘긴다.
// 엔진 난수(r)를 쓰지 않는다. 고르는 값은 판 씨앗 + 달 + 올린 수의 해시뿐 → 봇 난수 차례가 그대로다.
// 스위치: IG_PLAT_ON(기본 켬). 끄면(node 환경변수 IGPLAT2=0) 올리기·이사가 예전과 같다.
import { hashStr } from "./rng.js";
import { CG } from "../gen/cg.js";

const OFF = typeof process !== "undefined" && process.env?.IGPLAT2 === "0";
export const IG_PLAT_ON = !OFF;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// ───────── 글 유형 네 칸(= 컨셉 포맷 네 가지와 같은 칸) ─────────
// v: 영상인가 · c: 내용 위주인가
export const CELLS = { photo: { v: 0, c: 0 }, reels: { v: 1, c: 0 }, info: { v: 0, c: 1 }, vlog: { v: 1, c: 1 } };
export const CELL_KEYS = Object.keys(CELLS);
export const FORM_N = ["글·사진", "영상"], NAT_N = ["그림 위주", "내용 위주"];
export const cellTag = (k) => `${FORM_N[CELLS[k].v]} · ${NAT_N[CELLS[k].c]}`;
// 플랫폼이 미는 칸(data/insta_plat.json plats 의 k 순서와 같다. 7번째 대세부터는 1~5를 돌려 쓴다)
const PK = ["feed", "short", "live", "audio", "room", "letter"];
export const pkOf = (i) => PK[i < PK.length ? Math.max(0, i) : 1 + ((i - 1) % (PK.length - 1))];
export const PUSH = { feed: "photo", short: "reels", live: "vlog", audio: "info", room: "photo", letter: "info" };
// 주제와 잘 맞는 칸 · 주제 묶음(화보 배경)
export const TOPIC_LIKE = { daily: "vlog", fit: "reels", food: "photo", space: "photo", career: "info", travel: "vlog", pet: "reels", fashion: "photo" };
const GRP = { daily: "life", food: "life", pet: "life", fit: "out", travel: "out", fashion: "work", space: "work", career: "work" };
// 밸런스 손잡이: form·nat = [안 맞음, 맞음] 노출 배수 · topic 주제와 맞는 칸 · trend 요즘 유행 칸 · str = [약한 쪽, 강한 쪽] · lo~hi 합친 배수 범위
//   two 두 축이 다 다른 글의 일관성 추가 · raw 서툰 문법 노출 · need 연습 글 수 · famFan·famFp 적응을 끝낸 날 팬심·팔로워 % · pro 장비 화보가 섞이는 팔로워
// 12-20 재미 재검토 3번(대표 "추천대로"): 다른 칸이 고를 만하게 폭을 넓힘. 예전 form [0.95, 1.05] · nat [0.97, 1.04] · topic 1.04 · trend 1.05 · str [0.98, 1.03] · lo 0.88 · hi 1.18
//   drift = 후보 카드(1·2번)로 벗어난 글의 일관성(예전 −4 → −3, 두 축이 다르면 two 만큼 더). 폭을 넓히니 모험하는 판의 파이어율이 내려가 1 덜어 맞춤. 빠른 창·실험 릴스·예전 봇의 벗어난 글은 −4 그대로(insta.js)
//   미는 칸(두 축 맞음) ×1.22 · 형식만 맞음 ×1.08 · 성격만 맞음 ×0.99 · 둘 다 안 맞음 ×0.88(유행·주제·강점이 붙으면 더, 최대 ×1.25)
export const K = { form: [0.92, 1.13], nat: [0.96, 1.08], topic: 1.05, trend: 1.06, str: [0.97, 1.04], lo: 0.85, hi: 1.25, drift: -3, two: -2, raw: 0.94, need: 2, famFan: 3, famFp: 1.5, pro: 10000, hitGap: 24,
  bot: { alt: typeof process !== "undefined" && process.env?.IGPALT !== undefined ? +process.env.IGPALT : 1.06, cons: typeof process !== "undefined" && process.env?.IGPCONS !== undefined ? +process.env.IGPCONS : 85, task: 0.5, adv: typeof process !== "undefined" && process.env?.IGPADV !== undefined ? +process.env.IGPADV : 0 } }; /* 12-20 adv = 사람 흉내 갈래: 그 확률로 노출 ×1.10 이상 카드를 일관성 60 이상이면 고른다(두 축이 다른 글 포함, 기본 0 = 끔) */ // 봇: 노출 배수가 alt 이상이고 일관성이 cons 이상일 때만 다른 칸을 고른다(봇은 일관성 78부터 협찬을 받으므로 85 · 70으로 두면 10년 누적 이익 −13%) · 달마다 task 확률로 적응 과제 하나 · 손잡이 IGPALT · IGPCONS

// 소재 한 줄(주제 × 칸, 다섯 줄씩. 12-20 두 줄 → 다섯 줄). 실제 이름 없음
const SUBJ = {
  daily: { photo: ["창가 아침 햇살 한 장", "오늘 산 것들을 가지런히", "퇴근길 노을 진 골목 한 장", "식탁 위 커피 한 잔과 메모", "비 오는 날 우산 너머 거리"],
    reels: ["퇴근 뒤 10초 저녁 준비", "하루를 15초로 빨리 감기", "아침 준비 20초 빨리 감기", "빨래 개기 10초 빨리 감기", "출근 전 도시락 싸기 15초"],
    info: ["퇴근 뒤 한 시간 쓰는 법 정리", "한 주 집밥 계획 카드", "한 달 생활비 나눠 쓰는 표", "자취 첫 달 살 것 목록", "냉장고 정리 순서 네 장"],
    vlog: ["퇴근하고 밥 차려 먹는 저녁 이야기", "주말 장보기 따라다니기", "월요일 아침부터 밤까지 하루", "혼자 보내는 일요일 이야기", "회사 끝나고 동네 한 바퀴"] },
  fit: { photo: ["해 뜨는 트랙 위 운동화", "운동 끝난 뒤 땀 젖은 수건 한 장", "거울 앞 오늘의 기록 한 장", "덤벨 옆 물병과 기록장", "비 갠 뒤 젖은 운동장"],
    reels: ["새벽 러닝 15초", "한 동작을 세 각도로 이어 붙이기", "스쿼트 백 개를 1분으로", "줄넘기 박자 맞추기 10초", "운동 전과 후 5초 비교"],
    info: ["초보 러닝 4주 계획 카드", "무릎 안 다치는 자세 네 장", "퇴근 뒤 30분 집 운동 순서", "운동 전 스트레칭 다섯 동작", "한 주 식단 기록 정리"],
    vlog: ["첫 대회 나가는 날 따라가기", "새벽 운동 가는 길 수다", "운동하러 처음 간 날 이야기", "한 달 운동 결산 수다", "비 오는 날 집에서 버틴 운동기"] },
  food: { photo: ["국물 한 그릇을 위에서 한 장", "줄 서서 먹은 집의 한 상", "막 구운 빵 단면 한 장", "골목 끝 작은 식당 간판", "디저트 접시 위 빛 한 줄기"],
    reels: ["국물 붓는 순간 3초", "치즈 늘어나는 한 입 5초", "철판 위 지글지글 7초", "면 들어 올리는 순간 3초", "노른자 톡 터지는 5초"],
    info: ["혼자 가기 좋은 집 다섯 곳 정리", "실패 없는 주문 순서 카드", "만 원으로 먹는 점심 지도", "동네 빵집 요일별 나오는 빵", "줄 안 서는 시간대 정리"],
    vlog: ["시장 골목 먹으며 걷기", "줄 서는 집, 기다린 만큼인지 이야기", "퇴근길 포장마차 들른 밤", "처음 가 본 동네에서 먹은 하루", "엄마 손맛 따라 해 본 주말"] },
  space: { photo: ["새로 꾸민 선반 한 칸", "해 질 녘 방 한쪽", "창틀 위 화분 셋", "침대 옆 작은 스탠드 불빛", "정리 끝낸 책상 위 한 장"],
    reels: ["방 꾸미기 전과 후 빨리 감기", "조명 하나로 달라지는 3초", "커튼 바꾸는 10초 전환", "벽에 액자 거는 15초", "옷장 문을 열면 정리된 5초"],
    info: ["좁은 방 넓게 쓰는 법 네 장", "조명 고르는 순서 정리", "원룸 가구 놓는 법 세 가지", "만 원대 소품 고르는 법", "수납함 크기 재는 법 카드"],
    vlog: ["방 한 칸 바꾸는 하루", "가구 옮기며 떠드는 주말", "이사 첫날 짐 풀기 이야기", "중고 가구 실어 온 날", "베란다에 작은 정원 만드는 주말"] },
  career: { photo: ["퇴근 뒤 책상 정리 컷", "오늘의 필기 한 쪽", "모니터 옆 할 일 쪽지들", "야근 끝난 사무실 창밖 야경", "새 다이어리 첫 장"],
    reels: ["책상 정리 20초", "출근 준비 15초 빨리 감기", "보고서 고치는 손 10초", "점심시간 산책 15초", "퇴근 버튼 누르는 3초"],
    info: ["회의록 빨리 쓰는 법 다섯 장", "연차별로 해 둘 것 정리", "표 계산 단축키 열 개 카드", "메일 첫 줄 쓰는 법 정리", "면접 전날 볼 것 네 장"],
    vlog: ["퇴근 뒤 책상 앞 이야기", "이직을 고민한 한 주 이야기", "첫 출근 날 하루", "발표를 망친 날 퇴근길 이야기", "자격증 시험 보러 간 주말"] },
  travel: { photo: ["역 승강장의 긴 그림자", "산길 끝 전망대 한 장", "바닷가 모래 위 발자국", "낯선 동네 골목의 파란 대문", "숙소 창밖 아침 풍경"],
    reels: ["출발부터 도착까지 빨리 감기", "점프 한 번에 장소가 바뀌는 전환", "기차 창밖 풍경 10초", "파도 밀려오는 5초", "캐리어 끌고 걷는 15초"],
    info: ["짐 싸기 목록 한 장 정리", "하루 코스별 걸린 시간 비교", "당일치기 경비 정리 카드", "비 오는 날 갈 곳 다섯", "숙소 고르는 순서 네 장"],
    vlog: ["기차 타고 하루 여행 이야기", "길을 잃은 오후 이야기", "연차 하루 쓴 혼자 여행", "버스 놓친 날 일정 바꾸기", "섬에서 보낸 1박 2일"] },
  pet: { photo: ["창가에 앉은 녀석의 뒷모습", "자는 얼굴 가까이서 한 장", "산책길 낙엽 위 발바닥", "새 장난감 앞 갸웃한 얼굴", "소파 한쪽을 차지한 모습"],
    reels: ["꼬리 흔드는 15초", "간식 앞에서 기다리는 5초", "퇴근하면 달려오는 3초", "목욕 뒤 몸 터는 5초", "장난감 쫓아 뛰는 10초"],
    info: ["처음 키울 때 알아 둘 것 정리", "산책 준비물 한 장 카드", "여름 더위 나는 법 네 장", "사료 바꾸는 순서 정리", "병원 가기 전 적어 갈 것"],
    vlog: ["같이 산책하며 하는 수다", "병원 다녀온 날 이야기", "처음 집에 온 날 이야기", "생일 케이크 만든 하루", "같이 캠핑 간 주말"] },
  fashion: { photo: ["옷걸이에 건 이번 주 조합", "거울 앞 오늘의 신발", "가을 코트 소매 끝 한 장", "가방 속 물건 펼쳐 놓기", "출근 옷 전신 한 장"],
    reels: ["옷 갈아입는 전환 컷", "한 벌로 세 가지 입기 15초", "셔츠 소매 걷는 법 5초", "요일별 출근 옷 빨리 감기", "목도리 매는 법 세 가지 10초"],
    info: ["옷장 줄이는 순서 정리", "체형별 바지 길이 카드", "기본 옷 열 벌 목록", "색 맞추는 법 네 장", "세탁 표시 읽는 법 정리"],
    vlog: ["옷 고르며 떠드는 출근 준비", "옷장 정리하는 주말 이야기", "중고 옷 가게 돌아본 하루", "철 바뀌는 날 옷장 바꾸기", "면접 옷 고르러 간 날"] },
};

// ───────── 화보 고르기 ─────────
const filesOf = (key) => CG[key] || [];
export const cgHas = (key) => filesOf(key).length > 0;
// 글 화보: 터진 글 → _hit · 계정이 큰 뒤 셋에 하나 → _pro · 그 밖 → 주제 전용 + 주제 묶음을 한 바구니로. 그림이 없으면 일상 묶음으로 돌려 막는다
// 12-19 2차(대표 "인별 그림 더"): 주제 전용 그림(igp_<칸>_<주제>_n) 32장 · 터진 날·장비 두 번째. opt.used(최근 피드 그림)를 주면 아직 안 나온 그림부터 고른다
export const usedOf = (I) => (I?.feed || []).map((x) => x?.cg).filter(Boolean); // 최근 피드 12칸의 화보(앞일수록 최근)
const keyOf = (f) => f.replace(/_\d+\.\w+$/, "");
function pickLeast(U, h, used) {
  if (!used?.length || U.length < 2) return U[(h >>> 3) % U.length];
  const age = (f) => { const i = used.indexOf(f); return i < 0 ? 1e9 : i; }; // 클수록 오래전(안 나왔으면 가장 큼)
  const fresh = U.filter((f) => age(f) === 1e9);
  if (fresh.length) return fresh[(h >>> 3) % fresh.length];
  return U.reduce((a, b) => (age(b) > age(a) ? b : a)); // 다 나왔으면 가장 오래전에 나온 것
}
export function cgPost(cell, topic, h, opt = {}) {
  const g = GRP[topic] || "life", tiers = [], sk = CG_SKIP[topic] || [];
  if (opt.hit) tiers.push([`igp_${cell}_hit`]);
  if (opt.f >= K.pro && h % 3 === 0) tiers.push([`igp_${cell}_pro`]);
  tiers.push([`igp_${cell}_${topic}`, `igp_${cell}_${g}`], [`igp_${cell}_life`]);
  for (const ks of tiers) { const all = ks.flatMap(filesOf), L = all.filter((f) => !sk.includes(f.replace(/\.\w+$/, ""))); const U = L.length ? L : all; if (U.length) { const file = pickLeast(U, h, opt.used); return { key: keyOf(file), file }; } }
  return null;
}
// 같은 묶음 안에서도 주제와 안 맞는 그림은 건너뛴다(맛집·일상 계정에 고양이 영상, 반려동물 계정에 과자·시장 그림)
const CG_SKIP = { food: ["igp_reels_life_2"], daily: ["igp_reels_life_2"], pet: ["igp_reels_life_1", "igp_info_life_2", "igp_vlog_life_2"] };
export const cgOne = (key, h = 0) => { const L = filesOf(key); return L.length ? L[h % L.length] : null; };

// ───────── 올릴 글 후보 ─────────
const natStat = (s, c) => (c ? Math.max(s.st?.write || 0, s.st?.talk || 0) : s.st?.sense || 0);
// 이 칸의 글이 지금 받는 노출 배수와 까닭(화면 칩)
export function cellMul(s, cell, at) {
  const I = s.ins, C = CELLS[cell], P = CELLS[PUSH[pkOf(at)]], why = [];
  let m = 1;
  m *= K.form[C.v === P.v ? 1 : 0]; if (C.v === P.v) why.push("g:여기서 미는 형식"); else why.push("b:여기선 덜 미는 형식");
  m *= K.nat[C.c === P.c ? 1 : 0]; if (C.c === P.c) why.push(`g:${NAT_N[C.c]}가 먹히는 곳`);
  if (TOPIC_LIKE[I.cc?.topic] === cell) { m *= K.topic; why.push("g:내 주제와 잘 맞는 꼴"); }
  if (I.trend?.fmt === cell) { m *= K.trend; why.push("g:요즘 유행"); }
  const a = natStat(s, C.c), b = natStat(s, C.c ? 0 : 1);
  if (a - b >= 10) { m *= K.str[1]; why.push(`g:내 강점(${C.c ? "글·말" : "감각"})`); } else if (b - a >= 10) { m *= K.str[0]; why.push(`b:약한 쪽(${C.c ? "글·말" : "감각"})`); }
  return { m: clamp(m, K.lo, K.hi), why };
}
const seedOf = (s) => { const I = s.ins; return `${I.seed}:pc:${s.t}:${I.upT === s.t ? I.upN || 0 : 0}:${(I.posts || 0) + (I.reels || 0)}`; };
// 후보 석 장: 0번은 늘 컨셉대로. 1번은 지금 있는 곳(버티는 중이면 새 대세)이 미는 칸 → 유행 칸 → 남은 칸. 2번은 남은 칸에서
export function cands(s, H) {
  const I = s.ins, cc = I?.cc; if (!cc || !CELLS[cc.fmt]) return [];
  const P = I.pf || {}, at = P.at || 0, tgt = adTarget(s), base = seedOf(s), h = (x) => hashStr(base + ":" + x);
  const rest = CELL_KEYS.filter((k) => k !== cc.fmt), order = [];
  for (const k of [PUSH[pkOf(tgt ?? at)], I.trend?.fmt]) if (k && rest.includes(k) && !order.includes(k)) order.push(k);
  const left = rest.filter((k) => !order.includes(k)); if (left.length > 1 && h("sw") % 2) left.reverse();
  order.push(...left);
  const cells = [cc.fmt, order[0], order[1]];
  return cells.map((cell, i) => {
    const C = CELLS[cell], C0 = CELLS[cc.fmt], two = i > 0 && C.v !== C0.v && C.c !== C0.c, cm = i === 0 ? { m: 1, why: cellMul(s, cell, at).why } : cellMul(s, cell, at);
    const L = (SUBJ[cc.topic] || SUBJ.daily)[cell], cg = cgPost(cell, cc.topic, h("cg" + i), { f: I.f, used: usedOf(I) });
    return { i, arg: "c" + i, cell, kind: i === 0 ? "on" : "drift", two, mul: +cm.m.toFixed(3), why: cm.why, nm: H.fn(cell), tag: cellTag(cell), title: L[h("t" + i) % L.length], cg: cg?.file || null, cgk: cg?.key || null,
      prac: tgt != null && PUSH[pkOf(tgt)] === cell && !adDone(s, "p") };
  });
}
// 올리기 인자 → 고른 후보. "c0"~"c2" = 고른 카드. "on"(홈 빠른 창·예전 봇) = 0번 카드. "drift"·"off" = 예전 그대로(null)
export function candOf(s, arg, H) {
  if (!IG_PLAT_ON) return null;
  const m = /^c([0-2])$/.exec(String(arg ?? "")); if (!m && arg !== "on" && arg != null) return null;
  return cands(s, H)[m ? +m[1] : 0] || null;
}
// 올린 뒤: 기록 · 연습 글 · 화보. 돌려주는 값 { lines, first(이 칸을 처음 올림), cg(터졌으면 터진 날 화보로 바꾼 것) }
export function posted(s, pc, vir, H) {
  const I = s.ins, X = (I.px = I.px || { n: {}, t: {} }), lines = [];
  const first = X.t[pc.cell] === undefined; X.n[pc.cell] = (X.n[pc.cell] || 0) + 1; if (first) X.t[pc.cell] = s.t;
  if (pc.i > 0) lines.push(`${pc.nm}(${pc.tag}): 노출 ×${pc.mul.toFixed(2)}`);
  if (pc.prac) { const A = I.pf.ad; A.pr = (A.pr || 0) + 1; lines.push(`적응 연습 ${Math.min(A.pr, K.need)}/${K.need}`); lines.push(...adCheck(s, H)); }
  const hit = vir ? cgPost(pc.cell, I.cc.topic, hashStr(seedOf(s) + ":hit"), { hit: 1, f: I.f, used: usedOf(I) }) : null;
  const hitShow = vir && (X.h === undefined || s.t - X.h >= K.hitGap); if (hitShow) X.h = s.t; // 터진 글 화보 장면은 두 해에 한 번까지(같은 그림이 자꾸 뜨지 않게). 그림은 피드에 늘 남는다
  return { lines, first, scene: hitShow ? "hit" : first ? "first" : null, cg: hit?.file || pc.cg, cgk: hit?.key || pc.cgk };
}
const FIRST_TX = {
  photo: "한 장을 건지려고 서른 장을 찍었다. 올리고 나서도 자꾸 다시 열어 봤다.",
  reels: "삼각대를 세우고 같은 동작을 일곱 번 했다. 편집을 끝내니 자정이 넘었다.",
  info: "넣고 싶은 말을 반으로 줄이고, 또 반으로 줄였다. 남은 것만 카드에 앉혔다.",
  vlog: "카메라에 대고 혼자 말하는 게 이렇게 어색할 줄 몰랐다. 세 번째 테이크부터 목소리가 풀렸다.",
};
const HIT_TX = {
  photo: "아침에 눈을 뜨니 알림이 멈추지 않는다. 어제 올린 그 한 장이다.",
  reels: "화면을 내릴 때마다 숫자가 달라져 있다. 어제 올린 그 영상이 돌고 있다.",
  info: "저장했다는 알림이 줄지어 온다. 누군가 단체방에 내 카드를 올렸다고 한다.",
  vlog: "끝까지 봤다는 댓글이 달린다. 별것 아닌 내 하루를 사람들이 돌려 보고 있다.",
};
// 화보 장면(이야기 꼴: 그림 한 장 → 계속)
export function postScene(pc, kind, H, cg) {
  const f = cg || pc.cg; if (!f) return null;
  return { kind: "story", tag: "인별그램", cine: (kind === "hit" ? `igp_${pc.cell}_hit` : pc.cgk) || "igp_post", cineF: [f], title: kind === "hit" ? `터진 ${pc.nm}` : `처음 올린 ${pc.nm}`, text: (kind === "hit" ? HIT_TX : FIRST_TX)[pc.cell], choices: [{ t: "계속", eff: {}, text: "" }] };
}

// ───────── 플랫폼 적응 과제 ─────────
// p = 연습 글(그 플랫폼이 미는 칸의 글 need 번, 올리면 저절로 센다) · a = 익히기(돈 또는 품) · b = 옛 팔로워(지키기 또는 놓기)
// 선택지 ig = insta.js applyIg 효과(cost 만 원 · hp · ap · fan · cons · fp %)
export const TASKS = {
  short: {
    p: { n: "세로 영상 두 편 올려 보기", d: "릴스 꼴의 글을 두 번 올린다. 서툴러도 올려 봐야 손이 익는다." },
    a: { n: "첫 3초를 붙잡는 법", d: "여기선 끝까지 본 비율이 전부다. 무엇으로 배울까.", o: [
      { t: "편집 강의를 끊는다", s: "30만 원", ig: { cost: 30 }, r: "컷을 어디서 자르는지 처음 알았다. 돈이 아깝지 않았다." },
      { t: "잘되는 영상 백 편을 뜯어본다", s: "⚡1 · 스태미너 −4", ig: { ap: -1, hp: -4 }, r: "멈춰 가며 백 편을 봤다. 첫 장면에는 늘 움직임이 있었다." }] },
    b: { n: "사진을 보러 오던 사람들", d: "사진이 좋아서 따라온 사람들이 영상 앞에서 머뭇거린다.", o: [
      { t: "사진도 가끔 올리겠다고 달랜다", s: "팬심 +3 · 일관성 −3", ig: { fan: 3, cons: -3 }, r: "\"사진도 계속 올려 주세요\"에 하나하나 답했다. 피드는 조금 섞였다." },
      { t: "영상 계정으로 간다고 못 박는다", s: "팔로워 −2% · 일관성 +4", ig: { fp: -2, cons: 4 }, r: "몇 사람이 조용히 떠났다. 남은 피드는 한 방향을 본다." }] },
  },
  live: {
    p: { n: "편집 없는 방송 두 번", d: "브이로그 꼴의 글을 두 번 올린다. 말로 끌고 가는 연습이다." },
    a: { n: "조명과 마이크", d: "실시간은 다시 찍을 수 없다. 얼굴빛과 목소리가 그대로 나간다.", o: [
      { t: "방송 장비 한 벌을 들인다", s: "45만 원", ig: { cost: 45 }, r: "링 조명 하나에 방이 달라 보였다. 목소리도 또렷해졌다." },
      { t: "스탠드와 이어폰 마이크로 버틴다", s: "⚡1 · 스태미너 −3", ig: { ap: -1, hp: -3 }, r: "스탠드 각도를 스무 번 바꿨다. 창가 오후 네 시가 답이었다." }] },
    b: { n: "다듬은 글을 좋아하던 사람들", d: "공들여 다듬은 글을 기다리던 사람들에게 날것의 방송은 낯설다.", o: [
      { t: "방송을 잘라 다듬은 판도 올린다", s: "팬심 +3 · 일관성 −3", ig: { fan: 3, cons: -3 }, r: "방송 뒤 한 시간을 더 썼다. 예전 사람들이 댓글로 돌아왔다." },
      { t: "날것 그대로가 내 색이라고 말한다", s: "팔로워 −2% · 일관성 +4", ig: { fp: -2, cons: 4 }, r: "꾸밈없는 쪽을 골랐다. 떠난 사람도, 더 가까워진 사람도 있다." }] },
  },
  audio: {
    p: { n: "말로만 채우는 방 두 번", d: "정보 카드 꼴의 글을 두 번 올린다. 그림 없이 내용으로 붙잡는 연습이다." },
    a: { n: "목소리 다듬기", d: "얼굴도 사진도 없다. 목소리와 말의 순서가 전부다.", o: [
      { t: "발성 수업을 듣는다", s: "25만 원", ig: { cost: 25 }, r: "숨 쉬는 자리를 배웠다. 같은 말이 다르게 들린다." },
      { t: "녹음해서 내 목소리를 듣는다", s: "⚡1 · 스태미너 −3", ig: { ap: -1, hp: -3 }, r: "처음 십 분은 괴로웠다. \"어…\"를 세어 보니 마흔두 번이었다." }] },
    b: { n: "눈으로 보던 사람들", d: "예쁜 화면을 보러 오던 사람들은 소리만 있는 방에 잘 들어오지 않는다.", o: [
      { t: "방 소식에 사진 한 장을 곁들인다", s: "팬심 +3 · 일관성 −3", ig: { fan: 3, cons: -3 }, r: "방을 열 때마다 사진 한 장을 걸었다. 익숙한 이름들이 들어왔다." },
      { t: "귀로 듣는 사람만 남긴다", s: "팔로워 −2% · 일관성 +4", ig: { fp: -2, cons: 4 }, r: "숫자는 줄었다. 대신 끝까지 듣는 사람이 남았다." }] },
  },
  room: {
    p: { n: "액자 두 점 걸어 보기", d: "사진 카드 꼴의 글을 두 번 올린다. 한 장이 아니라 방 전체를 보는 연습이다." },
    a: { n: "방을 짓는 도구", d: "여기선 올린 글이 벽에 걸린다. 방을 지을 줄 알아야 한다.", o: [
      { t: "꾸밈 묶음을 산다", s: "40만 원", ig: { cost: 40 }, r: "벽지와 조명 묶음을 샀다. 방이 하루 만에 그럴듯해졌다." },
      { t: "기본 도구로 하나씩 만든다", s: "⚡1 · 스태미너 −4", ig: { ap: -1, hp: -4 }, r: "선반 하나 놓는 데 한 시간이 걸렸다. 그래도 내 손으로 놓았다." }] },
    b: { n: "옛 글 수백 장", d: "그동안 올린 글을 어떻게 옮길지 정해야 한다.", o: [
      { t: "옛 글을 골라 복도에 건다", s: "팬심 +3 · 일관성 −3", ig: { fan: 3, cons: -3 }, r: "오래된 글을 본 사람들이 반가워했다. 방은 조금 어수선해졌다." },
      { t: "새 방에는 새 글만 건다", s: "팔로워 −2% · 일관성 +4", ig: { fp: -2, cons: 4 }, r: "빈 벽에서 다시 시작했다. 방이 한 가지 색으로 맞춰진다." }] },
  },
  letter: {
    p: { n: "긴 글 두 통 보내 보기", d: "정보 카드 꼴의 글을 두 번 올린다. 적게 보내고 깊게 읽히는 연습이다." },
    a: { n: "끝까지 읽히는 글", d: "사진 한 장으로는 안 된다. 열 문단을 끝까지 읽게 써야 한다.", o: [
      { t: "글쓰기 모임에 든다", s: "20만 원", ig: { cost: 20 }, r: "내 글에 빨간 줄이 그어져 돌아왔다. 군더더기가 보이기 시작했다." },
      { t: "잘 읽히는 편지를 베껴 써 본다", s: "⚡1 · 스태미너 −3", ig: { ap: -1, hp: -3 }, r: "열 통을 손으로 옮겨 적었다. 첫 문단이 짧다는 걸 알았다." }] },
    b: { n: "구독으로 건너오지 않는 사람들", d: "따라 누르기는 쉬워도 구독 주소를 적는 사람은 적다.", o: [
      { t: "공개 글도 한 달에 하나 남긴다", s: "팬심 +3 · 일관성 −3", ig: { fan: 3, cons: -3 }, r: "문 앞에 맛보기를 하나씩 뒀다. 구경하던 사람이 조금씩 넘어온다." },
      { t: "읽는 사람끼리만 깊게 간다", s: "팔로워 −2% · 일관성 +4", ig: { fp: -2, cons: 4 }, r: "문을 닫았다. 답장이 길어졌다." }] },
  },
};
const FIT_TX = {
  short: "첫 장면을 고민하지 않고 찍는다. 손이 먼저 안다. 어느새 여기 말로 생각하고 있다.",
  live: "방송 버튼을 누르기 전의 떨림이 사라졌다. 채팅 속도에 말이 맞춰진다.",
  audio: "마이크 앞에서 숨 쉬는 자리가 몸에 붙었다. 조용한 틈도 이제 무섭지 않다.",
  room: "마지막 액자를 걸고 한 발 물러섰다. 방 전체가 한 사람의 취향으로 보인다.",
  letter: "보내기 전에 고치는 버릇이 생겼다. 답장이 오는 요일을 기다리게 됐다.",
};
// 지금 과제가 걸린 플랫폼 번호(없으면 null). 버티는 중이면 새 대세의 과제를 미리 한다
export function adTarget(s) { const A = s.ins?.pf?.ad; return IG_PLAT_ON && A && !A.ok ? A.p : null; }
const adDone = (s, id) => { const A = s.ins?.pf?.ad; if (!A) return true; return id === "p" ? (A.pr || 0) >= K.need : A.d?.[id] !== undefined; };
export const adLeft = (s) => (adTarget(s) == null ? 0 : ["p", "a", "b"].filter((id) => !adDone(s, id)).length);
// 대세가 바뀐 달 · 갈아탄 달에 과제를 건다(같은 플랫폼 것이 이미 있으면 그대로: 버티며 미리 한 것이 남는다)
export function adStart(s, p) {
  if (!IG_PLAT_ON || !(p >= 1) || !TASKS[pkOf(p)]) return; const P = s.ins.pf;
  if (!P.ad || P.ad.p !== p) P.ad = { p, d: {}, pr: 0, ok: 0, t: s.t };
}
export const adSkip = (s) => { if (s.ins?.pf) s.ins.pf.ad = null; }; // 계정이 작아 가볍게 옮긴 판: 과제 없음
// 노출 배수: 과제가 없으면 1 · 손에 익었으면 1 · 갈아탄 뒤 '새 문법' 달 동안 1(올리기 ⚡+1 만) · 그 뒤로도 남아 있으면 서툰 문법
export function adMul(s) {
  const P = s.ins?.pf, A = P?.ad; if (!IG_PLAT_ON || !A || A.ok || A.p !== P.at) return 1;
  return P.newM > 0 ? 1 : K.raw;
}
export const adRaw = (s) => adMul(s) < 1;
// 과제를 다 했나 → 갈아탄 뒤라면 손에 익는다(H.done 이 보상·장면을 맡는다)
function adCheck(s, H) {
  const P = s.ins.pf, A = P.ad; if (!A || A.ok || adLeft(s) > 0) return [];
  if (A.p !== P.at) return ["적응 준비 끝: 갈아타면 바로 손에 익는다"];
  A.ok = s.t; P.newM = 0;
  return H.done(pkOf(A.p), FIT_TX[pkOf(A.p)]);
}
export const adAfterMove = (s, H) => (IG_PLAT_ON && s.ins?.pf?.ad && !s.ins.pf.ad.ok ? adCheck(s, H) : []);
// 화면용: 과제 줄 셋
export function adInfo(s, H) {
  const p = adTarget(s); if (p == null) return null; const P = s.ins.pf, A = P.ad, k = pkOf(p), T = TASKS[k];
  return { p, k, nm: H.pn(p), ahead: p !== P.at, raw: adRaw(s), newM: P.newM || 0, left: adLeft(s), cg: cgOne("igp_train", (s.ins.seed || 0) + p),
    rows: ["p", "a", "b"].map((id) => ({ id, n: T[id].n, d: T[id].d, done: adDone(s, id), pr: id === "p" ? Math.min(A.pr || 0, K.need) : null, need: id === "p" ? K.need : null, cell: id === "p" ? PUSH[k] : null, pick: id === "p" ? null : A.d?.[id] ?? null, o: T[id].o || null })) };
}
export function adWhy(s, id, oi, H) {
  const p = adTarget(s); if (p == null) return "지금은 적응 과제가 없어요"; const T = TASKS[pkOf(p)][id], o = T?.o?.[oi];
  if (!o) return "고를 수 없는 과제예요"; if (adDone(s, id)) return "이미 끝낸 과제예요";
  if (s.pending) return "먼저 열린 장면을 끝내요";
  if (o.ig.ap && (s.ap || 0) < -o.ig.ap) return "행동력이 모자라요";
  if (o.ig.hp && (s.hp || 0) <= -o.ig.hp) return "스태미너가 모자라요";
  if (o.ig.cost && (s.cash || 0) < o.ig.cost * H.pi(s)) return "현금이 모자라요";
  return null;
}
// 과제 하기(익히기·옛 팔로워). 효과는 H.apply(ig, out) 가 넣는다
export function adDo(s, id, oi, H) {
  const why = adWhy(s, id, oi, H); if (why) return { ok: false, msg: why, lines: [] };
  const P = s.ins.pf, A = P.ad, o = TASKS[pkOf(A.p)][id].o[oi], out = [];
  const ig = { ...o.ig }; if (ig.cost) ig.cost = Math.round(ig.cost * H.pi(s));
  if (ig.ap) { s.ap += ig.ap; out.push(`행동력 −${-ig.ap}`); delete ig.ap; } // 행동력은 이번 달 것을 바로 쓴다(applyEff 의 ap 는 다음 달 행동력)
  H.apply(ig, out);
  A.d[id] = oi; if (A.p === P.at && P.newM > 0) { P.newM--; out.push(P.newM ? `새 문법 익히기 ${P.newM}달 남음` : "올리기 품이 원래대로"); }
  out.push(...adCheck(s, H));
  return { ok: true, lines: out, msg: o.r };
}
// 봇: 달마다 K.bot.task 확률로 과제 하나(익히기는 현금이 넉넉하면 돈으로, 아니면 품으로 · 옛 팔로워는 일관성이 낮으면 놓고, 높으면 달랜다)
export function adBot(s, H) {
  if (adTarget(s) == null || adLeft(s) === 0) return; const I = s.ins;
  if ((hashStr(`${I.seed}:adbot:${s.t}`) % 100) / 100 >= K.bot.task) return;
  for (const id of ["a", "b"]) { if (adDone(s, id)) continue;
    const pick = id === "a" ? ((s.cash || 0) > 300 * H.pi(s) ? 0 : 1) : (I.cons < 60 ? 1 : 0);
    for (const oi of [pick, 1 - pick]) if (!adWhy(s, id, oi, H)) { adDo(s, id, oi, H); return; } }
}
// 봇: 올릴 카드. 연습 글이 남았으면 그 칸 · 다른 칸이 뚜렷이 좋고 일관성이 넉넉하면 그 칸 · 아니면 컨셉대로
export function botArg(s, H) {
  if (!IG_PLAT_ON) return "on"; const L = cands(s, H), I = s.ins; if (!L.length) return "on";
  const pr = L.find((c) => c.prac); if (pr) return pr.arg;
  const best = L.slice(1).sort((a, b) => b.mul - a.mul)[0];
  if (K.bot.adv > 0 && best && best.mul >= 1.1 && I.cons >= 60 && (hashStr(`${I.seed}:adv:${s.t}:${(I.posts || 0) + (I.reels || 0)}`) % 1000) / 1000 < K.bot.adv) return best.arg; // 12-20 사람 흉내: 가끔 모험
  return best && best.mul >= K.bot.alt && !best.two && I.cons >= K.bot.cons ? best.arg : "c0";
}
// 대세가 바뀌는 장면 · 손에 익은 장면의 화보 키
export const cgMove = (p) => `igp_move_${pkOf(p)}`;
export const cgFit = (k) => `igp_fit_${k}`;
