// 미니게임(petsit3) "낯가림 통역사": 펫시팅에서 처음 보는 종의 첫 집 사전 만남에 붙는 사건 판(12-20 재미 재검토 5번 ②, 규칙 engine/jobs/petsit.js MG3).
// 처음 보는 동물이 몸짓을 하나씩 보인다. 몸짓마다 다가간다 · 멈춘다 · 물러난다 가운데 하나를 누른다.
// 편한 몸짓에 다가가면 한 칸 가까워진다. 경계하면 멈추고, 싫어하면 물러나야 한다. 잘못 다가가면 긴장이 오르고, 긴장이 셋이면 숨어 버린다.
// 손 냄새를 맡게 하면(네 칸) 끝. 보호자가 처음에 알려 준 몸짓 하나는 화면 위에 남아 있다.
// opts.ctx: { sp 종 키(small · bird · fish · rept · exo), an 동물 이름, pet 아이 이름 }
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, pick, shuffle, clamp, RM } from "../mg.js";

// 몸짓: [편함 calm · 경계 wary · 싫음 stress, 글]
const SIG = {
  small: { e: { 햄스터: "🐹", 토끼: "🐰", 기니피그: "🐹" }, d: "🐹", an: ["햄스터", "토끼", "기니피그"],
    calm: ["코를 씰룩이며 이쪽을 본다", "앞발로 얼굴을 쓱쓱 닦는다", "몸을 길게 쭉 펴고 눕는다", "작게 '뀨잉' 소리를 낸다", "먹이 그릇 쪽으로 슬금슬금 나온다"],
    wary: ["뒷발로 서서 귀를 쫑긋 세운다", "그 자리에서 딱 얼어붙는다", "코만 내밀고 집 안에서 지켜본다"],
    stress: ["뒷발로 바닥을 쿵 찬다", "이빨을 딱딱 부딪친다", "등을 동그랗게 말고 구석에 붙는다"] },
  bird: { d: "🦜", an: ["사랑앵무", "왕관앵무", "모란앵무"],
    calm: ["깃털을 부풀렸다가 털며 정리한다", "한쪽 발을 들어 올리고 쉰다", "부리를 사각사각 갈며 작게 지저귄다", "고개를 갸웃하며 이쪽 말을 듣는다"],
    wary: ["몸을 가늘게 세우고 이쪽만 본다", "횃대 끝으로 한 칸 옮겨 간다", "울음을 뚝 멈추고 조용해진다"],
    stress: ["날개를 들고 부리를 크게 벌린다", "꽁지를 부채처럼 펴고 쉭 소리를 낸다", "케이지 안을 퍼덕이며 빙빙 돈다"] },
  fish: { d: "🐠", an: ["열대어 수조", "새우 수조", "해수어 수조"],
    calm: ["물 위로 몰려와 입을 뻐끔댄다", "지느러미를 활짝 펴고 헤엄친다", "수초 사이를 천천히 오간다", "유리 앞에서 이쪽을 따라 움직인다"],
    wary: ["수초 뒤로 들어가 지켜본다", "한쪽 구석에 모여 가만히 떠 있다", "그림자가 지자 바닥 쪽으로 내려간다"],
    stress: ["바닥에 붙어 지느러미를 접는다", "유리에 몸을 부딪치며 마구 돈다", "수면에서 숨을 헐떡인다"] },
  rept: { d: "🦎", an: ["레오파드게코", "턱수염도마뱀", "펫테일게코"],
    calm: ["혀를 날름거리며 냄새를 맡는다", "눈을 반쯤 감고 따뜻한 바위에 엎드린다", "천천히 한 발씩 이쪽으로 걸어온다", "꼬리를 축 늘어뜨리고 쉰다"],
    wary: ["몸을 납작하게 낮추고 멈춘다", "머리를 들고 이쪽을 오래 본다", "꼬리 끝을 천천히 흔든다"],
    stress: ["턱 밑이 까맣게 부풀어 오른다", "꼬리 끝을 파르르 빠르게 떤다", "입을 크게 벌리고 쉭 소리를 낸다"] },
  exo: { d: "🦔", an: ["고슴도치", "페럿", "슈가글라이더"],
    calm: ["코를 킁킁대며 이쪽으로 온다", "가시를 눕힌 채 느긋하게 걷는다", "통통 튀며 방을 뛰어다닌다", "손바닥 냄새를 맡으려 고개를 뺀다"],
    wary: ["이마 가시를 앞으로 세운다", "멈춰 서서 귀를 쫑긋 세운다", "한 발 뒤로 물러나 이쪽을 본다"],
    stress: ["몸을 공처럼 말고 '팟팟' 소리를 낸다", "날카롭게 '쉭쉭' 소리를 낸다", "온몸 털을 세우고 뒤로 뛴다"] },
};
const PETS = ["콩이", "보리", "모모", "두부", "구름이", "토리", "망고"];
const ACT = { go: ["🤲", "다가간다"], st: ["✋", "멈춘다"], bk: ["🔙", "물러난다"] };
const RIGHT = { calm: "go", wary: "st", stress: "bk" };
const KIND_N = { calm: "편하다는 뜻", wary: "경계한다는 뜻", stress: "싫다는 뜻" };
const jo = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0 ? a : b);
const DIST = 4, STRESS = 3, BEATS = 10;
const STEPS = ["문 앞", "방 안", "한 걸음 앞", "손 닿는 데", "냄새 맡기"];

const CSS = `
.a6p3{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 10%,#3b3324,#16130e 74%);overflow:auto}
.a6p3-tip{flex:0 0 auto;background:linear-gradient(#fffef6,#f3eedc);color:#2a2620;border-radius:10px;padding:6px 9px;font-size:12.5px;font-weight:700;line-height:1.4;word-break:keep-all;box-shadow:0 3px 10px #0008}
.a6p3-tip small{display:block;font-size:11px;font-weight:900;color:#8a6f3a}
.a6p3-room{position:relative;flex:0 0 auto;height:150px;border-radius:12px;background:linear-gradient(#4a3f2c,#2c251a);border:1px solid #5a4b32;overflow:hidden}
.a6p3-an{position:absolute;right:16px;top:50%;transform:translateY(-50%);font-size:58px;line-height:1;transition:transform .25s}
.a6p3-an.hide{transform:translateY(-50%) scale(.5);opacity:.35}
.a6p3-an.jump{animation:a6p3j .35s}
.a6p3-me{position:absolute;top:50%;font-size:34px;line-height:1;transform:translate(-50%,-50%);transition:left .45s ease-out}
.a6p3-sg{position:absolute;left:8px;right:8px;bottom:7px;background:#000a;color:#fff6dd;border-radius:9px;padding:6px 9px;font-size:14px;font-weight:800;line-height:1.35;word-break:keep-all;text-align:center;min-height:42px;display:flex;align-items:center;justify-content:center}
.a6p3-sg.ok{background:#1f6a45d9}.a6p3-sg.ng{background:#8a2430d9}
.a6p3-bar{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;gap:8px;color:#f4e8cf;font-size:12px;font-weight:800}
.a6p3-bar span i{font-style:normal;letter-spacing:1px}
.a6p3-bar b{color:#ffb36b}
.a6p3-lt{flex:0 0 auto;height:5px;border-radius:3px;background:#3a3122;overflow:hidden}
.a6p3-lt i{display:block;height:100%;width:100%;background:#ffb36b;transform-origin:left}
.a6p3-act{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
.a6p3-act button{min-height:62px;background:linear-gradient(#fffdf7,#f1ecdf)!important;color:#2a2620!important;border:0!important;border-radius:11px;padding:6px 4px;font-size:13px;font-weight:900;line-height:1.25;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007}
.a6p3-act button em{display:block;font-style:normal;font-size:22px;margin-bottom:2px}
.a6p3-act button:active{transform:translateY(2px)}
.a6p3-act button:disabled{opacity:.55;box-shadow:none}
@keyframes a6p3j{30%{transform:translateY(-62%)}}
@media (max-height:640px){.a6p3-room{height:124px}.a6p3-an{font-size:48px}.a6p3-act button{min-height:54px}}
`;

export const GAME = {
  key: "petsit3", base: "petsit", n: "낯가림 통역사", desc: "처음 보는 동물의 몸짓을 읽고, 다가갈지 멈출지 물러날지 정해 손 냄새를 맡게 해요",
  how: ["처음 보는 동물이 <b>몸짓</b>을 하나씩 보여요. 그때마다 <b>다가간다 · 멈춘다 · 물러난다</b> 중 하나를 눌러요.", "<b>편한 몸짓</b>엔 다가가면 한 칸 가까워져요. <b>경계</b>하면 멈추고, <b>싫어하면</b> 물러나요. 잘못 다가가면 <b>긴장</b>이 올라요.", "네 칸 다가가 <b>손 냄새</b>를 맡게 하면 끝! 긴장이 셋이 되면 숨어 버려요. 맨 위 <b>보호자 말</b>이 힌트예요."],
  steps: () => [["👀", "몸짓 보기"], ["🤲", "다가갈까 멈출까"], ["👃", "손 냄새"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.petsit3;
    const X = (opts && opts.ctx) || {}, sp = SIG[X.sp] ? X.sp : pick(Object.keys(SIG)), S = SIG[sp];
    const an = X.an && S.an.includes(X.an) ? X.an : pick(S.an), pet = String(X.pet || pick(PETS)), emo = (S.e && S.e[an]) || S.d;
    const ezf = 1 + (ez - 1) * 0.5, BT = 4.3 * ezf, sec = 40 * ezf, title = X.name || "낯가림 통역사";
    // 보호자 힌트: 헷갈리기 쉬운 몸짓 하나(싫음 또는 경계). 이 몸짓은 판에 꼭 한 번 나온다
    const tipK = rnd() < 0.6 ? "stress" : "wary", tipT = pick(S[tipK]);
    const F = frame(host, "petsit3", title);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6p3"><div class="a6p3-tip"><small>🧑 보호자가 문 앞에서 한 말</small>"${jo(pet, "은", "는")} ${tipT} 싶으면 ${tipK === "stress" ? "싫다는 거예요. 그땐 물러나 주세요." : "아직 경계하는 거예요. 잠깐 멈춰 주세요."}"</div>
      <div class="a6p3-room"><div class="a6p3-an">${emo}</div><div class="a6p3-me">🧍</div><div class="a6p3-sg"></div></div>
      <div class="a6p3-lt"><i></i></div>
      <div class="a6p3-bar"><span>거리 <i></i></span><span>긴장 <b></b></span></div>
      <div class="a6p3-act">${Object.entries(ACT).map(([k, [e, t]]) => `<button data-a="${k}" disabled><em>${e}</em>${t}</button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6p3"), anE = IN.querySelector(".a6p3-an"), meE = IN.querySelector(".a6p3-me"), sgE = IN.querySelector(".a6p3-sg");
    const ltI = IN.querySelector(".a6p3-lt i"), dE = IN.querySelector(".a6p3-bar i"), stE = IN.querySelector(".a6p3-bar b"), B = [...IN.querySelectorAll(".a6p3-act button")];
    let d = DIST, st = 0, bi = 0, good = 0, tot = 0, phase = "wait", over = false, tm = null, lt = null, ltRaf = 0, cur = null, tipShown = false, lastK = "", calmRun = 0, hid = false, reached = false;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const show = () => {
      dE.textContent = "●".repeat(DIST - d) + "○".repeat(d) + ` ${STEPS[DIST - d]}`;
      stE.textContent = "♥".repeat(Math.max(0, STRESS - st)) + "♡".repeat(Math.min(STRESS, st)); stE.style.color = st >= 2 ? "#ff6a6a" : "#ffb36b";
      meE.style.left = `${12 + (DIST - d) * 16}%`;
      F.sc.textContent = `${DIST - d}/${DIST}칸`;
    };
    const lock = (v) => B.forEach((b) => (b.disabled = v));
    const ltStop = () => { clearTimeout(lt); cancelAnimationFrame(ltRaf); lt = null; };
    const ltGo = (len, onEnd) => { ltStop(); const t0 = performance.now(), L = len * 1000; const loop = () => { if (over || !host.isConnected) return; const k = clamp(1 - (performance.now() - t0) / L, 0, 1); ltI.style.transform = `scaleX(${k})`; if (k > 0) ltRaf = requestAnimationFrame(loop); }; ltRaf = requestAnimationFrame(loop); lt = setTimeout(() => { if (!over && host.isConnected) onEnd(); }, L); };
    // 다음 몸짓: 긴장이 높을수록 싫음이 잦고, 잘 기다려 주면 편한 몸짓이 온다. 힌트 몸짓은 앞쪽 판에 한 번 끼운다
    const nextSig = () => {
      if (!tipShown && (bi >= 2 && rnd() < 0.45 || bi >= 5)) { tipShown = true; return { k: tipK, t: tipT }; }
      let p = { calm: 0.46 - 0.1 * st, wary: 0.3, stress: 0.24 + 0.1 * st };
      if (lastK === "wary" || lastK === "stress") p = { calm: 0.6, wary: 0.22, stress: 0.18 };
      if (calmRun >= 2) p = { calm: 0.2, wary: 0.45, stress: 0.35 };
      const x = rnd() * (p.calm + p.wary + p.stress), k = x < p.calm ? "calm" : x < p.calm + p.wary ? "wary" : "stress";
      let t = pick(S[k]); if (k === tipK && t === tipT && !tipShown) tipShown = true;
      return { k, t };
    };
    const beat = () => {
      if (phase === "end") return; if (d <= 0 || st >= STRESS || bi >= BEATS) return end(false);
      cur = nextSig(); bi++; lastK = cur.k; calmRun = cur.k === "calm" ? calmRun + 1 : 0;
      sgE.className = "a6p3-sg"; sgE.textContent = `${jo(pet, "이", "가")} ${cur.t}`;
      anE.className = "a6p3-an" + (cur.k === "stress" ? " jump" : ""); phase = "play"; lock(false);
      ltGo(BT, () => act("st", true));
      if (auto) later(() => act(auto === "bad" ? (cur.k === "calm" ? "bk" : "go") : RIGHT[cur.k]), 750);
    };
    const act = (a, timeout) => {
      if (phase !== "play") return; phase = "lock"; lock(true); ltStop(); tot++;
      const k = cur.k, ok = RIGHT[k] === a, b = B.find((x) => x.dataset.a === a);
      if (ok) good++;
      let msg = "";
      if (k === "calm") { if (a === "go") { d--; msg = d <= 0 ? `${jo(pet, "이", "가")} 손 냄새를 맡았다!` : "한 걸음 다가갔다"; } else if (a === "bk") { d = Math.min(DIST, d + 1); msg = "괜히 물러났다. 편하다는 뜻이었다"; } else msg = timeout ? "머뭇거리는 사이 지나갔다" : "편하다는 뜻이었다. 다가가도 됐다"; }
      else if (k === "wary") { if (a === "go") { st++; msg = "경계하는데 다가갔다. 긴장이 올랐다"; } else if (a === "bk") { d = Math.min(DIST, d + 1); msg = "물러나 줬다. 멈추기만 해도 됐다"; } else msg = "가만히 기다려 줬다"; }
      else { if (a === "go") { st += 2; msg = "싫다는데 다가갔다. 긴장이 크게 올랐다"; } else if (a === "st") { st++; msg = "싫다는 뜻이었다. 물러났어야 했다"; } else { msg = "한 걸음 물러나 줬다. 숨이 가라앉는다"; } }
      st = Math.min(STRESS, st);
      sgE.className = "a6p3-sg " + (ok ? "ok" : "ng"); sgE.textContent = `${ok ? "○" : "✕"} ${msg}`;
      if (ok) { if (b) F.hit(b, 1, "#ffb36b"); } else F.miss(b || null);
      if (!ok && !timeout) F.msg(`${KIND_N[k]}이었어요`);
      if (st >= STRESS) { hid = true; anE.className = "a6p3-an hide"; tone(170, 0.25, "sawtooth", 0.1, -60); vib(40); }
      if (d <= 0) { reached = true; SFX.end(); if (!RM()) F.burst(anE, "#ffd166", 14); }
      show();
      later(beat, ok ? 900 : 1300);
    };
    B.forEach((b) => (b.onclick = () => act(b.dataset.a, false)));
    const end = (timeUp) => {
      if (over || phase === "end") return; const left = tm ? tm.left() : 0; if (tm) tm.stop(); ltStop(); phase = "end"; lock(true);
      if (!host.isConnected) return;
      const spd = clamp(left / sec, 0, 1), acc = tot ? good / tot : 0;
      const score = clamp(0.1 + 0.42 * acc + (reached ? 0.32 + 0.1 * spd : 0.06 * (DIST - d)) - 0.06 * st - (hid ? 0.08 : 0), 0, 1);
      const line = reached ? `<b>${DIST}칸</b> 다가가 손 냄새를 맡게 했어요 · 몸짓 <b>${good}/${tot}</b>` : hid ? `${jo(pet, "이", "가")} <b>숨어 버렸어요</b> · 몸짓 <b>${good}/${tot}</b>` : `${timeUp ? "시간이 다 갔어요" : "오늘은 여기까지"} · <b>${DIST - d}칸</b> · 몸짓 <b>${good}/${tot}</b>`;
      const extra = `<div>보호자가 알려 준 몸짓<small>"${tipT}" = ${KIND_N[tipK]}</small></div>${hid ? `<div>긴장이 셋이 됐어요<small>경계하면 멈추고, 싫어하면 물러나요</small></div>` : ""}`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["몸짓 읽기", acc], ["다가간 거리", (DIST - d) / DIST], ["긴장 낮추기", clamp(1 - st / STRESS, 0, 1)]]); }, 1100);
    };
    show(); sgE.textContent = `${an} '${pet}'. 처음 보는 아이다.`;
    later(() => { tm = timer(sec, F.bar, () => end(true)); SFX.whoosh(); beat(); }, 1400);
  },
};
