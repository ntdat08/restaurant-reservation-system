# Báo cáo kiểm tra bản cập nhật (21/12/2026)

## Đã kiểm tra

| Hạng mục | Kết quả |
|---|---|
| Cài dependencies backend từ lockfile | PASS |
| Cài dependencies frontend từ lockfile, bổ sung cấu hình ESLint Expo | PASS |
| Backend `npm run type-check` | PASS |
| Backend `npm run build` | PASS |
| Frontend `npx tsc --noEmit` | PASS |
| Frontend `npm run lint` | PASS, không lỗi/cảnh báo ESLint |
| Expo export web, API URL cấu hình thử nghiệm | PASS, Metro tạo web bundle |
| Backend `npm test` (bản Chatbot/Payment) | 12 PASS, 0 FAIL |
| Kiểm thử xác thực JWT toàn luồng với MongoDB, race, RBAC và callback signed fixture | SKIP (chưa có TEST_MONGODB_URI) |
| VNPAY Sandbox thanh toán + IPN + refund trực tiếp | CHƯA CHẠY |
| Gemini API thực tế | CHƯA CHẠY |
| Chạy giao diện thực tế Android/iOS với API Atlas | CHƯA CHẠY |

Các test không dùng database: HTTP middleware chặn mutation không xác thực, JSON sai, forged IPN, health DB disconnected; múi giờ, giờ qua đêm, khoảng giao nhau, tính tiền, chữ ký HMAC, validation và giới hạn bcrypt UTF-8. Đã thử MongoDB replica set cục bộ (MongoDB 7/8) nhưng tiến trình mongod bị môi trường thực thi từ chối quyền hệ thống; không suy diễn là integration pass. Web export là kiểm tra bundle, không phải kiểm thử UI bằng thiết bị thật.

## Sau khi giải nén (release gate)
- [ ] Tạo database Atlas mới hoặc sao lưu và audit database cũ.
- [ ] Điền backend/.env, tạo Admin, bảo đảm health báo connected và index khởi tạo.
- [ ] Chạy `npm run test:integration` với cluster test độc lập; phải không skip.
- [ ] Kiểm thử trên web và điện thoại Customer, Staff, Admin, với dữ liệu tạo thật.
- [ ] Đăng ký IPN HTTPS trên VNPAY Sandbox; kiểm tra paid, failed, replay, refund, link hết hạn, timeout; không dùng thông tin production.
- [ ] Cấu hình Gemini Key, kiểm thử hỏi đáp tiếng Việt từ dữ liệu nhà hàng.
- [ ] Chốt chính sách phí đặt bàn, cọc hoặc toàn bộ, giờ hủy và hoàn tiền với nhóm.
- [ ] Kiểm tra `.gitignore`, Git status và không có .env/token/key trước push.

## Giới hạn chủ động
- Cổng thanh toán chỉ Sandbox; không thực hiện giao dịch thật. Payment callback và refund code cần kiểm thử với credentials từ cổng. Biên nhận do Frontend không được dùng làm bằng chứng.
- Nếu IPN không về hoặc refund không rõ kết quả, trạng thái bị khóa để đối soát, không tự động gửi lại yêu cầu. Đã bổ sung QueryDr theo yêu cầu người dùng (không tự động polling); nếu kết quả không rõ vẫn cần đối soát thủ công. Refund chưa rõ vẫn không retry.
- Cọc theo dõi số dư còn lại, chưa có thu tiền lần hai qua cổng.
- Thông báo in-app (không có push); Staff/Admin cấp hệ thống quản lý mọi nhà hàng.
- Rate limit auth/chat trong bộ nhớ process; nếu triển khai nhiều instance cần shared rate limiting (Redis/gateway). App token trên mobile dùng SecureStore, web vẫn theo thiết kế AsyncStorage hiện tại; cần đánh giá XSS và chuyển sang session/cookie phù hợp nếu triển khai production.
- Các trang mới tập trung nghiệp vụ, giữ giao diện gốc, chưa thiết kế lại toàn bộ UI. Không chuyển mock/AsyncStorage lịch cũ thành dữ liệu thật.
- API chatbot không có quyền ghi DB, nhưng câu trả lời của mô hình không phải nguồn bằng chứng trạng thái giao dịch.
- Không thay đổi cơ sở dữ liệu/remote GitHub của người dùng.

## Bản bổ sung Chatbot và Payment
- 5 test bổ sung: QueryDr đúng chữ ký và số tiền, không mở khóa khi pending/đảo, cấu hình URL HTTPS, hội thoại Gemini và xử lý lỗi upstream. HTTP test thêm chặn QueryDr trái phép và Return URL không tự xác nhận.
- TypeScript backend/frontend, backend build, ESLint, unit/HTTP test: PASS. Test DB tích hợp: SKIP vì thiếu TEST_MONGODB_URI.
- Chưa test với API key Gemini thật, merchant Sandbox thật hoặc IPN public. Cần hoàn thành checklist trong CHATBOT-PAYMENT.md; không tuyên bố đã thanh toán thành công.
