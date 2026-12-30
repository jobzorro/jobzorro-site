/* 직무마다 질문 3개 먼저, 나머지는 단추로 */
document.querySelectorAll('.iq-job').forEach(j=>{const n=j.querySelectorAll('.iq-list>li').length;if(n<5)return;j.classList.add('fold');const b=document.createElement('button');b.type='button';b.className='x-more';b.textContent='나머지 '+(n-3)+'개 더 보기';b.onclick=()=>{j.classList.remove('fold');b.remove()};j.appendChild(b)});
