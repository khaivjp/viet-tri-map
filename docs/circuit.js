import {advanced,simulate,inspectDevices,legs,footValid} from './devices.js'
// A compact virtual breadboard with one positive and one negative power bus.
export const COLS=18, rows='+ABCDEFGHIJ-', holes=[], nets={};
export const bus={'+' : 'thanh dương (+)', '-' : 'thanh âm (−)'};
export const net=h=>holesByName[h].group;
export const holesByName={};
for(let r=0;r<rows.length;r++)for(let c=1;c<=COLS;c++){
  const row=rows[r],id=row+c,group=bus[row]?row:(r<=5?'A':'F')+c;
  const pt={id,row,r,c,group,x:86+(c-1)*37,y:[48,116,153,190,227,264,344,381,418,455,492,560][r]};
  holes.push(pt); holesByName[id]=pt; (nets[group]??=[]).push(id);
}
export const desc=h=>bus[net(h)]||('nhóm '+nets[net(h)][0]+'–'+nets[net(h)][4]);
export const leds={red:['Đỏ',2,'#ff353d'],green:['Xanh lá',2.2,'#38ef76'],blue:['Xanh dương',3.1,'#459aff'],amber:['Vàng',2.1,'#ffb525']};
export const isLink=p=>p.kind==='wire'||p.kind==='switch'&&p.closed;
export const isPN=p=>p.kind==='led'||p.kind==='diode';
export const vf=p=>p.kind==='led'?leds[p.color][1]:p.kind==='diode'?.7:0;
export const q=(n,d=2)=>Number(n.toFixed(d)).toLocaleString('vi-VN',{maximumFractionDigits:d});
export const ohm=r=>r>=1000?q(r/1000,3)+' kΩ':r+' Ω';
export const label=p=>({cap:'tụ điện',npn:'transistor',mcu:'STM32',led:'LED',res:'điện trở',diode:'điốt',wire:'dây',switch:'công tắc'})[p.kind]+' '+p.id;
export const pins=p=>p.id+' ('+p.a+' – '+p.b+')';
export function wire(a,b,color='teal'){return {kind:'wire',a,b,color}}
export function LED(a,b,color='red'){return {kind:'led',a,b,color}}
export function R(a,b,value=330){return {kind:'res',a,b,value}}
export function SW(a,b,closed=false){return {kind:'switch',a,b,closed}}
const prefix={npn:'Q',cap:'C',mcu:'U',res:'R',wire:'W',led:'LED',switch:'S',diode:'D'};
export function add(parts,p){
  let i=1;while(parts.some(c=>c.id===prefix[p.kind]+i))i++;
  parts.push({...p,id:prefix[p.kind]+i});return parts.at(-1)
}
export function make(parts=[],volts=5){const s={parts:[],volts};parts.forEach(p=>add(s.parts,p));return s}
export const occupied=(parts,h)=>parts.find(p=>legs(p).includes(h));
export function validate(s){
  return s&&[3.3,5,9].includes(s.volts)&&Array.isArray(s.parts)&&s.parts.length<=holes.length/2&&
    new Set(s.parts.flatMap(legs)).size===s.parts.flatMap(legs).length&&new Set(s.parts.map(p=>p.id)).size===s.parts.length&&
    s.parts.every(p=>Object.hasOwn(prefix,p.kind)&&typeof p.a==='string'&&typeof p.b==='string'&&Object.hasOwn(holesByName,p.a)&&Object.hasOwn(holesByName,p.b)&&
    footValid(p)&&typeof p.id==='string'&&/^(LED|R|S|W|D|Q|U|C)\d+$/.test(p.id)&&
    (p.kind!=='res'||Number.isInteger(p.value)&&p.value>=1&&p.value<=100000)&&
    (p.kind!=='led'||Object.hasOwn(leds,p.color))&&(p.kind!=='wire'||['red','blue','teal','yellow','violet','black'].includes(p.color)))
}
// Find an actual path, retaining the individual wires for fault highlighting.
export function path(parts,start,end,allow=()=>true){
  const seen=new Map([[start,[]]]);
  for(const [n,route] of seen){
    if(n===end)return route;
    for(const p of parts){
      let a=net(p.a),b=net(p.b);
      if((a===n||b===n)&&allow(p,n===a)){
        const v=n===a?b:a;
        if(!seen.has(v))seen.set(v,[...route,p])
      }
    }
  }
  return null
}
// Dense linear solve with pivoting. At most 36 unknown strip voltages.
function gauss(M){
  const n=M.length;
  for(let k=0;k<n;k++){
    let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[pivot][k]))pivot=i;
    [M[k],M[pivot]]=[M[pivot],M[k]];
    if(Math.abs(M[k][k])<1e-18)continue;
    for(let i=k+1;i<n;i++){
      if(!M[i][k])continue;
      const t=M[i][k]/M[k][k];
      for(let j=k;j<=n;j++)M[i][j]-=M[k][j]*t;
    }
  }
  const out=[];
  for(let i=n-1;i>=0;i--){
    let y=M[i][n];for(let j=i+1;j<n;j++)y-=M[i][j]*out[j];
    out[i]=y/M[i][i];
  }
  return out;
}
const closed=p=>p.kind!=='switch'||p.closed;
export function solve(board,clock){
  if(board.parts.some(advanced))return simulate(board,clock,base)
  return base(board)
}
function base({parts,volts}){
  const parent=Object.fromEntries(Object.keys(nets).map(n=>[n,n]));
  const root=n=>parent[n]===n?n:(parent[n]=root(parent[n]));
  const node=h=>root(net(h));
  for(const p of parts)if(isLink(p))parent[node(p.b)]=node(p.a);
  const pos=root('+'),neg=root('-');
  if(pos===neg)return {short:path(parts,'+','-',isLink),node,total:0,read:{},voltage:()=>null};
  const edges=parts.filter(p=>!isLink(p)&&closed(p)&&node(p.a)!==node(p.b)).map(p=>({
    a:node(p.a),b:node(p.b),p,r:p.kind==='res'?p.value:5,knee:p.knee??(isPN(p)?vf(p)-.05:0),bias:p.bias||0
  }));
  const reachable=new Set([pos,neg]);
  for(const n of reachable)for(const e of edges)if(e.a===n||e.b===n)reachable.add(e.a===n?e.b:e.a);
  const unknown=[...reachable].slice(2),size=unknown.length;
  const idx=Object.fromEntries(unknown.map((n,i)=>[n,i]));
  const live=edges.filter(e=>reachable.has(e.a));
  const val=(x,n)=>n===pos?volts:n===neg?0:x[idx[n]];
  const diff=(x,e)=>val(x,e.a)-val(x,e.b);
  // Piecewise-linear diode model. Damped steps minimize the integral of current
  // to prevent switching oscillations in networks with several diode branches.
  function energy(x){
    let w=0;
    for(const e of live){
      const u=diff(x,e),v=e.knee?Math.max(0,u-e.knee):u-e.bias;
      w+=v*v/e.r+1e-10*u*u;
    }
    return w;
  }
  let x=Array(size).fill(volts/2),ok=false;
  for(let k=0;k<90;k++){
    const M=Array.from({length:size},()=>new Float64Array(size+1));
    for(const e of live){
      const g=(!e.knee||diff(x,e)>e.knee)?1/e.r:0,conduct=g+1e-10;
      for(const side of [1,-1]){
        const a=side>0?e.a:e.b,b=side>0?e.b:e.a;
        if(idx[a]===undefined)continue;
        const row=M[idx[a]];row[idx[a]]+=conduct;
        if(idx[b]!==undefined)row[idx[b]]-=conduct;
        else row[size]+=val(x,b)*conduct;
        row[size]+=side*g*(e.knee||e.bias);
      }
    }
    const y=gauss(M);
    if(y.every((v,i)=>Math.abs(v-x[i])<1e-7)){x=y;ok=true;break}
    const prev=energy(x);let t=1,z=y;
    while(energy(z)>prev+1e-16&&t>1e-8){t*=.5;z=y.map((v,i)=>x[i]+t*(v-x[i]))}
    x=z;
  }
  const read={};let total=0;
  const defined=new Set([pos,neg]);
  for(const n of defined)for(const e of live)if((e.a===n||e.b===n)&&(!e.knee||diff(x,e)>e.knee+1e-8))defined.add(e.a===n?e.b:e.a);
  const voltage=h=>defined.has(node(h))?val(x,node(h)):null;
  for(const p of parts){
    const a=node(p.a),b=node(p.b);
    const u=voltage(p.a)===null||voltage(p.b)===null?null:val(x,a)-val(x,b);
    let i=isLink(p)?null:!closed(p)||u===null?0:p.kind==='res'?(u-(p.bias||0))/p.value:Math.max(0,u-(p.knee??(vf(p)-.05)))/5;
    if(i!==null&&Math.abs(i)<1e-8)i=0;
    if(a===pos)total+=i||0;if(b===pos)total-=i||0;
    read[p.id]={u,i,power:Math.abs((u||0)*(i||0)),same:a===b};
  }
  return {short:null,node,voltage,read,total:Math.max(0,total),ok};
}
export const lit=(s,p)=>p.kind==='led'&&s.read[p.id]?.i>1e-6;
export const unsafe=(s,parts)=>!!s.short||!s.ok||!!s.blocked||parts.some(p=>{
  const v=s.read[p.id];return p.kind==='res'?v.power>.250001:isPN(p)&&v.i>.0200001
});
export function safeLit(board){
  const s=solve(board);
  return !unsafe(s,board.parts)&&board.parts.some(p=>lit(s,p));
}


// Repair suggestions are checked against the same model as the actual circuit.
function freePair(state,result,from,to){
  const free=holes.filter(h=>!occupied(state.parts,h.id));
  const A=free.filter(h=>result.node(h.id)===from),B=free.filter(h=>result.node(h.id)===to);
  let best=null,cost=Infinity;
  for(const a of A)for(const b of B){
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(d<cost){cost=d;best=[a.id,b.id]}
  }
  return best
}
const replacement=(state,id,update)=>({...state,parts:state.parts.map(p=>p.id===id?{...p,...update}:p)});
const ohms=[47,100,150,180,220,270,330,470,680,1000,2200,4700,10000,47000,100000];
export {ohms};
function repairGap(state,s,target){
  const from=s.node('+1'),to=s.node('-1'),groups=new Map(),depth=new Map();
  const addNode=n=>{if(!groups.has(n))groups.set(n,[])};
  addNode(from);addNode(to);
  for(const p of state.parts){
    if(!closed(p)||isLink(p))continue;
    const a=s.node(p.a),b=s.node(p.b);
    if(a===b)continue;
    addNode(a);addNode(b);
    groups.get(a).push([p,b]);groups.get(b).push([p,a])
  }
  const walk=(first,dir)=>{
    const queue=new Set([first]);depth.set(first,0);
    for(const n of queue)for(const [p,v] of groups.get(n)){
      if(isPN(p)&&s.node(dir?p.a:p.b)!==n)continue;
      if(!queue.has(v)){queue.add(v);depth.set(v,(depth.get(n)||0)+1)}
    }
    return [...queue];
  };
  const plus=walk(from,true),minus=walk(to,false);
  const candidates=[];
  for(const a of plus)for(const b of minus){
    if(a===b||a===to||b===from||(a===from&&b===to))continue;
    candidates.push([a,b,(depth.get(a)||0)+(depth.get(b)||0)+(s.total>1e-7&&(a===from||b===to)?100:0)]);
  }
  candidates.sort((a,b)=>b[2]-a[2]);
  for(const [a,b] of candidates.slice(0,150)){
    const pair=freePair(state,s,a,b);if(!pair)continue;
    const next={...state,parts:[...state.parts]};add(next.parts,wire(...pair));
    const v=solve(next);
    if(!unsafe(v,next.parts)&&(target?lit(v,target):v.total>s.total+1e-6)
      &&state.parts.every(p=>!lit(s,p)||lit(v,p))
      &&!state.parts.some(p=>p.kind!=='wire'&&!s.read[p.id].same&&v.read[p.id].same))return {pair,final:true};
  }
  if(s.total>1e-7&&!target)return null;
  // More than one gap. Prefer connecting isolated components before adding power.
  const isolated=[...groups.keys()].filter(n=>!plus.includes(n)&&!minus.includes(n));
  const left=plus.filter(n=>n!==from).reverse(),right=minus.filter(n=>n!==to).reverse();
  const lead=n=>groups.get(n).some(([p])=>isPN(p)&&s.node(p.a)===n);
  const tail=n=>groups.get(n).some(([p])=>isPN(p)&&s.node(p.b)===n);
  const choices=[];
  for(const a of [...(s.total?[]:left),...isolated.filter(n=>!lead(n))]){
    for(const b of [...isolated.filter(n=>lead(n)),...(s.total?[]:right)])if(a!==b)choices.push([a,b]);
  }
  for(const n of [...isolated.filter(n=>!tail(n)&&!lead(n)),...isolated.filter(lead)])choices.push([from,n]);
  const cost=([a,b])=>{
    const pair=freePair(state,s,a,b);
    if(!pair)return Infinity;
    const [p,q]=pair.map(h=>holesByName[h]);
    return Math.hypot(p.x-q.x,p.y-q.y)+(a===from?15:0);
  };
  const costs=new Map(choices.map(c=>[c,cost(c)]));
  choices.sort((a,b)=>costs.get(a)-costs.get(b));
  for(const [a,b] of choices){
    if(a===b||groups.get(a).some(([,v])=>b===v))continue;
    const pair=freePair(state,s,a,b);if(!pair)continue;
    const next={...state,parts:[...state.parts]};add(next.parts,wire(...pair));
    const v=solve(next);
    if(!unsafe(v,next.parts)&&!next.parts.some(p=>!isLink(p)&&closed(p)&&v.read[p.id].same&&!s.read[p.id]?.same))return {pair,final:false};
  }
  return null
}
// Detect a jumper in the wrong strip. Test moving only its loose pin before
// advising a new wire. Never accept a repair that disables another lit branch.
function replug(state,s,target,pair){
  let best,dist=Infinity;
  const used=new Set(state.parts.flatMap(p=>[p.a,p.b]));
  const ends=new Set(pair.map(s.node));
  for(const p of state.parts){
    if(p.kind!=='wire'||!ends.has(s.node(p.a)))continue;
    for(const key of ['a','b']){
      const h=p[key],sameStrip=nets[net(h)];
      if(bus[h[0]]||sameStrip.some(x=>h!==x&&used.has(x)))continue;
      const other=p[key==='a'?'b':'a'];
      if(!bus[other[0]]&&!nets[net(other)].some(x=>other!==x&&used.has(x)))continue;
      for(const hole of holes){
        const to=hole.id,group=s.node(to),old=holesByName[h];
        if(used.has(to)||!ends.has(group)||group===s.node(h))continue;
        const d=Math.hypot(old.x-hole.x,old.y-hole.y);
        if(d>=dist)continue;
        const next=replacement(state,p.id,{[key]:to}),v=solve(next);
        if(unsafe(v,next.parts)||!state.parts.every(t=>!lit(s,t)||lit(v,t)))continue;
        if(target?!lit(v,target):v.total<=s.total+1e-6)continue;
        best={p,h,to,key};dist=d;
      }
    }
  }
  return best
}
export function diagnose(state,s){
  const parts=state.parts,issues=[];
  function note(type,title,why,fix,items=[],marks=[],patch=null){
    issues.push({type,title,why,fix,ids:items.map(p=>p.id),marks,patch});
  }
  if(!parts.length){
    note('info','Bắt đầu với điện trở','Chọn điện trở 330 Ω rồi chạm vào C4 và C10. Mỗi chân cần một lỗ riêng.','Sau đó đặt LED đỏ từ H10 (+) đến H13 (−).',[ ],['C4','C10']);
    return issues
  }
  if(s.short){
    const fault=s.short.find(p=>p.kind==='switch')||s.short.at(-1),sw=fault.kind==='switch';
    note('stop','Chập hai cực nguồn',s.short.map(pins).join(' · ')+' tạo đường nối trực tiếp giữa hai thanh nguồn. Mạch không có tải trên đường này.',
    (sw?'Mở '+fault.id:'Rút '+pins(fault))+' để ngắt đường chập. Đặt điện trở và tải trên đường đi của dòng rồi kiểm tra lại.',s.short,[fault.a,fault.b],sw?{toggle:fault.id}:{remove:fault.id});
    return issues;
  }
  if(s.devices&&s.ok)return inspectDevices(state,s);
  if(!s.ok){note('stop','Chưa tính được điện áp','Mạng linh kiện này chưa cho kết quả ổn định.','Thử tách từng nhánh để kiểm tra.');return issues}
  const bypass=parts.filter(p=>!isLink(p)&&s.read[p.id].same);
  const heavy=parts.filter(p=>p.kind==='res'&&s.read[p.id].power>.250001);
  for(const p of parts.filter(isPN)){
    const v=s.read[p.id];
    if(v.i<=.0200001)continue;
    const aPath=path(parts,'+',net(p.a),(e,f)=>e!==p&&closed(e)&&(isLink(e)||!s.read[e.id].same)&&(!isPN(e)||f))||[];
    const bPath=path(parts,net(p.b),'-',(e,f)=>e!==p&&closed(e)&&(isLink(e)||!s.read[e.id].same)&&(!isPN(e)||f))||[];
    const chain=[...aPath,...bPath], r=chain.find(t=>t.kind==='res'&&!s.read[t.id].same),shunt=bypass.find(t=>t.kind==='res'&&chain.some(c=>s.node(c.a)===s.node(t.a)));
    const goal=state.volts===9?680:state.volts===5?330:150;
    let fix='Tách chân dương của '+p.id+' khỏi '+desc(p.a)+', rồi chèn điện trở '+goal+' Ω nối tiếp với '+p.id+' và kiểm tra lại.',patch=null;
    if(r){
      const val=ohms.filter(n=>n>r.value).sort((a,b)=>Math.abs(goal-a)-Math.abs(goal-b)).find(value=>{
        const c=replacement(state,r.id,{value}),z=solve(c);
        return z.read[p.id]?.i>0&&z.read[p.id].i<.0200001&&z.read[r.id].power<.25;
      });
      fix='Tăng giá trị '+r.id+' để hạn dòng.';
      if(val){fix='Đổi '+r.id+' từ '+ohm(r.value)+' thành '+ohm(val)+' rồi đo lại.';patch={value:val,id:r.id}}
    }else if(shunt){
      const bypassPart=path(parts,net(shunt.a),net(shunt.b),isLink)?.[0];
      if(bypassPart){fix='Bỏ đường đi tắt qua '+pins(bypassPart)+' để dòng đi qua '+shunt.id+'.';patch={remove:bypassPart.id}}
    }else{
      const w=chain.find(t=>t.kind==='wire');
      if(w){
        const test=make(parts.filter(t=>t!==w).concat(R(w.a,w.b,goal)),state.volts);
        const z=solve(test);
        if(!unsafe(z,test.parts)&&z.read[p.id]?.i>0){
          fix='Thay '+pins(w)+' bằng điện trở '+goal+' Ω. Dòng phải đi qua điện trở trước khi khép mạch.';patch={replace:w.id,value:goal}
        }
      }
      if(!patch){
        const source=holesByName[p.a];
        const options=holes.filter(h=>!bus[h.row]&&!parts.some(t=>[t.a,t.b].some(k=>net(k)===h.group))).sort((a,b)=>Math.hypot(a.x-source.x,a.y-source.y)-Math.hypot(b.x-source.x,b.y-source.y));
        if(options.length){
          const to=options[0].id, other=nets[net(to)].find(h=>h!==to);
          const test=replacement(state,p.id,{a:to});
          add(test.parts,R(p.a,other,goal));
          const z=solve(test);
          if(!unsafe(z,test.parts)&&z.read[p.id].i>0){
            patch={insert:p.id,to,start:p.a,end:other,value:goal}
            fix='Chuyển anốt từ '+p.a+' sang '+to+'. Cắm điện trở '+goal+' Ω từ '+p.a+' tới '+other+'. '+to+' và '+other+' đã thông nhau nên dòng phải qua điện trở.'
          }
        }
      }
    }
    note('stop',shunt?shunt.id+' bị dây nối tắt':p.id+(r?' vượt 20 mA':' thiếu điện trở hạn dòng'),pins(p)+' nằm trên nhánh '+(r?'có điện trở quá nhỏ.':shunt?'nối tắt '+shunt.id+'.':'không có điện trở nối tiếp.')+' '+(v.i>.08?'Dòng dự kiến vượt xa giới hạn mô phỏng.':'Dòng dự kiến '+q(v.i*1000)+' mA.'),fix,patch?.remove?[...parts.filter(t=>t.id===patch.remove)]:[p,...chain],patch?.remove?parts.filter(t=>t.id===patch.remove).flatMap(t=>[t.a,t.b]):[p.a,p.b],patch);
  }
  for(const p of heavy){
    const val=ohms.find(value=>value>p.value&&solve(replacement(state,p.id,{value})).read[p.id].power<.25);
    note('stop',p.id+' vượt công suất',pins(p)+' tỏa khoảng '+q(s.read[p.id].power*1000)+' mW, vượt mức 250 mW của bài.','Tăng điện trở'+(val?' lên '+ohm(val):'')+' hoặc giảm điện áp nguồn.',[p],[p.a,p.b],val?{id:p.id,value:val}:null)
  }
  for(const p of bypass){
    const route=path(parts,net(p.a),net(p.b),isLink);
    if(issues.some(t=>t.patch?.remove&&route?.some(w=>w.id===t.patch.remove)))continue;
    const direct=net(p.a)===net(p.b),w=route?.[0];
    const move=holes.filter(h=>h.group!==net(p.a)&&s.node(h.id)!==s.node(p.a)&&!occupied(parts,h.id)&&!bus[h.row]).sort((a,b)=>Math.hypot(a.x-holesByName[p.b].x,a.y-holesByName[p.b].y)-Math.hypot(b.x-holesByName[p.b].x,b.y-holesByName[p.b].y))[0];
    note('warn',p.id+' bị nối tắt',direct?'Hai chân '+p.a+' và '+p.b+' cùng thuộc '+desc(p.a)+', đã nối sẵn bên trong. Điện áp giữa chúng bằng 0 V.':'Hai đầu '+pins(p)+' đã thông nhau qua '+route.map(pins).join(', ')+'. Điện áp hai đầu bằng 0 V.',
      direct?'Kéo chân tại '+p.b+' sang một nhóm riêng'+(move?' như '+move.id:'')+', rồi nối lại phần mạch phía sau.':'Ngắt đường đi tắt tại '+w.id+' rồi kiểm tra lại.',[p,...route],[p.a,p.b],direct?null:{remove:w.id})
  }
  const dark=parts.filter(p=>isPN(p)&&!s.read[p.id].same&&s.read[p.id].i<1e-6);
  for(const p of dark){
    const v=s.read[p.id];
    const reversed=replacement(state,p.id,{a:p.b,b:p.a}),z=solve(reversed);
    if(v.u<-.05||z.read[p.id].i>1e-6){
      note('warn',p.id+' ngược chiều',pins(p)+' có anốt (+) ở '+p.a+' và catốt (−) ở '+p.b+'. Phía catốt đang có điện thế cao hơn.','Đảo hai chân để anốt ở '+p.b+', catốt ở '+p.a+'. '+(unsafe(z,reversed.parts)?'Cần kiểm tra thêm điện trở hạn dòng.':'Kiểm tra lại trước khi bật nguồn.'),[p],[p.a,p.b],{flip:p.id})
    }else if(v.u!==null&&v.u>=0&&v.u<=vf(p)-.05+1e-6&&path(parts,'+',net(p.a),e=>closed(e)&&e!==p)&&path(parts,net(p.b),'-',e=>closed(e)&&e!==p)){
      note('warn','Điện áp trên '+p.id+' quá thấp','Chỉ có '+q(v.u)+' V giữa '+p.a+' và '+p.b+'. '+p.id+' cần khoảng '+q(vf(p))+' V để dẫn rõ.','Kiểm tra số đèn nối tiếp và chỗ lấy nguồn. Dùng mỗi LED một nhánh có điện trở riêng nếu cần.',[p],[p.a,p.b])
    }
  }
  if(issues.length)return issues;
  const forward=path(parts,'+','-',(p,f)=>closed(p)&&(!isPN(p)||f));
  if(!s.total&&forward&&forward.filter(isPN).reduce((sum,p)=>sum+vf(p)-.05,0)>=state.volts){
    note('warn','Nguồn không đủ cho cả chuỗi',forward.filter(isPN).map(p=>p.id).join(', ')+' mắc nối tiếp cần tổng điện áp thuận khoảng '+q(forward.filter(isPN).reduce((sum,p)=>sum+vf(p),0))+' V. Nguồn hiện tại là '+q(state.volts)+' V.','Tách thành các nhánh song song, mỗi nhánh có điện trở riêng. Hoặc đổi nguồn và kiểm tra lại dòng.',forward);
    return issues
  }
  for(const p of parts.filter(p=>p.kind==='switch'&&!p.closed)){
    const test=replacement(state,p.id,{closed:true}),z=solve(test);
    if(z.short||z.total>s.total+1e-6){
      if(unsafe(z,parts))note('warn','Không nên đóng '+p.id,pins(p)+' sẽ gây '+(z.short?'chập nguồn.':'quá dòng trong mô phỏng.'),'Kiểm tra đường nối qua '+p.id+' và bổ sung điện trở hạn dòng trước khi đóng.',[p],[p.a,p.b]);
      else note('switch',p.id+' đang mở','Công tắc tại '+p.a+' và '+p.b+' đã ngắt nhánh này. Đây là trạng thái bình thường.','Chạm công tắc để đóng. Dòng nguồn dự kiến là '+q(z.total*1000)+' mA.',[p],[p.a,p.b],{toggle:p.id});
    }
  }
  if(issues.length)return issues;
  const load=parts.filter(p=>isPN(p)||p.kind==='res');
  if(!load.length){
    note('info','Chưa có tải','Bàn hiện chỉ có dây hoặc công tắc.','Cắm điện trở 330 Ω và LED đỏ ở hai nhóm lỗ khác nhau, rồi nối thành vòng từ (+) về (−).');
    return issues
  }
  const target=dark.find(p=>p.kind==='led');
  const together=parts.filter(p=>p.kind==='led').find(p=>parts.some(t=>t!==p&&t.kind==='led'&&s.node(t.a)===s.node(p.a)&&s.node(t.b)===s.node(p.b)));
  if(together){
    const pair=parts.filter(t=>t.kind==='led'&&s.node(t.a)===s.node(together.a)&&s.node(t.b)===s.node(together.b));
    note('warn','Các LED chung cả hai đầu',pair.map(pins).join(', ')+' đang song song trực tiếp. Chênh lệch điện áp thuận có thể làm dòng chia không đều.','Tách anốt của mỗi đèn sang nhóm riêng. Dùng một điện trở cho từng nhánh trước khi nối lên thanh (+).',pair,pair.map(p=>p.a));return issues;
  }
  if(!s.total||target){
    const hint=repairGap(state,s,target);
    if(hint){
      const change=hint.final&&replug(state,s,target,hint.pair);
      if(change){
        const {p,h,to,key}=change;
        note('gap','Đầu dây '+p.id+' ở '+h+' chưa nối đúng',h+' thuộc '+desc(h)+', hiện không nối với chân linh kiện nào khác. Mạch cần nối tới '+desc(to)+'.','Kéo đầu '+p.id+' từ '+h+' sang '+to+'. Giữ nguyên đầu ở '+p[key==='a'?'b':'a']+'.',[p],[h,to],{move:p.id,key,to});
        return issues;
      }
      const [a,b]=hint.pair,groove=a.slice(1)===b.slice(1)&&['EF','FE'].includes(a[0]+b[0]);
      note('gap',hint.final?'Còn hở giữa '+a+' và '+b:'Mạch chưa khép kín',groove?'Khe giữa ngăn cách '+desc(a)+' và '+desc(b)+'. Cùng số cột nhưng hai nửa không thông nhau.':(target?target.id+' chưa sáng. ':'')+'Chưa có đường dẫn liên tục qua tải. Hãy nối '+desc(a)+' với '+desc(b)+'.','Dùng dây nối '+a+' với '+b+(hint.final?' rồi bật nguồn.':' rồi kiểm tra tiếp các đầu còn hở.'),target?[target]:[],hint.pair,{pair:hint.pair});
    }else{
      const broken=target||load.find(p=>s.read[p.id].u===null)||load[0];
      const needR=target&&!parts.some(p=>p.kind==='res');
      note('gap',needR?'Thiếu điện trở nối tiếp':target?target.id+' chưa sáng':'Mạch đang hở',pins(broken)+' chưa có dòng. '+(needR?'Nối LED thẳng vào nguồn có thể gây quá dòng.':'Đường đi từ (+) qua tải về (−) chưa liên tục.'),
      needR?'Thêm một điện trở '+(state.volts===9?680:330)+' Ω vào nhánh LED.':'Kiểm tra lần lượt '+desc(broken.a)+' và '+desc(broken.b)+'. Đầu nào còn trống cần nối sang phần còn lại của mạch.',[broken],[broken.a,broken.b])
    }
    return issues
  }
  for(const p of parts){
    if(p.kind==='res'&&(s.read[p.id].u===null||(!s.read[p.id].i&&[p.a,p.b].some(h=>!bus[h[0]]&&!parts.some(t=>t!==p&&[t.a,t.b].some(k=>net(k)===net(h))))))){
      note('warn',p.id+' đang rời mạch',pins(p)+' có đầu không nối với nguồn hoặc tải.','Nối cả hai đầu vào mạch cần dùng hoặc bỏ linh kiện thừa.',[p],[p.a,p.b]);break
    }
  }
  const loose=parts.find(p=>p.kind==='wire'&&net(p.a)!==net(p.b)&&[p.a,p.b].some(h=>!bus[h[0]]&&!parts.some(t=>t!==p&&[t.a,t.b].some(k=>net(k)===net(h)))));
  if(loose&&!issues.length){
    const h=[loose.a,loose.b].find(h=>!bus[h[0]]&&!parts.some(t=>t!==loose&&[t.a,t.b].some(k=>net(k)===net(h))));
    note('info','Đầu '+h+' của '+loose.id+' còn trống','Mạch chính có dòng nhưng '+desc(h)+' chưa nối đến linh kiện khác.','Nếu chưa cần nhánh này, bạn có thể gỡ dây. Nếu cần, đưa chân linh kiện vào một lỗ cùng nhóm.',[loose],[h],{remove:loose.id})
  }
  const redundant=parts.find(p=>p.kind==='wire'&&net(p.a)===net(p.b));
  if(redundant)note('info','Dây '+redundant.id+' không cần thiết',redundant.a+' và '+redundant.b+' thuộc cùng '+desc(redundant.a)+'.','Có thể rút dây này, phần còn lại vẫn hoạt động.',[redundant],[redundant.a,redundant.b],{remove:redundant.id});
  if(!issues.length){
    const lights=parts.filter(p=>lit(s,p));
    const led=lights[0],r=parts.filter(p=>p.kind==='res');
    const formula=lights.length===1&&r.length===1&&parts.every(p=>p.kind!=='diode')&&Math.abs(Math.abs(s.read[r[0].id].i)-s.read[led.id].i)<1e-7;
    note('ok',lights.length?'Mạch kín, '+lights.map(p=>p.id).join(', ')+' có dòng':'Mạch kín',formula?'Nguồn '+q(state.volts)+' V trừ '+q(s.read[led.id].u)+' V trên '+led.id+' còn '+q(Math.abs(s.read[r[0].id].u))+' V trên '+r[0].id+'.':('Dòng tổng dự kiến '+q(s.total*1000)+' mA. '+(lights.length?'Chọn từng LED để đọc dòng qua nó.':'Chọn linh kiện để xem điện áp và dòng điện.')),
    formula?q(Math.abs(s.read[r[0].id].u))+' V ÷ '+ohm(r[0].value)+' ≈ '+q(s.read[led.id].i*1000)+' mA.':'Dùng chế độ Đo áp để so sánh hai điểm trên bảng.');
  }
  return issues
}
