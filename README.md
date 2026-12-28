# Cổng Tra cứu Kỳ thi & Lịch Zoom theo ngày

Web app gọn nhẹ (HTML / CSS / JavaScript thuần, không cần build step) phục vụ tra cứu thông tin kỳ thi và quản lý link Zoom theo từng ngày.

## Tính năng chính

1. **Tra cứu Kỳ thi (Dashboard)**
   - **Banner Zoom ưu tiên hôm nay**: tự động lấy link Zoom trùng với ngày hiện tại (hoặc link được Admin ghim ưu tiên) hiển thị nổi bật trên cùng với giờ họp, Meeting ID, Passcode (bấm để sao chép) và nút vào phòng Zoom ngay.
   - **Danh sách chuyên khoa dễ tra cứu**: tìm kiếm tức thì theo tên chuyên khoa, mã khoa, ghi chú; lọc theo nhóm chuyên khoa; chuyển đổi linh hoạt giữa chế độ **Thẻ (Grid)** và **Bảng (Table)**.
   - **Truy cập URL & Phóng to mã QR tối đa**: nhấn vào đường dẫn để mở link thi, nhấn vào mã QR để mở lightbox phóng to sắc nét kèm nút tải ảnh QR và sao chép link.

2. **Quản lý danh mục Zoom theo ngày**
   - Liệt kê và tự động gom nhóm theo ngày (`Hôm nay`, `Sắp tới`, `Đã qua`).
   - Lọc theo trạng thái hoặc chọn ngày cụ thể.
   - Thêm, sửa, xóa lịch Zoom và nút **Ghim** để ưu tiên một ca Zoom bất kỳ lên Dashboard.

3. **Quản lý dữ liệu chuyên khoa**
   - Thêm, sửa, xóa chuyên khoa.
   - Hỗ trợ **2 nguồn mã QR**: tự động tạo QR sắc nét từ đường dẫn thi hoặc tải lên ảnh QR do công ty gửi (PNG, JPG, WebP, SVG).
   - Hỗ trợ **Nhập nhanh hàng loạt** (dán từ Excel/Google Sheets/CSV) và **Xuất JSON** sao lưu.

## Cách chạy

Mở trực tiếp `index.html` trên trình duyệt hoặc chạy server tĩnh:

```bash
python3 -m http.server 8080
```

Sau đó truy cập `http://localhost:8080`. Dữ liệu được lưu cục bộ trong `localStorage` của trình duyệt.