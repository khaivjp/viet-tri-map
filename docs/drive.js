import {attempt,challenges,drive} from './track.js?v=2.0.1'

// Origin: midway between two tires, wheel separation 16 cm, 3.1 pixels/cm.
function car(x,y,angle){
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="-20" y="-24" width="40" height="48" rx="9" fill="#c4f6de" stroke="#65dcb7" stroke-width="2"/>
    ${[-25,25].map(cx=>`<g transform="translate(${cx} 0)">
      <rect x="-6" y="-16" width="12" height="32" rx="3" fill="#081c26" stroke="#90a8b4"/>
      ${[-10,-5,0,5,10].map(y=>`<path d="M-4 ${y}h8" stroke="#668494" stroke-width="2"/>`).join('')}
    </g>`).join('')}
    <rect x="-11" y="-28" width="22" height="9" rx="3" fill="#0b3c47"/>
    <circle cx="-5" cy="-24" r="2.6" fill="#ffc869"/><circle cx="5" cy="-24" r="2.6" fill="#ffc869"/>
    <path d="M0 -14L11 7 0 3 -11 7Z" fill="#075948"/>
    <path d="M-8 15h16" stroke="#167a64" stroke-width="4" stroke-linecap="round"/>
  </g>`
}
export function drawing(l,r){
  let path='',x,y,turn
  for(let k=0;k<=60;k++){
    const d=drive(l,r,k/30)
    x=190+d.x*3.1;y=226-d.y*3.1;turn=-d.a*180/Math.PI
    path+=(k?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)
  }
  return `<svg class="ro-path" viewBox="0 0 380 280" role="img" aria-label="Xe nhìn từ trên xuống. Vị trí sau hai giây, vạch đứt là đường đi thẳng tham chiếu.">
    <path d="M190 226V24" stroke="#86a7ab" stroke-dasharray="4 6"/>
    <path d="${path}" fill="none" stroke="#76e7bf" stroke-width="4" stroke-linecap="round"/>
    <circle cx="190" cy="226" r="5" fill="#ffcc76"/>
    <text x="190" y="272" font-size="14" text-anchor="middle" fill="#c4d9db">Xuất phát</text>
    ${car(x,y,turn)}
  </svg>`
}
export function simulator(row,readOnly){
  const sliders=['trái','phải'].map((side,i)=>`<label for="wheel${i}">Bánh ${side} <output id="speed${i}">20 cm/s</output>
    <input id="wheel${i}" type="range" min="0" max="30" value="20" step="1"></label>`).join('')
  return `<section class="ro-sim" id="ro-sim">
    <div class="ro-screen"><div id="roDrawing">${drawing(20,20)}</div>
      <div aria-live="polite" id="roRead">20 / 20 cm/s · Đi thẳng 40 cm</div>
    </div>
    <div class="ro-console">
      <div class="ro-kicker">Mô phỏng · 2 giây</div><h2>Thử lái xe hai bánh</h2>
      <p>Hai bánh cách nhau 16 cm, không trượt. Chọn tốc độ, đoán hướng rồi chạy thử. Làm đúng cả bốn trạng thái.</p>
      ${sliders}
      <div class="ro-run"><label for="guessDir">Dự đoán hướng xe</label><div>
        <select id="guessDir">${challenges.map(c=>`<option value="${c.code}">${c.name}</option>`).join('')}</select>
        <button class="go" type="button" id="runDir">Chạy thử</button>
      </div></div>
      <div id="roRuns" class="ro-chips"></div>
      <p id="roHint" role="status">${readOnly?'Chế độ luyện tập.': 'Thử 0/0 trước, sau đó thử hai bánh cùng chạy.'}</p>
    </div>
  </section>`
}
export function bindDrive(root,row,changed){
  const get=id=>root.querySelector('#'+id)
  const wheels=[get('wheel0'),get('wheel1')]
  const chips=()=>get('roRuns').innerHTML=challenges.map(c=>{
    const ok=row.runs.includes(c.code)
    return `<span class="${ok?'ro-met':''}">${ok?'✓':'○'} ${c.name}</span>`
  }).join('')
  chips()
  wheels.forEach((wheel,i)=>wheel.oninput=()=>{
    get('speed'+i).textContent=wheel.value+' cm/s'
    get('roRead').textContent='Chưa chạy cặp tốc độ mới'
    get('roDrawing').innerHTML=drawing(0,0)
    get('roHint').textContent='Chọn dự đoán rồi bấm Chạy thử.'
  })
  get('runDir').onclick=()=>{
    const [l,r]=wheels.map(el=>Number(el.value))
    const d=drive(l,r)
    const name=challenges.find(c=>c.code===d.code).name
    get('roDrawing').innerHTML=drawing(l,r)
    get('roRead').textContent=l+' / '+r+' cm/s · '+name+(d.a?' '+Math.abs(d.a*180/Math.PI).toFixed(1).replace('.',',')+'°':'')+' · '+d.distance+' cm'
    get('roHint').textContent=attempt(row,l,r,get('guessDir').value)
    chips();changed()
  }
}
