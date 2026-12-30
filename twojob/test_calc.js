'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const monthlyPlan = require('./assets/calc.js');

function config(id) {
  const c = require('./articles/' + id + '/meta.json').calc;
  const prep = c.prep || 0, extra = c.extra || 0;
  return {...c, prep, extra, job:c.minutes - prep - extra};
}
const cases = {
  barista:[462000,2940], monimo:[6594,60], triplink:[39964,120],
  goshi:[364000,2160], printshop:[171888,2880], coupon:[8920,900],
  bmart:[114840,960], expert:[160946,480], local:[135000,240],
  cafeteria:[134000,720], brunch:[9000,480], bungeo:[2324130,7200],
  checkout:[110000,810], live:[12000,1200], laundry:[2462429,1500],
  archive:[47000,210], voice:[100800,540], bottle:[1200,60],
  sunday:[196000,1260], closet:[31800,60], minigame:[-9658,480],
  packing:[348000,1980], office:[282000,1020], cafe:[483000,2700],
  pcclean:[802000,3960], slides:[250000,2010], paperbook:[4400,240],
  haul:[39200,1560], proofread:[365984,1560], boardclass:[540000,1200],
  dish:[228000,1980], cardnews:[303320,1080], dance:[-442535,1200],
  giftdesk:[188000,780], invite:[15020,660], kakao:[2129344,960],
  dress:[384000,1260], mingle:[264960,2220], consign:[482832,1800],
  tutor:[104000,900], study:[1000000,1200], towncar:[377174,360],
  scooter:[20000,360], scrub:[11030,260], contest:[8932,480],
  carwash:[288000,1260], sponsor:[30000,240], premium:[44680,480],
  futsal:[176000,1500], resale:[4550,150], notes:[4950,60],
  store:[361200,2580], app:[-1258,240], home:[55400,270],
  caddie:[600000,1560], imports:[408306,5400], zepeto:[7250,240],
  shorts:[360000,1080], pet:[96000,480], notion:[24394,1220],
  cleaning:[120000,600], excel:[62664,420], stock:[7860,360], products:[200000,2520],
  exam:[75000,630], typing:[31332,420], shirts:[4296,360],
  korean:[28140,360], parking:[28000,80], wedding:[97000,690],
  blog:[599,120], elements:[4845,60], delivery:[16776,480],
  survey:[6075,120], driver:[110496,960], affiliate:[21170,120],
  warehouse:[264752,1440], event:[45000,300],
  petride:[411339,1200], ice:[1018009,1200], course:[33000,1200],
  milk:[576000,2160], art:[18000,300], stay:[424520,420],
  handler:[28000,300], market:[21000,840], serial:[8570,720],
  shopper:[37000,90], snap:[66000,180], used:[9900,120],
  label:[367705,1200], vend:[1302335,1320], video:[0,1200],
  extra:[97000,600], room:[-30000,720], ebook:[7000,120],
  focus:[76000,360], flex:[60250,420], stickers:[14977,1200]
};
test('원고별 초기 정산액과 투입 시간', () => {
  for (const [slug, expected] of Object.entries(cases)) {
    const c = config(slug);
    const result = monthlyPlan(slug, c, null, c.quantity);
    assert.deepEqual([Math.round(result.net),result.minutes],expected,slug);
    assert.equal(result.required, null);
  }
});
test('펫택시의 충전비 등 월 지출과 예약을 찾은 시간은 한 번만 반영한다', () => {
  const october = {...config('petride'), fixed:33657, base:28};
  const result = monthlyPlan('petride', october, null, 516922);
  assert.deepEqual([result.net, result.minutes], [483265, 1680]);
  assert.equal(monthlyPlan('petride', october, 483265).afterFees, 516922);
  const none = monthlyPlan('petride', {...october, fixed:0, base:1}, null, 0);
  assert.deepEqual([none.net, none.minutes], [0, 60]);
});
test('무인 가게는 매출에서 매입비를 포함한 지출을 한 번 뺀다', () => {
  for (const [amount, fixed, net] of [[6940600,7225878,-285278],[10770200,9579700,1190500],[11344600,9050069,2294531],[0,100000,-100000]]) {
    const cfg = {...config('ice'), fixed};
    const p = monthlyPlan('ice', cfg, null, amount);
    assert.equal(p.net, net);
    assert.equal(monthlyPlan('ice', cfg, 100000).afterFees, fixed + 100000);
  }
});
test('녹화 강의는 판매 횟수와 별개로 제작과 답변 시간이 든다', () => {
  const cfg = config('course');
  const none = monthlyPlan('course', cfg, null, 0);
  assert.deepEqual([none.net, none.minutes], [0, 1200]);
  const later = monthlyPlan('course', {...cfg, base:2}, 33001, 5);
  assert.deepEqual([later.net, later.minutes, later.required], [165000, 120, 2n]);
});
test('우유 배달은 일급에서 유류비를 한 번 빼고 매일 왕복한다', () => {
  const cfg = config('milk');
  for (const [days, job, net, minutes] of [[8,300,576000,2640],[9,240,648000,2430],[9,300,648000,2970]]) {
    const p = monthlyPlan('milk', {...cfg, job}, null, days);
    assert.deepEqual([p.net, p.minutes], [net, minutes]);
  }
  assert.equal(monthlyPlan('milk', cfg, 648001).required, 10n);
});
test('그림을 완성한 날의 작가 몫과 이전 잔액을 합친 출금 기준', () => {
  const cfg = config('art');
  const p = monthlyPlan('art', {...cfg, prior:4499, cost:500}, null, 1);
  assert.deepEqual([p.net, p.balance, p.untilPayout], [4000,8999,1]);
  const carried = monthlyPlan('art', {...cfg, prior:4500, cost:500}, null, 1);
  assert.deepEqual([carried.net, carried.balance, carried.untilPayout], [4000,9000,0]);
  const two = monthlyPlan('art', {...cfg, job:90}, null, 2);
  assert.deepEqual([two.net, two.minutes, two.untilPayout], [9000,240,0]);
  assert.equal(monthlyPlan('art', {...cfg, prior:4500}, 9000).required, 2n);
  assert.equal(monthlyPlan('art', cfg, null, 0).minutes, 60);
});
test('빈방의 숙박 기간과 손님 교체 횟수를 바꿀 때의 비용과 시간', () => {
  const two = config('stay'), one = {...two, pay:58065, cost:8000};
  for (const [cfg, teams, net, minutes] of [[two,4,424520,420],[one,8,400520,780],
      [two,3,318390,330],[one,7,350455,690],[{...one,fixed:87500},0,-87500,60]]) {
    const p = monthlyPlan('stay', cfg, null, teams);
    assert.deepEqual([p.net, p.minutes], [net, minutes]);
  }
});
test('0건이어도 고정비와 한 번 드는 시간이 남는다', () => {
  const p = monthlyPlan('stock', config('stock'), null, 0);
  assert.equal(p.net, -6000);
  assert.equal(p.minutes, 360);
  assert.equal(monthlyPlan('pet', config('pet'), null, 0).hourly, null);
});
test('목표를 채울 수 없는 단가와 환산 금액 경계', () => {
  const c = config('excel');
  assert.equal(monthlyPlan('excel', {...c,cost:c.pay}, 1), null);
  assert.equal(monthlyPlan('excel', {...c,cost:c.pay+1}, 1), null);
  const n = config('notion');
  assert.equal(monthlyPlan('notion', n, 24394).n, 3n);
  assert.equal(monthlyPlan('notion', n, 24394, 2).remaining, 1n);
});
test('정산 기준을 충족하는 최소 정수 물량과 한 건 부족액', () => {
  for (const slug of fs.readdirSync(path.join(__dirname, 'articles')).filter(s => !s.startsWith('.'))) {
    const c = config(slug);
    for (const goal of [1,10000,100000,300000,500000,1000000,100000000]) {
      const p = monthlyPlan(slug, c, goal);
      if (!p) continue;
      assert.equal(p.remaining, 0n);
      assert.ok(p.fewer > 0n);
      assert.equal(monthlyPlan(slug,c,goal,p.n-1n).remaining, p.fewer);
    }
  }
});

test('상품 등록은 수주가 없으면 상담 시간만 남고, 실제 완료 건수로 계산한다', () => {
  const c = config('products');
  for (const [quantity, income, minutes] of [[0,0,120], [100,100000,1320], [200,200000,2520]]) {
    const result = monthlyPlan('products', c, null, quantity);
    assert.deepEqual([result.net, result.minutes], [income, minutes]);
  }
  assert.equal(monthlyPlan('products', {...c, cost:1000}, 1), null);
  assert.equal(monthlyPlan('products', {...c, cost:1200}, 1), null);
});
test('시험 감독·타이핑·티셔츠의 월별 예시와 수입이 없는 달', () => {
  for (const [id, cases] of Object.entries({
    exam:[[0,0,30],[1,75000,630],[2,150000,1230]],
    typing:[[0,0,60],[2,15666,240],[3,23499,330],[4,31332,420]],
    shirts:[[0,-15000,360],[1,-5352,360],[2,4296,360],[3,13944,360]]
  })) {
    for (const [units, amount, time] of cases) {
      const p = monthlyPlan(id, config(id), null, units);
      assert.deepEqual([p.net,p.minutes],[amount,time]);
    }
    const c = config(id);
    assert.equal(monthlyPlan(id, {...c, cost:c.pay}, 1000), null);
    assert.equal(monthlyPlan(id, {...c, cost:c.pay+1}, 1000), null);
  }
  assert.equal(monthlyPlan('shirts',{...config('shirts'),fixed:0},null,2).net,19296);
  assert.equal(monthlyPlan('shirts',config('shirts'),4296).required,2n);
  assert.equal(monthlyPlan('shirts',config('shirts'),4297).required,3n);
});

test('웨딩홀 근무일과 주차 이용일, 체험과 정규 수업을 구분한다', () => {
  for (const [id, rows] of Object.entries({
    wedding:[[0,0,30],[1,97000,690],[2,194000,1350]],
    parking:[[0,0,60],[4,28000,80],[20,140000,160],[4,18000,80,{fixed:10000}]],
    korean:[[0,0,120,{base:2}],[0,0,360,{base:6}],[2,18760,360,{base:4}],
      [3,28140,360],[4,37520,240,{base:0}]]
  })) {
    const c = config(id);
    for (const [n, income, minutes, changes] of rows) {
      const p = monthlyPlan(id, {...c, ...changes}, null, n);
      assert.deepEqual([p.net,p.minutes],[income,minutes]);
    }
    assert.equal(monthlyPlan(id, {...c,cost:c.pay}, 1000), null);
  }
  assert.equal(monthlyPlan('parking',config('parking'),150000).n,22n);
});

test('도보 배달은 배달이 없는 날의 대기 시간과 가방 비용도 센다', () => {
  const d = config('delivery');
  for (const [n,fixed,net,time] of [[0,0,0,240],[0,15000,-15000,240],[4,0,8388,360],
      [7,15000,-321,450],[8,15000,1776,480]]) {
    const p = monthlyPlan('delivery', {...d,fixed}, null, n);
    assert.deepEqual([p.net,p.minutes],[net,time]);
  }
  const target = monthlyPlan('delivery',d,100000);
  assert.equal(target.n,48n);
  assert.equal(target.fewer,1441n);
});

test('이번 달 지출은 손익에만, 이월 잔액은 지급 기준에만 반영한다', () => {
  for (const [id,income,prior,fixed,net,balance,until] of [
    ['blog',599,49500,3000,-2401,50099,0],
    ['blog',599,49400,0,599,49999,1],
    ['blog',3032,0,3000,32,3032,46968],
    ['elements',7009,20908,0,7009,27917,72083],
    ['elements',4845,0,5000,-155,4845,95155],
    ['elements',0,0,5000,-5000,0,100000]
  ]) {
    const p = monthlyPlan(id,{...config(id),prior,fixed},null,income);
    assert.deepEqual([p.net,p.balance,p.untilPayout],[net,balance,until]);
  }
  for (const id of ['blog','elements']) {
    const c = config(id);
    for (const near of [-1,0,1]) {
      const p = monthlyPlan(id,{...c,prior:c.threshold-50},null,50+near);
      assert.equal(p.untilPayout,Math.max(0,-near));
    }
    assert.equal(monthlyPlan(id,{...c,prior:90000,fixed:3000},100000).n,103000n);
  }
});

test('기간별 수입에 지급 기준이 없는 경우에는 잔액을 따로 계산하지 않는다', () => {
  for (const [slug, receipts, fixed, net] of [
    ['driver',126496,32000,94496], ['driver',63248,16000,47248],
    ['driver',0,16000,-16000], ['affiliate',21170,20000,1170],
    ['affiliate',474,20000,-19526], ['affiliate',85340,0,85340]
  ]) {
    const values = {...config(slug), fixed};
    const r = monthlyPlan(slug, values, null, receipts);
    assert.deepEqual([r.net, r.balance, r.untilPayout], [net, null, null]);
    assert.equal(monthlyPlan(slug, values, 100000).afterFees, 100000 + fixed);
  }
});

test('설문 보상과 현금 교환 기준, 중간 종료 시간을 구분한다', () => {
  const c = config('survey');
  const below = monthlyPlan('survey', {...c,prior:1950}, null, 49);
  const at = monthlyPlan('survey', {...c,prior:1950}, null, 50);
  assert.deepEqual([below.balance, below.untilPayout, at.balance, at.untilPayout, at.net], [1999,1,2000,0,50]);
  assert.equal(monthlyPlan('survey', c, null, 6075).hourly,3037.5);
  assert.equal(monthlyPlan('survey', {...c,base:3}, null, 6075).hourly,2025);
});

test('근무 일수, 교통비, 대기 시간에 따라 월수입과 총시간이 각각 바뀐다', () => {
  const w = config('warehouse'), e = config('event');
  const partial = monthlyPlan('warehouse', w, null, 2);
  assert.deepEqual([partial.net, partial.minutes], [132376, 720]);
  const longRide = monthlyPlan('warehouse', {...w, cost:10000, prep:120}, null, 4);
  assert.deepEqual([longRide.net, longRide.minutes], [224752, 1680]);
  assert.equal(monthlyPlan('event', {...e, cost:0}, null, 1).net, 48000);
  const double = monthlyPlan('event', e, 90000);
  assert.deepEqual([double.n, double.minutes, double.hourly], [2n, 600, 9000]);
  assert.equal(monthlyPlan('event', e, 90001).n, 3n);
});

test('네이버 클립의 2027년 기본 활동비는 기간별 달성 횟수에 따른 포인트다', () => {
  const {clipPlan} = monthlyPlan;
  const calc = require('./articles/clip/meta.json').calc;
  assert.equal(monthlyPlan('clip', calc, 100000), null);
  assert.equal(monthlyPlan('clip', calc, null, 9), null);
  for (const [medium, n] of [['video', 3], ['post', 5]]) {
    for (const [counts, completed, points] of [
      [[0,0,0],0,0], [[n-1,n-1,n-1],0,0], [[0,0,3*n],1,20000],
      [[0,n+1,2*n-1],2,50000], [[n,n,n],3,90000], [[999,999,999],3,90000]
    ]) {
      const plan = clipPlan({medium, counts});
      assert.deepEqual([plan.completed, plan.points], [completed, points]);
      assert.equal(plan.total, counts.reduce((a,b) => a+b, 0));
    }
  }
  for (const counts of [[0,1], [-1,0,1], [1,2.2,3], [0,0,1000], [3,3,null]]) {
    assert.equal(clipPlan({medium:'video',counts}), null);
  }
  assert.equal(clipPlan({medium:'mixed', counts:[3,3,3]}), null);
});

test('좌담회와 배송에서 비용·일정과 실제 확정 횟수를 구분한다', () => {
  const f = config('focus'), d = config('flex');
  const empty = monthlyPlan('focus', f, null, 0);
  assert.deepEqual([empty.net, empty.minutes], [0, 60]);
  assert.equal(monthlyPlan('focus', {...f, prep:60}, null, 1).minutes, 240);
  assert.equal(monthlyPlan('focus', f, 76001).n, 2n);
  const before = monthlyPlan('flex', d, null, 1);
  const after = monthlyPlan('flex', {...d, prep:120}, null, 1);
  assert.deepEqual([before.net, Math.round(before.hourly)], [60250, 8607]);
  assert.deepEqual([after.net, Math.round(after.hourly)], [60250, 7531]);
});

test('스티커 도구 이용료가 정산 신청 잔액을 바꾸지 않는다', () => {
  const s = config('stickers');
  const p = monthlyPlan('stickers', {...s, fixed:20000}, null, s.quantity);
  assert.deepEqual([p.net,p.balance,p.untilPayout], [-5023,16046,13954]);
  assert.equal(monthlyPlan('stickers',s,null,28930).untilPayout,1);
  assert.equal(monthlyPlan('stickers',s,null,28931).untilPayout,0);
  assert.equal(monthlyPlan('stickers',s,100000).afterFees,100000);
});

test('예제 스티커 PNG의 크기를 확인하고 잘못된 이름이나 형식을 알린다', async () => {
  const inspect = require('./articles/stickers/tools.js');
  const sample = (name, width, height) => {
    const bytes = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000','hex');
    bytes.writeUInt32BE(width,16);
    bytes.writeUInt32BE(height,20);
    return {name, slice:(a,b) => new Blob([bytes.subarray(a,b)])};
  };
  assert.equal(await inspect(sample('main.png',240,240)), '');
  assert.equal(await inspect(sample('24.PNG',740,640)), '');
  assert.equal(await inspect(sample('tab.png',240,240)), '240 × 240 → 96 × 74');
  assert.equal(await inspect(sample('07.png',640,740)), '640 × 740 → 740 × 640');
  assert.match(await inspect(sample('25.png',740,640)), /이름/);
  assert.match(await inspect({name:'01.png',slice:()=>new Blob([])}), /PNG/);
});

test('보조출연의 현장 시간과 차비는 일급과 따로 바뀐다', () => {
  const c = config('extra');
  const late = monthlyPlan('extra', {...c, job:660, cost:21500}, null, 1);
  assert.deepEqual([late.net,late.minutes], [78500,720]);
  assert.equal(monthlyPlan('extra', c, 97001).required, 2n);
});

test('파티룸은 이용한 팀이 없어도 비용이 들고 목표액에 비용을 더해야 한다', () => {
  const c = config('room');
  const empty = monthlyPlan('room', {...c,base:0}, null, 0);
  assert.deepEqual([empty.net,empty.hourly], [-830000,null]);
  const nine = monthlyPlan('room', {...c,base:13.5}, null, 900000);
  assert.deepEqual([nine.net,nine.minutes], [70000,810]);
  const more = {...c,fixed:930000};
  assert.equal(monthlyPlan('room', more, null, 900000).net, -30000);
  assert.equal(monthlyPlan('room', more, 70000).required, 1000000n);
});

test('전자책 집필 시간과 제작비는 판매량에 곱하지 않고 입금은 예측하지 않는다', () => {
  const c = config('ebook');
  const launch = {...c,base:22,fixed:1000};
  for (const n of [0,1,4,5]) {
    const p = monthlyPlan('ebook', launch, null, n);
    assert.deepEqual([p.afterFees,p.net,p.minutes,p.untilPayout], [n*7000,n*7000-1000,1320,null]);
  }
  assert.equal(monthlyPlan('ebook', c, 100000).required, 15n);
});

test('AI 답변 평가의 연습 시간은 보수를 늘리지 않는다', () => {
  const c = config('label');
  assert.equal(c.quantity, 28285 * 13);
  const plan = h => monthlyPlan('label', {...c,base:h}, null, c.quantity);
  assert.deepEqual([20,24].map(h => Math.round(plan(h).hourly)), [18385,15321]);
  assert.equal(plan(24).net, plan(20).net);
  assert.equal(monthlyPlan('label', {...c,base:4}, null, 0).minutes, 240);
});

test('자판기 상품 원가는 판매액에서 한 번만 빼고 비용은 매출이 없어도 남는다', () => {
  const c = config('vend');
  const month = (percent, fixed=c.fixed) => monthlyPlan('vend', {...c,fixed}, null, 4116300 * percent / 100);
  assert.equal(month(45).afterFees, c.quantity);
  assert.deepEqual([month(45).net,month(40).net], [1302335,1096520]);
  assert.equal(month(45,950000).net,902335);
  assert.equal(month(0).net,-550000);
  assert.equal(monthlyPlan('vend', c,100000).required,650000n);
});

test('유튜브 영상 수입이 없어도 제작 시간과 도구 비용을 남긴다', () => {
  const c = {...config('video'),fixed:20000};
  const first = monthlyPlan('video', c, null, 0);
  assert.deepEqual([first.net,first.minutes],[-20000,1200]);
  assert.equal(monthlyPlan('video', c,null,50000).net,30000);
  assert.equal(monthlyPlan('video', c,100000).required,120000n);
});

test('미스터리 쇼퍼는 이동 시간이 길어져도 조사비가 같다', () => {
  const c = config('shopper');
  const far = monthlyPlan('shopper', {...c,prep:100}, null, 1);
  assert.deepEqual([far.net,far.minutes,far.hourly], [37000,150,14800]);
  assert.equal(monthlyPlan('shopper', {...c,base:1}, null, 0).minutes,60);
});

test('아이폰 스냅은 연장 촬영과 두 시간 계약을 구분한다', () => {
  const c = config('snap');
  for (const [n,job,pay,net,time] of [[4,90,70000,264000,720], [1,120,80000,76000,210], [1,130,70000,66000,220]]) {
    const p = monthlyPlan('snap', {...c,job,pay}, null, n);
    assert.deepEqual([p.net,p.minutes], [net,time]);
  }
});

test('중고책은 팔린 책 원가만 빼고, 무료배송 예시의 이익은 0원이다', () => {
  const c = config('used');
  const seller = {...c,pay:1200};
  assert.equal(monthlyPlan('used', c, null, 0).minutes,60);
  assert.equal(monthlyPlan('used', c, 100000).required,31n);
  assert.equal(monthlyPlan('used', seller, null, 3).net,0);
  assert.equal(monthlyPlan('used', seller, 100000),null);
});

test('열 권 매입 후 판매량에 따른 현금 증감은 같은 원가 가정에서만 표시한다', () => {
  const c = config('used');
  const flow = (n, cfg=c) => monthlyPlan.inventoryCashFlow('used', c, cfg, monthlyPlan('used', cfg, null, n));
  assert.deepEqual(flow(0), {left:10, cash:-10000});
  assert.deepEqual(flow(3), {left:7, cash:2900});
  assert.deepEqual(flow(3, {...c,pay:1200}), {left:7, cash:-7000});
  assert.deepEqual(flow(10), {left:0, cash:33000});
  assert.equal(flow(11), null);
  assert.equal(flow(3, {...c,cost:1800}), null);
});

test('쏘카 핸들러는 귀가 비용과 일감을 찾은 시간도 포함한다', () => {
  const c = config('handler');
  const bus = monthlyPlan('handler', {...c,pay:8000,cost:2000,job:80}, null, 4);
  assert.deepEqual([bus.net,bus.minutes], [24000,380]);
  assert.equal(monthlyPlan('handler', c, null, 0).minutes,60);
  assert.equal(monthlyPlan('handler', c, 100000).required,15n);
});

test('팔찌 열두 개를 만들어 놓으면 손익분기점과 현금을 회수하는 판매량이 다르다', () => {
  const c = config('market');
  for (const [sold,profit,cash] of [[0,-35000,-71000],[4,-7000,-31000],[5,0,-21000],[8,21000,9000],[12,49000,49000]]) {
    const p = monthlyPlan('market', c, null, sold);
    assert.deepEqual([p.net,p.minutes],[profit,840]);
    assert.deepEqual(monthlyPlan.inventoryCashFlow('market',c,c,p), {left:12-sold,cash});
  }
  assert.equal(monthlyPlan.inventoryCashFlow('market',c,c,monthlyPlan('market',c,null,13)), null);
  assert.equal(monthlyPlan('market', {...c,fixed:5000}, null, 8).net,51000);
});

test('유료 연재는 집필 회차와 구매 건수를 나누고 경로별 수수료를 반영한다', () => {
  const c = config('serial');
  assert.equal(monthlyPlan('serial', c, null, 0).minutes,720);
  assert.equal(monthlyPlan('serial', c, null, 9).net,7713);
  const search = {...c,pay:670};
  for (const [n,expected] of [[10,6700],[12,8040],[13,8710]]) {
    assert.equal(monthlyPlan('serial', search, null, n).net,expected);
  }
  assert.equal(monthlyPlan('serial', search, 8570).required,13n);
});

test('캐디는 두 팀을 맡아도 왕복 시간과 교통비를 하루 한 번만 센다', () => {
  const c = config('caddie');
  const two = monthlyPlan('caddie', {...c,pay:320000,job:660}, null, 4);
  assert.deepEqual([two.net,two.minutes], [1240000,2880]);
  assert.equal(monthlyPlan('caddie', {...c,pay:120000}, null, 4).net,440000);
  assert.equal(monthlyPlan('caddie', {...c,pay:240000,job:660}, null, 4).net,920000);
  assert.equal(monthlyPlan('caddie', c, 600000).required,4n);
  assert.equal(monthlyPlan('caddie', c, 600001).required,5n);
  assert.equal(monthlyPlan('caddie', c, null, 0).minutes,0);
});

test('구매대행에서는 반품을 반영한 주문 수익에서 월 비용만 뺀다', () => {
  const c = config('imports');
  for (const [q,hours,net] of [[621494,84,121494],[1019594,93,519594],[908306,90,408306],[0,90,-500000]]) {
    const result = monthlyPlan('imports', {...c,base:hours}, null, q);
    assert.deepEqual([result.net,result.minutes],[net,hours * 60]);
  }
  assert.equal(monthlyPlan('imports', {...c,fixed:0}, null, 908306).net,908306);
  assert.equal(monthlyPlan('imports', c, 408306).required,908306n);
});

test('제페토는 이전 잔액을 출금에만 더하고, 월수입은 새로 확정된 젬만 환산한다', () => {
  const c = config('zepeto');
  for (const [q,net,remaining] of [[0,0,228],[227,7218.6,1],[228,7250.4,0],[519,16504.2,0]]) {
    const p = monthlyPlan('zepeto', c, null, q);
    assert.deepEqual([p.net,p.balance,p.untilPayout],[net,c.prior+q,remaining]);
  }
  const changed = monthlyPlan('zepeto', {...c,prior:0,fixed:10000,rate:1400.25}, null, 5000);
  assert.deepEqual([changed.balance,changed.net], [5000,138426.5]);
});

test('제페토 월 목표는 원화 반올림 전 필요한 젬을 올림한다', () => {
  const c = config('zepeto');
  const p = monthlyPlan('zepeto',c,100000);
  assert.deepEqual([p.required,p.net,p.fewer], [3145n,100011,21n]);
  assert.equal(monthlyPlan('zepeto',c,159000).required,5000n);
  assert.equal(monthlyPlan('zepeto',{...c,fixed:1},159000).required,5001n);
  assert.equal(monthlyPlan('zepeto',c,32,1).remaining,1n);
});

test('편의점은 가산과 왕복 교통비를 출근마다 반영한다', () => {
  const c = config('store');
  const late = {...c,pay:37450};
  for (const [cfg,net] of [[late,425400],[{...late,cost:10000},329400],[{...c,cost:10000},265200]]) {
    const p = monthlyPlan('store',cfg,null,12);
    assert.deepEqual([p.net,p.minutes],[net,2580]);
  }
  assert.equal(monthlyPlan('store',c,null,0).minutes,60);
  assert.equal(monthlyPlan('store',c,361201).required,13n);
});

test('앱 광고 수익은 월 회비를 빼고 미지급 잔액은 비용과 별도로 누적한다', () => {
  const c = config('app');
  for (const [prior,q,net,gap] of [[0,0,-10750,140000],[0,70,-10680,139930],[34468,12152,1402,93380],
                                  [132398,7601,-3149,1],[132398,7602,-3148,0],[132398,9492,-1258,0]]) {
    const p = monthlyPlan('app',{...c,prior},null,q);
    assert.deepEqual([p.net,p.balance,p.untilPayout],[net,prior+q,gap]);
  }
  assert.equal(monthlyPlan('app',{...c,fixed:0},null,9492).net,9492);
  assert.equal(monthlyPlan('app',c,100000).required,110750n);
});

test('집을 빌려주지 않은 달에도 문의 시간을 남기고 정리 비용은 예약당 한 번만 센다', () => {
  const c = config('home');
  for (const [n,net,minutes] of [[0,0,30],[1,55400,270],[2,110800,510]]) {
    const p = monthlyPlan('home',c,null,n);
    assert.deepEqual([p.net,p.minutes],[net,minutes]);
  }
  const long = monthlyPlan('home',{...c,pay:178200,job:540},null,1);
  assert.deepEqual([long.net,long.minutes],[174200,630]);
  assert.equal(monthlyPlan('home',c,55401).required,2n);
});

test('풋살 진행 횟수와 왕복 비용을 바꿔도 일정을 찾은 시간은 남는다', () => {
  const c = config('futsal');
  for (const [n,cost,net,minutes] of [[0,3000,0,60],[7,3000,154000,1320],[8,3000,176000,1500],[8,0,200000,1500]]) {
    const plan = monthlyPlan('futsal',{...c,cost},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('futsal',c,176001).required,9n);
});

test('운동화는 팔린 수량의 손익과 재고에 쓴 돈을 구분한다', () => {
  const c = config('resale');
  for (const [n,price,net,cash] of [[0,200000,0,-350000],[1,200000,4550,-170450],[2,200000,9100,9100],
                                    [1,195000,-120,-175120],[1,190000,-4790,-179790]]) {
    const cfg = {...c,pay:price-Math.round((2500 + price*0.06)*1.1)};
    const plan = monthlyPlan('resale',cfg,100000,n);
    assert.equal(plan.net,net);
    assert.equal(plan.required,price===200000?22n:null);
    assert.deepEqual(monthlyPlan.inventoryCashFlow('resale',c,cfg,plan),{left:2-n,cash});
  }
  assert.equal(monthlyPlan.inventoryCashFlow('resale',c,c,monthlyPlan('resale',c,null,3)),null);
  assert.equal(monthlyPlan.inventoryCashFlow('resale',c,{...c,cost:150000},monthlyPlan('resale',c,null,1)),null);
});

test('자료 판매 누적 잔액은 출금 기준과 대조하고 월수입은 당월 적립금만 쓴다', () => {
  const c = config('notes');
  for (const [prior,amount,short] of [[0,1500,4000],[1500,1600,2400],[3100,2000,400],
                                      [5100,399,1],[5100,400,0],[5100,4950,0]]) {
    const plan = monthlyPlan('notes',{...c,prior,fixed:500},null,amount);
    assert.deepEqual([plan.net,plan.balance,plan.untilPayout],[amount-500,prior+amount,short]);
  }
  assert.equal(monthlyPlan('notes',c,100000).required,100000n);
});

test('출장 세차는 장비값을 한 번만 빼고 이동 시간은 차마다 더한다', () => {
  const c = config('carwash');
  for (const [n,fixed,net,minutes] of [[0,0,0,60],[8,0,144000,660],[16,250000,38000,1260],[39,0,702000,2985]]) {
    const plan = monthlyPlan('carwash',{...c,fixed},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('carwash',{...c,fixed:250000},38001).required,17n);
  assert.equal(monthlyPlan('carwash',{...c,base:5},null,16).minutes,1500);
});

test('블로그 홍보 글은 게시한 글의 원고료와 공고를 찾은 시간을 센다', () => {
  const c = config('sponsor');
  for (const [n,pay,net,minutes] of [[0,5000,0,60],[1,5000,5000,120],[3,5000,15000,240],[3,10000,30000,240]]) {
    const plan = monthlyPlan('sponsor',{...c,pay},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('sponsor',c,30001).required,4n);
});

test('네이버 유료 연재는 글을 쓰는 시간과 구독료 결제 수를 별도로 계산한다', () => {
  const c = config('premium');
  for (const [n,base,net] of [[0,8,0],[7,8,31276],[10,8,44680],[10,16,44680]]) {
    const plan = monthlyPlan('premium',{...c,base},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,base*60]);
  }
  assert.equal(monthlyPlan('premium',c,44681).required,11n);
});

test('킥보드 대수별로 기름값을 빼고 출발과 귀가 시간은 따로 더한다', () => {
  const c = config('scooter');
  for (const [n,cost,net,minutes] of [[0,500,0,60],[5,500,5000,135],[20,1000,10000,360],[50,500,50000,810]]) {
    const plan = monthlyPlan('scooter',{...c,cost},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('scooter',c,20001).required,21n);
  assert.equal(monthlyPlan('scooter',{...c,cost:1500},1),null);
});

test('수세미를 열 개 미리 만들면 재료비와 제작 시간은 주문이 없어도 든다', () => {
  const c = config('scrub');
  for (const [n,pay,net,cash,minutes] of [[0,3000,0,-7940,360],[2,3000,4412,-1940,380],
    [3,3000,6618,1060,390],[5,3000,11030,7060,410],[5,2500,8530,4560,410],[10,3000,22060,22060,460]]) {
    const cfg = {...c,pay};
    const plan = monthlyPlan('scrub',cfg,null,n);
    const stock = monthlyPlan.inventoryCashFlow('scrub',c,cfg,plan);
    assert.deepEqual([plan.net,stock.cash,plan.minutes+stock.left*cfg.job],[net,cash,minutes]);
  }
  assert.equal(monthlyPlan.inventoryCashFlow('scrub',c,c,monthlyPlan('scrub',c,null,11)),null);
  assert.equal(monthlyPlan('scrub',c,100000).required,46n);
});

test('공모전 출금 기준에는 전월 잔액을 더하고 월수입에는 이달 지출만 뺀다', () => {
  const c = config('contest');
  for (const [n,balance,short] of [[0,33440,6560],[6559,39999,1],[6560,40000,0],[8932,42372,0]]) {
    const plan = monthlyPlan('contest',{...c,fixed:4000},null,n);
    assert.deepEqual([plan.net,plan.balance,plan.untilPayout],[n-4000,balance,short]);
  }
  assert.equal(monthlyPlan('contest',{...c,fixed:4000},100000).afterFees,104000);
});

test('방문 과외는 이월해도 첫 달 중개료를 유지하고 준비와 이동은 수업한 만큼 더한다', () => {
  const c = config('tutor');
  for (const [lessons,fee,net,minutes] of [[8,40000,104000,900],[4,40000,32000,480],[8,0,144000,900]]) {
    const cfg = {...c,pay:20000*lessons,cost:fee+2000*lessons,job:60*lessons,prep:45*lessons};
    const plan = monthlyPlan('tutor',cfg,null,1);
    assert.deepEqual([plan.net,plan.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('tutor',c,null,0).minutes,60);
  assert.equal(monthlyPlan('tutor',c,104001).required,2n);
  assert.equal(monthlyPlan('tutor',c,null,2).minutes,1740);
});

test('스터디카페 매출을 바꿔도 매장 운영비와 관리 시간은 한 번만 적용한다', () => {
  const c = config('study');
  for (const sales of [0,4000000,5000000,6000000,9000000]) {
    const plan = monthlyPlan('study',c,null,sales);
    assert.deepEqual([plan.net,plan.minutes],[sales-5000000,1200]);
  }
  assert.equal(monthlyPlan('study',c,300000).afterFees,5300000);
});

test('차량 대여는 추천 보너스를 빼고 정산받은 돈에서 따로 쓴 비용만 뺀다', () => {
  const c = config('towncar');
  for (const [n,count,fuel,net] of [[0,0,0,-100000],[918355,7,202760,545595],
      [818661-136800,5,154687,377174],[636672,8,100832,355840]]) {
    const plan = monthlyPlan('towncar',{...c,fixed:100000+10000*count+fuel,base:count+1},null,n);
    assert.deepEqual([plan.net,plan.minutes],[net,(count+1)*60]);
  }
  assert.equal(monthlyPlan('towncar',c,100000).afterFees,404687);
});

test('드레스 도우미 준비와 이동은 예식마다 반복하고 월 조율 시간은 한 번만 더한다', () => {
  const c = config('dress');
  for (const [n,cost,net,hours] of [[0,4000,0,1],[1,4000,96000,6],[4,4000,384000,21],[4,10000,360000,21],[4,20000,320000,21]]) {
    const p = monthlyPlan('dress',{...c,cost},null,n);
    assert.deepEqual([p.net,p.minutes],[net,60*hours]);
  }
  assert.equal(monthlyPlan('dress',c,384001).required,5n);
});

test('소개팅 진행 알바의 행사 시간과 왕복 교통비는 실제 출근한 횟수만큼 더한다', () => {
  const c = config('mingle');
  for (const [n,cost,net,minutes] of [[0,3000,0,60],[1,3000,33120,330],[4,3000,132480,1140],
      [8,3000,264960,2220],[8,16500,156960,2220]]) {
    const p = monthlyPlan('mingle',{...c,cost},null,n);
    assert.deepEqual([p.net,p.minutes],[net,minutes]);
  }
  assert.equal(monthlyPlan('mingle',c,264961).required,9n);
});

test('위탁판매에서 상품값과 수수료를 뺀 금액에 월 광고비를 한 번만 적용한다', () => {
  const c = config('consign');
  assert.equal(c.quantity,2278780+259000-1418630-152267);
  for (const [amount,fixed,net] of [[0,484051,-484051],[484051,484051,0],[966883,484051,482832],
      [966883,584051,382832],[966883,0,966883]]) {
    const p = monthlyPlan('consign',{...c,fixed},null,amount);
    assert.deepEqual([p.net,p.minutes],[net,1800]);
  }
  assert.equal(monthlyPlan('consign',c,100000).afterFees,584051);
});

test('축의금 접수는 교통비와 현장 시간을 예식마다 차감한다', () => {
  const c = config('giftdesk');
  for (const [n,cost,net,hours] of [[0,3000,0,1],[1,3000,47000,4],[2,3000,94000,7],[4,3000,188000,13],[4,20000,120000,13]]) {
    const p = monthlyPlan('giftdesk',{...c,cost},null,n);
    assert.deepEqual([p.net,p.minutes],[net,60*hours]);
  }
  assert.equal(monthlyPlan('giftdesk',c,188001).required,5n);
});

test('청첩장 인쇄·포장·배송은 주문마다, 재인쇄 한 번은 월 추가 비용으로 계산한다', () => {
  const c = config('invite');
  assert.equal(c.cost,62950+4800+3000+10800);
  for (const [n,fixed,net,hours] of [[0,0,0,2],[1,0,15020,11],[2,0,30040,20],[1,62950,-47930,11],[4,62950,-2870,38]]) {
    const p = monthlyPlan('invite',{...c,fixed},null,n);
    assert.deepEqual([p.net,p.minutes],[net,60*hours]);
  }
  assert.equal(monthlyPlan('invite',c,30041).required,3n);
  assert.equal(monthlyPlan('invite',{...c,fixed:62950},1).required,5n);
});

test('카카오톡 이모티콘은 과세 전 정산액에서 월 비용만 빼고 목표로 판매 수를 추정하지 않는다', () => {
  const c = config('kakao');
  assert.equal(c.quantity,2068774+70570);
  for (const [n,fixed,net] of [[0,10000,-10000],[0,0,0],[2139344,10000,2129344],[3449627,30000,3419627]]) {
    const p = monthlyPlan('kakao',{...c,fixed},null,n);
    assert.deepEqual([p.net,p.minutes],[net,960]);
  }
  assert.equal(monthlyPlan('kakao',c,100000).afterFees,110000);
});

test('식당 마감반은 6시간치 급여와 휴게 포함 7시간을 적용한다', () => {
  const c = config('dish');
  for (const [n,pay,job,net,hours] of [[0,31500,180,0,1],[4,31500,180,114000,17],
      [8,31500,180,228000,33],[8,63000,420,480000,65]]) {
    const p = monthlyPlan('dish',{...c,pay,job},null,n);
    assert.deepEqual([p.net,p.minutes],[net,hours*60]);
  }
  assert.equal(monthlyPlan('dish',c,228001).required,9n);
});

test('카드뉴스는 한 주문에 다섯 장, 수정은 매번, 도구 비용은 매달 반영한다', () => {
  const c = config('cardnews');
  assert.equal(c.extra,30);
  for (const [n,pay,net,hours] of [[0,78330,-10000,2],[4,78330,303320,18],
      [3,117495,342485,14],[2,117495,224990,10]]) {
    const p = monthlyPlan('cardnews',{...c,pay},null,n);
    assert.deepEqual([p.net,p.minutes],[net,hours*60]);
  }
  assert.equal(monthlyPlan('cardnews',{...c,job:300,pay:117495},null,2).minutes,840);
  assert.equal(monthlyPlan('cardnews',{...c,pay:117495},303320).required,3n);
});

test('댄스 연습실은 월 지출에 따라 손익이 달라지고 관리 시간은 대여료와 무관하다', () => {
  const c = config('dance');
  for (const [n,fixed,net] of [[0,2500000,-2500000],[2057465,2500000,-442535],
      [2057465,1500000,557465],[2314732,2500000,-185268]]) {
    const p = monthlyPlan('dance',{...c,fixed},null,n);
    assert.deepEqual([p.net,p.minutes],[net,1200]);
  }
  assert.equal(monthlyPlan('dance',c,100000).afterFees,2600000);
});

test('탁송은 차를 옮긴 날의 교통비와 매월 드는 비용을 구분한다', () => {
  const c = config('haul');
  assert.equal(c.fixed,177000+76000+39000);
  const bus = {...c,pay:90000,cost:35000};
  for (const [terms,n,net] of [[c,0,-292000],[c,2,39200],[bus,2,-182000],[{...bus,fixed:115000},2,-5000]]) {
    const p = monthlyPlan('haul',terms,null,n);
    assert.deepEqual([p.net,p.minutes],[net,(12*n+2)*60]);
  }
  assert.equal(monthlyPlan('haul',c,100000).required,3n);
});

test('교정 범위에 따라 24시간에 맡을 수 있는 원고와 수수료 제외 금액이 바뀐다', () => {
  const c = config('proofread');
  for (const [n,pay,job,net] of [[8,46998,135,365984],[4,78330,315,303320],[6,78330,195,459980]]) {
    const p = monthlyPlan('proofread',{...c,pay,job},null,n);
    assert.deepEqual([p.net,p.minutes],[net,26*60]);
  }
  assert.equal(monthlyPlan('proofread',c,null,0).net,-10000);
  assert.equal(monthlyPlan('proofread',c,100000).required,3n);
});

test('보드게임 두 반의 시간은 학생 수와 무관하고 쉬는 달은 수업과 지출이 없다', () => {
  const c = config('boardclass');
  for (const [n,net,h] of [[0,0,0],[1,-12900,20],[12,307200,20],[20,540000,20],[32,889200,20]]) {
    const plan = monthlyPlan('boardclass',c,100000,n);
    assert.deepEqual([plan.net,plan.minutes,plan.required],[net,h*60,5n]);
  }
  const one = monthlyPlan('boardclass',{...c,fixed:12000},17100);
  assert.deepEqual([one.required,one.fewer],[1n,17100n]);
  assert.equal(monthlyPlan('boardclass',c,52*c.pay-c.fixed+1).required,53n);
});

test('새벽 PC방 청소는 출근한 날만 교통비와 왕복 시간이 들고 일당은 청소 시간과 무관하다', () => {
  const c = config('pcclean');
  for (const [days,net,minutes] of [[0,-30000,60],[11,322000,1710],[26,802000,3960],[27,834000,4110]]) {
    const p = monthlyPlan('pcclean',c,null,days);
    assert.deepEqual([p.net,p.minutes],[net,minutes]);
  }
  const longer = monthlyPlan('pcclean',{...c,job:180},802001,26);
  assert.deepEqual([longer.net,longer.minutes,longer.required],[802000,5520,27n]);
});

test('발표 자료는 의뢰 한 건마다 작업 시간을 더하고 견적 비용과 시간은 한 달에 한 번 더한다', () => {
  const c = config('slides');
  for (const [n,net,minutes] of [[0,-50000,120],[1,100000,1065],[2,250000,2010],[3,400000,2955]]) {
    const p = monthlyPlan('slides',c,null,n);
    assert.deepEqual([p.net,p.minutes],[net,minutes]);
  }
  const expanded = monthlyPlan('slides',{...c,pay:100000,job:1200},250000,2);
  assert.deepEqual([expanded.net,expanded.minutes,expanded.required],[150000,2520,3n]);
});

test('종이책 판매 부수에 따라 인세만 달라지고 매달 쓰는 시간과 비용은 같다', () => {
  const c = config('paperbook');
  for (const [copies,net] of [[0,-10000],[1,-8200],[8,4400],[17,20600]]) {
    const p = monthlyPlan('paperbook',c,null,copies);
    assert.deepEqual([p.net,p.minutes],[net,240]);
  }
  assert.equal(monthlyPlan('paperbook',c,10000).required,12n);
  const higher = monthlyPlan('paperbook',{...c,pay:2700},10000,8);
  assert.deepEqual([higher.net,higher.minutes,higher.required],[11600,240,8n]);
});

test('문서 상자 정리 일당과 현장 시간은 함께 바뀌며 왕복과 구직 시간은 따로 더한다', () => {
  const c = config('archive');
  assert.deepEqual([c.pay,c.job,c.prep],[50000,90,60]);
  for (const [pay,job] of [[50000,90],[100000,540]]) {
    for (const days of [0,1,2,3]) {
      const p = monthlyPlan('archive',{...c,pay,job},100000,days);
      assert.deepEqual([p.net,p.minutes,p.required],[(pay-3000)*days,60+(60+job)*days,pay===50000?3n:2n]);
    }
  }
});

test('대화 녹음은 같은 여덟 시간에 대기가 길어지면 녹음 횟수가 줄고 장비비는 한 번만 든다', () => {
  const c = config('voice');
  assert.deepEqual([c.pay,c.job,c.prep],[4200,15,5]);
  for (const [prep,count] of [[5,24],[15,16]]) {
    for (const fixed of [0,39000]) {
      const terms = {...c,prep,fixed};
      const p = monthlyPlan('voice',terms,100000,count);
      assert.deepEqual([p.net,p.minutes,p.required],[4200*count-fixed,540,fixed ? 34n : 24n]);
      const idle = monthlyPlan('voice',terms,null,0);
      assert.deepEqual([idle.net,idle.minutes],[0-fixed,60]);
    }
  }
});

test('페트병 적립의 이전 잔액은 출금 기준에만 더하고 월수입과 목표 일수에는 반영하지 않는다', () => {
  const c = config('bottle');
  assert.deepEqual([c.threshold,c.prior,c.pay],[2000,0,300]);
  for (const pay of [100,300,500]) {
    for (const prior of [0,799,800]) {
      for (const days of [0,4,7,8]) {
        const p = monthlyPlan('bottle',{...c,pay,prior},100000,days);
        const balance = prior + pay*days;
        assert.deepEqual([p.net,p.minutes,p.balance,p.untilPayout,p.required],
          [pay*days,days*15,balance,Math.max(0,2000-balance),BigInt(Math.ceil(100000/pay))]);
      }
    }
  }
  const goal = monthlyPlan('bottle',c,100000);
  assert.deepEqual([goal.n,goal.net,goal.minutes,goal.fewer],[334n,100200,5010,100n]);
});

test('일요일 매장 근무는 네 시간 일당에 휴게와 출퇴근 시간을 반영한다', () => {
  const c = config('sunday');
  assert.deepEqual([c.job,c.prep,c.pay],[270,30,13000*4]);
  for (const days of [0,1,2,3,4,5]) {
    const plan = monthlyPlan('sunday',c,100000,days);
    assert.deepEqual([plan.net,plan.minutes,plan.required],[49000*days,60+300*days,3n]);
  }
  assert.equal(monthlyPlan('sunday',c,196001).required,5n);
});

test('중고 옷 판매는 한 벌당 현금 정산액에 판매 수량을 곱하고 회수비를 한 번 뺀다', () => {
  const c = config('closet');
  for (const [price,pay] of [[10000,1800],[20000,10600],[30000,19400]]) {
    assert.equal(pay,price*88/100-7000);
    for (const fixed of [0,9000]) {
      const needed = Math.ceil((100000+fixed)/pay);
      for (const n of [0,1,3,6,needed-1,needed]) {
        const p = monthlyPlan('closet',{...c,pay,fixed},100000,n);
        assert.deepEqual([p.net,p.minutes,p.required],[pay*n-fixed,n > c.exampleLimit ? null : 60,BigInt(needed)]);
      }
    }
  }
  assert.equal(monthlyPlan('closet',c,100000).required,10n);
});

test('토스 미니게임은 광고 수입이 없어도 쓴 돈과 시간이 남고 목표는 광고 금액으로 계산한다', () => {
  const c = config('minigame');
  for (const [amount,net] of [[0,-10000],[342,-9658],[30000,20000],[109999,99999],[110000,100000]]) {
    const p = monthlyPlan('minigame',c,100000,amount);
    assert.deepEqual([p.net,p.minutes,p.untilPayout],[net,480,null]);
  }
  const goal = monthlyPlan('minigame',c,100000);
  assert.deepEqual([goal.afterFees,goal.net,goal.durationPerUnit],[110000,100000,0]);
});

test('상품 포장은 일당과 점심값, 현장에 머무는 시간을 함께 바꾼다', () => {
  const c = config('packing');
  for (const [pay, cost, job, perDay, elapsed] of [[95000,8000,420,87000,480],[82500,3000,510,79500,570]]) {
    for (const days of [0,1,2,4]) {
      const p = monthlyPlan('packing',{...c,pay,cost,job},100000,days);
      assert.deepEqual([p.net,p.minutes,p.required],[perDay*days,60+elapsed*days,2n]);
    }
  }
});

test('직장인 엑셀 과외는 수업을 못 잡은 달에도 견적에 쓴 비용과 시간이 남는다', () => {
  const c = config('office');
  for (const job of [225,195]) {
    for (const [lessons,net] of [[0,-10000],[1,63000],[2,136000],[4,282000]]) {
      const p = monthlyPlan('office',{...c,job},100000,lessons);
      assert.deepEqual([p.net,p.minutes,p.required],[net,120+lessons*job,2n]);
    }
  }
  assert.equal(monthlyPlan('office',c,282001).required,5n);
});

test('무인카페는 재료비를 매출에 비례해 빼고 고정비까지 충당할 최소 매출을 구한다', () => {
  const c = config('cafe');
  assert.equal(c.materials,29);
  for (const [sales,fixed,net] of [[2300000,1150000,483000],[2260000,1050000,554600],
      [2180000,1150000,397800],[2450000,1050000,689500],[0,1150000,-1150000],[2300001,1150000,483000]]) {
    const p = monthlyPlan('cafe',{...c,fixed},null,sales);
    assert.deepEqual([p.net,p.minutes],[net,2700]);
  }
  for (const materials of [0,29,99]) {
    const cfg = {...c,materials};
    const needed = Math.ceil((1150000+100000)*100/(100-materials));
    const plan = monthlyPlan('cafe',cfg,100000);
    assert.equal(plan.required,BigInt(needed));
    assert.equal(plan.net,100000);
    assert.equal(monthlyPlan('cafe',cfg,null,needed-1).net,99999);
  }
});

test('숙소 청소는 퇴실 일정에 맞춰 실제로 다녀온 날만 교통비를 뺀다', () => {
  const c = config('checkout');
  for (const [n,net,minutes] of [[0,0,60],[2,44000,360],[4,88000,660],[5,110000,810]]) {
    const p = monthlyPlan('checkout',c,100000,n);
    assert.deepEqual([p.net,p.minutes,p.required],[net,minutes,5n]);
  }
  const p = monthlyPlan('checkout',{...c,cost:5000},100001);
  assert.deepEqual([p.n,p.net,p.minutes],[6n,120000,960]);
});

test('방송 시간과 후원 정산액은 독립적이고 치지직 몫은 이미 빠져 있다', () => {
  const c = config('live');
  for (const base of [20,28]) {
    for (const fixed of [0,20000]) {
      for (const income of [0,12000,14000]) {
        const p = monthlyPlan('live',{...c,base,fixed},null,income);
        assert.deepEqual([p.net,p.minutes],[income-fixed,base*60]);
      }
      assert.equal(monthlyPlan('live',{...c,base,fixed},100000).afterFees,100000+fixed);
    }
  }
});

test('빨래방은 그달 지출만 빼고 매장과의 거리에 따라 관리 시간만 바뀐다', () => {
  const c = config('laundry');
  const months = [[5434500,2544807,2889693],[5152500,2690071,2462429],[6194500,2480397,3714103],
                  [6422500,2652867,3769633],[7258000,2513805,4744195],[0,1723000,-1723000]];
  for (const [sales,fixed,net] of months) {
    for (const base of [13,25]) {
      const terms = {...c,fixed,base};
      const p = monthlyPlan('laundry',terms,null,sales);
      assert.deepEqual([p.net,p.minutes],[net,base*60]);
      assert.equal(monthlyPlan('laundry',terms,100000).afterFees,100000+fixed);
    }
  }
});

test('급식실은 출근한 날에만 일당과 교통비가 생기고 보건증 발급비는 한 번 뺀다', () => {
  const c = config('cafeteria');
  for (const [n,net,minutes] of [[0,0,60],[1,67000,390],[2,134000,720],[4,268000,1380]]) {
    const p = monthlyPlan('cafeteria',c,134000,n);
    assert.deepEqual([p.net,p.minutes,p.required],[net,minutes,2n]);
  }
  const p = monthlyPlan('cafeteria',{...c,fixed:3000},134000);
  assert.deepEqual([p.n,p.net,p.minutes],[3n,198000,1050]);
});

test('브런치 응원 수입은 글쓰기 시간과 독립적이며 결제 수수료를 두 번 빼지 않는다', () => {
  const c = config('brunch');
  for (const [income,fixed,base] of [[9000,0,8],[9000,0,16],[0,10000,8]]) {
    const terms = {...c,base,fixed};
    const p = monthlyPlan('brunch',terms,null,income);
    assert.deepEqual([p.net,p.minutes],[income-fixed,base*60]);
    assert.equal(monthlyPlan('brunch',terms,100000).afterFees,100000+fixed);
  }
});

test('붕어빵은 현금과 카드 지출을 모두 차감하고 월별 예시의 시간을 별도로 둔다', () => {
  const c = config('bungeo');
  const months = [[2193700,884500,290260,45,1018940],[5058000,2477000,256870,120,2324130],
                  [0,182240,0,1,-182240]];
  for (const [sales,cash,card,base,net] of months) {
    const terms = {...c,fixed:cash+card,base};
    const p = monthlyPlan('bungeo',terms,null,sales);
    assert.deepEqual([p.net,p.minutes],[net,base*60]);
    assert.equal(monthlyPlan('bungeo',terms,100000).afterFees,100000+cash+card);
  }
});

test('B마트는 같은 유급 12시간도 출근 횟수와 야간 가산에 따라 비용과 소요 시간이 다르다', () => {
  const c = config('bmart');
  for (const [pay,job,n,net,time] of [[41280,240,3,114840,960],[61920,360,2,117840,900],[43860,240,3,122580,960]]) {
    const terms = {...c,pay,job};
    const p = monthlyPlan('bmart',terms,net,n);
    assert.deepEqual([p.net,p.minutes,p.required],[net,time,BigInt(n)]);
    assert.equal(monthlyPlan('bmart',terms,net+1).required,BigInt(n+1));
  }
  assert.equal(monthlyPlan('bmart',c,null,0).minutes,60);
});

test('엑스퍼트 정산액에는 이미 결제 수수료와 이용 수수료가 반영됐다', () => {
  const c = config('expert');
  for (const [gross,fees,received] of [[0,0,0],[190000,29054,160946],[280000,42816,237184]]) {
    assert.equal(gross-fees,received);
    for (const base of [8,16]) {
      const terms = {...c,base,fixed:10000};
      const p = monthlyPlan('expert',terms,null,received);
      assert.deepEqual([p.net,p.minutes],[received-10000,base*60]);
      assert.equal(monthlyPlan('expert',terms,100000).afterFees,110000);
    }
  }
});

test('당근은 판매한 물건값에서 이번 달에 거래하느라 쓴 비용만 뺀다', () => {
  const c = config('local');
  for (const [amount,fixed,net] of [[0,3000,-3000],[3000,3000,0],[86000,0,86000],[135000,3000,132000]]) {
    for (const base of [4,8]) {
      const terms = {...c,base,fixed};
      const p = monthlyPlan('local',terms,null,amount);
      assert.deepEqual([p.net,p.minutes],[net,base*60]);
      assert.equal(monthlyPlan('local',terms,100000).afterFees,100000+fixed);
    }
  }
});

test('고시원은 청소 시간이 같아도 왕복 횟수만큼 비용과 시간이 달라진다', () => {
  const c = config('goshi');
  for (const [pay,job,n,net,time] of [[26000,120,14,364000,2160],[13000,60,28,364000,2580],[26000,120,12,312000,1860]]) {
    const terms = {...c,pay,job};
    const p = monthlyPlan('goshi',terms,net,n);
    assert.deepEqual([p.net,p.minutes,p.required],[net,time,BigInt(n)]);
    assert.equal(monthlyPlan('goshi',terms,net+1).required,BigInt(n+1));
    assert.equal(monthlyPlan('goshi',{...terms,cost:3000},null,n).net,net-3000*n);
  }
  assert.equal(monthlyPlan('goshi',c,null,0).minutes,60);
});

test('무인 프린트 가게는 매출표 합계와 같은 달 지출을 짝짓고 관리 시간은 따로 둔다', () => {
  const c = config('printshop');
  for (const [sales,fixed,net] of [[1347954,1804748,-456794],[3096210,1491383,1604827],
    [1873844,1701956,171888],[1943424,1606842,336582],[0,1701956,-1701956]]) {
    for (const base of [12,18,48]) {
      const terms = {...c,base,fixed};
      const p = monthlyPlan('printshop',terms,null,sales);
      assert.deepEqual([p.net,p.minutes],[net,base*60]);
      assert.equal(monthlyPlan('printshop',terms,100000).afterFees,100000+fixed);
    }
  }
});

test('기프티콘은 판매 수수료를 이미 뺀 금액에서 추가 지출만 빼고 응모 시간은 따로 센다', () => {
  const c = config('coupon');
  for (const [received,fixed,net] of [[0,0,0],[0,500,-500],[1400-14,0,1386],[4300+4620,0,8920],[17400-128,500,16772]]) {
    for (const base of [15,1]) {
      const terms = {...c,base,fixed};
      const p = monthlyPlan('coupon',terms,null,received);
      assert.deepEqual([p.net,p.minutes],[net,base*60]);
      assert.equal(monthlyPlan('coupon',terms,100000).afterFees,100000+fixed);
    }
  }
});

test('카페 마감 근무는 이동 시간과 교통비를 출근한 횟수만큼 더한다', () => {
  const c = config('barista');
  for (const [n,net,time] of [[12,462000,2940],[14,539000,3420],[16,616000,3900]]) {
    const p = monthlyPlan('barista',c,net,n);
    assert.deepEqual([p.net,p.minutes,p.required],[net,time,BigInt(n)]);
    assert.equal(monthlyPlan('barista',c,net+1).required,BigInt(n+1));
    const bus = monthlyPlan('barista',{...c,prep:60,cost:3000},null,n);
    assert.deepEqual([bus.net,bus.minutes],[net-3000*n,time+30*n]);
  }
  assert.equal(monthlyPlan('barista',c,null,0).minutes,60);
});

test('모니머니는 이번 달 적립금에서 추가 지출만 빼고 활동 시간은 따로 입력한다', () => {
  const c = config('monimo');
  for (const amount of [0,4622,4442,6594]) {
    for (const base of [1,2,3]) {
      const terms = {...c,base,fixed:1000};
      const p = monthlyPlan('monimo',terms,null,amount);
      assert.deepEqual([p.net,p.minutes],[amount-1000,base*60]);
      assert.equal(monthlyPlan('monimo',terms,100000).afterFees,101000);
    }
  }
});

test('여행 예약 수수료는 지급 예정 누계와 구분하고 새로 쓴 돈을 차감한다', () => {
  const c = config('triplink');
  for (const [amount,fixed,net] of [[0,0,0],[1562,2000,-438],[3520,20000,-16480],[39964,0,39964],[1851,0,1851]]) {
    for (const base of [2,4]) {
      const terms = {...c,base,fixed};
      const p = monthlyPlan('triplink',terms,null,amount);
      assert.deepEqual([p.net,p.minutes],[net,base*60]);
      assert.equal(monthlyPlan('triplink',terms,100000).afterFees,100000+fixed);
    }
  }
});

test('준비한 재고와 두 반의 정원을 넘으면 월수입만 계산하고 총시간과 시급은 보류한다', () => {
  for (const [id, limit, hours] of [['market',12,14], ['closet',6,1], ['boardclass',52,20]]) {
    const c = config(id);
    const atLimit = monthlyPlan(id, c, null, limit);
    assert.equal(atLimit.minutes, hours * 60);
    assert.equal(atLimit.timeNote, '');
    const target = atLimit.net + 1;
    for (const volume of [null, limit + 1]) {
      const p = monthlyPlan(id, c, target, volume);
      assert.equal(p.n, BigInt(limit + 1));
      assert.ok(p.net >= target);
      assert.equal(p.minutes, null);
      assert.equal(p.hourly, null);
      assert.ok(p.timeNote);
      const revised = monthlyPlan(id, {...c,base:24}, target, volume, c);
      assert.equal(revised.minutes, 1440);
      assert.equal(revised.hourly, p.net / 24);
      assert.equal(revised.timeNote, '');
    }
  }
  // A new article uses the same rule by declaring the scope, without adding its slug to calc.js.
  const next = {...config('market'),exampleLimit:8};
  assert.equal(monthlyPlan('newjob', next, null, 9).hourly, null);
  assert.equal(monthlyPlan('newjob', {...next,baseScope:'month'}, null, 9).minutes, 840);
  const market = monthlyPlan('market', config('market'), 500000);
  assert.deepEqual([market.n,market.net,market.hourly], [77n,504000,null]);
  for (const id of ['course','ebook','paperbook']) {
    const c = config(id);
    assert.equal(monthlyPlan(id, c, null, c.exampleLimit + 1).minutes, c.base * 60);
  }
});

test('월 목표와 노션 지급 기준에 못 미친 금액을 반올림해서 달성한 것처럼 표시하지 않는다', () => {
  const c = config('notion');
  assert.equal(monthlyPlan('notion', c, null, 2).keepFraction, false);
  assert.equal(monthlyPlan('notion', c, 24394, 2).keepFraction, true);
  assert.equal(monthlyPlan('notion', c, 24394, 3).keepFraction, false);
  const near = {...c, price:2.94, rate:1593.67};
  const p = monthlyPlan('notion', near, null, 11);
  assert.deepEqual([Math.round(p.afterFees),p.reached,p.keepFraction],[40000,false,true]);
  assert.equal(monthlyPlan('notion', {...near, rate:1593.68}, null, 11).keepFraction, false);
  assert.equal(monthlyPlan('zepeto', config('zepeto'), 32, 1).keepFraction, true);
  assert.equal(monthlyPlan('zepeto', config('zepeto'), null, 1).keepFraction, false);
});

test('목표를 입력하는 동안 계산만 바꾸고 유효한 입력이 끝나면 한 번 저장한다', () => {
  const writes = [];
  const editor = monthlyPlan.goalEditor(500000, value => writes.push(value));
  for (const text of ['2','20','200','2000','20000','200000','2000000','20000000','200000000']) {
    editor.preview(text);
  }
  editor.commit();
  assert.equal(editor.value, 500000);
  assert.deepEqual(writes, []);
  for (const text of ['', '0', '-1', '100,00', '5e6', '100,000,001']) {
    editor.preview(text);
    editor.commit();
    assert.equal(editor.value, 500000);
  }
  editor.preview('123,456');
  assert.equal(editor.value, 123456);
  assert.deepEqual(writes, []);
  editor.commit();
  editor.commit();
  assert.deepEqual(writes, [123456]);
  editor.preview('100,000,000');
  editor.restore(300000);
  editor.commit();
  assert.equal(editor.value, 300000);
  editor.commit(null);
  editor.preview('100,000,001');
  editor.commit();
  assert.equal(editor.value, null);
  assert.deepEqual(writes, [123456,null]);
});
