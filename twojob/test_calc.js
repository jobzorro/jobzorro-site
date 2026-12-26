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
  shorts:[360000,1080], pet:[96000,480], notion:[24394,1220],
  cleaning:[120000,600], excel:[62664,420], stock:[7860,360]
};
test('원고별 초기 정산액과 투입 시간', () => {
  for (const [slug, expected] of Object.entries(cases)) {
    const c = config(slug);
    const result = monthlyPlan(slug, c, null, c.quantity);
    assert.deepEqual([Math.round(result.net),result.minutes],expected,slug);
    assert.equal(result.required, null);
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
