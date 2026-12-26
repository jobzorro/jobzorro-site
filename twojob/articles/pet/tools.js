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
const shots=[
 ['도착','소파 아래에 두부가 보여요. 억지로 꺼내지 않고, 어디에 있는지 확인한 뒤 그릇을 살펴요.'],
 ['돌봄','사료가 그릇 높이의 절반쯤까지 차 있어요. 사진을 찍어 두고, 부탁받은 양만큼 새로 담아요. 물을 갈고 화장실도 치워요.'],
 ['마무리','두부가 있던 곳과 사료가 남은 양을 사진과 함께 전해요. 문이 제대로 잠겼는지 확인해요.']
];
$$('.film button').forEach((btn,i)=>btn.onclick=()=>{
 $$('.film button').forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));
 $$('.choices b').forEach((b,j)=>b.classList.toggle('on',i===j));
 setTextWithLead($('.explain'),...shots[i]);
});
const rates={"30": [15000, 5000], "60": [22000, 7000], "pct": 20};
let selected=30;
const amounts=(mins,n)=>rates[mins][0]+(n-1)*rates[mins][1];
function showRate(mins){
 selected=mins;
 $$('.switch button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sec===mins)));
 $('#secLabel').textContent=mins+'분';
 $$('.rates tbody tr').forEach((tr,i)=>{
  const cost=amounts(mins,i+1), cut=cost*rates.pct/100;
  tr.cells[1].textContent=won(cost);tr.querySelector('td b').textContent=won(cost-cut);
  tr.querySelector('td small').textContent='수수료 '+won(cut);
 });
 $('#secNote').textContent='고양이 한 마리가 더 있으면 '+mins+'분 기준 '+won(rates[mins][1])+'이 추가돼요. 펫시터가 정해진 범위에서 가격을 조정할 수 있어요. 표에서는 표준비용에 수수료 20%만 적용했어요.';

}
$$('[data-sec]').forEach(b=>b.onclick=()=>showRate(+b.dataset.sec));
function clock(t){return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function route(){
 const a=+$('#trip').value,b=+$('#entry').value;
 for(const id of ['trip','entry']){
  const txt=$('#'+id).value+'분';
  $('#'+id).setAttribute('aria-valuetext',txt);$('#'+id+'Out').textContent=txt;$('#'+id+'Text').textContent=txt;
 }
 $('#leave').textContent=clock(1140-a-b);$('#arrive').textContent=clock(1140-b);
 $$('.travelBar i').forEach((el,i)=>el.style.flexGrow=[a,b,30][i]);
 $('#room').textContent=clock(1140-a-b)+'까지 회사에서 출발하면 돼요. 돌봄을 마칠 때까지 '+duration(a+b+30)+'이 걸려요.';
}
$('#trip').oninput=$('#entry').oninput=route;
route();showRate(30);
const checks=$$('#list input'),storageKey='jz:visits:checks.1';
try{const saved=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(saved))checks.forEach((el,i)=>el.checked=saved[i]===true)}catch(e){}
function checkTotals(save){
 $('#checks').textContent=checks.filter(c=>c.checked).length+' / '+checks.length;
 if(save){try{localStorage.setItem(storageKey,JSON.stringify(checks.map(c=>c.checked)))}catch(e){$('#checknote').textContent='현재 페이지를 닫으면 체크 상태가 사라져요.'}}
}
for(const el of checks)el.onchange=()=>checkTotals(true);
$('.resetcheck').onclick=()=>{checks.forEach(el=>el.checked=false);checkTotals(true)};
checkTotals(false);
$('#copy').onclick=async()=>{
 const target=$('#request'),msg=$('#copymsg');
 try{await navigator.clipboard.writeText(target.innerText);msg.textContent='문의 문장을 복사했어요.'}
 catch(e){const r=document.createRange();r.selectNodeContents(target);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);let ok=false;try{ok=document.execCommand('copy')}catch(e){}msg.textContent=ok?'문의 문장을 복사했어요.':'선택한 문장을 복사해 주세요.';if(ok)sel.removeAllRanges()}
};
})();
