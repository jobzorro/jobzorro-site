// 12-20 바이브코딩 '내 것을 만들어야 한다'(스위치 D.VB_OWN_ON, 끄기 VBOWN2=0 · 주소 -vbownoff)
//   대표 "바이브코딩은 본인의 것 만드냐 못만드냐에 따라 되냐안되냐가 판가름" · "이벤트로 내꺼 만드는걸 해야 된다는 컨셉" · "잡아줘야할듯 13~15년차때"
//   · "진입자는 셀수없고, 개발자출신들이 이미 가득 메웠다(개발자 출신이라면 이 말은 바꿔도 됨) 단가경쟁은 더 심해질 것이기에 내 앱을 만들지않는다면 이 투잡은 미래가 없다"
//   규칙: 시장 온도(하락, curve.js)는 남의 일(외주·유지보수)에만 걸리고, 내 앱 매출은 VB_OWN.k 배(vibe.js). 장면 셋:
//   hint  4~8년 차, 앱을 한 번도 안 냈으면 — 거래처 사장님 "직접 팔아 보지 그래요?"
//   turn  13~15년 차(늦어도 16년 차) — 내 앱이 잘되고 있는지에 따라 두 갈래. '내 앱에 건다'면 그 뒤 내 앱 매출 × OWN.goK
//   free  내 앱 매출이 남의 일 수입보다 처음 많아진 달 — 한 장면(고르기 없음)
//   저장: s.vibe.own = { hint, turn, free, go } (달) · s.vibe._om = [내 앱, 남의 일] 이번 달 수입(달마다 새로)
import * as D from "../defs.js";
import * as CV from "../curve.js";
import { log, jo } from "../core.js";
export const OWN = { hint: [48, 96], turn: [156, 180], turnMax: 192, goK: 1.2, freeMin: 100 };
export const on = () => !!D.VB_OWN_ON;
const NOTICK = typeof process !== "undefined" && process.env?.VOTICK === "0"; /* 시험·측정용: 장면만 끈다 */
const O = (V) => (V.own ||= {});
const apps = (V) => [...(V.apps || []), ...(V.appLog || [])];
const goodApp = (V) => (V.apps || []).find((A) => A.st === "live" && (A.vd === "buzz" || A.vd === "hit"));
const isDev = (s) => s.me?.job === "dev" || s.me?.major === "sw";
export const goK = (s) => (on() && s.vibe?.own?.go != null ? OWN.goK : 1);
// 수입 한 건(vibe.js income 이 부른다): 구독 매출 = 내 앱, 나머지 = 남의 일
export function track(V, name, v) { if (!on() || !v) return; const m = (V._om ||= [0, 0]); if (/구독 매출/.test(name)) m[0] += v; else if (v > 0 && /외주|유지보수|재능마켓|패키지/.test(name)) m[1] += v; }
export const monthStart = (V) => { if (on()) V._om = [0, 0]; };
// 달 끝: 때가 된 장면 하나(다른 사건 장면이 있으면 다음 달로)
export function tick(s, scenes) {
  const V = s.vibe; if (!on() || !V || NOTICK) return; const o = O(V), a = CV.ageOf(s, "vibe"), m = V._om || [0, 0], pi = s.pi || 1;
  if (scenes.some((x) => x?.kind === "event" || x?.tag === "바이브코딩") || (s.sceneQ || []).some((x) => x?.kind === "event" || x?.tag === "바이브코딩") || s.pending?.kind === "event") return; /* 그달 다른 사건·바이브 장면이 있으면 다음 달로 */
  if (o.free == null && m[0] >= OWN.freeMin * pi && m[0] > m[1]) { o.free = s.t; log(s, "바이브코딩: 내 앱 매출이 남의 일 수입보다 많아졌다", "work"); scenes.push(freeScene(s, m)); return; }
  if (o.turn == null && a >= OWN.turn[0] && a <= OWN.turnMax) { o.turn = s.t; scenes.push(turnScene(s)); return; }
  if (o.hint == null && o.turn == null && a >= OWN.hint[0] && a <= OWN.hint[1] && (V.lv || 1) >= 3 && !apps(V).length) { o.hint = s.t; scenes.push(hintScene(s)); }
}
function hintScene(s) {
  return { kind: "event", tag: "바이브코딩", title: "그쪽이 직접 팔아 보지 그래요?", onChoose: "vb_own", vbOwn: "hint",
    text: `납품을 마친 사장님이 말했다. "이거 옆 가게들도 다 쓰고 싶어 하던데, 그쪽이 직접 앱으로 팔아 보지 그래요?" 남의 가게 앱만 만들다 보면 손에 남는 건 다음 견적서뿐이다.`,
    choices: [
      { t: "내 앱 기획 메모를 시작한다 (감각 +2)", eff: { stat: { sense: 2 } }, text: "휴대폰 메모장에 '내 앱'이라는 제목을 달았다. 아직은 한 줄뿐이다." },
      { t: "지금은 외주가 편하다", eff: {}, text: "들어오는 일도 다 못 하는데 뭘. 메모는 다음에 쓰기로 했다." },
    ] };
}
function turnScene(s) {
  const V = s.vibe, A = goodApp(V), dev = isDev(s);
  const crowd = dev ? "개발을 하던 사람도, 한 번도 안 해 본 사람도 다 뛰어들었다. 회사에서 배운 개발 실력만으로는 이제 차이가 안 난다." : "개발자 출신들이 이미 시장을 가득 메웠다.";
  if (A) return { kind: "event", tag: "바이브코딩", title: "옆 책상은 반값 견적서", onChoose: "vb_own", vbOwn: "turnOk",
    text: `외주하는 사람들 단톡방이 시끄럽다. "견적이 반값이 됐어요." AI로 앱 만드는 사람은 이제 셀 수 없다. ${crowd} 단가 경쟁은 더 심해질 거라고들 한다. 그 사이 내 휴대폰에서는 ${jo(`'${A.nm}'`, "의", "의")} 구독 알림이 울렸다. 남의 앱만 만들었다면 지금쯤 같이 한숨을 쉬고 있었을 거다.`,
    choices: [
      { t: `내 앱에 더 힘을 싣는다 (이제부터 내 앱 매출 +${Math.round((OWN.goK - 1) * 100)}%)`, eff: {}, text: "외주 목록을 절반으로 줄였다. 남는 저녁은 내 앱 업데이트에 쓴다.", key: "go" },
      { t: "단톡방에 내 앱 이야기를 해 준다 (멘탈 +4)", eff: { mental: 4 }, text: "\"저도 반값 견적 받고 나서 시작했어요.\" 답장이 줄줄이 달렸다.", key: "talk" },
    ] };
  return { kind: "event", tag: "바이브코딩", title: "견적서가 반값이 됐다", onChoose: "vb_own", vbOwn: "turn",
    text: `오래 거래한 사장님이 미안한 얼굴로 말했다. "다른 데서 반값에 해 준대서요." AI로 앱 만드는 사람은 이제 셀 수 없다. ${crowd} 단가 경쟁은 더 심해질 것이다. 남의 앱만 만들어서는 이 투잡에 미래가 없다. 내 앱이 있어야 한다.`,
    choices: [
      { t: `내 앱에 건다 (이제부터 내 앱 매출 +${Math.round((OWN.goK - 1) * 100)}%)`, eff: {}, text: "메모장에 내 앱 이름부터 적었다. 외주는 들어오는 만큼만 받기로 했다.", key: "go" },
      { t: "외주로 버틴다", eff: {}, text: "그래도 들어오는 일은 있다. 값이 조금씩 내려갈 뿐이다.", key: "stay" },
    ] };
}
function freeScene(s, m) {
  return { kind: "story", tag: "바이브코딩", title: "남의 일 없는 달",
    text: `이번 달 통장을 보니 내 앱 구독 매출이 외주보다 많았다. 처음으로 남의 일정표가 아니라 내 앱 업데이트 일정으로 한 달을 짰다.` };
}
// 고르기(vibe.js choose.vb_own)
export function pick(s, i, sc) {
  const V = s.vibe; if (!on() || !V) return []; const o = O(V), k = sc?.choices?.[i]?.key;
  if (sc?.vbOwn === "hint") { if (i === 0) log(s, "바이브코딩: 내 앱 기획 메모를 시작했다", "work"); return []; }
  if (k === "go" && o.go == null) { o.go = s.t; log(s, "바이브코딩: 남의 일 대신 내 앱에 걸기로 했다", "work"); return [`이제부터 내 앱 매출 +${Math.round((OWN.goK - 1) * 100)}%`]; }
  return [];
}
