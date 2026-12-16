// 12-14 인별그램 분야 RPG 묶음 1(숨김 스위치 IG_RPG_ON): 분야 9 · 꼬리표 46 · 촬영 장소 18 · 콘텐츠 노트 6칸 · 첫 게시물 문(촬영 3번).
// 이 파일은 데이터와 순수 함수만 둔다(엔진 난수는 받은 r 로만 쓴다). 상태를 바꾸는 일은 insta.js 가 한다.
// 켜는 법: node 는 환경변수 IG_RPG=1, 화면은 주소 해시에 -igrpg. 꺼져 있으면 insta.js 는 이 파일의 값을 하나도 읽지 않는다(봇 출력이 그대로).
// 저장: s.ins.rpg (꼴은 rpgInit, 12-14 묶음 2부터 v2). 분야 경험치(gxp) → 분야 Lv1~10 · 벽 3개, 장소 도감(rare) → 그 분야 벽 판정이 쉬워진다(아래 IG_G).
export const IG_RPG_ON = (typeof process !== "undefined" && process.env?.IG_RPG === "1") || (typeof location !== "undefined" && /-igrpg/.test(location.hash || ""));

// ───────── 분야 9 · 꼬리표 46 ─────────
// 분야 키는 insta.js TOPICS 와 같다(kids 만 새것). 이름 넓히기: 커리어 → 커리어·재테크, 패션 → 패션·뷰티(화면 이름만, 수요·경쟁 값은 그대로)
// kids(육아)는 아이가 있을 때만 조각이 나온다. 묶음 1에서는 컨셉 주제로 고르지 않는다(게시물 그림이 아직 없다)
export const FIELDS = {
  daily: { n: "일상", ic: "☀", tags: { commute: "퇴근길", diary: "다이어리", solo: "자취", chat: "아무 말", season: "계절 기록" } },
  fit: { n: "운동", ic: "💪", tags: { gym: "헬스", run: "러닝", homet: "홈트", bodyp: "바디프로필", climb: "클라이밍" } },
  food: { n: "맛집", ic: "🍜", tags: { old: "노포", dessert: "디저트", mukbang: "먹방", lunch: "혼밥·점심", fine: "파인다이닝", recipe: "레시피" } },
  space: { n: "공간", ic: "🛋", tags: { housew: "집들이", diy: "셀프 인테리어", vintage: "빈티지", exhibit: "전시", plant: "식물" } },
  career: { n: "커리어·재테크", ic: "💼", tags: { move: "이직", money: "재테크", desk: "데스크", estate: "부동산", study: "공부 기록" } },
  travel: { n: "여행", ic: "✈", tags: { day: "국내 당일치기", abroad: "해외", hotel: "호텔", camp: "캠핑", solo: "혼자 여행" } },
  pet: { n: "반려동물", ic: "🐾", tags: { walk: "산책", cat: "고양이", oops: "사고뭉치", treat: "건강·간식", adopt: "입양" } },
  fashion: { n: "패션·뷰티", ic: "👗", tags: { ootd: "데일리룩", makeup: "메이크업", skin: "스킨케어", vlook: "빈티지 룩", tpo: "TPO룩" } },
  kids: { n: "육아", ic: "🧸", tags: { kday: "육아 일상", kitem: "육아템", outing: "나들이", baby: "이유식", dad: "아빠 육아" } },
};
// 꼬리표 키 = "분야.꼬리표"
export const TAGS = {}; for (const [f, F] of Object.entries(FIELDS)) for (const [k, n] of Object.entries(F.tags)) TAGS[`${f}.${k}`] = { f, n };
export const TAG_N = Object.keys(TAGS).length; // 46
// 화면 이름 넓히기(insta.js 가 스위치를 켤 때만 TOPICS 의 이름에 덮어쓴다)
export const TOPIC_RENAME = { career: "커리어·재테크", fashion: "패션·뷰티" };

// ───────── 촬영 장소 18 ─────────
// spot: defs.js SPOTS 의 장소(지도에서 그 지역이 열려 있어야 간다. 신도시는 31세 또는 결혼 뒤). null 은 지도 밖(노을 스팟·여행)
// cost: 만원(핫플 넷은 insta.js HOTS 값과 같다) · ap: 행동력(여행만 3) · hp: 스태미너
// tags: 나오는 조각(꼬리표). kid: 아이가 있을 때만 나오는 조각 · rare: 같은 장소 세 번째 촬영부터 나올 수 있는 드문 조각(장소 도감 한 칸)
// hot: insta.js HOTS 키(핫플 오픈 장면에서 '드문 조각 확정')
export const IG_SPOTS = [
  { id: "home", n: "우리 집", spot: "home", cost: 0, tags: ["space.housew", "space.diy", "food.recipe", "daily.solo", "space.plant", "fit.homet", "pet.cat", "pet.oops", "fashion.skin"], kid: ["kids.kday", "kids.baby"], rare: { t: "daily.solo", n: "새벽 네 시의 부엌 불빛" },
    L: ["거실 창으로 오후 빛이 들어오는 시간을 기다렸다.", "빨래 건조대를 화면 밖으로 밀어 두고 찍었다.", "같은 방인데 각도만 바꾸니 다른 집 같다."] },
  { id: "cafe", n: "동네 카페", spot: "cafe", cost: 1, tags: ["food.dessert", "daily.diary", "daily.chat", "daily.commute"], rare: { t: "food.dessert", n: "사장님이 먼저 내준 시즌 메뉴" },
    L: ["창가 자리에서 잔을 세 번 옮겨 가며 찍었다.", "케이크가 무너지기 전에 열두 장.", "사장님이 이제 내 자리를 안다."] },
  { id: "alley", n: "점심 골목", spot: "alley", cost: 1, tags: ["food.lunch", "food.old", "career.move"], rare: { t: "food.old", n: "간판 없는 집의 점심 한 상" },
    L: ["점심시간 40분 안에 줄 서고, 먹고, 찍었다.", "옆자리 직장인들 이직 얘기가 그대로 캡션감이다.", "골목 끝 집은 오늘도 줄이 길다."] },
  { id: "pub", n: "동네 포차", spot: "pub", cost: 2, tags: ["food.old", "food.mukbang", "daily.commute", "daily.chat"], rare: { t: "food.mukbang", n: "마감 직전 사장님 서비스 한 접시" },
    L: ["김이 올라오는 순간을 잡느라 국물이 식었다.", "퇴근길 포장마차 불빛은 어떻게 찍어도 그림이다.", "주인 아주머니가 이번엔 잘 나왔냐고 물었다."] },
  { id: "gym", n: "헬스장", spot: "gym", cost: 0, tags: ["fit.gym", "fit.bodyp", "fit.homet", "fit.climb"], rare: { t: "fit.bodyp", n: "거울 앞 석 달째 같은 자세" },
    L: ["세트 사이 쉬는 시간에 한 장씩.", "거울 앞 자리는 늘 붐빈다. 평일 밤 열 시가 비었다.", "땀 때문에 화면이 자꾸 미끄러졌다."] },
  { id: "library", n: "스터디카페", spot: "library", cost: 1, tags: ["career.study", "career.money", "daily.diary"], rare: { t: "career.study", n: "다 쓴 형광펜 열두 자루" },
    L: ["소리 안 나는 셔터로 책상 위만 찍었다.", "타이머 화면과 노트 한 장이면 충분하다.", "옆자리 수험생의 책 탑이 부러웠다."] },
  { id: "cowork", n: "공유오피스", spot: "cowork", cost: 2, tags: ["career.desk", "career.move"], rare: { t: "career.desk", n: "퇴근한 사무실의 빈 책상 줄" },
    L: ["모니터 두 대와 머그잔 하나로 '일하는 사람' 사진.", "라운지 창가는 오후 다섯 시가 제일 예쁘다.", "옆 팀 사람들이 무슨 계정이냐고 물었다."] },
  { id: "center", n: "커리어센터 강의장", spot: "center", cost: 0, tags: ["career.move", "career.study"], rare: { t: "career.move", n: "강의 끝나고 남은 질문 포스트잇" },
    L: ["빈 강의실 맨 뒷줄에서 칠판을 찍었다.", "취업 게시판 공고문이 생각보다 사진이 된다.", "복도 끝 자판기 앞이 의외의 명당이다."] },
  { id: "realty", n: "부동산", spot: "realty", cost: 0, tags: ["career.estate", "career.money", "space.diy"], rare: { t: "career.estate", n: "중개사님이 꺼낸 십 년 전 시세표" },
    L: ["매물 전단지 앞에서 한참 숫자를 받아 적었다.", "중개사님이 사진은 괜찮다고, 주소만 빼 달라고 했다.", "같은 동네 같은 평수, 숫자가 다 다르다."] },
  { id: "popup", n: "팝업 거리", spot: "popup", cost: 5, hot: "popup", tags: ["fashion.ootd", "fashion.makeup", "food.dessert", "fashion.skin"], rare: { t: "fashion.ootd", n: "오픈 첫날 맨 앞줄 한 장" },
    L: ["줄 서는 동안 전신 거울 앞에서 미리 찍었다.", "포토존보다 옆 골목 벽이 더 예뻤다.", "한정 굿즈는 못 샀다. 사진은 건졌다."] },
  { id: "rooftop", n: "루프탑 바", spot: "rooftop", cost: 6, hot: "roof", tags: ["food.fine", "fashion.tpo", "daily.season"], rare: { t: "food.fine", n: "해 지기 3분 전 건배" },
    L: ["해 지는 시간에 맞춰 잔을 들었다.", "옷을 두 번 갈아입었다. 루프탑은 바람이 세다.", "야경 사진은 늘 생각보다 어둡다."] },
  { id: "gallery", n: "전시관", spot: "gallery", cost: 4, hot: "gallery", tags: ["space.exhibit", "space.vintage", "daily.season"], rare: { t: "space.exhibit", n: "관람객이 빠진 마지막 30분" },
    L: ["작품보다 작품 보는 사람 뒷모습을 더 찍었다.", "플래시 금지. 손이 떨렸다.", "전시장 벽 색이 내 피드 톤이랑 맞았다."] },
  { id: "river", n: "노을 스팟", spot: null, cost: 2, hot: "river", tags: ["fit.run", "pet.walk", "pet.treat", "daily.season", "travel.day"], rare: { t: "daily.season", n: "일 년에 며칠 없는 보랏빛 하늘" },
    L: ["강가 벤치에 앉아 해가 넘어갈 때까지 기다렸다.", "러닝하는 사람들 틈에서 삼각대를 폈다.", "노을은 3분이면 끝난다. 그 3분을 찍었다."] },
  { id: "apt", n: "아파트 단지", spot: "apt", cost: 0, tags: ["pet.walk", "pet.adopt", "space.plant"], kid: ["kids.outing", "kids.dad"], rare: { t: "pet.walk", n: "놀이터 옆 벚꽃 한 그루" },
    L: ["단지 산책로 한 바퀴. 계절이 제일 먼저 보이는 곳이다.", "놀이터 소리가 배경 음악이 됐다.", "관리사무소 앞 화단이 생각보다 공들인 곳이었다."] },
  { id: "kids", n: "키즈카페", spot: "kids", cost: 3, kidOnly: 1, tags: [], kid: ["kids.kitem", "kids.outing", "kids.kday", "kids.dad"], rare: { t: "kids.kitem", n: "처음 혼자 올라간 미끄럼틀" },
    L: ["아이 얼굴은 빼고 손과 발만 찍었다.", "커피는 식었고 사진은 백 장이 넘었다.", "옆 테이블 엄마가 무슨 계정이냐고 물었다."] },
  { id: "parents", n: "본가", spot: "parents", cost: 0, tags: ["daily.season", "food.recipe", "daily.diary"], kid: ["kids.kday"], rare: { t: "food.recipe", n: "엄마가 처음 알려 준 양념 비율" },
    L: ["엄마 손이 화면에 나오는 건 싫다고 하셨다. 손만 나왔다.", "어릴 때 방이 그대로다. 그게 사진이 된다.", "아버지가 사진 찍는 법을 가르쳐 주려 하셨다."] },
  { id: "market", n: "크멍·숨꼬", spot: "market", cost: 1, tags: ["space.vintage", "fashion.vlook", "career.money"], rare: { t: "fashion.vlook", n: "중고 거래로 온 삼십 년 된 재킷" },
    L: ["중고 거래 물건 받으러 갔다가 그 자리에서 찍었다.", "포장 뜯는 순간을 영상으로 남겼다.", "가격표 붙은 채로 찍으니 더 사람 냄새가 난다."] },
  { id: "trip", n: "여행", spot: null, cost: 30, ap: 3, hp: 4, tags: ["travel.abroad", "travel.hotel", "travel.camp", "travel.solo", "travel.day"], rare: { t: "travel.abroad", n: "현지 사람만 아는 아침 시장" },
    L: ["주말을 붙여 떠났다. 카메라 배터리를 두 개 챙겼다.", "숙소 창밖 한 장을 위해 알람을 다섯 시에 맞췄다.", "길을 잘못 들었다. 그 골목이 제일 잘 나왔다."] },
];
export const SPOT = Object.fromEntries(IG_SPOTS.map((x) => [x.id, x]));
export const HOT_SPOT = Object.fromEntries(IG_SPOTS.filter((x) => x.hot).map((x) => [x.hot, x.id])); // HOTS 키 → 촬영 장소

// ───────── 손잡이 ─────────
export const IG_RPG = {
  shoot: { perMonth: 2, hp: 2, sub2: 0.4, rareFrom: 2, rareP: 0.35, rareP2: 0.12, fitW: 3, gxp: 2, realCap: 80 }, // gxp: 분야 경험치(12-14 묶음 2 봇으로 6 → 2) · rareFrom: 그 장소 방문 수(0부터)가 이 값 이상 = 세 번째 촬영부터 · realCap: 촬영만으로 오르는 '진짜 사람' 신뢰도의 천장(12-16 밸런스: 예전 100 → 지금 80. 봇 300판이 모두 신뢰도 100에 붙어 있었다. 80 위는 얼굴·팬 모임·10년 전 오늘로)
  gate: 3, // 첫 게시물까지 촬영 수
  noteMax: 6,
  star: { p3: [0.06, 0.24], p2: [0.34, 0.22] }, // ★3·★2 확률 = 기본 + 기울기 × 감각·마케팅(0~1)
  card: { per: 0.03, gxp: 1 }, // 카드 한 장 = 그 게시물 노출 +3%/★(12-16 밸런스: 예전 0.05 → 지금 0.03) · 그 분야 경험치 +1(12-14 묶음 2 봇으로 2 → 1)
  dryW: { empty: 2.4, some: 0.8, full: 0.4 }, // '소재가 바닥났다' 장면 무게(노트 0장 · 1~2장 · 3장 이상)
  adopt: { note: 3 }, // 예전 저장(이미 게시물이 있는 계정): 노트를 3칸 채워 준다
  bot: { fit: 0.75 },
};
if (typeof process !== "undefined" && process.env?.IGRPG_K) { try { const o = JSON.parse(process.env.IGRPG_K); for (const [k, v] of Object.entries(o)) if (IG_RPG[k] && typeof v === "object") Object.assign(IG_RPG[k], v); else IG_RPG[k] = v; } catch (e) { console.warn("IGRPG_K 읽기 실패", e.message); } } // 측정용 손잡이

// 저장 꼴
// 12-15 묶음 5: 스킬 트리 상태(공통 틀 tree.js 의 꼴 + 인별 칭호 재료).
//   c1 1차 전직 { d 주방향, t 달 } · c2 2차 전직 { t } · got 찍은 칸(1) · 반쯤 찍힌 칸(0.5) · sp 쓴 포인트 · uh 업의 이해도 등급 최고 · q1·q2 전직 장면을 띄운 달
//   tt 받은 칭호(id → 달) · ts 칭호 띠에 건 칭호 · tm 직접 골랐나 · rm 신뢰도 90 이상 이어진 달 수(끊기면 0) · sv 정보 카드 저장 누적 · hid 광고를 숨긴 적 · full 대관 홀 만석 · bY 책 인세를 받은 해
//   rf 광고 숨겨 달라는 제안 거절 수(QA 고침, −1 = 기록 없는 예전 저장)
export const trInit = () => ({ c1: null, c2: null, got: {}, sp: 0, uh: 0, q1: -1, q2: -1, tt: {}, ts: null, tm: 0, rm: 0, sv: 0, hid: 0, full: 0, bY: 0, rf: 0 });
export function rpgInit() {
  return { v: 6, n: 0, open: null, p1: null, note: [], seq: 0, spot: {}, rare: {}, gxp: {}, scT: -1, scN: 0, used: 0, lost: 0,
    wl: {}, bk: { t: -1, n: 0 }, vd: { t: -1, n: 0 }, mt: -1, pc: {}, dl: {}, cp: {}, hb: {}, pt: 0, wf: 0, jY: 0, mg: -1,
    im: [], mm: null, mmNx: -1, mmH: null, ms: { n: 0, ride: 0, g: 0, late: 0, tw: 0 }, trK: "", trT: -1,
    cb: {}, cbc: {}, cbH: {}, cbL: {}, cs: { n3: 0, n2: 0, mm: 0 }, tr: trInit(), lt: ltInit() };
  // 12-15 묶음 6(v6): lt 10년 뒤(분야 섞기 · 신분야 · 10년 전 오늘, 아래 ltInit)
  // 12-15 묶음 5(v5): tr 스킬 트리·칭호(아래 trInit)
  // 12-15 묶음 4(v4): cb 이번 판에 조합 도감에 적힌 명조합(id → 달) · cbc 명조합별 셋 맞은 글 수 · cbH 힌트를 받은 조합(id → 달) · cbL Lv4 힌트를 받은 분야 · cs 조합 글 수(n3 셋 · n2 둘 · mm 밈과 겹침)
  // 12-15 묶음 3(v3): im 최근 글의 분야(12편, 먼 분야 = "x") · mm 지금 밈 { id, t0 뜬 달, end 끝나는 달, late 철 지난 밈 댓글을 받았나 } · mmNx 다음 밈이 뜨는 달 · mmH 소문으로 들은 밈 · ms 밈 기록(n 뜬 수 · ride 탄 글 · g 밈으로 더 받은 팔로워 · late 늦게 탄 글 · tw 비틀기 성공) · trK/trT 지금 유행 열쇠와 바뀐 달
  // 12-14 묶음 2(v2): wl 분야별 벽 { n 넘은 벽 수, m 모은 재료 { r 인연 · e 경험 · b 공부 }, re 다시 볼 수 있는 달, f 막힌 수 } · bk/vd 이번 달 분야 책·영상 · mt 분야 모임 달
  //   pc 분야별 컨셉대로 올린 글 수 · dl 분야별 맞는 협찬 수 · cp 카피 계정 장면을 넘긴 달 · hb 취미·투잡 연결로 Lv2 를 받은 분야 · pt 벽 돌파(묶음 5 스킬 포인트) · wf 벽에 막힌 수 · jY 강의·심사 제안을 받은 해 · mg 미니게임 대성공 달
  // n 촬영 수 · open 첫 게시물 문이 열린 달 · p1 첫 게시물 달 · note 카드 · spot 장소별 촬영 수 · rare 장소 도감(장소 → 처음 찍은 달) · gxp 분야 경험치 · scT/scN 이번 달 촬영 · used 쓴 카드 · lost 노트가 꽉 차 못 담은 조각
}
export const STAR = (n) => "★".repeat(n) + "☆".repeat(Math.max(0, 3 - n));
export const tagName = (k) => TAGS[k]?.n || k;
export const fieldOf = (k) => TAGS[k]?.f || null;
export const gateLeft = (R) => (R ? Math.max(0, IG_RPG.gate - (R.n || 0)) : 0);
export const gateDone = (R) => !!R && (R.n || 0) >= IG_RPG.gate;
export const shootLeft = (R, t) => (!R ? 0 : IG_RPG.shoot.perMonth - (R.scT === t ? R.scN : 0));
const SEASON = ["겨울", "겨울", "봄", "봄", "봄", "여름", "여름", "여름", "가을", "가을", "가을", "겨울"];
export const seasonOf = (cal) => SEASON[(((cal || 1) - 1) % 12 + 12) % 12];
// 카드 한 줄(계절 기록은 그 달의 계절로)
export function cardName(c) { const T = TAGS[c.k]; if (!T) return c.k; const nm = c.k === "daily.season" && c.ss ? `${c.ss} 기록` : T.n; return c.rn ? c.rn : nm; }
// 별점 확률(감각·마케팅이 높을수록 ★가 잘 나온다). add: 묶음 2 분야 Lv1~3 의 ★3 확률 더하기
export function starOf(u, st, add = 0) { const q = Math.max(0, Math.min(1, ((st?.sense || 0) * 0.6 + (st?.mkt || 0) * 0.4) / 100)), S = IG_RPG.star, p3 = S.p3[0] + S.p3[1] * q + add, p2 = S.p2[0] + S.p2[1] * q; return u < p3 ? 3 : u < p3 + p2 ? 2 : 1; }
// 그 장소에서 지금 나올 수 있는 조각(아이가 있으면 육아 조각이 더해진다)
export function spotTags(P, kid) { return [...(P.tags || []), ...(kid ? P.kid || [] : [])]; }

// ───────── 12-14 묶음 2: 분야 Lv1~10 · 세 번의 벽 · 분야 책·레퍼런스 영상 · 취미·투잡 연결 Lv2 ─────────
// 숫자 손잡이는 IG_G 한 곳(눈금은 웹소설 wn_rpg.js WN_G.lvXp 와 같다). insta.js 는 읽기만 한다. 모두 가정이고 봇으로 맞춘다.
export const IG_G = {
  lvXp: [0, 30, 80, 150, 300, 520, 820, 1250, 1800, 2500], // 그 단계까지 모아야 하는 분야 경험치(누적). 인덱스 = 단계 − 1
  lvN: ["입문", "새내기", "기록러", "단골", "인기", "노련", "믿고 보는", "장인", "대가", "원조"],
  wallAt: [3, 6, 9], // 이 단계에서 경험치가 멈춘다(벽을 넘어야 다음 단계)
  // 컨셉대로 1편 · 살짝 벗어난 글 · 터진 글 · 맞는 협찬 · 맞는 공구 · 댓글함 · 합방·콜라보 · 분야 모임 · 분야 책 · 레퍼런스 영상 · 벽 돌파 · 미니게임 대성공 · 취미·투잡 연결 시작값(카드 +2 · 촬영 +6 은 IG_RPG.card.gxp · shoot.gxp)
  xp: { on: 2, drift: 1, viral: 10, spon: 2, gong: 8, inbox: 1, collab: 10, meet: 10, book: 8, video: 2, wall: 40, mg: 10, hobby: 30 }, // 12-14 봇: 계획서 값(컨셉대로 +3 · 카드 +2 · 촬영 +6 · 댓글함 +2 · 협찬 +4)이면 한 판 주력 Lv10 이 90% · 10년 차 Lv8 → 자주 생기는 것만 낮춤(컨셉대로 +2 · 카드 +1 · 촬영 +2 · 댓글함 +1 · 협찬 +2)
  per: { book: 2, video: 2 }, // 달마다 할 수 있는 횟수(분야 모임은 달 1번)
  cons: 0.1, star3: 0.03, upTo: 3, // Lv1~3: 컨셉대로 글의 일관성 상승 +(Lv − 1) × cons(12-16 밸런스: 예전 0.3 → 지금 0.1) · 노트 카드 ★3 확률 +(Lv − 1) × star3. upTo 단계까지만
  lv7: { fit: 0.05, pay: 1.03 }, // Lv7: 그 분야(컨셉 주제) 맞는 협찬 제안 +5%p · 맞는 협찬 단가 ×1.03(다른 배율을 다 곱한 뒤). 12-16 밸런스: 예전 fit 0.15 · pay 1.05 → 지금 0.05 · 1.03(켬에서 늘어난 인별 수입의 가장 큰 몫이었다)
  lecture: 50, // Lv10: 해마다 11월 강의·심사 제안(만 원 × 물가, 원조 분야 두 개까지)
  wall: { dc: [50, 38], tier: 10, re: 3, rare: 3, rareMax: 2 }, // 벽 판정 난이도(성공 = 0.5 + (능력치 − dc)/40): 재료 2칸 50 · 3칸 38(두·세 번째 벽은 앞 두 칸이 꼭), 벽마다 +10, 그 분야 장소 도감 한 칸마다 −3(두 칸까지). 막히면 석 달 쉬고 다시
  posts2: 60, deals3: 30, // 정체기의 벽: 그 분야 컨셉대로 글 60편 · 원조의 벽: 카피 계정 장면을 넘기거나 그 분야 맞는 협찬 30건
  mate: { per: 0.05, mental: 2 }, // 연인·배우자와 함께 찍은 카드: 노출 +5% 더 · 멘탈 +2
  bot: { video: 2, book: 1 }, // 측정 봇(rpgBot)만: 달마다 영상 몇 번 · 12-15 묶음 7: 약속을 채우고 행동력이 남으면 분야 책(1 = 쓴다)
};
if (typeof process !== "undefined" && process.env?.IGG) { try { const o = JSON.parse(process.env.IGG); for (const k of Object.keys(o)) IG_G[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...IG_G[k], ...o[k] } : o[k]; } catch (e) { console.warn("IGG 읽기 실패", e.message); } } // 측정용 손잡이
// 분야별 첫 번째 벽(3→4)과 재료. rel = 인연(분야 모임·합방에서) · ex = 경험(그 장소 촬영, 앞의 것이 대표 장소, 여행·반려동물은 노을 스팟도 친다) · bk = 공부(분야 책·레퍼런스 영상). x = 벽 장면 글 · ok = 넘었을 때
export const IG_WALL = {
  daily: { n: "평범함의 벽", rel: "오랜 친구", ex: ["cafe"], exN: "동네 카페", bk: "에세이",
    x: "오늘도 커피, 오늘도 하늘. 댓글이 하나씩 줄었다. \"요즘 올라오는 게 다 비슷함.\"",
    ok: "오랜 친구가 내 피드를 처음부터 넘겨 보다 한 장에서 멈췄다. \"이건 너 같다.\" 그 한 장처럼 찍기로 했다. 같은 커피, 같은 하늘인데 댓글이 다시 길어졌다." },
  fit: { n: "전후 사진의 벽", rel: "PT 선생님·러닝크루", ex: ["gym"], exN: "헬스장", bk: "운동 해부학 책",
    x: "석 달째 같은 거울, 같은 각도. 몸은 그대로다. \"언제 바뀌어요?\"",
    ok: "PT 선생님이 거울 말고 기록을 찍어 보라고 했다. 운동 일지 한 페이지를 같이 올렸다. \"기록 보니까 저도 하고 싶어요\" 댓글이 처음 달렸다." },
  food: { n: "맛 표현의 벽", rel: "포차 사장님·셰프", ex: ["alley", "pub"], exN: "점심 골목·동네 포차", bk: "음식 다큐",
    x: "캡션이 전부 '존맛'이다. \"그래서 무슨 맛인데요?\"",
    ok: "포차 사장님에게 국물을 어떻게 내냐고 물었다. 그 대답을 캡션 첫 줄에 옮겼다. 저장이 두 배가 됐다." },
  space: { n: "생활감의 벽", rel: "집들이 손님", ex: ["home", "apt"], exN: "우리 집·아파트 단지", bk: "인테리어 잡지",
    x: "사진 속 집이 모델하우스 같다. \"여기 사람 살아요?\"",
    ok: "집들이 손님이 두고 간 머그잔을 치우지 않고 찍었다. \"사람 사는 집 같아서 좋아요.\" 그 사진이 제일 많이 저장됐다." },
  career: { n: "신뢰의 벽", rel: "회사 동기·선배", ex: ["center", "realty"], exN: "커리어센터 강의장·부동산", bk: "경제 신문·재테크 책",
    x: "\"그래서 님은 얼마 버는데요?\" 그 댓글 하나에 정보 카드 열 장이 가벼워졌다.",
    ok: "선배에게 들은 실패담을 숫자와 함께 그대로 적었다. 자랑 대신 틀렸던 판단을 올렸다. \"이 계정은 믿고 봐요\" 댓글이 맨 위에 고정됐다." },
  travel: { n: "어디서 본 사진의 벽", rel: "여행 크리에이터", ex: ["trip", "river"], exN: "여행·노을 스팟", bk: "여행 다큐",
    x: "같은 바다, 같은 구도. \"이 사진 백 번 봄.\"",
    ok: "여행 크리에이터가 유명한 데 말고 숙소 앞 골목을 찍어 보라고 했다. 아무도 안 찍은 아침 골목 한 장. \"여기 어디예요?\" 댓글이 쏟아졌다." },
  pet: { n: "귀여움 인플레의 벽", rel: "동네 반려인", ex: ["apt", "river"], exN: "아파트 단지·노을 스팟 산책", bk: "반려동물 행동 책",
    x: "귀여운 사진이 더는 저장되지 않는다. 피드마다 다 귀엽다.",
    ok: "동네 반려인들과 걷다가 우리 아이가 처음 겁먹은 순간을 그대로 올렸다. 귀여운 사진보다 그 글이 더 많이 공유됐다." },
  fashion: { n: "착장 반복의 벽", rel: "화보 사진가", ex: ["popup"], exN: "팝업 거리·꾸미기", bk: "컬렉션 영상",
    x: "\"저번이랑 같은 옷 아님?\" 옷장은 그대로인데 피드는 매주 새로워야 한다.",
    ok: "사진가가 옷보다 입은 사람이 보이게 찍어 보자고 했다. 같은 재킷을 세 계절 다르게 입었다. 반복이 시리즈가 됐다." },
  kids: { n: "남의 집 아이의 벽", rel: "키즈카페에서 만난 부모", ex: ["kids"], exN: "키즈카페", bk: "육아서",
    x: "아이 얼굴이 나온 글에 낯선 계정이 저장을 누른다. 어디까지 보여 줄까.",
    ok: "키즈카페에서 만난 부모와 한참 이야기를 나눴다. 아이 얼굴 대신 작은 손과 신발만 올리기로 했다. \"이 선이 좋아요\" 댓글이 이어졌다." },
};
// 두 번째 벽(6→7) '정체기의 벽'과 세 번째 벽(9→10) '원조의 벽'. {F} = 분야 이름
export const IG_WALL2 = [
  null,
  { n: "정체기의 벽", x: "{F} 게시물이 예순 편을 넘었다. 팔로워 숫자가 석 달째 그대로다. 올리면 늘 오던 사람만 누른다. 새 사람이 들어올 문이 안 보인다.",
    ok: "처음 계정을 만든 날 찍은 사진을 다시 꺼냈다. 그때의 서툰 진심을 지금의 솜씨로 다시 찍었다. 탐색 탭에서 처음 보는 아이디들이 들어왔다." },
  { n: "원조의 벽", x: "{F} 계정이 비슷한 계정 수십 개에 둘러싸였다. 내가 만든 구도가 이제 모두의 구도다. 이 분야를 오래 해 온 선배가 한마디 했다. \"이제 너만 찍을 수 있는 걸 찍어.\"",
    ok: "남들이 따라 한 것을 다 지우고 처음 이 분야를 좋아하게 된 장면으로 돌아갔다. 그 장면을 다시 찍었다. 다음 날부터 사람들이 그 구도를 내 아이디로 불렀다." },
];
export const fieldN = (f) => FIELDS[f]?.n || "";
export const gLvRaw = (x) => { const L = IG_G.lvXp; let n = 0; for (let i = 0; i < L.length; i++) if ((x || 0) >= L[i]) n = i + 1; return n; };
export const wallN = (R, f) => R?.wl?.[f]?.n || 0;
export const capLv = (n) => (n >= 3 ? 10 : IG_G.wallAt[n]); // 벽을 n개 넘었을 때 오를 수 있는 단계
export const gxpCap = (n) => (n >= 3 ? Infinity : IG_G.lvXp[IG_G.wallAt[n]]); // 그때 쌓을 수 있는 경험치(다음 단계 문턱에서 멈춤)
export const gLv = (R, f) => Math.max(1, Math.min(gLvRaw(R?.gxp?.[f] || 0), capLv(wallN(R, f))));
export const atWall = (R, f) => { const n = wallN(R, f); return n < 3 && (R?.gxp?.[f] || 0) >= gxpCap(n); };
export const wallName = (f, n) => (n === 0 ? IG_WALL[f]?.n : IG_WALL2[n]?.n) || "벽";
// 다음 단계까지 남은 경험치(벽 앞이면 0)
export const toNext = (R, f) => { const lv = gLv(R, f); if (lv >= 10) return 0; const need = IG_G.lvXp[lv], x = R?.gxp?.[f] || 0; return Math.max(0, need - x); };
// Lv1~3 효과 단계(0 · 1 · 2)
export const lowLv = (R, f) => Math.max(0, Math.min(gLv(R, f), IG_G.upTo) - 1);
// 그 분야 장소 도감 칸 수(드문 조각의 분야가 그 분야인 장소)
export const rareN = (R, f) => Object.keys(R?.rare || {}).filter((id) => SPOT[id]?.rare && fieldOf(SPOT[id].rare.t) === f).length;

// ───────── 12-15 묶음 3: 밈 붐 · 유행 경쟁 몰림 · 붐 소문(분야 Lv5) · 계정 이미지 한 줄 · 가까운 분야 ─────────
// 내 몫 = 시장 배율 ÷ √(경쟁 배율). 웹소설·타로 안과 같은 식. 숫자는 모두 가정이고 봇으로 맞춘다. 손잡이는 IG_G3 한 곳.
export const IG_G3 = {
  // 밈 붐: 끝난 뒤 gap 달(2~3) 쉬고 다음이 뜬다. 1~3달 산다. mk 시장 · cp 따라 하는 계정(뜬 달 = 0) → 내 몫 ×1.49 · ×1.19 · ×0.92
  meme: { gap: [2, 3], life: [1, 3], mk: [1.6, 1.5, 1.3], cp: [1.15, 1.6, 2.0], late: { cons: -3, ctrv: 2 }, fMin: 500, scGap: 10 }, // scGap: 밈 붐 첫 장면(예전 챌린지 장면)은 내 분야 밈일 때만, 10달에 한 번까지
  rumor: { lv: 5, acc: [0.7, 0.85], step: 0.05, dc: 10 }, // 분야 Lv5 부터 다음 밈 귀띔(정확도 70% → 단계마다 +5%p, 85% 까지) · 들은 대로 오면 비틀기 판정 −10
  // 유행 경쟁 몰림: 유행 넉 달째부터 같은 주제 계정이 달마다 +12%씩 몰린다(1.44 까지). 유행 주제 보너스 1.2 ÷ √몰림 → 일곱 달째 ×1.0
  trend: { mk: 1.2, from: 4, k: 0.12, cap: 1.44 },
  // 계정 이미지: 최근 12편 중 같은 분야 8편 '굳는 중' · 11편 '굳음'. 굳음일 때 먼 분야 글 팔로워 −1.5% · 주제 리브랜딩 이탈 15/25/35%
  img: { n: 12, mid: 8, hard: 11, far: 1.5, rb: [15, 25, 35] },
};
if (typeof process !== "undefined" && process.env?.IGG3) { try { const o = JSON.parse(process.env.IGG3); for (const k of Object.keys(o)) IG_G3[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...IG_G3[k], ...o[k] } : o[k]; } catch (e) { console.warn("IGG3 읽기 실패", e.message); } } // 측정용 손잡이
// 밈(게임 안 이름). tags = 이 꼬리표 카드를 쓴 글이 탄다 · fmt + f = 이 포맷으로, 이 분야 계정이 올리면 탄다 · tw = 비틀기 판정 능력치
export const IG_MEME = [
  { id: "clap", n: "세 박자 손뼉 챌린지", fmt: "reels", f: ["fit", "daily", "kids"], tags: [], tw: "sense" },
  { id: "bite", n: "한 입만 먹방", fmt: null, f: ["food"], tags: ["food.mukbang", "food.old"], tw: "sense" },
  { id: "ootd3", n: "오늘의 착장 3초 변신", fmt: "reels", f: ["fashion"], tags: ["fashion.ootd"], tw: "sense" },
  { id: "payday", n: "월급날 가계부 공개", fmt: "info", f: ["career"], tags: ["career.money"], tw: "write" },
  { id: "pupface", n: "우리 집 강아지 표정 모음", fmt: null, f: ["pet"], tags: ["pet.oops", "pet.walk"], tw: "sense" },
  { id: "room", n: "원룸 전후 비교", fmt: null, f: ["space"], tags: ["space.diy", "space.housew"], tw: "sense" },
  { id: "sunset", n: "퇴근길 노을 한 장", fmt: "photo", f: ["daily", "travel"], tags: ["daily.commute", "travel.day"], tw: "sense" },
  { id: "window", n: "창가 자리 한 장", fmt: null, f: ["travel"], tags: ["travel.abroad", "travel.hotel"], tw: "write" },
];
export const MEME = Object.fromEntries(IG_MEME.map((m) => [m.id, m]));
// 가까운 분야(살짝 벗어난 글로 친다). 일상은 어디에 올려도 가깝다
export const NEAR = {
  daily: ["fit", "food", "space", "career", "travel", "pet", "fashion", "kids"],
  fit: ["food", "travel", "daily"], food: ["travel", "daily", "kids"], space: ["daily", "fashion"], career: ["daily"],
  travel: ["food", "fit", "pet", "daily"], pet: ["daily", "travel"], fashion: ["space", "travel", "daily"], kids: ["daily", "food", "travel"],
};
export const isNear = (a, b) => a === b || b === "daily" || !!NEAR[a]?.includes(b);
// 밈 내 몫(뜬 달 = 나이 0): 시장 ÷ √따라 하는 계정. 나이가 표 밖이면 마지막 값
export const memeShare = (age) => { const M = IG_G3.meme, i = Math.max(0, Math.min(M.mk.length - 1, age)); return M.mk[i] / Math.sqrt(M.cp[i]); };
// 이 글이 밈을 탔나: 카드 꼬리표 또는 (포맷 + 분야)
export const memeHit = (m, fk, topic, card) => !!m && (!!(card && m.tags.includes(card.k)) || (!!m.fmt && m.fmt === fk && m.f.includes(topic)));
// 유행 주제 보너스(유행 나이 a = 바뀐 달부터): 1.2 ÷ √몰림
export const trendShare = (a) => { const T = IG_G3.trend, cp = Math.min(T.cap, 1 + T.k * Math.max(0, a - T.from + 2)); return T.mk / Math.sqrt(cp); };
// 계정 이미지: { f 가장 많은 분야, n 편수, st 0 안 굳음 · 1 굳는 중 · 2 굳음 }
export function imgOf(R) { const L = (R?.im || []).slice(-IG_G3.img.n), c = {}; let f = null, n = 0; for (const x of L) if (x && x !== "x") { c[x] = (c[x] || 0) + 1; if (c[x] > n) { n = c[x]; f = x; } } return { f, n, st: n >= IG_G3.img.hard ? 2 : n >= IG_G3.img.mid ? 1 : 0 }; }
export const IMG_N = ["아직 여러 색", "굳는 중", "굳음"];

// ───────── 12-15 묶음 4: 명조합 38개(꼬리표 × 포맷 × 톤) · 조합 도감(다음 회차에도 남음) · 힌트 · 밈과 맞물림 ─────────
// 고정 38개. 인생이 바뀌어도 같다. 얼굴 축은 넣지 않는다. [id, 이름, 꼬리표 키, 포맷, 톤]. 꼬리표가 분야를 정한다.
// 맞음 = 올린 글에 쓴 카드의 꼬리표가 같고(필수) + 포맷·톤 중 몇 개가 같은가. 셋 ×1.10 · 둘 ×1.04(정할 것 7 추천값). 카드 없는 글은 조합이 없다.
export const IG_G4 = {
  c3: 1.10, c2: 1.04, // 노출 배율
  find: 6, // 셋이 다 맞는 글을 이만큼 올리면 조합 도감에 적힌다(다음 회차에도 남는다)
  noise: 0.5, // 숨은 값(판마다 다른 수요·경쟁 ±0.15) 폭을 이만큼으로(±0.075). 궁합 25쌍은 그대로
  hintLv: 4, // 분야가 이 단계에 처음 오르면 그 분야 조합 힌트 하나(합방에서도 하나)
  botCb: 0, // 측정용: 1이면 봇이 명조합 꼬리표가 나오는 장소를 노린다(게임에는 안 씀)
  meme: 1.2, // 지금 뜬 밈(첫 두 달)의 꼬리표가 든 명조합(셋 맞음) 글: 노출 ×1.2 더
};
if (typeof process !== "undefined" && process.env?.IGG4) { try { Object.assign(IG_G4, JSON.parse(process.env.IGG4)); } catch (e) { console.warn("IGG4 읽기 실패", e.message); } } // 측정용 손잡이
export const IG_COMBOS = [
  ["c01", "노포 탐방기", "food.old", "vlog", "film"], ["c02", "한 입 리액션", "food.mukbang", "reels", "bmov"], ["c03", "오늘의 디저트", "food.dessert", "photo", "pastel"],
  ["c04", "직장인 점심 지도", "food.lunch", "info", "black"], ["c05", "오마카세 일기", "food.fine", "photo", "lux"], ["c06", "3분 레시피", "food.recipe", "reels", "pastel"],
  ["c07", "바디프로필 100일", "fit.bodyp", "photo", "black"], ["c08", "새벽 러닝 기록", "fit.run", "vlog", "film"], ["c09", "헬스장 빌런", "fit.gym", "reels", "bmov"], ["c10", "1분 홈트", "fit.homet", "info", "pastel"],
  ["c11", "퇴근 후 여행", "travel.day", "vlog", "film"], ["c12", "공항 꿀팁 카드", "travel.abroad", "info", "black"], ["c13", "호캉스 리뷰", "travel.hotel", "photo", "lux"], ["c14", "캠핑 망한 날", "travel.camp", "reels", "bmov"],
  ["c15", "랜선 집들이", "space.housew", "vlog", "pastel"], ["c16", "원룸 변신", "space.diy", "reels", "black"], ["c17", "빈티지 오브제", "space.vintage", "photo", "film"], ["c18", "전시 한 장 요약", "space.exhibit", "info", "black"],
  ["c19", "연봉 공개 썰", "career.move", "reels", "bmov"], ["c20", "사회초년생 가계부", "career.money", "info", "pastel"], ["c21", "데스크테리어", "career.desk", "photo", "black"], ["c22", "임장 브이로그", "career.estate", "vlog", "film"], ["c23", "스터디윗미", "career.study", "vlog", "pastel"],
  ["c24", "산책 일기", "pet.walk", "photo", "film"], ["c25", "사고뭉치 하이라이트", "pet.oops", "reels", "bmov"], ["c26", "반려 꿀팁 카드", "pet.treat", "info", "pastel"], ["c27", "고양이와 미니멀 라이프", "pet.cat", "vlog", "black"],
  ["c28", "오늘의 착장", "fashion.ootd", "photo", "black"], ["c29", "겟레디윗미", "fashion.makeup", "reels", "pastel"], ["c30", "성분 카드", "fashion.skin", "info", "lux"], ["c31", "빈티지 룩북", "fashion.vlook", "photo", "film"], ["c32", "하객룩 고민", "fashion.tpo", "reels", "lux"],
  ["c33", "퇴근길 브이로그", "daily.commute", "vlog", "film"], ["c34", "아무 말 대잔치", "daily.chat", "reels", "bmov"], ["c35", "기록하는 하루", "daily.diary", "photo", "pastel"],
  ["c36", "아이와 첫 여행", "kids.outing", "vlog", "film"], ["c37", "육아템 솔직 리뷰", "kids.kitem", "info", "pastel"], ["c38", "육퇴 1분", "kids.kday", "reels", "bmov"],
].map(([id, n, k, fmt, tone]) => ({ id, n, k, f: k.split(".")[0], fmt, tone }));
export const COMBO = Object.fromEntries(IG_COMBOS.map((c) => [c.id, c]));
// 이 글(카드 꼬리표 k · 포맷 · 톤)에 가장 잘 맞는 명조합 { c, n: 3 · 2 } 또는 null. 카드가 없으면 null
export function comboOf(k, fmt, tone) { if (!k) return null; let best = null; for (const c of IG_COMBOS) { if (c.k !== k) continue; const n = 1 + (c.fmt === fmt) + (c.tone === tone); if (n >= 2 && (!best || n > best.n)) best = { c, n }; } return best; }
// 컨셉 화면 조합 별: 그 주제 꼬리표로 이 포맷·톤에 맞출 수 있는 가장 좋은 맞음(0 ☆☆ · 1 ★☆ · 2 ★★)
export function comboStars(topic, fmt, tone) { let b = 0; for (const c of IG_COMBOS) if (c.f === topic) b = Math.max(b, (c.fmt === fmt) + (c.tone === tone)); return b; }
export const STARS2 = (n) => "★".repeat(n) + "☆".repeat(2 - n);
export const comboKnown = (R, ng, id) => R?.cb?.[id] !== undefined || !!ng?.igCb?.includes?.(id); // 이번 판에 찾았거나 지난 인생에서 찾은 조합

// ───────── 12-15 묶음 6: 10년 뒤 — 분야 섞기 · 신분야 개척 · 10년 전 오늘 ─────────
// 조건이 맞는 달에 그때 생긴다(화면에 미리 알리지 않는다). 숫자 손잡이는 IG_LATE 한 곳. 모두 가정이고 봇으로 맞춘다.
//   분야 섞기: 인별 10년(첫 게시물부터 120달) + 컨셉 주제 Lv7 + 다른 분야 하나 Lv7 → 컨셉 화면에 '분야 섞기'. 두 분야 꼬리표를 하나씩 골라 섞는다.
//     섞은 글(컨셉대로 올린 글) = 운의 폭 ×1.6(평균은 그대로). 망하면(아래 10% 쪽) 일관성 −20 · 팬심 −5 · 계정 이미지 흔들림(석 달에 한 번까지). 웹소설 '장르 파괴' 꼴.
//     시작은 한 축 리브랜딩과 같은 값(팔로워 −4%, 일관성 −12, 컨셉 수명 '성장' 쪽으로, 석 달에 한 번). 주제를 바꾸면 섞기는 끝난다.
//   신분야 개척: 섞은 글이 터지거나 섞은 글 30편 → 다음 조용한 달에 장면, 이름 둘 중 하나(화면에서 고칠 수 있음). 웹소설 '신장르' 꼴.
//     시장 40% → 3년에 걸쳐 100%. 4~8달 뒤 따라 하는 계정이 몰린다(달마다 +8%, 2배까지). 섞은 글 노출 = 0.8 + 0.5 × 시장 ÷ √따라 하는 계정(1.0 → 1.15 안팎).
//     그 분야로 섞는 동안 협찬 단가 +10%. 칭호 '(신분야)의 원조'.
//   10년 전 오늘: 인별 10년부터 다섯 해마다 한 번(10·15·20년, 12-16 밸런스: 예전 해마다), 조용한 달에 장면(선택지 셋, 글은 올 때마다 다르다). 첫 게시물 분야가 지금 컨셉과 멀면 다시 올린 글에 캡처가 돈다(논란 +).
export const IG_LATE = {
  age: 120, lv: 7, // 인별 나이(달) · 두 분야 단계
  vol: 1.6, flop: { z: -1.28, cons: 20, fan: 5, gap: 3, wob: 4 }, // 섞은 글 운의 폭 · 망함(정규 난수가 z 아래, 계정 이미지에 '먼 글' wob 칸)
  start: { fp: 4, cons: 12, age: 5 }, // 섞기 시작 값(한 축 리브랜딩과 같다)
  born: { posts: 30 }, // 섞은 글이 터지거나 이만큼이면 신분야
  mk: { from: 0.4, grow: 36 }, cp: { at: [4, 8], k: 0.08, cap: 2 }, mul: { base: 0.8, k: 0.5 }, pay: 0.1, nmax: 16, // 신분야 시장 · 따라 하는 계정 · 노출 · 단가
  ago: { every: 5, fp: 2, fcap: 3000, fan: 5, real: 5, ap: 1, ctrv: 8, side: { fp: 1, fan: 3, cons: 3 }, mental: 5 }, // 10년 전 오늘 선택지 값 · 12-16 밸런스: every 몇 해마다 오나(예전 1 = 해마다, 판당 약 12번 → 지금 5 = 10·15·20년, 판당 3번까지). 장면 글은 올 때마다 다르다(insta.js AGO_TXT)
  bot: 1, // 봇(rpgBot)이 조건이 맞으면 섞는다
};
if (typeof process !== "undefined" && process.env?.IGLATE) { try { const o = JSON.parse(process.env.IGLATE); for (const k of Object.keys(o)) IG_LATE[k] = o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? { ...IG_LATE[k], ...o[k] } : o[k]; } catch (e) { console.warn("IGLATE 읽기 실패", e.message); } } // 측정용 손잡이
// t0 첫 게시물 달(−1 = 아직) · f0 그때 분야 · seen 섞기가 생긴 걸 알렸나 · mx 섞는 중 { a 주제, b 섞은 분야, ka·kb 꼬리표, t 시작 달, n 섞은 글 } · mxN 섞기 시작 수 · mn 섞은 글 누적
//   fl 마지막 망한 달 · nq 신분야 장면 기다림 · nf 신분야 { n 이름, a, b, ka, kb, t 생긴 달, cp 따라 하는 계정이 오는 달, cpN 알렸나 } · ag 10년 전 오늘을 본 해(인별 나이 해) · agN 본 수
export const ltInit = () => ({ t0: -1, f0: null, seen: 0, mx: null, mxN: 0, mn: 0, fl: -99, nq: 0, nf: null, ag: 0, agN: 0 });
// 신분야 이름 후보 둘(꼬리표 이름을 붙인다): ["노포 러닝", "러닝 노포"]
export const nfNames = (ka, kb) => [`${tagName(ka)} ${tagName(kb)}`, `${tagName(kb)} ${tagName(ka)}`];
// 신분야 시장(생긴 달부터 a달): 40% → 3년에 100%
export const nfMarket = (a) => IG_LATE.mk.from + (1 - IG_LATE.mk.from) * Math.min(1, Math.max(0, a) / IG_LATE.mk.grow);
// 따라 하는 계정(배율): cp 달 전엔 1, 그 뒤 달마다 +8%, 2배까지
export const nfCopy = (nf, t) => (!nf || t < nf.cp ? 1 : Math.min(IG_LATE.cp.cap, 1 + IG_LATE.cp.k * (t - nf.cp + 1)));
// 섞은 글 노출 배율(신분야가 생긴 뒤)
export const nfMul = (nf, t) => (!nf ? 1 : IG_LATE.mul.base + IG_LATE.mul.k * nfMarket(t - nf.t) / Math.sqrt(nfCopy(nf, t)));
