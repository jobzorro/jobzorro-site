// 미니게임(webnovel4) "작가님 떡밥이요": 웹소설 긴 작품의 완결을 앞둔 달에 붙는 사건 판(12-19 미니게임 페이즈 7번. 규칙 engine/mg_phase.js).
// 기억 + 끼우기. 떡밥 카드 여섯 장이 5초 보였다가 뒤집힌다(번호와 무늬만 남는다) → 완결 원고가 한 문단씩 올라오고, 문단의 빈칸에 들어갈 카드를 눌러 끼운다.
// 문단은 다섯 개(여섯 장 중 한 장은 안 쓴다). 문단마다 제한 시간. 맞으면 독자 댓글 "N화의 그 장면이 여기서!", 틀리면 "설정 붕괴 아닌가요?".
// '노트 다시 보기'는 한 판에 한 번(1.5초 다시 보임, 그동안 문단 시간은 멈춘다, 점수 −0.05).
// opts.ctx: { g: 웹소설 엔진 장르 키(hyun·rofan·murim·fan·regress … 없으면 아무 벌), title: 작품 제목(없으면 벌마다 지어 둔 제목) }
// opts.ctx.n = 이번이 몇 번째 판(12-20 고수 판). 카드 뒷면 번호는 자리 번호다(자리가 바뀌면 번호도 그 자리 것으로 바뀐다)
//   다섯 번째 판부터: [대사] 여는 댓글이 고수 판 말로 · [패] 안 쓰는 한 장이 쓰는 카드와 무늬가 같은 '닮은 떡밥' · [규칙] 뒤집은 뒤 두 장이 자리를 바꾼다(보이게 움직인다)
//   열 번째 판부터: 위에 더해 [규칙] 자리 바꿈이 두 번 · 보는 시간 5 → 4초 · 문단 시간 6.5 → 5.5초 · [대사] 여는 댓글이 한 번 더 바뀐다
// 시험 자동 조작 window.__mgdbg.webnovel4: "good" 다 맞힘 · "bad" 다 틀림 · "half" 번갈아 · "peek" 노트 한 번 보고 다 맞힘 · "idle" 안 누름(시간 초과)
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, SFX, tone, vib, pick, shuffle, clamp, RM } from "../mg.js";

// 떡밥 벌: it = [이모지, 떡밥 이름, [문단 두 벌]]. 문단의 □ 가 빈칸(뒤에 조사가 붙지 않게 쓴다). 한 벌 안에서는 문단 하나에 맞는 떡밥이 하나뿐이어야 한다.
const SETS = {
  fan: { tt: ["퇴사한 용사는 조용히 살고 싶다", "마탑 막내의 칼퇴 일지"], it: [
    ["🗝️", "낡은 열쇠", ["봉인된 문 앞에서 그가 품을 뒤졌다. 꺼낸 것은 □. 녹슨 자물쇠가 딸깍, 풀렸다.", "아무도 열지 못한 탑의 문이었다. 그에게는 □ 하나가 있었다. 구멍에 딱 맞았다."]],
    ["✉️", "스승의 반쪽 편지", ["찢어진 종이 두 장이 맞붙었다. □. 끊겼던 마지막 문장이 이어졌다.", "“제자야, 끝까지 읽어라.” 그는 그제야 □ 뒷면을 펼쳤다."]],
    ["🪦", "이름 없는 무덤", ["언덕 위 비석에는 글자가 없었다. □. 거기 묻힌 사람이 첫 번째 용사였다.", "그는 꽃을 내려놓았다. 늘 지나치기만 하던 □ 앞이었다."]],
    ["✋", "왼손의 흉터", ["장갑을 벗자 모두가 숨을 삼켰다. □. 왕가의 낙인과 같은 모양이었다.", "검을 쥔 손이 떨렸다. 어릴 적 불길이 남긴 것, □. 그 자리가 다시 뜨거워졌다."]],
    ["🪶", "말하는 까마귀", ["창가에 검은 날개가 내려앉았다. □. “늦었군, 꼬마.” 죽은 형의 목소리였다.", "“북쪽으로 가라.” 처음 길을 알려 준 □. 깃털을 벗자 대마법사가 서 있었다."]],
    ["🧭", "멈춘 나침반", ["바늘이 처음으로 떨렸다. 내내 한자리만 가리키던 □. 그 끝에 마왕성이 있었다.", "“고장 난 게 아니었어.” 그는 □ 뚜껑을 열었다. 바늘은 북쪽이 아니라 용을 가리켰다."]],
    ["🌙", "붉은 달의 예언", ["하늘이 핏빛으로 물들었다. 노파가 읊던 □. 오늘 밤이 그날이었다.", "“달이 피를 흘리면 왕이 바뀐다.” 아무도 믿지 않던 □. 성벽 위에서 종이 울렸다."]],
    ["💍", "금 간 반지", ["그녀가 손을 내밀었다. 손가락에는 □. 그가 잃어버린 반쪽 보석이 박혀 있었다.", "용의 불길에도 녹지 않았다. 어머니가 끼워 준 □. 금 사이로 빛이 새어 나왔다."]],
  ] },
  hyun: { tt: ["김 대리는 두 번 출근한다", "회귀한 신입은 칼퇴한다"], it: [
    ["📱", "옛날 폴더폰", ["서랍 속에서 진동이 울렸다. 10년 전에 묻어 둔 □. 화면에 뜬 발신자는 그 자신이었다.", "그는 배터리를 갈아 끼웠다. □ 화면이 켜졌다. 지운 줄 알았던 문자가 남아 있었다."]],
    ["🎫", "구겨진 복권", ["당첨 번호가 화면에 떴다. 그는 지갑에서 □ 한 장을 꺼냈다. 여섯 숫자가 다 맞았다.", "버리려다 만 종이였다. □. 오늘이 바로 그 추첨일이었다."]],
    ["📛", "부장의 사원증", ["출입문이 삑, 열렸다. 그의 손에는 □. 퇴사한 줄 알았던 사람의 것이었다.", "목줄에는 낯익은 이름이 있었다. 주차장에서 주운 □. 그 주인이 모든 일의 시작이었다."]],
    ["⌚", "거꾸로 도는 시계", ["초침이 멈췄다. 손목 위의 □. 처음으로 앞으로 가기 시작했다.", "“이제 돌아갈 일은 없어.” 그는 □ 끈을 풀어 책상에 내려놓았다."]],
    ["🪴", "창가의 화분", ["사무실 창가에서 싹이 올라왔다. 3년째 물도 안 준 □. 능력은 거기서 자라고 있었다.", "그는 흙을 파냈다. □ 바닥에 작은 상자가 묻혀 있었다. 입사 첫날의 그가 넣어 둔 것이었다."]],
    ["📕", "빨간 주식 수첩", ["그는 페이지를 넘겼다. 미래의 종목이 적힌 □. 마지막 장은 비어 있었다.", "“이제 이건 필요 없어.” 그는 종목 이름이 빼곡한 □ 표지를 덮었다."]],
    ["🚪", "13층 비상구", ["엘리베이터에는 없는 층이었다. □. 문을 열자 10년 전의 사무실이 있었다.", "계단을 올랐다. 12층 다음은 늘 14층이었다. 오늘은 달랐다. □. 초록 불이 켜져 있었다."]],
    ["☕", "식은 믹스커피", ["책상 위에 종이컵이 놓여 있었다. □. 매일 아침 그걸 타 준 사람을 이제야 알았다.", "그는 한 모금 마셨다. 달고 미지근한 □. 첫 출근 날의 맛이었다."]],
  ] },
  rofan: { tt: ["악녀는 정시 퇴근합니다", "북부 대공의 계약 비서"], it: [
    ["🌹", "시들지 않는 장미", ["유리관 속 꽃잎이 처음으로 떨어졌다. □. 저주가 풀렸다는 뜻이었다.", "정원 한가운데, 한겨울에도 붉던 □. 그 아래에 어머니의 일기가 묻혀 있었다."]],
    ["📜", "계약서 뒷장", ["그녀는 종이를 뒤집었다. 아무도 읽지 않은 □. “1년 뒤에도 곁에 있어 주시오.”", "서명란 아래 작은 글씨가 있었다. □. 대공은 처음부터 끝낼 생각이 없었다."]],
    ["🪞", "금 간 손거울", ["비친 얼굴은 그녀가 아니었다. 유모가 쥐여 준 □. 진짜 영애가 웃고 있었다.", "“이제 돌려줄게.” 그녀는 □ 유리를 닦았다. 금이 스르르 사라졌다."]],
    ["🧤", "한 짝뿐인 장갑", ["무도회장 계단에 누군가 서 있었다. 그의 손에는 □. 3년 전 그 밤, 그녀가 떨어뜨린 것이었다.", "서랍을 열자 나머지 한 짝이 있었다. □. 가면 속 남자는 그였다."]],
    ["🫖", "독이 든 찻잔", ["황후의 손이 멈췄다. 은수저가 검게 변했다. □. 이번에는 그녀가 먼저 알아챘다.", "“차 향이 바뀌었군요.” 지난 생에 그녀를 쓰러뜨린 □. 이번에는 마시지 않았다."]],
    ["🐈", "은빛 고양이", ["털 뭉치가 사람의 말을 했다. 창가에서 졸기만 하던 □. “이제야 부르는구나, 계약자.”", "작은 발자국을 따라가자 숨은 문이 나왔다. 길을 안내한 것은 □. 꼬리가 두 갈래였다."]],
    ["🗡️", "어머니의 단검", ["드레스 자락에서 날이 빛났다. □. 손잡이의 문장은 황실의 것이었다.", "“위험할 땐 이걸 뽑으렴.” 그 말을 이제 이해했다. □. 날이 저주를 갈랐다."]],
    ["🎼", "끊긴 자장가", ["그가 낮게 흥얼거렸다. 그녀가 끝을 모르던 □. 마지막 소절을 아는 사람은 한 명뿐이었다.", "오르골이 돌았다. 어릴 적 듣던 □. 이번에는 끝까지 흘러나왔다."]],
  ] },
  murim: { tt: ["천하제일 야근검", "점소이는 오늘도 참는다"], it: [
    ["📖", "찢어진 비급", ["마지막 장이 품에서 나왔다. □. 빠진 초식 하나가 거기 있었다.", "그는 종이를 불빛에 비췄다. 사부가 앞쪽만 남긴 □. 숨은 글자가 떠올랐다."]],
    ["🍶", "사부의 술병", ["무덤 앞에 한 잔을 따랐다. 평생 못 비우게 하던 □. 바닥에 구결이 새겨져 있었다.", "“다 마시면 알게 된다.” 그는 □ 마개를 뽑았다. 술이 아니라 영약이었다."]],
    ["⚔️", "녹슨 철검", ["명검이 부러졌다. 그가 등에서 뽑은 것은 □. 녹이 벗겨지며 검명이 드러났다.", "대장장이가 웃었다. “이걸 여태 들고 다녔나.” 장터에서 헐값에 산 □. 천하제일검이었다."]],
    ["🎋", "대숲의 발자국", ["눈 위에는 자국이 없었다. 딱 한 곳만 빼고. □. 그날 밤 흉수는 한 발을 절었다.", "그는 무릎을 꿇고 흙을 쓸었다. 십 년이 지나도 남은 □. 보폭이 사형의 것이었다."]],
    ["🪬", "반쪽 옥패", ["두 조각이 맞물렸다. 어머니가 목에 걸어 준 □. 맹주의 것과 한 쌍이었다.", "객잔 주인이 품에서 뭔가를 꺼냈다. □. “나머지 반은 네가 가졌지.”"]],
    ["👁️", "점소이의 눈빛", ["술을 나르던 손이 멈췄다. □. 그는 처음부터 고수였다.", "“손님, 검은 내려놓으시죠.” 늘 웃던 얼굴이 식었다. □. 살기가 객잔을 덮었다."]],
    ["🩸", "검은 피", ["“언제부터 이랬소?” 소매에 묻은 것은 □. 독은 이미 심맥까지 갔다.", "그가 기침을 했다. 손바닥에 번진 것은 □. 그때 맞은 독침이 이제야 돌았다."]],
    ["🔔", "울리지 않는 종", ["산문에 걸린 지 백 년. □. 그가 장문인 자리에 오르자 저절로 울었다.", "쇳소리가 온 산에 퍼졌다. 아무리 쳐도 조용하던 □. 마교가 왔다는 신호였다."]],
  ] },
  rom: { tt: ["옆자리 대리님의 비밀", "이혼은 3화에서 하겠습니다"], it: [
    ["☂️", "빌려준 우산", ["비가 왔다. 문 앞에 누가 서 있었다. 손에는 □. “3년 만에 돌려주러 왔어요.”", "현관 구석에 아직 있었다. 처음 만난 날 건넨 □. 손잡이에 이름표가 붙어 있었다."]],
    ["🎟️", "영화표 두 장", ["지갑 안쪽에서 종이가 나왔다. 날짜가 지난 □. 그날 그는 극장 앞에서 세 시간을 기다렸다.", "“이번엔 같이 봐요.” 그가 내민 것은 □. 그때 못 본 바로 그 영화였다."]],
    ["📷", "지워진 사진", ["휴대폰을 바꾸다가 찾았다. 복구 폴더에 남은 □. 둘 다 웃고 있었다.", "“이걸 왜 지웠어요?” 화면에는 □. 뒤에 찍힌 사람이 지금의 팀장이었다."]],
    ["🎧", "한쪽 이어폰", ["버스 맨 뒷자리. 그가 말없이 건넨 것은 □. 그때 그 노래가 흘러나왔다.", "서랍 속에 한 짝만 남아 있었다. □. 나머지는 그 사람 가방에 있었다."]],
    ["🧣", "뜨다 만 목도리", ["상자 맨 아래에 털실이 있었다. 반만 완성된 □. 올겨울에는 끝까지 뜨기로 했다.", "그가 목에 두른 것은 코가 빠진 □. “버린 줄 알았는데.” “이걸 어떻게 버려요.”"]],
    ["🍅", "옥상의 방울토마토", ["빨간 열매가 처음 열렸다. 둘이 심어 놓고 잊은 □. 물을 준 사람이 따로 있었다.", "“매일 올라왔어요.” 그는 □ 화분 옆에 앉아 있었다."]],
    ["📝", "냉장고의 쪽지", ["자석 아래 종이가 한 장 늘었다. □. “오늘도 밥은 먹고 다녀요.” 글씨체가 낯익었다.", "이사 가는 날, 그는 마지막으로 뗐다. □. 뒷면에 답장이 적혀 있었다."]],
    ["🔢", "현관 비밀번호", ["삑, 삑, 삑, 삑. 문이 열렸다. 아직 안 바꾼 □. 네 자리는 그의 생일이었다.", "“왜 안 바꿨어요?” “바꾸면 못 올까 봐.” 3년째 그대로인 □. 그는 오늘도 눌렀다."]],
  ] },
  thr: { tt: ["13층에는 아무도 없다", "마지막 목격자는 고양이"], it: [
    ["🕰️", "멈춘 벽시계", ["9시 17분. □. 그 시각에 집에 있던 사람은 한 명뿐이었다.", "형사가 유리 덮개를 열었다. 사건 날부터 안 가던 □. 바늘 뒤에 메모리 카드가 있었다."]],
    ["🧥", "단추 하나", ["그의 코트에는 한 자리가 비어 있었다. 현장에 떨어져 있던 □. 실 색깔까지 같았다.", "증거 봉투에서 나온 것은 □. “이거, 선생님 코트에서 떨어진 거죠?”"]],
    ["📞", "3초짜리 부재중", ["통화 기록을 다시 봤다. 새벽 2시의 □. 건 사람은 피해자가 아니라 범인이었다.", "“그날 왜 걸었어요?” 기록에 남은 □. 그는 끊은 게 아니라, 끊긴 거였다."]],
    ["🚪", "잠기지 않은 뒷문", ["모두 현관만 봤다. □. 범인은 들어온 게 아니라 안 나간 거였다.", "CCTV에 아무도 안 찍힌 이유가 있었다. 처음부터 열려 있던 □. 손잡이에는 지문이 없었다."]],
    ["🐕", "짖지 않은 개", ["그 밤 마당은 조용했다. □. 범인은 그 집 식구였다.", "“낯선 사람이면 온 동네가 깼겠죠.” 형사가 가리킨 것은 □. 꼬리를 흔들고 있었다."]],
    ["🧾", "편의점 영수증", ["알리바이가 무너졌다. 주머니에서 나온 □. 찍힌 시각이 11분 어긋났다.", "쓰레기통 맨 아래에 구겨져 있었다. □. 우유 두 개. 혼자 산다던 집이었다."]],
    ["🖼️", "기울어진 액자", ["그는 벽 앞에 섰다. 늘 삐딱하던 □. 뒤에 금고가 있었다.", "“누가 이걸 바로 걸었지?” 처음부터 비뚤던 □. 어젯밤 누군가 만졌다."]],
    ["👟", "왼쪽 신발", ["강가에서 한 짝이 올라왔다. □. 끈이 바깥으로 묶여 있었다. 왼손잡이였다.", "신발장에는 오른쪽만 있었다. 사라진 □. 범인의 차 트렁크에서 나왔다."]],
  ] },
};
// 웹소설 엔진 장르 키(engine/jobs/webnovel.js GENRES) + 1탄 게임 키(reg·rof·mur) → 떡밥 벌
const GMAP = { fan: "fan", game: "fan", hyun: "hyun", regress: "hyun", hunter: "hyun", apoc: "hyun", sports: "hyun", reg: "hyun", rofan: "rofan", sageuk: "rofan", rof: "rofan", murim: "murim", althis: "murim", mur: "murim", romance: "rom", bl: "rom", gl: "rom", heal: "rom", thriller: "thr", horror: "thr", sf: "thr" };
const EPS = [1, 2, 3, 4, 5, 7, 8, 9, 11, 12, 14, 17];
// 독자 댓글(닉네임은 지어낸 말 조합). {ep} = 그 떡밥을 뿌린 화
const NICK_A = ["새벽", "정주행", "출근길", "밤샘", "떡밥수집", "첫화부터", "졸린", "주말", "성실한", "완결기원"];
const NICK_B = ["독자", "감자", "고양이", "만두", "라떼", "두부", "호떡", "판다"];
const C_OPEN = ["완결이라니… 떡밥은 다 거두시는 거죠?", "작가님, 저 초반 떡밥 다 기억해요", "완결 화 기다리며 1화부터 다시 읽는 중"];
const C_OK = ["{ep}화의 그 장면이 여기서!", "와… {ep}화 떡밥이 여기서 풀리네", "소름. {ep}화 그게 이거였어", "작가님 다 계획이 있었구나", "{ep}화부터 다시 읽고 올게요"];
const C_NG = ["설정 붕괴 아닌가요?", "어… 이게 왜 여기서 나와요?", "제가 뭘 놓쳤나요? 갑자기요?", "작가님 초반 화 다시 읽고 오세요ㅠ", "이건 다른 장면 떡밥 같은데…"];
const C_NO = ["여기 빈칸 아닌가요?", "문장이 중간에 끊겼어요 작가님", "뭔가 빠진 것 같은데… 오타죠?"];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const N = 5, SHOW = 5, LIM = 6.5, PEEK = 1500, PEEK_COST = 0.05;
const PRO = { at: [5, 10], show2: 4, lim2: 5.5, swap: [1, 2] }; // 12-20 고수 판
const C_PRO = [["작가님 이번엔 떡밥이 닮은 게 있던데요?", "카드 자리 바뀌는 거 저만 봤나요", "정주행 세 번째인데 이번 화는 진짜 긴장돼요"], ["이 작가님 떡밥은 두 번 꼬아요. 집중!", "완결 화는 원래 자리부터 헷갈리게 하죠", "1화부터 메모하면서 읽었어요. 덤벼요"]];
// 닮은 떡밥: 같은 무늬, 다른 이름(떡밥 이름 → 닮은 이름. 없으면 이름 앞에 '가짜')
const TWIN = { "낡은 열쇠": "녹슨 열쇠고리", "스승의 반쪽 편지": "빈 편지 봉투", "이름 없는 무덤": "새로 판 무덤", "왼손의 흉터": "오른손의 굳은살", "말하는 까마귀": "떨어진 깃털", "멈춘 나침반": "새 나침반", "붉은 달의 예언": "흰 달의 노래", "금 간 반지": "새로 산 반지",
  "옛날 폴더폰": "새 폴더폰", "구겨진 복권": "찢어진 영수증", "부장의 사원증": "신입 사원증", "거꾸로 도는 시계": "멈춘 손목시계", "창가의 화분": "말라 버린 화분", "빨간 주식 수첩": "파란 가계부", "13층 비상구": "12층 비상구", "식은 믹스커피": "식은 아메리카노",
  "시들지 않는 장미": "시든 장미", "계약서 뒷장": "계약서 앞장", "금 간 손거울": "새 손거울", "한 짝뿐인 장갑": "새 장갑 한 켤레", "독이 든 찻잔": "빈 찻잔", "은빛 고양이": "검은 고양이", "어머니의 단검": "아버지의 단검", "끊긴 자장가": "새 자장가",
  "찢어진 비급": "새로 쓴 비급", "사부의 술병": "빈 술병", "녹슨 철검": "새로 벼린 철검", "대숲의 발자국": "대숲의 바람 소리", "반쪽 옥패": "깨진 옥패", "점소이의 눈빛": "주인의 눈빛", "검은 피": "붉은 피", "울리지 않는 종": "깨진 종",
  "빌려준 우산": "잃어버린 우산", "영화표 두 장": "버스표 두 장", "지워진 사진": "새로 찍은 사진", "한쪽 이어폰": "새 이어폰", "뜨다 만 목도리": "새로 산 목도리", "옥상의 방울토마토": "마트 방울토마토", "냉장고의 쪽지": "책상의 쪽지", "현관 비밀번호": "바뀐 비밀번호",
  "멈춘 벽시계": "새 벽시계", "단추 하나": "떨어진 실밥", "3초짜리 부재중": "스팸 문자", "잠기지 않은 뒷문": "잠긴 현관문", "짖지 않은 개": "짖는 개", "편의점 영수증": "카드 명세서", "기울어진 액자": "새 액자", "왼쪽 신발": "오른쪽 신발" };

const CSS = `
.a6wn4{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2c2a3e,#12141f 70%);overflow:auto}
.a6wn4-ms{position:relative;flex:1 0 auto;min-height:132px;display:flex;flex-direction:column;background:linear-gradient(#fffdf6,#f3eee0);color:#25221c;border-radius:12px;padding:8px 12px 10px 20px;box-shadow:0 4px 14px #0009;overflow:hidden}
.a6wn4-ms:before{content:"";position:absolute;left:11px;top:0;bottom:0;width:1px;background:#eab0aa}
.a6wn4-hd{flex:0 0 auto;display:flex;align-items:baseline;gap:6px;border-bottom:1px dashed #cfc6ae;padding-bottom:5px;margin-bottom:4px}
.a6wn4-hd b{flex:1;min-width:0;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#5a5040}
.a6wn4-hd span{flex:0 0 auto;font-size:11.5px;font-weight:800;color:#9a8f76}
.a6wn4-pg{flex:1 0 auto;display:flex;align-items:center}
.a6wn4-pg p{margin:0;font-size:15px;line-height:1.8;font-weight:600;word-break:keep-all;animation:a6wn4up .35s ease-out both}
.a6wn4-pg p.tip{font-size:13.5px;line-height:1.6;color:#6d6453;font-weight:700}
.a6wn4-bl{display:inline-block;min-width:5.4em;text-align:center;text-decoration:none;border-bottom:2px dashed #b3261e;color:#b3261e;font-weight:900;padding:0 4px;line-height:1.4;animation:a6wn4bk 1s steps(2) infinite}
.a6wn4-bl.ok{border-bottom:2px solid #1f9a5c;color:#147a46;background:#dff7e8;border-radius:5px 5px 0 0;animation:none}
.a6wn4-bl.ng{border-bottom:2px solid #d2303c;color:#b3261e;background:#ffe1e4;border-radius:5px 5px 0 0;animation:none}
.a6wn4-cm{flex:0 0 auto;display:flex;align-items:center;gap:8px;min-height:46px;background:#0d1020;border:1px solid #2c3150;border-radius:12px;padding:5px 10px;color:#e6e8f5}
.a6wn4-cm i{flex:0 0 auto;font-style:normal;font-size:18px}
.a6wn4-cm div{flex:1;min-width:0}
.a6wn4-cm small{display:block;font-size:10.5px;font-weight:800;color:#9aa0c0}
.a6wn4-cm b{display:block;font-size:13px;line-height:1.3;word-break:keep-all}
.a6wn4-cm.ok{border-color:#3cbf7a}.a6wn4-cm.ng{border-color:#ff5a6a}
.a6wn4-cm.pop div{animation:a6wn4up .25s ease-out both}
.a6wn4-cd{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.a6wn4-cd button{position:relative;height:78px;min-width:0;margin:0;padding:0;border:0!important;border-radius:10px;overflow:hidden;color:#2a2620!important;background:repeating-linear-gradient(45deg,#2f3766 0 7px,#3a4384 7px 14px)!important;box-shadow:0 3px 0 #1b2040,0 4px 10px #0007;opacity:1!important}
.a6wn4-cd button:active{transform:translateY(2px)}
.a6wn4-cd button.up{background:linear-gradient(#fffdf7,#f1ecdf)!important;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007}
.a6wn4-cd button.fl{animation:a6wn4fl .28s ease-out}
.a6wn4-cd .k{display:flex;align-items:center;justify-content:center;height:100%}
.a6wn4-cd .k b{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:#12152a;border:2px solid #f5c04e;color:#ffe08a;font-size:19px;font-weight:900}
.a6wn4-cd .f{display:none;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:100%;padding:12px 4px 3px}
.a6wn4-cd .f i{font-style:normal;font-size:20px;line-height:1.1}
.a6wn4-cd .f b{font-size:12px;line-height:1.25;font-weight:800;word-break:keep-all;text-align:center}
.a6wn4-cd .f small{position:absolute;left:6px;top:4px;font-size:10px;font-weight:800;color:#9a8f76}
.a6wn4-cd .f em{position:absolute;right:5px;top:4px;font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#3a4384;border-radius:99px;min-width:16px;line-height:16px;text-align:center}
.a6wn4-cd button.up .f{display:flex}.a6wn4-cd button.up .k{display:none}
.a6wn4-cd button.ok{background:linear-gradient(#e6fff0,#c9f5dc)!important;box-shadow:none}
.a6wn4-cd button.ok .f em{background:#1f9a5c}
.a6wn4-cd button.ng{background:linear-gradient(#ffe9ec,#ffd0d6)!important}
.mg-foot .a6wn4-pk small{font-size:12px;font-weight:700;opacity:.8}
.mg-foot .a6wn4-pk:disabled{opacity:.45}
@keyframes a6wn4up{from{transform:translateY(14px);opacity:0}}
@keyframes a6wn4fl{from{transform:scaleX(.08)}}
@keyframes a6wn4bk{50%{border-bottom-color:transparent}}
@media (max-height:640px){.a6wn4-cd button{height:64px}.a6wn4-cd .f i{font-size:17px}.a6wn4-pg p{font-size:14px;line-height:1.65}.a6wn4-ms{min-height:112px}.a6wn4-cm{min-height:40px}}
@media (prefers-reduced-motion:reduce){.a6wn4-pg p,.a6wn4-cm.pop div,.a6wn4-cd button.fl,.a6wn4-bl{animation:none}}
`;

export const GAME = {
  key: "webnovel4", base: "webnovel", n: "작가님 떡밥이요", desc: "뿌려 둔 떡밥을 외웠다가 완결 원고의 빈칸에 끼워요",
  how: ["앞에 뿌려 둔 <b>떡밥 카드 여섯 장</b>이 잠깐 보였다가 뒤집혀요. 뭐가 <b>몇 번 자리</b>인지 외워요.", "완결 원고가 <b>한 문단씩</b> 올라와요. <b>빈칸</b>에 들어갈 떡밥 카드를 눌러 끼워요. 안 쓰는 카드도 한 장 있어요.", "막히면 <b>노트 다시 보기</b>를 한 번 쓸 수 있어요(점수가 조금 깎여요). 다섯 문단을 <b>다 맞히면</b> 대성공!"],
  steps: () => [["🃏", "떡밥 외우기"], ["📝", "빈칸 읽기"], ["👆", "카드 끼우기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.webnovel4;
    const X = (opts && opts.ctx) || {}, set = SETS[GMAP[X.g]] || SETS[pick(Object.keys(SETS))];
    const pn = Number.isFinite(+X.n) ? +X.n : 1, pro = pn >= PRO.at[1] ? 2 : pn >= PRO.at[0] ? 1 : 0; /* 12-20 고수 판 */
    const ezf = 1 + ((+ez || 1) - 1) * 0.5, lim = (pro >= 2 ? PRO.lim2 : LIM) * ezf, title = X.title ? String(X.title) : pick(set.tt);
    const eps = shuffle(EPS).slice(0, 6);
    const cards = shuffle(set.it).slice(0, 6).map(([e, t, ps], i) => ({ i, e, t, p: pick(ps), ep: eps[i] }));
    const qs = shuffle(cards).slice(0, N);
    if (pro) { const un = cards.find((c) => !qs.includes(c)), tw = pick(qs); if (un && tw) { un.e = tw.e; un.t = TWIN[tw.t] || `가짜 ${tw.t}`; } } /* 안 쓰는 한 장 = 닮은 떡밥 */
    const F = frame(host, "webnovel4", pro ? "작가님 떡밥이요 · 고수 판" : "작가님 떡밥이요", "", "", `<button class="mg-btn a6wn4-pk" data-peek disabled>📓 노트 다시 보기 <small>(한 번)</small></button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6wn4"><div class="a6wn4-ms"><div class="a6wn4-hd"><b>『${esc(title)}』</b><span>완결 원고</span></div><div class="a6wn4-pg"><p class="tip">앞에 뿌려 둔 떡밥 여섯 장이에요.<br>뭐가 몇 번 자리인지 외워요.</p></div></div>
      <div class="a6wn4-cm"><i>💬</i><div><small></small><b></b></div></div>
      <div class="a6wn4-cd">${cards.map((c) => `<button class="up" data-i="${c.i}" aria-label="${c.i + 1}번 카드"><span class="f"><small>${c.ep}화</small><em>${c.i + 1}</em><i>${c.e}</i><b>${c.t}</b></span><span class="k"><b>${c.i + 1}</b></span></button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6wn4"), hdS = IN.querySelector(".a6wn4-hd span"), pg = IN.querySelector(".a6wn4-pg"), cm = IN.querySelector(".a6wn4-cm"), cmN = cm.querySelector("small"), cmT = cm.querySelector("b");
    const btns = [...IN.querySelectorAll(".a6wn4-cd button")], pk = F.foot.querySelector("[data-peek]");
    let qi = -1, hits = 0, spdSum = 0, peeked = false, phase = "show", over = false, T = null, bl = null; const res = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    // 시간 막대(멈췄다 이어 갈 수 있다. '노트 다시 보기' 동안 멈춘다). 창이 닫히면 스스로 선다
    const clock = (sec, onEnd, warn) => {
      let left = sec, last = performance.now(), run = true, dead = false, lastS = -1; const box = F.bar.parentElement;
      const stop = () => { dead = true; clearInterval(iv); box.classList.remove("warn"); };
      const iv = setInterval(() => {
        if (dead) return; if (over || !host.isConnected) return stop();
        const now = performance.now(); if (run) left -= (now - last) / 1000; last = now;
        F.bar.style.transform = `scaleX(${clamp(left / sec, 0, 1)})`;
        if (warn && run && left <= 3 && left > 0) { box.classList.add("warn"); const s = Math.ceil(left); if (s !== lastS) { lastS = s; SFX.tick(); } } else box.classList.remove("warn");
        if (left <= 0) { stop(); onEnd(); }
      }, 40);
      return { left: () => Math.max(0, left), pause: () => { run = false; }, resume: () => { run = true; last = performance.now(); }, stop };
    };
    const face = (b, up) => { b.classList.toggle("up", up); if (!RM()) { b.classList.remove("fl"); void b.offsetWidth; b.classList.add("fl"); } };
    const say = (list, cls, ep) => {
      cmN.textContent = pick(NICK_A) + pick(NICK_B); cmT.textContent = pick(list).replace("{ep}", ep);
      cm.className = "a6wn4-cm " + cls; void cm.offsetWidth; cm.classList.add("pop");
    };
    const score = () => { F.sc.textContent = `${hits}/${N}`; };
    // 12-20 고수 판: 뒤집은 뒤 두 장이 자리를 바꾼다. 자리 번호는 자리에 붙어 있다(옮겨 간 카드는 새 자리 번호를 단다)
    const grid = IN.querySelector(".a6wn4-cd"), posOf = (b) => [...grid.children].indexOf(b);
    const relabel = () => { [...grid.children].forEach((b, k) => { b.querySelector(".k b").textContent = k + 1; b.querySelector(".f em").textContent = k + 1; b.setAttribute("aria-label", `${k + 1}번 카드`); }); };
    const swap = (left, then) => {
      if (left <= 0) return then();
      const [a, b] = shuffle(btns).slice(0, 2); a.style.outline = b.style.outline = "3px solid #f5c04e"; SFX.tok(); vib(8);
      later(() => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), tmp = document.createElement("i");
        grid.insertBefore(tmp, a); grid.insertBefore(a, b); grid.insertBefore(b, tmp); tmp.remove(); relabel();
        if (!RM()) for (const [el, r0] of [[a, ra], [b, rb]]) { const r1 = el.getBoundingClientRect(); el.animate([{ transform: `translate(${r0.left - r1.left}px,${r0.top - r1.top}px)` }, { transform: "none" }], { duration: 520, easing: "ease-in-out" }); }
        SFX.sweep(); later(() => { a.style.outline = b.style.outline = ""; swap(left - 1, then); }, 700);
      }, 650);
    };
    const hide = () => {
      btns.forEach((b) => face(b, false)); SFX.sweep(); F.bar.style.transform = "scaleX(1)";
      if (pro) { pg.innerHTML = `<p class="tip">${PRO.swap[pro - 1] > 1 ? "카드가 두 번 자리를 바꿔요." : "카드 두 장이 자리를 바꿔요."}<br>잘 보세요.</p>`; return later(() => swap(PRO.swap[pro - 1], () => later(next, 350)), 600); }
      later(next, 550);
    };
    const next = () => {
      qi++; if (qi >= N) return end();
      const q = qs[qi], [a, z] = q.p.split("□");
      hdS.textContent = `완결 원고 ${qi + 1}/${N}`;
      pg.innerHTML = `<p>${a}<u class="a6wn4-bl">&nbsp;</u>${z || ""}</p>`; bl = pg.querySelector(".a6wn4-bl");
      phase = "play"; pk.disabled = peeked; SFX.whoosh();
      T = clock(lim, timeUp, true);
      if (auto && auto !== "idle") later(() => {
        if (phase !== "play") return;
        const right = btns[q.i], wrong = btns.find((b) => !b.disabled && b !== right);
        if (auto === "peek" && !peeked) { peek(); return later(() => tap(right), PEEK + 500); }
        tap(auto === "bad" || (auto === "half" && qi % 2 === 1) ? wrong : right);
      }, 700);
    };
    const tap = (b) => {
      if (phase !== "play" || !b || b.disabled) return; phase = "lock"; pk.disabled = true;
      const left = T.left(); T.stop();
      const q = qs[qi], c = cards[+b.dataset.i], good = c === q;
      bl.textContent = c.t; bl.classList.add(good ? "ok" : "ng");
      res.push({ ok: good, t: q.t, n: posOf(btns[q.i]) + 1 });
      if (good) { hits++; spdSum += clamp(left / lim, 0, 1); b.disabled = true; b.classList.add("ok"); face(b, true); F.hit(b, 1, "#5fe0a0"); say(C_OK, "ok", q.ep); }
      else { b.classList.add("ng"); face(b, true); F.miss(b); say(C_NG, "ng", q.ep); later(() => { b.classList.remove("ng"); face(b, false); }, 850); }
      score(); later(next, 1050);
    };
    const timeUp = () => {
      if (phase === "peek") return later(timeUp, 200);
      if (phase !== "play") return; phase = "lock"; pk.disabled = true;
      const q = qs[qi]; bl.textContent = "?"; bl.classList.add("ng"); res.push({ ok: false, t: q.t, n: posOf(btns[q.i]) + 1 });
      F.miss(bl); say(C_NO, "ng", q.ep); later(next, 1050);
    };
    const peek = () => {
      if (phase !== "play" || peeked) return; peeked = true; phase = "peek"; T.pause(); pk.disabled = true;
      pk.innerHTML = `📓 노트 다시 보기 <small>(다 썼어요)</small>`;
      const open = btns.filter((b) => !b.disabled); open.forEach((b) => face(b, true)); SFX.sweep(); vib(10);
      later(() => { open.forEach((b) => face(b, false)); T.resume(); phase = "play"; }, PEEK);
    };
    btns.forEach((b) => (b.onclick = () => tap(b)));
    pk.onclick = peek;
    const end = () => {
      phase = "end"; pk.disabled = true; if (T) T.stop(); F.bar.style.transform = "scaleX(0)";
      if (!host.isConnected) return;
      btns.forEach((b) => { if (!b.classList.contains("up")) face(b, true); });
      const spd = hits ? spdSum / hits : 0, all = hits === N;
      const sc = clamp(0.06 + 0.16 * hits + 0.1 * spd * (hits / N) - (peeked ? PEEK_COST : 0), 0, 1);
      const bad = res.filter((r) => !r.ok);
      const line = all ? `떡밥 <b>${N}개</b>를 다 제자리에 거뒀어요${peeked ? " · 노트 한 번" : ""}` : `떡밥 <b>${hits}/${N}개</b>를 제자리에 거뒀어요${peeked ? " · 노트 한 번" : ""}`;
      const extra = bad.length ? `<div>어긋난 문단 ${bad.length}개<small>${bad.slice(0, 2).map((r) => `‘${r.t}’ → ${r.n}번 카드`).join(" · ")}${bad.length > 2 ? " …" : ""}</small></div>` : peeked ? `<div>노트를 한 번 다시 봤어요<small>안 보고 다 맞히면 점수가 조금 더 높아요</small></div>` : "";
      if (all) { SFX.end(); if (!RM()) F.burst(pg, "#ffd166", 14); } else if (!hits) { tone(180, 0.25, "sawtooth", 0.1, -60); }
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(sc, line, extra, [["떡밥 회수", hits / N], ["빠르기", spd], ["노트 없이", peeked ? 0.4 : 1]]); }, 900);
    };
    score(); cmN.textContent = pick(NICK_A) + pick(NICK_B); cmT.textContent = pick(pro ? C_PRO[pro - 1] : C_OPEN);
    later(() => { SFX.whoosh(); T = clock((pro >= 2 ? PRO.show2 : SHOW) * ezf, hide, false); }, 400);
  },
};
