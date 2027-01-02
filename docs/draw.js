import {advanced,legs,pinsOf} from './devices.js'
import {holesByName as H, holes, nets, net, bus, leds, ohm, lit} from './circuit.js'
export const wireColors={teal:'#18ac82',red:'#ef3c37',blue:'#287ce5',yellow:'#f0a51d',violet:'#8965da',black:'#324359'}
export const W=800,HH=608;
export function defs(){return `<defs>
  <linearGradient id="wb-shell" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset=".6" stop-color="#f0eee9"/><stop offset="1" stop-color="#e4e2dc"/></linearGradient>
  <linearGradient id="wb-trench" x2="0" y2="1"><stop stop-color="#9fa09f"/><stop offset=".22" stop-color="#d6d6d1"/><stop offset=".86" stop-color="#e6e5df"/><stop offset="1" stop-color="#fffffe"/></linearGradient>
  <linearGradient id="wb-r" x2="0" y2="1"><stop stop-color="#997053"/><stop offset=".28" stop-color="#fff0be"/><stop offset=".6" stop-color="#e7c396"/><stop offset="1" stop-color="#986d42"/></linearGradient>
  <linearGradient id="wb-pin" x2="0" y2="1"><stop stop-color="#6e7477"/><stop offset=".35" stop-color="#f4f7f8"/><stop offset="1" stop-color="#818c93"/></linearGradient>
  <linearGradient id="wb-dark" x2="0" y2="1"><stop stop-color="#131d29"/><stop offset=".3" stop-color="#576471"/><stop offset=".65" stop-color="#202937"/><stop offset="1" stop-color="#101923"/></linearGradient>
  <radialGradient id="wb-gloss" cx=".32" cy=".21" r=".85"><stop stop-color="white" stop-opacity=".93"/><stop offset=".34" stop-color="white" stop-opacity=".21"/><stop offset=".65" stop-color="#210914" stop-opacity=".08"/><stop offset=".95" stop-color="#290711" stop-opacity=".58"/></radialGradient>
  <radialGradient id="wb-light"><stop stop-color="white" stop-opacity=".95"/><stop offset=".39" stop-color="white" stop-opacity=".32"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
  <filter id="wb-shadow" x="-40%" y="-50%" width="180%" height="240%"><feDropShadow dx="0" dy="4" stdDeviation="3.2" flood-opacity=".29"/></filter>
  ${Object.entries(leds).map(([key,[,,c]])=>`<radialGradient id="wb-glow-${key}"><stop stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity=".66"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
  <g id="wb-hole"><rect x="-9" y="-8" width="18" height="18" rx="3.5" fill="#fff"/><rect x="-9" y="-9" width="18" height="18" rx="3.5" fill="#bbbdb9"/><path d="M-9 -9H9L5 -4H-5Z" fill="#939894"/><path d="M-9 8H9L5 4H-5Z" fill="#d5d5cd"/><rect width="10.5" height="10.5" x="-5.25" y="-5.25" rx="2" fill="#3d4446"/><path d="M-3 3H3" stroke="#917b52" stroke-width="1.6"/></g>
</defs>`}
const colorBands=['#141b21','#794028','#be2623','#eb7024','#ecc12c','#1c884b','#2765b0','#8048ad','#72737a','#f7f5ec']
export function resistor(r){
 const str=String(r),digits=(str+'00').slice(0,2)
 const colors=[colorBands[digits[0]],colorBands[digits[1]],r<10?'#c09a3e':colorBands[str.length-2],'#c49733'];
 const bands=/[1-9]/.test(str.slice(2))?'':colors.map((fill,j)=>`<rect x="${[-37,-20,-3,27][j]}" y="-15" width="8" height="30" fill="${fill}"/>`).join('')
 return `<path d="M-48 0Q-48 -17 -37 -17H-29L-21 -14H21L29 -17H37Q48 -17 48 0T37 17H29L21 14H-21L-29 17H-37Q-48 17 -48 0" fill="url(#wb-r)" stroke="#865a39"/>${bands}<path d="M-41 -9H41" stroke-width="4" stroke="white" opacity=".29" stroke-linecap="round"/>`
}
export function bulb(color,amount=0){
 const c=leds[color][2];
 return `<g>${amount?`<circle r="69" cy="-15" fill="url(#wb-glow-${color})" opacity="${.3+.7*amount}"/>`:''}
 <path d="M-12 0V-22L-6 -14M12 0V-24H5V-20" stroke="#616268" stroke-width="5" fill="none"/>
 <path d="M-22 0V-17a22 22 0 0 1 44 0V0Z" fill="${c}" fill-opacity=".88" stroke="${c}" stroke-width="2"/>
 <path d="M-22 0V-17a22 22 0 0 1 44 0V0Z" fill="url(#wb-gloss)" opacity="${1-.83*amount}"/>
 <rect x="-25" y="-4" width="50" height="9" rx="3" fill="${c}"/><rect x="-25" y="-4" width="50" height="9" rx="3" fill="url(#wb-gloss)" opacity=".48"/>
 <path d="M-15 -16 Q-15 -28 -7 -30" stroke="#fff" stroke-opacity=".83" stroke-linecap="round" stroke-width="4" fill="none"/>
 ${amount?`<circle r="26" cy="-16" fill="url(#wb-light)" opacity="${Math.sqrt(amount)}"/>`:''}</g>`
}
const diode='<rect x="-29" y="-13" width="58" height="26" rx="5" fill="url(#wb-dark)"/><rect x="13" y="-13" width="8" height="26" fill="url(#wb-pin)"/>'
function sw(closed){
 return `<rect x="-39" y="-22" width="78" height="44" rx="8" fill="#212c36" stroke="#6a7881" stroke-width="2"/><rect x="-31" y="-14" width="62" height="28" rx="7" fill="${closed?'#19b584':'#131c25'}"/><rect x="${closed?2:-30}" y="-13" width="28" height="26" rx="4" fill="url(#wb-shell)"/><path d="M${closed?10:-22} -8v16m6 -16v16m6 -16v16" stroke="#a4aaae" stroke-width="2"/>`
}
export const toolNames={wire:'Dây nối',res:'Điện trở',led:'LED',switch:'Công tắc',diode:'Điốt',cap:'Tụ điện',npn:'NPN',mcu:'STM32',meter:'Đo áp'}
export function toolIcon(kind,color='red',value=330){
 if(['npn','cap','mcu'].includes(kind)){
  const chip=kind==='mcu'
  return `<svg viewBox="${chip?'-17 -77 256 99':'-7 -83 94 102'}" aria-hidden="true">${chip?chipArt(false,false):kind==='npn'?npnArt(false):capArt(1000)}</svg>`
 }
 const art={
  wire:`<path d="M-43 19 C-43 -30 43 -30 43 19" fill="none" stroke="${wireColors[color]||wireColors.teal}" stroke-width="11"/><path d="M-43 8v15M43 8v15" stroke="#2d3a46" stroke-width="15"/><path d="M-43 23v8M43 23v8" stroke="#818c93" stroke-width="6"/>`,
  res:`<path stroke="#819199" stroke-width="6" d="M-65 0H65"/>${resistor(value)}`,
  led:`<g transform="translate(0,9) scale(1.34)"><path stroke="#809099" stroke-width="4" d="M-12 0v20M12 0v15"/>${bulb(leds[color]?color:"red")}</g>`,
  switch:`<g transform="scale(1.2)">${sw(false)}</g>`,
  diode:`<g transform="scale(1.37)"><path stroke="#819199" stroke-width="5" d="M-48 0H48"/>${diode}</g>`,
  meter:'<rect x="-37" y="-36" width="74" height="72" rx="11" fill="#f3ad28"/><rect x="-28" y="-27" width="56" height="25" rx="3" fill="#263943"/><text x="0" y="-8" text-anchor="middle" font-size="19" font-family="monospace" fill="#dcffda">V</text><circle r="15" cy="17" fill="#263943"/><path d="M0 14V6" stroke="white" stroke-width="4"/>'
 }[kind]
 return `<svg viewBox="-70 -45 140 90" aria-hidden="true">${art}</svg>`
}
function textAt(x,y,t,color='#56636a',size=17){
 return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" dominant-baseline="central">${t}</text>`
}
export function board(){
 let s=`<rect x="8" y="11" width="784" height="594" rx="22" fill="#a2a5a3"/><rect x="8" y="3" width="784" height="594" rx="22" fill="url(#wb-shell)" stroke="#fafbfa" stroke-width="3"/>
 <path d="M12 79H788M12 529H788" stroke="#c1c1bc" stroke-width="3"/><path d="M12 82H788M12 532H788" stroke="#fff" stroke-width="3"/>
 <rect x="10" y="283" height="42" width="780" rx="4" fill="url(#wb-trench)"/>
 <path d="M47 22H753" stroke="#dd4940" stroke-width="4" stroke-linecap="round"/><path d="M47 584H753" stroke="#3572c9" stroke-width="4" stroke-linecap="round"/>`
 for(const h of holes){
   if(h.row==='A')s+=textAt(h.x,94,h.c,'#586469',15)+textAt(h.x,514,h.c,'#586469',15)+textAt(h.x,304,h.c,'#757f7e',15);
   if(h.c===1)for(const x of [40,760]){
    if(bus[h.row]){
      const color=h.row==='+'?'#db3a34':'#206cc3';
      s+=`<circle cx="${x}" cy="${h.y}" r="17" fill="${color}" stroke="white" stroke-width="2"/>`+textAt(x,h.y-1,h.row==='+'?'+':'−','white',26)
    }else s+=textAt(x,h.y,h.row)
   }
   s+=`<use href="#wb-hole" x="${h.x}" y="${h.y}"/>`;
 }
 return s;
}
export function strip(group,color='#09aa87',opacity=.24){
 const list=nets[group],a=H[list[0]],b=H[list.at(-1)];
 return `<rect x="${a.x-15}" y="${a.y-15}" width="${b.x-a.x+30}" height="${b.y-a.y+30}" rx="12" fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-opacity=".75" stroke-width="2"/>`
}
export const allStrips=()=>Object.keys(nets).map(k=>strip(k,k==='+'?'#e34944':k==='-'?'#206cc3':k[0]==='A'?'#00a384':'#457ded',.14)).join('')
const pin=(pt,edge,inside,r=9)=>`<circle cx="${pt.x}" cy="${pt.y}" r="${r}" stroke="${edge}" stroke-width="3.5" fill="${inside}"/>`
export function marker(h,color,t='',below=false){
 const pt=H[h],y=pt.y+(below?27:-27);
 return pin(pt,color,'#ffffff77',15)+(t?`<rect x="${pt.x-23}" y="${y-12}" width="46" height="24" rx="8" fill="${color}"/>`+textAt(pt.x,y,t,'#fff',16):'')
}
export function wireShape(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.min(55,Math.hypot(dx,dy)*.18);
 const ax=Math.abs(dx)>Math.abs(dy)?0:(a.x>400?d:-d),ay=ax===0?(a.y>320?d:-d):0;
 return `M${a.x} ${a.y} C${a.x+dx*.24+ax} ${a.y+dy*.24+ay},${a.x+dx*.76+ax} ${a.y+dy*.76+ay},${b.x} ${b.y}`
}
export function hint(a,b,color){
 a=H[a];b=H[b];
 return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="white" stroke-width="10"/><path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="7 11"/>`+marker(a.id,color,a.id,a.y>b.y)+marker(b.id,color,b.id,b.y>=a.y)
}
function peg(pt,wire){
 return `<rect x="${pt.x-10}" y="${pt.y-11}" width="20" height="22" rx="4" fill="#1d2b35" stroke="#64717b" stroke-width="2"/><circle cx="${pt.x}" cy="${pt.y}" r="6.2" fill="${wire||'#cbd3d3'}"/>`
}
export function drawPart(p,{litAmt=0,device=null,selected=false,warning=false,ghost=false,bad=false,showName=true}={}){
 if(advanced(p))return drawDevice(p,device,selected,warning,ghost,bad);
 const a=H[p.a],b=H[p.b];if(!a||!b||a===b)return '';
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 const theta=Math.atan2(dy,dx)*180/Math.PI+(p.kind==='led'&&dx<0?180:0),rotate=`translate(${x} ${y}) rotate(${theta})`;
 const path=p.kind==='wire'?wireShape(a,b):`M${a.x} ${a.y}L${b.x} ${b.y}`;
 const accent=bad?'#be2037':selected||ghost?'#008564':warning?'#db351d':null;
 let s=`<g data-object="${p.id||''}" opacity="${ghost?.68:1}">`;
 if(accent)s+=`<path d="${path}" fill="none" stroke="${accent}" stroke-width="28" opacity=".26" stroke-linecap="round"/>`;
 const color=wireColors[p.color];
 if(p.kind==='wire'){
   s+=peg(a,color)+peg(b,color)+`<path d="${path}" fill="none" stroke="#192530" stroke-opacity=".2" stroke-width="15" transform="translate(1,4)"/><path d="${path}" fill="none" stroke="#172b37" stroke-opacity=".6" stroke-width="13"/><path d="${path}" stroke="${color}" stroke-width="11" stroke-linecap="round" fill="none"/><path d="${path}" stroke="#fff" stroke-width="2.5" stroke-opacity=".42" fill="none" transform="translate(-1,-2)"/>`;
 }else{
   s+=pin(a,'#62686c','#c3cbce',7)+pin(b,'#62686c','#c3cbce',7);
   s+=`<g transform="${rotate}">`;
   const gap=p.kind==='led'?Math.min(16,d/4):0;
   for(const offset of [-d/2,gap])s+=`<rect x="${offset}" y="-3.7" width="${d/2-gap}" height="7.4" fill="url(#wb-pin)" stroke="#858e95" stroke-width="1"/>`;
   const scale=Math.min(1.14,(d-12)/({res:96,led:42,switch:80,diode:58}[p.kind]));
   if(p.kind==='led'){
     s+=`<g transform="scale(${scale})"><path d="M-23 0H-12V-17 M23 0H12V-17" stroke="#85888d" stroke-width="6" fill="none"/><g transform="translate(0,-9)">${bulb(p.color,litAmt)}</g></g>`
   }else s+=`<g transform="scale(${scale} ${Math.max(.72,scale)})" filter="url(#wb-shadow)">${p.kind==='res'?resistor(p.value):p.kind==='diode'?diode:sw(p.closed)}</g>`;
   s+='</g>';
   if(p.kind==='led'||p.kind==='diode'){
      for(const [i,pt] of [a,b].entries()){
        const col=i?'#175aab':'#bf3039',py=pt.y+(pt.y>=545?-19:19);
        s+=`<circle cx="${pt.x}" cy="${py}" r="10.8" fill="${col}" stroke="white" stroke-width="1.5"/>`+textAt(pt.x,py-1,i?'−':'+','white',19)
      }
   }
 }
 if(showName&&p.kind!=='wire'&&!ghost){
   let name=p.id+(p.kind==='res'?' · '+ohm(p.value):p.kind==='switch'?(p.closed?' · Đóng':' · Mở'):'');
   const wide=name.length*9+19,ty=y+(p.kind==='led'?42:-33),tx=Math.max(wide/2+3,Math.min(W-wide/2-3,x+(Math.abs(dy)>Math.abs(dx)?(x>400?-1:1)*(wide/2+24):0)));
   const cy=Math.max(15,Math.min(585,ty));
   s+=`<rect x="${tx-wide/2}" y="${cy-13}" width="${wide}" height="26" rx="7.5" fill="${accent||'#233744'}" stroke="white" stroke-width="1.3"/>`+textAt(tx,cy,name,'#fff',16)
 }
 if(accent)s+=pin(a,accent,'none',14)+pin(b,accent,'none',14);
 return s+`<path d="${path}" stroke="transparent" stroke-width="23" fill="none" pointer-events="stroke"/></g>`
}


// Show a representative path through each conducting branch. Use the actual
// wire geometry in both directions and bridge adjacent pins on the same bus.
export function currentTrace(parts,s){
 const arcs={};
 function edge(a,b,part){
   (arcs[net(a)]??=[]).push({a,b,id:part.id,part})
 }
 for(const p of parts){
   const i=s.read[p.id].i;
   if(i===null){edge(p.a,p.b,p);edge(p.b,p.a,p)}
   else if(i>0)edge(p.a,p.b,p);
   else if(i<0)edge(p.b,p.a,p);
 }
 function route(a,b){
   let paths=new Map([[a,[]]]);
   for(const [u,steps] of paths){
     if(u===b)return steps;
     for(const e of arcs[u]||[])if(!paths.has(net(e.b)))paths.set(net(e.b),steps.concat(e));
   }
 }
 const runs=new Set();
 // A discharging capacitor is itself a source for its external return loop.
 for(const d of s.devices||[]){
   if(d.p.kind!=='cap'||d.i>=-1e-7)continue
   const start=H[d.p.a],end=H[d.p.b],out=route(net(d.p.a),net(d.p.b))
   if(!out)continue
   let prev=start
   for(const e of out){
     const a=H[e.a],b=H[e.b]
     runs.add(`M${prev.x} ${prev.y}L${a.x} ${a.y}`)
     runs.add(e.part.kind==='wire'?wireShape(a,b):`M${a.x} ${a.y}L${b.x} ${b.y}`)
     prev=b
   }
   runs.add(`M${prev.x} ${prev.y}L${end.x} ${end.y}`)
 }
 for(const p of parts){
   const i=s.read[p.id].i;
   if(!i)continue;
   const [a,b]=i>0?[p.a,p.b]:[p.b,p.a];
   const start=route('+',net(a)),end=route(net(b),'-');
   if(!start||!end)continue;
   let last={x:40,y:H['+1'].y}
   for(const e of [...start,{a,b,part:p},...end]){
     const u=H[e.a],v=H[e.b];
     runs.add(`M${last.x} ${last.y}L${u.x} ${u.y}`);
     runs.add(e.part.kind==='wire'?wireShape(u,v):`M${u.x} ${u.y}L${v.x} ${v.y}`);
     last=v;
   }
   runs.add(`M${last.x} ${last.y}L40 ${H['-1'].y}`)
 }
 return [...runs].map(d=>`<path d="${d}" stroke="#006d56" stroke-width="10" stroke-opacity=".68" stroke-linecap="round" fill="none"/><path class="wb-pulse" d="${d}" fill="none" stroke-linecap="round" stroke-width="5" stroke="#d1ff7a" stroke-dasharray="4 18"/>`).join('')
}


// These are educational breakout footprints. Each visible pin occupies a real hole.
function npnArt(active){
 return `<path d="M0 0V-10L18 -31M37 0V-34M74 0V-10L56 -31" stroke="#56666d" stroke-width="7" fill="none"/><path d="M0 0V-10L18 -31M37 0V-34M74 0V-10L56 -31" stroke="#bac3c5" stroke-width="4" fill="none"/>
 <g filter="url(#wb-shadow)"><path d="M2 -30V-56Q6 -74 37 -74Q68 -74 72 -56V-30Z" fill="#333a40" stroke="#13191d" stroke-width="2"/>
 <rect x="2" y="-59" width="70" height="33" rx="4" fill="#1b232a"/>
 <path d="M4 -59H70" stroke="#7f898e" stroke-width="2"/>
 <circle cx="13" cy="-44" r="3.8" fill="${active?'#84f6bc':'#78818a'}"/>
 ${textAt(42,-43,'NPN','#f5f7f9',16)}</g>`
}
function chipArt(power,high){
 let pads=''
 for(let i=0;i<16;i++){
   const x=4+14.25*i
   pads+=`<circle cx="${x}" cy="-65" r="4" fill="#e8c677"/><circle cx="${x}" cy="-65" r="2.2" fill="#14365f"/>`
 }
 for(let k=0;k<6;k++)pads+=`<path stroke="#e7ecee" stroke-width="3" d="M${90+k*5} -55v33M83 ${-51+k*5}h40"/>`
 return `<g><path stroke="#655d49" stroke-width="8" d="M0 0v-23M74 0v-23M148 0v-23M222 0v-23"/><path stroke="#e9c36b" stroke-width="5" d="M0 0v-23M74 0v-23M148 0v-23M222 0v-23"/>
 <rect x="-15" y="-73" width="252" height="63" rx="7" fill="#103259" stroke="#0b2c51" stroke-width="3"/>
 <rect x="-15" y="-75" width="252" height="61" rx="7" fill="#15599a" stroke="#388ace" stroke-width="1.5"/>
 <path d="M0 -14V-31H49L58 -40H92 M74 -14V-39L86 -51 M148 -15V-36H115 M222 -15V-25H170L153 -45H111" fill="none" stroke="#2e82c9" stroke-width="2.6"/>${pads}
 <rect x="87" y="-55" width="32" height="33" rx="3" fill="#122235" stroke="#5b626a"/><circle cx="92" cy="-50" r="2.2" fill="#b0bdd2"/>
 ${textAt(35,-41,'STM32','white',18)}
 <rect x="134" y="-49" width="24" height="16" rx="6" fill="#d6dbdc" stroke="#eff2ef"/>
 <circle cx="178" cy="-42" r="6" fill="${power?'#9bffb4':'#192e4e'}"/><circle cx="202" cy="-42" r="6" fill="${high?'#ffbf3d':'#192e4e'}"/>
 <rect x="215" y="-55" width="23" height="29" rx="4" fill="url(#wb-pin)" stroke="#6789ad" stroke-width="2"/><rect x="231" y="-50" width="6" height="19" rx="2" fill="#495460"/></g>`
}
function capArt(v,sign=1){
 const flip=sign<0?'transform="translate(74,0) scale(-1,1)"':''
 return `<path stroke="#7b8a93" stroke-width="5" d="M12 0V-30M62 0V-30"/>
 <path d="M7 -68V-19C7 -7 67 -7 67 -19V-68" fill="#142f49" stroke="#132e41" stroke-width="2"/>
 <path d="M15 -61V-18" stroke="#275375" stroke-width="8"/>
 <path ${flip} d="M51 -62Q59 -62 64 -66V-19L51 -15Z" fill="#d8e5eb"/>
 <path ${flip} d="M53 -51h9m-9 13h9m-9 13h9" stroke="#1c364c" stroke-width="3"/>
 <ellipse cx="37" cy="-68" rx="30" ry="9" fill="#c9d1d1" stroke="#243c4b" stroke-width="3"/><path d="M22 -72l29 8m-29 0 29 -8" stroke="#828b90" stroke-width="1.4"/>
 ${textAt(sign===1?29:45,-45,String(v),'white',14)+textAt(sign===1?29:45,-29,'µF','#c7e0f2',13)}`
}
function drawDevice(p,d,selected,warn,ghost,bad){
 const pts=legs(p).map(h=>H[h])
 if(pts.some(pt=>!pt))return ''
 const a=pts[0],last=pts.at(-1),cap=p.kind==='cap',npn=p.kind==='npn'
 const color=bad||warn?'#bd3326':selected||ghost?'#087e69':'#203848'
 let s=`<g data-object="${p.id||''}" opacity="${ghost?.66:1}">`
 if(cap){
   const x=(a.x+last.x)/2,y=(a.y+last.y)/2,sign=a.x<=last.x?1:-1
   s+=`<path d="M${a.x} ${a.y}L${x-sign*25} ${y}v-18 M${last.x} ${last.y}L${x+sign*25} ${y}v-18" stroke="#7c8b94" stroke-width="6" fill="none"/>
   <g transform="translate(${x-37} ${y})">${capArt(p.value,sign)}</g>`
 }else{
   s+=`<g transform="translate(${a.x} ${a.y})">${npn?npnArt(d?.active):chipArt(d?.powered,d?.high)}</g>`
 }
 for(const [i,pt] of pts.entries()){
   const name=pinsOf(p)[i],width=cap||npn?25:49,cy=pt.y+(pt.y>540?-21:19)
   const tint=cap?(i?'#1a5c9f':'#bd3536'):!npn&&i===0?'#bc3c31':!npn&&i===1?'#1c5ca3':color
   s+=pin(pt,selected||warn||ghost?color:'#394854','#edc56b',selected||warn||ghost?10:7)
   s+=`<rect x="${pt.x-width/2}" y="${cy-10}" width="${width}" height="20" fill="${tint}" stroke="white" rx="5"/>`+textAt(pt.x,cy,name,'#fff',cap?18:14)
 }
 return s+'</g>'
}
