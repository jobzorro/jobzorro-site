(() => {
  'use strict';
  const demo = document.querySelector('.consign-test');
  if (!demo) return;
  const find = selector => demo.querySelector(selector);
  const orders = find('[data-orders]');
  const ads = find('[data-ads]');
  const title = find('figcaption strong');
  const info = find('[data-month]');
  const result = find('[data-case="result"]');
  const losses = find('[data-losses]');
  const problem = find('[data-problem]');
  const won = n => n.toLocaleString('ko-KR') + '원';

  function calculate() {
    const products = new Map();
    let count = 0;
    function fail(field, message) {
      field.setAttribute('aria-invalid', 'true');
      problem.textContent = message;
      problem.hidden = false;
      field.focus();
      return false;
    }
    for (const field of [orders, ads]) field.removeAttribute('aria-invalid');
    problem.hidden = true;
    for (const field of [orders, ads]) {
      const isAd = field === ads;
      for (const [i, line] of field.value.split('\n').entries()) {
        if (!line.trim()) continue;
        const where = (isAd ? '광고비 ' : '주문 ') + (i + 1) + '번째 줄';
        const columns = line.includes('\t') ? line.split('\t') : line.trim().split(/ +(?=[^ ]+$)/);
        const [name, raw] = columns.map(part => part.trim().normalize('NFC'));
        if (columns.length !== 2 || !name || !/^-?(?:\d+|\d{1,3}(?:,\d{3})+)원?$/.test(raw)) {
          return fail(field, where + '에 상품명과 원 단위 정수를 탭으로 나눠 적어 주세요.');
        }
        const amount = Number(raw.replace(/[,원]/g, ''));
        const item = products.get(name) || {name, orders: 0, sum: 0, ad: null};
        if (isAd && amount < 0) return fail(field, where + '에는 0원 이상을 적어 주세요.');
        if (isAd && item.ad !== null) return fail(field, where + '의 상품이 중복돼요. 월 광고비를 한 줄로 합쳐 주세요.');
        if (isAd) item.ad = amount;
        else {
          item.orders++;
          item.sum += amount;
          count++;
        }
        if (![amount, item.sum, item.sum - (item.ad ?? 0)].every(Number.isSafeInteger)) {
          return fail(field, where + '의 금액이 너무 커요. 자릿수를 확인하세요.');
        }
        products.set(name, item);
      }
    }
    if (!products.size) return fail(ads, '주문이나 광고비를 한 줄 이상 넣어 주세요.');
    const rows = [...products.values()];
    const missing = rows.find(item => item.ad === null);
    if (missing) return fail(ads, '‘' + missing.name + '’의 광고비가 빠졌어요. 상품명을 맞추고 광고비가 없으면 0을 적으세요.');

    const negative = rows.filter(item => item.sum < item.ad);
    const example = orders.value === orders.defaultValue && ads.value === ads.defaultValue;
    title.textContent = negative.length
      ? '상품 ' + rows.length + '개 중 ' + negative.length + '개에서 손해가 났어요'
      : '손해가 난 상품이 없어요';
    info.textContent = (example ? '한 달 가상 주문 ' : '입력한 주문 ') + count + '건 · 무료 실습';
    losses.replaceChildren();
    for (const item of negative) {
      const row = document.createElement('p');
      const heading = document.createElement('strong');
      heading.textContent = item.name + ' · ' + won(item.ad - item.sum) + ' 손해';
      row.append(heading, document.createElement('br'), '주문 ' + item.orders + '건에서 남은 돈 ' + won(item.sum) + ' − 광고비 ' + won(item.ad));
      losses.append(row);
    }
    return true;
  }

  find('[data-case="source"]').addEventListener('click', () => {
    title.textContent = '주문과 광고비 바꾸기';
    info.textContent = '상품명과 금액을 탭으로 구분해 주세요.';
  });
  // Validate before the shared cases.js handler switches away from the editor.
  result.addEventListener('click', event => {
    if (!calculate()) event.stopImmediatePropagation();
  }, true);
  find('[data-run]').addEventListener('click', () => {
    result.click();
    if (problem.hidden) result.focus();
  });
  find('[data-reset]').addEventListener('click', () => {
    orders.value = orders.defaultValue;
    ads.value = ads.defaultValue;
    result.click();
    result.focus();
  });
})();
