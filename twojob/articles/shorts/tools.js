(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const won=value=>Math.round(value).toLocaleString('ko-KR')+'원';
function duration(n){
 const h=Math.floor(n/60),m=n%60;
 return [h?h+'시간':'',m?m+'분':''].filter(Boolean).join(' ')||'0분';
}
function setTextWithLead(el,lead,tail){
 const b=document.createElement('b');b.textContent=lead;
 el.replaceChildren(b,document.createTextNode(tail));
}
(() => {
  'use strict';
  const get = name => document.getElementById('al-' + name);
  const put = (name, text) => { get(name).textContent = text; };
  const won = n => n.toLocaleString('ko-KR') + '원';
  const count = n => n + '편';
  const hours = n => {
    const h = Math.floor(n / 60), m = n % 60;
    return h ? h + '시간' + (m ? ' ' + m + '분' : '') : m + '분';
  };
  function range(name, value) {
    put(name + '-n', value);
    get(name).setAttribute('aria-valuetext', value);
  }

  if (get('mix')) {
    const all = get('all'), find = get('find'), cost = get('cost');
    const frames = Array.from({ length: 30 }, () => {
      const frame = document.createElement('i');
      get('mix').querySelector('.al-frames').appendChild(frame);
      return frame;
    });
    function showMix() {
      const n = Number(all.value);
      find.max = String(n);
      find.value = String(Math.min(n, Number(find.value)));
      find.disabled = n === 0;
      const found = Number(find.value), given = n - found;
      range('all', count(n));
      range('find', count(found));
      put('taken', count(found));
      put('given', count(given));
      frames.forEach((frame, i) => {
        frame.className = i < found ? 'al-green' : i < n ? '' : 'al-empty';
      });
      const mins=n*78+found*30;
      put('time', '총 '+hours(mins)+' · '+(mins>2400?'40시간보다 '+hours(mins-2400)+' 더 필요해요.':mins===2400?'40시간을 모두 써요.':'40시간 중 '+hours(2400-mins)+' 남아요.'));
      const raw = cost.value.trim();
      const valid = /^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(raw);
      cost.setAttribute('aria-invalid', String(!valid));
      const gross = found * 18000 + given * 13000;
      put('gross', count(found) + ' × 18,000원 + ' + count(given) + ' × 13,000원');
      if (!valid) {
        put('net', '월 총비용을 확인해 주세요');
        put('pass', '0원부터 999,999,999원까지 원 단위로 입력하세요.');
        return;
      }
      const paid = Number(raw.replace(/,/g, '')), net = gross - paid;
      put('net', '세전 ' + won(net));
      let note = paid ? '비용을 빼기 전 ' + won(gross) + '이에요. ' : '';
      if (!n) note += paid ? '일감이 없어도 입력한 비용이 나가요.' : '이번 달에 마친 영상이 없으면 편집비도 없어요.';
      else if (n > 20) note += '매일 받은 영상을 그날 마쳐야 한다면 평일 20일 외에 ' + (n-20) + '일 더 필요해요.';
      else note += '하루 한 편씩 ' + n + '일이 걸려요. ' + (found ? '직접 찾는 날은 두 시간 중 12분이 남아요.' : '한 편을 마치면 두 시간 중 42분이 남아요.');
      put('pass', note);
    }
    [all, find, cost].forEach(input => input.addEventListener('input', showMix));
    cost.addEventListener('blur', () => {
      if (cost.getAttribute('aria-invalid') === 'false')
        cost.value = Number(cost.value.replace(/,/g, '')).toLocaleString('ko-KR');
    });
    get('mix-reset').addEventListener('click', () => {
      all.value = '30';
      find.max = '30';
      find.value = '2';
      cost.value = '0';
      showMix();
    });
    showMix();
  }

  if (get('week')) {
    const original = [120, 120, 0, 120, 120, 180, 0];
    const names = ['월', '화', '수', '목', '금', '토', '일'];
    const mins = get('mins');
    const days = names.map((name, i) => {
      const row = document.createElement('div');
      const label = document.createElement('label');
      const bar = document.createElement('span');
      const control = document.createElement('select');
      row.className = 'al-weekday';
      label.textContent = name;
      bar.setAttribute('aria-hidden', 'true');
      control.id = 'al-day-' + i;
      label.htmlFor = control.id;
      control.setAttribute('aria-label', name + '요일에 편집할 시간');
      for (let m = 0; m <= 300; m += 15) {
        const option = document.createElement('option');
        option.value = String(m);
        option.textContent = m === 0 ? '쉬는 날' : m + '분';
        control.appendChild(option);
      }
      control.value = String(original[i]);
      control.addEventListener('change', showWeek);
      row.append(label, bar, control);
      get('days').appendChild(row);
      return { bar, control };
    });
    function showWeek() {
      const each = Number(mins.value);
      range('mins', each + '분');
      let total = 0;
      const missed = [];
      days.forEach(({ bar, control }, i) => {
        const t = Number(control.value);
        bar.className = 'al-track' + (t < each ? ' al-short' : '');
        bar.style.setProperty('--al-time', t / 3 + '%');
        bar.style.setProperty('--al-need', each / 3 + '%');
        total += t;
        if (t < each) missed.push(names[i] + '요일');
      });
      const weekly = Math.min(7, Math.floor(total / each));
      const slack = total - each * 7;
      put('clock', '가능한 시간 ' + hours(total) + ' · 7편에 ' + hours(each * 7));
      put('each', '매일 납품하면 ' + count(7 - missed.length) + ' 가능');
      put('miss', missed.length === 0 ? '매일 한 편씩 끝낼 수 있어요.' :
        missed.length === 7 ? '하루 안에 한 편을 끝낼 수 있는 날이 없어요.' :
          missed.join('·') + ' 마감을 놓쳐요.');
      put('batch', '몰아서 납품하면 ' + count(weekly) + ' 가능');
      put('rest', slack > 0 ? '7편을 끝내고 ' + hours(slack) + ' 남아요.' :
        slack === 0 ? '7편을 끝내면 여유 시간이 없어요.' :
          '7편을 마치려면 ' + hours(-slack) + ' 더 필요해요.');
    }
    mins.addEventListener('input', showWeek);
    get('week-reset').addEventListener('click', () => {
      days.forEach(({ control }, i) => { control.value = String(original[i]); });
      mins.value = '90';
      showWeek();
    });
    showWeek();
  }

  if (get('letter')) {
    const message = get('message');
    const starts = {
      test: '테스트할 영상 길이와 참고 영상을 받을 수 있을까요?',
      single: '완성본 한 편의 길이와 참고 영상을 받을 수 있을까요?',
      many: '매달 제가 맡을 편수와 한 편의 길이, 그중 제가 영상을 찾을 편수를 알 수 있을까요?'
    };
    const sources = {
      unknown: '촬영본과 대본은 어디까지 준비돼 있을까요?',
      both: '보내 주실 원본 전체 길이와 대본에 꼭 맞춰야 할 장면이 궁금합니다.',
      video: '촬영본은 총 몇 분일까요? 장면 선정과 대본 작성도 제가 맡으면 될까요?',
      plan: '기획안에 맞춰 영상 검색과 대본 작성, 음성 제작까지 맡길 예정이신가요?'
    };
    const deadlines = {
      release: '게시 전에 자료를 주시는 날과 시안·최종본이 필요한 시각을 알려 주세요.',
      day: '당일 몇 시에 자료를 받고 언제까지 수정 의견을 받아 최종본을 보내면 될까요?',
      week: '일주일 치 자료를 한꺼번에 받을 수 있을까요? 중간 검토와 최종 마감은 언제일까요?'
    };
    function reply() {
      const job = get('job').value;
      const file = get('project').checked ?
        '편집 파일을 열 프로그램과 버전, 함께 넘길 자료의 범위도 궁금합니다.' :
        '완성 영상만 전달드리면 될까요?';
      const pay = job === 'test' ?
        '채택 여부에 따른 테스트 대금과 지급일, 결과물을 어디에 쓰실지도 알려 주세요.' :
        '편당 예산과 검수 완료 기준, 정산 마감일과 지급일을 알려 주세요.';
      message.value = [
        '안녕하세요. ' + starts[job] + ' ' + sources[get('send').value],
        deadlines[get('due').value] + ' 수정 요청은 어느 분이 몇 차례 모아 주실까요? ' + file,
        pay + ' 확인 후 가능한 일정과 견적을 말씀드리겠습니다.'
      ].join('\n\n');
      put('copied', '');
    }
    ['job', 'send', 'due', 'project'].forEach(name => get(name).addEventListener('change', reply));
    get('copy').addEventListener('click', async () => {
      const draft = message.value;
      try {
        await navigator.clipboard.writeText(draft);
        if (draft === message.value) put('copied', '답장을 복사했어요. 보내기 전에 내 연락 가능 시간을 적어 주세요.');
      } catch {
        message.focus();
        message.select();
        put('copied', '선택된 문장을 길게 누르거나 복사 단축키를 사용해 주세요.');
      }
    });
    reply();
  }
})();
const scenes=[
 ['딸기 과육 → 우유 붓기 → 완성된 잔','딸기로 시작','첫 5초부터 컵에 딸기가 얼마나 들어가는지 보여 줄 수 있어요.'],
 ['우유 붓기 → 딸기 과육 → 완성된 잔','우유로 시작','우유가 분홍색으로 변하는 순간이 먼저 보여요. 딸기 양이 잘 안 보인다면 바로 다음에 컵 안을 가까이서 보여 주세요.'],
 ['완성된 잔 → 딸기 과육 → 우유 붓기','완성된 잔으로 시작','어떤 음료인지 바로 보여요. 첫 화면에 메뉴 이름을 넣고 딸기를 담는 장면으로 이어 보세요.']
];
const buttons=$$('.film button');
const mini=buttons.map(b=>b.querySelector('svg').cloneNode(true));
const preview=document.createElement('div');preview.className='outSequence';preview.setAttribute('aria-hidden','true');$('#clipOrder').before(preview);
function selectScene(i){
 const order=[[0,1,2],[1,0,2],[2,0,1]][i];
 buttons.forEach((btn,j)=>{btn.setAttribute('aria-pressed',String(i===j));btn.querySelector('span').textContent=i===j?'첫 장면':'선택'});
 $$('.choices b').forEach((el,j)=>el.classList.toggle('on',i===j));
 preview.replaceChildren(...order.map((j,k)=>{const el=document.createElement('div'),t=document.createElement('span');t.textContent=['0~5초','5~23초','23~30초'][k];el.append(mini[j],t);return el}));
 $('#clipOrder').textContent=scenes[i][0];setTextWithLead($('.explain'),scenes[i][1],scenes[i][2]);
}
buttons.forEach((b,i)=>b.onclick=()=>selectScene(i));selectScene(0);
const practice=$$('.practice input');
function updatePractice(){
 const valid=practice.every(i=>i.value!==''&&i.validity.valid);
 const total=practice.reduce((sum,i)=>sum+Number(i.value),0);
 $('#useTime').disabled=!valid||!total;
 $('#practiceTime').textContent=valid&&total?'합계 '+duration(total):'시간을 분 단위로 확인해 주세요';
}
practice.forEach(i=>i.oninput=updatePractice);updatePractice();
$('#useTime').onclick=()=>{
 ['prep','job','extra'].forEach((n,k)=>{$('#m-'+n).value=practice[k].value});
 $('#monthSettings').open=true;$('#m-job').dispatchEvent(new Event('input',{bubbles:true}));$('#calculator').scrollIntoView({block:'start'});
};
})();
