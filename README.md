# SFin Terminal — Quản lý Tài chính & Danh mục Cá nhân

Ứng dụng web gọn nhẹ (zero-backend, pure client-side) giúp quản lý thu chi theo tháng, lập nhiều mục tiêu tiết kiệm lãi kép và theo dõi danh mục cổ phiếu Việt Nam theo giá chốt thực tế từ API.

> **Lưu ý:** Toàn bộ dữ liệu được lưu cục bộ trên trình duyệt (`localStorage`), không cần đăng nhập và không gửi thông tin tài chính cá nhân lên bất kỳ máy chủ nào. Ứng dụng chỉ phục vụ mục đích theo dõi cá nhân, **không phải khuyến nghị đầu tư**.

---

## Tính năng chính

### 1. Ngân sách (Thu / Chi & Phân bổ)
* **Quản lý theo từng tháng riêng biệt:** Bộ chọn Tháng/Năm kèm số dư đầu tháng riêng cho mỗi kỳ (`openingByMonth`).
* **Phân loại rõ ràng:** Hỗ trợ thêm/sửa/xóa giao dịch Chi (*Thiết yếu*, *Linh hoạt*, *Tiết kiệm*) và Thu (*Lương / Part-time*, *Trợ cấp*, *Đầu tư / Thưởng*, *Khác*).
* **Quy tắc phân bổ tùy chỉnh:** Mặc định **50/30/20** trên tổng ngân sách tháng (`Số dư đầu tháng + Tổng thu`), cho phép điều chỉnh linh hoạt miễn tổng bằng `100%` kèm cảnh báo sắp vượt / đã vượt mức.
* **Biểu đồ Doughnut có nút gạt `Chi tiêu` | `Thu nhập`:** Xem trực quan tỷ trọng chi tiêu thực tế giữa 3 nhóm hoặc cơ cấu nguồn thu trong tháng.
* **Xuất & Sao lưu dữ liệu:**
  * **Xuất CSV:** Tải toàn bộ lịch sử giao dịch (kèm UTF-8 BOM mở thẳng bằng Excel không lỗi tiếng Việt).
  * **Sao lưu / Khôi phục JSON:** Xuất và nhập lại toàn bộ trạng thái của cả 3 tab (giới hạn tệp 2MB, có bước xác nhận trước khi ghi đè).

### 2. Mục tiêu & Lãi kép
* Theo dõi song song tối đa **20 mục tiêu** tiết kiệm dưới dạng chip chọn nhanh.
* Nút lấy nhanh mức tiết kiệm thực tế từ nhóm *Tiết kiệm* của tháng đang chọn ở Tab Ngân sách.
* Tính toán tăng trưởng lãi kép hàng tháng (tối đa **50 năm**) kèm biểu đồ đường so sánh **Tổng tài sản**, **Tiền gốc đã nộp** và mốc **Mục tiêu**.

### 3. Danh mục Đầu tư (Cổ phiếu Việt Nam)
* Theo dõi tối đa **30 mã cổ phiếu** với bố cục Bento Grid liên kết trực tiếp với tiền mặt ở Tab Ngân sách thành thanh **Tổng tài sản ròng**.
* **Biểu đồ phân tích dữ liệu thật:**
  * Card **Tài sản:** Doughnut tỷ trọng *Tiền mặt vs Cổ phiếu*, vốn gốc, lãi/lỗ tạm tính và thời điểm đồng bộ giá gần nhất.
  * Card **Phân tích danh mục:** 3 chế độ biểu đồ — *Vốn vs Thị giá*, *% Lãi/Lỗ*, *Tỷ trọng*.
* **Quản lý bảng mượt & an toàn:**
  * Tự động cập nhật giá qua Cloudflare Worker proxy (mỗi 5 phút khi mở lại tab hoặc bấm thủ công) kèm gắn nhãn nguồn (`Tự động`, `Nhập tay`, `Chưa có giá`).
  * Chế độ sửa nháp theo dòng (`Enter` lưu, `Escape` hủy) tránh ghi đè giá API vừa tải về; hỗ trợ nhập giá tay trực tiếp khi API lỗi/giới hạn request.
  * Sắp xếp theo mặc định, *% Lãi/Lỗ cao → thấp* hoặc *Giá trị lớn → nhỏ*; tự động chuyển thành dạng thẻ (card) trên màn hình điện thoại.

### Trải nghiệm người dùng (UX)
* **Dark / Light Mode:** Mặc định giao diện tối kiểu terminal tài chính, tự ghi nhớ lựa chọn qua `sfin_theme_v1` và đồng bộ màu toàn bộ biểu đồ Chart.js.
* **Chế độ riêng tư:** Nút ẩn/hiện nhanh toàn bộ số dư (`•••••• ₫`).
* **Dữ liệu mẫu 1 click:** Nút *Dùng thử dữ liệu mẫu* nạp nhanh 2 tháng thu chi, 2 mục tiêu và 4 mã cổ phiếu để trải nghiệm tức thì (thị giá vẫn lấy từ API thật).
* **Thông báo Toast** và bố cục Responsive (Sidebar trên Desktop, Topbar + Bottom Navigation trên Mobile).

---

## Công nghệ sử dụng

* **Frontend:** HTML5, Vanilla JavaScript (ES6+), Google Fonts (`Be Vietnam Pro`)
* **Styling:** [Tailwind CSS v3.4.17](https://tailwindcss.com/) (CDN với hệ biến màu semantic CSS Variables & kênh màu RGB hỗ trợ độ mờ)
* **Biểu đồ:** [Chart.js v4.4.1](https://www.chartjs.org/)
* **Lưu trữ:** Browser `localStorage` (`sfin_budget_v1`, `sfin_theme_v1`)
* **Proxy giá cổ phiếu:** Cloudflare Workers (xử lý CORS & chuẩn hóa phản hồi JSON)
* **Triển khai:** GitHub Pages (thông qua GitHub Actions từ nhánh `main`)

---

## Cấu trúc thư mục

```text
.
├── index.html             # Toàn bộ giao diện & logic ứng dụng (single-file)
├── worker/
│   └── stock-proxy.js     # Mã nguồn Cloudflare Worker proxy lấy giá cổ phiếu
└── README.md              # Tài liệu dự án
```

---

## Bảo mật & Tính toàn vẹn dữ liệu

* Render DOM hoàn toàn bằng `textContent`, `createElement` và `createElementNS` (không dùng `innerHTML`) nhằm phòng tránh XSS.
* Chống CSV Formula Injection khi xuất giao dịch có ký tự mở đầu `=`, `+`, `-`, `@`, tab hoặc xuống dòng.
* Hàm `sanitizeState()` kiểm duyệt chặt kiểu dữ liệu khi đọc từ `localStorage` hoặc khôi phục JSON, đồng thời tương thích ngược với cấu trúc dữ liệu cũ (tự chuyển `opening`, `goal`, `stocks` dạng object và gán các khoản thu cũ vào nguồn `other`).
* Hiện cảnh báo khi trình duyệt chặn hoặc hết dung lượng `localStorage`.

---

## Chạy cục bộ & Cấu hình API giá cổ phiếu

### Chạy trực tiếp
1. Clone repository:
   ```bash
   git clone [https://github.com/](https://github.com/)<username>/<repo>.git
   cd <repo>
   ```
2. Mở file `index.html` trực tiếp trên trình duyệt hoặc chạy qua extension Live Server trong VS Code.

### Tự cấu hình Proxy giá cổ phiếu (tùy chọn)
Trong mục `1. Cấu hình lấy giá cổ phiếu Việt Nam` của `index.html`, sửa hàm `PRICE_URL` trỏ tới Worker của bạn:

```javascript
var PRICE_URL = function (sym) {
  return 'https://<your-worker>.workers.dev/?symbol=' + encodeURIComponent(sym);
};
```

Hợp đồng JSON mà `index.html` mong đợi từ Worker:
* **Thành công (`200 OK`):**
  ```json
  {
    "price": 126500,
    "date": "2026-12-24",
    "source": "dnse"
  }
  ```
  * `price`: số dương theo đơn vị **VND** (ví dụ `27500`, không phải `27.5`).
  * `date` *(tùy chọn)*: định dạng `YYYY-MM-DD`.
  * `source` *(tùy chọn)*: tên nguồn dữ liệu (tối đa 20 ký tự).
* **Lỗi:** HTTP status `4xx/5xx` (đặc biệt `429` cho giới hạn tần suất) hoặc JSON `{ "error": "SYMBOL_NOT_FOUND" | "UPSTREAM_TIMEOUT" }`.

---

## Bản demo & Giấy phép

* **Live Demo:**(https://hlt-codes.github.io/mini-fintech-tool/)
* **License:** MIT
