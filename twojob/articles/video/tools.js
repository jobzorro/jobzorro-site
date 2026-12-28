(() => {
  const watch = document.getElementById('video-watch');
  const input = watch.querySelector('input');
  const hours = n => n.toLocaleString('ko-KR') + '시간';
  function update() {
    const minutes = Number(input.value);
    const total = 60000 * minutes / 60;
    const duration = minutes + '분';
    watch.querySelector('b').textContent = duration;
    input.setAttribute('aria-valuetext', duration);
    const gap = 8000 - total;
    watch.querySelector('output').textContent = '총 ' + hours(total) + ' 시청 · 2027년 2월 신규 신청 시 '
      + (gap > 0 ? hours(gap) + ' 부족해요.' : '시청 시간 기준을 채워요.');
  }
  input.addEventListener('input', update);
  update();
  watch.hidden = false;
})();
