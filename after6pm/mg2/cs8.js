// 미니게임(cs8) "환승 이직술": 이직 상담 멘티가 들어온 달에 붙는 사건 판(12-20 재미 재검토 5번 ②, 규칙 engine/cs.js MG_CS.cs8).
// 멘티의 열두 달 달력이 한 칸씩 지나간다. 버튼 하나로 두 번 누른다: 지원 시작(공고 많은 달, 마감이 아닌 달) → 사표 제출(처우가 정해진 뒤, 성과급이 코앞이면 받고 나서).
// 지원하면 두 달 뒤 합격, 석 달 뒤 처우가 달력에 붙는다. 합격 전에 사표를 내면 선퇴사. 멘티는 셋.
// opts.ctx: { n 첫 멘티 이름, role 첫 멘티 연차·직무 글 }
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rnd, rint, pick, shuffle, clamp, RM } from "../mg.js";

const NAMES = ["민재", "수아", "현우", "다은", "지훈", "서영", "태민", "가은"];
const ROLES = ["5년 차 마케터", "7년 차 구매 담당", "4년 차 회계 담당", "6년 차 영업 대리", "8년 차 인사 담당", "3년 차 기획 담당", "9년 차 생산관리"];
const CLIENT = ["c037", "c045", "c077", "c039", "c033"];
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
const exPos = (ex) => { const i = EXI[ex] || 0; return `${(i % 3) * 50}% ${i >= 3 ? 70.3125 : 0}%`; };
const SEASON = [3, 4, 9, 10], LEN = 12, ROUNDS = 3;
const SAY = {
  crunch: ["이번 달은 마감이라 야근만 해요", "프로젝트 막바지예요. 면접 잡기 어려워요", "결산 달이라 정신이 없어요"],
  season: ["요즘 공고가 꽤 올라와요", "헤드헌터 연락이 부쩍 늘었어요", "보던 회사가 경력 공고를 냈어요"],
  idle: ["오늘도 그냥 출근했어요", "주말에 경력기술서 조금 고쳤어요", "회사는 그냥 그래요", "점심에 공고만 훑어봤어요"],
  bait: ["팀장님이랑 또 부딪쳤어요. 그냥 그만둘까 봐요", "오늘 진짜 사표 쓰고 싶었어요", "합격하면 바로 나와도 되겠죠? 일단 쉬고 싶어요"],
};

const CSS = `
.a6c8{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2e2540,#13121f 72%);overflow:auto}
.a6c8-cl{flex:0 0 auto;display:flex;align-items:center;gap:9px;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:12px;padding:6px 9px;box-shadow:0 4px 14px #0009}
.a6c8-av{flex:0 0 auto;width:44px;height:58px;border-radius:9px;background:#3a3048 0 0/300% 346.15% no-repeat}
.a6c8-cl div.w{flex:1;min-width:0;line-height:1.35}
.a6c8-cl small{display:block;font-size:11px;color:#7a7f99;font-weight:800}
.a6c8-cl b{display:block;font-size:13.5px;word-break:keep-all;min-height:37px}
.a6c8-cl em{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:900;color:#2a1a00;background:linear-gradient(#ffe08a,#f0b43a);border-radius:8px;padding:4px 7px}
.a6c8-lg{flex:0 0 auto;font-size:11.5px;font-weight:800;color:#c9c3e6;text-align:center}
.a6c8-cal{flex:0 0 auto;display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.a6c8-cal div{position:relative;min-height:56px;background:#1f1c33;border:2px solid #2f2a4d;border-radius:9px;padding:3px 2px;text-align:center;color:#e8e4ff;transition:background .2s,border-color .2s,opacity .2s}
.a6c8-cal div small{display:block;font-size:11px;font-weight:900;color:#a9a2d6}
.a6c8-cal div span{display:block;font-size:15px;line-height:1.25;letter-spacing:-1px;min-height:19px}
.a6c8-cal div.ss{background:#26304a}
.a6c8-cal div.cr{background:#3a2228}
.a6c8-cal div.past{opacity:.45}
.a6c8-cal div.now{border-color:#ffd166;box-shadow:0 0 0 2px #ffd16655,0 0 12px #ffd16688;opacity:1}
.a6c8-cal div.ap{border-color:#7fb2ff}
.a6c8-cal div.qt{border-color:#ff8fa3}
.a6c8-st{flex:0 0 auto;display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#e8e4ff}
.a6c8-st b{color:#ffd166}
.a6c8-go{min-height:52px;font-size:16px!important}
@media (max-height:640px){.a6c8-cal div{min-height:48px}.a6c8-cl b{min-height:0}}
`;

export const GAME = {
  key: "cs8", base: "cs", n: "환승 이직술", desc: "멘티의 달력을 보고 지원할 달과 사표 낼 달을 딱 맞춰 눌러요",
  how: ["멘티의 <b>열두 달 달력</b>이 한 칸씩 지나가요. <b>📢 공고 많은 달</b> · <b>🔥 마감</b> · <b>💰 성과급</b>을 봐요.", "공고 많은 달, 마감이 아닐 때 <b>지원 시작</b>! 두 달 뒤 <b>🎉 합격</b>, 석 달 뒤 <b>✍ 처우</b>가 정해져요.", "사표는 <b>처우가 정해진 뒤</b>에. 성과급이 코앞이면 받고 나서! 합격 전에 내면 <b>선퇴사</b>예요. 멘티는 셋."],
  steps: () => [["📅", "달력 보기"], ["📨", "지원 시작"], ["📮", "사표는 처우 뒤"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.cs8;
    const X = (opts && opts.ctx) || {}, ezf = 1 + (ez - 1) * 0.5, STEP = 1.1 * ezf, sec = 50 * ezf, title = X.name || "환승 이직술";
    const names = shuffle(NAMES.filter((n) => n !== X.n)), roles = shuffle(ROLES), faces = shuffle(CLIENT);
    const who = Array.from({ length: ROUNDS }, (_, k) => ({ n: k === 0 && X.n ? String(X.n) : names[k], role: k === 0 && X.role ? String(X.role) : roles[k], face: faces[k % faces.length] }));
    // 달력 한 장: 시작 달 m0 · 마감 두 달 c · 성과급 b. 첫 칸은 공고 많은 달이 아니고, 1~7칸 안에 '공고 많고 마감 아닌 달'이 꼭 있다
    const mk = () => {
      for (let tries = 0; tries < 200; tries++) {
        const m0 = 1 + rint(12), mon = Array.from({ length: LEN }, (_, i) => ((m0 + i - 1) % 12) + 1), c = 1 + rint(8), b = 5 + rint(6);
        const ss = (i) => SEASON.includes(mon[i]), cr = (i) => i === c || i === c + 1;
        if (ss(0)) continue;
        const good = []; for (let i = 1; i <= 7; i++) if (ss(i) && !cr(i)) good.push(i);
        if (!good.length) continue;
        return { mon, c, b, ss, cr, good };
      }
      return { mon: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], c: 5, b: 6, ss: (i) => [2, 3, 8, 9].includes(i), cr: (i) => i === 5 || i === 6, good: [2, 3] };
    };
    const F = frame(host, "cs8", title, "", "", `<button class="mg-btn gold a6c8-go" data-go disabled>📨 지원 시작</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6c8"><div class="a6c8-cl"><div class="a6c8-av"></div><div class="w"><small></small><b></b></div><em></em></div>
      <div class="a6c8-lg">📢 공고 많음 · 🔥 마감 · 💰 성과급</div>
      <div class="a6c8-cal">${Array.from({ length: LEN }, () => "<div><small></small><span></span></div>").join("")}</div>
      <div class="a6c8-st"><span>지원 <b data-a>—</b></span><span>사표 <b data-q>—</b></span></div></div>`);
    const IN = F.stage.querySelector(".a6c8"), av = IN.querySelector(".a6c8-av"), nmE = IN.querySelector(".a6c8-cl small"), sayE = IN.querySelector(".a6c8-cl b"), tagE = IN.querySelector(".a6c8-cl em");
    const cells = [...IN.querySelectorAll(".a6c8-cal div")], aE = IN.querySelector("[data-a]"), qE = IN.querySelector("[data-q]"), go = F.foot.querySelector("[data-go]");
    let ri = 0, C = null, pos = -1, ap = -1, qt = -1, phase = "wait", over = false, tm = null, st = null, baitAt = -1;
    const res = [];
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const icons = (i) => {
      const L = []; if (C.ss(i)) L.push("📢"); if (C.cr(i)) L.push("🔥"); if (i === C.b) L.push("💰");
      if (ap >= 0) { if (i === ap) L.push("📨"); if (i === ap + 2) L.push("🎉"); if (i === ap + 3) L.push("✍"); }
      if (i === qt) L.push("📮");
      return L.join("");
    };
    const draw = () => {
      cells.forEach((e, i) => {
        e.className = [C.ss(i) ? "ss" : "", C.cr(i) ? "cr" : "", i < pos ? "past" : "", i === pos ? "now" : "", i === ap ? "ap" : "", i === qt ? "qt" : ""].filter(Boolean).join(" ");
        e.querySelector("small").textContent = `${C.mon[i]}월`; e.querySelector("span").textContent = icons(i);
      });
      aE.textContent = ap >= 0 ? `${C.mon[ap]}월` : "—"; qE.textContent = qt >= 0 ? `${C.mon[qt]}월` : "—";
      F.sc.textContent = `${Math.min(ri + 1, ROUNDS)}/${ROUNDS}명`;
    };
    const ideal = () => (C.b >= ap + 3 && C.b <= ap + 5 ? C.b : ap + 3);
    const say = (i) => {
      if (ap < 0) return C.cr(i) ? pick(SAY.crunch) : C.ss(i) ? pick(SAY.season) : pick(SAY.idle);
      if (i === baitAt) return pick(SAY.bait);
      if (i === ap + 1) return "서류 붙었어요! 다음 주에 면접 봐요";
      if (i === ap + 2) return "최종 합격 문자 왔어요!! 처우는 다음 달에 정한대요";
      if (i === ap + 3) return C.b > i && C.b <= ap + 5 ? "처우 정해졌어요. 근데 성과급이 곧이에요" : "처우 정해졌어요. 계약서도 받았어요";
      if (i === C.b && i > ap + 2) return "성과급 들어왔어요 ㅎㅎ";
      if (i === C.b - 1 && i >= ap + 3) return "다음 달이 성과급 나오는 달이에요";
      return C.cr(i) ? pick(SAY.crunch) : "새 회사가 입사일을 물어봐요";
    };
    const evalAp = (p) => (C.ss(p) && !C.cr(p) ? [1, "공고 많은 달에 딱 맞춰 냈다"] : C.ss(p) ? [0.3, "공고는 많았는데 마감 중이라 면접 틈이 없었다"] : C.ss(p + 1) ? [0.3, "한 달 일렀다. 공고가 적은 달이었다"] : [0, "공고가 거의 없는 달에 냈다"]);
    const evalQt = (q) => { const I = ideal(); return q < ap + 2 ? [0, "선퇴사! 합격 전에 사표를 냈다"] : q === ap + 2 ? [0.3, "처우가 정해지기 전에 냈다"] : q < I ? [0.5, "성과급을 코앞에 두고 나왔다"] : q === I ? [1, "처우 뒤, 딱 맞는 달에 냈다"] : q === I + 1 ? [0.6, "입사일이 한 달 밀렸다"] : [0.25, "새 회사가 기다리다 지쳤다"]; };
    const startRound = () => {
      if (phase === "end") return; if (ri >= ROUNDS) return end(false);
      C = mk(); pos = -1; ap = -1; qt = -1; baitAt = -1; const W = who[ri];
      av.style.backgroundImage = `url(img/body/${W.face}.webp)`; av.style.backgroundPosition = exPos("neutral");
      nmE.textContent = `${W.n} · ${W.role}`; sayE.textContent = `"이직하고 싶어요. 언제 움직이면 좋을까요?"`; tagE.textContent = `${ri + 1}/${ROUNDS}`;
      go.textContent = "📨 지원 시작"; go.disabled = true; phase = "play"; draw();
      later(tick, 700);
    };
    const tick = () => {
      if (phase !== "play") return;
      pos++;
      if (pos >= LEN) return roundEnd();
      if (ap >= 0 && baitAt < 0 && pos === ap + 1 && rnd() < 0.6) baitAt = pos; /* 합격 전 한 달에 '그냥 그만둘까' 문자 */
      sayE.textContent = `"${say(pos)}"`; av.style.backgroundPosition = exPos(pos === baitAt ? "angry" : C.cr(pos) ? "sad" : pos === ap + 2 || pos === C.b ? "smile" : "neutral");
      go.disabled = false; draw(); SFX.tick();
      if (auto) {
        const want = auto === "bad" ? (ap < 0 ? 0 : ap + 1) : ap < 0 ? C.good[0] : ideal();
        if (pos === want) later(press, 400);
      }
      st = setTimeout(() => { if (!over && host.isConnected) tick(); }, STEP * 1000);
    };
    const press = () => {
      if (phase !== "play" || pos < 0 || pos >= LEN) return;
      if (ap < 0) {
        ap = pos; const [v, t] = evalAp(ap); C.av = v; F.msg(t); if (v >= 1) F.hit(go, 1, "#ffd166"); else F.miss(go);
        go.textContent = "📮 사표 제출"; draw(); return;
      }
      if (pos === ap) return;
      qt = pos; clearTimeout(st); const [v, t] = evalQt(qt); C.qv = v; F.msg(t);
      if (v >= 1) { F.hit(go, 1, "#ffd166"); av.style.backgroundPosition = exPos("smile"); sayE.textContent = `"입사일 맞춰서 냈어요. 공백 없이 갈아탔어요!"`; }
      else { F.miss(go); av.style.backgroundPosition = exPos(v === 0 ? "surprised" : "sad"); sayE.textContent = v === 0 ? `"…합격 전에 내 버렸어요. 이제 어떡하죠?"` : `"${t}"`; if (v === 0) { tone(170, 0.25, "sawtooth", 0.1, -60); vib(40); } }
      go.disabled = true; draw(); later(roundEnd, 1300);
    };
    go.onclick = press;
    const roundEnd = () => {
      if (phase !== "play") return; clearTimeout(st); phase = "lock"; go.disabled = true;
      const a = ap >= 0 ? C.av : 0, q = qt >= 0 ? C.qv : 0; res.push({ a, q, miss: ap < 0 ? "ap" : qt < 0 ? "qt" : "" });
      if (ap < 0) { F.msg("지원할 때를 놓쳤어요"); sayE.textContent = `"올해도 그냥 지나갔네요…"`; }
      else if (qt < 0) { F.msg("사표 낼 때를 놓쳤어요"); sayE.textContent = `"입사일을 못 정해서 합격이 날아갔어요"`; }
      ri++; later(() => { phase = "wait"; startRound(); }, ap < 0 || qt < 0 ? 1300 : 300);
    };
    const end = (timeUp) => {
      if (over || phase === "end") return; if (tm) tm.stop(); clearTimeout(st); phase = "end"; go.disabled = true;
      if (!host.isConnected) return;
      if (C && res.length === ri && ri < ROUNDS) res.push({ a: ap >= 0 ? C.av || 0 : 0, q: qt >= 0 ? C.qv || 0 : 0, miss: "time" }); /* 시간이 다 간 판: 그 멘티는 한 데까지 */
      while (res.length < ROUNDS) res.push({ a: 0, q: 0, miss: "time" });
      const rs = res.map((x) => 0.5 * x.a + 0.5 * x.q), avg = rs.reduce((p, v) => p + v, 0) / ROUNDS, apN = res.filter((x) => x.a >= 1).length, qN = res.filter((x) => x.q >= 1).length, early = res.filter((x) => x.miss === "" && x.q === 0).length;
      const score = clamp(0.02 + 0.96 * avg, 0, 1);
      const line = `지원 타이밍 <b>${apN}/${ROUNDS}</b> · 사표 타이밍 <b>${qN}/${ROUNDS}</b>${timeUp ? " (시간 초과)" : ""}`;
      const extra = `${early ? `<div>선퇴사 ${early}명<small>사표는 합격 · 처우가 정해진 뒤에 내요</small></div>` : ""}<div>환승 이직<small>공고 많은 달에 지원, 처우 뒤에 사표. 성과급이 한두 달 안이면 받고 나와요</small></div>`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["지원 타이밍", apN / ROUNDS], ["사표 타이밍", qN / ROUNDS], ["선퇴사 막기", clamp(1 - early / ROUNDS, 0, 1)]]); }, 1000);
    };
    later(() => { tm = timer(sec, F.bar, () => end(true)); SFX.whoosh(); startRound(); }, 800);
  },
};
