// 미니게임(tarot4) "해명빨 댓글창": 타로 상담에 논란 바람이 분 달에 붙는 사건 판(12-19 미니게임 페이즈 10번. 규칙 engine/mg_phase.js).
// 내 계정 댓글 창에 의심 댓글 다섯 개가 하나씩 뜬다. 댓글이 묻는 것에 맞는 증거 카드(환불 기록 · 손님 후기 · 상담 원칙 글 · '모른다고 말한 날')를 눌러 붙인다.
// 다섯 개 중 한두 개는 싸움 거는 댓글이다. 여기에는 아무것도 붙이지 않고 '넘긴다'가 정답. 증거를 붙이면 캡처가 돌아 더 크게 깎인다.
// 맞으면 지켜보던 사람의 좋아요가 오르고, 틀리면 댓글이 더 달린다(연출만). 조작은 누르기뿐.
// opts.ctx: { job: "tarot" } (쓰지 않는다. 없어도 돈다)   시험: window.__mgdbg.tarot4 = "good" | "bad" | "mid"
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, shuffle, clamp, RM } from "../mg.js";

const N = 5, SEC = 35;
const EV = {
  refund: { e: "🧾", n: "환불 기록", s: "돌려준 내역" },
  review: { e: "💌", n: "손님 후기", s: "받아 본 사람의 글" },
  rule: { e: "📜", n: "상담 원칙 글", s: "하는 것 · 안 하는 것" },
  dunno: { e: "🤷", n: "'모른다고 말한 날'", s: "모른다고 답한 기록" },
};
// 의심 댓글: 증거마다 다섯 벌
const ASK = {
  refund: ["틀리면 돈은 돌려주나요?", "마음에 안 들면 환불은 되긴 해요?", "돈 받고 나면 끝 아니에요? 돌려준 적은 있어요?", "환불해 줬다는 얘기는 한 번도 못 들었는데요.", "상담이 엉망이어도 낸 돈은 못 받는 거죠?"],
  review: ["후기는 다 짜고 치는 거 아닌가요?", "진짜로 받아 본 사람이 있긴 해요?", "좋았다는 글, 다 지인이 써 준 거죠?", "실제 손님 얘기는 어디서 볼 수 있어요?", "받고 나서 도움 됐다는 사람을 본 적이 없어요."],
  rule: ["상담하는 기준이 있긴 해요?", "그날 기분대로 아무 말이나 하는 거 아니에요?", "겁주는 말로 더 팔지 않는다는 약속이라도 있어요?", "어디까지 봐 주고 어디부터 안 보는지 정해 놨어요?", "손님한테 하면 안 되는 말, 정해 둔 게 있어요?"],
  dunno: ["미래를 안다고 하는 거잖아요.", "붙을지 떨어질지 다 맞힌다면서요?", "카드가 다 알려 준다고 파는 거죠?", "모르는 것도 아는 척하는 거 아니에요?", "모르겠다고 말해 본 적은 있어요?"],
};
// 싸움 거는 댓글(비꼬기 · 시비. 욕은 없다): 일곱 벌
const TROLL = ["ㅋㅋㅋ 카드 뒤집고 돈 버는 인생 부럽네요~", "이런 데 돈 쓰는 사람도 똑같죠 뭐.", "답글 달아 봐요. 캡처해서 퍼뜨릴 테니까.", "어차피 못 받아치죠? 찔리니까 ㅋ", "뭐라고 변명하나 구경하러 왔어요~", "그 시간에 제대로 된 일이나 하시지.", "와, 아직도 이런 걸로 장사를 하네."];
const NICK = ["지나가던행인", "새벽세시", "의심많은곰", "팩트만봄", "월급루팡3년", "동네참견러", "밤고양이37", "눈팅만5년", "궁금한직장인", "커피두잔째"];
const FACE = [["🐻", "#e8c9a0"], ["🐱", "#f3b6c4"], ["🦊", "#f5c58a"], ["🐧", "#b9d3f2"], ["🐸", "#bfe6b0"], ["🐰", "#e3d0f5"], ["🦉", "#d9c7a8"], ["🐹", "#f6dba6"]];
const R_OK = ["…기록이 있네요.", "아, 그건 몰랐어요.", "확인했어요. 오해했네요.", "생각보다 꼼꼼하시네요."];
const R_NG = ["그 얘기가 아닌데요?", "동문서답이네요.", "묻는 말에 답을 해야죠."];
const R_NO = ["답이 없네요. 역시.", "피하시는 거예요?", "대답을 못 하시네요."];
const R_PASS = ["…반응이 없네. 재미없어.", "어, 안 받아 주네.", "쳇, 조용하네."];
const R_CAP = ["캡처했어요. 다들 보세요~", "오, 발끈하셨네요? 캡처!", "긴 답글 감사해요. 퍼 갑니다~"];
const W_OK = ["근거가 있네", "오, 바로 보여 주네", "침착하다", "여기는 좀 다르네"];
const W_PASS = ["안 휘말리네", "저건 넘기는 게 맞지", "조용히 지나가네"];
const W_NG = ["엥, 딴소리네", "답이 이상한데", "뭔가 숨기나?", "나도 궁금했는데 답이 없네"];
const W_CAP = ["싸움 났다, 구경 가자", "캡처 벌써 돌던데", "저기에 왜 답을 달지"];
const BASE = [0.08, 0.2, 0.33, 0.5, 0.66, 0.86];

const CSS = `
.a6tr4{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#33264d,#141224 72%);overflow:auto}
.a6tr4-top{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:800;color:#cfc6ea}
.a6tr4-pip{display:flex;align-items:center;gap:5px}
.a6tr4-pip i{width:9px;height:9px;border-radius:50%;background:#4a3f6b}
.a6tr4-pip i.now{background:#ffd166;box-shadow:0 0 0 2px #ffd16655}
.a6tr4-pip i.ok{background:#5fe0a0}
.a6tr4-pip i.ng{background:#ff6b7f}
.a6tr4-pip em{font-style:normal;margin-left:4px}
.a6tr4-cnt{display:flex;gap:10px;white-space:nowrap}
.a6tr4-cnt b{display:inline-block;transition:transform .15s,color .15s}
.a6tr4-cnt b.up{transform:scale(1.22);color:#ff9fbd}
.a6tr4-cnt b.dn{transform:scale(1.22);color:#ffb37a}
.a6tr4-cm{flex:1 1 auto;min-height:118px;display:flex;flex-direction:column;gap:6px;background:linear-gradient(#fffefb,#f1edf7);color:#1d1b26;border-radius:14px;padding:10px 12px;box-shadow:0 4px 14px #0009;border:2px solid transparent;transition:opacity .2s,border-color .15s}
.a6tr4-cm.in{animation:a6tr4in .26s ease-out both}
.a6tr4-cm.ok{border-color:#3cbf7a}
.a6tr4-cm.ng{border-color:#ff5a6a}
.a6tr4-cm.pass{opacity:.62;border-color:#8f86ad}
.a6tr4-cm.capt{border-color:#ff5a6a;background:linear-gradient(#fff3f4,#ffdfe3)}
.a6tr4-who{flex:0 0 auto;display:flex;align-items:center;gap:7px;min-width:0}
.a6tr4-who i{flex:0 0 auto;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;background:#e3d0f5}
.a6tr4-who b{font-size:12.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.a6tr4-who small{flex:0 0 auto;font-size:11px;color:#8a86a0;font-weight:700}
.a6tr4-cm p{flex:1 1 auto;margin:0;font-size:17px;font-weight:800;line-height:1.42;word-break:keep-all;overflow-wrap:anywhere}
.a6tr4-re{flex:0 0 auto;min-height:26px;display:flex;align-items:center;flex-wrap:wrap;gap:4px 7px;font-size:12.5px;font-weight:700;color:#5a5670;line-height:1.35;word-break:keep-all}
.a6tr4-re span{flex:0 0 auto;font-weight:800;border-radius:8px;padding:2px 8px;background:#e8e0ff;color:#4b2fa0}
.a6tr4-cm.ok .a6tr4-re span{background:#d3f5e2;color:#156b40}
.a6tr4-cm.ng .a6tr4-re span,.a6tr4-cm.capt .a6tr4-re span{background:#ffd6dc;color:#a3202f}
.a6tr4-cm.pass .a6tr4-re span{background:#e4e1ee;color:#5a5670}
.a6tr4-feed{flex:0 0 auto;min-height:19px;font-size:12px;font-weight:700;line-height:1.5;text-align:center;color:#bdb4dc;word-break:keep-all}
.a6tr4-feed.ok{color:#8ff0bf}
.a6tr4-feed.ng{color:#ffa3ae}
.a6tr4-hd{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr;gap:6px}
.a6tr4-hd button{display:flex;align-items:center;gap:5px;min-width:0;min-height:54px;text-align:left;background:linear-gradient(#fffdf7,#efe9f6)!important;color:#2a2433!important;border:2px solid transparent!important;border-radius:11px;padding:6px 5px;line-height:1.3;box-shadow:0 3px 0 #a99fc4,0 4px 10px #0007;animation:a6tr4pop .28s ease-out both}
.a6tr4-hd button:active{transform:translateY(2px)}
.a6tr4-hd button i{flex:0 0 auto;font-style:normal;font-size:19px}
.a6tr4-hd button span{flex:1 1 auto;min-width:0}
.a6tr4-hd button b{display:block;font-size:13px;font-weight:900;letter-spacing:-.3px;word-break:keep-all}
.a6tr4-hd button small{display:block;font-size:10.5px;font-weight:700;letter-spacing:-.3px;color:#7a7390;word-break:keep-all}
.a6tr4-hd button.ok{background:linear-gradient(#e6fff0,#c9f5dc)!important;border-color:#3cbf7a!important}
.a6tr4-hd button.ng{background:linear-gradient(#ffe9ec,#ffd0d6)!important;border-color:#ff5a6a!important}
.a6tr4-hd button.hint{border-color:#3cbf7a!important}
.a6tr4-hd button:disabled{box-shadow:0 3px 0 #a99fc4}
.mg-tarot4 .mg-foot .mg-btn{min-height:44px}
.mg-tarot4 .mg-foot .mg-btn:disabled{opacity:.55}
.mg-tarot4 .mg-foot .mg-btn.a6tr4-ok{outline:2px solid #5fe0a0;outline-offset:-2px}
.mg-tarot4 .mg-foot .mg-btn.a6tr4-ng{outline:2px solid #ff6b7f;outline-offset:-2px}
@keyframes a6tr4in{from{transform:translateY(10px);opacity:0}}
@keyframes a6tr4pop{from{transform:scale(.94);opacity:0}}
@media (max-height:640px){.a6tr4{gap:5px;padding:6px}.a6tr4-cm{min-height:96px;padding:8px 10px}.a6tr4-cm p{font-size:15.5px}.a6tr4-hd button{min-height:46px;padding:4px 7px}.a6tr4-hd button b{font-size:12.5px}.a6tr4-hd button i{font-size:18px}}
@media (prefers-reduced-motion:reduce){.a6tr4-cm.in,.a6tr4-hd button{animation:none}}
`;

export const GAME = {
  key: "tarot4", base: "tarot", jc: "#b48cff", n: "해명빨 댓글창", desc: "의심 댓글에 맞는 증거를 붙이고, 싸움 거는 댓글은 넘겨요",
  how: ["의심 댓글이 <b>다섯 개</b> 차례로 떠요. 댓글이 묻는 것에 맞는 <b>증거 카드 한 장</b>을 눌러 붙여요.", "증거는 넉 장이에요: <b>환불 기록 · 손님 후기 · 상담 원칙 글 · '모른다고 말한 날'</b>. 맞으면 지켜보던 사람의 좋아요가 올라가요.", "비꼬거나 시비 거는 댓글에는 아무것도 붙이지 말고 <b>넘긴다</b>! 증거를 붙이면 캡처가 돌아요."],
  steps: () => [["💬", "댓글 읽기"], ["📎", "맞는 증거 붙이기"], ["🙅", "싸움은 넘기기"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.tarot4;
    const sec = SEC * (1 + (ez - 1) * 0.5);
    // 판 짜기: 싸움 거는 댓글 한두 개 + 의심 댓글. 같은 증거가 두 번 필요한 판도 섞는다(지워 가며 찍지 못하게)
    const nT = 1 + rint(2), nE = N - nT, kinds = shuffle(Object.keys(EV)), ek = kinds.slice(0, nE);
    if (rint(5) < 2) ek[nE - 1] = ek[0];
    const pool = {}; Object.keys(ASK).forEach((k) => (pool[k] = shuffle(ASK[k])));
    const nick = shuffle(NICK), face = shuffle(FACE);
    const list = shuffle([...ek.map((k) => ({ k, t: pool[k].pop() })), ...shuffle(TROLL).slice(0, nT).map((t) => ({ k: "troll", t }))]).map((c, j) => ({ ...c, nick: nick[j], face: face[j] }));
    const hand = shuffle(Object.keys(EV));
    // 답글·구경꾼 말은 판마다 섞어 차례로 쓴다(같은 말이 연달아 나오지 않게)
    const bag = (arr) => { const a = shuffle(arr); let j = 0; return () => a[j++ % a.length]; };
    const rOk = bag(R_OK), rNg = bag(R_NG), rNo = bag(R_NO), rPass = bag(R_PASS), rCap = bag(R_CAP), wOk = bag(W_OK), wPass = bag(W_PASS), wNg = bag(W_NG), wCap = bag(W_CAP);

    const F = frame(host, "tarot4", "해명빨 댓글창", "", "", `<button class="mg-btn" data-skip disabled>🙅 넘긴다</button>`);
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6tr4"><div class="a6tr4-top"><div class="a6tr4-pip">${"<i></i>".repeat(N)}<em></em></div><div class="a6tr4-cnt"><b data-lk></b><b data-cm></b></div></div>
      <div class="a6tr4-cm"><div class="a6tr4-who"><i></i><b></b><small>방금</small></div><p></p><div class="a6tr4-re"></div></div>
      <div class="a6tr4-feed"></div>
      <div class="a6tr4-hd">${hand.map((k, j) => `<button data-k="${k}" style="animation-delay:${j * 0.06}s" disabled><i>${EV[k].e}</i><span><b>${EV[k].n}</b><small>${EV[k].s}</small></span></button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6tr4"), pips = [...IN.querySelectorAll(".a6tr4-pip i")], pipT = IN.querySelector(".a6tr4-pip em"), lkE = IN.querySelector("[data-lk]"), cmE = IN.querySelector("[data-cm]");
    const box = IN.querySelector(".a6tr4-cm"), avE = box.querySelector(".a6tr4-who i"), nkE = box.querySelector(".a6tr4-who b"), txE = box.querySelector("p"), reE = box.querySelector(".a6tr4-re"), feed = IN.querySelector(".a6tr4-feed");
    const btns = [...IN.querySelectorAll(".a6tr4-hd button")], skip = F.foot.querySelector("[data-skip]");
    let i = -1, ok = 0, cap = 0, evOk = 0, trOk = 0, wrong = 0, noans = 0, likes = 12 + rint(18), cms = N, leftAt = 0, phase = "wait", over = false, tm = null, tup = false;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const lock = (v) => { btns.forEach((b) => (b.disabled = v)); skip.disabled = v; };
    const bump = (el, cls) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 320); };
    const count = () => { lkE.textContent = `❤ ${likes}`; cmE.textContent = `💬 ${cms}`; };
    const head = () => { pips.forEach((p, j) => p.classList.toggle("now", j === i)); pipT.textContent = i < N ? `남은 댓글 ${N - i}개` : "다 답했어요"; F.sc.textContent = `${ok}/${N}`; };
    const next = () => {
      i++; btns.forEach((b) => b.classList.remove("ok", "ng", "hint")); skip.classList.remove("a6tr4-ok", "a6tr4-ng");
      if (i >= N) return end(false);
      if (tup) return end(true);
      const c = list[i];
      box.className = "a6tr4-cm"; void box.offsetWidth; box.classList.add("in");
      avE.textContent = c.face[0]; avE.style.background = c.face[1]; nkE.textContent = c.nick; txE.textContent = c.t; reE.textContent = "";
      feed.className = "a6tr4-feed"; feed.textContent = i ? feed.textContent : "증거를 붙이거나, 넘겨요";
      head(); SFX.pop(); phase = "play"; lock(false);
      if (auto) later(() => {
        const good = auto === "good" || (auto === "mid" && i < 3);
        const k = good ? c.k : c.k === "troll" ? hand[0] : hand.find((h) => h !== c.k);
        act(k);
      }, 520);
    };
    // k = 증거 키, 또는 "troll"(넘긴다)
    const act = (k) => {
      if (phase !== "play") return; phase = "lock"; lock(true);
      const c = list[i], isT = c.k === "troll", b = k === "troll" ? skip : btns.find((x) => x.dataset.k === k), good = c.k === k;
      leftAt = tm ? tm.left() : 0; if (i === N - 1 && tm) tm.stop();
      const chip = k === "troll" ? "넘김" : `📎 ${EV[k].n}`;
      const say = (cls, reply, who, wcls) => { box.classList.add(cls); reE.innerHTML = `<span>${chip}</span>`; reE.appendChild(document.createTextNode(`"${reply}"`)); feed.className = "a6tr4-feed " + wcls; feed.textContent = who; };
      if (good) {
        const up = 6 + rint(9); ok++; likes += up; pips[i].classList.add("ok");
        if (isT) { trOk++; skip.classList.add("a6tr4-ok"); say("pass", rPass(), `지켜보던 사람: "${wPass()}" · 좋아요 ${up}개`, "ok"); }
        else { evOk++; b.classList.add("ok"); say("ok", rOk(), `지켜보던 사람: "${wOk()}" · 좋아요 ${up}개`, "ok"); }
        F.hit(b, up, "#5fe0a0"); bump(lkE, "up");
      } else {
        const more = isT ? 5 + rint(5) : 2 + rint(3); cms += more; pips[i].classList.add("ng");
        if (isT) { cap++; b.classList.add("ng"); skip.classList.add("a6tr4-ok"); say("capt", rCap(), `📸 캡처가 돌아요 · 새 댓글 ${more}개: "${wCap()}"`, "ng"); tone(150, 0.3, "sawtooth", 0.1, -50); vib(40); }
        else if (k === "troll") { noans++; skip.classList.add("a6tr4-ng"); say("ng", rNo(), `새 댓글 ${more}개: "${wNg()}"`, "ng"); }
        else { wrong++; b.classList.add("ng"); say("ng", rNg(), `새 댓글 ${more}개: "${wNg()}"`, "ng"); }
        if (!isT) { const r = btns.find((x) => x.dataset.k === c.k); if (r) r.classList.add("hint"); }
        F.miss(b); bump(cmE, "dn");
      }
      count(); F.sc.textContent = `${ok}/${N}`;
      later(next, good ? 780 : 1050);
    };
    btns.forEach((b) => (b.onclick = () => act(b.dataset.k)));
    skip.onclick = () => act("troll");
    const end = (timeUp) => {
      if (phase === "end") return; phase = "end"; lock(true); if (tm) tm.stop();
      if (!host.isConnected) return;
      const un = timeUp ? N - i : 0, spd = timeUp ? 0 : clamp(leftAt / sec, 0, 1);
      const score = clamp(BASE[ok] + (ok === N ? 0.1 : ok >= 3 ? 0.03 : 0) * spd - 0.1 * cap, 0, 1);
      box.className = "a6tr4-cm in"; avE.textContent = "🔮"; avE.style.background = "#e3d0f5"; nkE.textContent = "내 계정"; reE.textContent = "";
      txE.textContent = cap ? "캡처가 돌고 있어요. 댓글 창이 더 시끄러워졌어요." : ok === N ? "댓글 창이 조용해졌어요." : ok >= 3 ? "댓글 창이 조금 조용해졌어요." : "댓글이 계속 달리고 있어요.";
      feed.className = "a6tr4-feed"; feed.textContent = `좋아요 ${likes}개 · 댓글 ${cms}개`; pips.forEach((p) => p.classList.remove("now")); pipT.textContent = timeUp ? "시간이 끝났어요" : "다 답했어요";
      if (ok === N) { SFX.end(); if (!RM()) F.burst(lkE, "#ff9fbd", 12); } else if (timeUp) SFX.fail();
      const line = `댓글 다섯 개 중 <b>${ok}개</b>를 맞게 처리했어요${cap ? ` · 캡처 <b>${cap}번</b>` : ""}${timeUp ? " (시간 초과)" : ""}`;
      const extra = cap ? `<div>싸움 거는 댓글에 증거를 붙였어요<small>비꼬거나 시비 거는 댓글은 '넘긴다'가 답이에요</small></div>`
        : noans ? `<div>의심 댓글 ${noans}개를 그냥 넘겼어요<small>묻는 댓글에는 맞는 증거를 붙여요</small></div>`
        : wrong ? `<div>안 맞는 증거를 ${wrong}번 붙였어요<small>댓글이 묻는 것부터 봐요: 돈 · 후기 · 기준 · 미래</small></div>`
        : un ? `<div>댓글 ${un}개에는 답하지 못했어요<small>묻는 것만 보고 바로 골라요</small></div>`
        : `<div>좋아요 ${likes}개<small>지켜보던 사람들이 조용히 눌렀어요</small></div>`;
      setTimeout(() => { over = true; if (!host.isConnected) return; finish(score, line, extra, [["맞는 증거", nE ? evOk / nE : 1], ["싸움 넘기기", trOk / nT], ["답한 빠르기", clamp(spd / 0.6, 0, 1)]]); }, 850);
    };
    count(); head(); pipT.textContent = `남은 댓글 ${N}개`; txE.textContent = "알림이 울려요…"; avE.textContent = "🔔"; nkE.textContent = "내 계정";
    later(() => { tm = timer(sec, F.bar, () => { if (phase === "play") { phase = "lock"; lock(true); tup = true; end(true); } else tup = true; }); SFX.whoosh(); next(); }, 800);
  },
};
