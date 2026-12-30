(() => {
  const scene = document.querySelector('[data-scene="checkout"]');
  if (!scene) return;
  const options = scene.querySelector('.scene-art .scene-options');
  const stays = scene.querySelectorAll('[data-stay]');
  stays.forEach(button => button.addEventListener('click', () => {
    const nightly = button.dataset.stay === '1';
    stays.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    scene.classList.toggle('room-nightly', nightly);
    scene.querySelectorAll('[data-sat],[data-sun]').forEach(day => {
      day.textContent = nightly ? '퇴실·청소' : '투숙 중';
    });
    scene.querySelector('.room-count').innerHTML = nightly
      ? '주말 청소는 <strong>2번</strong>이에요. 토·일요일에 한 번씩 맡을 수 있어요.'
      : '주말 청소는 <strong>0번</strong>이에요. 월요일에 한 번만 청소해요.';
  }));
  const result = scene.querySelector('.scene-result');
  const initial = '그림 속 세 곳을 눌러 방을 정리해 보세요.';
  result.textContent = initial;
  const done = {
    bed: '새 침구로 갈았어요.',
    towel: '깨끗한 수건을 채웠어요.',
    bin: '쓰레기통을 비웠어요.'
  };
  options.addEventListener('click', event => {
    const button = event.target.closest('[data-task]');
    if (!button) return;
    const task = button.dataset.task;
    const checked = scene.classList.toggle(task + '-done');
    button.setAttribute('aria-pressed', String(checked));
    const count = options.querySelectorAll('[aria-pressed="true"]').length;
    if (!count) result.textContent = initial;
    else if (count === 3) result.textContent = '세 곳 다 정리했어요. 청소를 마치면 숙소 주인에게 사진도 보내요.';
    else result.textContent = (checked ? done[task] + ' ' : '') + '그림에서 남은 일은 ' + (count === 1 ? '두' : '한') + ' 가지예요.';
  });
  options.hidden = false;
})();
