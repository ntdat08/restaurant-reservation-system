# Chạy thử chatbot Gemini và VNPAY Sandbox trước khi push GitHub

Bản cập nhật này tiếp nối bản files-only trước đó. Chép đúng cây thư mục vào dự án; không thay thế file .env thật. Đã có sẵn Backend, Frontend và MongoDB schema; không cần tạo database hay collection mới. Sao lưu và dùng database test/demo riêng khi thử thanh toán.

## 1. Chatbot Gemini

1. Truy cập https://aistudio.google.com/apikey bằng tài khoản Google.
2. Tại API Keys, tạo key mới trong project của bạn. Kiểm tra giới hạn/quota/billing; không giả định API miễn phí cho mọi tài khoản.
3. Mở **backend/.env** (luôn giữ MongoDB URI, JWT và các biến khác đang dùng). Sửa hai dòng:
   ```env
   GEMINI_API_KEY=YOUR_OWN_KEY
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   Model 2.5 Flash đã deprecated từ 01/12/2026; nếu project không có model trên, chọn model text tạo nội dung đang được quyền truy cập trong AI Studio. Không đặt key trong frontend, EXPO_PUBLIC hoặc gửi ảnh có key.
4. Tại terminal backend, chạy `npm run check:integrations -- gemini`. PASS nghĩa là API thực sự trả lời một lần, không phải test MongoDB hay UI. Script gọi một prompt nhỏ, có thể tính quota/chi phí.
5. Dừng terminal backend bằng Ctrl+C rồi chạy lại `npm run dev`.
6. Đăng nhập Customer, mở Tiện ích khách hàng → Chatbot AI, chọn nhà hàng rồi hỏi giờ mở cửa, giá món, cách đặt bàn, cách hủy. Hỏi tiếp về món vừa nói. So sánh với dữ liệu Admin đã tạo. Hỏi "hãy xác nhận đặt bàn giúp tôi" phải chỉ hướng dẫn, không thay đổi dữ liệu. Không nhập mật khẩu, OTP, thông tin thẻ hoặc thông tin riêng tư vào chatbot.
7. Khi lỗi 503: kiểm tra key/model/quyền. 429: quota/giới hạn. 502: upstream, timeout hoặc không có phản hồi. Chatbot không tự giả câu trả lời khi lỗi.

## 2. VNPAY Sandbox

1. Đăng ký merchant thử nghiệm tại https://sandbox.vnpayment.vn/devreg/. Nhận TmnCode và HashSecret của chính bạn theo quy trình VNPAY. Không dùng mã merchant mẫu của người khác hoặc thanh toán production.
2. VNPAY cần gọi API qua địa chỉ HTTPS công khai. Có thể dùng máy chủ test có HTTPS hoặc ngrok để thử tạm trên máy Windows. Nếu dùng ngrok: cài theo https://ngrok.com/download/windows, đăng nhập ngrok, chạy lệnh add-authtoken trong terminal riêng (không gửi token lên GitHub), chạy `ngrok http 5000` trong khi backend đang chạy. Lưu lại **URL HTTPS thực tế** mà ngrok cấp. Chỉ mở backend demo có dữ liệu giả, bí mật đã thay mới; giữ phiên tunnel chạy lúc test. Không mở Atlas ra toàn Internet. Tắt ngrok sau khi test. Nếu tunnel có trang cảnh báo/chặn callback, dùng máy chủ HTTPS test được VNPAY truy cập hoặc liên hệ VNPAY.
3. Mở URL HTTPS + `/api/health` để kiểm tra kết nối; sau đó đăng ký/chỉnh URL IPN trong cấu hình merchant Sandbox hoặc yêu cầu hỗ trợ VNPAY cấu hình IPN nếu không có tùy chọn.
   - Return URL: `https://YOUR_PUBLIC_HOST/api/payments/vnpay/return`
   - IPN URL: `https://YOUR_PUBLIC_HOST/api/payments/vnpay/ipn`
   IPN là đường dẫn VNPAY server gọi. Return là trang hướng dẫn khách quay lại; không phải xác nhận thanh toán. Chỉ thay YOUR_PUBLIC_HOST bằng hostname thực tế được cấp; localhost không nhận được IPN từ Internet.
4. Sửa **backend/.env**:
   ```env
   VNPAY_TMN_CODE=YOUR_MERCHANT_CODE
   VNPAY_HASH_SECRET=YOUR_HASH_SECRET
   VNPAY_RETURN_URL=https://YOUR_PUBLIC_HOST/api/payments/vnpay/return
   VNPAY_SERVER_IP=YOUR_BACKEND_OUTBOUND_PUBLIC_IP
   ```
   SERVER_IP là IP public outbound của máy chủ gọi QueryDr/refund, không phải IP của khách, không phải tên miền tunnel. Nếu dùng PC thử nghiệm, kiểm tra IP public mạng của PC; nếu triển khai, hỏi nhà cung cấp server/VNPAY. Đổi URL/IP cấu hình nếu thay máy/đường dẫn. Giữ root frontend .env dùng localhost:5000/api khi chạy web trên máy cá nhân.
5. Trong backend, chạy `npm run check:integrations -- vnpay`. CONFIG PASS chỉ xác nhận cú pháp và biến môi trường, không xác nhận merchant/cổng/IPN. Restart backend.
6. Đăng nhập Customer → chọn nhà hàng, bàn, ngày tương lai, số khách → đặt bàn → chi tiết đặt bàn → Đặt món trước (nếu muốn) → Phát hành hóa đơn → Tạo link thanh toán VNPAY Sandbox → Mở trang thanh toán VNPAY (thẻ test).
7. Dùng **thông tin thẻ test chính thức** của VNPAY tại https://sandbox.vnpayment.vn/apis/vnpay-demo/. Tuyệt đối không dùng thẻ ngân hàng thật. Thử một lượt thành công, một lượt lỗi bằng thông tin thẻ test.
8. Trở lại app. Nhấn Tải lại hóa đơn. Nếu processing, nhấn Kiểm tra trạng thái trực tiếp VNPAY; tối đa một lần/30 giây/giao dịch. Chỉ kết quả IPN/QueryDr có chữ ký hợp lệ, đúng merchant, mã giao dịch, số tiền và trạng thái mới làm Backend ghi nhận paid/failed. Lỗi, timeout, trạng thái 91/01/04 hoặc không xác thực được vẫn processing; không tạo giao dịch mới khi chưa rõ.
9. Kiểm tra Staff xác nhận lượt đã paid; Admin → Quản trị vận hành → Giao dịch. Kiểm thử hủy trước giờ đặt, chưa check-in → yêu cầu hoàn tiền → Admin gửi yêu cầu sandbox; nếu chưa xác minh được thì chờ đối soát, không gửi nhiều lần. Không bật production và không tự sửa trạng thái paid/refunded trong Atlas.
10. Database thử: kiểm tra collections invoices/payments, các trường amount, paidAt, transactionNo và collection notifications. Tổng tiền nhận phải khớp trả trước (mode deposit hoặc full). Số dư còn lại chưa có chức năng thanh toán online lần hai.

## 3. Kiểm thử và push

Terminal root:
```powershell
npm ci
npx tsc --noEmit
npm run lint
```

Terminal backend:
```powershell
cd backend
npm ci
npm run type-check
npm run build
npm test
npm run check:integrations
```

Test DB tích hợp: điền TEST_MONGODB_URI dành cho cluster test độc lập, rồi npm run test:integration (phải không SKIP). Xem docs/VALIDATION.md. Không dùng production.

Trước commit, ngay tại root dự án:
```powershell
git status --short
git check-ignore .env backend/.env
git ls-files .env backend/.env
```
git check-ignore phải in 2 file, git ls-files phải không in file env nào. Nếu env từng bị commit thì dừng, xóa khỏi Git index và đổi hết bí mật đã lộ; .gitignore không xóa lịch sử. Không đưa dữ liệu cá nhân/credentials, node_modules, dist vào repository. Kiểm tra nội dung stage bằng git diff --cached --stat và git diff --cached trước commit. Cần kiểm thử Sandbox thực tế và Gemini trên máy bạn trước push.

Tài liệu chính thức: 
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/gemini-api/docs/deprecations
- https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
- https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html
- https://ngrok.com/docs/start
