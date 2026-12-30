(() => {
  'use strict';
  // Keep the cent-denominated price, two-decimal exchange rate and both
  // percentage fees exact through the ceiling division for a monthly goal.
  function monthlyPlan(id, cfg, goal, volume = null, example = cfg) {
    if (cfg.kind === 'clip-points') return null;
    const scale = 100000000n;
    const exchange = BigInt(Math.round((cfg.rate ?? 0) * 100));
    const zem = id === 'zepeto';
    const principal = id === 'notion'
      ? (BigInt(Math.round(cfg.price * 100)) * 92n - 4000n) * exchange * 99n
      : zem ? 106n * exchange * scale / (5000n * 100n) : BigInt(cfg.pay) * scale;
    // A café's material purchases vary with gross sales, even in goal mode.
    const cafe = id === 'cafe';
    const margin = cafe ? (100n - BigInt(cfg.materials)) * scale / 100n : principal - BigInt(cfg.cost) * scale;
    const fixed = BigInt(cfg.fixed) * scale;
    const target = BigInt(goal ?? 0) * scale + fixed;
    const required = goal !== null && margin > 0n ? (target + margin - 1n) / margin : null;
    const n = volume === null ? required : BigInt(volume);
    if (n === null) return null;

    const durationPerUnit = cfg.prep + cfg.job + cfg.extra;
    // Zero pupils represents a month with no classes or spending. A target still includes the full cost of reopening.
    const classByStudent = id === 'boardclass';
    const closed = classByStudent && n === 0n;
    // Some fixed hours cover only the initial stock or the two listed classes.
    // A sales record for e.g. a published book is not a production limit.
    const outsideBatch = example.baseScope === 'batch'
      && n > example.exampleLimit && cfg.base === example.base;
    const timeNote = outsideBatch ? (classByStudent ? '추가 수업 시간 미정' : '추가 준비 시간 미정') : '';
    const minutes = outsideBatch ? null : closed ? 0 : cfg.base * 60 + Number(n) * durationPerUnit;
    const total = closed ? 0n : margin * n - fixed;
    const unscale = v => Number(v) / Number(scale);
    // Round down after applying the percentage once to the whole month's sales.
    const net = cafe ? Number(margin * n / scale - BigInt(cfg.fixed)) : unscale(total);
    const gap = BigInt(goal ?? 0) * scale - total;
    const shortage = v => v > 0n ? (v + scale - 1n) / scale : 0n;
    const fewer = classByStudent && n === 1n ? BigInt(goal ?? 0) : shortage(gap + margin);
    // Previous unpaid earnings count toward payout eligibility, never toward this month's profit.
    const afterFees = unscale(principal * n);
    // ZEPETO checks the confirmed balance in ZEM, independent of the USD/KRW rate.
    const balance = cfg.threshold ? (cfg.prior ?? 0) + (zem ? Number(n) : afterFees) : null;
    const untilPayout = balance === null ? null : Math.max(0, cfg.threshold - balance);
    // Rounding must not turn a near miss into a met goal or a payable Notion balance.
    const reached = principal * n >= 40000n * scale;
    const keepFraction = (goal !== null && gap > 0n && Math.round(net) === goal)
      || (id === 'notion' && !reached && Math.round(afterFees) === 40000);
    return { n, required, minutes, timeNote, durationPerUnit, net, afterFees, balance, untilPayout,
      unitPay: unscale(principal), margin: unscale(margin), hourly: minutes > 0 ? net * 60 / minutes : null,
      remaining: shortage(gap), fewer, reached, keepFraction };
  }

  // Books and shoes incur packing or delivery costs only at dispatch.
  // If the combined unit cost changes, the upfront share is unknown.
  function inventoryCashFlow(slug, example, cfg, plan) {
    if (plan.n > example.exampleLimit) return null;
    const prepaid = slug === 'market' || slug === 'scrub';
    if (!prepaid && (!['used', 'resale'].includes(slug) || cfg.cost !== example.cost)) return null;
    const left = example.exampleLimit - Number(plan.n);
    const upfront = prepaid ? cfg.cost : slug === 'resale' ? 175000 : 1000;
    return { left, cash: plan.net - left * upfront };
  }

  // Npay activity rewards for the three 2027 reporting periods. Cash goals never use these points.
  function clipPlan({medium, counts}) {
    if (!['video', 'post'].includes(medium) || !Array.isArray(counts) || counts.length !== 3 ||
        !counts.every(n => Number.isInteger(n) && n >= 0 && n <= 999)) return null;
    const minimum = medium === 'video' ? 3 : 5;
    const completed = counts.filter(n => n >= minimum).length;
    return { minimum, completed, total: counts.reduce((a,b) => a+b, 0),
      points: [0, 20000, 50000, 90000][completed] };
  }

  const isGoal = n => Number.isInteger(n) && n > 0 && n <= 100000000;
  function parseGoal(text) {
    const raw = text.trim();
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(raw)) return null;
    const value = Number(raw.replaceAll(',', ''));
    return isGoal(value) ? value : null;
  }
  // A valid prefix is useful for live results, but it must never replace the saved goal.
  function goalEditor(initial, persist) {
    let saved = initial;
    return {
      value: initial,
      restore(value) { this.value = saved = value; },
      preview(text) { this.value = parseGoal(text) ?? saved; },
      commit(value = this.value) {
        if (value === saved) {
          this.value = saved;
          return;
        }
        this.restore(value);
        persist(value);
      }
    };
  }

  if (typeof document === 'undefined') {
    module.exports = monthlyPlan;
    module.exports.clipPlan = clipPlan;
    module.exports.goalEditor = goalEditor;
    module.exports.inventoryCashFlow = inventoryCashFlow;
    return;
  }
  const calculator = document.querySelector('#read #calculator');
  if (!calculator) return;
  const find = selector => calculator.querySelector(selector);
  const all = selector => Array.from(calculator.querySelectorAll(selector));
  const articles = JSON.parse(document.getElementById('tj-data').textContent);
  const slug = document.querySelector('#read').dataset.slug;
  const current = articles.find(meta => meta.slug === slug);
  const unit = current.calc.unit;
  const byAmount = unit === '원';
  const byDay = unit === '일';
  const fields = all('#monthSettings input');
  const quantity = find('#monthlyCount');
  const custom = find('#monthlyGoal');
  const goalStore = 'jz:jobs:monthGoal.v1';
  const viewStore = 'jz:jobs:view.v2';
  const termsStore = id => 'jz:jobs:inputs.v2:' + id;
  const format = n => n.toLocaleString('ko-KR');
  const won = n => format(Math.round(n) || 0) + '원';
  const exactWon = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 8 }) + '원';
  const payout = (plan, amount = plan.net) => plan.keepFraction ? exactWon(amount) : won(amount);
  const shortMoney = n => n === 100000000 ? '1억 원' : n % 10000 ? won(n) : format(n / 10000) + '만 원';
  const pressed = (button, flag) => button.setAttribute('aria-pressed', String(flag));
  function output(id, text) {
    const node = find('#' + id);
    if (id !== 'monthlyNet' && id !== 'monthlyPoints') {
      node.textContent = text;
      return;
    }
    // 단위만 작게 표시한다. 원 미만의 차이가 있어도 계산 결과 그대로 읽힌다.
    const unit = document.createElement('small');
    unit.textContent = text.slice(-1);
    const amount = text.slice(0, -1);
    node.style.setProperty('--digits', Math.max(6, amount.length));
    node.replaceChildren(amount, unit);
  }
  const duration = minutes => {
    if (minutes > 0 && minutes < 1) return '1분 미만';
    const total = Math.round(minutes);
    const hours = Math.floor(total / 60), mins = total % 60;
    return [hours ? format(hours) + '시간' : '', (mins || !hours) ? mins + '분' : ''].filter(Boolean).join(' ');
  };

  const warnings = new Set();
  function warn(message) {
    warnings.add(message);
    find('#storageNote').hidden = false;
    output('storageNote', [...warnings].join(' '));
  }
  function read(space, key) {
    try { return window[space].getItem(key); } catch { return null; }
  }
  function write(space, key, value) {
    try {
      if (value === null) window[space].removeItem(key);
      else window[space].setItem(key, value);
      return true;
    } catch { return false; }
  }
  function storeTab(key, value) {
    if (!write('sessionStorage', key, value)) {
      warn('탭 저장이 제한되어 글을 옮기면 물량과 작업 조건이 초기화될 수 있어요.');
    }
  }
  function savedGoal() {
    const fallback = read('sessionStorage', goalStore);
    const raw = fallback ?? read('localStorage', goalStore);
    if (fallback !== null) warn('브라우저 저장이 제한되어 목표 변경은 이 탭에만 적용돼요.');
    return isGoal(Number(raw)) ? Number(raw) : null;
  }
  const editor = goalEditor(savedGoal(), saveGoal);
  let transientGoal = false;
  function saveGoal(value) {
    if (value !== null) storeTab(viewStore, 'goal');
    transientGoal = false;
    const raw = value === null ? null : String(value);
    if (write('localStorage', goalStore, raw)) {
      write('sessionStorage', goalStore, null);
    } else if (write('sessionStorage', goalStore, raw ?? '')) {
      warn('브라우저 저장이 제한되어 목표 변경은 이 탭에만 적용돼요.');
    } else {
      transientGoal = true;
      warn('목표 변경은 현재 화면에서만 유지돼요. 다른 글에는 반영되지 않을 수 있어요.');
    }
  }
  const defaults = meta => {
    const c = meta.calc;
    if (c.kind === 'clip-points') return { medium: 'video', counts: [0,0,9] };
    const prep = c.prep ?? 0, extra = c.extra ?? 0;
    const cfg = { quantity: c.quantity, fixed: c.fixed, cost: c.cost, base: c.base,
      job: c.minutes - prep - extra, prep, extra };
    if (meta.slug === 'cafe') return { ...cfg, pay:c.pay, materials:c.materials };
    if (meta.slug === 'zepeto') return { ...cfg, rate:c.rate, prior:c.prior, threshold:c.threshold };
    if ((c.unit === '원' || meta.slug === 'art' || meta.slug === 'bottle') && c.threshold) return { ...cfg, pay: c.pay, prior: c.prior ?? 0, threshold: c.threshold };
    if (meta.slug === 'notion') return { ...cfg, price: c.price, rate: c.rate };
    return { ...cfg, pay: c.pay };
  };
  // Compare using each article's own inputs, never the current article's rates.
  function load(meta) {
    const cfg = defaults(meta);
    let saved;
    try { saved = JSON.parse(read('sessionStorage', termsStore(meta.slug))); } catch { return cfg; }
    if (!saved) return cfg;
    if (meta.calc.kind === 'clip-points') return clipPlan(saved) ? saved : cfg;
    for (const key of Object.keys(cfg)) {
      if (['원', '젬'].includes(meta.calc.unit) && ['pay','cost','job','prep','extra'].includes(key)) continue;
      if (key === 'threshold' && meta.slug !== 'blog') continue;
      const value = saved[key];
      const decimal = ['base', 'rate', 'price'].includes(key);
      const max = { base: 744, materials: 99, rate: 100000, price: 9999, job: 10080, prep: 10080,
        extra: 10080, threshold: 10000000, quantity: meta.calc.unit === '원' ? 100000000 : 1000000 }[key] ?? 100000000;
      const min = { price: .99, rate: 1, threshold: 50000 }[key] ?? 0;
      if (!Number.isFinite(value) || value < min || value > max) return defaults(meta);
      if (decimal ? Math.abs(value * 100 - Math.round(value * 100)) > 1e-6 : !Number.isInteger(value)) {
        return defaults(meta);
      }
      cfg[key] = value;
    }
    return cfg;
  }
  const changed = (meta, cfg) => Object.entries(defaults(meta)).some(([key, value]) => cfg[key] !== value);
  const source = (meta, cfg) => {
    if (!changed(meta, cfg)) return '예시';
    return ['ice', 'course', 'petride', 'imports', 'zepeto', 'caddie', 'store', 'app', 'home', 'resale', 'futsal', 'notes',
      'carwash', 'sponsor', 'premium', 'scooter', 'scrub', 'contest', 'tutor', 'study', 'towncar', 'dress', 'mingle', 'consign', 'giftdesk', 'invite', 'kakao',
      'dish', 'cardnews', 'dance', 'haul', 'proofread', 'boardclass', 'pcclean', 'slides', 'paperbook', 'packing', 'office', 'cafe', 'sunday', 'closet', 'minigame', 'archive', 'voice', 'bottle', 'checkout', 'live', 'laundry', 'cafeteria', 'brunch', 'bungeo', 'bmart', 'expert', 'local', 'goshi', 'printshop', 'coupon', 'barista', 'monimo', 'triplink'].includes(meta.slug) ? '선택한 조건' : '직접 입력';
  };
  function loadFields(cfg) {
    quantity.value = cfg.quantity;
    for (const field of fields) field.value = cfg[field.name];
  }
  let mode = 'volume';
  let manual = false;
  function goalControls() {
    const goal = editor.value;
    find('#customRow').hidden = !manual;
    pressed(find('#customButton'), manual);
    find('#customButton').setAttribute('aria-expanded', String(manual));
    for (const b of all('[data-goal]')) pressed(b, !manual && Number(b.dataset.goal) === goal);
    output('remembered', goal === null ? '직접 입력 가능' : '목표 ' + shortMoney(goal));
    find('#clearGoal').hidden = goal === null;
  }
  function chooseMode(value, remember = true) {
    if (remember) editor.commit();
    const goal = editor.value;
    mode = value;
    if (remember && (mode === 'volume' || goal !== null)) storeTab(viewStore, mode);
    find('#volumeBox').hidden = mode !== 'volume';
    find('#goalBox').hidden = mode !== 'goal';
    for (const b of all('[data-method]')) pressed(b, b.dataset.method === mode);
    manual = goal !== null && !all('[data-goal]').some(b => Number(b.dataset.goal) === goal);
    custom.value = goal === null ? '' : format(goal);
    update();
  }

  // These are the schedules in the articles. Allow readers to try other schedules.
  function scheduleNote(meta, plan, cfg) {
    const count = plan.n;
    if (meta.slug === 'voice') {
      // A conversation must fit into one evening, even if the unused minutes add up to another take.
      const perEvening = Math.floor(60 / plan.durationPerUnit);
      const max = perEvening * 8;
      if (count <= max) return '';
      return perEvening ? '저녁 한 시간에 ' + perEvening + '회씩, 4주 동안 매주 이틀이면 ' + max + '회까지 가능해요. 더 하려면 다른 날에도 시간을 내야 해요.'
        : '대기와 녹음을 합치면 한 번에 한 시간이 넘어요. 더 긴 시간이 필요해요.';
    }
    if (meta.slug === 'bottle') {
      if (count > 31n) return '한 달은 길어도 31일이에요. 지금 적립액으로 이 일수를 한 달에 채울 수 없어요.';
      const eligibility = plan.untilPayout ? '환전 기준까지 ' + won(plan.untilPayout) + ' 남았어요.' : '환전 신청 기준을 채워요.';
      return '누적 ' + format(plan.balance) + 'P · ' + eligibility +
        (count > meta.calc.exampleLimit ? ' ' + meta.calc.exampleNote : '');
    }
    if (meta.slug === 'art') {
      const capacity = Math.floor(240 / plan.durationPerUnit);
      const balance = '출금 전 잔액 ' + won(plan.balance) + ' · ' + (plan.untilPayout
        ? '출금 기준까지 ' + won(plan.untilPayout) + ' 남아요.' : '출금 기준을 채워요.');
      return balance + (count > capacity ? ' 한 달에 그림 작업을 네 시간만 한다면 ' + capacity + '건까지 마칠 수 있어요.' : '');
    }
    if (meta.slug === 'stay') {
      const two = cfg.pay === meta.calc.pay && cfg.cost === meta.calc.cost;
      const one = cfg.pay === 58065 && cfg.cost === 8000;
      if (one) return count > 8 ? '1박씩 받아도 네 주 동안 금·토요일에 받을 수 있는 손님은 여덟 팀까지예요.' : '';
      if (!two) return count > 4 ? '금·토요일 밤만 4주간 빌려주면 2박씩 네 팀, 1박씩 여덟 팀까지 받아요.' : '';
    }
    if (meta.slug === 'serial' && [857, 670].includes(cfg.pay)) {
      if (count >= 10n) return '한 편에 1천 원이면 이번 달 판매만으로 출금 기준 1만 원을 채워요.';
      return '한 편에 1천 원이고 이전 잔액이 없다면 출금 기준까지 ' + (10n - count) + '건 더 팔려야 해요.';
    }
    const {exampleLimit, exampleNote} = meta.calc;
    if (meta.slug === 'slides') {
      const limit = Math.floor(32 * 60 / plan.durationPerUnit);
      return count > limit ? '4주 동안 작업에 쓸 수 있는 시간이 32시간이면 ' +
        (limit ? '지금 조건으로 ' + limit + '건까지 마칠 수 있어요.' : '한 건도 끝내기 어려워요.') + ' 견적 시간은 따로 필요해요.' : '';
    }
    if (meta.slug === 'proofread') {
      const limit = Math.floor(24 * 60 / plan.durationPerUnit);
      return count > limit ? '4주에 24시간이면 지금 조건으로 ' + limit + '건까지 마칠 수 있어요. 사흘 마감이 겹치는지도 확인하세요.' : '';
    }
    if (meta.calc.unit === '일' && count > 31) return '한 달은 길어도 31일이에요. 이 근무 일수는 한 달에 채울 수 없어요.';
    if (meta.slug === 'goshi') {
      if (count > 28n) return '4주 동안 매일 한 번씩 청소해도 28회예요. 필요한 횟수가 이 일정을 넘어요.';
      if (cfg.job === 120 && count > 14n) return '4주 동안 두 시간씩 청소하는 예시의 횟수를 넘어요. 월수금은 12회, 격일은 14회예요.';
      if (cfg.job === 120 && count > 12n) return '4주 동안 월수금에만 일하면 12회예요. 격일로 일하면 14회까지 가능해요.';
    }
    if (meta.slug === 'bmart' && cfg.job === 360 && count > 2n) {
      return '6시간씩 두 번이면 유급 12시간이에요. 더 일하려면 다른 날에도 근무를 확정받아야 해요.';
    }
    if (meta.slug === 'archive' && cfg.pay === 100000 && cfg.job === 540 && count > 1n) {
      return '가정역 공고는 하루만 모집했어요. 이틀 이상 일하려면 다른 일자리도 구해야 해요.';
    }
    return exampleLimit !== undefined && count > exampleLimit ? exampleNote : '';
  }
  const compareFilter = find('#compareFilter');
  function filterComparison() {
    const normalize = text => text.toLowerCase().replace(/\s+/g, '');
    const term = normalize(compareFilter.value);
    let matches = 0;
    for (const link of all('#compareRows a')) {
      link.hidden = !normalize(link.querySelector('b').textContent).includes(term);
      if (!link.hidden) matches++;
    }
    find('#noMatch').hidden = !term || matches > 0;
  }
  compareFilter.addEventListener('input', filterComparison);

  function comparison(cfg, valid, waiting) {
    const goal = editor.value;
    const root = find('#compareRows');
    root.replaceChildren();
    output('compareMode', waiting ? '목표 월수입을 정하면 같은 목표로 비교할 수 있어요.'
      : mode === 'goal' ? '목표 ' + shortMoney(goal) + '을 남기려면 필요한 물량이나 비용 차감 전 수입이에요. 현금으로 찾을 수 없는 포인트는 제외해요.'
      : '각 글에 입력한 조건으로 계산했어요. 장부상 남은 돈과 중고 판매대금, 현금으로 찾을 수 없는 포인트는 세전 월수입과 구분해 표시해요.');
    compareFilter.hidden = waiting;
    find('#noMatch').hidden = true;
    if (waiting) return;
    for (const meta of [current, ...articles.filter(a => a !== current)]) {
      const here = meta === current;
      const values = here ? cfg : load(meta);
      const row = document.createElement(here ? 'div' : 'a');
      if (!here) row.href = '/twojob/' + encodeURIComponent(meta.slug) + '/#calculator';
      const name = document.createElement('b');
      name.textContent = meta.title + (here ? ' · 지금 읽는 글' : ' ↗');
      const result = document.createElement('span');
      if (here && !valid) result.textContent = '입력값을 확인해 주세요.';
      else if (meta.calc.kind === 'clip-points') {
        const points = clipPlan(values).points;
        result.textContent = '2027년 선발 시 Npay ' + format(points) + 'P · 현금 월수입에서 제외';
      } else {
        const plan = monthlyPlan(meta.slug, values, goal, mode === 'goal' ? null : values.quantity, meta.calc);
        if (meta.slug === 'zepeto') {
          result.textContent = source(meta, values) + ' · ' + (mode === 'goal'
            ? format(plan.n) + '젬 필요 · 작업량 추정 불가'
            : '세전 환산 ' + payout(plan) + ' · ' + duration(plan.minutes) + ' · 잔액 ' + format(plan.balance) + '젬');
        } else if (meta.calc.unit === '원') {
          result.textContent = source(meta, values) + ' · ' + (mode === 'goal'
            ? ({dance: '대여 수입 ', kakao: '세전 정산액 ', consign: '광고비 빼기 전 수익 ', study: '매출 ', triplink: '예약 수수료 ', monimo: '적립금 ', printshop: '매출표 합계 ', coupon: '쿠폰 정산액 ', local: '판매대금 ', expert: '세전 정산액 ', bungeo: '매출 ', brunch: '세전 응원 수입 ', laundry: '매출 ', live: '세전 후원 수입 ', cafe: '매출 ', towncar: '대여 정산액 ', ice: '매출 ', petride: '운행 정산액 ', imports: '주문 수익 ', app: '광고 수입 ', minigame: '광고 수입 ', notes: '판매 수익 ', contest: '상금 적립액 '}[meta.slug] || '비용을 빼기 전 ') + won(plan.afterFees) + ' 필요 · 작업량 추정 불가'
            : (meta.slug === 'monimo' ? '지출을 뺀 적립금 ' : meta.slug === 'printshop' ? '장부상 남은 돈 ' : meta.slug === 'local' ? '비용 뺀 판매대금 ' : '세전 ') + won(plan.net) + (['dance', 'study', 'towncar', 'cafe', 'laundry', 'printshop'].includes(meta.slug) ? ' · 관리 ' : ' · ') + duration(plan.minutes));
        } else result.textContent = source(meta, values) + ' · ' + (plan
          ? format(plan.n) + meta.calc.unit + ' · ' + payout(plan)
            + (plan.timeNote ? ' · ' + plan.timeNote
              : (meta.slug === 'parking' ? ' · 관리 ' : ' · ') + duration(plan.minutes))
            + (plan.minutes > 744 * 60 ? ' (한 달 초과)' : '')
          : '남는 돈이 없어 목표를 채울 수 없어요.');
        const note = plan && scheduleNote(meta, plan, values);
        if (note) result.textContent += ' · ' + note;
      }
      row.append(name, result);
      root.append(row);
    }
    filterComparison();
  }
  function breakdown(cfg, plan) {
    const root = find('#breakdown');
    const entries = [];
    const incomeLabel = {dish: '세전 급여 합계', cardnews: '정산액 합계',
      giftdesk: '접수 보수 합계', invite: '정산액 합계', dress: '예식 보수 합계', mingle: '진행 보수 합계', tutor: '월 과외비 합계', scooter: '세전 운반 보수', scrub: '수수료 뺀 판매 대금',
      carwash: '세전 세차비 합계', sponsor: '세전 원고료 합계', premium: '수수료 뺀 구독료 합계',
      futsal: '세전 진행비 합계', resale: '수수료와 부가세 뺀 정산액 합계',
      store: '공제 전 급여 합계', home: '촬영 적립액 합계', art: '수수료를 뺀 그림값 합계', stay: '숙박 정산액 합계',
      handler: '세전 보상 합계', market: '결제 수수료 뺀 판매액', serial: '작가 몫 합계',
      shopper: '현금 조사비 합계', snap: '공제 전 촬영비 합계', used: '수수료·배송비 뺀 정산액'}[slug];
    if (slug === 'notion') {
      const usd = Number(plan.n) * cfg.price;
      entries.push(['월 판매액', usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' })]);
    }
    if (slug === 'zepeto') {
      entries.push(['1젬당 환산액', exactWon(plan.unitPay)],
        [mode === 'goal' ? '필요한 확정 수익' : '이달에 확정된 수익', format(plan.n) + '젬'],
        ['원화 환산액', payout(plan, plan.afterFees)], ['이번 달 지출', won(cfg.fixed)], ['세전 환산 수입', payout(plan)]);
      if (mode === 'volume') entries.push(['이전 잔액', format(cfg.prior) + '젬'],
        ['출금 전 잔액', format(plan.balance) + '젬'], ['이번 달에 쓴 시간', duration(plan.minutes)]);
    } else if (['cafeteria', 'bmart', 'goshi', 'barista'].includes(slug)) {
      entries.push(['한 번 받는 일당', won(plan.unitPay)], ['일당 합계', won(plan.afterFees)],
        ['왕복 교통비 합계', won(cfg.cost * Number(plan.n))], ['그 밖의 월 지출', won(cfg.fixed)],
        ['세전 월수입', won(plan.net)], [slug === 'bmart' ? '근무·휴게·이동' : '근무와 이동', duration(plan.durationPerUnit * Number(plan.n))],
        [slug === 'barista' ? '구직과 일정 조율' : slug === 'cafeteria' ? '공고 찾기와 연락' : '공고 확인과 지원', duration(cfg.base * 60)]);
    } else if (slug === 'checkout') {
      entries.push(['한 번 받는 청소비', won(plan.unitPay)], ['청소비 합계', won(plan.afterFees)],
        ['교통비 등 매번 쓴 돈 합계', won(cfg.cost * Number(plan.n))], ['그 밖의 월 지출', won(cfg.fixed)],
        ['세전 월수입', won(plan.net)], ['청소·세탁·왕복', duration(plan.durationPerUnit * Number(plan.n))],
        ['일정 확인과 연락', duration(cfg.base * 60)]);
    } else if (slug === 'bottle') {
      entries.push(['하루 적립액', won(plan.unitPay)], ['이번 달 적립액', won(plan.afterFees)],
        ['교통비 등 하루 지출 합계', won(cfg.cost * Number(plan.n))], ['그 밖의 월 지출', won(cfg.fixed)],
        ['이번 달 적립액에서 지출을 뺀 금액', won(plan.net)], ['이전 잔액', format(cfg.prior) + 'P'],
        ['환전 전 누적액', format(plan.balance) + 'P'], ['환전 신청 기준', format(cfg.threshold) + 'P'],
        ['추가로 들인 시간', duration(plan.minutes)]);
    } else if (slug === 'voice') {
      entries.push(['녹음 한 번당 보수', won(plan.unitPay)], ['녹음료 합계', won(plan.afterFees)],
        ['녹음별 지출 합계', won(cfg.cost * Number(plan.n))], ['장비와 송금 등 월 지출', won(cfg.fixed)],
        ['세전 월수입', won(plan.net)], ['실제 녹음', duration(cfg.job * Number(plan.n))],
        ['대기와 점검', duration(cfg.prep * Number(plan.n))], ['신청과 안내 확인', duration(cfg.base * 60)]);
    } else if (slug === 'sunday') {
      entries.push(['하루 일당', won(plan.unitPay)], ['급여 합계', won(plan.afterFees)],
        ['교통비 등 합계', won(cfg.cost * Number(plan.n))], ['그 밖의 월 지출', won(cfg.fixed)],
        ['세전 월수입', won(plan.net)], ['이동·휴식·근무', duration(plan.durationPerUnit * Number(plan.n))],
        ['공고 확인과 지원', duration(cfg.base * 60)]);
    } else if (slug === 'closet') {
      entries.push(['한 벌당 현금 정산액', won(plan.unitPay)], ['판매 정산액 합계', won(plan.afterFees)],
        ['회수비 등 한 달 지출', won(cfg.fixed)], ['세전 월수입', won(plan.net)]);
      entries.push(['준비 시간', plan.timeNote || duration(plan.minutes)]);
    } else if (slug === 'cafe') {
      entries.push([mode === 'goal' ? '필요한 매출' : '월 매출', won(plan.afterFees)],
        ['재료비 ' + cfg.materials + '%', won(plan.afterFees - cfg.fixed - plan.net)],
        ['월세 등 재료비 외 지출', won(cfg.fixed)], ['세전 월수입', won(plan.net)]);
      if (mode === 'volume') entries.push(['관리와 이동', duration(plan.minutes)]);
    } else if (byAmount) {
      const measure = ['monimo','triplink','printshop','coupon','expert','local','brunch','bungeo','live','laundry','dance','kakao','consign','study','towncar','ice','imports','petride','app','minigame','notes','contest'].includes(slug) ? (mode === 'goal' ? '필요한 ' : '') + calculator.dataset.measure
        : mode === 'goal' ? '비용을 빼기 전 필요한 수입' : '이번 달 수입';
      entries.push([measure, won(plan.afterFees)],
        ['이번 달 비용', won(cfg.fixed)], [slug === 'monimo' ? '지출을 뺀 적립금' : slug === 'printshop' ? '장부상 남은 돈' : slug === 'local' ? '비용 뺀 판매대금' : '세전 월수입', won(plan.net)]);
      if (mode === 'volume') {
        if (cfg.threshold) entries.push(['이전 잔액', won(cfg.prior)], ['누적 잔액', won(plan.balance)],
          [['notes', 'contest'].includes(slug) ? '출금에 필요한 최소 잔액' : '최소 지급액', won(cfg.threshold)]);
        entries.push(['이번 달에 쓴 시간', duration(plan.minutes)]);
      }
    } else if (slug === 'paperbook') {
      entries.push(['한 권당 인세', won(plan.unitPay)], ['그달 판매분 인세', won(plan.afterFees)],
        ['홍보비와 직접 산 책값 등', won(cfg.fixed)], ['세전 월수입', won(plan.net)],
        ['책을 만들고 알린 시간', duration(plan.minutes)]);
    } else if (slug === 'boardclass') {
      entries.push(['학생 한 명당 4주 강사료', won(plan.unitPay)], ['강사료 합계', won(plan.afterFees)],
        ['교통비와 게임 구입비 등', won(plan.n ? cfg.fixed : 0)], ['세전 월수입', won(plan.net)],
        ['수업·준비·이동·연락', plan.timeNote || duration(plan.minutes)]);
    } else {
      entries.push([slug === 'haul' ? '수수료·통행료 뺀 하루 운송료' : byDay ? '일급' : slug === 'tutor' ? '학생 한 명당 과외비' : '건당 정산액', exactWon(plan.unitPay)], [byDay ? '하루 비용을 뺀 금액' : slug === 'tutor' ? '학생 한 명당 남는 돈' : '건별 비용을 뺀 금액', exactWon(plan.margin)],
        [slug === 'haul' ? '수수료·통행료 뺀 운송료 합계' : byDay ? '공제 전 급여 합계' : incomeLabel || '수수료 차감 후 월 정산액', payout(plan, plan.afterFees)],
        [byDay ? '근무일별 비용 합계' : slug === 'tutor' ? '중개료와 교통비 합계' : '건별 비용 합계', won(cfg.cost * Number(plan.n))], [slug === 'carwash' ? '이번 달 장비비 등' : '월 고정비', won(cfg.fixed)],
        ['세전 월수입', payout(plan)]);
      if (plan.timeNote) {
        entries.push(['이번 달에 쓴 시간', plan.timeNote]);
      } else entries.push([byDay ? '근무일에 쓴 시간' : slug === 'tutor' ? '수업·준비·이동 시간' : '물량에 따라 드는 시간', duration(plan.durationPerUnit * Number(plan.n))],
        [slug === 'premium' ? '글 준비와 작성' : '월 추가 시간', duration(cfg.base * 60)]);
    }
    if (slug === 'art') entries.push(['이전 잔액', won(cfg.prior)], ['출금 전 잔액', won(plan.balance)],
      ['출금 기준', won(cfg.threshold)]);
    for (const [title, value] of entries) {
      const row = document.createElement('div');
      const label = document.createElement('span'), amount = document.createElement('b');
      label.textContent = title;
      amount.textContent = value;
      row.append(label, amount);
      root.append(row);
    }
    if (slug === 'notion') {
      const note = document.createElement('p');
      note.className = 'fine';
      note.textContent = '기존 잔액이 없고 14일 보류 기간이 지났을 때 한국의 최소 지급액 4만 원을 '
        + (plan.reached ? '충족해요.' : '채우지 못해요.');
      root.append(note);
    }
  }
  function showZem(cfg, plan, volume) {
    const goal = editor.value;
    const inZem = value => format(value) + '젬';
    output('netLabel', volume ? '월수입 · 세전 환산' : '목표 월수입 · 세전');
    output('monthlyNet', volume ? payout(plan) : won(goal));
    output('qtyLabel', volume ? '출금 전 잔액' : '필요한 확정 수익');
    output('monthlyUnits', inZem(volume ? plan.balance : plan.n));
    const notes = [];
    if (volume) {
      notes.push('출금 기준 ' + inZem(cfg.threshold) + (plan.untilPayout
        ? '까지 ' + inZem(plan.untilPayout) + ' 남았어요.' : '을 채웠어요. 신청 기간을 확인하세요.'));
      if (goal !== null) notes.push(plan.remaining > 0n
        ? '목표까지 ' + inZem(plan.required - plan.n) + ' 더 필요해요.' : '월 목표를 채웠어요.');
      output('basis', '이전 잔액 ' + inZem(cfg.prior) + ' + 이번 달 ' + inZem(plan.n)
        + ' · 이번 달 지출 ' + won(cfg.fixed) + ' · 달러당 ' + exactWon(cfg.rate));
      output('monthlyHours', duration(plan.minutes));
      output('monthlyHourly', plan.hourly === null ? '계산 불가' : won(plan.hourly));
    } else {
      notes.push(inZem(plan.n - 1n) + '이면 목표까지 ' + won(Number(plan.fewer)) + ' 부족해요.');
      output('basis', '이번 달 지출 ' + won(cfg.fixed) + ' 포함 · 달러당 ' + exactWon(cfg.rate)
        + ' · 아이템마다 확정되는 수익이 달라 판매 개수와 시간은 계산하지 않아요.');
    }
    output('gap', notes.join(' '));
    find('#gap').hidden = false;
    find('.m-time').hidden = !volume;
  }
  function showAmount(cfg, plan, volume) {
    const goal = editor.value;
    // Even a valid income target says nothing about the traffic or working time it will take.
    output('netLabel', slug === 'monimo' ? (volume ? '적립금 − 지출' : '목표 월수입')
      : slug === 'printshop' ? (volume ? '장부상 남은 돈' : '장부상 목표액')
      : slug === 'local' ? (volume ? '비용 뺀 판매대금' : '비용 뺀 목표액')
      : (volume ? '월수입 · 세전' : '목표 월수입 · 세전'));
    output('monthlyNet', won(plan.net));
    const showBalance = volume && plan.balance !== null;
    const specificMeasure = ['monimo', 'triplink', 'printshop', 'coupon', 'expert', 'local', 'brunch', 'bungeo', 'live', 'laundry', 'cafe', 'dance', 'kakao', 'consign', 'study', 'towncar', 'ice', 'petride', 'vend', 'imports', 'app', 'minigame', 'notes', 'contest'].includes(slug);
    const amountLabel = specificMeasure ? calculator.dataset.measure
      : '비용 차감 전 ' + calculator.dataset.measure;
    output('qtyLabel', showBalance ? '누적 잔액' : volume ? amountLabel : '필요한 ' + calculator.dataset.measure);
    output('monthlyUnits', won(showBalance ? plan.balance : plan.afterFees));
    const info = [];
    if (volume) {
      if (showBalance && slug === 'notes') {
        info.push('출금에 필요한 잔액 ' + won(cfg.threshold) + (plan.untilPayout
          ? '까지 ' + won(plan.untilPayout) + ' 남았어요.' : '을 채웠어요.'));
        const fee = 500, step = 5000;
        const amount = Math.floor((plan.balance - fee) / step) * step;
        // Larger requests have separate withholding rules.
        if (amount > 0 && amount <= 125000) {
          info.push(won(amount) + '을 찾으면 수수료 ' + won(fee) + '을 내고 ' + won(plan.balance - amount - fee) + '이 남아요.');
        }
      } else if (showBalance && slug === 'contest') {
        info.push(plan.untilPayout
          ? '일반 출금 기준 ' + won(cfg.threshold) + '까지 ' + won(plan.untilPayout) + ' 더 쌓여야 해요.'
          : '출금 신청 기준인 ' + won(cfg.threshold) + '을 채웠어요. 실제 입금액은 원천세를 뺀 뒤 확인하세요.');
      } else if (showBalance) info.push((slug === 'app' ? '100달러 지급 기준 환산액 ' : slug === 'stickers' ? '정산 신청 기준 ' : '계좌 지급 기준 ') + won(cfg.threshold) + (plan.untilPayout
        ? '까지 ' + won(plan.untilPayout) + ' 남았어요.' : '을 채웠어요.'));
      if (goal !== null) info.push(plan.remaining
        ? '월 목표까지 ' + won(Number(plan.remaining)) + ' 부족해요.' : '월 목표를 달성해요.');
      const costNote = slug === 'vend' && cfg.base === current.calc.base
        ? ' · 방문과 이동만 22시간 가정, 주문·반품 시간 별도' : '';
      const basis = specificMeasure ? calculator.dataset.measure : '이번 달 수입';
      output('basis', source(current, cfg) + ' · ' + basis + ' ' + won(plan.afterFees)
        + (slug === 'cafe' ? ' · 재료비 ' + cfg.materials + '% · 그 외 지출 ' : ' · 비용 ') + won(cfg.fixed) + (showBalance ? ' · 이전 잔액 ' + won(cfg.prior) : '') + costNote);
      output('monthlyHours', duration(plan.minutes));
      output('monthlyHourly', plan.hourly === null ? '계산 불가' : won(plan.hourly));
    } else {
      const gap = plan.afterFees - cfg.quantity;
      const entered = slug === 'monimo' ? '입력한 적립금' : slug === 'triplink' ? '입력한 예약 수수료'
        : slug === 'printshop' ? '입력한 매출표 합계' : slug === 'coupon' ? '입력한 쿠폰 정산액'
        : slug === 'local' ? '입력한 판매대금' : ['cafe', 'laundry', 'bungeo'].includes(slug) ? '입력한 매출' : '입력한 수입';
      info.push(gap > 0 ? entered + ' ' + won(cfg.quantity) + '보다 ' + won(gap) + ' 더 필요해요.'
        : entered + '으로 이번 달 비용을 빼도 목표를 채워요.');
      if (['printshop', 'cafe', 'laundry', 'bungeo'].includes(slug) && plan.afterFees > 100000000) info.push('필요한 매출이 입력 한도인 1억 원을 넘어요.');
      const reason = {
        cafe: '재료비로 매출의 ' + cfg.materials + '%를 쓸 때 필요한 매출이에요. 판매 잔 수와 관리 시간은 알 수 없어요.',
        dance: '수수료를 뺀 뒤 필요한 대여 수입이에요. 예약 건수와 관리 시간은 알 수 없어요.',
        kakao: '원천세를 떼기 전 필요한 정산액이에요. 출시 횟수와 작업 시간은 알 수 없어요.',
        consign: '상품값과 배송비, 수수료를 뺀 뒤 남아야 하는 금액이에요. 상품마다 달라 필요한 주문 건수와 작업 시간은 알 수 없어요.',
        monimo: '적립에 필요한 걸음 수나 시간을 예측할 수 없어요. 이번 달 실제 미션과 보상을 확인하세요.',
        triplink: '비용을 빼기 전 필요한 예약 수수료예요. 글 수나 여행 예약 건수, 계좌 입금일은 예측할 수 없어요.',
        printshop: '지출이 같을 때 필요한 금액이에요. 출력량이 늘면 종이와 토너에 드는 돈도 달라질 수 있어요.',
        coupon: '판매 수수료를 빼고 정산받아야 할 금액이에요. 몇 번 응모해야 할지는 알 수 없어요.',
        expert: '수수료를 뺀 뒤 필요한 정산액이에요. 상담 건수와 상담 시간을 예상할 수는 없어요.',
        local: '이만큼 팔아야 해요. 물건마다 가격이 달라 몇 개를 팔아야 할지, 시간이 얼마나 걸릴지는 알 수 없어요.',
        brunch: '수수료 등을 뺀 뒤 작가에게 돌아와야 하는 금액이에요. 매주 몇 편을 써야 할지는 알 수 없어요.',
        bungeo: '지출이 같을 때 필요한 매출이에요. 판매량이 늘면 재료비도 달라져요. 필요한 영업일 수는 알 수 없어요.',
        live: '필요한 세전 후원 수입이에요. 시청자 수와 방송 시간으로 후원 금액을 예측할 수는 없어요.',
        laundry: '이 비용으로 운영할 때 필요한 매출이에요. 손님이 늘면 공과금과 세제값이 달라질 수 있어요.',
        study: '운영비가 그대로일 때 필요한 매출이에요. 이용권마다 가격과 기간이 달라 손님 수와 관리 시간은 알 수 없어요.',
        towncar: '대여 기간과 주행거리에 따라 정산액이 달라 필요한 예약 건수와 관리 시간은 알 수 없어요.',
        ice: '지출이 그대로일 때 필요한 매출이에요. 상품을 더 사야 한다면 그 비용도 넣어 보세요. 판매 개수와 시간은 계산하지 않아요.',
        contest: '수수료를 뺀 상금과 배분액 기준이에요. 몇 번 참여해야 뽑힐지, 몇 시간을 써야 할지는 알 수 없어요.',
        notes: '이번 달에 필요한 판매 수익이에요. 자료마다 가격과 수수료가 달라 판매 횟수와 작업 시간은 계산하지 않아요.',
        minigame: '필요한 광고 수입이에요. 게임 이용자 수와 작업 시간은 계산하지 않아요.',
        app: '이번 달 광고만으로 벌어야 할 금액이에요. 필요한 다운로드 수와 개발 시간은 계산하지 않아요.',
        imports: '물건값과 배송비 등을 빼고 주문에서 남아야 할 돈이에요. 주문마다 달라 건수와 시간은 계산하지 않아요.',
        petride: '이동 거리마다 정산액과 충전비가 달라 필요한 운행 건수와 시간을 계산하지 않아요. 더 멀리 가면 비용도 높여 보세요.',
        label: '과제마다 보수와 배정량이 달라 필요한 작업 건수와 시간을 계산하지 않아요.',
        vend: '상품 원가를 빼고 남아야 하는 금액이에요. 품목마다 원가가 달라 필요한 판매 개수는 계산하지 않아요.',
        video: '광고가 표시된 횟수와 단가가 달라 필요한 조회수나 영상 수를 계산하지 않아요.',
        room: '팀마다 이용 시간과 대여료가 달라 필요한 예약 수와 청소 시간은 계산하지 않아요.',
        blog: '조회수만으로 광고 수입을 알 수 없어 글 수와 시간을 계산하지 않아요.',
        stickers: '작가 등급과 제작 방식에 따라 정산율이 달라 필요한 판매 건수와 시간을 계산하지 않아요.',
        elements: '그림을 쓸 때마다 받는 금액이 달라 필요한 그림 수와 시간을 계산하지 않아요.',
        survey: '설문마다 받는 포인트가 달라 필요한 설문 수와 시간을 계산하지 않아요.',
        affiliate: '주문마다 받는 수수료가 달라 필요한 글 수와 시간을 계산하지 않아요.',
        driver: '운행마다 정산액이 달라 필요한 운행 횟수와 시간을 계산하지 않아요.'
      };
      output('basis', (slug === 'cafe' ? '재료비 외 지출 ' : '이번 달 비용 ') + won(cfg.fixed) + ' 포함 · '
        + (reason[slug] || '건당 금액이 달라 필요한 수량과 시간을 계산하지 않아요.'));
    }
    find('.m-time').hidden = !volume;
    output('gap', info.join(' '));
    find('#gap').hidden = !info.length;
  }
  function update() {
    const goal = editor.value;
    goalControls();
    const volume = mode === 'volume';
    const invalidGoal = !volume && manual && parseGoal(custom.value) === null;
    const waiting = !volume && (invalidGoal || goal === null);
    const invalidCount = !quantity.validity.valid || !Number.isInteger(quantity.valueAsNumber);
    const cfg = defaults(current);
    let error = '';
    if (invalidGoal && custom.value.trim()) error = '목표 월수입을 1원부터 1억 원까지 정수로 입력해 주세요.';
    custom.setAttribute('aria-invalid', String(Boolean(error)));
    quantity.setAttribute('aria-invalid', String(volume && invalidCount));
    if (volume && invalidCount) error = slug === 'zepeto'
      ? '이번 달에 확정된 수익을 0젬부터 1,000,000젬까지 정수로 입력해 주세요.'
      : byAmount ? '이번 달 수입을 0원부터 1억 원까지 정수로 입력해 주세요.'
      : '이번 달 물량에 0부터 1,000,000까지 정수를 입력해 주세요.';
    cfg.quantity = invalidCount ? load(current).quantity : quantity.valueAsNumber;
    for (const field of fields) {
      const invalid = !field.validity.valid || !Number.isFinite(field.valueAsNumber);
      field.setAttribute('aria-invalid', String(invalid));
      if (!error && slug === 'bungeo' && field.name === 'fixed' && field.value === '') {
        error = '재료비와 자릿세 등 장사에 든 비용을 입력하면 남는 돈을 보여 드려요.';
      }
      if (!error && invalid) error = field.dataset.title + ' 항목은 ' + format(+field.min) + '부터 '
        + format(+field.max) + '까지 ' + (field.step === '1' ? '정수를 입력해 주세요.' : '소수 둘째 자리까지 입력해 주세요.');
      cfg[field.name] = field.valueAsNumber;
    }
    for (const b of all('[data-volume]')) {
      const sameBase = b.dataset.base === undefined || Number(b.dataset.base) === cfg.base;
      const sameFixed = b.dataset.fixed === undefined || b.dataset.fixed === '' || Number(b.dataset.fixed) === cfg.fixed;
      const samePrior = b.dataset.prior === undefined || Number(b.dataset.prior) === cfg.prior;
      pressed(b, !invalidCount && sameBase && sameFixed && samePrior && Number(b.dataset.volume) === cfg.quantity);
    }
    if (!error && slug === 'shorts' && cfg.job + cfg.prep + cfg.extra === 0) {
      error = '한 편에 걸리는 시간을 합쳐서 1분 이상 입력해 주세요.';
    }
    for (const b of all('[data-assumption]')) {
      const samePrep = b.dataset.prep === undefined || cfg.prep === Number(b.dataset.prep);
      const sameJob = b.dataset.job === undefined || cfg.job === Number(b.dataset.job);
      const sameCost = b.dataset.cost === undefined || cfg.cost === Number(b.dataset.cost);
      const sameQuantity = b.dataset.quantity === undefined || (!invalidCount && cfg.quantity === Number(b.dataset.quantity));
      pressed(b, samePrep && sameJob && sameCost && sameQuantity && cfg[b.dataset.assumption] === Number(b.dataset.value));
    }
    for (const b of all('[data-pet-fee]')) {
      pressed(b, cfg.pay === Number(b.dataset.petFee) && cfg.job === Number(b.dataset.petTime));
    }
    if (!error) {
      const serialized = changed(current, cfg) ? JSON.stringify(cfg) : null;
      if (serialized !== read('sessionStorage', termsStore(slug))) storeTab(termsStore(slug), serialized);
    }
    if (find('#monthCompare').open) comparison(cfg, !error, waiting);
    const plan = (error || waiting) ? null : monthlyPlan(slug, cfg, goal, volume ? cfg.quantity : null, current.calc);
    find('#monthValues').hidden = !plan;
    find('#monthError').hidden = !!plan;
    find('#breakdown').replaceChildren();
    if (!plan) {
      output('monthError', error || (waiting
        ? (slug === 'zepeto' ? '원하는 월수입을 고르면 이번 달에 몇 젬이 확정돼야 하는지 보여 드려요.'
          : byAmount ? '원하는 월수입을 고르면 비용을 빼기 전에 얼마를 벌어야 할지 보여 드려요.'
          : '원하는 월수입을 고르거나 직접 입력하면 필요한 물량과 시간을 보여 드려요.')
        : '한 건에 드는 비용이 정산액 이상이에요. 지금 조건으로는 더 일해도 목표를 채울 수 없어요.'));
      return;
    }
    if (byAmount || slug === 'zepeto') {
      if (slug === 'zepeto') showZem(cfg, plan, volume);
      else showAmount(cfg, plan, volume);
      breakdown(cfg, plan);
      return;
    }
    const count = n => format(n) + unit;
    // A fractional won below the target must not look like an exact match.
    output('monthlyNet', payout(plan));
    output('qtyLabel', (volume ? '입력한 ' : '최소 ') + calculator.dataset.measure);
    output('monthlyUnits', count(plan.n));
    find('.m-time').hidden = plan.minutes === null;
    output('monthlyHours', plan.minutes === null ? '미정' : duration(plan.minutes));
    output('monthlyHourly', plan.hourly === null ? '계산 불가' : won(plan.hourly));
    find('#timeAlert').hidden = plan.minutes === null || plan.minutes <= 744 * 60;
    let gap = '';
    if (goal !== null) {
      const target = shortMoney(goal);
      if (!volume) gap = count(plan.n - 1n) + '이면 목표 ' + target + '까지 ' + format(plan.fewer) + '원 부족해요.';
      else if (plan.remaining > 0n) {
        gap = '목표까지 ' + format(plan.remaining) + '원 부족해요. ' + (plan.required === null
          ? '건당 남는 돈이 없어 물량을 늘려도 목표를 채울 수 없어요.'
          : count(plan.required - plan.n) + ' 더 필요해요.');
      } else {
        const extra = Math.floor(plan.net - goal);
        gap = extra > 0 ? '목표보다 ' + won(extra) + ' 더 남아요.' : '월 목표를 달성해요.';
      }
    }
    const note = scheduleNote(current, plan, cfg);
    if (note) gap = [gap, note].filter(Boolean).join(' ');
    if (volume && slug === 'haul' && plan.n > 1n && cfg.pay === 180600 && cfg.cost === 15000) {
      const oneBusDay = plan.net - plan.margin + (90000 - 35000);
      gap = [gap, '이 중 하루만 버스로 돌아오면 세전 월수입은 ' + won(oneBusDay) + '이에요.'].filter(Boolean).join(' ');
    }
    if (volume && slug === 'sponsor' && plan.n > 1n && plan.unitPay > 0) {
      gap = [gap, '한 편 값만 이달에 받는다면 세전 ' + won(plan.unitPay)
        + '이 들어오고, 나머지 ' + won(plan.afterFees - plan.unitPay) + '은 더 기다려야 해요.'].filter(Boolean).join(' ');
    }
    if (volume && slug === 'futsal' && plan.n === 7n) {
      gap = [gap, '나머지 한 번이 취소돼 보상 3천 원을 받으면 ' + won(plan.net + 3000)
        + ', 긴급 양도비 2만 5천 원을 내야 한다면 ' + won(plan.net - 25000) + '이에요.'].filter(Boolean).join(' ');
    }
    const stock = volume && inventoryCashFlow(slug, current.calc, cfg, plan);
    if (stock && slug === 'scrub') {
      const total = plan.minutes + stock.left * cfg.job;
      gap = [gap, '열 개를 미리 떠서 포장했다면 이번 달에 남는 돈은 ' + won(stock.cash)
        + ', 쓴 시간은 ' + duration(total) + '이에요.',
        stock.left ? '안 팔린 ' + stock.left + '개에 든 재료와 포장비까지 뺐어요.' : '열 개가 모두 팔려서 두 경우가 같아요.'].filter(Boolean).join(' ');
    } else if (stock) {
      const { left, cash } = stock;
      const change = cash === 0 ? '변하지 않아요.' : won(Math.abs(cash)) + (cash > 0 ? ' 늘어요.' : ' 줄어요.');
      const when = slug === 'resale'
        ? (plan.n ? '이번 달에 두 켤레를 35만 원에 사고 판매 대금을 받았다면' : '이번 달에 두 켤레를 35만 원에 샀다면')
        : slug === 'market' ? '팔찌 12개에 들어간 재료비와 포장비를 모두 미리 냈다면'
        : plan.n ? '이번 달에 열 권을 1만 원에 사고 판매 대금을 모두 받았다면' : '이번 달에 열 권을 1만 원에 사기만 했다면';
      gap = [gap, when + ', 현금은 ' + change,
        left ? '아직 ' + left + unit + (slug === 'used' ? '이' : '가') + ' 남아 있어요.' : '준비한 수량을 다 팔았어요.'].filter(Boolean).join(' ');
    }
    output('gap', gap);
    find('#gap').hidden = !gap;
    if (slug === 'closet') {
      output('basis', [source(current, cfg), '한 벌당 정산액 ' + won(plan.unitPay), '회수비 등 지출 ' + won(cfg.fixed),
        plan.timeNote || '준비 ' + duration(cfg.base * 60)].join(' · '));
      breakdown(cfg, plan);
      return;
    }
    if (slug === 'bottle') {
      output('basis', [source(current, cfg), '이번 달 적립 ' + won(plan.afterFees), '지출 ' + won(cfg.fixed + cfg.cost * Number(plan.n)),
        '이전 잔액 ' + format(cfg.prior) + 'P'].join(' · '));
      breakdown(cfg, plan);
      return;
    }
    if (slug === 'voice') {
      output('basis', [source(current, cfg), '녹음 ' + duration(cfg.job) + '에 ' + won(cfg.pay), '대기·준비 ' + duration(cfg.prep),
        '이번 달 지출 ' + won(cfg.fixed + cfg.cost * Number(plan.n))].join(' · '));
      breakdown(cfg, plan);
      return;
    }
    if (slug === 'sunday') {
      const terms = [source(current, cfg), '일당 ' + won(plan.unitPay), '교통비 등 하루 ' + won(cfg.cost),
        '왕복과 휴식 포함 ' + duration(plan.durationPerUnit), '지원 ' + duration(cfg.base * 60)];
      if (cfg.fixed) terms.push('그 밖의 월 지출 ' + won(cfg.fixed));
      output('basis', terms.join(' · '));
      breakdown(cfg, plan);
      return;
    }
    if (slug === 'paperbook') {
      output('basis', [source(current, cfg), '한 권당 인세 ' + won(plan.unitPay), '한 달 지출 ' + won(cfg.fixed)].join(' · '));
      breakdown(cfg, plan);
      return;
    }
    if (slug === 'boardclass') {
      output('basis', plan.n ? [source(current, cfg), '학생당 ' + won(plan.unitPay), '한 달 지출 ' + won(cfg.fixed), plan.timeNote].filter(Boolean).join(' · ')
        : '수업도 지출도 없는 달로 계산했어요.');
      breakdown(cfg, plan);
      return;
    }
    const terms = [source(current, cfg), (slug === 'haul' ? '수수료·통행료 뺀 하루 운송료 ' : byDay ? '일급 ' : slug === 'tutor' ? '1명 과외비 ' : '1' + unit + ' 정산 ') + exactWon(plan.unitPay),
      (byDay ? '하루 비용 ' : slug === 'tutor' ? '학생 한 명당 비용 ' : '건별 비용 ') + won(cfg.cost), (slug === 'carwash' ? '이번 달 장비비 등 ' : '월 고정비 ') + won(cfg.fixed)];
    if (slug === 'notion') terms.splice(1, 0, '$' + format(cfg.price), '환율 ' + exactWon(cfg.rate));
    if (plan.durationPerUnit) terms.push('1' + unit + '에 ' + duration(plan.durationPerUnit));
    if (plan.timeNote) terms.push(plan.timeNote);
    else if (cfg.base) terms.push((slug === 'premium' ? '글 준비와 작성 ' : '월 추가 ') + duration(cfg.base * 60));
    output('basis', terms.join(' · '));
    breakdown(cfg, plan);
  }

  function initClip() {
    const inputs = all('[data-period]');
    const types = all('[data-clip-type]');
    const choices = all('[data-pattern]');
    let medium;
    const pattern = count => {
      const min = medium === 'post' ? 5 : 3;
      const total = 3 * min;
      return count === 3 ? [min, min, min] : count === 2
        ? [0, Math.floor(total / 2), Math.ceil(total / 2)] : [0, 0, total];
    };
    function updateClip() {
      // Comparing cash jobs from here respects the last cash calculator view.
      const goal = editor.value;
      mode = goal && read('sessionStorage', viewStore) !== 'volume' ? 'goal' : 'volume';
      const counts = inputs.map(el => el.valueAsNumber);
      const cfg = { medium, counts };
      const plan = clipPlan(cfg);
      const video = medium === 'video';
      const mediumName = video ? '동영상' : '사진과 글로 쓴 게시물';
      const unitName = video ? '편' : '개';
      const min = video ? 3 : 5;
      output('clipPrompt', mediumName + ' ' + (3*min) + unitName + '의 일정을 고르거나 아래 숫자를 바꿔 보세요.');
      types.forEach(b => pressed(b, b.dataset.clipType === medium));
      choices.forEach(b => pressed(b, pattern(+b.dataset.pattern).every((n,i) => counts[i] === n)));
      inputs.forEach((el,i) => {
        const met = counts[i] >= min;
        el.setAttribute('aria-invalid', String(!el.validity.valid));
        el.parentElement.dataset.met = String(el.validity.valid && met);
        el.nextElementSibling.textContent = !el.validity.valid ? '입력 확인' : met ? '달성' : (min - counts[i]) + unitName + ' 부족';
      });
      find('#monthError').hidden = !!plan;
      find('#monthValues').hidden = !plan;
      if (plan) {
        output('monthlyPoints', format(plan.points) + 'P');
        output('clipCount', plan.completed + ' / 3');
        output('basis', '총 ' + format(plan.total) + unitName + ' · 각 기간에 ' + min + unitName + ' 이상 올리면 그 기간을 한 번만 세요.');
        storeTab(termsStore(slug), JSON.stringify(cfg));
      }
      output('clipGoal', 'Npay 포인트는 현금으로 인출할 수 없어요. ' +
        (goal ? '설정한 월 목표 ' + shortMoney(goal) + '에는 포함하지 않아요.' : '현금 월수입과 따로 표시해요.'));
      if (find('#monthCompare').open) comparison(cfg, !!plan, false);
    }
    function setCounts(counts) {
      inputs.forEach((el,i) => { el.value = counts[i]; });
      updateClip();
    }
    function restoreClip() {
      const saved = load(current);
      medium = saved.medium;
      editor.restore(savedGoal());
      setCounts(saved.counts);
    }
    inputs.forEach(el => el.addEventListener('input', updateClip));
    choices.forEach(b => { b.onclick = () => setCounts(pattern(+b.dataset.pattern)); });
    types.forEach(b => { b.onclick = () => {
      if (medium === b.dataset.clipType) return;
      const selected = choices.find(el => el.getAttribute('aria-pressed') === 'true');
      medium = b.dataset.clipType;
      setCounts(pattern(selected ? +selected.dataset.pattern : 1));
    }; });
    find('#monthCompare').addEventListener('toggle', updateClip);
    window.addEventListener('pageshow', e => { if (e.persisted) restoreClip(); });
    window.addEventListener('storage', e => {
      if (e.key === goalStore || e.key === null) { editor.restore(savedGoal()); updateClip(); }
    });
    restoreClip();
  }

  find('#openMonthlyCompare').onclick = () => {
    const details = find('#monthCompare');
    details.open = true;
    details.querySelector('summary').focus({ preventScroll: true });
    details.scrollIntoView({ block: 'start' });
  };
  if (current.calc.kind === 'clip-points') {
    initClip();
    return;
  }
  for (const b of all('[data-method]')) b.onclick = () => chooseMode(b.dataset.method);
  for (const b of all('[data-goal]')) b.onclick = () => {
    editor.commit(Number(b.dataset.goal));
    chooseMode('goal');
  };
  for (const b of all('[data-volume]')) b.onclick = () => {
    quantity.value = b.dataset.volume;
    if (b.dataset.base !== undefined) find('#m-base').value = b.dataset.base;
    if (b.dataset.fixed !== undefined) find('#m-fixed').value = b.dataset.fixed;
    if (b.dataset.prior !== undefined) find('#m-prior').value = b.dataset.prior;
    update();
    if (b.dataset.fixed === '') {
      find('#monthSettings').open = true;
      find('#m-fixed').focus();
    }
  };
  for (const b of all('[data-assumption]')) b.onclick = () => {
    find('#m-' + b.dataset.assumption).value = b.dataset.value;
    if (b.dataset.prep !== undefined) find('#m-prep').value = b.dataset.prep;
    if (b.dataset.job !== undefined) find('#m-job').value = b.dataset.job;
    if (b.dataset.cost !== undefined) find('#m-cost').value = b.dataset.cost;
    if (b.dataset.quantity !== undefined) quantity.value = b.dataset.quantity;
    update();
  };
  find('#customButton').onclick = () => {
    manual = true;
    update();
    custom.focus();
    custom.select();
  };
  window.addEventListener('pagehide', () => editor.commit());
  custom.addEventListener('input', () => {
    editor.preview(custom.value);
    update();
  });
  custom.addEventListener('blur', () => {
    editor.commit();
    if (editor.value !== null && (parseGoal(custom.value) !== null || !custom.value.trim())) {
      custom.value = format(editor.value);
      update();
    }
  });
  custom.addEventListener('keydown', event => { if (event.key === 'Enter') custom.blur(); });
  find('#clearGoal').onclick = () => {
    editor.commit(null);
    chooseMode('volume');
  };
  for (const field of [quantity, ...fields]) field.addEventListener('input', update);
  for (const b of all('[data-pet-fee]')) b.onclick = () => {
    find('#m-pay').value = b.dataset.petFee;
    find('#m-job').value = b.dataset.petTime;
    update();
  };
  find('#resetJob').onclick = () => {
    loadFields(defaults(current));
    update();
  };
  find('#monthCompare').addEventListener('toggle', event => {
    if (event.target.open) update();
  });
  document.getElementById('dRecalc')?.addEventListener('click', () => {
    chooseMode('volume');
    quantity.focus({ preventScroll: true });
    quantity.select();
    calculator.scrollIntoView({ block: 'start' });
  });
  function restore() {
    if (!transientGoal) editor.restore(savedGoal());
    loadFields(load(current));
    chooseMode(editor.value && read('sessionStorage', viewStore) !== 'volume' ? 'goal' : 'volume', false);
  }
  window.addEventListener('storage', event => {
    if ((event.key === goalStore || event.key === null) && !transientGoal) {
      editor.restore(savedGoal());
      chooseMode(editor.value === null ? 'volume' : mode, false);
    }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
})();
