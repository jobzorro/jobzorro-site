// 미니게임(petsit2) "오늘 누가 어디로": 펫시팅이 돌봄 회사가 된 뒤(첫 직원 뒤) 큰 일에 섞여 나오는 짝 맞추기(12-19 미니게임 페이즈 6번. 등록 engine/jobs/petsit.js 맨 아래).
// 왼쪽은 직원 넷과 나, 오른쪽은 오늘 갈 집 일곱 곳. 직원을 톡 → 집을 톡 하면 그 집을 맡는다. 직원마다 볼 줄 아는 동물과 나올 수 있는 때(아침·저녁)가 다르고, 한 사람이 세 집까지 간다.
// 도중에 한 명이 못 나온다. 그 사람 집이 풀리니 다시 잇는다. 남는 집은 내가 간다(나는 두 집까지, 어떤 동물이든 · 어느 때든).
// 점수: 집 하나마다 맞는 직원 1 · 내가 감 0.75 · 때가 안 맞음 0.4 · 못 보는 동물 0.2 · 아무도 안 감 0 → 평균에 남은 시간 0.95~1.0 을 곱한다. 일곱 집을 다 맞게 이으면(내가 둘까지) 0.85 를 넘는다.
// 시간 45초(쉬움이면 더 길다). opts.ctx = { names: [직원 이름] } 는 없어도 된다. 자동 조작 window.__mgdbg.petsit2 = "good"(다 맞게) · "half"(절반만) · "bad"(안 이음).
// mg.js 와 서로 불러 쓰므로, 맨 위에서는 불러온 것을 바로 쓰지 않는다(함수 안에서만).
import { frame, timer, SFX, tone, vib, rint, pick, shuffle, clamp, RM } from "../mg.js";

const SP = { cat: ["🐱", "고양이"], dog: ["🐶", "강아지"], small: ["🐹", "작은 동물"], bird: ["🐦", "새"], fish: ["🐟", "수조"] };
const SPK = Object.keys(SP);
const TM = { am: ["☀", "아침"], pm: ["🌙", "저녁"] };
const NAMES = ["다온", "해솔", "시우", "누리", "여울", "새봄", "라온", "단비"];
const AREA = ["역 앞 오피스텔", "언덕 위 빌라", "신축 아파트", "오래된 주택", "공원 옆 아파트", "복층 원룸", "단지 끝 동", "시장 골목 집", "강변 아파트"];
const TINT = ["#ffb86b", "#7fd4ff", "#9be36a", "#ff9ecb"];
const S_N = 4, H_N = 7, CAP = 3, ME_CAP = 2, SEC = 45, OUT_AT = 13; /* 직원 수 · 집 수 · 한 사람 집 수 · 내가 가는 집 수 · 시간(초) · 못 나온다는 연락이 오는 때(초) */
const W = { ok: 1, me: 0.75, late: 0.4, raw: 0.2 };

// 한 판: 먼저 '다 맞는 답'을 만들고 거기서 직원과 집을 뽑는다. 못 나올 직원의 집은 둘까지라 내가 다 받아도 풀린다
function deal(names) {
  const nm = shuffle((names && names.length >= S_N ? names : NAMES).slice()).slice(0, S_N);
  const staff = nm.map((n, i) => { const extra = shuffle(SPK.slice(2)).slice(0, 1 + rint(2)); return { i, n, tc: TINT[i], sp: i === 3 ? ["cat", ...extra] : i === 2 ? ["dog", ...extra] : ["cat", "dog", extra[0]], tm: i === 0 ? ["am", "pm"] : i % 2 ? ["am"] : ["pm"] }; });
  const out = 1 + rint(S_N - 1), plan = [2, 2, 2, 2]; plan[out] = 2; let left = H_N - 8; /* 여덟 자리에서 한 자리를 뺀다(못 나올 직원이 아닌 사람에게서) */
  while (left < 0) { const k = rint(S_N); if (k !== out && plan[k] > 1) { plan[k]--; left++; } }
  const homes = [], areas = shuffle(AREA.slice());
  staff.forEach((st) => { for (let k = 0; k < plan[st.i]; k++) homes.push({ sp: pick(st.sp), tm: pick(st.tm), sol: st.i }); });
  return { staff, out, homes: shuffle(homes).map((h, i) => ({ ...h, i, n: areas[i % areas.length] })) };
}

const CSS = `
.a6wh{position:absolute;inset:0;display:grid;grid-template-columns:40% 1fr;align-content:start;gap:8px;padding:8px;background:radial-gradient(ellipse at 50% 0%,#2f3a35,#141427 72%);overflow:auto;user-select:none;-webkit-user-select:none}
.a6wh-col{display:flex;flex-direction:column;gap:6px;min-width:0}
.a6wh-col>small{font-size:11.5px;color:#b9bdd6;padding-left:2px}
.a6wh button.a6wh-s,.a6wh button.a6wh-h{border:2px solid #3f4467;border-radius:12px;background:#23263f;color:#f1eef8;text-align:left;cursor:pointer;padding:5px 8px;min-height:46px;font:inherit;display:flex;flex-direction:column;justify-content:center;gap:1px;transition:transform .08s,border-color .15s,opacity .2s}
.a6wh-s b{display:flex;align-items:center}.a6wh-s b em{margin-left:auto;font-weight:400;padding-left:4px}.a6wh-s span{font-size:15px;letter-spacing:1px}
.a6wh-s b,.a6wh-h b{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a6wh-s span,.a6wh-h span{font-size:13px;line-height:1.2}.a6wh-s em,.a6wh-h em{font-style:normal;font-size:11.5px;color:#b9bdd6}
.a6wh button.a6wh-s.on{border-color:#ffd166;transform:scale(1.03);box-shadow:0 0 0 3px rgba(255,209,102,.2)}
.a6wh-s.full{opacity:.55}.a6wh-s.gone{opacity:.3;text-decoration:line-through;pointer-events:none}
.a6wh-s i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:1px}
.a6wh button.a6wh-h.ok{border-color:#5fe0a0}.a6wh button.a6wh-h.me{border-color:#ffd166}.a6wh button.a6wh-h.late,.a6wh button.a6wh-h.raw{border-color:#ff6b7f}
.a6wh-h.pop{animation:a6whpop .25s}.a6wh-h.loose{animation:a6whshake .4s}
.a6wh-call{grid-column:1/-1;border-radius:10px;background:#4a2330;color:#ffd9de;font-size:13px;font-weight:700;padding:7px 10px;text-align:center;animation:a6whpop .3s}
@keyframes a6whpop{from{transform:scale(.92);opacity:.4}}
@keyframes a6whshake{20%{transform:translateX(-4px)}60%{transform:translateX(4px)}}
@media (max-height:640px){.a6wh-s,.a6wh-h{min-height:40px;padding:3px 7px}.a6wh{gap:5px}.a6wh-col{gap:4px}}
`;

export const GAME = {
  key: "petsit2", base: "petsit", n: "오늘 누가 어디로", desc: "오늘 갈 집 일곱 곳! 직원마다 잘 보는 동물과 되는 시간을 맞춰 보내요",
  how: ["왼쪽 <b>직원</b>을 톡, 오른쪽 <b>집</b>을 톡 하면 그 직원이 가요. 한 사람이 <b>세 집</b>까지 가요.", "직원마다 <b>볼 줄 아는 동물</b>과 <b>되는 때</b>(☀ 아침 · 🌙 저녁)가 달라요. 안 맞으면 집이 빨갛게 돼요.", "도중에 <b>한 명이 못 나와요</b>. 풀린 집을 다시 잇고, 남는 집은 <b>내가</b> 가요(두 집까지)."],
  steps: () => [["👆", "직원 톡"], ["🏠", "집 톡"], ["🚪", "출발!"]],
  css: CSS,
  run(host, ez, finish, skill, opts) {
    const dbg = typeof window !== "undefined" && window.__mgdbg ? window.__mgdbg : null, auto = dbg && dbg.petsit2;
    const X = (opts && opts.ctx) || {}, G = deal(Array.isArray(X.names) ? X.names : null), sec = SEC * (1 + (ez - 1) * 0.5);
    const F = frame(host, "petsit2", X.name || "오늘 누가 어디로", "", "", `<button class="mg-btn gold" data-go>이대로 출발</button>`);
    const who = [...G.staff.map((s) => ({ ...s, me: false })), { i: S_N, n: "나", me: true, tc: "#ffd166" }];
    F.stage.insertAdjacentHTML("beforeend", `<div class="a6wh"><div class="a6wh-col" data-l><small>직원 · 볼 줄 아는 동물 · 되는 때</small>${who.map((s) => `<button class="a6wh-s" data-s="${s.i}"><b><i style="background:${s.tc}"></i>${s.me ? "내가 간다" : s.n + " 시터"}<em></em></b><span>${s.me ? "아무 동물 · 아무 때" : s.sp.map((k) => SP[k][0]).join("") + " · " + s.tm.map((k) => TM[k][0]).join("")}</span></button>`).join("")}</div>
      <div class="a6wh-col" data-r><small>오늘 갈 집</small>${G.homes.map((h) => `<button class="a6wh-h" data-h="${h.i}"><b>${SP[h.sp][0]}${TM[h.tm][0]} ${h.n}</b><em></em></button>`).join("")}</div></div>`);
    const IN = F.stage.querySelector(".a6wh"), sB = [...IN.querySelectorAll(".a6wh-s")], hB = [...IN.querySelectorAll(".a6wh-h")], go = F.foot.querySelector("[data-go]");
    const at = G.homes.map(() => -1); let sel = -1, gone = -1, over = false, tm = null, called = false;
    const later = (fn, ms) => setTimeout(() => { if (!over && host.isConnected) fn(); }, ms);
    const capOf = (s) => (s.me ? ME_CAP : CAP), cnt = (i) => at.filter((v) => v === i).length;
    const kind = (h) => { const v = at[h.i]; if (v < 0) return ""; const s = who[v]; return s.me ? "me" : !s.sp.includes(h.sp) ? "raw" : !s.tm.includes(h.tm) ? "late" : "ok"; };
    const WHY = { ok: "잘 맞아요", me: "내가 가요", late: "되는 때가 아니에요", raw: "못 보는 동물이에요" };
    const show = () => {
      sB.forEach((b, i) => { const s = who[i], n = cnt(i); b.classList.toggle("on", sel === i); b.classList.toggle("full", n >= capOf(s)); b.classList.toggle("gone", gone === i); b.querySelector("em").textContent = gone === i ? "못 나와요" : `${n}/${capOf(s)}`; });
      hB.forEach((b, i) => { const h = G.homes[i], k = kind(h); b.className = "a6wh-h" + (k ? " " + k : ""); b.querySelector("em").innerHTML = k ? `<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${who[at[i]].tc};margin-right:4px"></i>${who[at[i]].me ? "나" : who[at[i]].n} · ${WHY[k]}` : "아직 아무도 안 가요"; });
      F.sc.textContent = `${at.filter((v) => v >= 0).length}/${H_N}집`;
    };
    const tapS = (i) => { if (over || gone === i) return; sel = sel === i ? -1 : i; SFX.tick(); show(); };
    const tapH = (i) => {
      if (over) return; const b = hB[i];
      if (sel < 0) { if (at[i] >= 0) { at[i] = -1; show(); return; } F.msg("직원을 먼저 톡!"); return; }
      if (at[i] === sel) { at[i] = -1; show(); return; }
      if (cnt(sel) >= capOf(who[sel])) { F.msg(who[sel].me ? "나는 두 집까지 가요" : "한 사람이 세 집까지 가요"); F.miss(b); return; }
      at[i] = sel; show(); b.classList.add("pop"); const k = kind(G.homes[i]);
      if (k === "ok") { SFX.ding(); F.hit(b, 1, "#5fe0a0"); } else if (k === "me") tone(520, 0.08, "triangle", 0.08); else { tone(200, 0.15, "sawtooth", 0.08, -40); vib(20); }
    };
    const call = () => { /* 한 명이 못 나온다 */
      if (over || called) return; called = true; gone = G.out; const lost = at.map((v, i) => (v === gone ? i : -1)).filter((i) => i >= 0);
      lost.forEach((i) => { at[i] = -1; }); if (sel === gone) sel = -1; show(); lost.forEach((i) => hB[i].classList.add("loose"));
      IN.insertAdjacentHTML("afterbegin", `<div class="a6wh-call">📱 ${who[gone].n} 시터: "죄송해요, 오늘 못 나가요." ${lost.length ? `집 ${lost.length}곳이 풀렸어요` : "다른 사람에게 맡겨요"}</div>`);
      tone(300, 0.2, "square", 0.07, -80); vib(30);
    };
    const end = (timeUp) => {
      if (over) return; const left = tm ? tm.left() : 0; if (tm) tm.stop(); over = true; go.disabled = true;
      if (!host.isConnected) return;
      const K = G.homes.map(kind), sum = K.reduce((a, k) => a + (W[k] || 0), 0), spd = clamp(left / sec, 0, 1), fit = K.filter((k) => k === "ok").length, mine = K.filter((k) => k === "me").length, bad = K.filter((k) => k === "late" || k === "raw").length, none = K.filter((k) => !k).length;
      const score = clamp((sum / H_N) * (0.95 + 0.05 * spd), 0, 1);
      const line = none === H_N ? "한 집도 못 보냈어요" : none ? `<b>${H_N - none}집</b>만 보냈어요 · ${none}집은 아무도 못 갔어요` : bad ? `일곱 집을 다 보냈지만 <b>${bad}집</b>이 안 맞았어요` : `일곱 집 모두 <b>맞는 손</b>에 보냈어요${timeUp ? " (시간 초과)" : ""}`;
      const extra = bad ? `<div>안 맞는 집 ${bad}곳<small>못 보는 동물이면 서툴고, 되는 때가 아니면 늦어요. 집 카드의 ☀🌙와 동물을 직원 줄과 맞춰요</small></div>` : none ? `<div>남는 집은 내가 가요<small>'내가 간다'를 톡 하고 집을 톡. 두 집까지 가요</small></div>` : "";
      if (!RM() && !bad && !none) F.burst(go, "#ffd166", 12);
      setTimeout(() => { if (!host.isConnected) return; finish(score, line, extra, [["맞는 손", fit / H_N], ["빈 집 없이", 1 - none / H_N], ["내 저녁 지키기", 1 - mine / ME_CAP * 0.5], ["결정 속도", spd]]); }, 700);
    };
    sB.forEach((b, i) => (b.onclick = () => tapS(i))); hB.forEach((b, i) => (b.onclick = () => tapH(i))); go.onclick = () => { if (!called) call(); else end(false); };
    show();
    later(() => { tm = timer(sec, F.bar, () => end(true)); SFX.whoosh(); later(call, OUT_AT * 1000 * (auto ? 0.1 : 1)); }, 600);
    if (auto) later(() => {
      if (auto === "bad") return end(false);
      if (!called) call();
      const lim = auto === "half" ? 4 : H_N; let n = 0;
      G.homes.forEach((h) => { if (n >= lim) return; const s = h.sol !== gone ? h.sol : who.findIndex((w) => !w.me && w.i !== gone && w.sp.includes(h.sp) && w.tm.includes(h.tm) && cnt(w.i) < CAP); at[h.i] = s >= 0 && cnt(s) < CAP ? s : S_N; n++; });
      show(); later(() => end(false), 500);
    }, 2400);
  },
};
