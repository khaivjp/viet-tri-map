# Mạch Lab · Tự lập trình robot

**[Mở lộ trình](https://khaivjp.github.io/viet-tri-map/#lo-trinh)** · [Học tuần 1](https://khaivjp.github.io/viet-tri-map/#tuan-1) · [Thử lái xe](https://khaivjp.github.io/viet-tri-map/#thu-xe) · [Bàn mạch](https://khaivjp.github.io/viet-tri-map/#ban-mach) · [Kho điện tử](https://khaivjp.github.io/viet-tri-map/#kien-thuc)

Làm xe hai bánh trên máy tính rồi ghép phần cứng, phần mềm nhúng và điều hướng. Toán cho robot đã học, chỉ áp dụng khi cần. Mỗi dự án dài 8 tuần. Có thể xem trước cả 104 tuần. Học theo mức độ thành thạo, lặp lại buổi chưa đạt trước khi xác nhận tuần kế tiếp.

## 70% thời gian dành cho thực hành

5 buổi × 2 giờ mỗi tuần. Tổng cộng 1.040 giờ, gồm **728 giờ thực hành** và 312 giờ lý thuyết. Thời lượng trên trang được quy đổi theo buổi tự xác nhận.

| Buổi | Học | Làm | Việc cần có |
| --- | ---: | ---: | --- |
| 1 | 60 phút | 60 phút | Dự đoán rồi thử |
| 2 | 60 phút | 60 phút | Viết mã hoặc lắp bản đầu |
| 3 | 30 phút | 90 phút | Bảng đo và đối chiếu |
| 4 | 30 phút | 90 phút | Ca lỗi và cách sửa |
| 5 | 0 phút | 120 phút | Chạy lại, ghi kết quả và bàn giao |

| Tuần | Sản phẩm |
| --- | --- |
| [1–8](https://khaivjp.github.io/viet-tri-map/#tuan-1) | Bộ điều khiển C và bộ kiểm thử |
| [9–16](https://khaivjp.github.io/viet-tri-map/#tuan-9) | Mạch tín hiệu, GPIO và đọc Assembly |
| [17–24](https://khaivjp.github.io/viet-tri-map/#tuan-17) | Thiết bị STM32 ghi cảm biến |
| [25–32](https://khaivjp.github.io/viet-tri-map/#tuan-25) | Xe hai bánh có phản hồi tốc độ, PI/PID và dò vạch |
| [33–40](https://khaivjp.github.io/viet-tri-map/#tuan-33) | Bộ điều khiển FreeRTOS |
| [41–48](https://khaivjp.github.io/viet-tri-map/#tuan-41) | Tay gắp hai khớp mô phỏng bằng C++ |
| [49–56](https://khaivjp.github.io/viet-tri-map/#tuan-49) | Dữ liệu xe với Python, ESP32, MicroPython, MQTT và SQLite |
| [57–64](https://khaivjp.github.io/viet-tri-map/#tuan-57) | Hai nút CAN mô phỏng và thiết kế bo |
| [65–72](https://khaivjp.github.io/viet-tri-map/#tuan-65) | Dịch vụ Embedded Linux |
| [73–80](https://khaivjp.github.io/viet-tri-map/#tuan-73) | Robot ROS 2 trong Gazebo và RViz |
| [81–88](https://khaivjp.github.io/viet-tri-map/#tuan-81) | Bản đồ và điều hướng tự động với SLAM, Nav2 |
| [89–96](https://khaivjp.github.io/viet-tri-map/#tuan-89) | Nhận diện trạm bằng OpenCV và kiểm tra log với Rust |
| [97–104](https://khaivjp.github.io/viet-tri-map/#tuan-97) | Đồ án xe giao hàng, video và hồ sơ kiểm thử |

## Bắt đầu với xe mô phỏng

1. Chỉnh hai tốc độ, dự đoán hướng và bấm **Chạy thử**. Thử đủ dừng, thẳng, trái, phải. Mô hình dùng tốc độ bánh không đổi trong 2 giây, khoảng cách hai bánh 16 cm, không trượt.
2. Viết chương trình C rồi so với [mã mẫu](docs/examples/xe.c). Biên dịch bằng `gcc -std=c11 -Wall -Wextra docs/examples/xe.c -o xe`. Chạy `./xe` hoặc `.\xe.exe` trên Windows, nhập `10 20` để nhận `TRAI`.
3. Đánh dấu các buổi đã thực sự làm, chọn môi trường và ghi lại kết quả. Mỗi tuần có tiêu chí tự nghiệm thu. Tuần đầu có thêm kiểm tra tự động bốn hướng xe.
4. Tải nhật ký dạng văn bản để lưu lại kết quả. Trình duyệt giữ tiến độ theo địa chỉ web trong `machlab.robot.v1`, tách biệt với bài điện tử và bàn mạch cũ. Nhật ký không tự đồng bộ giữa thiết bị.

Các thử nghiệm ngoài trình mô phỏng dùng trình biên dịch, phần mềm máy tính hoặc thiết bị riêng. Nhật ký không tự kiểm chứng mã và phần cứng. Chỉ thử lỗi nguy hiểm như chập, đảo cực hoặc kẹt động cơ trong mô phỏng.

## Bàn thực hành điện tử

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

Mục **Kho 42 bài và ghi chú cũ** giữ 7 giai đoạn điện tử bổ trợ. **Linh kiện** có 9 hình minh họa và bài luyện nhận diện. Tiến độ, ghi chú và mạch gần nhất được lưu theo trình duyệt và địa chỉ web. Nếu đổi thiết bị hoặc chuyển từ bản riêng tư sang GitHub Pages, tiến độ sẽ không tự chuyển theo.

## Giới hạn mô phỏng

Các số đo là giá trị gần đúng cho bài tập. Tụ được đặt lại khi tắt nguồn. Muốn xem quá trình xả, giữ nguồn bật và mở công tắc ở bài 9. NPN mô phỏng đóng cắt phía GND. Bo STM32F103 được rút gọn còn 3V3, GND, PA0 và PA1. Mã C chỉ minh họa vòng lặp điều khiển. Trang web không biên dịch hoặc nạp firmware. Sơ đồ chân trên bàn chỉ áp dụng cho mô hình ảo.

## Chạy trên máy

Trang tĩnh nằm toàn bộ trong `docs/`. GitHub Pages dùng nhánh `main` và thư mục `/docs`. Không cần cài gói hoặc biên dịch trước.

- Chạy `npm test` với Node.js 20 trở lên để kiểm tra 104 tuần, tỷ lệ giờ, tiến độ, 961 cặp tốc độ, đường dẫn, cách nối mạch, chẩn đoán lỗi và 13 bài thực hành.
- Chạy `npm start` với Python 3 hoặc dùng `python -m http.server 4173 --bind 127.0.0.1 --directory docs` trên Windows. Mở [trang cục bộ](http://127.0.0.1:4173/).

## Mã nguồn

- `docs/plan.js` chứa 13 dự án, 104 tuần và phân bổ từng buổi.
- `docs/roadmap.js` và `docs/roadmap.css` hiển thị lộ trình, nhật ký và bài tập theo tuần.
- `docs/track.js` và `docs/drive.js` xử lý điều kiện đạt, lưu tiến độ và mô phỏng hai bánh.
- `docs/index.html` chứa khung trang, kho bài học cũ và thư viện linh kiện.
- `docs/bench.js`, `docs/bench.css` và `docs/draw.js` xử lý giao diện, hình linh kiện và thao tác với bảng cắm.
- `docs/circuit.js` và `docs/devices.js` tính điện áp, dòng điện và trạng thái linh kiện.
- `docs/missions.js` và `docs/lessons.js` quy định bài tập, hướng dẫn và điều kiện hoàn thành.
- `tests/` chứa các bài kiểm tra tự động.
