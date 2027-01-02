import {holesByName as H, net, desc, q, isLink, isPN, lit} from './circuit.js'
export const advanced=p=>['npn','mcu','cap'].includes(p.kind)
export const rigid=p=>p.kind==='npn'||p.kind==='mcu'
export const legs=p=>p.kind==='npn'?[p.a,p.b,p.c]:p.kind==='mcu'?[p.a,p.b,p.c,p.d]:[p.a,p.b]
export const pinsOf=p=>p.kind==='npn'?['E','B','C']:p.kind==='mcu'?['3V3','GND','PA0','PA1']:['+','−']
export const modes={blink:'Nhấp nháy',button:'Theo PA0',high:'Mức 1',low:'Mức 0'}
export const caps=[10,47,100,220,470,1000,2200,4700]
export const periods=[500,1000,2000,4000]
export const cap=(a,b,value=1000)=>({kind:'cap',a,b,value})
export function footprint(kind,h,mode='blink',period=2000){
  const at=H[h]
  if(!at)return null
  const next=i=>at.row+(at.c+i)
  return kind==='npn'?{kind,a:h,b:next(1),c:next(2)}:{kind,a:h,b:next(2),c:next(4),d:next(6),mode,period}
}
export function footValid(p){
  if(p.kind==='cap')return caps.includes(p.value)
  if(!rigid(p))return true
  const exp=footprint(p.kind,p.a)
  return !!exp&&/^[A-J]/.test(p.a)&&legs(p).every((h,i)=>h===legs(exp)[i]&&Object.hasOwn(H,h))&&
    (p.kind!=='mcu'||(Object.hasOwn(modes,p.mode)&&periods.includes(p.period)))
}
export function startClock(){return {time:0,dt:.01,previous:{},samples:[],events:{},hold:false}}
export function commitFrame(clock,s,dt){
  clock.time+=dt
  for(const d of s.devices||[]){
    if(d.p.kind==='cap'&&d.u!==null)clock.previous[d.p.id]=d.u
  }
  if(!clock.samples.length||clock.time-clock.samples.at(-1).t>=.095){
    const sample={t:clock.time}
    for(const d of s.devices||[])sample[d.p.id]=d.u
    clock.samples.push(sample)
    if(clock.samples.length>201)clock.samples.shift()
  }
}
const resistor=(id,a,b,value,bias=0)=>({kind:'res',id,a,b,value,bias})
const junction=(id,a,b,knee)=>({kind:'diode',id,a,b,knee})
const contact=(id,a,b)=>({kind:'switch',closed:false,id,a,b})
export function simulate(board,clock,base){
  const {volts,parts}=board
  const tick=clock?.time||0,dt=clock?.dt||.01
  const extra=parts.filter(advanced),standard=parts.filter(p=>!advanced(p))
  const map=base({parts:standard.filter(isLink),volts})
  if(map.short)return map
  const {node}=map
  const pos=h=>node(h)===node('+1'),neg=h=>node(h)===node('-1')
  const controllers=extra.filter(p=>p.kind==='mcu'),transistors=extra.filter(p=>p.kind==='npn'),capacitors=extra.filter(p=>p.kind==='cap')
  const gpio={},drive={}
  const ready=p=>volts===3.3&&pos(p.a)&&neg(p.b)
  for(const p of controllers)gpio[p.id]=ready(p)&&(p.mode==='high'||(p.mode==='blink'&&(tick*1000%p.period)<p.period/2)||p.mode==='button'&&neg(p.c))
  const initial=standard.slice()
  // Backward Euler companion circuit. The stored capacitor voltage is a
  // series source, not a permanent resistor or short across the supply.
  for(const p of capacitors){
    initial.push(resistor(p.id,p.a,p.b,dt*1e6/p.value,clock?.previous[p.id]??0))
  }
  for(const p of transistors)initial.push(junction(p.id+'.be',p.b,p.a,.65))
  let model=[],result
  for(let pass=0;pass<10;pass++){
    model=initial.slice()
    for(const p of controllers)if(ready(p)){
      model.push(resistor(p.id+'.pull',p.a,p.c,40000))
      model.push(resistor(p.id+'.out',gpio[p.id]?p.a:p.b,p.d,15))
    }
    for(const p of transistors){
      if(drive[p.id])model.push(junction(p.id+'.ce',p.c,p.a,.13))
      else model.push(contact(p.id+'.ce',p.c,p.a))
    }
    result=base({parts:model,volts})
    if(!result.ok)return result
    let change=false
    for(const p of controllers)if(ready(p)&&p.mode==='button'){
      const bit=result.voltage(p.c)<1
      if(bit!==gpio[p.id]){gpio[p.id]=bit;change=true}
    }
    for(const p of transistors){
      const conducting=neg(p.a)&&result.read[p.id+'.be'].i>=.000025
      if(conducting!==!!drive[p.id]){drive[p.id]=conducting;change=true}
    }
    if(!change)break
    if(pass===9)return {...result,ok:false}
  }
  const read=result.read
  const flags=[],devices=[]
  function flag(type,p,title,why,fix,marks=legs(p),patch=null){
    flags.push({type,title,why,fix,ids:[p.id],marks,patch})
  }
  const tied=h=>parts.some(t=>legs(t).some(k=>k!==h&&net(k)===net(h)))
  const value=(h,k)=>result.voltage(h)===null||result.voltage(k)===null?null:result.voltage(h)-result.voltage(k)
  for(const p of controllers){
    const {id}=p,powered=ready(p),u=value(p.d,p.b),input=value(p.c,p.b),high=gpio[id],io=read[id+'.out']?.i||0
    read[id]={u,i:io,power:Math.abs(io*(u||0)),same:false}
    devices.push({p,u,input,high,powered,io})
    if(volts!==3.3){
      flag('stop',p,id+' cần nguồn 3,3 V','Thanh dương đang ở '+q(volts)+' V. Chân 3V3 của mô hình không có bộ hạ áp.','Chọn 3,3 V trên thanh nguồn trước khi nối 3V3 vào (+).',[p.a],{supply:3.3})
    }else if(neg(p.a)||pos(p.b)||node(p.a)===node(p.b)){
      flag('stop',p,'Nguồn STM32 nối sai','3V3 ('+p.a+') và GND ('+p.b+') phải thuộc hai đường nguồn riêng, đúng cực.','Nối nhóm '+p.a+' tới (+), nhóm '+p.b+' về (−). Không nối tắt hai chân.',[p.a,p.b])
    }else if(!neg(p.b)){
      flag('gap',p,'Thiếu GND chung tại '+p.b,'GND là mốc 0 V để STM32 và phần còn lại của mạch hiểu cùng một mức điện áp.','Nối một lỗ trống thuộc '+desc(p.b)+' với thanh âm (−).',[p.b])
    }else if(!pos(p.a)){
      flag('gap',p,'Chân 3V3 chưa có nguồn','Chân 3V3 tại '+p.a+' chưa thông với thanh dương.','Nối '+desc(p.a)+' với thanh (+) bằng dây.',[p.a])
    }else if(pos(p.d)||neg(p.d)){
      flag('stop',p,'PA1 nối thẳng với nguồn','PA1 tại '+p.d+' là đầu ra. Khi đổi mức, đầu ra có thể xung đột với thanh nguồn.','Gỡ dây từ PA1 đến thanh nguồn. Đi qua điện trở rồi mới đến LED hoặc chân B.',[p.d])
    }else if(Math.abs(io)>.00801){
      flag('stop',p,'PA1 vượt ngưỡng bài học','Chân '+p.d+' phải cấp hoặc nhận '+q(Math.abs(io)*1000)+' mA, vượt giới hạn 8 mA của mô hình.','Đặt điện trở 330 Ω nối tiếp LED hoặc dùng transistor với điện trở cực B.',[p.d])
    }else if(!tied(p.d)){
      flag('gap',p,'PA1 chưa nối với tải','PA1 là chân phát tín hiệu. Chân PA0 chỉ đọc trạng thái đầu vào.','Nối '+desc(p.d)+' tới điện trở của LED hoặc điện trở cực B.',[p.d])
    }else if(p.mode==='button'&&!tied(p.c)){
      flag('gap',p,'PA0 chưa nối công tắc','Điện trở kéo lên bên trong giữ PA0 ở mức 1.','Nối một đầu công tắc vào '+desc(p.c)+', đầu còn lại về thanh âm.',[p.c])
    }else if(p.mode==='button'&&input>1&&input<2.3){
      flag('warn',p,'PA0 ở vùng chưa xác định','PA0 đang có '+q(input)+' V. Mô hình cần mức thấp dưới 1 V để bật PA1.','Chọn công tắc nối PA0 xuống GND hoặc để điện trở nội kéo lên khi mở.',[p.c])
    }
  }
  for(const p of transistors){
    const {id}=p,ib=read[id+'.be'].i,ic=read[id+'.ce'].i||0,active=!!drive[id],u=value(p.c,p.a)
    read[id]={u,i:ic,power:ic*(u||0),same:node(p.c)===node(p.a)}
    devices.push({p,ib,ic,u,active})
    if(new Set(legs(p).map(node)).size<3){
      flag('stop',p,'Các chân '+id+' đang thông nhau','E, B và C cần ba dải điện độc lập trong bài công tắc NPN.','Rút dây nối tắt. Nối E về âm, B qua điện trở điều khiển và C tới tải.')
    }else if(!neg(p.a)){
      flag(neg(p.c)||pos(p.a)?'stop':'gap',p,neg(p.c)?'Nhầm hai chân C và E':'Chân E chưa về GND','Mô hình dùng NPN đóng cắt ở phía âm. E nằm ở '+p.a+', C nằm ở '+p.c+'.','Nối '+desc(p.a)+' về (−). Nối chân C tới catốt LED, không nối C trực tiếp về (−).',[p.a,p.c])
    }else if(pos(p.b)||ib>.005){
      flag('stop',p,'Thiếu hạn dòng ở chân B','Chân B tại '+p.b+' đang nhận dòng quá lớn. Ngưỡng mô phỏng cho B là 5 mA.','Dùng điện trở 4,7 kΩ nối tiếp giữa tín hiệu điều khiển và '+desc(p.b)+'.',[p.b])
    }else if(pos(p.c)||ic>.05){
      flag('stop',p,'Nhánh C thiếu tải hoặc dòng quá cao','Khi transistor dẫn, đường C đến E không được nối thẳng hai thanh nguồn.','Đặt LED cùng điện trở 330 Ω giữa (+) và '+desc(p.c)+'.',[p.c])
    }else if(!tied(p.b)||neg(p.b)){
      flag('gap',p,'Chân B chưa được điều khiển','B tại '+p.b+' cần dòng nhỏ để bật đường C–E.','Nối tín hiệu điều khiển qua điện trở 4,7 kΩ đến '+desc(p.b)+'.',[p.b])
    }else if(!tied(p.c)){
      flag('gap',p,'Chưa có tải tại chân C','C là chân nhận dòng từ nhánh LED.','Nối catốt LED tới '+desc(p.c)+'.',[p.c])
    }else if(active&&ic>50*ib+.000001){
      flag('warn',p,'Dòng điều khiển B còn yếu','Mô hình công tắc đang giả sử transistor dẫn bão hòa. Dòng C dự tính lớn hơn 50 lần dòng B.','Thử giảm điện trở B hoặc tăng điện trở nhánh LED. Chưa dùng số đo này để chọn linh kiện thật.',[p.b,p.c])
    }else if(!active&&ib>0){
      flag('warn',p,'Chưa đủ dòng để bật '+id,'Mô hình cần dòng B từ 25 µA.','Kiểm tra tín hiệu và thử điện trở B 4,7 kΩ.',[p.b])
    }
  }
  for(const p of capacitors){
    const {u,i,same}=read[p.id]
    devices.push({p,u,i})
    if(same)flag('stop',p,'Hai chân tụ cùng một điểm','Không thể tích điện khi hai chân của '+p.id+' nối tắt.','Tách hai chân sang hai nhóm và nối chân (−) về GND.')
    else if(neg(p.a)&&pos(p.b)||u<-.000001||pos(p.b)&&!pos(p.a)){
      flag('stop',p,p.id+' bị ngược cực','Cực có dải trắng là (−). Chân (+) ở '+p.a+' đang ở phía điện thế thấp hơn.','Đảo hai chân tụ. Cực âm phải về phía điện thế thấp hơn.',legs(p),{flip:p.id})
    }else if(pos(p.a)&&neg(p.b)||Math.abs(i)>.0501){
      flag('stop',p,'Dòng nạp hoặc xả quá cao','Bài thực hành giới hạn dòng qua tụ ở 50 mA và cần một điện trở trên đường nạp.','Thêm điện trở 1 kΩ nối tiếp giữa nguồn và cực (+) của tụ.')
    }else if(!tied(p.a)||!tied(p.b)||u===null){
      flag('gap',p,'Tụ chưa nối đủ hai chân','Tụ cần đường nạp qua điện trở và đường về nguồn.','Cắm chân (+) sau điện trở, chân (−) về thanh âm. Kiểm tra các dây ở '+p.a+' và '+p.b+'.')
    }
  }
  for(const p of standard){
    const v=read[p.id];
    if(!v)continue
    if(isPN(p)&&v.i>.0200001)flag('stop',p,p.id+' vượt 20 mA','Dòng qua '+p.a+' và '+p.b+' quá lớn.','Kiểm tra điện trở nối tiếp, gỡ dây nối tắt qua điện trở.')
    else if(p.kind==='res'&&v.power>.250001)flag('stop',p,p.id+' vượt 250 mW','Công suất dự tính là '+q(v.power*1000)+' mW.','Tăng điện trở hoặc giảm điện áp.')
    else if(!isLink(p)&&v.same)flag('warn',p,p.id+' bị nối tắt','Hai chân '+p.a+' và '+p.b+' đã thông nhau.','Tách hai chân sang hai nhóm khác nhau hoặc bỏ dây đi vòng qua linh kiện.')
    else if(isPN(p)&&v.u<-.1)flag('warn',p,p.id+' ngược chiều','Anốt (+) tại '+p.a+' có điện áp thấp hơn catốt.','Đảo cực để dòng đi từ anốt sang catốt.',legs(p),{flip:p.id})
    else if(isPN(p)&&!lit(result,p)&&(!tied(p.a)||!tied(p.b)))flag('gap',p,p.id+' còn chân hở','Kiểm tra hai nhóm '+desc(p.a)+' và '+desc(p.b)+'.','Nối chân (+) về phía điện trở cấp dòng và chân (−) về phía điện thế thấp.')
  }
  flags.sort((a,b)=>Number(b.type==='stop')-Number(a.type==='stop'))
  return {...result,model,devices,flags,blocked:flags.some(t=>t.type==='stop')}
}
export function inspectDevices(state,s){
  if(s.flags.length)return s.flags
  const status=(type,title,why,fix)=>[{type,title,why,fix,marks:[],ids:[],patch:null}]
  const npn=s.devices.find(d=>d.p.kind==='npn'),chip=s.devices.find(d=>d.p.kind==='mcu'),cap=s.devices.find(d=>d.p.kind==='cap')
  const dark=state.parts.find(p=>p.kind==='led'&&!lit(s,p))
  if(chip&&!chip.high)return status('ok','PA1 đang ở mức 0',chip.p.mode==='button'?'Công tắc mở. PA0 được kéo lên mức 1, nên chương trình đặt PA1 về 0.':'Đầu ra PA1 đang ở gần 0 V.',chip.p.mode==='blink'?'Đợi nửa chu kỳ kế tiếp để PA1 bật.':chip.p.mode==='button'?'Đóng công tắc nối PA0 về GND để bật đèn.':'Chọn STM32 rồi đổi chế độ PA1.')
  if(npn&&!npn.active)return status('info',npn.p.id+' chưa dẫn','Chân B chưa có dòng điều khiển đủ lớn. Đường C–E đang ngắt.','Đóng công tắc hoặc đặt PA1 lên mức 1. Kiểm tra điện trở vào B nếu đèn vẫn tắt.')
  if(dark&&!cap)return status('warn',dark.id+' chưa sáng','Chưa có dòng thuận qua đèn.','Kiểm tra đường từ nguồn hoặc PA1 qua điện trở, LED và chân C hoặc GND.')
  if(cap)return status('ok','Theo dõi điện áp trên tụ','Điện áp trên tụ thay đổi dần. Biểu đồ giữ khoảng 20 giây gần nhất.','Đổi điện dung rồi thử lại. Tụ lớn hơn cần nhiều thời gian nạp hơn với cùng điện trở.')
  if(npn)return status('ok','Transistor đang dẫn','Dòng nhỏ qua B cho phép dòng tải đi từ C về E.','So sánh dòng B với dòng C. Thử ngắt tín hiệu vào B và quan sát đèn.')
  return status('ok','GPIO đang hoạt động','PA1 phát mức logic cao ở đầu ra. PA0 đọc tín hiệu vào.','Đo PA1 so với GND để quan sát điện áp khi có tải.')
}
