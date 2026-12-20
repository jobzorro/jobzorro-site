// 미니게임(pioneer3) "원조 규칙서": 취미 개척 등급이 오른 달의 사건 판(12-20 미니게임 페이즈 · 재미 재검토 5번 ②. 규칙은 engine/jobs/pioneer.js 의 reg("pioneer3")).
// 모임이 커져 처음으로 '공식 규칙서'를 만든다. 회원들이 규칙을 한 장씩 내민다. 넣을지 뺄지 고른다.
// 막대 셋(🎉 재미 · 🛟 안심 · 🙋 새 얼굴)을 끝에 모두 초록 칸(45~65)에 두면 대성공. 규칙마다 막대를 ▲ 10 · ▲▲ 20 씩 움직인다. 처음엔 막대 둘 이상이 칸 밖에 있다.
// 아홉 장 가운데 몇 장만 골라 넣으면 셋 다 칸에 들어가게 짠다(풀 수 있는 판만 낸다). 다 넣거나 다 빼면 칸에 안 들어가게 짠다.
// 조작: 누르기만(넣는다 · 뺀다). 한 장에 3.8초(ez 면 더 길게), 늦으면 뺀다. 한 판 30~40초.
// 점수: 1 − (칸 밖으로 벗어난 거리 합) / 50. 셋 다 칸이면 1 · 하나가 5 벗어나면 0.9 · 10 벗어나면 0.8 · 25면 0.5.
//   모의 5천 판: 한 장씩 따져 보는 사람 0.96 · 아무렇게나 0.29 · 다 넣음 0.04 · 다 뺌 0.08.
// opts.ctx: { job, hob(취미 키), nm(모임 이름), who[회원 이름] } 없어도 돈다. 자동 조작 window.__mgdbg.pioneer3 = "good" | "bad"
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, pick, shuffle, clamp, RM } from "../mg.js";

const LO = 45, HI = 65, NC = 9, CARD = 3.8, DIV = 50;
const GA = [["🎉", "재미"], ["🛟", "안심"], ["🙋", "새 얼굴"]];
const LOW = ["다들 하품해요", "누가 다칠 뻔했대요", "텃세 같대요"], HIGH = ["난장판이 됐어요", "숨 막힌대요", "딴 목적인 사람이 섞여요"];
// [규칙, 재미, 안심, 새 얼굴]
const RULES = [
  ["처음 온 사람은 첫날 무료", 0, 0, 20], ["도구는 각자 사 오기", 0, 0, -20], ["다치면 바로 멈추고 쉬기", -10, 20, 0], ["실력 배지 다섯 단계", 10, 0, -10],
  ["뒤풀이는 늘 다 같이", 20, 0, -10], ["시작 전 몸풀기 10분", -10, 10, 0], ["모임 중 판매·영업 금지", 0, 10, -10], ["누구나 한 번씩 진행 맡기", 10, -10, 10],
  ["지각하면 간식 사 오기", 10, 0, -10], ["초보 자리 따로 두기", -10, 0, 20], ["가입은 추천받아서만", 0, 10, -20], ["규칙 없음, 알아서", 20, -20, 0],
  ["한 번에 열두 명까지", 0, 10, -10], ["매번 다른 동네에서", 10, -10, 0], ["망한 작품 자랑 시간", 20, 0, 0], ["하루 체험 신청 받기", 0, -10, 20],
  ["끝나면 다 같이 치우기", 0, 10, 0], ["사진은 허락받고 찍기", 0, 10, 0], ["단톡방은 밤 10시까지", -10, 10, 0], ["마지막은 내기 한 판", 20, -10, 0],
  ["새 얼굴 오면 한 명씩 짝꿍", 0, 10, 10], ["모임 이름 굿즈 만들기", 10, 0, -10],
];
const HOB = {
  vibe: [["남의 노트북은 안 만지기", 0, 10, 0], ["매달 밤샘 해커톤", 20, -20, 0]],
  scent: [["향료는 장갑 끼고", -10, 20, 0], ["서로 향에 별명 붙이기", 20, 0, 0]],
  boulder: [["장갑 없이는 안 오르기", 0, 20, -10], ["기록 경쟁판 붙이기", 20, -10, 0]],
  bgmake: [["지고 나서 화내기 금지", 0, 10, 0], ["만든 사람이 규칙 설명", 10, 0, 10]],
  zine: [["남 얘기는 허락받고 싣기", -10, 20, 0], ["가게 사장님 인터뷰 꼭 넣기", 10, 0, -10]],
  brew: [["빚은 술은 집에서만 마시기", -10, 20, 0], ["품평은 이름 가리고", 20, 0, -10]],
  impro: [["싫다고 하면 바로 멈추기", -10, 20, 0], ["첫날은 구경만 해도 됨", -10, 0, 20]],
  plant: [["빌려 간 잎은 꼭 돌려주기", 0, 10, -10], ["희귀종 뽑기 행사", 20, -10, 0]],
};
const WHO = ["민지 씨", "현우 씨", "지아 씨", "태오 씨", "소율 씨", "준서 씨", "하린 씨", "도윤 씨", "예린 씨", "시우 씨"];
const SAY = ["이것도 넣죠!", "이거 꼭 필요해요.", "다른 모임은 다 한대요.", "지난번에 생각났어요.", "제가 써 왔어요.", "어때요?"];
const out = (v) => v.reduce((a, x) => a + Math.max(0, LO - x, x - HI), 0);
const mv = (v, c) => v.map((x, j) => clamp(x + c.e[j], 0, 100));

// 판 짜기: 숨은 정답(아홉 장 중 4~5장)을 넣으면 셋 다 칸 안. 시작은 칸 밖 40 이상, 다 넣어도 칸 밖 50 이상
function deal(hob) {
  const pool = [...RULES, ...(HOB[hob] || [])].map(([t, a, b, c]) => ({ t, e: [a, b, c] }));
  let last = null;
  for (let g = 0; g < 600; g++) {
    const C = shuffle(pool).slice(0, NC), S = shuffle([...Array(NC).keys()]).slice(0, 4 + (rnd() < 0.5 ? 1 : 0));
    const tg = [0, 1, 2].map(() => 50 + 5 * Math.floor(rnd() * 3)), st = tg.map((t, j) => t - S.reduce((a, i) => a + C[i].e[j], 0));
    if (st.some((v) => v < 5 || v > 95)) continue;
    const all = C.reduce((v, c) => mv(v, c), st); last = { C, st };
    if (out(st) < 40 || out(all) < (g < 400 ? 50 : 30)) continue;
    return last;
  }
  return last || { C: pool.slice(0, NC), st: [30, 80, 50] };
}

const CSS = `
.a6p3{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#3a2c22,#16110d 70%);overflow:auto}
.a6p3-gs{flex:0 0 auto;display:flex;flex-direction:column;gap:5px;background:#120d0a;border:1px solid #4a3828;border-radius:12px;padding:7px 10px}
.a6p3-g{display:flex;align-items:center;gap:8px;color:#f3e7da;font-size:12px;font-weight:800}
.a6p3-g > span{flex:0 0 auto;width:62px;white-space:nowrap}
.a6p3-g .b{position:relative;flex:1;height:16px;border-radius:99px;background:#2e241c;overflow:hidden}
.a6p3-g .b u{position:absolute;top:0;bottom:0;left:${LO}%;width:${HI - LO}%;background:#2f7a4c;text-decoration:none}
.a6p3-g .b i{position:absolute;top:-1px;bottom:-1px;width:5px;margin-left:-2.5px;border-radius:3px;background:#ffd166;box-shadow:0 0 0 2px #120d0a;transition:left .35s ease-out}
.a6p3-g .b i.in{background:#7ff0b4}
.a6p3-g em{flex:0 0 auto;width:24px;text-align:right;font-style:normal;font-size:11px;color:#c8b4a0}
.a6p3-cd{position:relative;flex:0 0 auto;min-height:124px;background:linear-gradient(#fffdf8,#f3ece0);color:#2a2018;border-radius:14px;padding:10px 12px;box-shadow:0 4px 14px #0009;animation:a6p3in .25s ease-out both}
@keyframes a6p3in{from{transform:translateY(10px) rotate(-1deg);opacity:0}}
.a6p3-cd small{display:block;font-size:11px;font-weight:800;color:#8a7560}
.a6p3-cd b{display:block;margin:4px 0 8px;font-size:17px;font-weight:900;line-height:1.35;word-break:keep-all}
.a6p3-ef{display:flex;flex-wrap:wrap;gap:5px}
.a6p3-ef span{font-size:12.5px;font-weight:900;border-radius:8px;padding:3px 7px;background:#efe4d2;white-space:nowrap}
.a6p3-ef span.p{color:#1f7a4a}.a6p3-ef span.m{color:#b3261e}
.a6p3-cd.yes{box-shadow:0 0 0 3px #3cbf7a,0 4px 14px #0009}.a6p3-cd.no{opacity:.55}
.a6p3-cd .st{position:absolute;right:10px;top:8px;font-size:12px;font-weight:900;border:2px solid currentColor;border-radius:7px;padding:1px 6px;transform:rotate(8deg)}
.a6p3-cd.yes .st{color:#1f9a5c}.a6p3-cd.no .st{color:#8a7560}
.a6p3-fb{flex:0 0 auto;min-height:18px;text-align:center;font-size:12px;font-weight:800;color:#d8c6b2;word-break:keep-all}
.a6p3-fb.ng{color:#ff9aa4}.a6p3-fb.ok{color:#7ff0b4}
.a6p3-bk{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px}
.a6p3-bk span{font-size:11px;font-weight:800;border-radius:7px;padding:3px 6px;background:#2a2019;border:1px solid #5a4432;color:#f0e2d2;white-space:nowrap}
.mg-pioneer3 .mg-foot{display:flex;gap:8px}
.mg-pioneer3 .mg-foot .mg-btn{flex:1;min-height:50px;font-size:16px}
.mg-pioneer3 .mg-foot .mg-btn[data-a=no]{background:#5b5048!important;color:#fff!important}
@media (max-height:640px){.a6p3-cd{min-height:106px}.a6p3-cd b{font-size:15.5px}}
`;

export const GAME = {
  key: "pioneer3", base: "pioneer", n: "원조 규칙서", desc: "회원들이 내민 규칙을 넣고 빼서, 재미·안심·새 얼굴 막대를 모두 초록 칸에 맞춰요",
  how: ["모임 첫 <b>공식 규칙서</b>를 만들어요. 회원들이 규칙을 <b>한 장씩</b> 내밀어요.", "규칙마다 <b>🎉 재미 · 🛟 안심 · 🙋 새 얼굴</b> 막대가 ▲·▼ 움직여요(▲▲ 는 두 칸). <b>넣는다</b> 또는 <b>뺀다</b>.", "아홉 장이 끝났을 때 막대 셋이 모두 <b>초록 칸</b>이면 대성공! 다 넣으면 넘치고, 다 빼면 모자라요."],
  steps: () => [["📜", "규칙 읽기"], ["⚖️", "넣을까 뺄까"], ["🟩", "셋 다 초록 칸"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.pioneer3;
    const X = (opts && opts.ctx) || {}, D = deal(X.hob), who = shuffle((Array.isArray(X.who) ? X.who.filter((n) => typeof n === "string" && n).map((n) => (/씨$/.test(n) ? n : n + " 씨")) : []).concat(shuffle(WHO)));
    const per = CARD * (1 + (Math.max(1, ez || 1) - 1) * 0.5); /* 머리의 시간 막대 = 이 규칙에 남은 시간 */
    let v = D.st.slice(), i = -1, phase = "wait", over = false, tm = null, ct = 0, acc = 0;
    const F = frame(host, "pioneer3", X.name || "원조 규칙서", "", "", `<button class="mg-btn" data-a="no" disabled>🗑 뺀다</button><button class="mg-btn gold" data-a="yes" disabled>✅ 넣는다</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6p3"><div class="a6p3-gs">${GA.map(([ic, n]) => `<div class="a6p3-g"><span>${ic} ${n}</span><div class="b"><u></u><i></i></div><em></em></div>`).join("")}</div>
      <div class="a6p3-cd"><small>${X.nm ? `「${String(X.nm).slice(0, 14)}」 규칙서` : "우리 모임 규칙서"}</small><b>회원들이 규칙을 들고 모이는 중…</b><div class="a6p3-ef"></div></div><div class="a6p3-fb"></div><div class="a6p3-bk"></div></div>`);
    const IN = F.stage.querySelector(".a6p3"), gi = [...IN.querySelectorAll(".a6p3-g .b i")], ge = [...IN.querySelectorAll(".a6p3-g em")], cd = IN.querySelector(".a6p3-cd"), cdS = cd.querySelector("small"), cdB = cd.querySelector("b"), cdE = cd.querySelector(".a6p3-ef"), fb = IN.querySelector(".a6p3-fb"), bk = IN.querySelector(".a6p3-bk");
    const btns = [...F.foot.querySelectorAll("[data-a]")];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (q) => btns.forEach((b) => (b.disabled = q));
    const paint = () => { v.forEach((x, j) => { gi[j].style.left = `${x}%`; gi[j].classList.toggle("in", x >= LO && x <= HI); ge[j].textContent = x < LO ? "▼" : x > HI ? "▲" : "✓"; }); F.sc.textContent = `${Math.max(0, i + (phase === "play" ? 0 : 1))}/${NC}`; };
    const chip = (n, j) => { if (!n) return ""; const a = n > 0 ? "▲" : "▼"; return `<span class="${n > 0 ? "p" : "m"}">${GA[j][0]}${a.repeat(Math.round(Math.abs(n) / 10))}</span>`; };
    const next = () => {
      i++; if (i >= NC) return end();
      const c = D.C[i]; cd.className = "a6p3-cd"; cd.style.animation = "none"; void cd.offsetWidth; cd.style.animation = "";
      cd.querySelector(".st")?.remove();
      cdS.textContent = `${who[i % who.length]} · "${pick(SAY)}"`; cdB.textContent = c.t; cdE.innerHTML = c.e.map(chip).join("");
      fb.className = "a6p3-fb"; fb.textContent = `남은 규칙 ${NC - i}장`;
      phase = "play"; lock(false); paint(); SFX.pop();
      const my = ++ct; if (tm) tm.stop(); tm = timer(per, F.bar, () => { if (!over && host.isConnected && ct === my && phase === "play") pick2(false, true); });
      if (auto) later(() => { if (ct !== my || phase !== "play") return; const better = out(mv(v, c)) < out(v); pick2(auto === "good" ? better : !better); }, 650);
    };
    const pick2 = (yes, late) => {
      if (phase !== "play") return; phase = "lock"; lock(true); ct++; if (tm) tm.stop();
      const c = D.C[i], before = out(v);
      cd.classList.add(yes ? "yes" : "no"); cd.insertAdjacentHTML("beforeend", `<span class="st">${yes ? "넣음" : late ? "보류" : "뺌"}</span>`);
      if (yes) { v = mv(v, c); acc++; bk.insertAdjacentHTML("beforeend", `<span>📜 ${c.t}</span>`); SFX.stamp(); }
      else SFX.sweep();
      const af = out(v), bad = v.map((x, j) => (x < LO ? LOW[j] : x > HI ? HIGH[j] : "")).filter(Boolean);
      if (yes && af < before) { fb.className = "a6p3-fb ok"; fb.textContent = af === 0 ? "셋 다 초록 칸이에요!" : "조금 더 맞아 들어가요"; F.hit(cd, 1, "#7ff0b4"); }
      else if (yes && af > before) { fb.className = "a6p3-fb ng"; fb.textContent = bad.length ? `회원 반응: ${pick(bad)}` : "막대가 칸에서 멀어졌어요"; F.miss(cd); }
      else { fb.className = "a6p3-fb"; fb.textContent = late ? "시간이 지나 이번 규칙은 보류했어요" : bad.length ? `지금 회원 반응: ${pick(bad)}` : "지금 규칙서 그대로예요"; }
      paint(); later(next, yes ? 800 : 600);
    };
    btns.forEach((b) => (b.onclick = () => { if (!b.disabled) pick2(b.dataset.a === "yes", false); }));
    const end = () => {
      if (phase === "end") return; phase = "end"; lock(true); if (tm) tm.stop(); ct++;
      if (!host.isConnected) return;
      const d = out(v), score = clamp(1 - d / DIV, 0, 1), inN = v.filter((x) => x >= LO && x <= HI).length;
      const ds = v.map((x) => Math.max(0, LO - x, x - HI));
      paint(); SFX.end(); if (!RM() && score >= 0.85) F.burst(IN.querySelector(".a6p3-gs"), "#ffd166", 12);
      cd.className = "a6p3-cd"; cd.querySelector(".st")?.remove(); cdS.textContent = "규칙서 완성"; cdB.textContent = `규칙 ${acc}개`; cdE.innerHTML = ""; fb.className = "a6p3-fb"; fb.textContent = "";
      const line = `규칙 <b>${acc}개</b>로 규칙서 완성 · 초록 칸 <b>${inN}/3</b>`;
      const worst = ds.indexOf(Math.max(...ds)), extra = d ? `<div>${GA[worst][0]} ${GA[worst][1]} 막대가 칸 밖이에요<small>${v[worst] < LO ? LOW[worst] : HIGH[worst]}. ${v[worst] < LO ? "올려 주는 규칙을 넣어야 했어요" : "내려 주는 규칙을 넣거나 올리는 규칙을 빼야 했어요"}</small></div>` : `<div>셋 다 초록 칸이에요<small>재미도, 안심도, 새 얼굴도 딱 맞는 규칙서예요</small></div>`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, GA.map(([ic, n], j) => [`${ic} ${n}`, clamp(1 - ds[j] / 25, 0, 1)])); }, 900);
    };
    paint();
    later(() => { SFX.whoosh(); next(); }, 800);
  },
};
