// 미니게임(cs11) "후배 첨삭 검수술": 컨설팅 끝 단계 뒤, 후배 컨설턴트를 키우는 동안 나온다(12-19).
// 자소서 한 항목에 후배가 단 첨삭 코멘트 여섯 개를 하나씩 보고 '잘 짚음'·'헛짚음' 도장을 찍는다.
// 도장을 다 찍으면 후배가 놓친 문장 하나(코멘트가 안 붙은 문장 가운데 진짜 고칠 문장)를 종이에서 톡. 자소서는 두 장.
// 판정 기준: 두괄식과 소제목 · 사실과 숫자 · 한 항목 한 이야기 · 지원동기는 내 고민으로 · AI 티 상투어 걷어내기 · 꾸미지 않은 그대로.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

// 자소서 8장. s: 문장 8개 / c: 후배 코멘트 6개 [문장 번호, 코멘트, 1 잘 짚음·0 헛짚음, 이유] (문장 순서대로) / m: 후배가 놓친 문장 [문장 번호, 이유]
// 약속: 고칠 문장은 '잘 짚은 코멘트가 붙은 문장'과 '놓친 문장 하나'뿐이다. 코멘트가 안 붙은 나머지 문장은 멀쩡하다.
const SHEETS = [
  {
    ttl: "지원동기 · 식품 회사 마케팅",
    s: [
      "귀사는 70년 전통을 지닌 국내 최고의 식품 기업입니다.",
      "저는 대학 축제에서 컵과일 320개를 이틀 만에 다 판 적이 있습니다.",
      "첫날은 40개에 그쳤지만, 살 사람을 운동 동아리로 좁히자 둘째 날 280개가 나갔습니다.",
      "누가 사는지부터 정하면 같은 물건도 다르게 팔린다는 것을 그때 배웠습니다.",
      "또한 교환학생 시절 다양한 문화를 접하며 글로벌 감각도 키웠습니다.",
      "급변하는 시대의 흐름 속에서 창의적인 인재로 거듭나고자 합니다.",
      "그래서 1인 가구를 겨냥한 귀사의 소용량 간편식에 이 경험을 쓰고 싶습니다.",
      "입사 후 귀사의 발전에 크게 이바지하겠습니다.",
    ],
    c: [
      [0, "회사 칭찬 말고 본인 이야기로 여세요.", 1, "회사 칭찬으로 여는 지원동기는 인사팀이 믿지 않아요. 내 이유가 먼저예요."],
      [0, "첫 문장을 명언 인용구로 바꿔 보세요.", 0, "인용구로 열면 내 이야기가 더 늦어져요. 첫 문장은 내 이유예요."],
      [1, "숫자는 딱딱해요. 빼고 부드럽게 쓰세요.", 0, "숫자가 사실을 믿게 해요. 빼면 막연한 자랑이 돼요."],
      [4, "이야기가 둘이에요. 하나만 남기세요.", 1, "한 항목에는 한 가지 이야기. 축제 판매 하나로 충분해요."],
      [6, "문장이 짧아요. 분량을 더 늘리세요.", 0, "내 경험과 회사를 잇는 핵심 문장이에요. 길이는 문제가 아니에요."],
      [7, "무엇으로 도울지 구체적으로 쓰세요.", 1, "회사가 궁금한 건 앞으로 줄 이익이에요. '크게 이바지'엔 정보가 없어요."],
    ],
    m: [5, "누구나 쓸 수 있는 AI 티 상투어예요. 본인 말로 바꿔야 해요."],
  },
  {
    ttl: "가장 큰 성과 · 식자재 회사 영업",
    s: [
      "[휴면 거래처 12곳 중 9곳을 석 달 만에 되살리다]",
      "인턴 때 거래가 끊긴 12곳을 석 달 동안 매주 찾아가, 9곳과 거래를 다시 텄습니다.",
      "제가 일한 곳은 식당에 채소를 대는 식자재 유통사였습니다.",
      "처음에는 정말 많은 어려움이 있었지만 포기하지 않았습니다.",
      "끊긴 이유를 물으니 7곳이 '배송 시간이 들쭉날쭉해서'라고 답해, 도착을 오전 8시로 묶었습니다.",
      "또 대학 시절에는 학생회 총무로 예산을 관리했습니다.",
      "그 결과 매출이 크게 늘어 좋은 평가를 받았습니다.",
      "이를 통해 소통의 중요성을 깊이 깨닫는 뜻깊은 계기가 되었습니다.",
    ],
    c: [
      [0, "소제목은 군더더기예요. 빼세요.", 0, "소제목은 주제를 한눈에 보여 줘요. 인사팀은 서류를 오래 보지 않아요."],
      [1, "결론은 아껴 두고 맨 뒤에 쓰세요.", 0, "결론이 먼저 나와야 끝까지 읽혀요. 두괄식이 맞아요."],
      [3, "어떤 어려움인지 한 가지를 사실로.", 1, "'많은 어려움'엔 정보가 없어요. 무슨 일이 있었는지 하나만 쓰면 돼요."],
      [5, "성과와 다른 이야기예요. 빼세요.", 1, "한 항목에는 한 가지 이야기. 거래처 이야기만 남겨요."],
      [7, "AI 티가 나요. 본인 말로 바꾸세요.", 1, "'뜻깊은 계기'는 누구 글에나 붙는 상투어예요."],
      [7, "더 화려한 표현으로 마무리하세요.", 0, "꾸밀수록 AI 티가 더 나요. 배운 것 하나를 담백하게 써요."],
    ],
    m: [6, "얼마나 늘었는지 숫자가 없어요. '크게'는 성과가 아니에요."],
  },
  {
    ttl: "협업 경험 · 제조 회사 인사",
    s: [
      "'혼자 가면 빨리 가고 함께 가면 멀리 간다'는 말이 있습니다.",
      "동아리 신입 교육을 5명이 나눠 맡아, 한 학기 탈퇴자를 14명에서 3명으로 줄였습니다.",
      "문제는 신입이 첫 달에 아는 사람이 없어 모임에 안 나오는 것이었습니다.",
      "저는 팀원들과 적극적으로 소통하며 시너지를 창출했습니다.",
      "신입 한 명에 선배 한 명을 짝지어, 며칠 안에 선배가 먼저 연락하게 했습니다.",
      "저는 짝 명단과 연락 여부를 표로 만들어 매주 빈칸을 확인했습니다.",
      "한편 저는 영어 시험 점수를 200점 올린 끈기도 갖추고 있습니다.",
      "앞으로도 끊임없이 배우고 성장하는 인재가 되겠습니다.",
    ],
    c: [
      [0, "인용구 말고 결론부터 쓰세요.", 1, "명언으로 열면 내 이야기가 늦어져요. 첫 문장은 한 일과 결과예요."],
      [1, "자랑처럼 보여요. 더 겸손하게 쓰세요.", 0, "있었던 사실을 그대로 쓴 문장이에요. 낮출 이유가 없어요."],
      [3, "'소통·시너지' 말고 한 일을 쓰세요.", 1, "무엇을 했는지 하나도 안 보이는 상투어예요."],
      [4, "'며칠'은 '몇 일'로 고쳐야 맞아요.", 0, "'며칠'이 맞는 표기예요. 멀쩡한 곳을 고치면 첨삭이 통째로 의심받아요."],
      [7, "다짐 말고 회사에 줄 도움을 쓰세요.", 1, "'성장하는 인재'는 다짐뿐이에요. 회사는 받을 이익이 궁금해요."],
      [7, "사자성어를 넣어 힘 있게 끝내세요.", 0, "꾸밈을 더하면 더 상투적이에요. 줄 도움을 담백하게 써요."],
    ],
    m: [6, "협업 항목에 영어 점수 이야기가 끼어들었어요. 한 항목에는 한 가지 이야기."],
  },
  {
    ttl: "본인의 강점 · 중견 제조사 재무",
    s: [
      "저는 1남 1녀 중 장녀로 태어나 화목한 가정에서 자랐습니다.",
      "제 강점은 숫자가 맞을 때까지 끝까지 대조하는 꼼꼼함입니다.",
      "회계 사무소 아르바이트에서 영수증 1,840장을 장부와 한 장씩 맞춰 봤습니다.",
      "저는 매사에 최선을 다하는 자세로 업무에 임했습니다.",
      "금액이 다른 23건을 찾았고, 그중 이중 지급 2건 46만 원을 돌려받았습니다.",
      "이처럼 저는 무엇이든 완벽하게 해내는 사람입니다.",
      "뿐만 아니라 리더십과 창의성 또한 겸비하고 있습니다.",
      "이러한 경험을 바탕으로 귀사의 무궁한 발전에 이바지하겠습니다.",
    ],
    c: [
      [2, "숫자가 너무 자세해요. '많은 영수증'으로.", 0, "'1,840장'이 꼼꼼함의 증거예요. 지우면 근거가 사라져요."],
      [3, "상투어예요. 실제로 한 일을 쓰세요.", 1, "'매사에 최선'은 누구나 쓰는 말이에요. 사실이 있어야 해요."],
      [5, "과장이에요. 한 일만큼만 쓰세요.", 1, "'무엇이든 완벽하게'는 아무도 안 믿어요. 꾸미지 않은 그대로가 힘이 세요."],
      [6, "강점은 하나만 남기세요.", 1, "한 항목에는 한 가지 이야기. 꼼꼼함 하나로 끝까지 가요."],
      [6, "리더십 사례도 한 줄 더 넣으세요.", 0, "덧붙일수록 이야기가 흩어져요. 빼는 게 답이에요."],
      [7, "상투어예요. 줄 도움을 본인 말로.", 1, "'무궁한 발전'은 AI 티 나는 말이에요. 무엇을 맡아 도울지 써요."],
    ],
    m: [0, "결론 없는 성장 배경 서두예요. 강점이 첫 문장에 와야 해요."],
  },
  {
    ttl: "문제 해결 경험 · 가전 회사 구매",
    s: [
      "졸업 전시 자재 납기가 6일 밀렸을 때, 대체 업체를 찾아 개막일을 지켰습니다.",
      "전시 2주 전, 아크릴판 40장을 맡긴 업체가 기계 고장을 알려 왔습니다.",
      "저는 누구보다 뜨거운 열정으로 이 위기를 극복했습니다.",
      "근처 가공 업체 11곳에 전화해 3곳에서 견적을 받았습니다.",
      "이 과정에서 문제 해결 능력을 유감없이 발휘했습니다.",
      "값은 9% 비쌌지만 나흘 안에 되는 곳을 골랐고, 차액은 인쇄물을 줄여 메웠습니다.",
      "참고로 저는 교내 마라톤 대회를 완주한 경험도 있습니다.",
      "이 경험은 한층 더 성장할 수 있었던 소중한 시간이었습니다.",
    ],
    c: [
      [0, "첫 문장은 명언 인용으로 여세요.", 0, "첫 문장에 이미 결론이 있어요. 인용구를 넣으면 결론이 밀려요."],
      [3, "너무 건조해요. 감정을 길게 덧붙이세요.", 0, "짧고 사실만 담긴 문장이 가장 잘 읽혀요. 덧붙일 게 없어요."],
      [4, "능력 자랑 말고 한 일을 쓰세요.", 1, "'능력을 발휘했다'는 평가예요. 평가는 읽는 사람이 해요."],
      [6, "다른 이야기예요. 빼세요.", 1, "한 항목에는 한 가지 이야기. 납기 이야기만 남겨요."],
      [6, "마라톤 기록도 숫자로 넣으세요.", 0, "숫자를 넣어도 다른 이야기는 다른 이야기예요. 빼는 게 맞아요."],
      [7, "AI 티 나는 마무리예요. 본인 말로.", 1, "'성장할 수 있었던 소중한 시간'은 누구 글에나 붙어요."],
    ],
    m: [2, "'뜨거운 열정'은 꾸밈말이에요. 무엇을 했는지 그대로 써야 해요."],
  },
  {
    ttl: "도전 경험 · 유통 대기업 기획",
    s: [
      "도전이란 무엇일까 오랫동안 고민해 보았습니다.",
      "동네 상인회와 야시장을 열어, 목표 30명의 네 배 가까운 112명을 모았습니다.",
      "먼저 상인 18분을 한 집씩 찾아가 걱정거리를 받아 적었습니다.",
      "가장 많은 걱정은 '비가 오면 어떡하나'였고, 9분이 같은 말을 하셨습니다.",
      "그래서 저는 혁신적이고 차별화된 솔루션을 도출했습니다.",
      "지하 주차장을 예비 장소로 빌려 두었고, 당일 실제로 비가 와 그곳에서 열었습니다.",
      "이 모든 것은 저의 탁월한 기획력 덕분이었습니다.",
      "덧붙여 저는 컴퓨터 자격증 3개도 보유하고 있습니다.",
    ],
    c: [
      [0, "질문 말고 결론부터 쓰세요.", 1, "질문으로 여는 서두에는 결론이 없어요. 한 일과 결과가 먼저예요."],
      [1, "과장 같아요. 숫자를 낮춰 쓰세요.", 0, "사실인 숫자를 낮추면 거짓이 돼요. 있는 그대로 써요."],
      [3, "'어떡하나'는 맞춤법이 틀렸어요.", 0, "'어떡하나'가 맞는 표기예요. 멀쩡한 곳을 고치면 믿음을 잃어요."],
      [6, "'탁월한'을 '독보적인'으로 더 세게.", 0, "세게 쓴다고 믿기지 않아요. 평가는 읽는 사람 몫이에요."],
      [6, "자화자찬이에요. 평가는 빼고 사실만.", 1, "'탁월한 기획력'은 스스로 내린 평가예요. 꾸미지 않은 사실이 힘이 세요."],
      [7, "다른 이야기예요. 빼세요.", 1, "도전 항목에 자격증이 끼어들었어요. 한 항목에는 한 가지 이야기."],
    ],
    m: [4, "'혁신적이고 차별화된 솔루션'은 속이 빈 AI 티 표현이에요. 무엇을 했는지 써야 해요."],
  },
  {
    ttl: "실패 경험 · 패션 회사 MD",
    s: [
      "플리마켓에서 제가 고른 양말 200켤레 가운데 150켤레를 못 팔았습니다.",
      "제 취향인 화려한 무늬만 골랐고, 살 사람이 누구인지는 따져 보지 않았습니다.",
      "사실 실패라기보다는 성공을 위한 값진 과정이었다고 생각합니다.",
      "다음 장터 전에는 옆 가게 세 곳에서 잘 나가는 색과 값을 적어 왔습니다.",
      "그리고 무채색 위주로 120켤레만 들여왔습니다.",
      "그 결과 판매가 눈에 띄게 좋아졌습니다.",
      "이처럼 실패는 성공의 어머니라는 말을 온몸으로 체감했습니다.",
      "귀사는 업계를 선도하는 최고의 패션 기업이기에 꼭 입사하고 싶습니다.",
    ],
    c: [
      [0, "실패한 숫자는 숨기세요. 인상이 나빠요.", 0, "실패 문항은 실패를 그대로 써야 믿겨요. 숫자가 솔직함의 증거예요."],
      [3, "'세 곳'보다 '여러 곳'이 자연스러워요.", 0, "'세 곳'이 사실이에요. '여러'로 바꾸면 막연해져요."],
      [5, "얼마나 좋아졌는지 숫자로 쓰세요.", 1, "'눈에 띄게'는 숫자가 아니에요. 몇 켤레 중 몇 켤레인지 써야 해요."],
      [6, "속담을 하나 더 넣어 강조하세요.", 0, "인용을 늘릴수록 내 이야기가 줄어요. 배운 것 한 줄이면 돼요."],
      [6, "상투어예요. 배운 점을 본인 말로.", 1, "'실패는 성공의 어머니'는 누구나 쓰는 말이에요. 무엇을 바꿨는지 써요."],
      [7, "문항과 상관없는 회사 칭찬이에요. 빼세요.", 1, "실패 경험 항목에 회사 칭찬이 끼어들었어요. 한 항목에는 한 가지 이야기."],
    ],
    m: [2, "실패를 성공으로 포장했어요. 실패 문항은 꾸미지 않고 그대로 써야 해요."],
  },
  {
    ttl: "갈등 해결 경험 · 플랫폼 회사 PM",
    s: [
      "저는 평소 갈등을 좋아하지 않는 평화주의자입니다.",
      "예약 앱을 만들던 동아리에서 개발은 2주, 디자인은 4주를 주장해 회의가 세 번 깨졌습니다.",
      "저는 두 사람의 할 일 31개를 표 한 장에 적고, 서로 기다려야 하는 일 6개에 색을 칠했습니다.",
      "기다리는 일부터 하기로 순서를 바꾸자 금세 합의가 됐고, 일정은 3주로 맞춰졌습니다.",
      "결국 프로젝트는 성공적으로 마무리되었습니다.",
      "이처럼 원활한 커뮤니케이션으로 양측의 니즈를 조율하는 역량을 길렀습니다.",
      "또한 저는 봉사 동아리 회장으로 80시간 봉사한 경험도 있습니다.",
      "입사 후에도 일정이 부딪히면 할 일부터 한 장에 펼쳐 놓겠습니다.",
    ],
    c: [
      [0, "성격 소개 말고 결론부터 쓰세요.", 1, "성격 소개로 열면 결론이 없어요. 무슨 갈등을 어떻게 풀었는지가 먼저예요."],
      [1, "갈등은 감추세요. 사이좋았다고 쓰세요.", 0, "갈등 문항에서 갈등을 지우면 할 말이 없어요. 있었던 일 그대로 써요."],
      [3, "'금세'는 '금새'로 고쳐야 맞아요.", 0, "'금세'가 맞는 표기예요. 멀쩡한 곳을 고치면 첨삭이 통째로 의심받아요."],
      [5, "'커뮤니케이션·니즈' 말고 본인 말로.", 1, "외래어를 겹친 상투어예요. 표를 만들어 순서를 바꿨다고 쓰면 돼요."],
      [6, "다른 이야기예요. 하나만 남기세요.", 1, "갈등 항목에 봉사 이야기가 끼어들었어요. 한 항목에는 한 가지 이야기."],
      [6, "봉사 이야기를 더 자세히 쓰세요.", 0, "자세히 쓸수록 갈등 이야기가 묻혀요. 빼는 게 맞아요."],
    ],
    m: [4, "'성공적으로'는 결과가 아니에요. 언제 내놓았고 몇 명이 썼는지 써야 해요."],
  },
];

const CSS = `
.a6c11-w{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2a2540,#12152a 70%)}
.a6c11-pp{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:linear-gradient(#fffefb,#f2efe6);color:#2a2620;border-radius:12px;padding:8px 11px 18px;font-size:13.5px;line-height:1.72;text-align:left;box-shadow:0 4px 14px #0009}
.a6c11-tt{display:flex;align-items:baseline;justify-content:space-between;gap:8px;border-bottom:2px solid #2a262022;padding-bottom:3px;margin-bottom:5px}
.a6c11-tt b{font-size:13px;font-weight:900;color:#4a3d22}
.a6c11-tt span{flex:0 0 auto;font-size:12px;font-weight:800;color:#8a7a5a}
.a6c11-s{display:inline;padding:1px 1px;border-radius:4px;color:#2a2620!important;font-size:inherit;line-height:inherit;text-align:left;cursor:default;transition:background .15s}
.a6c11-s.cur{background:#ffe066b3!important}
.a6c11-n{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0 3px 0 0;border-radius:50%;background:#dfe4f5;color:#34406e;font-style:normal;font-weight:900;font-size:12px;line-height:1;vertical-align:1px}
.a6c11-n.cur{background:#f08c00;color:#fff;box-shadow:0 0 0 3px #f08c0044;animation:a6c11pu .7s ease-in-out infinite alternate}
.a6c11-n.t1{background:#1f9a5c;color:#fff}
.a6c11-n.t0{background:#a8a297;color:#fff;text-decoration:line-through}
@keyframes a6c11pu{to{transform:scale(1.18)}}
.a6c11-bd.pk .a6c11-s{cursor:pointer;text-decoration:underline dotted #b9a98a;text-underline-offset:3px}
.a6c11-bd .a6c11-s.x{background:#90a4ae4d!important;color:#857c6c!important;text-decoration:none}
.a6c11-bd .a6c11-s.hit{background:#ffcdd2!important;color:#b3261e!important;font-weight:800;text-decoration:none}
.a6c11-bd .a6c11-s.show{background:#ffe066!important;color:#b3261e!important;font-weight:800;text-decoration:none}
.a6c11-cm{flex:0 0 auto;min-height:116px;background:#0d1020;border:1.5px solid #2c3150;border-radius:12px;padding:6px 10px 8px;color:#c9cde6;text-align:left;transition:border-color .15s,background .15s}
.a6c11-cm.fd{min-height:0}
.a6c11-cm.ok{border-color:#3cbf7a;background:#0f1d1a}
.a6c11-cm.ng{border-color:#ff5a6a;background:#1f1118}
.a6c11-hd{display:flex;align-items:center;gap:8px;min-height:28px}
.a6c11-hd b{font-size:12px;font-weight:800;color:#ffe7a0;white-space:nowrap}
.a6c11-dt{display:flex;gap:4px}
.a6c11-dt i{width:9px;height:9px;border-radius:50%;background:#2c3150}
.a6c11-dt i.c{background:#f5c04e}
.a6c11-dt i.o{background:#3cbf7a}
.a6c11-dt i.x{background:#ff5a6a}
.a6c11-st{margin-left:auto;visibility:hidden;padding:1px 8px;border:2.5px solid currentColor;border-radius:7px;font-style:normal;font-weight:900;font-size:14px;letter-spacing:.04em;white-space:nowrap;transform:rotate(-7deg)}
.a6c11-st.on{visibility:visible;animation:a6c11st .22s cubic-bezier(.2,1.5,.4,1) both}
.a6c11-st.ok{color:#5fe0a0}
.a6c11-st.ng{color:#ff7a8a}
@keyframes a6c11st{from{transform:rotate(-7deg) scale(2.6);opacity:0}to{transform:rotate(-7deg) scale(1);opacity:1}}
.a6c11-q{margin:3px 0 0;font-size:14.5px;font-weight:800;line-height:1.38;color:#fff}
.a6c11-y{margin:4px 0 0;font-size:12.5px;line-height:1.42;color:#c9cde6}
.a6c11-y b{color:#ffe7a0;font-weight:800}
.a6c11-cm.ok .a6c11-y b{color:#8ff0bf}
.a6c11-cm.ng .a6c11-y b{color:#ffa8b0}
.mg-cs11 .mg-foot .a6c11-b{min-height:48px;padding:10px 6px;font-size:16px;font-weight:900;letter-spacing:.03em;border-width:2px!important}
.mg-cs11 .mg-foot .a6c11-b.ok{color:#8ff0bf!important;border-color:#2f9e6a!important;background:#12301f!important}
.mg-cs11 .mg-foot .a6c11-b.ng{color:#ffa8b0!important;border-color:#c0394a!important;background:#3a1620!important}
.mg-cs11 .mg-foot .a6c11-b:active{transform:translateY(2px)}
.mg-cs11 .mg-foot .a6c11-b:disabled{opacity:.35}
@media (max-height:680px){.a6c11-pp{font-size:13px;line-height:1.62}.a6c11-q{font-size:13.5px}.a6c11-cm{min-height:108px}}
@media (prefers-reduced-motion:reduce){.a6c11-n.cur,.a6c11-st.on{animation:none}}
`;

export const GAME = {
  key: "cs11", base: "cs", n: "후배 첨삭 검수술", desc: "후배가 단 첨삭 코멘트를 검수하고, 놓친 문장 하나를 짚어 줘요",
  how: ["후배가 자소서에 단 <b>첨삭 코멘트 여섯 개</b>를 하나씩 봐요. 노란 줄이 그 코멘트가 가리키는 문장이에요.", "제대로 짚었으면 <b>잘 짚음</b>, 엉뚱한 지적이면 <b>헛짚음</b> 도장을 쾅.", "다 찍으면 후배가 <b>놓친 문장 하나</b>를 종이에서 찾아 톡. 멀쩡한 문장을 누르면 감점이에요. 자소서는 두 장."],
  steps: () => [["📝", "코멘트 읽기"], ["💮", "도장 쾅"], ["👆", "놓친 문장 톡"]],
  css: CSS,
  run(host, ez, finish) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.cs11;
    const N = 2, ezf = 1 + (ez - 1) * 0.5, sheets = shuffle(SHEETS).slice(0, N);
    const F = frame(host, "cs11", "후배 첨삭 검수술", "", "", `<button class="mg-btn a6c11-b ok" data-v="1" disabled>잘 짚음</button><button class="mg-btn a6c11-b ng" data-v="0" disabled>헛짚음</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6c11-w"><div class="a6c11-pp"><div class="a6c11-tt"><b></b><span></span></div><div class="a6c11-bd"></div></div>
      <div class="a6c11-cm"><div class="a6c11-hd"><b></b><div class="a6c11-dt"></div><em class="a6c11-st"></em></div><p class="a6c11-q"></p><p class="a6c11-y"></p></div></div>`);
    const IN = F.stage.querySelector(".a6c11-w"), pp = IN.querySelector(".a6c11-pp"), ttB = IN.querySelector(".a6c11-tt b"), ttS = IN.querySelector(".a6c11-tt span"), bd = IN.querySelector(".a6c11-bd");
    const cm = IN.querySelector(".a6c11-cm"), hdB = IN.querySelector(".a6c11-hd b"), dt = IN.querySelector(".a6c11-dt"), st = IN.querySelector(".a6c11-st"), qEl = IN.querySelector(".a6c11-q"), yEl = IN.querySelector(".a6c11-y"), btns = [...F.foot.querySelectorAll("[data-v]")];
    let si = -1, S = null, R = null, ci = -1, tries = 0, phase = "wait", over = false, tm = null, sec = 1, sen = [], bdg = [], dots = []; const res = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (v) => btns.forEach((b) => (b.disabled = v));
    // 종이를 그 문장이 보이는 곳까지 올린다(e 가 없으면 맨 위로)
    const see = (e) => { const top = e ? Math.max(0, (e.offsetTop || 0) - 34) : 0; try { if (pp.scrollTo && !RM()) pp.scrollTo({ top, behavior: "smooth" }); else pp.scrollTop = top; } catch (er) { pp.scrollTop = top; } };
    const uncur = () => { sen.forEach((e) => e.classList.remove("cur")); bdg.forEach((e) => e.classList.remove("cur")); };

    // ── 자소서 한 장 펼치기 ──
    const nextSheet = () => {
      si++; if (si >= N) return end();
      S = sheets[si]; ci = -1; tries = 0; R = { ok: 0, spd: 0, wrong: [] };
      ttB.textContent = S.ttl; ttS.textContent = `${si + 1}/${N}장`;
      bd.className = "a6c11-bd";
      bd.innerHTML = S.s.map((t, i) => `<button class="a6c11-s" data-i="${i}">${S.c.map((c, k) => (c[0] === i ? `<i class="a6c11-n" data-k="${k}">${k + 1}</i>` : "")).join("")}${t}</button> `).join("");
      sen = [...bd.querySelectorAll(".a6c11-s")]; bdg = S.c.map((c, k) => bd.querySelector(`[data-k="${k}"]`));
      dt.innerHTML = S.c.map(() => "<i></i>").join(""); dots = [...dt.children];
      F.sc.textContent = `${si + 1}/${N}장`; pp.scrollTop = 0; SFX.whoosh();
      nextCm();
    };

    // ── 코멘트 하나씩: 도장 찍기 ──
    const nextCm = () => {
      ci++; if (ci >= S.c.length) return startFind();
      const c = S.c[ci]; uncur();
      sen[c[0]].classList.add("cur"); bdg[ci].classList.add("cur"); see(sen[c[0]]);
      cm.className = "a6c11-cm"; st.className = "a6c11-st"; st.textContent = "";
      hdB.textContent = `후배 코멘트 ${ci + 1}/${S.c.length}`; dots[ci].className = "c";
      qEl.textContent = `“${c[1]}”`; yEl.innerHTML = `노란 줄 문장에 단 코멘트예요. 제대로 짚었을까요?`;
      if (ci > 0) SFX.tok();
      phase = "stamp"; lock(false); sec = (ci === 0 ? 8 : 6) * ezf; tm = timer(sec, F.bar, () => stamp(-1));
      if (auto) later(() => stamp(auto === "good" ? c[2] : 1 - c[2]), 220);
    };
    // v: 1 잘 짚음 도장, 0 헛짚음 도장, -1 시간 초과
    const stamp = (v) => {
      if (phase !== "stamp") return; phase = "lock"; lock(true);
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      if (!host.isConnected) return;
      const c = S.c[ci], ok = v === c[2], kind = c[2] ? "잘 짚은" : "헛짚은";
      if (ok) { R.ok++; R.spd += clamp(left / sec, 0, 1); } else R.wrong.push({ k: ci, v });
      dots[ci].className = ok ? "o" : "x"; bdg[ci].classList.remove("cur"); bdg[ci].classList.add(c[2] ? "t1" : "t0");
      if (v >= 0) { st.textContent = v ? "잘 짚음" : "헛짚음"; st.className = "a6c11-st on " + (v ? "ok" : "ng"); SFX.stamp(); vib(20); }
      cm.classList.add(ok ? "ok" : "ng");
      yEl.innerHTML = ok ? `<b>정답!</b> ${c[3]}` : v < 0 ? `<b>시간 초과.</b> ${kind} 코멘트였어요. ${c[3]}` : `<b>${kind} 코멘트예요.</b> ${c[3]}`;
      if (ok) F.hit(cm, 1, "#5fe0a0"); else F.miss(cm);
      later(nextCm, auto ? 150 : ok ? 850 : 2000);
    };
    btns.forEach((b) => (b.onclick = () => stamp(+b.dataset.v)));

    // ── 후배가 놓친 문장 찾기: 두 번까지 짚을 수 있다 ──
    const startFind = () => {
      phase = "find"; tries = 0; lock(true); uncur(); bd.classList.add("pk"); see(null);
      cm.className = "a6c11-cm fd"; st.className = "a6c11-st"; st.textContent = "";
      hdB.textContent = "놓친 문장 찾기"; qEl.textContent = "후배가 놓친 문장을 짚어 주세요";
      yEl.innerHTML = `코멘트가 안 붙은 문장 가운데 <b>고칠 문장이 하나</b> 있어요. 종이에서 톡.`;
      SFX.snap(); sec = 11 * ezf; tm = timer(sec, F.bar, () => endFind(false, true));
      if (auto) later(() => {
        if (auto === "good") return tap(S.m[0]);
        const bad = S.s.map((t, i) => i).filter((i) => i !== S.m[0]);
        tap(bad[0]); later(() => tap(bad[1]), 120);
      }, 220);
    };
    const tap = (i) => {
      if (phase !== "find") return; const e = sen[i]; if (!e || e.classList.contains("x")) return;
      if (i === S.m[0]) return endFind(true, false);
      tries++; e.classList.add("x"); F.miss(e);
      F.msg(S.c.some((c) => c[0] === i) ? "후배가 이미 본 문장이에요. 감점" : "멀쩡한 문장이에요. 감점");
      if (tries >= 2) endFind(false, false);
    };
    bd.addEventListener("click", (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest(".a6c11-s") : null; if (b) tap(+b.dataset.i); });
    const endFind = (found, timeUp) => {
      if (phase !== "find") return; phase = "lock";
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      if (!host.isConnected) return;
      const e = sen[S.m[0]], mv = found ? (tries ? 0.4 : 1) : 0;
      bd.classList.remove("pk"); e.classList.add(found ? "hit" : "show"); see(e);
      cm.classList.add(found ? "ok" : "ng");
      qEl.textContent = found ? (tries ? "두 번 만에 찾았어요" : "바로 그 문장이에요!") : timeUp ? "시간 초과! 놓친 문장은 여기였어요" : "놓친 문장은 여기였어요";
      yEl.innerHTML = S.m[1];
      if (found) { F.hit(e, tries ? 1 : 2, "#ffd166"); SFX.stamp(); if (!tries && !RM()) F.burst(e, "#ffd166", 12); }
      else if (timeUp) F.miss(e);
      else { tone(400, 0.12, "triangle", 0.1, -120); vib(15); }
      res.push({ S, n: S.c.length, ok: R.ok, wrong: R.wrong, mv, found, spd: (R.spd + (found && !tries ? clamp(left / sec, 0, 1) : 0)) / (S.c.length + 1) });
      later(nextSheet, auto ? 150 : found ? 1700 : 2700);
    };

    const end = () => {
      phase = "end"; lock(true); F.bar.style.transform = "scaleX(0)";
      const avg = (f) => res.reduce((a, r) => a + f(r), 0) / Math.max(1, res.length);
      // 도장은 반반 찍기로도 절반은 맞으니, 1.5개까지는 점수를 주지 않는다. 도장 66% + 놓친 문장 34%, 속도는 12%까지만 깎는다
      const val = (r) => (0.66 * clamp((r.ok - 1.5) / (r.n - 1.5), 0, 1) + 0.34 * r.mv) * (0.88 + 0.12 * r.spd);
      const score = clamp(avg(val), 0, 1), okN = res.reduce((a, r) => a + r.ok, 0), tot = res.reduce((a, r) => a + r.n, 0), fN = res.filter((r) => r.found).length;
      const wr = []; res.forEach((r) => r.wrong.forEach((w) => wr.push({ r, w })));
      const extra = `<div><small>조로 원칙</small>두괄식 · 사실과 숫자 · 한 항목 한 이야기 · 내 고민으로 쓴 지원동기 · AI 티 걷어내기</div>`
        + wr.slice(0, 5).map(({ r, w }) => { const c = r.S.c[w.k]; return `<div><small>${r.S.ttl} · 코멘트 ${w.k + 1} · ${w.v < 0 ? "시간 초과" : (w.v ? "잘 짚음" : "헛짚음") + " 도장을 찍음"}</small>“${c[1]}”<br><em>→ ${c[2] ? "잘 짚은" : "헛짚은"} 코멘트. ${c[3]}</em></div>`; }).join("")
        + res.filter((r) => r.mv < 1).map((r) => `<div><small>${r.S.ttl} · 후배가 놓친 문장 · ${r.found ? "두 번 만에 찾음" : "못 찾음"}</small><s>${r.S.s[r.S.m[0]]}</s><br><em>→ ${r.S.m[1]}</em></div>`).join("");
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, `도장 <b>${okN}/${tot}</b>개 정확 · 놓친 문장 ${fN}/${N}개 짚음`, extra, [["코멘트 검수", tot ? okN / tot : 0], ["놓친 문장 짚기", avg((r) => r.mv)], ["검수 속도", avg((r) => r.spd)]]); }, 500);
    };
    later(nextSheet, 350);
  },
};
