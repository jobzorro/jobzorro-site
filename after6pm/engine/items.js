// After 6PM v4.25 · 아이템 82개(생활·자기계발 23 · 투잡 장비 28 · 기념품 18 · 소모품 8 · 최종 5) · 세트 14
// - 생활 23개는 defs.js D.ITEMS 그대로(사면 능력치, core.js buyItem). 나머지 59개는 여기서 정의한다.
// - 저장: s.items[id] = 얻은 달(갖고 있는 것, 옛 저장과 같은 칸) · s.cons[id] = 소모품 개수.
//   12-14 가방 개편: s.itemQ = [{ id, src }] 60달 전에 얻은 장비·기념품(60달 뒤 달마다 하나씩 준다) · s.setAnn = { 투잡: 알린 달 } 세트 효과를 알린 투잡
//   · s.consUsed = { 소모품 id: 쓴 달 } 같은 소모품은 한 달에 하나(이번 달 것만 남긴다)
// - 효과: m 은 core.js mod() 가 성향·특전 카드와 같은 방식으로 합친다(def 1이면 곱, def 0이면 더하기). cards.js extraMods 가 모아 준다.
// - 영향 기준: 아이템 하나가 파이어율을 2%p 넘게 바꾸지 않게(장비 +3~5%, 세트 +3~8%).
// - 12-14 시점 문(대표 승인 변경안): 장비·기념품은 60달(5년 차)부터 손에 들어온다(그 전에 얻으면 itemQ 에 두었다가 60달 뒤 달마다 하나씩).
//   세트 효과는 120달(10년 차)부터 켜진다. 최종 아이템은 돈으로 사지 않고, 그 투잡이 끝 단계이고 180달(15년 차)이 지나면 한 번 받는다(monthItems).
//   화면에는 "○년 차부터" 같은 예고를 쓰지 않는다. 일어난 뒤 알림만.
// - 얻는 길(how): shop 현금 상점 · ev 이벤트 보상 · mg 미니게임 대성공 · gift 인연 선물 · rival 라이벌 승부 · card 연말·조각 카드 · pack 카드팩 · ms 이정표
// - 12-15 사람 모양 장비 칸(대표 "효과방식은 B안으로"): 칸마다 낀 것 하나만 효과가 붙는다(SLOTS · s.eq). 칸이 없는 것(집에 둔 기념품·최종·소모품·책·자격증·학원)은 예전처럼 늘 켜짐.
//   세트는 장비 ①② 두 칸에 그 투잡 장비 둘을 다 꼈을 때만(120달 문 그대로). 탈것·차 뒤 칸: 차 20대 + 트레일러(car.js, 행동력 +1·순위 판 제외) · 이동 많은 투잡 사고·배송비 ↓ · 차 사건(data/car.json)
//   끄기(견주기용): node EQOFF=1 → 예전처럼 가진 것 전부 켜짐 · 차 효과 없음
// 이 파일은 defs.js·round.js·rng.js·gen/data.js 만 읽는다(core.js 와 서로 부르지 않게).
import * as D from "./defs.js";
import * as RD from "./round.js";
import { hashStr } from "./rng.js";
import * as GEN from "../gen/data.js"; // 12-15 아이템 그림 목록·자랑 글
import * as CAR from "./car.js"; // 12-15 자동차 20대 + 트레일러(표·사건·중고·차 없는 불이익)
const CORE_statCap = (s) => Math.min(D.STAT_MAX, D.STAT_CAP0 + D.STAT_CAP_NG * Math.max(0, (s?.ng?.n || 1) - 1)); // 능력치 천장(core.statCap 과 같은 식, 지금은 회차와 상관없이 200)

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const CAT = { life: "생활·자기계발", gear: "투잡 장비", memo: "기념품", cons: "소모품", final: "최종" };
export const CAT_ORDER = ["gear", "final", "memo", "cons", "life"];
export const HOW_N = { shop: "상점", ev: "이벤트", mg: "미니게임", gift: "인연 선물", rival: "라이벌 승부", card: "카드", pack: "카드팩", ms: "이정표" };
export const GATE = { item: 60, set: 120, fin: 180 }; // 12-14 장비·기념품 · 세트 효과 · 최종 아이템(달)
if (typeof process !== "undefined" && process.env?.ITGATE) Object.assign(GATE, JSON.parse(process.env.ITGATE)); // 봇 시험용

const G = (id, job, n, cash, m, d) => ({ id, cat: "gear", job, n, cash, pi: true, m, d, how: ["shop", "ev", "rival", "mg", "card", "pack"] });
const MM = (id, n, mental, m, d, how = ["ev"]) => ({ id, cat: "memo", n, cash: null, mental, m, d, how });
const CN = (id, n, cash, use, d, how = ["shop", "mg", "gift", "card", "pack"]) => ({ id, cat: "cons", n, cash, pi: true, use, d, how });
const F = (id, job, n, m, d) => ({ id, cat: "final", job, n, cash: null, pi: true, m, d, how: ["ms"] });

// 투잡 장비 28개(투잡마다 2개, 둘 다 모으면 세트 효과)
const GEAR = [
  G("pr_beam", "pr", "극장급 4K 빔프로젝터", 150, { star: 0.02 }, "파티룸 별점 +0.02"),
  G("pr_karaoke", "pr", "100점 퍼주는 노래방", 300, { star: 0.02, damageMult: 0.95 }, "파티룸 별점 +0.02, 파손 피해 −5%"),
  G("cs_tpl", "cs", "합격자들의 첨삭 족보", 40, { passBonus: 0.006, convBonus: 0.01 }, "합격률 +0.6%p, 문의 전환 +1%p"),
  G("cs_cam", "cs", "방송국급 화상 상담 부스", 120, { kakaoMult: 1.04, lectureMult: 1.04 }, "오픈채팅·강의 효과 +4%"),
  G("in_light", "insta", "인생샷 제조 조명 키트", 80, { instaMult: 1.03 }, "인별 팔로워 증가 +3%"),
  G("in_gimbal", "insta", "흔들림 0 시네마 짐벌", 60, { instaViral: 1.08 }, "릴스 떡상 확률 +8%"),
  G("ab_lock", "airbnb", "초고급 얼굴 인식 스마트락", 50, { abStar: 0.015 }, "숙소 별점 +0.015"),
  G("ab_bed", "airbnb", "1분 내 슬립 초고급 침구", 150, { abStar: 0.02 }, "숙소 별점 +0.02"),
  G("uc_grind", "ucafe", "바리스타 챔피언 그라인더", 400, { ucRepeat: 1.03 }, "무인카페 단골 +3%"),
  G("uc_cctv", "ucafe", "먹튀 잡는 AI 카메라", 120, { ucTheft: 0.8 }, "먹튀·정산 손실 −20%"),
  G("tr_deck", "tarot", "금박 한정판 타로 덱", 30, { trMult: 1.03 }, "타로 손님 +3%"),
  G("tr_mood", "tarot", "속마음 비추는 랜턴", 50, { trLead: 1.04 }, "타로 문의 +4%"),
  G("wn_kb", "webnovel", "만 자도 거뜬한 키보드", 25, { wnTired: 0.93 }, "연재 피로 −7%"),
  G("wn_plot", "webnovel", "떡밥 회수 플롯 보드", 15, { wnPay: 1.03 }, "웹소설 유료 수익 +3%"),
  G("tu_pad", "tutoring", "일타 강사 판서 태블릿", 90, { tuSat: 1.05 }, "학생 만족 +5%"),
  G("tu_note", "tutoring", "전교 1등 오답 노트 키트", 20, { tuPar: 2 }, "학부모 신뢰 +2"),
  G("ps_bag", "petsit", "수의사 추천 돌봄 가방", 30, { psRisk: 0.92 }, "돌봄 사고 −8%"),
  G("ps_scale", "petsit", "10g까지 재는 펫 체중계", 20, { psTrust: 2 }, "새 가구 신뢰 +2"),
  G("ch_fryer", "chicken", "겉바속촉 압력 튀김기", 600, { chFry: 0.03, chStar: 0.01 }, "튀김 실력 +3%, 별점 +0.01"),
  G("ch_bag", "chicken", "30분 김 나는 배달 가방", 30, { chStar: 0.015 }, "치킨 별점 +0.015"),
  G("vb_mon", "vibe", "버그가 보이는 듀얼 모니터", 70, { vbSpeed: 1.04 }, "개발 속도 +4%"),
  G("vb_cloud", "vibe", "새벽에도 안 죽는 서버", 100, { vbOps: 0.85 }, "앱 장애 손실 −15%"),
  // 12-14 장비가 없던 세 투잡(효과 키는 carwash.js·buying.js·club.js 가 mod()로 읽는 것)
  G("cw_cart", "carwash", "5분 세팅 출장 세차 카트", 120, { cwCust: 1.04 }, "세차 손님 +4%"),
  G("cw_polish", "carwash", "새 차 만드는 듀얼 광택기", 90, { cwMult: 1.04 }, "세차 한 대 값·품질 +4%"),
  G("by_box", "buying", "클릭 부르는 촬영 박스", 30, { byConv: 0.01 }, "구매 전환 +1%p"),
  G("by_bench", "buying", "1g 오차 없는 작업대", 60, { byShip: 0.95 }, "포장·결제 비용 −5%"),
  G("cl_mic", "club", "분위기 띄우는 무선 마이크", 40, { clSat: 2 }, "모임 만족도 +2"),
  G("cl_flag", "club", "멀리서도 보이는 모임 깃발", 50, { clJoin: 1.04 }, "새 회원 +4%"),
];
// 12-18 취미 개척 4묶음(스위치가 켜졌을 때만). 효과 키는 pioneer4.js 가 mod()로 읽는 것: pnRc 모집으로 오는 사람 · pnQ 클래스 문의 · pnDecay 이름값 식는 속도
if (D.PIONEER_ON && D.PN4_ON) GEAR.push(
  G("pn_box", "pioneer", "뚜껑만 열면 수업이 되는 마법 재료 상자", 60, { pnRc: 1.04 }, "모집으로 오는 사람 +4%"),
  G("pn_cam", "pioneer", "손끝까지 담는 원조의 시연 카메라", 80, { pnQ: 1.04 }, "클래스 문의 +4%"),
);
// 세트 효과: 그 투잡 장비 2개를 다 모으면(120달부터 켜진다) · 11-25 성장 +%(그 투잡 핵심 능력치 성장 +6%, 벽 구간에서 특히 셈)
export const SETS = {
  pr: { n: "파티룸 풀세트", m: { star: 0.04, growMult: { sense: 1.06, hands: 1.06 } }, d: "별점 +0.04, 예약률 약 +5% · 감각·손재주 성장 +6%" },
  cs: { n: "컨설팅 작업실", m: { referMult: 1.08, passBonus: 0.005, growMult: { write: 1.06, talk: 1.06 } }, d: "소개 +8%, 합격률 +0.5%p · 글쓰기·말빨 성장 +6%" },
  insta: { n: "1인 스튜디오", m: { instaMult: 1.04, growMult: { mkt: 1.06, sense: 1.06 } }, d: "팔로워 증가 +4% · 마케팅·감각 성장 +6%" },
  airbnb: { n: "호텔급 숙소", m: { abStar: 0.03, growMult: { lang: 1.06, hands: 1.06 } }, d: "숙소 별점 +0.03 · 외국어·손재주 성장 +6%" },
  ucafe: { n: "무인 매장 완성", m: { ucRepeat: 1.03, growMult: { sense: 1.06, num: 1.06 } }, d: "단골 +3% · 감각·숫자 성장 +6%" },
  tarot: { n: "점집 분위기", m: { trMult: 1.04, growMult: { talk: 1.06, sense: 1.06 } }, d: "타로 손님 +4% · 말빨·감각 성장 +6%" },
  webnovel: { n: "작가의 책상", m: { wnBuzz: 1.08, growMult: { write: 1.06 } }, d: "연재 화제성 +8% · 글쓰기 성장 +6%" },
  petsit: { n: "시터의 가방", m: { psInq: 1.08, growMult: { sense: 1.06, write: 1.06 } }, d: "펫시팅 문의 +8% · 감각·글쓰기 성장 +6%" },
  tutoring: { n: "온라인 교실", m: { tuRefer: 1.1, growMult: { talk: 1.06, num: 1.06 } }, d: "학부모 소개 +10% · 말빨·숫자 성장 +6%" },
  chicken: { n: "주방 장인", m: { chStar: 0.03, growMult: { hands: 1.06, num: 1.06 } }, d: "치킨 별점 +0.03 · 손재주·숫자 성장 +6%" },
  vibe: { n: "개발 장비 완비", m: { vbPrice: 1.04, growMult: { num: 1.06, career: 1.06 } }, d: "개발 단가 +4% · 숫자·커리어 성장 +6%" },
  carwash: { n: "움직이는 세차장", m: { cwRisk: 0.9, growMult: { hands: 1.06, body: 1.06 } }, d: "세차 사고 −10% · 손재주·체력 성장 +6%" },
  buying: { n: "1인 물류실", m: { byRet: 0.93, growMult: { lang: 1.06, num: 1.06 } }, d: "반품 −7% · 외국어·숫자 성장 +6%" },
  club: { n: "우리 모임 아지트", m: { clLeave: 0.92, growMult: { talk: 1.06, charm: 1.06 } }, d: "모임 이탈 −8% · 말빨·매력 성장 +6%" },
};
if (D.PIONEER_ON && D.PN4_ON) SETS.pioneer = { n: "원조의 작업실", m: { pnDecay: 0.9, growMult: { sense: 1.06, talk: 1.06 } }, d: "이름값 식는 속도 −10% · 감각·말빨 성장 +6%" }; // 12-18 취미 개척
// 기념품 18개: 이벤트·이정표에서만. 얻을 때 멘탈 + 작은 영구 효과
const MEMO = [
  MM("m_letter", "손님의 감사 편지", 6, { monthMental: 0.3 }, "매달 멘탈 +0.3", ["ev", "gift"]),
  MM("m_pass", "제자의 합격 사진", 6, { passBonus: 0.004 }, "합격률 +0.4%p"),
  MM("m_receipt", "첫 정산 영수증", 8, { monthMental: 0.3 }, "매달 멘탈 +0.3"),
  MM("m_kid", "아이의 그림", 8, { familyDecay: 0.95 }, "가족 행복 떨어짐 −5%"),
  MM("m_ring", "둘만 아는 반지", 6, { familyDecay: 0.95, affMult: 1.02 }, "가족 행복 떨어짐 −5%, 호감 +2%"),
  MM("m_postcard", "외국 손님의 엽서", 5, { abLang: 1.03 }, "외국어 응대 +3%"),
  MM("m_review", "별 다섯 개 캡처", 5, { ratingGuard: 0.95 }, "파티룸 별점 하락 −5%"),
  MM("m_mug", "단골이 준 머그컵", 5, { ucRepeat: 1.01, trMult: 1.01 }, "단골 +1%"),
  MM("m_fanart", "팬아트 한 장", 6, { instaMult: 1.01, wnBuzz: 1.02 }, "팔로워 +1%, 화제성 +2%"),
  MM("m_photo", "가족사진 액자", 6, { monthMental: 0.3, familyDecay: 0.97 }, "매달 멘탈 +0.3"),
  MM("m_award", "사내 표창장", 5, { perfMult: 1.02 }, "회사 성과 +2%"),
  MM("m_memo", "선배의 손 메모", 5, { homeStudy: 1.03 }, "집에서 공부 +3%"),
  // 12-14 후반 이정표 기념품 6개(monthItems·coseat.js·saga.js 가 준다)
  MM("m_watch40", "마흔의 손목시계", 6, { monthMental: 0.3 }, "매달 멘탈 +0.3", ["ms"]),
  MM("m_plate", "팀장 명패", 5, { perfMult: 1.02 }, "회사 성과 +2%", ["ms"]),
  MM("m_album10", "10주년 앨범", 6, { familyDecay: 0.95 }, "가족 행복 떨어짐 −5%", ["ms"]),
  MM("m_school", "입학식 사진", 6, { monthMental: 0.3 }, "매달 멘탈 +0.3", ["ms"]),
  MM("m_keyring", "새집 열쇠고리", 6, { monthMental: 0.3 }, "매달 멘탈 +0.3", ["ms"]),
  MM("m_pen", "스승의 만년필", 6, { homeStudy: 1.03 }, "집에서 공부 +3%", ["ms"]),
];
// 소모품 8개: 가방에서 쓰면 사라진다. 12-14 같은 소모품은 한 달에 하나 · 행동력·능력치 소모품은 1회차 첫 3년(순위 판)에 못 쓴다
const CONS = [
  CN("c_drink", "샷 네 번 사약 아메리카노", 3, { ap: 1, hp: -3 }, "이번 달 행동력 +1(스태미너 −3)"), // 12-14 유료 상점 '에너지 드링크'와 이름이 겹쳐 바꿈(효과 그대로)
  CN("c_tonic", "명의가 지은 보약 한 재", 40, { hp: 40 }, "스태미너 +40"),
  CN("c_vac", "연락 두절 휴가 쿠폰", 60, { mental: 20 }, "멘탈 +20(번아웃 위험 ↓)"),
  CN("c_massage", "뭉친 어깨 해방 마사지권", 12, { hp: 18, mental: 5 }, "스태미너 +18, 멘탈 +5"),
  CN("c_bean", "갓 볶은 스페셜티 원두", 3, { hp: 8, mental: 3 }, "스태미너 +8, 멘탈 +3"),
  CN("c_giftset", "센스 만점 선물 세트", 15, { love: 6 }, "배우자·연인 호감 +6, 가족 +4"),
  CN("c_book", "출근길 완독 화제의 책", 2, { stat: 1.5 }, "주 능력치 +1.5(높은 능력치는 덜 오름)"),
  CN("c_charm", "용한 집 복주머니 부적", null, { shard: 1 }, "카드 조각 +1", ["mg", "gift", "card", "pack"]),
];
// 최종 5개: 12-14 돈으로 사지 않는다. 그 투잡(F_JOBS 중 하나)이 끝 단계이고 180달이 지나면 한 번(monthItems). 효과는 예전의 절반 안팎
const FINAL = [
  F("f_key", "pr", "건물주의 열쇠", { prCost: 0.9, interiorCost: 0.95 }, "파티룸 고정비(월세) −10%, 인테리어 −5%"),
  F("f_manu", "webnovel", "베스트셀러 원고", { wnPay: 1.2, vodMult: 1.2, wnBuzz: 1.15 }, "웹소설 유료 수익 +20%, 연재 화제성 +15%(컨설팅을 하면 VOD 수익 +20%)"), // 효과 숫자는 그대로(vodMult 는 컨설팅 VOD 에서만 읽힌다)
  F("f_super", "airbnb", "슈퍼호스트 배지", { abStar: 0.06, abLang: 1.08 }, "숙소 별점 +0.06, 외국어 응대 +8%"),
  F("f_fran", "chicken", "프랜차이즈 본사 지분", { chStar: 0.05, chFry: 0.04, ucRepeat: 1.06 }, "치킨 별점 +0.05, 튀김 실력 +4%, 무인카페 단골 +6%"),
  F("f_cards", "cs", "업계 명함첩", { referMult: 1.12, kakaoMult: 1.08, tuRefer: 1.12, trLead: 1.1, vbPrice: 1.06, instaMult: 1.05 }, "소개·문의 +5~12%(컨설팅·과외·타로·바이브·인별)"),
];
export const F_BRK = { f_key: "num", f_manu: "write", f_super: "lang", f_fran: "hands", f_cards: "career" }; // 최종 아이템을 얻으면 이 능력치 돌파 중
export const F_JOBS = { f_key: ["pr"], f_manu: ["webnovel"], f_super: ["airbnb"], f_fran: ["chicken", "ucafe"], f_cards: ["cs", "tutoring", "tarot", "vibe", "insta"] }; // 12-14 이 투잡 중 하나가 끝 단계면
const F_TXT = {
  f_key: "건물주가 건물을 정리하며 열쇠 꾸러미를 내밀었다. \"오래 버텨 줬으니 월세는 좀 깎아 드릴게요.\" 처음 계약하던 날이 떠올랐다.",
  f_manu: "출판사가 첫 원고를 액자에 넣어 보내왔다. 빨간 펜 자국이 그대로다. 책장 한 칸이 내 이름으로 찼다.",
  f_super: "플랫폼에서 메일이 왔다. 오래 좋은 평을 지킨 호스트에게만 주는 배지. 현관에 작은 금색 명판을 달았다.",
  f_fran: "본사에서 지분 이야기를 꺼냈다. 오래 버틴 점주 몫이라고 했다. 계약서에 도장을 찍는 손이 조금 떨렸다.",
  f_cards: "그동안 받은 명함이 두꺼운 명함첩 세 권이 됐다. 이제 소개는 알아서 들어온다.",
};
FINAL.forEach((x) => { if (F_BRK[x.id]) x.d += ` · ${D.STATS[F_BRK[x.id]]} 돌파 6달`; });
const LIFE = Object.entries(D.ITEMS).map(([id, it]) => ({ id, cat: "life", n: it.n, cash: it.cash, pi: false, stat: it.stat, ...(it.m ? { m: it.m, md: it.md } : {}), d: Object.entries(it.stat).map(([k, v]) => `${D.STATS[k]} +${v}`).join(", "), how: ["shop"] })); // 12-15 m: 칸에 낀 동안만(새 옷·향·가방 속 8개)

export const ALL = [...LIFE, ...GEAR, ...MEMO, ...CONS, ...FINAL];
export const BY = Object.fromEntries(ALL.map((x) => [x.id, x]));
for (const c of CAR.CARS) if (BY[c.id]) console.warn("[차 id 겹침]", c.id); else BY[c.id] = { id: c.id, cat: "car", n: c.n, cash: c.p, d: c.plus, ic: c.ic }; // 12-15 차·트레일러(가방 목록 ALL 에는 안 넣는다. 효과는 car.js mods)
export const JOB_GEAR = GEAR.reduce((a, g) => ((a[g.job] = a[g.job] || []).push(g.id), a), {});
// 12-14 몸에 걸치는 것(나 화면 요약 '착용 중' 줄 · 큰 순간 화보). pic: 내 사진 종류(img/me/<얼굴>_<종류>.webp)
export const WEAR = {
  suit: { pic: "ootd", line: "맞춤 정장을 입고 출근했다. 엘리베이터 거울 속 내가 낯설다." },
  watch: { pic: "mirror", line: "스마트워치를 찼다. 오늘 걸음 수부터 확인한다." },
  perfume: { pic: "mirror", line: "시그니처 향수를 뿌렸다. 회의실에서 누가 무슨 향이냐고 물었다." },
  m_ring: { pic: "mirror", line: "둘만 아는 반지를 꼈다. 자꾸 손가락을 보게 된다." },
  m_watch40: { pic: "ootd", line: "마흔의 손목시계를 찼다. 바늘 소리가 괜히 든든하다." },
  knit: { pic: "ootd", line: "니트를 꺼내 입었다. 주말 약속 문자가 하나 더 왔다." },
  coat: { pic: "ootd", line: "캐시미어 코트를 걸쳤다. 로비 경비 아저씨가 먼저 인사했다." },
  windbr: { pic: "ootd", line: "바람막이 지퍼를 끝까지 올렸다. 새벽 공기가 차갑다." },
  scent_wood: { pic: "mirror", line: "손목에 숲 냄새를 뿌렸다. 퇴근길 지하철이 조금 덜 답답하다." },
  scent_niche: { pic: "mirror", line: "그 향을 뿌렸다. 엘리베이터에서 누가 고개를 돌렸다." },
};

export function ensure(s) { s.items = s.items || {}; s.cons = s.cons || {}; CAR.ens(s); ensureEq(s); return s; } // 12-15 CAR.ens: 예전 중고차 → H사 준중형 세단
export function price(s, it) { if (!it || it.cash == null) return null; const v = it.cash * (it.pi ? Math.max(1, s.pi || 1) : 1); return v >= 1000 ? Math.round(v / 100) * 100 : Math.max(1, Math.round(v)); }
export function owned(s, id) { const it = BY[id]; if (!it) return false; return it.cat === "cons" ? (s.cons?.[id] || 0) > 0 : s.items?.[id] !== undefined; }
export const queued = (s, id) => !!(s.itemQ || []).some((q) => q.id === id);
export const has = (s, id) => owned(s, id) || queued(s, id); // 갖고 있거나 받을 차례를 기다리는 것
export const gearOpen = (s) => (s?.t ?? 0) >= GATE.item; // 장비를 진열·뽑기에 넣는가(화면에는 이유를 쓰지 않는다)
const jobN = (j) => D.SIDEJOBS[j]?.n || j;

// 세트: 그 투잡 장비를 다 모은 투잡 목록(문과 상관없이) · 12-15 B안: 켜지는 세트는 장비 ①② 에 둘 다 낀 것만(120달부터)
export function setsHave(s) { const it = s.items || {}; return Object.keys(SETS).filter((j) => (JOB_GEAR[j] || []).length && JOB_GEAR[j].every((id) => it[id] !== undefined)); }
export function setsOn(s) { if ((s.t ?? 0) < GATE.set) return []; return setsHave(s).filter((j) => !EQ.on || JOB_GEAR[j].every((id) => worn(s, id))); }
// 효과 목록(성향 카드와 같은 모양 {m}) · 12-15 B안: 칸이 있는 물건은 낀 것만, 칸이 없는 것은 늘
export function itemMods(s) {
  const out = [], it = s.items || {}; if (EQ.on) ensureEq(s);
  for (const id in it) { const x = BY[id]; if (!x?.m) continue; if (EQ.on && SLOT_OF[id] && !worn(s, id)) continue; out.push({ m: x.m }); }
  for (const x of CAR.mods(s)) out.push(x); // 12-15 낀 차·트레일러 효과(행동력 +1 포함) · 차 없는 불이익 // 탈것: 낀 차의 효과 m · 행동력(순위 판 제외). 지금은 둘 다 없다(시안 확정 전)
  for (const j of setsOn(s)) out.push({ m: SETS[j].m });
  return out;
}

// 얻기(이벤트·선물·카드 등). 이미 갖고 있으면 카드 조각 1개로 바꾼다(소모품은 개수 +1). 돌려주는 값: { line, dup, q }
// 12-14 장비·기념품은 60달 전이면 itemQ 에 넣고 빈 줄을 돌려준다(q: true). opt.now: 문을 건너뛴다(큐에서 꺼낼 때·시험 주소)
export function grant(s, id, src = "ev", opt = {}) {
  ensure(s); const x = BY[id]; if (!x) return { line: "", dup: false };
  if (x.cat !== "cons" && !opt.now && s.items[id] === undefined && queued(s, id)) return { line: "", dup: false, q: true }; // 12-14 QA: 아직 못 본 것(줄에 선 것)은 '이미 있음'을 띄우지 않는다
  if (x.cat !== "cons" && s.items[id] !== undefined) { s.gc = s.gc || {}; s.gc.v = (s.gc.v || 0) + 1; return { line: `${x.n}(이미 있음) → 카드 조각`, dup: true }; } // 줄에 선 것을 또 받아도 겹침
  if ((x.cat === "gear" || x.cat === "memo") && !opt.now && src !== "shop" && (s.t ?? 0) < GATE.item) {
    s.itemQ = s.itemQ || []; if (!s.itemQ.some((q) => q.id === id)) s.itemQ.push({ id, src });
    return { line: "", dup: false, q: true };
  }
  s.gc = s.gc || {}; s.gc.v = (s.gc.v || 0) + 1;
  (s.gc.got = s.gc.got || {})[src] = (s.gc.got[src] || 0) + 1;
  if (x.cat === "cons") { s.cons[id] = (s.cons[id] || 0) + 1; return { line: `🎁 ${x.n} +1`, dup: false }; }
  s.items[id] = s.t; onGet(s, id); // 12-15 그 칸이 비어 있으면 바로 낀다
  if (s.itemQ) { s.itemQ = s.itemQ.filter((q) => q.id !== id); if (!s.itemQ.length) delete s.itemQ; }
  let line = `🎁 ${x.cat === "memo" ? "기념품" : x.cat === "final" ? "최종 아이템" : "아이템"} · ${x.n}`;
  if (x.mental) { s.mental = clamp((s.mental || 0) + x.mental, 0, 100); line += ` (멘탈 +${x.mental})`; }
  if (x.stat) for (const [k, v] of Object.entries(x.stat)) if (s.st?.[k] !== undefined) s.st[k] = clamp(s.st[k] + v, 0, CORE_statCap(s));
  if (x.cat === "final" && F_BRK[id]) { s.brk = s.brk || {}; s.brk[F_BRK[id]] = Math.max(s.brk[F_BRK[id]] ?? -1, s.t + D.STAT_BRK.months); line += ` · ${D.STATS[F_BRK[id]]} 돌파 중 ${D.STAT_BRK.months}달`; } // v4.28 최종 아이템 = 돌파 계기
  if (x.cat === "gear" && setsOn(s).includes(x.job)) { line += ` · 세트 완성 ${SETS[x.job].n}: ${SETS[x.job].d}`; (s.setAnn = s.setAnn || {})[x.job] = s.t; }
  return { line, dup: false };
}

// 사기(생활 15개는 core.js buyItem 이 따로). H = { creditRoom, addMoney, log }
export function buy(s, id, H) {
  ensure(s); const x = BY[id]; if (!x) return { ok: false, msg: "없는 물건" };
  if (x.cat === "memo" || x.cat === "final" || x.cash == null) return { ok: false, msg: "돈으로는 살 수 없는 물건이에요" };
  if (x.cat === "gear" && !gearOpen(s)) return { ok: false, msg: "상점에 없는 물건이에요" };
  if (x.cat !== "cons" && s.items[id] !== undefined) return { ok: false, msg: "이미 갖고 있어요" };
  const p = price(s, x);
  if (s.cash - p < -(H.creditRoom || 0)) return { ok: false, msg: "돈이 모자라요" };
  s.cash -= p; H.addMoney?.(s, "exp", "아이템", p);
  const g = grant(s, id, "shop"); s.gc.got.shop--; (s.gc.bought = s.gc.bought || {})[id] = s.t;
  H.log?.(s, `${x.n} 구매 ${p}만`, "life");
  return { ok: true, lines: [g.line.replace(/^🎁 /, ""), x.d], msg: `${x.n} 구매 · ${p.toLocaleString()}만` };
}

// 소모품: 쓸 수 없는 이유(없으면 ""). 12-14 같은 소모품은 한 달에 하나 · 행동력·능력치 소모품은 순위 판(1회차 첫 3년)에 못 쓴다
export const CONS_LOCK = "순위 판에서는 못 써요";
export const consLocked = (s, x) => !!(x?.use && (x.use.ap || x.use.stat) && RD.rankLock(s));
export function useWhy(s, id) {
  const x = BY[id]; if (!x || x.cat !== "cons" || !(s.cons?.[id] > 0)) return "없어요";
  if (consLocked(s, x)) return CONS_LOCK;
  if (s.consUsed?.[id] === s.t) return "이번 달에는 이미 썼어요";
  return "";
}
// 소모품 쓰기
export function use(s, id) {
  ensure(s); const why = useWhy(s, id); if (why) return { ok: false, msg: why };
  const x = BY[id], u = x.use, lines = [];
  if (u.ap) { s.ap = (s.ap || 0) + u.ap; lines.push(`행동력 +${u.ap}`); }
  if (u.hp) { s.hp = clamp((s.hp || 0) + u.hp, 0, s.hpMax || 100); lines.push(`스태미너 ${u.hp > 0 ? "+" : ""}${u.hp}`); }
  if (u.mental) { s.mental = clamp((s.mental || 0) + u.mental, 0, 100); lines.push(`멘탈 +${u.mental}`); }
  if (u.love) {
    const ids = Object.keys(s.rel || {}).filter((k) => s.rel[k].spouse || s.rel[k].lover);
    for (const k of ids) s.rel[k].aff = clamp((s.rel[k].aff || 0) + u.love, 0, 100);
    if (s.fam) s.fam.happy = clamp((s.fam.happy || 0) + 4, 0, 100);
    lines.push(ids.length ? `호감 +${u.love}` : "가족 +4");
  }
  if (u.stat) { const k = mainStat(s), v = s.st[k] || 0, hz = v >= 180 ? 0.25 : v >= 150 ? 0.5 : 1 /* cards.js applyNow 와 같은 감쇠 */, a = Math.round(u.stat * hz * 10) / 10; s.st[k] = clamp(v + a, 0, CORE_statCap(s)); lines.push(`${D.STATS[k]} +${a}`); }
  if (u.shard) { s.gc = s.gc || {}; s.gc.shards = (s.gc.shards || 0) + u.shard; lines.push(`카드 조각 +${u.shard}`); }
  s.cons[id]--; if (s.cons[id] <= 0) delete s.cons[id];
  s.consUsed = Object.fromEntries(Object.entries(s.consUsed || {}).filter(([, t]) => t === s.t)); s.consUsed[id] = s.t;
  s.gc = s.gc || {}; s.gc.v = (s.gc.v || 0) + 1;
  return { ok: true, lines, msg: `${x.n} 사용` };
}
function mainStat(s) { const st = s.st || {}; return Object.keys(D.STATS).filter((k) => k !== "body" && st[k] !== undefined).sort((a, b) => st[b] - st[a])[0] || "career"; }

// ───────── 12-14 달마다(core.js endMonth 가 부른다): 미뤄 둔 아이템 · 세트 효과 알림 · 이정표 기념품 · 최종 아이템 ─────────
// C = { age: 지금 나이(ageNow), top(k): 그 투잡이 끝 단계인가 }. 알림은 notes 한 줄, 최종 아이템은 장면 하나
const Q_TAIL = { gear: " — 작업 공간 한쪽에 자리를 잡았다", memo: " — 서랍 정리를 하다 꺼내 잘 보이는 곳에 두었다" };
const MS = [ // 이정표 기념품(한 달에 하나까지). ok: 지금 받을 때인가 · t: 알림 뒤에 붙는 한 줄
  { id: "m_watch40", ok: (s, C) => (C.age || 0) >= 40, t: "마흔이 된 해, 손목시계 하나를 장만했다" },
  { id: "m_album10", ok: (s) => !!s.fam?.spouse && s.fam.marriedT != null && (s.t - s.fam.marriedT) >= 120, t: "결혼 10년. 사진을 모아 앨범 한 권을 만들었다" },
  { id: "m_school", ok: (s) => s.cal === 3 && (s.fam?.kids || []).some((k) => k.born != null && (s.t - k.born) / 12 >= 6.5 && (s.t - k.born) / 12 < 8.5), t: "아이 초등학교 입학식. 교문 앞에서 사진을 찍었다" },
  { id: "m_keyring", ok: (s) => s.house?.type === "own", t: "내 집 현관 열쇠에 고리를 하나 달았다" },
];
export function monthItems(s, notes, scenes, C = {}) {
  ensure(s); const t = s.t ?? 0;
  // 1) 60달 전에 얻은 장비·기념품: 한 달에 하나씩
  if (t >= GATE.item && s.itemQ?.length) {
    while (s.itemQ?.length) {
      const q = s.itemQ.shift(); const x = BY[q.id]; if (!x || s.items[q.id] !== undefined) continue;
      const g = grant(s, q.id, q.src || "ev", { now: true }); if (g.line) notes.push(g.line + (Q_TAIL[x.cat] || "")); break;
    }
    if (s.itemQ && !s.itemQ.length) delete s.itemQ;
  }
  // 2) 세트 효과가 켜진 투잡(처음 한 번만 알린다). 예전 저장은 이미 켜진 것을 조용히 적어 둔다
  { const on = setsOn(s); if (s.setAnn === undefined) { s.setAnn = {}; if (t > GATE.set) for (const j of on) s.setAnn[j] = t; }
    for (const j of on) if (s.setAnn[j] === undefined) { s.setAnn[j] = t; notes.push(`🎁 세트 효과 · ${SETS[j].n}: ${SETS[j].d}`); } }
  // 3) 이정표 기념품
  for (const m of MS) { if (has(s, m.id)) continue; let ok = false; try { ok = m.ok(s, C); } catch (e) { ok = false; } if (!ok) continue; const g = grant(s, m.id, "ms"); if (g.line) notes.push(`${g.line} — ${m.t}`); break; }
  // 4) 최종 아이템: 180달이 지나고 그 투잡이 끝 단계(한 달에 하나)
  if (t >= GATE.fin && typeof C.top === "function") {
    const act = s.sj?.active || [];
    for (const x of FINAL) {
      if (s.items[x.id] !== undefined) continue;
      if (!(F_JOBS[x.id] || []).some((k) => { if (!act.includes(k)) return false; try { return !!C.top(k); } catch (e) { return false; } })) continue;
      const g = grant(s, x.id, "ms", { now: true }); notes.push(g.line);
      scenes?.push({ kind: "story", tag: "최종 아이템", title: x.n, text: `${F_TXT[x.id] || ""}\n${x.n}: ${x.d}`, pace: "keep", stem: "sj", choices: [{ t: "간직한다", eff: {}, text: "" }] });
      break;
    }
  }
  // 5) 12-15 차 사건(탈것 칸에 차를 낀 동안 가끔)
  CAR.month(s, notes, scenes, C); // 12-15 보험료·차 사건·아이와 차·차 없어서 생긴 일
}

// 가방 화면용 요약
export function bagInfo(s) {
  ensure(s);
  const cats = {}; for (const c of Object.keys(CAT)) cats[c] = { n: CAT[c], have: 0, all: 0, list: [] };
  for (const x of ALL) { const c = cats[x.cat]; c.all++; const own = owned(s, x.id); if (own) c.have++; c.list.push({ ...x, own, cnt: x.cat === "cons" ? s.cons[x.id] || 0 : own ? 1 : 0, price: price(s, x), slot: SLOT_OF[x.id] || null, wn: own && worn(s, x.id) }); } // 12-15 slot·wn: 칸과 착용 여부
  const on = setsOn(s);
  const sets = Object.keys(SETS).map((j) => ({ job: j, jn: jobN(j), ...SETS[j], have: (JOB_GEAR[j] || []).filter((id) => s.items[id] !== undefined).length, need: (JOB_GEAR[j] || []).length, on: on.includes(j) }));
  return { cats, sets, gearOpen: gearOpen(s), total: ALL.filter((x) => x.cat !== "cons" && owned(s, x.id)).length, totalAll: ALL.filter((x) => x.cat !== "cons").length };
}
// 투잡에 맞는 장비 고르기(라이벌 승부·미니게임·카드 보상). 없으면 null · 12-14 60달 전에는 늘 null(소모품·조각으로 바뀐다)
export function pickGear(s, r, job) {
  if (!gearOpen(s)) return null;
  const pool = (JOB_GEAR[job] || []).filter((id) => s.items?.[id] === undefined && !queued(s, id));
  return pool.length ? pool[Math.floor(r.next() * pool.length)] : null;
}
export { jobN };

// ───────── 12-15 사람 모양 장비 칸(대표 승인 시안 · 효과 B안) ─────────
// 저장: s.eq = { 칸: 아이템 id } (없는 칸은 비어 있음). s.eq 가 없는 저장 = 예전 저장 → 칸마다 가진 것 중 효과가 가장 큰 것을 낀다(autoBest)
// 칸 8개(투잡 장비는 세트 때문에 ①② 두 칸). 칸이 없는 물건은 늘 켜짐: 집에 두는 기념품(HOME_MEMO) · 최종 · 소모품 · 책·자격증·학원·구독·홈트
// 12-15 탈것: 차 20대 + 트레일러(engine/car.js · data/car.json). CAROFF=1 이면 예전 틀(중고차 하나, 효과 없음)
export const VEHICLES = CAR.ON ? CAR.CARS.map((c) => ({ id: c.id, n: c.n, cash: c.p, ap: CAR.isTrailer(c.id) ? 0 : 1, m: c.m || null, d: c.plus, tow: !!c.tow, tr: CAR.isTrailer(c.id) }))
  : [{ id: "car", n: D.ITEMS.car?.n || "중고차", cash: D.ITEMS.car?.cash ?? 1500, ap: 0, m: null, d: "" }];
const VEH_BY = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));
export const CAR_LOCK = "순위 판에서는 행동력이 붙지 않아요";
export const EQ = { on: !(typeof process !== "undefined" && process.env?.EQOFF) };
export const SLOTS = [
  { k: "cloth", n: "옷", ic: "👔", ids: ["suit", "knit", "coat", "windbr"] },
  { k: "wrist", n: "손목", ic: "⌚", ids: ["watch", "m_watch40"] },
  { k: "ring", n: "반지", ic: "💍", ids: ["m_ring"] },
  { k: "scent", n: "향", ic: "🌸", ids: ["perfume", "scent_wood", "scent_niche"] },
  { k: "gear1", n: "장비 ①", ic: "🛠", gear: true },
  { k: "gear2", n: "장비 ②", ic: "🛠", gear: true },
  { k: "bag", n: "가방 속", ic: "💼", ids: ["laptop", "tablet", "camera", "tools", "recorder", "ereader", "headphone"] },
  { k: "pocket", n: "품속", ic: "✉️", ids: ["m_letter", "m_receipt", "m_memo", "m_pen", "m_keyring"] },
  { k: "ride", n: "탈것", ic: "🚗", ids: ["car"] }, // 차 표(VEHICLES)의 id 로 아래에서 다시 채운다
  ...(CAR.ON ? [{ k: "tow", n: "차 뒤", ic: "🏕️", ids: CAR.TR_IDS }] : []), // 12-15 캠핑 트레일러(끌 수 있는 차일 때만 효과)
];
export const SLOT_BY = Object.fromEntries(SLOTS.map((x) => [x.k, x]));
SLOT_BY.ride.ids = CAR.ON ? CAR.CAR_IDS : ["car"]; // 탈것 칸 = 차 표(트레일러 빼고)
const SLOT_OF = {}; for (const x of SLOTS) for (const id of x.ids || []) SLOT_OF[id] = x.k; for (const g of GEAR) SLOT_OF[g.id] = "gear";
export const slotOf = (id) => SLOT_OF[id] || null; // "gear" = 장비 ①② 아무 칸
export const cellsOf = (id) => { const k = SLOT_OF[id]; return !k ? [] : k === "gear" ? ["gear1", "gear2"] : [k]; };
export const HOME_MEMO = MEMO.filter((x) => !SLOT_OF[x.id]).map((x) => x.id); // 집에 두는 기념품(늘 켜짐)
export function ensureEq(s) { if (!s) return {}; if (s.eq && typeof s.eq === "object") return s.eq; s.eq = {}; if (Object.keys(s.items || {}).length) autoBest(s); return s.eq; }
export const worn = (s, id) => { if (!id || !s?.eq || s.items?.[id] === undefined) return false; for (const k in s.eq) if (s.eq[k] === id) return true; return false; };
export const vehOf = (id) => VEH_BY[id] || null; // 차 표 한 줄
export const rideOf = (s) => (EQ.on ? vehOf(inCell(s, "ride")) : CAR.ON ? vehOf(CAR.curId(s)) : null); // 탈것 칸에 낀 차(없으면 null)
export const carWorn = (s) => !!rideOf(s);
export const carLocked = (s) => RD.rankLock(s);
export const carAp = (s) => CAR.apOf(s);
export const eqKey = (s) => (s?.eq ? SLOTS.map((c) => s.eq[c.k] || "").join(",") : "") + (EQ.on ? "" : "~") + (s?.car?.id || ""); // cards.js extraMods 캐시 열쇠
// 칸에 지금 낀 것(가진 것만)
export const inCell = (s, k) => { const id = s?.eq?.[k]; return id && s.items?.[id] !== undefined ? id : null; };
// 그 칸에 낄 수 있는 가진 물건
export function candOf(s, k) { const c = SLOT_BY[k]; if (!c) return []; const L = c.gear ? GEAR.map((g) => g.id) : c.ids; return L.filter((id) => s.items?.[id] !== undefined); }
const jo = (w, a, b) => { const c = String(w || "").charCodeAt(String(w || "").length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
const EQ_LINE = {
  laptop: "노트북을 가방에 넣었다. 어깨가 조금 무거워졌다.",
  tablet: "태블릿과 펜을 챙겼다. 지하철에서 쓰는 메모가 늘었다.",
  camera: "카메라를 가방에 넣었다. 출근길 하늘을 한 장 찍었다.",
  tools: "공구 세트를 챙겼다. 고칠 데가 없나 자꾸 두리번거린다.",
  recorder: "녹음기를 가방에 넣었다. 회의 메모는 이제 맡겨 둔다.",
  ereader: "전자책을 가방에 넣었다. 지하철에서 몇 쪽씩 넘긴다.",
  headphone: "헤드폰을 챙겼다. 쓰는 순간 사무실 소음이 꺼진다.",
  m_letter: "손님의 감사 편지를 지갑 안쪽에 넣었다.",
  m_receipt: "첫 정산 영수증을 지갑에 넣었다. 꺼내 볼 때마다 웃음이 난다.",
  m_memo: "선배의 손 메모를 수첩 사이에 끼웠다.",
  m_pen: "스승의 만년필을 안주머니에 꽂았다.",
  m_keyring: "새집 열쇠고리를 주머니에 넣었다. 걸을 때마다 짤랑거린다.",
};
export function eqLine(id) { const x = BY[id]; if (!x) return ""; if (vehOf(id)) return vehOf(id).tr ? `${jo(x.n, "을", "를")} 차 뒤에 달았다.` : `${jo(x.n, "을", "를")} 몰고 나왔다.`; return WEAR[id]?.line || EQ_LINE[id] || (x.cat === "gear" ? `${jo(x.n, "을", "를")} 손 닿는 곳에 두었다.` : `${jo(x.n, "을", "를")} 챙겼다.`); }
// 끼기: 장비는 다른 칸에 있으면 옮긴다. 세트가 막 켜지면 한 줄 더
export function equip(s, k, id) {
  ensureEq(s); const c = SLOT_BY[k], x = BY[id];
  if (!c || !x) return { ok: false, msg: "없는 칸이에요" };
  if (s.items?.[id] === undefined) return { ok: false, msg: "갖고 있지 않아요" };
  if (!cellsOf(id).includes(k)) return { ok: false, msg: "이 칸에는 못 껴요" };
  if (inCell(s, k) === id) return { ok: false, msg: "이미 끼고 있어요" };
  for (const kk of cellsOf(id)) if (s.eq[kk] === id) delete s.eq[kk];
  const before = new Set(setsOn(s)); s.eq[k] = id;
  const lines = [eqLine(id)];
  if (x.cat === "gear") for (const j of setsOn(s)) if (!before.has(j)) { lines.push(`세트 ${SETS[j].n}: ${SETS[j].d}`); (s.setAnn = s.setAnn || {})[j] = s.setAnn[j] ?? s.t; }
  if (vehOf(id)?.ap && carLocked(s)) lines.push(CAR_LOCK);
  if (vehOf(id)?.tr && !(CAR.carOn(s) && CAR.CBY[CAR.curId(s)]?.tow)) lines.push("끌 수 있는 차 뒤에 달아야 효과가 붙어요");
  return { ok: true, lines, msg: `${x.n} 착용` };
}
export function unequip(s, k) { ensureEq(s); const id = inCell(s, k); delete s.eq[k]; if (!id) return { ok: false, msg: "비어 있어요" }; return { ok: true, lines: [], msg: `${BY[id].n} 뺐어요` }; }
// 새로 얻은 물건: 그 칸이 비어 있으면 낀다(새 판·예전 저장 모두)
export function onGet(s, id) { const cs = cellsOf(id); if (!cs.length || !s) return null; ensureEq(s); if (cs.some((k) => s.eq[k] === id)) return null; const k = cs.find((kk) => !inCell(s, kk)); if (!k) return null; s.eq[k] = id; return k; }
// 효과 크기(자동 끼기 순서용): 지금 하는 투잡 장비 ≫ 효과 있는 것 ≫ 겉모습만. 같은 꼴이면 효과 수·값
function score(s, id) {
  const x = BY[id]; if (!x) return 0; let v = 1 + (x.cash || 0) / 10000;
  if (vehOf(id)) v += 50 + (vehOf(id).cash || 0) / 100; // 차가 여럿이면 비싼 것
  if (x.m) v += 5 + Object.keys(x.m).length + (x.m.monthMental ? 1 : 0);
  if (x.cat === "gear" && (s.sj?.active || []).includes(x.job)) v += 100;
  return v;
}
// 칸마다 가진 것 중 가장 큰 것. opt.re: 이미 낀 칸도 다시 고른다(봇) · 아니면 빈 칸만(예전 저장)
export function autoBest(s, opt = {}) {
  if (!s) return; s.eq = s.eq && typeof s.eq === "object" ? s.eq : {};
  for (const c of SLOTS) { if (c.gear) continue; if (!opt.re && inCell(s, c.k)) continue; const L = candOf(s, c.k); if (!L.length) continue; s.eq[c.k] = L.sort((a, b) => score(s, b) - score(s, a))[0]; }
  // 장비 ①②: 두 개 짝 중 점수 합이 큰 것(같은 투잡 둘이고 세트 문이 열렸으면 세트 몫을 더한다)
  const G = candOf(s, "gear1"); if (!G.length) return;
  const keep = opt.re ? [] : ["gear1", "gear2"].map((k) => inCell(s, k)).filter(Boolean); const free = ["gear1", "gear2"].filter((k) => opt.re || !inCell(s, k)); if (!free.length) return;
  const pool = G.filter((id) => !keep.includes(id)); if (!pool.length) return;
  const setUp = (s.t ?? 0) >= GATE.set, val = (a, b) => score(s, a) + (b ? score(s, b) : 0) + (b && BY[a].job === BY[b].job && setUp && (s.sj?.active || []).includes(BY[a].job) ? 60 : 0);
  if (free.length === 1) { const k0 = keep[0], best = pool.sort((a, b) => val(b, k0) - val(a, k0))[0]; s.eq[free[0]] = best; return; }
  let bp = [pool[0], null], bv = val(pool[0], null);
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) { const v = val(pool[i], pool[j]); if (v > bv) { bv = v; bp = [pool[i], pool[j]]; } }
  delete s.eq.gear1; delete s.eq.gear2; s.eq.gear1 = bp[0]; if (bp[1]) s.eq.gear2 = bp[1];
}
// 사람 모양 칸 화면용(cards_ui.js)
export function eqInfo(s) {
  ensureEq(s);
  return SLOTS.map((c) => { const id = inCell(s, c.k); return { ...c, id, x: id ? BY[id] : null, cand: candOf(s, c.k) }; });
}
// 화면 설명(고르기 창): 칸이 있는 물건이 끼면 무엇이 붙나
export function eqDesc(s, id) {
  const x = BY[id]; if (!x) return "";
  if (vehOf(id)) return CAR.ON ? CAR.desc(s, id) : `살 때 ${D.ITEMS.car ? Object.entries(D.ITEMS.car.stat).map(([k, v]) => `${D.STATS[k]} +${v}`).join(" · ") : ""}`;
  if (x.cat === "gear") return `${jobN(x.job)} · ${x.d}`;
  if (x.cat === "life") return [x.d && `살 때 ${x.d}`, x.md && `끼면 ${x.md}`].filter(Boolean).join(" · "); // 12-15 새 옷·향·가방 속은 낀 동안 효과가 더 있다
  return x.d;
}

// 12-15 차로 부모님 뵙기·데이트(core.js 가 부른다. 내용은 car.js)
export const carVisit = (s, res) => CAR.visit(s, res);
export const carDrive = (s, kind, rel) => CAR.drive(s, kind, rel);

// ───────── 12-15 아이템 그림(대표 "이모지 말고 실물감 있는 그림") · 크게 보기 ─────────
// 그림: web/img/item/<id>.webp(차는 car_<id>.webp) · 크게 보기 big/<같은 이름>.webp(없으면 보통 그림). 있는지는 빌드 때 만든 목록(GEN.ITEM_IMG·ITEM_BIG, tools/build.py)으로 본다.
//   목록에 있는데 못 불러오면 화면이 onerror 로 아이콘으로 돌아간다(cards_ui.js). 판 색 #2b1d36
export const imgKey = (id) => (VEHICLES.some((v) => v.id === id) ? CAR.CBY[id]?.img || `car_${id}` : id); // 12-15 차 그림 이름(F사 슈퍼카는 최종 아이템 f_super 와 id 가 겹쳐 fr_super 로 바꾸고 그림은 car_f_super, 트레일러는 car_trailer)
export const hasImg = (id) => (GEN.ITEM_IMG || []).includes(imgKey(id));
export const imgSrc = (id) => (hasImg(id) ? `img/item/${imgKey(id)}.webp` : null);
export const bigSrc = (id) => ((GEN.ITEM_BIG || []).includes(imgKey(id)) ? `img/item/big/${imgKey(id)}.webp` : imgSrc(id));
// 크게 보기 아래 한 줄: 이름 · 효과 · 얻은 때(얻는 조건·예고는 쓰지 않는다)
export function bigInfo(s, id, ymOf) {
  const x = BY[id]; if (!x) return null; const t = s.items?.[id];
  const eff = slotOf(id) ? eqDesc(s, id) : x.cat === "life" ? `살 때 ${x.d}` : x.d;
  const ym = (tt) => { if (typeof ymOf === "function") return ymOf(tt); if (s.year == null || s.cal == null) return ""; const d = s.year * 12 + s.cal - 1 - ((s.t ?? 0) - tt); return `${Math.floor(d / 12)}년 ${(d % 12) + 1}월`; };
  const when = t != null && ym(t) ? `${ym(t)}에 얻음` : "";
  const yt = CAR.ON && vehOf(id) ? CAR.yearTag(s, id) : ""; // 12-15 차는 연식
  return { n: yt ? `${x.n} · ${yt}` : x.n, eff, when, state: slotOf(id) ? (worn(s, id) ? "착용 중" : "보관 중") : x.cat === "memo" ? "집에 둠" : "" };
}
