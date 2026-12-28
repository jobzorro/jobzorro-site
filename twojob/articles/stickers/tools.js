(() => {
  'use strict';
  // Read only the PNG signature and IHDR, never the pixel data.
  async function inspect(file) {
    const name = file.name.toLowerCase();
    const standard = name === 'main.png' ? [240,240] : name === 'tab.png' ? [96,74]
      : /^(0[1-9]|1[0-9]|2[0-4])\.png$/.test(name) ? [740,640] : null;
    if (!standard) return '예시의 파일 이름과 달라 건너뛰었어요.';
    const header = new DataView(await file.slice(0,24).arrayBuffer());
    if (header.byteLength < 24 || header.getUint32(0) !== 0x89504e47 ||
        header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(8) !== 13 ||
        header.getUint32(12) !== 0x49484452) return 'PNG 형식을 확인해 주세요.';
    const width = header.getUint32(16), height = header.getUint32(20);
    if (width === standard[0] && height === standard[1]) return '';
    return width + ' × ' + height + ' → ' + standard.join(' × ');
  }
  if (typeof document === 'undefined') { module.exports = inspect; return; }
  const box = document.querySelector('.png-check');
  if (!box || !window.Blob || !Blob.prototype.arrayBuffer) return;
  const picker = box.querySelector('input'), output = box.querySelector('[role=status]');
  box.hidden = false;
  let generation = 0;
  picker.addEventListener('change', async () => {
    const ticket = ++generation;
    const files = Array.from(picker.files);
    output.replaceChildren();
    if (!files.length) return;
    if (files.length > 26) { output.textContent = '한 번에 26장까지 선택해 주세요.'; return; }
    const issues = [];
    const names = new Set();
    for (const file of files) {
      const name = file.name.toLowerCase();
      const result = names.has(name) ? '같은 이름의 파일을 두 번 선택했어요.'
        : await inspect(file).catch(() => '파일을 읽지 못했어요.');
      if (ticket !== generation) return;
      names.add(name);
      if (result) issues.push(file.name + ' · ' + result);
    }
    output.textContent = '선택한 ' + files.length + '장 중 크기 일치 ' + (files.length - issues.length)
      + '장 · 확인 필요 ' + issues.length + '장';
    for (const message of issues) {
      const line = document.createElement('p');
      line.textContent = message;
      output.append(line);
    }
  });
})();
