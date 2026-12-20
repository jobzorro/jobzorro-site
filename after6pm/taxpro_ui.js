// 12-20 투잡 상식 노트(나·돈 '돈' 칸) · 세무사·노무사 화보 꼬리표. 엔진은 engine/taxpro.js, 글은 engine/taxpro_data.js
// 받은 카드만 보인다(안 받은 카드는 자리도 없다). 카드가 한 장도 없으면 칸 자체가 없다.
import * as TX from "./engine/taxpro.js";
import { NOTE_FOOT } from "./engine/taxpro_data.js";

export const CINE_TAG = { tx_rule: "노무", tx_excel: "세무", tx_corp: "세무", tx_audit: "세무", tx_clean: "세무" };
const SHARES = [0.2, 0.4, 0.6];

export function noteCard(S, esc, won) {
  if (!TX.ON || !S) return "";
  const L = TX.cards(S); if (!L.length) return "";
  const C = TX.corpOf(S);
  const corp = C ? `<div class="tiny" style="margin:2px 0 8px">법인 몫 <b class="gold">${esc(won(C.acct || 0))}</b>(현금·투자 안) · 파이어 계산엔 90%만 · 생활비로 꺼내는 몫 <b>${Math.round(C.share * 100)}%</b>(꺼낼 때 15.4%) <button class="btn sm" data-txshare>몫 바꾸기</button></div>` : "";
  const one = (c) => `<details class="a6tx-c" style="border-top:1px solid rgba(255,255,255,.08);padding:6px 0"><summary style="cursor:pointer;list-style:none"><span class="chip">${esc(c.g)}</span> <b>${esc(c.t)}</b></summary>
    <div class="tiny" style="margin-top:4px;line-height:1.6">${c.sum.map((l) => `· ${esc(l)}`).join("<br>")}</div>
    <div class="tiny gold" style="margin-top:4px">지금 내 상황 · ${esc(TX.sitLine(S, c.id))}</div>
    <div class="tiny muted" style="margin-top:6px;line-height:1.6">${c.body.map((p) => esc(p)).join("<br><br>")}</div></details>`;
  return `<div class="card"><h3>투잡 상식 노트 <small>${L.length}장</small></h3>${corp}${L.map(one).join("")}<div class="tiny muted" style="margin-top:8px">${esc(NOTE_FOOT)}</div></div>`;
}
// 몫 바꾸기: 20 → 40 → 60 → 20%
export function cycleShare(S) { const C = TX.corpOf(S); if (!C) return null; const i = SHARES.findIndex((v) => Math.abs(v - C.share) < 0.01), v = SHARES[(i + 1) % SHARES.length]; TX.setShare(S, v); return v; }
// 시험 주소: #auto<달>-txdemo_<열쇠>(la·b·b2·corp·ins·inscorp·audit·clean·apr·gan·exp·hi·alba·nc·msg) · -txdemo_note = 카드 13장을 다 받고 나·돈 '돈' 칸
export function demo(ctx, h) {
  const m = h.match(/-txdemo_([a-z0-9]+)/); if (!m || !TX.ON) return false;
  const { E, showScene, render, go, ui, closeWin } = ctx;
  // 시험 판의 다른 장면(첫 달 이야기·줄 선 사건)이 다 뜬 뒤에 덮어 띄운다
  setTimeout(() => { const S = ctx.getS ? ctx.getS() : ctx.S; if (!S) return; document.querySelector(".cine")?.remove(); try { closeWin && closeWin(); } catch (e) {} S.storyQ = []; S.sceneQ = []; S.pending = null; if (S.sj) S.sj.tipNew = [];
    const sc = TX.demo(S, m[1]); if (m[1] === "note") { ui.meTab = "money"; go("me"); render(); return; } if (sc) { E.openScene(S, sc); render(); showScene(); } }, 900);
  return true;
}
