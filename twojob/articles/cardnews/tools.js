(() => {
  'use strict';
  const demo = document.querySelector('.cardnews-test');
  if (!demo) return;
  const save = demo.querySelector('[data-cn-save]');
  const frame = demo.querySelector('.cn-frame');
  const status = demo.querySelector('[data-cn-status]');
  const defaultStatus = status.textContent;
  const buttons = [...demo.querySelectorAll('button[data-case]')];
  const current = () => buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  let busy = false;
  const refresh = () => {
    save.disabled = busy;
    save.textContent = busy ? 'PNG 만드는 중…' : (current() + 1) + '번째 카드 PNG 저장';
    status.textContent = defaultStatus;
  };
  for (const button of buttons) {
    // cases.js handles panel visibility. The event bubbles after the button listeners.
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const index = current() + (event.key === 'ArrowLeft' ? -1 : 1);
      if (!buttons[index]) return;
      buttons[index].click();
      buttons[index].focus();
    });
  }
  demo.addEventListener('click', event => {
    if (event.target.closest('button[data-case]')) refresh();
  });
  let start;
  frame.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : undefined;
  }, {passive: true});
  frame.addEventListener('touchend', event => {
    if (!start || !event.changedTouches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = undefined;
    if (Math.abs(dx) > Math.max(40, 1.6 * Math.abs(dy))) buttons[current() + (dx < 0 ? 1 : -1)]?.click();
  }, {passive: true});
  frame.addEventListener('touchcancel', () => { start = undefined; });
  save.addEventListener('click', async () => {
    if (busy) return;
    const index = current();
    const svg = frame.querySelector('[data-case-show]:not([hidden]) svg');
    const source = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([source], {type: 'image/svg+xml;charset=utf-8'}));
    busy = true;
    refresh();
    let error = false;
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('PNG');
      const link = document.createElement('a');
      link.download = 'strawberry-latte-0' + (index + 1) + '.png';
      link.href = URL.createObjectURL(png);
      demo.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      error = true;
    } finally {
      URL.revokeObjectURL(url);
      busy = false;
      refresh();
      if (error) status.textContent = 'PNG를 저장하지 못했어요. 다른 브라우저에서 다시 시도해 주세요.';
    }
  });
  refresh();
})();
