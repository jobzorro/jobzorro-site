// After 6PM 광고(12-05 결제·광고 1단계, 대표 승인 "추천대로"). 보상형 광고만 쓴다(전면 광고 없음).
// AdSense H5 게임 광고(Ad Placement API)의 adBreak({ type: "reward" })를 감싼 rewarded(slot) 하나를 내보낸다.
//
// ★ 광고 켜는 자리(대표): AdSense 가입 → 사이트 승인 → H5 게임 광고 승인을 받은 뒤,
//   바로 아래 ADS_CLIENT 에 게시자 ID("ca-pub-" 로 시작하는 글자) 한 줄만 넣는다. 예: export const ADS_CLIENT = "ca-pub-0000000000000000";
//   비어 있으면 광고 스크립트를 아예 불러오지 않고 지금처럼 동작한다.
export const ADS_CLIENT = "";
//
// rewarded(slot) → Promise<{ ok, msg, via }>. ok 가 true 면 보상을 준다. via: noAds · test · ad · free · none
//  1) 광고 없애기를 샀으면 광고 없이 바로 보상(via "noAds")
//  2) 시험 모드(#qa)면 가짜 광고(2.5초 막대) 뒤 보상(via "test"). 시험 모드에서는 실제 광고를 부르지 않는다(자기 광고 보기는 AdSense 정책 위반).
//     ID를 넣은 뒤 실제 광고 화면을 시험하려면 주소 끝에 #adtest 를 붙인다(구글 시험 광고 data-adbreak-test="on" 으로 뜬다)
//  3) ADS_CLIENT 가 있으면 실제 보상형 광고. 끝까지 보면 보상(via "ad"). 광고 없음(noAdPreloaded 등)·실패·시간 초과는 '준비 중'
//  4) ADS_CLIENT 가 없으면 FREE_NOAD 에 든 자리는 지금처럼 '광고 자리' 막대 뒤 보상(via "free"), 나머지는 '준비 중'(via "none")
// 자리별 제한(하루·해마다·달 1번)과 1회차 첫 3년 잠금은 부르는 쪽(cards_ui.js · ui.js · shop_ui.js)이 그대로 지킨다.
import * as BMX from "./bm.js";
import { duck } from "./bgm.js";

// 광고 자리: 이름(보여 줄 글)·보상 한 줄. 키는 bm.js BM.slots 의 광고 자리 키와 같다
const SLOT = {
  freePack: { n: "무료 카드팩", gift: "카드팩 1개(다섯 장 중 한 장)", name: "free_card_pack" },
  mgRetry: { n: "미니게임 다시 도전", gift: "미니게임 한 번 더", name: "minigame_retry" },
  apAd: { n: "행동력 +1", gift: "이번 달 행동력 +1", name: "ap_plus1" },
};
// ID가 없을 때도 지금처럼 광고 자리 막대 뒤 주는 자리. 무료 카드팩은 광고 연결 전부터 모두에게 줬다(cards_ui.js 옛 adWin).
// 대표가 '광고 연결 전에는 무료 카드팩도 준비 중'으로 바꾸라고 하면 이 줄을 {} 로 비운다
const FREE_NOAD = { freePack: true };
const FAKE_MS = 2500, WAIT_MS = 8000;
const adTest = () => typeof location !== "undefined" && /adtest/i.test(location.hash);
export const ready = () => !!ADS_CLIENT; // 실제 광고가 켜져 있나
// 이 자리를 지금 쓸 수 있나(준비 중이 아닌가)
export const can = (slot) => !!SLOT[slot] && (BMX.owned("noAds") > 0 || BMX.qaOn() || ready() || !!FREE_NOAD[slot]);
export const btnText = (slot) => (BMX.owned("noAds") ? "바로 받기" : "광고 보기") + (can(slot) ? "" : " · 준비 중");
export const label = (slot) => `${SLOT[slot]?.n || ""} · ${btnText(slot)}`;

// 실제 광고 스크립트(ID가 있을 때만, 한 번)
let inited = false;
function init() {
  if (inited || !ADS_CLIENT || typeof document === "undefined") return; inited = true;
  const s = document.createElement("script");
  s.async = true; s.crossOrigin = "anonymous";
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ADS_CLIENT);
  s.setAttribute("data-ad-client", ADS_CLIENT);
  s.setAttribute("data-ad-frequency-hint", "30s");
  if (adTest()) s.setAttribute("data-adbreak-test", "on");
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
  window.adConfig({ preloadAdBreaks: "on", sound: "on" });
}
init();

function css() {
  if (document.getElementById("a6adcss")) return;
  const s = document.createElement("style"); s.id = "a6adcss";
  s.textContent = `.a6ad-bg{position:fixed;inset:0;z-index:55;background:rgba(5,6,15,.86);display:flex;align-items:center;justify-content:center;padding:16px}
.a6ad-win{width:100%;max-width:420px;background:var(--panel,#171a2e);border:1px solid var(--line,#2c3150);border-radius:18px;padding:16px;color:var(--fg,#eef0fa);box-shadow:0 14px 40px #000a}
.a6ad-win h3{margin:0 0 10px;font-size:16px;font-weight:900;word-break:keep-all}
.a6ad-box{border:1px dashed #ffffff44;border-radius:14px;min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:16px;background:#ffffff06}
.a6ad-box b{font-size:13px;color:var(--gold,#ffd25e)}.a6ad-box span{font-size:12.5px;line-height:1.55;color:var(--muted,#9aa0b8);word-break:keep-all}
.a6ad-bar{width:80%;height:6px;border-radius:4px;background:#ffffff14;overflow:hidden}.a6ad-bar i{display:block;height:100%;width:0;background:var(--gold,#ffd25e);transition:width ${(FAKE_MS - 100) / 1000}s linear}
.a6ad-row{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.a6ad-row button{font:inherit;font-size:14px;font-weight:700;border-radius:12px;padding:11px;border:1px solid var(--line,#2c3150);background:#ffffff0d;color:inherit;cursor:pointer}
.a6ad-row button.go{background:var(--gold,#ffd25e);border-color:var(--gold,#ffd25e);color:#1a1405}`;
  document.head.appendChild(s);
}
// 맨 위 덮개 하나(게임 창 위, 알림 글 아래). 닫으면 지운다
function cover(html) {
  css(); shut();
  const d = document.createElement("div"); d.id = "a6ad"; d.className = "a6ad-bg"; d.innerHTML = `<div class="a6ad-win" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(d); return d;
}
function shut() { document.getElementById("a6ad")?.remove(); }

// 가짜 광고(시험 모드 · ID 없을 때의 무료 자리): 막대가 다 차면 보상
function fake(slot, test) {
  const x = SLOT[slot];
  return new Promise((res) => {
    const d = cover(`<h3>광고 보고 ${x.n}</h3><div class="a6ad-box" data-a6ad><b>광고 자리</b><span>${test ? "시험 모드 · 가짜 광고예요. 잠깐 기다리면 받아요." : "여기에 광고가 들어갈 예정이에요. 지금은 잠깐 기다리면 받아요."}</span><div class="a6ad-bar"><i></i></div></div><div class="a6ad-row"><button data-a6x>그만두기</button></div>`);
    let done = false; const end = (r) => { if (done) return; done = true; shut(); res(r); };
    d.querySelector("[data-a6x]").onclick = () => end({ ok: false, msg: "그만뒀어요", via: "none" });
    requestAnimationFrame(() => requestAnimationFrame(() => { const bar = d.querySelector(".a6ad-bar i"); if (bar) bar.style.width = "100%"; }));
    setTimeout(() => end(test ? { ok: true, msg: "시험 모드 · 가짜 광고 통과", via: "test" } : { ok: true, msg: "", via: "free" }), FAKE_MS);
  });
}

// 실제 보상형 광고(Ad Placement API). 광고가 준비되면 beforeReward 가 불린다 → 이용자가 '광고 보기'를 눌러야 광고가 뜬다(보상형은 이용자가 직접 골라야 한다)
function real(slot) {
  const x = SLOT[slot], soon = { ok: false, msg: `${x.n}: 지금은 볼 수 있는 광고가 없어 준비 중이에요. 잠시 뒤 다시 해 주세요`, via: "none" };
  return new Promise((res) => {
    let done = false, viewed = false, shown = false, asking = false;
    const end = (r) => { if (done) return; done = true; clearTimeout(tm); shut(); try { duck(1, 1); } catch (e) {} res(r); };
    const d = cover(`<h3>광고 보고 ${x.n}</h3><div class="a6ad-box"><b>광고 불러오는 중…</b><span>잠깐만 기다려 주세요.</span></div><div class="a6ad-row"><button data-a6x>그만두기</button></div>`);
    d.querySelector("[data-a6x]").onclick = () => end({ ok: false, msg: "그만뒀어요", via: "none" });
    const tm = setTimeout(() => { if (!shown) end(soon); }, WAIT_MS); // 광고가 끝내 안 오면 준비 중
    try {
      window.adBreak({
        type: "reward", name: x.name,
        beforeAd: () => { shown = true; shut(); try { duck(600000, 0); } catch (e) {} }, // 광고 동안 배경 음악 끔
        afterAd: () => { try { duck(1, 1); } catch (e) {} },
        beforeReward: (showAdFn) => {
          if (done) return; asking = true;
          const w = cover(`<h3>광고 보고 ${x.n}</h3><div class="a6ad-box"><b>광고가 준비됐어요</b><span>보상: ${x.gift}<br>끝까지 보면 받아요. 중간에 닫으면 못 받아요.</span></div><div class="a6ad-row"><button class="go" data-a6go>광고 보기</button><button data-a6x>그만두기</button></div>`);
          w.querySelector("[data-a6x]").onclick = () => end({ ok: false, msg: "그만뒀어요", via: "none" });
          w.querySelector("[data-a6go]").onclick = () => { shown = true; clearTimeout(tm); shut(); try { showAdFn(); } catch (e) { end(soon); } };
          clearTimeout(tm);
        },
        adDismissed: () => end({ ok: false, msg: "광고를 끝까지 보지 않아 못 받았어요", via: "none" }),
        adViewed: () => { viewed = true; end({ ok: true, msg: "광고를 끝까지 봤어요 · 고마워요!", via: "ad" }); },
        adBreakDone: (info) => { if (viewed || info?.breakStatus === "viewed") return end({ ok: true, msg: "광고를 끝까지 봤어요 · 고마워요!", via: "ad" }); if (!(asking && !shown)) end(soon); }, // noAdPreloaded·frequencyCapped·error·timeout 등은 준비 중
      });
    } catch (e) { end(soon); }
  });
}

let busy = false;
export async function rewarded(slot) {
  const x = SLOT[slot]; if (!x) return { ok: false, msg: "", via: "none" };
  if (BMX.owned("noAds")) return { ok: true, msg: "광고 없애기 · 바로 받아요", via: "noAds" };
  if (busy || (typeof document !== "undefined" && document.getElementById("a6ad"))) return { ok: false, msg: "광고가 이미 떠 있어요", via: "none" };
  busy = true;
  try {
    if (ready() && (adTest() || !BMX.qaOn()) && typeof window !== "undefined" && typeof window.adBreak === "function") return await real(slot);
    if (BMX.qaOn()) return await fake(slot, true);
    if (FREE_NOAD[slot]) return await fake(slot, false);
    return { ok: false, msg: `${x.n}: 준비 중이에요(광고 연결 전)`, via: "none" };
  } finally { busy = false; }
}
// 옛 이름 호환(cards_ui.js 의 '나중에 광고 SDK' 주석이 가리키던 꼴)
if (typeof window !== "undefined") window.ADS = { ready, rewarded };
