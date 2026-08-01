# SkinCheck

Website phân tích thành phần mỹ phẩm bằng rule-based engine (không dùng AI). Có khu vực quản trị (admin) để thêm/sửa/xoá thành phần, sản phẩm mẫu, quy tắc chấm điểm và quy tắc tương tác — lưu trong SQLite, không cần khởi động lại server sau khi thay đổi.

## Cài đặt

```bash
npm install
npm run seed     # tạo database, nạp dữ liệu mẫu + tài khoản admin mặc định
npm start        # chạy server tại http://localhost:3000
```

Sau khi chạy `npm run seed` lần đầu, terminal sẽ in ra tài khoản admin mặc định:

```
Username: admin
Password: SkinCheck@2026
```

**Hãy đăng nhập và đổi mật khẩu ngay** tại `http://localhost:3000/admin/change-password`.

Bạn cũng có thể đặt mật khẩu ban đầu khác bằng biến môi trường trước khi seed:

```bash
ADMIN_PASSWORD="mat-khau-cua-ban" npm run seed
```

## Cấu trúc thư mục

```
skincheck-app/
  server.js          # entry point Express
  db.js               # kết nối + schema SQLite (better-sqlite3)
  seed.js             # nạp dữ liệu mẫu ban đầu (chạy 1 lần, an toàn khi chạy lại)
  middleware/auth.js  # bảo vệ route /admin/*
  routes/public.js    # trang phân tích công khai + API dữ liệu cho engine
  routes/admin.js     # đăng nhập + CRUD thành phần/sản phẩm/quy tắc
  views/              # EJS templates (trang chính + toàn bộ admin)
  public/css/style.css
  public/js/engine.js # rule engine thuần JS (không AI)
  public/js/app.js    # gắn kết giao diện, OCR (Tesseract.js), render kết quả
  data/skincheck.sqlite  # file database (tự tạo khi chạy, đã có trong .gitignore)
```

## Khu vực quản trị

Truy cập `http://localhost:3000/admin/login`. Sau khi đăng nhập bạn có thể:

- **Thành phần**: thêm/sửa/xoá từng thành phần trong cơ sở dữ liệu (INCI, công dụng, độ an toàn, độ kích ứng, nguồn tham khảo...).
- **Sản phẩm**: thêm sản phẩm mẫu (tên + danh sách Ingredients theo đúng thứ tự) để dùng cho tính năng "Tra cứu theo tên sản phẩm".
- **Quy tắc chấm điểm**: gắn điểm cộng/trừ và lý do cho từng thành phần cụ thể (dùng cho mục "Giải thích điểm cộng/trừ").
- **Quy tắc tương tác**: cảnh báo khi 2+ thành phần cụ thể xuất hiện cùng nhau (VD: Retinol + AHA).
- **Đổi mật khẩu**.

Mọi thay đổi có hiệu lực ngay lập tức trên trang phân tích công khai vì trang này luôn gọi API `/api/data` để lấy dữ liệu mới nhất mỗi khi tải trang.

## Deploy lên Render

### Bước 1 — Đưa code lên GitHub

```bash
cd skincheck-app
git init
git add .
git commit -m "SkinCheck app"
```

Tạo một repo mới trên GitHub rồi push code lên (repo có thể để private).

### Bước 2 — Vì sao cần lưu ý về dữ liệu

Render mặc định có **filesystem tạm thời (ephemeral)**: mọi thứ ghi ra ổ đĩa (kể cả file `data/skincheck.sqlite`) sẽ **mất sạch mỗi khi service redeploy hoặc khởi động lại**. Vì admin sẽ thêm thành phần/sản phẩm và lưu vào SQLite, bạn cần một trong hai cách:

- **Cách A — Deploy nhanh (gói Free)**: dùng để xem thử giao diện/luồng hoạt động. Dữ liệu admin thêm vào sẽ **mất khi Render redeploy** (mỗi lần bạn push code mới). Không phù hợp dùng lâu dài.
- **Cách B — Deploy đúng cách (khuyến nghị)**: dùng gói trả phí thấp nhất (Starter, khoảng $7/tháng) + gắn thêm **Persistent Disk** (khoảng $0.25/GB/tháng, 1GB dư sức chứa toàn bộ database). Dữ liệu sẽ được giữ lại qua mọi lần deploy.

Repo này đã có sẵn file `render.yaml` cấu hình cho Cách B.

### Cách A — Deploy nhanh, miễn phí (chỉ để demo)

1. Vào [dashboard.render.com](https://dashboard.render.com) → **New** → **Web Service**.
2. Chọn repo GitHub vừa tạo.
3. Cấu hình:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Pre-Deploy Command**: `npm run seed`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Thêm biến môi trường (tab Environment): `SESSION_SECRET` = một chuỗi ngẫu nhiên bất kỳ.
5. Bấm **Deploy**. Render sẽ cấp một URL dạng `https://skincheck-xxxx.onrender.com`.

Lưu ý: gói Free cũng "ngủ" sau ~15 phút không có người truy cập, lần truy cập tiếp theo sẽ mất khoảng 30–60 giây để khởi động lại.

### Cách B — Deploy có Persistent Disk (dữ liệu không bị mất)

**Dùng Blueprint có sẵn (nhanh nhất):**

1. Vào Render Dashboard → **New** → **Blueprint**.
2. Chọn repo GitHub — Render sẽ tự đọc file `render.yaml` trong repo.
3. Render hỏi giá trị cho `ADMIN_PASSWORD` (đã đánh dấu `sync: false` trong blueprint) — nhập mật khẩu admin bạn muốn dùng ngay từ đầu.
4. Bấm **Apply** — Render tự tạo Web Service kèm Persistent Disk 1GB gắn tại `/var/data`, biến môi trường `DB_PATH` đã trỏ sẵn vào đó.

**Hoặc làm thủ công từng bước:**

1. **New** → **Web Service** → chọn repo.
2. Cấu hình:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Pre-Deploy Command**: `npm run seed`
   - **Start Command**: `npm start`
   - **Instance Type**: Starter ($7/tháng) trở lên — gói Free không gắn được Disk.
3. Cuộn xuống mục **Advanced** (hoặc vào tab **Disks** sau khi tạo) → **Add Disk**:
   - **Mount Path**: `/var/data`
   - **Size**: 1 GB là dư dùng
4. Thêm biến môi trường:
   - `DB_PATH` = `/var/data/skincheck.sqlite`
   - `SESSION_SECRET` = một chuỗi ngẫu nhiên bất kỳ
   - `ADMIN_PASSWORD` = mật khẩu admin ban đầu bạn muốn đặt (tuỳ chọn, nếu bỏ trống sẽ dùng mật khẩu mặc định trong `seed.js`)
5. Bấm **Deploy**.

Vì `seed.js` chỉ chèn dữ liệu còn thiếu (dùng `INSERT OR IGNORE` và kiểm tra trước khi tạo tài khoản admin), việc chạy lại `npm run seed` ở mỗi lần deploy là an toàn — **không** ghi đè hay xoá dữ liệu admin đã thêm trước đó, miễn là Disk vẫn còn gắn với service.

### Sau khi deploy

- Truy cập `https://<ten-service>.onrender.com/admin/login`, đăng nhập, và đổi mật khẩu ngay tại `/admin/change-password`.
- Muốn gắn domain riêng: vào tab **Settings** → **Custom Domains** của service trên Render.

## Lưu ý bảo mật khi triển khai thật

- Đổi `SESSION_SECRET` trong biến môi trường trước khi deploy.
- Hiện tại chỉ có 1 tài khoản admin; nếu cần nhiều quản trị viên, có thể mở rộng bảng `admin_users` và thêm route quản lý tài khoản.
- File `data/skincheck.sqlite` chứa toàn bộ dữ liệu — nên sao lưu định kỳ.

## Không sử dụng AI

Toàn bộ phân tích (chuẩn hoá INCI, đối chiếu database, ước lượng nồng độ, chấm điểm, tổng hợp công dụng) đều được tính bằng các hàm rule-based thuần JavaScript trong `public/js/engine.js`. OCR dùng Tesseract.js chạy hoàn toàn trong trình duyệt người dùng, không gửi ảnh lên server nào.
