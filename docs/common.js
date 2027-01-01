export const CENTER = [21.32274,105.40198], RANGE=50000;
export const coord = (a,b)=>[CENTER[0]+a/1e5,CENTER[1]+b/1e5];
export function distance(a,b){
  const rad=Math.PI/180;
  const y=Math.sin((a[0]-b[0])*rad/2), x=Math.sin((a[1]-b[1])*rad/2);
  return 12742000*Math.asin(Math.min(1,Math.sqrt(y*y+x*x*Math.cos(a[0]*rad)*Math.cos(b[0]*rad))));
}
export function inside(p){ return p?.length===2 && p.every(Number.isFinite) && distance(p,CENTER)<=RANGE; }
export const coords=p=>p.map(n=>n.toFixed(6)).join(', ');
export const units=m=>m<1000?Math.round(m)+' m':(m/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})+' km';
export const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim();
export const originURL='https://www.google.com/maps/';
export const appleURL='https://maps.apple.com/';
export function parsePoint(text){
  let s=text.trim();
  if(/^https?:/i.test(s)){
    try{
      const u=new URL(s);
      if(!/(^|\.)(google\.(com|com\.vn)|maps\.apple\.com)$/.test(u.hostname))return;
      const q=u.searchParams;
      const pin=decodeURIComponent(u.pathname).match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/);
      if(pin)return [+pin[1],+pin[2]];
      // Never silently treat a viewport center (@lat,lng) as a selected place.
      s=['destination','coordinate','ll','daddr','query','q'].map(k=>q.get(k)).find(v=>v&&/^\s*-?\d+\.?\d*\s*,/.test(v))||'';
    }catch{return}
  }
  const m=s.match(/^\s*(-?\d+\.?\d*)[ ,;]+(-?\d+\.?\d*)\s*(?:\(.*\))?$/);
  if(m&&Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180)return [+m[1],+m[2]];
}
export function mapLinks(to,from,mode=1){
  const p=to.join(',');
  if(!from)return [originURL+'search/?api=1&query='+encodeURIComponent(p),appleURL+'?ll='+p+'&q='+encodeURIComponent(p)];
  return [originURL+'dir/?api=1&origin='+from.join(',')+'&destination='+p+'&travelmode='+({1:'two-wheeler',2:'driving',4:'bicycling',8:'walking'})[mode],
    appleURL+'directions?source='+from.join(',')+'&destination='+p+'&mode='+({1:'driving',2:'driving',4:'cycling',8:'walking'})[mode]];
}
export async function data(key){
  const response=await fetch(new URL('data/'+key+'.bin',import.meta.url));
  if(!response.ok)throw Error('Không tải được dữ liệu bản đồ.');
  if(typeof DecompressionStream==='undefined')throw Error('Hãy cập nhật trình duyệt để mở bản đồ.');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
