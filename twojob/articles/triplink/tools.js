(() => {
  const scene = document.querySelector('[data-scene="triplink"]');
  if (!scene) return;
  const answers = {
    '2-1': '인원과 개수는 같아요. 독자가 자기 짐과 비교할 수 있게 캐리어 크기도 적어 주세요.',
    '2-3': '캐리어가 두 개 더 많아요. 하나를 싣고 자리가 얼마나 남았는지 짐칸 사진으로 보여 주세요.',
    '5-1': '세 명이 더 타요. 짐을 싣느라 뒷좌석을 접었다면 몇 자리가 남았는지 알려 주세요.',
    '5-3': '두 명이 탄 사진만으론 알기 어려워요. 다섯 명이 타고도 캐리어 세 개가 들어가는지 업체에 물어보세요.'
  };
  const result = scene.querySelector('.scene-result');
  const drawing = scene.querySelector('.scene-art svg');
  function update() {
    const riders = scene.querySelector('[data-riders][aria-pressed="true"]').dataset.riders;
    const bags = scene.querySelector('[data-bags][aria-pressed="true"]').dataset.bags;
    scene.querySelector('[data-more-people]').style.display = riders === '5' ? '' : 'none';
    scene.querySelector('[data-more-bags]').style.display = bags === '3' ? '' : 'none';
    drawing.setAttribute('aria-label', '픽업 차량에 탄 승객 ' + riders + '명과 차 옆 카트에 놓인 캐리어 ' + bags + '개');
    result.textContent = answers[riders + '-' + bags];
  }
  scene.querySelectorAll('.scene-options').forEach(group => {
    group.addEventListener('click', event => {
      const hit = event.target.closest('button');
      if (!hit) return;
      for (const btn of group.querySelectorAll('button')) btn.setAttribute('aria-pressed', String(btn === hit));
      update();
    });
  });
  update();
})();
