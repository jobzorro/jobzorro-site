// 미니게임(club2) "얼굴과 이름": 취미 모임이 정기 모임 단계가 된 뒤, 큰 모임 날에 나오는 기억 판(12-19 미니게임 페이즈 21번. 규칙 engine/mg_phase.js).
// 새 회원 다섯 명이 한 명씩 인사한다(이름 · 하는 일 · 좋아하는 것). 뒤풀이에서 얼굴이 다시 나오면 이름을 넷 중에, 좋아하는 것을 셋 중에 고른다.
// 보기: 이름 = 정답 + 다른 새 회원 둘 + 단골 한 명(성이나 이름이 같은 사람). 좋아하는 것 = 정답 + 다른 새 회원 것 + 아무도 말하지 않은 것.
// 점수: 이름 하나 0.11 · 좋아하는 것 하나 0.09 (열 문제 = 1.0)에 남은 시간 0.96~1.0 을 곱한다. 아홉 개 이상이어야 0.85 를 넘는다. opts.ctx 는 쓰지 않는다.
// 시간: 인사 2.2초 × 5 + 뒤풀이 30초. 자동 조작 window.__mgdbg.club2 = "good"(다 맞힘) · "bad"(다 틀림) · "half"(이름만 맞힘).
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

// 이름: 성 + 두 글자. 실제 유명인과 겹치는 조합은 BAN 으로 뺀다(성과 이름 첫 글자가 같은 조합도 뺀다)
const SUR = ["강", "권", "남", "문", "배", "서", "손", "신", "안", "양", "엄", "오", "유", "윤", "임", "장", "전", "정", "조", "주", "차", "최", "하", "한", "허", "홍", "황"];
const GIV = ["다온", "해솔", "하람", "시우", "현서", "영서", "도경", "서율", "라온", "새봄", "채운", "단비", "누리", "다래", "여울", "은솔", "세온", "서담", "윤슬", "채이", "유담", "하진"];
const BAN = ["홍라온", "배누리", "정다래", "허세온", "양다래", "배채운", "안채운", "안새봄", "전단비"]; /* 유명인과 겹치거나 다른 낱말로 읽히는 조합 */
const FIX = [["한", "다온"], ["오", "해솔"], ["문", "시우"], ["권", "영서"], ["장", "누리"]];
const JOBS = ["은행 창구 직원", "초등학교 선생님", "동네 빵집 사장", "병원 간호사", "앱 개발자", "웹툰 작가", "택배 기사", "헬스 트레이너", "동네 약사", "세무 사무소 직원", "꽃집 사장", "시내버스 기사", "대학원생", "카페 매니저", "구청 공무원", "인테리어 기사", "동물병원 수의사", "사진관 사장", "출판 번역가", "한식당 요리사", "보험 설계사", "학원 강사"];
const LIKES = [["🏕️", "캠핑"], ["🧗", "클라이밍"], ["🎲", "보드게임"], ["☕", "드립 커피"], ["🍜", "라멘 맛집"], ["🎸", "기타 연주"], ["🐈", "고양이"], ["🪴", "식물 키우기"], ["🎬", "옛날 영화"], ["🧶", "뜨개질"], ["🚲", "자전거"], ["🍞", "빵 굽기"], ["🎣", "낚시"], ["📷", "필름 사진"], ["🏊", "수영"], ["🧩", "퍼즐"], ["🎤", "노래방"], ["⛰️", "등산"]];
const FACES = ["c010", "c013", "c020", "c028", "c031", "c037", "c039", "c044", "c052", "c054", "c055", "c057", "c061", "c063"];
const TINT = ["#ffb86b", "#7fd4ff", "#9be36a", "#ff9ecb", "#c9a7ff"];
const GREET = ["안녕하세요, 처음 왔어요!", "반갑습니다!", "잘 부탁드려요.", "친구 소개로 왔어요.", "모집 글 보고 왔어요.", "떨리네요. 반가워요!", "오래 기다린 모임이에요."];
const ASK = ["저 기억하세요?", "아까 인사드렸죠!", "한 잔 받으세요!", "제 이름 뭐였게요?", "옆자리 앉아도 돼요?"];
const N_OK = ["제 이름을 기억하시네요!", "와, 벌써 외우셨어요?", "맞아요! 기억해 주셨네요."];
const L_OK = ["그것도 기억하세요? 다음에 같이 해요!", "맞아요! 얘기가 통하네요.", "와, 그걸 들어 주셨네요!"];
const N = 5, SEC = 30, T_IN = 2200; /* 뒤풀이 시간(초) · 한 명 인사(밀리초) */
const EXI = { neutral: 0, smile: 1, sad: 2, angry: 3, blush: 4, surprised: 5 };
// 얼굴만 크게: 그림 한 장(가로 3칸 × 세로 2줄)을 칸 폭의 420% 로 키워 머리 쪽만 보이게 한다(칸은 1 : 1.15)
const fpos = (ex) => { const i = EXI[ex] || 0; return `${[6.25, 50, 93.75][i % 3]}% ${i >= 3 ? 61.17 : 0}%`; };
const hasB = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 > 0; };
const ie = (w) => w + (hasB(w) ? "이에요" : "예요");
const okName = (s, g) => s !== g[0] && !BAN.includes(s + g);

// 한 판: 새 회원 다섯(성 · 이름 첫 글자 · 끝 글자가 서로 다르다)과 보기
function deal() {
  let P = null;
  for (let t = 0; t < 60 && !P; t++) {
    const ss = shuffle(SUR).slice(0, N), gs = [];
    for (const g of shuffle(GIV)) if (gs.length < N && !gs.some((x) => x[0] === g[0] || x[1] === g[1])) gs.push(g);
    if (gs.length === N && ss.every((s, i) => okName(s, gs[i]))) P = ss.map((s, i) => ({ s, g: gs[i] }));
  }
  if (!P) P = FIX.map(([s, g]) => ({ s, g }));
  const jobs = shuffle(JOBS), likes = shuffle(LIKES), faces = shuffle(FACES), tint = shuffle(TINT), greet = shuffle(GREET);
  P.forEach((p, i) => { p.i = i; p.nm = p.s + p.g; p.job = jobs[i]; p.lk = likes[i]; p.face = faces[i]; p.tc = tint[i]; p.hi = greet[i]; });
  const restG = GIV.filter((g) => !P.some((p) => p.g === g)), restS = SUR.filter((s) => !P.some((p) => p.s === s)), outL = likes.slice(N);
  P.forEach((p) => {
    let near = "";
    for (let t = 0; t < 30 && !near; t++) {
      let s = p.s, g = p.g;
      if (rint(2)) { const sim = restG.filter((x) => x[0] === p.g[0] || x[1] === p.g[1]); g = sim.length && rint(5) < 2 ? pick(sim) : pick(restG); } else s = pick(restS);
      if (okName(s, g)) near = s + g;
    }
    const others = shuffle(P.filter((x) => x !== p));
    p.nOpts = shuffle([p.nm, others[0].nm, others[1].nm, near || others[2].nm]);
    p.lOpts = shuffle([p.lk, others[3].lk, pick(outL)]);
  });
  return P;
}

const CSS = `
.a6fn{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#3a2a35,#141427 72%);overflow:auto;user-select:none;-webkit-user-select:none}
.a6fn-dots{flex:0 0 auto;display:flex;justify-content:center;gap:9px;padding-top:2px}
.a6fn-dots i{width:36px;height:36px;border-radius:50%;border:3px solid #4a4f72;background:#23263f 6.25% 0/420% auto no-repeat;opacity:.4;transition:opacity .2s,transform .2s}
.a6fn-dots i.seen{opacity:1;background-color:#f4f1ea}
.a6fn-dots i.now{transform:scale(1.14);box-shadow:0 0 0 2px #ffd166}
.a6fn-dots i.ok{border-color:#3cbf7a}.a6fn-dots i.so{border-color:#e0a030}.a6fn-dots i.ng{border-color:#ff5a6a}
.a6fn-card{flex:0 0 auto;display:flex;align-items:center;gap:11px;background:linear-gradient(#fffefb,#f2efe6);color:#1d1d22;border-radius:14px;padding:9px 11px;box-shadow:0 4px 14px #0009;animation:a6fnin .25s ease-out both}
.a6fn-f{flex:0 0 auto;width:96px;aspect-ratio:1/1.15;border-radius:12px;border:3px solid var(--tc,#ffb86b);background:#f4f1ea 6.25% 0/420% auto no-repeat}
.a6fn-w{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px;line-height:1.35}
.a6fn-w small{font-size:12.5px;font-weight:800;color:#6a4a1a;background:#ffefc9;border-radius:10px;padding:4px 9px;word-break:keep-all;min-height:26px}
.a6fn-w small.ok{background:#d8f7e6;color:#145f3a}.a6fn-w small.ng{background:#ffe1e5;color:#8f1d2a}
.a6fn-w b{font-size:24px;font-weight:900;letter-spacing:1px;line-height:1.25}
.a6fn-w b.ok{color:#1f9a5c}.a6fn-w b.ng{color:#c8323f}.a6fn-w b.q{color:#b9b3a4}
.a6fn-w span{font-size:13.5px;font-weight:800;color:#3a3d52;word-break:keep-all}
.a6fn-w span i{font-style:normal;font-size:11px;font-weight:800;color:#8a8fa8;margin-right:6px}
.a6fn.in .a6fn-card{flex-direction:column;margin:auto 0;padding:14px 12px 16px}
.a6fn.in .a6fn-f{width:150px}
.a6fn.in .a6fn-w{flex:0 0 auto;align-items:center;text-align:center;gap:4px}
.a6fn.in .a6fn-w b{font-size:32px}
.a6fn.in .a6fn-w span{font-size:16px}
.a6fn.in .a6fn-w span i{font-size:12px}
.a6fn-q{flex:0 0 auto;margin-top:auto;text-align:center;color:#fff;font-size:15.5px;font-weight:900;min-height:23px;word-break:keep-all}
.a6fn.in .a6fn-q{margin-top:0;color:#e8c9a8;font-size:13.5px}
.a6fn-q em{font-style:normal;color:#ffd166;margin-right:7px}
.a6fn-op{flex:1 1 auto;min-height:118px;max-height:190px;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px}
.a6fn-op.l3{grid-template-columns:1fr 1fr 1fr;min-height:76px;max-height:118px}
.a6fn.in .a6fn-op{display:none}
.a6fn-op button{min-width:0;min-height:52px;background:linear-gradient(#fffdf7,#f1ecdf)!important;color:#2a2620!important;border:0!important;border-radius:12px;padding:6px;font-size:19px;font-weight:900;line-height:1.3;word-break:keep-all;box-shadow:0 3px 0 #bdb39c,0 4px 10px #0007;animation:a6fnin .2s ease-out both}
.a6fn-op.l3 button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:13.5px;padding:6px 3px}
.a6fn-op.l3 button u{text-decoration:none;font-size:25px;line-height:1.1}
.a6fn-op button:active{transform:translateY(2px)}
.a6fn-op button:disabled{opacity:1}
.a6fn-op button.ok{background:linear-gradient(#e6fff0,#b9f0d0)!important;box-shadow:inset 0 0 0 3px #1f9a5c}
.a6fn-op button.ng{background:linear-gradient(#ffe9ec,#ffc4cc)!important;box-shadow:inset 0 0 0 3px #e0312f}
.a6fn-op button.an{box-shadow:inset 0 0 0 3px #1f9a5c}
@keyframes a6fnin{from{transform:translateY(8px);opacity:0}}
@media (max-height:640px){.a6fn{gap:6px}.a6fn-f{width:80px}.a6fn.in .a6fn-f{width:94px}.a6fn.in .a6fn-card{padding:9px 12px 10px}.a6fn.in .a6fn-w{gap:2px}.a6fn.in .a6fn-w b{font-size:25px}.a6fn.in .a6fn-w span{font-size:14.5px}.a6fn-dots i{width:30px;height:30px}.a6fn-op{min-height:100px}.a6fn-op button{min-height:44px;font-size:17px}.a6fn-op.l3{min-height:66px}}
`;

export const GAME = {
  key: "club2", base: "club", n: "얼굴과 이름", desc: "새로 온 다섯 명의 이름과 좋아하는 것을 외워 불러 줘요", jc: "#ffb86b",
  how: ["새 회원 <b>다섯 명</b>이 한 명씩 인사해요. <b>얼굴 · 이름 · 좋아하는 것</b>을 외워 둬요.", "뒤풀이에서 얼굴이 다시 나와요. <b>이름</b>을 넷 중에, 이어서 <b>좋아하는 것</b>을 셋 중에 골라요.", "다른 회원 이름과 <b>단골 이름</b>이 섞여 있어요. 열 문제 중 <b>아홉 개</b>는 맞혀야 다들 활짝 웃어요."],
  steps: () => [["👋", "인사 듣기"], ["🙂", "이름 부르기"], ["💛", "좋아하는 것"]],
  css: CSS,
  run(host, ez, finish) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.club2;
    const ezf = 1 + (ez - 1) * 0.5, tIn = T_IN * ezf, sec = SEC * ezf, P = deal(), order = shuffle(P.map((p) => p.i));
    const F = frame(host, "club2", "얼굴과 이름");
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6fn in"><div class="a6fn-dots">${P.map(() => "<i></i>").join("")}</div><div class="a6fn-card"><div class="a6fn-f"></div><div class="a6fn-w"></div></div><div class="a6fn-q"></div><div class="a6fn-op"></div></div>`);
    const IN = F.stage.querySelector(".a6fn"), dots = [...IN.querySelectorAll(".a6fn-dots i")], card = IN.querySelector(".a6fn-card"), fEl = IN.querySelector(".a6fn-f"), W = IN.querySelector(".a6fn-w"), Q = IN.querySelector(".a6fn-q"), OP = IN.querySelector(".a6fn-op");
    const res = P.map(() => ({ n: null, l: null })); /* 고른 이름 · 고른 좋아하는 것(안 물었으면 null) */
    let qi = -1, cur = null, phase = "in", done = false, over = false, tm = null;
    const later = (fn, ms) => setTimeout(() => { if (!done && !over && host.isConnected) fn(); }, ms);
    const url = (p) => `url(img/body/${p.face}.webp)`;
    const face = (p, ex) => { fEl.style.backgroundImage = url(p); fEl.style.backgroundPosition = fpos(ex); fEl.style.setProperty("--tc", p.tc); };
    const pop = () => { if (RM()) return; card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; };
    const mark = (i) => dots.forEach((d, k) => d.classList.toggle("now", k === i));
    P.forEach((p) => { try { const im = new Image(); im.src = `img/body/${p.face}.webp`; } catch (e) {} });

    // 1) 인사: 한 명씩
    const intro = (k) => {
      if (k >= N) return party();
      const p = P[k]; card.style.visibility = ""; pop(); face(p, "smile"); mark(k);
      dots[k].classList.add("seen"); dots[k].style.backgroundImage = url(p); dots[k].style.borderColor = p.tc;
      W.innerHTML = `<small>"${p.hi}"</small><b>${p.nm}</b><span><i>하는 일</i>${p.job}</span><span><i>좋아하는 것</i>${p.lk[0]} ${p.lk[1]}</span>`;
      Q.textContent = "얼굴 · 이름 · 좋아하는 것을 외워요"; F.sc.textContent = `인사 ${k + 1}/${N}`; SFX.pop();
      later(() => intro(k + 1), tIn);
    };
    // 2) 뒤풀이: 얼굴이 다시 나온다
    const party = () => {
      phase = "lock"; mark(-1); dots.forEach((d) => (d.style.borderColor = "")); IN.classList.remove("in"); card.style.visibility = "hidden"; Q.textContent = "뒤풀이 시작! 이름을 불러 줘요"; F.sc.textContent = `0/${N}명`; SFX.go();
      later(() => { card.style.visibility = ""; tm = timer(sec, F.bar, () => end(true)); next(); }, 650);
    };
    const next = () => {
      qi++; if (qi >= N) return end(false);
      cur = P[order[qi]]; pop(); face(cur, "neutral"); mark(cur.i); F.sc.textContent = `${qi + 1}/${N}명`;
      W.innerHTML = `<small>"${pick(ASK)}"</small><b class="q">？？？</b><span><i>좋아하는 것</i><u style="text-decoration:none">？</u></span>`;
      ask("n");
    };
    const ask = (kind) => {
      const isN = kind === "n", right = isN ? cur.nm : cur.lk[1], say = W.querySelector("small");
      Q.innerHTML = `<em>${qi + 1}/${N}</em>${isN ? "이 회원의 이름은?" : "이 회원이 좋아하는 것은?"}`;
      OP.className = "a6fn-op" + (isN ? "" : " l3");
      OP.innerHTML = isN ? cur.nOpts.map((n) => `<button data-v="${n}">${n}</button>`).join("") : cur.lOpts.map((l) => `<button data-v="${l[1]}"><u>${l[0]}</u>${l[1]}</button>`).join("");
      const btns = [...OP.querySelectorAll("button")];
      const choose = (b) => {
        if (phase !== "play" || done || !b) return; phase = "lock"; btns.forEach((x) => (x.disabled = true));
        const good = b.dataset.v === right; res[cur.i][kind] = b.dataset.v;
        b.classList.add(good ? "ok" : "ng"); if (!good) { const a = btns.find((x) => x.dataset.v === right); if (a) a.classList.add("an"); }
        say.className = good ? "ok" : "ng";
        if (isN) { const nb = W.querySelector("b"); nb.textContent = cur.nm; nb.className = good ? "ok" : "ng"; say.textContent = good ? `"${pick(N_OK)}"` : `"${pick([`아… 저는 ${ie(cur.nm)}.`, `하하… ${cur.nm}인데요.`, `어… ${ie(cur.nm)}…`])}"`; }
        else { W.querySelector("span u").textContent = `${cur.lk[0]} ${cur.lk[1]}`; say.textContent = good ? `"${pick(L_OK)}"` : `"${pick([`음… 저는 ${cur.lk[1]} 얘기를 했는데요.`, `아, 저는 ${cur.lk[1]} 쪽이에요…`, `하하, ${cur.lk[1]}인데… 괜찮아요.`])}"`; }
        face(cur, good ? (isN ? "smile" : "blush") : "sad");
        if (good) F.hit(b, 1, "#5fe0a0"); else F.miss(b);
        if (!isN) { const r = res[cur.i], c = (r.n === cur.nm) + (r.l === cur.lk[1]); dots[cur.i].classList.add(c === 2 ? "ok" : c === 1 ? "so" : "ng"); }
        later(() => (isN ? ask("l") : next()), isN ? (good ? 350 : 550) : 650);
      };
      btns.forEach((b) => (b.onclick = () => choose(b)));
      phase = "play";
      if (auto) later(() => { const ok = auto === "good" || (auto === "half" && isN); choose(btns.find((x) => (x.dataset.v === right) === ok)); }, 420);
    };
    const end = (timeUp) => {
      if (done) return; done = true; phase = "end";
      const left = tm ? tm.left() : 0; if (tm) tm.stop(); OP.querySelectorAll("button").forEach((b) => (b.disabled = true)); mark(-1);
      if (!host.isConnected) return;
      const nOk = P.filter((p) => res[p.i].n === p.nm).length, lOk = P.filter((p) => res[p.i].l === p.lk[1]).length, spd = clamp(left / sec, 0, 1);
      const score = clamp(((nOk * 11 + lOk * 9) / 100) * (0.96 + 0.04 * spd), 0, 1);
      const lkT = (t) => { const l = LIKES.find((x) => x[1] === t); return l ? `${l[0]} ${l[1]}` : t; };
      const extra = P.filter((p) => res[p.i].n !== p.nm || res[p.i].l !== p.lk[1]).map((p) => { const r = res[p.i], a = [];
        if (!r.n && !r.l) return `<div>${p.nm} · ${p.job}<br><em>${p.lk[0]} ${p.lk[1]}</em><small>뒤풀이에서 말을 못 걸었어요</small></div>`;
        if (r.n !== p.nm) a.push(`<s>${r.n}</s> <em>${p.nm}</em>`);
        if (r.l !== p.lk[1]) a.push(r.l ? `<s>${lkT(r.l)}</s> <em>${p.lk[0]} ${p.lk[1]}</em>` : `<em>${p.lk[0]} ${p.lk[1]}</em>`);
        return `<div>${p.nm} · ${p.job}<br>${a.join(" · ")}</div>`; }).join("");
      if (timeUp) { Q.textContent = "뒤풀이가 끝났어요"; tone(300, 0.18, "triangle", 0.1, -90); vib(20); }
      else if (nOk + lOk >= 9) { Q.textContent = "다들 활짝 웃어요"; SFX.end(); if (!RM()) F.burst(fEl, "#ffd166", 14); }
      else Q.textContent = "뒤풀이가 끝났어요";
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, `이름 <b>${nOk}/${N}</b> · 좋아하는 것 <b>${lOk}/${N}</b>${timeUp ? " (시간 초과)" : ""}`, extra, [["이름", nOk / N], ["좋아하는 것", lOk / N], ["떠올린 속도", spd]]); }, 800);
    };
    card.style.visibility = "hidden"; Q.textContent = "새 회원 다섯 명이 인사해요";
    later(() => intro(0), 400);
  },
};
