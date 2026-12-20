// 12-20 대표 "좋아 새로운 동네가 늘어나게 해줘": 시기마다 새 동네 하나가 지도에 열린다(defs.js REGIONS 의 openT 칸).
// - 7년 차(s.t 72) 강변 공원(river) · 14년 차(s.t 156) 병원·학원가(medi). 시기 스위치 D.ERA_ON 을 끄면 둘 다 안 열린다.
// - 열리는 달 머리에 '새 동네가 열렸다' 장면 한 장 + 알림·기록 한 줄(일어난 뒤의 기록. 미리 알려 주지 않는다).
// - 저장: 새 칸 없음. 장면을 본 달을 s.seen.rgo_<동네 id> 에 적는다(예전 저장은 처음 맞는 달 머리에 장면이 뜬다).
// - 한 달에 한 장만(예전 저장을 14년 차 뒤에 불러와 둘이 한꺼번에 열리면 다음 달에 하나 더). 난수 안 씀.
import * as D from "./defs.js";

export const NEW_IDS = ["river", "medi"];
export const isOpen = (s, id) => { const rg = D.REGIONS.find((r) => r.id === id); return !!rg?.unlock && !!rg.unlock(s); };

const TX = {
  river: {
    title: "새 동네 · 강변 공원",
    text: "토요일 아침, 다리 건너 강변 공원까지 처음 걸어가 봤다. 러닝 코스에는 같은 바람막이를 맞춰 입은 모임이 지나가고, 잔디에는 돗자리가 깔리고, 야외 무대 앞에서는 플리마켓 천막이 올라가고 있었다.\n\n입사할 때는 몰랐던 곳이다. 주말이 이렇게 넓을 수도 있구나.",
    choices: [
      { t: "러닝 코스를 한 바퀴 뛴다", eff: { hp: -3, mental: 3, stat: { body: 1 } }, text: "3km에서 숨이 찼다. 옆을 지나간 할아버지가 손을 흔들었다. 다음 주에 또 오기로 했다." },
      { t: "잔디에 누워 본다", eff: { mental: 5 }, text: "돗자리도 없이 잔디에 누웠다. 구름이 생각보다 빨리 지나갔다. 휴대폰은 20분 동안 한 번도 안 봤다." },
      { t: "플리마켓 천막을 둘러본다", eff: { mental: 2, stat: { mkt: 1 } }, text: "한 칸 자릿값이 2만 원이란다. 손님 줄이 긴 집은 하나같이 사장님 말이 짧았다. 메모장에 적어 두었다." },
    ],
  },
  medi: {
    title: "새 동네 · 병원·학원가",
    text: "검진 안내 문자를 받고 종합병원에 처음 갔다. 길 하나 건너에는 부모님 돌봄을 상담해 주는 작은 상담실이 있고, 그 옆 골목은 밤 10시에도 학원 불이 꺼지지 않았다.\n\n이 동네에 올 일이 생기는 나이가 됐다. 지도를 다시 그렸다.",
    choices: [
      { t: "검진 날짜부터 잡는다", eff: { hp: 4, mental: 1 }, text: "접수처에서 번호표를 뽑았다. 대기 37번. 미뤄 둔 숙제를 한 장 넘긴 기분이다." },
      { t: "돌봄 상담실 문을 두드린다", eff: { mental: 2, stat: { talk: 1 } }, text: "아직은 묻기만 했다. 상담하는 분이 말했다. \"미리 오시는 분이 제일 덜 힘드세요.\" 팸플릿 두 장을 받아 왔다." },
      { t: "학원 거리를 걸어 본다", eff: { mental: 1, stat: { num: 1 } }, text: "한 블록에 수학 학원만 일곱 곳. 셔틀 차 노란색이 길을 다 덮었다. 요즘 아이들은 이 길을 매일 걷는다." },
    ],
  },
};

// 달 머리(core.js monthStart)에서 한 번 부른다. 장면을 넣었으면 알림 글을 돌려준다
export function hello(s) {
  if (!D.ERA_ON || !s || s.over || s.ended) return null;
  s.seen = s.seen || {};
  for (const id of NEW_IDS) {
    const k = "rgo_" + id; if (s.seen[k] !== undefined || !isOpen(s, id)) continue;
    const rg = D.REGIONS.find((r) => r.id === id), T = TX[id];
    s.seen[k] = s.t;
    const sc = { kind: "event", tag: "동네", id: k, title: T.title, pace: "keep", text: T.text, choices: T.choices.map((c) => ({ ...c, eff: { ...c.eff, stat: c.eff.stat ? { ...c.eff.stat } : undefined } })) };
    (s.sceneQ = Array.isArray(s.sceneQ) ? s.sceneQ : []).push(sc);
    return `새 동네가 열렸다: ${rg.n}`;
  }
  return null;
}
