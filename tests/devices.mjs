import assert from 'node:assert/strict'
import {net,solve,diagnose,unsafe,validate,make,lit,wire,R,LED,add,occupied,SW} from '../docs/circuit.js'
import {practices,observe,planProgress} from '../docs/lessons.js'
import {startClock,commitFrame,legs,cap,footprint,footValid} from '../docs/devices.js'
import {drawPart,currentTrace,toolIcon} from '../docs/draw.js'
import {tasks,count} from '../docs/missions.js'
assert.equal(count,13)
assert.equal(practices.length,6)
assert.equal(tasks[6].title,'Tự lắp từ đầu')
const demo=i=>make(practices[i].plan.map(t=>t.part),practices[i].volts)
const first=b=>diagnose(b,solve(b))[0]
const contains=(b,re,stop=false)=>{
 const s=solve(b),f=diagnose(b,s)
 assert.ok(f.some(z=>re.test(z.title)),re+' '+JSON.stringify(f))
 if(stop)assert.ok(unsafe(s,b.parts))
}
for(const kind of ['mcu','cap','npn'])assert.doesNotMatch(toolIcon(kind),/undefined|NaN|Infinity/)
for(const [i,l] of practices.entries()){
 const b=l.setup()
 assert.equal(l.test(b,solve(b)),false)
 for(const [j,t] of l.plan.entries()){
   const progress=planProgress(l,b)
   assert.equal(progress.n,j)
   assert.equal(progress.at,j)
   assert.equal(progress.fault,null)
   add(b.parts,t.part)
   assert.ok(validate(b))
   const s=solve(b)
   assert.ok(diagnose(b,s)[0].title)
   assert.ok(!unsafe(s,b.parts),l.name+' #'+(j+1))
   for(const p of b.parts)assert.doesNotMatch(drawPart(p,{device:s.devices?.find(z=>z.p.id===p.id)}),/undefined|NaN|Infinity/)
 }
 assert.ok(!planProgress(l,b).step)
 const c=startClock(),sw=b.parts.find(p=>p.kind==='switch')
 let s
 for(let j=0;j<=650;j++){
    if(sw)sw.closed=j>=10&&j<300
    s=solve(b,c)
    assert.ok(!unsafe(s,b.parts),l.name+' at '+j)
    assert.equal(s.flags.length,0)
    observe(b,s,c)
    s.events=c.events
    commitFrame(c,s,.01)
    if(j===0||j===100||j===600)assert.doesNotMatch(currentTrace(s.model,s),/NaN|undefined|Infinity/)
    if(j===99&&i===0)assert.ok(Math.abs(s.read.C1.u-5*(1-Math.exp(-1)))<.011)
    if(j===299&&i===1)assert.ok(s.read.C1.u>3.3&&s.read.C1.u<3.44)
    if(j===320&&i===1){assert.ok(s.read.C1.i<0);assert.match(currentTrace(s.model,s),/wb-pulse/)}
    if(j===32&&i===2)assert.ok(s.devices[0].ib<.001&&s.devices[0].ic>.008)
    if(j===45&&i===4)assert.ok(s.devices[0].high&&s.devices[0].input===0&&lit(s,b.parts.find(p=>p.kind==='led')))
    if((j===0||j===45)&&sw)assert.equal(l.test(b,s),false)
    if((i===3||i===5)&&j===115)assert.equal(s.devices[0].high,false)
 }
 assert.equal(l.test(b,s),true,l.name+' '+JSON.stringify(c.events))
 assert.ok(c.samples.length>50)
 console.log(l.name,l.plan.length+' steps passed')
}
assert.equal(footValid(footprint('mcu','F13')),false)
assert.equal(footValid(footprint('npn','F17')),false)
assert.equal(footValid(footprint('npn','+2')),false)
assert.equal(validate(make([footprint('mcu','F3'),wire('F7','J1')],3.3)),false)
const rc=demo(0),C=rc.parts[1]
;[C.a,C.b]=[C.b,C.a]
contains(rc,/ngược cực/,true)
assert.equal(first(rc).patch.flip,'C1')
assert.equal(planProgress(practices[0],rc).fault.patch.flip,'C1')
contains(make([cap('+1','-1')]),/Dòng nạp/,true)
contains(make([cap('A3','B3')]),/cùng một điểm/,true)
const displaced=make([footprint('npn','F8')])
assert.equal(planProgress(practices[2],displaced).fault.patch.anchor,'F10')
const rev=demo(2)
rev.parts[1].a='J12'
contains(rev,/Nhầm hai chân C và E/,true)
const bad=demo(2)
add(bad.parts,wire('I11','+5'))
contains(bad,/hạn dòng ở chân B/,true)
const f=demo(3)
f.volts=5
contains(f,/cần nguồn 3,3 V/,true)
f.volts=3.3
f.parts.splice(2,1)
contains(f,/Thiếu GND chung/)
const g=demo(3)
add(g.parts,wire('I9','-12'))
contains(g,/PA1 nối thẳng/,true)
const noR=demo(3)
noR.parts[3].value=1
contains(noR,/vượt ngưỡng/,true)
const alt=demo(0)
alt.parts[0].a='D4'
assert.equal(planProgress(practices[0],alt).n,5)
alt.parts[0].value=220
assert.equal(planProgress(practices[0],alt).fault.patch.value,1000)
const typo=demo(0)
typo.parts.at(-1).b='A5'
assert.equal(planProgress(practices[0],typo).fault.patch.to,'A4')
const br=demo(5)
add(br.parts,wire('+14','-14'))
assert.ok(unsafe(solve(br),br.parts))
assert.ok(first(br).title)
console.log('Checked capacitor dynamics, all pin groups, switch timings, GPIO, equivalent wiring and fault diagnosis.')

// Exercise grading must not accept an incomplete demo or reversed polarity.
function reachesGoal(lesson, board) {
  const clock = startClock()
  const sw = board.parts.find(p => p.kind === 'switch')
  for (let i = 0; i < 650; i++) {
    if (sw) sw.closed = i >= 10 && i < 300
    const frame = solve(board, clock)
    if (unsafe(frame, board.parts)) return false
    observe(board, frame, clock)
    if (lesson.test(board, {...frame, events: clock.events})) return true
    commitFrame(clock, frame, .01)
  }
  return false
}
let omissions = 0
for (const [i, lesson] of practices.entries()) {
  for (const [j] of lesson.plan.entries()) {
    const partial = demo(i)
    const [missing] = partial.parts.splice(j, 1)
    assert.equal(reachesGoal(lesson, partial), false, lesson.name + ' missing ' + missing.id)
    omissions++
  }
  const flipped = demo(i)
  const part = flipped.parts.find(p => p.kind === 'cap' || p.kind === 'led')
  const a = part.a
  part.a = part.b
  part.b = a
  assert.equal(planProgress(lesson, flipped).fault.patch.flip, part.id)
  assert.equal(reachesGoal(lesson, flipped), false, lesson.name + ' reversed ' + part.id)
  const short = demo(i)
  add(short.parts, wire('+17', '-17'))
  assert.ok(unsafe(solve(short), short.parts))
}
console.log('Checked ' + omissions + ' missing connections or parts, polarity, and supply shorts.')
