(() => {
  const table = document.querySelector('#caddie-days');
  const picker = table.querySelector('.caddie-picker');
  const days = {both:'토·일요일', sat:'토요일', sun:'일요일'};
  for (const button of picker.querySelectorAll('button')) button.onclick = () => {
    const day = button.dataset.day;
    for (const item of picker.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button));
    for (const row of table.querySelectorAll('tbody tr')) {
      const sat = row.dataset.sat.split(',').map(Number);
      const sun = row.dataset.sun.split(',').map(Number);
      const [worked, dates, amount] = day === 'sat' ? sat : day === 'sun' ? sun : sat.map((n, i) => n + sun[i]);
      row.cells[1].textContent = worked + ' / ' + dates + '일';
      row.cells[2].textContent = Math.floor(amount / 10000) + '만 원';
    }
    table.querySelector('[data-caption]').textContent = days[day] + ' 중 일급을 적은 날과 해당 요일 전체 일수를 비교해요.';
  };
  picker.hidden = false;
})();
