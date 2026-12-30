(() => {
  'use strict';
  const filters = document.querySelector('.field-index .tj-filters');
  if (filters) {
    const buttons = filters.querySelectorAll('button');
    const cards = document.querySelectorAll('.field-choice');
    function filter(task) {
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.task === task));
      for (const card of cards) card.hidden = Boolean(task && card.dataset.task !== task);
    }
    for (const button of buttons) button.addEventListener('click', () => {
      const url = new URL(location.href);
      if (button.dataset.task) url.searchParams.set('task', button.dataset.task);
      else url.searchParams.delete('task');
      history.replaceState(history.state, '', url);
      filter(button.dataset.task);
    });
    const initial = new URLSearchParams(location.search).get('task');
    filter([...buttons].some(button => button.dataset.task === initial) ? initial : '');
    filters.hidden = false;
    return;
  }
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

  for (const toggle of section.querySelectorAll('[data-kit-change]')) {
    const sample = toggle.closest('.kit-sample');
    const refresh = () => {
      for (const el of sample.querySelectorAll('[data-base]')) el.hidden = toggle.checked;
      for (const el of sample.querySelectorAll('[data-alt]')) el.hidden = !toggle.checked;
    };
    toggle.addEventListener('change', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
  }

  const plan = section.querySelector('.plan-demo');
  if (plan) {
    const rows = [...plan.querySelectorAll('[data-application]')];
    const all = plan.querySelector('[data-case="all"]');
    const status = plan.querySelector('[data-plan-status]');
    const switchDays = plan.querySelector('[data-switch-days]');
    const stages = Object.fromEntries([...plan.querySelectorAll('[data-stage]')].map(e => [e.dataset.stage, e]));
    const refresh = () => {
      const view = plan.querySelector('[data-case][aria-pressed="true"]').dataset.case;
      plan.querySelector('.plan-table').hidden = view === 'board';
      plan.querySelector('[data-deadline-label]').textContent = switchDays.checked ? '남은 날' : '마감일';
      for (const column of Object.values(stages)) column.replaceChildren();
      for (const row of rows) {
        const done = row.querySelector('[data-done]').checked;
        row.hidden = view === 'todo' && done;
        const date = row.querySelector('[data-january-day]');
        const day = Number(date.dataset.januaryDay);
        // The article uses the same fictional January 7 throughout.
        date.textContent = switchDays.checked ? 'D-' + (day - 7) : '1월 ' + day + '일';
        const card = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = row.querySelector('b').textContent;
        const due = document.createElement('small');
        due.textContent = '마감 ' + date.textContent;
        card.append(name, due);
        stages[done ? 'done' : 'todo'].append(card);
      }
      const remaining = stages.todo.childElementCount;
      for (const [stage, column] of Object.entries(stages)) {
        plan.querySelector('[data-stage-total="' + stage + '"]').textContent = column.childElementCount;
        if (!column.childElementCount) column.textContent = '없음';
      }
      plan.querySelector('[data-count]').textContent = remaining;
      status.textContent = remaining === 0 ? '모두 지원했어요.' : '아직 지원하지 않은 회사 ' + remaining + '곳';
      plan.querySelector('[data-case-show="all"]').textContent = rows[0].querySelector('input').checked
        ? '‘지원 전’과 ‘진행 보드’에서도 결과를 확인해 보세요.'
        : '‘소금상점’에 체크한 뒤 ‘진행 보드’를 열어 보세요.';
      plan.querySelector('[data-case-show="todo"]').textContent = remaining
        ? '아직 지원하지 않은 회사만 마감순으로 보입니다.'
        : '‘전체’에서 체크를 풀면 여기에 다시 나타납니다.';
    };
    plan.addEventListener('change', refresh);
    plan.addEventListener('click', event => {
      if (event.target.closest('[data-plan-reset]')) {
        for (const input of plan.querySelectorAll('input[type=checkbox]')) input.checked = input.defaultChecked;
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
