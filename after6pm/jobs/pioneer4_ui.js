// 취미 개척 4묶음 화면(12-18). pioneer_ui.js 보드에 붙는다: 섞은 일 카드(10년 섞기 뒤) · 시너지 중인 짝 한 줄. 스위치 PN4_ON 이 꺼지면 아무것도 그리지 않는다
// 화보 키 → [배경, 꼬리표]는 pioneer_ui.js cine 에 있다(CINE). 시험 주소: #auto18-pioneer-pnst5 뒤에 -pnmix · -pnmixmore · -pnmixed
import * as P4 from "../engine/jobs/pioneer4.js";

const X4 = P4.X4;
export const on = (c) => !!c.D.PN4_ON;
// 화보 배경·꼬리표(pioneer_ui.js cine 에 합친다)
export const CINE = {
  pn_g2: ["studio", "취미 개척"], pn_g3: ["studio", "취미 개척"], pn_g4: ["studio", "취미 개척"], pn_g5: ["studio", "취미 개척"],
  pn_boom: ["studio", "취미 개척 · 유행"], pn_celeb: ["studio", "취미 개척 · 유명인"], pn_mix: ["studio", "취미 개척"],
  pnend_one: ["studio", "취미 개척 엔딩"], pnend_star: ["studio", "취미 개척 엔딩"], pnend_dict: ["studio", "취미 개척 엔딩"], pnend_fade: ["studio", "취미 개척 엔딩"],
};
// 섞은 일 · 시너지 중인 짝(일어난 것만 보여 준다)
export function mixCard(c) {
  if (!on(c)) return ""; const { S, esc } = c, X = S.pioneer?.x4; if (!X) return "";
  const M = X.mix && X.mix.k && !X.mix.no ? X.mix : null, syn = X4.SYNERGY.filter((x) => c.SYN.on(S, x.id));
  if (!M && !syn.length) return "";
  return `<div class="card">${M ? `<div class="row"><b>섞은 일</b><span class="grow"></span><span class="tag gold">${esc(c.D.SIDEJOBS[M.k]?.n || M.k)}</span></div><div class="small" style="margin-top:4px">"${esc(M.ttl || "")}"</div>` : ""}
    ${syn.length ? `<div class="tiny muted" style="margin-top:${M ? 8 : 0}px">${M ? "" : "<b>같이 하는 일</b> · "}${syn.map((x) => esc(x.n)).join(" · ")}</div>` : ""}</div>`;
}
export function demo(c, h) { return P4.demo4(c.S, h); }
