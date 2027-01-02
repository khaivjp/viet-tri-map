import {holesByName as H, holes, net, nets, desc, bus, rows, COLS, occupied, solve, diagnose, add, R, wire, LED, SW, make, validate, unsafe, lit, ohms, ohm, leds, q, label, isPN} from './circuit.js'
import {currentTrace, toolNames, toolIcon, drawPart, marker, hint, strip, allStrips, board, defs, wireColors, W, HH} from './draw.js'
import {advanced,cap,footValid,footprint,legs,pinsOf,rigid,caps,modes,periods,startClock,commitFrame} from './devices.js'
import {planProgress,observe,pinText} from './lessons.js'
import {tasks,count,freeIndex} from './missions.js'
const icons={
  check:'M4 13l5 5L21 6',circle:'M9 12l2 2 4-4 M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0',
  guide:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.01',
  tasks:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  zoom:'M6 12h12 M12 6v12',minus:'M6 12h12',
  board:'M4 4h16v16H4z M8 8h.1m3.9 0h.1m3.9 0h.1M8 12h.1m3.9 0h.1m3.9 0h.1M8 16h.1m3.9 0h.1m3.9 0h.1',
  trash:'M3 6h18 M6 6l1 15h10l1-15 M9 6V3h6v3 M10 10v7M14 10v7',
  undo:'M8 4L3 9l5 5M3 9h11a6 6 0 1 1 0 12h-3',
  redo:'M16 4l5 5-5 5m5-5H10a6 6 0 1 0 0 12h3',
  alert:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v5m0 3h.01',
  on:'M12 2v10M6 5a9 9 0 1 0 12 0',
  scan:'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4m4-3 3 3 7-7',
  tip:'M9 18h6M10 22h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7Z',
  close:'M6 6l12 12M18 6 6 18', wire:'M4 8a2 2 0 1 0 0-4 2 2 0 1 0 0 4M6 6h8a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h8m2-2a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  undo2:'M4 10A8 8 0 1 1 5 17M4 4v6h6',
  bolt:'M14 2L4 14h7l-1 8 10-12h-7Z',
  target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
  book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  drag:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3'
}
function icon(k){return `<svg class="wi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
const $=id=>document.getElementById('wb-'+id)
const app=document.getElementById('app')
const storeKey='machlab.breadboard.2', savedKey='machlab.benchHistory.2'
const palette={red:'Đỏ',blue:'Xanh dương',teal:'Xanh ngọc',yellow:'Vàng',violet:'Tím',black:'Đen'}
const b=(act,t,ico='',cls='',aria=t,extra='')=>`<button type="button" data-action="${act}" title="${aria}" aria-label="${aria}" class="${cls}" ${extra}>${ico?icon(ico):''}${t}</button>`
const options=(items,v)=>items.map(([key,t])=>`<option value="${key}" ${String(key)===String(v)?'selected':''}>${t}</option>`).join('')
const volts=[3.3,5,9].map(n=>[n,q(n)+' V'])
const clone=x=>JSON.parse(JSON.stringify(x))
let state,sol,issues,shown=0,active=false,sel=null,tool='wire',pending='',probe=[],power=false,zoom=1,strips=false,guide=true,drag=null,flash='',flashTimer,ignoreClick=false
let pan=false,flow=false
let clock=startClock(),nextTick=0,timer=null,assist=true,stage=null,feedbackId='',capIndex=0
let settings={cap:1000,mode:'blink',period:2000,wire:'auto',res:330,led:'red'},undo=[],redo=[],won=[],storageOK=true
const fresh=i=>({task:i,...tasks[i].setup()})
function load(){
 state=fresh(0)
 try{
  const old=JSON.parse(localStorage.getItem(storeKey))
  if(old&&tasks[old.task]&&Number.isInteger(old.task)&&validate(old))state=old
  const score=JSON.parse(localStorage.getItem(savedKey))
  if(Array.isArray(score))won=score.filter(k=>Number.isInteger(k)&&tasks[k]?.test)
 }catch{}
}
function showBenchProgress(){
 const badge=document.getElementById('progress')
 if(active&&badge)badge.textContent=won.length+' / '+count+' bài thực hành'
}
function save(){
 showBenchProgress()
 try{localStorage.setItem(storeKey,JSON.stringify(state));localStorage.setItem(savedKey,JSON.stringify(won));storageOK=true}catch{storageOK=false}
}
function panMode(on){
 pan=zoom>1&&on
 $('svg').classList.toggle('wb-panning',pan)
 const hand=uibtn('pan')
 hand.hidden=zoom===1
 hand.setAttribute('aria-pressed',pan)
 hand.title=pan?'Quay lại cắm dây':'Kéo để di chuyển bảng'
 status()
}
function mount(){
 if(active)return
 active=true
 document.body.classList.add('workmode')
 document.querySelectorAll('header nav button').forEach(el=>el.classList.remove('active'))
 load()
 showBenchProgress()
 app.innerHTML=`<div id="wb-root">
 <div class="wb-title"><div><h1>Bàn thực hành</h1><span id="wb-save"></span></div><div>${b('help','Hướng dẫn','guide','wb-btn')} ${b('tasks','Chọn bài','tasks','wb-btn wb-main')}</div></div>
 <div id="wb-new">${b("new","Bài 8–13 · Tụ điện, transistor và STM32","book","wb-course")}${b("task:7","Bàn trống","board")}</div>
 <div class="wb-columns">
 <div class="wb-left">
 <div class="wb-tools" id="wb-tools" aria-label="Khay linh kiện"></div>
 <div id="wb-opts"></div>
 <div class="wb-stage">
 <div class="wb-bar"><div class="wb-supply"><label>${icon('bolt')}<span>Nguồn DC</span><select aria-label="Điện áp nguồn" id="wb-volts">${options(volts,state.volts)}</select></label><div id="wb-total"></div></div>
 <div>${b('check','Kiểm tra','scan','wb-dark')} ${b('power','Bật nguồn','on','wb-run')}</div></div>
 <div id="wb-prompt" hidden></div>
 <div id="wb-view"><div id="wb-zoom">
 <svg id="wb-svg" viewBox="0 0 ${W} ${HH}" role="application" aria-label="Bảng cắm 18 cột. Chọn hai lỗ bằng chuột, cảm ứng hoặc dùng nút Chọn lỗ." tabindex="0">
 ${defs()}<g id="wb-base">${board()}</g><g id="wb-strips"></g><g id="wb-parts"></g><g id="wb-trace" pointer-events="none"></g><g id="wb-flags" pointer-events="none"></g><g id="wb-hover" pointer-events="none"></g></svg>
 </div></div>
 <div class="wb-stats"><span id="wb-live"></span><div class="wb-scale">${b('pan','','drag','','Kéo để di chuyển bảng','hidden')}${b('out','','minus','','Thu nhỏ')}${b('fit','100%','','','Vừa màn hình')}${b('in','','zoom','','Phóng to')}</div></div>
 </div>
 <div id="wb-instruments" hidden></div>
 <div id="wb-foot">${b('undo','','undo','','Hoàn tác')}${b('redo','','redo','','Làm lại')}<i></i>${b('strips','Nhóm lỗ','board','','Hiện nhóm lỗ thông nhau')}${b('flow','Dòng điện','bolt','','Xem đường dòng điện')}${b('pick','Chọn lỗ','target','','Nhập tọa độ lỗ cắm')}${b('clear','Xóa hết','trash','wb-delete','Xóa hết linh kiện')}</div>
 <div class="wb-legend"><span><em>+</em> Thanh dương</span><span><em>−</em> Thanh âm</span><span>Khe giữa cách điện</span></div>
 </div>
 <div class="wb-right">
 <div id="wb-task"></div>
 <div id="wb-step" hidden></div><div id="wb-error" aria-live="polite"></div>
 <div id="wb-detail"></div>
 <details class="wb-list"><summary id="wb-inventory"></summary><div id="wb-list"></div></details>
 </div></div>
 <div class="wb-disclaimer">${icon('guide')}<span>Mạch một chiều. Hai thanh (+) và (−) đã nối sẵn với nguồn. Dòng và độ sáng là giá trị gần đúng. ${b('about','Cách tính')}</span></div>
 <div id="wb-toast" role="status" hidden></div><dialog id="wb-modal"></dialog></div>`
 const root=$('root')
 root.addEventListener('click',action)
 root.addEventListener('change',change)
 root.addEventListener('pointerdown',down)
 root.addEventListener('pointermove',move)
 root.addEventListener('pointerup',up)
 root.addEventListener('pointercancel',cancelDrag)
 root.addEventListener('lostpointercapture',e=>{if(drag&&drag.ptr===e.pointerId)cancelDrag()})
 $('svg').addEventListener('pointerleave',()=>{if(!drag){$('hover').innerHTML='';status()}})
 $('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}})
 document.addEventListener('keydown',key)
 timer=setInterval(animate,70)
 window.machLeave=()=>{clearInterval(timer);active=false;document.removeEventListener('keydown',key);power=false;resetSelection();assist=true;drag=null;pan=flow=false;zoom=1;tool='wire';clearTimeout(flashTimer);flash='';guide=true;shown=0}
 update();if(assist)prepareStep();setZoom(1);scrollTo(0,0)
}
function nav(){
 if(location.hash==='#ban-mach'||location.hash==='#bai-moi'){
   mount()
   if(location.hash==='#bai-moi'){history.replaceState(null,'',location.pathname+location.search+'#ban-mach');chooser(true)}
 }
 else if(active)window.page(2)
}
window.addEventListener('hashchange',nav)
function get(id){return state.parts.find(p=>p.id===id)}
function err(){return issues[shown]||issues[0]}
function resetSelection(){refit=null;pending='';sel=null;probe=[]}
function tell(message){
 const el=$('toast');flash=message;el.textContent=message;el.hidden=false
 clearTimeout(flashTimer);flashTimer=setTimeout(()=>{if(active)el.hidden=true;flash=''},3200)
}
function snapshot(){undo.push(clone(state));if(undo.length>100)undo.shift();redo=[]}
function changeBoard(fn,choice='',keep=false){
 snapshot()
 const wasOn=power
 fn()
 resetSelection();sel=choice;shown=0
 if(!keep){power=false;clock=startClock()}
 if(power&&unsafe(solve(state,clock),state.parts)){power=false;tell('Đã ngắt nguồn. Hãy xem vị trí lỗi.')}
 else if(wasOn&&!keep)tell('Đã tắt nguồn để thay đổi mạch.')
 save();update()
}
function restore(from,to){
 if(!from.length)return;
 to.push(clone(state));state=from.pop();resetSelection();shown=0;power=false;save();update();if(assist)prepareStep()
}
function settingsRes(v){return `<select id="wb-res" aria-label="Giá trị điện trở">${options([...new Set(ohms.concat(v))].sort((a,b)=>a-b).map(r=>[r,ohm(r)]),v)}</select>`}
function swatches(colors,val){
 return Object.entries(colors).map(([k,c])=>b('color:'+k,'','','wb-swatch'+(k===val?' chosen':''),palette[k]||leds[k]?.[0]||'Tự chọn màu',`style="--sw:${c}" aria-pressed="${k===val}"`)).join('')
}
function paletteRender(){
 $('tools').innerHTML=Object.entries(toolNames).map(([k,name])=>`<button data-tool="${k}" data-action="tool:${k}" aria-pressed="${tool===k&&!sel}" class="wb-tool" title="${k==='meter'?'Đo hiệu điện thế':name+(['mcu','npn'].includes(k)?' · Kéo hoặc chạm lỗ đầu tiên':' · Kéo thả hoặc chọn hai lỗ')}">${toolIcon(k,k==='wire'?(settings.wire==='auto'?'teal':settings.wire):settings.led,settings.res)}<span>${name}</span></button>`).join('')
 const p=get(sel),kind=p?.kind||tool,variant=p?.color||settings[kind];
 let knob=kind==='wire'?swatches({auto:'conic-gradient(#ff6056,#ffdb75,#13b58e,#3e80d4,#ff6056)',...wireColors},variant):kind==='res'?settingsRes(p?.value||settings.res):kind==='led'?swatches(Object.fromEntries(Object.entries(leds).map(([k,v])=>[k,v[2]])),variant):''
 if(kind==='cap')knob=`<select id="wb-cap" aria-label="Điện dung">${options(caps.map(n=>[n,q(n)+' µF']),p?.value||settings.cap)}</select>`
 if(kind==='mcu')knob=chipOptions(p)
 const tip={mcu:'Chạm lỗ 3V3. Các chân khác sẽ cắm tự động.',npn:'Chạm lỗ E để đặt cả ba chân E, B, C.',cap:'Chạm cực (+), rồi cực (−) có dải sáng.',wire:'Chạm hai lỗ hoặc kéo từ lỗ này sang lỗ khác.',res:'Đặt hai chân ở hai nhóm lỗ khác nhau.',led:'Chạm lỗ cho anốt (+), sau đó chọn catốt (−).',switch:'Cắm vào hai lỗ. Chạm thân để đóng hoặc mở.',diode:'Đầu có vạch là catốt (−), cắm sau.',meter:'Chạm lần lượt điểm đo đỏ và đen.'}[tool]
 $('opts').innerHTML=`<div>${p?'<b>'+p.id+'</b>':kind==='wire'?'<span class="wb-colorname">'+(palette[variant]||'Tự động')+'</span>':''}${knob}</div>`+(p?`<div class="wb-actions">${isPN(p)||p.kind==='cap'?b('flip','Đảo cực','undo2'):''}${p.kind==='switch'?b('toggle',p.closed?'Mở':'Đóng','on'):''}${rigid(p)?b('shift','Dời vị trí','drag'):b('rewire','Cắm lại','target')}${b('remove','Gỡ','trash','wb-delete')}${b('cancel','','close','','Bỏ chọn')}</div>`:`<span class="wb-hint">${pending?'Đã chọn '+pending+'. Chọn lỗ tiếp theo.':tip}</span>${refit||pending||probe.length?b('cancel','','close','','Hủy chọn lỗ'):''}`)
}
function renderMission(){
 const m=tasks[state.task],passed=m.test&&won.includes(state.task),complete=m.test&&power&&!unsafe(sol,state.parts)&&m.test(state,sol);
 if(m.plan){renderGuided(m,passed,complete);return}
 $('step').hidden=true;$('prompt').hidden=true
 $('task').innerHTML=`<div class="wb-mhead">${icon('book')} ${m.name}${m.test?' / '+count:''} ${passed?'<span>✓ Đã đạt</span>':''}${b('restart','','undo2','','Làm lại bài này')}</div>
 <h2>${m.title}</h2><p>${complete?'Đúng rồi! '+(state.task===0?'Dây nối hai dải kim loại qua khe giữa, tạo đường về thanh âm.':'Mạch đạt mục tiêu của bài này.'):m.intro}</p>
 <div class="wb-mbtn">${b('steps','Từng bước','tip')}${complete?b('task:'+(state.task===6?11:state.task+1),'Bài tiếp theo','','wb-next'):''}</div>`
}
function renderFeedback(){
 const m=tasks[state.task],f=err()
 $('error').hidden=!!(stage?.step&&assist&&f.type!=='stop'&&!power&&!stage.fault&&!['warn'].includes(f.type))
 const bad=f.type==='stop'||f.type==='warn',canPatch=f.patch&&!(f.patch.pair&&pending);
 const tag=f.type==='stop'?'Đã chặn cấp nguồn':f.type==='ok'?(power?'Đang hoạt động':'Có thể cấp nguồn'):f.type==='gap'?'Tìm chỗ hở':f.type==='warn'?'Cần kiểm tra':'Gợi ý';
 let button=''
 if(canPatch&&f.patch.insert)button=b('apply','Thêm điện trở nối tiếp','','wb-solve')
 else if(canPatch&&f.patch.supply)button=b('apply','Đặt nguồn '+q(f.patch.supply)+' V','','wb-solve')
 else if(canPatch&&f.patch.anchor)button=b('apply','Dời '+f.patch.id+' đến '+f.patch.anchor,'','wb-solve')
 else if(canPatch&&f.patch.mode)button=b('apply','Chọn '+modes[f.patch.mode],'','wb-solve')
 else if(canPatch&&f.patch.value&&get(f.patch.id)?.kind==='cap')button=b('apply','Đổi sang '+q(f.patch.value)+' µF','','wb-solve')
 else if(canPatch&&f.patch.move)button=b('apply','Chuyển sang '+f.patch.to,'','wb-solve')
 else if(canPatch)button=b('apply',f.patch.pair?'Chọn lỗ '+f.patch.pair[0]:f.patch.remove?'Gỡ '+f.patch.remove:f.patch.flip?'Đảo cực '+f.patch.flip:f.patch.toggle?'Đổi trạng thái '+f.patch.toggle:f.patch.value&&!f.patch.replace?'Đổi sang '+ohm(f.patch.value):'Thay bằng điện trở','', 'wb-solve')
 $('error').className='wb-feedback wb-'+f.type
 $('error').innerHTML=`<div class="wb-eyebrow">${icon(bad?'alert':f.type==='ok'?'circle':'scan')}${tag}${issues.length>1?b('nextIssue', (shown+1)+' / '+issues.length+' · Lỗi tiếp','','wb-toggle'):''}</div>
 <h3>${f.type==='ok'&&!power?(sol.devices?'Sẵn sàng chạy thử':'Mạch kín, nguồn đang tắt'):f.title}</h3><p>${!power&&f.type==='ok'?'Dự tính khi bật nguồn · ':''}${f.why}</p><div class="wb-fix">${bad||f.type==='gap'?'<b>Cách sửa</b> ':''}${f.fix}</div>
 <div class="wb-bottom">${button}${(f.marks.length||f.ids.length)?b('guide',guide&&(!sel||bad&&f.type==='stop'||f.patch?.move)&&tool!=='meter'?'Ẩn vị trí':'Chỉ vị trí','','wb-txt'):''}</div>`
}
function renderDetail(){
 const p=get(sel),el=$('detail')
 const text={wire:'Hai đầu dây trở thành cùng một điểm điện. Dây giao nhau không tự nối.',res:'Không phân cực. Chọn giá trị ở khay phía trên hoặc nhập số ôm bên dưới.',led:'Chân (+) là anốt. Chân (−) là catốt. Dùng điện trở nối tiếp để giới hạn dòng.',diode:'Vạch bạc ở catốt (−). Dòng thuận đi từ anốt tới catốt.',switch:'Khi đóng, hai chân thông nhau như một dây nối.'}
 if(p){
   const v=sol.read[p.id];
   if(advanced(p)){el.innerHTML=deviceDetail(p);el.hidden=false}
   else{
   const read=power&&v?`<div class="wb-read"><span>Áp hai chân<b>${v.u===null?'Chưa rõ':q(Math.abs(v.u),3)+' V'}</b></span>${v.i===null?'':'<span>Dòng<b>'+q(Math.abs(v.i)*1000,3)+' mA</b></span><span>Công suất<b>'+q(v.power*1000)+' mW</b></span>'}</div>`:'';
   el.innerHTML=`<h3>${toolNames[p.kind]} ${p.id}</h3>
   <div class="wb-pair">${b('end:a',(isPN(p)?'+ ':'Chân 1 · ')+p.a)}${b('end:b',(isPN(p)?'− ':'Chân 2 · ')+p.b)}</div>
   <p>${text[p.kind]}</p>${read}
   ${p.kind==='res'?'<div class="wb-manual"><input type="number" min="1" max="100000" step="1" value="'+p.value+'" id="wb-ohms" aria-label="Nhập số ôm"> Ω '+b('setR','Đặt')+'</div>':''}
   <p class="wb-small">Kéo thân để di chuyển. Kéo một chân hoặc chọn chân ở trên để đổi lỗ.</p>`
 } }else if(tool==='meter'){
   el.innerHTML=`<h3>Vôn kế DC</h3><p>Chạm que đỏ trước, que đen sau. Có thể đo ngay trên chân linh kiện.</p><div class="wb-dmm">${meter()}</div>${probe.length===2?b('swap','Đổi hai que')+' '+b('cancel','Đo lại'):''}`
 }else el.innerHTML=''
 el.hidden=!el.innerHTML
 $('inventory').textContent='Trên bảng ('+state.parts.length+')'
 $('list').innerHTML=state.parts.length?state.parts.map(c=>b('select:'+c.id,`<b>${c.id}</b> ${c.kind==='res'?ohm(c.value):c.kind==='led'?leds[c.color][0]:c.kind==='cap'?q(c.value)+' µF':toolNames[c.kind]} <span>${legs(c).join(' · ')}</span>`,'',sel===c.id?'wb-picked':'','Chọn '+label(c))).join(''):'Chưa có linh kiện.'
}
function meter(){
 const pins=probe.map((h,i)=>(i?'− ':'+ ')+h).join('   ')
 if(probe.length<2)return pins+' '+(probe.length?'Chọn que đen':'Chọn que đỏ')
 if(!power)return pins+' · Nguồn tắt'
 const [a,b]=probe.map(sol.voltage)
 return pins+' · '+(sol.node(probe[0])===sol.node(probe[1])?'0 V':a===null||b===null?'Điểm thả nổi':q(a-b,3)+' V')
}
function discharging(){return !!sol.devices?.some(d=>d.p.kind==='cap'&&d.i< -1e-7)}
function status(h=''){
 let t=pending?'Từ '+pending+' · Chọn lỗ thứ hai':sel?'Đang chọn '+sel+(rigid(get(sel))?' · Kéo cả linh kiện':' · Kéo chân để cắm lại'):tool==='meter'?meter():power?'Đang cấp nguồn':'Nguồn tắt'
 if(flow&&power&&!sel&&tool!=='meter'&&!pending){if(discharging())t='Dòng xả từ (+) của tụ qua tải về (−) của tụ';else if(sol.total)t='Dòng quy ước từ (+) về (−)'}
 if(h&&!(tool==='meter'&&probe.length===2))t=h+' · '+desc(h)
 if(pan)t='Kéo bảng · Chạm biểu tượng di chuyển để cắm tiếp'
 $('live').textContent=t
}
function paint(){
 $('strips').innerHTML=strips?allStrips():''
 const f=err(),ids=guide&&(['warn','stop'].includes(f.type)||f.patch?.move)?f.ids:[]
 $('parts').innerHTML=state.parts.slice().sort((a,b)=>Number(a.id===sel)-Number(b.id===sel)).map(p=>drawPart(p,{device:power?sol.devices?.find(d=>d.p.id===p.id):null,selected:sel===p.id,warning:ids.includes(p.id),litAmt:power&&lit(sol,p)?Math.min(1,Math.sqrt(sol.read[p.id].i/.014)):0,showName:true})).join('')
 let marks=''
 $('trace').innerHTML=flow&&power&&(sol.total||discharging())?currentTrace(sol.model||state.parts,sol):''
 if(guide&&(!sel||f.type==='stop'||f.patch?.move)&&tool!=='meter'){
   if(f.patch?.move)marks=marker(f.marks[0],'#b82922',f.marks[0])+marker(f.marks[1],'#006b55',f.marks[1],true)
   else if(f.patch?.pair)marks=hint(...f.patch.pair,'#a75306')
   else if(f.type==='gap'||f.type==='warn'||f.type==='stop'||f.type==='info')marks=f.marks.filter((h,i)=>i<4).map((h,i)=>marker(h,f.type==='info'?'#077c62':'#c43524',h,i%2!==0)).join('')
 }
 if(assist&&stage?.step&&!power&&guide&&!stage.fault&&f.type!=='stop'&&tool!=='meter'&&!sel){
   const p=stage.step.part
   marks=rigid(p)?legs(p).map((h,i)=>marker(h,i?'#28465c':'#007257',pinsOf(p)[i],i%2===1)).join(''):hint(p.a,p.b,'#086c59')
 }
 if(pending)marks+=strip(net(pending))+marker(pending,'#017e64',pending)
 if(probe.length)marks+=probe.map((h,k)=>marker(h,k?'#192832':'#c82f38',k?'−':'+',!!k)).join('')
 $('flags').innerHTML=marks;$('hover').innerHTML=''
 status()
}
function uibtn(id){return document.querySelector('#wb-root [data-action="'+id+'"]')}
function update(){
 if(!power)clock=startClock()
 sol=solve(state,clock)
 if(power&&!unsafe(sol,state.parts))observe(state,sol,clock)
 sol.events=clock.events
 stage=planProgress(tasks[state.task],state)
 issues=review();if(!issues[shown])shown=0
 if(unsafe(sol,state.parts))power=false
 if(power&&tasks[state.task].test?.(state,sol)&&!won.includes(state.task)){won.push(state.task);save();tell('Đã hoàn thành '+tasks[state.task].name.toLowerCase()+'!')}
 $('save').innerHTML=storageOK?icon('circle')+' Tự lưu trên máy':'Không thể lưu trên máy'
 $('volts').value=String(state.volts)
 $('total').innerHTML='<span>Dòng tổng</span><b>'+q(power?sol.total*1000:0,2)+' mA</b>'
 const run=uibtn('power')
 run.innerHTML=icon('on')+(power?'Tắt nguồn':'Bật nguồn')
 run.title=power?'Tắt nguồn':'Bật nguồn';run.setAttribute('aria-label',run.title);run.setAttribute('aria-pressed',power)
 uibtn('undo').disabled=!undo.length;uibtn('redo').disabled=!redo.length;uibtn('clear').disabled=!state.parts.length
 uibtn('flow').setAttribute('aria-pressed',flow)
 uibtn('strips').setAttribute('aria-pressed',strips)
 paletteRender();paint();renderMission();renderFeedback();renderDetail();instruments();feedbackId=summaryKey()
}

let refit=null
function modal(title,body){
 const d=$('modal')
 d.innerHTML=`<div class="wb-modal-title"><h2>${title}</h2>${b('close','','close','','Đóng cửa sổ')}</div>${body}`
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function chooseBoard(i){
 $('modal').close();tool='wire';guide=true;strips=false;settings={cap:1000,mode:'blink',period:2000,wire:'auto',led:'red',res:330};refit=null;
 assist=true;capIndex=0
 changeBoard(()=>state=fresh(i));prepareStep();setZoom(1);scrollTo(0,0)
}
function help(){
 modal('Cách dùng bàn mạch',`<div class="wb-steps">
 <p><b>1. Nhìn địa chỉ lỗ.</b> A4 là hàng A, cột 4. Thanh đỏ phía trên là cực dương, thanh xanh dưới là cực âm. Nguồn đã nối vào hai thanh.</p>
 <p><b>2. Bật Nhóm lỗ.</b> A4 đến E4 thông nhau vì có một dải kim loại bên dưới. F4 đến J4 thuộc dải khác. Giữa E4 và F4 là khe cách điện.</p>
 <p><b>3. Cắm linh kiện.</b> Kéo từ khay thả lên bảng, hoặc chọn loại rồi chạm lần lượt hai lỗ trống. Với LED, lỗ đầu là chân (+). Chọn lỗ cho phép nhập địa chỉ nếu màn hình nhỏ.</p>
 <p><b>4. Tự đi dây.</b> Chọn Dây nối, chạm hoặc kéo từ lỗ đầu đến lỗ cuối. Mỗi lỗ chỉ cắm được một chân. Muốn nối thêm, dùng lỗ trống cùng dải. Hai dây chồng hình không tự nối.</p>
 <p><b>5. Sửa vị trí.</b> Chạm thân để chọn, kéo cả thân để dời hoặc kéo một đầu để cắm lại. Nếu dây che nhau, chọn theo tên ở mục Trên bảng. Dùng Cắm lại để đổi cả hai chân.</p>
 <p><b>6. Kiểm tra rồi bật nguồn.</b> Đường nét đứt là gợi ý, chưa phải dây thật. Chỗ sai được khoanh đỏ. Khi đổi linh kiện, nguồn tự ngắt. Có thể chạm công tắc để đóng hoặc mở khi đang chạy.</p>
 <p><b>7. Đo điện áp.</b> Bật nguồn, chọn Đo áp rồi chạm hai lỗ muốn so sánh. Có thể đo ở lỗ đã cắm chân. Chọn lần nữa để bắt đầu phép đo mới.</p>
 <p><b>8. Theo dấu dòng điện.</b> Khi mạch có dòng, chọn Dòng điện để hiện vệt chuyển động từ (+) qua tải về (−), cả đoạn nằm trong bảng. Đây là đường đi minh họa, không thể hiện tốc độ hay dòng riêng của các dây song song.</p>
 <p><b>9. Xem gần.</b> Bấm dấu cộng để phóng to, chạm nút bốn hướng rồi kéo bảng đến vị trí cần xem. Chạm lại nút này để lắp mạch tiếp.</p>
 <p><b>10. Thử linh kiện mới.</b> Vào Bài 8–13. Khay tự chọn đúng dụng cụ và giá trị. Chạm một lỗ để đặt trọn bo STM32 hoặc transistor, hai lỗ để cắm tụ. Chọn Từng bước để xem sơ đồ cắm theo thứ tự.</p>
 <p>Phím tắt trên máy tính: Esc bỏ chọn, Delete gỡ linh kiện đang chọn, Ctrl/⌘ + Z hoàn tác, Shift + Ctrl/⌘ + Z làm lại.</p>
 </div>${b('stripsDemo','Thử xem nhóm lỗ','board','wb-main')}`)
}
function pick(){
 const h=pending||probe[0]||'',next=assist&&stage?.step?.part.kind===tool?legs(stage.step.part):tool==='wire'?err().patch?.pair:null,link=next&&next[0]===h?next[1]:next?.[0]||h||'E10'
 modal('Chọn lỗ theo tọa độ',`<p>${tool==='meter'?meter():pending?'Đã chọn '+pending+'. Chọn lỗ thứ hai.':'Chọn hàng và cột cho chân đầu của '+toolNames[tool].toLowerCase()+'.'}</p>
 <div class="wb-choice"><label>Hàng<select id="wb-row">${options([...rows].map(k=>[k,bus[k]||k]),link[0])}</select></label><label>Cột<select id="wb-col">${options(Array.from({length:COLS},(_,i)=>[i+1,i+1]),link.slice(1))}</select></label></div>
 <p id="wb-address"></p>${b('hole','Chọn lỗ này','target','wb-main')}`);address()
}
function address(){
 const h=$('row').value+$('col').value,o=occupied(state.parts,h)
 $('address').textContent=h+' · '+desc(h)+' · '+(o?'Đã có '+o.id:'Còn trống')
}
function goTool(k){
 panMode(false)
 resetSelection();refit=null;tool=k;update()
}
function choose(id){
 panMode(false)
 resetSelection();sel=id;refit=null;update()
}
function edit(id,x,live=false){changeBoard(()=>Object.assign(get(id),x),id,live)}
function toggle(id){edit(id,{closed:!get(id).closed},true)}
function remove(id){changeBoard(()=>state.parts=state.parts.filter(t=>t.id!==id));if(assist)prepareStep()}
function swap(id){const p=get(id),n=stage?.n;edit(id,{a:p.b,b:p.a});if(assist&&stage?.step&&n<stage.n)prepareStep()}
function stopPending(){refit=null;pending='';probe=[];sel=null;update()}
function applyFix(){
 const f=err().patch;if(!f)return
 if(f.pair){goTool('wire');tap(f.pair[0]);reveal(f.pair[1]);if(window.innerWidth<861)$('view').scrollIntoView({block:'center'});return}
 const n=stage?.n
 if(f.supply)changeBoard(()=>state.volts=f.supply)
 else if(f.mode)edit(f.id,{mode:f.mode})
 else if(f.anchor){const p=get(f.id);place({...footprint(p.kind,f.anchor,p.mode,p.period),id:p.id});return}
 else if(f.insert)changeBoard(()=>{get(f.insert).a=f.to;add(state.parts,R(f.start,f.end,f.value))})
 else if(f.move)edit(f.move,{[f.key]:f.to})
 else if(f.remove)remove(f.remove)
 else if(f.flip)swap(f.flip)
 else if(f.toggle)toggle(f.toggle)
 else if(f.replace){
   const w=get(f.replace)
   changeBoard(()=>{state.parts=state.parts.filter(t=>t.id!==f.replace);add(state.parts,R(w.a,w.b,f.value))})
 }else if(f.value)edit(f.id,{value:f.value})
 if(assist&&stage?.step&&(n<stage.n||f.supply))prepareStep()
}
function chooseValue(key,value){
 if(sel){const n=stage?.n;edit(sel,{[key]:value});if(assist&&stage?.step&&n<stage.n)prepareStep()}else{settings[tool]=value;paletteRender()}
}
function change(e){
 if(e.target===$('volts')){changeBoard(()=>state.volts=+e.target.value)}
 else if(e.target===$('cap'))chooseValue('value',+e.target.value)
 else if(e.target===$('mode')||e.target===$('period')){
    const key=e.target===$('mode')?'mode':'period',v=key==='period'?+e.target.value:e.target.value
    if(sel&&get(sel)?.kind==='mcu'){clock.events={};edit(sel,{[key]:v},true)}
    else{settings[key]=v;paletteRender()}
 }
 else if(e.target===$('res'))chooseValue('value',+e.target.value)
 else if(e.target===$('row')||e.target===$('col'))address()
}
function setZoom(z,anchor){
 const el=$('view'),x=anchor?anchor.x/W:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y=anchor?anchor.y/HH:(el.scrollTop+el.clientHeight/2)/el.scrollHeight
 zoom=Math.min(3,Math.max(1,z))
 $('zoom').style.width=(zoom*100)+'%';el.classList.toggle('wb-zoomed',zoom>1)
 uibtn('fit').textContent=Math.round(zoom*100)+'%'
 uibtn('in').disabled=zoom===3;uibtn('out').disabled=zoom===1
 panMode(false);el.scrollLeft=x*el.scrollWidth-el.clientWidth/2;el.scrollTop=y*el.scrollHeight-el.clientHeight/2
}
function reveal(h){if(!h||zoom===1)return;setZoom(zoom,H[h])}
function checkNow(run){
 if(!run||tool!=='meter'||err().type==='stop'){resetSelection();if(!assist||!stage?.step)tool='wire';else prepareStep()}
 guide=true;shown=0
 if(run){power=!power;nextTick=performance.now();if(power)clock=startClock()}
 update()
 const f=err()
 if(run&&power&&stage&&!stage.step&&innerWidth<=860)$('prompt').scrollIntoView({block:'start',behavior:'smooth'})
 if(run&&!power&&f.type==='stop')tell('Nguồn đã bị chặn · '+f.title)
 if(f.marks.length)reveal(f.marks[0])
 if(f.type==='stop'||!run){
   if($('error').hidden){$('step').scrollIntoView({block:'nearest'});tell('Làm tiếp bước đang được đánh dấu.');return}
   if(window.innerWidth<861)$('error').scrollIntoView({block:'nearest',behavior:'smooth'})
   $('error').animate?.([{opacity:.48},{opacity:1}],400)
 }else if(run&&power&&f.type!=='ok')tell(f.title)
}
function action(e){
 const btn=e.target.closest('button[data-action]');if(!btn)return
 if(ignoreClick&&btn.dataset.tool&&e.detail!==0){e.preventDefault();return}
 const [k,arg]=btn.dataset.action.split(':')
 switch(k){
 case 'help':help();break
 case 'close':$('modal').close();break
 case 'tasks':chooser(false);break
 case 'new':chooser(true);break
 case 'auto':autoPlaceStep();break
 case 'show':prepareStep(true);break
 case 'assist':assist=!assist;if(!assist){resetSelection();tool='wire'}update();if(assist)prepareStep(true);break
 case 'build':buildDemo();break
 case 'why':{
   const m=tasks[state.task],t=stage.step
   if(!t||power){modal('Thử mạch · '+m.name,'<p>'+m.tryIt+'</p>'+b('close','Quay lại bàn mạch','board','wb-main'));break}
   modal(t.title,'<div class="wb-loc">'+pinText(t.part)+'</div><p>'+t.why+'</p>'+b('close','Quay lại bàn mạch','board','wb-main'));break
 }
 case 'seeError':$('error').scrollIntoView({block:'center',behavior:'smooth'});break
 case 'program':program(get(arg));break
 case 'shift':{const p=get(sel);tool=p.kind;refit={id:p.id,end:'all'};sel=null;update();tell('Chạm vị trí mới của chân '+pinsOf(p)[0]);break}
 case 'pause':clock.hold=!clock.hold;nextTick=performance.now();instruments();break
 case 'zero':clock=startClock();nextTick=performance.now();update();break
 case 'cycle':capIndex++;instruments();break
 case 'pulse':toggle(arg);break
 case 'task':chooseBoard(+arg);break
 case 'restart':chooseBoard(state.task);break
 case 'steps':if(tasks[state.task].plan){walk();break}modal(tasks[state.task].title,`<div class="wb-steps">${tasks[state.task].steps.map((s,i)=>'<p><b>Bước '+(i+1)+'.</b> '+s+'</p>').join('')}</div>${b('close','Tự thực hành','check','wb-main')}`);break
 case 'about':modal('Mô hình điện một chiều',`<p>Các lỗ chung dải kim loại, dây và công tắc đóng có cùng điện thế. Dòng trong mạch được tính bằng định luật Kirchhoff và Ohm, có xét nhiều nhánh và chiều dẫn của điốt.</p><p>Điện áp thuận ở 10 mA được giả định là 2 V với LED đỏ, 2,1 V với vàng, 2,2 V với xanh lá, 3,1 V với xanh dương và 0,7 V với điốt. Độ dốc vùng dẫn tương đương 5 Ω. LED sáng theo dòng gần đúng.</p><p>Mô phỏng ngăn cấp nguồn khi hai cực chập nhau, dòng thuận qua LED hoặc điốt vượt 20 mA, hoặc điện trở tỏa trên 250 mW. Đây là ngưỡng dùng trong bài tập.</p><p>Vôn kế có điện trở vào lý tưởng. Điểm không có mốc điện thế xác định được báo là thả nổi. Tụ hóa được tính theo thời gian với bước 10 ms, bỏ qua điện trở ký sinh và dòng rò. Tắt nguồn hoặc thay dây đặt lại điện tích. Muốn quan sát xả, hãy dùng công tắc trong mạch và giữ nguồn bật.</p><p>NPN chỉ mô phỏng đóng cắt phía GND, không mô phỏng khuếch đại tuyến tính. Mô hình dẫn từ 25 µA ở B, ngưỡng B–E khoảng 0,65 V và C–E bão hòa khoảng 0,13 V. Không dùng kết quả này để suy ra thông số linh kiện thật.</p><p>STM32F103 được rút gọn thành nguồn 3,3 V, GND, PA0 kéo lên và PA1 xuất số. Dòng tổng chỉ tính các nhánh mô phỏng, bỏ qua phần lõi chip. Ngưỡng chặn 8 mA ở PA1, 5 mA ở B và 50 mA ở C hay tụ là quy ước của bài học. Không chạy firmware, không mô phỏng đánh thủng hay nhiệt.</p><p>Tham khảo <a href="https://www.st.com/resource/en/datasheet/stm32f103c8.pdf" target="_blank" rel="noopener">STM32F103C8</a> và <a href="https://www.onsemi.com/pdf/datasheet/2n3904-d.pdf" target="_blank" rel="noopener">2N3904</a>. Chỉ dùng cho thực hành ảo.</p>`);break
 case 'clear':modal('Dọn trống bàn mạch?',`<p>Các linh kiện và dây trên bàn sẽ được gỡ. Bạn có thể hoàn tác. Tiến độ bài học vẫn được giữ.</p>${b('empty','Xóa hết','trash','wb-delete')} ${b('close','Hủy')}`);break
 case 'empty':$('modal').close();refit=null;tool='wire';guide=false;changeBoard(()=>{state.parts=[];state.task=freeIndex});break
 case 'power':checkNow(true);break
 case 'check':checkNow(false);break
 case 'apply':applyFix();break
 case 'guide':guide=btn.textContent==='Chỉ vị trí';if(guide){resetSelection();tool='wire';reveal(err().marks[0]);if(window.innerWidth<861)$('view').scrollIntoView({block:'center'})}update();break
 case 'nextIssue':shown=(shown+1)%issues.length;guide=true;resetSelection();tool='wire';update();reveal(err().marks[0]);break
 case 'stripsDemo':$('modal').close();strips=true;update();break
 case 'strips':strips=!strips;update();if(strips)tell('Các lỗ chung một dải màu đã nối sẵn bên dưới.');break
 case 'pick':pick();break
 case 'hole':{const h=$('row').value+$('col').value;$('modal').close();tap(h);reveal(h);break}
 case 'undo':refit=null;restore(undo,redo);break
 case 'redo':refit=null;restore(redo,undo);break
 case 'flow':flow=!flow;update();if(flow)tell(!power?'Bật nguồn để xem dòng điện trên mạch.':discharging()?'Tụ đang cấp dòng qua nhánh xả.':!sol.total?'Mạch chưa có dòng.':'Vệt xanh mô tả chiều dòng từ cực dương về cực âm.');break
 case 'pan':panMode(!pan);break
 case 'out':setZoom(zoom-.5);break
 case 'in':setZoom(zoom+.5);break
 case 'fit':setZoom(1);break
 case 'tool':goTool(arg);break
 case 'select':choose(arg);reveal(get(arg).a);break
 case 'cancel':stopPending();break
 case 'swap':probe.reverse();paint();renderDetail();break
 case 'remove':remove(sel);break
 case 'toggle':toggle(sel);break
 case 'flip':swap(sel);break
 case 'setR':{const n=+$('ohms').value;if(Number.isInteger(n)&&n>=1&&n<=100000)edit(sel,{value:n});else tell('Nhập số ôm nguyên từ 1 đến 100 000.');break}
 case 'color':chooseValue('color',arg);break
 case 'rewire':case 'end':{
   const p=get(sel);refit={id:sel,end:arg||'both'};pending=arg?(arg==='a'?p.b:p.a):'';sel=null;tool=p.kind;probe=[];update();tell(arg?'Chọn lỗ mới cho chân ở '+p[arg]+'.':'Chọn hai lỗ mới cho '+p.id+'.');break}
 }
}
function key(e){
 if(!active||$('modal').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
 if(e.key==='Escape'){cancelDrag();stopPending()}
 if(e.key==='Delete'&&sel)remove(sel)
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)restore(redo,undo);else restore(undo,redo)}
}
function makePart(k,a,b){
 const color=settings.wire==='auto'?([a,b].some(h=>h[0]==='+')?'red':[a,b].some(h=>h[0]==='-')?'blue':'teal'):settings.wire
 if(k==='cap')return cap(a,b,settings.cap)
 if(k==='res')return R(a,b,settings.res)
 if(k==='led')return LED(a,b,settings.led)
 if(k==='switch')return SW(a,b)
 if(k==='wire')return wire(a,b,color)
 return {kind:'diode',a,b}
}
function reason(p){
 if(p&&rigid(p)&&!footValid(p))return p.kind==='mcu'?'Đặt 3V3 ở cột 1–12, hàng A đến J. Ví dụ F3.':'Đặt chân E ở cột 1–16, hàng A đến J. Ví dụ F10.'
 if(!p||!H[p.a]||!H[p.b])return 'Hãy thả cả hai chân bên trong bảng.'
 if(p.a===p.b)return 'Hai chân cần hai lỗ riêng biệt.'
 for(const h of legs(p)){
   const item=occupied(state.parts,h)
   if(item&&item.id!==p.id){
     const free=nets[net(h)].find(k=>!occupied(state.parts,k)&&!legs(p).includes(k))
     return h+' đã có '+item.id+'. '+(free?'Dùng '+free+' cùng dải để nối chung.':'Hãy chọn một lỗ trống.')
   }
 }
 return ''
}
function place(p){
 const error=reason(p)
 if(error){tell(error);return false}
 refit=null
 const id=p.id,old=stage?.n
 changeBoard(()=>{if(id)Object.assign(get(id),p);else add(state.parts,p)},id||'')
 if(assist&&stage&&old<stage.n&&stage.step){prepareStep();return true}
 if(!id&&p.kind!=='wire'&&p.kind!=='switch'){sel=state.parts.at(-1).id;update()}
 if(err().patch?.move)tell(err().fix);else if(err().type==='stop'||err().type==='warn')tell(err().title+' · Xem cách sửa dưới mục kiểm tra.')
 return true
}
function pair(a,b){
 if(!refit||!get(refit.id))return makePart(tool,a,b)
 const p=get(refit.id)
 return refit.end==='a'?{...p,a:b}:{...p,a,b}
}
function tap(h){
 if(tool==='meter'&&!sel){
   if(probe.length===2)probe=[];probe.push(h);paint();renderDetail();return
 }
 const existing=occupied(state.parts,h)
 if(existing&&!pending&&existing.id!==refit?.id&&!refit){
   if(existing.kind==='switch')toggle(existing.id);else choose(existing.id)
   return
 }
 if(sel){sel=null;tool='wire'}
 if(rigid({kind:tool})){place(atAnchor(tool,H[h]));return}
 if(!pending){
    if(existing&&existing.id!==refit?.id){tell(h+' đang có '+existing.id);return}
    pending=h;paletteRender();paint();renderDetail();return
 }
 if(h===pending){stopPending();tell('Đã bỏ chọn. Hai chân phải ở hai lỗ khác nhau.');return}
 place(pair(pending,h))
}

// One coordinate system for mouse, pen and touch, including scroll and zoom.
function point(e){
 const svg=$('svg')
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 let nearest=null,dist=1e9
 for(const h of holes){
   const d=Math.hypot(h.x-pt.x,h.y-pt.y)
   if(d<dist){dist=d;nearest=h}
 }
 const inside=pt.x>=0&&pt.y>=0&&pt.x<=W&&pt.y<=HH
 return {x:pt.x,y:pt.y,h:inside?nearest:null,dist}
}
function atAnchor(k,h){
 const old=refit&&get(refit.id)
 const part=footprint(k,h.id,old?.mode||settings.mode,old?.period||settings.period)
 if(old&&old.kind===k)part.id=old.id
 return part
}
function autoPlace(k,h){
 if(rigid({kind:k}))return atAnchor(k,h)
 const span={cap:4,wire:4,res:6,diode:4,led:3,switch:3}[k];
 const first=Math.max(1,Math.min(COLS-span,h.c-Math.floor(span/2)))
 return makePart(k,h.row+first,h.row+(first+span))
}
function translate(p,x,y){
 if(rigid(p)){
  const a=H[p.a]
  const best=holes.filter(h=>!bus[h.row]&&h.c<=(p.kind==='npn'?16:12)).sort((h,k)=>Math.hypot(a.x+x-h.x,a.y+y-h.y)-Math.hypot(a.x+x-k.x,a.y+y-k.y))[0]
  return {...footprint(p.kind,best.id,p.mode,p.period),id:p.id}
 }
 const orig=H[p.a],other=H[p.b],aim={x:orig.x+x,y:orig.y+y}
 let best=null,dist=Infinity
 for(const pt of holes){
   const b=H[rows[other.r+pt.r-orig.r]+(other.c+pt.c-orig.c)];if(!b)continue
   const d=Math.hypot(aim.x-pt.x,aim.y-pt.y)
   if(d<dist){dist=d;best={...p,a:pt.id,b:b.id}}
 }
 return best
}
function down(e){
 if(drag||e.button!==0||!e.isPrimary)return
 const button=e.target.closest('[data-tool]'),obj=e.target.closest('[data-object]')
 const inside=e.target.closest('#wb-svg')
 if(!button&&!inside||button?.dataset.tool==='meter')return
 if(button&&e.target.closest('#wb-modal'))return
 if(pan&&inside){
    const view=$('view')
    drag={mode:'pan',ptr:e.pointerId,x:view.scrollLeft,y:view.scrollTop,cx:e.clientX,cy:e.clientY}
    $('root').setPointerCapture(e.pointerId);e.preventDefault();return
 }
 const loc=point(e),hit=loc.h?.id
 if(!button&&!hit)return
 const target=button?null:(loc.dist<=13?occupied(state.parts,hit):get(obj?.dataset.object))
 let mode='place',end=null
 if(button)mode='palette'
 else if(tool==='meter'&&!sel)mode='meter'
 else if(!pending&&!refit&&target){
   const nearA=Math.hypot(loc.x-H[target.a].x,loc.y-H[target.a].y),nearB=Math.hypot(loc.x-H[target.b].x,loc.y-H[target.b].y)
   if(!rigid(target)&&Math.min(nearA,nearB)<15){mode='pin';end=nearA<nearB?'a':'b'}
   else mode='move'
 }
 drag={mode,ptr:e.pointerId,loc,target,end,kind:button?.dataset.tool||tool,cx:e.clientX,cy:e.clientY,moved:false}
 $('root').setPointerCapture(e.pointerId)
 if(inside)e.preventDefault()
}
function proposal(loc){
 const {mode,kind,target,end,loc:origin}=drag,h=loc.h
 if(!h)return null
 if(mode==='palette'){
   const item=stage?.step?.part
   if(assist&&item?.kind===kind&&!rigid(item)){
      const from=H[item.a],to=H[item.b]
      if(h.id===item.a||h.id===item.b||Math.hypot(loc.x-(from.x+to.x)/2,loc.y-(from.y+to.y)/2)<42)return makePart(kind,item.a,item.b)
   }
   return autoPlace(kind,h)
 }
 if(mode==='meter')return null
 if(mode==='place'&&!sel&&rigid({kind}))return atAnchor(kind,h)
 if(mode==='pin')return {...target,[end]:h.id}
 if(mode==='move')return translate(target,loc.x-origin.x,loc.y-origin.y)
 return sel?makePart('wire',origin.h.id,h.id):pair(pending||origin.h.id,h.id)
}
function move(e){
 if(!drag){
   if(pan||!e.target.closest('#wb-svg')||e.pointerType==='touch')return
   const {h,dist}=point(e)
   if(!h||dist>23){$('hover').innerHTML='';status();return}
   const color=tool==='meter'?(probe.length===1?'#182c39':'#da3021'):'#007964'
   $('hover').innerHTML=strip(h.group,color,.14)+marker(h.id,color)
   status(h.id);return
 }
 if(drag.ptr!==e.pointerId)return
 if(drag.mode==='pan'){$('view').scrollTo(drag.x-e.clientX+drag.cx,drag.y-e.clientY+drag.cy);return}
 if(!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<5)return
 drag.moved=true;e.preventDefault()
 const loc=point(e),p=proposal(loc)
 const ghost=$('float')
 if(drag.mode==='palette'){
   if(!ghost){const el=document.createElement('div');el.id='wb-float';el.innerHTML=toolIcon(drag.kind,drag.kind==='wire'?'teal':settings.led,settings.res);$('root').append(el)}
   $('float').style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px;display:'+(loc.h?'none':'flex')
 }
 if(!loc.h){$('hover').innerHTML='';status();return}
 if(drag.mode==='meter'){
   $('hover').innerHTML=marker(drag.loc.h.id,'#cf4534','+')+marker(loc.h.id,'#142f3b','−');status(loc.h.id);return
 }
 const error=reason(p),c=error?'#d93624':'#00644e'
 $('hover').innerHTML=p&&legs(p).every(h=>H[h])?drawPart(p,{ghost:true,bad:!!error,showName:false})+marker(p.a,c,p.a)+marker(p.b,c,p.b,true):''
 $('live').textContent=error||(pinText(p)+'   Thả để cắm')
}
function cancelDrag(){
 const current=drag;drag=null;$('float')?.remove()
 if(!active)return
 if(current&&$('root').hasPointerCapture(current.ptr))$('root').releasePointerCapture(current.ptr)
 $('hover').innerHTML='';status()
}
function up(e){
 if(!drag||drag.ptr!==e.pointerId)return
 if(drag.mode==='pan'){cancelDrag();return}
 const d=drag,loc=point(e),p=d.moved?proposal(loc):null
 cancelDrag()
 if(d.mode==='palette'){
   panMode(false);ignoreClick=true;setTimeout(()=>ignoreClick=false,300)
   if(!d.moved){goTool(d.kind);return}
 }
 if(d.moved){
   if(!loc.h){tell('Thả vào một lỗ trên bảng.');return}
   if(d.mode==='meter'){probe=[d.loc.h.id,loc.h.id];paint();renderDetail();return}
   if(d.mode==='palette'){tool=d.kind;resetSelection();refit=null;paletteRender();renderDetail();paint()}
   if(p)place(p)
   return
 }
 if(d.mode==='move'||d.mode==='pin'){
    if(d.target.kind==='switch'&&d.mode==='move'){toggle(d.target.id);return}
    choose(d.target.id);return
 }
 if(d.loc.h)tap(d.loc.h.id)
}

// Guided practice uses the electrical strips for matching. Additional equivalent
// connections may complete a lesson from measured behaviour alone.
const sequence=tasks.map((t,i)=>i).sort((a,b)=>(tasks[a].test?a:a+100)-(tasks[b].test?b:b+100))
function chooser(newOnly=false){
 const entries=sequence.filter(i=>!newOnly||tasks[i].plan)
 modal(newOnly?'6 bài thực hành mới':'Chọn bài thực hành',`<p>${newOnly?'Bắt đầu ở bài 8 nếu bạn chưa biết tụ điện. Mỗi bài mở ra một bàn trống, có chỉ dẫn ngay tại lỗ cắm.':'Đã đạt '+won.length+'/'+count+' bài.'} Đổi bài sẽ thay mạch hiện tại. Dùng Hoàn tác để lấy lại.</p>
 <div class="wb-tasklist">${entries.map(i=>{
 const t=tasks[i]
 return b('task:'+i,'<span>'+t.name+'</span><b>'+t.title+'</b>'+(won.includes(i)?icon('circle'):''),'',state.task===i?'wb-picked':'',t.name+' · '+t.title)
 }).join('')}</div>${newOnly?b('tasks','Xem tất cả bài thực hành','tasks'):''}`)
}
function walk(){
 const m=tasks[state.task]
 modal(m.title,`<p>Đặt nguồn ${q(m.volts)} V. Trong mỗi cột, A đến E thông nhau và F đến J thông nhau. Khe giữa ngăn hai nhóm.</p>
 <div class="wb-steps">${m.plan.map((s,i)=>`<p class="${stage.taken[i]?'wb-done':stage.at===i?'wb-now':''}"><b>${stage.taken[i]?'✓ ':''}${i+1}. ${s.title}</b><span class="wb-loc">${pinText(s.part)}</span>${s.why}</p>`).join('')}
 <p><b>Chạy thử</b> ${m.tryIt}</p></div>
 ${b('close','Quay lại bàn mạch','board','wb-main')} ${b('build','Lắp mạch mẫu','tasks')}`)
}
function buildDemo(){
 const m=tasks[state.task]
 if(!m.plan)return
 $('modal').close()
 changeBoard(()=>{state={task:state.task,...make(m.plan.map(x=>x.part),m.volts)}})
 tool='wire';guide=true;assist=true;update();setZoom(1);scrollTo(0,0)
}
function prepareStep(center=false){
 if(!stage?.step)return
 assist=true;guide=true;resetSelection()
 const p=stage.step.part
 tool=p.kind
 if(tool==='res'||tool==='cap')settings[tool]=p.value
 if(tool==='mcu'){settings.mode=p.mode;settings.period=p.period}
 if(tool==='wire')settings.wire=p.color
 if(tool==='led')settings.led=p.color
 panMode(false);update()
 if(center){
   reveal(p.a)
   if(innerWidth<861)$('view').scrollIntoView({block:'center',behavior:'smooth'})
 }
}
function autoPlaceStep(){
 if(stage?.step&&!power){
   const p=clone(stage.step.part)
   if(place(p)&&!stage?.step){tool='wire';resetSelection();update()}
 }
}
function review(){
 const m=tasks[state.task],original=diagnose(state,sol)
 if(!stage||!assist||sol.short||!sol.ok||power&&m.test(state,sol))return original
 const stop=original.filter(f=>f.type==='stop')
 const fault=stage.fault
 const note=(type,title,why,fix,marks=[],ids=[],patch=null)=>({type,title,why,fix,marks,ids,patch})
 if(stop.length&&state.volts!==m.volts)return original
 if(state.volts!==m.volts)return [note('warn','Điện áp khác yêu cầu','Bài này dùng nguồn '+q(m.volts)+' V.','Đổi điện áp trên thanh nguồn để có cùng số đo với bài mẫu.',[],[],{supply:m.volts}),...stop]
 if(fault){
   const p=get(fault.id)
   const extra=note('warn','Kiểm tra '+fault.id,fault.msg,'Vị trí mẫu · '+pinText(stage.step.part),fault.marks||legs(p),[p.id],fault.patch)
   return stop.length?[...stop,extra]:[extra,...original.filter(f=>f.type==='warn'&&!f.ids.includes(fault.id))]
 }
 if(stop.length)return original
 if(stage.step&&power&&!m.test(state,sol)&&!original.some(f=>f.type==='warn'||f.type==='gap')){
   return [note('info','Kiểm tra bước '+(stage.at+1),stage.step.why,'Tắt nguồn để lắp tiếp · '+pinText(stage.step.part),legs(stage.step.part)),...original]
 }
 if(stage.step&&!power){
    const warning=original.filter(f=>f.type==='warn'&&f.ids.some(id=>get(id)?.kind!=='switch'))
    if(warning.length)return warning
    return [note('info','Tiếp tục đấu dây',stage.step.why,'Cắm theo mẫu · '+pinText(stage.step.part))]
 }
 const chip=state.parts.find(p=>p.kind==='mcu'),target=m.plan.find(t=>t.part.kind==='mcu')?.part
 if(target&&chip?.mode&&chip.mode!==target.mode)return [note('warn','Đổi chương trình của STM32','Bài này cần chế độ '+modes[target.mode]+'.','Chạm bo STM32 và chọn '+modes[target.mode]+' trong ô chế độ.',[chip.d],[chip.id],{mode:target.mode,id:chip.id})]
 return original
}
function renderGuided(m,passed,complete){
 const ready=!stage.step||complete
 const next=state.task+1<tasks.length?state.task+1:freeIndex
 const show=assist&&!power&&!ready
 $('task').innerHTML=`<div class="wb-mhead">${icon('book')}${m.name} / ${count} ${passed?'<span>✓ Đã đạt</span>':''}${b('restart','','undo2','','Làm lại bài này')}</div>
 <h2>${m.title}</h2><p>${complete?m.learned:ready?m.tryIt:m.intro}</p>
 <div class="wb-track" aria-label="${stage.n} trên ${m.plan.length} bước">${stage.taken.map(t=>'<i class="'+(t?'wb-done':'')+'"></i>').join('')}</div>
 <div class="wb-mbtn">${b('steps','Từng bước','book')}${complete?b('task:'+next,next===freeIndex?'Tự thực hành':'Bài tiếp theo','','wb-next'):!ready?b('assist',assist?'Tự lắp':'Bật gợi ý'):''}</div>`
 const panel=$('step')
 const brief=$('prompt')
 brief.hidden=!(assist||ready)
 const label=stage.fault&&!complete?'Sửa '+stage.fault.id:ready?complete?'✓ Đã đạt':power?'Thử mạch':'Đã lắp xong':'Bước '+(stage.at+1)+' / '+m.plan.length
 const text=stage.fault&&!complete?stage.fault.msg:ready?complete?m.title:power?m.hint:'Bật nguồn để thử mạch.':stage.step.title+' · '+pinText(stage.step.part)
 brief.innerHTML='<div><b>'+label+'</b> '+text+'</div>'+(complete?b('task:'+next,next===freeIndex?'Tự lắp':'Bài tiếp'):stage.fault?b('seeError','Cách sửa'):b('why',ready?'Cách thử':'Vì sao?'))
 panel.hidden=!show
 if(show){
   const t=stage.step,p=t.part
   panel.innerHTML=`<div class="wb-step-head"><b>Bước ${stage.at+1} / ${m.plan.length}</b><span>${q(m.volts)} V</span></div>
   <h3>${t.title}</h3><div class="wb-loc">${pinText(p)}</div>
   <p>${t.why}</p><div class="wb-step-actions">${b('show','Chỉ vị trí','target')}${stage.fault?b('select:'+stage.fault.id,'Xem '+stage.fault.id):b('auto','Cắm giúp bước này','', 'wb-solve')}</div>`
 }
}
function chipOptions(p){
 const mode=p?.mode||settings.mode
 return `<select id="wb-mode" aria-label="Chế độ STM32">${options(Object.entries(modes),mode)}</select>${mode==='blink'?'<select id="wb-period" aria-label="Chu kỳ nhấp nháy">'+options(periods.map(n=>[n,q(n/1000)+' s']),p?.period||settings.period)+'</select>':''}`
}
function program(p){
 const body={
 blink:'HAL_GPIO_TogglePin(GPIOA, GPIO_PIN_1);\nHAL_Delay('+p.period/2+');',
 button:'GPIO_PinState input =\n    HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_0);\nHAL_GPIO_WritePin(GPIOA, GPIO_PIN_1,\n    input == GPIO_PIN_RESET ?\n    GPIO_PIN_SET : GPIO_PIN_RESET);',
 high:'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_1,\n    GPIO_PIN_SET);',
 low:'HAL_GPIO_WritePin(GPIOA, GPIO_PIN_1,\n    GPIO_PIN_RESET);'
 }[p.mode]
 modal('STM32 · '+modes[p.mode],`<p>Bo học tập mô phỏng hành vi GPIO của STM32F103. PA0 là đầu vào có điện trở kéo lên. PA1 là đầu ra đẩy kéo.</p>
 <div class="wb-code"><small>Ví dụ C · STM32 HAL</small><pre>while (1) {
  ${body.replaceAll('\n','\n  ')}
}</pre></div>
 <p>${p.mode==='blink'?'Mỗi lần chạy, chân PA1 đảo trạng thái rồi chờ '+p.period/2+' ms. Hai lần đảo tạo một chu kỳ.':p.mode==='button'?'Khi công tắc đóng, PA0 đọc 0 (RESET), vì vậy PA1 được đặt lên 1 (SET).':'PA1 được giữ ở mức '+(p.mode==='high'?'cao':'thấp')+'.'}</p>
 <p>Đoạn mã minh họa phần vòng lặp sau khi đã khởi tạo HAL, xung nhịp và GPIO. Bàn mạch mô phỏng các chế độ có sẵn, không biên dịch hoặc nạp mã C.</p>
 ${b('close','Quay lại bàn mạch','board','wb-main')}`)
}
function deviceDetail(p){
 const description={
   cap:'Tụ hóa tích điện giữa hai cực. Dải sáng trên thân đánh dấu chân âm. Chọn điện dung ở khay trên. Tắt nguồn hoặc lắp lại sẽ đưa tụ về 0 V.',
   npn:'Mô hình NPN dùng như công tắc phía GND. Chân E về âm, B nhận tín hiệu qua điện trở, C nhận dòng từ tải. Ba chân đi cùng nhau khi kéo. Thứ tự chân linh kiện thật tùy mã và kiểu vỏ.',
   mcu:'Bo học tập STM32F103 rút gọn. 3V3 cấp nguồn, GND là mốc 0 V. PA0 đọc công tắc và PA1 cấp tín hiệu cho tải. Đổi chế độ ở khay trên. Vị trí chân chỉ dùng trong mô phỏng.'
 }
 return `<h3>${toolNames[p.kind]} · ${p.id}</h3><div class="wb-loc">${pinText(p)}</div>
 <p>${description[p.kind]}</p>${p.kind==='mcu'?b('program:'+p.id,'Xem mã C minh họa','book','wb-solve'):p.kind==='cap'?b('end:a','Chuyển (+)')+b('end:b','Chuyển (−)'):''}`
}
function chart(d){
 const max=state.volts,t1=Math.max(0,clock.time-20),span=clock.time<10?10:Math.min(clock.time,20)
 const data=clock.samples.filter(s=>s.t>=t1&&Number.isFinite(s[d.p.id]))
 const path=data.map((s,i)=>(i?'L':'M')+(34+404*(s.t-t1)/span).toFixed(2)+' '+(101-88*s[d.p.id]/max).toFixed(2)).join(' ')
 return `<svg class="wb-scope" role="img" aria-label="Điện áp trên ${d.p.id} theo thời gian" viewBox="0 0 460 123"><path d="M34 13H438 M34 57H438 M34 101H438 M235 13V101M438 13V101 M34 13V101" stroke="#41616a" stroke-dasharray="4 4"/><path d="${path}" stroke="#89f3be" stroke-width="3" stroke-linejoin="round" fill="none"/>
 <g font-size="12" font-family="Arial" fill="#daedec"><text x="2" y="17">${q(max)} V</text><text x="2" y="101">0 V</text><text x="34" y="117">${q(t1,1)} s</text><text x="438" y="117" text-anchor="end">${q(t1+span,1)} s</text></g></svg>`
}
const voltsText=n=>n===null?'—':q(n,2)+' V'
function practiceMessage(){
 const lesson=tasks[state.task],e=clock.events
 if(!lesson.plan||!power||sol.blocked||sol.flags?.length||stage.step)return ''
 if(lesson.test(state,sol))return '✓ Đã đạt '+lesson.name.toLowerCase()+' · '+lesson.learned
 return [
  'Quan sát C1 tăng đến 3,1 V. Sau đó thử Chạy lại để xem từ đầu.',
  e.high?(state.parts.some(p=>p.kind==='switch'&&p.closed)?'Đã nạp trên 2,7 V. Mở S1 để tụ xả.':'Tiếp tục quan sát cho đến khi C1 xuống dưới 0,9 V.'):'Đóng S1 và giữ đến khi điện áp C1 vượt 2,7 V.',
  e.conducting?'Q1 đã dẫn. Hãy mở S1 và so sánh cả hai dòng.':'Đóng S1 để cấp dòng cho B. Đối chiếu dòng B và dòng C.',
  'Đếm số lần PA1 đổi mức. Đã quan sát '+Math.min(2,e.flips||0)+'/2 lần.',
  e.pressed?'PA0 đã về 0. Bây giờ mở S1 để PA0 trở lại 1.':'Đóng S1 để kéo PA0 xuống 0 và quan sát PA1.',
  'Quan sát PA1 và dòng C khi đèn sáng, rồi tắt. Đã thấy '+Math.min(2,e.flips||0)+'/2 lần đổi mức.'
 ][lesson.lesson]
}
function readings(){
 if(!$('values'))return
 const msg=practiceMessage()
 if($('goal').textContent!==msg)$('goal').textContent=msg
 const items=sol.devices||[],visible=items.filter(d=>d.p.kind==='cap'||d.p.kind==='mcu')
 const view=visible.length?visible[capIndex%visible.length]:null
 $('values').innerHTML=items.map(d=>{
  const p=d.p, vals=p.kind==='cap'?[['Điện áp',voltsText(d.u)],['Dòng',q(d.i*1000,3)+' mA'],['Trạng thái',Math.abs(d.i)<1e-6?'Ổn định':d.i>0?'Đang nạp':'Đang xả']]:
    p.kind==='npn'?[['Dòng B',q(d.ib*1000,3)+' mA'],['Dòng C',q(d.ic*1000,3)+' mA'],['C–E',d.active?'Dẫn':'Ngắt']]:
    [['PA0',!d.powered?'—':d.input<1?'0':d.input>2.3?'1':'?'],['PA1',!d.powered?'—':d.high?'1':'0'],['Áp PA1',d.powered?voltsText(d.u):'—']]
   return '<div class="wb-values"><span>'+p.id+'</span>'+vals.map(([name,value])=>'<span>'+name+'<b>'+(power?value:'—')+'</b></span>').join('')+'</div>'
 }).join('')
 $('seconds').textContent=power?q(clock.time,1)+' s':'Chờ bật nguồn'
 $('graph').innerHTML=power&&view?chart(view):''
 if($('curve'))$('curve').textContent=power&&view?'Điện áp '+(view.p.kind==='mcu'?view.p.id+' · PA1':view.p.id)+' theo thời gian':''
}
function instruments(){
 const el=$('instruments'),items=sol.devices||[]
 el.hidden=!items.length
 if(el.hidden){el.innerHTML='';return}
 const sw=state.parts.filter(p=>p.kind==='switch')
 const n=items.filter(d=>d.p.kind!=='npn').length
 el.innerHTML=`<div class="wb-ihead"><b>Quan sát mạch</b><span id="wb-seconds"></span>
 ${power?b('pause',clock.hold?'Tiếp tục':'Tạm dừng')+b('zero','Chạy lại','undo2'):''}</div>
 <div id="wb-values"></div><div class="wb-itools">${sw.map(p=>b('pulse:'+p.id,(p.closed?'Mở ':'Đóng ')+p.id,'on')).join('')}${items.filter(d=>d.p.kind==='mcu').map(d=>b('select:'+d.p.id,d.p.id+' · '+modes[d.p.mode])+b('program:'+d.p.id,'Mã C')).join('')}${n>1?b('cycle','Đổi đồ thị'):''}</div>
 <span id="wb-curve"></span><div id="wb-graph"></div><div id="wb-goal" aria-live="polite"></div>`
 readings()
}
function summaryKey(){
 return [err().title,sol.blocked,clock.events.flips>=2,clock.events.charged,clock.events.discharged,clock.events.high,clock.events.conducting,clock.events.off,clock.events.pressed,clock.events.release,clock.events.transOff,clock.events.transOn].join(':')
}
function animate(){
 const now=performance.now()
 if(!power||!active||clock.hold||document.hidden||drag||$('modal')?.open||!sol?.devices){nextTick=now;return}
 const span=Math.min(.25,(now-nextTick)/1000)
 const n=Math.floor(span/.01)
 if(!n)return
 nextTick=now-(span-.01*n)*1000
 const hasC=sol.devices.some(d=>d.p.kind==='cap')
 if(!hasC&&!sol.devices.some(d=>d.p.kind==='mcu'&&d.p.mode==='blink')){
    commitFrame(clock,sol,n*.01)
    readings()
    return
 }
 const times=hasC?n:1
 let previous=sol
 for(let i=0;i<times;i++){
   sol=solve(state,clock)
   if(unsafe(sol,state.parts)){
     issues=diagnose(state,sol);shown=0;power=false;resetSelection();paint();renderFeedback()
     uibtn('power').textContent='Bật nguồn';uibtn('power').setAttribute('aria-label','Bật nguồn');uibtn('power').setAttribute('aria-pressed',false)
     $('total').innerHTML='<span>Dòng tổng</span><b>0 mA</b>';instruments();renderMission();tell('Đã ngắt nguồn · '+err().title);return
   }
   observe(state,sol,clock);commitFrame(clock,sol,.01*n/times)
 }
 sol.events=clock.events
 issues=review();if(!issues[shown])shown=0
 const passed=tasks[state.task].test?.(state,sol)
 if(passed&&!won.includes(state.task)){won.push(state.task);save();tell('Đã đạt '+tasks[state.task].name.toLowerCase()+'!')}
 if(summaryKey()!==feedbackId){
   if(passed&&!$('task').querySelector('.wb-next'))renderMission()
   renderFeedback();feedbackId=summaryKey()
 }
 $('total').querySelector('b').textContent=q(sol.total*1000,2)+' mA'
 if(hasC||previous.devices.some((d,i)=>d.high!==sol.devices[i]?.high)){paint()}
 if(tool==='meter'){status();const box=document.querySelector('#wb-detail .wb-dmm');if(box)box.textContent=meter()}
 if(sel&&!advanced(get(sel))&&$('detail').querySelector('.wb-read')){
   const v=sol.read[sel],values=[voltsText(v.u===null?null:Math.abs(v.u)),q(Math.abs(v.i)*1000,3)+' mA',q(v.power*1000)+' mW']
   $('detail').querySelectorAll('.wb-read b').forEach((el,i)=>el.textContent=values[i])
 }
 readings()
}
nav()
