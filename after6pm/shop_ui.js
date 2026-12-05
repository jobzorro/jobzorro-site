// After 6PM 상점 화면(12-03 온보딩 재설계, 시안 9번). 상품 목록은 bm.js(BM.slots)에 있고 이 파일은 그리기만 한다.
// - shopWin(ctx): 상점. 묶음(sec)별로 그린다. 결제·광고 모듈 전이라 QA 모드(#qa) 밖에서는 "준비 중"
// - apWin(ctx): 행동력 채우기(광고 +1 달 1번 · 에너지 드링크 +2 달 1개). 1회차 첫 3년(rankLock)에는 막는다
// 12-05 광고 1단계: 광고 자리(행동력 +1)는 ads.js rewarded() 로 받는다. 첫 3년 잠금은 bm.js rankLocked()(미니게임 건너뛰기권·만점 보장권·광고 다시 도전도)
// ctx = { S, esc, toast, openWin, closeWin, save, render, renderTitle, openBag, who }
// CSS 는 style.css 의 shop- 접두어 칸.
import * as BMX from "./bm.js";
import * as RD from "./engine/round.js";
import * as ADS from "./ads.js"; // 12-05 보상형 광고

const X = BMX.BM.slots;
// 1회차 첫 3년(순위 판)인가. 엔진(round.js)의 rankLock 을 그대로 쓴다
export const apLocked = (S) => !!S && typeof RD.rankLock === "function" && !!RD.rankLock(S);
export const LOCK_MSG = BMX.LOCK_MSG; // "1회차 첫 3년에는 쓸 수 없어요"
const keys = (sec) => Object.keys(X).filter((k) => X[k].sec === sec);

// 사기 단추 글자와 상태
function buyOf(k, S) {
  const x = X[k], qa = BMX.qaOn();
  if (x.sec === "round") return { t: x.where || "쓰는 곳에서", off: false, cls: "shop-out" };
  if (x.how === "ad") {
    if (x.rankLock && S && apLocked(S)) return { t: BMX.LOCK_BTN, off: true, cls: "shop-out" }; // 12-05 광고 다시 도전도
    if (k === "apAd" && S && S.bmApT === S.t) return { t: "이번 달 씀", off: true, cls: "shop-out" };
    return { t: ADS.btnText(k), off: false, cls: "shop-out" };
  }
  if ((x.how === "own" || x.how === "pack") && x.max && BMX.owned(k) >= x.max) return { t: x.max === 1 ? (x.how === "pack" ? "받았어요" : "갖고 있어요") : `${BMX.owned(k)}/${x.max} 가득`, off: true, cls: "shop-out" };
  if (x.soon && !qa) return { t: `${BMX.priceText(k)} · 준비 중`, off: true, cls: "shop-out" };
  return { t: BMX.priceText(k) + (qa ? "" : " · 준비 중"), off: false, cls: "shop-out" };
}
function have(k) {
  const x = X[k];
  if (x.how === "item") { const n = BMX.invOf(k); return n ? `<span class="shop-have">가진 것 ${n}</span>` : ""; }
  if (x.how === "own" && x.max > 1 && BMX.owned(k)) return `<span class="shop-have">${BMX.owned(k)}/${x.max}</span>`;
  return "";
}
function big(k, tone, pill, S, esc) {
  const x = X[k], b = buyOf(k, S);
  return `<div class="shop-sk shop-${tone}"><h4><span>${esc(x.n)}</span>${pill ? `<span class="shop-pill${tone === "grn" ? " shop-pill-gr" : ""}">${esc(pill)}</span>` : ""}</h4>
    <ul>${(x.li || [x.d]).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    <button class="shop-buy shop-${tone}" data-shop="${k}" ${b.off ? "disabled" : ""}>${k === "noAds" && !b.off ? `${esc(BMX.priceText(k))} <small>${esc(x.per2 || "")}${BMX.qaOn() ? "" : " · 준비 중"}</small>` : esc(b.t)}</button></div>`;
}
function mini(k, S, esc) {
  const x = X[k], b = buyOf(k, S), lockAp = x.rankLock && S && apLocked(S);
  return `<div class="shop-sk shop-plain shop-m${x.soon && !BMX.qaOn() ? " shop-soon" : ""}">${x.tag ? `<span class="shop-tag">${esc(x.tag)}</span>` : ""}<span class="shop-em">${x.em || "🛍️"}</span><b>${esc(x.n)}</b>${have(k)}<small>${esc(x.d)}</small>${x.rankLock ? `<small class="${lockAp ? "shop-lock" : ""}">${lockAp ? LOCK_MSG : "1회차 첫 3년 제외"}</small>` : ""}
    <button class="shop-buy shop-out" data-shop="${k}" ${b.off ? "disabled" : ""}>${esc(b.t)}</button></div>`;
}

export function shopWin(ctx) {
  const { S, esc, openWin, closeWin, toast } = ctx, qa = BMX.qaOn();
  const sec = (t, body) => `<div class="shop-sec">${t}</div>${body}`;
  const grid = (ks) => `<div class="shop-mini">${ks.map((k) => mini(k, S, esc)).join("")}</div>`;
  const loggedIn = !!(ctx.who && ctx.who());
  openWin(`<div class="shop"><div class="shop-hd"><b>🛍️ 상점</b><button class="x" data-close aria-label="닫기">✕</button></div>
    <div class="shop-note">${qa ? "QA 모드예요. 누르면 결제 없이 바로 적용돼요(광고는 가짜 광고)." : ADS.ready() ? "광고 보고 받기는 열려 있어요. 결제는 연결되면 열려요." : "결제·광고가 연결되면 열려요. 지금은 무엇을 팔 예정인지만 보여 드려요."}</div>
    ${sec("한 번 사면 계속", big("noAds", "gold", "추천", S, esc) + grid(keys("own")))}
    ${sec("시작 꾸러미", big("starter", "grn", "한 번만", S, esc))}
    ${sec("내 방 꾸미기", grid(keys("deco")))}
    ${sec("쓰는 아이템", grid(keys("use")))}
    ${sec("광고 보고 받기", grid(keys("ad")))}
    ${sec("회차 보상", `<div class="shop-fine" style="margin:0 4px 6px">상점에서 미리 사지 않고, 쓰는 자리에서 골라요.</div>` + grid(keys("round")))}
    <div class="shop-foot">게임 속 돈(원)은 팔지 않습니다. <b>순위는 실력으로만.</b> 1회차 첫 3년(순위에 들어가는 판)에는 행동력 아이템·미니게임 건너뛰기권·만점 보장권·광고 다시 도전을 쓸 수 없어요. 다시 살기권은 팔지 않아요.${loggedIn ? "" : " <b>로그인하지 않으면 앱을 지울 때 산 것도 사라질 수 있어요.</b>"}</div>
    <button class="shop-close" data-shoplogin>${loggedIn ? "닫기" : "👤 로그인해서 지키기"}</button>
    <div class="shop-links"><button data-shopx="restore">구매 복원</button><button data-shopx="terms">이용약관</button><a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a></div></div>`, (w) => {
    w.querySelectorAll("[data-shop]").forEach((b) => b.onclick = async () => {
      const k = b.dataset.shop, x = X[k];
      if (x.sec === "round") return toast([], `${x.n}: ${x.where}${x.where?.endsWith("에서") ? " 살 수 있어요" : ""}`);
      if (k === "apAd") { if (!S) return toast([], "게임 안에서 행동력 막대의 + 로 받아요"); return apWin(ctx); }
      if (k === "mgRetry") return toast([], `${x.n}: ${x.where}`);
      if (k === "freePack") { if (!S || !ctx.openBag) return toast([], "게임 안 가방 → 카드팩에서 받아요"); closeWin(); return ctx.openBag(); }
      const pr = await BMX.pay(k, { stock: x.how === "item" }); toast([], pr.msg);
      if (pr.ok) { if (k === "saveSlot" && !S) ctx.renderTitle?.(); const y = w.querySelector(".win")?.scrollTop || 0; shopWin(ctx); const nw = w.querySelector(".win"); if (nw) nw.scrollTop = y; } // 다시 그려도 보던 자리 그대로
    });
    w.querySelector("[data-shoplogin]").onclick = () => { if (loggedIn) return closeWin(); loginWin(ctx); };
    w.querySelectorAll("[data-shopx]").forEach((b) => b.onclick = () => toast([], b.dataset.shopx === "restore" ? "구매 복원은 결제가 연결되면 열려요" : "이용약관은 출시 전에 올려요"));
  });
}
// 로그인 안내(게임 안에 로그인 화면은 없다. 사이트 로그인을 그대로 쓴다)
export function loginWin(ctx) {
  const { openWin } = ctx, u = ctx.who && ctx.who();
  openWin(`<h2>로그인 · 저장 지키기 <button class="x" data-close>✕</button></h2>
    <div class="small" style="line-height:1.7">${u ? `지금 계정으로 저장하고 있어요. 기기를 바꿔도 이어 할 수 있어요.` : `로그인하지 않으면 인생과 산 것이 <b>이 기기에만</b> 남아요.<br>· 게임이 있는 사이트에 로그인한 뒤 다시 열면 계정에 저장돼요.<br>· 지금 인생은 설정 → <b>인생 코드 복사</b>로 옮길 수 있어요.`}</div>
    <button class="btn gold" style="width:100%;margin-top:12px" data-close>알겠어요</button>`, null, false, true);
}

// 행동력 채우기: 광고 +1(달 1번) · 에너지 드링크 +2(달 1개). 1회차 첫 3년에는 둘 다 막는다
export function apWin(ctx) {
  const { S, esc, openWin, closeWin, toast, save, render } = ctx; if (!S) return;
  const lock = apLocked(S), adUsed = S.bmApT === S.t, itUsed = S.bmItT === S.t;
  const left = Math.max(0, 36 - (S.t ?? 0));
  const body = lock
    ? `<div class="shop-lockbox"><b>🔒 ${LOCK_MSG}</b><span>1회차 첫 3년은 다른 플레이어와 순위를 겨루는 판이라 행동력 아이템을 막아 둬요. 순위는 실력으로만! 3년 결산 뒤(앞으로 ${left}달)에는 쓸 수 있어요.</span></div>`
    : `<div class="col" style="gap:8px;margin-top:12px"><button class="btn gold" data-bma="apAd" ${adUsed ? "disabled" : ""}>${BMX.owned("noAds") ? "바로" : "광고 보고"} 행동력 +1 ${adUsed ? "(이번 달에 씀)" : "(달 1번)"}${!adUsed && !ADS.can("apAd") ? " · 준비 중" : ""}</button><button class="btn" data-bma="apItem" ${itUsed ? "disabled" : ""}>${esc(BMX.label("apItem"))} · 행동력 +2 ${itUsed ? "(이번 달에 씀)" : "(달 1개)"}</button></div>
      <div class="tiny muted" style="margin-top:8px">${BMX.invOf("apItem") ? "사 둔 에너지 드링크부터 꺼내 써요." : BMX.qaOn() ? "QA 모드예요. 광고는 가짜 광고, 에너지 드링크는 바로 통과해요." : ADS.ready() || BMX.owned("noAds") ? "광고는 끝까지 보면 +1. 에너지 드링크는 결제가 연결되면 열려요." : "광고와 결제가 연결되면 열려요. 지금은 준비 중이에요."}</div>`;
  openWin(`<h2>행동력 채우기 <button class="x" data-close>✕</button></h2><div class="small muted">이번 달에 할 일이 남았는데 행동력이 모자랄 때 써요. 지금 ${S.ap}/${S.apMax}.</div>${body}`, (w) => w.querySelectorAll("[data-bma]").forEach((b) => b.onclick = async () => {
    const k = b.dataset.bma; if (apLocked(S)) return toast([], LOCK_MSG);
    if (k === "apAd" && S.bmApT === S.t) return; if (k === "apItem" && S.bmItT === S.t) return toast([], "에너지 드링크는 한 달에 1개까지예요");
    const pr = k === "apAd" ? await ADS.rewarded("apAd") : await BMX.pay(k, { S }); if (!pr.ok) return pr.msg && toast([], pr.msg); // 12-05 광고는 ads.js
    if (k === "apAd" && S.bmApT === S.t) return; // 광고를 보는 사이 두 번 눌린 경우
    const n = X[k].ap; S.ap += n; if (k === "apAd") S.bmApT = S.t; else S.bmItT = S.t; S.bmApN = (S.bmApN || 0) + n;
    closeWin(); toast([`행동력 +${n}`], pr.msg); save(); render();
  }), false, true);
}
