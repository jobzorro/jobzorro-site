// 12-08 라이벌·스승 기록 카드: 주 투잡 보드 머리(라이벌 칸 위)에 작게. 엔진은 engine/saga.js
//   일어난 막만 사람별로 쌓는다(예고·열림 표시 없음, 12-08 대표). 50세 엔딩에는 사람마다 한 줄(endCard).
import { plain as tagOff } from "./engine/extras.js";
import * as SG from "./engine/saga.js";
import { thumbStyle } from "./people_dex.js";
import * as CG from "./engine/jobs/club_guest.js";

const esc = (t) => tagOff(String(t ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const face = (id) => (id ? `<i class="sg-f" style="${thumbStyle(id, 22) || ""}"></i>` : `<i class="sg-f sg-f0"></i>`);

export function sagaBox(S, k) {
  // 12-08 대표: '중심 줄기'라는 말, 열린 나이, 다음 막 예고, 막 번호는 보여 주지 않는다. 일어난 일만 기록으로 쌓는다.
  let I = null; try { I = SG.info((k === "club" && CG.view(S)) || S); /* 12-16 덤 칸 모임은 손님 장면 기록(club_guest.js) */ } catch (e) { console.warn("[인연 기록]", e); }
  if (!I || I.job !== k || !I.past.length) return "";
  const who = (s0) => (s0 === "R" ? I.R : s0 === "M" ? I.M : null);
  const rows = ["R", "M"].map((s0) => { const x = who(s0), L = I.past.filter((p) => p.s === s0); if (!L.length) return ""; const nm = x?.n || (s0 === "M" ? "스승 없이" : ""); if (!nm) return ""; return `<div class="sg-row">${face(x?.id)}<b>${esc(nm)}</b><span class="tiny muted">${s0 === "R" ? "라이벌" : "스승"}</span></div><div class="tiny muted sg-past">${L.slice(-4).map((p) => `${p.age}세 ${esc(p.t)}`).join(" · ")}</div>`; }).join("");
  const xs = I.past.filter((p) => p.s !== "R" && p.s !== "M");
  const xr = xs.length ? `<div class="tiny muted sg-past">✦ ${xs.slice(-2).map((p) => `${p.age}세 ${esc(p.t)}`).join(" · ")}</div>` : "";
  if (!rows && !xr) return "";
  return `<div class="card sgbox"><div class="row" style="gap:6px"><b class="tiny">지나온 사람들</b>${I.e45 && I.e45 !== "none" ? `<span class="tag gold sg-br">${I.e45 === "R" ? "마지막 승부" : "이어받는 5년"}</span>` : ""}</div>${rows}${xr}</div>`;
}
export function endCard(S) {
  let L = []; try { L = SG.endLines(S); } catch (e) { console.warn("[줄기 엔딩]", e); }
  if (!L.length) return "";
  return `<div class="card"><h3>맞수와 스승</h3><div class="small" style="line-height:1.8">${L.map((x) => `${x.s === "R" ? "⚔" : x.s === "M" ? "🎓" : "✦"} ${esc(x.t)}`).join("<br>")}</div></div>`;
}
