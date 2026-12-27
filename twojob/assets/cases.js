(() => {
  'use strict';
  const section = document.getElementById('field-body');
  if (!section) return;
  for (const demo of section.querySelectorAll('[data-case-demo]')) {
    const choices = demo.querySelectorAll('button[data-case]');
    const examples = demo.querySelectorAll('[data-case-show]');
    const words = demo.querySelectorAll('button[data-word]');
    const answers = demo.querySelectorAll('[data-answer]');
    function pick(word) {
      for (const btn of words) btn.setAttribute('aria-pressed', String(btn.dataset.word === word));
      for (const answer of answers) answer.hidden = answer.dataset.answer !== word;
    }
    pick(null);
    for (const btn of words) btn.addEventListener('click', () => pick(btn.dataset.word));
    for (const choice of choices) {
      choice.addEventListener('click', () => {
        pick(null);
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

  for (const source of section.querySelectorAll('[data-copy]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ai-copy';
    button.textContent = source.tagName === 'CODE' ? '수식 복사' : '문장 복사';
    source.after(button);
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
