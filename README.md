# Restaurant Reservation System

Ứng dụng đặt bàn nhà hàng đa nền tảng (Expo/React Native) và REST API Node.js + Express + TypeScript + MongoDB Atlas/Mongoose.

## 1. Chạy trên máy cá nhân

**Yêu cầu:** Node.js 22.13+ (khuyến nghị Node.js 24), npm, MongoDB Atlas hoặc MongoDB replica set. Backend sử dụng MongoDB transaction; MongoDB standalone không được hỗ trợ.

### Backend

Mở terminal tại thư mục gốc:

```bash
cd backend
npm ci
```

Sao chép `.env.example` thành `.env` (Windows PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`).

Điền các biến bắt buộc:
- `MONGODB_URI`: connection string của database ứng dụng trên MongoDB Atlas. Cho phép IP kết nối trong Atlas Network Access; cấp quyền tối thiểu trên database này.
- `JWT_SECRET`: chuỗi bí mật ngẫu nhiên dài tối thiểu 32 ký tự. Tạo bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `PORT=5000`. Các biến Gemini/VNPAY là tùy chọn khi khởi động, nhưng cần để dùng tính năng tương ứng.

Tạo tài khoản Admin lần đầu: điền `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong `backend/.env`, sau đó:

```bash
npm run create-admin
npm run dev
```

Hoặc chạy bản build:

```bash
npm run build
npm start
```

Mở `http://localhost:5000/api/health`. Phải thấy `success: true`, `database: connected`.

### Frontend

Mở terminal khác tại **thư mục gốc** dự án:

```bash
npm ci
```

Sao chép `.env.example` thành `.env`. Đặt `EXPO_PUBLIC_API_URL=http://localhost:5000/api` nếu chạy web cùng máy. Với Expo Go trên điện thoại cùng Wi-Fi, thay localhost bằng **IP LAN của máy chạy backend**, giữ `/api` ở cuối. Không đưa MongoDB URI, Gemini Key hoặc VNPAY secret vào biến Expo public.

```bash
npm start
```

Nhấn `w` để chạy web hoặc dùng Expo Go tương thích SDK 58. Nếu điện thoại không kết nối được, kiểm tra firewall, LAN IP và cùng mạng Wi-Fi.

## 2. Trình tự demo dự án (không sử dụng dữ liệu giả trong app)

1. Đăng nhập Admin. Mở **Quản trị vận hành** → Danh mục. Tạo nhà hàng với giờ mở/đóng cửa, số tiền phí đặt bàn, mức cọc và cách thanh toán; tạo bàn, món ăn.
2. Đăng ký hai tài khoản Customer. Admin vào Quản lý tài khoản, chuyển một tài khoản thành Staff. Đăng nhập lại Staff vì thay đổi quyền làm JWT cũ mất hiệu lực.
3. Customer chọn nhà hàng, ngày, giờ, số khách rồi chọn bàn khả dụng. Nhấn đặt bàn. Yêu cầu ở trạng thái pending. Không tải lại dữ liệu mẫu/AsyncStorage.
4. Mở chi tiết lượt đặt → Đặt món · Hóa đơn · Thanh toán · Đánh giá. Chọn món, ghi chú và lưu đơn trước **khi phát hành hóa đơn**. Sau khi hóa đơn phát hành, đơn món bị khóa nhằm giữ nguyên số tiền.
5. Thanh toán **VNPAY Sandbox**. Mở lại ứng dụng và bấm Kiểm tra trạng thái. Backend chỉ ghi nhận paid từ IPN hoặc kết quả QueryDr có chữ ký hợp lệ. Chỉ khi đã trả trước Staff mới xác nhận.
6. Staff xem đặt bàn, xác nhận, check-in (từ 30 phút trước giờ đặt đến trước giờ kết thúc), xử lý đơn món theo trình tự, hoàn thành lượt đặt. Customer có thể đánh giá một lần sau khi hoàn thành.
7. Customer xem lịch sử hóa đơn và thông báo, hỏi chatbot AI. Admin kiểm duyệt đánh giá và xem báo cáo.
8. Thử hai khách đặt cùng bàn trong khoảng trùng nhau: Backend từ chối yêu cầu đến sau bằng 409. Hủy trước giờ bắt đầu, nếu đã thu tiền sẽ tạo yêu cầu hoàn tiền; Admin xử lý qua VNPAY Sandbox.

## 3. Các quyết định nghiệp vụ có thể thay đổi

- **Múi giờ:** Asia/Ho_Chi_Minh (UTC+7), đặt bàn 120 phút; hỗ trợ giờ qua đêm (ví dụ 20:00–03:00). Khoảng thời gian dạng [startAt, endAt), hai lượt tiếp giáp được phép.
- **Trả trước:** chọn `deposit` (cọc) hoặc `full` (toàn bộ) theo từng nhà hàng; mặc định cọc và phí đặt bàn 50.000 VND để chạy thử. Đây là giá cấu hình, không phải mức phí kinh doanh đã được nhóm chốt. Admin sửa trước sử dụng. Phí đặt bàn + tổng tiền món = tổng hóa đơn; cọc tối đa bằng tổng hóa đơn. `balanceDue` chỉ theo dõi phần còn lại sau tiền trả trước; chưa thu online lần hai.
- Một lượt đặt có tối đa một đơn đặt món và một hóa đơn. Đơn món được sửa khi pending và chưa có hóa đơn. Giá món lưu tại thời điểm đặt/sửa và không lấy giá từ client. Không thay đổi hóa đơn đã phát hành.
- Pending/confirmed giữ bàn theo khoảng thời gian, không chuyển trạng thái bàn thành booked. Hủy/từ chối giải phóng khoảng đặt; chặn chỉnh giờ, giảm sức chứa hoặc bảo trì/ngừng hoạt động nếu còn lượt đặt liên quan chưa kết thúc.
- Customer chỉ hủy pending/confirmed trước giờ bắt đầu, chưa check-in; Staff/Admin có thể hủy trước check-in. Chuyển trạng thái theo quy trình, không cho nhảy tùy ý. Staff/Admin có quyền vận hành tất cả nhà hàng, theo yêu cầu hiện tại; nếu sau này quản lý nhiều chi nhánh độc lập cần thêm phân quyền theo chi nhánh.
- Logout và đổi quyền/khóa tài khoản thu hồi mọi JWT của tài khoản; token phát hành từ phiên bản cũ cần đăng nhập lại.
- Hoàn tiền: đã thanh toán rồi hủy/từ chối thì invoice được đánh dấu voided và refundStatus requested. Admin gửi hoàn tiền toàn bộ khoản đã trả trước qua API VNPAY Sandbox. Kết quả chưa xác minh hoặc timeout đưa vào processing/review và không tự thử lại để tránh hoàn tiền hai lần; đối soát trực tiếp với cổng trước khi xử lý thêm.
- Doanh thu Dashboard là **tiền đã nhận qua cổng trừ tiền hoàn đã xác minh**, không phải tổng hóa đơn hoặc doanh thu kế toán/phần cọc chưa chuyển thành doanh thu.

## 4. Tích hợp Gemini & VNPAY Sandbox

### Gemini

Tạo API Key trong Google AI Studio, điền `GEMINI_API_KEY` và `GEMINI_MODEL=gemini-3.5-flash-lite` vào `backend/.env` (model phải được dự án Google của bạn cấp quyền). Chạy `npm run check:integrations -- gemini` trong backend để gửi một câu thử ngắn và xác nhận API trả lời. Chatbot cho chọn nhà hàng và gửi tối đa 4 lượt hội thoại trước; không lưu chat vào DB. Backend dùng Gemini REST API, cung cấp thông tin công khai từ MongoDB (nhà hàng, món còn, giá), không cung cấp dữ liệu tài khoản/đặt bàn cá nhân và không cho mô hình sử dụng công cụ ghi dữ liệu. Chatbot có thể trả lời sai/hallucinate; khách phải xem dữ liệu chính thức trong app.

### VNPAY

Đăng ký thông tin Sandbox tại [VNPAY developer](https://sandbox.vnpayment.vn/devreg/). Điền mã website và hash secret riêng từ VNPAY vào backend. Endpoint thanh toán cố định ở sandbox, không dùng tiền thật. Cấu hình:
- Return URL: `https://<public-backend>/api/payments/vnpay/return` (thông báo, KHÔNG xác nhận).
- IPN URL đăng ký tại cổng: `https://<public-backend>/api/payments/vnpay/ipn` (server-to-server, bắt buộc Backend truy cập được từ VNPAY qua HTTPS).
- `VNPAY_SERVER_IP`: IP outbound server công khai dùng cho API QueryDr và refund theo yêu cầu VNPAY.
- Cấu hình origin cho frontend triển khai: `CORS_ORIGINS=https://your-frontend.example`.

**Không tự bấm thanh toán thành công từ Frontend và không tạo IPN giả ngoài test.** Backend kiểm tra HMAC-SHA512, mã merchant, TxnRef, số tiền × 100, trạng thái giao dịch; idempotency và unique index đảm bảo replay không ghi nhận tiền lần nữa. Nếu IPN chưa về, chọn Kiểm tra trạng thái trực tiếp VNPAY để Backend dùng QueryDr (Customer chỉ giao dịch mình; Staff/Admin tất cả; mỗi giao dịch tối đa một lần/30s). QueryDr xác minh HMAC, merchant, TxnRef, loại giao dịch, số tiền; chỉ kết quả thành công rõ ràng mới ghi nhận paid. QueryDr trạng thái 02 chỉ mở retry sau khi link hết hạn. Không tìm thấy giao dịch hoặc trạng thái chưa rõ vẫn processing, cần đối soát thủ công. Hoàn tiền chưa rõ kết quả tiếp tục khóa, không gửi lại tự động. Xem [hướng dẫn chạy thử Gemini và VNPAY](docs/CHATBOT-PAYMENT.md).

Tài liệu kỹ thuật đã đối chiếu: [VNPAY payment/IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), [VNPAY query/refund](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html), [Gemini API](https://ai.google.dev/gemini-api/docs), [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/).

## 5. Kiểm thử trước khi push GitHub

```bash
# root
npm run lint
npx tsc --noEmit
# backend
cd backend
npm run type-check
npm run build
npm test
```

Kiểm thử tích hợp có database: ghi `TEST_MONGODB_URI` vào `backend/.env` với **cluster kiểm thử có quyền tạo/xóa database**, không dùng URI production. Test tự tạo database ngẫu nhiên `restaurant_test_<uuid>`, chạy luồng và dọn database đó. 
```bash
npm run test:integration
```

Nếu không có TEST_MONGODB_URI test được đánh dấu SKIP, chưa phải pass. Chữ ký IPN trong integration test chỉ là fixture VNPAY giả lập dành riêng cho test, không gọi cổng thật.

**Kết quả kiểm tra bàn giao**: xem `docs/VALIDATION.md`. Chưa có thông tin kết nối MongoDB Atlas thật, mã Gemini, VNPAY Sandbox; không chạy giao dịch online, không đưa bí mật vào ZIP, không thay đổi database hoặc push GitHub.

**Nếu đã có dữ liệu backend cũ:** sao lưu trước. Không tự chuyển các bản ghi đặt bàn AsyncStorage/dữ liệu mẫu ở frontend sang MongoDB (tránh tạo lịch đặt giả). Kiểm tra booking pending/confirmed bị trùng từ phiên bản cũ, nếu có phải xử lý thủ công trước demo. Kiểm tra index được tạo khi backend khởi động; không tắt autoIndex khi chưa có quy trình tạo index thay thế.

## 6. Tài liệu

- [API contract](docs/API.md)
- [Kiểm tra và giới hạn bàn giao](docs/VALIDATION.md)
- `backend/tests`: kiểm thử unit, HTTP, integration (MongoDB replica set).
- `.env.example` và `backend/.env.example`: cấu hình mẫu không chứa bí mật.
