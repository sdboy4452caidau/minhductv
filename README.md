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
- **Tự lấy phim mới mỗi ngày** từ các kênh (YouTube Data API + GitHub Actions), tự đoán ngôn ngữ và thể loại, tự bỏ phim bị gỡ hoặc tắt nhúng.
- **Xem sau**, **Chia sẻ** (Zalo, Messenger… trên điện thoại; chép link trên máy tính), **Báo phim lỗi** (tạo báo cáo trên GitHub).
- **Đồng bộ** lịch sử, Xem sau, kênh theo dõi giữa điện thoại và máy tính bằng tài khoản Google (tùy chọn, cần Firebase).
- Ảnh bìa: ảnh YouTube nằm gọn giữa nền mờ, không bị cắt; muốn đẹp hơn thì gắn ảnh poster dọc riêng.
- **Quản lý phim**: dán link YouTube để thêm phim (tự lấy tên video), rồi xuất file `movies.js`.
- Cài được lên màn hình điện thoại như một ứng dụng (PWA).

Lịch sử, vị trí đang xem, kênh theo dõi và cài đặt được lưu trong trình duyệt của từng máy. Trang không cần máy chủ hay cơ sở dữ liệu.

## Tự lấy phim mới mỗi ngày (khuyên dùng)

Cần một mã API YouTube miễn phí (mỗi ngày được 10.000 đơn vị; mỗi lần chạy dùng khoảng 30–100, lần đầu khoảng 700).

1. Vào https://console.cloud.google.com/ → tạo dự án mới (vd. `minhduc`).
2. Vào **APIs & Services → Library**, tìm **YouTube Data API v3** → **Enable**.
3. Vào **APIs & Services → Credentials → Create credentials → API key**. Bấm **Edit API key**, mục *API restrictions* chọn **Restrict key → YouTube Data API v3** → Save. Chép mã.
4. Trong repo GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Tên: `YT_API_KEY`, giá trị: mã vừa chép.
5. Vào tab **Actions → Cập nhật phim → Run workflow** để chạy lần đầu. Sau đó máy tự chạy lúc 5 giờ sáng mỗi ngày.

Danh sách kênh nằm trong `js/channels.js`, dùng chung cho trang web và công cụ tự lấy phim. Kênh nào chưa biết địa chỉ `@` thì dùng `find` (tên để tìm). Kênh tìm được lưu ở `data/channel-ids.json`, nếu tìm nhầm kênh thì sửa `id` trong file đó. Phim tự động có `"auto": true`; muốn giữ tên hoặc thể loại đã sửa tay, thêm `"titleLocked": true` hoặc `"catsLocked": true`.

## Thêm phim bằng tay

1. Mở trang, vào **Quản lý phim**.
2. Dán link YouTube của phim lẻ full. Tên phim được tự điền; chọn kênh, ngôn ngữ, thể loại rồi bấm **Thêm phim**.
3. Thêm xong, bấm **Tải file movies.js** và thay file `js/movies.js` trong repo bằng file vừa tải. Sau khi đưa lên GitHub, ai vào trang cũng thấy các phim này.

Có thể sửa trực tiếp `js/movies.js`, mỗi phim một dòng:

```js
{ id: "MÃ_VIDEO_11_KÝ_TỰ", title: "Tên phim", channel: "mim2movies",
  cats: ["hanh-dong", "chien-tranh"], lang: "thuyet-minh", score: 4.5, added: "2026-12-04" },
```

## Quản trị kênh

Vào **Quản lý → Kênh** (`#/quan-ly`):
- **Thống kê:** số kênh đang hiện, số kênh theo loại (Phim lẻ, Review, Quốc tế), số kênh đã có mã.
- **Tự lấy mã kênh và ảnh:** công cụ tự lấy phim điền mã kênh, ảnh kênh và ngày ra phim mới nhất mỗi sáng. Bấm **Lấy mã ngay** để chạy liền (cần kết nối GitHub).
- **Kênh “ngủ đông”:** kênh 60 ngày không ra phim mới hoặc không còn trên YouTube, có nút tắt hàng loạt.
- **Xếp hạng kênh 30 ngày:** theo phút xem trên máy này (và các máy đã đồng bộ); danh sách kênh **không ai xem** để tắt bớt.
- **Danh sách kênh:** lọc theo loại, tìm kiếm, công tắc bật/tắt, nút **Sửa**, mũi tên ↑↓ đổi thứ tự (thứ tự ở đây là thứ tự trên trang), **Lịch sử** thay đổi có hoàn tác.
- **Thêm / sửa kênh:** dán @tên hoặc link kênh, tên hiển thị, mã kênh (nút **Tự lấy mã**), loại, hiện/ẩn, ảnh kênh (tải ảnh lên hoặc dùng ảnh YouTube), ghi chú, xem trước.

Thay đổi có hiệu lực ngay trên máy đang dùng. Để lưu cho mọi người:
- **Cách 1 (khuyên dùng):** ở mục **Kết nối** cuối trang, dán mã GitHub loại *fine-grained* (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate; chọn *Only select repositories* → `minhductv`; quyền **Contents: Read and write** và **Actions: Read and write**). Sau đó bấm **Lưu lên GitHub**.
- **Cách 2:** bấm **Tải file channels.js** rồi thay file `js/channels.js` trong repo.

Mã GitHub và mã API YouTube chỉ lưu trên trình duyệt của máy đó. Không nhập trên máy dùng chung.
Mã API YouTube cho trình duyệt là tùy chọn (dùng cho **Tự lấy mã**, **Cập nhật ảnh**). Nên tạo mã riêng, giới hạn *HTTP referrers* là `sdboy4452caidau.github.io/*`.

Thể loại và ngôn ngữ nằm trong `js/data.js`.

## Đồng bộ giữa các máy (tùy chọn)

1. Vào https://console.firebase.google.com/ → **Add project** (tắt Google Analytics cũng được).
2. **Build → Authentication → Get started → Google → Enable**. Trong **Settings → Authorized domains**, thêm `sdboy4452caidau.github.io`.
3. **Build → Firestore Database → Create database** (chọn vùng `asia-southeast1`), rồi vào tab **Rules**, dán:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
4. **Project settings → Your apps → Web (</>)** → đăng ký app, chép đoạn `firebaseConfig` vào `firebase:` trong `js/config.js`.

Sau đó trong **Cài đặt** của trang sẽ có nút **Đăng nhập Google**. Gói miễn phí của Firebase đủ cho vài nghìn người dùng mỗi ngày.

## Báo phim lỗi

Nút **Báo phim lỗi** mở trang tạo báo cáo (issue) trên GitHub, điền sẵn tên phim và mã video. Người báo cần có tài khoản GitHub. Ngoài ra, mỗi lần chạy, công cụ tự cập nhật cũng tự bỏ phim đã bị gỡ hoặc tắt nhúng.

## App cho Fire TV / Android TV

- Mã nguồn app nằm trong thư mục `android/` (WebView mở trang Minh Đức, nút Back và nút media trên remote chuyển cho trang).
- Mỗi lần sửa thư mục `android/`, GitHub tự đóng gói file cài và đưa lên mục **Releases** (tag `tv`). Có thể chạy tay ở **Actions → Đóng gói app Fire TV → Run workflow**.
- Hướng dẫn cài bằng app Downloader: https://sdboy4452caidau.github.io/minhductv/tv/
- Trên TV, trang tự bật **Giao diện TV**: dùng nút mũi tên để chọn, ô đang chọn có viền cam, OK để xem toàn màn hình. Trên trình duyệt thường, bật/tắt trong **Cài đặt → Giao diện TV**.
- Khóa ký app do GitHub Actions tự tạo lần đầu và cất trong bộ nhớ đệm riêng của repo (không nằm trong mã nguồn). Lượt cập nhật phim hằng ngày chạm vào khóa để không bị xóa, nhờ vậy bản mới cài đè được bản cũ.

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
