# Việt Trì Map

Bản đồ và tìm đường trên điện thoại trong bán kính **50 km** từ tọa độ **21.32274, 105.40198** ở trung tâm Việt Trì. Mốc này dùng để tính khoảng cách, không phải đường địa giới.

## Cách dùng

1. Mở trang trên trình duyệt mới có HTTPS. Lần đầu có tuyến gợi ý từ Trường Đại học Hùng Vương tới Công viên Văn Lang. Chạm **Chỉnh tuyến** để mở bảng trên điện thoại.
2. Chọn ô A, dùng **Vị trí của tôi** hoặc nhập địa chỉ. Chọn ô B bằng tên, tọa độ thập phân hoặc chạm bản đồ. Có thể kéo hai ghim.
3. Chọn phương tiện và **Ngắn nhất** hoặc **Nhanh nhất**, rồi bấm **Tìm đường**. Xem chi tiết từng chặng. Ghim có thể ở ngoài đường xe chạy. Nét đứt chỉ khoảng cách đến đường, không phải chỉ dẫn băng qua nhà hay sông.
4. Nút chia sẻ gửi một ghim tĩnh hoặc hai đầu tuyến. Người mở liên kết ghim có thể chọn GPS của họ làm điểm xuất phát. Liên kết của web đặt tọa độ sau dấu #. Chỉ gửi cho người có quyền xem vị trí.
5. Bấm **50 km** để xem vùng hỗ trợ. Chọn **Lớp bản đồ** để xem OSM chi tiết hoặc mở ảnh vệ tinh Google và Sentinel-2 tại tâm đang xem.

## Google Maps và Apple Maps

- Mặc định tìm trong chỉ mục OSM có sẵn. Nhập từ khóa vào ô A/B để mở trang tìm kiếm Google Maps hoặc Apple Maps. Cũng có thể mở chỉ đường của từng ứng dụng. Các ứng dụng ngoài tự tính đường riêng. Apple dùng chế độ lái xe ô tô khi chọn xe máy.
- Nhận liên kết đầy đủ chứa tọa độ ghim như Google Maps với query hoặc !3d và !4d, Apple Maps với ll, coordinate hoặc destination. Liên kết rút gọn và URL chỉ có tâm camera cần mở trước rồi sao chép tọa độ.
- Để xem kết quả nhà cung cấp trong web, vào **Nguồn dữ liệu và cài đặt** và nhập khóa trình duyệt [Maps JavaScript API và Places API (New)](https://developers.google.com/maps/documentation/javascript/place-search) hoặc [Maps token cho MapKit JS](https://developer.apple.com/documentation/mapkitjs/creating-a-maps-token). Chỉ dùng khóa công khai được hạn chế theo tên miền và API. Không nhập khóa máy chủ, tệp .p8 hay mật khẩu. Khóa chỉ tồn tại trong bộ nhớ thẻ, tải lại để xóa. Tài khoản nhà cung cấp có thể tính phí. Chọn tên nhà cung cấp khi tìm để gọi API, xem kết quả trên bản đồ tương ứng và chọn tọa độ. Kho này không chứa khóa.
- Định vị cần quyền người dùng. Không tự theo dõi hoặc lưu lịch sử GPS. Tính tuyến và tra cứu mặc định chạy trên thiết bị. Lớp trực tuyến gửi vùng xem tới máy chủ bản đồ. Khi dùng nhà cung cấp khác, trình duyệt gửi nội dung tìm kiếm hoặc các điểm đã chọn tới dịch vụ đó.

## Mô hình tính đường

Dijkstra dùng trạng thái cạnh có hướng, tối thiểu hóa mét hoặc giây theo tốc độ giả định từng loại đường. Hai đầu chiếu lên đoạn đường hợp lệ gần nhất trong thành phần liên thông chính, sai số ghim tối đa 600 m. Điểm nằm đúng nút giao có thể đi theo mọi hướng được phép. Hỗ trợ đường một chiều, một số rào chắn, quyền theo phương tiện và cấm rẽ qua một nút trong OSM. Đồ thị trung tâm được ưu tiên khi cận dưới chi phí đi ra ngoài vùng lõi vượt chi phí tuyến đã tìm. Các chuyến xa dùng vùng đệm khoảng 57,5 km để cho phép đi vòng.

Kết quả ngắn nhất trên mạng đường đã trích xuất giữa hai điểm được ghép vào mạng. Có thể thiếu địa chỉ, đường mới, hạn chế theo giờ, quan hệ cấm rẽ phức tạp qua nhiều đoạn, chiều rộng hẻm, rào tạm và thay đổi thực địa. Không có giao thông trực tiếp. Chỉ dẫn rẽ ước lượng theo góc đường. Kiểm tra biển báo và cổng ra vào trước khi di chuyển.

## Chạy và cập nhật

Dùng Node.js 20+, Python 3.12. Chạy `npm test` và `npm start`, mở http://127.0.0.1:4173. Thư mục `docs` là toàn bộ trang tĩnh có thể đưa lên HTTPS, không cần build. Trình duyệt cần hỗ trợ DecompressionStream và Web Worker module. Dữ liệu được đóng gói sẵn.

Để làm mới dữ liệu, tải [vietnam-latest.osm.pbf](https://download.geofabrik.de/asia/vietnam.html) vào thư mục dự án. Dùng nhiều GB bộ nhớ. Chỉ đọc tệp pickle do chính mình tạo. Chạy từ thư mục gốc theo thứ tự dưới đây.

```sh
python3 -m pip install osmium==4.4.0
python3 scripts/extract.py vietnam-latest.osm.pbf region.pkl
python3 scripts/build.py region.pkl
python3 scripts/pack.py
python3 scripts/cartography.py region.pkl
python3 scripts/overview.py region.pkl
npm test
```

Sau đó cập nhật mốc ngày trong phần cài đặt theo `docs/data/meta.json`. Không lưu tệp đầu vào và tệp tạm trong Git.

## Nguồn và giấy phép

Dữ liệu bản đồ, đường và địa điểm trong `docs/data` © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), cung cấp theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Bản trích xuất Việt Nam của Geofabrik ngày 31/12/2026, 21:24 UTC. Các tệp dữ liệu và mã tạo dữ liệu nằm trong kho này. Khi dùng lớp trực tuyến, tuân theo [chính sách ô bản đồ OSM](https://operations.osmfoundation.org/policies/tiles/), thay máy chủ nếu lưu lượng lớn. Leaflet, Manrope và Lucide có giấy phép trong `docs/assets/LICENSES.txt`.
