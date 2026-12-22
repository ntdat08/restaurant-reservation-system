# Cải tiến trang kết quả VNPAY Sandbox (web)

## Cài bản cập nhật

1. Dừng Backend và Frontend (Ctrl+C). Sao lưu các file đang chỉnh sửa hoặc tạo commit cục bộ **không chứa .env**.
2. Giải nén ZIP vào thư mục gốc `restaurant-reservation-system` và chép đè các file trùng tên. ZIP chỉ chứa các file cần thay đổi, không có mật khẩu, .env, dữ liệu MongoDB, package-lock, node_modules hoặc dist.
3. Nếu đã tự sửa `backend/src/routes/payment.routes.ts`, `backend/src/models/Commerce.ts`, `src/app/operations/[kind].tsx` hoặc test, hãy so sánh và gộp thay đổi thay vì chép đè làm mất sửa đổi riêng. `backend/src/lib/vnpay.ts` (cấu hình endpoint sandbox của bạn) không bị thay thế.
4. Mở **backend/.env**, giữ nguyên các biến hiện có (MongoDB, Gemini, Merchant, Hash Secret, Return URL, Server IP). Thêm:

   ```env
   VNPAY_FRONTEND_URL=http://localhost:8081
   ```

   Đây là origin Frontend, không có /api, /payment-result hoặc query string. Nếu chạy ở cổng khác hoặc dùng 127.0.0.1, điền đúng origin đang đăng nhập. Không cần đăng ký Merchant mới. HTTPS là bắt buộc với origin công khai hoặc production; HTTP chỉ cho localhost/loopback khi không phải production. Không thay `VNPAY_RETURN_URL` bằng địa chỉ Frontend.

   Ví dụ Return URL đang có: `https://TEN-MIEN-NGROK.ngrok-free.dev/api/payments/vnpay/return`.
   IPN đã đăng ký tiếp tục dùng `https://TEN-MIEN-NGROK.ngrok-free.dev/api/payments/vnpay/ipn`.
   Nếu dùng .env.example khi chia dự án cho nhóm, bổ sung dòng VNPAY_FRONTEND_URL trên vào file mẫu (không đưa bí mật thật vào GitHub).

## Chạy lại trên Windows (VS Code, 3 Terminal)

Terminal 1:
```powershell
cd C:\Users\DELL\restaurant-reservation-system\backend
npm run dev
```

Terminal 2 (nếu Ngrok đang chạy ổn định thì giữ nguyên):
```powershell
cd C:\Users\DELL\ngrok
.\ngrok.exe http 5000
```

Terminal 3:
```powershell
cd C:\Users\DELL\restaurant-reservation-system
npm start -- --clear
```
Nhấn w để mở web, kiểm tra origin đúng với biến VNPAY_FRONTEND_URL. Không cần npm install lại nếu thư viện đã có.

## Kiểm thử

1. Đăng nhập Customer trên localhost:8081. Tạo lượt đặt bàn và hóa đơn mới.
2. Tạo link thanh toán Sandbox, rồi mở trang VNPAY. Web chuyển trong cùng tab.
3. Sử dụng thẻ test trong tài liệu/email Merchant. Sau khi VNPAY chuyển về backend, backend sẽ xác minh chữ ký, mã merchant, mã giao dịch, số tiền và cờ returnToWeb trước khi trả về trang `/payment-result?payment=...` tại origin đã cấu hình.
4. Kết quả lấy qua API đã xác thực theo quyền sở hữu giao dịch/hóa đơn. Nếu đang chờ, web tự tải lại tối đa 10 lần (mỗi lần cách khoảng 2 giây sau khi lần tải trước kết thúc). Khi chưa có kết quả cuối: chọn **Kiểm tra trực tiếp VNPAY** một lần để dùng QueryDr hiện có; backend giới hạn 30 giây. IPN và QueryDr tiếp tục là hai cơ chế xác minh và cập nhật trạng thái. Return URL chỉ điều hướng, không ghi nhận tiền.
5. Nếu thành công, web hiển thị số tiền, mã giao dịch (nếu có), tổng hóa đơn, khoản còn lại và nút xem chi tiết đặt bàn. Nếu thất bại hoàn toàn đã xác minh, hiển thị thất bại. Trạng thái chưa xác minh không được coi là thành công.
6. Thử giao dịch thất bại/cancel trên Sandbox. Nếu giao dịch còn processing, không tạo giao dịch khác để trả cho cùng hóa đơn trước khi đối soát.
7. Nếu quay lại trang Backend cũ: kiểm tra origin frontend, lưu .env và khởi động lại Backend. Tạo **lượt đặt bàn thử nghiệm mới sau khi cài bản cập nhật**, kiểm tra payment có returnToWeb:true; các link được tạo trước bản cập nhật không tự chuyển hướng. Nếu chữ ký không hợp lệ, thiếu bản ghi hoặc mất kết nối DB, trang thông báo cũ là fallback an toàn. Mở hóa đơn trong ứng dụng để kiểm tra và không sửa thủ công trạng thái. Nếu phiên web hết hạn, đăng nhập lại đúng tài khoản và mở hóa đơn từ danh sách đặt bàn.

## Phạm vi và kiểm tra

- Tự quay về ứng dụng được thiết kế cho **web** (cách bạn đang chạy). Expo Go/Android/iOS giữ luồng cũ quay lại ứng dụng thủ công, không nhận redirect localhost. Không thêm thư viện mới.
- Thêm cờ tùy chọn returnToWeb cho Payment, không migration, không xóa dữ liệu hay sửa trạng thái giao dịch cũ. Ngrok/IPN/QueryDr/hoàn tiền và endpoint Sandbox không bị đổi.
- Đã qua lint, TypeScript frontend/backend, backend build, 13 bài test (gồm test Return URL hợp lệ, chữ ký giả, số tiền sai, không tin URL đích do người gọi cung cấp, native fallback, xác thực GET) và Expo export web. Không có TEST_MONGODB_URI nên test vòng đời tích hợp DB đã skip. Không chạy giao dịch VNPAY thật trong môi trường này. Kiểm tra giao diện tương tác trên trình duyệt không hoàn tất vì binary Chromium tại môi trường kiểm tra không khả dụng; bạn cần kiểm thử web thực tế bằng các bước trên.
- Không đưa các file .env, token, chữ ký callback hoặc khóa bí mật lên GitHub. Hãy thay những secret đã vô tình lộ trước đó.
