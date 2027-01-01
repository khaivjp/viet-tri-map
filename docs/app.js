import {CENTER,RANGE,coord,coords,units,distance,inside,clean,parsePoint,mapLinks,data} from './common.js';
import {background} from './cartography.js';
import {config,findNative,providerLinks} from './providers.js';
const $=id=>document.getElementById(id),panel=$('panel'),small=()=>matchMedia('(max-width:760px)').matches;
const icon=name=>'<svg aria-hidden="true" class="ico"><use href="./assets/icons.svg#'+name+'"/></svg>';
const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const set=(id,html)=>$(id).innerHTML=html;
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
function action(id,f){$(id).onclick=f}
let timer;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4500)}
function modal(title,content){$('heading').textContent=title;set('body',content);if(!$('dialog').open)$('dialog').showModal()}
const close=()=>$('dialog').close();
action('close',close);
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
const map=L.map('map',{zoomControl:false,attributionControl:false,minZoom:8,maxZoom:19,zoomSnap:.25,zoomDelta:1,zoomAnimation:false,preferCanvas:true}).setView(CENTER,14);
L.control.scale({imperial:false}).addTo(map);
const layer=background(map),pins=L.layerGroup().addTo(map),lines=L.layerGroup().addTo(map),pois=L.layerGroup().addTo(map);
const ring=L.circle(CENTER,{radius:RANGE,color:'#1566f4',weight:2,dashArray:'6 6',fillOpacity:.03,interactive:false}).addTo(map);
const modes=[[1,'motorbike','Xe máy'],[2,'car-front','Ô tô'],[4,'bike','Xe đạp'],[8,'footprints','Đi bộ']];
const cats=[
 ['utensils','Ăn uống','#ea7923','restaurant fast_food food_court bar pub'],
 ['coffee','Cà phê','#a2673b','cafe coffee'],
 ['fuel','Trạm xăng','#3070db','fuel'],
 ['shopping-bag','Mua sắm','#9660cf','marketplace convenience mall supermarket department_store'],
 ['hospital','Y tế','#d95163','hospital pharmacy doctors clinic dentist'],
 ['banknote','ATM','#029b82','atm bank']
];
const types=[...cats,
 ['trees','Công viên','#179564','park stadium garden'],
 ['landmark','Điểm tham quan','#9760c6','museum attraction artwork place_of_worship'],
 ['graduation-cap','Giáo dục','#3171c5','school college university kindergarten'],
 ['train-front','Nhà ga','#526d93','bus_station station'],
 ['route','Đường phố','#53637e','street'],
 ['house','Khu dân cư','#557a9c','town village suburb city neighbourhood hamlet quarter']
];
const type=t=>types.find(c=>c[3].split(' ').includes(t))||['map-pin','Địa điểm','#4576ca'];
let places=[],popular=[],points=[null,null],mode=1,fast=false,active=1,category=-1,request=0,current=null,example=false,pick=null;
let lastGPS,locating=false,gpsAccuracy,initializing=true,searching=-1;
const ids=['from','to'],blue='#155ef3',red='#ef4d46';
const apple='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1c2638" d="M16.6 1c0 2.6-1.6 4.9-4.4 5.2C11.8 3.8 14 1.2 16.6 1ZM21 16.7c-.6 2-2.7 6.2-5 6.2-1.4 0-2-.8-3.8-.8-1.6 0-2.5.8-3.8.8-2.3 0-5.6-5.1-5.6-10 0-3.8 2.4-6.3 5.6-6.3 1.7 0 2.6 1 3.8 1 1.1 0 2.6-1 4.3-1 1.6 0 3.1.7 4.2 2.1-3.8 2.7-3.1 6.5.3 8Z"/></svg>';
const providerName=i=>i?apple+' Apple Maps':'<b>G</b> Google Maps';
const links=urls=>'<div class="links">'+urls.map((u,i)=>'<a href="'+safe(u)+'" target="_blank" rel="noopener noreferrer">'+providerName(i)+'</a>').join('')+'</div>';
const pinAt=(name,p,kind='place',addr='')=>({name,p,kind,addr});
const pointLabel=v=>v.name||coords(v.p);
const geoPoint=p=>pinAt(coords(p),p);
const row=(v,i,extra='')=>{
  const [ic,label,col]=type(v.kind);
  return '<button class="row" data-i="'+i+'"><i class="badge" style="--fg:'+col+';--bg:'+col+'14">'+icon(ic)+'</i><span><strong>'+safe(v.name)+'</strong><small>'+safe(v.addr||label)+' · '+extra+units(distance(v.p,CENTER))+' từ tâm</small></span></button>';
};
function mobile(compact){
  panel.classList.toggle('compact',compact);
  $('handle').setAttribute('aria-expanded',String(!compact));
  adjust();
}
function adjust(){
  document.body.style.setProperty('--bottom',small()?Math.round(panel.getBoundingClientRect().height)+'px':'0px');
}
new ResizeObserver(adjust).observe(panel);
function pads(){
  if(small())return {paddingTopLeft:[29,92],paddingBottomRight:[62,Math.min(panel.offsetHeight+26,innerHeight-155)],animate:false};
  return {paddingTopLeft:[panel.offsetWidth+80,116],paddingBottomRight:[90,76],animate:false};
}
function fit(){
  if(current)map.fitBounds(L.latLngBounds([points[0].p,...current.line,points[1].p]),{...pads(),maxZoom:16});
  else if(points[1]||points[0])focus((points[1]||points[0]).p);
  else focus(CENTER,14);
}
function focus(p,z=15){
  const {paddingTopLeft:a,paddingBottomRight:b}=pads();
  const pos=map.project(p,z).subtract([(a[0]-b[0])/2,(a[1]-b[1])/2]);
  map.setView(map.unproject(pos,z),z,{animate:false});
}
action('handle',()=>{stopSearch();mobile(!panel.classList.contains('compact'));fit()});
let touchY=0;
$('handle').onpointerdown=e=>{touchY=e.clientY;$('handle').setPointerCapture(e.pointerId)};
$('handle').onpointerup=e=>{if(Math.abs(e.clientY-touchY)>14){mobile(e.clientY>touchY);fit();$('handle').onclick=null;setTimeout(()=>action('handle',()=>{mobile(!panel.classList.contains('compact'));fit()}),250)}};
action('plus',()=>map.zoomIn());action('minus',()=>map.zoomOut());
action('fit',()=>{stopSearch();mobile(small()&&!!current);fit()});
action('range',()=>{stopSearch();mobile(true);map.fitBounds(ring.getBounds(),pads());toast('Bán kính 50 km tính từ trung tâm Việt Trì')});
function options(){
  set('modes',modes.map(([m,i,label])=>'<button data-m="'+m+'" aria-pressed="'+(m===mode)+'">'+icon(i)+label+'</button>').join(''));
  set('criterion',icon(fast?'clock-3':'route')+(fast?'Nhanh nhất':'Ngắn nhất')+icon('chevron-down'));
  set('options','<button data-fast="0" class="'+(fast?'':'active')+'">'+icon('route')+'Ngắn nhất</button><button data-fast="1" class="'+(fast?'active':'')+'">'+icon('clock-3')+'Nhanh nhất</button>');
}
action('modes',e=>{const m=e.target.closest('[data-m]');if(m){mode=+m.dataset.m;options();if(points.every(Boolean))solve(false)}});
action('criterion',()=>$('options').hidden=!$('options').hidden);
action('options',e=>{const b=e.target.closest('[data-fast]');if(b){fast=!!+b.dataset.fast;options();$('options').hidden=true;if(points.every(Boolean))solve(false)}});
let base='local';
action('layers',()=>{
  const c=map.getCenter();
  set('layersBox','<button data-key="local" class="'+(base==='local'?'active':'')+'">'+icon('map')+'Bản đồ Việt Trì</button><button data-key="osm" class="'+(base==='osm'?'active':'')+'">'+icon('layers')+'Chi tiết OSM</button><a href="https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&zoom=16&center='+c.lat+','+c.lng+'" target="_blank" rel="noopener noreferrer">Ảnh vệ tinh Google</a><a href="https://livingatlas.arcgis.com/sentinel2explorer/#mode=dynamic&mainScene=%7CNatural+Color+for+Visualization%7C%7C&mapCenter='+c.lng.toFixed(5)+'%2C'+c.lat.toFixed(5)+'%2C14.000" target="_blank" rel="noopener noreferrer">Ảnh mới Sentinel-2</a>');
  $('layersBox').hidden=!$('layersBox').hidden;
});
action('layersBox',e=>{const b=e.target.closest('[data-key]');if(b){base=b.dataset.key;layer(base)}$('layersBox').hidden=true});
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#criterion,#options'))$('options').hidden=true;
  if(!e.target.closest('#layers,#layersBox'))$('layersBox').hidden=true;
  if(!e.target.closest('#fields,#results')&&searching!==-1)stopSearch();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){stopSearch();$('layersBox').hidden=true;$('options').hidden=true;pick=null}});
function renderPins(){
  pins.clearLayers();
  points.forEach((v,i)=>{
    if(!v)return;
    const marker=L.marker(v.p,{draggable:true,title:pointLabel(v),zIndexOffset:900,icon:L.divIcon({className:'pinIcon',iconSize:[37,42],iconAnchor:[18,41],html:'<div class="balloon" style="--fg:'+(i?red:blue)+'"><span>'+(i?'B':'A')+'</span></div>'})}).addTo(pins);
    marker.on('click',()=>popup(v));marker.on('dragend',()=>{
      const {lat,lng}=marker.getLatLng();if(!inside([lat,lng])){marker.setLatLng(v.p);return outside()}
      choose(i,geoPoint([lat,lng]));
    });
  });
}
function refresh(){
  ids.forEach((id,i)=>$(id).value=points[i]?pointLabel(points[i]):'');
  $('clearTo').style.visibility=points[1]?'visible':'hidden';
  renderPins();landmarks();
}
function reset(){
  current=null;request++;lines.clearLayers();set('details','');$('go').disabled=false;set('go',icon('navigation')+'Tìm đường');
}
function outside(){toast('Vị trí nằm ngoài bán kính 50 km từ trung tâm Việt Trì.')}
function choose(i,v,run=true){
  if(!inside(v.p))return outside();
  initializing=false;example=false;pick=null;map.closePopup();stopSearch();reset();points[i]=v;active=1-i;refresh();
  if(run&&points.every(Boolean))solve(true);
  else{mobile(false);focus(v.p);suggest()}
}
function suggest(){
  if(current)return;
  const list=popular.filter(v=>!points.includes(v)).slice(0,3);
  set('details','<div class="routeHead"><h2>Gợi ý tại Việt Trì</h2></div>'+list.map((v,i)=>row(v,i)).join(''));
  $('details').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>choose(points[1]&&!points[0]?0:1,list[b.dataset.i]));
}
action('clearTo',()=>{initializing=false;example=false;map.closePopup();reset();points[1]=null;refresh();suggest();$('to').focus()});
action('reverse',()=>{example=false;points.reverse();reset();refresh();if(points.every(Boolean))solve(false);else suggest()});
function popup(v){
  if(!inside(v.p))return outside();
  const box=document.createElement('div');
  box.innerHTML='<h3>'+safe(pointLabel(v))+'</h3><div class="sub">'+safe(v.addr||coords(v.p))+'</div><div class="links"><button id="startHere">Đi từ đây</button><button id="endHere" class="primary">Đến đây</button><button class="plain" id="sharePlace" aria-label="Chia sẻ điểm">'+icon('share-2')+'</button></div>'+links(mapLinks(v.p));

  L.popup({maxWidth:280,autoPanPaddingTopLeft:[small()?9:panel.offsetWidth+36,72],autoPanPaddingBottomRight:[12,small()?panel.offsetHeight+17:22]}).setLatLng(v.p).setContent(box).openOn(map);
  action('startHere',()=>choose(0,v));action('endHere',()=>choose(1,v));action('sharePlace',()=>sharePoint(v));
}
map.on('click',e=>{
  const v=geoPoint([e.latlng.lat,e.latlng.lng]);
  if(pick!==null){choose(pick,v);return}
  if(small())mobile(true);popup(v);
});
function landmarks(){
  pois.clearLayers();
  const z=map.getZoom(),bounds=map.getBounds().pad(.05),center=map.getCenter();
  const used=points.filter(Boolean).map(v=>map.latLngToContainerPoint(v.p));
  const group=category===-1?null:cats[category];
  const blocked=current&&!group?current.line.filter((_,i)=>i%5===0).map(p=>map.latLngToContainerPoint(p)):[];
  const pool=places.filter(v=>bounds.contains(v.p)&&(group?type(v.kind)===group:z<12?['city','town'].includes(v.kind):['attraction','park','mall','station','museum','hospital','stadium','university','marketplace','supermarket','town','city'].includes(v.kind)));
  const candidates=group?pool.sort((a,b)=>center.distanceTo(a.p)-center.distanceTo(b.p)):[...popular,...pool];
  let count=0;
  for(const v of candidates){
    if(!bounds.contains(v.p)||v.name.length>46)continue;
    const p=map.latLngToContainerPoint(v.p);
    if(!group&&(p.x<(!small()?panel.offsetWidth+85:41)||p.x>innerWidth-57||p.y<85||p.y>innerHeight-(small()?panel.offsetHeight+48:43)))continue;
    if(blocked.some(u=>Math.abs(u.x-p.x)<49&&u.y-p.y>-14&&u.y-p.y<42))continue;
    if(used.some(u=>Math.abs(u.x-p.x)<(small()?105:146)&&Math.abs(u.y-p.y)<(small()?65:85)))continue;
    if(!group&&z<12&&!['town','city'].includes(v.kind))continue;
    const [ic,,col]=type(v.kind);
    const name=v.name.replace('Bệnh viện Đa khoa tỉnh Phú Thọ','BV Đa khoa Phú Thọ').replace('Trường Đại học','ĐH').replace('Sân Vận Động','SVĐ').replace('Cổng Đền Hùng (nguyên thủy)','Đền Hùng');
    const isCity=['city','town'].includes(v.kind);
    const html=isCity?'<div class="city-label" style="font-size:'+(z<11?14:18)+'px">'+safe(name)+'</div>':'<div class="poi" style="--fg:'+col+'"><i>'+icon(ic)+'</i><b>'+safe(name)+'</b></div>';
    const marker=L.marker(v.p,{title:v.name,icon:L.divIcon({className:'pinIcon',html,iconSize:isCity?[106,28]:[32,32]})}).addTo(pois);
    marker.on('click',()=>{if(pick!==null)choose(pick,v);else{if(small())mobile(true);popup(v)}});
    used.push(p);if(++count>=(group?32:small()?10:23))break;
  }
  return count;
}
map.on('moveend',landmarks);
set('categories',cats.map(([ic,label,col],i)=>'<button data-cat="'+i+'" style="--fg:'+col+'" aria-pressed="false">'+icon(ic)+label+'</button>').join(''));
action('categories',e=>{
  const b=e.target.closest('[data-cat]');if(!b)return;
  category=+b.dataset.cat===category?-1:+b.dataset.cat;
  for(const c of $('categories').children){const on=+c.dataset.cat===category;c.classList.toggle('selected',on);c.setAttribute('aria-pressed',String(on))}
  if(small())mobile(true);
  const n=landmarks();
  if(!n&&category>=0){
    const nearest=places.filter(v=>type(v.kind)===cats[category]).sort((a,b)=>map.getCenter().distanceTo(a.p)-map.getCenter().distanceTo(b.p))[0];
    if(nearest){focus(nearest.p,15);popup(nearest)}else toast('Chưa có địa điểm thuộc nhóm này.');
  }
});
let matches=[];
function stopSearch(){
  if(searching===-1)return;
  searching=-1;panel.classList.remove('searching');document.body.classList.remove('editing');
  $('results').hidden=true;ids.forEach((id,i)=>{$(id).value=points[i]?pointLabel(points[i]):'';$(id).blur()});
}
function search(i,q){
  active=searching=i;pick=null;mobile(false);panel.classList.add('searching');document.body.classList.add('editing');
  const results=$('results');results.hidden=false;
  const input=clean(q),terms=input.split(' '),pin=parsePoint(q);
  if(pin)matches=inside(pin)?[geoPoint(pin)]:[];
  else if(/^https?:/i.test(q))matches=[];
  else if(!input)matches=popular;
  else {
    const seen=new Set();
    matches=places.filter(v=>terms.every(k=>v.text.includes(k))).map(v=>{
      const key=clean(v.name),score=(key===input?80:key.startsWith(input)?45:key.includes(input)?30:0)+
        (['city','town','suburb','university','mall'].includes(v.kind)?5:0)+
        (v.kind==='street'?2:0)-distance(v.p,points[1-i]?.p||CENTER)/3000;
      return {v,score};
    }).sort((a,b)=>b.score-a.score).map(x=>x.v).filter(v=>{
      const id=v.name+'-'+Math.round(v.p[0]*50)+'-'+Math.round(v.p[1]*50);
      if(seen.has(id))return false;seen.add(id);return true;
    }).slice(0,10);
  }
  const provider=q.trim()&&!pin&&!/^https?:/i.test(q)?'<div class="links">'+['google','apple'].map((k,j)=>config[k]?'<button data-source="'+k+'">'+providerName(j)+'</button>':'<a rel="noopener noreferrer" target="_blank" href="'+safe(providerLinks(q)[j])+'">'+providerName(j)+icon('external-link')+'</a>').join('')+'</div>':'';
  results.innerHTML=provider+'<button id="gpsResult" class="row"><i class="badge">'+icon('locate-fixed')+'</i>Vị trí của tôi</button><button class="row" id="pick"><i class="badge">'+icon('map-pin')+'</i>Chọn trên bản đồ</button>'+
    (matches.length?matches.map((v,i)=>row(v,i)).join(''):'<p class="hint">'+(pin?'Ngoài phạm vi 50 km.':/^https?:/i.test(q)?'Liên kết chưa có tọa độ ghim. Hãy mở ứng dụng, sao chép cặp vĩ độ, kinh độ rồi dán vào ô này.':'Không có kết quả trong 50 km. Thử nhập tọa độ hoặc chọn trên bản đồ.')+'</p>')+
    '<p class="hint">Dữ liệu địa phương từ OpenStreetMap. Hỗ trợ tọa độ và liên kết Google Maps, Apple Maps có tọa độ ghim.</p>';
  results.scrollTop=0;
  action('pick',()=>{stopSearch();pick=i;mobile(true);toast(i?'Chạm bản đồ để đặt điểm đến':'Chạm bản đồ để đặt điểm đi')});
  action('gpsResult',()=>{stopSearch();locate(p=>choose(i,p))});
  results.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>choose(i,matches[b.dataset.i]));
  results.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>nativeSearch(i,b.dataset.source,q));
}
ids.forEach((id,i)=>{
  const field=$(id);
  field.onfocus=()=>{field.select();search(i,field.value===points[i]?.name?'':field.value)};
  field.oninput=()=>search(i,field.value);
  field.onkeydown=e=>{if(e.key==='Enter'&&matches[0]&&!e.isComposing){e.preventDefault();choose(i,matches[0])}};
});
async function nativeSearch(i,key,q){
  stopSearch();
  modal(key==='apple'?'Apple Maps':'Google Maps','<div id="sdkMap"></div><div id="nativeList"><p>Đang tìm…</p></div>');
  const list=$('nativeList');
  try{
    const hits=await findNative(key,q,$('sdkMap'));
    if(!list.isConnected)return;
    list.innerHTML=hits.length?'':'<p>Không có kết quả trong 50 km.</p>';
    for(const hit of hits){
      const row=document.createElement('div');
      row.innerHTML='<button class="row"><span><strong>'+safe(hit.name)+'</strong><small>'+safe(hit.address)+'</small></span></button><div class="links"><button>Dùng tọa độ này</button></div>';
      for(const a of hit.attr||[]){const el=document.createElement('small');el.textContent=a.provider||'';row.append(el)}
      row.querySelector('.row').onclick=hit.focus;
      row.querySelector('.links button').onclick=()=>{close();choose(i,geoPoint(hit.p))};
      list.append(row);
    }
    hits[0]?.focus();
  }catch{list.innerHTML='<p>Không truy vấn được dữ liệu. Kiểm tra khóa, tên miền hoặc mở trực tiếp ứng dụng.</p>'+links(providerLinks(q))}
}
action('settings',()=>{
  modal('Bản đồ và nguồn dữ liệu','<p>Mốc trung tâm Việt Trì '+coords(CENTER)+'. Điểm đi và đến nằm trong bán kính 50 km. Dữ liệu OSM ngày 31/12/2026 (UTC) từ <a href="https://download.geofabrik.de/asia/vietnam.html" target="_blank" rel="noopener">Geofabrik</a> theo <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">ODbL</a>.</p><p>Tính đường trên thiết bị. GPS chỉ được đọc khi bạn yêu cầu. Lớp OSM trực tuyến có thể nhận vùng bản đồ đang xem. Chia sẻ gửi một vị trí tĩnh. Thời gian là ước tính, không có dữ liệu tắc đường. Hãy theo biển báo thực tế.</p><h3>Tìm kiếm từ nhà cung cấp</h3><p>Không cần khóa để mở ứng dụng ngoài. Để tìm ngay trên web, nhập khóa trình duyệt đã giới hạn tên miền. Chỉ giữ trong bộ nhớ thẻ này. Truy vấn có thể tính phí theo tài khoản của bạn.</p><label>Google Maps JavaScript + Places (New)<input type="password" id="gkey" autocomplete="off" placeholder="Khóa trình duyệt Google"></label><label>Apple MapKit JS<input id="akey" type="password" autocomplete="off" placeholder="Maps token giới hạn tên miền"></label><button class="primary" id="savekeys">Áp dụng cho thẻ này</button>');
  $('gkey').value=config.google;$('akey').value=config.apple;
  action('savekeys',()=>{
    const g=$('gkey').value.trim(),a=$('akey').value.trim();
    if(/PRIVATE KEY|BEGIN|\s/.test(g+a)){toast('Chỉ dùng khóa trình duyệt hoặc Maps token.');return}
    if(window.google&&g!==config.google||window.mapkit&&a!==config.apple){$('heading').textContent='Tải lại trang để đổi khóa đã dùng';return}
    config.google=g;config.apple=a;close();set('body','');toast('Đã cập nhật nguồn tìm kiếm cho thẻ này.');
  });
});
function locate(fn){
  if(locating)return;
  if(!isSecureContext||!navigator.geolocation){toast('Cần mở trang qua HTTPS và bật định vị trên trình duyệt.');return}
  locating=true;toast('Đang xác định vị trí…');$('gps').classList.add('selected');
  const done=()=>{locating=false;$('gps').classList.remove('selected');$('toast').hidden=true};
  navigator.geolocation.getCurrentPosition(({coords:c})=>{
    done();lastGPS=pinAt('Vị trí của tôi',[c.latitude,c.longitude]);
    lastGPS.accuracy=Math.round(c.accuracy);
    if(inside(lastGPS.p)){
      gpsAccuracy?.remove();gpsAccuracy=L.circle(lastGPS.p,{radius:c.accuracy,color:'#1868f9',weight:1,fillOpacity:.1,interactive:false}).addTo(map);
      if(c.accuracy>100)toast('GPS có sai số khoảng '+units(c.accuracy)+'. Có thể kéo ghim để chỉnh.');
    }
    fn(lastGPS);
  },err=>{done();toast(err.code===1?'Chưa được phép định vị. Cho phép vị trí trong trình duyệt hoặc chọn điểm trên bản đồ.':'Không lấy được GPS. Thử lại ở nơi thoáng hoặc chọn trên bản đồ.')},{enableHighAccuracy:true,timeout:14500,maximumAge:0});
}
for(const id of ['gps','useGPS'])action(id,()=>{stopSearch();locate(v=>choose(0,v))});
function shareURL(p){
  const url=new URL(location.href);url.search='';url.hash='pin='+p.map(x=>x.toFixed(6)).join(',');return url.href;
}
async function send(url,title){
  try{
    if(navigator.share){await navigator.share({title,url});return}
    await navigator.clipboard.writeText(url);toast('Đã sao chép liên kết');
  }catch(e){
    if(e.name==='AbortError')return;
    modal('Sao chép liên kết','<input readonly id="manualLink" aria-label="Liên kết" value="'+safe(url)+'">');$('manualLink').select();
  }
}
function sharePoint(v){
  const urls=mapLinks(v.p);
  modal('Chia sẻ vị trí','<p>'+safe(v.name)+'<br>'+coords(v.p)+(v.accuracy?' · Sai số GPS khoảng '+units(v.accuracy):'')+'</p><p>Vị trí tĩnh. Người nhận có thể mở bằng Google Maps hoặc Apple Maps mà không cần vào web này.</p><button class="row" id="sendG">'+icon('share-2')+'Chia sẻ qua Google Maps</button><button class="row" id="sendA">'+icon('share-2')+'Chia sẻ qua Apple Maps</button>'+(inside(v.p)?'<button class="row" id="sendVT">'+icon('link')+'Liên kết Việt Trì Map</button>':'')+'<button class="row" id="copyCoords">'+icon('copy')+'Sao chép tọa độ</button>');
  action('sendG',()=>send(urls[0],v.name));action('sendA',()=>send(urls[1],v.name));if($('sendVT'))action('sendVT',()=>send(shareURL(v.p),v.name));
  action('copyCoords',async()=>{try{await navigator.clipboard.writeText(coords(v.p));$('copyCoords').textContent='Đã sao chép'}catch{modal('Tọa độ','<input readonly id="manualLink" value="'+coords(v.p)+'">');$('manualLink').select()}});
}
action('share',()=>{
  modal('Chia sẻ','<button class="row" id="shareGPS">'+icon('locate-fixed')+'Vị trí hiện tại của tôi</button>'+points.map((v,i)=>v?'<button class="row" id="share'+i+'">'+icon('map-pin')+safe((i?'B · ':'A · ')+v.name)+'</button>':'').join('')+(current?'<button class="row" id="shareRoute">'+icon('route')+'Chia sẻ cả hai điểm</button>':''));
  action('shareGPS',()=>{close();locate(sharePoint)});
  points.forEach((v,i)=>{if(v)action('share'+i,()=>sharePoint(v))});
  if(current)action('shareRoute',()=>{const u=new URL(location.href);u.search='';u.hash=new URLSearchParams({from:points[0].p.join(','),to:points[1].p.join(','),mode,fast:+fast});send(u.href,'Tuyến đường Việt Trì')});
});
function travel(seconds){
  const min=Math.max(1,Math.round(seconds/60));
  return (min>59?Math.floor(min/60)+' giờ ':'')+(min%60?min%60+' phút':'');
}
function display(route,collapse){
  current=route;
  const stroke=(color,weight,opacity=1)=>L.polyline(route.line,{color,weight,opacity,lineJoin:'round',lineCap:'round',interactive:false}).addTo(lines);
  stroke('#26395a',13,.18);stroke('#ffffff',10);stroke('#0841cc',7);stroke('#2470ff',4.5);
  points.forEach((v,i)=>{if(route.gaps[i]>5)L.polyline([v.p,route.line.at(i?-1:0)],{color:'#526686',weight:3,dashArray:'2 6',interactive:false}).addTo(lines)});
  const longest=route.steps.filter(step=>!step.name.startsWith('Đường chưa')).sort((a,b)=>b.len-a.len)[0];
  const walk=route.gaps.map((v,i)=>v>15?(i?'B':'A')+' cách đường '+units(v):'').filter(Boolean);
  set('details','<div class="routeHead"><h2>'+(example?'Tuyến gợi ý':'Lộ trình của bạn')+'</h2><button id="newRoute">Tạo tuyến mới</button></div>'+
    '<div class="routeInfo"><div class="compactTitle">'+safe((example?'Gợi ý · ':'')+points.map(v=>v.name.replace('Trường Đại học','ĐH')).join(' – '))+'</div><div class="stat"><strong>'+travel(route.duration)+'</strong><span>·</span>'+units(route.length)+'</div><p class="sub">'+safe(longest?'Qua '+longest.name:'Thời gian ước tính')+'</p></div>'+
    '<button id="showSteps" class="steps" aria-expanded="false">'+icon('list')+'Chi tiết đường đi'+icon('chevron-down')+'</button><div id="turns" class="turns" hidden></div>'+
    (walk.length?'<div class="sub">'+walk.join(' · ')+'</div>':'')+links(mapLinks(points[1].p,points[0].p,mode))+
    '<div class="sub">Ứng dụng ngoài tự tính lại tuyến.'+(mode===1?' Apple dùng chế độ ô tô.':'')+'</div>');
  $('details').scrollTop=0;
  action('newRoute',()=>{example=false;reset();points=[null,null];refresh();mobile(false);suggest();$('from').focus()});
  action('showSteps',()=>{
    const el=$('turns');el.hidden=!el.hidden;
    $('showSteps').setAttribute('aria-expanded',String(!el.hidden));
    if(el.hidden)return;
    el.innerHTML=route.steps.map((step,i)=>{
      const side=i&&Math.abs(step.turn)>28?(step.turn>0?'right':'left'):'';
      const dir=!i?'Xuất phát':Math.abs(step.turn)>150?'Quay đầu':side==='left'?'Rẽ trái':side?'Rẽ phải':'Đi tiếp';
      return '<button data-step="'+step.index+'">'+icon(side?'corner-up-'+side:'move-up')+'<span>'+dir+' · '+safe(step.name)+'</span><small>'+units(step.len)+'</small></button>';
    }).join('')+'<div class="row">'+icon('flag')+'Đến gần điểm B</div><p class="hint">Chỉ dẫn ước tính theo hình dạng đường. Đoạn nét đứt là khoảng cách tới ghim, không tính vào lộ trình.</p>';
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const p=route.line[b.dataset.step];focus(p,16);L.popup({autoPan:false}).setLatLng(p).setContent(safe(b.querySelector('span').textContent)).openOn(map)});
  });
  $('details').querySelector('.routeInfo').onclick=()=>{mobile(false);fit()};
  mobile(collapse&&small());fit();landmarks();
}
const worker=new Worker('./worker.js',{type:'module'});
let collapseRoute=false;
function solve(collapse){
  if(!points[1]){$('to').focus();return}
  if(!points[0]){locate(v=>choose(0,v));return}
  map.closePopup();stopSearch();reset();collapseRoute=collapse;
  $('go').disabled=true;set('go',icon('route')+'Đang tính…');
  worker.postMessage({id:request,args:[points[0].p,points[1].p,mode,fast]});
}
worker.onmessage=({data:r})=>{
  if(r.id!==request)return;
  $('go').disabled=false;set('go',icon('navigation')+'Tìm đường');
  if(r.error){mobile(false);set('details','<p class="hint">'+safe(r.error)+'</p>'+links(mapLinks(points[1].p,points[0].p,mode)));return}
  display(r.result,collapseRoute);
};
worker.onerror=()=>{reset();toast('Không tải được công cụ tính đường. Hãy tải lại trang.')};
action('go',()=>solve(true));
function openHash(){
  const args=new URLSearchParams(location.hash.slice(1));
  if(!args.has('pin')&&!args.has('from'))return false;
  const a=parsePoint(args.get('from')||''),b=parsePoint(args.get('to')||args.get('pin')||'');
  if(!inside(b)||args.has('from')&&!inside(a)){outside();return false}
  stopSearch();reset();example=false;points=[a?geoPoint(a):null,geoPoint(b)];
  mode=modes.some(m=>m[0]===+args.get('mode'))?+args.get('mode'):1;fast=args.get('fast')==='1';
  options();refresh();if(a)solve(true);else{mobile(false);focus(b);toast('Điểm đến được chia sẻ. Chọn vị trí của bạn để tìm đường.')}
  return true;
}
window.addEventListener('hashchange',openHash);
options();adjust();focus(CENTER,14);
data('places').then(rows=>{
  places=rows.map(([name,kind,y,x,addr,alias])=>({...pinAt(name,coord(y,x),kind,addr),text:clean(name+' '+addr+' '+alias+(name==='Trường Đại học Hùng Vương'?' HVU DH Hung Vuong':''))})).filter(v=>inside(v.p));
  popular=['Trường Đại học Hùng Vương','Công viên Văn Lang','Vincom Plaza Việt Trì','Cổng Đền Hùng (nguyên thủy)','Bệnh viện Đa khoa tỉnh Phú Thọ','GO! Việt Trì','Chợ Minh Phương','Sân Vận Động Bảo Đà','Ga Việt Trì','Bảo tàng Hùng Vương','Công viên Tiên Dung','Bệnh viện Sản Nhi tỉnh Phú Thọ','Nông Trang','Lâm Thao'].map(n=>places.find(p=>p.name===n)).filter(Boolean);
  if(initializing&&!openHash()&&searching===-1&&popular.length>=2){
    points=popular.slice(0,2);example=true;refresh();solve(small());
  }else landmarks();
  initializing=false;
}).catch(()=>{suggest();toast('Không tải được địa danh. Bạn vẫn có thể ghim trực tiếp trên bản đồ.')});
