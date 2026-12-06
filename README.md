# FocusKid – Làm chủ thời gian, học tốt mỗi ngày

Ứng dụng (PWA, cài được trên điện thoại) giúp học sinh **tiểu học, THCS, THPT** kiểm soát thời gian dùng thiết bị điện tử
và xây dựng thói quen quản lý thời gian học tập, giải trí, nghỉ ngơi.

## Vì sao có FocusKid
Khảo sát 600 học sinh THCS tại một địa phương: 85% thừa nhận dùng điện thoại, máy tính bảng ngoài giờ học làm giảm tập trung
và ảnh hưởng giấc ngủ; chỉ 22% duy trì được thời gian biểu khoa học; 54% thấy lập kế hoạch bằng sổ tay dễ bỏ cuộc;
76% hào hứng với công cụ trực quan, có nhắc nhở và theo dõi tiến độ hằng tuần.

## Chức năng
| Phần | Nội dung |
|---|---|
| Hôm nay | Vòng tiến độ phiên tập trung, chuỗi ngày đạt, ngân sách giải trí, hoạt động đang/tiếp theo, giờ cất máy, lời nhắn bố mẹ, mẹo theo cấp học, tự đánh giá tối qua |
| Tập trung | Hẹn giờ kiểu Pomodoro theo cấp (15/25/40 phút), nghỉ giữa phiên, chuông + rung + thông báo, giữ màn hình sáng, **đếm số lần rời app** trong phiên |
| Lịch | Thời gian biểu tuần có màu theo loại hoạt động, lịch mẫu theo cấp, **Cú Focus (AI) lập lịch**, áp dụng 1 ngày cho cả tuần, **xuất tệp .ics có báo thức vào Lịch Google/iPhone**, nhắc nhở trong app |
| Thiết bị | Giới hạn phút giải trí mỗi ngày, ghi nhanh +5/+15/+30/+60, nhập tổng phút từ máy, biểu đồ 7 ngày, hướng dẫn xem *Thời gian sử dụng* trên Android/iPhone |
| Tuần | Thống kê, biểu đồ học vs giải trí so với giới hạn, mục tiêu tuần, 7 huy hiệu, nhờ AI nhận xét tuần |
| Cú Focus (AI) | Trợ lý Gemini nói theo lứa tuổi; phát hiện tình huống cần người lớn → hiện số 111 / 115 |
| Góc phụ huynh | Mã PIN (băm SHA-256), tóm tắt tuần, lời nhắn cho con, chỉnh giới hạn/giờ ngủ/thời lượng, khoá giới hạn, sao lưu/khôi phục, xoá dữ liệu |

Mức gợi ý ban đầu theo cấp (phụ huynh chỉnh được): Cấp 1 – tập trung 15', giải trí 60'/ngày, ngủ 21:00; Cấp 2 – 25', 90', 22:00; Cấp 3 – 40', 120', 22:30.

**Giới hạn kỹ thuật cần biết:** ứng dụng web không được Android/iOS cho phép đọc thời gian dùng máy thật, nên học sinh tự ghi
(đối chiếu mục *Thời gian sử dụng* của máy). Nhắc nhở trong app chạy khi app đang mở/chạy nền; để luôn được nhắc, dùng “Thêm vào Lịch điện thoại”.

## Dữ liệu & quyền riêng tư
Không cần tài khoản. Mọi dữ liệu lưu trên thiết bị (localStorage). AI chỉ nhận tên gọi, lớp và số liệu tổng hợp tuần.
Khoá Gemini nằm ở máy chủ (biến môi trường `GEMINI_API_KEY`). Trình diễn với dữ liệu mẫu: thêm `?demo=1` vào đường dẫn.

## Chạy & triển khai
```bash
npm install
cp env.example .env.local   # điền GEMINI_API_KEY
npm run dev                 # http://localhost:3000
npm run build && npm start  # bản production
```
Vercel: import kho GitHub, thêm biến `GEMINI_API_KEY`, Deploy (đã có `vercel.json`, hàm `api/coach.ts`, `api/health.ts`).
Docker/Cloud Run: dùng `Dockerfile` (cổng 8080).
