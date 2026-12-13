// 12-13 공동구매 고르기(대표 "공동구매도 컨셉 맞춰서 열 수 있게, 어느 회사 거 고를지에 따라 결과가 달라지게" → 시안 뒤 "전부 추천대로").
//   석 달에 한 번(그대로) 제안 3건이 온다. 고를 때 갈리는 것: ① 컨셉과 맞는 상품인가 ② 회사(오래된 회사 · 뜨는 신생 · 출처 애매한 도매상) ③ 숨은 품질(샘플 써 보기 ⚡1 로 보인다).
//   품질은 다음 달에 드러난다: 좋음 = 재구매 요청(팬심 +, 그 회사가 단골로 다시 온다) · 보통 = 무난 · 나쁨 = 불량 문의 장면(도매상이면 환불·논란).
//   평균 공구 수입이 예전(상품 구분 없음)과 비슷하게 회사 배수를 잡았다(시안의 ×1.3·×1.7 은 평균을 올려서 낮춤).
// 저장: I.gq = { k: 이 제안이 나온 공구 회차(gongN), L: [{ item, tp, fit, co, cn, q, seen }] } · I.gongRes = { t, q, co, cn, item, rev, fit } (다음 달에 풀림) · I.gongFav = { cn, co, n } (좋음이 나온 회사)
// 제안 만드는 난수는 엔진 난수를 쓰지 않는다(판 씨앗 · 공구 회차 해시). 화면에서 열어 봐도 판이 안 바뀐다.
import { hashStr, makeRng } from "./rng.js";

export const GONG = {
  fit: 1.15, nofit: 0.7, fitCons: 2, fitFan: 2, nofitCons: -10, nofitFan: -3,
  fav: 1.15, // 좋음이 나왔던 회사(단골)를 다시 고르면
  refund: 0.4, // 도매상 불량: 번 돈의 40% 환불
  co: {
    old: { n: "오래된 회사", m: 0.9, q: [["good", 0.7], ["mid", 0.3]], d: "CS를 회사가 맡아요" },
    new: { n: "뜨는 신생", m: 1.1, q: [["good", 0.35], ["mid", 0.4], ["bad", 0.25]], d: "잘되면 단골, 배송은 가끔 늦어요" },
    cheap: { n: "출처 애매한 도매상", m: 1.4, q: [["mid", 0.4], ["bad", 0.6]], d: "많이 남지만 불량이 잦아요" },
  },
};
export const QN = { good: "좋음", mid: "보통", bad: "나쁨" };
const NAMES = {
  old: ["20년 된 생활용품 회사", "동네에서 오래 한 공장", "전국 매장이 있는 회사"],
  new: ["작년에 생긴 브랜드", "펀딩으로 뜬 신생 브랜드", "SNS에서 뜨는 브랜드"],
  cheap: ["창고형 도매상", "\"마진 50% 드려요\" 도매상", "해외 직구 도매상"],
};
const ITEMS = {
  daily: ["향초 세트", "무드 담요", "디퓨저"], fit: ["단백질 바", "요가 매트", "폼롤러"], food: ["수제 밀키트", "드립백 커피", "수제 그래놀라"],
  space: ["무드등", "패브릭 포스터", "원목 트레이"], career: ["노트북 거치대", "다이어리", "모니터 받침대"], travel: ["압축 파우치", "여행용 멀티탭", "접이식 캐리어"],
  pet: ["수제 간식", "고양이 스크래처", "산책 리드줄"], fashion: ["니트 가디건", "가죽 카드지갑", "실크 스카프"],
};
const roll = (r, q) => { let x = r.next(); for (const [k, p] of q) { if ((x -= p) < 0) return k; } return q[q.length - 1][0]; };

// 지금 공구 회차의 제안 3건(없으면 만든다). 일관성이 높을수록 컨셉과 맞는 제안이 둘 온다(협찬함과 같은 생각)
export function offers(s, I) {
  const k = I.gongN || 0; if (I.gq && I.gq.k === k && Array.isArray(I.gq.L) && I.gq.L.length) return I.gq.L;
  const r = makeRng({ v: hashStr(`${s.seed}:gong:${k}`) >>> 0 }), me = I.cc?.topic || "daily", others = Object.keys(ITEMS).filter((t) => t !== me);
  const fitN = r.chance(0.35 + (I.cons ?? 50) / 200) ? 2 : 1, cos = r.shuffle(["old", "new", "cheap"]);
  let L = cos.map((co, i) => { const tp = i < fitN ? me : r.pick(others); return { item: r.pick(ITEMS[tp]), tp, fit: tp === me, co, cn: r.pick(NAMES[co]), q: roll(r, GONG.co[co].q), seen: 0 }; });
  // 단골(좋음이 나왔던 회사)은 같은 회사 이름으로 다시 온다. 품질은 그 회사 종류 그대로 다시 뽑는다
  const F = I.gongFav; if (F?.cn && GONG.co[F.co]) { const i = L.findIndex((o) => o.co === F.co); if (i >= 0) L[i] = { ...L[i], cn: F.cn, fav: 1 }; }
  L = r.shuffle(L); I.gq = { k, L }; return L;
}
// 고른 제안의 내 몫 배수(숨은 품질은 빼고 화면에 보이는 것만): 컨셉 × 회사 × 단골
export const mulOf = (o) => (o.fit ? GONG.fit : GONG.nofit) * (GONG.co[o.co]?.m || 1) * (o.fav ? GONG.fav : 1);
// 봇·인자 없는 호출: 품질을 모르니 '컨셉 맞음 + 오래된 회사'를 먼저, 없으면 컨셉 맞는 것, 없으면 첫 번째
export function defaultIdx(L) { let i = L.findIndex((o) => o.fit && o.co === "old"); if (i < 0) i = L.findIndex((o) => o.fit && o.co !== "cheap"); if (i < 0) i = L.findIndex((o) => o.fit); return i < 0 ? 0 : i; }
