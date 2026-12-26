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
const screens=$$('.sampleview');
$$('.looks button').forEach((b,i)=> b.onclick=()=>{
 screens.forEach((el,j)=>el.hidden=j!==i);
 $$('.looks button').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
 $('.demohelp').textContent=i?'오늘 먼저 할 일은 소금상점 과제 첨부예요. 두 곳의 마감이 9시간 차이 나요.':'세 곳 모두 금요일이네요. ‘오늘 할 일만’을 눌러 보세요.';
});

const checks=$$('#list input'),storageKey='jz:notion:checks.1';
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
