(() => {
  'use strict';
  const section = document.getElementById('ai-case');
  if (!section) return;
  for (const demo of section.querySelectorAll('[data-case-demo]')) {
    const choices = demo.querySelectorAll('button[data-case]');
    const examples = demo.querySelectorAll('[data-case-show]');
    for (const choice of choices) {
      choice.addEventListener('click', () => {
        for (const button of choices) {
          button.setAttribute('aria-pressed', String(choice === button));
        }
        for (const item of examples) {
          // Includes SVG groups, where the HTML hidden property is not reflected.
          item.toggleAttribute('hidden', item.dataset.caseShow !== choice.dataset.case);
        }
      });
    }
  }

  for (const button of section.querySelectorAll('.ai-copy')) {
    const source = button.previousElementSibling;
    if (!source?.hasAttribute('data-example-text')) continue;
    const status = document.createElement('span');
    status.className = 'ai-status';
    status.setAttribute('role', 'status');
    button.after(status);
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        status.textContent = '복사했어요.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        status.textContent = '위 문장을 길게 눌러 복사해 주세요.';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 5000);
    });
  }
})();
