# Minh Đức · Phim lẻ hay

Trang xem phim lẻ (thuyết minh, vietsub, lồng tiếng) nhúng từ các kênh YouTube chính thức. Dùng được trên điện thoại và máy tính.

## Tính năng

- **Trang chủ** (bố cục kiểu hoathinh3d): thanh "Đang xem dở", Gợi ý cho bạn, Mới cập nhật lọc theo kênh có phân trang, cột Đang thịnh hành (top 10) và Thể loại.
- **Kênh**: danh sách kênh phim lẻ, trang riêng từng kênh, nút **Theo dõi kênh**.
- **Danh mục**: thể loại (Hành động, Đặc nhiệm, Chiến tranh, Viễn tưởng…) và ngôn ngữ.
- **Tìm kiếm**: gõ không dấu vẫn tìm được (vd. `quai vat`). Không có kết quả thì có nút tìm luôn trên YouTube, lọc video dài trên 20 phút.
- **Xem phim**: khung YouTube nhúng, **tự phát tiếp đúng chỗ đang dừng**, nút "Xem từ đầu", tự chuyển phim kế tiếp.
- **Lịch sử**: Đang xem / Đã xem xong, xóa từng phim hoặc xóa hết.
- **Cài đặt**: nhớ vị trí đang xem, tự phát phim kế, lọc ngôn ngữ, ẩn video dưới 20 phút, **chế độ chữ to**, sao lưu / khôi phục.
- **Quản lý phim**: dán link YouTube để thêm phim (tự lấy tên video), rồi xuất file `movies.js`.
- Cài được lên màn hình điện thoại như một ứng dụng (PWA).

Lịch sử, vị trí đang xem, kênh theo dõi và cài đặt được lưu trong trình duyệt của từng máy. Trang không cần máy chủ hay cơ sở dữ liệu.

## Thêm phim

1. Mở trang, vào **Quản lý phim**.
2. Dán link YouTube của phim lẻ full. Tên phim được tự điền; chọn kênh, ngôn ngữ, thể loại rồi bấm **Thêm phim**.
3. Thêm xong, bấm **Tải file movies.js** và thay file `js/movies.js` trong repo bằng file vừa tải. Sau khi đưa lên GitHub, ai vào trang cũng thấy các phim này.

Có thể sửa trực tiếp `js/movies.js`, mỗi phim một dòng:

```js
{ id: "MÃ_VIDEO_11_KÝ_TỰ", title: "Tên phim", channel: "mim2movies",
  cats: ["hanh-dong", "chien-tranh"], lang: "thuyet-minh", score: 4.5, added: "2026-12-04" },
```

Kênh, thể loại và ngôn ngữ nằm trong `js/data.js`.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

## Đưa lên mạng bằng GitHub Pages

Vào **Settings → Pages**, chọn *Deploy from a branch*, nhánh `main`, thư mục `/ (root)`. Trang sẽ chạy ở `https://<tên-tài-khoản>.github.io/minhductv/`.

## Nhận diện

| Màu | Mã | Dùng cho |
|---|---|---|
| Xanh Minh | `#5B8CFF` | Màu chính, nút, tab đang chọn |
| Cam Đức | `#FF7A45` | Nhấn, đang xem, chi tiết icon |
| Mực | `#0A0B10` | Nền |
| Đêm / Nổi | `#151824` / `#1C1F2B` | Thẻ, bề mặt |
| Sương / Khói | `#EEF1F8` / `#98A0B3` | Chữ chính / chữ phụ |

Logo: chữ **M** và **Đ** vẽ liền một nét, gạch ngang chữ Đ màu cam (`assets/logo.svg`). Mỗi icon có một chi tiết cam.
Font chữ: Be Vietnam Pro.

## Lưu ý bản quyền

Minh Đức chỉ nhúng trình phát chính thức của YouTube. Video, quảng cáo và bản quyền thuộc về kênh đăng tải. Video bị chủ kênh tắt nhúng sẽ có nút mở trên YouTube.
