# Mạch Lab

Học điện tử và lập trình nhúng bằng tiếng Việt. Bắt đầu với một mạch LED, tập đọc sơ đồ chân rồi ghép STM32 với transistor để điều khiển đèn.

**[Mở Mạch Lab](https://khaivjp.github.io/viet-tri-map/)** · [Bàn thực hành](https://khaivjp.github.io/viet-tri-map/#ban-mach) · [Bài 8–13](https://khaivjp.github.io/viet-tri-map/#bai-moi)

## Bắt đầu

1. Mở **Bàn mạch** và chọn **Bài 1**. Chọn **Nhóm lỗ** để xem những lỗ đã nối với nhau bên trong bảng.
2. Kéo linh kiện từ khay hoặc chọn linh kiện rồi chạm lần lượt các lỗ. Với NPN và STM32, chỉ cần đặt chân đầu tiên. Trên điện thoại, có thể dùng **Chọn lỗ** để nhập tọa độ.
3. Bấm **Kiểm tra** để tìm lỗi, sau đó **Bật nguồn**. Chọn **Dòng điện** hoặc **Đo áp** để xem mạch hoạt động.
4. Ở bài 8–13, bấm **Từng bước** để xem cách đấu dây và lý do của từng kết nối. Dùng **Cắm giúp bước này** nếu đang vướng một bước. Khi đã quen, thử **Tự lắp**.

## Nội dung

| Bài | Thực hành |
| --- | --- |
| 1–7 | Đấu dây, sửa mạch LED, dùng điện trở và công tắc, đo điện áp |
| 8–9 | Xem đồ thị nạp, xả của tụ điện qua điện trở |
| 10 | So sánh dòng ở chân B và chân C khi NPN bật, tắt đèn |
| 11–12 | Cho PA1 nhấp nháy, đọc tín hiệu từ PA0 và xem mã C minh họa |
| 13 | Dùng STM32 điều khiển đèn qua transistor NPN |

Mục **Lộ trình** có 42 bài theo 7 giai đoạn. **Linh kiện** có 9 hình minh họa và bài luyện nhận diện. Tiến độ, ghi chú và mạch gần nhất được lưu theo trình duyệt và địa chỉ web. Nếu đổi thiết bị hoặc chuyển từ bản riêng tư sang GitHub Pages, tiến độ sẽ không tự chuyển theo.

## Giới hạn mô phỏng

Các số đo là giá trị gần đúng cho bài tập. Tụ được đặt lại khi tắt nguồn. Muốn xem quá trình xả, giữ nguồn bật và mở công tắc ở bài 9. NPN mô phỏng đóng cắt phía GND. Bo STM32F103 được rút gọn còn 3V3, GND, PA0 và PA1. Mã C chỉ minh họa vòng lặp điều khiển. Trang web không biên dịch hoặc nạp firmware. Sơ đồ chân trên bàn chỉ áp dụng cho mô hình ảo.

## Chạy trên máy

Trang tĩnh nằm toàn bộ trong `docs/`. GitHub Pages dùng nhánh `main` và thư mục `/docs`. Không cần cài gói hoặc biên dịch trước.

- Chạy `npm test` với Node.js 20 trở lên để kiểm tra đường dẫn, cách nối mạch, chẩn đoán lỗi và 13 bài thực hành.
- Chạy `npm start` với Python 3 hoặc dùng `python -m http.server 4173 --bind 127.0.0.1 --directory docs` trên Windows. Mở [trang cục bộ](http://127.0.0.1:4173/).

## Mã nguồn

- `docs/index.html` chứa lộ trình, bài học và thư viện linh kiện.
- `docs/bench.js`, `docs/bench.css` và `docs/draw.js` xử lý giao diện, hình linh kiện và thao tác với bảng cắm.
- `docs/circuit.js` và `docs/devices.js` tính điện áp, dòng điện và trạng thái linh kiện.
- `docs/missions.js` và `docs/lessons.js` quy định bài tập, hướng dẫn và điều kiện hoàn thành.
- `tests/` chứa các bài kiểm tra tự động.
