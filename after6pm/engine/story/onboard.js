// 12-03 온보딩 재설계(이야기 B): 시작 스토리 · 4개월 차 본가 · 38개월 차 연금 이야기 데이터.
// 대사 원본: docs/onboarding_v1/(26-12-03) After6PM_온보딩재설계_시안_v1.html 맨 아래 SEQ·BF (명세가 우선).
// 화면은 web/story_ui.js 가 그린다. 여기는 DOM 없이 "숫자 → 컷 목록"만 만든다.
//
// buildStory(key, n, opt) → { key, t, s, cuts: [cut…] }
//   key: "prologue" | "bonga" | "pension"
//   n  : storyNums(s) 결과(만원) { sup, sal, liv, rent, left, aunt, homeN, pen, allow, gender:"M"|"F", round }
//   opt: { short: true } 2회차 이상 짧은 판(본가 3컷 · 연금 2컷). 시작 스토리는 짧은 판이 없다
// cut = { img, tag, who, cap(HTML), zoom, chat:{ from, msg, tm, reply }, unlock, ledger:[[이름, 값, "neg"|"tot"|""]…] }

export const STORY_LIST = [
  { k: "prologue", n: "시작 스토리", d: "이제 내 인생 시작이다", ic: "🌅" },
  { k: "bonga", n: "4개월 차 · 본가", d: "투잡이 열리는 이야기", ic: "🏠" },
  { k: "pension", n: "38개월 차 · 본가", d: "부양이 끝나는 날", ic: "💌" },
];

// 게임 상태가 없을 때(다시 보기) 쓰는 기준값: 대기업 신입 · 원룸
export const DEFAULT_NUMS = { sup: 100, sal: 330, liv: 95, rent: 55, left: 80, aunt: false, homeN: "원룸", pen: 1000, allow: 10, gender: "M", round: 1 };

// 여자 주인공이면 따로 그린 컷을 쓴다
const F_ALT = new Set(["ev4_7_unlock", "tr_1_cross", "tr_2_juggle"]);
export const imgPath = (name, g) => `img/story/${g === "F" && F_ALT.has(name) ? name + "_f" : name}.webp`;

export const ALT = { pm_1_night: "새벽 고시원 책상에 엎드린 취준생 뒷모습, 노트북에 빨간 X 표시들", pm_2_pass: "첫눈 내리는 버스 정류장에서 빛나는 휴대폰을 든 청년, 구름 사이로 햇살", pm_3_commute: "눈 쌓인 1월 아침, 겨울 코트 차림으로 지하철 출구를 나서는 뒷모습", pm_4_roof: "눈 덮인 회사 옥상에서 겨울 노을을 향해 두 팔을 벌린 청년 뒷모습", pf_1_gate: "은행잎 물드는 9월 아침, 새 사원증을 들여다보는 여성 뒷모습", pf_2_grind: "새벽 빈 사무실, 커피잔이 줄지어 놓인 책상에서 일하는 여성 뒷모습", pf_3_loan: "겨울 노을 진 버스 안, 상환 완료 표시가 뜬 휴대폰을 든 두 손", pf_4_river: "눈 내린 겨울 저녁 강가에서 통장을 하늘로 든 여성 뒷모습", ev4_1_door: "본가 현관에서 반기는 어머니, 거실에 앉은 아버지", ev4_2_talk: "밥상 맞은편에서 진지한 얼굴로 손을 모은 아버지와 어머니", ev4_3_answer: "엄지를 든 내 손 너머로 감동한 부모님", ev4_4_100: "손가락 하나를 든 무표정한 아버지와 웃음을 참는 어머니", ev4_5_reality: "밤, 빨간 막대가 대부분인 가계부 화면을 든 두 손", ev4_6_resolve: "야경 창가 책상, 투잡 아이콘이 뜬 노트북과 불끈 쥔 주먹", ev4_7_unlock: "6시를 가리키는 시계, 황금빛 문으로 걸어가는 회사원 실루엣과 부서진 자물쇠", pn_1_table: "식탁 맞은편 아버지와 어머니, 식탁 위 통장 한 권", pn_2_pension: "연금 안내 봉투를 들고 안도하며 웃는 아버지", pn_3_mom: "내 두 손을 감싸 쥐고 눈시울이 붉어진 어머니", pn_4_book: "식탁 위로 밀어 주는 빛나는 통장, 뒤에서 웃는 부모님", pn_5_bus: "밤 버스 창가, 통장과 반찬 봉지를 든 두 손" };

const BF = { M: "이제 취업한 지도 몇 달 됐으니,", F: "이제 취업한 지도 2년 가까이 됐고, 학자금도 다 갚은 거 안다. 그래서" };
const MOM_KTALK = "이번 주말에 집에 한번 와라.<br>아빠가 할 말 있으시대.";

const num = (v) => Math.round(+v || 0);
export const fmt = (v) => num(v).toLocaleString("ko-KR");
const neg = (v) => (num(v) > 0 ? `−${fmt(v)}` : fmt(Math.abs(num(v))));
const sgn = (v) => (num(v) < 0 ? `−${fmt(-num(v))}` : fmt(v));

// 본가 "잠깐?" 컷의 가계부: 월급 · 생활비 · 월세(이모네면 반찬값) · 부모님 생활비 · 남는 돈
export function ledgerBonga(n) {
  return [
    ["월급", fmt(n.sal), ""],
    ["생활비", neg(n.liv), "neg"],
    [n.aunt ? "이모네 반찬값" : "월세", neg(n.rent), "neg"],
    ["부모님 생활비", neg(n.sup), "neg"],
    ["남는 돈", `${sgn(n.left)}만`, "tot"],
  ];
}
// 연금 마지막 컷의 가계부: 부모님 생활비 −sup → 용돈 −10 · 현금 +1,000 · 매달 +(sup−10)
export function ledgerPension(n) {
  return [
    ["부모님 생활비", `<s>${neg(n.sup)}</s> → <b>용돈 ${neg(n.allow)}</b>`, ""],
    ["현금", `+${fmt(n.pen)}만`, ""],
    ["매달 남는 돈", `+${fmt(num(n.sup) - num(n.allow))}만`, "tot"],
  ];
}

function prologue(n) {
  const aunt = !!n.aunt;
  if (n.gender === "F") return { t: "After <i>6PM</i>", s: "시작 스토리 · 여자 · 입사 1년 4개월", cuts: [
    { img: "pf_1_gate", tag: "1/4 · 2025년 9월 · 빠른 시작", cap: "스물다섯 가을, 요즘에는 남들보다 빠른 사회생활 시작.<br>새 사원증을 쥔 손이 아직도 떨렸다." },
    { img: "pf_2_grind", tag: "2/4 · 1년 4개월 · 버티기", cap: "야근, 주말 보고서, 하루 커피 석 잔.<br>월급날마다 통장을 스친 돈은 <b>학자금 대출</b>로 곧장 빠져나갔다." },
    { img: "pf_3_loan", tag: "3/4 · 2026년 12월 · 0원", cap: "퇴근 버스에서 본 알림 한 줄. <b>'학자금 대출 상환 완료.'</b><br>4년 치 등록금을 1년 4개월 만에 다 갚았다.<br>그 자리에서 울어 버렸다." + (aunt ? "<br><b>1년 넘게 이모네에 얹혀 산 덕분</b>에 학자금을 빨리 갚았다." : "") },
    { img: "pf_4_river", tag: "4/4 · 2027년 1월 · 스물일곱", cap: "빚 0원. 이제부터 버는 건 전부 내 돈이다.<br><b>돈 모으고, 행복하게 한번 살아 봐야지!</b>" },
  ] };
  return { t: "After <i>6PM</i>", s: "시작 스토리 · 남자 · 스물일곱", cuts: [
    { img: "pm_1_night", tag: "1/4 · 2026 가을 · 마흔세 번째", cap: "불합격 문자는 늘 <b>저녁 6시</b>에 왔다.<br>서류 탈락 마흔세 번째. 컵라면은 식었고, 나는 스물여섯이었다." },
    { img: "pm_2_pass", tag: "2/4 · 2026년 12월 · 첫눈 오던 날", cap: "그날도 6시였다. 첫눈 내리는 버스 정류장에서 연 문자 한 통.<br><b>'최종 합격을 축하드립니다.'</b><br>처음으로, 저녁 6시가 좋아졌다." },
    { img: "pm_3_commute", tag: "3/4 · 2027년 1월 · 첫 출근", cap: aunt
      ? "할부로 산 정장 위에 겨울 코트, 아직 발이 아픈 구두.<br>회사가 멀어 원룸 대신 <b>이모네 방 한 칸</b>에 짐을 풀었다. 이모는 '방값 말고 반찬값만 내' 했다.<br>이모께 맡길 보증금 천만 원은 부모님이 <b>마지막으로</b> 보태 주셨다.<br>\"이제부터는 네 힘으로 살아라.\""
      : "할부로 산 정장 위에 겨울 코트, 아직 발이 아픈 구두.<br>방 보증금 천만 원은 부모님이 <b>마지막으로</b> 보태 주셨다.<br>\"이제부터는 네 힘으로 살아라.\"" },
    { img: "pm_4_roof", tag: "4/4 · 2027년 1월 · 스물일곱", cap: "통장은 거의 비었지만 괜찮다. 이제 월급이 나오니까.<br><b>자, 이제 내 인생 시작이다!</b>" },
  ] };
}

const UNLOCK_CUT = { img: "ev4_7_unlock", tag: "해금", unlock: "🔓 투잡이 열렸습니다", cap: "지금부터 <b>4개월은 공부 기간</b>. 처음 두 달은 <b>먼저 자료를 찾자</b> — 너튜브를 보고, 지도의 투잡 장소를 직접 가 보세요. 다음 두 달은 마음에 드는 투잡을 100%까지 파고듭니다.<br><b>8개월 차</b>부터 시작할 수 있어요." };

function bonga(n, short) {
  const g = n.gender === "F" ? "F" : "M", sup = fmt(n.sup), room = n.aunt ? "이모네 방" : (n.homeN && !/월세/.test(n.homeN) ? n.homeN : "원룸");
  if (short) return { t: "4개월 차 · <i>본가</i>", s: "투잡이 열리는 이야기 · 다시 사는 판", cuts: [
    { chat: { from: "엄마", msg: MOM_KTALK, tm: "오후 6:02" }, tag: "4개월 차 · 4월 금요일 저녁 6시", cap: "퇴근길에 온 엄마의 까톡.<br>…이번엔 무슨 말씀인지 <b>알고 있다.</b>" },
    { img: "ev4_4_100", tag: "토요일 저녁 · 본가", who: "나", cap: `아빠가 입을 떼기도 전에 내가 먼저 말했다.<br><b>"매달 ${sup}만 원이죠? 제가 부양할게요."</b><br>아빠는 눈이 동그래졌고, 엄마는 결국 웃음을 터뜨렸다.` },
    { ...UNLOCK_CUT },
  ] };
  return { t: "4개월 차 · <i>본가</i>", s: "투잡이 열리는 이야기 · 9컷", cuts: [
    { chat: { from: "엄마", msg: MOM_KTALK, tm: "오후 6:02" }, tag: "4개월 차 · 4월 금요일 저녁 6시", cap: "퇴근길에 온 엄마의 까톡.<br>아빠가 할 말이 있다는 건, 보통 좋은 일이 아니다." },
    { img: "ev4_1_door", tag: "토요일 저녁 · 본가", cap: "엄마는 된장찌개 냄새로 반겼고,<br>아빠는 TV를 끄고 앉아 계셨다.<br><b>…TV를 끄셨다. 불길하다.</b>" },
    { img: "ev4_2_talk", tag: "아버지", who: "아버지", cap: `"${BF[g]} 할 말이 있어서 불렀다.<br>우리가 모아 놓은 돈은 없지만, <b>여기 몸 뉘일 집은 있다.</b>"` },
    { img: "ev4_2_talk", zoom: true, tag: "아버지", who: "아버지", cap: "\"그러니 선택을 했으면 한다. 나중에 우리 죽으면 이 집 받고, 대신 <b>네가 부양을 할 테냐.</b><br>아니면 너는 네가 돈 모아서 결혼하고, 우리는 그냥 이 집으로 대출받아 생활비 쓰며 살까.\"" },
    { img: "ev4_3_answer", tag: "나", who: "나", cap: "<b>\"에이, 뭔 소리셔요. 당연히 제가 모시고 살려고 했죠.<br>제가 부양할 테니 걱정 마세요.\"</b><br>잠깐의 고민도 없이 나온 말이었다." },
    { img: "ev4_4_100", tag: "아버지", who: "아버지", cap: `"그리 말해 주니 고맙다. 그럼,"<br><b>"매달 ${sup}만 원씩 생활비를 다오."</b><br>엄마가 고개를 돌리고 웃음을 참았다.` },
    { img: "ev4_5_reality", tag: `그날 밤 · ${room}`, ledger: ledgerBonga(n), cap: "<b>…음, 잠깐?</b> 부양은 현실이었다.<br>이걸로 과연 결혼 자금이나 모을 수 있을까?" },
    { img: "ev4_6_resolve", tag: "결심", cap: "투자는 돈이 있어야 하는 것. 안 된다. 난 <b>노동력</b>으로 승부를 봐야 한다.<br>몇 달 동안 들려온 투잡·부업 얘기들. 월에 단돈 <b>50만 원</b>이라도 꼭 만들어서, 내 가계부에 숨통을 틔워야겠다." },
    { ...UNLOCK_CUT },
  ] };
}

function pension(n, short) {
  const pen = fmt(n.pen), allow = fmt(n.allow);
  if (short) return { t: "38개월 차 · <i>본가</i>", s: "부양이 끝나는 날 · 다시 사는 판", cuts: [
    { chat: { from: "엄마", msg: MOM_KTALK, tm: "오후 6:02", reply: "연금 나오셨죠? ㅎㅎ" }, tag: "38개월 차 · 2월 금요일 저녁 6시", cap: "3년 전과 똑같은 까톡. 이번엔 내가 먼저 답했다.<br><b>\"연금 나오셨죠?\"</b>" },
    { img: "pn_4_book", tag: "토요일 저녁 · 본가", who: "어머니", unlock: `💰 현금 +${pen}만 원`, ledger: ledgerPension(n), cap: `"어머, 어떻게 알았어?" 엄마가 웃으며 통장을 내밀었다.<br>내가 보낸 돈을 떼어 모아 둔 <b>${pen}만 원</b>. 앞으로는 용돈 <b>${allow}만 원</b>만.` },
  ] };
  return { t: "38개월 차 · <i>본가</i>", s: "부양이 끝나는 날 · 6컷", cuts: [
    { chat: { from: "엄마", msg: MOM_KTALK, tm: "오후 6:02" }, tag: "38개월 차 · 2월 금요일 저녁 6시", cap: "3년 전과 똑같은 까톡. 똑같은 저녁 6시.<br><b>…설마, 인상 통보?</b>" },
    { img: "pn_1_table", tag: "토요일 저녁 · 본가", cap: "아빠는 또 TV를 끄고 앉아 계셨다. 3년 전보다 흰머리가 늘었다.<br>이번엔 식탁 위에 <b>통장 한 권</b>까지." },
    { img: "pn_2_pension", tag: "아버지", who: "아버지", cap: "\"이번 달부터 <b>국민연금</b>이 나온다.<br>엄마 것까지 하면, 우리 둘 사는 데는 이제 돈 괜찮다.\"" },
    { img: "pn_3_mom", tag: "어머니", who: "어머니", cap: "\"이제까지 <b>군말 없이 주느라 힘들었지?</b>\"<br>엄마가 내 손을 잡았다. 3년 동안 한 번도 안 한 말이었다." },
    { img: "pn_4_book", tag: "아버지", who: "아버지", unlock: `💰 현금 +${pen}만 원`, cap: `"네가 보낸 돈, 조금씩 떼어 모아 뒀다. 얼마 안 된다."<br>통장에 찍힌 숫자는 <b>${pen}만 원</b>이었다.` },
    { img: "pn_5_bus", tag: "그날 밤 · 버스", ledger: ledgerPension(n), cap: `"앞으로는 용돈으로 <b>${allow}만 원</b>만 보내. 그건 받을란다."<br>부양은 끝났고, <b>효도는 남았다.</b>` },
  ] };
}

export function buildStory(key, n0, opt = {}) {
  const n = { ...DEFAULT_NUMS, ...(n0 || {}) };
  const short = !!opt.short;
  const st = key === "prologue" ? prologue(n) : key === "bonga" ? bonga(n, short) : key === "pension" ? pension(n, short) : null;
  if (!st) return null;
  const g = n.gender === "F" ? "F" : "M";
  st.key = key; st.short = short && key !== "prologue";
  for (const c of st.cuts) if (c.img) { c.src = imgPath(c.img, g); c.alt = ALT[c.img] || ""; }
  return st;
}
