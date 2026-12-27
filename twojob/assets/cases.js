(() => {
  'use strict';
  const section = document.querySelector('#field-body, [data-inline-case]');
  if (!section) return;
  for (const demo of section.querySelectorAll('[data-case-demo]')) {
    const choices = demo.querySelectorAll('button[data-case]');
    const examples = demo.querySelectorAll('[data-case-show]');
    for (const choice of choices) {
      choice.addEventListener('click', () => {
        for (const button of choices) {
          button.setAttribute('aria-pressed', String(choice === button));
        }
        for (const panel of examples) panel.hidden = panel.dataset.caseShow !== choice.dataset.case;
      });
    }
  }

  const plan = section.querySelector('.plan-demo');
  if (plan) {
    const rows = [...plan.querySelectorAll('[data-application]')];
    const done = plan.querySelectorAll('[data-done]');
    const status = plan.querySelector('[data-plan-status]');
    const instruction = status.textContent;
    const refresh = () => {
      rows.forEach((row, i) => { row.hidden = done[i].checked; });
      const remaining = rows.filter(row => !row.hidden);
      status.textContent = remaining.length === 0
        ? '두 곳 모두 지원했습니다. 체크를 풀면 목록에 다시 나타납니다.'
        : remaining.length === 1
          ? remaining[0].querySelector('b').textContent + ' 한 곳만 남았습니다.'
          : instruction;
    };
    done.forEach(input => input.addEventListener('change', refresh));
    window.addEventListener('pageshow', refresh);
  }

  for (const source of section.querySelectorAll('[data-copy]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ai-copy';
    button.textContent = source.dataset.copy || (source.tagName === 'CODE' ? '수식 복사' : '문장 복사');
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
        status.textContent = '선택된 내용을 길게 눌러 복사해 주세요.';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 5000);
    });
  }
})();
