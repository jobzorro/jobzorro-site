// 미니게임(cs7) "성과 숫자 캐기": 이직 의뢰인의 경력기술서에서 숫자 없는 문장을 찾아, 숫자가 나올 질문을 던진다(12-19).
// 조작: 숫자 없는 문장 톡 → 질문 셋 중 하나 톡. 맞는 질문이면 의뢰인이 숫자를 말하고 문장이 숫자 있는 문장으로 바뀐다.
// 이미 숫자가 있는 문장을 건드리면 감점. 문서 두 장, 한 장에 30~38초.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

// 문서 12장. s 의 글자열 = 이미 숫자가 있는 문장, 배열 = 숫자 없는 문장 [원문, [맞는 질문, 엉뚱한 질문, 엉뚱한 질문], 의뢰인 답, 고친 문장(숫자는 <b>)]
const DOCS = [
  { tag: "구매 5년 차", s: [
    ["협력사 단가 협상으로 원가 절감에 기여했습니다.", ["몇 곳과, 1년에 얼마 줄였죠?", "협상할 때 기분이 어땠죠?", "협력사 분들은 친절했나요?"], "14곳이요. 1년에 2억 줄었어요.", "협력사 <b>14곳</b>과 단가를 다시 정해 <b>연 2억 원</b>을 줄였습니다."],
    "신규 협력사 6곳을 찾아 납기를 12일에서 8일로 줄였습니다.",
    ["발주 절차를 손봐 업무 효율을 높였습니다.", ["한 건에 며칠이 줄었죠?", "그 절차가 싫었나요?", "팀장님이 칭찬하셨나요?"], "5일 걸리던 게 2일이 됐어요.", "발주 한 건 처리 기간을 <b>5일에서 2일</b>로 줄였습니다."],
    ["재고 관리에 힘써 비용을 아꼈습니다.", ["재고 금액이 얼마 줄었죠?", "창고는 넓었나요?", "재고 관리가 적성이었나요?"], "8억에서 5억으로 줄었어요.", "쌓아 두는 재고 금액을 <b>8억에서 5억 원</b>으로 줄였습니다."],
  ] },
  { tag: "영업 7년 차", s: [
    "담당 거래처 42곳, 연 매출 38억 원을 맡았습니다.",
    ["신규 거래처를 꾸준히 늘려 매출 성장에 기여했습니다.", ["새 거래처 몇 곳에 얼마죠?", "거래처 사장님과 친했나요?", "영업이 체질이라 느꼈나요?"], "2년 동안 11곳, 매출 9억이요.", "2년간 신규 거래처 <b>11곳</b>을 열어 매출 <b>9억 원</b>을 더했습니다."],
    ["떠난 고객사를 다시 찾아가 관계를 회복했습니다.", ["몇 곳이 다시 주문했죠?", "찾아갈 때 떨렸나요?", "어떤 선물을 들고 갔죠?"], "7곳 중 4곳이 다시 주문했어요.", "거래가 끊긴 고객사 <b>7곳 중 4곳</b>의 주문을 되살렸습니다."],
    "미수금 회수 기간을 평균 60일에서 35일로 줄였습니다.",
  ] },
  { tag: "마케팅 4년 차", s: [
    ["SNS 채널을 운영하며 브랜드 인지도를 높였습니다.", ["팔로워가 몇 명 늘었죠?", "어떤 게시물이 예뻤죠?", "SNS 하는 게 즐거웠나요?"], "8천 명에서 3만 명이 됐어요.", "SNS 팔로워를 1년 만에 <b>8천 명에서 3만 명</b>으로 늘렸습니다."],
    "광고비 월 2,000만 원을 맡아 운영했습니다.",
    ["광고 문구를 여러 번 고쳐 효율을 개선했습니다.", ["클릭률이 몇 %가 됐죠?", "영감은 어디서 얻었죠?", "문구 쓰는 게 재밌었나요?"], "1.2%에서 2.1%로 올랐어요.", "광고 문구를 바꿔 가며 클릭률을 <b>1.2%에서 2.1%</b>로 올렸습니다."],
    ["신제품 출시 행사를 성공적으로 마쳤습니다.", ["몇 명 왔고 얼마 팔렸죠?", "행사 날 날씨는 좋았나요?", "행사장이 마음에 들었나요?"], "3일간 4,200명 오고 6천만 원 팔렸어요.", "출시 행사에 3일간 <b>4,200명</b>을 모아 <b>6,000만 원</b>을 팔았습니다."],
    "뉴스레터 구독자 1만 5천 명에게 매주 소식을 보냈습니다.",
  ] },
  { tag: "재무 6년 차", s: [
    ["결산 절차를 정비해 마감을 앞당겼습니다.", ["마감이 며칠 빨라졌죠?", "결산 때 많이 힘들었나요?", "원래 숫자를 좋아했나요?"], "영업일 10일에서 6일로요.", "월 결산 마감을 <b>영업일 10일에서 6일</b>로 앞당겼습니다."],
    "법인카드 사용 내역 월 1,800건을 검토했습니다.",
    ["자금 운용을 꼼꼼히 챙겨 이자 수익을 늘렸습니다.", ["이자가 1년에 얼마 늘었죠?", "은행 담당자와 친했나요?", "꼼꼼함은 타고났나요?"], "1년에 1억 2천만 원 늘었어요.", "남는 자금을 굴려 이자 수익을 <b>연 1억 2,000만 원</b> 늘렸습니다."],
    "외부 감사 지적 사항을 5건에서 0건으로 줄였습니다.",
  ] },
  { tag: "인사 5년 차", s: [
    ["채용 절차를 다듬어 인재 확보에 기여했습니다.", ["채용 기간이 며칠 줄었죠?", "면접 볼 때 긴장됐나요?", "기억에 남는 지원자는요?"], "45일 걸리던 게 28일이 됐어요.", "한 명 뽑는 데 걸리는 기간을 <b>45일에서 28일</b>로 줄였습니다."],
    ["신입 사원 교육을 맡아 적응을 도왔습니다.", ["1년 안 퇴사율이 몇 %죠?", "교육 장소는 어디였죠?", "가르치는 게 보람찼나요?"], "18%에서 7%로 내려갔어요.", "신입 교육을 새로 짜 1년 안 퇴사율을 <b>18%에서 7%</b>로 낮췄습니다."],
    "연 2회 평가 대상 320명의 일정을 운영했습니다.",
    ["복리후생 제도를 손봐 직원 만족도를 높였습니다.", ["만족도가 몇 점이 됐죠?", "어떤 복지가 부러웠죠?", "직원들이 고마워했나요?"], "5점 만점에 3.1점에서 4.0점이요.", "복리후생 만족도를 5점 만점에 <b>3.1점에서 4.0점</b>으로 올렸습니다."],
  ] },
  { tag: "경영기획 8년 차", s: [
    "사업부 4곳의 연간 예산 620억 원을 짰습니다.",
    ["경영 회의 자료를 개선해 의사결정을 도왔습니다.", ["만드는 시간이 얼마 줄었죠?", "회의실 분위기는 어땠죠?", "발표할 때 떨렸나요?"], "주 12시간에서 4시간으로요.", "경영 회의 자료 작성 시간을 <b>주 12시간에서 4시간</b>으로 줄였습니다."],
    ["적자 사업을 정리해 수익성 개선에 기여했습니다.", ["몇 개 정리해 얼마 줄였죠?", "정리할 때 마음 아팠나요?", "그 사업은 누가 시작했죠?"], "3개 정리해서 손실이 연 15억 줄었어요.", "적자 사업 <b>3개</b>를 정리해 영업 손실을 <b>연 15억 원</b> 줄였습니다."],
    ["신사업 검토를 맡아 성장에 힘을 보탰습니다.", ["몇 건 봐서 몇 건 승인됐죠?", "신사업이 재미있었나요?", "아이디어는 언제 떠올랐죠?"], "9건 검토해서 2건이 승인됐어요.", "신사업 <b>9건</b>을 검토해 <b>2건</b>의 투자 승인을 받았습니다."],
    "월간 실적 보고 주기를 10일에서 5일로 당겼습니다.",
  ] },
  { tag: "MD 6년 차", s: [
    ["상품 구성을 바꿔 매출 향상에 기여했습니다.", ["월 매출이 얼마 올랐죠?", "어떤 상품이 제일 좋았죠?", "상품 고를 때 설렜나요?"], "월 3억에서 4억 5천으로요.", "담당 품목 월 매출을 <b>3억에서 4억 5,000만 원</b>으로 올렸습니다."],
    "담당 상품 1,200개, 협력사 85곳을 관리했습니다.",
    ["기획전을 여러 차례 열어 좋은 반응을 얻었습니다.", ["몇 번 열어 얼마 팔았죠?", "반응이 좋아 뿌듯했나요?", "기획전 이름은 누가 지었죠?"], "1년에 24번, 한 번에 7천만 원쯤요.", "기획전을 <b>연 24번</b> 열어 한 번에 평균 <b>7,000만 원</b>을 팔았습니다."],
    "반품률을 6.5%에서 4.1%로 낮췄습니다.",
  ] },
  { tag: "PM 7년 차", s: [
    ["서비스 개편 프로젝트를 이끌어 일정 안에 마쳤습니다.", ["몇 명과 몇 달 했죠?", "회식은 자주 했나요?", "이끄는 자리가 부담됐나요?"], "12명이랑 5개월 했어요.", "<b>12명</b> 규모 서비스 개편을 <b>5개월</b> 일정 안에 마쳤습니다."],
    ["결제 화면을 고쳐 사용자 불편을 줄였습니다.", ["중간 이탈이 몇 %가 됐죠?", "화면은 무슨 색이었죠?", "불만을 듣고 속상했나요?"], "31%에서 19%로 내려갔어요.", "결제 단계를 줄여 중간 이탈률을 <b>31%에서 19%</b>로 낮췄습니다."],
    "출시 뒤 석 달 동안 오류 신고 140건을 처리했습니다.",
    ["고객 문의를 분석해 기능 개선에 반영했습니다.", ["문의가 한 달 몇 건 줄었죠?", "문의 읽기가 지루했나요?", "제일 웃긴 문의는 뭐였죠?"], "월 900건에서 520건으로요.", "기능을 고쳐 고객 문의를 <b>월 900건에서 520건</b>으로 줄였습니다."],
  ] },
  { tag: "생산관리 9년 차", s: [
    "생산 라인 3개, 작업자 64명의 일정을 맡았습니다.",
    ["공정을 개선해 불량을 줄이는 데 기여했습니다.", ["불량률이 몇 %가 됐죠?", "불량이 나오면 화났나요?", "공장은 집에서 멀었나요?"], "2.4%에서 0.9%로요.", "검사 순서를 앞당겨 불량률을 <b>2.4%에서 0.9%</b>로 낮췄습니다."],
    ["설비 점검을 꾸준히 해 가동률을 높였습니다.", ["가동률이 몇 %까지 갔죠?", "설비 이름을 다 외웠나요?", "점검이 귀찮진 않았나요?"], "82%에서 91%까지요.", "주간 점검표를 만들어 설비 가동률을 <b>82%에서 91%</b>로 올렸습니다."],
    ["납기 관리에 힘써 고객 신뢰를 얻었습니다.", ["납기를 지킨 비율은요?", "고객이 고맙다고 했나요?", "납기 날엔 잠을 설쳤나요?"], "88%에서 97%가 됐어요.", "주 단위 생산 계획으로 납기 준수율을 <b>88%에서 97%</b>로 올렸습니다."],
    "월 생산량 15만 개 계획을 세웠습니다.",
  ] },
  { tag: "물류 4년 차", s: [
    ["배송 경로를 다시 짜 비용 절감에 기여했습니다.", ["운송비가 월 얼마 줄었죠?", "운전은 직접 했나요?", "지도 보는 걸 좋아하나요?"], "월 1,500만 원 줄었어요.", "배송 경로를 다시 묶어 운송비를 <b>월 1,500만 원</b> 줄였습니다."],
    "하루 출고 3,000건을 처리하는 창고를 맡았습니다.",
    ["오배송을 줄이려 노력해 고객 불만을 낮췄습니다.", ["오배송이 월 몇 건 됐죠?", "불만 전화가 무서웠나요?", "택배 상자는 무거웠나요?"], "월 120건에서 35건으로요.", "출고 전 확인을 넣어 오배송을 <b>월 120건에서 35건</b>으로 줄였습니다."],
    "재고 실사 정확도를 96%에서 99.5%로 올렸습니다.",
  ] },
  { tag: "해외영업 6년 차", s: [
    ["해외 전시회에 참가해 바이어를 발굴했습니다.", ["몇 번 나가 몇 건 계약했죠?", "어느 나라 음식이 맛있었죠?", "비행기는 오래 탔나요?"], "전시회 5번 나가서 8건 계약했어요.", "해외 전시회 <b>5번</b>에 나가 신규 계약 <b>8건</b>을 따냈습니다."],
    "동남아 3개국 대리점 9곳을 맡았습니다.",
    ["수출 물량을 꾸준히 키워 실적에 기여했습니다.", ["수출액이 얼마가 됐죠?", "영어는 어디서 배웠죠?", "출장이 즐거웠나요?"], "연 20억에서 34억이 됐어요.", "담당 지역 수출액을 <b>연 20억에서 34억 원</b>으로 키웠습니다."],
    ["가격 조건을 다시 협의해 이익을 지켰습니다.", ["이익률을 얼마나 지켰죠?", "협의 때 언성을 높였나요?", "바이어 인상은 어땠죠?"], "환율이 뛰었는데 이익률 3%p를 지켰어요.", "환율이 뛴 해에 가격을 다시 협의해 이익률 <b>3%p</b>를 지켰습니다."],
  ] },
  { tag: "품질관리 5년 차", s: [
    "협력사 22곳을 분기마다 심사했습니다.",
    ["고객 불만을 분석해 재발을 막는 데 기여했습니다.", ["불만 접수가 몇 건 됐죠?", "불만 고객이 미웠나요?", "분석은 누구한테 배웠죠?"], "분기 46건에서 17건으로요.", "잦은 불만 원인을 고쳐 접수를 <b>분기 46건에서 17건</b>으로 줄였습니다."],
    ["검사 기준을 정비해 출하 품질을 높였습니다.", ["출하 뒤 반품률이 몇 %죠?", "기준 문서는 두꺼웠나요?", "검사가 적성에 맞았나요?"], "반품률 1.8%에서 0.6%로요.", "검사 기준을 고쳐 출하 뒤 반품률을 <b>1.8%에서 0.6%</b>로 낮췄습니다."],
    "인증 심사 2건을 지적 없이 통과했습니다.",
  ] },
];
const OFF = ["음… 그건 잘 기억이 안 나는데요.", "그게 경력기술서에 들어가나요?", "어… 그냥 그랬어요.", "글쎄요, 그걸 물으실 줄은 몰랐어요."];
const CLIENT = ["c037", "c045", "c077", "c039", "c033"]; // 의뢰인 그림(3x2 표정 시트). 없으면 이모지
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };

const CSS = `
.a6c7-in{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2a2540,#12152a 70%);overflow:hidden}
.a6c7-pp{position:relative;flex:1 1 auto;min-height:0;overflow:auto;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:12px;padding:7px 8px 8px;box-shadow:0 4px 14px #0009}
.a6c7-ttl{display:flex;align-items:center;gap:6px;padding:0 2px 5px;margin-bottom:2px;border-bottom:2px solid #1d1d22}
.a6c7-ttl b{flex:1;min-width:0;font-size:13.5px;font-weight:900}
.a6c7-ttl em{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:8px;padding:2px 8px;white-space:nowrap}
.a6c7-ls{display:flex;flex-direction:column;gap:3px}
.mg .a6c7-s{position:relative;display:block;width:100%;min-height:44px;text-align:left;padding:6px 8px;border-radius:9px;border-bottom:1px dashed #c9c2b0;background:none;color:#2a2620;font-size:13px;font-weight:700;line-height:1.38;word-break:keep-all;animation:a6c7in .3s ease-out backwards}
.mg .a6c7-s:active{background:#f3ecd6}
.mg .a6c7-s.sel{background:#fff1b8;box-shadow:inset 0 0 0 2px #e0a030;border-bottom-color:transparent}
.mg .a6c7-s.ok{background:linear-gradient(#fff8dc,#ffeaa6);box-shadow:inset 0 0 0 1.5px #e0a030;border-bottom-color:transparent;animation:a6c7pop .35s ease-out}
.mg .a6c7-s.ok b{font-weight:900;color:#7a3f00;background:linear-gradient(transparent 56%,#ffc93c 56%);border-radius:2px;padding:0 1px}
.mg .a6c7-s.ng{background:#ffe3e6;color:#8a3040;border-bottom-color:transparent}
.mg .a6c7-s.ms{background:#fff0f0;box-shadow:inset 0 0 0 1.5px #e0312f;border-bottom-color:transparent}
.mg .a6c7-s i{display:inline-block;font-style:normal;font-size:12px;font-weight:900;line-height:1.4;color:#fff;background:#e0312f;border-radius:6px;padding:0 6px;margin-left:5px;white-space:nowrap}
.mg .a6c7-s.ok i{background:#1f9a5c}
.a6c7-pp.fin .a6c7-s.ok{animation:a6c7glow .55s ease-out backwards}
@keyframes a6c7in{from{transform:translateY(10px);opacity:0}}
@keyframes a6c7pop{0%{transform:scale(.96)}60%{transform:scale(1.03)}100%{transform:none}}
@keyframes a6c7glow{0%{filter:brightness(1.5);transform:scale(.97)}60%{transform:scale(1.02)}100%{filter:none;transform:none}}
.a6c7-st{position:absolute;right:10px;top:30px;width:64px;height:64px;border-radius:50%;border:4px double #e0312f;color:#e0312f;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:900;font-size:14px;line-height:1.15;background:#fffdf6e6;box-shadow:0 4px 10px #0005;transform:rotate(-14deg);pointer-events:none;animation:a6c7st .45s cubic-bezier(.3,1.6,.5,1) both}
@keyframes a6c7st{0%{transform:scale(2.6) rotate(-40deg);opacity:0}100%{transform:scale(1) rotate(-14deg);opacity:1}}
.a6c7-cl{flex:0 0 auto;display:flex;align-items:center;gap:8px;min-height:62px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:5px 9px;font-size:12.5px;color:#c9cde6;line-height:1.38}
.a6c7-av{flex:0 0 auto;width:34px;height:44px;border-radius:8px;background:#3a3048 0 0/300% 346.15% no-repeat;display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1}
.a6c7-cl p{flex:1;min-width:0;margin:0;word-break:keep-all}
.a6c7-cl p small{display:block;font-size:12px;font-weight:700;color:#9ea3c0}
.a6c7-cl p b{color:#fff;font-size:13.5px}
.a6c7-cl.ok{border-color:#e0a030}.a6c7-cl.ok p b{color:#ffe066}
.a6c7-cl.ng{border-color:#ff5a6a}
.a6c7-qs{flex:0 0 auto;display:flex;flex-direction:column;gap:5px;min-height:142px}
.a6c7-qs.off{display:none}
.a6c7-hint{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;border:1.5px dashed #4a5280;border-radius:12px;padding:8px;font-size:13px;font-weight:800;line-height:1.4;color:#c9cde6;word-break:keep-all}
.a6c7-hint b{color:#ffe066}
.mg .a6c7-q{flex:1 1 0;min-width:0;min-height:44px;display:flex;align-items:center;text-align:left;padding:6px 11px;border-radius:11px;background:linear-gradient(#fbfaf6,#ece8de);color:#22252f;font-size:13.5px;font-weight:800;line-height:1.3;word-break:keep-all;box-shadow:0 3px 0 #b9b2a2,0 4px 10px #0007;animation:a6c7in .22s ease-out backwards}
.mg .a6c7-q:nth-child(2){animation-delay:.05s}.mg .a6c7-q:nth-child(3){animation-delay:.1s}
.mg .a6c7-q:active{transform:translateY(2px)}
.mg .a6c7-q.ng{background:linear-gradient(#ffb0b8,#ff7f8c);color:#3a0008;opacity:.6;box-shadow:none;text-decoration:line-through}
@media (max-height:700px){.a6c7-qs{flex-direction:row;min-height:66px}.mg .a6c7-q{justify-content:center;text-align:center;font-size:12.5px;padding:5px 6px}.mg .a6c7-s{font-size:12.5px;padding:5px 7px}}
@media (prefers-reduced-motion:reduce){.mg .a6c7-s,.mg .a6c7-q,.a6c7-st,.a6c7-pp.fin .a6c7-s.ok{animation:none}}
`;

export const GAME = {
  key: "cs7", base: "cs", n: "성과 숫자 캐기", desc: "이직 의뢰인의 경력기술서에서 숫자 없는 문장을 찾아, 숫자가 나올 질문을 던져요",
  how: ["이직 의뢰인의 <b>경력기술서</b>가 나와요. <b>숫자가 없는 문장</b>을 찾아 톡.", "그 문장에 던질 <b>질문</b>을 셋 중에서 골라요. 맞으면 의뢰인이 숫자를 말해요.", "이미 숫자가 있는 문장을 건드리면 감점. 문서는 두 장이에요."],
  steps: () => [["📄", "숫자 없는 문장 톡"], ["❓", "맞는 질문 고르기"], ["🔢", "숫자로 고쳐 쓰기"]],
  css: CSS,
  run(host, ez, finish) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.cs7;
    const N = 2, ezf = 1 + (ez - 1) * 0.5, docs = shuffle(DOCS).slice(0, N), who = shuffle(CLIENT);
    const F = frame(host, "cs7", "성과 숫자 캐기");
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6c7-in"><div class="a6c7-pp"><div class="a6c7-ttl"><b></b><em></em></div><div class="a6c7-ls"></div></div>
      <div class="a6c7-cl"><div class="a6c7-av"></div><p></p></div><div class="a6c7-qs"></div></div>`);
    const IN = F.stage.querySelector(".a6c7-in"), pp = IN.querySelector(".a6c7-pp"), ttlB = IN.querySelector(".a6c7-ttl b"), ttlE = IN.querySelector(".a6c7-ttl em"), ls = IN.querySelector(".a6c7-ls");
    const cl = IN.querySelector(".a6c7-cl"), av = IN.querySelector(".a6c7-av"), sayP = cl.querySelector("p"), qs = IN.querySelector(".a6c7-qs");
    let di = -1, D = null, phase = "wait", over = false, tm = null, sec = 1; const res = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const setAv = (id) => { const im = new Image(); im.onload = () => { if (!host.isConnected) return; av.textContent = ""; av.style.backgroundImage = `url("${im.src}")`; }; im.onerror = () => { av.style.backgroundImage = "none"; av.textContent = "🧑‍💼"; }; im.src = "img/body/" + id + ".webp"; };
    const say = (h, cls = "", ex = "neutral") => { cl.className = "a6c7-cl " + cls; sayP.innerHTML = `<small>이직 의뢰인 ${di + 1}/${N} · ${D.tag}</small>${h}`; av.style.backgroundPosition = exPos(ex); };
    const badge = () => { ttlE.textContent = `숫자 ${D.got}/${D.nv}`; };
    const hint = (h) => { qs.className = "a6c7-qs"; qs.innerHTML = `<div class="a6c7-hint"><span>${h}</span></div>`; };
    const showQs = (i) => { const s = D.s[i]; qs.className = "a6c7-qs"; qs.innerHTML = s.ord.map((k) => `<button class="a6c7-q${s.bad.includes(k) ? " ng" : ""}" data-q="${k}">${s.q[k]}</button>`).join(""); };
    const next = () => {
      di++; if (di >= N) return end();
      const src = docs[di];
      D = { tag: src.tag, sel: -1, got: 0, touch: 0, s: src.s.map((x) => (typeof x === "string" ? { t: x, v: false, st: "" } : { t: x[0], q: x[1], a: x[2], f: x[3], v: true, st: "", bad: [], ord: shuffle([0, 1, 2]), val: 0 })) };
      D.nv = D.s.filter((s) => s.v).length; phase = "deal";
      setAv(who[di % who.length]); pp.classList.remove("fin"); pp.scrollTop = 0; pp.querySelectorAll(".a6c7-st").forEach((e) => e.remove());
      ttlB.textContent = `경력기술서 · ${D.tag}`; badge();
      ls.innerHTML = D.s.map((s, i) => `<button class="a6c7-s" data-i="${i}" style="animation-delay:${i * 0.09}s"><span>${s.t}</span></button>`).join("");
      say(di ? "제 경력기술서도 봐 주세요. 뭐가 약한가요?" : "제 경력기술서예요. 어디가 약한가요?");
      hint("👆 <b>숫자가 없는 문장</b>을 찾아 톡");
      F.sc.textContent = `${di + 1}/${N}장`; F.bar.style.transform = "scaleX(1)"; SFX.whoosh();
      later(() => { phase = "play"; sec = (14 + 8 * D.nv) * ezf; tm = timer(sec, F.bar, () => close(true)); if (auto) autoRun(); }, 350 + D.s.length * 90);
    };
    // 문장 톡: 숫자 있는 문장이면 감점(한 문장에 한 번), 숫자 없는 문장이면 질문 셋을 연다
    const tapSen = (i) => {
      if (phase !== "play") return; const s = D.s[i], el = ls.children[i]; if (!s || !el || s.st) return;
      if (!s.v) { s.st = "ng"; D.touch++; el.style.animationDelay = "0s"; el.classList.add("ng"); el.insertAdjacentHTML("beforeend", "<i>숫자 있음</i>"); F.miss(el); say("그 문장엔 이미 숫자가 있는데요?", "ng", "surprised"); return; }
      if (D.sel === i) return;
      if (D.sel >= 0) ls.children[D.sel].classList.remove("sel");
      D.sel = i; el.style.animationDelay = "0s"; el.classList.add("sel"); SFX.tok(); showQs(i); say("그 일요? 편하게 물어보세요.");
    };
    // 질문 톡: k 0 이 맞는 질문. 틀린 질문은 지워지고 다시 고를 수 있다(점수는 1 → 0.5 → 0.2)
    const tapQ = (k) => {
      if (phase !== "play" || D.sel < 0) return; const i = D.sel, s = D.s[i], el = ls.children[i], b = qs.querySelector(`[data-q="${k}"]`); if (s.bad.includes(k)) return;
      if (k !== 0) { s.bad.push(k); if (b) b.classList.add("ng"); F.miss(b || el); say(`"${pick(OFF)}"<br>숫자가 나올 질문이 아니었어요.`, "ng", "sad"); return; }
      s.st = "ok"; s.val = [1, 0.5, 0.2][s.bad.length] || 0.2; D.sel = -1; D.got++;
      el.classList.remove("sel"); el.classList.add("ok"); el.innerHTML = `<span>${s.f}</span><i>✓</i>`;
      F.hit(el, 1, "#ffd166"); say(`<b>"${s.a}"</b>`, "ok", "smile"); badge();
      if (D.got >= D.nv) return close(false);
      hint("👆 숫자 없는 문장이 <b>더</b> 있어요");
    };
    ls.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) tapSen(+b.dataset.i); };
    qs.onclick = (e) => { const b = e.target.closest("[data-q]"); if (b) tapQ(+b.dataset.q); };
    // 문서 한 장 끝: 다 캤거나(timeUp 아님) 시간이 다 됐거나
    const close = (timeUp) => {
      if (phase !== "play") return; phase = "lock";
      const left = tm ? tm.left() : 0; if (tm) tm.stop();
      if (!host.isConnected) return; // 그만하기로 창이 닫힌 뒤
      const spd = timeUp ? 0 : clamp(left / sec, 0, 1), mean = D.s.reduce((a, s) => a + (s.v ? s.val : 0), 0) / Math.max(1, D.nv), v = clamp(mean - 0.15 * D.touch, 0, 1);
      res.push({ v, val: v * (0.9 + 0.1 * spd), spd, s: D.s });
      if (D.sel >= 0) ls.children[D.sel].classList.remove("sel"); D.sel = -1;
      if (timeUp) {
        D.s.forEach((s, i) => { if (s.v && !s.st) { const el = ls.children[i]; el.style.animationDelay = "0s"; el.classList.add("ms"); el.insertAdjacentHTML("beforeend", "<i>숫자 없음</i>"); } });
        hint(`⏰ 시간 초과 · 숫자 ${D.got}/${D.nv}곳`); F.miss(null); say("아직 숫자 없는 문장이 남았어요…", "ng", "sad");
      } else {
        qs.className = "a6c7-qs off"; qs.innerHTML = ""; pp.classList.add("fin");
        [...ls.children].forEach((el, i) => { if (D.s[i].st === "ok") el.style.animationDelay = i * 0.12 + "s"; });
        pp.insertAdjacentHTML("beforeend", `<div class="a6c7-st">숫자<br>완성</div>`);
        later(() => { SFX.stamp(); vib(30); if (!RM()) F.burst(pp, "#ffd166", 14); }, 200);
        say("<b>숫자가 들어가니 다른 사람 경력 같아요!</b>", "ok", "smile");
      }
      later(next, auto ? 400 : timeUp ? 2100 : 2500);
    };
    // 시험용 자동 진행: good 은 다 캐고, 그 밖은 숫자 있는 문장을 건드리고 엉뚱한 질문을 고른 뒤 그 장을 끝낸다
    const autoRun = () => {
      if (auto === "good") { const step = () => { if (phase !== "play") return; const i = D.s.findIndex((s) => s.v && !s.st); if (i < 0) return; tapSen(i); later(() => { tapQ(0); later(step, 180); }, 180); }; later(step, 250); return; }
      later(() => { if (phase !== "play") return; tapSen(D.s.findIndex((s) => !s.v)); tapSen(D.s.findIndex((s) => s.v)); later(() => { tapQ(1); later(() => close(true), 180); }, 180); }, 250);
    };
    const end = () => {
      phase = "end"; F.bar.style.transform = "scaleX(0)";
      const all = res.flatMap((r) => r.s), vs = all.filter((s) => s.v), ns = all.filter((s) => !s.v), nv = Math.max(1, vs.length);
      const got = vs.filter((s) => s.st === "ok").length, first = vs.filter((s) => s.val === 1).length, touch = ns.filter((s) => s.st === "ng").length;
      const score = clamp(res.reduce((a, r) => a + r.val, 0) / Math.max(1, res.length), 0, 1), strip = (h) => h.replace(/<[^>]+>/g, "");
      const extra = [...vs.filter((s) => s.val < 1).map((s) => `<div>${s.t}<br>${s.bad.length ? `<s>${s.q[s.bad[0]]}</s> ` : ""}<em>${s.q[0]}</em><small>${s.st === "ok" ? "엉뚱한 질문을 먼저 골랐어요" : "시간 안에 못 캤어요"} · ${strip(s.f)}</small></div>`), ...ns.filter((s) => s.st === "ng").map((s) => `<div><s>${s.t}</s><small>이미 숫자가 있는 문장이에요. 건드리면 감점!</small></div>`)].slice(0, 4).join("");
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, `숫자 캔 문장 <b>${got}/${vs.length}</b>개 · 한 번에 맞힌 질문 ${first}개`, extra, [["숫자 캐기", got / nv], ["맞는 질문 고르기", first / nv], ["멀쩡한 문장 지키기", 1 - touch / Math.max(1, ns.length)]]); }, 500);
    };
    later(next, 350);
    void tone; void rint;
  },
};
