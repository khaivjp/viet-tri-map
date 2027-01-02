import {make, wire, LED, R, SW, net, lit, q, ohm, occupied} from './circuit.js'
import {cap, footprint, legs, rigid, pinsOf} from './devices.js'

const plus=(n,h)=>wire('+'+n,h,'red'),minus=(h,n)=>wire(h,'-'+n,'blue')
const jumper=(a,b)=>wire(a,b,'teal')
const row=(part,title,why)=>({part,title,why})
const source=(n,h)=>row(plus(n,h),'Nối thanh dương','Lỗ +'+n+' nằm trên thanh đỏ. Dây này đưa điện áp nguồn đến '+h+'.')
const ground=(h,n)=>row(minus(h,n),'Nối về GND','Từ '+h+', nối về lỗ −'+n+' trên thanh xanh. Đây là đường về cực âm của nguồn.')
const series=(a,b,value)=>row(R(a,b,value),'Cắm điện trở '+ohm(value),'Chọn Điện trở, đặt '+ohm(value)+' rồi chạm hai lỗ. Điện trở không phân cực. Nó giới hạn dòng qua LED.')
const led=(a,b)=>row(LED(a,b),'Cắm LED đỏ','Chọn LED đỏ. Cắm chân dương ở '+a+' trước, chân âm ở '+b+' sau. Dòng thuận đi từ (+) sang (−).')
const transistor=at=>{
  const p=footprint('npn',at)
  return row(p,'Đặt transistor NPN','Chọn NPN rồi chạm một lần tại '+at+'. Ba chân tự cắm theo thứ tự E (về âm), B (điều khiển), C (tới tải).')
}
const board=(at,mode='blink')=>row(footprint('mcu',at,mode),'Đặt bo STM32','Chọn STM32 ở chế độ '+(mode==='blink'?'Nhấp nháy':'Theo PA0')+', chạm '+at+' để đặt chân 3V3. Ba chân GND, PA0 và PA1 tự vào cùng hàng. Đây là bo tập bốn chân, không phải sơ đồ chân của bo thật.')
const baseR=(a,b)=>row(R(a,b,4700),'Hạn dòng vào chân B','Đặt 4,7 kΩ (4.700 Ω) rồi nối '+a+' với '+b+'. Điện trở này giới hạn dòng điều khiển, khác với điện trở 330 Ω của đèn.')
const capacitor=(a,b)=>row(cap(a,b),'Cắm tụ hóa 1.000 µF','Chọn Tụ điện và đặt 1.000 µF. Chạm '+a+' cho chân (+), rồi '+b+' cho chân (−). Dải sáng có dấu trừ trên thân tụ giúp bạn tìm cực âm.')
const upperLED=[
  series('C13','C18',330),source(13,'A13'),led('E18','F18')
]
const chip=(mode)=>[
 board('F3',mode),
 row(plus(1,'H3'),'Cấp nguồn 3,3 V','H3 và chân 3V3 ở F3 thông nhau qua dải kim loại bên dưới. Nối từ +1 đến H3.'),
 row(minus('J5',5),'Nối GND của bo','J5 thông với F5. Đường này cho bo và LED cùng dùng một mốc 0 V.'),
 row(R('H9','H14',330),'Nối PA1 qua 330 Ω','PA1 ở F9 là chân xuất tín hiệu, cùng nhóm với H9. Mắc điện trở trước khi tới LED.'),
 led('F14','F18'),ground('J18',18)
]
const npnLoad=at=>[
 ...upperLED,
 row(jumper('H18',at),'Nối catốt LED tới C','H18 thông với chân âm LED. Dây này đưa dòng qua LED tới chân C của Q1. Khi Q1 dẫn, dòng sẽ về GND qua chân E.')
]
export const lessons=[
 {title:'Tụ điện nạp như thế nào?',volts:5,focus:'cap',
 intro:'Quan sát điện áp tăng dần từ 0 V thay vì lập tức lên 5 V.',plan:[
 row(R('C4','C10',1000),'Đặt điện trở 1 kΩ','Chọn Điện trở và đặt 1 kΩ, tức 1.000 Ω. Cắm hai chân vào C4, C10 để làm chậm quá trình nạp.'),
 capacitor('H10','H14'),ground('J14',14),
 row(jumper('E10','F10'),'Nối qua khe giữa','Từ C10 tới E10 là một dải, từ F10 tới H10 là dải khác. Dây qua khe đưa dòng từ điện trở đến cực dương của tụ.'),
 source(4,'A4')],
 tryIt:'Bật nguồn và nhìn đường cong. Hãy đợi điện áp trên tụ qua 3,1 V, rồi thử tạm dừng. Nút Chạy lại sẽ đưa tụ về 0 V.',
 learned:'Điện trở 1 kΩ và tụ 1.000 µF cho hằng số thời gian khoảng 1 giây. Sau khoảng đó tụ đạt 63% của 5 V. Thử đổi sang 2.200 µF để thấy tụ nạp chậm hơn.',
 hint:'Chờ điện áp C1 tăng từ dưới 1 V lên ít nhất 3,1 V.'},
 {title:'Nạp và xả qua công tắc',volts:5,focus:'cap',intro:'Thử mở công tắc khi tụ đã tích điện và xem điện áp giảm dần.',plan:[
 row(SW('B3','B7'),'Đặt công tắc S1','Chọn Công tắc và chạm B3, rồi B7 để điều khiển đường nạp. Để công tắc mở trong lúc lắp.'),
 row(R('C7','C12',1000),'Lắp điện trở nạp 1 kΩ','Khi đóng S1, dòng qua điện trở này sẽ nạp tụ.'),
 row(jumper('E12','F12'),'Nối đường nạp','Nối hai nửa cột 12 qua khe. Phần dưới sẽ là nơi cùng nối tụ và điện trở xả.'),
 capacitor('H12','H16'),ground('J16',16),
 row(R('J12','J6',2200),'Lắp điện trở xả 2,2 kΩ','J12 chung nhóm với chân dương của tụ. Khi mở S1, năng lượng của tụ sẽ đi qua điện trở này.'),
 ground('I6',6),source(3,'A3')],
 tryIt:'Bật nguồn. Đóng S1 để nạp trên 2,7 V. Sau đó mở S1 và đợi điện áp xuống dưới 0,9 V. Giữ nguồn mô phỏng bật suốt bài.',
 hint:'Đóng S1 tới 2,7 V rồi mở S1. Quan sát sự sụt áp tới dưới 0,9 V.',
 learned:'Khi đóng S1, hai điện trở tạo mạch chia áp nên tụ chỉ tiến gần 3,44 V. Khi mở S1, tụ xả qua 2,2 kΩ và giảm dần về 0 V.'},
 {title:'Transistor bật đèn',focus:'npn',volts:5,intro:'Dùng dòng nhỏ vào chân B để đóng đường đi của dòng qua LED từ C đến E.',plan:[
 transistor('F10'),row(minus('J10',10),'Đưa E về âm','F10 và J10 thông nhau. Chân E là lối ra của dòng về thanh âm.'),
 ...npnLoad('H12'),
 row(SW('B3','B7'),'Lắp công tắc điều khiển','S1 sẽ cấp tín hiệu cho chân B. Công tắc nằm trên nhánh điều khiển, không nối tiếp trực tiếp với LED.'),
 row(jumper('D7','F7'),'Đưa tín hiệu xuống nửa dưới','B7 và D7 thuộc cùng dải. Nối D7 qua khe đến F7.'),
 baseR('H7','H11'),source(3,'A3')],
 tryIt:'Bật nguồn, đóng S1 để đèn sáng. So sánh dòng B và C, rồi mở S1 để đèn tắt. Không tắt nguồn giữa hai lần thử.',
 hint:'Cần quan sát cả lúc Q1 dẫn và ngắt trong cùng lần bật nguồn.',
 learned:'Dòng vào B chỉ điều khiển. Nhánh cấp điện cho đèn đi từ (+) qua 330 Ω, LED, C và E về (−).'},
 {title:'STM32 làm LED nhấp nháy',focus:'mcu',volts:3.3,intro:'Dùng chân PA1 làm đầu ra số. Quan sát LED khi PA1 đổi giữa 0 và 1.',plan:chip('blink'),
 tryIt:'Giữ chế độ Nhấp nháy, chu kỳ 2 giây. Bật nguồn và chờ đèn sáng, tắt rồi sáng lại. Thử đổi chu kỳ để so sánh.',
 hint:'Điều chỉnh STM32 sang Nhấp nháy. Đợi hai lần đổi mức ở PA1.',
 learned:'Một chu kỳ gồm một pha sáng và một pha tắt. Với chu kỳ 2 giây, PA1 ở mức 1 trong 1 giây rồi mức 0 trong 1 giây.'},
 {title:'Đọc công tắc bằng PA0',focus:'mcu',volts:3.3,intro:'Đọc tín hiệu vào PA0 rồi điều khiển đầu ra PA1. Chế độ Theo PA0 đã được chọn sẵn.',plan:[
 ...chip('button'),
 row(SW('J7','J11'),'Đặt công tắc vào PA0','J7 và chân PA0 ở F7 thông nhau. Khi để hở, điện trở kéo lên bên trong bo giữ đầu vào ở mức 1.'),
 row(minus('I11',11),'Kéo tín hiệu xuống GND','I11 nối sẵn với J11. Đóng công tắc tạo đường từ PA0 về GND nên chân này đọc được 0.')],
 tryIt:'Chọn Theo PA0. Bật nguồn, lần lượt đóng và mở S1. Nhìn cả PA0, PA1 và đèn. Khi PA0 bằng 0, chương trình đặt PA1 bằng 1.',
 hint:'Thử cả hai trạng thái công tắc khi đang bật nguồn.',
 learned:'Đây là đầu vào tích cực thấp. Đóng công tắc kéo PA0 xuống 0, chương trình đảo tín hiệu và bật LED ở PA1.'},
 {title:'STM32 điều khiển transistor',focus:'mcu',volts:3.3,intro:'Ghép mạch NPN với bo STM32. STM32 phát tín hiệu điều khiển, còn NPN đóng ngắt nhánh LED.',plan:[
 board('F2'),row(plus(1,'H2'),'Cấp 3,3 V cho STM32','H2 thông với 3V3 tại F2. Dùng thanh dương ở mức 3,3 V.'),
 ground('J4',4),transistor('F12'),
 row(minus('J12',12),'Nối chung GND','E ở F12 và GND ở F4 cần cùng mốc điện áp. Cả hai đều về thanh âm.'),
 baseR('H8','H13'),...npnLoad('H14')],
 tryIt:'Để STM32 ở chế độ Nhấp nháy rồi bật nguồn. Quan sát PA1 lên 1, Q1 dẫn và đèn sáng. Khi PA1 về 0, dòng C và độ sáng thay đổi thế nào?',
 hint:'Đợi PA1 đổi mức hai lần. Đèn cần sáng khi có dòng qua chân C và tắt khi Q1 ngắt.',
 learned:'Chân PA1 chỉ cấp dòng vào B qua 4,7 kΩ. Dòng của LED đi qua điện trở 330 Ω và nhánh C–E. Mạch tín hiệu và mạch tải dùng chung GND.'}
]
export function observe(state,s,clock){
 if(!s.devices||s.blocked||!s.ok)return
 const e=clock.events,hasLight=state.parts.some(p=>lit(s,p))
 const c=s.devices.find(d=>d.p.kind==='cap'),m=s.devices.find(d=>d.p.kind==='mcu'&&d.powered),n=s.devices.find(d=>d.p.kind==='npn')
 const sw=state.parts.find(p=>p.kind==='switch')
 if(c&&c.u!==null){
  if(c.u<1)e.start=true
  if(e.start&&c.u>=3.1)e.charged=true
  if(sw?.closed&&c.u>2.7)e.high=true
  if(sw&&!sw.closed&&e.high&&c.u<.9)e.discharged=true
 }
 if(sw&&n){
  if(sw.closed&&hasLight&&n.ic>0&&n.ib>0)e.conducting=true
  if(e.conducting&&!sw.closed&&!hasLight&&!n.active)e.off=true
 }
 if(m?.p.mode==='button'&&sw){
  if(m.high&&hasLight&&sw.closed&&m.input<1)e.pressed=true
  if(e.pressed&&!m.high&&!hasLight&&!sw.closed&&m.input>2.3)e.release=true
 }
 if(m?.p.mode==='blink'&&m.high===hasLight){
  if(e.last!==undefined&&e.last!==m.high)e.flips=(e.flips||0)+1
  e.last=m.high
  if(n&&n.active&&hasLight&&n.ic>0&&n.ib>0)e.transOn=true
  if(n&&!n.active&&!hasLight)e.transOff=true
 }
}
export function exerciseResult(i,e){
 return !![e.charged,e.discharged,e.conducting&&e.off,e.flips>=2,e.pressed&&e.release,e.flips>=2&&e.transOn&&e.transOff][i]
}
export const practices=lessons.map((l,i)=>({...l,name:'Bài '+(i+8),lesson:i,setup:()=>make([],l.volts),steps:l.plan.map(({title,why,part})=>title+' ('+legs(part).join(' · ')+'). '+why).concat(l.tryIt),
 test:(state,s)=>!!s.events&&state.volts===l.volts&&exerciseResult(i,s.events)&&s.devices?.length>0&&!s.flags?.length}))
export const pinText=p=>rigid(p)?legs(p).map((h,i)=>pinsOf(p)[i]+' '+h).join(' · '):p.kind==='cap'||p.kind==='led'?'(+) '+p.a+'   (−) '+p.b:p.a+'   ·   '+p.b
export const canSwap=p=>['wire','switch','res'].includes(p.kind)
export function planProgress(m,board){
 if(!m.plan)return null
 const used=new Set()
 const taken=m.plan.map(step=>{
   const p=step.part
   const match=board.parts.find(o=>!used.has(o)&&o.kind===p.kind&&o.value===p.value&&
     ((rigid(p)?legs(p).join()===legs(o).join():net(p.a)===net(o.a)&&net(p.b)===net(o.b))||
      (canSwap(p)&&net(p.a)===net(o.b)&&net(p.b)===net(o.a))))
   if(match)used.add(match)
   return !!match
 })
 const at=taken.indexOf(false),step=m.plan[at],p=step?.part
 let fault=null
 if(p){
   const misplaced=rigid(p)&&board.parts.find(t=>!used.has(t)&&t.kind===p.kind)
   const other=board.parts.find(t=>!used.has(t)&&t.kind===p.kind&&
     (net(t.a)===net(p.a)&&net(t.b)===net(p.b)||net(t.a)===net(p.b)&&net(t.b)===net(p.a)))
   if(misplaced&&legs(p).every(h=>!occupied(board.parts,h)||occupied(board.parts,h)===misplaced)){
     const pin=pinsOf(p)[0]
     fault={id:misplaced.id,msg:pin+' của '+misplaced.id+' đang ở '+misplaced.a+'. Dời cả linh kiện để '+pin+' nằm tại '+p.a+' trước khi nối các chân khác.',marks:[misplaced.a,p.a],patch:{id:misplaced.id,anchor:p.a}}
   }
   else if(other&&other.kind==='res'&&other.value!==p.value)fault={id:other.id,msg:other.id+' đang là '+ohm(other.value)+'. Đổi thành '+ohm(p.value)+'.',patch:{id:other.id,value:p.value}}
   else if(other&&p.kind==='cap'&&other.value!==p.value)fault={id:other.id,msg:'Chọn '+other.id+' và đặt '+q(p.value)+' µF.',patch:{id:other.id,value:p.value}}
   else if(other&&['cap','led'].includes(p.kind))fault={id:other.id,msg:'Đảo cực '+other.id+' để chân dương nằm ở nhóm '+p.a+'. '+(p.kind==='cap'?'Dải có dấu trừ đánh dấu cực âm của tụ.':'Khi ngược chiều, LED sẽ không sáng.'),patch:{flip:other.id}}
   else{
    const member=legs(p).find(h=>occupied(board.parts,h))
    if(member){
     const item=occupied(board.parts,member)
     const missing=legs(p).filter(h=>!legs(item).includes(h))
     const old=legs(item).filter(h=>!legs(p).includes(h))
     if(item.kind===p.kind&&!rigid(p)&&missing.length===1&&old.length===1&&!occupied(board.parts,missing[0])){
       fault={id:item.id,msg:'Chuyển đầu '+item.id+' từ '+old[0]+' sang '+missing[0]+'. Giữ nguyên chân tại '+member+'.',patch:{move:item.id,key:item.a===old[0]?'a':'b',to:missing[0]},marks:[old[0],missing[0]]}
     }else fault={id:item.id,msg:member+' đã có '+item.id+'. Di chuyển hoặc gỡ '+item.id+' nếu muốn dùng đúng vị trí mẫu.'}
    }
   }
 }
 return {taken,at,step,n:taken.filter(Boolean).length,fault}
}
