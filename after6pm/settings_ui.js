// After 6PM 설정 창(12-03 온보딩 재설계, 시안 8번). 다섯 묶음: 내 인생 / 소식·도움 / 화면·소리 / 게임 도움 / 계정 + 픽션·투자 조언 아님 고지 + 버전.
// - settingsWin(ctx, slots): 시작 화면(slots 있음, S 없음)과 게임 안(S 있음) 둘 다에서 연다
// - askNextOn(): "다음 달" 한 번 더 묻기(행동력이 남았을 때만 묻는다. ui.js endMonthFlow 가 읽는다)
// - storyAutoOn(): 이야기 자동 넘김(story_ui.js 가 localStorage a6_story_auto 를 직접 읽어도 된다)
// - bindSettings(getCtx): ui.js 가 한 번 부른다. 오류 신고 모드의 🐞 단추가 창을 열 때 쓴다
// 이 기기에만 저장하는 값(localStorage): a6_next_ask("0"=끔, 기본 켬) · a6_story_auto("1"=켬) · a6_bug_mode("1"=켬) · a6_love_num("1"=켬, 12-02부터)
//   소리·진동·큰 글씨·음악은 예전처럼 fx.js 의 after6pm_set. 투잡 코치는 저장(S.sj.coachOff)
// ctx = { S, SLOT, FX, BGM, ST, E, esc, toast, openWin, closeWin, save, render, renderTitle, shop, newLife, toSlots, startWizard, loadCode, lvtOn, loveNum, version, round, coName }
import * as RD from "./engine/round.js";
import * as ST from "./store.js";

const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
export const askNextOn = () => LS("a6_next_ask") !== "0";
export const storyAutoOn = () => LS("a6_story_auto") === "1";
export const bugOn = () => LS("a6_bug_mode") === "1";
const isAndroid = () => { try { return /android/i.test(navigator.userAgent || "") && typeof navigator.vibrate === "function"; } catch (e) { return false; } };
const B64 = { en: (s) => btoa(unescape(encodeURIComponent(s))), de: (s) => decodeURIComponent(escape(atob(s.replace(/\s+/g, "")))) };

// 다시 살기(계정당 1회) 썼나: 엔진 쪽 확인 함수가 있으면 그것, 없으면 기기 기록(a6_restart_used)
function restartUsed(cb) {
  let v = null;
  try { const f = typeof RD.restartUsed === "function" ? RD.restartUsed : typeof ST.restartUsed === "function" ? ST.restartUsed : null; if (f) v = f(); } catch (e) { v = null; }
  if (v && typeof v.then === "function") { v.then((x) => cb(!!x)).catch(() => {}); return LS("a6_restart_used") === "1"; }
  return v == null ? LS("a6_restart_used") === "1" : !!v;
}

let getCtx = null;
export function bindSettings(fn) { getCtx = fn; bugMount(); }

// 줄 하나: 아이콘 · 제목(+작은 설명) · 오른쪽(값·스위치·›)
const row = (ic, t, small, right, attr = "", cls = "") => `<button class="st-row${cls ? " " + cls : ""}" ${attr}><span class="st-ic">${ic}</span><span class="st-t"><b>${t}</b>${small ? `<small>${small}</small>` : ""}</span>${right}</button>`;
const tg = (on) => `<span class="st-tg${on ? " st-on" : ""}" aria-hidden="true"></span>`;
const chev = `<span class="st-chev">›</span>`;
const pill = (t, cls = "") => `<span class="st-pill${cls ? " st-pill-" + cls : ""}">${t}</span>`;

export function settingsWin(ctx, slots) {
  const { S, FX, BGM, esc, toast, openWin, closeWin } = ctx, g = FX.get();
  const empty = slots?.find((x) => x.empty), used = slots ? slots.filter((x) => !x.empty).length : 0, allow = ST.allowed();
  const rsUsed = restartUsed((x) => { const el = document.querySelector("[data-st-rs]"); if (el) el.outerHTML = rsRow(x); });
  const rsRow = (u) => `<span data-st-rs style="display:contents">${row("🔁", "다시 살기", u ? "3년 결산 때 한 번 · 이미 썼어요" : "3년 결산 때 한 번 · 아직 안 씀", u ? pill("씀", "dim") : pill("1회", "gr"), 'data-st="restart"')}</span>`;
  const meta = S ? `${S.year}년 ${S.cal}월 · ${S.co?.quit || S.co?.fired ? "회사 밖" : `${esc(ctx.coName || "")} ${Math.max(1, Math.floor(S.co?.years || 1))}년 차`} · ${ctx.round || 1}회차` : `시작 화면 · 저장 칸 ${used}/${allow}칸 사용`;
  const vib = isAndroid();
  const html = `<div class="st"><div class="st-hd"><b>⚙︎ 설정</b><button class="x" data-close aria-label="닫기">✕</button></div>
    <div class="st-meta">${meta}</div>
    <div class="st-sec">내 인생</div><div class="st-grp">
      ${row("🗂️", "저장 칸", S ? `${ctx.SLOT}번 칸 · 자동 저장${ST.isServer() ? "(계정)" : "(이 기기)"} · ${allow}칸까지` : `자동 저장 · ${used}/${allow}칸 사용`, chev, 'data-st="slots"')}
      ${row("🌅", "새 인생 시작", S ? "이 칸의 인생을 지우고 새로" : empty ? `${empty.slot}번 칸에서 시작` : "빈 칸이 없어요", chev, 'data-st="newlife"')}
      ${rsRow(rsUsed)}
      ${row("🛍️", "상점", "", (ctx.owned?.("noAds") ? pill("광고 없애기") : ctx.qa ? pill("QA", "p") : "") + chev, 'data-st="shop"')}
    </div>
    <div class="st-sec">소식 · 도움</div><div class="st-grp">
      ${row("📣", "업데이트 소식", `${esc(ctx.version || "")} · 바뀐 것 모아 보기`, pill("준비 중", "dim"), 'data-st="news"')}
      ${row("📘", "투잡 도감", "투잡을 한눈에 견주어 보기", pill("준비 중", "dim"), 'data-st="guide"')}
      ${row("🎬", "이야기 다시 보기", "시작 스토리 · 본가 이벤트 · 연금", chev, 'data-st="story"')}
      ${ctx.guideAgain ? row("🧭", "안내 다시 보기", "화면 안내 · 살아남는 규칙", chev, 'data-st="guide2"') : ""}
      ${row("🐞", "오류 신고 모드", "켜면 화면 구석에 🐞 단추", tg(bugOn()), 'data-st="bug"')}
      ${row("✉️", "오류·건의 보내기", "내용을 적으면 버전·날짜와 함께 복사해 드려요", chev, 'data-st="report"')}
    </div>
    <div class="st-sec">화면 · 소리</div><div class="st-grp">
      ${row("🔊", "효과음", "누를 때·돈 들어올 때 짧은 소리", tg(g.sound), 'data-st="sound"')}
      ${row("🎵", "배경 음악", "화면에 맞춰 잔잔한 음악. 처음 들을 때 곡을 받아요", tg(g.music), 'data-st="music"')}
      <label class="st-vol${g.music ? "" : " st-off"}"><input type="range" min="0" max="100" step="5" value="${Math.round(BGM.volume() * 100)}" data-st-vol aria-label="음악 크기"><span data-st-volv>${Math.round(BGM.volume() * 100)}</span></label>
      ${row("📳", "진동", vib ? "안드로이드만" : "안드로이드 폰에서만 울려요 · 이 기기는 해당 없음", tg(g.vib), 'data-st="vib"')}
      ${row("🔠", "큰 글씨", "화면 전체를 조금 크게", tg(g.big), 'data-st="big"')}
    </div>
    <div class="st-sec">게임 도움</div><div class="st-grp">
      ${row("✋", "\"다음 달\" 한 번 더 묻기", "행동력이 남았을 때만 물어요", tg(askNextOn()), 'data-st="asknext"')}
      ${S ? row("🧭", "투잡 코치", "초반 고생 구간의 코치 한마디·할 일 안내", tg(!S.sj?.coachOff), 'data-st="coach"') : ""}
      ${ctx.lvtOn ? row("💗", "연애 숫자 보기", "끄면 연인 전엔 마음 신호로만, 연인 뒤엔 흐린 막대로", tg(ctx.loveNum()), 'data-st="lovenum"') : ""}
      ${row("⏩", "이야기 자동 넘김", "이야기 장면을 3초마다 넘겨요", tg(storyAutoOn()), 'data-st="storyauto"')}
      ${ctx.mainActs ? row("🧩", "메인 행동 설정", "메인 1~7 · 기타 1~3 순서와 켜고 끄기", (ctx.mainActs.get() ? pill("내 설정", "gr") : pill("자동", "dim")) + chev, 'data-st="mainacts"') : ""}
      ${row("📊", "홈 능력치 간략히", "육각형을 작은 아이콘으로 접어 홈을 한 화면에", tg(LS("a6_stat_mini") === "1"), 'data-st="statmini"')}
    </div>
    <div class="st-sec">계정</div><div class="st-grp">
      ${(() => { const u = ST.who(); return row("👤", "로그인 · 저장 지키기", u ? `로그인됨${u.nick ? " · " + esc(u.nick) : ""} · 기기를 바꿔도 이어 해요` : `<span class="st-g">로그인하면 기기를 바꿔도 이어 해요</span>`, chev, 'data-st="login"'); })()}
      ${S ? row("📋", "인생 코드 복사", "로그인 없이 백업 · 앱을 지우기 전에", chev, 'data-st="bkcopy"') : row("📥", "인생 코드로 불러오기", empty ? `${empty.slot}번 칸으로 불러와요` : "불러오려면 빈 칸이 하나 있어야 해요", chev, 'data-st="bkload"')}
    </div>
    <div class="st-foot">현실을 바탕으로 만든 <b>픽션 게임</b>입니다. 나오는 회사·상표는 이름을 바꿨고, 시세·수익은 게임 안에서만 쓰이며 <b>투자 조언이 아닙니다</b>. 게임 속 돈은 현금으로 바꿀 수 없습니다.<br>After 6PM <b>${esc(ctx.version || "")}</b> · <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a> · <span data-st="terms" role="button" tabindex="0">이용약관</span></div>
    <button class="st-close" data-close>닫기</button></div>`;
  openWin(html, (w) => {
    const flip = (b, on) => b.querySelector(".st-tg")?.classList.toggle("st-on", !!on);
    const vol = w.querySelector("[data-st-vol]"); if (vol) vol.oninput = () => { BGM.setVolume(vol.value / 100); w.querySelector("[data-st-volv]").textContent = vol.value; };
    w.querySelectorAll("[data-st]").forEach((b) => b.onclick = async (e) => {
      const k = b.dataset.st;
      if (k === "sound" || k === "vib" || k === "big") { FX.put(k, !FX.get()[k]); flip(b, FX.get()[k]); if (FX.get()[k]) FX.play("ok"); return; }
      if (k === "music") { BGM.setOn(!FX.get().music); const on = FX.get().music; flip(b, on); w.querySelector(".st-vol")?.classList.toggle("st-off", !on); if (on) FX.play("ok"); return; }
      if (k === "asknext") { const on = !askNextOn(); LS("a6_next_ask", on ? null : "0"); flip(b, on); FX.play("ok"); return; }
      if (k === "statmini") { const on = LS("a6_stat_mini") !== "1"; LS("a6_stat_mini", on ? "1" : null); flip(b, on); FX.play("ok"); if (S) ctx.render(); return; } // 12-04 한 화면: 홈 능력치 육각형 접기(이 기기에만 저장, 홈의 '간략히' 단추와 같은 값)
      if (k === "storyauto") { const on = !storyAutoOn(); LS("a6_story_auto", on ? "1" : null); flip(b, on); FX.play("ok"); return; }
      if (k === "bug") { const on = !bugOn(); LS("a6_bug_mode", on ? "1" : null); flip(b, on); bugMount(); toast([], on ? "오류 신고 모드: 화면 왼쪽 아래 🐞 단추를 누르면 적을 수 있어요" : "오류 신고 모드를 껐어요"); return; }
      if (k === "coach" && S) { S.sj.coachOff = !S.sj.coachOff; flip(b, !S.sj.coachOff); ctx.save(); ctx.render(); return; }
      if (k === "lovenum") { const on = !ctx.loveNum(); LS("a6_love_num", on ? "1" : null); flip(b, on); FX.play("ok"); if (S) ctx.render(); return; } // 12-02 연애 숫자 보기(화면만, 엔진은 안 읽는다)
      if (k === "slots") { if (S) return ctx.toSlots(); closeWin(); return toast([], "시작 화면의 칸을 눌러 이어 하거나 새로 시작해요"); }
      if (k === "newlife") { if (S) return ctx.newLife(); if (empty) { closeWin(); return ctx.startWizard(empty.slot); } return toast([], "빈 칸이 없어요. 칸 하나를 지우거나 상점에서 저장 칸을 늘려요"); }
      if (k === "restart") return toast([], restartUsed(() => {}) ? "다시 살기는 계정당 한 번이에요. 이미 썼어요. 이어 가기는 늘 돼요" : "1회차 3년 결산 갈림길에서 '돌아간다'를 고르면 써요. 계정당 한 번");
      if (k === "shop") return ctx.shop();
      if (k === "news") return toast([], `업데이트 소식 화면은 준비 중이에요 · 지금 ${ctx.version || ""}`);
      if (k === "guide") return toast([], "투잡 도감은 준비 중이에요");
      if (k === "guide2" && ctx.guideAgain) return ctx.guideAgain(); // 12-17
      if (k === "story") {
        let M = null; try { M = await import("./story_ui.js"); } catch (err) { M = null; }
        if (!M || typeof M.storyReplayMenu !== "function") return toast([], "이야기 다시 보기는 준비 중이에요");
        closeWin(); try { return M.storyReplayMenu(); } catch (err) { return toast([], "이야기 다시 보기는 준비 중이에요"); }
      }
      if (k === "report") return reportWin(ctx);
      if (k === "mainacts" && ctx.mainActs) return mainActsWin(ctx);
      if (k === "login") return ctx.login();
      if (k === "terms") return toast([], "이용약관은 출시 전에 올려요");
      if (k === "bkcopy" && S) return copyCode(ctx, b);
      if (k === "bkload") { if (!empty) return toast([], "불러오려면 빈 칸이 하나 있어야 해요. 칸 하나를 지워 주세요"); return loadWin(ctx, empty); }
    });
  });
}

// 12-13 대표 "설정 편집에서 메인에 넣을 수 있는 할 일들 설정, 기타엔 세 개까지" → "우리가 주는 걸 기본으로 놔두고, 하나 끄고 하나 켤 수 있게, 순서도 메인 1 2 3…·기타 1 2 3"
//   창은 지금 설정(없으면 기본 배치 MA.def)에서 시작한다. 줄마다 ▲▼(순서) · 끄기, 아래 '꺼 둔 행동'에서 메인·기타로 켠다. 이 기기에 저장(ui.js mainCfg)
//   그 달에 할 수 없는 행동(회사 밖의 동료 점심 등)은 빠지고, 빈 칸은 남은 행동으로 자동으로 채운다
function mainActsWin(ctx) {
  const MA = ctx.mainActs, K = Object.fromEntries(MA.keys.map((x) => [x[0], x])), c0 = MA.get() || (MA.def ? MA.def() : { m: [], x: [] }), st = { m: c0.m.filter((k) => K[k]), x: c0.x.filter((k) => K[k]) }, esc = ctx.esc;
  const nm = (k) => `<span class="ma-t"><b>${esc(K[k][1])}</b>${K[k][2] ? `<small>${esc(K[k][2])}</small>` : ""}</span>`;
  const rowOn = (g, k, i, n) => `<div class="ma-r"><em class="ma-n">${g === "m" ? "메인" : "기타"} ${i + 1}</em>${nm(k)}<button class="btn sm" data-mv="${g}:${i}:-1" ${i ? "" : "disabled"}>▲</button><button class="btn sm" data-mv="${g}:${i}:1" ${i < n - 1 ? "" : "disabled"}>▼</button><button class="btn sm" data-off="${g}:${k}">끄기</button></div>`;
  const off = () => MA.keys.map((x) => x[0]).filter((k) => !st.m.includes(k) && !st.x.includes(k));
  const body = () => `<div class="tiny muted" style="margin-bottom:8px">홈 바로 하기는 <b>메인 7칸 + 기타 1칸</b>이에요. 기타를 누르면 3개까지 나와요. ▲▼로 순서를 바꾸고, 끄고 켤 수 있어요.</div>
    <div class="ma-h">메인 ${st.m.length}/7</div><div class="ma-l">${st.m.map((k, i) => rowOn("m", k, i, st.m.length)).join("") || '<div class="tiny muted">비어 있어요</div>'}</div>
    <div class="ma-h">기타 ${st.x.length}/3</div><div class="ma-l">${st.x.map((k, i) => rowOn("x", k, i, st.x.length)).join("") || '<div class="tiny muted">비어 있어요</div>'}</div>
    <div class="ma-h">꺼 둔 행동</div><div class="ma-l">${off().map((k) => `<div class="ma-r off">${nm(k)}<button class="btn sm" data-on="m:${k}" ${st.m.length >= 7 ? "disabled" : ""}>메인에</button><button class="btn sm" data-on="x:${k}" ${st.x.length >= 3 ? "disabled" : ""}>기타에</button></div>`).join("") || '<div class="tiny muted">모두 켜져 있어요</div>'}</div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" style="flex:1" data-ma-reset>기본으로 되돌리기</button><button class="btn gold" style="flex:1" data-ma-save>저장</button></div>`;
  ctx.openWin(`<h2>메인 행동 설정 <button class="x" data-close>✕</button></h2><style>.ma-h{font-weight:800;font-size:13px;margin:10px 0 2px}.ma-r{display:flex;align-items:center;gap:5px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)}.ma-r.off{opacity:.8}.ma-n{font-style:normal;font-size:11px;font-weight:800;min-width:38px;color:var(--gold,#f5c451)}.ma-t{flex:1;min-width:0}.ma-t small{display:block;opacity:.65;font-size:11px}.ma-r .btn{min-width:38px;padding-left:6px;padding-right:6px}</style><div data-ma-body>${body()}</div>`, (w) => {
    const draw = () => { w.querySelector("[data-ma-body]").innerHTML = body(); bind(); };
    const bind = () => {
      w.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { const [g, i0, d] = b.dataset.mv.split(":"), L = st[g], i = +i0, j = i + +d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; draw(); });
      w.querySelectorAll("[data-off]").forEach((b) => b.onclick = () => { const [g, k] = b.dataset.off.split(":"); st[g] = st[g].filter((x) => x !== k); draw(); });
      w.querySelectorAll("[data-on]").forEach((b) => b.onclick = () => { const [g, k] = b.dataset.on.split(":"), max = g === "m" ? 7 : 3; if (st[g].length >= max) return ctx.toast([], g === "m" ? "메인은 7칸까지예요. 하나를 먼저 꺼요" : "기타는 3개까지예요. 하나를 먼저 꺼요"); st[g].push(k); draw(); });
      w.querySelector("[data-ma-reset]").onclick = () => { MA.set(null); ctx.toast([], "기본 배치로 되돌렸어요"); ctx.closeWin(); ctx.render(); };
      w.querySelector("[data-ma-save]").onclick = () => { MA.set(st.m.length || st.x.length ? st : null); ctx.toast([], "메인 행동을 저장했어요"); ctx.closeWin(); ctx.render(); };
    };
    bind();
  }, false, true);
}

async function copyCode(ctx, anchor) {
  const code = B64.en(ctx.E.save(ctx.S));
  try { await navigator.clipboard.writeText(code); ctx.toast([], "인생 코드를 복사했어요. 메모장 같은 곳에 붙여 두세요"); }
  catch (e) { const ta = document.createElement("textarea"); ta.value = code; ta.rows = 3; ta.className = "st-code"; anchor.after(ta); ta.select(); ctx.toast([], "길게 눌러 복사해 주세요"); }
}
function loadWin(ctx, empty) {
  ctx.openWin(`<h2>인생 코드로 불러오기 <button class="x" data-close>✕</button></h2><div class="tiny muted">로그인하지 않으면 이 기기에만 저장돼요. 다른 기기에서 복사해 둔 인생 코드를 붙여 넣으면 <b>${empty.slot}번 칸</b>으로 불러와요.</div>
    <textarea class="st-code" data-bkin rows="4" placeholder="인생 코드를 붙여 넣으세요"></textarea><button class="btn gold" style="width:100%;margin-top:8px" data-bkgo>${empty.slot}번 칸으로 불러오기</button>`, (w) => {
    w.querySelector("[data-bkgo]").onclick = () => {
      let s = null; try { s = ctx.E.load(B64.de(w.querySelector("[data-bkin]").value.trim())); } catch (e) { s = null; }
      if (!s || !s.me) return ctx.toast([], "코드가 맞지 않아요. 처음부터 끝까지 다 붙여 넣었는지 확인해 주세요");
      ctx.loadCode(empty.slot, s);
    };
  }, false, true);
}

// 오류·건의: 서버로 보내는 곳이 아직 없어서, 적은 내용에 버전·게임 날짜·화면을 붙여 복사해 준다(개인정보는 넣지 않는다)
function reportWin(ctx) {
  const S = ctx.S, where = S ? `${S.year}년 ${S.cal}월(t=${S.t}) · ${ctx.page || "홈"} · ${ctx.round || 1}회차` : "시작 화면";
  ctx.openWin(`<h2>오류·건의 보내기 <button class="x" data-close>✕</button></h2><div class="tiny muted">무엇을 하다가 어떻게 됐는지 적어 주세요. 버전과 게임 날짜를 붙여 복사해 드려요. 복사한 글을 알려 주신 곳(문의 창구)에 붙여 보내 주세요. 이름·연락처는 적지 않아도 돼요.</div>
    <textarea class="st-code" data-rp rows="5" placeholder="예) 상점에서 저장 칸을 샀는데 칸이 안 늘었어요"></textarea>
    <div class="tiny muted" style="margin-top:4px">붙는 정보: After 6PM ${ctx.esc(ctx.version || "")} · ${ctx.esc(where)}</div>
    <button class="btn gold" style="width:100%;margin-top:8px" data-rpgo>복사하기</button>`, (w) => {
    w.querySelector("[data-rpgo]").onclick = async () => {
      const t = w.querySelector("[data-rp]").value.trim(); if (!t) return ctx.toast([], "내용을 먼저 적어 주세요");
      const txt = `[After 6PM ${ctx.version || ""} · ${where}]\n${t}`;
      try { await navigator.clipboard.writeText(txt); ctx.toast([], "복사했어요. 문의 창구에 붙여 보내 주세요"); ctx.closeWin(); }
      catch (e) { const ta = w.querySelector("[data-rp]"); ta.value = txt; ta.select(); ctx.toast([], "길게 눌러 복사해 주세요"); }
    };
  }, false, true);
}

// 오류 신고 모드: 켜져 있으면 화면 왼쪽 아래에 🐞 단추
function bugMount() {
  if (typeof document === "undefined" || !document.body) return;
  let b = document.getElementById("st-bug");
  if (!bugOn()) { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement("button"); b.id = "st-bug"; b.className = "st-bug"; b.type = "button"; b.textContent = "🐞"; b.setAttribute("aria-label", "오류 신고");
  b.onclick = () => { const c = getCtx && getCtx(); if (c) reportWin(c); };
  document.body.appendChild(b);
}
