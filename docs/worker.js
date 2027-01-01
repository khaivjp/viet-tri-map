import {CENTER,distance,inside} from './common.js';
import {unpack} from './router.js';
let router,scope;
async function load(scope){
  const parts=await (await fetch('./data/parts.json')).json();
  const buffers=await Promise.all(Array.from({length:parts[scope]},async (_,i)=>{
    const r=await fetch('./data/'+scope+i+'.bin');
    if(!r.ok)throw Error('Không tải được mạng đường. Vui lòng thử lại.');
    return r.arrayBuffer();
  }));
  const stream=new Blob(buffers).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  return unpack(bytes);
}
async function use(key){
  if(scope!==key){router=null;scope='';router=await load(key);scope=key}
  return router;
}
async function solve([a,b,mode,fast]){
  if(!inside(a)||!inside(b))throw Error('Vui lòng chọn hai điểm trong bán kính 50 km.');
  if(distance(a,b)<2)throw Error("Hai điểm trùng nhau. Hãy chọn điểm đến khác.");
  const d1=distance(a,CENTER),d2=distance(b,CENTER);
  // A path leaving the inner graph must cover at least the sum of the
  // two distances to its boundary, with a margin for endpoint snapping.
  if(scope!=='region'&&Math.max(d1,d2)<14800){
    const local=await use('local');
    let route;
    try{route=local(a,b,mode,fast)}catch{}
    const maxSpeed=({1:43,2:88,4:15,8:4.6})[mode]/3.6;
    if(route&&(fast?route.duration*maxSpeed:route.length)<32000-d1-d2-route.gaps[0]-route.gaps[1])return route;
  }
  const regional=await use('region');
  return regional(a,b,mode,fast);
}
let queue=Promise.resolve(),latest;
self.onmessage=({data:msg})=>{
  latest=msg.id;
  queue=queue.then(async()=>{
    if(latest!==msg.id)return;
    try{self.postMessage({id:msg.id,result:await solve(msg.args)})}
    catch(e){self.postMessage({id:msg.id,error:e.message})}
  });
};
