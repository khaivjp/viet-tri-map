import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {projects, weeks, sessions, hours} from '../docs/plan.js'
import {drive,challenges,attempt,entry,loadProgress,complete,needs,logged} from '../docs/track.js'
import {drawing} from '../docs/drive.js'

assert.equal(projects.length,13)
assert.equal(weeks.length,104)
assert.equal(new Set(weeks.map(w=>w.topic)).size,104)
assert.equal(new Set(weeks.map(w=>w.pass)).size,104)
assert.equal(sessions.length,5)
assert.deepEqual(sessions.map(s=>s.theory+s.practice),[120,120,120,120,120])
assert.equal(hours('practice'),7)
assert.equal(hours('theory'),3)
assert.equal(hours('practice')*weeks.length,728)
assert.equal(hours('theory')*weeks.length,312)
for (const [i,p] of projects.entries()){
  assert.equal(p.start,i*8+1)
  assert.equal(p.end,p.start+7)
  assert.equal(p.weeks.length,8)
  for (const n of p.weeks){
    const w=weeks[n-1]
    assert.equal(w.number,n)
    assert.equal(w.stage,p.id)
    for(const s of sessions)assert.ok(w[s.field]?.trim().length>10,w.topic+' / '+s.field)
    assert.ok(w.concept?.trim().length>10)
  }
}
assert.ok(existsSync(new URL('../docs/examples/xe.c',import.meta.url)))
assert.ok(readFileSync(new URL('../docs/index.html',import.meta.url),'utf8').includes('localStorage.mach42'))
const cases=[[0,0,'DUNG'],[20,20,'THANG'],[10,20,'TRAI'],[20,10,'PHAI']]
for (const [l,r,code] of cases)assert.equal(drive(l,r).code,code)
for (const bad of [NaN,-1,31,Infinity])assert.throws(()=>drive(bad,10),RangeError)
for (let l=0;l<=30;l++){
  for (let r=0;r<=30;r++){
    const a=drive(l,r),b=drive(r,l)
    assert.equal(a.distance,l+r)
    assert.ok(Math.abs(a.x+b.x)<1e-7)
    assert.equal(a.y,b.y)
    assert.equal(a.a,(r-l)/8)
    if (l!==r)assert.equal(Math.sign(a.x),Math.sign(l-r))
    else assert.equal(a.y,2*l)
    const drawingText=drawing(l,r)
    assert.doesNotMatch(drawingText,/NaN|undefined|Infinity/)
    for(const [,x,y] of drawingText.matchAll(/[ML]([\d.-]+) ([\d.-]+)\.?(?=L|")/g)){
      if(+x>=0 && +x<40) continue // local coordinates in the chassis
      assert.ok(+x>=0&&+x<=380&&+y>=0&&+y<=280)
    }
  }
}
console.log('OK · 104 tuần, 13 dự án, tỷ lệ 70/30 và 961 cặp tốc độ.')
let st=loadProgress(null)
assert.equal(loadProgress('broken').done,0)
assert.equal(loadProgress('{"done":104,"log":{}}').done,0)
const first=entry(st,1)
assert.equal(complete(st,1),false)
assert.equal(complete(st,2),false)
first.checks.fill(true)
first.note='Tự chạy bốn trường hợp'
first.mode='simulation'
assert.ok(needs(st,1))
attempt(first,0,0,'THANG')
assert.deepEqual(first.runs,[])
for (const [l,r,code] of cases){
  attempt(first,l,r,code); attempt(first,l,r,code)
}
assert.equal(first.runs.length,challenges.length)
assert.ok(complete(st,1))
assert.equal(complete(st,1),false)
for(let n=2;n<=weeks.length;n++){
  const row=entry(st,n)
  row.checks.fill(true)
  assert.ok(needs(st,n))
  row.mode='both';row.note='  '
  assert.equal(complete(st,n),false)
  row.note='Kết quả '+n
  assert.ok(complete(st,n))
  st=loadProgress(JSON.stringify(st))
  assert.equal(st.done,n)
  assert.equal(entry(st,n).note,row.note)
}
assert.equal(complete(st,105),false)
assert.deepEqual(logged(st),{practice:728*60,theory:312*60})
console.log('OK · Khóa tuần, tự đối chiếu, lưu và đọc lại toàn bộ tiến độ.')
