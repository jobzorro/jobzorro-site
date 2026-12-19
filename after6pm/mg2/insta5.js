// 미니게임 5탄(insta5) "이건 첫 줄 장인 각": 인별그램(12-19 플랫폼 묶음). 레터함·소곤처럼 내용이 먼저인 곳에서 나온다(mg_pick.js).
// 오늘 올릴 글의 소재 카드가 뜨고 첫 줄 후보 셋이 나온다.
//   ① 장면·숫자가 구체적인 줄(정답: 사람이 멈춘다) ② 밋밋한 줄(인사·날씨·"오늘은 ~ 이야기예요") ③ 낚시 줄(과장: 잠깐 몰리지만 믿음이 깎인다)
// 7판. 판마다 제한 시간. 뒤로 갈수록 밋밋한 줄이 정답과 닮는다(정답에는 늘 숫자나 구체적 장면이 있다). 낚시 경고 세 칸이면 남은 판 점수가 반.
// 소재·낱말은 opts.ctx(mg_pick.js mgCtx: plat·topic)로 받고, 없으면 아무거나. 그림 파일 없음.
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, rint, pick, shuffle, clamp, RM } from "../mg.js";

const IC = { daily: "☀️", fit: "💪", food: "🍜", space: "🛋️", career: "💼", travel: "✈️", pet: "🐶", fashion: "👗" };
// s 소재 · g 멈추는 줄(숫자·장면) · p 밋밋한 줄 · q 정답과 닮은 밋밋한 줄(뒤 판) · b 낚시 줄
export const SETS = {
  daily: [
    { s: "퇴근길 편의점 신상", g: "퇴근길 편의점에서 4,500원을 썼다", p: "안녕하세요, 오늘도 좋은 하루예요", q: "퇴근길에 편의점에 들렀어요", b: "이거 모르면 편의점에서 손해 봐요" },
    { s: "월요일 아침 지하철", g: "8시 12분 열차, 오늘도 세 번 밀렸다", p: "오늘은 출근길 이야기를 해 볼게요", q: "아침 지하철은 늘 사람이 많아요", b: "충격! 아침 지하철에서 벌어진 일" },
    { s: "주말 빨래", g: "수건 열두 장을 개다가 해가 졌다", p: "주말이라 날씨가 참 좋네요", q: "주말에는 밀린 빨래를 했어요", b: "빨래 이렇게 하면 큰일 납니다" },
    { s: "자취방 저녁", g: "달걀 두 알로 버틴 목요일 저녁", p: "여러분, 저녁은 드셨나요?", q: "오늘 저녁은 간단히 먹었어요", b: "이 저녁 먹고 인생이 바뀌었어요" },
  ],
  fit: [
    { s: "새벽 달리기", g: "새벽 6시, 3km에서 다리가 풀렸다", p: "오늘은 운동 이야기를 해 볼게요", q: "새벽에 달리기를 하고 왔어요", b: "이렇게 뛰면 무릎 다 나갑니다" },
    { s: "헬스장 석 달째", g: "석 달 만에 벨트 구멍이 한 칸 줄었다", p: "안녕하세요, 운동하는 직장인이에요", q: "헬스장을 꾸준히 다니고 있어요", b: "헬스장이 절대 안 알려 주는 비밀" },
    { s: "계단 오르기", g: "12층까지 걸어 오르면 딱 4분", p: "요즘 날씨가 운동하기 좋네요", q: "엘리베이터 대신 계단을 타요", b: "계단만 탔는데 10kg이 빠졌어요" },
    { s: "거실 홈트", g: "거실 매트 위에서 스쿼트 서른 개", p: "오늘도 열심히 운동해 봅시다", q: "집에서도 운동을 할 수 있어요", b: "하루 1분이면 몸이 완전히 달라져요" },
  ],
  food: [
    { s: "동네 칼국수 집", g: "칼국수 한 그릇에 김치를 세 번 받았다", p: "오늘은 맛집을 소개해 볼게요", q: "동네에 칼국수 맛집이 있어요", b: "이 집 모르면 평생 후회합니다" },
    { s: "편의점 조합", g: "컵라면에 치즈 한 장, 1분을 더 기다렸다", p: "안녕하세요, 먹는 게 낙이에요", q: "편의점 음식을 섞어 먹어 봤어요", b: "충격의 편의점 조합 대공개" },
    { s: "점심 도시락", g: "뚜껑을 여니 달걀말이가 여섯 줄", p: "점심시간이 제일 기다려지네요", q: "오늘은 도시락을 싸 왔어요", b: "도시락 하나로 월 50만 원 아끼는 법" },
    { s: "야식 떡볶이", g: "밤 11시, 떡볶이 국물에 밥까지 비볐다", p: "여러분은 야식 좋아하세요?", q: "어젯밤에 떡볶이를 먹었어요", b: "이 떡볶이 먹고 다들 난리 났어요" },
  ],
  space: [
    { s: "원룸 조명", g: "전구 하나 바꾸니 방이 3도 따뜻해 보인다", p: "오늘은 방 꾸미기 이야기예요", q: "방 조명을 새로 바꿔 봤어요", b: "이 조명 안 쓰면 인테리어 망해요" },
    { s: "책상 정리", g: "책상 위 물건을 일곱 개만 남겼다", p: "안녕하세요, 집 꾸미는 사람이에요", q: "책상을 깔끔하게 정리했어요", b: "책상만 바꿨는데 연봉이 올랐어요" },
    { s: "현관 신발장", g: "신발 열한 켤레 중 네 켤레를 보냈다", p: "주말엔 역시 집 정리죠", q: "신발장을 한번 비워 봤어요", b: "신발장에 이거 두면 큰일 나요" },
    { s: "창가 화분", g: "석 달 만에 새잎 두 장이 났다", p: "식물 키우기 참 좋은 계절이에요", q: "창가에 화분을 하나 뒀어요", b: "이 화분 하나로 집이 완전 달라져요" },
  ],
  career: [
    { s: "첫 보고서", g: "첫 보고서, 빨간 줄이 열일곱 군데였다", p: "오늘은 회사 생활 이야기예요", q: "신입 때 보고서를 많이 고쳤어요", b: "보고서 이렇게 쓰면 바로 찍힙니다" },
    { s: "회의 5분 전", g: "회의 5분 전, 숫자 하나가 안 맞았다", p: "직장인 여러분, 오늘도 힘내세요", q: "회의 준비는 늘 긴장돼요", b: "회의에서 이 말 하면 끝장이에요" },
    { s: "퇴근 후 공부", g: "퇴근 후 40분, 석 달째 엑셀을 판다", p: "안녕하세요, 공부하는 직장인이에요", q: "퇴근하고 조금씩 공부해요", b: "이것만 알면 연봉 두 배 됩니다" },
    { s: "면접 날 아침", g: "면접 날 아침, 넥타이를 세 번 다시 맸다", p: "면접은 누구에게나 떨리죠", q: "면접 보러 가는 날 아침이에요", b: "면접관이 숨기는 합격 비밀" },
  ],
  travel: [
    { s: "첫 기차 여행", g: "새벽 5시 40분 첫 기차, 창가 자리였다", p: "오늘은 여행 이야기를 해 볼게요", q: "기차를 타고 여행을 갔어요", b: "이 기차 안 타 보면 인생 손해" },
    { s: "바닷가 민박", g: "민박 마루에서 파도 소리만 두 시간", p: "여행은 언제나 설레네요", q: "바닷가 민박에서 하루 묵었어요", b: "아무도 모르는 충격의 숙소" },
    { s: "시장 구경", g: "시장 세 바퀴, 손엔 호떡 두 개만 남았다", p: "안녕하세요, 여행 좋아하는 사람이에요", q: "여행지 시장을 구경했어요", b: "이 시장 가면 무조건 바가지 써요" },
    { s: "산 정상", g: "계단 천이백 개 끝에 구름이 발아래였다", p: "요즘 날씨가 참 좋죠?", q: "주말에 산 정상까지 올랐어요", b: "이 산 모르면 등산 헛한 겁니다" },
  ],
  pet: [
    { s: "아침 산책", g: "산책 10분 만에 전봇대 여섯 개를 검사했다", p: "오늘은 우리 강아지 이야기예요", q: "아침마다 강아지와 산책해요", b: "산책 이렇게 시키면 큰일 납니다" },
    { s: "고양이의 새벽", g: "새벽 4시, 고양이가 내 얼굴을 밟았다", p: "안녕하세요, 고양이 집사예요", q: "고양이가 새벽에 자꾸 깨워요", b: "고양이가 이러면 당장 병원 가세요" },
    { s: "간식 서랍", g: "서랍 여는 소리에 3초 만에 달려왔다", p: "반려동물은 정말 사랑이에요", q: "간식을 주면 정말 좋아해요", b: "이 간식 먹이면 절대 안 돼요" },
    { s: "목욕 날", g: "목욕은 5분, 말리는 데 40분이 걸렸다", p: "오늘도 귀여운 하루예요", q: "오늘은 목욕을 시켜 줬어요", b: "목욕 잘못 시키면 평생 후회해요" },
  ],
  fashion: [
    { s: "출근 옷", g: "같은 흰 셔츠로 닷새를 다르게 입었다", p: "오늘은 옷 이야기를 해 볼게요", q: "출근할 때 셔츠를 자주 입어요", b: "이 셔츠 없으면 옷 못 입는 겁니다" },
    { s: "구제 시장", g: "구제 시장 두 시간, 8,000원 재킷 하나", p: "안녕하세요, 옷 좋아하는 사람이에요", q: "구제 시장에서 옷을 샀어요", b: "충격! 구제 시장의 숨겨진 진실" },
    { s: "신발 끈", g: "신발 끈만 바꿨는데 세 명이 물어봤다", p: "요즘 뭐 입을지 고민이죠", q: "신발 끈 색을 바꿔 봤어요", b: "이거 하나면 무조건 옷 잘 입어요" },
    { s: "옷장 정리", g: "안 입는 옷 스물두 벌을 꺼냈다", p: "계절이 바뀌는 요즘이네요", q: "주말에 옷장을 정리했어요", b: "옷장에 이 옷 있으면 당장 버리세요" },
  ],
};
const N = 7, T0 = 9, T1 = 6.5, BAIT_PT = 0.3, BAIT_MAX = 3; // 판 수 · 첫 판·끝 판 제한 시간(초) · 낚시 줄 점수 · 낚시 경고 칸
const WHY = { g: "장면과 숫자가 보여 사람이 멈췄어요", p: "누구나 쓰는 줄이라 그냥 넘겼어요", b: "잠깐 몰렸지만 '낚였다'는 댓글이 달렸어요" };
const TAG = { g: "멈춤", p: "밋밋", b: "낚시" };

// 이번 판에 쓸 소재 N개: 내 주제 것을 먼저, 모자라면 일상 → 다른 주제에서 채운다
export function deck(topic) {
  const mine = shuffle(SETS[topic] || SETS.daily).map((x) => ({ ...x, tp: SETS[topic] ? topic : "daily" }));
  const rest = shuffle(Object.keys(SETS).filter((k) => k !== topic).flatMap((k) => SETS[k].map((x) => ({ ...x, tp: k }))));
  return [...mine, ...rest].slice(0, N);
}
// 한 판의 줄 셋(섞음). hard 면 닮은 밋밋한 줄(q)
export function linesOf(S, hard) { return shuffle([{ k: "g", t: S.g }, { k: "p", t: hard ? S.q : S.p }, { k: "b", t: S.b }]); }

const CSS = `
.a6ig5{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#3d4466,#151626 78%);user-select:none;-webkit-user-select:none;overflow:hidden}
.a6ig5-top{flex:0 0 auto;display:flex;align-items:center;gap:10px;background:#fff8ea;color:#2a2230;border-radius:12px;padding:6px 10px;box-shadow:0 3px 8px #0006}
.a6ig5-g{flex:1;min-width:0}
.a6ig5-g span{display:block;font-size:11.5px;font-weight:800;color:#6a5e70}
.a6ig5-g span b{font-size:14px;color:#2a2230}
.a6ig5-g i{display:block;height:7px;border-radius:4px;background:#0001;overflow:hidden;margin-top:3px}
.a6ig5-g i em{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff8fc8,#ffb36b);border-radius:4px;transition:width .3s}
.a6ig5-w{flex:0 0 auto;text-align:center;font-size:10.5px;font-weight:800;color:#6a5e70;line-height:1.2}
.a6ig5-w p{display:flex;gap:3px;margin:2px 0 0;justify-content:center}
.a6ig5-w p u{width:13px;height:13px;border-radius:50%;border:2px solid #c9bfd2;box-sizing:border-box;text-decoration:none}
.a6ig5-w p u.on{background:#ff5a6a;border-color:#ff5a6a}
.a6ig5-s{flex:0 0 auto;display:flex;align-items:center;gap:9px;background:#23263f;border:1px solid #4a4f78;border-radius:12px;padding:7px 10px;color:#f2f1fb}
.a6ig5-s>i{font-style:normal;font-size:28px;line-height:1}
.a6ig5-s small{display:block;font-size:11px;color:#a9aed0;font-weight:700}
.a6ig5-s b{display:block;font-size:15px;font-weight:900;word-break:keep-all}
.a6ig5-tip{flex:0 0 auto;min-height:38px;font-size:12.5px;line-height:1.4;color:#e8eaf6;background:#0008;border:1px solid #2c3150;border-radius:10px;padding:5px 9px;word-break:keep-all}
.a6ig5-tip b{color:#ffe066}
.a6ig5-tip.ok{border-color:#3cbf7a}.a6ig5-tip.ng{border-color:#ff5a6a}.a6ig5-tip.warn{border-color:#ffb36b}
.a6ig5-tut{display:inline-block;font-size:10.5px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:6px;padding:1px 6px;margin-right:5px}
.a6ig5-l{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:7px;justify-content:center}
.mg .a6ig5-b{position:relative;display:flex;align-items:center;gap:8px;width:100%;min-height:58px;padding:8px 11px;border-radius:13px;background:#fffdf6;color:#23202a;text-align:left;font-size:14.5px;line-height:1.35;font-weight:800;word-break:keep-all;box-shadow:0 3px 8px #0007;border:3px solid transparent;box-sizing:border-box;animation:a6ig5in .25s ease-out}
@keyframes a6ig5in{from{transform:translateY(14px);opacity:0}}
.mg .a6ig5-b span{flex:1;min-width:0}
.mg .a6ig5-b small{flex:0 0 auto;font-size:11px;font-weight:900;border-radius:7px;padding:2px 7px;white-space:nowrap}
.mg .a6ig5-b.g{border-color:#3cbf7a}.mg .a6ig5-b.g small{background:#d6f5e3;color:#1c7a48}
.mg .a6ig5-b.p small{background:#e7e3ee;color:#5a5466}
.mg .a6ig5-b.b small{background:#ffe0e0;color:#c2313f}
.mg .a6ig5-b.pick.p{border-color:#9a8fa6}.mg .a6ig5-b.pick.b{border-color:#ff5a6a}
.mg .a6ig5-b.dim{opacity:.62}
@media (max-height:690px){.a6ig5{gap:5px;padding:6px}.mg .a6ig5-b{min-height:50px;font-size:13.5px;padding:6px 10px}.a6ig5-s>i{font-size:24px}.a6ig5-s b{font-size:14px}}
@media (prefers-reduced-motion:reduce){.mg .a6ig5-b{animation:none}.a6ig5-g i em{transition:none}}
`;

export const GAME = {
  key: "insta5", base: "insta", n: "이건 첫 줄 장인 각", desc: "첫 줄 셋 중 사람을 멈춰 세우는 한 줄을 골라요. 낚시는 금물!", jc: "#ff8fc8",
  how: ["처음엔 <b>리허설</b>로 두 번 해 보고 시작해요. 오늘 올릴 글의 <b>소재</b>가 뜨고 <b>첫 줄 후보 셋</b>이 나와요.",
    "<b>숫자나 장면</b>이 눈에 보이는 줄이 사람을 멈춰 세워요. 인사·날씨로 여는 <b>밋밋한 줄</b>은 그냥 넘겨요.",
    "<b>낚시 줄</b>(\"모르면 손해\", \"충격\")은 잠깐 몰려도 믿음이 깎여요. <b>낚시 경고 세 칸</b>이면 남은 판 점수가 반!"],
  steps: () => [["📝", "소재 보기"], ["🔢", "숫자·장면 줄"], ["🎣", "낚시는 금물"]],
  css: CSS,
  run(host, ez, finish, skill, opts = {}) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.insta5;
    const ctx = opts.ctx || {}, topic = SETS[ctx.topic] ? ctx.topic : pick(Object.keys(SETS));
    const LW = ctx.plat === "audio" ? "첫마디" : ctx.plat === "letter" ? "편지 첫 줄" : "첫 줄", UNIT = ctx.plat === "audio" ? "오늘 열 방" : ctx.plat === "letter" ? "오늘 보낼 편지" : "오늘 올릴 글";
    const ezf = 1 + (ez - 1) * 0.5, D = deck(topic);
    const F = frame(host, "insta5", "이건 첫 줄 장인 각");
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6ig5"><div class="a6ig5-top"><div class="a6ig5-g"><span>멈춘 사람 <b data-n>0</b>명</span><i><em></em></i></div><div class="a6ig5-w">낚시 경고<p>${"<u></u>".repeat(BAIT_MAX)}</p></div></div>
      <div class="a6ig5-s"><i></i><div><small>${UNIT}</small><b></b></div></div><div class="a6ig5-tip"></div><div class="a6ig5-l"></div></div>`);
    const IN = F.stage.querySelector(".a6ig5"), tip = IN.querySelector(".a6ig5-tip"), list = IN.querySelector(".a6ig5-l"), sIc = IN.querySelector(".a6ig5-s>i"), sTx = IN.querySelector(".a6ig5-s b"), nEl = IN.querySelector("[data-n]"), gEl = IN.querySelector(".a6ig5-g em"), wEl = [...IN.querySelectorAll(".a6ig5-w u")];
    const st = { good: 0, plain: 0, bait: 0, time: 0, pts: 0, spd: 0, ppl: 0 };
    let phase = "wait", over = false, tm = null, i = 0, cur = null, lock = true, T = T0, tutI = 0;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const say = (h, cls = "") => { tip.className = "a6ig5-tip " + cls; tip.innerHTML = h; };
    const half = () => st.bait >= BAIT_MAX;
    const hud = () => { nEl.textContent = st.ppl; gEl.style.width = clamp(st.pts / N, 0, 1) * 100 + "%"; wEl.forEach((u, k) => u.classList.toggle("on", k < st.bait)); };
    const show = (S, L) => {
      cur = L; lock = false; sIc.textContent = IC[S.tp] || "📝"; sTx.textContent = S.s;
      list.innerHTML = L.map((x, k) => `<button class="a6ig5-b" data-k="${k}"><span>${x.t}</span></button>`).join("");
      [...list.children].forEach((el, k) => { el.onclick = () => tap(k); });
      SFX.pop();
    };
    const reveal = (k) => [...list.children].forEach((el, j) => { const x = cur[j]; el.classList.add(x.k); if (j === k) el.classList.add("pick"); else if (x.k !== "g") el.classList.add("dim"); el.insertAdjacentHTML("beforeend", `<small>${TAG[x.k]}</small>`); });
    const tap = (k) => {
      if (lock || over || !cur) return; lock = true;
      const x = k >= 0 ? cur[k] : null, el = k >= 0 ? list.children[k] : null, gBtn = list.children[cur.findIndex((y) => y.k === "g")];
      const left = tm ? tm.left() : 0; if (tm) { tm.stop(); tm = null; }
      reveal(k);
      if (phase === "tut") {
        if (x.k === "g") F.hit(el, 1, "#5fe0a0"); else F.miss(el);
        say(`<span class="a6ig5-tut">리허설</span>${x.k === "g" ? "맞아요! " : ""}${WHY[x.k]}.${x.k === "g" ? "" : " 초록 테두리가 멈추는 줄이에요."}`, x.k === "g" ? "ok" : "ng");
        tutI++; return later(tutNext, auto ? 250 : 2100);
      }
      const m = half() ? 0.5 : 1;
      if (x && x.k === "g") {
        const add = 40 + rint(21); st.good++; st.pts += m; st.spd += clamp(left / T, 0, 1); st.ppl += Math.round(add * m);
        F.hit(el, Math.round(add * m), "#5fe0a0"); say(`${WHY.g}.`, "ok");
      } else if (x && x.k === "b") {
        const add = 22 + rint(9); st.pts += BAIT_PT * m; st.bait++; st.ppl += Math.round(add * m);
        SFX.snap(); vib([20, 30, 20]); F.float(el, "낚시 경고!", "bad");
        say(`${WHY.b}.${st.bait === BAIT_MAX ? " <b>경고 세 칸</b>: 남은 판 점수가 반이에요." : ""}`, "warn");
      } else {
        if (x) { st.plain++; F.miss(el); say(`${WHY.p}.`, "ng"); } else { st.time++; F.miss(gBtn); tone(260, 0.12, "triangle", 0.08, -60); say(`시간 초과! ${LW}을 못 정했어요.`, "ng"); }
      }
      hud(); i++;
      later(i >= N ? end : next, auto ? 200 : x && x.k === "g" ? 900 : 1500);
    };
    // ── 리허설: 두 번. 시계는 안 간다 ──
    const TS = [SETS.daily[0], SETS.daily[2]];
    const tutNext = () => {
      if (tutI >= TS.length) { phase = "wait"; list.innerHTML = ""; say(`<span class="a6ig5-tut">리허설</span>좋아요! 이제 <b>${N}판</b>. 뒤로 갈수록 밋밋한 줄이 그럴듯해져요.`); return later(startPlay, auto ? 300 : 1700); }
      phase = "tut";
      say(`<span class="a6ig5-tut">리허설 ${tutI + 1}/${TS.length}</span>${["<b>숫자나 장면</b>이 보이는 줄을 톡! 인사로 여는 줄은 밋밋해요.", "이번엔 <b>낚시 줄</b>을 조심해요. 과장하는 줄 말고, 장면이 보이는 줄을 톡!"][tutI]}`);
      show({ ...TS[tutI], tp: "daily" }, linesOf(TS[tutI], false));
      if (auto) later(() => tap(auto === "good" ? cur.findIndex((y) => y.k === "g") : cur.findIndex((y) => y.k !== "g")), 300);
    };
    const startPlay = () => { phase = "play"; SFX.whoosh(); i = 0; hud(); next(); };
    const next = () => {
      const d = i / (N - 1), hard = i >= 3; T = (T0 - (T0 - T1) * d) * ezf;
      F.sc.textContent = `${i + 1}/${N}판`;
      say(i === 0 ? `사람을 멈춰 세우는 <b>${LW}</b>을 톡!` : hard && i === 3 ? "이제 밋밋한 줄이 그럴듯해요. <b>숫자·장면</b>을 찾아요." : i === N - 1 ? "마지막 판!" : `사람을 멈춰 세우는 <b>${LW}</b>을 톡!`);
      show(D[i], linesOf(D[i], hard));
      tm = timer(T, F.bar, () => tap(-1));
      if (auto) later(() => { const gi = cur.findIndex((y) => y.k === "g"), bi = cur.findIndex((y) => y.k === "b"); tap(auto === "good" ? gi : bi); }, 260);
    };
    const end = () => {
      if (over) return; over = true; if (tm) tm.stop(); if (!host.isConnected) return;
      const acc = clamp(st.pts / N, 0, 1), spd = st.good ? clamp(st.spd / st.good / 0.6, 0, 1) : 0, clean = st.bait ? 0 : 1;
      const score = clamp(0.75 * acc + 0.15 * spd * (st.good / N) + 0.1 * clean * (st.good >= 1 ? 1 : 0), 0, 1);
      list.innerHTML = ""; say(st.good >= 5 ? `${LW}만 읽고도 ${st.ppl}명이 멈췄어요!` : `${st.ppl}명이 멈췄어요.`, score >= 0.6 ? "ok" : "ng");
      if (st.good >= 5) SFX.stamp();
      const extra = [st.bait ? `낚시 줄 ${st.bait}번. 잠깐 몰렸지만 믿음이 깎였어요.${st.bait >= BAIT_MAX ? " 경고 세 칸 뒤로는 점수가 반이었어요." : ""}` : "낚시 한 번 없이 끝냈어요!", st.plain ? `밋밋한 줄 ${st.plain}번.` : "", st.time ? `시간 초과 ${st.time}번.` : ""].filter(Boolean).join("<br>");
      setTimeout(() => { if (host.isConnected) finish(score, `멈춘 사람 <b>${st.ppl}</b>명 · 멈추는 줄 ${st.good}/${N}`, extra, [["멈추는 줄 고르기", st.good / N], ["빠르게 고르기", spd], ["낚시 안 하기", clamp(1 - st.bait / BAIT_MAX, 0, 1)]]); }, auto ? 300 : 1200);
    };
    hud();
    later(() => (opts.retry ? startPlay() : tutNext()), 350);
  },
};
