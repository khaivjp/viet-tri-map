import {CENTER,inside,originURL,appleURL} from './common.js';

// Optional public browser credentials. Keep them in memory, never in shared URLs.
export const config={google:'',apple:''};
const scripts=new Map();
function sdk(id,url){
  if(!scripts.has(id)){
    scripts.set(id,new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src=url;el.async=true;
      el.onload=resolve;el.onerror=()=>{scripts.delete(id);reject(Error('Không tải được dịch vụ bản đồ.'))};
      document.head.append(el);
    }));
  }
  return scripts.get(id);
}
const center={lat:CENTER[0],lng:CENTER[1]};
export const providerLinks=q=>[originURL+'search/?api=1&query='+encodeURIComponent(q+' gần Việt Trì, Phú Thọ'),appleURL+'?ll='+CENTER.join(',')+'&q='+encodeURIComponent(q)];
async function googlePlaces(q,box){
  await sdk('google','https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(config.google)+'&v=weekly&language=vi&region=VN&libraries=places');
  const {Place}=await google.maps.importLibrary('places');
  const m=new google.maps.Map(box,{center,zoom:12,disableDefaultUI:true});
  const {places}=await Place.searchByText({textQuery:q,language:'vi',region:'vn',locationBias:{center,radius:50000},
     fields:['displayName','formattedAddress','location','googleMapsURI','attributions'],maxResultCount:15});
  return places.filter(p=>p.location).map(p=>({name:p.displayName,address:p.formattedAddress,
     p:[p.location.lat(),p.location.lng()],url:p.googleMapsURI,attr:p.attributions,
     focus:()=>{m.setCenter(p.location);m.setZoom(16)}}));
}
let appleReady;
async function applePlaces(q,box){
  await sdk('apple','https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js');
  if(!appleReady){
    mapkit.init({authorizationCallback:done=>done(config.apple),language:'vi'});
    appleReady=true;
  }
  const region=new mapkit.CoordinateRegion(new mapkit.Coordinate(...CENTER),new mapkit.CoordinateSpan(.9,.97));
  const m=new mapkit.Map(box,{region,showsZoomControl:false});
  const api=new mapkit.Search({region,language:'vi'});
  const results=await new Promise((resolve,reject)=>api.search(q,(err,r)=>err?reject(err):resolve(r.places)));
  return results.map(p=>({name:p.name,address:p.formattedAddress,
    p:[p.coordinate.latitude,p.coordinate.longitude],url:p.urls?.[0],
    focus:()=>{m.region=new mapkit.CoordinateRegion(p.coordinate,new mapkit.CoordinateSpan(.012,.012))}}));
}
export async function findNative(key,q,box){
  let timer;
  try{
    const list=await Promise.race([key==='google'?googlePlaces(q,box):applePlaces(q,box),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Hết thời gian kết nối')),14000)})]);
    return list.filter(v=>inside(v.p));
  }finally{clearTimeout(timer)}
}
