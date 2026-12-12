// 12-11 피날레(엔딩)와 칭호 도감. 설계안 docs/design/finale_v2 (대표 OK "그거 하고 나서 진행해 줘")
// 1막 마지막 장(이번 판 화보로 다시 보는 5~7컷) → 2막 엔딩 대형 화보 → 3막 엔딩 크레딧(결산) → 4막 여운 · 칭호 수여 · 다음 인생 초대
// 1회차 3년 결산(갈림길)은 짧은 판: 3컷 → 대형 화보 → 짧은 크레딧 → 갈림길 화면.
// ui.js 가 재료(c)를 넘긴다. 저장 형식은 읽기만 하고, 칭호 기록은 ui.js 가 engine/titles.js 로 한다.
// 클래스는 모두 a6f- 로 시작(사이트 공통 CSS 와 겹치지 않게). CSS 도 이 파일이 넣는다.
import * as GEN from "./gen/data.js";
import * as TT from "./engine/titles.js";

const F = () => GEN.FINALE || {};
export const endOrder = () => (F().ends || []).map((e) => e.k); // 인생 엔딩 우선순위(대형 화보는 이 순서로 하나)
const pick = (a, seed) => (a && a.length ? a[Math.abs(seed | 0) % a.length] : "");
const fill = (s, o) => String(s || "").replace(/\{(\w+)(와|과|은|는|이|가|을|를)?\}/g, (_, k, p) => (p ? TT.josa(o[k] ?? "", { 와: "과", 과: "과", 은: "은", 는: "은", 이: "이", 가: "이", 을: "을", 를: "을" }[p], { 와: "와", 과: "와", 은: "는", 는: "는", 이: "가", 가: "가", 을: "를", 를: "를" }[p]) : o[k] ?? "")); // {p와} → 받침에 맞게

function css() {
  if (document.getElementById("a6fcss")) return;
  const s = document.createElement("style"); s.id = "a6fcss";
  s.textContent = `
.a6f{position:fixed;inset:0;z-index:9000;background:#000;color:#f3efe6;overflow:hidden;font-family:inherit;-webkit-user-select:none;user-select:none}
.a6f-st{position:absolute;inset:0;animation:a6fIn .8s ease both}
@keyframes a6fIn{from{opacity:0}to{opacity:1}}
.a6f-img{position:absolute;inset:-4%;background-size:cover;background-position:center;animation:a6fKen 14s ease-out both}
@keyframes a6fKen{from{transform:scale(1.02)}to{transform:scale(1.12)}}
.a6f-pic{display:none}
/* 12-12 세로 화면(휴대폰): 가로 그림을 가운데만 잘라 쓰면 주인공이 밖으로 나간다 → 그림 전체를 보이고, 위아래는 같은 그림을 흐리게 키운 바탕 */
@media (max-aspect-ratio:1/1){
.a6f-img{inset:-10%;filter:blur(20px) brightness(.5);animation:none}
.a6f-pic{display:block;position:absolute;left:0;width:100%;height:auto;max-height:46%;object-fit:contain;top:41%;transform:translateY(-50%);filter:drop-shadow(0 10px 28px rgba(0,0,0,.6));animation:a6fIn 1.2s ease both}
.a6f-pic.big{top:33%;max-height:38%}
.a6f-st .a6f-big{top:54%}
}
.a6f-sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15) 30%,rgba(0,0,0,.82))}
.a6f-bar{position:absolute;left:0;right:0;height:8%;background:#000}.a6f-bar.t{top:0}.a6f-bar.b{bottom:0}
.a6f-tag{position:absolute;top:calc(8% + 12px);right:14px;font-size:12px;border:1px solid rgba(255,255,255,.45);border-radius:99px;padding:2px 10px;background:rgba(0,0,0,.25)}
.a6f-cap{position:absolute;left:7%;right:7%;bottom:calc(8% + 26px);text-shadow:0 1px 6px #000;max-width:620px}
.a6f-cap small{display:block;opacity:.75;font-size:13px}
.a6f-cap b{display:block;font-size:22px;margin:4px 0 6px;letter-spacing:.01em}
.a6f-cap p{margin:0;font-size:15px;line-height:1.65;animation:a6fIn 1.2s .5s ease both}
.a6f-skip{position:absolute;top:calc(8% + 10px);left:12px;z-index:3;background:rgba(0,0,0,.35);color:#eee;border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:4px 12px;font-size:12px}
.a6f-tap{position:absolute;left:0;right:0;bottom:calc(8% - 26px);text-align:center;font-size:11px;opacity:.55;animation:a6fBlink 2.4s infinite}
@keyframes a6fBlink{50%{opacity:.2}}
.a6f-big{position:absolute;left:6%;right:6%;top:22%;text-align:center;text-shadow:0 2px 14px #000}
.a6f-big .k{font-size:13px;letter-spacing:.3em;opacity:0;animation:a6fIn 1.2s .6s ease both}
.a6f-big b{display:block;font-size:clamp(28px,7vw,46px);font-weight:900;margin:10px 0;opacity:0;animation:a6fUp 1.6s 1.2s ease both}
.a6f-big .s{font-size:14px;opacity:0;animation:a6fIn 1.4s 2.2s ease both}
.a6f-big p{font-size:16px;line-height:1.7;margin:18px auto 0;max-width:520px;opacity:0;animation:a6fIn 1.6s 3s ease both}
@keyframes a6fUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.a6f-cr{position:absolute;inset:0;background:radial-gradient(circle at 50% 0,#1b1726,#07070a 70%);overflow:hidden}
.a6f-roll{position:absolute;left:0;right:0;top:100%;text-align:center;padding:0 9%}
.a6f-roll h3{margin:30px 0 8px;font-size:12px;letter-spacing:.32em;color:#e0b44c;font-weight:600}
.a6f-roll .who{font-size:26px;font-weight:900;margin-top:4px}
.a6f-roll .sub{opacity:.6;font-size:13px}
.a6f-roll .row{display:flex;justify-content:space-between;gap:14px;max-width:420px;margin:0 auto;font-size:14px;line-height:2}
.a6f-roll .row span:first-child{opacity:.6;text-align:left}.a6f-roll .row span:last-child{text-align:right}
.a6f-roll .last{margin:60px 0 40px;font-size:16px;line-height:1.8;opacity:.9}
.a6f-epi{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 10%;text-align:center;font-size:17px;line-height:1.8;background:#050507}
.a6f-epi div{animation:a6fEpi 3.2s ease both}
@keyframes a6fEpi{0%{opacity:0;transform:translateY(6px)}18%,78%{opacity:1;transform:none}100%{opacity:0}}
.a6f-end{font-size:34px;font-weight:900;letter-spacing:.35em;animation:a6fIn 2s ease both}
.a6f-tt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8%;text-align:center;background:radial-gradient(circle at 50% 42%,var(--a6f-g,#2a2a2a),#050507 72%)}
.a6f-tt .h{font-size:13px;opacity:.75;letter-spacing:.2em}
.a6f-card{margin-top:18px;width:min(86vw,380px);border-radius:16px;padding:22px 14px;border:2px solid var(--a6f-c,#999);background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(0,0,0,.35));box-shadow:0 0 26px var(--a6f-c,#999),inset 0 0 18px rgba(255,255,255,.06);animation:a6fFlip 1.1s cubic-bezier(.2,.8,.2,1) both;position:relative}
@keyframes a6fFlip{0%{transform:perspective(700px) rotateY(90deg);opacity:0}60%{transform:perspective(700px) rotateY(-8deg);opacity:1}100%{transform:none}}
.a6f-card .m{font-size:15px;opacity:.88}.a6f-card .n{font-size:26px;font-weight:900;margin-top:4px;color:var(--a6f-c,#fff)}
.a6f-card .r{display:inline-block;margin-top:10px;font-size:12px;border-radius:99px;padding:2px 10px;background:var(--a6f-c,#999);color:#111;font-weight:800}
.a6f-card .new{position:absolute;top:-10px;right:-8px;background:#e11d48;color:#fff;border-radius:8px;padding:2px 8px;font-size:11px;font-weight:900}
.a6f-ft{margin-top:14px;font-size:13px;line-height:1.8;opacity:.92}
.a6f-ft i{font-style:normal;font-weight:800}
.a6f-nx{position:absolute;inset:0;overflow:auto;padding:12% 7% 8%;text-align:center;background:radial-gradient(circle at 50% 25%,#2a2238,#07070a 70%)}
.a6f-nx h2{font-size:22px;margin:8px 0 4px;line-height:1.45}
.a6f-jc{display:flex;gap:8px;justify-content:center;margin:16px auto;max-width:520px}
.a6f-jc div{flex:1;border:1px solid rgba(255,255,255,.22);border-radius:12px;overflow:hidden;font-size:12px;background:#0f0d16}
.a6f-jc div i{display:block;height:72px;background-size:cover;background-position:center;filter:saturate(.7) brightness(.8)}
.a6f-jc div b{display:block;font-size:14px;margin:7px 4px 2px}
.a6f-jc div span{display:block;opacity:.65;padding:0 6px 9px;line-height:1.45}
.a6f-btn{display:block;width:min(86vw,380px);margin:10px auto 0;border:0;border-radius:12px;padding:14px;font-size:16px;font-weight:900;background:#e0b44c;color:#1a1a1a}
.a6f-btn.s{background:transparent;color:#ddd;border:1px solid rgba(255,255,255,.3);font-weight:600;font-size:14px;padding:11px}
.a6f-dx{--c1:#9ca3af;--c2:#3b82f6;--c3:#a855f7;--c4:#f4b400}
.a6f-dx .eq{border:1.5px solid var(--a6f-c,#999);border-radius:12px;padding:12px;text-align:center;margin:8px 0;background:linear-gradient(160deg,rgba(255,255,255,.04),rgba(0,0,0,.08))}
.a6f-dx .eq .t{font-size:18px;font-weight:900}.a6f-dx .eq .f{font-size:12px;margin-top:3px}
.a6f-dx .sets{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
.a6f-dx .sets span{font-size:11.5px;border:1px solid rgba(127,127,127,.4);border-radius:99px;padding:1px 8px}
.a6f-dx h4{margin:14px 0 6px;font-size:13px}
.a6f-dx .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.a6f-dx .g button{border-radius:9px;padding:7px 4px;min-height:54px;font-size:12px;line-height:1.35;background:transparent;color:inherit;border:1.5px solid var(--c1);text-align:center;position:relative}
.a6f-dx .g button small{display:block;font-size:10px;opacity:.7;margin-top:2px}
.a6f-dx .g button.r2{border-color:var(--c2)}.a6f-dx .g button.r3{border-color:var(--c3)}.a6f-dx .g button.r4{border-color:var(--c4);box-shadow:0 0 8px rgba(244,180,0,.45)}
.a6f-dx .g button.lk{border-style:dashed;opacity:.55}
.a6f-dx .g button.on{background:rgba(224,180,76,.18)}
.a6f-dx .g button.silver{outline:2px solid #cbd5e1;outline-offset:1px}.a6f-dx .g button.gold{outline:2px solid #f4b400;outline-offset:1px}
.a6f-dx .g button .nw{position:absolute;top:-6px;right:-4px;background:#e11d48;color:#fff;border-radius:6px;padding:0 5px;font-size:9px;font-weight:900}
.a6f-dx .g button.c1{color:inherit}.a6f-dx .rowj{font-size:11.5px;opacity:.7;margin:8px 0 3px}
`;
  document.head.appendChild(s);
}
const RCOL = ["", "#9ca3af", "#3b82f6", "#a855f7", "#f4b400"];
const RGLOW = ["", "#2b2d31", "#0f2350", "#2c1248", "#4a3a0a"];

// ── 이번 판 기록에서 장면 고르기 ──
function momentJob(c) { // 마일스톤 키 → [투잡, 그 투잡 목록에서 몇 번째]
  const M = {};
  for (const P of c.REG.JOBS || []) (P.milestones || []).forEach((m, i) => { M[m.key] = [P.key, i]; });
  for (const X of c.REG.STORY || []) (X.milestones || []).forEach((m, i) => { M[m.key] = [X.key, i]; });
  const OLD = { pr_multi: ["pr", 9], cs_first: ["cs", 1], cs_name: ["cs", 9], ab_first: ["airbnb", 0], uc_open: ["ucafe", 0], in_deal: ["insta", 3] };
  return { ...OLD, ...M };
}
function imgOf(c, key, albRun) {
  const a = albRun.find((x) => x.k === key && x.cg); if (a) return a.img;
  const L0 = c.CG[key] || c.CG[c.ALIAS[key]] || [], L = c.cgFor ? c.cgFor(L0) : L0; if (L.length) return `img/cg/${L[Math.abs(c.S.seed ? c.S.seed.length * 7 : 0) % L.length]}`;
  return c.cineBg(key) || c.bgUrl("street");
}
function ageAt(c, t) { return Math.floor((c.S.startAge || 27) + (t || 0) / 12); }
export function beats(c, short) {
  const S = c.S, B = F().beats || {}, run = S.ng?.n || 1, sd = (S.seed || "x").length + (S.t || 0);
  const albRun = (c.meta().album || []).filter((a) => (a.rid ? a.rid === S.seed : a.run === run && a.name === S.me.name));
  const out = [];
  out.push({ img: c.bgUrl("office") || c.bgUrl("desk") || c.bgUrl("street"), when: `${ageAt(c, 0)}세`, title: "첫 출근", line: fill(pick(B.start, sd), { a: ageAt(c, 0), m: S.cal0 ?? 3, co: S.co?.name || "회사" }) });
  const MJ = momentJob(c), endKeys = new Set((c.REG.ENDS || []).map((e) => e.key));
  const mom = Object.entries(S.moments || {}).filter(([k, t]) => MJ[k] && !endKeys.has(k) && !/_end_/.test(k)).map(([k, t]) => ({ k, t, job: MJ[k][0], i: MJ[k][1], title: (c.D.MOMENTS.find((m) => m.key === k) || {}).title || k })).sort((a, b) => a.t - b.t);
  const first = mom[0];
  if (first) out.push({ img: imgOf(c, first.k, albRun), when: `${ageAt(c, first.t)}세 · ${c.D.SIDEJOBS[first.job]?.n || ""}`, title: first.title, line: pick(B.first, sd) });
  else out.push({ img: c.bgUrl("street") || c.bgUrl("office"), when: "퇴근 후", title: "퇴근 후", line: pick(B.nojob, sd) });
  if (!short) {
    const full = albRun.find((a) => /^full_/.test(a.k));
    const rest = mom.filter((m) => m !== first && m.i >= 1).sort((a, b) => b.i - a.i || b.t - a.t);
    if (full) out.push({ img: full.img, when: full.when, title: full.title, line: pick(B.peak, sd) });
    else if (rest[0]) out.push({ img: imgOf(c, rest[0].k, albRun), when: `${ageAt(c, rest[0].t)}세 · ${c.D.SIDEJOBS[rest[0].job]?.n || ""}`, title: rest[0].title, line: pick(B.peak, sd + 1) });
  }
  // 사람
  const sp = S.fam?.spouse && c.E.CHAR[S.fam.spouse], kids = (S.fam?.kids || []).length;
  if (sp) {
    const img = (c.cutList(S.fam.spouse) || []).includes("wed") ? c.cutSrc(S.fam.spouse, "wed") : imgOf(c, "wedding", albRun);
    out.push({ img, when: S.fam.marriedT != null ? `${ageAt(c, S.fam.marriedT)}세` : "", title: kids ? "우리" : "둘이서", line: fill(pick(B.spouse, sd), { p: sp.name }) + (kids ? fill(pick(B.kids, sd), { n: kids }) : "") });
  } else {
    const now = Object.entries(S.rel || {}).find(([, x]) => x.lover), lv = now || Object.entries(S.rel || {}).filter(([id, x]) => x.exT != null && c.E.CHAR[id]).sort((a, b) => a[1].exT - b[1].exT).slice(-1)[0]; // 12-12 헤어진 달은 rel.exT(전에는 없는 칸 exLover 를 찾아 헤어진 연인이 늘 빠졌다). 가장 나중에 헤어진 사람
    if (lv && c.E.CHAR[lv[0]]) out.push({ img: imgOf(c, "lover", albRun), when: "", title: now ? "이 계절" : "그 계절", line: fill(pick(now ? B.loverNow || B.lover : B.lover, sd), { p: c.E.CHAR[lv[0]].name }) });
    else out.push({ img: c.bgUrl("pub") || c.bgUrl("street"), when: "", title: "오래 볼 사람들", line: pick(B.alone, sd) }); // 12-11 QA: 짧은 피날레도 3컷
  }
  if (!short) {
    // 넘어진 날(있을 때만)
    const bad = (c.jobEnds || []).find((e) => e.kind === "bad");
    const fall = S.co?.fired ? { k: "fired", title: "회사를 나와야 했던 날" } : (S.burnouts || 0) > 0 ? { k: "burnout", title: "쓰러진 날" } : bad ? { k: bad.key, title: bad.title } : albRun.find((a) => a.k === "breakup") ? { k: "breakup", title: "이별" } : null;
    if (fall) out.push({ img: imgOf(c, fall.k, albRun), when: "", title: fall.title, line: pick(B.fall, sd) });
    // 투잡 결말(좋은 것 둘까지)
    for (const e of (c.jobEnds || []).filter((x) => x.kind !== "bad").slice(0, 2)) out.push({ img: imgOf(c, e.key, albRun), when: c.D.SIDEJOBS[e.job]?.n || "", title: e.title, line: e.epi || "" });
  }
  return short ? out.slice(0, 3) : out.slice(0, 7);
}

const NTH = ["첫째", "둘째", "셋째", "넷째", "다섯째"];
function creditsHtml(c, short) {
  const S = c.S, esc = c.esc, f = c.fi, B = F().beats || {}, startY = (S.year || 2027) - Math.floor(((S.t || 0) + ((S.cal0 ?? 3) - 1)) / 12);
  const rows = (L) => L.filter(Boolean).map(([a, b]) => `<div class="row"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join("");
  // 연표
  const tl = [[ageAt(c, 0), `${S.co?.name || "회사"} 입사`]];
  for (const j of c.jobs) { const t0 = S.sj?.rp?.[j]?.t0 ?? S.sj?.tipT?.[j]; if (t0 != null) tl.push([ageAt(c, t0), `${c.D.SIDEJOBS[j]?.n || j} 시작`]); }
  if (S.fam?.marriedT != null) tl.push([ageAt(c, S.fam.marriedT), `${S.fam.spouse && c.E.CHAR[S.fam.spouse] ? TT.josa(c.E.CHAR[S.fam.spouse].name, "과", "와") + " " : ""}결혼`]);
  (S.fam?.kids || []).forEach((k, i) => { if (k.born != null) tl.push([ageAt(c, k.born), `${NTH[i] || `${i + 1}째`} 아이`]); });
  if (S.moments?.house != null) tl.push([ageAt(c, S.moments.house), "내 집 마련"]);
  if (S.moments?.quit != null) tl.push([ageAt(c, S.moments.quit), "사직서"]);
  if (S.fireAt) tl.push([S.fireAt, "파이어"]);
  tl.sort((a, b) => a[0] - b[0]);
  while (tl.length > 14) { let k = -1; tl.forEach((x, i) => { if (/ 시작$/.test(x[1])) k = i; }); if (k < 0) break; tl.splice(k, 1); } // 12-12 앞에서부터 10줄만 남겨 마지막 "파이어"가 빠지던 것: 다 적고, 아주 길 때만 투잡 시작 줄을 뒤에서부터 뺀다
  const nums = [["마지막 순자산", c.wonS(f.nw)], ["산 날", `${Math.floor((S.t || 0) / 12)}년 ${(S.t || 0) % 12}달`], ["해 본 투잡", `${c.jobs.length}개`], ["만난 인연", `${Object.keys(S.rel || {}).length}명`], c.albumRun ? ["이번 생의 화보", `${c.albumRun}장`] : null, (c.jobEnds || []).length ? ["투잡 결말", `${c.jobEnds.length}개`] : null];
  const jobsR = c.jobs.map((j) => { const t0 = S.sj?.rp?.[j]?.t0 ?? S.sj?.tipT?.[j]; const JE = (c.jobEnds || []).filter((x) => x.job === j), e = JE.filter((x) => x.kind !== "bad").slice(-1)[0] || JE[0]; /* 12-12 좋은 결말이 있으면 그것(가장 나중에 받은 것), 없을 때만 쓴맛 */ return [`${c.END_JOB[j]?.n || c.D.SIDEJOBS[j]?.n || j}${t0 != null ? ` · ${ageAt(c, t0)}세~` : ""}`, e ? e.title : (c.END_JOB[j]?.kv?.() || "")]; });
  const ppl = Object.entries(S.rel || {}).filter(([id]) => c.E.CHAR[id]).sort((a, b) => (b[1].spouse ? 9999 : b[1].lover ? 999 : b[1].aff || 0) - (a[1].spouse ? 9999 : a[1].lover ? 999 : a[1].aff || 0)).slice(0, short ? 5 : 12)
    .map(([id, x]) => [x.spouse ? "배우자" : x.lover ? "연인" : (c.E.CHAR[id].role || c.E.CHAR[id].job || "인연"), c.E.CHAR[id].name]);
  const kidsR = (S.fam?.kids || []).map((k, i) => [NTH[i] || `${i + 1}째`, k.name || "우리 아이"]);
  const ttl = c.ttlText ? `<div class="sub" style="color:#e0b44c;margin-top:6px">${esc(c.ttlText)}</div>` : "";
  return `<div class="a6f-roll"><div class="sub">${short ? "1부 끝" : "THE END"}</div><div class="who">퇴근 후의 ${esc(S.me.name)}</div><div class="sub">${startY} – ${S.year || ""} · ${esc(c.E.nthLife(S.ng?.n || 1))} 인생</div>${ttl}
    <h3>인생 연표</h3>${rows(tl.map(([a, b]) => [`${a}세`, b]))}
    <h3>숫자로 본 인생</h3>${rows(nums)}
    ${jobsR.length ? `<h3>퇴근 후의 직업들</h3>${rows(jobsR)}` : ""}
    ${ppl.length ? `<h3>함께한 사람들</h3>${rows(ppl)}` : ""}${kidsR.length ? rows(kidsR) : ""}
    <h3>특별 출연</h3>${rows([[S.co?.name || "회사", "회사"], ["퇴근 후 두 시간", "모든 장면"]])}
    <div class="last">${esc(fill(B.credEnd, { name: S.me.name }))}</div></div>`;
}

// ── 재생 ──
export function play(c, opt = {}) {
  css();
  const short = !!opt.short, S = c.S;
  document.querySelectorAll(".a6f").forEach((x) => x.remove()); // 한 번에 하나만
  const root = document.createElement("div"); root.className = "a6f"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "피날레");
  document.body.appendChild(root);
  const steps = [];
  // 다시 보기(인생 앨범)는 그때 만든 조각(snap)을 그대로 쓴다. 처음 볼 때 조각을 만들어 opt.onSnap 으로 넘긴다
  let snap = opt.snap;
  if (!snap) {
    const e = short ? F().r1 || {} : ((x) => (x.kid && (S.fam?.kids || []).length ? { ...x, ...x.kid } : x))((F().ends || []).find((x) => x.k === c.mainEnd) || {}); // kid: 아이가 있는 판의 이름·글
    // 12-11 대표: 가족 화보는 내 가족 모양에 맞는 그림 — 아이 1~3명 <img>_k1·k2·k3, 결혼했고 아이 없음 _k0, 미혼 _s. 없으면 원래 그림 → 가까운 것
    const nk = (S.fam?.kids || []).length, fk = nk ? `k${Math.min(3, nk)}` : S.fam?.spouse ? "k0" : "s";
    const ik = [`${e.img}_${fk}`, e.img, ...["k2", "k1", "k3", "k0", "s"].map((x) => `${e.img}_${x}`)].find((k) => (c.CG[k] || []).length) || e.img;
    const L = c.cgFor ? c.cgFor(c.CG[ik] || []) : c.CG[ik] || [];
    const img = L.length ? `img/cg/${L[Math.floor(Math.random() * L.length)]}` : c.cineBg("fire") || c.bgUrl("street");
    snap = { short, beats: beats(c, short), cred: creditsHtml(c, short), big: { img, name: e.name || "", line: e.line || "", sub: c.bigSub || "" }, epi: short ? [] : [...(c.epi || [])], name: S.me.name, run: S.ng?.n || 1, t: Date.now() };
    try { opt.onSnap && opt.onSnap(snap); } catch (x) {}
  }
  const B = snap.beats;
  if (!opt.only) { B.forEach((b, i) => steps.push({ k: "cut", b, i, n: B.length })); steps.push({ k: "big" }); steps.push({ k: "cred" }); if (!short) steps.push({ k: "epi" }); }
  if (!short && !opt.snap) { if (c.ttl) steps.push({ k: "ttl" }); steps.push({ k: "next" }); }
  let at = -1, lock = false, tm = null;
  let dead = false;
  const finish = () => { if (dead) return; dead = true; clearTimeout(tm); root.remove(); opt.onDone && opt.onDone(); };
  const go = (n) => {
    if (dead || !root.isConnected) { dead = true; return; } clearTimeout(tm); at = n; if (at >= steps.length) return finish();
    const st = steps[at]; lock = true; setTimeout(() => (lock = false), st.k === "big" ? 1800 : 600);
    const skip = st.k !== "ttl" && st.k !== "next" ? `<button class="a6f-skip" data-fskip>건너뛰기</button>` : "";
    let h = "";
    if (st.k === "cut") { const b = st.b; h = `<div class="a6f-img" style="background-image:url(${b.img})"></div><div class="a6f-sh"></div><img class="a6f-pic" src="${b.img}" alt=""><div class="a6f-bar t"></div><div class="a6f-bar b"></div><div class="a6f-tag">${short ? "3년" : "마지막 장"} · ${st.i + 1}/${st.n}</div><div class="a6f-cap">${b.when ? `<small>${c.esc(b.when)}</small>` : ""}<b>${c.esc(b.title)}</b><p>${c.esc(b.line)}</p></div><div class="a6f-tap">눌러서 계속</div>`; }
    if (st.k === "big") {
      const e = snap.big, img = e.img;
      h = `<div class="a6f-img" style="background-image:url(${img});animation-duration:18s"></div><div class="a6f-sh" style="background:linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,.05) 45%,rgba(0,0,0,.7))"></div><img class="a6f-pic big" src="${img}" alt=""><div class="a6f-big"><div class="k">${short ? "1부 끝" : "ENDING"}</div><b>${c.esc(e.name || "")}</b><div class="s">${c.esc(e.sub)}</div><p>${c.esc(e.line || "")}</p></div><div class="a6f-tap">눌러서 계속</div>`;
      try { c.fx(short ? "ok" : "win"); } catch (x) {}
    }
    if (st.k === "cred") h = `<div class="a6f-cr">${snap.cred}</div><div class="a6f-tap">누르면 빨리</div>`;
    if (st.k === "epi") h = `<div class="a6f-epi"><div></div></div>`;
    if (st.k === "ttl") {
      const t = c.ttl, m = TT.byId(t.mainMod), n = TT.byId(t.mainNoun), r = Math.max(m?.rar || 1, n?.rar || 1), ft = t.mainFeat ? TT.byId(t.mainFeat) : null;
      const isNew = t.fresh.includes(t.mainMod) || t.fresh.includes(t.mainNoun), got = Object.keys(c.meta().titles?.got || {}).length, tot = TT.all().length;
      const others = t.feats.filter((x) => x !== t.mainFeat).length;
      h = `<div class="a6f-tt" style="--a6f-c:${RCOL[r]};--a6f-g:${RGLOW[r]}"><div class="h">이번 인생의 칭호</div><div class="a6f-card">${isNew ? `<div class="new">NEW</div>` : ""}<div class="m">${c.esc(m?.name || "")}</div><div class="n">${c.esc(n?.name || "")}</div><div class="r">${TT.rarName(r)}</div></div>
        <div class="a6f-ft">${ft ? `특별 칭호 <i style="color:${RCOL[ft.rar]}">${c.esc(ft.name)}</i> (${TT.rarName(ft.rar)})${others ? ` 외 ${others}개` : ""}<br>` : ""}새로 모은 칭호 <i>${t.fresh.length}</i>개 · 칭호 도감 <i>${got}/${tot}</i><br><span style="opacity:.7">${c.loggedIn ? "아이디에 영원히 남아요 · 인생 앨범 → 칭호에서 봐요" : "이 기기에 남아요 · 로그인하고 플레이하면 아이디에 영원히 남아요"}</span></div><div class="a6f-tap" style="bottom:6%">눌러서 계속</div></div>`;
      try { c.fx(r >= 3 ? "win" : "ok"); } catch (x) {}
    }
    if (st.k === "next") {
      const NX = F().next || {}, cand = c.untried.slice(0, 3);
      h = `<div class="a6f-nx"><div style="opacity:.6;font-size:12px;letter-spacing:.3em">THE END</div><h2>${c.esc(NX.q || "")}</h2>
        ${cand.length ? `<div style="opacity:.75;font-size:13px">${c.esc(NX.sub || "")}</div><div class="a6f-jc">${cand.map((j) => `<div><i style="background-image:url(${j.img})"></i><b>${c.esc(j.n)}</b><span>${c.esc(j.line)}</span></div>`).join("")}</div>` : `<div style="opacity:.8;font-size:13px;margin:14px 0">${c.esc(NX.allDone || "")}</div>`}
        <div style="font-size:13px;opacity:.85;margin:6px 0 4px">기억 포인트 +${c.pts || 0} · 다음은 ${c.nextN}회차</div>
        <button class="a6f-btn" data-fgo="again">${c.nextN}회차 인생 시작</button><button class="a6f-btn s" data-fgo="detail">결산 자세히 보기</button><button class="a6f-btn s" data-fgo="slots">저장 칸으로</button></div>`;
    }
    root.innerHTML = `<div class="a6f-st">${h}</div>${skip}`;
    const sk = root.querySelector("[data-fskip]"); if (sk) sk.onclick = (ev) => { ev.stopPropagation(); const j = steps.findIndex((x) => x.k === "ttl" || x.k === "next"); go(j < 0 ? steps.length : j); };
    if (st.k === "cred") {
      const roll = root.querySelector(".a6f-roll"), H = roll.offsetHeight, V = root.offsetHeight, dur = Math.max(short ? 18000 : 32000, Math.min(60000, (H + V) * 22));
      const an = roll.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-(H + V)}px)` }], { duration: dur, easing: "linear", fill: "forwards" });
      an.onfinish = () => go(at + 1); st.an = an;
    }
    if (st.k === "epi") {
      const L = [...(snap.epi || [])], box = root.querySelector(".a6f-epi"); let i = 0;
      const nextLine = () => { if (at < 0 || steps[at] !== st) return; if (i < L.length) { box.innerHTML = `<div>${c.esc(L[i++])}</div>`; tm = setTimeout(nextLine, 3200); } else { box.innerHTML = `<div class="a6f-end">THE END</div>`; tm = setTimeout(() => go(at + 1), 2600); } };
      nextLine(); st.skipLine = () => { clearTimeout(tm); nextLine(); };
    }
    root.querySelectorAll("[data-fgo]").forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); const k = b.dataset.fgo; root.remove(); opt.onGo && opt.onGo(k); }));
  };
  root.addEventListener("click", () => {
    const st = steps[at]; if (!st || lock) return;
    if (st.k === "cred") { if (st.an) st.an.playbackRate = st.an.playbackRate > 1 ? 1 : 4; return; }
    if (st.k === "epi") { st.skipLine && st.skipLine(); return; }
    if (st.k === "next") return;
    go(at + 1);
  });
  go(0);
}

// ── 칭호 도감(인생 앨범 탭) ──
export function dexHtml(c) {
  css();
  const m = c.meta(), tt = m.titles || { got: {}, eq: {} }, got = tt.got || {}, eq = tt.eq || {}, A = TT.all(), esc = c.esc, fresh = new Set(tt.last?.fresh || []);
  const em = TT.byId(eq.mod), en = TT.byId(eq.noun), ef = TT.byId(eq.feat), r = Math.max(em?.rar || 0, en?.rar || 0);
  const nGot = A.filter((x) => got[x.id]).length;
  const SETN = Object.fromEntries((F().titles?.sets || []).map((s) => [s.id, s]));
  const sets = TT.sets(m).map((s) => `<span title="${esc(SETN[s.id]?.d || "")}">${s.have >= s.need ? "🏅 " : ""}${esc(SETN[s.id]?.name || s.id)} ${s.have}/${s.need}</span>`).join("");
  const btn = (x) => { const g = got[x.id]; if (!g) return `<button class="lk r${x.rar}" disabled>???<small>${esc(x.hint || "")}</small><small>${TT.rarName(x.rar)}</small></button>`; const on = eq.mod === x.id || eq.noun === x.id || eq.feat === x.id; return `<button class="r${x.rar} ${on ? "on" : ""} ${TT.tier(g.n)}" data-teq="${x.id}">${fresh.has(x.id) ? `<span class="nw">NEW</span>` : ""}${esc(x.name)}<small>${TT.rarName(x.rar)} · ${TT.stars(g.n)}</small></button>`; };
  const jobs = Object.keys(F().titles?.mods || {});
  const modH = jobs.map((j) => { const L = A.filter((x) => x.kind === "mod" && x.job === j); return `<div class="rowj">${esc(j === "co" ? "회사" : c.D.SIDEJOBS[j]?.n || j)}${L.length === 3 && L.every((x) => got[x.id]) ? " · 🏅 마스터" : ""}</div><div class="g">${L.map(btn).join("")}</div>`; }).join("");
  return `<div class="a6f-dx">
    <div class="eq" style="--a6f-c:${RCOL[r] || "#888"}"><div class="tiny muted">대표 칭호</div><div class="t">${em || en ? `<span style="opacity:.85">${esc(em?.name || "")}</span> <span style="color:${RCOL[en?.rar || 1]}">${esc(en?.name || "")}</span>` : "아직 없어요 · 인생 하나를 끝까지 살면 받아요"}</div>${ef ? `<div class="f" style="color:${RCOL[ef.rar]}">◆ ${esc(ef.name)}</div>` : ""}<div class="tiny muted" style="margin-top:4px">아래에서 모은 조각을 누르면 대표 칭호가 바뀌어요</div>${em || en ? `<button class="btn sm" style="margin-top:8px" data-tshare>칭호 카드 저장</button>` : ""}</div>
    <div class="small muted">모은 칭호 <b>${nGot}</b> / ${A.length} · ${c.loggedIn ? "아이디에 저장돼요" : "이 기기에 저장돼요(로그인하고 플레이하면 아이디에)"}</div><div class="sets">${sets}</div>
    <h4>명사 · 인생 엔딩</h4><div class="g">${A.filter((x) => x.kind === "noun").map(btn).join("")}</div>
    <h4>특별 칭호</h4><div class="g">${A.filter((x) => x.kind === "feat").sort((a, b) => b.rar - a.rar).map(btn).join("")}</div>
    <h4>수식어 · 투잡</h4>${modH}</div>`;
}
export function dexBind(c, el, reopen) {
  el.querySelectorAll("[data-teq]").forEach((b) => (b.onclick = () => {
    const m = c.meta(), x = TT.byId(b.dataset.teq); if (!x || !m.titles?.got?.[x.id]) return;
    const eq = (m.titles.eq = m.titles.eq || {}); eq[x.kind] = eq[x.kind] === x.id && x.kind === "feat" ? null : x.id; eq.manual = true;
    c.setMeta(m); reopen();
  }));
  const sh = el.querySelector("[data-tshare]"); if (sh) sh.onclick = () => shareCard(c);
}
// 칭호 카드 그림(세로 1080×1350) 내려받기
export function shareCard(c) {
  const m = c.meta(), eq = m.titles?.eq || {}, em = TT.byId(eq.mod), en = TT.byId(eq.noun), ef = TT.byId(eq.feat), r = Math.max(em?.rar || 1, en?.rar || 1);
  const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1350; const g = cv.getContext("2d");
  const bg = g.createRadialGradient(540, 560, 60, 540, 600, 900); bg.addColorStop(0, RGLOW[r] || "#222"); bg.addColorStop(1, "#060608"); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = RCOL[r]; g.lineWidth = 6; g.shadowColor = RCOL[r]; g.shadowBlur = 40; g.strokeRect(110, 380, 860, 520); g.shadowBlur = 0;
  g.textAlign = "center"; g.fillStyle = "#f3efe6";
  const fam = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  g.font = `600 34px ${fam}`; g.globalAlpha = .7; g.fillText("After 6PM · 퇴근 후 칭호", 540, 250); g.globalAlpha = 1;
  g.font = `500 52px ${fam}`; g.fillText(em?.name || "", 540, 560);
  g.font = `900 84px ${fam}`; g.fillStyle = RCOL[r]; g.fillText(en?.name || "", 540, 680);
  g.font = `800 36px ${fam}`; g.fillStyle = "#f3efe6"; g.fillText(TT.rarName(r), 540, 790);
  if (ef) { g.font = `700 40px ${fam}`; g.fillStyle = RCOL[ef.rar]; g.fillText("◆ " + ef.name, 540, 1010); }
  const nGot = Object.keys(m.titles?.got || {}).length; g.font = `500 32px ${fam}`; g.fillStyle = "#cfc9bd"; g.fillText(`${c.who ? c.who + " · " : ""}칭호 ${nGot}/${TT.all().length} · ${(m.runs || []).length}번의 인생`, 540, 1120);
  const a = document.createElement("a"); a.download = "after6pm_title.png"; a.href = cv.toDataURL("image/png"); a.click();
}
