(() => {
  const ledger = document.querySelector('#app-income');
  const picker = ledger.querySelector('[data-view-picker]');
  const note = ledger.querySelector('[data-view-note]');
  const original = note.textContent;
  const rows = Array.from(ledger.querySelectorAll('tbody tr'), row => ({
    cells: row.cells,
    earned: row.cells[1].textContent,
    total: row.cells[2].textContent,
  }));
  const heading = ledger.querySelector('thead tr').cells;
  const won = amount => amount.toLocaleString('ko-KR') + '원';
  // Keep the source in cents. The article uses 1,400 KRW/USD and 129,000 KRW/year.
  for (const button of picker.querySelectorAll('button')) button.onclick = () => {
    const compare = button.dataset.view === 'net';
    for (const option of picker.children) option.setAttribute('aria-pressed', String(option === button));
    heading[1].textContent = compare ? '광고 수입' : '그달에 번 돈';
    heading[2].textContent = compare ? '회비 뺀 돈' : '모은 돈';
    for (const { cells, earned, total } of rows) {
      const income = Math.round(Number(earned) * 100) * 14;
      cells[1].textContent = compare ? won(income) : earned;
      cells[2].textContent = compare ? won(income - 10750) : total;
      cells[2].classList.toggle('app-surplus', compare && income > 10750);
    }
    note.textContent = compare
      ? '1달러에 1,400원으로 계산했어요. 오른쪽은 그달 광고 수입에서 연회비 한 달 치 10,750원을 뺀 금액이에요.'
      : original;
  };
  picker.hidden = false;
})();
