(() => {
  'use strict';
  const demo = document.querySelector('.invite-test');
  if (!demo) return;
  const date = demo.querySelector('[data-wedding]');
  const calendar = demo.querySelector('[data-calendar]');
  const caption = demo.querySelector('figcaption strong');
  const save = demo.querySelector('[data-download]');
  const months = 'January February March April May June July August September October November December'.split(' ');
  const week = [...'일월화수목금토'];
  const accents = {rose: '#a44559', sage: '#38675b'};
  let color = 'rose';

  function render() {
    const [year, month, day] = date.value.split('-').map(Number);
    const chosen = new Date(Date.UTC(year, month - 1, day));
    if (!date.validity.valid || !/^\d{4}-\d{2}-\d{2}$/.test(date.value)
        || chosen.getUTCFullYear() !== year || chosen.getUTCMonth() !== month - 1 || chosen.getUTCDate() !== day) {
      caption.textContent = '예식 연도와 월, 일을 확인해 주세요.';
      date.setAttribute('aria-invalid', 'true');
      calendar.replaceChildren();
      save.disabled = true;
      return false;
    }
    date.removeAttribute('aria-invalid');
    save.disabled = false;
    const start = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const accent = accents[color];
    const height = 111 + Math.ceil((start + days) / 7) * 46;
    const label = year + '년 ' + month + '월 ' + day + '일 ' + week[chosen.getUTCDay()] + '요일';
    caption.textContent = label;
    let cells = '';
    for (let n = 1; n <= days; n++) {
      const slot = n + start - 1;
      const x = 44 + (slot % 7) * 52;
      const y = 124 + Math.floor(slot / 7) * 46;
      if (n === day) {
        cells += `<path transform="translate(${x} ${y})" fill="${accent}" d="M0 21C-6 15-22 5-22-6C-22-19-8-22 0-12C8-22 22-19 22-6C22 5 6 15 0 21Z"/>`;
      }
      const ink = n === day ? '#ffffff' : slot % 7 ? '#38302e' : accent;
      cells += `<text x="${x}" y="${y+6}" fill="${ink}">${n}</text>`;
    }
    // All interpolations are calendar numbers or strings from fixed local lists.
    calendar.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${height}" viewBox="0 0 400 ${height}" role="img" aria-label="${label}에 하트를 표시한 달력">
      <title>${label}에 하트를 표시한 달력</title>
      <g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle" fill="${accent}">
        <text x="200" y="40" font-size="34" font-style="italic">${months[month-1]} ${year}</text>
        <path d="M24 59H186M214 59H376" stroke="${accent}" opacity=".45"/>
        <path d="M200 53Q201 58 206 59Q201 60 200 65Q199 60 194 59Q199 58 200 53Z"/>
        <g font-family="'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" font-size="16">${week.map((letter, i) => `<text x="${44+i*52}" y="89">${letter}</text>`).join('')}</g>
        <g font-size="21">${cells}</g>
      </g>
    </svg>`;
    return true;
  }

  for (const button of demo.querySelectorAll('button[data-case]')) {
    button.addEventListener('click', () => { color = button.dataset.case; render(); });
  }
  for (const button of demo.querySelectorAll('[data-month]')) {
    button.addEventListener('click', () => { date.value = button.dataset.month; render(); });
  }
  for (const field of demo.querySelectorAll('input,button')) field.disabled = false;
  date.addEventListener('input', render);
  date.addEventListener('change', render);
  window.addEventListener('pageshow', render);
  save.addEventListener('click', () => {
    if (!render()) return;
    const source = new XMLSerializer().serializeToString(calendar.firstElementChild);
    const file = new Blob([source], {type: 'image/svg+xml;charset=utf-8'});
    const link = document.createElement('a');
    link.download = 'wedding-' + date.value + '-' + color + '.svg';
    link.href = URL.createObjectURL(file);
    demo.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  render();
})();
