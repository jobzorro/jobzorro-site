// 12-14 웹소설 장르 RPG 개편 · 묶음 1 데이터(습작기·취재·컨셉 노트·인지도·명조합). 대표 승인 12-14 "추가해서 해주고 일단 작업 시작해줘"
// 숨김 스위치 WN_RPG_ON(engine/jobs/webnovel.js) 뒤에서만 쓰인다. 이 파일은 데이터와 순수 함수만 둔다(core.js 를 부르지 않는다).
// 장소 spot 은 defs.js SPOTS 의 실제 id(읽기만). g = 잘 나오는 큰 장르(GENRES 키), s = 소재 조각(SUBS 키), rare = 세 번째 방문부터 나오는 드문 소재(★).
// 글(L)에는 '당신'·실제 회사·사람 이름을 쓰지 않는다.
import { WN_PLACE_L2, WN_PREP, WN_PREP_COACH, WN_WALLX } from "./wn_rpg2.js"; // 12-16 재미 검토 반영분 글(장소 글 3줄씩 · 습작기 장면 · 장르별 고비 글)
export { WN_PREP, WN_PREP_COACH, WN_WALLX };
export const WN_PLACES = [
  { id: "office", n: "회사 · 오피스 상권", spot: "alley", g: ["hyun", "romance"], s: ["office", "officelove", "acct", "taxman", "law"], rare: ["chaebol", "startup"],
    L: ["점심 골목 김치찌개집. 옆 테이블 과장 둘이 감사팀 험담을 30분 했다. 받아 적느라 찌개가 식었다.", "엘리베이터에서 들은 한마디. \"그 둘, 사귄대.\" 누군지는 끝까지 안 나왔다. 상상은 공짜다."] },
  { id: "pub", n: "동네 포차", spot: "pub", g: ["murim", "sports"], s: ["revenge", "escort", "coach", "army", "retire"], rare: ["sect", "thug"],
    L: ["포차 아저씨가 소주잔을 내려놓았다. \"무협은 역시 복수지. 멸문당한 집안 막내가 돌아와야 맛이 나.\"", "옆자리 조기축구 감독님이 30년 전 결승전을 세 번째 다시 이야기했다. 세 번 다 결말이 조금씩 달랐다."] },
  { id: "gym", n: "헬스장", spot: "gym", g: ["hunter", "sports"], s: ["status", "tower", "coach", "agency", "genius"], rare: ["dungeon", "survive"],
    L: ["러닝머신 화면에 뜬 숫자를 보다가 상태창이 떠올랐다. 근력 12, 체력 9, 의지 3.", "PT 선생님이 회원들을 등급으로 나눠 부른다. \"이분은 C급, 저분은 아직 F급.\" 귀가 번쩍 뜨였다."] },
  { id: "gallery", n: "전시관", spot: "gallery", g: ["sageuk", "althis", "sf"], s: ["palace", "time", "space", "saint", "knight"], rare: ["mecha", "dragon"],
    L: ["궁중 유물전. 상궁이 쓰던 빗 하나 앞에 20분을 서 있었다. 이 빗의 주인은 누구 편이었을까.", "우주 탐사 특별전. 300년 뒤 함장의 출근길을 상상하다 도슨트 설명을 놓쳤다."] },
  { id: "univ", n: "대학가 · 정문 앞", spot: "gate", g: ["romance", "fan"], s: ["campus", "academy", "genius", "triangle"], rare: ["isekai", "demon"],
    L: ["개강 첫 주 정문 앞. 복학생 하나가 신입생 둘 사이에서 길을 잃었다. 삼각형이 보였다.", "도서관 앞 벤치에서 \"걔 천재래\" 소리를 들었다. 천재는 늘 남의 과에 있다."] },
  { id: "study", n: "스터디카페", spot: "library", g: ["hyun", "regress"], s: ["civil", "loop", "academy", "bookin"], rare: ["npc", "writer"],
    L: ["옆자리 수험생 책상에 '7수' 포스트잇. 같은 하루를 일곱 번 산 사람의 얼굴이다.", "공무원 문제집 사이에 웹소설 표지가 끼어 있었다. 쉬는 시간 10분, 다들 다른 세계로 간다."] },
  { id: "kids", n: "키즈카페 · 아파트 단지", spot: "kids", g: ["heal", "horror"], s: ["baby", "rules", "ghost", "shop"], rare: ["zombie", "healer"],
    L: ["키즈카페 벽에 '이용 수칙 7가지'. 여섯 번째 줄을 읽다가 등골이 서늘해졌다. 괴담이 따로 없다.", "단지 놀이터 벤치. 초보 아빠 둘이 분유 온도로 20분을 토론했다. 진지했다."] },
  { id: "parents", n: "본가", spot: "parents", g: ["sageuk", "regress"], s: ["fortune", "medic", "farm", "loop"], rare: ["time", "butler"],
    L: ["할머니가 옛날 점쟁이 이야기를 꺼냈다. 동네에 용한 사람이 있었는데, 딱 한 번 틀렸다고.", "다락방에서 10년 전 일기를 찾았다. 그때로 돌아가면 뭘 바꿀까. 메모장이 바빠졌다."] },
  { id: "rooftop", n: "루프탑 바", spot: "rooftop", g: ["rofan", "romance"], s: ["chaebol", "contract", "regret", "obsess"], rare: ["duke", "villainess"],
    L: ["옆 테이블 정장 차림이 와인 리스트를 덮었다. \"제일 비싼 걸로.\" 재벌 3세 1화 첫 장면이 그려졌다.", "이별하는 연인 옆자리. 남자가 뒤늦게 붙잡았다. 후회남은 언제나 한 화 늦다."] },
  { id: "popup", n: "팝업 거리 · 성숲길", spot: "popup", g: ["romance", "hyun"], s: ["idol", "actor", "stream", "pd"], rare: ["manager", "star"],
    L: ["팝업 오픈 줄 맨 앞에 새벽부터 선 팬들. 무대 뒤 7년 차의 하루가 궁금해졌다.", "길거리 라이브 방송 진행자가 시청자 수 3을 보고도 웃었다. 하꼬 방송인 1화가 보였다."] },
  { id: "realty", n: "부동산 · 신도시", spot: "realty", g: ["hyun", "apoc"], s: ["landlord", "lotto", "stock", "survive"], rare: ["zombie", "domain"],
    L: ["부동산 사장님이 건물주 이야기를 하다 말고 창밖을 봤다. \"세상 망해도 건물은 남아.\" 정말 그럴까.", "신도시 공터를 걷다가 대피소 표지판을 봤다. 멸망 3일 차에 이 동네는 어떻게 될까."] },
  { id: "chat", n: "온라인 · 오픈채팅", spot: "chat", g: ["game", "horror", "bl"], s: ["vr", "gamer", "rules", "gacha"], rare: ["omega", "npc"],
    L: ["괴담 제보 오픈채팅방에 새 글. \"밤 12시에 엘리베이터 13층을 누르면…\" 읽음 숫자가 빠르게 줄었다.", "게임 길드 단톡방에서 밤새 뽑기 인증이 올라왔다. 다들 SSS급 하나에 인생을 걸었다."] },
  { id: "app", n: "소개팅 앱", spot: "app", g: ["romance", "bl", "gl"], s: ["fake", "divorce", "enemies", "triangle"], rare: ["omega", "salvation"],
    L: ["프로필 소개에 '진지한 만남만'이 세 번 적힌 사람. 그 사람에게도 사연이 있을 것이다.", "앱 후기 게시판. 소개팅 상대가 알고 보니 원수였다는 글에 공감이 800개 달렸다."] },
  { id: "market", n: "크멍·숨꼬", spot: "market", g: ["fan", "game"], s: ["merchant", "domain", "gacha", "smith"], rare: ["tamer", "guild"],
    L: ["재능 마켓 상위 판매자 목록을 한 시간 읽었다. 다들 작은 영지의 영주처럼 장사를 한다.", "수공예 대장장이 판매자 후기. \"망치 소리가 들리는 칼이에요.\" 문장이 좋아서 베껴 적었다."] },
  { id: "cowork", n: "공유오피스", spot: "cowork", g: ["hyun", "sf"], s: ["startup", "mecha", "agent", "manager"], rare: ["space", "genius"],
    L: ["공유오피스 회의실 유리벽 너머, 대표 셋이 같은 화이트보드를 썼다 지웠다. 창업물 회의 장면 그대로다.", "로봇 스타트업 시연회. 팔 하나가 커피를 쏟았다. 다들 박수를 쳤다."] },
  { id: "cafe", n: "동네 카페", spot: "cafe", g: ["heal", "gl"], s: ["cafe", "writer", "chef", "shop"], rare: ["retire", "salvation"],
    L: ["단골 카페 사장님이 마감하며 의자를 올렸다. 사건은 없었다. 그게 이 동네의 사건이다.", "창가 자리 두 사람이 3년째 같은 시간에 온다고 한다. 둘은 아직 말을 안 텄다."] },
  { id: "center", n: "커리어센터 강의장", spot: "center", g: ["regress", "hyun"], s: ["mentor", "office", "genius", "civil"], rare: ["exile", "healer"],
    L: ["취업 특강 질문 시간. \"신입으로 돌아가면 뭘 하시겠어요?\" 강사가 한참 웃다가 진지하게 답했다.", "강의장 맨 뒷줄에서 스승과 제자 이야기를 들었다. 10년 뒤 둘은 경쟁사에 있었다."] },
  { id: "night", n: "밤의 우리 동네", spot: "home", g: ["horror", "thriller"], s: ["detective", "rules", "ghost", "survive"], rare: ["necro", "assassin"],
    L: ["새벽 2시 편의점. 아르바이트생이 인수인계 노트를 덮으며 말했다. \"7번은 꼭 지키세요.\"", "마지막 버스에서 내린 사람이 셋. 골목 끝에서 둘이 되었다. 추리 1화 첫 문장이 정해졌다."] },
];
for (const p of WN_PLACES) p.L.push(...(WN_PLACE_L2[p.id] || [])); // 12-16 곳마다 글 2줄 → 5줄(wn_rpg2.js)
export const PLACE = Object.fromEntries(WN_PLACES.map((p) => [p.id, p]));

// 고정 명조합 40개(장르 + 소재 + 주인공). 인생이 바뀌어도 같다. 앞 18개는 계획서 예시 그대로, 나머지는 같은 꼴로 18장르가 고르게(장르마다 2~3개).
export const WN_COMBOS = [
  ["c01", "회귀 복수극", "regress", "revenge", "brain"], ["c02", "계약 악녀", "rofan", "contract", "villain"], ["c03", "멸문 재건기", "murim", "sect", "grow"],
  ["c04", "규칙 괴담", "horror", "rules", "normal"], ["c05", "회사 착각물", "hyun", "office", "mis"], ["c06", "재벌집 회귀", "regress", "chaebol", "munch"],
  ["c07", "헌터 사무소 9급", "hunter", "agency", "normal"], ["c08", "변경 영지 경영기", "fan", "domain", "brain"], ["c09", "만렙 뉴비", "game", "vr", "munch"],
  ["c10", "사내 비밀 연애", "romance", "officelove", "normal"], ["c11", "데뷔조의 밤", "bl", "idol", "grow"], ["c12", "궁중 책사", "sageuk", "palace", "brain"],
  ["c13", "안락의자 탐정", "thriller", "detective", "brain"], ["c14", "골목 카페 일지", "heal", "cafe", "normal"], ["c15", "꼴찌 팀 감독", "sports", "coach", "grow"],
  ["c16", "조선 회계 개혁", "althis", "acct", "brain"], ["c17", "멸망한 세상의 건물주", "apoc", "landlord", "mis"], ["c18", "함장은 정시 퇴근", "sf", "space", "normal"],
  ["c19", "여의도 개미 신화", "hyun", "stock", "grow"], ["c20", "로또 1등은 출근한다", "hyun", "lotto", "normal"], ["c21", "북부 대공가 하녀 일지", "rofan", "duke", "extra"],
  ["c22", "성녀는 은퇴하고 싶다", "rofan", "saint", "normal"], ["c23", "천하제일 표국", "murim", "escort", "munch"], ["c24", "마교 삼류 빙의기", "murim", "thug", "villain"],
  ["c25", "추방당한 짐꾼의 귀환", "fan", "exile", "grow"], ["c26", "던전 앞 대장간", "hunter", "smith", "normal"], ["c27", "가짜 애인 착각 소동", "romance", "fake", "mis"],
  ["c28", "재벌 3세 비서실 일지", "romance", "chaebol", "extra"], ["c29", "원수와 한 작업실", "bl", "enemies", "normal"], ["c30", "심야 카페 마감 조", "gl", "cafe", "normal"],
  ["c31", "편집부의 두 사람", "gl", "writer", "grow"], ["c32", "뽑기만 하면 SSS", "game", "gacha", "mis"], ["c33", "한양 제일 점술가", "sageuk", "fortune", "normal"],
  ["c34", "참가자 13번의 기록", "thriller", "survive", "extra"], ["c35", "퇴사하고 귀농 일지", "heal", "farm", "grow"], ["c36", "새벽 편의점 인수인계", "horror", "ghost", "mis"],
  ["c37", "천재 유격수 성장기", "sports", "genius", "grow"], ["c38", "견습 파일럿", "sf", "mecha", "grow"], ["c39", "고려 무역왕", "althis", "merchant", "brain"],
  ["c40", "대피소 총무", "apoc", "survive", "normal"],
].map(([id, n, g, sub, pro]) => ({ id, n, g, sub, pro }));
export const COMBO = Object.fromEntries(WN_COMBOS.map((c) => [c.id, c]));
// 가장 많이 맞는 명조합: { c, n: 맞은 수(3·2) } 또는 null(둘 미만). 셋이 다 맞는 것을 먼저, 둘 맞는 것은 목록 앞쪽
export function comboMatch(g, sub, pro) {
  let best = null;
  for (const c of WN_COMBOS) { const n = (c.g === g) + (c.sub === sub) + (c.pro === pro); if (n >= 2 && (!best || n > best.n)) best = { c, n }; if (best?.n === 3) break; }
  return best;
}

// 숫자 손잡이(봇으로 맞춘다). 묶음 1에서 쓰는 것만
export const WN_RPG = {
  need: 14, noteMax: 12, // 첫 화 문: 누적 컨셉 14개 · 노트 12칸(12-14 대표: 첫 화까지 4달은 짧다 → 10개에서 14개로, 취재는 달 3번에서 2번으로. 노트가 차면 시험 연재로 추리거나 지운다)
  scout: { perMonth: 2, sub2: 0.4, rareFrom: 2, rareP: 0.35, gxp: 6 }, // 취재: 소재 둘째 조각 40% · 세 번째 방문(이전 방문 2번)부터 드문 소재 35%
  star: { p3: [0.06, 0.28], p2: [0.34, 0.24] }, // 컨셉 별점: ★3 = 6% + 28% × 실력, ★2 = 34% + 24% × 실력(실력 = (글쓰기×0.6 + 감각×0.4)/100)
  starPt: [0, 0, 3, 6], // 기획 완성도에 더하는 컨셉 별점(★1 0 · ★2 +3 · ★3 +6)
  fitHalf: 0.5, combo3: 10, combo2: 4, // 숨은 궁합 폭 절반 · 명조합 세 가지 +10 · 두 가지 +4
  trial: { flop: 46, sprout: 62, fame: 1, gxp: 20, boost: 10, boostLim: [-3, 5] }, // 시험 연재: 완성도 미리보기 < flop 무반응(날림) · ≥ sprout 싹(별 +1) · 그 사이 미지근 · 12-16 boost: 미니게임·카페 배율(×0.7~1.5 …)이 반응 점수에 (배율 − 1) × 10점, −3 ~ +5 안에서
  fame: { ep: 0.22, fanDiv: 50, fanMax: 2.5, buzz: 0.03, contest: 3, scout: 0.3, max: 100 }, // 인지도: 올린 화 × ep + min(fanMax, 독자 ÷ fanDiv) + 소통 × buzz, 공모전 참가 +contest
  tier: [[40, 1], [20, 0.75], [0, 0.5]], // 인지도 → 독자 상한 배율(무명 구간)
  sprout: 40, mgmt: { fame: 40, fans: 200, gap: 2 }, // 싹 장면 · 매니지먼트 쪽지 조건(RPG 모드에 더함: 인지도 · 독자 · 싹 장면을 보고 gap 달 뒤부터)
  gate: { pitch: [[40, 1], [20, 0.35], [0, 0]], contest: [[40, 1], [20, 0.6], [0, 0.3]], early: 0.25 }, // 무명 작가의 투고·공모전 수상 확률 배율
  combo20: 20, // 명조합 작품이 이 화수를 넘기면 조합 도감에 적힌다
  hint: { lv: 4, meet: 3 }, // 12-16 명조합 힌트: 장르가 이 단계에 처음 오르면 그 장르 힌트 한 칸 · 합평 이 횟수마다 한 칸(한 칸 = 장르 + 소재, 두 칸째 = 주인공까지)
};
export const tierOf = (L, v) => (L.find(([t]) => v >= t) || L[L.length - 1])[1];
export const FAME_N = (f) => (f >= 40 ? "이름이 돈다" : f >= 20 ? "아는 사람만 안다" : "무명");
export const STAR = (n) => "★".repeat(Math.max(1, Math.min(3, n || 1))) + "☆".repeat(3 - Math.max(1, Math.min(3, n || 1)));
// 저장 꼴(W.rpg). 묶음 2: wl 장르별 벽 { n 넘은 벽 수, m 재료 { r 관계 · e 경험 · b 독서·영상 }, re 다시 붙는 달 } · im 필명 이미지(최근 작품 장르 [{ g, t }] 3개) · rd·vd 이달 책·영상 횟수 · mt 합평한 달 · pt 벽 돌파 포인트(묶음 4 스킬 트리) · wf 벽 실패 수 · jY 심사료 받은 해
// 12-16(v3): pz 습작기 장면을 본 달 { p0… } · cbH 명조합 힌트 { id: 보이는 칸 수 1 장르+소재 · 2 주인공까지 } · cbL Lv4 힌트를 받은 장르 · mtN 합평 누적 횟수
// 12-16 묶음 3: bm 지금 뜬 장르 { g, t0 } · bmN 다음 붐이 시작할 달 · bmL 바로 앞 붐 장르 · bmC 겪은 붐 수
export const rpgInit = () => ({ v: 5, tr: { c1: null, c2: null, got: {}, sp: 0 }, ttl: {}, ttlOn: null, tc: { bU: 0, bD: 0 }, mn: {}, lt: ltInit(), pz: {}, cbH: {}, cbL: {}, mtN: 0, bm: null, bmN: null, bmL: null, bmC: 0, wl: {}, im: [], rd: { t: -1, n: 0 }, vd: { t: -1, n: 0 }, mt: -1, pt: 0, wf: 0, jY: 0, made: 0, lost: 0, tries: 0, seq: 0, bag: { g: {}, s: {} }, life: {}, note: [], spot: {}, rare: {}, scN: 0, scT: -1, fame: 0, sprout: null, c1: null, gxp: {}, combos: {}, sel: null });

// ───────── 12-14 묶음 2: 장르 경험치 Lv1~10 · 세 번의 벽 · 독서·영상·합평 · 필명 이미지(대표 "추천대로") ─────────
// 숫자 손잡이는 여기 WN_G 한 곳. 엔진(webnovel.js)은 읽기만 한다.
export const WN_G = {
  lvXp: [0, 30, 80, 150, 300, 520, 820, 1250, 1800, 2500], // 그 단계까지 모아야 하는 장르 경험치(누적). 인덱스 = 단계 − 1. 12-14 봇: 계획서 값(…·980·1260)이면 한 판 대가 100%라 Lv5부터 가파르게(한 장르 Lv10 26%)
  lvN: ["입문", "습작", "연재", "숙련", "인기", "노련", "장인", "명장", "거장", "대가"],
  wallAt: [3, 6, 9], // 이 단계에서 경험치가 멈춘다(벽을 넘어야 다음 단계)
  xp: { ep: 1, fin: 60, lost: 20, read: 8, video: 2, meet: 12, wall: 40 }, // 영상: 계획서 +4 → +2(행동력 없이 달 2번이라 경험치의 3할을 차지했다) // 연재 1화 · 완결 1질 · 날린 작품 · 책 · 영상 · 합평 · 벽 돌파(취재 +6 · 날린 컨셉 +20 은 묶음 1 손잡이 WN_RPG.scout.gxp · trial.gxp)
  per: { read: 2, video: 2, meet: 1 }, // 달마다 할 수 있는 횟수
  plan: 1, star: 0.03, upTo: 3, // Lv1~3: 기획 완성도 +(Lv − 1) × plan · 컨셉 별점 ★3·★2 확률 각각 +(Lv − 1) × star. upTo 단계까지만 오른다(계획서 표 'Lv1~3'. 12-14 봇: 끝까지 오르게 하면 파이어 +3.4%p)
  rumorLv: 5, rumor: 0.85, // 어느 장르든 Lv5 가 되면 유행 소문 정확도 70 → 85%
  lv6: { ret: 0.15 }, // 12-16 Lv6 노련: 그 장르 연재의 연독률이 화가 쌓여도 15% 덜 빠진다(중반의 늪에 덜 빠진다)
  lv7: { fans: 0.15, flop: 0.10 }, // Lv7 장인: 그 장르 새 작품 첫 독자 +15% · 쪽박 확률 −10%p
  lv8: { keep: 0.10 }, // Lv8 명장: 고쳐 쓰기 독자 유지 +10%p · 그 장르 궁합이 모두 보임(Lv4 숙련은 찰떡·상극 하나씩)
  lv9: { tail: 0.15 }, // 12-16 Lv9 거장: 그 장르 완결작 인세 +15%(완결할 때 한 번)
  judge: 50, // Lv10 대가: 해마다 11월 그 장르 공모전 심사료(만 원 × 물가, 대가 장르 두 개까지)
  wall: { dc: [50, 38], tier: 10, re: 3 }, // 벽 장면 판정 난이도(check dc, 성공 = 0.5 + (능력치 − dc)/40): 재료 2칸 50 · 3칸 38, 벽마다 +10. 실패하면 석 달 뒤 다시. 식으로 능력치 41이면 2칸 27.5% · 3칸 57.5%, 51이면 52.5% · 82.5%(12-16 고침: 전 주석 '글쓰기 41 → 52% · 82%'는 식과 10점 어긋났다. 식은 그대로 두었다. 장면은 글쓰기·감각 중 높은 쪽으로 본다)
  bot: { place: 0.6, sprout: 1.5, lv: 0.35, img: 0.5 }, // 측정 봇(rpgBot)만 쓰는 성향: 주력 장르 장소로 취재 60% · 컨셉 고를 때 싹 +1.5 · 장르 Lv 1당 +0.35 · 이미지 같은 장르 +0.5(다른 장르 −0.5 × 단계)
  img: { fans: [0.15, 0.30], other: 0.7, flop: [0.10, 0.25], rest: 24 }, // 필명 이미지(최근 세 작품 중 같은 큰 장르 2개 '굳는 중' · 3개 '굳음'): 같은 장르 첫 독자 +15·30% · 다른 장르 첫 독자 ×0.7, 쪽박 +10·25%p · 2년 쉬면 풀림
};
// 시험용: 환경변수 WNG='{"lvXp":[…],"xp":{"ep":1}}' 로 손잡이를 덮어 봇을 돌린다(화면에서는 안 쓴다)
if (typeof process !== "undefined" && process.env?.WNG) { const o = JSON.parse(process.env.WNG); for (const k of Object.keys(o)) WN_G[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...WN_G[k], ...o[k] } : o[k]; }
// 장르별 첫 번째 벽(3→4)과 재료. rel = 관계(합평·작가 모임에서) · ex = 경험(그 장소 취재) · rd = 독서·영상. x = 벽 장면 글 · ok = 넘었을 때
export const WN_WALL = {
  hyun: { n: "사이다의 고비", rel: "동기와 술자리", ex: "office", exN: "회사에서 억울한 일", rd: "직장 드라마", x: "주인공이 통쾌하게 이기는 화를 세 번 썼다. 세 번 다 독자 댓글이 같았다. \"사이다가 미지근함.\" 이기는 장면만 쓰고, 왜 이기고 싶은지는 안 썼다.", ok: "억울했던 날을 떠올리며 1화부터 다시 읽었다. 이기는 장면보다 참는 장면을 한 화 더 넣었다. 그다음 화 댓글창이 터졌다." },
  rofan: { n: "감정선의 고비", rel: "썸·연애", ex: "rooftop", exN: "루프탑 바", rd: "로판 베스트 3권", x: "남주가 고백하는 화. 대사는 완벽한데 독자 반응이 없다. \"감정선 어디 감?\" 둘이 왜 서로를 보게 됐는지, 그 사이가 비어 있었다.", ok: "고백을 두 화 미뤘다. 대신 눈이 마주치고 피하는 장면을 넣었다. \"아 미쳤다\" 댓글이 처음 달렸다." },
  murim: { n: "초식의 고비", rel: "포차 아저씨 영웅담", ex: "gym", exN: "헬스장·운동", rd: "무협 고전", x: "결투 장면이 여섯 화째 같은 문장으로 돈다. 검이 번쩍이고 상대가 쓰러진다. \"초식 이름만 바뀌고 다 똑같음.\" 몸이 움직이는 게 안 보인다.", ok: "운동하다 다리가 풀린 순간을 그대로 옮겼다. 검을 쥔 손이 땀에 미끄러지는 한 줄. 결투 화 조회수가 두 배가 됐다." },
  fan: { n: "세계관의 고비", rel: "보드게임 모임", ex: "gallery", exN: "전시관", rd: "신화·역사책", x: "설정 노트가 원고보다 길어졌다. 왕국이 셋, 신이 일곱. 독자는 1화에서 떠난다. \"설정 설명만 3화째.\"", ok: "설정의 절반을 서랍에 넣었다. 주인공이 처음 보는 것만 독자도 처음 보게 했다. 3화 이탈이 반으로 줄었다." },
  regress: { n: "반복의 고비", rel: "동창 모임", ex: "parents", exN: "본가에서 옛 일기", rd: "회빙환 정주행", x: "회귀한 주인공이 하는 일이 전 생과 똑같다. 미래를 아는데 긴장이 없다. \"어차피 다 아는 거 아님?\"", ok: "옛 일기 속 내가 몰랐던 것 하나를 주인공에게도 모르게 했다. 아는 미래가 하나씩 어긋나기 시작했다. 독자가 다시 붙었다." },
  hunter: { n: "등급표의 고비", rel: "게임하는 친구", ex: "gym", exN: "헬스장", rd: "게임 방송", x: "S급, A급, F급. 등급표가 세 장이다. 그런데 누가 왜 센지는 숫자로만 보인다. \"등급 인플레 심함.\"", ok: "등급표를 한 장으로 줄이고, F급이 S급을 이기는 장면 하나에 이유를 붙였다. 랭킹이 처음 올랐다." },
  romance: { n: "남주 직함의 고비", rel: "소개팅", ex: "office", exN: "사내 연애 소문", rd: "로맨틱 코미디", x: "본부장, 대표, 재벌 3세. 직함은 화려한데 남주가 다 같은 사람이다. \"남주 매력이 직함뿐.\"", ok: "직함을 떼고 그 사람의 말버릇 하나를 정했다. 그 말버릇이 나오는 화마다 댓글이 따라붙었다." },
  bl: { n: "취향의 고비", rel: "장르 팬 오픈채팅", ex: "cowork", exN: "작업실 야근", rd: "장르 정주행", x: "독자가 원하는 장면을 안다고 생각했다. 그런데 선작이 빠진다. \"캐해 이상함.\" 이 장르 독자는 한 줄로 안다.", ok: "팬 채팅방에서 한 달 동안 듣기만 했다. 두 사람의 거리를 한 뼘 다시 쟀다. 하차했던 독자가 돌아왔다." },
  gl: { n: "끈끈함의 고비", rel: "오랜 친구", ex: "cafe", exN: "동네 카페 단골", rd: "장르 정주행", x: "둘이 사이좋은 장면이 이어지는데 아무 일도 일어나지 않는다. \"그래서 둘이 뭔데?\" 끈끈함이 아니라 밋밋함이었다.", ok: "오래 알던 친구와 크게 다퉜던 날을 꺼냈다. 둘 사이에 처음으로 말 못 할 것이 생겼다. 댓글이 길어졌다." },
  game: { n: "숫자 밸런스의 고비", rel: "개발자 인물", ex: "chat", exN: "랭킹전 직접", rd: "게임 방송", x: "주인공 공격력이 50화 만에 999만이 됐다. 더 올릴 데가 없다. \"숫자가 무의미함.\"", ok: "랭킹전을 직접 돌며 숫자보다 판단이 이기는 순간을 찾았다. 수치를 반으로 줄이고 수 싸움을 넣었다." },
  sageuk: { n: "고증의 고비", rel: "본가 할머니", ex: "gallery", exN: "전시관", rd: "실록·민속책", x: "\"그 시대에 그런 말 안 씀.\" 고증 댓글이 본문보다 길다. 쓰는 손이 굳었다.", ok: "할머니 옛날이야기와 유물 설명을 한 문장씩 빌렸다. 고증 댓글이 칭찬으로 바뀌었다." },
  thriller: { n: "복선의 고비", rel: "추리 동호회", ex: "night", exN: "밤의 우리 동네", rd: "범죄 다큐", x: "범인을 맞히는 댓글이 12화에 달렸다. 정답이었다. 복선을 너무 친절하게 깔았다.", ok: "동호회 사람들에게 원고를 보여 주고 범인을 못 맞힐 때까지 고쳤다. 반전 화 댓글이 \"소름\"으로 찼다." },
  heal: { n: "사건 없는 사건의 고비", rel: "가족", ex: "cafe", exN: "동네 카페·여행", rd: "에세이", x: "아무 일도 없는 하루를 쓰려고 했는데 정말 아무것도 없다. \"지루해서 하차.\"", ok: "가족과 밥 먹다 생긴 작은 서운함 하나를 넣었다. 큰일은 없는데 마음이 움직였다. 정주행 댓글이 늘었다." },
  horror: { n: "공포 리듬의 고비", rel: "괴담방 사람들", ex: "kids", exN: "아파트 단지 밤 산책", rd: "심야 괴담 방송", x: "무서운 장면을 계속 이어 붙였더니 아무도 안 무서워한다. \"이제 익숙함.\"", ok: "밤 산책길 가로등 하나가 꺼진 순간을 기억했다. 무서운 장면 사이에 아무 일도 없는 세 줄을 넣었다. 댓글이 \"불 켜고 읽음\"이 됐다." },
  sports: { n: "경기 묘사의 고비", rel: "코치·취미 모임", ex: "gym", exN: "직관·러닝", rd: "경기 하이라이트", x: "경기 장면이 결과 보고서처럼 읽힌다. 몇 대 몇, 누가 골. \"경기 장면 스킵함.\"", ok: "러닝 마지막 1km의 숨을 그대로 옮겼다. 골 장면보다 그 앞 3초를 길게 썼다. 결승 화 결제가 터졌다." },
  sf: { n: "과학 고증의 고비", rel: "공대 친구", ex: "cowork", exN: "공유오피스", rd: "과학 채널", x: "\"그 속도면 사람 다 죽음.\" 과학 댓글 하나에 세계가 무너졌다.", ok: "공대 친구가 화이트보드에 계산을 해 줬다. 설정 하나를 버리고 대신 그럴듯한 불편함 하나를 얻었다." },
  althis: { n: "자료 조사의 고비", rel: "사학과 출신 인물", ex: "gallery", exN: "전시관", rd: "역사서 다섯 권", x: "자료 조사가 원고를 잡아먹었다. 한 화에 각주가 열두 개. \"논문 읽는 줄.\"", ok: "조사한 것의 열에 아홉을 버리고, 하나만 장면으로 보여 줬다. 댓글창이 사학과 세미나에서 응원 게시판이 됐다." },
  apoc: { n: "생존 디테일의 고비", rel: "캠핑 동호회", ex: "realty", exN: "신도시 대피소 답사", rd: "재난 다큐", x: "세상이 망했는데 주인공이 너무 편하다. 물도 전기도 있다. \"생존물 맞음?\"", ok: "대피소를 직접 걸어 보고, 물 한 병의 무게를 적었다. 사재기 장면보다 나눠 마시는 장면이 더 팔렸다." },
};
// 두 번째 벽(6→7) '독자 기대의 벽'과 세 번째 벽(9→10) '대가의 벽'. {G} = 장르 이름
export const WN_WALL2 = [
  null,
  { n: "독자 기대의 고비", x: "{G} 신작 공지에 댓글이 먼저 달렸다. \"전작만큼만 해 주세요.\" 그 한 줄이 원고 창을 막는다. 전작을 넘어야 한다는 생각에 1화를 아홉 번 지웠다.", ok: "전작을 닮지 않기로 했다. 독자가 기대하는 것 하나만 남기고 나머지는 새로 짰다. \"이번 거 더 좋은데?\" 첫 댓글이었다." },
  { n: "대가의 고비", x: "{G}로 완결을 세 질 냈다. 정산서는 꾸준한데 댓글은 '믿고 봄' 한 줄씩이다. 요즘 원고는 1화를 쓰기도 전에 마지막 화가 보인다. 기획 회의 끝에 담당 편집자가 물었다. \"작가님, 다음 작품은 누구 보라고 쓰세요?\"", ok: "대답하려고 처음 {G}를 읽던 해에 쓴 습작 파일을 열었다. 서툰데 뜨거웠다. 그 온도로 1화를 다시 썼다. 편집자가 전화를 걸어왔다. \"작가님, 이거 뭐예요.\"" }, // 12-21 다른 RPG의 '손에 익은 ○○이 나를 가둔다' 뼈대를 버렸다(장르 글이 있으면 wn_rpg2.js WN_WALLX 가 먼저)
];
export const gLvRaw = (x) => { const L = WN_G.lvXp; let n = 0; for (let i = 0; i < L.length; i++) if ((x || 0) >= L[i]) n = i + 1; return n; };
export const wallN = (R, g) => R?.wl?.[g]?.n || 0;
export const capLv = (n) => (n >= 3 ? 10 : WN_G.wallAt[n]); // 벽을 n개 넘었을 때 오를 수 있는 단계
export const gxpCap = (n) => (n >= 3 ? Infinity : WN_G.lvXp[WN_G.wallAt[n]]); // 그때 쌓을 수 있는 경험치(다음 단계 문턱에서 멈춤)
export const gLv = (R, g) => Math.max(1, Math.min(gLvRaw(R?.gxp?.[g] || 0), capLv(wallN(R, g))));
export const atWall = (R, g) => { const n = wallN(R, g); return n < 3 && (R?.gxp?.[g] || 0) >= gxpCap(n); };
export const maxLv = (R) => Object.keys(R?.gxp || {}).reduce((a, g) => Math.max(a, gLv(R, g)), 1);
export const wallName = (g, n) => (n === 0 ? WN_WALL[g]?.n : WN_WALL2[n]?.n) || "고비";
// ───────── 12-16 명조합 힌트 · 조합 도감 회차 이월(인별·타로와 같은 방식: meta.wnCb → 다음 판 s.ng.wnCb) ─────────
export const comboKnown = (R, ng, id) => R?.combos?.[id] !== undefined || !!ng?.wnCb?.includes?.(id); // 이번 판에 찾았거나 지난 인생에서 찾은 조합
// 힌트 한 칸(난수 없음): 그 장르에서 한 칸만 보이는 조합이 있으면 주인공까지(2), 없으면 아직 모르는 조합 하나를 장르 + 소재까지(1). 줄 것이 없으면 null
export function hintStep(R, ng, g) {
  if (!R) return null; R.cbH = R.cbH || {};
  const L = WN_COMBOS.filter((c) => c.g === g && !comboKnown(R, ng, c.id));
  const a = L.find((c) => R.cbH[c.id] === 1); if (a) { R.cbH[a.id] = 2; return { c: a, n: 2 }; }
  const b = L.find((c) => !R.cbH[c.id]); if (b) { R.cbH[b.id] = 1; return { c: b, n: 1 }; }
  return null;
}
// 컨셉이 힌트와 얼마나 겹치나: 보이는 칸이 다 맞으면 그 칸 수 + 1(2 = 장르·소재가 맞음 · 3 = 주인공까지 맞음), 아니면 0
export function hintFit(R, ng, g, sub, pro) {
  let best = 0; for (const c of WN_COMBOS) { const h = R?.cbH?.[c.id]; if (!h || comboKnown(R, ng, c.id) || c.g !== g || c.sub !== sub) continue; best = Math.max(best, h >= 2 ? (c.pro === pro ? 3 : 0) : 2); }
  return best;
}
// ───────── 12-16 묶음 3: 장르 붐·경쟁(한 장르만 쓰는 판 깨기) ─────────
// 유행형 장르 다섯이 돌아가며 뜬다(한 번에 하나, len 달 동안, 사이에 gap 달 쉼). 뜨면 시장이 ×1.5 까지 커지고 따라 쓰는 작품(경쟁작)은 석 달 뒤부터 빠르게 는다.
// 작품 크기 배율 = 시장 ÷ √경쟁작. 작품을 시작한 달 기준으로 한 번 정해진다: 1~3달째 ×1.43 · 1.32 · 1.19 · 4달째 ×1.09 · 5달째 ×0.98 · 6달째 ×0.90 · 그 뒤 ×0.8(바닥)
export const WN_MK = { boom: ["rofan", "regress", "hunter", "game", "apoc"], gap: [3, 6], len: 12,
  mk: [1, 1.5, 1.5, 1.5, 1.5, 1.45, 1.4, 1.3, 1.2, 1.1, 1, 0.95, 0.9], cp: [1, 1.1, 1.3, 1.6, 1.9, 2.2, 2.4, 2.5, 2.5, 2.4, 2.2, 2, 1.8], lim: [0.8, 1.45],
  bot: 6 }; // bot: 측정 봇이 컨셉을 고를 때 (배율 − 1) × 이 값만큼 더 본다
if (typeof process !== "undefined" && process.env?.WNMK) Object.assign(WN_MK, JSON.parse(process.env.WNMK)); // 시험용(봇): WNMK='{"lim":[1,1]}' 이면 붐 효과 없음
export const boomMul = (m) => { const M = WN_MK, i = Math.max(0, Math.min(M.mk.length - 1, m)); return Math.round(Math.max(M.lim[0], Math.min(M.lim[1], M.mk[i] / Math.sqrt(M.cp[i]))) * 100) / 100; };
export const boomOf = (R, t, g) => (R?.bm && R.bm.g === g ? { m: t - R.bm.t0, x: boomMul(t - R.bm.t0) } : null); // 지금 그 장르가 붐이면 { 몇 달째, 배율 }
export const boomWord = (m) => (m <= 3 ? "막 뜨는 중이에요. 독자가 몰려요" : m <= 5 ? "따라 쓰는 작품이 부쩍 늘었어요" : "끝물이에요. 비슷한 작품이 너무 많아요");

// ───────── 12-16 묶음 F: 10년 뒤 장르 섞기 · 내가 연 장르 ─────────
// 첫 1화를 올린 지 age 달 + 한 장르 Lv(lv) + 다른 장르 Lv(lv2)면 새 작품 기획에 '장르 섞기' 칸이 생긴다. 섞은 작품은 운의 폭이 넓고(vol),
// 50화 성적이 hit 배 이상이면 '내가 연 장르'가 된다(이름을 붙인다). 20화에 쪽박이면 필명 이미지가 풀린다. 돈 크기는 작게(born) 잡았다.
import { WN_LATE_X } from "./wn_rpg2.js";
export { WN_LATE_X };
export const WN_LATE = {
  age: 120, lv: 7, lv2: 5, // 첫 1화 뒤 달 수 · 한 장르 단계 · 섞을 다른 장르 단계
  vol: 1.8, fit: { base: 12, per: 1, cap: 6 }, // 섞은 작품 운의 폭 · 궁합 점수 = (두 장르 Lv 합 − base) × per (0 ~ cap)
  hit: 1.6, // 섞은 작품의 대박 기준(보통 작품은 WN_CH.jack 2)
  xp: [0.6, 1], // 섞은 작품이 주는 장르 경험치: [큰 장르, 섞은 장르]. 섞은 쪽이 더 빨리 자란다(한 장르에만 쌓이는 것을 푼다). 섞은 작품 완결은 섞은 쪽 고비의 완결 재료로도 센다
  born: { fans: 0.2, pay: 0.1, max: 3, nmax: 12 }, // 내가 연 장르로 쓰는 새 작품 첫 독자 · 결제 · 한 인생에 여는 수 · 이름 길이
  bot: 0.5, // 봇이 조건이 맞을 때 섞는 비율
};
if (typeof process !== "undefined" && process.env?.WNLATE) { const o = JSON.parse(process.env.WNLATE); for (const k of Object.keys(o)) WN_LATE[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...WN_LATE[k], ...o[k] } : o[k]; } // 시험용(봇): WNLATE='{"bot":0}' 이면 봇이 섞지 않는다
// seen 칸이 생긴 달(0 = 아직) · n 섞은 작품 수 · hit 대박 · flop 쪽박 · nf 내가 연 장르 [{ k 두 장르 키, n 이름, a, b, t 달, w 작품 제목 }]
export const ltInit = () => ({ seen: 0, n: 0, hit: 0, flop: 0, nf: [] });
export const pairKey = (a, b) => [a, b].sort().join("+");
// 장르 이름 조각: [앞에 붙는 말, 뒤에 붙는 말]
export const WN_MIXN = { hyun: ["현대", "현판"], rofan: ["로판", "로맨스판타지"], murim: ["무림", "무협"], fan: ["검과 마법", "판타지"], regress: ["회귀", "회귀물"], hunter: ["헌터", "헌터물"], romance: ["연애", "로맨스"], bl: ["BL", "BL"], gl: ["GL", "GL"],
  game: ["게임", "겜판"], sageuk: ["궁중", "사극"], thriller: ["추리", "스릴러"], heal: ["힐링", "일상물"], horror: ["괴담", "호러"], sports: ["경기장", "스포츠물"], sf: ["우주", "SF"], althis: ["대역", "대체역사"], apoc: ["멸망", "아포칼립스"] };
export const mixNames = (a, b) => { const A = WN_MIXN[a], B = WN_MIXN[b]; return A && B ? [`${A[0]} ${B[1]}`, `${B[0]} ${A[1]}`, `${A[0]}·${B[0]} 퓨전`] : []; };

// ───────── 12-16 마이너 장르 부흥 ─────────
// 독자가 적은 장르(g)로 쓴 작품이 50화에 대박이면 그 장르에 독자가 몰린다: len 달 동안 그 장르 작품의 독자 상한 ×cap. 저장은 rpg.mn { 장르: 시작 달 }
export const WN_MN = { g: ["gl", "sageuk", "thriller", "horror", "sports", "sf", "althis"], cap: 1.25, len: 24 };
if (typeof process !== "undefined" && process.env?.WNMN) Object.assign(WN_MN, JSON.parse(process.env.WNMN)); // 시험용(봇): WNMN='{"cap":1}' 이면 효과 없음
