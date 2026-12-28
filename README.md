# Cổng Tra cứu Kỳ thi & Lịch Zoom (React + Vite + Node.js + MySQL)

Hệ thống Full-stack phục vụ kỳ thi với 2 phân quyền rõ ràng:
- **Người dùng (Thí sinh / Giám thị — không cần đăng nhập):**
  - Xem **Banner Zoom ưu tiên ngày hôm nay** (hoặc ca được Admin ghim ưu tiên) ngay trên Dashboard, sao chép nhanh Meeting ID / Passcode / URL và vào phòng Zoom.
  - Tra cứu danh sách chuyên khoa thi (tìm kiếm tức thì, lọc nhóm, chế độ **Thẻ / Bảng**), bấm URL vào link thi và bấm mã QR để **phóng to tối đa** / tải ảnh QR.
  - Xem **Lịch Zoom theo ngày** (nhóm theo Hôm nay / Sắp tới / Đã qua).
- **Quản trị viên (Admin — đăng nhập JWT):**
  - Đăng nhập tại `/admin/login` để vào trang quản trị `/admin`.
  - Quản lý danh sách chuyên khoa (Thêm / Sửa / Xóa, tự động sinh mã QR hoặc tải ảnh QR lên server, Nhập nhanh hàng loạt, Xuất JSON).
  - Quản lý lịch Zoom theo ngày (Thêm / Sửa / Xóa, Ghim/Bỏ ghim ưu tiên lên Dashboard).
  - Đổi mật khẩu Admin.

---

## Cấu trúc thư mục

```text
thicu/
├── docker-compose.yml        # Chạy nhanh MySQL 8 bằng Docker (tuỳ chọn)
├── backend/                  # Node.js + Express + MySQL API (port 4000)
│   ├── sql/schema.sql        # Schema MySQL (admins, exams, zoom_sessions)
│   ├── src/
│   │   ├── config/db.js      # Kết nối pool MySQL + tự tạo bảng & seed mẫu
│   │   ├── middleware/auth.js# Xác thực JWT Admin
│   │   ├── routes/           # auth.js, exams.js, zooms.js
│   │   └── scripts/seed.js   # Script seed dữ liệu độc lập
│   └── uploads/              # Lưu ảnh QR Admin tải lên
└── frontend/                 # React + Vite SPA (port 5173)
    └── src/
        ├── api/client.js     # Gọi REST API + quản lý JWT
        ├── context/AuthContext.jsx
        ├── components/       # Header, ZoomHero, QRLightbox, Modals...
        └── pages/            # PublicDashboard, PublicZoomPage, AdminLoginPage, AdminPortalPage
```

---

## Yêu cầu cài đặt trên Windows

1. **Node.js LTS (v20+):**
   ```powershell
   winget install -e --id OpenJS.NodeJS.LTS
   ```
2. **MySQL 8** (chọn 1 trong 3 cách):
   - **Cách A — Docker Desktop** (nhanh nhất): cài Docker Desktop rồi chạy `docker compose up -d` trong thư mục `thicu`.
   - **Cách B — XAMPP / Laragon:** bật service **MySQL** (mặc định `root`, mật khẩu trống).
   - **Cách C — MySQL Installer:** cài MySQL Server 8 trên Windows.

---

## Cách chạy hệ thống (Local Dev)

### Bước 1: Khởi chạy MySQL
Nếu dùng Docker:
```powershell
docker compose up -d
```
*(Nếu dùng XAMPP / MySQL cài sẵn, chỉ cần đảm bảo service MySQL đang chạy trên cổng `3306` — Backend sẽ tự tạo database `thicu_db`, các bảng và dữ liệu mẫu ở lần chạy đầu tiên.)*

### Bước 2: Cấu hình & chạy Backend
```powershell
cd backend
copy .env.example .env
# Sửa DB_USER / DB_PASSWORD trong .env cho khớp MySQL trên máy bạn
# (Nếu dùng docker compose ở trên thì giữ nguyên .env.example là chạy luôn!)
npm install
npm run dev
```
Backend chạy tại `http://localhost:4000` (kiểm tra `http://localhost:4000/api/health`).

- **Tài khoản Admin mặc định** (tự tạo lần đầu từ `.env`):
  - Username: `admin`
  - Password: `admin123`
  - *(Hãy đổi mật khẩu ngay sau khi đăng nhập trên trang `/admin`.)*

### Bước 3: Chạy Frontend (React + Vite)
Mở terminal thứ 2:
```powershell
cd frontend
npm install
npm run dev
```
Truy cập ứng dụng tại **`http://localhost:5173`**.
- Trang người dùng (không cần đăng nhập): `http://localhost:5173/` và `http://localhost:5173/zoom`
- Trang đăng nhập Admin: `http://localhost:5173/admin/login`

---

## Danh sách API chính

| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Kiểm tra kết nối API & MySQL |
| `GET` | `/api/exams` | Public | Lấy danh sách chuyên khoa & nhóm |
| `GET` | `/api/zooms` | Public | Lấy lịch Zoom theo ngày & thống kê |
| `GET` | `/api/zooms/priority` | Public | Lấy link Zoom ưu tiên cho Dashboard |
| `POST` | `/api/auth/login` | Public | Đăng nhập Admin, trả về JWT |
| `GET` | `/api/auth/me` | Admin | Kiểm tra phiên Admin hiện tại |
| `PUT` | `/api/auth/password` | Admin | Đổi mật khẩu Admin |
| `POST` | `/api/exams` | Admin | Thêm chuyên khoa (hỗ trợ upload ảnh QR) |
| `POST` | `/api/exams/bulk` | Admin | Nhập nhanh nhiều chuyên khoa |
| `PUT` | `/api/exams/:id` | Admin | Cập nhật chuyên khoa & ảnh QR |
| `DELETE` | `/api/exams/:id` | Admin | Xóa chuyên khoa |
| `POST` | `/api/zooms` | Admin | Thêm buổi Zoom theo ngày |
| `PUT` | `/api/zooms/:id` | Admin | Cập nhật buổi Zoom |
| `PATCH` | `/api/zooms/:id/pin` | Admin | Ghim / Bỏ ghim ưu tiên lên Dashboard |
| `DELETE` | `/api/zooms/:id` | Admin | Xóa buổi Zoom |