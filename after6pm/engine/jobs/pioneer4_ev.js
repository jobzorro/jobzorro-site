// 취미 개척 4묶음 자료(12-18, 설계 docs/design/(26-12-17) 취미모임_새설계_v2.html 6~8장 · 작업표 (26-12-18) 취미개척_4묶음_작업표_v1.md)
// 화보(등급 넷) · 엔딩 넷 · 특전 둘 · 숨은 특성 둘 · 시너지 여섯 · 10년 섞기 표. 이 파일은 defs.js 와 core.js 의 jo(함수 안에서만)만 부른다(pioneer.js 가 맨 위에서 읽는다 · 순환 import 피하기)
// 스위치 D.PN4_ON(끄면 pioneer.js 가 이 자료를 하나도 등록하지 않는다 → 3묶음과 같다)
// 화면 글: 예고 금지 · '당신' 금지 · 실제 사람·회사·브랜드 이름 금지. 일어난 일로만 쓴다
import * as D from "../defs.js";
import { jo } from "../core.js"; // 함수 안에서만 쓴다(순환 import)

const T_ = (s) => s?.pioneer || null;
const pg = (s) => T_(s)?.g || 0;
const g0 = (s) => T_(s)?.groups?.[0] || null;
const NM = (s) => `「${g0(s)?.nm || "내 모임"}」`;
const old = (s) => !!g0(s)?.old;
const act = (s, k) => !!s?.sj?.active?.includes(k);
const pnOn = (s) => act(s, "pioneer") && !!g0(s)?.made;

// 손잡이(봇 시험: PN4B='{"end":{"dict":{"studs":1200}}}'). 숫자는 봇으로 맞춘다(총괄 640판)
export const P4B = {
  syn: { vb: 0.1, ig: 0.25, igFm: 0.2, pr: 1, cs: 0.2, wn: 0.15, by: 0.1, fit: 1.5 }, // vb 모집 +10% · ig 짧은 영상 모집 +25%·이름값 +20% · pr 클래스 장소비 −100% · cs 워크숍 문의 +20% · wn 기록 이름값 +15% · by 키트 +10% · fit 잘 맞는 취미면 보탬 ×1.5
  end: { one: { g: 5 }, star: { g: 4, ce: 3, studs: 2000 }, dict: { g: 5, studs: 2300, fame: 88, bm: 2 } /* 12-19 640판: 봇은 판 끝에 이름값 99 · 유명인 4 · 5단계가 거의 다라 수강생 수·유행 횟수로 가른다(유명인 ~25% · 사전 드묾) */, fade: { peak: 10, low: 2, mo: 6, from: 24 } },
  mix: { at: 120, mo: 24, v: 10, vo: 5, fm: 80, fmK: 1.5 }, // 시작 120달 뒤 장면 · 섞은 뒤 24달 동안 달마다 보탬 v(추천 짝)·vo(다른 투잡) 만원×물가 · 이름값 fm 이상이면 ×fmK
};
{ const o = typeof process !== "undefined" && process.env?.PN4B ? JSON.parse(process.env.PN4B) : null; if (o) for (const [k, v] of Object.entries(o)) if (v && typeof v === "object" && P4B[k]) { for (const [k2, v2] of Object.entries(v)) if (v2 && typeof v2 === "object" && P4B[k][k2]) Object.assign(P4B[k][k2], v2); else P4B[k][k2] = v2; } else P4B[k] = v; }

export const MN4 = { mix: "취미 개척 섞기 보탬" };

// ───────── 화보: 단계 넷(pioneer.js STG_CINE 와 같은 키 → 해금 장면과 한 장면으로 합쳐진다) ─────────
export const MILES = [
  { key: "pn_g2", title: "동네 고수", test: (s) => pg(s) >= 2, lines: (s) => [`"${NM(s).slice(1, -1)} 하면 누구예요?" 카페 사장님이 말없이 내 쪽을 가리켰다.`, "단톡방에 질문이 올라오면 다들 나를 태그한다. 처음 생긴 별명: 동네 고수."] },
  { key: "pn_g3", title: "강사가 된 날", test: (s) => pg(s) >= 3, lines: (s) => ["돈을 내고 배우러 온 사람 여섯이 나만 본다. 준비한 말 첫 줄을 두 번 했다.", `처음으로 '선생님'이라고 불렸다. ${NM(s)} 모임장 말고, 선생님. 대답이 한 박자 늦었다.`] },
  { key: "pn_g4", title: "그 분야 전문가", test: (s) => pg(s) >= 4, lines: (s) => ["작업실 한쪽에 키트 상자가 쌓였다. 다음 주엔 회사 워크숍이 둘이다.", `그 분야를 물으면 사람들이 내 이름을 댄다. ${NM(s)} 하면 나다.`] },
  { key: "pn_g5", title: "1호 전문가", test: (s) => pg(s) >= 5, lines: (s) => ["업계 행사 무대. 명찰에 '1호'라고 적혀 있다. 객석 맨 앞줄에 첫 수강생이 앉아 있다.", `가방에 ${jo(NM(s), "을", "를")} 처음 적던 메모장을 넣어 왔다. 무대 뒤에서 한 번 펴 봤다.`] },
];

// ───────── 엔딩 넷(end: true · 키는 그림 키와 같다: pnend_*) ─────────
// 다니던 취미 길(isOld)도 같은 엔딩을 쓴다. 제목·에필로그는 두 길 모두 어색하지 않게 쓰고, 줄(lines)만 길에 맞춰 바꾼다. '사전에 실린 날'은 새 취미 길만(다들 아는 취미는 이미 사전에 있다)
const EN = () => P4B.end;
export const ENDS = [
  { key: "pnend_one", end: true, kind: "good", title: "이 취미의 1호 전문가", epi: "내가 시작한 모임은 지금도 매주 열린다. 그 분야를 물으면 사람들은 아직 내 이름을 먼저 댄다.",
    test: (s) => pg(s) >= EN().one.g,
    lines: (s) => (old(s) ? [`다들 아는 취미에서 '그 사람'이 됐다. ${NM(s)} 하면 내 이름이 먼저 나온다.`, "저녁마다 열던 모임이 어느새 내 이름표가 됐다. 업계가 먼저 연락해 온다."] : [`교재도 사전도 없던 취미였다. ${NM(s)} 하면 이제 내 이름이 먼저 나온다.`, "처음 세 명 앞에서 떨던 날을 아직 기억한다. 지금은 업계가 먼저 연락해 온다."]) },
  { key: "pnend_star", end: true, kind: "good", title: "유명인이 다니는 클래스", epi: "유명인이 다니는 클래스라는 말이 붙은 뒤로도, 맨 뒷줄 한 자리는 늘 비워 둔다.",
    test: (s) => { const T = T_(s); if (!T) return false; const E = EN().star; return (!!T.x4?.reg || (T.ce?.n || 0) >= E.ce) && pg(s) >= E.g && (T.studs || 0) >= E.studs; },
    lines: (s) => ["모자를 눌러쓴 수강생이 맨 뒷줄에 앉는다. 다들 알아보지만 아무도 아는 척하지 않는다. 그게 이 클래스의 규칙이다.", `${NM(s)} 신청 페이지가 열리면 몇 분 만에 마감된다. 후기 맨 위에 낯익은 얼굴이 있다.`] },
  { key: "pnend_dict", end: true, kind: "good", title: "취미가 사전에 실린 날", epi: "내가 이름 붙인 취미가 이제 사전에 있다. 뜻풀이 끝에 처음 시작한 사람 이야기는 없지만, 그래도 좋다.",
    test: (s) => { const T = T_(s), E = EN().dict; if (!T || old(s)) return false; return pg(s) >= E.g && (T.bm?.passed || 0) >= E.bm && (T.studs || 0) >= E.studs && (T.fame || 0) >= E.fame; },
    lines: (s) => [`${NM(s).slice(1, -1)}. 내가 카페 구석에서 붙인 이름이 새 낱말 목록에 올랐다.`, "유행은 지나갔다. 그런데 말은 남았다. 동네 말이던 게 모두의 말이 됐다."] },
  { key: "pnend_fade", end: true, kind: "bad", title: "혼자 남은 모임", epi: "마지막 모임 날 의자는 하나만 폈다. 공지 글은 지우지 않았다.",
    test: (s) => (T_(s)?.x4?.lowMax || 0) >= EN().fade.mo,
    lines: (s) => [`${NM(s)} 모임 날. 의자를 열 개 폈다가 아홉 개를 접었다.`, "단톡방 마지막 글은 반년 전 내가 올린 공지다. 읽음 표시가 하나씩 줄었다."] },
];

// ───────── 특전 둘 · 숨은 특성 둘(효과는 mod(s, "pn…") 로 pioneer.js 계산에 붙는다) ─────────
export const PERKS = [
  { id: "p_pn_origin", n: "원조의 이름값", line: "유행은 가도 원조는 남는다", pro: "취미 개척 이름값이 덜 식는다(−30%)", m: { pnDecay: 0.7 }, got: "취미 개척 그 분야 전문가 + 수강생 500명", test: (s) => pg(s) >= 4 && (T_(s)?.studs || 0) >= 500 },
  { id: "p_pn_teach", n: "가르치는 손", line: "처음 온 사람의 손부터 본다", pro: "취미 개척 클래스 문의 +10%", m: { pnQ: 1.1 }, got: "취미 개척 수강생 1,200명", test: (s) => (T_(s)?.studs || 0) >= 1200 },
];
export const PERK_CINE = { p_pn_origin: "pn_g4", p_pn_teach: "pn_g3" };
export const TRAITS = [
  { trait: "insider", t: "아는 사람이 아는 사람을 데려온다: 취미 개척 모집 +8%", m: { pnRc: 1.08 } },
  { trait: "lecturer", t: "가르치는 게 몸에 뱄다: 취미 개척 클래스 문의 +8%", m: { pnQ: 1.08 } },
];
export const SPOTS = { cafe: ["pn_meet"], cowork: ["pn_class"], library: ["pn_study"] };

// ───────── 시너지(설계 7장). 효과는 pioneer4.js synK 가 계산에 붙인다. 잘 맞는 취미(fit)면 보탬 ×1.5 ─────────
export const SYN_FIT = { vb: ["vibe", "bgmake"], ig: ["boulder", "scent", "plant"], pr: ["scent", "brew", "impro"], cs: ["impro", "vibe"], wn: ["zine", "brew"], by: ["scent", "plant", "bgmake"] };
export const SYNERGY = [
  { id: "pn_vb", kind: "good", n: "바이브코딩 × 취미 개척", need: "바이브코딩 + 취미 개척", desc: "모임 신청 페이지를 직접 만든다: 취미 개척 모집 +10%(바이브코딩 모임·보드게임 만들기는 +15%)", test: (s) => pnOn(s) && act(s, "vibe") },
  { id: "pn_ig", kind: "good", n: "인별그램 × 취미 개척", need: "인별그램 + 취미 개척", desc: "짧은 영상이 모집 수단: 영상 모집 +25% · 영상 이름값 +20%(볼더링·향·식물은 더)", test: (s) => pnOn(s) && act(s, "insta") },
  { id: "pn_pr", kind: "good", n: "파티룸 × 취미 개척", need: "운영 중인 파티룸 + 취미 개척", desc: "클래스는 내 파티룸에서: 클래스·정규 과정 장소비 0", test: (s) => pnOn(s) && act(s, "pr") && (s.pr?.rooms || []).some((x) => x.status === "open") },
  { id: "pn_cs", kind: "good", n: "취업컨설팅 × 취미 개척", need: "취업컨설팅 + 취미 개척", desc: "직장인 수강생이 회사 워크숍을 잇는다: 워크숍 문의 +20%(즉흥연기·바이브코딩 모임은 더)", test: (s) => pnOn(s) && act(s, "cs") },
  { id: "pn_wn", kind: "good", n: "웹소설 × 취미 개척", need: "웹소설 + 취미 개척", desc: "모임 이야기가 소재가 된다: 기록 이름값 +15%(동네 신문·술 빚기는 더)", test: (s) => pnOn(s) && act(s, "webnovel") },
  { id: "pn_by", kind: "good", n: "구매대행 × 취미 개척", need: "구매대행 + 취미 개척", desc: "키트 재료를 싸게 들여온다: 키트 수입 +10%(향·식물·보드게임 만들기는 더)", test: (s) => pnOn(s) && act(s, "buying") },
];

// ───────── 10년 섞기(설계 8장): 취미마다 먼저 보여 줄 둘 · 섞은 모습 · 첫 2년 보탬 한 줄 ─────────
// k: 추천 투잡 둘(SIDEJOBS 키) · L: 추천 짝마다 [섞은 모습(장면 제목), 첫 2년 보탬 한 줄]
export const MIX = {
  vibe: { k: ["vibe", "cs"], L: { vibe: ["수강생이 첫 고객이 된 스튜디오", "첫 의뢰 셋이 수강생 회사에서 왔다"], cs: ["코딩 모임에서 시작한 커리어 상담", "수강생들이 첫 상담 손님이 됐다"] } },
  scent: { k: ["buying", "insta"], L: { buying: ["내 향을 파는 작은 브랜드", "키트가 첫 상품이 됐다. 첫 달 주문이 수강생에게서 왔다"], insta: ["향을 찍는 계정", "수강생들이 첫 팔로워가 됐다"] } },
  boulder: { k: ["insta", "petsit"], L: { insta: ["산책 코스 계정", "첫 팔로워는 수강생들이 데려왔다"], petsit: ["강아지와 걷는 계단 코스", "수강생 집 강아지가 첫 손님이 됐다"] } },
  bgmake: { k: ["vibe", "pr"], L: { vibe: ["우리가 만든 게임을 앱으로", "모임에서 만든 게임이 첫 의뢰가 됐다"], pr: ["우리가 만든 게임을 파는 방", "수강생 모임이 첫 예약을 채웠다"] } },
  zine: { k: ["webnovel", "insta"], L: { webnovel: ["신문에서 시작한 연재", "동네 신문 이야기가 첫 작품 취재가 됐다"], insta: ["한 장짜리 신문 계정", "구독자들이 첫 팔로워가 됐다"] } },
  brew: { k: ["pr", "chicken"], L: { pr: ["우리 술이 나오는 방", "품평회 단골이 첫 예약을 채웠다"], chicken: ["우리 술이 나오는 가게", "시그니처 메뉴에 내 술이 붙었다"] } },
  impro: { k: ["cs", "tarot"], L: { cs: ["면접 울렁증 클래스", "즉흥연기 수강생들이 면접 코칭을 물어 왔다"], tarot: ["상황극으로 읽는 카드", "수강생들이 첫 상담 손님이 됐다"] } },
  plant: { k: ["airbnb", "ucafe"], L: { airbnb: ["식물로 채운 숙소", "수강생들이 첫 후기를 남겼다"], ucafe: ["식물로 채운 카페", "잎 교환 모임이 첫 단골이 됐다"] } },
};
// 추천 짝이 아닌 투잡을 골랐을 때(또는 다니던 취미 길): 섞은 모습은 "「모임」과 ○○", 보탬 한 줄은 이것
export const MIX_ANY = "모임 사람들이 첫 손님이 되어 줬다";
// 섞기 장면 글(새 취미 길 · 다니던 취미 길)
export const MIX_TX = {
  t: "이걸 다른 거랑 섞어볼까?",
  x: (nm, y, old) => `${nm} ${y}년 차. 작업실 화이트보드에 오늘도 다음 모임 순서를 적다가, 손이 멈췄다.\n\n${old ? "다니던 취미로 시작한 모임이 어느새 내 이름표가 됐다." : "아무도 안 하던 취미를 내가 만들었다."} 모임 사람 중엔 개발자도, 가게 사장님도, 회사 인사팀도 있다. 이 사람들과 다른 일을 하나 이어 보면 어떨까.\n\n화이트보드 한쪽에 선을 하나 그었다. 취미는 그대로 두고, 일을 하나 더.`,
  more: (nm) => `${nm} 사람들 얼굴을 하나씩 떠올리며, 메모장에 적어 둔 다른 일들을 훑었다.`,
  no: "선을 지웠다. 지금은 이 모임 하나로 충분하다. 화이트보드에는 다음 모임 순서만 남았다.",
};
export const ON = () => !!D.PN4_ON;
