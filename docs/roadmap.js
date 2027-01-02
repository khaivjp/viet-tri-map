import {projects,weeks,hours,sessions} from './plan.js'
import {loadProgress,entry,key,logged,needs,complete} from './track.js?v=2.0.1'
import {drawing,simulator,bindDrive} from './drive.js?v=2.0.1'

const el=id=>document.getElementById(id)
const pad=v=>String(v).padStart(2,'0')
const count=weeks.length
const practice=hours('practice'), theory=hours('theory'), total=practice+theory
const share=100*practice/total
const modes={simulation:'Mô phỏng / phần mềm',real:'Phần cứng thật',both:'Cả hai'}
const resources={
  1:['Thử bốn hướng xe','#tuan-1'],
  2:['13 bài trên bàn mạch','#ban-mach'],
  3:['Tụ, transistor và STM32','#bai-moi'],
  4:['Mô hình hai bánh','https://www.roboticsbook.org/S52_diffdrive_actions.html'],
  5:['Tài liệu FreeRTOS','https://www.freertos.org/Documentation/00-Overview'],
  6:['Tài liệu C++','https://en.cppreference.com/w/'],
  7:['SQLite trong Python','https://docs.python.org/3/library/sqlite3.html'],
  8:['SocketCAN và vcan','https://docs.kernel.org/networking/can.html'],
  9:['Học CMake','https://cmake.org/cmake/help/latest/guide/tutorial/index.html'],
  10:['Điều khiển xe ROS 2','https://control.ros.org/jazzy/doc/ros2_controllers/diff_drive_controller/doc/userdoc.html'],
  11:['Mô phỏng với Nav2','https://docs.nav2.org/jazzy/getting_started/quickstart/quickstart/'],
  12:['OpenCV với Python','https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html'],
  13:['Xem lại nhiệm vụ nhiều điểm','#tuan-88']
}
const displayTime=min=>min<60?min+' phút':Math.floor(min/60)+' giờ'+(min%60?' '+min%60+' phút':'')
let available=true, state
try{state=loadProgress(localStorage.getItem(key))}catch{state=loadProgress(null);available=false}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));available=true}catch{available=false}
  storageStatus()
}
function storageStatus(){
  if(el('roStorage'))el('roStorage').textContent=available?
    'Tiến độ và nhật ký tự lưu trên trình duyệt này.':'Trình duyệt không lưu được. Hãy tải nhật ký trước khi đóng trang.'
}
window.robotProgress=()=>state.done+' / '+count+' tuần'
function layout(view){
  el('app').innerHTML=`<div id="ro">${view}
    <footer><span id="roStorage" role="status"></span>
    <button id="roExport" type="button">Tải nhật ký (.txt)</button></footer></div>`
  storageStatus()
  el('progress').textContent=window.robotProgress()
  el('roExport').onclick=()=>{
    const lines=['MẠCH LAB · NHẬT KÝ ROBOT','Tuần đã đạt '+state.done+'/'+count]
    for(const w of weeks){
      const r=state.log[w.number]
      if(!r||(!r.note&&!r.checks.some(Boolean)&&!r.runs.length&&!r.mode))continue
      lines.push('','Tuần '+w.number+' · '+w.topic,w.number<=state.done?'Đã đạt':'Đang làm',
        modes[r.mode]||'Chưa chọn môi trường',...sessions.map((s,j)=>(r.checks[j]?'[x] ':'[ ] ')+s.title),
        'Tiêu chí · '+w.pass,r.note)
    }
    const a=document.createElement('a')
    a.download='mach-lab-nhat-ky.txt'
    a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  scrollTo(0,0)
}
function projectList(current){
  return projects.map(p=>{
    const n=Math.max(0,Math.min(state.done-p.start+1,p.weeks.length))
    const open=p.id===current.stage
    return `<details class="ro-project" ${open?'open':''}>
      <summary><span class="ro-num">${pad(p.id)}</span><span>
        <small>Tuần ${pad(p.start)}–${pad(p.end)} · ${practice*p.weeks.length} giờ thực hành</small>
        <b>${p.title}</b></span>
        <span class="ro-completed">${n}/${p.weeks.length}</span><span class="ro-arrow" aria-hidden="true"></span>
      </summary>
      <div class="ro-items"><p>${p.product}</p>
      ${p.weeks.map(i=>{
        const status=i<=state.done?'Đã đạt':i===state.done+1?'Đang học':'Xem trước'
        return `<a href="#tuan-${i}" class="${i===state.done+1?'ro-now':''}">
          <small>Tuần ${pad(i)}</small><span>${weeks[i-1].topic}</span><small>${status} ›</small></a>`
      }).join('')}</div>
    </details>`
  }).join('')
}
function home(){
  const current=weeks[Math.min(state.done,count-1)]
  const done=state.done===count
  const row=entry(state,current.number)
  const h=logged(state)
  const doneSessions=row.checks.filter(Boolean).length
  layout(`<div class="ro-hero">
    <div class="ro-hcopy">
      <div class="ro-kicker">NHÚNG & ROBOTICS &nbsp; / &nbsp; ${count} TUẦN</div>
      <h1>Tự lập trình <br>robot đầu tiên</h1>
      <p>Bắt đầu với hai bánh xe trên màn hình. Từng bước viết C, đấu mạch STM32 rồi cho xe tìm đường bằng ROS 2.</p>
      <a class="ro-primary" href="#tuan-${current.number}">${done?'Ôn đồ án':state.done||doneSessions?'Tiếp tục tuần '+pad(current.number):'Bắt đầu tuần 01'} <span aria-hidden="true">→</span></a>
      <span class="ro-side">${done?'Đã hoàn thành':current.topic}</span>
    </div>
    <a href="#thu-xe" class="ro-art" aria-label="Thử lái xe mô phỏng">${drawing(12,30)}
      <span>Thử lái xe ↗</span></a>
  </div>
  <div class="ro-overview">
   <div><div class="ro-between"><h2>${share}% thực hành</h2><small>5 buổi × 2 giờ / tuần</small></div>
    <div class="ro-bar ro-mix"><div style="width:${share}%"></div></div>
    <div class="ro-between"><span>${practice} giờ làm và thử</span><span>${theory} giờ lý thuyết</span></div>
    <p>Toàn khóa · ${practice*count} giờ thực hành và ${theory*count} giờ lý thuyết.</p>
   </div>
   <div><div class="ro-between"><h2>Tiến độ</h2><small>${window.robotProgress()}</small></div>
    <div class="ro-bar"><div style="width:${state.done/count*100}%"></div></div>
    <div class="ro-between"><span>${done?'Hoàn tất':('Tuần '+pad(current.number)+' · '+doneSessions+'/5 buổi')}</span><span>${Math.floor(state.done/8)}/13 dự án</span></div>
    <p>Thời lượng quy đổi theo buổi đã xác nhận · ${displayTime(h.practice)} thực hành, ${displayTime(h.theory)} lý thuyết.</p>
   </div>
  </div>
  <div class="ro-prior"><b>✓ Toán cho robot · Đã học</b><span>Áp dụng khi đo tốc độ, tính góc và tìm đường. Không tính lại vào 104 tuần.</span></div>
  <div class="ro-heading"><h2>13 dự án từ cơ bản đến tự hành</h2>
   <p>Mỗi dự án gồm 8 tuần. Có thể xem trước mọi bài. Chỉ xác nhận tuần tiếp theo sau khi đã tự thử và đạt yêu cầu tuần này.</p></div>
  ${projectList(current)}
  <h2 class="ro-heading">Góc điện tử cơ bản</h2>
  <div class="ro-links"><a href="#kien-thuc">Kho 42 bài và ghi chú cũ</a><a href="#ban-mach">Bàn mạch · 13 bài</a><a href="#bai-moi">Tụ, NPN và STM32</a><a href="#linh-kien">Ảnh linh kiện</a></div>`)
}
function starter(){
  return `<details class="ro-start"><summary>Hướng dẫn viết tệp C đầu tiên</summary>
    <ol><li>Tạo tệp <code>xe.c</code> trên máy, dùng trình biên dịch C có sẵn trong lớp hoặc GCC. Khai báo hai biến nguyên <code>trai</code> và <code>phai</code> trong hàm <code>main</code>.</li>
    <li>Đọc hai số. Kiểm tra dừng trước, đi thẳng sau, cuối cùng so sánh bên nào chậm hơn. Dùng <code>puts</code> để in một trong bốn hướng.</li>
    <li>Với GCC, mở terminal tại thư mục chứa tệp. Chạy lệnh bên dưới. Trên Windows dùng <code>.&#92;xe.exe</code> thay cho <code>./xe</code>.</li></ol>
    <pre>gcc -std=c11 -Wall -Wextra xe.c -o xe
./xe</pre>
    <p>Nhập <code>10 20</code>, bấm Enter. Đầu ra cần là <code>TRAI</code>. Mỗi lần thử lại chạy chương trình một lần.</p>
    <a href="./examples/xe.c" download="xe.c">Tải mã C mẫu tuần 1–2</a>
    <p>Hãy thử tự viết trước khi đối chiếu. Trình mô phỏng trên trang dùng tốc độ bạn chọn, mã C chạy riêng trên máy tính.</p></details>`
}
function lessonPlan(w,project,row,locked){
  const notes=['Vẽ và thử','Viết mã hoặc lắp mạch','So sánh kết quả','Tái hiện lỗi','Thử lại từ đầu']
  return sessions.map((s,i)=>`<div class="ro-day">
    <div class="ro-daytop"><span class="ro-kicker">BUỔI ${i+1}</span><h3>${s.title}</h3></div>
    ${s.theory?`<p><b>${s.theory} phút học</b> · ${s.study}</p>`:''}
    <p class="ro-lab"><b>${s.practice} phút thực hành</b> · ${w[s.field]}</p>
    ${i===4?'<p>Lưu mã, log, ảnh hoặc bản vẽ. Làm lại ca lỗi quan trọng và giải thích cách khắc phục.</p>':''}
    <label class="ro-check"><input type="checkbox" data-day="${i}" ${row.checks[i]?'checked':''} ${locked?'disabled':''}>${notes[i]} · Đã xong</label>
  </div>`).join('')
}
function detail(n,focusDrive){
  const w=weeks[n-1],p=projects[w.stage-1],prev=n<=state.done,future=n>state.done+1
  const locked=prev||future
  const row=entry(state,n)
  const [caption,url]=resources[p.id]
  const withSim=n<=4||n===30
  const resourceLink=(n===1?'':`<a href="${url}" ${url.startsWith('https')?'target="_blank" rel="noopener noreferrer"':''}>${caption} ↗</a>`)
  document.title='Tuần '+n+' · '+w.topic+' | Mạch Lab'
  layout(`<div class="ro-return"><a href="#lo-trinh">‹ Lộ trình</a>
      <span>${prev?'Đã đạt':future?'Xem trước':'Đang học'} · Tuần ${n}/${count}</span></div>
    <div class="ro-intro">
      <div class="ro-kicker">DỰ ÁN ${pad(p.id)} · ${p.title}</div>
      <h1>${w.topic}</h1><p>${w.concept}</p>
      <div class="ro-chips"><span class="ro-met">${practice} giờ thực hành</span><span>${theory} giờ lý thuyết</span><span>5 buổi</span></div></div>
    ${future?`<div class="ro-warning">Chỉ xem trước. <a href="#tuan-${state.done+1}">Trở về tuần ${state.done+1} để làm bài →</a></div>`:''}
    <div class="ro-brief"><div><b>Chuẩn bị</b><p>${p.kit}</p><b>Chưa có thiết bị?</b><p>${p.backup}</p></div>
    <div><b>Điều kiện đạt tuần này</b><p>${w.pass}</p><div class="ro-links">${resourceLink}
    <a href="#kien-thuc">Kho 42 bài</a>${p.id===2?'':'<a href="#ban-mach">Bàn mạch</a>'}
    ${p.id===12?'<a target="_blank" rel="noopener noreferrer" href="https://doc.rust-lang.org/book/">Tài liệu Rust ↗</a>':''}</div></div></div>
    ${withSim?simulator(row,locked):''}${n<=2?starter():''}
    <div class="ro-work">
     <div><h2>Việc cần làm trong tuần</h2>${lessonPlan(w,p,row,locked)}</div>
     <div class="ro-log">
      <h2>Nhật ký kiểm thử</h2>
      <div id="roCount"></div><div class="ro-bar"><div id="roFill"></div></div>
      ${future?'<p>Mở nhật ký sau khi đạt tuần trước.</p>':`
      <label for="roMode">Môi trường thử</label>
      <select id="roMode" ${prev?'disabled':''}><option value="">Chọn môi trường</option>
        ${Object.entries(modes).map(([k,v])=>`<option value="${k}" ${row.mode===k?'selected':''}>${v}</option>`).join('')}</select>
      <label for="roNote">Kết quả, lỗi và cách sửa</label>
      <textarea maxlength="6000" rows="6" id="roNote" placeholder="Đầu vào nào? Dự đoán gì? Đo được gì? Đổi gì để sửa? Có thể ghi đường dẫn đến mã hoặc video."></textarea>
      <small>Tự lưu trên máy. Bạn tự đối chiếu mã, phần cứng và kết quả với tiêu chí đạt.</small>
      ${!prev?'<p id="roNeed" role="status"></p><button class="go wide" id="roDone">Đã kiểm thử đạt · Hoàn thành tuần</button>':'<p class="ro-prior">✓ Đã nghiệm thu tuần này</p>'}`}
     </div></div>
    <div class="ro-between ro-ending"><a href="#lo-trinh">‹ Xem lộ trình</a>
    ${prev&&n<count?`<a href="#tuan-${n+1}">Tuần ${n+1} →</a>`:future?`<a href="#tuan-${state.done+1}">Về tuần đang học</a>`:''}</div>`)
  function refresh(){
    const ok=row.checks.filter(Boolean).length
    el('roCount').textContent=ok+'/5 buổi đã xác nhận'
    el('roFill').style.width=ok*20+'%'
    if(locked)return
    const reason=needs(state,n)
    el('roNeed').textContent=reason||'Đủ nhật ký. Chỉ hoàn thành nếu đã đạt tiêu chí.'
    el('roDone').disabled=!!reason
  }
  const update=()=>{save();refresh()}
  if(withSim)bindDrive(el('ro'),locked?{runs:[...row.runs]}:row,locked?()=>{}:update)
  if(!future){
    el('roNote').value=row.note
    el('roNote').oninput=e=>{
      if(prev&&!e.target.value.trim())return
      row.note=e.target.value;save()
      if(!prev)refresh()
    }
  }
  if(!locked){
    el('roMode').onchange=e=>{row.mode=e.target.value;update()}
    el('ro').querySelectorAll('[data-day]').forEach(box=>{
      box.onchange=()=>{row.checks[Number(box.dataset.day)]=box.checked;update()}
    })
    el('roDone').onclick=()=>{
      if(!complete(state,n))return
      save()
      detail(n,false)
      el('ro').querySelector('.ro-return').insertAdjacentHTML('afterend',`<div role="status" class="ro-prior">
        ✓ Đã hoàn thành tuần ${n}. ${n<count?`<a href="#tuan-${n+1}">Mở tuần ${n+1} →</a>`:'<a href="#lo-trinh">Đã đạt 13 dự án · Xem tổng kết</a>'}</div>`)
    }
  }
  refresh()
  if(focusDrive)el('ro-sim').scrollIntoView({block:'start'})
}
window.renderRobot=()=>{
  const n=Number(/^#tuan-(\d+)$/.exec(location.hash)?.[1])
  if(location.hash==='#thu-xe')detail(1,true)
  else if(n>=1&&n<=count)detail(n,false)
  else home()
}
function route(){
  const h=location.hash
  if(h==='#ban-mach'||h==='#bai-moi')return
  window.page(h==='#phong-lab'?0:h==='#linh-kien'?1:h==='#kien-thuc'?3:2,true)
}
window.addEventListener('hashchange',route)
route()
