import {data,CENTER,coord} from './common.js';

// The city layer is drawn from the same extract as the router. Standard OSM
// tiles provide extra detail at larger scales and coverage outside the centre.
export function background(map){
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,updateWhenIdle:true,keepBuffer:1,className:'raster'});
  const pane=map.createPane('atlas');
  pane.style.zIndex=215;pane.style.pointerEvents='none';
  const canvas=L.DomUtil.create('canvas','leaflet-zoom-hide',pane);
  let shapes,overview,loading=false,style='local';
  const colors=['#e8ebf0','#e6e4ed','#bde4c8','#9cd8f5'];
  function paint(){
    const z=map.getZoom(),b=map.getBounds(),size=map.getSize();
    const bottom=map.containerPointToLatLng([0,size.y-(innerWidth<=760?document.getElementById('panel').offsetHeight:0)]).lat;
    const local=shapes&&style==='local'&&z>=12&&z<=16&&bottom>21.24&&b.getNorth()<21.405&&b.getWest()>105.29&&b.getEast()<105.513;
    const wide=style==='local'&&!local&&z<=12.75;
    if(wide&&!loading){
      loading=true;
      data('overview').then(rows=>{overview=project(rows);paint()}).catch(()=>{overview=[];tiles.addTo(map)});
    }
    const features=local?shapes:wide?overview:null;
    canvas.hidden=!features?.length;
    if(canvas.hidden){
      if(style==='osm'||(shapes&&!wide)||(wide&&overview))tiles.addTo(map);
      return;
    }
    tiles.remove();
    const margin=120,w=size.x+margin*2,h=size.y+margin*2,ratio=Math.min(devicePixelRatio||1,2);
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.width=w*ratio;canvas.height=h*ratio;
    L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([-margin,-margin]));
    const ctx=canvas.getContext('2d');
    ctx.scale(ratio,ratio);ctx.fillStyle='#f2f3ee';ctx.fillRect(0,0,w,h);
    const mul=2**(z-15),center=map.latLngToContainerPoint(CENTER).add([margin,margin]);
    ctx.translate(center.x,center.y);ctx.scale(mul,mul);
    const limits=[-center.x/mul,-center.y/mul,(w-center.x)/mul,(h-center.y)/mul];
    const groups=Array.from({length:11},()=>new Path2D()),labels=[];
    for(const [k,name,path,x0,y0,x1,y1,txt] of features){
      if(x0>limits[2]||x1<limits[0]||y0>limits[3]||y1<limits[1]||z<15&&k===6)continue;
      groups[k].addPath(path);
      if(name&&txt)labels.push([k,name,txt]);
    }
    for(let k=0;k<4;k++){ctx.fillStyle=colors[k];ctx.fill(groups[k])}
    ctx.lineCap='round';ctx.lineJoin='round';
    function stroke(k,color,width){ctx.lineWidth=width/mul;ctx.strokeStyle=color;ctx.stroke(groups[k])}
    const scale=Math.max(.16,mul**0.56);
    stroke(4,colors[3],118*mul);
    stroke(5,'#b4b8c0',2.6*scale);ctx.setLineDash([4/mul,4/mul]);stroke(5,'#fff',1.2*scale);ctx.setLineDash([]);
    const widths=[1.6,2.6,4,6.1,8.4];
    for(let i=6;i<=10;i++)stroke(i,i===10?'#efc091':'#d9dfe4',widths[i-6]*scale+1.5);
    for(let i=6;i<=10;i++)stroke(i,i===10?'#ffda97':i===9?'#fff9df':'#fff',widths[i-6]*scale);
    ctx.scale(1/mul,1/mul);
    const seen=new Set(),used=[];
    for(const [k,name,[x,y,angle,len]] of labels.reverse()){
      const tx=x*mul,ty=y*mul,label=name.replace(/^Đường /,'Đ. ');
      if((wide&&z<11&&k!==4)||seen.has(name)||k<8&&k!==4||k===8&&z<15||len*mul<label.length*5||tx<limits[0]*mul+140||tx>limits[2]*mul-140||ty<limits[1]*mul+135||ty>limits[3]*mul-135||used.some(([a,b])=>Math.abs(a-tx)<100&&Math.abs(b-ty)<47))continue;
      seen.add(name);used.push([tx,ty]);
      ctx.save();ctx.translate(tx,ty);ctx.rotate(angle);
      ctx.font=k===4?'italic 600 15px Arial':(k>8?'600 12px Arial':'11px Arial');
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=k===4?'#327cae':'#677282';
      ctx.lineWidth=3;ctx.strokeStyle=k===4?'#bde7ff':'#ffffffeb';
      ctx.strokeText(label,0,0);ctx.fillText(label,0,0);ctx.restore();
    }
  }
  const center=map.project(CENTER,15);
  function project(rows){
    return rows.map(row=>{
      const [k,name]=row,path=new Path2D();
      let a=0,b=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,pts=[];
      for(let i=2;i<row.length;i+=2){
        a+=row[i];b+=row[i+1];
        const {x,y}=map.project(coord(a,b),15).subtract(center);
        if(i===2)path.moveTo(x,y);else path.lineTo(x,y);
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
        if(name)pts.push([x,y]);
      }
      if(k<4)path.closePath();
      let txt=null;
      if(pts.length>1){
        const j=Math.floor(pts.length/2),[x,y]=pts[j],p=pts[Math.max(0,j-3)],q=pts[Math.min(pts.length-1,j+3)];
        let angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
        if(Math.abs(angle)>Math.PI/2)angle+=Math.PI;
        txt=[x,y,angle,Math.hypot(x1-x0,y1-y0)];
      }
      return [k,name,path,x0,y0,x1,y1,txt];
    });
  }
  data('city').then(rows=>{shapes=project(rows);paint()}).catch(()=>{shapes=[];tiles.addTo(map)});
  map.on('moveend resize',paint);paint();
  return key=>{style=key;paint()};
}
