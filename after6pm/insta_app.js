// 인별 앱(v4.27): 게임 화면 위에 따로 뜨는 폰 모양 SNS 창. 흰 바탕·자체 글꼴·탭 5개(피드·댓글함·DM·인사이트·협찬함).
// ui.js 가 ctx(jctx + faceSrc·meSrc·bodySrc)를 넘겨 openInsta(ctx, 탭) 으로 연다. 행동은 ctx.doAct 로(행동력·미니게임·장면 흐름 그대로).
import * as INS from "./engine/insta.js";
import * as IGP from "./engine/igpost.js"; // 12-09 게시물 그림·글(피드 칸 번호에서 다시 만든다)
const UTAG = '<span style="display:inline-block;border-radius:999px;padding:1px 7px;font-size:12px;font-weight:700;background:#fff1cc;color:#8a5a00;white-space:nowrap">업의 이해도 덕분</span>'; // 11-28 이해도 효과가 적용된 자리에 다는 꼬리표(흰 바탕용)

// 화보(ui.js CINE_BG·CINE_TAG 에 합친다). 그림 파일이 없으면 이 배경 + 사람 그림 겹치기
export const CINE_BG = { in_hot_roof: "rooftop", in_hot_river: "street", in_hot_popup: "popup", in_hot_gallery: "gallery", in_collab: "cafe", in_shoot: "gallery", in_era: "rooftop", in_brand: "popup", in_fanmeet: "cafe" };
// 12-19 플랫폼 묶음 화보(igp_*): 글 화보(칸 × 주제 묶음·장비·터진 날) · 대세가 바뀌는 날 · 손에 익은 날. 그림이 없으면 집 배경
for (const c of ["photo", "reels", "info", "vlog"]) for (const g of ["life", "out", "work", "pro", "hit", "daily", "fit", "food", "space", "career", "travel", "pet", "fashion"]) CINE_BG[`igp_${c}_${g}`] = "home";
for (const k of ["short", "live", "audio", "room", "letter"]) { CINE_BG[`igp_move_${k}`] = "home"; CINE_BG[`igp_fit_${k}`] = "home"; }
CINE_BG.igp_post = "home";
export const CINE_TAG = Object.fromEntries(Object.keys(CINE_BG).map((k) => [k, "인별그램"]));
export const DUO = new Set(["in_collab", "in_shoot", "in_era", "in_hot_roof", "in_hot_river", "in_hot_popup", "in_hot_gallery"]); // 상대와 나를 같이 세운다

let X = null, el = null, tab = "feed", game = null, tick = null, poll = null, sig = "", sheet = null, edit = null, stOpen = false, trOpen = false, ttlOpen = false, xArm = null, mxPick = {}; // stOpen: 12-14 분야 단계 카드 펼침 · xArm: 12-15 노트 카드 지우기(한 번 누르면 '지울까요?', 한 번 더 누르면 지움)
let postI = null, fresh = null, freshT = null; // 12-09 크게 연 게시물(피드 칸 번호) · 방금 올린 글 알림
const TABS = [["feed", "▦", "피드"], ["inbox", "💬", "댓글함"], ["dm", "✉", "DM"], ["ins", "📈", "인사이트"], ["deal", "🤝", "협찬함"]];
const HANDLE_T = { pastel: "soft", film: "film", black: "mono", bmov: "lol", lux: "luxe" }, HANDLE_P = { daily: "daily", fit: "fit", food: "eats", space: "room", career: "work", travel: "trip", pet: "paws", fashion: "look" };
const k1 = (n) => (n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + "만" : n >= 1000 ? (n / 1000).toFixed(1) + "천" : String(Math.round(n)));

function S() { return X.S; }
function I() { return INS.ens(X.S); }
function handle() { const i = I(), cc = i.cc; return cc ? `${HANDLE_T[cc.tone]}.${HANDLE_P[cc.topic]}_${(i.seed % 90) + 10}` : "새 계정"; }
function badges() { const i = I(), s = S(); return { inbox: i.inbox && i.inbox.t === s.t && !i.inbox.done ? i.inbox.total : 0, dm: (i.dm || []).filter((d) => !d.done).length, deal: (i.offers || []).length }; }

// ───────── 보드(ui.js pgInsta 가 부른다) ─────────
export function board(ctx) {
  X = ctx; const i = I(), s = S(), esc = ctx.esc, b = badges();
  const n = INS.upsThisMonth(s), need = INS.needOf(s), st = INS.stageOf(i);
  return `${ctx.boardHead("insta")}<div class="card igboard"><div class="row"><div class="grow"><h3 style="margin:0">인별그램 <small>${esc(D_LV(ctx, i.f))}</small></h3>
      <div class="tiny muted">${i.cc ? esc(INS.ccName(i.cc)) : "아직 컨셉이 없어요. 앱을 열어 컨셉부터 설계하세요"}</div></div>
      <button class="btn gold" data-igopen="feed">📱 앱 열기${b.inbox + b.dm + b.deal ? ` <b class="tjx-igb">${b.inbox + b.dm + b.deal}</b>` : ""}</button></div>
    <div class="kv" style="margin-top:8px"><div><div class="k">팔로워</div><div class="v gold">${i.f.toLocaleString()}</div></div><div><div class="k">일관성</div><div class="v">${Math.round(i.cons)}</div></div><div><div class="k">약속 · 연속</div><div class="v ${n >= need ? "good" : ""}">${n}/${need} · ${i.streak}달</div></div></div>
    ${INS.banned(s) ? `<div class="tiny" style="margin-top:6px;color:#e0245e;font-weight:700">⛔ 계정 정지 중(${i.ban.left}달 남음)${i.sub?.on ? ` · 부계정 ${i.sub.f.toLocaleString()}명` : ""}</div>` : ""}
    ${i.cc ? `<div class="tiny muted" style="margin-top:6px">컨셉 수명 '${st.n}' · 팬심 ${Math.round(i.fan)} · 논란 ${Math.round(i.ctrv)}${i.trend ? ` · 요즘 유행 ${esc(INS.TOPICS[i.trend.topic].n)} × ${esc(INS.FMTS[i.trend.fmt].n)}` : ""}</div>` : ""}
    ${b.inbox + b.dm + b.deal ? `<div class="igquick">${[["inbox", "💬 댓글함", b.inbox], ["dm", "✉ DM", b.dm], ["deal", "🤝 협찬함", b.deal]].filter((x) => x[2]).map(([k, t, c]) => `<button data-igopen="${k}">${t} <b>${c}</b></button>`).join("")}</div>` : ""}
    <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">인별이 크는 법 자세히 ▾</summary><div class="tiny muted">인별은 매력이 아니라 컨셉·꾸준함·댓글 관리로 커요. 약속한 만큼 못 올리면 연속 기록이 끊기고, 한 달을 통째로 쉬면 두 달간 노출이 반토막 나요.</div></details></div>${chBoard()}${adBoard()}`;
}
// 챌린지(11-26) 플랫폼 칸: 지금 대세 · 내가 있는 곳 · 협찬 단가 · 버티는 중이면 노출과 [갈아타기] · '진짜 사람' 신뢰도. 3년 차 예고부터 보인다
function chInfo() {
  const i = I(), s = S(), P = i.pf, C = INS.IG_CH; if (!i.cc || !P || (P.v2 ? !(P.warn || P.era) : (s.t < C.mv.warnT && !P.era))) return null;
  return { P, C, hold: INS.holding(s), cut: Math.round((1 - INS.pfReach(s)) * 100), keep: Math.round(INS.moveKeep(s) * 100), pay: Math.round(INS.payPct(s) * INS.pfPay(s)), on: INS.realOn(s), real: Math.round(i.real), era: INS.platOf(P.era).n, at: INS.platOf(P.at).n, hm: INS.holdM(s) };
}
const REAL_HOW = "오르는 것: 얼굴 공개·브이로그로 올리기, 현장 촬영, 팬 모임, 핫플·화보·콜라보 촬영, 팬 DM에 길게 답하기. 그런 것 없이 올리기만 한 달은 −1.5, 안 올린 달은 −3.";
const realHow = () => (INS.rpgOn(S()) ? REAL_HOW.replace("현장 촬영", "촬영(그달 첫 촬영)") : REAL_HOW); // 12-14 분야 RPG: 현장 촬영이 촬영에 합쳐졌다
function chBoard() {
  const c = chInfo(); if (!c) return ""; const esc = X.esc, s = S(), A = c.C.ai;
  const state = c.hold ? `<span style="color:#e0245e;font-weight:700">버틴 지 ${c.hm}달 · 노출 −${c.cut}%</span> · 지금 갈아타면 팔로워 약 ${c.keep}%가 따라와요(1년 늦을 때마다 −${INS.mvShow().late}%p)` : c.P.newM > 0 ? `막 이사 왔어요. 새 문법을 익히는 ${c.P.newM}달 동안 올리기 ⚡+${c.C.mv.newAp}` : c.P.era ? "대세 안에 있어요. 대세는 4년쯤마다 또 바뀌어요." : "아직은 여기가 대세예요. 다만 요즘 애들은 다른 곳을 본다는 말이 들려요.";
  return `<div class="card igboard" style="margin-top:8px"><div class="row"><div class="grow"><h3 style="margin:0">플랫폼</h3><div class="tiny muted">${state}</div></div>${c.hold ? `<button class="btn sm" data-igopen="move">갈아타기</button>` : ""}</div>
    <div class="kv a6c-kvw" style="margin-top:8px"><div><div class="k">지금 대세</div><div class="v" style="font-size:13px">${esc(c.era)}</div></div><div><div class="k">내가 있는 곳</div><div class="v ${c.hold ? "bad" : "good"}" style="font-size:13px">${esc(c.at)}</div></div><div><div class="k">협찬 단가</div><div class="v ${c.pay < 100 ? "bad" : ""}">${c.pay}%</div></div></div>
    ${(() => { const K = c.P.at > 0 ? INS.skinOf(s) : null; return K?.good?.length ? `<div class="tiny" style="margin-top:6px">${esc(INS.plName(c.P.at))}에서 잘 먹히는 것: ${esc(K.good.join(" · "))}${K.bad?.length ? `<span class="muted"> · 덜 먹히는 것: ${esc(K.bad.join(" · "))}</span>` : ""}</div>` : ""; })()}
    ${c.on ? `<div class="tiny" style="margin-top:8px">'진짜 사람' 신뢰도 <b>${c.real}</b> <span class="muted">· ${s.t >= A.t0 ? `AI 계정 탓에 단가가 해마다 ${INS.aiShow().perY}%씩(최대 ${INS.aiShow().max}%) 내려가요. 신뢰도가 높으면 절반만` : "사람이 직접 하는 계정이라는 믿음"}</span></div><div class="meter" style="margin-top:4px"><i style="width:${c.real}%;background:${c.real >= 60 ? "#2e9e5b" : c.real >= 35 ? "#d9a520" : "#e0245e"}"></i></div>
    <details style="margin-top:6px"><summary class="tiny muted" style="cursor:pointer">무엇으로 오르나 ▾</summary><div class="tiny muted">${realHow()} ${INS.rpgOn(s) ? "촬영(⚡1, 달 2번)은 앱의 피드에 있어요." : "현장 촬영(⚡1, 한 달 1번)은 앱의 피드에 있어요."}</div></details>` : ""}</div>`;
}
// 앱 피드의 플랫폼 카드: [갈아타기] · [현장 촬영]
function chFeed() {
  const c = chInfo(); if (!c) return ""; const esc = X.esc, s = S(), whyS = INS.canShoot(s);
  if (!c.hold && !c.on && !(c.P.newM > 0)) return "";
  return `<div class="igcard" style="margin:0 14px 8px${c.hold ? ";border-color:#f6c6d4;background:#fff7f8" : ""}"><b>${c.hold ? `대세는 ${esc(c.era)}` : `지금 대세: ${esc(c.era)}`}</b> <small>협찬 단가 ${c.pay}%</small>
    ${c.hold ? `<div class="igsub" style="margin:2px 0 0">${esc(c.at)}에서 버틴 지 ${c.hm}달 · 노출 −${c.cut}% · 지금 옮기면 약 ${c.keep}%가 따라와요</div>` : c.P.newM > 0 && KL() === "grid" ? `<div class="igsub" style="margin:2px 0 0">새 문법을 익히는 중: ${c.P.newM}달 동안 올리기 ⚡+${c.C.mv.newAp}</div>` : ""}
    ${c.on ? `<div class="igmeter" style="margin:6px 0 0"><div class="row"><span>'진짜 사람' 신뢰도 <b>${c.real}</b></span><span>${s.t >= c.C.ai.t0 ? "높을수록 단가가 덜 깎여요" : "사람이 직접 하는 계정이라는 믿음"}</span></div><div class="igmb"><i style="width:${c.real}%"></i></div></div>
    <details style="margin-top:4px"><summary style="font-size:12px;color:#8e8e8e;cursor:pointer">무엇으로 오르나 ▾</summary><div class="igsub" style="margin:4px 0 0">${realHow()}</div></details>` : ""}
    <div class="igacts" style="padding:0;margin-top:6px">${c.hold ? `<button class="igbtn pri" data-igmove>갈아타기</button>` : ""}${c.on && !INS.rpgOn(s) ? `<button class="igbtn" data-igfield ${whyS ? `data-why="${esc(whyS)}"` : ""}>현장 촬영 ⚡1</button>` : ""}</div></div>
    ${sheet === "move" && c.hold ? `<div class="igsheet"><div class="igsh">대세로 갈아탈까요? → ${esc(c.era)}${INS.pfLine(c.P.era) ? `<div style="font-weight:500;margin-top:2px">${esc(INS.pfLine(c.P.era).trim())}</div>` : ""}</div><button data-igmovego><b>갈아탄다</b><span>팔로워 ${I().f.toLocaleString()} → 약 ${Math.round(I().f * c.keep / 100).toLocaleString()}(${c.keep}%) · 석 달은 올리기 ⚡+${c.C.mv.newAp} · 되돌릴 수 없어요</span></button><button data-igmove><b>조금 더 버틴다</b><span>지금 노출 −${c.cut}%(해마다 ${Math.round(c.C.mv.decayY * 100)}%씩) · 1년 늦을 때마다 따라오는 비율 −${INS.mvShow().late}%p(최저 ${INS.mvShow(S()).min}%)</span></button></div>` : ""}`;
}
function D_LV(ctx, f) { const L = ctx.D.INSTA_LV; let k = 0; L.forEach((x, j) => { if (f >= x.f) k = j; }); return /계정$/.test(L[k].n) ? L[k].n : L[k].n + " 계정"; } // 12-05 "새 계정 계정"

// ───────── 창 열고 닫기 ─────────
export function openInsta(ctx, t = "feed", opt = {}) {
  X = ctx; tab = TABS.some((x) => x[0] === t) ? t : t === "inboxplay" ? "inbox" : "feed"; sheet = t === "move" ? "move" : null; edit = !I().cc ? {} : null;
  if (!el) { el = document.createElement("div"); el.className = "igapp"; document.body.appendChild(el); }
  draw();
  if (t === "inboxplay") startGame();
  clearInterval(poll); poll = setInterval(() => { if (!el || !el.isConnected) return clearInterval(poll); if (game) return; const s2 = sigOf(); if (s2 !== sig) draw(); }, 600);
}
export function closeInsta() { postI = null; fresh = null; clearTimeout(freshT); stopGame(); clearInterval(poll); el?.remove(); el = null; try { X?.render(); } catch (e) {} }
function sigOf() { const s = S(), i = I(); return [s.t, s.ap, s.pending ? 1 : 0, i.f, i.upN, i.upT, (i.dm || []).filter((d) => !d.done).length, i.inbox?.done, (i.offers || []).length, i.cc && INS.ccKey(i.cc), i.plan, i.insT, Math.round(i.cons), i.ban?.left || 0, i.sub?.on ? 1 : 0, (i.hidAds || []).length, i.meetT, i.pf?.at, i.pf?.era, i.pf?.newM, Math.round(i.real ?? 0), i.fsT, i.pf?.ad ? JSON.stringify(i.pf.ad) : "", ...(INS.rpgOn(s) ? [i.rpg.n, i.rpg.note.length, i.rpg.scN, i.rpg.seq, Math.round(Object.values(i.rpg.gxp || {}).reduce((a, b) => a + b, 0)), JSON.stringify(i.rpg.wl || {}), i.rpg.bk?.n, i.rpg.vd?.n, i.rpg.mt, stOpen ? 1 : 0, xArm, (i.rpg.im || []).join(","), i.rpg.mm?.id, Object.keys(i.rpg.cb || {}).length, Object.keys(i.rpg.cbH || {}).length, JSON.stringify(i.rpg.lt?.mx || null), i.rpg.lt?.nf?.n, ...(INS.treeOn(s) ? [JSON.stringify(i.rpg.tr.got), i.rpg.tr.c1?.d, i.rpg.tr.c2 ? 1 : 0, INS.treeFree(s), i.rpg.tr.ts, Object.keys(i.rpg.tr.tt || {}).length, trOpen ? 1 : 0, ttlOpen ? 1 : 0] : [])] : [])].join("|"); } // 12-15 묶음 5: 트리·칭호 // 12-14 분야 RPG: 촬영·노트가 바뀌면 다시 그린다

let drawK = ""; // 12-15 QA 2차: 같은 탭·같은 화면을 다시 그릴 때는 스크롤 자리를 지킨다(노트 × 첫 누름에 맨 위로 튀던 것)
function draw() {
  if (!el) return; sig = sigOf();
  const dk = `${tab}|${edit ? 1 : 0}`, sc0 = dk === drawK ? el.querySelector(".igbody")?.scrollTop || 0 : 0; drawK = dk;
  const b = badges(), esc = X.esc, K = I().cc ? KS() : null, KK = K && K.lay !== "grid" ? K : null; // 12-10 플랫폼 화면(컨셉이 생긴 뒤부터)
  if (KK) igkCss();
  const kst = KK ? ` style="--k-bg:${KK.col.bg};--k-fg:${KK.col.fg};--k-sub:${KK.col.sub};--k-ac:${KK.col.ac};--k-acfg:${KK.col.acFg};--k-card:${KK.col.card};--k-line:${KK.col.line}"` : "";
  el.innerHTML = `<div class="igph${KK ? ` igk igk-k-${KK.lay}` : ""}"${kst}><div class="igscr">
    <div class="igbar">${KK ? `<span class="igk-wm">${esc(kWord())}</span>` : ""}<span class="ighd">${esc(handle())}</span><span class="igap">⚡${S().ap}</span><button class="igx" data-igx aria-label="닫기">✕</button></div>
    <div class="igbody${KK && tab === "feed" && !edit ? " igk-feed" : ""}">${body()}</div>
    <nav class="igtabs">${TABS.map(([k, ic, n], j) => `<button class="${tab === k ? "on" : ""}" data-igtab="${k}"><span class="ii">${KK ? KK.ic[j] : ic}</span><span class="il">${esc(KK ? KK.tabs[j] : n)}</span>${b[k] ? `<i>${b[k]}</i>` : ""}</button>`).join("")}</nav>
    ${postOv()}${freshHtml()}${KK ? introK() : ""}
  </div></div>`;
  if (sc0) { const b2 = el.querySelector(".igbody"); if (b2) b2.scrollTop = sc0; }
  bind();
}
function body() { try { if (edit) return pgConcept(); return { feed: pgFeed, inbox: pgInbox, dm: pgDm, ins: pgIns, deal: pgDeal }[tab](); } catch (e) { console.warn(e); return `<div class="igpad">화면 오류: ${X.esc(String(e.message || e))}</div>`; } }

// ───────── 피드 ─────────
function feedParts() {
  const i = I(), s = S(), esc = X.esc, st = INS.stageOf(i), n = INS.upsThisMonth(s), need = INS.needOf(s), vb = KS()?.verb || {};
  const ap = X.E.apCost(s, "in_post"), why = X.E.canAct(s, "in_post", "on"), whyR = X.E.canAct(s, "in_reel");
  const rest = `<button class="igbtn" data-igreel ${whyR ? `data-why="${esc(whyR)}"` : ""}>${esc(vb.reel || "실험 릴스")} ⚡2</button><button class="igbtn" data-igplan>약속</button>${i.f >= INS.F30.sub.minF || i.sub?.f ? `<button class="igbtn" data-igsub>부계정</button>` : ""}`;
  return { ap, why, n, need, plan: INS.PLANS[i.plan].n,
    cb: `<div class="igcb"><span>컨셉: ${esc(INS.ccName(i.cc))}</span><button data-igedit>바꾸기</button></div>${rpgImg()}`, // 12-15 분야 RPG 묶음 3: 컨셉 줄 아래 계정 이미지 한 줄(끄면 빈 글)
    meter: `<div class="igmeter"><div class="row"><span>컨셉 일관성 <b>${Math.round(i.cons)}</b></span><span>${esc(INS.PLANS[i.plan].n)} 약속 <b>${n}/${need}</b> · ${i.streak}달 연속${i.angry > 0 ? ' · <em class="igbad">노출 반토막</em>' : ""}</span></div><div class="igmb"><i style="width:${Math.round(i.cons)}%"></i></div></div>`,
    chips: `<div class="igchips"><span>수명 '${st.n}'</span>${i.trend ? `<span>유행 ${esc(INS.TOPICS[i.trend.topic].n)}×${esc(INS.FMTS[i.trend.fmt].n)}</span>` : ""}<span class="igfan">팬심 ${Math.round(i.fan)}</span><span class="igctv">논란 ${Math.round(i.ctrv)}</span></div>`,
    extra: `${f30Feed()}${rpgFeed()}${adFeed()}
    ${KL() === "grid" || INS.holding(s) || INS.realOn(s) ? chFeed() : ""}`, // 12-10 플랫폼 화면은 '새 문법' 줄을 위에 따로 둔다
    acts: `<div class="igacts">${KL() === "live" ? "" : `<button class="igbtn pri" data-igpost ${why ? `data-why="${esc(why)}"` : ""}>${esc(vb.post || "＋ 올리기")} ⚡${ap}</button>`}${rest}</div>`,
    sheets: `${sheet === "sub" ? `<div class="igsheet"><div class="igsh">부계정 키우기 · 지금 ${(i.sub?.f || 0).toLocaleString()}명</div><button class="${i.sub?.on ? "on" : ""}" data-igsetsub="1"><b>키운다</b><span>매달 멘탈 ${INS.F30.sub.mental}·피로 조금. 본계정의 ${Math.round(INS.F30.sub.share * 100)}%까지 천천히 따라 커요. 본계정이 막히면 이사 갈 곳</span></button><button class="${i.sub?.on ? "" : "on"}" data-igsetsub="0"><b>안 키운다</b><span>품이 안 들어요. 대신 계정이 막히면 0부터</span></button></div>` : ""}
    ${sheet === "post" ? (INS.IG_PLAT_ON ? candSheet(vb) : `<div class="igsheet"><div class="igsh">이번 ${esc(kJo(vb.unit || "게시물", "은", "는"))}?</div>${Object.entries(INS.POSTS).map(([k, p]) => `<button data-igkind="${k}"><b>${esc(p.n)}</b><span>${esc(p.d)}</span></button>`).join("")}</div>`) : ""}
    ${sheet === "plan" ? `<div class="igsheet"><div class="igsh">업로드 약속(올리기 1번 = 한 주치 몰아 올리기)</div>${Object.entries(INS.PLANS).map(([k, p]) => `<button class="${+k === i.plan ? "on" : ""}" data-igsetplan="${k}"><b>${esc(p.n)} · 한 달 ${p.need}번</b><span>노출 ×${p.mult}${p.mental ? ` · 매달 멘탈 ${p.mental}` : ""}</span></button>`).join("")}</div>` : ""}` };
}
function pgFeed() {
  { const lay = KL(); if (lay !== "grid") { igkCss(); igCss(); return `${ttlBand()}${pgFeedK(lay)}`; } } // 12-15 묶음 5: 칭호 띠는 프로필 위 // 12-10 플랫폼 화면
  const i = I(), esc = X.esc, Pt = feedParts();
  const cells = [...(i.feed || [])].slice(0, 9); while (cells.length < 9) cells.push(null);
  const pf = X.meSrc ? X.meSrc("smile") : "";
  return `${ttlBand()}<div class="igprof"><div class="igav"><div>${pf ? `<img src="${pf}" alt="">` : ""}</div></div>
      <div class="igst"><div><b>${i.posts + i.reels + i.dealsDone}</b>게시물</div><div><b>${k1(i.f)}</b>팔로워</div><div><b>${(i.eng * 100).toFixed(1)}%</b>참여율</div></div></div>
    <div class="ignm"><b>${esc(S().me.name)}</b> <span>퇴근 후 인별러 · ${esc(INS.TOPICS[i.cc.topic].n)}</span></div>
    ${Pt.cb}
    ${Pt.meter}
    ${Pt.chips}
    ${Pt.extra}
    ${Pt.acts}
    ${Pt.sheets}
    <div class="iggrid igp-grid">${cells.map((c, j) => c ? cellHtml(c, j) : `<div class="empty"></div>`).join("")}</div>
    <div class="igtip">${cells.some((c) => c && (c.k === "off" || c.k === "ad")) ? "테두리 친 칸이 컨셉을 벗어난 글이에요. 피드가 흩어질수록 일관성이 떨어져요." : cells.some(Boolean) ? "칸을 누르면 게시물이 크게 열려요." : "컨셉대로 올리면 피드가 한 장처럼 이어져요."}</div>`;
}
// 특이 요소(f30): 정지 배너 · 팬 모임 열기(팬심 70+일 때만) · 숨긴 광고 경고
function f30Feed() {
  const i = I(), s = S(), esc = X.esc, out = [];
  if (INS.banned(s)) out.push(`<div class="igcard" style="border-color:#f6c6d4;background:#fff7f8;margin:0 14px 8px"><b style="color:#e0245e">⛔ 계정 정지 중 · ${i.ban.left}달 남음</b><div class="igsub" style="margin:2px 0 0">올리기·댓글·협찬이 멈췄어요. 팬심이 매달 식어요${i.sub?.on ? "(부계정에서 근황을 올려 덜 식어요)" : ""}.</div></div>`);
  const why = INS.canMeet(s);
  if (!why) out.push(`<div class="igcard" style="border-color:#d9ccf5;background:#faf7ff;margin:0 14px 8px"><b>🎉 팬 모임을 열 수 있어요</b><div class="igsub" style="margin:2px 0 6px">팬심 ${Math.round(i.fan)}. 꽉 차면 충성 팬이 생기고, 텅 비면 빈 의자 사진이 박제돼요.</div><button class="igbtn pri wide" style="margin-top:0" data-igmeet>팬 모임 계획하기</button></div>`);
  else if (i.fan >= INS.F30.meet.minFan - 10 && i.f >= INS.F30.meet.minF && !INS.banned(s)) out.push(`<div class="igtip" style="padding:0 14px 6px">🎉 팬 모임: ${esc(why)}</div>`);
  return out.join("");
}
// 12-14 분야 RPG 묶음 1(스위치를 켤 때만, 주소 해시 -igrpg): 첫 게시물 준비(촬영 n/3) · 콘텐츠 노트 6칸 · 촬영(⚡1, 달 2번) 장소 고르기
// 12-15 분야 RPG 묶음 3: 계정 이미지 한 줄(최근 12편 중 같은 분야 8편 '굳는 중' · 11편 '굳음') · 지금 도는 밈. 일어난 것만 쓴다
function rpgImg() {
  const s = S(), i = I(), R = i.rpg; if (!INS.rpgOn(s) || !R || !i.cc || !INS.RPGD.gateDone(R)) return "";
  const esc = X.esc, G = INS.RPGD, im = G.imgOf(R), a = INS.memeAge(s), M = a >= 0 ? G.MEME[R.mm.id] : null;
  const V = INS.mixView ? INS.mixView(s) : null, mx = V?.mx ? ` · ${mxIc(V.mx.a, V.mx.b)} ${V.live ? `<b>'${esc(V.nf.n)}'</b>` : `섞는 중 <span style="white-space:nowrap">#${esc(G.tagName(V.mx.ka))} × #${esc(G.tagName(V.mx.kb))}</span>`}` : ""; // 12-15 묶음 6
  return `<div class="igrp-img">계정 이미지: ${im.st && im.f ? `<b>${esc(G.fieldN(im.f))} 계정</b>(${G.IMG_N[im.st]})` : esc(G.IMG_N[0])}${mx}${M ? ` · 지금 도는 밈 <b>'${esc(M.n)}'</b>${M.f.includes(i.cc.topic) ? '<span style="white-space:nowrap">(내 분야)</span>' : ""}` : ""}</div>`;
}
function rpgFeed() {
  const s = S(), i = I(), R = i.rpg; if (!INS.rpgOn(s) || !R || !i.cc) return "";
  rpgCss(); const esc = X.esc, G = INS.RPGD, K = G.IG_RPG, tp = i.cc.topic, left = INS.shootLeft(s), gate = !G.gateDone(R), fitN = R.note.filter((c) => c.f === tp).length;
  const card = (c) => c ? `<div class="igrp-c${c.f === tp ? " fit" : ""}${c.rare ? " rare" : ""}"><b>${G.FIELDS[c.f]?.ic || ""} <span style="white-space:nowrap">#${esc(G.cardName(c))}</span></b><span class="igrp-st">${G.STAR(c.st)}</span><small>${esc(G.FIELDS[c.f]?.n || "")} · ${esc(G.SPOT[c.sp]?.n || "")}${c.w ? ` · ${esc(c.w)}` : ""}</small><button class="igrp-x${xArm === c.id ? " arm" : ""}" data-igcdrop="${c.id}" aria-label="지우기">${xArm === c.id ? "지울까요?" : "×"}</button></div>` : `<div class="igrp-c empty"><small>빈 칸</small></div>`;
  const head = gate ? `<div class="row"><b>첫 게시물 준비</b><small>촬영 ${R.n || 0}/${K.gate}</small></div><div class="igrp-gate">${Array.from({ length: K.gate }, (_, j) => `<i class="${j < (R.n || 0) ? "on" : ""}"></i>`).join("")}</div><div class="igsub" style="margin:4px 0 0">촬영 세 번이면 첫 게시물을 올릴 수 있어요. 찍은 조각은 콘텐츠 카드가 되어 노트에 들어가요.</div>`
    : `<div class="row"><b>콘텐츠 노트</b><small>${R.note.length}/${K.noteMax} · 컨셉과 맞는 카드 ${fitN}장</small></div><div class="igsub" style="margin:2px 0 0">올리기 한 번에 컨셉과 맞는 카드 한 장을 써요(★마다 노출 +${Math.round(K.card.per * 100)}%). 카드가 없어도 올릴 수 있어요.</div>`;
  const ws = left <= 0 ? `이번 달 촬영은 ${K.shoot.perMonth}번 다 했어요` : X.E.canActBase ? X.E.canActBase(s, "in_shoot") : null;
  const kid = (s.fam?.kids || []).length > 0;
  const spots = sheet === "shoot" ? `<div class="igsheet"><div class="igsh">어디서 찍을까요? <span style="font-weight:500">이번 달 ${left}/${K.shoot.perMonth}</span></div>${INS.openSpots(s).map((P) => { const w = X.E.canAct(s, "in_shoot", P.id), tags = G.spotTags(P, kid), v = R.spot[P.id] || 0;
      return `<button data-igshootgo="${P.id}" ${w ? `data-why="${esc(w)}"` : ""}><b>${esc(P.n)} <small>⚡${P.ap || 1}${P.cost ? ` · ${INS.spotCost(s, P)}만` : ""}${v ? ` · ${v}번 찍음` : ""}${R.rare[P.id] !== undefined ? " · 도감 ★" : ""}</small></b><span>${tags.map((k) => `<em class="igrp-t${G.fieldOf(k) === tp ? " fit" : ""}">#${esc(G.tagName(k))}</em>`).join(" ")}</span></button>`; }).join("")}</div>` : "";
  return `${gate ? "" : rpgStage(s, i, R)}${treeCard(s)}<div class="igcard igrp" style="margin:0 14px 8px">${head}
    <div class="igrp-note">${Array.from({ length: K.noteMax }, (_, j) => card(R.note[j])).join("")}</div>
    <div class="igacts" style="padding:0;margin-top:6px"><button class="igbtn${gate ? " pri" : ""}" data-igshoot ${ws ? `data-why="${esc(ws)}"` : ""}>📷 촬영 ⚡1 <small>${left}/${K.shoot.perMonth}</small></button></div></div>${spots}`;
}
// 12-14 분야 RPG 묶음 2: 분야 단계 카드(접으면 위 3줄) · 벽 앞일 때만 벽 카드. 얻은 힘만 적는다(앞으로 생길 힘은 쓰지 않는다)
function rpgStage(s, i, R) {
  const esc = X.esc, G = INS.RPGD, Q = G.IG_G, tp = i.cc.topic;
  const fs = Object.keys(G.FIELDS).filter((f) => (R.gxp[f] || 0) > 0 || f === tp).sort((a, b) => (b === tp) - (a === tp) || G.gLv(R, b) - G.gLv(R, a) || (R.gxp[b] || 0) - (R.gxp[a] || 0));
  const row = (f) => { const lv = G.gLv(R, f), x = Math.round(R.gxp[f] || 0), lo = Q.lvXp[lv - 1], hi = lv >= 10 ? lo : Q.lvXp[lv], wall = G.atWall(R, f), pct = lv >= 10 ? 100 : Math.max(0, Math.min(100, Math.round(100 * (x - lo) / Math.max(1, hi - lo))));
    return `<div class="igrp-lv${f === tp ? " igrp-me" : ""}"><b>${G.FIELDS[f].ic} ${esc(G.fieldN(f))}</b><span>Lv${lv} ${esc(Q.lvN[lv - 1])}</span><i><u style="width:${wall ? 100 : pct}%"${wall ? ' class="wall"' : ""}></u></i><small>${wall ? "벽 앞" : lv >= 10 ? x : `${x}/${hi}`}</small></div>`; };
  const lv = G.gLv(R, tp), pw = [];
  if (lv >= 2) pw.push(`컨셉대로 글 일관성 +${(Q.cons * G.lowLv(R, tp)).toFixed(1)} · 카드 ★3 +${Math.round(Q.star3 * G.lowLv(R, tp) * 100)}%p`);
  if (lv >= 4) pw.push("인사이트 정보 1/3부터");
  if (lv >= 7) pw.push(`맞는 협찬 제안 +${Math.round(Q.lv7.fit * 100)}%p · 단가 ×${Q.lv7.pay}`);
  if (lv >= 8) pw.push("같은 분야 리브랜딩에 팔로워 그대로");
  if (lv >= 10) pw.push("해마다 강의·심사 제안");
  const wf = INS.wallsNow(s)[0], W = wf ? INS.wallInfo(s, wf) : null, ff = wf || tp, bl = INS.bookLeft(s), vl = INS.videoLeft(s);
  const why = (id) => X.E.canAct(s, id, ff), wb = why("in_book"), wm = why("in_meet"), wv = vl <= 0 ? `이번 달은 남의 피드를 ${Q.per.video}번 다 훑었어요` : null; /* 12-21 재미 손질: 단추 이름을 인별 말로 */
  const btns = `<div class="igacts" style="padding:0;margin-top:6px"><button class="igbtn" data-igbook="${ff}" ${wb ? `data-why="${esc(wb)}"` : ""}>📖 레퍼런스 사진집 ⚡1 <small>${bl}/${Q.per.book}</small></button><button class="igbtn" data-igvideo="${ff}" ${wv ? `data-why="${esc(wv)}"` : ""}>🎬 남의 피드 훑기 <small>${vl}/${Q.per.video}</small></button><button class="igbtn" data-igmeetf="${ff}" ${wm ? `data-why="${esc(wm)}"` : ""}>👥 계정 모임 ⚡1</button></div>`;
  const wcard = W ? `<div class="igcard igrp igrp-wall" style="margin:0 14px 8px"><div class="row"><b>${esc(G.fieldN(wf))} · ${esc(W.name)}</b><small>${W.wait ? "숨 고르는 중" : W.ready ? "재료가 모였다" : `재료 ${W.got}/3`}</small></div>
    <div class="igsub" style="margin:2px 0 4px">경험치가 벽 앞에서 멈췄어요. ${W.n === 0 ? "재료 두 칸" : "앞의 두 칸"}이 차면 벽에 부딪쳐 볼 수 있어요. 세 칸이면 더 쉬워요.${W.rare ? ` 장소 도감 ${W.rare}칸도 힘이 돼요.` : ""}</div>
    ${W.slots.map((x) => `<div class="igrp-slot${x.ok ? " ok" : ""}"><b>${x.ok ? "✓" : "·"} ${esc({ r: "인연", e: "경험", b: "공부", f: W.n === 1 ? "꾸준함" : "원조다움" }[x.k])}</b>${x.how && String(x.how).startsWith(x.n) ? `<span>${esc(x.how)}</span>` : `<span>${esc(x.n)}</span><small>${esc(x.how)}</small>`}</div>`).join("")}${btns}</div>` : ""; // 12-15 QA: 이름과 채우는 법이 같은 글이면 한 번만
  return `${wcard}<div class="igcard igrp" style="margin:0 14px 8px"><div class="row" data-igstopen style="cursor:pointer"><b>분야 단계</b><small>${stOpen ? "접기 ▴" : fs.length > 3 ? `${fs.length}개 · 펼치기 ▾` : "펼치기 ▾"}</small></div>
    ${(stOpen ? fs : fs.slice(0, 3)).map(row).join("")}${stOpen && pw.length ? `<div class="igsub" style="margin:6px 0 0"><b>${esc(G.fieldN(tp))} Lv${lv}의 힘</b> · ${esc(pw.join(" · "))}</div>` : ""}${stOpen && !W ? btns : ""}</div>`;
}
// 12-15 묶음 5: 칭호 띠(프로필 위) · 스킬 트리 카드. 아직 일어나지 않은 판(2차판)은 그리지 않는다. 찍을 수 있는 칸만 버튼
function ttlBand() {
  const s = S(), B = INS.titleBand ? INS.titleBand(s) : null; if (!B) return ""; rpgCss(); const esc = X.esc;
  const cur = B.cur ? B.name(B.cur) : "칭호 띠를 내려 두었다";
  const list = ttlOpen ? `<div class="igtt-list">${B.ids.map((id) => `<button class="${id === B.cur ? "on" : ""}" data-igttlpick="${id}"><b>${esc(B.name(id))}</b><small>${esc(B.how(id))}</small></button>`).join("")}<button data-igttlpick=""><b>띠 내리기</b><small>칭호를 걸지 않는다</small></button></div>` : "";
  return `<div class="igtt-band" data-igttl><span>🏷</span><b>${esc(cur)}</b><small>칭호 ${B.ids.length}개 ${ttlOpen ? "▴" : "▾"}</small></div>${list}`;
}
function treeCard(s) {
  const V = INS.treeView ? INS.treeView(s) : null; if (!V || (!V.pts && !V.st.c1)) return "";
  const esc = X.esc, D = V.def, T = V.st, m = T.c1 ? D.dirs[T.c1.d] : null, can = new Set(V.open);
  const job = m ? (T.c2 ? m.c2 : m.c1) : "견습";
  const chip = (x, tier) => { const got = T.got[x.id] === 1, half = T.got[x.id] === 0.5, ok = can.has(x.id), cost = half ? D.cost.half : D.cost[tier];
    return `<div class="igtr-n${got ? " on" : half ? " half" : ok ? " can" : ""}${x.end ? " end" : ""}"${ok ? ` data-igtree="${x.id}"` : ""}><b>${esc(x.n)}</b><small>${esc(x.d)}</small>${ok ? `<em>${cost}점${half ? " · 반쯤 찍힘" : ""}</em>` : half ? "<em>반쯤 찍힘</em>" : ""}</div>`; };
  const line = (L, tier) => `<div class="igtr-l">${L.map((x) => chip(x, tier)).join("")}</div>`;
  const others = m ? Object.keys(D.dirs).filter((k) => k !== T.c1.d) : [];
  const body = !trOpen ? "" : `
    <div class="igtr-h">견습</div>${line(D.base, "base")}
    ${m ? `<div class="igtr-h">1차판 · ${esc(m.n)} <small>${esc(m.c1)}</small></div>${line(m.s1, "s1")}
    <div class="igtr-h">다른 방향 <small>${V.sub}/${D.sub}칸</small></div>${others.map((k) => `<div class="igtr-sub"><span>${esc(D.dirs[k].n)}</span>${line(D.dirs[k].s1, "s1")}</div>`).join("")}` : ""}
    ${m && T.c2 ? `<div class="igtr-h">플랫폼판 · ${esc(m.n)} <small>${esc(m.c2)}</small></div>${line(m.s2, "s2")}${others.filter((k) => D.dirs[k].s2.some((x) => T.got[x.id])).map((k) => `<div class="igtr-sub"><span>${esc(D.dirs[k].n)}</span>${line(D.dirs[k].s2.filter((x) => T.got[x.id]), "s2")}</div>`).join("")}` : ""}
    ${Object.values(D.groups).filter((g) => !g.need || T[g.need]).map((g) => `<div class="igtr-h">${esc(g.n)}</div>${line(g.nodes, "grp")}`).join("")}
    ${m && !T.c2 ? `<div class="igtr-h">주방향 <small>바꾸면 옛 주방향 칸은 ${D.sub}칸까지 남고 나머지는 포인트로 돌아온다</small></div><div class="igtr-dir">${Object.keys(D.dirs).map((k) => `<button class="${k === T.c1.d ? "on" : ""}" ${k === T.c1.d ? "" : `data-igtrdir="${k}"`}>${esc(D.dirs[k].n)}</button>`).join("")}</div>` : ""}`;
  return `<div class="igcard igrp igtr" style="margin:0 14px 8px"><div class="row" data-igtropen style="cursor:pointer"><b>스킬 트리 · ${esc(job)}</b><small>${V.free ? `<em class="igtr-pt">포인트 ${V.free}</em> ` : ""}${trOpen ? "접기 ▴" : "펼치기 ▾"}</small></div>${body}</div>`;
}
function rpgCss() {
  if (document.getElementById("igrp-css")) return;
  const st = document.createElement("style"); st.id = "igrp-css";
  st.textContent = `.igrp .row{display:flex;justify-content:space-between;align-items:baseline;gap:6px}
.igrp-gate{display:flex;gap:4px;margin-top:6px}.igrp-gate i{flex:1;height:6px;border-radius:3px;background:#e6e6e6}.igrp-gate i.on{background:#0095f6}
.igrp-note{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:8px}
.igrp-c{position:relative;border:1px solid #e6e6e6;border-radius:9px;padding:5px 6px;background:#fff;min-height:54px;display:flex;flex-direction:column;gap:1px}
.igrp-c b{font-size:12px;line-height:1.25;word-break:keep-all;padding-right:12px}.igrp-c small{font-size:10.5px;color:#8e8e8e;line-height:1.2}
.igrp-c.fit{border-color:#9fd0ff;background:#f3f9ff}.igrp-c.rare{border-color:#e7c35a;background:#fffaf0}.igrp-c.empty{background:#fafafa;border-style:dashed;align-items:center;justify-content:center}
.igrp-st{font-size:11px;color:#d9a520;letter-spacing:-1px}
.igrp-x{position:absolute;top:0;right:0;border:0;background:none;color:#9a9a9a;font-size:17px;line-height:1;padding:5px 7px;min-width:28px;min-height:28px}.igrp-x.arm{background:#ed4956;color:#fff;border-radius:0 9px 0 9px;font-size:12px;font-weight:700;top:auto;bottom:0;left:0;right:0;border-radius:0 0 9px 9px;padding:5px 8px} /* QA 2차: 누른 상태는 카드 아래 띠(28px 유지, 이름 안 덮음) */
.igrp-img{margin:-2px 14px 6px;font-size:12px;color:#8e8e8e}.igrp-img b{color:#262626}
.igrp-cbs{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}.igrp-cb{border:1px dashed #e0e0e0;border-radius:8px;padding:4px 6px;display:flex;flex-direction:column;min-height:34px}.igrp-cb b{font-size:12px;color:#b5b5b5}.igrp-cb small{font-size:10.5px;color:#8e8e8e;line-height:1.25}
.igrp-cb.on{border:1px solid #e7c35a;background:#fffaf0}.igrp-cb.on b{color:#7a5a00}.igrp-cb.hint{border-style:solid;border-color:#9fd0ff;background:#f3f9ff}.igrp-cb.hint b{color:#0b5394}
.igsheet .igrp-t{font-style:normal;color:#737373;background:none;padding:0;border:0;border-radius:0;box-shadow:none}.igsheet .igrp-t.fit{color:#0a6fc2;font-weight:700}
.igrp-lv{display:grid;grid-template-columns:minmax(0,1.3fr) auto minmax(0,1fr) auto;gap:6px;align-items:center;margin-top:5px;font-size:12px}.igrp-lv b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.igrp-lv span{font-size:11.5px;color:#262626}
.igrp-lv i{display:block;height:5px;border-radius:3px;background:#efefef;overflow:hidden}.igrp-lv u{display:block;height:100%;background:#0095f6;text-decoration:none}.igrp-lv u.wall{background:#e0a32a}.igrp-lv small{font-size:10.5px;color:#8e8e8e;white-space:nowrap}.igrp-lv.igrp-me b{color:#0a6fc2}
.igrp-wall{border-color:#efd08a;background:#fffbf0}.igrp-slot{display:grid;grid-template-columns:auto 1fr;gap:0 6px;margin-top:4px;font-size:12px}.igrp-slot b{grid-row:span 2;font-size:12px;color:#8e8e8e;white-space:nowrap}.igrp-slot.ok b{color:#2e9d57}
.igrp-slot span{font-size:12px}.igrp-slot small{font-size:10.5px;color:#8e8e8e}.igrp-slot.ok span{color:#2e9d57}
.igmx-ic{position:relative;display:inline-block;width:1.15em;height:1.15em;vertical-align:-2px}.igmx-ic i{position:absolute;left:0;top:0;font-style:normal;line-height:1.15em}.igmx-ic i:first-child{clip-path:inset(0 50% 0 0)}.igmx-ic i:last-child{clip-path:inset(0 0 0 50%)}
.igmx{margin-top:10px}.igmx-h{font-size:12px;font-weight:700;margin:6px 0 2px}.igmx-nm{display:flex;gap:6px;margin-top:6px}.igmx-nm input{flex:1;min-width:0;padding:6px 8px;border:1px solid #dbdbdb;border-radius:8px;font-size:13px;background:#fff;color:#262626}
.igtt-band{display:flex;align-items:center;gap:6px;margin:6px 14px 2px;padding:5px 10px;border-radius:14px;background:linear-gradient(90deg,#fff4d6,#fdf0ff);border:1px solid #f0d58a;font-size:12.5px;cursor:pointer}.igtt-band b{color:#6b4b00;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.igtt-band small{color:#8e8e8e;font-size:11px;white-space:nowrap}
.igtt-list{margin:2px 14px 6px;display:grid;grid-template-columns:repeat(2,1fr);gap:4px}.igtt-list button{border:1px solid #e6e6e6;border-radius:8px;background:#fff;padding:5px 7px;text-align:left;display:flex;flex-direction:column;gap:1px}.igtt-list button b{font-size:12px}.igtt-list button small{font-size:10.5px;color:#8e8e8e}.igtt-list button.on{border-color:#e7c35a;background:#fffaf0}
.igtr-h{margin:8px 0 3px;font-size:12px;font-weight:700;color:#262626}.igtr-h small{font-weight:500;color:#8e8e8e;margin-left:4px}
.igtr-l{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.igtr-n{border:1px solid #e6e6e6;border-radius:8px;padding:4px 6px;background:#fafafa;color:#262626;display:flex;flex-direction:column;gap:1px;min-height:44px;opacity:.55}
.igtr-n b{font-size:11.5px;line-height:1.25;word-break:keep-all}.igtr-n small{font-size:10px;color:#8e8e8e;line-height:1.2;word-break:keep-all}.igtr-n em{font-style:normal;font-size:10px;font-weight:700;color:#0a6fc2;margin-top:auto}
.igtr-n.on{opacity:1;background:#eaf5ff;border-color:#7cc0ff}.igtr-n.on b{color:#0a5aa0}.igtr-n.can{opacity:1;background:#fff;border-color:#0095f6;cursor:pointer;box-shadow:0 0 0 1px #0095f6 inset}
.igtr-n.half{opacity:1;background:linear-gradient(90deg,#eaf5ff 50%,#fff 50%);border-color:#7cc0ff;border-style:dashed}.igtr-n.end{border-width:2px;border-color:#e0a32a}.igtr-n.end.on{background:#fff6dc}.igtr-n.end b::before{content:"★ ";color:#e0a32a}
.igtr-sub{display:grid;grid-template-columns:44px 1fr;gap:4px;align-items:start;margin-top:3px}.igtr-sub>span{font-size:11px;color:#737373;padding-top:6px}.igtr-pt{font-style:normal;color:#fff;background:#0095f6;border-radius:9px;padding:1px 7px;font-weight:700}
.igtr-dir{display:flex;gap:4px;flex-wrap:wrap}.igtr-dir button{border:1px solid #dbdbdb;border-radius:14px;background:#fff;padding:3px 10px;font-size:12px}.igtr-dir button.on{background:#262626;color:#fff;border-color:#262626}`;
  document.head.appendChild(st);
}
// 컨셉 설계(처음·리브랜딩)
// 12-15 분야 RPG 묶음 4: 컨셉 화면 조합 별(☆☆ · ★☆ · ★★) · 지금 도는 밈 · 리브랜딩 이탈(묶음 3 계정 이미지 15·25·35%). 끄면 빈 글 · 25
function rpgCcLine(s, i, sel) {
  if (!INS.rpgOn(s) || !i.rpg) return ""; const G = INS.RPGD, n = G.comboStars(sel.topic, sel.fmt, sel.tone), a = INS.memeAge(s), M = a >= 0 ? G.MEME[i.rpg.mm.id] : null;
  return `<div class="igsub" style="margin:3px 0 0">조합 <b>${G.STARS2(n)}</b>${M ? ` · 지금 도는 밈 '${X.esc(M.n)}'${M.f.includes(sel.topic) ? "(이 주제)" : ""}` : ""}</div>`;
}
function rbPct(s, i) { return INS.rpgOn(s) && i.rpg ? INS.RPGD.IG_G3.img.rb[INS.RPGD.imgOf(i.rpg).st] : 25; }
// 12-15 분야 RPG 묶음 4: 인사이트 탭 조합 도감 n/38(이번 판 · 지난 인생 · 힌트 · ???). 일어난 것만 쓴다
function rpgDex(s) {
  if (!INS.rpgOn(s) || !I().rpg) return ""; rpgCss(); const esc = X.esc, G = INS.RPGD, L = INS.cbDex(s), got = L.filter((x) => x.here || x.past).length, F = INS.FMTS, T = INS.TONES;
  const one = (x) => { const c = x.c; if (x.here || x.past) return `<div class="igrp-cb on"><b>★ ${esc(c.n)}</b><small>${esc(G.fieldN(c.f))} · #${esc(G.tagName(c.k))} × ${esc(F[c.fmt].n)} × ${esc(T[c.tone].n)}${x.here ? "" : " · 지난 인생"}</small></div>`;
    if (x.hint) return `<div class="igrp-cb hint"><b>${esc(c.n)}</b><small>#${esc(G.tagName(c.k))} × ${esc(F[c.fmt].n)} × ???${x.n ? ` · 맞춘 글 ${x.n}/${G.IG_G4.find}` : ""}</small></div>`;
    return `<div class="igrp-cb"><b>???</b>${x.n ? `<small>맞춘 글 ${x.n}/${G.IG_G4.find}</small>` : ""}</div>`; };
  return `<div class="igcard igrp"><div class="row"><b>조합 도감</b><small>${got}/${L.length}</small></div><div class="igsub" style="margin:2px 0 4px">카드 꼬리표 × 포맷 × 톤이 다 맞는 글을 ${G.IG_G4.find}편 올리면 여기에 적혀요. 적힌 조합은 다음 인생에도 남아요.</div><div class="igrp-cbs">${L.map(one).join("")}</div></div>`;
}
function pgConcept() {
  const i = I(), s = S(), esc = X.esc, cur = i.cc || {}, sel = { topic: "daily", tone: "film", fmt: "photo", face: "hand", ...cur, ...edit };
  const row = (ax, T, title, sub) => `<div class="igax"><div class="igaxh">${title}<span>${sub}</span></div><div class="igaxc">${Object.entries(T).map(([k, v]) => `<button class="${sel[ax] === k ? "on" : ""}" data-igax="${ax}:${k}">${v.ic ? v.ic + " " : ""}${esc(v.n)}${ax === "fmt" ? ` <small>⚡${v.ap}</small>` : ""}</button>`).join("")}</div></div>`;
  const hint = (i.hints || []).find((h) => INS.ccKey(h.cc) === INS.ccKey(sel));
  const same = i.cc && INS.ccKey(i.cc) === INS.ccKey(sel), first = !i.cc;
  const fit = (() => { const T = INS.TOPICS[sel.topic]; return (T.hobby && (s.hb?.joined || []).some((h) => T.hobby.includes(h))) || (T.job && s.sj?.active?.includes(T.job)); })();
  const cool = !first && s.t - i.rbT < 3;
  return `<div class="igpad"><div class="igtt">${first ? "컨셉 설계" : "리브랜딩"}</div>
    <div class="igsub">네 가지를 골라 '컨셉 카드'를 만들어요. 조합마다 숨은 수요와 경쟁이 있어요(인사이트를 볼수록 드러나요).</div>
    ${row("topic", INS.TOPICS, "주제", fit ? "★ 내 취미·투잡과 맞음: 품 −1" : "취미·투잡과 맞으면 소재가 쉽다")}
    ${row("tone", INS.TONES, "톤", "피드 9칸의 색")}
    ${row("fmt", INS.FMTS, "포맷", "품이 다르다")}
    ${row("face", INS.FACES, "얼굴", "얼굴 공개만 매력이 거들고 회사 눈치 +")}
    <div class="igcard"><b>${esc(INS.ccName(sel))}</b><div>${hint ? `인사이트 힌트: <b>${esc(hint.g)}</b>` : "숨은 수요: ??? (인사이트 탭에서 조금씩 보여요)"}</div>${rpgCcLine(s, i, sel)}
      ${!first && !same ? `<div class="igbad">${sel.topic !== cur.topic ? `주제를 바꾸면 팔로워 ${INS.rpgOn(s) && i.rpg ? "최대 " : ""}${rbPct(s, i)}%가 떠나고 일관성 35에서 다시 시작해요.` : "톤·포맷·얼굴을 바꾸면 팔로워 조금(축마다 4%)과 일관성이 깎이고, 컨셉 수명이 다시 '성장'으로 돌아가요."}</div>` : ""}
      ${cool ? `<div class="igbad">리브랜딩은 석 달에 한 번이에요. 아직 석 달이 안 됐어요.</div>` : ""}</div>
    <div class="igacts"><button class="igbtn pri" data-igconfirm ${same || cool ? "disabled" : ""}>${first ? "이 컨셉으로 시작" : "리브랜딩하기"}</button>${first ? "" : `<button class="igbtn" data-igcancel>취소</button>`}</div>${first ? "" : mixCard(s, i)}</div>`;
}
// 12-15 분야 RPG 묶음 6: 분야 섞기(조건이 맞은 뒤에만 그린다) · 신분야 이름 고치기. 아이콘은 두 분야 아이콘 반씩
const mxIc = (a, b) => { const F = INS.RPGD.FIELDS; return `<span class="igmx-ic" aria-hidden="true"><i>${F[a]?.ic || ""}</i><i>${F[b]?.ic || ""}</i></span>`; };
function mixCard(s, i) {
  const V = INS.mixView ? INS.mixView(s) : null; if (!V) return ""; rpgCss(); const esc = X.esc, G = INS.RPGD, F = G.FIELDS, tg = (k) => esc(G.tagName(k));
  if (V.mx) { const M = V.mx;
    return `<div class="igcard igrp igmx"><div class="row"><b>${mxIc(M.a, M.b)} 분야 섞기</b><small>섞은 글 ${M.n}편</small></div>
      <div class="igsub" style="margin:2px 0 0">#${tg(M.ka)} × #${tg(M.kb)} · 컨셉대로 올린 글이 섞은 글이 돼요(운의 폭 ×${V.vol}). ${esc(G.fieldN(M.b))} 카드도 컨셉 카드로 써요.</div>
      ${V.live ? `<div class="igsub" style="margin:4px 0 0">신분야 <b>'${esc(V.nf.n)}'</b> · 시장 ${V.mk}%${V.cp ? " · 따라 하는 계정이 몰리는 중" : ""} · 노출 ×${V.mul} · 협찬 단가 +${V.pay}%</div>
      <div class="igmx-nm"><input data-ignfin maxlength="${INS.RPGD.IG_LATE.nmax}" value="${esc(V.nf.n)}" aria-label="신분야 이름"><button class="igbtn" data-ignfname>이름 고치기</button></div>` : ""}
      <div class="igacts" style="padding:0;margin-top:6px"><button class="igbtn" data-igmxstop>섞기 멈추기</button></div></div>`; }
  if (!V.open) return V.nf ? `<div class="igcard igrp igmx"><div class="row"><b>${mxIc(V.nf.a, V.nf.b)} 신분야 '${esc(V.nf.n)}'</b><small>쉬는 중</small></div></div>` : "";
  const a = V.a, b = V.bs.includes(mxPick.b) ? mxPick.b : V.bs[0], ka = G.fieldOf(mxPick.ka) === a ? mxPick.ka : `${a}.${Object.keys(F[a].tags)[0]}`, kb = G.fieldOf(mxPick.kb) === b ? mxPick.kb : `${b}.${Object.keys(F[b].tags)[0]}`;
  const tags = (f, cur, key) => Object.keys(F[f].tags).map((t) => `${f}.${t}`).map((k) => `<button class="${k === cur ? "on" : ""}" data-igmxk="${key}:${k}">#${tg(k)}</button>`).join("");
  return `<div class="igcard igrp igmx"><div class="row"><b>${mxIc(a, b)} 분야 섞기</b><small>${esc(G.fieldN(a))} × ${esc(G.fieldN(b))}</small></div>
    <div class="igsub" style="margin:2px 0 4px">두 분야 꼬리표를 하나씩 골라 새 결을 만들어요. 섞은 글은 운의 폭이 ×${V.vol}(크게 뜨거나 크게 망해요). 망하면 일관성 −20 · 팬심 −5 · 계정 이미지가 흔들려요. 시작은 한 축 리브랜딩과 같아요.</div>
    ${V.bs.length > 1 ? `<div class="igaxc">${V.bs.map((f) => `<button class="${f === b ? "on" : ""}" data-igmxb="${f}">${F[f].ic} ${esc(G.fieldN(f))}</button>`).join("")}</div>` : ""}
    <div class="igmx-h">${F[a].ic} ${esc(G.fieldN(a))}</div><div class="igaxc">${tags(a, ka, "ka")}</div>
    <div class="igmx-h">${F[b].ic} ${esc(G.fieldN(b))}</div><div class="igaxc">${tags(b, kb, "kb")}</div>
    ${V.cool ? `<div class="igbad">리브랜딩한 지 석 달이 안 됐어요. 섞기도 리브랜딩이라 석 달에 한 번이에요.</div>` : ""}
    <div class="igacts" style="padding:0;margin-top:6px"><button class="igbtn pri" data-igmxgo="${b}|${ka}|${kb}" ${V.cool ? "disabled" : ""}>#${tg(ka)} × #${tg(kb)} 섞기</button></div></div>`;
}

// ───────── 댓글함(30초 판) ─────────
function pgInbox() {
  const i = I(), s = S(), esc = X.esc, B = i.inbox;
  if (!B || B.t !== s.t) return `<div class="igpad"><div class="igtt">댓글함</div><div class="igsub">아직 쌓인 댓글이 없어요. 다음 달부터 매달 한 번 열려요.</div></div>`;
  if (B.done) {
    const R = B.res || [];
    return `<div class="igpad"><div class="igtt">댓글함 정리 끝 <small>잘 고른 것 ${R.filter((x) => x.good > 0).length}/${R.length}</small></div>
      ${B.list.map((c) => { const r = R.find((x) => x.id === c.id) || {}; return `<div class="igcm ${r.good > 0 ? "igok" : r.good < 0 ? "igng" : ""}"><b>${esc(c.nm)}</b> <small>${esc(INS.CM[c.k].n)}</small><p>${esc(c.tx)}</p><div class="igres">${r.good > 0 ? "✓" : r.good < 0 ? "✗" : "△"} ${esc(INS.REPLY[r.a] || "무시")}${r.note ? ` · ${esc(r.note)}` : ""}</div></div>`; }).join("")}
      <div class="iggauge"><span>팬심 ${B.sum.fan >= 0 ? "▲" : "▼"} ${Math.abs(B.sum.fan)} → ${Math.round(i.fan)}</span><span>논란 ${B.sum.ctrv > 0 ? "▲" : "▼"} ${Math.abs(B.sum.ctrv)} → ${Math.round(i.ctrv)}</span></div></div>`;
  }
  if (!game) {
    const why = X.E.canAct(s, "in_engage");
    return `<div class="igpad"><div class="igtt">댓글함 <small>오늘 ${B.total}개</small></div>
      <div class="igsub">그중 답이 필요한 댓글 ${B.list.length}개. 30초 안에 하나씩 골라요: 답글 톤(다정·유머·해명·단호), 고정, 숨김, 차단. 악플을 방치하면 논란이 커지고, 과하게 맞서면 박제돼요. 안 열면 댓글이 쌓여 참여율이 떨어져요.</div>
      <div class="iggauge"><span>팬심 ${Math.round(i.fan)}</span><span>논란 ${Math.round(i.ctrv)}</span>${i.pile ? `<span class="igbad">쌓인 달 ${i.pile}</span>` : ""}</div>
      <button class="igbtn pri wide" data-igstart ${why ? `data-why="${esc(why)}"` : ""}>30초 판 시작 ⚡1</button></div>`;
  }
  const left = Math.max(0, Math.ceil((game.end - Date.now()) / 1000));
  return `<div class="igpad igplay">${B.list.map((c) => `<div class="igcm ${c.k === "hate" || c.k === "cross" ? "warn" : ""}"><b>${esc(c.nm)}</b><p>${esc(c.tx)}</p><div class="igopt">${optsOf(c).map((a) => `<button class="${game.picks[c.id] === a ? "on" : ""}" data-igpick="${c.id}:${a}">${esc(INS.REPLY[a])}</button>`).join("")}</div></div>`).join("")}</div>
    <div class="iggauge sticky"><span>골랐다 ${Object.keys(game.picks).length}/${B.list.length}</span><span class="igtime">남은 시간 0:${String(left).padStart(2, "0")}</span><button data-igdone>다 했어요</button></div>`;
}
// 답 버튼 순서는 댓글마다 섞는다(늘 정답이 첫째가 아니게)
function optsOf(c) { const o = INS.CM[c.k].opts.slice(), sd = (I().seed + c.id * 7 + S().t * 13) >>> 0; return o.map((a, k) => [a, (sd * (k + 3) * 2654435761) % 1000]).sort((x, y) => x[1] - y[1]).map((x) => x[0]); }
function startGame() {
  const s = S(), why = X.E.canAct(s, "in_engage"); if (why) return X.toast([], why);
  game = { picks: {}, end: Date.now() + 30000 }; draw();
  clearInterval(tick); tick = setInterval(() => { if (!game) return clearInterval(tick); const t = el?.querySelector(".igtime"); const left = Math.max(0, Math.ceil((game.end - Date.now()) / 1000)); if (t) t.textContent = `남은 시간 0:${String(left).padStart(2, "0")}`; if (left <= 0) finishGame(); }, 250);
}
function stopGame() { clearInterval(tick); game = null; }
function finishGame() { if (!game) return; const picks = game.picks; stopGame(); X.doAct("in_engage", picks); setTimeout(draw, 30); }

// ───────── DM ─────────
// 12-13 아는 계정: 인플루언서 이야기(engine/igcrew.js). 댓글 달기 · 합방하자고 하기
function crewBox() {
  const esc = X.esc, L = INS.crewList(S()); if (!L.length) return "";
  return `<div class="igcrew"><div class="igcrewt"><b>아는 계정 ${L.length}</b><small>댓글 스태미너 ${INS.CREW.CW.hi.hp} · 합방 행동력 ${INS.CREW.CW.ask.ap}</small></div>${L.map((x) => { const face = X.faceSrc ? X.faceSrc(x.id, ["cold", "fight", "end"].includes(x.st) ? "neutral" : "smile") : "", w2 = x.st === "celeb" || x.ask === "-" ? null : x.ask;
    return `<div class="igcw st-${x.st}"><span class="igdav">${face ? `<img class="face" src="${face}" alt="">` : esc(x.name.slice(0, 1))}</span><div class="igcwi"><b>${esc(x.name)}</b><small>${x.h ? `@${esc(x.h)} · ${x.f}만` : esc(x.n)}</small><em>${x.h ? `${esc(x.n)} · ` : ""}호감 ${x.aff}</em></div>
      <div class="igcwb"><button data-igcwhi="${x.id}" ${x.hi ? `data-why="${esc(x.hi)}" class="off"` : ""}>댓글</button>${w2 === null ? "" : `<button data-igcwask="${x.id}" ${w2 ? `data-why="${esc(w2)}" class="off"` : `class="pri"`}>합방</button>`}</div></div>`; }).join("")}</div>`;
}
function pgDm() {
  const i = I(), esc = X.esc, L = [...(i.dm || [])].sort((a, b) => (a.done - b.done) || ((b.k === "celeb") - (a.k === "celeb")) || b.id - a.id); // 안 읽은 것 → 유명인 → 최신
  if (!L.length) return `<div class="igpad"><div class="igtt">DM</div>${crewBox()}<div class="igsub">새 메시지가 없어요. 팔로워가 늘면 팬, 브랜드, 그리고 가끔 유명인에게서도 연락이 와요.</div></div>`;
  return `<div class="igpad"><div class="igtt">DM</div>${crewBox()}<div class="igsub">협찬 중엔 진짜와 사기가 섞여 있어요(선입금·수상한 링크 주의). 답하는 데 행동력은 들지 않아요.</div>${L.map((d) => {
    const face = d.k === "celeb" && d.who && X.faceSrc ? X.faceSrc(d.who, "smile") : "";
    const tag = { fan: "팬", deal: "협찬", scam: "협찬?", revise: "수정 요청", hidead: "광고 표시", celeb: "유명인" }[d.k];
    return `<div class="igdm ${d.done ? "done" : ""} ${d.k}"><div class="igdmh"><span class="igdav">${face ? `<img class="face" src="${face}" alt="">` : esc((d.from || "?").slice(0, 1))}</span><b>${esc(d.from)}</b><small>${tag}</small></div><p>${esc(d.tx)}</p>
      ${d.done ? `<div class="igres">답함: ${esc(d.ch[d.pick] || "")}</div>` : `<div class="igdmc">${d.ch.map((c, k) => `<button data-igdm="${d.id}:${k}">${esc(c)}</button>`).join("")}</div>`}</div>`; }).join("")}</div>`;
}

// ───────── 인사이트 ─────────
function pgIns() {
  const i = I(), s = S(), esc = X.esc, H = (i.rh || []).slice(-12), cc = i.cc, m = INS.market(s, cc), rv = i.reveal || 0, UF = INS.undFx(s); // UF: 11-28 업의 이해도 효과(스위치가 꺼져 있으면 모두 false)
  const fs = (i.hist || []).slice(-24), mx = Math.max(10, ...fs), W = 300, Hh = 80;
  const pts = fs.map((v, k) => `${Math.round(k / Math.max(1, fs.length - 1) * W)},${Math.round(Hh - v / mx * (Hh - 6) - 3)}`).join(" ");
  const bm = Math.max(1, ...H.map((h) => h.g || 0));
  const dots = (v, lo, hi) => { const n = Math.max(1, Math.min(5, Math.round((v - lo) / (hi - lo) * 4) + 1)); return "●".repeat(n) + "○".repeat(5 - n); };
  const last = H[H.length - 1], best = last?.best;
  return `<div class="igpad"><div class="igtt">인사이트</div>
    <div class="igsub">팔로워 ${i.f.toLocaleString()} · 최근 24달</div>
    ${fs.length > 1 ? `<svg class="igline" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#e1306c" stroke-width="2.5"/></svg>` : `<div class="igsub">한 달이 지나면 그래프가 그려져요.</div>`}
    ${H.length ? `<div class="igbars">${H.map((h) => `<div title="${h.t}"><i style="height:${Math.round((h.g || 0) / bm * 100)}%"></i><b style="height:${Math.round((h.sv || 0) / bm * 100)}%"></b></div>`).join("")}</div><div class="iglg"><span><i></i>도달(새 팔로워)</span><span><b></b>저장</span></div>` : ""}
    ${best ? `<div class="igcard">지난달 가장 잘 된 글: <b>${esc(INS.POSTS[best.kind]?.n || "광고")} · ${esc(INS.FMTS[best.fk]?.n || "")}</b> +${best.g.toLocaleString()}${best.kind !== "on" ? " · 컨셉 밖 글이 터졌다면 운일 수 있어요" : " · 컨셉대로가 통했어요"}</div>` : ""}
    <div class="igcard"><b>내 컨셉 시장</b> <small>정보 ${rv}/3</small>
      <div>수요 ${rv >= 1 ? `${dots(m.d, 0.45, 1.8)} ${m.d >= 1.1 ? "큼" : m.d <= 0.85 ? "작음" : "보통"}` : "?????"}</div>
      <div>경쟁 ${rv >= 2 ? `${dots(m.c, 0, 1)} ${m.c >= 0.7 ? "꽉 참" : m.c <= 0.35 ? "비어 있음" : "보통"}` : "?????"}</div>
      <div>판정 ${rv >= 3 ? `<b>${esc(INS.grade(m))}</b>` : "???"}</div>
      <div class="igsub">수요가 크면 천장이 높고, 경쟁이 적으면 빨리 커요.</div></div>
    ${(i.hints || []).length ? `<div class="igcard"><b>숨은 수요 힌트</b>${i.hints.map((h) => `<div>${esc(INS.TOPICS[h.cc.topic].n)}×${esc(INS.TONES[h.cc.tone].n)}×${esc(INS.FMTS[h.cc.fmt].n)} → <b>${esc(h.g)}</b>${h.u ? ` ${UTAG}` : ""}</div>`).join("")}${UF.on && !UF.see ? `<div class="igsub">업의 이해도 숙련(300점)부터 볼 때마다 힌트가 한 줄 더 나와요. 지금 ${Math.round(UF.v).toLocaleString()}점</div>` : ""}</div>` : UF.on ? `<div class="igsub" style="padding:0 2px 6px">${UF.see ? `${UTAG} 인사이트를 볼 때마다 숨은 수요 힌트가 두 줄씩 나와요.` : `업의 이해도 숙련(300점)부터 숨은 수요 힌트가 한 줄 더 나와요. 지금 ${Math.round(UF.v).toLocaleString()}점`}</div>` : ""}
    ${rpgDex(s)}
    <button class="igbtn pri wide" data-iginsight ${i.insT === s.t ? "disabled" : ""}>${i.insT === s.t ? "이번 달 인사이트는 다 봤어요" : "인사이트 꼼꼼히 보기(한 달 1번)"}</button></div>`;
}

// ───────── 협찬함 ─────────
function pgDeal() {
  const i = I(), s = S(), esc = X.esc, O = i.offers || [], why = X.E.canAct(s, "in_gong"), UF = INS.undFx(s);
  return `<div class="igpad"><div class="igtt">협찬함 <small>${O.length}건</small></div>
    <div class="igsub">컨셉과 맞는 브랜드는 단가가 높고 일관성을 거의 안 깎아요. 안 맞으면 돈은 되지만 '광고충' 소리와 함께 일관성 −12.</div>
    ${UF.pro ? `<div class="igsub" data-igund="pay">${UTAG} 단가 협상: 협찬비 +${Math.round((INS.IG_UND.pay - 1) * 100)}%(아래 예상 금액에 들어 있어요)</div>` : UF.on ? `<div class="igsub" style="opacity:.7">업의 이해도 전문(600점)부터 협찬 단가를 조금 더 받아 내요. 지금 ${Math.round(UF.v).toLocaleString()}점</div>` : ""}
    ${hidCard()}
    ${O.length ? O.map((o) => { const w = X.E.canAct(s, "in_deal", o.id); const base = o.hid ? { ...o, mul: o.mul / (o.hid === 1 ? INS.F30.ad.mul : INS.F30.ad.softMul) } : o;
      return `<div class="igdeal ${o.fit ? "fit" : "nofit"}"><div><b>${esc(o.nm)}</b><span class="igtag">${o.fit ? "컨셉과 맞음" : o.cat === "any_bad" ? "평판 위험" : "컨셉과 안 맞음"}</span>${o.hid ? `<span class="igtag" style="color:#e0245e">· ${o.hid === 1 ? "광고 표시 빼기로 함" : "'제품 제공'만 작게"}</span>` : ""}</div><div class="igsub">${o.cat === "any_bad" ? "아무 계정에나 오는 광고" : esc(INS.TOPICS[o.cat]?.n || "")} · 예상 ${X.won(INS.offerPay(s, o))}</div>${o.hid ? `<div class="igacts" style="padding:0"><button class="igbtn" style="border-color:#f6c6d4" data-igdeal="${o.id}:hide" ${w ? `data-why="${esc(w)}"` : ""}>표시 없이 ⚡1<br><small style="font-size:12px;font-weight:600">${X.won(INS.offerPay(s, o))}</small></button><button class="igbtn pri" data-igdeal="${o.id}:lab" ${w ? `data-why="${esc(w)}"` : ""}>표시하고 ⚡1<br><small style="font-size:12px;font-weight:600">${X.won(INS.offerPay(s, base))}</small></button></div>` : `<button class="igbtn ${o.fit ? "pri" : ""}" data-igdeal="${o.id}" ${w ? `data-why="${esc(w)}"` : ""}>콘텐츠 만들기 ⚡1</button>`}</div>`; }).join("") : `<div class="igsub">아직 제안이 없어요. 팔로워 1천 명부터, 컨셉이 분명할수록 자주 와요.</div>`}
    ${gongCard(why)}
    ${i.brand ? `<div class="igcard"><b>내 브랜드</b><div class="igsub">${S().t - i.brand.t0}달째 판매 중 · 매달 팬심과 참여율만큼 팔려요</div></div>` : ""}</div>`;
}

// 12-13 공동구매 고르기: 제안 3건(컨셉 맞음 · 회사 · 품질은 샘플을 써 봐야). 하나 골라 연다
let gSel = -1;
function gongCard(why) {
  const s = S(), esc = X.esc, head = `<div class="igcard"><b>공동구매</b> <small>석 달에 한 번</small><div class="igsub">제안 중 하나를 골라 열어요. 컨셉과 맞는 상품이 잘 팔리고, 회사마다 남는 몫과 품질이 달라요.</div>`;
  if (why) return `${head}<button class="igbtn" data-why="${esc(why)}">공동구매 열기 ⚡2</button><div class="igsub" style="margin-top:4px">${esc(why)}</div></div>`;
  const L = INS.gongOffers(s), G = INS.GONG; if (gSel >= L.length) gSel = -1;
  const card = (o, i) => `<button class="igdeal ${o.fit ? "fit" : "nofit"}" data-iggsel="${i}" style="display:block;width:100%;text-align:left;${i === gSel ? "outline:2px solid #e0245e;" : ""}"><div><b>${esc(o.item)}</b><span class="igtag">${o.fit ? "컨셉과 맞음" : "컨셉과 안 맞음"}</span>${o.fav ? '<span class="igtag" style="color:#1a7f4b">· 단골</span>' : ""}</div>
    <div class="igsub">${esc(o.cn)} · ${esc(G.co[o.co].n)} · ${esc(G.co[o.co].d)}</div><div class="igsub">내 몫 예상 ${X.won(INS.gongEst(s, o))} 안팎 · ${o.seen ? `샘플 써 봄: 품질 <b style="color:${o.q === "bad" ? "#c0392b" : o.q === "good" ? "#1a7f4b" : "inherit"}">${INS.GONG_QN[o.q]}</b>` : "품질은 써 봐야 알아요"}</div></button>`;
  const o = L[gSel], ws = o ? X.E.canAct(s, "in_gsample", gSel) : "먼저 제안을 하나 골라요";
  return `${head}${L.map(card).join("")}<div class="igacts" style="padding:0"><button class="igbtn" data-iggsample ${ws ? `data-why="${esc(ws)}"` : ""}>샘플 써 보기 ⚡1</button><button class="igbtn pri" data-iggong ${o ? "" : 'data-why="먼저 제안을 하나 골라요"'}>이걸로 공구 열기 ⚡2</button></div></div>`;
}
// 숨긴 광고가 있을 때만: 몇 건, 언제까지 들킬 수 있는지(규칙은 접어 둔다)
function hidCard() {
  const i = I(), s = S(), L = i.hidAds || [], A = INS.F30.ad; if (!L.length) return "";
  const end = Math.max(...L.map((x) => x.t + A.life)) - s.t;
  return `<div class="igcard" style="border-color:#f6c6d4;background:#fff7f8"><b style="color:#e0245e">🤫 숨긴 광고 ${L.length}건</b> <small>앞으로 ${end}달 동안 들킬 수 있어요</small>
    <details style="margin-top:4px"><summary style="font-size:12px;color:#8e8e8e;cursor:pointer">자세히 ▾</summary><div class="igsub" style="margin:4px 0 0">팔로워가 많을수록, "광고 아니에요"라고 거짓 해명할수록 잘 들켜요. 들키면 한꺼번에 드러나 과징금(협찬비의 약 ${A.fineK}배)과 논란이 와요.</div></details></div>`;
}
function openMeet() {
  const s = S(), why = INS.canMeet(s); if (why) return X.toast([], why);
  if (s.pending) return X.toast([], "먼저 열린 장면을 끝내요");
  X.E.openScene(s, INS.fanMeetScene(s)); X.afterRes({ ok: true, lines: [] }); setTimeout(draw, 30);
}

// ───────── 버튼 ─────────
function act(id, arg) { const f0 = I().feed?.[0]; X.doAct(id, arg); const f1 = I().feed?.[0]; if (f1 && f1 !== f0 && /^in_(post|reel|deal)$/.test(id) && IGP.ON()) { fresh = 1; postI = null; clearTimeout(freshT); freshT = setTimeout(() => { fresh = null; draw(); }, 7000); } setTimeout(draw, 30); } // 12-09 방금 올린 글 알림(7초)
function bind() {
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); if (b.dataset.why) return X.toast([], b.dataset.why); fn(b); }));
  on("[data-igx]", () => closeInsta());
  on("[data-igcell]", (b) => { postI = +b.dataset.igcell; fresh = null; draw(); }); // 12-09 게시물 크게 보기
  on("[data-igpx]", () => { postI = null; draw(); });
  on("[data-igintro]", () => { const P = I().pf; if (P) P.seen = P.at; X.save(); draw(); }); // 12-10 이사한 달 첫 화면(한 번만)
  on("[data-igfresh]", () => { postI = 0; fresh = null; clearTimeout(freshT); draw(); });
  el.querySelector(".igp-ov")?.addEventListener("click", (e) => { if (e.target.classList.contains("igp-ov")) { postI = null; draw(); } });
  on("[data-igtab]", (b) => { if (game) return X.toast([], "댓글함 판을 먼저 끝내요"); tab = b.dataset.igtab; sheet = null; postI = null; edit = !I().cc ? {} : null; draw(); });
  on("[data-igedit]", () => { edit = {}; draw(); });
  on("[data-igcancel]", () => { edit = null; draw(); });
  on("[data-igax]", (b) => { const [ax, k] = b.dataset.igax.split(":"); edit = { ...(edit || {}), [ax]: k }; draw(); });
  on("[data-igconfirm]", () => { const i = I(); const cc = { topic: "daily", tone: "film", fmt: "photo", face: "hand", ...(i.cc || {}), ...edit }; const r = INS.setConcept(S(), cc); X.toast(r.lines || [], r.msg); if (r.ok) edit = null; X.save(); draw(); });
  on("[data-igpost]", () => { sheet = sheet === "post" ? null : "post"; draw(); });
  on("[data-igplan]", () => { sheet = sheet === "plan" ? null : "plan"; draw(); });
  on("[data-igsetplan]", (b) => { const r = INS.setPlan(S(), b.dataset.igsetplan); X.toast([], r.msg); sheet = null; X.save(); draw(); });
  on("[data-igkind]", (b) => { sheet = null; act("in_post", b.dataset.igkind); });
  on("[data-igcand]", (b) => { sheet = null; act("in_post", b.dataset.igcand); }); // 12-19 후보 카드 고르기 · 적응 과제
  on("[data-igad]", (b) => { const [id, oi] = b.dataset.igad.split(":"); const s = S(); if (s.pending) return X.afterRes({ ok: true, lines: [] }); const r = INS.adaptDo(s, id, +oi); if (!r.ok) return X.toast([], r.msg); X.afterRes(r); setTimeout(draw, 30); });
  on("[data-igadopen]", () => { adOpen = !adOpen; draw(); });
  on("[data-igreel]", () => act("in_reel"));
  on("[data-igsub]", () => { sheet = sheet === "sub" ? null : "sub"; draw(); });
  on("[data-igsetsub]", (b) => { const r = INS.setSub(S(), b.dataset.igsetsub === "1"); X.toast([], r.msg); sheet = null; X.save(); draw(); });
  on("[data-igmeet]", () => openMeet());
  // 챌린지(11-26): 갈아타기(시트에서 한 번 더 확인) · 현장 촬영
  on("[data-igmove]", () => { sheet = sheet === "move" ? null : "move"; draw(); });
  on("[data-igmovego]", () => { const r = INS.moveNow(S()); X.toast(r.lines || [], r.msg); sheet = null; X.save(); draw(); });
  on("[data-igcwhi]", (b) => { const r = INS.crewHi(S(), b.dataset.igcwhi); X.toast(r.lines || [], r.msg); X.save(); draw(); });
  on("[data-igcwask]", (b) => { const r = INS.crewAsk(S(), X.E.R(S()), b.dataset.igcwask); X.toast(r.lines || [], r.msg); X.save(); draw(); });
  on("[data-igfield]", () => { const r = INS.fieldShoot(S()); X.toast(r.lines || [], r.msg); X.save(); draw(); });
  on("[data-igshoot]", () => { sheet = sheet === "shoot" ? null : "shoot"; draw(); }); // 12-14 분야 RPG: 촬영 장소 고르기 · 카드 지우기
  on("[data-igshootgo]", (b) => { sheet = null; act("in_shoot", b.dataset.igshootgo); });
  on("[data-igcdrop]", (b) => { const id = +b.dataset.igcdrop; if (xArm !== id) { xArm = id; draw(); return; } xArm = null; const r = INS.dropCard(S(), id); X.toast([], r.msg); X.save(); draw(); }); // 12-15 QA: 두 번 눌러야 지운다
  on("[data-igstopen]", () => { stOpen = !stOpen; draw(); });
  on("[data-igmxb]", (b) => { mxPick = { b: b.dataset.igmxb }; draw(); }); // 12-15 묶음 6: 분야 섞기 고르기·시작·멈추기 · 신분야 이름
  on("[data-igmxk]", (b) => { const [k, v] = b.dataset.igmxk.split(":"); mxPick = { ...mxPick, [k]: v }; draw(); });
  on("[data-igmxgo]", (b) => { const [f, ka, kb] = b.dataset.igmxgo.split("|"); const r = INS.mixStart(S(), f, ka, kb); X.toast([], r.msg); if (r.ok) { mxPick = {}; edit = null; X.save(); } draw(); });
  on("[data-igmxstop]", () => { const r = INS.mixStop(S()); X.toast([], r.msg); if (r.ok) X.save(); draw(); });
  on("[data-ignfname]", () => { const v = el.querySelector("[data-ignfin]")?.value; const r = INS.nfRename(S(), v); if (r.msg) X.toast([], r.msg); if (r.ok) X.save(); draw(); });
  on("[data-igtropen]", () => { trOpen = !trOpen; draw(); }); // 12-15 묶음 5: 스킬 트리 펼치기 · 칸 찍기 · 주방향 · 칭호 띠
  on("[data-igtree]", (b) => { const r = INS.treeTake(S(), b.dataset.igtree); X.toast([], r.msg); if (r.ok) X.save(); draw(); });
  on("[data-igtrdir]", (b) => { const r = INS.treeDir(S(), b.dataset.igtrdir); X.toast([], r.msg); if (r.ok) X.save(); draw(); });
  on("[data-igttl]", () => { ttlOpen = !ttlOpen; draw(); });
  on("[data-igttlpick]", (b) => { const r = INS.treeTitle(S(), b.dataset.igttlpick || null); if (r.msg) X.toast([], r.msg); ttlOpen = false; if (r.ok) X.save(); draw(); }); // 12-14 묶음 2: 분야 단계 카드 펼치기 · 분야 책 · 분야 모임 · 레퍼런스 영상
  on("[data-igbook]", (b) => act("in_book", b.dataset.igbook));
  on("[data-igmeetf]", (b) => act("in_meet", b.dataset.igmeetf));
  on("[data-igvideo]", (b) => { const r = INS.watchVideo(S(), b.dataset.igvideo); X.toast([], r.msg); if (r.ok) X.save(); draw(); });
  on("[data-igstart]", () => startGame());
  on("[data-igpick]", (b) => { if (!game) return; const [id, a] = b.dataset.igpick.split(":"); game.picks[id] = a; b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); const c = el.querySelector(".iggauge span"); if (c) c.textContent = `골랐다 ${Object.keys(game.picks).length}/${I().inbox.list.length}`; });
  on("[data-igdone]", () => finishGame());
  on("[data-igdm]", (b) => { const [id, k] = b.dataset.igdm.split(":").map(Number); const s = S(); if (s.pending) return X.afterRes({ ok: true, lines: [] }); const res = INS.dmAnswer(s, X.E.R(s), id, k); if (!res.ok) return X.toast([], res.msg); X.afterRes(res); setTimeout(draw, 30); });
  on("[data-iginsight]", () => { const r = INS.viewInsight(S()); X.toast([], r.msg); X.save(); draw(); });
  on("[data-igdeal]", (b) => act("in_deal", b.dataset.igdeal));
  on("[data-iggsel]", (b) => { gSel = +b.dataset.iggsel; draw(); });
  on("[data-iggsample]", () => { if (gSel >= 0) act("in_gsample", String(gSel)); });
  on("[data-iggong]", () => { if (gSel >= 0) { const k = gSel; gSel = -1; act("in_gong", String(k)); } });
}

// ───────── 시험(#auto6-instatest): 컨셉 → 올리기 → 댓글함 판 → DM → 이벤트 장면 전부 → 저장/불러오기 ─────────
export async function selfTest(ctx) {
  { const m = location.hash.match(/f30([a-z]+)/); if (m) return f30Test(ctx, m[1]); }
  X = ctx; const log = [], E = ctx.E, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const say = (ok, lines) => { const er = document.getElementById("err"); if (er) { ok = false; lines = [er.textContent, ...lines]; } const d = document.createElement("pre"); d.id = "igtest"; d.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99;background:#000d;color:#9f9;font-size:11px;max-height:50vh;overflow:auto;margin:0;padding:6px"; d.textContent = [ok ? "INSTA TEST OK" : "INSTA TEST FAIL", ...lines].join("\n"); document.body.appendChild(d); };
  const flush = async () => { let g = 0; while (g++ < 60) { const c = document.querySelector(".cine"); if (c) { c._skip?.(); await wait(20); continue; } const b = document.querySelector("#modal .scene [data-ch]"); if (b) { b.click(); await wait(10); continue; } const ok = document.querySelector("#modal [data-ok]"); if (ok) { ok.click(); await wait(10); continue; } const s = ctx.S; if (s.pending) { ctx.afterRes({ ok: true, lines: [] }); await wait(10); continue; } if (s.sceneQ?.length) { E.nextQueuedScene(s); continue; } break; } };
  const click = async (sel) => { const b = el?.querySelector(sel); if (!b) throw new Error("버튼 없음: " + sel); b.click(); await wait(40); };
  try {
    const s = ctx.S; s.ap = 99; s.hp = s.hpMax; s.mgT = { ...(s.mgT || {}), insta: s.t }; // 미니게임은 건너뛴다
    // 1) 리브랜딩 화면에서 컨셉 고르기
    openInsta(ctx, "feed"); await wait(30);
    await click("[data-igedit]"); await click('[data-igax="topic:career"]'); await click('[data-igax="tone:bmov"]'); await click('[data-igax="fmt:info"]'); await click('[data-igax="face:hand"]');
    I().rbT = -99; draw(); await click("[data-igconfirm]");
    if (I().cc.topic !== "career" || I().cc.fmt !== "info") throw new Error("컨셉이 안 바뀜"); log.push("컨셉 OK: " + INS.ccName(I().cc));
    // 2) 약속·올리기
    await click("[data-igplan]"); await click('[data-igsetplan="3"]');
    const f0 = I().f, u0 = INS.upsThisMonth(s);
    await click("[data-igpost]"); await click('[data-igkind="on"]'); await flush();
    await click("[data-igpost]"); await click('[data-igkind="drift"]'); await flush();
    if (INS.upsThisMonth(s) !== u0 + 2) throw new Error("올리기 횟수 이상"); log.push(`올리기 OK: 팔로워 ${f0} → ${I().f}, 일관성 ${Math.round(I().cons)}, 피드 ${I().feed.length}칸`);
    // 3) 댓글함 판(이번 달 것을 만들어서)
    INS.testInbox(s, E.R(s)); await click('[data-igtab="inbox"]'); await click("[data-igstart]");
    for (const c of I().inbox.list) { const b = el.querySelector(`[data-igpick^="${c.id}:"]`); b.click(); }
    await click("[data-igdone]"); await flush();
    if (!I().inbox.done || !I().inbox.res) throw new Error("댓글함이 안 끝남"); log.push(`댓글함 OK: 잘 고른 것 ${I().inbox.res.filter((x) => x.good > 0).length}/${I().inbox.res.length}, 팬심 ${Math.round(I().fan)} 논란 ${Math.round(I().ctrv)}`);
    // 4) DM 다섯 종류
    s.ins.f = Math.max(s.ins.f, 70000);
    s.ins.dm = []; for (const k of ["celeb", "fan", "scam", "deal"]) INS.testDm(s, E.R(s), k);
    openInsta(ctx, "dm"); await wait(30); let dmN = 0;
    for (let g = 0; g < 8; g++) { const b = el.querySelector("[data-igdm]"); if (!b) break; b.click(); dmN++; await wait(40); await flush(); openInsta(ctx, "dm"); await wait(20); }
    INS.testDm(s, E.R(s), "revise"); openInsta(ctx, "dm"); await wait(20); { const b = el.querySelector("[data-igdm]"); if (b) { b.click(); dmN++; await wait(40); await flush(); } }
    log.push(`DM OK: ${dmN}개 답함, 만난 유명인 ${Object.keys(I().met).map((id) => E.CHAR[id]?.name).join("·") || "없음"}`);
    // 5) 협찬함·인사이트
    openInsta(ctx, "ins"); await wait(20); await click("[data-iginsight]");
    openInsta(ctx, "deal"); await wait(20); const db = el.querySelector("[data-igdeal]"); if (db) { db.click(); await wait(40); await flush(); }
    log.push(`인사이트·협찬 OK: 정보 ${I().reveal}/3, 협찬 ${I().dealsDone}건`);
    // 6) 모든 인별 장면(위기 6 + 대박 + 전용 이벤트 + 트렌드 + 콜라보 + 브랜드)
    closeInsta(); const scs = INS.testScenes(s, E.R(s)); let nSc = 0, nCine = 0;
    for (const sc of scs) { for (let ci = 0; ci < sc.choices.length; ci++) { const c2 = JSON.parse(JSON.stringify(sc)); s.ap = 99; s.hp = s.hpMax; E.openScene(s, c2); ctx.afterRes({ ok: true, lines: [] }); await wait(10); const bs = document.querySelectorAll("#modal .scene [data-ch]"); if (bs[ci]) { if (s.sceneQ.some((q) => q.cine)) nCine++; bs[ci].click(); await wait(10); if (s.sceneQ.some((q) => q.cine)) nCine++; } await flush(); nSc++; } }
    log.push(`장면 OK: ${scs.length}개 × 선택지 = ${nSc}번, 화보 ${nCine}번, 앨범 ${(ctx.meta?.().album || []).filter((a) => /^in_/.test(a.k)).length}장`);
    // 7) 다음 달 넘기기 몇 번 + 저장/불러오기
    for (let m = 0; m < 3; m++) { E.endMonth(s); await flush(); }
    const s2 = E.load(E.save(s)); if (!s2?.ins?.cc) throw new Error("저장/불러오기 실패");
    log.push(`월 넘김·저장 OK: 팔로워 ${I().f.toLocaleString()}, 유명인 관계 ${Object.keys(s.rel).filter((id) => E.CHAR[id]?.celeb).length}명`);
    openInsta(ctx, "feed"); say(true, log);
  } catch (e) { say(false, [String(e.stack || e), ...log]); }
}

// ───────── 특이 요소 시험(#auto6-insta-instatest-f30<무엇>) ─────────
// all: 전부 자동으로(뒷광고 → 적발, 정지 → 부계정 이사·이의 신청 → 복구, 팬 모임 성공·박제, 저장) · 나머지는 화면을 띄우고 멈춘다(스크린샷용)
// ad(협찬함: 숨긴 광고 1건 + 표시 고르기) · adx(적발 장면) · ban(정지 장면) · banned(정지 중 피드) · sub(부계정 시트) · meet(팬 모임 카드) · meetgo(팬 모임 장면) · meetok(성공 화보)
async function f30Test(ctx, k) {
  X = ctx; const E = ctx.E, s = ctx.S, log = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const say = (ok, lines) => { const er = document.getElementById("err"); if (er) { ok = false; lines = [er.textContent, ...lines]; } const d = document.createElement("pre"); d.id = "igtest"; d.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99;background:#000d;color:#9f9;font-size:11px;max-height:40vh;overflow:auto;margin:0;padding:6px"; d.textContent = [ok ? "F30 TEST OK" : "F30 TEST FAIL", ...lines].join("\n"); document.body.appendChild(d); };
  const flush = async (n = 80) => { let g = 0; while (g++ < n) { const c = document.querySelector(".cine"); if (c) { c._skip?.(); await wait(20); continue; } const b = document.querySelector("#modal .scene [data-ch]"); if (b) { b.click(); await wait(10); continue; } const ok = document.querySelector("#modal [data-ok]"); if (ok) { ok.click(); await wait(10); continue; } if (s.pending) { ctx.afterRes({ ok: true, lines: [] }); await wait(10); continue; } if (s.sceneQ?.length) { E.nextQueuedScene(s); continue; } break; } };
  const click = async (sel) => { const b = el?.querySelector(sel) || document.querySelector(sel); if (!b) throw new Error("버튼 없음: " + sel); b.click(); await wait(40); };
  const scene = async (sc, ci) => { E.openScene(s, sc); ctx.afterRes({ ok: true, lines: [] }); await wait(30); if (ci === undefined) return; const bs = document.querySelectorAll("#modal .scene [data-ch]"); if (!bs[ci]) throw new Error(`선택지 ${ci} 없음: ${sc.title}`); bs[ci].click(); await wait(30); };
  const need = (c, m) => { if (!c) throw new Error(m); };
  try {
    s.ap = 99; s.hp = s.hpMax; s.mgT = { ...(s.mgT || {}), insta: s.t }; const i = INS.ens(s);
    if (!i.cc) INS.setConcept(s, { topic: "food", tone: "film", fmt: "photo", face: "hand" });
    i.f = Math.max(i.f, 9000); i.fan = 60;
    const offer = (nm, cat, fit) => { i.offers.push({ id: ++i.offSeq, nm, cat, fit, mul: fit ? 1.3 : 0.75, t: s.t }); i.deals = i.offers.length; return i.offers[i.offers.length - 1]; };
    // ── 뒷광고 ──
    if (/^(ad|adx|all)$/.test(k)) {
      i.offers = []; i.dm = []; const o1 = offer("동네 로스터리", "food", true), o2 = offer("밀키트 회사", "food", true);
      INS.testDm(s, E.R(s), "hidead", o1.id); INS.testDm(s, E.R(s), "hidead", o2.id);
      openInsta(ctx, "dm"); await wait(30);
      for (let g = 0; g < 2; g++) { const b = el.querySelector('[data-igdm$=":0"]'); need(b, "뒷광고 DM 버튼 없음"); b.click(); await wait(40); openInsta(ctx, "dm"); await wait(20); }
      need(o1.hid === 1 && o2.hid === 1, "표시 빼기 약속이 안 됨"); log.push(`뒷광고 DM OK: 단가 ×${o1.mul}`);
      if (k === "ad") { openInsta(ctx, "dm"); await wait(20); }
      openInsta(ctx, "deal"); await wait(20); await click(`[data-igdeal="${o1.id}:hide"]`); await flush();
      need(i.hidAds.length === 1, "숨긴 광고가 안 쌓임"); log.push(`표시 없이 올리기 OK: 숨긴 광고 ${i.hidAds.length}건, 피드 🤫 ${i.feed[0].hid ? "있음" : "없음"}`);
      openInsta(ctx, "deal"); await wait(20);
      if (k === "ad") return say(true, log);
      if (k === "adx") { closeInsta(); await scene(INS.testF30(s, E.R(s), "ad")); return say(true, log); }
      await click(`[data-igdeal="${o2.id}:lab"]`); await flush(); need(i.hidAds.length === 1, "표시하고 올렸는데 숨긴 광고가 늘었다"); log.push("표시하고 올리기 OK");
      // 댓글함 거짓 해명 → 들킬 위험 +
      INS.testInbox(s, E.R(s)); i.inbox.list[0] = { id: 0, k: "doubt", nm: "익명123", tx: "광고 아님?" }; const h0 = i.adHeat;
      closeInsta(); ctx.doAct("in_engage", { 0: "explain" }); await flush(); need(i.adHeat === h0 + 1, "거짓 해명 위험이 안 오름"); log.push(`거짓 해명 OK: 위험 ${i.adHeat}`);
      // 들킨다(달 넘김)
      i.hidAds.forEach((x) => (x.p = 5)); const cash0 = s.cash; let m = 0;
      while (!i.adCaught && m++ < 4) { E.endMonth(s); await flush(); }
      need(i.adCaught === 1 && !i.hidAds.length, "적발 장면이 안 나옴"); log.push(`적발 OK: ${m}달 만에, 돈 ${Math.round(s.cash - cash0)}`);
    }
    // ── 계정 정지·부계정 ──
    if (/^(ban|banned|sub|all)$/.test(k)) {
      i.f = Math.max(i.f, 9000);
      if (k === "sub") { openInsta(ctx, "feed"); await wait(30); await click("[data-igsub]"); return say(true, log); }
      if (k === "banned") { i.ban = { left: 2, t: s.t }; i.sub = { f: 1300, on: true }; openInsta(ctx, "feed"); await wait(30); return say(true, log); }
      openInsta(ctx, "feed"); await wait(30); await click("[data-igsub]"); await click('[data-igsetsub="1"]'); need(i.sub.on, "부계정 켜기 실패");
      i.sub.f = 1300;
      if (k === "ban") { closeInsta(); await scene(INS.testF30(s, E.R(s), "ban")); return say(true, log); }
      closeInsta(); const f0 = i.f; await scene(INS.testF30(s, E.R(s), "ban"), 1); await flush();
      need(!i.ban && i.sub.f === 0 && i.f < f0, "부계정 이사 실패"); log.push(`부계정 이사 OK: ${f0} → ${i.f}`);
      i.f = 9000; await scene(INS.testF30(s, E.R(s), "ban"), 0); await flush(); need(INS.banned(s), "정지가 안 걸림");
      need(!!E.canAct(s, "in_post", "on"), "정지 중인데 올리기가 됨"); log.push(`이의 신청 OK: 정지 ${i.ban.left}달, 올리기 막힘 "${E.canAct(s, "in_post", "on")}"`);
      let m = 0; while (INS.banned(s) && m++ < 5) { E.endMonth(s); await flush(); }
      await flush(200); s.ap = 99;
      if (s.pending) { log.push('연말 결산 등 남은 화면 닫음: ' + (s.pending.title || s.pending.kind)); s.pending = null; s.sceneQ = []; document.querySelector('#modal')?.replaceChildren(); ctx.render(); await wait(30); } // 시험용
      need(!INS.banned(s) && !i.ban, "복구가 안 됨 " + JSON.stringify(i.ban) + " m=" + m + " t=" + s.t); log.push(`복구 OK: ${m}달 뒤, 올리기 ${E.canAct(s, "in_post", "on") || "가능"}`);
    }
    // ── 팬 모임 ──
    if (/^(meet|meetgo|meetok|all)$/.test(k)) {
      i.ban = null; i.f = Math.max(i.f, 12000); i.fan = 86; i.meetT = -99;
      if (k === "meetok") i.loyal = 60;
      openInsta(ctx, "feed"); await wait(30);
      if (k === "meet") return say(true, log);
      await click("[data-igmeet]"); await wait(40);
      if (k === "meetgo") return say(true, log);
      if (k === "meetok") { const b = document.querySelector("#modal .scene [data-ch]"); b.click(); await wait(60); for (let g = 0; g < 6 && !document.querySelector(".cine"); g++) { const ok = document.querySelector("#modal [data-ok]"); if (ok) ok.click(); else if (s.sceneQ.length) E.nextQueuedScene(s); await wait(60); } return say(true, log); }
      i.loyal = 60; const l0 = i.loyal; document.querySelector("#modal .scene [data-ch]").click(); await wait(40); await flush();
      need(i.meetN === 1 && i.loyal > l0 && i.lastMeet?.ratio >= INS.F30.meet.ok, "팬 모임 성공 실패"); log.push(`팬 모임 성공 OK: ${i.lastMeet.att}/${i.lastMeet.seats}명, 충성 팬 ${i.loyal}`);
      need(!!INS.canMeet(s), "쿨타임이 안 걸림");
      i.f = 400; i.fan = 70; i.loyal = 0; const c0 = i.ctrv; closeInsta(); await scene(INS.fanMeetScene(s), 0); await flush();
      need(i.lastMeet.ratio < INS.F30.meet.mid && i.ctrv > c0, "박제 결과가 안 나옴"); log.push(`팬 모임 박제 OK: ${i.lastMeet.att}/${i.lastMeet.seats}명, 논란 ${Math.round(c0)} → ${Math.round(i.ctrv)}`);
      log.push(`앨범 팬 모임 화보 ${(ctx.meta?.().album || []).filter((a) => a.k === "in_fanmeet").length}장`);
    }
    // ── 봇 선택 + 저장 ──
    const picks = ["meet", "ban", "ad"].map((q) => { const sc = INS.testF30(s, E.R(s), q); return `${sc.ev}:${INS.pickFor(s, sc)}`; });
    log.push("봇 기본 선택 " + picks.join(" "));
    const s2 = E.load(E.save(s)); need(s2?.ins?.sub && Array.isArray(s2.ins.hidAds), "저장/불러오기 실패"); log.push("저장/불러오기 OK");
    say(true, log);
  } catch (e) { say(false, [String(e.stack || e), ...log]); }
}

// ───────── 12-09 게시물: 사진 칸 · 크게 보기 · 방금 올린 글 알림 ─────────
// 톤은 그림을 따로 그리지 않고 필터·덧칠·테두리로(파스텔 밝고 흐리게 · 필름 세피아와 낟알 · 블랙 흑백 대비 · B급 채도와 스티커 · 고급 어둡게 금테)
const STK = ["😎", "🤣", "👍", "💯", "🙃", "✌️", "🫠", "🤪"], BUB = ["ㅋㅋㅋ", "실화?", "레전드", "ㄹㅇ", "헐", "킹받네"];
function igCss() {
  if (document.getElementById("igp-css")) return;
  const g = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5 0 0 0 0 0.45 0 0 0 0 0.4 0 0 0 0.55 0"/></filter><rect width="120" height="120" filter="url(#n)"/></svg>');
  const st = document.createElement("style"); st.id = "igp-css";
  st.textContent = `.igapp .igscr{position:relative}
.igp-grid>div.igp-c{background:#ddd;overflow:hidden;cursor:pointer;font-size:12px}
.igp-c img,.igp-ph img,.igp-fr img{width:100%;height:100%;object-fit:cover;display:block}
.igp-c .igp-fx,.igp-ph .igp-fx,.igp-fr .igp-fx{position:absolute;inset:0;pointer-events:none}
.igp-grid>div.igp-c.off,.igp-grid>div.igp-c.ad{outline:0}.igp-c.off:after,.igp-c.ad:after{content:"";position:absolute;inset:0;border:3px solid #4a90e2;pointer-events:none;z-index:2}.igp-c.ad:after{border-color:#ffd166}
.igp-c b.igp-ad{position:absolute;left:4px;top:4px;background:#ffd166;color:#7a5800;border-radius:4px;padding:0 4px;font-size:10px;font-weight:900}
.igp-c u{position:absolute;bottom:3px;right:5px;font-size:11px;color:#fff;text-decoration:none;text-shadow:0 1px 2px #000a;font-weight:700}
.igp-c em{position:absolute;top:3px;right:4px;font-size:13px;font-style:normal}
.igp-c i.igp-sk{position:absolute;left:3px;bottom:2px;font-style:normal;font-size:15px}
.t-pastel img{filter:brightness(1.1) saturate(.72) contrast(.86)}.t-pastel .igp-fx{background:linear-gradient(160deg,#ffe3ef66,#e8e0ff44 60%,#fff6dc55)}
.t-film img{filter:sepia(.45) saturate(.8) contrast(1.06) brightness(.96)}.t-film .igp-fx{background:url("${g}"),radial-gradient(circle,transparent 55%,#2a1a0866);mix-blend-mode:multiply;opacity:.75}
.t-black img{filter:grayscale(1) contrast(1.32) brightness(.95)}
.t-bmov img{filter:saturate(1.75) contrast(1.12)}
.t-lux img{filter:brightness(.8) contrast(1.14) saturate(.85)}.t-lux .igp-fx{box-shadow:inset 0 0 0 2px #c8a96a}.igp-ph.t-lux .igp-fx{box-shadow:inset 0 0 0 4px #1f2a44,inset 0 0 0 6px #c8a96a}
.igp-ov{position:absolute;inset:0;background:#0007;z-index:30;display:flex;align-items:flex-end}
.igp-post{background:#fff;width:100%;max-height:92%;overflow-y:auto;border-radius:18px 18px 0 0;padding-bottom:12px}
.igp-hd{display:flex;align-items:center;gap:8px;padding:10px 12px}.igp-hd b{font-size:13px}.igp-hd span{color:#8e8e8e;font-size:12px;flex:1}
.igp-hd button{border:0;background:none;font-size:18px;color:#333;padding:2px 6px}
.igp-av{width:30px;height:30px;border-radius:50%;padding:2px;background:linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)}.igp-av>div{width:100%;height:100%;border-radius:50%;background:#fff;overflow:hidden;border:2px solid #fff}.igp-av img{width:100%;height:100%;object-fit:cover}
.igp-ph{position:relative;aspect-ratio:1;background:#ddd;overflow:hidden}
.igp-ph .igp-sk{position:absolute;font-size:44px;font-style:normal;right:14px;bottom:12px;transform:rotate(-12deg);filter:drop-shadow(0 2px 2px #0005)}
.igp-ph .igp-bb{position:absolute;left:12px;top:12px;background:#fff;color:#111;font-weight:900;font-size:16px;border-radius:14px;padding:4px 10px;box-shadow:0 2px 0 #111;border:2px solid #111;transform:rotate(-6deg)}
.igp-ph .igp-bb:after{content:"";position:absolute;left:14px;bottom:-9px;border:6px solid transparent;border-top-color:#111}
.igp-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:54px;height:54px;border-radius:50%;background:#0006;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px}
.igp-dur{position:absolute;right:10px;bottom:10px;background:#000a;color:#fff;border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700}
.igp-adl{position:absolute;left:10px;top:10px;background:#000a;color:#fff;border-radius:6px;padding:1px 6px;font-size:11px}
.igp-act{display:flex;gap:14px;padding:8px 12px 2px;font-size:20px}.igp-act span:last-child{margin-left:auto}
.igp-lk{padding:0 12px;font-size:13px}.igp-cap{padding:4px 12px 0;font-size:13px;white-space:pre-line}.igp-tags{padding:2px 12px;color:#00376b;font-size:13px;word-break:keep-all}.igp-tags span{white-space:nowrap}
.igp-cm{padding:4px 12px 2px;color:#8e8e8e;font-size:12px}.igp-best{padding:0 12px}.igp-best div{font-size:13px;padding:2px 0;display:flex;gap:6px}.igp-best div span{flex:1}.igp-best small{color:#8e8e8e;font-size:11px;white-space:nowrap}
.igp-hot{display:inline-block;background:#ffefef;color:#e0245e;border-radius:999px;padding:0 7px;font-size:11px;font-weight:700;margin-left:6px}
.igp-fresh{position:absolute;left:10px;right:10px;bottom:64px;z-index:25;background:#fff;border-radius:14px;box-shadow:0 6px 24px #0004;display:flex;gap:10px;align-items:center;padding:8px;cursor:pointer;animation:igpUp .25s ease-out}
.igp-fr{position:relative;width:52px;height:52px;border-radius:8px;overflow:hidden;flex:none}.igp-fresh div.tx{flex:1;min-width:0}.igp-fresh b{font-size:13px}.igp-fresh span{display:block;font-size:12px;color:#555;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igp-fresh button{border:0;background:#0095f6;color:#fff;border-radius:8px;padding:6px 10px;font-weight:700;font-size:12px}
@keyframes igpUp{from{transform:translateY(20px);opacity:0}}`;
  document.head.appendChild(st);
}
const pv = (f, j) => { try { return IGP.view(S(), I(), f, j, { tones: INS.TONES }); } catch (e) { console.warn("[인별 게시물]", e); return null; } };
const sk = (v) => (v && v.filt === "bmov" ? STK[v.likes % STK.length] : "");
function cellHtml(c, j) {
  const v = IGP.ON() ? pv(c, j) : null; igCss();
  if (!v) return `<div style="background:${c.col}" class="${c.k}"><span>${c.ic}</span>${c.hit ? "<em>🔥</em>" : c.hid ? "<em>🤫</em>" : ""}${c.fmt === "reels" || c.fmt === "vlog" ? "<u>▶</u>" : ""}</div>`;
  return `<div class="igp-c ${c.k} t-${v.filt}" data-igcell="${j}"><img src="${v.src}" alt="" loading="lazy"><i class="igp-fx"></i>${v.ad ? '<b class="igp-ad">광고</b>' : ""}${sk(v) ? `<i class="igp-sk">${sk(v)}</i>` : ""}${c.hit ? "<em>🔥</em>" : c.hid ? "<em>🤫</em>" : ""}${v.vid ? `<u>▶ ${v.dur}</u>` : ""}</div>`;
}
const ago = (t) => { const d = S().t - t; return d <= 0 ? "이번 달" : d < 12 ? `${d}달 전` : `${Math.floor(d / 12)}년 전`; };
const n1 = (n) => IGP.fmtN(n);
function postOv() {
  if (postI === null || tab !== "feed" || edit) return "";
  const f = (I().feed || [])[postI]; if (!f) return "";
  const lay = KL(), v = pv(f, postI) || (lay !== "grid" ? { cap: [], best: [], filt: "none" } : null); if (!v) return ""; igCss();
  if (lay !== "grid") { igkCss(); return postOvK(lay, f, v); } // 12-10 플랫폼 화면
  const esc = X.esc, me = handle(), pf = X.meSrc ? X.meSrc("smile") : "";
  return `<div class="igp-ov"><div class="igp-post">
    <div class="igp-hd"><div class="igp-av"><div>${pf ? `<img src="${pf}" alt="">` : ""}</div></div><b>${esc(me)}</b><span>· ${ago(f.t)}${v.ad ? " · 광고" : ""}</span><button data-igpx aria-label="닫기">✕</button></div>
    <div class="igp-ph t-${v.filt}"><img src="${v.src}" alt=""><i class="igp-fx"></i>${v.filt === "bmov" ? `<i class="igp-sk">${sk(v)}</i><span class="igp-bb">${BUB[(v.likes >> 2) % BUB.length]}</span>` : ""}${v.vid ? `<b class="igp-play">▶</b><span class="igp-dur">${v.dur}</span>` : ""}${v.ad ? '<span class="igp-adl">유료 광고 포함</span>' : ""}</div>
    <div class="igp-act"><span>${v.hit ? "❤️" : "♡"}</span><span>💬</span><span>➤</span><span>🔖</span></div>
    <div class="igp-lk">좋아요 <b>${n1(v.likes)}</b>개${v.vid ? ` · 조회 ${n1(v.views)}회` : ""}${v.saves ? ` · 저장 ${n1(v.saves)}` : ""}${v.hit ? '<span class="igp-hot">🔥 탐색 탭</span>' : ""}</div>
    <div class="igp-cap"><b>${esc(me)}</b> ${v.cap.map(esc).join("\n")}</div>
    ${v.tags.length ? `<div class="igp-tags">${v.tags.map((x) => `<span>#${esc(x)}</span>`).join(" ")}</div>` : ""}
    <div class="igp-cm">댓글 ${n1(v.cmts)}개 모두 보기</div>
    <div class="igp-best">${v.best.map((b) => `<div><b>${esc(b.me ? me : b.u)}</b><span>${esc(b.t)}</span>${b.h ? `<small>♡ ${n1(b.h)}</small>` : ""}</div>`).join("")}</div>
    ${madeHtml(f)}
  </div></div>`;
}
// ───────── 12-19 플랫폼 묶음: 후보 카드 석 장 · 적응 과제 · 글 화보 ─────────
let adOpen = true;
const CELL_T = { photo: "글·사진 · 그림 위주", reels: "영상 · 그림 위주", info: "글·사진 · 내용 위주", vlog: "영상 · 내용 위주" };
const cellLine = (f) => (f.cl && INS.FMTS[f.cl] ? `${INS.FMTS[f.cl].n} · ${CELL_T[f.cl]}` : "");
function madeHtml(f) { if (!INS.IG_PLAT_ON || !f?.cg) return ""; igpcCss(); return `<div class="igpc-made"><img src="img/cg/${X.esc(f.cg)}" alt="" loading="lazy"><span>이 글을 만든 날${cellLine(f) ? ` · ${X.esc(cellLine(f))}` : ""}</span></div>`; }
function igpcCss() {
  if (document.getElementById("igpc-css")) return;
  const st = document.createElement("style"); st.id = "igpc-css";
  st.textContent = `.igsheet.igpc button.igpc-c{flex-direction:row;align-items:stretch;gap:9px;padding:8px}
.igpc-c>i{flex:none;width:104px;aspect-ratio:3/2;border-radius:8px;background:#ddd center/cover no-repeat;position:relative;overflow:hidden}
.igpc-c>i u{position:absolute;left:4px;bottom:4px;text-decoration:none;font-style:normal;font-size:10.5px;font-weight:800;color:#fff;background:#000a;border-radius:5px;padding:1px 5px}
.igpc-c>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.igsheet.igpc .igpc-c em{font-style:normal;font-size:11px;font-weight:800;color:#0a6fc2}
.igsheet.igpc .igpc-c b{font-size:13px;line-height:1.3;word-break:keep-all}
.igsheet.igpc .igpc-c p{display:flex;flex-wrap:wrap;gap:3px;margin:1px 0 0}
.igsheet.igpc .igpc-c p span{font-size:10.5px;font-weight:700;border-radius:999px;padding:1px 6px;white-space:nowrap;color:#1c6b3c;background:#e6f6ec}
.igsheet.igpc .igpc-c p span.b{color:#9b2c2c;background:#fdeaea}.igsheet.igpc .igpc-c p span.p{color:#7a5a00;background:#fff1cc}
.igsheet.igpc .igpc-c small{font-size:11.5px;color:#555;line-height:1.3}
.igsheet.igpc .igpc-c.on0{background:#f5faff}
.igk-feed .igsheet.igpc .igpc-c em{color:var(--k-ac)}.igk-feed .igsheet.igpc .igpc-c small{color:var(--k-sub)}.igk-feed .igsheet.igpc .igpc-c.on0{background:var(--k-card)}
.igp-fresh.igpc-fr{flex-direction:column;align-items:stretch;gap:6px}.igpc-frrow{display:flex;gap:10px;align-items:center}
.igpc-shot{position:relative;border-radius:10px;overflow:hidden;aspect-ratio:16/9;background:#222}.igpc-shot img{width:100%;height:100%;object-fit:cover;display:block}
.igpc-shot em{position:absolute;left:8px;bottom:6px;font-style:normal;font-size:11px;font-weight:800;color:#fff;background:#000a;border-radius:6px;padding:2px 7px}
.igpc-made{margin:10px 12px 0;border-radius:10px;overflow:hidden;position:relative;aspect-ratio:16/9;background:#222}.igpc-made img{width:100%;height:100%;object-fit:cover;display:block}
.igpc-made span{position:absolute;left:8px;bottom:6px;font-size:11px;font-weight:700;color:#fff;background:#000a;border-radius:6px;padding:2px 7px}
.igad{margin:0 14px 8px;border:1px solid #cfe3ff;background:#f6faff;border-radius:12px;overflow:hidden;font-size:12px;color:#111}
.igad.raw{border-color:#f6c6d4;background:#fff7f8}
.igad-h{display:flex;gap:8px;align-items:center;padding:8px 10px;cursor:pointer}.igad-h>i{flex:none;width:54px;aspect-ratio:3/2;border-radius:7px;background:#ccd center/cover no-repeat}
.igad-h>div{flex:1;min-width:0}.igad-h b{font-size:13px}.igad-h span{display:block;font-size:11.5px;color:#555;line-height:1.35}.igad.raw .igad-h span em{font-style:normal;color:#e0245e;font-weight:800}
.igad-h small{font-size:11px;color:#8e8e8e;white-space:nowrap}
.igad-r{border-top:1px solid #e3eefc;padding:7px 10px}.igad.raw .igad-r{border-color:#f8dbe3}
.igad-r>b{font-size:12.5px}.igad-r>b i{font-style:normal;font-weight:800;margin-right:4px;color:#8e8e8e}.igad-r.ok>b{color:#2e9d57}.igad-r.ok>b i{color:#2e9d57}
.igad-r>span{display:block;font-size:11.5px;color:#666;line-height:1.35;margin-top:1px}
.igad-o{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px}
.igad-o button{border:1px solid #cfd8e6;border-radius:9px;background:#fff;color:#111;padding:6px 7px;text-align:left;display:flex;flex-direction:column;gap:1px;min-height:44px}
.igad-o button b{font-size:12px;line-height:1.3;word-break:keep-all}.igad-o button small{font-size:10.5px;color:#737373}
.igad-o button.off{opacity:.5}
.igad-pb{height:6px;border-radius:3px;background:#dfe8f5;margin-top:5px;overflow:hidden}.igad-pb u{display:block;height:100%;background:#0095f6}
.igk-feed .igad{background:var(--k-card);border-color:var(--k-line);color:var(--k-fg)}.igk-feed .igad-h span,.igk-feed .igad-r>span{color:var(--k-sub)}.igk-feed .igad-r{border-color:var(--k-line)}.igk-feed .igad-o button{background:var(--k-bg);color:var(--k-fg);border-color:var(--k-line)}.igk-feed .igad-o button small{color:var(--k-sub)}.igk-feed .igad-pb{background:var(--k-line)}.igk-feed .igad-pb u{background:var(--k-ac)}`;
  document.head.appendChild(st);
}
// [올리기] → 후보 석 장 가운데 하나. 형식(영상 / 사진·카드) × 성격(내용 / 그림)에 따라 노출과 일관성이 갈린다
function candSheet(vb) {
  const s = S(), esc = X.esc, L = INS.postCands(s); igpcCss();
  if (!L.length) return `<div class="igsheet"><div class="igsh">이번 ${esc(kJo(vb.unit || "게시물", "은", "는"))}?</div>${Object.entries(INS.POSTS).map(([k, p]) => `<button data-igkind="${k}"><b>${esc(p.n)}</b><span>${esc(p.d)}</span></button>`).join("")}</div>`;
  const chip = (w) => { const [k, t] = [w[0], w.slice(2)]; return `<span class="${k === "b" ? "b" : ""}">${esc(t)}</span>`; };
  const one = (c) => `<button class="igpc-c${c.i === 0 ? " on0" : ""}" data-igcand="${c.arg}"><i${c.cg ? ` style="background-image:url(img/cg/${esc(c.cg)})"` : ""}>${c.cell === "reels" || c.cell === "vlog" ? "<u>▶ 영상</u>" : ""}</i><div><em>${esc(c.nm)} · ${esc(c.tag)}</em><b>${esc(c.title)}</b><p>${c.prac ? '<span class="p">적응 연습</span>' : ""}${c.i === 0 ? "" : c.why.map(chip).join("")}</p><small>${c.i === 0 ? "컨셉대로 · 일관성이 오른다" : `일관성 −${-(INS.IPL.K.drift ?? -4) - (c.two ? INS.IPL.K.two : 0)} · 노출 ×${c.mul.toFixed(2)} · 가끔 뜻밖의 반응`}</small></div></button>`;
  return `<div class="igsheet igpc"><div class="igsh">무엇을 올릴까요? <span style="font-weight:500">어느 것이든 ⚡는 같아요</span></div>${L.map(one).join("")}<button data-igkind="off"><b>오늘은 그냥 내 얘기</b><span>${esc(INS.POSTS.off.d)}</span></button></div>`;
}
// 적응 과제(앱 피드): 대세가 바뀐 뒤 세 가지. 연습 글은 올리면 저절로 세고, 나머지 둘은 여기서 고른다
function adFeed() {
  const s = S(), A = INS.adaptInfo(s); if (!A) return ""; igpcCss(); const esc = X.esc;
  const head = A.ahead ? `${esc(A.nm)}에 갈 준비 · 남은 과제 ${A.left}` : `${esc(A.nm)} 적응 과제 · 남은 과제 ${A.left}`;
  const sub = A.ahead ? "버티는 동안 미리 해 두면 갈아탄 날 바로 손에 익어요." : A.raw ? `<em>문법이 아직 서툴러요 · 노출 −${Math.round((1 - INS.IPL.K.raw) * 100)}%</em> · 세 가지를 끝내면 사라져요.` : A.newM > 0 ? `새 문법을 익히는 중(${A.newM}달 남음). 과제 하나를 끝낼 때마다 한 달씩 줄어요.` : "세 가지를 끝내면 손에 익어요.";
  const row = (r) => { const dn = r.done; if (r.id === "p") return `<div class="igad-r${dn ? " ok" : ""}"><b><i>${dn ? "✓" : "○"}</i>${esc(r.n)} <span style="font-weight:500;color:#8e8e8e">${r.pr}/${r.need}</span></b>${dn ? "" : `<span>${esc(r.d)} [올리기]에서 '적응 연습' 표시가 붙은 글을 고르면 돼요.</span>`}<div class="igad-pb"><u style="width:${Math.round(r.pr / r.need * 100)}%"></u></div></div>`;
    return `<div class="igad-r${dn ? " ok" : ""}"><b><i>${dn ? "✓" : "○"}</i>${esc(r.n)}</b>${dn ? `<span>${esc(r.o[r.pick]?.t || "")}</span>` : `<span>${esc(r.d)}</span><div class="igad-o">${r.o.map((o, k) => { const why = INS.adaptWhy(s, r.id, k); return `<button class="${why ? "off" : ""}" data-igad="${r.id}:${k}" ${why ? `data-why="${esc(why)}"` : ""}><b>${esc(o.t)}</b><small>${esc(o.s)}</small></button>`; }).join("")}</div>`}</div>`; };
  return `<div class="igad${A.raw ? " raw" : ""}"><div class="igad-h" data-igadopen><i${A.cg ? ` style="background-image:url(img/cg/${esc(A.cg)})"` : ""}></i><div><b>${head}</b><span>${sub}</span></div><small>${adOpen ? "접기 ▴" : "펼치기 ▾"}</small></div>${adOpen ? A.rows.map(row).join("") : ""}</div>`;
}
// 적응 과제(보드): 무엇이 남았고 왜 노출이 깎이는지. 고르는 것은 앱에서
function adBoard() {
  const s = S(), A = INS.adaptInfo(s); if (!A) return ""; const esc = X.esc;
  const st = A.ahead ? "버티는 동안 미리 해 둘 수 있어요" : A.raw ? `<span style="color:#e0245e;font-weight:700">문법이 아직 서툴러요 · 노출 −${Math.round((1 - INS.IPL.K.raw) * 100)}%</span> · 과제를 끝내면 사라져요` : A.newM > 0 ? `새 문법을 익히는 중 · ${A.newM}달 남음` : "세 가지를 끝내면 손에 익어요";
  return `<div class="card igboard" style="margin-top:8px"><div class="row"><div class="grow"><h3 style="margin:0">${esc(A.nm)} ${A.ahead ? "갈 준비" : "적응 과제"} <small>${3 - A.left}/3</small></h3><div class="tiny muted">${st}</div></div><button class="btn sm" data-igopen="feed">과제 보기</button></div>
    <div class="tiny" style="margin-top:6px">${A.rows.map((r) => `<div>${r.done ? "✓" : "○"} ${esc(r.n)}${r.id === "p" ? ` <span class="muted">${r.pr}/${r.need}</span>` : ""}</div>`).join("")}</div></div>`;
}
function freshHtml() {
  if (!fresh || tab !== "feed" || edit || postI !== null) return "";
  const f = (I().feed || [])[0]; if (!f || f.t !== S().t) return "";
  const v = pv(f, 0); if (!v) return ""; igCss();
  const shot = INS.IG_PLAT_ON && f.cg ? (igpcCss(), `<div class="igpc-shot"><img src="img/cg/${X.esc(f.cg)}" alt=""><em>${X.esc(cellLine(f))}</em></div>`) : ""; // 12-19 이 글을 만든 장면(화보)
  const rowH = `<div class="igp-fr t-${v.filt}"><img src="${v.src}" alt=""><i class="igp-fx"></i></div><div class="tx"><b>게시 완료${v.hit ? " 🔥" : ""}</b><span>${X.esc(v.first)}</span></div><button>보기</button>`;
  return shot ? `<div class="igp-fresh igpc-fr" data-igfresh>${shot}<div class="igpc-frrow">${rowH}</div></div>` : `<div class="igp-fresh" data-igfresh>${rowH}</div>`;
}
// ───────── 12-10 플랫폼 화면 6벌(data/insta_plat.json → INS.skinOf). 사진 피드(grid)는 위 pgFeed 그대로 ─────────
// 숫자는 게시물 보기(IGP.view)의 좋아요·조회·댓글·저장에서 바로 만든다(엔진 값은 바꾸지 않는다)
const KS = () => INS.skinOf(S());
const KL = () => KS()?.lay || "grid";
const kJo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
const kWord = () => INS.plName(I().pf?.at || 0);
const kcl = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function kImg(c, V, cls = "") {
  return V?.src ? `<div class="igk-im t-${V.filt} ${cls}"><img src="${V.src}" alt="" loading="lazy"><i class="igp-fx"></i></div>` : `<div class="igk-im ${cls}" style="background:${c.col || "#ccc"}"><span>${c.ic || ""}</span></div>`;
}
const kTitle = (V, c) => { const t = String(V?.first || V?.cap?.[0] || "").replace(/\s+/g, " ").replace(/^#광고\s*/, "").trim(); return X.esc(t.length > 30 ? t.slice(0, 29) + "…" : t || (c?.k === "ad" ? "협찬 이야기" : "오늘의 이야기")); };
function kNum(c, V, j) {
  const i = I(), lk = V?.likes ?? Math.max(5, Math.round((c?.g || 20) * 4)), vw = V?.views || lk * 12, cm = V?.cmts ?? Math.round(lk / 20), sv = V?.saves ?? Math.round(lk / 12);
  const h = ((lk * 7) + j * 13) >>> 0, eng = i.eng || 0.05;
  return { lk, vw, cm, sv, comp: Math.round(40 + (h % 21) + Math.min(14, eng * 200)), peak: Math.max(3, Math.round(vw / 25)), lis: Math.max(3, Math.round(lk / 1.5)), hand: Math.max(0, Math.round(cm / 3)),
    visit: V?.views || lk * 5, stay: 60 + Math.round(eng * 1500) + (h % 50), open: kcl(Math.round(35 + eng * 500) - j * 2 + (h % 9) - 4, 30, 90), rep: Math.max(0, Math.round(cm / 2)), mins: 30 + (h % 55), sec: 9 + (h % 7) };
}
const kSec = (n) => `${Math.floor(n / 60)}분 ${String(n % 60).padStart(2, "0")}초`;
const kDur = (m) => (m >= 60 ? `1:${String(m - 60).padStart(2, "0")}:00` : `${m}:00`);
function kCells() { return [...(I().feed || [])].slice(0, 9).map((c, j) => (c ? { c, j, V: IGP.ON() ? pv(c, j) : null } : null)).filter(Boolean).map((x) => ({ ...x, N: kNum(x.c, x.V, x.j) })); }
function kAv(cls = "igk-av") { const pf = X.meSrc ? X.meSrc("smile") : ""; return `<div class="${cls}">${pf ? `<img src="${pf}" alt="">` : ""}</div>`; }
const kIni = (u) => X.esc(String(u || "?").replace(/[^가-힣a-zA-Z0-9]/g, "").slice(0, 1) || "?");
const KDOT = ["#c98b6b", "#7d9ccf", "#b48ad6", "#e0a85a", "#6fb0a0", "#d98a9a", "#9aa86b", "#8c8c8c"];
// 새 문법 익히는 달 · 여기서 잘 먹히는 것(접힘)
function kNew() {
  const i = I(), P = i.pf, K = KS(); if (!K || !P) return "";
  const nm = P.newM > 0 ? `<div class="igk-newm">새 문법 익히는 중 · ${P.newM}달 남음 · ${X.esc(String(K.verb?.post || "올리기").replace(/^[^가-힣]+/, ""))} ⚡+${INS.IG_CH.mv.newAp}</div>` : "";
  const gb = (K.good?.length || K.bad?.length) ? `<details class="igk-gb"><summary>${X.esc(kWord())}에서 잘 먹히는 것 ▾</summary>${(K.good || []).map((x) => `<div class="g">＋ ${X.esc(x)}</div>`).join("")}${(K.bad || []).map((x) => `<div class="b">－ ${X.esc(x)}</div>`).join("")}</details>` : "";
  return nm + gb;
}
function pgFeedK(lay) {
  const i = I(), s = S(), esc = X.esc, Pt = feedParts(), L = kCells(), K = KS();
  const mid = `${kNew()}${Pt.cb}${Pt.meter}${Pt.chips}${Pt.extra}`;
  const tip = `<div class="igtip">${L.length ? "누르면 크게 열려요." : `첫 ${esc(kJo(K.verb?.unit || "글", "을", "를"))} 올려 보세요.`}</div>`;
  if (lay === "tall") {
    const sumV = L.reduce((a, x) => a + x.N.vw, 0), avgC = L.length ? Math.round(L.reduce((a, x) => a + x.N.comp, 0) / L.length) : 0;
    return `<div class="igk-prof">${kAv("igk-av sq")}<div class="igk-st"><div><b>${k1(i.f)}</b><small>팔로워</small></div><div><b>${k1(sumV)}</b><small>최근 조회</small></div><div><b>${avgC}%</b><small>끝까지 봄</small></div></div></div>
      ${mid}${Pt.acts}${Pt.sheets}
      <div class="igk-tall">${L.map(({ c, j, V, N }) => `<div class="igk-tc ${c.k}" data-igcell="${j}">${kImg(c, V)}<u>▶ ${k1(N.vw)}</u><em>0:${String(N.sec).padStart(2, "0")}</em>${c.hit ? "<b>🔥</b>" : c.k === "ad" ? "<b>광고</b>" : ""}</div>`).join("")}</div>${tip}`;
  }
  if (lay === "live") {
    const pk = Math.max(0, ...L.map((x) => x.N.peak)), st = L.reduce((a, x) => a + x.N.sv, 0);
    return `<button class="igk-golive" data-igpost ${Pt.why ? `data-why="${esc(Pt.why)}"` : ""}>${kAv("igk-av")}<span><b>${esc(K.verb.post)} ⚡${Pt.ap}</b><small>이번 달 약속 ${Pt.n}/${Pt.need}번 · ${Pt.plan}</small></span></button>
      <div class="igk-row3"><div><b>${k1(i.f)}</b><small>팔로워</small></div><div><b>${k1(pk)}</b><small>최고 동시 시청</small></div><div><b>⭐ ${k1(st)}</b><small>최근 응원별</small></div></div>
      ${mid}${Pt.acts}${Pt.sheets}<div class="igk-sec">다시보기</div>
      ${L.map(({ c, j, V, N }) => `<div class="igk-vod ${c.k}" data-igcell="${j}"><div class="th">${kImg(c, V)}<u>${kDur(N.mins)}</u></div><div><b>${kTitle(V, c)}</b><small>${ago(c.t)} · 채팅 ${k1(N.cm)}</small><span class="pk">최고 동시 ${k1(N.peak)}명${c.hit ? " 🔥" : ""}</span></div></div>`).join("")}${tip}`;
  }
  if (lay === "audio") {
    return `<div class="igk-hello">오늘 밤엔 어떤 이야기를 나눌까요? · 구독 ${k1(i.f)}</div>${mid}
      ${L.map(({ c, j, V, N }, q) => { const bs = (V?.best || []).filter((b) => !b.me).slice(0, 2); return `<div class="igk-room ${q === 0 && c.t === s.t ? "live" : ""} ${c.k}" data-igcell="${j}"><div class="lb">${q === 0 && c.t === s.t ? "● 이번 달 연 방" : `${ago(c.t)} · 다시 듣기`}</div><b>${kTitle(V, c)}</b><div class="spk">${kAv("igk-dot")}${bs.map((b, k) => `<span class="igk-dot" style="background:${KDOT[(j + k) % KDOT.length]}">${kIni(b.u)}</span>`).join("")}<small>들은 사람 ${k1(N.lis)} · ✋ ${N.hand} · 끝까지 ${N.comp}%</small></div></div>`; }).join("")}
      ${Pt.acts}${Pt.sheets}${tip}`;
  }
  if (lay === "room") {
    const FR = [[34, 52, 46, 46, 1], [86, 40, 38, 52, 1], [40, 108, 34, 34, 1], [152, 40, 50, 50, -1], [210, 44, 36, 36, -1], [206, 92, 40, 30, -1]];
    const vis = (L[0]?.V?.best || []).filter((b) => !b.me).slice(0, 3), VP = [[70, 168], [178, 196], [128, 214]];
    const avgStay = L.length ? Math.round(L.reduce((a, x) => a + x.N.stay, 0) / L.length) : 0;
    return `${kNew()}<div class="igk-iso"><div class="wl"></div><div class="wr"></div><div class="fl"></div>
      ${L.slice(0, 6).map(({ c, j, V }, q) => { const [x, y, w, h, d] = FR[q], tilt = c.k === "off" || c.k === "drift" ? (q % 2 ? 7 : -7) : 0; return `<div class="fr" data-igcell="${j}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:skewY(${26 * d}deg) rotate(${tilt}deg)">${kImg(c, V)}</div>`; }).join("")}
      <div class="rug"></div><div class="tbl">${esc(INS.TOPICS[i.cc.topic]?.ic || "☕")}</div><div class="plant">🪴</div>
      ${vis.map((b, k) => `<div class="vis" style="left:${VP[k][0]}px;top:${VP[k][1]}px"><i style="background:${KDOT[k * 2]}"></i><small>${esc(String(b.u).slice(0, 6))}</small></div>`).join("")}</div>
      <div class="igk-row3"><div><b>${k1(L.reduce((a, x) => a + x.N.visit, 0))}</b><small>최근 방문</small></div><div><b>${L.length ? kSec(avgStay) : "-"}</b><small>평균 머문 시간</small></div><div><b>${k1(L.reduce((a, x) => a + x.N.cm, 0))}</b><small>방명록</small></div></div>
      ${Pt.cb}${Pt.meter}${Pt.chips}${Pt.extra}${Pt.acts}${Pt.sheets}
      ${L.length > 6 ? `<div class="igk-sec">벽에 못 건 액자</div><div class="igk-more">${L.slice(6).map(({ c, j, V }) => `<div data-igcell="${j}">${kImg(c, V)}</div>`).join("")}</div>` : ""}${tip}`;
  }
  // letter
  const L0 = L[0], tot = I().posts + I().reels + I().dealsDone;
  return `<div class="igk-sum"><div><b>${k1(i.f)}</b><small>구독자</small></div><div><b>${L0 ? L0.N.open : "-"}%</b><small>이번 편지 열람률</small></div><div><b>${L0 ? L0.N.rep : 0}</b><small>답장</small></div></div>${mid}
    ${L.map(({ c, j, V, N }, q) => `<div class="igk-lt ${c.k}" data-igcell="${j}">${q === 0 ? '<span class="seal">✉</span>' : ""}<div class="no">No.${Math.max(1, tot - j)} · ${ago(c.t)}</div><b>${kTitle(V, c)}</b><p>${esc(String(V?.cap?.[1] || V?.cap?.[0] || "").slice(0, 40))}</p><div class="m"><span>열람 ${N.open}%</span><span>답장 ${N.rep}</span></div><div class="bar2"><i style="width:${N.open}%"></i></div></div>`).join("")}
    ${Pt.acts}${Pt.sheets}${tip}`;
}
// 크게 열기(플랫폼마다)
function postOvK(lay, f, v) {
  const esc = X.esc, me = handle(), N = kNum(f, v, postI), x = `<button class="igk-x" data-igpx aria-label="닫기">✕</button>`, cap = (v.cap || []).map(esc);
  const best = (v.best || []).filter((b) => !b.me);
  let h = "";
  if (lay === "tall") h = `<div class="igk-full">${kImg(f, v, "bg")}<div class="sh"></div><div class="prog"><i style="width:${40 + (N.sec * 3) % 45}%"></i></div><div class="tt">0:${String(Math.round(N.sec * 0.6)).padStart(2, "0")} / 0:${String(N.sec).padStart(2, "0")}</div>
      <div class="comp">끝까지 본 사람 ${N.comp}%${v.hit ? " · 🔥 추천에 뜸" : ""}</div>
      <div class="side"><span><i>${v.hit ? "♥" : "♡"}</i>${k1(N.lk)}</span><span><i>💬</i>${k1(N.cm)}</span><span><i>↗</i>${k1(Math.round(N.lk / 14))}</span><span><i>🔖</i>${k1(N.sv)}</span></div>
      <div class="bot"><b>@${esc(me)}</b><p>${cap[0] || ""}</p><div class="snd">♫ 원본 소리 · ${esc(me)}</div></div>${x}</div>`;
  else if (lay === "live") h = `<div class="igk-scr">${kImg(f, v)}<div class="lv"><span class="r">다시보기</span><span>👁 최고 ${k1(N.peak)}</span></div><div class="stars">⭐ ${k1(N.sv)}</div></div>
      <div class="igk-ttl"><b>${kTitle(v, f)}</b><small>${esc(me)} · ${ago(f.t)} · ${kDur(N.mins)}</small></div>
      <div class="igk-chat">${cap.slice(1).map((t) => `<div class="me"><b>${esc(me)}</b>${t}</div>`).join("")}${best.map((b, k) => `<div class="${k === 1 ? "dn" : ""}">${k === 1 ? "⭐ 50 " : ""}<b style="color:${["#7fd1ff", "#ffb199", "#b8f7a0", "#d7b4ff"][k % 4]}">${esc(b.u)}</b>${esc(b.t)}</div>`).join("")}<div class="mu">채팅 ${k1(N.cm)}개 중 일부</div></div>${x}`;
  else if (lay === "audio") h = `<div class="igk-stage"><div class="sub">${ago(f.t)} · ${N.mins}분 동안 열린 방</div><div class="rt">${kTitle(v, f)}</div>${kAv("igk-me")}<div class="wave">${[6, 12, 16, 9, 14, 5, 11].map((q) => `<i style="height:${q}px"></i>`).join("")}</div><div class="sub">들은 사람 ${k1(N.lis)} · 끝까지 ${N.comp}%</div></div>
      <div class="igk-lis">${Array.from({ length: Math.min(16, Math.max(4, Math.round(N.lis / 50))) }, (_, k) => `<span style="background:${KDOT[(k * 3 + postI) % KDOT.length]}"></span>`).join("")}</div>
      ${cap.slice(1).length ? `<div class="igk-said">${cap.slice(1).join("<br>")}</div>` : ""}
      ${best.map((b) => `<div class="igk-hand"><i>✋</i><div><b>${esc(b.u)}</b> ${esc(b.t)}</div></div>`).join("")}<div class="igk-mu">손 든 사람 ${N.hand}명</div>${x}`;
  else if (lay === "room") h = `<div class="igk-zoom"><div class="fr">${kImg(f, v)}</div><b>${kTitle(v, f)}</b><span>이 액자 앞에 머문 사람 ${k1(N.visit)} · ♥ ${k1(N.lk)}</span></div>
      <div class="igk-notes">${best.map((b) => `<div class="note"><b>${esc(b.u)}</b>${esc(b.t)}</div>`).join("")}</div><div class="igk-mu">방명록 ${k1(N.cm)}장</div>${x}`;
  else h = `<div class="igk-paper"><div class="dt">${ago(f.t)}에 보낸 편지 · 열람 ${N.open}%</div><h4>${kTitle(v, f)}</h4><div class="pola">${kImg(f, v)}<small>동봉한 사진 한 장</small></div><p>구독자님,</p>${(cap.length > 1 ? cap.slice(1) : cap).map((t) => `<p>${t}</p>`).join("")}<div class="sign">${esc(me)} 드림</div></div>
      ${best.map((b) => `<div class="igk-rep"><b>답장 · ${esc(b.u)}</b> ${esc(b.t)}</div>`).join("")}<div class="igk-mu">답장 ${N.rep}통</div>${x}`;
  return `<div class="igp-ov"><div class="igp-post igk-post igk-p-${lay}">${h}</div></div>`;
}
// 이사한 달의 첫 화면(한 번만). 지나간 이사만 말한다
function introK() {
  const i = I(), P = i.pf, K = KS(); if (!K || K.lay === "grid" || !P || !(P.at > 0) || P.seen === P.at || tab !== "feed" || edit || postI !== null) return "";
  const mv = P.mvF && P.mvT === P.mvFT ? `<div class="sub">팔로워 ${P.mvF[0].toLocaleString()} → ${P.mvF[1].toLocaleString()}(${Math.round(P.mvF[1] / Math.max(1, P.mvF[0]) * 100)}%가 따라왔어요)</div>` : "";
  return `<div class="igp-ov"><div class="igk-intro"><div class="h">${X.esc(kWord())}에 왔어요</div>${mv}<ol>${(K.intro || []).map((t) => `<li>${X.esc(t)}</li>`).join("")}</ol>
    ${(K.good || []).length ? `<div class="g">${K.good.map((t) => `＋ ${X.esc(t)}`).join("<br>")}</div>` : ""}${(K.bad || []).length ? `<div class="b">${K.bad.map((t) => `－ ${X.esc(t)}`).join("<br>")}</div>` : ""}
    ${P.newM > 0 ? `<div class="k">새 문법 익히는 ${P.newM}달 동안 ${X.esc(String(K.verb.post).replace(/^[^가-힣]+/, ""))} ⚡+${INS.IG_CH.mv.newAp}</div>` : ""}<button data-igintro>시작하기</button></div></div>`;
}
function igkCss() {
  if (document.getElementById("igk-css")) return;
  const st = document.createElement("style"); st.id = "igk-css";
  st.textContent = `.igk .igbar{background:var(--k-bg);color:var(--k-fg);border-color:var(--k-line)}
.igk .igbar .igap{color:var(--k-sub)}.igk .igx{background:var(--k-card);color:var(--k-fg)}
.igk .igtabs{background:var(--k-bg);border-color:var(--k-line)}.igk .igtabs button{color:var(--k-sub)}.igk .igtabs button.on{color:var(--k-fg)}
.igk-wm{font-weight:900;font-size:17px;letter-spacing:-.3px;color:var(--k-ac);flex:none}
.igk .ighd{font-size:12px;font-weight:600;opacity:.75}
.igk .igbody.igk-feed{background:var(--k-bg);color:var(--k-fg)}
.igk-feed .igcb{background:var(--k-card);color:var(--k-fg);border:1px solid var(--k-line)}.igk-feed .igcb button{background:var(--k-bg);color:var(--k-fg);border-color:var(--k-line)}
.igk-feed .igmeter{color:var(--k-sub)}.igk-feed .igmb{background:var(--k-line)}.igk-feed .igmb i{background:var(--k-ac)}
.igk-feed .igchips span{border-color:var(--k-line);color:var(--k-sub)}
.igk-feed .igbtn{background:var(--k-card);border-color:var(--k-line);color:var(--k-fg)}.igk-feed .igbtn.pri{background:var(--k-ac);border-color:var(--k-ac);color:var(--k-acfg)}
.igk-feed .igsheet{border-color:var(--k-line)}.igk-feed .igsh{background:var(--k-card);color:var(--k-fg)}.igk-feed .igsheet button{background:var(--k-bg);color:var(--k-fg);border-color:var(--k-line)}.igk-feed .igsheet button span{color:var(--k-sub)}.igk-feed .igsheet button.on{outline:2px solid var(--k-ac);outline-offset:-2px}
.igk-feed .igcard{background:var(--k-card);border-color:var(--k-line);color:var(--k-fg)}
.igk-feed .igtr-h{color:var(--k-fg)}.igk-feed .igtr-h small,.igk-feed .igtr-sub>span,.igk-feed .igtr-n:not(.on):not(.can):not(.half) small{color:var(--k-sub)}.igk-feed .igtr-n:not(.on):not(.can):not(.half){background:var(--k-bg);border-color:var(--k-line);color:var(--k-fg);opacity:.75}.igk-feed .igtr-dir button:not(.on){background:var(--k-bg);color:var(--k-fg);border-color:var(--k-line)}.igk-feed .igtr-dir button.on{background:var(--k-ac);color:var(--k-acfg);border-color:var(--k-ac)} /* 12-15 묶음 5·6 QA: 어두운 스킨에서 트리 글자 */.igk-feed .igsub{color:var(--k-sub)}.igk-feed .igtip{color:var(--k-sub)}
.igk-newm{margin:6px 14px 4px;border-radius:9px;padding:6px 9px;font-size:12px;background:var(--k-card);border:1px solid var(--k-ac);color:var(--k-fg)}
.igk-gb{margin:2px 14px 6px;font-size:12px}.igk-gb summary{cursor:pointer;color:var(--k-sub)}.igk-gb .g{color:var(--k-fg)}.igk-gb .b{color:var(--k-sub)}
.igk-im{position:relative;width:100%;height:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:22px}
.igk-im img{width:100%;height:100%;object-fit:cover;display:block}.igk-im .igp-fx{position:absolute;inset:0;pointer-events:none}
.igk-av{width:56px;height:56px;border-radius:50%;overflow:hidden;flex:none;background:#f3d9c8}.igk-av img{width:100%;height:100%;object-fit:cover}
.igk-av.sq{border-radius:16px;border:2px solid var(--k-ac)}
.igk-prof{display:flex;gap:12px;align-items:center;padding:10px 14px 4px}
.igk-st{flex:1;display:flex;justify-content:space-around;text-align:center}.igk-st b{display:block;font-size:16px}.igk-st small{font-size:11px;color:var(--k-sub)}
.igk-tall{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
.igk-tc{aspect-ratio:9/16;position:relative;overflow:hidden;cursor:pointer}
.igk-tc u{position:absolute;left:5px;bottom:4px;font-size:11px;text-decoration:none;font-weight:800;color:#fff;text-shadow:0 1px 3px #000}
.igk-tc em{position:absolute;right:4px;top:4px;font-style:normal;font-size:10px;background:#000a;color:#fff;border-radius:4px;padding:0 4px}
.igk-tc b{position:absolute;left:4px;top:4px;font-size:11px;background:#000a;color:#ffd166;border-radius:4px;padding:0 4px}
.igk-tc.off:after,.igk-tc.ad:after{content:"";position:absolute;inset:0;border:3px solid #4a90e2;pointer-events:none}.igk-tc.ad:after{border-color:#ffd166}
.igk-golive{display:flex;gap:10px;align-items:center;margin:8px 14px;border:0;border-radius:14px;padding:10px;width:calc(100% - 28px);text-align:left;background:linear-gradient(135deg,var(--k-ac),#ff3b6b);color:#fff}
.igk-golive .igk-av{width:40px;height:40px;border:2px solid #fff}.igk-golive b{display:block;font-size:15px}.igk-golive small{font-size:11px;opacity:.9}.igk-golive[data-why]{opacity:.55}
.igk-row3{display:flex;gap:6px;padding:4px 14px 8px}.igk-row3>div{flex:1;background:var(--k-card);border-radius:10px;padding:6px;text-align:center}.igk-row3 b{display:block;font-size:14px;color:var(--k-ac)}.igk-row3 small{font-size:10.5px;color:var(--k-sub)}
.igk-sec{padding:6px 14px 4px;font-size:12px;font-weight:800;color:var(--k-sub)}
.igk-vod{display:flex;gap:9px;padding:5px 14px;cursor:pointer}.igk-vod .th{width:128px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;position:relative;flex:none}
.igk-vod .th u{position:absolute;right:4px;bottom:3px;background:#000b;color:#fff;font-size:10px;border-radius:3px;padding:0 4px;text-decoration:none}
.igk-vod b{display:block;font-size:12.5px;line-height:1.35}.igk-vod small{display:block;font-size:11px;color:var(--k-sub)}.igk-vod .pk{color:var(--k-ac);font-weight:800;font-size:11.5px}
.igk-hello{padding:10px 14px 2px;font-size:12.5px;color:var(--k-sub)}
.igk-room{margin:0 14px 8px;background:var(--k-card);border:1px solid var(--k-line);border-radius:14px;padding:10px;cursor:pointer}
.igk-room.live{border-color:var(--k-ac);box-shadow:0 0 0 2px #5f8b6e22}.igk-room.off,.igk-room.ad{border-style:dashed}
.igk-room .lb{font-size:11px;font-weight:800;color:var(--k-ac)}.igk-room b{display:block;font-size:14px;margin:2px 0 6px}
.igk-room .spk{display:flex;align-items:center}.igk-room small{margin-left:14px;font-size:11px;color:var(--k-sub)}
.igk-dot{width:28px;height:28px;border-radius:50%;margin-right:-6px;border:2px solid var(--k-card);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;overflow:hidden;flex:none;background:#f3d9c8}.igk-dot img{width:100%;height:100%;object-fit:cover}
.igk-iso{position:relative;height:262px;margin:40px auto 0;width:276px}
.igk-iso .wl,.igk-iso .wr,.igk-iso .fl{position:absolute}
.igk-iso .wl{left:18px;top:20px;width:120px;height:130px;background:#fff6ec;transform:skewY(26deg);transform-origin:right top;border:1px solid #e9dccd}
.igk-iso .wr{left:138px;top:20px;width:120px;height:130px;background:#ffeef3;transform:skewY(-26deg);transform-origin:left top;border:1px solid #efd9e1}
.igk-iso .fl{left:18px;top:130px;width:240px;height:118px;clip-path:polygon(50% 18%,100% 0%,100% 50%,50% 100%,0 50%,0 0);background:repeating-linear-gradient(135deg,#d8c3a5 0 12px,#ceb89a 12px 24px)}
.igk-iso .fr{position:absolute;background:#fff;padding:3px;box-shadow:0 2px 4px #0003;border:2px solid #8a6a4a;cursor:pointer}
.igk-iso .vis{position:absolute;display:flex;flex-direction:column;align-items:center;font-size:9.5px;font-weight:700;color:#2b2d4a}
.igk-iso .vis i{width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 2px #0003}.igk-iso .vis small{background:#fffd;border-radius:4px;padding:0 3px;margin-top:1px}
.igk-iso .rug{position:absolute;left:96px;top:178px;width:84px;height:40px;border-radius:50%;background:#9fb0ff99}
.igk-iso .plant{position:absolute;left:224px;top:150px;font-size:24px}.igk-iso .tbl{position:absolute;left:124px;top:172px;font-size:24px}
.igk-more{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 14px 6px}.igk-more>div{aspect-ratio:1;border:3px solid #8a6a4a;cursor:pointer}
.igk-sum{display:flex;gap:16px;padding:12px 14px 6px}.igk-sum b{display:block;font-size:19px;color:var(--k-ac)}.igk-sum small{font-size:11px;color:var(--k-sub)}
.igk-lt{margin:0 14px 8px;padding:9px 11px;border:1px solid var(--k-line);background:var(--k-card);border-radius:4px;position:relative;cursor:pointer}
.igk-lt.off,.igk-lt.ad{border-style:dashed}
.igk-lt .no{font-size:11px;color:#b3362b;font-weight:700}.igk-lt b{display:block;font-size:14px;margin:1px 0}
.igk-lt p{margin:0;font-size:12px;color:var(--k-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igk-lt .m{display:flex;gap:10px;margin-top:4px;font-size:11px;color:var(--k-sub)}
.igk-lt .bar2{height:3px;background:var(--k-line);border-radius:2px;margin-top:4px}.igk-lt .bar2 i{display:block;height:100%;background:var(--k-ac);border-radius:2px}
.igk-lt .seal{position:absolute;right:10px;top:8px;width:24px;height:24px;border-radius:50%;background:#b3362b;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center}
.igk-k-letter .igbody.igk-feed,.igk-p-letter{font-family:"Nanum Myeongjo","Noto Serif KR",Georgia,serif}
.igk-k-letter .igbody.igk-feed .igbtn,.igk-k-letter .igbody.igk-feed .igcb,.igk-k-letter .igbody.igk-feed .igmeter,.igk-k-letter .igbody.igk-feed .igchips,.igk-k-letter .igbody.igk-feed .igsheet{font-family:-apple-system,system-ui,"Noto Sans KR",sans-serif}
.igp-post.igk-post{background:var(--k-bg);color:var(--k-fg);position:relative}
.igk-x{position:absolute;right:10px;top:10px;z-index:5;border:0;background:#0007;color:#fff;border-radius:99px;width:30px;height:30px;font-size:14px}
.igk-p-tall{height:92%;border-radius:18px 18px 0 0;overflow:hidden;padding:0!important}
.igk-full{position:relative;height:100%;min-height:520px;color:#fff}.igk-full .bg{position:absolute;inset:0}
.igk-full .sh{position:absolute;inset:0;background:linear-gradient(#0008,transparent 22%,transparent 55%,#000d);pointer-events:none}
.igk-full .prog{position:absolute;left:12px;right:50px;top:16px;height:3px;border-radius:2px;background:#fff4}.igk-full .prog i{display:block;height:100%;background:var(--k-ac);border-radius:2px}
.igk-full .tt{position:absolute;left:14px;top:26px;font-size:12px;font-weight:800}
.igk-full .comp{position:absolute;left:14px;top:48px;background:var(--k-ac);color:var(--k-acfg);border-radius:99px;padding:1px 9px;font-size:11.5px;font-weight:800}
.igk-full .side{position:absolute;right:10px;bottom:110px;display:flex;flex-direction:column;gap:14px;align-items:center;font-size:11px;font-weight:700}
.igk-full .side span{display:flex;flex-direction:column;align-items:center}.igk-full .side i{font-style:normal;font-size:22px;line-height:1.1}
.igk-full .bot{position:absolute;left:14px;right:58px;bottom:18px}.igk-full .bot p{margin:4px 0;font-size:13px}.igk-full .snd{font-size:11.5px;opacity:.8}
.igk-scr{position:relative;aspect-ratio:16/9;overflow:hidden}
.igk-scr .lv{position:absolute;left:10px;top:10px;display:flex;gap:4px}.igk-scr .lv span{font-size:11px;font-weight:900;border-radius:4px;padding:1px 6px;background:#000a;color:#fff}.igk-scr .lv .r{background:var(--k-ac)}
.igk-scr .stars{position:absolute;right:10px;bottom:10px;background:#000a;border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:800;color:#ffd166}
.igk-ttl{padding:10px 14px 4px}.igk-ttl b{font-size:14px}.igk-ttl small{display:block;color:var(--k-sub);font-size:11.5px}
.igk-chat{padding:4px 14px 12px;display:flex;flex-direction:column;gap:6px;font-size:12.5px}.igk-chat b{margin-right:6px}
.igk-chat .dn{background:#ffd16622;border:1px solid #ffd16666;border-radius:8px;padding:4px 8px;color:#ffe2a0}.igk-chat .me b{color:var(--k-ac)}
.igk-mu{padding:2px 14px 14px;font-size:11.5px;color:var(--k-sub)}
.igk-stage{padding:18px 14px 6px;text-align:center}.igk-stage .rt{font-size:15px;font-weight:800;margin:6px 0 14px}.igk-stage .sub{font-size:11.5px;color:var(--k-sub)}
.igk-me{width:96px;height:96px;border-radius:50%;margin:0 auto 6px;overflow:hidden;box-shadow:0 0 0 8px #5f8b6e33,0 0 0 17px #5f8b6e18;background:#f3d9c8}.igk-me img{width:100%;height:100%;object-fit:cover}
.igk-stage .wave{display:flex;gap:2px;justify-content:center;align-items:center;height:18px;margin:10px 0 4px}.igk-stage .wave i{width:3px;background:var(--k-ac);border-radius:2px}
.igk-lis{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;padding:8px 18px}.igk-lis span{aspect-ratio:1;border-radius:50%}
.igk-said{margin:4px 14px 6px;font-size:12.5px;color:var(--k-sub);text-align:center}
.igk-hand{margin:5px 14px;background:var(--k-card);border:1px solid var(--k-line);border-radius:10px;padding:7px 9px;font-size:12.5px;display:flex;gap:6px}.igk-hand i{font-style:normal}
.igk-zoom{padding:46px 14px 6px;text-align:center}.igk-zoom .fr{display:inline-block;width:210px;height:210px;padding:8px;border:8px solid #8a6a4a;background:#fff}
.igk-zoom b{display:block;margin-top:12px;font-size:14px}.igk-zoom span{font-size:12px;color:var(--k-sub)}
.igk-notes{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px}
.igk-notes .note{width:calc(50% - 3px);background:#fff8c4;color:#333;border-radius:3px;padding:7px 8px;font-size:12px;box-shadow:0 2px 3px #0002;transform:rotate(-1.5deg)}
.igk-notes .note:nth-child(2n){background:#d9f2ff;transform:rotate(1.5deg)}.igk-notes .note b{display:block;font-size:11px;opacity:.7}
.igk-paper{margin:46px 14px 10px;background:var(--k-card);border:1px solid var(--k-line);padding:16px 16px 12px;box-shadow:0 2px 6px #0000000d;overflow:hidden}
.igk-paper .dt{font-size:11px;color:var(--k-sub)}.igk-paper h4{margin:4px 0 10px;font-size:17px}.igk-paper p{margin:0 0 8px;font-size:13px;line-height:1.7}
.igk-paper .pola{float:right;width:106px;height:auto;background:#fff;padding:4px 4px 16px;margin:0 0 6px 10px;box-shadow:0 2px 5px #0003;transform:rotate(3deg)}
.igk-paper .pola .igk-im{aspect-ratio:1;height:auto}.igk-paper .pola small{display:block;text-align:center;font-size:10px;margin-top:2px;color:#666}
.igk-paper .sign{text-align:right;font-size:13px;clear:both}
.igk-rep{margin:0 14px 6px;font-size:12.5px;border-left:3px solid #b3362b;padding:4px 9px;background:var(--k-card)}
.igk-intro{margin:auto 14px 14px;background:#fff;color:#111;border-radius:18px;padding:16px;box-shadow:0 -6px 20px #0006;font-family:-apple-system,system-ui,"Noto Sans KR",sans-serif;width:100%}
.igk-intro .h{font-size:17px;font-weight:900}.igk-intro .sub{font-size:12px;color:#666;margin-top:2px}
.igk-intro ol{margin:10px 0;padding-left:20px;font-size:13px}.igk-intro .g{font-size:12px;color:#1a7f37;margin-top:4px}.igk-intro .b{font-size:12px;color:#b3362b;margin-top:4px}
.igk-intro .k{font-size:12px;color:#555;background:#f3f3f0;border-radius:8px;padding:6px 8px;margin-top:8px}
.igk-intro button{display:block;width:100%;margin-top:10px;border:0;background:#111;color:#fff;border-radius:10px;padding:10px;font-weight:800;font-size:14px}`;
  document.head.appendChild(st);
}
// 시험 주소 #auto18-ig_post(_<주제>)(_<톤>)(_feed|_res|_old): 그 컨셉으로 피드 9칸을 채우고 첫 칸을 크게 연다.
// _feed 는 피드만 · _res 는 실제로 한 번 올려 '게시 완료' 알림 · _old 는 번호 없는 예전 칸(그 자리에서 채운다)
export function postDemo(ctx, topic, tone, mode) {
  X = ctx; const s = ctx.S, i = INS.ens(s), T = INS.TOPICS[topic] ? topic : "food", N = INS.TONES[tone] ? tone : "film";
  if (!i.cc) INS.setConcept(s, { topic: T, tone: N, fmt: "photo", face: "hand" }); i.cc.topic = T; i.cc.tone = N; i.f = Math.max(i.f, 3200);
  const kinds = mode === "reel" ? [["on", "photo", 40], ["on", "reels", 80], ["on", "photo", 50], ["on", "vlog", 55], ["on", "reels", 1500, 1], ["drift", "reels", 30], ["on", "photo", 60], ["on", "vlog", 70], ["on", "reels", 90]] // 12-10 _reel: 릴스·브이로그 칸 위주(같은 주제 릴스 5칸 ≤ 그림 6장이라 모두 릴스 첫 장면)
    : [["on", "photo", 40], ["on", "reels", 90], ["drift", "photo", 30], ["ad", "photo", 0], ["on", "photo", 55], ["off", "photo", 12], ["on", "vlog", 70], ["on", "photo", 1500, 1], ["on", "photo", 60]];
  i.feed = [];
  kinds.forEach(([k, fm, g, hit], j) => { i.posts = (i.posts || 0) + 1; const pal = INS.TONES[N].col; const it = { k, col: k === "ad" ? "#ffd166" : k === "off" ? "#4a90e2" : pal[j % pal.length], ic: k === "ad" ? "AD" : INS.TOPICS[T].ic, fmt: fm, g, hit: !!hit, t: s.t - (kinds.length - j) }; Object.assign(it, IGP.pick(s, i, k, fm) || {}); i.feed.unshift(it); });
  if (mode === "old") for (const f of i.feed) { delete f.p; delete f.c; delete f.tn; delete f.x; }
  if (mode === "me") { i.cc.face = "face"; const L = IGP.demoMe(s); [0, 2, 4, 6, 8].forEach((j, q) => { if (L[q]) { i.feed[j].me = L[q]; delete i.feed[j].x; } }); } // 12-11 내 사진 시험(_me)
  if (mode === "lv") { const id = IGP.demoLvId(); if (id) { Object.assign(i.feed[0], { x: "lover", lv: `${id}_date` }); Object.assign(i.feed[4], { x: "spouse", lv: `${id}_wed` }); } } // 12-10 연애 컷 글 시험
  { const pm = location.hash.match(/_plat(\d+)/); if (pm) { const P = i.pf || (INS.ens(s), i.pf); const n = +pm[1]; P.era = P.at = n; P.holdT = null; P.mvT = s.t; P.mvFT = s.t; P.mvF = [Math.round(i.f / 0.42), i.f]; P.newM = 2; P.seen = /_intro/.test(location.hash) ? -1 : n; } } // 12-10 플랫폼 화면 시험
  s.ap = Math.max(s.ap, 6); s.mgT = { ...(s.mgT || {}), insta: s.t };
  if (INS.rpgOn(s) && /-igwall/.test(location.hash)) { const R = i.rpg; R.n = Math.max(R.n || 0, 3); R.open = R.open ?? -1; R.p1 = R.p1 ?? -1; R.gxp[T] = 150; R.gxp.fit = 95; R.gxp.travel = 30; R.wl[T] = { n: 0, m: { b: 1 }, re: 0 }; } // 12-14 분야 RPG 묶음 2 시험 주소 -igrpg-igwall: 첫 게시물 뒤 · 그 주제 첫 벽 앞(공부 칸만 참)
  if (INS.rpgOn(s) && /-igtree/.test(location.hash) && i.rpg?.tr) { const R = i.rpg, Tr = R.tr; R.n = Math.max(R.n || 0, 3); R.open = R.open ?? -1; R.p1 = R.p1 ?? -1; R.pt = Math.max(R.pt || 0, 6); i.lv = Math.max(i.lv || 1, 3); R.gxp[T] = 400; R.wl[T] = { n: 2, m: {}, re: 0 }; Tr.c1 = { d: "info", t: s.t }; Tr.got = { b1: 1, b2: 1, b3: 1, i1: 1, i2: 1, i3: 1, c1: 1 }; Tr.sp = 7; if (/-igtree_c2/.test(location.hash)) { Tr.c2 = { t: s.t }; for (const id of ["i7", "i8", "i9", "c7"]) Tr.got[id] = 0.5; } Tr.tt = { [`f_${T}_0`]: s.t, t_two: s.t }; Tr.ts = `f_${T}_0`; trOpen = true; } // 12-15 묶음 5 시험 주소: -igtree(1차판) · -igtree_c2(플랫폼판·반쯤 찍힌 칸) · 칭호 띠
  if (INS.rpgOn(s) && /-iglate/.test(location.hash) && i.rpg?.lt) { const R = i.rpg, L = R.lt, B = T === "fit" ? "food" : "fit"; s.t = Math.max(s.t, 131); R.n = Math.max(R.n || 0, 3); R.open = R.open ?? -1; R.p1 = R.p1 ?? s.t - 130; L.t0 = s.t - 130; L.f0 = B; for (const f of [T, B]) { R.gxp[f] = 900; R.wl[f] = { n: 2, m: {}, re: 0 }; } i.rbT = -99; L.seen = 1;
    if (/-iglate_nf/.test(location.hash)) { const ka = `${T}.${Object.keys(INS.RPGD.FIELDS[T].tags)[0]}`, kb = `${B}.${Object.keys(INS.RPGD.FIELDS[B].tags)[0]}`; L.mx = { a: T, b: B, ka, kb, t: s.t - 14, n: 31 }; L.mn = 31; L.nf = { n: INS.RPGD.nfNames(ka, kb)[0], a: T, b: B, ka, kb, t: s.t - 8, cp: s.t - 2, cpN: 1 }; } } // 12-15 묶음 6 시험 주소: -iglate(분야 섞기 고르기) · -iglate_nf(섞는 중 · 신분야)
  if (INS.IG_PLAT_ON && /_adapt/.test(location.hash) && i.pf?.at >= 1) { INS.IPL.adStart(s, i.pf.at); if (/_adaptraw/.test(location.hash)) i.pf.newM = 0; if (/_adaptone/.test(location.hash)) { i.pf.ad.pr = 1; i.pf.ad.d.a = 1; } } // 12-19 시험 주소: _plat<n>_adapt(적응 과제) · _adaptraw(서툰 문법) · _adaptone(하나씩 한 상태) · _cand(후보 석 장 펼침)
  openInsta(ctx, "feed");
  if (INS.IG_PLAT_ON && /_made/.test(location.hash) && i.feed[0]) Object.assign(i.feed[0], { cl: "photo", cg: "igp_photo_life_1.webp" }); // 12-19 시험 주소 _made: 게시물 크게 보기의 '이 글을 만든 날' 그림
  if (INS.IG_PLAT_ON && /_mgf/.test(location.hash)) s.mgForce = 1; // 12-19 시험 주소 _mgf: 다음 올리기에 미니게임 제안(플랫폼별 게임 확인)
  if (INS.IG_PLAT_ON && /_cand/.test(location.hash)) { sheet = "post"; draw(); return; }
  if (mode === "res") { act("in_post", "on"); return; }
  if (mode !== "feed") { postI = 0; draw(); }
}
