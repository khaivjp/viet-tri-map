import {coord, distance, inside} from './common.js';

// Directed edge IDs are consecutive pairs. Reversing a segment toggles its low bit.
// Use edge states instead of vertex states, because legal turns depend on arrival.
const kmh=[88,57,44,38,33,26,21,12,13,10,14,5,5,6,3,18,10];
function speed(kind,mode,limit){
  const normal=mode===8?(kind===14?3:4.6):mode===4?(kind===9||kind===13?9:15):mode===1?Math.min(kmh[kind],43):kmh[kind];
  return Math.min(limit||120,normal)/3.6;
}
export function makeRouter({points,names,ways,turns=[],barriers=[]}){
  const count=points.length/2,N=ways.edgeCount??ways.reduce((s,w)=>s+2*(w.length-6),0);
  const lat=new Float64Array(count),lng=new Float64Array(count);
  for(let i=0;i<count;i++)[lat[i],lng[i]]=coord(points[2*i],points[2*i+1]);
  const at=i=>[lat[i],lng[i]];
  const head=new Int32Array(count).fill(-1),next=new Int32Array(N),end=new Uint32Array(N),road=new Uint32Array(N);
  const flags=new Uint8Array(N),meters=new Float64Array(N),block=new Uint8Array(count).fill(15);
  const label=new Int32Array(ways.length),kind=new Uint8Array(ways.length),cap=new Uint8Array(ways.length);
  for(const [i,bits] of barriers)block[i]=bits;
  let e=0;
  function edge(a,b,mask,id,len){
    end[e]=b;road[e]=id;meters[e]=len;flags[e]=mask&block[a]&block[b];
    next[e]=head[a];head[a]=e++;
  }
  ways.forEach((w,id)=>{
    label[id]=w[0];kind[id]=w[1];cap[id]=Math.min(130,w[4]);
    for(let i=6;i<w.length;i++){
      const a=w[i-1],b=w[i],len=distance(at(a),at(b));
      edge(a,b,w[2],id,len);edge(b,a,w[3],id,len);
    }
  });
  const restrictions=new Map();
  for(const r of turns){
    if(!restrictions.has(r[0]))restrictions.set(r[0],[]);
    restrictions.get(r[0]).push(r);
  }
  function legal(a,b,mode){
    const rules=restrictions.get(end[a]);
    if(!rules)return true;
    for(const [,from,to,bit,only,uTurn] of rules){
      if(!(bit&mode)||from!==road[a])continue;
      const matches=road[b]===to&&(!uTurn||from!==to||(a^1)===b);
      if(only?!matches:matches)return false;
    }
    return true;
  }
  // For each mode avoid snapping to isolated internal paths in campuses or parks.
  const connected=new Uint8Array(count);
  let checked=0;
  function network(mode){
    if(checked&mode)return;
    let seed=-1,min=Infinity;
    for(let i=0;i<N;i++){
      if(!(flags[i]&mode)||kind[road[i]]>4)continue;
      const j=end[i],d=(lat[j]-21.32274)**2+(lng[j]-105.40198)**2;
      if(d<min){min=d;seed=j}
    }
    if(seed<0)return;
    const stack=[seed];connected[seed]|=mode;
    while(stack.length){
      const n=stack.pop();
      for(let i=head[n];i!==-1;i=next[i]){
        const j=end[i];
        if(((flags[i]|flags[i^1])&mode)&&!(connected[j]&mode)){connected[j]|=mode;stack.push(j)}
      }
    }
    checked|=mode;
  }
  function snap(p,mode){
    network(mode);
    const scale=Math.cos(p[0]*Math.PI/180);
    let best=Infinity,match;
    for(let i=0;i<N;i+=2){
      if(!((flags[i]|flags[i+1])&mode))continue;
      const a=end[i+1], b=end[i];
      if((checked&mode)&&!(connected[a]&mode))continue;
      const x=(lng[a]-p[1])*scale,y=lat[a]-p[0],dx=(lng[b]-lng[a])*scale,dy=lat[b]-lat[a];
      const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      const d=(x+dx*t)**2+(y+dy*t)**2;
      if(d<best){
        best=d;
        const pin=[lat[a]+t*dy,lng[a]+t*(lng[b]-lng[a])];
        match={i,t,pin,gap:distance(pin,p)};
      }
    }
    return match;
  }
  return function route(start,finish,mode=1,fast=false){
    if(!inside(start)||!inside(finish))throw Error('Cả hai điểm cần nằm trong bán kính 50 km từ Việt Trì.');
    if(distance(start,finish)<2)throw Error('Hai điểm trùng nhau. Hãy chọn điểm đến khác.');
    const s=snap(start,mode),t=snap(finish,mode);
    if(!s||!t||Math.max(s.gap,t.gap)>600)throw Error('Điểm đã chọn cách đường phù hợp hơn 600 m. Hãy ghim gần đường hơn hoặc đổi phương tiện.');
    const seconds=i=>meters[i]/speed(kind[road[i]],mode,cap[road[i]]);
    const weight=i=>fast?seconds(i):meters[i];
    const prev=new Int32Array(N).fill(-1),cost=new Float64Array(N).fill(Infinity);
    const heap=[];
    function relax(id,c,parent){
      if(c>=cost[id])return;
      cost[id]=c;prev[id]=parent;
      let j=heap.length;
      while(j>0&&heap[(j-1)>>1][0]>c){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
      heap[j]=[c,id];
    }
    function pop(){
      const first=heap[0],last=heap.pop();
      if(heap.length){
        let j=0;
        while(j*2+1<heap.length){
          let h=j*2+1;
          if(h+1<heap.length&&heap[h+1][0]<heap[h][0])h++;
          if(last[0]<=heap[h][0])break;
          heap[j]=heap[h];j=h;
        }
        heap[j]=last;
      }
      return first;
    }
    let best=Infinity,tail=-1,last=-1;
    const fraction=(pt,id)=>id%2?1-pt.t:pt.t;
    const vertex=snap=>snap.t<1e-8?end[snap.i+1]:snap.t>1-1e-8?end[snap.i]:-1;
    const origin=vertex(s),destination=vertex(t);
    if(origin!==-1){
      for(let j=head[origin];j!==-1;j=next[j]){
        if(!(flags[j]&mode))continue;
        if((j&~1)===t.i){best=weight(j)*fraction(t,j);last=j}
        relax(j,weight(j),-1);
      }
    }
    for(const i of [s.i,s.i+1]){
      if(!(flags[i]&mode))continue;
      if(s.i===t.i&&fraction(t,i)>=fraction(s,i)){
        best=weight(i)*(fraction(t,i)-fraction(s,i));last=i;
      }
      if(origin===-1)relax(i,weight(i)*(1-fraction(s,i)),-1);
    }
    while(heap.length){
      const [c,i]=pop();
      if(c>=best)break;
      if(c>cost[i])continue;
      if(end[i]===destination){best=c;tail=prev[i];last=i;break}
      for(let j=head[end[i]];j!==-1;j=next[j]){
        if(!(flags[j]&mode)||!legal(i,j,mode))continue;
        if((j&~1)===t.i){
          const final=c+weight(j)*fraction(t,j);
          if(final<best){best=final;tail=i;last=j}
        }
        relax(j,c+weight(j),i);
      }
    }
    if(last===-1)throw Error('Chưa tìm được tuyến liên thông. Thử chọn cổng ra vào gần hơn hoặc đổi phương tiện.');
    const path=[last];
    for(let id=tail;id!==-1;id=prev[id])path.push(id);
    path.reverse();
    const line=[s.pin],steps=[];
    let length=0,duration=0;
    path.forEach((i,j)=>{
      const stop=j===path.length-1?t.pin:at(end[i]);
      const k=(j===path.length-1&&(i&~1)===t.i?fraction(t,i):1)-(j===0&&(i&~1)===s.i?fraction(s,i):0);
      if(k<=0||!meters[i])return;
      const len=meters[i]*k;length+=len;duration+=seconds(i)*k;
      const name=names[label[road[i]]]||((kind[road[i]]>=10&&kind[road[i]]<=14)?'Lối đi':'Đường chưa có tên');
      let turn=0;
      const cur=line.at(-1),before=line.at(-2);
      const bearing=(a,b)=>Math.atan2((b[1]-a[1])*0.932,b[0]-a[0])*180/Math.PI;
      if(before)turn=(bearing(cur,stop)-bearing(before,cur)+540)%360-180;
      if(!steps.length||steps.at(-1).name!==name||(Math.abs(turn)>52&&road[i]!==road[path[j-1]])){
        steps.push({name,turn,index:line.length-1,len:0});
      }
      steps.at(-1).len+=len;line.push(stop);
    });
    if(length<1)throw Error('Hai điểm gần cùng một lối vào. Hãy chọn điểm khác.');
    return {line,length,duration,steps,gaps:[s.gap,t.gap]};
  };
}

// Decode the compact graph directly into adjacency arrays. This avoids materializing
// millions of intermediate objects in mobile browsers.
export function unpack(bytes){
  let k=bytes.indexOf(10);
  const header=JSON.parse(new TextDecoder().decode(bytes.subarray(0,k++)));
  function read(){
    let x=0,f=1,b;
    do{b=bytes[k++];x+=(b&127)*f;f*=128}while(b&128);
    return x;
  }
  function delta(){const x=read();return (x>>>1)^-(x&1)}
  const points=new Int32Array(header.n*2);
  for(let j=0;j<points.length;j++)points[j]=(j>=2?points[j-2]:0)+delta();
  const ways={
    length:header.roads,
    edgeCount:header.edges*2,
    forEach(cb){
      let count=0;
      for(let i=0;i<header.roads;i++){
        const size=read(),name=read(),type=bytes[k++],bits=bytes[k++],cap=bytes[k++];
        const way=[name,type,bits>>4,bits&15,cap];
        for(let j=0;j<size;j++){const d=read();way.push(d?count-d:count++)}
        cb(way,i);
      }
      if(count!==header.n||k!==bytes.length)throw Error('Không đọc được dữ liệu đường. Hãy tải lại trang.');
    }
  };
  return makeRouter({...header,points,ways});
}
