import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {makeRouter,unpack} from '../docs/router.js';
import {coord,inside,CENTER,parsePoint,mapLinks,distance} from '../docs/common.js';
const file=n=>readFileSync(new URL('../docs/data/'+n,import.meta.url));
const places=JSON.parse(gunzipSync(file('places.bin')));
const locate=name=>coord(...places.find(p=>p[0]===name).slice(2,4));
const parts=JSON.parse(file('parts.json'));
const graph=k=>unpack(gunzipSync(Buffer.concat(Array.from({length:parts[k]},(_,i)=>file(k+i+'.bin')))));
const example=()=>makeRouter({points:[0,0, 0,500, 150,280],names:['','ngắn','nhanh'],
  ways:[[1,6,15,8,10,0,1],[2,2,15,15,60,0,2,1]]});
test('50 km radius, not a square',()=>{
  assert(inside(CENTER));assert(inside(coord(44500,0)));assert(!inside(coord(45000,0)));assert(!inside(coord(35000,35000)));
  assert.throws(()=>example()(CENTER,coord(45000,0)),/50 km/);
});
test('Distance optimum can differ from time optimum, and directions matter',()=>{
  const route=example(),a=coord(0,0),b=coord(0,500);
  const short=route(a,b,1),fast=route(a,b,1,true);
  assert(short.length<fast.length);assert(short.duration>fast.duration);
  assert(Math.abs(short.length-distance(a,b))<.1);
  assert(route(b,a,1).length>short.length);assert(route(coord(0,490),coord(0,10),1).length>short.length);assert(route(b,a,8).length<short.length+1);
});
test('Restrictions and vehicle masks filter the outgoing turn',()=>{
  const route=makeRouter({points:[0,0,0,200,0,400,100,290],names:['Đường'],
    ways:[[0,3,15,0,0,0,1],[0,3,15,0,0,1,2],[0,5,15,0,0,1,3,2]],turns:[[1,0,1,1,0,0]]});
  const a=coord(0,5),b=coord(0,400);
  assert(route(a,b,1).length>route(a,b,2).length);
});
test('Recognizes shared pins and avoids confusing the camera with a pin',()=>{
  for(const link of [...mapLinks(CENTER),'21.32274, 105.40198','https://www.google.com/maps/place/abc/@21.0,105.2,13z/data=!3d21.32274!4d105.40198'])assert.deepEqual(parsePoint(link),CENTER);
  assert.equal(parsePoint('https://www.google.com/maps/@21.3,105.4,15z'),undefined);
  assert.equal(parsePoint('https://fake.net/?ll=21.3,105.4'),undefined);
});
test('Local modes, regional routes and geometry are consistent',()=>{
  const local=graph('local'),regional=graph('region');
  const a=locate('Trường Đại học Hùng Vương'),b=locate('Công viên Văn Lang');
  for(const mode of [1,2,4,8]){
    const route=local(a,b,mode);
    assert(route.length>3000&&route.length<12000);
    const sum=route.line.slice(1).reduce((s,p,i)=>s+distance(route.line[i],p),0);
    assert(Math.abs(sum-route.length)<1);assert(route.duration>0);
  }
  for(const name of ['Công viên Văn Lang','Lâm Thao','Vĩnh Yên','Phú Thọ','Sơn Tây']){
    const dest=locate(name),r=regional(a,dest,1);
    assert(r.length>0&&r.length<95000&&r.steps.length>0);
    if(name==='Công viên Văn Lang')assert(Math.abs(r.length-local(a,dest).length)<1);
  }
});
