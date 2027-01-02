import {weeks,sessions} from './plan.js'

export const key = 'machlab.robot.v1'
const empty = () => ({done:0, log:{}})
export function loadProgress(raw) {
  const state = empty()
  try {
    const data = JSON.parse(raw)
    for (const {number} of weeks) {
      const row = data?.log?.[number]
      if (!row || typeof row !== 'object') continue
      state.log[number] = {
        checks:sessions.map((_,i)=>row.checks?.[i] === true),
        note: typeof row.note === 'string' ? row.note.slice(0,6000) : '',
        mode: ['simulation','real','both'].includes(row.mode) ? row.mode : '',
        runs: challenges.filter(task=>row.runs?.includes?.(task.code)).map(t=>t.code)
      }
    }
    if(Number.isInteger(data?.done)){
      while(state.done < Math.min(data.done,weeks.length) &&
        !needs(state,state.done+1)) state.done++
    }
  } catch { return empty() }
  return state
}
export function entry(state,n){
  return state.log[n] ??= {checks:sessions.map(()=>false),note:'',mode:'',runs:[]}
}
export function needs(state,n){
  if(n!==state.done+1 || n>weeks.length) return 'Hoàn thành tuần đang học trước.'
  const row=entry(state,n)
  const pending=sessions.findIndex((_,i)=>!row.checks[i])
  if(pending!==-1) return 'Còn buổi '+(pending+1)+' chưa xác nhận.'
  if(n===1 && !challenges.every(c=>row.runs.includes(c.code)))
    return 'Thử đủ 4 trạng thái trên xe mô phỏng.'
  if(!row.mode) return 'Chọn môi trường đã thử.'
  if(!row.note.trim()) return 'Ghi lại ít nhất một kết quả kiểm thử.'
  return ''
}
export function complete(state,n){
  if(needs(state,n)) return false
  state.done=n
  return true
}
export function logged(state){
  const result={theory:0,practice:0}
  for(const [no,row] of Object.entries(state.log)){
    if(Number(no)>state.done+1) continue
    sessions.forEach((s,i)=>{
      if(row.checks[i]){result.practice+=s.practice;result.theory+=s.theory}
    })
  }
  return result
}
export const challenges=[
  {code:'DUNG',name:'Dừng',hint:'Đưa cả hai tốc độ về 0.'},
  {code:'THANG',name:'Đi thẳng',hint:'Đặt hai bánh cùng tốc độ lớn hơn 0.'},
  {code:'TRAI',name:'Rẽ trái',hint:'Bánh trái cần chậm hơn bánh phải.'},
  {code:'PHAI',name:'Rẽ phải',hint:'Bánh phải cần chậm hơn bánh trái.'}
]
// Constant measured wheel speeds in cm/s. Heading starts upward and turns left positively.
export function drive(left,right,t=2){
  if(![left,right].every(v=>Number.isFinite(v)&&v>=0&&v<=30))
    throw new RangeError('Tốc độ phải từ 0 đến 30 cm/s.')
  const code=left===right?(left===0?'DUNG':'THANG'):(left<right?'TRAI':'PHAI')
  const v=(left+right)/2, w=(right-left)/16, a=w*t
  return {code,distance:v*t,a,x:w?v*(Math.cos(a)-1)/w:0,y:w?v*Math.sin(a)/w:v*t}
}
export function attempt(row,l,r,prediction){
  const {code}=drive(l,r)
  const actual=challenges.find(item=>item.code===code)
  if(code!==prediction) return 'Xe thực tế sẽ '+actual.name.toLowerCase()+'. '+actual.hint+' Đổi tốc độ hoặc dự đoán rồi thử lại.'
  const repeat=row.runs.includes(code)
  if(!repeat)row.runs.push(code)
  const next=challenges.find(c=>!row.runs.includes(c.code))
  return (repeat?'Đã thử đúng lần nữa. ':'Đúng rồi! ')+
    (next?'Thử tiếp trạng thái “'+next.name+'”. '+next.hint:'Đã đạt cả 4 trạng thái. Hãy chạy lại các ca này bằng C.')
}
