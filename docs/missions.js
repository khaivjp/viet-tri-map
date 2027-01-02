import {practices} from "./lessons.js"
import {make,R,LED,SW,wire as w,lit,solve,unsafe,net} from './circuit.js'
const example=()=>[w('+4','A4','red'),R('C4','C10'),LED('H10','H14'),w('J14','-14','blue')];
const bridge=()=>w('E10','F10');
const shining=(b,v)=>b.parts.some(p=>lit(v,p));
const complete=(b,v)=>shining(b,v)&&b.parts.some(p=>p.kind==='res'&&v.read[p.id].power>0);
export const tasks=[
{title:'Nối qua khe giữa',name:'Bài 1',intro:'Nối E10 với F10 để khép mạch, rồi bật nguồn cho đèn sáng.',setup:()=>make(example()),test:complete,
 steps:['Tìm hai lỗ E10 và F10 ở hai bên khe ngang. Hàng chữ ở mép và số cột giúp xác định địa chỉ.','Chọn Dây nối. Chạm E10 rồi F10 hoặc kéo dây từ E10 đến F10.','Bật nguồn. Dòng đi qua điện trở và LED rồi về thanh âm.']},
{title:'Sửa LED ngược cực',name:'Bài 2',intro:'Đèn không sáng dù mạch đã kín. Tìm chân dương của LED và sửa chiều.',setup:()=>{const a=example();a[2]=LED('H14','H10');return make([...a,bridge()])},test:complete,
 steps:['Lần theo dây đỏ từ thanh (+) tới R1, rồi qua dây ở cột 10.','Dấu (+) trên đèn phải ở phía có điện thế cao hơn.','Chọn thân LED rồi bấm Đảo cực. Kiểm tra và bật nguồn.']},
{title:'Tìm dây nối tắt',name:'Bài 3',intro:'Tìm và rút dây khiến dòng điện đi vòng qua điện trở.',setup:()=>make([...example(),bridge(),w('D4','D10','violet')]),test:complete,
 steps:['Bật Nhóm lỗ. Hai chân điện trở đang ở nhóm trên của cột 4 và 10.','Có một dây nối trực tiếp hai nhóm đó. Vì dòng điện có thể đi qua dây dẫn nên điện trở không còn hạn dòng.','Chọn dây tím và bấm Gỡ. Kiểm tra lại trước khi bật nguồn.']},
{title:'Chọn đúng điện trở',name:'Bài 4',intro:'Giữ nguồn 3,3 V và chỉnh điện trở để LED đỏ nhận từ 8 đến 10 mA.',setup:()=>{let p=example();p[1].value=47;return make([...p,bridge()],3.3)},test:(b,v)=>b.volts===3.3&&b.parts.some(p=>p.kind==='led'&&p.color==='red'&&v.read[p.id].i>=.008&&v.read[p.id].i<=.01),
 steps:['LED đỏ dùng khoảng 2 V. Điện trở còn khoảng 1,3 V.','Cho dòng mục tiêu 9 mA, lấy 1,3 V chia 0,009 A để ước lượng số ôm cần dùng.','Chọn thân R1, thử giá trị gần 144 Ω rồi đọc lại số mA.']},
{title:'Điều khiển bằng công tắc',name:'Bài 5',intro:'Dùng công tắc để bật và tắt LED. Hãy thử cả hai trạng thái khi có nguồn.',setup:()=>make([...example(),SW('E10','F10')]),test:(b,v)=>{
  if(!complete(b,v))return false;
  return b.parts.some(p=>p.kind==='switch'&&p.closed&&!shining(b,solve({...b,parts:b.parts.map(t=>t===p?{...t,closed:false}:t)})))
},steps:['Trong bài này, công tắc S1 thay cho dây qua khe giữa.','Bật nguồn khi S1 còn mở. Dòng bằng 0 vì hai tiếp điểm tách nhau.','Chạm S1 để đóng. Chạm thêm lần nữa để mở. Kết thúc với đèn sáng.']},
{title:'Hai nhánh song song',name:'Bài 6',intro:'Thêm hai dây còn thiếu để cả hai đèn cùng sáng. Mỗi đèn cần một điện trở riêng.',setup:()=>make([
 w('+2','A2','red'),R('C2','C7'),w('E7','F7'),LED('H7','H3'),w('J3','-3','blue'),
 R('C12','C17',470),w('E17','F17','yellow'),LED('H17','H13','green')]),
 test:(b,v)=>{
  const lights=b.parts.filter(p=>lit(v,p)),rs=b.parts.filter(p=>p.kind==='res'&&v.read[p.id].power>0);
  if(lights.length!==2||rs.length<2)return false;
  const left=rs.map(r=>{const z=solve({...b,parts:b.parts.filter(p=>p!==r)});return lights.filter(p=>lit(z,p)).map(p=>p.id)});
  return lights.every(p=>left.some(ids=>ids.length===1&&ids[0]===p.id))
 },steps:['Quan sát nhánh trái. Theo dây đỏ đến điện trở. Đi tiếp qua LED và dây xanh về thanh âm.','Ở nhánh phải, nối +12 tới A12 để cấp điện cho R2.','Nối J13 tới −13. Bật nguồn, chọn từng đèn và so sánh dòng hai nhánh.']},
{title:'Tự lắp từ đầu',name:'Bài 7',intro:'Từ bàn trống, lắp mạch 5 V có LED đỏ và điện trở. Mục tiêu 8–10 mA.',setup:()=>make(),test:(b,v)=>b.volts===5&&complete(b,v)&&b.parts.some(p=>p.kind==='led'&&p.color==='red'&&v.read[p.id].i>=.008&&v.read[p.id].i<=.01),
 steps:['Cắm điện trở 330 Ω vào C4 và C10. Đặt LED đỏ từ H10 (+) đến H14 (−).','Nối thanh (+) ở +4 vào A4. Nối E10 với F10 để đi qua khe.','Nối J14 vào −14. Kiểm tra, bật nguồn và so sánh với 9,1 mA. Các cách đi dây khác cũng được chấp nhận.']},
{title:'Thử tự do',name:'Bàn trống',intro:'Tự thiết kế mạch một chiều. Chạm hai lỗ để nối dây hoặc đặt linh kiện, rồi kiểm tra.',setup:()=>make(),steps:['Dải đỏ (+) ở trên, dải xanh (−) ở dưới đã nối với nguồn mô phỏng.','Dùng các nhóm lỗ ở giữa để lắp linh kiện. Chạm Đo áp rồi chọn hai điểm để so sánh điện áp.','Mở danh sách bài thực hành nếu muốn thử một mạch có sẵn.']},
{title:'Chia đôi điện áp',name:'Mạch mẫu',intro:'Dùng Đo áp. Chạm D9 rồi thanh âm để kiểm tra điện áp giữa hai điện trở 1 kΩ.',setup:()=>make([w('+3','A3','red'),R('C3','C9',1000),R('B9','B16',1000),w('E16','-16','blue')]),steps:['Bật nguồn 5 V. Chọn Đo áp rồi chạm D9 và −9.','Hai điện trở bằng nhau nên số đo là 2,5 V. Đảo vị trí hai que sẽ đổi dấu số đo.','Tắt nguồn rồi tăng giá trị R2. Đo lại để thấy điện áp điểm giữa tăng lên.']},
{title:'Tìm chỗ chập nguồn',name:'Sửa lỗi',intro:'Tìm đường dây nối trực tiếp hai cực. Rút đường chập để khôi phục mạch LED.',setup:()=>make([...example(),bridge(),w('+17','D17','red'),w('B17','-17','yellow')]),steps:['Kiểm tra mạch trước khi bật nguồn. Đường chập sẽ được đánh dấu.','B17 và D17 thuộc cùng dải kim loại, nên hai dây ở cột 17 nối (+) thẳng về (−).','Gỡ hai dây ở cột 17 và kiểm tra lại.']},
{title:'Mạch LED hoàn chỉnh',name:'Mạch mẫu',intro:'Bật nguồn, đo hai đầu R1 rồi đo LED1. Tổng hai số đo xấp xỉ điện áp nguồn.',setup:()=>make([...example(),bridge()]),steps:['Chọn Đo áp, chạm C4 rồi C10.','Đo tiếp từ H10 đến H14.','Cộng hai số đo để so sánh với điện áp nguồn 5 V.']}
];
export const freeIndex=7;tasks.push(...practices);export const count=tasks.filter(t=>t.test).length;
