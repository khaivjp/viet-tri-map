import assert from 'node:assert/strict';
import {net,holes,solve,diagnose,unsafe,validate,make,LED,R,wire,SW,add,lit} from '../docs/circuit.js'
import {tasks} from '../docs/missions.js'
import {toolIcon,drawPart,currentTrace} from '../docs/draw.js'
const err=b=>diagnose(b,solve(b))[0],close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)
assert.equal(holes.length,216)
assert.equal(net('A3'),net('E3'))
assert.notEqual(net('E3'),net('F3'))
assert.equal(net('+1'),net('+18'))
assert.notEqual(net('-1'),net('+1'))
const sample=tasks[0].setup()
assert.equal(solve(sample).total,0)
assert.equal(validate(make([LED('A2','A3'),wire('A2','+1')])),false)
assert.deepEqual(err(sample).patch.pair,['E10','F10'])
for(const [a,b] of [['E10','F11'],['D10','G13'],['E9','F10'],['B14','G10']]){
 const st=tasks[0].setup(),w=add(st.parts,wire(a,b)),d=err(st)
 assert.equal(d.patch.move,w.id);w[d.patch.key]=d.patch.to;assert.ok(lit(solve(st),st.parts[2]))
}
const good=tasks[10].setup()
close(solve(good).total,3.05/335)
const variant=make([wire('+2','E11'),LED('A11','F11'),R('G11','-14')])
close(solve(variant).total,solve(good).total)
assert.equal(err(variant).type,'ok')
assert.equal(err(tasks[1].setup()).patch.flip,'LED1')
assert.equal(err(tasks[2].setup()).patch.remove,'W4')
assert.equal(err(tasks[3].setup()).patch.value,150)
assert.equal(err(tasks[4].setup()).patch.toggle,'S1')
const multi=tasks[5].setup()
assert.deepEqual(err(multi).patch.pair,['+12','A12'])
add(multi.parts,wire('+12','A12'))
assert.deepEqual(err(multi).patch.pair,['J13','-13'])
add(multi.parts,wire('J13','-13'))
assert.ok(tasks[5].test(multi,solve(multi)))
close(solve(multi).total,3.05/335+2.85/475)
close(solve(tasks[8].setup()).voltage('D9'),2.5)
assert.equal(err(tasks[9].setup()).type,'stop')
assert.deepEqual(solve(tasks[9].setup()).short.map(x=>x.id),['W4','W5'])
assert.equal(err(make([R('+3','-8',47)])).type,'stop')
assert.equal(err(make([LED('F3','G3')])).type,'warn')
assert.equal(err(make([LED('+2','-3')])).type,'stop')
const low=make([LED('+3','A5'),LED('C5','J6'),R('H6','-8')],3.3)
assert.match(err(low).title,/Nguồn/)
const open=make([SW('+1','-1')]);assert.ok(!unsafe(solve(open),open.parts))
open.parts[0].closed=true;assert.ok(unsafe(solve(open),open.parts))
for(const [i,task] of tasks.entries()){
 const s=task.setup();assert.ok(validate(s))
 if(task.test)assert.ok(unsafe(solve(s),s.parts)||!task.test(s,solve(s)))
 for(const p of s.parts){
    assert.ok(!toolIcon(p.kind,p.color).includes('undefined'))
    assert.ok(!drawPart(p).includes('NaN'))
 }
 const z=solve(s);if(!unsafe(z,s.parts)&&z.total>0)assert.ok(currentTrace(s.parts,z).includes('wb-pulse'))
}
const checks=[['E10','F10'],['B10','G10'],['F10','A10']]
for(const pair of checks){
 const s=tasks[0].setup();add(s.parts,wire(...pair));assert.ok(tasks[0].test(s,solve(s)))
}
for(const k of [1,2,3,4]){
 const st=tasks[k].setup();let p=err(st).patch
 if(p.remove)st.parts=st.parts.filter(t=>t.id!==p.remove)
 if(p.flip){const d=st.parts.find(t=>t.id===p.flip);[d.a,d.b]=[d.b,d.a]}
 if(p.value)st.parts.find(t=>t.id===p.id).value=p.value
 if(p.toggle)st.parts.find(t=>t.id===p.toggle).closed=true
 assert.ok(!unsafe(solve(st),st.parts)&&tasks[k].test(st,solve(st)))
}
assert.ok(tasks[6].test(variant,solve(variant)))
// Deterministic random small networks: bounded node potentials and valid diagnostics.
let seed=11
function rand(n){seed=seed*16807%2147483647;return seed%n}
for(let i=0;i<450;i++){
 const pool=holes.filter(h=>h.c<=6).map(h=>h.id);const pick=()=>pool.splice(rand(pool.length),1)[0]
 const st=make([], [3.3,5,9][rand(3)])
 for(let j=0;j<12;j++){
  const a=pick(),b=pick()
  add(st.parts,[wire(a,b),R(a,b,100+rand(1000)),LED(a,b),SW(a,b,!!rand(2)),{kind:'diode',a,b}][rand(5)])
 }
 const v=solve(st)
 assert.ok(validate(st));assert.ok(v.short||v.ok);assert.ok(Number.isFinite(v.total))
 for(const p of st.parts){
   const u=v.voltage(p.a);assert.ok(u===null||u>=-1e-6&&u<=st.volts+.00001)
 }
 const msg=diagnose(st,v);assert.ok(msg.length);if(unsafe(v,st.parts))assert.equal(msg[0].type,'stop')
 if(!unsafe(v,st.parts))currentTrace(st.parts,v)
}
console.log('Passed: topology, alternate wiring, repair suggestions, goals 1–7, voltage divider, short circuit, rendering and 450 generated networks.')
const bare=make([LED('+5','-5')])
const patch=err(bare).patch
assert.equal(patch.insert,'LED1')
bare.parts[0].a=patch.to
add(bare.parts,R(patch.start,patch.end,patch.value))
assert.equal(err(bare).type,'ok')
assert.ok(validate(bare))
console.log('LED protection and placement check passed.')
