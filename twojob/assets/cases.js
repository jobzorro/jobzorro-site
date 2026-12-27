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
    const pending = plan.querySelector('[data-case="todo"]');
    const all = plan.querySelector('[data-case="all"]');
    const status = plan.querySelector('[data-plan-status]');
    const refresh = () => {
      const onlyPending = pending.getAttribute('aria-pressed') === 'true';
      let remaining = 0;
      for (const row of rows) {
        const done = row.querySelector('[data-done]').checked;
        row.hidden = onlyPending && done;
        if (!done) remaining++;
      }
      plan.querySelector('[data-count]').textContent = remaining;
      status.textContent = remaining === 0 ? '모두 지원했어요.' : '아직 지원하지 않은 회사 ' + remaining + '곳';
      plan.querySelector('[data-case-show="all"]').textContent = rows[0].querySelector('input').checked
        ? '‘지원 전’을 눌러 남은 회사를 확인하세요.'
        : '‘소금상점’에 체크하고 ‘지원 전’을 눌러 보세요.';
      plan.querySelector('[data-case-show="todo"]').textContent = remaining
        ? '아직 지원하지 않은 회사만 마감순으로 보입니다.'
        : '‘전체’에서 체크를 풀면 여기에 다시 나타납니다.';
    };
    plan.addEventListener('change', refresh);
    plan.addEventListener('click', event => {
      if (event.target.closest('[data-plan-reset]')) {
        for (const input of plan.querySelectorAll('[data-done]')) input.checked = input.defaultChecked;
        all.click();
      } else if (event.target.closest('[data-case]')) {
        refresh();
      }
    });
    window.addEventListener('pageshow', refresh);
    refresh();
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
